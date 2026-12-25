import{_ as d,o as n,c as a,a6 as r}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"电量计 ESD/EMI 防护与版图实战：I²C、采样与电池口","description":"从电池口 ESD、I²C 边沿辐射到采样线共模噪声，讲清 TVS、串阻、RC 滤波、地平面与开尔文走线在电量计 PCB 上的取舍，并用可运行 Python 复算串阻/边沿与 RC 失配如何把共模噪声变成差模误差。","frontmatter":{"title":"电量计 ESD/EMI 防护与版图实战：I²C、采样与电池口","description":"从电池口 ESD、I²C 边沿辐射到采样线共模噪声，讲清 TVS、串阻、RC 滤波、地平面与开尔文走线在电量计 PCB 上的取舍，并用可运行 Python 复算串阻/边沿与 RC 失配如何把共模噪声变成差模误差。","outline":[2,3]},"headers":[],"relativePath":"gauge/05-design/esd-emi-layout.md","filePath":"gauge/05-design/esd-emi-layout.md","lastUpdated":1798114082000}'),s={name:"gauge/05-design/esd-emi-layout.md"};function e(o,t,i,C,S,l){return n(),a("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">电量计 · 05 设计 · ESD/EMI 与版图</div><h1>电量计 ESD/EMI 防护与版图实战：I²C、采样与电池口</h1><p class="doc-lead"> 电量计 PCB 通常不大，却同时接着三类“脏”网络：暴露在外的电池口、连到主机的 I²C、以及跨在检流电阻两端的毫伏级采样线。电池口要扛 ESD，I²C 要保边沿又不能辐射，采样线要滤高频又不能让共模噪声变成差模读数。很多项目把 TVS、串阻、滤波电容都加上，问题仍在，因为器件的位置、回流路径与对称性比“有没有加”更决定结果。本页按电池口、I²C、采样线与地平面四块讲清保护与布局顺序，并给出 Python 算例：串阻从 0 加到 470 Ω 时 ESD 残流与上升时间如何此消彼长，1% 的 RC 失配如何把 1 V 共模噪声变成 62.8 mV 差模误差。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DSN-ESD</span><span class="chip">章节：05 设计 · ESD/EMI 与版图</span><span class="chip">对象：1S–4S 电量计 / 电池口与 I²C 接口</span><span class="chip">方法：威胁路径拆解 + 可复算算例</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “电池口打了 ±8 kV 接触放电，电量计偶尔通信不上，有时要断电才恢复。”这类问题最容易被处理成“再加一颗 TVS”。但 ESD 电流走的是回路：从连接器进入、经 TVS 回到地、再回到连接器地；如果 TVS 的接地走线又长又细，或者 TVS 放在 IC 旁边而不是连接器入口，能量仍然会穿过 IC 内部。EMI 同理：I²C 的边沿、开关电源的节点、电机与充电器的共模噪声，都会找“回路面积最小、阻抗最低”的路径；版图上哪条路径最短，噪声就走哪条。 </p><p> 本页不重复“TVS 要靠近接口、地要完整”这类口号，而是把每条威胁路径画成“源—耦合—受害者—回流”，再给可计算的判据：上升时间、串联电阻、ESD 残流、RC 失配转换、共模到差模的传递。算例中的参数均是用于演示的构造值，不对应任何具体器件；实际选型要回到器件手册的钳位曲线、结电容、功率等级与标准波形。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> ESD 防护的效果取决于<strong>电流回路</strong>，不是器件数量：TVS 要在连接器入口、用最短最宽的路径回到连接器地，串阻要在 TVS 之后、IC 之前。EMI 的关键是<strong>边沿与回路面积</strong>：I²C 的串阻既限 ESD 残流又拖慢边沿，必须和总线电容一起预算；采样线的滤波电阻/电容失配会把共模噪声转成差模误差，版图对称性与电阻匹配往往比换一颗“更贵的 ADC”更有效。先控路径与几何，再谈器件选型。 </p></div><h2 id="电池口的-esd-与-i2c-的-emi-为什么不能分开治" tabindex="-1">电池口的 ESD 与 I²C 的 EMI，为什么不能分开治 <a class="header-anchor" href="#电池口的-esd-与-i2c-的-emi-为什么不能分开治" aria-label="Permalink to &quot;电池口的 ESD 与 I²C 的 EMI，为什么不能分开治&quot;">​</a></h2><p> 电池口是整块板最暴露的接口：用户可插拔、可能带电热插拔、可能接触充电器或负载的感性线束；I²C 则通向主机或测试座，线长与地电位差会引入共模噪声；采样线跨在检流电阻两端，信号只有几毫伏到几十毫伏，却直接决定电流积分与 SOC。三类网络的共性是：它们都不是“干净”的板内信号，保护器件、滤波器件与回流路径会互相影响。 </p><p> 常见误区有三个。第一，把 ESD 当成“电压太高”，只选击穿电压高的 TVS，却忽略峰值电流下的钳位电压与动态电阻；第二，把串阻当成“限流越大越好”，结果 I²C 上升时间超限、通信误码反而增加；第三，把采样滤波电容当成“越大越稳”，忽略滤波器的共模抑制取决于两支路的对称性，失配会把共模噪声变成差模信号。下面逐条拆。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 电量计板上的四类威胁路径与版图对策（条件：消费类 1S–4S、电池口外露、I²C 走线 5–20 cm；车载或工业按对应标准加严）</caption><thead><tr><th>威胁</th><th>进入路径</th><th>受害者</th><th>版图 / 保护对策</th><th>验证方法</th></tr></thead><tbody><tr><td>电池口 ESD</td><td>连接器触点 → 走线 → IC 引脚 / 地</td><td>电量计引脚、检流前端、I²C 从机</td><td>连接器入口先放 TVS；短而宽的接地回流；TVS 后串阻；必要时二级保护</td><td>ESD 枪接触/空气放电；测 IC 侧残压波形；功能复测</td></tr><tr><td>I²C 边沿辐射 / 串扰</td><td>长走线、上拉过强、与开关节点平行</td><td>主机接收、附近模拟采样、EMC 测试</td><td>按 C_b 选上拉；串阻阻尼；远离电感/开关节点；地包地或缩短引线</td><td>近场探头、示波器看边沿与振铃；CISPR 预扫</td></tr><tr><td>采样线共模噪声</td><td>充放电回路的地弹、电机/充电器共模、长线</td><td>电流/电压采样、SOC 积分、保护阈值</td><td>开尔文取样；RC 紧贴 IC；电阻匹配；对称走线；必要时共模扼流</td><td>注入共模干扰；短接输入测输出；对比开关工况</td></tr><tr><td>热插拔 / 感性负载</td><td>电池口插拔瞬间的浪涌、线束电感续流</td><td>输入电容、保护管、IC 电源</td><td>限流/软启；TVS 能量评估；输入电容靠近连接器；反接保护</td><td>热插拔波形；短路/反接测试；温升</td></tr></tbody></table></div><h2 id="电池口-esd-器件、串阻与布局顺序" tabindex="-1">电池口：ESD 器件、串阻与布局顺序 <a class="header-anchor" href="#电池口-esd-器件、串阻与布局顺序" aria-label="Permalink to &quot;电池口：ESD 器件、串阻与布局顺序&quot;">​</a></h2><p> 电池口 ESD 的电流回路是“连接器 → TVS → 地 → 连接器地”。如果 TVS 放在 IC 旁边，ESD 电流先沿整条走线流到 IC，再被 TVS 拉回地，IC 引脚已经承受了走线电感上的尖峰；所以 TVS 必须在连接器入口，且接地端用短而宽的铜皮直接回到连接器地，不要经过细长走线或过孔堆。TVS 的钳位电压是电流的函数：手册里的“钳位电压”通常对应某个额定峰值电流，必须看峰值电流下的钳位以及动态电阻，而不是只比较反向关断电压。对电池口这类可能接触充电器与线束的端口，还要评估热插拔与感性尖峰的能量，别用只够信号级 ESD 的小器件。 </p><p> TVS 之后到 IC 之间可以串电阻，作用是限制进入 IC 的残余电流，并在多级保护里配合 IC 内部钳位。串阻越大，残流越小，但会拖慢 I²C 边沿、增加信号压降，也会让 ESD 能量在电阻上耗散；电阻的脉冲耐受功率要按 ESD 波形评估，不能只看稳态额定功率。对 I²C，串阻通常取几十到几百欧，具体要看总线电容、上拉、速率与 IC 引脚的绝对最大额定值；下面的算例会给出一个具体的折中。注意串阻应放在 TVS 与 IC 之间；如果放在连接器和 TVS 之间，它会先承担全部 ESD 电流，阻值大了可能先损坏。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 保护与滤波器件在电池口 / I²C / 采样线上的位置与作用（条件：低压信号与电池口；能量、钳位、结电容与耐压均需按实际器件手册核算）</caption><thead><tr><th>器件 / 措施</th><th>建议位置</th><th>主要作用</th><th>代价 / 风险</th></tr></thead><tbody><tr><td>TVS / ESD 阵列</td><td>连接器入口，接地就近回连接器地</td><td>泄放 ESD 电流，把引脚电压钳在安全范围</td><td>结电容影响 I²C 边沿；钳位随电流上升；选型需看峰值曲线</td></tr><tr><td>串联电阻</td><td>TVS 之后、IC 引脚之前</td><td>限制残流、阻尼振铃、配合二级钳位</td><td>增加上升时间与压降；需评估脉冲功率；阻值过大影响通信</td></tr><tr><td>共模扼流 / 磁珠</td><td>I²C 或采样线成对通过；靠近连接器</td><td>抑制共模噪声与高频辐射</td><td>差模阻抗、寄生电容与饱和电流；不要给差分信号引入不对称</td></tr><tr><td>RC 低通</td><td>紧贴电量计采样引脚</td><td>抑制高频差模/共模噪声，限制带宽</td><td>失配会把共模转差模；电容容差与介质；过大的 R 引入偏置/噪声</td></tr><tr><td>保护环 / guard</td><td>采样节点外围或内层</td><td>把漏电流引走，减小高阻节点污染</td><td>增加寄生电容；需与地/驱动源正确连接；不是万能</td></tr><tr><td>单点接地 / 分区地</td><td>模拟地与功率地在入口汇合</td><td>降低地弹与共模源阻抗</td><td>分割不当形成天线或地电位差；需整机 EMC 复核</td></tr></tbody></table></div><h2 id="i2c-与采样线-边沿、串阻与共模转换" tabindex="-1">I²C 与采样线：边沿、串阻与共模转换 <a class="header-anchor" href="#i2c-与采样线-边沿、串阻与共模转换" aria-label="Permalink to &quot;I²C 与采样线：边沿、串阻与共模转换&quot;">​</a></h2><p> I²C 是开漏总线，上升沿由外部上拉对总线电容充电形成。工程上常用上升时间近似 <code>t_r ≈ 0.8473 × R_p × C_b</code> 做初算，其中 <code>R_p</code> 是上拉电阻，<code>C_b</code> 是总线总电容（走线、器件结电容、ESD 器件、接插件）。上拉越小，边沿越快、越不容易被容性负载拖慢，但低电平灌电流越大：<code>I_OL = (VDD − V_OL) / R_p</code> 必须小于器件的低电平灌电流能力。把串阻计入后，<code>R_p</code> 变为 <code>R_p + R_s</code> 量级；如果总线电容因为长排线、多从机、ESD 器件而上升，原本“能过”的阻值就会超时。400 kHz 快速模式常用上升时间上限为 300 ns（以总线规范与器件手册为准），设计时应留 20%–30% 余量，并在最差线束上实测。 </p><p> 采样线是另一类问题。电量计的电流通道跨在检流电阻两端，电压只有几十微伏到几十毫伏；为了抗高频噪声，通常加 RC 低通，R 取几十到几百欧、C 取几十到几百纳法，截止频率做到十几到几十 kHz。差模滤波看起来对称，但只要两支路的 R 或 C 有失配，共模噪声就会在 ADC 输入端形成差模电压。小失配下，差模转换近似为 <code>V_diff ≈ V_cm × ω × C × ΔR</code>；也就是频率越高、电容越大、失配越大，转换越多。注意 RC 本身对 100 kHz 的共模噪声只衰减约 16 dB（R=100 Ω、C=100 nF 时），所以不能指望“加了电容就没事”；真正的关键是对称性、源阻抗与共模回流路径。 </p><pre><code>I²C 上升时间与上拉：
t_r ≈ 0.8473 · (R_p + R_s) · C_b
I_OL = (VDD − V_OL) / R_p ≤ 器件低电平灌电流能力

ESD 残流（简化钳位模型）：
I_res ≈ (V_clamp − V_DUT_clamp) / R_s
R_s 越大残流越小，但 t_r 越大、压降越大；
R_s 的脉冲功率 P ≈ ∫ i²(t)·R_s dt / 脉宽，需按 ESD 波形核算。

采样 RC 的共模—差模转换（小失配）：
V_diff ≈ V_cm · ω · C · |ΔR|
例：R=100 Ω、C=100 nF、ΔR=1 Ω、f=100 kHz、V_cm=1 V
   → V_diff ≈ 62.8 mV
差模截止频率 fc = 1 / (2π·R·C) = 15.9 kHz（R=100 Ω、C=100 nF）</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · 电量计板分区与走线规则（条件：双面板或四层板、电池口与 I²C 同在板边；具体层叠与间距按 EMC/安规要求调整）</caption><thead><tr><th>区域 / 网络</th><th>布局要点</th><th>常见错误</th><th>后果</th></tr></thead><tbody><tr><td>电池连接器与 TVS</td><td>连接器 → TVS → 串阻 → IC 的顺序；TVS 地就近回连接器地</td><td>TVS 放 IC 旁；地走细线；保护器件在串阻之后</td><td>ESD 残压抬高、IC 引脚受损、偶发通信失败</td></tr><tr><td>检流电阻与采样</td><td>开尔文取样从焊盘内侧引出；采样线平行对称；RC 紧贴 IC</td><td>从大电流铜皮取电压；采样线与功率回路共地</td><td>读数偏低/偏高、随负载变化、共模转差模</td></tr><tr><td>I²C 走线</td><td>短、直、成对；远离电感与开关节点的振铃区；留波形测试点</td><td>长排线无串阻；上拉过弱/过强；ESD 器件结电容过大</td><td>边沿超时、NACK、辐射超标</td></tr><tr><td>开关电源 / 充电回路</td><td>热回路最小；电感下方不走敏感线；地平面完整</td><td>采样线穿过开关节点下方；功率地与模拟地共用细线</td><td>采样毛刺、SOC 跳变、保护误触发</td></tr><tr><td>NTC / 高阻节点</td><td>保护环或地包围；远离热源与高频节点；滤波紧贴引脚</td><td>长线未滤波；与 I²C 并行</td><td>温度读数跳、漏电导致低温误判</td></tr><tr><td>地平面与回流</td><td>完整地平面；功率回路不跨越分割；单点汇合</td><td>地平面开槽让回流绕远；模拟地浮空</td><td>地弹、共模噪声、ESD 泄放路径变长</td></tr></tbody></table></div><h2 id="可复算实例-i2c-边沿、串阻与采样-rc-失配" tabindex="-1">可复算实例：I²C 边沿、串阻与采样 RC 失配 <a class="header-anchor" href="#可复算实例-i2c-边沿、串阻与采样-rc-失配" aria-label="Permalink to &quot;可复算实例：I²C 边沿、串阻与采样 RC 失配&quot;">​</a></h2><p> 下面的脚本只依赖 Python 标准库，保存为 <code>esd_emi_budget.py</code> 后运行 <code>python esd_emi_budget.py</code> 即可复现。它做三件事：①在 C_b=100 pF、400 kHz 上限 300 ns 下，算不同上拉的上升时间与低电平灌电流；②在 8 kV 接触放电峰值 30 A、TVS 钳位 12 V、DUT 内部钳位 5 V 的简化模型下，算串阻从 0 到 470 Ω 时的残余电流与上升时间；③在 R=100 Ω、C=100 nF 的采样滤波下，算 1% 与 0.1% 电阻失配把 1 V 共模噪声转成多少差模电压。 </p><p> 这些数字是用于展示数量级与折中关系的构造算例，不是任何 TVS、电量计或 I²C 器件的实测值。真实设计要用器件手册的钳位曲线、电容—电压特性、总线电容上限和示波器实测替换；特别是 ESD 残流模型把 TVS 简化为固定钳位电压，实际钳位随电流、脉宽与温度变化，必须留余量。 </p><pre><code>import math

# ---- 参数（构造示例，不是任何具体器件的保证值） ----
VDD = 3.3
VOL = 0.4
IOL = 0.003
C_BUS = 100e-12          # 总线电容（含走线、ESD 器件、从机输入）
TR_LIMIT = 300e-9        # 400 kHz Fast-mode 上升时间上限（按规范）
RP = 2200.0              # 上拉电阻
ESD_PEAK = 30.0          # IEC 61000-4-2 8 kV 接触放电典型峰值（A）
V_CLAMP = 12.0           # TVS 在峰值电流下的钳位电压（示意）
V_DUT_CLAMP = 5.0        # DUT 引脚内部钳位电压（示意）

print(&quot;1) I2C 上拉与上升时间（C_bus = 100 pF，400 kHz 上限 300 ns）&quot;)
for rp in (1000.0, 1500.0, 2200.0, 3300.0, 4700.0):
    tr = 0.8473 * rp * C_BUS
    iol = (VDD - VOL) / rp
    ok = &quot;OK&quot; if tr &lt;= TR_LIMIT and iol &lt;= IOL else &quot;超限&quot;
    print(f&quot;  Rp={rp:5.0f} Ω  tr={tr*1e9:6.1f} ns  I_OL={iol*1e3:5.2f} mA  {ok}&quot;)

print()
print(&quot;2) I2C 串阻的 ESD 残余电流与边沿折中（Rp=2.2 kΩ；R_s 越大，残流越小、边沿越慢）&quot;)
print(&quot;  Rs/Ω   残余电流/mA   tr/ns   说明&quot;)
for rs in (0.0, 100.0, 220.0, 330.0, 470.0):
    if rs == 0:
        i_res = ESD_PEAK * 1000.0   # 无限流，全部灌入 DUT 引脚
        note = &quot;DUT 直接承受 ESD 电流&quot;
    else:
        i_res = max(0.0, (V_CLAMP - V_DUT_CLAMP) / rs) * 1000.0
        note = &quot;串阻限流&quot;
    tr = 0.8473 * (RP + rs) * C_BUS
    ok = &quot;边沿超限&quot; if tr &gt; TR_LIMIT else &quot;边沿 OK&quot;
    print(f&quot;  {rs:5.0f}  {i_res:10.1f}  {tr*1e9:7.1f}  {note}，{ok}&quot;)

print()
print(&quot;3) 采样 RC 失配对共模噪声的差模转换（R=100 Ω，C=100 nF，共模 1 V）&quot;)
print(&quot;  R 失配    f=10 kHz     f=100 kHz    f=1 MHz     100 kHz 共模衰减&quot;)
for mismatch in (0.01, 0.001):
    row = []
    for f in (10e3, 100e3, 1e6):
        w = 2 * math.pi * f
        diff = w * 100e-9 * (100.0 * mismatch)   # |ωCΔR|，近似小失配
        row.append(diff)
    w = 2 * math.pi * 100e3
    att = 1.0 / math.sqrt(1 + (w * 100.0 * 100e-9) ** 2)
    print(f&quot;  ±{mismatch*100:4.1f}%  {row[0]*1e3:8.1f} mV  {row[1]*1e3:8.1f} mV  {row[2]*1e3:8.1f} mV   {20*math.log10(att):6.1f} dB&quot;)

print()
print(&quot;4) 同一 RC 对差模信号的衰减（只看幅值，用于对照滤波带宽）&quot;)
for f in (100.0, 1e3, 10e3, 100e3):
    att = 1.0 / math.sqrt(1 + (2 * math.pi * f * 100.0 * 100e-9) ** 2)
    print(f&quot;  f={f:8.0f} Hz  增益={att:.4f}  ({20*math.log10(att):6.2f} dB)&quot;)
</code></pre><p> 输出如表 4 与表 5 所示。先看 I²C：C_b=100 pF 时，2.2 kΩ 上拉的上升时间 186.4 ns、低电平灌电流 1.32 mA，余量充足；3.3 kΩ 时 279.6 ns 已接近 300 ns 限值；4.7 kΩ 时 398.2 ns 超限，且低电平灌电流只有 0.62 mA——如果从机或 ESD 器件稍多一点，边沿会更慢。串阻的折中更直观：R_s=0 时 DUT 直接承受 30 A 峰值；100 Ω 把残流限到 70 mA，上升时间 194.9 ns 仍合格；330 Ω 把残流降到 21.2 mA，上升时间 214.4 ns 也还在余量内；470 Ω 时 226.2 ns，边沿仍可，但留给定容/线束的余量更小。若 C_b 升到 150 pF，330 Ω 时上升时间约 321 ns 就会超限——所以“串阻取多少”不能脱离总线电容和线束长度。 </p><pre><code>1) I2C 上拉与上升时间（C_bus = 100 pF，400 kHz 上限 300 ns）
  Rp= 1000 Ω  tr=  84.7 ns  I_OL= 2.90 mA  OK
  Rp= 1500 Ω  tr= 127.1 ns  I_OL= 1.93 mA  OK
  Rp= 2200 Ω  tr= 186.4 ns  I_OL= 1.32 mA  OK
  Rp= 3300 Ω  tr= 279.6 ns  I_OL= 0.88 mA  OK
  Rp= 4700 Ω  tr= 398.2 ns  I_OL= 0.62 mA  超限

2) I2C 串阻的 ESD 残余电流与边沿折中（Rp=2.2 kΩ；R_s 越大，残流越小、边沿越慢）
  Rs/Ω   残余电流/mA   tr/ns   说明
      0     30000.0    186.4  DUT 直接承受 ESD 电流，边沿 OK
    100        70.0    194.9  串阻限流，边沿 OK
    220        31.8    205.0  串阻限流，边沿 OK
    330        21.2    214.4  串阻限流，边沿 OK
    470        14.9    226.2  串阻限流，边沿 OK

3) 采样 RC 失配对共模噪声的差模转换（R=100 Ω，C=100 nF，共模 1 V）
  R 失配    f=10 kHz     f=100 kHz    f=1 MHz     100 kHz 共模衰减
  ± 1.0%       6.3 mV      62.8 mV     628.3 mV    -16.1 dB
  ± 0.1%       0.6 mV       6.3 mV      62.8 mV    -16.1 dB

4) 同一 RC 对差模信号的衰减（只看幅值，用于对照滤波带宽）
  f=     100 Hz  增益=1.0000  ( -0.00 dB)
  f=    1000 Hz  增益=0.9980  ( -0.02 dB)
  f=   10000 Hz  增益=0.8467  ( -1.45 dB)
  f=  100000 Hz  增益=0.1572  (-16.07 dB)
</code></pre><div class="table-wrap"><table class="data"><caption>表 4 · I²C 上拉与串阻的可复算结果（条件：C_b=100 pF、VDD=3.3 V、V_OL=0.4 V、I_OL 上限 3 mA、400 kHz 上升时间上限 300 ns；数值为脚本实跑）</caption><thead><tr><th>上拉 R_p</th><th>上升时间（仅上拉）</th><th>低电平灌电流</th><th>判定</th><th>说明</th></tr></thead><tbody><tr><td>1.0 kΩ</td><td>84.7 ns</td><td>2.90 mA</td><td>OK</td><td>边沿最快，接近灌电流上限，功耗最大</td></tr><tr><td>1.5 kΩ</td><td>127.1 ns</td><td>1.93 mA</td><td>OK</td><td>速度与功耗折中</td></tr><tr><td>2.2 kΩ</td><td>186.4 ns</td><td>1.32 mA</td><td>OK</td><td>本算例的基准上拉</td></tr><tr><td>3.3 kΩ</td><td>279.6 ns</td><td>0.88 mA</td><td>边缘</td><td>接近 300 ns，容差/线束后易超限</td></tr><tr><td>4.7 kΩ</td><td>398.2 ns</td><td>0.62 mA</td><td>超限</td><td>不应作为 400 kHz 主上拉</td></tr></tbody></table></div><div class="table-wrap"><table class="data"><caption>表 5 · 串阻对 ESD 残流与边沿的折中，以及 RC 失配的共模—差模转换（条件：R_p=2.2 kΩ、C_b=100 pF；ESD 峰值 30 A、TVS 钳位 12 V、DUT 钳位 5 V；RC 为 100 Ω/100 nF、共模 1 V；数值为脚本实跑）</caption><thead><tr><th>串阻 R_s</th><th>DUT 残余电流</th><th>上升时间</th><th>边沿判定</th><th>适用判断</th></tr></thead><tbody><tr><td>0 Ω</td><td>30 000 mA（直接承受）</td><td>186.4 ns</td><td>OK</td><td>不可接受：IC 引脚直面 ESD 峰值</td></tr><tr><td>100 Ω</td><td>70.0 mA</td><td>194.9 ns</td><td>OK</td><td>需确认 IC 内部钳位能吸收 70 mA</td></tr><tr><td>220 Ω</td><td>31.8 mA</td><td>205.0 ns</td><td>OK</td><td>较均衡，需看内部钳位额定</td></tr><tr><td>330 Ω</td><td>21.2 mA</td><td>214.4 ns</td><td>OK</td><td>在 100 pF 下可兼顾限流与边沿</td></tr><tr><td>470 Ω</td><td>14.9 mA</td><td>226.2 ns</td><td>OK</td><td>限流更强，但总线电容余量变小</td></tr></tbody></table></div><p> 采样 RC 失配的结果更值得警惕：同样 1 V 共模、100 kHz 干扰，1% 的电阻失配会产生约 62.8 mV 的差模电压，0.1% 失配也有约 6.3 mV；到 1 MHz 时，即使 0.1% 失配也会产生 62.8 mV。RC 对 100 kHz 的衰减是 −16.1 dB，对 1 MHz 是 −36 dB——滤波器确实在衰减，但失配转换与频率成正比，高频时转换效率上升得更快。若检流通道的灵敏度是 10 mV/A，62.8 mV 的差模误差相当于 6.28 A 的虚假电流，积分几秒就能让 SOC 偏出几个百分点。这也解释了为什么“采样线加了大电容、读数还是跳”：问题不在电容不够大，而在两支路不对称、源端共模回流没管好。 </p><h2 id="失效反例-tvs-在-esd-仍打坏-i2c-采样滤波在-电机一转-soc-就跳" tabindex="-1">失效反例：TVS 在，ESD 仍打坏 I²C；采样滤波在，电机一转 SOC 就跳 <a class="header-anchor" href="#失效反例-tvs-在-esd-仍打坏-i2c-采样滤波在-电机一转-soc-就跳" aria-label="Permalink to &quot;失效反例：TVS 在，ESD 仍打坏 I²C；采样滤波在，电机一转 SOC 就跳&quot;">​</a></h2><p><strong>反例一：电池口 ESD 后 I²C 失效。</strong>现象是 ±8 kV 接触放电后，部分样机 I²C 读不到，重新上电偶发恢复。根因是 TVS 放在 IC 旁边，连接器到 TVS 的走线长 15 mm 且细，TVS 地通过一个过孔回到内层地；ESD 电流沿走线先灌到 IC，再经 TVS 返回，走线电感上的尖峰超过 IC 引脚耐压；同时串阻放在 TVS 之前，先承受了全部能量。验证：在 IC 引脚与 TVS 接地端同时测放电残压，对比“TVS 移到连接器入口、短粗地、串阻移到 TVS 之后”的改动；同时用电流探头看回流路径，确认能量不再经过 IC 地。对策：重排入口保护顺序，缩短 TVS 接地回路，按 IC 绝对最大额定值核对钳位与串阻，再做整机 ESD 复测。注意：不能只根据“加了 TVS”就认为问题解决，钳位电压与回流路径必须实测。 </p><p><strong>反例二：电机启动时 SOC 跳变。</strong>现象是带电机负载的设备在 PWM 启动瞬间 SOC 显示掉 3–5 个百分点，稳定后又回不来。根因是采样线长且与电机线平行，RC 使用 1% 电阻、两支路走线不对称；电机开关的共模噪声经失配转换为差模，被电量计当成放电电流积分。验证：把采样输入端短路，测 ADC 输出是否随电机 PWM 跳；把两支路电阻换成 0.1% 匹配、RC 紧贴 IC、采样线改为紧耦合差分并加共模扼流，观察跳变是否消失；同时按上面的公式估算 100 kHz 下的转换量级，确认与实测同向。对策：开尔文取样、对称走线、RC 靠近 IC、电阻匹配、必要时共模滤波；软件上给电流通道加合理性门限与脉冲群滤波，但不能用滤波掩盖布局问题。 </p><div class="callout warn"><div class="callout-title">保护器件的“位置”和“回路”比选型更先决</div><p> TVS 放在 IC 旁边、地回流绕远，等于让 ESD 先穿过 IC 再被保护；RC 两支路不对称，等于主动把共模噪声转成差模误差。投板前先在版图上标出每条威胁的“源—回路—受害者”，再决定器件放在哪；否则加得越多，越像在给错误布局打补丁。 </p></div><h2 id="投板前检查清单" tabindex="-1">投板前检查清单 <a class="header-anchor" href="#投板前检查清单" aria-label="Permalink to &quot;投板前检查清单&quot;">​</a></h2><ol class="steps"><li><strong>画威胁路径图：</strong>对电池口 ESD、I²C 长线、采样线共模、热插拔四类，分别标出进入点、回流路径与受害者，确认没有“先过 IC 再到 TVS”。</li><li><strong>核对入口保护顺序：</strong>连接器 → TVS/ESD 阵列 → 串阻 → IC；TVS 地短而宽地回到连接器地，TVS 后的串阻按脉冲功率选型。</li><li><strong>按钳位曲线选 TVS：</strong>用峰值电流下的钳位电压与动态电阻核算 IC 引脚残压，确认低于绝对最大额定值；不要只比 VRWM。</li><li><strong>把总线电容算进去：</strong>I²C 上拉按 C_b 与 400 kHz/100 kHz 实际速率算上升时间，留 20%–30% 余量；串阻计入总电阻并在最差线束上测波形。</li><li><strong>采样 RC 要对称且靠近 IC：</strong>两支路电阻取 0.1% 或至少同批次匹配；电容同介质同批次；走线紧耦合、等长；RC 紧贴采样引脚。</li><li><strong>开关节点与敏感线隔离：</strong>采样线、NTC、I²C 不穿过电感/开关节点的下方；功率回路面积最小；地平面不开长槽。</li><li><strong>预留验证点：</strong>IC 侧 ESD 残压、I²C 边沿、采样短接输出、共模注入点、TVS 接地端；投板前确认都能测。</li><li><strong>做最差工况复测：</strong>ESD 接触/空气放电、电机/充电器开关、热插拔、长线束；功能复测包含 I²C 读回、SOC 积分与保护阈值。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · 器件数据手册：</strong>电量计（TI bq27z561、bq34z100-G1，ADI/Maxim MAX17201 等）的引脚绝对最大额定值、ESD 等级与 I²C 电气参数以对应数据手册与勘误为准；TVS/ESD 器件的钳位电压、动态电阻、结电容与脉冲功率以器件手册曲线为准。</li><li><strong>A 级 · NXP <em>I²C-bus specification and user manual</em>（UM10204，Rev. 7.0，2021）：</strong>上升/下降时间、总线电容与上拉约束的规范依据；本页的 300 ns 上限按 400 kHz 快速模式常用值举例，具体以文档与器件为准。</li><li><strong>A 级 · IEC 61000-4-2（Electrostatic discharge immunity test）：</strong>接触/空气放电等级与放电波形；本页的 8 kV 接触、30 A 峰值仅作算例参照，具体等级按产品规范选取。</li><li><strong>A/B 级 · ISO 10605（Road vehicles — Test methods for electrical disturbances from electrostatic discharge）：</strong>车载 ESD 试验方法；车载电量计应按车型规范选择等级与波形，不能直接套用消费类结果。</li><li><strong>B 级 · IEC 61000-4-3（辐射射频电磁场抗扰度）与 CISPR 25 / CISPR 32（发射）：</strong>EMI 抗扰与发射的测试框架；用于确定预扫与整机验证项，具体限值与等级按适用标准。</li><li><strong>B 级 · ANSI/ESDA/JEDEC JS-001（HBM）与 JS-002（CDM）、JESD22-A114 / JESD22-C101：</strong>器件级 ESD 模型与试验方法；用于理解 IC 内部 ESD 能力与板级防护的边界。</li><li><strong>B 级 · IPC-2221B（Generic Standard on Printed Board Design）：</strong>间距、走线、焊盘与一般 PCB 设计的工程参照；具体间距与载流以标准与产品规范为准。</li><li><strong>D 级 · 本页算例：</strong>C_b=100 pF、R_p=2.2 kΩ、30 A ESD 峰值、TVS 钳位 12 V、DUT 钳位 5 V、R=100 Ω/C=100 nF 等均为构造参数；62.8 mV、186 ns、21.2 mA 等为脚本计算结果，不对应任何具体器件或实测板卡。</li></ol><p> 边界：本页聚焦电量计板的 ESD/EMI 防护与版图取舍，不展开整机 EMC 设计、天线、屏蔽罩与安规认证流程；TVS/ESD 器件的精确选型、IEC 61000-4-2 波形与 ISO 10605 等级须按产品规范与实测确认。与检流电阻、开尔文接法与地平面的系统讲解见<a href="/gauge/05-design/pcb-layout.html">《PCB 布局》</a>；采样前端的误差与滤波见<a href="/gauge/01-foundation/sense-frontend.html">《采样前端》</a>；保护器件与电池安全见<a href="/gauge/05-design/safety-protection.html">《安全与保护》</a>；产测夹具的 ESD/接地见<a href="/gauge/05-design/production-test-interface.html">《产测接口与测试夹具》</a>。 </p><p> 本页核对截至 2026-12；IEC/ISO/CISPR、JEDEC 与器件文档可能换版或修订，具体等级、限值与钳位曲线以官方最新文档为准。算例脚本仅依赖 Python 3 标准库，已在编写环境实跑；用于实际设计前，请用器件实测数据与示波器/ESD 枪结果复核。 </p>`,36)])])}const I=d(s,[["render",e]]);export{c as __pageData,I as default};
