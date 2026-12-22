#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""pvt_mc.py —— PVT corner × Monte Carlo 的失调/增益分布与良率评估（numpy）。

用法（在仓库根目录执行）：
    python demos/analog/pvt_mc.py                     # 默认 n=400/corner, seed=7
    python demos/analog/pvt_mc.py --n 2000 --seed 11  # 加大样本，换随机种子
    python demos/analog/pvt_mc.py --vos-max 1.5       # 收紧失调判据

模型说明（全部是工程近似，不是 PDK 真值）：
    - 增益：corner 决定均值偏移（TT 80 dB 基准），随机项来自工艺起伏与失配，
      σ 取 0.60 dB；判据 DC gain >= 74 dB。
    - 失调：输入对失配服从 Pelgrom 律 σ = A_VT / sqrt(W*L)，
      取 A_VT = 5 mV·µm、W*L = 25 µm² → σ ≈ 1.0 mV；corner 还叠加系统性失调
      （SF/FS 因 NMOS/PMOS 迁移率与阈值漂移不对称而产生几十到几百 µV 的固定偏移）。
      判据 |Vos| <= 2.5 mV。
    - Trim：产线只能修失调（残余 σ 0.10 mV + 0.02 mV 固定残差），修不了增益。

输出：每个 corner 的均值/σ/P99、良率与 95% Wilson 置信区间、失效分解，
以及 Trim 前后的良率对比。固定种子保证可复现，可直接接进 CI 回归。
"""

import argparse
import math

import numpy as np

# corner 表：增益均值偏移(dB)、系统性失调(mV)。真实项目从 PDK 的 corner 仿真结果回填。
CORNERS = {
    "TT": {"gain_db": 0.0, "vos_mv": 0.00},
    "FF": {"gain_db": +4.3, "vos_mv": -0.10},
    "SS": {"gain_db": -5.2, "vos_mv": +0.10},
    "SF": {"gain_db": +1.4, "vos_mv": +0.45},
    "FS": {"gain_db": -1.6, "vos_mv": -0.50},
}

GAIN_NOM_DB = 80.0          # TT 下的典型直流增益
GAIN_SIGMA_DB = 0.60        # 增益随机项（工艺起伏 + 失配）
VOS_SIGMA_MV = 1.00         # 失配失调（Pelgrom：5 mV·µm / sqrt(25 µm²)）
TRIM_SIGMA_MV = 0.10        # Trim 后残余随机失调
TRIM_BIAS_MV = 0.02         # Trim 后残余系统失调


def disp_width(text: str) -> int:
    """中文按 2 个字符宽计算，保证终端表格对齐。"""
    return sum(2 if unicodedata_east_asian(ch) else 1 for ch in text)


def unicodedata_east_asian(ch: str) -> bool:
    import unicodedata

    return unicodedata.east_asian_width(ch) in "WF"


def pad(text: str, width: int) -> str:
    return text + " " * max(0, width - disp_width(text))


def wilson_ci(passes: int, total: int, z: float = 1.96):
    """Wilson 95% 置信区间：小样本/接近 100% 良率时比正态近似可靠。"""
    if total == 0:
        return 0.0, 0.0
    p = passes / total
    denom = 1.0 + z * z / total
    center = (p + z * z / (2 * total)) / denom
    half = z * math.sqrt(p * (1 - p) / total + z * z / (4 * total * total)) / denom
    return max(0.0, center - half) * 100, min(1.0, center + half) * 100


def main():
    ap = argparse.ArgumentParser(description="PVT corner × Monte Carlo 良率评估")
    ap.add_argument("--n", type=int, default=400, help="每个 corner 的蒙特卡洛样本数")
    ap.add_argument("--seed", type=int, default=7, help="随机种子（固定后结果可复现）")
    ap.add_argument("--gain-min", type=float, default=74.0, help="直流增益判据 dB")
    ap.add_argument("--vos-max", type=float, default=2.5, help="|失调| 判据 mV")
    args = ap.parse_args()

    rng = np.random.default_rng(args.seed)
    print(f"PVT + Monte Carlo 良率评估 —— n={args.n}/corner, seed={args.seed}")
    print(f"判据：|Vos| <= {args.vos_max:.2f} mV 且 DC gain >= {args.gain_min:.1f} dB")
    print("corner：" + "  ".join(CORNERS) + "   （增益基准 80 dB，σ_gain=0.60 dB，σ_Vos=1.00 mV）\n")

    header = (
        pad("corner", 8) + pad("n", 6) + pad("Vos均值mV", 11) + pad("Vosσ mV", 9)
        + pad("|Vos|P99", 10) + pad("增益均值dB", 11) + pad("增益σ dB", 9)
        + pad("良率%", 8) + "95%CI"
    )
    print(header)
    print("-" * 84)

    stats = {}
    all_pass = all_gain_pass = all_vos_pass = 0
    total = 0
    for name, c in CORNERS.items():
        vos = rng.normal(c["vos_mv"], VOS_SIGMA_MV, args.n)
        gain = rng.normal(GAIN_NOM_DB + c["gain_db"], GAIN_SIGMA_DB, args.n)
        vos_ok = np.abs(vos) <= args.vos_max
        gain_ok = gain >= args.gain_min
        ok = vos_ok & gain_ok
        lo, hi = wilson_ci(int(ok.sum()), args.n)
        stats[name] = dict(vos=vos, gain=gain, vos_ok=vos_ok, gain_ok=gain_ok, ok=ok)
        all_pass += int(ok.sum())
        all_gain_pass += int(gain_ok.sum())
        all_vos_pass += int(vos_ok.sum())
        total += args.n
        print(
            pad(name, 8) + pad(str(args.n), 6)
            + pad(f"{vos.mean():+.2f}", 11) + pad(f"{vos.std(ddof=1):.2f}", 9)
            + pad(f"{np.percentile(np.abs(vos), 99):.2f}", 10)
            + pad(f"{gain.mean():.2f}", 11) + pad(f"{gain.std(ddof=1):.2f}", 9)
            + pad(f"{100.0 * ok.mean():.1f}", 8) + f"{lo:.1f} ~ {hi:.1f}"
        )
    lo_all, hi_all = wilson_ci(all_pass, total)
    print("-" * 84)
    print(
        pad("ALL", 8) + pad(str(total), 6) + pad("", 11) + pad("", 9) + pad("", 10)
        + pad("", 11) + pad("", 9) + pad(f"{100.0 * all_pass / total:.1f}", 8)
        + f"{lo_all:.1f} ~ {hi_all:.1f}"
    )

    print("\n失效分解（未做失调 Trim）")
    print(pad("corner", 8) + pad("Vos 失效", 10) + pad("增益失效", 10) + pad("两者都失效", 12) + "主因")
    print("-" * 56)
    for name, s in stats.items():
        n_vos = int((~s["vos_ok"]).sum())
        n_gain = int((~s["gain_ok"]).sum())
        n_both = int((~s["vos_ok"] & ~s["gain_ok"]).sum())
        cause = "增益" if n_gain > n_vos else ("失调" if n_vos else "—")
        print(pad(name, 8) + pad(str(n_vos), 10) + pad(str(n_gain), 10) + pad(str(n_both), 12) + cause)

    print("\n失调 Trim 后（残余 σ=0.10 mV、固定残差 0.02 mV；增益不变）")
    print(pad("corner", 8) + pad("良率%", 8) + "95%CI")
    print("-" * 40)
    trimmed_pass = 0
    trim_fail = {}
    for name, s in stats.items():
        vos_res = rng.normal(TRIM_BIAS_MV, TRIM_SIGMA_MV, args.n)
        ok = (np.abs(vos_res) <= args.vos_max) & s["gain_ok"]
        lo, hi = wilson_ci(int(ok.sum()), args.n)
        trimmed_pass += int(ok.sum())
        trim_fail[name] = int((~ok).sum())
        print(pad(name, 8) + pad(f"{100.0 * ok.mean():.1f}", 8) + f"{lo:.1f} ~ {hi:.1f}")
    lo_t, hi_t = wilson_ci(trimmed_pass, total)
    print(pad("ALL", 8) + pad(f"{100.0 * trimmed_pass / total:.1f}", 8) + f"{lo_t:.1f} ~ {hi_t:.1f}")

    # 结论按数据生成，避免把 corner 名写死（换判据/换样本也成立）
    worst = min(stats, key=lambda k: stats[k]["ok"].mean())
    w = stats[worst]
    n_vos = int((~w["vos_ok"]).sum())
    n_gain = int((~w["gain_ok"]).sum())
    cause = "增益" if n_gain > n_vos else ("失调" if n_vos else "无失效")
    low_gain = min(CORNERS, key=lambda k: CORNERS[k]["gain_db"])
    mean_gain = GAIN_NOM_DB + CORNERS[low_gain]["gain_db"]
    need_mean = args.gain_min + 3 * GAIN_SIGMA_DB
    left = max(trim_fail, key=lambda k: trim_fail[k])
    print("\n结论")
    print(f"- 最差 corner 是 {worst}：良率 {100.0 * w['ok'].mean():.1f}%，"
          f"失效以{cause}为主（失调 {n_vos} 个 / 增益 {n_gain} 个）。")
    print(f"- Trim 只修失调：总良率 {100.0 * all_pass / total:.1f}% → {100.0 * trimmed_pass / total:.1f}%，"
          f"Trim 后剩余 {trim_fail[left]} 个失效集中在 {left}（增益判据）。")
    print(f"- 3σ 余量要求增益均值 >= {need_mean:.1f} dB，最低的 {low_gain} 只有 {mean_gain:.1f} dB，"
          f"差 {need_mean - mean_gain:.1f} dB，必须改设计（加大 gm/ro 或加 gain boosting），Trim 救不了。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
