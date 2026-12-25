import{_ as s,o as d,c as e,a6 as n}from"./chunks/framework.CQJJZeXE.js";const V=JSON.parse('{"title":"双向电源与电池模拟：充放电循环、内阻与源/载无缝切换","description":"说明双向电源与电池模拟器如何切换源/载、模拟 OCV 与内阻、做 CC-CV 循环与回馈能量统计，并用可运行 Demo 复算 20 ms 切换死区带来的电压跳变与效率差异。","frontmatter":{"title":"双向电源与电池模拟：充放电循环、内阻与源/载无缝切换","description":"说明双向电源与电池模拟器如何切换源/载、模拟 OCV 与内阻、做 CC-CV 循环与回馈能量统计，并用可运行 Demo 复算 20 ms 切换死区带来的电压跳变与效率差异。","outline":[2,3]},"headers":[],"relativePath":"device/05-sources-loads/10-bidirectional-battery-sim.md","filePath":"device/05-sources-loads/10-bidirectional-battery-sim.md","lastUpdated":1798114082000}'),o={name:"device/05-sources-loads/10-bidirectional-battery-sim.md"};function r(a,t,i,c,l,C){return d(),e("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">设备 · 05 电源与负载 · 双向电源与电池模拟</div><h1>双向电源与电池模拟：充放电循环、内阻与源/载无缝切换</h1><p class="doc-lead"> 用电池模拟器测充电器或 BMS 时，同一个端子先要吸收充电电流（sink），再要输出放电电流（source）；切换瞬间的死区、电流过冲与端电压跳变，可能让 BMS 误判过压、让充电器提前终止。本文从双向电源的 V-I 工作区讲起，说明 OCV 与内阻设定、CC-CV 循环、能量回馈与源/载切换的验收，并用可运行 Demo 复算 4S 5 Ah 电池组的充放电与 20 ms 死区。源/载切换、内阻模拟与能量回馈是三条必须分别验收的主线。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-SRC-10</span><span class="chip">维度：05 · 电源与负载</span><span class="chip tone-brand">对象：双向电源 / 电池模拟器 / 充电器与 BMS 测试</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住：电池模拟器不是“电压源 + 电阻”，双向电源也不是“能吸能的电源”</div><p>电池模拟器的核心是“按电池的 V–I–SOC 关系输出”：开路电压随 SOC 变化，端电压随电流因 R<sub>0</sub> 与极化网络而升降，SOC 由安时积分推进。双向电源只解决了“电流能正能负”，还要看它能否在零电流附近连续、稳定地换向，能否承受被测件的回馈功率，以及 CV/CC 环路在电池阻抗下是否稳定。把“能吸能”当成“能无缝切换”，是充电器/BMS 测试里最常见的误判。</p></div><p><strong>现场场景（构造案例）。</strong> 一家做 4S 锂电充电器的团队用一台双向电源当“电池模拟器”：设 16.8 V、内阻 25 mΩ，前段恒流 5 A、后段恒压 16.8 V，充电完成后立即切到 20 A 放电，用来验证充电器在“充满后反转”工况下的保护。测试中 BMS（电池管理系统，Battery Management System）偶发报单体过压，充电器也会提前结束恒压；示波器抓到一个现象：电流从 +10 A 切到 −10 A 的 20 ms 里，端电压从约 15.15 V 跌到 14.90 V，再跌到 14.45 V，中间出现一个平台；BMS 的采样恰好落在平台附近，误以为电压跌落触发欠压/重新启动。根因不是 BMS，也不是充电器，而是模拟器用了机械继电器切换源/载，存在 20 ms 死区。改用支持源/载无缝切换的双向输出级后，同样曲线不再出现平台；但另一个问题浮现：模拟器把“内阻”做成了电压环的高速补偿，端电压几乎不随负载变化，充电器在 CV 阶段读到的电压比真实电池“硬”，截止电流与真实电池不一致。 </p><p> 这两个问题分别对应“模式切换”和“电池模型实现”。本文先厘清双向电源的工作区与电池模拟器的模型，再讨论源/载切换的物理与验收，最后给出可运行 Demo、失效反例与安全清单。电池等效模型、内阻测量方法与循环仪基础见 <a href="/device/05-sources-loads/06-battery-test-equipment.html">电池模拟器、循环测试与内阻测量</a>；电源的恒压/恒流环路与远端补偿见 <a href="/device/05-sources-loads/03-dc-power-supply.html">直流电源</a>；环路稳定性测量的通用方法见 <a href="/device/05-sources-loads/09-loop-stability-measurement.html">环路稳定性测量</a>。 </p><h2 id="源、载与双向-先看清电流和功率的方向" tabindex="-1">源、载与双向：先看清电流和功率的方向 <a class="header-anchor" href="#源、载与双向-先看清电流和功率的方向" aria-label="Permalink to &quot;源、载与双向：先看清电流和功率的方向&quot;">​</a></h2><p> 以电池端子为参考，约定电流 I 流入电池为正（充电），流出电池为负（放电）；端电压 V 始终为正。对电池模拟器而言，I &gt; 0 时外部充电器在向它灌电流，模拟器处于吸收（sink）状态；I &lt; 0 时外部负载或 BMS 在取电，模拟器处于输出（source）状态。功率 P = V·I：I &gt; 0 时功率从外部流入模拟器，I &lt; 0 时功率从模拟器流向外部。很多双向电源只支持正电压下的正/负电流（V &gt; 0、I 可正可负）——严格说是两个象限；若还要支持电压反极性（例如反接、负压测试），才需要四象限。选型时要看规格书里的“源/载两象限”能力与吸收功率，而不是“双向”两个字。 </p><pre><code>【电池端子约定与功率方向（本页约定）】
  I &gt; 0：电流流入电池（充电）→ 模拟器吸收（sink）；P = V·I &gt; 0 从外部流入模拟器
  I &lt; 0：电流流出电池（放电）→ 模拟器输出（source）；P = V·I &lt; 0 从模拟器流向外部
  V &gt; 0：始终为正（4S 锂电约 12.0–16.8 V；本页算例）

  电池模拟器输出： V_term = OCV(SOC) + I·R0 + V_RC
  其中：           dSOC/dt = I / (3600·Ah)            （I 以 A 计，Ah 为额定容量）
                   dV_RC/dt = I/C1 − V_RC/(R1·C1)     （一阶 RC 极化，时间常数 τ = R1·C1）
  充电： I &gt; 0 → V_term 高于 OCV；放电： I &lt; 0 → V_term 低于 OCV。
  吸收/回馈： sink 时的能量可以回馈电网、回馈母线或耗散为热；
              具体取决于双向电源拓扑、效率与并网/防孤岛条件，必须看手册与现场配电。

“无缝切换”指什么：I 从正到负（或反之）穿过零时，输出级不经过机械断开的死区，
                电流保持连续、可控；端电压的阶跃只来自电池模型与负载，而不是继电器。
  验收量：零电流驻留时间、零交叉延迟、电流过冲、端电压跳变/恢复时间、切换前后效率。</code></pre><p> 对充电器测试来说，模拟器主要工作在 sink；对 BMS 放电/负载测试，主要工作在 source；很多“充电器 + BMS”联调会在一次测试中同时经历两者。此时源/载的切换不是“另一次测试”，而是测试曲线的一部分：CC 阶段恒流充电、CV 阶段电流衰减、充电结束与放电开始之间电流过零。如果模拟器的输出级需要机械开关换向，或者电流环在零附近有死区，端电压与电流就会在切换点出现台阶或停顿；BMS 的电压采样、充电器的截止判断、安时积分都可能被这些“测试设备制造出来”的瞬态干扰。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 电池端子四个方向的工作区（以 V &gt; 0 的 4S 锂电为例；电池模拟器通常覆盖前两行，负压反极性才需要后两行）</caption><thead><tr><th>V_term</th><th>I（流入电池为正）</th><th>功率方向</th><th>模拟器角色</th><th>典型场景</th><th>设备要求</th></tr></thead><tbody><tr><td>&gt; 0</td><td>I &gt; 0</td><td>外部 → 模拟器</td><td>sink（吸收/充电）</td><td>充电器 CC/CV 测试、能量回馈</td><td>吸收电流与功率、回馈或耗散能力、CV 环路</td></tr><tr><td>&gt; 0</td><td>I &lt; 0</td><td>模拟器 → 外部</td><td>source（输出/放电）</td><td>BMS 放电、负载阶跃、车用负载</td><td>输出电压/电流、源内阻、限流与保护</td></tr><tr><td>&lt; 0</td><td>I &gt; 0 或 I &lt; 0</td><td>双向</td><td>四象限（反压）</td><td>反接、负压、电机反电动势</td><td>双极性输出、四象限能力；多数电池模拟不需要</td></tr><tr><td>≈ 0（切换点）</td><td>I 过零</td><td>≈ 0</td><td>源/载过渡</td><td>充电结束转放电、负载卸载</td><td>无死区换向、零附近环路稳定、无电压台阶</td></tr></tbody></table></div><h2 id="电池模型-ocv、r0、rc-与-soc-推进" tabindex="-1">电池模型：OCV、R0、RC 与 SOC 推进 <a class="header-anchor" href="#电池模型-ocv、r0、rc-与-soc-推进" aria-label="Permalink to &quot;电池模型：OCV、R0、RC 与 SOC 推进&quot;">​</a></h2><p> 在电池测试里，模拟器常被设成“OCV–SOC 曲线 + 欧姆内阻 R0 + 一阶/二阶 RC 极化”。OCV 是 SOC 与温度的函数，通常由电芯厂数据或实验室低倍率充放电曲线得到；R0 决定负载阶跃时的瞬时压降；R1、C1 决定数秒到数十秒的极化与回弹；SOC 由安时积分推进，并在静置时用 OCV 校正。真实电池还有滞回、充电/放电内阻不对称、扩散、温度依赖、自放电与老化，这些不是“加一个电阻”能覆盖的。 </p><p> “内阻设定”尤其容易被实现方式破坏。如果模拟器的电压环带宽很高、输出阻抗很低，它会在负载阶跃后迅速把端电压拉回设定值，DUT 看到的就不是“有内阻的电池”，而是“理想电压源 + 一点瞬态”。正确的做法是让输出阻抗由模型（R0 + RC）决定，或者用“电池模式”直接把 V = OCV + I·R0 + V_RC 作为受控量；这要求电流环/电压环的带宽与模型时间常数匹配，且不能把 R0 补偿掉。验收时用阶跃负载对比：给定 10 A 放电，端电压应在 1 ms 内下跌约 I·R0，然后在 τ = R1·C1 的时间尺度上继续下跌约 I·R1，最后稳态为 OCV − I·(R0 + R1)。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 真实电池与电池模拟器的能力差异（用于判断“哪些测试可以在模拟器上做、哪些必须回真实电芯”；不构成具体产品指标）</caption><thead><tr><th>现象 / 参数</th><th>真实电池</th><th>模拟器常见实现</th><th>对测试的影响 / 边界</th></tr></thead><tbody><tr><td>OCV–SOC 曲线</td><td>随温度、老化、充电/放电方向变化，存在滞回</td><td>一维查表 + 插值；有的支持温度/滞回</td><td>BMS 的 SOC 估计、OCV 校正、低 SOC 告警需用真实电芯数据校准；模拟器只复现你输入的那条曲线</td></tr><tr><td>欧姆内阻 R0</td><td>随 SOC、温度、老化与方向变化</td><td>可设固定 R0，部分支持 R0(SOC,T)</td><td>阶跃响应与限流/保护阈值验证；固定 R0 无法覆盖低温/老化</td></tr><tr><td>极化 / 扩散</td><td>多时间常数，长时回弹、扩散尾</td><td>一阶/二阶 RC，可调 τ</td><td>长时间恒流、脉冲功率（HPPC）、充电截止回弹可能需要更高阶模型或真实电芯</td></tr><tr><td>能量方向</td><td>充电时吸收、放电时输出，可逆但有效率损失</td><td>双向电源可吸/可放；sink 能量可回馈或耗散</td><td>充电器测试必须有足够 sink 能力；回馈效率、谐波与配电容量要核对</td></tr><tr><td>温度 / 老化 / 自放电</td><td>随循环与日历老化变化；有热模型</td><td>通常不建模，或只做简单限值</td><td>寿命、热失控、长期浮充、低温充电等测试不能用简化模拟器替代</td></tr><tr><td>失效与安全</td><td>过充/过放/内短路/热失控风险</td><td>有过压/过流/过温保护，但失效模式不同</td><td>不能把模拟器通过当成电芯安全验证；真实电芯测试需按电池安全规程</td></tr></tbody></table></div><h2 id="源-载切换-死区、过冲与端电压台阶" tabindex="-1">源/载切换：死区、过冲与端电压台阶 <a class="header-anchor" href="#源-载切换-死区、过冲与端电压台阶" aria-label="Permalink to &quot;源/载切换：死区、过冲与端电压台阶&quot;">​</a></h2><p> 双向电源在零电流附近的换向方式，决定了切换质量。机械继电器/接触器切换成本低、隔离好，但有 5–20 ms 的动作时间与抖动，期间电流为零或由续流路径承担，端电压会跳到“开路”值；二极管 OR 型“源 + 载”并联结构简单，但充电电流到零后要等负载把电压拉低才会自然换向，无法做到真正可控的零交叉；背靠背 MOSFET 或推挽/全桥输出级可以做到微秒到亚毫秒级换向，但需要处理体二极管、死区与电流环饱和；专用双向电源通常用高频变换器 + 双向电流控制，切换快、可回馈，但 sink 功率、电压范围与环路稳定仍需按手册核对。 </p><p> 无缝切换的难点不只在功率级，还在控制。电流环在零附近要稳定：接近零时，采样噪声、偏置、电感电流纹波、PWM 死区都可能让控制器在正负之间抖动，表现为零交叉附近的“台阶”或振荡。输出电容与电缆电感会与电流环相互作用；若负载是恒功率负载（例如下游 DC/DC），其负阻特性会降低阻尼；若 CV 环与电池内阻/远端补偿（remote sense）配合不好，切换后可能出现过冲或下垂。验收时要用电流探头与电压探头同时观察：电流过零是否连续、有无过冲/振铃、端电压是否只按模型变化、恢复时间是否在预算内。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 常见双向/源载切换方案的对比（切换时间与损耗为量级示意；具体取决于拓扑、功率等级与厂商实现）</caption><thead><tr><th>方案</th><th>换向方式 / 典型死区</th><th>sink 与回馈</th><th>损耗 / 发热</th><th>适用与验收重点</th></tr></thead><tbody><tr><td>源 + 电子负载并联（二极管 OR）</td><td>依赖电压自然换向，无主动零交叉控制</td><td>电子负载耗散，不回收</td><td>sink 能量全部发热，散热与噪音大</td><td>低成本、慢速测试；不适合快速充放电反转；需防倒灌与环流</td></tr><tr><td>继电器/接触器切换源与载</td><td>机械动作，5–20 ms 死区，有抖动</td><td>sink 可接负载或回馈装置</td><td>接触电阻、电弧与寿命；回馈另算</td><td>慢速切换、隔离要求高；验收零电流平台、电压台阶与接触寿命</td></tr><tr><td>背靠背 MOSFET / 双向 DC-DC</td><td>电子换向，微秒到毫秒级；需管理体二极管与死区</td><td>可回馈母线或电网（视拓扑）</td><td>开关损耗；回馈效率按手册</td><td>快速源/载切换、电池模拟；验收零交叉、过冲、环路稳定性</td></tr><tr><td>专用双向电源（四象限/双向变流器）</td><td>高频变换 + 双向电流控制，通常可无缝</td><td>可回馈，sink 功率/电压范围需核对</td><td>较高效率，仍发热；回馈需并网/防孤岛</td><td>充电器/BMS/储能变流器测试；验收 sink 能力、OVP/OCP、回馈与电网互动</td></tr><tr><td>线性推挽 / 功率运放</td><td>连续、低噪声，带宽高</td><td>吸收/输出双向</td><td>线性损耗大，仅小功率</td><td>小功率精密源、传感器/偏置；不适合大电流电池包</td></tr></tbody></table></div><p> 一个实用的验收方法是“零电流穿越试验”：在被测对象之外，用一台电流探头与电压探头（差分或高共模隔离）同时看模拟器端子的 I、V；先设定正电流（如 +10 A，吸收），保持 2 s，再命令 −10 A（输出），保持 2 s；记录零交叉时间、电流过冲/振铃、端电压在切换前后的值、以及 50 ms / 100 ms 时的恢复。再用“缓慢斜坡电流”（如 ±10 A 在 200 ms 内线性扫过）检查零附近是否出现台阶或抖动；最后做实际 CC-CV 充电与放电切换，确认 BMS/充电器的行为。注意用电流探头测电流时不要破坏接地；被测电池包电压较高时按高压安全规程使用差分探头。 </p><h2 id="可运行-demo-4s-5-ah-电池的-cc-cv-循环、内阻阶跃与-20-ms-死区" tabindex="-1">可运行 Demo：4S 5 Ah 电池的 CC-CV 循环、内阻阶跃与 20 ms 死区 <a class="header-anchor" href="#可运行-demo-4s-5-ah-电池的-cc-cv-循环、内阻阶跃与-20-ms-死区" aria-label="Permalink to &quot;可运行 Demo：4S 5 Ah 电池的 CC-CV 循环、内阻阶跃与 20 ms 死区&quot;">​</a></h2><p> 下面的 Python 脚本（纯标准库）用一个 4S、5 Ah 的简化电池模型复现三件事：① 从 20% SOC 开始，5 A 恒流充电到 16.8 V 再恒压到 0.25 A（C/20），随后 20 A 放电回到 20% SOC，统计安时、能量与能量效率；② 在 50% SOC 做 +10 A → −10 A 的源/载切换，对比“无缝”和“20 ms 死区”的零交叉时间、端电压；③ 做 0→10 A 的充电阶跃，观察 1 ms 与 5 s 的电压变化，对应 R<sub>0</sub> 与 RC 极化。模型参数（OCV 表、R<sub>0</sub> = 25 mΩ、R<sub>1</sub> = 10 mΩ、C<sub>1</sub> = 500 F）是<strong>构造算例</strong>，不对应任何具体电芯；真实测试应以电芯数据与实测内阻为准。 </p><pre><code># demo_bidir_battery.py — 4S 5 Ah 电池模拟器：CC-CV、能量与双向切换
OCV_SOC = [0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]
OCV_V = [12.0, 13.2, 13.8, 14.2, 14.5, 14.8, 15.1, 15.4, 15.7, 16.0, 16.8]
AH = 5.0
R0, R1, C1 = 0.025, 0.010, 500.0
TAU = R1 * C1

def ocv(soc):
    soc = min(1.0, max(0.0, soc))
    for k in range(len(OCV_SOC) - 1):
        if OCV_SOC[k] &lt;= soc &lt;= OCV_SOC[k + 1]:
            f = (soc - OCV_SOC[k]) / (OCV_SOC[k + 1] - OCV_SOC[k])
            return OCV_V[k] + f * (OCV_V[k + 1] - OCV_V[k])
    return OCV_V[-1]

# ---------- Part A: CC-CV charge then 20 A discharge ----------
dt = 1.0
soc, vrc = 0.2, 0.0
e_in = e_out = ah_in = ah_out = 0.0
vmin, vmax = 99.0, 0.0
t = 0.0
while t &lt; 60:                         # rest 60 s
    vrc *= (1 - dt / TAU); t += dt
t_start = t
while True:                           # CC 5 A -&gt; CV 16.8 V
    voc = ocv(soc)
    if voc + 5.0 * (R0 + R1) &lt; 16.8:
        i = 5.0
    else:
        i = max(0.0, min(5.0, (16.8 - voc - vrc) / R0))
    vrc += (i - vrc / R1) / C1 * dt
    v = voc + i * R0 + vrc
    dq = i * dt / 3600.0
    soc += dq / AH
    e_in += v * i * dt / 3600.0
    ah_in += dq
    vmax = max(vmax, v)
    t += dt
    if voc + 5.0 * (R0 + R1) &gt;= 16.8 and i &lt; 0.25:
        break
    if t &gt; 20000:
        break
t_charge = t - t_start
print(f&quot;charge: {ah_in:.3f} Ah, {e_in:.2f} Wh, SOC={soc*100:.2f}%, &quot;
      f&quot;t={t_charge:.0f} s, Vmax={vmax:.3f} V&quot;)
while t &lt; t_charge + 60 + 60:         # rest 60 s
    vrc *= (1 - dt / TAU); t += dt
t_start = t
while soc &gt; 0.2:                      # 20 A discharge to 20% SOC
    i = -20.0
    voc = ocv(soc)
    vrc += (i - vrc / R1) / C1 * dt
    v = voc + i * R0 + vrc
    dq = -i * dt / 3600.0
    soc -= dq / AH
    e_out += v * dq
    ah_out += dq
    vmin = min(vmin, v)
    t += dt
    if t &gt; 30000:
        break
t_discharge = t - t_start
print(f&quot;discharge: {ah_out:.3f} Ah, {e_out:.2f} Wh, SOC={soc*100:.2f}%, &quot;
      f&quot;t={t_discharge:.0f} s, Vmin={vmin:.3f} V&quot;)
print(f&quot;round-trip energy eff = {e_out/e_in*100:.2f}% (Ah ratio {ah_out/ah_in*100:.2f}%)&quot;)

# ---------- Part B: source/load crossover (+10 A -&gt; -10 A) ----------
def crossing(dead_ms):
    soc, vrc, i = 0.5, 10 * R1, 10.0
    dt2, tau = 5e-5, 0.3e-3
    n = int(4.0 / dt2)
    v_cmd_before = v_dead = v_at_205 = None
    t_cross = t_90 = None
    prev = i
    for k in range(n):
        tt = k * dt2
        cmd = 10.0 if tt &lt; 2.0 else -10.0
        if dead_ms and 2.0 &lt;= tt &lt; 2.0 + dead_ms / 1000:
            cmd = 0.0
        i += (cmd - i) * dt2 / tau
        vrc += (i - vrc / R1) / C1 * dt2
        v = ocv(soc) + i * R0 + vrc
        if tt &lt; 2.0:
            v_cmd_before = v
        if dead_ms and abs(tt - (2.0 + dead_ms / 2000)) &lt; dt2 / 2:
            v_dead = v
        if t_cross is None and tt &gt;= 2.0 and prev &gt; 0 &gt;= i:
            t_cross = tt
        if t_90 is None and tt &gt;= 2.0 and i &lt;= -9.0:
            t_90 = tt
        if abs(tt - 2.05) &lt; dt2 / 2:
            v_at_205 = v
        prev = i
    return t_cross, t_90, v_cmd_before, v_dead, v_at_205

for dead in (0, 20):
    tc, t90, vb, vd, v5 = crossing(dead)
    print(f&quot;crossover dead={dead:2d} ms: zero-cross={tc*1e3:.3f} ms, &quot;
          f&quot;t(-9A)={t90*1e3:.3f} ms, V_before={vb:.3f} V, &quot;
          f&quot;V_dead={vd if vd is None else round(vd,3)} V, V@2.05s={v5:.3f} V&quot;)

# ---------- Part C: internal resistance step at 50% SOC ----------
soc, vrc, i = 0.5, 0.0, 0.0
dt3 = 1e-4
v0 = ocv(soc)
vals = {}
for k in range(int(6.0 / dt3)):
    tt = k * dt3
    cmd = 10.0 if tt &gt;= 0.5 else 0.0
    i += (cmd - i) * dt3 / 0.3e-3
    vrc += (i - vrc / R1) / C1 * dt3
    v = ocv(soc) + i * R0 + vrc
    if abs(tt - (0.5 + 0.001)) &lt; dt3 / 2:
        vals[&quot;1ms&quot;] = v
    if abs(tt - (0.5 + 5.0)) &lt; dt3 / 2:
        vals[&quot;5s&quot;] = v
print(f&quot;R step: OCV={v0:.3f} V, after 1 ms={vals[&#39;1ms&#39;]:.3f} V, &quot;
      f&quot;after 5 s={vals[&#39;5s&#39;]:.3f} V&quot;)</code></pre><p> 运行命令：<code>python demo_bidir_battery.py</code>。Python 3.12 实际输出如下；时间步长与模型参数会改变具体数值，但数量关系（R<sub>0</sub> 瞬时压降、RC 慢建立、CC-CV 与能量、死区延迟）应能复现。 </p><pre><code>charge: 3.995 Ah, 61.10 Wh, SOC=99.89%, t=3040 s, Vmax=16.800 V
discharge: 4.000 Ah, 57.70 Wh, SOC=19.89%, t=720 s, Vmin=13.100 V
round-trip energy eff = 94.44% (Ah ratio 100.14%)
crossover dead= 0 ms: zero-cross=2000.150 ms, t(-9A)=2000.800 ms, V_before=15.150 V, V_dead=None V, V@2.05s=14.648 V
crossover dead=20 ms: zero-cross=2020.000 ms, t(-9A)=2020.600 ms, V_before=15.150 V, V_dead=14.9 V, V@2.05s=14.648 V
R step: OCV=14.800 V, after 1 ms=15.047 V, after 5 s=15.113 V</code></pre><p><strong>怎么读这组结果。</strong> ① 充电 3.995 Ah、61.10 Wh，放电 4.000 Ah、57.70 Wh，能量效率 94.44%；安时比 100.14% 的微小偏差来自 1 s 步长在 20% 截止点的过冲与 SOC 终值（99.89% vs 起始 19.89%）。② 无缝切换时，电流在 2000.15 ms 过零，800.8 ms 后达到 −9 A；20 ms 死区时，零交叉推迟到 2020 ms，端电压在死区中为 14.90 V（电流为零、只剩 OCV 与残余极化），而切换前是 15.15 V、切换后 50 ms 是 14.65 V——一个 0.25 V 的电压台阶被“制造”出来。③ 0→10 A 阶跃：1 ms 时端电压从 14.80 V 升到 15.047 V（≈ I·R<sub>0</sub> = 0.25 V），5 s 时 15.113 V（RC 逐步建立），最终稳态将接近 15.15 V（I·(R<sub>0</sub>+R<sub>1</sub>)）。这组值与 R<sub>0</sub> = 25 mΩ、R<sub>1</sub> = 10 mΩ 的设定一致。 </p><p><strong>如何验证。</strong> ① 把 <code>R0</code> 改成 0，1 ms 的电压阶跃应消失；把 <code>R1</code> 改成 0 或 <code>C1</code> 改成很小，5 s 的值应接近 1 ms 的值。② 把 <code>dead_ms</code> 改成 50，零交叉时间应再推迟 30 ms，死区电压平台更长；把 <code>dead_ms</code> 改成 0，平台消失。③ 把充电电流改成 2.5 A 或截止电流改成 0.1 A，观察 CV 时长与充入 Ah 的变化；把放电电流改成 10 A，观察能量效率与 Vmin 的变化。④ 改变 <code>OCV_V</code> 表或 <code>AH</code>，确认 SOC 推进与能量统计随之变化。⑤ 注意时间步长：本 Demo 的 1 s 步长对 5 Ah 电池的 SOC 截止有约 0.1% 级过冲；若做精确安时/能量核算，应缩小步长或做事件插值。 </p><div class="callout note"><div class="callout-title">Demo 的边界：简化模型不是电芯数据</div><p>本 Demo 的 OCV 表、R<sub>0</sub>、R<sub>1</sub>、C<sub>1</sub> 是为了展示双向循环与切换行为而构造的，不含温度、滞回、老化、自放电、充电/放电不对称与扩散尾；它不能用于预测真实电芯的容量、寿命或安全边界。真实项目应使用电芯厂 OCV/DCIR 数据、指定温度与倍率下的实测参数，并在报告中写明模型阶数、参数来源、SOC 定义与温度条件。电池模拟器的“通过”也不等于电芯通过安全验证。</p></div><h2 id="失效反例-20-ms-死区让-bms-误判-电压环太快又让充电器提前截止" tabindex="-1">失效反例：20 ms 死区让 BMS 误判，电压环太快又让充电器提前截止 <a class="header-anchor" href="#失效反例-20-ms-死区让-bms-误判-电压环太快又让充电器提前截止" aria-label="Permalink to &quot;失效反例：20 ms 死区让 BMS 误判，电压环太快又让充电器提前截止&quot;">​</a></h2><p><strong>反例 A：继电器切换造成端电压台阶。</strong> <strong>现象：</strong> 充电器测试中，模拟器从 +10 A 充电切到 −10 A 放电时，BMS 报“单体过压”后复位；示波器显示端电压在切换时出现 14.90 V 的平台，随后跌到 14.45 V，持续约 20 ms。 <strong>根因：</strong> 模拟器用继电器切换源/载，动作期间电流为零，端电压回到 OCV + 残余极化（本 Demo 中约 14.90 V）；而切换前是 15.15 V、切换后是 14.45 V，BMS 的采样窗口恰好落在平台与下降沿，触发其保护/状态机。 <strong>验证：</strong> 用电流探头与电压探头同时记录，确认零电流平台与继电器动作时间一致；把模拟器改为电子换向或把死区缩短到亚毫秒级，复测看平台是否消失；也可用外部负载在切换瞬间保持电流（但会改变工况），对比 BMS 是否仍报错。 <strong>对策：</strong> 选用无死区或死区足够小的双向输出级；在测试规格中定义“切换期间端电压允许范围与持续时间”；让 BMS 采样/滤波与测试台架的切换时序解耦（例如切换时屏蔽保护，或等待稳定后再判）；在报告中明确切换方式，不把测试设备的台阶记到 BMS 头上。 </p><p><strong>反例 B：模拟器电压环太快，把内阻“补偿掉”。</strong> <strong>现象：</strong> 用模拟器测充电器 CV 阶段，充电器显示 16.80 V 时截止电流只有约 50 mA，而用真实电芯同条件测到约 250 mA；恒流阶段的时间也偏长。 <strong>根因：</strong> 模拟器为了“稳定”，把电压环带宽设得很高，负载电流变化时端电压迅速回到 16.8 V 设定值，R<sub>0</sub> + RC 的压降被环路补偿；DUT 看到的电压比真实电池“硬”，于是充电器更早进入 CV、更早达到截止电流。 <strong>验证：</strong> 用 0→10 A 阶跃看 1 ms 内的压降：若远小于 I·R<sub>0</sub>（本页例 0.25 V），说明输出阻抗没有被正确模拟；对比“电池模式”与“普通电源模式”的阶跃响应，或直接用电子负载脉冲测量模拟器的输出阻抗。 <strong>对策：</strong> 启用模拟器的电池模式/输出阻抗设定，按 R<sub>0</sub> 与 RC 参数配置；不要用高带宽电压环把模型压平；在规格中写明“负载阶跃 1 ms 压降 ≈ I·R<sub>0</sub>”，并在验收时用示波器验证。若模拟器无法真正模拟 R<sub>0</sub>，应在充电器测试报告中注明“使用理想电压源”，并回到真实电芯做截止电流与 CV 时长确认。 </p><p><strong>反例 C：sink 能力不足或回馈失败。</strong> <strong>现象：</strong> 测充电器时，模拟器进入吸收状态后母线电压升高、过压保护，或模拟器报“回馈失败/直流母线过压”；严重时充电器输出电流倒灌到模拟器输入侧。 <strong>根因：</strong> 只看了模拟器的“输出电流”额定值，没核对 sink 电流/功率、回馈电网/母线的电压窗口、输入侧配电容量与防孤岛；或回馈电阻/制动单元未投入。 <strong>验证：</strong> 用功率分析仪/电源读数确认吸收功率与方向；检查回馈侧母线电压、功率与保护动作；逐步增加 sink 电流到目标值，观察是否限流或过压。 <strong>对策：</strong> 选型时把“source 与 sink 的电压、电流、功率、持续/峰值时间”分别核对；确认回馈路径（电网/直流母线/耗散）与容量；设置 OVP/OCP/过温保护并与被测件联动；在报告中记录吸收能量与回馈效率。</p><div class="callout warn"><div class="callout-title">安全边界：锂电、回馈与大电流</div><p>真实锂电芯/电池包存在过充、过放、内短路、热失控与起火风险；模拟器不能替代电池安全测试。使用双向电源/电池模拟器时：确认最大输出电压、电流、sink 功率与回馈路径；连接前检查极性与压差，避免带电热插拔与反接；使用带保险丝、隔离开关与急停的夹具；大电流导线与端子按载流与温升选型；回馈电网时确认并网要求、防孤岛与配电容量，回馈失败时能安全转到耗散或停机。测试高压电池包（数百 V）时，必须按高压作业规程使用额定探头、放电与锁定挂牌；不要让模拟器的低压输出误接到高压母线。电池包测试区域应有防火、通风、防爆与消防措施，人员按项目安全规程操作。</p></div><h2 id="验收与检查清单-把-双向-测成可复现的结果" tabindex="-1">验收与检查清单：把“双向”测成可复现的结果 <a class="header-anchor" href="#验收与检查清单-把-双向-测成可复现的结果" aria-label="Permalink to &quot;验收与检查清单：把“双向”测成可复现的结果&quot;">​</a></h2><ol class="steps"><li><b>确认工作区与方向：</b>画出 V–I 工作区与电流正方向；确认模拟器能覆盖 source、sink 与过零点；分别核对 source/sink 的电压、电流、功率、持续时间。</li><li><b>核对电池模型：</b>OCV–SOC 曲线的来源、温度与倍率；R<sub>0</sub>、R<sub>1</sub>、C<sub>1</sub> 与 SOC 初值；是否支持电池模式/输出阻抗；是否补偿掉了内阻。</li><li><b>内阻阶跃验证：</b>在 50% SOC 用 0→10 A 与 10→0 A 阶跃，测 1 ms 与 τ 时刻的端电压；与 I·R<sub>0</sub>、I·R<sub>1</sub> 对比；记录温度与预热时间。</li><li><b>CC-CV 验证：</b>设置恒流、恒压、截止电流（如 C/20）；核对 CC 阶段电流、CV 阶段电压、截止电流与总充入 Ah/Wh；记录步长与终止条件。</li><li><b>源/载切换：</b>在目标电流下做 +I → −I 与 −I → +I，记录零交叉延迟、死区平台、电流过冲/振铃、端电压台阶与恢复时间；再用斜坡电流扫过零点。</li><li><b>能量与效率：</b>统计充入/放出 Ah、Wh、能量效率与回馈效率；区分“模拟器吸收/输出”“被测件吸收/输出”，核对功率计方向与接线。</li><li><b>保护与边界：</b>验证 OVP/OCP/过温/反接/短路/回馈失败保护；确认 DUT 回馈不会超过 sink 额定；检查熔断器、隔离开关与急停。</li><li><b>负载与线缆：</b>用四线远端采样测量电池端子电压；按电流选线径与连接器；避免长线与夹具压降；确认大电流下温升与压降。</li><li><b>记录与复算：</b>保存设置、模型参数、OCV 表、时序、原始 I/V 数据、切换事件与保护动作；用脚本复算 Ah/Wh/效率，并与仪器读数交叉核对。</li><li><b>安全与适用性：</b>确认不把模拟器结果当成电芯安全/寿命结论；高压、大电流、真实电池包测试按安全规程与资质要求执行；回馈电网符合现场要求。</li></ol><p> 双向电源与电子负载的基础见 <a href="/device/05-sources-loads/04-electronic-load.html">电子负载</a> 与 <a href="/device/05-sources-loads/03-dc-power-supply.html">直流电源</a>；循环测试与内阻测量见 <a href="/device/05-sources-loads/06-battery-test-equipment.html">电池模拟器、循环测试与内阻测量</a>；把测试数据做时序记录与报警可参考 <a href="/device/08-automation-selection/09-scpi-logging-dashboard.html">仪器自动化数据看板</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 四级标注：A（标准/规范原文、原厂数据手册）、B（原厂应用笔记/设计指南）、C（教材/手册）、D（工程经验）。截至 2026-12，双向电源与电池模拟器的源/载切换、sink 能力、回馈方式、电池模型阶数与保护逻辑随厂商和型号差异很大，具体参数与操作以设备手册、现场配电与安全规程为准。本页 Demo 输出由本机 Python 3.12 实际运行得到，使用构造的 OCV/R0/RC 参数与理想化控制，不是任何电芯或仪器的实测；文中的现场场景与失效反例为构造案例。 </p><ul><li><strong>（A 级）Keysight、Chroma、EA Elektro-Automatik、BK Precision、Rohde &amp; Schwarz 等厂商的双向电源/电池模拟器数据手册与用户手册</strong>：source/sink 工作区、吸收功率、回馈方式、电池模型参数、远端补偿与保护；具体以型号与固件为准。</li><li><strong>（A 级）IEC 62660-1</strong>（电动道路车辆用锂离子电池性能测试）与 <strong>IEC 61960 系列</strong>（便携式二次电池）：容量、倍率、循环与测试条件；以及电芯厂的数据手册与 OCV/DCIR 曲线。具体版本与适用性按项目标准确认。</li><li><strong>（B 级）电池模拟器/双向电源厂商的应用笔记</strong>：CC-CV 测试、BMS 仿真、回馈能量、源/载切换与输出阻抗设定；<strong>TI/ADI</strong> 的电池测试与充电管理应用文章。</li><li><strong>（B 级）NHTSA/UN 38.3、IEC 62619 等电池运输与安全标准</strong>：真实锂电测试的安全要求；本页仅作提示，具体测试须按适用标准与实验室规程执行。</li><li><strong>（C 级）G. L. Plett</strong>，<em>Battery Management Systems</em>（Artech House）：OCV、等效电路、RC 极化、SOC 估计与电池建模；用于本页电池模型的公式与边界说明。</li><li><strong>（D 级）工程经验</strong>：切换死区、源/载过冲、电压环补偿内阻、sink 能力不足、BMS 误判与能量统计案例来自实验室/产线实践，需按具体设备、拓扑与风险调整。</li></ul>`,37)])])}const m=s(o,[["render",r]]);export{V as __pageData,m as default};
