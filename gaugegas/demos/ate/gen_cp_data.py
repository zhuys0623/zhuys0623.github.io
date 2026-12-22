#!/usr/bin/env python3
"""生成 CP（晶圆测试）示例数据 cp_results.csv。

为什么需要它：真实 CP 数据来自 ATE 的 STDF 文件，体积大且含客户信息，不能进仓库。
本脚本用固定随机种子造一份"统计特征接近真实"的示例数据，字段与 STDF 转换后的
CSV 一致，让 analyze_cp.py 可以在没有测试机的情况下真实跑通。

数据里刻意保留了三类真实世界的结构：
  1) 边缘 die 参数变差（工艺/探针/温控的边缘效应）；
  2) site 间系统性偏差（多 site 并行的硬件差异）；
  3) 少量接触失败（探针接触不良，无有效测量值）。

用法（仓库根目录执行）：
  python demos/ate/gen_cp_data.py                 # 重新生成 cp_results.csv
  python demos/ate/gen_cp_data.py --seed 7        # 换一组样本
"""

from __future__ import annotations

import argparse
import csv
import math
import random
import sys
from pathlib import Path

import numpy as np

try:  # Windows 默认控制台是 GBK，统一 UTF-8，避免中文乱码
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass

HERE = Path(__file__).resolve().parent

# 15×15 的 die 网格，圆形晶圆边缘之外的位置不放 die（简化成半径判定）
GRID = 15
CENTER = (GRID - 1) / 2.0
WAFER_RADIUS = 7.4

# 4 site 并行的系统性偏差（真实数据里来自 DIB 走线、继电器与探针卡的差异）
SITE_BIAS_UV = (0.0, 0.7, -0.5, 1.2)
SITE_BIAS_PPM = (0.0, 45.0, -35.0, 95.0)

# 判定限值必须与 limits.json 的 test 限值一致，否则 bin 与 Cpk 会自相矛盾
LIM = {
    "i_offset_uv": 12.0,      # |uV|
    "gain_err_ppm": 4000.0,   # |ppm|
    "vbat_err_mv": 4.0,       # |mV|
    "i_sleep_ua": 8.0,       # 单边上限 uA
    "temp_err_c": 1.6,        # |C|
    "osc_err_ppm": 1600.0,    # |ppm|
}


def build_wafer(wafer: str, rng: np.random.Generator,
                attr_rng: np.random.Generator) -> list[dict]:
    rows: list[dict] = []
    for y in range(GRID):
        for x in range(GRID):
            dx = x - CENTER
            dy = y - CENTER
            r = math.hypot(dx, dy)
            if r > WAFER_RADIUS:
                continue
            # edge: 0 = 中心，1 = 最外圈
            edge = max(0.0, (r - WAFER_RADIUS * 0.72) / (WAFER_RADIUS * 0.28))
            site = (x + 2 * y) % 4
            die_id = f"{wafer}-X{x:02d}Y{y:02d}"

            # 接触失败：边缘更高（探针在晶圆边缘的针压/温控都更差）
            contact_p = 0.005 + 0.014 * edge
            if attr_rng.random() < contact_p:
                rows.append({"wafer": wafer, "die_id": die_id, "x": x, "y": y,
                             "site": site, "bin": 8, "edge": edge})
                continue

            # ---- 六个参数的"真实物理值" ----
            i_off = (rng.normal(0.0, 3.9) + SITE_BIAS_UV[site]
                     + rng.normal(0.0, 1.0) + 7.8 * edge ** 1.6)
            gain = (rng.normal(0.0, 1600.0) + SITE_BIAS_PPM[site]
                    + 2000.0 * edge ** 1.5)
            vbat = rng.normal(0.0, 1.35) + 1.7 * edge ** 1.5
            temp = rng.normal(-0.05, 0.50) + 0.40 * edge ** 1.5
            osc = rng.normal(120.0, 420.0)

            # 休眠电流是对数正态（µA 级漏电天然右偏），少量 die 有漏电缺陷
            sleep = float(np.exp(rng.normal(0.5, 0.30)))
            if rng.random() < 0.020 + 0.05 * edge:
                sleep *= 5.0

            # 数字项：扫描链失败与通信失败是属性型测试，不是连续量
            scan_fail = int(attr_rng.random() < 0.018 + 0.018 * edge)
            comm_fail = int(attr_rng.random() < 0.004)

            fails = []
            if abs(i_off) > LIM["i_offset_uv"]:
                fails.append(2)
            if abs(gain) > LIM["gain_err_ppm"]:
                fails.append(3)
            if abs(vbat) > LIM["vbat_err_mv"]:
                fails.append(4)
            if sleep > LIM["i_sleep_ua"]:
                fails.append(5)
            if abs(temp) > LIM["temp_err_c"]:
                fails.append(6)
            if abs(osc) > LIM["osc_err_ppm"]:
                fails.append(7)
            if scan_fail:
                fails.append(9)
            if comm_fail:
                fails.append(10)
            bin_no = min(fails) if fails else 1

            rows.append({
                "wafer": wafer, "die_id": die_id, "x": x, "y": y, "site": site,
                "bin": bin_no,
                "i_offset_uv": round(i_off, 2),
                "gain_err_ppm": round(gain, 1),
                "vbat_err_mv": round(vbat, 3),
                "i_sleep_ua": round(sleep, 3),
                "temp_err_c": round(temp, 3),
                "osc_err_ppm": round(osc, 1),
                "scan_fail": scan_fail,
                "comm_fail": comm_fail,
                "edge": edge,
            })
    return rows


def main() -> int:
    ap = argparse.ArgumentParser(description="生成 CP 示例数据 cp_results.csv")
    ap.add_argument("--out", default=str(HERE / "cp_results.csv"), help="输出 CSV 路径")
    ap.add_argument("--seed", type=int, default=20261120, help="随机种子，固定以保证可复现")
    ap.add_argument("--wafers", type=int, default=2, help="生成几张 wafer")
    ap.add_argument("--attr-seed", type=int, default=30,
                    help="属性型测试（接触/扫描/通信）的独立种子")
    args = ap.parse_args()

    rng = np.random.default_rng(args.seed)
    attr_rng = np.random.default_rng(args.attr_seed)
    all_rows: list[dict] = []
    for w in range(args.wafers):
        all_rows.extend(build_wafer(f"W25A-{w + 1:02d}", rng, attr_rng))

    cols = ["wafer", "die_id", "x", "y", "site", "bin", "i_offset_uv",
            "gain_err_ppm", "vbat_err_mv", "i_sleep_ua", "temp_err_c",
            "osc_err_ppm", "scan_fail", "comm_fail"]
    out = Path(args.out)
    with out.open("w", newline="", encoding="utf-8") as fh:
        wr = csv.DictWriter(fh, fieldnames=cols, extrasaction="ignore")
        wr.writeheader()
        for row in all_rows:
            wr.writerow(row)

    total = len(all_rows)
    good = sum(1 for r in all_rows if r["bin"] == 1)
    print(f"写入 {out}：{args.wafers} 张 wafer，{total} 颗 die，良品 {good}，"
          f"yield = {good / total:.2%}，seed = {args.seed}")

    # 顺手打印 bin 分布，方便确认数据"长得像人"
    counts: dict[int, int] = {}
    for r in all_rows:
        counts[r["bin"]] = counts.get(r["bin"], 0) + 1
    print("bin 分布: " + "  ".join(f"{b}:{counts[b]}" for b in sorted(counts)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
