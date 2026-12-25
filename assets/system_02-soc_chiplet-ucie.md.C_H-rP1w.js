import{_ as e,o as d,c as i,a6 as a}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"Chiplet 与 Die-to-Die 互连：UCIe、封装与系统预算","description":"从 Die-to-Die 物理层、协议层与封装互连出发，用可复算的带宽、功耗、海堤密度与晶圆良率算例，说明 Chiplet 的系统收益、隐性成本与预算边界。","frontmatter":{"title":"Chiplet 与 Die-to-Die 互连：UCIe、封装与系统预算","description":"从 Die-to-Die 物理层、协议层与封装互连出发，用可复算的带宽、功耗、海堤密度与晶圆良率算例，说明 Chiplet 的系统收益、隐性成本与预算边界。","outline":[2,3]},"headers":[],"relativePath":"system/02-soc/chiplet-ucie.md","filePath":"system/02-soc/chiplet-ucie.md","lastUpdated":1798114082000}'),n={name:"system/02-soc/chiplet-ucie.md"};function s(r,t,o,l,p,m){return d(),i("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">系统 · 02 SoC 与系统架构 · Chiplet 与 Die-to-Die 互连</div><h1>Chiplet 与 Die-to-Die 互连：UCIe、封装与系统预算</h1><p class="doc-lead"> 把一颗 600 mm² 的大芯片拆成四颗 150 mm² 的 chiplet，晶圆良率会从 64% 升到 89%，但省下来的钱要拿去支付先进封装、已知好 die 测试、更多电源轨与更复杂的系统验证。很多立项材料只算“良率收益”与“互连带宽”，却漏掉协议开销、延迟、功耗与海堤密度。本页沿 UCIe 的物理层—适配层—协议层结构，把一颗 64 通道 Die-to-Die 链路的带宽、功耗、封装距离与晶圆成本放进同一张账本，并给出哪些数字必须由实测或供应商数据确认。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-SOC-CHIPLET</span><span class="chip">维度：02 SoC 与系统架构 / Chiplet、Die-to-Die 与先进封装</span><span class="chip">对象：SoC 架构师、封装与系统预算负责人、互连选型评审</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>Chiplet 卖的是“良率 + 复用 + 带宽密度”，不是“免费的性能”</strong>：拆分后每颗 die 更小、良率更高，但新增了 Die-to-Die PHY、先进封装、KGD 测试、电源完整性与跨 die 时序/协议验证；省下的晶圆成本必须覆盖这些增量。</li><li><strong>UCIe 是一套分层互连规范，不是“插上就通”的电缆</strong>：物理层负责电气与时钟，适配层负责 flit/重传/链路管理，协议层承载 PCIe、CXL 或用户自定义流；带宽、延迟与可用协议能力要按层核对。</li><li><strong>系统预算的起点是“可用带宽”而不是“原始速率”</strong>：64 通道 × 32 GT/s 的原始单向带宽是 256 GB/s，扣掉协议开销、重传、读写转向与空闲后，能用于业务的有效带宽往往只有七到九成；延迟与缓存一致性还会改变软件行为。</li></ul></div><h2 id="工程现场-拆成四颗-die-账本为什么反而更复杂" tabindex="-1">工程现场：拆成四颗 die，账本为什么反而更复杂 <a class="header-anchor" href="#工程现场-拆成四颗-die-账本为什么反而更复杂" aria-label="Permalink to &quot;工程现场：拆成四颗 die，账本为什么反而更复杂&quot;">​</a></h2><p>一颗面向数据中心的 600 mm² 单片 SoC，在 300 mm 晶圆、缺陷密度 0.08/cm²、负二项模型系数 3.0 的假设下，单 die 良率约 64%，每片晶圆能出约 58 颗好 die。架构团队提出拆成四颗 150 mm² 的 chiplet：每颗良率约 89%，每片晶圆可出 370 颗好 die，折合 92 套四颗组合，晶圆成本口径下降约 37%。这个结果很诱人，于是项目把“Chiplet 化”写进了立项收益。</p><p>但第一版系统预算评审时，三张新账单冒了出来。第一张是互连：四颗 die 之间需要高带宽、低延迟的 Die-to-Die 链路，按 64 通道、32 GT/s 估算，单向原始带宽 256 GB/s，可 PHY 功耗、封装走线损耗、海堤（beachfront）面积与凸点间距都要落到具体封装上；标准有机基板与硅中介层的成本、可达距离和布线密度完全不是一个量级。第二张是测试：四颗 die 要先做已知好 die（Known Good Die，KGD）测试再合封，测试覆盖率、老化筛选与封装后互连测试都要加钱；一颗坏 die 在合封后报废，损失的不只是它自己，还有同封的好 die 与昂贵的中介层。第三张是系统：跨 die 访问的延迟、缓存一致性、内存池化、电源域与时序边界，都会改变软件性能与验证范围。</p><p>更麻烦的是，供应商给的那句“256 GB/s”是原始链路速率，不是业务可用带宽；软件团队按 256 GB/s 做内存带宽预算，结果实测流式读写只能到约 200 GB/s，随机 64 B 访问的延迟又多出几十纳秒。项目这才意识到：Chiplet 的收益与成本必须在同一张系统账本里同时出现，而且每个数字都要写清口径、假设与验证方式。本文就按这张账本来展开。</p><h2 id="概念边界-chiplet、die-to-die-与-ucie-各指什么" tabindex="-1">概念边界：Chiplet、Die-to-Die 与 UCIe 各指什么 <a class="header-anchor" href="#概念边界-chiplet、die-to-die-与-ucie-各指什么" aria-label="Permalink to &quot;概念边界：Chiplet、Die-to-Die 与 UCIe 各指什么&quot;">​</a></h2><p><strong>Chiplet</strong> 指把原本单颗大芯片的功能拆成多颗较小的裸 die，再通过封装内的互连集成为一个逻辑系统。拆分的驱动力通常有三个：良率与成本（面积越小，良率越高）、IP 复用与异构集成（不同工艺/不同供应商的die 组合，如计算 die + IO die + HBM）、以及海堤带宽密度（把高带宽接口做得更靠近计算单元）。代价是额外的 Die-to-Die 接口面积、功耗、封装复杂度与测试成本。</p><p><strong>Die-to-Die（D2D）互连</strong> 是 chiplet 之间的通信链路，通常包含物理层（PHY）、适配层（adapter/link layer）与协议层。不同规范的分层命名略有差异，但职责相近：PHY 负责发送/接收、时钟、均衡与链路训练；适配层负责成帧、flit、重传、链路状态与错误上报；协议层决定上层看到的是 PCIe、CXL、流式接口还是自定义协议。<strong>UCIe（Universal Chiplet Interconnect Express）</strong> 是由 UCIe Consortium 发布的开放 Die-to-Die 互连规范，公开资料描述其目标是用统一的物理层、适配层与协议层，把不同来源的 chiplet 连接到同一封装内，并支持 PCIe、CXL 等上层协议以及用户自定义协议。UCIe 不是唯一的 D2D 方案，业界还有 BoW（Bunch of Wires）等开放方案与各家专有方案；选型时要比较的是“协议生态、封装形态、可达距离、带宽密度、延迟、功耗、DFx 与供应链”，而不是只看峰值速率。</p><p>需要区分两个容易混的概念。第一，<strong>“Chiplet 间互连”与“封装内互连”不是一回事</strong>：前者是 die 到 die 的电路与协议，后者还包括基板/中介层/桥接的布线、凸点、电源与地回流；PHY 做得好，封装走线差，链路一样跑不到目标速率。第二，<strong>“UCIe 兼容”与“互操作”不是一回事</strong>：规范定义了一组可选档位（速率、位宽、封装形态、协议、管理特性），两家都“兼容 UCIe”不代表同一速率、同一封装、同一重传配置下能直接互通；互操作要按具体 profile 做插拔测试与一致性测试。</p><div class="table-wrap"><table class="data"><caption>表 1 · D2D 互连的分层职责与选型核对项（条件：以 UCIe 及同类分层 D2D 规范为参照；具体层名、可选档位与一致性测试以规范最新版本为准）</caption><thead><tr><th>层次</th><th>主要职责</th><th>系统预算要看什么</th><th>常见误区</th></tr></thead><tbody><tr><td>物理层（PHY）</td><td>发送/接收、时钟转发或嵌入、均衡、链路训练、眼图与误码</td><td>速率档位、位宽、封装可达距离、凸点间距、每 bit 功耗、面积与海堤密度</td><td>只看峰值 GT/s，不看封装损耗、串扰与训练后的实际误码</td></tr><tr><td>适配层/链路层</td><td>成帧、flit、重传、流控、链路状态、错误上报与降级</td><td>有效载荷占比、重传概率与代价、flit 大小、延迟、错误恢复时间</td><td>把原始带宽当有效载荷带宽；忽略重传对尾延迟的影响</td></tr><tr><td>协议层</td><td>承载 PCIe/CXL/流式/自定义协议，处理事务与一致性语义</td><td>协议效率、事务大小、地址映射、一致性与内存语义、QoS</td><td>把 D2D 当成“免费的内存总线”；把 I/O 语义当缓存一致语义</td></tr><tr><td>封装与供电</td><td>基板/中介层/桥接、凸点、过孔、电源/地回流、散热</td><td>可达距离、布线层数、阻抗与串扰、IR/去耦、热阻与散热路径</td><td>用 PHY 的功耗与面积做系统预算，漏掉封装与供电增量</td></tr><tr><td>测试与可靠性</td><td>KGD 测试、已知好封装、互连测试、冗余与修复</td><td>测试覆盖率、老化筛选、坏 die 报废成本、链路误码与长期可靠性</td><td>假设“单 die 好 = 合封后好”；不做互连测试与冗余通路</td></tr></tbody></table></div><h2 id="链路预算-带宽、海堤密度、延迟与功耗" tabindex="-1">链路预算：带宽、海堤密度、延迟与功耗 <a class="header-anchor" href="#链路预算-带宽、海堤密度、延迟与功耗" aria-label="Permalink to &quot;链路预算：带宽、海堤密度、延迟与功耗&quot;">​</a></h2><p>先做最基础的带宽账。对单端单比特每 UI 传输的并行链路，单向原始带宽为：<strong>B_raw = N_lane × R × 1 bit</strong>，其中 N_lane 为通道数，R 为每通道速率（GT/s）。64 通道、32 GT/s 得到 2048 Gb/s = 256 GB/s 单向；如果收发都算，双向合计翻倍。注意这里的“GB/s”按十进制 10⁹ 字节计，与 GiB/s 不同；对外报价和软件预算要统一口径。</p><p>第二本是海堤带宽密度。海堤是 die 边缘可放 PHY 的长度，模块宽度约等于通道数乘以凸点间距（单排、理想化估算）。64 通道在 100 µm 间距下占 6.4 mm 海堤，单向 256 GB/s 对应 40 GB/s/mm；在 55 µm 间距下占 3.52 mm，对应 72.7 GB/s/mm；在 25 µm 间距下只占 1.6 mm，对应 160 GB/s/mm。这个数决定了“同样长的 die 边缘能拉出多少带宽”，也解释了先进封装为什么愿意为更细的凸点间距付出成本。真实海堤还要扣掉电源/地凸点、测试点与布线逃逸通道，表 2 的数字只是上限示意。</p><p>第三本是延迟。64 B 缓存行在 64 通道、32 GT/s 下需要 8 个 beat，序列化时间仅 0.25 ns；但系统看到的延迟还包括 PHY 收发、适配层成帧与重传、协议事务、封装飞行时间与两端时钟域 crossing。公开资料中 D2D 的整链路延迟通常在几十纳秒量级，具体取决于协议与配置；如果应用把它当成“片内互连”，几十纳秒会显著改变缓存未命中与远程内存访问的成本。本文算例不把延迟写成固定值，而是给出“必须由 PHY 供应商与实测确认”的清单。</p><p>第四本是功耗。D2D PHY 的功耗用每比特能量（pJ/bit）衡量；先进封装与短距离链路通常比标准有机基板低，速率越高、封装越差，pJ/bit 越高。本文取教学假设：先进封装 0.35 pJ/bit、标准封装 0.80 pJ/bit，64 通道、32 GT/s 时双向功耗分别约 1.43 W 与 3.28 W。这个数看起来不大，但要注意它只是 PHY 功耗：还没有算适配层/协议层逻辑、时钟、端接、封装损耗与供电转换效率；如果 8 组这样的链路同时工作，PHY 功耗就会到十几瓦级，必须进入系统功耗预算，不能只算“芯片核功耗”。</p><div class="table-wrap"><table class="data"><caption>表 2 · 64 通道 D2D 链路的带宽与封装密度算例（条件：每通道每 UI 传 1 bit；模块宽度按单排 64 通道理想估算，未扣电源/地凸点、测试点与逃逸布线；pJ/bit 为教学假设）</caption><thead><tr><th>封装/间距假设</th><th>模块宽度（mm）</th><th>32 GT/s 单向带宽</th><th>海堤带宽密度（GB/s/mm）</th><th>双向 PHY 功耗假设</th><th>适用判断</th></tr></thead><tbody><tr><td>标准有机基板，100 µm 间距</td><td>6.40</td><td>256 GB/s</td><td>40.0</td><td>0.80 pJ/bit → 约 3.28 W</td><td>距离可达 25 mm 量级，成本低，适合中低带宽与 IO 扩展</td></tr><tr><td>先进封装，55 µm 间距</td><td>3.52</td><td>256 GB/s</td><td>72.7</td><td>0.35 pJ/bit → 约 1.43 W</td><td>中等距离与较高密度，介于有机基板与硅中介层之间</td></tr><tr><td>先进封装，25 µm 间距</td><td>1.60</td><td>256 GB/s</td><td>160.0</td><td>0.35 pJ/bit → 约 1.43 W</td><td>短距离（2 mm 量级）、高密度，适合计算 die 与 IO/存储 die 紧邻</td></tr><tr><td>16 通道、32 GT/s</td><td>1.60（100 µm）</td><td>64 GB/s</td><td>10.0（按 16 通道宽）</td><td>约 0.36 W（先进封装）</td><td>低带宽控制/管理链路；64 B 缓存行需 32 beat、序列化 1.0 ns</td></tr></tbody></table></div><h2 id="可复算实例-64-通道链路的带宽、功耗与晶圆成本" tabindex="-1">可复算实例：64 通道链路的带宽、功耗与晶圆成本 <a class="header-anchor" href="#可复算实例-64-通道链路的带宽、功耗与晶圆成本" aria-label="Permalink to &quot;可复算实例：64 通道链路的带宽、功耗与晶圆成本&quot;">​</a></h2><p>下面的脚本把三笔账放在一起：链路带宽与序列化时间、PHY 功耗、以及 600 mm² 单片 vs 4×150 mm² chiplet 的晶圆良率与相对成本。运行环境为 Python 3（标准库），执行 <code>python chiplet_budget.py</code>。所有良率参数（D0=0.08/cm²、α=3.0、300 mm 晶圆）、凸点间距与 pJ/bit 都是教学假设，不是任何厂商的工艺数据；真实项目应代入代工厂的良率模型、封装报价与 PHY 供应商数据。</p><pre><code># chiplet_budget.py -- 64 通道 Die-to-Die 链路的带宽、功耗与晶圆良率算例
from math import pi, sqrt

# 一、链路带宽：64 lane，三种速率。每 lane 每 UI 传 1 bit，不额外乘 2。
LANES = 64
for rate in (16, 24, 32):
    gbps = LANES * rate
    print(f&quot;rate {rate:&gt;2} GT/s, {LANES} lanes: {gbps:&gt;5} Gb/s = {gbps/8:&gt;6.1f} GB/s（单向）&quot;
          f&quot; = {gbps/4:&gt;6.1f} GB/s（双向合计）&quot;)

# 二、封装密度：按 64 lane 单排估算，间距为假设值
print(&quot;\\n海堤带宽密度（按 64 lane 单排估算，仅为几何示意）&quot;)
for pitch_um, label in ((100, &quot;标准封装 100 um（假设）&quot;), (55, &quot;先进封装 55 um（假设）&quot;),
                        (25, &quot;先进封装 25 um（假设）&quot;)):
    width_mm = LANES * pitch_um / 1000
    bw_gbs = LANES * 32 / 8
    print(f&quot;  {label}: 宽 {width_mm:&gt;5.2f} mm -&gt; {bw_gbs/width_mm:&gt;6.1f} GB/s/mm（单向）&quot;)

# 三、传输时间：64 B cache line 跨 64 lane 与 16 lane
print(&quot;\\n64 B cache line 的序列化时间（不含协议与飞行时间）&quot;)
for rate in (16, 32):
    for lanes in (64, 16):
        beats = (64 * 8) / lanes
        t_ns = beats / (rate * 1e9) * 1e9
        print(f&quot;  {rate} GT/s, {lanes:&gt;2} lane: {beats:.0f} beat -&gt; {t_ns:.2f} ns&quot;)

# 四、链路功耗：pJ/bit 为教学假设，先进封装取 0.35、标准封装取 0.80
print(&quot;\\n链路功耗（假设：先进封装 0.35 pJ/bit，标准封装 0.80 pJ/bit；双向都算）&quot;)
for label, pj in ((&quot;先进封装&quot;, 0.35), (&quot;标准封装&quot;, 0.80)):
    for rate in (16, 32):
        one_dir_w = LANES * rate * 1e9 * pj * 1e-12
        print(f&quot;  {label} {rate} GT/s: 单向 {one_dir_w:.2f} W，双向 {2*one_dir_w:.2f} W&quot;)

# 五、良率与每片好品数：负二项模型 Y=(1+A*D0/alpha)^(-alpha)
print(&quot;\\n晶圆良率与相对成本（300 mm 晶圆，D0=0.08/cm2，alpha=3.0，面积单位 mm2）&quot;)
D0_cm2, alpha, wafer_d = 0.08, 3.0, 300.0
R = wafer_d / 2


def die_per_wafer(area_mm2):
    return pi * R * R / area_mm2 - pi * wafer_d / sqrt(2 * area_mm2)


def die_yield(area_mm2):
    return (1 + area_mm2 * D0_cm2 / 100 / alpha) ** (-alpha)


for label, area, count in ((&quot;单片 600 mm2&quot;, 600.0, 1), (&quot;4 颗 150 mm2 chiplet&quot;, 150.0, 4)):
    dpw = die_per_wafer(area)
    y = die_yield(area)
    good = dpw * y
    sets = good / count
    print(f&quot;  {label}: 每片裸die {dpw:5.1f} 颗, 良率 {y*100:4.1f}%, 好die {good:5.1f} 颗, &quot;
          f&quot;折合 {sets:5.1f} 套整机, 晶圆成本/套(归一化) = {1/sets:.4f}&quot;)

# 六、芯片面积扫描与盈亏平衡
print(&quot;\\n单颗 die 面积 -&gt; 良率（同一 D0=0.08/cm2、alpha=3）&quot;)
for area in (50, 100, 150, 200, 300, 450, 600, 800):
    print(f&quot;  {area:&gt;3} mm2: {die_yield(area)*100:5.1f}%&quot;)
mono_sets = die_per_wafer(600) * die_yield(600)
chip_sets = die_per_wafer(150) * die_yield(150) / 4
print(f&quot;\\n晶圆成本口径：单片 {1/mono_sets:.4f} vs chiplet {1/chip_sets:.4f}（归一化/套）&quot;)
print(f&quot;  chiplet 节省的晶圆成本 = {1/mono_sets - 1/chip_sets:.4f}；&quot;
      f&quot;只有先进封装+KGD 测试的增量低于此值才划算&quot;)</code></pre><p>运行脚本，实际输出如下（Python 3.12，节选关键行）：</p><pre><code>rate 16 GT/s, 64 lanes:  1024 Gb/s =  128.0 GB/s（单向） =  256.0 GB/s（双向合计）
rate 24 GT/s, 64 lanes:  1536 Gb/s =  192.0 GB/s（单向） =  384.0 GB/s（双向合计）
rate 32 GT/s, 64 lanes:  2048 Gb/s =  256.0 GB/s（单向） =  512.0 GB/s（双向合计）

海堤带宽密度（按 64 lane 单排估算，仅为几何示意）
  标准封装 100 um（假设）: 宽  6.40 mm -&gt;   40.0 GB/s/mm（单向）
  先进封装 55 um（假设）: 宽  3.52 mm -&gt;   72.7 GB/s/mm（单向）
  先进封装 25 um（假设）: 宽  1.60 mm -&gt;  160.0 GB/s/mm（单向）

64 B cache line 的序列化时间（不含协议与飞行时间）
  16 GT/s, 64 lane: 8 beat -&gt; 0.50 ns
  16 GT/s, 16 lane: 32 beat -&gt; 2.00 ns
  32 GT/s, 64 lane: 8 beat -&gt; 0.25 ns
  32 GT/s, 16 lane: 32 beat -&gt; 1.00 ns

链路功耗（假设：先进封装 0.35 pJ/bit，标准封装 0.80 pJ/bit；双向都算）
  先进封装 16 GT/s: 单向 0.36 W，双向 0.72 W
  先进封装 32 GT/s: 单向 0.72 W，双向 1.43 W
  标准封装 16 GT/s: 单向 0.82 W，双向 1.64 W
  标准封装 32 GT/s: 单向 1.64 W，双向 3.28 W

晶圆良率与相对成本（300 mm 晶圆，D0=0.08/cm2，alpha=3.0，面积单位 mm2）
  单片 600 mm2: 每片裸die  90.6 颗, 良率 64.1%, 好die  58.0 颗, 折合  58.0 套整机, 晶圆成本/套(归一化) = 0.0172
  4 颗 150 mm2 chiplet: 每片裸die 416.8 颗, 良率 88.9%, 好die 370.6 颗, 折合  92.6 套整机, 晶圆成本/套(归一化) = 0.0108

单颗 die 面积 -&gt; 良率（同一 D0=0.08/cm2、alpha=3）
   50 mm2:  96.1%
  100 mm2:  92.4%
  150 mm2:  88.9%
  200 mm2:  85.6%
  300 mm2:  79.4%
  450 mm2:  71.2%
  600 mm2:  64.1%
  800 mm2:  56.0%

晶圆成本口径：单片 0.0172 vs chiplet 0.0108（归一化/套）
  chiplet 节省的晶圆成本 = 0.0064；只有先进封装+KGD 测试的增量低于此值才划算</code></pre><p>怎么用这组数字做判断？第一，良率收益的绝对量取决于缺陷密度与 die 面积：在 D0=0.08/cm² 的假设下，600 mm² 拆成 4×150 mm²，晶圆成本口径从 0.0172 降到 0.0108（约 37%）；但如果 D0 降到 0.03/cm²，单片良率会显著提高，拆分收益收窄，而先进封装与 KGD 成本不变，盈亏平衡点就会移动。第二，“良率收益”不是净利润：0.0064 的归一化晶圆成本差额要拿去覆盖先进封装溢价、KGD 测试、合封良率损失、互连测试与供电/散热增量；如果封装增量高于这个数，Chiplet 在成本上就不划算。第三，带宽与海堤密度是另一个维度的收益：在 25 µm 间距下，64 通道只占 1.6 mm 海堤，就能做到 256 GB/s 单向，这对需要把 HBM 或 IO die 紧邻计算 die 的系统非常关键；但代价是先进封装与更严格的 SI/PI 设计。</p><p>还要注意模型本身的边界。上面的良率公式是负二项模型，α 越大，缺陷越聚集，良率越高；真实代工厂会按工艺、层数、冗余与修复给出自己的良率模型。die-per-wafer 只按面积与周长做几何近似，没有扣划片道、边缘排除与测试结构。正常项目应该用代工厂的良率计算器与封装厂的报价单替换这些假设，并且把“合封良率”单独建模：四颗 die 中任意一颗坏，整套报废的期望损失要计入，而不是只算单片晶圆成本。</p><h2 id="封装与系统-标准封装、先进封装与互连距离" tabindex="-1">封装与系统：标准封装、先进封装与互连距离 <a class="header-anchor" href="#封装与系统-标准封装、先进封装与互连距离" aria-label="Permalink to &quot;封装与系统：标准封装、先进封装与互连距离&quot;">​</a></h2><p>Chiplet 的系统收益，很大程度上由封装形态决定。下表把常见形态放在同一张条件表里；表中的数值是行业公开资料常见量级，不同代工厂、不同版本与不同设计差异很大，选型时必须用供应商的设计规则与报价核对，不能把表里的数字当规范条款。</p><div class="table-wrap"><table class="data"><caption>表 3 · 常见封装形态与 D2D 适用性对比（条件：数值为公开资料常见量级，非特定代工厂规则；成本为相对定性判断，实际以报价与良率模型为准）</caption><thead><tr><th>封装形态</th><th>典型凸点/互连间距</th><th>D2D 可达距离</th><th>相对成本</th><th>带宽密度</th><th>适用场景与限制</th></tr></thead><tbody><tr><td>标准有机基板</td><td>约 100 µm 量级</td><td>可达 25 mm 量级</td><td>低</td><td>低到中</td><td>IO/控制器拆分、成本敏感；高带宽时海堤与功耗压力大</td></tr><tr><td>2.5D 硅中介层</td><td>约 25~55 µm 量级</td><td>mm 级</td><td>高</td><td>高</td><td>计算 die + HBM/IO die 紧邻；中介层面积、良率与成本是主要约束</td></tr><tr><td>硅桥/局部桥接</td><td>细间距局部互连</td><td>桥接范围内 mm 级</td><td>中到高</td><td>高（局部）</td><td>只在需要高带宽的相邻 die 间放桥；布线灵活，但设计规则与测试更复杂</td></tr><tr><td>扇出型/重布线层</td><td>较细的重布线间距</td><td>较短距离</td><td>中</td><td>中到高</td><td>移动/边缘设备，成本与厚度敏感；高带宽长距离能力有限</td></tr><tr><td>3D 堆叠（微凸点/混合键合）</td><td>更细间距、垂直互连</td><td>垂直方向极短</td><td>高</td><td>很高（垂直）</td><td>缓存/存储堆叠与高密度集成；散热、供电与测试是主要难点</td></tr></tbody></table></div><p>封装选型不只是“带宽够不够”，还要看四个系统约束。第一，<strong>海堤与凸点预算</strong>：die 边缘要放 D2D PHY、电源/地、测试点与信号 escape，64 通道模块的宽度与间距直接决定 die 的周长与面积；如果 die 太小，海堤可能比逻辑面积更早成为瓶颈。第二，<strong>电源完整性与地回流</strong>：D2D 链路的高速单端信号对返回路径敏感，封装内的地凸点、过孔与平面分割会直接影响眼图与串扰；先进封装虽然短，但供电网络更密、去耦空间更小。第三，<strong>热</strong>：PHY 与适配层功耗会抬高 die 的局部热流密度；3D 堆叠时下层 die 的散热路径被上层挡住，必须用热阻网络重新算结温（方法见 <a href="/system/06-performance-power/liquid-cooling-thermal.html">液冷与风冷系统热设计</a>）。第四，<strong>测试与可修复性</strong>：D2D 链路需要环回（loopback）、内建自测试（BIST）与冗余通道；如果某条 lane 失效，能否降级到可用通道、如何上报、是否支持现场修复，都要在系统预算里写清。</p><p>功耗预算也要把 D2D 放进去。以 64 通道、32 GT/s、先进封装 0.35 pJ/bit 为例，单向 PHY 0.72 W、双向 1.43 W；如果一颗 IO die 拉出 8 组这样的链路，PHY 合计约 11.4 W，再乘上供电转换效率与时钟/适配层开销，实际会增加十几瓦的封装内功耗与相应的散热负担。这个量级和一颗大核的功耗相比不算夸张，但它是“常开”的：只要链路在工作，它就一直吃电，而且集中在 die 边缘与封装走线附近，容易形成局部热点。用 <a href="/system/06-performance-power/power-budget.html">系统功耗预算</a> 的方法，把 D2D PHY 作为独立功耗项列入每个场景，而不是并进“IO 功耗”一个总数里。</p><h2 id="失效反例-把-256-gb-s-当-可用内存带宽" tabindex="-1">失效反例：把 256 GB/s 当“可用内存带宽” <a class="header-anchor" href="#失效反例-把-256-gb-s-当-可用内存带宽" aria-label="Permalink to &quot;失效反例：把 256 GB/s 当“可用内存带宽”&quot;">​</a></h2><p><strong>现象</strong>：架构评审时，团队用一张“64 通道 × 32 GT/s = 256 GB/s”的幻灯片，论证 chiplet 方案可以替代一部分本地内存带宽。软件团队按 256 GB/s 规划了内存带宽预算，并在性能模型里假设 D2D 延迟“和片内差不多”。流片前的 emulation 与封装后实测显示：流式读取的有效带宽约 205 GB/s，随机 64 B 读的延迟比本地内存高约 40 ns，某些缓存未命中敏感的工作负载性能下降超过预期。项目被迫回退部分流量到本地 HBM，并重新做内存池化策略。</p><p><strong>根因</strong>：第一，把原始 PHY 带宽当成了有效载荷带宽，没有扣协议开销、flit 对齐、重传、读写转向与链路空闲。第二，把 D2D 当成了“低延迟本地内存”：即使原始带宽足够，跨 die 访问的协议事务、适配层与封装飞行时间都会增加延迟；如果上层是缓存一致或内存语义，还要算一致性目录/监听的开销。第三，忽略访问粒度：64 B 随机访问时，每笔事务的固定延迟与协议开销占比远高于大块流式传输；用大块流的带宽数字去推随机负载，会系统性高估。第四，忽略封装与供电对持续带宽的影响：链路在高温或电源噪声下可能降速或重训，持续带宽低于实验室短时峰值。</p><p><strong>验证</strong>：不要用“理论带宽 × 0.8”拍脑袋，而要做三层验证。第一层是 PHY 层：用 PRBS/眼图与误码率测试确认在目标封装、目标温度与目标电源噪声下的有效速率与误码率；第二层是链路层：用环回与小包/大包混合流量测有效载荷带宽、重传率、读写转向开销与尾延迟；第三层是系统层：用真实工作负载（缓存未命中率、访存粒度、读写比例）在 emulation 或样机上测端到端性能，并和“全部本地内存”的基线对比。把“原始带宽、有效载荷带宽、业务可用带宽”三列分开写进预算表，任何一列都不能拿另一列替代。</p><p><strong>对策</strong>：第一，系统预算里给 D2D 定义“可用带宽”口径：原始带宽 × 协议效率 × 读写效率 × 温度/电压降额，其中每个系数都要有实测或供应商数据支撑；本文算例只演示原始带宽与 PHY 功耗，不提供未经实测的效率系数。第二，对延迟敏感的业务做分层：把热数据放在本地内存/缓存，把冷数据或带宽型业务放到跨 die 内存；用软件/固件策略显式管理，而不是假设硬件透明。第三，协议选择上分清语义：如果只需要流式/IO 语义，就不要为缓存一致性支付额外延迟与目录开销；如果需要 CXL 类内存语义，就要把一致性协议的处理延迟与目录容量纳入预算。第四，封装与链路设计上保留降级与诊断：链路训练失败、lane 失效、重传率升高时要有告警与降速策略，并在系统验证里覆盖“高温 + 电源波动 + 满带宽”的组合场景。</p><h2 id="系统预算的落点-从-die-到整机的验收项" tabindex="-1">系统预算的落点：从 die 到整机的验收项 <a class="header-anchor" href="#系统预算的落点-从-die-到整机的验收项" aria-label="Permalink to &quot;系统预算的落点：从 die 到整机的验收项&quot;">​</a></h2><p>Chiplet 项目的系统预算表通常长这样：左边是预算项，中间是假设与口径，右边是验证方式与负责人。表 4 给出一个可复用的骨架；它不替代具体项目的设计规范，但能防止“Gbps 报得很漂亮、系统账没人算”的情况。</p><div class="table-wrap"><table class="data"><caption>表 4 · Chiplet 系统预算骨架与验收证据（条件：适用于以 UCIe 或同类 D2D 互连集成的多 die 系统；数值目标须按项目规格与供应商数据填写）</caption><thead><tr><th>预算项</th><th>必须写清的口径/假设</th><th>验证方式</th><th>常见漏项</th></tr></thead><tbody><tr><td>D2D 原始带宽</td><td>通道数、速率档位、单向/双向、每 UI 比特数</td><td>PHY 眼图、误码率、环回吞吐测试</td><td>把双向合计当单向；把 GT/s 与 GB/s 混算</td></tr><tr><td>有效载荷带宽</td><td>flit 大小、协议开销、重传模型、读写比例</td><td>链路层小包/大包/混合流量</td><td>只测大块流；忽略读写转向</td></tr><tr><td>延迟</td><td>PHY + 适配层 + 协议 + 飞行时间；负载下的尾延迟</td><td>空载/满载延迟分布、p99、远程访问对比</td><td>只测空载；把平均延迟当尾延迟</td></tr><tr><td>PHY 与适配层功耗</td><td>pJ/bit、速率、通道数、占空比、供电效率</td><td>功耗测量、负载扫描、温度扫描</td><td>只算 PHY，不算协议/时钟/供电损耗</td></tr><tr><td>封装与 SI/PI</td><td>凸点间距、走线长度、层数、地回流、去耦</td><td>封装 SI/PI 仿真、样机眼图与电源噪声测量</td><td>把 PHY 仿真当封装后实测</td></tr><tr><td>KGD 与合封良率</td><td>测试覆盖率、老化筛选、合封良率、坏 die 报废成本</td><td>KGD 测试数据、合封良率统计、DPPM 跟踪</td><td>假设“单 die 好 = 合封后好”</td></tr><tr><td>可靠性与降级</td><td>lane 冗余、重训/降速策略、错误上报与恢复时间</td><td>故障注入（断 lane、误码、断电）、长期可靠性试验</td><td>只测通过/失败，不测降级与恢复</td></tr></tbody></table></div><p>把这张表讲清楚，比在立项材料里写“带宽提升 4 倍”更有说服力。真正需要拍板的是：这套拆分在目标封装、目标良率与目标工作负载下，能不能用可接受的功耗、延迟与测试成本换来足够的系统收益；以及当某个假设不成立（D0 更低、封装更贵、重传率更高、软件对延迟更敏感）时，方案是否还有退路。退路通常包括：保留部分本地内存、链路降速运行、把非关键业务放在跨 die 路径、以及用 UCIe 的兼容档位做降级设计。把这些写进预算，Chiplet 才是一个可管理的系统方案，而不是一张良率宣传页。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>确认拆分收益：用代工厂良率模型复算单片与多 die 的每套好品数，并把合封良率、KGD 测试与坏 die 报废计入，算出真实盈亏平衡点。</li><li>确认带宽口径：原始带宽、有效载荷带宽、业务可用带宽三列分开；通道数、速率、单向/双向、GB 与 GiB 全部写清。</li><li>确认海堤与凸点：D2D 模块宽度、电源/地/测试点占用、escape 布线是否在 die 周长与封装规则内；海堤是否先于逻辑面积成为瓶颈。</li><li>确认封装选型：可达距离、凸点间距、层数、成本与 SI/PI 是否匹配；是否用供应商设计规则核对了表中的量级假设。</li><li>确认延迟预算：PHY、适配层、协议、封装飞行时间与缓存一致性开销是否分别估算；空载与满载尾延迟是否都测过。</li><li>确认功耗预算：PHY、适配层、时钟与供电损耗是否单列；是否按工作负载占空比与温度扫描，而不是只算峰值。</li><li>确认协议与语义：PCIe、CXL 或自定义流的选择是否与软件需求匹配；是否避免了“用 IO 语义当缓存一致语义”。</li><li>确认测试与降级：KGD 覆盖率、环回/BIST、lane 冗余、链路重训与降速策略是否定义并做过故障注入。</li><li>确认供应链与版本：UCIe 规范版本、PHY/封装供应商的 profile 与互操作测试计划是否锁定；变更时如何回归。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜UCIe Consortium 发布的 UCIe 规范（1.0 及后续 1.1、2.0、3.0 等版本，截至 2026-12 以 UCIe 官网最新发布为准）</strong>：分层架构、物理层/适配层/协议层、速率与封装形态的可选档位；本文的 16/24/32 GT/s、64 通道与封装间距算例是按其公开档位做的教学建模，具体条款、可选档位与一致性要求以规范原文为准。</li><li><strong>A｜PCI-SIG 的 PCIe 与 CXL 规范（版本以 PCI-SIG 官方发布为准）</strong>：UCIe 协议层可承载的上层协议生态；本文不引用具体速率、编码或条款号，实际协议效率与一致性开销须按选定版本与实现评估。</li><li><strong>A｜JEDEC 的 HBM 系列标准（如 HBM3，具体文档号与版本以 JEDEC 官网为准）</strong>：高带宽内存的接口与堆叠参考；本文只把 HBM 作为“需要先进封装与紧邻互连”的典型对象，不引用其速率或带宽数字。</li><li><strong>B｜OCP ODSA 的 Bunch of Wires（BoW）与 Chiplet Design Exchange（CDX）公开资料（以 OCP 官方发布为准）</strong>：开放 D2D 互连与 chiplet 设计交换的行业实践，用于对照 UCIe 的封装/协议取舍；本文不比较具体版本优劣。</li><li><strong>C｜先进封装与互连的公开技术综述、代工厂公开工艺资料（具体来源以官方发布为准）</strong>：凸点间距、封装可达距离、硅中介层/硅桥/3D 堆叠的常见量级；表 2、表 3 的数值属于行业公开资料量级，不是特定工艺的设计规则。</li><li><strong>D｜本文算例与教学假设</strong>：晶圆良率（D0=0.08/cm²、α=3.0、300 mm）、pJ/bit（0.35/0.80）、凸点间距（100/55/25 µm）、海堤宽度与序列化时间均为构造算例，不代表任何真实产品、代工厂或供应商数据；工程结论以项目实测、供应商数据与规范原文为准。</li></ul><p>以上来源检索与核对截至 2026-12；UCIe、PCIe/CXL、JEDEC 与封装工艺均在持续演进，版本、档位与合规要求可能变化，实际选型、流片与认证请以官方最新文档及供应商确认的 profile 为准。</p>`,43)])])}const D=e(n,[["render",s]]);export{c as __pageData,D as default};
