import{_ as o,o as e,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"USB HID：报告描述符、端点与输入延迟","description":"从 HID 报告描述符的主/全局/局部项、Report ID 与 Input/Output 位布局，讲到中断端点轮询间隔、Boot 协议与主机差异，并用可运行的 Python 解析描述符、编解码报告并计算轮询延迟预算。","frontmatter":{"title":"USB HID：报告描述符、端点与输入延迟","description":"从 HID 报告描述符的主/全局/局部项、Report ID 与 Input/Output 位布局，讲到中断端点轮询间隔、Boot 协议与主机差异，并用可运行的 Python 解析描述符、编解码报告并计算轮询延迟预算。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/usb-hid.md","filePath":"embedded/14-protocol-stacks/usb-hid.md","lastUpdated":1798165895000}'),d={name:"embedded/14-protocol-stacks/usb-hid.md"};function a(s,t,u,i,l,p){return e(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · USB HID</div><h1>USB HID：报告描述符、端点与输入延迟</h1><p class="doc-lead"> 一块自定义 USB 扫码器插上电脑，设备管理器显示 HID 设备，厂商工具也能打开，但应用收到的“长度”总比预期多 1 字节，扫码内容整体错位；另一块键盘则在 BIOS 里完全无响应。问题都不在“USB 能不能通”，而在 HID 报告描述符、Report ID、Boot 协议与中断端点轮询的约定。本页从描述符项与位布局讲到轮询延迟预算，并用一段 Python 解析报告描述符、编解码 19 字节自定义报告，复现“Report Count 写错导致字段错位”的故障。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-USB-04</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：HID 设备固件 / 主机 HID 应用 / 输入设备验收</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> HID（Human Interface Device，人机接口设备）常被简化为“键盘鼠标”，但它的真正模型是“由报告描述符声明的一块结构化数据”，键盘、鼠标、扫码器、旋钮、仪表按键、工业手柄都可以是 HID。描述符告诉主机：某个报告里第几个 bit 是按键、哪几位是 X 轴、取值范围与单位是什么；中断端点只负责按轮询把报告搬过去。也就是说，<strong>同一个 19 字节的输入报告，在不同描述符下会被主机解释成完全不同的字段</strong>；只对固件发送的字节和主机收到的字节，不对描述符，是 HID 调试里最常见的无效排查。 </p><p><a href="/embedded/14-protocol-stacks/usb-2-stack-overview.html">《USB 2.0 协议栈全景》</a>讲了中断端点与 <code>bInterval</code> 的基础，<a href="/embedded/14-protocol-stacks/usb-cdc-acm.html">《CDC ACM 虚拟串口》</a>讲了批量端点与字节流；HID 新增的是“报告描述符定义的字段语义”和“主机轮询节拍”。本页不重复 USB 枚举，而是把 HID 的接口/描述符、报告项、报告编解码、Boot 协议与延迟预算逐层拆开。若你只是做标准键盘鼠标，可以直接参考规范里的 Boot 报告；自定义设备则必须把报告描述符当作协议契约来维护。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> HID 的“协议”有两层：<strong>报告描述符</strong>规定每个报告字段的 bit 布局与语义，<strong>中断端点</strong>按 <code>bInterval</code> 轮询搬运报告。使用 Report ID 时，主机收发的数据首字节是 ID，之后才是描述符定义的负载；Report Size 与 Report Count 的乘积就是负载 bit 数，任何一处改动都会改变整份报告的解析。延迟不是“USB 很快”四个字：最坏要等一个轮询间隔，再叠加传输、主机调度与驱动唤醒；全速 <code>bInterval=10</code> 单是等待就可能超过 10 ms。 </p></div><h2 id="hid-的接口与描述符-先有报告定义-再有数据" tabindex="-1">HID 的接口与描述符：先有报告定义，再有数据 <a class="header-anchor" href="#hid-的接口与描述符-先有报告定义-再有数据" aria-label="Permalink to &quot;HID 的接口与描述符：先有报告定义，再有数据&quot;">​</a></h2><p> HID 设备在接口层声明 <code>bInterfaceClass=0x03</code>。若设备要兼容 BIOS/UEFI 的 Boot 协议，则子类设 0x01、协议设 0x01（键盘）或 0x02（鼠标）；自定义 HID 通常子类 0x00、协议 0x00。接口后面紧跟 HID 描述符（类型 0x21，固定 9 字节）：<code>bcdHID</code> 表示 HID 规范版本（常见 0x0111），<code>bCountryCode</code> 是键盘国家码，<code>bNumDescriptors</code> 通常为 1，随后是报告描述符的类型 0x22 与长度。主机先读 HID 描述符拿到报告描述符长度，再通过控制传输读回报告描述符，然后在中断 IN 端点上等待报告。 </p><p> 报告描述符本身是“项（item）的流”：每个项由前缀字节、可选的数据字节组成。前缀的低 2 位是数据长度（0、1、2、4 字节），bit 2–3 是类型（0 主项、1 全局项、2 局部项），高 4 位是 tag。主项（Main）如 Input、Output、Feature、Collection、End Collection 决定数据流结构；全局项（Global）如 Usage Page、Logical Minimum/Maximum、Report Size、Report Count、Report ID 提供当前上下文的参数；局部项（Local）如 Usage、Usage Minimum/Maximum 只为下一个主项指定用途。解析器按条目顺序累计 bit 偏移，直到关闭顶层 Collection。 </p><pre><code>本页 Demo 的 HID 描述符（FS 配置内，构造样本）：
接口 Interface:        09 04 00 00 01 03 00 00 00     class=0x03, subclass=0, proto=0, 1 endpoint
HID 描述符:              09 21 11 01 00 01 22 2B 00     bcdHID=0x0111, country=0, 1 descriptor, type=0x22, len=0x002B=43
端点 Endpoint:           07 05 81 03 40 00 01           EP1 IN interrupt, 64 B, bInterval=1 (FS: 1 ms)

报告描述符（43 字节，Vendor Page 0xFF00，Report ID 1）：
06 00 FF                 Usage Page (0xFF00)
09 01                    Usage (0x01)
A1 01                    Collection (Application)
85 01                    Report ID (1)
09 02 15 00 26 FF 00     Usage 0x02; Logical Min 0; Logical Max 255
75 08 95 01 81 02        Report Size 8; Report Count 1; Input (Data,Var,Abs)  -&gt; 1 B 长度
09 03 75 08 95 10 81 02  Usage 0x03; Report Size 8; Report Count 16; Input    -&gt; 16 B 负载
09 04 15 00 25 01        Usage 0x04; Logical Min 0; Logical Max 1
75 01 95 08 81 02        Report Size 1; Report Count 8; Input               -&gt; 8 bit 标志
C0                       End Collection

负载 bit 数 = 8 + 128 + 8 = 144 bit = 18 B；使用 Report ID 时首字节是 ID，线上共 19 B。</code></pre><p> 报告项的组合方式决定了语义。上例第一项是 1 字节长度，第二项是 16 字节负载（在描述符里用单个 Usage 0x03 加 <code>Report Count=16</code> 表示连续 16 个字节，主机按 16 个字段理解），第三项是 8 个独立的 1 bit 标志。主机解析后得到三个字段的 bit 偏移 0、8、136；如果固件把顺序写成“负载在前、长度在后”，或者把 16 改成 8，主机仍会按描述符偏移去读，结果就是“长度”取到了负载首字节、“负载”错位。厂商工具之所以“能打开”，是因为它按字节读原始报告；一旦换成标准 HID 解析路径，字段就全错了。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 自定义 HID 的接口与描述符清单（条件：单接口、单报告描述符、FS 中断 IN；键盘/鼠标等 Boot 设备另加 Boot 报告）</caption><thead><tr><th>对象</th><th>类型 / 值</th><th>长度</th><th>关键字段</th><th>主机如何使用</th></tr></thead><tbody><tr><td>接口描述符</td><td>0x04；class 0x03</td><td>9 B</td><td>bInterfaceSubClass、bInterfaceProtocol、bNumEndpoints</td><td>选 HID 类驱动；Boot 设备用 0x01/0x01 或 0x01/0x02</td></tr><tr><td>HID 描述符</td><td>0x21</td><td>9 B</td><td>bcdHID、bCountryCode、bNumDescriptors、wDescriptorLength</td><td>取得报告描述符类型 0x22 与长度，发起控制读</td></tr><tr><td>报告描述符</td><td>0x22（由 HID 描述符引用）</td><td>可变（本页 43 B）</td><td>Collection、Report ID、Report Size、Report Count、Input/Output</td><td>解析字段位偏移、范围与语义；决定报告线上长度</td></tr><tr><td>中断 IN 端点</td><td>0x05，interrupt IN</td><td>7 B</td><td>wMaxPacketSize（FS ≤64 B）、bInterval</td><td>按间隔轮询输入报告；设备有新报告时回数据，否则 NAK</td></tr><tr><td>中断 OUT 端点（可选）</td><td>0x05，interrupt OUT</td><td>7 B</td><td>同上；也可用控制传输 SET_REPORT</td><td>主机下发 Output 报告（LED、振动、参数）；不是所有 HID 都有</td></tr><tr><td>EP0 类请求</td><td>GET/SET_REPORT、GET/SET_IDLE、GET/SET_PROTOCOL</td><td>控制传输</td><td>bmRequestType 0xA1/0x21；wValue 高字节报告类型、低字节报告 ID</td><td>读报告、切换 Boot/Report 协议、设置空闲上报速率</td></tr></tbody></table></div><div class="table-wrap"><table class="data"><caption>表 2 · HID 报告描述符常用主项、全局项与局部项（条件：短项格式；长项 0xFE 在本页 Demo 中跳过）</caption><thead><tr><th>类别</th><th>项</th><th>前缀 / 示例</th><th>数据</th><th>作用</th></tr></thead><tbody><tr><td>主项</td><td>Input</td><td>0x81 + 1 B 标志（如 0x02）</td><td>Data/Const、Array/Var、Abs/Rel 等</td><td>定义输入报告的一段字段；累加 Report Size × Report Count</td></tr><tr><td>主项</td><td>Output / Feature</td><td>0x91 / 0xB1</td><td>同上</td><td>定义输出报告（LED、执行器）或可读写配置字段</td></tr><tr><td>主项</td><td>Collection / End Collection</td><td>0xA1 0x01 / 0xC0</td><td>Application、Physical、Logical 等</td><td>组织用途树；每个 Collection 必须有 End Collection</td></tr><tr><td>全局项</td><td>Usage Page</td><td>0x05（1 B）或 0x06（2 B）</td><td>如 0x01 Generic Desktop、0x07 Keyboard、0x09 Button、0xFF00 Vendor</td><td>设置后续 Usage 的页；影响字段语义</td></tr><tr><td>全局项</td><td>Logical Min / Max</td><td>0x15/0x25（1 B）、0x16/0x26（2 B）</td><td>有符号/无符号范围</td><td>决定字段取值与符号解释；需与固件打包一致</td></tr><tr><td>全局项</td><td>Report Size / Report Count</td><td>0x75 / 0x95</td><td>每字段 bit 数 / 字段个数</td><td>二者乘积为该项占用的 bit 数；与主机解析长度直接相关</td></tr><tr><td>全局项</td><td>Report ID</td><td>0x85</td><td>1–255（0 保留）</td><td>区分多个报告；使用后所有报告都带 ID，线上首字节为 ID</td></tr><tr><td>局部项</td><td>Usage / Usage Min / Max</td><td>0x09 / 0x19 / 0x29</td><td>用途编号</td><td>给下一个主项字段命名/绑定语义；主项后清空</td></tr></tbody></table></div><h2 id="中断端点与轮询-binterval-才是延迟的主项" tabindex="-1">中断端点与轮询：bInterval 才是延迟的主项 <a class="header-anchor" href="#中断端点与轮询-binterval-才是延迟的主项" aria-label="Permalink to &quot;中断端点与轮询：bInterval 才是延迟的主项&quot;">​</a></h2><p> HID 输入报告走中断 IN 端点。设备并不“主动推送”：主机控制器按端点描述符里的 <code>bInterval</code> 安排轮询；轮询到来时，如果设备有新报告就返回数据，没有就回 NAK；主机收到后发 ACK。因此“设备在 t 时刻准备好报告”到“主机收到”的最坏等待是一个轮询间隔——如果报告恰好在一次轮询之后准备好，就要等下一次。全速下帧长 1 ms，<code>bInterval</code> 以毫秒计（1–255）；高速下微帧 125 µs，间隔为 2^(bInterval−1) × 125 µs（bInterval 1–16）。同一句“1 ms 轮询”，全速要 <code>bInterval=1</code>，高速则要 <code>bInterval=4</code>。 </p><p> 高速中断端点还可以用高带宽附加事务：<code>wMaxPacketSize</code> 的 bit 12:11 指定每微帧额外事务数，最多 3 次，单端点每微帧最多 1024 × 3 字节。这通常用于高采样率传感器或大批量报告；普通键盘鼠标不需要。全速中断端点最大包 64 字节，低速中断端点最大 8 字节且间隔 10–255 ms。设计自定义报告时，先看报告总长度是否放得进端点包长与单次中断传输，再选速度与间隔；把 100 字节报告塞进全速 64 字节端点，会在主机侧出现截断或需要额外协议，别等到驱动报错才发现。 </p><p> 主机还可以通过 <code>SET_IDLE</code> 设置空闲上报速率：键盘在无按键变化时不必每轮都发报告，只有状态变化或空闲超时才发；这能省总线带宽，但也意味着“没有变化就没有报告”，应用层不要用“收到报告”当心跳。对需要连续采样的摇杆或传感器，应使用中断端点按固定间隔发报告，并在报告里放序列号或时间戳；对扫码器这类事件型设备，应在设备侧做小队列并设计溢出标志，避免两次轮询之间到来的多条扫码被覆盖。 </p><pre><code>轮询间隔（bInterval）：
全速 FS： 间隔 = bInterval ms，bInterval 1..255（LS 为 10..255 ms）
高速 HS： 间隔 = 2^(bInterval-1) * 125 us，bInterval 1..16
  bInterval=1 -&gt; 125 us；bInterval=3 -&gt; 500 us；bInterval=4 -&gt; 1 ms；bInterval=5 -&gt; 2 ms
最坏等待 ≈ 一个轮询间隔（事件恰在轮询之后到达）
端到端延迟 ≈ 轮询等待 + 报告传输 + 主机调度/驱动唤醒 + 应用处理
传输时间下界：报告字节数 * 8 / 线速率（FS 12 Mbit/s，HS 480 Mbit/s），不含协议开销

本页 19 B 报告：
FS bInterval=1：poll 1.000 ms + xfer 0.013 ms = 1.013 ms（再加主机开销）
FS bInterval=10：poll 10.000 ms + xfer 0.013 ms = 10.013 ms
HS bInterval=3：poll 0.500 ms + xfer 0.0003 ms
结论：要求 5 ms 内触发，FS 设备 bInterval 必须 ≤4，并给主机侧留余量</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · 常见 HID 报告与端点预算（条件：单报告、FS 12 Mbit/s / HS 480 Mbit/s；传输时间为下界，未计主机调度与驱动开销）</caption><thead><tr><th>设备 / 报告</th><th>负载布局</th><th>线上长度</th><th>典型 bInterval / 间隔</th><th>延迟与设计提示</th></tr></thead><tbody><tr><td>Boot 键盘</td><td>1 B 修饰键 + 1 B 保留 + 6 B 键码</td><td>8 B（无 Report ID）</td><td>FS 10 ms（常见）；可改 1–8 ms</td><td>BIOS/UEFI 只认 Boot 协议；支持 NKRO 也需保留 8 B 兼容路径</td></tr><tr><td>Boot 鼠标</td><td>1 B 按键 + 1 B X + 1 B Y（有符号）</td><td>3 B</td><td>FS 1–8 ms</td><td>光标跟手性主要受轮询与主机调度影响；高回报率需高速</td></tr><tr><td>本页自定义扫码器</td><td>Report ID 1 B + 长度 1 B + 16 B 负载 + 8 bit 标志</td><td>19 B</td><td>FS 1 ms（bInterval=1）</td><td>事件需排队；避免旧报告覆盖；应用写 5 ms 预算时留 2–3 ms 给主机</td></tr><tr><td>高速传感器报告</td><td>按描述符字段定义，例 24 B + ID</td><td>25 B</td><td>HS bInterval=1（125 µs）</td><td>可考虑高带宽 2×/3×；注意主机每微帧调度上限与 CPU 唤醒成本</td></tr><tr><td>自定义 HID 输出</td><td>LED/执行器/参数</td><td>1–64 B（FS）</td><td>随主机命令；经中断 OUT 或 SET_REPORT</td><td>非周期；设备要处理“没收到输出报告”的默认状态</td></tr></tbody></table></div><h2 id="主机侧-report-协议、boot-协议与不同系统" tabindex="-1">主机侧：Report 协议、Boot 协议与不同系统 <a class="header-anchor" href="#主机侧-report-协议、boot-协议与不同系统" aria-label="Permalink to &quot;主机侧：Report 协议、Boot 协议与不同系统&quot;">​</a></h2><p> 标准键盘、鼠标通常实现 Boot 协议：接口子类 0x01、协议 0x01/0x02，Boot 键盘输入报告固定 8 字节（byte 0 修饰键，bit0–7 依次是 LeftCtrl、LeftShift、LeftAlt、LeftGUI、RightCtrl、RightShift、RightAlt、RightGUI；byte 1 保留；bytes 2–7 为最多 6 个 HID 键码，0 表示无键）。Boot 鼠标输入报告固定 3 字节（按键位 + X + Y）。Boot 键盘还可通过 Output 报告 1 字节控制 Num Lock、Caps Lock、Scroll Lock 等 LED。BIOS、UEFI 或某些 KVM 只使用 Boot 协议，所以标准键盘即使主报告描述符支持全键无冲，也要能切回 8 字节 Boot 报告。 </p><p> 自定义厂商页设备一般只实现 Report 协议，由主机 HID 类驱动读取报告描述符并按字段解析。Windows 的 HID 类驱动会解析报告描述符并向应用提供 HID 集合；Linux 的 <code>usbhid</code>/<code>hid-generic</code> 会按用途把设备分给输入子系统或 <code>hidraw</code>；macOS 的 IOHIDFamily 类似。不同系统对“厂商页 Usage”“Report ID”“顶层 Collection”的严格程度不完全一致：有的允许只有一个厂商页 Application Collection，有的要求 Usage 在页面内合法；一个在 Linux 上能被 <code>hidraw</code> 打开的描述符，在 Windows 上可能因 HID 解析失败而出现黄色感叹号。因此自定义 HID 至少要在三个平台各枚举一次，不要只测 <code>lsusb</code>。 </p><p> 报告上线时，如果描述符使用了 Report ID，主机收发数据的第一字节就是 Report ID，之后才是描述符累计的负载；如果没用 Report ID，第一字节直接是负载。应用层常常忘记这个“隐形首字节”，于是把长度字段读成 ID、把负载整体右移一位——这正是开头扫码器“总多 1 字节”的来源。Linux <code>hidraw</code> 的 <code>read()</code> 与 Windows 的 HID ReadFile 都按包含 Report ID 的原始报告返回（未使用 ID 时首字节为 0 或不带 ID，取决于接口），写应用前先确认所用系统的原始报告约定；本页 Demo 采用“有 ID 则首字节为 ID”的 HID 规范模型。 </p><h2 id="可运行-demo-报告描述符解析、报告编解码与轮询预算" tabindex="-1">可运行 Demo：报告描述符解析、报告编解码与轮询预算 <a class="header-anchor" href="#可运行-demo-报告描述符解析、报告编解码与轮询预算" aria-label="Permalink to &quot;可运行 Demo：报告描述符解析、报告编解码与轮询预算&quot;">​</a></h2><p> 下面这段 Python 用标准库实现了一个短项 HID 报告描述符解析器：构造一份 43 字节的厂商页描述符（Report ID 1：1 B 长度 + 16 B 负载 + 8 bit 标志），逐项解析并累计 Input 字段的 bit 偏移，得到线上报告 19 字节；再把 <code>KB-2026-00012345</code> 编码成报告并解码回来，验证长度、负载与标志位。随后它故意把 <code>Report Count</code> 从 16 改成 8，展示主机按描述符只期待 11 字节、而固件仍发 19 字节时的错位与解码异常；最后打印 Boot 键盘 8 字节报告示例，以及 19 字节报告在不同 <code>bInterval</code> 下的轮询等待与传输时间。描述符与报告均为构造样本，不对应具体产品；代码仅依赖 Python 3 标准库。 </p><pre><code>#!/usr/bin/env python3
&quot;&quot;&quot;HID report descriptor parser + encoder/decoder + polling latency model.
Stdlib only. Vendor-defined scanner descriptor is a constructed example.
&quot;&quot;&quot;
DEFAULT = {&quot;usage_page&quot;: 0, &quot;logical_min&quot;: 0, &quot;logical_max&quot;: 0,
           &quot;report_size&quot;: 0, &quot;report_count&quot;: 0, &quot;report_id&quot;: 0}
MAIN = {0x8: &quot;Input&quot;, 0x9: &quot;Output&quot;, 0xB: &quot;Feature&quot;, 0xA: &quot;Collection&quot;, 0xC: &quot;EndCollection&quot;}
GLOBAL = {0x0: &quot;UsagePage&quot;, 0x1: &quot;LogicalMin&quot;, 0x2: &quot;LogicalMax&quot;, 0x3: &quot;PhysicalMin&quot;,
          0x4: &quot;PhysicalMax&quot;, 0x5: &quot;UnitExp&quot;, 0x6: &quot;Unit&quot;, 0x7: &quot;ReportSize&quot;,
          0x8: &quot;ReportID&quot;, 0x9: &quot;ReportCount&quot;, 0xA: &quot;Push&quot;, 0xB: &quot;Pop&quot;}
LOCAL = {0x0: &quot;Usage&quot;, 0x1: &quot;UsageMin&quot;, 0x2: &quot;UsageMax&quot;, 0x3: &quot;DesignatorIndex&quot;,
         0x4: &quot;DesignatorMin&quot;, 0x5: &quot;DesignatorMax&quot;, 0x7: &quot;StringIndex&quot;,
         0x8: &quot;StringMin&quot;, 0x9: &quot;StringMax&quot;, 0xA: &quot;Delimiter&quot;}


def build_report_desc(payload_count=16):
    &quot;&quot;&quot;Vendor page 0xFF00, Report ID 1: len(1B) + payload(N B) + flags(8 bits).&quot;&quot;&quot;
    d = bytearray()
    d += bytes([0x06, 0x00, 0xFF])          # Usage Page (Vendor 0xFF00)
    d += bytes([0x09, 0x01])                # Usage (0x01)
    d += bytes([0xA1, 0x01])                # Collection (Application)
    d += bytes([0x85, 0x01])                # Report ID (1)
    d += bytes([0x09, 0x02, 0x15, 0x00, 0x26, 0xFF, 0x00, 0x75, 0x08, 0x95, 0x01, 0x81, 0x02])
    d += bytes([0x09, 0x03, 0x75, 0x08, 0x95, payload_count, 0x81, 0x02])
    d += bytes([0x09, 0x04, 0x15, 0x00, 0x25, 0x01, 0x75, 0x01, 0x95, 0x08, 0x81, 0x02])
    d += bytes([0xC0])
    return bytes(d)


def parse_report_desc(desc):
    g = dict(DEFAULT)
    local = {&quot;usages&quot;: [], &quot;umin&quot;: None, &quot;umax&quot;: None}
    fields, reports, issues, items = [], {}, [], []
    bitpos = {}
    uses_ids = False
    closed = 0
    i = 0
    while i &lt; len(desc):
        prefix = desc[i]
        i += 1
        if prefix == 0xFE:                       # long item: skip safely
            n = desc[i] if i &lt; len(desc) else 0
            i += 2 + n
            continue
        size = (0, 1, 2, 4)[prefix &amp; 3]
        typ = (prefix &gt;&gt; 2) &amp; 3
        tag = prefix &gt;&gt; 4
        raw = desc[i:i + size]
        i += size
        value = int.from_bytes(raw, &quot;little&quot;, signed=False)
        if typ == 0 and tag in MAIN:
            name = MAIN[tag]
            if tag in (0x8, 0x9, 0xB):
                direction = {0x8: &quot;input&quot;, 0x9: &quot;output&quot;, 0xB: &quot;feature&quot;}[tag]
                rid = g[&quot;report_id&quot;]
                bits = g[&quot;report_size&quot;] * g[&quot;report_count&quot;]
                key = (direction, rid)
                off = bitpos.get(key, 0)
                bitpos[key] = off + bits
                usage = local[&quot;usages&quot;][0] if local[&quot;usages&quot;] else (
                    &quot;%04X:%02X&quot; % (g[&quot;usage_page&quot;], local[&quot;umin&quot;])
                    if local[&quot;umin&quot;] is not None else &quot;?&quot;)
                fields.append({&quot;direction&quot;: direction, &quot;report_id&quot;: rid,
                               &quot;usage&quot;: usage, &quot;bit_offset&quot;: off, &quot;bits&quot;: bits,
                               &quot;report_size&quot;: g[&quot;report_size&quot;], &quot;report_count&quot;: g[&quot;report_count&quot;],
                               &quot;flags&quot;: value})
                items.append(&quot;%s id=%d usage=%s size=%d count=%d flags=0x%02X&quot; % (
                    name, rid, usage, g[&quot;report_size&quot;], g[&quot;report_count&quot;], value))
            elif tag == 0xA:
                items.append(&quot;Collection(%d)&quot; % value)
            else:
                items.append(&quot;EndCollection&quot;)
                closed += 1
            local = {&quot;usages&quot;: [], &quot;umin&quot;: None, &quot;umax&quot;: None}
        elif typ == 1 and tag in GLOBAL:
            name = GLOBAL[tag]
            if tag in (0x1, 0x2, 0x3, 0x4):      # signed fields
                val = int.from_bytes(raw, &quot;little&quot;, signed=True)
            else:
                val = value
            if tag == 0x0:
                g[&quot;usage_page&quot;] = value
            elif tag == 0x1:
                g[&quot;logical_min&quot;] = val
            elif tag == 0x2:
                g[&quot;logical_max&quot;] = val
            elif tag == 0x7:
                g[&quot;report_size&quot;] = value
            elif tag == 0x8:
                g[&quot;report_id&quot;] = value
                uses_ids = True
            elif tag == 0x9:
                g[&quot;report_count&quot;] = value
            items.append(&quot;%s(%s)&quot; % (name, hex(val) if tag == 8 else val))
        elif typ == 2 and tag in LOCAL:
            name = LOCAL[tag]
            if tag == 0x0:
                local[&quot;usages&quot;].append(&quot;%04X:%02X&quot; % (g[&quot;usage_page&quot;], value))
            elif tag == 0x1:
                local[&quot;umin&quot;] = value
            elif tag == 0x2:
                local[&quot;umax&quot;] = value
            items.append(&quot;%s(%s)&quot; % (name, hex(value)))
        else:
            issues.append(&quot;unknown item type=%d tag=0x%X&quot; % (typ, tag))
    if closed == 0:
        issues.append(&quot;no End Collection&quot;)
    if uses_ids and any(f[&quot;report_id&quot;] == 0 for f in fields):
        issues.append(&quot;Report ID used but some fields have id=0&quot;)
    for key, bits in bitpos.items():
        extra = 8 if uses_ids else 0
        reports[&quot;%s:%d&quot; % key] = {&quot;payload_bits&quot;: bits, &quot;bytes&quot;: (bits + extra + 7) // 8,
                                  &quot;report_id_byte&quot;: bool(uses_ids)}
    return {&quot;items&quot;: items, &quot;fields&quot;: fields, &quot;reports&quot;: reports, &quot;issues&quot;: issues,
            &quot;uses_report_id&quot;: uses_ids}


def encode_report(payload, flags):
    if len(payload) != 16:
        raise ValueError(&quot;payload must be 16 bytes&quot;)
    return bytes([0x01, len(payload)]) + payload + bytes([flags &amp; 0xFF])


def decode_report(parsed, raw):
    if not raw or raw[0] != 0x01:
        raise ValueError(&quot;unexpected report id&quot;)
    expected = parsed[&quot;reports&quot;][&quot;input:1&quot;][&quot;bytes&quot;]
    if len(raw) != expected:
        raise ValueError(&quot;descriptor expects %d B, got %d B&quot; % (expected, len(raw)))
    bitint = int.from_bytes(raw[1:], &quot;little&quot;)
    out = {}
    for f in parsed[&quot;fields&quot;]:
        if f[&quot;direction&quot;] != &quot;input&quot; or f[&quot;report_id&quot;] != 1:
            continue
        val = (bitint &gt;&gt; f[&quot;bit_offset&quot;]) &amp; ((1 &lt;&lt; f[&quot;bits&quot;]) - 1)
        out[f[&quot;usage&quot;]] = val
    return out


def main():
    good = build_report_desc(16)
    parsed = parse_report_desc(good)
    print(&quot;=== HID report descriptor (vendor page, Report ID 1) ===&quot;)
    print(&quot;descriptor bytes=%d, items=%d&quot; % (len(good), len(parsed[&quot;items&quot;])))
    for s in parsed[&quot;items&quot;]:
        print(&quot;  -&quot;, s)
    print(&quot;input report layout:&quot;)
    for f in parsed[&quot;fields&quot;]:
        if f[&quot;direction&quot;] == &quot;input&quot;:
            print(&quot;  usage=%-10s bit_offset=%-3d bits=%-3d (size %d x count %d)&quot; % (
                f[&quot;usage&quot;], f[&quot;bit_offset&quot;], f[&quot;bits&quot;], f[&quot;report_size&quot;], f[&quot;report_count&quot;]))
    print(&quot;report byte lengths:&quot;, parsed[&quot;reports&quot;], &quot;issues:&quot;, parsed[&quot;issues&quot;])

    payload = b&quot;KB-2026-00012345&quot;
    raw = encode_report(payload, 0x03)
    print(&quot;\\n=== encode / decode an input report ===&quot;)
    print(&quot;wire report (%d B): %s&quot; % (len(raw), raw.hex(&quot; &quot;)))
    dec = decode_report(parsed, raw)
    print(&quot;decoded: len=%d payload=%r flags=0x%02X (trigger=%d ready=%d error=%d)&quot; % (
        dec[&quot;FF00:02&quot;], dec[&quot;FF00:03&quot;].to_bytes(16, &quot;little&quot;).decode(),
        dec[&quot;FF00:04&quot;], dec[&quot;FF00:04&quot;] &amp; 1, (dec[&quot;FF00:04&quot;] &gt;&gt; 1) &amp; 1,
        (dec[&quot;FF00:04&quot;] &gt;&gt; 2) &amp; 1))

    print(&quot;\\n=== failure case: descriptor says payload 8 B, firmware sends 16 B ===&quot;)
    bad = parse_report_desc(build_report_desc(8))
    print(&quot;bad descriptor reports:&quot;, bad[&quot;reports&quot;])
    print(&quot;firmware sends %d B; host expects %d B -&gt; %d B left over / fields shift&quot; % (
        len(raw), bad[&quot;reports&quot;][&quot;input:1&quot;][&quot;bytes&quot;], len(raw) - bad[&quot;reports&quot;][&quot;input:1&quot;][&quot;bytes&quot;]))
    try:
        decode_report(bad, raw)
    except ValueError as e:
        print(&quot;host decode error:&quot;, e)

    print(&quot;\\n=== boot keyboard report (8 B, no report ID) ===&quot;)
    boot = bytes([0x02, 0x00, 0x04, 0, 0, 0, 0, 0])
    print(&quot;raw:&quot;, boot.hex(&quot; &quot;), &quot;-&gt; modifier=0x02 (LeftShift), keys=[0x04] (usage 0x07:0x04 = a)&quot;)

    print(&quot;\\n=== polling latency: worst-case wait until next poll + 19 B transfer ===&quot;)
    for label, interval_ms, rate_bps in [(&quot;FS bInterval=1&quot;, 1.0, 12e6), (&quot;FS bInterval=4&quot;, 4.0, 12e6),
                                          (&quot;FS bInterval=8&quot;, 8.0, 12e6), (&quot;FS bInterval=10&quot;, 10.0, 12e6),
                                          (&quot;HS bInterval=1&quot;, 0.125, 480e6), (&quot;HS bInterval=3&quot;, 0.5, 480e6),
                                          (&quot;HS bInterval=4&quot;, 1.0, 480e6), (&quot;HS bInterval=5&quot;, 2.0, 480e6)]:
        xfer_ms = len(raw) * 8 / rate_bps * 1000.0
        print(&quot;  %-15s poll=%7.3f ms  transfer=%7.4f ms  poll+transfer=%7.3f ms&quot; % (
            label, interval_ms, xfer_ms, interval_ms + xfer_ms))
    print(&quot;  note: host/driver scheduling and application wake-up add overhead; budget 1-3 ms more for FS&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 保存为 <code>hid_report_demo.py</code> 后执行 <code>python hid_report_demo.py</code>。本机实跑输出如下（Python 3.12）。要点：43 字节描述符解析出 21 个项，Input 字段 bit 偏移为 0/8/136，报告长度为 19 字节（含 ID）；编码出的 19 字节报告以 <code>01</code> 开头、第二字节 <code>10</code>（长度 16）、末字节 <code>03</code>（trigger 与 ready），解码得到原负载。故障分支里错误描述符只期待 11 字节，对 19 字节报告直接报错；Boot 键盘示例说明 <code>0x02 00 04 ...</code> 表示 LeftShift + a；延迟表显示全速 <code>bInterval=10</code> 的最坏轮询等待已经是 10 ms。 </p><pre><code>=== HID report descriptor (vendor page, Report ID 1) ===
descriptor bytes=43, items=21
  - UsagePage(65280)
  - Usage(0x1)
  - Collection(1)
  - ReportID(0x1)
  - Usage(0x2)
  - LogicalMin(0)
  - LogicalMax(255)
  - ReportSize(8)
  - ReportCount(1)
  - Input id=1 usage=FF00:02 size=8 count=1 flags=0x02
  - Usage(0x3)
  - ReportSize(8)
  - ReportCount(16)
  - Input id=1 usage=FF00:03 size=8 count=16 flags=0x02
  - Usage(0x4)
  - LogicalMin(0)
  - LogicalMax(1)
  - ReportSize(1)
  - ReportCount(8)
  - Input id=1 usage=FF00:04 size=1 count=8 flags=0x02
  - EndCollection
input report layout:
  usage=FF00:02    bit_offset=0   bits=8   (size 8 x count 1)
  usage=FF00:03    bit_offset=8   bits=128 (size 8 x count 16)
  usage=FF00:04    bit_offset=136 bits=8   (size 1 x count 8)
report byte lengths: {&#39;input:1&#39;: {&#39;payload_bits&#39;: 144, &#39;bytes&#39;: 19, &#39;report_id_byte&#39;: True}} issues: []

=== encode / decode an input report ===
wire report (19 B): 01 10 4b 42 2d 32 30 32 36 2d 30 30 30 31 32 33 34 35 03
decoded: len=16 payload=&#39;KB-2026-00012345&#39; flags=0x03 (trigger=1 ready=1 error=0)

=== failure case: descriptor says payload 8 B, firmware sends 16 B ===
bad descriptor reports: {&#39;input:1&#39;: {&#39;payload_bits&#39;: 80, &#39;bytes&#39;: 11, &#39;report_id_byte&#39;: True}}
firmware sends 19 B; host expects 11 B -&gt; 8 B left over / fields shift
host decode error: descriptor expects 11 B, got 19 B

=== boot keyboard report (8 B, no report ID) ===
raw: 02 00 04 00 00 00 00 00 -&gt; modifier=0x02 (LeftShift), keys=[0x04] (usage 0x07:0x04 = a)

=== polling latency: worst-case wait until next poll + 19 B transfer ===
  FS bInterval=1  poll=  1.000 ms  transfer= 0.0127 ms  poll+transfer=  1.013 ms
  FS bInterval=4  poll=  4.000 ms  transfer= 0.0127 ms  poll+transfer=  4.013 ms
  FS bInterval=8  poll=  8.000 ms  transfer= 0.0127 ms  poll+transfer=  8.013 ms
  FS bInterval=10 poll= 10.000 ms  transfer= 0.0127 ms  poll+transfer= 10.013 ms
  HS bInterval=1  poll=  0.125 ms  transfer= 0.0003 ms  poll+transfer=  0.125 ms
  HS bInterval=3  poll=  0.500 ms  transfer= 0.0003 ms  poll+transfer=  0.500 ms
  HS bInterval=4  poll=  1.000 ms  transfer= 0.0003 ms  poll+transfer=  1.000 ms
  HS bInterval=5  poll=  2.000 ms  transfer= 0.0003 ms  poll+transfer=  2.000 ms
  note: host/driver scheduling and application wake-up add overhead; budget 1-3 ms more for FS</code></pre><p> 这段代码可以当作报告描述符的回归工具：改 <code>payload_count</code>、加减 Usage/Collection、改变字段顺序，观察解析出的 bit 偏移与报告字节数是否仍与固件打包一致；把编码器的长度或标志位顺序改掉，解码应立即暴露差异。真实项目里，建议把报告布局定义成一份单一数据源（例如结构体表或代码生成器），由它同时生成描述符字节与打包/解包代码，再用类似本页的解析器做单元测试。这样“描述符改了、固件忘了改”或“固件改了、描述符没改”会在 CI 中被抓住，而不是在客户机器上表现为字段错位。 </p><h2 id="失效反例-report-count-写错-设备能枚举但按键全错" tabindex="-1">失效反例：Report Count 写错，设备能枚举但按键全错 <a class="header-anchor" href="#失效反例-report-count-写错-设备能枚举但按键全错" aria-label="Permalink to &quot;失效反例：Report Count 写错，设备能枚举但按键全错&quot;">​</a></h2><p><strong>现象：</strong>某工业扫码器用自定义 HID 上报“按键状态 + 条码内容”：固件每次发 1 字节状态、16 字节条码、1 字节标志；描述符里 <code>Report Count</code> 却写成了 8。设备在 Linux 上能被 <code>hidraw</code> 打开，也能看到 19 字节数据；但厂商上位机按 11 字节报告解析，状态字节之后紧跟的 8 字节被当作“条码”，之后才是标志与剩余 8 字节，条码永远是乱码。Windows 上更直接：HID 类驱动按描述符期望 11 字节，收到 19 字节后截断或报错，应用偶尔能读到开头几个字节，偶尔完全读不到。工程师一开始怀疑“字符串编码”和“USB 缓存”，直到把描述符逐项打印出来才定位。 </p><p><strong>根因：</strong>描述符声明了 <code>Report Size 8 × Report Count 8 = 64 bit</code>，主机按 1 B ID + 1 B 长度 + 8 B 负载 + 1 B 标志 = 11 字节分配报告缓冲；固件仍按 16 B 负载打包并发送 19 字节。多出来的 8 字节在 USB 层没有“协议报错”，因为中断端点只按字节搬运；是 HID 解析层按描述符截断/错位，表现为“能通但字段错”。如果主机驱动比较严格，还可能直接拒绝打开设备或把报告标记为无效。另一个常见变体是忘了 Report ID：固件按 18 字节发，描述符有 ID，主机按 19 字节读，于是每次少一个字节，所有字段偏移都错。 </p><p><strong>验证：</strong>①用本页解析器打印每个 Input 字段的 bit 偏移、Report Size/Count 与总长度，和固件打包代码逐字段对照；②在 Linux 用 <code>lsusb -v</code> 或 <code>hidraw</code> 读原始报告，确认线上长度是 19 还是 11，首字节是不是 Report ID；③在 Windows 用 HID 工具或设备树查看报告描述符长度、集合与端点；④把 16 改为 8 后再编译，如果“条码”变成前 8 个正确字符、后 8 个丢失，基本可确认是 Count 与固件负载不匹配。 </p><p><strong>对策：</strong>让描述符与固件打包共用同一份布局定义，并用解析器做“期望长度 == 实际发送长度”的断言；Report Count 表示字段个数、Report Size 表示每字段 bit 数，若负载是 16 字节空气阵列就写 Count 16、Size 8，若 16 字节应视为一个数组则更规范地用 Usage Min/Max 与 Array 语义；Report ID 一旦启用，所有报告都要带 ID，主机侧读取也要把首字节计入；不要在不同报告间混用“有的带 ID、有的不带”。对扫码器这类变长内容，固定 16 B 负载 + 长度字段是可以的，但要明确“超过 16 B 分片”或“截断并置错误位”的边界，别让主机猜。 </p><div class="callout warn"><div class="callout-title">不要把 HID 当成“免协议”的 USB 管道</div><p> 描述符是主机解析报告的唯一依据，不是文档附件；<code>Report Size</code>、<code>Report Count</code>、<code>Report ID</code> 和字段顺序任何一处不一致，主机就会按错误布局读数据。另一个常见坑是 <code>bInterval</code>：全速 10 ms 轮询的设备在实验室“感觉很快”，但最坏延迟已经超过 10 ms，无法满足 5 ms 级触发要求。先写清报告布局与延迟预算，再选端点与速度。 </p></div><h2 id="设计与验收清单" tabindex="-1">设计与验收清单 <a class="header-anchor" href="#设计与验收清单" aria-label="Permalink to &quot;设计与验收清单&quot;">​</a></h2><ol class="steps"><li><strong>接口声明：</strong>自定义 HID 用 class 0x03 / subclass 0x00 / protocol 0x00；标准键盘鼠标用 Boot 子类与协议；HID 描述符的 <code>bcdHID</code>、<code>bNumDescriptors</code>、<code>wDescriptorLength</code> 与报告描述符实际长度一致。</li><li><strong>报告布局单一来源：</strong>描述符、固件打包/解包、主机应用共用同一份字段表；每个字段的 Usage、Logical Min/Max、Report Size/Count、顺序与符号都有测试向量。</li><li><strong>Report ID：</strong>要么全程不用，要么所有报告都带；主机报告缓冲首字节是 ID；控制传输的 <code>wValue</code> 高字节报告类型、低字节报告 ID 要与描述符一致。</li><li><strong>端点包长：</strong>报告总长不超过中断端点 <code>wMaxPacketSize</code>；FS 中断最大 64 B，HS 最大 1024 B（可高带宽扩展）；确认报告长度、包长与主机缓冲匹配。</li><li><strong>轮询间隔：</strong>按应用延迟预算反推 <code>bInterval</code>；FS 以 ms 计、HS 以 2^(bInterval−1)×125 µs 计；确认目标系统的调度与驱动开销，给主机留余量。</li><li><strong>报告队列：</strong>事件型设备（扫码器、按键）要有小 FIFO 与溢出标志；状态型设备（摇杆、传感器）明确“最新值覆盖”还是“逐包排队”；避免旧报告被静默覆盖。</li><li><strong>控制请求：</strong>实现 GET_REPORT、SET_IDLE、GET/SET_PROTOCOL（如支持 Boot），正确处理不支持的可选请求并返回 STALL；SET_REPORT 与中断 OUT 的语义不要冲突。</li><li><strong>Boot 兼容：</strong>标准键盘/鼠标保留 8 B/3 B Boot 报告与 Boot 子类/协议，验证 BIOS/UEFI 或 KVM 下可用；自定义 HID 不要误称 Boot 设备。</li><li><strong>跨平台：</strong>Linux（<code>evtest</code>/<code>hidraw</code>）、Windows（HID 工具/设备管理器）、macOS 至少各枚举并读写一次；确认 Report ID 首字节、报告长度与各系统 HID 解析一致。</li><li><strong>验收指标：</strong>记录触发到主机收到的 P50/P95/最大值；检查丢包/覆盖、错误标志、LED/Output 状态与断开重连；把报告描述符 dump 与测试向量纳入版本管理。</li></ol><p> 如果设备同时是复合设备（例如 HID 键盘 + CDC 串口），接口类代码、IAD 与端点分配要一起检查：HID 接口 class 0x03 与 CDC 的 0x02/0x0A 不能混，HID 报告描述符长度不能与其它类描述符长度混淆。串口侧见<a href="/embedded/14-protocol-stacks/usb-cdc-acm.html">《CDC ACM 虚拟串口》</a>，枚举与描述符树见<a href="/embedded/14-protocol-stacks/usb-2-stack-overview.html">《USB 2.0 协议栈全景》</a>，主机类驱动与内核接口可对照<a href="/embedded/03-linux/kernel-drivers.html">《Linux 内核驱动》</a>。截至 2026-12，HID 1.11 与 HID Usage Tables 仍是基础文档；Windows/Linux/macOS 的 HID 驱动行为会随版本变化，具体以目标系统实测为准。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · USB Implementers Forum，<em>Device Class Definition for Human Interface Devices (HID), Version 1.11</em>（2001）：</strong>HID 描述符、报告描述符项格式（Main/Global/Local）、Input/Output/Feature、Report ID、Boot 协议与类请求；本文描述符与字段规则以此为准。</li><li><strong>A 级 · USB Implementers Forum，<em>HID Usage Tables</em>（1.12 及后续版本，以 USB-IF 当前发布为准）：</strong>Usage Page（Generic Desktop 0x01、Keyboard 0x07、Button 0x09、Vendor 0xFF00 等）与键码定义；Boot 键盘 0x04 = a 等键码来自该表。</li><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Specification, Revision 2.0</em>（2000）：</strong>中断端点、<code>bInterval</code>、全速帧/高速微帧、端点包长上限与高带宽事务；用于轮询与带宽计算的规范基础。</li><li><strong>B 级 · Microsoft Learn，Windows HID 驱动与报告描述符文档（hidclass/hidparse 相关）：</strong>Windows HID 集合、报告描述符解析、原始报告读写与 HID 类请求；具体 API 与行为以 Microsoft 当前文档为准。</li><li><strong>B 级 · Linux 内核，<code>drivers/hid/</code>（usbhid、hid-core、hid-generic）与 <code>Documentation/hid/</code>：</strong>Linux HID 绑定、Report ID 处理、<code>hidraw</code> 原始报告接口；内核版本差异以所用源码为准。</li><li><strong>C 级 · Jan Axelson，<em>USB Complete: The Developer&#39;s Guide</em>（Lakeview Research）：</strong>HID 报告描述符编写与主机应用开发的工程化说明；用于交叉核对描述符设计，不替代 HID 1.11 规范。</li><li><strong>D 级 · 本页 Demo 与延迟模型：</strong>43 字节厂商页描述符、19 字节报告、错误 Count 变体、解析输出与轮询时间均为构造/计算；传输时间是线速下界，未计 USB 协议开销、主机调度、驱动唤醒与应用处理，不能当作产品端到端延迟实测。</li></ol><p> 边界：本页聚焦 HID 报告描述符、输入报告、中断端点轮询、Boot 兼容与基础类请求；不展开 HID over I2C、HID over Bluetooth、复杂多集合设备、Force Feedback、触控笔/数字化仪的高精度坐标与 HID 注册表描述符。键盘鼠标的协议细节以 HID 1.11 与 HID Usage Tables 为准；CDC 串口、存储与 Host/OTG 的边界分别见本模块第 2、3、6 篇。 </p><p> 本页核对截至 2026-12；HID 1.11 与 Usage Tables 的版本演化较慢，但 Windows/Linux/macOS 的 HID 驱动与工具会更新，Report ID 首字节、报告长度与 Boot 切换行为请以目标系统实测为准。Demo 仅依赖 Python 3 标准库，已在编写环境实际运行；接入真实设备时，请保留描述符 dump、原始报告字节与主机侧日志，以便在“设备发了什么”与“主机如何解释”之间建立证据链。 </p>`,40)])])}const x=o(d,[["render",a]]);export{q as __pageData,x as default};
