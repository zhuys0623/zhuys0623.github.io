import{_ as n,o,c as e,a6 as p}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"LCR 表夹具补偿与阻抗测量：开路/短路/负载修正实战","description":"解释 LCR 夹具的开路、短路与负载补偿、串联/并联等效模型和测试频率条件，用可运行复阻抗 Demo 展示 100 pF 如何被夹具读成 200 pF、错用开路文件又如何变成 50 pF。","frontmatter":{"title":"LCR 表夹具补偿与阻抗测量：开路/短路/负载修正实战","description":"解释 LCR 夹具的开路、短路与负载补偿、串联/并联等效模型和测试频率条件，用可运行复阻抗 Demo 展示 100 pF 如何被夹具读成 200 pF、错用开路文件又如何变成 50 pF。","outline":[2,3]},"headers":[],"relativePath":"device/04-meters/07-lcr-fixture-compensation.md","filePath":"device/04-meters/07-lcr-fixture-compensation.md","lastUpdated":1798114082000}'),r={name:"device/04-meters/07-lcr-fixture-compensation.md"};function s(a,t,d,l,F,i){return o(),e("div",null,[...t[0]||(t[0]=[p(`<header class="doc-head"><div class="eyebrow">设备 · 04 万用表与 LCR · 夹具补偿</div><h1>LCR 表夹具补偿与阻抗测量：开路/短路/负载修正实战</h1><p class="doc-lead"> 一台 LCR 表在 1 MHz 测 100 pF 贴片电容，读数 200 pF；换 100 nF，又读成 246 nF。电容没坏、表也没坏：前者是夹具的 100 pF 杂散并联，后者是 150 nH 残感与 0.35 Ω 残阻串联。开路/短路/负载补偿就是把这套夹具“从读数里减掉”，但补偿用错地方，100 pF 又会被减成 50 pF。本文把补偿模型、串联/并联模型、频率条件与可运行 Demo 一次讲清。补偿文件与夹具状态不匹配时，读数会比不补偿更离谱。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-METER-07</span><span class="chip">维度：04 · 万用表与 LCR</span><span class="chip tone-brand">对象：LCR 表 / 测试夹具 / 开路短路负载补偿</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住：开路补“并联杂散”，短路补“串联残余”，负载补“增益/相位”</div><p>开路补偿（Open）测的是夹具两端的并联导纳，主要是电缆与夹具的杂散电容；它必须在<strong>不接 DUT、但夹具处于实际测量姿态</strong>时做。短路补偿（Short）测的是串联残余，主要是引线电阻与残感；它必须用<strong>低残阻短路片</strong>，放在 DUT 的同一位置。负载补偿（Load）用已知标准件修正增益与相位，通常只在同一频率、同一量程、阻抗接近的区间有效。三者不是“选一个做”，也不是“做一次管所有频率”；做错或做旧，读数会比不补偿更离谱。</p></div><p><strong>现场场景（构造案例）。</strong> 射频板上有 100 pF 的匹配电容与 100 nF 的电源去耦电容，工程师用一台 LCR 表配 1 m 测试电缆和开尔文夹在 1 MHz 下测量：100 pF 读 200.2 pF，100 nF 读 245.8 nF，均判定“来料严重超差”。品质部门换一台表复测，仍是类似数值。后来把 100 pF 换成一只 100 pF 的校准电容，读数还是约 200 pF；再把测试电缆缩短或换用四端对夹具，读数明显变化。打开 LCR 表的补偿菜单才发现：开路/短路补偿栏是“上次开机留下的旧数据”，而且做开路时夹具上还夹着 DUT；短路补偿用的是一根 300 nH 的旧短路棒。问题根本不在电容，而在“补偿文件与夹具参考面已经不对应”。 </p><p> 这类问题在 1 MHz 以上、低阻抗或高阻抗两端尤其突出。100 nF 在 1 MHz 的容抗只有约 1.59 Ω，夹具串联的 0.35 Ω + 150 nH（约 0.94 Ω）就占了相当大的比例；100 pF 的容抗约 1592 Ω，夹具并联的 100 pF 杂散足以让读数翻倍。下面先给出夹具的二端口误差模型，再解释开路/短路/负载各自修正什么、什么时候必须做，最后用可运行 Demo 把“200 pF 与 50 pF”都复算出来。阻抗基础与测试频率的选择可先读 <a href="/device/04-meters/03-lcr-impedance.html">LCR 与阻抗测量</a>；低阻四线夹具见 <a href="/device/01-foundations/07-kelvin-fixture.html">测试夹具与 Kelvin 连接</a>。 </p><h2 id="夹具的误差模型-开路残余与短路残余" tabindex="-1">夹具的误差模型：开路残余与短路残余 <a class="header-anchor" href="#夹具的误差模型-开路残余与短路残余" aria-label="Permalink to &quot;夹具的误差模型：开路残余与短路残余&quot;">​</a></h2><p> 把 LCR 表端口到 DUT 之间的夹具等效为“串联残余 Z_s + 并联残余 Y_o”：信号从仪器端口经过一段串联阻抗 Z_s 到达 DUT 节点，DUT 节点上还挂着夹具/电缆的并联导纳 Y_o（主要是电容，也可能有漏导）。这里把 DUT 记为 Z_dut。仪器测到的是从端口看进去的总阻抗，而不是 Z_dut 本身。于是有 Z_meas = Z_s + 1/(Y_o + 1/Z_dut)。当 DUT 开路时，Z_open = Z_s + 1/Y_o；当 DUT 短路时，Z_short = Z_s。 </p><pre><code>【夹具的二项误差模型】
  Z_meas = Z_s + 1 / (Y_o + 1/Z_dut)          Z_s：串联残余（引线 R + 残感 jωL）
                                               Y_o：并联残余（杂散电容 jωC + 漏导 G）
  Z_open  = Z_s + 1/Y_o                       （不接 DUT，测夹具开路）
  Z_short = Z_s                               （DUT 位置短路，测串联残余）

  令 W = Z_meas − Z_short，则
  Z_dut = 1 / ( 1/W − 1/(Z_open − Z_short) )   （开路 + 短路全补偿）

  只做开路： Z_dut ≈ 1 / (1/Z_meas − 1/(Z_open − Z_short))  （忽略 Z_s 时）
  只做短路： Z_dut ≈ Z_meas − Z_short

为什么不能“补偿一次管全部”：
  Z_s  = R + jωL          随频率线性增长；L 与夹具几何、线长、DUT 位置有关
  Y_o  = G + jωC          随频率线性增长；C 与电缆长度、夹具开合、手靠近与否有关
  参考面还随 DUT 是否插入、夹具夹持位置、短路片形状而变化。

注意：
  1) 该模型假定夹具是线性的、二端口可用串联+并联表示；分布参数显著时需更完整模型。
  2) 四端对（4TP）夹具能进一步降低引线阻抗与互感影响，但开路/短路补偿仍不可省。
  3) 补偿只修正“夹具到参考面”的误差；DUT 自身的接触电阻、焊盘、走线仍须靠 Kelvin/4TP 解决。</code></pre><p> 由公式可见，补偿的参考面是“DUT 位置”。开路补偿测得的是夹具在这个位置上的并联杂散，所以必须在<strong>把 DUT 拿掉、夹具保持同一开合/走线/手的位置</strong>时做；短路补偿测得的是夹具在这个位置上的串联残余，所以短路片必须放在 DUT 的同一焊盘/夹点上。如果开路时 DUT 还在夹具上，相当于把 DUT 的导纳也当成了夹具杂散，后面再测同一 DUT 时就会被过度扣除——100 pF 的 DUT 若被当成“杂散 100 pF”一起扣掉，读数会显著偏小，甚至变成负值/感性；这正是“错误补偿”的来源。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 开路、短路、负载补偿分别修正什么（以 1 MHz、100 pF/100 nF 与上述夹具模型为例；实际以 LCR 表手册与夹具说明为准）</caption><thead><tr><th>补偿</th><th>测什么 / 修正什么</th><th>操作要求</th><th>不做的后果（本页算例）</th><th>常见错误</th></tr></thead><tbody><tr><td>开路 Open</td><td>并联残余 Y_o（杂散电容、漏导）</td><td>不接 DUT；夹具处于测量姿态；与测量同频、同量程、同线长</td><td>100 pF 读成 200.2 pF（+100%）</td><td>夹具上有 DUT 就做开路；拆装电缆后不重做；用不同频率/量程的旧数据</td></tr><tr><td>短路 Short</td><td>串联残余 Z_s（引线电阻、残感）</td><td>低残阻短路片放在 DUT 同一位置；与测量同频、同量程</td><td>100 nF 读成 245.8 nF（+146%）；100 pF 的 ESR 从 0.05 Ω 变 0.36 Ω</td><td>用长鳄鱼夹/长线当短路；短路棒位置与 DUT 不同；300 nH 旧短路棒一直不换</td></tr><tr><td>负载 Load</td><td>增益/相位误差（及部分残余）</td><td>用已知标准电阻/电容，在目标频率、量程、电平下测量并写入系数</td><td>1% 增益误差未被修正；极端时高阻/低阻端偏差方向相反</td><td>用 100 pF 标准件去修正 1 nF 量程；把负载补偿当开路/短路用；不核对标准件不确定度</td></tr><tr><td>四端对 4TP</td><td>降低引线阻抗、互感与共模影响</td><td>force/sense 独立成对；屏蔽层接驱动端（guard）</td><td>两线夹具的引线电阻/残感进入读数</td><td>把 4TP 当“不用补偿”；sense 线在 DUT 外侧汇合；屏蔽接地错误</td></tr></tbody></table></div><h2 id="开路、短路、负载补偿的正确顺序" tabindex="-1">开路、短路、负载补偿的正确顺序 <a class="header-anchor" href="#开路、短路、负载补偿的正确顺序" aria-label="Permalink to &quot;开路、短路、负载补偿的正确顺序&quot;">​</a></h2><p> 对多数 LCR 表，夹具补偿的顺序是：先设定频率、测试电平、DC 偏置与量程，接好实际要用的夹具与电缆；接着做开路（DUT 不接，夹具端子保持分开）；再做短路（用低残阻短路片可靠短接 DUT 位置）；如需要，再做负载（接已知标准件）；最后用一只已知标准件复核。不同表的菜单顺序与要求可能不同（有的先短路再开路，有的要求先做负载），以所用表的手册为准；关键是“补偿时的物理状态必须与测量时一致”。如果频率、量程、电缆、夹具、偏置、测试速度任一项改变，补偿文件未必仍有效，应重新做或至少复核。 </p><p> 开路补偿最容易犯的错是“线一换、夹具一开，补偿就作废”。杂散电容对线缆长度、走线路径、手的位置、夹具夹口开合都很敏感；一根 1 m 的同轴电缆大致就有 100 pF 量级（具体取决于电缆型号与结构），手靠近或线缆盘绕方式改变，零点就会漂移。因此测量 100 pF 这种与杂散同量级的 DUT 时，应先把电缆与夹具固定好、做完补偿、再用标准电容复核；不要把夹具开口长期敞开或随意挪动。 </p><p> 短路补偿的关键是“低残阻、位置对”。用鳄鱼夹或长线把两个端子一夹，短路残余可能是数百 mΩ 到数 Ω；把它当成夹具短路，等于把“没补偿”变成“补偿到错误的位置”。建议使用厂家配套的低残阻短路片，或自制一小段粗铜片/镀金短路块，插在 DUT 的焊盘/夹点位置；短路片的电阻与电感应比夹具残余小一个量级。如果测量 100 nF 这类低阻抗 DUT，短路残余尤其重要：本页算例中，150 nH 在 1 MHz 的感抗是 0.94 Ω，而 100 nF 的容抗只有 1.59 Ω；若短路补偿多算了 150 nH，读数就从 100 nF 变成约 62.8 nF。 </p><p> 负载补偿用于修正增益与相位。用一只已知的标准电容（如 100 pF）或标准电阻（如 100 Ω），在目标频率/量程/电平下测量，表的“负载补偿”会比较名义值与实测值并写入修正系数。它的边界是：<strong>只在标定的阻抗与频率附近有效</strong>。本页 Demo 中，用 100 pF 标准件做负载补偿后，100 pF 的 −1.98% 偏差回到约 0%，但 1 nF 的 −1.08% 反而变成 +0.91%，10 nF 从 −0.94% 变成 +1.06%。这不是说负载补偿没用，而是说它不能跨阻抗段“一把梭”；应按量程/阻抗区间分别标定，或只在需要的窄范围内使用。 </p><div class="callout note"><div class="callout-title">四端对与“屏蔽/保护”不是一回事</div><p>LCR 表常用四端对（4TP）夹具：force 与 sense 各一对，屏蔽/保护（guard）与驱动端等电位，以减少引线阻抗与杂散影响。4TP 可以降低高频下引线电感、互感与屏蔽电容的影响，但它不能消除 DUT 的接触电阻、焊盘与走线，也不能替代开路/短路补偿。使用 4TP 时，应按表与夹具说明连接 guard 与屏蔽；不要把 guard 与地混接，也不要让 sense 线在 DUT 外侧提前汇合。</p></div><h2 id="串联-并联模型、d-q-与测试条件" tabindex="-1">串联/并联模型、D/Q 与测试条件 <a class="header-anchor" href="#串联-并联模型、d-q-与测试条件" aria-label="Permalink to &quot;串联/并联模型、D/Q 与测试条件&quot;">​</a></h2><p> 同一个电容，用串联等效（Cs、Rs）或并联等效（Cp、Rp）表示，数值不同，尤其是损耗较大时。LCR 表的“C”必须连同模型一起读：Cs 与 Cp 在 D 很小时接近，在 D 较大时差异明显。损耗因数 D = tanδ = ESR/Xc = ω·Cs·Rs（串联模型）= 1/(ω·Cp·Rp)（并联模型），品质因数 Q = 1/D；换算关系为 Cs = Cp·(1 + D²)、Cp = Cs/(1 + D²)。工程上，薄膜/陶瓷电容常用串联模型看 ESR 与 D，电解电容常用并联模型看漏导与容量；电感常用串联模型看 Rs 与 Q。选错模型会让“读数对不上”，但通常不是夹具补偿能解决的。 </p><pre><code>【串联 / 并联模型与 D、Q】
串联： Z = Rs + 1/(jωCs) = Rs − j/(ωCs)
并联： Y = 1/Rp + jωCp
换算： D = tanδ = Rs/Xc = ω·Cs·Rs = 1/(ω·Cp·Rp)； Q = 1/D
       Cp = Cs/(1 + D²)        Cs = Cp·(1 + D²)
       Rp = (1 + D²)/(ω·Cs·D)
  D = 0.01  → Cp 比 Cs 小约 0.01%，可近似互换
  D = 0.5   → Cp = 0.8·Cs，读数差 20%；必须先确定模型
例：100 nF、ESR 0.05 Ω @1 MHz → Xc = 1.592 Ω，D = 0.0314，Cp ≈ 99.90 nF
    同容量若 D = 0.5，则 Cp ≈ 80 nF，与 Cs 的 100 nF 差 20%

测试条件（典型，具体按器件手册/标准）：
  电解电容：100/120 Hz，看容量与损耗；也可更高频看 ESR
  薄膜电容：1 kHz 或 10 kHz；低损耗，D 很小
  多层陶瓷 MLCC：1 kHz、100 kHz、1 MHz 等；容量随 DC 偏压、AC 电平、温度显著变化
  功率电感：100 kHz 或 1 MHz，看 L、DCR、Q 与自谐振
  电阻：1 kHz（低阻可用 100 Hz/1 kHz；高阻注意并联杂散）</code></pre><p> 对 MLCC 来说，“标称 100 nF”只是特定测试条件下的值：X5R/X7R 等 II 类介质在额定直流偏压下容量可能下降数十个百分点，AC 测试电平、温度与老化也会改变读数；因此比较“来料 100 nF 实测 62 nF”之前，先核对偏压、电平、频率与量程是否与规格书一致。电解电容的容量与 ESR 随温度、频率变化；电感在自谐振频率以上呈容性，读数会从 L 变成负的 C。测试频率选择要匹配应用：开关电源输出电容常看 100 kHz–1 MHz 的 ESR/阻抗，工频滤波看 100/120 Hz，不能用一个频点“通吃”。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 不同元件的推荐模型、测试频率与关键条件（频率与电平为常见工程选择，具体以器件规格书、行业标准与 LCR 表能力为准）</caption><thead><tr><th>元件</th><th>模型 / 读数</th><th>常用频率</th><th>关键条件</th><th>补偿与夹具重点</th></tr></thead><tbody><tr><td>MLCC（100 pF–100 nF）</td><td>Cs/Rs 或 Cp/Rp，按 D 大小选</td><td>1 kHz、100 kHz、1 MHz（按规格）</td><td>DC 偏压、AC 电平、温度与老化</td><td>100 pF 级：开路杂散；100 nF 级：短路残感；均需 4TP 或短引线</td></tr><tr><td>薄膜电容</td><td>Cs/Rs，D 很小</td><td>1 kHz、10 kHz（按规格）</td><td>低损耗、温度稳定；容量较大</td><td>残感对高频大容量影响大；注意引线长度</td></tr><tr><td>铝电解/钽电容</td><td>Cp/Rp 或 ESR（串联）</td><td>100/120 Hz；ESR 常看 100 kHz</td><td>温度、频率、偏压与老化</td><td>ESR 很小时受残阻影响；注意极性/放电</td></tr><tr><td>功率电感</td><td>Ls/Rs 或 Lp/Rp，Q</td><td>100 kHz、1 MHz（按规格）</td><td>DC 偏流、电流叠加、饱和</td><td>残感与夹具环路；DCR 用四线直流</td></tr><tr><td>电阻</td><td>R（Rs 或 Rp）</td><td>1 kHz（低阻可 100 Hz/1 kHz）</td><td>高阻注意并联杂散；低阻注意残阻</td><td>低阻：短路补偿 + Kelvin；高阻：开路补偿 + 屏蔽</td></tr></tbody></table></div><h2 id="可运行-demo-100-pf-为何读成-200-pf-又如何回到-100-pf" tabindex="-1">可运行 Demo：100 pF 为何读成 200 pF，又如何回到 100 pF <a class="header-anchor" href="#可运行-demo-100-pf-为何读成-200-pf-又如何回到-100-pf" aria-label="Permalink to &quot;可运行 Demo：100 pF 为何读成 200 pF，又如何回到 100 pF&quot;">​</a></h2><p> 下面的 Python 脚本（纯标准库，用 <code>cmath</code> 做复阻抗运算）建立本页的夹具模型：短路残余 0.35 Ω + 150 nH，开路杂散 100 pF；DUT 分别取 100 pF 与 100 nF（ESR 0.05 Ω），在 1 MHz 下计算未补偿、仅开路、仅短路、开路+短路、错误开路（150 pF）与错误短路（300 nH）的读数；最后模拟 1% 增益误差下的负载补偿。它是<strong>模型计算</strong>，不是某台 LCR 表的实测；参数是为了重现“200 pF”与“246 nF”这两个典型现象而构造的。 </p><pre><code># demo_lcr.py — LCR 夹具开路/短路/负载补偿（复阻抗模型，纯标准库）
import cmath, math

F = 1e6
w = 2 * math.pi * F
Z_LEAD = complex(0.35, w * 150e-9)       # 短路残余：0.35 Ω + 150 nH
C_OPEN = 100e-12                          # 开路杂散：100 pF 电缆/夹具
Y_OPEN = complex(0.0, w * C_OPEN)
Z_OPEN = Z_LEAD + 1 / Y_OPEN
Z_SHORT = Z_LEAD

def dut(c, esr=0.05):
    return complex(esr, -1 / (w * c))

def measure(z):                           # 仪器端看到的阻抗
    return Z_LEAD + 1 / (Y_OPEN + 1 / z)

def full_comp(zm, zopen=Z_OPEN, zshort=Z_SHORT):
    w1 = zm - zshort
    return 1 / (1 / w1 - 1 / (zopen - zshort))

def open_only(zm):
    return 1 / (1 / zm - Y_OPEN)

def short_only(zm):
    return zm - Z_SHORT

def cap(z):
    return -1 / (w * z.imag) if z.imag &lt; 0 else float(&quot;nan&quot;)

def fmt(z):
    c = cap(z)
    unit, scale = (&quot;pF&quot;, 1e12) if c &lt; 1e-9 else (&quot;nF&quot;, 1e9)
    return f&quot;C={c*scale:8.2f} {unit}, Rs={z.real:7.3f} ohm&quot;

for nom, c_true in ((&quot;100 pF&quot;, 100e-12), (&quot;100 nF&quot;, 100e-9)):
    z = dut(c_true)
    zm = measure(z)
    print(f&quot;--- {nom} @ 1 MHz, true Z = {z.real:.3f} {z.imag:+.3f}j ohm&quot;)
    print(&quot;  none            :&quot;, fmt(zm))
    print(&quot;  open only       :&quot;, fmt(open_only(zm)))
    print(&quot;  short only      :&quot;, fmt(short_only(zm)))
    print(&quot;  open+short      :&quot;, fmt(full_comp(zm)))
    # 错误开路：用了 150 pF 的旧补偿（实际 100 pF）
    zopen_wrong = Z_SHORT + 1 / complex(0.0, w * 150e-12)
    print(&quot;  wrong open 150pF:&quot;, fmt(full_comp(zm, zopen=zopen_wrong)))
    # 错误短路：用 300 nH 的旧短路（实际 150 nH）
    zshort_wrong = complex(0.35, w * 300e-9)
    print(&quot;  wrong short 300nH:&quot;, fmt(full_comp(zm, zshort=zshort_wrong)))

# 负载补偿：假设仪表增益高 1%（读数乘 1.01），用 100 pF 标准件在 1 MHz 做负载补偿
print(&quot;\\nload compensation (gain error +1%):&quot;)
zload_true = dut(100e-12)
zl_meas = full_comp(measure(zload_true) * 1.01)
for c in (100e-12, 1e-9, 10e-9):
    z = dut(c)
    zm = measure(z) * 1.01              # 仪表读数偏大 1%
    zc = full_comp(zm)
    zc_load = zc * (zload_true / zl_meas)
    print(f&quot;  C={c*1e12:7.1f} pF: open/short err={((cap(zc)/c-1)*100):+6.2f}% | &quot;
          f&quot;after load err={((cap(zc_load)/c-1)*100):+6.2f}%&quot;)</code></pre><p> 运行命令：<code>python demo_lcr.py</code>。Python 3.12 实际输出如下；换成自己的夹具参数（R、L、C_open）后，可以预估应做哪种补偿、补偿后残余还剩多少。 </p><pre><code>--- 100 pF @ 1 MHz, true Z = 0.050 -1591.549j ohm
  none            : C=  200.24 pF, Rs=  0.362 ohm
  open only       : C=  100.24 pF, Rs=  1.447 ohm
  short only      : C=  200.00 pF, Rs=  0.012 ohm
  open+short      : C=  100.00 pF, Rs=  0.050 ohm
  wrong open 150pF: C=   50.00 pF, Rs=  0.200 ohm
  wrong short 300nH: C=   99.82 pF, Rs=  0.050 ohm
--- 100 nF @ 1 MHz, true Z = 0.050 -1.592j ohm
  none            : C=  245.81 nF, Rs=  0.400 ohm
  open only       : C=  245.74 nF, Rs=  0.400 ohm
  short only      : C=  100.10 nF, Rs=  0.050 ohm
  open+short      : C=  100.00 nF, Rs=  0.050 ohm
  wrong open 150pF: C=   99.95 nF, Rs=  0.050 ohm
  wrong short 300nH: C=   62.75 nF, Rs=  0.050 ohm

load compensation (gain error +1%):
  C=  100.0 pF: open/short err= -1.98% | after load err= -0.00%
  C= 1000.0 pF: open/short err= -1.08% | after load err= +0.91%
  C=10000.0 pF: open/short err= -0.94% | after load err= +1.06%</code></pre><p><strong>怎么读这组结果。</strong> ① 100 pF：只做开路，容量回到约 100.24 pF，但 Rs 从 0.05 Ω 变成 1.447 Ω——因为串联残余还在，ESR 仍被污染；只做短路，容量仍是约 200 pF；开路+短路才同时回到 100.00 pF 与 0.050 Ω。② 100 nF：只做开路几乎无效（245.74 nF），只做短路就回到 100.10 nF；说明低阻端主导误差是串联残感/残阻。③ 错误开路（150 pF）让 100 pF 变成 50.00 pF：过量扣除杂散会造成欠读，而且 Rs 也变成 0.2 Ω；错误短路（300 nH）让 100 nF 变成 62.75 nF。④ 负载补偿用 100 pF 标准件把 100 pF 修到 0%，却把 1 nF / 10 nF 从约 −1% 推到约 +1%——说明负载补偿只在标定的阻抗段有效。 </p><p><strong>如何验证。</strong> 把 <code>C_OPEN</code> 改为 0，100 pF 的未补偿读数应回到约 100 pF，而 Rs 仍为 0.362 Ω（因为短路残余仍在）；把 <code>Z_LEAD</code> 的虚部改为 0（去掉 150 nH），100 nF 的未补偿读数应从 245.8 nF 降到约 100.6 nF（因为 0.35 Ω 残阻仍会略微抬高 Cs）；把 <code>F</code> 改为 100 kHz，感抗降为 1/10，但杂散容抗升为 10 倍，两类误差的主次会互换。最后把 <code>wrong open</code> 改为 100 pF，应恢复 100.00 pF；把 <code>wrong short</code> 改为 150 nH，应恢复 100.00 nF。这些检查能确认你的模型与补偿顺序正确。 </p><div class="callout tip"><div class="callout-title">Demo 的边界：这不是 LCR 表的全部误差</div><p>真实 LCR 表还有增益/相位精度、A/D 量化、噪声、测试电平与偏置、电缆的分布参数、夹具的互感、DUT 接触电阻与自热等误差；本 Demo 只保留串联残余与并联杂散两项，用来解释补偿机制。实际报告应给出：测试频率、电平、DC 偏置、串联/并联模型、补偿状态、夹具与线缆、标准件校准值与不确定度。不要用本页的 0.05 Ω/100 pF 参数去推断某台表或某个夹具的实测指标。</p></div><h2 id="失效反例-一条旧开路文件-把-100-pf-变成-50-pf" tabindex="-1">失效反例：一条旧开路文件，把 100 pF 变成 50 pF <a class="header-anchor" href="#失效反例-一条旧开路文件-把-100-pf-变成-50-pf" aria-label="Permalink to &quot;失效反例：一条旧开路文件，把 100 pF 变成 50 pF&quot;">​</a></h2><p><strong>现象：</strong> 某实验室用同一台 LCR 表、同一只四端对夹具测 100 pF 电容，前一天读数 100.0 pF，第二天同一批 DUT 全部读 50 pF；同时测 100 nF 读数仍是 99.9 nF。换一只标准 100 pF 电容，读数同样 50 pF；表自检通过，夹具外观无异样。 </p><p><strong>根因：</strong> 前一晚做开路补偿时，夹具上还插着一段约 50 pF 的转接适配器（或用了 150 pF 的旧电缆），补偿文件把 150 pF 记成了“夹具杂散”；第二天适配器被拔掉，实际开路只有 100 pF，但操作员没有重做补偿，继续使用那份 150 pF 的旧文件。对于 100 pF 的 DUT，总杂散 100 pF + 实际夹具 100 pF = 200 pF，再扣掉 150 pF，于是读成 50 pF（与本页 Demo 的 wrong open 150 pF 完全一致）。方向规律是：<strong>补偿值比实际杂散小，读数偏高；补偿值比实际杂散大，读数偏低</strong>。100 nF 的容抗远小于 50 pF 的杂抗，因此几乎不受影响——这也解释了为什么“换一只 100 nF 看起来正常”会误导排查。 </p><p><strong>验证：</strong> ① 不接 DUT，观察表的开路残余读数（C_open/导纳），与补偿文件对比；② 用 100 pF 标准电容直接接在夹具上测，读数若为 50 pF 而标准件溯源正常，问题在补偿；③ 记录换线前后的开路残余（本页模型：100 pF 电缆→150 pF 电缆），差值约 50 pF，足以解释 100 pF 的 −50%；④ 重做开路+短路后，标准 100 pF 应回到约 100 pF；⑤ 用 1 nF、10 nF 同时验证，若它们基本正常，进一步说明是并联杂散项（高阻端）的问题，而不是串联残感（低阻端）的问题。 </p><p><strong>对策：</strong> ① 把“补偿”纳入换线/换夹具/换量程的强制流程：任何物理状态改变后重新做开路与短路，并在记录中写明补偿时间、频率、量程、电缆与夹具编号；② 在夹具上标注“补偿文件版本”，或给电缆加防拆标签；③ 每次测量前用一只已知标准件做快速复核（100 pF 高阻端、100 nF 低阻端各一只），记录偏差；④ 若确实需要沿用旧补偿，至少确认新旧夹具的开路/短路残余差值小于测量不确定度预算的 1/3；⑤ 对 100 pF 这类与杂散同量级的 DUT，使用更短的电缆、固定的走线、4TP 夹具，并优先做“补偿 + 标准件复核”而不是只看单次读数。 </p><p> 另一种常见失效是“把负载补偿当成万能修正”。<strong>现象：</strong> 用 100 pF 标准件做完负载补偿后，100 pF 很准，但 1 nF/10 nF 的读数却从 −1% 变成 +1%。<strong>根因：</strong> 负载补偿系数是在 100 pF 的阻抗点得到的，而 1 nF/10 nF 的阻抗低 10–100 倍，串联残余与测试电平的影响不同，同一个复系数不能跨段使用。<strong>验证：</strong> 在多个容量/量程上分别测标准件，比较补偿前后的误差方向与大小；若方向翻转或误差增大，说明跨段误用。<strong>对策：</strong> 按量程/阻抗段分别做负载补偿；只在需要的频点/量程使用；负载补偿不能替代开路/短路；记录所用标准件的标称值、不确定度与校准有效期。 </p><div class="callout warn"><div class="callout-title">安全边界：带电/储能电容与偏置夹具</div><p>LCR 表的测试信号通常很小，但被测量的电容可能储存高压或大电荷；测量前必须断电、放电并用电压表确认，尤其是电解电容、薄膜储能电容与电源板上的大容量电容。使用外部 DC 偏置夹具时，偏置电源可能有几十至上百伏，接线、改线与更换 DUT 前必须关断偏置并放电；不要用手触摸夹具或 DUT 焊盘。带极性的电解电容要确认极性；测量电感的 DC 偏流夹具要注意电流与温升。LCR 表、偏置电源与夹具应可靠接地，避免与示波器/电源形成地环路；高压偏置夹具应由具备资质的人员按实验室安全规程操作。测量后按规程放电再拆线。</p></div><h2 id="夹具测量流程与验收清单" tabindex="-1">夹具测量流程与验收清单 <a class="header-anchor" href="#夹具测量流程与验收清单" aria-label="Permalink to &quot;夹具测量流程与验收清单&quot;">​</a></h2><ol class="steps"><li><b>确认 DUT 与模型：</b>电容/电感/电阻类型，串联还是并联模型，测试频率、电平、DC 偏置与温度条件；对照器件规格书确认“标称值”的条件。</li><li><b>选夹具与线缆：</b>高频/低阻优先 4TP 或短引线 Kelvin；记录电缆型号、长度、夹具编号；避免鳄鱼夹和过长飞线。</li><li><b>固定物理状态：</b>把电缆、夹具、DUT 位置固定；手不要靠近高阻端；确认 guard/屏蔽接法符合表与夹具说明。</li><li><b>设置仪器：</b>频率、测试电平、DC 偏置、量程、平均/速度、串联/并联模型；确认这些设置与补偿时一致。</li><li><b>开路补偿：</b>不接 DUT，端子保持测量姿态；执行 Open；记录补偿后的残余导纳/电容；确认与上次变化在预期内。</li><li><b>短路补偿：</b>用低残阻短路片在 DUT 同一位置短接；执行 Short；记录残余 R/L；不要用长鳄鱼夹或旧短路棒。</li><li><b>负载补偿（如需）：</b>接已知标准件，在目标频率/量程/电平下做 Load；记录标准件编号、标称值、不确定度与校准日期；不要跨量程套用。</li><li><b>复核：</b>用至少一只已知标准件（100 pF 与 100 nF/1 nF 各一只）复核；偏差应在不确定度预算内；若超限，重做补偿或检查夹具。</li><li><b>测量与记录：</b>记录每个 DUT 的 C/L/R、D/Q、ESR、测试条件、补偿状态与原始读数；对临界值做复测与保护带判断。</li><li><b>异常与维护：</b>遇到读数异常先查开路/短路残余、电缆与夹具、DUT 放电/极性、模型与频率；清洁夹具、更换损坏探针/线缆后必须重新补偿并复核。</li></ol><p> 低阻四线测量与接触电阻/热电势的细节见 <a href="/device/01-foundations/07-kelvin-fixture.html">测试夹具与 Kelvin 连接</a>；LCR 原理、自动平衡桥与 V-I 方法见 <a href="/device/04-meters/03-lcr-impedance.html">LCR 与阻抗测量</a>；测量不确定度与报告口径见 <a href="/device/01-foundations/05-measurement-uncertainty-report.html">测量不确定度与报告</a>。如果把 LCR 测量接入自动台架，建议把“补偿状态、标准件复核、频率/电平/偏置”一起记录到数据日志，参考 <a href="/device/08-automation-selection/09-scpi-logging-dashboard.html">仪器自动化数据看板</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 四级标注：A（标准/规范原文、原厂数据手册）、B（原厂应用笔记/设计指南）、C（教材/手册）、D（工程经验）。截至 2026-12，不同 LCR 表的补偿菜单、开路/短路/负载定义、4TP 端子与 guard 接法可能不同；具体操作以所用表与夹具的手册为准，元件的测试条件以器件规格书与相关标准为准。本页 Demo 输出由本机 Python 3.12 实际运行得到，是基于复阻抗模型的构造算例，不是任何 LCR 表或夹具的实测；文中的现场场景与失效反例为构造案例。 </p><ul><li><strong>（A 级）Keysight、Rohde &amp; Schwarz、Hioki、Wayne Kerr 等 LCR 表/阻抗分析仪的用户手册与编程手册</strong>：开路/短路/负载补偿、4TP 夹具、串联/并联模型、测试电平与偏置设置；具体型号与固件版本不同。</li><li><strong>（A 级）IEC 60384 系列</strong>（固定电容器）等无源器件标准，以及 MLCC、薄膜电容、电解电容与电感的数据手册：容量、损耗、测试频率、电平、偏置与温度条件；电感的测试方法与条件以具体器件标准/数据手册为准。</li><li><strong>（B 级）Keysight</strong>，<em>Impedance Measurement Handbook</em>（阻抗测量手册）：串联/并联模型、D/Q、测试频率与电平、夹具补偿、4TP 与 guard 的工程方法；<strong>Rohde &amp; Schwarz</strong>、<strong>Hioki</strong> 的 LCR 测量应用指南同样覆盖这些主题。</li><li><strong>（B 级）Murata、TDK、KEMET、Samsung Electro-Mechanics 等 MLCC/电容厂商的选型与应用笔记</strong>：DC 偏压、AC 电平、温度与老化对容量的影响；<strong>TI/ADI</strong> 的去耦与阻抗测量应用文章。</li><li><strong>（C 级）无源器件与电子测量教材</strong>（如阻抗测量、电桥、传输线/集总参数模型章节）：串联/并联等效、D/Q 定义与夹具误差模型。</li><li><strong>（D 级）工程经验</strong>：旧补偿文件、错误短路棒、负载补偿跨量程、4TP 接线错误与 100 pF/100 nF 失效案例来自实验室与产线实践，需按具体表型、夹具与 DUT 条件验证。</li></ul>`,41)])])}const m=n(r,[["render",s]]);export{h as __pageData,m as default};
