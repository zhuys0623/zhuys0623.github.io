import{_ as a,o as e,c as n,a6 as o}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"低温与脉冲负载下的 SOC 精度：可用容量、极化压降与动态补偿","description":"同样 50% SOC，−10 ℃ 下可用容量可能只剩七成，1C 脉冲还会让端电压瞬间跌破截止线。本文拆解低温容量、极化与内阻对 SOC 的三重影响，比较库仑计、OCV 与阻抗补偿的误差，并用 Python Demo 复现脉冲负载下的 SOC 漂移与电压误判。","frontmatter":{"title":"低温与脉冲负载下的 SOC 精度：可用容量、极化压降与动态补偿","description":"同样 50% SOC，−10 ℃ 下可用容量可能只剩七成，1C 脉冲还会让端电压瞬间跌破截止线。本文拆解低温容量、极化与内阻对 SOC 的三重影响，比较库仑计、OCV 与阻抗补偿的误差，并用 Python Demo 复现脉冲负载下的 SOC 漂移与电压误判。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/05-application/14-low-temp-pulse-load.md","filePath":"gaugegas/05-application/14-low-temp-pulse-load.md","lastUpdated":1798321525000}'),r={name:"gaugegas/05-application/14-low-temp-pulse-load.md"};function i(d,t,C,s,l,p){return e(),n("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">GaugeGas · 05 应用与算法 · 低温与脉冲负载</div><h1>低温与脉冲负载下的 SOC 精度：可用容量、极化压降与动态补偿</h1><p class="doc-lead"> 同样显示 50% SOC，25 ℃ 与 −10 ℃ 下的电池是两种状态：可用容量缩水、内阻成倍上升、极化让端电压在脉冲瞬间跌破截止线，而静置后的 OCV 又需要更长时间才稳定。电量计若仍用常温的容量、内阻与锚定条件，就会在低温、脉冲、末端三个场景同时失准。本页拆解三重影响、补偿方法与验证矩阵，并用 Python Demo 复现“50% 却只剩 3.165 V”的现场图景。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-APP-14</span><span class="chip">维度：应用与算法 · 低温、极化与动态 SOC</span><span class="chip">对象：算法 / 电池包 / AE / 主机电源管理</span><span class="chip">主题：低温容量、脉冲压降、IR 补偿与保护联动</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 在<a href="/gaugegas/05-application/01-theory.html">电量计理论基础</a>与<a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>中，SOC 的核心是“库仑积分 + OCV 锚定 + 阻抗补偿”；在<a href="/gaugegas/05-application/08-charging.html">充电管理与快充</a>中，低温又意味着降流与析锂风险。本篇把这些线索收拢到一个场景：低温叠加脉冲负载时，SOC、端电压与保护为什么互相矛盾。很多“低温跳电”“电动工具突然断电”的现场问题，根因不是电芯虚标，而是算法与保护用了不匹配的温度/电流条件。 </p><p> 本页面向算法、电池包、AE 与主机电源管理工程师。Demo 使用构造的 5 Ah NMC 参数：不同温度的可用容量、R0/R1 与 OCV 曲线；所有数值为教学算例，不代表任何具体电芯。真实应用须用自身电芯的低温容量、HPPC/脉冲内阻、OCV 温度特性与保护阈值复核。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> Demo 中 50% SOC、−10 ℃、1C 脉冲 30 s 后，端电压从 3.65 V 跌到 3.165 V；把该电压直接查 OCV 表会得到 11% SOC，误差 −39 个百分点；用 25 ℃ 的内阻做 IR 补偿只能补到 20%，用当前温度的 R0/R1 补偿才回到约 50%。同时，−10 ℃ 的可用容量只有常温的 76%，若不按温度修正容量，1C 放空时电量计仍报 24%。<strong>保护看端电压、SOC 看补偿后的状态、主机看可用能量，三者不能用同一个数。</strong></p></div><h2 id="低温不是-同一个电池少了一点电" tabindex="-1">低温不是“同一个电池少了一点电” <a class="header-anchor" href="#低温不是-同一个电池少了一点电" aria-label="Permalink to &quot;低温不是“同一个电池少了一点电”&quot;">​</a></h2><p> 低温从三个物理层面改变电芯：电解液黏度上升、电导率下降，电荷转移与固相扩散变慢，导致同样电流下极化更大、可用容量更小；低温充电时负极析锂风险上升，部分容量在放电前就“借不出来”；内阻上升让端电压在大电流脉冲下大幅下坠，而静置后 OCV 的恢复也更慢。对 LFP 等平台型化学体系，低温还会让本就平坦的 OCV 曲线更难分辨 SOC。 </p><p> 这些变化不是“同一个电池少了一点电”那么简单：它们是<strong>容量、内阻、OCV 形状与时间常数</strong>同时变化。用一个常温模型去解释低温行为，短期可能看起来凑合，到了末端、脉冲或大倍率就会集中暴露。因此验证不能用“常温循环 + 低温点一下”代替，而要在低温下做容量、静置、脉冲与保护联动。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 低温机理与对计量/保护的影响（来源等级 C/D；具体程度随化学体系与电芯设计变化）</caption><thead><tr><th>机理</th><th>可观测现象</th><th>对计量 / 保护的影响</th></tr></thead><tbody><tr><td>电解液电导下降</td><td>内阻上升、脉冲压降变大</td><td>端电压易触 UV；库仑效率与可用容量变化</td></tr><tr><td>电荷转移 / 扩散变慢</td><td>极化建立与松弛时间变长</td><td>静置不够就锚定 OCV 会偏；Ra 随温度上升</td></tr><tr><td>可用容量下降</td><td>同倍率放出的 Ah 变少</td><td>Qmax 未温补，末端 SOC 虚高</td></tr><tr><td>析锂 / 充电受限</td><td>低温充电接受能力差、风险上升</td><td>需降流/禁充；库仑效率与老化加速</td></tr><tr><td>OCV 温度漂移与滞回</td><td>同 SOC 下 OCV 不同、充放曲线分离</td><td>查表误差；锚定方向/温度必须匹配</td></tr><tr><td>NTC 热滞后</td><td>温度读数滞后于电芯真实温度</td><td>补偿用错温度；保护延迟或误动作</td></tr></tbody></table></div><h2 id="三重影响-容量、内阻与锚点" tabindex="-1">三重影响：容量、内阻与锚点 <a class="header-anchor" href="#三重影响-容量、内阻与锚点" aria-label="Permalink to &quot;三重影响：容量、内阻与锚点&quot;">​</a></h2><p><strong>第一，容量分母变了。</strong>SOC 的库仑积分需要可用容量 Q<sub>max</sub>(T)。同一颗电芯在 −10 ℃ 的可用容量可能只有常温的 70%～80%；若电量计仍用常温容量，放电到截止时就会报出 20% 以上的“残余电量”。这不是库仑计不准，而是分母用错。Qmax 学习通常需要满充/满放与合适温度，低温下往往不触发；如果不在算法里做温度补偿，Qmax 会在整个冬季都停留在常温值。 </p><p><strong>第二，端电压不再是 OCV。</strong>带载端电压 <code>V<sub>t</sub> = OCV(SOC) − I·R<sub>0</sub> − I·R<sub>1</sub>(1 − e<sup>−t/τ</sup>)</code>；低温、大倍率下 R<sub>0</sub> 与 R<sub>1</sub> 成倍上升，1C 脉冲就能把端电压拉低数百 mV。若用带载电压反查 OCV 表，SOC 会被严重低估；若保护阈值只看端电压，可能在 SOC 仍有一半时触发 UV。SOC 与保护必须分开：前者用补偿后的 OCV 与库仑积分，后者按端电压与延时动作，两者要协同但不等同。 </p><p><strong>第三，锚点条件变了。</strong>OCV 锚定要求静置充分、电流足够小、电压变化稳定；低温下极化松弛更慢，常温 10 分钟够用的静置，低温可能要几十分钟甚至更久。若过早锚定，带极化的电压被当成 OCV，SOC 会被拉偏；若方向与温度不匹配，充放电滞回又会带来额外偏差。工程上常用“电流阈值 + 电压变化率 + 最小静置时间”联合判定，并给不同温度不同的等待时间；温度补偿表要覆盖整个工作温区，而不是只有 0/25 ℃ 两点。 </p><h2 id="算法怎么补偿-qmax-t-、ra-t-与静置条件" tabindex="-1">算法怎么补偿：Qmax(T)、Ra(T) 与静置条件 <a class="header-anchor" href="#算法怎么补偿-qmax-t-、ra-t-与静置条件" aria-label="Permalink to &quot;算法怎么补偿：Qmax(T)、Ra(T) 与静置条件&quot;">​</a></h2><p> 补偿分三层。容量层：在库仑积分与 SOC 显示中使用温度相关的可用容量，或在低温下把 SOC 定义为“当前可用能量/容量”并明确对用户的含义；学习层：只在温度合适、满充/满放条件满足时更新 Qmax，并记录温度与倍率；阻抗层：Ra/R0 表覆盖温度、SOC 与倍率，用当前温度的内阻做 IR 补偿，脉冲结束后随极化衰减逐步恢复。若电量计没有完整 Ra 表，也可以用固定温度分段的等效内阻加时间常数做近似，但必须验证精度边界。 </p><p> OCV 锚定要保守：只有在电流低于阈值、电压稳定且静置时间足够时才允许重锚定，并用限幅或平滑把修正量逐步写入，避免 SOC 突然跳变。对 CEDV 类算法，EDV 阈值要随温度和电流补偿，否则大电流低温时会提前终止；对 IT 类算法，Ra 表与 Qmax 的温度覆盖决定了低温动态误差。除此之外，主机与保护也要配合：低温时提前降功率、放宽 UV 判断或加延时、在显示上提示“低温可用容量下降”，而不是让用户看到 50% 突然关机。 </p><h2 id="可运行-demo-低温放电与脉冲压降" tabindex="-1">可运行 Demo：低温放电与脉冲压降 <a class="header-anchor" href="#可运行-demo-低温放电与脉冲压降" aria-label="Permalink to &quot;可运行 Demo：低温放电与脉冲压降&quot;">​</a></h2><p> 下面的脚本只依赖标准库：用构造的 5 Ah NMC 参数，计算 25/10/0/−10/−20 ℃ 的可用容量与未温补库仑表的截止 SOC；再在 50% SOC 处施加 30 s 的 1C/2C 脉冲，比较裸查 OCV、用 25 ℃ 内阻补偿、用当前温度内阻补偿三种做法的 SOC。OCV 曲线与 R0/R1 都为构造值，用于解释机制。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;低温与脉冲负载 Demo（构造 5 Ah NMC 参数，非实测）：
1) 不同温度下可用容量与“未做温度补偿的库仑表”在截止点报告的 SOC；
2) 50% SOC 处 30 s 脉冲：端电压、是否跌破 3.0 V 截止、用负载端电压直接查 OCV 表的误差；
3) 分别用 25 C 的 R 与当前温度的 R 做 IR 补偿，结果差多少。
&quot;&quot;&quot;
import math

Q_NOM = 5.0
CUTOFF = 3.0


def sig(x):
    return 1.0 / (1.0 + math.exp(-x))


def ocv(s):
    return 3.00 + 0.90 * s + 0.20 * sig((s - 0.15) / 0.05) + 0.10 * sig((s - 0.85) / 0.05)


def inv_ocv(v):
    if v &lt;= ocv(0.0):
        return 0.0
    if v &gt;= ocv(1.0):
        return 1.0
    lo, hi = 0.0, 1.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if ocv(mid) &lt; v:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


print(&quot;== 表 1 · 低温可用容量与截止点 SOC 报告（1C 恒流放到 3.0 V；构造） ==&quot;)
print(&quot;温度(C)  可用容量(Ah)  相对25C  未温补表SOC(%)  温补后SOC(%)&quot;)
avail = {25: 5.0, 10: 4.7, 0: 4.3, -10: 3.8, -20: 3.2}
for t in (25, 10, 0, -10, -20):
    q = avail[t]
    raw = (1 - q / Q_NOM) * 100
    print(f&quot;{t:&gt;7}{q:&gt;14.1f}{q / Q_NOM * 100:&gt;9.0f}%{raw:&gt;16.1f}{0.0:&gt;15.1f}&quot;)
print(&quot;未温补电量计在 -10 C 截止时仍报 24%，换了温度补偿后又应报 0%——不处理就是现场“突然跳水”。&quot;)

print(&quot;\\n== 表 2 · 50% SOC、30 s 脉冲末端电压与 OCV 反查（构造；OCV(50%)=3.65 V） ==&quot;)
print(&quot;温度(C) 倍率  R0(mΩ) R1(mΩ) V末端(V) 距3.0V(mV) 裸查SOC(%) 误差(pt) 25C-R补偿SOC(%) 当温-R补偿SOC(%)&quot;)
r0 = {25: 0.030, 0: 0.055, -10: 0.090, -20: 0.130}
r1 = {25: 0.015, 0: 0.025, -10: 0.045, -20: 0.060}
tau, tpulse = 180.0, 30.0
k = 1 - math.exp(-tpulse / tau)
rows = [(25, 1), (25, 2), (0, 1), (-10, 1), (-10, 2), (-20, 1)]
v0 = ocv(0.5)
for t, c in rows:
    i = c * 5.0
    drop = i * (r0[t] + r1[t] * k)
    vmin = v0 - drop
    soc_raw = inv_ocv(vmin) * 100
    comp25 = inv_ocv(vmin + i * (r0[25] + r1[25] * k)) * 100
    comp_t = inv_ocv(vmin + drop) * 100
    print(f&quot;{t:&gt;7}{c:&gt;5}C{r0[t] * 1000:&gt;8.0f}{r1[t] * 1000:&gt;8.0f}{vmin:&gt;10.3f}{(vmin - CUTOFF) * 1000:&gt;11.0f}&quot;
          f&quot;{soc_raw:&gt;12.0f}{soc_raw - 50:&gt;10.0f}{comp25:&gt;16.0f}{comp_t:&gt;16.0f}&quot;)
print(&quot;裸查：把带载端电压当 OCV；25C-R 补偿：用常温内阻估压降；当温-R 补偿：用当前温度 Ra/R0 估压降。&quot;)
print(&quot;-10 C、1C 时端压只剩 3.165 V，但用当前温度内阻补偿后回到约 50%——不是电池没电，是极化和内阻。&quot;)</code></pre><p> 保存为 <code>lowtemp_pulse.py</code> 后执行 <code>python lowtemp_pulse.py</code>，本机输出如下： </p><pre><code>== 表 1 · 低温可用容量与截止点 SOC 报告（1C 恒流放到 3.0 V；构造） ==
温度(C)  可用容量(Ah)  相对25C  未温补表SOC(%)  温补后SOC(%)
     25           5.0      100%             0.0            0.0
     10           4.7       94%             6.0            0.0
      0           4.3       86%            14.0            0.0
    -10           3.8       76%            24.0            0.0
    -20           3.2       64%            36.0            0.0
未温补电量计在 -10 C 截止时仍报 24%，换了温度补偿后又应报 0%——不处理就是现场“突然跳水”。

== 表 2 · 50% SOC、30 s 脉冲末端电压与 OCV 反查（构造；OCV(50%)=3.65 V） ==
温度(C) 倍率  R0(mΩ) R1(mΩ) V末端(V) 距3.0V(mV) 裸查SOC(%) 误差(pt) 25C-R补偿SOC(%) 当温-R补偿SOC(%)
     25    1C      30      15     3.488        488          33       -17              50              50
     25    2C      30      15     3.327        327          20       -30              50              50
      0    1C      55      25     3.356        356          22       -28              36              50
    -10    1C      90      45     3.165        165          11       -39              20              50
    -10    2C      90      45     2.681       -319           0       -50               0              50
    -20    1C     130      60     2.954        -46           0       -50               8              50
裸查：把带载端电压当 OCV；25C-R 补偿：用常温内阻估压降；当温-R 补偿：用当前温度 Ra/R0 估压降。
-10 C、1C 时端压只剩 3.165 V，但用当前温度内阻补偿后回到约 50%——不是电池没电，是极化和内阻。</code></pre><p><strong>表 1 是容量视角。</strong>25 ℃ 可用容量 5.0 Ah；−10 ℃ 只有 3.8 Ah（76%）；−20 ℃ 3.2 Ah（64%）。1C 放到 3.0 V 截止时，不温补的库仑表仍报 24%（−10 ℃）与 36%（−20 ℃），而温补后报 0%。这就是低温“突然跳水”的一种来源：容量分母没有跟着温度变，末端却要按真实容量归零。 </p><p><strong>表 2 是电压视角。</strong>50% SOC 时 OCV 为 3.65 V；25 ℃ 1C 脉冲末端 3.488 V，裸查 OCV 得到 33%（误差 −17 个百分点）；−10 ℃ 1C 末端 3.165 V，裸查 11%（−39 个百分点）；−10 ℃ 2C 与 −20 ℃ 1C 直接跌破 3.0 V（分别 −319 mV、−46 mV），裸查归零。用 25 ℃ 内阻补偿，−10 ℃ 1C 只回到 20%；用当前温度 R0/R1 补偿才回到约 50%。可见“有 IR 补偿”不够，补偿用的 R 必须随温度变化。 </p><p><strong>保护与 SOC 要分开看。</strong>−10 ℃ 2C 末端 2.681 V 已在 3.0 V 截止以下 319 mV：保护按端电压动作没有错，但电量计仍知道 SOC 约 50%；若系统把保护跳闸等同于“没电”并强制 SOC 归零，用户会看到 50% 直接关机。正确做法是保护按端电压/延时动作，SOC 用补偿后的状态估计；主机在低温大电流时提前限功率或提示“可用功率受限”，而不是等 UV 跳闸。 </p><h2 id="验证矩阵-低温、脉冲与保护联动" tabindex="-1">验证矩阵：低温、脉冲与保护联动 <a class="header-anchor" href="#验证矩阵-低温、脉冲与保护联动" aria-label="Permalink to &quot;验证矩阵：低温、脉冲与保护联动&quot;">​</a></h2><p> 低温验证至少覆盖三个维度：温度（如 −20/0/25/45 ℃）、倍率（0.2C/0.5C/1C/2C，覆盖待机与峰值）、工况（恒流容量、静置 OCV、脉冲序列、充放电循环）。每个组合记录真实容量、静置 OCV、脉冲前/中/后电压、恢复时间、Ra/R0 拟合值、电量计 SOC、保护是否动作与动作点；与参考表/参考电量计对拍，给出最大误差、跳变幅度与恢复时间。样机要预冷足够时间，温度传感器贴电芯表面，避免只测环境温度。 </p><p> 保护联动要单独验证：低温大电流下 UV/OCD/OT 是否误动作、动作后是否恢复、恢复时 SOC 与主机状态是否一致；充电侧要验证低温禁充/降流与 JEITA 分区。对便携设备，还要测“低温静置后开机”“低温使用后回温”的 SOC 连续性与显示体验；对电动工具/E-bike，要测脉冲序列下的功率可用性与 UV 抖动。验证判据应同时包含 SOC 精度、端电压边界与保护动作点，不能只报“SOC 误差”。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 低温 + 脉冲验证矩阵（示例；温度、倍率与脉冲形状按产品工况裁剪）</caption><thead><tr><th>维度</th><th>建议取值</th><th>重点观测</th></tr></thead><tbody><tr><td>温度</td><td>−20 / 0 / 25 / 45 ℃，含回温过程</td><td>容量、Ra、OCV、SOC 连续性与保护动作</td></tr><tr><td>倍率</td><td>0.2C 待机、1C 常用、2C 峰值</td><td>压降、极化恢复、UV 是否误触发</td></tr><tr><td>工况</td><td>恒流容量、静置锚定、脉冲串、充放电循环</td><td>Qmax 学习、锚定条件、SOC 跳变</td></tr><tr><td>脉冲</td><td>30 s 开 / 60 s 关，改变占空比与峰值</td><td>末端电压、IR 补偿、恢复时间</td></tr><tr><td>保护</td><td>UV/OCD/OT 与充电降流</td><td>动作点、延时、恢复与主机提示</td></tr><tr><td>参考</td><td>参考电量计 / 外接库仑计 / 静置 OCV</td><td>误差归因：容量、内阻或锚点</td></tr></tbody></table></div><h2 id="失效反例-−10-°c-脉冲触发-uv-电量计仍报-35" tabindex="-1">失效反例：−10 ℃ 脉冲触发 UV，电量计仍报 35% <a class="header-anchor" href="#失效反例-−10-°c-脉冲触发-uv-电量计仍报-35" aria-label="Permalink to &quot;失效反例：−10 ℃ 脉冲触发 UV，电量计仍报 35%&quot;">​</a></h2><p><strong>现象：</strong>某电动工具在 −10 ℃ 户外使用时，2C 启动瞬间触发欠压保护，电量计屏幕仍显示 35%；用户重试几次后电池被保护锁死，抱怨“电量虚标”。<strong>根因：</strong>电量计只用 25 ℃ 的容量与 Ra 表，低温可用容量没修正；保护按端电压与固定延时动作，而 −10 ℃ 2C 压降远超常温；主机把 UV 跳闸当“电量耗尽”，强制把 SOC 写成 0，下一次上电又按静置 OCV 恢复，显示在 0～35% 之间跳。真正的电量并非 35% 的“可用能量”，而是 35% SOC 对应约 2C 下无法输出的功率。 </p><p><strong>整改：</strong>补齐低温容量与 R0/R1 的温度表；SOC 使用温度补偿后的容量与 IR 补偿后的 OCV；保护按端电压/延时动作，同时把“功率受限”与“电量耗尽”区分开；主机在低温大电流时提前限功率并提示，不把 UV 等同于 SOC 0；低温验证加入 2C 脉冲串与回温恢复。整改后，低温脉冲不再触发 UV，SOC 在 50% 处能保持稳定，回温后平滑恢复。 </p><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>用自身电芯测低温容量与内阻。</b>覆盖应用温区与倍率，记录可用容量、R0/R1、极化时间常数与静置 OCV；不要照搬常温或 Demo 数值。</li><li><b>Qmax 做温度维度。</b>明确低温可用容量的定义与显示口径；Qmax 学习限定在温度/倍率/满充满放条件满足时，并记录条件。</li><li><b>Ra/R0 表覆盖温度与倍率。</b>IR 补偿使用当前温度的内阻；没有完整 Ra 表时用分段等效内阻并验证误差边界。</li><li><b>锚定条件保守。</b>电流阈值、电压变化率与最小静置时间联合判定；低温延长等待；修正量限幅/平滑，避免 SOC 跳变。</li><li><b>SOC 与保护分开。</b>保护按端电压/延时，SOC 按补偿后状态；主机区分“功率受限”与“电量耗尽”，不把 UV 直接写成 0%。</li><li><b>验证三维矩阵。</b>温度 × 倍率 × 工况，含脉冲串、回温、充电低温降流与保护联动；与参考电量计/库仑计对拍。</li><li><b>关注用户体验。</b>低温开机、脉冲不跳电、回温平滑、显示与实际可用功率一致；失效场景写入 AE 说明与主机策略。</li></ol><div class="callout tip"><div class="callout-title">给系统工程师的一句话</div><p> 低温下“SOC 还有一半却关机”往往不是电量计坏了，而是容量、内阻、保护三者用了不同温度条件。先问：Qmax 与 Ra 表有没有低温点？保护看的是端电压还是补偿后的 OCV？主机是否把 UV 当成了 0%？ </p></div><p> 延伸阅读：<a href="/gaugegas/05-application/01-theory.html">电量计理论基础</a>、<a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>、<a href="/gaugegas/05-application/05-battery-model.html">电池模型与参数辨识</a>、<a href="/gaugegas/05-application/07-protection.html">保护、安全与认证</a>与<a href="/gaugegas/05-application/08-charging.html">充电管理与快充</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 5 Ah NMC 电芯、各温度可用容量（5.0/4.7/4.3/3.8/3.2 Ah）、R0/R1、30 s 脉冲、OCV 曲线与全部输出均为构造算例（D 级），不代表任何具体电芯、保护板或产品。真实低温容量、内阻、OCV 与保护阈值须按自身电芯的低温试验、HPPC/脉冲测试与安规要求确定；Demo 未模拟自热、温度梯度、老化、滞回与 NTC 滞后，这些在实际项目中都会叠加。截至 2026-12 的公开资料如下。 </p><ol><li>Plett, G. L., <em>Battery Management Systems, Volume I: Battery Modeling</em>, Artech House, 2015（电池建模、极化、OCV 与温度效应教材）。（来源等级 C）</li><li>Zhang, S. S., Xu, K. &amp; Jow, T. R., “The low temperature performance of Li-ion batteries,” <em>Journal of Power Sources</em>, 115(1), 137–140, 2003（锂离子电池低温性能的公开研究；具体数值不适用于其他电芯）。（来源等级 C）</li><li>USABC, <em>Electric Vehicle Battery Test Procedures Manual</em>（HPPC、脉冲功率与容量测试的公开试验手册；版本以发布方最新版为准）。（来源等级 B；行业测试手册）</li><li>IEC 62660-1:2018, <em>Secondary lithium-ion cells for the propulsion of electric road vehicles — Part 1: Performance testing</em>（车用锂离子电芯性能与低温测试框架；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>Texas Instruments, <em>bq27Z561 1-Series Impedance Track Battery Fuel Gauge With Integrated Protector</em> 数据手册（Ra 表、温度补偿与保护阈值以现行版本为准）。（来源等级 B；厂商文档）</li><li>本库 <a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>、<a href="/gaugegas/05-application/05-battery-model.html">电池模型与参数辨识</a>、<a href="/gaugegas/05-application/07-protection.html">保护、安全与认证</a>、<a href="/gaugegas/05-application/08-charging.html">充电管理与快充</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,37)])])}const O=a(r,[["render",i]]);export{h as __pageData,O as default};
