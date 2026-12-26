import{_ as e,o,c as d,a6 as s}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"USB Host/OTG 与 Hub：主机栈、枚举与类驱动","description":"比较 USB 设备栈与主机栈的职责，拆解 HCD、USB 核心、Hub 端口状态机、TT 与地址分配，以及 OTG 的 ID、SRP/HNP 角色切换，并用可运行的 Python 枚举 Hub 树、验证 500 mA 预算与 OTG 主机迁移。","frontmatter":{"title":"USB Host/OTG 与 Hub：主机栈、枚举与类驱动","description":"比较 USB 设备栈与主机栈的职责，拆解 HCD、USB 核心、Hub 端口状态机、TT 与地址分配，以及 OTG 的 ID、SRP/HNP 角色切换，并用可运行的 Python 枚举 Hub 树、验证 500 mA 预算与 OTG 主机迁移。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/usb-host-otg.md","filePath":"embedded/14-protocol-stacks/usb-host-otg.md","lastUpdated":1798165895000}'),r={name:"embedded/14-protocol-stacks/usb-host-otg.md"};function n(u,t,a,l,c,i){return o(),d("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · USB Host / OTG / Hub</div><h1>USB Host/OTG 与 Hub：主机栈、枚举与类驱动</h1><p class="doc-lead"> 很多嵌入式工程师熟悉“把设备做出来”，却很少从主机一侧看 USB：为什么同一块板子直插电脑能工作，接在一个扩展坞上就时好时坏？为什么 OTG 口既能接 U 盘又能被电脑识别，角色切换却偶尔失灵？为什么两个全速设备共用一个高速 Hub，带宽和延迟会互相拖累？本页从主机控制器、USB 核心、Hub 驱动与类驱动讲起，落到端口状态机、地址分配、TT 与 OTG 角色切换，并用一段 Python 枚举一棵带 Hub 的拓扑、核算 500 mA 预算与 OTG 的 HNP/SRP 过程。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-USB-06</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：USB 主机驱动 / Hub / OTG 双角色设备 / 系统集成</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> USB 是一个严格的主从总线：设备只能响应主机发起的令牌与请求，不能自己决定何时发数据；主机控制器（Host Controller）负责调度总线、提供帧/微帧定时、管理端口电源与错误重试。主机侧的“USB 栈”因此比设备侧多了一层：HCD 驱动、USB 核心、Hub 驱动、类驱动以及电源管理。嵌入式产品做 USB Host，通常不是在写应用，而是在配置一颗 OTG 控制器、接上 Hub 与类驱动，并处理枚举、供电和角色切换；做 OTG 双角色，还要在 A-device/B-device、SRP、HNP 之间来回切换。 </p><p> 前五篇分别讲了设备侧的枚举、CDC、MSC、HID 与 DFU；<a href="/embedded/14-protocol-stacks/usb-2-stack-overview.html">《USB 2.0 协议栈全景》</a>里的控制传输与描述符树仍是主机枚举的基础。本页翻到主机一侧：先分清 Host/Device 两种栈的职责，再看主机控制器与 Hub 如何把一棵设备树枚举出来，最后讨论 OTG 与供电边界。Type-C/PD 用 CC 线取代 OTG 的 ID 引脚，用 PD 协商电压电流，见<a href="/embedded/14-protocol-stacks/usb-type-c-pd.html">《USB Type-C 与 PD》</a>；设备侧的类协议见第 2–5 篇。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 主机不是“把 D+/D− 接上就能读设备”，它要由 HCD 调度、USB 核心分配地址、Hub 驱动复位端口、类驱动按接口匹配，任何一环失败设备都不会出现或不会工作。<strong>Hub 是带状态机的 USB 设备</strong>：端口连接、复位、使能、变化位与 Hub 描述符都要按类请求处理；<strong>TT 是高速 Hub 上全速/低速设备的带宽瓶颈</strong>；<strong>OTG 的 A/B 角色由 ID 引脚决定</strong>，SRP 负责请求 VBUS，HNP 负责在 A 的许可下把主机角色临时让给 B。功率、地址与带宽要按整棵树算，不能只看单个设备。 </p></div><h2 id="两端职责-device-栈与-host-栈的分界" tabindex="-1">两端职责：Device 栈与 Host 栈的分界 <a class="header-anchor" href="#两端职责-device-栈与-host-栈的分界" aria-label="Permalink to &quot;两端职责：Device 栈与 Host 栈的分界&quot;">​</a></h2><p> 设备栈的职责是“被枚举、被配置、按类协议响应”：它控制 D+ 上拉或高速 chirp、实现 EP0 控制传输、提供描述符、实现类端点与请求，最后由应用消费数据。主机栈的职责是“发现、供电、分配地址、选择配置、绑定驱动、调度传输”：HCD 驱动直接操作主机控制器寄存器与 DMA 链表/环，完成帧调度与错误重试；USB 核心（Linux 的 <code>usbcore</code>、Windows 的 USB 核心驱动）管理设备对象、地址、配置与接口；Hub 驱动处理根 Hub 与外部 Hub 的端口状态变化；类驱动（<code>usbhid</code>、<code>usb-storage</code>、<code>cdc_acm</code> 等）按接口类/VID/PID 绑定。设备侧看似“主机全包”，主机侧则要主动完成每一步，失败点更多。 </p><p> 这也解释了为什么“设备插到电脑能用”不等于“能接到自己的主机板”：PC 的主机栈经历了大量兼容性测试，Hub、类驱动、电源管理都成熟；自研 MCU/SoC 主机可能只实现 HCD 与少量类驱动，Hub 端口状态、TT、供电或 OTG 角色处理稍有缺口，就表现为“U 盘不认”“键盘偶发掉线”“接 Hub 后枚举失败”。调试时应先用 <code>lsusb -t</code> 或 USB 树工具看清主机看到了什么，再对照设备侧抓包。 </p><pre><code>USB 主机栈（自底向上）：
  硬件    Host Controller（UHCI / OHCI / EHCI / xHCI 或 MCU OTG 控制器）+ Root Hub + VBUS 开关
    ↓
  HCD 驱动  xhci-hcd / ehci-pci / ohci / dwc2 等：调度帧/微帧、DMA、端口复位、错误重试
    ↓
  USB 核心  usbcore：设备对象、地址分配、配置选择、接口绑定、电源管理
    ↓
  Hub 驱动  hub：根 Hub/外部 Hub 的端口连接、复位、变化位、TT 分配、过流
    ↓
  类驱动    usbhid / usb-storage / cdc_acm / uvcvideo / usbfs(libusb) ...
    ↓
  用户态    应用、udev、USB 抓包/工具

设备栈（对照）：
  应用 → 类驱动/协议栈 → USB 设备控制器（UDC）→ EP0/端点 → D+/D−、上拉/下拉
设备侧不负责总线调度与地址分配；主机侧不负责实现设备类描述符。</code></pre><div class="table-wrap"><table class="data"><caption>表 1 · USB Device 栈与 Host 栈的职责对照（条件：USB 2.0；OTG 双角色设备同时具备两套栈并做角色切换）</caption><thead><tr><th>环节</th><th>Device 栈</th><th>Host 栈</th><th>常见故障点</th></tr></thead><tbody><tr><td>总线角色</td><td>被动应答；由主机发令牌/请求</td><td>主导调度；提供帧/微帧与复位</td><td>OTG 角色未切换；VBUS 未供电；上拉冲突</td></tr><tr><td>连接与速度</td><td>全速上拉、高速 chirp、低速上拉</td><td>端口检测、去抖、复位、速度识别</td><td>上拉错、Hub 速率转换、走线/ESD 导致误码</td></tr><tr><td>枚举</td><td>EP0 应答描述符与标准请求</td><td>分配地址、读描述符、选配置</td><td>EP0 包长、描述符总长、地址未生效、Hub 复位不完整</td></tr><tr><td>数据</td><td>端点按类型响应；缓冲区/Nak</td><td>调度控制/批量/中断/等时；错误重试</td><td>端点类型/包长不符、带宽不足、缓冲区溢出</td></tr><tr><td>类驱动</td><td>实现类描述符与类请求</td><td>按接口类/VID/PID 匹配并 probe</td><td>类代码/子类/协议不匹配；复合设备缺 IAD 或接口顺序错</td></tr><tr><td>电源</td><td>按枚举状态取电；支持挂起/唤醒</td><td>端口供电、过流保护、挂起/恢复</td><td>总线供电 Hub 超 500 mA；VBUS 跌落；远程唤醒未配置</td></tr></tbody></table></div><h2 id="主机控制器与驱动分层-hcd-调度-核心管对象" tabindex="-1">主机控制器与驱动分层：HCD 调度，核心管对象 <a class="header-anchor" href="#主机控制器与驱动分层-hcd-调度-核心管对象" aria-label="Permalink to &quot;主机控制器与驱动分层：HCD 调度，核心管对象&quot;">​</a></h2><p> USB 2.0 时代的主机控制器有四种常见接口：UHCI（Intel，全速/低速，软件调度为主）、OHCI（Compaq、Microsoft、National，全速/低速，硬件承担更多调度）、EHCI（Intel，高速；全速/低速通过伴随控制器或 Hub 的 TT 处理）、xHCI（Intel，USB 3.x，统一处理全速/高速/SuperSpeed）。前两者通常以 PCI 功能或 SoC 内置形式出现，EHCI 常与 UHCI/OHCI 配对；xHCI 用传输环与端点上下文替代旧的链表调度。MCU 上的 OTG 控制器（例如 DWC2 类）则把 device/host 两种角色做在同一硬件里，由驱动切换角色并管理 VBUS。 </p><p> 无论哪种控制器，HCD 的职责都是把 USB 核心提交的传输请求（URB/传输环）变成总线事务：按帧/微帧安排周期性端点（中断、等时），在剩余带宽里调度控制与批量，处理 NAK/STALL/超时与错误计数，维护数据 toggle 与重试。USB 核心在 HCD 之上做设备与接口管理；Hub 驱动在核心与 Hub 之间做端口状态机；类驱动只关心自己绑定的接口。分层的好处是“哪一层出错查哪一层”：如果 <code>lsusb -t</code> 里根本没有设备，先查 HCD/供电/连接；如果设备出现但驱动没绑，查描述符/类代码；如果绑定后传输失败，查端点/带宽/类协议。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常见 USB 主机控制器接口与适用速度（条件：USB 2.0/3.x；具体 SoC 可能集成 IP 核或仅支持部分模式）</caption><thead><tr><th>接口</th><th>典型年代/角色</th><th>支持速度</th><th>调度特点</th><th>备注</th></tr></thead><tbody><tr><td>UHCI</td><td>早期 Intel PC 主机</td><td>FS/LS（12/1.5 Mbit/s）</td><td>较多软件调度，帧链表</td><td>常见于旧式主板；嵌入式中少见</td></tr><tr><td>OHCI</td><td>Compaq/Microsoft/National 等</td><td>FS/LS</td><td>硬件承担更多调度</td><td>与 EHCI 配套做全速/低速</td></tr><tr><td>EHCI</td><td>USB 2.0 高速主机</td><td>HS（480 Mbit/s）；FS/LS 经伴随控制器或 TT</td><td>周期/异步链表；微帧 125 µs</td><td>FS/LS 设备若挂在 HS Hub 下由 TT 转换</td></tr><tr><td>xHCI</td><td>USB 3.x 主机</td><td>LS/FS/HS/SuperSpeed</td><td>传输环、端点上下文、命令环</td><td>现代 PC/SoC 主流；向下兼容 USB 2.0</td></tr><tr><td>MCU OTG 控制器</td><td>SoC 内置 dual-role</td><td>FS/HS（视 IP 与 PHY）</td><td>由厂商驱动/HAL 调度，常配 DMA</td><td>需切换 device/host 角色与 VBUS/ID 管理</td></tr></tbody></table></div><p> Linux 侧的观察入口很实用：<code>lsusb -t</code> 显示总线树与速度，<code>lsusb -v</code> 显示描述符，<code>/sys/bus/usb/devices</code> 显示绑定关系，<code>dmesg</code> 记录枚举与错误，<code>usbmon</code> 抓包；Windows 侧可用 USB 设备树查看器、设备管理器与事件查看器。主机驱动绑定不上时，先看接口的 class/subclass/protocol 与 VID/PID，再看复合设备是否被 <code>usbccgp</code> 这类复合驱动正确拆分；很多“驱动没加载”其实是接口描述符写错，或 IAD/接口顺序让主机把功能拆成了几个未知设备。 </p><h2 id="hub-端口状态机、描述符与地址分配" tabindex="-1">Hub：端口状态机、描述符与地址分配 <a class="header-anchor" href="#hub-端口状态机、描述符与地址分配" aria-label="Permalink to &quot;Hub：端口状态机、描述符与地址分配&quot;">​</a></h2><p> Hub 本身是一个 USB 设备：设备描述符里 <code>bDeviceClass=0x09</code>，<code>bDeviceProtocol</code> 说明它是全速 Hub（0）、高速单 TT Hub（1）还是高速多 TT Hub（2）；接口类为 0x09。主机通过 Hub 类请求读取 Hub 描述符与端口状态、清除变化位、复位端口、控制供电。Hub 描述符（类型 0x29）包含端口数 <code>bNbrPorts</code>、<code>wHubCharacteristics</code>（供电切换方式、复合设备、过流保护、TT think time 等）、<code>bPwrOn2PwrGood</code>（上电到可用时间，2 ms 单位）、<code>bHubContrCurrent</code>（Hub 控制器自身耗流）、<code>DeviceRemovable</code> 与 <code>PortPwrCtrlMask</code>。注意 <code>DeviceRemovable</code> 的位定义与直觉相反：bit0 保留，bit n 对应端口 n，<strong>0 表示可移除，1 表示不可移除</strong>；本页 Demo 的四个端口都可移除，所以该字节为 0x00。 </p><p> 端口状态与变化位是 Hub 状态机的核心。主机先 <code>GetPortStatus</code> 读端口状态与变化位，若连接变化位（C_PORT_CONNECTION）置位，则 <code>ClearPortFeature</code> 清除它；随后 <code>SetPortFeature(PORT_RESET)</code> 复位端口，等待复位完成，再读状态取得速度（高速/全速/低速）并清复位变化位；然后对设备分配地址、读描述符、绑定驱动。设备拔出时，连接变化位再次置位，主机释放地址并解绑驱动。Hub 的端口状态、变化位、复位时序和上电去抖是枚举稳定性的关键：很多“USB 设备偶尔枚举失败”并不是设备描述符错，而是 Hub 复位没等够、变化位没清干净或供电跌落。 </p><pre><code>Hub 描述符（本页 Demo，4 端口，HS 单 TT；9 字节）：
09 29 04 01 00 32 64 00 00
  bDescLength=9, bDescriptorType=0x29, bNbrPorts=4
  wHubCharacteristics=0x0001：bit0-1=01 独立供电切换；bit2=0 非复合；bit3=0 全局过流；
                               bit4-5=00 TT think time 8 FS bit times；bit6=0 无端口指示
  bPwrOn2PwrGood=50 -&gt; 50*2 ms = 100 ms；bHubContrCurrent=100 mA（Hub 自身）
  DeviceRemovable=0x00（bit0 保留；bit1-4 均为 0 -&gt; 端口 1..4 可移除）
  PortPwrCtrlMask=0x00

端口状态（GetPortStatus 返回，低 16 位状态 / 高 16 位变化）：
状态位：bit0 CONNECTION, bit1 ENABLE, bit2 SUSPEND, bit3 OVER_CURRENT, bit4 RESET,
        bit8 POWER, bit9 LOW_SPEED, bit10 HIGH_SPEED
变化位：bit16 C_CONNECTION, bit17 C_ENABLE, bit18 C_SUSPEND, bit19 C_OVER_CURRENT, bit20 C_RESET

Hub 类请求（wIndex=Hub 接口号）：
GetPortStatus     A3 00 [port] 00 00 04 00   -&gt; 4 字节端口状态/变化
ClearPortFeature 23 01 [feature] [port] 00 00  (feature: PORT_CONNECTION=0, ..., C_PORT_CONNECTION=16, C_PORT_RESET=20)
SetPortFeature   23 03 [feature] [port] 00 00  (PORT_RESET=4, PORT_POWER=8)
复位流程：GetPortStatus -&gt; 若 C_CONNECTION 置位则 Clear -&gt; SetPortFeature(PORT_RESET)
         -&gt; 等待复位完成 -&gt; GetPortStatus 读速度 -&gt; Clear(C_PORT_RESET) -&gt; SET_ADDRESS</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · Hub 端口状态/变化位与枚举动作（条件：USB 2.0 Hub 类；端口号与特性选择器以规范为准）</caption><thead><tr><th>位 / 特性</th><th>含义</th><th>主机动作</th><th>设备/Hub 行为</th><th>失败表现</th></tr></thead><tbody><tr><td>PORT_CONNECTION / C_PORT_CONNECTION</td><td>端口有设备连接；变化位表示连接状态变化</td><td>读状态；清 C_CONNECTION；准备复位</td><td>连接/拔出时置变化位，直到被清除</td><td>变化位不清导致重复枚举；设备反复上线/下线</td></tr><tr><td>PORT_ENABLE / C_PORT_ENABLE</td><td>端口已使能；变化位表示使能状态变化</td><td>读取并使能；必要时复位</td><td>复位成功、设备匹配后使能</td><td>使能失败导致无法通信</td></tr><tr><td>PORT_RESET / C_PORT_RESET</td><td>端口复位进行中/已完成</td><td>SetPortFeature(PORT_RESET)，等复位完成，清变化位</td><td>复位总线并置复位变化位</td><td>复位时间不足、设备未回默认状态</td></tr><tr><td>PORT_POWER / PORT_OVER_CURRENT</td><td>端口供电开/过流</td><td>按供电策略设置；过流时切断并上报</td><td>开关 VBUS、限制电流、置过流状态</td><td>供电不足、Hub 过流、外设不启动</td></tr><tr><td>PORT_LOW_SPEED / PORT_HIGH_SPEED</td><td>端口设备速度</td><td>读取速度并告知 USB 核心</td><td>Hub 识别全速/低速/高速</td><td>速度判断错导致主机用错包长/间隔</td></tr><tr><td>DeviceRemovable 位</td><td>Hub 描述符中：0 可移除，1 不可移除</td><td>枚举时读取，用于端口属性</td><td>随 Hub 描述符上报</td><td>误以为不可移除，影响移除/重启策略</td></tr></tbody></table></div><p> 地址分配是主机核心的事：USB 2.0 地址空间为 1–127，0 留给默认地址；Hub 自己占一个地址，下游设备逐个分配。主机在设备拔出或复位后释放地址，重新插入时通常复用低地址（具体策略随主机实现）。如果地址分配器泄漏地址，长时间反复插拔后会耗尽地址，表现为“新设备无法枚举”；如果主机在 Hub 尚未完成复位时就给下游设备分配地址，或没等设备从默认地址切换到新地址，就会出现“设备消失/重复地址”的错误。自研主机栈要特别测试：Hub 下游热插拔、地址回收、多个 Hub 级联、重复枚举与失败重试。 </p><h2 id="otg-id-引脚、srp-与-hnp-的角色切换" tabindex="-1">OTG：ID 引脚、SRP 与 HNP 的角色切换 <a class="header-anchor" href="#otg-id-引脚、srp-与-hnp-的角色切换" aria-label="Permalink to &quot;OTG：ID 引脚、SRP 与 HNP 的角色切换&quot;">​</a></h2><p> USB OTG（On-The-Go）2.0 在 USB 2.0 上增加了双角色能力：设备通过 ID 引脚识别自己是 A-device 还是 B-device。<code>ID</code> 接地（0）是 A-device，默认承担主机角色并提供 VBUS；<code>ID</code> 悬空（1）是 B-device，默认为外设。OTG 线缆的 A/B 插头与 ID 状态对应：A 插头把 ID 拉低，B 插头让 ID 悬空。A-device 负责总线供电，B-device 在需要时通过 SRP（Session Request Protocol，会话请求协议）请求 A-device 打开 VBUS；当 B-device 想作为主机访问 A-device 侧的外设时，A-device 通过 HNP（Host Negotiation Protocol，主机协商协议）把主机角色临时让给 B-device。 </p><p> 典型 HNP 事务是：A-device（当前主机）对 B-device 发 <code>SET_FEATURE(HNP_ENABLE)</code>，通知 B 具备接管主机的资格；随后 A 挂起总线并停止驱动；B 检测到总线挂起后，通过上拉/下拉变化示意接管，成为主机，A 转为外设；B 完成访问后释放总线，A 重新成为主机。SRP 则用于“会话尚未开始”的场景：B-device 在数据线上发脉冲并（可选）给 VBUS 脉冲，A-device 检测到后打开 VBUS；具体脉冲时序由 OTG 规范与 PHY/控制器实现，软件看到的是会话请求事件与 VBUS 开关。注意 OTG 2.0 的 HNP 并不改变线缆的 A/B 身份：A 始终是默认主机和 VBUS 提供者，只是临时让出主机角色。 </p><p> OTG 2.0 的设备侧与主机侧栈通常共用一颗双角色控制器（例如 DWC2 类），软件需要切换 gadget 与 host 驱动、处理 ID 中断、使能/关断 VBUS、在 HNP 时切换上下拉与角色状态。很多“OTG 不切换”的问题出在 ID 检测电路（ADC/比较器阈值、上拉电阻）、VBUS 开关与电流能力、或驱动没把 HNP 事件上报给上层。Type-C 接口普及后，ID 引脚被 CC 线取代：CC 上的 Rp/Rd 决定供电角色，PD 协商电压与电流，DRP 端口可动态切换角色；下一篇文章会详细拆 Type-C/PD 的状态机。若产品同时要兼容 OTG 2.0（Micro-AB）与 Type-C，需要在硬件与驱动层明确两套角色检测机制，不能把 CC 当 ID 用。 </p><div class="table-wrap"><table class="data"><caption>表 4 · OTG A-device / B-device 的角色、供电与协议动作（条件：USB OTG Supplement 2.0；Type-C/PD 场景见下一篇）</caption><thead><tr><th>项目</th><th>A-device（ID 接地）</th><th>B-device（ID 悬空）</th><th>说明</th></tr></thead><tbody><tr><td>默认角色</td><td>主机（host）</td><td>外设（peripheral）</td><td>A 为主机时枚举并配置 B；B 作为设备被枚举</td></tr><tr><td>VBUS</td><td>提供 VBUS（5 V，能力依设计）</td><td>消耗 VBUS；会话未开始时可由 SRP 请求</td><td>A 负责供电开关与过流；“谁是主机”与“谁供 VBUS”默认是同一端</td></tr><tr><td>SRP</td><td>响应 B 的会话请求，打开 VBUS</td><td>在 VBUS 关闭/总线挂起时发起会话请求</td><td>用于省电场景：B 需要通信时唤醒 A 的供电</td></tr><tr><td>HNP</td><td>对 B 发 SET_FEATURE(HNP_ENABLE)，挂起总线并让出主机</td><td>在总线挂起后接管主机，完成后释放</td><td>A 仍是默认主机与 VBUS 提供者，角色是临时交换</td></tr><tr><td>角色恢复</td><td>B 释放总线后重新成为主机</td><td>释放主机角色，恢复外设</td><td>HNP 定时器/错误可导致卡在错误角色，需复位恢复</td></tr><tr><td>Type-C 对照</td><td>由 CC 的 Rp/Rd 与 PD 角色决定，DRP 可动态切换</td><td>同左；不再依赖 ID 引脚</td><td>CC 还用于方向、电流能力与 PD 通信</td></tr></tbody></table></div><h2 id="电源与带宽-500-ma、单-tt-与整棵树" tabindex="-1">电源与带宽：500 mA、单 TT 与整棵树 <a class="header-anchor" href="#电源与带宽-500-ma、单-tt-与整棵树" aria-label="Permalink to &quot;电源与带宽：500 mA、单 TT 与整棵树&quot;">​</a></h2><p> USB 2.0 主机端口标准供电为 5 V、最大 500 mA；设备在未配置前最多取 100 mA，配置后可取声明的高功耗（高功耗设备最多 500 mA）。Hub 的 <code>bHubContrCurrent</code> 是 Hub 自身耗流；总线供电 Hub 从上游端口取电（通常声明 100 mA 或按需），其下游端口的供电预算必须扣掉 Hub 自身与所有下游设备；自供电 Hub 有独立电源，但也必须做过流保护与热插拔。嵌入式主机板常见错误是按“每个口 500 mA”做电源预算，却忘记总线供电 Hub 自身耗流、VBUS 线压降、热插拔浪涌与线缆电阻，结果接两个 U 盘就掉电重启。正确做法是画一棵供电树，像下面 Demo 那样按根端口汇总 <code>Hub 控制器 + 各设备 bMaxPower</code>，并留 20%–30% 余量；过流保护要能报告并自动恢复。 </p><p> 带宽同理要按树算。高速 Hub 对全速/低速下游设备使用 TT（Transaction Translator）把高速 split 事务转成全速/低速事务：单 TT（<code>bDeviceProtocol=1</code>）的所有端口共享同一个 TT，多 TT（2）每端口独立；低速/全速设备越多、周期端点越密，TT 的 split 事务预算越容易成为瓶颈。典型现象是：FS 键盘 + FS 串口 + HS U 盘都挂在一个单 TT 的 HS Hub 上，串口突发数据时键盘延迟抖动、U 盘吞吐下降；直插主机或换多 TT Hub 就恢复。主机侧的 <code>lsusb -t</code> 会显示每个端口的速度与驱动，但 TT 共享关系要看 Hub 描述符与协议字段；抓包可见 <code>SPLIT</code> 事务。设计时应把等时/中断密集的 FS 设备尽量靠近根端口、用多 TT Hub，或降低同 Hub 下 FS 负载。 </p><pre><code>供电树的粗算（本页 Demo 拓扑，根端口各 500 mA）：
root port 1: HS Hub（bHubContrCurrent 100 mA）
             + FS HID 100 mA + HS MSC 100 mA + FS CDC 100 mA
             = 400 mA / 500 mA（余 100 mA，约 20%）
root port 2: HS vendor instrument 100 mA / 500 mA
注意：以上只算稳态电流；热插拔浪涌、线缆压降、Hub 开关损耗、低电压效率需另留余量
总线供电 Hub 的上游：Hub 自身 + 下游设备 + 余量 ≤ 上游口 500 mA
自供电 Hub：下游每口独立限流，但上游口仍需满足 Hub 自身与枚举前电流要求

TT 与带宽：
HS Hub，bDeviceProtocol=1（single TT）-&gt; 所有 FS/LS 端口共享一个 TT
FS 中断 1 ms + FS 批量大包 + FS 控制轮询 同时存在时，split 事务排队
选型：FS 设备多/周期负载重 -&gt; 多 TT Hub 或把 FS 设备分散到不同根端口</code></pre><h2 id="可运行-demo-host-枚举-hub-树与-otg-角色切换" tabindex="-1">可运行 Demo：Host 枚举 Hub 树与 OTG 角色切换 <a class="header-anchor" href="#可运行-demo-host-枚举-hub-树与-otg-角色切换" aria-label="Permalink to &quot;可运行 Demo：Host 枚举 Hub 树与 OTG 角色切换&quot;">​</a></h2><p> 下面这段 Python 用标准库模拟了一棵主机树：主机控制器带 2 个根端口，根端口 1 接一个 4 端口、HS 单 TT 的 Hub，Hub 端口 1 接全速 HID 键盘、端口 2 接高速 U 盘、端口 3 接全速 CDC 串口；根端口 2 接一个高速厂商仪器。脚本按 Hub 类请求走“读端口状态 → 清连接变化位 → 复位端口 → 读速度 → 分配地址 → 匹配类驱动”的流程，打印完整树、地址占用、根端口功率预算与单 TT 提示；随后拔出再插回 CDC，验证地址 4 被释放并复用；最后模拟 OTG 的 A-device/B-device：HNP 让 B 临时成为主机、A 变外设，结束后 A 恢复主机，再演示 VBUS 关断、SRP 重新开电与拔出。所有设备、Hub 与 OTG 行为均为构造模型，不对应具体硬件；代码只依赖 Python 3 标准库。 </p><pre><code>#!/usr/bin/env python3
&quot;&quot;&quot;USB host/hub tree + OTG role model. Stdlib only; constructed topology.&quot;&quot;&quot;
import struct

# hub class feature selectors
PORT_CONNECTION, PORT_ENABLE, PORT_SUSPEND, PORT_OVER_CURRENT, PORT_RESET, PORT_POWER, PORT_LOW_SPEED = 0, 1, 2, 3, 4, 8, 9
C_PORT_CONNECTION, C_PORT_ENABLE, C_PORT_SUSPEND, C_PORT_OVER_CURRENT, C_PORT_RESET = 16, 17, 18, 19, 20
# port status bits
ST_CONNECTION, ST_ENABLE, ST_RESET, ST_POWER, ST_LOW, ST_HIGH = 1 &lt;&lt; 0, 1 &lt;&lt; 1, 1 &lt;&lt; 4, 1 &lt;&lt; 8, 1 &lt;&lt; 9, 1 &lt;&lt; 10


class Device:
    def __init__(self, name, speed, cls, driver, power_ma, is_hub=False, hub=None):
        self.name, self.speed, self.cls, self.driver = name, speed, cls, driver
        self.power_ma, self.is_hub, self.hub = power_ma, is_hub, hub


class Hub:
    def __init__(self, name, ports, protocol=1, controller_ma=100, desc_ports=None):
        self.name = name
        self.protocol = protocol                 # 0=FS hub, 1=HS single TT, 2=HS multi TT
        self.controller_ma = controller_ma
        self.ports = [{&quot;dev&quot;: None, &quot;enabled&quot;: False, &quot;change&quot;: 0, &quot;addr&quot;: None} for _ in range(ports)]
        self.desc_ports = desc_ports if desc_ports is not None else ports

    def descriptor(self):
        n = self.desc_ports
        chars = 0x0001                           # individual power switching, global OC, TT 8 bit times
        removable = 0x00                         # bit0 reserved; bit n=0 =&gt; port n removable
        return bytes([7 + 2 * ((n + 7) // 8), 0x29, n]) + struct.pack(&quot;&lt;H&quot;, chars) + bytes([50, self.controller_ma]) + bytes([removable, 0x00])

    def attach(self, port, dev):
        p = self.ports[port - 1]
        p[&quot;dev&quot;] = dev
        p[&quot;enabled&quot;] = False
        p[&quot;change&quot;] |= 1 &lt;&lt; C_PORT_CONNECTION

    def detach(self, port):
        p = self.ports[port - 1]
        p[&quot;dev&quot;] = None
        p[&quot;enabled&quot;] = False
        p[&quot;change&quot;] |= 1 &lt;&lt; C_PORT_CONNECTION

    def get_port_status(self, port):
        p = self.ports[port - 1]
        st = ST_POWER
        if p[&quot;dev&quot;]:
            st |= ST_CONNECTION
        if p[&quot;enabled&quot;]:
            st |= ST_ENABLE
        if p[&quot;dev&quot;] and p[&quot;dev&quot;].speed == &quot;HS&quot;:
            st |= ST_HIGH
        if p[&quot;dev&quot;] and p[&quot;dev&quot;].speed == &quot;LS&quot;:
            st |= ST_LOW
        return st, p[&quot;change&quot;]

    def clear_port_feature(self, port, feat):
        p = self.ports[port - 1]
        if feat in (C_PORT_CONNECTION, C_PORT_ENABLE, C_PORT_SUSPEND, C_PORT_OVER_CURRENT, C_PORT_RESET):
            p[&quot;change&quot;] &amp;= ~(1 &lt;&lt; feat)
            return True
        return False

    def set_port_feature(self, port, feat):
        p = self.ports[port - 1]
        if feat == PORT_RESET and p[&quot;dev&quot;] is not None:
            p[&quot;enabled&quot;] = True
            p[&quot;change&quot;] |= 1 &lt;&lt; C_PORT_RESET
            return True
        return False


def subtree_power(hub):
    total = hub.controller_ma
    for p in hub.ports:
        if p[&quot;dev&quot;]:
            total += p[&quot;dev&quot;].power_ma
            if p[&quot;dev&quot;].is_hub:
                total += subtree_power(p[&quot;dev&quot;].hub)
    return total


class Host:
    def __init__(self):
        self.used = set()
        self.log = []

    def alloc_address(self):
        for a in range(1, 128):
            if a not in self.used:
                self.used.add(a)
                return a
        raise RuntimeError(&quot;USB addresses exhausted (127 max)&quot;)

    def enumerate_port(self, hub, port, path, indent=1):
        pad = &quot;  &quot; * indent
        p = hub.ports[port - 1]
        if p[&quot;dev&quot;] is None:
            print(&quot;%sport %s: empty&quot; % (pad, path))
            return
        st, ch = hub.get_port_status(port)
        if ch &amp; (1 &lt;&lt; C_PORT_CONNECTION):
            hub.clear_port_feature(port, C_PORT_CONNECTION)
            print(&quot;%sport %s: connect change cleared (GetPortStatus/ClearPortFeature)&quot; % (pad, path))
        hub.set_port_feature(port, PORT_RESET)
        st, ch = hub.get_port_status(port)
        speed = &quot;HS&quot; if st &amp; ST_HIGH else (&quot;LS&quot; if st &amp; ST_LOW else &quot;FS&quot;)
        if ch &amp; (1 &lt;&lt; C_PORT_RESET):
            hub.clear_port_feature(port, C_PORT_RESET)
        addr = self.alloc_address()
        p[&quot;addr&quot;] = addr
        dev = p[&quot;dev&quot;]
        via = &quot; (via TT)&quot; if speed in (&quot;FS&quot;, &quot;LS&quot;) and hub.name != &quot;root&quot; else &quot;&quot;
        print(&quot;%sport %s: reset ok, speed=%s%s -&gt; address %d, class=0x%02X, driver=%s, %d mA&quot; % (
            pad, path, speed, via, addr, dev.cls, dev.driver, dev.power_ma))
        if dev.is_hub:
            d = dev.hub.descriptor()
            n = d[2]
            chars = struct.unpack_from(&quot;&lt;H&quot;, d, 3)[0]
            print(&quot;%s  hub descriptor %d B: ports=%d chars=0x%04X pwrOn2PwrGood=%d*2ms contrCurrent=%d mA removable=0x%02X&quot; % (
                pad, len(d), n, chars, d[5], d[6], d[7]))
            print(&quot;%s  hub protocol=%d (%s)&quot; % (pad, dev.hub.protocol,
                  {0: &quot;FS hub&quot;, 1: &quot;HS single TT&quot;, 2: &quot;HS multi TT&quot;}.get(dev.hub.protocol, &quot;?&quot;)))
            for i in range(1, n + 1):
                self.enumerate_port(dev.hub, i, path + &quot;.&quot; + str(i), indent + 2)

    def remove(self, hub, port):
        p = hub.ports[port - 1]
        if p[&quot;addr&quot;] is not None:
            self.used.discard(p[&quot;addr&quot;])
            print(&quot;  detach: address %d released, driver %s unbound&quot; % (p[&quot;addr&quot;], p[&quot;dev&quot;].driver))
            p[&quot;addr&quot;] = None
        hub.detach(port)


class OtgSession:
    def __init__(self):
        self.attached = False
        self.vbus = False
        self.a_role = &quot;idle&quot;
        self.b_role = &quot;idle&quot;
        self.hnp_enabled = False
        self.suspended = False

    def attach(self):
        self.attached = True
        self.vbus = True
        self.a_role, self.b_role = &quot;host&quot;, &quot;peripheral&quot;

    def enable_hnp(self):
        if self.attached and self.a_role == &quot;host&quot;:
            self.hnp_enabled = True
            return True
        return False

    def suspend_bus(self):
        if self.attached and self.a_role == &quot;host&quot;:
            self.suspended = True
            return True
        return False

    def b_take_host(self):
        if self.attached and self.hnp_enabled and self.suspended and self.a_role == &quot;host&quot;:
            self.a_role, self.b_role = &quot;peripheral&quot;, &quot;host&quot;
            self.suspended = False
            return True
        return False

    def b_release(self):
        if self.attached and self.b_role == &quot;host&quot;:
            self.a_role, self.b_role = &quot;host&quot;, &quot;peripheral&quot;
            self.hnp_enabled = False
            return True
        return False

    def session_end(self):
        if self.attached:
            self.vbus = False
            self.a_role, self.b_role = &quot;idle&quot;, &quot;idle&quot;

    def srp(self):
        if self.attached and not self.vbus:
            self.vbus = True
            self.a_role, self.b_role = &quot;host&quot;, &quot;peripheral&quot;
            return True
        return False

    def detach(self):
        self.attached = False
        self.vbus = False
        self.a_role = self.b_role = &quot;idle&quot;
        self.hnp_enabled = self.suspended = False


def main():
    root = Hub(&quot;root&quot;, ports=2, protocol=2, controller_ma=0)
    hubdev = Device(&quot;HS 4-port hub&quot;, &quot;HS&quot;, 0x09, &quot;hub&quot;, 100, is_hub=True,
                    hub=Hub(&quot;hub1&quot;, ports=4, protocol=1, controller_ma=100))
    root.attach(1, hubdev)
    root.attach(2, Device(&quot;HS vendor instrument&quot;, &quot;HS&quot;, 0xFF, &quot;usbfs/libusb&quot;, 100))
    hub = hubdev.hub
    hub.attach(1, Device(&quot;FS HID keyboard&quot;, &quot;FS&quot;, 0x03, &quot;usbhid&quot;, 100))
    hub.attach(2, Device(&quot;HS Mass Storage&quot;, &quot;HS&quot;, 0x08, &quot;usb-storage&quot;, 100))
    hub.attach(3, Device(&quot;FS CDC ACM&quot;, &quot;FS&quot;, 0x02, &quot;cdc_acm&quot;, 100))

    host = Host()
    print(&quot;=== host enumerates root hub and downstream hub tree ===&quot;)
    host.enumerate_port(root, 1, &quot;1&quot;)
    host.enumerate_port(root, 2, &quot;2&quot;)
    print(&quot;addresses in use:&quot;, sorted(host.used))
    print(&quot;root port 1 power: %d mA of 500 mA; root port 2: %d mA of 500 mA&quot; % (
        subtree_power(hub), root.ports[1][&quot;dev&quot;].power_ma))
    fs_count = sum(1 for p in hub.ports if p[&quot;dev&quot;] and p[&quot;dev&quot;].speed == &quot;FS&quot;)
    print(&quot;TT note: %d FS device(s) behind one single-TT hub; all share the TT split-transaction budget&quot; % fs_count)

    print(&quot;\\n=== detach then re-attach FS CDC on hub port 3 ===&quot;)
    cdc = hub.ports[2][&quot;dev&quot;]
    host.remove(hub, 3)
    hub.attach(3, cdc)
    host.enumerate_port(hub, 3, &quot;1.3&quot;, indent=2)
    print(&quot;address reuse: lowest free address allocated again -&gt;&quot;, hub.ports[2][&quot;addr&quot;])

    print(&quot;\\n=== OTG role model: A-device (ID=GND, default host), B-device (ID=float) ===&quot;)
    otg = OtgSession()
    otg.attach()
    print(&quot;attach: VBUS=5V, A=%s, B=%s&quot; % (otg.a_role, otg.b_role))
    print(&quot;A: SET_FEATURE(HNP_ENABLE) -&gt; B:&quot;, &quot;ok&quot; if otg.enable_hnp() else &quot;fail&quot;)
    print(&quot;A: suspend bus:&quot;, &quot;ok&quot; if otg.suspend_bus() else &quot;fail&quot;)
    print(&quot;B: take host role:&quot;, &quot;ok&quot; if otg.b_take_host() else &quot;fail&quot;, &quot;-&gt; A=%s, B=%s, VBUS=5V&quot; % (otg.a_role, otg.b_role))
    print(&quot;B: release host role:&quot;, &quot;ok&quot; if otg.b_release() else &quot;fail&quot;, &quot;-&gt; A=%s, B=%s&quot; % (otg.a_role, otg.b_role))
    otg.session_end()
    print(&quot;A: session end -&gt; VBUS=%s, A=%s, B=%s&quot; % (&quot;5V&quot; if otg.vbus else &quot;0V&quot;, otg.a_role, otg.b_role))
    print(&quot;B: SRP request -&gt; A enables VBUS:&quot;, &quot;ok&quot; if otg.srp() else &quot;fail&quot;, &quot;-&gt; A=%s, B=%s&quot; % (otg.a_role, otg.b_role))
    otg.detach()
    print(&quot;detach: VBUS=%s, A=%s, B=%s&quot; % (&quot;5V&quot; if otg.vbus else &quot;0V&quot;, otg.a_role, otg.b_role))
    print(&quot;ID check: ID=0 is A-device (host, supplies VBUS); float is B-device; A-A or B-B cable is invalid&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 保存为 <code>usb_host_hub_demo.py</code> 后运行 <code>python usb_host_hub_demo.py</code>。本机实跑输出如下（Python 3.12）。要点：① 根端口 1 的 Hub 占用地址 1，下游设备依次拿 2/3/4，根端口 2 的仪器拿 5；② 2 个全速设备经单个 TT，提示共享 split 事务预算；③ 根端口 1 的供电树合计 400 mA/500 mA；④ 拔出 CDC 释放地址 4 并解绑 <code>cdc_acm</code>，重插后复用地址 4；⑤ OTG 中 A 通过 <code>SET_FEATURE(HNP_ENABLE)</code> 授权、挂起总线，B 接管主机后 A 变外设，B 释放后 A 恢复主机；VBUS 关断后 B 的 SRP 使 A 重新供电，拔出后 VBUS 归零。 </p><pre><code>=== host enumerates root hub and downstream hub tree ===
  port 1: connect change cleared (GetPortStatus/ClearPortFeature)
  port 1: reset ok, speed=HS -&gt; address 1, class=0x09, driver=hub, 100 mA
    hub descriptor 9 B: ports=4 chars=0x0001 pwrOn2PwrGood=50*2ms contrCurrent=100 mA removable=0x00
    hub protocol=1 (HS single TT)
      port 1.1: connect change cleared (GetPortStatus/ClearPortFeature)
      port 1.1: reset ok, speed=FS (via TT) -&gt; address 2, class=0x03, driver=usbhid, 100 mA
      port 1.2: connect change cleared (GetPortStatus/ClearPortFeature)
      port 1.2: reset ok, speed=HS -&gt; address 3, class=0x08, driver=usb-storage, 100 mA
      port 1.3: connect change cleared (GetPortStatus/ClearPortFeature)
      port 1.3: reset ok, speed=FS (via TT) -&gt; address 4, class=0x02, driver=cdc_acm, 100 mA
      port 1.4: empty
  port 2: connect change cleared (GetPortStatus/ClearPortFeature)
  port 2: reset ok, speed=HS -&gt; address 5, class=0xFF, driver=usbfs/libusb, 100 mA
addresses in use: [1, 2, 3, 4, 5]
root port 1 power: 400 mA of 500 mA; root port 2: 100 mA of 500 mA
TT note: 2 FS device(s) behind one single-TT hub; all share the TT split-transaction budget

=== detach then re-attach FS CDC on hub port 3 ===
  detach: address 4 released, driver cdc_acm unbound
    port 1.3: connect change cleared (GetPortStatus/ClearPortFeature)
    port 1.3: reset ok, speed=FS (via TT) -&gt; address 4, class=0x02, driver=cdc_acm, 100 mA
address reuse: lowest free address allocated again -&gt; 4

=== OTG role model: A-device (ID=GND, default host), B-device (ID=float) ===
attach: VBUS=5V, A=host, B=peripheral
A: SET_FEATURE(HNP_ENABLE) -&gt; B: ok
A: suspend bus: ok
B: take host role: ok -&gt; A=peripheral, B=host, VBUS=5V
B: release host role: ok -&gt; A=host, B=peripheral
A: session end -&gt; VBUS=0V, A=idle, B=idle
B: SRP request -&gt; A enables VBUS: ok -&gt; A=host, B=peripheral
detach: VBUS=0V, A=idle, B=idle
ID check: ID=0 is A-device (host, supplies VBUS); float is B-device; A-A or B-B cable is invalid</code></pre><p> 你可以改这段脚本做主机侧回归：把 Hub 的 <code>protocol</code> 从 1 改成 2，观察单 TT/多 TT 提示变化；把设备 <code>power_ma</code> 调大，检查供电树是否超 500 mA；增加第五个设备让地址或功率冲突暴露；把 <code>DeviceRemovable</code> 改成 0x02 验证“端口 1 不可移除”的位含义；把 OTG 的 <code>enable_hnp()</code> 或 <code>suspend_bus()</code> 去掉，观察 B 无法接管。这些测试对应真实主机 bring-up 的几类问题：Hub 描述符/端口状态机、地址回收、功率预算、TT 共享与 OTG 角色协议。真实产品还要用 <code>lsusb -t</code>、<code>usbmon</code>、VBUS 电流表与 OTG 分析仪验证，代码模型只能作为设计前的可执行规格。 </p><h2 id="失效反例-hs-hub-上两个-fs-设备-键盘偶发卡顿与掉线" tabindex="-1">失效反例：HS Hub 上两个 FS 设备，键盘偶发卡顿与掉线 <a class="header-anchor" href="#失效反例-hs-hub-上两个-fs-设备-键盘偶发卡顿与掉线" aria-label="Permalink to &quot;失效反例：HS Hub 上两个 FS 设备，键盘偶发卡顿与掉线&quot;">​</a></h2><p><strong>现象：</strong>一套工业主机板通过一个 USB 2.0 高速扩展坞连接：全速 HID 键盘、全速 CDC 调试串口与高速 U 盘。实验室单接键盘一切正常；接上扩展坞后，键盘偶尔延迟 50–100 ms，串口大数据传输时更明显；同时 U 盘测速从 25 MB/s 掉到 8–10 MB/s。换一条短线下情况减轻但没有消失，工程师一度怀疑键盘固件或 U 盘质量。 </p><p><strong>根因：</strong>扩展坞是高速单 TT Hub（<code>bDeviceProtocol=1</code>），键盘与串口两个全速设备共享同一个 TT；串口持续批量数据时，split 事务占满 TT 调度，HID 的 1 ms/8 ms 中断轮询被推后，出现输入延迟；U 盘的高速流量与 Hub 上游带宽、TT 调度、主机 URB 队列竞争，吞吐下降。若 Hub 还是总线供电且键盘/串口/USB 盘总电流接近 500 mA，VBUS 跌落会进一步造成间歇掉线，形成“带宽 + 供电”叠加故障。把这个拓扑拆开：键盘直插主机、串口直插主机、U 盘接 Hub，延迟与吞吐恢复，即可确认问题在 Hub/TT 与树形资源竞争。 </p><p><strong>验证：</strong>①<code>lsusb -t</code> 确认扩展坞为 HS Hub、键盘与串口均为 12 Mbit/s 且在同一 Hub 下；②读 Hub 设备描述符的 <code>bDeviceProtocol</code> 与 Hub 描述符的 <code>wHubCharacteristics</code>，确认是单 TT；③用 USB 分析仪或 <code>usbmon</code> 看 SPLIT 事务与 HID 轮询间隔，统计键盘报告延迟 P95/最大值；④测 VBUS 在串口突发与 U 盘写入时的跌落，确认是否触发过流/掉线；⑤分别做“键盘直插”“换多 TT Hub”“只接一个 FS 设备”的对照实验。 </p><p><strong>对策：</strong>换多 TT Hub（<code>bDeviceProtocol=2</code>）或把 HID 键盘等延迟敏感设备直接接根端口；降低同 Hub 下 FS 批量负载（串口降速/改高速设备/分到另一根端口）；给总线供电 Hub 留足功率余量或改自供电，VBUS 加滤波与大容量储能；在主机侧为 HID URB 设置合理优先级与缓冲，避免串口大包长期占满调度。产品规格里要写明“支持几个 FS 设备、是否可接总线供电 Hub”，并把这些场景纳入兼容性清单。只换更贵的线缆而不改变 Hub/TT 与供电结构，问题只会变稀不会消失。 </p><div class="callout warn"><div class="callout-title">Hub 不是透明延长线</div><p> Hub 会引入自己的端口状态机、TT、供电预算与枚举时序；级联越深、FS/LS 设备越多、供电越紧，树形资源的竞争越明显。主机板选 Hub 时至少确认：单/多 TT、每口限流与过流报告、供电方式（总线/自供电）、Hub 描述符与端口数、工作温度与 ESD。OTG 设备切主机时还要确认 VBUS 开关与电流能力，不能只看“能识别 U 盘”。 </p></div><h2 id="设计与验收清单" tabindex="-1">设计与验收清单 <a class="header-anchor" href="#设计与验收清单" aria-label="Permalink to &quot;设计与验收清单&quot;">​</a></h2><ol class="steps"><li><strong>角色与 ID/CC：</strong>确认产品是纯 Host、纯 Device 还是 OTG/DRP；OTG 的 ID 检测阈值与上拉、A/B 插头、VBUS 开关方向正确；Type-C 走 CC/PD 而不是复用 ID。</li><li><strong>VBUS 与过流：</strong>每口 5 V 供电能力、限流/过流报告、热插拔浪涌与线缆压降；总线供电 Hub 按整棵供电树核算 500 mA 并留余量；设备未配置前不超过 100 mA。</li><li><strong>Hub 描述符：</strong><code>bNbrPorts</code>、<code>wHubCharacteristics</code>、<code>bPwrOn2PwrGood</code>、<code>bHubContrCurrent</code>、<code>DeviceRemovable</code>（0 可移除、1 不可移除）、Hub 设备协议（0/1/2）与接口类 0x09 正确。</li><li><strong>端口状态机：</strong>GetPortStatus/ClearPortFeature/SetPortFeature 的正确使用；连接变化位清除、复位等待、速度读取、复位变化位清除；拔出/重插能回收地址并解绑驱动。</li><li><strong>地址与级联：</strong>地址 1–127 分配与回收；多个 Hub 级联、级联深度与 127 设备上限；枚举失败后不留泄漏地址；Hub 自身重枚举不重复占地址。</li><li><strong>类驱动匹配：</strong>接口 class/subclass/protocol、VID/PID、复合设备 IAD 与 <code>usbccgp</code> 拆分；Linux <code>usbhid</code>/<code>usb-storage</code>/<code>cdc_acm</code> 或用户态 libusb 绑定符合预期；Windows 驱动与 INF 覆盖目标接口。</li><li><strong>带宽与 TT：</strong>FS/LS 设备数量、单 TT 共享、周期端点（HID/音频）与批量流量竞争；<code>lsusb -t</code> 与抓包核对速度/SPLIT；延迟敏感设备靠近根端口或使用多 TT Hub。</li><li><strong>OTG 状态机：</strong>SRP 打开 VBUS、HNP 授权/挂起/接管/释放、失败回退与看门狗；角色切换时 gadget/host 驱动、上下拉、VBUS、DMA 缓冲正确切换；ID 拔出后清理状态。</li><li><strong>兼容性矩阵：</strong>不同 Hub（单/多 TT、总线/自供电）、不同主机 OS、热插拔、休眠唤醒、过流恢复、长线/ESD 场景；记录 <code>lsusb -t</code>、<code>dmesg</code>、<code>usbmon</code> 与 VBUS 波形。</li><li><strong>压力与老化：</strong>反复插拔、满功率、最大 FS 设备数、连续大流量与随机断开；检查地址泄漏、TT 排队、Hub 过流、驱动内存与看门狗；必要时用 HIL 自动回归。</li></ol><p> 主机侧的很多问题看起来像“设备兼容性”，实质是树形资源与角色协议：Hub 的 TT、端口状态机、供电预算、地址回收，OTG 的 SRP/HNP 与 VBUS 开关，都是可测量、可建模、可验收的工程对象。把主机看到的总线树（<code>lsusb -t</code>）、Hub 描述符、功耗预算与 OTG 状态序列放在同一份 bring-up 记录里，比单独争论“哪个设备有问题”更接近根因。下一步可读<a href="/embedded/14-protocol-stacks/usb-type-c-pd.html">《USB Type-C 与 PD》</a>理解 CC/PD 如何取代 ID 与 VBUS 固定角色；设备侧的枚举、HID/MSC 等协议分别见第 1、3、4 篇；物理层与 ESD 见<a href="/embedded/14-protocol-stacks/usb-phy-emc.html">《USB 物理层与 EMC/ESD》</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Specification, Revision 2.0</em>（2000）：</strong>第 5 章电源与供电、第 7 章电气/信号、第 8 章协议与调度、第 9 章设备框架、第 11 章 Hub 规范（端口状态机、Hub 描述符、Hub 类请求、TT）；本文 Hub 与主机枚举规则以此为准。</li><li><strong>A 级 · USB Implementers Forum，<em>On-The-Go Supplement to the USB 2.0 Specification, Revision 2.0</em>（2006）：</strong>A-device/B-device、ID 引脚、SRP、HNP、会话与角色切换；本文 OTG 部分以此为准，具体 PHY 脉冲与定时以规范原文为准。</li><li><strong>A 级 · Intel，<em>Enhanced Host Controller Interface Specification for Universal Serial Bus, Revision 1.0</em>（2002）与 <em>eXtensible Host Controller Interface for Universal Serial Bus (xHCI) Requirements, Revision 1.1</em>（2010）：</strong>EHCI/xHCI 的调度与主机控制器接口；本文仅引用其速度/调度定位，不展开寄存器与传输环细节。</li><li><strong>B 级 · Linux 内核，<code>drivers/usb/core/</code>（<code>hub.c</code>、<code>hcd.c</code>、<code>usb.c</code>）与 <code>drivers/usb/host/</code>：</strong>Hub 端口状态机、TT 选择、地址管理、功率预算与主机控制器驱动；用于对照真实 Linux 主机的枚举与恢复行为，具体内核版本以所用源码为准。</li><li><strong>B 级 · Microsoft Learn，Windows USB 驱动栈、USB 设备树与 USB 端口电源管理文档：</strong>Windows 主机控制器/集线器/复合设备驱动分层与设备树查看方式；具体驱动与策略以 Microsoft 当前文档和目标 Windows 版本为准。</li><li><strong>C 级 · Jan Axelson，<em>USB Complete: The Developer&#39;s Guide</em>（Lakeview Research）：</strong>主机、Hub、OTG 与设备枚举的工程化说明；用于交叉核对概念与调试方法，不替代 USB 2.0/OTG 规范。</li><li><strong>D 级 · 本页 Demo 与拓扑算例：</strong>2 个根端口、4 端口单 TT Hub、设备组合、地址分配、400 mA/500 mA 供电预算与 OTG 角色序列均为构造仿真；不对应任何具体 Hub、主机板或 OTG 控制器。真实系统的 TT 调度、VBUS 跌落、过流阈值与 HNP 定时必须用目标硬件与规范测试实测。</li></ol><p> 边界：本页聚焦 USB 2.0 主机栈、Hub 端口状态机、地址/功率/TT 预算与 OTG 2.0 的 A/B 角色、SRP/HNP，不展开 xHCI 的传输环/端点上下文寄存器、USB 3.x SuperSpeed 链路训练、UAS 队列、Type-C/PD 的 CC 与 PDO 协商，以及具体 MCU OTG 控制器的 HAL 寄存器。Type-C/PD 见下一篇；设备侧的枚举、类协议与 DFU 见第 1–5 篇；物理层、共模与 ESD 见第 8 篇。 </p><p> 本页核对截至 2026-12；USB 2.0 与 OTG 2.0 规范文本稳定，但主机控制器实现、Linux/Windows 驱动、Hub 与 Type-C 生态会更新，具体端口状态位、重试时序与 OTG 角色流程以官方最新规范与目标系统实测为准。Demo 仅依赖 Python 3 标准库，已在编写环境实际运行；接入真实主机板时，请保留 Hub 描述符 dump、<code>lsusb -t</code>/设备树、VBUS 波形、<code>usbmon</code> 抓包与 OTG 状态日志，以便区分 Hub/TT、供电、类驱动与角色协议问题。 </p>`,48)])])}const T=e(r,[["render",n]]);export{p as __pageData,T as default};
