import{_ as e,o,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const f=JSON.parse('{"title":"二进制协议编解码：字节序、帧同步与校验","description":"从“偶发整包丢失其实是半包被当垃圾”的现场切入，讲清定界与转义、长度与魔数、字节序、CRC 覆盖范围、版本协商与重同步状态机，并给出可单元测试的增量编解码器与属性测试 Demo。","frontmatter":{"title":"二进制协议编解码：字节序、帧同步与校验","description":"从“偶发整包丢失其实是半包被当垃圾”的现场切入，讲清定界与转义、长度与魔数、字节序、CRC 覆盖范围、版本协商与重同步状态机，并给出可单元测试的增量编解码器与属性测试 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/04-data/binary-protocol-codec.md","filePath":"host/04-data/binary-protocol-codec.md","lastUpdated":1798101588000}'),a={name:"host/04-data/binary-protocol-codec.md"};function r(c,t,s,i,l,p){return o(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">HOST · 04 · 数据、线程与性能</div><h1>二进制协议编解码：字节序、帧同步与校验</h1><p class="doc-lead">串口与 TCP 都只保证字节按序到达，不保证“一次读就是一帧”。半包被当垃圾丢掉、转义字符让 CRC 偶发失败、小端数据被按大端解释、版本升级后长度对不上，这些问题在实验室很难复现，到了现场却表现为“偶发丢包”“数值跳到 -6141”。本文用一段可运行的真实形状帧，拆开定界、转义、长度、CRC、字节序、版本与重同步状态机，并给出可单元测试、可持续 fuzz 的编解码器 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-DATA-CODEC</span><span class="chip">维度：二进制协议 / 编解码 / 测试</span><span class="chip tone-brand">基线：Qt 6.8 LTS · C++17 / Python 3.12</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">二进制协议的四条铁律</div><ul><li><strong>先定界，再谈字段：</strong>没有可靠的帧边界，长度、CRC、版本都无从谈起；定界方式（魔数+长度、分隔符+转义、COBS）要在协议文档里写死。</li><li><strong>CRC 覆盖“未转义的原始语义字节”：</strong>先对 version..payload 算 CRC，再把 CRC 一起转义/定界；两端必须对覆盖范围逐字节一致。</li><li><strong>字节序显式写：</strong>协议里每个多字节整数字段都标明 little-endian 或 big-endian；不要用 <code>reinterpret_cast</code> 直接读未对齐内存。</li><li><strong>解码器是状态机：</strong>输入是任意分块的字节流，输出是帧与错误；必须能处理半包、粘包、噪声与坏帧重同步，且永不崩溃。</li></ul></div><h2 id="工程现场-偶发-整包丢失-其实是把半包当垃圾丢了" tabindex="-1">工程现场：偶发“整包丢失”，其实是把半包当垃圾丢了 <a class="header-anchor" href="#工程现场-偶发-整包丢失-其实是把半包当垃圾丢了" aria-label="Permalink to &quot;工程现场：偶发“整包丢失”，其实是把半包当垃圾丢了&quot;">​</a></h2><p>某网关通过串口接一组采集节点，节点每 20 ms 上报一帧：4 路电压加一个 32 位时间戳。上位机在实验室跑得很稳，到了现场却偶发“整包丢失”：一次丢 1–3 帧，随后恢复；抓包看数据其实都到了，串口日志里却有大量“丢弃噪声”的记录。第二个症状更奇怪：温度偶尔显示成 <code>-6141</code> 或 <code>1.2e+38</code>，CRC 却显示通过。第三个症状出现在固件升级后：旧解析器对新版帧一律报“长度错误”，可新版把 payload 从 8 字节变成 12 字节只是为了加时间戳。</p><p>复盘找到三处根因。第一，解析器在 <code>readyRead</code> 里判断“缓冲区长度不足一帧就清空”，把还在路上的半包当成了垃圾——其实是串口驱动把一帧拆成了两次到达。第二，发送端先对 payload 做转义、再计算 CRC，接收端却先解转义再算 CRC；当数据里恰好出现 <code>0x7E</code>/<code>0x7D</code> 时 CRC 两边不一致，于是“偶发”失败。第三，接收端用 <code>(data[0] &lt;&lt; 8) | data[1]</code> 读 int16，而协议是小端；CRC 对原始字节当然是对的，数值却整体错位，负值跳成 -6141。</p><p>这三类问题说明：二进制协议不是“会按位解析就行”，而是一份需要两端逐条对齐、并且能被单元测试固化的契约。下面先把帧格式写成可执行的真值，再谈状态机与测试。</p><h2 id="帧格式-定界、转义与字段" tabindex="-1">帧格式：定界、转义与字段 <a class="header-anchor" href="#帧格式-定界、转义与字段" aria-label="Permalink to &quot;帧格式：定界、转义与字段&quot;">​</a></h2><p>本文采用<strong>分隔符 + 字节转义</strong>定界：帧以 <code>0x7E</code> 开始、以 <code>0x7E</code> 结束；帧内容里若出现 <code>0x7E</code> 或 <code>0x7D</code>，就分别转义成 <code>0x7D 0x5E</code> 与 <code>0x7D 0x5D</code>，其余字节原样。这类似 HDLC/PPP 的机制，优点是空闲时线上没有 <code>0x7E</code>，接收方一见到它就重新对齐；缺点是转义会略微膨胀，且接收方必须正确处理转义状态跨分块延续。另一种常见方案是“魔数 + 长度”，不依赖转义但需要扫描假魔数；选择哪种取决于链路噪声、最大负载与 MCU 能力，一旦选定就要把边界写进协议文档。</p><p>未转义的帧内容（content）由六部分构成：版本 1 字节、类型 1 字节、序号 2 字节小端、payload 长度 2 字节小端、payload（0–1 024 字节）、CRC-16 2 字节小端。CRC 使用 CRC-16/CCITT-FALSE，覆盖从<strong>版本到 payload 末尾</strong>的全部字节，不含起始/结束 <code>0x7E</code>、不含转义字节、也不含 CRC 自身的两个字节。把“CRC 覆盖谁”写成表，比口头说“校验一下”可靠得多。</p><div class="table-wrap"><table class="data"><caption>表 1 · 帧内容字段（未转义；总长 = 6 + len + 2 字节，最大 1 032 字节）</caption><thead><tr><th>偏移</th><th>长度</th><th>字段</th><th>编码</th><th>约束与含义</th><th>参与 CRC</th></tr></thead><tbody><tr><td>0</td><td>1</td><td>version</td><td>uint8</td><td>1 = 8 B payload；2 = 12 B payload；其他拒绝</td><td>是</td></tr><tr><td>1</td><td>1</td><td>type</td><td>uint8</td><td>0x10 采样、0x11 状态、0x20 命令；未知类型保留但不崩溃</td><td>是</td></tr><tr><td>2</td><td>2</td><td>seq</td><td>uint16 LE</td><td>发送序号，回绕按 16 位处理；断点补偿用</td><td>是</td></tr><tr><td>4</td><td>2</td><td>len</td><td>uint16 LE</td><td>payload 字节数，0–1 024；与总长强一致</td><td>是</td></tr><tr><td>6</td><td>len</td><td>payload</td><td>字节序列</td><td>v1：4×int16 LE；v2：u32 时间戳 + 4×int16 LE</td><td>是</td></tr><tr><td>6+len</td><td>2</td><td>crc16</td><td>uint16 LE</td><td>CRC-16/CCITT-FALSE，覆盖 0..6+len−1</td><td>否</td></tr><tr><td>帧外</td><td>各 1</td><td>SOF</td><td>常量 0x7E</td><td>起止定界符；帧内容中的 0x7E 必须转义</td><td>否</td></tr></tbody></table></div><p><strong>一帧真值：</strong>version=1、type=0x10、seq=7、payload 为 <code>(1000, 500, -1000, 300)</code> 码值。小端编码后 payload 是 <code>E8 03 F4 01 18 FC 2C 01</code>，CRC-16 为 <code>0x566F</code>；在线上传输时，<code>0x7E</code>/<code>0x7D</code> 可能被转义，最终收到类似 <code>7E 01 10 07 00 08 00 E8 03 F4 01 18 FC 2C 01 6F 56 7E</code> 的字节序列。这串字节应作为黄金向量写进两端测试：任何一端改了字段顺序、长度或 CRC 覆盖范围，它都会立刻失败。</p><h2 id="字节序与类型-从字节到物理量" tabindex="-1">字节序与类型：从字节到物理量 <a class="header-anchor" href="#字节序与类型-从字节到物理量" aria-label="Permalink to &quot;字节序与类型：从字节到物理量&quot;">​</a></h2><p>协议里每一个多字节字段都要明确字节序。本文统一小端（低字节在前）：<code>seq=7</code> 是 <code>07 00</code>；<code>1000</code> 是 <code>E8 03</code>；<code>-1000</code> 的补码是 <code>0xFC18</code>，小端为 <code>18 FC</code>。Qt 里读这类数据有几种方式：用 <code>qFromLittleEndian&lt;quint16&gt;()</code>/<code>qFromLittleEndian&lt;qint16&gt;()</code>（QtEndian），或自己按字节组装 <code>quint16(b[0]) | (quint16(b[1]) &lt;&lt; 8)</code>，最后再转成有符号类型。不要用 <code>reinterpret_cast&lt;qint16*&gt;(data)</code> 直接读：它同时踩未对齐访问与严格别名两个坑，在 x86 上可能“能用”，到 ARM 或开了优化就出错。浮点数用 <code>std::memcpy</code>（C++17）或 <code>std::bit_cast</code>（C++20）在字节与值之间转换，并明确 IEEE-754 与 NaN 的处理策略。</p><p><code>QDataStream</code> 也能读写二进制，但要注意它<strong>默认是大端</strong>，且带自己的类型编码（长度前缀、版本号、浮点精度设置）；如果你把 <code>QDataStream</code> 直接写到线上，就必须对端也按同样的版本与字节序解析。更可控的做法是：协议层自己按字段组装字节，只在需要按 Qt 序列化文件时用 <code>QDataStream</code>，并显式 <code>setByteOrder(QDataStream::LittleEndian)</code> 与固定 <code>setVersion()</code>。把“线上协议”和“Qt 内部流格式”混用，是跨语言或跨版本时最常见的坑。</p><p>数值到物理量还要定义换算与范围。Demo 中 1 LSB = 0.1 mV，<code>int16</code> 范围是 −32 768…32 767，对应 −3 276.8…3 276.7 mV；读到 <code>-32768</code> 可能是合法最小值，也可能是溢出或错误填充，需要结合帧状态与 CRC 判断。若协议要表达 <code>65535</code> 这类无符号量，就明确用 <code>uint16</code>，不要用 <code>qint16</code> 再“取绝对值”；若需要定点小数，约定缩放因子（例如 0.001 V/LSB）并写进文档。整数除法与四舍五入也会引入偏差：换算时用浮点或先乘后除，避免 <code>raw / 10</code> 把 1005 变成 100；对需要严格复现的测试，固定舍入规则。</p><pre><code>// Qt 6 / C++17：两种等价的小端读取写法（推荐显式字节组装，便于审计）
static quint16 readLe16(const QByteArray &amp;b, int i)
{
    return quint16(quint8(b[i])) | (quint16(quint8(b[i + 1])) &lt;&lt; 8);
}
static qint16 readLeI16(const QByteArray &amp;b, int i)
{
    return qint16(readLe16(b, i));                  // 0xFC18 -&gt; -1000
}
// QtEndian 版本（需要 #include &lt;QtEndian&gt;）：
// qFromLittleEndian&lt;qint16&gt;(b.constData() + i)
// 注意：不要 qint16 *p = reinterpret_cast&lt;qint16 *&gt;(b.constData() + i);（未对齐 + 别名）
</code></pre><h2 id="帧同步与重同步-状态机而不是正则" tabindex="-1">帧同步与重同步：状态机而不是正则 <a class="header-anchor" href="#帧同步与重同步-状态机而不是正则" aria-label="Permalink to &quot;帧同步与重同步：状态机而不是正则&quot;">​</a></h2><p>解码器输入是“任意长度的字节块”，输出是“完整帧列表 + 错误计数”。它必须是一个跨调用保持状态的状态机，而不是对每块数据做一次正则匹配。状态通常有三个：<strong>找帧头</strong>（不在帧内，等待 <code>0x7E</code>，其余字节计入跳过）、<strong>收集内容</strong>（帧内，遇到 <code>0x7D</code> 进入转义态，遇到 <code>0x7E</code> 结束并校验，普通字节追加）、<strong>转义态</strong>（读取下一个字节：<code>0x5E</code> 还原文 0x7E，<code>0x5D</code> 还原 0x7D，其他值视为非法转义并放弃当前帧）。<code>esc</code> 标志必须跨 <code>feed()</code> 调用保留，因为转义序列可能正好被分块切断。</p><p>“半包”与“空帧”要分清。缓冲区未到齐时直接返回，什么都不做，等下一次 <code>feed()</code>；同一个 <code>0x7E</code> 可能既是上一帧结束又是下一帧开始，连续出现两个 <code>0x7E</code> 表示空闲或空帧，不应产生错误。收到 <code>0x7E</code> 时如果内容非空就校验：长度不足 8 字节、<code>len</code> 超过 1 024、<code>len</code> 与内容长度不符，计 <code>length_errors</code>；CRC 不符计 <code>crc_errors</code>；版本不支持计 <code>version_errors</code>。每一类错误都返回“已消费到分隔符”，下一个字节从找帧头重新开始，不需要“丢 N 字节”那种易错的猜测。<code>0x7E</code> 作定界符的好处正在这里：坏帧的边界仍然明确，重同步代价最多是一帧。</p><p>缓冲上限要显式设置。如果噪声里不断出现 <code>0x7D</code> 或帧一直不结束，内容缓冲会持续增长；超过 <code>MAX_CONTENT</code>（最大合法内容长）就计 <code>oversize</code>、退出帧内状态、等待下一个 <code>0x7E</code>。这比“无限 <code>QByteArray::append</code> 等它结束”安全。另一个边界是“假转义”：噪声中的 <code>0x7D</code> 后跟了普通字节，会被判非法并放弃；若随后又跟了 <code>0x7E</code>，由于转义态已消费掉那个字节，解码器不会把它当分隔符，于是要等到下一个 <code>0x7E</code> 才重新开始。为减少这类丢帧，可以在非法转义时按“当前字节若是 <code>0x7E</code> 就立刻开始新帧”的方式处理；无论选哪种，都要在协议文档与测试中固定行为。</p><div class="table-wrap"><table class="data"><caption>表 2 · 解码器状态转移（条件：0x7E 定界 + 0x7D 转义；每个字节按此表处理）</caption><thead><tr><th>当前状态</th><th>输入字节</th><th>动作</th><th>下一状态</th><th>错误计数</th></tr></thead><tbody><tr><td>找帧头</td><td><code>0x7E</code></td><td>清空内容缓冲，开始收集</td><td>收集内容</td><td>—</td></tr><tr><td>找帧头</td><td>其他</td><td>丢掉，<code>skipped++</code></td><td>找帧头</td><td>—</td></tr><tr><td>收集内容</td><td><code>0x7E</code></td><td>缓冲区为空则继续等待；否则校验并输出帧</td><td>找帧头（空帧保持等待）</td><td>按校验结果</td></tr><tr><td>收集内容</td><td><code>0x7D</code></td><td>标记待转义</td><td>转义态</td><td>—</td></tr><tr><td>收集内容</td><td>其他</td><td>追加到内容缓冲；超过上限则放弃</td><td>收集内容 / 找帧头</td><td><code>oversize++</code></td></tr><tr><td>转义态</td><td><code>0x5E</code> / <code>0x5D</code></td><td>还原为 0x7E / 0x7D 并追加</td><td>收集内容</td><td>—</td></tr><tr><td>转义态</td><td>其他</td><td>非法转义，放弃当前帧</td><td>找帧头</td><td><code>bad_escape++</code></td></tr></tbody></table></div><h2 id="crc、版本协商与兼容边界" tabindex="-1">CRC、版本协商与兼容边界 <a class="header-anchor" href="#crc、版本协商与兼容边界" aria-label="Permalink to &quot;CRC、版本协商与兼容边界&quot;">​</a></h2><p>CRC 参数要写成“多项式、初值、反射、异或、字节序”五元组。本文用 CRC-16/CCITT-FALSE：poly <code>0x1021</code>、init <code>0xFFFF</code>、refin=false、refout=false、xorout=0，校验值 <code>123456789</code> → <code>0x29B1</code>。若协议方要求 CRC-16/MODBUS（poly <code>0xA001</code> 反射、init <code>0xFFFF</code>），校验值会变成 <code>0x4B37</code>，两端必须同时切换。CRC 的覆盖范围同样要写死：是从 version 开始，还是从 type 开始；是否包含 length；是否包含转义后的字节；CRC 自身按大端还是小端放。本文选择“未转义的 version..payload + CRC 小端放末尾”，因为最便于“先按语义组装、再整体转义”的实现。</p><p>版本协商要避免“发出去才发现对端不懂”。推荐在正式数据前做一次握手：主机发 <code>HELLO</code>（携带支持的版本范围或位图），设备回 <code>HELLO_ACK</code>（选定版本与最大 payload），双方确认后才发送采样帧；校验失败或超时时回退到默认版本并明确记录。帧内的 <code>version</code> 字段用于快速拒绝，解析器按版本分派 payload 解释器：v1 期待 8 字节（4×int16），v2 期待 12 字节（4 字节时间戳 + 4×int16），长度不符就计 <code>length_errors</code>，而不是“能解多少解多少”。对于未知类型，可保留但不崩溃；对于未知版本，必须明确返回错误，不能静默按 v1 解释。</p><p>向前兼容的常见做法是 TLV 扩展：基础字段固定，可选字段用 tag+length+value 追加，旧端忽略不认识的 tag；或者保留 flags 位与保留字段。无论哪种，长度与最大尺寸要设上限，嵌套 TLV 要有深度限制；版本升级时对旧端做“降级能力”评估：新端是否必须发新字段、旧端收到后会不会挂。对于安全敏感的命令，版本协商还要考虑降级攻击与重放：命令带随机数/计数器与超时，不要仅凭“旧版本兼容”就放宽校验。协议文档应为每个版本给出字段表、黄金向量与错误码，升级时把旧向量继续跑一遍。</p><p>CRC 只能发现传输错误，不能防篡改。若协议走不可信网络，需要消息认证（如 HMAC）与重放保护；CRC 用于串口/现场总线的噪声检测足够，但不能替代加密与身份认证。二进制协议的另一个边界是“长度字段必须与真实缓冲区大小一致”：解析器不要相信对端给的 <code>len</code> 去 <code>malloc</code> 或 <code>resize</code> 一个巨大缓冲，应先检查上限与当前剩余长度，再分配或直接切片；否则一个 <code>len=65535</code> 的恶意帧就能让 MCU/上位机崩溃。</p><h2 id="可单元测试的编解码器写法" tabindex="-1">可单元测试的编解码器写法 <a class="header-anchor" href="#可单元测试的编解码器写法" aria-label="Permalink to &quot;可单元测试的编解码器写法&quot;">​</a></h2><p>把协议逻辑写成“纯函数 + 状态机”是提升可测试性的关键：编码器输入结构体、输出字节数组；解码器输入字节块、输出帧列表与错误计数；不碰串口、不碰界面、不依赖全局状态。这样就能直接写单元测试：给定一帧字节，断言解析结果；给定半包/噪声/坏 CRC，断言错误计数；给定随机输入，断言不会抛异常、不会越界、不会无限循环。把“能解析正常帧”当成唯一测试，是协议升级后最先出事故的原因。</p><p>测试矩阵至少包含七类：黄金向量（固定字节与期望字段）、边界值（0、−1、−32768、32767）、转义覆盖（payload 里含 0x7E/0x7D）、分块遍历（在每一个切分点把流拆成两段，以及 1 字节一喂）、坏帧与重同步（错 CRC、错长度、错版本、非法转义、噪声、半包截断）、随机往返（随机字段与随机分块，验证编码后能解回）、fuzz（随机字节流不崩溃、不卡死、内存有界）。属性测试的价值在于覆盖“人想不到的字节组合”，尤其是转义与长度同时出错的情形。</p><div class="table-wrap"><table class="data"><caption>表 3 · 编解码器测试矩阵（条件：Python 参考实现与 Qt 实现共用同一组向量）</caption><thead><tr><th>测试</th><th>输入</th><th>期望</th><th>主要捕捉</th></tr></thead><tbody><tr><td>CRC 自检</td><td>ASCII <code>123456789</code></td><td><code>0x29B1</code></td><td>多项式/初值/反射写错</td></tr><tr><td>黄金向量</td><td>v1 seq=7，值 1000/500/−1000/300</td><td>固定 wire 字节与解码值</td><td>字段顺序、字节序、CRC 覆盖范围</td></tr><tr><td>转义</td><td>payload 含 <code>0x7E</code>、<code>0x7D</code>；可选全字节遍历</td><td>转义后解码回原值</td><td>CRC 算在转义前还是后、漏转义</td></tr><tr><td>分块</td><td>每一处两段切分 + 1 字节一喂</td><td>帧序列与整段一致</td><td>状态/转义跨块丢失</td></tr><tr><td>错误重同步</td><td>坏 CRC、错版本、错长度、非法转义、噪声、截断</td><td>正确计数，后续有效帧仍解出</td><td>错误后卡死、错位、丢后续帧</td></tr><tr><td>随机往返</td><td>20 000 帧随机 version/seq/values/分块</td><td>全部解回且字段相等</td><td>边界值、长度、回绕</td></tr><tr><td>随机字节 fuzz</td><td>任意字节流（含大量 0x7E/0x7D）</td><td>不崩溃、不越界、内存有界</td><td>状态机死循环与缓冲膨胀</td></tr></tbody></table></div><h2 id="失效反例-crc-对了但数据错了" tabindex="-1">失效反例：CRC 对了但数据错了 <a class="header-anchor" href="#失效反例-crc-对了但数据错了" aria-label="Permalink to &quot;失效反例：CRC 对了但数据错了&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：帧校验通过，温度却跳到 −6141</div><p><strong>现象：</strong>CRC 成功率接近 100%，但约一半通道值明显错误；码值 1000 被读成 −6141，−1000 被读成 6396；波形整体“镜像”且不连续。换线、换波特率都不改变。</p><p><strong>根因：</strong>发送端按小端发送 <code>1000 → E8 03</code>、<code>−1000 → 18 FC</code>，接收端按大端读成 <code>0xE803 = −6141</code> 与 <code>0x18FC = 6396</code>（有符号截断后的表现）。CRC 对原始字节仍正确，所以校验不会报错；协议两端对“字节序”没有写成同一句话。</p><p><strong>验证：</strong>用黄金向量 <code>E8 03 F4 01 18 FC 2C 01</code> 分别按小端与大端解码，对比输出；在代码里搜索所有 <code>&lt;&lt; 8</code>、<code>&gt;&gt; 8</code>、<code>reinterpret_cast</code>、<code>QDataStream</code>；让发送端故意发 <code>00 80</code>（−32768）与 <code>FF FF</code>（−1）确认边界。</p><p><strong>对策：</strong>把字节序写进协议字段表；接收端统一用 <code>readLe16()</code>/<code>qFromLittleEndian</code>；发送与接收各写一份同向量单元测试；跨平台/跨语言时再跑一次互操作测试；浮点字段另行约定 IEEE-754 与 NaN。</p></div><p>另一类“校验对了但帧坏了”是 CRC 覆盖范围错位。例如发送端先转义再对转义后的字节算 CRC，接收端解转义后再算 CRC；当 payload 不含 <code>0x7E</code>/<code>0x7D</code> 时两边一致，一旦包含就失败，表现为“偶发 CRC 错误”。验证方式是构造含 <code>0x7E</code>/<code>0x7D</code> 的 payload 做回归；修复是把“先算 CRC、后转义”的顺序写进两端实现与协议文档，并在黄金向量里放一帧含转义的样本。还有一种更隐蔽：长度字段统计的是“转义前”还是“转义后”的字节数，导致解码器总长度对不上；同样要用含转义的黄金帧固定语义。</p><h2 id="可运行-demo-编码、流式解码与属性测试" tabindex="-1">可运行 Demo：编码、流式解码与属性测试 <a class="header-anchor" href="#可运行-demo-编码、流式解码与属性测试" aria-label="Permalink to &quot;可运行 Demo：编码、流式解码与属性测试&quot;">​</a></h2><p><strong>场景：</strong>一段完整、可复现的 Python 参考实现：编码 v1/v2 帧、按字节推进的解码器、噪声与坏帧混合流、全部两段切分点、1 字节一喂、20 000 次随机往返。它不依赖第三方库，本机已实际运行；上面的 Qt 代码与之使用同一套字段与 CRC 参数。</p><pre><code>&quot;&quot;&quot;Escaped binary frame codec: encoder, incremental decoder, resync + property tests.&quot;&quot;&quot;
import random, struct

SOF, ESC, XOR = 0x7E, 0x7D, 0x20
MAX_PAYLOAD = 1024
MAX_CONTENT = 6 + MAX_PAYLOAD + 2

def crc16_ccitt_false(data: bytes) -&gt; int:
    crc = 0xFFFF
    for b in data:
        crc ^= b &lt;&lt; 8
        for _ in range(8):
            crc = ((crc &lt;&lt; 1) ^ 0x1021) &amp; 0xFFFF if crc &amp; 0x8000 else (crc &lt;&lt; 1) &amp; 0xFFFF
    return crc

def escape(raw: bytes) -&gt; bytes:
    out = bytearray()
    for b in raw:
        if b in (SOF, ESC):
            out += bytes([ESC, b ^ XOR])
        else:
            out.append(b)
    return bytes(out)

def encode(ver, typ, seq, payload, bad_crc=False):
    body = bytes([ver, typ]) + seq.to_bytes(2, &quot;little&quot;) + len(payload).to_bytes(2, &quot;little&quot;) + payload
    c = crc16_ccitt_false(body)
    if bad_crc:
        c ^= 0xFFFF
    return bytes([SOF]) + escape(body + c.to_bytes(2, &quot;little&quot;)) + bytes([SOF])

class Decoder:
    def __init__(self):
        self.in_frame = self.esc = False
        self.buf = bytearray()
        self.frames = []
        self.stats = {&quot;crc_errors&quot;: 0, &quot;bad_escape&quot;: 0, &quot;version_errors&quot;: 0,
                      &quot;length_errors&quot;: 0, &quot;oversize&quot;: 0, &quot;skipped&quot;: 0}

    def feed(self, data: bytes):
        for byte in data:
            if not self.in_frame:
                if byte == SOF:
                    self.in_frame = True; self.esc = False; self.buf.clear()
                else:
                    self.stats[&quot;skipped&quot;] += 1
                continue
            if self.esc:
                if byte == (SOF ^ XOR): self.buf.append(SOF)
                elif byte == (ESC ^ XOR): self.buf.append(ESC)
                else:
                    self.stats[&quot;bad_escape&quot;] += 1
                    self.in_frame = False; self.buf.clear()
                self.esc = False; continue
            if byte == SOF:
                if not self.buf:              # idle or repeated delimiter: keep hunting
                    self.esc = False; continue
                self.in_frame = False
                self._finish(bytes(self.buf))
                self.buf.clear(); continue
            if byte == ESC:
                self.esc = True; continue
            self.buf.append(byte)
            if len(self.buf) &gt; MAX_CONTENT:
                self.stats[&quot;oversize&quot;] += 1
                self.in_frame = False; self.buf.clear()

    def _finish(self, content):
        if len(content) &lt; 8:
            self.stats[&quot;length_errors&quot;] += 1; return
        ver, typ = content[0], content[1]
        seq = int.from_bytes(content[2:4], &quot;little&quot;)
        n = int.from_bytes(content[4:6], &quot;little&quot;)
        if n &gt; MAX_PAYLOAD or len(content) != 8 + n:
            self.stats[&quot;length_errors&quot;] += 1; return
        if crc16_ccitt_false(content[:-2]) != int.from_bytes(content[-2:], &quot;little&quot;):
            self.stats[&quot;crc_errors&quot;] += 1; return
        payload = content[6:6 + n]
        if ver == 1 and n == 8:
            vals = struct.unpack(&quot;&lt;4h&quot;, payload)
        elif ver == 2 and n == 12:
            ts = int.from_bytes(payload[:4], &quot;little&quot;)
            vals = struct.unpack(&quot;&lt;4h&quot;, payload[4:])
            self.last_ts = ts
        elif ver in (1, 2):
            self.stats[&quot;length_errors&quot;] += 1; return
        else:
            self.stats[&quot;version_errors&quot;] += 1; return
        self.frames.append((ver, typ, seq, vals))

def payload_v1(values): return struct.pack(&quot;&lt;4h&quot;, *values)
def payload_v2(values, ts=123456): return ts.to_bytes(4, &quot;little&quot;) + struct.pack(&quot;&lt;4h&quot;, *values)

print(&quot;crc16(&#39;123456789&#39;) =&quot;, hex(crc16_ccitt_false(b&quot;123456789&quot;)))
f1 = encode(1, 0x10, 7, payload_v1((1000, 500, -1000, 300)))
f2 = encode(2, 0x10, 8, payload_v2((1010, 505, -990, 310)))
print(&quot;wire v1 seq=7:&quot;, f1.hex(&quot; &quot;).upper())
d = Decoder(); d.feed(f1)
print(&quot;decoded:&quot;, d.frames[0])

noise = b&quot;\\x00\\x11noise&quot;
f_bad_crc = encode(1, 0x10, 9, payload_v1((1, 2, 3, 4)), bad_crc=True)
bad_escape = bytes([SOF, 0x01, 0x10, ESC, 0x00, SOF])
unknown = encode(3, 0x10, 10, payload_v1((1, 2, 3, 4)))
body = bytes([1, 0x10]) + (10).to_bytes(2, &quot;little&quot;) + struct.pack(&quot;&lt;4h&quot;, 1, 2, 3, 4) + b&quot;\\xAA\\xBB&quot;
bad_len = bytes([SOF]) + escape(body + crc16_ccitt_false(body).to_bytes(2, &quot;little&quot;)) + bytes([SOF])
f3 = encode(1, 0x10, 11, payload_v1((-1, -32768, 32767, 0)))
stream = noise + f1 + f2 + f_bad_crc + bad_escape + unknown + bad_len + f3 + f1[:12]
d = Decoder(); d.feed(stream)
print(&quot;stream: frames=&quot;, len(d.frames), &quot;seqs=&quot;, [f[2] for f in d.frames],
      &quot;stats=&quot;, d.stats, &quot;leftover=&quot;, len(d.buf))
print(&quot;edge values:&quot;, d.frames[-1][3])

base = Decoder(); base.feed(f1 + f2 + f3)
ok = True
for cut in range(len(f1 + f2 + f3) + 1):
    x = Decoder(); x.feed((f1 + f2 + f3)[:cut]); x.feed((f1 + f2 + f3)[cut:])
    ok &amp;= x.frames == base.frames
x = Decoder()
for b in f1 + f2 + f3: x.feed(bytes([b]))
print(&quot;split points:&quot;, len(f1 + f2 + f3) + 1, &quot;all identical:&quot;, ok,
      &quot;| byte-at-a-time identical:&quot;, x.frames == base.frames)

rng = random.Random(20261224); failures = 0
for i in range(20000):
    ver = rng.choice((1, 2))
    seq = rng.randrange(65536)
    vals = tuple(rng.randrange(-32768, 32768) for _ in range(4))
    payload = payload_v1(vals) if ver == 1 else payload_v2(vals, rng.randrange(2**32))
    typ = rng.choice((0x10, 0x11, 0x20)); wire = encode(ver, typ, seq, payload)
    x = Decoder(); pos = 0
    while pos &lt; len(wire):
        step = rng.choice((1, 2, 3, 7, 64))
        x.feed(wire[pos:pos + step]); pos += step
    if not x.frames or x.frames[0][0:3] != (ver, typ, seq) or x.frames[0][3] != vals:
        failures += 1
print(&quot;random roundtrips: 20000, failures=&quot;, failures)
</code></pre><p><strong>运行：</strong><code>python codec_demo.py</code>。下面是在本机 Python 3.12 上的实际输出（已执行）：</p><pre><code>crc16(&#39;123456789&#39;) = 0x29b1
wire v1 seq=7: 7E 01 10 07 00 08 00 E8 03 F4 01 18 FC 2C 01 6F 56 7E
decoded: (1, 16, 7, (1000, 500, -1000, 300))
stream: frames= 3 seqs= [7, 8, 11] stats= {&#39;crc_errors&#39;: 1, &#39;bad_escape&#39;: 1, &#39;version_errors&#39;: 1, &#39;length_errors&#39;: 1, &#39;oversize&#39;: 0, &#39;skipped&#39;: 7} leftover= 11
edge values: (-1, -32768, 32767, 0)
split points: 59 all identical: True | byte-at-a-time identical: True
random roundtrips: 20000, failures= 0
</code></pre><p><strong>怎么读输出：</strong>CRC 自检得到标准值；<code>wire v1 seq=7</code> 这帧与文首真值一致（<code>6F 56</code> 即 CRC <code>0x566F</code>）；混合流里噪声 7 字节被跳过，坏 CRC、非法转义、未知版本、错长度各计 1 次，仍正确解出 seq 7、8、11 三帧，尾部截断帧留下 11 字节内容未完成（<code>leftover=11</code>）；<code>(-1, -32768, 32767, 0)</code> 边界值正确；59 个两段切分点与 1 字节一喂的结果都与整段一致；20 000 次随机往返零失败。特别说明：本 Demo 最初把“连续两个 <code>0x7E</code>”当作空帧，导致非法转义后的下一帧被多吞一帧（只解出 2 帧）；改成“空内容时保持找帧头状态”后才得到 3 帧——这正是状态机边界需要测试的例子。</p><p><strong>C++/Qt 参考实现（节选）：</strong>与 Python 同字段、同 CRC、同状态语义；本机没有 Qt 工具链，未编译，落地时请按 Qt 6.8 核对头文件与 API。</p><pre><code>// FrameCodec.h — Qt 6.8 / C++17（本机无 Qt 工具链，未编译）
struct Frame { quint8 ver = 1; quint8 type = 0x10; quint16 seq = 0; QByteArray payload; };
static constexpr int kMaxPayload = 1024;
static constexpr int kMaxContent = 6 + kMaxPayload + 2;

static quint16 crc16CcittFalse(const QByteArray &amp;data)
{
    quint16 crc = 0xFFFF;
    for (char ch : data) {
        crc ^= quint16(quint8(ch)) &lt;&lt; 8;
        for (int i = 0; i &lt; 8; ++i)
            crc = (crc &amp; 0x8000) ? quint16((crc &lt;&lt; 1) ^ 0x1021) : quint16(crc &lt;&lt; 1);
    }
    return crc;
}

static void appendEscaped(QByteArray &amp;out, const QByteArray &amp;raw)
{
    for (char ch : raw) {
        const quint8 b = quint8(ch);
        if (b == 0x7E || b == 0x7D) { out.append(char(0x7D)); out.append(char(b ^ 0x20)); }
        else out.append(char(b));
    }
}

QByteArray encodeFrame(const Frame &amp;f)
{
    QByteArray body;
    body.append(char(f.ver)); body.append(char(f.type));
    body.append(char(f.seq &amp; 0xFF)); body.append(char((f.seq &gt;&gt; 8) &amp; 0xFF));
    const quint16 n = quint16(f.payload.size());
    body.append(char(n &amp; 0xFF)); body.append(char((n &gt;&gt; 8) &amp; 0xFF));
    body.append(f.payload);
    const quint16 c = crc16CcittFalse(body);
    body.append(char(c &amp; 0xFF)); body.append(char((c &gt;&gt; 8) &amp; 0xFF));
    QByteArray wire; wire.append(char(0x7E));
    appendEscaped(wire, body);
    wire.append(char(0x7E));
    return wire;
}

class FrameDecoder
{
public:
    QVector&lt;Frame&gt; feed(const QByteArray &amp;bytes)
    {
        for (char ch : bytes) {
            const quint8 b = quint8(ch);
            if (!m_in) {
                if (b == 0x7E) { m_in = true; m_esc = false; m_buf.clear(); }
                continue;
            }
            if (m_esc) {
                if (b == 0x5E) m_buf.append(char(0x7E));
                else if (b == 0x5D) m_buf.append(char(0x7D));
                else { ++m_errors; m_in = false; }
                m_esc = false; continue;
            }
            if (b == 0x7E) {
                if (m_buf.isEmpty()) continue;          // idle / repeated delimiter
                m_in = false;
                Frame f;
                if (parse(m_buf, &amp;f)) m_frames.append(f);
                m_buf.clear(); continue;
            }
            if (b == 0x7D) { m_esc = true; continue; }
            m_buf.append(char(b));
            if (m_buf.size() &gt; kMaxContent) { ++m_errors; m_in = false; m_buf.clear(); }
        }
        QVector&lt;Frame&gt; out = m_frames;
        m_frames.clear();
        return out;
    }
    int errors() const { return m_errors; }
private:
    bool parse(const QByteArray &amp;c, Frame *f)
    {
        if (c.size() &lt; 8) { ++m_errors; return false; }
        const quint16 n = quint16(quint8(c[4])) | (quint16(quint8(c[5])) &lt;&lt; 8);
        if (n &gt; kMaxPayload || c.size() != 8 + n) { ++m_errors; return false; }
        const int last = int(c.size()) - 2;
        const quint16 got = quint16(quint8(c[last])) | (quint16(quint8(c[last + 1])) &lt;&lt; 8);
        if (crc16CcittFalse(c.left(last)) != got) { ++m_errors; return false; }
        f-&gt;ver = quint8(c[0]); f-&gt;type = quint8(c[1]);
        f-&gt;seq = quint16(quint8(c[2])) | (quint16(quint8(c[3])) &lt;&lt; 8);
        f-&gt;payload = c.mid(6, n);
        return true;
    }
    bool m_in = false, m_esc = false;
    QByteArray m_buf;
    QVector&lt;Frame&gt; m_frames;
    int m_errors = 0;
};

static qint16 le16(const QByteArray &amp;b, int i)
{
    return qint16(quint16(quint8(b[i])) | (quint16(quint8(b[i + 1])) &lt;&lt; 8));
}
static bool decodeSamples(const Frame &amp;f, QVector&lt;qint16&gt; &amp;out)
{
    if (f.ver == 1 &amp;&amp; f.payload.size() == 8) {
        out.resize(4); for (int c = 0; c &lt; 4; ++c) out[c] = le16(f.payload, 2 * c);
        return true;
    }
    if (f.ver == 2 &amp;&amp; f.payload.size() == 12) {
        out.resize(4); for (int c = 0; c &lt; 4; ++c) out[c] = le16(f.payload, 4 + 2 * c);
        return true;
    }
    return false;
}
</code></pre><p><strong>Qt 单元测试思路：</strong>用 Qt Test 的 <code>QTest::addColumn&lt;QByteArray&gt;(&quot;wire&quot;)</code> 与 <code>QTest::addColumn&lt;QVector&lt;qint16&gt;&gt;(&quot;values&quot;)</code> 做数据驱动，把 Python 输出的黄金 wire 与数值直接作为向量；再加一个“逐切分点”测试：对每条 wire 在 0..size 每个位置拆成两段调用 <code>feed()</code>，断言结果相同；最后加一个随机字节 fuzz（固定种子）断言不崩、错误计数有限、帧数不超过字节数。测试在 Debug/ASan 与 Release 下都跑，防止“只在优化后越界”。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>帧定义：</strong>定界方式（0x7E 转义或魔数+长度）、字段偏移、长度范围、最大 payload、字节序、CRC 五元组与覆盖范围全部成文。</li><li><strong>黄金向量：</strong>至少一帧普通值、一帧含 0x7E/0x7D、一帧边界值（−1、−32768、32767）、一帧 v2 带时间戳；两端共用。</li><li><strong>编码顺序：</strong>先对语义字节算 CRC，再附加 CRC，再整体转义/定界；或明确相反顺序，两端一致；长度字段的计数口径明确。</li><li><strong>字节序：</strong>所有多字节字段显式 LE/BE；不用 <code>reinterpret_cast</code> 读未对齐内存；浮点按位 memcpy/bit_cast 并约定 NaN。</li><li><strong>状态机：</strong>找帧头/收集/转义三态齐全；转义跨块保持；空帧与重复分隔符不误报；半包等待，不清空；缓冲有上限。</li><li><strong>错误分类：</strong>CRC、长度、版本、非法转义、超长、跳过字节分别计数；错误后仍能解出后续帧；未知类型/版本不崩溃。</li><li><strong>版本：</strong>握手协商支持的版本与最大负载；帧内版本分派严格；未知版本返回明确错误；TLV 扩展有 tag、长度与深度上限。</li><li><strong>单元测试：</strong>黄金向量、边界值、转义、全部切分点、1 字节一喂、坏帧重同步、随机往返、随机 fuzz 全部自动化；CI 中固定随机种子。</li><li><strong>资源安全：</strong>不按对端 len 直接巨量分配；先在已接收缓冲内检查；循环次数与缓冲大小有界；解析超时/无进展检测。</li><li><strong>跨端验证：</strong>MCU 与上位机各跑一次同一向量；条件允许时用串口回环/虚拟串口做真实字节流回归；升级协议时旧向量不删。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/03-communication/protocol-design.html">设备协议设计</a>：分帧、事务、超时、幂等与版本兼容的整体框架。</li><li><a href="/host/03-communication/serial-debugger-demo.html">Qt 串口调试器 Demo</a>：把帧解析接到串口与波形显示。</li><li><a href="/host/03-communication/websocket-realtime.html">WebSocket 与实时推送</a>：序号、epoch 与断点补偿。</li><li><a href="/host/04-data/data-export-import.html">CSV/Excel 与数据导出</a>：解析结果落盘时的编码与事务性。</li><li><a href="/host/04-data/">返回数据、线程与性能</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>IETF, <em>RFC 1662: PPP in HDLC-like Framing</em>（标准文档，A）：0x7E 定界、0x7D 转义、转义字节与 FCS 覆盖范围的经典定义，本文转义机制与之同源。<a href="https://www.rfc-editor.org/rfc/rfc1662" target="_blank" rel="noopener">rfc-editor.org</a></li><li>RevEng, <em>CRC Catalogue: CRC-16/CCITT-FALSE 与 CRC-16/MODBUS</em>（公开校验目录，B）：参数五元组与校验值 <code>0x29B1</code>、<code>0x4B37</code>。<a href="https://reveng.sourceforge.io/crc-catalogue/16.htm" target="_blank" rel="noopener">reveng.sourceforge.io</a></li><li>Qt Group, <em>QDataStream Class</em> 与 <em>QtEndian</em>（Qt 6 官方文档，A）：默认大端字节序、<code>setByteOrder</code>、<code>setVersion</code>、<code>qFromLittleEndian</code>/<code>qToLittleEndian</code> 的语义。<a href="https://doc.qt.io/qt-6/qdatastream.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QByteArray Class</em>（Qt 6 官方文档，A）：<code>append</code>、<code>mid</code>、<code>left</code>、<code>indexOf</code> 与隐式共享行为；解析器切片时注意生命周期与拷贝成本。<a href="https://doc.qt.io/qt-6/qbytearray.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Python Software Foundation, <em>struct — Interpret bytes as packed binary data</em>（官方文档，A）：<code>&lt;4h</code> 等格式字符、字节序前缀与对齐规则；本文参考实现使用它打包样本。<a href="https://docs.python.org/3/library/struct.html" target="_blank" rel="noopener">docs.python.org</a></li><li>Modbus Organization, <em>MODBUS over Serial Line Specification and Implementation Guide</em>（协议规范，B）：RTU 帧间隔与 CRC-16 参数，作为“另一种常见选择”的对照。<a href="https://modbus.org/docs/Modbus_over_serial_line_V1_02.pdf" target="_blank" rel="noopener">modbus.org</a></li><li>Qt Group, <em>QTest Namespace</em>（Qt 6 官方文档，A）：数据驱动测试、<code>QTest::addColumn</code>/<code>newRow</code> 与断言宏，用于承载本文测试矩阵。<a href="https://doc.qt.io/qt-6/qtest.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验（D）：整套帧格式、黄金向量、Python 输出与“只解出 2 帧后修复为 3 帧”的迭代来自本机实际编写与运行；Qt 代码未在本机编译。截至 2026-12，以 RFC 1662、CRC 目录与 Qt 6.8 官方文档为准。</li></ol>`,47)])])}const q=e(a,[["render",r]]);export{f as __pageData,q as default};
