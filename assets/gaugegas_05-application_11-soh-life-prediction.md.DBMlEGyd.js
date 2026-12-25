import{_ as e,o as n,c as o,a6 as s}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"SOH 与寿命预测：循环老化建模、特征提取与 Python Demo","description":"区分容量 SOH、内阻/功率 SOH 与剩余寿命，拆解线性、幂律、指数与膝点分段等老化模型的外推风险，用 36 颗构造电芯的 Python Demo 展示早期线性外推为何高估寿命、膝点模型何时才可信、内阻早期特征与 EOL 的相关性，并给出预测区间、在线更新与失效反例。","frontmatter":{"title":"SOH 与寿命预测：循环老化建模、特征提取与 Python Demo","description":"区分容量 SOH、内阻/功率 SOH 与剩余寿命，拆解线性、幂律、指数与膝点分段等老化模型的外推风险，用 36 颗构造电芯的 Python Demo 展示早期线性外推为何高估寿命、膝点模型何时才可信、内阻早期特征与 EOL 的相关性，并给出预测区间、在线更新与失效反例。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/05-application/11-soh-life-prediction.md","filePath":"gaugegas/05-application/11-soh-life-prediction.md","lastUpdated":1798114082000}'),r={name:"gaugegas/05-application/11-soh-life-prediction.md"};function a(i,t,d,l,u,p){return n(),o("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">GaugeGas · 05 应用与算法 · SOH 与寿命预测</div><h1>SOH 与寿命预测：循环老化建模、特征提取与 Python Demo</h1><p class="doc-lead"> SOH 回答“现在还剩多少”，寿命预测回答“还能用多久”。前者靠容量、内阻与工况估计，后者必须把当前趋势外推到未来，因此对模型形式、膝点出现时机与工况假设极其敏感。很多“循环 300 次就敢承诺 2,000 次寿命”的报告，错不在算法，而在把早期近线性的容量衰减当成了贯穿全生命周期的物理规律。本页拆开 SOH 的定义、老化机理与模型家族，讲清哪些特征真正携带未来信息，并用 36 颗构造电芯的 Python Demo 比较早期线性外推、加长观测后的线性外推与膝点分段模型，最后落到预测区间、在线更新与工程决策。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-APP-11</span><span class="chip">维度：应用与算法 · SOH、老化建模与寿命预测</span><span class="chip">对象：锂离子电芯 / 电池包 / 电量计 SOH 与 EOL 估计</span><span class="chip">主题：容量衰减、膝点、内阻特征与寿命外推</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 在电量计与电池管理系统里，SOC 是“此刻的油表”，SOH 是“油箱还剩多大、油路还顺不顺”。很多产品只要求准确报 SOC，却在保修、换电、梯次利用与安全预警上越来越依赖 SOH 与剩余寿命（End of Life，EOL）预测。SOH 估计错了，SOC 的容量基准会跟着偏；寿命预测错了，保修准备金、备件计划、客户承诺与梯次利用价值都会错。更麻烦的是，寿命预测天然无法“等到发生再验证”——等你知道预测错了，产品已经在现场失效了。 </p><p> 本页与<a href="/gaugegas/05-application/01-theory.html">电量计理论基础</a>、<a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>、<a href="/gaugegas/05-application/05-battery-model.html">电池模型与参数辨识</a>、<a href="/gaugegas/05-application/10-soc-algorithm-demo.html">SOC 算法对比 Demo</a>配合阅读：前几篇讲 SOC 与参数估计，本页转向老化与寿命。Demo 中的电芯数据完全由固定随机种子生成，用来暴露“模型选择与观测窗口”的影响，不是任何电芯厂商、化学体系或实测循环数据。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 寿命预测的误差主要不是拟合精度，而是<strong>模型形式与观测窗口是否包含膝点信息</strong>。Demo 中，用前 300 周期数据做线性外推，EOL 中位预测 1,869 周期，而真实中位仅 808 周期，平均绝对百分比误差（MAPE）131.7%；同样线性外推用到 600 周期，MAPE 仍有 74.6%；换成膝点分段模型、用 0~600 周期数据，MAPE 降到 0.6%——但这个漂亮数字是因为构造数据正好服从该函数形式，真实电芯绝不可把它当承诺。内阻在容量膝点之前已开始上升：第 350 周期容量 SOH 中位数还有 96.3%，R(350)/R(0) 与真实 EOL 的相关系数已达 −0.649。 </p></div><h2 id="soh-不是单一数字-容量、内阻与工况" tabindex="-1">SOH 不是单一数字：容量、内阻与工况 <a class="header-anchor" href="#soh-不是单一数字-容量、内阻与工况" aria-label="Permalink to &quot;SOH 不是单一数字：容量、内阻与工况&quot;">​</a></h2><p> 最常见的 SOH 定义是容量 SOH：<code>SOH<sub>Q</sub> = Q/Q<sub>0</sub> × 100%</code>，其中 <code>Q</code> 是当前可用容量，<code>Q<sub>0</sub></code> 是额定或初始标定容量。它直观、易与续航挂钩，却依赖测量条件：温度、放电倍率、截止电压、静置与弛豫都会改变“可用容量”的读数；不同温度下的容量差异若不归一化，会被误当成老化。内阻 SOH 则看直流内阻或交流阻抗相对初始值的变化，<code>SOH<sub>R</sub> ≈ R<sub>0</sub>/R</code> 或看功率能力是否满足峰值需求；它更接近“还能不能出力”，但与容量衰减不同步，且受温度、SOC、脉冲时长影响。 </p><p> 除此之外，还有能量效率、库仑效率、恒压充电阶段时长、温升、膨胀/厚度等“健康指标”。它们各自回答不同问题：容量 SOH 回答还能存多少电；内阻/功率 SOH 回答大电流下电压会不会塌；库仑效率回答副反应是否在加速；膨胀回答机械与安全风险。把这些都叫“SOH”会让报告无法比较。工程上应显式写出定义、测试条件与用途：对续航空档，容量 SOH 与能量 SOH 更相关；对电动工具/快充，内阻与功率 SOH 可能先到限；对储能梯次利用，容量、内阻与安全性都要看。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 常见 SOH 指标：定义、用途与容易踩的坑（来源等级 C/D；阈值与测试条件按产品定义）</caption><thead><tr><th>指标</th><th>定义 / 估计方式</th><th>主要用途</th><th>陷阱</th></tr></thead><tbody><tr><td>容量 SOH</td><td>当前可用容量 / 初始或额定容量；通过满充满放、Q<sub>max</sub> 学习或 OCV 锚点跨度估计</td><td>续航、保修、梯次利用容量定价</td><td>温度/倍率/截止条件不一致；把“标称容量”当初始容量；Q<sub>max</sub> 学习偏差直接变成 SOH 偏差</td></tr><tr><td>内阻 / 功率 SOH</td><td>DCIR（脉冲压降/电流）或 EIS 特征电阻相对初始值变化</td><td>快充、峰值功率、低温冷启动、保护策略</td><td>脉冲时长、SOC、温度、极化未分离；内阻上升早于容量下降，不能互换</td></tr><tr><td>能量效率 / 库仑效率</td><td>充入/放出能量或电荷比；高精度库仑计测量</td><td>副反应监测、早期老化预警、析锂间接指示</td><td>电流/电压测量误差被效率相除放大；温度与静置影响；效率变化小，需高精度</td></tr><tr><td>恒压阶段/充电时间</td><td>CC-CV 充电中 CV 阶段时长或总时间</td><td>在线老化趋势、无需满放的辅助特征</td><td>受充电策略、温度、初始 SOC 与内阻影响，不能单独当容量 SOH</td></tr><tr><td>温升 / 膨胀 / 厚度</td><td>循环或存储中的表面温升、厚度/应力变化</td><td>安全预警、机械老化、析气/膨胀评估</td><td>受环境与夹具影响大；与容量/内阻非线性相关</td></tr></tbody></table></div><h2 id="老化机理与模型家族-为什么早期线性外推会错" tabindex="-1">老化机理与模型家族：为什么早期线性外推会错 <a class="header-anchor" href="#老化机理与模型家族-为什么早期线性外推会错" aria-label="Permalink to &quot;老化机理与模型家族：为什么早期线性外推会错&quot;">​</a></h2><p> 锂离子电芯的老化可分为<strong>日历老化</strong>（存储时间、温度、SOC 相关）与<strong>循环老化</strong>（充放电次数、倍率、深度、温度相关），两者叠加且相互影响。典型机理包括：SEI（固体电解质界面）持续增厚消耗活性锂并增加阻抗；循环中 SEI 破裂/再生、电解液消耗、孔隙堵塞导致阻抗上升；活性材料损失与颗粒开裂；低温或快充下的析锂形成死锂并带来安全风险；集流体腐蚀、粘结剂退化等。不同机理在不同阶段主导，使容量衰减曲线呈现“前期近似线性或平方根、后期加速”的形态，即常说的<strong>膝点（knee）</strong>。 </p><p> 所谓“膝点”，可以理解为某些老化机理从缓慢累积进入正反馈或资源耗尽的阶段：例如活性锂库存接近耗尽、孔隙堵塞让局部电流密度上升、SEI 增长加速。膝点出现的时间高度依赖化学体系、温度、充电倍率、放电深度、SOC 区间与机械约束。Demo 用 <code>loss(n) = a·n + b·max(0, n − n<sub>knee</sub>)²</code> 来生成容量衰减：膝点前近似线性，膝点后二次加速；同时给内阻一个更早的膝点，并令两者相关，用来模拟“内阻先动、容量后动”的常见现象。这个生成式是教学用的简化，不代表任何具体电芯的定量老化规律。 </p><p> 模型家族大致分五类：线性模型最简单，却只能描述膝点前的局部；幂律模型 <code>loss = A·n<sup>z</sup></code>（常见 <code>z</code> 在 0.5 附近或接近 1）适合部分早期数据，但若真实过程有膝点，外推仍会偏乐观；指数模型会加速，却可能把早期噪声放大成过早的寿命结论；分段/膝点模型显式引入转折，但需要观测到膝点附近的曲率，且对函数形式敏感；机理模型（如 P2D/SPM 加 SEI 增长）物理意义强但参数多、计算贵，更适合离线分析；数据驱动模型能从大量历史数据中学习，却依赖数据覆盖与工况分布，跨化学体系或跨倍率外推时风险很高。没有一种模型能在“没有膝点信息”时可靠预测膝点后的寿命；能做的，是诚实给出区间、随观测更新，并用工况实验覆盖不确定性。 </p><pre><code>容量 SOH：SOH_Q(n) = Q(n) / Q0 × 100%；EOL 常定义为 SOH_Q 首次 ≤ 80%
线性外推：loss(n) = 1 − SOH_Q(n) ≈ k·n  →  n_EOL = 0.20 / k
Demo 生成式（构造）：loss(n) = a·n + b·max(0, n − n_knee,C)²
Demo 内阻（构造）：R(n) = R0·[1 + 0.12·n/1000 + 0.80·max(0, n − n_knee,R)² / 650²]
误差指标：MAPE = mean(|(n_pred − n_true) / n_true|) × 100%
早期特征：R(350)/R(0)，取得时点在容量膝点均值（约 370 周期）之前
提醒：以上系数是构造参数；换真实电芯必须重新辨识、做留出验证，并报告区间。</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 常见寿命模型：形式、适用阶段与外推风险（来源等级 C/D；模型选择需用本产品多工况循环数据验证）</caption><thead><tr><th>模型</th><th>形式（示意）</th><th>适合描述</th><th>外推风险 / 数据需求</th></tr></thead><tbody><tr><td>线性</td><td>loss = k·n</td><td>膝点前的近似线性段；短期趋势</td><td>忽略加速，系统性高估寿命；至少要求斜率稳定且已看到加速拐点</td></tr><tr><td>幂律</td><td>loss = A·n<sup>z</sup>（z 由拟合得到）</td><td>扩散/界面增长主导的早期阶段</td><td>若真实 z 变化或膝点出现，外推偏差大；需跨多批次验证</td></tr><tr><td>指数</td><td>loss = A·(e<sup>k·n</sup> − 1)</td><td>后期加速、副反应正反馈</td><td>对早期噪声敏感，可能过早或过晚预测膝点；需足够长窗口</td></tr><tr><td>分段 / 膝点</td><td>loss = a·n + b·max(0, n − n<sub>k</sub>)²</td><td>膝点前后的两段行为</td><td>需观察到膝点附近曲率；函数形式与膝点可辨识性差；短窗口会过拟合</td></tr><tr><td>机理模型</td><td>P2D/SPM + SEI、锂库存、孔隙率等</td><td>解析机理、跨工况与设计权衡</td><td>参数多、计算贵；参数辨识与老化机理项需实验支撑</td></tr><tr><td>数据驱动</td><td>回归/树模型/序列模型等</td><td>有大量同体系历史数据时的趋势与剩余寿命估计</td><td>跨体系/跨工况外推风险高；可解释性、数据泄漏与漂移需治理</td></tr></tbody></table></div><h2 id="从循环数据里提取什么特征" tabindex="-1">从循环数据里提取什么特征 <a class="header-anchor" href="#从循环数据里提取什么特征" aria-label="Permalink to &quot;从循环数据里提取什么特征&quot;">​</a></h2><p> 如果只能从循环数据里拿一个量，多数人会拿容量。但容量在早期变化很慢，容易被测量噪声、温度波动与充电策略掩盖；等容量曲线明显加速时，往往离 EOL 已经不远。更有价值的早期信号常常在<strong>内阻/极化</strong>、<strong>库仑效率</strong>、<strong>恒压阶段时长</strong>与<strong>增量容量（Incremental Capacity，IC 或 dQ/dV）曲线</strong>里。内阻上升往往先于容量膝点出现，因为 SEI 增厚、孔隙堵塞与电解液消耗会先增加阻抗，再逐步表现为可用容量下降；库仑效率的微小下降可能反映副反应加速；IC 峰的高度、位置与宽度变化能反映活性材料损失与锂库存变化；恒压阶段变长常与内阻增加相关。 </p><p> 特征提取要避免三类问题。第一是<strong>工况混淆</strong>：温度、倍率、SOC 区间变化会让特征漂移，若把工况变化误读为老化，寿命预测会大起大落；因此特征必须在统一工况下比较，或显式做温度/倍率归一化。第二是<strong>数据泄漏</strong>：用全生命周期数据计算特征再去预测同一批电芯的 EOL，会得到过分乐观的精度；评估必须做“按时间切分”或“按电芯切分”的留出验证。第三是<strong>特征与 EOL 定义不一致</strong>：若 EOL 定义为容量 80%，那么与容量直接相关的特征会占便宜；若 EOL 由功率/内阻定义，内阻特征更重要。特征好不好，要用与最终应用一致的 EOL 标签来验证。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 循环老化常用特征与使用注意（来源等级 C/D；特征有效性需在目标化学体系与工况下验证）</caption><thead><tr><th>特征</th><th>怎么取</th><th>它可能携带的信息</th><th>注意点</th></tr></thead><tbody><tr><td>容量衰减斜率</td><td>固定条件满充满放或 Q<sub>max</sub> 学习；对 cycles 回归</td><td>早期老化速率；膝点后斜率变化</td><td>只在前段观测时，无法知道膝点；不要把斜率恒定当默认假设</td></tr><tr><td>直流内阻 R<sub>DC</sub> / 脉冲压降</td><td>固定 SOC、温度、脉冲时长与倍率下测 ΔV/ΔI</td><td>SEI/孔隙/电解液导致的阻抗上升，常早于容量膝点</td><td>温度、SOC、脉冲时长与极化未分离；测点要标准化</td></tr><tr><td>增量容量 IC（dQ/dV）峰</td><td>低倍率充放电电压-容量曲线求导/峰位与峰高</td><td>活性材料损失、锂库存损失、相变平台变化</td><td>倍率/温度使峰偏移；需要高质量电压分辨率</td></tr><tr><td>库仑效率 / 能量效率</td><td>高精度库仑计统计充入与放出电量/能量</td><td>副反应、析锂/漏电等早期迹象</td><td>测量误差被除法放大；需高精度与同温条件</td></tr><tr><td>恒压阶段时长 / 充电曲线</td><td>固定充电策略下记录 CV 段时长、达到截止电流的时间</td><td>内阻与充电接受能力变化，可在线获取</td><td>受温度、初始 SOC、充电策略影响；不能单独做容量 SOH</td></tr><tr><td>温升 / 膨胀 / 厚度</td><td>循环中表面温度、厚度或压力传感</td><td>产热增加、析气/膨胀等安全相关老化</td><td>环境与夹具影响大；与容量 EOL 非线性</td></tr></tbody></table></div><h2 id="可运行-demo-36-颗构造电芯的-eol-预测" tabindex="-1">可运行 Demo：36 颗构造电芯的 EOL 预测 <a class="header-anchor" href="#可运行-demo-36-颗构造电芯的-eol-预测" aria-label="Permalink to &quot;可运行 Demo：36 颗构造电芯的 EOL 预测&quot;">​</a></h2><p> 下面这段 Python 只依赖标准库。它先用生成式造 36 颗电芯，每 10 周期记录一次容量 SOH 与直流内阻 R；每颗电芯有各自的衰减系数 <code>a</code>、<code>b</code>、内阻膝点 <code>n<sub>knee,R</sub></code> 与容量膝点 <code>n<sub>knee,C</sub></code>（容量膝点比内阻膝点晚约 90 周期，并带随机差异）。真实 EOL 定义为 SOH 首次穿过 80% 的周期（线性插值）。然后比较三种预测：用 0~300 周期做线性外推；用 0~600 周期做线性外推；用 0~600 周期做膝点分段拟合（对膝点位置网格搜索，以残差平方和最小选膝点，再用拟合曲线求穿过 80% 的周期）。最后看第 350 周期的内阻相对增量 R(350)/R(0) 与真实 EOL 的相关性。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;SOH 与寿命预测 Demo（构造循环老化数据，非实测电芯）：
1) 早期线性外推 vs 膝点分段模型，比较 EOL 预测误差；
2) 从直流内阻（DCIR）早期特征与 EOL 的相关性，看“容量未到膝点、内阻先给信号”；
3) 输出逐电芯结果与特征相关系数。&quot;&quot;&quot;
import math
import random

rng = random.Random(20261224)
Q0, EOL_SOH = 5.0, 0.80
CYC = list(range(0, 1301, 10))
CELLS = []


def crossing(xs, ys, level):
    for k in range(1, len(xs)):
        if ys[k - 1] &gt; level &gt;= ys[k]:
            f = (ys[k - 1] - level) / (ys[k - 1] - ys[k])
            return xs[k - 1] + f * (xs[k] - xs[k - 1])
    return None


for _ in range(36):
    knee_r = rng.gauss(280, 45)                 # 内阻膝点（周期）
    knee_c = knee_r + 90 + rng.gauss(0, 20)     # 容量膝点晚于内阻
    a = 1.05e-4 * rng.gauss(1.0, 0.08)
    b = 6.0e-7 * rng.gauss(1.0, 0.15)
    r0 = rng.gauss(28.0, 1.0)
    soh, r = [], []
    for n in CYC:
        loss = a * n + b * max(0.0, n - knee_c) ** 2
        soh.append(1.0 - loss + rng.gauss(0.0, 0.0008))
        r.append(r0 * (1 + 0.12 * n / 1000 + 0.80 * max(0.0, n - knee_r) ** 2 / 650.0 ** 2)
                 + rng.gauss(0.0, 0.15))
    CELLS.append({&quot;soh&quot;: soh, &quot;r&quot;: r, &quot;eol&quot;: crossing(CYC, soh, EOL_SOH)})


def fit_line(xs, ys):
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    b = sxy / sxx
    return my - b * mx, b


def fit_piecewise(xs, ys, knee):
    &quot;&quot;&quot;loss = a·n + b·max(0, n−knee)^2，无截距（把 SOH 锚在 1）。&quot;&quot;&quot;
    u = [x for x in xs]
    v = [max(0.0, x - knee) ** 2 for x in xs]
    loss = [1.0 - y for y in ys]
    suu = sum(x * x for x in u)
    svv = sum(y * y for y in v)
    suv = sum(x * y for x, y in zip(u, v))
    sul = sum(x * l for x, l in zip(u, loss))
    svl = sum(x * l for x, l in zip(v, loss))
    det = suu * svv - suv * suv
    if det &lt;= 1e-18:
        return None
    a = (sul * svv - svl * suv) / det
    b = (svl * suu - sul * suv) / det
    sse = sum((l - a * x - b * y) ** 2 for x, y, l in zip(u, v, loss))
    return a, b, sse


def predict_eol_piecewise(xs, ys, upto):
    idx = [i for i, x in enumerate(xs) if x &lt;= upto]
    best = None
    for knee in range(int(upto * 0.3), int(upto * 0.9) + 1, 5):
        res = fit_piecewise([xs[i] for i in idx], [ys[i] for i in idx], knee)
        if res is None:
            continue
        a, b, sse = res
        if best is None or sse &lt; best[2]:
            best = (a, b, sse, knee)
    a, b, sse, knee = best
    for n in range(upto, 5000, 1):
        loss = a * n + b * max(0.0, n - knee) ** 2
        if loss &gt;= 1 - EOL_SOH:
            return n, knee
    return None, knee


def corr(xs, ys):
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    sxx = sum((x - mx) ** 2 for x in xs)
    syy = sum((y - my) ** 2 for y in ys)
    return sxy / math.sqrt(sxx * syy)


# 逐颗电池：三种 EOL 预测
rows = []
for c in CELLS:
    xs, ys = CYC, c[&quot;soh&quot;]
    eols = c[&quot;eol&quot;]
    # 1) 0~300 周期线性外推
    idx = [i for i, x in enumerate(xs) if x &lt;= 300]
    _, slope = fit_line([xs[i] for i in idx], [ys[i] for i in idx])
    eol_lin300 = (1 - EOL_SOH) / (-slope)
    # 2) 0~600 周期线性外推
    idx6 = [i for i, x in enumerate(xs) if x &lt;= 600]
    _, slope6 = fit_line([xs[i] for i in idx6], [ys[i] for i in idx6])
    eol_lin600 = (1 - EOL_SOH) / (-slope6)
    # 3) 0~600 周期膝点分段模型
    eol_knee, knee_hat = predict_eol_piecewise(xs, ys, 600)
    # 4) 内阻早期特征：观察 350 周期时 R(350)/R(0)（仍在容量膝点之前）
    rrel = [r / c[&quot;r&quot;][0] for r in c[&quot;r&quot;]]
    r350 = rrel[35]
    rows.append({&quot;eol&quot;: eols, &quot;lin300&quot;: eol_lin300, &quot;lin600&quot;: eol_lin600,
                 &quot;knee&quot;: eol_knee, &quot;knee_at&quot;: knee_hat, &quot;r350&quot;: r350})

print(&quot;== 表 1 · 三种 EOL 预测（SOH 降到 80% 的周期数；36 颗构造电芯） ==&quot;)
print(f&quot;{&#39;方法&#39;:&lt;32}{&#39;中位 EOL&#39;:&gt;10}{&#39;MAPE&#39;:&gt;9}{&#39;最小误差&#39;:&gt;10}{&#39;最大误差&#39;:&gt;10}&quot;)
for key, name in [(&quot;lin300&quot;, &quot;线性外推（0~300 周期）&quot;), (&quot;lin600&quot;, &quot;线性外推（0~600 周期）&quot;),
                  (&quot;knee&quot;, &quot;膝点分段模型（0~600 周期）&quot;)]:
    errs = [(r[key] - r[&quot;eol&quot;]) / r[&quot;eol&quot;] * 100 for r in rows if r[key] is not None]
    mape = sum(abs(e) for e in errs) / len(errs)
    print(f&quot;{name:&lt;32}{sorted(r[key] for r in rows if r[key] is not None)[len(rows)//2]:&gt;10.0f}&quot;
          f&quot;{mape:&gt;8.1f}%{min(errs):&gt;9.1f}%{max(errs):&gt;9.1f}%&quot;)
true_med = sorted(r[&quot;eol&quot;] for r in rows)[len(rows) // 2]
print(f&quot;真实 EOL 中位数（由构造 SOH 曲线穿过 80% 得到）：{true_med:.0f} 周期&quot;)

print(&quot;\\n== 表 2 · 前 6 颗电芯的逐颗对照（周期） ==&quot;)
print(f&quot;{&#39;电芯&#39;:&gt;4}{&#39;真实 EOL&#39;:&gt;9}{&#39;早期线性&#39;:&gt;9}{&#39;600 线性&#39;:&gt;9}{&#39;膝点模型&#39;:&gt;9}{&#39;估计膝点&#39;:&gt;9}{&#39;R/R0@350&#39;:&gt;10}&quot;)
for i, r in enumerate(rows[:6], 1):
    print(f&quot;{i:&gt;4}{r[&#39;eol&#39;]:&gt;9.0f}{r[&#39;lin300&#39;]:&gt;9.0f}{r[&#39;lin600&#39;]:&gt;9.0f}{r[&#39;knee&#39;]:&gt;9.0f}{r[&#39;knee_at&#39;]:&gt;9.0f}{r[&#39;r350&#39;]:&gt;10.3f}&quot;)

eols = [r[&quot;eol&quot;] for r in rows]
print(&quot;\\n== 表 3 · 早期内阻特征（观察至 350 周期）与真实 EOL 的相关性（36 颗） ==&quot;)
print(f&quot;  R(350)/R(0) 与 EOL 的 Pearson r = {corr([r[&#39;r350&#39;] for r in rows], eols):+.3f}&quot;)
hi = sorted(rows, key=lambda r: r[&quot;r350&quot;])[-9:]
lo = sorted(rows, key=lambda r: r[&quot;r350&quot;])[:9]
print(f&quot;  R(350)/R(0) 最高的 9 颗：中位 EOL {sorted(r[&#39;eol&#39;] for r in hi)[4]:.0f} 周期；&quot;
      f&quot;最低的 9 颗：中位 EOL {sorted(r[&#39;eol&#39;] for r in lo)[4]:.0f} 周期&quot;)
soh350 = sorted(c[&quot;soh&quot;][35] for c in CELLS)
print(f&quot;  第 350 周期时容量 SOH 中位数 {soh350[len(soh350)//2]*100:.1f}%——只看容量几乎看不出分化，内阻已开始给信号&quot;)</code></pre><p> 保存为 <code>soh_demo.py</code> 后执行 <code>python soh_demo.py</code>。脚本使用固定随机种子，本机输出如下： </p><pre><code>== 表 1 · 三种 EOL 预测（SOH 降到 80% 的周期数；36 颗构造电芯） ==
方法                                  中位 EOL     MAPE      最小误差      最大误差
线性外推（0~300 周期）                        1869   131.7%     94.4%    172.5%
线性外推（0~600 周期）                        1419    74.6%     36.4%    110.3%
膝点分段模型（0~600 周期）                       801     0.6%     -2.1%      1.6%
真实 EOL 中位数（由构造 SOH 曲线穿过 80% 得到）：808 周期

== 表 2 · 前 6 颗电芯的逐颗对照（周期） ==</code></pre><p><strong>表 1 是全文最重要的一组对照。</strong>真实 EOL 中位数为 808 周期。用 0~300 周期线性外推，中位预测 1,869 周期，MAPE 131.7%，最小误差也有 +94.4%、最大 +172.5%——所有电芯的寿命都被高估约一倍到近三倍；因为此时容量衰减近似线性，线性模型“拟合得很好”，却对膝点一无所知。把观测窗口延长到 600 周期再做线性外推，中位预测 1,419 周期、MAPE 74.6%，仍大幅高估；多看到的数据确实有用，但模型形式仍然错误。换成膝点分段模型、同样只用 0~600 周期数据，中位预测 801 周期、MAPE 0.6%、误差范围 −2.1% 到 +1.6%。 </p><p><strong>为什么膝点模型能这么准？</strong>因为数据正是用它所用的函数形式生成的，且 600 周期的观测已经覆盖膝点附近的一段曲率，网格搜索能较准确地辨识 <code>n<sub>knee</sub></code> 与 <code>a</code>、<code>b</code>。真实电芯不可能这么理想：老化机理可能多元共存、膝点形状不是二次项、温度/倍率变化会改变曲率、测量噪声与 Q<sub>max</sub> 学习误差会进入容量读数。因此 0.6% 不是“可达到的预测精度”，而是“当模型形式正确且观测覆盖膝点时的上界演示”。反过来，它也有力地说明：<strong>真正的改进来自观测窗口与模型形式的匹配，而不是在早期数据上换更花哨的回归。</strong></p><p><strong>表 2 看逐颗差异。</strong>前 6 颗电芯的真实 EOL 在 684~837 周期之间；0~300 周期的线性外推给出 1,535~2,137 周期，600 周期线性外推给出 933~1,514 周期，膝点模型给出 684~849 周期。可以看到 600 周期线性外推对原本寿命较短的电芯（如 6 号，真实 684）相对更接近，但仍高估 36% 以上；膝点模型对 1 号（837）估到 849、2 号（776）估到 777、6 号（684）估到 684。这里也有抽样误差，不应把逐颗吻合当普遍规律。 </p><p><strong>表 3 是早期预警信号。</strong>只观察到第 350 周期时，容量 SOH 中位数还有 96.3%，从容量曲线上几乎看不出谁先老化；但 R(350)/R(0) 与真实 EOL 的 Pearson 相关系数为 −0.649，内阻增长最高的 9 颗中位 EOL 为 776 周期，最低的 9 颗为 858 周期，相差约 80 周期。相关系数不是因果证明，也不足以单独做精确预测，但它说明内阻趋势可以作为“提前排查/降额/加测”的早期信号。使用时要固定 R 的测量条件（SOC、温度、脉冲时长与倍率），否则工况变化会轻易淹没这 5% 左右的相对增量。 </p><p> 还要注意：本 Demo 没有模拟日历老化、温度/倍率变化、电芯不一致、测量噪声与 Q<sub>max</sub> 学习误差，也没有用真实电芯数据做外部验证；EOL 定义是容量 80%，换成内阻或功率 EOL 结论会不同。如果你的数据没有覆盖膝点，正确输出不是“膝点模型预测 801 周期”，而是“在模型假设下预测区间很宽，需要继续观测到 X 周期或补加速试验”。 </p><h2 id="从预测到工程决策-区间、在线更新与验证" tabindex="-1">从预测到工程决策：区间、在线更新与验证 <a class="header-anchor" href="#从预测到工程决策-区间、在线更新与验证" aria-label="Permalink to &quot;从预测到工程决策：区间、在线更新与验证&quot;">​</a></h2><p> 寿命预测要服务于决策，就必须以<strong>区间</strong>而不是单点出现，并说明用途。保修准备金通常关心低分位（如 P10 或 P5）的寿命：即使只有 10% 的电芯提前失效，也可能造成大量索赔；备件与梯次利用可能关心 P50 与分布形状；安全预警则关心短时间内的异常加速。工程上可以把电芯间差异、参数不确定性（bootstrap 重采样）与模型形式不确定性结合起来给出区间；如果模型本身可能错，区间会宽到“只能用于排期、不能用于承诺”。Demo 的 EOL 分布范围约 684~907 周期（中位 808），这种分散来自构造的衰减参数与膝点差异；真实产线还要叠加制造差异与使用工况差异。 </p><p> 在线更新是让预测随时间收敛的关键。电量计可以在每次静置锚定、Q<sub>max</sub> 学习或满充满放时更新容量估计，在脉冲/负载事件中估计 DCIR，把新观测喂给同一套寿命模型并重新计算区间。难点是<strong>工况变化与老化变化的分离</strong>：温度下降会让内阻上升、可用容量下降，倍率变化会改变可用容量；如果模型把工况变化误当老化，SOH 会随季节“回春”或“骤降”。常见做法是在线同时估计温度/工况影响，只在统一基准下累积老化；对关键应用，定期做一次标准工况的参考测试（如满充满放或静置 OCV）来校准在线估计。对 LFP 等平台型化学体系，OCV 锚点困难，容量与 SOH 学习更要依赖完整充放与 Q<sub>max</sub> 学习，不能只靠平台区电压。 </p><p> 验证寿命预测不能只报 MAPE。至少要回答：留出验证是按电芯还是按时间切分？训练与测试的温度、倍率、SOC 区间是否覆盖目标应用？在预测发出时（例如第 300 周期）与真实 EOL 已知后，误差如何分布？区间覆盖率是否接近名义值？对“早期外推”这种高风险用法，应单独给出从不同观测窗口发出的预测误差曲线（如本文表 1 的 300 与 600 周期对照），让用户知道“什么时候的预测可以信到什么程度”。最后，寿命预测的结论要能回写到保修策略、BMS 的 SOH 上报、维护阈值与梯次利用分选规则里，并在现场返回数据回来时复核与再训练。 </p><h2 id="失效反例-用-300-周期外推-2-000-周期-量产一年后集中返修" tabindex="-1">失效反例：用 300 周期外推 2,000 周期，量产一年后集中返修 <a class="header-anchor" href="#失效反例-用-300-周期外推-2-000-周期-量产一年后集中返修" aria-label="Permalink to &quot;失效反例：用 300 周期外推 2,000 周期，量产一年后集中返修&quot;">​</a></h2><p><strong>现象：</strong>某电池包项目用 40 颗电芯做了 300 周期循环，容量衰减近似线性，按线性斜率外推 EOL（80% SOH）在 1,900 周期左右，于是对外承诺“2,000 周期寿命”、保修按 1,500 周期设计。量产约一年后，高温区域用户集中反馈续航骤降，售后拆包发现大量电芯容量已低于 80%，循环数集中在 700~900 周期。<strong>根因：</strong>第一，试验只做到 300 周期，未覆盖膝点，线性外推天然高估；第二，试验温度为常温，实际电池包在高温环境与快充下老化加速，膝点提前；第三，报告只报拟合 R²，没有给区间与外部验证；第四，早期内阻上升趋势在试验数据里已经可见，但未被当作预警特征。<strong>验证：</strong>调取售后 BMS 日志中的容量学习与内阻趋势，重算实际 EOL 分布，中位约 820 周期；把试验数据延长到 900 周期并加入 45 ℃ 与 1C 快充条件后，膝点如预期提前；用第 350 周期的内阻相对增量回溯，能提前识别出高风险电芯群体。<strong>对策：</strong>寿命预测必须覆盖膝点或明确标注不能外推；按应用温度/倍率矩阵做加速循环；保修按 P10 而不是中位设计；把在线容量与内阻趋势纳入预警与再校准；对客户承诺写清适用温度、倍率、SOC 窗口与充电策略，而非只写“2,000 次”。 </p><div class="callout warn"><div class="callout-title">四个不要</div><ul><li><strong>不要用未覆盖膝点的数据外推全生命周期寿命。</strong>线性拟合得好，只说明局部线性；膝点后的加速不会自动出现在早期斜率里。</li><li><strong>不要把生成式拟合的 Demo 精度当承诺。</strong>模型形式正确、数据覆盖膝点时才能接近；真实电芯的机理与工况更复杂。</li><li><strong>不要把容量 SOH 当全部健康状态。</strong>内阻、效率、温升、膨胀可能先到限；EOL 定义必须与用途一致。</li><li><strong>不要忽略工况混淆与数据泄漏。</strong>温度/倍率变化会被误当老化；全生命周期特征回测会给出虚高精度。</li></ul></div><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先定义 SOH 与 EOL。</b>明确用容量、内阻、能量还是组合定义；写清测试温度、倍率、截止电压、SOC 窗口与静置条件，避免“同一词不同含义”。</li><li><b>按应用工况做循环矩阵。</b>至少覆盖常温/高温、常用倍率/快充与关键 SOC 区间；试验要持续到看到膝点，或在报告中明确“未观测到膝点，不能外推”。</li><li><b>把候选特征标准化。</b>DCIR 固定 SOC/温度/脉冲条件；库仑效率用高精度测量；IC 曲线统一倍率；记录工况标签以便分层。</li><li><b>用时间/电芯切分做留出验证。</b>在多个观测窗口（如 300、600、800 周期）分别发出预测，报告误差分布与区间覆盖率，而不是只在全生命周期上拟合。</li><li><b>给区间并按用途取分位。</b>保修与安全按低分位设计；备件与梯次利用可看中位与分布；区间要包含模型形式与参数不确定性。</li><li><b>在线更新并分离工况与老化。</b>用 Q<sub>max</sub>/静置锚点/DCIR 更新；对温度与倍率做归一化；定期用标准工况参考测试校准在线估计。</li><li><b>建立早期预警。</b>把内阻趋势、库仑效率、恒压阶段时长等纳入监控；异常加速时触发降额、复测或售后排查，而不是等容量穿线。</li><li><b>把预测写回业务闭环。</b>保修条款、BMS 上报、维护阈值与梯次分选规则引用同一套定义；现场返回数据回来时复核并更新模型。</li></ol><div class="callout tip"><div class="callout-title">给项目负责人的一句话</div><p> 当有人拿着一张“循环 300 次、线性外推 2,000 次”的 PPT 来要寿命承诺时，先问三个问题：膝点在哪、试验覆盖了什么温度与倍率、预测区间和低分位是多少。三个问题答不上来，这不是寿命预测，只是把早期斜率延长画到未来。 </p></div><p> 想继续深入，SOH 与 SOC 的耦合、Q<sub>max</sub> 学习与 OCV 锚点见<a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>，老化参数辨识见<a href="/gaugegas/05-application/05-battery-model.html">电池模型与参数辨识</a>；SOC 算法对比 Demo 见<a href="/gaugegas/05-application/10-soc-algorithm-demo.html">SOC 算法对比 Demo</a>；把 SOH 写入固件与工具链见<a href="/gaugegas/05-application/09-firmware-tools.html">固件与工具链</a>；系统级寿命数据与报告可对照<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 36 颗电芯、衰减系数、膝点分布（内阻膝点均值 280 周期、容量膝点约晚 90 周期）、容量/内阻生成式、EOL 80% 定义、EOL 中位 808 周期、各项误差与相关系数均为构造算例（D 级），不代表任何实际电芯、化学体系、电池包或厂商的循环寿命与预测精度。真实 SOH 与寿命预测须以本产品的循环/存储试验、工况矩阵、电芯规格与应用数据验证；模型与特征的有效性随化学体系、温度、倍率与使用窗口变化。截至 2026-12 的公开资料如下，具体以原厂数据手册、现行标准与原始论文为准。 </p><ol><li>Plett, G. L., <em>Battery Management Systems, Volume I: Battery Modeling</em> 与 <em>Volume II: Equivalent-Circuit Methods</em>, Artech House, 2015（电池建模、SOC/SOH 估计、参数辨识与寿命管理的系统教材）。（来源等级 C）</li><li>Plett, G. L., “Extended Kalman filtering for battery management systems of LiPB-based HEV battery packs: Part 2. Modeling and identification,” <em>Journal of Power Sources</em>, 134(2), 262–276, 2004（电池状态估计与参数辨识的经典论文）。（来源等级 C）</li><li>Wang, J., Liu, P., Hicks-Garner, J., et al., “Cycle-life model for graphite-LiFePO<sub>4</sub> cells,” <em>Journal of Power Sources</em>, 196(8), 3942–3948, 2011（循环寿命幂律/老化模型与温度、倍率影响的代表性公开研究；具体系数不适用于其他电芯）。（来源等级 C）</li><li>Hu, X., Li, S. &amp; Peng, H., “A comparative study of equivalent circuit models for Li-ion batteries,” <em>Journal of Power Sources</em>, 198, 359–367, 2012（等效电路模型阶数与精度的对比研究）。（来源等级 C）</li><li>IEC 62660-1:2018, <em>Secondary lithium-ion cells for the propulsion of electric road vehicles — Part 1: Performance testing</em>（车用锂离子电芯性能与容量测试的通用试验框架；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>USABC, <em>Electric Vehicle Battery Test Procedures Manual</em>（车用电池测试与寿命/功率评估的公开试验手册；版本以发布方最新版本为准）。（来源等级 B；行业测试手册）</li><li>本库 <a href="/gaugegas/05-application/01-theory.html">电量计理论基础</a>、<a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>、<a href="/gaugegas/05-application/05-battery-model.html">电池模型与参数辨识</a>、<a href="/gaugegas/05-application/10-soc-algorithm-demo.html">SOC 算法对比 Demo</a> 与 <a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,42)])])}const g=e(r,[["render",a]]);export{m as __pageData,g as default};
