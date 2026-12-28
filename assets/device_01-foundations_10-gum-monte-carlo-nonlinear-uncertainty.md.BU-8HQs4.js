import{_ as e,o as n,c as r,a6 as o}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"GUM 到蒙特卡洛：非线性模型、相关性与不确定度传播复核","description":"一阶 GUM 在平方、比例、效率与相关输入面前可能失真；本文用 P=V²/R 与相关 V·I 算例对照 GUM 和 JCGM 101 蒙特卡洛法，给出覆盖率、最短区间、收敛判据与报告边界，附可运行 Demo。","frontmatter":{"title":"GUM 到蒙特卡洛：非线性模型、相关性与不确定度传播复核","description":"一阶 GUM 在平方、比例、效率与相关输入面前可能失真；本文用 P=V²/R 与相关 V·I 算例对照 GUM 和 JCGM 101 蒙特卡洛法，给出覆盖率、最短区间、收敛判据与报告边界，附可运行 Demo。","outline":[2,3]},"headers":[],"relativePath":"device/01-foundations/10-gum-monte-carlo-nonlinear-uncertainty.md","filePath":"device/01-foundations/10-gum-monte-carlo-nonlinear-uncertainty.md","lastUpdated":1798321525000}'),a={name:"device/01-foundations/10-gum-monte-carlo-nonlinear-uncertainty.md"};function d(i,t,s,c,M,u){return n(),r("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">设备 · 01 测量基础 · 不确定度传播</div><h1>GUM 到蒙特卡洛：非线性模型、相关性与不确定度传播复核</h1><p class="doc-lead"> 一阶 GUM 把测量模型在最佳估计值附近线性化，再用平方和开根合成标准不确定度；这套方法对多数线性模型足够好，却在平方、比例、效率、dB 与相关输入面前可能给出偏移的均值、对称但错误的区间。功率 <code>P=V²/R</code> 中，电压 5%、电阻 5% 的相对不确定度已经会让分布出现可见偏斜；若电压与电流由同一台表、同一时段测得，忽略相关性会把不确定度低估近三成。本页先讲清 GUM 的成立条件，再用 JCGM 101 的蒙特卡洛法（MCM）逐项复核，并给出可复算的 Demo 与报告边界。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-MEAS-10</span><span class="chip">维度：01 · 测量基础</span><span class="chip tone-brand">对象：GUM / MCM / 非线性与相关输入</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">一阶 GUM 是“局部切线”，MCM 是“把分布真正传过去”</div><p>GUM 用灵敏度系数 <code>c_i=∂f/∂x_i</code> 把输入的不确定度线性映射到输出，计算轻、可解释，但它默认输入不确定度相对较小、模型在工作点附近近似线性、输出近似正态且区间对称。MCM 按输入的概率分布大量抽样，直接统计输出的均值、标准差、偏度与覆盖区间；它不是“比 GUM 更高级所以总该用”，而是用来检验线性化与分布假设是否成立。输入分布若来自猜测，MCM 只会更精确地放大这个猜测。</p></div><p><strong>现场场景（构造案例）。</strong> 工程师用 12 V 电压与 24 Ω 电阻计算负载功率，电压和电阻各按 ±5%、±10% 的分布评估，GUM 给出 <code>P=6.000 W，u=0.671 W，U(k=2)=1.34 W</code>，区间 [4.66, 7.34] W。另一组用同一台数据采集器同时测电压与电流算输入功率，两路受同一参考源与同一时段温度影响，相关系数约 0.8；若按独立输入合成，得到 U=0.54 W，计入相关性后变成 U=0.69 W，相差约 28%。前者还只是均值偏移与区间不对称的问题，后者则直接改变“够不够用”的结论。这类场景在电源效率、电池功率、传感器比率与 dB 换算中非常常见。 </p><p> 本页面向需要出具不确定度报告、做测量模型复核的工程师。基础概念与报告写法见 <a href="/device/01-foundations/05-measurement-uncertainty-report.html">从校准证书到测试报告</a>，溯源与校准见 <a href="/device/01-foundations/02-accuracy-uncertainty-calibration.html">准确度、不确定度与校准溯源</a>，测量系统变异见 <a href="/device/01-foundations/08-msa-grr-anova-attribute.html">测量系统分析</a>。文中数值为构造算例，不代表任何具体仪器或产品。 </p><h2 id="一、一阶-gum-的四个隐含前提" tabindex="-1">一、一阶 GUM 的四个隐含前提 <a class="header-anchor" href="#一、一阶-gum-的四个隐含前提" aria-label="Permalink to &quot;一、一阶 GUM 的四个隐含前提&quot;">​</a></h2><p> GUM 的合成公式 <code>u_c² = Σ(c_i u_i)² + 2Σ_{i&lt;j} c_i c_j u_i u_j r_ij</code> 来自对 <code>y=f(x)</code> 在最佳估计值处的一阶泰勒展开。成立需要四个条件同时大致满足：输入不确定度相对量值较小（通常相对标准不确定度几个百分点以内）、模型在工作点附近近似线性、输出分布可由均值和方差较好描述（近似正态、对称）、输入之间的相关系数可估计且稳定。条件不满足时，仍可算出一个数字，但它可能不是你想报告的“95% 区间”。 </p><p> 特别要注意“均值偏移”。对非线性函数，<code>E[f(X)] ≠ f(E[X])</code>：<code>P=V²/R</code> 在 V 与 R 独立时，<code>E[V²]=μ_V²+σ_V²</code>，而 <code>E[1/R]≈(1/μ_R)(1+σ_R²/μ_R²)</code>，两项都会把均值往上推。GUM 通常仍把 <code>f(x̄)</code> 当作输出最佳估计，不修正这个偏移；当相对不确定度较大时，偏移会与标准不确定度同量级，区间就会出现“下侧短、上侧长”的偏斜。 </p><pre><code>【测量模型与一阶传播】
y = f(x_1, x_2, …, x_n)
灵敏度系数： c_i = ∂f / ∂x_i   （在 x_i 的最佳估计处取值）
合成方差： u_c² = Σ (c_i·u_i)² + 2·Σ_{i&lt;j} c_i·c_j·u_i·u_j·r_ij
相关输入： u_c² = c^T · C · c    （C 为输入协方差矩阵）
扩展不确定度：U = k·u_c；k=2 仅在输出近似正态、u_c 足够可靠时约对应 95%

【两个常用模型】
P = V² / R： c_V = 2V/R，c_R = −V²/R²
  相对形式： u_P/P ≈ sqrt( (2·u_V/V)² + (u_R/R)² )   （独立）
P = V·I： c_V = I，c_I = V
  u_P² = I²u_V² + V²u_I² + 2·V·I·u_V·u_I·r_VI
  完全正相关 r=+1 时：u_P ≈ I·u_V + V·u_I（线性相加）
  完全独立 r=0 时：u_P ≈ sqrt(I²u_V² + V²u_I²)</code></pre><h2 id="二、灵敏度系数、相关性与-相对形式-的陷阱" tabindex="-1">二、灵敏度系数、相关性与“相对形式”的陷阱 <a class="header-anchor" href="#二、灵敏度系数、相关性与-相对形式-的陷阱" aria-label="Permalink to &quot;二、灵敏度系数、相关性与“相对形式”的陷阱&quot;">​</a></h2><p> 灵敏度系数把输入单位换算到输出单位，也告诉你哪个输入是主导项。对 <code>P=V²/R</code>，V 的指数是 2，所以电压的 1% 相对不确定度会在功率上放大成 2%；R 的指数是 −1，1% 就贡献 1%。用相对形式可快速比较：<code>u_P/P = sqrt((2u_V/V)² + (u_R/R)²)</code>（独立时）。注意这只在“输入相对不确定度较小、忽略高阶项”时成立；若 V 的相对不确定度为 10%，电压项会达到 20%，此时高阶项与偏斜已经不可忽略，应改用 MCM 或至少做二阶修正。 </p><p> 相关性是最容易被忽略的一项。相关来源包括：共用标准源、共用一个分压网络、同一台表依次测电压与电流、同一温控环境下的同步漂移、同一软件滤波与平均窗口。若两输入正相关且灵敏度同号，合成方差会增加；若灵敏度反号，正相关反而会抵消部分误差。报告里应写出相关系数的来源与估计方法（重复测量的协方差、共用元件的灵敏度、温度系数相关性），不能只写“假定无关”。当相关系数无法量化时，可做敏感性分析：分别按 r=0、r=+0.5、r=+1 计算，说明区间对相关性假设的敏感程度。 </p><div class="table-wrap"><table class="data"><caption>表 1 · GUM 一阶传播与蒙特卡洛（MCM）的适用对比（JCGM 101 给出 MCM 的抽样、覆盖区间与自适应流程）</caption><thead><tr><th>维度</th><th>一阶 GUM</th><th>MCM</th><th>选用建议</th></tr></thead><tbody><tr><td>计算量</td><td>只需灵敏度系数与方差/协方差，手算即可</td><td>需大量抽样与排序，通常用脚本/软件</td><td>线性、小不确定度、报告需解析追溯 → GUM；否则用 MCM 复核</td></tr><tr><td>非线性</td><td>在工作点线性化，忽略二阶项与均值偏移</td><td>直接把完整函数作用于抽样值</td><td>平方、比例、效率、dB、小信号比值 → 优先 MCM</td></tr><tr><td>相关性</td><td>可计入协方差项，但需已知 r_ij</td><td>在抽样中构造相关输入（如 Cholesky）</td><td>相关明显且不可忽略 → 计入并做敏感性分析</td></tr><tr><td>输出分布</td><td>默认近似正态、对称区间</td><td>给出实际分布、偏度与任意覆盖区间</td><td>偏斜显著 → 报告最短/概率对称区间并注明</td></tr><tr><td>收敛与验证</td><td>依赖有效自由度（Welch–Satterthwaite）</td><td>需检查 MCSE、收敛与数值容差</td><td>MCM 不能自动证明输入 PDF 正确，输入仍需溯源</td></tr></tbody></table></div><h2 id="三、jcgm-101-蒙特卡洛-怎么做、怎么判收敛" tabindex="-1">三、JCGM 101 蒙特卡洛：怎么做、怎么判收敛 <a class="header-anchor" href="#三、jcgm-101-蒙特卡洛-怎么做、怎么判收敛" aria-label="Permalink to &quot;三、JCGM 101 蒙特卡洛：怎么做、怎么判收敛&quot;">​</a></h2><p> MCM 的流程是：先为每个输入量指定概率分布与参数（正态、矩形、三角、U 形等或经验分布），按分布抽样；若输入相关，则按协方差矩阵生成相关样本；把每组抽样代入完整测量模型得到输出样本；再由输出样本计算均值、标准差、覆盖区间。JCGM 101 还给出自适应流程：先用 M 次（如 10⁴）抽样粗估，再根据数值容差与稳定性决定是否增加到 10⁵–10⁶ 次，避免“一次抽 10 万就下结论”的随意性。 </p><p> “95% 区间”有两种常见定义：一是概率对称区间，取下 2.5% 与上 97.5% 分位数，左右尾部各 2.5%；二是最短覆盖区间，寻找包含 95% 样本且宽度最短的区间。输出偏斜时，两者会不同：GUM 的 <code>y ± 2u_c</code> 既不是严格的概率对称区间，也不是最短区间。报告应写明用的是哪一种、覆盖概率是多少，并在 MCM 样本量不够或分布假设不确定时避免给出过度精确的小数位。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常见非线性/相关测量模型与复核要点（均需先确认输入分布与相关性来源；表中为模型识别，不是具体产品的规格）</caption><thead><tr><th>模型 / 场景</th><th>GUM 一阶风险</th><th>MCM 复核重点</th><th>报告提示</th></tr></thead><tbody><tr><td>P = V²/R（功率、发热）</td><td>V 的指数 2 放大相对不确定度；均值上偏；区间不对称</td><td>偏度、均值偏移、最短区间</td><td>相对 u 超过约 5%–10% 时建议 MCM</td></tr><tr><td>P = V·I，V 与 I 相关</td><td>忽略 r 会低估或高估 u_c</td><td>构造函数相关抽样；敏感性 r=0/0.5/1</td><td>写明相关来源与 r 的估计方法</td></tr><tr><td>η = P_out / P_in（效率）</td><td>分子分母相关；小效率差时相对误差被放大</td><td>同源损耗相关性；比值分布偏斜</td><td>效率接近 100% 时对差值敏感，需另建损耗模型</td></tr><tr><td>dB / 比值 / 衰减</td><td>对数变换使正负不对称；近零值发散</td><td>输入区间是否包含零、分布尾部</td><td>避免把对称 dB 区间反变换成对称线性区间</td></tr><tr><td>多量程/多点校准插值</td><td>拟合系数与残差相关；线性近似范围有限</td><td>把校准协方差与插值不确定性一起传播</td><td>说明拟合模型、外推边界与相关系数</td></tr></tbody></table></div><h2 id="四、可运行-demo-p-v2-r-与相关-v·i-的-gum-mcm-对照" tabindex="-1">四、可运行 Demo：P=V²/R 与相关 V·I 的 GUM/MCM 对照 <a class="header-anchor" href="#四、可运行-demo-p-v2-r-与相关-v·i-的-gum-mcm-对照" aria-label="Permalink to &quot;四、可运行 Demo：P=V²/R 与相关 V·I 的 GUM/MCM 对照&quot;">​</a></h2><p> 下面的脚本只用标准库，抽样 20 万次：模型 1 为 <code>P=V²/R</code>，V=12±0.6 V、R=24±1.2 Ω、独立正态；模型 2 为 <code>P=V·I</code>，V=12±0.06 V、I=2±0.02 A、相关系数 0.8，用独立标准正态构造相关输入。脚本输出 GUM 与 MCM 的均值、标准差、偏度、覆盖区间与蒙特卡洛标准误（MCSE），并说明样本量固定、种子固定，便于复现。需要 Python 3.10 或更高版本。 </p><pre><code># demo_gum_mcm.py — GUM 一阶传播 vs JCGM 101 蒙特卡洛（构造算例）
import math
import random
from statistics import mean, stdev

M = 200_000
rng = random.Random(20261226)

def shortest_interval(xs, p=0.95):
    xs = sorted(xs)
    k = int(p * len(xs))
    return min((xs[i + k] - xs[i], xs[i], xs[i + k]) for i in range(len(xs) - k))

def skewness(xs):
    n, m = len(xs), mean(xs)
    m2 = sum((x - m) ** 2 for x in xs) / n
    m3 = sum((x - m) ** 3 for x in xs) / n
    return m3 / m2 ** 1.5

def pct(xs, q):
    xs = sorted(xs)
    return xs[int(q * (len(xs) - 1))]

# 模型 1：P = V^2 / R，V=12±0.6 V，R=24±1.2 Ω，独立
V0, uV, R0, uR = 12.0, 0.6, 24.0, 1.2
P0 = V0 ** 2 / R0
cV, cR = 2 * V0 / R0, -V0 ** 2 / R0 ** 2
uP_gum = math.hypot(cV * uV, cR * uR)
U_gum = 2 * uP_gum
mcm = [(V0 + rng.gauss(0, uV)) ** 2 / (R0 + rng.gauss(0, uR)) for _ in range(M)]
m1, s1 = mean(mcm), stdev(mcm)
wl, wlo, whi = shortest_interval(mcm)
print(&quot;Model 1: P = V^2 / R, V=12+/-0.6 V, R=24+/-1.2 ohm, independent&quot;)
print(f&quot;GUM: P0={P0:.4f} W, cV={cV:.3f}, cR={cR:.4f}, u_c={uP_gum:.4f} W, U(k=2)={U_gum:.4f} W&quot;)
print(f&quot;GUM interval: [{P0-U_gum:.4f}, {P0+U_gum:.4f}] W&quot;)
print(f&quot;MCM: mean={m1:.4f} W, sd={s1:.4f} W, skew={skewness(mcm):+.3f}, MCSE={s1/math.sqrt(M):.5f} W&quot;)
print(f&quot;MCM percentile 95%: [{pct(mcm,0.025):.4f}, {pct(mcm,0.975):.4f}] W&quot;)
print(f&quot;MCM shortest 95%: [{wlo:.4f}, {whi:.4f}] W, width={wl:.4f} W&quot;)

# 模型 2：P = V * I，相关输入；rho=0.8
Vi, uVi, Ii, uIi, rho = 12.0, 0.06, 2.0, 0.02, 0.8
u_ind = math.hypot(Ii * uVi, Vi * uIi)
u_corr = math.sqrt((Ii * uVi) ** 2 + (Vi * uIi) ** 2 + 2 * Ii * Vi * rho * uVi * uIi)
print(&quot;Model 2: P = V * I, V=12+/-0.06 V, I=2+/-0.02 A, rho=0.8&quot;)
print(f&quot;GUM independent: u_c={u_ind:.4f} W, U(k=2)={2*u_ind:.4f} W&quot;)
print(f&quot;GUM correlated : u_c={u_corr:.4f} W, U(k=2)={2*u_corr:.4f} W&quot;)
corr = []
for _ in range(M):
    z1, z2 = rng.gauss(0, 1), rng.gauss(0, 1)
    dv = uVi * z1
    di = uIi * (rho * z1 + math.sqrt(1 - rho ** 2) * z2)
    corr.append((Vi + dv) * (Ii + di))
print(f&quot;MCM correlated: mean={mean(corr):.4f} W, sd={stdev(corr):.4f} W, &quot;
      f&quot;95% shortest=[{shortest_interval(corr)[1]:.4f}, {shortest_interval(corr)[2]:.4f}] W&quot;)</code></pre><p> 用本机 Python 3.12 实际运行，输出如下（固定种子；换成其他随机数序列，末位会变但量级一致）： </p><pre><code>Model 1: P = V^2 / R, V=12+/-0.6 V, R=24+/-1.2 ohm, independent
GUM: P0=6.0000 W, cV=1.000, cR=-0.2500, u_c=0.6708 W, U(k=2)=1.3416 W
GUM interval: [4.6584, 7.3416] W
MCM: mean=6.0292 W, sd=0.6735 W, skew=+0.242, MCSE=0.00151 W
MCM percentile 95%: [4.7844, 7.4208] W
MCM shortest 95%: [4.7110, 7.3368] W, width=2.6258 W
Model 2: P = V * I, V=12+/-0.06 V, I=2+/-0.02 A, rho=0.8
GUM independent: u_c=0.2683 W, U(k=2)=0.5367 W
GUM correlated : u_c=0.3436 W, U(k=2)=0.6873 W
MCM correlated: mean=24.0011 W, sd=0.3431 W, 95% shortest=[23.3189, 24.6666] W</code></pre><p><strong>怎么读。</strong> 模型 1 中，GUM 给出对称区间 [4.6584, 7.3416] W；MCM 的均值上移到 6.0292 W（约 +0.5%），标准差 0.6735 W 与 GUM 的 0.6708 W 接近，但偏度 +0.242 使分布右尾更长：概率对称区间为 [4.7844, 7.4208] W，最短 95% 区间为 [4.7110, 7.3368] W。三个区间的上下端差异约 0.1 W 量级，对“功率是否超过 7.3 W”这类判定已经可能改变结论。模型 2 更直观：忽略 r=0.8 时 u_c=0.2683 W，计入后为 0.3436 W，MCM 的 sd=0.3431 W 与解析相关公式吻合；如果误按独立计算，U 会被低估约 28%。 </p><p> 这也解释了为什么“GUM 算完再拿 MCM 验一遍”是值得的：若 MCM 的均值、标准差与区间和 GUM 的一阶结果接近，说明线性化与正态假设可接受；若差异明显，至少应在报告中说明非线性/相关性/偏斜的影响，或直接采用 MCM 的覆盖区间。MCM 自身也有抽样误差：本次 20 万次抽样下 MCSE 约 0.0015 W，约为标准不确定度的 0.2%；若要把区间端点精确到 0.001 W 量级，或要估计很远的尾部概率，就需要更多抽样并检查结果随样本量的稳定性。模型 2 的 MCM 输出还可以用来检查分布形状与尾部，而 GUM 只给一个标准差数字。 </p><h2 id="五、报告与判定-写清假设-再谈-u" tabindex="-1">五、报告与判定：写清假设，再谈 U <a class="header-anchor" href="#五、报告与判定-写清假设-再谈-u" aria-label="Permalink to &quot;五、报告与判定：写清假设，再谈 U&quot;">​</a></h2><p> 无论用 GUM 还是 MCM，报告的核心都是“模型 + 输入分布 + 相关性 + 输出区间 + 覆盖概率”。建议写清：测量模型与各输入量的符号、单位、最佳估计值及其标准不确定度/分布；相关性的来源与数值，或明确说明未计入的理由；所用的方法（GUM 一阶、二阶或 MCM）与抽样次数、数值容差、MCSE；覆盖区间的定义（概率对称或最短）及覆盖概率；是否做敏感性分析（r、分布类型、样本量）。只写“U=0.69 W，k=2”无法支撑复核，因为读者不知道 r 取了什么、模型是否经过验证。 </p><p> 对于判定，仍应使用事先约定的规则：简单接受、保护带或共享风险。MCM 区间若不对称，不能直接套用“±U”的保护带；可把下侧与上侧不确定度分别处理，或按“测量结果 + 上侧扩展不确定度 ≤ 上限”等规则明确约定。若分布严重偏斜、尾部远离正态，还应评估“超出规格的概率”而不是只报 95% 区间；同时注意输入分布本身可能只是工程假设（如矩形分布），MCM 不会让这个假设自动成立。 </p><p><strong>失效反例 A：把相关输入当独立。</strong> 同一台数据采集器同时测 12 V 与 2 A 计算功率，两路共享参考源与温度漂移，r 约 0.8；按独立算得 U=0.54 W，实际按相关算得 U=0.69 W，报告却称“独立、k=2、95%”。验证方法是做重复测量并计算两路残差的相关系数，或改变一路的输入看另一路是否跟随；对策是计入协方差并做 r 的敏感性分析。相关性不是“加一个保险系数”，而是模型的一部分。 </p><p><strong>失效反例 B：忽略非线性与均值偏移。</strong> 用 GUM 报告 <code>P=6.000 W，U=1.34 W</code>，但 MCM 的均值为 6.029 W、分布右偏，实测样本或模拟显示超过 7.34 W 的概率高于按正态假设算出的值。根因是 V 的平方项与 R 的倒数项带来的二阶项；验证方法是提高相对不确定度做敏感性分析，看 GUM 与 MCM 的偏差如何随 u 增大；对策是 MCM 或二阶修正，并在报告中说明区间不对称。 </p><p><strong>失效反例 C：MCM 输入分布拍脑袋。</strong> 把电阻的 ±5% 容差当成正态 3σ，或把矩形当成正态，都会改变尾部概率；MCM 精确地传播了一个错误假设，仍会给出“很窄”的区间。验证方法是对比矩形、三角、正态三种输入分布下的区间差异；对策是把输入分布依据写清（数据手册容差、校准证书、历史重复性），并在区间对分布敏感时报告范围。MCM 是计算工具，不是输入信息的替代品。 </p><h2 id="六、检查清单" tabindex="-1">六、检查清单 <a class="header-anchor" href="#六、检查清单" aria-label="Permalink to &quot;六、检查清单&quot;">​</a></h2><ol class="steps"><li><b>写清模型：</b>给出完整函数、变量单位与最佳估计值；平方、比值、对数、多变量插值要单独标出。</li><li><b>列出输入不确定度：</b>每项注明来源、分布类型、标准不确定度或半宽；A 类与 B 类分开，避免重复计入。</li><li><b>识别相关性：</b>共用标准源、同一表、同一温控/时段、同一分压网络都要检查；估计 r 或给出合理区间。</li><li><b>先做一阶 GUM：</b>算灵敏度系数、相对贡献与 u_c；看哪个输入主导，再决定是否需要 MCM。</li><li><b>判断是否需要 MCM：</b>模型非线性、相对 u 较大、输入相关且不可忽略、输出可能偏斜、需要非对称区间时，用 MCM 复核。</li><li><b>设置 MCM：</b>给定分布与相关结构，先 10⁴ 次粗估，再按稳定性与 MCSE 增至 10⁵–10⁶；记录种子与代码。</li><li><b>报告区间：</b>写清覆盖概率与区间类型（概率对称/最短），必要时同时给两种；不要只给 ±U。</li><li><b>做敏感性分析：</b>对 r、分布类型、样本量与非线性程度逐项扰动，说明结论是否稳健。</li><li><b>回到判定：</b>把区间与保护带规则、规格限值结合；不对称或偏斜时，评估超出概率而非只比较均值。</li><li><b>保留可复现材料：</b>模型公式、输入依据、脚本与随机种子、输出样本/汇总；便于他人复核。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 标注：A（标准/规范原文、原厂数据手册）、B（应用指南/技术报告）、C（教材/论文）、D（工程经验）。截至 2026-12，GUM 与 JCGM 指南的现行版本与补充文件可能更新；实际报告应以现行版本、认可机构要求与客户合同为准。本页的 GUM/MCM 数值为构造算例，输入分布、相关性与模型均为假设，不代表任何具体仪表或产品的实测不确定度；本页不替代针对具体测量过程的计量确认。 </p><ul><li><strong>（A 级）JCGM 100:2008</strong>，<em>Evaluation of measurement data — Guide to the expression of uncertainty in measurement (GUM)</em>：测量模型、灵敏度系数、协方差传播、扩展不确定度与有效自由度的基础。</li><li><strong>（A 级）JCGM 101:2008</strong>，<em>Evaluation of measurement data — Supplement 1 to the GUM — Propagation of distributions using a Monte Carlo method</em>：MCM 的抽样流程、覆盖区间、自适应实现与数值容差。</li><li><strong>（A 级）ISO/IEC Guide 98-3:2008</strong>，<em>Uncertainty of measurement — Part 3: Guide to the expression of uncertainty in measurement</em>：GUM 的 ISO 版本；<strong>ISO/IEC Guide 98-3/Suppl 1:2008</strong>：MCM 补充指南。</li><li><strong>（A 级）ISO/IEC 17025:2017</strong>，<em>General requirements for the competence of testing and calibration laboratories</em>：测量不确定度评定、报告与符合性声明的实验室要求（具体条款以现行标准为准）。</li><li><strong>（B 级）BIPM</strong>，<em>Evaluation of measurement data — Supplement 2: Extension to any number of output quantities</em>（JCGM 102:2011）与 <strong>EURACHEM/CITAC</strong>，<em>Quantifying Uncertainty in Analytical Measurement</em>（CG 4，现行版）：多输出量与化学/分析测量的不确定度实践。</li><li><strong>（C 级）M. G. Cox &amp; P. M. Harris</strong>（2006），<em>The use of a Monte Carlo method for evaluating uncertainty and expanded uncertainty</em>, Metrologia 43：GUM 补充 1 的方法学背景；<strong>JCGM 100/101</strong> 相关教材与论文。</li><li><strong>（D 级）工程经验</strong>：P=V²/R 与相关 V·I 的算例、r=0.8 的构造、报告检查清单与失效案例，来自常见电源/数据采集测量实践，需按实际电路、仪器与校准数据重建模型。</li></ul>`,34)])])}const p=e(a,[["render",d]]);export{m as __pageData,p as default};
