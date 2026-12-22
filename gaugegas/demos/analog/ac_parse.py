#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ac_parse.py —— 解析 AC 扫描导出数据，计算增益、GBW、相位裕度与增益裕度。

用法（在仓库根目录执行）：
    python demos/analog/ac_parse.py                    # 读同目录 sample_ac.csv
    python demos/analog/ac_parse.py --csv path/to/ac.csv
    python demos/analog/ac_parse.py --all              # 打印全部频点
    python demos/analog/ac_parse.py --pm-min 50        # 收紧相位裕度判据（CI 用）

输入 CSV 约定：
    - 以 # 开头的行视为注释，跳过；
    - 首行非注释行是表头，按列名识别 freq / gain / phase（也接受 f、db、vdb、deg）；
    - 单位：频率 Hz，增益 dB（20log10|H|），相位 degree（负值，反相为 -180）。

真实数据来源：Spectre 的 .ac 分析结果可在 ADE 里 Results → Export 成 CSV，
或用 Ocean 的 ocnPrint 导出；HSPICE 的 .lis/.mt0 也能用脚本转成同样的三列。
列序/列名一致时本脚本可直接复用，不需要改代码。

退出码：全部判据 PASS 返回 0，否则返回 1（便于接进 CI）。
"""

import argparse
import csv
import math
import sys
import unicodedata
from pathlib import Path

HEADER_KEYS = {
    "freq": {"freq", "freq_hz", "frequency", "f", "freq(hz)"},
    "gain": {"gain", "gain_db", "db", "vdb", "20log10abs"},
    "phase": {"phase", "phase_deg", "deg", "ph", "phase(deg)"},
}


def disp_width(text: str) -> int:
    """中文按 2 个字符宽计算，保证表格在终端里对齐。"""
    return sum(2 if unicodedata.east_asian_width(ch) in "WF" else 1 for ch in text)


def pad(text: str, width: int) -> str:
    return text + " " * max(0, width - disp_width(text))


def read_ac_csv(path: Path):
    """读取 (freq, gain_db, phase_deg)，按频率升序返回三个列表。"""
    rows = []
    colmap = None
    with path.open("r", encoding="utf-8-sig", newline="") as fh:
        for raw in fh:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            cells = [c.strip().strip('"') for c in line.split(",")]
            lowered = [c.lower() for c in cells]
            if colmap is None:
                # 先尝试按表头名映射；列名不可识别时退化为固定列序
                idx = {}
                for name, keys in HEADER_KEYS.items():
                    for i, cell in enumerate(lowered):
                        if cell in keys:
                            idx[name] = i
                            break
                if len(idx) == 3:
                    colmap = idx
                    continue
                colmap = {"freq": 0, "gain": 1, "phase": 2}
            try:
                rows.append(
                    (
                        float(cells[colmap["freq"]]),
                        float(cells[colmap["gain"]]),
                        float(cells[colmap["phase"]]),
                    )
                )
            except (ValueError, IndexError):
                continue  # 跳过导出文件里的统计行/空行
    rows.sort(key=lambda r: r[0])
    freqs = [r[0] for r in rows]
    gains = [r[1] for r in rows]
    phases = [r[2] for r in rows]
    return freqs, gains, phases


def interp_logx(freqs, values, target_f):
    """在 log10(f) 轴上线性插值；返回 (value, 命中区间下标)。"""
    if target_f <= freqs[0]:
        return values[0], 0
    if target_f >= freqs[-1]:
        return values[-1], len(freqs) - 2
    for i in range(len(freqs) - 1):
        if freqs[i] <= target_f <= freqs[i + 1]:
            x0, x1 = math.log10(freqs[i]), math.log10(freqs[i + 1])
            t = (math.log10(target_f) - x0) / (x1 - x0)
            return values[i] + t * (values[i + 1] - values[i]), i
    return values[-1], len(freqs) - 2


def cross_logx(freqs, values, level):
    """找 values 穿越 level 的频率（log 轴插值）。返回 None 表示未穿越。"""
    for i in range(len(freqs) - 1):
        a, b = values[i] - level, values[i + 1] - level
        if a == 0:
            return freqs[i]
        if a * b < 0:
            t = a / (a - b)
            return 10 ** (math.log10(freqs[i]) + t * (math.log10(freqs[i + 1]) - math.log10(freqs[i])))
    if values and values[-1] == level:
        return freqs[-1]
    return None


def band_of(f, f3db, fu):
    """给抽样频点标一个区段，方便读图。"""
    if f <= f3db:
        return "低频平台"
    if f <= fu * 0.4:
        return "主极点之后"
    if f <= fu * 2.5:
        return "GBW 附近"
    return "高频区"


def main():
    here = Path(__file__).resolve().parent
    ap = argparse.ArgumentParser(description="解析 AC 扫描 CSV，输出增益/GBW/相位裕度")
    ap.add_argument("--csv", default=str(here / "sample_ac.csv"), help="AC 扫描 CSV 路径")
    ap.add_argument("--all", action="store_true", help="打印全部频点而非抽样 10 点")
    ap.add_argument("--gain-min", type=float, default=70.0, help="直流增益下限 dB")
    ap.add_argument("--gbw-min", type=float, default=5e5, help="单位增益带宽下限 Hz")
    ap.add_argument("--pm-min", type=float, default=45.0, help="相位裕度下限 deg")
    ap.add_argument("--pm-max", type=float, default=90.0, help="相位裕度上限 deg")
    ap.add_argument("--gm-min", type=float, default=10.0, help="增益裕度下限 dB")
    ap.add_argument("--peak-max", type=float, default=3.0, help="闭环峰值上限 dB")
    args = ap.parse_args()

    csv_path = Path(args.csv)
    if not csv_path.exists():
        print(f"[ERROR] 找不到输入文件: {csv_path}", file=sys.stderr)
        return 2
    freqs, gains, phases = read_ac_csv(csv_path)
    if len(freqs) < 5:
        print(f"[ERROR] 有效频点太少({len(freqs)})，检查 CSV 格式", file=sys.stderr)
        return 2

    dc_gain = gains[0]
    f3db = cross_logx(freqs, gains, dc_gain - 3.0103) or float("nan")
    fu = cross_logx(freqs, gains, 0.0)
    if fu is None:
        print("[ERROR] 增益曲线没有穿越 0 dB，无法计算 GBW，检查是否需要扩频段", file=sys.stderr)
        return 2
    phase_at_fu, _ = interp_logx(freqs, phases, fu)
    pm = 180.0 + phase_at_fu

    # 增益裕度：相位穿越 -180° 时的 |增益|；本 demo 的零点让相位回抬，不会穿越
    f_180 = cross_logx(freqs, phases, -180.0)
    if f_180 is None:
        gm_text, gm_value = "> 20 dB", math.inf
        gm_pass = True
    else:
        gain_at_180, _ = interp_logx(freqs, gains, f_180)
        gm_value = -gain_at_180
        gm_text = f"{gm_value:.1f} dB"
        gm_pass = gm_value >= args.gm_min

    peak = max(gains) - dc_gain
    g2, _ = interp_logx(freqs, gains, 2 * fu)
    g4, _ = interp_logx(freqs, gains, 4 * fu)
    rolloff = (g4 - g2) / math.log10(4 * fu / (2 * fu))  # dB/dec

    # 第四项为 None 表示“只报告、不判定”，例如 -3dB 带宽没有硬性判据
    checks = [
        ("直流增益", f"{dc_gain:.2f} dB", f">= {args.gain_min:.1f} dB", dc_gain >= args.gain_min),
        ("-3dB 带宽", f"{f3db:.3e} Hz", "—", None),
        ("单位增益带宽", f"{fu:.3e} Hz", f">= {args.gbw_min:.2e} Hz", fu >= args.gbw_min),
        ("相位裕度", f"{pm:.1f} deg", f"{args.pm_min:.0f} ~ {args.pm_max:.0f} deg", args.pm_min <= pm <= args.pm_max),
        ("增益裕度", gm_text, f">= {args.gm_min:.0f} dB", gm_pass),
        ("峰值", f"{peak:.2f} dB", f"<= {args.peak_max:.1f} dB", peak <= args.peak_max),
        ("GBW 后滚降", f"{rolloff:.1f} dB/dec", "<= -20 dB/dec", rolloff <= -20.0),
    ]

    print(f"AC 扫描解析 —— {csv_path.name}")
    print(f"频点 {len(freqs)} 个，{freqs[0]:.2e} Hz -> {freqs[-1]:.2e} Hz\n")

    print(pad("指标", 14) + pad("数值", 14) + pad("判据", 16) + "结论")
    print("-" * 58)
    for name, value, crit, ok in checks:
        verdict = "—" if ok is None else ("PASS" if ok else "FAIL")
        print(pad(name, 14) + pad(value, 14) + pad(crit, 16) + verdict)

    if args.all:
        picks = list(range(len(freqs)))
        title = f"全部 {len(picks)} 个频点"
    else:
        picks = sorted({round(i * (len(freqs) - 1) / 9) for i in range(10)})
        title = f"频点抽样（等间隔 {len(picks)} 点）"
    print(f"\n{title}")
    print(pad("频率 (Hz)", 15) + pad("增益 (dB)", 13) + pad("相位 (deg)", 13) + "区段")
    print("-" * 58)
    for i in picks:
        print(
            pad(f"{freqs[i]:.2e}", 15)
            + pad(f"{gains[i]:.2f}", 13)
            + pad(f"{phases[i]:.1f}", 13)
            + band_of(freqs[i], f3db, fu)
        )

    print()
    if pm >= 60.0:
        print(f"判读：PM {pm:.1f}°，大于 60°，阶跃响应过冲小；GBW {fu / 1e6:.2f} MHz 满足判据。")
    else:
        print(f"判读：PM {pm:.1f}°，接近下限，检查第二极点位置或补偿电容/调零电阻取值。")
    if peak > 1.0:
        print(f"      注意：频响峰值 {peak:.2f} dB，闭环可能出现过冲，复核负载条件。")
    else:
        print(f"      频响无峰值（{peak:.2f} dB），单极点主导演化，适合做误差放大器。")
    print(f"      滚降 {rolloff:.1f} dB/dec 比理想 -40 dB/dec 缓，是左半平面零点把相位抬回来的结果。")

    # ok is None 表示只报告不判定，不能算失败
    failed = [name for name, _, _, ok in checks if ok is False]
    if failed:
        print(f"\n[FAIL] 未通过判据: {', '.join(failed)}", file=sys.stderr)
        return 1
    print("\n[OK] 全部判据通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
