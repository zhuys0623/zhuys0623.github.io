import{_ as e,o,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"以太网应用协议栈：DHCP/DNS、HTTP、MQTT 与 OTA 的组合","description":"把设备从拿到 IP 到完成 OTA 串成一条状态链：DHCP 租约、DNS 与时间、HTTP Range/TLS、MQTT 会话与 QoS，并给出可运行的报文解析与时间预算模型。","frontmatter":{"title":"以太网应用协议栈：DHCP/DNS、HTTP、MQTT 与 OTA 的组合","description":"把设备从拿到 IP 到完成 OTA 串成一条状态链：DHCP 租约、DNS 与时间、HTTP Range/TLS、MQTT 会话与 QoS，并给出可运行的报文解析与时间预算模型。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/ethernet-app-protocols.md","filePath":"embedded/14-protocol-stacks/ethernet-app-protocols.md","lastUpdated":1798165895000}'),a={name:"embedded/14-protocol-stacks/ethernet-app-protocols.md"};function s(r,t,p,T,i,l){return o(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · 以太网应用协议栈</div><h1>以太网应用协议栈：DHCP/DNS、HTTP、MQTT 与 OTA 的组合</h1><p class="doc-lead"> 设备联网不是四个 API 的拼装：DHCP 的租约决定地址什么时候失效，DNS 的 TTL 与系统时间决定 TLS 能不能验过证书， HTTP 的 Range、MQTT 的 QoS 与 OTA 的分区又共同决定“升级能不能安全完成”。任一环超时或重试失控，现场就表现成 “网是通的但业务上不来”。本文用一条启动链把这些协议串起来，给出可运行的 DHCP/DNS/MQTT 解析、OTA 时间账与掉电恢复边界。 TCP 层的时间预算见 <a href="/embedded/14-protocol-stacks/tcpip-internals.html">TCP/IP 在嵌入式的真实边界</a>。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-ETH-05</span><span class="chip">14 · 协议栈与接口</span><span class="chip">对象：联网设备启动链、应用协议与 OTA</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 先看一个典型早晨：车间断电后复电，一批网关同时上电。它们先做 DHCP，再解析升级服务器域名，再校时，再建立 TLS， 然后拉取固件。每一步都重试、都有超时，但失败后的表现不同：DHCP 失败是没地址，DNS 失败是域名解析不出来，时间没同步 可能让 TLS 报证书“尚未生效”，TLS 失败会让 MQTT 一直重连，OTA 则可能在 100% 后校验失败而回滚。没有一条清晰的阶段链， 日志里只会看到“连接失败”，排障就会在 DNS、证书、TCP、代理与服务器之间来回猜。 </p><p> 本文把应用协议按依赖排成阶段，并坚持两个原则：第一，每个阶段都要有“最长等多久、失败怎么办、能不能降级”的设计； 第二，任何“成功”都要有可验证的证据，例如 DHCP 的 ACK 选项、DNS 的 TTL、TLS 的主机名校验、HTTP 的 206 与镜像哈希， 而不是“连接上了”。这与 <a href="/embedded/04-engineering/network-stack.html">网络栈总览</a> 的系统容量视角互补： 总览回答“缓冲与窗口够不够”，本文回答“协议顺序与状态转换对不对”。 </p><h2 id="启动链-地址、解析、时间、证书、业务" tabindex="-1">启动链：地址、解析、时间、证书、业务 <a class="header-anchor" href="#启动链-地址、解析、时间、证书、业务" aria-label="Permalink to &quot;启动链：地址、解析、时间、证书、业务&quot;">​</a></h2><p> 多数手写联网状态机可以抽象成固定顺序：链路 up → 获取地址（DHCP 或静态）→ 获取 DNS 与默认网关 → 解析域名 → 校时 → 建立 TLS → 建立 MQTT/HTTP → 检查升级。这个顺序源于依赖关系，而不是偏好：没有 IP 不能发 DNS；没有 DNS 不能连域名服务器； 证书有效期校验需要可信的当前时间；TLS 完成前发不了加密的 MQTT 与 OTA。任何一步跳过去，都要显式说明为什么安全 （例如证书固定且只做签名校验，也仍要防止重放与过期，不能简单“关掉校验”）。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 设备从链路到 OTA 的启动链（超时与重试为设计示例，不是协议规定；实际取值按业务容忍度与网络环境确定）</caption><thead><tr><th>阶段</th><th>输入/依赖</th><th>成功标志</th><th>失败时的典型现象</th><th>证据与降级</th></tr></thead><tbody><tr><td>链路与接口</td><td>PHY link、MAC/驱动就绪</td><td>可发 ARP、iface up</td><td>无地址、无流量；PHY 灯亮但 MAC 无包</td><td>PHY 寄存器与 MAC 计数；不得进入 IP 阶段</td></tr><tr><td>地址（DHCP）</td><td>链路 up、DHCP 客户端</td><td>收到 ACK 并配置 IP/掩码/网关/DNS</td><td>超时无地址；租约到期后失联</td><td>抓包 DORA；可用静态配置兜底，但要查冲突</td></tr><tr><td>域名解析</td><td>IP、DNS 服务器、UDP/53 可达</td><td>得到 A/AAAA 与 TTL</td><td>连接超时；IP 轮换后仍连旧地址</td><td>抓 DNS 响应与 TTL；缓存与多服务器策略</td></tr><tr><td>时间同步</td><td>IP、SNTP/NTP 服务器可达</td><td>时钟在证书有效期内且误差可接受</td><td>TLS 报证书未生效/已过期；日志时间错乱</td><td>SNTP 状态与偏移；RTC/上次时间兜底需评估</td></tr><tr><td>TLS 握手</td><td>时间、信任根、SNI、主机名</td><td>证书链、主机名、有效期均通过</td><td>证书校验失败、握手重置；偶发成功</td><td>TLS 错误码、证书有效期、时钟；绝不默认关闭校验</td></tr><tr><td>业务（MQTT）</td><td>TLS、client ID、凭据、订阅</td><td>CONNACK 成功并收到期望消息</td><td>反复重连；收不到消息；重复消息</td><td>CONNACK 码、keepalive、QoS 与去重；退避重连</td></tr><tr><td>OTA</td><td>HTTP Range/TLS、存储分区、签名</td><td>下载完整且哈希/签名通过、切换后可启动</td><td>100% 后回滚；升级后不通或反复重启</td><td>Content-Range、哈希、启动计数与回滚日志</td></tr></tbody></table></div><p> 这张表的“证据”一列比“重试”更重要。举例：DNS 失败如果只打印“connect failed”，无法区分是 UDP 被防火墙丢弃、DNS 服务器 返回 NXDOMAIN，还是本地缓存了过期的 A 记录；TLS 失败如果不打印具体 alert 与证书字段，很容易被误修成关闭证书验证。 因此一个可运维的设备应当为每个阶段保留最近一次结果码、时间戳与关键字段（DHCP 的租约、DNS 的 TTL、TLS 的证书截止日期、 HTTP 状态码），并通过可读日志或诊断页暴露出来。低功耗设备也应把“失败阶段”上报给平台，而不是只报“在线/离线”。 </p><div class="callout key"><div class="callout-title">把“重试”做成状态，不要做成循环</div><p> 每个阶段的重试都要有上限、指数退避与抖动，并且记录“上次失败原因 + 下次计划时间”。全链路一起重试会造成 DHCP 风暴、 DNS 放大、TLS 握手风暴与服务器 SYN 洪峰；应只重试失败的阶段，并在进入下一个阶段前清理上一阶段的临时资源。 设备同时上电时，用 0–30 s 的随机延迟打散，比把超时调短更有效。 </p></div><h2 id="dhcp-dora、租约与续期时间账" tabindex="-1">DHCP：DORA、租约与续期时间账 <a class="header-anchor" href="#dhcp-dora、租约与续期时间账" aria-label="Permalink to &quot;DHCP：DORA、租约与续期时间账&quot;">​</a></h2><p> DHCP 解决的是“在没有地址时如何问到一个地址”。客户端从 <code>0.0.0.0:68</code> 发 DISCOVER（广播），服务器回 OFFER； 客户端再广播 REQUEST（同时选中服务器与请求 IP），服务器回 ACK 并携带租约与选项。四条消息构成 DORA，都是 UDP， 典型服务端端口 67、客户端端口 68。之所以 REQUEST 要广播，是为了让多个 offer 的服务器知道其他服务器没有被选中； 复杂网络里还存在 relay（giaddr）与 option 82，设备端通常只需处理直连或经中继的 ACK。 </p><pre><code>DHCP DORA 与租约时间轴（单服务器、无中继）：
客户端                                  服务器
  DHCPDISCOVER  (xid, chaddr)  ───broadcast──▶   OFFER (yiaddr, options 53/54/51/58/59)
  ◀──broadcast────  DHCPOFFER
  DHCPREQUEST   (xid, requested IP + server ID) ──broadcast──▶
  ◀──broadcast────  DHCPACK (yiaddr, mask, router, DNS, lease, T1, T2)
随后：T1（默认 50% 租约）→ 单播向原服务器续租（REQUEST/ACK）
      T2（默认 87.5%）→ 广播 rebind（可被其他服务器应答）
      租约到期仍未续上 → 必须停止使用该地址，不能继续让旧连接“假装可用”
注意：T1/T2 可由服务器 option 58/59 显式给出；没有时按租约比例计算。
</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · DHCP 报文与定时器的触发条件（选项编号按 RFC 2132；服务器实际下发的选项与租约优先于本地默认）</caption><thead><tr><th>步骤</th><th>方向/触发</th><th>关键字段</th><th>失败或遗漏的后果</th></tr></thead><tbody><tr><td>DISCOVER</td><td>客户端无有效地址时广播；可带 requested IP</td><td>xid、chaddr、option 53=1、55 参数请求列表</td><td>不重试则永远无地址；重试无上限则地址池/广播压力大</td></tr><tr><td>OFFER</td><td>服务器回；客户端比较多个 offer</td><td>yiaddr、51 租约、54 服务器 ID、58/59</td><td>只按第一个 offer 走，可能被恶意/错误服务器带偏；需执行选择策略</td></tr><tr><td>REQUEST</td><td>客户端广播；续租时单播</td><td>50 requested IP、54 selected server、53=3</td><td>不带 server ID 会让多个服务器同时确认；续租单播失败要回退广播</td></tr><tr><td>ACK/NAK</td><td>服务器回；NAK 表示地址无效</td><td>53=5/6、yiaddr、1 掩码、3 路由、6 DNS、51 租约</td><td>ACK 后不校验选项就配置，网关/DNS 丢；NAK 后不放弃旧地址会冲突</td></tr><tr><td>T1 续租</td><td>租约过半；单播到原服务器</td><td>option 58；REQUEST（续租）→ ACK</td><td>T1 长时间收不到 ACK 要重试并进入 T2；应用不应假设地址永久有效</td></tr><tr><td>T2 rebind</td><td>到 87.5% 租约；广播</td><td>option 59；任意服务器可应答</td><td>单播路径坏（NAT/服务器）时广播是最后机会；不应等到租约到期才动作</td></tr><tr><td>租约到期</td><td>未收到 ACK/NAK 的兜底</td><td>本地租约计时器</td><td>继续用过期地址会导致冲突与不可达；要通知应用断开/重连</td></tr></tbody></table></div><p> Demo 第一部分解析了一个构造的 DHCP ACK：长度 286 字节，<code>yiaddr=10.0.0.42</code>，租约 86400 s，T1=43200 s，T2=75600 s， 服务器与 DNS 分别是 10.0.0.1 与 10.0.0.53。设备收到 ACK 后应先把地址、掩码、网关、DNS 与 T1/T2 一起保存，再通知上层“地址可用”； 在续租成功后要更新租约计时，失败应按 T1/T2 的节奏重试并结合应用层心跳判断。另一个常被忽略的选项是 <code>option 54</code>： 续租时要发给“原服务器”，而不是看到一个新 offer 就换；如果原服务器不再响应、广播 rebind 得到不同服务器，旧连接也要准备重建。 </p><p> 如果网络没有 DHCP，设备常常要支持静态 IP/网关/DNS 的兜底。兜底不是“把 DHCP 超时设短然后立刻切静态”这么简单： 切换时可能产生 IP 冲突，静态地址还要与网关、VLAN、DNS、NTP 一起验证；设备最好在 NVM 保存上次成功配置，启动时按 “上次配置可用性检查 → DHCP → 静态兜底”的顺序尝试，并在每次切换时记录原因。不要在 DHCP 等待期间把网络任务完全阻塞： 串口控制台、本地配置端口与故障指示灯应继续可用；否则现场无法判断是等待地址还是已经卡死。 </p><h2 id="dns-与时间-名字解析、ttl-与证书的前置" tabindex="-1">DNS 与时间：名字解析、TTL 与证书的前置 <a class="header-anchor" href="#dns-与时间-名字解析、ttl-与证书的前置" aria-label="Permalink to &quot;DNS 与时间：名字解析、TTL 与证书的前置&quot;">​</a></h2><p> DNS 客户端发查询（通常是 UDP/53 的 A 记录；IPv6 用 AAAA），服务端用相同 transaction ID 响应。响应里包含问题、回答、权威与附加记录； 为节省字节，名字常用“压缩指针”指回报文前面的偏移（高两位为 11 的 2 字节指针）。解析器必须按 ID 匹配、校验响应码、检查是否截断 （TC 位，必要时改 TCP 重查），再提取地址与 TTL。Demo 第二部分构造了一个带 <code>0xC00C</code> 压缩指针的 A 响应，解析出 <code>api.example.com → 203.0.113.10</code>、TTL 300 s；这比盲目调用阻塞式 <code>getaddrinfo</code> 更适合需要控制超时与故障上报的嵌入式状态机。 </p><p> TTL 是缓存的生命周期，不是“永久映射”。设备在 TTL 到期前应重新解析，连接失败时要考虑解析结果是否过期；如果使用多个 DNS 服务器， 应按“主 → 备”或并发查询（注意报文量）执行，并记录哪个服务器成功。常见错误是只在开机解析一次、之后永久使用旧 IP： 服务端做蓝绿切换或 DNS TTL 到期换了地址，设备就会一直连向旧 IP；如果旧 IP 被别的服务占用，还可能发生 TLS 主机名校验失败或错误连接。 另一方面，DNS 查询的时间预算要与启动链一致，例如每次查询超时 2 s、最多重试 2 次、最多两个服务器；具体值取决于网络，但不能无限等待。 若使用 DNS over TLS/HTTPS，会显著增加握手与内存成本，嵌入式上应评估是否必要，而不是默认启用。 </p><p> “时间”是 TLS 的前置条件：证书有 <code>notBefore</code> 与 <code>notAfter</code>，系统时钟必须落在有效期内；校时通常用 SNTP（简单网络时间协议）， 它从服务器取得 UTC 时间并考虑网络延迟。设备上电后时钟从 RTC 或默认时间开始，若在 SNTP 前就建立 TLS，可能因为“证书尚未生效” 或“已过期”而失败；若为了绕过把证书校验关掉，则把整个 TLS 的安全性放弃。正确顺序是：先拿 IP 与 DNS，再校时并确认时间可信， 再建立需要证书校验的连接；SNTP 失败时可使用经评估的 RTC/上次可信时间，但必须在达到证书有效期边界前再次校时，且要防止时间被回拨导致的 重放风险。证书校验不只是“时间对”，还要检查主机名（SAN/CN）、信任链、吊销状态（或 pinning/短期证书策略），以及在 SNTP 之后重新评估已有连接。 </p><pre><code>TLS 前置条件与启动顺序（示意）：
  1) DHCP 给出 IP、掩码、网关、DNS 与租约
  2) DNS 解析出平台域名，记录 TTL 与解析时间
  3) SNTP 取得时间并检查：在证书 notBefore..notAfter 内；否则不校验证书
  4) 校验信任根（或证书固定策略）、主机名（SNI 与实际域名一致）
  5) 建立 TLS → MQTT/HTTP → OTA
若 SNTP 失败：
  - 不要直接关闭证书有效期/主机名校验；
  - 使用经评估的 RTC/上一次可信时间，并在过期边界前重试校时；
  - 记录“时间不可信”并禁止高风险操作（如 OTA）。
</code></pre><p> Demo 的 DNS 片段同时提醒：一个 A 响应可能返回多个地址或 CNAME 链；压缩指针可能指向问题段、前一条答案或附加记录。只解析“第一个 label”或 假设“答案紧跟问题”的实现，遇到真实递归解析器就会出错。生产代码应设置循环次数上限（防止恶意压缩指针循环）、限制响应长度、校验问题名与 响应类型，并对不同响应码（NXDOMAIN、SERVFAIL 等）给出可区分的重试策略；NXDOMAIN 不应无限重试。 </p><h2 id="http-与-tls-把下载拆成可续传的字节流" tabindex="-1">HTTP 与 TLS：把下载拆成可续传的字节流 <a class="header-anchor" href="#http-与-tls-把下载拆成可续传的字节流" aria-label="Permalink to &quot;HTTP 与 TLS：把下载拆成可续传的字节流&quot;">​</a></h2><p> OTA 最常见的传输方式是 HTTPS 下载。HTTP/1.1 请求由方法、路径、头部、空行与可选请求体组成；响应由状态行、头部与响应体构成。 嵌入式客户端需要正确处理：<code>Content-Length</code>（知道总长与何时结束）、<code>Transfer-Encoding: chunked</code>（分块但无总长）、 <code>Connection: keep-alive</code>（复用连接）、重定向（3xx 与 Location）与 <code>Range</code>（断点续传）。如果只读 <code>read()</code> 直到连接关闭，遇到 keep-alive 会一直等；如果只看状态码 200，忽略实际长度与类型，则可能把 HTML 错误页当作固件写入。 </p><pre><code>一次断点续传的 HTTP 语义（条件：服务器支持 Range，且镜像未变化）：
GET /fw/device-1.2.3.bin HTTP/1.1
Host: ota.example.com
Range: bytes=786432-
If-Range: &quot;sha256-abc123...&quot;       （或使用 Last-Modified / ETag 校验镜像未变）

HTTP/1.1 206 Partial Content
Content-Range: bytes 786432-1572863/1572864
Content-Length: 786432
Content-Type: application/octet-stream

失败分支：若响应是 200 OK，说明服务器忽略了 Range 或镜像已变化 → 不能把新数据追加到旧偏移，
必须从头下载并清空/重建临时分区；若响应 416，检查 Range 与总长；若 206 的 Content-Range 起点不是请求偏移，也要拒绝。
</code></pre><p> TLS 层要算清握手与证书成本。TLS 1.3 的正常握手是 1-RTT（会话恢复可 0-RTT，但 0-RTT 有重放风险，升级类操作通常不建议依赖）， TLS 1.2 通常需要 2-RTT；证书链越长、内存越紧，握手越慢。设备侧应验证证书链与主机名，保存必要的根证书/中间证书或固定的信任锚， 并为证书轮换留出 OTA 更新信任根的路径；不要编译一个“永远通过”的校验回调。时间、SNI 与域名匹配是三个独立检查：把 IP 直连却用域名证书、 或通过代理改了 Host，都可能导致 SNI/主机名不匹配。需要明确说明“车间内网”也不能默认关闭校验，除非有独立的设备身份与签名机制。 </p><p> TLS 的连接状态与 HTTP 的下载状态要分开管理。握手失败、HTTP 408/429/5xx、网络中断、写入 Flash 失败需要不同的重试节奏： 服务器 429 应尊重 <code>Retry-After</code> 并退避；408/连接超时可以重试；证书错误通常不应盲目重试；下载内容校验失败必须从头再取，不能直接启用。 下载进度应保存为“镜像版本 + 已下载偏移 + 已校验前缀哈希 + 镜像 ETag/签名”的持久记录，而不是只存一个字节数；否则断电恢复后无法判断 哪一段可以信任，容易把两次不同版本的响应拼在一起。 </p><h2 id="mqtt-会话、qos-与重复消息" tabindex="-1">MQTT：会话、QoS 与重复消息 <a class="header-anchor" href="#mqtt-会话、qos-与重复消息" aria-label="Permalink to &quot;MQTT：会话、QoS 与重复消息&quot;">​</a></h2><p> MQTT 以发布/订阅方式传输消息。固定头包含报文类型、DUP、QoS、RETAIN 与剩余长度（可变长编码，最多 4 字节）；CONNECT 携带 client ID、 清理会话标志、keepalive 等；CONNACK 返回会话状态与结果码；PUBLISH 携带主题、可选报文标识与载荷；QoS 1 用 PUBACK 确认， QoS 2 用 PUBREC/PUBREL/PUBCOMP 四步交互。固定头与剩余长度的解析必须严格按规范，否则一个错误长度就会让后续字节流全部错位。 Demo 第三部分用标准库构造并解析一个 QoS 1 PUBLISH，同时演示“同一报文标识重复到达”时如何去重。 </p><div class="table-wrap"><table class="data"><caption>表 3 · MQTT 的服务质量与会话语义（按 MQTT 3.1.1 与 5.0 的通用语义；具体会话过期、原因码与特性支持以所连 broker 与版本为准）</caption><thead><tr><th>能力</th><th>交付语义</th><th>报文/实现要点</th><th>嵌入式选用条件</th></tr></thead><tbody><tr><td>QoS 0</td><td>至多一次，可能丢</td><td>只发 PUBLISH，无确认；依赖 TCP 但应用层不重试</td><td>周期遥测、旧值可丢；网络好、带宽紧</td></tr><tr><td>QoS 1</td><td>至少一次，可能重复</td><td>PUBLISH + PUBACK；重发时 DUP=1；接收方按报文标识去重</td><td>遥测/告警/升级通知；需应用幂等或消息 ID 去重</td></tr><tr><td>QoS 2</td><td>恰好一次（协议层）</td><td>PUBLISH/PUBREC/PUBREL/PUBCOMP；状态更复杂</td><td>重复代价高且 broker 支持良好时；内存与往返成本更高</td></tr><tr><td>持久会话</td><td>断线期间保留订阅/未确认消息</td><td>client ID 固定、clean session 关闭；MQTT 5 用 session expiry 控制</td><td>设备可能短时断网、需补收命令；要评估 broker 存储与重放语义</td></tr><tr><td>keepalive</td><td>客户端与 broker 维持连接的活动信号</td><td>CONNECT 中声明；客户端按时发 PINGREQ，broker 在约 1.5 倍周期无活动后断开</td><td>需小于 NAT 空闲超时；不要把 PINGREQ 当作业务存活证明</td></tr></tbody></table></div><p> Demo 的 PUBLISH 报文首字节为 <code>0x32</code>（PUBLISH、QoS 1、DUP=0、RETAIN=0），剩余长度 38，主题 <code>dev/42/telemetry</code>， 报文标识 <code>0x1234</code>，载荷为 <code>{&quot;t&quot;:21.5,&quot;rh&quot;:48}</code>；第二次收到同一标识时识别为重复，但仍要回 PUBACK，否则 broker 会继续重试。 这里的“去重”仅限当前会话内的 QoS 1 重复；若设备重启、会话重建后 broker 再投递，报文标识可能已被复用，真正需要“不重复执行”的业务 （如扣费、开关动作）应在应用层带全局唯一消息 ID 与幂等键，而不是只靠 MQTT 报文标识。另一方面，QoS 1 的 PUBACK 也可能丢失， 发送方会以 DUP=1 重发，所以发送队列必须保留未确认消息直到收到 PUBACK，不能发完即删。 </p><p> 连接生命周期要与业务状态机分开：MQTT 层的重连不应导致业务层重复订阅/重复初始化。推荐在重连成功后恢复订阅，再开始发布；对保留消息与 遗嘱消息（Last Will）按需使用，注意遗嘱只能表达 broker 观察到的“异常断开”，不能替代设备业务心跳。重连要有随机抖动与指数退避， 并区分“认证/证书失败”（应告警、不盲目重试）、“网络超时”（可重试）、“broker 拒绝”（查 client ID 冲突、权限、配额）。 如果设备既是发布者又是命令接收者，要对命令做幂等处理、有效期与防重放校验，并记录回执；这些应用层语义不能由 QoS 单独保证。 </p><h2 id="ota-镜像、范围请求、掉电恢复" tabindex="-1">OTA：镜像、范围请求、掉电恢复 <a class="header-anchor" href="#ota-镜像、范围请求、掉电恢复" aria-label="Permalink to &quot;OTA：镜像、范围请求、掉电恢复&quot;">​</a></h2><p> 一个可恢复的 OTA，不是“下载完重启”这么简单，而是把整个升级过程做成有状态、可验证、可回滚的事务：检查设备型号、硬件版本与可用空间； 下载到非运行槽或 staging 区；边下边写、边算哈希；下载完成后校验哈希与签名、检查版本号与防回滚计数；把“待验证”状态写入持久元数据； 复位进入 bootloader；bootloader 验证通过后切换启动槽并保留旧槽，首次启动成功再由应用确认提交；任何阶段失败都能回到旧版本。 A/B 分区与 MCUboot 等方案都采用类似思路，但分区布局、交换算法与签名格式的具体细节取决于实现。 </p><p> 传输侧的关键是“下载器只负责产生一段可信的字节流”，而“镜像是否可用”由校验与启动链决定。用 HTTP Range 断点续传可以避免弱网下从头下载， 但必须处理前面提到的 200/206 分支、镜像版本变化与 Content-Range 校验；每个块写入 Flash 前要按页对齐，写入后要确认失败可回滚。 如果直接把整包下载到 RAM 再写 Flash，1.5 MiB 镜像对多数 MCU 已经放不下，因此通常是分块缓冲（例如 4–32 KiB）+ 边下边写； 但块太小又会让 HTTP 请求往返成为瓶颈：Demo 中 1.5 MiB 镜像、100 ms RTT、512 KiB/s 有效吞吐下，1 KiB 分块请求总耗时约 233 s， 32 KiB 分块约 10 s，而单次流式下载约 3.3 s。可见“断点续传”的块大小必须与 RTT、Flash 页大小、RAM 余量一起设计， 不能把 Range 请求当成每收一块就发一次的同步 RPC。 </p><pre><code>OTA 时间预算（构造算例，非实测；1.5 MiB 镜像，有效吞吐 512 KiB/s，RTT=100 ms）：
  纯传输：1,572,864 B / 524,288 B/s = 3.00 s
  单次 GET + TLS/HTTP 建立（约 3 RTT）：约 3.30 s
  每 1 KiB 一次 Range 请求（请求-响应约 1.5 RTT）：约 233.4 s
  每 4 KiB 一次 Range 请求：约 60.6 s；每 32 KiB 一次：约 10.2 s
  若已完成 60% 后断线：续传余下 40% 需 1.20 s + 0.15 s 往返 ≈ 1.35 s；从头重下约 3.15 s

Flash 时间可能比网络更长（条件示例：64 KiB 扇区、擦除 0.5 s/扇区、写入 256 KiB/s）：
  1.5 MiB / 64 KiB = 24 个扇区；擦除合计约 12 s；写入约 6 s
  若串行执行，约 18 s &gt; 网络传输 3 s → 下载必须背压，不能“先全下到 RAM 再慢慢写”。
</code></pre><p> 校验与掉电恢复是 OTA 的另一半。建议至少做到：下载阶段保存“偏移 + 已校验前缀摘要 + 镜像标识”；完整镜像做 SHA-256 等摘要校验， 再用设备信任的公钥验签（签名覆盖版本与镜像摘要）；元数据用双副本 + 写入顺序保证掉电后仍可判定，启动槽切换要有“待验证/已确认/回滚” 三态；首次启动后由应用确认，超时未确认则由 bootloader 回滚。不要把“100% 下载完成”等同于“可启动”，也不要在下载过程中覆盖正在运行的镜像； 如果只有一个槽，必须有恢复模式（串口/USB/网络救援）且验证锁死风险。存储分区与文件系统的掉电一致性可继续参考 <a href="/embedded/03-linux/storage-filesystems.html">存储与文件系统</a>，但引导槽切换的语义由 bootloader 与元数据协议决定，不只是文件系统职责。 </p><div class="table-wrap"><table class="data"><caption>表 4 · OTA 常见失败点、可观测证据与防护（适用于 A/B 槽或 staging+bootloader 方案；具体分区与签名流程按产品设计）</caption><thead><tr><th>失败点</th><th>现象/证据</th><th>应做的防护</th></tr></thead><tbody><tr><td>Range 被忽略或镜像变更</td><td>续传请求收到 200 或 Content-Range 起点不符；哈希失败</td><td>严格校验 206/Content-Range/If-Range；否则从 0 重新下载并清空旧前缀</td></tr><tr><td>下载中断电</td><td>偏移与已写数据不一致；重启后继续写导致损坏</td><td>持久化元数据双副本；按块/页提交；启动时校验已写前缀；必要时整段重下</td></tr><tr><td>Flash 写失败/坏块</td><td>写入返回错误、读回校验不符、擦除超时</td><td>写后回读或页校验；失败记录并重试/换槽；损坏镜像不得置为可启动</td></tr><tr><td>镜像损坏或被篡改</td><td>哈希/签名不通过；版本或硬件型号不符；防回滚计数被回退</td><td>摘要 + 公钥签名 + 型号/版本/防回滚校验；在 bootloader 与下载器两侧都检查</td></tr><tr><td>升级后无法启动</td><td>启动计数增加、看门狗复位、无应用确认</td><td>A/B 槽 + 启动确认超时回滚；保留旧镜像与最小恢复通道</td></tr><tr><td>升级成功但业务不通</td><td>新版本连不上云；配置/证书/协议变更</td><td>升级后自检与上报；保留回滚开关；不要把“能启动”当作“升级成功”</td></tr></tbody></table></div><h2 id="可运行-demo-解析-dhcp-dns-mqtt-与-ota-时间账" tabindex="-1">可运行 Demo：解析 DHCP/DNS/MQTT 与 OTA 时间账 <a class="header-anchor" href="#可运行-demo-解析-dhcp-dns-mqtt-与-ota-时间账" aria-label="Permalink to &quot;可运行 Demo：解析 DHCP/DNS/MQTT 与 OTA 时间账&quot;">​</a></h2><p> 下面脚本只用 Python 标准库，做四件事：构造并解析一个 DHCP ACK（含租约/T1/T2）、构造并解析带压缩指针的 DNS A 响应、 构造并解析 MQTT QoS 1 PUBLISH 并演示重复报文标识、按给定条件计算 OTA 分块/续传/重启的时间账。所有报文都是脚本构造的样本， 便于你改字段复算；它们不是现场抓包，OTA 吞吐与 RTT 也是显式假设，不是实测。 </p><pre><code>&quot;&quot;&quot;EMB-ETH-05 Demo: DHCP/DNS parsing, MQTT encoding, OTA time budget.
Standard library only. Run: python demo5_app.py
All packets are constructed examples; OTA numbers are model assumptions.
&quot;&quot;&quot;
import socket
import struct

# ---------- 1. DHCP: parse a BOOTREPLY carried in a UDP payload ----------
MAGIC = bytes([99, 130, 83, 99])
TYPES = {1: &quot;DISCOVER&quot;, 2: &quot;OFFER&quot;, 3: &quot;REQUEST&quot;, 4: &quot;DECLINE&quot;,
         5: &quot;ACK&quot;, 6: &quot;NAK&quot;, 7: &quot;RELEASE&quot;, 8: &quot;INFORM&quot;}


def opt(code, data):
    return bytes([code, len(data)]) + data


def build_dhcp_ack():
    chaddr = bytes.fromhex(&quot;020000000001&quot;).ljust(16, b&quot;\\0&quot;)
    fixed = struct.pack(&quot;!BBBBIHH4s4s4s4s16s64s128s&quot;,
                        2, 1, 6, 0, 0x12345678, 0, 0,
                        b&quot;\\0&quot; * 4, socket.inet_aton(&quot;10.0.0.42&quot;),
                        socket.inet_aton(&quot;10.0.0.1&quot;), b&quot;\\0&quot; * 4,
                        chaddr, b&quot;&quot;, b&quot;&quot;)
    opts = (opt(53, b&quot;\\x05&quot;)
            + opt(1, socket.inet_aton(&quot;255.255.255.0&quot;))
            + opt(3, socket.inet_aton(&quot;10.0.0.1&quot;))
            + opt(6, socket.inet_aton(&quot;10.0.0.53&quot;))
            + opt(51, struct.pack(&quot;!I&quot;, 86400))
            + opt(58, struct.pack(&quot;!I&quot;, 43200))
            + opt(59, struct.pack(&quot;!I&quot;, 75600))
            + opt(54, socket.inet_aton(&quot;10.0.0.1&quot;))
            + b&quot;\\xff&quot;)
    return fixed + MAGIC + opts


def parse_dhcp(msg):
    xid = struct.unpack_from(&quot;!I&quot;, msg, 4)[0]
    yiaddr = socket.inet_ntoa(msg[16:20])
    chaddr = &quot;:&quot;.join(&quot;%02x&quot; % b for b in msg[28:34])
    assert msg[236:240] == MAGIC
    i, opts = 240, {}
    while i &lt; len(msg):
        code = msg[i]
        i += 1
        if code == 0:
            continue
        if code == 255:
            break
        ln = msg[i]
        i += 1
        opts[code] = msg[i:i + ln]
        i += ln
    mtype = TYPES.get(opts.get(53, b&quot;\\0&quot;)[0], &quot;?&quot;)
    lease = struct.unpack(&quot;!I&quot;, opts[51])[0]
    t1 = struct.unpack(&quot;!I&quot;, opts[58])[0] if 58 in opts else lease // 2
    t2 = struct.unpack(&quot;!I&quot;, opts[59])[0] if 59 in opts else lease * 7 // 8
    return dict(xid=xid, type=mtype, ip=yiaddr, mac=chaddr,
                lease=lease, t1=t1, t2=t2,
                server=socket.inet_ntoa(opts[54]),
                dns=socket.inet_ntoa(opts[6]))


dhcp = build_dhcp_ack()
d = parse_dhcp(dhcp)
print(&quot;=== 1. DHCP ACK ===&quot;)
print(&quot;len=%d first bytes=%s&quot; % (len(dhcp), dhcp[:12].hex()))
print(&quot;type=%(type)s xid=0x%(xid)08x ip=%(ip)s server=%(server)s dns=%(dns)s&quot; % d)
print(&quot;lease=%(lease)s s  T1=%(t1)s s  T2=%(t2)s s  (T1=50%%, T2=87.5%%)&quot; % d)


# ---------- 2. DNS: parse a compressed A response ----------
def dns_name(name):
    return b&quot;&quot;.join(bytes([len(p)]) + p.encode() for p in name.split(&quot;.&quot;)) + b&quot;\\0&quot;


def build_dns_answer():
    hdr = struct.pack(&quot;!HHHHHH&quot;, 0x1A2B, 0x8180, 1, 1, 0, 0)
    q = dns_name(&quot;api.example.com&quot;) + struct.pack(&quot;!HH&quot;, 1, 1)
    ans = (struct.pack(&quot;!HHHIH&quot;, 0xC00C, 1, 1, 300, 4)
           + socket.inet_aton(&quot;203.0.113.10&quot;))
    return hdr + q + ans


def read_dns_name(msg, off):
    labels, jumped, end, hops = [], False, None, 0
    while True:
        ln = msg[off]
        if ln == 0:
            off += 1
            return &quot;.&quot;.join(labels), (end if jumped else off)
        if ln &amp; 0xC0 == 0xC0:
            if not jumped:
                end = off + 2
            off = ((ln &amp; 0x3F) &lt;&lt; 8) | msg[off + 1]
            jumped = True
            hops += 1
            if hops &gt; 20:
                raise ValueError(&quot;compression loop&quot;)
            continue
        labels.append(msg[off + 1:off + 1 + ln].decode(&quot;ascii&quot;))
        off += 1 + ln


def parse_dns(msg):
    ident, flags, qd, an, ns, ar = struct.unpack_from(&quot;!HHHHHH&quot;, msg, 0)
    off = 12
    qname, off = read_dns_name(msg, off)
    qtype, qclass = struct.unpack_from(&quot;!HH&quot;, msg, off)
    off += 4
    name, off = read_dns_name(msg, off)
    rtype, rclass, ttl, rdlen = struct.unpack_from(&quot;!HHIH&quot;, msg, off)
    off += 10
    ip = socket.inet_ntoa(msg[off:off + rdlen])
    return ident, flags, qd, an, qname, qtype, name, rtype, ttl, ip


dns = build_dns_answer()
ident, flags, qd, an, qname, qtype, rname, rtype, ttl, ip = parse_dns(dns)
print()
print(&quot;=== 2. DNS A response (name compression) ===&quot;)
print(&quot;id=0x%04x flags=0x%04x qd=%d an=%d&quot; % (ident, flags, qd, an))
print(&quot;question=%s type=%d; answer=%s type=%d ttl=%d -&gt; %s&quot;
      % (qname, qtype, rname, rtype, ttl, ip))
print(&quot;cache usability: this answer is fresh for %d s; re-resolve before expiry&quot; % ttl)


# ---------- 3. MQTT: remaining length, PUBLISH QoS1, duplicate packet id ----------
def mqtt_rem_len(n):
    out = bytearray()
    while True:
        b = n % 128
        n //= 128
        out.append(b | 0x80 if n else b)
        if not n:
            return bytes(out)


def mqtt_rem_decode(data, pos):
    mult, val = 1, 0
    while True:
        b = data[pos]
        pos += 1
        val += (b &amp; 0x7F) * mult
        if not b &amp; 0x80:
            return val, pos
        mult *= 128
        if mult &gt; 128 ** 4:
            raise ValueError(&quot;malformed remaining length&quot;)


def make_publish(topic, payload, packet_id, dup=0):
    body = struct.pack(&quot;!H&quot;, len(topic)) + topic.encode() + struct.pack(&quot;!H&quot;, packet_id) + payload
    first = (3 &lt;&lt; 4) | (dup &lt;&lt; 3) | (1 &lt;&lt; 1)     # PUBLISH, QoS 1
    return bytes([first]) + mqtt_rem_len(len(body)) + body


def parse_publish(data):
    first = data[0]
    rlen, pos = mqtt_rem_decode(data, 1)
    body = data[pos:pos + rlen]
    tlen = struct.unpack_from(&quot;!H&quot;, body, 0)[0]
    topic = body[2:2 + tlen].decode()
    pos = 2 + tlen
    packet_id = struct.unpack_from(&quot;!H&quot;, body, pos)[0]
    payload = body[pos + 2:]
    return dict(type=first &gt;&gt; 4, dup=(first &gt;&gt; 3) &amp; 1,
                qos=(first &gt;&gt; 1) &amp; 3, retain=first &amp; 1,
                rlen=rlen, topic=topic, packet_id=packet_id, payload=payload)


payload = b&#39;{&quot;t&quot;:21.5,&quot;rh&quot;:48}&#39;
pkt = make_publish(&quot;dev/42/telemetry&quot;, payload, 0x1234)
p1 = parse_publish(pkt)
seen = {p1[&quot;packet_id&quot;]}
p2 = parse_publish(pkt)          # retransmission after ACK loss
dup = p2[&quot;packet_id&quot;] in seen
print()
print(&quot;=== 3. MQTT PUBLISH QoS1 ===&quot;)
print(&quot;remaining length 321 encodes as&quot;, mqtt_rem_len(321).hex())
print(&quot;packet len=%d first=0x%02x remaining_len=%d&quot; % (len(pkt), pkt[0], p1[&quot;rlen&quot;]))
print(&quot;type=%d qos=%d dup=%d retain=%d topic=%s packet_id=0x%04x payload=%s&quot;
      % (p1[&quot;type&quot;], p1[&quot;qos&quot;], p1[&quot;dup&quot;], p1[&quot;retain&quot;], p1[&quot;topic&quot;],
         p1[&quot;packet_id&quot;], p1[&quot;payload&quot;].decode()))
print(&quot;second delivery with packet_id=0x%04x -&gt; %s (dedupe, still send PUBACK)&quot;
      % (p2[&quot;packet_id&quot;], &quot;DUPLICATE&quot; if dup else &quot;new&quot;))


# ---------- 4. OTA time budget ----------
IMAGE = 1536 * 1024          # 1.5 MiB
RTT = 0.100                  # 100 ms
GOODPUT = 512 * 1024         # bytes/s after TLS and TCP overhead (assumption)
BASE = IMAGE / GOODPUT
print()
print(&quot;=== 4. OTA budget: %d bytes, goodput %d KiB/s, RTT %.0f ms ===&quot;
      % (IMAGE, GOODPUT // 1024, RTT * 1000))
print(&quot;pure transfer time = %.2f s&quot; % BASE)
for block in (1024, 4096, 32768):
    nblocks = (IMAGE + block - 1) // block
    per_req = 1.5 * RTT      # request + response turnaround (assumption)
    total = BASE + nblocks * per_req
    print(&quot;  range block=%5d B -&gt; %4d requests, request overhead=%.1f s, total=%.1f s&quot;
          % (block, nblocks, nblocks * per_req, total))
print(&quot;single GET + resume only on failure: %.2f s transfer + 0.3 s setup = %.2f s&quot;
      % (BASE, BASE + 3 * RTT))
print(&quot;60%% done, then drop; resume remaining 40%%: %.2f s + 0.15 s = %.2f s&quot;
      % (IMAGE * 0.4 / GOODPUT, IMAGE * 0.4 / GOODPUT + 1.5 * RTT))
print(&quot;restart from byte 0 after the same drop: %.2f s + 0.15 s = %.2f s&quot;
      % (BASE, BASE + 1.5 * RTT))
</code></pre><p> 运行：保存为 <code>app_protocol_budget.py</code>，执行 <code>python app_protocol_budget.py</code>（Python 3.8+，仅标准库）。实际输出如下： </p><pre><code>=== 1. DHCP ACK ===
len=286 first bytes=020106001234567800000000
type=ACK xid=0x12345678 ip=10.0.0.42 server=10.0.0.1 dns=10.0.0.53
lease=86400 s  T1=43200 s  T2=75600 s  (T1=50%, T2=87.5%)

=== 2. DNS A response (name compression) ===
id=0x1a2b flags=0x8180 qd=1 an=1
question=api.example.com type=1; answer=api.example.com type=1 ttl=300 -&gt; 203.0.113.10
cache usability: this answer is fresh for 300 s; re-resolve before expiry

=== 3. MQTT PUBLISH QoS1 ===
remaining length 321 encodes as c102
packet len=40 first=0x32 remaining_len=38
type=3 qos=1 dup=0 retain=0 topic=dev/42/telemetry packet_id=0x1234 payload={&quot;t&quot;:21.5,&quot;rh&quot;:48}
second delivery with packet_id=0x1234 -&gt; DUPLICATE (dedupe, still send PUBACK)

=== 4. OTA budget: 1572864 bytes, goodput 512 KiB/s, RTT 100 ms ===
pure transfer time = 3.00 s
  range block= 1024 B -&gt; 1536 requests, request overhead=230.4 s, total=233.4 s
  range block= 4096 B -&gt;  384 requests, request overhead=57.6 s, total=60.6 s
  range block=32768 B -&gt;   48 requests, request overhead=7.2 s, total=10.2 s
single GET + resume only on failure: 3.00 s transfer + 0.3 s setup = 3.30 s
60% done, then drop; resume remaining 40%: 1.20 s + 0.15 s = 1.35 s
restart from byte 0 after the same drop: 3.00 s + 0.15 s = 3.15 s
</code></pre><p> 读法：DHCP 输出给出的是“拿到地址后应保存的状态”，其中 T1/T2 由 option 58/59 给出，而不是固定按 50% 重算；DNS 输出显示压缩指针可以 指回问题段（<code>0xC00C</code> 指向偏移 12），TTL=300 表示应在这个时间窗口内重新解析；MQTT 输出显示 QoS 1 的 PUBLISH 首字节 0x32、 剩余长度 38、主题与报文标识可被正确取出，第二次同标识到达时要判重并仍回 PUBACK；OTA 输出说明 1.5 MiB 镜像在 100 ms RTT 下， 1 KiB 分块请求会被往返开销拖到约 233 s，而 32 KiB 分块约 10 s，单流续传则约 3.3 s + 断线续传约 1.35 s。时间账不是“把块调大”就够了： 块还要受 Flash 页大小、RAM、写入速度与应用响应约束；Block 过大则失败重传成本高，块过小则 RTT 成本高。 </p><p> 验证与边界：改 <code>lease</code>、T1/T2 选项可验证缺省回退逻辑；给 DHCP 增加 option 121 或 42 需自行扩展解析器；改 DNS 响应为 CNAME 链、 多 A 记录或 NXDOMAIN 时，当前解析器只读第一条答案，不能直接用于生产；MQTT 脚本只演示 QoS 1 报文，不含 CONNECT/CONNACK、 QoS 2、持久会话与 broker 行为；OTA 公式忽略 TCP 慢启动、TLS 证书链大小、服务器限流、重传、Flash 擦写与掉电恢复成本。 这些算例用于建立数量级与条件假设，生产前应以目标网络、目标存储与目标 broker 实测校准；同时协议字段以 RFC 与 OASIS 规范为准， 不要用抓包工具显示的一行摘要替代对原始字段的校验。 </p><h2 id="失效反例-100-后变砖-问题不在网络" tabindex="-1">失效反例：100% 后变砖，问题不在网络 <a class="header-anchor" href="#失效反例-100-后变砖-问题不在网络" aria-label="Permalink to &quot;失效反例：100% 后变砖，问题不在网络&quot;">​</a></h2><p> 一个设备在弱网升级中反复断线，工程师实现了 Range 续传：每次断线后从已写字节数继续请求。一次升级中，服务器因缓存策略对带 Range 的请求 返回了 <code>200 OK</code> 和完整镜像；客户端只检查“状态码是 2xx”，就把完整镜像从旧偏移开始追加，最终镜像大小对不上且哈希失败，但 它的校验逻辑只看下载长度是否达到镜像大小，未检查内容；设备随后把损坏镜像标记为待启动，重启后 bootloader 验签失败，设备进入恢复模式。 另一个更隐蔽的变体是：镜像哈希校验通过，但客户端在下载完成前就把“待升级”标志写入，掉电后 bootloader 启动了半截镜像。 </p><pre><code>失败证据形态（示意，非本机抓包）：
请求：  GET /fw/device-1.2.3.bin   Range: bytes=786432-
响应：  HTTP/1.1 200 OK            (期望 206 Partial Content)
        Content-Length: 1572864    (期望 786432)
        Content-Range: &lt;缺失&gt;
客户端：offset 仍从 786432 追加 → 临时镜像长度 2359296 B；hash 校验失败
元数据：pending=1 在下载 96% 时已写入；复位后 bootloader 读到 pending 但镜像未完成

判读：状态码 2xx 不等于“续传成功”；下载长度达到预期不等于“镜像可信”；
      “100%”不等于“可启动”；pending 标志必须在完整校验之后才提交。
</code></pre><p> 修复分三层。传输层：对 Range 响应严格判断 206、Content-Range 的起点/总长与 If-Range/ETag；若收到 200 就丢弃当前临时段并从 0 重下，记录版本与镜像标识；下载时同时计算前缀哈希并持久化。镜像层：完整大小与哈希通过后，再验证版本、硬件型号、签名与防回滚计数； 签名失败或长度不符时清空临时槽，不切换启动标记。启动层：bootloader 读取持久元数据（双副本），仅在镜像完整且验证通过时启动新槽； 首次启动后应用确认，未确认则回滚；启动计数与日志写到可观测区域。三层都通过之后，才允许上报“升级成功”。 </p><p> 时间校时也会制造“像网络问题”的假象：某设备 RTC 电池耗尽，启动后时间回到 2020 年，而 SNTP 请求因 DNS 未就绪先失败； 设备先建立 MQTT，TLS 报“证书尚未生效”，重连逻辑却把它归类成网络超时，于是无退避地重试并反复打印同一错误，几十分钟后 SNTP 才成功。 修复不是关闭证书校验，而是调整状态机：让 SNTP 成功成为 TLS 的前置条件；把 TLS 证书错误与网络错误分成不同状态与日志；时间不可信时 禁止 OTA 与高风险管理操作；DNS 与 SNTP 失败都要有可区分的超时/重试上限。任何“跳过验证”的临时开关都必须默认关闭，并有审计记录。 </p><ol class="steps"><li><strong>阶段化启动</strong>：为链路、DHCP、DNS、SNTP、TLS、MQTT/HTTP、OTA 分别记录状态、最近错误与下次重试时间；不要用一个大 while 循环包办。</li><li><strong>超时与退避</strong>：每个阶段都设总时限、单次超时与重试上限，失败按阶段指数退避加抖动；设备批量上电时加随机启动延迟。</li><li><strong>DHCP 状态</strong>：ACK 后保存 IP/掩码/网关/DNS/租约/T1/T2；验证续租、NAK、租约到期与静态兜底；告知应用地址失效。</li><li><strong>DNS 与缓存</strong>：校验 transaction ID、响应码、压缩指针循环与 TTL；多服务器策略明确；解析失败与 NXDOMAIN 分开处理。</li><li><strong>可信时间</strong>：TLS 前校时，检查证书有效期与主机名；SNTP 失败不关闭校验；记录时钟来源与偏移，防止大幅回拨。</li><li><strong>HTTP/TLS 正确性</strong>：正确处理 Content-Length、chunked、keep-alive、重定向与 Range；206/Content-Range 校验；证书链、SNI 与主机名检查。</li><li><strong>MQTT 会话</strong>：区分 QoS 0/1/2 与持久会话；QoS 1 保留直到 PUBACK；应用级消息 ID 幂等；keepalive 小于 NAT 超时；重连退避。</li><li><strong>OTA 事务</strong>：非运行槽/暂存区；元数据双副本；哈希 + 签名 + 版本/防回滚；完整校验后才标记可启动；确认与回滚闭环。</li><li><strong>掉电与弱网回归</strong>：下载中断电、Range 响应 200/416/镜像变化、DNS 失败、SNTP 失败、TLS 过期、broker 拒绝、Flash 写失败都要有测试。</li><li><strong>可观测与安全</strong>：日志带阶段、耗时、错误码、目标与镜像版本；不泄露口令/私钥；证书轮换与信任根更新路径明确。</li></ol><p> 最后，应用协议的“能通”要由可验证的语义定义：DHCP 地址与续租正常、DNS 在 TTL 内可解析、时间在证书有效期内、TLS 主机名与信任链通过、 MQTT 回执与去重正确、OTA 从下载到启动确认与回滚都可复现。只测“连接成功”会漏掉这些状态之间的缝隙。抓包与计数器、日志的组合排障见 <a href="/embedded/14-protocol-stacks/network-debug-tools.html">网络抓包与诊断</a>；HTTP/MQTT 之下 TCP 的窗口、重传与 keepalive 边界见 <a href="/embedded/14-protocol-stacks/tcpip-internals.html">TCP/IP 在嵌入式的真实边界</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><div class="sources"><ol><li><b>A</b>：RFC 2131（DHCP）、RFC 2132（DHCP 选项）——DORA、租约、T1/T2、option 53/54/58/59 等定义；RFC 1034/1035（DNS）——查询、响应、压缩指针、TTL 与响应码。</li><li><b>A</b>：RFC 9110（HTTP 语义）与 RFC 9112（HTTP/1.1）——Range/Content-Range/206/内容长度/分块传输；RFC 8446（TLS 1.3）与 RFC 5246（TLS 1.2）——握手轮次与证书校验语义；RFC 5905/4330（NTP/SNTP）——时间同步概念。</li><li><b>A</b>：OASIS《MQTT Version 3.1.1》与《MQTT Version 5.0》规范——固定头、剩余长度、QoS 0/1/2、报文标识、持久会话与 keepalive；具体特性以 broker 支持为准。</li><li><b>A</b>：lwIP 2.x 源码与文档中的 DHCP、DNS、MQTT 客户端与 SNTP 应用（<code>src/core/dhcp.c</code>、<code>src/core/dns.c</code>、<code>src/apps/mqtt/</code>、<code>src/apps/sntp/</code>）——协议状态机与内存约束的实现参考。</li><li><b>B</b>：mbedTLS 与 OpenSSL 官方文档——证书链验证、SNI、主机名校验、时间与过期检查、证书/私钥存储建议；接口与配置随版本而变。</li><li><b>B</b>：MCUboot 官方文档与示例（A/B 槽、镜像头、签名/哈希校验、交换与回滚）——OTA 引导与防砖方案的工程参考；分区与安全启动细节需按产品芯片与安全模型核对。</li><li><b>C</b>：Gourley、Totty 等《HTTP: The Definitive Guide》与 HiveMQ 的 MQTT 系列文章——HTTP 缓存/Range、MQTT 会话与 QoS 的工程解释；教材与第三方资料以规范原文为准。</li><li><b>D</b>：本文失效反例来自脱敏的 OTA/联网现场复盘（Range 被忽略、待升级标志提前写入、时钟未同步导致 TLS 失败）；Demo 的 DHCP/DNS/MQTT 为构造报文，OTA 时间与 Flash 数字为条件化假设，不代表实测。</li></ol></div><p> 边界：本文聚焦设备侧 DHCP/DNS、时间、HTTP/TLS、MQTT 与 OTA 的组合与状态边界，不展开 TLS 密码学细节、PKI 体系、MQTT broker 集群运维或 OTA 分区实现逐字节格式；安全启动与证书管理应结合具体平台的安全芯片、密钥存储与生产烧录流程。截至 2026-12，相关 RFC、MQTT 版本、 各 broker 与 TLS 库能力仍在演进；文中时间数字、包长与选项值来自脚本与假设，实际设计以所用规范、SDK/库版本、云端接口与目标网络实测为准。 </p>`,53)])])}const q=e(a,[["render",s]]);export{c as __pageData,q as default};
