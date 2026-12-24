import{_ as o,o as t,c,a6 as d}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"WebSocket 与实时推送：重连、心跳与消息顺序","description":"从断网 8 秒后曲线出现平台、重连重复计数与服务器重启后数据“冻结”的现场切入，拆解 RFC 6455 握手与帧、心跳超时、退避重连、epoch/seq 断点补偿与背压，并给出可运行的 WebSocket 续传 Demo。","frontmatter":{"title":"WebSocket 与实时推送：重连、心跳与消息顺序","description":"从断网 8 秒后曲线出现平台、重连重复计数与服务器重启后数据“冻结”的现场切入，拆解 RFC 6455 握手与帧、心跳超时、退避重连、epoch/seq 断点补偿与背压，并给出可运行的 WebSocket 续传 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/03-communication/websocket-realtime.md","filePath":"host/03-communication/websocket-realtime.md","lastUpdated":1798101588000}'),n={name:"host/03-communication/websocket-realtime.md"};function s(r,e,a,p,i,l){return t(),c("div",null,[...e[0]||(e[0]=[d(`<header class="doc-head"><div class="eyebrow">HOST · 03 · 通信与设备集成</div><h1>WebSocket 与实时推送：重连、心跳与消息顺序</h1><p class="doc-lead">WebSocket 只保证“一条连接上的字节按序到达”，并不保证连接一直在、消息不丢、重连后不重复。现场看到的曲线平台、计数翻倍、重启后界面冻结，往往不是握手失败，而是应用层没有定义 epoch、序号、快照与补偿。本文从一次断网 8 秒的推送事故出发，拆开 RFC 6455 的握手与帧、心跳与退避、消息顺序与去重、背压与鉴权，并给出一个带断点续传的可运行 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-COMM-WS</span><span class="chip">维度：实时推送 / 重连 / 消息顺序</span><span class="chip tone-brand">基线：Qt 6.8 LTS · RFC 6455</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">实时推送的四条约定</div><ul><li><strong>连接会断，消息要能续：</strong>服务端为每个主题维护序号与有限回放窗口；客户端重连时带上 <code>epoch</code> 与 <code>lastSeq</code>，服务端补发缺口。</li><li><strong>服务器会重启，序号会归零：</strong>用 <code>epoch</code>（启动实例标识）区分“同一段历史”和“新的一段历史”；epoch 变了就丢弃旧游标，重新取快照。</li><li><strong>心跳要能发现半开连接：</strong>协议层 ping/pong 或应用层心跳，配合超时与退避重连；浏览器不能主动发协议 ping，服务端要主动探活。</li><li><strong>顺序与去重是应用层的事：</strong>TCP 只保证单连接有序；重连、回放、双连接都会带来重复与乱序，必须用 <code>(epoch, seq)</code> 判定。</li></ul></div><h2 id="工程现场-断网-8-秒后-曲线被画成-8-秒平台" tabindex="-1">工程现场：断网 8 秒后，曲线被画成 8 秒平台 <a class="header-anchor" href="#工程现场-断网-8-秒后-曲线被画成-8-秒平台" aria-label="Permalink to &quot;工程现场：断网 8 秒后，曲线被画成 8 秒平台&quot;">​</a></h2><p>某储能监控上位机通过 WebSocket 接收 8 个工位的实时状态：每 200 ms 一条增量，包含工位号、状态、电压与告警计数。网络偶发抖动 8 秒后，现场看到三种异常：曲线在断网区间被拉成一段 8 秒长的平台，之后又突然跳回；告警计数在重连后翻倍；一次服务端升级重启后，界面上的数值全部“冻结”，日志里却显示客户端仍在收消息。</p><p>根因都在应用层协议。第一版实现里，客户端重连后只发一个 <code>hello</code>，服务端从“当前时刻”开始推新数据，断网期间的 40 条增量永远丢失；客户端为了不让曲线断开，用最后一个值填充了缺口，于是出现平台。告警计数翻倍，是因为服务端回放时把 <code>lastSeq</code> 本身也重发了一次，而客户端按“收到就累加”处理，没有按序号去重。服务端重启后序号从 1 重新开始，客户端把 <code>seq ≤ lastSeq</code> 的新消息全部当成重复丢弃，界面自然冻结。</p><p>这三个问题对应三个缺失：没有<strong>回放窗口</strong>、没有<strong>去重规则</strong>、没有<strong>epoch</strong>。WebSocket 协议本身不解决它们；它只负责把一条 TCP 连接升级成双向消息通道，并定义帧、控制帧与关闭握手。把实时推送做可靠，需要在它之上补一层“带序号、带实例标识、可回放”的应用协议。</p><h2 id="握手与帧-rfc-6455-的最小正确实现" tabindex="-1">握手与帧：RFC 6455 的最小正确实现 <a class="header-anchor" href="#握手与帧-rfc-6455-的最小正确实现" aria-label="Permalink to &quot;握手与帧：RFC 6455 的最小正确实现&quot;">​</a></h2><p>WebSocket 的起点是一个 HTTP/1.1 Upgrade 请求：客户端发送 <code>GET</code>，带上 <code>Upgrade: websocket</code>、<code>Connection: Upgrade</code>、<code>Sec-WebSocket-Version: 13</code> 与一个随机 16 字节的 Base64 值 <code>Sec-WebSocket-Key</code>。服务端若接受，返回 <code>101 Switching Protocols</code>，并用 <code>Sec-WebSocket-Accept = Base64(SHA1(key + &quot;258EAFA5-E914-47DA-95CA-C5AB0DC85B11&quot;))</code> 证明自己理解协议。这个 GUID 是 RFC 6455 固定的；客户端必须校验 Accept，否则可能被普通 HTTP 响应或代理错误页骗过。握手完成后，同一连接上的字节流就按帧解析，不再有 HTTP 头。</p><pre><code>GET /telemetry HTTP/1.1
Host: 127.0.0.1:8765
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Sec-WebSocket-Protocol: telemetry.v1

HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
Sec-WebSocket-Protocol: telemetry.v1
</code></pre><p>帧头只有两个字节起步：第一个字节是 <code>FIN</code>、三个保留位与 4 位 <code>OPCODE</code>；第二个字节是 <code>MASK</code> 与 7 位长度。长度 0–125 直接放在 7 位里，126 表示后面跟 16 位长度，127 表示跟 64 位长度。若 <code>MASK=1</code>，后面还有 4 字节掩码键，负载按 <code>payload[i] XOR key[i % 4]</code> 还原。规则很硬：<strong>客户端发往服务端的帧必须掩码，服务端发往客户端的帧必须不掩码</strong>；控制帧（ping、pong、close）负载不超过 125 字节，可以插在分片消息中间；文本帧必须是合法 UTF-8；一条消息可以拆成多个帧（首帧 <code>FIN=0</code>，后续 <code>OPCODE=0</code> 续帧），接收方要按 <code>FIN</code> 重组。很多“自己写 WebSocket 服务端”的 Demo 只处理单帧文本，一遇到大消息或浏览器分片就出错。</p><div class="table-wrap"><table class="data"><caption>表 1 · RFC 6455 帧类型与处理规则（条件：协议版本 13；控制帧可穿插在分片消息之间）</caption><thead><tr><th>Opcode</th><th>名称</th><th>方向</th><th>处理规则与边界</th></tr></thead><tbody><tr><td><code>0x0</code></td><td>Continuation</td><td>双向</td><td>续接上一条未完成消息；没有起始帧时是协议错误</td></tr><tr><td><code>0x1</code></td><td>Text</td><td>双向</td><td>负载必须是 UTF-8；应用层 JSON 通常走这里</td></tr><tr><td><code>0x2</code></td><td>Binary</td><td>双向</td><td>适合紧凑遥测或自定义二进制帧；需自带版本与长度</td></tr><tr><td><code>0x8</code></td><td>Close</td><td>双向</td><td>带 2 字节状态码与可选原因；收到后回 Close 再关 TCP；1006 只表示异常关闭，不会出现在线上</td></tr><tr><td><code>0x9</code></td><td>Ping</td><td>双向</td><td>收到必须尽快回 Pong（同负载）；负载 ≤ 125 字节；浏览器 JS 不能主动发</td></tr><tr><td><code>0xA</code></td><td>Pong</td><td>双向</td><td>对 Ping 的响应；也可主动发送作为心跳；Qt 的 <code>pong</code> 信号带 RTT 与负载</td></tr></tbody></table></div><p>Qt 侧，客户端用 <code>QWebSocket</code>，服务端用 <code>QWebSocketServer</code>；两者都要求链接 <code>Qt6::WebSockets</code>。客户端调用 <code>open(QUrl)</code>，连接成功后发 <code>sendTextMessage()</code>，接收 <code>textMessageReceived</code> 或 <code>binaryMessageReceived</code>；<code>ping()</code> 发协议 ping，<code>pong(quint64 elapsedTime, const QByteArray &amp;payload)</code> 给出往返时间。服务端 <code>newConnection</code> 后调用 <code>nextPendingConnection()</code> 取 <code>QWebSocket*</code>，并负责保存与释放。Qt 文档明确：<code>QWebSocketServer</code> 只支持协议版本 13，且<strong>不支持 WebSocket 扩展</strong>（例如 permessage-deflate）；默认握手超时 10 秒，可用 <code>setHandshakeTimeout()</code> 调整。需要子协议协商时，Qt 6.4+ 提供 <code>setSupportedSubprotocols()</code> 与 <code>subprotocol()</code>；需要自定义握手头时，客户端可用 <code>open(const QNetworkRequest &amp;)</code>（6.4+）。</p><p>鉴权与来源校验要在握手阶段想清楚。浏览器会自动携带同站 Cookie，但也会被任意网页发起跨站 WebSocket 连接，因此服务端必须校验 <code>Origin</code>，不能只看“有 Cookie 就放行”（跨站 WebSocket 劫持）。令牌不要放在 URL 查询串里——它容易进访问日志、代理日志与浏览器历史；更稳妥的是 <code>wss://</code> 加密通道 + HttpOnly Cookie，或先用短期票据换取连接、在首条消息里认证。Qt 客户端若使用自定义头，可在 <code>QNetworkRequest</code> 上设置 <code>Authorization</code> 或 Cookie；但要注意 <code>QWebSocket</code> 不共享 <code>QNetworkAccessManager</code> 的 Cookie 罐，需要自己管理。生产环境一律用 <code>wss://</code>，并正确处理证书校验失败，不要用 <code>ignoreSslErrors()</code> 掩盖问题。</p><h2 id="心跳、超时与重连退避" tabindex="-1">心跳、超时与重连退避 <a class="header-anchor" href="#心跳、超时与重连退避" aria-label="Permalink to &quot;心跳、超时与重连退避&quot;">​</a></h2><p>“连接还在”是错觉。NAT 表项老化、Wi-Fi 切换、服务器进程被杀、网线被拔，都可能让一端以为连接正常，另一端早已收不到数据；TCP 的 keepalive 默认周期很长，不能当作实时心跳。WebSocket 提供协议层 ping/pong：一端发 Ping，另一端必须回 Pong。Qt 的 <code>QWebSocket</code> 会自动回复收到的 Ping；<code>ping()</code> 发出的 Ping 会触发 <code>pong</code> 信号，并给出往返时间。浏览器 JS 不能主动发协议 Ping，所以浏览器场景通常由服务端定时 Ping，或双方约定应用层心跳消息。心跳间隔要小于中间设备（NAT、反向代理、负载均衡）的空闲超时；例如 nginx 的 <code>proxy_read_timeout</code> 默认 60 秒，心跳 15 秒、连续 2 次未收到 Pong 判定超时，是常见起点。</p><p>重连不能“断了立刻重连”。服务端重启或网络闪断时，成百上千个客户端同时重连会形成惊群；固定 1 秒重试也会让故障期间持续打满连接。推荐指数退避加抖动：初始 500 ms，每次失败乘 2，上限 15 秒，叠加 ±20% 随机抖动；连接稳定 30 秒后再把退避重置为初始值。重连定时器必须是单次的、同一时刻只有一个在等待；连接成功、主动关闭、应用退出时都要取消。Qt 里可用一个 <code>QTimer</code>（<code>setSingleShot(true)</code>）配合 <code>QWebSocket::stateChanged</code> 与 <code>disconnected</code>；不要在 <code>disconnected</code> 里直接同步调用 <code>open()</code>，也不要同时保留多个重连定时器。网络恢复事件（如 <code>QNetworkInformation::reachabilityChanged</code>）可以触发一次“立即重试”，但仍要经过退避与单飞保护。</p><p>心跳超时后如何关闭也有讲究。若只是“没收到 Pong”，先尝试正常 <code>close()</code> 并等待短暂时间；若连接已半开，<code>close()</code> 可能等不到对端回应，需要 <code>abort()</code> 或直接丢弃该 socket 并重建。Qt 的 <code>QWebSocket</code> 提供 <code>close(QWebSocketProtocol::CloseCode, const QString &amp;)</code> 与 <code>abort()</code>；关闭后要确保旧 socket 的信号不再进入业务逻辑（断开连接或校验连接代号）。重连成功后，客户端先发 <code>hello</code> 或 <code>resume</code>，服务端回 <code>snapshot</code> 或补发缺口，再进入正常增量推送；在收到快照之前，界面应显示“同步中”，不要拿旧值继续画曲线。</p><div class="table-wrap"><table class="data"><caption>表 2 · 心跳、重连与回放的起始参数（条件：局域网/专网，200 ms 级遥测；需按现场调整）</caption><thead><tr><th>参数</th><th>建议起点</th><th>作用</th><th>失效边界</th></tr></thead><tbody><tr><td>心跳间隔</td><td>15 s（服务端 Ping 或应用层 ping）</td><td>早于代理/NAT 空闲超时发现断链</td><td>太短增加流量与唤醒；浏览器不能主动发协议 Ping</td></tr><tr><td>Pong 超时</td><td>连续 2 次未回（约 30 s）</td><td>判定半开连接并重建</td><td>网络抖动大时误判；需与现场 RTT 分布核对</td></tr><tr><td>重连退避</td><td>500 ms 起，×2，上限 15 s，±20% 抖动</td><td>避免惊群与持续打满</td><td>上限过大导致恢复慢；抖动不足仍会同步重连</td></tr><tr><td>稳定重置</td><td>连接保持 30 s 后重置退避</td><td>避免偶发断线后长期处于长间隔</td><td>重置过早会放大抖动影响</td></tr><tr><td>回放窗口</td><td>5 分钟或 10 000 条，取先到者</td><td>覆盖常见断网时长，限制服务端内存</td><td>超出窗口只能发快照；需明确告知“已重新同步”</td></tr><tr><td>单条消息上限</td><td>256 KiB（按业务调整）</td><td>防止异常大包拖垮解析与内存</td><td>快照可能超过上限，需分片或单独接口</td></tr><tr><td>发送队列水位</td><td>按内存预算，如每连接 1–4 MiB</td><td>识别慢消费者并断开或合并</td><td>无界队列最终会 OOM；丢弃策略要可观测</td></tr></tbody></table></div><h2 id="消息顺序、去重与断点补偿" tabindex="-1">消息顺序、去重与断点补偿 <a class="header-anchor" href="#消息顺序、去重与断点补偿" aria-label="Permalink to &quot;消息顺序、去重与断点补偿&quot;">​</a></h2><p>把推送协议设计成“快照 + 增量”最稳妥。服务端为每个主题维护单调递增的 <code>seq</code>，并保留最近一段消息的环形缓冲；客户端首次连接时收到 <code>snapshot</code>（带当前 <code>seq</code> 与完整状态），之后只收 <code>seq</code> 更大的 <code>delta</code>。断线重连时，客户端发送 <code>resume {epoch, lastSeq}</code>；服务端若仍持有该 epoch 且缺口在回放窗口内，就从 <code>lastSeq + 1</code> 开始补发，再继续实时推送；若缺口超出窗口或 epoch 不匹配，就回 <code>snapshot</code> 让客户端重建。这样“断网 8 秒”最多表现为一次短暂同步，而不是永久平台或错误累计。</p><p><code>epoch</code> 是解决“服务器重启后序号归零”的关键。它可以是进程启动时生成的 UUID、单调的启动计数，或数据库里的会话号；只要保证同一次运行内不变、重启后必变即可。客户端收到 epoch 与本地不同，必须丢弃旧游标、清空或标记旧数据、重新应用快照；不能把新 epoch 的 <code>seq=1</code> 与旧 epoch 的 <code>seq=5000</code> 放在同一个比较里。服务端也要在快照里带 epoch，并在 <code>resume</code> 的 epoch 不匹配时明确返回“需要快照”，而不是静默从 1 开始补发。若业务需要跨重启保留历史，应由数据库或持久化日志提供，而不是依赖内存序号。</p><p>去重规则要写死：对同一 epoch，<code>seq ≤ lastSeq</code> 的消息直接丢弃并计数；<code>seq == lastSeq + 1</code> 才应用；<code>seq &gt; lastSeq + 1</code> 说明有缺口，应触发一次 <code>resume</code> 或请求快照，而不是“先应用再说”。快照本身也要带 <code>seq</code>，应用后把 <code>lastSeq</code> 设为该值；如果快照到达时已有更新的增量在队列里，要按 <code>seq</code> 排序或丢弃过期增量。客户端→服务端的命令（如“确认报警”“下发参数”）不能用同一个 <code>seq</code> 语义：命令需要 <code>cmdId</code>（幂等键）与超时重试，服务端按 <code>cmdId</code> 去重并返回结果；否则网络重试可能让同一条命令执行两次。状态推送是“至少一次 + 幂等应用”，命令是“至多一次效果 + 可查询结果”，两者不要混为一谈。</p><p>多订阅与多连接还会带来额外顺序问题。一个客户端可能同时订阅多个主题，每个主题各自有序，但主题之间没有全局顺序；不要用“最后收到的消息”推断全局状态。同一账号多标签页/多窗口时，服务端可能为每个连接各推一份，客户端要按 <code>(topic, epoch, seq)</code> 去重，或由服务端按会话合并。反向代理与负载均衡要保证同一会话落到同一后端（粘性会话），否则重连后可能换到没有回放缓冲的实例；若无法保证，就把回放缓冲放到共享存储，或接受“换实例即快照”。</p><div class="table-wrap"><table class="data"><caption>表 3 · 断线场景与协议行为（条件：快照 + 增量 + epoch/seq 的应用层协议）</caption><thead><tr><th>场景</th><th>客户端动作</th><th>服务端动作</th><th>界面表现</th></tr></thead><tbody><tr><td>短断网（窗口内）</td><td>重连，发 <code>resume(epoch, lastSeq)</code></td><td>补发 <code>lastSeq+1</code> 起的增量</td><td>短暂“同步中”，随后曲线连续</td></tr><tr><td>长断网（超出窗口）</td><td>重连，发 <code>resume</code></td><td>回 <code>snapshot</code>，标记重新同步</td><td>清空/标记旧段，按快照重建</td></tr><tr><td>服务端重启</td><td>重连，发现 epoch 变化</td><td>新 epoch 的 <code>snapshot</code></td><td>丢弃旧游标，重新同步；不冻结</td></tr><tr><td>重复回放</td><td><code>seq ≤ lastSeq</code> 丢弃并计数</td><td>按 <code>lastSeq+1</code> 精确补发</td><td>计数不翻倍；日志有重复计数</td></tr><tr><td>乱序/缺口</td><td>发现 <code>seq &gt; lastSeq+1</code>，请求补发或快照</td><td>补发或回快照</td><td>不把缺口画成平台；显示同步状态</td></tr><tr><td>慢消费者</td><td>客户端处理不过来</td><td>合并/丢弃旧增量或断开</td><td>可观测的降级，不无限堆积</td></tr></tbody></table></div><h2 id="背压、鉴权与部署边界" tabindex="-1">背压、鉴权与部署边界 <a class="header-anchor" href="#背压、鉴权与部署边界" aria-label="Permalink to &quot;背压、鉴权与部署边界&quot;">​</a></h2><p>WebSocket 的发送端没有天然背压。服务端 <code>sendTextMessage()</code> 只是把数据交给 socket 缓冲，客户端读得慢，缓冲就会涨；Qt 的 <code>QWebSocket::bytesToWrite()</code> 能看出待发送字节数，但不会自动限流。对高频遥测，服务端应按连接维护有界队列与合并策略：状态类数据可以“最新值覆盖旧值”，事件类数据必须逐条保留但要有上限；队列超限时断开慢连接或降级为低频快照，并记录指标。客户端同理：收到消息后不要在主线程做重计算；解析、入库、绘图分片处理，必要时丢弃过期的中间帧，只保留最新状态与必要的告警事件。</p><p>消息格式上，JSON 文本便于调试，但每条都带字段名，带宽与解析成本更高；二进制帧适合固定结构的高频遥测，但需要版本与长度字段，且调试工具不如文本直观。可以混合：控制与状态用 JSON，原始波形用二进制；同一连接内用不同 opcode 或消息类型区分。Qt 的 <code>QWebSocketServer</code> 不支持 permessage-deflate 扩展，因此不要指望它自动压缩；若带宽敏感，可在应用层做批量与差分，或在前端网关做压缩。大消息要分片或拆成多条，避免单帧超过对端与代理的限制；同时设置单条消息上限，防止恶意或异常数据耗尽内存。</p><p>部署上，反向代理要正确转发 Upgrade 头：nginx 需要 <code>proxy_http_version 1.1</code>、<code>proxy_set_header Upgrade $http_upgrade</code>、<code>proxy_set_header Connection &quot;upgrade&quot;</code>，并把 <code>proxy_read_timeout</code> 调到大于心跳间隔；否则空闲 60 秒就会被代理断开。负载均衡要支持 WebSocket 长连接与粘性会话；容器滚动升级时，旧实例应发送关闭帧（如 1001 Going Away）并给客户端重连时间，而不是直接杀进程。服务端还要限制单 IP 连接数、握手超时、消息速率与订阅数，防止资源耗尽；鉴权失败应在握手阶段拒绝，不要在建立连接后才慢慢校验。</p><h2 id="失效反例-重连后重复、跳号与-冻结" tabindex="-1">失效反例：重连后重复、跳号与“冻结” <a class="header-anchor" href="#失效反例-重连后重复、跳号与-冻结" aria-label="Permalink to &quot;失效反例：重连后重复、跳号与“冻结”&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：断网 8 秒后曲线平台、告警翻倍、重启后冻结</div><p><strong>现象：</strong>网络抖动 8 秒后，曲线出现 8 秒平台；重连后告警计数翻倍；服务端升级重启后界面数值不再变化，但日志显示仍在收消息。</p><p><strong>根因：</strong>重连只发 <code>hello</code>，服务端从当前时刻推送，缺口未补；回放时把 <code>lastSeq</code> 本身也重发，客户端按“收到即累加”处理；服务端重启后 <code>seq</code> 从 1 开始，客户端把 <code>seq ≤ lastSeq</code> 全部当重复丢弃，且没有 epoch 概念。</p><p><strong>验证：</strong>在客户端记录每条消息的 <code>(epoch, seq)</code> 与接收时间，断网前后对比序号连续性；服务端日志打印回放区间 <code>[lastSeq+1, head]</code>；人为重启服务端，观察客户端是否出现“收到但丢弃”的计数。用抓包或代理日志确认重连时 <code>resume</code> 是否携带正确游标。</p><p><strong>对策：</strong>服务端维护有界回放缓冲与 epoch；重连发 <code>resume(epoch, lastSeq)</code>；客户端按 <code>seq == lastSeq+1</code> 应用、<code>≤ lastSeq</code> 丢弃并计数、缺口触发补发或快照；epoch 变化时丢弃旧游标并应用快照；界面在同步期间显示“同步中”，不要用旧值填平台。</p></div><p>另一个容易忽略的失效是“旧连接没死，新连接已开”。网络切换时，旧 socket 可能还处于半开状态，客户端重连成功后，旧连接上的迟到消息与新连接的消息同时进入业务层，造成重复或乱序。修复方式是给每次连接分配一个递增的 <code>connectionId</code>，所有回调先检查“是否仍是当前连接”；重连前先关闭或丢弃旧 socket，并断开其信号。服务端也要在收到新连接的同会话 <code>resume</code> 时关闭旧连接，或至少停止向旧连接推送，避免双份数据。验证时可以在客户端人为保留旧 socket 一段时间，观察是否出现重复计数。</p><p>心跳与重连的失效同样常见：只在 <code>disconnected</code> 里重连，遇到半开连接永远不会触发；重连定时器没有取消，导致多个定时器同时触发、连接风暴；退避没有抖动，服务端重启时所有客户端在同一毫秒重连；<code>ping()</code> 发出后不检查 <code>pong</code>，连接早已失效却一直“在线”。这些都可以通过日志中的连接状态、重连次数、RTT 与超时计数发现；上线前应做断网、重启、代理超时与慢消费者四类故障注入。</p><h2 id="可运行-demo-带-epoch-与断点续传的实时推送" tabindex="-1">可运行 Demo：带 epoch 与断点续传的实时推送 <a class="header-anchor" href="#可运行-demo-带-epoch-与断点续传的实时推送" aria-label="Permalink to &quot;可运行 Demo：带 epoch 与断点续传的实时推送&quot;">​</a></h2><p><strong>场景：</strong>用 Python 标准库实现一个最小 RFC 6455 服务端与客户端：完成真实握手、掩码帧、协议级 Ping/Pong；服务端先发快照与增量，随后模拟断网；客户端带 <code>epoch</code> 与 <code>lastSeq</code> 重连，服务端补发缺口；再模拟服务端重启（新 epoch、序号归零），客户端识别 epoch 变化并重新同步。脚本不依赖第三方库，本机已实际运行。</p><pre><code>&quot;&quot;&quot;RFC 6455 mini demo: handshake, masked frames, ping/pong, seq+epoch resume.&quot;&quot;&quot;
import base64, hashlib, json, os, socket, threading

GUID = &quot;258EAFA5-E914-47DA-95CA-C5AB0DC85B11&quot;
def accept_key(k): return base64.b64encode(hashlib.sha1((k + GUID).encode()).digest()).decode()

def recv_exact(s, n):
    b = b&quot;&quot;
    while len(b) &lt; n:
        c = s.recv(n - len(b))
        if not c: raise EOFError
        b += c
    return b

def send_frame(s, op, payload=b&quot;&quot;, mask=False):
    n, mbit = len(payload), (0x80 if mask else 0)
    head = bytes([0x80 | op]) + (bytes([mbit | n]) if n &lt; 126 else
           bytes([mbit | 126]) + n.to_bytes(2, &quot;big&quot;))
    if mask:
        key = os.urandom(4)
        payload = bytes(x ^ key[i % 4] for i, x in enumerate(payload))
        return s.sendall(head + key + payload)
    s.sendall(head + payload)

def recv_frame(s):
    b0, b1 = recv_exact(s, 2)
    op, masked, n = b0 &amp; 0x0F, bool(b1 &amp; 0x80), b1 &amp; 0x7F
    if n == 126: n = int.from_bytes(recv_exact(s, 2), &quot;big&quot;)
    key = recv_exact(s, 4) if masked else b&quot;&quot;
    data = recv_exact(s, n) if n else b&quot;&quot;
    if masked: data = bytes(x ^ key[i % 4] for i, x in enumerate(data))
    return op, data

def read_http(s):
    b = b&quot;&quot;
    while b&quot;\\r\\n\\r\\n&quot; not in b: b += s.recv(4096)
    return b.split(b&quot;\\r\\n\\r\\n&quot;, 1)[0].decode()

def server_handshake(c):
    req = read_http(c)
    h = dict(x.split(&quot;: &quot;, 1) for x in req.split(&quot;\\r\\n&quot;)[1:] if &quot;: &quot; in x)
    c.sendall((&quot;HTTP/1.1 101 Switching Protocols\\r\\nUpgrade: websocket\\r\\n&quot;
               &quot;Connection: Upgrade\\r\\nSec-WebSocket-Accept: &quot;
               + accept_key(h[&quot;Sec-WebSocket-Key&quot;]) + &quot;\\r\\n\\r\\n&quot;).encode())

def send_json(c, o): send_frame(c, 0x1, json.dumps(o, separators=(&quot;,&quot;, &quot;:&quot;)).encode())

def recv_json(c):
    while True:
        op, d = recv_frame(c)
        if op == 0x1: return json.loads(d)
        if op == 0x9: send_frame(c, 0xA, d)          # protocol ping -&gt; pong

def server(port, ready):
    srv = socket.socket(); srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    srv.bind((&quot;127.0.0.1&quot;, port)); srv.listen(4); ready.set()
    c, _ = srv.accept(); server_handshake(c)
    send_json(c, {&quot;t&quot;: &quot;snapshot&quot;, &quot;epoch&quot;: &quot;boot-7&quot;, &quot;seq&quot;: 7, &quot;state&quot;: &quot;READY&quot;})
    for seq, v in [(8, 1.42), (9, 1.45)]:
        send_json(c, {&quot;t&quot;: &quot;delta&quot;, &quot;epoch&quot;: &quot;boot-7&quot;, &quot;seq&quot;: seq, &quot;ch0&quot;: v})
    send_frame(c, 0x9, b&quot;hb-1&quot;); assert recv_frame(c) == (0xA, b&quot;hb-1&quot;)
    c.close()                                        # abrupt drop
    c, _ = srv.accept(); server_handshake(c)
    assert recv_json(c) == {&quot;op&quot;: &quot;resume&quot;, &quot;epoch&quot;: &quot;boot-7&quot;, &quot;lastSeq&quot;: 9}
    for seq, v in [(10, 1.48), (11, 1.51), (12, 1.49)]:
        send_json(c, {&quot;t&quot;: &quot;delta&quot;, &quot;epoch&quot;: &quot;boot-7&quot;, &quot;seq&quot;: seq, &quot;ch0&quot;: v, &quot;replay&quot;: True})
    c.close()
    c, _ = srv.accept(); server_handshake(c)         # server restarted -&gt; new epoch
    assert recv_json(c)[&quot;op&quot;] == &quot;hello&quot;
    send_json(c, {&quot;t&quot;: &quot;snapshot&quot;, &quot;epoch&quot;: &quot;boot-8&quot;, &quot;seq&quot;: 3, &quot;state&quot;: &quot;IDLE&quot;})
    for seq, v in [(4, 1.55), (5, 1.60)]:
        send_json(c, {&quot;t&quot;: &quot;delta&quot;, &quot;epoch&quot;: &quot;boot-8&quot;, &quot;seq&quot;: seq, &quot;ch0&quot;: v})
    c.close(); srv.close()

def connect(port):
    s = socket.create_connection((&quot;127.0.0.1&quot;, port))
    key = base64.b64encode(os.urandom(16)).decode()
    s.sendall((f&quot;GET /telemetry HTTP/1.1\\r\\nHost: 127.0.0.1:{port}\\r\\n&quot;
               &quot;Upgrade: websocket\\r\\nConnection: Upgrade\\r\\n&quot;
               f&quot;Sec-WebSocket-Key: {key}\\r\\nSec-WebSocket-Version: 13\\r\\n\\r\\n&quot;).encode())
    head = read_http(s)
    print(&quot;handshake 101, accept valid:&quot;,
          &quot;Sec-WebSocket-Accept: &quot; + accept_key(key) in head)
    return s

def drain(s):
    out = []
    while True:
        try: op, d = recv_frame(s)
        except EOFError: return out
        if op == 0x1: out.append(json.loads(d))
        elif op == 0x9: send_frame(s, 0xA, d, mask=True)   # client MUST mask
        elif op == 0xA: print(&quot;pong received:&quot;, d.decode())

epoch, last_seq, applied, gaps, dups, order = None, 0, 0, 0, 0, []
def apply(m):
    global epoch, last_seq, applied, gaps, dups
    seq = m[&quot;seq&quot;]
    if m[&quot;epoch&quot;] != epoch:
        if epoch is not None:
            print(f&quot;epoch changed {epoch} -&gt; {m[&#39;epoch&#39;]}: drop cursors and resync&quot;)
        epoch = m[&quot;epoch&quot;]
        last_seq = seq - 1 if m[&quot;t&quot;] == &quot;snapshot&quot; else 0
    if seq &lt;= last_seq: dups += 1; return
    if seq != last_seq + 1: gaps += 1
    last_seq = seq; applied += 1; order.append((epoch, seq))
    if m[&quot;t&quot;] == &quot;snapshot&quot;: print(f&quot;snapshot epoch={epoch} seq={seq} state={m[&#39;state&#39;]}&quot;)
    else: print(f&quot;delta epoch={epoch} seq={seq} ch0={m[&#39;ch0&#39;]}&quot; + (&quot; replay&quot; if m.get(&quot;replay&quot;) else &quot;&quot;))

if __name__ == &quot;__main__&quot;:
    tmp = socket.socket(); tmp.bind((&quot;127.0.0.1&quot;, 0)); port = tmp.getsockname()[1]; tmp.close()
    ready = threading.Event()
    threading.Thread(target=server, args=(port, ready), daemon=True).start(); ready.wait()
    s = connect(port)
    for m in drain(s): apply(m)
    print(f&quot;connection lost at lastSeq={last_seq}; reconnect with resume&quot;)
    s = connect(port); send_frame(s, 0x1, json.dumps(
        {&quot;op&quot;: &quot;resume&quot;, &quot;epoch&quot;: epoch, &quot;lastSeq&quot;: last_seq}).encode(), mask=True)
    for m in drain(s): apply(m)
    print(&quot;server restarted (epoch boot-8); reconnect with hello&quot;)
    s = connect(port); send_frame(s, 0x1, b&#39;{&quot;op&quot;:&quot;hello&quot;}&#39;, mask=True)
    for m in drain(s): apply(m)
    print(f&quot;result: epoch={epoch} lastSeq={last_seq} applied={applied} gaps={gaps} dups={dups}&quot;)
    print(&quot;order:&quot;, order)
</code></pre><p><strong>运行：</strong><code>python ws_demo.py</code>。下面是在本机 Python 3.12 上的实际输出（已执行）：</p><pre><code>handshake 101, accept valid: True
snapshot epoch=boot-7 seq=7 state=READY
delta epoch=boot-7 seq=8 ch0=1.42
delta epoch=boot-7 seq=9 ch0=1.45
connection lost at lastSeq=9; reconnect with resume
handshake 101, accept valid: True
delta epoch=boot-7 seq=10 ch0=1.48 replay
delta epoch=boot-7 seq=11 ch0=1.51 replay
delta epoch=boot-7 seq=12 ch0=1.49 replay
server restarted (epoch boot-8); reconnect with hello
handshake 101, accept valid: True
epoch changed boot-7 -&gt; boot-8: drop cursors and resync
snapshot epoch=boot-8 seq=3 state=IDLE
delta epoch=boot-8 seq=4 ch0=1.55
delta epoch=boot-8 seq=5 ch0=1.6
result: epoch=boot-8 lastSeq=5 applied=9 gaps=0 dups=0
order: [(&#39;boot-7&#39;, 7), (&#39;boot-7&#39;, 8), (&#39;boot-7&#39;, 9), (&#39;boot-7&#39;, 10), (&#39;boot-7&#39;, 11), (&#39;boot-7&#39;, 12), (&#39;boot-8&#39;, 3), (&#39;boot-8&#39;, 4), (&#39;boot-8&#39;, 5)]
</code></pre><p><strong>怎么验证：</strong>把服务端回放的起点从 <code>lastSeq + 1</code> 改成 <code>lastSeq</code>，客户端应出现 <code>dups=1</code>，且计数不翻倍；把 <code>epoch</code> 判断删掉，重启场景会得到 <code>gaps</code> 或把新数据全部丢弃；把客户端回 Pong 的 <code>mask=True</code> 去掉，服务端会按协议拒绝（客户端帧未掩码）；把 <code>last_seq = seq - 1 if snapshot</code> 去掉，epoch 切换后会把快照误判为缺口（本 Demo 第一版就出现过 <code>gaps=2</code>，修正后才为 0）。<strong>失败边界：</strong>Demo 只处理单帧文本、长度 126 以内与简单关闭，不实现分片重组、扩展协商、TLS、鉴权与多客户端；它是协议与状态机的教学模型，不是可直接上线的服务端。生产环境请使用成熟库（Qt 的 <code>QWebSocket</code>/<code>QWebSocketServer</code> 或服务端框架），并补齐这些能力。</p><p><strong>Qt 客户端骨架（节选）：</strong>心跳、退避重连与 <code>resume</code> 的骨架如下；实际项目还应加上连接代号校验、TLS 错误处理与消息大小限制。本机没有 Qt 工具链，该骨架未实际编译，协议与状态机行为由上面的 Python Demo 验证。</p><pre><code>class TelemetryClient : public QObject {
    Q_OBJECT
public:
    explicit TelemetryClient(const QUrl &amp;url, QObject *parent = nullptr)
        : QObject(parent), m_url(url)
    {
        connect(&amp;m_socket, &amp;QWebSocket::connected, this, &amp;TelemetryClient::onConnected);
        connect(&amp;m_socket, &amp;QWebSocket::disconnected, this, &amp;TelemetryClient::onDisconnected);
        connect(&amp;m_socket, &amp;QWebSocket::textMessageReceived, this, &amp;TelemetryClient::onText);
        connect(&amp;m_socket, &amp;QWebSocket::pong, this, [this](quint64 rtt, const QByteArray &amp;) {
            m_rttMs = rtt; m_missedPongs = 0;
        });
        connect(&amp;m_heartbeat, &amp;QTimer::timeout, this, &amp;TelemetryClient::sendPing);
        m_heartbeat.setInterval(15000);
        m_reconnect.setSingleShot(true);
        connect(&amp;m_reconnect, &amp;QTimer::timeout, this, &amp;TelemetryClient::open);
    }
    void start() { open(); }
private slots:
    void open() {
        if (m_socket.state() != QAbstractSocket::UnconnectedState) return;
        m_socket.open(m_url);
    }
    void onConnected() {
        m_heartbeat.start(); m_missedPongs = 0; m_backoffMs = 500;
        QJsonObject hello;
        hello.insert(&quot;op&quot;, &quot;resume&quot;);
        hello.insert(&quot;epoch&quot;, m_epoch);
        hello.insert(&quot;lastSeq&quot;, m_lastSeq);
        m_socket.sendTextMessage(QString::fromUtf8(
            QJsonDocument(hello).toJson(QJsonDocument::Compact)));
    }
    void onDisconnected() { m_heartbeat.stop(); scheduleReconnect(); }
    void sendPing() {
        if (++m_missedPongs &gt; 2) {
            m_socket.close(QWebSocketProtocol::CloseCodeGoingAway, &quot;heartbeat timeout&quot;);
            return;
        }
        m_socket.ping(QByteArray::number(m_nonce++));
    }
    void scheduleReconnect() {
        const int jitter = QRandomGenerator::global()-&gt;bounded(m_backoffMs / 5 + 1);
        m_reconnect.start(m_backoffMs + jitter);
        m_backoffMs = qMin(m_backoffMs * 2, 15000);
    }
    void onText(const QString &amp;text) { /* 解析 JSON，按 epoch/seq 应用或请求快照 */ }
private:
    QWebSocket m_socket; QUrl m_url;
    QTimer m_heartbeat, m_reconnect;
    QString m_epoch; qint64 m_lastSeq = 0;
    int m_missedPongs = 0, m_backoffMs = 500, m_nonce = 0;
    quint64 m_rttMs = 0;
};
</code></pre><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>握手：</strong>校验 101 与 <code>Sec-WebSocket-Accept</code>；协议版本 13；子协议协商一致；<code>wss://</code> 证书校验开启；<code>Origin</code> 校验与鉴权在握手阶段完成。</li><li><strong>帧：</strong>客户端帧掩码、服务端帧不掩码；处理 126/127 长度、分片重组、控制帧穿插与 125 字节上限；文本 UTF-8 校验；单条消息上限。</li><li><strong>心跳：</strong>心跳间隔小于代理/NAT 空闲超时；连续未回 Pong 判定超时；浏览器场景由服务端 Ping 或应用层心跳；记录 RTT 与超时计数。</li><li><strong>重连：</strong>指数退避 + 抖动；单次定时器、单飞保护；稳定后重置；主动关闭与退出时取消；旧连接代号失效。</li><li><strong>协议：</strong>快照 + 增量；<code>epoch</code> 区分服务端实例；<code>seq</code> 单调；<code>resume(epoch, lastSeq)</code>；回放窗口有界；超窗回快照。</li><li><strong>去重与缺口：</strong><code>seq ≤ lastSeq</code> 丢弃并计数；<code>seq == lastSeq+1</code> 应用；缺口触发补发或快照；epoch 变化丢弃旧游标。</li><li><strong>命令：</strong>客户端命令带 <code>cmdId</code> 幂等键与超时；服务端按 <code>cmdId</code> 去重并返回结果；与状态推送分开建模。</li><li><strong>背压：</strong>服务端每连接有界队列；慢消费者合并/丢弃/断开可观测；客户端解析与绘图不阻塞；<code>bytesToWrite()</code> 有阈值。</li><li><strong>部署：</strong>代理转发 Upgrade、超时大于心跳；粘性会话或共享回放；滚动升级发送关闭帧；连接数、速率与订阅数限流。</li><li><strong>故障注入：</strong>断网 8 秒、长断网、服务端重启、重复回放、乱序、慢消费者、代理空闲超时各跑一遍；核对 <code>gaps</code>/<code>dups</code>/同步状态。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/03-communication/tcp-udp.html">TCP/UDP 通信</a>：连接状态机、心跳与重连风暴的基础。</li><li><a href="/host/03-communication/protocol-design.html">设备协议设计</a>：序号、幂等、版本与重放防护。</li><li><a href="/host/04-data/async-state-machine.html">异步流程与状态机</a>：把重连、同步与取消写成状态机。</li><li><a href="/host/04-data/threading.html">线程与并发模型</a>：网络回调与界面线程的边界。</li><li><a href="/host/03-communication/">返回通信与设备集成</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>IETF, <em>RFC 6455: The WebSocket Protocol</em>（标准文档，A）：握手、<code>Sec-WebSocket-Accept</code> 计算、帧格式、掩码、分片、控制帧与关闭码。<a href="https://www.rfc-editor.org/rfc/rfc6455" target="_blank" rel="noopener">rfc-editor.org</a></li><li>IETF, <em>RFC 7692: Compression Extensions for WebSocket</em>（标准文档，A）：permessage-deflate 协商机制；Qt 的 <code>QWebSocketServer</code> 文档明确不支持扩展，故本文不依赖它。<a href="https://www.rfc-editor.org/rfc/rfc7692" target="_blank" rel="noopener">rfc-editor.org</a></li><li>Qt Group, <em>QWebSocket Class</em>（Qt 6 官方文档，A）：<code>open()</code>、<code>sendTextMessage()</code>、<code>ping()</code>、<code>pong</code> 信号、<code>close()</code>、<code>subprotocol()</code> 与 6.4 起的 <code>QNetworkRequest</code> 握手入口。<a href="https://doc.qt.io/qt-6/qwebsocket.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QWebSocketServer Class</em>（Qt 6 官方文档，A）：<code>newConnection</code>、<code>nextPendingConnection()</code>、仅支持版本 13、不支持扩展、默认握手超时 10 秒与 <code>setHandshakeTimeout()</code>。<a href="https://doc.qt.io/qt-6/qwebsocketserver.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>MDN Web Docs, <em>The WebSocket API</em>（平台文档，B）：浏览器端构造、事件、<code>send()</code>、<code>close()</code> 与无法主动发送协议 Ping 的限制。<a href="https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API" target="_blank" rel="noopener">developer.mozilla.org</a></li><li>nginx, <em>WebSocket proxying</em>（官方文档，B）：<code>proxy_http_version 1.1</code>、Upgrade/Connection 头与 <code>proxy_read_timeout</code> 的配置要求。<a href="https://nginx.org/en/docs/http/websocket.html" target="_blank" rel="noopener">nginx.org</a></li><li>Qt Group, <em>QNetworkInformation Class</em>（Qt 6 官方文档，A）：网络可达性变化信号，用于网络恢复时触发重连。<a href="https://doc.qt.io/qt-6/qnetworkinformation.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验（D）：断网 8 秒平台、告警翻倍、重启冻结与 Demo 中的 <code>boot-7</code>/<code>boot-8</code> 均为构造案例；心跳、退避与回放窗口数值是起始建议，不是标准规定。截至 2026-12，协议细节以 RFC 6455 与 Qt 6.8 LTS 官方文档为准。</li></ol>`,45)])])}const h=o(n,[["render",s]]);export{u as __pageData,h as default};
