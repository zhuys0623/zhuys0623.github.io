import{_ as a,o as e,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"工艺角、蒙特卡洛与良率签核：从 TT 通过到 Cpk 裕量","description":"把 PVT 仿真从“TT 角通过”推进到可量化的良率签核：区分工艺角与蒙特卡洛、建立误差预算与 Cpk 指标，用可运行 Python 演示未修调与修调后的 Cpk、良率和方差贡献，并给出修调优先级与签核清单。","frontmatter":{"title":"工艺角、蒙特卡洛与良率签核：从 TT 通过到 Cpk 裕量","description":"把 PVT 仿真从“TT 角通过”推进到可量化的良率签核：区分工艺角与蒙特卡洛、建立误差预算与 Cpk 指标，用可运行 Python 演示未修调与修调后的 Cpk、良率和方差贡献，并给出修调优先级与签核清单。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/01-chip-design/13-pvt-monte-carlo.md","filePath":"gaugegas/01-chip-design/13-pvt-monte-carlo.md","lastUpdated":1798321525000}'),i={name:"gaugegas/01-chip-design/13-pvt-monte-carlo.md"};function r(p,t,o,s,l,u){return e(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">GaugeGas · 01 芯片设计 · PVT 与良率签核</div><h1>工艺角、蒙特卡洛与良率签核：从 TT 通过到 Cpk 裕量</h1><p class="doc-lead"> “TT 角仿真通过”只说明标称条件下电路能工作，不能说明百万颗里有多少颗会越界。真实硅片同时受全球工艺偏移、局部失配、温度、电压、老化与封装应力影响；设计要回答的是分布尾部的良率，而不是一个点。本页区分工艺角与蒙特卡洛两类模型，用误差预算与 Cpk 把 PVT 结果变成可比较的签核语言，并给出可运行的良率算例与修调优先级判断。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-CD-13</span><span class="chip">维度：芯片设计 · PVT、失配与良率</span><span class="chip">对象：模拟 / 混合信号 / 验证 / 测试</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 模拟设计里最常见的签核错觉，是把“仿真跑过了”当成“能量产”。TT 角、25 ℃、标称电源下的波形再漂亮，也只是分布中心附近的一次采样。工艺厂的每批晶圆会有系统性偏移，同一片晶圆上的相邻器件又有随机失配；温度与电压会改变跨导、失调与基准；封装应力与老化还会让参数在生命周期内漂移。这些因素叠加后，分布的两侧尾部才是量产最容易出问题的地方。 </p><p> 本页与<a href="/gaugegas/01-chip-design/07-ams-verification.html">混合信号仿真与设计验证</a>、<a href="/gaugegas/01-chip-design/11-nvm-trim-calibration.html">OTP/NVM、Trim 与校准数据管理</a>、<a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a> 配套阅读：前者讲验证计划与模型层级，本篇讲如何用统计与角落模型判断“设计裕量够不够”；Trim 是改善分布的手段之一，而不是替代 PVT 分析的理由。文中数值均为教学构造（D 级），不对应任何真实工艺或产品。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 工艺角回答“极端组合下会不会坏”，蒙特卡洛回答“大多数颗粒落在哪里、尾部有多长”。签核至少要同时给出：全温全压的角落结论、失配与工艺波动的蒙特卡洛分布、Cpk 与尾部概率、以及方差贡献排序。只有“TT 通过”时不能签核；只有“MC 均值很好”时也不能签核，因为 Cpk 看的是<strong>均值到最近规格线的距离除以三倍标准差</strong>。 </p></div><h2 id="为什么-tt-通过不等于能量产" tabindex="-1">为什么 TT 通过不等于能量产 <a class="header-anchor" href="#为什么-tt-通过不等于能量产" aria-label="Permalink to &quot;为什么 TT 通过不等于能量产&quot;">​</a></h2><p> 把电量计的电流测量链拿出来看：失调、增益、基准、ADC 线性度与温漂共同决定读数误差。TT 仿真里这些项都是中心值，误差可能只有 0.1%；但每一批晶圆的阈值电压偏移、每一颗芯片的器件失配、每一次温度循环，都会把分布向两侧拉开。若规格是 ±1% 满量程，而总误差的标准差是 0.45%，则分布两侧早已越过规格：即使均值在 0，Cpk 也只有约 0.74，尾部会有千分之几到百分之几的颗粒越界。 </p><p> 更麻烦的是“中心也会移动”。修调只能把均值拉回，不能消除方差；如果温度漂移与增益误差的方差很大，即使修调后均值回到 0，Cpk 仍然不够。良率签核因此不是“把某个代表样品的误差调小”，而是同时管理<strong>均值偏移</strong>与<strong>分布宽度</strong>，并说清二者在各批次、各温度与各电压下如何变化。 </p><p> 所以签核要分三层做：TT 检查功能与中心，角落检查边界，蒙特卡洛与 Cpk 检查分布与尾部。三层都过，才谈得上“能量产”；缺少任何一层，都只是把风险从仿真推迟到硅后。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 电量计模拟链路的主要变异来源（来源等级 C/D；量级仅作示例，实际以工艺与设计为准）</caption><thead><tr><th>变异来源</th><th>时间尺度</th><th>影响示例</th><th>设计 / 验证对策</th></tr></thead><tbody><tr><td>全球工艺偏移</td><td>批次、晶圆</td><td>阈值、增益、基准的系统性移动</td><td>FF/SS/FS/SF 工艺角；跨批次确认</td></tr><tr><td>局部失配</td><td>单颗、器件对</td><td>差分对失调、电流镜比例误差</td><td>增大面积、共质心、斩波、蒙特卡洛失配模型</td></tr><tr><td>温度</td><td>逐颗、工作瞬时</td><td>失调温漂、基准曲率、增益温漂</td><td>全温 PVT；曲率补偿；温度补偿与系数修调</td></tr><tr><td>电源电压</td><td>逐颗、工作瞬时</td><td>PSRR 不足导致增益与基准变化</td><td>LDO/基准 PSRR 预算；VDD 上下限仿真</td></tr><tr><td>老化</td><td>数月到多年</td><td>阈值漂移、匹配退化、NVM 保持</td><td>老化模型与加速试验；设计余量</td></tr><tr><td>封装与板级应力</td><td>贴装、温度循环</td><td>压阻效应、基准与失调漂移</td><td>封装选型、应力仿真、板级对照测试</td></tr><tr><td>测试与读数重复性</td><td>每次测量</td><td>读数被测试不确定度与噪声污染</td><td>测量不确定度预算、guardband、重复性验证</td></tr></tbody></table></div><h2 id="工艺角与蒙特卡洛-两种问题-两套模型" tabindex="-1">工艺角与蒙特卡洛：两种问题，两套模型 <a class="header-anchor" href="#工艺角与蒙特卡洛-两种问题-两套模型" aria-label="Permalink to &quot;工艺角与蒙特卡洛：两种问题，两套模型&quot;">​</a></h2><p> 工艺角把 NMOS/PMOS 的工艺参数、温度与电压组合推到工艺允许的极端，例如 TT、FF、SS、FS、SF 配合 −40/25/125 ℃ 与 VDD 上下限。它回答的是“在最差或最奇怪的组合下，电路是否仍满足功能与精度要求”；它不告诉你每一批的真实分布，也不覆盖随机失配。蒙特卡洛则在给定分布下大量抽样，通常包含工艺参数与器件失配，回答“过程集中在哪、Cpk 是多少、哪些项贡献最大”。两者不能互相替代：只跑角落会错过单颗失配的尾部，只跑 MC 会错过模型范围外的极端组合。 </p><p> 失配的物理基础可以用 Pelgrom 关系描述：阈值电压差的标准差约与器件面积平方根成反比，电流因子失配也遵循类似规律。这解释了为什么增大输入对与电流镜面积能降低失调，也解释了为什么“版图对称”只能消除系统梯度、不能消除随机失配。设计中应在电路参数（面积、电流、增益）与随机失配之间做取舍；仿真中则应使用工艺厂提供的失配模型，而不是凭经验给一个固定 σ。 </p><p> 使用工艺厂 MC 模型时，先确认它覆盖的是全局工艺波动、局部失配，还是两者都有。有些模型把 global 与 mismatch 分开，有些把 corner 与 MC 混在一起；把两者重复叠加会高估 σ，漏掉失配又会低估尾部。模型版本、是否含封装应力、是否含低温失配，都应在签核报告中注明，并用硅上多批数据回填校准。 </p><pre><code>σ(ΔVth) ≈ A_VT / sqrt(W·L)     σ(Δβ/β) ≈ A_β / sqrt(W·L)
总误差标准差：σ_total = sqrt(σ_offset² + σ_gain² + σ_vref² + σ_inl² + σ_temp² + …)
过程能力：Cpk = min(USL - μ, μ - LSL) / (3·σ)</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 工艺角与蒙特卡洛的分工与误用（来源等级 C/D）</caption><thead><tr><th>维度</th><th>工艺角（PVT corners）</th><th>蒙特卡洛（MC）</th></tr></thead><tbody><tr><td>回答的问题</td><td>极端组合下是否仍能工作</td><td>分布中心、宽度、尾部与良率</td></tr><tr><td>输入</td><td>工艺角模型、温度、电压、负载</td><td>全局工艺分布 + 局部失配分布</td></tr><tr><td>输出</td><td>各角落下的最坏性能与是否达标</td><td>均值、σ、Cpk、越界概率、方差贡献</td></tr><tr><td>常见误用</td><td>把“角落通过”当作“量产良率达标”</td><td>把独立高斯 MC 的尾部当作真实批次保证</td></tr></tbody></table></div><h2 id="可运行-demo-未修调与修调后的-cpk-和良率" tabindex="-1">可运行 Demo：未修调与修调后的 Cpk 和良率 <a class="header-anchor" href="#可运行-demo-未修调与修调后的-cpk-和良率" aria-label="Permalink to &quot;可运行 Demo：未修调与修调后的 Cpk 和良率&quot;">​</a></h2><p> 下面构造一个满量程 ±1% 的电流测量误差预算：失调在修调前 3σ 为 1.20%、修调后 0.30%，增益 3σ 为 0.50%，基准 0.10%，INL 0.10%，全温漂移 0.40%。脚本按独立高斯分布跑 20 万次蒙特卡洛，分别计算未修调全温、修调后全温与修调后 25 ℃ 的 σ、Cpk 与良率，并打印方差贡献。固定随机种子，任何人都能复现同样的数字。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;PVT / 蒙特卡洛 / Cpk 教学示例：全部参数与结果均为构造数据，不代表真实工艺。&quot;&quot;&quot;
import math
import random
SPEC = 1.00
TARGET_CPK = 1.33
N = 200_000
SEED = 20261226
COMP = [
    (&quot;offset&quot;, 1.20, 0.30),
    (&quot;gain&quot;, 0.50, 0.50),
    (&quot;vref&quot;, 0.10, 0.10),
    (&quot;inl&quot;, 0.10, 0.10),
    (&quot;temp_drift&quot;, 0.40, 0.40),
]
def sigma_budget(use_post, include_drift):
    items = [(n, post if use_post else pre) for n, pre, post in COMP if include_drift or n != &quot;temp_drift&quot;]
    return math.sqrt(sum((s / 3.0) ** 2 for _, s in items)), items
rng = random.Random(SEED)
def run(label, use_post, bias, include_drift):
    _, items = sigma_budget(use_post, include_drift)
    vals = []
    for _ in range(N):
        e = bias
        for _, s3 in items:
            e += rng.gauss(0.0, s3 / 3.0)
        vals.append(e)
    mean = sum(vals) / N
    var = sum((v - mean) ** 2 for v in vals) / (N - 1)
    sigma = math.sqrt(var)
    cpk = min(SPEC - mean, mean + SPEC) / (3.0 * sigma)
    ok = sum(1 for v in vals if -SPEC &lt;= v &lt;= SPEC) / N
    print(f&quot;{label:&lt;14}{mean:&gt;+9.3f}%{sigma:&gt;10.3f}%{cpk:&gt;8.2f}{ok:&gt;10.4%}&quot;)
    return sigma
print(&quot;== 误差预算（3σ，占满量程 %；构造值） ==&quot;)
print(f&quot;{&#39;项目&#39;:&lt;12}{&#39;未修调&#39;:&gt;9}{&#39;修调后&#39;:&gt;9}&quot;)
for n, pre, post in COMP:
    print(f&quot;{n:&lt;12}{pre:&gt;9.2f}{post:&gt;9.2f}&quot;)
s_pre, _ = sigma_budget(False, True)
s_post, _ = sigma_budget(True, True)
print(f&quot;{&#39;合成(3σ)&#39;:&lt;12}{s_pre * 3:&gt;9.3f}{s_post * 3:&gt;9.3f}&quot;)
print(f&quot;== 蒙特卡洛（N={N}，seed={SEED}，规格 ±{SPEC:.2f}% FS） ==&quot;)
print(f&quot;{&#39;场景&#39;:&lt;14}{&#39;均值&#39;:&gt;9}{&#39;sigma&#39;:&gt;10}{&#39;Cpk&#39;:&gt;8}{&#39;良率&#39;:&gt;10}&quot;)
run(&quot;未修调·全温&quot;, False, 0.10, True)
run(&quot;修调后·全温&quot;, True, 0.03, True)
run(&quot;修调后·25C&quot;, True, 0.03, False)
need = (SPEC - 0.03) / (3.0 * TARGET_CPK)
print(f&quot;修调后全温若要 Cpk≥{TARGET_CPK:.2f}（偏置 0.03%）：sigma 需 ≤ {need:.3f}%&quot;)
print(&quot;== 修调后全温的方差贡献（按 3σ 预算平方占比） ==&quot;)
_, items = sigma_budget(True, True)
total = sum(s ** 2 for _, s in items)
for n, s3 in items:
    print(f&quot;{n:&lt;12}{s3 ** 2 / total:&gt;8.1%}&quot;)</code></pre><p> 运行 <code>python pvt_mc.py</code>，输出如下（本机实测，全部为构造数据）： </p><pre><code>== 误差预算（3σ，占满量程 %；构造值） ==
项目                未修调      修调后
offset           1.20     0.30
gain             0.50     0.50
vref             0.10     0.10
inl              0.10     0.10
temp_drift       0.40     0.40
合成(3σ)          1.367    0.721
== 蒙特卡洛（N=200000，seed=20261226，规格 ±1.00% FS） ==
场景                   均值     sigma     Cpk        良率
未修调·全温           +0.099%     0.456%    0.66  96.8125%
修调后·全温           +0.030%     0.240%    1.35  99.9960%
修调后·25C          +0.030%     0.200%    1.62 100.0000%
修调后全温若要 Cpk≥1.33（偏置 0.03%）：sigma 需 ≤ 0.243%
== 修调后全温的方差贡献（按 3σ 预算平方占比） ==
offset         17.3%
gain           48.1%
vref            1.9%
inl             1.9%
temp_drift     30.8%</code></pre><p> 结果很清楚：未修调时 3σ 合成 1.367%，失调贡献了最大方差，Cpk 只有 0.66，良率约 96.81%，意味着约每 30 颗就有 1 颗越出 ±1%；修调后失调 3σ 降到 0.30%，σ 从 0.456% 降到 0.240%，Cpk 提升到 1.35，良率约 99.996%。但 1.35 只是刚刚越过常见目标 1.33：脚本显示，在偏置 0.03% 下要把 Cpk 做到 1.33，σ 必须不超过 0.243%，当前 0.240% 几乎没有余量。 </p><p> 方差贡献给出了下一步的优先级：修调后增益占 48.1%、温漂占 30.8%、失调占 17.3%、基准与 INL 各约 1.9%。这时继续把失调修得更准，收益已经有限；真正该投入的是增益校准精度、检流电阻容差与温度补偿。只看“修调后 Cpk 达标”就停止分析，会错过收益最大的设计杠杆。 </p><p> 还要提醒：蒙特卡洛的 Cpk 建立在分布假设上。若实际分布因修调分档、批次混合或温度补偿分段而呈多峰，单用均值与标准差会误导；签核时应同时看直方图、温度分组与批次分层。仿真里的 0.240% 也不等于硅上实测值，必须用多批样本回填。 </p><h2 id="从-cpk-到良率-数字怎么读" tabindex="-1">从 Cpk 到良率：数字怎么读 <a class="header-anchor" href="#从-cpk-到良率-数字怎么读" aria-label="Permalink to &quot;从 Cpk 到良率：数字怎么读&quot;">​</a></h2><p> Cpk 把“均值到最近规格线的距离”除以 3σ，数值越大表示分布尾部离规格越远。对均值居中、近似正态的分布，Cpk 1.00 对应约 3σ、单侧尾部约 1350 ppm；1.33 对应约 4σ、单侧约 32 ppm；1.67 对应约 5σ、单侧约 0.3 ppm。注意这是“过程能力”而非“出货质量”：生产测试会用 guardband 筛掉一部分越界品，但筛选会带来成本与误杀，而且测量不确定度会让少量越界品漏出。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 居中正态分布下 Cpk 与尾部概率的对应（来源等级 B/C；按 Φ(-3·Cpk) 估算）</caption><thead><tr><th>Cpk</th><th>规格线距均值</th><th>单侧尾部（约）</th><th>两侧尾部（约）</th><th>含义</th></tr></thead><tbody><tr><td>1.00</td><td>3σ</td><td>1350 ppm</td><td>2700 ppm</td><td>常见的最低可接受线，尾部较大</td></tr><tr><td>1.33</td><td>4σ</td><td>32 ppm</td><td>64 ppm</td><td>常见量产目标；千万颗约千颗量级越界</td></tr><tr><td>1.67</td><td>5σ</td><td>0.3 ppm</td><td>0.6 ppm</td><td>较高要求，需稳定过程与充分数据支撑</td></tr><tr><td>2.00</td><td>6σ</td><td>0.001 ppm</td><td>0.002 ppm</td><td>高可靠场景；样本量验证成本很高</td></tr></tbody></table></div><p> Cpk 最容易被“调参”的地方是规格线：把规格从 ±1% 放宽到 ±1.5%，Cpk 立刻变好，但客户问题并没有解决。因此签核必须把规格来源（客户规格、内部降额、还是临时放宽）写清；同时报告均值偏置，因为 Cpk 取最近一侧规格线，偏置一大，Cpk 会以两倍速度下降。若分布不居中，应同时看 Cp、Cpk 与偏置，或直接报告两侧尾部 PPM。 </p><p> Cp 与 Cpk 的差别也常被忽略：Cp 只看分布宽度与规格宽度的比值，Cpk 还会惩罚均值偏移。若均值偏离中心，Cp 可能仍然漂亮，Cpk 却会明显变差；因此报告时应同时给出均值、偏置方向、σ 与 Cpk，而不是只报一个“能力指数”。 </p><h2 id="修调、布局与设计边界-cpk-不够时先改什么" tabindex="-1">修调、布局与设计边界：Cpk 不够时先改什么 <a class="header-anchor" href="#修调、布局与设计边界-cpk-不够时先改什么" aria-label="Permalink to &quot;修调、布局与设计边界：Cpk 不够时先改什么&quot;">​</a></h2><p> 改善 Cpk 的顺序应由方差贡献和可实现性共同决定。若失调主导，优先考虑增大输入对面积、共质心与叉指版图、斩波稳定、修调 DAC 的位宽与范围；若增益主导，检查 ADC 基准、增益级匹配与检流电阻容差，并确认增益修调是否覆盖温度与批次范围；若温漂主导，考虑曲率补偿、温度分段补偿或更低温漂的基准。若测试不确定度主导，则先改善测试与校准精度，而不是继续改电路。 </p><p> 修调不是万能的：它只能移均值、不能压方差；DAC 步进与残余非线性会引入新的量化误差；OTP 存储的码值若覆盖不到极端批次，良率会在量产后期掉下去。布局与封装同样重要：输入对周围的热梯度、封装应力、地线压降都可能把失调与温漂抬高。相关的物理实现与校准存储细节见<a href="/gaugegas/01-chip-design/09-layout.html">版图与物理实现</a>和<a href="/gaugegas/01-chip-design/11-nvm-trim-calibration.html">OTP/NVM、Trim 与校准数据管理</a>。 </p><p> 以本例而言：修调后偏置 0.03% 时 Cpk 为 1.35；若基准漂移让偏置扩大到 0.10%，在 σ 仍是 0.240% 的情况下，Cpk 会降到约 1.25，直接跌出 1.33 的目标。把均值偏移控制住，与压低 σ 同样重要；它们分别对应修调策略与设计/工艺改善，不能互相替代。 </p><div class="callout warn"><div class="callout-title">PVT 签核的三个常见坑</div><ul><li><strong>只看 TT 与 MC 均值：</strong>没有覆盖工艺角与全温全压，也没有报告 Cpk 与尾部。</li><li><strong>把独立高斯 MC 当批次保证：</strong>忽略批次间均值漂移、相关性与模型未覆盖的失配来源。</li><li><strong>用修调掩盖设计不足：</strong>修调后 Cpk 刚好过线，却不检查极端批次是否超出 DAC 范围、温漂是否在高温端恶化。</li></ul></div><h2 id="签核清单与失效反例" tabindex="-1">签核清单与失效反例 <a class="header-anchor" href="#签核清单与失效反例" aria-label="Permalink to &quot;签核清单与失效反例&quot;">​</a></h2><p><strong>反例：</strong>某项目 TT 角与五颗样品均显示电流误差小于 0.4%，团队据此判定“精度达标”，未做工艺角与蒙特卡洛。量产半年后，客户在低温大电流工况出现 SOC 跳变；回看数据发现增益与温漂的方差在高温端并未收敛，未修调批次 Cpk 只有约 0.7，而修调码在部分批次溢出范围。补救要改修调范围与测试筛选，还要重做可靠性验证。若在流片前做过方差贡献与 Cpk 预算，最该改的其实只是增益级面积与温度补偿。 </p><ol class="steps"><li><b>明确规格与分布假设。</b>把客户规格、内部目标、温度/电压范围与测量不确定度写清；确定目标是 Cpk 还是尾部 PPM。</li><li><b>建立误差预算。</b>按失调、增益、基准、INL、温漂等分项列出 3σ 与来源；先做手算，再与 MC 对齐。</li><li><b>跑全 PVT 角落。</b>覆盖工艺角、温度与电压边界；记录每个角落的性能，而不是只看“是否通过”。</li><li><b>跑蒙特卡洛。</b>使用工艺厂 MC 模型，包含全局与局部失配；检查直方图与分组分布，不只报均值。</li><li><b>计算 Cpk、良率与贡献。</b>报告均值偏置、σ、Cpk 与尾部概率；按方差贡献排序，选择改善优先级。</li><li><b>验证修调策略。</b>检查修调范围、步进、分辨率与残余误差，确认在极端批次与温度下不溢出。</li><li><b>用硅上数据回填。</b>多批样本按温度分组统计，对比仿真 Cpk；偏差大时先查模型、测试与封装应力。</li><li><b>在阶段门提交证据。</b>把 PVT 报告、MC 分布、Cpk 计算与修调验证作为设计签核物，与<a href="/gaugegas/00-overview/06-stage-gate-review.html">阶段门评审</a>配合使用。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的失配物理、误差合成与过程能力方法来自公开文献与质量管理教材；所有 3σ 数值、偏置、Cpk、良率与方差贡献均为教学构造（D 级），不对应任何真实工艺或产品。真实签核必须使用工艺厂提供的 corner/失配模型与实测数据；Cpk 仅适用于过程稳定、分布近似正态的情形，多峰或相关分布需要分组分析与更完整的统计方法。 </p><ol><li>M. J. M. Pelgrom, A. C. J. Duinmaijer &amp; A. P. G. Welbers, “Matching Properties of MOS Transistors,” <em>IEEE Journal of Solid-State Circuits</em>, 24(5), 1433–1439, 1989（MOS 失配与面积关系的经典论文）。（来源等级 B）</li><li>A. Hastings, <em>The Art of Analog Layout</em>, Pearson（模拟版图匹配、共质心与失配控制的教材；版次以现行出版物为准）。（来源等级 C）</li><li>D. C. Montgomery, <em>Introduction to Statistical Quality Control</em>, Wiley（过程能力、控制图与 Cpk 的统计基础；版次以现行出版物为准）。（来源等级 C）</li><li>ISO 22514-2:2017, <em>Statistical methods in process management — Capability and performance — Part 2: Process capability and performance of time-dependent process models</em>（过程能力与性能的统计方法；现行版本以 ISO 为准）。（来源等级 A）</li><li>JCGM 100:2008, <em>Evaluation of measurement data — Guide for the expression of uncertainty in measurement</em>（不确定度合成与分布假设的通用框架）。（来源等级 B）</li><li>本库<a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a>、<a href="/gaugegas/01-chip-design/04-bias-clock-power.html">基准、时钟与电源</a>、<a href="/gaugegas/01-chip-design/07-ams-verification.html">混合信号仿真与设计验证</a>、<a href="/gaugegas/01-chip-design/11-nvm-trim-calibration.html">OTP/NVM、Trim 与校准数据管理</a>、<a href="/gaugegas/04-validation/02-electrical.html">电性能与精度验证</a>（站内配套阅读）。（来源等级 D）</li></ol><p> 边界说明：本页不提供具体工艺节点的失配参数、模型或签核阈值；PVT 覆盖哪些角、MC 样本量、Cpk 目标与分组方式，应由工艺、设计与质量团队按产品等级和客户要求确定。仿真结果不能替代多批硅上数据；在未完成实测回填前，不应对外承诺良率或 PPM。 </p>`,40)])])}const g=a(i,[["render",r]]);export{c as __pageData,g as default};
