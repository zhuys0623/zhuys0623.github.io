import{_ as l,o as i,c as n,a6 as e}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"金属密度、Dummy Fill 与 CMP：可制造性签核的平坦化账","description":"讲清 CMP 的凹陷与侵蚀、金属密度窗口、宽金属开槽与 dummy fill 的设计规则边界，解释浮空 fill 的耦合代价，并给出可运行的 Python 密度检查与填充脚本，附厚金属凹陷导致采样通路失准的失效反例。","frontmatter":{"title":"金属密度、Dummy Fill 与 CMP：可制造性签核的平坦化账","description":"讲清 CMP 的凹陷与侵蚀、金属密度窗口、宽金属开槽与 dummy fill 的设计规则边界，解释浮空 fill 的耦合代价，并给出可运行的 Python 密度检查与填充脚本，附厚金属凹陷导致采样通路失准的失效反例。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/02-tapeout/09-dfm-cmp-density.md","filePath":"gaugegas/02-tapeout/09-dfm-cmp-density.md","lastUpdated":1798321525000}'),a={name:"gaugegas/02-tapeout/09-dfm-cmp-density.md"};function o(d,t,r,f,s,m){return i(),n("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">GaugeGas · 02 流片与制造 · 金属密度、Dummy Fill 与 CMP</div><h1>金属密度、Dummy Fill 与 CMP：可制造性签核的平坦化账</h1><p class="doc-lead"> 版图上的大片空白与孤立宽金属，在 CMP 之后会变成凹陷（dishing）、侵蚀（erosion）与厚度不均，进而改变电阻、电容与器件匹配。对依赖电阻比、电流采样与基准稳定度的电量计，平坦化不是后端杂务，而是精度与良率的一部分。本页讲清密度窗口、dummy fill、宽金属开槽与 CMP 的取舍，给出可运行的密度检查与填充脚本。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-TO-09</span><span class="chip">维度：流片与制造 · DFM / CMP / 金属密度</span><span class="chip">适用：版图 / 物理验证 / 工艺整合</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 先进节点谈 DFM 会想到多重曝光与光刻热点；到 0.18 µm BCD，平坦化与金属密度似乎成了“跑一下 deck 就能过”的例行公事。但电量计有三类对厚度敏感的元件：金属或多晶硅比例电阻与采样电阻、MIM 电容，以及把电流与温度转成电压的模拟前端。CMP（Chemical Mechanical Planarization）把晶圆磨平，却非处处同样平：宽金属处磨出凹陷，密集图形处整片磨低，层厚、方阻与介质厚度随位置变化。 </p><p> 本页与<a href="/gaugegas/01-chip-design/09-layout.html">版图与物理实现</a>、<a href="/gaugegas/07-toolchain/05-layout-lab.html">Layout Lab</a>、<a href="/gaugegas/02-tapeout/02-tapeout-signoff.html">Tapeout 签核与交付</a>、<a href="/gaugegas/02-tapeout/03-wafer-wat.html">晶圆制造与 WAT/PCM</a>配合阅读；前一篇<a href="/gaugegas/02-tapeout/08-photomask-opc.html">掩模、OPC 与光罩验收</a>讲“图形怎么印准”，本页讲“表面怎么磨平”。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 金属密度规则不是“填充率越高越好”，而是在规定窗口里落在 30%~70%，并控制梯度与宽金属：低密度处加 dummy fill，高密度宽金属开槽降密度。Dummy fill 会把寄生电容与耦合噪声带到相邻节点，模拟高阻与匹配区要明确 keepout、接固定电位或改用小图形。构造算例中，加 fill 后 196 个窗口的最低密度从 13.5% 升到 32.7%，开槽又削去 0.227 mm²；但 fill 给 0.5 mm 重叠走线带来约 1.12 pF 的耦合电容。 </p></div><h2 id="为什么电量计也要关心平坦化" tabindex="-1">为什么电量计也要关心平坦化 <a class="header-anchor" href="#为什么电量计也要关心平坦化" aria-label="Permalink to &quot;为什么电量计也要关心平坦化&quot;">​</a></h2><p> CMP 的目标是让每层介质/金属在磨完后“足够平”，使下一层光刻仍处在焦深范围内、互连与通孔的电阻可控。问题在于材料去除率与图形密度相关：宽金属块上磨垫下陷，金属被磨出<strong>凹陷（dishing）</strong>；密集细线段或高密度区域整体被磨低，形成<strong>侵蚀（erosion）</strong>；介质层也会因下方图形疏密不均而出现厚度差。结果之一是方阻漂移：宽走线与窄走线在同一层里磨后厚度不同，标称相同的电阻可能差几个百分点。 </p><p> 对电量计来说，这会落在三个地方。第一是<strong>电流采样通路</strong>：若采用片内金属或多晶硅采样电阻，厚度每变化 3%，增益就偏 3%，而且随位置与批次变化；第二是<strong>MIM 电容</strong>：上下极板厚度与介质厚度偏差会改变容值，影响滤波、采样保持与补偿；第三是<strong>匹配</strong>：差分的两臂若跨越高密度/低密度区域，CMP 后厚度不同，失调与温漂都会变差。因此，密度规则不是良率组的 KPI，而是模拟设计必须提前安排的版图约束。 </p><p> 此外，CMP 的“记忆”会累加到后续层：下层图形密度不均会改变上层介质的平坦度，再影响通孔与上层金属的光刻焦深。0.18 µm BCD 往往有多层金属（薄互连、厚金属/功率金属、MIM 与顶层），任何一层不满足密度/厚度要求，都可能在 WAT 参数或后段良率上显现。版图只跑通 DRC/LVS 并不代表可制造性签核完成。 </p><h2 id="金属密度窗口-foundry-规则到底在检查什么" tabindex="-1">金属密度窗口：foundry 规则到底在检查什么 <a class="header-anchor" href="#金属密度窗口-foundry-规则到底在检查什么" aria-label="Permalink to &quot;金属密度窗口：foundry 规则到底在检查什么&quot;">​</a></h2><p> 典型的 metal density 规则包含几个层次：每层金属的<strong>全局密度</strong>上下限；滑动窗口内的<strong>局部密度</strong>上下限（窗口常见 100 µm × 100 µm、500 µm × 500 µm 或 1 mm × 1 mm，具体由 foundry 定义）；相邻窗口之间的<strong>密度梯度</strong>限制；<strong>宽金属开槽</strong>（slotting）或宽度上限；<strong>通孔/接触孔密度</strong>与阵列是否均匀；以及 dummy fill 与有效图形之间的间距、填充图形的尺寸/占空比、是否允许浮空或必须接固定电位。规则书里的“30%~70%”只是量级，实际应按 PDK/DFM deck 的现行版本执行。 </p><p> 这些规则背后的物理不同：全局密度影响 CMP 整片速率与研磨液消耗；局部密度决定局部侵蚀与凹陷；梯度影响刻蚀负载与线宽偏差；开槽把过宽金属“挖小洞”，既降低局部去除率，也释放机械应力；dummy fill 则把空区填到目标密度。对模拟区，fill 的间距与电位决定它是不是一根“噪声天线”；规则允许的 fill 不等于对模拟节点无害，需在 DFM deck 与电路评审间取舍。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 密度与平坦化检查项（示例；阈值以所在 foundry 的 DFM/CMP 规则版本为准）</caption><thead><tr><th>检查项</th><th>要回答的问题</th><th>常见做法</th><th>证据 / 常见坑</th></tr></thead><tbody><tr><td>全局密度</td><td>每层总金属占比是否在上下限内</td><td>低密度加 fill，高密度开槽或改布线</td><td>按层密度报告；只看全片会掩盖局部</td></tr><tr><td>局部窗口密度</td><td>滑动窗口内密度是否超出范围</td><td>按 deck 指定窗口、步长和层组合检查</td><td>窗口边界不同会得到不同结论；需按现行 deck</td></tr><tr><td>密度梯度</td><td>相邻窗口密度差是否过大</td><td>铺设过渡 fill、调整走线疏密</td><td>梯度规则常被忽略；与 CMP 不均匀相关</td></tr><tr><td>宽金属开槽</td><td>过宽金属是否允许连续整块</td><td>插入 slot；确认电流、电阻与应力影响</td><td>开槽会提高电阻，需与电路设计共同确认</td></tr><tr><td>Dummy fill</td><td>填充图形尺寸/间距/占空比是否合规</td><td>小方块阵列或条带；模拟区设 keepout</td><td>fill 与有源/走线的间距、接地方式</td></tr><tr><td>Fill 的电位</td><td>浮空还是接固定电位</td><td>高阻/低噪声节点旁接地去耦或避开</td><td>浮空 fill 会耦合噪声；接错地会形成环路</td></tr><tr><td>通孔/接触孔密度</td><td>孔阵列是否均匀、密度是否达标</td><td>冗余通孔、均匀铺孔</td><td>只查金属不查孔会留下空洞与电阻风险</td></tr></tbody></table></div><h2 id="dummy-fill-的代价-寄生电容、噪声与匹配" tabindex="-1">Dummy fill 的代价：寄生电容、噪声与匹配 <a class="header-anchor" href="#dummy-fill-的代价-寄生电容、噪声与匹配" aria-label="Permalink to &quot;Dummy fill 的代价：寄生电容、噪声与匹配&quot;">​</a></h2><p> Dummy fill 是“无功能金属”，但它不是电学空气。浮空 fill 会通过介质与相邻走线形成电容，也会把一条走线上的噪声耦合到另一条；对于几十 kΩ 到 MΩ 的高阻节点、采样保持电容或带隙补偿节点，几皮法的附加电容就足以改变建立时间与噪声带宽。更隐蔽的是<strong>失配</strong>：匹配对一侧铺了 fill、另一侧因 keepout 没铺，或两侧 fill 的图形尺寸/接地方式不同，就会形成系统寄生差；即使版图对称、器件尺寸一致，CMP 与 fill 仍能把匹配破坏掉。 </p><p> Dummy fill 的平面近似估算很直接：C ≈ ε0·εr·A/d，其中 A 是 fill 与受害者走线的有效重叠面积，d 是层间介质厚度。若 εr=4.2、d=0.5 µm、重叠 0.5 mm × 0.10 mm、覆盖率 30%，C 约 1.12 pF；接 100 kΩ 高阻节点时 RC 约 0.11 µs，接 1 MΩ 约 1.12 µs。对数字信号可能无关痛痒，对模拟采样与比较器却可能改变时序与噪声；更准确的值应通过 PEX 获取。 </p><p> 工程上的折中办法有：在模拟关键节点周围设 fill keepout；用接交流地的 fill 替代浮空 fill；减小 fill 图形尺寸、控制占空比；在匹配对两侧强制相同 fill 规则；局部豁免则需 foundry 批准与数据支撑。把 fill 当成“后端自动加的东西”而不重跑后仿，是常见的隐形坑。 </p><div class="table-wrap"><table class="data"><caption>表 2 · Dummy fill 对模拟节点的代价与应对（量级需经 PEX 与后仿确认）</caption><thead><tr><th>代价</th><th>机理</th><th>对电量计的影响</th><th>应对</th></tr></thead><tbody><tr><td>附加电容</td><td>fill 与走线/节点之间的平行板与边缘电容</td><td>采样建立变慢、带宽下降、基准节点负载变化</td><td>关键节点 keepout；小尺寸 fill；加 fill 后重跑 PEX</td></tr><tr><td>耦合噪声</td><td>浮空 fill 把开关/数字噪声带到高阻节点</td><td>ADC 读数抖动、比较器误触发、休眠漏电测量受扰</td><td>接固定电位、远离噪声源、分层屏蔽</td></tr><tr><td>匹配不对称</td><td>两侧 fill 占空比、图形尺寸或距离不同</td><td>差分失调、温漂、增益误差</td><td>对称 fill、同一规则、匹配层独立评审</td></tr></tbody></table></div><h2 id="可运行-demo-密度窗口检查、dummy-fill-与开槽" tabindex="-1">可运行 Demo：密度窗口检查、Dummy Fill 与开槽 <a class="header-anchor" href="#可运行-demo-密度窗口检查、dummy-fill-与开槽" aria-label="Permalink to &quot;可运行 Demo：密度窗口检查、Dummy Fill 与开槽&quot;">​</a></h2><p> 下面这段 Python 只做几何账：在 3.0 mm × 3.0 mm 区域上划 20 × 20 个 0.15 mm 的 tile，按区域给定初始金属密度，用 7 × 7 tile（约 1.05 mm）的窗口检查 30%~70% 规则。初始有 65 个窗口低于 30%、20 个高于 70%；先对可填充区域补到 38%，再对宽金属开槽到 64%，最后按平行板近似估算 fill 对相邻走线的耦合电容。区域边界、阈值与尺寸都是构造示例，不替代 foundry 的 density/CMP signoff deck。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;金属密度窗口检查 + Dummy Fill + 宽金属开槽（构造算例）。
20×20 个 0.15 mm tile 组成 3.0×3.0 mm 区域；7×7 tile 窗口 ≈ 1.05 mm。
规则（构造）：窗口金属密度 30%~70%；低于 30% 加 dummy fill，高于 70% 开槽。
只做几何账，不替代 foundry 的 density/CMP signoff deck。&quot;&quot;&quot;
import math
N = 20
TILE = 0.15          # mm
WIN, STRIDE = 7, 1   # tile
LOW, HIGH = 0.30, 0.70
FILL_TO = 0.38       # 可填充 tile 的目标密度
SLOT_FROM, SLOT_TO = 0.72, 0.64
# 各区域：[行起, 行止, 列起, 列止, 初始密度]
REGIONS = [
    (&quot;IO 环带&quot;,      0, 20, 0, 2, 0.60),
    (&quot;IO 环带&quot;,      0, 20, 18, 20, 0.60),
    (&quot;IO 环带&quot;,      0, 2, 2, 18, 0.60),
    (&quot;IO 环带&quot;,      18, 20, 2, 18, 0.60),
    (&quot;数字核&quot;,       5, 12, 4, 11, 0.42),
    (&quot;功率阵列&quot;,     2, 11, 11, 18, 0.80),
    (&quot;模拟匹配区&quot;,   14, 17, 4, 7, 0.07),
    (&quot;OTP 宏&quot;,       13, 17, 9, 12, 0.30),
]
def build():
    d = [[0.12] * N for _ in range(N)]
    for _, r0, r1, c0, c1, val in REGIONS:
        for i in range(r0, r1):
            for j in range(c0, c1):
                d[i][j] = val
    return d
def windows(d):
    vals = []
    for i in range(0, N - WIN + 1, STRIDE):
        for j in range(0, N - WIN + 1, STRIDE):
            vals.append(sum(d[i + a][j + b] for a in range(WIN) for b in range(WIN)) / (WIN * WIN))
    return vals
def summary(tag, d):
    v = windows(d)
    low = sum(1 for x in v if x &lt; LOW)
    hi = sum(1 for x in v if x &gt; HIGH)
    print(f&quot;  {tag:&lt;18}窗口数 {len(v):&gt;3}  最小 {min(v)*100:5.1f}%  均值 {sum(v)/len(v)*100:5.1f}%  &quot;
          f&quot;最大 {max(v)*100:5.1f}%  低于30% {low:&gt;3} 个  高于70% {hi:&gt;3} 个&quot;)
print(&quot;== 表 1 · 金属密度窗口检查（3.0×3.0 mm，窗口 1.05×1.05 mm）==&quot;)
base = build()
print(&quot;[1] 初始版图（未加 fill、未开槽）&quot;)
summary(&quot;初始&quot;, base)
# 加 dummy fill：除模拟匹配区、功率阵列外，低于 0.38 的 tile 补到 0.38
filled = [row[:] for row in base]
fill_area, fill_tiles, keep_tiles = 0.0, 0, 0
for i in range(N):
    for j in range(N):
        in_analog = REGIONS[6][1] &lt;= i &lt; REGIONS[6][2] and REGIONS[6][3] &lt;= j &lt; REGIONS[6][4]
        in_power = REGIONS[5][1] &lt;= i &lt; REGIONS[5][2] and REGIONS[5][3] &lt;= j &lt; REGIONS[5][4]
        if in_analog:
            keep_tiles += 1
            continue
        if in_power:
            continue
        if filled[i][j] &lt; FILL_TO:
            add = FILL_TO - filled[i][j]
            fill_area += add * TILE * TILE
            fill_tiles += 1
            filled[i][j] = FILL_TO
print(f&quot;[2] 加 dummy fill：{fill_tiles} 个 tile，填充后新增金属 {fill_area:.3f} mm²；&quot;
      f&quot;模拟匹配区 {keep_tiles} 个 tile 保持无 fill。&quot;)
summary(&quot;加 fill 后&quot;, filled)
# 宽金属开槽：&gt;0.72 的 tile 视为宽金属，开槽后降到 0.64
slotted = [row[:] for row in filled]
slot_area, slot_tiles = 0.0, 0
for i in range(N):
    for j in range(N):
        if slotted[i][j] &gt; SLOT_FROM:
            slot_area += (slotted[i][j] - SLOT_TO) * TILE * TILE
            slot_tiles += 1
            slotted[i][j] = SLOT_TO
print(f&quot;[3] 宽金属开槽：{slot_tiles} 个 tile 超过 72%，开槽削减金属 {slot_area:.3f} mm²。&quot;)
summary(&quot;开槽后&quot;, slotted)
print(&quot;== 表 2 · 分区密度与填充/开槽量（最终版图） ==&quot;)
print(f&quot;{&#39;区域&#39;:&lt;12}{&#39;tile数&#39;:&gt;8}{&#39;初始均值&#39;:&gt;10}{&#39;最终均值&#39;:&gt;10}{&#39;说明&#39;:&gt;16}&quot;)
agg = {}
for name, r0, r1, c0, c1, val in REGIONS:
    cells = agg.setdefault(name, set())
    for i in range(r0, r1):
        for j in range(c0, c1):
            cells.add((i, j))
for name, cells in agg.items():
    b = [base[i][j] for i, j in cells]
    f = [slotted[i][j] for i, j in cells]
    if name == &quot;模拟匹配区&quot;:
        note = &quot;保留无 fill&quot;
    elif name == &quot;功率阵列&quot;:
        note = &quot;开槽降密度&quot;
    elif sum(f) / len(f) &gt; sum(b) / len(b) + 0.001:
        note = &quot;补 fill 至 38%&quot;
    else:
        note = &quot;无需 fill&quot;
    print(f&quot;{name:&lt;12}{len(cells):&gt;8}{sum(b)/len(b)*100:&gt;9.1f}%{sum(f)/len(f)*100:&gt;9.1f}%{note:&gt;16}&quot;)
# dummy fill 对相邻走线的耦合电容估算：平行板近似
EPS0, ER = 8.854e-12, 4.2
L, W = 0.5e-3, 0.1e-3          # 走线与 fill 重叠的长、宽，m
D = 0.5e-6                     # 层间介质厚度，m
cover = 0.30                   # fill 覆盖率
A = L * W * cover
C = EPS0 * ER * A / D
print(&quot;== 表 3 · dummy fill 的耦合代价估算（平行板近似） ==&quot;)
print(f&quot;重叠面积 L×W×覆盖率 = {L*1e3:.1f} mm × {W*1e3:.2f} mm × {cover:.0%} = {A*1e6:.2f} mm²&quot;)
print(f&quot;εr={ER}、间距 d={D*1e6:.1f} µm =&gt; C ≈ {C*1e12:.2f} pF；&quot;)
print(f&quot;接 100 kΩ 高阻节点 RC ≈ {C*1e5*1e6:.2f} µs；接 1 MΩ 节点 RC ≈ {C*1e6*1e6:.2f} µs。&quot;)
print(&quot;说明：fill 若浮空，会与相邻信号容性耦合；对高阻、低噪声节点应改用接固定电位的 fill 或加 keepout。&quot;)</code></pre><p> 保存为 <code>density_fill.py</code> 后执行 <code>python density_fill.py</code>。本机输出如下： </p><pre><code>== 表 1 · 金属密度窗口检查（3.0×3.0 mm，窗口 1.05×1.05 mm）==
[1] 初始版图（未加 fill、未开槽）
  初始                窗口数 196  最小  13.5%  均值  40.0%  最大  80.0%  低于30%  65 个  高于70%  20 个
[2] 加 dummy fill：135 个 tile，填充后新增金属 0.741 mm²；模拟匹配区 9 个 tile 保持无 fill。
  加 fill 后          窗口数 196  最小  32.7%  均值  49.7%  最大  80.0%  低于30%   0 个  高于70%  23 个
[3] 宽金属开槽：63 个 tile 超过 72%，开槽削减金属 0.227 mm²。
  开槽后               窗口数 196  最小  32.7%  均值  46.3%  最大  64.0%  低于30%   0 个  高于70%   0 个
== 表 2 · 分区密度与填充/开槽量（最终版图） ==
区域             tile数      初始均值      最终均值              说明
IO 环带            144     60.0%     60.0%         无需 fill
数字核               49     42.0%     42.0%         无需 fill
功率阵列              63     80.0%     64.0%           开槽降密度
模拟匹配区              9      7.0%      7.0%        保留无 fill
OTP 宏             12     30.0%     38.0%    补 fill 至 38%
== 表 3 · dummy fill 的耦合代价估算（平行板近似） ==
重叠面积 L×W×覆盖率 = 0.5 mm × 0.10 mm × 30% = 0.02 mm²
εr=4.2、间距 d=0.5 µm =&gt; C ≈ 1.12 pF；
接 100 kΩ 高阻节点 RC ≈ 0.11 µs；接 1 MΩ 节点 RC ≈ 1.12 µs。
说明：fill 若浮空，会与相邻信号容性耦合；对高阻、低噪声节点应改用接固定电位的 fill 或加 keepout。</code></pre><p> 先看表 1：初始版图有 65 个窗口低于 30%、20 个高于 70%，最低 13.5%，最高 80.0%。加 fill 后（把除模拟匹配区、功率阵列以外的低密度 tile 补到 38%），低于 30% 的窗口清零，最低 32.7%，但高于 70% 的窗口反而增到 23 个——fill 只解决“太稀”，把“太密”留给开槽。对 63 个超过 72% 的功率阵列 tile 开槽到 64% 后，高于 70% 的窗口清零，最大值 64.0%，均值从 49.7% 回落到 46.3%；代价是削减 0.227 mm² 金属，功率管的导通电阻与电流能力须重新评估。 </p><p> 表 2 显示各区域的账：数字核 42% 不动；OTP 从 30% 补到 38%；功率阵列 80% 开槽到 64%；模拟匹配区 9 个 tile 保持 7% 无 fill，包含它的窗口要靠周边 fill 才能过线——实际规则可能要求模拟区也放接固定电位的 fill，或对该区域豁免。表 3 给出 fill 的代价：约 1.12 pF，接 1 MΩ 节点 RC 约 1.12 µs，必须进后仿。脚本只是几何账，签核仍需 foundry 的 deck 与 PEX。 </p><h2 id="失效反例-功率金属凹陷-电流采样增益整体偏高" tabindex="-1">失效反例：功率金属凹陷，电流采样增益整体偏高 <a class="header-anchor" href="#失效反例-功率金属凹陷-电流采样增益整体偏高" aria-label="Permalink to &quot;失效反例：功率金属凹陷，电流采样增益整体偏高&quot;">​</a></h2><p><strong>现象：</strong>某电量计在 FT 三温测试中，电流通道增益在高温下整体偏正约 2.5%~3%，常温与低温正常；CP 模拟参数正常，失效集中在靠近大片功率金属的一组 die。起初怀疑基准温漂与运放，换片复测却发现偏差与晶圆位置相关。<strong>根因：</strong>该版为降低功率管导通电阻，把顶层厚金属做成大面积连续整块，没有按 DFM 规则开槽，也漏跑局部密度检查；CMP 后宽金属中央凹陷，金属厚度减薄，采样电阻方阻偏高。电流通道按标称比例换算，增益在高温下又受电阻温度系数与应力影响而偏正；设计后仿却用了标称厚度与理想匹配，没覆盖 CMP 厚度分布。<strong>验证：</strong>WAT 厚度量测与 SEM 切片确认宽金属区比密集区薄约 3%，同片不同位置的四线电阻与密度分布对应；重启 DFM 检查可见局部密度超过 70%，既未开槽也未加 fill。<strong>对策：</strong>宽金属按规则开槽，将局部密度压回范围；关键采样电阻移到密度均匀区并加对称 fill；对关键电流通道做厚度/方阻 corner 后仿；把 density/CMP 检查列为 Tapeout 必跑项，WAT 增加方阻与厚度监控。数值为构造，但“没开槽→CMP 凹陷→采样电阻偏大→增益偏移”的链条很典型。 </p><div class="callout warn"><div class="callout-title">四个常见误区</div><ul><li><strong>“密度规则跑过了就没事。”</strong>deck 通过只说明当时规则满足；fill 是否接固定电位、匹配是否对称、关键节点电容是否重跑后仿，仍需设计确认。</li><li><strong>“fill 是浮空的，没电学影响。”</strong>浮空 fill 会耦合电容与噪声；高阻节点、采样保持与基准补偿对几皮法都很敏感。</li><li><strong>“宽金属越整块越好。”</strong>越宽越容易凹陷；开槽会增阻，必须和导通电阻、电流密度、应力一起折中。</li><li><strong>“WAT 正常就代表 CMP 均匀。”</strong>CMP 偏差可能落在工艺窗口或后期层，需结合厚度/方阻监控与位置分布看。</li></ul></div><h2 id="dfm-与-cmp-签核清单" tabindex="-1">DFM 与 CMP 签核清单 <a class="header-anchor" href="#dfm-与-cmp-签核清单" aria-label="Permalink to &quot;DFM 与 CMP 签核清单&quot;">​</a></h2><ol class="steps"><li><b>按现行 deck 跑全层密度。</b>确认全局、局部窗口、梯度、宽金属与通孔密度的规则版本、窗口大小和步长，保留报告。</li><li><b>先减密再填充。</b>宽金属优先开槽或改布线，再对空区加 fill；不要用 fill 去“稀释”过密区。</li><li><b>为模拟关键节点定规则。</b>列出高阻节点、基准、采样保持、匹配对与采样电阻，明确 fill keepout、接地方式与对称要求。</li><li><b>fill 后重跑 PEX 与后仿。</b>核对关键节点电容、RC、匹配差、噪声与温漂；必要时用接固定电位的 fill。</li><li><b>检查开槽的电学影响。</b>开槽会提高方块电阻与局部电流密度；用 IR/EM 与导通电阻预算确认不引入新瓶颈。</li><li><b>把 WAT 与厚度数据回标。</b>用方阻、厚度与 PCM 数据校准密度窗口和 CMP 模型，把位置偏差纳入下一版。</li><li><b>写进 Tapeout 证据包。</b>密度报告、fill 方案、开槽评估、PEX 结果与模拟评审结论一起归档。</li></ol><div class="callout tip"><div class="callout-title">给模拟与版图工程师的一句话</div><p> 平坦化不会只影响“能不能磨平”，它会改电阻、电容与匹配。把金属密度当成电路参数来布置：该开槽的开槽、该避开的 fill 避开、加完 fill 重跑后仿；比等到 WAT 发现方阻偏移再改版便宜得多。 </p></div><p> 密度与 fill 的版图基础见<a href="/gaugegas/01-chip-design/09-layout.html">版图与物理实现</a>；布局与电源地的 Lab 练习见<a href="/gaugegas/07-toolchain/05-layout-lab.html">Layout Lab</a>；签名前完整检查见<a href="/gaugegas/02-tapeout/02-tapeout-signoff.html">Tapeout 签核与交付</a>；晶圆到货与 WAT 数据见<a href="/gaugegas/02-tapeout/03-wafer-wat.html">晶圆制造与 WAT/PCM</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 3.0 mm × 3.0 mm 版图、tile/窗口尺寸、各区域密度、30%~70% 规则、填充目标 38%、开槽阈值 72%/64%、1.12 pF 电容与失效案例均为构造算例（D 级），仅用于演示密度账与平坦化取舍，不代表任何 foundry 的 CMP 规则、设计套件或产品数据。金属密度窗口、梯度、fill 尺寸/间距/电位要求与 CMP 模型须以所在 foundry 的现行 DFM deck、PDK 与项目 NDA 文档为准；0.18 µm BCD 各金属层的实际厚度、CMP 工艺与规则差异很大。公开来源如下。 </p><ol><li>Doering, R. &amp; Nishi, Y. (eds.), <em>Handbook of Semiconductor Manufacturing Technology</em>, 2nd ed., CRC Press, 2007（CMP、互连与工艺集成参考）。（来源等级 C）</li><li>Steigerwald, J. M., Murarka, S. P. &amp; Gutmann, R. J., <em>Chemical Mechanical Planarization of Microelectronic Materials</em>, Wiley, 1997（CMP 机理、dishing/erosion 与材料去除）。（来源等级 C）</li><li>May, G. S. &amp; Spanos, C. J., <em>Fundamentals of Semiconductor Manufacturing and Process Control</em>, Wiley-IEEE, 2006（工艺控制、均匀性与良率）。（来源等级 C）</li><li>Plummer, J. D., Deal, M. D. &amp; Griffin, P. B., <em>Silicon VLSI Technology: Fundamentals, Practice and Modeling</em>, Prentice Hall, 2000（互连、平坦化与制造基础）。（来源等级 C）</li><li>SEMI 与 IEEE IRDS 中关于互连、平坦化与工艺控制的公开资料（具体文件、编号与版本以现行目录为准）。（来源等级 A/B）</li><li>本库<a href="/gaugegas/01-chip-design/09-layout.html">版图与物理实现</a>、<a href="/gaugegas/07-toolchain/05-layout-lab.html">Layout Lab</a>、<a href="/gaugegas/02-tapeout/02-tapeout-signoff.html">Tapeout 签核与交付</a>、<a href="/gaugegas/02-tapeout/03-wafer-wat.html">晶圆制造与 WAT/PCM</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,34)])])}const g=l(a,[["render",o]]);export{p as __pageData,g as default};
