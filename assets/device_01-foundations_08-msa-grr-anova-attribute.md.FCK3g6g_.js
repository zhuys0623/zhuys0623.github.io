import{_ as a,o as n,c as r,a6 as e}from"./chunks/framework.CQJJZeXE.js";const R=JSON.parse('{"title":"测量系统分析（MSA）：ANOVA GR&R、NDC 与属性一致性","description":"从研究设计、方差分量到判定规则讲清测量系统分析：用 10 件×3 人×2 次交叉设计的 ANOVA GR&R 算出 EV、AV、GRR 与 NDC，再以 20 件属性评级演示 Kappa，附可运行 Demo、失效反例与实施清单。","frontmatter":{"title":"测量系统分析（MSA）：ANOVA GR&R、NDC 与属性一致性","description":"从研究设计、方差分量到判定规则讲清测量系统分析：用 10 件×3 人×2 次交叉设计的 ANOVA GR&R 算出 EV、AV、GRR 与 NDC，再以 20 件属性评级演示 Kappa，附可运行 Demo、失效反例与实施清单。","outline":[2,3]},"headers":[],"relativePath":"device/01-foundations/08-msa-grr-anova-attribute.md","filePath":"device/01-foundations/08-msa-grr-anova-attribute.md","lastUpdated":1798321525000}'),o={name:"device/01-foundations/08-msa-grr-anova-attribute.md"};function p(s,t,i,d,m,l){return n(),r("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">设备 · 01 测量基础 · 测量系统分析</div><h1>测量系统分析（MSA）：ANOVA GR&amp;R、NDC 与属性一致性</h1><p class="doc-lead"> 校准证书只说明仪器“偏不偏”，测量系统分析（MSA）回答的是“散不散、分不分得开、换个人或换班次还灵不灵”。同一块 12 V 电源板，同一台表，三人各测两遍，极差可能从 8 mV 变成 35 mV；若测量系统自身的变异已吃掉公差三分之一，后面的合格判定都只是在猜。本页把 GR&amp;R 研究设计、ANOVA 方差分量、%GRR、NDC 与属性 Kappa 放进同一套可复算流程，并用 60 个读数的 Demo 走完从数据到判定的全过程。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-MEAS-08</span><span class="chip">维度：01 · 测量基础</span><span class="chip tone-brand">对象：GR&amp;R / 量具研究 / 属性一致性</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">校准管偏倚，GRR 管变异，NDC 管分辨</div><p>校准用可溯源标准器找出“示值—参考值”的系统偏差；GR&amp;R 用重复测量估计重复性与再现性的随机变异；可区分类别数（NDC）说明系统能把过程零件分成几个可辨等级。三者不能互相替代：GRR 好但整体偏 4 mV，仍会把好件判坏；校准准但 GRR 大，合格边界会被噪声淹没。MSA 的结论必须带着公差、操作者、取样与工况一起写。</p></div><p><strong>现场场景。</strong> 电源板工位用 6.5 位万用表经继电器与夹具测 12 V 输出，规格 ±50 mV。同一块板三次读数为 12.006 V、11.994 V、12.011 V，夜班又系统性偏高约 6 mV；送校的表却显示示值误差仅 +0.8 mV、U=0.3 mV。问题不在“表准不准”，而在夹具接触、压接位置、继电器通道、热电势与读数等待共同制造的变异。这正是 MSA 要拆开的东西：把零件间差异（PV）、操作者间差异（AV）与同人同件重复差异（EV）分开估计，再判断系统配不配得上 ±50 mV 的规格。 </p><p> 本页面向测试、质量与计量工程师。不确定度合成见 <a href="/device/01-foundations/05-measurement-uncertainty-report.html">从校准证书到测试报告</a>，台架校准与期间核查见 <a href="/device/08-automation-selection/10-test-station-calibration.html">自动测试台架校准</a>，夹具物理来源见 <a href="/device/01-foundations/07-kelvin-fixture.html">测试夹具与 Kelvin 连接</a>。文中数值均为带假设的构造算例。 </p><h2 id="一、测量系统分析研究什么" tabindex="-1">一、测量系统分析研究什么 <a class="header-anchor" href="#一、测量系统分析研究什么" aria-label="Permalink to &quot;一、测量系统分析研究什么&quot;">​</a></h2><p> 测量系统不只包括仪器，还包括操作者、夹具、线缆、夹持定位、环境、读数方法与软件。常见研究有五类：偏倚与线性看均值是否偏离参考值、是否随量程变化；稳定性看偏倚是否随时间漂移；重复性与再现性合称 GR&amp;R，看同条件散差与不同操作者/班次/夹具间的散差；属性一致性则针对通止规、目检、OK/NG 等离散输出。很多团队把“校准合格”当成 MSA 完成，其实只覆盖了偏倚，完全没碰变异与分辨能力。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 常见测量系统研究类型（研究设计、样本量与阈值应结合行业手册、客户要求与风险等级确定）</caption><thead><tr><th>类型</th><th>回答的问题</th><th>典型设计</th><th>关键输出</th><th>常见误用</th></tr></thead><tbody><tr><td>偏倚 / 线性</td><td>均值差多少；误差是否随量程变化</td><td>标准件覆盖多个量程点，每点重复读数</td><td>偏倚、回归斜率与截距</td><td>只看单点校准；把线性误差当噪声</td></tr><tr><td>稳定性</td><td>系统随时间是否漂移</td><td>固定核查件与操作者，按周/月测量</td><td>控制限、趋势、异常点</td><td>核查件自身漂移；只测空载工况</td></tr><tr><td>交叉 GR&amp;R</td><td>重复性与操作者差异各占多少</td><td>10 件 × 3 人 × 2–3 次，随机化盲测</td><td>EV、AV、GRR、%GRR、NDC</td><td>零件只取一件；顺序固定；混淆公差与过程变异</td></tr><tr><td>属性一致性</td><td>OK/NG 或等级判定是否可重复、可复现</td><td>覆盖边界的样件 × 多评价员 × 多次，含参考判定</td><td>一致率、Kappa、误拒/误收</td><td>只挑明显件；把 100% 一致当有效</td></tr></tbody></table></div><h2 id="二、研究设计-10×3×2-不是随便凑的数" tabindex="-1">二、研究设计：10×3×2 不是随便凑的数 <a class="header-anchor" href="#二、研究设计-10×3×2-不是随便凑的数" aria-label="Permalink to &quot;二、研究设计：10×3×2 不是随便凑的数&quot;">​</a></h2><p> 经典交叉设计是 10 个零件、3 名操作者、每人每件测 2–3 次，共 60–90 个读数。至少 10 件是为了让零件间变异 PV 有足够自由度作“信号”；若零件都从同一批挑得很接近，PV 被压小，%study variation 会被放大，可能把够用的系统误判为不合格。反之，故意挑跨大范围的 10 件，%study variation 好看，却不代表产线真实波动。正确做法是让零件代表实际过程变异，并同时报告以公差为分母的 %tolerance。 </p><p> 操作者要覆盖实际使用该系统的班次与熟练度；只让最熟的工程师测，AV 会被低估。测量顺序必须随机化，最好由软件生成随机表，操作者不知道零件历史与别人结果；每次重复都应重新夹持、重新归零或走完整读数流程，否则测到的只是同一读数的复制。对破坏性测试（拉拔、焊接强度、寿命试验等），同一件无法被多人重复测量，须改用嵌套设计：零件嵌套在批次或操作者内，分别估计批间、操作者与重复性变异，交互作用无法分离，报告中应说明假设。属性研究则要覆盖“明显好、边界附近、明显坏”三类样件，边界不足会让 Kappa 虚高。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 交叉 GR&amp;R 研究设计要点与失配后果（示例：10 件 × 3 人 × 2 次，随机化测量；风险高时可增加零件、操作者或重复次数）</caption><thead><tr><th>要素</th><th>推荐做法</th><th>做错的后果</th><th>验证方法</th></tr></thead><tbody><tr><td>零件数量与范围</td><td>≥10 件，覆盖过程变异或规格边界，记录依据</td><td>太近使 %GRR 虚高；太宽使结论不具代表性</td><td>画零件均值图，核对实际工况分布</td></tr><tr><td>操作者与班次</td><td>≥3 人，覆盖实际使用者与班次</td><td>AV 被低估，换班后问题才暴露</td><td>比较操作者均值、残差与手法差异</td></tr><tr><td>重复次数与夹持</td><td>每件每人 2–3 次，每次重新夹持归零</td><td>EV 自由度低；只重复读数会低估 EV</td><td>检查原始记录是否独立夹持</td></tr><tr><td>顺序与盲测</td><td>随机顺序、操作者不知历史结果</td><td>记忆效应与期望偏差混入 AV/EV</td><td>保留随机表，复算时可追溯</td></tr></tbody></table></div><h2 id="三、anova-方差分量-把-60-个读数拆成四块" tabindex="-1">三、ANOVA 方差分量：把 60 个读数拆成四块 <a class="header-anchor" href="#三、anova-方差分量-把-60-个读数拆成四块" aria-label="Permalink to &quot;三、ANOVA 方差分量：把 60 个读数拆成四块&quot;">​</a></h2><p> 交叉研究模型为 <code>x_ijk = μ + P_i + O_j + (PO)_ij + e_ijk</code>：P 为零件效应、O 为操作者效应、PO 为交互、e 为同条件重复误差，假设各效应独立、均值为零、方差分别为 σ²<sub>P</sub>、σ²<sub>O</sub>、σ²<sub>PO</sub>、σ²<sub>e</sub>。两因素方差分析把总平方和分成四块，再用均方与期望均方反解方差分量。 </p><pre><code>【两因素交叉随机效应模型（每格 n 次重复）】
x_ijk = μ + P_i + O_j + (PO)_ij + e_ijk
SS_total = Σ(x_ijk − x̄)²
SS_part  = b·n·Σ_i (x̄_i.. − x̄)²              df = a − 1
SS_op    = a·n·Σ_j (x̄_.j. − x̄)²              df = b − 1
SS_int   = n·Σ_ij (x̄_ij. − x̄_i.. − x̄_.j. + x̄)²   df = (a−1)(b−1)
SS_rep   = SS_total − SS_part − SS_op − SS_int     df = ab(n−1)
MS = SS / df

期望均方与方差分量（n 为每格重复数，a 为零件数，b 为操作者数）：
E[MS_rep] = σ²_e
E[MS_int] = σ²_e + n·σ²_PO
E[MS_op]  = σ²_e + n·σ²_PO + a·n·σ²_O
E[MS_part]= σ²_e + n·σ²_PO + b·n·σ²_P

σ²_e   = MS_rep
σ²_PO  = max(0, (MS_int − MS_rep) / n)
σ²_O   = max(0, (MS_op − MS_int) / (a·n))
σ²_P   = max(0, (MS_part − MS_int) / (b·n))
EV = σ_e，AV = √(σ²_O + σ²_PO)，GRR = √(σ²_e + σ²_O + σ²_PO)
PV = σ_P，TV = √(GRR² + PV²)
%GRR(study) = 100·GRR / TV
%contribution = 100·σ²_component / TV²
%tolerance = 100·6·GRR / (USL − LSL)
NDC = 1.41·PV / GRR        （AIAG MSA 的常用定义，向下取整）</code></pre><p> 两处细节最容易算错。第一，当 <code>MS_int &lt; MS_rep</code> 时，交互方差会算出负数，按惯例截断为 0；若 F 检验显示交互不显著，也可把交互平方和并入重复性（pooled）后重估。第二，%GRR 有两个分母：用研究总变异 TV 得“%study variation”，用公差宽度得“%tolerance”；前者回答能否区分过程零件，后者回答够不够用于规格判定，可能相差一倍以上，必须同时写清。此外，AV 在不同手册中口径略有差异：本页按 AIAG 把操作者与交互合为再现性；若客户或体系另有定义，以其为准并注明。 </p><h2 id="四、怎么判-grr、-贡献、ndc-与公差" tabindex="-1">四、怎么判：%GRR、%贡献、NDC 与公差 <a class="header-anchor" href="#四、怎么判-grr、-贡献、ndc-与公差" aria-label="Permalink to &quot;四、怎么判：%GRR、%贡献、NDC 与公差&quot;">​</a></h2><p> 常用阈值来自 AIAG MSA 手册：%GRR（以研究总变异为分母）低于 10% 通常可接受，10%–30% 为有条件接受，高于 30% 不可接受；NDC 至少 5。它们不是法规：若 %tolerance 已超过 30%，即使 %study 只有 12% 也要谨慎；若过程很窄、公差很宽，%study 可能很大，但用保护带后仍能安全判定。GRR 偏大时先看分量：EV 大查夹具、线缆、继电器、自热与读数流程；AV 大查作业指导书、夹持位置、归零习惯与培训。把“变异来源”误判成“仪器精度不够”很常见。 </p><div class="table-wrap"><table class="data"><caption>表 3 · GR&amp;R 常用判定口径与行动建议（阈值为 AIAG MSA 常见经验值，非强制法规；须与客户、体系与风险等级核对）</caption><thead><tr><th>指标</th><th>有利</th><th>有条件</th><th>不可接受</th><th>优先行动</th></tr></thead><tbody><tr><td>%GRR（占研究总变异）</td><td>&lt; 10%</td><td>10%–30%</td><td>&gt; 30%</td><td>判断 EV 还是 AV 主导，再改夹具或作业方法</td></tr><tr><td>%GRR（占公差宽度）</td><td>&lt; 10%</td><td>10%–30%</td><td>&gt; 30%</td><td>结合保护带评估误收/误拒；收紧公差后重评</td></tr><tr><td>NDC</td><td>≥ 5</td><td>3–4</td><td>&lt; 3</td><td>增加零件间差异或降低 GRR</td></tr><tr><td>交互 F 检验</td><td>接近或低于 1</td><td>略高但影响小</td><td>显著且分量大</td><td>查手法、夹具与零件定位是否依赖操作者</td></tr></tbody></table></div><div class="callout note"><div class="callout-title">GRR 不是不确定度，也不是误差上限</div><p>GRR 估计测量系统的随机变异分量，不等同于测量不确定度：后者还要计入校准证书、参考标准、温度、长期漂移、方法偏差与采样代表性。GRR 的 EV 可作为不确定度预算的重复性分量，但不要重复相加；校准管偏倚与溯源，MSA 管变异与分辨，期间核查管随时间的变化。</p></div><h2 id="五、可运行-demo-60-个读数的-anova-gr-r-与属性-kappa" tabindex="-1">五、可运行 Demo：60 个读数的 ANOVA GR&amp;R 与属性 Kappa <a class="header-anchor" href="#五、可运行-demo-60-个读数的-anova-gr-r-与属性-kappa" aria-label="Permalink to &quot;五、可运行 Demo：60 个读数的 ANOVA GR&amp;R 与属性 Kappa&quot;">​</a></h2><p> 下面的脚本仅用 Python 标准库：先构造 10 件 × 3 人 × 2 次的读数（零件、操作者与交互/重复性噪声按设定生成），完成两因素 ANOVA、方差分量、%GRR、NDC、%tolerance 与交互不显著时的 pooled 结果；再用 20 个零件、3 名评价员的二元判定计算一致率与 Cohen&#39;s Kappa。数据是<b>构造算例</b>，种子固定以便复现；实际使用时替换为现场记录。需要 Python 3.10 或更高版本。 </p><pre><code># demo_msa.py — 交叉设计 ANOVA GR&amp;R + 属性一致性 Kappa（构造数据）
import math
import random
from statistics import mean

random.seed(20261226)
parts, ops, trials = 10, 3, 2
op_effect = [-0.022, 0.0, 0.024]
data = [[[0.0] * trials for _ in range(ops)] for _ in range(parts)]
for p in range(parts):
    pv = (p - 4.5) * 0.08
    for o in range(ops):
        for t in range(trials):
            data[p][o][t] = (10.0 + pv + op_effect[o]
                             + random.gauss(0, 0.012)   # 操作者×零件交互
                             + random.gauss(0, 0.020))  # 重复性

allv = [x for p in range(parts) for o in range(ops) for x in data[p][o]]
grand = mean(allv)
part_means = [mean([data[p][o][t] for o in range(ops) for t in range(trials)]) for p in range(parts)]
op_means = [mean([data[p][o][t] for p in range(parts) for t in range(trials)]) for o in range(ops)]
cell_means = [[mean(data[p][o]) for o in range(ops)] for p in range(parts)]
ss_total = sum((x - grand) ** 2 for x in allv)
ss_part = ops * trials * sum((m - grand) ** 2 for m in part_means)
ss_op = parts * trials * sum((m - grand) ** 2 for m in op_means)
ss_int = trials * sum((cell_means[p][o] - part_means[p] - op_means[o] + grand) ** 2
                      for p in range(parts) for o in range(ops))
ss_rep = ss_total - ss_part - ss_op - ss_int
df_part, df_op = parts - 1, ops - 1
df_int, df_rep = (parts - 1) * (ops - 1), parts * ops * (trials - 1)
ms_part, ms_op = ss_part / df_part, ss_op / df_op
ms_int, ms_rep = ss_int / df_int, ss_rep / df_rep

var_rep = ms_rep
var_int = max(0.0, (ms_int - ms_rep) / trials)
var_op = max(0.0, (ms_op - ms_int) / (parts * trials))
var_part = max(0.0, (ms_part - ms_int) / (ops * trials))
ev = math.sqrt(var_rep)
av = math.sqrt(var_op + var_int)
grr = math.sqrt(var_rep + var_op + var_int)
pv = math.sqrt(var_part)
tv = math.sqrt(pv * pv + grr * grr)
tol_width = 1.0  # 公差 ±0.5

print(&quot;ANOVA GR&amp;R: 10 parts x 3 operators x 2 trials = 60 readings&quot;)
print(f&quot;SS: part={ss_part:.6f}, op={ss_op:.6f}, int={ss_int:.6f}, repeat={ss_rep:.6f}&quot;)
print(f&quot;MS: part={ms_part:.6f}, op={ms_op:.6f}, int={ms_int:.6f}, repeat={ms_rep:.6f}&quot;)
print(f&quot;F: part/int={ms_part/ms_int:.2f}, op/int={ms_op/ms_int:.2f}, int/rep={ms_int/ms_rep:.2f}&quot;)
print(f&quot;components: EV={ev*1e3:.2f} mV, AV={av*1e3:.2f} mV, GRR={grr*1e3:.2f} mV, PV={pv*1e3:.2f} mV&quot;)
print(f&quot;%contribution: EV={100*var_rep/tv**2:.2f}%, AV={100*(var_op+var_int)/tv**2:.2f}%, &quot;
      f&quot;GRR={100*grr**2/tv**2:.2f}%, PV={100*var_part/tv**2:.2f}%&quot;)
print(f&quot;%study variation: GRR={100*grr/tv:.1f}%, ndc={1.41*pv/grr:.1f}&quot;)
print(f&quot;%tolerance (width {tol_width:.1f}): {100*6*grr/tol_width:.1f}%&quot;)

# 交互作用不显著（F&lt;1）时，把交互平方和并入重复性后再估一遍
ms_pool = (ss_rep + ss_int) / (df_rep + df_int)
var_rep_p = ms_pool
var_op_p = max(0.0, (ms_op - ms_pool) / (parts * trials))
grr_p = math.sqrt(var_rep_p + var_op_p)
print(f&quot;pooled (if int not significant): EV={math.sqrt(var_rep_p)*1e3:.2f} mV, &quot;
      f&quot;AV={math.sqrt(var_op_p)*1e3:.2f} mV, GRR={grr_p*1e3:.2f} mV, &quot;
      f&quot;%GRR={100*grr_p/tv:.1f}%, ndc={1.41*pv/grr_p:.1f}&quot;)

# 属性一致性：3 名评价员对 20 个零件各判 1 次（OK/NG），与参考值比较
ref = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0]
raters = {
    &quot;A&quot;: [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0],
    &quot;B&quot;: [1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
    &quot;C&quot;: [1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 1, 0],
}
def kappa(a, b):
    n = len(a)
    po = sum(1 for x, y in zip(a, b) if x == y) / n
    pa1, pb1 = sum(a) / n, sum(b) / n
    pe = pa1 * pb1 + (1 - pa1) * (1 - pb1)
    return po, (po - pe) / (1 - pe)

for name, r in raters.items():
    po, k = kappa(r, ref)
    print(f&quot;rater {name}: agreement={po*100:.0f}%, kappa={k:.3f}&quot;)</code></pre><p> 用本机 Python 3.12 实际运行，输出如下： </p><pre><code>ANOVA GR&amp;R: 10 parts x 3 operators x 2 trials = 60 readings
SS: part=3.067032, op=0.017052, int=0.008065, repeat=0.016459
MS: part=0.340781, op=0.008526, int=0.000448, repeat=0.000549
F: part/int=760.56, op/int=19.03, int/rep=0.82
components: EV=23.42 mV, AV=20.10 mV, GRR=30.86 mV, PV=238.16 mV
%contribution: EV=0.95%, AV=0.70%, GRR=1.65%, PV=98.35%
%study variation: GRR=12.9%, ndc=10.9
%tolerance (width 1.0): 18.5%
pooled (if int not significant): EV=22.60 mV, AV=20.02 mV, GRR=30.19 mV, %GRR=12.6%, ndc=11.1
rater A: agreement=100%, kappa=1.000
rater B: agreement=85%, kappa=0.700
rater C: agreement=75%, kappa=0.500</code></pre><p><strong>怎么读：</strong>零件均方远大于交互（F=760.56），PV=238.16 mV 占主导；操作者均方相对交互也显著（F=19.03），AV≈20 mV 与 EV≈23 mV 同量级。%GRR（study）=12.9%，落在 10%–30% 的有条件区；%tolerance=18.5%，同样需关注；NDC=10.9，分辨能力足够。交互 F=0.82、小于 1，截断为 0；并入重复性后 GRR 从 30.86 mV 降到 30.19 mV、NDC 从 10.9 升到 11.1，结论未反转。属性部分，A 与参考完全一致；B 为 85%、Kappa=0.700；C 为 75%、Kappa=0.500，需要培训并检查错判是否集中在边界件。 </p><h2 id="六、属性型测量系统-一致率、kappa-与边界样件" tabindex="-1">六、属性型测量系统：一致率、Kappa 与边界样件 <a class="header-anchor" href="#六、属性型测量系统-一致率、kappa-与边界样件" aria-label="Permalink to &quot;六、属性型测量系统：一致率、Kappa 与边界样件&quot;">​</a></h2><p> 通止规、目检、颜色判定、软件分类的输出是“OK/NG”或等级，不能用连续方差模型直接分析。一致率直观，但没有扣除“碰巧一致”：若整体 90% 都是 OK，两人随机乱判也有约 82% 的一致率。Cohen&#39;s Kappa 用 <code>κ = (P_o − P_e)/(1 − P_e)</code> 扣除随机一致，P_o 为观测一致率、P_e 为按两人边际比例算出的期望一致率。经验解读：低于 0.40 较差，0.40–0.60 一般，0.60–0.75 较好，高于 0.75 很好；阈值随领域而异，且受判定比例悬殊与样本量影响。 </p><p> 报告属性 MSA 时应同时给出列联表、一致率、Kappa 及置信区间、误拒率与误收率，并把边界件单列。若同一评价员重复两次，可分别算自身、与参考值、评价员之间的一致率：自身高但彼此不一致，说明标准或培训不统一；自身就差，说明判定规则本身模糊。对自动判定算法，应把它当作评价员之一，与人工、参考值一起评估，并检查阈值附近的误判。 </p><h2 id="七、失效反例-grr-数字好看-线却判错了" tabindex="-1">七、失效反例：GRR 数字好看，线却判错了 <a class="header-anchor" href="#七、失效反例-grr-数字好看-线却判错了" aria-label="Permalink to &quot;七、失效反例：GRR 数字好看，线却判错了&quot;">​</a></h2><p><strong>反例 A：零件取得太窄，合格系统被误判。</strong> 从同一批板里挑 10 块，输出都在 12.000–12.004 V，PV 仅约 1.2 mV；EV 约 0.8 mV、AV 约 0.3 mV，算得 %GRR 约 68%，于是准备换表。但规格是 ±50 mV，%tolerance 仅约 5.5%，系统完全够用。根因是把过程变异与公差混成一个分母：分不开这么细的过程差异，不代表不能做规格判定。补取跨边界的样件，用 %tolerance 与保护带重评即可。 </p><p><strong>反例 B：顺序固定、未盲测，AV 被藏起来。</strong> 操作者按零件 1 到 10 顺序连续测，某人恰在恒温稳定后测、另一人刚开机就测，且都知道哪些是“好件”，AV 被低估；换班后偏差随预热与手法显现。根因是顺序未随机化、未盲测、未控制预热与环境。验证时查研究前后标准件、时间戳与随机表；对策是预热达标、随机顺序独立测量、记录环境与设备状态。 </p><p><strong>反例 C：属性研究只挑明显件，Kappa 虚高。</strong> 用 20 个明显好件与明显坏件做一致性研究，三人一致率 100%、Kappa=1.000；产线上“边界轻微划伤”却全靠个人经验。根因是样本未覆盖边界与典型分歧件，参考判定也未标准化。验证时按缺陷等级分层抽样并加入边界样件；对策是建立限度样板与边界件复核流程。把“校准合格”当 MSA 通过同样常见：证书只覆盖仪器在标准条件下的示值误差，不含夹具、线缆、继电器、操作者与等待时间。 </p><h2 id="八、实施清单与来源边界" tabindex="-1">八、实施清单与来源边界 <a class="header-anchor" href="#八、实施清单与来源边界" aria-label="Permalink to &quot;八、实施清单与来源边界&quot;">​</a></h2><ol class="steps"><li><b>定目标与口径：</b>先写清验证新工位还是改进夹具，以及用过程变异还是公差算 %GRR，研究前定好。</li><li><b>选零件：</b>至少 10 件，覆盖实际过程范围或规格边界；记录选取依据，别只取同批相邻件。</li><li><b>选人与班次：</b>覆盖实际使用者与班次，至少 3 人；换人手法不同时先完善作业指导书。</li><li><b>随机化与盲测：</b>生成测量顺序表，操作者不知道历史与别人结果；每件每次重新夹持归零，并保留零件号、次数、顺序、读数、环境等原始记录。</li><li><b>控条件：</b>确认校准有效、预热完成、夹具清洁；研究前后测标准件并记录环境。</li><li><b>算方差分量：</b>输出 SS、df、MS、F、EV、AV、交互与 PV；检查负方差截断和交互显著性，说明是否 pooled。</li><li><b>多口径报告：</b>同时给 %GRR（study）、%tolerance、%contribution、NDC；结合公差、过程能力与客户要求判断。</li><li><b>定位并改进：</b>EV 主导查夹具/线缆/流程，AV 主导查培训/基准/工装；改后重做研究。</li><li><b>用于判定：</b>把 GRR 作为不确定度预算的重复性分量，设置保护带或复测规则；夹具、软件或量程变更后重评。</li></ol><p> MSA 不是“做一次就结束”的验收。夹具磨损、线缆更换、软件升级、人员轮换与环境变化，都会让可接受的 GRR 变差，应与期间核查、控制图连起来，并纳入年度质量回顾。GRR 接近公差三分之一时，合格判定应附保护带或复测；NDC 小于 5 时不要用它做精细分级。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 标注：A（标准/规范原文、原厂数据手册）、B（应用指南/技术报告）、C（教材/论文）、D（工程经验）。截至 2026-12，MSA 手册版本、阈值与行业要求可能更新；实际研究应以客户与体系指定版本、产品公差、过程能力与风险等级为准。本页 Demo 数据、%GRR 与 Kappa 均为构造算例，不代表任何具体量具、工位或产品的实测结论。 </p><ul><li><strong>（A 级）AIAG</strong>，<em>Measurement Systems Analysis (MSA) Reference Manual</em>，第 4 版（2010）：GR&amp;R 研究设计、EV/AV、%GRR、%tolerance、NDC 与属性一致性分析的基础方法；第 5 版及 AIAG–VDA 联合版本请按现行发布核对。</li><li><strong>（A 级）ISO 5725-2:2019</strong>，<em>Accuracy (trueness and precision) of measurement methods and results — Part 2</em>：重复性与再现性方差分析的基本模型与实验设计。</li><li><strong>（A 级）ASTM E2782</strong>，<em>Standard Guide for Measurement Systems Analysis (MSA)</em>：测量系统变异、分辨力、偏倚与 GR&amp;R 的指南性框架；具体版本以 ASTM 现行发布为准。</li><li><strong>（A 级）JCGM 100:2008</strong>，<em>Evaluation of measurement data — Guide to the expression of uncertainty in measurement (GUM)</em>：重复性、分辨力与不确定度合成的定义，用于界定 GRR 与不确定度预算的边界。</li><li><strong>（B 级）VDA 5</strong>，<em>Capability of Measurement Processes</em>（现行版）与 <strong>NIST/SEMATECH</strong> <em>e-Handbook of Statistical Methods</em>：测量过程能力、方差分析、属性一致性与 Kappa 的实践参考。</li><li><strong>（C 级）D. C. Montgomery</strong>，<em>Design and Analysis of Experiments</em>：交叉/嵌套设计、随机效应模型与期望均方推导；<strong>J. R. Landis &amp; G. G. Koch</strong>（1977），<em>The Measurement of Observer Agreement for Categorical Data</em>, Biometrics 33(1)：Kappa 经验阈值。</li><li><strong>（D 级）工程经验</strong>：10×3×2 研究安排、边界样件选取、换班/预热/夹持控制、EV 与 AV 排查顺序及文中构造案例，来自常见实验室与产线实践，需结合本单位工艺、人员与质量体系调整。</li></ul>`,38)])])}const c=a(o,[["render",p]]);export{R as __pageData,c as default};
