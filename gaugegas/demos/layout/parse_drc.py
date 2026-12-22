#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""parse_drc.py —— 解析 Calibre DRC 文本报告，按规则统计违例并定位坐标热点。

用法（在仓库根目录执行）::

    python demos/layout/parse_drc.py
    python demos/layout/parse_drc.py --report demos/layout/sample_drc.rpt --grid 100 --top 5

设计说明
--------
1. 输入是本目录 sample_drc.rpt 的简化文本 profile（字段定义见 README.md）。
   真实环境里 Calibre 的机器可读结果是 RDB（``DRC RESULTS DATABASE``），
   文本报告在不同版本里字段略有差异，所以解析规则全部集中在下面四个正则里，
   换版本或换 foundry 模板时只改这四个正则，不动统计逻辑。
2. 输出分五段：按规则统计 / 汇总与明细交叉校验 / 坐标热点 / 按层分布 / 按单元分布。
   交叉校验是最有价值的一段：报告被截断、结果数被 ``DRC MAXIMUM RESULTS`` 限流时，
   明细条数会少于汇总数，只看汇总会低估问题。
3. 退出码：0 = 解析成功且汇总与明细一致；2 = 两者不一致（数据不完整，CI 应红灯）；
   1 = 文件不存在或一条明细都没解析到。可以直接当回归门禁用。

依赖：仅标准库（Python 3.9+）。
"""
from __future__ import annotations

import argparse
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

# Windows 控制台默认 GBK，输出里的 µm / 箭头等字符会触发 UnicodeEncodeError。
# 统一把 stdout/stderr 切到 UTF-8；重定向到文件或管道时同样有效。
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):  # 老版本或被替换过的流，忽略即可
        pass

# ---------------------------------------------------------------- 解析用正则
# 例： RULECHECK  M1.SPACE.1            TOTAL Result Count =  34
SUMMARY_RE = re.compile(r"^\s*RULECHECK\s+(\S+)\s+TOTAL\s+Result\s+Count\s*=\s*(\d+)", re.I)
# 例： TOTAL RESULT COUNT = 96
TOTAL_RE = re.compile(r"^\s*TOTAL\s+RESULT\s+COUNT\s*=\s*(\d+)", re.I)
# 例： RESULT 001
RESULT_RE = re.compile(r"^\s*RESULT\s+(\d+)\s*$", re.I)
# 例：   RULE  : M1.SPACE.1   /   COORD : 1280.823 1920.482
KV_RE = re.compile(r"^\s*(RULE|CELL|COORD|BBOX|LAYER)\s*:\s*(.+?)\s*$", re.I)
NUM_RE = re.compile(r"[-+]?\d+(?:\.\d+)?")


def parse_report(path: Path) -> dict:
    """解析报告，返回 header / summary / violations 三部分。"""
    header: dict[str, str] = {}
    summary: dict[str, int] = {}
    total_line: int | None = None
    violations: list[dict] = []

    cur: dict | None = None
    for raw in path.read_text(encoding="utf-8", errors="replace").splitlines():
        line = raw.rstrip()

        m = SUMMARY_RE.match(line)
        if m:
            summary[m.group(1).upper()] = int(m.group(2))
            continue
        m = TOTAL_RE.match(line)
        if m:
            total_line = int(m.group(1))
            continue

        m = RESULT_RE.match(line)
        if m:
            if cur and "rule" in cur:
                violations.append(cur)
            cur = {"index": int(m.group(1))}
            continue

        m = KV_RE.match(line)
        if m and cur is not None:
            key, val = m.group(1).upper(), m.group(2).strip()
            if key == "COORD":
                nums = NUM_RE.findall(val)
                if len(nums) >= 2:
                    cur["x"], cur["y"] = float(nums[0]), float(nums[1])
            elif key == "RULE":
                cur["rule"] = val.upper()
            elif key == "CELL":
                cur["cell"] = val
            elif key == "LAYER":
                cur["layer"] = val.upper()
            continue

        # 报告头部的 "KEY : VALUE"（DESIGN / TOP CELL / RULE DECK / RUN DATE ...）
        # 键允许含空格，但必须是全大写英文，避免把正文里的中文冒号行误收进来。
        if cur is None and ":" in line and line.strip() and not line.strip().startswith(("=", "-")):
            key, _, val = line.partition(":")
            key, val = key.strip(), val.strip()
            if re.fullmatch(r"[A-Z][A-Z ]{1,19}", key) and val:
                header[key] = val

    if cur and "rule" in cur:  # 文件末尾没有空行时补收最后一条
        violations.append(cur)

    return {"header": header, "summary": summary, "total_line": total_line, "violations": violations}


def mean(values: list[float]) -> float:
    return sum(values) / len(values) if values else 0.0


def pct(a: float, b: float) -> str:
    return f"{100.0 * a / b:5.1f}%" if b else "  0.0%"


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="解析 Calibre DRC 文本报告，统计规则违例与坐标热点")
    ap.add_argument("--report", default=str(Path(__file__).with_name("sample_drc.rpt")),
                    help="DRC 报告路径（默认：与本脚本同目录的 sample_drc.rpt）")
    ap.add_argument("--grid", type=float, default=100.0, help="热点网格边长，单位 um（默认 100）")
    ap.add_argument("--top", type=int, default=5, help="热点/单元各取前 N 名（默认 5）")
    args = ap.parse_args(argv)

    path = Path(args.report)
    if not path.is_file():
        print(f"[ERROR] 找不到报告文件: {path}", file=sys.stderr)
        return 1

    rpt = parse_report(path)
    viol = [v for v in rpt["violations"] if "x" in v and "y" in v and "rule" in v]
    if not viol:
        print(f"[ERROR] 未解析到任何带坐标的明细: {path}", file=sys.stderr)
        return 1

    h = rpt["header"]
    try:  # 在仓库根运行时显示相对路径，换机器后输出仍是稳定的
        shown = path.resolve().relative_to(Path.cwd()).as_posix()
    except ValueError:
        shown = path.as_posix()
    by_rule: dict[str, list[dict]] = defaultdict(list)
    for v in viol:
        by_rule[v["rule"]].append(v)
    total = len(viol)

    print("=== Calibre DRC 报告解析 ===")
    print(f"报告文件 : {shown}")
    print(f"设计     : {h.get('DESIGN', '?')}   顶层单元: {h.get('TOP CELL', '?')}")
    print(f"规则集   : {h.get('RULE DECK', '?')}")
    print(f"运行时间 : {h.get('RUN DATE', '?')}")
    print(f"明细条数 : {total}")
    print()

    # ---------------------------------------------------------- [1] 按规则
    print("[1] 按规则统计（违例数降序）")
    print(f"  {'#':>3}  {'rule':<20s}{'count':>6s}{'share':>7s}{'mean_x':>10s}{'mean_y':>10s}  layer")
    rows = sorted(by_rule.items(), key=lambda kv: (-len(kv[1]), kv[0]))
    for i, (rule, items) in enumerate(rows, 1):
        xs = [v["x"] for v in items]
        ys = [v["y"] for v in items]
        layer = Counter(v.get("layer", "-") for v in items).most_common(1)[0][0]
        print(f"  {i:>3}  {rule:<20s}{len(items):>6d}{pct(len(items), total):>7s}"
              f"{mean(xs):>10.1f}{mean(ys):>10.1f}  {layer}")
    print(f"  {'':>3}  {'-- sum --':<20s}{total:>6d}{'100.0%':>7s}")
    print()

    # ---------------------------------------------------------- [2] 交叉校验
    print("[2] 汇总段 vs 明细段交叉校验")
    mismatch = 0
    for rule in sorted(set(rpt["summary"]) | set(by_rule), key=str):
        s_cnt = rpt["summary"].get(rule.upper(), 0)
        d_cnt = len(by_rule.get(rule.upper(), []))
        flag = "OK" if s_cnt == d_cnt else "MISMATCH"
        if s_cnt != d_cnt:
            mismatch += 1
        print(f"  {rule:<22s} summary={s_cnt:>4d}  detail={d_cnt:>4d}  {flag}")
    s_total = rpt["total_line"] if rpt["total_line"] is not None else sum(rpt["summary"].values())
    flag = "OK" if s_total == total else "MISMATCH"
    if s_total != total:
        mismatch += 1
    print(f"  {'TOTAL RESULT COUNT':<22s} summary={s_total:>4d}  detail={total:>4d}  {flag}")
    if mismatch:
        print(f"  [WARN] {mismatch} 处不一致：报告可能被 DRC MAXIMUM RESULTS 截断，或明细段缺失")
    print()

    # ---------------------------------------------------------- [3] 坐标热点
    print(f"[3] 违例热点（网格 {args.grid:g} um，取前 {args.top} 个 bin）")
    bins: dict[tuple[int, int], list[dict]] = defaultdict(list)
    for v in viol:
        bins[(math.floor(v["x"] / args.grid), math.floor(v["y"] / args.grid))].append(v)
    print(f"  {'#':>3}  {'bin_x':>9s}{'bin_y':>9s}{'count':>7s}{'share':>7s}  {'cell':<26s}top_rules")
    for i, (key, items) in enumerate(sorted(bins.items(), key=lambda kv: (-len(kv[1]), kv[0]))[: args.top], 1):
        cx = (key[0] + 0.5) * args.grid
        cy = (key[1] + 0.5) * args.grid
        cell = Counter(v.get("cell", "?") for v in items).most_common(1)[0][0]
        if len(cell) > 26:
            cell = "..." + cell[-23:]
        top_rules = " ".join(f"{r}({n})" for r, n in Counter(v["rule"] for v in items).most_common(3))
        print(f"  {i:>3}  {cx:>9.1f}{cy:>9.1f}{len(items):>7d}{pct(len(items), total):>7s}  {cell:<26s}  {top_rules}")
    top_bin = max(len(v) for v in bins.values())
    print(f"  提示: 最密 bin 占 {pct(top_bin, total).strip()}；>20% 通常指向结构性布局错误，"
          f"而不是随机散布的工艺缺陷")
    print()

    # ---------------------------------------------------------- [4] 按层
    print("[4] 按层分布")
    for layer, n in Counter(v.get("layer", "-") for v in viol).most_common():
        print(f"  {layer:<8s}{n:>6d}  {pct(n, total):>7s}  {'#' * max(1, round(30 * n / total))}")
    print()

    # ---------------------------------------------------------- [5] 按单元
    print(f"[5] 违例最集中的单元（前 {args.top} 个）")
    for cell, n in Counter(v.get("cell", "?") for v in viol).most_common(args.top):
        print(f"  {n:>6d}  {pct(n, total):>7s}  {cell}")
    print()

    if mismatch:
        print(f"[EXIT 2] 汇总与明细不一致，共 {mismatch} 处；不要把该报告用于签核或回归门禁")
        return 2
    print("[EXIT 0] 汇总与明细一致；可将本脚本作为 DRC 回归门禁（--report + 退出码）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
