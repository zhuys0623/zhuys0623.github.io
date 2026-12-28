import{_ as n,o as a,c as e,a6 as o}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"验证样本量与统计功效：从 SOC 误差置信区间到零失效接受数","description":"样本量不是拍 30 颗：它由规格、置信度、功效、方差与尾部分位决定。本文拆解均值置信区间、容差区间、零失效接受数与两组对比四类样本量算法，并用可运行 Python Demo 给出 30/60/100 颗的差别、30 颗零失效的真实上界与常见误算。","frontmatter":{"title":"验证样本量与统计功效：从 SOC 误差置信区间到零失效接受数","description":"样本量不是拍 30 颗：它由规格、置信度、功效、方差与尾部分位决定。本文拆解均值置信区间、容差区间、零失效接受数与两组对比四类样本量算法，并用可运行 Python Demo 给出 30/60/100 颗的差别、30 颗零失效的真实上界与常见误算。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/04-validation/12-sample-size-statistical-power.md","filePath":"gaugegas/04-validation/12-sample-size-statistical-power.md","lastUpdated":1798321525000}'),i={name:"gaugegas/04-validation/12-sample-size-statistical-power.md"};function s(r,t,d,l,p,h){return a(),e("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">GaugeGas · 04 验证与确认 · 样本量与统计功效</div><h1>验证样本量与统计功效：从 SOC 误差置信区间到零失效接受数</h1><p class="doc-lead"> 项目评审里最常见的一句是“先做 30 颗看看”。30 颗对均值精度可能刚好够，对失效率却几乎什么都证明不了：30 颗零失效的 95% 上界仍约 9.5%。样本量必须跟着问题走：问平均误差、问尾部分位、问零失效失效率，还是问两批差异？本页把四类算法、功效与常见误算讲清。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-VAL-12</span><span class="chip">维度：验证与确认 · 统计设计、样本量与功效</span><span class="chip">对象：验证计划 / 可靠性 / 质量与数据评审</span><span class="chip">主题：置信区间、零失效接受数、两组对比与功效</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 在<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>中，我们讲过“先问分布，再选指标”；在<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>中，样本量由试验分组与批次要求决定。本篇聚焦验证计划阶段的一个前置问题：<strong>为了回答某个具体问题，至少需要多少颗样机？</strong>样本量不是越多越好：过少会把“没看到差异”误当“没有差异”，过多则浪费样机、机时与预算。应在验证计划里先写清问题、统计模型、方差预估、判据与样本量依据，再开始测。 </p><p> 本页面向验证、可靠性与质量工程师。Demo 中的 SOC 误差标准差 0.60%、各项目标与模拟结果均为构造参数，不代表任何真实产品；真实样本量需用历史数据或预试验估计方差、效应量与失效率，并由统计师/质量负责人确认。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 同样 30 颗零失效：对均值可给出约 ±0.215% 的 95% 半宽（SD = 0.6%）；对失效率，95% 上界却高达约 9.5%（95,000 DPPM）。若真实不合格率为 1%，30 颗里至少出现 1 例的概率只有 26%，“30 颗全过”有 74% 的概率只是没抽到。精度、零失效、对比功效是三套不同的算法。 </p></div><h2 id="样本量先问-要回答哪个问题" tabindex="-1">样本量先问“要回答哪个问题” <a class="header-anchor" href="#样本量先问-要回答哪个问题" aria-label="Permalink to &quot;样本量先问“要回答哪个问题”&quot;">​</a></h2><p> 同一个“30 颗”在不同问题下含义完全不同。问“平均 SOC 误差是否在 ±0.25% 内”，样本量由标准差与目标半宽决定；问“第 5 百分位是否在规格内”，需要容差区间或分位估计；问“失效率是否低于 1000 DPPM”，在零失效情形下由置信度与目标上界决定；问“新算法是否比旧算法好 0.2%”，则要看两组标准差、显著性水平与功效。先定问题再选公式，才不会用“均值够准”回答“失效率可靠”。 </p><p> 还要事先定好：单侧还是双侧、置信度 90% 还是 95%、功效 80% 还是 90%、最小可检测差异是多少、是否允许中途查看。这些选择直接改变样本量；事后改口径（先测 30 颗、看到结果后再定单侧）会让置信度名义值失真。样本应来自能代表量产的批次与工况且相互独立；同一颗重复测 10 次是测量重复性，不是 10 颗样本。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 四类样本量问题：公式、输入与常见误用（来源等级 C；公式为正态/二项近似，精确值需按方法核实）</caption><thead><tr><th>问题</th><th>核心公式 / 方法</th><th>关键输入</th><th>常见误用</th></tr></thead><tbody><tr><td>均值精度</td><td><code>n ≥ (z<sub>1−α/2</sub> · s / E)<sup>2</sup></code></td><td>标准差 s、目标半宽 E、置信度</td><td>用目标规格当 E；忽略测量不确定度；用 z 代替 t</td></tr><tr><td>尾部 / 容差</td><td>正态容差区间或分位估计（如 95/95）</td><td>覆盖比例、置信度、s、目标分位</td><td>用均值区间冒充“覆盖 95% 个体”</td></tr><tr><td>零失效接受</td><td><code>n ≥ ln(1−C) / ln(1−p)</code> 或 <code>1−C<sup>1/n</sup></code></td><td>目标不合格率 p、置信度 C</td><td>把“未观察到”当“低于目标”；忽略暴露窗口</td></tr><tr><td>两组对比</td><td><code>n<sub>每组</sub> ≈ 2(z<sub>1−α/2</sub>+z<sub>1−β</sub>)<sup>2</sup>s<sup>2</sup> / Δ<sup>2</sup></code></td><td>效应量 Δ、标准差 s、α、功效 1−β</td><td>只算点估计；不报功效；多重比较不做校正</td></tr></tbody></table></div><h2 id="均值精度-置信区间要多窄-需要多少颗" tabindex="-1">均值精度：置信区间要多窄，需要多少颗 <a class="header-anchor" href="#均值精度-置信区间要多窄-需要多少颗" aria-label="Permalink to &quot;均值精度：置信区间要多窄，需要多少颗&quot;">​</a></h2><p> 若 SOC 误差近似正态、标准差为 s，则均值 95% 置信区间半宽约为 <code>1.96·s/√n</code>。Demo 取 s = 0.60% SOC：要把半宽压到 0.35%，需要 12 颗；0.30% 需 16 颗；0.25% 需 23 颗；0.20% 需 35 颗。反过来，30 颗能给出约 0.215% 的半宽，60 颗约 0.152%，100 颗约 0.118%。可见从 30 加到 100 只把半宽缩小约 45%，而成本增加三倍多；若 30 颗已满足目标，不必盲目加到 100——除非还要同时回答尾部、批次或对比问题。 </p><p> 这里的 s 应是<strong>样品间标准差</strong>，不是单台重复测量的标准差；测量重复性、温度波动与夹具差异会叠加进观测值。若测量不确定度与样品差异同量级，加样本的收益会被噪声吃掉；先把量测系统做稳。小样本应使用 t 分位：用 1.96 与样本标准差算区间，名义 95% 的覆盖率在 n = 10 时约 91.9%，n = 30 约 94.1%，n = 100 约 94.7%（见 Demo 表 5）；样本越少越不能用 z 代替 t。分布明显偏态或重尾时，改用 bootstrap 或分位方法并报告尾部分位。 </p><h2 id="零失效与比例-3-n-的真正含义" tabindex="-1">零失效与比例：3/n 的真正含义 <a class="header-anchor" href="#零失效与比例-3-n-的真正含义" aria-label="Permalink to &quot;零失效与比例：3/n 的真正含义&quot;">​</a></h2><p> 若真实不合格率为 p，n 台零失效的概率为 (1 − p)<sup>n</sup>。要使得在置信度 C 下 p 不超过目标，需 <code>n ≥ ln(1 − C) / ln(1 − p)</code>；小 p 时近似为 <code>n ≈ −ln(1 − C)/p</code>，这就是“3/n 规则”的来源（95% 置信约 3/n）。Demo 用精确式：目标 500 DPPM、95% 置信要 5,990 台零失效，90% 置信要 4,605 台，99% 要 9,209 台；目标 1,000 DPPM 时 95% 需 2,995 台。若已出现失效，则不能再套零失效公式，应改用精确二项区间或泊松区间。 </p><p> 更值得记住的是反过来：30 台零失效的 95% 上界是 9.50%（95,034 DPPM），90% 上界是 7.39%；100 台零失效的 95% 上界仍有 2.95%。如果真实不合格率是 1%，30 台里至少看到 1 例的概率只有 26.0%，100 台为 63.4%，230 台为 90.1%，299 台为 95.0%。这就是“30 颗全过”的脆弱之处：它很可能只是抽样没碰到，而不是产品真的低于 1%。可靠性验证因此要用足够样本、多个批次与适用应力，而不是用“30 颗没坏”来承诺低失效率。 </p><h2 id="对比验证-差异多小才看得见" tabindex="-1">对比验证：差异多小才看得见 <a class="header-anchor" href="#对比验证-差异多小才看得见" aria-label="Permalink to &quot;对比验证：差异多小才看得见&quot;">​</a></h2><p> 两组对比的样本量由效应量 Δ、标准差 s、显著性水平 α 与功效 1−β 共同决定。Demo 取 s = 0.60%、α = 0.05（双侧）：要检测 0.50% 的差异，每组 23 颗（80% 功效）或 31 颗（90% 功效）；检测 0.30% 要每组 63 或 85 颗；检测 0.20% 要每组 142 或 190 颗。换句话说，若只有 30 颗/组，能可靠检出的差异大约是 0.43%～0.50%；声称“新算法比旧算法好 0.2%”却只测 30 颗/组，大概率得到“不显著”，但这不能证明两者相同。 </p><p> 对比要注意三点：其一，配对设计（同一颗电芯、同一工况先后测两种算法）通常比独立两组更有效，因为能消掉样品间差异；其二，功效不足时“不显著”不等于“等效”，要证明等效应事先定等效界限并做等效性检验；其三，多个指标、工况与中途查看会增大假阳性，需预先指定主要终点或做多重比较校正。 </p><h2 id="可运行-demo-四类样本量对照" tabindex="-1">可运行 Demo：四类样本量对照 <a class="header-anchor" href="#可运行-demo-四类样本量对照" aria-label="Permalink to &quot;可运行 Demo：四类样本量对照&quot;">​</a></h2><p> 下面的 Python 只用标准库，计算四类样本量：均值置信区间半宽、零失效接受数、两组均值差对比所需样本量，并模拟“30 颗零失效”的上界、1% 真实失效率下看到至少 1 例的概率，以及用 z 区间在小样本下的实际覆盖率。它把“样本量—判据—风险”放在同一张输出里，便于在验证计划评审时直接引用。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;验证样本量与统计功效 Demo（构造参数，非实测）：
1) 均值 95% 置信区间达到目标半宽所需 n，以及 n=30/60/100 的实际半宽；
2) 连续 n 台零失效时，真实不合格率的置信上界；
3) 两组均值差对比中，每组所需样本量（正态近似、双侧 alpha=0.05）；
4) “30 颗零失效”在 1% 真实不合格率下看到至少 1 例的概率；
5) z 区间在小样本下的模拟覆盖率（10,000 次）。
&quot;&quot;&quot;
import math
import random
from statistics import NormalDist

N01 = NormalDist()
Z975 = N01.inv_cdf(0.975)
Z90 = N01.inv_cdf(0.90)
Z80 = N01.inv_cdf(0.80)
SD = 0.60  # 构造：SOC 误差的样品间标准差，单位 % SOC

print(&quot;== 表 1 · 均值精度：95% 置信区间目标半宽（SD=0.60% SOC；构造） ==&quot;)
print(&quot;目标半宽(±% SOC)   所需 n    n=30 实际    n=60 实际    n=100 实际&quot;)
for e in (0.35, 0.30, 0.25, 0.20):
    n = math.ceil((Z975 * SD / e) ** 2)
    print(f&quot;{e:&gt;13.2f}{n:&gt;10}{Z975 * SD / math.sqrt(30):&gt;13.3f}&quot;
          f&quot;{Z975 * SD / math.sqrt(60):&gt;13.3f}{Z975 * SD / math.sqrt(100):&gt;14.3f}&quot;)

print(&quot;\\n== 表 2 · 零失效接受数：连续 n 台零失效且真实不合格率 &lt;= 目标上界 ==\\n&quot;)
print(&quot;目标 DPPM   90% 置信 n   95% 置信 n&quot;)
for dppm in (250, 500, 1000):
    p = dppm / 1e6
    n90 = math.ceil(math.log(0.10) / math.log(1 - p))
    n95 = math.ceil(math.log(0.05) / math.log(1 - p))
    print(f&quot;{dppm:&gt;10}{n90:&gt;14}{n95:&gt;14}&quot;)

print(&quot;\\n== 表 3 · 两组均值差对比：每组所需样本量（SD=0.60，双侧 alpha=0.05；构造） ==&quot;)
print(&quot;差值 Δ(% SOC)   功效 80% n/组   功效 90% n/组&quot;)
for delta in (0.50, 0.30, 0.20):
    n80 = math.ceil(2 * (Z975 + Z80) ** 2 * SD ** 2 / delta ** 2)
    n90 = math.ceil(2 * (Z975 + Z90) ** 2 * SD ** 2 / delta ** 2)
    print(f&quot;{delta:&gt;14.2f}{n80:&gt;17}{n90:&gt;17}&quot;)

print(&quot;\\n== 表 4 · “30 颗零失效”到底证明了什么（构造） ==&quot;)
for n in (30, 100):
    up90 = 1 - 0.10 ** (1 / n)
    up95 = 1 - 0.05 ** (1 / n)
    print(f&quot;n={n:&gt;3} 零失效：真实不合格率的 90% 上界 {up90 * 100:.2f}%（{up90 * 1e6:.0f} DPPM），&quot;
          f&quot;95% 上界 {up95 * 100:.2f}%（{up95 * 1e6:.0f} DPPM）&quot;)
print(&quot;若真实不合格率 p=1%：&quot;)
for n in (30, 100, 230, 299):
    hit = 1 - 0.99 ** n
    print(f&quot;  n={n:&gt;3} 时看到至少 1 例失效的概率 {hit * 100:.1f}%（零失效“全过”被误认为合格的概率 {(1 - hit) * 100:.1f}%）&quot;)

print(&quot;\\n== 表 5 · 用 1.96 x 样本标准差构造区间的小样本覆盖率（10,000 次模拟） ==&quot;)
rng = random.Random(20261226)
for n in (10, 30, 100):
    cover = 0
    for _ in range(10000):
        xs = [rng.gauss(0.0, SD) for _ in range(n)]
        m = sum(xs) / n
        s = math.sqrt(sum((x - m) ** 2 for x in xs) / (n - 1))
        if abs(m) &lt;= Z975 * s / math.sqrt(n):
            cover += 1
    print(f&quot;n={n:&gt;3}：z 区间覆盖率 {cover / 100:.2f}%（名义 95%；小样本需改用 t 分位）&quot;)</code></pre><p> 保存为 <code>sample_size.py</code> 后执行 <code>python sample_size.py</code>，本机输出如下： </p><pre><code>== 表 1 · 均值精度：95% 置信区间目标半宽（SD=0.60% SOC；构造） ==
目标半宽(±% SOC)   所需 n    n=30 实际    n=60 实际    n=100 实际
         0.35        12        0.215        0.152         0.118
         0.30        16        0.215        0.152         0.118
         0.25        23        0.215        0.152         0.118
         0.20        35        0.215        0.152         0.118

== 表 2 · 零失效接受数：连续 n 台零失效且真实不合格率 &lt;= 目标上界 ==

目标 DPPM   90% 置信 n   95% 置信 n
       250          9210         11982
       500          4605          5990
      1000          2302          2995

== 表 3 · 两组均值差对比：每组所需样本量（SD=0.60，双侧 alpha=0.05；构造） ==
差值 Δ(% SOC)   功效 80% n/组   功效 90% n/组
          0.50               23               31
          0.30               63               85
          0.20              142              190

== 表 4 · “30 颗零失效”到底证明了什么（构造） ==
n= 30 零失效：真实不合格率的 90% 上界 7.39%（73881 DPPM），95% 上界 9.50%（95034 DPPM）
n=100 零失效：真实不合格率的 90% 上界 2.28%（22763 DPPM），95% 上界 2.95%（29513 DPPM）
若真实不合格率 p=1%：
  n= 30 时看到至少 1 例失效的概率 26.0%（零失效“全过”被误认为合格的概率 74.0%）
  n=100 时看到至少 1 例失效的概率 63.4%（零失效“全过”被误认为合格的概率 36.6%）
  n=230 时看到至少 1 例失效的概率 90.1%（零失效“全过”被误认为合格的概率 9.9%）
  n=299 时看到至少 1 例失效的概率 95.0%（零失效“全过”被误认为合格的概率 5.0%）

== 表 5 · 用 1.96 x 样本标准差构造区间的小样本覆盖率（10,000 次模拟） ==
n= 10：z 区间覆盖率 91.90%（名义 95%；小样本需改用 t 分位）
n= 30：z 区间覆盖率 94.07%（名义 95%；小样本需改用 t 分位）
n=100：z 区间覆盖率 94.67%（名义 95%；小样本需改用 t 分位）</code></pre><p><strong>表 1 与表 2 回答“均值够不够准”。</strong>SD = 0.60% 时，n = 30 的 95% 半宽 0.215%，已小于 0.25%；n = 60 为 0.152%，n = 100 为 0.118%。若唯一问题是“均值 SOC 误差的置信区间是否落在 ±0.25%”，23 颗就够，30 颗有余。但这不能回答失效率：零失效要证明 500 DPPM（95% 置信）需 5,990 台，是 30 颗的近两百倍。 </p><p><strong>表 3 回答“差异看不看得见”。</strong>要检测 0.3% 的算法差异、SD 0.6%、80% 功效，每组需 63 颗；若只做 30 颗/组，只有差异达到约 0.5% 才较稳。Demo 的公式基于正态近似与独立两组；配对设计、重复测量或分组随机化会改变结果，需要按实际设计重新算。 </p><p><strong>表 4 与表 5 是最容易被忽略的两组数字。</strong>表 4 显示：30 颗零失效的 95% 上界约 9.5%，而真实 1% 失效率下看到至少 1 例的概率只有 26%，即“30 颗全过”有 74% 的概率是漏抽。表 5 显示：用 1.96 与样本标准差构造区间，n = 10 时实际覆盖率只有 91.90%，n = 30 时 94.07%，n = 100 时 94.67%；小样本应改用 t 分位或 bootstrap，否则名义 95% 的区间实际更窄。 </p><h2 id="比样本量更隐蔽的四个陷阱" tabindex="-1">比样本量更隐蔽的四个陷阱 <a class="header-anchor" href="#比样本量更隐蔽的四个陷阱" aria-label="Permalink to &quot;比样本量更隐蔽的四个陷阱&quot;">​</a></h2><p><strong>第一，样本不独立。</strong>同一颗芯片在同一块板、同一温度箱里重复测 5 次，是 5 个测量值而非 5 颗独立样机；同一晶圆、同一封装批的 30 颗也不能代表多个批次。样本量按“独立实验单元”计，覆盖批次时把批次作为分层或随机效应。第二，<strong>选择性偏差</strong>：只测“参数居中”或“容易复现”的样品，会低估方差与尾部风险。第三，<strong>中途查看与多重比较</strong>：反复看到显著就停会抬高假阳性，应预先规定查看次数或用序贯设计。第四，<strong>测量不确定性</strong>：若测量重复性 SD 是 0.3%、样品间 SD 是 0.5%，观测 SD 会变成约 0.58%；不加控制地加样品，只会让区间收敛到“带噪声的真值”。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 样本量之外的常见误算与修正（来源等级 C/D；按产品与统计方法裁剪）</caption><thead><tr><th>做法</th><th>问题</th><th>修正</th></tr></thead><tbody><tr><td>用 30 颗零失效承诺 1% 失效率</td><td>95% 上界约 9.5%，只看到“没抽到”</td><td>按目标 DPPM 与置信度算零失效数，或改做加速/分批验证</td></tr><tr><td>把规格限当置信半宽 E</td><td>样本量被压小，估计精度不足</td><td>E 取业务可接受的一半宽度；规格与置信度分开</td></tr><tr><td>只报均值、不报尾部</td><td>均值合格但 5% 个体超差</td><td>加容差区间/分位估计，报告最坏样品与分布</td></tr><tr><td>多次中途查看后停</td><td>假阳性升高，区间覆盖率失真</td><td>预注册查看次数，或用序贯/alpha 消耗方法</td></tr><tr><td>把同颗重复测当独立样本</td><td>样本量虚高、置信区间过窄</td><td>按独立单元计数；批次与机台做分层或随机效应</td></tr><tr><td>只测“好做”的样品</td><td>方差被低估、尾部被隐藏</td><td>随机抽样，覆盖批次、温度与规格边界</td></tr></tbody></table></div><h2 id="失效反例-30-颗全过便签-失效率-1-以下" tabindex="-1">失效反例：30 颗全过便签“失效率 1% 以下” <a class="header-anchor" href="#失效反例-30-颗全过便签-失效率-1-以下" aria-label="Permalink to &quot;失效反例：30 颗全过便签“失效率 1% 以下”&quot;">​</a></h2><p><strong>现象：</strong>某项目在量产前抽 30 颗做常温运行，全部通过；评审纪要写“失效率低于 1%，达到量产要求”。半年后售后集中出现约 1.2% 的早期失效，且集中在某一封装批。<strong>根因：</strong>第一，30 颗零失效的 95% 上界是 9.5%，没有统计功效支撑 1%；第二，30 颗来自同一封装批、常温测试，没覆盖高温与脉冲工况；第三，失效与封装批相关，抽样没有覆盖批次变量；第四，早期失效需要加速试验与更大样本才能暴露。真实失效率约 1.2% 时，30 颗全过的概率仍有约 70%，这次“通过”并不意外。 </p><p><strong>对策：</strong>把失效率目标换算成零失效样本量或多批加速试验，并明确置信度；对早期失效使用 ELFR/Burn-in 筛选与批次监控；在验证计划中写明“样本量—功效—判据”依据，而不是在结论里补一句“30 颗”；对“无显著差异”的对比同时报告功效与置信区间。样本量受预算限制时，应写出统计边界（如“只能以 90% 置信排除高于 7.4% 的不合格率”），不要写成产品承诺。 </p><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先写问题与判据。</b>明确是均值精度、尾部分位、零失效失效率还是两组对比，对应选公式。</li><li><b>用独立样机计 n。</b>区分重复测量与独立单元；覆盖批次/晶圆/机台时用分层或随机效应设计。</li><li><b>先估方差与效应量。</b>用历史数据或预试验估计 s、Δ、失效率；没有数据时做敏感性分析。</li><li><b>报置信度与功效。</b>同时给置信水平、功效、最小可检测差异与样本量依据；小样本用 t 分位/bootstrap。</li><li><b>区分零失效与已失效。</b>零失效用 <code>n ≥ ln(1−C)/ln(1−p)</code> 或精确上界；已有失效用精确区间。</li><li><b>控制多重性与中途查看。</b>预先指定主要终点；多次查看用序贯设计或校正；对照用配对设计提高功效。</li><li><b>写清统计边界。</b>样本不足时说明“可以排除到多高、不能证明什么”，把限制写进报告。</li></ol><div class="callout tip"><div class="callout-title">给评审人的一句话</div><p> 看到“30 颗全过”，先问：这是回答均值、尾部还是失效率？置信度多少、功效多少、覆盖了哪些批次与工况？如果只是“没坏”，它能证明的上界比多数人以为的高一个数量级。 </p></div><p> 延伸阅读：<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>、<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>、<a href="/gaugegas/03-test/06-reliability.html">可靠性认证</a>、<a href="/gaugegas/03-test/07-yield-data.html">量产良率与数据分析</a>与<a href="/gaugegas/04-validation/07-ate-system-correlation.html">ATE 与系统级电量计相关性</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 SD = 0.60%、目标半宽、效应量、目标 DPPM 与模拟结果均为构造算例（D 级），不代表任何实际产品。真实样本量须用本产品历史数据/预试验估计方差、效应量与失效率，并由统计或质量负责人按抽样设计确认；正态近似、二项独立同分布与组间独立等假设需逐项检查。截至 2026-12 的公开资料如下，具体条款与临界值以现行标准与原文为准。 </p><ol><li>Hahn, G. J. &amp; Meeker, W. Q., <em>Statistical Intervals: A Guide for Practitioners and Researchers</em>, 2nd ed., Wiley, 2017（置信、预测与容差区间教材）。（来源等级 C）</li><li>Ryan, T. P., <em>Sample Size Determination and Power</em>, Wiley, 2013（均值、比例与两组比较的功效和样本量方法）。（来源等级 C）</li><li>NIST/SEMATECH, <em>e-Handbook of Statistical Methods</em>, NIST（分布、容差与功效计算的公开参考；版本以 NIST 现行页面为准）。（来源等级 B；政府技术手册）</li><li>IEC 61124:2012, <em>Reliability testing — Compliance tests for constant failure rate and constant failure intensity</em>（零失效/定时截尾的符合性试验；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>ISO 2859-1:1999, <em>Sampling procedures for inspection by attributes — Part 1: Sampling schemes indexed by AQL for lot-by-lot inspection</em>（按属性抽检与 AQL；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>JEDEC JESD85A, <em>Methods for Calculating Failure Rates in Units of FITs</em>（失效率、置信上界与样本量换算；版本以 JEDEC 现行发布为准）。（来源等级 B；行业标准）</li><li>JCGM 100:2008, <em>Evaluation of measurement data — Guide to the expression of uncertainty in measurement (GUM)</em>（测量不确定度与置信区间；版本以 BIPM/JCGM 现行发布为准）。（来源等级 A；国际指南）</li><li>本库 <a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>、<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>、<a href="/gaugegas/03-test/06-reliability.html">可靠性认证</a>、<a href="/gaugegas/03-test/07-yield-data.html">量产良率与数据分析</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,38)])])}const m=n(i,[["render",s]]);export{u as __pageData,m as default};
