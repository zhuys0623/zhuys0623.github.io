import{_ as a,o as e,c as n,a6 as s}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"PAT 与统计异常值筛选：把“参数合格但异常”的单颗挑出来","description":"规格限只判是否在范围内，分布尾部的异常件却可能“合格却早衰”。本文讲清 AEC-Q001/Q002 的静态、动态与空间 PAT、中位数/MAD 稳健限、k 值与多参数误杀复利，并用 Python 蒙特卡洛对比批次漂移下静态与动态 PAT 的误杀和逃逸。","frontmatter":{"title":"PAT 与统计异常值筛选：把“参数合格但异常”的单颗挑出来","description":"规格限只判是否在范围内，分布尾部的异常件却可能“合格却早衰”。本文讲清 AEC-Q001/Q002 的静态、动态与空间 PAT、中位数/MAD 稳健限、k 值与多参数误杀复利，并用 Python 蒙特卡洛对比批次漂移下静态与动态 PAT 的误杀和逃逸。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/03-test/12-pat-outlier-screening.md","filePath":"gaugegas/03-test/12-pat-outlier-screening.md","lastUpdated":1798321525000}'),i={name:"gaugegas/03-test/12-pat-outlier-screening.md"};function o(d,t,l,r,P,A){return e(),n("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">GaugeGas · 03 测试与量产 · PAT 与统计异常值筛选</div><h1>PAT 与统计异常值筛选：把“参数合格但异常”的单颗挑出来</h1><p class="doc-lead"> 规格限只回答“在不在范围内”，却不回答“是不是和同批芯片长得一样”。参数落在规格内、但远离主分布尾部的单颗，可能在客户端早衰或异常；PAT（Part Average Testing）用中位数与 MAD 设稳健限，把这类异常件提前挑出。本页讲清静态、动态与空间 PAT、k 值的误杀与逃逸权衡，并用 Python 蒙特卡洛对比批次漂移下的表现。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-TEST-12</span><span class="chip">维度：测试与量产 · PAT / 异常值筛选 / DPPM</span><span class="chip">适用：测试 / 质量 / 产品 / AE / 数据分析</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 一颗电量计在 FT 的电压、电流、温度与基准项全部落在规格内，是否就是“好片”？规格限通常比工艺分布宽 4~6σ，但在分布尾部仍有一小群“看起来合格”的芯片：它们的失调、增益、温漂或线性度与主群体明显不同，可能是局部工艺缺陷、封装应力、匹配失配或测试接触的早期信号。这些芯片在标准条件下刚好不超限，到了客户的高低温、长时工作或不同主机时序里就可能出问题。 </p><p> PAT 的思路是：不只和规格比，还要和<strong>同一批、同一片、同一邻域的其它芯片</strong>比。AEC-Q001 给出 PAT 方法指南，AEC-Q002 提供统计良率分析（SYL/SBL）框架。本页与<a href="/gaugegas/03-test/07-yield-data.html">量产良率与数据分析</a>、<a href="/gaugegas/03-test/04-program-hardware.html">测试程序、硬件与相关性</a>、<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>配合阅读。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> PAT 不是“把规格收紧一点”，而是用同批分布做异常检测：静态 PAT 用多批历史数据定限，动态 PAT 每 lot/wafer 重算。k 值不是越小越好：单参数看 k=3.0 最省成本，但 20 个独立参数复利后整颗误杀会超过 5%；k=4.0~4.5 才落到 0.03% 量级。批次均值漂移时，静态 PAT 误杀上升（k=4.0 达 267 PPM），动态 PAT 降到 50 PPM，却会放过部分绝对偏移件；通常要三层并用。 </p></div><h2 id="为什么规格合格还不够-分布尾部的风险" tabindex="-1">为什么规格合格还不够：分布尾部的风险 <a class="header-anchor" href="#为什么规格合格还不够-分布尾部的风险" aria-label="Permalink to &quot;为什么规格合格还不够：分布尾部的风险&quot;">​</a></h2><p> 规格限（spec limit）由产品与客户要求决定，通常对应设计余量、测试不确定度与工艺能力；它保证“这颗芯片在 datasheet 条件下能用”，却不会告诉你参数是否离群。举例说，一颗芯片电流通道失调在 ±12 µV 规格内，但同批中位数是 +1 µV、MAD 换算 σ 约 4 µV；某颗读到 +11 µV，虽在规格内，却离主分布约 2.5σ，结合高温漂移后可能超限。PAT 就是把这种“规格内但异常”的芯片挑出来。 </p><p> 异常件来源很多：晶圆边缘的工艺梯度、局部注入/刻蚀不均、MIM 电容或电阻的匹配偏差、封装应力、测试座接触，甚至机台局部异常。它们可能只是良率损失，也可能是客户端早衰的前兆。PAT 把质量关口从“是否超规格”推进到“是否偏离群体”，降低测试逃逸（test escape）与 DPPM；代价是误杀（overkill）——把尾部好片也判掉。真正的 PAT 设计，是在误杀与逃逸之间按成本与客户要求取平衡。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 规格限与三类 PAT 的对比（示例；具体做法按 AEC-Q001/Q002、客户要求与产品分布确定）</caption><thead><tr><th>方法</th><th>限值怎么定</th><th>擅长抓</th><th>主要风险</th><th>典型用途</th></tr></thead><tbody><tr><td>规格限</td><td>datasheet / 设计余量 / 测试不确定度</td><td>明确超规格的坏片</td><td>分布尾部“合格却异常”逃逸</td><td>所有测试项的最终判据</td></tr><tr><td>静态 PAT（SPAT）</td><td>多 lot 历史数据的中位数 ± k×MAD（或等效稳健 σ）</td><td>相对历史基线的异常件、批次整体漂移</td><td>批次均值漂移时误杀上升；历史数据过时</td><td>产品级固定限值，跨 lot 比较</td></tr><tr><td>动态 PAT（DPAT）</td><td>每 lot / 每 wafer 重新计算中位数与 MAD</td><td>批内异常件，适应批次波动</td><td>整批漂移时跟着漂；绝对偏移件可能放过</td><td>批内筛查、减少批次漂移误杀</td></tr><tr><td>空间 PAT（GPAT）</td><td>按 wafer 坐标与邻域（相邻 die/环）比较</td><td>局部异常、边缘/缺陷簇、邻域孤点</td><td>需要坐标与邻域定义；可能连带误杀邻域</td><td>CP/EWS 阶段，配合 wafer map</td></tr><tr><td>统计良率分析（SYA）</td><td>SYL/SBL：统计良率限与统计 bin 限（AEC-Q002）</td><td>批次良率异常、bin 占比异常</td><td>样本与基线要稳定；不能替代参数 PAT</td><td>批次放行与异常预警</td></tr></tbody></table></div><h2 id="稳健统计-中位数、mad-与-k-值" tabindex="-1">稳健统计：中位数、MAD 与 k 值 <a class="header-anchor" href="#稳健统计-中位数、mad-与-k-值" aria-label="Permalink to &quot;稳健统计：中位数、MAD 与 k 值&quot;">​</a></h2><p> PAT 的统计量通常用<strong>中位数（median）</strong>与<strong>中位数绝对偏差（MAD）</strong>：MAD = median(|xᵢ − median(x)|)，再乘以 1.4826 得到与正态标准差可比的一致估计。不用均值与标准差，是因为它们对异常值敏感：一小群离群点会把均值和 σ 拉大，反而掩盖自己。但“1.4826 换算成正态 σ”的假设在偏态或重尾分布上并不成立，实际 k 值、MAD 换算与限值方向要按分布形态验证，必要时用分位数或变换。 </p><p> k 值是核心权衡：k 小，异常件抓得多，但主分布尾部被误杀；k 大，误杀少，却放过离群件。AEC-Q001 是方法指南，不规定唯一 k；有的用 k≈6，有的用 k≈4.5，也有按 Cpk、规格宽度与历史失效率推导的做法。另一个常被忽略的因素是<strong>多参数复利</strong>：一颗芯片有几十个参数，每个都做 PAT；若单参数误杀 0.29%（k=3.0 的 2,900 PPM），20 个独立参数后整颗误杀约 5.6%，直接吃掉良率。因此 k 不能只按“单参数成本最低”来取。 </p><p> 静态与动态 PAT 各有边界。静态 PAT 基于历史多 lot 分布，能发现整批漂移，但均值正常漂移 0.4σ 时，固定限值会大面积误杀正常片尾部；动态 PAT 每 lot 重估中心与 MAD，能适应批次波动、降低误杀，却会跟着漂移走，放走“绝对偏移但和本批一致”的件；空间 PAT 看 wafer 邻域，能发现局部异常或边缘簇，也可能连带误杀。成熟做法是三层并用：规格限为底、静态抓历史异常、动态/空间抓批内与局部异常，再配合 SYL/SBL 做批次预警。 </p><h2 id="可运行-demo-k-值、静态-动态-pat-与多参数误杀" tabindex="-1">可运行 Demo：k 值、静态/动态 PAT 与多参数误杀 <a class="header-anchor" href="#可运行-demo-k-值、静态-动态-pat-与多参数误杀" aria-label="Permalink to &quot;可运行 Demo：k 值、静态/动态 PAT 与多参数误杀&quot;">​</a></h2><p> 下面这个 Python 蒙特卡洛模拟每批 60,000 颗：主分布 N(0,1)，混入 0.5% 的异常子群 N(5.0,0.7)，规格 ±6.0；PAT 用中位数 ± k×1.4826×MAD。表 1 扫描 k 值，统计误杀与规格内异常逃逸；表 2 让批次均值整体漂到 +0.4σ，对比静态限与动态限；表 3 把单参数误杀按 20 个独立参数复利，计算整颗误杀率。随机种子固定，成本参数为构造值。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;统计异常值筛选（PAT/SOS）的 k 值、误杀与逃逸（构造蒙特卡洛）。
主分布 N(0,1)，混入 0.5% 异常子群 N(5.0,0.7)，规格 ±6.0；
PAT 用 median ± k×1.4826×MAD；比较静态（基线 lot 定限）与动态（每 lot 重算）。&quot;&quot;&quot;
import random
import statistics as st
N = 60000
FO, MU, SO, SPEC = 0.005, 5.0, 0.7, 6.0
C_OVER, C_ESC = 2.0, 180.0     # 误杀一颗的直接成本、一次现场失效成本（USD）
SEED = 20261226
def make_lot(seed, shift=0.0, fo=FO):
    rng = random.Random(seed)
    vals, lab = [], []
    for _ in range(N):
        if rng.random() &lt; fo:
            vals.append(rng.gauss(MU + shift, SO))
            lab.append(1)
        else:
            vals.append(rng.gauss(shift, 1.0))
            lab.append(0)
    return vals, lab
def robust(vals):
    med = st.median(vals)
    mad = st.median([abs(v - med) for v in vals])
    return med, 1.4826 * mad
def evaluate(vals, lab, med, sig, k):
    hi = med + k * sig
    over = sum(1 for v, l in zip(vals, lab) if l == 0 and abs(v - med) &gt; k * sig)
    esc = sum(1 for v, l in zip(vals, lab) if l == 1 and abs(v - med) &lt;= k * sig and abs(v) &lt;= SPEC)
    gone = sum(1 for v, l in zip(vals, lab) if l == 1 and abs(v) &gt; SPEC)   # 规格已拦下的
    return hi, over / N * 1e6, esc / N * 1e6, gone / N * 1e6
base_v, base_l = make_lot(SEED)
bmed, bsig = robust(base_v)
print(&quot;== 表 1 · 基线 lot：规格 ±6.0 与不同 k 的 PAT（动态，60000 颗/批）==&quot;)
print(f&quot;稳健中心={bmed:+.3f}，稳健σ={bsig:.3f}；异常子群 0.5%，规格漏放的异常数（无 PAT）=&quot;
      f&quot;{sum(1 for v,l in zip(base_v,base_l) if l==1 and abs(v)&lt;=SPEC)/N*1e6:.0f} PPM&quot;)
print(f&quot;{&#39;方案&#39;:&lt;12}{&#39;上限&#39;:&gt;7}{&#39;误杀/PPM&#39;:&gt;10}{&#39;逃逸/PPM&#39;:&gt;10}{&#39;规格拦截/PPM&#39;:&gt;13}{&#39;质量成本/百万$&#39;:&gt;15}&quot;)
spec_over = 0
spec_esc = sum(1 for v, l in zip(base_v, base_l) if l == 1 and abs(v) &lt;= SPEC) / N * 1e6
spec_gone = sum(1 for v, l in zip(base_v, base_l) if l == 1 and abs(v) &gt; SPEC) / N * 1e6
print(f&quot;{&#39;仅规格&#39;:&lt;12}{&#39;±6.00&#39;:&gt;7}{0.0:&gt;10.0f}{spec_esc:&gt;10.0f}{spec_gone:&gt;13.0f}{spec_esc*C_ESC/1e6:&gt;15,.2f}&quot;)
best = None
for k in (3.0, 3.5, 4.0, 4.5, 5.0, 5.5, 6.0):
    hi, over, esc, gone = evaluate(base_v, base_l, bmed, bsig, k)
    cost = (over * C_OVER + esc * C_ESC) / 1e6
    print(f&quot;{&#39;PAT k=&#39;+str(k):&lt;12}{hi:&gt;7.2f}{over:&gt;10.0f}{esc:&gt;10.0f}{gone:&gt;13.0f}{cost:&gt;15,.2f}&quot;)
    if best is None or cost &lt; best[0]:
        best = (cost, k)
print(f&quot;基线 lot 上质量成本最低的 k = {best[1]}（{best[0]:,.2f} 美元/百万颗）。&quot;)
print(&quot;== 表 2 · 批次均值漂到 +0.4σ：静态 PAT 与动态 PAT 的误杀（60000 颗/批）==&quot;)
shift_v, shift_l = make_lot(SEED + 1, shift=0.4)
smed, ssig = robust(shift_v)
print(f&quot;漂移 lot 的稳健中心={smed:+.3f}，稳健σ={ssig:.3f}；按基线 lot 定的静态限与漂移 lot 的实测中心相差 {smed-bmed:+.3f}σ。&quot;)
print(f&quot;{&#39;k&#39;:&gt;4}{&#39;静态误杀/PPM&#39;:&gt;14}{&#39;静态逃逸/PPM&#39;:&gt;14}{&#39;动态误杀/PPM&#39;:&gt;14}{&#39;动态逃逸/PPM&#39;:&gt;14}&quot;)
for k in (3.5, 4.0, 4.5, 5.0):
    hi_s, over_s, esc_s, _ = evaluate(shift_v, shift_l, bmed, bsig, k)
    hi_d, over_d, esc_d, _ = evaluate(shift_v, shift_l, smed, ssig, k)
    print(f&quot;{k:&gt;4}{over_s:&gt;14.0f}{esc_s:&gt;14.0f}{over_d:&gt;14.0f}{esc_d:&gt;14.0f}&quot;)
print(&quot;== 表 3 · 多参数误杀的复利：20 个独立参数都做 PAT 时的整颗误杀率 ==&quot;)
print(f&quot;{&#39;k&#39;:&gt;4}{&#39;单参数误杀/PPM&#39;:&gt;16}{&#39;整颗误杀（20参数）&#39;:&gt;20}&quot;)
for k in (3.0, 3.5, 4.0, 4.5):
    _, over, _, _ = evaluate(base_v, base_l, bmed, bsig, k)
    any_over = 1 - (1 - over / 1e6) ** 20
    print(f&quot;{k:&gt;4}{over:&gt;16.0f}{any_over*100:&gt;19.2f}%&quot;)
print(&quot;单参数看 k=3.0 最省，但 20 个参数复利后整颗误杀超过 5%；k=4.0~4.5 才落到 0.03% 量级。&quot;)
print(&quot;结论：k 越小越能抓异常，但静态限在批次漂移时误杀迅速上升；动态 PAT 每 lot 重估中心与尺度，&quot;)
print(&quot;      再用 k=4.0~4.5 与空间邻域规则兜底。AEC-Q001 是方法指南，不规定一个万能 k；&quot;)
print(&quot;      实际 k 必须用本产品的分布、漂移、误杀成本与客户协议联合确定。&quot;)</code></pre><p> 保存为 <code>pat_screening.py</code> 后执行 <code>python pat_screening.py</code>。本机输出如下： </p><pre><code>== 表 1 · 基线 lot：规格 ±6.0 与不同 k 的 PAT（动态，60000 颗/批）==
稳健中心=-0.002，稳健σ=1.007；异常子群 0.5%，规格漏放的异常数（无 PAT）=4867 PPM
方案               上限    误杀/PPM    逃逸/PPM     规格拦截/PPM       质量成本/百万$
仅规格           ±6.00         0      4867          517           0.88
PAT k=3.0      3.02      2900         0          517           0.01
PAT k=3.5      3.52       383        83          517           0.02
PAT k=4.0      4.02        17       450          517           0.08
PAT k=4.5      4.53        17      1550          517           0.28
PAT k=5.0      5.03         0      2733          517           0.49
PAT k=5.5      5.53         0      4167          517           0.75
PAT k=6.0      6.04         0      4867          517           0.88
基线 lot 上质量成本最低的 k = 3.0（0.01 美元/百万颗）。
== 表 2 · 批次均值漂到 +0.4σ：静态 PAT 与动态 PAT 的误杀（60000 颗/批）==
漂移 lot 的稳健中心=+0.399，稳健σ=1.006；按基线 lot 定的静态限与漂移 lot 的实测中心相差 +0.402σ。
   k      静态误杀/PPM      静态逃逸/PPM      动态误杀/PPM      动态逃逸/PPM
 3.5           967            17           467            83
 4.0           267           117            50           333
 4.5             0           433             0          1117
 5.0             0          1483             0          2483
== 表 3 · 多参数误杀的复利：20 个独立参数都做 PAT 时的整颗误杀率 ==
   k       单参数误杀/PPM          整颗误杀（20参数）
 3.0            2900               5.64%
 3.5             383               0.76%
 4.0              17               0.03%
 4.5              17               0.03%
单参数看 k=3.0 最省，但 20 个参数复利后整颗误杀超过 5%；k=4.0~4.5 才落到 0.03% 量级。
结论：k 越小越能抓异常，但静态限在批次漂移时误杀迅速上升；动态 PAT 每 lot 重估中心与尺度，
      再用 k=4.0~4.5 与空间邻域规则兜底。AEC-Q001 是方法指南，不规定一个万能 k；
      实际 k 必须用本产品的分布、漂移、误杀成本与客户协议联合确定。</code></pre><p> 先看表 1：仅用规格 ±6.0 时，0.5% 的异常子群里仍有约 4,867 PPM 落在规格内、逃到客户端，这些“合格但异常”的件就是 PAT 要抓的对象。k=4.0 时误杀约 17 PPM、逃逸 450 PPM、质量成本约 0.08 美元/百万颗；k=3.0 虽把逃逸压到 0，误杀却达 2,900 PPM——单参数看质量成本最低，实际上是用大量好片良率换极低逃逸。 </p><p> 表 3 解开了这个矛盾：一颗电量计有几十个参数，若 20 个独立参数都用 k=3.0，整颗误杀 1−(1−0.0029)²⁰≈5.64%；k=4.0~4.5 时只有约 0.03%。因此“单参数最优 k=3.0”不能照搬，实际 k 要在多参数复利、分布非正态、客户零缺陷要求与误杀成本之间折中。表 1 的成本模型也说明：逃逸代价极高、误杀代价极低时，单参数会倾向更小 k；但多参数一乘，答案就变了。 </p><p> 表 2 是批次漂移的教训。基线 lot 上 k=4.0 只有 17 PPM 误杀；当 lot 均值漂到 +0.4σ 时，静态限误杀升到 267 PPM，动态 PAT 只有 50 PPM。可是动态 PAT 的逃逸从 117 PPM 升到 333 PPM：它跟着批次均值移动，放过了“相对本批正常、绝对偏移”的件。静态抓绝对漂移、动态抓批内异常、空间 PAT 抓局部/边缘，再加规格限与 SYL/SBL，才是完整防线。 </p><h2 id="把-pat-放进量产流程-规格限、guardband-与成本" tabindex="-1">把 PAT 放进量产流程：规格限、guardband 与成本 <a class="header-anchor" href="#把-pat-放进量产流程-规格限、guardband-与成本" aria-label="Permalink to &quot;把 PAT 放进量产流程：规格限、guardband 与成本&quot;">​</a></h2><p> PAT 不能替代规格限，也不能替代 guardband。规格限是最终判据；guardband 给测量不确定度与温漂留余量；PAT 是“相对群体”的异常检测。顺序应是：先确保规格与 guardband 合理，再为关键参数设置静态/动态 PAT 限值；不要把 PAT 当作“偷偷收紧规格”的手段。PAT 限值应写入测试程序版本、与 bin 定义绑定，并有变更记录。 </p><p> 成本上，PAT 增加误杀（好片被判异常）与测试/数据开销（动态 PAT 要按 lot 计算中位数/MAD，空间 PAT 要存坐标并做邻域统计）。收益是降低测试逃逸与客户端 DPPM，更早发现批次漂移。对消费级产品，PAT 可只用于少数关键参数（失调、增益、温漂、休眠电流）；对车规，客户可能要求更多参数做静态/动态 PAT，并按 AEC-Q001 存档方法说明。无论哪种，都应用历史数据估计“误杀率—逃逸率”曲线，而不是照抄 k 值。 </p><div class="table-wrap"><table class="data"><caption>表 2 · PAT 方案设计要素与落地检查（示例；k 值、样本量与处置规则须按产品、客户与 AEC-Q001/Q002 确定）</caption><thead><tr><th>要素</th><th>做法</th><th>要回答的问题</th><th>证据</th></tr></thead><tbody><tr><td>参数选择</td><td>按 Cpk、失效率、客户要求与失效模式选关键参数</td><td>哪些参数做 PAT？哪些只做规格/guardband？</td><td>参数清单、Cpk、历史失效关联</td></tr><tr><td>静态限</td><td>多 lot 历史数据定限；保留版本与有效期</td><td>用了哪些 lot？多久复审？工艺变更后是否重算？</td><td>SPAT 限值表、版本、复审记录</td></tr><tr><td>动态限</td><td>每 lot/wafer 重算；样本量下限</td><td>样本够不够估 MAD？小样本如何防抖？</td><td>DPAT 规则、最小样本、回退策略</td></tr><tr><td>k 与多参数</td><td>按单参数 + 多参数复利 + 成本模型确定</td><td>20 个参数联合误杀多少？客户能否接受？</td><td>误杀/逃逸模拟、良率与 DPPM 预测</td></tr><tr><td>bin 与处置</td><td>PAT 失败落独立 bin，保留原始值与限值</td><td>是报废、复测、降档还是 FA？</td><td>bin 定义、复测记录、FA 与 8D</td></tr><tr><td>批次监控</td><td>SYL/SBL、lot 均值/σ 趋势、PAT 命中率趋势</td><td>漂移是工艺还是测试？何时停线？</td><td>SYA 报表、SPC、异常处置记录</td></tr></tbody></table></div><h2 id="失效反例-静态-pat-遇到批次均值漂移-误杀与漏放同时发生" tabindex="-1">失效反例：静态 PAT 遇到批次均值漂移，误杀与漏放同时发生 <a class="header-anchor" href="#失效反例-静态-pat-遇到批次均值漂移-误杀与漏放同时发生" aria-label="Permalink to &quot;失效反例：静态 PAT 遇到批次均值漂移，误杀与漏放同时发生&quot;">​</a></h2><p><strong>现象：</strong>某量产线按基线 lot 定静态 PAT 限（k=4.0），误杀率稳定在十几 PPM。后来某晶圆批次因注入/退火微调，整体均值漂了约 +0.4σ；多数芯片规格合格，却被静态 PAT 大量判异常，误杀升到约 267 PPM。同期另一类“跟着整批漂移、相对本批正常”的异常件被动态 PAT 放行，客户端出现温漂投诉。<strong>根因：</strong>只用静态 PAT，没有动态/空间 PAT 与批次均值 SPC 预警；工艺变更后也未重审 SPAT。<strong>验证：</strong>按 lot 看均值/MAD 趋势，对比静态/动态 bin 与客户端失效件参数，看到“静态误杀、动态漏放”并存。<strong>对策：</strong>静态+动态+空间三层并用；lot 均值/σ 设 SPC 预警；工艺变更后重估 SPAT；PAT 失败落独立 bin；客户端失效件回查 PAT 记录。案例为构造，但该现象很典型。 </p><div class="callout warn"><div class="callout-title">四个常见误区</div><ul><li><strong>“PAT 就是把规格限收严一点。”</strong>PAT 是相对同批/历史群体的异常检测，不是规格的替代；规格、guardband 与 PAT 各司其职。</li><li><strong>“k 越小越安全。”</strong>单参数看 k=3 很便宜，但多参数复利后误杀可超过 5%；k 要结合参数数、分布与成本。</li><li><strong>“动态 PAT 可以完全替代静态。”</strong>动态限会跟着批次漂移移动，放过绝对偏移的件；静态抓漂移、动态抓批内，需并用。</li><li><strong>“PAT 失败就是坏片。”</strong>PAT 命中要保留原始数据、区分误杀与真异常；未经验证就报废，会损失良率并掩盖工艺问题。</li></ul></div><h2 id="pat-导入与监控清单" tabindex="-1">PAT 导入与监控清单 <a class="header-anchor" href="#pat-导入与监控清单" aria-label="Permalink to &quot;PAT 导入与监控清单&quot;">​</a></h2><ol class="steps"><li><b>先做分布与失效关联。</b>按参数画分布、Cpk 与失效模式，确认哪些参数值得做 PAT；不要一刀切。</li><li><b>选统计量与限值。</b>默认 median ± k×1.4826×MAD；偏态/重尾分布用分位数或变换验证，记录依据。</li><li><b>并行上线静态、动态与空间 PAT。</b>静态抓历史/批次漂移，动态抓批内异常，空间抓邻域与边缘；明确优先级与合并规则。</li><li><b>按多参数复利选 k。</b>用历史数据模拟单参数与整颗误杀、逃逸；把误杀、现场失效成本与客户要求放进决策。</li><li><b>定义 bin 与处置。</b>PAT 失败落独立 bin，保留原始值、限值、lot/wafer 坐标与条件；定复测、降档、报废或 FA 规则。</li><li><b>做批次监控与限值复审。</b>对 lot 均值、σ 与 PAT 命中率设 SPC 预警；工艺变更或客户要求变化时重估限值。</li><li><b>验证收益与留档。</b>对比上线前后的逃逸、DPPM、误杀与 FA；记录 AEC-Q001/Q002 对应做法、样本、统计量与变更。</li></ol><div class="callout tip"><div class="callout-title">给质量与测试负责人的一句话</div><p> PAT 不是“再收一点规格”，而是用分布的眼睛看单颗：静态看漂移、动态看批内、空间看邻域。把误杀与逃逸放在同一张成本表里，用多参数复利来选 k；否则你抓到的可能是好片，放过的才是真异常。 </p></div><p> PAT 与良率、bin、SPC 的关系见<a href="/gaugegas/03-test/07-yield-data.html">量产良率与数据分析</a>；测试限值与 guardband 见<a href="/gaugegas/03-test/04-program-hardware.html">测试程序、硬件与相关性</a>；CP/FT 的 bin 与 wafer map 见<a href="/gaugegas/03-test/02-cp.html">CP 晶圆测试</a>、<a href="/gaugegas/03-test/03-ft.html">FT 成品测试</a>；AEC-Q100 的零缺陷与认证背景见<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>；异常件分析见<a href="/gaugegas/04-validation/05-failure-analysis.html">失效分析</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 60,000 颗/批、异常子群 0.5% 与 N(5.0,0.7)、规格 ±6.0、k 扫描、误杀/逃逸 PPM、质量成本 2/180 美元、静态/动态 PAT 数值及失效案例均为构造蒙特卡洛与教学示例（D 级），不代表任何产品、工艺或客户的真实分布、失效率与成本。AEC-Q001 是方法指南，不规定唯一的 k 或统计量；PAT 参数、限值、样本量、空间邻域与客户要求须按 AEC-Q001 Rev D、AEC-Q002 Rev B1、AEC-Q100 与客户协议，并结合多 lot 历史数据确定。真实参数可能偏态、重尾或漂移，须用实际数据重新拟合。 </p><ol><li>Automotive Electronics Council, AEC-Q001 Rev D, <em>Guidelines for Part Average Testing</em>, 2011（PAT 的静态、动态与空间方法指南；版本以 AEC 现行发布为准）。（来源等级 A）</li><li>Automotive Electronics Council, AEC-Q002 Rev B1, <em>Guidelines for Statistical Yield Analysis</em>, 2012（SYL/SBL 与统计良率分析；版本以 AEC 现行发布为准）。（来源等级 A）</li><li>AEC-Q100, <em>Failure Mechanism Based Stress Test Qualification for Integrated Circuits</em>；AEC-Q004, <em>Zero Defects Guideline</em>（车规零缺陷与统计筛选背景；版本以 AEC 现行发布为准）。（来源等级 A）</li><li>Rousseeuw, P. J. &amp; Croux, C., “Alternatives to the Median Absolute Deviation”, <em>Journal of the American Statistical Association</em>, 88(424), 1993（MAD 的一致估计与稳健统计）。（来源等级 C）</li><li>NIST/SEMATECH, <em>e-Handbook of Statistical Methods</em>（异常值、稳健统计与过程控制的公开参考）。（来源等级 B）</li><li>本库<a href="/gaugegas/03-test/07-yield-data.html">量产良率与数据分析</a>、<a href="/gaugegas/03-test/04-program-hardware.html">测试程序、硬件与相关性</a>、<a href="/gaugegas/03-test/06-reliability.html">可靠性认证</a>、<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,34)])])}const u=a(i,[["render",o]]);export{p as __pageData,u as default};
