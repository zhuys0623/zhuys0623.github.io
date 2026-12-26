import{_ as e,o,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"嵌入式网络抓包与诊断：Wireshark、tcpdump、lwIP stats 与 PHY 寄存器","description":"把抓包点、显示过滤器、PHY/MAC 计数器、lwIP 统计与驱动日志组成证据链，区分链路、协议栈、应用与对端问题，并给出可运行的 pcap 解析 Demo。","frontmatter":{"title":"嵌入式网络抓包与诊断：Wireshark、tcpdump、lwIP stats 与 PHY 寄存器","description":"把抓包点、显示过滤器、PHY/MAC 计数器、lwIP 统计与驱动日志组成证据链，区分链路、协议栈、应用与对端问题，并给出可运行的 pcap 解析 Demo。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/network-debug-tools.md","filePath":"embedded/14-protocol-stacks/network-debug-tools.md","lastUpdated":1798165895000}'),r={name:"embedded/14-protocol-stacks/network-debug-tools.md"};function a(s,t,c,p,i,u){return o(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · 网络抓包与诊断</div><h1>嵌入式网络抓包与诊断：Wireshark、tcpdump、lwIP stats 与 PHY 寄存器</h1><p class="doc-lead"> 抓包能让你看到线上的包，却看不到被 MAC 丢掉、被 ring 挤掉、被协议栈内存池拒绝的包；计数器能告诉你丢了多少， 却说不清丢在哪一跳。真正有效的网络排障，是把“抓包点、显示过滤器、PHY/MAC 计数器、lwIP 统计与驱动日志” 放在同一条时间轴上互相校验。本文给出证据链、可复制命令、一个能从 pcap 解析到分层结论的可运行 Demo， 并拆解“满屏重传其实是零窗口”这类误判。先读总览见 <a href="/embedded/04-engineering/network-stack.html">网络栈</a>， 物理层见 <a href="/embedded/14-protocol-stacks/ethernet-phy-mac.html">PHY/MAC bring-up</a>。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-ETH-07</span><span class="chip">14 · 协议栈与接口</span><span class="chip">对象：网络故障定位、抓包与协议栈观测</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 网络排障最常见的低效，是在错误的层反复试错：用 <code>ping</code> 证明“网络是通的”，却不知道 TCP 端口被 RST；看到 Wireshark 里 满屏重传就认定“丢包严重”，却忽略接收窗口已是 0；看到没有包就怀疑应用没发，实际是 PHY 链路或 ARP 先出了问题。 单看任何一个工具都会得到片面结论：抓包看不到被网卡丢弃的帧，计数器解释不了序列号与握手细节，PHY 寄存器也不会告诉你应用是否在读取。 因此做诊断前，先把问题写成一句话：“在哪两个端点之间、什么协议/端口、什么时间段、期望发生什么、实际观察到什么”， 再决定抓哪一段、看哪些计数器。 </p><p> 另一个前提是“先保证据，再改配置”。现场出问题时，很多人一边重启、换网线、调参数，一边说“好了”；等复现不了， 根因就永远不知道。可复用的做法是：先保存一份抓包与计数快照（包括时间、PHY 状态、MAC 错误、协议栈池错误、连接状态）， 再做单变量修改并验证。本文的 Demo 也会生成一个可被 Wireshark 打开的小 pcap 文件，方便把命令行解析结果与图形化工具对照。 </p><div class="callout key"><div class="callout-title">证据链的最小集合</div><ul><li><strong>抓包</strong>：证明“线上出现了什么”，回答顺序、字段、重传、窗口、RST/ICMP 等问题；前提是抓包点能看到对应方向。</li><li><strong>计数器</strong>：证明“数量与速率”，补抓包盲区（驱动丢弃、ring 溢出、CRC、ARP 失败、pbuf 池耗尽）。</li><li><strong>寄存器/状态</strong>：证明“配置与链路是否一致”，如 PHY 协商结果、MAC 速率/双工、VLAN 过滤、接口 up/down。</li><li><strong>日志</strong>：证明“时间顺序与上下文”，把内核、驱动、协议栈、应用与对端事件对齐到同一时钟。</li></ul></div><h2 id="抓包点与工具-在哪里抓决定你能证明什么" tabindex="-1">抓包点与工具：在哪里抓决定你能证明什么 <a class="header-anchor" href="#抓包点与工具-在哪里抓决定你能证明什么" aria-label="Permalink to &quot;抓包点与工具：在哪里抓决定你能证明什么&quot;">​</a></h2><p> 抓包的位置决定了证据的边界。在设备 Linux 上对 <code>eth0</code> 抓包，通常看到的是设备协议栈与网卡驱动之间的帧： 入方向在驱动向协议栈递交之前、出方向在驱动送出之后；它不能证明帧是否真的经过网线，也看不到被网卡或 DMA 在更早阶段丢弃的帧。 在服务器上抓，只能看到到达服务器的部分；中间交换机镜像（SPAN）能看到转发路径，但可能受镜像端口拥塞、VLAN 过滤与时间戳精度影响。 如果两端的抓包各自只看到“发出”和“收到”，还要核对抓包时间是否同步，否则谈“延迟”没有意义。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 常见抓包点的可见范围与盲区（以 Linux/嵌入式设备与交换机的常见实现为条件；镜像策略与内核版本会改变细节）</caption><thead><tr><th>抓包点</th><th>能看到什么</th><th>看不到/易误判什么</th><th>适用场景</th></tr></thead><tbody><tr><td>设备本机 <code>tcpdump</code>（<code>eth0</code>）</td><td>协议栈收发、MAC 驱动提交/收取的帧、VLAN 标签（<code>-e</code>）</td><td>被 NIC/DMA 在递交前丢弃的帧；抓包本身可能因 CPU 忙丢包；<code>-i any</code> 可能是 cooked 抓包而非以太网帧</td><td>看本端应用是否发、协议栈如何应答、重传与窗口</td></tr><tr><td>交换机镜像 / SPAN</td><td>经过该交换机的双向或单向流量，适合看“对端有没有回”</td><td>镜像口过载丢包；镜像过滤掉 VLAN 标签或被 VLAN 配置影响；时间戳来自镜像设备</td><td>定位“本端发了但对端没收到”还是“对端回了但本端没收到”</td></tr><tr><td>服务器/对端 <code>tcpdump</code></td><td>对端内核实际收到、发出、丢弃（视位置）的帧</td><td>更早的防火墙/负载均衡/NAT 丢包；容器/虚拟化命名空间差异</td><td>确认请求是否到达服务器、服务是否回 RST/无响应</td></tr><tr><td>Wireshark 图形分析</td><td>逐字段解析、相对序列号、专家信息、TCP 分析、TLS/HTTP 等上层解码</td><td>只依赖捕获路径的包；显示过滤器写错会“看不到”；相对 seq 与实际字段可能混淆</td><td>定位握手、重传、窗口、分片、TLS 握手等协议语义</td></tr><tr><td>硬件 TAP / 抓包设备</td><td>不依赖主机 CPU 的线速抓包与硬件时间戳</td><td>成本与部署；TAP 侧也需注意聚合/镜像配置与时钟基准</td><td>时序/偶发问题、工业网络与高吞吐场景；避免软件抓包扰动</td></tr></tbody></table></div><p> 工具使用上有几条容易踩的细节。第一，抓包过滤器（BPF）与 Wireshark 显示过滤器是两套语法：<code>tcpdump &#39;tcp port 502&#39;</code> 在抓包前就丢掉了其他包， 适合减负；Wireshark 的 <code>tcp.port == 502</code> 只是分析时隐藏，不影响已保存数据——想事后看别的流量，抓包时不要过滤太窄。 第二，要保存完整帧：<code>-s 0</code>（或 <code>--snapshot-length=0</code>）避免只截首部；要看 VLAN 标签用 <code>-e</code>，否则显示可能被解码器隐藏； 在 <code>-i any</code> 下抓到的可能是 Linux cooked 头而非 Ethernet II，不能按以太网偏移自行解析。第三，抓包可能丢包：tcpdump 结束时若提示 “packets dropped by kernel”，说明抓包本身不完整，不能据此断言“没收到”。第四，嵌入式/TSN 现场抓包会增加 CPU 与中断负担， 可能改变被测时序；实时性要求高的场合优先用交换机镜像或硬件 TAP，并记录抓包对系统的影响。 </p><pre><code># 设备侧（Linux）抓包：保存原始帧，便于 Wireshark 复核
tcpdump -i eth0 -nn -e -s 0 -w /tmp/eth0.pcap &#39;arp or icmp or tcp port 502&#39;
# 只抓 VLAN 100 的 SYN/RST，保留 VLAN 标签
tcpdump -i eth0 -nn -e &#39;vlan 100 and tcp[tcpflags] &amp; (tcp-syn|tcp-rst) != 0&#39;

# 用 tshark 提取字段（-Y 是显示过滤器，-e 指定字段）
tshark -r eth0.pcap -Y &#39;tcp.flags.syn == 1&#39; \\
  -T fields -e frame.time_relative -e ip.src -e tcp.srcport -e tcp.flags
tshark -r eth0.pcap -Y &#39;tcp.analysis.retransmission || tcp.analysis.zero_window&#39; \\
  -T fields -e frame.number -e ip.src -e tcp.seq -e tcp.window_size_value

# Linux 侧计数与连接状态（字段名因驱动/内核版本而异）
ip -s link show eth0
ethtool -S eth0 | grep -E &#39;rx_crc|rx_fifo|tx_timeout|rx_missed|rx_over&#39;
ss -tani &#39;sport = :1883&#39;
nstat -az | grep -E &#39;TcpRetransSegs|TcpExtListenDrops|TcpExtTCPZeroWindow&#39;

# Wireshark 中可用的显示过滤器（等价表达）：
#   arp.opcode == 2
#   icmp.type == 8
#   tcp.port == 502 &amp;&amp; tcp.flags.syn == 1
#   tcp.analysis.retransmission
#   tcp.analysis.zero_window
</code></pre><h2 id="读一个包-wireshark-里按层看字段" tabindex="-1">读一个包：Wireshark 里按层看字段 <a class="header-anchor" href="#读一个包-wireshark-里按层看字段" aria-label="Permalink to &quot;读一个包：Wireshark 里按层看字段&quot;">​</a></h2><p> 拿到 pcap 后，先看“问题属于哪一层”，再深入字段。一个实用的顺序是：<strong>链路层</strong>（Ethernet II、VLAN 标签、ARP 请求/应答、FCS 是否由网卡剥离）、 <strong>网络层</strong>（IP 源/目的、TTL、分片、协议号）、<strong>传输/控制层</strong>（ICMP 类型与代码、TCP 端口、SYN/FIN/RST、序列号、ACK、窗口、选项）、 <strong>应用层</strong>（HTTP 状态码、TLS alert、MQTT CONNACK 等）。Wireshark 的专家信息（Expert Info）会对重传、重复 ACK、零窗口、乱序给出提示， 但它是基于所抓到的报文推断的：抓包从连接中途开始、镜像漏包或乱序，都可能让分析器误标。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常用显示过滤器与它们能回答的问题（字段名以 Wireshark 当前版本为准；组合过滤器时注意 <code>&amp;&amp;</code>/<code>||</code> 与括号）</caption><thead><tr><th>问题</th><th>显示过滤器/字段</th><th>如何判读</th><th>注意</th></tr></thead><tbody><tr><td>地址解析是否发生</td><td><code>arp.opcode == 1</code>（请求）、<code>== 2</code>（应答）</td><td>有请求无应答 → 对端/网关未回或不在同 VLAN；应答源 MAC 是否符合</td><td>ARP 表满/老化造成的丢包在抓包上可能表现为“请求反复重发”</td></tr><tr><td>三层是否可达</td><td><code>icmp.type == 8</code>（回显请求）、<code>icmp.type == 0</code>（应答）、<code>icmp.type == 3</code>（不可达）</td><td>请求/应答成对；只有请求 → 回程或 ICMP 被过滤；ICMP 不可达看 code</td><td>ping 通只证明 ICMP 可达，不证明 TCP 端口或应用</td></tr><tr><td>连接是否建立</td><td><code>tcp.flags.syn == 1</code>、<code>tcp.flags.reset == 1</code>、<code>tcp.flags.fin == 1</code></td><td>SYN → SYN+ACK → ACK；有 SYN 后回 RST → 对端可达但端口拒绝/中间阻断</td><td>SYN 重传但没有应答：看 SYN 的源/目的与路径，别只看“连接超时”</td></tr><tr><td>丢包还是重传</td><td><code>tcp.analysis.retransmission</code>、<code>tcp.analysis.fast_retransmission</code>、<code>tcp.analysis.duplicate_ack</code></td><td>重复 ACK ≥3 可触发快速重传；RTO 重传看间隔；重传后是否恢复</td><td>分析器标记依赖上下文；抓包起点不全会误报，要结合 <code>tcp.seq/ack</code> 与计数</td></tr><tr><td>窗口是否卡住</td><td><code>tcp.analysis.zero_window</code>、<code>tcp.window_size</code> / <code>window_size_value</code>、<code>tcp.len</code></td><td>对端告示 Win=0，发送方停止发数据；后续 window update 恢复</td><td>窗口缩放选项会改变有效窗口；看相对序列号时关闭 Relative sequence numbers 对照原始值</td></tr><tr><td>上层协议错误</td><td><code>http.response.code</code>、<code>tls.alert_message</code>、<code>mqtt.conack.return_code</code>（如可用）</td><td>状态码/告警/返回码指向具体语义；TLS 握手错误常需配合时钟与证书</td><td>加密流量只能看握手与记录层；应用 payload 需密钥或应用日志</td></tr></tbody></table></div><p> 读序列号时要区分“相对”和“原始”。Wireshark 默认把序列号显示为相对值（便于阅读），但排查重传与抓包缺段时，最好打开 TCP 首选项关闭 “Relative sequence numbers”，或直接看原始字段；否则“seq 都一样”可能是相对值造成，而“重复 ACK”也要结合 ack 原始值判断。 另一个常见错觉是“没有重传就是没丢包”：发送方可能还没等到 RTO（RTO 可能数秒），或者丢的是纯 ACK（应用数据仍成功），或者丢包被 SACK/应用重试掩盖。 反过来，“有重传”也不等于链路丢包：零窗口、应用阻塞、接收端乱序、抓包点前后不一致都可能触发重传。把重传数、重复 ACK、窗口、RTT 与 MAC 错误 放一起看，才可能判断是链路损伤还是接收方不读。 </p><p> 对于“延迟”问题，抓包时间戳只能证明“经过抓包点的相对时刻”，不能自动给出端到端时间：抓包点 NTP/PTP 不同步、网卡时间戳与软件时间戳不同、 抓包本身阻塞都会引入偏差。工业或 TSN 场景应使用硬件时间戳与多抓包点同基准；普通 TCP 排障至少要在同一台设备上对比 SYN/ACK、数据与 ACK 的相对间隔， 并避免把“主机应用处理时间”算进网络 RTT。Wireshark 的 TCP 握手 RTT 取样与 \`tcp.analysis\` 中的重传标记都应在同步后的同一抓包点下理解。 </p><h2 id="计数器与寄存器-把抓不到的包补出来" tabindex="-1">计数器与寄存器：把抓不到的包补出来 <a class="header-anchor" href="#计数器与寄存器-把抓不到的包补出来" aria-label="Permalink to &quot;计数器与寄存器：把抓不到的包补出来&quot;">​</a></h2><p> 计数器补的是抓包看不到的部分。PHY 寄存器告诉你链路与自动协商状态（如 BMSR 的链路/协商完成位、BMCR 当前模式）；但不同 PHY 的错误计数在厂商扩展寄存器里， 并不是每个寄存器都能用“通用 Clause 22 表”读。MAC 计数器通常包括收发帧数、CRC/对齐错、FIFO 溢出、冲突、丢包等；不同驱动的统计字段名不同， 有的把若干错误合并，有的只统计到某个阶段。lwIP 侧则有内存池与 TCP 统计（<code>MEMP_*</code> 的 <code>used/max/err</code>、<code>TCP_STATS</code> 的重传/丢弃等）， 需要打开相应编译开关才能看到；Linux 侧可用 <code>ip -s link</code>、<code>ethtool -S</code>、<code>ss -tani</code>、<code>nstat</code> 与 <code>/proc/net/snmp</code>。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 各类观测源能证明什么、不能证明什么（统计字段与开关依赖驱动、内核版本与 lwIP 配置，表中为常见类别）</caption><thead><tr><th>观测源</th><th>能证明</th><th>不能证明/易误读</th><th>读法与陷阱</th></tr></thead><tbody><tr><td>PHY 寄存器（BMSR/BMCR、厂商扩展）</td><td>链路、协商结果、速率/双工；部分 PHY 的错误计数</td><td>MAC 是否正确配置；协议栈是否收到；厂商私有寄存器需手册</td><td>BMSR link 位带锁存语义，常需连读；先确认读的是正确 PHY 地址</td></tr><tr><td>MAC/DMA 计数（驱动统计）</td><td>帧收发数、CRC/对齐/FIFO/溢出/丢包、ring 拥塞迹象</td><td>错误发生在 MAC 之前还是之后；计数定义因驱动而异</td><td>看区间增量而非绝对值；32 位计数会回绕；先对齐统计口径再对比</td></tr><tr><td>lwIP 统计（<code>stats_display()</code>、<code>MEMP_*</code>）</td><td>pbuf/PCB/段/邮箱等资源是否耗尽；重传/丢弃计数</td><td>具体哪条连接；应用是否读得慢；需有统计开关</td><td>看 <code>used/max/err</code> 趋势；池满时先查所有权与回收，不只看总数</td></tr><tr><td>Linux <code>ss</code>/<code>nstat</code>/<code>/proc/net/snmp</code></td><td>连接状态、重传、rwnd/cwnd、RTT、丢包与 listen 丢弃</td><td>故障具体在哪一跳；抓包与统计时间是否同一窗口</td><td><code>ss -tani</code> 看连接；<code>nstat -az</code> 看增量；与抓包同时间段对齐</td></tr><tr><td>抓包自身的丢包/裁剪统计</td><td>抓包是否完整（snaplen 是否截断、内核是否丢包）</td><td>网络本身丢包（不要把抓包工具丢包当网络丢包）</td><td>tcpdump 结束提示、Wireshark 分组长度；必要时缩短抓包、增大缓冲或改用硬件</td></tr></tbody></table></div><p> 以 lwIP 为例，打开 <code>LWIP_STATS</code>、<code>MEMP_STATS</code> 与 <code>LWIP_STATS_DISPLAY</code> 后，周期性调用 <code>stats_display()</code> 可看到各内存池与协议的计数。 看的时候要区分“池被占满”与“池错误增加”：前者只是当前 <code>used</code> 接近上限，可能是正常高峰；后者（<code>err</code>）说明分配失败真的发生。 再结合 <code>MEMP_TCP_PCB</code>、<code>MEMP_PBUF_POOL</code>、<code>MEMP_TCP_SEG</code> 与 mailbox 的峰值，才能判断是连接泄漏、在途数据过多还是中断/线程处理不过来。 Linux 上 <code>ethtool -S</code> 的名字因驱动而变，不要因为某文档里有 <code>rx_crc_errors</code> 就假设自己的驱动也有；先用 <code>ethtool -i</code> 确认驱动与固件， 再对照该驱动的统计定义。计数器的差值比单次快照更重要：先记基线与时间窗，再算每秒增量；负载变化时也要看比例而不是绝对值。 </p><p> 还有一类“看起来是网络、其实是资源”的证据：MAC 的 RX FIFO 溢出、DMA ring 的丢弃、lwIP 的 <code>pbuf_alloc</code> 失败，都会表现为“本端有发送、 对端也收到了，但应用少数据”。抓包可能完全正常（因为包到过协议栈或已发出），而计数器与内存池错误才是根因。反过来，如果抓包显示包压根没发出， 先查 MAC/PHY 与发送队列，不要先改 lwIP 池大小。若需要更细的 MAC/DMA 证据，见 <a href="/embedded/14-protocol-stacks/ethernet-dma-driver.html">以太网 DMA 驱动</a>；若需要 PHY 寄存器逐位判读，见 <a href="/embedded/14-protocol-stacks/ethernet-phy-mac.html">PHY/MAC bring-up</a>。 </p><h2 id="可运行-demo-从-pcap-到分层结论" tabindex="-1">可运行 Demo：从 pcap 到分层结论 <a class="header-anchor" href="#可运行-demo-从-pcap-到分层结论" aria-label="Permalink to &quot;可运行 Demo：从 pcap 到分层结论&quot;">​</a></h2><p> 下面这段脚本只用 Python 标准库，完成一个完整的小闭环：先构造 6 个真实格式的以太网帧（ARP 请求/应答、ICMP 回显请求/应答、TCP SYN、 RST+ACK），写入 <code>mini_case.pcap</code>；再用自己写的解析器读回 pcap，计算/校验 IP、ICMP、TCP 校验和，解析 TCP 选项与标志； 最后把“PHY 状态 + MAC 计数 + lwIP 内存池错误 + 抓包结论”合成一次分层判断，并给出几个反事实对照。场景是：设备 10.0.0.5 ping 10.0.0.42 正常，但连接 10.0.0.42:502 被拒绝；抓包和证据链要证明问题在“对端端口/服务”而不是本端 PHY 或内存。所有帧都是构造样本，不是现场流量。 </p><pre><code>&quot;&quot;&quot;EMB-ETH-07 Demo: build a small pcap, parse it back, and fuse evidence.
Standard library only. Run: python demo7_capture.py  -&gt; writes mini_case.pcap
The packets are constructed; open the file in Wireshark to inspect the same frames.
&quot;&quot;&quot;
import socket
import struct

CLIENT_MAC = bytes.fromhex(&quot;020000000005&quot;)
SERVER_MAC = bytes.fromhex(&quot;020000000042&quot;)
BCAST = b&quot;\\xff&quot; * 6
CLIENT_IP, SERVER_IP = &quot;10.0.0.5&quot;, &quot;10.0.0.42&quot;


def mac(s):
    return bytes.fromhex(s.replace(&quot;:&quot;, &quot;&quot;))


def checksum(data):
    if len(data) % 2:
        data += b&quot;\\x00&quot;
    s = sum(struct.unpack(&quot;!%dH&quot; % (len(data) // 2), data))
    while s &gt;&gt; 16:
        s = (s &amp; 0xFFFF) + (s &gt;&gt; 16)
    return (~s) &amp; 0xFFFF


def eth(dst, src, etype, payload):
    return dst + src + struct.pack(&quot;!H&quot;, etype) + payload


def machex(b):
    return &quot;:&quot;.join(&quot;%02x&quot; % v for v in b)


def arp(op, sha, spa, tha, tpa):
    return struct.pack(&quot;!HHBBH6s4s6s4s&quot;, 1, 0x0800, 6, 4, op,
                       sha, socket.inet_aton(spa), tha, socket.inet_aton(tpa))


def ipv4(src, dst, proto, payload, ident=0x1234, ttl=64):
    hdr = struct.pack(&quot;!BBHHHBBH4s4s&quot;, 0x45, 0, 20 + len(payload), ident,
                      0x4000, ttl, proto, 0,
                      socket.inet_aton(src), socket.inet_aton(dst))
    csum = checksum(hdr)
    hdr = hdr[:10] + struct.pack(&quot;!H&quot;, csum) + hdr[12:]
    return hdr + payload


def icmp(typ, code, ident, seq, payload):
    hdr = struct.pack(&quot;!BBHHH&quot;, typ, code, 0, ident, seq)
    csum = checksum(hdr + payload)
    return hdr[:2] + struct.pack(&quot;!H&quot;, csum) + hdr[4:] + payload


def tcp(src, dst, sport, dport, seq, ack, flags, win, options=b&quot;&quot;, payload=b&quot;&quot;):
    off = (20 + len(options)) // 4
    hdr = struct.pack(&quot;!HHIIBBHHH&quot;, sport, dport, seq, ack,
                      off &lt;&lt; 4, flags, win, 0, 0)
    seg = hdr + options + payload
    pseudo = struct.pack(&quot;!4s4sBBH&quot;, socket.inet_aton(src),
                         socket.inet_aton(dst), 0, 6, len(seg))
    csum = checksum(pseudo + seg)
    hdr = hdr[:16] + struct.pack(&quot;!H&quot;, csum) + hdr[18:]
    return hdr + options + payload


# --- build packets -------------------------------------------------------
arp_req = eth(BCAST, CLIENT_MAC, 0x0806,
              arp(1, CLIENT_MAC, CLIENT_IP, b&quot;\\x00&quot; * 6, SERVER_IP))
arp_rep = eth(CLIENT_MAC, SERVER_MAC, 0x0806,
              arp(2, SERVER_MAC, SERVER_IP, CLIENT_MAC, CLIENT_IP))
icmp_req = eth(SERVER_MAC, CLIENT_MAC, 0x0800,
               ipv4(CLIENT_IP, SERVER_IP, 1,
                    icmp(8, 0, 0x1111, 1, b&quot;ping-demo&quot;.ljust(16, b&quot;.&quot;))))
icmp_rep = eth(CLIENT_MAC, SERVER_MAC, 0x0800,
               ipv4(SERVER_IP, CLIENT_IP, 1,
                    icmp(0, 0, 0x1111, 1, b&quot;ping-demo&quot;.ljust(16, b&quot;.&quot;))))
SACK = b&quot;\\x04\\x02&quot;
WS = b&quot;\\x03\\x03\\x07&quot;
MSS = b&quot;\\x02\\x04\\x05\\xb4&quot;
syn_opts = MSS + SACK + WS + b&quot;\\x01&quot; + b&quot;\\x00\\x00&quot;   # 12 bytes
syn = eth(SERVER_MAC, CLIENT_MAC, 0x0800,
          ipv4(CLIENT_IP, SERVER_IP, 6,
               tcp(CLIENT_IP, SERVER_IP, 40000, 502, 1000, 0, 0x02,
                   64240, syn_opts)))
rst = eth(CLIENT_MAC, SERVER_MAC, 0x0800,
          ipv4(SERVER_IP, CLIENT_IP, 6,
               tcp(SERVER_IP, CLIENT_IP, 502, 40000, 0, 1001, 0x14, 0)))

packets = [
    (1700000000, 0, arp_req),
    (1700000000, 12000, arp_rep),
    (1700000000, 20000, icmp_req),
    (1700000000, 24000, icmp_rep),
    (1700000001, 0, syn),
    (1700000001, 200000, rst),
]

PCAP_PATH = &quot;mini_case.pcap&quot;
with open(PCAP_PATH, &quot;wb&quot;) as f:
    f.write(struct.pack(&quot;&lt;IHHIIII&quot;, 0xA1B2C3D4, 2, 4, 0, 0, 65535, 1))
    for sec, usec, frame in packets:
        f.write(struct.pack(&quot;&lt;IIII&quot;, sec, usec, len(frame), len(frame)))
        f.write(frame)
print(&quot;wrote %s with %d frames (open it in Wireshark)&quot; % (PCAP_PATH, len(packets)))


# --- parse the pcap back -------------------------------------------------
def parse_options(opts):
    out, i = [], 0
    while i &lt; len(opts):
        kind = opts[i]
        if kind == 0:
            break
        if kind == 1:
            i += 1
            continue
        ln = opts[i + 1]
        val = opts[i + 2:i + ln]
        if kind == 2 and len(val) == 2:
            out.append(&quot;MSS=%d&quot; % struct.unpack(&quot;!H&quot;, val)[0])
        elif kind == 3 and len(val) == 1:
            out.append(&quot;WS=%d&quot; % val[0])
        elif kind == 4:
            out.append(&quot;SACK_PERM&quot;)
        else:
            out.append(&quot;opt%d&quot; % kind)
        i += ln
    return out


def flags_text(fl):
    names = []
    for bit, name in ((0x02, &quot;SYN&quot;), (0x10, &quot;ACK&quot;), (0x08, &quot;PSH&quot;),
                      (0x01, &quot;FIN&quot;), (0x04, &quot;RST&quot;), (0x20, &quot;URG&quot;)):
        if fl &amp; bit:
            names.append(name)
    return &quot;,&quot;.join(names) or &quot;-&quot;


def parse_frame(frame):
    dst, src = frame[0:6], frame[6:12]
    etype = struct.unpack_from(&quot;!H&quot;, frame, 12)[0]
    info = dict(dst=dst, src=src, etype=etype)
    if etype == 0x0806:
        op = struct.unpack_from(&quot;!H&quot;, frame, 20)[0]
        sha, spa = frame[22:28], socket.inet_ntoa(frame[28:32])
        tha, tpa = frame[32:38], socket.inet_ntoa(frame[38:42])
        info.update(kind=&quot;ARP&quot;, op=op, sha=sha, spa=spa, tha=tha, tpa=tpa,
                    csum=&quot;n/a&quot;)
    elif etype == 0x0800:
        ihl = (frame[14] &amp; 0x0F) * 4
        total = struct.unpack_from(&quot;!H&quot;, frame, 16)[0]
        proto = frame[23]
        ipok = checksum(frame[14:14 + ihl]) == 0
        srcip = socket.inet_ntoa(frame[26:30])
        dstip = socket.inet_ntoa(frame[30:34])
        l4 = frame[14 + ihl:14 + total]
        info.update(kind=&quot;IP&quot;, proto=proto, srcip=srcip, dstip=dstip,
                    ipok=ipok)
        if proto == 1:
            typ, code = l4[0], l4[1]
            info.update(kind=&quot;ICMP&quot;, itype=typ, icode=code,
                        csum=&quot;OK&quot; if checksum(l4) == 0 else &quot;BAD&quot;)
        elif proto == 6:
            sport, dport, seq, ack, offb, fl = struct.unpack_from(&quot;!HHIIBB&quot;, l4, 0)
            hlen = (offb &gt;&gt; 4) * 4
            win = struct.unpack_from(&quot;!H&quot;, l4, 14)[0]
            pseudo = struct.pack(&quot;!4s4sBBH&quot;, socket.inet_aton(srcip),
                                 socket.inet_aton(dstip), 0, 6, len(l4))
            info.update(kind=&quot;TCP&quot;, sport=sport, dport=dport, seq=seq,
                        ack=ack, flags=fl, win=win,
                        opts=parse_options(l4[20:hlen]),
                        csum=&quot;OK&quot; if checksum(pseudo + l4) == 0 else &quot;BAD&quot;)
    return info


data = open(PCAP_PATH, &quot;rb&quot;).read()
magic = struct.unpack_from(&quot;&lt;I&quot;, data, 0)[0]
assert magic == 0xA1B2C3D4
off, records = 24, []
while off &lt; len(data):
    sec, usec, incl, orig = struct.unpack_from(&quot;&lt;IIII&quot;, data, off)
    off += 16
    records.append((sec, usec, data[off:off + incl]))
    off += incl

print(&quot;\\n=== parsed mini_case.pcap ===&quot;)
summary = dict(arp_reply=False, icmp_reply=False, syn=0, synack=0, rst=0)
base_sec = records[0][0] if records else 0
for i, (sec, usec, frame) in enumerate(records, 1):
    x = parse_frame(frame)
    stamp = &quot;%.3f&quot; % ((sec - base_sec) + usec / 1e6)
    if x[&quot;kind&quot;] == &quot;ARP&quot;:
        if x[&quot;op&quot;] == 1:
            print(&quot;#%d t=%s ARP who-has %s tell %s (%s)&quot; %
                  (i, stamp, x[&quot;tpa&quot;], x[&quot;spa&quot;], machex(x[&quot;sha&quot;])))
        else:
            summary[&quot;arp_reply&quot;] = True
            print(&quot;#%d t=%s ARP %s is-at %s (csum=%s)&quot; %
                  (i, stamp, x[&quot;spa&quot;], machex(x[&quot;sha&quot;]), x[&quot;csum&quot;]))
    elif x[&quot;kind&quot;] == &quot;ICMP&quot;:
        if x[&quot;itype&quot;] == 0:
            summary[&quot;icmp_reply&quot;] = True
        print(&quot;#%d t=%s ICMP type=%d code=%d %s -&gt; %s csum=%s&quot; %
              (i, stamp, x[&quot;itype&quot;], x[&quot;icode&quot;], x[&quot;srcip&quot;], x[&quot;dstip&quot;],
               x[&quot;csum&quot;]))
    elif x[&quot;kind&quot;] == &quot;TCP&quot;:
        if x[&quot;flags&quot;] &amp; 0x02 and not (x[&quot;flags&quot;] &amp; 0x10):
            summary[&quot;syn&quot;] += 1
        if x[&quot;flags&quot;] &amp; 0x12 == 0x12:
            summary[&quot;synack&quot;] += 1
        if x[&quot;flags&quot;] &amp; 0x04:
            summary[&quot;rst&quot;] += 1
        print(&quot;#%d t=%s TCP %s:%d -&gt; %s:%d [%s] seq=%d ack=%d win=%d %s csum=%s&quot; %
              (i, stamp, x[&quot;srcip&quot;], x[&quot;sport&quot;], x[&quot;dstip&quot;], x[&quot;dport&quot;],
               flags_text(x[&quot;flags&quot;]), x[&quot;seq&quot;], x[&quot;ack&quot;], x[&quot;win&quot;],
               &quot;,&quot;.join(x[&quot;opts&quot;]), x[&quot;csum&quot;]))

print(&quot;\\nsummary:&quot;, summary)


def classify(link, arp_reply, icmp_reply, syn, synack, rst, memp_err):
    if not link:
        return &quot;L1/L2: PHY link is down; check cable, PHY reset, strap and interface mode&quot;
    if not arp_reply:
        return &quot;L2/L3: ARP resolution failed; check VLAN/ACL, peer or gateway, ARP table&quot;
    if not icmp_reply:
        return &quot;L3: ARP resolved but ICMP reply missing; check IP/mask/gateway/filter path&quot;
    if rst:
        return &quot;L4/remote: peer reachable; TCP received RST (port closed/rejected); check service/ACL&quot;
    if synack:
        return &quot;L4 OK: handshake completes; move to TLS/app/server logs&quot;
    if syn:
        return &quot;L4/remote: SYN sent, no SYN-ACK/RST; remote service/filter or return path&quot;
    return &quot;no probe; collect a directed capture&quot;


print(&quot;\\n=== evidence fusion (PHY + MAC + lwIP + capture) ===&quot;)
snapshot = dict(link=True, arp_reply=summary[&quot;arp_reply&quot;],
                icmp_reply=summary[&quot;icmp_reply&quot;], syn=summary[&quot;syn&quot;],
                synack=summary[&quot;synack&quot;], rst=summary[&quot;rst&quot;], memp_err=0)
print(&quot;PHY : BMSR=0x792D link=1 an_complete=1; BMCR=0x1140 -&gt; 1000 full&quot;)
print(&quot;MAC : tx_pkts=128 rx_pkts=131 rx_crc_err=0 rx_fifo_err=0&quot;)
print(&quot;lwIP: memp_err=0; TCP PCB used=4/16&quot;)
print(&quot;capture -&gt;&quot;, classify(**snapshot))
print(&quot;counterfactual A (no ARP reply) -&gt;&quot;,
      classify(True, False, False, 1, 0, 0, 0))
print(&quot;counterfactual B (ARP/ICMP ok, 3 SYN, no reply) -&gt;&quot;,
      classify(True, True, True, 3, 0, 0, 0))
print(&quot;counterfactual C (SYN-ACK seen) -&gt;&quot;,
      classify(True, True, True, 1, 1, 0, 0))
</code></pre><p> 运行：保存为 <code>pcap_evidence.py</code>，执行 <code>python pcap_evidence.py</code>（Python 3.8+，仅标准库）。脚本会在当前目录生成 <code>mini_case.pcap</code>，可用 Wireshark 打开并套用 <code>arp || icmp || tcp.port == 502</code> 观察同一组帧。实际输出如下： </p><pre><code>wrote mini_case.pcap with 6 frames (open it in Wireshark)

=== parsed mini_case.pcap ===
#1 t=0.000 ARP who-has 10.0.0.42 tell 10.0.0.5 (02:00:00:00:00:05)
#2 t=0.012 ARP 10.0.0.42 is-at 02:00:00:00:00:42 (csum=n/a)
#3 t=0.020 ICMP type=8 code=0 10.0.0.5 -&gt; 10.0.0.42 csum=OK
#4 t=0.024 ICMP type=0 code=0 10.0.0.42 -&gt; 10.0.0.5 csum=OK
#5 t=1.000 TCP 10.0.0.5:40000 -&gt; 10.0.0.42:502 [SYN] seq=1000 ack=0 win=64240 MSS=1460,SACK_PERM,WS=7 csum=OK
#6 t=1.200 TCP 10.0.0.42:502 -&gt; 10.0.0.5:40000 [ACK,RST] seq=0 ack=1001 win=0  csum=OK

summary: {&#39;arp_reply&#39;: True, &#39;icmp_reply&#39;: True, &#39;syn&#39;: 1, &#39;synack&#39;: 0, &#39;rst&#39;: 1}

=== evidence fusion (PHY + MAC + lwIP + capture) ===
PHY : BMSR=0x792D link=1 an_complete=1; BMCR=0x1140 -&gt; 1000 full
MAC : tx_pkts=128 rx_pkts=131 rx_crc_err=0 rx_fifo_err=0
lwIP: memp_err=0; TCP PCB used=4/16
capture -&gt; L4/remote: peer reachable; TCP received RST (port closed/rejected); check service/ACL
counterfactual A (no ARP reply) -&gt; L2/L3: ARP resolution failed; check VLAN/ACL, peer or gateway, ARP table
counterfactual B (ARP/ICMP ok, 3 SYN, no reply) -&gt; L4/remote: SYN sent, no SYN-ACK/RST; remote service/filter or return path
counterfactual C (SYN-ACK seen) -&gt; L4 OK: handshake completes; move to TLS/app/server logs
</code></pre><p> 解析输出显示：ARP 请求/应答在 12 ms 内完成；ICMP 回显请求/应答成对且校验和正确；TCP SYN 携带 MSS=1460、SACK_PERM、窗口缩放 7； 1.2 s 时收到来自 10.0.0.42:502 的 RST+ACK，ack=1001。于是证据链给出：PHY 与 MAC 无错误、lwIP 无内存池错误、ARP 与 ICMP 正常， SYN 得到 RST → 对端可达但端口拒绝/被中间设备主动重置，下一步查 502 服务是否监听、ACL/防火墙或端口是否写错，而不是重刷 PHY 或加大 pbuf 池。 反事实对照进一步说明同一个 SYN 在不同证据下结论会变：没有 ARP 应答时应在二层解析；ARP/ICMP 正常但 SYN 无应答时应在远端服务/过滤/回程； 看到 SYN-ACK 时则应把排查转到 TLS、应用与服务器日志。 </p><p> 验证与边界：打开生成的 pcap 后，先在 Wireshark 中用 <code>arp.opcode == 2</code> 确认应答、<code>icmp.type == 8</code> 看请求、 <code>tcp.flags.syn == 1</code> 看 SYN、<code>tcp.flags.reset == 1</code> 看 RST；再把 SYN 的 ack 与 RST 的 ack 对照，检查序列号逻辑。 可修改脚本里的 <code>arp_rep</code>（不写入 pcap）复现“没有 ARP 应答”的场景，或改目的端口/标志位观察分类结果；也可以把脚本的 RST 帧替换为无响应的 3 次 SYN 重传（参考 <code>tcpip-internals</code> 的重传时序）观察反事实 B。脚本只支持 little-endian classic pcap、以太网 II 与未加密的 IPv4； 不解析 VLAN、IPv6 分片、TLS 解密、SCTP；校验和与 TCP 分析只覆盖本 Demo 的样本，真实抓包仍应用 Wireshark/tshark 的协议解析与专家信息交叉验证。 </p><h2 id="失效反例-重传不是丢包-是零窗口" tabindex="-1">失效反例：重传不是丢包，是零窗口 <a class="header-anchor" href="#失效反例-重传不是丢包-是零窗口" aria-label="Permalink to &quot;失效反例：重传不是丢包，是零窗口&quot;">​</a></h2><p> 一次“升级后上报变慢”的现场，设备侧抓包出现大量重传，工程师把 RTO 调短、加大重传次数，问题反而更糟。把抓包按 TCP 分析展开后发现， 对端接收窗口已经降到 0，且后续没有窗口更新；抓包里“重传”的其实是发送方在零窗口期间发的探测/重传，并非链路持续丢包。再查对端： 负责消费数据的任务在等文件写入，读取线程被阻塞，<code>rwnd</code> 一直为 0；写入结束后才恢复。设备侧 MAC 的 CRC、FIFO 错误为零， lwIP 的 pbuf 错误也没有增长，这些都不支持“链路损伤”或“本地缓冲不足”的判断。 </p><pre><code>现场证据形态（示意，非本机实测；字段名与界面以所用版本为准）：
抓包分析：
  tcp.analysis.retransmission 命中多次，但 tcp.analysis.zero_window 同时出现
  服务器通告 Win=0；之后长时间没有 window update
  SYN/ACK 与数据包均到达、无重复 ACK 风暴；MAC 计数 rx_crc_err=0 rx_fifo_err=0
连接状态（对端 Linux）：
  ss -tni &#39;sport = :1883&#39;  ... rwnd:0 ... Recv-Q 接近接收缓冲上限
协议栈统计：
  lwIP: MEMP_PBUF_POOL.err 与 TCP retransmit 计数上升；MEMP_TCP_PCB 未满
判读：重传只是结果。接收端应用不读 → 零窗口 → 发送方探询/重传；
      本端链路无 CRC、无 FIFO 溢出、无 pbuf 失败，不应优先改 PHY 或 RTO。
</code></pre><p> 定位步骤：先在两端同一时间窗抓包，确认零窗口是谁通告的、是否有 window update；再在接收端看 <code>ss -tni</code> 的 <code>rwnd</code> 与接收队列、 应用线程的阻塞点（文件写入、日志、锁、TLS 加密）；lwIP 侧看 <code>tcp_recved()</code> 是否在消费后调用、回调是否卡住。修复应让接收方及时读取并 扩大/正确管理缓冲，建立背压（应用写不下时限制上游），而不是把 RTO 调短或让发送方盲目重传；否则只会增加无效流量与队列压力。 验证标准是“接收窗口在稳态下不长期为 0、发送方重传率回到正常、端到端时延稳定”，而不是“抓包里暂时看不到重传”。 </p><p> 另一个容易误判的反例是“抓包点选错”：在设备上看到 SYN 已发出，就认为端到端是通的；但若问题发生在设备到交换机的 VLAN 或镜像口 之后，设备侧抓包无法证明。此时应在交换机镜像口与服务器同时抓包，并核对 VLAN 标签、ARP 与时间戳；若只在两端分别看到“发出/未收到”， 再沿中间设备查 ACL、风暴抑制、FDB/组播表与端口错误。抓包工具本身若提示内核丢包（dropped by kernel），也要先解决抓包完整性， 否则任何“没有看到”的结论都不成立。 </p><h2 id="证据组合速查与现场定位顺序" tabindex="-1">证据组合速查与现场定位顺序 <a class="header-anchor" href="#证据组合速查与现场定位顺序" aria-label="Permalink to &quot;证据组合速查与现场定位顺序&quot;">​</a></h2><p> 把证据组合成结论时，先问“还缺哪个方向”。下表是常见组合的速查，适用于以太网 IPv4/TCP 的常规设备；工业 VLAN、TSN 或加密流量的附加条件见对应章节。 表中的“结论”是默认解释，不是唯一解释；若证据相互矛盾，优先检查抓包点、时钟、统计时间窗与数据完整性，而不是硬套表格。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 证据组合到分层结论的速查（默认解释；若计数器、抓包与日志矛盾，先核对抓包完整性、时钟与统计口径）</caption><thead><tr><th>证据组合</th><th>倾向于</th><th>下一步</th></tr></thead><tbody><tr><td>PHY link down / 无 PHY ID；MAC 无收发</td><td>L1/管理面：供电、复位、时钟、MDIO、接口模式</td><td>读 PHY 寄存器；量时钟与复位；查 strap；见 PHY/MAC 篇</td></tr><tr><td>link up；MAC TX 增长、RX 不增长；ARP 请求无应答</td><td>L2/对端或中间：VLAN、ACL、ARP 表、对端未回</td><td>交换机镜像抓包；查 ARP/邻居表与 VLAN；确认对端是否在线</td></tr><tr><td>ARP 有应答；ICMP 有请求无应答</td><td>L3/回程：地址配置、路由、ICMP 过滤</td><td>核对 IP/掩码/网关与 TTL；两端抓包判断请求是否到达；查过滤规则</td></tr><tr><td>ARP/ICMP 正常；SYN 无 SYN-ACK/RST；多次重传</td><td>L4/远端：服务未监听、端口过滤、回程或中间策略</td><td>在服务器抓包；查监听端口与 ACL；从另一客户端复测；看是否有 SYN-ACK 被丢</td></tr><tr><td>ARP/ICMP 正常；SYN 收到 RST</td><td>对端可达但端口拒绝/被主动重置（也可能是中间设备）</td><td>核对目标端口/协议；查服务与安全策略；看 RST 的源与 IP TTL</td></tr><tr><td>抓包有重传；同时 Win=0；MAC/lwIP 错误为 0</td><td>接收端应用不读/缓冲满导致零窗口（重传是结果）</td><td>查接收端 <code>rwnd</code> 与消费线程；修背压；不要先改 RTO</td></tr><tr><td>MAC CRC/对齐/FIFO 错误上升；重传与错误同时出现</td><td>L1/L2 物理或接口问题、缓冲/中断处理不足</td><td>核对 PHY 错误、线缆/终端、RGMII 时序、ring 与中断合并；见 DMA 篇</td></tr><tr><td>抓包正常；lwIP <code>MEMP_*</code> 错误增长；重传或丢包</td><td>协议栈资源/内存或线程处理不足</td><td>看 pbuf/PCB/段/邮箱峰值与回收；见 lwIP 篇；区分应用慢与池泄漏</td></tr></tbody></table></div><p> 现场定位建议按“代价从低到高、从本端到远端”的顺序：第一轮只读现成证据（PHY/MAC 计数、lwIP stats、已保存日志、交换机端口统计）；第二轮在设备侧 抓一段有代表性的流量（同时记录时间窗与配置）；第三轮在服务器/镜像口对照；最后才做单变量变更（改 PHY 延迟、VLAN、ACL、pool 大小、MSS 等）。 每次变更后都要回到同一套指标验证，并保存前后证据。不要同时修改多个参数，否则即使恢复也无法知道原因；也不要把“对端重启后好了”当成根因已排除， 应把它视为“连接状态被清空”的旁证，继续检查是否还会复发。 </p><ol class="steps"><li><strong>定义问题与时间窗</strong>：写清端点、协议/端口、期望与实际、起止时间、是否可复现；先保存日志与计数快照，再改配置。</li><li><strong>确认抓包点与方向</strong>：设备/服务器/镜像口各自能看到什么；必要时用两端或镜像抓包；记录抓包命令、snaplen、过滤器与时钟来源。</li><li><strong>先看 L1/L2</strong>：PHY link 与协商、MAC 收发/CRC/FIFO/冲突、VLAN 标签与过滤、ARP/NDP；确认不是根本没发出或没收到。</li><li><strong>再看 L3/L4</strong>：ARP 应答、ICMP 类型/代码、SYN/SYN-ACK/RST、重传与重复 ACK；用关闭相对序列号后的 seq/ack 核对。</li><li><strong>窗口与等待</strong>：检查 Win=0、<code>rwnd</code>、接收队列与消费线程；区分“链路丢了”与“接收方不读”。</li><li><strong>资源与线程</strong>：lwIP 的 <code>MEMP_*</code>/pbuf 错误、邮箱与 TCP 段；Linux 的 <code>ss</code>/<code>nstat</code>；确认没有抓包自身丢包或统计窗口错位。</li><li><strong>对端与中间设备</strong>：服务器是否收到、是否回 RST/无响应；VLAN/ACL/代理/防火墙/负载均衡是否改写或丢弃；交换机 FDB 与组播表。</li><li><strong>验证与回归</strong>：在目标流量、弱网、故障注入与重启后重复验证；确认恢复时间、重传率、窗口与资源趋势都回到预期。</li><li><strong>留证据与结论</strong>：记录抓包文件与哈希、命令与时间、关键字段、计数器增量、配置变更与结论；注明哪些是事实、哪些是推断。</li><li><strong>不要越界下结论</strong>：ping 通不等于 TCP/应用可用；抓包没有不等于网络没包；计数器增长不等于根因；没有同一时间窗的证据就不做强因果判断。</li></ol><p> 一句话收束：抓包回答“线上是什么”，计数器回答“少了多少、为什么没到”，寄存器回答“链路和接口配得对不对”，日志回答“时间顺序和上下文”。 把它们放在同一时间窗内，先证伪最便宜的层，再向远端与协议栈深处推进，比反复换线、换交换机或调大参数更快定位。协议层的状态与时间预算分别见 <a href="/embedded/14-protocol-stacks/tcpip-internals.html">TCP/IP 在嵌入式的真实边界</a> 与 <a href="/embedded/14-protocol-stacks/lwip-stack.html">lwIP 协议栈</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><div class="sources"><ol><li><b>A</b>：RFC 826（ARP）、RFC 792（ICMP）、RFC 9293（TCP）与 IEEE 802.3-2022（Ethernet）——帧、地址解析、ICMP 类型/代码、TCP 标志/序列号/窗口与校验和的定义；Demo 的字段解析以这些规范为准。</li><li><b>A</b>：Linux 内核文档 <code>Documentation/networking/</code>（含 <code>ip-sysctl.rst</code>、驱动与统计说明）以及 <code>ip</code>/<code>ss</code>/<code>ethtool</code>/<code>tcpdump</code> 手册页——本机抓包位置、统计字段、TCP 诊断与计数语义；具体字段依赖驱动与内核版本。</li><li><b>A</b>：目标 PHY 数据手册与 IEEE 802.3 Clause 22 管理寄存器定义——BMSR/BMCR、链路与协商状态、厂商扩展错误计数；不同 PHY 的寄存器页与位定义差异很大。</li><li><b>B</b>：Wireshark User&#39;s Guide 与 <code>tshark</code> 手册、libpcap/pcap 文件格式文档——显示过滤器、TCP 分析字段、pcap 文件头与抓包点限制；字段名与分析行为随版本变化。</li><li><b>B</b>：lwIP 官方文档与 2.x 源码（<code>src/core/stats.c</code>、<code>src/include/lwip/stats.h</code>、<code>opt.h</code>）——<code>LWIP_STATS</code>、<code>MEMP_STATS</code>、<code>stats_display()</code> 与各资源池的统计口径；具体输出格式随版本与配置而变。</li><li><b>B</b>：Linux 内核 <code>Documentation/networking/</code> 与驱动源码中的抓包/统计实现（如 <code>drivers/net/</code> 下网卡驱动）——为什么抓包点与驱动计数可能不一致；不同网卡与内核版本的实现差异需实测核对。</li><li><b>C</b>：Chris Sanders《Practical Packet Analysis》、Laura Chappell《Wireshark Network Analysis》等抓包分析教材——按层读包、TCP 分析与排障流程的通用方法；教材示例需结合具体协议版本与实现。</li><li><b>D</b>：本文“重传实为零窗口”“抓包点选错”等失效反例来自脱敏工程复盘；Demo 的 <code>mini_case.pcap</code> 是脚本构造的报文，PHY/MAC/lwIP 快照数值为示意，不代表任何真实设备或现场测量。</li></ol></div><p> 边界：本文聚焦以太网 IPv4、常见 TCP/UDP/ICMP 与 PHY/MAC 观测，不覆盖无线空口抓包、TLS 解密、交换机数据面编程、TSN 硬件时间戳的完整验证； 这些分别见无线连接、TLS/应用协议、工业以太网与 TSN 章节。抓包分析受抓包点、时间同步、软件版本与数据完整性影响，任何结论都应在同一时间窗内 用多种证据交叉验证；截至 2026-12，工具字段、内核统计与驱动实现仍在变化，本文命令与字段仅为工程起点，实际以所用 Wireshark、Linux、lwIP 与 器件手册版本为准。文中 pcap 与输出是条件化教学样本，不构成对真实网络故障的唯一判定。 </p>`,40)])])}const P=e(r,[["render",a]]);export{q as __pageData,P as default};
