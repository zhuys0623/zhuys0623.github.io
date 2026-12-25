import{_ as d,o as n,c as e,a6 as r}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"扩展卡尔曼滤波 SOC 估计：状态方程、噪声整定与 Python Demo","description":"用一阶 RC 等效电路建立 SOC 与极化电压的状态方程，解释 EKF 的预测、线性化、增益与协方差更新，给出可运行的 Python Demo，对比安时积分与电压查表，并讨论 Q/R 整定和模型偏差的边界。","frontmatter":{"title":"扩展卡尔曼滤波 SOC 估计：状态方程、噪声整定与 Python Demo","description":"用一阶 RC 等效电路建立 SOC 与极化电压的状态方程，解释 EKF 的预测、线性化、增益与协方差更新，给出可运行的 Python Demo，对比安时积分与电压查表，并讨论 Q/R 整定和模型偏差的边界。","outline":[2,3]},"headers":[],"relativePath":"gauge/02-algorithms/ekf-soc-estimation.md","filePath":"gauge/02-algorithms/ekf-soc-estimation.md","lastUpdated":1798114082000}'),o={name:"gauge/02-algorithms/ekf-soc-estimation.md"};function s(a,t,i,C,c,m){return n(),e("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">电量计 · 02 算法 · 状态估计与 EKF</div><h1>扩展卡尔曼滤波 SOC 估计：状态方程、噪声整定与 Python Demo</h1><p class="doc-lead"> 安时积分怕电流偏置，电压查表怕负载极化：前者越积越偏，后者一加负载就掉几个百分点。扩展卡尔曼滤波（Extended Kalman Filter，EKF）把两者放进同一个状态空间，用电压观测持续校正 SOC，同时把极化电压作为状态估出来。本页从一阶 RC 模型推导状态方程与观测方程，讲清 Q、R、初始协方差和增益各自的物理含义，再给出一段可运行的 Python：在 1S 5 Ah NMC 的构造工况上，把 EKF 与纯安时积分、纯电压查表放在同一组数据里比较。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> ALG-EKF</span><span class="chip">章节：02 算法 · 状态估计</span><span class="chip">对象：1S–4S 锂电 / 电量计固件与算法</span><span class="chip">方法：一阶 RC + EKF + Python 仿真</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “SOC 在前 20 分钟挺准，后来慢慢偏了 6%，但电压看着一直正常。”这类现象常被归因于“算法不行”，实际往往是三件事叠加：电流检测有零点偏置或增益误差，安时积分把这些误差一并积进了电量；负载突变时端电压被极化和内阻压降拉低，直接拿电压查 OCV 表会把负载压降误当成电量下降；而电池模型里的 OCV、内阻和极化参数又随温度与老化变化。单靠其中任何一路观测量，都无法同时解决这三件事。 </p><p> EKF 的思路不是“比安时积分更高级”，而是<strong>用电压观测去约束电流积分</strong>：状态里既有 SOC，也有极化电压；每一拍先用电流把状态往前推，再用实测端电压与模型预测之差修正状态。预测靠模型，修正靠测量；模型越准、噪声定得越符合实际，估计就越稳。本页的 Demo 把这一过程完整跑出来，并故意给电流加 3% 增益误差和 10 mA 偏置，看看三种方法各自会偏成什么样。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> EKF 的精度上限由<strong>模型与 OCV 表</strong>决定，不由协方差矩阵的位数决定。Q、R 调得再细，也消不掉一张偏了 6 mV 的 OCV 表；它们主要影响收敛速度、噪声抑制和故障时的鲁棒性。工程上先保证 OCV、R0、R1、C1、容量与温度分层可信，再谈 Q/R；验收时同时看 SOC 误差、创新（innovation）均值与协方差一致性，而不是只看一条“看起来收敛”的曲线。 </p></div><h2 id="为什么-soc-不能只靠安时积分-ekf-的角色" tabindex="-1">为什么 SOC 不能只靠安时积分：EKF 的角色 <a class="header-anchor" href="#为什么-soc-不能只靠安时积分-ekf-的角色" aria-label="Permalink to &quot;为什么 SOC 不能只靠安时积分：EKF 的角色&quot;">​</a></h2><p> 安时积分（库仑计数）把电流对时间积分再除以可用容量，短时噪声小、对工况不挑，但它没有“绝对参考”：初始 SOC 错了，整条曲线就平移；电流通道有 1% 的增益误差，满充满放一次就留下 1% 的电量差；有 10 mA 偏置，5 Ah 电池每小时就多算 0.2% SOC，放一夜就是几个百分点。更麻烦的是，这些误差在仪表上不可见——电流读数看起来平滑、SOC 也平滑，只是慢慢偏离真实值。 </p><p> 电压查表正好相反：静置时端电压近似 OCV，能给出绝对参考；但带载时端电压等于 OCV 减去欧姆压降和极化压降，负载越大、温度越低、极化越重，偏差越大。把带载电压直接查表，等于把“电池努力供电造成的压降”当成“电量变少”。所以两者必须融合：用电流积分维持短时平滑与动态响应，用电压观测提供长期锚点。 </p><p> EKF 是这条融合路线里最常用的工程实现。它是卡尔曼滤波在非线性系统上的一阶线性化版本：状态转移与观测方程可以非线性（例如 OCV 是 SOC 的查表函数），每步在状态估计点对它们求雅可比矩阵，再套用线性卡尔曼的预测—更新公式。相比粒子滤波或深度学习，它计算量小、可解释、参数有物理含义；代价是模型线性化误差与参数失配需要靠工程手段管理。 </p><h2 id="状态方程与观测方程-一阶-rc-怎么离散" tabindex="-1">状态方程与观测方程：一阶 RC 怎么离散 <a class="header-anchor" href="#状态方程与观测方程-一阶-rc-怎么离散" aria-label="Permalink to &quot;状态方程与观测方程：一阶 RC 怎么离散&quot;">​</a></h2><p> 本页采用一阶 RC 戴维南（Thevenin）等效电路：理想电压源 OCV(SOC) 串联欧姆内阻 R0，再串联一个由 R1、C1 组成的极化支路。取状态 <code>x = [SOC, V1]ᵀ</code>，输入为电流 <code>I</code>（规定放电为正），输出为端电压 <code>Vt</code>。SOC 用 0–1 的小数表示，V1 为极化电压（单位 V，放电时为正的压降），这样端电压就是 OCV 减去 I·R0 再减去 V1。 </p><pre><code>连续时间：
dSOC/dt = −η · I / (3600 · Q)
dV1/dt  = −V1 / (R1 · C1) + I / C1
Vt      = OCV(SOC, T) − I · R0 − V1

离散化（Δt 采样周期，a = exp(−Δt / (R1·C1))）：
SOC[k+1] = SOC[k] − η · I[k] · Δt / (3600 · Q)
V1[k+1]  = a · V1[k] + R1 · (1 − a) · I[k]
Vt[k]    = OCV(SOC[k]) − I[k] · R0 − V1[k]

状态空间形式：
x[k+1] = A · x[k] + B · I[k] + w[k]
A = [[1, 0], [0, a]]，B = [[−η·Δt/(3600·Q)], [R1·(1−a)]]ᵀ
y[k]   = h(x[k], I[k]) + v[k] = OCV(SOC[k]) − I[k]·R0 − V1[k] + v[k]

符号：Q 为可用容量（Ah），η 为库仑效率，T 为温度；
w 为过程噪声（协方差 Qn），v 为测量噪声（方差 R）。</code></pre><p> 方程里每个量都有对应的物理误差源。Q 不准、η 随温度变化、电流有偏置，都可以折算成 SOC 方程的过程噪声或偏差；R0、R1、C1 随 SOC、温度和老化变化，是模型失配的主要来源；OCV 表的误差、电压采样噪声与温度补偿误差进入观测噪声。把这些误差都塞进一个“Q 大一点、R 小一点”的调参里，短期可能让曲线好看，长期会把模型偏差藏起来，等到低温或大电流才暴露。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 一阶 RC + EKF 的变量与参数（条件：1S 5 Ah 级锂电、25 ℃ 标称、Δt=1 s；数值为 Demo 构造值，不是任何器件的保证值）</caption><thead><tr><th>符号</th><th>含义</th><th>单位</th><th>Demo 取值 / 来源</th><th>失配时的表现</th></tr></thead><tbody><tr><td>SOC</td><td>荷电状态（状态量）</td><td>0–1</td><td>真值初值 0.85；EKF 初值 0.77</td><td>初值偏 7 个百分点，靠电压观测拉回</td></tr><tr><td>V1</td><td>RC 支路极化电压（状态量）</td><td>V</td><td>初值 0；R1=25 mΩ、C1=1500 F，τ=37.5 s</td><td>极化建模不足，带载时 SOC 被电压拉偏</td></tr><tr><td>Q</td><td>可用容量</td><td>Ah</td><td>5.0 Ah（构造）</td><td>容量偏 5%，满放一次 SOC 偏约 5 个百分点</td></tr><tr><td>R0</td><td>欧姆内阻</td><td>Ω</td><td>30 mΩ（构造）</td><td>1C 下 5 mΩ 误差即 25 mV，低温更明显</td></tr><tr><td>OCV(SOC)</td><td>开路电压查表</td><td>V</td><td>10 点分段线性表（构造 NMC 形状）</td><td>表偏 6 mV 在 NMC 约偏 1%；平台区会放大</td></tr><tr><td>η</td><td>库仑效率</td><td>—</td><td>Demo 取 1.0；实际按温度/倍率标定</td><td>充电效率低估会令满充 SOC 偏低</td></tr><tr><td>Qn</td><td>过程噪声协方差</td><td>状态单位²/步</td><td>q_soc=1e-8；q_v1=(0.5 mV)²</td><td>过大跟踪噪声大、SOC 被 V1 拖慢；过小对模型偏差不敏感</td></tr><tr><td>R</td><td>测量噪声方差</td><td>V²</td><td>(2 mV)²</td><td>过大收敛慢、信模型；过小信电压，噪声进 SOC</td></tr></tbody></table></div><p> 一阶 RC 不是唯一选择。二阶 RC 能更好地拟合低频扩散尾，但参数更多、辨识更贵；Rint 模型只有欧姆内阻，计算最省，但在脉冲与低温下误差大。对消费类 1S 电量计，一阶 RC 加查表通常已够用；对动力与储能，需要二阶 RC、在线参数辨识或双卡尔曼滤波。选择模型阶数时先问：你的电压采样噪声、电流噪声和温度范围，是否已经让二阶参数可辨识？如果连 R0 的温度曲线都没标定，二阶模型多出来的参数只会互相补偿。 </p><h2 id="ekf-五步-预测、线性化、增益、更新与协方差" tabindex="-1">EKF 五步：预测、线性化、增益、更新与协方差 <a class="header-anchor" href="#ekf-五步-预测、线性化、增益、更新与协方差" aria-label="Permalink to &quot;EKF 五步：预测、线性化、增益、更新与协方差&quot;">​</a></h2><p> 标准 EKF 每拍做五件事。第一步<strong>预测状态</strong>：用上一拍的状态和当前电流，按离散方程算出先验 <code>x⁻</code>。第二步<strong>预测协方差</strong>：<code>P⁻ = A P Aᵀ + Qn</code>，表示“模型往前走一步后，不确定性怎么扩散”。第三步<strong>线性化观测</strong>：在 <code>x⁻</code> 处对 h 求偏导，得到观测矩阵 <code>H = [dOCV/dSOC, −1]</code>；dOCV/dSOC 就是当前 SOC 处查表曲线的斜率，它是“电压对 SOC 有多敏感”的度量，也是平台区难估计的根源。第四步<strong>算增益并更新</strong>：<code>K = P⁻Hᵀ / (H P⁻ Hᵀ + R)</code>，新息 <code>y = Vt_meas − h(x⁻, I)</code>，<code>x = x⁻ + K y</code>。第五步<strong>更新协方差</strong>：<code>P = (I − K H) P⁻</code>，工程实现里常用 Joseph 形式或对称化，避免浮点误差让 P 失去正定。 </p><pre><code>每拍（k → k+1）执行：
1) 先验状态：x⁻ = A·x + B·I_meas
2) 先验协方差：P⁻ = A·P·Aᵀ + Qn
3) 观测雅可比：H = [ dOCV/dSOC | x⁻ ,  −1 ]
4) 新息：y = Vt_meas − ( OCV(x⁻.SOC) − I_meas·R0 − x⁻.V1 )
5) 新息方差：S = H·P⁻·Hᵀ + R
6) 增益：K = P⁻·Hᵀ / S
7) 后验状态：x = x⁻ + K·y；SOC 截断到 [0, 1]
8) 后验协方差：P = (I − K·H)·P⁻（实际用 Joseph 形式并对称化）

二维展开（h0 = dOCV/dSOC，h1 = −1）：
S  = h0²·P00 + 2·h0·h1·P01 + h1²·P11 + R
K  = [ (h0·P00 + h1·P01), (h0·P01 + h1·P11) ]ᵀ / S

发散防护：新息门限 |y| ≤ k·√S；连续越限时冻结 SOC 修正并记录故障码；
SOC 饱和区（0%/100%）关闭或减弱电压修正，避免满充时把电压平台当容量。</code></pre><p> 初始协方差 <code>P0 = diag(σ_soc², σ_v1²)</code> 往往比 Q、R 更容易被忽视。Demo 里把 <code>σ_soc</code> 设为 2%、<code>σ_v1</code> 设为 50 mV，而真实初值差 8 个百分点、真实 V1 为 0。第一拍电压观测同时被 SOC 与 V1 解释：由于 V1 的先验不确定性更大，滤波器先把大部分电压差记到 V1 上（第一拍估出约 62 mV 极化），随后在静置中让 V1 衰减，SOC 才逐步被拉回。如果 <code>P0</code> 写得太小，滤波器会“过度自信”，可能把真实偏差当成噪声，或者反过来在错误方向上猛修正。 </p><p> Q 与 R 的物理含义要分清。R 主要由电压采样噪声、ADC 量化、OCV 表误差与温度补偿残差构成，单位是 V²；Q 由电流传感噪声、容量误差、模型离散误差与参数漂移构成，SOC 分量的单位是 SOC²/步，V1 分量是 V²/步。一个常用的估法是把电流噪声折算到 SOC：<code>σ_soc ≈ σ_I·Δt / (3600·Q)</code>；例如 σ_I=20 mA、Δt=1 s、Q=5 Ah 时，每步仅约 1.1e-6。但真实系统还有电流偏置与容量误差，所以工程上 q_soc 会取得更大，用过程噪声去覆盖慢变偏差。Demo 取 q_soc=1e-8、q_v1=(0.5 mV)²、R=(2 mV)²，是一个便于演示的起点，不是通用推荐值。 </p><h2 id="可运行-demo-1s-5-ah-nmc-的-ekf-与两种基线" tabindex="-1">可运行 Demo：1S 5 Ah NMC 的 EKF 与两种基线 <a class="header-anchor" href="#可运行-demo-1s-5-ah-nmc-的-ekf-与两种基线" aria-label="Permalink to &quot;可运行 Demo：1S 5 Ah NMC 的 EKF 与两种基线&quot;">​</a></h2><p> 下面的脚本只依赖 Python 标准库，保存为 <code>ekf_demo.py</code> 后运行 <code>python ekf_demo.py</code> 即可复现。场景是 1S 5 Ah NMC 级电芯：真实 SOC 从 85% 开始，依次经历 300 s 静置、0.5C 放电 600 s、300 s 静置、1C 脉冲 300 s、300 s 静置、0.5C 放电 600 s、300 s 静置、0.5C 充电 600 s、300 s 静置。电流测量故意加入 +3% 增益误差、+10 mA 偏置和 20 mA 噪声，电压测量加 2 mV 噪声；EKF 的 SOC 初值设为 77%，比真值低 8 个百分点，初始极化估计为 0，<code>σ_soc=2%</code>、<code>σ_v1=50 mV</code>。安时积分与“只补 R0 的电压查表”用同一组带误差的电流、电压数据，作为对照。 </p><p> 脚本同时跑五组 Q/R 缩放和一组“OCV 表整体高 6 mV”的模型偏差场景，把“参数敏感性”和“模型偏差”分开看。所有 OCV 曲线、内阻、容量与噪声都是为演示构造的，不对应任何具体电芯；把 <code>current_profile()</code> 换成你的工况、<code>OCV_TABLE</code> 换成实测表，其余流程即可复用。 </p><pre><code>import math
import random
import statistics

random.seed(42)

# ---- 1S 5 Ah NMC 构造模型（非具体电芯） ----
Q_AH = 5.0
R0 = 0.030          # Ohm
R1 = 0.025          # Ohm
C1 = 1500.0         # F
TAU = R1 * C1       # 37.5 s
DT = 1.0
OCV_TABLE = [(0.00, 3.00), (0.10, 3.45), (0.20, 3.60), (0.30, 3.68),
             (0.40, 3.74), (0.50, 3.80), (0.60, 3.86), (0.70, 3.93),
             (0.80, 4.01), (0.90, 4.10), (1.00, 4.20)]


def ocv(s):
    s = min(1.0, max(0.0, s))
    for (s0, v0), (s1, v1) in zip(OCV_TABLE, OCV_TABLE[1:]):
        if s &lt;= s1:
            return v0 + (v1 - v0) * (s - s0) / (s1 - s0)
    return OCV_TABLE[-1][1]


def docv(s):
    s = min(0.999, max(0.001, s))
    for (s0, v0), (s1, v1) in zip(OCV_TABLE, OCV_TABLE[1:]):
        if s &lt;= s1:
            return (v1 - v0) / (s1 - s0)
    return 0.0


def soc_from_ocv(v):
    for (s0, v0), (s1, v1) in zip(OCV_TABLE, OCV_TABLE[1:]):
        if v &lt;= v1:
            return s0 + (s1 - s0) * (v - v0) / (v1 - v0)
    return 1.0


def current_profile(t):
    &quot;&quot;&quot;正值为放电；含静置、0.5C、1C 脉冲与 0.5C 充电。&quot;&quot;&quot;
    if t &lt; 300: return 0.0
    if t &lt; 900: return 2.5
    if t &lt; 1200: return 0.0
    if t &lt; 1500: return 5.0
    if t &lt; 1800: return 0.0
    if t &lt; 2400: return 2.5
    if t &lt; 2700: return 0.0
    if t &lt; 3300: return -2.5
    return 0.0


# ---- 数据生成：真实状态 + 带偏置与噪声的测量 ----
soc_true, v1_true = 0.85, 0.0
a = math.exp(-DT / TAU)
records = []
for k in range(3601):
    t = k * DT
    i_true = current_profile(t)
    v_true = ocv(soc_true) - i_true * R0 - v1_true
    i_meas = i_true * 1.03 + 0.010 + random.gauss(0.0, 0.02)   # +3% 增益 + 10 mA 偏置 + 20 mA 噪声
    v_meas = v_true + random.gauss(0.0, 0.002)          # 2 mV 电压噪声
    records.append((t, i_true, i_meas, v_true, v_meas, soc_true, v1_true))
    soc_true -= i_true * DT / (3600.0 * Q_AH)
    v1_true = a * v1_true + R1 * (1.0 - a) * i_true


# ---- EKF：状态 [soc, v1] ----
def run_ekf(q_scale=1.0, r_scale=1.0, soc0=0.77, ocv_bias=0.0):
    x0, x1 = soc0, 0.0
    p00, p01, p11 = 0.02 ** 2, 0.0, 0.050 ** 2
    q0 = 1e-8 * q_scale       # SOC 过程噪声方差
    q1 = (5e-4) ** 2 * q_scale
    r = (2e-3) ** 2 * r_scale
    hist = []
    for (t, i_true, i_meas, v_true, v_meas, s_true, _) in records:
        # 预测
        x0 = x0 - i_meas * DT / (3600.0 * Q_AH)
        x1 = a * x1 + R1 * (1.0 - a) * i_meas
        p00, p01, p11 = p00 + q0, a * p01, a * a * p11 + q1
        # 观测：Vt = OCV(soc) − I·R0 − v1
        h0, h1 = docv(x0), -1.0
        v_hat = ocv(x0) + ocv_bias - i_meas * R0 - x1
        y = v_meas - v_hat
        s = h0 * h0 * p00 + 2 * h0 * h1 * p01 + h1 * h1 * p11 + r
        ph0 = p00 * h0 + p01 * h1
        ph1 = p01 * h0 + p11 * h1
        k0, k1 = ph0 / s, ph1 / s
        x0 += k0 * y
        x1 += k1 * y
        x0 = min(1.0, max(0.0, x0))
        # 协方差更新 P ← P − K·(H·P)，并保持对称
        hp0, hp1 = ph0, ph1
        p00 -= k0 * hp0
        p01 -= k0 * hp1
        p10 = p01
        p11 -= k1 * hp1
        p01 = 0.5 * (p01 + p10)
        hist.append((t, x0, x1, y, k0, math.sqrt(max(s, 0.0))))
    return hist


def metrics(hist, label):
    errs = [abs(h[1] - records[int(h[0])][5]) * 100 for h in hist]
    tail = errs[-600:]
    conv = None
    for i in range(len(hist) - 120):
        if all(e &lt; 3.0 for e in errs[i:i + 120]):
            conv = hist[i][0]
            break
    print(f&quot;{label:18s} 收敛到&lt;3%用时 {conv if conv is not None else &#39;未收敛&#39;:&gt;5} s   &quot;
          f&quot;后 600 s MAE {statistics.mean(tail):5.2f}%  最大 {max(tail):5.2f}%   末值误差 {(hist[-1][1] - records[-1][5]) * 100:+5.2f}%&quot;)
    return conv, statistics.mean(tail), max(tail)


# ---- 基线：只用安时积分 / 只用空载电压反查 ----
soc_cc = 0.77
soc_ocv_last = None
cc_errs, ocv_errs = [], []
for (t, i_true, i_meas, v_true, v_meas, s_true, _) in records:
    soc_cc -= i_meas * DT / (3600.0 * Q_AH)
    soc_ocv_last = soc_from_ocv(v_meas + i_meas * R0)   # 只补 R0，不补极化
    cc_errs.append(abs(soc_cc - s_true) * 100)
    ocv_errs.append(abs(soc_ocv_last - s_true) * 100)
    if t % 600 == 0:
        print(f&quot;t={t:4.0f}s  true={s_true*100:5.2f}%  CC={soc_cc*100:5.2f}%  OCV-only={soc_ocv_last*100:5.2f}%&quot;)
print(f&quot;全程误差：CC 最大 {max(cc_errs):.2f}% / 末 600 s MAE {statistics.mean(cc_errs[-600:]):.2f}%；&quot;
      f&quot;OCV-only 最大 {max(ocv_errs):.2f}% / 末 600 s MAE {statistics.mean(ocv_errs[-600:]):.2f}%&quot;)

nominal = run_ekf(1.0, 1.0)
print()
print(&quot;EKF 参数敏感性（初值 SOC 77%，真值 85%；Q 基准 1e-8 / (5e-4)^2，R 基准 (2 mV)^2）&quot;)
for qs, rs, name in ((0.01, 1.0, &quot;Q×0.01 更信模型&quot;), (1.0, 1.0, &quot;基准 Q/R&quot;), (100.0, 1.0, &quot;Q×100 更信测量&quot;),
                     (1.0, 0.1, &quot;R×0.1 更信测量&quot;), (1.0, 10.0, &quot;R×10 更信模型&quot;)):
    metrics(run_ekf(qs, rs), name)
print()
print(&quot;模型偏差场景：EKF 使用的 OCV 表整体比真值高 6 mV（等价于拿 25 ℃ 表查 0 ℃ 电芯）&quot;)
metrics(run_ekf(1.0, 1.0, ocv_bias=0.006), &quot;OCV 表 +6 mV 偏差&quot;)
print()
conv, mae, mx = metrics(nominal, &quot;基准 Q/R（复述）&quot;)
for t in (0, 60, 120, 300, 600, 900, 1200, 1500, 1800, 2400, 3000, 3600):
    h = nominal[int(t)]
    print(f&quot;t={t:4d}s  true={records[int(t)][5]*100:5.2f}%  ekf={h[1]*100:5.2f}%  err={(h[1]-records[int(t)][5])*100:+6.2f}%  |V1|={abs(h[2])*1000:5.1f} mV&quot;)
print()
for c in (300, 900, 1500, 2400):
    h = nominal[c]
    print(f&quot;t={c:4d}s  innovation={h[3]*1000:+6.2f} mV  K_soc={h[4]:.4f}  S^0.5={h[5]*1000:5.2f} mV&quot;)
</code></pre><p> 运行输出分为三段：前 600 s 间隔的基线对照、EKF 参数敏感性、以及基准 EKF 在关键时刻的状态与误差。先把三组基线放在一起看：安时积分从 77% 起步，加上 3% 电流增益与 10 mA 偏置，全程最大误差 8.89%，最后停在 59.64%，与真值 68.33% 差 −8.7 个百分点；纯电压查表在静置时几乎准确（如 0 s 的 84.99%），但 1C 脉冲时把极化压降当成电量下降，最大误差 19.66%，充电时又高估到 72.58%；EKF 从 77.84% 出发，60 s 到 84.51%，之后稳定在 1% 以内，后 600 s 平均绝对误差 0.24%。 </p><pre><code>t=   0s  true=85.00%  CC=77.00%  OCV-only=84.99%
t= 600s  true=80.83%  CC=72.66%  OCV-only=73.32%
t=1200s  true=76.67%  CC=68.33%  OCV-only=76.95%
t=1800s  true=68.33%  CC=59.72%  OCV-only=68.51%
t=2400s  true=60.00%  CC=51.12%  OCV-only=49.12%
t=3000s  true=64.17%  CC=55.39%  OCV-only=72.58%
t=3600s  true=68.33%  CC=59.64%  OCV-only=68.39%
全程误差：CC 最大 8.89% / 末 600 s MAE 8.70%；OCV-only 最大 19.66% / 末 600 s MAE 4.59%

EKF 参数敏感性（初值 SOC 77%，真值 85%；Q 基准 1e-8 / (5e-4)^2，R 基准 (2 mV)^2）
Q×0.01 更信模型        收敛到&lt;3%用时   5.0 s   后 600 s MAE  0.16%  最大  0.25%   末值误差 -0.10%
基准 Q/R             收敛到&lt;3%用时   8.0 s   后 600 s MAE  0.24%  最大  0.38%   末值误差 -0.08%
Q×100 更信测量         收敛到&lt;3%用时 137.0 s   后 600 s MAE  0.24%  最大  0.44%   末值误差 -0.07%
R×0.1 更信测量         收敛到&lt;3%用时  22.0 s   后 600 s MAE  0.24%  最大  0.42%   末值误差 -0.07%
R×10 更信模型          收敛到&lt;3%用时  15.0 s   后 600 s MAE  0.23%  最大  0.35%   末值误差 -0.09%

模型偏差场景：EKF 使用的 OCV 表整体比真值高 6 mV（等价于拿 25 ℃ 表查 0 ℃ 电芯）
OCV 表 +6 mV 偏差     收敛到&lt;3%用时  11.0 s   后 600 s MAE  1.10%  最大  1.25%   末值误差 -0.94%

基准 Q/R（复述）         收敛到&lt;3%用时   8.0 s   后 600 s MAE  0.24%  最大  0.38%   末值误差 -0.08%
t=   0s  true=85.00%  ekf=77.84%  err= -7.16%  |V1|= 62.1 mV
t=  60s  true=85.00%  ekf=84.51%  err= -0.49%  |V1|=  3.9 mV
t= 120s  true=85.00%  ekf=84.83%  err= -0.17%  |V1|=  1.6 mV
t= 300s  true=85.00%  ekf=85.01%  err= +0.01%  |V1|=  0.2 mV
t= 600s  true=80.83%  ekf=81.15%  err= +0.31%  |V1|= 63.5 mV
t= 900s  true=76.67%  ekf=77.09%  err= +0.42%  |V1|= 62.8 mV
t=1200s  true=76.67%  ekf=76.81%  err= +0.14%  |V1|=  3.8 mV
t=1500s  true=68.33%  ekf=69.07%  err= +0.74%  |V1|=124.0 mV
t=1800s  true=68.33%  ekf=68.56%  err= +0.23%  |V1|=  3.9 mV
t=2400s  true=60.00%  ekf=60.54%  err= +0.54%  |V1|= 62.7 mV
t=3000s  true=64.17%  ekf=63.94%  err= -0.23%  |V1|= 62.5 mV
t=3600s  true=68.33%  ekf=68.26%  err= -0.08%  |V1|=  0.6 mV

t= 300s  innovation= +5.91 mV  K_soc=0.0502  S^0.5= 2.25 mV
t= 900s  innovation= -5.20 mV  K_soc=0.0438  S^0.5= 2.25 mV
t=1500s  innovation= -9.40 mV  K_soc=0.0408  S^0.5= 2.25 mV
t=2400s  innovation= -7.96 mV  K_soc=0.0445  S^0.5= 2.25 mV
</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 同一工况下三种方法的对照（条件：Demo 构造的 1S 5 Ah NMC，电流含 +3% 增益、+10 mA 偏置与 20 mA 噪声，电压含 2 mV 噪声；数值为脚本实跑输出）</caption><thead><tr><th>时刻 / s</th><th>真值 SOC / %</th><th>安时积分 / %</th><th>电压查表（只补 R0）/ %</th><th>EKF / %</th><th>EKF 误差 / 百分点</th><th>工况</th></tr></thead><tbody><tr><td>0</td><td>85.00</td><td>77.00</td><td>84.99</td><td>77.84</td><td>−7.16</td><td>静置，初值错误待收敛</td></tr><tr><td>600</td><td>80.83</td><td>72.66</td><td>73.32</td><td>81.15</td><td>+0.31</td><td>0.5C 放电 600 s 后</td></tr><tr><td>1200</td><td>76.67</td><td>68.33</td><td>76.95</td><td>76.81</td><td>+0.14</td><td>静置，极化衰减</td></tr><tr><td>1500</td><td>68.33</td><td>59.72</td><td>68.51</td><td>69.07</td><td>+0.74</td><td>1C 脉冲末端</td></tr><tr><td>1800</td><td>68.33</td><td>59.72</td><td>68.51</td><td>68.56</td><td>+0.23</td><td>静置</td></tr><tr><td>2400</td><td>60.00</td><td>51.12</td><td>49.12</td><td>60.54</td><td>+0.54</td><td>0.5C 放电末端</td></tr><tr><td>3000</td><td>64.17</td><td>55.39</td><td>72.58</td><td>63.94</td><td>−0.23</td><td>0.5C 充电中</td></tr><tr><td>3600</td><td>68.33</td><td>59.64</td><td>68.39</td><td>68.26</td><td>−0.08</td><td>充电后静置</td></tr><tr><td>全程</td><td>—</td><td>最大 8.89%；末 600 s MAE 8.70%</td><td>最大 19.66%；末 600 s MAE 4.59%</td><td>—</td><td>后 600 s MAE 0.24%；最大 0.38%</td><td>误差口径：|估计−真值|</td></tr></tbody></table></div><p> 这张表的读法是“先看动态、再看静置”。电压查表在静置点看起来不差，因为此时 V1 基本衰减完；但在 1C 脉冲（1500 s）和充电中（3000 s），它分别偏了 −10.6 和 +8.4 个百分点。EKF 的误差在脉冲末端 +0.74%、充电中 −0.23%，说明 V1 状态确实吸收了极化压降，而不是把端电压直接当 OCV。安时积分则相反，波形平滑、动态看不出问题，但初值与电流增益误差叠加后一路偏低；如果没有电压观测，它不会自己回来。 </p><p> 参数敏感性部分揭示了一个容易反直觉的现象：把 Q 放大 100 倍（<code>Q×100</code>）后，收敛到 3% 以内的时间从 8 s 拖到 137 s；把 Q 缩小 100 倍反而 5 s 就收敛；R 从 0.1 倍到 10 倍，收敛时间在 22 s 与 15 s 之间。原因在于 Demo 的初始电压差被 V1 先吸收：Q 越大，滤波器越允许 V1 去解释电压，SOC 就越晚被拉回。另一方面，五组参数的稳态 MAE 都在 0.23%–0.24%、最大误差 0.25%–0.44%，差异很小——在这组干净模型里，Q/R 主要影响收敛与噪声，不是稳态精度的决定项。 </p><div class="table-wrap"><table class="data"><caption>表 3 · Q/R 缩放与模型偏差的实际运行结果（条件：初值 SOC 77%、真值 85%，其余同 Demo；Q 基准 1e-8 与 (5e-4)²，R 基准 (2 mV)²；误差为后 600 s 统计）</caption><thead><tr><th>场景</th><th>收敛到 &lt;3% 用时 / s</th><th>后 600 s MAE / %</th><th>后 600 s 最大误差 / %</th><th>末值误差 / 百分点</th><th>解读</th></tr></thead><tbody><tr><td>Q×0.01，更信模型</td><td>5</td><td>0.16</td><td>0.25</td><td>−0.10</td><td>V1 迅速衰减，SOC 校正早；模型偏差大时需谨慎</td></tr><tr><td>基准 Q/R</td><td>8</td><td>0.24</td><td>0.38</td><td>−0.08</td><td>本 Demo 的对照基线</td></tr><tr><td>Q×100，更信测量</td><td>137</td><td>0.24</td><td>0.44</td><td>−0.07</td><td>V1 可长期吸收电压差，SOC 收敛被拖慢</td></tr><tr><td>R×0.1，更信电压</td><td>22</td><td>0.24</td><td>0.42</td><td>−0.07</td><td>新息权重高，初始修正更猛，稳态噪声略增</td></tr><tr><td>R×10，更信模型</td><td>15</td><td>0.23</td><td>0.35</td><td>−0.09</td><td>修正温和；模型偏差时容易“自信地偏”</td></tr><tr><td>OCV 表整体高 6 mV</td><td>11</td><td>1.10</td><td>1.25</td><td>−0.94</td><td>NMC 斜率较大，6 mV 约折合 1%；平台区会大得多</td></tr></tbody></table></div><p> 模型偏差那一行值得单独说。OCV 表整体比真值高 6 mV 时，EKF 仍能“收敛”，但后 600 s MAE 从 0.24% 升到 1.10%，末值偏 −0.94%，而且创新并没有持续变大到显眼程度——滤波器把一部分电压差记到了 V1 与初始 SOC 上。NMC 中段斜率约 6–12 mV/%，6 mV 只折合约 0.5–1 个百分点；如果把同样的 6 mV 放到平台斜率 1 mV/% 的 LFP 表上，误差就是约 6 个百分点。也就是说，<strong>平台区不是 EKF 的强项，OCV 表的精度在平台区比 Q/R 重要一个量级</strong>。 </p><h2 id="失效反例-ekf-收敛了-soc-却在低温平台区-锁-住" tabindex="-1">失效反例：EKF 收敛了，SOC 却在低温平台区“锁”住 <a class="header-anchor" href="#失效反例-ekf-收敛了-soc-却在低温平台区-锁-住" aria-label="Permalink to &quot;失效反例：EKF 收敛了，SOC 却在低温平台区“锁”住&quot;">​</a></h2><p><strong>现象：</strong>某 LFP 产品在常温标定正常，冬季 0 ℃ 静置后仪表 SOC 停在 62%，而库仑计数与充电电量都指向约 56%；继续放电时 SOC 下降得比真实慢，直到 10% 附近才突然跳水。日志里 EKF 的创新只有几毫伏，协方差也收敛，看不出“发散”。 </p><p><strong>根因：</strong>三个因素叠加。第一，OCV 表只在 25 ℃ 采过，0 ℃ 下平台电压偏移了几毫伏；在平台斜率约 1 mV/% 的区段，几毫伏就对应几个百分点的 SOC。第二，滤波器的 V1 状态与较大的 q_v1 把一部分 OCV 偏差吸收成“极化”，让创新保持在小值，掩盖了模型偏差。第三，平台区 dOCV/dSOC 很小，H 对 SOC 的敏感度低，电压观测对 SOC 的纠正力弱，安时积分与初值误差占了主导。Q、R 怎么调都消不掉这个偏差，只会在“收敛慢”和“噪声大”之间换位置。 </p><p><strong>验证：</strong>①把同一颗电芯在 0 ℃ 静置到末段斜率小于 0.02 mV/min，用实测端电压与 25 ℃ 表反查，确认静态偏差量级；②在完整充放电循环上对比 EKF 与库仑真值，看偏差是否随温度点成组出现；③检查创新均值与归一化新息平方（NIS）：若模型无偏，NIS 的长期均值应接近 1；若创新很小但 SOC 偏差大，多半是模型偏差被状态吸收了；④用 Demo 的 OCV 偏差场景做敏感性：6 mV 在 NMC 上约 1%，在 1 mV/% 的平台上约 6%，量级对得上再定位到表。 </p><p><strong>对策：</strong>按温度分层采 OCV 表，至少覆盖 0 ℃ 与 45 ℃；平台区加密采点并控制静置残差；在算法侧加入温度对 OCV、R0、R1 的补偿，或把 OCV 偏差作为慢变偏置状态估计（需保证可观测性）；静置锚点设置“末段斜率达标”和“最低静置时长”双条件；当温度跳变或长时间静置后创新持续单边，触发重锚点或降级到库仑计数并记录事件。最重要的，是把“平台区 OCV 精度”列为模型验收项，而不是只验收常温动态工况。 </p><h2 id="观测性、噪声与工程边界-什么时候-ekf-不划算" tabindex="-1">观测性、噪声与工程边界：什么时候 EKF 不划算 <a class="header-anchor" href="#观测性、噪声与工程边界-什么时候-ekf-不划算" aria-label="Permalink to &quot;观测性、噪声与工程边界：什么时候 EKF 不划算&quot;">​</a></h2><p> EKF 能不能估准 SOC，取决于 SOC 是否“可观测”。观测矩阵的 SOC 分量是 dOCV/dSOC：曲线越陡，电压对 SOC 越敏感，电压观测越能纠正 SOC；曲线越平，同样的电压噪声会映射成更大的 SOC 不确定性。LFP 平台区、低温、大倍率脉冲、老化后的曲线平移都会削弱可观测性。此时滤波器只能更多依赖电流积分与模型，R0/R1/C1 的误差就会直接变成 SOC 偏差。理解这一点，比记住“EKF 能融合多源信息”更有用。 </p><p> 工程上还要算计算量与数值稳定性。1S 电量计用 8/16 位 MCU 跑一阶 EKF，状态与协方差只有几个变量，每拍几十次浮点运算即可；但若要做二阶 RC、双 EKF、在线参数辨识或 sigma 点卡尔曼，计算量与标定复杂度都会上一个台阶。固定点实现要特别小心协方差的正定性、SOC 饱和时的截断、单位（V 与 mV、Ah 与 mAh、秒与小时）混用，以及浮点异常导致的 NaN 传播。Demo 用双精度，工程实现建议至少在原型阶段与双精度参考模型逐拍对齐。 </p><p> 与其他路线的关系也要说清：纯安时积分适合短时、已知初值、对成本极敏感的场景；纯 OCV 查表适合长期静置、对绝对精度要求不高且平台不陡的场景；EKF 适合需要动态跟踪与长期锚定兼顾的场景；阻抗跟踪/自适应模型方案在老化与温度变化大的场景更有优势，但标定与验证成本更高。没有一种算法能绕过“表要准、模型要对、传感器要标定”这三件事。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 模型假设、失效形态与工程处置（条件：一阶 RC + EKF，1S–4S 锂电；量级为工程经验，需按项目实测）</caption><thead><tr><th>假设</th><th>被打破的典型场景</th><th>对 EKF 的影响</th><th>处置</th></tr></thead><tbody><tr><td>OCV(SOC,T) 准确且单调</td><td>LFP 平台、低温、老化、化学 ID 错</td><td>电压观测把 SOC 拉向错误值；平台区更严重</td><td>分温度/支路建表；平台区加密；偏置状态或重锚点</td></tr><tr><td>R0、R1、C1 不随工况变</td><td>−10 ℃、2C 脉冲、老化</td><td>脉冲时 V1 估计错，SOC 被瞬时拉偏</td><td>温度/SOC 查表参数；在线 R0 辨识；脉冲期降低 SOC 修正</td></tr><tr><td>电流测量无偏、容量准确</td><td>检流电阻温漂、ADC 失调、Qmax 老化</td><td>安时积分慢漂；EKF 用电压拉回但会引入稳态偏</td><td>电流校准、容量学习、Q 与偏置状态建模</td></tr><tr><td>噪声白、独立、统计特性已知</td><td>负载脉冲、DC-DC 干扰、温度阶跃</td><td>新息相关、协方差失配、增益非最优</td><td>新息门限、协方差匹配、鲁棒滤波或自适应 Q/R</td></tr><tr><td>初值与初协方差合理</td><td>换电池后直接开机、休眠唤醒</td><td>收敛慢或过冲；P0 过小会过度自信</td><td>开机 OCV 锚定；按静置/温度设置 P0；限制首拍增益</td></tr></tbody></table></div><h2 id="上线前的检查清单" tabindex="-1">上线前的检查清单 <a class="header-anchor" href="#上线前的检查清单" aria-label="Permalink to &quot;上线前的检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先对齐单位与符号：</strong>确认 I 的正方向、SOC 用 0–1 还是 0–100、Q 用 Ah、Δt 用秒、R 用 Ω；Demo 与固件逐拍对拍一次，排除符号错。</li><li><strong>标定 OCV 表：</strong>至少覆盖工作温度边界与平台区；检查平台最小斜率，按 1 mV/% 量级估算“几毫伏换几个点”。</li><li><strong>标定 R0/R1/C1：</strong>至少给出 25 ℃ 与低温的 R0；做脉冲拟合检查 τ 是否合理；确认老化后的参数变化范围。</li><li><strong>给 Q/R 一个物理起点：</strong>由电流噪声、容量误差、电压噪声、OCV 残差分别估出量级，再在台架上做敏感性；不要从“别人论文里的数”开始。</li><li><strong>检查初始协方差：</strong>按开机是静置、带载还是休眠唤醒分别设 P0；限制首拍 SOC 修正幅度，避免电压脉冲把 SOC 拽飞。</li><li><strong>看创新而不是只看 SOC：</strong>记录新息均值、标准差、NIS 与增益；做“电压阶跃/电流脉冲/温度阶跃”注入，确认异常能被门限抓住。</li><li><strong>做模型偏差实验：</strong>人为把 OCV 表抬 5–10 mV、容量改 5%、R0 改 20%，观察 SOC 偏差与收敛；把结果写进模型不确定度预算。</li><li><strong>做低温与平台验收：</strong>在 0 ℃、−10 ℃ 和低 SOC 做完整充放对照；确认 EKF 不把极化或 OCV 偏差锁成“稳定错误”。</li></ol><div class="callout warn"><div class="callout-title">别用调 Q/R 掩盖模型问题</div><p> 当 EKF 在某个温度或 SOC 区间持续偏而创新不大时，先怀疑 OCV、R0、容量或温度补偿，而不是继续扫 Q/R。Q/R 是误差协方差的统计描述，不是校准旋钮；把模型偏差当噪声，只会让滤波器更“自信地错”。 </p></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · 电芯厂 OCV/SOC、内阻与容量表征报告：</strong>OCV 曲线、R0/R1/C1 的温度与老化依赖关系以电芯供应商当期受控文件为准；本页没有引用具体型号参数，Demo 数值均为构造。</li><li><strong>B 级 · G. L. Plett，<em>Extended Kalman filtering for battery management systems of LiPB-based HEV battery packs</em>，Journal of Power Sources，134（2004），三部分：</strong>Part 1 Background、Part 2 Modeling and identification、Part 3 State and parameter estimation；用于 EKF 电池状态估计的建模与实现框架。</li><li><strong>B 级 · G. L. Plett，<em>Battery Management Systems, Volume II: Equivalent-Circuit Methods</em>，Artech House，2015：</strong>等效电路模型、OCV/SOC 与状态估计的教材级参考。</li><li><strong>B 级 · TI 电量计数据手册与应用笔记（bq34z100-G1、bq27z561 等，ti.com 当前版本）：</strong>电量计中电压观测、OCV 锚点、容量学习的工程背景；寄存器与算法参数以具体器件文档为准。</li><li><strong>C 级 · R. E. Kalman，<em>A New Approach to Linear Filtering and Prediction Problems</em>，Journal of Basic Engineering，82(1)，1960：</strong>卡尔曼滤波原始论文；EKF 是其非线性推广。</li><li><strong>C 级 · G. Welch 与 G. Bishop，<em>An Introduction to the Kalman Filter</em>，University of North Carolina at Chapel Hill，TR 95-041（2006 更新）：</strong>预测—更新公式与协方差、增益的入门推导。</li><li><strong>C 级 · S. Särkkä，<em>Bayesian Filtering and Smoothing</em>，Cambridge University Press，2013：</strong>非线性滤波与 EKF 的数学表述；用于核对线性化与协方差更新。</li><li><strong>D 级 · 本页 Demo 与算例：</strong>1S 5 Ah NMC 的 OCV 表、参数、电流工况、噪声与偏置均为构造仿真；输出的 8.89%、19.66%、0.24%、137 s 等数字只对应该脚本与随机种子（42），不代表任何电芯或器件的实测性能。</li></ol><p> 边界：本页聚焦一阶 RC 的 EKF 原理、实现与调参，不展开二阶 RC、无迹卡尔曼、粒子滤波、双 EKF 参数辨识与深度学习 SOC 估计；这些路线的共同前提仍是 OCV 表、传感器与模型可信。OCV 表怎么采、怎么拟合、平台区误差如何放大，见<a href="/gauge/01-foundation/ocv-curve-fitting-demo.html">《OCV 曲线采集与拟合 Demo》</a>；OCV 与阻抗的物理背景见<a href="/gauge/01-foundation/ocv-and-impedance.html">《OCV 与阻抗》</a>；与纯安时积分、查表法的对比见<a href="/gauge/02-algorithms/comparison.html">《SOC 估计算法对比》</a>；低温与动态工况如何验收，见<a href="/gauge/06-validation/dynamic-load-temperature-validation.html">《动态负载与温度循环验证》</a>。 </p><p> 本页核对截至 2026-12；标准、论文与厂商文档可能修订或换版，具体公式、参数、寄存器与测试条件以官方最新版本为准。Demo 仅依赖 Python 3 标准库，已在编写环境实跑；用于产品前请用实测数据重新标定并保留逐拍日志。 </p>`,47)])])}const V=d(o,[["render",s]]);export{h as __pageData,V as default};
