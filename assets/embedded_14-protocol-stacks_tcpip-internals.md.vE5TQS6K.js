import{_ as t,o as d,c as o,a6 as s}from"./chunks/framework.CQJJZeXE.js";const R=JSON.parse('{"title":"TCP/IP 在嵌入式的真实边界：ARP、重传、窗口与 keepalive","description":"用报文时序解释 ARP 解析、TCP 握手、RTO 与快速重传、滑动窗口/BDP 和 keepalive，给出弱网与小内存下的时间预算和可运行 Python 模型。","frontmatter":{"title":"TCP/IP 在嵌入式的真实边界：ARP、重传、窗口与 keepalive","description":"用报文时序解释 ARP 解析、TCP 握手、RTO 与快速重传、滑动窗口/BDP 和 keepalive，给出弱网与小内存下的时间预算和可运行 Python 模型。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/tcpip-internals.md","filePath":"embedded/14-protocol-stacks/tcpip-internals.md","lastUpdated":1798165895000}'),n={name:"embedded/14-protocol-stacks/tcpip-internals.md"};function a(i,e,r,c,p,T){return d(),o("div",null,[...e[0]||(e[0]=[s(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · TCP/IP 边界</div><h1>TCP/IP 在嵌入式的真实边界：ARP、重传、窗口与 keepalive</h1><p class="doc-lead"> “ping 得通”只说明 ARP 与 ICMP 走到了对端；TCP 连接可能还停在重传等待、零窗口或半开状态里：<code>ESTABLISHED</code> 是状态机的答案， 不是应用能推进的保证。嵌入式设备内存小、NAT 多、掉电频繁，这些约束会把 ARP 表、RTO、发送窗口与保活时间放大成现场故障。 本文把 ARP、握手、重传、窗口与 keepalive 放回同一条时间轴，用可运行模型算清“要等多久、为什么不动、何时该断开”。 缓冲实现见 <a href="/embedded/14-protocol-stacks/lwip-stack.html">lwIP 协议栈</a>，系统级容量见 <a href="/embedded/04-engineering/network-stack.html">网络栈总览</a>。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-ETH-04</span><span class="chip">14 · 协议栈与接口</span><span class="chip">对象：TCP/IP 协议行为、超时与连接生命周期</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 一个现场常见描述是：“ping 正常，但业务隔几分钟卡一次，重启就好。”另一类是：“设备断电后，服务器上的连接还在，占了几天才释放。” 这两类现象看起来不同，实质都是把“TCP 连接存在”误当成“双方应用一定在推进”。TCP 是可靠字节流，但它的可靠有前提： 对端协议栈还在回 ACK、窗口还有空间、中间网络还在转发。任何前提失效，TCP 都不会立刻通知应用，而是进入重传、探测或等待， 直到某个定时器或应用心跳把它判死。嵌入式系统没有无限的 RAM 与时间，必须主动设计这些“等多久”的边界。 </p><div class="callout key"><div class="callout-title">三个问题，定位“连着但不通”</div><ul><li><strong>包能出去吗？</strong>先看 ARP/邻居表与网关解析；如果第一跳没解析，TCP 重传根本到不了下一层。</li><li><strong>ACK 能回来吗？</strong>看收到的窗口是否为零、是否有重复 ACK、是否在等 RTO，区别“丢包重传”与“接收方不读”。</li><li><strong>对端还活着吗？</strong>看 keepalive 或应用心跳；TCP 连接处于 <code>ESTABLISHED</code> 不代表应用进程或设备没有僵死。</li></ul></div><h2 id="现场-ping-正常-tcp-却隔几分钟卡住" tabindex="-1">现场：ping 正常，TCP 却隔几分钟卡住 <a class="header-anchor" href="#现场-ping-正常-tcp-却隔几分钟卡住" aria-label="Permalink to &quot;现场：ping 正常，TCP 却隔几分钟卡住&quot;">​</a></h2><p> ICMP 回显只验证“对端 IP 可达且返回路径通”；TCP 连接还要求端口、序列号、接收窗口、发送缓冲、ACK 处理都正常。一个典型情况是： ping 时延 2 ms，但业务每 30 s 超时一次。抓包显示重传的是几 KB 的数据段，且没有收到 ACK；再查发现对端应用发送慢， 接收窗口长期为 0，发送端只能靠零窗口探测等待。另一种情况是测试机 ping 正常，设备却连不上云：设备侧 ARP 表已满， 网关表项被挤掉，SYN 发出去但没有下一跳解析。 </p><p> 嵌入式环境下这些边界比服务器更明显。设备侧的 ARP 表、PCB 池、pbuf 池和发送缓冲通常按几十条连接配置；掉电时来不及发 FIN/RST， 对端会保留半开连接；无线/4G 链路的 RTT 抖动大，RTO 估计需要时间收敛；NAT 设备会清空空闲映射，心跳间隔若比 NAT 超时长， 连接就会“静默消失”。下面各处都给出量化条件，避免把服务器经验直接套到 MCU。 </p><h2 id="arp-第一跳解析失败-tcp-连重传都没有机会" tabindex="-1">ARP：第一跳解析失败，TCP 连重传都没有机会 <a class="header-anchor" href="#arp-第一跳解析失败-tcp-连重传都没有机会" aria-label="Permalink to &quot;ARP：第一跳解析失败，TCP 连重传都没有机会&quot;">​</a></h2><p> IPv4 发送前必须知道下一跳的 MAC：同网段是目的主机，跨网段是默认网关。ARP 用广播请求、单播应答把 IP 映射到 MAC， 结果放进邻居缓存（Linux 称 neighbour table，lwIP 称 ARP table）。缓存条目有状态与老化：先解析中（incomplete），成功后可达， 活跃期过后变为陈旧，再次使用前需要验证；缓存满时新条目要有位置，否则要么替换、要么让解析失败。lwIP 的 ARP 表是固定大小， 当 <code>ARP_TABLE_SIZE</code> 满、且没有可回收项时，新解析会失败并返回错误，待发包可能丢弃或排队；这是许多“新建连接偶发失败”的底层原因。 </p><p> 要点是：ARP 表必须容纳“主动通信的邻居 + 网关”，不是只有网关。一个 /24 现场如果有 120 台设备，网关/服务器/上位机都在同一网段， 表项至少是 120 加网关与广播地址等；把表配成 10 项虽然在小型演示里够用，到了现场就会频繁换入换出。更糟的是，如果每个连接每次 都因表项被挤出而重新 ARP，ARP 请求广播与排队会把本来能工作的网络拖成间歇失败。下面的 Demo 用 LRU 与 TTL 做了这个模拟： 120 个 peer、每 60 s 访问一次，表 16–64 项时命中率是 0%，而 128 项是 90%。 </p><div class="table-wrap"><table class="data"><caption>表 1 · ARP/邻居表相关的故障形态（以 IPv4 以太网、设备直连或经网关为例；Linux 与 lwIP 的状态名不同，机制相似）</caption><thead><tr><th>现象</th><th>先取证据</th><th>可能的根因</th><th>处置</th></tr></thead><tbody><tr><td>新连接偶发失败，ping 有时也不通</td><td>设备 ARP 表是否满；抓包看 ARP who-has 无 reply；网关表项存在</td><td>ARP 表容量小于活跃邻居数；表项老化过快；请求被丢弃</td><td>按活跃 peer + 网关扩容；预留关键表项；减少无谓解析</td></tr><tr><td>设备 IP 改了以后一段时间不通</td><td>对端 ARP 缓存是否还指向旧 MAC；设备是否发 gratuitous ARP</td><td>IP/MAC 迁移后未刷新邻居；旧表项仍在 TTL 内</td><td>启动/迁移时发免费 ARP；对端刷新；确认 VLAN/端口迁移</td></tr><tr><td>所有外网访问都慢，内网正常</td><td>网关 ARP 是否可达；默认路由下一跳 MAC 是否变化</td><td>网关表项被挤出、网关换机、路由与 ARP 不一致</td><td>保留网关静态项/优先表项；核对子网掩码与默认网关</td></tr><tr><td>ARP 请求广播风暴</td><td>每秒 ARP 包数；是否有大量不同 IP 的扫描；重连频率</td><td>表太小导致抖动、IP 冲突、扫描/攻击、上层重试风暴</td><td>扩容与抖动控制；限速重试；排查重复 IP 与异常主机</td></tr><tr><td>待发队列耗尽/报错</td><td>ARP pending queue 是否满；解析失败返回码</td><td>邻居不可达时上层持续重试，待发包挤满队列</td><td>限制未解析条目与队列长度；失败快速返回；上层指数退避</td></tr></tbody></table></div><p> 需要区分“ARP 层失败”与“IP 层不可达”：前者连二层帧都发不出，后者可能已经到达路由器但被 ICMP 不可达或策略丢弃。 在抓包上看，ARP 问题表现为反复的 who-has 而没有 is-at；IP 路由问题则能看到帧已发出但没有回包。若设备有多个网口， 还要确认 ARP 表项与接口绑定，避免“同一个 IP 在不同接口上各有邻居”造成回包发错口。IPv6 用邻居发现协议（NDP）做类似的事， 但以多播 NS/NA 与路由通告替代广播 ARP；机制边界不同，表项容量与安全策略同样要算。 </p><pre><code>ARP 表容量的简单估算（/24 同网段，120 台设备 + 网关）：
  最小活动表项 ≈ 120 + 1 = 121；再加广播/组播/临时测试主机，建议留 20–30% 余量
  若 ARP_TABLE_SIZE 只配 10，而 120 个 peer 轮流通信：
    一次 LRU 扫描就可能把所有旧 peer 挤出；下一轮每个 peer 都可能 miss
  每次 miss 的代价 ≈ ARP 请求/应答的 1 个往返 + 待发包排队，且占用广播带宽
  注意：网关条目是所有外网流量的共同依赖，不能被普通 peer 反复挤出。
</code></pre><h2 id="握手与状态-半开连接是怎么积累的" tabindex="-1">握手与状态：半开连接是怎么积累的 <a class="header-anchor" href="#握手与状态-半开连接是怎么积累的" aria-label="Permalink to &quot;握手与状态：半开连接是怎么积累的&quot;">​</a></h2><p> TCP 三次握手的要点是双方各确认一次自己的序列号、并确认对方的接收能力。客户端发 SYN（携带初始序列号 x 与窗口/选项）， 服务端回 SYN+ACK（y, ack=x+1），客户端再回 ACK（ack=y+1）；此后双方进入 <code>ESTABLISHED</code>。序列号不是从 0 开始， SYN 也占一个序号。握手不仅建立连接，还协商了 MSS、窗口缩放、SACK 等选项；这些选项决定后续吞吐与重传行为，所以抓包只看 端口是否通是不够的，要看 SYN 的选项与窗口字段。 </p><pre><code>客户端                                     服务端
  SYN  seq=x  (win, MSS, WS, SACK...)  ──────▶  SYN_RCVD
  ◀──────  SYN+ACK  seq=y, ack=x+1
  ACK  seq=x+1, ack=y+1  ───────────────────▶  ESTABLISHED
握手后发送的数据包才携带应用字节；SYN 本身占一个序号。
若 SYN 丢失：客户端按 SYN 重传（通常有单独的 SYN 重试次数上限）；
若最后一次 ACK 丢失：客户端进 ESTABLISHED，服务端仍在 SYN_RCVD，重传 SYN+ACK，
客户端再回 ACK；只有服务端收到 ACK 才真正完成。（半开连接由此产生。）
</code></pre><p> 半开连接的根源是“最后一步没完成或根本没机会完成”。设备掉电、NAT 清表、网线断开都不会发 FIN/RST，对端只能通过超时、重传耗尽或 keepalive 把它清掉。服务器侧若 accept 后应用没有继续读、或连接状态停在 <code>CLOSE_WAIT</code>，又会形成另一类“连接在但业务不动”。 嵌入式设备必须同时考虑两端：设备作为服务端时，listen/accept 的 PCB 与连接队列要有上限；设备作为客户端时，掉电对端占用的连接对侧无法控制， 本端只能在重连前清理旧对象，并用应用层幂等标识避免重复事务。 </p><p> 观测手段要能区分“握手问题”和“数据问题”。Linux 上用 <code>ss -tan</code> 看状态分布、<code>ss -tani</code> 看重传与窗口， 用 <code>tcpdump</code> 看 SYN/SYN-ACK 是否成对；lwIP 侧看 PCB 池、连接回调与错误回调计数。若大量连接停在 <code>SYN_RECV</code>/<code>SYN_RCVD</code>， 重点是握手包是否到达、对端是否回 ACK、队列是否满；若大量停在 <code>CLOSE_WAIT</code>，重点是本地应用是否调用关闭。 如果 <code>ESTABLISHED</code> 数量持续上升而业务量不变，优先怀疑对端掉线后的半开连接，检查 keepalive 是否启用、是否在 NAT 保活范围内。 </p><h2 id="重传与-rto-一次丢包要等多久" tabindex="-1">重传与 RTO：一次丢包要等多久 <a class="header-anchor" href="#重传与-rto-一次丢包要等多久" aria-label="Permalink to &quot;重传与 RTO：一次丢包要等多久&quot;">​</a></h2><p> TCP 发送方为每段数据启动重传定时器，超时没收到 ACK 就重传。RTO 不能设成固定值：太短会在 RTT 抖动时误重传、加剧拥塞； 太长会让丢包恢复停滞。RFC 6298 给出经典算法：维护平滑 RTT（SRTT）与偏差（RTTVAR），用 <code>SRTT + max(G, 4×RTTVAR)</code> 作为 RTO， 首次测量前初始 RTO 为 1 s，之后最低 1 s；每次超时重传把 RTO 翻倍（指数退避），直到收到 ACK。收到 RTT 样本时更新 SRTT/RTTVAR； 已被重传过的段通常不再用其 ACK 样本更新 RTT（Karn 算法），避免歧义。 </p><pre><code>RFC 6298 的 RTO 估计（α=1/8，β=1/4，K=4，G=时钟粒度）：
  首次样本 R：SRTT = R；RTTVAR = R/2；RTO = SRTT + max(G, 4×RTTVAR)
  后续样本 R：
    RTTVAR ← (1-β)·RTTVAR + β·|SRTT - R|
    SRTT   ← (1-α)·SRTT   + α·R
    RTO    = SRTT + max(G, 4·RTTVAR)，并限制在 [1 s, 60 s]（上限至少 60 s）
  超时重传：RTO ← 2·RTO（指数退避）；重传后再次启动定时器
  Demo 用 RTT = 400/420/200/650/180 ms，得到 RTO 1200→1022→1045→1185→1194 ms
  这组样本说明：RTT 均值变化不大，RTTVAR 仍在驱动 RTO 变化。
</code></pre><p> 为什么“一次丢包”可能等很久？因为 RTO 会指数退避。以 Demo 最后得到的约 1194 ms 为例，连续丢包时重传时刻大约在 1.2 s、3.6 s、8.4 s、17.9 s； 如果没有收到足够多的重复 ACK 触发快速重传，也没有 SACK 帮助定位，应用可能要等到十几秒后才恢复。Linux 的 <code>tcp_retries2</code> 默认是 15，配合退避，可能要十几分钟才判定连接死亡；lwIP 用 <code>TCP_MAXRTX</code>、<code>TCP_SYNMAXRTX</code> 限制重传次数 （默认值见所用版本的 <code>opt.h</code>）。这些参数决定“断网多久才报错”，需要按业务容忍度调整，而不是全用默认。 </p><p> 快速重传是另一条路：接收方收到乱序段时立即重复 ACK 已收到的最后一个连续序号；发送方收到 3 个重复 ACK，就认为该段丢失并立即重传， 不等待 RTO。Demo 中在 RTT=80 ms、单向 40 ms 的假设下，快速重传路径在约 160 ms 完成恢复，而 RTO 路径要秒级。现代实现还会用 SACK 描述已收到的区间，避免一次丢多个段时每个段都等一轮 RTO；但 SACK 需要双方在 SYN 中协商，且接收窗口与有序交付仍受内存限制。 要注意：快速重传不是万能的——只有一个段丢失且后续无足够新数据触发 dupACK 时，仍会退回 RTO；乱序、ACK 丢失与重传风暴也会让时间线偏离理想模型。 </p><h2 id="窗口与-bdp-小内存能换来多少吞吐" tabindex="-1">窗口与 BDP：小内存能换来多少吞吐 <a class="header-anchor" href="#窗口与-bdp-小内存能换来多少吞吐" aria-label="Permalink to &quot;窗口与 BDP：小内存能换来多少吞吐&quot;">​</a></h2><p> TCP 的吞吐受两个窗口约束：接收方通告的 <code>rwnd</code>（缓冲区还剩多少）与发送方的拥塞窗口 <code>cwnd</code>。 实际在途数据不能超过二者的较小值，因此稳态吞吐上限近似 <code>W ÷ RTT</code>，而链路要跑满需要的窗口是“带宽时延积” <code>BDP = 带宽 × RTT</code>。嵌入式设备常把接收缓冲配成几 KB 到十几 KB，在小 RTT 下还能维持；一旦经过 4G/卫星或跨洋链路， RTT 到 100 ms 以上，窗口就成了硬上限，再大的带宽也吃不到。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 窗口大小与 RTT 对单连接 TCP 吞吐上限的约束（理想稳态近似：吞吐 ≤ W/RTT，不考虑慢启动、丢包与协议栈开销；W 为有效窗口）</caption><thead><tr><th>有效窗口 W</th><th>RTT 20 ms</th><th>RTT 100 ms</th><th>RTT 300 ms</th><th>工程含义（条件）</th></tr></thead><tbody><tr><td>4 KiB</td><td>约 1.64 Mbit/s</td><td>约 0.33 Mbit/s</td><td>约 0.11 Mbit/s</td><td>小缓冲 MCU 的典型上限；无线链路只够传状态与少量遥测</td></tr><tr><td>16 KiB</td><td>约 6.55 Mbit/s</td><td>约 1.31 Mbit/s</td><td>约 0.44 Mbit/s</td><td>中等内存；100 ms 链路上无法超过约 1.3 Mbit/s</td></tr><tr><td>64 KiB</td><td>约 26.2 Mbit/s</td><td>约 5.24 Mbit/s</td><td>约 1.75 Mbit/s</td><td>需要窗口缩放选项；100 ms 链路仍只有约 5 Mbit/s</td></tr><tr><td>256 KiB</td><td>约 104.9 Mbit/s</td><td>约 21.0 Mbit/s</td><td>约 7.0 Mbit/s</td><td>接近百兆网，但百兆 × 20 ms 的 BDP 已有 250 KB</td></tr></tbody></table></div><p> 这张表的用法是先定“业务需要多高的单连接吞吐、链路的实际 RTT 是多少”，反推窗口；再乘上并发连接数，才得到内存总量。 例如 10 Mbit/s、RTT 20 ms 需要 25 KB 的 BDP；20 条并发连接每人 25 KB 就是 500 KB 的发送/接收缓冲，这对许多 MCU 来说已经不现实。 因此不要把“每条连接都开到 64 KB 窗口”当成默认答案：更常见的是限制单连接吞吐、复用连接、压缩数据或把批量任务排队。 另外，带宽高不代表窗口自动变大：16 位窗口字段最大 65535 字节，超过就要在 SYN 中协商窗口缩放（window scaling）；对端或中间设备不支持时， 窗口上限就会卡在 64 KB 附近。发送缓冲（<code>TCP_SND_BUF</code>/socket <code>SO_SNDBUF</code>）与接收缓冲（<code>TCP_WND</code>/<code>SO_RCVBUF</code>）都要与目标窗口匹配。 </p><pre><code>BDP 与吞吐的快速算法：
  BDP(bytes) = 带宽(bit/s) × RTT(s) / 8
  10 Mbit/s × 20 ms → 10e6 × 0.02 / 8 = 25,000 B ≈ 24.4 KiB
  100 Mbit/s × 20 ms → 250,000 B ≈ 244 KiB
  单连接吞吐上限 ≈ min(rwnd, cwnd) / RTT
  16 KiB / 20 ms ≈ 6.55 Mbit/s；16 KiB / 100 ms ≈ 1.31 Mbit/s

零窗口不是断线：接收方 rwnd=0 时发送方停止发数据，但连接仍可维持并向对端发窗口探测；
此时 ping 与 TCP 状态都可能正常，应用却一直等不到数据。
</code></pre><p> 零窗口、“看起来连着但不通”的典型来源是接收方应用不读取：socket 缓冲区满后 <code>rwnd</code> 通告为 0，发送方进入 Persist 定时器， 周期性发零窗口探测，等待接收方通告新窗口。lwIP 中 raw API 处理完数据后要调用 <code>tcp_recved()</code> 才会扩大接收窗口； socket API 则由 <code>recv()</code> 的消费推动。若接收应用阻塞在别处或处理太慢，对端即使 ACK 正常也会停住。排查时看 <code>ss -tni</code> 里的 <code>rwnd</code>、抓包里的 <code>Win=0</code> 与零窗口探测，比在发送端反复重连更有效。 另一类小包延迟来自 Nagle 与延迟 ACK 的叠加：应用每次只写几十字节、又没设 <code>TCP_NODELAY</code>，数据可能被 Nagle 扣住等待 ACK， 而对端延迟 ACK 又在等更多数据，形成数十毫秒级的延迟；交互式协议应评估禁用 Nagle，批量传输则应合并写入。 </p><h2 id="keepalive-与心跳-多快能发现对端已经没了" tabindex="-1">keepalive 与心跳：多快能发现对端已经没了 <a class="header-anchor" href="#keepalive-与心跳-多快能发现对端已经没了" aria-label="Permalink to &quot;keepalive 与心跳：多快能发现对端已经没了&quot;">​</a></h2><p> TCP keepalive 是“空闲一段时间后发探测段，连续若干次无响应则判定连接死亡”。它只在连接空闲时生效，且只验证对端协议栈是否响应， 不验证应用线程是否还能处理业务；应用僵死但内核仍回 ACK 时，keepalive 不会发现问题。因此工程上通常组合：TCP keepalive 清理死连接， 应用层心跳/业务超时发现应用级卡死，两者都设有限的重试与指数退避。 </p><div class="table-wrap"><table class="data"><caption>表 3 · keepalive 参数与检测时间的条件对照（检测时间近似 idle + probes × interval，未计调度延迟；Linux 参数名与默认值以 ip-sysctl 文档与所用内核为准）</caption><thead><tr><th>配置</th><th>空闲后首次探测</th><th>探测间隔</th><th>次数</th><th>约需发现/清理时间</th><th>代价与适用</th></tr></thead><tbody><tr><td>Linux 默认</td><td>7200 s</td><td>75 s</td><td>9</td><td>约 7875 s（2.19 h）</td><td>对掉电设备几乎无用；服务器长连接可接受</td></tr><tr><td>中等受限网络</td><td>60 s</td><td>10 s</td><td>5</td><td>约 110 s</td><td>适合百台级网关；需避开 NAT 空闲超时并控流量</td></tr><tr><td>较短空闲</td><td>30 s</td><td>10 s</td><td>3</td><td>约 60 s</td><td>适合需要较快回收的客户端；用量与功耗上升</td></tr><tr><td>应用心跳</td><td>每 15 s 发一次</td><td>—</td><td>3 次丢失</td><td>约 45 s</td><td>验证应用可响应；需幂等、限重试以防重连风暴</td></tr></tbody></table></div><p> NAT 与防火墙是 keepalive 的主要外部约束：NAT 映射通常在一段空闲后被回收，若客户端心跳间隔大于该超时，连接会在无通知的情况下失效； 下一条数据发出时才会发现对端已不可达（或被 RST）。因此心跳间隔应小于网络中最短的空闲超时，并留出抖动余量；但过密的心跳会增加 无线设备功耗与服务器负载。服务器侧也要设“应用读超时 + 空闲清理”，不能只依赖 TCP 状态；掉电设备占着 PCB 的问题，靠 keepalive 或服务器端超时回收，重连还要加随机抖动，避免大量设备同时重连造成 SYN 洪峰。 </p><p> 连接断开后的恢复策略应当是“先退避、再重连、后恢复会话”：短间隔有限重试，失败后指数退避并加随机抖动；每次重连重新校验证书（如使用 TLS）与 应用状态；需要断点续传的升级/上传（如 OTA）用范围请求与幂等标识，避免每次都从头开始。把 keepalive、应用心跳、业务超时与重连退避画在同一张 时间轴上，才能回答“为什么设备离线报告比真实掉电晚 2 小时”或“断网恢复后 10 分钟才重新上线”。 </p><h2 id="可运行-demo-rto、快速重传、keepalive-与-arp" tabindex="-1">可运行 Demo：RTO、快速重传、keepalive 与 ARP <a class="header-anchor" href="#可运行-demo-rto、快速重传、keepalive-与-arp" aria-label="Permalink to &quot;可运行 Demo：RTO、快速重传、keepalive 与 ARP&quot;">​</a></h2><p> 下面的脚本把四段预算放在一起：按 RFC 6298 更新 RTO，按退避算重传时刻，按空闲/探测参数算 keepalive 检测时间，并用 LRU+TTL 模拟 ARP 表在 120 个 peer 下的命中率。输入值是构造的算例，不是抓包数据；你可以替换 RTT 样本、keepalive 参数、peer 数与表容量来复算自己的场景。 </p><pre><code>&quot;&quot;&quot;EMB-ETH-04 Demo: RTO estimator, retransmit timeline, keepalive budget,
and ARP cache sizing. Standard library only. Run: python demo4_tcpip.py
RFC 6298-style RTO; constructed RTT/loss values, not a packet capture.
&quot;&quot;&quot;
import math

G = 10.0            # clock granularity, ms
MIN_RTO = 1000.0    # RFC 6298 lower bound, ms
MAX_RTO = 60000.0


def rto_trace(samples):
    srtt = None
    rttvar = None
    rto = MIN_RTO
    print(&quot;  n   RTT   SRTT  RTTVAR    RTO&quot;)
    for n, r in enumerate(samples, 1):
        if srtt is None:
            srtt = float(r)
            rttvar = r / 2.0
        else:
            rttvar = 0.75 * rttvar + 0.25 * abs(srtt - r)
            srtt = 0.875 * srtt + 0.125 * r
        rto = srtt + max(G, 4.0 * rttvar)
        rto = min(max(rto, MIN_RTO), MAX_RTO)
        print(&quot;  %d %5.0f %7.2f %7.2f %7.0f&quot;
              % (n, r, srtt, rttvar, rto))
    return rto


print(&quot;=== 1. RTO estimator (RTT samples in ms) ===&quot;)
rto = rto_trace([400, 420, 200, 650, 180])

print()
print(&quot;=== 2. Retransmit timeline after one lost segment ===&quot;)
print(&quot;start RTO=%.0f ms; timer doubles on each timeout (cap %.0f ms)&quot;
      % (rto, MAX_RTO))
t = 0.0
r = rto
for i in range(1, 5):
    t += r
    print(&quot;  retransmit #%d at t=%6.0f ms; next RTO=%.0f ms&quot; % (i, t, min(r * 2, MAX_RTO)))
    r = min(r * 2, MAX_RTO)
print(&quot;  fast retransmit alternative: RTT=80 ms, one-way=40 ms&quot;)
print(&quot;  3 duplicate ACKs at t=80 ms -&gt; retransmit -&gt; ACK at t=160 ms&quot;)
print(&quot;  (illustrative, assumes 3 dupacks arrive after one RTT and no reordering)&quot;)

print()
print(&quot;=== 3. Keepalive detection budget ===&quot;)
def ka(idle, intvl, probes):
    return idle + probes * intvl
print(&quot;  embedded 60 s idle / 10 s interval / 5 probes = %d s&quot; % ka(60, 10, 5))
print(&quot;  Linux default 7200 s / 75 s / 9 probes = %d s = %.2f h&quot;
      % (ka(7200, 75, 9), ka(7200, 75, 9) / 3600.0))
print(&quot;  app heartbeat 15 s, 3 misses = &lt;= 45 s&quot;)
print(&quot;  note: keepalive is for dead-peer detection, not a 15 s liveness proof&quot;)

print()
print(&quot;=== 4. ARP cache simulation: 120 peers, 1 request/60 s, 600 s ===&quot;)
print(&quot;  (LRU eviction, TTL=300 s; a miss means an ARP resolution is needed)&quot;)
def arp_sim(capacity, ttl=300, peers=120, interval=60, sim=600):
    cache = {}
    hits = misses = 0
    for rnd in range(sim // interval):
        for peer in range(peers):
            now = rnd * interval + peer * 0.1
            if peer in cache and now - cache[peer] &lt;= ttl:
                hits += 1
            else:
                misses += 1
            cache[peer] = now
            if len(cache) &gt; capacity:
                victim = min(cache, key=lambda k: cache[k])
                del cache[victim]
    return hits, misses

for cap in (16, 32, 64, 128):
    h, m = arp_sim(cap)
    print(&quot;  capacity=%3d requests=1200 hits=%4d misses=%4d hit_rate=%5.1f%%&quot;
          % (cap, h, m, 100.0 * h / (h + m)))
print(&quot;  read: if active peers exceed the table, LRU can thrash even when TTL&quot;)
print(&quot;        is generous; size the table to active peers + gateways, or&quot;)
print(&quot;        reduce resolution frequency and queue pending packets properly.&quot;)
</code></pre><p> 运行：保存为 <code>tcpip_budget.py</code>，执行 <code>python tcpip_budget.py</code>（Python 3.8+，仅标准库）。实际输出如下： </p><pre><code>=== 1. RTO estimator (RTT samples in ms) ===
  n   RTT   SRTT  RTTVAR    RTO
  1   400  400.00  200.00    1200
  2   420  402.50  155.00    1022
  3   200  377.19  166.88    1045
  4   650  411.29  193.36    1185
  5   180  382.38  202.84    1194

=== 2. Retransmit timeline after one lost segment ===
start RTO=1194 ms; timer doubles on each timeout (cap 60000 ms)
  retransmit #1 at t=  1194 ms; next RTO=2387 ms
  retransmit #2 at t=  3581 ms; next RTO=4775 ms
  retransmit #3 at t=  8356 ms; next RTO=9550 ms
  retransmit #4 at t= 17906 ms; next RTO=19100 ms
  fast retransmit alternative: RTT=80 ms, one-way=40 ms
  3 duplicate ACKs at t=80 ms -&gt; retransmit -&gt; ACK at t=160 ms
  (illustrative, assumes 3 dupacks arrive after one RTT and no reordering)

=== 3. Keepalive detection budget ===
  embedded 60 s idle / 10 s interval / 5 probes = 110 s
  Linux default 7200 s / 75 s / 9 probes = 7875 s = 2.19 h
  app heartbeat 15 s, 3 misses = &lt;= 45 s
  note: keepalive is for dead-peer detection, not a 15 s liveness proof

=== 4. ARP cache simulation: 120 peers, 1 request/60 s, 600 s ===
  (LRU eviction, TTL=300 s; a miss means an ARP resolution is needed)
  capacity= 16 requests=1200 hits=   0 misses=1200 hit_rate=  0.0%
  capacity= 32 requests=1200 hits=   0 misses=1200 hit_rate=  0.0%
  capacity= 64 requests=1200 hits=   0 misses=1200 hit_rate=  0.0%
  capacity=128 requests=1200 hits=1080 misses= 120 hit_rate= 90.0%
  read: if active peers exceed the table, LRU can thrash even when TTL
        is generous; size the table to active peers + gateways, or
        reduce resolution frequency and queue pending packets properly.
</code></pre><p> 读法：第一部分中 RTT 从 400 ms 到 650 ms 再到 180 ms，SRTT 变化平缓但 RTTVAR 上升，RTO 因此从 1022 ms 回到 1194 ms；这说明“RTT 均值”不是 唯一信号，抖动会推高 RTO。第二部分用这 1194 ms 做退避，4 次重传后已到 17.9 s；而快速重传在假设的 80 ms RTT 下约 160 ms 恢复， 两者相差两个数量级。第三部分算出 Linux 默认要 2.19 小时才发现死连接，而 60/10/5 是 110 s；若业务不能接受两小时，就必须显式调参或加心跳。 第四部分显示 ARP 表小于活跃 peer 时 LRU 抖动会让命中率降为 0，表够大时一次解析后可长期命中；120 个 peer 用 128 项才覆盖，说明“表大小” 要按最坏活跃邻居数而不是平均值来配。 </p><p> 验证与边界：把 <code>samples</code> 换成实测 RTT 序列，可观察 RTO 收敛；把 <code>ka(60,10,5)</code> 改成 <code>ka(30,10,3)</code> 看检测时间； 把 ARP 的 <code>ttl</code> 调成 600 s，表 64 项时会在第二轮出现命中，但表 16/32 项仍会抖动。脚本不做真实 TCP 状态机： 它忽略时间戳、SACK、拥塞窗口、延迟 ACK、重传歧义与待发 ARP 队列；RTO 公式采用 RFC 6298 的经典形式，Linux/lwIP 的实际实现还包含 时钟粒度、最高 RTO、最小 RTO（200 ms 级）与重传计数等差异，具体以源码为准；ARP 模型也不等价于任何特定内核的邻居状态机。 它适合做预算与解释趋势，不能替代抓包、<code>ss</code>/<code>stats_display()</code> 观测与目标网络实测。 </p><h2 id="失效反例与检查清单" tabindex="-1">失效反例与检查清单 <a class="header-anchor" href="#失效反例与检查清单" aria-label="Permalink to &quot;失效反例与检查清单&quot;">​</a></h2><p> 一个百台规模的采集网关，使用 lwIP，20 条到平台的长连接、每设备 1 条短连接。上线两天后出现“每隔几十秒一批设备超时，但很快恢复”， 同时新连接偶发建立失败。抓包显示大量针对不同设备的 ARP who-has，部分没有应答后就重发；设备侧统计中 ARP 相关失败与 <code>MEMP_TCP_PCB</code> 的占用都偏高。根因有两个：<code>ARP_TABLE_SIZE</code> 只配了 10，远小于活跃 peer 数，网关与设备表项互相挤出； TCP keepalive 未开启，掉电设备的连接在平台侧长期停在 <code>ESTABLISHED</code>，占住 PCB 与发送队列。修复是 ARP 表按活跃邻居扩容并 避免关键网关项被挤出，TCP 开启 60 s/10 s/5 次的 keepalive，应用层加 15 s 心跳与指数退避重连；之后超时批次消失，PCB 峰值随在线设备数 而不是历史设备数变化。 </p><p> 另一个常见反例是“零窗口”：设备接收线程写 Flash 时暂停读取，接收缓冲很快填满，对端通告 <code>Win=0</code>，发送方的 Persist 探测持续数分钟， 但连接状态仍是 <code>ESTABLISHED</code>；抓包看数据段停住、窗口为 0，<code>ss -tni</code> 也能看到 <code>rwnd</code> 很小。这类问题不要用 “换 TCP 参数”解决，应改为异步消费、扩大缓冲、让接收应用及时 <code>tcp_recved()</code>/<code>recv()</code>，或在无法消费时明确背压。 同理，如果业务停驻在 <code>CLOSE_WAIT</code>，要查本地应用是否调用了 close；<code>TIME_WAIT</code> 是正常的主动关闭状态，不应靠盲目改内核参数消除。 </p><pre><code>现场证据示例（示意，非本机实测）：
$ ss -tani | grep -E &#39;ESTAB|CLOSE-WAIT&#39; | head
  0  0  10.0.0.5:502  10.0.0.12:41022  ESTAB  0  0  ... rwnd:0 ...
  0  0  10.0.0.5:502  10.0.0.13:40001  CLOSE-WAIT  ... 
$ ip neigh show | wc -l
  10        # 活跃 peer 远多于 10，而 ARP 表只有 10 项
$ tcpdump -ni eth0 &#39;arp or (tcp[tcpflags] &amp; tcp-syn != 0)&#39;
  ARP, Request who-has 10.0.0.42 tell 10.0.0.5, length 28
  ARP, Request who-has 10.0.0.42 tell 10.0.0.5, length 28   # 重复请求
判读：ARP 请求反复 → 先查表容量/老化；ESTAB 但 rwnd:0 → 查应用消费；CLOSE-WAIT 堆积 → 查本地关闭逻辑。
</code></pre><ol class="steps"><li><strong>先量链路</strong>：记录 RTT 分布（不只是均值）、丢包率、NAT/4G 空闲超时与并发连接数；用这些值重算 RTO 与 keepalive 基线。</li><li><strong>ARP 表容量</strong>：按最坏活跃邻居数（同网段 peer + 网关）配置并留余量；确认网关/关键主机不会被挤出；检查免费 ARP 与 IP 变更流程。</li><li><strong>握手与队列</strong>：抓包确认 SYN/SYN-ACK/ACK 成对；查看监听 backlog、accept 速度与半开连接数；掉电恢复后能回收旧连接。</li><li><strong>RTO 与重传</strong>：核对 RTO 最小值/最大值、重传上限与退避策略；观察重复 ACK、SACK、RTO 触发的比例；不要用缩短超时来掩盖丢包。</li><li><strong>窗口与零窗口</strong>：记录 rwnd、cwnd、发送缓冲与接收缓冲；区分链路慢、窗口小、丢包与接收应用不读；检查窗口缩放选项。</li><li><strong>keepalive 与应用心跳</strong>：确认 NAT 超时、空闲探测参数与业务心跳都小于清理窗口；验证心跳响应、重连退避与抖动，避免重连风暴。</li><li><strong>半开与关闭</strong>：连接状态分布中 <code>SYN_RECV</code>/<code>CLOSE_WAIT</code>/<code>ESTABLISHED</code> 是否异常；确认 FIN/RST/错误回调都会释放 PCB、pbuf 与应用状态。</li><li><strong>抓包与计数对齐</strong>：同一次故障里同时保存 tcpdump、<code>ss</code>、ARP/邻居表与协议栈统计，按 ARP → 握手 → 重传 → 窗口 → 应用 的顺序排除。</li><li><strong>弱网与掉电回归</strong>：用 netem 注入丢包/延迟/乱序，断电、拔线、NAT 清表、对端重启都要进回归；验收标准是恢复时间和资源回落，而不只是“又能 ping”。</li><li><strong>长时运行</strong>：至少 24 小时观测连接数、PCB/pbuf 与重传率趋势；若资源随历史连接数增长，先查回收与 keepalive，不要只扩容。</li></ol><p> 一句话总结：ARP 决定包能不能上第一跳，握手决定连接能不能建立，RTO 决定丢包后等多久，窗口决定小内存下能跑多快，keepalive 决定死连接多久被清理。 这五个量相互独立又彼此放大，必须放在同一张时间轴上设计和验证。需要抓包与证据链的组合方法见 <a href="/embedded/14-protocol-stacks/network-debug-tools.html">嵌入式网络抓包与诊断</a>，从应用层继续向上看 DHCP/DNS、MQTT 与 OTA 见 <a href="/embedded/14-protocol-stacks/ethernet-app-protocols.html">以太网应用协议栈</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><div class="sources"><ol><li><b>A</b>：RFC 9293（TCP，2022，替代 RFC 793）——连接状态、三次握手、序列号、窗口、重传与 keepalive 的规范语义；RFC 6298（RTO 计算）——SRTT/RTTVAR、初始 RTO、指数退避与最小/最大 RTO。</li><li><b>A</b>：RFC 826（ARP）、RFC 4861（IPv6 邻居发现）——地址解析、邻居缓存与不可达检测；RFC 5681（TCP 拥塞控制）、RFC 2018（SACK）——cwnd、重复 ACK 与选择性确认的机制。</li><li><b>A</b>：lwIP 2.x 源码与 <code>opt.h</code>（<code>tcp.c</code>、<code>tcp_in.c</code>、<code>etharp.c</code>）——<code>TCP_MAXRTX</code>/<code>TCP_SYNMAXRTX</code>、keepalive、<code>ARP_TABLE_SIZE</code>、队列与统计的实现；具体默认值以锁定版本为准。</li><li><b>A</b>：Linux 内核网络文档 <code>Documentation/networking/ip-sysctl.rst</code>（或 <code>ip-sysctl.txt</code>）、<code>Documentation/networking/</code> 中的邻居子系统与 TCP 文档——<code>tcp_keepalive_time</code>/<code>intvl</code>/<code>probes</code>、<code>tcp_retries2</code>、窗口与缓冲默认值；以所用内核版本与发行版配置为准。</li><li><b>B</b>：Linux 手册页 <code>tcp(7)</code>、<code>ss(8)</code>、<code>ip-neighbour(8)</code> 与 <code>ethtool</code>/<code>ip</code> 文档——keepalive、<code>TCP_NODELAY</code>、邻居查询与连接状态诊断的工程用法。</li><li><b>B</b>：lwIP 官方文档与示例移植（<code>doc/</code>、<code>contrib/</code> 的 <code>ethernetif.c</code>）——<code>tcp_recved()</code>、<code>TCP_SND_BUF</code>、窗口配置与保持连接的应用方式。</li><li><b>C</b>：Stevens《TCP/IP Illustrated, Volume 1》以及《TCP/IP 详解》相关章节——RTT 估计、快速重传、零窗口、keepalive 的经典解释；带宽时延积与窗口约束的推导为教材常有的流体模型近似。</li><li><b>D</b>：本文的网关 ARP 抖动、半开连接与零窗口反例来自脱敏工程复盘；Demo 的 RTT 样本、keepalive 参数与 ARP 访问模式是构造算例，不代表任何实际链路测量。</li></ol></div><p> 边界：本文聚焦 TCP/IP 在设备侧的连接建立、解析、重传、窗口与保活边界，不展开 TLS 握手、应用协议语义或拥塞控制算法推导； TLS/OTA/MQTT 组合见 <a href="/embedded/14-protocol-stacks/ethernet-app-protocols.html">以太网应用协议栈</a>，缓冲与协议栈实现见 <a href="/embedded/14-protocol-stacks/lwip-stack.html">lwIP 协议栈</a>。截至 2026-12，RFC、Linux 内核参数默认值、lwIP 配置项与各平台 网络环境仍在变化，实际设计必须结合所用内核/协议栈版本、网络路径与现场抓包；文中的检测时间与退避数值是条件化计算，不是通用保证。 </p>`,49)])])}const P=t(n,[["render",a]]);export{R as __pageData,P as default};
