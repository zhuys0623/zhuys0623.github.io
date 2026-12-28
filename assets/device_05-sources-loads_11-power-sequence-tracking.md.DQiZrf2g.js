import{_ as e,o as s,c as r,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"多路可编程电源时序与跟踪：上电/掉电、斜率与保持时间验收","description":"从多轨 DUT 的上电/掉电顺序、Power Good 与跟踪模式讲起，说明斜率、延时、预偏置与保持时间的测量口径，并用可运行 Demo 复算容差下的时序越限、浪涌电流与跟踪误差。","frontmatter":{"title":"多路可编程电源时序与跟踪：上电/掉电、斜率与保持时间验收","description":"从多轨 DUT 的上电/掉电顺序、Power Good 与跟踪模式讲起，说明斜率、延时、预偏置与保持时间的测量口径，并用可运行 Demo 复算容差下的时序越限、浪涌电流与跟踪误差。","outline":[2,3]},"headers":[],"relativePath":"device/05-sources-loads/11-power-sequence-tracking.md","filePath":"device/05-sources-loads/11-power-sequence-tracking.md","lastUpdated":1798321525000}'),a={name:"device/05-sources-loads/11-power-sequence-tracking.md"};function o(i,t,d,l,m,V){return s(),r("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">设备 · 05 电源与负载 · 多路电源时序与跟踪</div><h1>多路可编程电源时序与跟踪：上电/掉电、斜率与保持时间验收</h1><p class="doc-lead"> 多轨板卡能否稳定启动，往往不取决于某一路电源精度，而取决于各轨到达 90% 的先后、斜率与 Power Good、复位之间有没有留够时间。本文把上电时序拆成可测量的量，讨论同时、比例、串联三种跟踪的误差，并用可运行 Demo 复算浪涌、容差越限与跟踪误差。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-SRC-11</span><span class="chip">维度：05 · 信号源、电源与负载</span><span class="chip tone-brand">对象：多路可编程电源 / 电源时序器 / 多轨板卡</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住：时序不是“把几路电源的开键按顺序点一遍”</div><p>多轨时序是闭环契约：电源按设定斜率上升，监控器在阈值与去抖后给出 Power Good，复位芯片等全部 PG 有效并延时后才释放。只测“每路都到了额定值”远远不够；还要测到达阈值的时间、PG 与复位的关系、掉电顺序、预偏置电流方向与容差裕量。三台独立电源手工开机只是“演示”，不是可复现的验收。</p></div><p><strong>现场场景（构造案例）。</strong>一块六层 SoC 板有 5 V 外设、3.3 V I/O、1.8 V DDR 与 1.0 V 内核。手册要求：1.8 V 到 90% 后 4–20 ms 再开 1.0 V；1.0 V 到 95% 后至少 10 ms 释放复位；3.3 V 斜率不得超过 2 V/ms，否则前级 2 A 限流可能动作。研发用三台独立电源靠人按序开机，示波器上“都起来了”就放行；低温启动约 7% 板卡卡在 ROM 阶段。复现抓到两条曲线：一条是 1.8 V 晚到 90%、1.0 V 已先升到 0.6 V，复位在 1.0 V 仅 0.94 V 时释放；另一条是 3.3 V 斜率调到 5 V/ms 后触发限流跌回 2.2 V，系统反复重启。 </p><h2 id="一、把-时序-拆成八个可测量" tabindex="-1">一、把“时序”拆成八个可测量 <a class="header-anchor" href="#一、把-时序-拆成八个可测量" aria-label="Permalink to &quot;一、把“时序”拆成八个可测量&quot;">​</a></h2><p><strong>（1）顺序：</strong>各轨开始上升（或到达阈值）的先后，要写成“事件 A 到某阈值后，事件 B 才允许开始”。<strong>（2）使能延时：</strong>使能有效到输出开始上升，包含去抖、软启动与功率级延迟。<strong>（3）斜率与上升时间：</strong>斜率以 V/ms 或 V/s 表示；t<sub>r</sub> 要说明 10%–90% 还是 0–100%，否则同一波形能差 1.4 倍。<strong>（4）单调性：</strong>有无回沟、平台或先冲高再回落，DUT 的 POR 可能把回沟当成一次掉电。<strong>（5）Power Good：</strong>阈值（常见 90%）、去抖、极性、上电/掉电行为都要明确。<strong>（6）复位释放：</strong>通常等全部 PG 有效并延时之后；有的芯片还要求电源稳定后保持至少 10 ms。<strong>（7）掉电与保持：</strong>输入掉电、使能撤销或单轨故障时，各轨如何下降、复位何时拉低、DUT 能维持多久。<strong>（8）预偏置与反向电流：</strong>输出已有电压时，软启动能否平稳向上，而不是先把输出拉低。 </p><pre><code>【时序与斜率的几个基本式】
  上升时间            t_r = ΔV / slew
  浪涌估算            I_inrush ≈ C_load · dV/dt = C_load · slew   （忽略负载电流与环路带宽）
  电容储能            E_C = ½ · C_load · V²
  到达阈值时间        t_th  = t_enable + (th × V_nom) / slew
  PG 有效时间         t_PG  = t_th + t_deglitch
  复位释放时间        t_rst ≥ max(t_PG_i) + t_reset_delay
  跟踪相对误差        e(t) = [V_slave(t)/V_slave_nom] − [V_master(t)/V_master_nom]
  例：C = 470 µF，slew = 2 V/ms → I_inrush ≈ 470e−6 × 2000 = 0.94 A
      若前级限流 2 A，留给负载的余量只有约 1.06 A。</code></pre><p> 最容易漏的是阈值定义与负载/温度条件。若 1.8 V 通过 0.2 Ω 走线给 0.5 A，端子 1.80 V 时 DUT 引脚只有 1.70 V，90% 阈值会更早到达，裕量被吃掉；测点应放在 DUT 引脚或 sense 点，否则要注明线损与换算。这些量彼此牵制：斜率减小降低浪涌却让 PG 更晚，去抖变长提高抗扰却推迟复位。验收至少做“最快斜率 + 最小负载”与“最慢斜率 + 最大负载”两个角点，再加输入与温度两端；只测常温空载标称斜率，等于只测一个点。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 时序参数的定义、测量口径与常见坑（阈值与延时以具体 DUT 手册和电源/时序器手册为准）</caption><thead><tr><th>参数</th><th>定义 / 公式</th><th>本次示例设定</th><th>测法与仪器</th><th>常见坑</th></tr></thead><tbody><tr><td>Power Good</td><td>输出超过阈值并保持去抖时间后有效</td><td>90% 阈值，5 ms 去抖；88–92% 为容差</td><td>同时抓 PG 与对应轨，确认边沿落在阈值后的去抖窗口</td><td>阈值附近纹波让 PG 抖动；开漏上拉时间未计入</td></tr><tr><td>复位释放</td><td>全部 PG 有效后再延时；或按芯片手册的固定时间</td><td>最后一路 PG + 10 ms</td><td>抓复位、最后一路 PG 与 1V0；单次触发</td><td>复位 RC 慢充，万用表看到“有电压”就误以为已释放</td></tr><tr><td>斜率与浪涌</td><td>I = C·slew；与限流、负载电流相加</td><td>470 µF@2 V/ms → 0.94 A；5 V/ms → 2.35 A</td><td>电流探头抓使能瞬间；同时看前级母线跌落</td><td>只看输出电流读数，忽略负载电容和电缆电容</td></tr></tbody></table></div><h2 id="二、跟踪模式-同时、比例与串联-误差怎么算" tabindex="-1">二、跟踪模式：同时、比例与串联，误差怎么算 <a class="header-anchor" href="#二、跟踪模式-同时、比例与串联-误差怎么算" aria-label="Permalink to &quot;二、跟踪模式：同时、比例与串联，误差怎么算&quot;">​</a></h2><p><strong>同时跟踪（coincident）</strong>要求各轨同时启动、同时到达各自额定值；电压不同则斜率不同，例如 1.8 V 与 1.0 V 都在 10 ms 到顶，斜率分别为 0.18 V/ms 与 0.10 V/ms。验收点是两条曲线的归一化轨迹是否重合。<strong>比例跟踪（ratiometric）</strong>要求两轨按同一斜率上升，比例始终等于额定值之比；1.8 V 与 1.0 V 用 1.0 V/ms 与 0.556 V/ms，1.0 V 先到顶，1.8 V 继续上升。验收点是任意时刻的电压比是否在允许带内。<strong>串联跟踪（series）</strong>多用于主从结构或正负对称电源：主路决定从路目标，从路的跟踪放大器失调、负载调整误差会直接叠加。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 三种跟踪模式的设定、用途与验收量（示例为 1.8 V 与 1.0 V 两轨；实际以 DUT 手册为准）</caption><thead><tr><th>模式</th><th>波形关系</th><th>示例斜率</th><th>典型用途</th><th>验收量与风险</th></tr></thead><tbody><tr><td>同时跟踪（coincident）</td><td>同时启动、同时到顶；归一化轨迹相同</td><td>1.8 V 轨 0.18 V/ms，1.0 V 轨 0.10 V/ms（均在 10 ms 到顶）</td><td>核心与辅助同时建立；上下电对称的模拟轨</td><td>测 50%、75%、90% 处的归一化偏差；两轨负载不同会让一条提前到顶</td></tr><tr><td>比例跟踪（ratiometric）</td><td>斜率相同，电压比恒定；低位轨先到顶</td><td>1.8 V 轨 1.0 V/ms，1.0 V 轨 0.556 V/ms</td><td>DDR 的 VDDQ/VTT、成组 I/O 电源</td><td>斜率容差直接变成比例误差；±5% 失配可带来约 9.5% 的比例误差</td></tr><tr><td>串联跟踪（series）</td><td>从路跟随主路，或主从串联产生 ± 轨</td><td>由主路设定决定；从路斜率跟随</td><td>±15 V 模拟电源、主从可调电源</td><td>主路负载调整、跟踪放大器失调、从路限流都会造成偏差；需测主路阶跃时的从路响应</td></tr></tbody></table></div><p> 跟踪误差用相对量定义：e = (V<sub>slave</sub>/V<sub>slave,nom</sub>) − (V<sub>master</sub>/V<sub>master,nom</sub>)。标称 1.0 V/ms 与 0.556 V/ms 的两路，若主路偏高 5%、从路偏低 5%，比例误差约 −9.5%；方向相反各 8% 时达 17.4%。所以选型要看斜率设定精度、通道间跟踪误差与负载/温度下的保持能力。常见误区是把“独立电源 + 共同使能”当同时跟踪：独立电源是各自开环斜坡，没有主从比较；可在上升中把 1.8 V 负载从 0.1 A 跳到 0.8 A，看“越载越晚”的偏离。真正跟踪的电源通常会给误差带、跟踪带宽与主从最小压差。 </p><h2 id="三、测量-探头、触发、阈值与工作点" tabindex="-1">三、测量：探头、触发、阈值与工作点 <a class="header-anchor" href="#三、测量-探头、触发、阈值与工作点" aria-label="Permalink to &quot;三、测量：探头、触发、阈值与工作点&quot;">​</a></h2><p> 时序测量是多通道的“定时 + 波形”测量。通道要覆盖全部相关轨、使能、PG 与复位，至少四通道，通常六到八通道。触发器放在主使能或输入上，单次捕获，时基覆盖到复位释放后再留 20–50 ms。采样率要分辨最快边沿：0.5 V/ms 斜坡持续 2 ms，1 MS/s 够用；若要看 5 V/ms 的浪涌与 PG 抖动，应取 10 MS/s 以上并打开带宽限制。200 ms × 10 MS/s = 2 M 点，不要把自动测量建立在只有几 k 点的记录上。 </p><p><strong>探头与接地</strong>同样重要。电源轨用 1:1 或 10:1 高阻探头配接地弹簧；地线夹的环路电感会在开关边沿激起振铃，造成假回沟。多通道共地时，各探头地应汇在低阻抗接地点；高压或高侧用差分探头；测浪涌电流时注意电流探头的量程、带宽与插入阻抗。不同型号探头或衰减档的传播延迟差会进入“谁先到”的判断，需去偏斜或互换验证。 </p><p><strong>阈值与自动测量口径</strong>要统一。1.8 V 轨的 90% 阈值是 1.62 V；示波器自动“上升时间”通常默认 10%–90%，要到 90% 的时刻可用阈值光标定义；遇到非线性启动或回沟时，近似换算不可靠。PG 要同时抓“边沿”与“对应轨电压”；阈值附近的抖动可能产生多次边沿；PG 为开漏时上拉电阻与外部 RC 的延迟也要计入。复位释放要抓上升沿，并与 1.0 V 的 95% 点、全部 PG 有效点对齐。 </p><p><strong>工作点矩阵</strong>至少包括：输入电压、每轨负载与温度的两端；上电前预偏置（0 V 与 0.3–0.5 V）；上电/掉电循环 20 次以上；故障条件（某轨拉低、PG 拉低、前级限流）。判据要带裕量：顺序窗口写“4–20 ms”，不要只写“≥4 ms”，否则产线把 4.1 ms 的板子当合格，温度低一点就跌到 3.6 ms。结论要用分布（最小值、P5、P50、P95）。 </p><div class="callout note"><div class="callout-title">用“事件”而不是“波形看起来对”来验收</div><p>把一次成功上电定义为一串事件：主使能上升 → 3.3 V 到 90% → 1.8 V 到 90% → 1.0 V 使能 → 1.0 V 到 95% → 最后一路 PG 上升 → 复位释放 → DUT 发出启动标志。每个事件记录时间戳与电压，越界或超时都算失败；这样既方便脚本判定，也能定位被压缩的窗口。只截一张“看起来都好”的波形图，不能代替事件记录。</p></div><h2 id="四、可运行-demo-名义时序、浪涌、蒙特卡洛与跟踪误差" tabindex="-1">四、可运行 Demo：名义时序、浪涌、蒙特卡洛与跟踪误差 <a class="header-anchor" href="#四、可运行-demo-名义时序、浪涌、蒙特卡洛与跟踪误差" aria-label="Permalink to &quot;四、可运行 Demo：名义时序、浪涌、蒙特卡洛与跟踪误差&quot;">​</a></h2><p> 下面的 Python 脚本（仅用标准库）以 3V3 / 1V8 / 1V0 三路为对象：A 部分按 90% PG 阈值、5 ms 去抖与 10 ms 复位延时列出名义时间线并计算电容浪涌；B 部分对比标称斜率与 2.5 倍斜率下的浪涌是否超过 2 A 限流；C 部分做 20 万次蒙特卡洛，给延时 ±0.8 ms、斜率 ±8%、PG 阈值 88%–92%、PG 去抖 3–7 ms、复位延时 8–12 ms 的容差，统计时序越限率；D 部分比较比例跟踪的斜率失配误差。参数是构造算例，不对应具体芯片或电源。 </p><pre><code># demo_power_sequencing.py -- multi-rail sequencing, inrush and tolerance check
import random
rails = [
    # name, Vnom, C (F), slew (V/ms), enable delay (ms)
    (&quot;3V3&quot;, 3.30, 470e-6, 2.0, 0.0),
    (&quot;1V8&quot;, 1.80, 220e-6, 1.0, 5.0),
    (&quot;1V0&quot;, 1.00, 470e-6, 0.5, 10.0),
]
PG_TH, PG_DELAY, RESET_DELAY = 0.90, 5.0, 10.0
def encode(r, v_ratio=1.0, pg_th=PG_TH, pg_delay=PG_DELAY):
    name, v, c, slew, delay = r
    slew *= v_ratio
    rise = v / slew
    t90 = delay + pg_th * rise
    return delay, delay + rise, t90, t90 + pg_delay, c * slew * 1e3
print(&quot;== A. nominal timeline (PG=90%, PG delay=5 ms, reset delay=10 ms) ==&quot;)
print(&quot;rail  start_ms  end_ms  t90_ms  PG_ms  inrush_A&quot;)
nom = [encode(r) for r in rails]
for r, e in zip(rails, nom):
    print(f&quot;{r[0]:&lt;4}  {e[0]:7.2f}  {e[1]:6.2f}  {e[2]:6.2f}  {e[3]:5.2f}  {e[4]:7.3f}&quot;)
reset_nom = max(e[3] for e in nom) + RESET_DELAY
print(f&quot;reset release = {reset_nom:.2f} ms (last PG {max(e[3] for e in nom):.2f} ms + {RESET_DELAY:.0f} ms)&quot;)
print(&quot;== B. inrush = C*dV/dt for different ramp settings (current limit 2.0 A) ==&quot;)
for name, v, c, slew, delay in rails:
    for f in (1.0, 2.5):
        i = c * (slew * f) * 1e3
        print(f&quot;{name}: slew={slew*f:4.1f} V/ms, C={c*1e6:5.0f} uF -&gt; {i:4.2f} A {&#39;OVER&#39; if i &gt; 2.0 else &#39;ok&#39;}&quot;)
print(&quot;== C. Monte Carlo tolerances: delay +/-0.8 ms, slew +/-8%, PG threshold 88-92%, PG delay 3-7 ms, reset 8-12 ms ==&quot;)
random.seed(7)
N = 200000
bad_order = bad_reset = 0
margins = []
for _ in range(N):
    d = [max(0.0, r[4] + random.uniform(-0.8, 0.8)) for r in rails]
    s = [r[3] * random.uniform(0.92, 1.08) for r in rails]
    th = random.uniform(0.88, 0.92)
    pgd = random.uniform(3.0, 7.0)
    rd = random.uniform(8.0, 12.0)
    t90 = [d[i] + th * rails[i][1] / s[i] for i in range(3)]
    pg = [t90[i] + pgd for i in range(3)]
    end98 = [d[i] + 0.98 * rails[i][1] / s[i] for i in range(3)]
    rst = max(pg) + rd
    # requirement 1: core (1V0) starts 4-20 ms after I/O (1V8) starts
    dt_start = d[2] - d[1]
    if not (4.0 &lt;= dt_start &lt;= 20.0):
        bad_order += 1
    # requirement 2: reset releases &gt;= 5 ms after all rails reach 98%
    margin = rst - max(end98) - 5.0
    margins.append(margin)
    if margin &lt; 0.0:
        bad_reset += 1
print(f&quot;runs={N}, start-gap requirement failures={bad_order} ({bad_order/N*100:.2f}%)&quot;)
print(f&quot;reset-vs-98% requirement failures={bad_reset} ({bad_reset/N*100:.2f}%)&quot;)
margins.sort()
print(f&quot;reset margin (ms): min={margins[0]:.2f}, p5={margins[N//20]:.2f}, median={margins[N//2]:.2f}&quot;)
print(&quot;== D. ratiometric tracking: target 1V8 / 1V0 = 1.8, nominal slew 1.0 / 0.556 V/ms ==&quot;)
for e8, e0 in ((0.0, 0.0), (0.05, -0.05), (-0.08, 0.08)):
    r8, r0 = 1.0 * (1 + e8), 0.5556 * (1 + e0)
    err = ((r0 / r8) / (1.0 / 1.8) - 1.0) * 100
    print(f&quot;1V8 slew err {e8*100:+.0f}%, 1V0 slew err {e0*100:+.0f}% -&gt; ratio error {err:+.1f}% during ramp&quot;)</code></pre><p> 运行命令：<code>python demo_power_sequencing.py</code>。Python 3.12 实际输出如下；1V0 的 2.5 倍斜率在显示时四舍五入为 1.2 V/ms，电流仍是按 1.25 V/ms 计算。 </p><pre><code>== A. nominal timeline (PG=90%, PG delay=5 ms, reset delay=10 ms) ==
rail  start_ms  end_ms  t90_ms  PG_ms  inrush_A
3V3      0.00    1.65    1.48   6.48    0.940
1V8      5.00    6.80    6.62  11.62    0.220
1V0     10.00   12.00   11.80  16.80    0.235
reset release = 26.80 ms (last PG 16.80 ms + 10 ms)
== B. inrush = C*dV/dt for different ramp settings (current limit 2.0 A) ==
3V3: slew= 2.0 V/ms, C=  470 uF -&gt; 0.94 A ok
3V3: slew= 5.0 V/ms, C=  470 uF -&gt; 2.35 A OVER
1V8: slew= 1.0 V/ms, C=  220 uF -&gt; 0.22 A ok
1V8: slew= 2.5 V/ms, C=  220 uF -&gt; 0.55 A ok
1V0: slew= 0.5 V/ms, C=  470 uF -&gt; 0.23 A ok
1V0: slew= 1.2 V/ms, C=  470 uF -&gt; 0.59 A ok
== C. Monte Carlo tolerances: delay +/-0.8 ms, slew +/-8%, PG threshold 88-92%, PG delay 3-7 ms, reset 8-12 ms ==
runs=200000, start-gap requirement failures=14066 (7.03%)
reset-vs-98% requirement failures=0 (0.00%)
reset margin (ms): min=5.82, p5=7.11, median=9.84
== D. ratiometric tracking: target 1V8 / 1V0 = 1.8, nominal slew 1.0 / 0.556 V/ms ==
1V8 slew err +0%, 1V0 slew err +0% -&gt; ratio error +0.0% during ramp
1V8 slew err +5%, 1V0 slew err -5% -&gt; ratio error -9.5% during ramp
1V8 slew err -8%, 1V0 slew err +8% -&gt; ratio error +17.4% during ramp</code></pre><p><strong>怎么读。</strong>A 部分：1.8 V 在 5 ms 使能、6.62 ms 到 90%、11.62 ms 给 PG；1.0 V 在 10 ms 使能、11.80 ms 到 90%、16.80 ms 给 PG；复位在 26.80 ms 释放，距 1.0 V 的 98% 约 11.96 ms 还有 14.8 ms，因此在容差下“复位比全部轨 98% 晚 5 ms”仍有 5.82 ms 最坏裕量。B 部分：3.3 V 轨 2 V/ms 时浪涌 0.94 A，已吃掉 2 A 限流一半；5 V/ms 时 2.35 A 直接过流，与现场反复重启的板子对上了。C 部分的 7.03% 不是“电源不好”，而是使能延时容差把名义 5 ms 的间隔压到 4 ms 以下；要把窗口写成 4–20 ms，就得给延时容差留更多余量或放宽下限。D 部分：±5% 斜率失配产生 9.5% 误差，±8% 时 17.4%；若要求不超过 5%，斜率误差需收紧到约 2%–3%。 </p><p><strong>怎么验证模型。</strong>把 <code>slew</code> 减半，A 部分的 t<sub>r</sub> 加倍、PG 与复位后移；把 1V0 使能延时改为 8 ms，C 部分越限率上升；把限流判断改成 1.0 A，B 部分 3V3 在 2 V/ms 下也报 OVER；把 <code>PG_TH</code> 改为 0.80，PG 提前但复位裕量变大。真实台架应把名义值换成实测值、容差换成手册值。 </p><h2 id="五、失效反例-pg-提前、掉电反灌与-手序-限流" tabindex="-1">五、失效反例：PG 提前、掉电反灌与“手序”限流 <a class="header-anchor" href="#五、失效反例-pg-提前、掉电反灌与-手序-限流" aria-label="Permalink to &quot;五、失效反例：PG 提前、掉电反灌与“手序”限流&quot;">​</a></h2><p><strong>反例 A：PG 阈值偏低且没有去抖，复位在核心到位前释放。</strong>低温启动偶发失败，串口无输出；示波器显示复位在 1.0 V 为 0.94 V 时已释放，而手册要求 95%。根因是 PG 阈值设在 88%，1.0 V 上升沿叠加 20 mV 纹波，PG 在 0.88 V 附近就翻转；去抖为 0 或过短，复位延时按“典型值”选，结果提前约 1.5 ms。排查：同时抓 1.0 V、PG 与复位，确认 PG 边沿对应电压与阈值附近纹波；换低温、降低输入电压复测。对策：PG 阈值设 90%–92%，启用 1 ms 以上去抖；复位至少等全部 PG 后 10 ms；用独立复位监控而非软件延时。 </p><p><strong>反例 B：掉电时 I/O 轨先塌，经钳位二极管倒灌进核心轨。</strong>断电再上电时 1.0 V 有约 0.35 V 残余，启动时间漂移；极端时前级报过压或输出电流异常。根因是 1.8 V 与 1.0 V 的相对掉电顺序不受控：1.8 V 跌落时 1.0 V 仍有一定电压，两侧 ESD 钳位/体二极管被正偏，1.0 V 的电容经 1.8 V 负载放电，或反过来把 1.0 V 拉高。排查：断输入，长存储抓三轨与输入；用电流探头看 1.0 V 输出电流是否反向；用外部电源预置 1.0 V 再上电，观察输出级是否拉低或吸收。对策：掉电时先关核心再关 I/O（与上电相反），或给关键轨加有源泄放；确认电源是否允许 sink，必要时加阻断；不要用“只关输入”代替受控掉电。 </p><div class="callout warn"><div class="callout-title">安全与测量边界：别用低带宽平均“证明”时序</div><p>时序是毫秒级事件，但挂在开关电源上，边沿与纹波是纳秒到微秒级；用万用表、数据记录仪的平均值或低采样率示波器去“确认上电正常”，会漏掉回沟、PG 抖动和浪涌。测多轨时探头地夹要接低阻抗地，避免把地线电感引入；测高侧或高压轨用差分探头并核对共模与耐压；通道间有偏斜时，先用同一信号源或交换探头去偏斜。不要用 20 MHz 带宽限制配 0.5 ms/div 的时基去判断 5 ms 去抖；记录长度与采样率不足时，PG 的毛刺会被漏掉。</p></div><h2 id="六、验收清单-把多轨上电做成可复现的证据链" tabindex="-1">六、验收清单：把多轨上电做成可复现的证据链 <a class="header-anchor" href="#六、验收清单-把多轨上电做成可复现的证据链" aria-label="Permalink to &quot;六、验收清单：把多轨上电做成可复现的证据链&quot;">​</a></h2><ol class="steps"><li><b>先写时序契约：</b>从 DUT 手册摘出各轨标称电压、允许斜率、顺序、阈值（90%/95%）、PG 去抖、复位保持与上电/掉电要求；把“典型值”与“最坏值”分开，定义验收窗口。</li><li><b>确认电源/时序器能力与浪涌：</b>通道数、斜率精度、软启动、tracking 误差带、PG 阈值与极性、延时步进、预偏置与掉电行为；用 C·slew + 负载电流估算浪涌，与限流、母线容量和熔断器核对。</li><li><b>示波器设置：</b>覆盖全部电源轨、使能、PG 与复位；单次触发在使能/输入；采样率与存储深度能分辨最陡边沿与完整窗口；接地弹簧/差分探头；确认通道去偏斜。</li><li><b>测名义时序与工作点矩阵：</b>记录到 90%/95% 的时刻、PG 与复位释放；核对顺序窗口、最小复位保持、上升单调性与回沟；再跑输入/负载/温度两端、预偏置、上电前残余电压与 20 次循环，统计顺序、时间、浪涌与复位的最小值/分位数。</li><li><b>测跟踪：</b>若使用 coincident/ratiometric/series，测 25%/50%/75% 的归一化偏差与比例误差；在主轨加载/卸载时重复；核对误差带与斜率容差。</li><li><b>测掉电与反灌：</b>断输入、拉低使能、单轨故障；确认掉电顺序、复位拉低时刻、残余电压衰减与反向电流；必要时启用有源泄放。</li><li><b>验收 PG/复位逻辑：</b>无误触发、无阈值附近抖动；开漏上拉与去抖计入；复位释放晚于全部 PG 并留规定延时；故障时能及时拉低；改板或换电源后重跑完整矩阵。</li></ol><p> 时序与电源基础见 <a href="/device/05-sources-loads/03-dc-power-supply.html">直流电源：模式、误差与瞬态</a>；低电平探测见 <a href="/device/02-oscilloscope/08-power-integrity-probing.html">电源完整性与低电平探测</a>；自动化记录见 <a href="/device/08-automation-selection/09-scpi-logging-dashboard.html">仪器自动化数据看板</a>；<a href="/device/05-sources-loads/">本章导览</a>还列有环路稳定性、电池模拟与负载瞬态等专题。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 来源按 A/B/C/D 四级标注：A 为器件/仪器数据手册、标准原文，B 为原厂应用笔记与技术文章，C 为教材/工具书，D 为工程经验。截至 2026-12，多轨时序的阈值、延时、PG 极性与跟踪模式因 DUT 与芯片而异；本页时间线、容差、限流与跟踪误差是构造算例，不能替代 DUT 手册。Demo 输出由本机 Python 3.12 实际运行得到；现场场景与失效反例为构造案例，实际验收以 DUT 手册、设备手册与安全规程为准。 </p><ul><li><strong>（A 级）Analog Devices（Linear Technology）LTC2924、ADM1184 与 Texas Instruments LM3880 等电源时序器/电压监控器数据手册：</strong>使能延时、PG 阈值与去抖、级联/跟踪方式、开漏输出与上拉要求；具体参数按型号与版本核对。</li><li><strong>（A 级）AMD/Xilinx《Zynq-7000 SoC Data Sheet: DC and AC Switching Characteristics》（DS187）与 JEDEC JESD79-4（DDR4 SDRAM）：</strong>多电源轨的上电/掉电顺序、斜率与复位/初始化要求；不同器件与速度等级需按对应版本确认。</li><li><strong>（A 级）多路可编程电源与电源时序器的数据手册/用户手册：</strong>斜率精度、tracking 误差带、PG 阈值/极性、延时分辨率、预偏置与掉电行为；以 Keysight、Rohde &amp; Schwarz、Tektronix/Keithley、Chroma 等具体型号手册为准。</li><li><strong>（B 级）Analog Devices、Texas Instruments 等关于多轨电源时序、跟踪与预偏置启动的技术文章/应用笔记：</strong>时序器级联、PG 去抖与跟踪误差的工程考虑；文章编号与结论以官网最新版本为准。</li><li><strong>（C 级）Sanjay Maniktala，<em>Switching Power Supplies A–Z</em>（2nd ed., Newnes）与 Paul Horowitz、Winfield Hill，<em>The Art of Electronics</em>（3rd ed., Cambridge University Press）：</strong>软启动、浪涌、保护与电源时序的通用原理。</li><li><strong>（D 级）工程经验：</strong>PG 提前、掉电反灌、独立电源伪跟踪、手序开机限流与低温启动失败来自实验室/小批试产案例，需按具体板卡、电源与拓扑复核。</li></ul>`,35)])])}const u=e(a,[["render",o]]);export{p as __pageData,u as default};
