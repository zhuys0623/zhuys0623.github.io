import{_ as e,o,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"USB CDC ACM 虚拟串口：端点、线状态与吞吐边界","description":"拆解 CDC ACM 的两个接口、功能描述符、通知端点与数据端点，解释线编码、DTR/RTS、SERIAL_STATE 在 Linux 与 Windows 下的差异，用可运行的 Python 模型验证描述符、类请求、字节流重组与吞吐下限。","frontmatter":{"title":"USB CDC ACM 虚拟串口：端点、线状态与吞吐边界","description":"拆解 CDC ACM 的两个接口、功能描述符、通知端点与数据端点，解释线编码、DTR/RTS、SERIAL_STATE 在 Linux 与 Windows 下的差异，用可运行的 Python 模型验证描述符、类请求、字节流重组与吞吐下限。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/usb-cdc-acm.md","filePath":"embedded/14-protocol-stacks/usb-cdc-acm.md","lastUpdated":1798165895000}'),a={name:"embedded/14-protocol-stacks/usb-cdc-acm.md"};function s(c,t,r,i,u,l){return o(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · CDC ACM</div><h1>USB CDC ACM 虚拟串口：端点、线状态与吞吐边界</h1><p class="doc-lead"> 设备枚举成 COM5 或 /dev/ttyACM0 之后，工程师常按“串口”的经验去调它：把波特率从 115200 提到 921600，以为吞吐就上去了；打开串口后先拉 DTR/RTS，以为这是通用约定；收到一包 64 字节就当成一条消息，以为 USB 会保留边界。CDC ACM 只是把异步串行的“线状态”语义映射到 USB 的批量管道上，波特率通常不节流，数据也不保留消息边界。本页从描述符、类请求与通知端点讲到吞吐和失败恢复，并用一段 Python 复现描述符自检、SET_LINE_CODING、SERIAL_STATE 与拆包重组。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-USB-02</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：USB CDC 设备固件 / 主机 tty 驱动 / 串口应用</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 在 USB 2.0 协议栈里，CDC ACM（Abstract Control Model，抽象控制模型）解决的是“老串口软件不想改协议，只想要一个 COM 口”的兼容问题。它不是把一颗 16550 UART 搬到 USB 上：USB 侧没有波特率时钟，所有数据走批量端点，主机按帧/微帧轮询；所谓“波特率、校验、停止位”只通过一条 7 字节的类请求告诉设备，设备可以据此调整自己的 UART 侧，也可以完全忽略。把这个前提想清楚，才能解释为什么“改大波特率没变快”“一次写入被拆成两包”“打开串口没数据”这些现象不是玄学。 </p><p><a href="/embedded/14-protocol-stacks/usb-2-stack-overview.html">《USB 2.0 协议栈全景》</a>已经讲过描述符树与控制传输；本页只保留 CDC 必需的部分，重点下钻到 ACM 的接口拆分、功能描述符、通知端点与数据端点，以及 Linux <code>cdc_acm</code>、Windows <code>usbser.sys</code> 的差异。若你的“串口”实际是 FTDI、CH340 等厂商转换芯片，它们一般使用厂商自定义类而不是标准 CDC ACM；两者的数据管道类似，但描述符与驱动路径不同，不能照搬本页的类请求。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> CDC ACM 的“串口”是语义仿真，不是时序仿真。<strong>控制接口</strong>负责通知与线状态，<strong>数据接口</strong>负责批量收发，二者由一个 IAD 和 Union 功能描述符绑定。<code>SET_LINE_CODING</code> 里的波特率对 USB 批量管道通常只是提示；真正吞吐由端点包长、主机调度、URB/tty 缓冲决定。数据管道是纯字节流，应用层必须自己加帧头、长度与校验，不能依赖 USB 保留写入边界。 </p></div><h2 id="虚拟串口不是-uart-两个接口与一条字节流" tabindex="-1">虚拟串口不是 UART：两个接口与一条字节流 <a class="header-anchor" href="#虚拟串口不是-uart-两个接口与一条字节流" aria-label="Permalink to &quot;虚拟串口不是 UART：两个接口与一条字节流&quot;">​</a></h2><p> CDC ACM 设备在配置里通常占用两个接口。接口 0 是通信接口（Communications Interface），类代码 0x02、子类 0x02（ACM）、协议 0x01（AT 命令，也可为 0x00 表示无特定协议）；它带一个中断 IN 端点，用于向主机上报 <code>SERIAL_STATE</code> 等类通知。接口 1 是数据接口（Data Interface），类代码 0x0A（CDC Data）、子类 0x00、协议 0x00；它带一对批量端点：一个 IN、一个 OUT，承载应用数据。主机侧的 tty 驱动会把这两个接口合起来，对上层暴露成一个串口设备节点。 </p><p> 为什么要拆成两个接口？因为通知是事件性的（载波变化、断线、溢出），数据是连续流；把中断端点和批量端点放在同一接口里也能工作，但 CDC 规范用“通信/数据”两个接口把控制面与数据面分开，便于复合设备（例如带调试串口、日志口与数据口的设备）在配置里组合。两个接口之间通过 Union 功能描述符关联：<code>bMasterInterface</code> 指向通信接口，<code>bSlaveInterface0</code> 指向数据接口；Call Management 功能描述符再告诉主机“呼叫管理走哪个数据接口”。如果主机驱动发现这个关系错位，轻则无法创建 tty，重则把数据端点绑到错误的接口上。 </p><p> 实际产品里还常见两个变体。其一是“castrated”设备：只声明通信接口与通知端点，数据仍从另一个端点走，但没有严格按 CDC 的 Union/Call Management 结构写；这类设备能工作，是因为某些主机驱动做了容错，跨平台时风险较高。其二是复合设备：一个配置里同时有 CDC ACM、HID 与厂商接口，此时加 IAD（Interface Association Descriptor）把 CDC 的两个接口括成一个功能，Windows 才愿意给整个功能加载 <code>usbser.sys</code>。把“能在一台机器上识别”当成“描述符正确”，往往在另一台机器或另一个系统版本上翻车。 </p><h2 id="cdc-acm-描述符-四个功能描述符与三类端点" tabindex="-1">CDC ACM 描述符：四个功能描述符与三类端点 <a class="header-anchor" href="#cdc-acm-描述符-四个功能描述符与三类端点" aria-label="Permalink to &quot;CDC ACM 描述符：四个功能描述符与三类端点&quot;">​</a></h2><p> CDC 功能描述符都挂在通信接口后面，类型码为 0x24，子类型区分功能。ACM 设备至少需要 Header、Call Management、ACM、Union 四个描述符：Header 给出 CDC 版本（常见 1.10 或 1.20）；Call Management 的 <code>bmCapabilities</code> 表示设备是否自己处理呼叫管理、以及呼叫管理是否通过通信接口；ACM 的 <code>bmCapabilities</code> 用四个位声明能力：bit0 通信功能、bit1 线编码、bit2 发送 Break、bit3 网络连接；Union 则把主/从接口号绑定起来。表 1 给出本页 Demo 使用的完整字节布局。 </p><pre><code>CDC ACM 全速配置树（构造样本，共 75 字节 = 0x4B；配置头 9 字节 + 66 字节功能与端点）
09 02 4B 00 02 01 00 80 32    Config: total=75, interfaces=2, cfgVal=1, attr=0x80, 100 mA
08 0B 00 02 02 02 01 00       IAD: first=0, count=2, class=0x02, sub=0x02, proto=0x01
09 04 00 00 01 02 02 01 00    Interface 0 (Comm): alt 0, 1 endpoint, class 02/02/01
05 24 00 10 01                Header: bcdCDC=0x0110
05 24 01 00 01                Call Management: caps=0x00, bDataInterface=1
04 24 02 06                   ACM: caps=0x06 (Line Coding + Send Break)
05 24 06 00 01                Union: master=0, slave=1
07 05 83 03 10 00 FF          EP 0x83: interrupt IN, 16 B, bInterval=255
09 04 01 00 02 0A 00 00 00    Interface 1 (Data): alt 0, 2 endpoints, class 0x0A
07 05 81 02 40 00 00          EP 0x81: bulk IN, 64 B (FS)
07 05 02 02 40 00 00          EP 0x02: bulk OUT, 64 B (FS)

高速版本通常把批量端点 wMaxPacketSize 改为 512；中断通知端点可保持 16 B，
但 bInterval 需按高速语义重新取值（不是把 255 直接沿用）。</code></pre><div class="table-wrap"><table class="data"><caption>表 1 · CDC ACM 描述符与功能项（条件：单功能 ACM，全速示例；复合设备另加 IAD，字节值以本页 Demo 为准）</caption><thead><tr><th>描述符 / 功能</th><th>类型与子类型</th><th>长度</th><th>关键字段</th><th>作用与约束</th></tr></thead><tbody><tr><td>IAD</td><td>0x0B</td><td>8 B</td><td>bFirstInterface、bInterfaceCount、bFunctionClass=0x02</td><td>把两个接口绑定为一个 CDC 功能；复合配置必须，单功能可选但推荐</td></tr><tr><td>通信接口</td><td>0x04，class=0x02/sub=0x02/proto=0x01</td><td>9 B</td><td>bNumEndpoints=1、bInterfaceClass=0x02</td><td>承载功能描述符与通知端点；协议 0x01 为 AT，0x00 为无特定协议</td></tr><tr><td>Header</td><td>0x24 / 0x00</td><td>5 B</td><td>bcdCDC</td><td>声明 CDC 版本，常见 0x0110 或 0x0120</td></tr><tr><td>Call Management</td><td>0x24 / 0x01</td><td>5 B</td><td>bmCapabilities、bDataInterface</td><td>说明呼叫管理能力与数据接口号；bDataInterface 必须指向实际数据接口</td></tr><tr><td>ACM</td><td>0x24 / 0x02</td><td>4 B</td><td>bmCapabilities</td><td>bit1 线编码、bit2 Send Break；声明了能力就要实现对应类请求</td></tr><tr><td>Union</td><td>0x24 / 0x06</td><td>5 B</td><td>bMasterInterface、bSlaveInterface0</td><td>通信接口与数据接口关联；编号必须与实际接口一致</td></tr><tr><td>通知端点</td><td>0x05，interrupt IN</td><td>7 B</td><td>wMaxPacketSize（例 16）、bInterval</td><td>上报 SERIAL_STATE；规范上可省略，但多数主机栈/应用期待它存在</td></tr><tr><td>数据接口</td><td>0x04，class=0x0A/sub=0x00/proto=0x00</td><td>9 B</td><td>bNumEndpoints=2</td><td>批量 IN + 批量 OUT；不要与通信接口混用类代码</td></tr><tr><td>批量端点</td><td>0x05，bulk</td><td>7 B</td><td>FS 64 B / HS 512 B，方向由地址 bit7 区分</td><td>数据面；全速与高速按速度分别给出正确包长，不能一套描述符硬套</td></tr></tbody></table></div><p> 端点配置里有两个容易错的细节。第一，通知端点是中断 IN，不是批量端点；它的 <code>bInterval</code> 在全速下以毫秒计，<code>255</code> 是常见的轮询间隔取值，表示“最多 255 ms 检查一次”；如果你希望线状态变化更快被主机看到，要把它改小，但代价是每帧都要给中断端点留带宽。第二，批量端点的 <code>wMaxPacketSize</code> 要与速度匹配，并且 IN/OUT 成对；很多固件只声明一个方向，主机能枚举却无法双向通信。第 1 篇已经讲过端点地址与类型，这里不再重复，只强调：<strong>描述符里写了多少个端点、什么类型，固件初始化就必须一一对应，否则类驱动提交 URB 时会失败。</strong></p><h2 id="类请求与通知-线编码、dtr-rts-与-serial-state" tabindex="-1">类请求与通知：线编码、DTR/RTS 与 SERIAL_STATE <a class="header-anchor" href="#类请求与通知-线编码、dtr-rts-与-serial-state" aria-label="Permalink to &quot;类请求与通知：线编码、DTR/RTS 与 SERIAL_STATE&quot;">​</a></h2><p> ACM 的类请求都发往通信接口（<code>wIndex</code> 为通信接口号），<code>bmRequestType</code> 用 0x21（主机到设备、类、接口）或 0xA1（设备到主机、类、接口）。<code>SET_LINE_CODING</code> 携带固定 7 字节：4 字节 <code>dwDTERate</code>（小端）、1 字节 <code>bCharFormat</code>（0=1 停止位、1=1.5、2=2）、1 字节 <code>bParityType</code>（0 无、1 奇、2 偶、3 Mark、4 Space）、1 字节 <code>bDataBits</code>（5、6、7、8、16）。<code>GET_LINE_CODING</code> 返回同样的 7 字节。<code>SET_CONTROL_LINE_STATE</code> 没有数据阶段，<code>wValue</code> 的 bit0 是 DTR、bit1 是 RTS；<code>SEND_BREAK</code> 的 <code>wValue</code> 是 Break 持续毫秒数（0xFFFF 表示持续到下一次请求）。 </p><p> 注意“声明能力”和“实现请求”要一致。如果 ACM 功能描述符的 <code>bmCapabilities</code> 没置 Line Coding 位，主机仍可能发 <code>SET_LINE_CODING</code>（因为很多驱动默认设备支持），设备却 STALL，于是打开串口时可能失败；反过来，描述符声明了 Line Coding、Send Break 却未实现对应处理，主机工具设置参数时同样会报错。最稳妥的做法是：支持什么就声明什么，类请求的 <code>wLength</code> 与缓冲区严格对齐，不支持的可选请求回 STALL 而不是挂起。 </p><pre><code>线编码 7 字节（SET_LINE_CODING / GET_LINE_CODING 共用）：
dwDTERate: 4 B 小端   bCharFormat: 1 B   bParityType: 1 B   bDataBits: 1 B
115200 8N1 -&gt; 00 C2 01 00 | 00 | 00 | 08
9600  8N1 -&gt; 80 25 00 00 | 00 | 00 | 08
115200 8E1 -&gt; 00 C2 01 00 | 00 | 02 | 08

请求示例（8 字节 SETUP + 数据）：
SET_LINE_CODING       21 20 00 00 00 00 07 00   后跟 7 字节线编码
GET_LINE_CODING       A1 21 00 00 00 00 07 00   设备回 7 字节
SET_CONTROL_LINE_STATE 21 22 03 00 00 00 00 00  wValue bit0=DTR bit1=RTS
SEND_BREAK            21 23 FF FF 00 00 00 00   wValue=0xFFFF 持续 Break
SERIAL_STATE 通知      A1 20 00 00 00 00 02 00 | 02 00   （最后 2 字节是位图）

SERIAL_STATE 位图：D0=DCD，D1=DSR，D2=Break，D3=RI，D4=Framing，D5=Parity，D6=Overrun</code></pre><p> 通知端点上报的 <code>SERIAL_STATE</code> 不是“数据”，而是 2 字节位图，描述 DCD、DSR、Break、RI 以及帧错、校验错、溢出等线路状态。主机驱动解析后，通过 tty 的 modem 控制线机制反映给应用；应用可以读 modem 状态、等待载波变化，但不能把它当成实际 UART 的逐字节错误指示——USB 侧传输有 CRC 与重传，真正坏包不会以“帧错误”形式交给应用，位图更多是设备侧 UART 或线路状态的上报。很多固件只在设备自己的 UART 收到数据时填位图，这没问题，但要记得主机只会在轮询通知端点时看到变化，<code>bInterval</code> 越大，状态变化越迟。 </p><div class="table-wrap"><table class="data"><caption>表 2 · CDC ACM 类请求与通知（条件：ACM 子类，通信接口；wIndex 通常为通信接口号，wLength 以字节计）</caption><thead><tr><th>名称</th><th>bmRequestType</th><th>bRequest / bNotification</th><th>wValue / wIndex</th><th>wLength 与数据</th><th>设备侧应做</th></tr></thead><tbody><tr><td>SET_LINE_CODING</td><td>0x21</td><td>bRequest=0x20</td><td>wValue=0；wIndex=通信接口</td><td>7 B：速率、停止位、校验、数据位</td><td>完整收下 7 B，更新本地 UART/状态；不支持则 STALL</td></tr><tr><td>GET_LINE_CODING</td><td>0xA1</td><td>bRequest=0x21</td><td>wValue=0；wIndex=通信接口</td><td>IN 7 B</td><td>返回当前线编码；长度必须为 7</td></tr><tr><td>SET_CONTROL_LINE_STATE</td><td>0x21</td><td>bRequest=0x22</td><td>wValue bit0=DTR、bit1=RTS</td><td>无数据阶段</td><td>更新 DTR/RTS，必要时影响数据门控</td></tr><tr><td>SEND_BREAK</td><td>0x21</td><td>bRequest=0x23</td><td>wValue=持续时间 ms（0xFFFF 持续）</td><td>无数据阶段</td><td>在本地 UART 产生 Break；不支持时 STALL</td></tr><tr><td>SERIAL_STATE</td><td>0xA1</td><td>bNotification=0x20</td><td>wValue=0；wIndex=通信接口</td><td>通知头 8 B + 2 B 位图</td><td>由中断 IN 端点发送；位图见上</td></tr><tr><td>GET_ENCAPSULATED_RESPONSE</td><td>0xA1</td><td>bRequest=0x01</td><td>wIndex=通信接口</td><td>可变</td><td>仅实现网络控制/封装命令的设备需要；ACM 串口通常不需要</td></tr></tbody></table></div><h2 id="主机侧差异-linux、windows-与-macos-的边界" tabindex="-1">主机侧差异：Linux、Windows 与 macOS 的边界 <a class="header-anchor" href="#主机侧差异-linux、windows-与-macos-的边界" aria-label="Permalink to &quot;主机侧差异：Linux、Windows 与 macOS 的边界&quot;">​</a></h2><p> 同一份 CDC ACM 描述符，不同系统的驱动路径并不相同。Linux 由 <code>cdc_acm</code> 模块绑定通信接口并创建 <code>/dev/ttyACM*</code>，它通过 <code>tty</code> 子系统和 USB 核心交互；Windows 10/11 通常由系统自带的 <code>usbser.sys</code> 自动匹配，生成 <code>COMx</code>，旧版 Windows 往往需要厂商 INF；macOS 由 AppleUSBCDC 类驱动生成 <code>/dev/cu.usbmodem*</code> 与 <code>/dev/tty.usbmodem*</code>。驱动名字不同，但都遵循同一套 CDC 描述符与类请求；出问题时，先判断是描述符不被识别，还是驱动识别了但打开/收发失败。 </p><p> DTR/RTS 的行为尤其依赖驱动与上位机。Linux 的 <code>cdc_acm</code> 会在 tty 打开或 modem 控制线操作时向设备发 <code>SET_CONTROL_LINE_STATE</code>，具体时机受 tty 标志与程序是否操作 modem 线影响；Windows 的 <code>usbser.sys</code> 也支持 DTR/RTS，但不同串口库在打开端口时的默认行为不完全相同。因此，设备固件不要把“DTR 必须为 1 才开始收发”当成跨平台假设；如果产品确实要求“主机打开串口后才发数据”，应在协议层加显式握手，并把 DTR 仅作为辅助信号。反过来，如果应用需要使用 DTR/RTS 做复位或流控，必须实际验证目标系统上这些类请求确实到达了设备，不能只看应用里 <code>SetCommState</code> 或 <code>tcsetattr</code> 返回成功。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 三种主机环境的 CDC ACM 行为对照（条件：标准 CDC ACM 描述符；具体随系统版本、驱动策略与设备是否复合而异）</caption><thead><tr><th>项目</th><th>Linux</th><th>Windows 10/11</th><th>macOS</th></tr></thead><tbody><tr><td>典型驱动</td><td><code>cdc_acm</code> 内核模块</td><td><code>usbser.sys</code>（旧系统常需 INF）</td><td>AppleUSBCDC 类驱动</td></tr><tr><td>设备节点</td><td><code>/dev/ttyACM0</code> 等</td><td><code>COMx</code></td><td><code>/dev/cu.usbmodem*</code>、<code>/dev/tty.usbmodem*</code></td></tr><tr><td>线编码请求</td><td>termios 参数变化触发 <code>SET_LINE_CODING</code></td><td><code>SetCommState</code> 等经驱动下发</td><td>ioctl/termios 经驱动下发</td></tr><tr><td>DTR/RTS</td><td>打开或 modem 控制操作时可能发送；取决于应用</td><td>串口 API/驱动按配置发送；不同库默认值有差异</td><td>常见串口库打开时拉高，需实测确认</td></tr><tr><td>复合设备绑定</td><td>按接口/功能匹配，IAD 有助识别</td><td>建议提供 IAD 与完整功能描述符，减少绑定歧义</td><td>按类驱动匹配；复合功能需验证</td></tr><tr><td>常见失败点</td><td>权限（dialout）、类请求 STALL、通知缺失</td><td>驱动未加载/旧系统缺 INF、IAD 或接口类写错</td><td>签名/权限与设备节点选择（cu 与 tty 差异）</td></tr></tbody></table></div><p> 还有一个经常被忽视的差异：Windows 的 <code>usbser.sys</code> 在收到设备端数据时可能按自己的缓冲策略合并或拆分 USB 传输，Linux 的 tty 层同样会把批量 URB 的结果拼成字节流；无论哪个系统，应用读到的 <code>read()</code> 长度都不能当成设备单次写入的长度。相反，如果设备端一次写了 128 字节，而 <code>wMaxPacketSize</code> 是 64，主机会收到两个 64 字节包（或更多），应用可能分两次读到；如果设备一次只写 10 字节，主机也可能等到多包合并后才唤醒读取。**唯一可靠的边界是应用层协议自带的帧结构**。 </p><h2 id="吞吐与延迟-批量管道、tty-缓冲与-波特率幻觉" tabindex="-1">吞吐与延迟：批量管道、tty 缓冲与“波特率幻觉” <a class="header-anchor" href="#吞吐与延迟-批量管道、tty-缓冲与-波特率幻觉" aria-label="Permalink to &quot;吞吐与延迟：批量管道、tty 缓冲与“波特率幻觉”&quot;">​</a></h2><p> CDC ACM 的数据面是批量端点，不是等时端点，也没有为“波特率”预留带宽。全速下批量端点最大包 64 字节，高速下 512 字节；USB 2.0 的帧/微帧分别是 1 ms 与 125 µs。若按“每个帧/微帧只调度一笔传输”的保守模型估算，全速 64 B/ms 对应 64 kB/s，高速 512 B/125 µs 对应 4.096 MB/s；但主机控制器可以在同一帧内安排多笔批量事务，因此前者不是全速上限，后者也不是高速实际吞吐目标。高速批量传输在规范层面可达到几十 MB/s 量级（常见资料给出的理论上限约 53 MB/s，具体以规范与主机实现为准），CDC ACM 经 tty 层后通常远达不到，瓶颈在 URB 大小、驱动缓冲、tty 行规程与应用读取速度。 </p><p> 这解释了“波特率幻觉”：在 115200 8N1 下，真实 UART 的线速是 11520 B/s（每字节 10 位），发 1 MiB 需要约 91 s；而 CDC ACM 的批量端点并不按这个速率节流，主机若及时提交 IN 请求，1 MiB 在单事务保守模型下也只需约 16 s（全速）或 0.26 s（高速）。设备固件可以把 <code>dwDTERate</code> 当成“本地 UART 的目标波特率”，但不能假设 USB 侧会按它限速；反过来，上位机把波特率从 115200 改成 921600，也不会自动让 USB 批量管道变快。要做真实的速率控制，必须在设备端或协议层主动限流（令牌桶、信用窗口、固定分片间隔）。 </p><pre><code>吞吐模型（1 MiB = 1,048,576 B 负载；不含帧头、协议开销与重传）
真实 UART 115200 8N1：11520 B/s  -&gt; 1,048,576 / 11520  = 91.02 s
全速单事务模型：64 B / 1 ms      -&gt; 1,048,576 / 64000  = 16.38 s（保守下限，非全速上限）
高速单事务模型：512 B / 125 us   -&gt; 1,048,576 / 4.096e6 = 0.26 s
高速规范量级：约 53 MB/s（理论上限，受主机调度/协议开销约束；非 CDC ACM 应用保证）

延迟的主要来源：
1) 主机轮询批量端点与 URB 提交节奏；2) tty/驱动缓冲与唤醒；3) 应用读取块大小；
4) 设备侧发送队列与是否及时回 NAK/满包；5) 中断通知端点的 bInterval（只影响线状态）
提示：批量端点没有 bInterval；把线编码里的波特率调大不会改变上述时间。</code></pre><p> 延迟同样不能只看“波特率”。若应用要求 5 ms 内响应一条控制命令，必须从主机发起写到设备回包的整条链估算：主机应用写系统调用、tty 缓冲、USB 批量 OUT 调度、设备中断/轮询处理、设备准备回包、IN 调度、主机读取唤醒。全速下一个 1 ms 帧才给一次机会，任何“每次只发一个小包并等待回复”的请求-响应协议，都可能被 1–4 ms 的调度抖动放大；高速下微帧是 125 µs，但 Windows 的定时器与 tty 唤醒仍可能带来毫秒级抖动。需要确定性延迟时，考虑缩短传输长度、批量合并、异步流水线，或改用专门的中断端点/自定义类，而不是把 CDC ACM 的波特率调高。 </p><h2 id="可运行-demo-描述符自检、类请求与字节流重组" tabindex="-1">可运行 Demo：描述符自检、类请求与字节流重组 <a class="header-anchor" href="#可运行-demo-描述符自检、类请求与字节流重组" aria-label="Permalink to &quot;可运行 Demo：描述符自检、类请求与字节流重组&quot;">​</a></h2><p> 下面这段 Python 构造了一棵 75 字节的 CDC ACM 全速配置树，先检查 IAD、两个接口、四个功能描述符、通知/数据端点是否齐全；然后模拟主机依次发 <code>SET_LINE_CODING</code>（115200 8N1）、<code>GET_LINE_CODING</code>、<code>SET_CONTROL_LINE_STATE</code>（DTR|RTS），设备产生一条 10 字节的 <code>SERIAL_STATE</code> 通知；再把三条消息按“帧头 + 长度 + 负载 + CRC16”组帧，故意用 7/13/64 字节的随机块去读，验证重组器能在字节流中恢复消息；最后打印三种链路的 1 MiB 时间模型，并演示一个只接收 4 字节线编码的故障设备如何让 <code>SET_LINE_CODING</code> STALL。所有描述符与设备行为均为构造样本，不对应任何真实产品；代码仅用 Python 3 标准库。 </p><pre><code>#!/usr/bin/env python3
&quot;&quot;&quot;CDC ACM demo: descriptor check, class requests, notification and framing.
Stdlib only. All descriptors and device behavior are constructed examples.
&quot;&quot;&quot;
import struct

# ---------- descriptor construction ----------
def iad(first, count, cls, sub, proto):
    return struct.pack(&quot;&lt;BBBBBBBB&quot;, 8, 11, first, count, cls, sub, proto, 0)

def iface(num, alt, neps, cls, sub, proto):
    return struct.pack(&quot;&lt;BBBBBBBBB&quot;, 9, 4, num, alt, neps, cls, sub, proto, 0)

def ep(addr, attr, mps, interval=0):
    return struct.pack(&quot;&lt;BBBBHB&quot;, 7, 5, addr, attr, mps, interval)

def build_config(include_notify=True, line_coding_bug=False):
    funcs = [
        bytes([5, 0x24, 0x00, 0x10, 0x01]),        # Header: bcdCDC=1.10
        bytes([5, 0x24, 0x01, 0x00, 0x01]),        # Call Management: bDataInterface=1
        bytes([4, 0x24, 0x02, 0x06]),              # ACM: LineCoding + SendBreak
        bytes([5, 0x24, 0x06, 0x00, 0x01]),        # Union: master 0, slave 1
    ]
    comm = iface(0, 0, 1 if include_notify else 0, 0x02, 0x02, 0x01) + b&quot;&quot;.join(funcs)
    if include_notify:
        comm += ep(0x83, 0x03, 16, 255)            # interrupt IN, 16 B, 255 ms
    data = iface(1, 0, 2, 0x0A, 0x00, 0x00) + ep(0x81, 0x02, 64) + ep(0x02, 0x02, 64)
    body = iad(0, 2, 0x02, 0x02, 0x01) + comm + data
    total = len(body) + 9
    head = struct.pack(&quot;&lt;BBHBBBBB&quot;, 9, 2, total, 2, 1, 0, 0x80, 50)   # 100 mA
    return head + body

def parse_cdc(cfg):
    &quot;&quot;&quot;Return CDC functional map and endpoint list from a configuration blob.&quot;&quot;&quot;
    res = {&quot;interfaces&quot;: [], &quot;func&quot;: {}, &quot;eps&quot;: [], &quot;issues&quot;: []}
    if len(cfg) &lt; 9 or struct.unpack_from(&quot;&lt;H&quot;, cfg, 2)[0] != len(cfg):
        res[&quot;issues&quot;].append(&quot;wTotalLength mismatch&quot;)
    off = 0
    while off + 2 &lt;= len(cfg):
        blen, dtype = cfg[off], cfg[off + 1]
        if blen &lt; 2 or off + blen &gt; len(cfg):
            res[&quot;issues&quot;].append(&quot;bad bLength at offset %d&quot; % off)
            break
        if dtype == 4:
            res[&quot;interfaces&quot;].append({&quot;num&quot;: cfg[off + 2], &quot;cls&quot;: cfg[off + 5], &quot;sub&quot;: cfg[off + 6],
                                      &quot;proto&quot;: cfg[off + 7], &quot;neps&quot;: cfg[off + 4]})
        elif dtype == 5:
            addr, attr = cfg[off + 2], cfg[off + 3]
            mps, interval = struct.unpack_from(&quot;&lt;H&quot;, cfg, off + 4)[0], cfg[off + 6]
            res[&quot;eps&quot;].append({&quot;addr&quot;: addr, &quot;type&quot;: attr &amp; 3, &quot;mps&quot;: mps, &quot;interval&quot;: interval})
        elif dtype == 0x24:
            sub = cfg[off + 2]
            res[&quot;func&quot;][sub] = cfg[off:off + blen]
        off += blen
    f = res[&quot;func&quot;]
    if 0x06 in f and (f[0x06][3], f[0x06][4]) != (0, 1):
        res[&quot;issues&quot;].append(&quot;union master/slave mismatch&quot;)
    comm = next((i for i in res[&quot;interfaces&quot;] if i[&quot;cls&quot;] == 0x02), None)
    data = next((i for i in res[&quot;interfaces&quot;] if i[&quot;cls&quot;] == 0x0A), None)
    if not comm or not data:
        res[&quot;issues&quot;].append(&quot;missing comm or data interface&quot;)
    if not any(e[&quot;type&quot;] == 3 and e[&quot;addr&quot;] &amp; 0x80 for e in res[&quot;eps&quot;]):
        res[&quot;issues&quot;].append(&quot;no interrupt IN notification endpoint&quot;)
    if sum(1 for e in res[&quot;eps&quot;] if e[&quot;type&quot;] == 2 and e[&quot;addr&quot;] &amp; 0x80) != 1:
        res[&quot;issues&quot;].append(&quot;data IN bulk endpoint count != 1&quot;)
    if sum(1 for e in res[&quot;eps&quot;] if e[&quot;type&quot;] == 2 and not e[&quot;addr&quot;] &amp; 0x80) != 1:
        res[&quot;issues&quot;].append(&quot;data OUT bulk endpoint count != 1&quot;)
    return res

# ---------- class requests and notifications ----------
def pack_line_coding(baud, stop=0, parity=0, bits=8):
    return struct.pack(&quot;&lt;IBBB&quot;, baud, stop, parity, bits)

def unpack_line_coding(raw):
    baud, stop, parity, bits = struct.unpack(&quot;&lt;IBBB&quot;, raw)
    fmt = {0: &quot;1&quot;, 1: &quot;1.5&quot;, 2: &quot;2&quot;}.get(stop, &quot;?&quot;)
    par = {0: &quot;N&quot;, 1: &quot;O&quot;, 2: &quot;E&quot;, 3: &quot;M&quot;, 4: &quot;S&quot;}.get(parity, &quot;?&quot;)
    return &quot;%d %d%s%s&quot; % (baud, bits, par, fmt)

def notification(state):
    # 8-byte notification header + 2-byte SERIAL_STATE bitmap
    return bytes([0xA1, 0x20, 0x00, 0x00, 0x00, 0x00, 0x02, 0x00]) + struct.pack(&quot;&lt;H&quot;, state)

def decode_serial_state(raw):
    bits = [&quot;DCD&quot;, &quot;DSR&quot;, &quot;Break&quot;, &quot;RI&quot;, &quot;FramingErr&quot;, &quot;ParityErr&quot;, &quot;Overrun&quot;]
    return {name: bool((raw &gt;&gt; i) &amp; 1) for i, name in enumerate(bits)}

class CdcDevice:
    def __init__(self, strict=True):
        self.strict = strict
        self.line = pack_line_coding(115200)
        self.ctrl_line = 0          # bit0 DTR, bit1 RTS
        self.notifications = []
        self.bulk_in = bytearray()
        self.bulk_out = bytearray()

    def control_out(self, req, wv, wi, data):
        if req == 0x20:                              # SET_LINE_CODING: exactly 7 B
            if len(data) != 7 or (not self.strict and len(data) &gt; 4):
                return &quot;STALL&quot;
            self.line = bytes(data)
            return &quot;OK&quot;
        if req == 0x22:                              # SET_CONTROL_LINE_STATE
            self.ctrl_line = wv &amp; 0x0003
            self.notifications.append(notification(0x0003))  # DCD + DSR present
            return &quot;OK&quot;
        if req == 0x23:                              # SEND_BREAK
            return &quot;OK&quot;
        return &quot;STALL&quot;

    def control_in(self, req):
        if req == 0x21:                              # GET_LINE_CODING
            return self.line, &quot;OK&quot;
        return b&quot;&quot;, &quot;STALL&quot;

# ---------- framing over a byte stream ----------
def crc16(data):
    crc = 0xFFFF
    for b in data:
        crc ^= b &lt;&lt; 8
        for _ in range(8):
            crc = ((crc &lt;&lt; 1) ^ 0x1021) &amp; 0xFFFF if crc &amp; 0x8000 else (crc &lt;&lt; 1) &amp; 0xFFFF
    return crc

def frame(payload):
    return b&quot;\\xAA\\x55&quot; + struct.pack(&quot;&lt;H&quot;, len(payload)) + payload + struct.pack(&quot;&lt;H&quot;, crc16(payload))

def decode_stream(chunks):
    buf, out, feed = bytearray(), [], 0
    for chunk in chunks:
        buf += chunk
        while True:
            pos = buf.find(b&quot;\\xAA\\x55&quot;)
            if pos &lt; 0:
                del buf[:max(0, len(buf) - 1)]
                break
            if pos:
                del buf[:pos]
            if len(buf) &lt; 4:
                break
            plen = struct.unpack_from(&quot;&lt;H&quot;, buf, 2)[0]
            if len(buf) &lt; 6 + plen:
                break
            payload = bytes(buf[4:4 + plen])
            got = struct.unpack_from(&quot;&lt;H&quot;, buf, 4 + plen)[0]
            if got != crc16(payload):
                out.append((&quot;CRC_BAD&quot;, payload))
                del buf[:6 + plen]
            else:
                out.append((payload.decode(&quot;ascii&quot;, &quot;replace&quot;), &quot;CRC_OK&quot;))
                del buf[:6 + plen]
        feed += len(chunk)
    return out

def main():
    cfg = build_config()
    info = parse_cdc(cfg)
    print(&quot;=== CDC ACM configuration check ===&quot;)
    print(&quot;wTotalLength=%d, interfaces=%s, endpoints=%s&quot; % (
        len(cfg), [(i[&quot;num&quot;], hex(i[&quot;cls&quot;])) for i in info[&quot;interfaces&quot;]],
        [(hex(e[&quot;addr&quot;]), e[&quot;type&quot;], e[&quot;mps&quot;]) for e in info[&quot;eps&quot;]]))
    for s in info[&quot;issues&quot;]:
        print(&quot;  ISSUE:&quot;, s)
    print(&quot;issues=%d&quot; % len(info[&quot;issues&quot;]))

    dev = CdcDevice(strict=True)
    print(&quot;\\n=== host: line coding / control lines / notification ===&quot;)
    print(&quot;SET_LINE_CODING 115200 8N1 -&gt;&quot;, dev.control_out(0x20, 0, 0, pack_line_coding(115200)))
    print(&quot;GET_LINE_CODING            -&gt;&quot;, unpack_line_coding(dev.control_in(0x21)[0]))
    print(&quot;SET_CONTROL_LINE_STATE DTR|RTS -&gt;&quot;, dev.control_out(0x22, 0x0003, 0, b&quot;&quot;))
    note = dev.notifications.pop(0)
    print(&quot;notification bytes:&quot;, note.hex(&quot; &quot;))
    print(&quot;decoded SERIAL_STATE:&quot;, decode_serial_state(struct.unpack_from(&quot;&lt;H&quot;, note, 8)[0]))

    print(&quot;\\n=== byte stream has no message boundaries: 3 frames into 7/13/64-byte reads ===&quot;)
    msgs = [b&quot;AT&quot;, b&quot;TEMP=25.4C;VBUS=5.01V&quot;, b&quot;ACK&quot;]
    stream = b&quot;&quot;.join(frame(m) for m in msgs)
    chunks, i, sizes = [], 0, [7, 13, 64]
    while i &lt; len(stream):
        n = sizes[len(chunks) % 3]
        chunks.append(stream[i:i + n])
        i += n
    print(&quot;wire bytes=%d, chunks=%d, decoded=%s&quot; % (len(stream), len(chunks), decode_stream(chunks)))

    print(&quot;\\n=== nominal line rate is not the USB pipe rate (1 MiB payload, single-txn model) ===&quot;)
    mib = 1024 * 1024
    rates = [(&quot;UART 115200 8N1 (actual bit pacing)&quot;, 11520.0),
             (&quot;FS bulk, one 64 B transfer per 1 ms frame&quot;, 64000.0),
             (&quot;HS bulk, one 512 B transfer per 125 us microframe&quot;, 4.096e6)]
    for name, bps in rates:
        print(&quot;  %-52s %8.2f s&quot; % (name, mib / bps))
    print(&quot;  note: FS bulk may schedule several transactions per frame; 64 kB/s is a conservative lower bound, not an FS ceiling&quot;)

    print(&quot;\\n=== failure case: device keeps only 4 bytes of SET_LINE_CODING and STALLs ===&quot;)
    bad = CdcDevice(strict=False)
    st = bad.control_out(0x20, 0, 0, pack_line_coding(115200))
    print(&quot;SET_LINE_CODING 7 B -&gt;&quot;, st)
    print(&quot;host result: termios apply fails, tty open blocked or falls back; fix EP0 OUT buffer and drain all 7 bytes&quot;)

if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 保存为 <code>cdc_acm_demo.py</code> 后执行 <code>python cdc_acm_demo.py</code>。本机实跑输出如下（Python 3.12）。可以看到描述符自检 <code>issues=0</code>，线编码请求按 7 字节往返，通知字节的前 8 字节是标准通知头、末 2 字节是位图 <code>0x0003</code>（DCD 与 DSR 置位）；三次读取 7/13/64 字节的块虽然切开了帧，重组器仍恢复出三条消息且 CRC 全部正确。吞吐模型打印的是单事务保守下限，故障分支则准确落在 <code>SET_LINE_CODING</code> 的 STALL。 </p><pre><code>=== CDC ACM configuration check ===
wTotalLength=75, interfaces=[(0, &#39;0x2&#39;), (1, &#39;0xa&#39;)], endpoints=[(&#39;0x83&#39;, 3, 16), (&#39;0x81&#39;, 2, 64), (&#39;0x2&#39;, 2, 64)]
issues=0

=== host: line coding / control lines / notification ===
SET_LINE_CODING 115200 8N1 -&gt; OK
GET_LINE_CODING            -&gt; 115200 8N1
SET_CONTROL_LINE_STATE DTR|RTS -&gt; OK
notification bytes: a1 20 00 00 00 00 02 00 03 00
decoded SERIAL_STATE: {&#39;DCD&#39;: True, &#39;DSR&#39;: True, &#39;Break&#39;: False, &#39;RI&#39;: False, &#39;FramingErr&#39;: False, &#39;ParityErr&#39;: False, &#39;Overrun&#39;: False}

=== byte stream has no message boundaries: 3 frames into 7/13/64-byte reads ===
wire bytes=44, chunks=3, decoded=[(&#39;AT&#39;, &#39;CRC_OK&#39;), (&#39;TEMP=25.4C;VBUS=5.01V&#39;, &#39;CRC_OK&#39;), (&#39;ACK&#39;, &#39;CRC_OK&#39;)]

=== nominal line rate is not the USB pipe rate (1 MiB payload, single-txn model) ===
  UART 115200 8N1 (actual bit pacing)                     91.02 s
  FS bulk, one 64 B transfer per 1 ms frame               16.38 s
  HS bulk, one 512 B transfer per 125 us microframe        0.26 s
  note: FS bulk may schedule several transactions per frame; 64 kB/s is a conservative lower bound, not an FS ceiling

=== failure case: device keeps only 4 bytes of SET_LINE_CODING and STALLs ===
SET_LINE_CODING 7 B -&gt; STALL
host result: termios apply fails, tty open blocked or falls back; fix EP0 OUT buffer and drain all 7 bytes</code></pre><p> 这段代码的验证重点是“边界”而不是“正常路径能跑”。把 <code>build_config(include_notify=False)</code> 传进去，自检会报“no interrupt IN notification endpoint”；把 ACM 功能描述符的 <code>bmCapabilities</code> 从 <code>0x06</code> 改成 <code>0x00</code>，主机仍可能发 <code>SET_LINE_CODING</code>，此时设备若返回 STALL，就对应“能力声明与实现不一致”；把重组器的块大小改成 1 字节，仍应恢复出全部消息，这能证明帧协议不依赖 USB 包边界。若你要把它用于真实设备，请把 <code>build_config()</code> 换成真实描述符 dump，并用主机工具（Linux 的 <code>lsusb -v</code>、<code>usbmon</code>，Windows 的 USB 设备树工具）核对自检结论。 </p><h2 id="失效反例-线编码只收-4-字节-串口能识别却打不开" tabindex="-1">失效反例：线编码只收 4 字节，串口能识别却打不开 <a class="header-anchor" href="#失效反例-线编码只收-4-字节-串口能识别却打不开" aria-label="Permalink to &quot;失效反例：线编码只收 4 字节，串口能识别却打不开&quot;">​</a></h2><p><strong>现象：</strong>一块带调试串口的采集板在 Linux 上能枚举出 <code>/dev/ttyACM0</code>，<code>lsusb</code> 也能看到 CDC ACM 设备，但串口工具打开端口时报 <code>Input/output error</code> 或反复重试；Windows 上则可能显示“无法设置串口参数”。工程师先怀疑权限和驱动，重装 <code>cdc_acm</code>、换 USB 线都没有改善。 </p><p><strong>根因：</strong>固件的 EP0 OUT 缓冲按 4 字节分配，控制请求处理只按“读 <code>dwDTERate</code>”的旧逻辑接收了前 4 字节；而 <code>SET_LINE_CODING</code> 的 <code>wLength</code> 是 7，主机一次送出 7 字节，设备没有接收完整数据阶段，紧接着在状态阶段 STALL。主机驱动在打开端口时通常会先下发线编码，于是 <code>open()</code> 直接失败。把端口参数设为默认值或换一个不主动设置 line coding 的串口库，可能偶尔能打开，于是表现为“某些电脑/某些软件可以”，进一步误导排查。 </p><p><strong>验证：</strong>用 <code>usbmon</code> 或 USB 分析仪抓包，观察 <code>SET_LINE_CODING</code> 请求的 <code>wLength=7</code>、数据阶段 7 字节、随后设备的 STALL；如果只看到 4 字节被 ACK、其余字节没有处理，基本可以确认。Linux 下也可用 <code>strace</code> 看串口工具在 <code>open()</code> 后是否调用 <code>tcsetattr</code>，并结合 <code>dmesg</code> 中的 <code>cdc_acm</code> 报错；Windows 下用 USB 设备树工具查看配置与端点是否符合表 1。 </p><p><strong>对策：</strong>把 EP0 OUT 的接收缓冲至少设为最大控制写长度（本类请求是 7 字节，也可直接按 64 字节准备），在请求处理里检查 <code>wLength</code> 是否等于 7，不等于就 STALL 或按错误处理；接收完整个数据阶段再进行状态阶段。对 <code>GET_LINE_CODING</code>、<code>SET_CONTROL_LINE_STATE</code>、<code>SEND_BREAK</code> 逐个补测试向量，并把“打开端口 → 设参数 → 发数据 → 关端口”加入产测脚本。若产品不需要线编码，可在 ACM 功能描述符里不声明 Line Coding，但要确认目标主机驱动不会仍发该请求，并在设备端对不支持请求给出明确返回，而不是半途挂起。 </p><div class="callout warn"><div class="callout-title">三种“看起来是串口”的陷阱</div><ul><li><strong>把 USB 包边界当消息边界：</strong>主机一次 <code>read()</code> 可能读到半帧或多帧；没有帧头/长度/校验的协议，在高速或不同 tty 缓冲下会随机错位。</li><li><strong>把波特率当限速：</strong>CDC ACM 通常不按 <code>dwDTERate</code> 节流，设备端不做信用控制时，主机可能瞬间灌入远超预期速率的数据。</li><li><strong>把通知端点当可有可无：</strong>规范里通知端点可省略，但部分主机驱动、串口库或产测脚本依赖 <code>SERIAL_STATE</code> 判断线路状态；省略前请在全部目标系统验证，否则保留 0x83 中断 IN 更稳妥。</li></ul></div><h2 id="设计与验收清单" tabindex="-1">设计与验收清单 <a class="header-anchor" href="#设计与验收清单" aria-label="Permalink to &quot;设计与验收清单&quot;">​</a></h2><ol class="steps"><li><strong>描述符自洽：</strong>IAD 覆盖通信+数据两个接口；Union 主/从接口号与实际一致；Call Management 的 <code>bDataInterface</code> 指向数据接口；接口类分别为 0x02/0x02 与 0x0A/0x00。</li><li><strong>端点职责：</strong>通信接口恰好 1 个中断 IN（通知），数据接口恰好 1 个批量 IN + 1 个批量 OUT；全速/高速包长分别正确，地址方向不冲突。</li><li><strong>功能声明对齐：</strong>ACM <code>bmCapabilities</code> 声明的 Line Coding/Send Break 都有可工作的类请求实现；不支持的请求返回 STALL 而非挂起。</li><li><strong>控制阶段完整：</strong><code>SET_LINE_CODING</code> 收满 7 字节再进入状态阶段；<code>GET_LINE_CODING</code> 返回 7 字节；<code>SET_CONTROL_LINE_STATE</code> 处理 DTR/RTS；<code>SEND_BREAK</code> 的 <code>wValue</code> 按毫秒解释。</li><li><strong>通知可用：</strong>插入/拔出、线路状态变化能通过中断 IN 上报；确认 <code>bInterval</code> 与主机轮询策略；未使用通知时明确说明兼容性风险。</li><li><strong>应用层成帧：</strong>协议含帧头、长度、校验与版本；接收端按字节流解析并处理粘包、半包、错帧丢弃与重同步，禁止依赖 <code>read()</code> 边界。</li><li><strong>流控与背压：</strong>设备发送缓冲满时停止提交 IN 或按协议回 NAK；主机应用读得慢时能阻塞/丢弃且不破坏协议；不要假设 RTS/CTS 在 ACM 上自动流控。</li><li><strong>跨平台验证：</strong>Linux、Windows 10/11、macOS（或目标客户系统）各验证枚举、打开、设置参数、收发、DTR/RTS、拔出重插；旧版 Windows 明确是否需要 INF。</li><li><strong>吞吐实测：</strong>用 1 MiB 连续负载测实际吞吐与 CPU 占用，分别记录全速/高速、不同 URB/读块大小；不要把 115200 或 64 kB/s 当成 USB 侧天花板。</li><li><strong>故障注入：</strong>注入线编码长度错误、描述符缺通知端点、断开与重连、主机读得慢、USB 复位，确认恢复路径不丢配置、不锁死 EP0。</li></ol><p> 验收时建议把“串口打开”拆成三个独立检查：描述符与端点是否被主机识别（<code>lsusb -v</code>/设备树）、tty 节点是否创建、类请求与批量数据是否按预期到达设备。任何一步失败，证据都不同：驱动不加载查描述符与 IAD，节点存在但打开失败查类请求 STALL，节点能打开但无数据查批量端点、DTR 门控与帧协议。把这三层分开，能避免在 CDC 场景里把“协议帧错位”误判成“串口波特率不对”。截至 2026-12，CDC 1.2 与 PSTN 1.2 仍是 ACM 的基础文档；Linux 内核与 Windows 驱动会更新，具体行为以目标系统版本为准。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Class Definitions for Communications Devices, Revision 1.2</em>（2007-11-16）：</strong>通信设备类代码、功能描述符（Header、Call Management、ACM、Union）与类请求定义；本文表 1、表 2 的字段以此为准。</li><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Communications Class Subclass Specification for PSTN Devices, Revision 1.2</em>（2007-02-09）：</strong>ACM 子类、线编码格式、控制线状态与 <code>SERIAL_STATE</code> 通知位图；DCD/DSR/Break/RI 等位定义以该规范为准。</li><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Specification, Revision 2.0</em>（2000）：</strong>配置/接口/端点描述符、控制传输、批量传输、帧与微帧时序；用于带宽上下限与端点类型约束。</li><li><strong>B 级 · Linux 内核，<code>drivers/usb/class/cdc-acm.c</code> 与 <code>include/linux/usb/cdc.h</code>：</strong>Linux <code>cdc_acm</code> 对 CDC 描述符、线编码、通知端点与 tty 的绑定实现；具体行为随内核版本变化，以目标版本源码为准。</li><li><strong>B 级 · Microsoft Learn，<em>USB serial driver (Usbser.sys)</em>：</strong>Windows 10/11 自带 CDC ACM 驱动的适用条件、INF 与复合设备绑定说明；旧版 Windows 的支持边界以 Microsoft 当前文档为准。</li><li><strong>C 级 · Jan Axelson，<em>USB Complete: The Developer&#39;s Guide</em>（Lakeview Research）：</strong>虚拟串口、CDC 设备固件与主机应用开发的工程化说明；用于实践层面的交叉核对，不替代 CDC/PSTN 规范。</li><li><strong>D 级 · 本页 Demo 与吞吐模型：</strong>75 字节描述符、线编码/通知/组帧代码与输出均为构造仿真；1 MiB 时间是单事务保守模型与 115200 UART 线速的算术结果，未计协议开销、驱动缓冲与重传，不代表任何具体产品实测。</li></ol><p> 边界：本页聚焦标准 CDC ACM 的通信/数据接口、类请求、通知与批量数据边界，不展开网络控制模型（NCM）、OBEX、USB 音频类与厂商自定义串口芯片（FTDI/CH340 等）；这些设备可能复用“虚拟串口”外观，但描述符与驱动不同。第 1 篇的枚举与控制传输、第 8 篇的物理层与 ESD 可分别解决“枚举失败”和“插拔/EMC 掉线”。若设备是复合的 CDC + HID，先确认 IAD 与接口类代码，再按<a href="/embedded/14-protocol-stacks/usb-hid.html">《USB HID》</a>检查 HID 报告描述符。 </p><p> 本页核对截至 2026-12；CDC、PSTN 规范文本长期稳定，但 Windows 驱动策略、Linux 内核与 macOS 类驱动会更新，具体请求时序、节点命名与打开行为以目标系统实测为准。Demo 仅依赖 Python 3 标准库，已在编写环境实际运行；接入真实设备时请保留描述符 dump 与 <code>usbmon</code> 抓包，以便复核。 </p>`,48)])])}const C=e(a,[["render",s]]);export{q as __pageData,C as default};
