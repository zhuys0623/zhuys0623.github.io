import{_ as e,o as a,c as r,a6 as d}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"NTC 温度测量链设计：偏置、比例采样、线性化与断线诊断","description":"从 10 kΩ / B25/85=3435 K 的 NTC 出发，拆解上拉偏置、比例采样、ADC 量化、自热与容差；用可运行 Python 演示 ADC 码值、单点/两点校准误差与开路短路诊断窗口，并给出 LUT、Steinhart-Hart 与设计检查清单。","frontmatter":{"title":"NTC 温度测量链设计：偏置、比例采样、线性化与断线诊断","description":"从 10 kΩ / B25/85=3435 K 的 NTC 出发，拆解上拉偏置、比例采样、ADC 量化、自热与容差；用可运行 Python 演示 ADC 码值、单点/两点校准误差与开路短路诊断窗口，并给出 LUT、Steinhart-Hart 与设计检查清单。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/01-chip-design/14-temperature-sensing.md","filePath":"gaugegas/01-chip-design/14-temperature-sensing.md","lastUpdated":1798321525000}'),n={name:"gaugegas/01-chip-design/14-temperature-sensing.md"};function o(i,t,s,l,c,C){return a(),r("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">GaugeGas · 01 芯片设计 · NTC 温度测量链</div><h1>NTC 温度测量链设计：偏置、比例采样、线性化与断线诊断</h1><p class="doc-lead"> 电量计要同时测电流、电压与温度，而温度通道通常是最“便宜也最脆”的一条：一颗 10 kΩ NTC、一个上拉电阻和一路 ADC，看起来只需两行公式，实际却要面对强非线性、±1% 的 R25/B 容差、自热、长线束漏电与断线误判。本页从真实器件与芯片接口出发，拆开偏置、比例采样、校准与诊断四段链路，并用可运行脚本算清误差与故障窗口。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-CD-14</span><span class="chip">维度：芯片设计 · NTC 温度测量链</span><span class="chip">对象：AFE / ADC / 固件 / 测试 / AE</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> NTC（负温度系数热敏电阻）的阻值随温度升高而下降，在室温附近每摄氏度变化约 4%，听上去“随便测都能准”。但把它接到 ADC 上之后，误差会从四个地方进入：NTC 本身的 R25 与 B 值容差、上拉电阻与基准的容差、ADC 的失调/增益/量化、以及测量电流造成的自热。再加上电池包里的长线束、连接器接触电阻与保护板漏电，温度读数可能在客户现场出现不合理跳变，甚至把正常电池误判为过温或低温。 </p><p> 本页与<a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a>、<a href="/gaugegas/01-chip-design/03-adc.html">ADC 与精密测量链</a>、<a href="/gaugegas/01-chip-design/11-nvm-trim-calibration.html">OTP/NVM、Trim 与校准数据管理</a>配套阅读：AFE 篇给出引脚与多路复用，ADC 篇给出精度与滤波，本篇专讲“把 NTC 电阻变成可信温度”的通道设计。示例数值均来自教学构造的 10 kΩ / B25/85=3435 K 器件与 18 kΩ 上拉（D 级），不代表任何具体芯片的保证值。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 温度通道的精度取决于<strong>最弱的一环</strong>：NTC 的 ±1% R25 与 ±1% B 值会带来零点几摄氏度的误差，单点校准只能修掉 25 ℃ 附近的偏差，修不掉 B 值误差；自热通常只有零点几摄氏度，但会随上拉阻值与供电变化。设计时应先确定测温范围与精度目标，再选 NTC 容差、上拉阻值、ADC 位数与校准策略；开路/短路诊断要用带迟滞的码值窗口，而不是只判断“读数是否离谱”。 </p></div><h2 id="ntc-是电阻-不是-温度读数" tabindex="-1">NTC 是电阻，不是“温度读数” <a class="header-anchor" href="#ntc-是电阻-不是-温度读数" aria-label="Permalink to &quot;NTC 是电阻，不是“温度读数”&quot;">​</a></h2><p> NTC 的阻值随绝对温度近似指数下降，最常用的 Beta 模型是 <code>R(T) = R25 · exp(B · (1/T − 1/T25))</code>。其中 B 值本身随温度区间变化，厂商标注的 B25/85 是用 25 ℃ 与 85 ℃ 两点算出的平均斜率；在 −20~60 ℃ 范围内用单一 B 值近似，会引入额外的模型误差，宽温高精度应用应使用厂商 R-T 表、Steinhart-Hart 三阶拟合或分段 LUT。温度灵敏度约为 <code>−B/T²</code>：在 25 ℃ 约 −3.86%/℃，在 −20 ℃ 约 −5.36%/℃，在 85 ℃ 只剩约 −2.68%/℃，所以高温端的码值变化更小，对 ADC 分辨率与噪声更敏感。 </p><pre><code>R(T) = R25 · exp(B · (1/T − 1/T25))       T 为绝对温度（K）
T = 1 / (1/T25 + ln(R/R25) / B)
分压：V_TS = VREF · R_NTC / (R_pu + R_NTC)
码值：code = round((2^N − 1) · R_NTC / (R_pu + R_NTC))</code></pre><p> 一个具体的接口例子：TI bq27Z561-R2 数据手册 SLUSE22B 说明，TS 输入带内部 18 kΩ（典型）线性化上拉，适配 10 kΩ（25 ℃）NTC（如 Semitec 103AT-2），NTC 接在 TS 与 VSS 之间，由 ADC 经多路复用测量。以 103AT-2 的参数（R25=10 kΩ ±1%、B25/85=3435 K ±1%、耗散系数约 2~2.5 mW/℃、热时间常数约 15 s）为例，18 kΩ 上拉让分压比在 −20~85 ℃ 内从约 0.81 变到约 0.07，既保留冷端幅度，也压住了热端电流与自热。下面用 14 位 ADC、3.3 V 示例基准做定量演示；真实芯片的 ADC 位数、参考电压与 TS 偏置源应以对应数据手册为准。 </p><h2 id="偏置与采样-分压、比例测量与输入范围" tabindex="-1">偏置与采样：分压、比例测量与输入范围 <a class="header-anchor" href="#偏置与采样-分压、比例测量与输入范围" aria-label="Permalink to &quot;偏置与采样：分压、比例测量与输入范围&quot;">​</a></h2><p> 最常见的接法是“上拉电阻到参考、NTC 到地”，ADC 测中间节点。若上拉与 ADC 使用同一参考电压，读数只取决于阻值比、与参考绝对值无关，这就是<strong>比例测量</strong>：参考的慢漂移与 1/f 噪声会同时作用于分压与 ADC，从而大部分抵消。若上拉接独立电源而 ADC 用另一参考，电源纹波与容差就会直接转成温度误差；必须用绝对测量时，应把电源/参考的初始容差与温漂纳入预算。 </p><p> 上拉阻值的选择是三角取舍：阻值越小，热端电流越大、自热越高、低阻 NTC 上的压降越小；阻值越大，冷端分压比越靠近 1、热端接近 0，ADC 的可用码段越窄、分辨率与噪声更吃紧。常见做法是让目标温区的中点（例如 25 ℃）落在 ADC 量程的 30%~50%，或按热端最小灵敏度反推位数。若芯片内部已有 18 kΩ 线性化上拉，应直接按它的分压比设计，而不是照搬 10 kΩ 的参考电路。并联电阻可以把指数曲线“掰直”一些，但会改变灵敏度与故障诊断窗口，需重新计算。 </p><div class="table-wrap"><table class="data"><caption>表 1 · NTC 偏置与线性化方案对比（来源等级 C/D；阻值与误差为示例）</caption><thead><tr><th>方案</th><th>优点</th><th>代价与注意点</th><th>适用场景</th></tr></thead><tbody><tr><td>内部上拉（如 18 kΩ）</td><td>外围少、比例测量、匹配芯片默认配置</td><td>上拉容差与温漂固定在芯片内；热端码值偏低</td><td>电池包内置 NTC、成本敏感</td></tr><tr><td>外部上拉（10 kΩ/18 kΩ/47 kΩ）</td><td>可调阻值、可选低温漂电阻</td><td>占面积与 BOM；与参考的关系要算清</td><td>宽温、高精度、可校准模块</td></tr><tr><td>NTC 并联电阻</td><td>压低冷端高阻、改善线性</td><td>降低灵敏度；并联阻值误差进入读数；诊断窗口变化</td><td>有限温区、分辨率受限的 ADC</td></tr><tr><td>恒流激励</td><td>压降与阻值成正比、便于测量</td><td>电流噪声与自热；需要高阻 NTC 与低电流</td><td>专用测量前端、宽动态范围</td></tr><tr><td>R-T 查表 / 分段拟合</td><td>保留真实曲线，精度可控</td><td>需要标定与固件存储；插值误差要评估</td><td>量产固件、宽温精度</td></tr></tbody></table></div><h2 id="可运行-demo-adc-码、容差误差与自热" tabindex="-1">可运行 Demo：ADC 码、容差误差与自热 <a class="header-anchor" href="#可运行-demo-adc-码、容差误差与自热" aria-label="Permalink to &quot;可运行 Demo：ADC 码、容差误差与自热&quot;">​</a></h2><p> 下面的脚本用 R25=10 kΩ、B=3435 K、上拉 18 kΩ、VREF=3.3 V、14 位 ADC 建立分压模型：先打印 −20~85 ℃ 的标称阻值、码值与灵敏度，再把实际器件设为 R25+1%、B+1%，比较未校准、25 ℃ 单点校准与 25/85 ℃ 两点校准的读数误差，最后计算自热与开路/短路诊断窗口。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;NTC 温度测量链 Demo：示例 NTC 10k/B3435，Rpu=18k，VREF=3.3V，14-bit。&quot;&quot;&quot;
import math
R25 = 10000.0
B25 = 3435.0
T25 = 298.15
RPU = 18000.0
VREF = 3.3
BITS = 14
FULL = (1 &lt;&lt; BITS) - 1
DELTA = 2.5e-3
def r_of_t(t_c, r25=R25, b=B25):
    t_k = t_c + 273.15
    return r25 * math.exp(b * (1.0 / t_k - 1.0 / T25))
def t_of_r(r, r25=R25, b=B25):
    return 1.0 / (1.0 / T25 + math.log(r / r25) / b) - 273.15
def code_of_r(r):
    return int(round(FULL * r / (r + RPU)))
def r_of_code(code):
    ratio = code / FULL
    return RPU * ratio / (1.0 - ratio)
POINTS = [-20.0, 0.0, 25.0, 45.0, 60.0, 85.0]
print(&quot;== 标称表（R25=10kΩ，B25/85=3435K，Rpu=18kΩ，VREF=3.3V，14-bit） ==&quot;)
print(f&quot;{&#39;T(C)&#39;:&lt;7}{&#39;R(ohm)&#39;:&gt;11}{&#39;code&#39;:&gt;7}{&#39;dR/dT(%/C)&#39;:&gt;13}&quot;)
for t in POINTS:
    r = r_of_t(t)
    slope = -B25 / (t + 273.15) ** 2 * 100.0
    print(f&quot;{t:&lt;7.0f}{r:&gt;11.0f}{code_of_r(r):&gt;7}{slope:&gt;13.2f}&quot;)
R25_ACT = R25 * 1.01
B_ACT = B25 * 1.01
print(f&quot;== 容差与校准（实际 R25+1%={R25_ACT:.0f}Ω，B+1%={B_ACT:.1f}K） ==&quot;)
def measure_actual(t):
    return code_of_r(r_of_t(t, R25_ACT, B_ACT))
def est_from_code(code, r25, b):
    return t_of_r(r_of_code(code), r25, b)
c25 = measure_actual(25.0)
c85 = measure_actual(85.0)
r25_meas = r_of_code(c25)
r85_meas = r_of_code(c85)
b_meas = math.log(r25_meas / r85_meas) / (1.0 / 298.15 - 1.0 / 358.15)
print(f&quot;单点校准 R25_meas={r25_meas:.0f}Ω；两点校准 R25={r25_meas:.0f}Ω, B={b_meas:.1f}K&quot;)
print(f&quot;{&#39;条件&#39;:&lt;18}{&#39;@-20C&#39;:&gt;9}{&#39;@0C&#39;:&gt;9}{&#39;@25C&#39;:&gt;9}{&#39;@60C&#39;:&gt;9}&quot;)
for label, r25_use, b_use in [(&quot;未校准&quot;, R25, B25), (&quot;单点校准(25C)&quot;, r25_meas, B25), (&quot;两点校准(25/85C)&quot;, r25_meas, b_meas)]:
    errs = []
    for t in [-20.0, 0.0, 25.0, 60.0]:
        est = est_from_code(measure_actual(t), r25_use, b_use)
        errs.append(est - t)
    print(f&quot;{label:&lt;18}&quot; + &quot;&quot;.join(f&quot;{e:&gt;+9.2f}&quot; for e in errs))
print(&quot;== 自热与故障窗口 ==&quot;)
for t in [25.0, 60.0]:
    r = r_of_t(t)
    p_uw = VREF ** 2 * r / (r + RPU) ** 2 * 1e6
    print(f&quot;{t:.0f}C：P={p_uw:.1f}uW，自热偏移约 {p_uw / (DELTA * 1e6):+.3f}C（δ={DELTA * 1000:.1f}mW/C）&quot;)
c_hot = code_of_r(r_of_t(85.0))
c_cold = code_of_r(r_of_t(-40.0))
print(f&quot;-40..85C 有效码窗：[{c_hot}, {c_cold}]（85C→{c_hot}，-40C→{c_cold}）；短路 code=0；开路 code={FULL}&quot;)</code></pre><p> 运行 <code>python ntc_chain.py</code>，输出如下（本机实测，全部为构造参数）： </p><pre><code>== 标称表（R25=10kΩ，B25/85=3435K，Rpu=18kΩ，VREF=3.3V，14-bit） ==
T(C)        R(ohm)   code   dR/dT(%/C)
-20          77523  13296        -5.36
0            28704  10069        -4.60
25           10000   5851        -3.86
45            4847   3476        -3.39
60            2981   2328        -3.09
85            1451   1222        -2.68
== 容差与校准（实际 R25+1%=10100Ω，B+1%=3469.3K） ==
单点校准 R25_meas=10101Ω；两点校准 R25=10101Ω, B=3469.4K
条件                    @-20C      @0C     @25C     @60C
未校准                   -0.56    -0.44    -0.26    +0.07
单点校准(25C)             -0.38    -0.22    +0.00    +0.40
两点校准(25/85C)          +0.00    +0.00    +0.00    +0.01
== 自热与故障窗口 ==
25C：P=138.9uW，自热偏移约 +0.056C（δ=2.5mW/C）
60C：P=73.7uW，自热偏移约 +0.029C（δ=2.5mW/C）
-40..85C 有效码窗：[1222, 15276]（85C→1222，-40C→15276）；短路 code=0；开路 code=16383</code></pre><p> 先看标称表：25 ℃ 时 NTC 10 kΩ、上拉 18 kΩ，码值 5851（14 位满量程 16383），对应约 35.7% 量程；−20 ℃ 时阻值 77.5 kΩ、码值 13296，85 ℃ 时阻值 1.45 kΩ、码值 1222。温度灵敏度从 −20 ℃ 的 5.36%/℃ 降到 85 ℃ 的 2.68%/℃，这意味着同样的 ADC 电压噪声在高温端会造成更大的温度误差；如果只看 25 ℃ 的码值，很容易低估高温端的噪声敏感度。 </p><p> 再看容差与校准。实际 R25 高 1%、B 值高 1% 时，未校准误差在 −20 ℃ 约 −0.56 ℃、25 ℃ 约 −0.26 ℃、60 ℃ 约 +0.07 ℃；误差并不总是同号，因为 R25 与 B 的偏差方向随温度不同而叠加。做 25 ℃ 单点校准后，25 ℃ 误差归零，但 60 ℃ 仍有约 +0.40 ℃；原因很简单：单点校准只能修正 25 ℃ 的阻值偏差，修正不了 B 值偏差。改用 25 ℃ 与 85 ℃ 两点校准后，R25 与 B 同时被估出，−20~60 ℃ 内的误差降到 0.01 ℃ 量级；实际系统中还要叠加 ADC 失调、参考误差与模型误差。 </p><p> 自热方面，25 ℃ 时 NTC 上的功率约 138.9 µW，按耗散系数 2.5 mW/℃ 估算温升约 0.056 ℃；60 ℃ 时功率约 73.7 µW，温升约 0.029 ℃。这个量级对一般电池包测温可以接受，但前提是上拉不过小、NTC 与电池热耦合良好；如果使用 2 kΩ 上拉或提高偏置电压，自热会成倍上升。故障窗口方面，−40~85 ℃ 对应的码值范围是 1222~15276：短路到地时码值接近 0，开路时被上拉拉满到 16383；实际阈值要留出噪声与接触电阻的余量，并做连续多次确认。 </p><h2 id="误差来源与校准-单点、两点与查表" tabindex="-1">误差来源与校准：单点、两点与查表 <a class="header-anchor" href="#误差来源与校准-单点、两点与查表" aria-label="Permalink to &quot;误差来源与校准：单点、两点与查表&quot;">​</a></h2><p> 温度通道的误差可以分为“可校准”和“不可校准”两类。R25 容差与 B 值容差可以通过校准大幅消除；上拉电阻的初始容差也可以在芯片端校准；ADC 失调、增益误差可通过系统校准处理。自热、引脚漏电、连接器接触电阻、NTC 与被测物的热阻、以及 Beta 模型与真实 R-T 曲线的偏差，则不能靠 25 ℃ 校准消除。若把“未校准误差 0.56 ℃”简单归因于 NTC 精度，而不去查自热或线束漏电，就会在量产时反复困惑。 </p><p> 单点校准适合低成本方案：在生产线上于 25 ℃ 测一次，修正 R25 的个体差异；它对 B 值容差无能为力，所以在 −20 ℃ 或 60 ℃ 的误差会明显变大。两点校准在 25 ℃ 与 85 ℃ 各测一次，可同时估计 R25 与 B；代价是高温校准工位、时间与设备成本。对宽温高精度电池包，也可用厂商 R-T 表加台架三点标定，固件用 LUT 或 Steinhart-Hart 三阶式；若量产条件不允许高温校准，至少应选 B 值容差更小的 NTC，或按 B 值分档并在固件中按档补偿。 </p><div class="table-wrap"><table class="data"><caption>表 2 · NTC 温度链的主要误差源与处理方式（来源等级 C/D）</caption><thead><tr><th>误差源</th><th>典型影响</th><th>校准能否消除</th><th>设计 / 测试对策</th></tr></thead><tbody><tr><td>R25 容差</td><td>约 ±0.26 ℃/1%</td><td>单点或两点可消除</td><td>选用 ±1% 或更小；产线 25 ℃ 校准</td></tr><tr><td>B 值容差</td><td>低温端约 0.3~0.6 ℃ 量级</td><td>两点可消除，单点不可</td><td>B 值分档、两点校准或查表补偿</td></tr><tr><td>上拉 / 参考容差</td><td>比例测量下部分抵消；非比例时进入增益误差</td><td>可校准</td><td>上拉接 ADC 参考；用低温漂电阻并校准</td></tr><tr><td>ADC 失调 / 增益 / 量化</td><td>码值偏移与分辨率限制</td><td>可校准 / 取决于位数</td><td>自检短接输入、两点校准、14 位以上 ADC</td></tr><tr><td>自热</td><td>约 0.03~0.06 ℃（本例）</td><td>不可由温度校准消除</td><td>增大上拉、降低偏置电压、良好热耦合</td></tr><tr><td>线束 / 漏电 / 接触电阻</td><td>随机或系统性偏移</td><td>不可</td><td>RC 滤波、屏蔽、限流；做断线与漂移诊断</td></tr><tr><td>Beta 模型误差</td><td>宽温区可达零点几 ℃</td><td>查表 / 拟合可减小</td><td>使用厂商 R-T 表或 Steinhart-Hart 拟合</td></tr></tbody></table></div><p> 线性化方法的选择取决于温区与算力。Beta 模型只有两个参数，适合 −20~60 ℃ 的窄温区，计算量小，但两头误差会变大；Steinhart-Hart 三阶式 <code>1/T = A + B·ln(R) + C·(ln R)³</code>（Steinhart 与 Hart，1968）能在更宽范围内拟合真实曲线；查表法把厂商 R-T 表离散成码值到温度的映射，固件只需查表与线性插值，精度与存储量可折中。无论哪种方法，都要在固件里处理溢出、负温度与开路/短路码值，避免用无效读数参与过温保护判断。 </p><p> 查表法的工程细节也不能忽略：R-T 表通常以 1 ℃ 或 5 ℃ 为步长，固件要先把 ADC 码值换算成电阻，再在表中插值；当码值落在表头或表尾之外时，应返回饱和状态而不是外推。分段线性插值的最大误差出现在曲率最大处，可在两端增加校准点；若用定点数，还要检查对数运算的查表精度与舍入方向，避免在零下温度附近出现 0.1 ℃ 量级的额外偏差。 </p><h2 id="故障诊断与安全边界" tabindex="-1">故障诊断与安全边界 <a class="header-anchor" href="#故障诊断与安全边界" aria-label="Permalink to &quot;故障诊断与安全边界&quot;">​</a></h2><p> 温度读数会影响充电策略、保护阈值与 SOC 估算，因此“读不到”与“读错”都必须有明确的安全行为。开路与短路是最常见的硬件故障：上拉接参考时，TS 开路会被拉到满量程，NTC 对地短路会拉到 0；若 NTC 通过长线束连接，接触电阻会抬高读数，漏电或受潮会拉低读数。诊断不能只看单次码值，而应使用带迟滞的窗口与连续确认：例如正常窗口设为 0~45 ℃ 对应的码值外加余量，超出窗口 3 次且持续 1 s 才报故障；恢复也要多次确认，避免在临界温度附近抖动。 </p><p> 故障时的默认动作要与系统安全策略一致：多数电池包会选择“停止充电、禁止高温放电、保持通信上报”，而不是直接断电；在低温充电场景，温度传感器失效时不应继续快充。内部温度传感器可以作为冗余参考：当外部 NTC 断线时，芯片内部温度仍可用，但两者读数在热瞬态下可能相差数摄氏度，固件需设定切换门限。NTC 的选型也要考虑 AEC-Q200 等被动器件应力要求（若面向车规），并注意其在长期高温下的阻值漂移。 </p><div class="callout warn"><div class="callout-title">温度通道的四个典型坑</div><ul><li><strong>只做 25 ℃ 单点校准：</strong>低温/高温端仍被 B 值容差拉偏，却以为“已校准”。</li><li><strong>把 18 kΩ 上拉当成 10 kΩ 用：</strong>码值与灵敏度全变，诊断窗口与自热也随之变化。</li><li><strong>用单次码值判断开路：</strong>没有迟滞与确认时间，临界温度或接触抖动会反复误报。</li><li><strong>忽略线束与漏电：</strong>温度误差随湿度、老化漂移，量产抽检却只在常温干燥环境。</li></ul></div><h2 id="温度通道设计检查清单" tabindex="-1">温度通道设计检查清单 <a class="header-anchor" href="#温度通道设计检查清单" aria-label="Permalink to &quot;温度通道设计检查清单&quot;">​</a></h2><ol class="steps"><li><b>确定测温范围与精度目标。</b>写明电池包的工作温区、保护阈值与 SOC 估算对温度的敏感度，再反推允许误差。</li><li><b>核对芯片 TS 接口。</b>确认内部上拉阻值、参考电压、ADC 位数与多路复用方式；按实际接口重算分压与码值。</li><li><b>选择 NTC 与上拉。</b>比较 R25/B 容差与价格；按目标温区选上拉阻值，检查码值范围、灵敏度与自热。</li><li><b>设计滤波与保护。</b>TS 引脚加 RC 滤波与 ESD 保护；考虑长线束、接触电阻与漏电；避免电容影响启动与采样。</li><li><b>决定校准策略。</b>在未校准、单点、两点与查表之间权衡；产线工位、温度点、判定阈值与数据存储要一起设计。</li><li><b>实现线性化与边界处理。</b>选择 Beta、Steinhart-Hart 或 LUT；处理负温度、饱和码值与无效读数。</li><li><b>定义故障诊断。</b>给开路、短路、超范围与漂移分别设码值窗口、迟滞与确认次数；明确故障时的充电与保护动作。</li><li><b>做全温与故障注入验证。</b>在 −40~85 ℃ 或实际工作温区验证精度；注入开路、短路、接触电阻与漏电，确认诊断与安全行为。</li></ol><p> 小结：NTC 通道的难点不在公式，而在从器件容差到系统安全行为的全链路闭合。选型、偏置、校准、诊断与固件容错一起设计，温度读数才配得上“可用于保护与计量”的信任。NTC 与 AFE 的引脚、ADC 的采样与滤波、校准数据的存储，分别见<a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a>、<a href="/gaugegas/01-chip-design/03-adc.html">ADC 与精密测量链</a>和<a href="/gaugegas/01-chip-design/11-nvm-trim-calibration.html">OTP/NVM、Trim 与校准数据管理</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页关于 NTC 特性、偏置、ADC 码值与校准的分析，使用了真实器件数据手册与公开文献作为参数与方法的参考；示例中的 R25/B 容差、上拉 18 kΩ、VREF=3.3 V、14 位 ADC、耗散系数 2.5 mW/℃、校准温度点与全部误差数值均为教学构造（D 级），不对应任何具体芯片或电池包的保证值。实际设计应以所选 NTC、电量计芯片与电池包数据手册为准。 </p><ol><li>Texas Instruments, <em>bq27Z561-R2 1-Series Impedance Track™ Battery Gas Gauge</em>, data sheet SLUSE22B（TS 输入内部 18 kΩ 典型线性化上拉、适配 10 kΩ NTC 的说明；以 TI 当前版本为准）。（来源等级 A）</li><li>Texas Instruments, <em>bq27Z561 Impedance Track™ Battery Gas Gauge Solution for 1-Series Cell Li-Ion Battery Packs</em>, data sheet SLUSCY0C（ADC 多路复用、TS 偏置与内部温度传感器的说明；以 TI 当前版本为准）。（来源等级 A）</li><li>SEMITEC, <em>AT Thermistor</em> 系列数据手册（103AT-2：R25=10.0 kΩ ±1%，B25/85=3435 K ±1%，耗散系数约 2 mW/℃ 量级，热时间常数约 15 s；具体以现行数据手册为准）。（来源等级 A）</li><li>J. S. Steinhart &amp; S. R. Hart, “Calibration Curves for Thermistors,” <em>Deep-Sea Research and Oceanographic Abstracts</em>, 15(4), 497–503, 1968（Steinhart-Hart 三阶拟合的经典来源）。（来源等级 B）</li><li>AEC-Q200, <em>Stress Test Qualification for Passive Components</em>（车规被动器件应力认证；现行版本以 AEC 官网为准）。（来源等级 B）</li><li>本库<a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a>、<a href="/gaugegas/01-chip-design/03-adc.html">ADC 与精密测量链</a>、<a href="/gaugegas/01-chip-design/11-nvm-trim-calibration.html">OTP/NVM、Trim 与校准数据管理</a>、<a href="/gaugegas/04-validation/02-electrical.html">电性能与精度验证</a>、<a href="/gaugegas/03-test/05-trim-calibration.html">Trim、校准与表征</a>（站内配套阅读）。（来源等级 D）</li></ol><p> 边界说明：本页的 Beta 模型只用于教学与容差分析，宽温区真实 NTC 需要厂商 R-T 表或 Steinhart-Hart 系数；自热取决于 NTC 的耗散系数、PCB 热阻与线束，不能只用数据手册的耗散系数外推。示例中的 0.056 ℃ 自热、0.56 ℃ 未校准误差与 0.40 ℃ 单点校准残差都建立在特定参数上，不可作为选型保证；实际精度必须用多批样品与全温实测验证。 </p>`,37)])])}const T=e(n,[["render",o]]);export{h as __pageData,T as default};
