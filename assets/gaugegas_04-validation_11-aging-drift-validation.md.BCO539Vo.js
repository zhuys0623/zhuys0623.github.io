import{_ as a,o as e,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"硅后老化漂移验证：HTOL 后基准、时钟与计量参数的漂移预算","description":"老化验证不只问坏没坏，更要问漂了多少、还剩多少裕量。本文给出老化前后参数漂移的测量方案、温漂与时间漂移的建模、guardband 消耗与寿命外推，并用 Python Demo 演示 24 颗样品的漂移分布、预算占用与批次放行。","frontmatter":{"title":"硅后老化漂移验证：HTOL 后基准、时钟与计量参数的漂移预算","description":"老化验证不只问坏没坏，更要问漂了多少、还剩多少裕量。本文给出老化前后参数漂移的测量方案、温漂与时间漂移的建模、guardband 消耗与寿命外推，并用 Python Demo 演示 24 颗样品的漂移分布、预算占用与批次放行。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/04-validation/11-aging-drift-validation.md","filePath":"gaugegas/04-validation/11-aging-drift-validation.md","lastUpdated":1798321525000}'),i={name:"gaugegas/04-validation/11-aging-drift-validation.md"};function p(o,t,d,s,l,h){return e(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">GaugeGas · 04 验证与确认 · 老化漂移验证</div><h1>硅后老化漂移验证：HTOL 后基准、时钟与计量参数的漂移预算</h1><p class="doc-lead"> AEC-Q100 的 HTOL 报告常只写“零失效、通过”，但一颗在 1000 小时后 Vref 漂了 35 ppm、ADC 增益漂了 120 ppm 的电量计，可能在第三年才把精度预算吃穿。老化验证要回答三层问题：有没有坏、漂了多少、还剩多少裕量。本页给出漂移测量、对照与读点设计、时间幂律外推和漂移预算，并用 24 颗样品 Demo 演示“1000 小时全过”与“10 年预算超限”如何同时成立。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-VAL-11</span><span class="chip">维度：验证与确认 · 老化、参数漂移与寿命裕量</span><span class="chip">对象：硅后验证 / 可靠性 / 模拟设计</span><span class="chip">主题：HTOL、前后参数测量、幂律外推与漂移预算</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 在<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>与<a href="/gaugegas/03-test/06-reliability.html">可靠性认证</a>中，关注的是试验矩阵、样本量与失效判据；在<a href="/gaugegas/04-validation/02-electrical.html">电性能与精度验证</a>中，关注零点、增益、温漂和不确定度。本篇补上常被漏掉的一层：<strong>器件没有失效，但参数在应力后变了</strong>。这种漂移会进入电压、电流、温度测量与库仑积分的时间基准，最终变成 SOC 误差与 guardband 消耗。 </p><p> 本页面向验证、可靠性与模拟设计工程师。Demo 构造 24 颗样品、6 颗对照、125 ℃ / 1000 h 前后各 4 个参数，以及 10 年外推；所有数值均为构造算例，不代表任何实际器件。真实项目的样本量、应力条件、漂移预算与时间模型必须按器件机理、应用温度与规格确定。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 24 颗样品 125 ℃、1000 h 后，Vref 平均漂移 35.4 ppm、OSC 84.9 ppm、ADC 增益 117.2 ppm、失调 5.8 µV，全部在 1000 h 预算内。但按 t<sup>0.5</sup> 外推到 10 年（时间比 87.6，放大 9.36 倍），Vref 均值 332 ppm、ADC 增益 1097 ppm，分别为预算的 332% 与 219%；改用 t<sup>0.25</sup> 后仍占 108% 与 72%。<strong>“HTOL 零失效”与“10 年精度达标”不是同一张证书。</strong></p></div><h2 id="老化验证要回答三层问题" tabindex="-1">老化验证要回答三层问题 <a class="header-anchor" href="#老化验证要回答三层问题" aria-label="Permalink to &quot;老化验证要回答三层问题&quot;">​</a></h2><p> 第一层是<strong>是否失效</strong>：功能是否还正常，参数是否越过规格限。第二层是<strong>漂移了多少</strong>：应力前后同一参数的差值及其分布，这需要可重复的前后测量，而不是只看“通过/不通过”。第三层是<strong>还剩多少裕量</strong>：把漂移放进整机误差预算，与初始误差、温漂、校准残差、测量不确定度一起，看 10 年后是否仍满足 SOC 精度承诺。AEC 认证以失效率与电参数是否超限为核心，不能替代第三层的漂移预算；许多“认证通过、量产一年后精度变差”的案例，问题就出在这里。 </p><p> 对电量计，Vref 是电压与电流采样的基准；OSC 是库仑积分的时间基准，也影响通信与状态机时序；ADC 增益与失调决定线性与零点。它们各自的漂移要分别测，再按权重合成到“库仑积分比例误差”“电压测量误差”“温度测量误差”上，不能只写“电参数合格”。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 老化前后要测的参数与 1000 h 漂移预算（构造示例；预算需按规格与机理分配）</caption><thead><tr><th>参数</th><th>1000 h 预算</th><th>测量要点</th><th>对计量的影响</th></tr></thead><tbody><tr><td>Vref 基准</td><td>100 ppm</td><td>同一 DMM、同一温区，测前/后各 3 次取均值</td><td>电压与电流采样的比例基准</td></tr><tr><td>OSC 频率</td><td>300 ppm</td><td>频率计或捕获时钟，固定负载与 VT</td><td>库仑积分时间、通信时序</td></tr><tr><td>ADC 增益</td><td>500 ppm</td><td>接近满量程的已知输入，扣除零点</td><td>电流/电压采样的比例误差</td></tr><tr><td>ADC 失调</td><td>30 µV</td><td>输入短路或零电流，多次采样取平均</td><td>小电流下的零点与累计误差</td></tr></tbody></table></div><h2 id="应力与读点-让漂移可归因" tabindex="-1">应力与读点：让漂移可归因 <a class="header-anchor" href="#应力与读点-让漂移可归因" aria-label="Permalink to &quot;应力与读点：让漂移可归因&quot;">​</a></h2><p> 应力与测量要分开设计。HTOL 按最坏工作条件加温加偏置，常见条件例如 125 ℃ / 1000 h；读点至少放在 0、168、500、1000 h，每次冷却到 25 ℃ 并稳定后，用同一台仪器、同一测试程序测量。留一组对照样品走同样烘箱与测量流程但不加应力，用来扣除仪器漂移、探针接触与烘箱温度偏差——Demo 中对照偏置分别为 1.4、16.4、22.7、−0.1 个单位，不扣掉就会误读成器件漂移。测量重复性必须显著小于预期漂移：若重复性是 20 ppm，而漂移只有 30 ppm，单颗差值几乎没有意义。 </p><p> 多读点的用途是估计时间幂律指数 p，而不是只报 1000 h 单点。只有 0 h 与 1000 h 两个点，无法区分线性、平方根或饱和型漂移；三种模型对 10 年的外推可以差出数倍。样本要覆盖多个晶圆批与封装批，并记录每颗初始值；只挑“参数居中”的样品做老化，会低估初始误差与漂移的叠加。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 读点与对照安排：每个动作回答什么（示例；按产品与成本裁剪）</caption><thead><tr><th>安排</th><th>做法</th><th>回答的问题 / 注意点</th></tr></thead><tbody><tr><td>初始测量</td><td>应力前 25 ℃ 测全部参数，记录初始值</td><td>把“初始分散”与“漂移”分开；初始值本身也进预算</td></tr><tr><td>中间读点</td><td>168 h、500 h 冷却后复测</td><td>估计 p 与早期饱和；读点太少无法拟合幂律</td></tr><tr><td>终测</td><td>1000 h 后复测，计算 post − pre</td><td>不能只看是否超规格；要看漂移量与分布</td></tr><tr><td>对照组</td><td>同样烘箱、同样测量，但不加应力</td><td>扣除测试链漂移、接触与温区偏差</td></tr><tr><td>多批次</td><td>至少覆盖不同晶圆批/封装批</td><td>批次差异与工艺窗口；单批结果不能代表量产</td></tr><tr><td>温漂复测</td><td>应力后补测温度系数</td><td>区分“零点漂了”与“温漂变大”；前者可校准，后者更棘手</td></tr></tbody></table></div><h2 id="从-1000-h-到-10-年-时间幂律与漂移预算" tabindex="-1">从 1000 h 到 10 年：时间幂律与漂移预算 <a class="header-anchor" href="#从-1000-h-到-10-年-时间幂律与漂移预算" aria-label="Permalink to &quot;从 1000 h 到 10 年：时间幂律与漂移预算&quot;">​</a></h2><p> 时间外推常用幂律：<code>drift(t) = D<sub>1000</sub> × (t / 1000 h)<sup>p</sup></code>。扩散控制的过程 p 约为 0.5，饱和或反应受限时 p 可低到 0.25，线性累积则 p 约为 1。10 年按 87,600 h 计，与 1000 h 的时间比是 87.6：p = 0.5 时放大 9.36 倍，p = 0.25 时放大 3.06 倍。Demo 把 1000 h / 125 ℃ 的漂移直接按日历时间外推，相当于假设器件继续在 125 ℃ 工作，是保守上界；若要换算到 25–45 ℃ 的应用温度，需要 Arrhenius 加速因子并确认机理未变，不能把“125 ℃ 1000 h 通过”直接当成“应用温度 10 年没问题”。 </p><p> 预算要写明时间基准与分配方式。假设 10 年终点要满足某个 SOC 误差目标，则初始测量误差、温漂、校准残差、老化漂移、测量不确定度各占多少，要事先分配；老化漂移这一项必须从 1000 h 观测出发，用 p 的范围外推，并保留最坏样品与置信上界。若外推超预算，可选：增加读点把 p 定准、提高设计裕量、加严初始校准、整机端周期校准、修订规格与承诺。最坏和（线性相加）与 RSS（平方和开根）是两种极端假设，不能随意挑一个让结果好看。 </p><pre><code>时间幂律：drift(t) = D1000 × (t / 1000)^p，t 与 1000 同单位（小时）
10 年 = 10 × 365 × 24 = 87,600 h；时间比 R = 87.6
p = 0.50 → R^p = 9.36；p = 0.25 → R^p = 3.06；p = 1.0 → R^p = 87.6
预算占用 = 外推漂移 / 分配到的老化漂移预算
合成比例误差（Vref 与 ADC 增益）：sqrt(dVref^2 + dGain^2)（同向最坏时相加）
提醒：p 必须由 0/168/500/1000 h 多读点估计；D1000 与 p 同时有抽样不确定度。</code></pre><h2 id="可运行-demo-24-颗样品与-10-年外推" tabindex="-1">可运行 Demo：24 颗样品与 10 年外推 <a class="header-anchor" href="#可运行-demo-24-颗样品与-10-年外推" aria-label="Permalink to &quot;可运行 Demo：24 颗样品与 10 年外推&quot;">​</a></h2><p> 下面代码只依赖标准库。它用固定种子生成 24 颗样品的 4 个参数前后漂移与 6 颗对照，扣除对照均值后给出均值、标准差、最大值与超预算数，再按 p = 0.5 与 p = 0.25 外推 10 年并计算预算占用。它是“怎么算、怎么读”的演示；样本量、预算与参数值都可替换为真实数据。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;硅后老化漂移 Demo（构造数据，非实测）：
24 颗样品在 125 C / 1000 h HTOL 前后测 4 个参数；6 颗对照组用于扣除
测量链与烘箱偏置。计算漂移统计、1000 h 预算占用，并按 t^0.5 与 t^0.25
两种时间幂律外推 10 年，检查是否仍落在漂移预算内。
&quot;&quot;&quot;
import math
import random

rng = random.Random(20261226)
N, NC = 24, 6
H_1000, H_10Y = 1000.0, 87600.0
# (参数, 1000 h 预算, 漂移均值, 漂移 SD, 对照偏置, 对照 SD)
PARAMS = [
    (&quot;Vref 漂移&quot;, 100.0, 35.0, 20.0, 4.0, 8.0),
    (&quot;OSC 频率漂移&quot;, 300.0, 110.0, 55.0, 15.0, 20.0),
    (&quot;ADC 增益漂移&quot;, 500.0, 170.0, 90.0, 25.0, 35.0),
    (&quot;ADC 失调漂移&quot;, 30.0, 7.0, 4.5, 1.2, 2.0),
]
data, ctrl = {}, {}
for name, budget, mu, sd, bias, csd in PARAMS:
    raw = [rng.gauss(mu, sd) for _ in range(N)]
    c = [rng.gauss(bias, csd) for _ in range(NC)]
    offset = sum(c) / NC
    data[name] = [x - offset for x in raw]
    ctrl[name] = offset

print(&quot;== 表 1 · 24 颗样品 1000 h 漂移（已扣除同批 6 颗对照组的均值偏置；构造数据） ==&quot;)
print(&quot;参数            预算(1000h)   对照组扣除   漂移均值    标准差     最大值   超预算数&quot;)
stats = {}
for name, budget, *_ in PARAMS:
    xs = data[name]
    mean = sum(xs) / N
    sd = math.sqrt(sum((x - mean) ** 2 for x in xs) / (N - 1))
    mx = max(xs)
    over = sum(1 for x in xs if abs(x) &gt; budget)
    stats[name] = (mean, sd, mx, over)
    print(f&quot;{name:&lt;14}{budget:&gt;10.1f}{ctrl[name]:&gt;11.1f}{mean:&gt;12.1f}{sd:&gt;11.1f}{mx:&gt;11.1f}{over:&gt;9}&quot;)

print(&quot;\\n== 表 2 · 前 8 颗样品的逐颗漂移（构造数据） ==&quot;)
print(&quot;样品   Vref(ppm)   OSC(ppm)   ADC增益(ppm)   ADC失调(uV)&quot;)
for i in range(8):
    print(f&quot;{i + 1:&gt;4}{data[&#39;Vref 漂移&#39;][i]:&gt;12.1f}{data[&#39;OSC 频率漂移&#39;][i]:&gt;12.1f}&quot;
          f&quot;{data[&#39;ADC 增益漂移&#39;][i]:&gt;15.1f}{data[&#39;ADC 失调漂移&#39;][i]:&gt;15.1f}&quot;)

print(&quot;\\n== 表 3 · 10 年漂移外推：drift(t) = drift(1000 h) x (t/1000)^p（构造数据） ==&quot;)
print(&quot;参数            预算   10年@p=0.5   10年@p=0.25   预算占用@p=0.5   预算占用@p=0.25&quot;)
for name, budget, *_ in PARAMS:
    mean = stats[name][0]
    fac5 = (H_10Y / H_1000) ** 0.5
    fac25 = (H_10Y / H_1000) ** 0.25
    p5, p25 = mean * fac5, mean * fac25
    print(f&quot;{name:&lt;14}{budget:&gt;5.0f}{p5:&gt;12.0f}{p25:&gt;14.0f}{p5 / budget * 100:&gt;15.0f}%{p25 / budget * 100:&gt;15.0f}%&quot;)

v, g = stats[&quot;Vref 漂移&quot;][0], stats[&quot;ADC 增益漂移&quot;][0]
combined_1000 = math.hypot(v, g)
combined_10y = combined_1000 * (H_10Y / H_1000) ** 0.5
print(f&quot;\\n1000 h 的 Vref 与 ADC 增益合成比例漂移 {combined_1000:.0f} ppm（{combined_1000 / 1e4:.3f}%）；&quot;)
print(f&quot;若按 p=0.5 外推到 10 年：{combined_10y:.0f} ppm（{combined_10y / 1e4:.3f}%），对应满量程约 {combined_10y / 1e4:.2f} 个百分点的库仑比例误差。&quot;)
print(f&quot;时间因子：10 年 / 1000 h = {H_10Y / H_1000:.1f}；平方根模型放大 {math.sqrt(H_10Y / H_1000):.2f} 倍，四次方根模型放大 {(H_10Y / H_1000) ** 0.25:.2f} 倍。&quot;)
print(&quot;结论：1000 h 全部在预算内，不等于 10 年仍在预算内；必须用多读点估计 p 与置信上界，再决定老化预算分配。&quot;)</code></pre><p> 保存为 <code>aging_drift.py</code> 后执行 <code>python aging_drift.py</code>，本机输出如下： </p><pre><code>== 表 1 · 24 颗样品 1000 h 漂移（已扣除同批 6 颗对照组的均值偏置；构造数据） ==
参数            预算(1000h)   对照组扣除   漂移均值    标准差     最大值   超预算数
Vref 漂移            100.0        1.4        35.4       21.9       79.0        0
OSC 频率漂移           300.0       16.4        84.9       56.2      193.3        0
ADC 增益漂移           500.0       22.7       117.2       88.2      249.8        0
ADC 失调漂移            30.0       -0.1         5.8        4.3       16.5        0

== 表 2 · 前 8 颗样品的逐颗漂移（构造数据） ==
样品   Vref(ppm)   OSC(ppm)   ADC增益(ppm)   ADC失调(uV)
   1        62.3       193.3          178.9           10.2
   2        29.3        70.7          113.2           10.6
   3        55.1        60.7          221.1            4.3
   4         4.4        72.6          122.9            4.5
   5         1.1       167.6          199.1            1.9
   6        48.8       131.1           89.6            8.3
   7        53.7        95.2          159.9           12.3
   8        30.0       101.9           64.1            5.1

== 表 3 · 10 年漂移外推：drift(t) = drift(1000 h) x (t/1000)^p（构造数据） ==
参数            预算   10年@p=0.5   10年@p=0.25   预算占用@p=0.5   预算占用@p=0.25
Vref 漂移         100         332           108            332%            108%
OSC 频率漂移        300         795           260            265%             87%
ADC 增益漂移        500        1097           359            219%             72%
ADC 失调漂移         30          54            18            181%             59%

1000 h 的 Vref 与 ADC 增益合成比例漂移 122 ppm（0.012%）；
若按 p=0.5 外推到 10 年：1146 ppm（0.115%），对应满量程约 0.11 个百分点的库仑比例误差。
时间因子：10 年 / 1000 h = 87.6；平方根模型放大 9.36 倍，四次方根模型放大 3.06 倍。
结论：1000 h 全部在预算内，不等于 10 年仍在预算内；必须用多读点估计 p 与置信上界，再决定老化预算分配。</code></pre><p><strong>先看 1000 h。</strong>四项参数的均值与最大值都在 1000 h 预算内：Vref 平均 35.4 ppm、最大 79.0 ppm（预算 100 ppm）；OSC 84.9 / 193.3 ppm（预算 300）；ADC 增益 117.2 / 249.8 ppm（预算 500）；失调 5.8 / 16.5 µV（预算 30）。只看这一列，结论很容易写成“全部通过”。但 Vref 最大 79 ppm 已用掉 79% 预算，OSC 与 ADC 增益均值也分别占 28% 与 23%；这些数字还没乘时间因子。 </p><p><strong>再看 10 年外推。</strong>p = 0.5 时，四项均值分别变成 332、795、1097、54，预算占用 332%、265%、219%、181%；即使按更乐观的 p = 0.25，Vref 仍占 108%，OSC 87%、ADC 增益 72%、失调 59%。Vref 与 ADC 增益的合成比例漂移从 1000 h 的 122 ppm（0.012%）升到 10 年的 1146 ppm（0.115%），换算到满量程约 0.11 个百分点的库仑比例误差；这还没算温漂放大、初始误差与校准残差。Demo 的“125 ℃ 直接外推”是保守措辞：真实应用温度下漂移会更小，但必须用加速因子换算，且要验证机理一致。 </p><p><strong>再看得失。</strong>24 颗、单条件、1000 h 的单批数据，只能说明“这批、这个条件下 1000 h 的漂移分布”，不能直接断言全量产 10 年。均值之外还要看最坏样品与置信上界：Vref 最大值 79 ppm 乘 9.36 就是 739 ppm，约为预算的 7.4 倍；即使 p = 0.25 也有 242 ppm，超过 100 ppm。因此放行逻辑不是“mean 合格就放”，而是“按应用温度与 p 上界、最坏样品与置信区间都落在预算内”，否则应修订预算、增加读点/样本或改设计。 </p><h2 id="结果怎么读-均值、尾部与批次" tabindex="-1">结果怎么读：均值、尾部与批次 <a class="header-anchor" href="#结果怎么读-均值、尾部与批次" aria-label="Permalink to &quot;结果怎么读：均值、尾部与批次&quot;">​</a></h2><p> 漂移报告至少要有四组数：均值（中心趋势）、标准差或分位（分散度）、最大值与超预算数（尾部）、以及对照扣除后的测量不确定度。均值在预算内不代表每颗都在预算内；单颗最大值在 1000 h 预算内也不代表 10 年预算内。样本量小的时候，均值本身的置信区间就很宽：24 颗、标准差 22 ppm 时，均值的 95% 区间大约在 ±9 ppm；若只测 6 颗，区间会宽得多，容易把“抽样噪声”当成“寿命趋势”。批次也要看：不同晶圆批的均值差异可能比时间漂移更大，若只测一批，结论不能外推到量产。 </p><p> 还要区分“可校准的漂移”与“不可校准的漂移”。零点与增益的固定偏移可在产线或整机端校准，但校准残差会随时间再次漂移；温漂系数变大、噪声变大或线性度变差，靠单点校准修不回来。报告应把老化后的参数与温度系数一起看：若 Vref 漂了 35 ppm 但温漂系数也变差，应用温度范围内误差会比 25 ℃ 的漂移值更大。最后，漂移预算要和<a href="/gaugegas/04-validation/02-electrical.html">电性能验证</a>的 guardband 对接：规格是 1%，老化与测量占了大半，留给量产的余量就不多了。 </p><h2 id="失效反例-htol-全过-量产一年后高温地区精度变差" tabindex="-1">失效反例：HTOL 全过，量产一年后高温地区精度变差 <a class="header-anchor" href="#失效反例-htol-全过-量产一年后高温地区精度变差" aria-label="Permalink to &quot;失效反例：HTOL 全过，量产一年后高温地区精度变差&quot;">​</a></h2><p><strong>现象：</strong>某电量计项目 AEC-Q100 HTOL 1000 h 零失效，datasheet 承诺 10 年 SOC 精度 ±1%；量产一年后高温地区出现 SOC 偏高约 1.2% 的反馈，拆机复测发现电流采样增益偏了约 0.3%。<strong>根因：</strong>HTOL 只记录“通过/不通过”，没有前后参数测量；老化漂移预算没有分配到 Vref、ADC 增益与温度系数；10 年外推直接用“0 失效”代替；整机端也没有定期校准或 EOL 补偿。后来对比试验显示，1000 h 时增益漂移约 120 ppm，按平方根外推 10 年超过 1,000 ppm，与现场偏差量级吻合（具体数值需以真实试验为准）。 </p><p><strong>对策：</strong>把“前后参数测量”写入 HTOL 执行规范；至少 3 个读点估计 p；在多批样品上重复；把漂移预算分摊到 Vref、OSC、ADC 增益/失调、温漂并做 RSS 与最坏和两种核算；在规格中写明适用温度与寿命条件；整机端保留周期性校准或上电自校准；对高温应用提高漂移预算或改用更低漂移的设计。只补一份“HTOL 通过”的报告，解决不了时间维度的问题。 </p><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先写预算再测。</b>明确 10 年目标、应用温度、时间基准与各误差项分配；老化漂移预算单独列出。</li><li><b>前后测同一参数。</b>Vref、OSC、ADC 增益/失调、漏电与温漂系数在应力前后用同一仪器、同一条件测量，保留原始值。</li><li><b>设对照与多读点。</b>至少 0/168/500/1000 h 四个读点、6 颗以上对照，并覆盖多个晶圆批/封装批；不要只报 1000 h 单点。</li><li><b>先估重复性再谈漂移。</b>重复测量不确定度应远小于预期漂移；否则先改夹具、接地、温区与仪器。</li><li><b>拟合 p 并给区间。</b>用多读点估计时间幂律指数；至少报告 p = 0.25 与 0.5 及均值/最坏样品。</li><li><b>把温度加速与应用温度分开。</b>125 ℃ 结果换算到应用温度需 Arrhenius 加速因子并验证机理；不能混用两种时间尺度。</li><li><b>把结论写进规格与整机。</b>超出预算时修订设计裕量、校准策略或规格；整机端保留周期校准，并在 Errata 或应用笔记中说明寿命条件。</li></ol><div class="callout tip"><div class="callout-title">给可靠性负责人一句话</div><p> 看到“HTOL 1000 h，零失效，通过”，先问三件事：前后参数漂了多少？读点够不够拟合时间幂律？10 年漂移占了多少精度预算？三问答不上来，这份报告只证明了“没有立刻坏”，没有证明“十年后还准”。 </p></div><p> 延伸阅读：<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>、<a href="/gaugegas/03-test/06-reliability.html">可靠性认证</a>、<a href="/gaugegas/03-test/11-elfr-burnin-screen.html">ELFR 与 Burn-in</a>、<a href="/gaugegas/04-validation/02-electrical.html">电性能与精度验证</a>与<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 24 颗样品、6 颗对照、125 ℃ / 1000 h、四项漂移均值/标准差/最大值、对照偏置、1000 h 预算、10 年外推与预算占用均为构造算例（D 级），不代表任何实际器件、工艺或批次。真实老化条件、时长、样本量与接受判据须按 AEC-Q100、JEDEC 标准、器件规格与应用要求确定；时间幂律指数与 Arrhenius 加速因子必须由本产品数据估计，不能直接照搬 Demo。截至 2026-12 的公开资料如下，具体条款以现行标准与原文为准。 </p><ol><li>JEDEC JESD22-A108, <em>Temperature, Bias, and Operating Life</em>（高温工作寿命/HTOL 试验方法；版本以 JEDEC 现行发布为准）。（来源等级 B；行业标准）</li><li>JEDEC JESD22-A104, <em>Temperature Cycling</em>（温度循环试验方法；版本以 JEDEC 现行发布为准）。（来源等级 B；行业标准）</li><li>JEDEC JEP122, <em>Failure Mechanisms and Models for Semiconductor Devices</em>（半导体失效机理与寿命模型，含 Arrhenius 等加速模型；版本以 JEDEC 现行发布为准）。（来源等级 B；行业手册）</li><li>JEDEC JESD47, <em>Stress-Test-Driven Qualification of Integrated Circuits</em>（集成电路应力认证的通用框架；版本以 JEDEC 现行发布为准）。（来源等级 B；行业标准）</li><li>AEC-Q100, <em>Failure Mechanism Based Stress Test Qualification for Integrated Circuits</em>（车规集成电路应力认证与温度等级；版本以 AEC 现行发布为准）。（来源等级 A；行业标准）</li><li>JEDEC JESD85A, <em>Methods for Calculating Failure Rates in Units of FITs</em>（失效率与置信上界计算；版本以 JEDEC 现行发布为准）。（来源等级 B；行业标准）</li><li>JCGM 100:2008, <em>Evaluation of measurement data — Guide to the expression of uncertainty in measurement (GUM)</em>（测量不确定度评定；版本以 BIPM/JCGM 现行发布为准）。（来源等级 A；国际指南）</li><li>本库 <a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>、<a href="/gaugegas/03-test/06-reliability.html">可靠性认证</a>、<a href="/gaugegas/04-validation/02-electrical.html">电性能与精度验证</a>、<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,37)])])}const f=a(i,[["render",p]]);export{u as __pageData,f as default};
