import{_ as e,o as d,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const A=JSON.parse('{"title":"协议解码 Demo：I²C/SPI/UART 抓包、触发与导出","description":"用一段可复现的 I²C 波形与解码流程，讲清逻辑分析仪的采样率、阈值、存储深度、触发与 CSV 导出，比较 SPI 模式与 UART 波特率误差，并附可运行 Python Demo、NACK 识别、上拉上升时间核算与失效反例。","frontmatter":{"title":"协议解码 Demo：I²C/SPI/UART 抓包、触发与导出","description":"用一段可复现的 I²C 波形与解码流程，讲清逻辑分析仪的采样率、阈值、存储深度、触发与 CSV 导出，比较 SPI 模式与 UART 波特率误差，并附可运行 Python Demo、NACK 识别、上拉上升时间核算与失效反例。","outline":[2,3]},"headers":[],"relativePath":"device/03-logic-analyzer/04-protocol-decode-demo.md","filePath":"device/03-logic-analyzer/04-protocol-decode-demo.md","lastUpdated":1798101588000}'),s={name:"device/03-logic-analyzer/04-protocol-decode-demo.md"};function o(i,t,r,c,l,C){return d(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">设备 · 03 逻辑分析仪 · 协议解码 Demo</div><h1>协议解码 Demo：I²C/SPI/UART 抓包、触发与导出</h1><p class="doc-lead"> 逻辑分析仪把每个通道按阈值变成 0/1，再按采样时钟记录；解码器只是在这串 0/1 上套协议规则。采得不够密、阈值不对、上拉太弱导致边沿太慢，或者把 SPI 模式/波特率设错，解码就会“看到”地址错位、假起始、NACK 与乱码。本页用一个可运行的 I²C 生成/解码 Demo，把采样率选择、起始/停止识别、ACK 判定、NACK 区分和上拉上升时间核算串起来，再对照 SPI 与 UART 的典型坑。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-LA-04</span><span class="chip">维度：03 · 逻辑分析仪</span><span class="chip tone-brand">对象：I²C / SPI / UART 抓包与触发</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住：解码结果的可信度，取决于波形被采到多少</div><p>采样率至少要覆盖时钟/脉冲的 4–10 倍（I²C 400 kHz 建议 ≥ 4 MSa/s，常用 10 MSa/s；50 MHz SPI 建议 ≥ 250–500 MSa/s）；阈值必须落在被测逻辑族的合法判决区间内（1.8 V、2.5 V、3.3 V、5 V、LVDS 各不相同）；存储深度 = 采样率 × 抓取时长 × 通道数。解码器不会告诉你“采样不足”或“上升时间超标”，它只会忠实地把错误的 0/1 解成错误的帧。</p></div><p> 一个常见的现场是：I²C 传感器读不到 ID，固件同事说“ACK 没回”，硬件同事说“上拉没问题”，两个人对着逻辑分析仪截图争论。把抓包放大后发现：SCL 频率 400 kHz，但总线电容约 100 pF、上拉 4.7 kΩ，按公式算上升时间约 398 ns，已超过 Fast-mode 允许的 300 ns；SDA 在第 9 个时钟高电平期间还没升到阈值，解码器把它读成 0（ACK），而示波器上看原始波形其实是一个缓慢爬升的 NACK 边沿。另一块板用 1 MSa/s 的逻辑分析仪抓 400 kHz I²C，每 bit 只有 2.5 个采样点，边沿位置误差达数百纳秒，解码器偶发把起始位认错，抓出来的帧时好时坏。 </p><p> 本页与 <a href="/device/03-logic-analyzer/01-architecture-sampling.html">逻辑分析仪架构与采样</a>、<a href="/device/03-logic-analyzer/02-timing-state-analysis.html">时序与状态分析</a>、<a href="/device/03-logic-analyzer/03-probing-and-mso.html">探头、MSO 与混合信号调试</a> 分工：这里聚焦协议层抓包、解码与导出，以及 I²C/SPI/UART 三种最常用串行协议的具体参数。高速并行总线的时序余量见 <a href="/device/03-logic-analyzer/05-high-speed-timing-analysis.html">高速数字时序分析</a>，模拟波形细节（振铃、上升时间、过冲）仍需示波器确认。 </p><h2 id="先算采样率、阈值与存储深度" tabindex="-1">先算采样率、阈值与存储深度 <a class="header-anchor" href="#先算采样率、阈值与存储深度" aria-label="Permalink to &quot;先算采样率、阈值与存储深度&quot;">​</a></h2><p> 逻辑分析仪不是示波器：它不保存连续电压，只保存每个采样时刻“高于阈值还是低于阈值”的结果。因此最小可分辨脉宽约为 1 个采样周期，可靠测量脉宽/边沿位置通常要求每脉冲至少 4–5 个采样点、每 bit 至少 10 个采样点。对 I²C 400 kHz（bit 时间 2.5 µs），10 MSa/s 给出每 bit 25 点，边沿量化约 ±100 ns；对 50 MHz SPI（bit 时间 20 ns），10 MSa/s 每 bit 只有 0.2 点，必须用 ≥ 250–500 MSa/s 的逻辑分析仪或改用示波器/专用协议分析仪。 </p><p> 阈值选择同样关键。3.3 V LVCMOS 的输入高/低门限不是 1.65 V，而是按标准约 <code>VIH ≥ 0.7×VDD</code>、<code>VIL ≤ 0.3×VDD</code>（约 2.31 V / 0.99 V；1.8 V 器件按 JEDEC 约 0.65/0.35×VDD）。“逻辑分析仪阈值”是仪器判断 0/1 的参考电平，通常取 1.4 V（3.3 V TTL 兼容）或 0.8×VDD 附近；若被测信号高电平只有 1.5 V（例如 1.8 V 器件或带负载下跌），阈值设 2.0 V 就会一直读 0；若信号是 LVDS 差分，必须用差分探头或在接收端测量，单端阈值没有意义。 </p><p> 存储深度决定“能看多长”。10 MSa/s × 16 通道 × 1 s = 160 M 采样点，很多入门分析仪撑不住；解决办法是缩短抓取窗口（用触发定位）、降低采样率（在满足每 bit 点数前提下）、启用压缩或分段采集。触发是长记录的好朋友：I²C 用“START 条件”（SCL 高时 SDA 下降）触发，SPI 用片选下降沿或指定数据字触发，UART 用起始位下降沿触发；触发位置设为 10%–25% 预触发，才能看到事件前的总线状态。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 常见串行协议的采样率、存储与阈值起点（条件：单端逻辑电平、标准协议速率；实际按信号边沿、探头带宽与抓取时长调整。存储按 8 通道、1 s 连续记录估算，未计压缩）</caption><thead><tr><th>协议 / 速率</th><th>最小采样率（每 bit ≥5 点）</th><th>建议采样率</th><th>1 s 记录存储（8 通道）</th><th>阈值 / 探头要点</th></tr></thead><tbody><tr><td>I²C 100 kHz（Standard）</td><td>≥ 0.5 MSa/s</td><td>2–10 MSa/s</td><td>16–80 Mb</td><td>1.4 V 或 0.5×VDD；注意上拉上升时间与总线电容</td></tr><tr><td>I²C 400 kHz（Fast）</td><td>≥ 2 MSa/s</td><td>10 MSa/s 或更高</td><td>80 Mb</td><td>同上；上拉电阻按 tr ≤ 300 ns 核算，避免阈值设在 VDD 附近</td></tr><tr><td>I²C 1 MHz（Fast-mode Plus）</td><td>≥ 5 MSa/s</td><td>20–50 MSa/s</td><td>160–400 Mb</td><td>上拉更强、总线电容更小；检查上升时间与边沿</td></tr><tr><td>SPI 1 MHz</td><td>≥ 5 MSa/s</td><td>10–20 MSa/s</td><td>80–160 Mb</td><td>按 CPOL/CPHA 选采样边沿；片选建立/保持要看清</td></tr><tr><td>SPI 20 MHz</td><td>≥ 100 MSa/s</td><td>200–500 MSa/s</td><td>1.6–4 Gb</td><td>短地线/低容探头；确认分析仪模拟带宽与输入电容不改变边沿</td></tr><tr><td>SPI 50 MHz</td><td>≥ 250 MSa/s</td><td>500 MSa/s–1 GSa/s</td><td>4–8 Gb</td><td>优先专用高速探头/示波器；注意存储深度与触发</td></tr><tr><td>UART 115200 8N1</td><td>≥ 0.58 MSa/s</td><td>1–2 MSa/s</td><td>8–16 Mb</td><td>阈值取 VDD/2；确认波特率误差与起始位下降沿触发</td></tr><tr><td>UART 3 Mbaud</td><td>≥ 15 MSa/s</td><td>30–50 MSa/s</td><td>240–400 Mb</td><td>检查线缆电容与边沿；长线需差分/RS-485 接收端</td></tr></tbody></table></div><h2 id="i2c-解码-起始、ack-与上拉上升时间" tabindex="-1">I²C 解码：起始、ACK 与上拉上升时间 <a class="header-anchor" href="#i2c-解码-起始、ack-与上拉上升时间" aria-label="Permalink to &quot;I²C 解码：起始、ACK 与上拉上升时间&quot;">​</a></h2><p> I²C 是开漏总线：SCL 与 SDA 由器件拉低、由上拉电阻拉高，所以上升沿是 RC 充电而非推挽驱动。协议规定数据在 SCL 低电平期间改变、在 SCL 高电平期间保持稳定；SCL 高时 SDA 由高变低是 START（起始），由低变高是 STOP（停止）；每帧 8 位数据加 1 位应答，7 位地址左移一位后最低位为 R/W（1 读、0 写），第 9 个时钟高电平期间 SDA 为 0 表示 ACK、为 1 表示 NACK。读事务最后一个字节通常由主设备回 NACK，表示“读结束”，这属于正常终止，不是器件故障。 </p><p> 上拉电阻不是“随便 4.7 kΩ”。NXP 的 I²C 规范给出上升时间近似 <code>tr ≈ 0.8473 × Rp × Cb</code>（30%–70% VDD），并规定不同速率下的最大上升时间：Standard 1000 ns、Fast 300 ns、Fast-mode Plus 120 ns。Fast-mode 总线电容上限约 400 pF；若实际 Cb = 100 pF、Rp = 4.7 kΩ，则 tr ≈ 398 ns，超过 Fast-mode 300 ns 限值，需要减小 Rp 或降低总线电容。反过来，Rp 太小会增加低电平灌电流，需核对器件 IOL 与 VOL 是否满足。 </p><pre><code>I²C 上拉与上升时间核算（条件：开漏总线、RC 充电近似、30%–70% VDD）：
  tr ≈ 0.8473 × Rp × Cb
  Rp_max = tr_max / (0.8473 × Cb)
  示例：Cb = 100 pF
    Fast-mode 400 kHz, tr_max = 300 ns -&gt; Rp_max = 300 ns / (0.8473 × 100 pF) ≈ 3.54 kΩ
    Standard 100 kHz, tr_max = 1000 ns -&gt; Rp_max ≈ 11.8 kΩ
    Fast-mode Plus 1 MHz, tr_max = 120 ns -&gt; Rp_max ≈ 1.42 kΩ
  注意：以上只算上升时间；还要核对 VOL/IOL、总线电容、器件耐压与总线长度
  波形要求：数据在 SCL 低期间变化、在高期间稳定；采样应在 SCL 高电平中部而非边沿</code></pre><h2 id="spi-与-uart-模式、片选与波特率误差" tabindex="-1">SPI 与 UART：模式、片选与波特率误差 <a class="header-anchor" href="#spi-与-uart-模式、片选与波特率误差" aria-label="Permalink to &quot;SPI 与 UART：模式、片选与波特率误差&quot;">​</a></h2><p> SPI 没有像 I²C 那样的单一正式标准，通常以 Motorola 的约定为事实基准：由 CPOL（时钟空闲极性）与 CPHA（采样相位）组成 4 种模式（0–3）。模式不匹配时，接收端会在错误的边沿采样，表现为数据整体左移/右移一位或半位、数值呈“乘 2/除 2”关系。调试时先确认主从双方的 CPOL/CPHA、片选有效电平、位序（MSB/LSB first）与每帧位宽；再用片选下降沿触发抓取完整帧，检查 CS 建立/保持时间是否满足从设备手册。 </p><p> 由于 SPI 没有统一帧头，逻辑分析仪解码依赖片选（CS）分帧；若 CS 线没接、被拉低过长或每字节都翻动，解码器会把多个字节并成一帧或把一帧切成多段。多从机、菊花链与 3-wire 半双工还要额外配置。UART 的常见问题则是波特率误差与帧格式：8N1、LSB first、起始位为低、停止位为高；接收端通常在每位中点采样。按 10 位帧（1 起始 + 8 数据 + 1 停止）估算，两侧累计时钟偏差要让停止位采样点仍落在停止位内，总误差需小于约 <code>0.5/9.5 ≈ 5.26%</code>；实际应留裕量，把单侧误差控制在 ±2% 以内。 </p><pre><code>UART 波特率误差的简化估算（条件：8N1、接收端在第 0.5 位开始逐位中点采样）：
  第 k 位采样时刻约在 (k + 0.5)·Tbit；停止位（第 10 位）采样点在 9.5·Tbit
  若总速率偏差为 ε，则到停止位采样点的累计偏移 ≈ 9.5·ε·Tbit
  要求偏移小于半个位宽（0.5·Tbit）：|ε| &lt; 0.5 / 9.5 ≈ 5.26%
  两端时钟各有误差时按最坏相加：|ε_tx| + |ε_rx| &lt; 5.26%
  工程建议：每侧留一半裕量，控制在 ±2% 以内（115200 时约 ±2.3 kbps）
  举例：115200 实际 117500（+2.0%），停止位采样偏移 ≈ 0.19 bit，仍可正常接收</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 协议解码常见异常：波形证据、根因与处理（条件：逻辑分析仪阈值/采样设置正确且探头连接可靠；若怀疑模拟层问题，用示波器复核）</caption><thead><tr><th>异常现象</th><th>波形 / 解码证据</th><th>可能根因</th><th>处理</th></tr></thead><tbody><tr><td>I²C 地址无 ACK</td><td>地址字节后第 9 个时钟 SDA 为高；波形上地址与 R/W 位正确</td><td>地址写错（7 位与 8 位混用）、器件未上电/复位、地址引脚配置错、总线未释放</td><td>核对 7 位地址与左移 R/W；查电源/复位/地址引脚；用示波器看第 9 时钟实际电平</td></tr><tr><td>I²C 写数据 NACK</td><td>地址 ACK 正常，某数据字节后第 9 时钟为高</td><td>寄存器地址非法/写保护、器件忙、时钟拉伸未处理、上拉过弱使高电平未达阈值</td><td>查器件手册 ACK 条件；测上拉上升时间与阈值；确认是否支持该寄存器写</td></tr><tr><td>I²C 读最后字节 NACK</td><td>读事务最后一个数据字节后第 9 时钟为高，随后 STOP</td><td>正常：主设备用 NACK 终止读</td><td>不要把读结束 NACK 判为故障；只有写数据或地址 NACK 才需排查</td></tr><tr><td>I²C 时钟拉伸/超时</td><td>SCL 被从设备持续拉低，超出正常低电平时间</td><td>从设备忙、固件未释放、上升沿过慢、总线死锁</td><td>示波器看 SCL/SDA 模拟波形；查器件 clock stretching 支持；必要时复位总线</td></tr><tr><td>SPI 数据整体错位</td><td>读数呈 2 倍/半值关系，或整体移 1 位</td><td>CPOL/CPHA 模式不匹配、位序错、采样边沿错</td><td>核对主从模式与位序；用已知字（如 0xA5/0x5A）回环验证</td></tr><tr><td>SPI 多字节粘连或被切</td><td>解码帧长度不对，字节顺序错乱</td><td>片选未接/常低、CS 分帧设置错、DMA 连续帧</td><td>接上 CS 并按下降沿分帧；核对从设备帧长；用字触发定位</td></tr><tr><td>UART 帧错误/乱码</td><td>停止位位置为低、数据位错位；波形起始位正常</td><td>波特率偏差过大、时钟源未校准、8N1 格式不符、地线未共地</td><td>测实际位宽并反算波特率；核对格式与地；用已知串口日志对照</td></tr><tr><td>边沿抖动/偶发误码</td><td>边沿在阈值附近抖动，或解码随机错位</td><td>采样率不足、阈值设错、探头容性负载/地线、总线干扰</td><td>提高采样率与阈值合理性；缩短地线；用示波器看振铃与上升时间</td></tr></tbody></table></div><h2 id="可运行-demo-生成-i2c-波形、解码-nack-与核算上升时间" tabindex="-1">可运行 Demo：生成 I²C 波形、解码 NACK 与核算上升时间 <a class="header-anchor" href="#可运行-demo-生成-i2c-波形、解码-nack-与核算上升时间" aria-label="Permalink to &quot;可运行 Demo：生成 I²C 波形、解码 NACK 与核算上升时间&quot;">​</a></h2><p> 下面用纯标准库生成一段 10 MSa/s 采样的 I²C 波形（400 kHz、每 bit 25 点），包含三个事务：① 向 0x48 写寄存器 0x01 = 0x3C；② 从 0x48 读回 0x5A（主设备最后回 NACK，正常结束）；③ 向 0x48 写 0x00 = 0x3D，但器件在第二个数据字节回 NACK（模拟寄存器写保护/忙）。脚本按 SCL 上升沿采样 SDA 解码，区分“读结束 NACK”和“写数据 NACK”，导出 <code>i2c_decode.csv</code>，并按 4.7 kΩ/100 pF 核算 400 kHz 上升时间。<b>这是理想数字波形仿真，不含模拟上升沿、阈值与噪声</b>；运行环境为 Python 3.10+，只用标准库。 </p><pre><code>&quot;&quot;&quot;I2C 波形生成 + 协议解码 + 上拉上升时间核对（10 MSa/s 采样，纯标准库）。&quot;&quot;&quot;
import csv


def gen_i2c(fs=10_000_000, bit_samples=25):
    scl, sda = [], []

    def emit(c_scl, c_sda, n):
        scl.extend([c_scl] * n)
        sda.extend([c_sda] * n)

    def start():
        emit(1, 1, 4); emit(1, 0, 4); emit(0, 0, 4)

    def stop():
        emit(0, 1, 2); emit(0, 0, 4); emit(1, 0, 8); emit(1, 1, 8)

    def bit(b):
        emit(0, b, 12); emit(1, b, 13)

    def byte(v, ack):
        for k in range(7, -1, -1):
            bit((v &gt;&gt; k) &amp; 1)
        bit(ack)

    # 事务 1：写寄存器 0x01 = 0x3C
    start(); byte(0x90, 0); byte(0x01, 0); byte(0x3C, 0); stop()
    emit(1, 1, 10)
    # 事务 2：读回 0x5A，主设备以 NACK 结束
    start(); byte(0x91, 0); byte(0x5A, 1); stop()
    emit(1, 1, 10)
    # 事务 3：写 0x00 = 0x3D，器件对第二个数据字节回 NACK
    start(); byte(0x90, 0); byte(0x00, 0); byte(0x3D, 1); stop()
    emit(1, 1, 20)
    return scl, sda


def decode_i2c(scl, sda):
    events, i, state, bits = [], 1, &quot;IDLE&quot;, []
    while i &lt; len(scl):
        ps, cs = scl[i - 1], scl[i]
        pd, cd = sda[i - 1], sda[i]
        if ps == 1 and cs == 1 and pd == 1 and cd == 0:
            events.append((&quot;START&quot;, i)); state = &quot;ADDR&quot;; bits = []
        elif ps == 1 and cs == 1 and pd == 0 and cd == 1:
            events.append((&quot;STOP&quot;, i)); state = &quot;IDLE&quot;
        elif state in (&quot;ADDR&quot;, &quot;DATA&quot;) and ps == 0 and cs == 1:
            bits.append(sda[i])
            if len(bits) == 9:
                ack = bits[8]
                val = int(&quot;&quot;.join(str(b) for b in bits[:8]), 2)
                if state == &quot;ADDR&quot;:
                    events.append((&quot;ADDR&quot;, val &gt;&gt; 1, &quot;R&quot; if val &amp; 1 else &quot;W&quot;, ack)); state = &quot;DATA&quot;
                else:
                    events.append((&quot;DATA&quot;, val, ack))
                bits = []
        i += 1
    return events


def rise_time_check(rp=4.7e3, cb=100e-12, f_scl=400e3, limit=300e-9):
    tr = 0.8473 * rp * cb
    rp_max = limit / (0.8473 * cb)
    print(f&quot;[上拉核算] Rp={rp/1e3:.1f} kΩ, Cb={cb*1e12:.0f} pF -&gt; tr=0.8473*Rp*Cb={tr*1e9:.0f} ns, &quot;
          f&quot;{f_scl/1e3:.0f} kHz 允许 {limit*1e9:.0f} ns -&gt; {&#39;合格&#39; if tr &lt;= limit else &#39;超标&#39;}; Rp_max={rp_max/1e3:.2f} kΩ&quot;)


if __name__ == &quot;__main__&quot;:
    scl, sda = gen_i2c()
    events = decode_i2c(scl, sda)
    print(f&quot;[采样] {len(scl)} 点 @ 10 MSa/s = {len(scl)/10:.1f} µs, 400 kHz 时每 bit 25 个采样点&quot;)
    for ev in events:
        if ev[0] == &quot;START&quot;:
            print(f&quot;  START @{ev[1]}&quot;)
        elif ev[0] == &quot;STOP&quot;:
            print(f&quot;  STOP  @{ev[1]}&quot;)
        elif ev[0] == &quot;ADDR&quot;:
            print(f&quot;  ADDR  0x{ev[1]:02X} {&#39;读&#39; if ev[2] == &#39;R&#39; else &#39;写&#39;} ACK={&#39;ACK&#39; if ev[3] == 0 else &#39;NACK&#39;}&quot;)
        else:
            print(f&quot;  DATA  0x{ev[1]:02X} ACK={&#39;ACK&#39; if ev[2] == 0 else &#39;NACK&#39;}&quot;)
    direction, issues, read_end_nack = None, [], 0
    for ev in events:
        if ev[0] == &quot;ADDR&quot;:
            direction = ev[2]
            if ev[3] == 1:
                issues.append(f&quot;地址 NACK 0x{ev[1]:02X}&quot;)
        elif ev[0] == &quot;DATA&quot; and ev[2] == 1:
            if direction == &quot;R&quot;:
                read_end_nack += 1
            else:
                issues.append(f&quot;写数据 NACK 0x{ev[1]:02X}&quot;)
    print(f&quot;[解码结论] 读结束 NACK {read_end_nack} 次（主设备正常终止）；异常: {issues if issues else &#39;无&#39;}&quot;)
    with open(&quot;i2c_decode.csv&quot;, &quot;w&quot;, newline=&quot;&quot;, encoding=&quot;utf-8&quot;) as f:
        w = csv.writer(f)
        w.writerow([&quot;event&quot;, &quot;value&quot;, &quot;ack&quot;])
        for ev in events:
            w.writerow(list(ev))
    print(&quot;已导出 i2c_decode.csv&quot;)
    rise_time_check()</code></pre><p> 保存为 <code>i2c_capture_demo.py</code> 运行，预期输出如下（已在本机 Python 3.12 实际运行核对）： </p><pre><code>[采样] 1942 点 @ 10 MSa/s = 194.2 µs, 400 kHz 时每 bit 25 个采样点
  START @4
  ADDR  0x48 写 ACK=ACK
  DATA  0x01 ACK=ACK
  DATA  0x3C ACK=ACK
  STOP  @701
  START @723
  ADDR  0x48 读 ACK=ACK
  DATA  0x5A ACK=NACK
  STOP  @1195
  START @1217
  ADDR  0x48 写 ACK=ACK
  DATA  0x00 ACK=ACK
  DATA  0x3D ACK=NACK
  STOP  @1914
[解码结论] 读结束 NACK 1 次（主设备正常终止）；异常: [&#39;写数据 NACK 0x3D&#39;]
已导出 i2c_decode.csv
[上拉核算] Rp=4.7 kΩ, Cb=100 pF -&gt; tr=0.8473*Rp*Cb=398 ns, 400 kHz 允许 300 ns -&gt; 超标; Rp_max=3.54 kΩ</code></pre><p> 怎么验证与改参：把 <code>byte(0x3D, 1)</code> 的 NACK 改成 ACK，输出异常应为“无”；把读事务的 NACK 改成 ACK，解码仍能工作，但真实 I²C 主设备应在最后一个读字节回 NACK，这属于协议层检查项；把 <code>bit_samples</code> 改成 10（等效 4 MSa/s），仍可解码但边沿时间分辨率变粗；改成 2（等效 800 kSa/s）时开始接近每 bit 2 点，实际带噪声波形就会不稳定。把 <code>rp</code> 改成 2.2 kΩ、<code>cb</code> 保持 100 pF，上升时间变为约 186 ns，满足 400 kHz；把 <code>cb</code> 改成 300 pF，即使 4.7 kΩ 也会升到约 1195 ns，标准模式都超标。 </p><h2 id="触发与导出-把一次抓包变成可复查的证据" tabindex="-1">触发与导出：把一次抓包变成可复查的证据 <a class="header-anchor" href="#触发与导出-把一次抓包变成可复查的证据" aria-label="Permalink to &quot;触发与导出：把一次抓包变成可复查的证据&quot;">​</a></h2><p> 抓包要能复现，关键是触发与导出信息完整。I²C 建议用“START 条件”触发（或协议触发中的 Address Match），预触发 25%–50%，这样能看到起始前的总线空闲与上拉状态；对偶发 NACK，可用“第 9 位为高”或地址匹配触发，抓取多次直到命中。SPI 用片选下降沿、特定数据字或时钟计数触发；UART 用起始位下降沿或特定字节触发。触发阈值/迟滞要与信号边沿匹配，否则慢边沿会在阈值附近来回穿越，造成重复触发或假起始。 </p><p> 导出时至少保存：原始通道采样或可回放的捕获文件、采样率、阈值、触发条件与位置、解码配置（I²C 地址位宽、SPI 模式与位序、UART 波特率/帧格式）、时间戳与设备信息。很多逻辑分析仪支持 CSV 导出，CSV 通常只含解码后的字段（时间、协议、地址、数据、ACK/错误标志），不包含原始波形；做根因分析时两者都要留。若用脚本做批量解码，建议把每帧的起止采样点、原始位、ACK 位与解码结果一并记录，便于对照解码器与自研解析。 </p><pre><code>解码导出的最小字段建议（CSV 示例，字段名可按工具调整）：
  sample_index, time_us, event, address, rw, data, ack, note
  4,    0.4,   START, ,   ,    ,   ,  -
  21,   2.1,   ADDR,  0x48, W,  ,   ACK, -
  439,  43.9,  DATA,  ,   , 0x01, ACK, register address
  ...
  1914, 191.4, STOP,  ,   ,   ,   ,  last event
  附加元数据：fs=10 MSa/s, threshold=1.4 V, trigger=START, pretrigger=25%, decode=I2C 7-bit</code></pre><h2 id="失效反例-400-khz-i2c-偶发错位-不一定是固件" tabindex="-1">失效反例：400 kHz I²C 偶发错位，不一定是固件 <a class="header-anchor" href="#失效反例-400-khz-i2c-偶发错位-不一定是固件" aria-label="Permalink to &quot;失效反例：400 kHz I²C 偶发错位，不一定是固件&quot;">​</a></h2><p><strong>现象：</strong> 一块传感器板在 400 kHz I²C 下偶发读不到 ID，逻辑分析仪解码显示“地址 0x48 写 ACK，数据偶发错位/多出 START”；换到 100 kHz 同一块板正常。示波器看 SDA 上升沿约 400 ns，第 9 个时钟高电平期间 SDA 仍在爬升。固件同事怀疑中断打断时序，硬件同事坚持“4.7 kΩ 上拉是常用值”。 </p><p><strong>根因：</strong> 总线电容约 100 pF、上拉 4.7 kΩ，按 <code>tr ≈ 0.8473·Rp·Cb</code> 得上升时间约 398 ns，超过 Fast-mode 400 kHz 的 300 ns 限值；再叠加逻辑分析仪采样率不足（1 MSa/s，仅 2.5 点/bit）与阈值偏高（2.0 V），上升沿到达阈值的时间进一步推后，解码器在第 9 个时钟采到低电平（误判 ACK/NACK），并在边沿处产生假 START/错位。100 kHz 时位时间 10 µs，同样的上升时间占比小，所以看起来正常。 </p><p><strong>验证：</strong> 用示波器直接测 SCL/SDA 的 30%–70% 上升时间与第 9 个时钟的实际电平；把逻辑分析仪采样率提到 10 MSa/s、阈值降到约 1.4 V 或 VDD/2，复看同一波形；把上拉改为 2.2 kΩ（理论 tr ≈ 186 ns）或缩短总线/降低电容后再抓；若仍有错位，再用地址匹配/START 触发抓偶发帧，确认是否与从设备时钟拉伸或固件中断有关。理想波形 Demo 只能验证解码逻辑，不能替代这一步模拟层检查。 </p><p><strong>对策：</strong> 400 kHz 下建议总线电容与上拉按 <code>Rp_max = 300 ns / (0.8473·Cb)</code> 校核，100 pF 时选 ≤ 3.54 kΩ（常用 2.2–3.3 kΩ），同时确认低电平 VOL/VOL 与灌电流；逻辑分析仪采样率至少 4–10× SCL 频率，阈值设在合法判决区间中部；对疑似模拟层问题，用示波器同时看 SCL/SDA 上升沿、阈值交叉与第 9 时钟，而不是只盯解码后的字节。 </p><div class="callout note"><div class="callout-title">逻辑分析仪与示波器的分工</div><p>逻辑分析仪擅长“长时间、多通道、看协议状态与帧序列”，但只显示阈值后的 0/1，看不到上升时间、振铃、过冲、共模与噪声；示波器适合看边沿和模拟异常，但通道数、存储深度与协议解码能力通常不如逻辑分析仪。遇到“偶发通信错误”，合理顺序是：逻辑分析仪定位哪一帧、哪一位、哪个时刻出错；示波器在该触发点看模拟波形；必要时用 MSO 同时抓模拟与数字通道（见 <a href="/device/03-logic-analyzer/03-probing-and-mso.html">探头、MSO 与混合信号调试</a>）。</p></div><h2 id="检查清单-抓-i2c-spi-uart-的八步核对" tabindex="-1">检查清单：抓 I²C/SPI/UART 的八步核对 <a class="header-anchor" href="#检查清单-抓-i2c-spi-uart-的八步核对" aria-label="Permalink to &quot;检查清单：抓 I²C/SPI/UART 的八步核对&quot;">​</a></h2><ol class="steps"><li><b>确认电平与阈值：</b>被测逻辑族（1.8/2.5/3.3/5 V、LVDS 等）与逻辑分析仪阈值匹配；差分信号用差分探头/接收端测量。</li><li><b>算采样率：</b>每 bit 至少 5–10 点；I²C 400 kHz 取 ≥ 10 MSa/s，SPI 20 MHz 取 ≥ 200 MSa/s，UART 115200 取 ≥ 1 MSa/s。</li><li><b>算存储深度：</b>采样率 × 抓取时长 × 通道数不超过仪器深度；用触发与预触发缩短窗口，必要时分段/压缩。</li><li><b>设置协议参数：</b>I²C 7/10 位地址与 R/W、SPI CPOL/CPHA/位序/片选、UART 波特率/数据位/校验/停止位必须与固件一致。</li><li><b>设置触发：</b>I²C 用 START 或地址匹配；SPI 用 CS 下降沿/字触发；UART 用起始位或特定字节；预触发留 25%–50%。</li><li><b>查模拟层条件：</b>I²C 上拉/电容/上升时间；SPI 边沿与片选建立保持；UART 共地与线缆电容；必要时用示波器复核。</li><li><b>保存证据：</b>保留原始捕获、采样率、阈值、触发、解码配置与 CSV；CSV 与原始数据分开存，便于复算。</li><li><b>正确解读 NACK：</b>区分地址 NACK、写数据 NACK 与读结束 NACK；读结束 NACK 是主设备正常终止，不能当故障。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A（标准/规范原文、原厂数据手册/协议规范）、B（原厂应用笔记/工具文档）、C（教材/论文）、D（工程经验）标注。截至 2026-12，I²C 规范、器件时序与逻辑分析仪固件解码规则可能更新；具体阈值、上升时间限值与协议参数请以所用器件数据手册、NXP UM10204 现行版本、SPI 器件手册与逻辑分析仪官方文档为准。本页 Demo 为理想数字波形仿真，不含模拟上升沿与噪声。 </p><ul><li><strong>（A 级）NXP Semiconductors</strong>，<em>UM10204: I²C-bus specification and user manual</em>（Rev. 7.0，2021）：起始/停止、ACK/NACK、时钟拉伸、标准/快速/快速增强模式的时序与上升时间限值。</li><li><strong>（A 级）TIA-232-F</strong>，<em>Interface Between Data Terminal Equipment and Data Circuit-Terminating Equipment Employing Serial Binary Data Interchange</em>：UART/RS-232 逻辑电平、起始/停止位与波特率基础。</li><li><strong>（B 级）Motorola/Freescale</strong>，<em>SPI Block Guide V04.01</em>：SPI 的 CPOL/CPHA 四种模式、片选与移位时序约定（具体器件以各自数据手册为准）。</li><li><strong>（B 级）Texas Instruments</strong>，<em>I2C Bus Pullup Resistor Calculation</em>（Application Report SLVA689）：上拉电阻、总线电容与上升时间的工程计算。</li><li><strong>（B 级）Tektronix</strong>，<em>ABCs of Probes Primer</em> 与 <em>XYZs of Oscilloscopes Primer</em>：探头容性负载、接地与模拟波形观察对协议调试的补充。</li><li><strong>（B 级）逻辑分析仪厂商应用说明</strong>（Saleae、Teledyne LeCroy 等）：采样率、阈值、存储深度、协议触发与 CSV 导出的使用指南（以所用型号官方文档为准）。</li><li><strong>（C 级）J. Catsoulis</strong>，<em>Designing Embedded Hardware</em> 与 H. Johnson、M. Graham，<em>High-Speed Digital Design</em> 等嵌入式/高速数字教材：接口电气特性、探头负载与信号完整性基础。</li><li><strong>（D 级）工程经验</strong>：文中的 400 kHz I²C 案例、采样率起点与检查清单来自实验室调试实践，需结合具体总线电容、上拉、器件手册与项目风险调整。</li></ul>`,39)])])}const S=e(s,[["render",o]]);export{A as __pageData,S as default};
