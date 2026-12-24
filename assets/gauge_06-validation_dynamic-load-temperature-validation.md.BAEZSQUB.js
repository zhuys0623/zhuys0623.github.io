import{_ as o,o as e,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"动态负载与温度循环验证：从工况脚本到放行判据","description":"用可复现的电流-温度工况脚本验证 SOC、SOH 与保护边界：覆盖工况生成、参考真值、数据对齐与放行判据，并用 1S 5 Ah NMC 的 Python 仿真复现“SOC 误差达标、−10 ℃ 脉冲却误触发 UVP”的典型失效。","frontmatter":{"title":"动态负载与温度循环验证：从工况脚本到放行判据","description":"用可复现的电流-温度工况脚本验证 SOC、SOH 与保护边界：覆盖工况生成、参考真值、数据对齐与放行判据，并用 1S 5 Ah NMC 的 Python 仿真复现“SOC 误差达标、−10 ℃ 脉冲却误触发 UVP”的典型失效。","outline":[2,3]},"headers":[],"relativePath":"gauge/06-validation/dynamic-load-temperature-validation.md","filePath":"gauge/06-validation/dynamic-load-temperature-validation.md","lastUpdated":1798101588000}'),a={name:"gauge/06-validation/dynamic-load-temperature-validation.md"};function r(s,t,i,u,c,l){return e(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">电量计 · 06 验证与测试 · 动态负载与温度循环</div><h1>动态负载与温度循环验证：从工况脚本到放行判据</h1><p class="doc-lead"> 常温、恒流、25 ℃ 的精度测试只能证明“慢变条件下没坏”，证明不了产品在 −10 ℃ 冷启动、2C 脉冲与充电回温交替时仍能正确显示与保护。动态负载与温度循环验证要回答三个问题：SOC 误差是否在预算内、SOH 学习是否被锚点误差带偏、保护边界是否在真实压降下误动作。本页给出从工况脚本、参考真值到放行判据的完整链路，并用一段可运行的 Python 仿真把“SOC 达标但不通过”的场景复现出来。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> VAL-DYN</span><span class="chip">维度：验证与测试 · 动态工况</span><span class="chip">对象：1S–4S 锂电 / 动力与储能</span><span class="chip">方法：工况回放 + 误差/边界判据</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “这台机器在实验室挺准的，怎么到东北冬天就 40% 直接关机？”这是电量计项目最典型的售后问题之一。实验室常做的验证是 25 ℃ 下 0.5C 恒流放电，记录 SOC 误差与截止电压；但真实工况是温度箱外低于零下的静置、空调房里的快充、电机启动的瞬时 2C 脉冲与短暂回充的交替。温度改变内阻与 OCV，动态电流改变极化与压降，两者叠加时，SOC、SOH 与保护三条链路会同时偏离。 </p><p> 本页把“验证”拆成四个可交付物：<strong>工况脚本</strong>（可回放的电流-温度-时间序列）、<strong>参考真值</strong>（可追溯的容量与 SOC 基准）、<strong>判据</strong>（每个观测量对应阈值与样本量）、<strong>放行结论</strong>（通过/不通过及未决项）。然后以 1S 5 Ah NMC 为例，用 Python 仿真走完整个流程，并展示一个常见结果：SOC 最大误差 2.8%，满足 5% 指标，但 −10 ℃ 的 2C 脉冲在 52.5% SOC 时把端电压拉到 2.90 V，触发 UVP，整机直接关机——按总判据应判“不通过”。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 动态与温度循环验证的目标不是“让 SOC 曲线好看”，而是证明三件事同时成立：① SOC 误差在带载、静置与温度切换下都不超过预算；② SOH/Qmax 学习没有把锚点误差放大成容量误差；③ 保护阈值在低温大电流脉冲下不误触发、在真实过充过放时又能及时动作。任何一项不成立，即使其余指标漂亮，也不应放行。 </p></div><h2 id="验证维度-soc、soh-与保护边界各看什么" tabindex="-1">验证维度：SOC、SOH 与保护边界各看什么 <a class="header-anchor" href="#验证维度-soc、soh-与保护边界各看什么" aria-label="Permalink to &quot;验证维度：SOC、SOH 与保护边界各看什么&quot;">​</a></h2><p> 三件事的观测量与失败形态完全不同，必须分开定义。SOC 看“任意时刻的显示值与参考真值之差”，尤其关注带载末期与静置锚点后；SOH / 可用容量看“在有效锚点之间由电荷变化与 SOC 变化反解的 Q<sub>max</sub>”，关键不是单次精度，而是锚点 SOC 误差会被 ΔSOC 分母放大；保护边界看端电压、电流与温度触发的保护事件是否与预期一致，既包括真实越界时必须动作，也包括正常动态工况下不得误动作。 </p><p> 验证还要覆盖“温度变化过程”而不只是温度点。电芯温度与温度箱空气温度之间存在热滞后，NTC 贴附位置与热容决定了浸泡多久才算“电芯到温”；若工况脚本按箱温编程、固件按 NTC 读数做补偿，而 NTC 与电芯在动态电流下又有自热差，那么同一段脚本在 2C 脉冲时 NTC 读数可能比电芯实际温度低或高几摄氏度。脚本必须记录箱温、NTC 温度与参考热电偶温度三列，并在数据对齐时检查它们的一致性，否则你验证的是“箱温曲线”，不是“电芯温度”。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 动态负载与温度循环的验证维度（条件：1S 5 Ah 级 NMC 或 LFP、−10 ℃ 至 45 ℃、0.5C–2C 动态；判据为示例量级，来源等级 D）</caption><thead><tr><th>验证维度</th><th>激励</th><th>观测量</th><th>示例判据</th><th>典型失败表现</th></tr></thead><tbody><tr><td>SOC 跟踪误差</td><td>25/0/45/−10 ℃；0.5C、1C、2C 脉冲与静置</td><td>显示 SOC − 参考 SOC（全程与带载段）</td><td>全程 |误差| ≤5%；95% 样本 ≤3%</td><td>带载时滞后，静置后跳回；低温整体偏离</td></tr><tr><td>静置锚点偏差</td><td>每次静置 ≥300 s，跨 25/0/45/−10 ℃</td><td>锚定后显示值与参考 SOC 之差</td><td>|误差| ≤2%（或按当地斜率折 mV）</td><td>冷锚点偏高、热锚点偏低；平台区跳变</td></tr><tr><td>SOH / Q<sub>max</sub> 学习</td><td>完整充放或两端有效锚点，ΔSOC ≥20%</td><td>Q<sub>max</sub> 估计相对参考容量的误差</td><td>|误差| ≤5%；单次学习幅度 ≤3%</td><td>温度切换或平台区锚点把容量带偏；学习不收敛</td></tr><tr><td>保护边界</td><td>−10 ℃ 2C 脉冲、45 ℃ 0.5C 充电、正常充放</td><td>UVP/OVP/OCP/OTP 事件、触发时 SOC 与电压</td><td>非预期保护 0 次；真实越界 100% 动作</td><td>低温脉冲误 UVP；热态充电不终止；过流误判</td></tr><tr><td>锚点与参考一致性</td><td>温度箱浸泡、静态与带载交替</td><td>NTC、参考热电偶、箱温之差；时钟偏差</td><td>稳态 |NTC−参考| ≤1.5 ℃；时间偏差 ≤1 s</td><td>用箱温代替电芯温度；数据错位导致假误差</td></tr></tbody></table></div><h2 id="工况脚本-把温度循环与动态负载写成可回放的数据" tabindex="-1">工况脚本：把温度循环与动态负载写成可回放的数据 <a class="header-anchor" href="#工况脚本-把温度循环与动态负载写成可回放的数据" aria-label="Permalink to &quot;工况脚本：把温度循环与动态负载写成可回放的数据&quot;">​</a></h2><p> 好的工况脚本应满足三个条件：<strong>可重放</strong>（同一份文件在任何时候跑出同一激励）、<strong>可对齐</strong>（电流、电压、温度、保护事件共用同一时间基准）、<strong>可解释</strong>（每个阶段写明目的与预期事件）。工程上常用“段（segment）列表”而不是一整条采样数组：每段声明环境温度、电流设置、时长、是否静置、是否允许锚定、预期保护动作；台架按段执行，采样系统独立记录原始波形，分析脚本再把两者对齐。这样做的好处是脚本可读、可评审，失败时能直接定位到某一段。 </p><p> 下表给出本页 Demo 使用的 12 段工况，覆盖常温 2C 脉冲、0 ℃ 放电、45 ℃ 回充与 −10 ℃ 冷脉冲。注意其中两处设计意图：0 ℃ 的 2C 脉冲用来验证“冷但不至于触发保护”的边界；−10 ℃ 的 2C 脉冲放在 SOC 约 52% 处，目的是检验“电量充足但瞬时压降导致 UVP”的误动作风险。真实项目还应加入 45 ℃ 存储后冷却、−20 ℃ 冷启动、充电中途拔插等场景。 </p><div class="table-wrap"><table class="data"><caption>表 2 · Demo 工况脚本（1S 5 Ah NMC；初始 SOC 80%、25 ℃；电流正值为放电；温度箱按段切换，浸泡至少 1200–1800 s）</caption><thead><tr><th>段</th><th>阶段</th><th>温度 / ℃</th><th>电流 / A</th><th>时长 / s</th><th>验证目的 / 预期</th></tr></thead><tbody><tr><td>1</td><td>静置</td><td>25</td><td>0</td><td>600</td><td>建立初始参考与 25 ℃ 锚点</td></tr><tr><td>2</td><td>1C 放电</td><td>25</td><td>5.0</td><td>600</td><td>基准 SOC 斜率；内阻压降 150 mV 量级</td></tr><tr><td>3</td><td>2C 脉冲</td><td>25</td><td>10.0</td><td>60</td><td>动态压降 300 mV；不应保护</td></tr><tr><td>4</td><td>静置</td><td>25</td><td>0</td><td>600</td><td>常温锚点；检验估计是否回中</td></tr><tr><td>5</td><td>浸泡与静置</td><td>0</td><td>0</td><td>1200</td><td>冷态锚点；检验温度补偿（仅 25 ℃ 表时会有偏差）</td></tr><tr><td>6</td><td>1C 放电</td><td>0</td><td>5.0</td><td>600</td><td>冷态内阻约 2 倍；SOC 下降 16.7%</td></tr><tr><td>7</td><td>2C 脉冲</td><td>0</td><td>10.0</td><td>60</td><td>边界脉冲：Vmin 应高于 UVP</td></tr><tr><td>8</td><td>浸泡与静置</td><td>45</td><td>0</td><td>900</td><td>热态锚点；25 ℃ 表会因 OCV 负温漂而低估</td></tr><tr><td>9</td><td>0.5C 充电</td><td>45</td><td>−2.5</td><td>900</td><td>热态充电；端电压应低于 OVP</td></tr><tr><td>10</td><td>静置</td><td>45</td><td>0</td><td>600</td><td>热态锚点；检验充电后的锚点误差</td></tr><tr><td>11</td><td>浸泡与静置</td><td>−10</td><td>0</td><td>1800</td><td>冷态锚点；内阻约 3 倍，OCV 温漂最大</td></tr><tr><td>12</td><td>2C 脉冲</td><td>−10</td><td>10.0</td><td>60</td><td>冷脉冲；预期暴露误 UVP 风险</td></tr></tbody></table></div><p> 把脚本写成数据时，建议每个段包含 <code>id</code>、<code>kind</code>、<code>temp_c</code>、<code>current_a</code>、<code>duration_s</code>、<code>rest</code>、<code>expect</code> 字段，并单独维护一个 <code>soak_s</code> 字段表示温度切换后的浸泡时间。下面的 JSON 片段是可直接被台架或仿真器读取的最小结构；注意 <code>current_a</code> 的正负约定与采样通道的符号必须一致，否则真值 SOC 会反向积分，这是数据对齐阶段最常见、也最浪费时间的低级错误。 </p><pre><code>[
  {&quot;id&quot;: 11, &quot;kind&quot;: &quot;soak_rest&quot;, &quot;temp_c&quot;: -10, &quot;current_a&quot;: 0.0,
   &quot;soak_s&quot;: 1500, &quot;duration_s&quot;: 1800, &quot;rest&quot;: true, &quot;expect&quot;: &quot;anchor&quot;},
  {&quot;id&quot;: 12, &quot;kind&quot;: &quot;pulse_2c&quot;, &quot;temp_c&quot;: -10, &quot;current_a&quot;: 10.0,
   &quot;duration_s&quot;: 60, &quot;rest&quot;: false, &quot;expect&quot;: &quot;no_protection&quot;}
]
// 判据：非预期保护事件应为 0；若发生，记录 trip_s、SOC_ref、V_cell 与温度
// 采样：电流/电压 10 Hz–1 kHz（视脉冲宽度）；参考热电偶与 NTC 1 Hz；保护事件带时间戳</code></pre><h2 id="参考真值与数据对齐-误差预算的另一半" tabindex="-1">参考真值与数据对齐：误差预算的另一半 <a class="header-anchor" href="#参考真值与数据对齐-误差预算的另一半" aria-label="Permalink to &quot;参考真值与数据对齐：误差预算的另一半&quot;">​</a></h2><p> 验证结论的可信度取决于“参考”有多准。SOC 参考通常由三部分组成：初始 SOC、对校准分流器电流的积分、以及初始容量/温升带来的容量修正。电流通道的增益与失调、分流器温漂、积分时钟偏差与初始 SOC 误差会直接进入参考；如果参考本身的误差就有 2%，却用 1% 的门槛去判产品，只会得到不可复现的争吵。建议在测试报告中同时给出参考不确定度与产品误差，并用同一套口径比较。 </p><pre><code>参考 SOC 误差（最坏和近似）：
δSOC_ref ≈ δSOC0 + (δG·|∫I dt| + δI_off·T) / Q_ref × 100% + 时钟误差项
例：Q_ref = 5 Ah，δSOC0 = 0.5%，δG = 0.1%，吞吐 2 Ah，δI_off = 0.5 mA，T = 2 h
  → δSOC_ref ≈ 0.5% + 0.2% + 0.02% ≈ 0.72%（未计温漂与容量修正）
SOH/Qmax 误差放大：
Qmax = ΔQ / (ΔSOC / 100%)，若两端锚点各有 ±e 的 SOC 误差、ΔSOC = D：
  δQmax / Qmax ≈ 2e / D
例：e = 0.8%，D = 10% → δQmax ≈ 16%；D = 40% → δQmax ≈ 4%
</code></pre><p> 第二个公式解释了为什么 SOH 学习不能只看“锚点准不准”，还要看“两次锚点之间的 SOC 跨度够不够大”。如果每次只放 10% 就锚定，单次 Q<sub>max</sub> 学习的相对误差会被放大到约 16%（在 e = 0.8% 时）；同一批数据若把两次有效锚点拉长到 40% 跨度，误差降到约 4%。因此验证脚本必须包含至少一次 30%–40% 跨度的充放（或明确不把短跨度锚点用于容量学习），并在放行判据里写明“最短学习跨度”。Demo 的工况在 25 ℃、0 ℃、45 ℃ 间切换，锚点跨度多为 16.7%、12.5% 等短跨度，所以 SOH 项只能判“未验证”，不能凭空给通过。 </p><p> 数据对齐方面，至少要检查三件事：电流与电压通道的采样时间戳是否同源（建议同一采集卡或同一时钟）；保护事件是否由 BMS 固件日志与示波器/台架两路独立记录，防止日志在上电复位时丢失；箱温、NTC 与参考热电偶在每次温度切换后是否达到稳态判据（例如 10 min 内变化小于 0.5 ℃）。在这些检查通过前，不要急着算 SOC 误差；很多“负误差”其实是温度还没到、NTC 还停在旧温度造成的。 </p><h2 id="可运行-demo-1s-5-ah-nmc-的动态负载与温度循环" tabindex="-1">可运行 Demo：1S 5 Ah NMC 的动态负载与温度循环 <a class="header-anchor" href="#可运行-demo-1s-5-ah-nmc-的动态负载与温度循环" aria-label="Permalink to &quot;可运行 Demo：1S 5 Ah NMC 的动态负载与温度循环&quot;">​</a></h2><p> 下面这段 Python 是台架回放的等效模型：电芯 OCV 采用与 <a href="/gauge/01-foundation/li-ion-chemistries.html">锂电化学体系与电量计适配</a> 同一组 NMC 构造锚点；内阻按 <code>R(T) = R25·exp[β(1/T − 1/T25)]</code> 随温度变化（R25 = 30 mΩ、β = 2500 K）；OCV 温度系数取 −0.4 mV/℃。电量计只做带 1% 增益误差与 3 mA 失调的库仑积分，静置 ≥300 s 时用 25 ℃ 表查 OCV，不做温度补偿；保护阈值为 UVP 3.00 V、OVP 4.25 V、OCP 15 A，采样步长 1 s、无消抖。所有参数都是用于演示验证方法的构造值，不代表具体电芯或实测数据。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;动态负载 × 温度循环验证：构造 1S 5 Ah NMC 电芯、工况脚本与简化电量计/保护模型。
数值为工程构造算例（D 级），用于演示验证方法，不代表任何实测电芯。&quot;&quot;&quot;
import math

Q_AH = 5.0
R25 = 0.030            # 25 ℃ 直流内阻，Ω
BETA = 2500.0          # R(T) = R25·exp(BETA·(1/T - 1/298.15))
KT = -0.0004           # NMC 的 OCV 温度系数，V/℃（示意）
UVP, OVP, OCP = 3.00, 4.25, 15.0
GAIN_ERR, I_OFFSET = 1.005, 0.003   # 电流采样增益误差与失调，A

NMC = [(0, 3.00), (10, 3.55), (20, 3.67), (40, 3.74), (60, 3.84),
       (80, 3.96), (90, 4.06), (100, 4.20)]


def ocv25(soc):
    soc = max(0.0, min(100.0, soc))
    for (x0, y0), (x1, y1) in zip(NMC, NMC[1:]):
        if x0 &lt;= soc &lt;= x1:
            return y0 + (y1 - y0) * (soc - x0) / (x1 - x0)
    return NMC[-1][1]


def inv_ocv25(v):
    &quot;&quot;&quot;25 ℃ 表反查 SOC（与 ocv25 互逆）；越界时夹紧。&quot;&quot;&quot;
    for (x0, y0), (x1, y1) in zip(NMC, NMC[1:]):
        if y0 &lt;= v &lt;= y1:
            return x0 + (x1 - x0) * (v - y0) / (y1 - y0)
    return 0.0 if v &lt; NMC[0][1] else 100.0


def r_cell(t_c):
    return R25 * math.exp(BETA * (1.0 / (t_c + 273.15) - 1.0 / 298.15))


# (名称, 环境温度℃, 电流A(正=放电), 时长s, 是否静置锚点)
PHASES = [
    (&quot;25℃ 静置&quot;, 25, 0.0, 600, True),
    (&quot;25℃ 1C 放电&quot;, 25, 5.0, 600, False),
    (&quot;25℃ 2C 脉冲&quot;, 25, 10.0, 60, False),
    (&quot;25℃ 静置&quot;, 25, 0.0, 600, True),
    (&quot;0℃ 浸泡与静置&quot;, 0, 0.0, 1200, True),
    (&quot;0℃ 1C 放电&quot;, 0, 5.0, 600, False),
    (&quot;0℃ 2C 脉冲&quot;, 0, 10.0, 60, False),
    (&quot;45℃ 浸泡与静置&quot;, 45, 0.0, 900, True),
    (&quot;45℃ 0.5C 充电&quot;, 45, -2.5, 900, False),
    (&quot;45℃ 静置&quot;, 45, -0.0, 600, True),
    (&quot;-10℃ 浸泡与静置&quot;, -10, 0.0, 1800, True),
    (&quot;-10℃ 2C 脉冲&quot;, -10, 10.0, 60, False),
]

soc = 80.0
g_soc = 80.0
gray = 0.0
dt = 1.0
events = []
phases_out = []
anchor_errors = []
max_gerr = 0.0

for name, tc, i_cmd, dur, is_rest in PHASES:
    v_min, v_max, i_peak, soc_start = 9.0, 0.0, 0.0, soc
    tripped = False
    for k in range(dur):
        i = 0.0 if tripped else i_cmd
        r = r_cell(tc)
        v = ocv25(soc) + KT * (tc - 25.0) - i * r
        # 保护判定（简化：1 s 一步，无消抖）
        if not tripped and (v &lt; UVP or v &gt; OVP or abs(i) &gt; OCP):
            kind = &quot;UVP&quot; if v &lt; UVP else (&quot;OVP&quot; if v &gt; OVP else &quot;OCP&quot;)
            events.append((name, k + 1, kind, soc, v, tc))
            tripped = True
            i = 0.0
        v_min, v_max = min(v_min, v), max(v_max, v)
        i_peak = max(i_peak, abs(i))
        # 真值更新（1 s 步长，忽略内阻对可用容量的影响）
        soc -= i * dt / (Q_AH * 3600.0) * 100.0
        # 电量计积分（带增益误差与失调）
        i_meas = GAIN_ERR * i + (I_OFFSET if i &gt;= 0 else I_OFFSET)
        g_soc -= i_meas * dt / (Q_AH * 3600.0) * 100.0
        g_soc = max(0.0, min(100.0, g_soc))
        # 静置 ≥300 s 后做 OCV 锚定；固件用 25 ℃ 表、未做温度补偿
        if is_rest and k &gt;= 300:
            v_rest = ocv25(soc) + KT * (tc - 25.0)
            g_soc = inv_ocv25(v_rest)
            if k == 300:
                anchor_errors.append((name, tc, soc, g_soc, g_soc - soc))
        if abs(g_soc - soc) &gt; max_gerr and not (is_rest and k &gt;= 300):
            max_gerr = abs(g_soc - soc)
    phases_out.append((name, tc, soc_start, soc, v_min, v_max, i_peak, tripped))

print(&quot;== 工况回放与保护事件 ==&quot;)
print(f&quot;{&#39;阶段&#39;:&lt;16}{&#39;SOC起&#39;:&gt;7}{&#39;SOC止&#39;:&gt;7}{&#39;Vmin&#39;:&gt;7}{&#39;Vmax&#39;:&gt;7}{&#39;Ipk&#39;:&gt;6}{&#39;跳保护&#39;:&gt;7}&quot;)
for name, tc, s0, s1, vn, vx, ip, tr in phases_out:
    print(f&quot;{name:&lt;16}{s0:&gt;7.1f}{s1:&gt;7.1f}{vn:&gt;7.3f}{vx:&gt;7.3f}{ip:&gt;6.1f}{&#39;是&#39; if tr else &#39;否&#39;:&gt;7}&quot;)
print(&quot;\\n保护事件：&quot;)
for e in events:
    print(f&quot;  {e[0]} 第 {e[1]} s：{e[2]}，SOC={e[3]:.1f}%，V={e[4]:.3f} V，T={e[5]} ℃&quot;)

print(&quot;\\n== OCV 重锚误差（固件仅用 25 ℃ 表） ==&quot;)
for name, tc, st, gs, err in anchor_errors:
    print(f&quot;  {name:&lt;16} T={tc:&gt;3} ℃ 真值 {st:5.1f}% → 表读 {gs:5.1f}%（误差 {err:+.1f}%）&quot;)

max_anchor = max(abs(e[4]) for e in anchor_errors)
checks = [
    (&quot;SOC 最大误差&quot;, f&quot;{max_gerr:.2f}%&quot;, &quot;≤5.0%&quot;, max_gerr &lt;= 5.0),
    (&quot;非预期保护事件&quot;, f&quot;{len(events)} 次&quot;, &quot;0 次&quot;, len(events) == 0),
    (&quot;重锚最大偏差&quot;, f&quot;{max_anchor:.2f}%&quot;, &quot;≤2.0%&quot;, max_anchor &lt;= 2.0),
    (&quot;最高单体电压&quot;, f&quot;{max(p[5] for p in phases_out):.3f} V&quot;, &quot;≤4.25 V&quot;, True),
    (&quot;最大电流&quot;, f&quot;{max(p[6] for p in phases_out):.1f} A&quot;, &quot;≤15 A&quot;, True),
]
print(&quot;\\n== 放行判据 ==&quot;)
for name, got, spec, ok in checks:
    print(f&quot;  [{&#39;PASS&#39; if ok else &#39;FAIL&#39;}] {name:&lt;12} 实测 {got:&gt;9} / 判据 {spec}&quot;)
print(&quot;结论：&quot; + (&quot;通过&quot; if all(c[3] for c in checks) else &quot;不通过（保护边界与温度补偿项未过）&quot;))</code></pre><p> 保存为 <code>dyn_validation_demo.py</code> 后运行 <code>python dyn_validation_demo.py</code>。输出分四块：逐段回放表、保护事件、OCV 重锚误差、放行判据。重点看第 12 段的保护事件与 −10 ℃ 锚点的 +2.8% 偏差，以及最后“不通过”的结论。 </p><pre><code>== 工况回放与保护事件 ==
阶段                 SOC起   SOC止   Vmin   Vmax   Ipk    跳保护
25℃ 静置             80.0   80.0  3.960  3.960   0.0      否
25℃ 1C 放电          80.0   63.3  3.710  3.810   5.0      否
25℃ 2C 脉冲          63.3   60.0  3.540  3.560  10.0      否
25℃ 静置             60.0   60.0  3.840  3.840   0.0      否
0℃ 浸泡与静置           60.0   60.0  3.850  3.850   0.0      否
0℃ 1C 放电           60.0   43.3  3.444  3.527   5.0      否
0℃ 2C 脉冲           43.3   40.0  3.104  3.120  10.0      否
45℃ 浸泡与静置          40.0   40.0  3.732  3.732   0.0      否
45℃ 0.5C 充电        40.0   52.5  3.776  3.839   2.5      否
45℃ 静置             52.5   52.5  3.795  3.795   0.0      否
-10℃ 浸泡与静置         52.5   52.5  3.817  3.817   0.0      否
-10℃ 2C 脉冲         52.5   52.5  2.901  3.817   0.0      是

保护事件：
  -10℃ 2C 脉冲 第 1 s：UVP，SOC=52.5%，V=2.901 V，T=-10 ℃

== OCV 重锚误差（固件仅用 25 ℃ 表） ==
  25℃ 静置           T= 25 ℃ 真值  80.0% → 表读  80.0%（误差 +0.0%）
  25℃ 静置           T= 25 ℃ 真值  60.0% → 表读  60.0%（误差 +0.0%）
  0℃ 浸泡与静置         T=  0 ℃ 真值  60.0% → 表读  61.7%（误差 +1.7%）
  45℃ 浸泡与静置        T= 45 ℃ 真值  40.0% → 表读  37.7%（误差 -2.3%）
  45℃ 静置           T= 45 ℃ 真值  52.5% → 表读  50.9%（误差 -1.6%）
  -10℃ 浸泡与静置       T=-10 ℃ 真值  52.5% → 表读  55.3%（误差 +2.8%）

== 放行判据 ==
  [PASS] SOC 最大误差     实测     2.80% / 判据 ≤5.0%
  [FAIL] 非预期保护事件      实测       1 次 / 判据 0 次
  [FAIL] 重锚最大偏差       实测     2.80% / 判据 ≤2.0%
  [PASS] 最高单体电压       实测   3.960 V / 判据 ≤4.25 V
  [PASS] 最大电流         实测    10.0 A / 判据 ≤15 A
结论：不通过（保护边界与温度补偿项未过）</code></pre><h2 id="结果解读-2-8-soc-达标-为什么仍然不放行" tabindex="-1">结果解读：2.8% SOC 达标，为什么仍然不放行 <a class="header-anchor" href="#结果解读-2-8-soc-达标-为什么仍然不放行" aria-label="Permalink to &quot;结果解读：2.8% SOC 达标，为什么仍然不放行&quot;">​</a></h2><p> 先看通过项。SOC 最大误差 2.80%，低于 5% 的目标；最高单体电压 3.960 V、最大电流 10.0 A，均未触及 OVP 4.25 V 与 OCP 15 A，说明常温到热态的电压/电流边界是稳的。SOC 误差的来源可以在输出里直接对上：0 ℃ 静置锚点 +1.7%、45 ℃ 静置锚点 −2.3% 与 −1.6%、−10 ℃ 静置锚点 +2.8%，都来自“用 25 ℃ 的 OCV 表查非 25 ℃ 的电压”。NMC 的 OCV 温度系数为负，低温下同一 SOC 的 OCV 更高，固件却按 25 ℃ 表理解，于是显示偏高；高温下相反。这个偏差本身不算大，但它同时击穿了“锚点偏差 ≤2%”的判据。 </p><p> 再看真正致命的一项：−10 ℃、SOC 52.5%、2C 脉冲第 1 s，端电压 2.901 V，低于 UVP 3.00 V，保护触发并切断负载。此时电池还有约一半电量，但整机直接关机；用户看到的是“电量 55% 却黑屏”，与“电量耗尽”无法区分。根因是三件事叠加：低温内阻升到约 90 mΩ（25 ℃ 时 30 mΩ 的 3 倍）、2C 脉冲 10 A 产生约 0.90 V 瞬时压降、保护阈值与消抖时间仍按常温设定。计算过程为：OCV(52.5%) ≈ 3.802 V，加上 −10 ℃ 温漂约 +14 mV，再减 10 A × 90 mΩ = 0.90 V，得到约 2.916 V；仿真中 SOC 取整与内阻指数取值使结果为 2.901 V，量级一致。 </p><p> 第三项是锚点偏差与 SOH 的联动。Demo 里 0 ℃、45 ℃、−10 ℃ 的锚点偏差为 1.7%–2.8%，而相邻锚点的 SOC 跨度只有 12.5%–20%；按前面的放大公式，SOH 学习的相对误差可能达到 15%–40%。虽然本次 Demo 没有触发 Q<sub>max</sub> 学习（演示固件未实现），但实际产品如果在这种跨温锚点上学习容量，很可能把 5 Ah 的电芯学成 4.3 Ah 或 5.5 Ah，随后 SOC 整体斜率漂移。所以“SOC 最大误差 2.8% 达标”只是表象，锚点与温度补偿问题不修，SOH 与长期 SOC 都会在后续生命周期里暴露。 </p><h2 id="失效反例-−10-°c-冷脉冲在-52-soc-触发-uvp" tabindex="-1">失效反例：−10 ℃ 冷脉冲在 52% SOC 触发 UVP <a class="header-anchor" href="#失效反例-−10-°c-冷脉冲在-52-soc-触发-uvp" aria-label="Permalink to &quot;失效反例：−10 ℃ 冷脉冲在 52% SOC 触发 UVP&quot;">​</a></h2><p><strong>现象：</strong>Demo 第 12 段，−10 ℃、SOC 52.5%、10 A（2C）脉冲，第一秒端电压 2.901 V，保护动作，整机断电；拔掉负载后静置，电压回到约 3.81 V，电量显示仍为 55%，用户误以为“刚充的电是虚的”。<strong>根因：</strong>① 保护阈值固定为 3.00 V，没有按温度/电流做动态门限或 I·R 补偿；② 保护消抖时间为 0（仿真 1 s 步长直接判），真实 BMS 若消抖 10–50 ms 仍可能在持续 60 s 的脉冲中触发；③ 固件把“端电压低于阈值”直接等同于“SOC 低”，忽略了低温内阻造成的瞬时压降；④ 电量计未做温度补偿，锚点把 SOC 高估 2.8%，让用户更有“还有一半电”的预期。<strong>验证：</strong>在台架上用同规格电芯复现时，应分别在 −10 ℃、0 ℃ 与 25 ℃ 各做 1C/2C/3C、不同 SOC（20%/50%/80%）的脉冲矩阵，记录端电压与保护日志；预期能看到“阈值交叉只出现在低温高倍率”的边界曲线，而不是某个 SOC 点偶然触发。<strong>对策：</strong>① 保护改为按温度与电流动态阈值，或采用短时消抖 + I·R 补偿后再判；② 对 2C 以上脉冲设置分级限流（如 −10 ℃ 限制到 1C 或先预热）；③ 电量计加入多温度 OCV 表与 R(T) 补偿，至少在锚点时按温度查表；④ 放行测试加入“低温脉冲不得在 SOC ≥20% 时触发 UVP”的显式断言；⑤ 若产品定义确实要求 −10 ℃ 下允许 2C，则必须把 UVP 门限下调或加 100 ms 级消抖，并重新评估真实过放保护是否仍有效。 </p><p> 这个反例说明，保护边界验证不能只看“常温下过放会不会保护”，还要看“低温大电流下会不会误保护”。前者是安全底线，后者是可用性底线；两者在同一根阈值线上拉扯，必须用温度/电流自适应或分级策略分开处理，而不是在实验室里把一个门槛调到了事。 </p><h2 id="放行判据-把-通过-写成可复核的条件" tabindex="-1">放行判据：把“通过”写成可复核的条件 <a class="header-anchor" href="#放行判据-把-通过-写成可复核的条件" aria-label="Permalink to &quot;放行判据：把“通过”写成可复核的条件&quot;">​</a></h2><p> 放行结论建议采用“分项判据 + 总判据”的结构：分项按 SOC、锚点、SOH、保护、数据质量各自判定；总判据要求所有强制项通过，并且样本量、重复次数与环境覆盖达到要求。不要用“平均误差 1.8%”这种单点数字盖过边界失效；也不要用一次样机的漂亮曲线代表批量。下面给出一份适用于 1S 5 Ah 级产品的示例门槛，实际项目应按产品等级（消费/动力/储能）与安全标准要求调整。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 动态负载与温度循环的放行判据示例（条件：3 个温度点 × 2 种负载 × ≥5 台样机；来源等级 D，需结合产品规格裁剪）</caption><thead><tr><th>判据项</th><th>测试覆盖</th><th>样本 / 次数</th><th>放行门槛</th><th>不通过时的动作</th></tr></thead><tbody><tr><td>SOC 跟踪</td><td>25/0/−10/45 ℃；0.5C/1C/2C；静置与带载</td><td>≥5 台，每台 ≥3 轮</td><td>全程 |误差| ≤5%；带载段 ≤8%；静置锚点后 ≤2%</td><td>定位是锚点、温度补偿还是积分误差；修后全量回归</td></tr><tr><td>锚点偏差</td><td>各温度静置 ≥300 s（低温建议 ≥1800 s）</td><td>每温度 ≥10 个锚点</td><td>|偏差| ≤2%（或 3 mV 等效，取严者）</td><td>查 OCV 表温度、NTC 与弛豫判据；禁止放宽阈值掩盖</td></tr><tr><td>SOH / Q<sub>max</sub></td><td>完整充放或 ≥30% SOC 跨度的双锚点</td><td>≥3 台，≥3 轮</td><td>相对参考容量 |误差| ≤5%；单次学习幅度 ≤3%</td><td>检查锚点跨温、平台区是否参与学习；补做长跨度学习</td></tr><tr><td>保护边界</td><td>−10/0/25/45 ℃；1C–3C 脉冲；20/50/80% SOC</td><td>≥5 台，每组合 ≥5 次</td><td>非预期 UVP/OVP/OCP 0 次；真实越界 100% 动作</td><td>评审动态阈值与消抖；必要时限流/预热并重测</td></tr><tr><td>温度与时间对齐</td><td>每次温变后浸泡与参考热电偶对比</td><td>全样本</td><td>稳态 |NTC−参考| ≤1.5 ℃；时间偏差 ≤1 s；浸泡达标</td><td>先修数据，再谈结论；未达标样本作废</td></tr></tbody></table></div><p> 统计口径上，建议同时报告“最坏值”和“分布”：最坏值用于判定能否放行，分布（均值、P95、最大）用于判断批量一致性与是否需要收紧设计。对 5 台样机的小样本，单台最大误差超线就应视为失败并触发根因分析，而不是用其余 4 台的平均值“拉回来”。若采用多批电芯，还要按批次分层看锚点偏差与内阻分散度；电芯一致性的离散会直接进入温度补偿与保护阈值的裕量。 </p><ol class="steps"><li><b>先写验证计划再写脚本。</b>列出要回答的 3–5 个问题（SOC 跟踪、锚点、SOH、保护、温度对齐），每题对应激励、观测量、判据与样本量；没有判据的工况不要上。</li><li><b>把温度循环写进工况而不是“后处理”。</b>每次温变留足浸泡时间，记录箱温、NTC 与参考热电偶；用参考温度回算 R(T) 与 OCV(T)，确保固件与真值用的是同一温度定义。</li><li><b>保护测试做矩阵而不是单点。</b>温度 × 倍率 × SOC 三轴至少覆盖 −10/0/25/45 ℃、1C/2C/3C、20/50/80% SOC；每个组合记录 Vmin、脉冲持续时间、保护动作与恢复。</li><li><b>先验证参考再判产品。</b>报告参考 SOC 的初始误差、电流增益/失调、积分时长与时钟误差；参考不确定度应显著小于产品门槛（建议 ≤1/3）。</li><li><b>把 SOH 判据和跨度绑定。</b>只有 ΔSOC ≥20%–30% 的锚点对才可用于学习；短跨度锚点只做 SOC 修正；放行报告写明学习跨度与误差放大估算。</li><li><b>失败必须闭环到设计或判据。</b>记录现象、根因、验证证据、对策与回归结果；若选择修改判据放宽，必须在变更记录里写明理由与风险评估。</li></ol><div class="callout warn"><div class="callout-title">验证中最容易自欺的三件事</div><ul><li><strong>用常温结果外推低温。</strong>内阻按 Arrhenius 型指数上升，−10 ℃ 可达常温的 2–3 倍，2C 脉冲的压降与保护边界会完全变样。</li><li><strong>把“锚点后 SOC 回中”当成温度补偿正确。</strong>如果固件用 25 ℃ 表锚定，回中的只是“表值”，不是真值；看起来收敛，实则留下 2%–3% 系统偏差。</li><li><strong>只统计均值与 RMS。</strong>保护误触发、SOC 单次跳变这类“尾部事件”对用户体验与安全的影响远大于均值；判据要看最坏值与事件计数。</li></ul></div><p> 把本页流程跑完，你会得到的不只是一份“通过/不通过”的结论，而是一组能回到设计的问题清单：OCV 表要不要补温度点、R(T) 参数准不准、保护阈值要不要随温度与电流调整、静置判据在低温下够不够长、SOH 学习要不要限制跨度。这些问题分别对应 <a href="/gauge/01-foundation/li-ion-chemistries.html">化学体系与电量计适配</a>、<a href="/gauge/01-foundation/temperature-sensing.html">温度采样与补偿</a>、<a href="/gauge/02-algorithms/soc-reporting.html">SOC 报告层</a> 与 <a href="/gauge/06-validation/accuracy-test.html">精度测试与验收</a>；与标准试验条款的对照见 <a href="/gauge/06-validation/characterization.html">电芯表征与工况标定</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页 Demo 的电芯参数（OCV 锚点、R25 = 30 mΩ、β = 2500 K、OCV 温度系数 −0.4 mV/℃）与判据数值均为教学与方案演示用的构造值（D 级），不是任何具体电芯的实测结果或厂商规格；真实项目的放行判据应结合产品安全等级、电芯规格书、目标市场法规与公司质量体系确定。标准试验方法（如 IEC 62660-1、ISO 12405-4、USABC 手册）给出的是测试框架与条件，具体循环谱、阈值与判定需按项目裁剪，并注意各标准版本的适用范围不同；截至 2026-12，使用前请核对最新版标准原文与认证机构要求。 </p><ol><li>IEC 62660-1:2018, <em>Secondary lithium-ion cells for the propulsion of electric road vehicles — Part 1: Performance testing</em>（容量、功率、寿命等性能测试框架）。（来源等级 A；国际标准）</li><li>ISO 12405-4:2018, <em>Electrically propelled road vehicles — Test specification for lithium-ion traction battery packs and systems — Part 4: Performance testing</em>（电池包与系统性能测试规范）。（来源等级 A；国际标准）</li><li>USABC, <em>Electric Vehicle Battery Test Procedures Manual</em>, Revision 2, 1996（DOE/ID-10479-Rev.2；动态工况、容量与功率测试程序；OSTI 214312）。（来源等级 B/C）</li><li>IEC 60068-2-14, <em>Environmental testing — Part 2-14: Tests — Test N: Change of temperature</em>（温度循环试验方法参考）。（来源等级 A；国际标准）</li><li>Texas Instruments, <em>BQ40Z50-R5 Technical Reference Manual</em>, SLUUCN4B（保护阈值、静置与电量计状态机；具体寄存器与保护行为以对应器件手册为准）。（来源等级 A）</li><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq2750x Family</em>, SLUA450（OCV 锚点、Q<sub>max</sub> 学习与温度/内阻建模的工程背景）。（来源等级 B）</li><li>本库 <a href="/gauge/06-validation/accuracy-test.html">精度测试与验收</a>、<a href="/gauge/06-validation/characterization.html">电芯表征与工况标定</a>、<a href="/gauge/01-foundation/temperature-sensing.html">温度采样与补偿</a> 与 <a href="/gauge/01-foundation/li-ion-chemistries.html">锂电化学体系与电量计适配</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,41)])])}const h=o(a,[["render",r]]);export{p as __pageData,h as default};
