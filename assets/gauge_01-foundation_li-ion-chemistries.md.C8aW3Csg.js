import{_ as e,o,c as a,a6 as n}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"锂电化学体系与电量计适配：LCO、NMC、LFP 与钠离子","description":"从 OCV 曲线形状、迟滞、温度与老化特性比较 LCO、NMC、LFP 与钠离子电池，解释同一套电量计算法为何在不同体系上误差迥异，并给出适配矩阵、斜率误差账与可复算 Demo。","frontmatter":{"title":"锂电化学体系与电量计适配：LCO、NMC、LFP 与钠离子","description":"从 OCV 曲线形状、迟滞、温度与老化特性比较 LCO、NMC、LFP 与钠离子电池，解释同一套电量计算法为何在不同体系上误差迥异，并给出适配矩阵、斜率误差账与可复算 Demo。","outline":[2,3]},"headers":[],"relativePath":"gauge/01-foundation/li-ion-chemistries.md","filePath":"gauge/01-foundation/li-ion-chemistries.md","lastUpdated":1798101588000}'),d={name:"gauge/01-foundation/li-ion-chemistries.md"};function s(i,t,r,C,m,l){return o(),a("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">电量计 · 01 基础原理 · 化学体系与算法适配</div><h1>锂电化学体系与电量计适配：LCO、NMC、LFP 与钠离子</h1><p class="doc-lead"> 同一颗电量计、同一套库仑积分与 OCV 查表，在 LCO 手机上能稳定报出百分之一量级，换到 LFP 储能柜却在平台区跳动十几个百分点。这不是算法“失灵”，而是化学体系的热力学曲线把同样的电压误差放大了。本页从 OCV 曲线斜率、迟滞、温度与老化四条线索出发，给出四类体系的适配矩阵、可复算的斜率误差账与一套可运行的比较 Demo，最后落到选型与验证清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FND-CHEM</span><span class="chip">维度：基础原理 · 化学体系</span><span class="chip">对象：1S 消费电子 / 4S 动力与储能</span><span class="chip">算法：OCV 查表 / 库仑计 / IT</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “换一颗电芯，电量计还能不能直接用？”这是电池包立项时最常被问、也最容易被口头承诺掩盖的问题。很多团队以为电量计是一颗独立芯片，换电芯只需改一下容量参数；真正上岗后才发现，SOC 在 LFP 平台区来回跳、低温下整机提前关机、老化三个月后满电显示只有 92%。这些现象的共同源头，是电芯的 OCV-SOC 曲线形状、迟滞与温度特性，而不是某一行滤波代码。 </p><p> 本页把四类常见体系放在同一张“误差账”里比较：LCO（钴酸锂，Lithium Cobalt Oxide）、NMC（镍锰钴三元，Nickel Manganese Cobalt）、LFP（磷酸铁锂，Lithium Iron Phosphate）与钠离子电池。读完后你应当能判断：某个产品是否值得用 OCV 做锚点、LFP 中段应该把权重给谁、换钠离子时哪些标定必须重做，以及怎样用一段可运行代码在立项前把误差量级算出来。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 电量计精度不取决于 ADC 有几位，而取决于“电压误差除以 OCV 曲线局部斜率”。中段斜率约 5 mV/% 的 NMC，5 mV 误差只换来 1% SOC；斜率约 1 mV/% 的 LFP 平台，同样 5 mV 就是 5% SOC。LCO 与钠离子的曲线较陡，更适合用 OCV 做静置锚点；LFP 中段只能以库仑积分或 IT 类混合算法为主，平台区禁止用电压反解 SOC 或学习容量。 </p></div><h2 id="四类体系的曲线为什么长得不一样" tabindex="-1">四类体系的曲线为什么长得不一样 <a class="header-anchor" href="#四类体系的曲线为什么长得不一样" aria-label="Permalink to &quot;四类体系的曲线为什么长得不一样&quot;">​</a></h2><p> OCV（Open Circuit Voltage，开路电压）是电池在无外电流、内部电化学接近平衡时的端电压。对锂离子与钠离子电池，正负极材料的锂（或钠）含量与 SOC 一一对应，OCV-SOC 曲线本质上是电极材料的热力学指纹：两相共存区对应电压平台，固溶体区对应斜坡，相变与有序化则对应阶梯或拐点。LCO 与 NMC 的层状正极在脱嵌过程中经历多级相变与固溶变化，曲线以斜坡加阶梯为主；LFP 在约 20%–80% SOC 区间是 LiFePO<sub>4</sub> 与 FePO<sub>4</sub> 两相共存，电压几乎不随 SOC 变化，形成宽平台；钠离子全电池则因正负极匹配不同，多呈斜坡型，且工作电压窗口整体更低。 </p><p> 这决定了算法侧的第一条分工原则：<strong>曲线越陡，电压越能说明 SOC；曲线越平，电压越接近“噪声”。</strong>把 OCV 查表当作连续输出的唯一来源，在 NMC 上只是响应慢，在 LFP 上则会直接制造跳变。下面这张表先给出量级印象，具体数值随电芯设计、温度、倍率与老化而变，不能当作某颗电芯的规格。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 四类体系的典型曲线形态与工程含义（典型量级，D 级示意，具体以电芯手册与实测为准）</caption><thead><tr><th>体系</th><th>标称电压 / 常用窗口</th><th>中段 OCV 形态与斜率</th><th>典型迟滞</th><th>常见应用</th><th>对电量计的首要含义</th></tr></thead><tbody><tr><td>LCO 钴酸锂</td><td>约 3.7 V；3.0–4.2 V（部分产品截止 3.3 V）</td><td>斜坡加阶梯，中段局部约 4–5 mV/%，全段平均约 9–12 mV/%（1C 内阻 40–50 mΩ 量级）</td><td>5–10 mV</td><td>手机、可穿戴、小消费电子</td><td>曲线较陡，静置 OCV 可做锚点；但高电压与老化敏感，需温度与循环补偿</td></tr><tr><td>NMC 三元</td><td>约 3.6–3.7 V；3.0–4.2 V（高压版更高）</td><td>斜坡为主，中段约 5–8 mV/%</td><td>8–15 mV</td><td>动力、电动工具、消费电子</td><td>斜率最友好，OCV 锚点 + 库仑计即可覆盖多数场景；难点在低温与老化标定</td></tr><tr><td>LFP 磷酸铁锂</td><td>约 3.2 V；2.5–3.65 V</td><td>20%–80% SOC 两相平台，约 1–2 mV/%；两端 10–30 mV/%</td><td>20–30 mV，可达平台压差的 20% 以上</td><td>储能、电动两轮车、启停、备电</td><td>平台区禁用 OCV 反解与容量学习；中段以库仑积分/IT 为主，OCV 只在两端可靠</td></tr><tr><td>钠离子电池</td><td>约 2.5–3.2 V；窗口常为 1.5–4.0 V（因体系而异）</td><td>多为斜坡，少长平台；中段约 10–20 mV/%（构造示意）</td><td>10–20 mV（体系差异大）</td><td>储能、低速车、备电、低温场景</td><td>曲线斜率较陡，理论上电压更可分辨；但电压窗口、温度与老化规律不同，必须重做表与验证</td></tr></tbody></table></div><p> 读表 1 时最该盯住的不是“标称电压”，而是“中段斜率”和“迟滞”。标称电压主要影响电源与充电器设计，斜率和迟滞才决定 SOC 的可观测性。另一点是：表里的斜率是区间平均量级，真实曲线在相变点或两端会陡很多。例如 LFP 在 90% 以上斜率可回升到 6–16 mV/%，这就是为什么它“中段难测、两端反而能校准”。把全段平均斜率拿去估误差，会同时高估两端精度、低估平台区风险。 </p><h2 id="斜率账-同一笔电压误差-放大倍数差一个数量级" tabindex="-1">斜率账：同一笔电压误差，放大倍数差一个数量级 <a class="header-anchor" href="#斜率账-同一笔电压误差-放大倍数差一个数量级" aria-label="Permalink to &quot;斜率账：同一笔电压误差，放大倍数差一个数量级&quot;">​</a></h2><p> 把查表误差写成最简形式：设局部斜率为 <code>S = dOCV/dSOC</code>（单位 mV/%），电压测量或模型的总误差为 <code>δV</code>（mV），则 SOC 误差为 <code>δSOC = δV / S</code>（%）。这个式子没有积分、没有状态机，却决定了电压法的精度上限。它说明两件事：第一，精度由最平的那一段决定；第二，ADC 从 12 位升级到 16 位只能省零点几毫伏，而平台区斜率小 5 倍会把这点收益全部吃掉。 </p><pre><code>δSOC = δV / S
S = dOCV/dSOC   （局部斜率，mV/%）
例：δV = 5 mV
NMC 中段 S ≈ 5 mV/% → δSOC ≈ 1.0%
LFP 平台 S ≈ 1 mV/% → δSOC ≈ 5.0%
若带载 1C 且不补偿压降：δV = I·R
NMC：1C × 35 mΩ × 5000 mAh = 175 mV → 35% SOC（无物理意义，说明必须积分）
LFP：1C × 30 mΩ × 5000 mAh = 150 mV → 150% SOC（同上）</code></pre><p> 上面的构造算例把“带载不补偿”的荒谬性写得很直白：只要 1C 放电，压降就足以让电压读数跨过一大段 SOC，纯电压查表在动态工况下根本不可用。真实工程当然会做内阻补偿与静置判定，但补偿残差、迟滞与温度误差仍在。下面的 Demo 把四类体系的锚点表、迟滞量级与 1C 内阻放进同一段可运行代码，输出各体系的局部斜率与误差放大倍数。 </p><h2 id="可运行-demo-四类体系的斜率与误差账" tabindex="-1">可运行 Demo：四类体系的斜率与误差账 <a class="header-anchor" href="#可运行-demo-四类体系的斜率与误差账" aria-label="Permalink to &quot;可运行 Demo：四类体系的斜率与误差账&quot;">​</a></h2><p> 场景是“立项前 10 分钟的选型估算”：手上只有电芯厂给的粗略 OCV 锚点与内阻量级，想知道同一颗电量计换到 LFP 或钠离子后误差会变成多少。代码只依赖 Python 标准库，直接运行即可复算；表格中的 OCV 锚点是构造值，用于比较曲线形状，不代表任何具体电芯或实测数据。把 <code>OCV</code>、<code>HYS_MV</code>、<code>R25</code> 换成你手上电芯的实测点，就能得到项目自己的量级。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;构造四类体系的 OCV-SOC 锚点，比较斜率、迟滞与同一电压误差导致的 SOC 误差。
仅用于比较曲线形状与量级，不代表任何具体电芯或实测数据。&quot;&quot;&quot;

OCV = {
    &quot;LCO&quot;:    [(0, 3.00), (10, 3.60), (20, 3.72), (40, 3.80), (60, 3.88), (80, 3.98), (90, 4.08), (100, 4.20)],
    &quot;NMC&quot;:    [(0, 3.00), (10, 3.55), (20, 3.67), (40, 3.74), (60, 3.84), (80, 3.96), (90, 4.06), (100, 4.20)],
    &quot;LFP&quot;:    [(0, 2.50), (5, 3.00), (10, 3.22), (20, 3.28), (30, 3.30), (40, 3.31), (50, 3.32),
               (60, 3.33), (70, 3.34), (80, 3.36), (90, 3.42), (95, 3.50), (100, 3.65)],
    &quot;Na-ion&quot;: [(0, 1.50), (10, 2.20), (20, 2.70), (30, 3.00), (50, 3.30), (70, 3.55), (90, 3.85), (100, 4.00)],
}
HYS_MV = {&quot;LCO&quot;: 5, &quot;NMC&quot;: 8, &quot;LFP&quot;: 20, &quot;Na-ion&quot;: 12}   # 典型迟滞量级（构造值）
R25 = {&quot;LCO&quot;: 45, &quot;NMC&quot;: 35, &quot;LFP&quot;: 30, &quot;Na-ion&quot;: 40}     # 1C 放电直流内阻，mΩ（构造值）
Q = 5000  # mAh


def slope_mv_per_pct(pts, soc):
    &quot;&quot;&quot;返回 SOC 所在线段的局部斜率 mV/%。&quot;&quot;&quot;
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if x0 &lt;= soc &lt;= x1:
            return (y1 - y0) * 1000.0 / (x1 - x0)
    raise ValueError(soc)


def ocv(pts, soc):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        if x0 &lt;= soc &lt;= x1:
            return y0 + (y1 - y0) * (soc - x0) / (x1 - x0)
    raise ValueError(soc)


print(f&quot;{&#39;体系&#39;:&lt;7}{&#39;50%斜率&#39;:&gt;9}{&#39;5mV→SOC&#39;:&gt;10}{&#39;15mV→SOC&#39;:&gt;11}{&#39;1C压降&#39;:&gt;9}{&#39;压降→SOC&#39;:&gt;10}{&#39;迟滞/中段&#39;:&gt;10}&quot;)
for name, pts in OCV.items():
    s50 = slope_mv_per_pct(pts, 50)
    ir_drop = 1.0 * R25[name] * Q / 1000.0          # 1C = Q mA；压降 = I*R，mV
    s_mid = [slope_mv_per_pct(pts, x) for x in range(30, 71) if any(a &lt;= x &lt;= b for a, b in zip([p[0] for p in pts], [p[0] for p in pts][1:]))]
    s_mid_plot = min([slope_mv_per_pct(pts, x) for x in (30, 50, 70)]) if name != &quot;LFP&quot; else slope_mv_per_pct(pts, 50)
    span_mid_mv = (ocv(pts, 80) - ocv(pts, 20)) * 1000.0
    hys_share = HYS_MV[name] / span_mid_mv * 100.0
    print(f&quot;{name:&lt;7}{s50:&gt;9.2f}{5/s50:&gt;10.2f}{15/s50:&gt;11.2f}{ir_drop:&gt;9.0f}{ir_drop/s50:&gt;10.1f}{hys_share:&gt;9.1f}%&quot;)

print(&quot;\\n各 SOC 点局部斜率（mV/%）：&quot;)
print(f&quot;{&#39;SOC&#39;:&lt;6}&quot; + &quot;&quot;.join(f&quot;{n:&gt;9}&quot; for n in OCV))
for soc in (5, 10, 20, 30, 50, 70, 80, 90, 95):
    row = []
    for name, pts in OCV.items():
        if pts[0][0] &lt;= soc &lt;= pts[-1][0]:
            row.append(f&quot;{slope_mv_per_pct(pts, soc):&gt;9.2f}&quot;)
        else:
            row.append(f&quot;{&#39;—&#39;:&gt;9}&quot;)
    print(f&quot;{soc:&lt;6}&quot; + &quot;&quot;.join(row))

print(&quot;\\n5 mV 误差组成的算例（NMC / LFP，50% SOC）：&quot;)
for name in (&quot;NMC&quot;, &quot;LFP&quot;):
    s = slope_mv_per_pct(OCV[name], 50)
    parts = {&quot;ADC与基准 1.0&quot;: 1.0, &quot;静置残余 1.5&quot;: 1.5, &quot;温度残差 1.0&quot;: 1.0, &quot;迟滞 2.5&quot;: 2.5}
    rss = sum(v * v for v in parts.values()) ** 0.5
    wc = sum(parts.values())
    print(f&quot;{name}: 斜率 {s:.2f} mV/%，RSS {rss:.2f} mV → {rss/s:.2f}% SOC，最坏和 {wc:.2f} mV → {wc/s:.2f}% SOC&quot;)</code></pre><p> 运行环境为 Python 3.10 及以上，无第三方依赖。保存为 <code>chem_slope.py</code> 后执行 <code>python chem_slope.py</code>，输出应包含与下方一致的表格。注意“1C 压降→SOC”一列对 LFP 是 150%，这不是预测值，而是提醒你该情形下电压法已经失效；实际算法必须把这段时间交给库仑积分。表中 1C 压降按 1C = 5000 mA、<code>I·R</code> 计算，仅用于量级比较。 </p><pre><code>体系         50%斜率   5mV→SOC   15mV→SOC     1C压降    压降→SOC     迟滞/中段
LCO         4.00      1.25       3.75      225      56.2      1.9%
NMC         5.00      1.00       3.00      175      35.0      2.8%
LFP         1.00      5.00      15.00      150     150.0     25.0%
Na-ion     15.00      0.33       1.00      200      13.3      1.2%

各 SOC 点局部斜率（mV/%）：
SOC         LCO      NMC      LFP   Na-ion
5         60.00    55.00   100.00    70.00
10        60.00    55.00    44.00    70.00
20        12.00    12.00     6.00    50.00
30         4.00     3.50     2.00    30.00
50         4.00     5.00     1.00    15.00
70         5.00     6.00     1.00    12.50
80         5.00     6.00     2.00    15.00
90        10.00    10.00     6.00    15.00
95        12.00    14.00    16.00    15.00

5 mV 误差组成的算例（NMC / LFP，50% SOC）：
NMC: 斜率 5.00 mV/%，RSS 3.24 mV → 0.65% SOC，最坏和 6.00 mV → 1.20% SOC
LFP: 斜率 1.00 mV/%，RSS 3.24 mV → 3.24% SOC，最坏和 6.00 mV → 6.00% SOC</code></pre><p> 从输出可以读出三点。第一，50% SOC 处 NMC 的 5 mV 误差只有 1.0%，LFP 却是 5.0%，相差五倍；到 15 mV 误差时，LFP 已到 15%，而 NMC 只有 3%。第二，迟滞占中段压差的比例在 LFP 上达到 25%，意味着即使完全静置、ADC 完美，充路径与放路径的读数仍可能相差约 20% SOC；NMC 只有 2.8%，同一套迟滞处理在 NMC 上可以“忽略”，在 LFP 上不能。第三，钠离子的斜率在构造模型里是 15 mV/%，5 mV 误差对应 0.33% SOC，电压可分辨性明显更好；但这不是说钠离子电量计更容易——它的温度特性、老化路径与表数据成熟度都不同，后面会单独说。 </p><p> 还需要说明“5 mV 误差”从哪里来。它不是 ADC 分辨率，而是 ADC 与基准（约 1.0 mV）、静置残余（约 1.5 mV）、温度补偿残差（约 1.0 mV）与迟滞（约 2.5 mV）的合成；Demo 最后一组输出用 RSS（平方和开方）与最坏和两种口径给出 NMC 与 LFP 的差别。RSS 得到的 0.65% 与 3.24% 看起来“还能接受”，但最坏和 1.20% 与 6.00% 才是规格背书时应看的数，因为迟滞方向、温度档位与静置不足在实际现场可能同时出现。 </p><h2 id="迟滞、温度与老化-三条被低估的路径依赖" tabindex="-1">迟滞、温度与老化：三条被低估的路径依赖 <a class="header-anchor" href="#迟滞、温度与老化-三条被低估的路径依赖" aria-label="Permalink to &quot;迟滞、温度与老化：三条被低估的路径依赖&quot;">​</a></h2><p> 迟滞（Hysteresis）指同一 SOC 下充电路径与放电路径的 OCV 不完全重合。机理包括极化记忆、相变路径与熵热效应；对 LFP 这类两相材料尤其显著，典型可达 20–30 mV，而平台区 20%–80% 的总压差只有约 80 mV，迟滞就占了四分之一。后果是：同一颗电芯、同一温度、同样静置，充电后与放电后的 OCV 读数可能对应相差 20% 的查表 SOC。只用一条平均曲线或只按“最近一次电流方向”粗糙选表，都会在充放电切换附近制造跳变。 </p><p> 温度对 OCV 的影响分两部分：一是电极平衡电位随温度漂移（NMC 典型约 −0.3 至 −0.5 mV/℃，随 SOC 变化），二是低温下极化与扩散变慢，静置很久电压也回不到真正的 OCV。前者意味着同一张 25 ℃ 表在 −10 ℃ 与 45 ℃ 会产生约 10–15 mV 的系统偏置，在 NMC 上是 2%–3% SOC，在 LFP 平台上就是 10% 以上；后者意味着“电压不动了”不等于“到 OCV 了”，淡季低温夜间的重锚最容易把残余极化当成真值。 </p><p> 老化则改变正负极容量配比与内阻：OCV 曲线在两端平移或压缩，内阻可能翻倍，而固件里的化学 ID 表不会自动知道。电压法本身没有自学习能力，表失配会永久写进 SOC；库仑计不怕表失配，却会累积电流误差；IT 类混合算法用两次 OCV 锚点之间的电荷变化学习 Q<sub>max</sub>，能在一定程度上修容量，但前提是锚点本身有效、迟滞与温度已被合理处理。三条路径依赖合在一起，就是“换化学体系必须重新标定与重新验证”的根本原因。 </p><h2 id="失效反例-把-lfp-平台区当-nmc-来重锚" tabindex="-1">失效反例：把 LFP 平台区当 NMC 来重锚 <a class="header-anchor" href="#失效反例-把-lfp-平台区当-nmc-来重锚" aria-label="Permalink to &quot;失效反例：把 LFP 平台区当 NMC 来重锚&quot;">​</a></h2><p><strong>现象：</strong>某 1S 5000 mAh LFP 备电设备，调度把“静置满 2 h 就查表校 SOC”的逻辑从 NMC 机型直接沿用。现场反馈 SOC 在 40%–55% 之间来回跳，单次最大跳变约 14 个百分点，但库仑计原始积分只漂了不到 2%。<strong>根因：</strong>LFP 在 45% SOC 附近局部斜率仅约 1 mV/%，而充放路径迟滞约 20 mV、温度残差约 6 mV、静置残余约 3 mV，合计最坏电压偏差约 29 mV；按 <code>δSOC = δV/S</code> 就是 29% 的潜在偏差，实测一次跳 14% 只是“运气不坏”。固件却仍用 NMC 时代“差 5% 以上直接全权重写 SOC”的规则。 </p><pre><code>LFP 平台 45% SOC：S ≈ 1.0 mV/%
迟滞 20 mV + 温度残差 6 mV + 静置残余 3 mV = 29 mV
潜在 SOC 偏差 = 29 / 1.0 = 29%
现象回放：3.312 V 查表 = 48%，充电后 3.333 V 查表 = 52%
          放电后 3.318 V 查表 = 43%，同一 SOC 跨 9 个百分点
若误用一次全权重重锚：显示从 52% 被拉到 43%，再被库仑计慢慢拉回</code></pre><p><strong>验证：</strong>把同一组原始日志分别按“NMC 重锚规则”和“LFP 分级权重”离线回放：前者单次最大跳变 14%，后者把平台区权重压到 0.05 以下并只允许小步修正，最大跳变降到 2% 以内；同时查 25 ℃ 表与 0 ℃ 表的静置点，发现未做温度插值时系统偏差约 8 mV。<strong>对策：</strong>①平台区禁用 OCV 反解与 Q<sub>max</sub> 学习，改用库仑积分或 IT 类混合算法主导；②必须用 OCV 时按温度分档、充放分表并限幅单次修正（例如不超过 2% SOC）；③把“静置判据”与残余极化预测一起写进状态机；④换体系时重新做 0/25/45 ℃ 表征，而非只改容量参数；⑤在验收里加入“平台区最坏迟滞 + 温度残差”的合成误差测试，而不是只看常温精度的平均值。 </p><h2 id="钠离子电池-更陡的曲线-不等于可以照搬" tabindex="-1">钠离子电池：更陡的曲线，不等于可以照搬 <a class="header-anchor" href="#钠离子电池-更陡的曲线-不等于可以照搬" aria-label="Permalink to &quot;钠离子电池：更陡的曲线，不等于可以照搬&quot;">​</a></h2><p> 钠离子电池的商业化路径常被概括为“低成本、低温好、资源不受锂约束”，但从电量计角度看，它最值得注意的特征是 OCV 曲线：多数全电池体系呈斜坡型，没有 LFP 那样宽而平的两相平台，因此中段电压对 SOC 的可分辨性通常比 LFP 好，构造算例里 5 mV 对应 0.33% SOC。不过，“更陡”只解决了电压灵敏度，不解决另外三件事：电压窗口更低（常为 1.5–4.0 V，因体系而异），意味着同样的毫伏误差在相对意义上的占比不同，ADC 量程与分压设计要重算；温度系数、迟滞与老化机理和锂电不同，没有现成化学 ID 可借用；钠离子体系之间差异很大（层状氧化物、聚阴离子、普鲁士蓝等），不同正极的曲线形状完全不同，不能把某一颗电芯的表当作“钠离子通用表”。 </p><p> 工程上更现实的做法是把钠离子当“新化学体系”而不是“更便宜的 LFP”：重新做 0/25/45 ℃ 的 OCV 与内阻表征，确认迟滞与弛豫时间常数，重跑本页 Demo 的斜率账，再决定 OCV 锚点权重与库仑计/IT 的配比。若产品原本是 LFP 方案，切到钠离子后电压平台位置整体下移，充放电截止电压、保护阈值、充电器与电量计表都要一起改；只改 SOC 表会留下保护边界与满充判定的隐患。 </p><h2 id="适配矩阵-不同体系该让谁当主角" tabindex="-1">适配矩阵：不同体系该让谁当主角 <a class="header-anchor" href="#适配矩阵-不同体系该让谁当主角" aria-label="Permalink to &quot;适配矩阵：不同体系该让谁当主角&quot;">​</a></h2><div class="table-wrap"><table class="data"><caption>表 2 · 四类体系的电量计适配矩阵（条件：1S–4S、常温至 −10 ℃、动态负载为主；来源等级 D 的工程归纳）</caption><thead><tr><th>体系</th><th>推荐主算法</th><th>OCV 的角色</th><th>关键标定 / 验证</th><th>不建议的做法</th></tr></thead><tbody><tr><td>LCO</td><td>库仑计为主，静置 OCV 锚定；高精度可上 IT</td><td>静置时作绝对锚点，斜坡区可用</td><td>0/25/45 ℃ 表；老化后容量与内阻复测；高压截止保护</td><td>带载查表；用单点校准修整条老化曲线</td></tr><tr><td>NMC</td><td>库仑计 + 静置 OCV 锚点；IT 可选</td><td>中段即可靠锚点，是混合算法的主要绝对参考</td><td>迟滞方向、低温弛豫、化学 ID 匹配、Q<sub>max</sub> 学习</td><td>低温静置只用 dV/dt 不看残余极化；平台外推</td></tr><tr><td>LFP</td><td>库仑计/IT 主导；CEDV 可做末端判据</td><td>只在两端（约 &lt;10%、&gt;90%）与满充/放空事件可靠；中段禁用</td><td>平台区斜率与迟滞实测；两端加密表；低温与老化验证</td><td>平台区全权重重锚；用单张 25 ℃ 表跨温区；平台区学 Q<sub>max</sub></td></tr><tr><td>钠离子</td><td>库仑计 + OCV 锚点；是否上 IT 取决于体系与项目成熟度</td><td>斜坡区可作锚点，但必须使用对应体系与温度的表</td><td>按新体系重做全温区表征；低电压窗口适配；循环与存储老化</td><td>借用锂电化学 ID 或 LFP 表；假设“曲线陡所以不用标定”</td></tr></tbody></table></div><p> 选型时还有一个常被忽略的维度：温度与负载的组合，而不是单看化学体系。例如 NMC 在 25 ℃ 是“最好做”的体系，但在 −10 ℃、2C 脉冲下内阻可升到常温的 2–3 倍，瞬间压降足以让保护提前动作；LFP 在 25 ℃ 平台区已经难做，低温只会更糟。下一节把这两个变量写成一张可执行的清单，建议在立项评审时逐条过。 </p><ol class="steps"><li><b>先量曲线，再谈算法。</b>取 ≥3 颗电芯在 0/25/45 ℃ 做小倍率充放与静置表征，记录充、放两支与迟滞；不要用规格书上的“典型放电曲线”代替实测表。</li><li><b>算局部斜率而不是全段平均。</b>在 10/30/50/70/90% SOC 各算 <code>S = ΔV/ΔSOC</code>，用最平一段做误差预算；LFP 需加密到 0.5%–1% 步长。</li><li><b>把迟滞与温度残差计入总误差。</b>按“迟滞 + 温漂 + 静置残余 + ADC/基准”最坏和与 RSS 两种口径写入规格；RSS 只用于典型值说明。</li><li><b>按体系设定 OCV 权限。</b>NMC/LCO 可在静置与常温下正常锚定；LFP 平台区只允许弱修正并禁止学习；钠离子先按新体系验证后再放开权重。</li><li><b>用动态工况回放验证。</b>至少覆盖 25 ℃/0 ℃/−10 ℃ 与 0.2C/1C/2C 脉冲，检查 SOC 最大误差、静置锚点偏差与非预期保护；不要只做恒流放电精度。</li><li><b>换料视为重新设计。</b>电芯批次、正负极配方、电解液或供应商变化时，重新评估 OCV 表、迟滞与内阻；变更记录里写清“表版本”与“验证结论”。</li></ol><div class="callout warn"><div class="callout-title">最常见的三个误判</div><ul><li><strong>“NMC 能做准，LFP 也应该能做准。”</strong>同一套算法在平台区被斜率放大 5 倍以上，必须换权重与策略，而不是调滤波参数。</li><li><strong>“静置两小时就够了。”</strong>2 h 是 25 ℃ 的经验值；低温下扩散时间常数可放大数倍，判据应结合温度与残余极化预测。</li><li><strong>“钠离子曲线更陡，所以更简单。”</strong>斜率只解决可分辨性；新体系的温度、老化、迟滞与表数据都要重新建立。</li></ul></div><p> 到这里可以把本页压缩成一句话：<strong>电量计不是“读电压、查表、显示”三步，而是把化学体系的热力学曲线与误差预算一起设计。</strong>如果项目只需要常温、慢变、低成本的电量显示，LCO/NMC 上的 OCV 加库仑计已经够用；只要涉及 LFP、中段精度、低温或动态负载，就必须把库仑积分、迟滞处理、温度补偿与限幅状态机组合起来。下一层具体算法见 <a href="/gauge/02-algorithms/ocv-soc.html">OCV 查表与电压相关法</a>、<a href="/gauge/02-algorithms/coulomb-counting.html">库仑计数法</a> 与 <a href="/gauge/02-algorithms/impedance-track.html">Impedance Track 阻抗追踪</a>；动态温度验证见 <a href="/gauge/06-validation/dynamic-load-temperature-validation.html">动态负载与温度循环验证</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 OCV 锚点、迟滞量级、内阻与误差算例均为用于比较曲线形状的构造数据（D 级），不代表任何具体电芯、批次或供应商的实测结果；实际产品的 OCV-SOC 表、温度系数、迟滞与内阻必须以电芯厂 characterization 数据与自有样机测试为准。以下来源用于支撑机理与工程方法，不用于背书本页的构造数值；截至 2026-12 的公开资料，具体参数以各原厂最新文档与电芯规格书为准。 </p><ol><li>Padhi, A. K., Nanjundaswamy, K. S., Goodenough, J. B., “Phospho-olivines as Positive-Electrode Materials for Rechargeable Lithium Batteries,” <em>Journal of the Electrochemical Society</em>, 144(4), 1188–1194, 1997. DOI: 10.1149/1.1837571（LFP 两相平台机理）。（来源等级 C）</li><li>Yabuuchi, N., Kubota, K., Dahbi, M., Komaba, S., “Research Development on Sodium-Ion Batteries,” <em>Chemical Reviews</em>, 114(23), 11636–11682, 2014. DOI: 10.1021/cr500192f（钠离子正负极体系与电压特性综述）。（来源等级 C）</li><li>Tarascon, J.-M., Armand, M., “Issues and challenges facing rechargeable lithium batteries,” <em>Nature</em>, 414, 359–367, 2001. DOI: 10.1038/35104644（锂电化学体系与材料概览）。（来源等级 C）</li><li>Linden, D., Reddy, T. B. (eds.), <em>Linden’s Handbook of Batteries</em>, 4th ed., McGraw-Hill, 2011（LCO、NMC、LFP 等体系的电压与温度特性）。（来源等级 C）</li><li>Plett, G. L., “Extended Kalman filtering for battery management systems of LiPB-based HEV battery packs: Part 2. Modeling and identification,” <em>Journal of Power Sources</em>, 134(2), 262–276, 2004（迟滞建模与 SOC 估计）。（来源等级 C）</li><li>Texas Instruments, <em>Support of Multiple Li-Ion Chemistries with Impedance Track Gas Gauges</em>, SLUA372（多化学体系与平台区适配、化学 ID 流程）。（来源等级 B）</li><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq2750x Family</em>, SLUA450（OCV 锚点、Q<sub>max</sub> 学习与阻抗追踪机理）。（来源等级 B）</li><li>本库 <a href="/gauge/01-foundation/ocv-and-impedance.html">OCV-SOC 曲线与内阻特性</a>、<a href="/gauge/01-foundation/battery-electrochemistry.html">电池电化学基础</a> 与 <a href="/gauge/02-algorithms/impedance-track.html">Impedance Track 阻抗追踪</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,40)])])}const u=e(d,[["render",s]]);export{c as __pageData,u as default};
