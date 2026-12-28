import{_ as a,o as n,c as s,a6 as e}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"测试数据的统计判据：置信区间、异常值与过程能力","description":"把一批测试读数变成可复核结论：用 t 区间估算均值范围，用 Grubbs 与 MAD 识别异常值，用 Cp/Cpk、Pp/Ppk 与 bootstrap 评估过程能力，并说明自相关、非正态与样本量的边界；附可运行 Demo。","frontmatter":{"title":"测试数据的统计判据：置信区间、异常值与过程能力","description":"把一批测试读数变成可复核结论：用 t 区间估算均值范围，用 Grubbs 与 MAD 识别异常值，用 Cp/Cpk、Pp/Ppk 与 bootstrap 评估过程能力，并说明自相关、非正态与样本量的边界；附可运行 Demo。","outline":[2,3]},"headers":[],"relativePath":"device/01-foundations/09-test-data-statistics-outliers-capability.md","filePath":"device/01-foundations/09-test-data-statistics-outliers-capability.md","lastUpdated":1798321525000}'),d={name:"device/01-foundations/09-test-data-statistics-outliers-capability.md"};function r(o,t,p,i,l,c){return n(),s("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">设备 · 01 测量基础 · 测试数据统计</div><h1>测试数据的统计判据：置信区间、异常值与过程能力</h1><p class="doc-lead"> 同一批测试数据，有人说“均值合格”，有人看到“一个点超差”就判整批不合格；有人算出 Cpk=2.0 欢天喜地，却没发现那是从 20 个读数里删掉一个点后得到的。测试数据不是“取平均、看是否在限内”这么简单：均值本身有抽样误差，标准差会被极端值放大，Cpk 是点估计而非保证值，重复读数还可能彼此相关。本页把置信区间、异常值识别、过程能力与 bootstrap 放进同一条判定链，并给出一个从原始读数走到结论的 Demo。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-MEAS-09</span><span class="chip">维度：01 · 测量基础</span><span class="chip tone-brand">对象：测试数据 / 统计判定 / 过程能力</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">点估计是“最好猜”，区间才是“有多大把握”</div><p>均值、标准差、Cpk 都是样本算出的点估计，换一批抽样就会变。判断“过程是否够好”时，至少要看点估计背后的置信区间：20 个读数算出的 Cpk=1.98，其 95% 区间可能是 1.95–3.33；样本更少或数据不独立时，区间还会更宽。报告应同时写出样本量、抽样方式、异常值处理规则与区间，而不是只留一个漂亮的数字。</p></div><p><strong>现场场景（构造案例）。</strong> 12 V 电源输出规格为 11.985–12.015 V，测试员连续采了 20 个读数，其中 19 个在 11.998–12.005 V 之间，另有一个 12.031 V。若把 20 个全算进去，均值 12.0030 V、标准差 6.84 mV，Cpk 只有 0.82，看似过程能力不足；剔除 12.031 V 后均值 12.0015 V、标准差 1.90 mV，Cpk 升到 1.98。问题来了：这个点是测量毛刺、记录错误，还是电源在某一瞬间真的过冲？统计能告诉你“它很异常”，不能告诉你“它不是真的”。是否剔除、是否判该件不合格，必须回到测量系统与失效分析。 </p><p> 本页面向需要写测试报告、做批次放行或复盘质量异常的工程师；应已了解均值、标准差与基本概率。测量系统变异见 <a href="/device/01-foundations/08-msa-grr-anova-attribute.html">测量系统分析</a>，不确定度合成见 <a href="/device/01-foundations/05-measurement-uncertainty-report.html">从校准证书到测试报告</a>，台架期间核查见 <a href="/device/08-automation-selection/10-test-station-calibration.html">自动测试台架校准</a>。本页数值均为构造算例，不代表任何具体产品。 </p><h2 id="一、从-平均合格-到统计判据" tabindex="-1">一、从“平均合格”到统计判据 <a class="header-anchor" href="#一、从-平均合格-到统计判据" aria-label="Permalink to &quot;一、从“平均合格”到统计判据&quot;">​</a></h2><p> 用样本来判断总体，必然承担两类错误：把本来合格的批次判为不合格（误拒，生产方风险），或把不合格批次放行（误收，使用方风险）。只比较“均值是否落在规格内”，既没有量化误判概率，也忽略了数据的离散度与样本量。统计判据要做三件事：估计位置与离散、量化估计的不确定性、事先约定异常值与判定规则。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 测试数据常见问题与对应统计工具（每种工具都有假设，不能只看数值不看适用条件）</caption><thead><tr><th>问题</th><th>统计量 / 方法</th><th>能回答什么</th><th>不能回答什么</th></tr></thead><tbody><tr><td>均值离目标多远</td><td>均值、t 置信区间、样本量</td><td>当前位置及抽样波动范围</td><td>单个产品是否合格；过程是否稳定</td></tr><tr><td>数据散不散</td><td>标准差、IQR、移动极差</td><td>组内/组间变异大小</td><td>变异来自测量系统还是产品</td></tr><tr><td>有没有极端读数</td><td>Grubbs、MAD、箱线图、时间序列</td><td>统计上是否异常</td><td>异常原因；是否应剔除</td></tr><tr><td>过程能否满足规格</td><td>Cp、Cpk、Pp、Ppk、bootstrap 区间</td><td>能力点估计与不确定性</td><td>长期稳定性；非正态下的尾部概率</td></tr><tr><td>异常根因是什么</td><td>分层、控制图、工程复现</td><td>变异来源与特殊原因</td><td>不能仅凭统计显著就下结论</td></tr></tbody></table></div><h2 id="二、均值与标准差的置信区间" tabindex="-1">二、均值与标准差的置信区间 <a class="header-anchor" href="#二、均值与标准差的置信区间" aria-label="Permalink to &quot;二、均值与标准差的置信区间&quot;">​</a></h2><p> 若读数独立同分布且近似正态，均值标准误为 <code>SE = s/√n</code>，均值置信区间为 <code>x̄ ± t(0.975, n−1)·SE</code>。用样本标准差替代总体标准差时要用 t 分布而非正态分位数；自由度 n−1 越小，t 越大。20 个读数（df=19）的 t 约为 2.093，10 个读数（df=9）约 2.262；样本量从 10 增到 100，区间半宽约缩小到三分之一。若数据明显偏态或含极端值，均值的 t 区间会被拉宽，此时应报告稳健统计量（中位数、MAD）或使用 bootstrap。 </p><pre><code>【均值与离散的估计】
x̄ = Σx_i / n
s = sqrt( Σ(x_i − x̄)² / (n−1) )
SE = s / √n
均值 95% 置信区间： x̄ ± t(0.975, n−1)·SE
样本量近似： n ≈ (z·s / E)²      （E 为希望达到的半宽，z≈1.96）

【自相关时的有效样本量（AR(1) 近似）】
n_eff ≈ n·(1 − ρ) / (1 + ρ)
ρ 为相邻读数的相关系数；ρ=0.5 时 100 个读数只相当于约 33 个独立样本。
若读数随时间漂移，应先画趋势图/控制图，再决定是否把整段数据当一组。</code></pre><p> 样本量与精度不是“越多越好”，而是要在成本与判定需求之间平衡。以本页 Demo 剔除异常值后的 s≈1.9 mV 为例，n=10、20、50、100 对应的 95% 均值区间半宽约为 1.36、0.89、0.54、0.38 mV；如果规格裕量只有 1 mV，20 个读数的区间就已经占去大半，单靠均值判定并不稳妥。测得的 s 本身同样不确定，样本量小的时候尤其明显，所以不要用“标准差已经很小”当成“过程稳定”的证据。 </p><h2 id="三、异常值-grubbs、mad-与工程判断" tabindex="-1">三、异常值：Grubbs、MAD 与工程判断 <a class="header-anchor" href="#三、异常值-grubbs、mad-与工程判断" aria-label="Permalink to &quot;三、异常值：Grubbs、MAD 与工程判断&quot;">​</a></h2><p> Grubbs 检验假设数据近似正态、独立，统计量为 <code>G = max|x_i − x̄| / s</code>，超过临界值 G<sub>crit</sub>(n, α) 时怀疑该点为离群。临界值随 n 与显著性水平变化：n=20、α=0.05 时约 2.709，n=30 时约 2.908。Grubbs 的局限是它用均值和标准差本身，极端值会把二者拉大，造成“掩盖效应”（masking）：多个离群点同时存在时可能一个都检不出来；此外它假设正态，偏态数据会误报。MAD（中位数绝对偏差）与 IQR 更稳健，不依赖正态，但需要经验阈值，且不能直接给“统计显著”的 p 值。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 异常值识别方法对比（没有一种方法能替代工程调查；剔除前必须留下判断依据）</caption><thead><tr><th>方法</th><th>判据</th><th>优点</th><th>局限</th><th>适用场景</th></tr></thead><tbody><tr><td>Grubbs</td><td>G = max|x−x̄|/s；与 G<sub>crit</sub>(n, α) 比较</td><td>有明确临界值，适合单点检验</td><td>假设正态；掩盖/淹没；受极端值影响</td><td>近似正态、独立、样本量适中的单变量数据</td></tr><tr><td>MAD / 修正 z</td><td>|x − median| / (1.4826·MAD) 超阈值</td><td>稳健，不受少数极端值影响</td><td>阈值依赖经验；小样本不稳定</td><td>含多个离群点、偏态或初步筛查</td></tr><tr><td>IQR / 箱线图</td><td>超出 Q1−1.5·IQR 或 Q3+1.5·IQR</td><td>直观，可分“温和/极端”异常</td><td>对分布形状敏感；阈值固定</td><td>探索性分析、与团队快速沟通</td></tr><tr><td>时间序列/控制图</td><td>趋势、阶跃、周期或超控制限</td><td>能发现“整体偏移”而非单点</td><td>需要按时间顺序与合理子组</td><td>连续采集、温漂、负载变化、自相关数据</td></tr><tr><td>工程阈值</td><td>超量程、丢帧、通信错误、已知毛刺</td><td>可直接追溯到物理原因</td><td>阈值可能漏掉小异常</td><td>与统计方法联用，而不是二选一</td></tr></tbody></table></div><p> 异常值处理的第一步是“保留原始记录并查原因”，不是“让数字好看”。应回看采集时间戳、示波器/DAQ 状态、探头连接、量程、环境、校准与操作记录；能复现的异常才是真异常。若确认是记录错误、瞬态干扰或已知毛刺，按事先约定的规则剔除，并在报告中列出被剔除点、判据与影响；若无法确认原因，应把两种结果（含/不含）都报出，而不是只在附录里悄悄删掉。更稳的做法是把异常点作为“可疑品”走失效分析，而不是用统计把它变成“从未发生”。 </p><h2 id="四、过程能力-cp、cpk、pp、ppk-与置信下界" tabindex="-1">四、过程能力：Cp、Cpk、Pp、Ppk 与置信下界 <a class="header-anchor" href="#四、过程能力-cp、cpk、pp、ppk-与置信下界" aria-label="Permalink to &quot;四、过程能力：Cp、Cpk、Pp、Ppk 与置信下界&quot;">​</a></h2><p> 过程能力指数把过程变异与规格宽度相比较。Cp 与 Cpk 通常用组内标准差估计（如移动极差均值除以 d₂，n=2 时 d₂=1.128）；Pp、Ppk 用整体标准差 s 估计，包含批次间与长期变异。Cp 只看宽度，Cpk 还看均值是否居中；Ppk 反映实际输出表现。常见口径：Cpk≥1.33 为批量生产通常要求，≥1.67 用于更严或安全关键场景；AIAG 的初始过程研究常用 Ppk，量产用 Cpk。这些都是行业经验，不是法规，具体以客户与体系为准。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 四个能力指数的定义与边界（正态、稳定、独立过程是公式成立的前提；非正态应使用分位数法或变换）</caption><thead><tr><th>指数</th><th>公式</th><th>回答的问题</th><th>常见误用</th></tr></thead><tbody><tr><td>Cp</td><td>(USL−LSL) / (6·σ_within)</td><td>规格宽度是组内变异的多少倍</td><td>均值偏了也报 Cp；把 Cp 当实际合格率</td></tr><tr><td>Cpk</td><td>min(USL−x̄, x̄−LSL) / (3·σ_within)</td><td>考虑居中后的组内能力</td><td>用短期小样本代替长期能力；不报置信区间</td></tr><tr><td>Pp</td><td>(USL−LSL) / (6·s)</td><td>整体变异相对规格宽度</td><td>把 Pp 与 Cpk 混用；忽略批次/漂移</td></tr><tr><td>Ppk</td><td>min(USL−x̄, x̄−LSL) / (3·s)</td><td>实际输出相对规格的表现</td><td>样本 n 很小就断言“过程能力充足”</td></tr><tr><td>置信下界</td><td>bootstrap 或分布法求单侧/双侧区间</td><td>能力估计有多不稳</td><td>只报点估计；删点后报“改善”</td></tr></tbody></table></div><p> Cpk 的点估计并不等于“未来不合格率”。首先，公式背后的正态假设若严重不成立，尾部概率会差很多；其次，过程漂移、批次差异与自相关会让长期表现比短期 Cpk 差；再次，样本量小的时候 Cpk 的抽样波动很大。举一个量级：若过程均值居中、独立且稳定，Cpk=1.33 对应双边正态不合格率约 64 ppm，Cpk=1.00 约 0.27%，Cpk=0.82 约 1.4%；一旦均值偏移或分布有厚尾，实际不合格率会明显高于这个数。报告里应给出置信区间与样本量，例如“Cpk=1.98，bootstrap 95% 区间 1.95–3.33”比单写 1.98 可靠得多。若过程均值有调整空间，先居中再谈降低变异，通常比盲目加严公差更有效。 </p><h2 id="五、可运行-demo-20-个读数、一个离群点与能力复算" tabindex="-1">五、可运行 Demo：20 个读数、一个离群点与能力复算 <a class="header-anchor" href="#五、可运行-demo-20-个读数、一个离群点与能力复算" aria-label="Permalink to &quot;五、可运行 Demo：20 个读数、一个离群点与能力复算&quot;">​</a></h2><p> 下面的脚本只用标准库：对 20 个 12 V 读数做 Grubbs 检验与均值 t 区间，分别计算“保留异常值”与“剔除后”的 Cp、Cpk、Ppk；再用 bootstrap 给出均值与 Ppk 的 95% 区间，并估算不同样本量下的均值区间半宽。数据为构造算例，固定种子；阈值与临界值应与所选统计方法、显著性水平一致。需要 Python 3.10 或更高版本。 </p><pre><code># demo_stats.py — 测试数据的异常值、置信区间与过程能力（构造数据）
import math
import random
from statistics import mean, stdev

LSL, USL = 11.985, 12.015
readings = [12.004, 12.001, 12.003, 12.002, 11.999, 12.000, 12.005,
            12.002, 12.031, 12.001, 12.003, 11.998, 12.000, 12.002,
            12.004, 11.999, 12.001, 12.003, 12.000, 12.002]
tcrit = {18: 2.101, 19: 2.093}
grubbs_crit = {20: 2.709}  # Grubbs 临界值，n=20，α=0.05（Grubbs 1969 表）
d2 = 1.128

def stats(xs):
    n = len(xs)
    m = mean(xs)
    s = stdev(xs)
    return n, m, s, tcrit[n - 1] * s / math.sqrt(n)

def capability(xs):
    n = len(xs)
    m, s = mean(xs), stdev(xs)
    mr = [abs(xs[i] - xs[i - 1]) for i in range(1, n)]
    sw = mean(mr) / d2
    cp = (USL - LSL) / (6 * sw)
    cpk = min(USL - m, m - LSL) / (3 * sw)
    ppk = min(USL - m, m - LSL) / (3 * s)
    return cp, cpk, ppk, sw, s

n, m, s, half = stats(readings)
g = max(abs(x - m) for x in readings) / s
print(f&quot;all n={n}: mean={m:.4f} V, s={s*1e3:.2f} mV, 95% CI=[{m-half:.4f}, {m+half:.4f}] V&quot;)
print(f&quot;Grubbs G={g:.2f}, critical(n=20, alpha=0.05)={grubbs_crit[20]:.2f} -&gt; outlier detected&quot;)
clean = [x for x in readings if x != 12.031]
n2, m2, s2, half2 = stats(clean)
print(f&quot;clean n={n2}: mean={m2:.4f} V, s={s2*1e3:.2f} mV, 95% CI=[{m2-half2:.4f}, {m2+half2:.4f}] V&quot;)
for label, xs in ((&quot;keep&quot;, readings), (&quot;clean&quot;, clean)):
    cp, cpk, ppk, sw, so = capability(xs)
    print(f&quot;{label}: sigma_within={sw*1e3:.2f} mV, Cp={cp:.2f}, Cpk={cpk:.2f}, Ppk={ppk:.2f}&quot;)

random.seed(20261226)
vals, boots = [], []
for _ in range(5000):
    b = [random.choice(clean) for _ in clean]
    vals.append(mean(b))
    boots.append(capability(b)[2])
vals.sort()
boots.sort()
print(f&quot;bootstrap mean 95% CI=[{vals[125]:.4f}, {vals[4874]:.4f}] V&quot;)
print(f&quot;bootstrap Ppk 95% CI=[{boots[125]:.2f}, {boots[4874]:.2f}]&quot;)
for nn, tc in ((10, 2.262), (20, 2.093), (50, 2.010), (100, 1.984)):
    print(f&quot;n={nn:3d}: expected 95% CI half-width={tc*s2/math.sqrt(nn)*1e3:.2f} mV&quot;)</code></pre><p> 用本机 Python 3.12 实际运行，输出如下： </p><pre><code>all n=20: mean=12.0030 V, s=6.84 mV, 95% CI=[11.9998, 12.0062] V
Grubbs G=4.09, critical(n=20, alpha=0.05)=2.71 -&gt; outlier detected
clean n=19: mean=12.0015 V, s=1.90 mV, 95% CI=[12.0006, 12.0024] V
keep: sigma_within=4.85 mV, Cp=1.03, Cpk=0.82, Ppk=0.58
clean: sigma_within=2.27 mV, Cp=2.21, Cpk=1.98, Ppk=2.37
bootstrap mean 95% CI=[12.0007, 12.0024] V
bootstrap Ppk 95% CI=[1.95, 3.33]
n= 10: expected 95% CI half-width=1.36 mV
n= 20: expected 95% CI half-width=0.89 mV
n= 50: expected 95% CI half-width=0.54 mV
n=100: expected 95% CI half-width=0.38 mV</code></pre><p><strong>怎么读。</strong> 保留 12.031 V 时，均值区间 11.9998–12.0062 V 已贴近上限 12.015 V，Cpk 仅 0.82、Ppk 0.58，看似能力不足；Grubbs G=4.09 明显超过临界值 2.71，说明该点统计上很异常。剔除后均值 12.0015 V，19 个读数的 t 区间 12.0006–12.0024 V，Cp=2.21、Cpk=1.98、Ppk=2.37，bootstrap 的 Ppk 95% 区间为 1.95–3.33。注意：即使点估计 2.37，区间也很宽，样本量只有 19；而“剔除后”的结论只在这一个点确属无效测量时才成立。若无法证明 12.031 V 是毛刺或记录错误，就应把它当作真实输出调查，必要时判该件不合格并扩大抽样。 </p><h2 id="六、失效反例与统计报告写法" tabindex="-1">六、失效反例与统计报告写法 <a class="header-anchor" href="#六、失效反例与统计报告写法" aria-label="Permalink to &quot;六、失效反例与统计报告写法&quot;">​</a></h2><p><strong>反例 A：为了 Cpk 好看而删点。</strong> 测试员看到 12.031 V 就删掉，报告写“Cpk=1.98，过程能力充足”，却没有记录剔除规则与依据。若该点实际来自电源负载阶跃或装配短路，删掉它等于放行一个真实缺陷。验证方法是回看原始数据与测量日志，复现该点的工况；对策是先调查原因，再按事先定义的规则处理，并在报告中同时给出含/不含异常点的结果与理由。 </p><p><strong>反例 B：用 3 个读数算 Cpk。</strong> 试产阶段测 3 件，均值离目标很近、极差很小，算得 Cpk=2.5 并据此决定量产。3 个样本的标准差自由度只有 2，区间极宽，且没有覆盖批次、温度与长期漂移。验证方法是补足样本量、做分层与时间序列；对策是把小样本结果只当“初始证据”，并用 Ppk、控制图与持续抽样确认。 </p><p><strong>反例 C：把连续读数当独立样本。</strong> 以 1 s 间隔连续采 100 个读数，数据因温漂缓慢上升，自相关 ρ≈0.8，却按 n=100 计算标准误，区间被严重低估。验证方法是计算相邻读数相关、画趋势图或做残差诊断；对策是按合理子组抽样、先去趋势或使用有效样本量 n_eff，并报告相应区间。若过程正在漂移，应先用控制图判断稳定性，再谈能力指数。 </p><p> 一份可复核的统计报告至少应写清：被测对象与规格；抽样方式、样本量与采集时间；原始数据或数据文件；测量系统与不确定度来源；异常值规则与处理结果（含/不含）；所用统计方法与假设（独立、正态、稳定）；点估计、置信区间与判定规则。判定规则应在测试前或合同/程序文件中约定，不能先看数据再挑对自己有利的口径。 </p><p> 另一个常见误用是把“规格内”当成“过程受控”：Cpk 只描述输出与规格的关系，不说明过程是否稳定。应先用控制图确认只有普通原因变异，再计算能力指数；若存在趋势、阶跃或周期性，Cpk 会被高估或低估，应先找特殊原因。分组同样关键：把不同班次、设备或温度的数据混成一组，会让整体标准差变大、Ppk 变差；反过来，只取最好的一小段数据，也会得到虚假的高能力。合理子组应按相同工况、连续时间与独立测量划分，并在报告中说明。 </p><h2 id="七、检查清单" tabindex="-1">七、检查清单 <a class="header-anchor" href="#七、检查清单" aria-label="Permalink to &quot;七、检查清单&quot;">​</a></h2><ol class="steps"><li><b>先看数据：</b>画时间序列、直方图与箱线图，检查漂移、周期、分组与极端值，不要直接算均值。</li><li><b>确认独立与稳定：</b>检查自相关、批次与工况分层；不稳定时先查特殊原因，别急着算能力指数。</li><li><b>保留原始记录：</b>记录时间戳、量程、环境、设备与操作者；异常值能否复现是判断的关键。</li><li><b>异常值先调查：</b>用 Grubbs/MAD/控制图筛选，再回查测量链；剔除规则与依据必须事先约定并写入报告。</li><li><b>报告置信区间：</b>均值用 t 区间；Cpk/Ppk 用 bootstrap 或分布法给区间；写明样本量与假设。</li><li><b>选择能力口径：</b>短期看 Cpk、长期看 Ppk；同时报告均值位置与离散，不只报一个指数。</li><li><b>核对样本量：</b>按需要的区间半宽反推 n；小样本结论只能作为初始证据。</li><li><b>与测量系统联动：</b>测量系统 GRR 大时，读数的变异混入了量具波动，能力指数会失真；先看 <a href="/device/01-foundations/08-msa-grr-anova-attribute.html">GR&amp;R</a>。</li><li><b>写清判定规则：</b>用简单接受还是保护带、异常点如何处理、复测条件是什么，都应事先约定。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 标注：A（标准/规范原文、原厂数据手册）、B（应用指南/技术报告）、C（教材/论文）、D（工程经验）。截至 2026-12，标准版本、能力阈值与客户要求可能不同；实际判定应以现行标准、产品规格、抽样方案与质量体系文件为准。本页 Demo 与数值均为构造算例，不代表任何具体产品或过程的实测结论；真实报告需用现场数据重算并保留原始记录。 </p><ul><li><strong>（A 级）ISO 22514-2</strong>，<em>Statistical methods in process management — Capability and performance — Part 2: Process capability and performance of time-dependent process models</em>：过程能力与性能指数、随时间变化过程的模型与计算口径。</li><li><strong>（A 级）ISO 3534-1 / ISO 3534-2</strong>，<em>Statistics — Vocabulary and symbols</em>：均值、标准差、置信区间、过程能力等统计术语的权威定义。</li><li><strong>（A 级）ASTM E178</strong>，<em>Standard Practice for Dealing with Outlying Observations</em>：异常值识别（含 Grubbs 型检验）与处理的实践标准；具体版本以 ASTM 现行发布为准。</li><li><strong>（B 级）NIST/SEMATECH</strong>，<em>e-Handbook of Statistical Methods</em>：置信区间、Grubbs 检验、过程能力与 bootstrap 的在线方法参考（含临界值表与算例）。</li><li><strong>（C 级）F. E. Grubbs</strong>（1969），<em>Procedures for Detecting Outlying Observations in Samples</em>, Technometrics 11(1)：Grubbs 检验与临界值的经典论文；<strong>D. C. Montgomery</strong>，<em>Introduction to Statistical Quality Control</em>：控制图、过程能力与抽样理论。</li><li><strong>（C 级）AIAG</strong>，<em>Statistical Process Control (SPC) Reference Manual</em>：Cp/Cpk、Pp/Ppk 与过程能力研究的行业实践；<strong>AIAG</strong>，<em>Production Part Approval Process (PPAP)</em>：初始过程研究的常见能力要求，具体版本与阈值以现行手册和客户要求为准。</li><li><strong>（D 级）工程经验</strong>：12 V 规格、20 个读数与 12.031 V 异常点、bootstrap 方案、报告要素及失效案例，来自常见实验室与产线复盘实践，需结合具体产品与风险调整。</li></ul>`,36)])])}const h=a(d,[["render",r]]);export{m as __pageData,h as default};
