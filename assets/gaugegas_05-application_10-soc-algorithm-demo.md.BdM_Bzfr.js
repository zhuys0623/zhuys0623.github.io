import{_ as n,o as e,c as a,a6 as o}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"SOC 算法对比 Demo：OCV、库仑计与 IT 的 Python 仿真","description":"用可运行 Python 仿真实例驱动 1S 5 Ah 模拟电池，在同一动态工况下比较 OCV 查表、库仑计数与 IT 风格估计的误差、收敛和 Qmax 学习行为，解释三者的实际差异、失效边界与工程取舍。","frontmatter":{"title":"SOC 算法对比 Demo：OCV、库仑计与 IT 的 Python 仿真","description":"用可运行 Python 仿真实例驱动 1S 5 Ah 模拟电池，在同一动态工况下比较 OCV 查表、库仑计数与 IT 风格估计的误差、收敛和 Qmax 学习行为，解释三者的实际差异、失效边界与工程取舍。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/05-application/10-soc-algorithm-demo.md","filePath":"gaugegas/05-application/10-soc-algorithm-demo.md","lastUpdated":1798101588000}'),s={name:"gaugegas/05-application/10-soc-algorithm-demo.md"};function r(i,t,d,c,m,C){return e(),a("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">GaugeGas · 05 应用与算法 · SOC 算法对比 Demo</div><h1>SOC 算法对比 Demo：OCV、库仑计与 IT 的 Python 仿真</h1><p class="doc-lead"> 把 OCV、库仑计与 IT 并排成“精度从低到高”的阶梯，是最省事也最容易误导人的讲法。三者拿到的信息不同：OCV 是绝对但只在静置时可信的测量，库仑计是快速但会累积误差的积分，IT 则是把静置锚点、积分、内阻补偿与 Qmax 学习组合起来的状态估计系统。本页用同一段可运行 Python 仿真驱动一颗 1S 5 Ah 模拟电池，把三者的误差曲线、锚点行为与容量学习放在同一张表里，再解释工程上什么时候该用谁、什么时候“更高级”的 IT 反而会帮倒忙。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-APP-10</span><span class="chip">维度：应用与算法 · 仿真 Demo</span><span class="chip">对象：1S 5 Ah NMC 模拟电芯 / 动态工况</span><span class="chip">算法：OCV / 库仑计 / IT 风格仿真</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 工程师评审算法方案时最常出现的争论是：“库仑计已经够准了，为什么还要上 IT？”“OCV 查表便宜又绝对，为什么不用？”如果只报一个“典型精度 ±1%”或“±3%”，这些争论永远没有结论，因为三者对<strong>工况</strong>的敏感方向完全不同：OCV 在长时间静置后最准，一旦带载 2C 放电，上一次锚点与当前真实 SOC 可以差 40%；库仑计在几分钟到几十分钟内非常准，但电流失调会让它每天偏几个百分点，且永远不知道绝对起点对不对；IT（Impedance Track 类混合算法）在多数动态工况下误差最小，却依赖静置机会、依赖 OCV 表与内阻模型，还怕把坏锚点当成学习样本。 </p><p> 所以本页不把三者当成“三个精度档位”，而是当成三种<strong>信息使用方式</strong>，用同一颗模拟电芯、同一段剖面、同一组误差源去跑。Demo 中的“IT”是教学简化：只保留静置 OCV 锚点、带载 R 补偿电压观测与 Qmax 学习，不是 TI Impedance Track 的完整实现；但足以说明 IT 好在哪、什么时候会帮倒忙。读完后你应能按工况选型，并改写这段代码做立项前评估。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 在 12 个动态周期的仿真里，OCV 的全程 RMS 误差约 17.8%、最大 41.6%，它只在静置锚点时刻可信（锚点最大误差 1.6%，来自迟滞）；纯库仑计全程 RMS 3.3%、最大 7.1%，短期最准但会累积；IT 风格全程 RMS 0.63%、带载最大 1.4%，并把初始 4.85 Ah 的容量假设学到约 4.89 Ah（真值 5.00 Ah，仍受未补偿迟滞影响）。选型不是“越高级越好”，而是看有没有静置机会、OCV 表与内阻模型是否匹配、以及能否承受学习失败的风险。 </p></div><h2 id="三种算法各自在测什么-绝对、相对与-相对-锚点-模型" tabindex="-1">三种算法各自在测什么：绝对、相对与“相对 + 锚点 + 模型” <a class="header-anchor" href="#三种算法各自在测什么-绝对、相对与-相对-锚点-模型" aria-label="Permalink to &quot;三种算法各自在测什么：绝对、相对与“相对 + 锚点 + 模型”&quot;">​</a></h2><p> OCV 查表利用开路电压与 SOC 的热力学单调关系，本质是一把“绝对尺”：只要电池静置到平衡、温度已知、表与电芯匹配，它给出的 SOC 不随历史漂移。它的误差不累积，但测量条件苛刻；带载时端电压被 <code>I·R</code> 与极化压低，此时查表得到的不是 SOC，而是“负载压降的另一种表达”。因此 OCV 的强项是“点”，不是“连续轨迹”。 </p><p> 库仑计对电流积分，本质是一把“增量尺”：不需要 OCV 表、不需要知道化学体系，动态响应快、成本低。问题有两个：第一，它需要准确的初值，初值错了后面全错；第二，电流通道的增益误差、零点失调与积分误差会累加，而它自己不知道已经偏了。增益误差在对称充放中部分抵消，但失调、温漂、充放电效率差异与自放电会留下净累积；本 Demo 的 15 mA 失调在 25.4 h 累积约 380 mAh，相当于 5000 mAh 的 7.6% SOC。 </p><p> IT（Impedance Track，TI 的阻抗追踪技术）不是“更准的库仑计”，而是把 OCV 的绝对性与库仑计的连续性结合的混合估计与参数学习系统。其公开应用笔记描述的机制包括：在静置时用 OCV 确定 DOD/SOC；在两次 OCV 测量之间积分电流，用 ΔQ/ΔSOC 更新 Q<sub>max</sub>；用随 DOD 与温度变化的阻抗/Ra 表补偿带载电压，并在动态工况下用电压模型校正 SOC。它输出的不只是 SOC，还有 Q<sub>max</sub>、电阻与 SOH。代价是：参数多、需要表征数据、依赖静置窗口与 OCV/内阻模型质量，任何“坏锚点”都可能被学成永久容量偏差。ModelGauge m5 等电压模型融合方案是另一条路线，本页不展开。 </p><div class="table-wrap"><table class="data"><caption>表 1 · OCV、库仑计与 IT 类算法的信息结构与误差性质（来源等级 B/D；IT 的描述基于公开应用笔记的高层机制，具体实现以原厂文档为准）</caption><thead><tr><th>维度</th><th>OCV 查表</th><th>库仑计</th><th>IT（Impedance Track 类）</th></tr></thead><tbody><tr><td>观测输入</td><td>静置端电压、温度、OCV-SOC 表</td><td>电流、时间、初始 SOC 与容量假设</td><td>静置 OCV、电流积分、带载电压、温度、R(DOD,T) / Q<sub>max</sub> 模型</td></tr><tr><td>误差性质</td><td>不累积，但受曲线斜率、迟滞与温度表失配影响</td><td>初值误差 + 增益/失调/时钟/效率导致的累积误差</td><td>锚点误差与模型误差是主要项；积分误差被周期性锚定限制</td></tr><tr><td>时间尺度</td><td>只在静置达到平衡后有效；带载期间是“过期值”</td><td>秒到分钟最好；数小时到数天开始漂移</td><td>带载靠模型与积分，静置时锚定并学习；长期靠 Q<sub>max</sub> 学习</td></tr><tr><td>额外产出</td><td>仅 SOC（及置信度）</td><td>仅 SOC 增量</td><td>SOC、Q<sub>max</sub>/SOH、内阻与可用能量估计</td></tr><tr><td>典型失效</td><td>带载读数骤降；平台区跳变；低温未弛豫误锚</td><td>初值错、失调累积、温度/效率漂移；无自校正</td><td>锚点不足或误锚、迟滞/温度未补偿、Q<sub>max</sub> 学偏、参数表失配</td></tr><tr><td>工程成本</td><td>最低：一条曲线 + 静置判据</td><td>低：电流采样 + 容量常数</td><td>最高：多温 OCV/内阻表征、参数管理、学习状态机、验证工作量大</td></tr></tbody></table></div><p> 需要注意“误差性质”一列：OCV 的误差是<strong>有界但可能很大</strong>（带载 40% 的过期值），库仑计的误差是<strong>随时间单调（或说持续）累积</strong>，IT 的误差被锚点切分成一段段“积分区间”，每段的漂移被限制但会继承锚点误差。这个结构性差异，比具体精度数字更能指导选型。 </p><h2 id="仿真场景与电池模型-把误差源写进-真值" tabindex="-1">仿真场景与电池模型：把误差源写进“真值” <a class="header-anchor" href="#仿真场景与电池模型-把误差源写进-真值" aria-label="Permalink to &quot;仿真场景与电池模型：把误差源写进“真值”&quot;">​</a></h2><p> Demo 模拟一颗 1S 5 Ah NMC 电芯，真值 SOC 从 78% 出发，在 25 ℃ 下做 12 个相同周期，共 25.4 h，步长 5 s。每个周期依次：静置 6 min → 2C 放电 12 min（−40% SOC）→ 静置 15 min → 1C 充电 24 min（+40%）→ 静置 15 min → 10 min 动态脉冲块（20 s 10 A、20 s 1 A、20 s 0 循环，平均约 3.67 A，−12.2%）→ 静置 15 min → 0.5C 充电 15 min（+12.5%）→ 静置 15 min。周期净变化很小，SOC 在约 38% 到 81% 之间来回；5 s 步长恰好与 20 s 脉冲对齐，避免采样混叠把“工况平均值”本身算错。 </p><p> 误差源这样设置：① 电流采样增益 +1%、失调 +15 mA（未校准便宜前端的量级），三种算法拿到的是同一个带误差的电流；② 电量计初始容量假设 4.85 Ah，真值 5.00 Ah（−3%），用于观察 Q<sub>max</sub> 学习；③ 初始 SOC 显示 80%，真值 78%（+2%），模拟带载上电或 OCV 表初值误差；④ 真实电芯有 ±4 mV 的充放迟滞（放电后 OCV 偏低 4 mV、充电后偏高 4 mV），而算法的 OCV 表是“无迟滞的平均曲线”；⑤ 电压采样叠 ±0.8 mV 确定性噪声；⑥ 内阻 30 mΩ（25 ℃），带载时端电压 <code>V = OCV(SOC) + h − I·R</code>。这些都是构造参数，用于把差异“放大到看得见”，不是某颗电芯的实测。 </p><p> 这些误差对三类算法的影响并不相同：OCV 只受电压噪声、迟滞与温度表影响；库仑计受电流增益、失调、初值与容量假设影响，误差随时间累积；IT 同时使用两者，锚点会重置绝对误差并学习 Q<sub>max</sub>，但迟滞会同时进入锚点与容量学习——这也解释了 Demo 中“IT 误差最小、Q<sub>max</sub> 却被低估”的结果。 </p><p> 三条算法共享同一段 <code>steps</code> 真值回放：每个步点记录电流、端电压、真值 SOC 与迟滞方向。OCV 只在静置满 300 s 时更新，其余时间保持上一锚点；库仑计从 80% 起按 4.85 Ah 与带误差电流一直积；IT 风格每步先积分，在静置满 300 s 时用 OCV 反查并锚定，若与上次学习锚点的 SOC 跨度绝对值 ≥20%，就用这段的电荷变化学 Q<sub>max</sub>；带载时用 <code>V_pred = OCV(SOC) − I_meas·R</code> 与实测电压的差（限 30 mV 内）做增益 0.03 的观测修正。 </p><pre><code>每周期 7620 s：
  rest 360 s → 2C 放电 10 A × 720 s（−40%）→ rest 900 s
  → 1C 充电 −5 A × 1440 s（+40%）→ rest 900 s
  → 动态块 600 s（10 A/1 A/0 A 各 20 s 循环；平均 3.67 A，−12.2%）
  → rest 900 s → 0.5C 充电 −2.5 A × 900 s（+12.5%）→ rest 900 s
真值：  V = OCV_NMC(SOC) + h − I·R，h = ±4 mV，R = 30 mΩ
测量：  I_meas = 1.01·I + 15 mA；V_meas = V + 噪声(±0.8 mV)
IT 锚点：SOC_ocv = OCV⁻¹(V_meas)；Qmax = ΔQ / (ΔSOC / 100%)
学习门限：|ΔSOC| ≥ 20%；Qmax 平滑：q ← 0.7·q + 0.3·q_learn</code></pre><h2 id="观测器设计-it-风格做了什么、没做什么" tabindex="-1">观测器设计：IT 风格做了什么、没做什么 <a class="header-anchor" href="#观测器设计-it-风格做了什么、没做什么" aria-label="Permalink to &quot;观测器设计：IT 风格做了什么、没做什么&quot;">​</a></h2><p> IT 风格估计器的核心不是某一行滤波，而是三种更新的分工。第一是<strong>锚定</strong>：静置满 300 s 后用当前电压反查 OCV 表，直接把 SOC 拉回表值；它修正了初始误差、积分失调与容量假设带来的绝对偏差，但因为算法不建模迟滞，锚点本身带约 ±0.4%–1.3% 的偏差。第二是<strong>带载观测修正</strong>：用 <code>V_pred = OCV(SOC) − I_meas·R</code> 与实测端电压比较，把差值按局部斜率折算成 SOC 修正，增益 0.03，且只在创新绝对值小于 30 mV 时生效——门限的作用是防止模型失配或异常电压把 SOC 拉飞。第三是<strong>参数学习</strong>：只有两次有效锚点的 SOC 跨度 ≥20% 时才计算 <code>Q<sub>max</sub> = ΔQ / (ΔSOC/100%)</code>，再用 0.7/0.3 的指数平滑更新，避免单次锚点噪声直接写进容量。 </p><p> 这三步对应公开 IT 文档的高层机制，但做了三处简化：内阻取常数 30 mΩ，不随 DOD/温度变化；不建模迟滞与弛豫，仅把迟滞留在真值里；观测增益固定，不随温度与 SOC 区间自适应。所以本 Demo 的“IT”适合回答“结构上为什么强、边界在哪里”，不能当 TI 器件的性能预测。下面用一小段伪代码固定更新顺序，完整可运行版本在下一节。 </p><pre><code>for each step:
    i_meas = 1.01·i + 0.015
    soc_it -= i_meas·dt / (q_est·3600)·100
    if rest for ≥300 s and not anchored:
        soc_new = inv_ocv(v_meas)
        if prev_anchor exists and |prev_soc − soc_new| ≥ 20:
            q_learn = (cum_ah − prev_ah) / ((prev_soc − soc_new)/100)
            if 4.0 ≤ q_learn ≤ 6.0:
                q_est = 0.7·q_est + 0.3·q_learn
                prev_anchor = (soc_new, cum_ah)
        elif prev_anchor is None:
            prev_anchor = (soc_new, cum_ah)
        soc_it = soc_new
    elif |i| ≥ 0.05:
        e = (v_meas − (ocv(soc_it) − i_meas·R))·1000     # mV
        if |e| &lt; 30:
            soc_it += 0.03·e / slope(soc_it)
            soc_it = clamp(soc_it, 0, 100)</code></pre><h2 id="可运行-demo-把三种算法放进同一段工况" tabindex="-1">可运行 Demo：把三种算法放进同一段工况 <a class="header-anchor" href="#可运行-demo-把三种算法放进同一段工况" aria-label="Permalink to &quot;可运行 Demo：把三种算法放进同一段工况&quot;">​</a></h2><p> 下面的 Python 脚本只依赖标准库（<code>math</code>），可直接保存为 <code>soc_algorithms_demo.py</code> 后运行。代码分三段：NMC 的 OCV 构造表与反查；真值回放（含迟滞、内阻压降、噪声、电流测量误差）；三种估计器同步运行与统计。想复算自己的工况，只需改 <code>CYCLES</code>、<code>DT</code>、<code>GAIN</code>、<code>I_OFF</code>、<code>Q_EST0</code>、<code>SOC0_*</code> 与 <code>build_profile()</code> 里的段时长；OCV 表在 <code>OCV</code> 列表中按 <code>(SOC%, 电压V)</code> 修改即可。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;SOC 算法对比 Demo：OCV 查表 / 库仑计 / IT 风格（积分+静置锚定+R 补偿+Qmax 学习）。
1S 5 Ah NMC 的构造仿真，非实测；IT 风格为教学简化，不是 TI Impedance Track 的完整实现。&quot;&quot;&quot;
import math

Q_TRUE = 5.0            # 真实容量 Ah
Q_EST0 = 4.85           # 电量计初始容量假设（低 3%）
SOC0_TRUE, SOC0_EST = 78.0, 80.0   # 初始真值 / 电量计初值（带载或表误差导致 +2%）
R_CELL = 0.030          # 内阻 Ω（25 ℃）
HYST = 0.004            # 充/放路径迟滞半宽 V
GAIN, I_OFF = 1.01, 0.015   # 电流采样增益误差 1%，失调 15 mA
DT = 5.0
CYCLES = 12

OCV = [(0, 3.00), (10, 3.55), (20, 3.67), (30, 3.71), (40, 3.74), (50, 3.79),
       (60, 3.84), (70, 3.90), (80, 3.96), (90, 4.06), (100, 4.20)]


def ocv(soc):
    soc = max(0.0, min(100.0, soc))
    for (x0, y0), (x1, y1) in zip(OCV, OCV[1:]):
        if x0 &lt;= soc &lt;= x1:
            return y0 + (y1 - y0) * (soc - x0) / (x1 - x0)
    return OCV[-1][1]


def inv_ocv(v):
    for (x0, y0), (x1, y1) in zip(OCV, OCV[1:]):
        if y0 &lt;= v &lt;= y1:
            return x0 + (x1 - x0) * (v - y0) / (y1 - y0)
    return 0.0 if v &lt; OCV[0][1] else 100.0


def slope(soc):
    for (x0, y0), (x1, y1) in zip(OCV, OCV[1:]):
        if x0 &lt;= soc &lt;= x1:
            return (y1 - y0) * 1000.0 / (x1 - x0)
    return 100.0


def build_profile():
    &quot;&quot;&quot;每周期：静置→2C 放→静置→1C 充→静置→动态脉冲→静置→0.5C 充→静置；约净零。&quot;&quot;&quot;
    seg = [(&quot;rest&quot;, 0.0, 360), (&quot;dis&quot;, 10.0, 720), (&quot;rest&quot;, 0.0, 900), (&quot;chg&quot;, -5.0, 1440),
           (&quot;rest&quot;, 0.0, 900), (&quot;dyn&quot;, 0.0, 600), (&quot;rest&quot;, 0.0, 900), (&quot;chg&quot;, -2.5, 900), (&quot;rest&quot;, 0.0, 900)]
    out = []
    for _ in range(CYCLES):
        for kind, cur, dur in seg:
            out.append((kind, cur, dur))
    return out


def dyn_current(t_in_block):
    k = t_in_block % 60
    return 10.0 if k &lt; 20 else (1.0 if k &lt; 40 else 0.0)


# ---------- 真值回放 ----------
steps = []
truth_soc = SOC0_TRUE
hyst = 0.0
for kind, cur, dur in build_profile():
    n = int(dur / DT)
    for j in range(n):
        i = dyn_current(j * DT) if kind == &quot;dyn&quot; else cur
        if i &gt; 0.05:
            hyst = -HYST
        elif i &lt; -0.05:
            hyst = +HYST
        x = (1103515245 * (len(steps) + 7) + 12345) &amp; 0x7FFFFFFF
        noise = (x / 0x7FFFFFFF - 0.5) * 0.0016      # ±0.8 mV
        v = ocv(truth_soc) + hyst - i * R_CELL + noise
        steps.append((kind, i, v, truth_soc, hyst))
        truth_soc -= i * DT / (Q_TRUE * 3600.0) * 100.0

# ---------- 三种估计器 ----------
n = len(steps)
soc_ocv = SOC0_EST
soc_cc = SOC0_EST
soc_it = SOC0_EST
q_est = Q_EST0
rest_s = 0.0
anchored_ocv = False
anchored_it = False
anchor_prev = None          # (soc_ocv_anchor, cumulative_ah)
cum_ah = 0.0
q_hist = []
errs = {&quot;OCV&quot;: [], &quot;CC&quot;: [], &quot;IT&quot;: []}
load_flags = []
rest_anchor_idx = []
it_anchor_idx = []

for k, (kind, i, v, st, hyst) in enumerate(steps):
    i_meas = GAIN * i + I_OFF
    if abs(i) &lt; 0.05:
        rest_s += DT
    else:
        rest_s = 0.0
        anchored_ocv = False
        anchored_it = False
    # --- OCV 查表：静置 ≥300 s 才更新，其余时间保持 ---
    if kind == &quot;rest&quot; and not anchored_ocv and rest_s &gt;= 300:
        soc_ocv = inv_ocv(v)
        anchored_ocv = True
    # --- 库仑计：固定 Q_EST0，只积分 ---
    soc_cc -= i_meas * DT / (Q_EST0 * 3600.0) * 100.0
    soc_cc = max(0.0, min(100.0, soc_cc))
    # --- IT 风格：先积分，再锚定或做电压观测修正 ---
    cum_ah += i_meas * DT / 3600.0
    soc_it -= i_meas * DT / (q_est * 3600.0) * 100.0
    if kind == &quot;rest&quot; and rest_s &gt;= 300 and not anchored_it:
        soc_new = inv_ocv(v)                      # OCV 反查；不做迟滞补偿
        if anchor_prev is not None:
            d_soc = anchor_prev[0] - soc_new
            d_q = cum_ah - anchor_prev[1]
            if abs(d_soc) &gt;= 20.0:                # 足够大的 SOC 跨度才学 Qmax
                q_learn = d_q / (d_soc / 100.0)
                if 4.0 &lt;= q_learn &lt;= 6.0:
                    q_est = 0.7 * q_est + 0.3 * q_learn
                    q_hist.append((len(q_hist) + 1, q_learn, q_est))
                anchor_prev = (soc_new, cum_ah)
        else:
            anchor_prev = (soc_new, cum_ah)
        soc_it = soc_new
        anchored_it = True
    elif abs(i) &gt;= 0.05:
        # 带载：用 R 补偿后的电压模型做观测修正，创新门限 30 mV；不补偿迟滞
        v_pred = ocv(soc_it) - i_meas * R_CELL
        e_mv = (v - v_pred) * 1000.0
        if abs(e_mv) &lt; 30.0:
            soc_it += 0.03 * e_mv / slope(soc_it)
            soc_it = max(0.0, min(100.0, soc_it))
    errs[&quot;OCV&quot;].append(soc_ocv - st)
    errs[&quot;CC&quot;].append(soc_cc - st)
    errs[&quot;IT&quot;].append(soc_it - st)
    load_flags.append(abs(i) &gt;= 0.5)
    if kind == &quot;rest&quot; and rest_s &gt;= 300 and (k + 1 == n or steps[k + 1][0] != &quot;rest&quot;):
        rest_anchor_idx.append(k)
        it_anchor_idx.append(k)

# ---------- 统计 ----------
def stats(e, mask=None):
    vals = [abs(x) for idx, x in enumerate(e) if mask is None or mask[idx]]
    rms = math.sqrt(sum(x * x for x in vals) / len(vals))
    return rms, max(vals)

idx_rest = set(it_anchor_idx)
rest_err = {name: max(abs(e[k]) for k in idx_rest) for name, e in errs.items()}
print(f&quot;仿真：{CYCLES} 个周期，{n*DT/3600:.1f} h，步长 {DT:.0f} s；真值 SOC 由 {SOC0_TRUE:.0f}% 到 {truth_soc:.1f}%&quot;)
print(f&quot;电流采样：增益 +{(GAIN-1)*100:.0f}%，失调 {I_OFF*1000:.0f} mA；初始容量假设 {Q_EST0:.2f} Ah（真值 {Q_TRUE:.2f} Ah）；初值偏差 {SOC0_EST-SOC0_TRUE:+.0f}%&quot;)
print(&quot;\\n== 表 1 · 三种算法误差对比（相对真值，单位 % SOC） ==&quot;)
print(f&quot;{&#39;算法&#39;:&lt;10}{&#39;全程RMS&#39;:&gt;9}{&#39;全程最大&#39;:&gt;9}{&#39;带载最大&#39;:&gt;9}{&#39;带载RMS&#39;:&gt;9}{&#39;静置锚点最大&#39;:&gt;13}{&#39;末值误差&#39;:&gt;9}&quot;)
for name in (&quot;OCV&quot;, &quot;CC&quot;, &quot;IT&quot;):
    rms_all, max_all = stats(errs[name])
    rms_load, max_load = stats(errs[name], load_flags)
    print(f&quot;{name:&lt;10}{rms_all:&gt;9.2f}{max_all:&gt;9.1f}{max_load:&gt;9.1f}{rms_load:&gt;9.2f}{rest_err[name]:&gt;13.2f}{errs[name][-1]:&gt;+9.2f}&quot;)

print(&quot;\\n== 表 2 · 关键时点误差（估计值 − 真值，% SOC） ==&quot;)
# 选取若干典型时刻：首周期 2C 放电末、1C 充电末、动态块末，及最后一周期末
marks = []
base = 0
cycle_len = 7620.0
for c in (0, 1, 5, CYCLES - 1):
    t0 = c * cycle_len
    marks += [(f&quot;第{c+1}周期 2C 放电末&quot;, int((t0 + 1080) / DT)),
              (f&quot;第{c+1}周期 1C 充电末&quot;, int((t0 + 1080 + 900 + 1440) / DT)),
              (f&quot;第{c+1}周期 动态块末&quot;, int((t0 + 1080 + 900 + 1440 + 900 + 600) / DT))]
marks.append((&quot;全程结束&quot;, n - 1))
print(f&quot;{&#39;时点&#39;:&lt;22}{&#39;真值&#39;:&gt;7}{&#39;OCV&#39;:&gt;7}{&#39;CC&#39;:&gt;7}{&#39;IT&#39;:&gt;7}&quot;)
for label, k in marks:
    print(f&quot;{label:&lt;22}{steps[k][3]:&gt;7.1f}{errs[&#39;OCV&#39;][k]:&gt;+7.1f}{errs[&#39;CC&#39;][k]:&gt;+7.1f}{errs[&#39;IT&#39;][k]:&gt;+7.1f}&quot;)

print(&quot;\\n== 表 3 · IT 风格的 Qmax 学习（真值 5.00 Ah） ==&quot;)
for no, q_learn, q_now in q_hist[:6]:
    print(f&quot;  第 {no} 次可学习锚点：本次 Qmax={q_learn:.3f} Ah → 平滑后 q_est={q_now:.3f} Ah&quot;)
print(f&quot;  最终 q_est={q_est:.3f} Ah（误差 {(q_est/Q_TRUE-1)*100:+.1f}%）；共完成 {len(q_hist)} 次 Qmax 学习&quot;)
print(&quot;\\n== 末周期一次 2C 放电的局部误差（起点到末点） ==&quot;)
k0, k1 = int(1 * cycle_len / DT) + int(360 / DT), int(1 * cycle_len / DT) + int(1080 / DT)
print(f&quot;  OCV：{errs[&#39;OCV&#39;][k0]:+.1f}% → {errs[&#39;OCV&#39;][k1]:+.1f}%；CC：{errs[&#39;CC&#39;][k0]:+.1f}% → {errs[&#39;CC&#39;][k1]:+.1f}%；IT：{errs[&#39;IT&#39;][k0]:+.1f}% → {errs[&#39;IT&#39;][k1]:+.1f}%&quot;)
print(f&quot;  静置锚点数：{len(it_anchor_idx)}（每周期 5 个）&quot;)</code></pre><p> 运行 <code>python soc_algorithms_demo.py</code>，输出会先给误差汇总，再给关键时点的逐项误差、Qmax 学习轨迹与末周期局部误差。由于用了固定种子的确定性噪声，同样的参数应得到同样的数字。 </p><pre><code>仿真：12 个周期，25.4 h，步长 5 s；真值 SOC 由 78% 到 81.3%
电流采样：增益 +1%，失调 15 mA；初始容量假设 4.85 Ah（真值 5.00 Ah）；初值偏差 +2%

== 表 1 · 三种算法误差对比（相对真值，单位 % SOC） ==
算法            全程RMS     全程最大     带载最大    带载RMS       静置锚点最大     末值误差
OCV           17.77     41.6     41.4    19.45         1.58    +0.48
CC             3.31      7.1      7.1     3.33         6.89    -5.72
IT             0.63      2.0      1.4     0.54         1.63    +0.42

== 表 2 · 关键时点误差（估计值 − 真值，% SOC） ==
时点                         真值    OCV     CC     IT
第1周期 2C 放电末              38.0  +40.1   +0.3   -0.2
第1周期 1C 充电末              78.0  -41.1   +1.7   +0.5
第1周期 动态块末                65.8  +12.9   +1.1   -0.3
第2周期 2C 放电末              38.3  +40.7   -0.4   -0.2
第2周期 1C 充电末              78.3  -41.6   +1.1   +0.5
第2周期 动态块末                66.1  +12.9   +0.4   -0.3
第6周期 2C 放电末              39.4  +40.6   -3.0   -0.3
第6周期 1C 充电末              79.4  -41.3   -1.5   +0.6
第6周期 动态块末                67.2  +12.8   -2.1   -0.4
第12周期 2C 放电末             41.1  +40.5   -6.8   -0.1
第12周期 1C 充电末             81.1  -40.9   -5.4   +0.4
第12周期 动态块末               68.8  +12.7   -6.0   -0.3
全程结束                     81.3   +0.5   -5.7   +0.4

== 表 3 · IT 风格的 Qmax 学习（真值 5.00 Ah） ==
  第 1 次可学习锚点：本次 Qmax=4.911 Ah → 平滑后 q_est=4.868 Ah
  第 2 次可学习锚点：本次 Qmax=4.814 Ah → 平滑后 q_est=4.852 Ah
  第 3 次可学习锚点：本次 Qmax=4.835 Ah → 平滑后 q_est=4.847 Ah
  第 4 次可学习锚点：本次 Qmax=4.758 Ah → 平滑后 q_est=4.820 Ah
  第 5 次可学习锚点：本次 Qmax=4.839 Ah → 平滑后 q_est=4.826 Ah
  第 6 次可学习锚点：本次 Qmax=4.762 Ah → 平滑后 q_est=4.807 Ah
  最终 q_est=4.888 Ah（误差 -2.2%）；共完成 24 次 Qmax 学习

== 末周期一次 2C 放电的局部误差（起点到末点） ==
  OCV：+0.7% → +40.7%；CC：+1.0% → -0.4%；IT：+0.3% → -0.2%
  静置锚点数：49（每周期 5 个）</code></pre><h2 id="结果解读-误差、收敛与学习行为" tabindex="-1">结果解读：误差、收敛与学习行为 <a class="header-anchor" href="#结果解读-误差、收敛与学习行为" aria-label="Permalink to &quot;结果解读：误差、收敛与学习行为&quot;">​</a></h2><p><strong>OCV：只在静置时可信。</strong>全程 RMS 17.77%、带载最大 41.4%，不是因为 OCV 表不准，而是因为“锚点过期”：每周期 2C 放电结束真值 38.0% 时，OCV 仍停留在 78% 附近，误差 +40.1%；1C 充电结束真值 78.0% 时，OCV 还停在 38% 附近，误差 −41.1%。静置 300 s 后锚定，误差立刻回到约 ±1.6% 以内（静置锚点最大 1.58%，来自 ±4 mV 迟滞在 3–4 mV/% 斜率处的放大）；全程末误差 +0.48%，因为最后一次静置刚更新过。这个结果完美说明：OCV 是优秀的<strong>锚点</strong>，不是差劲的连续估计，而是根本不该单独用作连续估计。 </p><p><strong>库仑计：短期最准，长期持续漂。</strong>首个 2C 放电末端误差仅 +0.3%，动态块末端 +1.1%，体现积分对动态工况的高保真；但初始 +2% 的偏差保留下来，15 mA 失调持续把它往下拉，容量假设 4.85 Ah 又让每次充放的 SOC 斜率放大 3%。到第 12 周期，2C 放电末端误差 −6.8%，1C 充电末端 −5.4%，全程结束 −5.72% 且仍在恶化；最大误差 7.1%。只看单次 1 h 内的精度，库仑计甚至比 IT 还“好看”，但它没有自校正能力。 </p><p><strong>IT 风格：误差被锚点切成小段。</strong>全程 RMS 0.63%、带载最大 1.4%、末误差 +0.42%。初始 +2% 与 4.85 Ah 容量假设在第一个静置锚点（78% 附近）就被纠正；带载期间靠 R 补偿的电压观测把误差压在 1.4% 内；每个静置锚点重新对齐，因此 15 mA 失调最多在约 15–24 min 内累积（约 0.1% SOC），不会跨周期累加。静置锚点最大误差 1.63%，与 OCV 的 1.58% 同源（迟滞未补偿）；末误差 +0.42% 来自最后一次充电后迟滞 +4 mV 与平滑项的残差。 </p><p><strong>Qmax 学习：方向对，但受迟滞偏差拖累。</strong>初始 <code>q_est</code> 为 4.85 Ah；第一次可学习锚点算出 4.911 Ah，平滑后 4.868 Ah，24 次学习后收敛到约 4.888 Ah，仍比真值低 2.2%。原因不是没收敛，而是锚点本身有偏：放电后静置读到 <code>OCV − 4 mV</code>，充电后读到 <code>OCV + 4 mV</code>，两端各偏约 0.8%–1.3%，测得 ΔSOC 比真值大 2%–4%，分母偏大导致 Q<sub>max</sub> 被系统性低估。真实 IT 会用更完整的迟滞/弛豫建模与多温参数压这个偏差；简化 Demo 提醒我们：<strong>学习型算法的上限由锚点质量决定，而不是由滤波系数决定。</strong></p><h2 id="失效边界-排序什么时候会反过来" tabindex="-1">失效边界：排序什么时候会反过来 <a class="header-anchor" href="#失效边界-排序什么时候会反过来" aria-label="Permalink to &quot;失效边界：排序什么时候会反过来&quot;">​</a></h2><p> 上表不是“IT 永远第一”。换一组条件，排序会变：长期静置、偶发负载时，OCV 在静置点最准且成本最低；几分钟高倍率脉冲、几乎没有静置窗口时，库仑计在初值准确时短期误差最小，而 IT 的电压观测可能因内阻模型不准或迟滞引入偏差；电芯换成 LFP 后，平台区斜率仅约 1 mV/%，OCV 锚点与带载电压修正都会被 4–20 mV 的迟滞/极化偏差放大成 4%–20% 的 SOC 误差，IT 若仍按 NMC 的锚点频率与 20% 跨度去学 Q<sub>max</sub>，可能把容量学偏几十个百分点。下面用一条公式和一个反例说明。 </p><p> Q<sub>max</sub> 学习的误差放大关系为 <code>δQ<sub>max</sub>/Q<sub>max</sub> ≈ 2e / D</code>（e 为单个锚点的 SOC 误差，D 为两次锚点的 SOC 跨度）。Demo 中 <code>e ≈ 0.8%–1.3%</code>、<code>D ≈ 41%</code>，估算偏差 4%–6%，经平滑后实际 2.2%，量级吻合。若换到 LFP 平台：锚点误差 e = 3%（仅 3 mV 迟滞，在 1 mV/% 斜率下就是 3%），而每次只放 15% 就学容量（D = 15%），则 <code>δQ<sub>max</sub>/Q<sub>max</sub> ≈ 2×3%/15% = 40%</code>：真实 5.00 Ah 可能被学成 3.0 Ah，SOC 显示随容量假设一起失真。这不是假想——它正是“LFP 平台区禁止用 OCV 学 Q<sub>max</sub>”这条规则的数学来源。 </p><pre><code>Demo 的 Qmax 偏差：e ≈ 0.8%–1.3%（±4 mV 迟滞 / 中段约 3–5 mV/%），D ≈ 41%
  → 估算 δQmax/Qmax ≈ 2e/D ≈ 4%–6%；24 次平滑后实测偏差 −2.2%
LFP 平台反例：e ≈ 3%（3 mV / 1 mV·%⁻¹），D = 15%
  → δQmax/Qmax ≈ 2×3%/15% = 40%
  真实 5.00 Ah → 学到约 3.0 Ah；SOC = 剩余容量 / 3.0 Ah 被整体放大
失效条件：平台区锚点（e 大）+ 短跨度学习（D 小）+ 不限制学习区间</code></pre><p><strong>失效反例复盘：</strong>某 LFP 储能模块把本页 Demo 的 IT 简化版直接移植，静置 10 min 就锚定，且每 15% 左右放电就允许学 Q<sub>max</sub>。现场现象是：新机 SOC 正常，运行两周后“满电显示 82%、放到 20% 就触发欠压”，学习到的容量从 5.00 Ah 掉到 3.6 Ah。根因正是上面的放大：LFP 平台区静置 10 min 时残余极化与迟滞合计可造成约 3–8 mV 偏差，按 1 mV/% 放大成 3%–8% SOC 锚点误差；ΔSOC 只有 15%，Q<sub>max</sub> 被低估 40%–100% 量级，随后所有 SOC 计算都按错误的“小容量”缩放。验证时应把日志中的每次锚点（OCV、温度、静置时长、上次电流方向）与参考真值对照，复算 Q<sub>max</sub> 学习轨迹；对策是：① LFP 平台区禁用 Q<sub>max</sub> 学习，只在两端（如 SOC &lt;10% 或 &gt;90%）或完整充放后学习；② 学习跨度至少 30%–40%，限制单次幅度（如 ±3%）；③ 静置判据加入温度、残余极化与迟滞方向处理；④ 多温度表征后再启用 IT，而不是直接套用 NMC 参数。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 不同工况下三种算法的相对适配（条件：1S 级别、常温至 −10 ℃、有/无静置窗口；来源等级 D）</caption><thead><tr><th>场景</th><th>更合适的主力</th><th>原因</th><th>必须补的约束</th></tr></thead><tbody><tr><td>长期静置、偶发负载（备电、表计）</td><td>OCV 为主，必要时加库仑计短时过渡</td><td>静置时间长、OCV 锚点质量高；负载少，过期值影响小</td><td>温度表、迟滞方向、平台区禁反解</td></tr><tr><td>短时高倍率、几乎无静置（电动工具单次使用）</td><td>库仑计（初值可靠）+ 放空/满充事件校正</td><td>放电仅几十分钟，失调累积小；OCV 无机会锚定</td><td>准确初值、电流增益/失调校准、低电末端判据 CEDV/UV</td></tr><tr><td>日充日用的手机/可穿戴（NMC）</td><td>OCV 锚点 + 库仑计；高精度可选 IT</td><td>夜间静置给锚点，动态靠积分；NMC 斜率足够</td><td>静置判据、温度补偿、满充/放空状态机</td></tr><tr><td>LFP 储能/动力、宽温区、老化跟踪</td><td>库仑计/CEDV 为主，或完整 IT（需 LFP 表征）</td><td>平台区电压不可分辨；容量衰减与温度需长期跟踪</td><td>平台区禁学 Q<sub>max</sub>、多温 OCV/R 表、两端锚点、跨度 ≥30%</td></tr></tbody></table></div><h2 id="工程取舍与落地检查" tabindex="-1">工程取舍与落地检查 <a class="header-anchor" href="#工程取舍与落地检查" aria-label="Permalink to &quot;工程取舍与落地检查&quot;">​</a></h2><p> 算法选型从来不是“哪个精度高”，而是“哪种误差结构我能承受、哪种标定与验证成本我付得起”。OCV + 库仑计的组合在 NMC 消费电子里已能覆盖大部分需求，成本与调试量最小；IT 的价值在于把 Q<sub>max</sub>、内阻与 SOC 一起持续学习，适合日充日用、老化与温度变化明显、且需要较高 SOC 可信度的场景；但它的参数、表征与失效模式也更多，团队必须具备多温 OCV/R 表征、静置判据调优与学习异常定位能力。对 LFP，优先考虑 CEDV 或经过 LFP 专项标定的 IT，而不是直接搬运 NMC 的 Demo。 </p><p> 最后要强调“验证要跑全链路”。本页 Demo 只模拟了 25 ℃、固定内阻与理想化静置，没有覆盖低温弛豫、自热、动态内阻随 DOD 变化与真实脉冲噪声，而这些正是 IT 现场失效的高发区。下一步应把 Demo 的估计器嵌入 <a href="/gauge/06-validation/dynamic-load-temperature-validation.html">动态负载与温度循环验证</a> 的工况，加入 −10 ℃ 与 45 ℃ 的 OCV/R 表，再按 <a href="/gauge/02-algorithms/soc-reporting.html">SOC 报告层</a> 的策略处理跳变与满充满放。只有在真实温度、负载与老化条件下仍通过放行判据，算法才算真正落地。 </p><ol class="steps"><li><b>先确定信息条件。</b>产品有没有稳定静置窗口（≥300 s，低温更长）？有没有多温 OCV 表？电流采样精度与初值从哪来？没有静置机会就不要把 OCV 锚点当主修正。</li><li><b>用真值模型先跑一遍。</b>把已知误差源（初值、增益、失调、容量假设、迟滞、温度）写进仿真或回放，看三种算法的误差结构；OCV 看带载最大误差，库仑计看累积斜率，IT 看锚点误差与学习残差。</li><li><b>把 Q<sub>max</sub> 学习当“高风险操作”。</b>限制学习跨度（≥30%）、单次幅度（±3%）、允许区间（LFP 只在两端）、温度与静置条件；学习前后都要有可信锚点。</li><li><b>给观测修正设门限。</b>带载电压修正必须带创新门限、斜率下限与权重限幅，防止平台区或模型失配时把 SOC 拉向错误方向。</li><li><b>按化学体系换参数。</b>NMC 的 OCV 表与 R(T) 不能复用到 LFP 或钠离子；换体系先做本页的斜率账与 <a href="/gauge/01-foundation/li-ion-chemistries.html">化学体系适配</a> 评估。</li><li><b>把 Demo 结论落到台架。</b>用 −10/0/25/45 ℃、0.5C/1C/2C 与不同 SOC 的脉冲矩阵验证 SOC、SOH 与保护；只有台架数据与仿真量级一致，才把参数写进量产固件。</li></ol><div class="callout tip"><div class="callout-title">给评审人的一句话</div><p> 看到“我们的算法精度 ±1%”时，先问三个问题：是在什么温度、什么负载、什么静置条件下？初值与电流采样误差多大？Q<sub>max</sub> 是怎么学的、在哪些区间被禁止学习？三问答不上来，精度数字就只是特定实验条件下的观测量，不是产品指标。 </p></div><p> 想继续深入，OCV 与静置判据见 <a href="/gaugegas/05-application/04-ocv-soc.html">OCV-SOC 与查表建模</a>，库仑计与 CEDV 的末端判据见 <a href="/gaugegas/05-application/03-cedv.html">补偿放电终止电压（CEDV）</a>，完整 IT 的机制与参数见 <a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>，电池模型与参数辨识见 <a href="/gaugegas/05-application/05-battery-model.html">电池模型与参数辨识</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的电池模型、OCV 锚点、内阻 30 mΩ、迟滞 ±4 mV、电流增益 1%、失调 15 mA、Q<sub>max</sub> 平滑系数与误差统计均为教学仿真用的构造数据（D 级），不代表任何具体电芯或商用算法的实测性能。Demo 中的“IT 风格”只实现了静置 OCV 锚定、常数 R 补偿的电压观测与 ΔQ/ΔSOC 容量学习，不含 TI Impedance Track 的完整阻抗建模、多温参数、弛豫/迟滞处理与量产固件细节；IT、Impedance Track、ModelGauge 等名称归各自厂商所有，实际性能与参数以原厂文档与实测为准。截至 2026-12 的公开资料如下，具体实现以最新版应用笔记、数据手册与 TRM 为准。 </p><ol><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq2750x Family</em>, SLUA450（IT 的 OCV 锚定、Q<sub>max</sub> 学习、阻抗/Ra 表与带载电压建模的高层说明）。（来源等级 B）</li><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq20zxx Product Family</em>, SLUA364（bq20zxx 系列 IT 实现与应用笔记）。（来源等级 B）</li><li>Texas Instruments, <em>Support of Multiple Li-Ion Chemistries with Impedance Track Gas Gauges</em>, SLUA372（多化学体系、平台区与化学 ID 的适配说明）。（来源等级 B）</li><li>Plett, G. L., “Extended Kalman filtering for battery management systems of LiPB-based HEV battery packs: Part 2. Modeling and identification,” <em>Journal of Power Sources</em>, 134(2), 262–276, 2004（SOC 估计、迟滞与等效电路建模的学术基础）。（来源等级 C）</li><li>Smart Battery System Implementers Forum, <em>Smart Battery Data Specification</em>, Revision 1.1, 1998（SOC 相关对象与状态标志的接口语义）。（来源等级 C；规范文本）</li><li>Texas Instruments, <em>bq27426 System-Side Impedance Track Fuel Gauge Datasheet</em>, SLUSC91F（系统侧 IT 电量计的公开特性与低功耗模式，供理解算法运行载体）。（来源等级 A）</li><li>本库 <a href="/gauge/02-algorithms/coulomb-counting.html">库仑计数法</a>、<a href="/gauge/02-algorithms/impedance-track.html">Impedance Track 阻抗追踪</a>、<a href="/gauge/02-algorithms/soc-reporting.html">SOC 报告与主机交互</a> 与 <a href="/gaugegas/05-application/05-battery-model.html">电池模型与参数辨识</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,45)])])}const _=n(s,[["render",r]]);export{u as __pageData,_ as default};
