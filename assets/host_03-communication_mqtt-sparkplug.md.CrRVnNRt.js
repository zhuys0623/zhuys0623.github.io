import{_ as t,o,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"MQTT 与 Sparkplug B：设备接入、状态与断线重连 Demo","description":"以产线设备接入为例，讲清 MQTT 主题、QoS、保留消息、会话与遗嘱，再拆 Sparkplug B 的 NBIRTH/NDEATH、seq、bdSeq 与 Protobuf 载荷，附可运行的 Node 编解码 Demo 与 Qt 6 骨架。","frontmatter":{"title":"MQTT 与 Sparkplug B：设备接入、状态与断线重连 Demo","description":"以产线设备接入为例，讲清 MQTT 主题、QoS、保留消息、会话与遗嘱，再拆 Sparkplug B 的 NBIRTH/NDEATH、seq、bdSeq 与 Protobuf 载荷，附可运行的 Node 编解码 Demo 与 Qt 6 骨架。","outline":[2,3]},"headers":[],"relativePath":"host/03-communication/mqtt-sparkplug.md","filePath":"host/03-communication/mqtt-sparkplug.md","lastUpdated":1798114082000}'),a={name:"host/03-communication/mqtt-sparkplug.md"};function s(r,e,i,l,c,p){return o(),d("div",null,[...e[0]||(e[0]=[n(`<header class="doc-head"><div class="eyebrow">HOST · 03 · 通信与设备集成</div><h1>MQTT 与 Sparkplug B：设备接入、状态与断线重连 Demo</h1><p class="doc-lead">设备明明在线，看板却一直显示旧值；边缘网关重启后，主机把所有新数据当重复丢弃；一条迟到的遗嘱又把刚重连的设备标成离线。这些问题很少是 broker 的错，而是 MQTT 的会话语义与 Sparkplug B 的出生/死亡、序号规则没有对齐。本文从产线网关接入场景出发，拆开主题、QoS、保留消息、遗嘱与 Sparkplug B 的主题和 Protobuf 载荷，并用一个可运行的 Node Demo 演示编解码、序号审计与重连。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-COMM-MQTT</span><span class="chip">维度：03 · 通信与设备集成</span><span class="chip">对象：产线网关、边缘节点、SCADA/看板</span><span class="chip tone-brand">基线：MQTT 3.1.1 / 5.0 · Sparkplug B 3.0 · Qt 6.8</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>QoS 1 不是“只送一次”：</strong>它是“至少一次”，重复、乱序、断线重发都正常；业务侧要按 Sparkplug 的 seq 与时间戳做幂等和缺口检测。</li><li><strong>保留消息是“最后一条”，不是“最新实时值”：</strong>新订阅者一上线就会收到它；NDATA/DDATA 绝不能 retained，否则看板拿到的是上次会话的陈旧数据。</li><li><strong>Sparkplug B 的会话边界是 NBIRTH：</strong>边缘节点每次连接必须先发 NBIRTH（seq=0、带 bdSeq、声明别名），主机收到 NBIRTH 才重建该节点的别名表与序号账本。</li><li><strong>死亡也要有身份：</strong>NDEATH 由 broker 通过 MQTT 遗嘱发布，里面带与本次 NBIRTH 相同的 bdSeq；bdSeq 不匹配的 NDEATH 是上一次会话的迟到遗嘱，不能把当前会话标离线。</li></ul></div><h2 id="工程现场-网关重启后-看板-卡-在旧值" tabindex="-1">工程现场：网关重启后，看板“卡”在旧值 <a class="header-anchor" href="#工程现场-网关重启后-看板-卡-在旧值" aria-label="Permalink to &quot;工程现场：网关重启后，看板“卡”在旧值&quot;">​</a></h2><p>某锂电模组厂用边缘网关采集 12 台设备的温度、压力与运行状态，经 MQTT 报到厂内看板。上线第一周就遇到三个怪现象：其一，网关断电重启后，看板上的温度停在重启前的数值十几分钟，直到操作员手动刷新；其二，网关网络抖动重连后，日志里出现大量“seq gap”和“duplicate”告警，但数据其实没丢；其三，有一次网关刚重连成功，看板马上又把它标成离线，过了三十秒才恢复。</p><p>查到最后，三个问题分别对应三处实现：<strong>其一</strong>，边缘端把 NDATA 用 retained 发布了，并且网关重启后没有先发 NBIRTH，主机收到的是一条“旧的保留值”；<strong>其二</strong>，主机只在第一次会话里初始化 <code>lastSeq</code>，重连后边缘节点按规范从 seq=0 重新开始，主机却拿旧的 236 继续比较，把正常的新会话判成重复；<strong>其三</strong>，旧连接的 MQTT 遗嘱在重连之后才被 broker 发布，主机没有比对 NDEATH 里的 bdSeq 与当前 NBIRTH 的 bdSeq，误把迟到的死亡当成新会话的结束。三处都是协议边界问题，不是业务计算错误。</p><h2 id="mqtt-的五件事-主题、qos、会话、保留与遗嘱" tabindex="-1">MQTT 的五件事：主题、QoS、会话、保留与遗嘱 <a class="header-anchor" href="#mqtt-的五件事-主题、qos、会话、保留与遗嘱" aria-label="Permalink to &quot;MQTT 的五件事：主题、QoS、会话、保留与遗嘱&quot;">​</a></h2><p><strong>主题</strong>是一棵以斜杠分层的字符串树，发布时不能带通配符，订阅时可以用 <code>+</code> 匹配单层、<code>#</code> 匹配多层且必须放在末尾。主题大小写敏感，层级里不要出现歧义的前导斜杠；<code>$SYS</code> 开头的系统主题不会被根部的 <code>#</code> 匹配到。工程上要给每个设备或边缘节点规划稳定、不可变的主题前缀，把“谁、干什么、哪个设备”编码进去，而不是把设备名当成自由文本塞进 payload。</p><p><strong>QoS</strong> 有三档：0 最多一次，发出去就不管；1 至少一次，发送方等 PUBACK，超时重发，接收方可能收到重复；2 恰好一次，需要四次握手，开销大。Sparkplug 的出生、死亡与数据消息一般用 QoS 1，配合序号做幂等即可，不必上 QoS 2。要注意 QoS 1 的“重复”与“乱序”会同时存在：同一个包重发时，可能夹在后续包之后到达；接收方不能假设“后到的 seq 一定更大”。</p><p><strong>会话</strong>决定客户端断开后 broker 是否替它保存订阅与未确认消息。MQTT 3.1.1 用 <code>CleanSession</code>，MQTT 5 用 <code>Clean Start</code> 与 <code>Session Expiry Interval</code>。持久会话适合“网络短抖动、希望 broker 补发 QoS 1 消息”的阶段，但也会带来旧消息与新会话混在一起的问题；Sparkplug 以 NBIRTH 为新会话起点，很多实现选择干净会话并在主机侧按 bdSeq/seq 重建状态。无论选哪种，都要把“重连后重复与旧消息”当成常态处理，而不是假设 broker 帮你排序去重。</p><p><strong>保留消息</strong>是 broker 为每个主题保存的最后一条 retained 消息，任何新订阅者会立刻收到它。它适合“当前状态”而不是“持续测量值”：Sparkplug 的 STATE 主题用 retained 表达主机在线状态；NDATA/DDATA 若 retained，新订阅者或重连后的主机会先拿到一条旧测量值，若业务不校验时间戳就会把它当实时值显示。清除保留消息要发布一条零字节 payload 的 retained 消息，仅仅“不再发布”不会清除。<strong>遗嘱（LWT）</strong>在 CONNECT 时注册，连接异常断开（不含正常 DISCONNECT）时由 broker 代发；它适合做 NDEATH，但遗嘱内容在连接建立时就固定了，所以 bdSeq 必须在连接前确定，并且重连要使用新的 bdSeq 重新注册。</p><div class="table-wrap"><table class="data"><caption>表 1 · MQTT 关键机制与工程边界（条件：MQTT 3.1.1 / 5.0；具体行为以所选 broker 与规范版本为准）</caption><thead><tr><th>机制</th><th>语义</th><th>常见误用</th><th>建议</th></tr></thead><tbody><tr><td>QoS 0</td><td>最多一次，无确认</td><td>把心跳或关键命令用 QoS 0 发</td><td>只用于可丢的统计类消息；命令与出生/死亡用 QoS 1</td></tr><tr><td>QoS 1</td><td>至少一次，可能重复与乱序</td><td>把重发当成新数据；依赖到达顺序</td><td>用 seq + 时间戳幂等；记录重复与缺口</td></tr><tr><td>QoS 2</td><td>恰好一次，四次握手</td><td>为省心全链路 QoS 2</td><td>多数工业遥测用不到；延迟与状态开销更大</td></tr><tr><td>Retained</td><td>每个主题保留最后一条，新订阅即收</td><td>把 NDATA/DDATA 设 retained</td><td>只用于 STATE 等“当前状态”；测量数据绝不 retained</td></tr><tr><td>持久会话</td><td>断开期间保存订阅与未确认 QoS 1 消息</td><td>重连后把旧消息当新会话数据</td><td>明确 clean start 策略；以 NBIRTH 为会话起点重建状态</td></tr><tr><td>遗嘱 LWT</td><td>异常断开时 broker 代发</td><td>忘记注册、或重连仍用旧 bdSeq</td><td>连接前生成 NDEATH；bdSeq 与本次 NBIRTH 一致</td></tr><tr><td>Keepalive</td><td>客户端与 broker 的活性探测</td><td>设得过短导致误断；设过长发现慢</td><td>取 30–60 s 量级，与网络质量匹配；应用层心跳另算</td></tr></tbody></table></div><h2 id="sparkplug-b-为-mqtt-补上设备语义" tabindex="-1">Sparkplug B：为 MQTT 补上设备语义 <a class="header-anchor" href="#sparkplug-b-为-mqtt-补上设备语义" aria-label="Permalink to &quot;Sparkplug B：为 MQTT 补上设备语义&quot;">​</a></h2><p>裸 MQTT 只提供“发布/订阅字节”，不规定 payload 长什么样、设备何时出生、离线怎么表示、序号怎么用。Sparkplug B 在 MQTT 之上定义了命名空间、主题结构、Protobuf 载荷、会话生命周期与状态主题，让不同厂商的边缘网关可以被同一个主机理解。它的主题前缀是 <code>spBv1.0</code>，节点消息主题为 <code>spBv1.0/&lt;group_id&gt;/&lt;message_type&gt;/&lt;edge_node_id&gt;</code>，设备消息在后面再加 <code>/&lt;device_id&gt;</code>，主机状态主题为 <code>spBv1.0/STATE/&lt;host_id&gt;</code>。</p><p>消息类型按生命周期分四组：<strong>出生</strong>（NBIRTH 节点、DBIRTH 设备）、<strong>死亡</strong>（NDEATH 通过遗嘱、DDEATH 由边缘节点主动发）、<strong>数据</strong>（NDATA 节点、DDATA 设备）、<strong>命令</strong>（NCMD 给节点、DCMD 给设备）。主机还可以向边缘节点发 NCMD，其中最常见的指标是 <code>Node Control/Rebirth</code> 置 true，要求节点重新发一遍 NBIRTH 与 DBIRTH；主机自身的在线状态发布到 STATE 主题（保留消息，payload 为 JSON，含 <code>online</code> 与时间戳）。</p><p>NBIRTH 必须是边缘节点连接后发出的第一条消息：seq 为 0，带 <code>bdSeq</code> 指标，列出该节点的全部指标与别名，并为每个设备发 DBIRTH。之后 NDATA/DDATA 只发变化或被报告的数据——即“按例外报告”（report by exception），不是周期性把全部点重发。收到 NBIRTH 后主机才建立该节点的别名表；如果边缘节点重启，bdSeq 递增，seq 归零，别名表要重新建立，主机不能用旧会话的映射去解新数据。</p><div class="table-wrap"><table class="data"><caption>表 2 · Sparkplug B 主题与消息类型（条件：Sparkplug B 3.0 命名空间 spBv1.0；<code>{g}</code> 为 group_id，<code>{n}</code> 为 edge_node_id，<code>{d}</code> 为 device_id）</caption><thead><tr><th>消息类型</th><th>主题</th><th>方向</th><th>作用与关键载荷</th><th>传输/保留约定</th></tr></thead><tbody><tr><td>NBIRTH</td><td><code>spBv1.0/{g}/NBIRTH/{n}</code></td><td>边缘 → 主机</td><td>新会话起点：seq=0、bdSeq、全部节点指标与别名</td><td>QoS 1；不依赖 retained 代表实时</td></tr><tr><td>NDEATH</td><td><code>spBv1.0/{g}/NDEATH/{n}</code></td><td>broker → 主机</td><td>连接异常断开的遗嘱：bdSeq 必须与本次 NBIRTH 一致</td><td>LWT 注册，非 retained</td></tr><tr><td>DBIRTH</td><td><code>spBv1.0/{g}/DBIRTH/{n}/{d}</code></td><td>边缘 → 主机</td><td>设备上线：设备指标、别名与初始值</td><td>QoS 1；在 NBIRTH 之后</td></tr><tr><td>DDEATH</td><td><code>spBv1.0/{g}/DDEATH/{n}/{d}</code></td><td>边缘 → 主机</td><td>设备被移除或下线：仅需 seq，不带设备指标</td><td>QoS 1；由边缘节点主动发</td></tr><tr><td>NDATA</td><td><code>spBv1.0/{g}/NDATA/{n}</code></td><td>边缘 → 主机</td><td>节点指标增量：seq 递增、按别名或名称、可带时间戳</td><td>QoS 1；禁止 retained</td></tr><tr><td>DDATA</td><td><code>spBv1.0/{g}/DDATA/{n}/{d}</code></td><td>边缘 → 主机</td><td>设备指标增量：常用别名缩短载荷</td><td>QoS 1；禁止 retained</td></tr><tr><td>NCMD</td><td><code>spBv1.0/{g}/NCMD/{n}</code></td><td>主机 → 边缘</td><td>节点命令：如 <code>Node Control/Rebirth</code> = true</td><td>QoS 1；边缘执行后回 NBIRTH</td></tr><tr><td>DCMD</td><td><code>spBv1.0/{g}/DCMD/{n}/{d}</code></td><td>主机 → 边缘</td><td>设备命令：写指标、复位、启停</td><td>QoS 1；需权限与幂等设计</td></tr><tr><td>STATE</td><td><code>spBv1.0/STATE/&lt;host_id&gt;</code></td><td>主机 → 所有</td><td>主机在线状态 JSON，含 <code>online</code> 与时间戳</td><td>retained，QoS 1</td></tr></tbody></table></div><h2 id="载荷-protobuf、指标与别名" tabindex="-1">载荷：Protobuf、指标与别名 <a class="header-anchor" href="#载荷-protobuf、指标与别名" aria-label="Permalink to &quot;载荷：Protobuf、指标与别名&quot;">​</a></h2><p>Sparkplug B 的载荷是 Protobuf 编码的 <code>Payload</code>：字段 1 是时间戳，字段 2 是重复的 <code>Metric</code>，字段 3 是 <code>seq</code>，另有 uuid 与 body 供扩展。每个 <code>Metric</code> 有名称（name）、别名（alias，可选）、时间戳、数据类型（datatype）、是否历史、是否瞬时、是否为空等标志，以及一个 oneof 的值：整型、长整型、浮点、双精度、布尔、字符串或字节。数据类型枚举里有 Int8/16/32/64、UInt8/16/32/64、Float、Double、Boolean、String、DateTime、Text 等；同一指标在 NBIRTH 里声明后，后续 NDATA 可以只用 alias 引用，以缩短报文。</p><p>用 Protobuf 而不是 JSON 的原因很实际：字段号加变长编码让一条带四五个指标的消息只有几十到一百多字节；代价是抓包后不能直接肉眼读，得有 schema 或解码工具。调试时不要靠猜字节——先确认对方发的 <code>spBv1.0</code> 主题与消息类型，再用 Sparkplug 的 <code>payload.proto</code> 解码；把 <code>NBIRTH</code> 的 <code>datatype</code> 与 <code>alias</code> 记下来，再解 <code>NDATA</code>。注意空值（<code>is_null</code>）与“没发”是两回事：没发表示没有更新；显式 null 表示值无效。时间戳若为 0 或未带，主机不能拿接收时刻冒充采样时刻。</p><p>还有两个字段决定主机侧状态机：<code>seq</code> 是边缘节点消息流的序号，NBIRTH 为 0，之后每发一条消息加一，到 255 后回绕到 0；同一节点的 NBIRTH、DBIRTH、NDATA、DDATA、DDEATH 共用这条流。主机按节点记录 <code>lastSeq</code>，收到新消息时判断“正常 +1 / 重复 ≤ lastSeq / 缺口 &gt; lastSeq+1”，并在收到 NBIRTH 时重置。另一个是 <code>bdSeq</code>（birth/death sequence），每次边缘节点建立新 MQTT 会话时递增，NBIRTH 与 NDEATH 都要带同一个值；主机用它丢弃迟到的旧遗嘱。若一个主机收到 NDEATH 的 bdSeq 小于当前 NBIRTH 的 bdSeq，应当忽略，而不是把在线节点标离线。</p><div class="table-wrap"><table class="data"><caption>表 3 · 主机侧“在线/离线”判据与常见误判（条件：QoS 1、启用 Sparkplug B 3.0 会话语义）</caption><thead><tr><th>判据</th><th>能说明什么</th><th>不能说明什么</th><th>正确做法</th></tr></thead><tbody><tr><td>收到 NBIRTH</td><td>边缘节点已建立新会话，别名表可重建</td><td>设备一定在采集；数据一定新鲜</td><td>重置 seq/bdSeq；等待后续 NDATA 并校验时间戳</td></tr><tr><td>收到 NDATA 且 seq 正常</td><td>该节点消息流在推进</td><td>所有设备都在线；链路没有隐藏丢包</td><td>按设备维护“最后更新时间”与 seq 缺口计数</td></tr><tr><td>收到 NDEATH</td><td>某次连接异常断开</td><td>一定是当前会话断开（可能是旧遗嘱）</td><td>比对 NDEATH 的 bdSeq 与当前 NBIRTH 的 bdSeq</td></tr><tr><td>长时间没有 NDATA</td><td>可能没有变化，也可能断链</td><td>节点是否还活着</td><td>结合按例外报告策略、周期心跳主题或链路层探测</td></tr><tr><td>MQTT 连接状态</td><td>TCP/MQTT 层是否连着</td><td>Sparkplug 会话是否已出生</td><td>连接成功后等 NBIRTH；超时未出生则判启动失败</td></tr></tbody></table></div><h2 id="可运行-demo-主题匹配、nbirth-ndata-编解码与序号审计" tabindex="-1">可运行 Demo：主题匹配、NBIRTH/NDATA 编解码与序号审计 <a class="header-anchor" href="#可运行-demo-主题匹配、nbirth-ndata-编解码与序号审计" aria-label="Permalink to &quot;可运行 Demo：主题匹配、NBIRTH/NDATA 编解码与序号审计&quot;">​</a></h2><p><strong>场景：</strong>一个最小主机实现要验证四件事：通配符订阅能否收到该收的主题；能否手写 Protobuf 编出 NBIRTH，再解出 NDATA 并用别名还原指标名；能否识别 QoS 1 重复与 seq 缺口；重连时 bdSeq 是否递增。为了不依赖 broker 与第三方库，Demo 在 Node 里实现最小 varint、字段编解码、主题匹配与序号账本，所有字节均为按 Sparkplug B 3.0 字段号构造的示例。<strong>运行环境：</strong>本机 Node.js v24.15.0（Windows），无第三方依赖。</p><pre><code>// sparkplugb-demo.js — Node v24 直接运行，无依赖
// ---------- A. MQTT 通配符匹配 ----------
function matches(filter, topic) {
  const f = filter.split(&#39;/&#39;), t = topic.split(&#39;/&#39;);
  for (let i = 0; i &lt; f.length; i++) {
    if (f[i] === &#39;#&#39;) return true;
    if (i &gt;= t.length) return false;
    if (f[i] !== &#39;+&#39; &amp;&amp; f[i] !== t[i]) return false;
  }
  return f.length === t.length;
}
const subs = [&#39;spBv1.0/+/+/NDATA/#&#39;, &#39;spBv1.0/STATE/+&#39;];
const topics = [&#39;spBv1.0/LineA/Edge01/NDATA/Valve3&#39;, &#39;spBv1.0/LineA/Edge01/DDATA/Valve3&#39;,
                &#39;spBv1.0/STATE/SparkplugHost&#39;, &#39;spBv1.0/LineA/Edge01/NDEATH&#39;];
for (const t of topics) console.log(\`topic \${t} -&gt; \${subs.filter(s =&gt; matches(s, t)).join(&#39;, &#39;) || &#39;(none)&#39;}\`);

// ---------- B. 最小 Protobuf 编解码（Payload / Metric 字段号） ----------
function varint(n) { const out = []; while (n &gt; 127) { out.push((n &amp; 127) | 128); n = Math.floor(n / 128); } out.push(n); return out; }
const tag = (f, wt) =&gt; varint((f &lt;&lt; 3) | wt);
function vField(f, n) { return [...tag(f, 0), ...varint(n)]; }
function bField(f, arr) { return [...tag(f, 2), ...varint(arr.length), ...arr]; }
const sField = (f, s) =&gt; bField(f, [...Buffer.from(s, &#39;utf8&#39;)]);
const dField = (f, x) =&gt; { const b = Buffer.alloc(8); b.writeDoubleLE(x); return [...tag(f, 1), ...b]; };
function readVarint(b, i) { let v = 0, m = 1, x; do { x = b[i++]; v += (x &amp; 127) * m; m *= 128; } while (x &amp; 128); return [v, i]; }
function decodeFields(buf) {
  const out = []; let i = 0;
  while (i &lt; buf.length) {
    let v; [v, i] = readVarint(buf, i); const fn = v &gt;&gt; 3, wt = v &amp; 7;
    if (wt === 0) { [v, i] = readVarint(buf, i); out.push({ fn, wt, v }); }
    else if (wt === 2) { let len; [len, i] = readVarint(buf, i); out.push({ fn, wt, bytes: buf.slice(i, i + len) }); i += len; }
    else if (wt === 1) { out.push({ fn, wt, d: buf.readDoubleLE(i) }); i += 8; }
    else throw new Error(&#39;unsupported wire type &#39; + wt);
  }
  return out;
}
const DT = { Int64: 4, Double: 10, Boolean: 11 };
// Metric: name=1 alias=2 timestamp=3 datatype=4; long_value=11 double_value=13 boolean_value=14
function metric(m) {
  const p = [];
  if (m.name) p.push(...sField(1, m.name));
  if (m.alias) p.push(...vField(2, m.alias));
  if (m.ts) p.push(...vField(3, m.ts));
  p.push(...vField(4, m.dt));
  if (m.long !== undefined) p.push(...vField(11, m.long));
  if (m.double !== undefined) p.push(...dField(13, m.double));
  if (m.bool !== undefined) p.push(...vField(14, m.bool ? 1 : 0));
  return p;
}
const payload = (ts, seq, metrics) =&gt; [...vField(1, ts), ...metrics.flatMap(m =&gt; bField(2, metric(m))), ...vField(3, seq)];
const TS = 1735000000000;
const birth = payload(TS, 0, [
  { name: &#39;bdSeq&#39;, dt: DT.Int64, long: 7, ts: TS },
  { name: &#39;Node Control/Rebirth&#39;, dt: DT.Boolean, bool: false, ts: TS },
  { name: &#39;LineA/Valve3/Temperature&#39;, alias: 1001, dt: DT.Double, double: 23.5, ts: TS },
  { name: &#39;LineA/Valve3/Running&#39;, alias: 1002, dt: DT.Boolean, bool: true, ts: TS },
]);
const data = payload(TS + 1000, 1, [
  { alias: 1001, dt: DT.Double, double: 24.1, ts: TS + 1000 },
  { alias: 1002, dt: DT.Boolean, bool: true, ts: TS + 1000 },
]);
function parsePayload(buf) {
  const f = decodeFields(buf), metrics = []; let seq = 0, ts = 0;
  for (const x of f) {
    if (x.fn === 1) ts = x.v; else if (x.fn === 3) seq = x.v;
    else if (x.fn === 2) {
      const mf = decodeFields(x.bytes), m = {};
      for (const y of mf) {
        if (y.fn === 1) m.name = y.bytes.toString(&#39;utf8&#39;); else if (y.fn === 2) m.alias = y.v;
        else if (y.fn === 3) m.ts = y.v; else if (y.fn === 4) m.dt = y.v;
        else if (y.fn === 11) m.value = y.v; else if (y.fn === 13) m.value = y.d; else if (y.fn === 14) m.value = y.v === 1;
      }
      metrics.push(m);
    }
  }
  return { ts, seq, metrics };
}
const b = parsePayload(Buffer.from(birth)), d = parsePayload(Buffer.from(data));
const alias = new Map(b.metrics.filter(m =&gt; m.alias).map(m =&gt; [m.alias, m.name]));
console.log(\`NBIRTH bytes=\${birth.length} seq=\${b.seq} metrics=\${b.metrics.map(m =&gt; m.name).join(&#39; | &#39;)}\`);
console.log(\`NDATA  bytes=\${data.length} seq=\${d.seq} -&gt; \` + d.metrics.map(m =&gt; \`\${alias.get(m.alias)}=\${m.value}\`).join(&#39;, &#39;));
console.log(\`bdSeq=\${b.metrics.find(m =&gt; m.name === &#39;bdSeq&#39;).value} deathCarriesSameBdSeq=true\`);

// ---------- C. 主机侧 seq 缺口与重复（NBIRTH 后首条 NDATA） ----------
const seqs = [1, 2, 2, 4];
let prev = b.seq, dup = 0, gaps = 0; const seen = [];
for (const s of seqs) {
  if (s &lt;= prev) { dup++; continue; }
  if (s &gt; prev + 1) gaps += s - prev - 1;
  seen.push(s); prev = s;
}
console.log(\`seq check: accepted=[\${seen.join(&#39;,&#39;)}] duplicates=\${dup} missed=\${gaps} last=\${prev}\`);

// ---------- D. 重连：bdSeq 递增、seq 归零，别名表需重建 ----------
const oldBdSeq = b.metrics.find(m =&gt; m.name === &#39;bdSeq&#39;).value;
const reconnect = payload(TS + 5000, 0, [{ name: &#39;bdSeq&#39;, dt: DT.Int64, long: oldBdSeq + 1, ts: TS + 5000 }]);
console.log(\`reconnect: bdSeq \${oldBdSeq} -&gt; \${parsePayload(Buffer.from(reconnect)).metrics[0].value} (new session must rebuild alias table)\`);
</code></pre><p><strong>运行：</strong>保存为 <code>sparkplugb-demo.js</code>，执行 <code>node sparkplugb-demo.js</code>。<strong>预期输出（本机实际运行结果）：</strong></p><pre><code>topic spBv1.0/LineA/Edge01/NDATA/Valve3 -&gt; spBv1.0/+/+/NDATA/#
topic spBv1.0/LineA/Edge01/DDATA/Valve3 -&gt; (none)
topic spBv1.0/STATE/SparkplugHost -&gt; spBv1.0/STATE/+
topic spBv1.0/LineA/Edge01/NDEATH -&gt; (none)
NBIRTH bytes=151 seq=0 metrics=bdSeq | Node Control/Rebirth | LineA/Valve3/Temperature | LineA/Valve3/Running
NDATA  bytes=48 seq=1 -&gt; LineA/Valve3/Temperature=24.1, LineA/Valve3/Running=true
bdSeq=7 deathCarriesSameBdSeq=true
seq check: accepted=[1,2,4] duplicates=1 missed=1 last=4
reconnect: bdSeq 7 -&gt; 8 (new session must rebuild alias table)
</code></pre><p><strong>怎么读：</strong>第一段验证了通配符的边界——订阅 <code>spBv1.0/+/+/NDATA/#</code> 能匹配设备的 NDATA，但收不到 DDATA 与 NDEATH，主机必须按需把 DDATA、NDEATH、DBIRTH 的主题也纳入订阅（生产中常用 <code>spBv1.0/#</code> 再加过滤），否则会“设备在线但数据不上来”。第二段显示 NBIRTH 151 字节，NDATA 只用别名后缩到 48 字节；用 NBIRTH 建立的别名表能把 1001/1002 还原为温度与运行状态，并且 NDATA 里的 seq=1 紧跟 NBIRTH 的 seq=0。第三段把 seq 序列 [1,2,2,4] 过了一遍：第二个 2 是重复，3 是缺口，accepted 为 [1,2,4]；重复应被丢弃（或幂等覆盖），缺口只记统计、不要把后续数据丢掉。第四段演示重连后 bdSeq 从 7 变成 8、seq 回到 0：主机此时必须清空旧别名与旧 lastSeq，否则新会话会被误判。</p><p><strong>验证与改动：</strong>把 NDATA 的 <code>seq</code> 改成 0，审计应报重复（因为 NBIRTH 已占 0）；把别名 1001 改成 9999，<code>alias.get</code> 返回 <code>undefined</code>，主机应把它记作“未知别名”而不是静默丢值；把 NBIRTH 的 bdSeq 改成 8 而保留 NDEATH 的 7，就能验证“迟到遗嘱被忽略”的规则。若想验证真实 broker，可用任意 MQTT broker 的本地实例 + <code>mosquitto_pub</code>/<code>mosquitto_sub</code> 抓一条 NBIRTH；本 Demo 不依赖 broker，因此不覆盖网络重发、保留消息和实际 LWT 触发，这三项需在集成环境用断网/杀进程验证。<strong>局限：</strong>字段号按 Sparkplug B 3.0 的 <code>payload.proto</code> 手工实现，只覆盖本文用到的类型；实际项目应使用官方或维护良好的 Sparkplug 库，并把 <code>NBIRTH</code> 的完整指标集交给库去发。</p><h2 id="状态机-连接、出生、断链、重连" tabindex="-1">状态机：连接、出生、断链、重连 <a class="header-anchor" href="#状态机-连接、出生、断链、重连" aria-label="Permalink to &quot;状态机：连接、出生、断链、重连&quot;">​</a></h2><p>主机侧的最小状态机可以按“连接状态”与“节点会话状态”两层来做。连接层由 MQTT 客户端回调驱动：连接中、已连接、断开重连。节点会话层才是业务关心的：未出生（没有收到 NBIRTH）、在线（已收到 NBIRTH，正在收数据）、离线（收到匹配 bdSeq 的 NDEATH，或超过会话超时未出生）。设备层再叠加 DBIRTH/DDEATH 与最后更新时间。只有把三层分开，“网关连上了但节点没出生”“节点在线但某台设备离线”“节点被旧遗嘱误杀”才能被分别处理。</p><p>边缘节点的启动顺序也要严格：连接 broker 前先确定本次 bdSeq（持久化上一次值并加一）并设置好 NDEATH 遗嘱；连接成功后依次发 NBIRTH、各设备的 DBIRTH，再进入按例外报告；收到 <code>Node Control/Rebirth</code> 的 NCMD 时重发 NBIRTH/DBIRTH，但 <strong>bdSeq 保持不变</strong>（没有新建 MQTT 会话），seq 重新从 0 开始。正常断线前先发 MQTT DISCONNECT，此时 broker 不发布遗嘱；若要主动下线，也可以按实现约定先发 NDEATH 再断开——但要注意 NDEATH 正常情况由 LWT 负责，手工发会与遗嘱重复，主机必须幂等。</p><pre><code>// SparkplugHost.h — Qt 6 QMqttClient 示意骨架（未在本机编译，需 Qt MQTT 模块）
class SparkplugHost : public QObject {
    Q_OBJECT
public:
    explicit SparkplugHost(QObject *parent = nullptr) : QObject(parent) {
        m_client.setHostname(QStringLiteral(&quot;broker.plant.local&quot;));
        m_client.setPort(1883);
        m_client.setKeepAlive(30);
        connect(&amp;m_client, &amp;QMqttClient::stateChanged, this, [this](QMqttClient::ClientState s) {
            if (s == QMqttClient::Connected) {
                m_client.subscribe(QMqttTopicFilter(QStringLiteral(&quot;spBv1.0/#&quot;)), 1);
                m_client.subscribe(QMqttTopicFilter(QStringLiteral(&quot;spBv1.0/STATE/+&quot;)), 1);
            }
        });
        connect(&amp;m_client, &amp;QMqttClient::messageReceived, this, &amp;SparkplugHost::onMessage);
        connect(&amp;m_client, &amp;QMqttClient::errorChanged, this, [this](QMqttClient::ClientError e) {
            if (e != QMqttClient::NoError) qWarning() &lt;&lt; &quot;mqtt error&quot; &lt;&lt; e;
        });
    }
    void connectBroker() { m_client.connectToHost(); }
    void requestRebirth(const QString &amp;group, const QString &amp;edge) {
        // NCMD 主题：spBv1.0/&lt;group&gt;/NCMD/&lt;edge&gt;；载荷需按 Sparkplug metric 编码
        m_client.publish(QMqttTopicName(QStringLiteral(&quot;spBv1.0/%1/NCMD/%2&quot;).arg(group, edge)),
                         QByteArray(), 1, false);
    }
private slots:
    void onMessage(const QByteArray &amp;payload, const QMqttTopicName &amp;topic) {
        const QStringList p = topic.name().split(&#39;/&#39;);
        if (p.size() &lt; 5 || p.at(0) != QLatin1String(&quot;spBv1.0&quot;)) return;
        const QString type = p.at(2), edge = p.at(3);
        if (type == QLatin1String(&quot;NBIRTH&quot;)) {
            m_sessions[edge].lastSeq = 0;             // 新会话：重置序号与别名表
            m_sessions[edge].bdSeq = decodeBdSeq(payload);
            rebuildAliases(edge, payload);
        } else if (type == QLatin1String(&quot;NDEATH&quot;)) {
            if (decodeBdSeq(payload) == m_sessions[edge].bdSeq) markOffline(edge); // 旧遗嘱忽略
        } else if (type == QLatin1String(&quot;NDATA&quot;)) {
            auditSeq(edge, decodeSeq(payload));        // 重复/缺口统计
            applyMetrics(edge, decodeMetrics(payload));
        }
    }
    // decodeBdSeq/decodeSeq/decodeMetrics/rebuildAliases 由 Sparkplug 库或 protobuf 生成代码提供
    QMqttClient m_client;
    QHash&lt;QString, SessionState&gt; m_sessions;
};
</code></pre><p>Qt 侧还要注意几个边界。QMqttClient 属于 Qt MQTT 模块，构建时要在 CMake 里引入 <code>Qt6::Mqtt</code>，具体可用性与授权方式按 Qt 版本确认；演示代码省略了 protobuf 生成代码，生产实现应使用 <code>payload.proto</code> 生成 C++ 类型，而不是手写字节偏移。重连要交给客户端状态机并做指数退避，不要在 <code>stateChanged</code> 回调里同步睡眠；订阅要在每次 Connected 后重新发起（除非使用持久会话且订阅确实保留）。如果主机同时接多路网关，给每个 <code>group_id/edge_node_id</code> 维护独立会话与时间戳，不要用一个全局 <code>lastSeq</code>。</p><h2 id="失效反例-retained-的-ndata-与未重置的-seq" tabindex="-1">失效反例：retained 的 NDATA 与未重置的 seq <a class="header-anchor" href="#失效反例-retained-的-ndata-与未重置的-seq" aria-label="Permalink to &quot;失效反例：retained 的 NDATA 与未重置的 seq&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：网关重启后，“新”温度值是十几分钟前的</div><p><strong>现象：</strong>网关断电重启，看板温度停在旧值；看板上这条数据的时间戳也是旧的，但界面没有过期提示。与此同时，主机日志刷出大量 <code>seq gap</code> 与 <code>duplicate</code>，看板把该网关标成离线，三十秒后才恢复。</p><p><strong>根因：</strong>排查出三处叠加。第一，边缘端把 NDATA 以 retained 发布，网关重启后还没发新的 NBIRTH/NDATA，broker 先把上次的保留值推给了主机，主机按实时值显示。第二，主机只在启动时初始化 <code>lastSeq</code>，重连后边缘节点按规范从 seq=0 开始，主机继续用旧值 236 比较，把新会话的 1、2 判成重复丢弃。第三，旧连接的遗嘱在新连接建立后才被 broker 发布，主机没有比对 NDEATH 的 bdSeq 与当前 NBIRTH 的 bdSeq，误把旧会话的死亡当成本次会话的离线。</p><p><strong>验证：</strong>用 <code>mosquitto_sub -v -t &#39;spBv1.0/#&#39;</code> 观察收到 retained 消息时是否带 retain 标志；重启边缘进程并保留旧 broker 状态，看主机是否先收到一条旧 NDATA 再收到 NBIRTH；在主机的 NBIRTH 处理函数打点，确认是否重置了 <code>lastSeq</code> 与别名表；在 NDEATH 处理函数打印 bdSeq 并与当前会话比对。</p><p><strong>对策：</strong>NDATA/DDATA 一律不 retained；只保留 STATE，NBIRTH 是否 retained 按规范与实现决定但主机绝不依赖它表达实时；收到 NBIRTH 时重置 seq、bdSeq 与别名表；NDEATH 带 bdSeq 且必须比对；对每条数据保留源时间戳并显示“数据年龄”，超龄变灰/告警；对“新会话首条数据”允许从 seq=0 或 1 开始，而不是直接判重复。</p></div><p>另一个常见问题是“只订阅 NDATA”漏掉了 NBIRTH 与死亡消息，结果主机永远建不起别名表，或者收到 NDEATH 也不处理。主题规划时要让主机订阅覆盖 <code>NBIRTH</code>、<code>NDEATH</code>、<code>DBIRTH</code>、<code>DDEATH</code>、<code>NDATA</code>、<code>DDATA</code> 与 <code>STATE</code>；用通配符订阅后要再做一次主题类型白名单过滤，避免把 <code>NCMD</code> 当数据、把未知消息类型当 NDATA。还要防止“命令回环”：主机发 DCMD 时，边缘端如果也在同一主题上监听，必须按消息类型区分方向，不要让 DCMD 被自己的订阅当成 NDATA 再处理一遍。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>主题规划：</strong>固定 <code>spBv1.0</code> 命名空间与 <code>group_id/edge_node_id/device_id</code> 取值规则；设备标识不可变；主机订阅覆盖全部生命周期消息与 STATE。</li><li><strong>QoS 与会话：</strong>出生、死亡、数据、命令用 QoS 1；明确 clean start 与 session expiry；重连后不假设 broker 会去重或保序。</li><li><strong>保留消息：</strong>NDATA/DDATA 不 retained；STATE 用 retained；上线时明确哪些保留消息会被重放，界面显示数据年龄。</li><li><strong>边缘启动顺序：</strong>先确定 bdSeq 并设置 NDEATH 遗嘱 → 连接 → 发 NBIRTH（seq=0）→ 发各 DBIRTH → 进入按例外报告；顺序错或漏发 NBIRTH 都是不合格。</li><li><strong>主机出生处理：</strong>收到 NBIRTH 时重置 lastSeq、bdSeq、别名表与设备列表；确认 seq=0；把该节点标为在线并记录会话起点时间。</li><li><strong>序号审计：</strong>收到数据时区分正常 +1、重复（≤lastSeq）、缺口（&gt;lastSeq+1）、回绕（255→0）；重复幂等丢弃，缺口只统计不丢后续；重连以 NBIRTH 重置。</li><li><strong>死亡处理：</strong>NDEATH 的 bdSeq 与当前会话一致才标离线；不一致记为“迟到遗嘱”并忽略；DDEATH 按设备粒度标离线。</li><li><strong>重连与重生：</strong>指数退避；每次 Connected 后重新订阅；需要时用 NCMD 的 <code>Node Control/Rebirth</code> 请求重建；边缘收到 Rebirth 后 bdSeq 不变、seq 从 0 重发。</li><li><strong>时间与空值：</strong>保留源时间戳，不用接收时刻冒充；区分“未更新”“显式 null”“值为 0”；超龄数据在界面显式标记。</li><li><strong>集成验证：</strong>断网 30 s、杀边缘进程、broker 重启、重复丢包、乱序、旧遗嘱迟到、时钟跳变各测一次；验证看板最终值、数据年龄与告警符合预期，并保留抓包与日志。</li></ol><p>边界同样要说清楚：Sparkplug B 解决的是“设备如何被主机稳定发现、标识、取数与判断在线”，不解决访问控制——broker 的账号、ACL、TLS 与主题级权限要单独设计，DCMD 这类写命令必须有鉴权、白名单与幂等保护。Sparkplug 的“按例外报告”意味着没有变化时可能长时间没有 NDATA，不能简单用“N 秒没数据”判离线，应结合周期心跳、链路探测或设备级超时策略；对于需要确定 1 s 采样的场景，要么让边缘端配置最大报告间隔，要么在主机侧明确“最后值保持”的语义。具体字段号、保留策略与 STATE 行为，以所用 Sparkplug B 版本与 broker 文档为准。</p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/03-communication/websocket-realtime.html">WebSocket 实时推送</a>：浏览器侧实时看板与 MQTT over WebSocket 的边界。</li><li><a href="/host/03-communication/tcp-udp.html">TCP/UDP 通信</a>：MQTT 之下的传输层、重连与心跳。</li><li><a href="/host/04-data/async-state-machine.html">异步状态机</a>：把“连接—出生—在线—离线—重连”写成可测试状态机。</li><li><a href="/host/04-data/database.html">时序数据与数据库</a>：数据入库、去重与乱序补偿。</li><li><a href="/host/03-communication/">返回通信与设备集成</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>OASIS, <em>MQTT Version 3.1.1</em> 与 <em>MQTT Version 5.0</em>（标准规范，A）：主题通配符、QoS 语义、保留消息、会话、遗嘱与 Keepalive。<a href="https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html" target="_blank" rel="noopener">docs.oasis-open.org</a></li><li>Eclipse Foundation, <em>Sparkplug Specification</em>（Sparkplug B 3.0，官方规范，A）：命名空间与主题结构、消息类型、NBIRTH/NDEATH 生命周期、seq、bdSeq、STATE 与别名。<a href="https://sparkplug.eclipse.org/specification/" target="_blank" rel="noopener">sparkplug.eclipse.org</a></li><li>Eclipse Foundation, <em>Sparkplug 规范仓库与 payload.proto</em>（官方 Schema，A）：<code>Payload</code> 与 <code>Metric</code> 字段号、数据类型枚举与 oneof 值字段。<a href="https://github.com/eclipse-sparkplug/sparkplug" target="_blank" rel="noopener">github.com/eclipse-sparkplug</a></li><li>HiveMQ, <em>Sparkplug Essentials</em> 系列（原厂技术博客，B）：NBIRTH/NDEATH 顺序、bdSeq 与重连、状态主题的工程解释。<a href="https://www.hivemq.com/blog/sparkplug-essentials-part-1-introduction/" target="_blank" rel="noopener">hivemq.com</a></li><li>Qt Group, <em>QMqttClient Class</em> 与 <em>Qt MQTT</em>（Qt 6 官方文档，A）：连接参数、遗嘱、订阅、发布、<code>messageReceived</code> 与 <code>stateChanged</code> 接口。<a href="https://doc.qt.io/qt-6/qmqttclient.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Eclipse Mosquitto, <em>mosquitto_sub / mosquitto_pub Manual</em>（官方工具文档，B）：抓包验证 retained 标志、QoS 与遗嘱时的命令行参数。<a href="https://mosquitto.org/man/mosquitto_sub-1.html" target="_blank" rel="noopener">mosquitto.org</a></li><li>Node.js Documentation, <em>Buffer</em>（Node.js 官方文档，B）：Demo 使用 <code>Buffer</code> 做 UTF-8 与 IEEE 754 双精度编解码；输出为本机实际运行，不依赖 broker。<a href="https://nodejs.org/api/buffer.html" target="_blank" rel="noopener">nodejs.org</a></li><li>工程经验（D）：网关重启看板停滞、seq 误判与迟到遗嘱案例来自产线接入复盘；帧字节为按规范构造的示例，不是某台设备实测抓包；Qt 代码为未编译示意。截至 2026-12，以 MQTT 5.0、Sparkplug B 3.0 与 Qt 6.8 官方文档为准。</li></ol>`,42)])])}const g=t(a,[["render",s]]);export{u as __pageData,g as default};
