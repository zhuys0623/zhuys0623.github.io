import{_ as e,o,c as d,a6 as a}from"./chunks/framework.CQJJZeXE.js";const S=JSON.parse('{"title":"USB Type-C 与 PD：角色检测、CC 线与受电策略","description":"从 CC 上的 Rp/Rd/Ra 分压与角色检测，到 PD 消息头、Fixed PDO 与 PPS APDO 的位布局、RDO 选择与 Request/Accept/PS_RDY 握手；用 Python 复算 CC 电压、解析 Source_Capabilities 并做受电策略。","frontmatter":{"title":"USB Type-C 与 PD：角色检测、CC 线与受电策略","description":"从 CC 上的 Rp/Rd/Ra 分压与角色检测，到 PD 消息头、Fixed PDO 与 PPS APDO 的位布局、RDO 选择与 Request/Accept/PS_RDY 握手；用 Python 复算 CC 电压、解析 Source_Capabilities 并做受电策略。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/usb-type-c-pd.md","filePath":"embedded/14-protocol-stacks/usb-type-c-pd.md","lastUpdated":1798165895000}'),n={name:"embedded/14-protocol-stacks/usb-type-c-pd.md"};function r(i,t,p,u,s,c){return o(),d("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · USB Type-C / PD</div><h1>USB Type-C 与 PD：角色检测、CC 线与受电策略</h1><p class="doc-lead"> 把 USB-C 线插上，VBUS 并不会立刻输出 5 V：供电方先在 CC 线上用 Rp 上拉、受电方用 Rd 下拉，通过分压确认“谁供电、谁受电、正插还是反插、能给多少电流”；要超过 5 V/3 A 或改变角色，才进入 USB PD 的 BMC 报文与 PDO 协商。很多“Type-C 不充电/充电慢/烧口”的问题，根因不在协议栈，而在 CC 电阻、Source_Capabilities 解析、RDO 选择或保护阈值。本页从 CC 检测、PD 消息头与 PDO/RDO 位布局讲到受电策略与保护，并用一段 Python 计算 CC 电压、解码 Source_Capabilities、为 2S 电池选择 PPS 合同。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-USB-07</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：Type-C 供电/受电设备 / PD 策略 / 充电与保护</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> Type-C 与 PD 常被当成“USB 的新一代快充”，但它们其实是两件事：Type-C 定义了连接器、CC 配置通道与默认供电规则；PD（Power Delivery）定义了在 CC 上通过 BMC 报文协商电压、电流与角色。没有 PD，Type-C 也能通过 Rp 电阻提供 5 V 的默认、1.5 A 或 3 A；有 PD，才谈得上 9 V、15 V、20 V、PPS 以及 Source/Sink 角色交换。把两者混在一起，就会在调试时问错问题：VBUS 没电，先查 CC 检测与供电开关；VBUS 有 5 V 但协商不到 9 V，再查 PD 报文、Source_Capabilities 与 RDO。 </p><p> 前一篇<a href="/embedded/14-protocol-stacks/usb-host-otg.html">《USB Host/OTG 与 Hub》</a>讲了 OTG 2.0 用 ID 引脚决定 A/B 角色、SRP/HNP 做主机角色让渡；Type-C 用 CC 线取代 ID：Rp/Rd 决定初始供电角色，PD 的 PR_Swap/DR_Swap 可以在运行时交换电源与数据角色。设备侧的枚举与类驱动见第 1–5 篇；本页聚焦 CC 与 PD 的“电”和“角色”，不重复 USB 数据枚举，也不展开 USB4/DisplayPort Alternate Mode 的隧道协议。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> Type-C 的第一层是<strong>电阻语言</strong>：Source 用 Rp 上拉、Sink 用 Rd（5.1 kΩ）下拉，CC 分压告诉双方角色、方向与 5 V 电流档位；Ra（约 1 kΩ）用于 VCONN 供电的线缆/附件识别。第二层才是 <strong>PD 报文语言</strong>：Source 发 Source_Capabilities（Fixed/Battery/Variable/PPS PDO），Sink 用 RDO 选择对象与工作点，Source 以 Accept + PS_RDY 确认；合同建立前，Sink 只能按 CC 通告的电流取电。PPS 不是“固定档位”，而是 20 mV/50 mA 步进的动态调压，必须处理 Reject/Wait、功率限制与保护。 </p></div><h2 id="第一层-cc-电阻如何决定角色、方向与电流" tabindex="-1">第一层：CC 电阻如何决定角色、方向与电流 <a class="header-anchor" href="#第一层-cc-电阻如何决定角色、方向与电流" aria-label="Permalink to &quot;第一层：CC 电阻如何决定角色、方向与电流&quot;">​</a></h2><p> Type-C 插座有 CC1、CC2 两根配置通道线，线缆里只有一根 CC 导线真正连通两端，另一根可被用作 VCONN 给线缆内的 E-Marker 或附件供电。Source（DFP，供电方）在 CC1/CC2 上各接一个上拉 Rp；Sink（UFP，受电方）在 CC1/CC2 上各接一个下拉 Rd（5.1 kΩ）。连接后，通电的那根 CC 形成 Rp 与 Rd 的分压，Source 读到低于空载的电压，就知道有 Sink 接入；哪一根 CC 被拉低，决定插头正反与多路复用方向。若两端都是 Source 或都是 Sink，分压不成立或电压落在错误区间，双方应回到未连接/错误状态，不能强行开 VBUS。 </p><p> Rp 的阻值就是“5 V 下能给多少电流”的广告牌：5 V 上拉时，56 kΩ 表示默认 USB 电流（USB 2.0 500 mA、USB 3.x 900 mA 量级），22 kΩ 表示 1.5 A，10 kΩ 表示 3.0 A。若 Rp 由 3.3 V 驱动，则用 36 kΩ、12 kΩ、4.7 kΩ 得到相近的分压区间。以 5 V、Rd=5.1 kΩ 为例：56 kΩ 得 0.417 V，22 kΩ 得 0.941 V，10 kΩ 得 1.689 V；典型检测阈值约为 0.2–0.66 V 默认、0.66–1.23 V 1.5 A、1.23–2.18 V 3 A（具体阈值与容差以 Type-C 规范为准）。DRP（双角色端口）会周期性地在 Rp 与 Rd 之间切换，观察对方是否提供上拉/下拉，从而决定自己成为 Source 还是 Sink。 </p><pre><code>CC 分压（Source Rp + Sink Rd=5.1 kΩ，VBUS=5 V，忽略 5V 上拉内阻与线缆压降）：
V_CC = 5.0 * Rd / (Rp + Rd)
  Rp=56 kΩ -&gt; 5.0*5.1/61.1 = 0.417 V -&gt; 默认 USB 电流（0.5 A USB2 / 0.9 A USB3）
  Rp=22 kΩ -&gt; 5.0*5.1/27.1 = 0.941 V -&gt; 1.5 A @ 5 V
  Rp=10 kΩ -&gt; 5.0*5.1/15.1 = 1.689 V -&gt; 3.0 A @ 5 V
  无 Rd（空载）-&gt; 5.000 V（Source 端看到高电平，判断未连接）
  Ra≈1 kΩ（VCONN 线缆/附件）-&gt; 低阻下拉，进入附件/VCONN 检测流程，不按 Rd 的 5.1 kΩ 处理

3.3 V 驱动 Rp 的对应值（得到相近分压）：
  默认电流 36 kΩ；1.5 A 12 kΩ；3.0 A 4.7 kΩ
DRP：周期性在 Rp 与 Rd 之间切换，直到检测到对方并确定角色。

注意：上表是 5 V 下拉/分压的工程复算；规范还规定了电流源驱动、阈值窗口、
去抖、VCONN 与附件模式等，产品必须用 Type-C 合规测试与实测波形确认。</code></pre><div class="table-wrap"><table class="data"><caption>表 1 · Type-C 端接电阻、角色与检测含义（条件：单 CC 线连接、Rd=5.1 kΩ、5 V/3.3 V Rp 驱动；具体阈值与附件流程以 Type-C 规范为准）</caption><thead><tr><th>端接</th><th>位置/角色</th><th>典型值</th><th>对端看到什么</th><th>结果</th></tr></thead><tbody><tr><td>Rp（默认）</td><td>Source/DFP 的 CC</td><td>56 kΩ（5 V）或 36 kΩ（3.3 V）</td><td>与 Rd 分压约 0.42 V</td><td>默认 USB 电流（USB2 0.5 A 量级，USB3 0.9 A 量级）</td></tr><tr><td>Rp（1.5 A）</td><td>Source/DFP 的 CC</td><td>22 kΩ 或 12 kΩ</td><td>分压约 0.94 V</td><td>5 V / 1.5 A 通告</td></tr><tr><td>Rp（3.0 A）</td><td>Source/DFP 的 CC</td><td>10 kΩ 或 4.7 kΩ</td><td>分压约 1.69 V</td><td>5 V / 3.0 A 通告（不等于 PD 合同）</td></tr><tr><td>Rd</td><td>Sink/UFP 的 CC</td><td>5.1 kΩ ± 容差</td><td>Source 端 CC 被拉低；Sink 端看到 Rp 上拉</td><td>识别 Sink；确定哪根 CC 连通（方向）</td></tr><tr><td>Ra</td><td>VCONN 供电线缆/附件</td><td>约 1 kΩ</td><td>Source 端强下拉，区别于 Rd</td><td>识别 E-Marker 线缆或 VCONN 附件；由 Source 提供 VCONN</td></tr><tr><td>DRP</td><td>双角色端口</td><td>周期性切换 Rp/Rd</td><td>对端看到上拉或下拉交替</td><td>连接后由 CC 状态决定初始 Source/Sink，后续可由 PD 交换</td></tr></tbody></table></div><p> CC 检测还承担两个容易忽略的职责：一是<strong>方向</strong>，主机根据哪根 CC 被 Rd 拉低来切换 SuperSpeed/DisplayPort 多路复用，正反插不需要软件猜；二是<strong>VBUS 开启时机</strong>，Source 只有在确认对端为 Sink（或合法的附件/调试模式）后才打开 VBUS 开关，Type-C 规范要求 VBUS 默认关闭，检测到有效 Sink 后才供电，并在拔出/错误时放电。若产品把 VBUS 常开、或 CC 上拉/下拉接错、或没有做 CC 去抖，会出现“插上就打火/不充电/只在一面能充/接电脑没反应”等典型问题；这些问题的排查优先级永远高于 PD 报文。 </p><h2 id="第二层-pd-消息、消息头与-bmc" tabindex="-1">第二层：PD 消息、消息头与 BMC <a class="header-anchor" href="#第二层-pd-消息、消息头与-bmc" aria-label="Permalink to &quot;第二层：PD 消息、消息头与 BMC&quot;">​</a></h2><p> 当 CC 上检测到有效连接后，Source 可以发送 <code>Source_Capabilities</code> 报文，Sink 从中选择工作点并回 <code>Request</code>；双方通过 BMC（Biphase Mark Coding，双相标记编码）在 CC 线上通信，报文包含前导、SOP（Start of Packet，区分 SOP/SOP&#39;/SOP&#39;&#39;，后者用于线缆/附件）、消息头、数据对象、CRC 与 EOP。消息头固定 16 位：bit15 扩展标志（PD 3.0 的 Extended Message）、bits14–12 数据对象个数（Number of Data Objects，NDO）、bits11–9 MessageID（3 位滚动计数，用于去重与确认）、bit8 Port Power Role（1 为 Source）、bits7–6 Specification Revision、bit5 Port Data Role（1 为 DFP）、bit4 保留、bits3–0 Message Type。控制报文（NDO=0）与数据报文（NDO 大于 0）共用 Message Type 数值空间，靠 NDO 区分，例如 type 0x01 在 NDO=0 时是 GoodCRC，在 NDO&gt;0 时是 Source_Capabilities。 </p><p> 对嵌入式开发，真正要处理的是消息序列而不是 BMC 位流（BMC 通常由 PD 控制器/PHY 完成）。上电或重新连接后，Source 发 Source_Capabilities；Sink 解析每个 PDO，按自己的输入电压范围、最大电流与功率上限挑选，生成 RDO（Request Data Object）发回；Source 若接受则回 <code>Accept</code>，完成电源转换后发 <code>PS_RDY</code>，合同生效；若不能接受回 <code>Reject</code>，若暂时忙回 <code>Wait</code>。之后 Sink 可以再发 Request 调整电压（如 PPS 升压/降压），Source 也可发 <code>Source_Capabilities</code> 更新能力，或通过 <code>Alert</code> 通知异常。<code>Soft_Reset</code> 重置协议层并重新协商，<code>Hard_Reset</code> 则回到默认供电并重新建立 PD 通信。MessageID 与 GoodCRC 的确认/重试机制保证链路可靠，但策略层仍要处理超时、Reject 与合同失效。 </p><pre><code>PD 消息头（16 位，PD 3.0；位序以规范当前版本为准）：
bit15     Extended（0=非扩展；PD 2.0 保留）
bits14-12 Number of Data Objects（NDO，0=控制报文，1..7=数据对象个数）
bits11-9  MessageID（滚动计数）
bit8      Port Power Role（1=Source，0=Sink）
bits7-6   Specification Revision（01b=2.0，10b=3.0）
bit5      Port Data Role（1=DFP，0=UFP）
bit4      Reserved
bits3-0   Message Type（控制与数据共用数值空间）

本页 Source_Capabilities 示例（header 0x41A1，NDO=4，type=1，id=0，Source/DFP，rev=3.0）：
A1 41 | 2C 91 01 00 | C8 D0 02 00 | 2C B1 04 00 | 3C 21 DC C0
        PDO1 5V/3A     PDO2 9V/2A     PDO3 15V/3A     PDO4 PPS 3.3-11V/3A
（只画 header+PDO；真实报文还有 preamble/SOP/CRC/EOP 与 BMC 编码）

常用 Message Type（NDO=0 为控制，NDO&gt;0 为数据）：
控制：GoodCRC 0x01, GotoMin 0x02, Accept 0x03, Reject 0x04, PS_RDY 0x05,
      Get_Source_Cap 0x06, Get_Sink_Cap 0x07, DR_Swap 0x08, PR_Swap 0x09,
      VCONN_Swap 0x0A, Wait 0x0B, Soft_Reset 0x0C
数据：Source_Capabilities 0x01, Request 0x02, BIST 0x03, Sink_Capabilities 0x04,
      Battery_Status 0x05, Alert 0x06, Get_Country_Info 0x07, Enter_USB 0x08,
      Vendor_Defined 0x0F（0x09-0x0E 留给 EPR/其他扩展，按当前规范）</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · PD 协商关键报文与策略动作（条件：USB PD 3.0；PD 3.1 EPR 与扩展报文另按对应章节）</caption><thead><tr><th>报文</th><th>方向 / NDO</th><th>携带内容</th><th>触发时机</th><th>策略层应做</th></tr></thead><tbody><tr><td>Source_Capabilities</td><td>Source → Sink；NDO 1–7</td><td>一个或多个 PDO：Fixed/Battery/Variable/PPS</td><td>连接、源端能力变化、Get_Source_Cap</td><td>完整解析 PDO 类型、电压、电流、功率与能力位；不能只读第一个</td></tr><tr><td>Request</td><td>Sink → Source；NDO=1</td><td>RDO：对象位置 + 工作电流/电压（或功率）</td><td>Sink 选定工作点</td><td>对象位置从 1 开始；工作点必须落在该 PDO 范围内；先守 CC 默认电流</td></tr><tr><td>Accept</td><td>Source → Sink；NDO=0</td><td>接受请求</td><td>源端可满足请求</td><td>等待 PS_RDY 后才认为合同生效；超时则重试/复位</td></tr><tr><td>PS_RDY</td><td>Source → Sink；NDO=0</td><td>电源已就绪</td><td>输出电压/电流达到目标</td><td>更新输入限流、使能负载、记录合同（mV/mA）</td></tr><tr><td>Reject / Wait</td><td>Source → Sink；NDO=0</td><td>拒绝 / 暂不可用</td><td>无法满足、正在调压或忙</td><td>Reject 不要原样重试：降低需求或换 PDO；Wait 按间隔重试</td></tr><tr><td>Soft_Reset</td><td>双向；NDO=0</td><td>协议层复位</td><td>消息错误/状态失步</td><td>清 MessageID/重发能力；供电可保持，但合同与 PPS 状态需重同步</td></tr><tr><td>Get_Source_Cap</td><td>Sink → Source；NDO=0</td><td>请求能力列表</td><td>连接初期/恢复后</td><td>源端重发 Source_Capabilities；Sink 重选合同</td></tr><tr><td>PR_Swap / DR_Swap</td><td>双向；NDO=0</td><td>电源/数据角色交换请求</td><td>DRP 或双角色设备需要换角色</td><td>先确认对端能力与当前合同；按规范序列完成后再改角色/供电路径</td></tr></tbody></table></div><h2 id="pdo-与-rdo-32-位里的电压、电流与能力位" tabindex="-1">PDO 与 RDO：32 位里的电压、电流与能力位 <a class="header-anchor" href="#pdo-与-rdo-32-位里的电压、电流与能力位" aria-label="Permalink to &quot;PDO 与 RDO：32 位里的电压、电流与能力位&quot;">​</a></h2><p> PD 的功率能力用 32 位 PDO 表示，高 2 位是类型：00 Fixed（固定电压）、01 Battery（电池）、10 Variable（非电池可变电压）、11 Augmented（增强，当前主要是 PPS APDO）。Fixed PDO 的电压在 bits19–10（50 mV 单位）、最大电流在 bits9–0（10 mA 单位），bits29–25 是能力位（Dual-Role Power、USB Suspend、Unconstrained Power、USB Communications、Dual-Role Data），bits21–20 是 Peak Current，bits24–22 保留。例如 5 V/3 A 是 0x0001912C，9 V/2 A 是 0x0002D0C8，15 V/3 A 是 0x0004B12C；这个位布局与很多人的直觉（把电压放高位、电流放低位）正好相反，靠“看起来像”去拼 PDO 很容易把 5 V/3 A 解成别的值。 </p><p> PPS APDO（Augmented PDO）用 bits24–17 表示最大电压（100 mV 单位）、bits15–8 表示最小电压（100 mV）、bits6–0 表示最大电流（50 mA 单位）；bit27 是 PPS Power Limited，bit16/bit7 保留。它描述的是一个可调范围，而不是固定档：Source 可提供 3.3–11 V、3 A，Sink 可以在范围内按 20 mV 步进请求任意输出电压（对应 RDO 的 11 位电压字段，20 mV 单位），电流按 50 mA 步进请求。PPS 的工程价值是给 2S/3S 电池做直充（避免额外充电 IC 的开关损耗）、给屏幕/音频供电做动态调压；代价是协议更复杂，需要处理 Source 的 PPS 功率限制、周期性状态更新、过压/过流保护与动态负载。 </p><pre><code>Fixed Supply PDO（type=00b）：
bits31-30 00b；bit29 Dual-Role Power；bit28 USB Suspend；bit27 Unconstrained Power；
bit26 USB Communications；bit25 Dual-Role Data；bits24-22 Reserved；bits21-20 Peak Current；
bits19-10 Voltage（50 mV 单位，0–10.23 V 量程）；bits9-0 Maximum Current（10 mA 单位）
  5 V/3 A  = (100 &lt;&lt; 10) | 300  = 0x0001912C
  9 V/2 A  = (180 &lt;&lt; 10) | 200  = 0x0002D0C8
  15 V/3 A = (300 &lt;&lt; 10) | 300  = 0x0004B12C

PPS APDO（type=11b）：
bits31-30 11b；bit27 PPS Power Limited；bits24-17 Max Voltage（100 mV）；bits15-8 Min Voltage（100 mV）；
bits6-0 Maximum Current（50 mA）；bit16、bit7 保留
  3.3–11 V / 3 A = (3&lt;&lt;30) | (110&lt;&lt;17) | (33&lt;&lt;8) | 60 = 0xC0DC213C

Request Data Object（RDO；以 PDO 索引与工作点为例）：
bits31-28 Reserved（bit31=0，Object Position 在 bits28-30，1 起始）
bit27 GiveBack；bit26 Capability Mismatch；bit25 USB Comm；bit24 No USB Suspend
Fixed/Variable：bits19-10 Operating Current（10 mA），bits9-0 Max Operating Current（10 mA）
PPS：bits19-9 Output Voltage（20 mV），bits6-0 Operating Current（50 mA）
  固定 9 V/2 A：pos=2 -&gt; RDO = (2&lt;&lt;28) | (200&lt;&lt;10) | 200 = 0x200320C8
  PPS 8.4 V/2.5 A：pos=4 -&gt; RDO = (4&lt;&lt;28) | (420&lt;&lt;9) | 50 = 0x40034832</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · PDO 类型、位布局与用法（条件：USB PD 3.0；Battery/Variable 字段按 Sink/源端角色与规范章节，Demo 只编解码 Fixed 与 PPS）</caption><thead><tr><th>PDO 类型</th><th>type 位</th><th>关键字段</th><th>典型用途</th><th>注意</th></tr></thead><tbody><tr><td>Fixed Supply</td><td>00</td><td>Voltage[19:10]（50 mV）、Max Current[9:0]（10 mA）、能力位[29:25]、Peak[21:20]</td><td>5/9/15/20 V 固定档，通用充电器</td><td>能力位与角色/供电属性相关；请求工作电流不得超过 PDO 电流</td></tr><tr><td>Battery</td><td>01</td><td>Max Voltage[29:20]（50 mV）、Min Voltage[19:10]、Max Power[9:0]（250 mW 档，按规范）</td><td>电池供电的 Source（移动电源等）</td><td>按功率而非恒流；需处理电压漂移；本页不展开</td></tr><tr><td>Variable</td><td>10</td><td>Max Voltage[29:20]、Min Voltage[19:10]、Operational Current[9:0]</td><td>非电池可变电压源</td><td>不是 PPS；步进与协商方式不同，勿混用</td></tr><tr><td>Augmented / PPS</td><td>11</td><td>Max V[24:17]（100 mV）、Min V[15:8]、Max I[6:0]（50 mA）、Power Limited bit27</td><td>2S/3S 电池直充、动态调压</td><td>20 mV/50 mA 步进；受功率限制与 PPS 状态约束；需过压/过流保护</td></tr></tbody></table></div><h2 id="受电策略-先守默认电流-再选合同" tabindex="-1">受电策略：先守默认电流，再选合同 <a class="header-anchor" href="#受电策略-先守默认电流-再选合同" aria-label="Permalink to &quot;受电策略：先守默认电流，再选合同&quot;">​</a></h2><p> Sink 的策略要从“未协商前”开始：插上 Source 后，PD 还没建立合同，Sink 只能按 CC 上 Rp 通告的电流取电（默认/1.5 A/3 A）。很多产品把 PD 协商当作“插上就有 20 V”，在协商前就打开大负载，结果 Source 过流保护、VBUS 塌陷、系统反复重启，看起来像“协议不稳定”，本质是上电时序与默认电流预算没做。正确顺序是：CC 检测 → 读取 Rp 档位 → 限制输入电流到默认值 → 等 Source_Capabilities → 选择可行 PDO/RDO → Request → 等 Accept + PS_RDY → 更新限流/使能充电或负载 → PPS 调压/调流时逐步变化并监控电压电流。 </p><p> “选哪个 PDO”不是简单挑最大功率。Sink 要同时满足输入电压范围（适配器/充电 IC 的耐压与效率）、最大电流（连接器、线缆、电感与 PCBA 载流）、最大功率（热与适配器容量）以及应用需求（电池直充需要 PPS 电压覆盖电池电压区间；固定 9 V 负载不能用 5 V；12 V 风扇可能需要 15 V 或 PPS）。合理的策略是：先按电压范围与电流上限筛掉不可行 PDO，再在可行集合里按功率/效率/热选最优；若没有可行 PDO，宁可停在 Type-C 默认 5 V 并降低负载，也不要发一个越界的 Request。Demo 中 2S 电池（6.0–8.4 V、2.5 A）在 5 V/3 A、9 V/2 A、15 V/3 A、PPS 3.3–11 V/3 A 的能力表里只能选 PPS 8.4 V/2.5 A（21 W）；而 9 V±5%、2 A、功率上限 18 W 的负载应选固定 9 V/2 A（18 W），因为 PPS 若按 9.4 V/2 A 会超过 18 W 上限。 </p><p> 保护与异常处理是受电策略的一半。输入过压（Source 输出高于合同/器件耐压）、过流（负载或短路超过合同/默认电流）、过温（充电 IC/连接器/线缆）、VBUS 跌落（线缆阻抗、接触电阻、Source 限流）、CC 短路/异常、PD 消息超时或 CRC 错，都要有明确动作：降功率、关充电、发 Alert、软复位/硬复位、或进入默认 5 V 安全态。PPS 尤其要监控：Source 可能在功率受限时降低输出或发 Alert；Sink 应按 PPS 规范周期请求状态并调整电流，不能假设电压永远恒定。线缆的 E-Marker 也影响 5 A/100 W 以上的能力；3 A 线缆上请求 5 A 属于越界，Source 应拒绝/保护，Sink 也不应发起。具体电压/电流范围、时序与保护阈值必须按 Type-C/PD 规范与器件手册，不能只靠 Demo 的阈值。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 常见异常、检测方式与受电侧动作（条件：USB Type-C/PD 3.0 Sink；保护阈值与动作按产品规格与器件手册）</caption><thead><tr><th>异常</th><th>检测</th><th>风险</th><th>建议动作</th></tr></thead><tbody><tr><td>未协商即大电流</td><td>PD 合同未建立，负载电流超过 Rp 默认档</td><td>VBUS 塌陷、Source 保护、反复重启</td><td>上电先限流到 Rp 档；等 PS_RDY 再放开负载</td></tr><tr><td>Request 越界 / PDO 不存在</td><td>RDO 的 Object Position、电压/电流超出 Source_Capabilities</td><td>Reject、反复重试、合同失败</td><td>完整解析 PDO 再选；处理 Reject/Wait；无可行 PDO 时退回默认 5 V</td></tr><tr><td>PPS 电压/电流越界</td><td>RDO 超出 APDO 的 Min/Max 或功率限制</td><td>Source Reject/保护；电池过充风险</td><td>限幅在 APDO 范围与功率限制内；PPS 调压按 20 mV 步进并监控</td></tr><tr><td>输入过压/欠压</td><td>VBUS 采样超过器件耐压或低于 UVLO</td><td>器件损坏或欠压复位</td><td>快速关断/隔离，必要时 Hard Reset；恢复后重新协商</td></tr><tr><td>过流/短路</td><td>输入电流采样超过合同/默认限值</td><td>连接器/线缆发热、Source 保护</td><td>限流、断开负载、上报；排除故障后软启动</td></tr><tr><td>过温</td><td>充电 IC/连接器/线缆 NTC 或芯片结温</td><td>热失控、寿命下降、烫伤</td><td>降功率/降电压、报警；超限关断并迟滞恢复</td></tr><tr><td>PD 通信失步</td><td>MessageID/GoodCRC 异常、超时、Hard Reset</td><td>合同失效、供电掉落</td><td>Soft_Reset 重协商；Hard Reset 后回默认 5 V，再选合同</td></tr><tr><td>线缆/附件不匹配</td><td>Ra/VCONN、E-Marker 能力与请求不符</td><td>5 A/100 W 线缆误用、附件不工作</td><td>读取线缆能力；只在 E-Marker 支持时请求高功率/高电流</td></tr></tbody></table></div><h2 id="可运行-demo-cc-检测、pdo-解码、受电策略与握手" tabindex="-1">可运行 Demo：CC 检测、PDO 解码、受电策略与握手 <a class="header-anchor" href="#可运行-demo-cc-检测、pdo-解码、受电策略与握手" aria-label="Permalink to &quot;可运行 Demo：CC 检测、PDO 解码、受电策略与握手&quot;">​</a></h2><p> 下面这段 Python 用标准库实现三层模型：① 按 Source Rp 与 Sink Rd 分压计算 CC 电压并分类默认/1.5 A/3 A（阈值按典型窗口，仅供参考）；② 构造并解析 Source_Capabilities 的 16 位消息头与 4 个 PDO（5 V/3 A、9 V/2 A、15 V/3 A、PPS 3.3–11 V/3 A），按 Fixed 与 PPS 的位布局解码；③ 对两个 Sink 约束（2S 电池直充、9 V±5% 负载）做 PDO 筛选与 RDO 生成，输出 Request/Accept/PS_RDY 握手；最后演示只有 5 V/3 A 与 9 V/2 A、没有 PPS 的受限 Source 下，2S 电池无可行 PDO 时不发起越界请求。所有位值、能力表与阈值均为构造示例，不对应具体充电器或芯片；代码只依赖 Python 3 标准库，不含 BMC 与 CRC 物理层。 </p><pre><code>#!/usr/bin/env python3
&quot;&quot;&quot;Type-C CC detection + USB PD PDO/RDO policy model. Stdlib only.
No BMC/CRC physical layer; headers, PDOs and RDOs are constructed examples.
&quot;&quot;&quot;
import struct


def detect_cc(rp_ohm, rd_ohm=5100, vbus=5.0):
    v = vbus * rd_ohm / (rp_ohm + rd_ohm)
    if 0.2 &lt;= v &lt; 0.66:
        return v, &quot;default USB current (0.5 A USB2 / 0.9 A USB3)&quot;
    if 0.66 &lt;= v &lt; 1.23:
        return v, &quot;1.5 A @ 5 V&quot;
    if 1.23 &lt;= v &lt;= 2.18:
        return v, &quot;3.0 A @ 5 V&quot;
    return v, &quot;outside Type-C current thresholds&quot;


def fixed_pdo(mv, ma, flags=0):
    return (0 &lt;&lt; 30) | (flags &amp; 0x3E000000) | (((mv // 50) &amp; 0x3FF) &lt;&lt; 10) | ((ma // 10) &amp; 0x3FF)


def pps_apdo(vmin_mv, vmax_mv, imax_ma, limited=False):
    return ((3 &lt;&lt; 30) | ((1 &lt;&lt; 27) if limited else 0)
            | (((vmax_mv // 100) &amp; 0xFF) &lt;&lt; 17)
            | (((vmin_mv // 100) &amp; 0xFF) &lt;&lt; 8)
            | ((imax_ma // 50) &amp; 0x7F))


def decode_pdo(p):
    kind = p &gt;&gt; 30
    if kind == 0:
        flags = (p &gt;&gt; 25) &amp; 0x1F
        peak = (p &gt;&gt; 20) &amp; 0x3
        mv = ((p &gt;&gt; 10) &amp; 0x3FF) * 50
        ma = (p &amp; 0x3FF) * 10
        return {&quot;kind&quot;: &quot;fixed&quot;, &quot;mv&quot;: mv, &quot;ma&quot;: ma, &quot;w&quot;: mv * ma / 1e6,
                &quot;flags&quot;: flags, &quot;peak&quot;: peak}
    if kind == 3:
        vmax = ((p &gt;&gt; 17) &amp; 0xFF) * 100
        vmin = ((p &gt;&gt; 8) &amp; 0xFF) * 100
        imax = (p &amp; 0x7F) * 50
        return {&quot;kind&quot;: &quot;pps&quot;, &quot;vmin&quot;: vmin, &quot;vmax&quot;: vmax, &quot;ma&quot;: imax,
                &quot;w&quot;: vmax * imax / 1e6, &quot;limited&quot;: bool(p &amp; (1 &lt;&lt; 27))}
    return {&quot;kind&quot;: &quot;other&quot;, &quot;raw&quot;: p}


def pd_header(msg_type, ndo, msg_id, power_role, data_role, rev=0x2, extended=0):
    return ((extended &amp; 1) &lt;&lt; 15 | (ndo &amp; 7) &lt;&lt; 12 | (msg_id &amp; 7) &lt;&lt; 9
            | (power_role &amp; 1) &lt;&lt; 8 | (rev &amp; 3) &lt;&lt; 6 | (data_role &amp; 1) &lt;&lt; 5
            | (msg_type &amp; 0x1F))


def parse_header(h):
    return {&quot;ext&quot;: (h &gt;&gt; 15) &amp; 1, &quot;ndo&quot;: (h &gt;&gt; 12) &amp; 7, &quot;id&quot;: (h &gt;&gt; 9) &amp; 7,
            &quot;power_role&quot;: &quot;Source&quot; if (h &gt;&gt; 8) &amp; 1 else &quot;Sink&quot;,
            &quot;rev&quot;: {0: &quot;1.0&quot;, 1: &quot;2.0&quot;, 2: &quot;3.0&quot;}.get((h &gt;&gt; 6) &amp; 3, &quot;?&quot;),
            &quot;data_role&quot;: &quot;DFP&quot; if (h &gt;&gt; 5) &amp; 1 else &quot;UFP&quot;, &quot;type&quot;: h &amp; 0x1F}


def rdo_fixed(pos, op_ma, max_ma):
    return ((pos &amp; 7) &lt;&lt; 28) | (((op_ma // 10) &amp; 0x3FF) &lt;&lt; 10) | ((max_ma // 10) &amp; 0x3FF)


def rdo_pps(pos, mv, ma):
    return ((pos &amp; 7) &lt;&lt; 28) | (((mv // 20) &amp; 0x7FF) &lt;&lt; 9) | ((ma // 50) &amp; 0x7F)


def decode_rdo(rdo, pdo):
    pos = (rdo &gt;&gt; 28) &amp; 7
    if pdo[&quot;kind&quot;] == &quot;fixed&quot;:
        return {&quot;pos&quot;: pos, &quot;op_ma&quot;: ((rdo &gt;&gt; 10) &amp; 0x3FF) * 10, &quot;max_ma&quot;: (rdo &amp; 0x3FF) * 10}
    if pdo[&quot;kind&quot;] == &quot;pps&quot;:
        return {&quot;pos&quot;: pos, &quot;mv&quot;: ((rdo &gt;&gt; 9) &amp; 0x7FF) * 20, &quot;ma&quot;: (rdo &amp; 0x7F) * 50}
    return {&quot;pos&quot;: pos}


def select_contract(caps, vmin, vmax, imax, pmax):
    &quot;&quot;&quot;Pick a feasible PDO at the highest power; fixed wins ties over PPS.&quot;&quot;&quot;
    cands = []
    for idx, pdo in enumerate(caps, 1):
        if pdo[&quot;kind&quot;] == &quot;fixed&quot;:
            if vmin &lt;= pdo[&quot;mv&quot;] &lt;= vmax and pdo[&quot;ma&quot;] &lt;= imax and pdo[&quot;w&quot;] &lt;= pmax / 1000.0:
                cands.append((-(pdo[&quot;w&quot;]), 0, idx, pdo, rdo_fixed(idx, pdo[&quot;ma&quot;], pdo[&quot;ma&quot;])))
        elif pdo[&quot;kind&quot;] == &quot;pps&quot;:
            lo = max(vmin, pdo[&quot;vmin&quot;])
            hi = min(vmax, pdo[&quot;vmax&quot;])
            if lo &lt;= hi:
                mv = hi
                ma = min(imax, pdo[&quot;ma&quot;])
                if mv * ma / 1e6 &lt;= pmax / 1000.0:
                    cands.append((-(mv * ma / 1e6), 1, idx, pdo, rdo_pps(idx, mv, ma)))
    if not cands:
        return None
    cands.sort()
    _, _, idx, pdo, rdo = cands[0]
    return {&quot;index&quot;: idx, &quot;pdo&quot;: pdo, &quot;rdo&quot;: rdo}


def main():
    print(&quot;=== CC detection: Source Rp + Sink Rd (5.1 kohm), VBUS=5 V ===&quot;)
    for name, rp in [(&quot;default&quot;, 56000), (&quot;1.5 A&quot;, 22000), (&quot;3.0 A&quot;, 10000)]:
        v, adv = detect_cc(rp, 5100)
        print(&quot;  Rp=%5.1f k -&gt; Vcc=%.3f V -&gt; %-58s (%s)&quot; % (rp / 1000.0, v, adv, name))
    print(&quot;  open (no Rd): Vcc=5.000 V -&gt; no attach; Ra~1 kohm marks a VCONN-powered cable/accessory&quot;)

    pdo1 = fixed_pdo(5000, 3000)
    pdo2 = fixed_pdo(9000, 2000)
    pdo3 = fixed_pdo(15000, 3000)
    pdo4 = pps_apdo(3300, 11000, 3000)
    caps_raw = [pdo1, pdo2, pdo3, pdo4]
    caps = [decode_pdo(p) for p in caps_raw]
    hdr = pd_header(0x01, 4, 0, 1, 1, rev=0x2)
    msg = struct.pack(&quot;&lt;H&quot;, hdr) + b&quot;&quot;.join(struct.pack(&quot;&lt;I&quot;, p) for p in caps_raw)
    print(&quot;\\n=== Source_Capabilities: header=0x%04X (%d bytes header+PDOs) ===&quot; % (hdr, len(msg)))
    print(&quot;  &quot;, parse_header(hdr))
    for i, (raw, p) in enumerate(zip(caps_raw, caps), 1):
        if p[&quot;kind&quot;] == &quot;fixed&quot;:
            print(&quot;   PDO%d fixed  %5.2f V / %4.2f A = %5.2f W  raw=0x%08X&quot; % (
                i, p[&quot;mv&quot;] / 1000.0, p[&quot;ma&quot;] / 1000.0, p[&quot;w&quot;], raw))
        else:
            print(&quot;   PDO%d PPS    %4.1f-%5.1f V / %4.2f A (max %5.2f W) limited=%s  raw=0x%08X&quot; % (
                i, p[&quot;vmin&quot;] / 1000.0, p[&quot;vmax&quot;] / 1000.0, p[&quot;ma&quot;] / 1000.0, p[&quot;w&quot;],
                p[&quot;limited&quot;], raw))

    print(&quot;\\n=== Sink policy: choose a contract under input constraints ===&quot;)
    profiles = [(&quot;2S battery direct-charge&quot;, 6000, 8400, 2500, 25000),
                (&quot;9 V ±5% load, 2 A, power cap 18 W&quot;, 8600, 9400, 2000, 18000)]
    for name, vmin, vmax, imax, pmax in profiles:
        sel = select_contract(caps, vmin, vmax, imax, pmax)
        if not sel:
            print(&quot;  %s: no feasible PDO -&gt; no contract&quot; % name)
            continue
        p = sel[&quot;pdo&quot;]
        rdo = sel[&quot;rdo&quot;]
        d = decode_rdo(rdo, p)
        if p[&quot;kind&quot;] == &quot;pps&quot;:
            desc = &quot;PPS %.2f V / %.2f A = %.2f W&quot; % (d[&quot;mv&quot;] / 1000.0, d[&quot;ma&quot;] / 1000.0,
                                                    d[&quot;mv&quot;] * d[&quot;ma&quot;] / 1e6)
        else:
            desc = &quot;fixed %.2f V / %.2f A = %.2f W&quot; % (p[&quot;mv&quot;] / 1000.0, d[&quot;op_ma&quot;] / 1000.0,
                                                       p[&quot;mv&quot;] * d[&quot;op_ma&quot;] / 1e6)
        print(&quot;  %-38s -&gt; PDO%d, RDO=0x%08X, %s&quot; % (name, sel[&quot;index&quot;], rdo, desc))

    print(&quot;\\n=== PD handshake for the 2S profile (PPS request 8.4 V / 2.5 A) ===&quot;)
    sel = select_contract(caps, 6000, 8400, 2500, 25000)
    req = pd_header(0x02, 1, 1, 0, 0, rev=0x2)
    acc = pd_header(0x03, 0, 2, 1, 1, rev=0x2)
    psr = pd_header(0x05, 0, 3, 1, 1, rev=0x2)
    print(&quot;  S: Source_Capabilities 0x%04X  (5V/3A, 9V/2A, 15V/3A, PPS 3.3-11V/3A)&quot; % hdr)
    print(&quot;  K: Request            0x%04X  RDO=0x%08X -&gt; PDO%d&quot; % (req, sel[&quot;rdo&quot;], sel[&quot;index&quot;]))
    print(&quot;  S: Accept             0x%04X  (msg_id=2)&quot; % acc)
    print(&quot;  S: PS_RDY             0x%04X  (msg_id=3)&quot; % psr)
    print(&quot;  contract: 8.40 V / 2.50 A = 21.00 W; before PD: Type-C Rp 10 k advertised 3.0 A @ 5 V&quot;)

    print(&quot;\\n=== restricted source (5V/3A + 9V/2A, no PPS) vs 2S profile ===&quot;)
    small = [fixed_pdo(5000, 3000), fixed_pdo(9000, 2000)]
    sel2 = select_contract([decode_pdo(p) for p in small], 6000, 8400, 2500, 25000)
    print(&quot;  feasible PDO:&quot;, None if not sel2 else sel2[&quot;index&quot;])
    print(&quot;  result: no PD contract; sink stays on Type-C default 5 V and must limit load (no 9 V request outside range)&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 保存为 <code>typec_pd_demo.py</code> 后运行 <code>python typec_pd_demo.py</code>。本机实跑输出如下（Python 3.12）。要点：① 56 kΩ/22 kΩ/10 kΩ 的 Rp 分别得到 0.417/0.941/1.689 V，对应默认、1.5 A、3 A；② Source_Capabilities 头 0x41A1（NDO=4、Source、DFP、rev 3.0），4 个 PDO 解码为 15 W/18 W/45 W 与 PPS 33 W，原始值与预期一致；③ 2S 电池选 PDO4（PPS 8.4 V/2.5 A = 21 W），RDO=0x40034832；9 V 负载选 PDO2（固定 9 V/2 A = 18 W），RDO=0x200320C8；④ 握手输出 Request 0x1282、Accept 0x05A3、PS_RDY 0x07A5；⑤ 受限 Source 下无可行 PDO，Sink 停在默认 5 V 且不请求越界的 9 V。 </p><pre><code>=== CC detection: Source Rp + Sink Rd (5.1 kohm), VBUS=5 V ===
  Rp= 56.0 k -&gt; Vcc=0.417 V -&gt; default USB current (0.5 A USB2 / 0.9 A USB3)              (default)
  Rp= 22.0 k -&gt; Vcc=0.941 V -&gt; 1.5 A @ 5 V                                                (1.5 A)
  Rp= 10.0 k -&gt; Vcc=1.689 V -&gt; 3.0 A @ 5 V                                                (3.0 A)
  open (no Rd): Vcc=5.000 V -&gt; no attach; Ra~1 kohm marks a VCONN-powered cable/accessory

=== Source_Capabilities: header=0x41A1 (18 bytes header+PDOs) ===
   {&#39;ext&#39;: 0, &#39;ndo&#39;: 4, &#39;id&#39;: 0, &#39;power_role&#39;: &#39;Source&#39;, &#39;rev&#39;: &#39;3.0&#39;, &#39;data_role&#39;: &#39;DFP&#39;, &#39;type&#39;: 1}
   PDO1 fixed   5.00 V / 3.00 A = 15.00 W  raw=0x0001912C
   PDO2 fixed   9.00 V / 2.00 A = 18.00 W  raw=0x0002D0C8
   PDO3 fixed  15.00 V / 3.00 A = 45.00 W  raw=0x0004B12C
   PDO4 PPS     3.3- 11.0 V / 3.00 A (max 33.00 W) limited=False  raw=0xC0DC213C

=== Sink policy: choose a contract under input constraints ===
  2S battery direct-charge               -&gt; PDO4, RDO=0x40034832, PPS 8.40 V / 2.50 A = 21.00 W
  9 V ±5% load, 2 A, power cap 18 W      -&gt; PDO2, RDO=0x200320C8, fixed 9.00 V / 2.00 A = 18.00 W

=== PD handshake for the 2S profile (PPS request 8.4 V / 2.5 A) ===
  S: Source_Capabilities 0x41A1  (5V/3A, 9V/2A, 15V/3A, PPS 3.3-11V/3A)
  K: Request            0x1282  RDO=0x40034832 -&gt; PDO4
  S: Accept             0x05A3  (msg_id=2)
  S: PS_RDY             0x07A5  (msg_id=3)
  contract: 8.40 V / 2.50 A = 21.00 W; before PD: Type-C Rp 10 k advertised 3.0 A @ 5 V

=== restricted source (5V/3A + 9V/2A, no PPS) vs 2S profile ===
  feasible PDO: None
  result: no PD contract; sink stays on Type-C default 5 V and must limit load (no 9 V request outside range)</code></pre><p> 你可以改这段脚本做策略回归：把源端 PPS 的最大电流从 3 A 改成 2 A，检查 2S 电池是否仍选 PPS、电流是否被限制在 2 A；把 PPS 的 Power Limited 置位，检查策略是否降额；把 9 V 负载的功率上限改为 17 W，观察固定 9 V/2 A 被排除后是否无可行合同；把 Sink 的输入上限改为 12 V，观察 15 V PDO 被排除；把 CC 的 Rp 改为 22 kΩ，确认默认限流变为 1.5 A。真实产品还要把这些策略与 PD 控制器固件、充电 IC 的动态电压/电流调节、NTC 与 VBUS 采样、线缆 E-Marker 读取、硬复位/软复位流程结合，并用 PD 协议分析仪验证。 </p><h2 id="失效反例-硬编码-9-v-2-a-的受电设备-遇到-5-v-3-a-充电器" tabindex="-1">失效反例：硬编码 9 V/2 A 的受电设备，遇到 5 V/3 A 充电器 <a class="header-anchor" href="#失效反例-硬编码-9-v-2-a-的受电设备-遇到-5-v-3-a-充电器" aria-label="Permalink to &quot;失效反例：硬编码 9 V/2 A 的受电设备，遇到 5 V/3 A 充电器&quot;">​</a></h2><p><strong>现象：</strong>一款 2S 电池设备设计为 PD 9 V/2 A 充电，实验室用 45 W 多档充电器正常；量产换上随机附带的 5 V/3 A 充电器后，设备不充电，偶尔反复重启；插到支持 PD 但只有 5 V/3 A 的电脑 C 口，也充不进。工程师怀疑“充电器不兼容”，但用同款充电器给手机能正常 5 V 充电。 </p><p><strong>根因：</strong>固件没有从 <code>Source_Capabilities</code> 里解析 PDO，而是硬编码 <code>Request</code> 的对象位置 2、工作电流 2 A（假设 PDO2 永远是 9 V/2 A）。5 V/3 A 充电器只有 1 个 PDO（或 PDO2 是别的值），Source 收到越界请求只能 <code>Reject</code>，Sink 没处理 Reject/没有回退，继续按 9 V 负载逻辑打开充电电流，导致输入欠压、反复重启。另一种常见变体是：Source 给出 9 V/2 A 但线缆/连接器压降大，Sink 按 2 A 满载时 VBUS 跌到 UVLO，固件没有做输入电压/电流闭环，也没有按合同电流限流。Demo 的“受限 Source”场景就是该故障的简化复现：无 PPS、PDO 不满足 2S 电池的 6.0–8.4 V 窗口时，正确策略是不发越界 Request、停在 5 V 默认档并告知应用。 </p><p><strong>验证：</strong>①在 CC 上用 PD 协议分析仪抓 Source_Capabilities 与 Request/Reject，核对 RDO 的 Object Position、电压/电流字段是否落在 PDO 范围内；②读回 Source 的 PDO 列表，确认不同充电器的 PDO 数量、顺序与类型并不固定；③测 VBUS/CC 波形与输入电流，在 Request 被 Reject 后观察 Sink 是否仍拉大电流；④换 5 V-only、PD 5 V/3 A、PD 9 V/2 A、PPS 多档充电器做矩阵测试；⑤检查固件是否处理 Reject、Wait、Soft_Reset、Hard_Reset 与超时。 </p><p><strong>对策：</strong>把“能力解析 → 可行集合 → 选择 → RDO 生成 → 握手”做成状态机，不允许硬编码 PDO 索引；上电先按 CC 默认电流限流，合同建立后再逐步放开；对 Reject 采取降级/重选/退默认，对 Wait 做退避重试，对超时/软复位做重同步；PPS 要按 APDO 范围与功率限制限幅，并按规范处理状态/功率限制；输入侧加 VBUS 采样、过压/欠压/过流/过温保护与 dV/dt 斜率控制，避免热插拔浪涌与线缆压降导致重启。产品规格里要列出支持的源端能力矩阵，而不是默认“有 Type-C 就能 9 V”。 </p><div class="callout warn"><div class="callout-title">Type-C 的“默认电流”不是“随便取”</div><p> 没有 PD 合同，Sink 只能按 CC 上 Rp 通告的电流取电；有 PD 合同，也只能按 Request/Accept 的合同与 PPS 范围取电。把充电器当“恒压源”直接拉满载，或把 5 A 线缆能力当成 3 A 线缆也能跑，轻则掉压重启，重则过热/损坏连接器。先读 Rp 与 PDO，再决定拉多少电流；保护阈值与器件耐压要按最坏输入设计。 </p></div><h2 id="设计与验收清单" tabindex="-1">设计与验收清单 <a class="header-anchor" href="#设计与验收清单" aria-label="Permalink to &quot;设计与验收清单&quot;">​</a></h2><ol class="steps"><li><strong>CC 端接与角色：</strong>Source 的 Rp 三档、Sink 的 Rd 5.1 kΩ、Ra/VCONN 与 DRP 切换按规范设计；CC 去抖、方向识别与 VBUS 开启/放电时序正确；不把 CC 复用为 ID。</li><li><strong>默认供电：</strong>PD 未协商前按 Rp 档位限流（USB2/USB3 默认、1.5 A、3 A）；死电池/低电量时仍能进入默认 5 V 安全态；VBUS 默认关闭，检测后开启。</li><li><strong>PD 协议层：</strong>消息头字段、NDO、MessageID、Spec Revision 与 CRC/GoodCRC 正确处理；支持 Source_Capabilities、Request、Accept、PS_RDY、Reject、Wait、Soft_Reset、Hard_Reset；超时与重试有上限。</li><li><strong>PDO 解析：</strong>Fixed/Battery/Variable/PPS 类型识别与位字段解码正确；不依赖 PDO 顺序；PPS 的 Min/Max、电流 50 mA 步进、Power Limited 位与保留位处理正确。</li><li><strong>RDO 生成：</strong>Object Position 从 1 开始；固定 PDO 的 Operating/Max Operating Current 与 PPS 的 20 mV/50 mA 字段正确；请求不越界；按源端合同更新输入限流。</li><li><strong>受电策略：</strong>按输入电压范围、电流上限、功率/热约束筛选 PDO；2S/3S 电池优先 PPS 直充时检查电压覆盖；无可行 PDO 时安全退回默认 5 V，不硬发越界 Request。</li><li><strong>保护：</strong>VBUS 过压/欠压、输入过流/短路、过温、CC 异常、线缆/连接器载流与 E-Marker 能力均有保护与恢复；PPS 动态调压有斜率与电流闭环；故障后能软/硬复位。</li><li><strong>角色与配件：</strong>若支持 DRP、PR_Swap/DR_Swap、VCONN、音频/调试附件或 Alternate Mode，按规范完成相应发现与进入/退出流程；不支持的请求明确 Reject/Not_Supported。</li><li><strong>兼容性矩阵：</strong>5 V-only、PD 固定多档、PPS、不同功率与线缆（3 A/5 A/E-Marker）、不同 C-to-C 与 C-to-A 线；记录 CC/VBUS 波形、PD 抓包与合同、电流/温升。</li><li><strong>合规与安全：</strong>按 Type-C 与 PD 规范做电气/协议合规预测试；过压、过流、短路、热插拔、反插、CC 短路/异常、线缆拔插与 ESD 场景分别验证；保留失效记录与恢复日志。</li></ol><p> Type-C/PD 的调试顺序应是“先电阻、后报文、再合同、最后保护”：CC 分压不对，后面都无从谈起；CC 对了但 VBUS 不开，查供电路径与角色；VBUS 有电但协商不到高压，抓 Source_Capabilities 与 RDO；合同建立了但带载重启，查线缆压降、输入限流、保护阈值与热。把 CC 电压、PD 抓包、VBUS/电流波形与合同表放在同一份测试记录里，才能区分“充电器不兼容”“线缆不行”“协议实现错”与“保护太激进”。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · USB Implementers Forum，<em>USB Type-C Cable and Connector Specification</em>（以 USB-IF 当前发布版本为准）：</strong>CC1/CC2、Rp/Rd/Ra 端接、Source/Sink/DRP、方向与附件检测、VCONN、VBUS 默认关闭与开启条件、插拔与检测时序；本文 CC 检测与角色规则以此为准。</li><li><strong>A 级 · USB Implementers Forum，<em>USB Power Delivery Specification</em>（3.0/3.1 当前修订版，含 ECN）：</strong>BMC、SOP/SOP&#39;/SOP&#39;&#39;、消息头、控制/数据消息、Fixed/Battery/Variable/PPS PDO、RDO、Request/Accept/PS_RDY/Reject/Wait、Soft_Reset/Hard_Reset、PR_Swap/DR_Swap、Alert 与保护规则；本文 PDO/RDO 位布局与握手以此为准。</li><li><strong>A 级 · USB Implementers Forum，<em>USB Battery Charging Specification, Revision 1.2</em>（2010）：</strong>默认 USB 电流、充电端口（CDP/DCP）与 BC1.2 的边界；用于区分“Type-C 默认供电”与“传统 BC1.2 充电端口”，不用于替代 Type-C/PD 规范。</li><li><strong>B 级 · Linux 内核，<code>drivers/usb/typec/</code>（tcpm、typec 核心、altmode）与 <code>include/linux/usb/pd.h</code>：</strong>TCPM 策略引擎、PDO/RDO 位宏、Source/Sink 策略与角色交换实现；用于对照真实 PD 控制器/协议栈行为，具体版本以所用内核源码为准。</li><li><strong>B 级 · STMicroelectronics，<em>AN5225: USB Type-C Power Delivery using STM32 MCUs and MPUs</em>：</strong>Type-C 端口、CC 检测、PD 协议与 MCU 方案的工程说明；用于交叉核对 CC/PD 的硬件与软件分工，不替代规范。</li><li><strong>B 级 · Espressif，<em>USB Type-C 硬件设计指南</em>（esp-iot-solution 文档）：</strong>Rp/Rd/Ra 阻值、Source/Sink/DRP 硬件接法与 5 V 电流档位的工程表格；用于硬件设计复核，具体以 Type-C 规范与芯片手册为准。</li><li><strong>C 级 · Jan Axelson，<em>USB Complete: The Developer&#39;s Guide</em>（Lakeview Research）：</strong>USB 供电、角色与设备枚举的基础说明；用于背景与术语交叉核对，不替代 Type-C/PD 规范。</li><li><strong>D 级 · 本页 Demo 与算例：</strong>Rp/Rd 分压、0.2/0.66/1.23/2.18 V 检测窗口、Source_Capabilities、PDO/RDO 数值、策略与握手均为构造仿真；不对应任何具体充电器、PD 控制器或线缆。真实阈值、容差、PPS 范围、保护时序与兼容性必须按规范与目标硬件实测。</li></ol><p> 边界：本页聚焦 Type-C 的 CC 角色/电流检测、PD 3.0 的固定与 PPS 受电策略、消息握手与保护；不展开 USB4/Thunderbolt、DisplayPort Alternate Mode 的隧道与重定时、EPR（Extended Power Range）240 W 的扩展报文与线缆要求、VCONN 附件协议、电池充电算法（CC/CV、JEITA）以及具体 PD 控制器的寄存器/固件。OTG 2.0 的 ID/SRP/HNP 见<a href="/embedded/14-protocol-stacks/usb-host-otg.html">《USB Host/OTG 与 Hub》</a>；USB 2.0 枚举与类协议见第 1–5 篇；CC 走线、VBUS 浪涌、ESD 与共模见第 8 篇。 </p><p> 本页核对截至 2026-12；Type-C 与 PD 规范更新较快（Release/Revision 与 ECN 频繁），PD 控制器的策略、协议分析仪与合规测试亦会变化，具体版本、位定义、阈值与兼容性以 USB-IF 最新文档和目标系统实测为准。Demo 仅依赖 Python 3 标准库，已在编写环境实际运行；接入真实充电器/受电设备时，请保留 CC/VBUS 波形、PD 抓包、RDO/合同记录与温度/电流曲线，以便区分电阻检测、协议协商、策略选择与保护动作的问题。 </p>`,44)])])}const l=e(n,[["render",r]]);export{S as __pageData,l as default};
