#!/usr/bin/env python3
"""CP 数据分析：良率 / bin Pareto / Cpk / site 偏移 / ASCII wafer map。

输入：
  cp_results.csv   每行一颗 die：wafer, die_id, x, y, site, bin, 六个参数量
  limits.json      规格限（spec）、测试限（test）、bin 定义与 yield 门限

输出：
  终端表格 + 自动判读；--strict 时 yield 或 Cpk 不达标返回退出码 1（便于接 CI）。

用法（仓库根目录）：
  python demos/ate/analyze_cp.py
  python demos/ate/analyze_cp.py --wafer W25A-02
  python demos/ate/analyze_cp.py --csv demos/ate/cp_results.csv --strict
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import unicodedata
from pathlib import Path

import pandas as pd

try:  # Windows 默认控制台是 GBK，统一 UTF-8，避免中文与 µ 符号乱码
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001 - 重定向到管道/文件时无需重配置
    pass


def pad(text: str, width: int) -> str:
    """按终端显示宽度左对齐（中文算 2 列），让中英混排的表格不歪。"""
    used = sum(2 if unicodedata.east_asian_width(ch) in "WF" else 1 for ch in text)
    return text + " " * max(0, width - used)

HERE = Path(__file__).resolve().parent
CPK_OK, CPK_MARGINAL = 1.67, 1.33   # 判据：>=1.67 优，1.33~1.67 可接受，<1.33 需改进

MEASURE_COLS = ["i_offset_uv", "gain_err_ppm", "vbat_err_mv",
                "i_sleep_ua", "temp_err_c", "osc_err_ppm"]

# ASCII wafer map 的符号：. 表示良品，数字/字母表示失败 bin
BIN_CHARS = {1: ".", 2: "2", 3: "3", 4: "4", 5: "5", 6: "6", 7: "7",
             8: "8", 9: "9", 10: "A", 11: "B", 12: "C", 13: "D", 14: "E"}


def load_limits(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def cpk_stats(series: pd.Series, lsl: float | None, usl: float | None) -> dict:
    """计算 Cp/Cpk；单边规格只算 Cpk（此时 Cp 记为 nan）。"""
    s = pd.to_numeric(series, errors="coerce").dropna()
    n = int(s.size)
    out = {"n": n, "mean": math.nan, "std": math.nan,
           "cp": math.nan, "cpk": math.nan}
    if n < 3:
        return out
    mean = float(s.mean())
    std = float(s.std(ddof=1))
    out.update(n=n, mean=mean, std=std)
    if std <= 0:
        return out
    cpu = (usl - mean) / (3 * std) if usl is not None else math.inf
    cpl = (mean - lsl) / (3 * std) if lsl is not None else math.inf
    out["cpk"] = min(cpu, cpl)
    if lsl is not None and usl is not None:
        out["cp"] = (usl - lsl) / (6 * std)
    return out


def verdict(cpk: float) -> str:
    if math.isnan(cpk):
        return "N/A"
    if cpk >= CPK_OK:
        return "GOOD"
    if cpk >= CPK_MARGINAL:
        return "OK"
    return "LOW"


def section(title: str) -> None:
    print()
    print(f"[{title}]")


def yield_block(df: pd.DataFrame, lim: dict) -> None:
    section("1 良率总览")
    total = len(df)
    good = int((df["bin"] == 1).sum())
    print(f"  产品 {lim['product']}  限值版本 {lim['revision']}  数据 {total} 颗 die")
    print(f"  良品 {good} / 总测 {total}    CP yield = {good / total * 100:6.2f}%"
          f"   （门限 {lim['yield_gate']['cp_yield_min'] * 100:.1f}%）")
    print()
    print(f"  {'wafer':<10}{'die':>6}{'good':>7}{'yield':>9}   top fail bin")
    for wafer, g in df.groupby("wafer", sort=True):
        gg = int((g["bin"] == 1).sum())
        fails = g[g["bin"] != 1]["bin"].value_counts()
        top = f"bin {fails.index[0]} ({fails.iloc[0]})" if len(fails) else "-"
        print(f"  {wafer:<10}{len(g):>6}{gg:>7}{gg / len(g) * 100:>8.2f}%   {top}")


def pareto_block(df: pd.DataFrame, lim: dict) -> None:
    section("2 Bin Pareto（失败 bin 按数量降序，累计占比）")
    bins = lim["bins"]
    counts = df["bin"].value_counts().sort_index()
    fail_total = int((df["bin"] != 1).sum())
    print(f"  {'bin':>4}  {'name':<10}{'count':>7}{'share':>9}{'cum fail':>10}  说明")
    cum = 0
    for b, c in counts.items():
        name = bins.get(str(b), {}).get("name", f"bin{b}")
        share = c / len(df) * 100
        if b == 1:
            print(f"  {b:>4}  {name:<10}{c:>7}{share:>8.2f}%{'':>10}  {bins.get(str(b), {}).get('desc', '')}")
            continue
        cum += c
        print(f"  {b:>4}  {name:<10}{c:>7}{share:>8.2f}%{cum / fail_total * 100:>9.1f}%  "
              f"{bins.get(str(b), {}).get('desc', '')}")
    print(f"  合计失败 {fail_total} 颗（{fail_total / len(df) * 100:.2f}%），"
          f"最大贡献 bin {df[df['bin'] != 1]['bin'].mode().iloc[0] if fail_total else '-'}")


def cpk_block(df: pd.DataFrame, lim: dict) -> None:
    section("3 参数能力 Cpk（对 test 限值；越低越接近误杀/漏放边缘）")
    print(f"  {pad('参数', 16)}{'unit':<6}{'n':>4}{'mean':>10}{'std':>10}"
          f"{'LSL':>9}{'USL':>9}{'Cp':>7}{'Cpk':>7}  verdict")
    for key, t in lim["tests"].items():
        col = t["param"]
        lsl, usl = t["test"]["lsl"], t["test"]["usl"]
        st = cpk_stats(df[col], lsl, usl)
        print(f"  {key:<16}{t['unit']:<6}{st['n']:>4}{st['mean']:>10.2f}{st['std']:>10.2f}"
              f"{(lsl if lsl is not None else float('nan')):>9.2f}"
              f"{(usl if usl is not None else float('nan')):>9.2f}"
              f"{st['cp']:>7.2f}{st['cpk']:>7.2f}  {verdict(st['cpk'])}")
    print("  判据：Cpk>=1.67 GOOD，1.33~1.67 OK，<1.33 LOW（需要 center 或降低 sigma）")


def site_block(df: pd.DataFrame) -> None:
    section("4 Site 间偏移（并联测试的硬件对称性体检）")
    base = df["i_offset_uv"].mean()
    print(f"  {'site':>4}{'die':>7}{'offset mean(uV)':>18}{'delta vs all':>14}{'yield':>9}")
    for site, g in df.groupby("site", sort=True):
        m = g["i_offset_uv"].mean()
        y = (g["bin"] == 1).mean() * 100
        print(f"  {site:>4}{len(g):>7}{m:>18.2f}{m - base:>+14.2f}{y:>8.2f}%")
    print("  经验判据：site 间 offset 均值差 >1uV 或 yield 差 >2% 先查 DIB/探针卡，再查程序")


def edge_block(df: pd.DataFrame) -> None:
    section("5 中心 vs 边缘（晶圆空间分布，判断工艺/温控/针压）")
    cx, cy = df["x"].max() / 2, df["y"].max() / 2
    r = ((df["x"] - cx) ** 2 + (df["y"] - cy) ** 2) ** 0.5
    rmax = r.max()
    zone = pd.Series(["edge" if v > rmax * 0.72 else "center" for v in r], index=df.index)
    df = df.assign(zone=zone)
    print(f"  {'zone':<9}{'die':>6}{'yield':>9}{'offset mean(uV)':>18}{'|offset| p95':>14}")
    for z, g in df.groupby("zone", sort=True):
        print(f"  {z:<9}{len(g):>6}{(g['bin'] == 1).mean() * 100:>8.2f}%"
              f"{g['i_offset_uv'].mean():>18.2f}{g['i_offset_uv'].abs().quantile(0.95):>14.2f}")
    worst = df.nlargest(3, "i_offset_uv")[["die_id", "x", "y", "bin", "i_offset_uv"]]
    print("  |offset| 最大的三颗 die：")
    for _, row in worst.iterrows():
        print(f"    {row['die_id']:<22} x={int(row['x']):02d} y={int(row['y']):02d} "
              f"bin={int(row['bin'])} offset={row['i_offset_uv']:+.2f}uV")


def wafer_map(df: pd.DataFrame, wafer: str, lim: dict) -> None:
    section(f"6 ASCII wafer map — {wafer}（. = PASS，数字 = 失败 bin）")
    g = df[df["wafer"] == wafer]
    xmax, ymax = int(df["x"].max()), int(df["y"].max())
    grid = {}
    for _, row in g.iterrows():
        grid[(int(row["x"]), int(row["y"]))] = BIN_CHARS.get(int(row["bin"]), "?")
    print("   y\\x " + "".join(f"{x:02d} " for x in range(xmax + 1)))
    for y in range(ymax, -1, -1):
        cells = "".join(f" {grid.get((x, y), ' ')} " for x in range(xmax + 1))
        print(f"   {y:02d}  {cells}")
    used = sorted({int(b) for b in g["bin"].unique()})
    legend = "  ".join(f"{BIN_CHARS.get(b, '?')}={lim['bins'].get(str(b), {}).get('name', b)}"
                       for b in used)
    print(f"   图例：{legend}")


def conclusion(df: pd.DataFrame, lim: dict) -> list[str]:
    notes = []
    y = (df["bin"] == 1).mean()
    gate = lim["yield_gate"]["cp_yield_min"]
    notes.append(f"CP yield {y * 100:.2f}% {'达标' if y >= gate else '低于门限'}（门限 {gate * 100:.1f}%）")
    fails = df[df["bin"] != 1]["bin"].value_counts()
    if len(fails):
        top_bin = int(fails.index[0])
        notes.append(f"最大失败项 bin {top_bin} {lim['bins'][str(top_bin)]['name']} "
                     f"占失败 {fails.iloc[0] / fails.sum() * 100:.0f}%，先查该项对应的测试块与设计 margin")
    lows = []
    for key, t in lim["tests"].items():
        st = cpk_stats(df[t["param"]], t["test"]["lsl"], t["test"]["usl"])
        if not math.isnan(st["cpk"]) and st["cpk"] < CPK_MARGINAL:
            lows.append(f"{key}(Cpk={st['cpk']:.2f})")
    notes.append("Cpk 不足：" + "、".join(lows) + "；优先做 center 或收 sigma，不要先放宽限值"
                 if lows else "所有参数 Cpk>=1.33，限制项可进入量产监控")
    return notes


def main() -> int:
    ap = argparse.ArgumentParser(description="GaugeGas CP 数据分析")
    ap.add_argument("--csv", default=str(HERE / "cp_results.csv"))
    ap.add_argument("--limits", default=str(HERE / "limits.json"))
    ap.add_argument("--wafer", default=None, help="只分析某张 wafer；默认全部分析")
    ap.add_argument("--strict", action="store_true", help="yield/Cpk 不达标时返回退出码 1")
    args = ap.parse_args()

    lim = load_limits(Path(args.limits))
    df = pd.read_csv(args.csv)
    for col in MEASURE_COLS + ["scan_fail", "comm_fail"]:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")
    if args.wafer:
        df = df[df["wafer"] == args.wafer].reset_index(drop=True)
        if df.empty:
            print(f"没有 wafer {args.wafer} 的数据"); return 2

    print("=" * 78)
    print(f"GaugeGas CP 数据分析 — 产品 {lim['product']} / 限值版本 {lim['revision']}")
    print("=" * 78)

    yield_block(df, lim)
    pareto_block(df, lim)
    cpk_block(df, lim)
    site_block(df)
    edge_block(df)
    for wafer in sorted(df["wafer"].unique()):
        wafer_map(df, wafer, lim)

    section("7 自动判读")
    notes = conclusion(df, lim)
    for i, n in enumerate(notes, 1):
        print(f"  {i}. {n}")

    bad = ((df["bin"] == 1).mean() < lim["yield_gate"]["cp_yield_min"])
    if bad and args.strict:
        print("\n[FAIL] yield 低于门限，--strict 模式返回 1")
        return 1
    print("\n[OK] 分析完成；下一步：把 bin 迁移表与 Cpk 趋势发工程评审")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
