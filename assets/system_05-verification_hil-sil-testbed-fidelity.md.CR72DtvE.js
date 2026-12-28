import{_ as s,o as e,c as o,a6 as n}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"HIL/SIL 与测试台保真度：实时步长、IO 延迟与模型误差","description":"HIL 台架判“通过”，样机阶跃超调却是 21.5%。本文用一阶对象加 PI 控制的可运行仿真，复算 1 ms、5 ms、10 ms 步长与 5 ms 回路延迟下的超调、调节时间和相位滞后，讲清 MIL/SIL/PIL/HIL 的保真度边界、实时预算与台架标定方法。","frontmatter":{"title":"HIL/SIL 与测试台保真度：实时步长、IO 延迟与模型误差","description":"HIL 台架判“通过”，样机阶跃超调却是 21.5%。本文用一阶对象加 PI 控制的可运行仿真，复算 1 ms、5 ms、10 ms 步长与 5 ms 回路延迟下的超调、调节时间和相位滞后，讲清 MIL/SIL/PIL/HIL 的保真度边界、实时预算与台架标定方法。","outline":[2,3]},"headers":[],"relativePath":"system/05-verification/hil-sil-testbed-fidelity.md","filePath":"system/05-verification/hil-sil-testbed-fidelity.md","lastUpdated":1798321525000}'),d={name:"system/05-verification/hil-sil-testbed-fidelity.md"};function a(i,t,r,l,m,I){return e(),o("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">系统 · 05 验证、确认与量产 · HIL/SIL 与测试台保真度</div><h1>HIL/SIL 与测试台保真度：实时步长、IO 延迟与模型误差</h1><p class="doc-lead"> 台架上阶跃超调 4.1%，评审签字“通过”；同一版控制参数上样机，超调 21.5%，过流保护动作。回头查，HIL 台架没注入 5 ms 的总线/IO 延迟；把模型步长从 1 ms 放到 10 ms，台架又报 26% 超调，把合格说成不合格。HIL/SIL 的价值不在于“有个实时仿真器”，而在于台架自身的步长、延迟、抖动与模型误差被标定过，能说清哪些结论能外推到样机、哪些不能。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-VER-XIL</span><span class="chip">维度：05 验证、确认与量产 / HIL/SIL 与测试台保真度</span><span class="chip">对象：控制器 HIL 台架、SIL/PIL 仿真、实时步长与 IO 链路</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>HIL 的“通过”只对台架所代表的那条闭环成立</strong>：模型参数、步长、IO/总线延迟、调度抖动、传感器与执行器动态，任何一项偏离真实系统，结论就可能翻转。</li><li><strong>步长与延迟都改变相位</strong>：离散执行带来约半个步长的零阶保持（ZOH）等效延迟；每 1 ms 延迟在 6 Hz 处约是 2.2° 相位。漏建模会低报超调，步长过粗或重复计入延迟会高报超调。</li><li><strong>先保实时，再谈精度</strong>：WCET 加调度/中断抖动必须稳定低于步长截止期；一次超时就是一次额外的可变延迟。实时预算与模型精度要同时验收。</li></ul></div><h2 id="一、工程现场-台架通过、样机超调-差在没建模的-5-ms" tabindex="-1">一、工程现场：台架通过、样机超调，差在没建模的 5 ms <a class="header-anchor" href="#一、工程现场-台架通过、样机超调-差在没建模的-5-ms" aria-label="Permalink to &quot;一、工程现场：台架通过、样机超调，差在没建模的 5 ms&quot;">​</a></h2><p>某电机控制器项目在 HIL 台架上验证转速环。台架用虚拟被控对象加真实控制器，步长 1 ms，阶跃给定从 0 到额定转速，要求超调不超过 15%、调节时间不超过 80 ms。第一次测试超调 4.1%、调节时间 54.8 ms，结论“裕量充足”。控制参数冻结后上样机，同一阶跃给定在额定电压与常温下实测超调 21.5%，触发过流保护；换电感与采样电阻仍复现。</p><p>联合排查把差异拆成两段。第一段在台架侧：样机的控制器到功率级要经过 CAN 收发、驱动板隔离与 PWM 更新，实测回路总延迟约 5 ms，而台架只连了实时 IO，模型里这条延迟是 0。把 5 ms 注入闭环后，台架超调从 4.1% 升到 21.5%，与样机一致。第二段是有人为了“让仿真更准”，把台架步长直接改成 10 ms，结果未注入延迟就报 26.0% 超调，把本来合格的控制参数判成不合格；这 26% 主要是 10 ms 步长带来的零阶保持与相位损失，而不是真实系统的行为。</p><p>实时预算也藏着问题。台架控制任务 WCET 实测 0.62 ms，看似 1 ms 周期绰绰有余；叠加 450 us 通信中断与调度抖动后最坏达到 1.070 ms，超过截止期。超时后控制量晚一个周期生效，等效又增加 1 ms 延迟且随负载波动，这解释了台架上偶发的“分数抖动”。</p><h2 id="二、边界与概念-mil、sil、pil、hil-各证明什么" tabindex="-1">二、边界与概念：MIL、SIL、PIL、HIL 各证明什么 <a class="header-anchor" href="#二、边界与概念-mil、sil、pil、hil-各证明什么" aria-label="Permalink to &quot;二、边界与概念：MIL、SIL、PIL、HIL 各证明什么&quot;">​</a></h2><p><strong>MIL</strong> 在纯仿真环境运行控制模型与被控模型，适合算法早期验证与参数扫描；<strong>SIL</strong> 运行控制软件，但仍与被控模型同主机，无法证明实时性与目标编译器行为；<strong>PIL</strong> 把控制代码放到目标处理器或指令集仿真器，验证编译产物、数值精度与部分时序，但 IO 仍多是虚拟的；<strong>HIL</strong> 让真实控制器经真实 IO/总线连接实时仿真的被控对象，验证外围电路、驱动、通信、故障注入与实时闭环。四者不是替代关系：越往后越接近实物，但被控模型与接口仿真始终是“替代品”，保真度必须单独论证。</p><p>注意术语：HIL/SIL 里的 SIL 指 Software-in-the-Loop，不是功能安全标准里的 Safety Integrity Level。<strong>保真度（fidelity）</strong> 与精度不同：精度是模型输出与真值的偏差；保真度是台架相对真实系统在关键行为上的等效程度。台架可能精度不错却漏掉 5 ms 通信延迟，导致稳定性判断错误。保真度至少四层：模型（方程、非线性、参数随工况）、时序（步长、抖动、超时、求解器）、接口（ADC/PWM 分辨率、更新率、总线延迟与丢包、传感器动态）、环境与故障（温度、电压、负载突变、注入位置）。</p><div class="table-wrap"><table class="data"><caption>表 1 · MIL / SIL / PIL / HIL 的验证对象与保真度边界（条件：以嵌入式控制器与电力电子/电机闭环为例；平台、步长与工具链以项目验证计划为准）</caption><thead><tr><th>平台</th><th>运行对象</th><th>主要能回答</th><th>典型保真度盲区</th><th>必要证据</th></tr></thead><tbody><tr><td>MIL</td><td>控制模型 + 被控模型</td><td>算法、参数范围、边界工况</td><td>定点量化、调度、IO 延迟、驱动电路</td><td>模型版本、参数与测试结果</td></tr><tr><td>SIL</td><td>控制软件 + 被控模型</td><td>代码逻辑、接口协议、数值行为</td><td>目标 CPU 时序、编译器差异、真实 IO</td><td>源码版本、桩与覆盖率</td></tr><tr><td>PIL</td><td>目标代码 + 被控模型</td><td>指令集、数值精度、部分执行时间</td><td>真实外设、总线延迟、并发中断</td><td>目标产物与指令周期</td></tr><tr><td>HIL</td><td>真实控制器 + 实时被控模型</td><td>闭环稳定性、驱动/总线、故障注入</td><td>模型误差、IO 延迟、调度抖动、传感器动态</td><td>标定报告、延迟、WCET、抖动</td></tr><tr><td>样机/台架</td><td>控制器 + 真实功率级与负载</td><td>真实闭环、热与电磁、现场工况</td><td>环境覆盖、安全边界、批次差异</td><td>测试台账与环境条件</td></tr></tbody></table></div><h2 id="三、原理与模型-等效延迟、相位与实时预算" tabindex="-1">三、原理与模型：等效延迟、相位与实时预算 <a class="header-anchor" href="#三、原理与模型-等效延迟、相位与实时预算" aria-label="Permalink to &quot;三、原理与模型：等效延迟、相位与实时预算&quot;">​</a></h2><p>在离散闭环里，控制量每个步长更新一次并保持到下一步，这个零阶保持可以用约半个步长的纯延迟近似；再加上测量滤波、总线传输、IO 刷新、执行器响应，回路总等效延迟为 <code>T_eff ≈ Ts/2 + T_io + T_bus + T_filt + T_act</code>。延迟不改变幅值，却按频率线性吃掉相位：<code>相位滞后 ≈ 360 × f × T_eff</code>。相位裕度被吃掉后，阶跃响应会出现超调增大、调节时间变长，严重时振荡。若 HIL 没有把 IO/总线延迟放进模型，它测到的是“理想通信”的闭环；若把步长放粗又不校准，它测到的是“额外 ZOH 延迟”的闭环，两种都会偏离真实系统。</p><p>实时预算同样影响闭环。设控制周期为 T，最坏执行时间为 WCET，调度与中断抖动上限为 J，则必须满足 <code>WCET + J ≤ T</code>；一旦超时，控制输出要么晚一拍生效，要么被截断/丢弃，等效为随时间变化的额外延迟。WCET 不只是模型积分时间，还包括 IO 驱动、总线收发、数据记录、通信服务与故障注入器；实测中位数低不代表最坏情况安全。步长越小，ZOH 延迟越小、积分越准，但实时预算越紧；步长越大越从容，却引入更多相位损失，并可能漏掉高频动态。</p><pre><code>离散闭环的等效延迟与相位预算（示意）：
  T_eff ≈ Ts/2 + T_io + T_bus + T_filt + T_act
  相位滞后 ≈ 360 × f × T_eff
  实时约束：WCET + J ≤ Ts（且 WCET 含 IO、总线、记录与注入器）
  标定目标：HIL 的 T_eff 分布 ≈ 真实系统的 T_eff 分布（或落在保守上界）
  判据示例：超调 ≤ 15%，调节时间 ≤ 80 ms（2% 带），稳态误差 ≤ 0.5%</code></pre><h2 id="四、可运行-demo-1-ms-与-10-ms-步长、5-ms-回路延迟的阶跃响应" tabindex="-1">四、可运行 Demo：1 ms 与 10 ms 步长、5 ms 回路延迟的阶跃响应 <a class="header-anchor" href="#四、可运行-demo-1-ms-与-10-ms-步长、5-ms-回路延迟的阶跃响应" aria-label="Permalink to &quot;四、可运行 Demo：1 ms 与 10 ms 步长、5 ms 回路延迟的阶跃响应&quot;">​</a></h2><p>脚本用一阶对象（时间常数 20 ms）加 PI 控制（Kp=1.8、Ki=140）模拟阶跃给定，真值积分步长 0.05 ms；<code>simulate(ts, latency)</code> 同时改变回路步长 <code>ts</code> 与额外注入延迟 <code>latency</code>。六种场景覆盖真实 ECU、HIL 未注入延迟、步长放粗与注入延迟的对照。仅用 Python 标准库，保存为 <code>hil_fidelity.py</code> 运行即可复现。</p><pre><code># hil_fidelity.py -- 一阶对象 + PI 控制：HIL 步长与回路延迟对阶跃响应的影响（构造示例）
import sys
sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
TAU = 0.020          # 被控对象时间常数 20 ms
KP, KI = 1.8, 140.0  # PI 参数
DT = 0.00005         # 真值积分步长 0.05 ms
T_END = 0.25         # 仿真 250 ms
def simulate(ts, latency):
    &quot;&quot;&quot;ts: 回路离散执行步长(s)；latency: 额外注入的总线/IO 延迟(s)。&quot;&quot;&quot;
    n = int(round(T_END / DT))
    ctrl_every = int(round(ts / DT))
    delay_steps = int(round(latency / DT))
    y, integ, cmd = 0.0, 0.0, 0.0
    hist, ys = [], []
    for k in range(n):
        if k % ctrl_every == 0:
            e = 1.0 - y
            integ = min(2.0, max(-2.0, integ + KI * e * ts))
            cmd = min(10.0, max(0.0, KP * e + integ))
        hist.append(cmd)
        u = hist[k - delay_steps] if k &gt;= delay_steps else 0.0
        y += DT * (u - y) / TAU
        ys.append(y)
    overshoot = (max(ys) - 1.0) * 100.0
    last_out = 0.0
    for i, v in enumerate(ys):
        if abs(v - 1.0) &gt; 0.02:
            last_out = (i + 1) * DT
    sse = abs(1.0 - sum(ys[-400:]) / 400.0)
    return overshoot, last_out * 1000.0, sse
print(&quot;一、阶跃响应指标（参考 1.0；超调判据 15%，调节时间判据 80 ms、2% 带）&quot;)
print(&quot;场景 | 步长 Ts | 注入延迟 L | 超调% | 调节时间 ms | 稳态误差 | 判定&quot;)
cases = [
    (&quot;真实 ECU（1 kHz + 5 ms 总线/IO 延迟）&quot;, 0.001, 0.005),
    (&quot;HIL 1 ms 步长，未注入延迟&quot;, 0.001, 0.000),
    (&quot;HIL 5 ms 步长，未注入延迟&quot;, 0.005, 0.000),
    (&quot;HIL 10 ms 步长，未注入延迟&quot;, 0.010, 0.000),
    (&quot;HIL 1 ms 步长 + 注入 5 ms 延迟&quot;, 0.001, 0.005),
    (&quot;HIL 5 ms 步长 + 注入 5 ms 延迟&quot;, 0.005, 0.005),
]
for name, ts, lat in cases:
    os_, st, sse = simulate(ts, lat)
    verdict = &quot;通过&quot; if (os_ &lt;= 15.0 and st &lt;= 80.0) else &quot;不通过&quot;
    print(f&quot;{name} | {ts*1000:.0f} ms | {lat*1000:.0f} ms | {os_:.1f} | {st:.1f} | {sse:.4f} | {verdict}&quot;)
print(&quot;二、在 6 Hz 带宽处，各环节带来的相位滞后（360 x f x 等效延迟）&quot;)
for desc, lag in ((&quot;1 ms 步长（ZOH 等效 0.5 ms）&quot;, 0.0005),
                  (&quot;5 ms 步长（ZOH 等效 2.5 ms）&quot;, 0.0025),
                  (&quot;4 ms 总线/IO 延迟&quot;, 0.004),
                  (&quot;5 ms 总线/IO 延迟&quot;, 0.005),
                  (&quot;10 ms 步长（ZOH 等效 5 ms）&quot;, 0.005)):
    print(f&quot;  {desc}: {360 * 6.0 * lag:.1f} deg&quot;)
print(&quot;三、实时预算：WCET 0.62 ms，截止期 1 ms&quot;)
wcet, period = 0.62, 1.0
print(f&quot;  单次执行利用率 = {wcet/period*100:.0f}%，静态余量 = {(period-wcet)*1000:.0f} us&quot;)
for extra in (0.15, 0.30, 0.45):
    print(f&quot;  叠加 {extra*1000:.0f} us 中断/调度抖动 -&gt; 最坏 {wcet+extra:.3f} ms，{&#39;超时&#39; if wcet+extra &gt; period else &#39;仍满足截止期&#39;}&quot;)</code></pre><p>运行脚本，实际输出如下（Python 3.12）：</p><pre><code>一、阶跃响应指标（参考 1.0；超调判据 15%，调节时间判据 80 ms、2% 带）
场景 | 步长 Ts | 注入延迟 L | 超调% | 调节时间 ms | 稳态误差 | 判定
真实 ECU（1 kHz + 5 ms 总线/IO 延迟） | 1 ms | 5 ms | 21.5 | 43.6 | 0.0000 | 不通过
HIL 1 ms 步长，未注入延迟 | 1 ms | 0 ms | 4.1 | 54.8 | 0.0000 | 通过
HIL 5 ms 步长，未注入延迟 | 5 ms | 0 ms | 3.9 | 44.5 | 0.0000 | 通过
HIL 10 ms 步长，未注入延迟 | 10 ms | 0 ms | 26.0 | 31.2 | 0.0000 | 不通过
HIL 1 ms 步长 + 注入 5 ms 延迟 | 1 ms | 5 ms | 21.5 | 43.6 | 0.0000 | 不通过
HIL 5 ms 步长 + 注入 5 ms 延迟 | 5 ms | 5 ms | 44.4 | 71.3 | 0.0000 | 不通过
二、在 6 Hz 带宽处，各环节带来的相位滞后（360 x f x 等效延迟）
  1 ms 步长（ZOH 等效 0.5 ms）: 1.1 deg
  5 ms 步长（ZOH 等效 2.5 ms）: 5.4 deg
  4 ms 总线/IO 延迟: 8.6 deg
  5 ms 总线/IO 延迟: 10.8 deg
  10 ms 步长（ZOH 等效 5 ms）: 10.8 deg
三、实时预算：WCET 0.62 ms，截止期 1 ms
  单次执行利用率 = 62%，静态余量 = 380 us
  叠加 150 us 中断/调度抖动 -&gt; 最坏 0.770 ms，仍满足截止期
  叠加 300 us 中断/调度抖动 -&gt; 最坏 0.920 ms，仍满足截止期
  叠加 450 us 中断/调度抖动 -&gt; 最坏 1.070 ms，超时</code></pre><p>结果分三组读。第一组是保真度：真实系统（1 ms 步长 + 5 ms 延迟）超调 21.5%，不通过；HIL 在 1 ms 步长下不注入延迟只得 4.1%，在 5 ms 步长下只得 3.9%，都把不合格判成通过——步长本身带来的 ZOH 延迟很小，远不足以代表 5 ms 回路延迟。反过来，HIL 把步长直接放到 10 ms、不注入延迟会得到 26.0%，把合格的控制参数误判为不合格。把 5 ms 延迟注入后，1 ms 步长的 HIL 给出 21.5%，与真实系统逐项一致；而 5 ms 步长再叠加 5 ms 注入延迟得到 44.4%，这是把步长内生的 ZOH 延迟与额外延迟重复计入、高估了风险。标定时应让台架“总等效延迟”等于真实链路，而不是把最粗步长和最大延迟粗暴相加。</p><p>第二组把相位账翻开：在 6 Hz 带宽处，1 ms 步长的 ZOH 仅约 1.1°，5 ms 延迟约 10.8°，10 ms 步长约 10.8°（相当于额外 5 ms 等效延迟）。对 20 ms 时间常数的对象，10 ms 步长已与回路延迟同量级。第三组是实时预算：静态余量 380 us 看似不少，但叠加 300 us 抖动后最坏 0.920 ms 已贴边，450 us 则超时；一旦超时，控制输出实际生效会再晚一个周期，且抖动随通信负载变化，标定结果不再稳定。Demo 是简化的线性示例，真实电机还有电流环、死区、PWM 饱和与采样噪声，延迟影响随工况变化，必须用实测延迟分布与台架—样机对比校准。</p><h2 id="五、失效反例-hil-台架最常见的四种误判" tabindex="-1">五、失效反例：HIL 台架最常见的四种误判 <a class="header-anchor" href="#五、失效反例-hil-台架最常见的四种误判" aria-label="Permalink to &quot;五、失效反例：HIL 台架最常见的四种误判&quot;">​</a></h2><p>一是<strong>用 HIL 通过替代样机验证</strong>：台架正常工况全过就签字放行，未覆盖真实通信延迟、IO 抖动与传感器动态。二是<strong>只测理想时序</strong>：从不注入最坏延迟、丢包、抖动与超时；正常跑通不等于最坏工况稳定。三是<strong>步长与实时预算脱节</strong>：盲目缩小步长致 WCET 超截止期、偶发超时；或放粗步长却不重标定相位与延迟。四是<strong>标定与验证数据混用</strong>：同一批数据拟合参数又证明模型正确，换工况就偏。此外，线性化覆盖不到饱和、死区与温度漂移，保护逻辑在 HIL 中被旁路，也会让故障路径漏检。</p><div class="table-wrap"><table class="data"><caption>表 2 · 测试台失真来源、表现与校准动作（条件：以闭环控制 HIL/SIL 为对象；量级为示例，具体按被控对象带宽、通信链路与实测确定）</caption><thead><tr><th>失真来源</th><th>典型表现</th><th>方向</th><th>校准/验证动作</th></tr></thead><tbody><tr><td>IO/总线延迟未建模</td><td>超调低报，稳定性虚高</td><td>乐观</td><td>实测延迟分布，注入最坏延迟与抖动；台架—样机同向量对比</td></tr><tr><td>步长过粗或重复计延迟</td><td>超调高报，误判不合格</td><td>悲观</td><td>按带宽选步长；ZOH 等效延迟单独标定，不与注入延迟重复相加</td></tr><tr><td>WCET 或抖动超截止期</td><td>偶发晚一拍、分数抖动</td><td>不稳定</td><td>实测 WCET 分布并留余量；过载检测与最坏情况测试</td></tr><tr><td>传感器/执行器动态缺失</td><td>高频振荡、相位裕度偏大</td><td>乐观</td><td>加入采样保持、滤波、PWM 饱和与死区；扫频对比</td></tr><tr><td>参数用标定数据验证</td><td>台架很准、换工况就偏</td><td>过拟合</td><td>标定与验证数据分离；覆盖温度、电压、负载与老化</td></tr><tr><td>保护/故障路径被旁路</td><td>功能通过、异常不动作</td><td>漏检</td><td>故障注入纳入 HIL 回归；核验阈值、响应时间与恢复</td></tr></tbody></table></div><h2 id="六、把保真度写进测试计划-落地清单" tabindex="-1">六、把保真度写进测试计划：落地清单 <a class="header-anchor" href="#六、把保真度写进测试计划-落地清单" aria-label="Permalink to &quot;六、把保真度写进测试计划：落地清单&quot;">​</a></h2><ol class="steps"><li><strong>先定义真实链路的时序画像</strong>：测控制器到执行器、传感器到控制器的端到端延迟分布（中位数、P95、最坏）及总线负载、丢包、任务抖动；没有画像，HIL 的“实时”无从校准。</li><li><strong>把模型误差与接口误差分开列账</strong>：参数辨识、线性化/降阶、传感器与执行器动态、ADC/PWM 量化分别标注来源与量级，并在关键工况用样机数据核对。</li><li><strong>按带宽选步长，而非按习惯选 1 ms</strong>：使 ZOH 等效延迟相对被控对象带宽的相位损失可接受，同时给 WCET 留余量；改步长必须重跑同一组向量并更新判据。</li><li><strong>单独标定等效延迟</strong>：用扫频或阶跃对比确认台架与样机的相位/超调一致；注入延迟取实测分布上界，但不要把 ZOH 等效延迟重复加进注入器。</li><li><strong>实测 WCET 与抖动，不只看平均</strong>：覆盖最大通信负载、最坏中断组合、记录与注入器全开；把“WCET+抖动低于截止期”作为台架准入条件，超时要检测告警。</li><li><strong>做背靠背对比</strong>：同一组输入、工况与判据分别在 HIL 与样机执行，比较超调、调节时间、稳态误差与故障响应；差异超预算要定位到模型、时序还是环境。</li><li><strong>把故障与最坏工况纳入回归</strong>：延迟突增、丢包、传感器漂移、执行器饱和、过温降额不能只做正常工况；模型、IO 卡、驱动或调度配置变更加跑保真度回归。</li><li><strong>结论写清外推边界</strong>：HIL 报告声明适用工况、未建模项与已验证范围；安全或现场工况结论需样机、环境试验或现场数据补证，不能用“HIL 通过”替代全部验证。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜ISO 26262-6:2018 <em>Road vehicles — Functional safety — Part 6: Product development at the software level</em></strong>（版本以 ISO 官方发布为准）：软件级验证方法、HIL 与背靠背测试要求；背靠背对比思路与之相符，具体条款与适用等级以原文为准。</li><li><strong>A｜IEC 61508-3:2010 <em>Functional safety of electrical/electronic/programmable electronic safety-related systems — Part 3: Software requirements</em></strong>（版本以 IEC 官方发布为准）：软件验证、测试环境与工具置信度要求；本文未引用其具体表格。</li><li><strong>A｜ISO 26262-4:2018 / ISO 26262-5:2018（系统级与硬件级产品开发，版本以 ISO 官方发布为准）</strong>：系统集成、硬件在环与安全相关测试的工程背景；具体测试选择按项目安全计划确定。</li><li><strong>B｜Law, A. M. &amp; Kelton, W. D., <em>Simulation Modeling and Analysis</em>（版本以 McGraw-Hill 最新出版为准）</strong>：仿真建模、步长选择、输出分析与验证确认方法；本文的步长与延迟示例是简化控制仿真，不是对该书的复述。</li><li><strong>B｜Cellier, F. E. &amp; Kofman, E., <em>Continuous System Simulation</em>（2006，Springer）</strong>：连续系统仿真、数值积分与实时仿真基础。</li><li><strong>B｜dSPACE、MathWorks、NI 等实时仿真/HIL 平台官方文档（以厂商官网当前版本为准）</strong>：HIL 硬件、IO 延迟、步长、任务抖动与模型接口配置；参数与测量方法须按所选平台核实。</li><li><strong>D｜本文构造 Demo</strong>：一阶对象（τ=20 ms）、PI 参数、六种场景的超调/调节时间、6 Hz 相位滞后与 WCET 叠加抖动结果，均为 <code>hil_fidelity.py</code> 的简化模型输出，不代表任何真实 ECU、电机或台架的实测数据。</li></ul><p><strong>边界与未验证事项</strong>：本文是 HIL/SIL 保真度的方法与演示，不构成功能安全认证或台架验收结论。真实系统的延迟、抖动、模型误差与执行器动态需通过实测与样机对比获得；Demo 未包含电流环、PWM 饱和、死区、传感器噪声、求解器差异、总线丢包与多任务调度交互，这些会显著改变结果。步长、判据与延迟注入上界应结合对象带宽、安全目标与实测确定；工具链的实时性能声明应在本机与目标负载下重新验证。</p>`,29)])])}const p=s(d,[["render",a]]);export{u as __pageData,p as default};
