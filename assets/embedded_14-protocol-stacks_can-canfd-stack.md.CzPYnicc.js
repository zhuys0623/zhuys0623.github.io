import{_ as s,o,c as i,a6 as e,j as t}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"CAN/CAN FD 协议栈：ISO-TP、SocketCAN 与诊断报文","description":"拆开 CAN/CAN FD 帧与位时序、ISO-TP 分片与流控、SocketCAN 驱动接口和 UDS 诊断：用可运行 Python 模型算出 62 字节响应的真实时延，解释 CF 丢失、bus-off、P2 超时与多帧失败的定位顺序。","frontmatter":{"title":"CAN/CAN FD 协议栈：ISO-TP、SocketCAN 与诊断报文","description":"拆开 CAN/CAN FD 帧与位时序、ISO-TP 分片与流控、SocketCAN 驱动接口和 UDS 诊断：用可运行 Python 模型算出 62 字节响应的真实时延，解释 CF 丢失、bus-off、P2 超时与多帧失败的定位顺序。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/can-canfd-stack.md","filePath":"embedded/14-protocol-stacks/can-canfd-stack.md","lastUpdated":1798165895000}'),r={name:"embedded/14-protocol-stacks/can-canfd-stack.md"};function a(d,n,C,l,c,F){return o(),i("div",null,[...n[0]||(n[0]=[e(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · CAN/CAN FD</div><h1>CAN/CAN FD 协议栈：ISO-TP、SocketCAN 与诊断报文</h1><p class="doc-lead"> 很多团队把 CAN 当成“接上就能收发的总线”，直到诊断仪读一个 62 字节标定块偶发超时、刷写时控制器突然 bus-off， 才发现问题在帧、流控和定时的接缝里。总览页已讲清 CANopen 等工业语义，本篇往下钻：从位时序与错误状态机， 到 ISO-TP 的 FF/CF/FC 与 N_Bs/N_Cr，再到 SocketCAN 的队列和 UDS 的 0x22/0x78；并用可运行的 Python 模型， 算出 62 字节响应在 STmin=10 ms 时真实要 72.7 ms，以及丢一帧 CF 后两端分别何时超时。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-PRO-01</span><span class="chip">14 · 协议栈与接口</span><span class="chip">对象：车载/工控 ECU、诊断仪与 CAN 网关</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 车载 ECU、电池管理系统与工控节点几乎都绕不开 CAN：物理层便宜、抗干扰、自带仲裁，向上还能挂 ISO-TP、 UDS、CANopen 或 J1939。但“CAN 能通”与“诊断流程可靠”是两件事。前者取决于终端、位时序和收发器； 后者取决于分片、流控、超时、队列和错误状态机是否能一起工作。本文不重复 <a href="/embedded/04-engineering/industrial-protocols.html">工业协议总览</a>里的 CANopen 对象字典与 PDO 映射， 而是聚焦原始 CAN 帧之上的传输层与诊断层：同一根总线上，8 字节的物理限制如何变成 ISO-TP 的流控协议， Linux 又如何把它抽象成 SocketCAN，以及一次失败的 0x22 读取应该按什么顺序取证。 </p><div class="callout key"><div class="callout-title">先分清三层，再谈“CAN 不通”</div><p> 最底层是<strong>位与帧</strong>：采样点、位定时、冲突与错误状态机决定一帧能不能被正确收到；中间是 <strong>ISO-TP 传输层</strong>：FF/CF/FC 把 62 字节拆成 10 个经典 CAN 帧，BS、STmin 和 N_Bs/N_Cr 决定它能否收全； 最上面是<strong>UDS 诊断层</strong>：0x22、0x27、0x3E 等服务的会话、安全访问和 P2/P2* 决定上层等多久。 一次“读数据超时”，可能死在三层中的任何一层，报警文字却往往一模一样。 </p></div><h2 id="帧与位时序-can-fd-不是把经典帧拉长" tabindex="-1">帧与位时序：CAN FD 不是把经典帧拉长 <a class="header-anchor" href="#帧与位时序-can-fd-不是把经典帧拉长" aria-label="Permalink to &quot;帧与位时序：CAN FD 不是把经典帧拉长&quot;">​</a></h2><p> 经典 CAN 一帧由 SOF、11 位或 29 位标识符、控制段、0–8 字节数据、15 位 CRC、ACK 与 EOF 组成，任意时刻 只能有一个发送节点赢下仲裁——标识符数值越小优先级越高。CAN FD 保留经典仲裁，但在帧内增加 FDF、BRS 与 ESI 位：仲裁段仍用标称速率，数据段可以切到更高波特率，数据场最长 64 字节，CRC 也按长度换成 17 位或 21 位， 并在 CRC 场插入固定填充位与 Stuff Count。注意 ISO 11898-1:2015 的 CAN FD 与早期 Bosch 非 ISO 版本并不兼容， 同一总线必须全部节点同模式，否则表现为持续的格式错误与错误帧。 </p><p> 位时序不是“给个波特率”就完了。一个位时间被分成同步段、传播段、相位缓冲段 1 和相位缓冲段 2，以时间份额 tq 为单位；采样点落在相位缓冲段 1 结束处，SJW（同步跳转宽度）限制每次重同步能修正多少 tq。经典 CAN 通常把采样点放在 87.5% 左右，CAN FD 数据段则常放在 75%–80%：数据段位时间被压到几百纳秒，收发器环路延迟、 线缆传播延迟和时钟容差都更吃紧，采样点过晚就会把边沿抖动变成 CRC 或格式错误。工程上先按控制器时钟算一组 “预分频 + 段长 + SJW”，再核对收发器与拓扑允许的最大数据速率；不要直接照抄别家板子的 5 Mbit/s 参数。 </p><pre><code>位时间与采样点（按 ISO 11898-1 定义）：
  1 bit = sync_seg + prop_seg + phase_seg1 + phase_seg2 = N 个 tq
  tq    = prescaler / f_can
  采样点 = (sync_seg + prop_seg + phase_seg1) / N
  比特率 = f_can / (prescaler × N)
  SJW   ≤ min(phase_seg1, phase_seg2)，用于吸收振荡器频差与重同步
例（f_can = 80 MHz）：
  仲裁段 500 kbit/s：prescaler=10，N=16，sync=1，seg1=13，phase2=2 → 采样点 87.5%，tq=125 ns
  数据段 2 Mbit/s ：prescaler=4，N=10，sync=1，seg1=7，phase2=2 → 采样点 80.0%，tq=50 ns
经典帧位数（含 3 位 IFS）：
  8 字节帧：111 bit 无填充，最坏 111 + floor(98/5) = 130 bit
  500 kbit/s 下一帧 8 字节最坏 130 / 500 000 = 260 µs
错误状态机（ISO 11898-1 的发送/接收错误计数 TEC/REC）：
  error-active → error-passive：TEC 或 REC &gt; 127
  error-passive → bus-off：TEC &gt; 255
  bus-off 恢复：检测到 128 次连续 11 个隐性位后回到 error-active（控制器可配置自动/手动恢复）
</code></pre><p> 这组数字直接决定了诊断行为。500 kbit/s 下，一次 62 字节读取最少需要 1 个首帧加 8 个连续帧，每帧最坏 0.26 ms， 仅传输就 2.34 ms；如果 STmin 要求帧间间隔 10 ms，时间立刻涨到 70 ms 以上。更麻烦的是错误状态机：总线短路、 终端缺失、某个节点波特率不匹配时，错误计数会快速累积，节点先进入 error-passive（还能发被动错误标志，但不再 破坏总线），最终 bus-off（彻底退出发送）。SocketCAN 里能通过错误帧和 \`ip -details -statistics link show can0\` 看到错误计数与 bus-off 状态；若配置了 \`restart-ms\`，控制器会在 bus-off 后按间隔尝试恢复，但这只是恢复动作， 不解决根因。 </p>`,8),t("figure",{class:"figure"},[t("svg",{viewBox:"0 0 760 250",role:"img","aria-label":"CAN 到 UDS 的三层结构示意：底层为 CAN 帧与位时序，中间层为 ISO-TP 的 FF/FC/CF，顶层为 UDS 服务与 P2 定时器"},[t("text",{x:"20",y:"24","font-size":"13","font-weight":"600",fill:"currentColor"},"CAN 诊断的三层：帧能到、消息能收全、服务才谈得上超时"),t("rect",{x:"24",y:"52",width:"220",height:"150",rx:"8",fill:"none",stroke:"currentColor","stroke-width":"1.5"}),t("text",{x:"134",y:"78","font-size":"11","text-anchor":"middle",fill:"currentColor"},"① 位与帧（ISO 11898-1）"),t("text",{x:"44",y:"104","font-size":"9.5",fill:"currentColor"},"SOF / 11 或 29 位 ID / 控制 / 数据"),t("text",{x:"44",y:"124","font-size":"9.5",fill:"currentColor"},"CRC / ACK / EOF + 位填充"),t("text",{x:"44",y:"144","font-size":"9.5",fill:"currentColor"},"位时序：采样点、SJW、BRS"),t("text",{x:"44",y:"164","font-size":"9.5",fill:"currentColor"},"错误状态：active / passive / bus-off"),t("text",{x:"44",y:"184","font-size":"9.5",fill:"currentColor"},"证据：错误帧、RX/TX error 计数"),t("rect",{x:"272",y:"52",width:"220",height:"150",rx:"8",fill:"none",stroke:"currentColor","stroke-width":"1.5"}),t("text",{x:"382",y:"78","font-size":"11","text-anchor":"middle",fill:"currentColor"},"② ISO-TP（ISO 15765-2）"),t("text",{x:"292",y:"104","font-size":"9.5",fill:"currentColor"},"SF ≤ 7 字节（经典）/ ≤ 62（FD）"),t("text",{x:"292",y:"124","font-size":"9.5",fill:"currentColor"},"FF 首帧：12 位总长度 + 前 6 字节"),t("text",{x:"292",y:"144","font-size":"9.5",fill:"currentColor"},"FC 流控：CTS / WAIT / OVFLW + BS + STmin"),t("text",{x:"292",y:"164","font-size":"9.5",fill:"currentColor"},"CF 连续帧：SN 递增、7 字节数据"),t("text",{x:"292",y:"184","font-size":"9.5",fill:"currentColor"},"定时器：N_Bs、N_Cr（常见 1000 ms）"),t("rect",{x:"520",y:"52",width:"216",height:"150",rx:"8",fill:"none",stroke:"currentColor","stroke-width":"1.5"}),t("text",{x:"628",y:"78","font-size":"11","text-anchor":"middle",fill:"currentColor"},"③ UDS（ISO 14229-1）"),t("text",{x:"540",y:"104","font-size":"9.5",fill:"currentColor"},"0x22 读 DID / 0x2E 写 DID / 0x27 安全访问"),t("text",{x:"540",y:"124","font-size":"9.5",fill:"currentColor"},"0x10 会话切换、0x3E TesterPresent"),t("text",{x:"540",y:"144","font-size":"9.5",fill:"currentColor"},"正响应 = SID + 0x40；负响应 7F SID NRC"),t("text",{x:"540",y:"164","font-size":"9.5",fill:"currentColor"},"P2：请求到首响应；P2*：后续响应"),t("text",{x:"540",y:"184","font-size":"9.5",fill:"currentColor"},"0x78 ResponsePending 用于续命"),t("line",{x1:"244",y1:"127",x2:"272",y2:"127",stroke:"currentColor","stroke-width":"1.4"}),t("line",{x1:"492",y1:"127",x2:"520",y2:"127",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"24",y:"228","font-size":"10",fill:"currentColor"},"定位顺序：先确认错误计数与是否收到帧 → 再看 FF/FC/CF 与 N_Bs/N_Cr → 最后看 UDS 的 NRC 0x78 与 P2/P2*。")]),t("figcaption",null,"图 1：CAN 诊断的三层职责（定性示意）。同一句“诊断超时”可能来自任何一层；把每层的可观测证据分开，才不会用“换收发器”或“加大超时”碰运气。")],-1),e(`<div class="table-wrap"><table class="data"><caption>表 1 · 经典 CAN 与 CAN FD 的帧能力对照（条件：ISO 11898-1:2015；实际速率与拓扑受收发器、线缆及节点时钟容差约束）</caption><thead><tr><th>维度</th><th>经典 CAN</th><th>CAN FD</th><th>对诊断/协议栈的影响</th></tr></thead><tbody><tr><td>有效数据长度</td><td>0–8 字节/帧</td><td>0–64 字节/帧，DLC 编码为 0–8、12、16、20、24、32、48、64</td><td>62 字节 UDS 响应在 FD 下可单帧（SF 转义）；经典 CAN 必须多帧</td></tr><tr><td>速率与切换</td><td>单速率，常用 ≤ 1 Mbit/s</td><td>仲裁段与数据段可不同速率，由 BRS 位切换</td><td>数据段采样点与收发器环路延迟成为新瓶颈；两端必须同时支持并配置一致</td></tr><tr><td>CRC 与填充</td><td>15 位 CRC；SOF 至 CRC 序列动态位填充</td><td>≤16 字节用 CRC17、&gt;16 字节用 CRC21，另有 Stuff Count 与 CRC 场固定填充位</td><td>非 ISO 的早期 CAN FD 实现与 ISO 版本不能互通；误配常表现为持续格式错误</td></tr><tr><td>帧长度估算</td><td>8 字节最坏 130 bit（含 IFS）</td><td>64 字节在 500 kbit/s + 2 Mbit/s 下约 0.35 ms（保守估算）</td><td>大块数据从“多帧 + 流控”变为“单帧”，时延与抖动数量级下降</td></tr><tr><td>错误状态</td><td>TEC/REC 驱动 error-active → error-passive → bus-off</td><td>同一状态机；错误帧还需与 BRS/ESI、固定填充位配合判读</td><td>诊断前先读错误计数与 bus-off 次数，避免把物理层问题当成协议问题</td></tr></tbody></table></div><h2 id="iso-tp-分片、流控与三套定时器" tabindex="-1">ISO-TP：分片、流控与三套定时器 <a class="header-anchor" href="#iso-tp-分片、流控与三套定时器" aria-label="Permalink to &quot;ISO-TP：分片、流控与三套定时器&quot;">​</a></h2><p> ISO-TP（ISO 15765-2）是经典 CAN 上承载长报文的传输层，UDS 在 DoCAN 上的映射就靠它。它的全部机制只有四种帧： 单帧 SF 把 ≤7 字节（经典 CAN）塞进一帧；首帧 FF 用 12 位长度字段声明总字节数并携带前 6 字节；接收方回一帧 流控 FC，告诉发送方“可以继续、一次发多少、相邻两帧至少隔多久”；发送方再按序发连续帧 CF，每帧 7 字节， 带 4 位序列号。总长度超过 4095 字节或使用 CAN FD 时，会启用转义格式与更长的 FF，具体字段以 ISO 15765-2:2016 为准。 </p><p> 真正让工程师踩坑的是 FC 里的两个参数。BS（Block Size）表示“这一轮允许连发多少个 CF，然后必须等下一帧 FC”； BS=0 表示后续不再需要 FC。STmin 是相邻 CF 之间的最小间隔，编码不是线性的：0x00–0x7F 表示 0–127 ms，0xF1–0xF9 表示 100–900 µs，其余值保留。很多 OEM 把 STmin 设为 10 ms 是为了照顾慢速 ECU 的接收中断，但这会让 62 字节的 读取从 2.7 ms 拉长到 72.7 ms；如果上位机把完整响应到达的超时设为 50 ms，就会稳定复现“首帧正常、最后超时”。 另外，接收方在每收到一帧 CF 后重启 N_Cr 定时器，发送方在发出 FF 或一帧 FC 允许的最后一个 CF 后等待 FC 并启动 N_Bs；常见实现把两者都取 1000 ms，具体数值与上限要求以 ISO 15765-2 和 OEM 诊断规范为准。 </p><div class="table-wrap"><table class="data"><caption>表 2 · ISO-TP 四类帧与关键字段（条件：经典 CAN 8 字节帧、普通寻址；FD 转义与扩展寻址以 ISO 15765-2:2016 为准）</caption><thead><tr><th>帧类型</th><th>N_PCI 首字节</th><th>关键字段</th><th>行为与边界</th></tr></thead><tbody><tr><td>SF 单帧</td><td>0x0N（N=SF_DL，1–7）</td><td>低 4 位为数据长度，随后 N 字节有效数据</td><td>≤7 字节；FD 下用 0x00 + 长度字节转义，可到 62 字节；短报文不能强行用 FF</td></tr><tr><td>FF 首帧</td><td>0x1H</td><td>首字节低 4 位 + 次字节组成 12 位 FF_DL，随后 6 字节数据</td><td>总长 8–4095 字节；接收方据此分配缓冲并回 FC；收到 FF 后必须启动 N_Cr</td></tr><tr><td>FC 流控帧</td><td>0x3F</td><td>FS：0=CTS 继续、1=WAIT、2=OVFLW 溢出；BS；STmin</td><td>由接收方发；WAIT 会重置发送方 N_Bs；OVFLW 让发送方中止；BS=0 表示不再需要 FC</td></tr><tr><td>CF 连续帧</td><td>0x2N（N=SN）</td><td>4 位序列号 SN + 7 字节数据；尾帧不足 7 字节用填充字节补齐</td><td>SN 从 1 开始递增，0xF 后回绕到 0；乱序或重复即序列错误；填充字节不参与重组</td></tr></tbody></table></div><p> 分帧还带来一个容易被忽略的边界：填充。ISO-TP 允许把尾帧剩余字节填成 0x00、0xAA、0xCC 或 0xFF，接收方必须 按 FF_DL/SF_DL 截断，不能把填充算进有效载荷。另一个边界是寻址方式：普通寻址靠 CAN ID 区分连接，扩展寻址 在数据场里带地址字节，混合寻址兼而有之；诊断仪如果把请求 ID、响应 ID 或地址扩展字节配错，现象可能是 完全没有响应，也可能是收到了别的 ECU 的帧。功能寻址（例如 OBD 常见的 0x7DF）是广播，多个 ECU 同时回复时 需要应用层处理冲突，不该按点对点来设计重试。 </p><h2 id="可运行-demo-62-字节诊断响应到底要多久" tabindex="-1">可运行 Demo：62 字节诊断响应到底要多久 <a class="header-anchor" href="#可运行-demo-62-字节诊断响应到底要多久" aria-label="Permalink to &quot;可运行 Demo：62 字节诊断响应到底要多久&quot;">​</a></h2><p> 下面用一个纯标准库 Python 脚本把三层的关键数字跑出来：先由 80 MHz CAN 时钟求 500 kbit/s 与 2 Mbit/s 的位时序， 再按帧结构算经典 CAN 8 字节帧的最坏位数；接着把一次 UDS 0x22 读取（示例 DID 0xF1A0，返回 62 字节，DID 由 OEM 分配）编码成 FF + 8 个 CF + FC，按 BS=8、STmin 分别取 10 ms、1 ms、0 ms 仿真交付时间；最后注入“CF3 丢失”， 看接收方 N_Cr 与发送方 N_Bs 各自何时超时。脚本无第三方依赖，运行方式与输出如下。 </p><pre><code># demo_can.py — CAN 位时序 / ISO-TP 多帧 / UDS 0x22 时延预算（纯标准库）
# 运行：python -X utf8 demo_can.py
import hashlib
F_OSC = 80_000_000
def solve_timing(bitrate, sp_target):
    best = None
    for presc in range(1, 65):
        n = F_OSC / (bitrate * presc)
        if abs(n - round(n)) &gt; 1e-9 or not (8 &lt;= round(n) &lt;= 16):
            continue
        n = int(round(n))
        seg1 = int(round(sp_target * n)) - 1     # sync=1 之后的 seg1
        phase2 = n - 1 - seg1
        if seg1 &lt; 2 or phase2 &lt; 1:
            continue
        sp = (1 + seg1) / n
        if best is None or abs(sp - sp_target) &lt; best[0]:
            best = (abs(sp - sp_target), presc, n, seg1, phase2, sp)
    _, presc, n, seg1, phase2, sp = best
    return presc, n, seg1, phase2, min(phase2, 4), sp, presc / F_OSC * 1e9
def classic_bits(dlc):
    &quot;&quot;&quot;含 3 位 IFS 的 (无填充位数, 最坏填充位数)。&quot;&quot;&quot;
    dlc = min(dlc, 8)
    base = 1 + 12 + 6 + 8 * dlc + 16 + 2 + 7 + 3      # SOF..IFS
    stuffed = 1 + 12 + 6 + 8 * dlc + 15                # SOF..CRC 序列
    return base, base + stuffed // 5
def stmin_s(b):
    if b &lt;= 0x7F:
        return b / 1000.0
    if 0xF1 &lt;= b &lt;= 0xF9:
        return (b - 0xF0) * 1e-4
    raise ValueError(&quot;reserved STmin&quot;)
def encode(payload, bs=8, stmin=0x0A, pad=0xCC):
    n = len(payload)
    out = [(&quot;FF&quot;, bytes([0x10 | (n &gt;&gt; 8), n &amp; 0xFF]) + payload[:6])]
    idx, seq = 6, 1
    while idx &lt; n:
        chunk = payload[idx:idx + 7]
        out.append((&quot;CF%d&quot; % seq, bytes([0x20 | seq]) + chunk + bytes([pad]) * (7 - len(chunk))))
        idx += 7
        seq += 1
    out.append((&quot;FC&quot;, bytes([0x30, bs, stmin] + [pad] * 5)))
    return out
def decode(frames):
    out, total, seq = b&quot;&quot;, None, 1
    for kind, f in frames:
        if kind == &quot;FF&quot;:
            total = ((f[0] &amp; 0x0F) &lt;&lt; 8) | f[1]
            out = f[2:8]
        elif kind.startswith(&quot;CF&quot;):
            if (f[0] &amp; 0x0F) != seq:
                raise ValueError(&quot;sequence error&quot;)
            out += f[1:8]
            seq = (seq + 1) &amp; 0x0F
    return out[:total], total
print(&quot;== 1. 位时序（80 MHz CAN 时钟）==&quot;)
for name, br, sp in ((&quot;仲裁 500 kbit/s&quot;, 500_000, 0.875), (&quot;数据 2 Mbit/s&quot;, 2_000_000, 0.80)):
    presc, n, seg1, phase2, sjw, point, tq = solve_timing(br, sp)
    print(f&quot;{name}: presc={presc}, {n} tq/bit, sync=1+seg1={seg1}, phase2={phase2}, &quot;
          f&quot;sjw={sjw}, 采样点={point*100:.1f}%, tq={tq:.0f} ns&quot;)
print(&quot;\\n== 2. 经典 CAN 帧位数（500 kbit/s，含 IFS）==&quot;)
for nb in (3, 8):
    lo, hi = classic_bits(nb)
    print(f&quot;DLC={nb}: 无填充 {lo} bit / 最坏 {hi} bit → {lo/500:.3f}–{hi/500:.3f} ms&quot;)
FF_MS, CF_MS, FC_MS = [classic_bits(8)[1] / 500 for _ in range(2)] + [classic_bits(3)[1] / 500]
CF_BITS, FC_BITS = classic_bits(8)[1], classic_bits(3)[1]
print(&quot;\\n== 3. ISO-TP：UDS 0x22 读 DID 0xF1A0，62 字节响应 ==&quot;)
data = bytes((i * 7 + 3) &amp; 0xFF for i in range(59))
resp = bytes([0x62, 0xF1, 0xA0]) + data
print(&quot;响应头:&quot;, resp[:3].hex(&quot; &quot;).upper(), &quot;| SHA-256 前 64 bit:&quot;, hashlib.sha256(resp).hexdigest()[:16])
frames = encode(resp)
print(&quot;FF:&quot;, frames[0][1].hex(&quot; &quot;).upper())
for kind, f in frames[1:4]:
    print(f&quot;{kind}:&quot;, f.hex(&quot; &quot;).upper())
print(&quot;共 %d 帧（1×FF + 8×CF + 1×FC）&quot; % len(frames))
dec, total = decode(frames[:-1])
print(&quot;重组校验:&quot;, &quot;OK&quot; if dec == resp else &quot;MISMATCH&quot;, &quot;| 长度:&quot;, total)
print(&quot;负响应 SF:&quot;, bytes([0x03, 0x7F, 0x22, 0x31, 0xCC, 0xCC, 0xCC, 0xCC]).hex(&quot; &quot;).upper())
def simulate(label, stmin_byte=0x0A, wait_ms=0.0, drop_cf=None, n_b=1.0, n_c=1.0, fc_lat=0.2):
    stmin = stmin_s(stmin_byte) * 1000
    t = FF_MS + fc_lat
    if wait_ms:
        t += FC_MS + wait_ms
    t += FC_MS
    cf_end = []
    for i in range(1, 9):
        if drop_cf == i:
            break
        if i &gt; 1:
            t += stmin
        t += CF_MS
        cf_end.append(t)
    if drop_cf is not None:
        rx_abort = cf_end[-1] + n_c * 1000     # 接收方在上一 CF 结束后启动 N_Cr
        tsend = cf_end[-1]
        for _ in range(drop_cf, 9):
            tsend += stmin + CF_MS
        print(f&quot;{label}: CF{drop_cf} 丢失 → 接收方 N_Cr 超时 @ {rx_abort:.1f} ms，&quot;
              f&quot;发送方 N_Bs 超时 @ {tsend + n_b*1000:.1f} ms；本次读取失败&quot;)
        return None
    print(f&quot;{label}: {t:.2f} ms 交付完整 62 字节（STmin={stmin:g} ms）&quot;)
    return t
print(&quot;\\n== 4. 时序仿真（N_Bs=N_Cr=1000 ms，FC 生成延迟 0.2 ms，最坏帧长）==&quot;)
base = simulate(&quot;基线 BS=8, STmin=10 ms&quot;, 0x0A)
fast = simulate(&quot;加速 BS=8, STmin=1 ms &quot;, 0x01)
zero = simulate(&quot;连发 BS=8, STmin=0 ms &quot;, 0x00)
simulate(&quot;WAIT BS=8, STmin=10 ms + 一次 WAIT 3 ms&quot;, 0x0A, wait_ms=3.0)
simulate(&quot;故障 BS=8, STmin=10 ms，丢 CF3&quot;, 0x0A, drop_cf=3)
print(f&quot;总响应窗口：若上位机以完整响应到达为 50 ms 超时 → 基线 {base:.1f} ms 超时；&quot;
      f&quot;STmin=1 ms 的 {fast:.1f} ms 与 STmin=0 的 {zero:.1f} ms 在窗口内。&quot;
      &quot;UDS 首帧约 0.3 ms 到达可满足 P2，后续 CF 受 P2* 与 N_Cr 约束&quot;)
print(&quot;\\n== 5. 总线负载与 CAN FD 对比 ==&quot;)
pdo_fps = 6 * 100
print(f&quot;6 节点 × 100 帧/s × 8 字节 PDO：{pdo_fps*CF_BITS/500_000*100:.1f}% 最坏负载&quot;)
fd_data = int((1 + 4 + 512 + 26 + 1 + 2 + 7 + 3) * 1.10)
fd_ms = (17 + 4) / 500_000 * 1000 + fd_data / 2_000_000 * 1000
print(f&quot;CAN FD 64 字节（500 kbit/s + 2 Mbit/s）：≈ {fd_ms:.2f} ms；&quot;
      f&quot;相对 STmin=10 ms 的 {base:.1f} ms 快约 {base/fd_ms:.0f} 倍&quot;)
</code></pre><p> 运行环境为 Python 3.12（仅标准库），命令 \`python -X utf8 demo_can.py\`；输出中的“最坏”指所有帧都取位填充最坏值， 真实总线通常略快，但用它做超时预算更安全；FD 帧时间按标称段与数据段位数的保守近似，未计入收发器环路延迟与 精确的固定填充位，只用于数量级判断。模型的关键结论是：STmin 才是多帧时延的主项，丢一帧 CF 会让两端分别在 N_Cr 与 N_Bs 到期时各自失败，而在 500 kbit/s 下 CAN FD 单帧把 62 字节响应压到约 0.35 ms。以下为实际输出。 </p><pre><code>== 1. 位时序（80 MHz CAN 时钟）==
仲裁 500 kbit/s: presc=10, 16 tq/bit, sync=1+seg1=13, phase2=2, sjw=2, 采样点=87.5%, tq=125 ns
数据 2 Mbit/s: presc=4, 10 tq/bit, sync=1+seg1=7, phase2=2, sjw=2, 采样点=80.0%, tq=50 ns
== 2. 经典 CAN 帧位数（500 kbit/s，含 IFS）==
DLC=3: 无填充 71 bit / 最坏 82 bit → 0.142–0.164 ms
DLC=8: 无填充 111 bit / 最坏 130 bit → 0.222–0.260 ms
== 3. ISO-TP：UDS 0x22 读 DID 0xF1A0，62 字节响应 ==
响应头: 62 F1 A0 | SHA-256 前 64 bit: 5d832795c9622905
FF: 10 3E 62 F1 A0 03 0A 11
CF1: 21 18 1F 26 2D 34 3B 42
CF2: 22 49 50 57 5E 65 6C 73
CF3: 23 7A 81 88 8F 96 9D A4
共 10 帧（1×FF + 8×CF + 1×FC）
重组校验: OK | 长度: 62
负响应 SF: 03 7F 22 31 CC CC CC CC
== 4. 时序仿真（N_Bs=N_Cr=1000 ms，FC 生成延迟 0.2 ms，最坏帧长）==
基线 BS=8, STmin=10 ms: 72.70 ms 交付完整 62 字节（STmin=10 ms）
加速 BS=8, STmin=1 ms : 9.70 ms 交付完整 62 字节（STmin=1 ms）
连发 BS=8, STmin=0 ms : 2.70 ms 交付完整 62 字节（STmin=0 ms）
WAIT BS=8, STmin=10 ms + 一次 WAIT 3 ms: 75.87 ms 交付完整 62 字节（STmin=10 ms）
故障 BS=8, STmin=10 ms，丢 CF3: CF3 丢失 → 接收方 N_Cr 超时 @ 1011.1 ms，发送方 N_Bs 超时 @ 1072.7 ms；本次读取失败
总响应窗口：若上位机以完整响应到达为 50 ms 超时 → 基线 72.7 ms 超时；STmin=1 ms 的 9.7 ms 与 STmin=0 的 2.7 ms 在窗口内。UDS 首帧约 0.3 ms 到达可满足 P2，后续 CF 受 P2* 与 N_Cr 约束
== 5. 总线负载与 CAN FD 对比 ==
6 节点 × 100 帧/s × 8 字节 PDO：15.6% 最坏负载
CAN FD 64 字节（500 kbit/s + 2 Mbit/s）：≈ 0.35 ms；相对 STmin=10 ms 的 72.7 ms 快约 209 倍
</code></pre><p> 验证这个模型时，可以改三处参数复算：把 \`BS\` 改为 4，观察每 4 个 CF 后多一次 FC 等待与总线往返；把 \`drop_cf\` 改为 1 或 8，观察 N_Cr 与 N_Bs 的先后顺序如何变化；把 \`F_OSC\` 改为 40 MHz，检查哪些位时序组合会消失。 它的边界也要说清：这是传输层时序预算，不包含 ECU 应用处理时间、CAN 控制器 FIFO 延迟和收发器环路延迟； 若换了 CAN FD 或 29 位扩展帧，FF/CF 的数据长度和帧位数都要重算，不能直接套用输出。 </p><h2 id="socketcan-linux-把-can-控制器变成网卡之后" tabindex="-1">SocketCAN：Linux 把 CAN 控制器变成网卡之后 <a class="header-anchor" href="#socketcan-linux-把-can-控制器变成网卡之后" aria-label="Permalink to &quot;SocketCAN：Linux 把 CAN 控制器变成网卡之后&quot;">​</a></h2><p> SocketCAN 把 CAN 控制器抽象成网络接口，应用层可以用 \`socket(PF_CAN, SOCK_RAW, CAN_RAW)\` 收发原始帧，也可以用 \`ip link\` 查看和配置位时序、错误计数与总线状态。它的价值是把“控制器寄存器 + 中断”收敛成 \`read/write\`、 错误帧和统计计数，方便脚本化测试与 CI；代价是队列、回环与时间戳语义和裸机不同。突发发送时尤其要注意 \`txqueuelen\`：接口的发送队列过小会返回 \`ENOBUFS\`，表现为应用层偶发发送失败，而总线本身没有错误帧。 对 ISO-TP，内核提供了 CAN_ISOTP 套接字（较新内核也支持 CAN FD），也可以继续用原始套接字在用户态做分片； UDS 的会话、安全和定时器通常仍在用户态实现。 </p><p> 一个典型的最小验证环境是 \`vcan0\`：它不依赖硬件，可以在 CI 里模拟多节点收发；真实硬件上则要同时配置仲裁段 与数据段的位时序。下面左半是常用命令，右半是 SocketCAN 收帧的 C 骨架（示意、未在本机编译）；重点看 \`struct can_frame\` 的 \`can_id\`、\`can_dlc\` 与 8 字节数据，以及错误帧如何通过 \`can_id\` 的最高位标志区分。 </p><pre><code># 1) 虚拟总线：CI 与协议栈单测（无需 CAN 硬件）
sudo modprobe vcan
sudo ip link add dev vcan0 type vcan
sudo ip link set up vcan0
# 2) 真实控制器：经典 CAN 500 kbit/s，采样点 87.5%
sudo ip link set can0 up type can bitrate 500000 sample-point 0.875 restart-ms 100
#    CAN FD：仲裁 500 kbit/s + 数据 2 Mbit/s；两端必须一致
sudo ip link set can0 up type can bitrate 500000 dbitrate 2000000 fd on restart-ms 100
# 3) 看状态、错误计数与 bus-off，抓包与发送
ip -details -statistics link show can0
candump -ta can0
cansend can0 7E0#0222F1A0
# can-utils 还提供 isotpsend / isotprecv / isotpdump 做 ISO-TP 收发（需内核 CAN_ISOTP 支持）
</code></pre><pre><code>/* socketcan_rx.c — 示意，未在本机编译；展示 raw socket 收帧与错误帧判断 */
#include &lt;stdio.h&gt;
#include &lt;string.h&gt;
#include &lt;unistd.h&gt;
#include &lt;sys/socket.h&gt;
#include &lt;sys/ioctl.h&gt;
#include &lt;net/if.h&gt;
#include &lt;linux/can.h&gt;
#include &lt;linux/can/raw.h&gt;
int main(void) {
    int s = socket(PF_CAN, SOCK_RAW, CAN_RAW);
    struct ifreq ifr;
    strcpy(ifr.ifr_name, &quot;can0&quot;);
    ioctl(s, SIOCGIFINDEX, &amp;ifr);
    struct sockaddr_can addr = { .can_family = AF_CAN, .can_ifindex = ifr.ifr_ifindex };
    bind(s, (struct sockaddr *)&amp;addr, sizeof(addr));
    struct can_frame f;
    for (;;) {
        ssize_t n = read(s, &amp;f, sizeof(f));
        if (n &lt; (ssize_t)sizeof(f)) continue;
        if (f.can_id &amp; CAN_ERR_FLAG) {          /* 错误帧：记录并上报 */
            fprintf(stderr, &quot;CAN error frame, class=0x%08X\\n&quot;, f.can_id &amp; CAN_ERR_MASK);
            continue;
        }
        printf(&quot;id=0x%03X dlc=%u data=&quot;, f.can_id &amp; CAN_EFF_MASK, f.can_dlc);
        for (int i = 0; i &lt; f.can_dlc &amp;&amp; i &lt; 8; i++) printf(&quot;%02X &quot;, f.can_data[i]);
        printf(&quot;\\n&quot;);
    }
    close(s);
    return 0;
}
</code></pre><p> SocketCAN 排查里最值得记录的是错误帧与接口统计：\`ip -details -statistics link show can0\` 会同时给出状态 （ERROR-ACTIVE / ERROR-WARNING / ERROR-PASSIVE / BUS-OFF）、位时序参数、restarted/arbit-lost/error-warn/pass/bus-off 等计数，以及 RX/TX 的 errors、dropped、overrun。错误计数在涨但帧还能收，通常是终端、拓扑或采样点余量不足； 一旦出现 bus-off，先看是否某节点波特率/采样点不匹配、线束是否对地/对电源短路，再看恢复策略是否被配置成 无限重启。还要注意，SocketCAN 的 \`ip\` 统计会随驱动与内核版本略有差异；CI 里若用 \`vcan0\`，只能验证协议逻辑， 验证不了位时序、收发器延迟与错误状态机。 </p><h2 id="uds-诊断报文-0x22、0x78-与负响应" tabindex="-1">UDS 诊断报文：0x22、0x78 与负响应 <a class="header-anchor" href="#uds-诊断报文-0x22、0x78-与负响应" aria-label="Permalink to &quot;UDS 诊断报文：0x22、0x78 与负响应&quot;">​</a></h2><p> UDS（ISO 14229-1）把诊断动作定义成服务：0x10 切换会话、0x11 复位、0x22 读数据标识符、0x27 安全访问、 0x2E 写 DID、0x31 例程控制、0x3E 保活，以及 0x34/0x36/0x37 下载传输。请求与正响应的关系很规整： 正响应 SID = 请求 SID + 0x40；负响应固定是 \`7F SID NRC\`。例如读不存在的 DID，会得到 \`7F 22 31\` （requestOutOfRange）；会话不满足可能是 \`7F 22 7F\`；安全访问未解锁是 \`7F 2E 33\`。这些负响应其实是 最便宜的诊断证据：先看 NRC，比盲目重试更快定位到会话、安全或长度问题。 </p><p> 时间维度上，P2 是“请求发出到首个响应到达”的上限，P2* 是“首个响应之后到后续响应完成”的放宽上限；0x10 正响应里会带回服务器支持的 P2 与 P2*（P2 分辨率 1 ms、P2* 分辨率 10 ms）。当 ECU 做 Flash 擦写等长操作时， 正确做法不是沉默，而是先回 \`7F SID 78\`（requestCorrectlyReceived-ResponsePending）并重置 P2* 定时器， 让测试仪继续等；相反，如果 ECU 只回 0x78 却超过 P2* 仍不给最终响应，测试仪仍应判失败。 把 0x78 当成“正响应”或把 P2 当成“整段多帧接收超时”，是诊断客户端最常见的两个实现错误。 </p><div class="table-wrap"><table class="data"><caption>表 3 · UDS 常用服务、NRC 与定位含义（条件：ISO 14229-1:2020 应用层；具体 DID、会话权限与安全等级由 OEM 规范定义）</caption><thead><tr><th>服务 / NRC</th><th>作用</th><th>报文要点</th><th>典型误用与定位价值</th></tr></thead><tbody><tr><td>0x10 DiagnosticSessionControl</td><td>切换默认/编程/扩展会话</td><td>请求 10 03；正响应 50 03 + P2(2B) + P2*(2B)</td><td>不进扩展会话就写 DID 会得到 0x7F；退出时发 10 01 切回默认会话，或等待 S3 超时</td></tr><tr><td>0x22 ReadDataByIdentifier</td><td>按 DID 读数据</td><td>请求 22 + DID(2B)；正响应 62 + DID + 数据</td><td>数据超过 7 字节即走 ISO-TP 多帧；负响应 7F 22 31 是 DID 不支持，不是总线丢帧</td></tr><tr><td>0x27 SecurityAccess</td><td>种子/密钥解锁受保护操作</td><td>requestSeed → seed；sendKey → 正响应；错误密钥 NRC 0x35</td><td>受保护 DID 返回 0x33 时先查 0x27 流程与延时，不要把它当 0x22 的格式问题</td></tr><tr><td>0x3E TesterPresent</td><td>维持非默认会话保活</td><td>请求 3E 00（子功能 0x80 可抑制正响应）</td><td>保活周期必须小于 S3 会话超时；设太长会在长操作中途掉回默认会话</td></tr><tr><td>NRC 0x78</td><td>ResponsePending，ECU 还在处理</td><td>7F SID 78；随后仍必须给出最终正/负响应</td><td>客户端收到 0x78 要重启 P2* 定时器；ECU 不能只发 0x78 就结束</td></tr><tr><td>NRC 0x13 / 0x31 / 0x33</td><td>长度格式错 / 请求超范围 / 安全拒绝</td><td>7F SID 13 / 31 / 33</td><td>三者分别指向报文长度、DID/参数范围、安全访问，不要都归因为“通信超时”</td></tr><tr><td>NRC 0x11 / 0x12 / 0x7F</td><td>服务不支持 / 子功能不支持 / 当前会话不支持</td><td>7F SID 11 / 12 / 7F</td><td>先核对服务表与会话矩阵；0x7F 常见于默认会话下直接做编程操作</td></tr></tbody></table></div><p> DoCAN 的经典组合是 ISO-TP + 11 位 CAN ID：常见 OBD 惯例把 0x7E0–0x7E7 用作物理请求、0x7E8–0x7EF 用作响应、 0x7DF 用作功能请求；量产车型的 ID 分配、寻址方式、填充字节与 STmin/BS 由 OEM 诊断规范定义，不要默认所有 项目都一样。若需要调试，优先用 \`candump -ta\` 看原始帧、用 ISO-TP 解码工具看 FF/CF/FC 的序列与时间戳； 只看上位机日志里的“读取失败”，几乎无法区分是 NRC 0x31、N_Cr 超时还是根本没发出请求。 </p><h2 id="失效反例-cf3-为什么总在-flash-写入时丢失" tabindex="-1">失效反例：CF3 为什么总在 Flash 写入时丢失 <a class="header-anchor" href="#失效反例-cf3-为什么总在-flash-写入时丢失" aria-label="Permalink to &quot;失效反例：CF3 为什么总在 Flash 写入时丢失&quot;">​</a></h2><p><strong>现象</strong>：某 ECU 产线诊断工位读取 62 字节标定块（0x22 DID 0xF1A0），约三成读取失败。抓包显示 0x7E0 上的请求正常、0x7E8 的 FF 与 CF1、CF2 正常，之后没有 CF3，约 1 s 后上位机报“响应超时”；同一块板在 不跑数据记录任务时几乎必成功。以下为多起同类问题的合并抽象（D 级经验，非单一实测）。 </p><p><strong>根因</strong>：ECU 的 CAN 接收使用 3 级硬件 FIFO 加中断搬运；一个 1 ms 周期任务在写完一次性参数时， 关中断执行约 2 ms 的 Flash 编程，导致 FIFO 在 CF2 之后溢出。此时 CF3 已经到达但被控制器丢弃，接收方按 ISO-TP 规则等不到下一帧，N_Cr 计时到 1000 ms 后放弃；发送方对此一无所知，仍按 BS=8 发完剩余 CF，再等 FC， N_Bs 超时后也中止。于是上位机看到的是一次约 1 s 的“超时”，而现场往往把它误判为诊断仪或线束问题， 甚至靠“多读几次”掩盖，直到批量刷写时才集中爆发。 </p><p><strong>验证</strong>：把演示脚本的 \`drop_cf\` 设为 3，结果正好复现该时序——接收方在 1011.1 ms 触发 N_Cr 超时， 发送方约在 1072.7 ms 触发 N_Bs 超时；二者相差约 61.6 ms，正好是发送方继续发完剩余 6 帧的时间。在台架上则用 \`candump -ta can0\` 对比 CF2 与 CF3 的时间戳、用 \`ip -details -statistics link show can0\` 观察 RX overrun/error 计数， 并在 ECU 侧记录 CAN 接收 FIFO 溢出中断次数与 Flash 写入起止时间；三者时间对齐即可确认，而不是靠“换根线试试”。 </p><p><strong>对策</strong>：一是把 Flash 擦写从关中断路径移出，改为分段操作、只在极短临界区关中断，或在诊断/刷写期间 抑制高优先级数据记录；二是 CAN 接收改为 DMA/环形缓冲并把硬件 FIFO 深度加大，让接收端能扛住毫秒级抖动； 三是协议层上把 STmin 降到 1 ms 以内并核对上位机超时，或直接把 62 字节读取迁到 CAN FD 单帧（约 0.35 ms）， 从根上消除多帧窗口；四是接收方记录 N_Cr 超时、序列错误、FC 超时计数并通过 UDS 0x22 或日志暴露，发送方对 N_Bs 超时做有上限的整包重试而不是只重发单帧。整改后要在“Flash 写入并发 + 满总线负载 + 高低温”三种条件下 循环验证，而不是只在诊断工位空载通过。 </p><div class="callout warn"><div class="callout-title">别把三类失败混成一个“超时”</div><ul><li><strong>物理层/帧层失败</strong>：错误帧、CRC/格式错误、错误计数上涨，严重时 bus-off；对应终端、线缆、收发器、采样点与节点兼容性。</li><li><strong>ISO-TP 失败</strong>：单帧能过、多帧停在固定 CF 或固定时长；对应 STmin/BS 不匹配、RX FIFO 溢出、N_Bs/N_Cr 到期、序列号错位。</li><li><strong>UDS 失败</strong>：帧都收到了但 ECU 回 NRC（0x31/0x33/0x7F），或只回 0x78；对应 DID、会话、安全访问与 P2* 处理，不是“线不好”。</li></ul></div><h2 id="诊断路径与检查清单" tabindex="-1">诊断路径与检查清单 <a class="header-anchor" href="#诊断路径与检查清单" aria-label="Permalink to &quot;诊断路径与检查清单&quot;">​</a></h2><p> 把上面的层次落成排查顺序：先看总线是否活着（错误计数、bus-off、终端与位时序），再看目标帧是否出现 （\`candump\` 与 CAN ID 过滤），然后看 ISO-TP 的 FF/FC/CF 是否连续且时间间隔满足 STmin，最后才看 UDS 的 SID、NRC、会话与安全状态。每往下一层，都要保留上一层的原始证据，不要用应用日志覆盖底层计数器。 </p><ol class="steps"><li><strong>物理层与位时序</strong>：确认终端电阻、共模与地、线缆长度与拓扑；核对两端位时序里的 prescaler、段长、采样点、SJW 与是否启用 FD；计算 500 kbit/s 与目标数据速率下的采样点余量，不照抄参数。</li><li><strong>错误状态与计数</strong>：读 \`ip -details -statistics link show can0\` 或控制器寄存器，记录 TEC/REC、error-warn/passive/bus-off、RX overrun；先判断是“收不到”还是“收错/收不全”。</li><li><strong>应用层收发与队列</strong>：确认 SocketCAN 的 \`txqueuelen\`、发送节流与 \`ENOBUFS\`；检查 CAN 接收 FIFO 深度、中断优先级与最长关中断时间。</li><li><strong>ISO-TP 参数</strong>：记录发送方 BS、STmin、FC 延迟与接收方 N_Cr；用 \`isotpdump\` 或自写解码器确认 FF 长度、CF 序列号与尾帧填充；验证 FC WAIT/OVFLW 路径。</li><li><strong>大报文时延预算</strong>：按“FF + FC + n×CF + STmin×间隔 + ECU 处理”算最坏响应时间；若 62 字节超过应用层窗口，优先降 STmin、调 BS 或迁 CAN FD 单帧。</li><li><strong>UDS 会话与安全</strong>：核对 0x10 会话、0x27 种子/密钥、0x3E 保活周期和 S3 超时；确认受保护服务的 NRC 0x33 与延时 NRC 0x37。</li><li><strong>P2/P2* 与 0x78</strong>：确认 ECU 在长操作期间发送 0x78 并按时给最终响应；测试仪收到 0x78 后重置 P2*，不会把 0x78 当最终结果。</li><li><strong>故障注入与回归</strong>：在台架注入丢 CF、FC WAIT、错误帧、RX FIFO 溢出；验证接收方计数、发送方重试上限与整包重试逻辑，记录超时是否落在预期时刻。</li><li><strong>并发与边界工况</strong>：在 Flash 擦写、满总线负载、高低温与不同收发器批次下重复读取；确认不出现“空载正常、批量异常”。</li><li><strong>证据归档</strong>：保存原始 candump、SocketCAN 统计、ECU 日志与 UDS 负响应码；把 DID、STmin、BS、CAN ID、采样点与位时序写入版本化诊断配置。</li></ol><h2 id="边界-经典-can、can-fd-与上层协议的取舍" tabindex="-1">边界：经典 CAN、CAN FD 与上层协议的取舍 <a class="header-anchor" href="#边界-经典-can、can-fd-与上层协议的取舍" aria-label="Permalink to &quot;边界：经典 CAN、CAN FD 与上层协议的取舍&quot;">​</a></h2><p> 经典 CAN 的优势是成熟、便宜、生态完整，8 字节限制对 PDO 与短诊断请求通常够用；短板是大块标定数据、刷写与 日志读取必须走 ISO-TP 多帧，STmin/BS 与接收 FIFO 一起决定体验。CAN FD 用 64 字节帧、更高数据段速率和更强 CRC 解决吞吐问题，但要求所有节点、收发器与测试工具同模式，并重新评估拓扑、采样点与延迟；混合组网时，经典节点 听到 FD 帧会报错误帧，因此不能简单“逐个升级”。若还需要对象字典、PDO/SDO 与 NMT 状态机，那是 CANopen 的 范畴，见 <a href="/embedded/04-engineering/industrial-protocols.html">工业协议总览</a>；物理层与故障边界可回到 <a href="/embedded/04-engineering/wired-buses.html">有线总线</a>；若要在 MCU 上实现收发与中断，可对照 <a href="/embedded/11-stm32/communication.html">STM32 通信外设</a>。CAN FD 与更高数据速率的收发器约束，请以 所用收发器数据手册与 ISO 11898-2 为准，本文不绑定具体器件型号。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><div class="sources"><ol><li><b>A</b>：ISO 11898-1:2015《Road vehicles — Controller area network (CAN) — Part 1: Data link layer and physical signalling》——经典 CAN 与 CAN FD 帧格式、位时序、错误状态机与 CRC/固定填充规则；本文位时序与错误计数阈值按该标准定义描述。</li><li><b>A</b>：ISO 11898-2:2016《Road vehicles — Controller area network (CAN) — Part 2: High-speed medium access unit》——高速 CAN 收发器电气与拓扑约束；具体速率上限与环路延迟以所用收发器手册为准。</li><li><b>A</b>：ISO 15765-2:2016《Road vehicles — Diagnostic communication over Controller Area Network (DoCAN) — Part 2: Transport protocol and network layer services》——SF/FF/CF/FC、BS/STmin 编码、序列号与网络层定时参数；FD 转义与扩展寻址以标准原文为准。</li><li><b>A</b>：ISO 14229-1:2020《Road vehicles — Unified diagnostic services (UDS) — Part 1: Application layer》——服务标识、正/负响应、NRC、P2/P2* 与 0x78 ResponsePending 语义；会话权限与 DID 分配由 OEM 诊断规范定义。</li><li><b>B</b>：Linux 内核文档 <code>Documentation/networking/can.rst</code> 与 SocketCAN 源码（<code>net/can/</code>、<code>include/uapi/linux/can.h</code>）、can-utils 文档——raw socket、错误帧、\`ip link\` 配置、CAN_ISOTP；具体选项与内核版本相关，以所用内核为准。</li><li><b>B</b>：Bosch《CAN with Flexible Data-Rate Specification》（1.0 版，2012）与 Bosch《CAN Specification 2.0》——CAN FD 早期规范与经典 CAN 原始定义；ISO CAN FD 与非 ISO 版本不兼容，量产前需确认版本。</li><li><b>C</b>：CAN/CAN FD 位时序、采样点与总线负载的教材、第三方技术分析及控制器/收发器厂商应用笔记（不引用具体文档号）——用于交叉核对位时序搜索、帧长估算与诊断时延的工程算法；具体数值以 ISO 规范、Bosch 规范与器件手册为准，不把第三方示例当实测，也不绑定具体器件。</li><li><b>D</b>：本文失效反例为多起现场问题的合并抽象（D 级经验），未对应单一实测项目；62 字节读取、丢 CF3 时序与总线负载为可复算模型输出，实际项目应结合所用控制器、收发器与诊断规范重新预算并实测。</li></ol></div><p> 边界说明：本文只覆盖 CAN 数据链路层、ISO-TP 传输层与 UDS 诊断应用层，不展开 CANopen 对象字典、J1939 参数组或 功能安全协议；CANopen 见 <a href="/embedded/04-engineering/industrial-protocols.html">工业协议总览</a>， CAN 物理层与错误边界见 <a href="/embedded/04-engineering/wired-buses.html">有线总线</a>，BMS 上的 CAN 应用可对照 <a href="/embedded/08-systems/bms-firmware.html">BMS 固件案例</a>；I2C/SPI 的同类协议层问题见 <a href="/embedded/14-protocol-stacks/i2c-spi-stack.html">I2C/SPI 协议层深入</a>。截至 2026-12，CAN FD 后续标准与 新一代 CAN 技术仍在演进，本文的型号、速率与参数均为条件化示例；实际设计以最新官方标准、器件手册与 OEM 诊断 规范为准，文中 Demo 输出是脚本计算结果而非台架实测。 </p>`,37)])])}const S=s(r,[["render",a]]);export{u as __pageData,S as default};
