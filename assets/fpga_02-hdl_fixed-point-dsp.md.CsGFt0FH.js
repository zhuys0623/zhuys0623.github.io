import{_ as d,o as n,c as a,a6 as e}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"定点数、乘加链与 DSP 流水：位宽、饱和与舍入","description":"定点 DSP 的误差不只来自量化位数：截断带来直流偏置，回绕会把满幅信号翻转成反号，累加位宽不够会吃掉动态范围。本文用 15 抽头 FIR 的 Python 模型量化 SQNR、偏置与饱和/回绕差异，并给出 DSP48 映射、流水与检查清单。","frontmatter":{"title":"定点数、乘加链与 DSP 流水：位宽、饱和与舍入","description":"定点 DSP 的误差不只来自量化位数：截断带来直流偏置，回绕会把满幅信号翻转成反号，累加位宽不够会吃掉动态范围。本文用 15 抽头 FIR 的 Python 模型量化 SQNR、偏置与饱和/回绕差异，并给出 DSP48 映射、流水与检查清单。","outline":[2,3]},"headers":[],"relativePath":"fpga/02-hdl/fixed-point-dsp.md","filePath":"fpga/02-hdl/fixed-point-dsp.md","lastUpdated":1798101588000}'),r={name:"fpga/02-hdl/fixed-point-dsp.md"};function i(o,t,s,l,p,h){return n(),a("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">FPGA · 02 HDL · 定点与 DSP</div><h1>定点数、乘加链与 DSP 流水：位宽、饱和与舍入</h1><p class="doc-lead"> 很多算法在浮点仿真里精度绰绰有余，换成定点 RTL 后却出现底噪、直流偏置，强信号一来还振荡。问题通常不在“Q 格式选错了一位”，而在乘法位宽增长、累加器截断、舍入方式与溢出处理没有一起设计：截断让误差单向累积成直流偏置，回绕把 +1.05 变成 −0.95，累加器少几位就丢掉小信号。本文以 15 抽头低通 FIR 为例，把每个节点的 Q 格式与位宽写清，用可复算的定点/浮点对比量化 SQNR、偏置和满幅阶跃的饱和行为，再落到 DSP 切片、预加器、流水与工程检查清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-HDL-DSP</span><span class="chip">章节：02 HDL 与设计方法</span><span class="chip">适用：Xilinx 7 Series DSP48E1 / UltraScale+ DSP48E2 与 Intel 可变精度 DSP 的定点乘加链</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、定点链为什么-仿真精度够、上板噪声大" tabindex="-1">一、定点链为什么“仿真精度够、上板噪声大” <a class="header-anchor" href="#一、定点链为什么-仿真精度够、上板噪声大" aria-label="Permalink to &quot;一、定点链为什么“仿真精度够、上板噪声大”&quot;">​</a></h2><p> 一块音频/振动采集板用 16 位 ADC 采样，在 FPGA 里做 15 抽头低通滤波与 1.1 倍增益，再送到 16 位 DAC。浮点仿真算出通带纹波与阻带衰减都合格，定点 RTL 仿真也“有输出”，但实测底噪偏高、小信号时出现直流偏移；偶发大信号冲击时，后级环路会短时振荡。排查发现三处问题：输出右移采用算术截断，误差总是向下取整，平均约 −0.5 LSB 的直流偏置被后级积分器放大；累加器用了 32 位，15 个 Q1.15×Q1.15 乘积求和时高位溢出；满幅阶跃时输出超出 ±1.0 被直接回绕，+1.05 变成 −0.95，反馈环路把符号翻转当成反相误差，产生振荡。 </p><p> 这三个问题对应定点 DSP 的三条主线：位宽增长与动态范围、舍入方式与偏置、溢出处理与饱和。它们不是彼此独立的小技巧：乘法位宽决定累加器宽度，累加器宽度与舍入点决定舍入误差与是否溢出，溢出处理又决定误差是“限幅”还是“翻转”。把这条链画出来，给每个节点标注 Q 格式、位宽、范围和精度，再决定哪里截断、哪里饱和、哪里打拍，比在 RTL 里逐个试参数可靠得多。 </p><div class="callout key"><div class="callout-title">定点设计先写三张清单</div><p>一，每个节点的 Q 格式与最坏范围（含系数与输入同时取极值）；二，每个乘加链的位宽增长与累加器余量；三，每个输出的舍入方式与溢出策略。三张清单确认后，再谈 DSP 映射、流水与资源；否则综合报告再漂亮，也可能在满幅或小信号条件下失效。</p></div><h2 id="二、q-格式与位宽增长-从乘法到累加器" tabindex="-1">二、Q 格式与位宽增长：从乘法到累加器 <a class="header-anchor" href="#二、q-格式与位宽增长-从乘法到累加器" aria-label="Permalink to &quot;二、Q 格式与位宽增长：从乘法到累加器&quot;">​</a></h2><p> Q 格式把定点数写成“整数位 + 小数位”。Q1.15 是 16 位有符号补码，1 位符号 + 15 位小数，表示范围 [−1, 1−2⁻¹⁵]，分辨率 1 LSB = 2⁻¹⁵ ≈ 3.05×10⁻⁵。两个 Q1.15 相乘得到 Q2.30（32 位，范围约 ±2）；15 个这样的乘积相加，最坏幅度可达 15×1.0，需要 5 位整数部分（含符号）加 30 位小数，即至少 35 位；取 16 位系数之和的实际最大值约 1.1，但设计时必须按“最坏乘积之和”估宽度，不能按当前系数凑。FPGA 的 DSP 切片通常提供 48 位累加器，足够覆盖 15 抽头甚至更长的链，但把累加器“省”成 32 位或提前右移，就会牺牲动态范围或引入额外舍入。 </p><p> 右移位置也很关键。乘积是 Q2.30，累加后右移 15 位得到 Q2.15（17 位，含 2 位整数），再饱和到 16 位 Q1.15。若在每个乘积后立刻右移 15 位再累加，每个乘积都多一次舍入，15 次舍入误差会累积，SQNR 明显变差；正确做法是让累加器保持完整 Q5.30（或 48 位）精度，只在最终输出做一次舍入与饱和。抽取/内插或多级滤波时，每一级都要重新定义 Q 格式与增益，级联的位宽增长要逐级算，不要“全局都用 Q1.15”然后每级都截断。 </p><pre><code>15 抽头 FIR 的位宽增长（输入/系数 Q1.15，累加器 48 位）：
  输入 x[n]        : Q1.15, 16 bit, 范围 [-1, 1-2^-15], 1 LSB = 3.05e-5
  系数 h[k]        : Q1.15, 16 bit, 同一量纲；sum(hq) = 36046 (~1.10)
  乘积 x*h         : Q2.30, 32 bit, 范围约 ±2
  15 项累加 acc    : 最坏 ±15 -&gt; 需 5 位整数 + 30 位小数 ≈ 35 bit；取 48 bit（DSP 累加器）
  右移 15 位       : Q2.15, 17 bit, 范围约 ±2（含滤波过冲）
  饱和到 16 位     : Q1.15, 16 bit, 范围 [-1, 1-2^-15]
  对称预加         : x[n]+x[n-14] 为 Q2.15（17 bit），再乘 Q1.15 系数 -&gt; Q3.30（需 33 bit 以上）
  注意：预加先做可省一半乘法，但必须多留 1 位，不要用 16 位直接相加后溢出。</code></pre><div class="table-wrap"><table class="data"><caption>表 1：15 抽头 FIR 各节点的 Q 格式、位宽与范围（条件：输入与系数均为 Q1.15 有符号补码；累加按最坏乘积和估算，实际取 48 位；用 16 位输出 Q1.15）</caption><thead><tr><th>节点</th><th>Q 格式</th><th>位宽</th><th>范围（近似）</th><th>分辨率/误差</th><th>设计要点</th></tr></thead><tbody><tr><td>输入 x[n]</td><td>Q1.15</td><td>16 bit</td><td>[−1, +0.99997]</td><td>3.05×10⁻⁵</td><td>ADC 饱和/增益缩放后量化；注意满幅负端 −1 可表示</td></tr><tr><td>系数 h[k]</td><td>Q1.15</td><td>16 bit</td><td>[−1, +0.99997]</td><td>3.05×10⁻⁵</td><td>量化后检查 sum 与频响；增益 1.1 由整体系数缩放实现</td></tr><tr><td>乘积 x·h</td><td>Q2.30</td><td>32 bit</td><td>约 ±2</td><td>9.3×10⁻¹⁰</td><td>DSP 18×27 乘法器可容纳 16×16 有符号</td></tr><tr><td>累加 acc</td><td>Q5.30</td><td>≥35 bit，取 48 bit</td><td>约 ±16</td><td>9.3×10⁻¹⁰</td><td>保持全精度到输出前；不要在每项后提前右移</td></tr><tr><td>舍入/移位后</td><td>Q2.15</td><td>17 bit</td><td>约 ±2</td><td>1 LSB=3.05×10⁻⁵</td><td>右移 15 位并做 round-half-even；保留整数位防过冲</td></tr><tr><td>输出饱和</td><td>Q1.15</td><td>16 bit</td><td>[−1, +0.99997]</td><td>3.05×10⁻⁵</td><td>超出范围钳位，不允许回绕；或用 18 位输出留余量</td></tr></tbody></table></div><h2 id="三、舍入与饱和-截断的直流偏置、回绕的灾难" tabindex="-1">三、舍入与饱和：截断的直流偏置、回绕的灾难 <a class="header-anchor" href="#三、舍入与饱和-截断的直流偏置、回绕的灾难" aria-label="Permalink to &quot;三、舍入与饱和：截断的直流偏置、回绕的灾难&quot;">​</a></h2><p> 舍入方式决定了“丢弃的低位怎么处理”。算术右移（向下取整）实现最简单，但误差总在 [−1, 0) LSB 之间，统计平均约为 −0.5 LSB；对随机信号，这相当于在每个输出上加了一个负的直流偏置，对音频是底噪/偏移，对闭环控制是被积分器累积的稳态误差。加 0.5 LSB 再截断（round-half-up）把平均偏置拉回零附近，但对负数与正数的舍入不对称，仍有 ±0.25 LSB 的残余偏差；round-half-to-even（银行家舍入）在统计上更中性，适合需要低偏置的信号链。代价是逻辑略多，但在 48 位→16 位的输出级，这点逻辑通常可以接受。 </p><p> 溢出处理比舍入更致命。回绕（wrap）在累加器高位溢出时把最大正数变成最小负数，误差接近满量程 2.0；对控制环路或 AGC，这种符号翻转会让环路误判方向，直接振荡。饱和（saturate）把超出范围的值钳到最大/最小值，误差被限制在过冲幅度内（例如 0.061），至少保持方向与稳定性。工程上应在输出级饱和，并在内部关键节点（如累加、级联）确认最坏情况下是否需要更宽位宽或中间饱和；不要把“不会溢出”当作假设，而要用最坏输入与最大增益算一遍。 </p><div class="table-wrap"><table class="data"><caption>表 2：舍入与溢出策略对比（条件：15 抽头 FIR，Q1.15 输入/系数，48 位累加；小信号为双音 0.40+0.20 幅度，阶跃为 ±0.95、系数和 1.10；数值来自本文 Demo）</caption><thead><tr><th>策略</th><th>实现</th><th>小信号 SQNR</th><th>平均误差（偏置）</th><th>最大误差</th><th>适用与注意</th></tr></thead><tbody><tr><td>截断（向下取整）+ 回绕</td><td><code>acc &gt;&gt; 15</code>，再取低 16 位</td><td>84.67 dB</td><td>−0.516 LSB</td><td>1.00 LSB（小信号）</td><td>最省逻辑；有直流偏置，且溢出翻转，仅适合对偏置不敏感的中间级</td></tr><tr><td>截断 + 饱和</td><td>右移后钳位到 16 位</td><td>84.67 dB</td><td>−0.516 LSB</td><td>过冲 0.061（阶跃）</td><td>避免回绕灾难，但直流偏置仍在；闭环系统慎用</td></tr><tr><td>半入（+0.5 LSB）+ 饱和</td><td><code>(acc + 2¹⁴) &gt;&gt; 15</code> 后钳位</td><td>90.93 dB</td><td>+0.003 LSB</td><td>0.50 LSB</td><td>逻辑简单、偏置很低；负数舍入仍有轻微不对称</td></tr><tr><td>银行家舍入 + 饱和</td><td>看余数与最低位奇偶，就近取偶</td><td>90.93 dB</td><td>+0.003 LSB</td><td>0.50 LSB</td><td>统计最中性，适合音频/精密测量输出级；需少量组合逻辑</td></tr></tbody></table></div><h2 id="四、可运行-demo-15-抽头-fir-的定点误差与饱和" tabindex="-1">四、可运行 Demo：15 抽头 FIR 的定点误差与饱和 <a class="header-anchor" href="#四、可运行-demo-15-抽头-fir-的定点误差与饱和" aria-label="Permalink to &quot;四、可运行 Demo：15 抽头 FIR 的定点误差与饱和&quot;">​</a></h2><p> 下面脚本用 numpy 构造一个 15 抽头 Hamming 窗 sinc 低通（截止 0.10 周期/样本），系数归一后乘 1.10 以制造满幅过冲，再量化到 Q1.15。脚本用整数乘加模拟 48 位累加器，分别比较截断、半入、银行家舍入与饱和/回绕：先以两音小信号看 SQNR 与直流偏置，再以 ±0.95 阶跃看过冲样本在饱和与回绕下的行为。系数与输入都是实际可复算的量化值，不依赖硬件或第三方 DSP 库。 </p><pre><code>&quot;&quot;&quot;15 抽头低通 FIR 的定点/浮点对比：位宽增长、舍入、饱和与 SQNR。&quot;&quot;&quot;
import numpy as np

N_TAP, TAPS_GAIN, NS = 15, 1.10, 512
rng = np.random.default_rng(20261224)

def q15(x):
    return np.clip(np.round(np.asarray(x) * 32768), -32768, 32767).astype(np.int64)

# Hamming 窗 sinc 低通，归一化到 1 后乘 1.10（留出饱和观察点）
m = np.arange(N_TAP) - (N_TAP - 1) / 2
fc = 0.10
h = 2 * fc * np.sinc(2 * fc * m) * (0.54 - 0.46 * np.cos(2 * np.pi * np.arange(N_TAP) / (N_TAP - 1)))
h = h / h.sum() * TAPS_GAIN
hq = q15(h)
print(&quot;== 1. 系数（Q1.15） ==&quot;)
print(&quot;h =&quot;, np.round(h, 4).tolist())
print(&quot;hq=&quot;, hq.tolist(), &quot; sum(hq) =&quot;, int(hq.sum()), &quot; 系数量化最大误差 =&quot;, f&quot;{np.max(np.abs(h-hq/32768)):.2e}&quot;)

def round_even(acc, sh=15):
    q = acc &gt;&gt; sh
    r = acc - (q &lt;&lt; sh)
    half = 1 &lt;&lt; (sh - 1)
    if r &gt; half or (r == half and (q &amp; 1)):
        q += 1
    return q

def sat16(v):
    return max(-32768, min(32767, v))

def wrap16(v):
    return ((v + 32768) % 65536) - 32768

def fir_fixed(xq, mode=&quot;even_sat&quot;, clip=True):
    out = []
    for n in range(len(xq)):
        acc = 0
        for k in range(N_TAP):
            if n - k &gt;= 0:
                acc += int(xq[n - k]) * int(hq[k])
        if mode == &quot;trunc&quot;:
            v = acc &gt;&gt; 15
        elif mode == &quot;half_up&quot;:
            v = (acc + (1 &lt;&lt; 14)) &gt;&gt; 15
        else:
            v = round_even(acc, 15)
        out.append(sat16(v) if clip else wrap16(v))
    return np.array(out, dtype=np.int64)

# 小信号：两音，避免输出饱和
n = np.arange(NS)
x = 0.40 * np.sin(2 * np.pi * 0.031 * n) + 0.20 * np.sin(2 * np.pi * 0.093 * n + 0.4)
xq = q15(x)
xf, hf = xq / 32768.0, hq / 32768.0
y_ref = np.convolve(xf, hf, mode=&quot;full&quot;)[:NS]

print(&quot;\\n== 2. 小信号：舍入方式对 SQNR 与直流偏置的影响 ==&quot;)
print(f&quot;输入峰值 {np.max(np.abs(x)):.3f}，理想输出峰值 {np.max(np.abs(y_ref)):.3f}（无饱和）&quot;)
for mode, clip in [(&quot;trunc&quot;, False), (&quot;trunc&quot;, True), (&quot;half_up&quot;, True), (&quot;even&quot;, True)]:
    y = fir_fixed(xq, mode, clip) / 32768.0
    sl = slice(N_TAP, NS)
    err = y[sl] - y_ref[sl]
    sqnr = 10 * np.log10(np.sum(y_ref[sl] ** 2) / np.sum(err ** 2))
    bias_lsb = np.mean(err) * 32768
    print(f&quot;{mode:&lt;8}{&#39;饱和&#39; if clip else &#39;回绕&#39;}: SQNR {sqnr:6.2f} dB, 平均误差 {bias_lsb:+.3f} LSB, 最大误差 {np.max(np.abs(err))*32768:.2f} LSB&quot;)

# 满幅阶跃：观察溢出
step = np.concatenate([np.full(128, 0.95), np.full(128, -0.95)])
xqs = q15(step)
y_ref_s = np.convolve(xqs / 32768.0, hf, mode=&quot;full&quot;)[:len(step)]
ys, yw = fir_fixed(xqs, &quot;even&quot;, True) / 32768.0, fir_fixed(xqs, &quot;even&quot;, False) / 32768.0
print(&quot;\\n== 3. 满幅 ±0.95 阶跃：饱和 vs 回绕 ==&quot;)
print(f&quot;理想输出范围 [{y_ref_s.min():.3f}, {y_ref_s.max():.3f}]，超出 ±1.0 的样本数 = {int(np.sum(np.abs(y_ref_s) &gt; 1.0))}&quot;)
print(f&quot;饱和输出范围 [{ys.min():.3f}, {ys.max():.3f}]，最大误差 {np.max(np.abs(ys-y_ref_s)):.3f}&quot;)
print(f&quot;回绕输出范围 [{yw.min():.3f}, {yw.max():.3f}]，最大误差 {np.max(np.abs(yw-y_ref_s)):.3f}&quot;)
idx = int(np.argmax(np.abs(yw - y_ref_s)))
print(f&quot;回绕最坏样本 n={idx}: 理想 {y_ref_s[idx]:+.3f}，饱和 {ys[idx]:+.3f}，回绕 {yw[idx]:+.3f}&quot;)</code></pre><p> 运行环境：Python 3.10+ 与 numpy，保存为 <code>fixed_point_demo.py</code> 后执行 <code>python fixed_point_demo.py</code>。实际输出如下： </p><pre><code>== 1. 系数（Q1.15） ==
h = [-0.004, -0.0045, 0.0, 0.0234, 0.074, 0.1429, 0.2039, 0.2284, 0.2039, 0.1429, 0.074, 0.0234, 0.0, -0.0045, -0.004]
hq= [-129, -147, 0, 766, 2426, 4683, 6682, 7484, 6682, 4683, 2426, 766, 0, -147, -129]  sum(hq) = 36046  系数量化最大误差 = 1.52e-05

== 2. 小信号：舍入方式对 SQNR 与直流偏置的影响 ==
输入峰值 0.469，理想输出峰值 0.422（无饱和）
trunc   回绕: SQNR  84.67 dB, 平均误差 -0.516 LSB, 最大误差 1.00 LSB
trunc   饱和: SQNR  84.67 dB, 平均误差 -0.516 LSB, 最大误差 1.00 LSB
half_up 饱和: SQNR  90.93 dB, 平均误差 +0.003 LSB, 最大误差 0.50 LSB
even    饱和: SQNR  90.93 dB, 平均误差 +0.003 LSB, 最大误差 0.50 LSB

== 3. 满幅 ±0.95 阶跃：饱和 vs 回绕 ==
理想输出范围 [-1.061, 1.061]，超出 ±1.0 的样本数 = 240
饱和输出范围 [-1.000, 1.000]，最大误差 0.061
回绕输出范围 [-0.983, 0.983]，最大误差 2.000
回绕最坏样本 n=11: 理想 +1.053，饱和 +1.000，回绕 -0.947</code></pre><p> 这组输出把三件事量化得很清楚。第一，舍入不是“差 1 LSB 的小事”：截断的平均误差是 −0.516 LSB，几乎就是理论上的 −0.5 LSB 直流偏置；换成半入或银行家舍入后，平均误差降到 +0.003 LSB，小信号 SQNR 从 84.67 dB 提升到 90.93 dB，差 6.26 dB。第二，在 15 抽头、系数和 1.10 的设定下，±0.95 阶跃有 240 个样本的理想输出超出 ±1.0，峰值 1.061；饱和把误差限制在 0.061，而回绕在 n=11 处把 +1.053 变成 −0.947，误差 2.000，符号完全反转。第三，小信号下饱和与回绕没有区别（都没溢出），所以只测小信号永远发现不了回绕问题。 </p><p> 复现与改参：把 <code>TAPS_GAIN</code> 从 1.10 改回 1.0，满幅阶跃的过冲会变小但窗口滤波仍可能有少量过冲；把系数换成更高增益的均衡器，饱和样本会明显增多；把累加器从 48 位截成 32 位，在 15 项累加时最高位会溢出，结果可能出现周期性翻转。读者可以用上述脚本做“只改一处”的实验，确认每一处位宽/舍入/饱和决策各自贡献了什么。 </p><div class="table-wrap"><table class="data"><caption>表 3：15 抽头对称 FIR 映射到 DSP 的资源、吞吐与延迟（条件：16 位 Q1.15 输入/系数、48 位累加、流水实现、主时钟 250 MHz；DSP 数量按对称预加后 8 个乘法器估算，具体以综合与器件手册为准）</caption><thead><tr><th>项目</th><th>方案</th><th>数量/延迟</th><th>说明</th></tr></thead><tbody><tr><td>乘法器</td><td>对称预加：x[n−k]+x[n−14+k] 后乘 h[k]</td><td>8 个乘法（7 对 + 中心）</td><td>比直接 15 个乘法省近一半；预加结果需 17 位防溢出</td></tr><tr><td>DSP 切片</td><td>每乘法 1 个 DSP48E2（27×18 有符号）</td><td>8 个 DSP</td><td>若不做对称预加则 15 个；累加可借 DSP 内部 48 位 ALU 与级联</td></tr><tr><td>累加器</td><td>48 位，最后右移 15 位</td><td>1 个 48 位累加（或级联）</td><td>无需中间饱和；若用外部 LUT 实现，注意进位链与位宽</td></tr><tr><td>流水与延迟</td><td>输入寄存 + 乘法寄存 + 加法树/累加 + 舍入饱和寄存</td><td>约 4–5 拍（16–20 ns @250 MHz）</td><td>吞吐 1 样本/周期 = 250 MSPS；延迟增加不影响流式吞吐</td></tr><tr><td>其他逻辑</td><td>对称预加 7 个 17 位加法、系数 ROM/寄存器、舍入与饱和、控制</td><td>数百 LUT 量级</td><td>系数可放在寄存器或 ROM；多通道可共享系数</td></tr></tbody></table></div><h2 id="五、乘加链到-dsp-流水-映射、级联与吞吐" tabindex="-1">五、乘加链到 DSP 流水：映射、级联与吞吐 <a class="header-anchor" href="#五、乘加链到-dsp-流水-映射、级联与吞吐" aria-label="Permalink to &quot;五、乘加链到 DSP 流水：映射、级联与吞吐&quot;">​</a></h2><p> 定点算法落到 FPGA 时，要同时决定“用几个 DSP、多少拍、怎么流水”。以 15 抽头 FIR 为例：输入 250 MSPS、时钟 250 MHz，直接实现每周期处理 1 样本，需要每周期完成 15 次乘加；用对称预加把乘法降到 8 次，8 个 DSP 并行即可。若时钟只有 100 MHz 而数据率仍是 250 MSPS，就得每周期处理 2.5 个样本，无法用 1 样本/周期的结构，要么提高时钟、要么更多并行、要么换更高阶的多相结构。设计前先算“每周期要做多少次乘加”，再决定 DSP 数量与时钟，而不是先写 RTL 再看资源。 </p><p> 流水线要在乘加链的关键位置切分。以 250 MHz 为例，单周期完成 16×16 乘法加 15 项累加、再舍入饱和，组合路径太长；通常把输入寄存、乘法、加法树/累加、输出舍入饱和分到 3–5 级流水。流水不会改变吞吐（仍每周期 1 样本），只增加延迟；对 FIR、抽取、内插这类流式处理，延迟通常可接受，但要对齐不同路径的延迟并处理复位/清空（如帧边界、通道切换）。DSP48 的预加器、乘法器和 48 位 ALU 可以在一两个 DSP 内完成乘加，但级联链有专用布线，布局时要把相关 DSP 放在同一列并避免跨区域；如果综合器把乘法拆到 LUT，时序与资源都会变差。 </p><p> 设计者还要决定是否复用 DSP。多通道系统里，若每个通道都按最高采样率铺 DSP，资源会线性上涨；若多个低速通道可以时分复用同一组 DSP，则用更高时钟与调度逻辑换面积。复用会带来调度、缓冲与控制复杂度，且每个通道的累加器要独立保存；在固定延迟要求的闭环里，复用还可能引入抖动。Synthesis 文章会展开折叠与资源推断；在定点设计阶段，先把“每样本 MAC 数 × 速率”与“DSP 可用数量 × 时钟”算清，再决定并行或复用。 </p><pre><code>可综合的舍入与饱和片段（SystemVerilog，示意；累加器 48 位 Q5.30，输出 Q1.15）：
  function automatic logic signed [15:0] round_sat_q15(input logic signed [47:0] acc);
    logic signed [47:0] q;
    // 银行家舍入：先算术右移 15 位，再看余数 half 与最低位奇偶
    q = acc &gt;&gt;&gt; 15;                     // 有符号算术右移，保留 48 位符号扩展
    if ((acc[14:0] &gt; 15&#39;d16384) ||
        ((acc[14:0] == 15&#39;d16384) &amp;&amp; q[0])) q = q + 48&#39;sd1;
    if (q &gt; 48&#39;sd32767)       round_sat_q15 = 16&#39;sh7fff;
    else if (q &lt; -48&#39;sd32768) round_sat_q15 = 16&#39;sh8000;
    else                      round_sat_q15 = q[15:0];
  endfunction
  // 注意：上面 acc 是 Q5.30，算术右移 15 后为 Q5.15（Q 格式的整数位仍保留），
  // 再由 q 的范围判断饱和；综合前用穷举/随机仿真核对边界（尤其负数与 tie 情况）。</code></pre><h2 id="六、失效反例-只测小信号-agc-环路在大信号下振荡" tabindex="-1">六、失效反例：只测小信号，AGC 环路在大信号下振荡 <a class="header-anchor" href="#六、失效反例-只测小信号-agc-环路在大信号下振荡" aria-label="Permalink to &quot;六、失效反例：只测小信号，AGC 环路在大信号下振荡&quot;">​</a></h2><p> 某振动采集通道在滤波后接自动增益控制（AGC）：检测输出幅度，若超过阈值就降低增益，环路用积分器缓慢调整。研发阶段用 0.3 满幅正弦测试，谱线与底噪都正常；现场遇到冲击信号，幅度达到 ±0.95 满幅，输出突然出现持续数秒的振荡。日志显示 AGC 在增益最低档与相邻档之间来回跳。复现后发现，冲击瞬间滤波器输出超过 1.0（峰值 1.06 左右），输出级采用回绕，+1.05 被映射成 −0.95；AGC 的幅度检测把负值当作反向误差，积分器朝相反方向调整增益，下一拍又翻转，形成极限环。 </p><p> 第二个问题是小信号的直流偏置：音频通道在安静环境下有轻微“嘶嘶”与直流漂移，测量发现输出平均误差约 −0.5 LSB，来自多次截断；后级直流伺服/积分器把它当成有效信号去抵消，反而让低频响应变差。修复包括：输出级改为银行家舍入 + 饱和，累加器保持 48 位全精度到最后一级；AGC 检测取绝对值并加滞后/限速，避免在阈值附近抖动；在仿真与测试中加入满幅阶跃、小信号双音、直流输入、长时间随机化与复位中途清空等用例。改后高温与冲击测试未再出现振荡。 </p><p> 这个案例的教训是：定点验证不能只看“输出波形像不像”，还要看 worst-case 数值行为。至少要做三类测试：小信号（看 SQNR、底噪与直流偏置）、满幅/过冲（看饱和与符号是否正确）、边界输入（最大负值 −1、直流、阶跃、突发）。如果只用中等幅度正弦做功能验证，截断偏置和回绕翻转都不会暴露。测试平台应在固定随机种子之外加入定向边界向量，并把“全 0、全 1、−1、最大正”等极端值覆盖进去。 </p><div class="table-wrap"><table class="data"><caption>表 4：定点 DSP 常见失效、定位与修复（条件：Q1.15 乘加链、输出到 16 位；按本文模型与公开工程实践归纳）</caption><thead><tr><th>现象</th><th>根因</th><th>验证/定位</th><th>修复</th></tr></thead><tbody><tr><td>底噪偏高或输出直流偏移</td><td>截断（向下取整）带来 −0.5 LSB 偏置，级联累积</td><td>小信号统计平均误差；SQNR 对比</td><td>最终输出用 round-half-even；减少中间舍入；累加器保持全精度</td></tr><tr><td>大信号冲击后振荡/反向</td><td>回绕导致符号翻转，反馈环误判</td><td>满幅阶跃与过冲测试；看输出符号</td><td>输出饱和；扩大整数位；AGC 检测加绝对值/滞后</td></tr><tr><td>小信号丢失/噪声大</td><td>累加器位宽不足或过早右移，动态范围被压缩</td><td>逐级查看 Q 格式与范围；扫输入幅度</td><td>累加器 ≥ 最坏乘积和位宽（取 48 位）；只在输出级移位</td></tr><tr><td>系数换了频响就错</td><td>系数 Q 格式/缩放不一致或对称预加溢出</td><td>检查 hq 与 sum；预加位宽；频响对比</td><td>统一 Q 格式与增益；预加结果多留 1 位；重算饱和点</td></tr><tr><td>资源/时序不达标</td><td>乘法落到 LUT、流水不足、DSP 未级联或跨列布局</td><td>综合报告看 DSP 用量与关键路径；时序报告</td><td>用 DSP48 原语/推断属性；按乘加链切流水；布局约束</td></tr><tr><td>多通道结果串位</td><td>复用累加器未清空或通道切换时状态未复位</td><td>随机通道切换 + 复位仿真；边界向量</td><td>每通道独立累加器或显式清空；帧/通道边界同步</td></tr></tbody></table></div><h2 id="七、定点-dsp-检查清单" tabindex="-1">七、定点 DSP 检查清单 <a class="header-anchor" href="#七、定点-dsp-检查清单" aria-label="Permalink to &quot;七、定点 DSP 检查清单&quot;">​</a></h2><ol class="steps"><li><strong>画位宽增长图</strong>：输入、系数、乘积、累加、移位、输出逐节点标 Q 格式、位宽、最坏范围。</li><li><strong>按最坏和估累加器</strong>：不用“当前系数和”碰运气；15 抽头至少 35 位，实际取 48 位并核对 DSP 累加器能力。</li><li><strong>只在输出舍入一次</strong>：中间保持全精度；避免每项乘积后右移造成多次舍入。</li><li><strong>选舍入方式</strong>：闭环/音频/精密测量优先银行家舍入或半入；截断只用于对偏置不敏感的中间级。</li><li><strong>输出必须饱和</strong>：任何可能超出 Q1.15 的输出都钳位，禁止回绕；保留 1–2 位整数余量并明确饱和点。</li><li><strong>对称预加留余量</strong>：预加结果多 1 位（Q2.15），系数 Q1.15；核对最坏和与增益。</li><li><strong>验证三类激励</strong>：小信号双音（SQNR/偏置）、满幅阶跃/过冲（饱和/符号）、边界值（−1、0、最大正）与随机复位。</li><li><strong>资源与流水一起设计</strong>：每周期乘加数、DSP 数量、流水级数、延迟与吞吐一起算；把复位/清空与通道切换考虑进去。</li><li><strong>检查工具映射</strong>：综合报告里 DSP 实际用量、乘法是否落到 LUT、关键路径是否在乘加链；必要时用属性或原语约束。</li><li><strong>固定测试种子并留证据</strong>：把脚本、系数、量化结果、SQNR 与饱和样本数写入评审记录。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><div class="rel-links"><a href="/fpga/02-hdl/rtl-coding-pipelining.html">RTL 编码、流水线与 FSMD</a><a href="/fpga/02-hdl/synthesis-optimization.html">综合优化与资源推断：从 RTL 到 LUT/FF/BRAM</a><a href="/fpga/02-hdl/clock-gating-low-power.html">时钟使能、门控与低功耗 RTL</a><a href="/fpga/01-foundation/clb-lut-dsp-bram.html">CLB、LUT、FF、DSP 与 BRAM</a><a href="/fpga/02-hdl/">返回 02 HDL 与设计方法</a></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文是截至 2026-12 的公开资料与工程方法整理。15 抽头 FIR、系数、输入信号、SQNR、偏置与饱和样本数均由本文 Python 脚本生成，属于教学算例，不对应具体音频/振动产品或器件指标；不同输入统计、系数与位宽会得到不同数值，请以实际脚本与 RTL 仿真为准。DSP 切片的乘法器位宽、累加器宽度、预加器与级联能力因器件系列与速度等级而异，具体以对应 DSP 用户指南与综合报告为准。 </p><div class="sources"><ol><li>AMD/Xilinx，《7 Series DSP48E1 Slice User Guide》UG479（A）：DSP48E1 的乘法器、预加器、48 位累加器、级联与流水寄存器；具体器件与速度等级以手册为准。</li><li>AMD/Xilinx，《UltraScale Architecture DSP Slice User Guide》UG579（A）：DSP48E2 的位宽、累加器与级联结构；用于 UltraScale/UltraScale+ 映射口径。</li><li>Intel/Altera，《Intel Arria 10 Variable Precision DSP Blocks User Guide》与 Stratix 10 / Agilex 对应 DSP 文档（A/B，文档编号随版本变化）：可变精度乘法、累加与流水模式。</li><li>AMD/Xilinx，《Vivado Design Suite User Guide: Synthesis》UG901（A）：乘法推断、DSP 属性与流水/重定时相关综合行为；具体属性名与支持范围以所用版本为准。</li><li>Richard G. Lyons，《Understanding Digital Signal Processing》（C）：定点数、Q 格式、舍入与溢出对滤波器的工程影响；用于通用概念解释。</li><li>Alan V. Oppenheim、Ronald W. Schafer，《Discrete-Time Signal Processing》（C）：离散时间系统、FIR 设计与量化误差的理论基础。</li><li>本文 Python 脚本、RTL 片段与失效案例（D）：按公开 DSP 文档与工程惯例构造的教学演示，不构成具体产品签核或误差保证。</li></ol></div>`,39)])])}const S=d(r,[["render",i]]);export{u as __pageData,S as default};
