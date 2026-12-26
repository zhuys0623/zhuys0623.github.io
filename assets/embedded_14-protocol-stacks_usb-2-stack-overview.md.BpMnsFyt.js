import{_ as e,o,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const f=JSON.parse('{"title":"USB 2.0 协议栈全景：枚举、描述符、端点与控制传输","description":"从复位、默认地址、描述符读取到 SET_CONFIGURATION，拆解 USB 2.0 枚举的主机控制流程、描述符树、EP0 控制传输与端点带宽，并用可运行的 Python 状态机复现正常枚举与 wTotalLength 写错导致的枚举失败。","frontmatter":{"title":"USB 2.0 协议栈全景：枚举、描述符、端点与控制传输","description":"从复位、默认地址、描述符读取到 SET_CONFIGURATION，拆解 USB 2.0 枚举的主机控制流程、描述符树、EP0 控制传输与端点带宽，并用可运行的 Python 状态机复现正常枚举与 wTotalLength 写错导致的枚举失败。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/usb-2-stack-overview.md","filePath":"embedded/14-protocol-stacks/usb-2-stack-overview.md","lastUpdated":1798165895000}'),r={name:"embedded/14-protocol-stacks/usb-2-stack-overview.md"};function a(s,t,c,i,l,u){return o(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · USB 2.0</div><h1>USB 2.0 协议栈全景：枚举、描述符、端点与控制传输</h1><p class="doc-lead"> 设备管理器中一句“Device Descriptor Request Failed”，往往被归咎于线缆或接口，但插上 USB 后发生的是一轮由主机发起、设备应答的控制传输：复位、读设备描述符、分配地址、读配置描述符、选配置。哪一步的包长、字段关系或端点头部写错，主机都会在枚举阶段退出，类驱动根本没有机会加载。本页把枚举拆成五步状态机，逐层核对描述符、EP0 控制传输与端点能力，并用一段 Python 复现正常枚举和“wTotalLength 少写 2 字节”的典型故障。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-USB-01</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：USB 2.0 设备固件 / 主机驱动 / 板级调试</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> “插上没反应”和“时好时坏”是 USB 调试里最容易被误判的两类现象。线缆、连接器与供电当然要查，但协议层的第一道门槛是枚举：主机在地址 0 上读取描述符，确认设备能力，给设备分配唯一地址，再读取完整配置树，最后通过 <code>SET_CONFIGURATION</code> 选定一个配置。只有这一串事务全部成功，主机才能把接口交给类驱动，端点也才开始按类型工作。把枚举当成“自动发生的事情”，就会在错误的地方找根因。 </p><p> 如果你只想看 USB 的电气边界与 PHY 设计，可先读<a href="/embedded/04-engineering/communication-protocols.html">《通信协议工程》</a>和<a href="/hardware/09-interfaces/usb.html">硬件模块的 USB 接口页</a>；本页不再重复线缆、阻抗与 ESD，而是下钻到包、描述符、控制传输与端点。文中最后还有一个 <a href="/embedded/14-protocol-stacks/usb-phy-emc.html">USB 物理层与 EMC/ESD</a> 的入口，那里才处理眼图、共模与浪涌。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> USB 枚举是主机主导、设备被动应答的同步问答，不是设备“主动上报能力”。设备固件真正能决定的是三件事：<strong>EP0 能否按主机要求返回正确长度的描述符</strong>、<strong>描述符树内部是否长度自洽</strong>、<strong>端点能力是否与配置声明一致</strong>。其余诸如总线复位、地址分配、读描述符的顺序与重试，均由主机控制器和 USB 核心驱动决定。绝大多数“枚举失败”，都能在这三件事里找到可复现的包级证据。 </p></div><h2 id="插入不等于枚举-主机主导的五步问答" tabindex="-1">插入不等于枚举：主机主导的五步问答 <a class="header-anchor" href="#插入不等于枚举-主机主导的五步问答" aria-label="Permalink to &quot;插入不等于枚举：主机主导的五步问答&quot;">​</a></h2><p> 在总线层面，设备接入后先通过上拉让主机感知连接，主机等待去抖后发起总线复位；设备回到默认状态，使用地址 0、只有 EP0 可用。主机随后通过 EP0 读取设备描述符的前 8 个字节，目的不是了解全部信息，而是先拿到 <code>bMaxPacketSize0</code>，以便后续控制读按正确包长切分。拿到 EP0 包长后，主机再读 18 字节的完整设备描述符。紧接着是 <code>SET_ADDRESS</code>：主机给设备分配一个 1–127 的地址，设备在状态阶段完成后才切换到新地址。地址生效后，主机读 9 字节配置描述符头，从 <code>wTotalLength</code> 得知整棵配置树多长，再一次性读回；必要时继续读字符串、设备限定符（Device Qualifier）或其它速度配置，最后发 <code>SET_CONFIGURATION</code>，接口进入工作态。 </p><p> 这套顺序有三个工程含义。第一，<strong>前 8 字节的设备描述符读是“试探”</strong>，设备即使还没准备好全部字符串，也必须能在这步返回 8 字节。第二，<strong><code>wTotalLength</code> 是主机决定读多少字节的唯一依据</strong>，写多或写少都会导致主机读错：写少会截断配置树，写多会造成短包或等待超时。第三，<strong>类驱动是枚举之后才绑定的</strong>，所以内核打印“unknown device”或“no driver”时，先看枚举是否走完，不要先怀疑 class driver 的 probe。 </p><div class="table-wrap"><table class="data"><caption>表 1 · USB 2.0 枚举阶段、主机动作与失败信号（条件：全速/高速设备，标准主机栈；字符串、限定符为可选步骤）</caption><thead><tr><th>阶段</th><th>主机动作 / 请求</th><th>设备应回答</th><th>失败时的典型现象</th><th>优先核对</th></tr></thead><tbody><tr><td>1 连接与复位</td><td>检测上拉，等待去抖，发总线复位，默认地址 0</td><td>回到默认状态，EP0 可响应</td><td>完全无设备出现；反复“未知设备”</td><td>VBUS、D+/D− 上拉与走线、复位时序、供电</td></tr><tr><td>2 读设备描述符</td><td>GET_DESCRIPTOR Device，先 8 B，再 18 B</td><td>18 B 中前 8 B 合法，<code>bMaxPacketSize0</code> 与 EP0 实际一致</td><td>Device Descriptor Request Failed；超时或 STALL</td><td>EP0 实际包长、描述符地址/长度、控制端点实现</td></tr><tr><td>3 分配地址</td><td>SET_ADDRESS（wValue 为 1–127）</td><td>状态阶段完成后改用新地址</td><td>分配地址后掉线或后续请求全部超时</td><td>地址生效时机、EP0 状态阶段实现、是否提前切地址</td></tr><tr><td>4 读配置与字符串</td><td>GET_DESCRIPTOR Config，先 9 B 后 <code>wTotalLength</code>；可选字符串/限定符</td><td>配置树长度与内容一致；字符串索引可达</td><td>Configuration Descriptor Request Failed；接口缺失；乱码</td><td><code>wTotalLength</code>、<code>bNumInterfaces</code>、字符串编码与语言 ID、<code>iSerialNumber</code></td></tr><tr><td>5 选配置</td><td>SET_CONFIGURATION（wValue 为 bConfigurationValue）</td><td>接口 0 的 alt 0 生效，非零端点就绪</td><td>设配置 STALL；设备被识别但类驱动不绑定</td><td>配置值是否匹配、端点地址/类型是否合法、接口类代码</td></tr><tr><td>可选：切接口</td><td>SET_INTERFACE（wValue 为 alt setting）</td><td>切换备用接口并复位相关数据 toggle</td><td>切换后无数据、端点不工作</td><td>备用接口端点数量、驱动是否真的发出请求</td></tr></tbody></table></div><p> 表 1 的顺序就是排查顺序。总线分析仪上如果只看到复位而没有任何 <code>GET_DESCRIPTOR</code>，问题在连接、供电或主机端口，不在描述符；如果首个 8 字节请求就 STALL，先检查 EP0 实现；如果前 18 字节正常、读到地址分配之后才失败，重点转到地址生效与控制状态阶段。把“第几步失败”确定下来，后面的搜索空间会小一个量级。 </p><h2 id="描述符树-长度自洽比字段好看更重要" tabindex="-1">描述符树：长度自洽比字段好看更重要 <a class="header-anchor" href="#描述符树-长度自洽比字段好看更重要" aria-label="Permalink to &quot;描述符树：长度自洽比字段好看更重要&quot;">​</a></h2><p> 一个设备的配置不是一整块二进制，而是一串互相嵌套的描述符：配置描述符领头，下面挂接口描述符、端点描述符，复合设备还可能在接口前放接口关联描述符（IAD，Interface Association Descriptor），类特定描述符则按类规范插入。主机解析时按 <code>bLength</code> 逐条步进，直到走完 <code>wTotalLength</code> 声明的字节数。因此，<strong>每个描述符的 <code>bLength</code> 必须等于该类型的标准长度（字符串等变长类型除外），且所有条目长度之和必须等于配置头里声明的 <code>wTotalLength</code></strong>。这是比任何字段取值都更基础的一致性约束。 </p><p> 设备描述符固定 18 字节，告诉主机 USB 版本、设备类、EP0 最大包、VID/PID、字符串索引与配置个数；配置描述符固定 9 字节，给出总长度、接口数、配置值、供电属性与最大电流；接口描述符固定 9 字节，给出接口号、备用设置、端点数与类代码；端点描述符固定 7 字节，给出地址、传输类型、最大包与轮询间隔。IAD 固定 8 字节，用“首个接口号 + 接口数量”把多个接口绑定为一个功能，常见于 CDC 串口、音频与复合设备。下面的字节序列就是本页 Demo 使用的全速复合设备配置树，共 56 字节（0x38）。 </p><pre><code>配置描述符树（全速、2 个接口、3 个端点；偏移按十六进制）
00: 09 02 38 00 02 01 00 FA 32   Config: len=9 total=0x38=56 ifs=2 cfgVal=1 attr=0x80(bit7=1) maxPower=250*2mA
09: 08 0B 00 02 FF 00 00 00      IAD: firstIf=0 ifCount=2 class=0xFF sub=0 proto=0
11: 09 04 00 00 02 FF 00 00 00   Interface 0: alt=0 nEP=2 class=0xFF
1A: 07 05 81 02 40 00 00         EP 1 IN: bulk(0x02), wMaxPacketSize=64, bInterval=0
21: 07 05 02 02 40 00 00         EP 2 OUT: bulk(0x02), 64 B
28: 09 04 01 00 01 FF 00 00 00   Interface 1: alt=0 nEP=1 class=0xFF
31: 07 05 83 03 40 00 0A         EP 3 IN: interrupt(0x03), 64 B, bInterval=10 ms

配置头 wTotalLength 必须等于 0x09 + 8 + 9 + 7 + 7 + 9 + 7 = 0x38；
若哪一条 bLength 写错，后续所有解析都会错位；若只错 wTotalLength，则会截断或读多。</code></pre><p> 字段里还有几处“容易写但主机真的会看”的约束。第一，配置描述符的 <code>bmAttributes</code> 最高位（bit 7）在 USB 2.0 中必须置 1；bit 6 表示自供电，bit 5 表示支持远程唤醒；<code>bMaxPower</code> 以 2 mA 为单位，全速/高速设备上限 500 mA 对应值 250。第二，<code>bNumInterfaces</code> 必须等于配置树里不同接口号的数量，<code>bNumEndpoints</code> 必须等于该接口下端点描述符的数量，且端点地址在接口内不能重复（同一端点号 IN 与 OUT 可同时存在）。第三，接口的 <code>bAlternateSetting</code> 从 0 开始编号，主机默认选择 alt 0；同一个接口号的不同 alt 共享接口编号，不能当成两个接口。第四，字符串描述符的 <code>iManufacturer</code>、<code>iProduct</code>、<code>iSerialNumber</code> 是索引，索引 0 返回语言 ID 列表，字符串本身是 UTF-16LE 编码；如果索引指向不存在的字符串，主机通常不会因此停止枚举，但显示会缺项，而某些类驱动会依赖 <code>iSerialNumber</code> 生成稳定设备路径。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常见 USB 2.0 描述符的长度与一致性检查（条件：USB 2.0 标准描述符；类特定描述符另按类规范）</caption><thead><tr><th>描述符</th><th>类型值</th><th>固定长度</th><th>关键字段</th><th>必须满足的一致性</th></tr></thead><tbody><tr><td>设备 Device</td><td>0x01</td><td>18 B</td><td>bcdUSB、bMaxPacketSize0、idVendor/idProduct、bNumConfigurations</td><td><code>bMaxPacketSize0</code> 属于 8/16/32/64 且与 EP0 实际一致；配置个数与配置描述符数量相符</td></tr><tr><td>配置 Config</td><td>0x02</td><td>9 B</td><td>wTotalLength、bNumInterfaces、bConfigurationValue、bmAttributes、bMaxPower</td><td><code>wTotalLength</code> 等于整棵树长度；<code>bNumInterfaces</code> 等于接口数；bit 7 置 1</td></tr><tr><td>接口 Interface</td><td>0x04</td><td>9 B</td><td>bInterfaceNumber、bAlternateSetting、bNumEndpoints、bInterfaceClass</td><td>接口号连续且 alt 从 0 开始；端点计数与后续端点描述符相符</td></tr><tr><td>端点 Endpoint</td><td>0x05</td><td>7 B</td><td>bEndpointAddress、bmAttributes、wMaxPacketSize、bInterval</td><td>地址唯一；类型与包长符合速度/类型上限；ISO/中断的间隔非零</td></tr><tr><td>接口关联 IAD</td><td>0x0B</td><td>8 B</td><td>bFirstInterface、bInterfaceCount、bFunctionClass</td><td>首接口号 + 计数落在实际接口范围内；设备类通常为 0xEF/0x02/0x01</td></tr><tr><td>字符串 String</td><td>0x03</td><td>2 + 2N B</td><td>UTF-16LE 内容</td><td>长度字节为偶数；索引 0 为语言 ID 数组；被引用的索引存在</td></tr><tr><td>设备限定符 Device Qualifier</td><td>0x06</td><td>10 B</td><td>其它速度下的 EP0 包长、配置数等</td><td>仅高速/全速双速设备需要；字段应与另一速度配置相符</td></tr></tbody></table></div><h2 id="ep0-控制传输-8-字节-setup-如何驱动状态机" tabindex="-1">EP0 控制传输：8 字节 SETUP 如何驱动状态机 <a class="header-anchor" href="#ep0-控制传输-8-字节-setup-如何驱动状态机" aria-label="Permalink to &quot;EP0 控制传输：8 字节 SETUP 如何驱动状态机&quot;">​</a></h2><p> 枚举期间的每一次提问都走 EP0 的控制传输。它由三个阶段组成：SETUP 阶段固定 8 字节，DATA 阶段按 <code>wLength</code> 传 0 到多字节（可选），STATUS 阶段为一个零长度包。方向约定很关键：SETUP 包固定为 DATA0；如果 DATA 阶段是设备到主机（IN），STATUS 阶段就是主机到设备（OUT）的零长度包；如果 DATA 阶段是主机到设备（OUT），STATUS 阶段就是设备到主机（IN）的零长度包；没有 DATA 阶段时，STATUS 阶段为 IN，由设备回零长度包。数据阶段的 DATA0/DATA1 交替，丢包重试时主机与设备都依赖这个 toggle 判断是否重复，这也是“状态阶段卡住”常见的实现错误来源。 </p><p> SETUP 的 8 字节依次是 <code>bmRequestType</code>、<code>bRequest</code>、<code>wValue</code>（2 B，小端）、<code>wIndex</code>（2 B，小端）、<code>wLength</code>（2 B，小端）。<code>bmRequestType</code> 的 bit 7 是方向（1 为设备到主机），bit 6:5 是请求类型（0 标准、1 类、2 厂商），bit 4:0 是接收者（0 设备、1 接口、2 端点、3 其它）。<code>GET_DESCRIPTOR</code> 的 <code>wValue</code> 高字节放描述符类型、低字节放索引；<code>wIndex</code> 在字符串请求里放语言 ID，否则通常为 0。<code>SET_ADDRESS</code> 没有数据阶段，地址在状态阶段完成后生效；如果你在收到 SETUP 时立刻改地址，状态阶段就会发到旧地址，设备失去响应。 </p><pre><code>常见枚举请求的 SETUP 字节（8 字节，小端）：
GET_DESCRIPTOR Device, 8 B       80 06 00 01 00 00 08 00
GET_DESCRIPTOR Device, 18 B      80 06 00 01 00 00 12 00
GET_DESCRIPTOR Config, 9 B       80 06 00 02 00 00 09 00
GET_DESCRIPTOR String 0 (0x0409) 80 06 00 03 09 04 FF 00
SET_ADDRESS 7                    00 05 07 00 00 00 00 00
SET_CONFIGURATION 1              00 09 01 00 00 00 00 00

字段关系：
bmRequestType: 0x80 = 设备到主机 | 标准 | 设备；0x00 = 主机到设备 | 标准 | 设备
wValue        : 高字节 = 描述符类型（1 设备/2 配置/3 字符串），低字节 = 索引
wIndex        : 字符串请求放语言 ID（0x0409 = 英语-美国）；其余通常 0
wLength       : 主机期望的最大字节数；设备返回更短意味着传输结束，返回更长则主机只取前 wLength 字节

状态阶段的最小例子（GET_DESCRIPTOR Device, 18 B）：
SETUP(8 B) -&gt; DATA1(18 B) -&gt; DATA0(18 B) -&gt; STATUS IN: 主机发 OUT ZLP，设备回 ACK
如果 DATA 阶段主机读 8 B：只发 1 个 DATA1(8 B)，随后 STATUS IN；不要发满 18 B。</code></pre><p> 控制读的“短包”语义常被忽视：主机请求的 <code>wLength</code> 大于设备实际描述符长度时，设备返回真实长度即视为结束，主机不会因为少 10 字节而判错；但若设备返回的数据超过 <code>wLength</code>，主机只接收前 <code>wLength</code> 字节，多余的字节会破坏后续包序，表现为 babble 或 STALL。这解释了为什么错误固件里“多发几个字节”经常比“少发几个字节”更难查。另一方面，如果 <code>bMaxPacketSize0</code> 被写成 64，而 EP0 实际一次只能收 8 字节，主机首个 8 字节请求就会超时或 CRC 错，连设备描述符都读不出来。 </p><h2 id="端点-方向、类型、最大包与间隔" tabindex="-1">端点：方向、类型、最大包与间隔 <a class="header-anchor" href="#端点-方向、类型、最大包与间隔" aria-label="Permalink to &quot;端点：方向、类型、最大包与间隔&quot;">​</a></h2><p> 端点地址用一个字节表示，bit 7 是方向（0 为 OUT、1 为 IN），低 4 位是端点号（1–15；EP0 固定用于控制传输）。端点的 <code>bmAttributes</code> 低 2 位定义传输类型：0 控制、1 等时、2 批量、3 中断。<strong>控制端点只走控制传输，不能出现在接口的端点列表里</strong>；批量端点适合大块尽力传输、无固定延迟；中断端点保证在不超过 <code>bInterval</code> 的时间内被主机轮询一次；等时端点预留带宽、不重传，多用于音视频。选错类型不会在描述符解析阶段报错，但类驱动提交 URB 时会被主机控制器拒绝，表现为“设备识别成功但数据始终不动”。 </p><p> 带宽要按最坏情况算，而不是只算标称值。全速帧长 1 ms，一个 64 B 的批量端点理想单向极限是 64 kB/s；高速微帧长 125 µs，每秒 8000 个微帧，512 B 的批量端点理想极限是 4.096 MB/s；高速中断端点 <code>bInterval=1</code> 时每 125 µs 一次，1024 B 对应 8.192 MB/s，若用高带宽附加事务（每个微帧 2 或 3 次）还可乘以 2 或 3。实际吞吐还要扣掉协议开销、同总线其它端点占用、主机调度与驱动缓冲。做产品预算时，先算“理论上限”，再按 60%–80% 估可持续吞吐，不要把理论上限当保证值。 </p><div class="table-wrap"><table class="data"><caption>表 3 · USB 2.0 端点类型与包长上限（条件：USB 2.0；高速高带宽倍率以 wMaxPacketSize 的 bit 12:11 编码，表中为每微帧总事务数）</caption><thead><tr><th>传输类型</th><th>低速 LS</th><th>全速 FS</th><th>高速 HS</th><th>轮询间隔 / 适用</th></tr></thead><tbody><tr><td>控制 Control</td><td>8 B（仅 EP0）</td><td>8/16/32/64 B（EP0）</td><td>64 B（EP0）</td><td>由主机调度；枚举、配置与类控制请求</td></tr><tr><td>批量 Bulk</td><td>不支持</td><td>8/16/32/64 B</td><td>512 B</td><td>无固定间隔；大块数据，允许重传</td></tr><tr><td>中断 Interrupt</td><td>≤8 B</td><td>≤64 B</td><td>≤1024 B（可 2×/3×）</td><td>LS 10–255 ms；FS 1–255 ms；HS 2^(bInterval−1) × 125 µs</td></tr><tr><td>等时 Isochronous</td><td>不支持</td><td>≤1023 B</td><td>≤1024 B（可 2×/3×）</td><td>HS 2^(bInterval−1) × 125 µs；有带宽预留、无重传</td></tr></tbody></table></div><pre><code>端点带宽的快速估算（单向、理想调度，不含协议开销）：
FS 帧 = 1 ms，1000 帧/s
  bulk 64 B  -&gt; 64 B/ms * 1000 = 64 kB/s
HS 微帧 = 125 us，8000 微帧/s
  bulk 512 B -&gt; 512 B * 8000 = 4.096 MB/s
  interrupt 1024 B, bInterval=1 -&gt; 1024 * 8000 = 8.192 MB/s
  若 wMaxPacketSize 的 bit 12:11 = 01（2 次/微帧）-&gt; 16.384 MB/s（仅理论上限）
全速中断端点 bInterval=10 -&gt; 每 10 ms 才有一次机会
  最坏等待 = 10 ms；若应用层要求 5 ms 响应，必须改 bInterval 或换高速
高带宽编码示例：1024 B * 2 = 0x0C00（bit 12:11 = 01），1024 B * 3 = 0x1400（bit 12:11 = 10）</code></pre><p> 这张表还解释了一个常见误判：同样叫“中断端点”，全速设备上 <code>bInterval=10</code> 意味着 10 ms 才轮询一次，高速设备上 <code>bInterval=4</code> 才是 1 ms（2^(4−1)×125 µs = 1 ms）。把低速/全速的间隔语义直接搬到高速，或者反过来，会让“延迟 20 ms”与“延迟 1 ms”的预期完全错位。第 4 篇 HID 会把这套间隔模型算到延迟预算里；这里先记住：<strong>枚举只声明端点能力，真正的延迟和吞吐要在主机调度与驱动缓冲里兑现</strong>。 </p><h2 id="可运行-demo-枚举状态机与描述符自检" tabindex="-1">可运行 Demo：枚举状态机与描述符自检 <a class="header-anchor" href="#可运行-demo-枚举状态机与描述符自检" aria-label="Permalink to &quot;可运行 Demo：枚举状态机与描述符自检&quot;">​</a></h2><p> 下面这段 Python 用标准库完整模拟了一次全速复合设备的枚举：设备侧按 <code>GET_DESCRIPTOR</code>、<code>SET_ADDRESS</code>、<code>SET_CONFIGURATION</code> 应答；主机侧先读 8 字节设备描述符，再读完整设备描述符、分配地址 7、读配置头 9 字节、按 <code>wTotalLength</code> 读完整配置、读四个字符串、最后设置配置 1。随后脚本打印描述符树并做一致性检查。第二段把 <code>wTotalLength</code> 故意少写 2 字节，展示主机会怎样截断配置树，以及解析器在哪个偏移发现端点描述符不完整。所有描述符都是构造样本，不对应任何真实产品；代码运行在 Python 3，无需第三方库。 </p><pre><code>#!/usr/bin/env python3
&quot;&quot;&quot;USB 2.0 enumeration state machine + descriptor consistency checker.
Stdlib only. Descriptors are constructed examples, not a real device dump.
&quot;&quot;&quot;
import struct

DT_DEVICE, DT_CONFIG, DT_STRING, DT_INTERFACE, DT_ENDPOINT, DT_IAD = 1, 2, 3, 4, 5, 11
EP_TYPES = {0: &quot;control&quot;, 1: &quot;isochronous&quot;, 2: &quot;bulk&quot;, 3: &quot;interrupt&quot;}
FS_MAX = {1: 1023, 2: 64, 3: 64}
HS_MAX = {1: 1024, 2: 512, 3: 1024}


def device_descriptor():
    # bcdUSB=0x0200, class 0xEF/0x02/0x01 = IAD composite, EP0=64, VID 0x1209 PID 0x0001
    return struct.pack(&quot;&lt;BBHBBBBHHHBBBB&quot;, 18, DT_DEVICE, 0x0200, 0xEF, 0x02, 0x01,
                       64, 0x1209, 0x0001, 0x0100, 1, 2, 3, 1)


def iad(first, count, cls, sub, proto, ifun=0):
    return struct.pack(&quot;&lt;BBBBBBBB&quot;, 8, DT_IAD, first, count, cls, sub, proto, ifun)


def interface(num, alt, neps, cls, sub, proto, ifun=0):
    return struct.pack(&quot;&lt;BBBBBBBBB&quot;, 9, DT_INTERFACE, num, alt, neps, cls, sub, proto, ifun)


def endpoint(addr, attr, mps, interval=0):
    return struct.pack(&quot;&lt;BBBBHB&quot;, 7, DT_ENDPOINT, addr, attr, mps, interval)


def string_descriptor(text):
    raw = text.encode(&quot;utf-16-le&quot;)
    return bytes([2 + len(raw), DT_STRING]) + raw


def build_config(total_len=None):
    body = b&quot;&quot;.join([
        iad(0, 2, 0xFF, 0x00, 0x00, 0),
        interface(0, 0, 2, 0xFF, 0x00, 0x00, 0),
        endpoint(0x81, 0x02, 64, 0),          # EP1 IN, bulk, 64 B
        endpoint(0x02, 0x02, 64, 0),          # EP2 OUT, bulk, 64 B
        interface(1, 0, 1, 0xFF, 0x00, 0x00, 0),
        endpoint(0x83, 0x03, 64, 10),         # EP3 IN, interrupt, 64 B, 10 ms
    ])
    declared = len(body) + 9 if total_len is None else total_len
    head = struct.pack(&quot;&lt;BBHBBBBB&quot;, 9, DT_CONFIG, declared, 2, 1, 0, 0x80, 250)
    return head + body, declared


class Device:
    def __init__(self, config, total_len):
        self.dev = device_descriptor()
        self.cfg, self.declared = config, total_len
        self.strings = [string_descriptor(&quot;KB Labs&quot;), string_descriptor(&quot;EnumDemo FS&quot;),
                        string_descriptor(&quot;0001&quot;)]
        self.address = 0
        self.config_value = 0
        self.stalled = False

    def control(self, bm, req, wv, wi, wl, data=b&quot;&quot;):
        &quot;&quot;&quot;Return (payload, status) for one control transfer; status = OK/STALL.&quot;&quot;&quot;
        self.stalled = False
        if req == 0x06:                                    # GET_DESCRIPTOR
            dtype, idx = wv &gt;&gt; 8, wv &amp; 0xFF
            if dtype == DT_DEVICE:
                blob = self.dev
            elif dtype == DT_CONFIG:
                blob = self.cfg
            elif dtype == DT_STRING and idx == 0:
                blob = struct.pack(&quot;&lt;BBH&quot;, 4, DT_STRING, 0x0409)
            elif dtype == DT_STRING and 1 &lt;= idx &lt;= len(self.strings):
                blob = self.strings[idx - 1]
            else:
                self.stalled = True
                return b&quot;&quot;, &quot;STALL&quot;
            return blob[:min(wl, len(blob))], &quot;OK&quot;
        if req == 0x05 and bm == 0x00:                      # SET_ADDRESS
            self.address = wv &amp; 0x7F
            return b&quot;&quot;, &quot;OK&quot;
        if req == 0x09 and bm == 0x00:                      # SET_CONFIGURATION
            if wv not in (0, 1):
                self.stalled = True
                return b&quot;&quot;, &quot;STALL&quot;
            self.config_value = wv
            return b&quot;&quot;, &quot;OK&quot;
        self.stalled = True
        return b&quot;&quot;, &quot;STALL&quot;


def parse_config(cfg, fs=True):
    &quot;&quot;&quot;Walk the configuration descriptor tree and return (issues, rows).&quot;&quot;&quot;
    issues, rows, off = [], [], 0
    while off + 2 &lt;= len(cfg):
        blen, dtype = cfg[off], cfg[off + 1]
        if blen &lt; 2 or off + blen &gt; len(cfg):
            issues.append(f&quot;truncated descriptor at offset {off}: bLength={blen}, remain={len(cfg)-off}&quot;)
            break
        if dtype == DT_INTERFACE:
            num, alt, neps = cfg[off + 2], cfg[off + 3], cfg[off + 4]
            cls = cfg[off + 5]
            rows.append((&quot;interface&quot;, f&quot;if{num}/alt{alt} class=0x{cls:02X} eps={neps}&quot;))
        elif dtype == DT_ENDPOINT:
            addr, attr, mps, interval = cfg[off + 2], cfg[off + 3], struct.unpack_from(&quot;&lt;H&quot;, cfg, off + 4)[0], cfg[off + 6]
            etype = EP_TYPES.get(attr &amp; 0x03, &quot;?&quot;)
            limit = (HS_MAX if not fs else FS_MAX).get(attr &amp; 0x03, 0)
            if attr &amp; 0x03 == 0:
                issues.append(f&quot;endpoint 0x{addr:02X} uses control type in config&quot;)
            if mps &gt; limit:
                issues.append(f&quot;endpoint 0x{addr:02X} wMaxPacketSize={mps} exceeds {&#39;FS&#39; if fs else &#39;HS&#39;} limit {limit}&quot;)
            rows.append((&quot;endpoint&quot;, f&quot;0x{addr:02X} {etype:&lt;11} mps={mps} interval={interval}&quot;))
        elif dtype == DT_IAD:
            rows.append((&quot;iad&quot;, f&quot;first={cfg[off+2]} count={cfg[off+3]} class=0x{cfg[off+4]:02X}&quot;))
        off += blen
    if off != len(cfg):
        issues.append(f&quot;walk ended at {off}, actual length {len(cfg)}&quot;)
    return issues, rows


def enumerate_device(dev, decl, fs=True):
    &quot;&quot;&quot;Host side: default address -&gt; 8-byte descriptor -&gt; address -&gt; full config.&quot;&quot;&quot;
    trace = []
    def ctrl(tag, bm, req, wv, wi, wl, data=b&quot;&quot;):
        payload, st = dev.control(bm, req, wv, wi, wl, data)
        if tag:
            trace.append(f&quot;  {tag:&lt;28} bm={bm:02X} req={req:02X} wValue={wv:04X} wLength={wl:&lt;3} -&gt; {len(payload):&gt;2} B {st}&quot;)
        return payload, st

    trace.append(&quot;[1] bus reset, device answers at address 0&quot;)
    p, st = ctrl(&quot;GET_DESCRIPTOR Device(8)&quot;, 0x80, 0x06, 0x0100, 0, 8)
    ep0 = p[7] if len(p) &gt;= 8 else 0
    if len(p) != 8 or ep0 not in (8, 16, 32, 64):
        trace.append(f&quot;  FAIL: first 8 bytes invalid (len={len(p)}, bMaxPacketSize0={ep0})&quot;)
        return trace, None
    p, st = ctrl(&quot;GET_DESCRIPTOR Device(18)&quot;, 0x80, 0x06, 0x0100, 0, 18)
    if len(p) != 18:
        trace.append(&quot;  FAIL: full device descriptor shorter than 18 bytes&quot;)
        return trace, None
    ctrl(&quot;SET_ADDRESS 7&quot;, 0x00, 0x05, 7, 0, 0)
    hdr, _ = ctrl(&quot;GET_DESCRIPTOR Config(9)&quot;, 0x80, 0x06, 0x0200, 0, 9)
    if len(hdr) != 9:
        trace.append(&quot;  FAIL: config header short&quot;)
        return trace, None
    total = struct.unpack_from(&quot;&lt;H&quot;, hdr, 2)[0]
    full, _ = ctrl(&quot;GET_DESCRIPTOR Config(full)&quot;, 0x80, 0x06, 0x0200, 0, total)
    if len(full) != total:
        trace.append(f&quot;  FAIL: host asked {total} bytes, device returned {len(full)} (short packet before wTotalLength)&quot;)
        return trace, None
    for idx in (0, 1, 2, 3):
        ctrl(f&quot;GET_DESCRIPTOR String({idx})&quot;, 0x80, 0x06, 0x0300 | idx, 0x0409, 255)
    _, st = ctrl(&quot;SET_CONFIGURATION 1&quot;, 0x00, 0x09, 1, 0, 0)
    if st != &quot;OK&quot;:
        trace.append(&quot;  FAIL: SET_CONFIGURATION stalled&quot;)
        return trace, None
    issues, rows = parse_config(full, fs=fs)
    return trace, {&quot;declared&quot;: total, &quot;actual&quot;: len(full), &quot;rows&quot;: rows, &quot;issues&quot;: issues,
                   &quot;config_value&quot;: dev.config_value, &quot;ep0&quot;: ep0}


def main():
    good, declared = build_config()
    dev = Device(good, declared)
    trace, res = enumerate_device(dev, declared, fs=True)
    print(&quot;=== FS enumeration trace (constructed descriptors) ===&quot;)
    print(&quot;\\n&quot;.join(trace))
    print(f&quot;=== descriptor tree: declared={res[&#39;declared&#39;]} actual={res[&#39;actual&#39;]} issues={len(res[&#39;issues&#39;])} ===&quot;)
    for kind, desc in res[&quot;rows&quot;]:
        print(f&quot;  {kind:&lt;9} {desc}&quot;)
    print(f&quot;  SET_CONFIGURATION -&gt; bConfigurationValue={res[&#39;config_value&#39;]}, EP0 mps={res[&#39;ep0&#39;]}\\n&quot;)

    bad, bad_decl = build_config(total_len=len(build_config()[0]) - 2)
    dev2 = Device(bad, bad_decl)
    trace2, res2 = enumerate_device(dev2, bad_decl, fs=True)
    print(&quot;=== failure case: wTotalLength is 2 bytes short ===&quot;)
    print(&quot;\\n&quot;.join(trace2))
    print(f&quot;  declared={bad_decl}, actual config bytes={len(bad)}&quot;)
    print(f&quot;  host view length={res2[&#39;actual&#39;]} if the short read is accepted; parser result:&quot;)
    issues, rows = parse_config(bad[:bad_decl], fs=True)
    for kind, desc in rows:
        print(f&quot;    {kind:&lt;9} {desc}&quot;)
    for msg in issues:
        print(f&quot;    ISSUE: {msg}&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 运行方式：把代码保存为 <code>usb_enum_demo.py</code>，执行 <code>python usb_enum_demo.py</code>。本机实跑输出如下（Python 3.12，标准库）。正常路径中，主机读到的配置头声明 <code>wTotalLength=56</code>，实际返回也是 56 字节，解析出 1 个 IAD、2 个接口、3 个端点，问题数为 0；故障路径中声明 54、实际 56，主机只读到 54 字节，最后一个端点描述符只剩 5 字节，解析器在偏移 49 处报“需要 7 字节、只剩 5 字节”，遍历也在 49 处结束。这与真实主机在配置描述符阶段停住、类驱动不加载的现象一致。 </p><pre><code>=== FS enumeration trace (constructed descriptors) ===
[1] bus reset, device answers at address 0
  GET_DESCRIPTOR Device(8)     bm=80 req=06 wValue=0100 wLength=8   -&gt;  8 B OK
  GET_DESCRIPTOR Device(18)    bm=80 req=06 wValue=0100 wLength=18  -&gt; 18 B OK
  SET_ADDRESS 7                bm=00 req=05 wValue=0007 wLength=0   -&gt;  0 B OK
  GET_DESCRIPTOR Config(9)     bm=80 req=06 wValue=0200 wLength=9   -&gt;  9 B OK
  GET_DESCRIPTOR Config(full)  bm=80 req=06 wValue=0200 wLength=56  -&gt; 56 B OK
  GET_DESCRIPTOR String(0)     bm=80 req=06 wValue=0300 wLength=255 -&gt;  4 B OK
  GET_DESCRIPTOR String(1)     bm=80 req=06 wValue=0301 wLength=255 -&gt; 16 B OK
  GET_DESCRIPTOR String(2)     bm=80 req=06 wValue=0302 wLength=255 -&gt; 24 B OK
  GET_DESCRIPTOR String(3)     bm=80 req=06 wValue=0303 wLength=255 -&gt; 10 B OK
  SET_CONFIGURATION 1          bm=00 req=09 wValue=0001 wLength=0   -&gt;  0 B OK
=== descriptor tree: declared=56 actual=56 issues=0 ===
  iad       first=0 count=2 class=0xFF
  interface if0/alt0 class=0xFF eps=2
  endpoint  0x81 bulk        mps=64 interval=0
  endpoint  0x02 bulk        mps=64 interval=0
  interface if1/alt0 class=0xFF eps=1
  endpoint  0x83 interrupt   mps=64 interval=10
  SET_CONFIGURATION -&gt; bConfigurationValue=1, EP0 mps=64

=== failure case: wTotalLength is 2 bytes short ===
[1] bus reset, device answers at address 0
  GET_DESCRIPTOR Device(8)     bm=80 req=06 wValue=0100 wLength=8   -&gt;  8 B OK
  GET_DESCRIPTOR Device(18)    bm=80 req=06 wValue=0100 wLength=18  -&gt; 18 B OK
  SET_ADDRESS 7                bm=00 req=05 wValue=0007 wLength=0   -&gt;  0 B OK
  GET_DESCRIPTOR Config(9)     bm=80 req=06 wValue=0200 wLength=9   -&gt;  9 B OK
  GET_DESCRIPTOR Config(full)  bm=80 req=06 wValue=0200 wLength=54  -&gt; 54 B OK
  GET_DESCRIPTOR String(0)     bm=80 req=06 wValue=0300 wLength=255 -&gt;  4 B OK
  GET_DESCRIPTOR String(1)     bm=80 req=06 wValue=0301 wLength=255 -&gt; 16 B OK
  GET_DESCRIPTOR String(2)     bm=80 req=06 wValue=0302 wLength=255 -&gt; 24 B OK
  GET_DESCRIPTOR String(3)     bm=80 req=06 wValue=0303 wLength=255 -&gt; 10 B OK
  SET_CONFIGURATION 1          bm=00 req=09 wValue=0001 wLength=0   -&gt;  0 B OK
  declared=54, actual config bytes=56
  host view length=54 if the short read is accepted; parser result:
    iad       first=0 count=2 class=0xFF
    interface if0/alt0 class=0xFF eps=2
    endpoint  0x81 bulk        mps=64 interval=0
    endpoint  0x02 bulk        mps=64 interval=0
    interface if1/alt0 class=0xFF eps=1
    ISSUE: truncated descriptor at offset 49: bLength=7, remain=5
    ISSUE: walk ended at 49, actual length 54</code></pre><p> 你可以直接改这段脚本做回归：把 <code>build_config()</code> 的 <code>total_len</code> 参数换成其它值，观察“声明长度小于实际”与“声明长度大于实际”两种失败；把端点 0x83 的 <code>bInterval</code> 从 10 改成 1，验证全速下间隔变成 1 ms；把 <code>wMaxPacketSize</code> 改成 1024 并切到高速校验分支，观察超限报错。脚本里把“主机侧检查”和“设备侧应答”分开，是为了让你能把真实的描述符 dump 塞进 <code>Device</code>，用同一套解析器复核。需要说明的是，这验证的是描述符与控制事务逻辑，不替代真实 USB 控制器的电气合规和 USB-IF 的 Chapter 9 测试。 </p><h2 id="失效反例-wtotallength-少-2-字节-配置描述符请求失败" tabindex="-1">失效反例：wTotalLength 少 2 字节，配置描述符请求失败 <a class="header-anchor" href="#失效反例-wtotallength-少-2-字节-配置描述符请求失败" aria-label="Permalink to &quot;失效反例：wTotalLength 少 2 字节，配置描述符请求失败&quot;">​</a></h2><p><strong>现象：</strong>一块自研全速采集板在 Windows 上偶发“Unknown USB Device (Device Descriptor Request Failed)”，重插几次偶尔能识别成“未知设备”，Linux 的 <code>dmesg</code> 则出现 <code>device descriptor read/64, error -71</code> 或配置描述符读取失败类的报错。工程师换了三根线、两台电脑，现象没变，于是怀疑是主控 USB 外设的 PHY 配置。 </p><p><strong>根因：</strong>设备侧把配置描述符的 <code>wTotalLength</code> 写成了 0x36（54），而实际配置树是 0x38（56）。这个固件版本刚加入第二个接口和端点 0x83，开发时只改了描述符数组，忘了同步总长度。主机按 54 字节读完，解析到第二个接口后只剩 5 字节，端点描述符被截断，主机无法建立完整端点表，因此在配置阶段停止，类驱动没有绑定。之所以偶发，是因为个别主机栈的容错策略不同，且某些 USB 集线器缓存了旧的描述符；换电脑有时“能识别”，只是错误被推迟成别的症状。 </p><p><strong>验证：</strong>用 USB 分析仪或 Linux <code>usbmon</code> 抓包，重点看三行：<code>GET_DESCRIPTOR Config</code> 第一个 9 字节请求的返回、紧接着主机发出的 <code>wLength</code>、以及该传输是否在 54 字节处结束。再看 54 字节里 <code>bLength</code> 与偏移：偏移 0x31 处的端点描述符本应 7 字节，剩余只有 5 字节，任何严格解析器都会在这里失败。对照 <code>lsusb -v</code> 或 Windows USB 设备树工具，可以确认第二个接口的端点数与描述符数组不一致。 </p><p><strong>对策：</strong>把 <code>wTotalLength</code> 从手工常量改成“先序列化子描述符、再回填长度”的生成方式；在固件的自检或 CI 里加入 <code>parse_config</code> 与“偏移走完恰好等于 declared”的断言；对描述符数组做编译期静态检查，确保 <code>bNumEndpoints</code> 与端点条目数匹配；发布前跑 USB-IF Chapter 9 测试和真实主机枚举回归。对应到本页 Demo，就是把 <code>total_len</code> 从“手写 54”改回由 <code>len(head+body)</code> 生成，并保留故障注入用例，防止后续迭代再次漏改。 </p><div class="callout warn"><div class="callout-title">不要用“加延时、加重试”掩盖枚举失败</div><p> 枚举失败通常是确定性的字段或状态阶段错误，主机重试只会重复同一结果。给 EP0 加延时、让设备在没读完描述符前就切地址、或在 <code>SET_CONFIGURATION</code> 之前开放非零端点，都会让问题更隐蔽。先把“第几步、哪个包、返回多少字节”记录下来，再改代码；如果抓包看到的是主机根本不发请求，先回到供电、上拉和复位，而不是修改描述符。 </p></div><h2 id="枚举失败的定位顺序与检查清单" tabindex="-1">枚举失败的定位顺序与检查清单 <a class="header-anchor" href="#枚举失败的定位顺序与检查清单" aria-label="Permalink to &quot;枚举失败的定位顺序与检查清单&quot;">​</a></h2><p> 真实现场的排查要按“从物理到协议、从主机到设备”的顺序推进：先确认主机能看到连接与复位，再看 EP0 的每一个控制事务，最后才看类驱动绑定与端点数据。下表式的顺序可以带进评审，也可以作为板子 bring-up 的验收项。 </p><ol class="steps"><li><strong>量电源与上拉：</strong>测 VBUS 是否在 4.75–5.25 V 范围、设备端是否有 3.3 V；全速设备 D+ 应被 1.5 kΩ 上拉，高速设备复位后会做 chirp 握手；先排除供电跌落与走线错误。</li><li><strong>确认主机发起复位：</strong>抓包或看主机控制器日志，确认有 bus reset；如果只有连接事件没有复位，检查端口供电与主机策略。</li><li><strong>核对首次 8 字节读：</strong>确认设备对 <code>GET_DESCRIPTOR Device</code> 首包返回 8 字节，且第 7 字节 <code>bMaxPacketSize0</code> 属于 8/16/32/64，并与 EP0 实际能力一致。</li><li><strong>核对完整 18 字节与 <code>SET_ADDRESS</code>：</strong>确认设备没有在状态阶段前切地址；确认地址在 1–127 且后续请求使用新地址。</li><li><strong>核对配置头与 <code>wTotalLength</code>：</strong>用解析器逐条走完整个配置树，确认每个 <code>bLength</code> 合法、偏移最终等于 <code>wTotalLength</code>、实际字节数也等于它。</li><li><strong>核对接口与端点计数：</strong>确认 <code>bNumInterfaces</code> 与实际接口数一致，每个接口的 <code>bNumEndpoints</code> 与端点条目一致，端点地址不冲突、类型合法。</li><li><strong>核对字符串与语言 ID：</strong>确认索引 0 返回语言 ID，<code>iManufacturer</code>、<code>iProduct</code>、<code>iSerialNumber</code> 指向存在的字符串，内容是偶数长度 UTF-16LE。</li><li><strong>核对配置选择：</strong>确认 <code>SET_CONFIGURATION</code> 的 <code>wValue</code> 等于配置描述符的 <code>bConfigurationValue</code>，且返回 OK；复合设备确认 IAD 范围没有越界。</li><li><strong>最后再看类驱动：</strong>枚举走完后，检查接口类代码、VID/PID 匹配与驱动 probe 日志；不要用修改类驱动来绕过枚举错误。</li><li><strong>回归与合规：</strong>把本次描述符 dump、抓包与自检输出一起归档；用 USB-IF 的 Chapter 9 测试和至少两种主机操作系统复核。</li></ol><h2 id="设计边界-复合设备、字符串与合规测试" tabindex="-1">设计边界：复合设备、字符串与合规测试 <a class="header-anchor" href="#设计边界-复合设备、字符串与合规测试" aria-label="Permalink to &quot;设计边界：复合设备、字符串与合规测试&quot;">​</a></h2><p> 当设备只做单一功能时，可以把接口类代码写在接口描述符里，设备描述符的 <code>bDeviceClass</code> 置 0 表示由接口定义；当设备由多个接口组成一个复合功能时，才使用 IAD，并把设备类设为 0xEF、子类 0x02、协议 0x01。误用 IAD 或把设备类写成 0xEF 却没有 IAD，会让主机在枚举后无法把接口归入同一个功能，Windows 可能生成多个“未知设备”，Linux 则可能只绑定其中一个接口。IAD 的 <code>bFirstInterface</code> 与 <code>bInterfaceCount</code> 必须落在真实接口范围内，接口号也要连续。 </p><p> 高速设备的描述符还有一层“双速度”要求：设备限定符（Device Qualifier）描述另一速度下可用的配置；高速设备若同时支持全速运行，需要提供其它速度配置描述符（Other Speed Configuration），以便主机通过 <code>SET_DESCRIPTOR</code> 或相关标准请求读取。只做全速的产品可以不提供，但 <code>bcdUSB</code> 仍要如实填 0x0200，不能为了“兼容”虚报 3.x。供电声明同样要对得上：<code>bMaxPower</code> 写 100 mA 却实际从总线取 400 mA，枚举能过、协议能跑，但热插拔或大负载时会掉线，这类问题源于电源设计，不是描述符能“修”出来的。 </p><p> 验收分三层：描述符层用解析器和自动断言；协议层用抓包确认每个控制事务的长度、状态与重试；系统层在 Windows、Linux、macOS 与至少一种带 Hub 的拓扑下枚举，并做插拔、休眠唤醒、配置切换与错误恢复。USB-IF 提供的 Chapter 9 合规工具（USB Command Verifier）是常用入口，但它只覆盖可测的标准请求，产品是否稳定还要靠整机与现场测试。截至 2026-12，USB 2.0 规范仍是设备侧实现的基准；Type-C 与 PD 的接入见第 7 篇，物理层与 EMC 见第 8 篇。 </p><p> 继续读：串口功能见<a href="/embedded/14-protocol-stacks/usb-cdc-acm.html">《USB CDC ACM 虚拟串口》</a>；U 盘与 BOT/SCSI 见<a href="/embedded/14-protocol-stacks/usb-msc.html">《USB Mass Storage》</a>；报告描述符与低延迟输入见<a href="/embedded/14-protocol-stacks/usb-hid.html">《USB HID》</a>；固件升级见<a href="/embedded/14-protocol-stacks/usb-dfu-bootloader.html">《USB DFU 与固件升级》</a>；主机侧与 OTG 见<a href="/embedded/14-protocol-stacks/usb-host-otg.html">《USB Host/OTG 与 Hub》</a>；供电角色见<a href="/embedded/14-protocol-stacks/usb-type-c-pd.html">《USB Type-C 与 PD》</a>。Linux 侧的 USB 核心与类驱动可对照<a href="/embedded/03-linux/kernel-drivers.html">《Linux 内核驱动》</a>，板级调试与抓包方法可对照<a href="/embedded/04-engineering/communication-protocols.html">《通信协议工程》</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Specification, Revision 2.0</em>（2000）：</strong>第 7 章电气与信号、第 8 章协议层、第 9 章设备框架（Device Framework）：描述符格式、控制传输、标准请求、地址分配、枚举流程与端点类型。本文的字段与请求值以此为准；具体页码与条款以 USB-IF 当前发布的 PDF 为准。</li><li><strong>A 级 · USB Implementers Forum，<em>USB 2.0 Specification, Chapter 11: Hub Specification</em>：</strong>端口状态机、Hub 描述符与下游端口行为。第 6 篇 Host/OTG 与 Hub 会用到；本页只在枚举拓扑与 Hub 兼容性处引用其结论。</li><li><strong>A 级 · USB-IF USB Command Verifier（USB CV）及 Chapter 9 Compliance Test：</strong>针对设备框架、描述符与标准请求的合规测试工具；用于验收清单与“以官方最新测试计划为准”的边界。工具版本与下载入口以 USB-IF 官网为准。</li><li><strong>B 级 · Linux kernel，<code>include/uapi/linux/usb/ch9.h</code> 与 <code>drivers/usb/core/</code>：</strong>Linux 内核对 USB 描述符、标准请求与枚举流程的实现；用于对照真实主机行为。内核版本会演化，具体逻辑以所用内核源码为准。</li><li><strong>B 级 · USB Implementers Forum，<em>Universal Serial Bus Device Class Definition for Human Interface Devices (HID), Version 1.11</em> 等类规范：</strong>类特定描述符的插入方式与接口类代码；本页只引用标准描述符关系，不展开 HID 报告格式，详见第 4 篇。</li><li><strong>C 级 · Jan Axelson，<em>USB Complete: The Developer&#39;s Guide</em>（Lakeview Research）：</strong>枚举流程与描述符编写的工程化讲解；用于交叉核对控制传输与常见错误模式，不替代规范原文。</li><li><strong>C 级 · USB in a NutShell（Beyond Logic）等公开技术资料：</strong>枚举步骤与描述符示例的通俗整理；与规范冲突时以 A 级规范为准。</li><li><strong>D 级 · 本页 Demo 与算例：</strong>描述符字节、56 字节配置树、<code>wTotalLength=54</code> 的故障注入与运行输出均为构造/仿真，不对应任何具体产品；端点带宽为理想调度估算，未计协议开销，不能当作实测吞吐。</li></ol><p> 边界：本页聚焦 USB 2.0 枚举、描述符、EP0 控制传输与端点能力，不展开 Type-C/PD 的 CC 协商、USB 3.x 的 SuperSpeed 链路训练、音频/视频等类协议的带宽预留细节，也不替代 USB-IF 合规测试。需要查 USB 2.0 之后的接口与供电，见<a href="/embedded/14-protocol-stacks/usb-type-c-pd.html">《USB Type-C 与 PD》</a>；需要用逻辑分析仪与抓包定位枚举之外的掉线，见<a href="/embedded/14-protocol-stacks/usb-phy-emc.html">《USB 物理层与 EMC/ESD》</a>。 </p><p> 本页核对截至 2026-12；USB 2.0 规范文本长期稳定，但 USB-IF 的合规测试工具、主机操作系统驱动与 Linux 内核实现会更新，具体以官方最新文档与所用系统版本为准。Demo 仅依赖 Python 3 标准库，已在编写环境实际运行；替换为真实设备描述符时，请保留原始抓包与解析日志以便复核。 </p>`,50)])])}const b=e(r,[["render",a]]);export{f as __pageData,b as default};
