#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""regression.py —— GaugeGas 验证 Lab 的回归调度与功能覆盖率合并（纯标准库，本机真跑）。

用法（在仓库根目录执行）：
    python demos/dv/regression.py --list
    python demos/dv/regression.py --stage base --rounds 2
    python demos/dv/regression.py --rounds 3 --seed 20260501
    python demos/dv/regression.py --waive t_soc_charge_boundary:GG-2401

它做什么：
  1. 读 demos/dv/testlist.csv（testplan 的落地形态：用例、优先级、种子、超时、
     覆盖率目标、每个用例负责的 coverpoint.bin），做 schema 校验并按优先级排回归顺序；
  2. 逐轮执行回归。本机没有 Xcelium/VCS/Questa，所以这里用「行为级 PV 模型」代替仿真器：
     BUG_MODEL 描述已知缺陷在每个种子下的触发概率，覆盖率按 testplan 的 bin 合并；
  3. 合并多轮功能覆盖率，打印 working 表、未覆盖 bin 的缺口分析、门禁判定与收口计划，
     最后用退出码告诉 CI 这次回归能不能放行（0 放行 / 1 阻断）。

可复现性：
  所有随机都来自 random.Random(f"{seed}|{test_id}|r{round}")，固定 --seed 时输出逐字节一致，
  可以直接当回归基线做 diff。要模拟「换一批随机种子重跑」，改 --seed 或 --rounds 即可。

与真实流程的对应：
  - `make xrun_regress` / `make vcs_regress` 里的命令模板才是真实仿真入口（见 Makefile）；
  - 真实覆盖率由 covergroup 采集、`imc -merge` / `urg -dir` 合并，本脚本用合并算法模拟；
  - 失败用例在真实 TB 里会 `uvm_fatal` 提前结束，所以本脚本对失败用例做「目标 bin 截断」，
    后半段激励没发出去，对应的 bin 也不会被点亮。
"""

import sys

sys.stdout.reconfigure(encoding="utf-8")

import argparse
import random
import unicodedata
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CSV = ROOT / "demos" / "dv" / "testlist.csv"

# --------------------------------------------------------------------------- #
# testplan 的 coverpoint / bin 定义（真实项目里这些写在 covergroup 里，
# 由 testplan 表格与 covergroup 双向维护；这里用数据描述，便于做覆盖率的数学合并）
# --------------------------------------------------------------------------- #
COVERPOINTS = {
    "cg_i2c_op": ["wr_byte", "rd_byte", "wr_block", "rd_block", "srst", "bus_timeout"],
    "cg_addr": ["ctrl_00_0f", "data_10_2f", "cfg_30_5f", "reserved_60_7f", "unmapped_80_ff"],
    "cg_soc": ["init_0pct", "discharge", "charge", "relax", "full_100pct"],
    "cg_coulomb": ["pos_current", "neg_current", "zero_deadband", "accum_wrap",
                   "sign_extend", "cc_offset"],
    "cg_irq": ["src_soc_low", "src_ov", "src_uv", "src_oc", "src_alert"],
    "cg_irqpol": ["active_low", "active_high"],
    "cg_power": ["mode_normal", "mode_sleep", "mode_ship", "wake_event"],
    "cg_cross": ["wr_cfg_then_sleep", "rd_while_charge", "oc_irq_then_clear", "soc_low_wake"],
    "cg_pec": ["pec_ok", "pec_bad_nack", "pec_bad_retry"],
}

# 每个 iteration 折算的仿真机时（ms）。真实值来自回归农场的 runtime 统计，
# 这里取典型量级：SOC 曲线要跑满库仑积分，单点最贵；冒烟用例最便宜。
CATEGORY_MS = {
    "smoke": 0.5, "proto": 0.8, "regs": 0.6, "soc": 1.2, "coulomb": 1.0,
    "irq": 0.7, "power": 1.5, "cross": 0.9, "random": 0.4,
}

# 已知缺陷模型：test_id -> (触发概率, 失败症状)。真实项目里这些条目来自 bug 库，
# 触发概率由复现实验统计出来；修好后从表里删掉，回归就会自然变绿。
BUG_MODEL = {
    "t_soc_charge_boundary": (
        0.55,
        "SVA SOC_MONOTONIC 失败：充电→静置切变点 SOC 回退 1 LSB（0x1F3C → 0x1F3B），t=41.28 ms",
    ),
    "t_i2c_timeout_busy": (
        0.30,
        "SVA I2C_TIMEOUT_FREE 失败：SMBus 超时后 bus_busy 未在 35 ms 内释放（实测 52 ms）",
    ),
    "t_random_stress": (
        0.15,
        "记分板 MISMATCH：0x3C 保留寄存器写入后读回 0xA5，只读保护缺失",
    ),
}

PRIO_RANK = {"P0": 0, "P1": 1, "P2": 2}
VALID_STAGE = ("base", "close")
REQUIRED_COLS = ("test_id", "name", "category", "priority", "stage", "seed",
                 "iterations", "timeout_s", "cover_goal", "targets")

COVERAGE_GOAL = 95.0        # 签核用的总功能覆盖率目标（%）
MIN_COVERPOINT = 90.0       # 单个 coverpoint 的底线（%）
RUNTIME_BUDGET_S = 300.0    # 单轮回归的机时预算（秒）


# --------------------------------------------------------------------------- #
# 终端表格工具：中文按 2 列宽计算，保证在 Windows 终端与 CI 日志里都能对齐
# --------------------------------------------------------------------------- #
def disp_width(text: str) -> int:
    width = 0
    for ch in str(text):
        width += 2 if unicodedata.east_asian_width(ch) in ("W", "F") else 1
    return width


def pad(text, width, align="left"):
    text = str(text)
    gap = max(0, width - disp_width(text))
    if align == "right":
        return " " * gap + text
    if align == "center":
        left = gap // 2
        return " " * left + text + " " * (gap - left)
    return text + " " * gap


def table_row(cells, widths, aligns=None):
    aligns = aligns or ["left"] * len(cells)
    return "  ".join(pad(c, w, a) for c, w, a in zip(cells, widths, aligns)).rstrip()


def banner(title):
    print()
    print(f"[{title}]")


# --------------------------------------------------------------------------- #
# testlist.csv 读取与校验
# --------------------------------------------------------------------------- #
@dataclass
class Test:
    test_id: str
    name: str
    category: str
    priority: str
    stage: str
    seed: int
    iterations: int
    timeout_s: int
    cover_goal: float
    targets: list

    @property
    def cost_s(self):
        """单次执行的估算机时（秒）。"""
        return self.iterations * CATEGORY_MS[self.category] / 1000.0


def load_tests(path: Path):
    if not path.exists():
        raise SystemExit(f"[FATAL] 找不到 testplan：{path}")
    lines = [ln for ln in path.read_text("utf-8").splitlines() if ln.strip()]
    header = [c.strip() for c in lines[0].split(",")]
    missing = [c for c in REQUIRED_COLS if c not in header]
    if missing:
        raise SystemExit(f"[FATAL] testlist.csv 缺少列：{missing}")
    idx = {c: header.index(c) for c in REQUIRED_COLS}

    tests, errors, seen = [], [], set()
    for lineno, line in enumerate(lines[1:], start=2):
        cells = [c.strip() for c in line.split(",")]
        if len(cells) != len(header):
            errors.append(f"第 {lineno} 行字段数 {len(cells)} != 表头 {len(header)}")
            continue
        get = lambda col: cells[idx[col]]  # noqa: E731
        tid = get("test_id")
        if tid in seen:
            errors.append(f"第 {lineno} 行 test_id 重复：{tid}")
        seen.add(tid)
        if get("priority") not in PRIO_RANK:
            errors.append(f"第 {lineno} 行 priority 非法：{get('priority')}")
        if get("stage") not in VALID_STAGE:
            errors.append(f"第 {lineno} 行 stage 非法：{get('stage')}")
        if get("category") not in CATEGORY_MS:
            errors.append(f"第 {lineno} 行 category 未登记：{get('category')}")
        targets = [t for t in get("targets").split(";") if t]
        for t in targets:
            cp, _, bn = t.partition(".")
            if cp not in COVERPOINTS or bn not in COVERPOINTS.get(cp, []):
                errors.append(f"第 {lineno} 行 targets 里 {t} 不在 coverpoint 定义中")
        tests.append(Test(
            test_id=tid, name=get("name"), category=get("category"),
            priority=get("priority"), stage=get("stage"), seed=int(get("seed")),
            iterations=int(get("iterations")), timeout_s=int(get("timeout_s")),
            cover_goal=float(get("cover_goal")), targets=targets,
        ))
    if errors:
        print("[FATAL] testlist.csv 校验失败：")
        for e in errors:
            print("   -", e)
        raise SystemExit(2)
    return tests


# --------------------------------------------------------------------------- #
# 仿真模型：一条用例 = 一次随机会话；失败时激励截断
# --------------------------------------------------------------------------- #
def run_one(test: Test, round_no: int, base_seed: int):
    rng = random.Random(f"{base_seed}|{test.test_id}|r{round_no}")
    rate, why = BUG_MODEL.get(test.test_id, (0.0, ""))
    failed = rng.random() < rate

    if test.category == "random":
        # 随机用例每轮只抽中一部分 bin：第 1 轮 55%、之后每轮 +15%
        ratio = min(1.0, 0.55 + 0.15 * round_no)
        k = max(1, int(round(len(test.targets) * ratio)))
        observed = rng.sample(test.targets, k)
    else:
        observed = list(test.targets)

    if failed:
        # 断言/记分板报错 → uvm_fatal 提前结束，只跑完前半段激励，后半段的 bin 没点亮
        observed = observed[: max(1, len(observed) // 2)]

    return {
        "test": test, "round": round_no, "failed": failed, "why": why,
        "observed": observed, "base_seed": base_seed, "svseed": test.seed + round_no,
    }


# --------------------------------------------------------------------------- #
# 报告
# --------------------------------------------------------------------------- #
def print_header(tests, args, rounds):
    prio_count = {p: sum(1 for t in tests if t.priority == p) for p in PRIO_RANK}
    total_bins = sum(len(v) for v in COVERPOINTS.values())
    print("=" * 78)
    print("GaugeGas DV 回归与功能覆盖率—— demos/dv/testlist.csv")
    print(f"Python {sys.version.split()[0]} | DUT=gauge_regs（I2C 从机 + 电量计寄存器）"
          f" | 仿真：行为级 PV 模型（本机无 EDA）")
    print(f"stage={args.stage} | 用例 {len(tests)} 条"
          f"（P0 {prio_count['P0']} / P1 {prio_count['P1']} / P2 {prio_count['P2']}）"
          f" | 轮次 {rounds} | --seed {args.seed}")
    print(f"coverpoint {len(COVERPOINTS)} 个 / bin {total_bins} 个"
          f" | 覆盖率目标 {COVERAGE_GOAL:.1f}% | 单轮预算 {RUNTIME_BUDGET_S:.0f} s")
    print("=" * 78)


def print_regression_list(tests):
    banner("1")
    print("回归列表（排序：P0 → P1 → P2，同优先级按 test_id；冒烟最先，失败不中断）")
    print(table_row(["ord", "prio", "test_id", "category", "seed", "iters", "tmo", "bins", "goal"],
                    [3, 4, 26, 9, 6, 7, 4, 4, 5],
                    ["right", "left", "left", "left", "right", "right", "right", "right", "right"]))
    print("-" * 78)
    for i, t in enumerate(tests, 1):
        print(table_row([i, t.priority, t.test_id, t.category, t.seed, t.iterations,
                         f"{t.timeout_s}s", len(t.targets), f"{t.cover_goal:.0f}%"],
                        [3, 4, 26, 9, 6, 7, 4, 4, 5],
                        ["right", "left", "left", "left", "right", "right",
                         "right", "right", "right"]))
    print("-" * 78)
    print(f"合计 {len(tests)} 条用例，单轮估算机时 {sum(t.cost_s for t in tests):.0f} s"
          f"（按 category 的 ms/iteration 折算）")


def print_rounds(runs, rounds):
    banner("2")
    print("逐轮执行结果（覆盖率按「执行到的 bin」合并，失败用例只计前半段）")
    header = ["round", "用例", "通过", "失败", "新增bin", "累计覆盖", "机时"]
    widths = [5, 5, 5, 5, 8, 9, 6]
    aligns = ["right"] * len(header)
    print(table_row(header, widths, aligns))
    print("-" * 78)
    covered = set()
    total_bins = sum(len(v) for v in COVERPOINTS.values())
    first_pct = last_pct = last_new = last_cost = 0.0
    for r in range(1, rounds + 1):
        rs = [x for x in runs if x["round"] == r]
        ok = sum(1 for x in rs if not x["failed"])
        bad = len(rs) - ok
        new = 0
        for x in rs:
            for b in x["observed"]:
                if b not in covered:
                    covered.add(b)
                    new += 1
        pct = 100.0 * len(covered) / total_bins
        cost = sum(x["test"].cost_s for x in rs)
        print(table_row([r, len(rs), ok, bad, f"{new}/{total_bins}", f"{pct:.1f}%", f"{cost:.0f}s"],
                        widths, aligns))
        if r == 1:
            first_pct = pct
        last_pct, last_new, last_cost = pct, new, cost
    print("-" * 78)
    print(f"收敛判断：第 1 轮 {first_pct:.1f}% → 第 {rounds} 轮 {last_pct:.1f}%；"
          f"最后一轮新增 {last_new} 个 bin、花 {last_cost:.0f} s → "
          f"{'仍有边际收益，继续加轮次' if last_new > 0 else '已无边际收益，重复跑不会提高覆盖率'}")
    return covered


def print_failures(runs, waivers):
    fails = [x for x in runs if x["failed"]]
    banner("3")
    print(f"失败明细：{len(fails)} 条（waive 只影响门禁，不改变失败事实）")
    if not fails:
        print("无失败用例。")
        return fails
    print(table_row(["round", "test_id", "svseed", "症状 / 断言"], [5, 26, 7, 0],
                    ["right", "left", "right", "left"]))
    print("-" * 78)
    for x in fails:
        t = x["test"]
        tag = f"（已 waive：{waivers[t.test_id]}）" if t.test_id in waivers else ""
        print(f"{x['round']:>5}  {pad(t.test_id, 26)}  {x['svseed']:>7}  {x['why']}{tag}")
    print("-" * 78)
    print("排查入口：xrun 加 -svseed <svseed> 复现；日志里搜第一条 UVM_FATAL / 断言名；"
          "波形只对失败用例 dump。")
    return fails


def print_coverage(covered):
    banner("4")
    total_bins = sum(len(v) for v in COVERPOINTS.values())
    pct = 100.0 * len(covered) / total_bins
    print(f"功能覆盖率（合并全部轮次）：{len(covered)}/{total_bins} = {pct:.1f}%")
    header = ["coverpoint", "bins", "covered", "pct", "状态"]
    widths = [14, 5, 8, 7, 0]
    aligns = ["left", "right", "right", "right", "left"]
    print(table_row(header, widths, aligns))
    print("-" * 78)
    for cp, bins in COVERPOINTS.items():
        hit = sum(1 for b in bins if f"{cp}.{b}" in covered)
        p = 100.0 * hit / len(bins)
        state = "OK" if p >= MIN_COVERPOINT else "GAP"
        print(table_row([cp, len(bins), hit, f"{p:.1f}%", state], widths, aligns))
    print("-" * 78)
    return pct


def print_gaps(tests, covered):
    banner("5")
    total_bins = sum(len(v) for v in COVERPOINTS.values())
    missing = [f"{cp}.{b}" for cp, bins in COVERPOINTS.items() for b in bins
               if f"{cp}.{b}" not in covered]
    designed = {f"{cp}.{b}" for t in tests for cp, b in
                (x.partition(".")[::2] for x in t.targets)}
    holes = [b for b in missing if b not in designed]
    unobserved = [b for b in missing if b in designed]
    print(f"未覆盖 bin：{len(missing)}/{total_bins}（testplan 空洞 {len(holes)} 个 / "
          f"设计了但未命中 {len(unobserved)} 个）")
    if not missing:
        print("覆盖率已满，无需收口。")
        return holes, unobserved
    header = ["bin", "类型", "建议动作"]
    widths = [26, 12, 0]
    aligns = ["left", "left", "left"]
    print(table_row(header, widths, aligns))
    print("-" * 78)
    for b in missing:
        if b in holes:
            print(table_row([b, "testplan 空洞",
                             "补一条定向用例并加入 testlist.csv（加轮次无效）"],
                            widths, aligns))
        elif b.startswith("cg_coulomb") and "accum_wrap" in b:
            print(table_row([b, "未命中", "把 iterations 从 3e4 提到 1e5，覆盖 16 位回绕点"],
                            widths, aligns))
        else:
            print(table_row([b, "未命中", "提高激励强度或收紧随机约束，重跑该用例"],
                            widths, aligns))
    return holes, unobserved


def print_gate(tests, runs, covered, holes, waivers):
    banner("6")
    total_bins = sum(len(v) for v in COVERPOINTS.values())
    pct = 100.0 * len(covered) / total_bins
    fails = [x for x in runs if x["failed"]]
    unwaived = [x for x in fails if x["test"].test_id not in waivers]
    worse = [cp for cp, bins in COVERPOINTS.items()
             if 100.0 * sum(1 for b in bins if f"{cp}.{b}" in covered) / len(bins) < MIN_COVERPOINT]
    round_cost = sum(x["test"].cost_s for x in runs if x["round"] == 1)

    checks = [
        ("无未豁免失败", "= 0 条", f"{len(unwaived)} 条", not unwaived),
        (f"功能覆盖率 ≥ {COVERAGE_GOAL:.0f}%", f"≥ {COVERAGE_GOAL:.1f}%", f"{pct:.1f}%",
         pct >= COVERAGE_GOAL),
        (f"每个 coverpoint ≥ {MIN_COVERPOINT:.0f}%", "无 GAP", f"{len(worse)} 个 GAP",
         not worse),
        ("testplan 空洞", "= 0 个", f"{len(holes)} 个", not holes),
        ("单轮机时", f"≤ {RUNTIME_BUDGET_S:.0f} s", f"{round_cost:.0f} s",
         round_cost <= RUNTIME_BUDGET_S),
    ]
    print(table_row(["检查项", "判据", "实测", "结论"], [26, 12, 12, 6],
                    ["left", "left", "right", "left"]))
    print("-" * 78)
    for name, rule, actual, ok in checks:
        print(table_row([name, rule, actual, "PASS" if ok else "FAIL"],
                        [26, 12, 12, 6], ["left", "left", "right", "left"]))
    print("-" * 78)
    used = {x["test"].test_id for x in fails}
    stale = [f"{tid}={bid}" for tid, bid in waivers.items() if tid not in used]
    if waivers:
        print("waive 记录：" + "，".join(f"{k}（{v}）" for k, v in waivers.items())
              + "；tapeout 前必须逐条关闭。")
    if stale:
        print("注意：" + "，".join(stale) + " 本轮没有复现失败，确认是否已修复并清理 waive。")
    return all(ok for *_, ok in checks), unwaived


# --------------------------------------------------------------------------- #
# main
# --------------------------------------------------------------------------- #
def parse_args(argv=None):
    ap = argparse.ArgumentParser(
        description="GaugeGas 验证 Lab：testplan 驱动的回归与功能覆盖率合并（演示模型）")
    ap.add_argument("--csv", default=str(DEFAULT_CSV), help="testlist.csv 路径")
    ap.add_argument("--stage", choices=("base", "all"), default="all",
                    help="base=只跑 testplan v1；all=含 v1 补充用例（默认）")
    ap.add_argument("--rounds", type=int, default=3, help="回归轮次（默认 3）")
    ap.add_argument("--seed", type=int, default=20260501, help="基础随机种子")
    ap.add_argument("--list", action="store_true", help="只打印回归列表，不执行")
    ap.add_argument("--waive", action="append", default=[],
                    metavar="TEST_ID:BUG_ID", help="豁免某条失败（必须带 bug 号），可重复")
    return ap.parse_args(argv)


def main(argv=None):
    args = parse_args(argv)
    if args.rounds < 1:
        raise SystemExit("[FATAL] --rounds 至少为 1")
    tests = load_tests(Path(args.csv))
    selected = [t for t in tests if args.stage == "all" or t.stage == "base"]
    selected.sort(key=lambda t: (PRIO_RANK[t.priority], t.test_id))

    waivers = {}
    for item in args.waive:
        tid, _, bug = item.partition(":")
        if not bug:
            raise SystemExit(f"[FATAL] --waive 需要 TEST_ID:BUG_ID，收到 {item!r}")
        if tid not in {t.test_id for t in selected}:
            raise SystemExit(f"[FATAL] --waive 引用了未选中的用例：{tid}")
        waivers[tid] = bug

    print_header(selected, args, args.rounds)
    print_regression_list(selected)
    if args.list:
        return 0

    runs = [run_one(t, r, args.seed) for r in range(1, args.rounds + 1) for t in selected]
    print_rounds(runs, args.rounds)
    print_failures(runs, waivers)
    covered = set()
    for x in runs:
        covered.update(x["observed"])
    pct = print_coverage(covered)
    holes, unobserved = print_gaps(selected, covered)
    ok, unwaived = print_gate(selected, runs, covered, holes, waivers)

    print()
    if ok:
        print("[OK] 门禁通过：覆盖率达标、无未豁免失败、testplan 无空洞。")
        if waivers:
            print("     条件通过：存在 waive，release 前必须关闭并重跑。")
        return 0
    print("[BLOCK] 门禁未通过：本次回归不能放行。")
    if unwaived:
        print(f"     首要动作：修 {len(unwaived)} 条未豁免失败（先看 [3] 的 svseed 复现）。")
    if holes:
        print(f"     次要动作：补 {len(holes)} 条定向用例消灭 testplan 空洞（加轮次无用）。")
    if pct < COVERAGE_GOAL:
        print(f"     覆盖率还差 {COVERAGE_GOAL - pct:.1f} 个百分点，先补空洞再谈收敛。")
    return 1


if __name__ == "__main__":
    sys.exit(main())
