import{_ as o,o as s,c as e,a6 as r}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"保护链延时预算：从比较器翻转、栅极关断到熔断 I²t","description":"从一次短路试验里 AFE 记录 0.31 ms、示波器却到 1.44 ms 才归零的分歧切入，拆开 RC 滤波、比较器、消隐、驱动、栅极关断、电流衰减与熔断 I²t，给出延时预算、Monte Carlo 分布、探针测量口径与 SOA/熔断器校核边界。","frontmatter":{"title":"保护链延时预算：从比较器翻转、栅极关断到熔断 I²t","description":"从一次短路试验里 AFE 记录 0.31 ms、示波器却到 1.44 ms 才归零的分歧切入，拆开 RC 滤波、比较器、消隐、驱动、栅极关断、电流衰减与熔断 I²t，给出延时预算、Monte Carlo 分布、探针测量口径与 SOA/熔断器校核边界。","outline":[2,3]},"headers":[],"relativePath":"hardware/11-bms/protection-timing-budget.md","filePath":"hardware/11-bms/protection-timing-budget.md","lastUpdated":1798321525000}'),n={name:"hardware/11-bms/protection-timing-budget.md"};function d(a,t,i,l,_,f){return s(),e("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">硬件 · 11 BMS · 保护时序</div><h1>保护链延时预算：从比较器翻转、栅极关断到熔断 I²t</h1><p class="doc-lead"> 同一次短路，AFE 事件帧写“SCD 延时 0.31 ms”，示波器上栅极到 0.45 ms 才开始下降，电流到 1.44 ms 才降到 5 %，验收表里又写着 SOA 限值 1.45 ms——三个数字都真实，却不在同一根时间轴上。保护链的时间预算若不先定义起点与终点，SOA、熔断器与测试报告就会各说各话。本文只做一件事：把从故障发生到电流归零的每一段时间拆开，算清它、测准它，并说明哪一段该与 SOA 比较、哪一段该与熔断器 I²t 比较。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HW-BMS-TIMING</span><span class="chip">维度：11 · 保护延时与实测</span><span class="chip tone-brand">适用：16S–64S 储能包 · SCD/OCD 硬件链路</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-0-31-ms-的日志-1-44-ms-的电流" tabindex="-1">一、工程现场：0.31 ms 的日志，1.44 ms 的电流 <a class="header-anchor" href="#一、工程现场-0-31-ms-的日志-1-44-ms-的电流" aria-label="Permalink to &quot;一、工程现场：0.31 ms 的日志，1.44 ms 的电流&quot;">​</a></h2><p> 某 16S/100 Ah 磷酸铁锂储能包在样机阶段做外部短路验证。AFE 事件帧里记录“SCD 动作，延时 0.31 ms”；工程师用 100 kHz 电流探头和差分电压探头抓住波形，栅极电压在 0.45 ms 左右开始下降，主回路电流到约 1.44 ms 才降到初始值的 5 %。测试报告照抄了 AFE 的 0.31 ms，并据此得出“SOA 有 4 倍余量”；可靠性评审时，另一位工程师把示波器上的 1.44 ms 与从 MOSFET 数据手册 SOA 曲线读出的 1.45 ms 限值直接比较，结论立刻变成“几乎没余量，必须改设计”。双方争论了两周，问题不在谁算错，而在“保护动作时间”从未被定义。 </p><p> 沿着波形往回查，至少还有第三个数字：把电流探头、示波器与栅极通道对齐后，阈值交叉、比较器翻转、消隐结束、驱动传播、栅极关断与电感衰减都有各自的时刻。AFE 日志的 0.31 ms 接近“比较器 + 滤波”的翻转时刻；栅极关断在 0.45 ms；1.44 ms 则是把电感电流衰减段也算进去的“电流归零”时刻。至于 1.45 ms 的 SOA 限值，数据手册通常用矩形功率脉冲的持续时间来标定，比较对象应是栅极仍在导通的时段；衰减段里的 ½LI² 需要按雪崩、续流或吸收网络另行核对。三类数字被塞进同一列，才会出现“既通过又不通过”的怪事。 </p><div class="callout warn"><div class="c-ico" aria-hidden="true">!</div><div class="c-body"><span class="c-title">“动作时间”必须带起止事件</span><p>写报告时不要只写“SCD 动作时间 0.3 ms”。应写成：从短路开关闭合（T0）到比较器翻转（T2）/栅极开始关断（T3）/电流降到 5 %（T4）分别是多少，测量点在哪里。没有起止事件的“动作时间”，在 SOA、熔断器与 EMC 测试之间无法换算。</p></div></div><p> 阈值整定、一次/二次保护分级与器件选型已在<a href="/hardware/11-bms/protection.html">保护与开关分级</a>里展开，本文不重复；这里只把时间轴拉直。所有算例都取 58.4 V、回路电阻 30 mΩ、回路电感 10 µH、SCD 阈值 900 A、RC 滤波 100 µs、消隐 100 µs，并把 AFE 与驱动的传播延时各视为一个区间。重点不是这组数字本身，而是这套口径可以搬到任何一颗 AFE、任何一只 MOSFET 与任何一只熔断器上。 </p><h2 id="二、时间轴-五个时刻-一条链" tabindex="-1">二、时间轴：五个时刻，一条链 <a class="header-anchor" href="#二、时间轴-五个时刻-一条链" aria-label="Permalink to &quot;二、时间轴：五个时刻，一条链&quot;">​</a></h2><p> 先把短路电流的上升写出来。忽略电弧与电芯动态内阻变化，回路可以近似成 <code>R_loop</code> 与 <code>L_loop</code> 串联的 RL 阶跃响应：稳态短路电流 <code>I_ss = V/R_loop</code>，时间常数 <code>τ_e = L_loop/R_loop</code>。电流到达阈值 <code>I_th</code> 的理想时刻是 <code>t_cross</code>；经过采样、RC 滤波、比较器、消隐、驱动和 MOSFET 关断之后，电流才开始下降，再按 <code>τ_e</code> 衰减到零。 </p><pre><code>短路电流上升：
  I(t) = I_ss × (1 − e^(−t/τ_e))，I_ss = V / R_loop，τ_e = L_loop / R_loop
  t_cross = −τ_e × ln(1 − I_th / I_ss)

从比较器输入越过阈值到栅极开始关断：
  t_off = t_trip + t_cmp + t_deglitch + t_logic + t_driver + t_fall
  其中 t_trip 是 RC 滤波后的信号达到阈值的时刻（≈ t_cross + RC 滞后）

从栅极开始关断到电流降到 5 %：
  t_clear = t_off + τ_e × ln(1 / 0.05) ≈ t_off + 3 × τ_e

波形积分：
  I²t(0→t_off) = I_ss² × [t_off − 2τ_e(1 − e^(−t_off/τ_e)) + (τ_e/2)(1 − e^(−2t_off/τ_e))]
  I²t_after ≈ i_off² × τ_e / 2 × (1 − 0.05²)
  E_L = ½ × L_loop × i_off²（关断瞬间回路电感储能）</code></pre><p> 表 1 给出这五个时刻的严格定义。注意 <code>t_trip</code> 不是一个可以直接从阈值公式得到的数：RC 滤波对上升中的电流有相位滞后，滞后量取决于 <code>τ_f</code> 与电流上升斜率。算例中理想阈值交叉在 0.207 ms，经过 100 µs 的 RC 后比较器翻转在 0.314 ms，滞后约 107 µs；它并不是简单再加一个 100 µs，而是由滤波器对指数上升信号的响应决定。用仿真或实测而不是“加一个 τ”去估，能少掉几十微秒的口径误差。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 保护链的五个时刻：定义、测量点与示例值（条件：V=58.4 V，Rloop=30 mΩ，Lloop=10 µH，Ith=900 A，τf=100 µs，消隐 100 µs；数值来自本文 Demo）</caption><thead><tr><th>时刻</th><th>定义</th><th>直接测量点</th><th>示例值</th><th>常见误用</th></tr></thead><tbody><tr><td>T0 故障发生</td><td>短路开关闭合、电流开始上升</td><td>短路开关控制信号 / 电流开始上升点</td><td>0 ms</td><td>把“触发时刻”与“电流起点”混用；两者相差开关动作与探头延迟</td></tr><tr><td>T1 理想阈值交叉</td><td>i(t) 首次达到 I_th</td><td>电流波形与阈值线交点（计算）</td><td>0.207 ms</td><td>把它当作保护动作时刻，忽略滤波与去抖</td></tr><tr><td>T2 比较器翻转</td><td>滤波后的信号达到阈值，比较器输出翻转</td><td>AFE SCD 状态位 / 比较器输出（需高带宽）</td><td>0.314 ms</td><td>把 AFE 日志时间直接叫“动作时间”；未计入驱动与关断</td></tr><tr><td>T3 栅极关断</td><td>栅极开始离开导通区（如 Vgs 降到平台以下）</td><td>MOSFET 栅极探头，最好与电流探头去偏斜</td><td>0.445 ms</td><td>把“栅极开始下降”与“电流开始下降”混为一谈；两者之间有米勒平台与回路延迟</td></tr><tr><td>T4 电流归零</td><td>主回路电流降到 5 % 以下</td><td>电流探头 / 分流器隔离采样</td><td>1.444 ms</td><td>把它当成 SOA 时间；其实包含电感衰减，且传感器带宽会改变观测值</td></tr><tr><td>T5 事件上报</td><td>MCU 读到状态、写日志、拉 ALERT、发 CAN</td><td>GPIO 中断 / 逻辑分析仪 / CAN 时间戳</td><td>取决于固件，通常远晚于 T2</td><td>用 T5 反推保护速度；把通信延迟算进安全时间</td></tr></tbody></table></div><h2 id="三、每一段延时由谁决定" tabindex="-1">三、每一段延时由谁决定 <a class="header-anchor" href="#三、每一段延时由谁决定" aria-label="Permalink to &quot;三、每一段延时由谁决定&quot;">​</a></h2><p><strong>RC 与采样前端。</strong>分流器与放大器本身的带宽通常远高于毫秒级短路；真正拖时间的是人为加的 RC 滤波。对 SCD 的滤波应独立于慢速电压采样，取几十到一百微秒量级；若为抗电机启动与热插拔尖峰把滤波做成毫秒级，保护会在阈值交叉后很久才翻转。滤波时间常数与比较器阈值必须一起看：滤波越大，达到阈值越晚，而阈值本身还受分流器、放大器增益与基准公差影响；把阈值向下调会提前触发，但也更容易被负载浪涌误触发。图上的 100 µs 只是示例，最终值必须用最坏负载波形核实。 </p><p><strong>比较器与消隐。</strong>比较器传播延时通常只有几微秒到十几微秒，但“消隐”是工程上更常被加进去的一段：比较器刚翻转时，栅极驱动与采样地弹可能造成窄脉冲，固件或 AFE 内部会用 50–150 µs 的消隐窗口确认故障。消隐不是免费的，它直接加到 <code>t_off</code> 上；选择时应让消隐大于正常开关与负载阶跃的最大尖峰宽度，同时给 SOA 留余量。若 AFE 数据手册给出“SCD 延时可选 100/200/400 µs”，一定要问清它从哪个节点起算、是否包含消隐，以及温度漂移范围。 </p><p><strong>驱动与栅极。</strong>AFE 内部的高边驱动、外置隔离栅极驱动器、栅极电阻与 MOSFET 的栅极电荷共同决定关断速度。算例里把比较器之后的比较器传播、消隐、逻辑、驱动、下降沿合并为约 131 µs；其中驱动与下降沿只占十几微秒，但若栅极电阻过大、驱动电流不足、驱动器 UVLO 或共源极背靠背的源极电感较大，这一段可以膨胀到几十甚至上百微秒。栅极波形必须直接测，不能只看驱动输出端的逻辑电平：门极在米勒平台停留的时间也是 SOA 的组成部分。 </p><p><strong>电流衰减与电感能量。</strong>栅极关断后，电流不会立刻消失。算例里 <code>τ_e=333 µs</code>，降到 5 % 需要约 1.0 ms，所以 1.444 ms 与 0.445 ms 的差别主要来自这段衰减。更要紧的是能量：<code>½ × 10 µH × 1947² ≈ 19 J</code> 的电感储能必须去某个地方——续流二极管、TVS/RC 吸收、母线电容，或 MOSFET 的雪崩。若既没有续流路径也没有足够的雪崩额定，栅极关得再快也会在关断瞬间过压击穿。把“电流归零时间”当唯一指标，会漏掉这条电压应力链。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 四类保护实现的时间路径与可测性（条件：16S 级 100 A 主回路；具体延时与容差以器件手册和实测为准）</caption><thead><tr><th>实现</th><th>检测与判断路径</th><th>可调性与速度</th><th>诊断/证据</th><th>主要边界</th></tr></thead><tbody><tr><td>独立比较器 + 硬件锁存 + 驱动器</td><td>分流器 → 放大器 → RC → 比较器 → 锁存 → 隔离驱动 → 栅极</td><td>每段可见、可改；SCD 最容易做到几百微秒</td><td>比较器输出、锁存、栅极均可测；适合做时序预算</td><td>器件多、布局敏感；比较器基准与阈值误差需单独校准</td></tr><tr><td>AFE 内置 SCD + FET 驱动</td><td>AFE 内部比较器 → 消隐 → 驱动 → 栅极</td><td>延时档位由寄存器定；改硬件难</td><td>状态位、ALERT 引脚；需查手册的起止节点</td><td>要确认外部驱动/隔离是否在环；驱动与 FET 失效不在 AFE 诊断内</td></tr><tr><td>专用保护 IC</td><td>独立采样 → 比较器/延时 → 栅极驱动</td><td>固定阈值与延时，精度与独立性较好</td><td>故障引脚、延时电容/寄存器</td><td>与 AFE 的采样、供电、锁存是否真正独立需逐项核对</td></tr><tr><td>MCU ADC + 软件判断</td><td>ADC 转换 → 数字滤波 → 任务轮询 → GPIO → 驱动</td><td>灵活但抖动大；不适合 SCD</td><td>日志时间戳可能被任务与通信拖延</td><td>只能做慢保护；快保护必须走硬件路径</td></tr></tbody></table></div><h2 id="四、afe-日志与固件路径-不能拿轮询延时当保护" tabindex="-1">四、AFE 日志与固件路径：不能拿轮询延时当保护 <a class="header-anchor" href="#四、afe-日志与固件路径-不能拿轮询延时当保护" aria-label="Permalink to &quot;四、AFE 日志与固件路径：不能拿轮询延时当保护&quot;">​</a></h2><p> 很多团队把 AFE 的“SCD 事件时间”当成保护时间，是因为事件帧里正好有一个漂亮的毫秒数。实际上从比较器翻转到 MCU 看到它，中间至少隔着：AFE 内部的数字消隐与状态锁存、I²C/SMBus 或 SPI 的读事务、MCU 中断响应、任务调度、日志打点与 CAN 发送。I²C 400 kHz 下一次多字节读大约要几十到几百微秒；如果固件按 1 ms 或 10 ms 周期轮询，事件日志的时间戳自然晚于真实的比较器翻转。把 T5 与 SOA 比较，会把“通信不快”误当成“保护不快”，或者反过来用快的日志数字掩盖了慢的栅极关断。 </p><p> 可靠的取证做法是同时抓三路：<strong>AFE 的 ALERT/FAULT 引脚原始波形</strong>（不要只读总线状态）、<strong>栅极电压</strong>、<strong>主回路电流</strong>。若需要确认固件收到事件的时间，用 MCU 的 GPIO 在中断里翻转一次做标记，再与 ALERT 边沿比；日志时间戳只用于业务追溯，不作为安全时序证据。对于慢保护（过压、欠压、过温、OCD），采样转换与数字滤波可以参与；对于 SCD，保护路径必须是硬件闭环，MCU 只负责锁存、上报与复位，不能是环路的一部分。 </p><p> 还有一个容易被忽略的时间戳来源：AFE 内部的数字滤波与扫描周期。多串 AFE 往往轮流扫描电压与电流通道，SCD 比较器通常独立于扫描，但过流/短路的状态位可能只在某个周期或某次读取前更新。写验证方案时要明确“SCD 状态位刷新点”以及读回时是否被清标志；要不就把 ALERT 引脚拉进示波器，让波形说话。只要把 T2、T3、T4 三个时刻测出来，日志与报告就不再互相矛盾。 </p><h2 id="五、预算与分布-可运行-monte-carlo-算例与最坏值" tabindex="-1">五、预算与分布：可运行 Monte Carlo 算例与最坏值 <a class="header-anchor" href="#五、预算与分布-可运行-monte-carlo-算例与最坏值" aria-label="Permalink to &quot;五、预算与分布：可运行 Monte Carlo 算例与最坏值&quot;">​</a></h2><p> 把各段的典型值相加，很容易得到一条漂亮的 0.4 ms 曲线；量产与最坏条件从来不按典型值发生。阈值有公差，分流器与放大器有温漂，RC 与消隐有容差，驱动的传播延时随温度与负载变化，回路电阻与电感则随温度、SOC、线束长度与接插件接触状态变化。下面这段 Python 脚本用 10 000 次 Monte Carlo 把这些区间叠加起来，分别输出 T3、T4 的 P50/P95/P99 以及对应的 I²t；它还对比了收紧 RC 与消隐后的结果，并单独给出 <code>t_off</code> 与 <code>t_clear</code> 两种口径下超过 SOA 限值的比例。 </p><pre><code># 16S 100 Ah LFP：SCD 保护链延时与 I2t 的 Monte Carlo 预算（示例参数）
import math
import random

V = 58.4
R_LOOP_NOM = 0.030      # 回路电阻 ohm（含电芯内阻、汇流、熔断器、分流器）
L_LOOP_NOM = 10e-6      # 回路电感 H
I_TH_NOM = 900.0        # SCD 阈值 A
TAU_F_NOM = 100e-6      # RC 滤波时间常数 s
T_DEGLITCH_NOM = 100e-6 # 数字消隐 s
FUSE_I2T = 32000.0      # 250 A 熔断器预飞弧 I2t 示例 A2s
SOA_LIMIT = 1.45e-3     # 示例：栅极开始关断前允许的导通时间 s（须查具体 MOSFET SOA 曲线）
CLEAR_FRAC = 0.05
DT = 2.0e-6
T_MAX = 0.003


def sim_one(r_loop, l_loop, i_th, tau_f, t_deglitch, rng,
            t_cmp=(4e-6, 10e-6), t_drive=(6e-6, 20e-6), t_fall=(2e-6, 8e-6)):
    i_ss = V / r_loop
    tau_e = l_loop / r_loop
    # 一阶 RC 对短路电流波形的响应；比较器在滤波后信号达到 i_th 时翻转
    t = 0.0
    v_f = 0.0
    t_trip = None
    while t &lt;= T_MAX:
        i = i_ss * (1.0 - math.exp(-t / tau_e))
        # 半隐式一阶滤波：dv/dt = (i - v) / tau_f
        v_f += (i - v_f) * DT / tau_f
        if v_f &gt;= i_th:
            t_trip = t
            break
        t += DT
    if t_trip is None:
        return None
    t_off = t_trip + rng.uniform(*t_cmp) + t_deglitch + 2e-6 + rng.uniform(*t_drive) + rng.uniform(*t_fall)
    i_off = i_ss * (1.0 - math.exp(-t_off / tau_e))
    t_clear = t_off + tau_e * math.log(1.0 / CLEAR_FRAC)
    # 0..t_off 的解析 I2t + 关断后指数衰减段的 I2t
    x = t_off / tau_e
    i2t_before = i_ss ** 2 * (t_off - 2.0 * tau_e * (1.0 - math.exp(-x)) + 0.5 * tau_e * (1.0 - math.exp(-2.0 * x)))
    i2t_after = i_off ** 2 * tau_e / 2.0 * (1.0 - CLEAR_FRAC ** 2)
    return {
        &quot;t_trip&quot;: t_trip, &quot;t_off&quot;: t_off, &quot;t_clear&quot;: t_clear,
        &quot;i_off&quot;: i_off, &quot;i2t&quot;: i2t_before + i2t_after,
    }


print(&quot;=== 1. 典型条件：把“动作时间”拆成节点 ===&quot;)
rng = random.Random(1)
base = dict(r_loop=R_LOOP_NOM, l_loop=L_LOOP_NOM, i_th=I_TH_NOM,
            tau_f=TAU_F_NOM, t_deglitch=T_DEGLITCH_NOM)
res = sim_one(**base, rng=rng)
i_ss = V / R_LOOP_NOM
tau_e = L_LOOP_NOM / R_LOOP_NOM
t_ideal = -tau_e * math.log(1.0 - I_TH_NOM / i_ss)
print(f&quot;I_ss={i_ss:.0f} A, tau_e={tau_e*1e6:.0f} us; 电流达到 {I_TH_NOM:.0f} A 的理想时刻={t_ideal*1e3:.3f} ms&quot;)
print(f&quot;滤波后比较器翻转 t_trip = {res[&#39;t_trip&#39;]*1e3:.3f} ms（相对理想阈值交叉滞后 {(res[&#39;t_trip&#39;]-t_ideal)*1e6:.0f} us）&quot;)
print(f&quot;栅极开始关断 t_off      = {res[&#39;t_off&#39;]*1e3:.3f} ms（驱动/消隐/逻辑合计 {(res[&#39;t_off&#39;]-res[&#39;t_trip&#39;])*1e6:.0f} us）&quot;)
print(f&quot;电流降到 5% t_clear     = {res[&#39;t_clear&#39;]*1e3:.3f} ms（衰减段 {2.996*tau_e*1e3:.2f} ms）&quot;)
print(f&quot;本次 I2t = {res[&#39;i2t&#39;]:.0f} A2s；熔断器预飞弧 I2t 余量 = {FUSE_I2T/res[&#39;i2t&#39;]:.1f} 倍&quot;)
print(f&quot;与示例 SOA 限值 {SOA_LIMIT*1e3:.2f} ms 比较：{&#39;超限&#39; if res[&#39;t_clear&#39;]&gt;SOA_LIMIT else &#39;通过&#39;}&quot;)

print(&quot;\\n=== 2. 回路电阻/电感对最坏应力的影响（典型延时参数） ===&quot;)
for r, l in ((0.024, 8e-6), (0.030, 10e-6), (0.036, 12e-6)):
    rr = sim_one(r_loop=r, l_loop=l, i_th=I_TH_NOM, tau_f=TAU_F_NOM, t_deglitch=T_DEGLITCH_NOM, rng=random.Random(2))
    print(f&quot;Rloop={r*1e3:4.1f} mOhm, L={l*1e6:2.0f} uH: I_ss={V/r:4.0f} A, t_clear={rr[&#39;t_clear&#39;]*1e3:.3f} ms, I2t={rr[&#39;i2t&#39;]:5.0f} A2s&quot;)

print(&quot;\\n=== 3. Monte Carlo（10000 次）：参数容差与相关性 ===&quot;)
def run_mc(n=10000, tau_f=(80e-6, 120e-6), deglitch=(80e-6, 120e-6), seed=20261226):
    rng = random.Random(seed)
    rows = []
    for _ in range(n):
        r_loop = rng.uniform(0.024, 0.036)
        l_loop = rng.uniform(8e-6, 12e-6)
        i_th = rng.uniform(873.0, 927.0)       # 阈值 ±3%
        tf = rng.uniform(*tau_f)
        td = rng.uniform(*deglitch)
        row = sim_one(r_loop, l_loop, i_th, tf, td, rng)
        if row:
            rows.append(row)
    rows.sort(key=lambda x: x[&quot;t_clear&quot;])
    return rows

rows = run_mc()
toffs = [r[&quot;t_off&quot;] for r in rows]
ts = [r[&quot;t_clear&quot;] for r in rows]
i2ts = sorted(r[&quot;i2t&quot;] for r in rows)
def pct(a, p):
    return a[min(len(a) - 1, int(len(a) * p))]
print(f&quot;样本 {len(rows)} 个:&quot;)
print(f&quot;  栅极开始关断 t_off: P50={pct(toffs,0.5)*1e3:.3f} ms, P95={pct(toffs,0.95)*1e3:.3f} ms, P99={pct(toffs,0.99)*1e3:.3f} ms, max={max(toffs)*1e3:.3f} ms&quot;)
print(f&quot;  电流降到 5% t_clear: P50={pct(ts,0.5)*1e3:.3f} ms, P95={pct(ts,0.95)*1e3:.3f} ms, P99={pct(ts,0.99)*1e3:.3f} ms, max={ts[-1]*1e3:.3f} ms&quot;)
print(f&quot;  以 t_off 对 SOA 限值 {SOA_LIMIT*1e3:.2f} ms: 超限比例 = {sum(1 for x in toffs if x&gt;SOA_LIMIT)/len(toffs)*100:.2f}%&quot;)
print(f&quot;  若把衰减段也计入同一限值: 超限比例 = {sum(1 for x in ts if x&gt;SOA_LIMIT)/len(ts)*100:.2f}%&quot;)
print(f&quot;I2t P50={pct(i2ts,0.5):.0f} A2s, P95={pct(i2ts,0.95):.0f} A2s, P99={pct(i2ts,0.99):.0f} A2s&quot;)
print(f&quot;按 P99 I2t 校核熔断器: 预飞弧余量 = {FUSE_I2T/pct(i2ts,0.99):.1f} 倍&quot;)

print(&quot;\\n=== 4. 收紧滤波与消隐后的对比（同样 10000 次） ===&quot;)
rows2 = run_mc(tau_f=(25e-6, 40e-6), deglitch=(40e-6, 60e-6))
toffs2 = [r[&quot;t_off&quot;] for r in rows2]
ts2 = [r[&quot;t_clear&quot;] for r in rows2]
i2t2 = sorted(r[&quot;i2t&quot;] for r in rows2)
print(f&quot;RC tau 25-40 us + 消隐 40-60 us: t_off P95={pct(toffs2,0.95)*1e3:.3f} ms, P99={pct(toffs2,0.99)*1e3:.3f} ms&quot;)
print(f&quot;  t_clear P50={pct(ts2,0.5)*1e3:.3f} ms, P95={pct(ts2,0.95)*1e3:.3f} ms, P99={pct(ts2,0.99)*1e3:.3f} ms; P99 I2t={pct(i2t2,0.99):.0f} A2s&quot;)
print(&quot;注：t_off 用于查 SOA（沟道仍在导通）；t_clear 用于算 I2t 与续流/雪崩能量，两者不可混用&quot;)

print(&quot;\\n=== 5. 熔断器单独动作要多久 ===&quot;)
for cur in (1500.0, 2000.0, 2400.0):
    print(f&quot;{cur:.0f} A: 按预飞弧 I2t 估算 {FUSE_I2T/cur**2*1e3:.1f} ms（远慢于 SCD；且不能保护 MOSFET）&quot;)</code></pre><pre><code>=== 1. 典型条件：把“动作时间”拆成节点 ===
I_ss=1947 A, tau_e=333 us; 电流达到 900 A 的理想时刻=0.207 ms
滤波后比较器翻转 t_trip = 0.314 ms（相对理想阈值交叉滞后 107 us）
栅极开始关断 t_off      = 0.445 ms（驱动/消隐/逻辑合计 131 us）
电流降到 5% t_clear     = 1.444 ms（衰减段 1.00 ms）
本次 I2t = 755 A2s；熔断器预飞弧 I2t 余量 = 42.4 倍
与示例 SOA 限值 1.45 ms 比较：通过

=== 2. 回路电阻/电感对最坏应力的影响（典型延时参数） ===
Rloop=24.0 mOhm, L= 8 uH: I_ss=2433 A, t_clear=1.386 ms, I2t=  936 A2s
Rloop=30.0 mOhm, L=10 uH: I_ss=1947 A, t_clear=1.446 ms, I2t=  761 A2s
Rloop=36.0 mOhm, L=12 uH: I_ss=1622 A, t_clear=1.512 ms, I2t=  661 A2s

=== 3. Monte Carlo（10000 次）：参数容差与相关性 ===
样本 10000 个:
  栅极开始关断 t_off: P50=0.416 ms, P95=0.422 ms, P99=0.445 ms, max=0.545 ms
  电流降到 5% t_clear: P50=1.441 ms, P95=1.765 ms, P99=1.870 ms, max=1.974 ms
  以 t_off 对 SOA 限值 1.45 ms: 超限比例 = 0.00%
  若把衰减段也计入同一限值: 超限比例 = 47.96%
I2t P50=742 A2s, P95=935 A2s, P99=995 A2s
按 P99 I2t 校核熔断器: 预飞弧余量 = 32.2 倍

=== 4. 收紧滤波与消隐后的对比（同样 10000 次） ===
RC tau 25-40 us + 消隐 40-60 us: t_off P95=0.333 ms, P99=0.352 ms
  t_clear P50=1.318 ms, P95=1.642 ms, P99=1.750 ms; P99 I2t=556 A2s
注：t_off 用于查 SOA（沟道仍在导通）；t_clear 用于算 I2t 与续流/雪崩能量，两者不可混用

=== 5. 熔断器单独动作要多久 ===
1500 A: 按预飞弧 I2t 估算 14.2 ms（远慢于 SCD；且不能保护 MOSFET）
2000 A: 按预飞弧 I2t 估算 8.0 ms（远慢于 SCD；且不能保护 MOSFET）
2400 A: 按预飞弧 I2t 估算 5.6 ms（远慢于 SCD；且不能保护 MOSFET）</code></pre><p> 用这组输出读三件事。第一，<strong>T3 与 T4 的差值就是电感衰减。</strong>示例里 T3 的 P99 为 0.445 ms，T4 的 P99 为 1.870 ms；忽略衰减段、拿 1.45 ms 的 SOA 限值去卡 T4，会误判近一半样本“超限”，而按 SOA 的物理含义卡 T3，超限比例是 0。第二，<strong>收紧滤波与消隐确实能缩减 T3，但对 T4 帮助有限。</strong>把 RC 从 100 µs 收到 25–40 µs、消隐从 100 µs 收到 40–60 µs 后，T3 的 P99 从 0.445 ms 降到 0.352 ms，T4 的 P99 只从 1.870 ms 降到 1.750 ms；决定 T4 的主要是电感与回路电阻。第三，<strong>熔断器与 MOSFET 是两个时间尺度。</strong>按 P99 I²t 约 995 A²s 校核，32 000 A²s 的 250 A 熔断器有 32 倍余量；而熔断器单独在 2 000 A 下动作约需 8 ms，是 SCD 的 10 倍以上，不能指望它保护 MOSFET。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 基准参数与收紧滤波/消隐后的延时分布对比（10 000 次 Monte Carlo；Rloop 24–36 mΩ、Lloop 8–12 µH、Ith ±3 %、RC 与消隐各 ±20 %；示例 SOA 限值 1.45 ms）</caption><thead><tr><th>统计量</th><th>基准方案</th><th>收紧 RC/消隐</th><th>读法</th></tr></thead><tbody><tr><td>T3 栅极开始关断 P95 / P99</td><td>0.422 / 0.445 ms</td><td>0.333 / 0.352 ms</td><td>与 SOA 比较的时段；收紧后仍有约 0.35 ms 弯曲余地</td></tr><tr><td>T4 电流降到 5 % P95 / P99</td><td>1.765 / 1.870 ms</td><td>1.642 / 1.750 ms</td><td>与 I²t、电感能量、线束发热一起看；不宜直接套 SOA</td></tr><tr><td>I²t P99</td><td>995 A²s</td><td>556 A²s</td><td>对 32 000 A²s 熔断器，余量约 32 倍 / 58 倍</td></tr><tr><td>按 T3 超过 1.45 ms 的比例</td><td>0.00 %</td><td>0.00 %</td><td>栅极导通时间远小于 SOA 脉冲限值</td></tr><tr><td>按 T4 超过 1.45 ms 的比例</td><td>47.96 %</td><td>—</td><td>错误口径；把衰减段混进 SOA 会制造“假失败”</td></tr></tbody></table></div><p> 关于最坏条件，还有一个经常被抄错的结论：对锂离子电芯，低温下内阻通常显著增大，短路电流反而可能更小；高温、满充、最短线束才是短路电流的严酷组合。高温还会让 MOSFET 的 SOA 降额、<code>Rds(on)</code> 升高，因此“高温高 SOC 下的 T3 与 T4”应作为最坏工况。低温仍需验证，因为它会让预充、驱动、线圈与电解电容的行为发生变化，也可能让保护阈值与延时偏移；但它不一定是短路电流最大的点。以电芯规格书的 DCR–温度曲线与实测为准，不要凭一句口诀定验证矩阵。 </p><p> 另外要单独校核关断时的电感能量。<code>½ × 10 µH × 1947² ≈ 19 J</code> 在示例中相当于把 8 只管各摊 2.4 J；如果回路没有续流路径、TVS 钳位又不够低，这部分能量会变成 MOSFET 的雪崩能量或母线上的电压尖峰。把 T3 控制得很短，只解决了“沟道导通期间”的 SOA；关断瞬间的过压与雪崩是另一张检查表：看单脉冲雪崩能量、看钳位电压、看栅极振荡、看母线电容能否吸收。 </p><h2 id="六、测量-探头、触发与去偏斜决定你看到的-t3-t4" tabindex="-1">六、测量：探头、触发与去偏斜决定你看到的 T3/T4 <a class="header-anchor" href="#六、测量-探头、触发与去偏斜决定你看到的-t3-t4" aria-label="Permalink to &quot;六、测量：探头、触发与去偏斜决定你看到的 T3/T4&quot;">​</a></h2><p> SCD 验证不能用电子负载的恒流模式，也不能用带长线夹的普通探头。应使用低阻短路开关或大电流接触器，在电池包输出端制造真实短路；回路尽量短、电感可重复。电流测量可用分流器 + 隔离放大器、或带宽与低频响应都满足的罗氏线圈；要记录传感器自身的传播延时与低频下垂，并在必要时做数值积分校验。电压测量用差分探头并明确共地点；栅极测量用高带宽、低电容探头，地线尽量短，最好用弹簧地针。 </p><ol class="steps"><li><strong>定义 T0 与终点：</strong>在方案里写清 T0 是短路开关控制信号还是电流 10 % 上升点，T4 是 5 %、10 % 还是电流零点；报告里三者都保留。</li><li><strong>通道去偏斜：</strong>用一个共同的测试信号（例如短路开关驱动边沿）同时注入电流、电压与栅极通道，测出各探头与仪器的延时差，再在示波器或后处理中校正。</li><li><strong>设定采样与带宽：</strong>电流波形毫秒级，20–100 kHz 带宽即可看清 T4；栅极与比较器边沿是微秒级，需要 ≥50 MHz 带宽；采样点至少覆盖 0–5 ms 全窗，不能只截峰值。</li><li><strong>抓原始信号：</strong>同时保存电流、母线电压、栅极电压、AFE ALERT/FAULT 与 MCU 中断标记；不要用 AFE 状态位代替 ALERT 引脚波形。</li><li><strong>记录条件：</strong>电芯温度、SOC、线束长度与实测回路阻抗、阈值配置、滤波参数、固件版本；换一根线都要重测 T4。</li><li><strong>安全与重复：</strong>在具备防护、遥控合闸与灭火条件的场地进行；同条件至少重复 3 次，比较 T3/T4 与 I²t 的离散度。</li></ol><div class="table-wrap"><table class="data"><caption>表 4 · 短路时序验证的工况矩阵（条件：16S/100 Ah 示例；每个工况至少 3 次重复；具体 SOA 与熔断器参数按所选器件）</caption><thead><tr><th>工况</th><th>目的与条件</th><th>关键记录</th><th>通过判据（示例）</th></tr></thead><tbody><tr><td>常温满充、最短线束</td><td>25 °C、100 % SOC；基准回路</td><td>T1–T4、I²t、Vds、Vgs、Vbus</td><td>T3 小于 SOA 限值 1/2；FET 无损伤；熔断器不熔；锁存正确</td></tr><tr><td>高温满充</td><td>60 °C 浸透；降低内阻与 SOA 降额</td><td>同上，另测壳温</td><td>T3 与 I²t 不超限；壳温/结温不越界；重复 3 次一致</td></tr><tr><td>低温</td><td>−20 °C；电芯内阻增大、驱动延时漂移</td><td>T2–T4、栅极波形、阈值</td><td>保护不误动；T3 不因驱动变慢而显著越限；预充/释放正常</td></tr><tr><td>最长线束/最大电感</td><td>加上客户最坏线束，实测 Lloop</td><td>T4、Vds 过冲、雪崩/吸收</td><td>关断过压不超过 Vds 额定；吸收/续流路径有效</td></tr><tr><td>单管短路失效</td><td>模拟一只 MOSFET 短路，其余正常</td><td>剩余保护时间与 Vds</td><td>仍能切断；不引起电芯过流；故障可诊断</td></tr><tr><td>驱动/滤波异常</td><td>增大栅极电阻、断驱动、改阈值/滤波</td><td>T3/T4 变化、是否误动</td><td>有明确安全态；不能出现“保护更慢但日志正常”</td></tr></tbody></table></div><h2 id="七、验证与边界-最小的口径与最大的误区" tabindex="-1">七、验证与边界：最小的口径与最大的误区 <a class="header-anchor" href="#七、验证与边界-最小的口径与最大的误区" aria-label="Permalink to &quot;七、验证与边界：最小的口径与最大的误区&quot;">​</a></h2><p> 审批时最容易出现的两种误判正好相反：一是拿 AFE 日志的 0.31 ms 说明“SOA 余量 4 倍”，却没有测栅极关断与电流衰减；二是拿 1.44 ms 的电流归零时间直接去卡 1.45 ms 的 SOA，吓得团队把不必要的时间花在缩短电感上。正确的做法是把“沟道导通时间”和“完整电流波形”分开：前者对 SOA，后者对 I²t、电感能量、熔断器与线束；两者都需要，但替代不了对方。保护链的诊断覆盖率也要写进验证：比较器卡住、栅极开路、驱动 UVLO、采样线断、单管短路后，系统还剩什么动作，这些不能靠正常短路波形证明。 </p><p> 最后，把延时预算写成一页可评审的表：每段给出典型值、最小值、最大值、温度/电压依赖、测量方法、责任器件；每个值都能追溯到一个测试或一份数据手册时序图。这样的表比任何“保护很快”的形容词都可靠。阈值与延时的静态配合、二次保护的独立性、熔断器的 I²t 与分断能力，仍需回到<a href="/hardware/11-bms/protection.html">保护与开关分级</a>与<a href="/hardware/11-bms/pack-design.html">Pack 电气架构</a>做系统级校核；本文的算例不是某个具体型号的 SOA 结论。 </p><div class="callout key"><div class="c-ico" aria-hidden="true">★</div><div class="c-body"><span class="c-title">SOA 看 T3，I²t 看 T4，日志看 T5</span><p>栅极开始关断的时刻用 SOA 曲线核对；完整电流波形与 I²t、电感能量核对熔断器、线束和雪崩；AFE/MCU 的记录只用于业务追溯，不能替代波形。起止事件一旦写清，0.31 ms、0.45 ms、1.44 ms 就不再互相矛盾。</p></div></div><h2 id="八、检查单" tabindex="-1">八、检查单 <a class="header-anchor" href="#八、检查单" aria-label="Permalink to &quot;八、检查单&quot;">​</a></h2><ul><li>报告中的“保护时间”是否标注了起止事件与测量点？T0 与 T4 的定义是否一致？</li><li>是否单独测过比较器/ALERT 引脚、栅极与主电流，而不是只读 AFE 日志？</li><li>AFE 的 SCD 延时是否包含消隐？是否包含外部驱动与 MOSFET 关断？时序图核对过吗？</li><li>RC 滤波、阈值容差、温度漂移与回路阻抗/电感是否做了分布或最坏值分析？</li><li>SOA 限值与 T3 比较、I²t 与 T4 比较、熔断器 I²t 与完整波形比较，三者是否分开？</li><li>关断瞬间的电感能量 ½LI² 是否有续流/钳位/雪崩路径？Vds 过冲是否实测？</li><li>是否覆盖高温满充、低温、最长线束、单管短路与驱动异常？</li><li>是否明确 MCU 不在 SCD 环路内？锁存与复位是否硬件保证？</li></ul><h2 id="相关阅读" tabindex="-1">相关阅读 <a class="header-anchor" href="#相关阅读" aria-label="Permalink to &quot;相关阅读&quot;">​</a></h2><ul><li><a href="/hardware/11-bms/protection.html">保护与开关分级：一次、二次与机械</a>：阈值、SOA、I²t 与保护的静态配合</li><li><a href="/hardware/11-bms/afe.html">AFE：多串电池的采集前端</a>：比较器、消隐与保护驱动</li><li><a href="/hardware/11-bms/current-sense.html">Pack 电流检测：位置决定误差，零点决定寿命</a>：分流器、放大器与短路采样带宽</li><li><a href="/hardware/05-validation/test-plan-instrumentation.html">硬件测试计划与仪器</a>：探头带宽、去偏斜与可判决的测试限</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Texas Instruments、Analog Devices、NXP 等 AFE/电池保护 IC 数据手册与应用笔记（A/B）：SCD 比较器、消隐、延时档位、驱动与 ALERT 时序；不同型号的起止节点与延时误差不同，必须以所用手册的时序图为准。</li><li>Infineon、onsemi、Vishay 等功率 MOSFET 数据手册（A）：SOA 曲线、单脉冲雪崩能量、栅极电荷、<code>Vds</code> 额定与热阻；SOA 的脉冲宽度定义与测试条件必须逐项核对。</li><li>Littelfuse、Eaton Bussmann、Bourns 等熔断器数据手册（A）：预飞弧 I²t、总分断 I²t、时间-电流曲线、直流分断能力与温度降额；脉冲循环后的 I²t 可能下降。</li><li>IEC 62133-2:2017、IEC 62619:2022、UL 2054 等电池安全标准（A）：外部短路、过流与保护动作的测试条件；本文的验证矩阵是工程校核，不替代认证测试。</li><li>Davide Andrea, <em>Battery Management Systems for Large Lithium-Ion Battery Packs</em>, Artech House, 2010（C）；Gregory L. Plett, <em>Battery Management Systems, Volume II: Equivalent-Circuit Methods</em>, Artech House, 2015（C）：短路回路、采样与保护链路建模。</li><li>本文的 16S/100 Ah、58.4 V、30 mΩ、10 µH、900 A、0.31/0.445/1.444 ms、995 A²s 等数值为演示算例（D）：由 Demo 按显式假设计算，不对应任何具体客户产品；Monte Carlo 的区间也是假设，不是器件规格。</li></ol><p> 边界：文中把短路电流近似为线性 RL 阶跃响应，未考虑电芯动态内阻、电弧、接触器弹跳、母线电容、驱动非线性与 MOSFET 的电压依赖；实际波形会有差异，需以实测为准。SOA 限值、熔断器 I²t 与雪崩额定都是示例，不能直接套用到具体器件；高温/低温、SOC 与线束阻抗的最坏组合也需按电芯和产品规格重新确认。本文不讨论二次保护的动作时间与功能安全完整性，那些内容应结合<a href="/hardware/11-bms/protection.html">保护与开关分级</a>、<a href="/hardware/05-validation/test-plan-instrumentation.html">测试计划与仪器</a>与<a href="/hardware/06-field/failure-analysis.html">失效分析</a>一起看。 </p>`,44)])])}const p=o(n,[["render",d]]);export{c as __pageData,p as default};
