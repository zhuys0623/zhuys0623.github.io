import{_ as n,o,c as d,a6 as s}from"./chunks/framework.CQJJZeXE.js";const C=JSON.parse('{"title":"OCV 曲线采集与拟合 Demo：从脉冲静置到 SOC 查找表","description":"从脉冲静置采集、弛豫判据、分支与温度分层到单调样条拟合，用可运行 Python 生成 OCV-SOC 查找表，并量化静置不足和平台斜率如何把几毫伏残差放大成 SOC 误差。","frontmatter":{"title":"OCV 曲线采集与拟合 Demo：从脉冲静置到 SOC 查找表","description":"从脉冲静置采集、弛豫判据、分支与温度分层到单调样条拟合，用可运行 Python 生成 OCV-SOC 查找表，并量化静置不足和平台斜率如何把几毫伏残差放大成 SOC 误差。","outline":[2,3]},"headers":[],"relativePath":"gauge/01-foundation/ocv-curve-fitting-demo.md","filePath":"gauge/01-foundation/ocv-curve-fitting-demo.md","lastUpdated":1798114082000}'),e={name:"gauge/01-foundation/ocv-curve-fitting-demo.md"};function r(i,t,a,l,m,c){return o(),d("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">电量计 · 01 基础原理 · OCV 表征与拟合</div><h1>OCV 曲线采集与拟合 Demo：从脉冲静置到 SOC 查找表</h1><p class="doc-lead"> 同一颗 LFP 电芯，静置 30 min 就采的 OCV 表在 3.26 V 附近查出的 SOC 比两小时静置表高约 5 个百分点；如果把充电后静置和放电后静置混进一张表，平台区还能差出十几个百分点。本页把 OCV 表的生产拆成采集协议、弛豫判据、单调拟合、查找表反查与误差验收五步，并用一段可运行的 Python 从带噪声的静置数据生成查找表，量化“静置不够”怎样被平台区斜率放大。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FND-OCV-DEMO</span><span class="chip">章节：01 基础原理 · OCV 表征</span><span class="chip">对象：1S–4S 锂电 / LFP 与三元</span><span class="chip">方法：脉冲静置 + 单调拟合</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “电压明明是 3.26 V，表里查出来是 70%，可放完电一算只有 65%。”这类争议在 LFP 电量计项目里很常见。算法工程师怀疑查表逻辑，硬件工程师怀疑采样精度，最后把静置曲线拉出来一看：30 min 时端电压还在以每分钟零点几毫伏的速度往上爬，而平台区每 1 mV 只对应约 1% SOC。表的输入条件错了，后面插值再精细也只是把错误放大得更平滑。 </p><p> 本页不复述 OCV 的电化学机理，而是把“一张能上线的 OCV 查找表”当作交付物，给出从脉冲静置、弛豫判定、拟合、反查到验收的完整流水线。Demo 以构造的 1S LFP 曲线为例，全部参数都写明是仿真假设，不对应任何具体电芯；你可以替换成自己的采样数据直接复算。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> OCV 表不是“电压对 SOC 的一次拟合”，而是带采集条件的数据产品。它至少要在三个轴上分层：<strong>充电支与放电支</strong>、<strong>温度</strong>、<strong>静置是否到位</strong>。拟合只能在数据已经可信之后做；验收必须看 SOC 误差和平台斜率，而不是看电压拟合的 R²。平台区 1 mV/% 时，5 mV 的残差就是 5 个百分点的 SOC，任何“R² 大于 0.99”都救不回来。 </p></div><h2 id="一张-ocv-表为什么会把-soc-带偏" tabindex="-1">一张 OCV 表为什么会把 SOC 带偏 <a class="header-anchor" href="#一张-ocv-表为什么会把-soc-带偏" aria-label="Permalink to &quot;一张 OCV 表为什么会把 SOC 带偏&quot;">​</a></h2><p> OCV（Open-Circuit Voltage，开路电压）指电芯在无外部电流、内部极化充分弛豫后的平衡电位。刚断电时测到的端电压不是 OCV：放电结束后端电压低于平衡电位，会慢慢回升；充电结束后高于平衡电位，会慢慢回落。回升或回落的快慢常由多个时间常数叠加，短则几十秒，长则数小时；温度越低、先前脉冲越大、SOC 越靠近平台，拖尾通常越长。把 30 min 时的电压当成 OCV，本质上是把“尚未消失的极化”记进了表里。 </p><p> 除了弛豫不充分，还有三类偏差会进入表：一是<strong>滞回</strong>，同一 SOC 下充电支与放电支的稳态电压不同，LFP 尤其明显；二是<strong>温度</strong>，OCV 随温度漂移，低温与高温表的同一电压可能落在不同 SOC；三是<strong>老化</strong>，循环与日历老化改变可用锂与电极平衡，旧表用在新电芯或寿命末期的电芯上会产生系统偏差。四类偏差里，前两类可以在采集阶段控制，第三类靠分层与温度补偿，第四类靠定期表征与容量/OCV 联合修正。 </p><pre><code>静置端电压的简化模型（放电后）：
V_rest(t) = OCV(SOC, T, age) − Σ a_k · exp(−t / τ_k) + V_hyst
充电后把 − 改成 +，V_hyst 取相反支路；
a_k 与脉冲幅度、温度、SOC 有关，τ_k 从数十秒到数小时。

验收条件（同时满足）：
1) 末段斜率 |dV/dt| ≤ ε_slope
2) 外推残差 |ΔV_res| ≈ |dV/dt| × τ_max ≤ ε_V
3) 重复采样的标准差 ≤ ε_noise

误差放大关系：
δSOC[%] ≈ δV[mV] / slope[mV/%]
例：平台斜率 1 mV/%，δV = 5 mV → δSOC ≈ 5 个百分点；
    陡峭区斜率 10 mV/%，同样 5 mV → δSOC ≈ 0.5 个百分点。</code></pre><p> 这条放大关系是整页的支点。很多人把 OCV 表的误差全记在“拟合算法”上，但拟合误差通常只有零点几毫伏；真正的大头是采集时残留的几毫伏到十几毫伏。平台区把这些毫伏数成倍放大，于是同一套代码在 LFP 上“不准”、在三元上“还行”，并不是代码偏心，而是两条曲线的斜率不同。 </p><div class="table-wrap"><table class="data"><caption>表 1 · OCV 表四类偏差的来源、表现与采集阶段控制（条件：1S–4S 锂电、室温至 45 ℃；具体量级随体系和工况变化）</caption><thead><tr><th>偏差</th><th>物理来源</th><th>典型表现</th><th>采集阶段怎么控</th><th>残余影响</th></tr></thead><tbody><tr><td>弛豫不足</td><td>浓差与电荷转移极化尚未衰减完</td><td>放电后表偏低、充电后表偏高；平台区 SOC 偏大</td><td>按末段斜率自适应延长静置；记录末段斜率</td><td>30 min 定长静置在 1 mV/% 平台可造成约 5 个百分点误差</td></tr><tr><td>滞回</td><td>电极相变与颗粒内浓差的历史依赖</td><td>同 SOC 下充放电支电压不同；单表来回查会在两支间跳</td><td>充、放两支分别采表；记录上一步电流方向</td><td>若两支混用，平台区可差十余个百分点</td></tr><tr><td>温度漂移</td><td>熵变与内阻温度效应改变平衡电位</td><td>低温查表整体偏低或偏高；回温后偏差回摆</td><td>0/25/45 ℃ 分温度点采表；换温后充分浸泡</td><td>单温度表跨温使用产生系统偏移，需温度插值</td></tr><tr><td>老化偏移</td><td>活性锂损失、正负极平衡点移动</td><td>新表用于旧电芯时中段 SOC 偏几个百分点</td><td>定期抽芯复测；用满充/满放锚点修正边界</td><td>不能靠拟合消除，只能重表征或在线修正</td></tr></tbody></table></div><h2 id="采集协议-脉冲静置与弛豫判据" tabindex="-1">采集协议：脉冲静置与弛豫判据 <a class="header-anchor" href="#采集协议-脉冲静置与弛豫判据" aria-label="Permalink to &quot;采集协议：脉冲静置与弛豫判据&quot;">​</a></h2><p> OCV 表的采集不是“把电池放空再慢慢充”，而是按 SOC 网格逐点执行“脉冲—静置—采样”。网格步长取决于曲线曲率：平台区可以 5% 一点，两端膝部建议 2%–5% 加密；若目标是在 0%–100% 全程做 1% 精度的反查，至少要有 5% 的采集点和独立验证点。每个点都要区分到达方向：从低 SOC 向高 SOC 走是充电支，反向是放电支，两支不能共用一行数据。 </p><p> 脉冲幅度与时长决定极化大小。工程上常用 0.2C–0.5C 的短脉冲（例如 10 min）加长静置，或直接用 C/20–C/10 的小电流慢充慢放；前者更接近 GITT（Galvanostatic Intermittent Titration Technique，恒电流间歇滴定）思路，后者耗时但极化小。无论哪种，都要保证脉冲前后电量变化可积分、温度稳定、NTC 与电芯充分热平衡。温度切换后至少浸泡到电芯温度稳定，低温尤其要留足时间，否则你采到的是“还在降温的电池”。 </p><div class="table-wrap"><table class="data"><caption>表 2 · OCV 采集矩阵示例（条件：1S 5 Ah 级 LFP 或三元；温度点与静置阈值按产品工况调整；本表为工程建议，不是强制规范）</caption><thead><tr><th>项目</th><th>建议设置</th><th>目的</th><th>记录字段</th></tr></thead><tbody><tr><td>SOC 网格</td><td>0/5/10/…/95/100；膝部 0–10% 与 90–100% 可加 2.5% 点</td><td>覆盖陡峭膝部与平坦平台</td><td>soc_target、soc_coulom、cell_id</td></tr><tr><td>支路</td><td>充电支、放电支各一轮；默认先用放电支建主表</td><td>分离滞回，避免单表混支</td><td>direction、prev_current、hyst_note</td></tr><tr><td>脉冲</td><td>0.2C–0.5C、5–10 min；或 C/20 小电流连续</td><td>建立可重复的极化起点</td><td>pulse_current、pulse_s、charge_throughput</td></tr><tr><td>静置</td><td>至少 30 min，按末段斜率与残差自适应延长，上限 2–4 h</td><td>把残余极化压到预算内</td><td>rest_s、slope_uv_per_min、residual_mv</td></tr><tr><td>温度</td><td>0/25/45 ℃（或产品边界温度）</td><td>温度分层与插值</td><td>temp_box、temp_ntc、soak_min、cell_temp</td></tr><tr><td>重复</td><td>2–3 颗电芯、每颗至少 2 次完整循环</td><td>估计批次差与重复性</td><td>repeat、cycle_no、fit_residual</td></tr><tr><td>独立验证</td><td>另取 2% 或 2.5% 网格点，不与拟合点重合</td><td>避免“穿过训练点”的假精度</td><td>is_validation、pred_soc、true_soc</td></tr></tbody></table></div><p> 弛豫判据要由误差预算反推，而不是拍一个“等 2 小时”。目标平台区 SOC 误差 1%、斜率约 1 mV/%，则允许的电压残差是 1 mV；再扣掉采样噪声、温度漂移和滞回，静置残差应压到 0.5 mV 以内。若极化尾项近似指数衰减，末段斜率与残差的关系是 <code>ΔV_res ≈ |dV/dt| × τ</code>；取最慢时间常数 τ 的上界 20 min 时，斜率阈值就是 0.5 mV ÷ 20 min = 0.025 mV/min，工程上取 0.02 mV/min 更稳妥。本页 Demo 用的正是这个阈值。 </p><ol class="steps"><li><strong>定目标：</strong>先写清各 SOC 区段允许的 SOC 误差、最高温度与最低温度，换算成允许电压残差。</li><li><strong>先浸泡：</strong>温度箱到温后继续浸泡到电芯温度稳定，记录箱温、NTC 与参考热电偶三列。</li><li><strong>走支路：</strong>同一方向逐点脉冲，不中途反向；每点记录到达方向与累计吞吐。</li><li><strong>判弛豫：</strong>每 60 s 采样，用最近 10 min 做最小二乘斜率；低于阈值且外推残差合格就停，否则继续等。</li><li><strong>采验证点：</strong>另起一轮 2%–2.5% 网格的独立静置点，不与建表点重合。</li><li><strong>先审数据：</strong>检查末段斜率、重复性、温度稳定性与支路一致性，再审拟合。</li></ol><h2 id="从散点到单调曲线-拟合与查找表" tabindex="-1">从散点到单调曲线：拟合与查找表 <a class="header-anchor" href="#从散点到单调曲线-拟合与查找表" aria-label="Permalink to &quot;从散点到单调曲线：拟合与查找表&quot;">​</a></h2><p> 拟合这一步要解决三个问题：单调、平滑、可反查。OCV 随 SOC 总体单调上升，但局部平台有测量噪声，高阶多项式或普通三次样条容易在平台区产生轻微振荡，甚至在 0% 和 100% 附近出现过冲；这是物理上不合理的，也会让反查出现多解。工程上更稳的选择是分段三次 Hermite 插值（PCHIP，Piecewise Cubic Hermite Interpolating Polynomial），用 Fritsch–Carlson 斜率限制保证每段不越过相邻数据点的局部范围，再配合端点割线斜率，既通过采集点又不产生假极值。 </p><p> PCHIP 的代价是“穿过每一个采集点”。如果点本身带有几毫伏的静置偏差，插值曲线会忠实地把偏差画成波浪，甚至放大成局部平台。因此拟合前必须做两件事：先把静置不到位的点剔除或延长静置，再对同 SOC 的重复测量取稳健均值（中位数或剔除离群后的均值）。如果只有 5% 网格，膝部曲率大的区段可以在 2.5% 处补点；不要在膝部用一条长直线硬跨。对平台区，可以用加权平滑样条或等渗回归（isotonic regression）做对照，但最终表要能通过独立验证点，而不是只在训练点上好看。 </p><pre><code>查找表文件的最小字段（建议一行一个 SOC 点）：
soc_pct, ocv_v, slope_mv_per_pct, branch, temp_c, rest_min, slope_end_uv_per_min, src, rev
0,       2.6003, 40.0,           dis,    25,     90,      12,                    lab-A1, 2026-12-24
50,      3.2459, 1.00,           dis,    25,     115,     0,                    lab-A1, 2026-12-24
100,     3.4812, 20.0,           dis,    25,     125,     0,                    lab-A1, 2026-12-24

反查：给定 v，在单调 OCV(SOC) 上用二分求 SOC，使 |OCV(SOC) − v| 最小；
先选 branch 与 temp_c，再在相邻温度表之间按温度插值；0% 以下与 100% 以上不外推。</code></pre><p> 查找表不要只存 <code>soc → ocv</code>，还要存 <code>slope_mv_per_pct</code>、支路、温度、静置时长、末段斜率与版本号。斜率字段有两个用途：一是把电压残差换算成 SOC 误差，二是告诉使用方这段曲线有多“脆”。当电量计需要把端电压换算成 OCV 时，负载电流与内阻压降的补偿又是另一层账，不能用静置表直接套带载电压；这属于阻抗建模与动态补偿的范畴，本页的链接里给出了相邻专题。 </p><div class="callout warn"><div class="callout-title">不要把“拟合穿点”当成“表准”</div><p> 插值曲线穿过每一个采集点时，训练残差恒等于零，R² 在训练集上恒等于 1。真正要报告的是<strong>独立验证点</strong>上的 SOC 误差，以及平台区每毫伏对应的 SOC 变化。若只在采集点上算残差，你测到的是“插值器会不会算”，不是“表能不能用”。 </p></div><h2 id="可运行-demo-从静置曲线生成-soc-查找表" tabindex="-1">可运行 Demo：从静置曲线生成 SOC 查找表 <a class="header-anchor" href="#可运行-demo-从静置曲线生成-soc-查找表" aria-label="Permalink to &quot;可运行 Demo：从静置曲线生成 SOC 查找表&quot;">​</a></h2><p> 下面的脚本只依赖 Python 标准库，复制保存为 <code>ocv_lut_demo.py</code> 后运行 <code>python ocv_lut_demo.py</code> 即可复现全部输出。场景是 1S LFP 5 Ah 级电芯：构造一条 20%–80% 平台斜率约 1 mV/% 的 OCV 曲线，每 5% SOC 施加一次放电脉冲并静置，模拟 15 mV、2 400 s 时间常数的残余极化、±2 mV 支路滞回和 0.15 mV 采样噪声。脚本对同一批静置点做两件事：一是固定 30 min 就取电压，二是按“末段 10 min 斜率小于 0.02 mV/min”自适应延长；两条路径各自用 PCHIP 建表、二分反查，再与构造真值比较。 </p><p> Demo 中的 LFP 曲线、时间常数、滞回和噪声都是为演示误差传播而构造的，不是任何电芯的实测数据。真实项目应把 <code>KNOTS</code> 换成电芯厂表征数据或自己的静置采样，把 <code>rest_voltage()</code> 换成实测波形；其余判据、拟合、反查与输出结构可以直接复用。 </p><pre><code>import math, random

random.seed(7)

# 构造 LFP 真值 OCV-SOC（分段线性，仅作演示，非任何实测电芯）
KNOTS = [(0, 2.60), (5, 3.00), (10, 3.12), (15, 3.18), (20, 3.21),
         (30, 3.225), (40, 3.235), (50, 3.245), (60, 3.255), (70, 3.265),
         (80, 3.28), (90, 3.32), (95, 3.38), (100, 3.48)]


def ocv_true(soc):
    for (s0, v0), (s1, v1) in zip(KNOTS, KNOTS[1:]):
        if soc &lt;= s1:
            return v0 + (v1 - v0) * (soc - s0) / (s1 - s0)
    return KNOTS[-1][1]


def rest_voltage(soc, t_s, direction=1):
    &quot;&quot;&quot;放电后静置（direction=1）：端电压从低处回升；充电后静置则相反。&quot;&quot;&quot;
    amp = 0.015 if direction == 1 else -0.012
    tau = 2400.0
    hyst = 0.002 * direction
    return ocv_true(soc) - amp * math.exp(-t_s / tau) + hyst


def slope_mv_per_min(samples):
    &quot;&quot;&quot;对最近 10 min 的采样做最小二乘，返回 mV/min。&quot;&quot;&quot;
    tail = samples[-11:]
    n = len(tail)
    tbar = sum(t for t, v in tail) / n
    vbar = sum(v for t, v in tail) / n
    num = sum((t - tbar) * (v - vbar) for t, v in tail)
    den = sum((t - tbar) ** 2 for t, v in tail)
    return num / den * 60.0 * 1000.0


def collect(soc, max_rest=12000, slope_limit=0.02):
    &quot;&quot;&quot;自适应静置：至少 30 min，直到底部 10 min 斜率小于阈值。&quot;&quot;&quot;
    samples = []
    for t in range(0, max_rest + 1, 60):
        v = rest_voltage(soc, t, 1) + random.gauss(0.0, 0.00015)
        samples.append((t, v))
        if t &gt;= 1800 and t % 300 == 0 and slope_mv_per_min(samples) &lt; slope_limit:
            return v, t, slope_mv_per_min(samples)
    return samples[-1][1], max_rest, slope_mv_per_min(samples)


def pchip_slopes(x, y):
    n = len(x)
    h = [x[i + 1] - x[i] for i in range(n - 1)]
    d = [(y[i + 1] - y[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n
    for i in range(1, n - 1):
        if d[i - 1] * d[i] &gt; 0:
            w1 = 2 * h[i] + h[i - 1]
            w2 = h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    m[0] = d[0]       # 端点改用割线斜率，避免首尾段外推过冲
    m[-1] = d[-1]
    return m


def pchip_eval(x, y, m, q):
    if q &lt;= x[0]:
        return y[0]
    if q &gt;= x[-1]:
        return y[-1]
    i = max(j for j in range(len(x) - 1) if x[j] &lt;= q)
    h = x[i + 1] - x[i]
    t = (q - x[i]) / h
    h00 = 2 * t ** 3 - 3 * t ** 2 + 1
    h10 = t ** 3 - 2 * t ** 2 + t
    h01 = -2 * t ** 3 + 3 * t ** 2
    h11 = t ** 3 - t ** 2
    return h00 * y[i] + h10 * h * m[i] + h01 * y[i + 1] + h11 * h * m[i + 1]


def soc_from_v(v, xs, ys, ms):
    lo, hi = 0.0, 100.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if pchip_eval(xs, ys, ms, mid) &lt; v:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


# 采集：SOC 0..100，每 10% 一个点；先固定 30 min，再自适应延长
rows = []
for soc in range(0, 101, 5):
    v30 = rest_voltage(soc, 1800, 1) + random.gauss(0.0, 0.00015)
    v, t_end, slope = collect(soc)
    rows.append((soc, v30, v, t_end, slope))

xs = [r[0] for r in rows]
ys30 = [r[1] for r in rows]
ys = [r[2] for r in rows]
ms30 = pchip_slopes(xs, ys30)
ms = pchip_slopes(xs, ys)

# 真值反查（分段线性逐段反解）
def soc_true(v):
    for (s0, v0), (s1, v1) in zip(KNOTS, KNOTS[1:]):
        if v &lt;= v1:
            return s0 + (s1 - s0) * (v - v0) / (v1 - v0)
    return 100.0


print(&quot;SOP：每 5% SOC 脉冲放电后静置；固定 30 min vs 自适应（斜率 &lt; 0.02 mV/min）&quot;)
print(&quot; SOC%   V_30min   V_adapt   静置/min  末段斜率&quot;)
for soc, v30, v, t_end, slope in rows:
    print(f&quot;{soc:5d}  {v30:8.4f}  {v:8.4f}   {t_end/60:6.1f}   {slope:7.3f}&quot;)
print()
print(&quot;固定 30 min 表 vs 自适应表：查询同一电压得到的 SOC（真值由构造曲线反解）&quot;)
print(&quot; V/V     SOC_true   SOC_30min   err_30   SOC_adapt   err_adapt&quot;)
for v in (3.12, 3.22, 3.24, 3.26, 3.28, 3.32, 3.38):
    st = soc_true(v)
    s30 = soc_from_v(v, xs, ys30, ms30)
    sa = soc_from_v(v, xs, ys, ms)
    print(f&quot;{v:.2f}   {st:8.2f}   {s30:9.2f}  {s30-st:+7.2f}   {sa:9.2f}  {sa-st:+8.2f}&quot;)
print()
print(&quot;拟合曲线相对构造真值的偏差（mV）&quot;)
for label, ys_, ms_ in ((&quot;固定 30 min&quot;, ys30, ms30), (&quot;自适应&quot;, ys, ms)):
    all_e = [1000 * (pchip_eval(xs, ys_, ms_, s) - ocv_true(s)) for s in range(1, 100)]
    plat = [1000 * (pchip_eval(xs, ys_, ms_, s) - ocv_true(s)) for s in range(20, 81)]
    print(f&quot;{label:9s} 全段 max {max(abs(z) for z in all_e):5.2f} / RMS {math.sqrt(sum(z*z for z in all_e)/len(all_e)):4.2f}&quot;
          f&quot;   平台 20–80% max {max(abs(z) for z in plat):4.2f} / RMS {math.sqrt(sum(z*z for z in plat)/len(plat)):4.2f}&quot;)
for label, ys_, ms_ in ((&quot;固定 30 min&quot;, ys30, ms30), (&quot;自适应&quot;, ys, ms)):
    truth = [ocv_true(s) for s in range(1, 100)]
    fit = [pchip_eval(xs, ys_, ms_, s) for s in range(1, 100)]
    ybar = sum(truth) / len(truth)
    sse = sum((a - b) ** 2 for a, b in zip(fit, truth))
    sst = sum((v - ybar) ** 2 for v in truth)
    print(f&quot;R²（1% 网格，对构造真值，{label}）：{1 - sse / sst:.5f}&quot;)
print()
eq50 = ocv_true(50)
v_chg30 = eq50 + 0.002 + 0.015 * math.exp(-1800 / 2400)
v_dis30 = eq50 - 0.002 - 0.015 * math.exp(-1800 / 2400)
print(f&quot;同一 SOC=50%：放电后静置 30 min {v_dis30:.4f} V，充电后静置 30 min {v_chg30:.4f} V，&quot;
      f&quot;相差 {(v_chg30 - v_dis30) * 1000:.1f} mV；平台斜率约 1 mV/%，折算约 {(v_chg30 - v_dis30) * 1000 / 1.0:.0f} 个百分点。&quot;)
print()
print(&quot;查找表片段（自适应表，SOC 每 10% 摘录一行；完整表按 5% 步长保存）&quot;)
for soc, v in zip(xs, ys):
    if soc % 10 == 0:
        print(f&quot;SOC {soc:3d}%  OCV {v:.4f} V&quot;)
</code></pre><p> 运行后，21 个 SOC 点的固定 30 min 静置与自适应静置结果、关键电压点的反查误差、拟合对构造真值的偏差、R² 和查找表摘录如下。注意 30 min 时末段斜率仍在 0.1–0.3 mV/min 量级，远高于 0.02 mV/min 的验收线；自适应路径把静置延长到 85–125 min，平台区的拟合 RMS 从 5.09 mV 降到 0.86 mV。 </p><pre><code>SOP：每 5% SOC 脉冲放电后静置；固定 30 min vs 自适应（斜率 &lt; 0.02 mV/min）
 SOC%   V_30min   V_adapt   静置/min  末段斜率
    0    2.5949    2.6003     90.0     0.020
    5    2.9950    3.0008    105.0     0.007
   10    3.1147    3.1206    105.0     0.018
   15    3.1750    3.1814    120.0     0.019
   20    3.2050    3.2111    105.0     0.013
   25    3.2123    3.2183    110.0     0.002
   30    3.2201    3.2247     85.0     0.005
   35    3.2250    3.2306     95.0     0.016
   40    3.2298    3.2363    120.0     0.018
   45    3.2351    3.2407    100.0     0.012
   50    3.2399    3.2459    115.0    -0.000
   55    3.2447    3.2507     95.0     0.019
   60    3.2499    3.2558    110.0    -0.007
   65    3.2549    3.2609    115.0     0.016
   70    3.2598    3.2664    115.0    -0.004
   75    3.2675    3.2730     95.0     0.015
   80    3.2747    3.2811    110.0     0.019
   85    3.2949    3.3009    105.0     0.015
   90    3.3150    3.3210    105.0     0.019
   95    3.3748    3.3815    125.0     0.000
  100    3.4748    3.4812    125.0    -0.007

固定 30 min 表 vs 自适应表：查询同一电压得到的 SOC（真值由构造曲线反解）
 V/V     SOC_true   SOC_30min   err_30   SOC_adapt   err_adapt
3.12      10.00       10.34    +0.34        9.96     -0.04
3.22      26.67       29.89    +3.23       26.29     -0.37
3.24      45.00       50.05    +5.05       44.26     -0.74
3.26      65.00       70.16    +5.16       64.13     -0.87
3.28      80.00       81.66    +1.66       79.50     -0.50
3.32      90.00       90.70    +0.70       89.84     -0.16
3.38      95.00       95.33    +0.33       94.90     -0.10

拟合曲线相对构造真值的偏差（mV）
固定 30 min 全段 max 26.07 / RMS 6.56   平台 20–80% max 5.66 / RMS 5.09
自适应       全段 max 31.68 / RMS 5.60   平台 20–80% max 1.63 / RMS 0.86
R²（1% 网格，对构造真值，固定 30 min）：0.99678
R²（1% 网格，对构造真值，自适应）：0.99764

同一 SOC=50%：放电后静置 30 min 3.2359 V，充电后静置 30 min 3.2541 V，相差 18.2 mV；平台斜率约 1 mV/%，折算约 18 个百分点。

查找表片段（自适应表，SOC 每 10% 摘录一行；完整表按 5% 步长保存）
SOC   0%  OCV 2.6003 V
SOC  10%  OCV 3.1206 V
SOC  20%  OCV 3.2111 V
SOC  30%  OCV 3.2247 V
SOC  40%  OCV 3.2363 V
SOC  50%  OCV 3.2459 V
SOC  60%  OCV 3.2558 V
SOC  70%  OCV 3.2664 V
SOC  80%  OCV 3.2811 V
SOC  90%  OCV 3.3210 V
SOC 100%  OCV 3.4812 V
</code></pre><p> 读这张输出要抓住三处。第一，反查误差不是均匀的：3.12 V 陡峭区 30 min 表只偏 +0.34 个百分点，到了 3.24–3.26 V 平台区就偏到 +5.05 和 +5.16 个百分点；自适应表在同一区间压到 −0.74 与 −0.87 个百分点。第二，拟合误差要分段看：固定 30 min 的全段最大偏差 26.07 mV 出现在膝部，平台区 RMS 5.09 mV 则是残余极化造成的系统偏低；自适应表全段最大 31.68 mV 仍在膝部，但平台区 RMS 只有 0.86 mV，且膝部斜率大，31 mV 折算成 SOC 误差只有零点几个百分点。第三，同一 SOC=50% 下，充电后静置 30 min 与放电后静置 30 min 的端电压相差 18.2 mV，按 1 mV/% 折算约 18 个百分点——这解释了为什么“一支表打天下”在 LFP 上必然出问题。 </p><h2 id="温度、倍率与老化-一张表要分几层" tabindex="-1">温度、倍率与老化：一张表要分几层 <a class="header-anchor" href="#温度、倍率与老化-一张表要分几层" aria-label="Permalink to &quot;温度、倍率与老化：一张表要分几层&quot;">​</a></h2><p> 温度从两个方向改变表：平衡电位本身随温度漂移，极化时间常数也随温度变化。低温下极化衰减更慢，同样的 30 min 静置残差更大；高温下自放电与老化加速，长时间表征要让电芯处于稳定温度而不是反复升降温。工程上至少为产品的工作温度边界各采一张表，并在使用温度之间做插值；如果产品只在 15–35 ℃ 使用，也应在 0 ℃ 与 45 ℃ 各留一张用于边界验证，否则低温保护与高温充电会先暴露问题。 </p><p> 倍率不是 OCV 表的维度，而是“能不能直接用表”的边界。静置表只回答无电流时的平衡电压；带载时端电压等于 OCV 减去极化与欧姆压降，需要阻抗模型、电流积分或观测器一起参与。把静置表直接用于带载电压，会把内阻压降误认为 SOC 下降；这是低 SOC 大电流“掉电跳变”的常见来源。老化同理：容量衰减会让 SOC 网格对应的电量变化，OCV 曲线形状也会缓慢平移；表要带版本号与适用循环区间，换化学体系或换供应商时必须重表征。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 分层策略与适用条件（条件：消费类 1S–4S、工作温度 −10–45 ℃；车载或储能按更宽温区与更严丝合缝的验证矩阵扩展）</caption><thead><tr><th>分层</th><th>什么时候必须做</th><th>不做的后果</th><th>存储与查询方式</th></tr></thead><tbody><tr><td>支路（充/放）</td><td>LFP 或滞回明显的电芯；SOC 需要双向跟踪</td><td>同 SOC 下查表跳变；平台区偏差十余个百分点</td><td>按 direction 选表，记录到达方向；必要时做滞回状态机</td></tr><tr><td>温度</td><td>工作温区跨 10 ℃ 以上，或低温充电/保护参与</td><td>低温 SOC 整体偏低或偏高；保护阈值对不上</td><td>边界温度各一张表，中间线性或分段插值；换温后等电芯到温</td></tr><tr><td>倍率/工况</td><td>带载时用 OCV 做校正或锚点</td><td>把内阻压降当 SOC 变化，低 SOC 误触发保护</td><td>静置表只用于静置；带载走阻抗补偿或观测器，带载锚点设门限</td></tr><tr><td>老化</td><td>循环寿命跨 20% 容量衰减，或质保期跨年</td><td>中段 SOC 缓慢偏移；满充/满放边界提前或滞后</td><td>表带适用 SOH 区间与版本；定期抽芯复测，用锚点修正边界</td></tr></tbody></table></div><h2 id="失效反例-r2-很高-平台区-soc-却偏了-5-个百分点" tabindex="-1">失效反例：R² 很高，平台区 SOC 却偏了 5 个百分点 <a class="header-anchor" href="#失效反例-r2-很高-平台区-soc-却偏了-5-个百分点" aria-label="Permalink to &quot;失效反例：R² 很高，平台区 SOC 却偏了 5 个百分点&quot;">​</a></h2><p><strong>现象：</strong>某 LFP 项目用 30 min 定长静置采了 21 个点，PCHIP 穿过全部采集点，训练残差为零；对独立真值计算，R² 仍有 0.99678，评审时没人觉得有问题。但整机在 3.24–3.26 V 区间显示 SOC 比库仑计数高约 5 个百分点，静置越久偏得越多，低温下更明显。 </p><p><strong>根因：</strong>30 min 时残余极化还有约 7 mV，叠加 ±2 mV 的支路滞回后，放电支的净偏差约 −5 mV；平台斜率只有约 1 mV/%，于是表整体“向下平移”，同一电压反查出的 SOC 系统性偏高。R² 是对全电压范围算的，陡峭的两端贡献了大部分电压方差，平台区 5 mV 的系统偏差在 R² 里只占很小权重，所以“指标好看”和“平台准确”可以同时不成立。 </p><p><strong>验证：</strong>①看静置末段斜率：30 min 时是 0.1–0.3 mV/min，距离 0.02 mV/min 的验收线还差一个量级；②把同一批点延长到自适应阈值后重算，平台区 RMS 从 5.09 mV 降到 0.86 mV，3.26 V 的误差从 +5.16 回落到 −0.87 个百分点；③用独立验证点而不是训练点算误差；④检查充电支在 50% SOC 的静置值，与放电支差 18.2 mV，确认支路混用会再引入十余个百分点的风险。 </p><p><strong>对策：</strong>把静置判据写进采集 SOP 与数据校验脚本；对 30 min 未达标的点自动延长或标记；支路分表并记录方向；把“平台区 SOC 误差”和“每毫伏对应 SOC”写进验收报告；换温度或换电芯时重新跑同一套检查。不要把补救寄托在把 PCHIP 换成更高阶的插值上——高阶插值只会让残差波形更漂亮，不会把 5 mV 的物理偏差变没。 </p><div class="table-wrap"><table class="data"><caption>表 4 · Demo 关键反查结果与验收含义（条件：构造 LFP 曲线、5 个点/10% 网格、平台斜率约 1 mV/%；真值由构造曲线反解）</caption><thead><tr><th>电压 / V</th><th>真值 SOC / %</th><th>30 min 表 / %</th><th>误差 / 百分点</th><th>自适应表 / %</th><th>误差 / 百分点</th><th>该区段说明</th></tr></thead><tbody><tr><td>3.12</td><td>10.00</td><td>10.34</td><td>+0.34</td><td>9.96</td><td>−0.04</td><td>膝部，斜率大，对 mV 级偏差不敏感</td></tr><tr><td>3.22</td><td>26.67</td><td>29.89</td><td>+3.23</td><td>26.29</td><td>−0.37</td><td>进入平台，偏差开始被放大</td></tr><tr><td>3.24</td><td>45.00</td><td>50.05</td><td>+5.05</td><td>44.26</td><td>−0.74</td><td>平台核心区，最考验静置</td></tr><tr><td>3.26</td><td>65.00</td><td>70.16</td><td>+5.16</td><td>64.13</td><td>−0.87</td><td>平台核心区，30 min 表偏高约 5 个百分点</td></tr><tr><td>3.28</td><td>80.00</td><td>81.66</td><td>+1.66</td><td>79.50</td><td>−0.50</td><td>平台末端，斜率开始变大</td></tr><tr><td>3.32</td><td>90.00</td><td>90.70</td><td>+0.70</td><td>89.84</td><td>−0.16</td><td>上膝部，电压陡升</td></tr><tr><td>3.38</td><td>95.00</td><td>95.33</td><td>+0.33</td><td>94.90</td><td>−0.10</td><td>满充膝部，斜率最大</td></tr></tbody></table></div><h2 id="上线前的检查清单" tabindex="-1">上线前的检查清单 <a class="header-anchor" href="#上线前的检查清单" aria-label="Permalink to &quot;上线前的检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先算斜率预算：</strong>用实测曲线标出平台区最小斜率，按目标 SOC 误差反推允许的电压残差；斜率小于 2 mV/% 的区段要单独标记。</li><li><strong>检查静置末段：</strong>每个采集点都保存末段 10 min 斜率与外推残差；不达标的点不得进入拟合，除非延长静置后复测。</li><li><strong>检查支路：</strong>充、放两支分别建表；如果只建一支，在表中写明适用方向，并在状态机里限制反向使用。</li><li><strong>检查温度：</strong>每个工作温度边界都有对应表或插值依据；换温后电芯到温才采样，记录箱温/NTC/热电偶。</li><li><strong>检查独立验证：</strong>用不参与拟合的 2%–2.5% 网格点计算 SOC 误差，分别报告全段、平台区、膝部的最大值与 P95。</li><li><strong>检查反查边界：</strong>0% 与 100% 外不外推；电压低于下限或高于上限时返回饱和值并置标记，不静默回绕。</li><li><strong>检查版本与元数据：</strong>表文件带 doc/rev、电芯批次、温度、支路、静置判据与生成脚本版本；改化学体系或换供应商必须换表。</li><li><strong>检查带载使用：</strong>确认固件只在静置或低电流条件下用该表做锚点；带载电压走阻抗补偿，不直接查静置表。</li></ol><div class="callout tip"><div class="callout-title">给评审的一句追问</div><p> “这张表的平台区最小斜率是多少？对应允许多少 mV 残差？你们实际静置到多少？”如果三个数对不上，先别讨论算法。把这三个数写进表征报告，比再多一张 R² 图都管用。 </p></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · 电芯厂 OCV/SOC 表征报告与规格书：</strong>OCV 曲线、温度系数、滞回与静置条件以电芯供应商当期受控文件为准；本页不引用具体型号参数，Demo 中的曲线是构造的，不对应任何电芯。</li><li><strong>A 级 · IEC 61960-3:2017：</strong><em>Secondary cells and batteries containing alkaline or other non-acid electrolytes — Secondary lithium cells and batteries for portable applications — Part 3: Prismatic and cylindrical lithium secondary cells and batteries made from them</em>。用于容量、充放电与测试条件的工程参照；具体条款以 IEC 最新版本为准。</li><li><strong>B 级 · G. L. Plett，<em>Battery Management Systems, Volume II: Equivalent-Circuit Methods</em>，Artech House，2015：</strong>OCV、滞回与弛豫的等效电路建模；用于解释静置模型与残差，不替代电芯实测。</li><li><strong>B 级 · TI 电量计数据手册与应用笔记（bq34z100-G1、bq27z561 等，ti.com 当前版本）：</strong>OCV 表、化学 ID 与学习机制的工程背景；具体寄存器、命令与参数以对应器件文档为准。</li><li><strong>C 级 · F. N. Fritsch 与 R. E. Carlson，<em>Monotone Piecewise Cubic Interpolation</em>，SIAM Journal on Numerical Analysis，17(2)，1980：</strong>PCHIP 斜率限制与保形插值的数学来源；Demo 为便于复现采用了端点割线简化。</li><li><strong>C 级 · JEDEC JESD22-A104（Temperature Cycling）：</strong>温度循环试验方法的背景参照；用于理解温度切换与浸泡，不用于推导 OCV 温度系数。</li><li><strong>D 级 · 本页 Demo 与算例：</strong>曲线、时间常数、滞回、噪声与判据均为构造/仿真，用于演示误差传播；平台区约 5 个百分点的偏差和 18.2 mV 支路差是构造条件下的计算结果，不能当作任何具体电芯的实测结论。</li></ol><p> 边界：本页只讲 OCV 表的采集、拟合、反查与验收，不展开阻抗谱、带载电压补偿与 SOC 观测器算法；需要动态补偿时，接着读<a href="/gauge/01-foundation/ocv-and-impedance.html">《OCV 与阻抗》</a>和<a href="/gauge/02-algorithms/ocv-soc.html">《OCV-SOC 查表法》</a>；要把 OCV 锚点与库仑积分、卡尔曼滤波结合，见<a href="/gauge/02-algorithms/ekf-soc-estimation.html">《扩展卡尔曼滤波 SOC 估计》</a>；产线如何验收这种表，见<a href="/gauge/06-validation/production-cpk-yield.html">《产线校准数据与 CPK》</a>。 </p><p> 本页核对截至 2026-12；IEC、JEDEC、电芯厂与器件厂商文档都可能换版或更新勘误，具体条款、参数与操作以官方最新文档为准。Demo 脚本仅依赖 Python 3 标准库，已在编写环境实跑；换用真实数据时请保留原始静置曲线与判据日志，便于复算与追责。 </p>`,46)])])}const h=n(e,[["render",r]]);export{C as __pageData,h as default};
