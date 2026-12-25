import{_ as a,o as n,c as e,a6 as o}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"ESD、Latch-up 与 IO 可靠性：从保护网络到版图规则","description":"从电池口与 I²C 引脚的 ESD/Latch-up 风险出发，拆解 HBM、CDM 与系统级放电模型的差异、钳位网络的触发电压与导通电阻取舍、寄生 SCR 的触发与维持条件，并给出可运行的 Python 量化 Demo、版图检查项与失效反例。","frontmatter":{"title":"ESD、Latch-up 与 IO 可靠性：从保护网络到版图规则","description":"从电池口与 I²C 引脚的 ESD/Latch-up 风险出发，拆解 HBM、CDM 与系统级放电模型的差异、钳位网络的触发电压与导通电阻取舍、寄生 SCR 的触发与维持条件，并给出可运行的 Python 量化 Demo、版图检查项与失效反例。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/01-chip-design/12-esd-latchup.md","filePath":"gaugegas/01-chip-design/12-esd-latchup.md","lastUpdated":1798114082000}'),i={name:"gaugegas/01-chip-design/12-esd-latchup.md"};function d(l,t,s,p,r,u){return n(),e("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">GaugeGas · 01 芯片设计 · ESD 与 Latch-up 防护</div><h1>ESD、Latch-up 与 IO 可靠性：从保护网络到版图规则</h1><p class="doc-lead"> 电量计芯片面积不大，却常把最脆弱的引脚直接暴露给外界：电池口要承受插拔、线束电感与反接，I²C 要连到主控、连接器和测试探针，NTC 引脚可能被长线束引入噪声。ESD 与 Latch-up 是两类不同性质的威胁：前者是纳秒级高压大电流，后者是毫安到百毫安级注入触发后由电源自持的“短路状态”。本页从 HBM、CDM 与系统级放电的差异讲起，拆开钳位网络、触发电压与版图规则，用可运行的 Python 模型量化 HBM 残压与 Latch-up 触发门限，并给出失效反例与验证边界。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-CD-12</span><span class="chip">维度：芯片设计 · IO 可靠性与保护网络</span><span class="chip">对象：电量计 AFE / 电池口 / I²C / NTC 引脚</span><span class="chip">主题：HBM、CDM、Latch-up、保护环与版图</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 很多团队把 ESD 当成“版图最后几天加点二极管”的收尾工作，把 Latch-up 当成“车规才需要担心的项目”。等到硅后测试出现电池口漏电、I²C 引脚对地短路，或者客户在整机 ESD 测试后发现电量计“掉线但不断电”，才回头查保护网络，代价往往是改版或加外围器件。电池包与整机现场的真实应力，比实验室里用手捏芯片的模型复杂得多：插拔时的接触抖动与线束电感、带电线束的耦合、热插拔的瞬时大电流，都会把应力从外部引脚灌进芯片。 </p><p> 本页与<a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a>、<a href="/gaugegas/01-chip-design/09-layout.html">版图与物理实现</a>、<a href="/gaugegas/01-chip-design/10-package-pin.html">封装、引脚与系统接口</a>配套阅读：前几篇讲功能与实现，本篇专讲“当外部世界不讲道理时，芯片怎么活下来”。所有数值模型都是构造参数的教学演示，不替代 TLP 实测、CDM 实测、JESD78 认证或 foundry 的 ESD 设计规则。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> ESD 保护好不好，先看<strong>触发电压是否低于被保护栅氧的击穿预算</strong>，再看<strong>钳位导通电阻与峰值电流下的残压</strong>，而不是只报一个“HBM ≥ ±2 kV”的等级。Latch-up 则看两件事：注入电流在衬底/阱电阻上产生的压降是否达到约 0.7 V 的开启门限，以及触发后维持电压是否低于电源电压。量化的版图规则、真实的 HBM/CDM 与 JESD78 验证，缺一不可。 </p></div><h2 id="电池口与通信口为什么最脆弱" tabindex="-1">电池口与通信口为什么最脆弱 <a class="header-anchor" href="#电池口与通信口为什么最脆弱" aria-label="Permalink to &quot;电池口与通信口为什么最脆弱&quot;">​</a></h2><p> 电量计的电池侧引脚通常包括电池电压采样、电流采样、PACK+ / PACK−、NTC 与熔断器/保护驱动脚。它们连向电池包外部或长线束，插拔瞬间可能先接触后断开、带电插拔、端子反接，甚至遭遇电池包外壳的静电放电。通信侧的 I²C、中断与单总线引脚则连向主控、连接器、测试点与调试探针，是最容易被人体接触和夹具放电的节点。相比之下，芯片内部核心逻辑有地平面和电源网络包围，被直接击中的概率低得多。 </p><p> ESD 与 Latch-up 的失效机理不同。ESD 是短时高压脉冲把 PN 结或栅氧推过雪崩/击穿点，损伤可能是永久的栅氧针孔、结熔融，也可能是参数漂移（漏电上升、失调变大）在老化后才显现；Latch-up 是寄生双极晶体管形成正反馈，一旦触发，电源到地之间出现低阻通路，维持电流由电源提供，若不断电或不限流，焦耳热会在毫秒到秒级烧毁金属或键合线。前者靠保护网络泄放，后者靠版图降低寄生增益与衬底/阱电阻，两者共享一部分 IO 区域，但设计重点不同。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 三类 ESD 模型与系统级抗扰度测试的差异（来源等级 A/C；参数以现行版标准为准，表中为常见模型量级）</caption><thead><tr><th>模型 / 测试</th><th>等效网络与波形特征</th><th>主要考察对象</th><th>典型失效与说明</th></tr></thead><tbody><tr><td>HBM（人体模型）</td><td>约 100 pF 储能经 1.5 kΩ 放电；上升沿数 ns，衰减百纳秒级；2 kV 短路峰值约 1.3 A</td><td>芯片级引脚对引脚、引脚对电源的 ESD 鲁棒性（JS-001 等）</td><td>R<sub>on</sub> 过大或触发过高时栅氧受损；电流受 1.5 kΩ 限制，能量有限</td></tr><tr><td>CDM（器件充电模型）</td><td>器件自身先带电，再经低阻放电路径快速泄放；上升沿亚纳秒级，峰值电流可达数安到十余安</td><td>芯片级自动化放置/翻转过程中的快速放电（JS-002 等）</td><td>极快 di/dt 使局部电压过冲、栅氧被尖峰击穿；HBM 通过不代表 CDM 通过</td></tr><tr><td>IEC 61000-4-2 接触放电</td><td>约 150 pF 与 330 Ω 网络；常见等级 2/4/6/8 kV，波形更宽、能量更大</td><td>整机/系统级抗扰度，不直接检验裸片</td><td>复位、死机、通信中断或外围器件损坏；需要 TVS、滤波、布局与芯片保护协同</td></tr><tr><td>Latch-up（JESD78 类）</td><td>在电源过压（常见 1.5×V<sub>DDmax</sub>）与规定温度下，向引脚注入/拉出规定电流（常见 ±100 mA）</td><td>寄生 SCR 是否被触发并由电源自持</td><td>触发后电源电流异常上升、发热甚至烧毁；属于直流/准直流应力，不是 ESD</td></tr></tbody></table></div><p> 表 1 最容易误读的是 CDM。很多团队拿 HBM 的“2 kV”当护身符，却忽略了 CDM 放电的峰值电流与上升速度：HBM 2 kV 短路峰值约 1.3 A，而 CDM 在封装带电电压只有几百伏时就能产生数安培的亚纳秒级尖峰。HBM 考验的是钳位网络能不能在被保护器件击穿前导通并把电流泄放掉；CDM 更考验泄放路径的低阻抗、低电感与钳位开启速度。两者需要分别设计和分别验证。 </p><h2 id="钳位网络-触发电压、导通电阻与串联电阻各管什么" tabindex="-1">钳位网络：触发电压、导通电阻与串联电阻各管什么 <a class="header-anchor" href="#钳位网络-触发电压、导通电阻与串联电阻各管什么" aria-label="Permalink to &quot;钳位网络：触发电压、导通电阻与串联电阻各管什么&quot;">​</a></h2><p> 一个典型的片内保护单元由“主钳位 + 本地二极管 + 可能的串联电阻”组成。主钳位跨接在电源轨之间（或从引脚到轨），把大部分电流泄放到电源/地；引脚通过上/下二极管与轨相连，或直接使用对地 snapback 器件。无论哪种结构，引脚电压都由三段决定：在被保护器件击穿之前，保护单元必须先触发；触发后电压由维持电压加导通电阻上的压降决定；脉冲结束后必须可靠关断，不能进入持续导通。 </p><pre><code>HBM 简化网络（JS-001 量级）：C_hbm = 100 pF，R_hbm = 1.5 kΩ
  初始储能：E = 0.5 · C · V0²；2 kV → 200 µJ，8 kV → 3.2 mJ
  短路峰值电流：I_pk ≈ V0 / R_hbm → 2 kV: 1.33 A；4 kV: 2.66 A；8 kV: 5.33 A

snapback 钳位的分段线性模型（构造参数）：
  关断：V_pin &lt; V_t，I ≈ 0
  触发：V_pin = V_t → 导通并回折到维持点 (V_h, I_h)
  导通：V_pin = V_h + R_on · I
  关断条件：I &lt; I_hold（迟滞）
  设计约束：max(V_t, V_h + R_on · I_pk) &lt; V_oxide_budget
            且 I_pk 下钳位耗散能量与热容量匹配</code></pre><p> 上式最重要的结论是：<strong>触发电压设得太高，钳位再强也救不了被保护栅氧</strong>。在 HBM 下，保护单元未触发前几乎没有电流，引脚电压会随人体网络电压上升到触发点；如果 V<sub>t</sub> 是 9 V，而被保护栅氧的可靠性预算只有 7 V，那么在钳位导通之前，栅氧已经先承受了 9 V。导通之后，残压才由 V<sub>h</sub> + R<sub>on</sub>·I 决定；大电流下 R<sub>on</sub> 的压降会变大，低电压 HBM 等级通过、高等级却失败，往往就出在这里。 </p><p> 串联电阻的作用经常被误解。把电阻串在 pad 与内部栅之间，确实能降低进入栅极的电流与栅压尖峰，但它不改变 pad 上的触发电压，也不能替代主钳位。若电阻放在 pad 与主钳位之间，还会抬高钳位看到的电压，可能让保护变慢。工程上更常见的是“两级保护”：pad 处放主钳位（面积大、触发低、导通电阻小），内部栅前再放小钳位加串联电阻，把残余尖峰与电流限住。是否有效，取决于电阻值、内部节点电容与二级钳位触发速度，必须用仿真与 TLP/CDM 实测确认，不能只凭原理图。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常见片内保护结构的取舍（来源等级 C/D；具体器件选择与尺寸须按工艺 ESD 规则与 TLP 数据确定）</caption><thead><tr><th>结构</th><th>触发 / 钳位特点</th><th>优点</th><th>代价与注意点</th></tr></thead><tbody><tr><td>轨到轨二极管 + 电源轨主钳位</td><td>二极管约 0.7 V 正向导通，配合轨间大钳位</td><td>触发低、方向明确，适合高速/通信引脚</td><td>需要低阻电源轨与回地路径；轨间钳位面积大；电源域掉电时存在倒灌路径</td></tr><tr><td>GGNMOS（栅接地 NMOS）</td><td>利用寄生横向 NPN 的 snapback</td><td>结构紧凑，适合局部 IO 钳位</td><td>触发电压与工艺强相关；易受 CDM 尖峰与栅耦合影响；需保证均匀导通与 V<sub>t</sub> 裕量</td></tr><tr><td>SCR（可控硅）结构</td><td>高电流能力、低导通电阻；触发电压偏置可调</td><td>单位面积泄放能力强，适合电池口等大电流引脚</td><td>触发/维持特性需仔细设计；易受噪声误触发；需与 Latch-up 规则联合审查</td></tr><tr><td>RC 触发 / 主动钳位</td><td>检测到快速边沿后导通大尺寸钳位管</td><td>触发快、可做大电流；对 CDM 类快沿友好</td><td>需供电轨存在；静态漏电/误触发与延迟受 RC 与版图影响；面积与控制复杂</td></tr><tr><td>串联电阻 + 二级钳位</td><td>限流、分压、隔离内部栅</td><td>成本低、可与滤波协同；对 I²C/NTC 等慢速引脚友好</td><td>不能降低 pad 触发点；电阻过大影响信号与采样；高频引脚需评估带宽</td></tr></tbody></table></div><h2 id="latch-up-寄生-scr-的触发与维持" tabindex="-1">Latch-up：寄生 SCR 的触发与维持 <a class="header-anchor" href="#latch-up-寄生-scr-的触发与维持" aria-label="Permalink to &quot;Latch-up：寄生 SCR 的触发与维持&quot;">​</a></h2><p> CMOS 工艺中，相邻的 NMOS 与 PMOS 天然构成寄生的 NPN 与 PNP 双极晶体管，二者交叉耦合形成 p-n-p-n 可控硅结构。正常工作时两个寄生管都截止；当外部注入的电流在阱电阻或衬底电阻上产生足够压降，使某个发射结正偏约 0.6~0.7 V，再生反馈就可能启动。一旦环路电流增益乘积大于 1，且电源能提供高于维持电流的电流、电源电压又高于维持电压，即使外部触发消失，低阻通路也会自持，这就是 Latch-up。 </p><p> 两类触发路径要分开看：负向电流从引脚抽出时，电流经衬底流向引脚，若衬底电阻过大，局部衬底电位被拉低，就会正向偏置 NMOS 的源-衬底结；正向电流灌入引脚时，电流经阱流向 P 衬底，若阱电阻过大，阱电位被抬高，就会正向偏置 PMOS 的源-阱结。因此，抗 Latch-up 的关键是<strong>降低衬底与阱的局部电阻、增加多数载流子收集的保护环、以及避免大电流经过高阻区域</strong>。 </p><pre><code>触发门限（简化模型）：I_trig ≈ V_BE(on) / R_local
  V_BE(on) ≈ 0.70 V；若试验电流 I_test = 100 mA，则要求 R_local ≤ 0.70 / 0.10 = 7.0 Ω
  若还要留 1.5× 设计裕量：R_local ≤ 7.0 / 1.5 = 4.67 Ω
  I_trig 越高、R_local 越低，同样注入电流造成的局部压降越小 → 越不容易触发
维持条件（简化判断）：
  当 V_H &lt; V_DD,max 且电源能提供 &gt; I_H 的电流时，触发后可能自持；
  只有当电源电流被限流、电源被切断，或 V_H 高于电源电压时，才可能退出
  → “不会触发”和“触发后能退出”是两回事，抗扰度验证必须覆盖两者</code></pre><p> 上式是极度简化的工程估算：真实触发电流还取决于寄生管电流增益、阱/衬底电位分布、温度（高温下双极增益上升、触发更容易）、电源过压与注入位置。JESD78 类试验通常规定注入电流（常见 ±100 mA）、电源过压（常见 1.5×V<sub>DDmax</sub>）与温度条件，具体等级与流程以现行版标准与产品认证计划为准。Demo 用 R<sub>local</sub> 把“版图电阻”与“触发电流”连起来，是为了让版图工程师能直观看到井接触与保护环为什么不是装饰。 </p><h2 id="可运行-demo-hbm-钳位波形与-latch-up-触发门限" tabindex="-1">可运行 Demo：HBM 钳位波形与 Latch-up 触发门限 <a class="header-anchor" href="#可运行-demo-hbm-钳位波形与-latch-up-触发门限" aria-label="Permalink to &quot;可运行 Demo：HBM 钳位波形与 Latch-up 触发门限&quot;">​</a></h2><p> 下面这段 Python 只依赖标准库：第一部分用分段线性 snapback 模型模拟 100 pF + 1.5 kΩ 的 HBM 网络经不同钳位方案向引脚放电，比较引脚峰值电压、钳位峰值电流与钳位耗散能量；第二部分把衬底/阱电阻换算成触发电流与设计裕量；第三部分检查不同钳位版图的维持电压与最高电源电压的关系。所有器件参数与栅氧预算（7.0 V）都是构造值，用来演示取舍，不代表任何工艺或器件的保证值。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;ESD / Latch-up 量化 Demo（构造参数，教学用，不代表任何工艺或器件的保证值）：
1) HBM 100 pF + 1.5 kΩ 经串联电阻打到引脚，比较三种钳位方案的引脚峰值电压与钳位能量；
2) Latch-up 触发门限：注入 ±100 mA 时，衬底/阱电阻上的压降是否达到 0.7 V 开启寄生 BJT；
3) 维持条件：维持电压 V_H 是否低于最高电源电压，决定触发后能否自持。&quot;&quot;&quot;

# ---------- 1. HBM 瞬态：二极管/钳位用分段线性 snapback 模型 ----------
C_HBM, R_HBM = 100e-12, 1500.0      # ANSI/ESDA/JEDEC JS-001 HBM 网络（100 pF、1.5 kΩ）
DT, T_END = 0.02e-9, 1.5e-6
V_GATE_LIMIT = 7.0                  # 构造：被保护栅氧的击穿/可靠性预算上限（V）
I_HOLD = 0.02                       # 构造：snapback 维持电流 20 mA


def hbm(v0, vt, vh, ron, r_series=0.0):
    &quot;&quot;&quot;返回：引脚峰值电压 V、钳位峰值电流 A、钳位耗散能量 J、导通起始时刻 s。&quot;&quot;&quot;
    vc, on, t = v0, False, 0.0
    vpin_max, i_peak, e_clamp, t_on = 0.0, 0.0, 0.0, None
    while t &lt; T_END:
        if not on:
            if vc &gt;= vt:
                on, t_on = True, t if t_on is None else t_on
                vpin_max = max(vpin_max, vt)
            else:
                vpin_max = max(vpin_max, vc)
                t += DT
                continue
        i = (vc - vh) / (R_HBM + r_series + ron)
        if i &lt; I_HOLD:
            break
        vpin = vh + ron * i
        vpin_max = max(vpin_max, vpin)
        i_peak = max(i_peak, i)
        e_clamp += vpin * i * DT
        vc -= i * DT / C_HBM
        t += DT
    return vpin_max, i_peak, e_clamp, (t_on or 0.0)


CONFIGS = [
    (&quot;A 高触发钳位&quot;, 9.0, 5.2, 1.0, 0.0),
    (&quot;B 低触发钳位&quot;, 6.0, 3.8, 0.5, 0.0),
    (&quot;B + 100 Ω 串联&quot;, 6.0, 3.8, 0.5, 100.0),
]
print(&quot;== 表 1 · HBM 放电：引脚峰值电压与钳位能量（栅氧预算 7.0 V） ==&quot;)
print(f&quot;{&#39;HBM&#39;:&gt;6}  {&#39;方案&#39;:&lt;16}{&#39;引脚峰值/V&#39;:&gt;11}{&#39;峰值电流/A&#39;:&gt;11}{&#39;钳位能量/µJ&#39;:&gt;12}{&#39;结论&#39;:&gt;8}&quot;)
for v0 in (2000, 4000, 8000):
    total_e = 0.5 * C_HBM * v0 * v0 * 1e6   # 总储能 µJ
    for name, vt, vh, ron, rs in CONFIGS:
        vmax, imax, ec, _ = hbm(v0, vt, vh, ron, rs)
        verdict = &quot;PASS&quot; if vmax &lt; V_GATE_LIMIT else &quot;FAIL&quot;
        print(f&quot;{v0:&gt;6}  {name:&lt;16}{vmax:&gt;11.2f}{imax:&gt;11.2f}{ec*1e6:&gt;12.2f}{verdict:&gt;8}&quot;)
    print(f&quot;        总储能 0.5·C·V0² = {total_e:.0f} µJ；其余能量主要耗散在 1.5 kΩ 人体网络电阻上&quot;)

# ---------- 2. Latch-up 触发门限：I_trig ≈ V_BE(on) / R ----------
V_BE, I_TEST, MARGIN_TARGET = 0.70, 0.100, 1.5    # V, A；JESD78 类 ±100 mA 触发电流
R_LIMIT = V_BE / I_TEST
R_TARGET = R_LIMIT / MARGIN_TARGET
print(&quot;\\n== 表 2 · Latch-up 触发门限（V_BE=0.70 V，I_test=±100 mA，目标裕量 1.5×） ==&quot;)
print(f&quot;允许的最大衬底/阱电阻 R_limit = V_BE/I_test = {R_LIMIT:.2f} Ω；&quot;
      f&quot;要留 1.5× 裕量须 ≤ {R_TARGET:.2f} Ω&quot;)
print(f&quot;{&#39;版图方案&#39;:&lt;22}{&#39;R_sub/Ω&#39;:&gt;9}{&#39;R_well/Ω&#39;:&gt;10}{&#39;I_trig_sub/mA&#39;:&gt;14}{&#39;I_trig_well/mA&#39;:&gt;15}{&#39;最小裕量&#39;:&gt;9}{&#39;判定&#39;:&gt;7}&quot;)
LAYOUTS = [(&quot;基线：单保护环&quot;, 16.0, 22.0), (&quot;双保护环 + 衬底接触&quot;, 4.2, 6.0),
           (&quot;双环 + 加密 well tap&quot;, 4.2, 3.2)]
for name, rsub, rwell in LAYOUTS:
    i_sub = V_BE / rsub * 1000
    i_well = V_BE / rwell * 1000
    margin = min(i_sub, i_well) / (I_TEST * 1000)
    print(f&quot;{name:&lt;22}{rsub:&gt;9.1f}{rwell:&gt;10.1f}{i_sub:&gt;14.1f}{i_well:&gt;15.1f}{margin:&gt;9.2f}&quot;
          f&quot;{&#39;PASS&#39; if margin &gt;= MARGIN_TARGET else &#39;FAIL&#39;:&gt;7}&quot;)

# ---------- 3. 维持条件：V_H 与 VDD_max 的关系 ----------
VDD_MAX = 4.2
HOLD = [(&quot;钳位版图 A&quot;, 3.2, 0.42), (&quot;钳位版图 B&quot;, 4.8, 0.35)]   # (V_H, I_H)
print(f&quot;\\n== 表 3 · 触发后能否自持（VDD_max={VDD_MAX} V；构造值） ==&quot;)
for name, vh, ih in HOLD:
    can_hold = vh &lt; VDD_MAX
    print(f&quot;  {name}：V_H={vh:.1f} V，I_H={ih*1000:.0f} mA → &quot;
          f&quot;{&#39;V_H &lt; VDD_max，触发后可由电源维持 → 必须防触发&#39; if can_hold else &#39;V_H &gt; VDD_max，本电源下不能自持（仍需按标准验证）&#39;}&quot;)</code></pre><p> 保存为 <code>esd_latchup.py</code> 后执行 <code>python esd_latchup.py</code>。脚本没有随机数与外部数据，输出可复现。实测输出如下： </p><pre><code>== 表 1 · HBM 放电：引脚峰值电压与钳位能量（栅氧预算 7.0 V） ==
   HBM  方案                   引脚峰值/V     峰值电流/A     钳位能量/µJ      结论
  2000  A 高触发钳位                9.00       1.33        1.15    FAIL
  2000  B 低触发钳位                6.00       1.33        0.81    PASS
  2000  B + 100 Ω 串联           6.00       1.25        0.81    PASS
        总储能 0.5·C·V0² = 200 µJ；其余能量主要耗散在 1.5 kΩ 人体网络电阻上
  4000  A 高触发钳位                9.00       2.66        2.59    FAIL
  4000  B 低触发钳位                6.00       2.66        1.77    PASS
  4000  B + 100 Ω 串联           6.00       2.50        1.76    PASS
        总储能 0.5·C·V0² = 800 µJ；其余能量主要耗散在 1.5 kΩ 人体网络电阻上
  8000  A 高触发钳位               10.53       5.33        6.27    FAIL
  8000  B 低触发钳位                6.46       5.33        4.09    PASS
  8000  B + 100 Ω 串联           6.30       5.00        4.03    PASS
        总储能 0.5·C·V0² = 3200 µJ；其余能量主要耗散在 1.5 kΩ 人体网络电阻上

== 表 2 · Latch-up 触发门限（V_BE=0.70 V，I_test=±100 mA，目标裕量 1.5×） ==
允许的最大衬底/阱电阻 R_limit = V_BE/I_test = 7.00 Ω；要留 1.5× 裕量须 ≤ 4.67 Ω
版图方案                    R_sub/Ω  R_well/Ω I_trig_sub/mA I_trig_well/mA     最小裕量     判定
基线：单保护环                    16.0      22.0          43.8           31.8     0.32   FAIL
双保护环 + 衬底接触                 4.2       6.0         166.7          116.7     1.17   FAIL
双环 + 加密 well tap            4.2       3.2         166.7          218.7     1.67   PASS

== 表 3 · 触发后能否自持（VDD_max=4.2 V；构造值） ==
  钳位版图 A：V_H=3.2 V，I_H=420 mA → V_H &lt; VDD_max，触发后可由电源维持 → 必须防触发
  钳位版图 B：V_H=4.8 V，I_H=350 mA → V_H &gt; VDD_max，本电源下不能自持（仍需按标准验证）</code></pre><p><strong>先读 HBM 表。</strong>方案 A 的触发电压 9.0 V 高于栅氧预算 7.0 V，所以无论 2 kV、4 kV 还是 8 kV，结果都是 FAIL：失败发生在钳位导通之前，增加钳位面积也没用。方案 B 把触发电压降到 6.0 V，2 kV 与 4 kV 下引脚峰值被限制在 6.0 V，8 kV 时导通电阻上的压降把引脚电压抬到 6.46 V，余量只剩 0.54 V——这说明“低触发”之后，R<sub>on</sub> 在大电流下成为第二道瓶颈。串联 100 Ω 后，8 kV 的峰值电流从 5.33 A 降到 5.00 A，引脚峰值只从 6.46 V 降到 6.30 V，因为 1.5 kΩ 的人体电阻主导了总阻值；串联电阻不是大电流 HBM 的万能药。 </p><p><strong>再看能量。</strong>2 kV 时总储能 200 µJ，方案 B 的钳位耗散约 0.81 µJ，其余绝大部分耗散在 1.5 kΩ 人体网络电阻上；8 kV 时总储能 3.2 mJ、钳位耗散约 4.09 µJ。这个结果提醒我们，HBM 的钳位热应力远小于直觉，真正难的是让保护在栅氧受损前及时导通、并在大电流下保持低残压。CDM 的能量更小、边沿更快，风险转向峰值电流与局部电压过冲；本 Demo 没有建模封装与走线电感，因此不能用来预测 CDM 表现。 </p><p><strong>Latch-up 表更直接。</strong>V<sub>BE</sub> 取 0.70 V、试验电流 ±100 mA 时，允许的局部电阻上限是 7.0 Ω，要留 1.5 倍裕量则需不超过 4.67 Ω。基线单保护环的衬底电阻 16 Ω、阱电阻 22 Ω，对应触发电流约 43.8 mA 与 31.8 mA，都低于 100 mA，最小裕量仅 0.32，FAIL；加双保护环与衬底接触后降到 4.2 Ω 与 6.0 Ω，衬底侧通过，但阱侧 116.7 mA 对应裕量 1.17，仍低于 1.5，FAIL；再加密 well tap 把阱电阻降到 3.2 Ω，阱侧触发电流升到 218.7 mA，最小裕量 1.67，PASS。版图不是“加一圈就好”，而是要看<strong>最短的那块板</strong>。 </p><p> 表 3 的维持条件说明另一件事：钳位版图 A 的维持电压 3.2 V 低于最高电源 4.2 V，一旦触发就可能由电源维持；版图 B 的维持电压 4.8 V 高于该电源，理论上在本电源下不能自持。但这不是“可以不管触发”的理由：电源瞬态、过压与温度都可能改变条件，而且触发本身就会造成电源跌落、复位与数据损坏。规范做法仍是把触发电流做高、把电源电流限制在维持电流以下，并按 JESD78 类试验验证“触发后不持续、能恢复”。 </p><h2 id="版图与-io-规则-保护环、井接触与间距" tabindex="-1">版图与 IO 规则：保护环、井接触与间距 <a class="header-anchor" href="#版图与-io-规则-保护环、井接触与间距" aria-label="Permalink to &quot;版图与 IO 规则：保护环、井接触与间距&quot;">​</a></h2><p> 同一套原理图，版图不同，Latch-up 与 ESD 结果可能差一个等级。下面这些检查项不依赖具体工艺节点，但每一项都能在版图评审时逐条核对；具体的间距、宽度与密度数值必须来自 foundry 的 ESD/Latch-up 设计规则与工艺可靠性数据，不能用通用经验值替代。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 电池口与 IO 区域的 ESD/Latch-up 版图检查项（来源等级 B/C/D；间距与尺寸以 foundry 规则为准）</caption><thead><tr><th>检查项</th><th>物理原因</th><th>怎么查</th><th>失效时会看到什么</th></tr></thead><tbody><tr><td>保护环连续、闭合、完整包围</td><td>收集注入的少数载流子，降低局部电流密度与压降</td><td>版图目检 + DRC 自建规则；查断口、跨接与 via 链</td><td>注入电流后局部压降高，触发电流低；大面积烧毁点</td></tr><tr><td>阱/衬底接触（tap）密度与到器件的距离</td><td>降低 R<sub>well</sub>/R<sub>sub</sub>，提高触发门限</td><td>按最大允许距离画检查框；统计 tap 间距与过孔数量</td><td>阱侧先触发；正向注入时电源电流上升、芯片发烫</td></tr><tr><td>NMOS 与 PMOS 间距、IO 与内部核心间距</td><td>减小寄生双极管的耦合与电流增益</td><td>按工艺规则逐项核对；关注电池口大管与相邻低压管</td><td>低注入电流即触发；不同电源域互相串扰</td></tr><tr><td>多电源域/掉电顺序与倒灌路径</td><td>避免由一个电源向另一个电源经保护二极管灌电</td><td>逐域检查保护网络与二极管方向；掉电仿真</td><td>部分掉电时漏电、复位；ESD 后功能异常</td></tr><tr><td>pad 到钳位的走线宽度与过孔数量</td><td>降低串联电阻与电感，避免局部过热</td><td>按峰值电流算电流密度与 IR 降；查过孔阵列</td><td>HBM 高等级失效；金属熔断或局部热点</td></tr><tr><td>高压引脚（电池口）的器件堆叠/隔离</td><td>让高压应力不直接落在低压薄栅器件上</td><td>查器件耐压、隔离环与偏置网络</td><td>电池热插拔、反接或浪涌后漏电上升</td></tr></tbody></table></div><p> I²C 与 NTC 这类“慢速但外露”的引脚还有额外注意点。I²C 是开漏总线，引脚上拉到常电电源，芯片掉电时总线仍可能有电，保护二极管会把电流灌进未上电的电源轨，造成漏电或上电失败；需要评估掉电隔离与上拉域。NTC 引脚通常接长线束与热敏电阻，除 ESD 外还要防串扰与误触发，串联电阻与滤波电容的取值要兼顾采样建立时间与保护效果。电池口的高压引脚要评估热插拔时的电压过冲与电流路径，片内钳位的触发必须与外围 TVS/限流电阻协同，不能只靠片内。 </p><h2 id="失效反例-整机-4-kv-接触放电复位-与低温-latch-up-批次问题" tabindex="-1">失效反例：整机 4 kV 接触放电复位，与低温 Latch-up 批次问题 <a class="header-anchor" href="#失效反例-整机-4-kv-接触放电复位-与低温-latch-up-批次问题" aria-label="Permalink to &quot;失效反例：整机 4 kV 接触放电复位，与低温 Latch-up 批次问题&quot;">​</a></h2><p><strong>反例一：芯片 HBM 报告是 ±2 kV，整机却过不了 4 kV 接触放电。</strong>现象是电池包外壳接触放电时，电量计先报通信错误，随后主控重启，部分样机需要断电才能恢复。根因有两层：其一，芯片级 HBM 报告只证明裸片引脚在指定网络下可承受，不覆盖整机的线束、连接器与地回路；其二，整机 TVS 离电池口较远，走线电感使钳位残压升高，而 I²C 上拉域与电量计供电域不同，保护二极管把 ESD 电流灌进未上电的电源轨，造成逻辑复位。验证时用示波器同时测电池口、I²C 与 VDD 的浪涌波形，发现放置 TVS 后的残压尖峰仍明显，且 VDD 被抬高后逻辑掉电复位；把 TVS 靠近连接器、缩短地回路并加串联电阻/滤波，再评估掉电隔离后，复位消失。这个反例说明：<strong>ESD 是芯片、封装、外围与布局的系统题</strong>，芯片保护网络只是其中一环。 </p><p><strong>反例二：车规高温抽检时，某批芯片在 NTC 引脚注入试验中电源电流异常。</strong>现象是常温注入试验正常，但 125 ℃ 下部分样机在施加负向 100 mA 注入后电源电流从正常值跳升并维持，需要断电才恢复。根因是这一批的阱接触因版图改版被移远，阱电阻从约 3 Ω 升到约 8 Ω；按 Demo 的估算，阱侧触发电流从约 233 mA 降到约 87.5 mA，裕量从 2.3 降到 0.88，再叠加高温下双极增益上升，便在注入下触发并自持。验证时用电流探头记录注入前后电源电流，并用红外/发热点定位到阱区；对照不同版图批次，确认阱接触距离与触发门限相关。对策是恢复并加密 well tap、保护环完整包围、在 NTC 引脚增加限流与隔离，并把 Latch-up 注入测试纳入每次版图变更后的必跑项。这里的数值是构造示例，但“版图改动破坏阱接触→触发门限骤降→高温低注入下自持”的链条在工程上完全真实。 </p><div class="callout warn"><div class="callout-title">Demo 不能替代什么</div><ul><li><strong>不能替代 TLP 与 CDM 实测。</strong>本页 HBM 模型忽略了寄生电感、器件开启延迟、栅耦合与封装，不能预测 CDM 的亚纳秒尖峰。</li><li><strong>不能替代 JESD78 类 Latch-up 认证。</strong>真实触发电流取决于电流增益、版图分布、温度、过压与注入位置；Demo 只把 R<sub>local</sub> 的敏感度显式化。</li><li><strong>不能替代 foundry 的 ESD/Latch-up 规则。</strong>间距、护环宽度、tap 密度与器件选择必须以工艺 PDK、ESD 设计手册与 TLP 模型为准。</li><li><strong>不能把“钳位版图 B 维持电压高”当成免检理由。</strong>触发本身就会造成复位/数据损坏，且温度与过压会改变维持条件。</li></ul></div><h2 id="验证矩阵与检查清单" tabindex="-1">验证矩阵与检查清单 <a class="header-anchor" href="#验证矩阵与检查清单" aria-label="Permalink to &quot;验证矩阵与检查清单&quot;">​</a></h2><p> 验证要分层做：芯片级 HBM/CDM 按标准网络与等级测试；Latch-up 按 JESD78 类方法做电流注入、过压与温度组合；系统级按 IEC 61000-4-2 做接触/空气放电与性能判据；此外还要做电池口热插拔、反接与线束耦合等应用专项。每一层都要定义“失效判据”：是功能中断、参数漂移、漏电超标，还是需要断电才能恢复；只记录“没坏”是不够的。 </p><ol class="steps"><li><b>先列引脚清单与应力来源。</b>逐个引脚标注连接对象（电池包、连接器、测试点、长线束）、电压域、是否常电、插拔时是否有电，识别最脆弱的三个引脚优先设计。</li><li><b>给被保护栅氧定预算。</b>从工艺可靠性数据确定栅氧击穿/寿命预算与最高引脚电压，反推保护单元的触发上限；不要先选二极管尺寸再补预算。</li><li><b>确认钳位触发与导通电阻。</b>用 TLP/传输线脉冲或 foundry 模型确认 V<sub>t</sub>、V<sub>h</sub>、R<sub>on</sub> 与维持电流，核对 HBM 高等级下的残压与耗散；同时评估 CDM 路径的低电感回流。</li><li><b>把 Latch-up 当版图问题审。</b>逐条核对保护环闭合、well/substrate tap 距离与密度、IO 与核心间距、多电源域顺序与倒灌路径；每次版图变更都重新评估。</li><li><b>做系统级协同。</b>TVS 尽量靠近连接器，缩短地回路；评估 I²C 上拉域与掉电隔离；电池口按热插拔与反接设计外围限流与滤波。</li><li><b>定义并执行三层验证。</b>芯片级 HBM/CDM、Latch-up 注入与系统级 IEC 测试分别设定通过判据与样本量；保留波形与失效件，失效后做定位分析。</li><li><b>把结论写回设计与测试文档。</b>每个保护网络标注适用引脚、触发/钳位估算、验证等级与遗留风险；Errata 或应用笔记中写明外围建议与使用边界。</li></ol><div class="callout tip"><div class="callout-title">给版图与系统工程师的同一句话</div><p> 保护网络的触发电压要低于栅氧预算，钳位残压要在最大峰值电流下仍低于预算；Latch-up 要把局部电阻做低到注入电流压不出 0.7 V；整机则要把 TVS、滤波、地回路和掉电域一起看。三者是同一道题的三个层次，任何一层只报“过了”而没有条件，都可能在现场以另一种形式还回来。 </p></div><p> 想继续深入，可对照<a href="/gaugegas/01-chip-design/09-layout.html">版图与物理实现</a>看保护环与井接触的布局实践，对照<a href="/gaugegas/01-chip-design/10-package-pin.html">封装、引脚与系统接口</a>看引脚定义与热插拔，对照<a href="/gaugegas/04-validation/02-electrical.html">电性能与精度验证</a>看漏电与参数漂移的验证方法；系统级 EMC/ESD 测试与整改可参考设备模块的 ESD 抗扰度专题。芯片级 ESD 签核通过只是起点，整机现场通过才是终点。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 HBM 网络（100 pF、1.5 kΩ）与 CDM/IEC 61000-4-2 的量级描述来自公开标准与教科书；snapback 模型参数（触发 6~9 V、维持 3.2~5.2 V、导通电阻 0.5~1 Ω）、栅氧预算 7 V、衬底/阱电阻 16/22 Ω 等、维持电压 3.2/4.8 V、温度与失效案例均为构造示例（D 级），仅用于展示方法与敏感度，不代表任何工艺、产品或厂商的规格与实测结果。ESD/Latch-up 的等级、试验条件、判据与版图规则以最新版标准、foundry PDK/ESD 手册与产品认证计划为准；截至 2026-12 的主要公开资料如下。 </p><ol><li>ANSI/ESDA/JEDEC JS-001, <em>For Electrostatic Discharge Sensitivity Testing — Human Body Model (HBM) — Component Level</em>（HBM 网络、波形与分级；版本以现行版为准）。（来源等级 A；行业标准）</li><li>ANSI/ESDA/JEDEC JS-002, <em>For Electrostatic Discharge Sensitivity Testing — Charged Device Model (CDM) — Device Level</em>（CDM 试验方法；版本以现行版为准）。（来源等级 A；行业标准）</li><li>JEDEC JESD78, <em>IC Latch-Up Test</em>（注入电流、过压与温度条件下的 Latch-up 测试方法；版本与等级以现行版为准）。（来源等级 A；行业标准）</li><li>IEC 61000-4-2, <em>Electromagnetic compatibility (EMC) — Part 4-2: Testing and measurement techniques — Electrostatic discharge immunity test</em>（系统级接触/空气放电模型与试验等级；以现行版为准）。（来源等级 A；国际标准）</li><li>Amerasekera, A. &amp; Duvvury, C., <em>ESD in Silicon Integrated Circuits</em>, 2nd ed., Wiley, 2002（器件级 ESD 机理、snapback、CDM 与保护设计）。（来源等级 C）</li><li>Troutman, R. R., <em>Latchup in CMOS Technology: The Problem and Its Cure</em>, Kluwer Academic Publishers, 1986（CMOS 寄生 SCR、触发与防护的经典专著）。（来源等级 C）</li><li>Hastings, A., <em>The Art of Analog Layout</em>, 2nd ed., Pearson/Prentice Hall, 2006（保护环、井接触与模拟版图可靠性的工程实践）。（来源等级 C）</li><li>本库 <a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a>、<a href="/gaugegas/01-chip-design/09-layout.html">版图与物理实现</a>、<a href="/gaugegas/01-chip-design/10-package-pin.html">封装、引脚与系统接口</a> 与 <a href="/gaugegas/04-validation/02-electrical.html">电性能与精度验证</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,45)])])}const _=a(i,[["render",d]]);export{h as __pageData,_ as default};
