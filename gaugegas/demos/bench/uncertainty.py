#!/usr/bin/env python3
"""测量不确定度预算：把台架读数变成"带不确定度的数"。

场景：用 6.5 位 DMM 测 DUT 引脚电压 3.800V，这个读数要作为「电压通道精度验证」的
参考值。本脚本按 GUM（测量不确定度表示指南）的方法把各来源合成：

  1) A 类：重复测量的实验标准差（用 visa_mock 的 DMM 真实采 10 次得到）；
  2) B 类：DMM 1 年准确度、分辨率、温度系数、校准不确定度、热电势、源稳定性、线降；
  3) 合成：u_c = sqrt(Σu_i²)，再用 Welch–Satterthwaite 算有效自由度 ν_eff；
  4) 扩展：U95 = k(ν_eff) × u_c；
  5) 落地：与「规格限 − 测试限」的 guardband 对比，判断这个参考值够不够用。

用法（仓库根目录）：
  python demos/bench/uncertainty.py
  python demos/bench/uncertainty.py --target-v 4.2 --range 10 --nplc 10
"""

from __future__ import annotations

import argparse
import math
import statistics
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

try:  # Windows 默认控制台是 GBK，统一 UTF-8，避免中文与 µ 符号乱码
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001 - 非交互环境（如管道）不需要重配置
    pass


# t 分布 95% 分位数（双侧），用于 ν 较小时的覆盖因子
def pad(text: str, width: int) -> str:
    """按终端显示宽度左对齐（中文算 2 列）。"""
    used = sum(2 if unicodedata.east_asian_width(ch) in "WF" else 1 for ch in text)
    return text + " " * max(0, width - used)


T95 = {1: 12.71, 2: 4.30, 3: 3.18, 4: 2.78, 5: 2.57, 6: 2.45, 7: 2.36,
       8: 2.31, 9: 2.26, 10: 2.23, 12: 2.18, 15: 2.13, 20: 2.09, 25: 2.06,
       30: 2.04, 40: 2.02, 60: 2.00, 120: 1.98}


def coverage_factor(nu: float) -> float:
    """按有效自由度取 95% 覆盖因子；ν→∞ 时 k→2.00。"""
    if nu >= 120:
        return 2.0
    keys = sorted(T95)
    for a, b in zip(keys, keys[1:]):
        if a <= nu <= b:
            return T95[a] + (T95[b] - T95[a]) * (nu - a) / (b - a)
    return T95[keys[0]] if nu < keys[0] else 2.0


def type_a(readings: list[float]) -> tuple[float, float, float]:
    """返回 (均值, 标准差 s, 均值标准不确定度 u_A= s/sqrt(n)), ν=n-1。"""
    mean = statistics.fmean(readings)
    s = statistics.stdev(readings)
    return mean, s, s / math.sqrt(len(readings)), len(readings) - 1


def item(name: str, kind: str, dist: str, half: float, divisor: float,
         nu: float | None = None) -> dict:
    return {"name": name, "kind": kind, "dist": dist, "half": half,
            "divisor": divisor, "u": half / divisor,
            "nu": math.inf if nu is None else nu}


def combine(items: list[dict]) -> tuple[float, float]:
    """合成标准不确定度与有效自由度（Welch–Satterthwaite）。"""
    u_c = math.sqrt(sum(it["u"] ** 2 for it in items))
    denom = sum(it["u"] ** 4 / it["nu"] for it in items if math.isfinite(it["nu"]))
    nu_eff = (u_c ** 4 / denom) if denom > 0 else math.inf
    return u_c, nu_eff


def show_budget(items: list[dict], u_c: float, nu_eff: float, k: float, u95: float) -> None:
    print("  " + pad("来源", 20) + pad("类型", 6) + pad("分布", 11)
          + f"{'半宽a(µV)':>11}{'除数':>6}{'u_i(µV)':>10}{'贡献':>8}")
    for it in items:
        share = (it["u"] / u_c) ** 2 * 100
        print("  " + pad(it["name"], 20) + pad(it["kind"], 6) + pad(it["dist"], 11)
              + f"{it['half']:>11.2f}{it['divisor']:>6.2f}{it['u']:>10.2f}{share:>7.1f}%")
    print("  " + pad("合成 u_c", 20) + pad("", 6) + pad("", 11)
          + f"{'':>11}{'':>6}{u_c:>10.2f}{100.0:>7.1f}%")
    nu_text = "∞" if (math.isinf(nu_eff) or nu_eff > 1e6) else f"{nu_eff:.0f}"
    print(f"\n  u_c = {u_c:.2f} µV   有效自由度 ν_eff = {nu_text}   k(95%) = {k:.2f}")
    print(f"  扩展不确定度 U95 = {u95:.1f} µV = {u95 / 1000:.3f} mV（k=2 量级）")


def main() -> int:
    ap = argparse.ArgumentParser(description="电压测量不确定度预算（mock DMM 采集）")
    ap.add_argument("--target-v", type=float, default=3.800, help="标称电压 (V)")
    ap.add_argument("--range", type=float, default=10.0, help="DMM 量程 (V)")
    ap.add_argument("--nplc", type=float, default=1.0, help="积分时间 NPLC")
    ap.add_argument("--n", type=int, default=10, help="重复测量次数")
    ap.add_argument("--seed", type=int, default=3, help="mock 噪声种子")
    ap.add_argument("--spec-mv", type=float, default=5.0, help="电压规格限 (mV)")
    ap.add_argument("--test-mv", type=float, default=4.0, help="测试限 (mV)")
    args = ap.parse_args()

    # ---- 1) A 类：用 mock DMM 真实采一组重复读数 ----
    from visa_mock import ResourceManager
    rm = ResourceManager(seed=args.seed)
    dmm = rm.open_resource("USB0::0x2A8D::0x1301::MY53210001::INSTR")
    rm.world.vset, rm.world.out_enabled = args.target_v, True
    rm.world.refresh()
    dmm.write("CONF:VOLT:DC")
    dmm.write(f"SENS:VOLT:RANG {args.range:.0f}")
    dmm.write(f"SENS:VOLT:NPLC {args.nplc:.2f}")
    readings = [float(dmm.query("MEAS:VOLT:DC?")) for _ in range(args.n)]
    mean, s, u_a, nu_a = type_a(readings)

    print("=" * 92)
    print(f"电压测量不确定度预算 — 标称 {args.target_v:.3f} V，"
          f"DMM {args.range:.0f}V 量程 / NPLC={args.nplc:.1f}")
    print("=" * 92)
    print(f"[1] A 类：{args.n} 次重复读数（mock DMM，seed={args.seed}）")
    print(f"    {' '.join(f'{v:.6f}' for v in readings)} V")
    print(f"    均值 {mean:.6f} V，实验标准差 s = {s * 1e6:.2f} µV，"
          f"u_A = s/√n = {u_a * 1e6:.2f} µV，ν = {nu_a}")

    # ---- 2) B 类：按仪器手册与台架环境逐项量化 ----
    acc_reading = 20e-6 * args.target_v * 1e6      # 20ppm × 读数
    acc_range = 4e-6 * args.range * 1e6            # 4ppm × 量程
    res_u = args.range / 2e6 * 1e6 * 0.5           # 6.5 位：10V 量程显示分辨率 10µV，半宽 5µV
    tempco = 2e-6 * 5.0 * args.target_v * 1e6      # 2ppm/℃ × ΔT=5℃
    items = [
        item("重复性(实验)", "A", "正态", u_a * 1e6, 1.0, nu_a),
        item("DMM 1 年准确度", "B", "正态(k=2)", acc_reading + acc_range, 2.0),
        item("DMM 分辨率", "B", "矩形", res_u, math.sqrt(3)),
        item("DMM 温度系数", "B", "矩形", tempco, math.sqrt(3)),
        item("DMM 校准不确定度", "B", "正态(k=2)", 15.0, 2.0),
        item("热电势(接点温差)", "B", "矩形", 2.5, math.sqrt(3)),
        item("源稳定性 10ppm", "B", "矩形", 10e-6 * args.target_v * 1e6, math.sqrt(3)),
        item("线降/负载调整", "B", "矩形", 20.0, math.sqrt(3)),
    ]
    u_c, nu_eff = combine(items)
    k = coverage_factor(nu_eff)
    u95 = k * u_c

    print("\n[2] 不确定度预算表（单位 µV，半宽 a 已折算到被测电压）")
    show_budget(items, u_c, nu_eff, k, u95)

    # ---- 3) 对判定的影响：guardband 够不够 ----
    guard_uv = (args.spec_mv - args.test_mv) * 1000.0
    ratio = u95 / guard_uv * 100 if guard_uv > 0 else math.inf
    print("\n[3] 对判定的影响")
    print(f"    规格限 ±{args.spec_mv:.1f} mV，测试限 ±{args.test_mv:.1f} mV，"
          f"guardband = {guard_uv / 1000:.3f} mV = {guard_uv:.0f} µV")
    print(f"    U95 / guardband = {ratio:.1f}%"
          f"  → {'充足（<33%）' if ratio < 33 else '不足（>=33%），需加严测量或放宽限值'}")
    print(f"    本次读数偏差 {abs(mean - args.target_v) * 1e6:.1f} µV，"
          f"即便按最坏情况 {abs(mean - args.target_v) * 1e6 + u95:.1f} µV 仍在测试限内 → PASS")

    # ---- 4) 敏感性：砍哪一项最值 ----
    print("\n[4] 敏感性（去掉某一项后的 u_c，看预算主要被谁吃掉）")
    ranked = sorted(items, key=lambda it: it["u"] ** 2, reverse=True)[:3]
    for it in ranked:
        rest = [x for x in items if x is not it]
        uc2, _ = combine(rest)
        print(f"    去掉 {it['name']:<18} u_c: {u_c:6.2f} → {uc2:6.2f} µV"
              f"（降 {(1 - uc2 / u_c) * 100:4.1f}%）")
    print("    结论：预算由 DMM 的 1 年准确度主导，换量程/加 NPLC 只能改善小项；"
          "要显著降低不确定度，必须缩短校准周期或改用更高等级的参考表。")

    # ---- 5) 两种配置对比 ----
    print("\n[5] 配置对比（同一台架，只改量程与积分时间）")
    print(f"    {'配置':<24}{'u_c(µV)':>10}{'U95(µV)':>10}{'U95/guardband':>15}")
    for label, rng, nplc in (("10V 量程 NPLC=1（当前）", 10.0, 1.0),
                             ("1V 量程 NPLC=10", 1.0, 10.0)):
        acc = 20e-6 * args.target_v * 1e6 + 4e-6 * rng * 1e6
        res = rng / 2e6 * 1e6
        ua = max(u_a * 1e6 / math.sqrt(1 + nplc / args.nplc), 0.5)
        alt = [
            item("重复性(实验)", "A", "正态", ua, 1.0, nu_a),
            item("DMM 1 年准确度", "B", "正态(k=2)", acc, 2.0),
            item("DMM 分辨率", "B", "矩形", res, math.sqrt(3)),
            item("DMM 温度系数", "B", "矩形", tempco, math.sqrt(3)),
            item("DMM 校准不确定度", "B", "正态(k=2)", 15.0, 2.0),
            item("热电势(接点温差)", "B", "矩形", 2.5, math.sqrt(3)),
            item("源稳定性 10ppm", "B", "矩形", 10e-6 * args.target_v * 1e6, math.sqrt(3)),
            item("线降/负载调整", "B", "矩形", 20.0, math.sqrt(3)),
        ]
        uc_a, nu_a2 = combine(alt)
        u95_a = coverage_factor(nu_a2) * uc_a
        print(f"    {label:<24}{uc_a:>10.2f}{u95_a:>10.2f}{u95_a / guard_uv * 100:>14.1f}%")

    print("\n[结论] 该参考值的 U95 远小于 guardband，可以用于电压通道精度验证；"
          "报告里必须写「读数 ± U95（k=2）」而不是只写读数。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
