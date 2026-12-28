import{_ as n,o as s,c as e,a6 as a}from"./chunks/framework.CQJJZeXE.js";const D=JSON.parse('{"title":"CAN FD 抓包与解码：双速率位定时、TDC 与逻辑分析仪触发","description":"从经典 CAN 到 CAN FD 的位定时、采样点、动态填充与 CRC-17/21 讲起，算清仲裁段/数据段速率切换、TDC 与逻辑分析仪采样率，附可运行位定时与帧长 Demo，并给出触发与误判排查。","frontmatter":{"title":"CAN FD 抓包与解码：双速率位定时、TDC 与逻辑分析仪触发","description":"从经典 CAN 到 CAN FD 的位定时、采样点、动态填充与 CRC-17/21 讲起，算清仲裁段/数据段速率切换、TDC 与逻辑分析仪采样率，附可运行位定时与帧长 Demo，并给出触发与误判排查。","outline":[2,3]},"headers":[],"relativePath":"device/03-logic-analyzer/08-can-fd-analysis.md","filePath":"device/03-logic-analyzer/08-can-fd-analysis.md","lastUpdated":1798321525000}'),C={name:"device/03-logic-analyzer/08-can-fd-analysis.md"};function i(d,t,o,r,p,l){return s(),e("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">设备 · 03 逻辑分析仪 · CAN FD</div><h1>CAN FD 抓包与解码：双速率位定时、TDC 与逻辑分析仪触发</h1><p class="doc-lead"> 一条 500 kbps 仲裁、2 Mbps 数据段的 CAN FD 总线，示波器上差分波形干净，逻辑分析仪的协议窗口却报 CRC 错误；把采样率从 10 MS/s 提到 100 MS/s、把解码器切到 FD 模式、把采样点改到 80% 之后，同一帧就解出来了。CAN FD 不是“更快的 CAN”：它在一帧内切换两套位定时，数据段最长 64 字节，CRC 字段用固定填充，高速时还要 TDC 补偿收发器环路延迟。抓包之前，先把这些条件与逻辑分析仪的采样、触发、探测方式对齐。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-LA-08</span><span class="chip">维度：03 · 逻辑分析仪</span><span class="chip tone-brand">对象：CAN FD / 车载与工业网络 / 协议触发解码</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住：CAN FD 解码要同时配对“两套位定时 + FD 帧格式”</div><p>CAN FD 帧的仲裁段按标称速率（如 500 kbps）发送，BRS 之后的数据段切到更高数据速率（如 2 Mbps）；两段的采样点、SJW 与时钟分频可以不同。解码器必须开启 FD 模式并分别填对标称/数据速率、采样点和 TDC 设置；只把经典 CAN 的 500 kbps 填进去，所有 FD 帧都会在 BRS 之后错位。逻辑分析仪探到的是收发器 RXD/TXD 侧的数字电平，不是 CAN_H/CAN_L 的差分模拟量，探头位置会直接改变 ACK 与仲裁的观测结果。</p></div><p> 先看构造场景：一台 CAN FD 节点在 2 Mbps 数据段偶发 CRC 错误，用示波器看差分波形完全正常，换逻辑分析仪抓 RXD，50% 的帧解码失败。工程师先把采样点从 75% 改到 80%，失败率下降但没归零；后来发现逻辑分析仪采样率只有 10 MS/s，2 Mbps 位时间 500 ns 下每比特仅 5 个采样点，采样点量化误差达 ±20% 位时间，解码器在数据段末尾错位。换成 100 MS/s（50 样/bit）并把触发设在报错帧 ID 上，终于抓到：某些帧的 ESI 位之后出现一位错误，原因是网络里另一个节点的数据段采样点与主节点不同，且未启用 TDC。 </p><h2 id="can-fd-帧与双速率-每段按什么时钟走" tabindex="-1">CAN FD 帧与双速率：每段按什么时钟走 <a class="header-anchor" href="#can-fd-帧与双速率-每段按什么时钟走" aria-label="Permalink to &quot;CAN FD 帧与双速率：每段按什么时钟走&quot;">​</a></h2><p> 经典 CAN 帧由 SOF、仲裁段、控制段、数据段（0–8 字节）、CRC 段、ACK 段与 EOF 组成；CAN FD 保留这套骨架，但把数据段扩展到最大 64 字节，并在控制段引入 FDF（FD 帧）、BRS（位速率切换）与 ESI（错误状态指示）。DLC 的 4 位编码也扩展了：0–8 仍表示 0–8 字节，9–15 分别映射到 12、16、20、24、32、48、64 字节；如果只按“DLC = 字节数”解析，9 及以上的帧长度会直接算错，后面的 CRC 与下一帧边界全乱。标准 ID 帧与扩展 ID 帧的仲裁段位数不同，解码器要按 IDE 位选择；FD 帧的 CRC 长度也随负载变化：0–16 字节用 CRC-17，20–64 字节用 CRC-21。 </p><p> 位填充规则是 FD 与经典 CAN 差异最大的地方之一。经典 CAN 从 SOF 到 CRC 序列都使用动态填充：连续 5 个相同位后插入 1 个相反位。CAN FD 从 SOF 到数据段末尾仍用动态填充，但 CRC 字段改为固定填充：CRC 字段起始处插 1 个固定填充位，之后每 4 位插 1 个；同时 CRC 字段前端带有 3 位 stuff count 与 1 位奇偶校验，让接收端核对动态填充位数是否一致。固定填充的长度可预算：CRC-17 帧的 CRC 字段含 28 bit，CRC-21 帧含 33 bit。数据段动态填充取决于内容：同一帧长下，全 0x00 与全 0xFF 的填充位最多，0x55 交替模式几乎没有填充。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 经典 CAN 与 CAN FD 的关键差异（具体帧格式与位定时以 ISO 11898-1 现行版本及控制器手册为准）</caption><thead><tr><th>维度</th><th>经典 CAN</th><th>CAN FD</th><th>抓包时的易错点</th></tr></thead><tbody><tr><td>数据长度</td><td>0–8 字节，DLC 即长度</td><td>0–64 字节，DLC 9–15 映射 12–64 字节</td><td>把 DLC=15 当 15 字节；帧长与 CRC 全错</td></tr><tr><td>速率</td><td>整帧同一速率（常见 ≤1 Mbps）</td><td>仲裁段标称速率 + 数据段可变速率</td><td>把数据段按标称速率解；BRS 之后错位</td></tr><tr><td>CRC</td><td>CRC-15</td><td>CRC-17（≤16 B）/ CRC-21（20–64 B）</td><td>用经典 CRC 校验 FD 帧；误报 CRC 错</td></tr><tr><td>填充</td><td>SOF 到 CRC 序列动态填充</td><td>SOF 到数据末尾动态填充；CRC 字段固定填充 + stuff count</td><td>解码器不支持 FD 填充规则；stuff 计数错</td></tr><tr><td>控制位</td><td>RTR、IDE、DLC</td><td>FDF、res、BRS、ESI、DLC</td><td>把 FDF/BRS 位当数据；极性与位序设错</td></tr><tr><td>物理层</td><td>差分 CAN_H/CAN_L，显性 0、隐性 1</td><td>同样的差分物理层，但高速数据段对终端与环路延迟更敏感</td><td>逻辑分析仪误接 TXD；单端探测漏掉总线状态</td></tr></tbody></table></div><p> 逻辑分析仪观测 CAN FD 有两种接法。接 RXD 能看到差分总线转换后的逻辑电平与所有节点合成的帧、ACK，但收发器传播延迟与边沿整形会进入时序预算；接 TXD 只看到本节点发送的位，ACK 槽里发送节点是隐性，而实际总线由接收节点拉成显性，因此会看到“每帧都 ACK 错误”的假象。判断总线状态应接 RXD 或差分探头，并用 RXD/TXD 与总线交叉验证。 </p><h2 id="位定时与采样点-80-mhz-时钟怎么配" tabindex="-1">位定时与采样点：80 MHz 时钟怎么配 <a class="header-anchor" href="#位定时与采样点-80-mhz-时钟怎么配" aria-label="Permalink to &quot;位定时与采样点：80 MHz 时钟怎么配&quot;">​</a></h2><p> 一个位时间被分成若干时间份额（TQ）。标称位时间 = <code>prescaler × (1 + PROP + PHASE1 + PHASE2) / f_clk</code>；采样点位置 = <code>(1 + PROP + PHASE1) / NBT</code>。其中 SYNC 段固定为 1 TQ，PROP 补偿物理传播与收发器延迟，PHASE1/PHASE2 提供相位缓冲，SJW 是重新同步可调整的最大 TQ 数，通常不应超过 PHASE1 与 PHASE2 的较小值。同一个网络中所有节点的标称速率、数据段速率与采样点必须一致。 </p><pre><code>TQ = prescaler / f_clk
NBT = 1 + PROP + PHASE1 + PHASE2
位速率 = 1 / (NBT × TQ) = f_clk / [prescaler × NBT]
采样点 SP = (1 + PROP + PHASE1) / NBT × 100%
SJW ≤ min(PHASE1, PHASE2)

示例（f_clk=80 MHz）：
  500 kbps：prescaler=10, NBT=16, SP=87.5%（1+5+8 / 16）
  500 kbps：prescaler=10, NBT=16, SP=81.25%（1+5+7 / 16）
  500 kbps：prescaler=10, NBT=16, SP=75%（1+5+6 / 16）
  2 Mbps：prescaler=5, NBT=8, SP=75%（1+1+4 / 8）
  2 Mbps：prescaler=4, NBT=10, SP=80%（1+2+5 / 10）
位时间与采样点必须全网络一致；采样点不是越靠后越好，要留相位裕量与 SJW 余量。</code></pre><p> 经验上，500 kbps 之类较低速率的标称段常取 80%–87.5% 的采样点，2 Mbps 数据段常取 70%–80%，但这只是常见起点，不是标准强制值。采样点太靠前，边沿附近的位错误可能被归为 CRC 错误；太靠后，SJW 不够、振荡器偏差一累积，最后一个位就可能采错。配置时要同时核对控制器、收发器与网络设计文档，并用示波器/逻辑分析仪观察边沿与采样点相对位置。另一个隐藏条件是时钟容差：节点之间标称频率的偏差会累积到采样点，数据段位时间短、每帧位数多，容差比经典 CAN 更紧；要用控制器手册的振荡器容差公式逐项核算，而不是只看晶振的 ppm。 </p><p> 高速数据段还要注意收发器环路延迟。发送节点把位发到总线上，经收发器再回到 RXD 有延迟；若数据段采样点在 80%，控制器按自己的位定时采样时，回读到的位已经“晚到”。TDC（Transmitter Delay Compensation）在发送端测量收发器延迟 <code>TDCV</code>，加一个偏移生成次级采样点 SSP。若 2 Mbps、SP=80%（400 ns），环路延迟 120 ns，未补偿时等效采样点只有 (400−120)/500 = 56%；TDC 后 SSP 移到 520 ns，等效回到 80%。TDC 通常只对发送节点生效，接收节点仍按自己的采样点采样；是否启用与参数取值以控制器/收发器手册为准。 </p><h2 id="逻辑分析仪采样率、触发与解码设置" tabindex="-1">逻辑分析仪采样率、触发与解码设置 <a class="header-anchor" href="#逻辑分析仪采样率、触发与解码设置" aria-label="Permalink to &quot;逻辑分析仪采样率、触发与解码设置&quot;">​</a></h2><p> 采样率决定位定时与采样点的可分辨程度。2 Mbps 时位时间 500 ns，10 MS/s 只有 5 个样本/bit，采样点量化误差约 ±20% 位时间；解码器按固定采样点判断，边沿抖动或收发器延迟就可能让采样点越出有效窗口。50 MS/s 给出 25 样/bit（±4%），100 MS/s 给出 50 样/bit（±2%），更稳妥。5 Mbps 时位时间 200 ns，100 MS/s 也只有 20 样/bit，建议 200 MS/s。逻辑分析仪的最低采样率不是唯一条件，还要看它是否支持 CAN FD 解码与双速率配置；老固件或用经典 CAN 插件可能无法识别 FDF/BRS。 </p><div class="table-wrap"><table class="data"><caption>表 2 · CAN FD 抓包的常见症状、根因与验证（采样率为经验起点；实际以解码器支持与误码率要求为准）</caption><thead><tr><th>症状</th><th>可能根因</th><th>验证方法</th><th>处理</th></tr></thead><tbody><tr><td>所有 FD 帧报 CRC/格式错，经典帧正常</td><td>解码器未切 FD 模式；数据速率填成标称速率；DLC 按字节数解析</td><td>核对 BRS 后位宽是否变窄；单独解码一段已知帧</td><td>启用 FD 模式，填两段速率/采样点、DLC 映射与 CRC-17/21</td></tr><tr><td>所有帧 ACK 错误，但其他节点通信正常</td><td>探头接在 TXD 而非 RXD；只接了单端；解码器极性反</td><td>同时抓 RXD 与 TXD；示波器看总线 ACK 槽是否显性</td><td>改接 RXD 或差分探测；核对显性/隐性极性</td></tr><tr><td>数据段末尾偶发位错误/CRC 错误</td><td>采样率不足；采样点错；节点间数据段参数不一致；未启用 TDC</td><td>提高采样率到 ≥50–100 MS/s；对比不同节点配置；量收发器环路延迟</td><td>统一数据段采样点与速率；必要时启用 TDC；缩短支线/改善终端</td></tr><tr><td>错误集中在某 ID 或某节点发送时</td><td>该节点时钟容差、TDC 或驱动延迟异常；支线反射</td><td>按 ID 触发抓 RXD/TXD 与差分波形；测边沿与位宽</td><td>检查该节点晶振、TDC、隔离与终端；用示波器看反射</td></tr></tbody></table></div><p> 触发应尽量在一帧开始前就设定，并保留足够的预触发。如果只看错误帧，可把触发设为“错误帧/连续 6 个显性位”或解码器的协议错误触发；如果要看某 ID 的请求与响应，用 ID + 数据字节（如首字节命令号）的协议触发，预触发 50% 以上，才能看到错误发生前的上一帧与 ACK。对于偶发错误，用触发计数或“错误帧 + 前 N 帧”的分段捕获，比长时间以最高采样率硬录更可靠；逻辑分析仪的存储深度与采样率要一起算：100 MS/s、2 通道、1 s 就是 200 M 样本，实际应靠触发或分段把窗口缩到毫秒级。触发点若设在帧尾或错误标志，预触发不足就会丢掉“因”。 </p><h2 id="可运行-demo-位定时、采样率、帧长与-tdc" tabindex="-1">可运行 Demo：位定时、采样率、帧长与 TDC <a class="header-anchor" href="#可运行-demo-位定时、采样率、帧长与-tdc" aria-label="Permalink to &quot;可运行 Demo：位定时、采样率、帧长与 TDC&quot;">​</a></h2><p> 下面的 Python 脚本只用标准库，按 80 MHz 时钟计算 500 kbps 与 2 Mbps 的位定时参数、不同采样率下的每比特样本数与采样点量化误差，构造一个标准 ID 的 CAN FD 帧并统计动态填充位与 CRC 字段长度，最后算 TDC 的次级采样点。<strong>位定时与填充规则是依据公开 CAN FD 规范的简化实现</strong>，没有做 CRC 校验与完整一致性检查；参数为构造算例，实际以控制器/收发器手册为准。 </p><pre><code>FCLK = 80e6

print(&quot;[1] 80 MHz 时钟下的位定时与采样点&quot;)
def timing(rate, presc, prop, p1, p2):
    tq = presc / FCLK
    nbt = 1 + prop + p1 + p2
    sp = (1 + prop + p1) / nbt * 100
    print(f&quot;{rate/1e3:4.0f} kbps: presc={presc}, TQ={tq*1e9:.0f} ns, NBT={nbt}, &quot;
          f&quot;SP={sp:5.1f}% ({1+prop+p1}/{nbt}), SJW&lt;={min(p1,p2)}&quot;)
timing(500e3, 10, 5, 8, 2)
timing(500e3, 10, 5, 7, 3)
timing(500e3, 10, 5, 6, 4)
timing(2e6, 5, 1, 4, 2)
timing(2e6, 4, 2, 5, 2)

print(&quot;[2] 采样率与每比特样本数（括号内为采样点量化误差）&quot;)
for rate in (500e3, 2e6, 5e6):
    bit_ns = 1e9 / rate
    row = []
    for fs in (10e6, 50e6, 100e6):
        n = fs / rate
        err = 1 / n * 100
        row.append(f&quot;{fs/1e6:.0f} MS/s: {n:.0f} 样/bit ({err:.0f}%)&quot;)
    print(f&quot;{rate/1e3:4.0f} kbps (bit={bit_ns:.0f} ns) | &quot; + &quot; | &quot;.join(row))

print(&quot;[3] CAN FD 标准帧长度：动态填充 + 固定 CRC 字段&quot;)
def bits_of(value, n):
    return [(value &gt;&gt; (n - 1 - i)) &amp; 1 for i in range(n)]

def stuff(bits):
    out, run, last, n_stuff = [], 0, None, 0
    for b in bits:
        if b == last:
            run += 1
        else:
            last, run = b, 1
        out.append(b)
        if run == 5:
            sb = 1 - b
            out.append(sb)
            last, run = sb, 1
            n_stuff += 1
    return out, n_stuff

def frame(payload, dlc_code, ident=0x123):
    head = [0] + bits_of(ident, 11) + [0, 0, 1, 0, 1, 0] + bits_of(dlc_code, 4)
    data = []
    for byte in payload:
        data += bits_of(byte, 8)
    stuffed, n_stuff = stuff(head + data)
    crc_field = 28 if len(payload) &lt;= 16 else 33
    body = len(stuffed) + crc_field + 2 + 7
    crc_name = &quot;CRC-17&quot; if len(payload) &lt;= 16 else &quot;CRC-21&quot;
    return body, n_stuff, crc_field, crc_name

for payload, nl in ((bytes(8), &quot;8B 0x00&quot;), (bytes(16), &quot;16B 0x00&quot;),
                    (bytes([0x55]) * 64, &quot;64B 0x55&quot;), (bytes(64), &quot;64B 0x00&quot;),
                    (bytes([0xFF]) * 64, &quot;64B 0xFF&quot;)):
    dlc = {8: 8, 16: 10, 64: 15}[len(payload)]
    body, ns, crcfield, cname = frame(payload, dlc)
    print(f&quot;{nl:8s}: DLC={dlc:2d}, 动态填充 {ns:3d} bit, {cname} 字段 {crcfield} bit, &quot;
          f&quot;帧本体 {body} bit, 含 IFS {body+3} bit&quot;)

print(&quot;[4] TDC 与收发器环路延迟（2 Mbps, SP=80%）&quot;)
bit_ns = 500.0
sp_ns = 0.80 * bit_ns
loop_ns = 120.0
print(f&quot;名义采样点 {sp_ns:.0f} ns；环路延迟 {loop_ns:.0f} ns 时，未补偿的等效采样点 &quot;
      f&quot;{(sp_ns-loop_ns)/bit_ns*100:.0f}%；TDC 的 SSP={sp_ns+loop_ns:.0f} ns（补偿后回到 80%）&quot;)
</code></pre><pre><code>[1] 80 MHz 时钟下的位定时与采样点
 500 kbps: presc=10, TQ=125 ns, NBT=16, SP= 87.5% (14/16), SJW&lt;=2
 500 kbps: presc=10, TQ=125 ns, NBT=16, SP= 81.2% (13/16), SJW&lt;=3
 500 kbps: presc=10, TQ=125 ns, NBT=16, SP= 75.0% (12/16), SJW&lt;=4
2000 kbps: presc=5, TQ=62 ns, NBT=8, SP= 75.0% (6/8), SJW&lt;=2
2000 kbps: presc=4, TQ=50 ns, NBT=10, SP= 80.0% (8/10), SJW&lt;=2
[2] 采样率与每比特样本数（括号内为采样点量化误差）
 500 kbps (bit=2000 ns) | 10 MS/s: 20 样/bit (5%) | 50 MS/s: 100 样/bit (1%) | 100 MS/s: 200 样/bit (0%)
2000 kbps (bit=500 ns) | 10 MS/s: 5 样/bit (20%) | 50 MS/s: 25 样/bit (4%) | 100 MS/s: 50 样/bit (2%)
5000 kbps (bit=200 ns) | 10 MS/s: 2 样/bit (50%) | 50 MS/s: 10 样/bit (10%) | 100 MS/s: 20 样/bit (5%)
[3] CAN FD 标准帧长度：动态填充 + 固定 CRC 字段
8B 0x00 : DLC= 8, 动态填充  13 bit, CRC-17 字段 28 bit, 帧本体 136 bit, 含 IFS 139 bit
16B 0x00: DLC=10, 动态填充  25 bit, CRC-17 字段 28 bit, 帧本体 212 bit, 含 IFS 215 bit
64B 0x55: DLC=15, 动态填充   0 bit, CRC-21 字段 33 bit, 帧本体 576 bit, 含 IFS 579 bit
64B 0x00: DLC=15, 动态填充 102 bit, CRC-21 字段 33 bit, 帧本体 678 bit, 含 IFS 681 bit
64B 0xFF: DLC=15, 动态填充 103 bit, CRC-21 字段 33 bit, 帧本体 679 bit, 含 IFS 682 bit
[4] TDC 与收发器环路延迟（2 Mbps, SP=80%）
名义采样点 400 ns；环路延迟 120 ns 时，未补偿的等效采样点 56%；TDC 的 SSP=520 ns（补偿后回到 80%）</code></pre><p> 输出中值得注意：同为 500 kbps，80 MHz 时钟配 prescaler=10 时有 16 TQ，可做 75%、81.25%、87.5% 三种采样点；同为 2 Mbps，8 TQ 可做 75%，10 TQ 可做 80%。2 Mbps 下 10 MS/s 的采样点量化误差 20%，与 500 ns 位的 80% 采样点距边沿 100 ns 同一量级，解码器容易在边沿附近取错。64 字节全 0x00 的帧动态填充 102 bit、含 IFS 共 681 bit，比全 0x55 的 579 bit 多 102 bit；预算总线负载时必须算填充。TDC 例子说明 120 ns 环路延迟能把 80% 的采样点拉到 56%，未启用 TDC 时 2 Mbps 数据段几乎没有裕量。 </p><h2 id="失效反例-txd-上的-ack-全错与-经典帧解码-fd" tabindex="-1">失效反例：TXD 上的 ACK 全错与“经典帧解码 FD” <a class="header-anchor" href="#失效反例-txd-上的-ack-全错与-经典帧解码-fd" aria-label="Permalink to &quot;失效反例：TXD 上的 ACK 全错与“经典帧解码 FD”&quot;">​</a></h2><p><strong>反例 A：探头接在 TXD。</strong>工程师把逻辑分析仪接到节点 MCU 的 CAN_TX 引脚，抓到的帧数据都正确，但每一帧 ACK 槽都是隐性，解码器报“ACK error”，于是怀疑总线终端或接收节点。原因：ACK 由接收节点在 ACK 槽把总线拉成显性；发送节点在 ACK 槽发送隐性，TXD 上当然看不到别人拉低的显性位。总线上的其他节点其实都正常收到并应答了，RXD 上能看到 ACK 为显性。验证方法：同时抓 RXD 与 TXD，对比同一帧的 ACK 槽；再看差分总线。修正：判断总线状态以 RXD/差分探头为准，TXD 只用于看本节点发送的行为。类似地，仲裁时 TXD 只反映本节点试图发送的位，不能看到胜出节点的完整仲裁过程。 </p><p><strong>反例 B：用经典 CAN 解码器读 FD 帧。</strong>总线以 500 kbps 正常运行经典帧，切换到 FD 帧后，逻辑分析仪仍按经典 CAN 的帧格式与 500 kbps 固定速率解码，所有 FD 帧报“CRC/格式错误”，但经典帧正常，于是团队怀疑 FD 控制器固件。根因是解码器没开 FD 模式：FDF 位之后数据段变成 2 Mbps、负载可到 64 字节、CRC 是 CRC-17/21、CRC 字段固定填充；任何一项没配对都会错。验证方法：在解码器里分别设置标称/数据速率与 FD 模式，用已知帧测试；用示波器量 BRS 之后的位宽。修正：更新解码器/固件，确认支持 FD；同时检查 DLC 9–15 的映射与 TDC 设置。 </p><div class="callout warn"><div class="callout-title">安全与边界：CAN FD 抓包不能替代物理层与一致性测试</div><p>逻辑分析仪看到的是收发器逻辑侧或差分探头转换后的数字波形；CAN FD 的位定时、采样点、TDC 与 CRC 规则以 ISO 11898-1 与控制器/收发器手册为准，不能仅凭工具默认值或某一节点配置推断全网一致。高速数据段对终端、支线、共模与 ESD 保护敏感，CRC 错误的根因可能在物理层；需用示波器看差分眼图与边沿。一致性认证要使用专门规范与系统，逻辑分析仪抓包只作为调试证据。</p></div><h2 id="检查清单-can-fd-抓包与解码的九步核对" tabindex="-1">检查清单：CAN FD 抓包与解码的九步核对 <a class="header-anchor" href="#检查清单-can-fd-抓包与解码的九步核对" aria-label="Permalink to &quot;检查清单：CAN FD 抓包与解码的九步核对&quot;">​</a></h2><ol class="steps"><li><b>先核对网络参数：</b>标称速率、数据速率、两段采样点、SJW、TDC、终端电阻与节点数量；逐台对比，确认不是单节点配置漂移。</li><li><b>选对探头：</b>看总线用 RXD 或差分探头；看本节点发送行为用 TXD；同时抓 RXD/TXD 可避免把 ACK 槽误判。</li><li><b>给够采样率：</b>至少 20× 数据段位速率：2 Mbps 取 50–100 MS/s，5 Mbps 取 100–200 MS/s；不确定时用更高档抓一帧验证。</li><li><b>打开 FD 模式：</b>分别设置标称与数据速率、两段采样点、BRS、TDC、DLC 映射与 CRC-17/21；确认解码器版本支持 FD。</li><li><b>用已知帧自检：</b>先抓一帧 0x55/0x00 等已知负载，核对帧长、填充位、CRC 字段与 ACK；再抓业务帧。</li><li><b>触发落在“因”：</b>按 ID、数据前缀、错误帧或 BRS 变化触发；预触发 ≥50%；偶发错误用分段捕获或触发计数。</li><li><b>同时看物理层：</b>用示波器/差分探头核对边沿、终端、反射与共模；CRC 错先确认不是物理层。</li><li><b>对比节点参数：</b>高速数据段失败时，逐台核对采样点、TDC、晶振容差与收发器延迟；记录温度与负载条件。</li><li><b>保留证据：</b>保存采样率、阈值、探头位置、解码设置、原始抓包与错误帧时间戳，区分“解码器设置问题”与“网络真实错误”。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A（标准/规范原文、原厂数据手册与官方手册）、B（应用笔记/技术论文）、C（教材/综述）、D（工程经验）标注。截至 2026-12，CAN FD 规范版本、控制器/收发器参数与解码工具行为可能更新；本页位定时、帧长、填充与 TDC 数值均为构造算例，不针对任何具体车型、控制器或收发器。实际设计、验证与认证请以 ISO 11898-1 现行版本、器件手册与项目规范为准。 </p><ul><li><strong>（A 级）Bosch GmbH, “CAN with Flexible Data-Rate Specification Version 1.0”（2012）</strong>：CAN FD 帧格式、FDF/BRS/ESI、DLC 映射、CRC-17/21、动态填充与固定填充、stuff count 的原始规范；后续勘误与 ISO 化差异以 ISO 11898-1 为准。</li><li><strong>（A 级）ISO 11898-1:2015, Road vehicles — Controller area network (CAN) — Part 1: Data link layer and physical signalling</strong>：CAN 与 CAN FD 的帧格式、位定时、错误处理与一致性要求；现行版本与测试规范请另行核对。</li><li><strong>（B 级）Texas Instruments、NXP、Infineon 等 CAN FD 控制器/收发器应用笔记与数据手册</strong>：TDC、采样点、环路延迟、终端与共模的工程说明；具体寄存器与推荐值以所用器件手册为准。</li><li><strong>（B 级）Tektronix《Logic Analyzer Fundamentals》与 Keysight《Logic Analysis Fundamentals》</strong>：逻辑分析仪定时采样、触发、预触发、存储深度与协议解码基础；具体菜单与规格以现行手册为准。</li><li><strong>（D 级）工程经验</strong>：文中“2 Mbps 取 50–100 MS/s”“采样点 70%–80%”“TDC 示例 120 ns”为量级建议与构造算例，不同控制器、收发器、线束长度与网络拓扑需实测确认。</li></ul><p><strong>未验证边界：</strong>本页 Demo 只实现简化位定时与填充/帧长统计，未实现完整 CRC-17/21、TDC 状态机、错误帧与仲裁；未对具体网络做一致性测试或误码率统计。逻辑分析仪不能代替 CAN 协议分析仪的总线负载/错误统计与物理层测试；示波器眼图与共模测量需按具体收发器与网络规范执行。用于功能安全或车载认证时，须按 ISO 26262、ISO 11898 系列与 OEM 规范补充验证。 </p>`,32)])])}const c=n(C,[["render",i]]);export{D as __pageData,c as default};
