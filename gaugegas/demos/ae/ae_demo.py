#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ae_demo.py —— AE 日常脚本的最小闭环（真实可跑）。

在没有真实 I2C 硬件时用 mock 后端跑完整链路：

    [1] I2C 地址扫描          -> 确认器件在不在
    [2] 器件识别 + 错误路径    -> 先确认在和谁说话
    [3] L1 结果快照            -> 电压/电流/温度/SOC/RM
    [4] 状态位解码             -> 告警与工作模式
    [5] Ra 表解析              -> 内阻分布与异常点
    [6] 校准流程               -> sealed 拒绝 -> unseal -> 电流两点 + 电压单点
    [7] SOC 记录               -> 24 x 60 s 工况日志，写 soc_log.csv
    [8] 结论                   -> PASS/FAIL 汇总

默认命令（在仓库根执行）：

    python demos/ae/ae_demo.py                 # mock 模式，完整链路
    python demos/ae/ae_demo.py --replay        # 回放 soc_log.csv 做自洽复核
    python demos/ae/ae_demo.py --backend i2c   # 真实硬件（需 smbus2 + 适配器）

注意：mock 模式下的负载、温度、电压都由 gauge_sim 产生，校准流程需要
「可编程负载 / 电源」才能复现，所以真实硬件路径只做只读巡检。
"""
from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

import gauge_driver as gd
from gauge_driver import (
    GaugeDriver,
    GaugeError,
    MAC,
    REG,
    calibrate_current,
    calibrate_voltage,
    open_i2c,
    open_mock,
    scan,
)

HERE = Path(__file__).resolve().parent
DEFAULT_CSV = HERE / "soc_log.csv"

# 24 分钟合成工况：放电脉冲 + 静置交替，覆盖 DSG/REST 两种状态
WORKLOAD_MA = [900, 1500, 400, 0, 1200, 700, 1800, 250, 1000, 600, 0, 1400]
STEPS = 24
INTERVAL_S = 60.0

DEVICE_TYPE_NAMES = {0x5610: "GG-1S 单串电量计", 0x4050: "GG-4S 电池包管理器"}
CHEMISTRY_NAMES = {0x1202: "Li-ion NMC", 0x1201: "Li-ion LCO", 0x1303: "LiFePO4"}


def title(text: str) -> None:
    print(f"\n{text}")


def _cols(text: str) -> int:
    """终端显示宽度：CJK 字符占两列。"""
    return sum(2 if ord(ch) > 0x2E80 else 1 for ch in text)


def kv(name: str, value: str) -> None:
    print(f"    {name}{' ' * max(2, 22 - _cols(name))}{value}")


def result_name(code: int) -> str:
    return f"0x{code:04X} {gd.RESULT_NAMES.get(code, '未定义')}"


# ------------------------------------------------------------------ [1] 扫描
def step_scan(bus, lo: int = 0x08, hi: int = 0x0F) -> list[int]:
    title("[1] I2C 地址扫描")
    found = scan(bus, lo, hi)
    for addr in range(lo, hi + 1):
        mark = "ACK " if addr in found else "NACK"
        print(f"    0x{addr:02X}  {mark}")
    if not found:
        print("    未发现器件：先查供电、上拉、SDA/SCL 是否接反")
    return found


# ------------------------------------------------------------ [2] 器件识别
def step_identify(drv: GaugeDriver) -> dict[str, int]:
    title("[2] 器件识别与错误路径")
    info = drv.device_info()
    kv("DEVICE_TYPE", f"0x{info['DEVICE_TYPE']:04X}  "
                       f"{DEVICE_TYPE_NAMES.get(info['DEVICE_TYPE'], '未知型号')}")
    kv("FW_VERSION", f"0x{info['FW_VERSION']:04X}  (v{info['FW_VERSION'] >> 8}."
                      f"{info['FW_VERSION'] & 0xFF:02d})")
    kv("HW_VERSION", f"0x{info['HW_VERSION']:04X}")
    kv("CHEMISTRY", f"0x{info['CHEMISTRY']:04X}  "
                     f"{CHEMISTRY_NAMES.get(info['CHEMISTRY'], '未知体系')}")
    # 故意写一个不存在的子命令，验证错误路径（AE 脚本必须能区分「读失败」和「命令不支持」）
    code = drv.mac(0x00FF)
    kv("未知子命令 0x00FF", f"MAC 结果码 {result_name(code)}（预期 0x0001）")
    return info


# ------------------------------------------------------------ [3] L1 快照
def step_snapshot(drv: GaugeDriver, tag: str, no: str = "3") -> dict:
    title(f"[{no}] L1 结果寄存器快照（{tag}）")
    snap = drv.snapshot()
    kv("电压", f"{snap['voltage_mv']} mV")
    kv("电流", f"{snap['current_ma']:+d} mA（正值 = 放电）")
    kv("温度", f"{drv.temperature_c():.2f} °C（寄存器 0.1 K）")
    kv("SOC", f"{snap['soc_pct']} %")
    kv("RM / FCC", f"{snap['rm_mah']} / {snap['fcc_mah']} mAh")
    kv("SOH / 循环", f"{snap['soh_pct']} % / {snap['cycle_count']} 次")
    kv("状态位", f"0x{snap['status']:04X}")
    return snap


# ------------------------------------------------------------ [4] 状态解码
def step_status(drv: GaugeDriver) -> int:
    title("[4] 状态位解码")
    raw = drv.status_raw()
    active = []
    for bit, name, cn in gd.STATUS_BITS:
        on = 1 if raw & (1 << bit) else 0
        print(f"    bit{bit:<2} {name:<7} {cn:<10} {on}")
        if on:
            active.append(name)
    kv("当前有效位", " ".join(active) if active else "无")
    return raw


# ------------------------------------------------------------ [5] Ra 表
def step_ra_table(drv: GaugeDriver) -> list[tuple[int, float]]:
    title("[5] Ra 表解析（MAC 0x0037 -> 0x44 块读）")
    qmax, rows = drv.ra_table()
    kv("Qmax", f"{qmax} mAh")
    print(f"    {'SOC 点':<8}{'Ra(mΩ)':<10}{'相对首点':<10}备注")
    base = rows[0][1]
    abnormal = 0
    for soc, ra in rows:
        ratio = ra / base
        note = ""
        if ratio > 1.8 and soc <= 15:
            note = "低 SOC 内阻抬升，符合电芯特性"
        if ratio > 2.5:
            note = "异常抬升，怀疑老化或采样链路"
            abnormal += 1
        print(f"    {soc:>3}%    {ra:<10.1f}{ratio:<10.2f}{note}")
    kv("异常点", f"{abnormal} 个（阈值 2.5x）")
    return rows


# ------------------------------------------------------------ [6] 校准
def step_calibration(drv: GaugeDriver, sim, sealed_check: bool = True) -> dict:
    title("[6] 校准流程（0xF081 电流 / 0xF082 电压）")
    cal = {"rejected": False, "cur_err": 999, "volt_err": 999}

    if sealed_check:
        code = drv.mac(MAC["CAL_CURRENT"])
        kv("sealed 下进入校准", f"MAC 结果码 {result_name(code)}")
        cal["rejected"] = code == gd.RESULT_SEALED
        if not cal["rejected"]:
            raise GaugeError("sealed 状态下校准未被拒绝，检查固件保护逻辑")

    drv.unseal()
    kv("unseal 两级密钥", "0x0414 / 0x3672 -> 0x0000 OK")

    cur = calibrate_current(drv, sim=sim, known_ma=1000)
    kv("电流 0 mA 原始码", f"{cur['raw_0']} LSB（未校准时的失调）")
    kv("电流 1000 mA 原始码", f"{cur['raw_1']} LSB")
    kv("写入电流系数", f"offset={cur['offset']} LSB, gain={cur['gain_q12']}/4096 "
                       f"({cur['gain']:.5f})")
    kv("700 mA 点复核", f"{cur['after_ma']} mA，误差 {cur['error_ma']:+d} mA")
    cal["cur_err"] = cur["error_ma"]

    volt = calibrate_voltage(drv, sim=sim, applied_mv=4200)
    kv("施加电压 / 原始读数", f"{volt['applied_mv']} mV / {volt['raw_mv']} mV")
    kv("写入电压系数", f"gain={volt['gain_q12']}/4096 ({volt['gain']:.5f})")
    kv("复核读数", f"{volt['after_mv']} mV，误差 {volt['error_mv']:+d} mV")
    cal["volt_err"] = volt["error_mv"]

    drv.seal()
    kv("re-seal", "0x0000 OK（校准后必须封回去）")
    try:
        drv.write_cal_block(bytes(4))
        sealed_ok = False
    except (OSError, GaugeError):
        sealed_ok = True
    kv("re-seal 后写 0x44", "被拒绝（预期）" if sealed_ok else "竟然写成功，封存失效")
    cal["sealed_ok"] = sealed_ok
    return cal


# ------------------------------------------------------------ [7] SOC 日志
def step_soc_log(drv: GaugeDriver, sim, csv_path: Path) -> dict:
    title(f"[7] SOC 记录（{STEPS} x {int(INTERVAL_S)} s 工况）")

    def cell(text, width: int) -> str:
        text = str(text)
        return text + " " * max(1, width - _cols(text))

    rows = []
    print("    " + cell("时间", 8) + cell("电压mV", 9) + cell("电流mA", 9)
          + cell("温度C", 9) + cell("SOC%", 7) + "状态")
    for i in range(STEPS):
        load = WORKLOAD_MA[i % len(WORKLOAD_MA)]
        sim.set_load(load)
        snap = drv.snapshot()
        temp_c = drv.temperature_c()
        status = drv.status_names()
        elapsed = int(i * INTERVAL_S)
        row = {
            "elapsed_s": elapsed,
            "voltage_mv": snap["voltage_mv"],
            "current_ma": snap["current_ma"],
            "temperature_c": round(temp_c, 2),
            "soc_pct": snap["soc_pct"],
            "rm_mah": snap["rm_mah"],
            "status_hex": f"0x{snap['status']:04X}",
        }
        rows.append(row)
        if i % 2 == 0 or i == STEPS - 1:
            print("    " + cell(f"{elapsed // 60:02d}:{elapsed % 60:02d}", 8)
                  + cell(row["voltage_mv"], 9) + cell(row["current_ma"], 9)
                  + cell(f"{row['temperature_c']:.2f}", 9) + cell(row["soc_pct"], 7)
                  + (",".join(status) if status else "-"))
        sim.step(INTERVAL_S)

    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        writer.writeheader()
        writer.writerows(rows)

    # 库仑积分复核：Σ(I·dt) 与 RM 变化量比较
    charge_mah = sum(r["current_ma"] * INTERVAL_S / 3600.0 for r in rows)
    # 第 24 个采样点之后模拟器还会推进一格，终点 RM 直接从模型取
    rm_delta = rows[0]["rm_mah"] - sim.rm_mah
    residual = charge_mah - rm_delta
    soc_steps = [abs(rows[i]["soc_pct"] - rows[i - 1]["soc_pct"]) for i in range(1, len(rows))]
    summary = {
        "rows": len(rows),
        "charge_mah": charge_mah,
        "rm_delta": rm_delta,
        "residual_mah": residual,
        "soc_start": rows[0]["soc_pct"],
        "soc_end": rows[-1]["soc_pct"],
        "max_soc_step": max(soc_steps) if soc_steps else 0,
        "min_voltage_mv": min(r["voltage_mv"] for r in rows),
        "max_temperature_c": max(r["temperature_c"] for r in rows),
        "avg_current_ma": sum(r["current_ma"] for r in rows) / len(rows),
        "csv": str(csv_path),
    }
    kv("CSV 已写入", f"{summary['csv']}（{len(rows) + 1} 行）")
    kv("库仑积分 ΣI·t", f"{charge_mah:.1f} mAh")
    kv("RM 变化量", f"{rm_delta:.1f} mAh")
    kv("积分残差", f"{residual:+.2f} mAh（判据 < 1.5 mAh）")
    kv("SOC 起点 -> 终点", f"{summary['soc_start']} % -> {summary['soc_end']} %")
    kv("SOC 最大单步变化", f"{summary['max_soc_step']} %（判据 < 2 %，无跳变）")
    return summary


# ------------------------------------------------------------ [8] 结论
def finish(checks: list[tuple[str, bool]], extra: str = "") -> int:
    title("[8] 结论")
    failed = 0
    for name, ok in checks:
        print(f"    [{'PASS' if ok else 'FAIL'}] {name}")
        failed += 0 if ok else 1
    if extra:
        print(f"    {extra}")
    if failed:
        print(f"    [FAIL] {failed} 项未通过，退出码 1")
        return 1
    print("    [PASS] 全部检查通过，退出码 0")
    return 0


# ------------------------------------------------------------ 回放模式
def replay(csv_path: Path) -> int:
    title("[replay] 读取 SOC 日志做自洽复核")
    if not csv_path.exists():
        print(f"    找不到 {csv_path}，先跑一次默认模式生成日志")
        return 2
    with csv_path.open(encoding="utf-8") as fh:
        rows = [dict(r) for r in csv.DictReader(fh)]
    if len(rows) < 2:
        print("    样本不足，无法复核")
        return 2
    for r in rows:
        for key in ("elapsed_s", "voltage_mv", "current_ma", "soc_pct", "rm_mah"):
            r[key] = int(r[key])
        r["temperature_c"] = float(r["temperature_c"])

    duration_min = (rows[-1]["elapsed_s"] - rows[0]["elapsed_s"]) / 60.0
    charge = sum(r["current_ma"] for r in rows[:-1]) * 60.0 / 3600.0
    rm_delta = rows[0]["rm_mah"] - rows[-1]["rm_mah"]
    residual = charge - rm_delta
    max_step = max(abs(rows[i]["soc_pct"] - rows[i - 1]["soc_pct"]) for i in range(1, len(rows)))
    # 用 RM/FCC 反推 SOC，与器件上报 SOC 对比，检查两者是否自洽
    fcc = 3000.0
    max_dev = max(abs(round(r["rm_mah"] / fcc * 100) - r["soc_pct"]) for r in rows)
    avg_i = sum(r["current_ma"] for r in rows) / len(rows)
    end = rows[-1]
    rte = end["rm_mah"] / avg_i * 60.0 if avg_i > 0 else 0

    kv("样本数", f"{len(rows)} 个（{duration_min:.0f} min）")
    kv("SOC 起点/终点", f"{rows[0]['soc_pct']} % -> {end['soc_pct']} %")
    kv("平均放电电流", f"{avg_i:.0f} mA")
    kv("库仑积分", f"{charge:.1f} mAh")
    kv("RM 变化", f"{rm_delta} mAh")
    kv("积分残差", f"{residual:+.2f} mAh（判据 < 1.5 mAh）")
    kv("SOC 最大单步", f"{max_step} %（判据 < 2 %）")
    kv("SOC 与 RM/FCC 一致性", f"最大偏差 {max_dev} %（量化误差允许 1 %）")
    kv("最低电压", f"{min(r['voltage_mv'] for r in rows)} mV")
    kv("预估剩余时间", f"{rte:.0f} min（按平均电流外推）")
    checks = [
        ("库仑积分与 RM 变化一致", abs(residual) < 1.5),
        ("SOC 无异常跳变", max_step < 2),
        ("SOC 与 RM/FCC 自洽", max_dev <= 1),
        ("电压在健康区间", 3000 <= min(r["voltage_mv"] for r in rows) <= 4300),
    ]
    return finish(checks, "回放用于验证日志本身可信，不替代真实电池数据")


# ------------------------------------------------------------ 真实硬件
def run_hardware(args) -> int:
    print("=" * 68)
    print(" GaugeGas AE Lab Demo | backend=i2c | 只读巡检")
    print("=" * 68)
    try:
        drv = open_i2c(args.bus, args.addr)
    except GaugeError as exc:
        print(f"\n[ABORT] {exc}")
        print("        本机无 I2C 适配器时请加 --backend mock")
        return 2
    found = step_scan(drv.bus, args.addr, args.addr)
    if not found:
        print(f"\n[ABORT] 0x{args.addr:02X} 无应答：查供电、上拉电阻、地线")
        return 2
    info = step_identify(drv)
    step_snapshot(drv, "只读巡检")
    step_status(drv)
    step_ra_table(drv)
    print("\n[6] 校准流程：真实硬件需要可编程负载/电源，脚本只读模式不执行")
    print("    手动步骤见 demos/ae/README.md「真实硬件校准」一节")
    checks = [("器件型号识别", info["DEVICE_TYPE"] in DEVICE_TYPE_NAMES),
              ("电压读数在 2500~4500 mV", 2500 <= drv.voltage_mv() <= 4500)]
    return finish(checks, "真实硬件巡检完成；校准需外部源表配合")


# ------------------------------------------------------------ 主流程
def run_mock(args) -> int:
    print("=" * 68)
    print(" GaugeGas AE Lab Demo | backend=mock | 无硬件模式")
    print("=" * 68)
    drv, sim = open_mock(addr=args.addr)
    sim.set_temperature(25.0)
    sim.set_load(0.0)

    found = step_scan(sim)
    info = step_identify(drv)
    before = step_snapshot(drv, "校准前：注意空载 37 mA 失调")
    step_status(drv)
    ra_rows = step_ra_table(drv)
    cal = step_calibration(drv, sim)
    after = step_snapshot(drv, "校准后复核", no="6b")
    soc = step_soc_log(drv, sim, Path(args.csv))

    checks = [
        ("地址扫描命中 0x0B", args.addr in found),
        ("器件型号 = 0x5610", info["DEVICE_TYPE"] == 0x5610),
        ("校准前存在可观测电流失调", abs(before["current_ma"]) >= 20),
        ("校准后电流误差 <= 3 mA", abs(cal["cur_err"]) <= 3),
        ("校准后电压误差 <= 2 mV", abs(cal["volt_err"]) <= 2),
        ("Ra 表 15 个点解析成功", len(ra_rows) == 15),
        ("SOC 日志 24 个采样点", soc["rows"] == STEPS),
        ("库仑积分残差 <= 1.5 mAh", abs(soc["residual_mah"]) <= 1.5),
        ("SOC 无异常跳变", soc["max_soc_step"] < 2),
        ("re-seal 后校准块写被拒绝", cal["sealed_ok"]),
    ]
    return finish(checks, f"日志 {soc['csv']}；未校准空载电流 = {before['current_ma']:+d} mA")


def main() -> int:
    parser = argparse.ArgumentParser(description="GaugeGas AE Lab demo（mock / i2c 双后端）")
    parser.add_argument("--backend", choices=("mock", "i2c"), default="mock",
                        help="mock = 无硬件行为模型；i2c = smbus2 真实适配器")
    parser.add_argument("--bus", type=int, default=1, help="I2C 总线号（树莓派/适配器）")
    parser.add_argument("--addr", type=lambda s: int(s, 0), default=0x0B, help="7 位从机地址")
    parser.add_argument("--csv", default=str(DEFAULT_CSV), help="SOC 日志输出路径")
    parser.add_argument("--replay", action="store_true", help="回放已有 CSV，不访问器件")
    args = parser.parse_args()

    if args.replay:
        return replay(Path(args.csv))
    if args.backend == "i2c":
        return run_hardware(args)
    return run_mock(args)


if __name__ == "__main__":
    raise SystemExit(main())
