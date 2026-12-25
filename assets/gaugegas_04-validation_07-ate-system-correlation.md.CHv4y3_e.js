import{_ as d,o as a,c as e,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"ATE 与系统级电量计相关性：从读数偏差到校准闭环","description":"针对 ATE 全过而系统端仍偏 2% 的常见矛盾，拆解两套测量口径的偏置、比例与工况误差，比较均值差、OLS 与 Deming 回归的适用边界，并给出可运行的 Python 配对数据 Demo、盲验结果、放行判据与校准闭环清单。","frontmatter":{"title":"ATE 与系统级电量计相关性：从读数偏差到校准闭环","description":"针对 ATE 全过而系统端仍偏 2% 的常见矛盾，拆解两套测量口径的偏置、比例与工况误差，比较均值差、OLS 与 Deming 回归的适用边界，并给出可运行的 Python 配对数据 Demo、盲验结果、放行判据与校准闭环清单。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/04-validation/07-ate-system-correlation.md","filePath":"gaugegas/04-validation/07-ate-system-correlation.md","lastUpdated":1798114082000}'),o={name:"gaugegas/04-validation/07-ate-system-correlation.md"};function r(s,t,i,l,u,m){return a(),e("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">GaugeGas · 04 验证与确认 · ATE 与系统相关性</div><h1>ATE 与系统级电量计相关性：从读数偏差到校准闭环</h1><p class="doc-lead"> 一颗在 ATE 上读数“全过”的电量计芯片，装进电池包或整机后，系统端 SOC 误差仍可能整体偏出 1% 到 2%。这不一定是算法不够聪明，更常见的原因是两把尺的口径不同：ATE 测的是芯片引脚/内部基准附近的量，系统测的是经过电池、保护板、电流路径、温度与算法状态之后的端到端量。两者的偏差里既有固定偏置，也有随样机真实误差放大的比例项和随工况变化的项。只报一个“均值差”或“R² 很高”，会把比例误差留在两端。本页把相关性拆成误差来源、回归口径、盲验与校准闭环，并给出可运行 Demo。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-VAL-07</span><span class="chip">维度：验证与确认 · 测量系统相关性与校准</span><span class="chip">对象：ATE 读数 / 系统板读数 / 量产放行判据</span><span class="chip">主题：配对分析、OLS、Deming、盲验与 guardband</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 在<a href="/gaugegas/03-test/04-program-hardware.html">测试程序、硬件与相关性</a>里，我们已经看过机台与机台、site 与 site 之间“让两台机说同一句话”的做法；本篇把问题推进到<strong>ATE 与系统级台架之间</strong>。系统级读数可以来自电池模拟器加电池包/整机负载的台架，也可以来自客户主板上的电量计读数；它比 ATE 多了电池模型、保护板、连接器、PCB 寄生、温度梯度与算法状态。ATE 与系统读数“相关”只说明它们随同一批样机的真实差异一起变化，并不自动说明系统读数“准确”，更不说明两端在量程边界上一致。 </p><p> 本页面向验证工程师、测试工程师、算法/系统工程师与放行评审人。Demo 用 32 台样机做校准、8 台做盲验，全部数据由固定随机种子生成，构造了已知的真实误差结构与系统比例偏差，用来演示“为什么只减均值差会让结果更差”“怎样用线性校准把比例项消掉”“盲验看什么”。所有数值是构造算例，不代表任何具体芯片、电池包或客户系统的实测性能。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 相关性报告至少要有四组数字：配对差的均值与标准差（或 Bland–Altman 一致性界限）、回归斜率与截距、独立盲验集上的残差 RMS 与最大偏差、以及样本覆盖的工况范围。高 R² 只说明线性相关强，不说明斜率接近 1、也不说明两端没有系统偏差；只减均值差只能消掉固定偏置，消不掉比例项；线性校准能消掉一阶比例偏差，但会把 ATE 自身的偏置一并继承，除非 ATE 已溯源到更高等级参考。 </p></div><h2 id="同一颗芯片-两把尺-ate-与系统读数的差异来源" tabindex="-1">同一颗芯片，两把尺：ATE 与系统读数的差异来源 <a class="header-anchor" href="#同一颗芯片-两把尺-ate-与系统读数的差异来源" aria-label="Permalink to &quot;同一颗芯片，两把尺：ATE 与系统读数的差异来源&quot;">​</a></h2><p> 先把“读数”定义清楚。Demo 讨论的量是 SOC 误差估计值或类似的误差输出 <code>e</code>（单位 % SOC），每台样机有一个相对参考的真值 <code>θ</code>。ATE 在受控温度与规定工况下读一个值 <code>A</code>；系统板/电池包台架在更接近真实应用的条件下读一个值 <code>S</code>。如果系统与 ATE 完全一致，应有 <code>S = A</code>。现实中，偏差可能来自五类来源。 </p><p> 第一类是<strong>固定偏置</strong>：ATE 的电压/电流基准误差、DMM 失调、接触热电势，系统侧的电池模拟器/电子负载精度、保护板分流电阻公差与温度。它们不随样机真实差异变化，表现为配对差里一个近似常数，以及回归截距不为零。第二类是<strong>比例项</strong>：系统侧电流采样增益、分流电阻公差、分压比或算法中的容量/倍率系数，使系统读数相对 ATE 按 <code>k·θ</code> 放大或缩小；在配对差里表现为“随真实误差增大而变大”，在回归里表现为斜率不等于 1。第三类是<strong>工况项</strong>：温度梯度、负载电流大小、静置是否充分、SOC 工作点不同，导致系统读数在一个工况下偏、另一个工况下不偏。第四类是<strong>算法状态</strong>：ATE 测试时电量计可能刚上电或处在特定状态，系统台架经历充放与静置后，OCV 锚点、Qmax 学习、Ra 表更新都不同，读数差异不完全由硬件决定。第五类是<strong>参考端差异</strong>：ATE 以机台的标准源/DMM 为参考，系统以电池模拟器/参考表为参考，两个“真值”本身可能不一致。 </p><div class="table-wrap"><table class="data"><caption>表 1 · ATE 与系统级读数偏差的来源结构（来源等级 C/D；实际主导项需用自己的配对数据判定）</caption><thead><tr><th>来源</th><th>典型表现</th><th>随样机 θ 变化？</th><th>随工况变化？</th><th>优先排查方法</th></tr></thead><tbody><tr><td>参考/仪表固定偏置</td><td>配对差几乎为常数；截距明显</td><td>否</td><td>弱（温漂除外）</td><td>交换参考、交叉测量、标准源对拍</td></tr><tr><td>系统侧比例增益（分流、分压、算法系数）</td><td>差随 θ 增大；回归斜率 ≠ 1</td><td>是</td><td>可能随电流/温度改变</td><td>分层回归、多点标定、检查增益与分流公差</td></tr><tr><td>温度梯度与温漂</td><td>同一台机在高低温两端偏差方向不同</td><td>部分</td><td>强</td><td>温度矩阵、成对同温测量、温度系数修正</td></tr><tr><td>负载电流与路径压降</td><td>大电流时系统读数偏；小电流时接近</td><td>部分</td><td>强（随电流）</td><td>多电流点分层、开尔文取样、内阻补偿复核</td></tr><tr><td>静置/算法状态</td><td>ATE 与系统结果在锚点前后不一致</td><td>可能</td><td>强（随状态机）</td><td>统一静置与状态定义；记录 OCV/Qmax/Ra 状态</td></tr><tr><td>电池/电芯差异</td><td>系统端分散度明显大于 ATE</td><td>是</td><td>随 SOC/温度</td><td>同一电芯交叉装夹；测电池 OCV/内阻；分层</td></tr><tr><td>参考端不一致</td><td>两端各自“准”，但彼此不一致</td><td>可能</td><td>随参考条件</td><td>用更高等级参考做三方对拍；核查溯源链</td></tr></tbody></table></div><p> 表 1 的用法是“先分层、再回归”。如果数据里混着不同温度、不同电流或不同静置状态，把全体样本丢进一个回归，得到的斜率与截距只是各工况的混合平均，可能在每个工况内都不成立。Demo 为了把统计口径讲清，先固定一个工况（例如 25 ℃、同一 SOC 工作点、相同静置与负载条件），只保留“固定偏置 + 比例项 + 随机误差”三类来源；实际项目必须再按温度、电流与 SOC 分层重复这套分析。 </p><h2 id="统计口径-均值差、r2、回归斜率与-deming" tabindex="-1">统计口径：均值差、R²、回归斜率与 Deming <a class="header-anchor" href="#统计口径-均值差、r2、回归斜率与-deming" aria-label="Permalink to &quot;统计口径：均值差、R²、回归斜率与 Deming&quot;">​</a></h2><p> 设第 <code>i</code> 台样机的真实误差为 <code>θ<sub>i</sub></code>，ATE 读数 <code>A<sub>i</sub></code>，系统读数 <code>S<sub>i</sub></code>。一个便于理解的数据生成模型是：<code>A<sub>i</sub> = θ<sub>i</sub> + α + ε<sub>A,i</sub></code>，<code>S<sub>i</sub> = k·θ<sub>i</sub> + β + ε<sub>S,i</sub></code>。Demo 取 <code>θ ~ N(0, 1.20%)</code>、ATE 固定偏置 <code>α = +0.10%</code>、噪声 σ<sub>A</sub> = 0.10%；系统比例 <code>k = 1.25</code>、固定偏置 <code>β = +0.30%</code>、噪声 σ<sub>S</sub> = 0.18%。这些是构造参数，用来制造“均值差看似不大、比例项很大”的典型局面。 </p><p> 把 <code>S</code> 对 <code>A</code> 做普通最小二乘（OLS）回归时，得到的是 <code>S = a + b·A</code>。可以推导出：<code>b = k · Var(θ) / (Var(θ) + Var(ε<sub>A</sub>))</code>，也就是 <code>x</code> 方向的测量噪声会把斜率向 0 衰减（regression dilution）；<code>a = β + k·α − b·α</code>。因此 OLS 斜率小于真实比例 1.25，而截距也不是简单的 β。用正确设定误差方差比 <code>λ = σ<sub>S</sub>² / σ<sub>A</sub>²</code> 的 Deming 回归，可以修正这种衰减；Demo 中 λ = (0.18/0.10)² = 3.24，Deming 斜率 1.232 比 OLS 的 1.222 更接近 1.25，但仍受抽样波动影响。关键在“正确设定 λ”：如果 λ 拍脑袋取 1，而实际系统噪声远大于 ATE，Deming 斜率可能反而更偏。λ 必须由重复测量或已知的重复性数据估计。 </p><pre><code>记：A_i = θ_i + α + ε_A,i；S_i = k·θ_i + β + ε_S,i；配对差 d_i = S_i − A_i
  样本均值差  mean(d) ≈ β − α + (k − 1)·mean(θ)
  样本方差    Var(d)  ≈ (k − 1)²·Var(θ) + σ_S² + σ_A²
  → 即使 mean(d) 接近 0，只要 k ≠ 1，d 仍随 θ 变化，两端必然出现偏差
OLS：S = a + b·A，b = Cov(A,S)/Var(A) = k·Var(θ)/(Var(θ)+σ_A²)  （向 0 衰减）
     a = β + k·α − b·α
Deming（误差方差比 λ = σ_S²/σ_A²）：
     b_D = [ (S_yy − λ·S_xx) + sqrt((S_yy − λ·S_xx)² + 4λ·S_xy²) ] / (2·S_xy)
线性校准（把系统读数映射回 ATE 口径）：T_hat = (S − a)/b
  → 残差 T_hat − A 的方差主要剩 σ_A² 与系统噪声中未被比例项解释的部分</code></pre><p> 注意均值差公式里的最后一项 <code>(k−1)·mean(θ)</code>。如果样机的 <code>θ</code> 均值不为零，均值差会把比例误差的一部分吸进去，看起来更大或更小；而只减掉样本均值差后，剩下的 <code>(k−1)(θ−mean(θ))</code> 仍随样机变化。这就是“只减均值差”在盲验集上可能变差的原因：它减掉了一个正数，却把负 θ 的样机整体往下推，比例误差原封不动。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 相关性分析常用口径：各自回答什么问题、什么时候会误导（来源等级 C；统计公式以回归/测量一致性教材为准）</caption><thead><tr><th>口径</th><th>回答的问题</th><th>不回答 / 会误导的地方</th><th>建议使用场景</th></tr></thead><tbody><tr><td>配对差均值 ± 标准差</td><td>平均偏差多大、分散度多大</td><td>不区分固定偏置与比例项；均值接近 0 可能两者抵消</td><td>快速筛查；与差值-均值图（Bland–Altman）一起看</td></tr><tr><td>Pearson R²</td><td>线性相关强度</td><td>斜率 1.25、截距 0.3 也能有高 R²；对异常值敏感</td><td>仅作“是否有共同趋势”的初筛</td></tr><tr><td>OLS 回归</td><td>给定 A 时 S 的期望线性映射</td><td>x 噪声使斜率衰减；异常值影响大；不代表因果</td><td>校准建模（需盲验）与残差诊断</td></tr><tr><td>Deming / 正交回归</td><td>两变量都含误差时的一致斜率</td><td>依赖 λ 假设；小样本不稳定；异常值敏感</td><td>已知重复性、需要估计真实比例时</td></tr><tr><td>Bland–Altman 一致性界限</td><td>两台“尺”在个体上可能差多少</td><td>不直接给校准系数；差异随均值变化时需变换/分层</td><td>回答“能否互换/判据怎么设”</td></tr><tr><td>分层回归（按温度/电流/SOC）</td><td>各工况下的斜率、截距与残差</td><td>样本量被拆薄，需更多样机；分层变量要选对</td><td>系统级相关性必做，检查工况交互</td></tr></tbody></table></div><h2 id="可运行-demo-32-台校准-8-台盲验" tabindex="-1">可运行 Demo：32 台校准，8 台盲验 <a class="header-anchor" href="#可运行-demo-32-台校准-8-台盲验" aria-label="Permalink to &quot;可运行 Demo：32 台校准，8 台盲验&quot;">​</a></h2><p> 下面的 Python 只依赖标准库。它生成 32 台校准样机与 8 台独立盲验样机，计算均值差、OLS 与 Deming（λ 由重复性参数给定），比较三种口径——不校正、只减均值差、线性回归校准——在校准集与盲验集上的残差，并以 0.40% SOC 作为构造验收线统计超限台数。脚本用固定随机种子，输出可复现；你可以修改 <code>N_CAL</code>、<code>N_VAL</code>、生成参数或 <code>SPEC_LIMIT</code> 做敏感度分析。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;ATE 与系统级电量计读数相关性 Demo（构造数据，非实测）：
同一批样机在 ATE 上读 SOC 误差（相对参考），在系统板/电池包上再读一次；
比较“只看均值差”“线性回归校准”“Deming 回归”的差别，并用未参与拟合的样机验证。&quot;&quot;&quot;
import math
import random

rng = random.Random(20261224)
N_CAL, N_VAL = 32, 8
SPEC_LIMIT = 0.40          # 构造验收线：|系统−ATE| 或校正后残差 ≤ 0.40% SOC


def gen(n):
    rows = []
    for _ in range(n):
        theta = rng.gauss(0.0, 1.20)                 # 样机真实 SOC 误差（%）
        ate = theta + 0.10 + rng.gauss(0.0, 0.10)    # ATE：+0.10% 固定偏置、σ=0.10%
        sysv = 1.25 * theta + 0.30 + rng.gauss(0.0, 0.18)  # 系统：比例 1.25、偏置 +0.30%、σ=0.18%
        rows.append((theta, ate, sysv))
    return rows


cal, val = gen(N_CAL), gen(N_VAL)


def mean(xs):
    return sum(xs) / len(xs)


def ols(x, y):
    mx, my = mean(x), mean(y)
    sxx = sum((a - mx) ** 2 for a in x)
    syy = sum((b - my) ** 2 for b in y)
    sxy = sum((a - mx) * (b - my) for a, b in zip(x, y))
    b = sxy / sxx
    a = my - b * mx
    return a, b, sxy * sxy / (sxx * syy)


def deming(x, y, lam):
    &quot;&quot;&quot;λ = y 的误差方差 / x 的误差方差（由重复性测量预先估计）。&quot;&quot;&quot;
    mx, my = mean(x), mean(y)
    sxx = sum((a - mx) ** 2 for a in x) / len(x)
    syy = sum((b - my) ** 2 for b in y) / len(y)
    sxy = sum((a - mx) * (b - my) for a, b in zip(x, y)) / len(x)
    b = (syy - lam * sxx + math.sqrt((syy - lam * sxx) ** 2 + 4 * lam * sxy * sxy)) / (2 * sxy)
    return my - b * mx, b


def rms(xs):
    return math.sqrt(sum(v * v for v in xs) / len(xs))


A = [r[1] for r in cal]
S = [r[2] for r in cal]
a_ols, b_ols, r2 = ols(A, S)
d = [s - a for s, a in zip(S, A)]
mean_diff = mean(d)
lam = (0.18 / 0.10) ** 2            # 用重复性测量得到的误差方差比（此处直接取生成参数）
a_dem, b_dem = deming(A, S, lam)

print(&quot;== 表 1 · 配对相关性与回归（校准集 n=32；构造数据） ==&quot;)
print(f&quot;ATE 均值 {mean(A):+.3f}%，系统均值 {mean(S):+.3f}%，均值差 {mean_diff:+.3f}%&quot;)
print(f&quot;差值的标准差 {math.sqrt(sum((v-mean_diff)**2 for v in d)/(len(d)-1)):.3f}%；&quot;
      f&quot;差值范围 {min(d):+.2f}% ~ {max(d):+.2f}%&quot;)
print(f&quot;OLS：S = a + b·A → a={a_ols:+.3f}%，b={b_ols:.3f}，R²={r2:.4f}&quot;)
print(f&quot;Deming（λ={lam:.2f}）：b={b_dem:.3f}，a={a_dem:+.3f}   ← 修正 x 方向噪声造成的斜率衰减&quot;)


def apply_corr(rows, mode):
    out = []
    for _theta, ate, sysv in rows:
        if mode == &quot;raw&quot;:
            est = sysv
        elif mode == &quot;mean&quot;:
            est = sysv - mean_diff
        else:                       # 线性校准：把系统读数映射回 ATE 口径
            est = (sysv - a_ols) / b_ols
        out.append(est - ate)
    return out


print(&quot;\\n== 表 2 · 三种口径下的残差（系统口径 − ATE 口径，单位 % SOC；验收线 ±0.40%） ==&quot;)
print(f&quot;{&#39;口径&#39;:&lt;22}{&#39;校准集 RMS&#39;:&gt;12}{&#39;校准集最大&#39;:&gt;12}{&#39;验证集 RMS&#39;:&gt;12}{&#39;验证集最大&#39;:&gt;12}{&#39;验证集超限数&#39;:&gt;14}&quot;)
for mode, name in [(&quot;raw&quot;, &quot;不校正（看均值差）&quot;), (&quot;mean&quot;, &quot;只减均值差&quot;), (&quot;linear&quot;, &quot;线性回归校准&quot;)]:
    ec = apply_corr(cal, mode)
    ev = apply_corr(val, mode)
    print(f&quot;{name:&lt;22}{rms(ec):&gt;12.3f}{max(abs(v) for v in ec):&gt;12.3f}&quot;
          f&quot;{rms(ev):&gt;12.3f}{max(abs(v) for v in ev):&gt;12.3f}{sum(1 for v in ev if abs(v) &gt; SPEC_LIMIT):&gt;14}&quot;)

# 用验证集检验“只减均值差”在两端留下的系统偏差
print(&quot;\\n== 表 3 · 验证集逐台残差（系统 − ATE，% SOC） ==&quot;)
print(f&quot;{&#39;样机&#39;:&gt;4}{&#39;ATE 读数&#39;:&gt;10}{&#39;系统读数&#39;:&gt;10}{&#39;原始差&#39;:&gt;9}{&#39;只减均值&#39;:&gt;10}{&#39;线性校准后&#39;:&gt;11}&quot;)
for i, (theta, ate, sysv) in enumerate(val, 1):
    raw = sysv - ate
    mean_only = sysv - mean_diff - ate
    lin = (sysv - a_ols) / b_ols - ate
    print(f&quot;{i:&gt;4}{ate:&gt;10.2f}{sysv:&gt;10.2f}{raw:&gt;+9.2f}{mean_only:&gt;+10.2f}{lin:&gt;+11.2f}&quot;)</code></pre><p> 保存为 <code>correlation_demo.py</code> 后执行 <code>python correlation_demo.py</code>。本机输出如下： </p><pre><code>== 表 1 · 配对相关性与回归（校准集 n=32；构造数据） ==
ATE 均值 +0.174%，系统均值 +0.455%，均值差 +0.282%
差值的标准差 0.403%；差值范围 -0.62% ~ +1.07%
OLS：S = a + b·A → a=+0.243%，b=1.222，R²=0.9743
Deming（λ=3.24）：b=1.232，a=+0.241   ← 修正 x 方向噪声造成的斜率衰减

== 表 2 · 三种口径下的残差（系统口径 − ATE 口径，单位 % SOC；验收线 ±0.40%） ==
口径                         校准集 RMS       校准集最大     验证集 RMS       验证集最大        验证集超限数
不校正（看均值差）                    0.487       1.066       0.253       0.414             1
只减均值差                        0.397       0.901       0.372       0.600             3
线性回归校准                       0.217       0.608       0.198       0.349             0

== 表 3 · 验证集逐台残差（系统 − ATE，% SOC） ==
  样机    ATE 读数      系统读数      原始差      只减均值      线性校准后
   1     -0.36     -0.15    +0.21     -0.07      +0.04
   2     -1.41     -1.36    +0.04     -0.24      +0.09
   3     -0.26     -0.46    -0.20     -0.48      -0.32
   4     -1.10     -1.15    -0.05     -0.33      -0.04
   5     -0.61     -0.93    -0.32     -0.60      -0.35
   6      0.75      1.01    +0.26     -0.02      -0.12
   7     -1.05     -1.33    -0.28     -0.56      -0.24
   8      0.34      0.75    +0.41     +0.13      +0.08</code></pre><p><strong>表 1 先看数据本身。</strong>32 台校准样机的 ATE 均值 +0.174%，系统均值 +0.455%，均值差 +0.282%，差值标准差 0.403%，差值范围 −0.62% 到 +1.07%。如果只报“平均偏差 0.28%，可以接受”，故事到此结束。但 OLS 给出斜率 1.222、截距 +0.243%，决定系数 R² = 0.9743：相关性确实很强，比例项却明显不为 1。Deming 在 λ = 3.24 下斜率 1.232，略高一些，更接近构造真值 1.25，但仍受 32 台样本的抽样波动影响；它并没有“自动变准”，只是换了一种误差假设。 </p><p><strong>表 2 是核心。</strong>不校正时，校准集残差 RMS 0.487%、最大 1.066%；盲验集 RMS 0.253%、最大 0.414%，在 0.40% 验收线下有 1 台超限。只减均值差后，校准集 RMS 0.397% 略降，但盲验集 RMS 反而从 0.253% 升到 0.372%、最大 0.600%、超限台数从 1 台增加到 3 台。原因正是前面公式说的：均值差里混有比例项，减掉一个正数后，真实误差为负的样机被整体推得更负，而比例项没有消掉。线性回归校准后，校准集 RMS 0.217%、最大 0.608%；盲验集 RMS 0.198%、最大 0.349%，8 台全部落在 0.40% 以内。 </p><p><strong>表 3 逐台看盲验。</strong>例如 3 号样机 ATE 读数 −0.26%、系统读数 −0.46%，原始差 −0.20%，只减均值差后变成 −0.48%，线性校准后 −0.32%；5 号样机原始差 −0.32%，只减均值差后 −0.60%，线性校准后 −0.35%。线性校准之所以把这两台拉回来，是因为它知道系统读数在负端被比例项压缩、在正端被放大，而不是把所有样机一起平移。注意 3 号与 5 号在线性校准后仍偏负约 0.32%~0.35%，这是系统侧 0.18% 随机噪声与 ATE 0.10% 噪声叠加的结果，8 台样本也不足以给出很窄的置信区间。 </p><p><strong>一个不能忽略的边界：</strong>Demo 的线性校准把系统映射到“ATE 等价口径”，而 ATE 自身还有 +0.10% 的固定偏置。也就是说，校准后的读数与构造真值 <code>θ</code> 相比仍继承 ATE 的偏置；如果 ATE 没有溯源到更高等级参考，这个偏置会原样进入系统。相关性好、盲验残差小，证明的是“系统与 ATE 一致”，不是“两者都准”。要回答后者，需要引入独立参考（标准源、参考电池模拟器、经校准的台架）做三方对拍，这在表 1 的“参考端不一致”一行里已经列出。 </p><h2 id="从相关性到校准闭环" tabindex="-1">从相关性到校准闭环 <a class="header-anchor" href="#从相关性到校准闭环" aria-label="Permalink to &quot;从相关性到校准闭环&quot;">​</a></h2><p> 相关性分析不是写完报告就结束，它要落到可执行的校准与放行动作上。先回答“谁是参考”：如果系统级读数是最终对客户承诺的口径，ATE 应当向系统口径收敛，或者双方共同向更高等级参考溯源；如果 ATE 是量产筛选口径，那么系统端的偏差应作为系统校准系数，而不是反过来放宽 ATE 限值。无论哪种，闭环都要经过“定义工况—采集配对数据—估计误差结构—选择修正方式—独立盲验—写入配置—变更后再验证”这几步。 </p><div class="table-wrap"><table class="data"><caption>表 3 · ATE—系统相关性校准闭环（示例流程；角色名按团队调整）</caption><thead><tr><th>步骤</th><th>输入</th><th>动作与输出</th><th>判据 / 陷阱</th></tr></thead><tbody><tr><td>1. 定义口径与工况</td><td>产品规格、客户使用工况、ATE 测试条件</td><td>统一 SOC 定义、静置时间、温度点、电流点与算法状态；输出测试矩阵</td><td>两端测的不是同一状态；静置不足导致 OCV 锚点不同</td></tr><tr><td>2. 估计重复性</td><td>同一样机重复测 3~5 轮</td><td>得到 ATE 与系统的误差方差，估计 λ 与测量不确定度</td><td>λ 不能拍脑袋；单轮数据无法区分系统噪声与样机差异</td></tr><tr><td>3. 采集配对样机</td><td>覆盖分布两端的 30 台以上样机</td><td>同一批样机在两套系统各测一轮并记录原始数据</td><td>样机集中在均值附近会低估斜率不确定性；记录顺序与温漂</td></tr><tr><td>4. 估计误差结构</td><td>配对数据、分层变量</td><td>均值差、差值 SD、OLS / Deming、分层残差图；输出斜率/截距与置信区间</td><td>混层回归；异常值不解释就删除；只看 R²</td></tr><tr><td>5. 选择修正方式</td><td>斜率、截距、物理可解释性</td><td>固定偏置修正、线性校准、分段/分温校准，或改硬件；输出修正系数与适用范围</td><td>比例误差过大时优先查硬件；外推超出样机覆盖范围很危险</td></tr><tr><td>6. 独立盲验</td><td>未参与拟合的 8~10 台新样机</td><td>在验收工况下评估残差 RMS、最大偏差、超限数与一致性界限</td><td>盲验集被并回训练集；样本太少却宣称覆盖全温区</td></tr><tr><td>7. 写入与变更控制</td><td>校准系数、配置版本、适用工况</td><td>写入系统侧配置/固件或更新 ATE 限值；记录版本、日期、批准人与回滚方案</td><td>无版本记录；硬编码系数散落在多处；换硬件后未复验</td></tr></tbody></table></div><p> 修正方式的选择要与物理原因匹配。系统侧电流采样增益偏高 25%，如果根源是分流电阻选型或开尔文取样不当，正确动作是改硬件或重新校准增益，而不是用软件系数把 25% 的比例项盖住——因为比例项可能随温度、电流与批次漂移，软件系数会老化。若比例项来自设计上可接受的参数分布（例如系统板上 1% 精度电阻带来的增益分散），那么逐台写入线性校准系数是合理路线，但必须记录适用温度/电流范围，并在温度变化时验证系数是否仍成立。Demo 只有一个工况，现实里需要按温度与电流分层，看斜率与截距是否随工况变化。 </p><h2 id="放行判据与-guardband-把统计量翻译成门槛" tabindex="-1">放行判据与 guardband：把统计量翻译成门槛 <a class="header-anchor" href="#放行判据与-guardband-把统计量翻译成门槛" aria-label="Permalink to &quot;放行判据与 guardband：把统计量翻译成门槛&quot;">​</a></h2><p> 相关性报告的结论要能被放行评审使用，必须提前约定门槛。下面给出一组构造判据：斜率的 95% 置信区间包含 1 且点估计在 0.97~1.03 内；截距绝对值不超过 0.25% SOC；校准集与盲验集的残差 RMS 分别不超过 0.25% 与 0.30%，最大偏差不超过 0.50%；盲验超限台数为 0；R² 仅作初筛且不低于 0.95。门槛必须结合产品规格与测量不确定度来定，不能反过来“看数据定门槛”。如果产品规格是 SOC 误差 ≤ 1%，测量系统的 guardband 应占规格的一部分，不能把全部预算都留给被测件。 </p><pre><code>校准记录示例（JSON 风格；实际字段按公司质量体系调整）：
{
  &quot;cal_id&quot;: &quot;GG-SYS-CAL-2026-12&quot;,
  &quot;scope&quot;: &quot;1S NMC 4.0~4.2 V, 25 C, 0.5C/1C, SOC 30~80%, 静置 &gt;= 30 min&quot;,
  &quot;reference&quot;: &quot;ATE_SN07 (已溯源至台架参考 R-2026-03)&quot;,
  &quot;samples&quot;: {&quot;calibration&quot;: 32, &quot;blind_validation&quot;: 8},
  &quot;model&quot;: {
    &quot;type&quot;: &quot;linear&quot;,
    &quot;system_to_ate&quot;: {
      &quot;slope&quot;: 1.222,
      &quot;intercept_pct&quot;: 0.243
    }
  },
  &quot;diagnostics&quot;: {&quot;pearson_r2&quot;: 0.974, &quot;deming_slope&quot;: 1.232, &quot;mean_diff_pct&quot;: 0.282},
  &quot;blind_validation&quot;: {&quot;rms_pct&quot;: 0.198, &quot;max_abs_pct&quot;: 0.349, &quot;exceedances&quot;: 0},
  &quot;valid_until&quot;: &quot;2027-06-30 或系统硬件/固件变更时&quot;,
  &quot;approved_by&quot;: &quot;验证负责人 / 质量负责人 / 算法负责人&quot;,
  &quot;rollback&quot;: &quot;移除系统侧系数，回到固件默认校准，并冻结该工况放行&quot;
}</code></pre><div class="table-wrap"><table class="data"><caption>表 4 · 相关性放行判据示例与不通过时的动作（构造判据，需按产品规格、工况覆盖与统计功效调整）</caption><thead><tr><th>判据</th><th>建议门槛（示例）</th><th>不通过时先查什么</th><th>禁止动作</th></tr></thead><tbody><tr><td>回归斜率</td><td>点估计 0.97~1.03；置信区间包含 1</td><td>系统侧增益、分流/分压公差、ATE 量程与增益、x 噪声</td><td>只看 R² 就放行；盲目调系统系数盖住硬件问题</td></tr><tr><td>截距</td><td>|a| ≤ 0.25% SOC（示例）</td><td>两端参考偏置、热电势、DMM 调零、温度漂移</td><td>把截距当“算法风格”忽略</td></tr><tr><td>配对差一致性界限</td><td>均值 ± 1.96·SD 落在规格允许的互换范围内</td><td>分散来源（样机、温度、电流、静置）；先分层</td><td>用均值差代替一致性界限</td></tr><tr><td>盲验残差 RMS / 最大偏差</td><td>RMS ≤ 0.30%、最大 ≤ 0.50%（示例）</td><td>盲验样机是否覆盖分布两端与边界工况；是否过拟合</td><td>把盲验样本并回训练集重新拟合</td></tr><tr><td>工况覆盖</td><td>温度、电流、SOC 点覆盖规格边界并分层报告</td><td>低温/高温/大电流/低 SOC 是否缺数据</td><td>用 25 ℃ 一点外推全温区</td></tr><tr><td>溯源与不确定度</td><td>参考可溯源；测量不确定度低于规格预算的约定比例</td><td>ATE 与参考的校准证书、参考端差异</td><td>把“相关”当“准确”；忽略 ATE 自身偏置</td></tr></tbody></table></div><h2 id="失效反例-r2-0-97-的相关性报告-两端各偏-1" tabindex="-1">失效反例：R² = 0.97 的相关性报告，两端各偏 1% <a class="header-anchor" href="#失效反例-r2-0-97-的相关性报告-两端各偏-1" aria-label="Permalink to &quot;失效反例：R² = 0.97 的相关性报告，两端各偏 1%&quot;">​</a></h2><p><strong>现象：</strong>某项目系统级验证报告写“ATE 与系统读数高度相关，R² = 0.97，均值差 0.2%，通过”，量产放行后客户在低温与高 SOC 两端各发现约 1% 的 SOC 偏差，而常温中段正常。<strong>根因：</strong>第一，报告只报了 R² 与均值差，没有报回归斜率与分层残差；实际数据的斜率约为 1.08，比例项在小 |θ| 的中段几乎看不出来，在两端被放大。第二，校准与验证样本混在一起回归，验证集不独立，R² 被样机真实差异“抬高”。第三，低温端的偏差来自系统侧分流电阻温漂与算法温度补偿未更新，属于工况项，单温回归无法发现。第四，ATE 自身的固定偏置没有溯源核查，系统端“校准”后继承了这一偏置。<strong>验证：</strong>按温度与 SOC 分层重画配对差图，发现 25 ℃ 中段斜率接近 1.03、低温端斜率 1.08 且截距漂移；用独立样机重做盲验，残差 RMS 明显高于报告值；用更高等级参考对拍，确认 ATE 偏置约 0.1%。<strong>对策：</strong>相关性报告强制包含分层斜率/截距、独立盲验与溯源说明；系统侧分流与温度补偿先修正，再谈软件系数；放行判据加入“工况覆盖”与“盲验超限台数”。 </p><p> 另一个同样危险的反例是<strong>两端一起偏</strong>：ATE 与系统使用了同一个未校准的参考或同一条电流回路，读数高度一致（R² 接近 1、斜率接近 1、均值差接近 0），但两者相对真实电池行为都偏了 1%。这种“相关性完美、准确性不合格”的情形只能靠独立参考与溯源发现。报告里写明“参考是什么、如何溯源、不确定度多少”，比多报一个 R² 更有价值。 </p><div class="callout warn"><div class="callout-title">相关性分析的四个不要</div><ul><li><strong>不要用 R² 代替一致性。</strong>R² 高只说明趋势一致；斜率、截距与残差才决定两端是否超差。</li><li><strong>不要只减均值差。</strong>比例误差会留在两端，而且可能把盲验结果推得更差（Demo 中盲验 RMS 从 0.253% 升到 0.372%）。</li><li><strong>不要把校准集当验证集。</strong>独立盲验、覆盖边界工况、预先定门槛，才能防止过拟合。</li><li><strong>不要把“相关”当“准确”。</strong>两端一起偏时相关性可以非常好；必须用可溯源参考与不确定度预算回答准确性问题。</li></ul></div><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>写明口径与工况。</b>ATE 与系统各自测什么量、参考是什么、温度/电流/SOC/静置状态如何统一；把系统级工况覆盖到规格边界。</li><li><b>先估重复性，再谈相关。</b>同一样机重复测量得到两端的噪声方差，估计 λ 与测量不确定度；没有重复性就不要用 Deming 解释斜率。</li><li><b>配对采样覆盖分布两端。</b>校准样机覆盖产品分布与规格边界，记录测量顺序、温度与时间；异常值先调查再决定是否剔除。</li><li><b>报告至少四组数字。</b>配对差均值与一致性界限、OLS 斜率/截距（可附 Deming）、分层残差、独立盲验的 RMS/最大偏差/超限台数。</li><li><b>区分固定、比例与工况误差。</b>固定偏置可用均值/截距修正；比例项先查硬件与增益；工况项按温度/电流/SOC 分层处理，不用单点外推。</li><li><b>校准后做独立盲验。</b>盲验样本不参与拟合；测量结果与修正系数写入配置并保留版本、适用范围与回滚方案。</li><li><b>确认溯源链。</b>ATE 与系统参考各自追溯到更高等级参考；报告“相关性”时同时报告“准确性”的参考依据与不确定度。</li><li><b>变更后重做相关性。</b>系统硬件、分流电阻、固件算法、测试座或 ATE 程序变化后，重新采集配对数据，不沿用旧系数。</li></ol><div class="callout tip"><div class="callout-title">给放行评审人的一句话</div><p> 看到“R² = 0.97、相关性良好”，先问三个问题：斜率是多少、盲验集是谁、参考溯源到哪里。三问答不上来，这份报告只能说明“两台仪器一起随样机波动”，还不能说明系统读数在客户工况下可信。 </p></div><p> 想继续展开，测量链与夹具误差见<a href="/gaugegas/03-test/08-ate-loadboard-socket.html">ATE 负载板与测试座</a>，机台/测试程序与相关性基础见<a href="/gaugegas/03-test/04-program-hardware.html">测试程序、硬件与相关性</a>，系统级计量验证的工况矩阵见<a href="/gaugegas/04-validation/03-gauge-validation.html">计量算法验证</a>，验证数据与报告口径见<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 32 台校准与 8 台盲验样机、生成参数（θ 标准差 1.20%、系统斜率 1.25、截距 +0.30%、各噪声水平）、0.40% 验收线、0.2% 均值差案例与全部输出均为构造示例（D 级），不代表任何具体芯片、电池包、客户系统或产线的实测结果。斜率、截距、残差与验收门槛需按产品规格、工况覆盖、样本量与测量不确定度预算确定；统计方法的具体假设与公式以回归分析、测量一致性与测量不确定度文献为准。截至 2026-12 的公开资料如下。 </p><ol><li>Bland, J. M. &amp; Altman, D. G., “Statistical methods for assessing agreement between two methods of clinical measurement,” <em>The Lancet</em>, 327(8476), 307–310, 1986（Bland–Altman 差值-均值图与一致性界限的经典方法）。（来源等级 C）</li><li>Draper, N. R. &amp; Smith, H., <em>Applied Regression Analysis</em>, 3rd ed., Wiley, 1998（OLS 回归、残差诊断与回归衰减的经典教材）。（来源等级 C）</li><li>Deming, W. E., <em>Statistical Adjustment of Data</em>, Wiley, 1943（Deming 回归/变量含误差模型的历史来源；具体公式与 λ 定义以现代统计教材为准）。（来源等级 C）</li><li>JCGM 100:2008, <em>Evaluation of measurement data — Guide to the expression of uncertainty in measurement (GUM)</em>（测量不确定度评定与溯源；版本以 BIPM/JCGM 现行发布为准）。（来源等级 A；国际指南）</li><li>ISO 5725-1 / ISO 5725-2, <em>Accuracy (trueness and precision) of measurement methods and results</em>（重复性、再现性与准确度的统计定义；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>Burns, M. &amp; Roberts, G. W., <em>An Introduction to Mixed-Signal IC Test and Measurement</em>, 2nd ed., Oxford University Press, 2012（混合信号测试、测量误差与测试系统相关性的教材）。（来源等级 C）</li><li>AIAG, <em>Measurement Systems Analysis (MSA) Reference Manual</em>, 4th ed., 2010（测量系统变差、GR&amp;R 与量具研究的行业实践；版本以 AIAG 现行发布为准）。（来源等级 B；行业手册）</li><li>本库 <a href="/gaugegas/03-test/04-program-hardware.html">测试程序、硬件与相关性</a>、<a href="/gaugegas/03-test/08-ate-loadboard-socket.html">ATE 负载板与测试座</a>、<a href="/gaugegas/04-validation/03-gauge-validation.html">计量算法验证</a> 与 <a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,43)])])}const g=d(o,[["render",r]]);export{p as __pageData,g as default};
