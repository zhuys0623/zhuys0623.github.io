import{_ as d,o,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const C=JSON.parse('{"title":"产线校准数据与 CPK：电量计精度量产验证实战","description":"从样本量、测试系统重复性与 CPK 计算出发，说明产线 SOC 精度数据怎样区分“设计达标”“测试在飘”与“过程漂移”，并用可运行 Python 复现三线 CPK、95% 区间、测试系统剥离与合并陷阱。","frontmatter":{"title":"产线校准数据与 CPK：电量计精度量产验证实战","description":"从样本量、测试系统重复性与 CPK 计算出发，说明产线 SOC 精度数据怎样区分“设计达标”“测试在飘”与“过程漂移”，并用可运行 Python 复现三线 CPK、95% 区间、测试系统剥离与合并陷阱。","outline":[2,3]},"headers":[],"relativePath":"gauge/06-validation/production-cpk-yield.md","filePath":"gauge/06-validation/production-cpk-yield.md","lastUpdated":1798114082000}'),e={name:"gauge/06-validation/production-cpk-yield.md"};function s(r,t,i,p,P,l){return o(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">电量计 · 06 验证与测试 · 量产 CPK</div><h1>产线校准数据与 CPK：电量计精度量产验证实战</h1><p class="doc-lead"> 试产 30 颗，SOC 误差都在 ±1.5% 内，CPK 算出来 1.64，看起来“过程能力优秀”；三个月后客退里却出现 0.8% 的 SOC 超差。问题往往不在公式，而在把 CPK 当成了一个孤立的数字：样本只取了一个班次、测试系统的偏置没扣、三条产线合并后把均值漂移稀释掉了、95% 置信区间下界其实已经贴着门槛。本页从规格、样本量、测试系统重复性与分层出发，讲清产线 SOC 数据怎样支持“放行 / 不放行”的判断，并用一段可运行的 Python 复现三条产线的 CPK、bootstrap 区间、测试系统剥离与合并陷阱。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> VAL-CPK</span><span class="chip">章节：06 验证与测试 · 量产统计</span><span class="chip">对象：1S–4S 电量计 / 产线校准与精度放行</span><span class="chip">方法：CPK + 测试系统分析 + bootstrap</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “CPK 到 1.33 了吗？”这是量产评审里最常被问、也最容易被误答的问题。CPK 只描述<strong>在当前抽样、当前测试系统、当前规格与当前过程状态</strong>下，过程均值与离散程度相对规格限的位置。它不告诉你样本能不能代表整批、测试系统占了多少方差、过程明天会不会漂移，也不告诉你是哪条线、哪个夹具、哪个班次把分布拉偏了。把这些条件补上，CPK 才是一个可用的工程判据；否则它只是一个看起来很像良率的数字。 </p><p> 本页以“出厂 SOC 误差 ±3 个百分点”为规格，用构造的三条产线数据做 Demo：一条稳定、一条均值漂移、一条离散偏大。每条线 30 颗，测量值里包含测试系统的固定偏置与随机重复性。脚本会输出观测 CPK、95% bootstrap 区间、PPM、剥离测试系统后的产品 CPK，以及三线合并的 CPK。全部数据由固定随机种子生成，不对应任何真实产线；你可以替换成自己的测量数据直接复算。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 量产放行至少要说清四件事：<strong>规格与口径</strong>（单边还是双边、SOC 误差怎么定义、是否含测试不确定度）、<strong>样本是否分层</strong>（产线/夹具/班次/批次）、<strong>测试系统占了多大方差与偏置</strong>、<strong>区间与趋势</strong>（CPK 的置信区间、控制图是否稳定）。CPK 点估计只是其中一项；把三条线合并、盯着一个 1.64 就放行，是量产验证里最常见的误判。 </p></div><h2 id="产线-cpk-到底在衡量什么-产品、测试系统与规格" tabindex="-1">产线 CPK 到底在衡量什么：产品、测试系统与规格 <a class="header-anchor" href="#产线-cpk-到底在衡量什么-产品、测试系统与规格" aria-label="Permalink to &quot;产线 CPK 到底在衡量什么：产品、测试系统与规格&quot;">​</a></h2><p> 过程能力指数 CPK 的基本定义是：<code>CPK = min(USL − μ, μ − LSL) / (3σ)</code>。其中 USL/LSL 是规格上下限，μ 与 σ 是过程输出的均值与标准差。它把“均值离最近规格限有多远”和“过程离散有多大”合成为一个数：均值居中、σ 越小，CPK 越大。若只看离散用 CP，则 <code>CP = (USL − LSL) / (6σ)</code>；CPK 额外惩罚均值偏移。对单边规格（例如只限制过充或只限制低温放电），只用单边能力指数；对双边规格，用 CPK 或 PPM 更直观。 </p><p> CPK 依赖三个前提：规格在收集数据前已冻结、过程处于统计受控状态、数据近似独立且同分布（通常还假设近似正态）。如果规格是“测完 30 颗后按数据定的”，或者过程中间换了夹具/物料却没有分层，CPK 就会失真。量产的 SOC 误差数据还多一个特殊性：它往往不是直接测“真值误差”，而是用参考表、参考电流积分或容量测试推算出来的，<strong>测试系统本身就是误差源</strong>。因此 CPK 的结果必须和测量系统分析（MSA，Measurement System Analysis）一起看。 </p><pre><code>双边规格的过程能力：
CP  = (USL − LSL) / (6σ)
CPK = min(USL − μ, μ − LSL) / (3σ)

单边规格（只有上限或下限）：
CPK_upper = (USL − μ) / (3σ)
CPK_lower = (μ − LSL) / (3σ)

近似 PPM（假设正态、独立）：
PPM ≈ 10^6 × [ Φ((LSL − μ)/σ) + 1 − Φ((USL − μ)/σ) ]
其中 Φ 为标准正态分布函数。

例：μ=0、σ=1、规格 ±3 → CPK=1.00，PPM≈2700；
    μ=0、σ=0.75、规格 ±3 → CPK=1.33，PPM≈63；
    μ=1、σ=0.7、规格 ±3 → CPK=0.95；此时 CPK 与 PPM 不再一一对应，
    必须同时报告均值偏移与离散。</code></pre><div class="table-wrap"><table class="data"><caption>表 1 · CPK、PPM 与“良率”的区别（条件：双边规格、近似正态、独立同分布；实际数据需先做正态性/独立性检查）</caption><thead><tr><th>指标</th><th>回答的问题</th><th>不回答的问题</th><th>常见误用</th></tr></thead><tbody><tr><td>CPK</td><td>过程均值与离散相对规格的位置</td><td>样本代表性、测试系统误差、时间趋势</td><td>用一个点估计代替区间；合并多线掩盖漂移</td></tr><tr><td>PPM</td><td>按当前分布估算的超差比例（每百万）</td><td>分布是否正态、批次间是否相关</td><td>把 PPM 当实际良率；忽略测量不确定度</td></tr><tr><td>良率</td><td>实际通过测试的比例</td><td>通过的是不是真合格、漏掉多少</td><td>用“测试良率”替代“产品合格率”</td></tr><tr><td>MSA / GR&amp;R</td><td>测试系统重复性、再现性与偏置占多少</td><td>产品设计是否合理</td><td>只做一次 GR&amp;R，之后换夹具不重做</td></tr><tr><td>控制图</td><td>过程是否受控、何时漂移</td><td>规格是否合理</td><td>只看 CPK 不看趋势；异常点不追溯</td></tr></tbody></table></div><h2 id="先证明量得准-测试系统重复性、偏置与-gr-amp-r" tabindex="-1">先证明量得准：测试系统重复性、偏置与 GR&amp;R <a class="header-anchor" href="#先证明量得准-测试系统重复性、偏置与-gr-amp-r" aria-label="Permalink to &quot;先证明量得准：测试系统重复性、偏置与 GR&amp;amp;R&quot;">​</a></h2><p> 设某颗产品真实 SOC 误差为 <code>X_p</code>，测试系统读数为 <code>Y = X_p + b_test + ε_test</code>，其中 <code>b_test</code> 是测试系统的固定偏置，<code>ε_test</code> 是随机重复性误差（标准差 <code>σ_test</code>）。那么观测分布的标准差满足 <code>σ_obs² ≈ σ_product² + σ_test²</code>，均值满足 <code>μ_obs ≈ μ_product + b_test</code>。这条分解式是理解 CPK 的关键：<strong>观测到的 CPK 既可能被测试系统的噪声压低，也可能被测试系统的偏置拉偏。</strong>如果不单独测出 <code>b_test</code> 与 <code>σ_test</code>，就无法判断一条 CPK 偏低的线是产品真的离散大，还是测试台本身在飘。 </p><p> MSA 通常从三类量入手：重复性（同一台设备、同一人、同一颗件多次测量的波动）、再现性（不同设备/人/夹具之间的差异）、偏置与线性（测量均值与参考值的差，及随量程的变化）。GR&amp;R 把重复性与再现性合成。常见做法有均值—极差法和方差分析法（ANOVA）；前者适合手工快速评估，后者能拆分交互项，更适合多夹具、多工位的场景。评价指标可以用 <code>%GR&amp;R = σ_GR&amp;R / σ_product × 100%</code> 或相对公差 <code>%GR&amp;R = σ_GR&amp;R / (USL − LSL) × 100%</code>；两种口径结论可能不同，必须在报告里写清。工程经验常把“GR&amp;R 不超过产品标准差的三分之一”作为起点，但最终仍要看它是否让 CPK 判定的结论翻转。 </p><p> 测试系统的偏置还分“可校正”和“不可校正”。固定偏置可以用标准件/金样测出来，从数据中扣除，或在校准工位上补偿；随机重复性不能靠扣数消除，只能通过更稳的源表、更多次平均、更好的夹具与温控来降低，或者在判定时用保护带（guard band）把测量不确定度算进去。最忌讳的是：用一批产品“自证”测试系统准确——参考值本身就有偏，测出来的 CPK 再漂亮也只是自洽。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 测试系统变化如何进入产线 CPK（条件：观测值 = 产品真值 + 测试偏置 + 测试随机误差；数值为 Demo 构造场景）</caption><thead><tr><th>情况</th><th>对均值的影响</th><th>对标准差的影响</th><th>对 CPK 的影响</th><th>怎么识别 / 处理</th></tr></thead><tbody><tr><td>测试台偏置 +0.25%</td><td>观测均值整体抬 0.25 个百分点</td><td>基本不变</td><td>靠近上限时 CPK 下降；靠近下限时反而“变好”</td><td>金样/标准件测偏置；按台扣偏置或修源表</td></tr><tr><td>测试重复性 σ_test=0.35%</td><td>不变</td><td>σ_obs=sqrt(σ_p²+0.35²)</td><td>CPK 被压低，产品本身可能合格</td><td>重复测量做 GR&amp;R；多台比较；降噪/平均</td></tr><tr><td>夹具漏电/接触电阻漂移</td><td>可能单边漂移</td><td>随时间/通道变化</td><td>按夹具/班次分层后才看得见</td><td>夹具自检、按通道分层、控制图</td></tr><tr><td>多台设备混测</td><td>各台偏置不同 → 双峰/宽分布</td><td>加入台间方差</td><td>合并 CPK 可能尚可，单台有的大偏差</td><td>按设备/工位分层，做再现性分析</td></tr><tr><td>样本只取一个班次</td><td>均值可能偏离</td><td>低估班间波动</td><td>CPK 虚高，无法代表整批</td><td>跨班次/批次/夹具随机抽样</td></tr></tbody></table></div><h2 id="抽样、分层与置信区间-30-个样本能说明什么" tabindex="-1">抽样、分层与置信区间：30 个样本能说明什么 <a class="header-anchor" href="#抽样、分层与置信区间-30-个样本能说明什么" aria-label="Permalink to &quot;抽样、分层与置信区间：30 个样本能说明什么&quot;">​</a></h2><p> “每批抽 30 颗”是常见的工程做法，但 30 颗本身并不保证 CPK 估得准。CPK 是均值和标准差的函数，小样本下这两个量都在波动，CPK 的抽样分布偏斜且很宽。Demo 里 Line A 的观测 CPK 点估计 1.64，bootstrap 95% 区间是 [1.36, 2.20]；把同一批数据按 n=10、20、30 重抽样，区间宽度分别约 1.84、1.16、0.84。意思是：真实 CPK 可能在 1.36 附近，也可能到 2.2；如果验收门槛是“CPK ≥ 1.33”，点估计 1.64 看起来有余量，但区间下界已经贴着门槛。只报点估计，等于把抽样运气当成过程能力。 </p><p> 抽样还必须分层。产线至少有三类分层变量：设备/夹具（不同源表、不同探针、不同工位）、时间（班次、批次、开机/换料/维护后）、物料（电芯批次、PCB 批次、校准参考件）。如果只从一台夹具、一个班次抽 30 颗，得到的 CPK 只代表那条“最顺”的路径；而客户拿到的货可能来自所有路径。合理的做法是先按关键分层做分层 CPK，再看合并 CPK，并用方差分析或控制图判断分层间差异是否显著。若分层间均值差明显，合并 CPK 会把“层间偏移”混进“层内离散”，既可能掩盖某条线的问题，也可能冤枉一条本来很稳的线。 </p><p> 样本量还要和风险匹配。批量小、单颗价值高时，可以接受更宽的区间并配合全检；批量大、失效后果重时，需要更大的样本或更长的监控周期。除了 CPK 区间，还应报告均值的置信区间、标准差区间、超差计数与分层明细。对于偏态、双峰或明显非正态的数据，CPK 的正态公式不再可靠：先画直方图/概率图，必要时用分位数法（如 Ppk 的非参数估计）或对数据做分层，而不是硬套 CPK。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 抽样与置信区间示例（条件：Demo 的 Line A 观测数据 n=30、规格 ±3%、bootstrap 2000 次；区间宽度随样本量变化，仅用于说明量级）</caption><thead><tr><th>样本量 n</th><th>CPK 点估计</th><th>95% 区间（bootstrap）</th><th>区间宽度</th><th>对“≥1.33 才放行”的含义</th></tr></thead><tbody><tr><td>10</td><td>1.64</td><td>[1.18, 3.02]</td><td>1.84</td><td>区间很宽，1.33 门槛几乎无法判定</td></tr><tr><td>20</td><td>1.64</td><td>[1.28, 2.43]</td><td>1.16</td><td>下界仍低于 1.33</td></tr><tr><td>30</td><td>1.64</td><td>[1.35, 2.19]</td><td>0.84</td><td>下界刚过 1.33，余量很小</td></tr><tr><td>三线合并 n=90</td><td>1.00</td><td>—（合并后为另一总体）</td><td>—</td><td>合并 CPK 掩盖了 B 线均值漂移</td></tr></tbody></table></div><h2 id="可运行-demo-三条产线的-cpk、测试系统剥离与-bootstrap-区间" tabindex="-1">可运行 Demo：三条产线的 CPK、测试系统剥离与 bootstrap 区间 <a class="header-anchor" href="#可运行-demo-三条产线的-cpk、测试系统剥离与-bootstrap-区间" aria-label="Permalink to &quot;可运行 Demo：三条产线的 CPK、测试系统剥离与 bootstrap 区间&quot;">​</a></h2><p> 下面的脚本只依赖 Python 标准库，保存为 <code>cpk_yield_demo.py</code> 后运行 <code>python cpk_yield_demo.py</code> 即可复现。模型是：每条产线生成 30 颗产品的“真误差”，再叠加测试系统的固定偏置与随机误差，得到产线看到的观测值。三条线的构造参数分别是：Line A 产品均值 +0.10%、产品标准差 0.45%，测试偏置 +0.10%、测试标准差 0.25%；Line B 产品均值 +0.85%、产品标准差 0.50%，测试偏置 +0.25%、测试标准差 0.35%；Line C 产品均值 +0.15%、产品标准差 0.88%，测试偏置 −0.15%、测试标准差 0.30%。规格为 ±3.0 个百分点，随机种子固定为 20261224。 </p><p> 脚本同时输出：观测均值/标准差、观测 CPK、bootstrap 95% 区间、观测 PPM；再按“观测值减测试偏置、方差减测试方差”估算产品口径的均值/标准差与 CPK，并与仿真设定的真值对照。最后把三线合并算一个总 CPK。所有数字都是这个构造模型的输出，不是任何真实产线的实测结果。 </p><pre><code>import math
import random
import statistics

random.seed(20261224)
LSL, USL = -3.0, 3.0          # 出厂 SOC 误差规格（百分点）
N = 30


def phi(z):
    return 0.5 * (1.0 + math.erf(z / math.sqrt(2.0)))


def cpk(x, lsl=LSL, usl=USL):
    mu, s = statistics.mean(x), statistics.stdev(x)
    return min(usl - mu, mu - lsl) / (3.0 * s), mu, s


def ppm_out(x, lsl=LSL, usl=USL):
    mu, s = statistics.mean(x), statistics.stdev(x)
    return 1e6 * (phi((lsl - mu) / s) + 1.0 - phi((usl - mu) / s))


def boot_ci(x, n_boot=5000):
    n = len(x)
    vals = []
    for _ in range(n_boot):
        sample = [x[random.randrange(n)] for _ in range(n)]
        vals.append(cpk(sample)[0])
    vals.sort()
    return vals[int(0.025 * n_boot)], vals[int(0.975 * n_boot)]


# 产线模型：产品真误差 ~ N(mu_p, sd_p)；测试系统 = 固定偏置 + N(0, sd_test)
lines = [
    (&quot;Line A 稳定&quot;, 0.10, 0.45, 0.10, 0.25),
    (&quot;Line B 均值漂移&quot;, 0.85, 0.50, 0.25, 0.35),
    (&quot;Line C 离散大&quot;, 0.15, 0.88, -0.15, 0.30),
]

rows = []
all_obs = []
for name, mu_p, sd_p, bias_t, sd_t in lines:
    product = [random.gauss(mu_p, sd_p) for _ in range(N)]
    observed = [p + bias_t + random.gauss(0.0, sd_t) for p in product]
    all_obs.extend(observed)
    # 已知测试系统 bias/sd 时的“产品口径”修正
    corrected = [v - bias_t for v in observed]
    mu_obs, s_obs = statistics.mean(observed), statistics.stdev(observed)
    s_prod = math.sqrt(max(s_obs ** 2 - sd_t ** 2, 0.0))
    mu_prod = mu_obs - bias_t
    c_obs, mu_o, s_o = cpk(observed)
    lo, hi = boot_ci(observed)
    c_true = min(USL - mu_p, mu_p - LSL) / (3.0 * sd_p)
    c_adj = min(USL - mu_prod, mu_prod - LSL) / (3.0 * s_prod)
    rows.append((name, mu_obs, s_obs, c_obs, lo, hi, ppm_out(observed),
                 mu_prod, s_prod, c_adj, c_true))

print(&quot;规格：SOC 误差 ±3.0 个百分点；每线 n=30；bootstrap 5000 次&quot;)
print(&quot;产线              均值obs   sd_obs  CPK_obs  95%CI            PPM_obs   均值prod  sd_prod  CPK_校正  CPK_真值&quot;)
for (name, mo, so, co, lo, hi, ppm, mp, sp, ca, ct) in rows:
    print(f&quot;{name:16s} {mo:+6.2f}%  {so:5.2f}%  {co:5.2f}   [{lo:4.2f}, {hi:4.2f}]   {ppm:8.1f}  {mp:+6.2f}%  {sp:5.2f}%   {ca:5.2f}     {ct:5.2f}&quot;)

c_pool, mu_pool, s_pool = cpk(all_obs)
print()
print(f&quot;三线合并（n=90）：均值 {mu_pool:+.2f}%，sd {s_pool:.2f}%，CPK {c_pool:.2f}，PPM {ppm_out(all_obs):.1f}&quot;)
print(&quot;若只报合并 CPK，B 线的均值漂移会被 A/C 的数据稀释。&quot;)

print()
print(&quot;样本量对 CPK 置信区间的影响（以 Line A 的 N=30 样本为总体，重复抽样 2000 次）&quot;)
# 直接用已生成的 Line A 观测样本做有放回重抽样，估计 CPK 的 95% 区间
lineA = [v for v in all_obs[:N]]
for n in (10, 20, 30):
    vals = []
    for _ in range(2000):
        sample = [lineA[random.randrange(N)] for _ in range(n)]
        vals.append(cpk(sample)[0])
    vals.sort()
    print(f&quot;  n={n:2d}: CPK 点估计 {cpk(lineA)[0]:.2f}，95% 区间 [{vals[50]:.2f}, {vals[1949]:.2f}]，宽度 {vals[1949]-vals[50]:.2f}&quot;)
</code></pre><p> 输出先看三条线各自的差异。Line A 观测均值 +0.11%、标准差 0.59%，CPK 1.64，PPM 0.5，看起来很好；剥离测试系统（偏置 +0.10%、重复性 0.25%）后，产品 CPK 约 1.87，与仿真真值 2.15 同量级，说明主要“变差”来自测试系统噪声。Line B 观测均值 +1.26%，CPK 只有 1.01，PPM 约 1189；产品口径均值 +1.01%、CPK 约 1.46，说明它既受测试偏置影响，也存在真实均值漂移——不能全怪测试台。Line C 观测 CPK 1.23、PPM 约 127；剥离测试系统后产品 CPK 约 1.26，与真值 1.08 同量级，主要问题是产品离散大，而不是测试台。 </p><pre><code>规格：SOC 误差 ±3.0 个百分点；每线 n=30；bootstrap 5000 次
产线              均值obs   sd_obs  CPK_obs  95%CI            PPM_obs   均值prod  sd_prod  CPK_校正  CPK_真值
Line A 稳定         +0.11%   0.59%   1.64   [1.36, 2.20]        0.5   +0.01%   0.53%    1.87      2.15
Line B 均值漂移       +1.26%   0.57%   1.01   [0.84, 1.33]     1188.5   +1.01%   0.46%    1.46      1.43
Line C 离散大        +0.21%   0.76%   1.23   [0.95, 1.84]      127.3   +0.36%   0.70%    1.26      1.08

三线合并（n=90）：均值 +0.52%，sd 0.83%，CPK 1.00，PPM 1349.1
若只报合并 CPK，B 线的均值漂移会被 A/C 的数据稀释。

样本量对 CPK 置信区间的影响（以 Line A 的 N=30 样本为总体，重复抽样 2000 次）
  n=10: CPK 点估计 1.64，95% 区间 [1.18, 3.02]，宽度 1.84
  n=20: CPK 点估计 1.64，95% 区间 [1.28, 2.43]，宽度 1.16
  n=30: CPK 点估计 1.64，95% 区间 [1.35, 2.19]，宽度 0.84
</code></pre><div class="table-wrap"><table class="data"><caption>表 4 · 三线 CPK 与测试系统剥离结果（条件：Demo 构造数据，每线 n=30、规格 ±3.0 个百分点、随机种子 20261224；数值为脚本实跑）</caption><thead><tr><th>产线</th><th>观测均值 / %</th><th>观测 sd / %</th><th>观测 CPK</th><th>95% 区间</th><th>观测 PPM</th><th>产品口径均值 / %</th><th>产品口径 sd / %</th><th>校正 CPK</th><th>仿真真值 CPK</th></tr></thead><tbody><tr><td>Line A 稳定</td><td>+0.11</td><td>0.59</td><td>1.64</td><td>[1.36, 2.20]</td><td>0.5</td><td>+0.01</td><td>0.53</td><td>1.87</td><td>2.15</td></tr><tr><td>Line B 均值漂移</td><td>+1.26</td><td>0.57</td><td>1.01</td><td>[0.84, 1.33]</td><td>1188.5</td><td>+1.01</td><td>0.46</td><td>1.46</td><td>1.43</td></tr><tr><td>Line C 离散大</td><td>+0.21</td><td>0.76</td><td>1.23</td><td>[0.95, 1.84]</td><td>127.3</td><td>+0.36</td><td>0.70</td><td>1.26</td><td>1.08</td></tr><tr><td>三线合并</td><td>+0.52</td><td>0.83</td><td>1.00</td><td>—</td><td>1349.1</td><td>—</td><td>—</td><td>—</td><td>—</td></tr></tbody></table></div><p> 合并那一行是最容易被误读的：三线合并后均值 +0.52%、标准差 0.83%、CPK 1.00，看起来像是“整体过程刚过 1.0，再优化一点就行”；但拆开看，Line A 的 CPK 1.64 与 Line C 的 1.23 被 Line B 的均值漂移拉低，而 Line B 自己的 PPM 约 1189，是 Line A 的两千多倍。只看合并 CPK，既看不出 B 线的偏移，也看不出 C 线的离散；三条线该采取的措施完全不同：A 线优先换更稳的测试源/加平均，B 线先查校准偏置与测试台偏置、再收窄工艺均值，C 线查电芯批次/焊接/采样一致性。用合并数据做决策，往往会把资源投错方向。 </p><h2 id="失效反例-首件-cpk-1-64-放行-量产后客退-0-8" tabindex="-1">失效反例：首件 CPK 1.64 放行，量产后客退 0.8% <a class="header-anchor" href="#失效反例-首件-cpk-1-64-放行-量产后客退-0-8" aria-label="Permalink to &quot;失效反例：首件 CPK 1.64 放行，量产后客退 0.8%&quot;">​</a></h2><p><strong>现象：</strong>某产品试产时取一个班次、一台夹具的 30 颗样机，SOC 误差均值 +0.1%、标准差 0.55%，算得 CPK 约 1.76，评审认为“过程能力充足”；量产三个月后，客户端出现约 0.8% 的 SOC 超差返回，集中在一个生产基地的两条线。复测退回件发现：一条线的测试台偏置约 +0.25%，另一条线产品均值本身已漂到 +1.1%；两条线混在一起的数据此前从未分层。 </p><p><strong>根因：</strong>四个问题叠加。第一，样本只覆盖“最顺”的一台夹具、一个班次，没有分层，CPK 区间下界虽未低于 1.33，但也只差一点；第二，测试系统的偏置与重复性没有纳入误差预算，观测 CPK 虚高、均值偏移被当成“产品正常波动”；第三，量产阶段没有用控制图盯均值和极差，均值缓慢漂移没有被早期发现；第四，报告只给合并 CPK，没有按线/夹具/班次拆分，掩盖了单条线的问题。换句话说，试产数据本身没有“造假”，但抽样设计与口径让它无法支撑量产结论。 </p><p><strong>验证：</strong>①按产线/夹具/班次重算分层 CPK 与 PPM；②用金样或标准件测测试台偏置，重复测 10 次估重复性，做 GR&amp;R；③把退回件在参考台上复测，区分“产品真偏”与“测试偏”；④回溯试产与量产的控制图，确认均值从何时开始漂移、是否与换料/换夹具/换操作员相关；⑤检查 CPK 的 bootstrap 区间与样本量，判断试产结论本身是否统计上站得住。 </p><p><strong>对策：</strong>把“CPK 点估计”升级为“分层 CPK + 置信区间 + MSA + 控制图”的组合判据；试产样本必须覆盖全部产线/夹具/班次，至少给出每层的样本量与区间；测试系统偏置可扣则扣，不可扣则换算成保护带；量产阶段按班次/夹具抽检金样，控制图出现趋势即停线复核；客退件按线/夹具追溯，必要时把测试台偏置写入校准系数并复测库存。验收条款里建议写成“分层 CPK 点估计 ≥ 1.33 且 95% 区间下界 ≥ 1.0，同时控制图无失控点；测试系统 GR&amp;R 不超过产品标准差的 1/3；偏置已扣或已计入保护带”，而不是只写“CPK ≥ 1.33”。 </p><div class="callout warn"><div class="callout-title">CPK 不是良率，合并 CPK 更不是</div><p> CPK 假设分布形态、独立性与规格口径；PPM 才把分布换算成超差比例，而测试良率还受测试系统与判定规则影响。三条线合并后 CPK 1.00，不代表每条线都 1.00；把均值漂移与离散混在一个数里，会同时掩盖“该调均值”和“该降噪声”这两类完全不同的问题。 </p></div><h2 id="规格、ppm-与保护带-cpk-之后还要算什么" tabindex="-1">规格、PPM 与保护带：CPK 之后还要算什么 <a class="header-anchor" href="#规格、ppm-与保护带-cpk-之后还要算什么" aria-label="Permalink to &quot;规格、PPM 与保护带：CPK 之后还要算什么&quot;">​</a></h2><p> 规格是 CPK 的锚。对 SOC 精度，规格要写清：误差定义（显示 SOC − 参考 SOC，还是容量积分误差）、测试点（常温静置、带载、低温、不同 SOC 区段）、是否包含测试系统不确定度、单边还是双边、抽样与判定规则。若规格写的是“任何工况下 |误差| ≤ 3%”，而验证只在 25 ℃ 恒流下做，那么 CPK 再高也不代表现场。若规格允许“平均值 ≤ 3%、个体最大值 ≤ 5%”，那是两个不同的判据，不能混成一个 CPK。 </p><p> PPM 换算依赖分布假设。表 5 给出几种典型 CPK 在“均值居中、正态、独立”下的近似 PPM；一旦均值偏移或分布偏态/双峰，PPM 必须按实际分布算（或直接用实测超差计数）。Demo 里 Line B 的 CPK 1.01、PPM 约 1189；作为对照，均值居中的 CPK 1.01 对应约 2300 ppm 量级，说明同样的 CPK 下，均值靠哪一侧、σ 与规格的相对位置会改变 PPM。因此报告里应同时给 CPK、均值、σ、PPM 与直方图，而不是只给一个 CPK。 </p><p> 测试不确定度用保护带来处理：若测试系统重复性为 <code>σ_test</code>，想把“误放行”控制在约 5%，可在规格内缩 <code>k·σ_test</code>（例如 k 取 1.645，单向 95%），只接受落在内缩限内的产品；代价是“误拒”增加，需要通过降低 σ_test 或增加测量次数来平衡。更精细的做法是把测量不确定度纳入接受概率或贝叶斯判定，但核心原则不变：<strong>判定结果的不确定度必须由测试系统与样本量共同决定，不能只由产品数据本身决定。</strong></p><div class="table-wrap"><table class="data"><caption>表 5 · 典型 CPK 与近似 PPM 对照（条件：双边规格、均值居中、独立正态；仅用于量级参照，不可替代实际分布与测量系统分析）</caption><thead><tr><th>CPK（均值居中）</th><th>规格宽度 / σ</th><th>近似 PPM（双边）</th><th>工程含义</th></tr></thead><tbody><tr><td>1.00</td><td>6σ</td><td>约 2700</td><td>刚够“3σ”，离零缺陷很远</td></tr><tr><td>1.33</td><td>8σ</td><td>约 63</td><td>常见的量产门槛；仍需区间与控制图</td></tr><tr><td>1.67</td><td>10σ</td><td>约 0.6</td><td>对高可靠产品仍非零风险</td></tr><tr><td>2.00</td><td>12σ</td><td>约 0.002</td><td>通常需要很强工艺控制与测量能力</td></tr></tbody></table></div><h2 id="上线前检查清单" tabindex="-1">上线前检查清单 <a class="header-anchor" href="#上线前检查清单" aria-label="Permalink to &quot;上线前检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先冻结规格：</strong>写清 SOC 误差的定义、工况、单边/双边、是否含测试不确定度、样本与判定规则；规格在收数前冻结，不能看完数据再改。</li><li><strong>先做 MSA：</strong>用标准件/金样测偏置，重复测 10 次以上估重复性；多台设备/夹具做再现性；计算 GR&amp;R 并确认它对 CPK 结论的影响。</li><li><strong>分层抽样：</strong>覆盖所有产线/夹具/班次/关键物料批次；每层样本量写进计划；避免只取首件、单班、单台。</li><li><strong>同时报告：</strong>均值、标准差、CPK、PPM、直方图、95% 区间与样本量；单边规格用单边指数；非正态先分层或改用分位数指标。</li><li><strong>剥离测试系统：</strong>能扣的固定偏置扣除；不能扣的计入保护带；比较“观测 CPK”与“产品口径 CPK”，不要把测试噪声当成产品离散。</li><li><strong>看趋势而不只看批次：</strong>用均值—极差或单值—移动极差控制图；定义失控/趋势/漂移的处置与停线规则。</li><li><strong>合并前先分层：</strong>先看分层 CPK，再看合并 CPK；层间均值差显著时，以分层结论为准，并追查差异来源。</li><li><strong>客退回流：</strong>退回件在参考台复测，按线/夹具/批次/时间追溯；把真实失效模式回流到 CPK 口径、测试系统与工艺控制，而不是只修单颗。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A/B 级 · AIAG <em>Statistical Process Control (SPC)</em> 参考手册（第 2 版，2005）：</strong>过程能力指数、控制图与初始过程研究的行业实践；具体抽样频次、接受准则与 CPK 目标按企业/客户要求。</li><li><strong>A/B 级 · AIAG <em>Measurement Systems Analysis (MSA)</em> 参考手册（第 4 版，2010）：</strong>GR&amp;R、偏置、线性、稳定性与量具研究的方法；具体判定阈值（如 %GR&amp;R 的 10%/30% 分档）按手册与场景使用，不能生搬。</li><li><strong>A 级 · ISO 22514-2:2017：</strong><em>Statistical methods in process management — Capability and performance — Part 2: Process capability and performance of time-dependent process models</em>；过程能力与性能指标的国际标准参照。</li><li><strong>A 级 · ISO 7870-2:2013：</strong><em>Control charts — Part 2: Shewhart control charts</em>；控制图与受控判据的规范参照。</li><li><strong>A 级 · ISO 5725-2:2019：</strong><em>Accuracy (trueness and precision) of measurement methods and results — Part 2: Basic method for the determination of repeatability and reproducibility of a standard measurement method</em>；重复性与再现性试验的设计与计算参照。</li><li><strong>B 级 · IEC 61960-3:2017：</strong>便携式锂二次电芯/电池的容量与测试条件；用于界定“SOC 误差测试”的参考容量与工况口径，具体条款以最新版本为准。</li><li><strong>C 级 · D. C. Montgomery，<em>Introduction to Statistical Quality Control</em>，Wiley（第 8 版，2019）：</strong>SPC、过程能力与测量系统分析的教材推导；用于核对 CPK、PPM 与置信区间的定义。</li><li><strong>D 级 · 本页 Demo 与算例：</strong>三条产线的产品均值/标准差、测试偏置/重复性、规格 ±3% 与随机种子 20261224 均为构造设定；1.64、1.01、1.23、1.00、1189 ppm 等为脚本输出，不对应任何真实产线或产品。实际放行须用实测数据、MSA 与统计软件复核。</li></ol><p> 边界：本页聚焦电量计产线 SOC 精度的 CPK 与测试系统分析，不展开 DOE、SPC 全部控制图规则、抽样标准（如 AQL）与可靠性寿命模型；与产线校准流程、夹具接口和 CPK 数据采集的关系，见<a href="/gauge/06-validation/production.html">《量产校准与测试》</a>与<a href="/gauge/05-design/production-test-interface.html">《产测接口与测试夹具》</a>；动态与低温工况下的 SOC 验证见<a href="/gauge/06-validation/dynamic-load-temperature-validation.html">《动态负载与温度循环验证》</a>；现场返回件如何复现与闭环，见<a href="/gauge/06-validation/field-rma-validation.html">《现场返回件复现与失效验证》</a>。 </p><p> 本页核对截至 2026-12；AIAG、ISO 与 IEC 文档可能换版，具体公式、阈值、样本量与接受准则以最新官方版本和企业质量协议为准。Demo 仅依赖 Python 3 标准库，已在编写环境实跑；用于实际放行前，请替换为真实分层数据并重跑 MSA 与区间估计。 </p>`,44)])])}const m=d(e,[["render",s]]);export{C as __pageData,m as default};
