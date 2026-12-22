#!/usr/bin/env python3
"""电流通道 IV 扫描：用电池模拟器 + 电子负载 + 6.5 位 DMM 给电量计做电流校准。

台架拓扑（低边采样，DUT 内部 1mΩ 采样电阻）：

     电池模拟器 ──┬── DUT(PACK+) ── 内部采样电阻 ── DUT(PACK-)
     (源 3.800V)  │                                │
                  └── DMM 测 DUT 引脚电压         电子负载（吸收设定电流）

扫描流程：负载电流从 0 到 2.5A 取 11 点 → 每点读参考电流（电池模拟器，6.5 位）
与 DUT 电流读数 → 最小二乘拟合直线 → 输出失调（offset）、增益误差（gain error）、
线性度（INL，相对最佳拟合线的最大偏差）与重复性（repeatability）。

本 demo 用 visa_mock.py 的离线仪器 + 一个 DUT 行为模型，因此**无需真实硬件**；
接真机时把 backend 换成 pyvisa（见 README 的命令模板），DUT 读数改走 SMBus。

用法（仓库根目录）：
  python demos/bench/bench_sweep.py
  python demos/bench/bench_sweep.py --trace          # 打印全部 SCPI 交互
  python demos/bench/bench_sweep.py --points 21 --settle-ms 50
"""

from __future__ import annotations

import argparse
import csv
import math
import statistics
import sys
import time
from pathlib import Path

import numpy as np

try:  # Windows 默认控制台是 GBK，统一 UTF-8，避免中文与 µ 符号乱码
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass

HERE = Path(__file__).resolve().parent
FS_A = 2.5              # 电流通道满量程（A），用于 %FS 换算
VBAT_V = 3.800          # 电池模拟器设定电压
SETTLE_S = 0.0          # mock 瞬时建立；真机建议 0.3~1.0s

# 校准判据（示例产品的工程限值，量产以 datasheet 与测试计划为准）
LIMITS = {
    "offset_ma": 5.0,      # |offset| <= 5mA
    "gain_ppm": 2000.0,    # |gain err| <= 0.2%
    "inl_pct_fs": 0.15,    # INL <= 0.15 %FS
    "repeat_ma": 1.5,      # 重复性 1σ <= 1.5mA
}

RESOURCES = {
    "dmm": "USB0::0x2A8D::0x1301::MY53210001::INSTR",
    "bsim": "USB0::0x05E6::0x2281::BATT-0001::INSTR",
    "load": "GPIB0::5::INSTR",
}


class MockGauge:
    """DUT 行为模型：一次电流测量 = 真值×增益 + 失调 + 正弦弓形 INL + 噪声，再按 LSB 量化。

    参数可以改，用来模拟不同 die：gain_err_ppm>0 表示读数偏大，inl_ma 决定弓形幅度。
    """

    def __init__(self, gain_err_ppm: float = 600.0, offset_ma: float = 1.5,
                 inl_ma: float = 6.5, noise_ma: float = 0.7,
                 lsb_ma: float = 0.25, seed: int = 7):
        self.gain_err = gain_err_ppm * 1e-6
        self.offset_a = offset_ma * 1e-3
        self.inl_a = inl_ma * 1e-3
        self.noise_a = noise_ma * 1e-3
        self.lsb_a = lsb_ma * 1e-3
        self.rng = np.random.default_rng(seed)

    def read_current_a(self, true_a: float) -> float:
        t = min(max(true_a / FS_A, 0.0), 1.0)
        u = 2.0 * t - 1.0
        # 三次 Legendre 形状：与直线正交，所以只制造 INL，不额外污染增益/失调
        bow = self.inl_a * (5.0 * u ** 3 - 3.0 * u) / 2.0
        raw = (true_a * (1 + self.gain_err) + self.offset_a + bow
               + self.rng.normal(0.0, self.noise_a))
        return round(raw / self.lsb_a) * self.lsb_a


def open_bench(backend: str, seed: int):
    """按 backend 打开仪器。返回 (rm, dmm, bsim, load)。"""
    if backend == "pyvisa":
        try:
            import pyvisa  # type: ignore
        except ImportError as exc:  # 本机没有 pyvisa，也没有仪器
            raise SystemExit(
                "未安装 PyVISA（pip install pyvisa pyvisa-py）。本机无真实仪器，"
                "请用默认的 --backend mock 跑演示。") from exc
        rm = pyvisa.ResourceManager()
        return (rm, rm.open_resource(RESOURCES["dmm"]),
                rm.open_resource(RESOURCES["bsim"]), rm.open_resource(RESOURCES["load"]))
    from visa_mock import ResourceManager
    rm = ResourceManager(seed=seed)
    return (rm, rm.open_resource(RESOURCES["dmm"]),
            rm.open_resource(RESOURCES["bsim"]), rm.open_resource(RESOURCES["load"]))


def configure(dmm, bsim, load, trace: bool) -> None:
    """上电与量程配置：命令串与真机完全一致。"""
    dmm.write("CONF:VOLT:DC")
    dmm.write("SENS:VOLT:RANG 10")
    dmm.write("SENS:VOLT:NPLC 1")
    bsim.write(f"SOUR:VOLT {VBAT_V:.3f}")
    bsim.write("OUTP ON")
    load.write("SOUR:CURR 0")
    load.write("OUTP ON")
    if trace:
        print("[SCPI 配置] " + " | ".join(f"{d}:{c}" for d, c in
                                          (("DMM", "CONF:VOLT:DC SENS:VOLT:RANG 10"),
                                           ("BSIM", f"SOUR:VOLT {VBAT_V:.3f} OUTP ON"),
                                           ("LOAD", "SOUR:CURR 0 OUTP ON"))))


def sweep(dmm, bsim, load, dut: MockGauge, rm, points: int, trace: bool) -> list[dict]:
    rows = []
    iset_list = [FS_A * i / (points - 1) for i in range(points)]
    for iset in iset_list:
        load.write(f"SOUR:CURR {iset:.3f}")
        if SETTLE_S:
            time.sleep(SETTLE_S)
        i_ref = float(bsim.query("MEAS:CURR?"))          # 参考电流，6.5 位
        v_dut = float(dmm.query("MEAS:VOLT:DC?"))        # DUT 引脚电压（开尔文点）
        world = getattr(rm, "world", None)
        if world is None:
            raise SystemExit("pyvisa 模式下 DUT 电流读数需走 SMBus 适配器；"
                             "本 demo 的 DUT 模型仅在 mock 模式可用（见 README）。")
        i_dut = dut.read_current_a(world.i_load)         # DUT 报告的电流（真值经 DUT 模型）
        rows.append({"iset_a": iset, "i_ref_a": i_ref, "v_dut_v": v_dut, "i_dut_a": i_dut})
    return rows


def repeatability(dmm, bsim, load, dut, rm, at_a: float = 1.0, n: int = 8) -> float:
    """同一点重复读 n 次，返回 1σ（mA）。"""
    load.write(f"SOUR:CURR {at_a:.3f}")
    world = getattr(rm, "world", None)
    vals = [dut.read_current_a(world.i_load) for _ in range(n)] if world else []
    return statistics.pstdev(vals) * 1000.0


def fit(rows: list[dict]) -> dict:
    x = np.array([r["i_ref_a"] for r in rows])
    y = np.array([r["i_dut_a"] for r in rows])
    slope, intercept = np.polyfit(x, y, 1)
    residual = y - (slope * x + intercept)
    inl_ma = float(np.max(np.abs(residual))) * 1000.0
    return {
        "slope": float(slope),
        "intercept_a": float(intercept),
        "offset_ma": float(intercept) * 1000.0,
        "gain_ppm": (float(slope) - 1.0) * 1e6,
        "inl_ma": inl_ma,
        "inl_pct_fs": inl_ma / (FS_A * 1000.0) * 100.0,
    }


def verdict(name: str, value: float, limit: float) -> str:
    return "PASS" if abs(value) <= limit else "FAIL"


def main() -> int:
    ap = argparse.ArgumentParser(description="电流通道 IV 扫描与校准（mock 台架）")
    ap.add_argument("--backend", choices=["mock", "pyvisa"], default="mock")
    ap.add_argument("--points", type=int, default=17, help="扫描点数（默认 17）")
    ap.add_argument("--seed", type=int, default=1, help="仪器噪声种子")
    ap.add_argument("--trace", action="store_true", help="打印 SCPI 交互")
    ap.add_argument("--csv", default=str(HERE / "bench_sweep_results.csv"))
    args = ap.parse_args()

    rm, dmm, bsim, load = open_bench(args.backend, args.seed)
    print(f"[台架] backend={args.backend}  DMM={dmm.query('*IDN?')}")
    print(f"       电池模拟器 {bsim.query('*IDN?')}")
    configure(dmm, bsim, load, args.trace)

    dut = MockGauge()
    rows = sweep(dmm, bsim, load, dut, rm, args.points, args.trace)
    rep_ma = repeatability(dmm, bsim, load, dut, rm)
    result = fit(rows)

    print(f"\n[扫描] {args.points} 点，VBAT={VBAT_V:.3f}V，FS={FS_A}A，"
          f"每点读数 = 参考电流 + DUT 电流")
    print(f"  {'#':>3}{'I_set(A)':>10}{'I_ref(A)':>12}{'V_DUT(V)':>11}"
          f"{'I_DUT(A)':>12}{'err(mA)':>10}{'err(%FS)':>10}")
    for i, r in enumerate(rows, 1):
        err_ma = (r["i_dut_a"] - r["i_ref_a"]) * 1000.0
        print(f"  {i:>3}{r['iset_a']:>10.3f}{r['i_ref_a']:>12.5f}{r['v_dut_v']:>11.4f}"
              f"{r['i_dut_a']:>12.5f}{err_ma:>+10.2f}{err_ma / (FS_A * 1000) * 100:>+10.3f}")

    print("\n[拟合] I_DUT = slope × I_ref + intercept（最小二乘，全部扫描点）")
    print(f"  slope      = {result['slope']:.6f}   → 增益误差 {result['gain_ppm']:+.0f} ppm"
          f"   限值 |gain| <= {LIMITS['gain_ppm']:.0f} ppm   "
          f"{verdict('gain', result['gain_ppm'], LIMITS['gain_ppm'])}")
    print(f"  intercept  = {result['offset_ma']:+.2f} mA      → 电流失调"
          f"          限值 |offset| <= {LIMITS['offset_ma']:.1f} mA   "
          f"{verdict('offset', result['offset_ma'], LIMITS['offset_ma'])}")
    print(f"  INL(max)   = {result['inl_ma']:.2f} mA = {result['inl_pct_fs']:.3f} %FS"
          f"   限值 <= {LIMITS['inl_pct_fs']:.2f} %FS   "
          f"{verdict('inl', result['inl_pct_fs'], LIMITS['inl_pct_fs'])}")
    print(f"  重复性 1σ  = {rep_ma:.2f} mA（1.0A 处 8 次）  限值 <= {LIMITS['repeat_ma']:.1f} mA"
          f"   {verdict('repeat', rep_ma, LIMITS['repeat_ma'])}")

    fails = [k for k, ok in (
        ("offset", abs(result["offset_ma"]) <= LIMITS["offset_ma"]),
        ("gain", abs(result["gain_ppm"]) <= LIMITS["gain_ppm"]),
        ("INL", result["inl_pct_fs"] <= LIMITS["inl_pct_fs"]),
        ("repeatability", rep_ma <= LIMITS["repeat_ma"]),
    ) if not ok]
    if fails:
        print(f"\n[结论] FAIL：{'、'.join(fails)} 超限。"
              "offset/gain 可写 Trim 码修正；INL 是形状误差，靠 trim 修不掉，"
              "要查 ADC 线性度、PGA 档位切换与测量建立时间。")
    else:
        print("\n[结论] PASS：失调/增益/线性度/重复性全部在限值内，可进入量产量值传递。")

    with open(args.csv, "w", newline="", encoding="utf-8") as fh:
        wr = csv.writer(fh)
        wr.writerow(["iset_a", "i_ref_a", "v_dut_v", "i_dut_a", "err_ma"])
        for r in rows:
            wr.writerow([f"{r['iset_a']:.3f}", f"{r['i_ref_a']:.6f}", f"{r['v_dut_v']:.5f}",
                         f"{r['i_dut_a']:.5f}", f"{(r['i_dut_a'] - r['i_ref_a']) * 1000:+.3f}"])
    print(f"\n[数据] 已写 {args.csv}（{len(rows)} 点）")
    if args.trace:
        print("\n[SCPI trace]")
        for direction, cmd in (dmm.log + bsim.log + load.log)[:40]:
            print(f"  {direction} {cmd}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
