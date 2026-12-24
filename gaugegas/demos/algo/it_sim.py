#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""it_sim.py —— 电量计 IT 类 SOC 算法的仿真台架（Demo 1，本机真实可跑）

用途
----
在没有真实电芯、记录仪和温箱的情况下，用 numpy 搭一个"可复现的电芯 + 算法"闭环：
  1. 电池模型：OCV(SOC) 查表 + Ra(SOC) 内阻 + 充放电滞回 + 测量噪声；
  2. 合成工况：静置 / 1C 放电 / 脉冲负载 / 0.5C 充电 / 满充，共 3 个循环；
  3. 三个估计器同场对比：纯库仑、库仑 + OCV 锚定、完整 IT（Ra/Qmax 在线学习）；
  4. 输出：OCV 表误差、SOC 误差抽样与汇总、Qmax 学习记录、Ra 收敛表。

改成真实数据的地方
------------------
  * OCV 曲线：ocv_truth()（换成产线 1% 网格标定曲线）；
  * 内阻表：ra_truth()（换成 SOC x 温度 的实测 Ra 网格）；
  * 工况：CYCLE_PLAN / profile()（换成客户录波的电流时间序列）；
  * 误差预算：I_GAIN / I_OFF / I_SIGMA / V_SIGMA（换成 AFE 实测值）。

运行
----
    python demos/algo/it_sim.py --seed 1
    python demos/algo/it_sim.py --seed 7 --outdir demos/algo/out

只依赖 numpy 2.x，不依赖 scipy / matplotlib。
"""

from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

import numpy as np

# ---------------------------------------------------------------- 常量与工况
DT = 1.0                 # 采样周期 s
QMAX_TRUE = 3000.0       # 电芯真实最大容量 mAh
QMAX_PACK = 3150.0       # 参数包初值（故意高 5%，看算法能否学回来）
DESIGN_CAP = 3000.0      # 设计容量 mAh

I_GAIN = 0.005           # 电流通道增益误差 +0.50%
I_OFF = 0.0012           # 电流通道失调 +1.2 mA
I_SIGMA = 0.0003         # 电流随机噪声 A
V_SIGMA = 0.0015         # 电压随机噪声 V
HYST = 0.0010            # 充放电 OCV 滞回 ±1.0 mV
TEMP_C = 25.0            # 环境温度（本 demo 恒温；真实标定需温度矩阵）

SOC_MIN = 2.0            # 放电截止 SOC %
SOC_FULL = 99.6          # 满充判定 SOC %
ANCHOR_REST_S = 240.0    # 静置多久才允许 OCV 锚定 s
ANCHOR_AVG = 120         # 锚定取最近多少点电压平均
QMAX_MIN_DSOC = 30.0     # Qmax 学习要求的最小 |dSOC| %
QMAX_MAX_DT = 6.0 * 3600.0
QMAX_ALPHA = 0.50        # Qmax 一阶滤波系数（演示加速；实车常用 0.1~0.3）
RA_ALPHA_DIV = 16        # Ra 学习率 1/16
STEADY_S = 30.0          # 电流稳定持续多久才允许学 Ra
CYCLE_S = 14400.0        # 单循环 4 h
N_CYCLE = 3

# SOC 分段的边界与中心（6 段），用于 Ra 学习查表
SOC_EDGES = np.array([0.0, 10.0, 30.0, 50.0, 70.0, 90.0, 100.0])
SOC_CENTERS = (SOC_EDGES[:-1] + SOC_EDGES[1:]) / 2.0
T_CENTERS = np.array([-10.0, 25.0, 45.0])   # 3 个温度段（本 demo 只用 25 C）

# 单循环工况：(持续秒数, 指令电流 A, 说明)，电流 > 0 为放电
CYCLE_PLAN = [
    (600.0, 0.0, "静置"),
    (2700.0, 3.0, "1C 放电"),
    (900.0, 0.0, "静置"),
    (1800.0, -1.0, "脉冲放电"),   # 特殊段：1.5 A / 20 s 开，40 s 关
    (900.0, 0.0, "静置"),
    (1800.0, -1.5, "0.5C 充电"),
    (900.0, 0.0, "静置"),
    (4200.0, -1.5, "0.5C 充电"),
    (600.0, 0.0, "静置"),
]


def sig(x: float) -> float:
    """数值稳定的 sigmoid。"""
    return 1.0 / (1.0 + math.exp(-x))


def ocv_truth(soc: float) -> float:
    """真实 OCV-SOC 曲线（V）。以 3~4.2 V 的合成曲线代替实测曲线。

    形状刻意做成"两端陡、中间平台"：30%~70% 区间斜率只有约 2 mV/%，
    这是 OCV 锚定最难受、也最能体现"平台区降权"的地方。
    """
    s = soc / 100.0
    return 3.02 + 0.18 * s + 0.36 * sig((s - 0.12) / 0.07) + 0.62 * sig((s - 0.88) / 0.055)


def ocv_truth_vec(soc: np.ndarray) -> np.ndarray:
    """ocv_truth 的数组版本，用于批量算表误差。"""
    s = np.asarray(soc, dtype=float) / 100.0
    return 3.02 + 0.18 * s + 0.36 / (1.0 + np.exp(-(s - 0.12) / 0.07)) \
        + 0.62 / (1.0 + np.exp(-(s - 0.88) / 0.055))


def ra_truth(soc: float, temp: float = TEMP_C) -> float:
    """真实内阻表（mΩ）：低 SOC / 高 SOC / 低温都更大。"""
    base = 36.0 + 55.0 * math.exp(-soc / 7.0) + 8.0 * math.exp(-(100.0 - soc) / 15.0)
    return base * math.exp(0.030 * (25.0 - temp))


def ocv_table(step: float) -> tuple[np.ndarray, np.ndarray]:
    """参数包里的 OCV 表：给定 SOC 步长（%）建表，Flash 里就存这个。"""
    grid = np.arange(0.0, 100.0 + 1e-9, step)
    return grid, ocv_truth_vec(grid)


OCV_GRID, OCV_VALS = ocv_table(2.5)        # 运行时用的表：2.5% 一个点
OCV_GRID5, OCV_VALS5 = ocv_table(5.0)      # 对照：更省 Flash 的 5% 表


def ocv_pack(soc: float) -> float:
    """算法看到的 OCV(SOC)：对参数包 5% 表做线性插值。"""
    return float(np.interp(soc, OCV_GRID, OCV_VALS))


def ocv_invert(v: float) -> float:
    """OCV 反查 SOC：对同一张表做反插值（真实固件用二分或查表+插值）。"""
    v = min(max(v, float(OCV_VALS[0])), float(OCV_VALS[-1]))
    return float(np.interp(v, OCV_VALS, OCV_GRID))


def ocv_slope(soc: float) -> float:
    """OCV 表在 SOC 处的局部斜率，mV/%。"""
    lo = max(0.0, soc - 2.5)
    hi = min(100.0, soc + 2.5)
    return (ocv_pack(hi) - ocv_pack(lo)) / (hi - lo) * 1000.0


def ra_bin(soc: float) -> int:
    """SOC -> Ra 分段号，0..5。"""
    idx = int(np.searchsorted(SOC_EDGES, soc, side="right")) - 1
    return min(max(idx, 0), len(SOC_CENTERS) - 1)


def ra_lookup(table: np.ndarray, soc: float, temp: float = TEMP_C) -> float:
    """按 SOC 段 + 温度段取 Ra（mΩ），真实固件还会在段内插值。"""
    j = int(np.argmin(np.abs(T_CENTERS - temp)))
    return float(table[j, ra_bin(soc)])


def profile(t_in_cycle: float) -> tuple[float, str]:
    """给定循环内时刻（s），返回指令电流（A）与工况名。"""
    acc = 0.0
    for dur, cur, label in CYCLE_PLAN:
        if t_in_cycle < acc + dur:
            if label == "脉冲放电":
                tt = t_in_cycle - acc
                on = (tt % 60.0) < 20.0
                return (1.5 if on else 0.0), ("脉冲放电" if on else "脉冲间隙")
            return cur, label
        acc += dur
    return 0.0, "静置"


# ---------------------------------------------------------------- 输出对齐
def disp_width(text: str) -> int:
    """按终端显示宽度算：CJK 字符占 2 列。"""
    return sum(2 if ord(ch) > 0x2E7F else 1 for ch in text)


def pad(text: str, width: int) -> str:
    return text + " " * max(0, width - disp_width(text))


def table_row(cells: list[str], widths: list[int]) -> str:
    return "  ".join(pad(c, w) for c, w in zip(cells, widths)).rstrip()


# ---------------------------------------------------------------- 主流程
def run(seed: int, outdir: str | None) -> int:
    rng = np.random.default_rng(seed)
    n = int(N_CYCLE * CYCLE_S / DT)
    noise_v = rng.normal(0.0, V_SIGMA, n)
    noise_i = rng.normal(0.0, I_SIGMA, n)

    # 参数包初值：Qmax 高 5%，Ra 整表高 10%
    ra_pack = np.array([[ra_truth(c, T_CENTERS[j]) * 1.10 for c in SOC_CENTERS]
                        for j in range(len(T_CENTERS))])
    ra_learn = ra_pack.copy()
    ra_cnt = np.zeros(ra_pack.shape, dtype=int)
    ra_skip_slope = 0        # 因 OCV 斜率过大被拒绝的 Ra 样本数

    # 状态
    soc_true = 100.0
    soc_cc = 100.0          # 纯库仑
    soc_ocv = 100.0         # 库仑 + OCV 锚定（Qmax 不学）
    soc_it = 100.0          # 完整 IT
    qmax_it = QMAX_PACK
    q_acc = 0.0             # 测得放电电量 mAh（积分所有估计器共用）
    hyst = HYST             # 充放电滞回状态
    err = np.zeros((n, 3))
    v_hist: list[float] = []

    rest_time = 0.0
    anchored = False
    steady = 0.0
    i_prev = 0.0
    last_anchor: dict | None = None
    anchors: list[dict] = []
    qmax_log: list[dict] = []
    proj: list[tuple[float, float, float]] = []
    hourly: list[dict] = []
    samples: list[dict] = []

    for k in range(n):
        t = k * DT
        cyc = int(t // CYCLE_S)
        cur_cmd, mode = profile(t % CYCLE_S)

        # 截止保护：满充停充、空电停放
        if cur_cmd < 0.0 and soc_true >= SOC_FULL:
            cur = 0.0
        elif cur_cmd > 0.0 and soc_true <= SOC_MIN:
            cur = 0.0
        else:
            cur = cur_cmd

        # 滞回：充电后 OCV 偏高、放电后偏低，静置期间保持
        if cur > 0.05:
            h_target = -HYST
        elif cur < -0.05:
            h_target = HYST
        else:
            h_target = hyst
        hyst += (h_target - hyst) * (1.0 - math.exp(-DT / 180.0))

        v_true = ocv_truth(soc_true) + hyst - cur * (ra_truth(soc_true) / 1000.0)
        i_meas = cur * (1.0 + I_GAIN) + I_OFF + noise_i[k]
        v_meas = v_true + noise_v[k]

        # 真值推进：A*s -> mAh 用 /3.6，SOC 用 mAh/Qmax*100
        soc_true -= cur * DT / 3.6 / QMAX_TRUE * 100.0
        q_acc += i_meas * DT / 3.6

        # 三个估计器推进（库仑积分用测量电流）
        soc_cc -= i_meas * DT / 3.6 / QMAX_PACK * 100.0
        soc_ocv -= i_meas * DT / 3.6 / QMAX_PACK * 100.0
        soc_it -= i_meas * DT / 3.6 / qmax_it * 100.0
        soc_cc = min(100.0, max(0.0, soc_cc))
        soc_ocv = min(100.0, max(0.0, soc_ocv))
        soc_it = min(100.0, max(0.0, soc_it))

        # ---- 静置判稳 + OCV 锚定 ----
        if abs(i_meas) < 0.010:
            rest_time += DT
            if rest_time >= ANCHOR_REST_S and not anchored:
                anchored = True
                v_avg = float(np.mean(v_hist[-ANCHOR_AVG:])) if v_hist else v_meas
                soc_a = ocv_invert(v_avg)
                slope = ocv_slope(soc_a)
                # 平台区降权：斜率越小，锚定越弱（避免把噪声放大成 SOC 跳变）
                w = min(0.85, 0.45 + 0.10 * slope)
                soc_ocv += w * (soc_a - soc_ocv)
                soc_it += w * (soc_a - soc_it)
                soc_ocv = min(100.0, max(0.0, soc_ocv))
                soc_it = min(100.0, max(0.0, soc_it))

                rec = {"cycle": int(k * DT // CYCLE_S) + 1, "t_h": k * DT / 3600.0,
                       "soc_a": soc_a, "slope": slope, "w": w,
                       "raw": None, "qmax_after": qmax_it, "note": "-"}
                # ---- Qmax 学习：两个可信锚点之间做电荷/容量比 ----
                if last_anchor is not None:
                    d_soc = soc_a - last_anchor["soc"]
                    d_q = q_acc - last_anchor["q"]
                    dt_a = (k - last_anchor["k"]) * DT
                    if abs(d_soc) < QMAX_MIN_DSOC:
                        rec["note"] = "拒绝: dSOC 不足"
                    elif dt_a > QMAX_MAX_DT:
                        rec["note"] = "拒绝: 锚点间隔过长"
                    else:
                        raw = -d_q / d_soc * 100.0
                        rec["raw"] = raw
                        if 0.75 * QMAX_PACK <= raw <= 1.25 * QMAX_PACK:
                            qmax_it += QMAX_ALPHA * (raw - qmax_it)
                            qmax_it = min(1.20 * QMAX_PACK, max(0.80 * QMAX_PACK, qmax_it))
                            rec["note"] = "接受"
                            rec["qmax_after"] = qmax_it
                            qmax_log.append({"cycle": rec["cycle"], "t_h": rec["t_h"],
                                             "d_soc": abs(d_soc), "d_q": abs(d_q),
                                             "raw": raw, "qmax": qmax_it})
                        else:
                            rec["note"] = "拒绝: 超出合理范围"
                anchors.append(rec)
                last_anchor = {"soc": soc_a, "q": q_acc, "k": k}
        else:
            rest_time = 0.0
            anchored = False
        v_hist.append(v_meas)

        # ---- Ra 学习：电流足够大且稳定、电压没有大跳变 ----
        is_steady = abs(i_meas) > 0.6 and abs(i_meas - i_prev) < 0.005
        steady = steady + DT if is_steady else 0.0
        if steady >= STEADY_S and (k % 5 == 0):
            j = int(np.argmin(np.abs(T_CENTERS - TEMP_C)))
            b = ra_bin(soc_it)
            slope = ocv_slope(soc_it)
            # Ra 只在 OCV 平台区学：陡区 1mV 电压误差就折合几 % SOC，越学越偏
            if slope < 10.0:
                ra_meas = (ocv_pack(soc_it) - v_meas) / i_meas * 1000.0
                if 0.5 * ra_pack[j, b] < ra_meas < 2.0 * ra_pack[j, b]:
                    ra_learn[j, b] += (ra_meas - ra_learn[j, b]) / RA_ALPHA_DIV
                    ra_cnt[j, b] += 1
                if k % 20 == 0:
                    proj.append((soc_it, v_meas, i_meas))
            else:
                ra_skip_slope += 1
        i_prev = i_meas

        err[k, 0] = soc_cc - soc_true
        err[k, 1] = soc_ocv - soc_true
        err[k, 2] = soc_it - soc_true

        if k % int(60.0 / DT) == 0:
            samples.append({"t_h": t / 3600.0, "mode": mode, "true": soc_true,
                            "cc": soc_cc, "ocv": soc_ocv, "it": soc_it})
        if k % int(3600.0 / DT) == 0 and k > 0:
            hourly.append({"t_h": t / 3600.0, "mode": mode, "true": soc_true,
                           "cc": soc_cc, "ocv": soc_ocv, "it": soc_it})

    # ------------------------------------------------------------ 指标计算
    def rmse(e: np.ndarray) -> float:
        return float(np.sqrt(np.mean(e ** 2)))

    def maxabs(e: np.ndarray) -> float:
        return float(np.max(np.abs(e)))

    def p95(e: np.ndarray) -> float:
        return float(np.percentile(np.abs(e), 95))

    # 收敛判定：Qmax 进入 ±1% 后不再越界
    conv_cycle = None
    conv_t = None
    ok_later = True
    for item in reversed(qmax_log):
        inside = abs(item["qmax"] - QMAX_TRUE) / QMAX_TRUE <= 0.01
        ok_later = ok_later and inside
        if ok_later and inside:
            conv_cycle = item["cycle"]
            conv_t = item["t_h"]
    # Ra / 投影残差
    proj_arr = np.array(proj) if proj else np.zeros((0, 3))
    if len(proj_arr):
        def proj_rms(table: np.ndarray) -> float:
            res = []
            for soc, v, i in proj_arr:
                ra = ra_lookup(table, float(soc)) / 1000.0
                res.append(ocv_pack(float(soc)) - (v + i * ra))
            return float(np.sqrt(np.mean(np.square(res)))) * 1000.0

        proj_before = proj_rms(ra_pack)
        proj_after = proj_rms(ra_learn)
    else:
        proj_before = proj_after = 0.0

    # ------------------------------------------------------------ 输出
    w = [10, 12, 14, 14, 16, 14, 10]
    print("=== Demo 1：IT 追踪仿真（库仑积分 + OCV 锚定 + Ra/Qmax 学习） ===")
    print(f"电芯 1S / {DESIGN_CAP:.0f}mAh，dt={DT:.1f}s，{N_CYCLE} 个循环共 "
          f"{n * DT / 3600.0:.1f}h，seed={seed}")
    print(f"测量误差：电压 sigma={V_SIGMA * 1000:.1f}mV；电流 +{I_GAIN * 100:.2f}% 增益、"
          f"+{I_OFF * 1000:.1f}mA 失调；OCV 滞回 +/-{HYST * 1000:.1f}mV")
    print(f"参数包初值：Qmax {QMAX_PACK:.0f}mAh（真值 {QMAX_TRUE:.0f}，"
          f"+{(QMAX_PACK / QMAX_TRUE - 1) * 100:.1f}%），Ra 表 +10.0%")
    print()

    print("[1] OCV 表：线性插值误差 vs 网格密度（对照 1% 真值曲线）")
    print(table_row(["SOC 区间", "斜率(mV/%)", "5%表误差(mV)", "2.5%表误差(mV)",
                     "2mV 折合 SOC(%)"], w[:5]))
    for lo, hi in [(0, 20), (20, 40), (40, 60), (60, 80), (80, 100)]:
        mid = (lo + hi) / 2.0
        slope = (ocv_truth(mid + 0.5) - ocv_truth(mid - 0.5)) * 1000.0
        nodes = np.arange(lo, hi + 0.001, 1.0)
        truth = ocv_truth_vec(nodes)
        e5 = float(np.max(np.abs(np.interp(nodes, OCV_GRID5, OCV_VALS5) - truth))) * 1000.0
        e25 = float(np.max(np.abs(np.interp(nodes, OCV_GRID, OCV_VALS) - truth))) * 1000.0
        print(table_row([f"{lo}-{hi}", f"{slope:.1f}", f"{e5:.1f}", f"{e25:.1f}",
                         f"{2.0 / slope:.2f}"], w[:5]))
    print()

    print("[2] SOC 误差抽样（每小时一行，误差 = 估计值 - 真值）")
    print(table_row(["循环", "时刻(h)", "工况", "真值(%)", "纯库仑(%)", "库仑+OCV(%)", "完整IT(%)"],
                    [6, 8, 12, 10, 12, 13, 11]))
    for row in hourly:
        print(table_row([str(int(row["t_h"] // 4) + 1), f"{row['t_h']:.2f}", row["mode"],
                         f"{row['true']:.2f}", f"{row['cc']:.2f}", f"{row['ocv']:.2f}",
                         f"{row['it']:.2f}"], [6, 8, 12, 10, 12, 13, 11]))
    print()

    print("[3] 全时段误差（同一批测量样本，三个估计器同场对比）")
    print(table_row(["估计器", "RMSE(%SOC)", "最大误差(%SOC)", "P95(%SOC)"], [16, 12, 15, 10]))
    for name, col in [("纯库仑", 0), ("库仑+OCV 锚定", 1), ("完整 IT", 2)]:
        print(table_row([name, f"{rmse(err[:, col]):.2f}", f"{maxabs(err[:, col]):.2f}",
                         f"{p95(err[:, col]):.2f}"], [16, 12, 15, 10]))
    cyc_rmse = []
    for c in range(N_CYCLE):
        seg = err[int(c * CYCLE_S / DT):int((c + 1) * CYCLE_S / DT), 2]
        cyc_rmse.append(f"C{c + 1} {rmse(seg):.2f}")
    print(f"  分循环 RMSE（完整 IT）：" + " / ".join(cyc_rmse))
    print()

    print(f"[4] Qmax 学习记录（|dSOC| >= {QMAX_MIN_DSOC:.0f}% 才允许更新，alpha={QMAX_ALPHA:.2f}）")
    print(table_row(["循环", "时刻(h)", "|dSOC|(%)", "|dQ|(mAh)", "原始估计", "滤波后", "偏差(%)"],
                    [6, 9, 10, 10, 10, 10, 9]))
    for item in qmax_log:
        dev = (item["qmax"] - QMAX_TRUE) / QMAX_TRUE * 100.0
        print(table_row([str(item["cycle"]), f"{item['t_h']:.2f}", f"{item['d_soc']:.1f}",
                         f"{item['d_q']:.0f}", f"{item['raw']:.0f}", f"{item['qmax']:.0f}",
                         f"{dev:+.2f}"], [6, 9, 10, 10, 10, 10, 9]))
    rejected = [a for a in anchors if a["note"].startswith("拒绝")]
    print(f"  锚点总数 {len(anchors)}，接受更新 {len(qmax_log)} 次，拒绝 {len(rejected)} 次")
    if rejected:
        from collections import Counter
        c = Counter(a["note"] for a in rejected)
        print("  拒绝原因：" + "，".join(f"{k.split(':')[1].strip()} {v} 次" for k, v in c.items()))
    print()

    print(f"[5] Ra 学习（25C，按 SOC 分段，alpha=1/{RA_ALPHA_DIV}；0-10% 段本工况未激励）")
    print(table_row(["SOC 段", "初值(mΩ)", "真值(mΩ)", "学后(mΩ)", "偏差(%)", "样本数"],
                    [10, 11, 11, 11, 10, 8]))
    devs = []
    for b in range(6):
        lo, hi = SOC_EDGES[b], SOC_EDGES[b + 1]
        center = SOC_CENTERS[b]
        pack_v = ra_pack[1, b]
        true_v = ra_truth(center)
        learn_v = ra_learn[1, b]
        cnt = int(ra_cnt[1, b])
        dev = (learn_v - true_v) / true_v * 100.0
        if cnt < 10:
            print(table_row([f"{lo:.0f}-{hi:.0f}", f"{pack_v:.1f}", f"{true_v:.1f}",
                             "未激励", "-", str(cnt)], [10, 11, 11, 11, 10, 8]))
        else:
            devs.append(abs(dev))
            print(table_row([f"{lo:.0f}-{hi:.0f}", f"{pack_v:.1f}", f"{true_v:.1f}",
                             f"{learn_v:.1f}", f"{dev:+.1f}", str(cnt)], [10, 11, 11, 11, 10, 8]))
    mean_dev_before = 10.0
    mean_dev_after = float(np.mean(devs)) if devs else 0.0
    print(f"  Ra 平均绝对偏差：初值 {mean_dev_before:.1f}% -> 学后 {mean_dev_after:.1f}%"
          f"（陡坡区 {ra_skip_slope} 个样本被拒绝）")
    print(f"  负载压降投影残差 RMS：初值 {proj_before:.1f}mV -> 学后 {proj_after:.1f}mV")
    print()

    print("[6] 收敛结论")
    print(f"  Qmax：{QMAX_PACK:.0f} -> {qmax_it:.0f}mAh（真值 {QMAX_TRUE:.0f}，"
          f"最终偏差 {(qmax_it - QMAX_TRUE) / QMAX_TRUE * 100:+.2f}%）")
    if conv_cycle is not None:
        print(f"  Qmax 进入 +/-1% 的时间：第 {conv_cycle} 循环 / t={conv_t:.1f}h")
    print(f"  SOC 误差：纯库仑 RMSE {rmse(err[:, 0]):.2f}% -> 完整 IT {rmse(err[:, 2]):.2f}%（"
          f"降低 {(1.0 - rmse(err[:, 2]) / rmse(err[:, 0])) * 100:.0f}%）")

    # ------------------------------------------------------------ 可选落盘
    if outdir:
        out = Path(outdir)
        out.mkdir(parents=True, exist_ok=True)
        with (out / "soc_error.csv").open("w", encoding="utf-8", newline="") as f:
            f.write("t_h,mode,soc_true,soc_cc,soc_ocv,soc_it,err_cc,err_ocv,err_it\n")
            for s in samples:
                f.write(f"{s['t_h']:.3f},{s['mode']},{s['true']:.3f},{s['cc']:.3f},"
                        f"{s['ocv']:.3f},{s['it']:.3f},{s['cc'] - s['true']:.3f},"
                        f"{s['ocv'] - s['true']:.3f},{s['it'] - s['true']:.3f}\n")
        with (out / "qmax_log.csv").open("w", encoding="utf-8", newline="") as f:
            f.write("cycle,t_h,d_soc,d_q,raw,qmax,dev_pct\n")
            for item in qmax_log:
                dev = (item["qmax"] - QMAX_TRUE) / QMAX_TRUE * 100.0
                f.write(f"{item['cycle']},{item['t_h']:.2f},{item['d_soc']:.2f},"
                        f"{item['d_q']:.1f},{item['raw']:.1f},{item['qmax']:.1f},{dev:.3f}\n")
        print(f"\n[CSV] 已写入 {out}/soc_error.csv（{len(samples)} 行）与 qmax_log.csv")
    return 0


def main(argv: list[str] | None = None) -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass
    ap = argparse.ArgumentParser(description="IT 类 SOC 算法仿真台架（Demo 1）")
    ap.add_argument("--seed", type=int, default=1, help="随机种子（默认 1，输出可复现）")
    ap.add_argument("--outdir", default=None, help="可选：把逐分钟误差与 Qmax 记录写成 CSV")
    args = ap.parse_args(argv)
    return run(args.seed, args.outdir)


if __name__ == "__main__":
    raise SystemExit(main())
