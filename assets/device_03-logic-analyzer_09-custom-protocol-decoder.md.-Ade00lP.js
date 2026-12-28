import{_ as n,o as e,c as o,a6 as a}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"自定义协议解码器：重同步、变长帧与校验误码定位","description":"面向私有串行协议，从采样、位定时、同步字、长度字段、CRC 到重同步，讲清解码状态机与误码验收，附可运行 Python 解码器与错误注入 Demo。","frontmatter":{"title":"自定义协议解码器：重同步、变长帧与校验误码定位","description":"面向私有串行协议，从采样、位定时、同步字、长度字段、CRC 到重同步，讲清解码状态机与误码验收，附可运行 Python 解码器与错误注入 Demo。","outline":[2,3]},"headers":[],"relativePath":"device/03-logic-analyzer/09-custom-protocol-decoder.md","filePath":"device/03-logic-analyzer/09-custom-protocol-decoder.md","lastUpdated":1798321525000}'),d={name:"device/03-logic-analyzer/09-custom-protocol-decoder.md"};function i(r,t,l,s,c,p){return e(),o("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">设备 · 03 逻辑分析仪 · 自定义协议解码</div><h1>自定义协议解码器：重同步、变长帧与校验误码定位</h1><p class="doc-lead"> 逻辑分析仪自带 I²C、SPI、UART 解码器，但面对板内私有协议往往只能看到 0/1；工程师只好拿 CSV 手工数位，遇到坏帧就整段丢弃。写一个可靠的自定义解码器，难点不在把位拼成字节，而在面对毛刺、长度非法、CRC 失败、截断与波特率偏差时还能重同步，并明确告诉用户“哪里错了、从哪个字节开始错”。本文以一个构造的 CSK-8 异步帧协议为例，从协议契约、采样、CRC 与状态机讲到错误注入与验收。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-LA-09</span><span class="chip">维度：03 · 逻辑分析仪</span><span class="chip tone-brand">对象：私有串行协议 / 离线解码 / 误码定位</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住：解码器要“宁可报错，不可静默错位”</div><p>一个“解码器”最容易犯的错，不是算错 CRC，而是在校验失败后悄悄跳过一帧、继续往后解，把后面的数据错位地交出去。可靠的自定义解码器必须保留错误事件（字节偏移、错误类型、长度）、区分“帧坏”与“帧被截断”，并在重同步后说明“从哪里重新开始”。对偶发毛刺，先要求位层能识别；对长度与 CRC 失败，要在帧层给出可审计的记录，而不是只返回一个空的 payload 列表。</p></div><p> 构造案例：一块传感器板每帧以 0xA5 开头，后跟 1 字节长度、0–32 字节负载与 1 字节 CRC-8。工程师先用 UART 解码看字节，再按“A5 + 长度 + 数据 + CRC”硬解析；噪声把长度字节打坏后，脚本按错误长度吞掉后面两帧，日志却“没有错误”。把解码器改成带错误事件与重同步的状态机后，问题立刻定位到某段排线：错误集中在同一批帧的同一字节位置，产线也不再把它误判成“偶发业务丢包”。 </p><p> 自定义协议没有“标准答案”，但解码器有可验收的契约：输入是什么、位怎么定时、帧怎么定界、校验覆盖哪些字段、出错后如何恢复、输出哪些诊断。本文先用一份显式协议定义把边界写死，再写解码状态机与错误注入测试；所有例子都可映射到逻辑分析仪导出的采样序列。已有章节中的 I²C/SPI/UART 解码请见 <a href="/device/03-logic-analyzer/04-protocol-decode-demo.html">协议解码 Demo</a>，采样率、阈值与存储的基础见 <a href="/device/03-logic-analyzer/01-architecture-sampling.html">架构、采样与存储</a>。 </p><h2 id="先把协议契约写清楚-csk-8-的定义" tabindex="-1">先把协议契约写清楚：CSK-8 的定义 <a class="header-anchor" href="#先把协议契约写清楚-csk-8-的定义" aria-label="Permalink to &quot;先把协议契约写清楚：CSK-8 的定义&quot;">​</a></h2><p> 为了讨论具体实现，本文构造一个简单的异步串行协议 CSK-8（非任何真实标准）：物理层为单端 3.3 V，空闲高；每字节 1 个起始位（0）、8 个数据位（LSB 先发）、1 个停止位（1），无校验，100 kbaud；逻辑分析仪以 2 MS/s 采样，即每比特 20 个样本。帧格式：<code>0xA5</code> 同步字、1 字节 LEN（1–32）、LEN 字节 payload、1 字节 CRC-8（多项式 0x07、初值 0x00、不取反，覆盖同步字、长度与 payload）；帧间至少空闲 2 字节，超时按 5 个字节时间计。同步字与长度都参与 CRC，这一点对“CRC 覆盖范围”错误很关键。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 自定义协议各层要定义什么，以及逻辑分析仪/解码器各自负责的部分（CSK-8 为构造示例）</caption><thead><tr><th>层</th><th>必须写清的契约</th><th>逻辑分析仪设置</th><th>解码器职责</th></tr></thead><tbody><tr><td>物理 / 阈值</td><td>电平、空闲极性、上升/下降时间、噪声裕量</td><td>阈值、耦合、探头、地线；采样率 ≥10× 波特率</td><td>只接收 0/1 样本；标记低置信度边沿</td></tr><tr><td>位 / 字节</td><td>起始/停止位、位序、每字节位数、波特率容差</td><td>定时采样；毛刺与最小脉宽检查</td><td>起始沿检测、中位采样、停止位检查；记录位错误</td></tr><tr><td>帧 / 定界</td><td>同步字、长度字段、最大长度、帧间空闲/超时</td><td>触发（同步字/长度/错误）、预触发、分段捕获</td><td>搜索同步、读长度、缓冲整帧；区分截断与坏帧</td></tr><tr><td>校验 / 语义</td><td>CRC 参数与覆盖范围、字节序、校验和、保留位</td><td>导出 CSV/VCD，保留原始时间戳</td><td>校验 CRC；失败时报告偏移与长度；不静默丢帧</td></tr></tbody></table></div><p> 写契约时，必须把“容易各说各话”的字段钉死：同步字是单字节还是双字节、长度字段是否包含自身与 CRC、payload 定长还是变长、多字节字节序、CRC 是否覆盖同步字/长度、初值与取反、空闲对应 0 还是 1、起止位电平。任何一项有歧义，后续都会表现为“解码器不行”或“设备偶发错包”。建议把契约写成 1 页表格，附 3–5 个已知好帧的十六进制与波形作为黄金向量；没有黄金向量，解码器的正确性无从验收。 </p><h2 id="从样本到字节-起始沿、中位采样与位序" tabindex="-1">从样本到字节：起始沿、中位采样与位序 <a class="header-anchor" href="#从样本到字节-起始沿、中位采样与位序" aria-label="Permalink to &quot;从样本到字节：起始沿、中位采样与位序&quot;">​</a></h2><p> 异步字节的还原依赖起始沿与中位采样。接收器在空闲高电平上等待下降沿，把它当作起始位；在起始位中点确认仍为低，然后按位时间在每位的 50% 处采样 8 个数据位，最后在停止位中点检查高电平。若停止位不是高，说明起始沿是毛刺、波特率偏差过大或帧被截断，应放弃这一字节并回到搜索状态。用 20 个样本/bit 时，采样点距位中心有 ±10 个样本的余量；理论上 8N1 的最后一个采样点在起始沿后 9.5 位，若收发双方时钟偏差 <code>e</code>，漂移为 <code>9.5e</code>，要小于半个位，故理论上界约 ±5%；加上起始沿量化与边沿抖动，工程上应把总偏差控制在 ±2%–3% 以内。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 自定义解码器最常见的语义错误（症状与核对项；CSK-8 示例：LSB first、CRC-8/0x07 覆盖同步字+长度+payload）</caption><thead><tr><th>错误</th><th>典型症状</th><th>核对方法</th></tr></thead><tbody><tr><td>位序搞反</td><td>所有字节看似“位反转”，如 0x10 解成 0x08；同步字永远找不到</td><td>用已知字节 0x55/0xAA 检查；确认 LSB first 还是 MSB first；区分“字节内位序”与“多字节字节序”</td></tr><tr><td>同步/长度偏移</td><td>偶发把 payload 里的 0xA5 当同步字；长度字段读错，后面全乱</td><td>明确长度字段位置与是否包含自身；长度上限；先校验长度再申请缓冲</td></tr><tr><td>CRC 覆盖范围错</td><td>好帧全报 CRC 错；只对 payload 算 CRC 时偶尔通过</td><td>逐字段扩展覆盖范围比对黄金向量；确认初值、多项式、取反、字节序</td></tr><tr><td>字节序 / 符号</td><td>数值相差 256 倍或符号相反；同一帧两字节对调</td><td>协议写明多字节值大小端；有符号数标明二补码；示例向量覆盖边界值</td></tr><tr><td>极性与空闲</td><td>起始位/停止位反；解码器只在高空闲下工作，换板失效</td><td>看空闲电平与起始沿方向；核对 Rx/Tx 交叉与反相器；用示波器确认</td></tr></tbody></table></div><p> 位层还有一个常见陷阱：把逻辑分析仪的 2 MS/s 当成“波特率 2 Mbaud”。对 100 kbaud，2 MS/s 是 20 样/bit；对 1 Mbaud，2 MS/s 只有 2 样/bit，中位采样就不可靠。采样率、位宽与容差三者要一起算：<code>spb = f_sample / baud</code>，spb 至少 8，建议 16–20；若波特率可能漂移，还要在软件里做位宽估计或滑动搜索。逻辑分析仪端尽量保存原始采样或足够细的边沿时间戳，以便离线重跑不同解码参数；若只导出已经过 UART 解码的字节，就把“解码器错误”和“解码器设置错误”混在一起了。 </p><h2 id="重同步与错误事件-坏帧之后怎么继续" tabindex="-1">重同步与错误事件：坏帧之后怎么继续 <a class="header-anchor" href="#重同步与错误事件-坏帧之后怎么继续" aria-label="Permalink to &quot;重同步与错误事件：坏帧之后怎么继续&quot;">​</a></h2><p> 帧层解析器从字节流中搜索同步字。找到同步字后，先检查缓冲里是否还有长度字节；长度不在 1–32 时，报告“长度非法”，从同步字的下一个字节继续搜索，而不是丢掉整段。长度合法则等待 <code>1+1+LEN+1</code> 个字节；若到流末尾仍不够，报告“截断”。完整帧收到后对 <code>同步字+长度+payload</code> 算 CRC-8，与末尾字节比较：通过则输出 payload 并前进整帧；失败则报告“坏 CRC”（带字节偏移与长度），并从同步字的下一个字节重新搜索。这样即使同步字出现在 payload 中，最多只会多一次“假同步 → 长度/CRC 失败 → 继续搜”的代价，不会整段失步。 </p><p> 重同步也有代价。若把“截断帧”与“下一帧”的数据连在一起，按长度字段硬取，就可能把下一帧的同步字吃进 payload，导致下一帧丢失；因此需要帧间空闲/超时信息：在逻辑分析仪的采样时间轴上，帧间空闲大于阈值即可判定“本帧已结束”，此时不必等长度字段填满。若只拿到一个字节流、没有时间信息，就应把“截断”留给解码器报告，而不是默默用后续字节补齐。另一个风险是假同步：噪声中出现单个 0xA5 的概率是 1/256，再乘上长度 1–32 的概率（32/256）与 CRC-8 通过的概率（1/256）。按每秒 1000 个噪声字节估算，误成帧速率约 <code>1000 × (1/256) × (32/256) × (1/256) ≈ 0.0019 帧/秒</code>，约 0.11 帧/分钟；对长时间记录并非可忽略，需靠长度上限、帧间空闲、CRC 与协议级序列号共同压低误判。 </p><p> 错误事件应该“带位置、带上下文、可统计”：至少包含字节偏移、采样时间、错误类型（badlen/badcrc/truncated/framing）、同步字位置、长度与已收字节数，并分别统计好帧、坏帧与重同步次数。解码器不应在第一个错误就停止：生产抓包往往只有一次机会，必须尽量恢复后续好帧，让工程师看到错误频次与集中位置。同时要防止“看起来正常”的假象：坏 CRC 帧绝不能当好帧输出；截断帧要标为不完整；错误事件必须进入统计，而不是只打日志。 </p><h2 id="可运行-demo-合成波形、crc-8-与重同步" tabindex="-1">可运行 Demo：合成波形、CRC-8 与重同步 <a class="header-anchor" href="#可运行-demo-合成波形、crc-8-与重同步" aria-label="Permalink to &quot;可运行 Demo：合成波形、CRC-8 与重同步&quot;">​</a></h2><p> 下面的 Python 脚本只用标准库，按 CSK-8 构造 3 个好帧、1 个长度非法帧、1 个坏 CRC 帧和 1 个末尾截断帧，在空闲里插入一个采样点宽的毛刺；随后从 20 样/bit 的采样序列中还原字节、逐帧解析并重同步，再扫描 ±8% 的波特率偏差与比较“不重同步、遇错即停”的对照。<strong>CSK-8 是本文构造的协议</strong>，不是任何真实标准；公开的 CRC-8/ATM 参数（0x07）仅为示例。运行环境为 Python 3.10+。 </p><pre><code>SPB = 20  # 每比特 20 个采样点；100 kbaud 对应 2 MS/s

def crc8(data):
    c = 0x00
    for b in data:
        c ^= b
        for _ in range(8):
            c = ((c &lt;&lt; 1) ^ 0x07) &amp; 0xFF if c &amp; 0x80 else (c &lt;&lt; 1) &amp; 0xFF
    return c

def build(payload):
    body = [0xA5, len(payload)] + list(payload)
    return body + [crc8(body)]

def to_samples(bs):
    out = [1] * SPB  # 空闲高
    for b in bs:
        out += [0] * SPB                       # start
        out += [(b &gt;&gt; k) &amp; 1 for k in range(8) for _ in range(SPB)]  # LSB first
        out += [1] * SPB                       # stop
    out += [1] * SPB
    return out

def bytes_from_samples(wave, spb=SPB, err=0.0):
    got, i, n = [], 0, len(wave)
    while i + int(10 * spb * (1 + err)) &lt; n:
        if wave[i] != 0 or (i &gt; 0 and wave[i - 1] != 1):
            i += 1
            continue
        mid = i + int(spb * (1 + err) * 0.5)
        if mid &gt;= n or wave[mid] != 0:
            i = max(i + 1, mid + 1)
            continue
        bits = []
        for k in range(8):
            idx = i + int(spb * (1 + err) * (1.5 + k))
            bits.append(wave[idx] if idx &lt; n else 1)
        stop = i + int(spb * (1 + err) * 9.5)
        if stop &gt;= n or wave[stop] != 1:
            i = stop + 1
            continue
        got.append(sum(b &lt;&lt; k for k, b in enumerate(bits)))
        i += int(9.5 * spb)
    return got

def parse(bs, maxlen=32):
    good, events, i = [], [], 0
    while i &lt; len(bs):
        if bs[i] != 0xA5:
            i += 1
            continue
        if i + 2 &gt; len(bs):
            events.append((&quot;truncated&quot;, i, None))
            break
        ln = bs[i + 1]
        if ln &lt; 1 or ln &gt; maxlen:
            events.append((&quot;badlen&quot;, i, ln))
            i += 1
            continue
        need = 1 + 1 + ln + 1
        if i + need &gt; len(bs):
            events.append((&quot;truncated&quot;, i, ln))
            break
        body = bs[i:i + 2 + ln]
        if crc8(body) == bs[i + 2 + ln]:
            good.append(bs[i + 2:i + 2 + ln])
            i += need
        else:
            events.append((&quot;badcrc&quot;, i, ln))
            i += 1
    return good, events

# 组帧：3 个好帧、1 个长度非法帧、1 个坏 CRC 帧、末尾 1 个截断帧
f1 = build([0x10, 0x20, 0x30])
f2 = build([0xDE, 0xAD])
f3 = build([0x01, 0x02, 0x03, 0x04])
bad_len = [0xA5, 0xFF, 0x11, 0x22, 0x33]
bad_crc = build([0x01, 0x02])
bad_crc[-2] ^= 0x80
truncated = [0xA5, 0x05, 0xAA, 0xBB]

wave, expected = [1] * SPB, []
for part in (f1, [0x00], bad_len, f2, bad_crc, f3, truncated):
    wave += to_samples(part)
    expected += part
    wave += [1] * 10
wave += [1] * 30 + [0] + [1] * 60   # 空闲里的 1 个采样点毛刺
got = bytes_from_samples(wave)
print(&quot;[1] 采样还原：期望字节数&quot;, len(expected), &quot;，还原字节数&quot;, len(got), &quot;，逐字节一致:&quot;, got == expected)

good, events = parse(got)
print(&quot;[2] 重同步解析：好帧&quot;, len(good), &quot;；有效 payload:&quot;, [&quot; &quot;.join(f&quot;{b:02X}&quot; for b in p) for p in good])
print(&quot;    错误事件:&quot;, [(e[0], &quot;字节偏移&quot;, e[1]) for e in events])
bad_len_seen = [e for e in events if e[0] == &quot;badlen&quot;]
bad_crc_seen = [e for e in events if e[0] == &quot;badcrc&quot;]
trunc_seen = [e for e in events if e[0] == &quot;truncated&quot;]
print(&quot;    长度非法&quot;, len(bad_len_seen), &quot;次；坏 CRC&quot;, len(bad_crc_seen), &quot;次；截断&quot;, len(trunc_seen), &quot;次&quot;)

def parse_no_resync(bs, maxlen=32):
    good, i = [], 0
    while i &lt; len(bs):
        if bs[i] != 0xA5:
            i += 1
            continue
        if i + 2 &gt; len(bs):
            break
        ln = bs[i + 1]
        if ln &lt; 1 or ln &gt; maxlen:
            break
        need = 2 + ln + 1
        if i + need &gt; len(bs):
            break
        body = bs[i:i + 2 + ln]
        if crc8(body) != bs[i + 2 + ln]:
            break
        good.append(bs[i + 2:i + 2 + ln])
        i += need
    return good
print(&quot;[3] 对照：遇错即停、不重同步时，好帧只有&quot;, len(parse_no_resync(got)), &quot;个&quot;)

def to_samples_scaled(bs, err):
    bits = []
    for b in bs:
        bits += [0] + [(b &gt;&gt; k) &amp; 1 for k in range(8)] + [1]
    n = len(bits) * SPB + 2 * SPB
    out = []
    for k in range(n):
        idx = int(k / SPB * (1 + err))
        out.append(bits[idx] if idx &lt; len(bits) else 1)
    return out

print(&quot;[4] 波特率偏差扫描（还原 f1 的 6 个字节）&quot;)
ok = []
for pct in range(-8, 9):
    e = pct / 100
    g = bytes_from_samples(to_samples_scaled(f1, e))
    if g == f1:
        ok.append(pct)
    print(f&quot;  偏差 {pct:+3d}% -&gt; {&#39;OK&#39; if g == f1 else &#39;失败&#39;} (得到 {len(g)} 字节)&quot;)
print(&quot;    通过范围:&quot;, ok[0], &quot;% 到&quot;, ok[-1], &quot;%&quot;)
</code></pre><pre><code>[1] 采样还原：期望字节数 33 ，还原字节数 33 ，逐字节一致: True
[2] 重同步解析：好帧 3 ；有效 payload: [&#39;10 20 30&#39;, &#39;DE AD&#39;, &#39;01 02 03 04&#39;]
    错误事件: [(&#39;badlen&#39;, &#39;字节偏移&#39;, 7), (&#39;badcrc&#39;, &#39;字节偏移&#39;, 17), (&#39;truncated&#39;, &#39;字节偏移&#39;, 29)]
    长度非法 1 次；坏 CRC 1 次；截断 1 次
[3] 对照：遇错即停、不重同步时，好帧只有 1 个
[4] 波特率偏差扫描（还原 f1 的 6 个字节）
  偏差  -8% -&gt; 失败 (得到 1 字节)
  偏差  -7% -&gt; 失败 (得到 1 字节)
  偏差  -6% -&gt; 失败 (得到 1 字节)
  偏差  -5% -&gt; 失败 (得到 5 字节)
  偏差  -4% -&gt; 失败 (得到 5 字节)
  偏差  -3% -&gt; OK (得到 6 字节)
  偏差  -2% -&gt; OK (得到 6 字节)
  偏差  -1% -&gt; OK (得到 6 字节)
  偏差  +0% -&gt; OK (得到 6 字节)
  偏差  +1% -&gt; OK (得到 6 字节)
  偏差  +2% -&gt; OK (得到 6 字节)
  偏差  +3% -&gt; OK (得到 6 字节)
  偏差  +4% -&gt; OK (得到 6 字节)
  偏差  +5% -&gt; 失败 (得到 3 字节)
  偏差  +6% -&gt; 失败 (得到 2 字节)
  偏差  +7% -&gt; 失败 (得到 2 字节)
  偏差  +8% -&gt; 失败 (得到 2 字节)
    通过范围: -3 % 到 4 %</code></pre><p> 输出给出四个结论。第一，1 个采样点宽的毛刺没有造成误码，33 个字节与期望逐字节一致，说明起始位中点确认与停止位检查有效。第二，重同步找回 3 个好帧，并精确定位长度非法（偏移 7）、坏 CRC（偏移 17）、末尾截断（偏移 29）；坏帧没有吃掉后面的好帧。第三，遇错即停的解析器只拿到第 1 个好帧，说明“报错后继续、按同步字重同步”是基本要求。第四，该 20 样/bit、中位采样的实现能容忍约 −3% 到 +4% 的波特率偏差；接近理论 ±5% 上界但更紧，因为采样量化与边沿对齐也占余量，实际系统应把偏差控制在 ±2%–3% 内。 </p><h2 id="失效反例与验收清单" tabindex="-1">失效反例与验收清单 <a class="header-anchor" href="#失效反例与验收清单" aria-label="Permalink to &quot;失效反例与验收清单&quot;">​</a></h2><p><strong>反例 A：错误后静默跳字节。</strong>某脚本在 CRC 失败后直接 <code>i += 2 + ln + 1</code>，把坏帧整段跳过。若长度字节本身被打坏（例如 LEN 从 0x08 变成 0x0A），跳过会多吞 2 个字节，后面好帧的同步字被吃掉，脚本却报告“0 错误、少 2 帧”。<strong>反例 B：只看字节不看时间。</strong>截断帧与下一帧连在一起，按长度字段补齐时把下一帧的 0xA5 当成 payload；没有帧间空闲/超时，解码器无从区分。修正：长度非法只前进 1 字节；完整帧 CRC 失败也只前进 1 字节并重新搜索同步字；把帧间空闲、超时与“截断”作为独立事件报告；保留原始样本与时间戳，允许离线重跑不同参数。验收时应对每一类错误注入（位翻转、插入/删除字节、截断、长度越界、同步字出现在 payload、波特率偏差）检查“好帧数、坏帧事件、偏移、重同步次数”是否与预期一致。 </p><div class="callout warn"><div class="callout-title">边界：自定义解码器是“解释器”，不是“物理层判决器”</div><p>解码器只能看到逻辑分析仪已经量化好的 0/1 与时间戳。阈值错误、地弹、毛刺、慢沿、欠采样与探头偏斜都可能已经改变了输入；解码器报“CRC 错”并不等于协议栈真的收到了坏帧，报“全部正常”也不等于模拟波形合格。不要把自定义解码器的输出直接当作物理层一致性结论；涉及安全或认证的协议，应与示波器、协议分析仪和形式化/规范测试交叉验证。CSK-8 与文中参数是构造示例，不能映射到任何真实设备。</p></div><ol class="steps"><li><b>写协议契约：</b>把电平、起始/停止位、位序、同步字、长度范围、CRC 参数与覆盖范围、字节序、空闲/超时、最大帧长写成 1 页文档，并签认。</li><li><b>做黄金向量：</b>至少 5 个已知好帧，覆盖最短/最长 payload、边界值（0x00、0xFF、0x55、0xAA）、多字节大小端与有符号数；记录字节流与采样波形。</li><li><b>先做位层：</b>核对采样率（≥8 样/bit，建议 16–20）、起始沿、中位采样、停止位检查、毛刺抑制；用 ±3%、±5% 波特率偏差扫描容差。</li><li><b>再做帧层：</b>长度先于缓冲分配；长度非法前进 1 字节；CRC 失败报告偏移并前进 1 字节；截断与帧间超时输出事件，不静默补帧。</li><li><b>注入错误：</b>位翻转、插入/删除字节、截断、超长 LEN、同步字出现在 payload、全 0/全 1 负载；核对好帧、坏帧与重同步计数。</li><li><b>统计假同步并留痕：</b>用噪声估算误成帧率；导出时保留采样时间与原文件；把黄金向量与错误注入写成自动回归，与示波器或第二实现交叉比对。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A（标准/规范原文、原厂手册）、B（应用笔记/技术文档）、C（教材/综述）、D（工程经验）标注。CSK-8 是本文构造的私有协议示例，不对应任何真实产品；CRC-8 的 0x07 多项式是常见约定，具体协议应以自身规范为准。截至 2026-12，逻辑分析仪与解码器 SDK 的 API、导出格式与触发能力可能更新，请以现行文档为准。 </p><ul><li><strong>（B 级）sigrok Project《Protocol Decoder API》与 PulseView 文档；Saleae《Custom Analyzers》文档</strong>：协议解码器的位/字节/帧回调、数据流与调试方式；不同 SDK 版本 API 可能有差异。</li><li><strong>（C 级）Andrew S. Tanenbaum &amp; David J. Wetherall, Computer Networks（第 5 版），Pearson, 2011</strong>：成帧、差错检测与重同步；<strong>Ross Williams, “A Painless Guide to CRC Error Detection Algorithms”（1993）</strong>：CRC 参数与覆盖范围。</li><li><strong>（B 级）Tektronix《Logic Analyzer Fundamentals》与 Keysight《Logic Analysis Fundamentals》</strong>：定时采样、触发、存储与协议解码基础；以现行手册为准。</li><li><strong>（D 级）工程经验</strong>：±2%–3% 波特率预算、20 样/bit、重同步“失败前进 1 字节”与误同步估算为量级建议，需按协议与可靠性目标调整。</li></ul><p><strong>未验证边界：</strong>本页 Demo 只针对 CSK-8 的 8N1 异步帧与单字节 CRC-8，未覆盖多主、应答、加密、压缩、位填充或流控协议；没有在真实硬件上验证位层容差与噪声误码率，所有数值为构造算例。逻辑分析仪导出的样本可能已经受阈值、采样率与存储压缩影响；用解码器输出判断物理层问题之前，应回到示波器看模拟波形与眼图。用于功能安全或认证的协议，须按对应标准补充规范一致性、鲁棒性与异常注入测试。 </p>`,29)])])}const C=n(d,[["render",i]]);export{u as __pageData,C as default};
