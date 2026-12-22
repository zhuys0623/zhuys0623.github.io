#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""fault_coverage.py —— 读 ATPG 故障列表 CSV，算 stuck-at 覆盖率与未覆盖分布。

用法（在仓库根目录执行）::

    python demos/dft/fault_coverage.py
    python demos/dft/fault_coverage.py --csv demos/dft/sample_faults.csv --target 95 --top 10

CSV 列（每条故障一行，即 ATPG 工具导出的 flat fault list）::

    fault_id,net,instance,pin,fault_type,class,detected,detect_pattern,block

    fault_type : SA0 / SA1（stuck-at-0 / stuck-at-1）
    class      : DT 检出 / UD 未检出 / AU ATPG 不可测 / BLOCKED 被阻断 / TIED 固定
    detected   : 1 / 0，与 class 冗余，用于交叉校验（不一致直接报错退出）

覆盖率口径（ATPG 工具与客户报告都用这一套，不要自己发明）::

    测试覆盖率 test coverage  = DT / (total - AU - BLOCKED - TIED)
    原始检出率 raw detection  = DT / total

分母里剔除 AU/BLOCKED/TIED 的原因：这三类故障在结构上就没有被测到的可能，
把它们算进分母只会让"覆盖率"看起来可以靠修 DRC 而不是靠加 pattern 提升。
但如果剔除得太多（>5%），说明设计里"不可测"结构太多，本身就是要修的 bug。

退出码：0 = 达到目标覆盖率；2 = 未达标（CI 红灯）；1 = 输入错误或 CSV 字段不一致。
依赖：仅标准库（Python 3.9+）。
"""
from __future__ import annotations

import argparse
import csv
import sys
from collections import Counter, defaultdict
from pathlib import Path

# Windows 控制台默认 GBK，输出里的箭头/百分号等字符可能触发 UnicodeEncodeError。
for _stream in (sys.stdout, sys.stderr):
    try:
        _stream.reconfigure(encoding="utf-8")
    except (AttributeError, ValueError):
        pass

DETECTED = "DT"
# 不计入覆盖率分母的故障类：结构上不可测
EXCLUDED = ("AU", "BLOCKED", "TIED")
CLASS_HINT = {
    "DT": "检出",
    "UD": "未检出",
    "AU": "ATPG 不可测",
    "BLOCKED": "被阻断",
    "TIED": "固定电平",
}


def parse_args() -> argparse.Namespace:
    ap = argparse.ArgumentParser(description="ATPG 故障列表覆盖率分析（stuck-at）")
    ap.add_argument("--csv", default="demos/dft/sample_faults.csv", help="故障列表 CSV 路径")
    ap.add_argument("--target", type=float, default=95.0, help="目标测试覆盖率百分数，默认 95")
    ap.add_argument("--top", type=int, default=8, help="未覆盖模块/风险点显示条数，默认 8")
    return ap.parse_args()


def load(path: Path) -> list[dict]:
    """读取并校验 CSV；字段不一致立刻失败，不做静默修补。"""
    need = ["fault_id", "net", "instance", "pin", "fault_type", "class", "detected", "detect_pattern", "block"]
    with path.open(encoding="utf-8", newline="") as f:
        rdr = csv.DictReader(f)
        missing = [c for c in need if c not in (rdr.fieldnames or [])]
        if missing:
            raise SystemExit(f"[ERROR] CSV 缺列: {missing}")
        rows = list(rdr)
    if not rows:
        raise SystemExit(f"[ERROR] CSV 为空: {path}")
    for r in rows:
        r["detected"] = int(r["detected"])
        r["detect_pattern"] = int(r["detect_pattern"])
        r["fault_id"] = int(r["fault_id"])
        # 冗余字段交叉校验：class 与 detected 必须一致，防止手改 CSV 埋雷
        if r["class"] == DETECTED and r["detected"] != 1:
            raise SystemExit(f"[ERROR] fault {r['fault_id']}: class=DT 但 detected=0")
        if r["class"] != DETECTED and r["detected"] != 0:
            raise SystemExit(f"[ERROR] fault {r['fault_id']}: class={r['class']} 但 detected=1")
    return rows


def pct(a: float, b: float) -> str:
    return "n/a" if b == 0 else f"{100.0 * a / b:.2f}%"


def bar(n: int, total: int, width: int = 20) -> str:
    """用 # 画条形图，避免引入 matplotlib。"""
    if total <= 0:
        return ""
    k = max(0 if n == 0 else 1, round(width * n / total))
    return "#" * k


def main() -> int:
    args = parse_args()
    path = Path(args.csv)
    if not path.is_file():
        print(f"[ERROR] 找不到 CSV: {path}", file=sys.stderr)
        return 1
    rows = load(path)
    try:
        shown = path.resolve().relative_to(Path.cwd()).as_posix()
    except ValueError:
        shown = path.as_posix()

    total = len(rows)
    cnt = Counter(r["class"] for r in rows)
    dt = cnt[DETECTED]
    excluded = sum(cnt[c] for c in EXCLUDED)
    denom = total - excluded
    cover = 100.0 * dt / denom if denom else 0.0
    raw = 100.0 * dt / total
    pass_flag = cover >= args.target

    print("=== ATPG stuck-at 覆盖率分析 ===")
    print(f"故障列表 : {shown}")
    print(f"目标覆盖 : {args.target:.2f}%")
    print(f"总故障数 : {total}")
    for c in ("DT", "UD", "AU", "BLOCKED", "TIED"):
        if cnt[c]:
            print(f"  {c:<8s}{CLASS_HINT[c]:<10s}{cnt[c]:>6d}  {pct(cnt[c], total):>7s}")
    print(f"有效分母 : {denom}  (= {total} - {excluded} 个 AU/BLOCKED/TIED)")
    print(f"测试覆盖率: {cover:.2f}%   [{'PASS' if pass_flag else 'FAIL'}] 目标 {args.target:.2f}%")
    print(f"原始检出率: {raw:.2f}%   (= {dt} / {total}，未剔除不可测故障)")
    if exclusions_note := excluded / total:
        if exclusions_note > 0.05:
            print(f"  注意: 不可测故障占 {pct(excluded, total)}，超过 5% 应回去查设计，而不是调分母")
    print()

    # [2] 按故障类型：SA0 / SA1 的对称性检查。某一侧明显低，通常是扫描链方向/时钟相位问题
    print("[2] 按故障类型（stuck-at 0 / 1）")
    print(f"  {'type':<6s}{'total':>7s}{'DT':>7s}{'UD':>7s}{'AU':>7s}{'BLOCK':>7s}{'TIED':>7s}{'cover':>9s}")
    for ft in ("SA0", "SA1"):
        sub = [r for r in rows if r["fault_type"] == ft]
        c = Counter(r["class"] for r in sub)
        d = len(sub) - sum(c[x] for x in EXCLUDED)
        print(f"  {ft:<6s}{len(sub):>7d}{c['DT']:>7d}{c['UD']:>7d}{c['AU']:>7d}{c['BLOCKED']:>7d}{c['TIED']:>7d}{pct(c['DT'], d):>9s}")
        if c["DT"] == 0:
            print("    [WARN] 该方向一条都没检出，先查扫描链是否把 Q/QN 接反")
    print()

    # [3] 未覆盖（UD）按模块分布：找洼地。同时给模块自身覆盖率，避免被大模块稀释
    print(f"[3] 未覆盖故障按模块分布（按 UD 降序，前 {args.top} 个）")
    by_block = defaultdict(list)
    for r in rows:
        by_block[r["block"]].append(r)
    print(f"  {'block':<12s}{'total':>7s}{'DT':>7s}{'UD':>6s}{'有效分母':>9s}{'覆盖率':>9s}{'占全局UD':>10s}  bar")
    for block, sub in sorted(by_block.items(), key=lambda kv: -sum(1 for r in kv[1] if r["class"] == "UD")):
        c = Counter(r["class"] for r in sub)
        d = len(sub) - sum(c[x] for x in EXCLUDED)
        ud = c["UD"]
        print(f"  {block:<12s}{len(sub):>7d}{c['DT']:>7d}{ud:>6d}{d:>9d}{pct(c['DT'], d):>9s}{pct(ud, cnt['UD']):>10s}  {bar(ud, cnt['UD'] or 1, 16)}")
    print()

    # [4] 结构性风险：同一 instance+pin 的 SA0 与 SA1 都未检出。
    #     单条 UD 可能是 pattern 不够；成对 UD 基本是"这个点根本观测不到"（tie/gating/未加 test point）
    print("[4] 结构性风险：同一 instance+pin 的两种 stuck-at 均未检出")
    risk = defaultdict(list)
    for r in rows:
        if r["class"] == "UD":
            risk[(r["instance"], r["pin"])].append(r)
    pairs = {k: v for k, v in risk.items() if len(v) >= 2}
    if not pairs:
        print("  无成对未覆盖点（健康）")
    else:
        for (inst, pin), items in sorted(pairs.items(), key=lambda kv: -len(kv[1]))[: args.top]:
            types = "/".join(sorted(r["fault_type"] for r in items))
            print(f"  {len(items):>2d} 条  {inst:<34s} pin={pin:<3s} {types}  命中 {len(items)}/{len(items)}")
        risky_faults = sum(len(v) for v in pairs.values())
        potential = dt + risky_faults
        print(f"  合计 {len(pairs)} 个点 / {risky_faults} 条故障；修完可到 {pct(potential, denom)}（当前 {cover:.2f}%）")
    print()

    # [5] 覆盖率-测试成本：按 detect_pattern 排序，算"多花 N 个 pattern 能涨多少覆盖率"
    print("[5] 覆盖率-测试成本曲线（按首个检出 pattern 序号累计）")
    pats = sorted(r["detect_pattern"] for r in rows if r["class"] == DETECTED)
    print(f"  {'pattern数':>10s}{'累计检出':>9s}{'覆盖率':>9s}{'增量':>8s}  bar")
    prev = 0
    for p in (100, 300, 600, 1000, 1500, 2000, 3000, 4000):
        if p > (pats[-1] if pats else 0):
            break
        n = sum(1 for x in pats if x <= p)
        print(f"  {p:>10d}{n:>9d}{pct(n, denom):>9s}{pct(n - prev, denom):>8s}  {bar(n, denom, 22)}")
        prev = n
    # 达到目标覆盖率所需 pattern 数
    need = int(args.target / 100.0 * denom)
    if need <= len(pats):
        print(f"  达到 {args.target:.2f}% 需要 {pats[need - 1]} 个 pattern（第 {need} 条检出）")
    print(f"  当前 pattern 上限 {pats[-1] if pats else 0}；覆盖率天花板 {pct(dt, denom)}（由 {cnt['UD']} 条 UD 决定，再加 pattern 也涨不动）")
    if len(pats) > need:
        tail = pats[-1] - pats[need - 1]
        print(f"  从 {args.target:.2f}% 到天花板只差 {len(pats) - need} 条故障，却要多花 {tail} 个 pattern（性价比最低的一段）")
    print()

    print(f"[EXIT {0 if pass_flag else 2}] 测试覆盖率 {cover:.2f}% "
          f"{'达到' if pass_flag else '低于'}目标 {args.target:.2f}%；"
          f"{'可以把 CSV 与脚本一起归档' if pass_flag else '先修 [4] 的结构性风险，再加 pattern'}")
    return 0 if pass_flag else 2


if __name__ == "__main__":
    sys.exit(main())
