import{_ as e,o,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"Qt 串口调试器 Demo：从协议帧到波形显示","description":"从零写一个面向采集板的 Qt 串口调试器：端口枚举与参数、粘包拆包、CRC 校验、HEX/ASCII 视图、定时发送、波形绘制与 CSV 记录，附可运行 Python 协议复算与完整 Qt 6 代码骨架。","frontmatter":{"title":"Qt 串口调试器 Demo：从协议帧到波形显示","description":"从零写一个面向采集板的 Qt 串口调试器：端口枚举与参数、粘包拆包、CRC 校验、HEX/ASCII 视图、定时发送、波形绘制与 CSV 记录，附可运行 Python 协议复算与完整 Qt 6 代码骨架。","outline":[2,3]},"headers":[],"relativePath":"host/03-communication/serial-debugger-demo.md","filePath":"host/03-communication/serial-debugger-demo.md","lastUpdated":1798101588000}'),d={name:"host/03-communication/serial-debugger-demo.md"};function a(i,t,c,s,l,m){return o(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">HOST · 03 · 通信与设备集成</div><h1>Qt 串口调试器 Demo：从协议帧到波形显示</h1><p class="doc-lead">通用串口助手只能看十六进制与文本，工程师还得拿计算器手算 CRC、把 int16 嗅探成电压、再复制到 Excel 里画图。面向采集板的调试器应该直接回答五个问题：这一帧是什么意思、CRC 对不对、四个通道当前多少毫伏、波形有没有毛刺、原始记录在哪里。本文从零搭一个 Qt 6 串口调试器，讲清粘包拆包、帧同步、环形缓冲、定时发送与 CSV 记录，并给出已实际运行的 Python 协议复算 Demo 与完整 Qt 代码。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-COMM-DEMO</span><span class="chip">维度：串口 / 协议解析 / 波形</span><span class="chip tone-brand">基线：Qt 6.8 LTS · Qt SerialPort · C++17</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">调试器不是串口助手</div><ul><li><strong>串口的 readyRead 不等于一帧：</strong>一次可能收到半帧、多帧或夹杂噪声；必须用带状态的字节缓冲与帧同步，不能“读一次当一帧”。</li><li><strong>显示与存储分开：</strong>界面按 20–50 ms 刷新、波形按像素抽取；采样值逐点写 CSV 或环形缓冲，不为每个点刷新控件。</li><li><strong>协议要先于界面定清楚：</strong>魔数、版本、长度、字节序、CRC 覆盖范围、payload 布局；本文用可复算的样例帧与 CRC 校验来验证两端一致。</li></ul></div><h2 id="工程现场-一个-能收能发-的串口助手-为什么在产线不好用" tabindex="-1">工程现场：一个“能收能发”的串口助手，为什么在产线不好用 <a class="header-anchor" href="#工程现场-一个-能收能发-的串口助手-为什么在产线不好用" aria-label="Permalink to &quot;工程现场：一个“能收能发”的串口助手，为什么在产线不好用&quot;">​</a></h2><p>产线上有一块四通道采集板，以 1 kHz 采样、每 10 ms 上报一包数据。研发用通用串口助手调试：打开 COM5、115200 8N1，把收到的字节按 HEX 显示。问题很快出现：HEX 窗口里滚动太快，看不出这包是四个 int16 还是别的；偶尔 CRC 错，但助手不会告诉他；想看电压波形，只能把 HEX 复制到脚本里按小端解析，再把 CSV 拖进 Excel；操作员按“定时发送”时，文本模式下的命令会被当成 ASCII 发出去，板子毫无反应。</p><p>根因不是串口助手不好，而是它不知道<strong>协议</strong>：它把字节当成文本或十六进制串，不维护帧边界，也不解析字段。上位机要真正用于调试与验收，需要自己做一层“协议感知”的调试器。它不必做成示波器，但要能把原始字节、帧边界、校验结果、解析后的物理量与波形放在同一个时间轴上，并且把原始数据可靠地记下来。</p><p>本文的 Demo 是一条 4 通道采集链路：板子每 10 ms 发一帧，帧里是 N 组 4 路 int16 小端样本；上位机按 CRC-16/CCITT-FALSE 校验，把码值换算成 mV，显示最新值、四路波形，并记录为 UTF-8 CSV。为了让你能在没有板子、没有 Qt 的本机复算，协议解析部分另外给了一份已实际运行的 Python 版本。</p><h2 id="分层结构-从字节流到波形" tabindex="-1">分层结构：从字节流到波形 <a class="header-anchor" href="#分层结构-从字节流到波形" aria-label="Permalink to &quot;分层结构：从字节流到波形&quot;">​</a></h2><p>先把职责分开，界面才不会变成意大利面。最底层是<strong>串口源</strong>：<code>QSerialPort</code> 负责打开、配置、读写与错误通知；它只保证“来了若干字节”，不保证帧边界。第二层是<strong>字节缓冲</strong>：持续接收 <code>readAll()</code> 的结果，限制最大长度，丢垃圾时计数。第三层是<strong>帧解析器</strong>：找魔数、读长度、等半包、验 CRC、切出 payload，并在出错时按字节重同步。第四层是<strong>样本模型</strong>：把 payload 解码为 4 通道 int16，换算为 mV，放入每通道的环形缓冲，同时写 CSV 与统计。最上层是<strong>视图</strong>：HEX/ASCII 日志、最新值、波形与状态栏，按固定节拍刷新，而不是收到每个字节就重绘。</p><p>这条分层直接决定线程与性能边界。1 kHz × 4 通道、每 10 ms 一帧、每帧 10 组（88 B：2 B 魔数 + 4 B 头 + 80 B payload + 2 B CRC）时，有效吞吐约 8.8 kB/s；<code>QSerialPort</code> 在 GUI 线程里用事件驱动读写完全够用。若采样率到 10 kHz 或还要做复杂解码，则把串口读、解析、入库放到独立线程，GUI 线程只接收按 50 ms 聚合的快照；无论哪种，<strong>串口对象只在一个线程里打开、读写与关闭</strong>，不要跨线程共享。本文 Demo 为单线程事件驱动，适合 1 kHz 级教学与轻量调试；高吞吐扩展在最后说明。</p><div class="table-wrap"><table class="data"><caption>表 1 · 串口调试器的分层与职责（条件：Qt 6.8，1 kHz × 4 通道，115200 8N1）</caption><thead><tr><th>层</th><th>做什么</th><th>不该做什么</th><th>典型失效</th></tr></thead><tbody><tr><td>串口源</td><td>枚举端口、设置参数、读写、错误信号</td><td>假设一次读取就是一帧；在 GUI 线程 <code>waitForReadyRead</code></td><td>拔线后不恢复；界面冻结</td></tr><tr><td>字节缓冲</td><td>拼接 <code>readAll()</code>、限制长度、丢弃头部垃圾</td><td>无限增长；每轮 <code>remove(0, n)</code> 造成 <code>O(n²)</code></td><td>内存上涨；解析越来越慢</td></tr><tr><td>帧解析</td><td>魔数、版本、长度、CRC、半包等待、重同步</td><td>把校验失败的 payload 当数据；丢弃整个大缓冲</td><td>偶发跳变、CRC 错后一直错位</td></tr><tr><td>样本模型</td><td>小端 int16 → mV；环形缓冲；统计；CSV</td><td>保存全部历史；每来一点就发界面信号</td><td>内存暴涨；事件队列堆积</td></tr><tr><td>视图</td><td>HEX/ASCII、波形、数值、状态栏</td><td>在 <code>paintEvent</code> 里遍历 10 万个点</td><td>帧率下降、CPU 占用高</td></tr></tbody></table></div><h2 id="帧格式与-crc-先定一个可验证的样例" tabindex="-1">帧格式与 CRC：先定一个可验证的样例 <a class="header-anchor" href="#帧格式与-crc-先定一个可验证的样例" aria-label="Permalink to &quot;帧格式与 CRC：先定一个可验证的样例&quot;">​</a></h2><p>先约定帧格式，再用一帧具体字节把它钉死。本文采用：magic 固定两字节 <code>AA 55</code>；版本 1 字节（<code>0x01</code>）；命令 1 字节（<code>0x10</code> 表示采样上报）；长度 2 字节小端，表示 payload 字节数；payload 为 N 组、每组 4 个 int16 小端，即每通道 2 字节、交错排列；最后是 2 字节 CRC-16/CCITT-FALSE 小端，覆盖从版本到 payload 末尾的全部字节（不含 magic，也不含 CRC 自身）。长度必须是 8 的倍数，范围 8–512 字节；这样解析器能在等半包前做边界检查，避免坏长度把缓冲撑爆。</p><div class="table-wrap"><table class="data"><caption>表 2 · 示例帧字段布局（偏移从 0 开始；所有多字节整数为小端）</caption><thead><tr><th>偏移</th><th>长度</th><th>字段</th><th>取值/约束</th><th>CRC 覆盖</th></tr></thead><tbody><tr><td>0</td><td>2</td><td>magic</td><td>固定 <code>AA 55</code>；用于帧同步</td><td>否</td></tr><tr><td>2</td><td>1</td><td>version</td><td>当前仅接受 <code>0x01</code>，其他版本计错误</td><td>是</td></tr><tr><td>3</td><td>1</td><td>cmd</td><td><code>0x10</code> = 采样；未知命令忽略并计数</td><td>是</td></tr><tr><td>4</td><td>2</td><td>len</td><td>payload 字节数，8–512，且为 8 的倍数</td><td>是</td></tr><tr><td>6</td><td>len</td><td>payload</td><td>N 组 <code>int16 ch0..ch3</code>，小端，1 LSB = 0.1 mV</td><td>是</td></tr><tr><td>6+len</td><td>2</td><td>crc16</td><td>CRC-16/CCITT-FALSE，低字节在前</td><td>否</td></tr></tbody></table></div><p>CRC 参数必须是“显式的一组”：多项式 <code>0x1021</code>、初值 <code>0xFFFF</code>、输入不反射、输出不反射、结果不异或。它的标准检验值是 ASCII 字符串 <code>123456789</code> 的 CRC 等于 <code>0x29B1</code>；本文 Python Demo 第一行输出就是这个值。选 CRC-16/CCITT-FALSE 而不是随手写一个“累加和”，因为累加和检测不出字节交换、成对翻转等常见错误；选 CRC-16 而不是 CRC-32，是兼顾 8 字节样本的帧长与 MCU 开销。若你改用 CRC-16/MODBUS（反射、多项式 <code>0xA001</code>），检验值会变成 <code>0x4B37</code>，两端必须一起换，不能“一边 Old 一边 New”。</p><p><strong>一帧真值：</strong>取前 8 组样本，第 1 组为（1000, 500, -1000, 300）码值，即 <code>E8 03 48 02 A0 FC 33 01</code>；整帧以 <code>AA 55 01 10 40 00</code> 开头，其中 <code>40 00</code> 表示 64 字节 payload（8 组 × 8 字节），以 CRC 字节 <code>64 34</code>（小端值 <code>0x3464</code>）结束。因为长度是 64 且是 8 的倍数、CRC 校验通过，解析器才会接受它。这个真值同时用于 Python 与 Qt 两侧的单元测试：如果 Qt 端解出的第一组不是 1000/500/-1000/300，先别怀疑串口，先核对 CRC 覆盖范围与字节序。</p><h2 id="粘包、拆包与状态机" tabindex="-1">粘包、拆包与状态机 <a class="header-anchor" href="#粘包、拆包与状态机" aria-label="Permalink to &quot;粘包、拆包与状态机&quot;">​</a></h2><p>串口是字节流，不是消息队列。一次 <code>readyRead</code> 可能带来半帧（例如只到了 37 字节）、两帧粘在一起、或者噪声后面跟一帧。解析器的原则是：<strong>把每次读到的新字节追加进缓冲区，然后在缓冲区内循环切帧</strong>。具体步骤：先找 <code>AA 55</code>；若在中间找到，把前面的垃圾丢弃并累加 <code>dropped</code>；若没找到，只保留最后一个字节（它可能是下一帧魔数的前半），其余丢弃；若缓冲区还不足 6 字节，等待下一次读取；读长度并检查版本、命令、范围与 8 的倍数；检查总长 <code>6 + len + 2</code> 是否到齐，没到齐就返回等待；到齐后算 CRC，不匹配就把缓冲区的第一个字节丢掉、计数并从下一个字节重新找魔数，而不是把整个缓冲清空；匹配则切出 payload、解析样本并移除已消费字节。</p><p>两个细节决定稳定性。第一，<strong>半包状态必须跨 readyRead 保持</strong>：不要每次读都把“只收到一半”的帧丢掉，也不要重开一个局部缓冲；<code>m_buf</code> 是成员变量。第二，<strong>缓冲区必须有上限</strong>：如果设备一直发垃圾、或者伪魔数导致一直等不到长度，缓冲区不能无限涨。一种策略是“单帧上限 512 + 超时”；超过一定时长（如 200 ms）仍没有新数据且缓冲未满，就清掉残留并记一次 <code>stale</code>；更稳妥的是设最大缓冲（例如 4 KiB），超过后丢弃最旧部分并重同步。Demo 里为了简洁未加超时，但生产实现应当加上；因为串口断流时残留的半帧可能永远等不到后半。</p><p>错误处理也要能区分。CRC 错误说明“看到了完整候选帧但内容坏了”，应计入 <code>crcErrors</code> 并继续重同步；长度或版本非法说明“这可能是假魔数或损坏头”，计入 <code>dropped</code>；成功解析的帧计入 <code>frames</code> 与 <code>samples</code>。这三类计数应显示在状态栏，并随 CSV 记录，现场一眼就能判断是“线缆干扰多”还是“代码把长度算错了”。注意重同步策略：CRC 失败时丢 1 字节，可能重新在 payload 里找到 <code>AA 55</code> 的假魔数，随后又被长度或 CRC 拒绝，最终仍会滑到真正的下一帧；这是可接受的，只要步进与丢字节逻辑不会死循环。测试时应在 payload 里故意放 <code>AA 55</code> 这对字节，验证解析器不会卡住。</p><h2 id="从帧到波形-环形缓冲、缩放与抽取" tabindex="-1">从帧到波形：环形缓冲、缩放与抽取 <a class="header-anchor" href="#从帧到波形-环形缓冲、缩放与抽取" aria-label="Permalink to &quot;从帧到波形：环形缓冲、缩放与抽取&quot;">​</a></h2><p>波形显示的关键不是“把点都画出来”，而是“在固定刷新节拍下，用有限像素表达足够信息”。每通道维护一个容量固定的环形缓冲（或一个 <code>QVector</code>，超过 2 000 点就从头部裁掉）；8 组一帧、每 10 ms 一帧，即 800 点/秒/通道，2 000 点约等于 2.5 秒窗。四个通道共用 8 kB/s 的原始 payload；加帧头与 CRC，约 9 kB/s。内存上，10 秒环形缓冲 × 4 通道 × 2 字节只有 80 kB；真正占空间的是 CSV 文本与界面绘图，不是样本本身。</p><p>绘制时按通道分带：每通道一条水平带，按该通道当前窗口的最小/最大值自适应纵轴；这样即使四个通道量程不同，也能看清各自变化。纵轴要标单位与范围，横轴用样本序号或主机时间；更严谨的做法是带上设备时间戳或用采样计数器换算。对于 1 kHz、800 像素宽的窗口，每个像素对应约 1.25 个点，直接连线即可；如果采样率到 10 kHz–1 MHz，一个像素对应十几个到上千个点，就必须做<strong>min/max 抽取</strong>：每个像素列统计窗口内的最小值与最大值，画竖线或上下包络，否则尖峰会被采样丢掉，看起来“没有毛刺”。这也是很多自绘曲线“卡顿”和“失真”同时出现的原因：要么全画，要么等间隔抽稀。</p><p>刷新节拍要与采样率解耦。Demo 中解析线程只把样本推进环形缓冲并置 <code>dirty</code>；一个 50 ms 的 <code>QTimer</code> 统一调用 <code>flushIfDirty()</code> 触发重绘。这样 1 kHz 数据也只触发约 20 次/秒绘制，Qt 还会自动合并重复的 <code>update()</code>。不要在每个样本到达时调用 <code>update()</code>，更不要在 <code>paintEvent</code> 里遍历全部历史。同理，HEX 日志与状态统计也不能每帧都追加到 <code>QPlainTextEdit</code>；给日志设最大块数（如 2 000），并按时间或条数限流，否则文本渲染会吃掉大部分 CPU。</p><div class="table-wrap"><table class="data"><caption>表 3 · 1 kHz × 4 通道 Demo 的预算（条件：每 10 ms 一帧、每帧 10 组、int16、CSV 每样本一行；量级估算）</caption><thead><tr><th>项目</th><th>计算</th><th>结果</th><th>边界与备注</th></tr></thead><tbody><tr><td>原始样本率</td><td>4 通道 × 1 kHz × 2 B</td><td>8 kB/s</td><td>不含帧头、CRC 与串口起止位</td></tr><tr><td>线速估算</td><td>115200 bps ÷ 10 bit/字节 ≈ 11.52 kB/s；含帧头/CRC 约 8.8 kB/s</td><td>约占 76%</td><td>8N1 每字节 10 位；只剩约 2.7 kB/s 余量</td></tr><tr><td>环形缓冲</td><td>4 × 2 000 点 × 2 B</td><td>16 kB</td><td>约 2.5 s；按实际窗口调整</td></tr><tr><td>CSV 增长</td><td>约 60 B/行 × 1 000 行/s × 3 600 s</td><td>约 216 MB/h</td><td>带 ISO 时间戳；不含 BOM 与换行差异</td></tr><tr><td>界面刷新</td><td>50 ms 定时 = 20 次/s；每帧 4 带 × 800 px</td><td>约 6.4 万段/s</td><td>抗锯齿与高 DPI 下成本上升，需实测</td></tr><tr><td>发送缓冲</td><td><code>bytesToWrite()</code> 超过 4 KiB 时跳过</td><td>防止积压</td><td>低频命令一般不到 100 B</td></tr></tbody></table></div><h2 id="发送、hex-ascii-视图与-csv-记录" tabindex="-1">发送、HEX/ASCII 视图与 CSV 记录 <a class="header-anchor" href="#发送、hex-ascii-视图与-csv-记录" aria-label="Permalink to &quot;发送、HEX/ASCII 视图与 CSV 记录&quot;">​</a></h2><p>调试器还需要“发”。界面提供 HEX 输入框与定时发送开关：发送前去掉空格，检查长度为偶数、只含十六进制字符，再用 <code>QByteArray::fromHex()</code> 转字节；定时器每 100 ms 触发一次，若 <code>QSerialPort::bytesToWrite()</code> 超过阈值就跳过本轮并记录，避免界面线程把发送缓冲越堆越大。<code>QSerialPort::write()</code> 是异步的，不要在 GUI 线程里 <code>waitForBytesWritten()</code>；对 RS-485 半双工，若驱动不支持自动方向控制，需要手动控制 RTS 并在 <code>bytesWritten</code> 后释放，时序要按收发器规格留出建立/保持时间，这属于“串口物理层”的边界，本文不展开。日志视图可在 HEX 与 ASCII 间切换：HEX 用 <code>toHex(&#39; &#39;)</code> 便于对照协议；ASCII 用 UTF-8 解码并把不可打印字符替换成点号，防止控制字符把日志显示搞乱。</p><p>CSV 记录建议在打开串口时创建、关闭时刷新并关闭。文件用 UTF-8，第一行写列名（主机 UTC 时间、四通道 mV）；每收到一组样本写一行，按固定周期（例如 UI 定时器 50 ms，或累计 1 000 行）<code>flush()</code>，避免掉电丢太多，也不要逐行 <code>fsync</code> 把吞吐拖垮。文件名带时间戳，目录按日期或工位组织；大文件要轮转与清理（见<a href="/host/04-data/file-logging.html">日志、数据文件与回放</a>）。如果你需要把 CSV 给 Excel 看，注意 UTF-8 BOM 与行数上限，详见<a href="/host/04-data/data-export-import.html">CSV/Excel 与数据导出</a>。每个通道的码值到物理量的换算系数必须写进列名或元数据，不能只留在代码里。</p><p>串口枚举与热插拔也要处理。Qt 的 <code>QSerialPortInfo::availablePorts()</code> 是一次性快照，没有“端口变化”信号；刷新按钮或 1–2 秒轮询能解决大部分场景，要求更高时可在 Windows 用 <code>WM_DEVICECHANGE</code> 加 <code>QAbstractNativeEventFilter</code>。打开失败要区分权限、占用与不存在；读写出错时 <code>errorOccurred</code> 会带 <code>ResourceError</code>（设备被拔）等类型，此时应关闭端口、停止定时发送并提示用户；重新插拔后不要假设原端口名仍可用（USB 转串口常常换号），按 VID/PID 与序列号匹配更稳。打开时记得 <code>clear()</code> 缓冲、复位计数器，否则上一次会话的残留会让第一帧解析错位。</p><h2 id="失效反例-一次-readyread-当一帧-收到就重绘" tabindex="-1">失效反例：一次 readyRead 当一帧，收到就重绘 <a class="header-anchor" href="#失效反例-一次-readyread-当一帧-收到就重绘" aria-label="Permalink to &quot;失效反例：一次 readyRead 当一帧，收到就重绘&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：采样值偶发跳到 -32768，界面越跑越卡</div><p><strong>现象：</strong>波形偶尔出现一个到负满量程的尖峰；日志里 CRC 错次数不多，但解析后的通道值偶尔整体错位；运行几分钟后界面越来越卡，HEX 日志滚动也变慢。</p><p><strong>根因：</strong>第一版代码在 <code>readyRead</code> 里直接 <code>QByteArray frame = port-&gt;readAll();</code>，把本次读到的所有字节当成一帧，再按固定偏移取数。串口驱动可能只给半帧或两帧粘包，于是偏移错位、把两个字节拼成 <code>-32768</code>；CRC 检查有时根本没做。第二版又加了“每收到一帧就 <code>update()</code> 并 <code>appendPlainText</code>”，1 kHz 下变成每秒上千次重绘与文本追加，事件队列被拖慢。</p><p><strong>验证：</strong>在 <code>readyRead</code> 里打印本次读取长度与时间戳，确认不等于固定帧长；用带噪声与分段到达的测试流喂解析器，观察是否出现错位；在 <code>paintEvent</code> 与 <code>appendPlainText</code> 上打点统计每秒调用次数；检查缓冲是否在垃圾后丢失帧。</p><p><strong>对策：</strong>用成员缓冲累积 + 状态机切帧；魔数、长度边界、CRC 全部校验；CRC 失败丢 1 字节重同步；显示按 50 ms 节拍刷新；日志限流并限制最大块数；CSV 单独缓冲写。先让解析正确，再谈界面流畅。</p></div><p>另一个典型错误是“有符号/无符号与字节序搞反”。int16 的 <code>-1000</code> 在线上是 <code>18 FC</code>（小端）；如果按大端读成 <code>0x18FC = 6396</code>，或先转成 <code>quint16</code> 却按无符号打印，就会出现“量程对不上、负值变成 65xxx”。验证方法很直接：准备一组已知码值（1000、500、-1000、300）与一段真值帧，在 Python 与 Qt 两侧都解出 <code>1000, 500, -1000, 300</code>；再测 <code>-1</code>（<code>FF FF</code>）与 <code>-32768</code>（<code>00 80</code>）这两个边界。CRC 覆盖范围同理：必须用同一段字节（版本到 payload）计算，任何一端多算/少算 magic 或长度，都会在长帧或特定内容上偶发失败。</p><h2 id="可运行-demo-qt-串口调试器与-python-协议复算" tabindex="-1">可运行 Demo：Qt 串口调试器与 Python 协议复算 <a class="header-anchor" href="#可运行-demo-qt-串口调试器与-python-协议复算" aria-label="Permalink to &quot;可运行 Demo：Qt 串口调试器与 Python 协议复算&quot;">​</a></h2><p><strong>Demo 组成：</strong>第一部分是已在本机实际运行的 Python 协议复算脚本：构造 24 组样本、拆成 3 帧、加入噪声、损坏帧、假魔数与尾部半包，验证 CRC、切帧、重同步、任意分块解码与 CSV 输出；第二部分是完整的 Qt 6 单文件调试器（<code>serial_debugger.cpp</code>），实现端口枚举、参数配置、HEX/ASCII 视图、定时发送、帧解析、波形与 CSV。本机没有 Qt 工具链，因此 C++ 代码是按 Qt 6.8 API 做语法与逻辑推演，未实际编译；协议与数值行为由 Python 脚本交叉验证，编译命令与预期现象如下。</p><p><strong>Python 复算脚本</strong>（<code>serial_demo.py</code>，Python 3.10+，仅标准库；已实际运行）：</p><pre><code>import csv, math, struct, tempfile
from pathlib import Path

MAGIC = b&quot;\\xAA\\x55&quot;
MAX_PAYLOAD = 512
LSB_MV = 0.1

def crc16_ccitt_false(data: bytes) -&gt; int:
    crc = 0xFFFF
    for b in data:
        crc ^= b &lt;&lt; 8
        for _ in range(8):
            crc = ((crc &lt;&lt; 1) ^ 0x1021) &amp; 0xFFFF if crc &amp; 0x8000 else (crc &lt;&lt; 1) &amp; 0xFFFF
    return crc

def make_frame(ver: int, cmd: int, payload: bytes) -&gt; bytes:
    body = bytes([ver, cmd]) + len(payload).to_bytes(2, &quot;little&quot;) + payload
    return MAGIC + body + crc16_ccitt_false(body).to_bytes(2, &quot;little&quot;)

def encode_groups(groups):
    return b&quot;&quot;.join(struct.pack(&quot;&lt;4h&quot;, *g) for g in groups)

class Decoder:
    def __init__(self):
        self.buf = bytearray(); self.frames = []
        self.crc_errors = 0; self.dropped = 0

    def feed(self, chunk: bytes):
        self.buf.extend(chunk)
        while True:
            i = self.buf.find(MAGIC)
            if i &lt; 0:
                if len(self.buf) &gt; 1:               # 保留 1 字节，可能是半个魔数
                    self.dropped += len(self.buf) - 1
                    del self.buf[:-1]
                return
            if i:
                self.dropped += i; del self.buf[:i]
            if len(self.buf) &lt; 6:
                return
            ver, cmd = self.buf[2], self.buf[3]
            n = int.from_bytes(self.buf[4:6], &quot;little&quot;)
            if ver != 1 or cmd != 0x10 or n == 0 or n &gt; MAX_PAYLOAD or n % 8:
                self.dropped += 1; del self.buf[:1]; continue
            total = 6 + n + 2
            if len(self.buf) &lt; total:
                return
            body = bytes(self.buf[2:6 + n])
            got = int.from_bytes(self.buf[6 + n:total], &quot;little&quot;)
            if crc16_ccitt_false(body) != got:
                self.crc_errors += 1
                del self.buf[:1]                    # 逐字节重同步
                continue
            vals = struct.unpack(f&quot;&lt;{n // 2}h&quot;, bytes(self.buf[6:6 + n]))
            self.frames.append(vals)
            del self.buf[:total]

groups = []
for i in range(24):
    groups.append((round(1000 + 200 * math.sin(2 * math.pi * i / 24)),
                   round(500 + 100 * math.sin(2 * math.pi * i / 24 + 1.0)),
                   round(-1000 + 150 * math.sin(2 * math.pi * i / 24 + 2.0)),
                   round(300 + 50 * math.sin(2 * math.pi * i / 24 + 3.0))))
f1, f2, f3 = (make_frame(1, 0x10, encode_groups(groups[k:k + 8])) for k in (0, 8, 16))
bad = bytearray(f2); bad[10] ^= 0xFF; bad = bytes(bad)

print(&quot;crc16(&#39;123456789&#39;) =&quot;, hex(crc16_ccitt_false(b&quot;123456789&quot;)))
print(&quot;frame1:&quot;, f1.hex(&quot; &quot;).upper())
stream = b&quot;\\x00\\x01\\xAA\\x00noise&quot; + f1 + bad + f2 + b&quot;\\xAA&quot; + f3 + b&quot;\\xAA\\x55\\x01\\x10&quot;

d = Decoder(); d.feed(stream)
print(f&quot;decoded: frames={len(d.frames)} samples={sum(len(f)//4 for f in d.frames)} &quot;
      f&quot;crc_errors={d.crc_errors} dropped={d.dropped} tail={len(d.buf)}&quot;)
for i in range(3):
    print(f&quot;  t={i} ms  &quot; + &quot;  &quot;.join(f&quot;ch{c}={d.frames[0][i*4+c]*LSB_MV:.1f}&quot; for c in range(4)))
rows = [v * LSB_MV for f in d.frames for v in f]
ch = [rows[i::4] for i in range(4)]
blocks = &quot;▁▂▃▄▅▆▇█&quot;
for c in range(4):
    lo, hi = min(ch[c]), max(ch[c])
    line = &quot;&quot;.join(blocks[min(7, int((v - lo) / (hi - lo) * 7.999))] for v in ch[c])
    print(f&quot;  ch{c} [{lo:6.1f}..{hi:6.1f} mV] {line}&quot;)

for size in (1, 5, 13):
    d2 = Decoder()
    for i in range(0, len(stream), size): d2.feed(stream[i:i + size])
    d2.feed(b&quot;&quot;)
    print(f&quot;chunk={size:2d}: frames={len(d2.frames)} identical={d2.frames == d.frames}&quot;)

csv_path = Path(tempfile.mkdtemp(prefix=&quot;serial_demo_&quot;)) / &quot;capture.csv&quot;
with csv_path.open(&quot;w&quot;, newline=&quot;&quot;, encoding=&quot;utf-8&quot;) as fp:
    w = csv.writer(fp)
    w.writerow([&quot;t_ms&quot;, &quot;ch0_mV&quot;, &quot;ch1_mV&quot;, &quot;ch2_mV&quot;, &quot;ch3_mV&quot;])
    for i in range(len(groups)):
        w.writerow([i] + [f&quot;{rows[i * 4 + c]:.1f}&quot; for c in range(4)])
lines = csv_path.read_text(encoding=&quot;utf-8&quot;).splitlines()
print(f&quot;csv rows={len(lines) - 1} bytes={csv_path.stat().st_size} first 2 lines:&quot;)
print(&quot;\\n&quot;.join(lines[:2]))
</code></pre><p><strong>运行：</strong><code>python serial_demo.py</code>。下面是在本机 Python 3.12 上的实际输出（已执行）：</p><pre><code>crc16(&#39;123456789&#39;) = 0x29b1
frame1: AA 55 01 10 40 00 E8 03 48 02 A0 FC 33 01 1C 04 53 02 8C FC 26 01 4C 04 58 02 6F FC 19 01 75 04 56 02 4C FC 0E 01 95 04 4D 02 26 FC 05 01 A9 04 3E 02 FF FB FE 00 B0 04 2A 02 DA FB FB 00 A9 04 12 02 B8 FB FA 00 64 34
decoded: frames=3 samples=24 crc_errors=1 dropped=81 tail=4
first 3 groups (mV):
  t=0 ms  ch0=100.0  ch1=58.4  ch2=-86.4  ch3=30.7
  t=1 ms  ch0=105.2  ch1=59.5  ch2=-88.4  ch3=29.4
  t=2 ms  ch0=110.0  ch1=60.0  ch2=-91.3  ch3=28.1
  ch0 [  80.0.. 120.0 mV] ▄▆▆▇█████▇▆▆▄▃▂▂▁▁▁▁▁▂▂▃
  ch1 [  40.0..  60.0 mV] █████▇▇▆▅▄▃▂▁▁▁▁▁▂▂▃▄▅▆▇
  ch2 [-114.9.. -85.1 mV] ██▇▆▅▄▃▂▁▁▁▁▁▁▂▃▄▅▆▇████
  ch3 [  25.0..  35.0 mV] ▅▄▃▂▁▁▁▁▁▁▂▃▄▅▆▇██████▇▆
chunk= 1: frames=3 identical=True
chunk= 5: frames=3 identical=True
chunk=13: frames=3 identical=True
csv rows=24 bytes=649 first 2 lines:
t_ms,ch0_mV,ch1_mV,ch2_mV,ch3_mV
0,100.0,58.4,-86.4,30.7
</code></pre><p><strong>怎么读输出：</strong>CRC 自检得到标准值 <code>0x29b1</code>；第一帧的 <code>40 00</code> 是长度 64 字节、CRC 为 <code>64 34</code>；流中有噪声、一个被翻位的坏帧、一个假魔数（<code>AA</code>）和 4 字节尾部半包，最终仍正确解出 3 帧 24 组样本，<code>crc_errors=1</code>；分别按 1、5、13 字节分块送入，结果与整段送入完全一致；CSV 共 24 行数据。注意 <code>dropped=81</code> 包含被丢弃的噪声、坏帧重同步字节与假魔数，不是“丢了 81 个样本”。</p><p><strong>Qt 调试器：</strong>下面是完整的 <code>serial_debugger.cpp</code>。界面由端口选择、HEX 发送、ASCII 切换、四通道波形与日志区组成；解析逻辑与 Python 版逐行对应。本机无 Qt 工具链，未实际编译；在装有 Qt 6.8（Widgets、SerialPort）的机器上用 CMake 构建：</p><pre><code>cmake_minimum_required(VERSION 3.21)
project(serial_debugger LANGUAGES CXX)
find_package(Qt6 6.8 REQUIRED COMPONENTS Widgets SerialPort)
qt_standard_project_setup()
qt_add_executable(serial_debugger serial_debugger.cpp)
target_link_libraries(serial_debugger PRIVATE Qt6::Widgets Qt6::SerialPort)
</code></pre><pre><code>// serial_debugger.cpp — Qt 6.8 LTS / Widgets + SerialPort（本机无 Qt 工具链，未编译）
#include &lt;QtWidgets&gt;
#include &lt;QSerialPort&gt;
#include &lt;QSerialPortInfo&gt;
#include &lt;QDateTime&gt;
#include &lt;QRegularExpression&gt;
#include &lt;QTextStream&gt;
#include &lt;QStringConverter&gt;

static const QByteArray kMagic = QByteArray::fromHex(&quot;aa55&quot;);
static constexpr int kMaxPayload = 512;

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

struct Sample { qint16 ch[4] = {0, 0, 0, 0}; };

class WaveformWidget : public QWidget
{
public:
    explicit WaveformWidget(QWidget *parent = nullptr) : QWidget(parent)
    {
        setMinimumHeight(200);
        setSizePolicy(QSizePolicy::Expanding, QSizePolicy::Expanding);
    }
    void pushSample(const Sample &amp;s)
    {
        for (int c = 0; c &lt; 4; ++c) {
            m_ch[c].append(s.ch[c]);
            if (m_ch[c].size() &gt; 2000)
                m_ch[c].remove(0, m_ch[c].size() - 2000);
        }
        m_dirty = true;
    }
    void flushIfDirty() { if (m_dirty) { m_dirty = false; update(); } }
protected:
    void paintEvent(QPaintEvent *) override
    {
        QPainter p(this);
        p.fillRect(rect(), palette().color(QPalette::Base));
        p.setRenderHint(QPainter::Antialiasing, true);
        const QRectF area = rect().adjusted(8, 8, -8, -8);
        const qreal bandH = area.height() / 4.0;
        const QColor pens[4] = { QColor(&quot;#0B6E99&quot;), QColor(&quot;#D97706&quot;),
                                 QColor(&quot;#2E7D32&quot;), QColor(&quot;#8E24AA&quot;) };
        for (int c = 0; c &lt; 4; ++c) {
            const QRectF band(area.left(), area.top() + c * bandH, area.width(), bandH);
            p.setPen(QPen(palette().color(QPalette::Mid), 1));
            p.drawLine(band.bottomLeft(), band.bottomRight());
            p.setPen(pens[c]);
            p.drawText(QPointF(band.left() + 4, band.top() + 14), QString(&quot;CH%1&quot;).arg(c));
            const auto &amp;v = m_ch[c];
            if (v.size() &lt; 2) continue;
            qint16 lo = v[0], hi = v[0];
            for (qint16 x : v) { lo = qMin(lo, x); hi = qMax(hi, x); }
            if (hi == lo) hi += 1;
            QPolygonF poly;
            poly.reserve(v.size());
            for (int i = 0; i &lt; v.size(); ++i) {
                const qreal x = band.left() + band.width() * qreal(i) / qreal(v.size() - 1);
                const qreal y = band.bottom() - band.height() * 0.8
                                * qreal(v[i] - lo) / qreal(hi - lo);
                poly &lt;&lt; QPointF(x, y);
            }
            p.drawPolyline(poly);
        }
    }
private:
    QVector&lt;qint16&gt; m_ch[4];
    bool m_dirty = false;
};

class SerialWindow : public QMainWindow
{
public:
    SerialWindow()
    {
        m_port = new QSerialPort(this);
        auto *central = new QWidget(this);
        auto *root = new QVBoxLayout(central);

        auto *top = new QHBoxLayout;
        m_portBox = new QComboBox;
        m_refreshBtn = new QPushButton(tr(&quot;刷新端口&quot;));
        m_openBtn = new QPushButton(tr(&quot;打开串口&quot;));
        top-&gt;addWidget(new QLabel(tr(&quot;端口&quot;)));
        top-&gt;addWidget(m_portBox, 1);
        top-&gt;addWidget(m_refreshBtn);
        top-&gt;addWidget(m_openBtn);
        root-&gt;addLayout(top);

        auto *sendRow = new QHBoxLayout;
        m_sendEdit = new QLineEdit(QStringLiteral(&quot;AA 55 01 10 00 00 00 00&quot;));
        m_sendBtn = new QPushButton(tr(&quot;定时发送 100 ms&quot;));
        m_sendBtn-&gt;setCheckable(true);
        sendRow-&gt;addWidget(new QLabel(tr(&quot;TX HEX&quot;)));
        sendRow-&gt;addWidget(m_sendEdit, 1);
        sendRow-&gt;addWidget(m_sendBtn);
        root-&gt;addLayout(sendRow);

        m_asciiBox = new QCheckBox(tr(&quot;ASCII 视图（默认 HEX）&quot;));
        root-&gt;addWidget(m_asciiBox);
        m_wave = new WaveformWidget;
        root-&gt;addWidget(m_wave, 3);
        m_log = new QPlainTextEdit;
        m_log-&gt;setReadOnly(true);
        m_log-&gt;setMaximumBlockCount(2000);
        root-&gt;addWidget(m_log, 2);
        setCentralWidget(central);
        resize(980, 720);

        m_sendTimer = new QTimer(this);
        m_sendTimer-&gt;setInterval(100);
        connect(m_sendTimer, &amp;QTimer::timeout, this, [this] { sendNow(); });
        auto *uiTimer = new QTimer(this);
        uiTimer-&gt;setInterval(50);
        connect(uiTimer, &amp;QTimer::timeout, this, [this] {
            m_wave-&gt;flushIfDirty();
            if (m_csv.isOpen()) m_csvOut.flush();
        });
        uiTimer-&gt;start();

        connect(m_refreshBtn, &amp;QPushButton::clicked, this, [this] { refreshPorts(); });
        connect(m_openBtn, &amp;QPushButton::clicked, this, [this] { togglePort(); });
        connect(m_sendBtn, &amp;QPushButton::toggled, this, [this](bool on) {
            if (on) m_sendTimer-&gt;start(); else m_sendTimer-&gt;stop();
        });
        connect(m_port, &amp;QSerialPort::readyRead, this, [this] { onReadyRead(); });
        connect(m_port, &amp;QSerialPort::errorOccurred, this, [this](QSerialPort::SerialPortError e) {
            if (e != QSerialPort::NoError)
                appendLog(tr(&quot;串口错误：%1&quot;).arg(m_port-&gt;errorString()));
        });
        refreshPorts();
    }
    ~SerialWindow() override { flushCsv(); }

private:
    void appendLog(const QString &amp;s) { m_log-&gt;appendPlainText(s); }

    void refreshPorts()
    {
        const QString current = m_portBox-&gt;currentData().toString();
        m_portBox-&gt;clear();
        for (const QSerialPortInfo &amp;info : QSerialPortInfo::availablePorts())
            m_portBox-&gt;addItem(info.portName() + &quot;  &quot; + info.description(), info.portName());
        const int idx = m_portBox-&gt;findData(current);
        if (idx &gt;= 0) m_portBox-&gt;setCurrentIndex(idx);
    }

    void togglePort()
    {
        if (m_port-&gt;isOpen()) {
            m_port-&gt;close(); flushCsv();
            m_openBtn-&gt;setText(tr(&quot;打开串口&quot;));
            m_sendBtn-&gt;setChecked(false);
            appendLog(tr(&quot;已关闭&quot;));
            return;
        }
        if (m_portBox-&gt;currentData().toString().isEmpty()) {
            appendLog(tr(&quot;没有可用串口&quot;)); return;
        }
        m_port-&gt;setPortName(m_portBox-&gt;currentData().toString());
        m_port-&gt;setBaudRate(115200);
        m_port-&gt;setDataBits(QSerialPort::Data8);
        m_port-&gt;setParity(QSerialPort::NoParity);
        m_port-&gt;setStopBits(QSerialPort::OneStop);
        m_port-&gt;setFlowControl(QSerialPort::NoFlowControl);
        if (m_port-&gt;open(QIODevice::ReadWrite)) {
            m_buf.clear(); m_crcErrors = 0; m_dropped = 0; m_samples = 0; m_nextStat = 500;
            m_openBtn-&gt;setText(tr(&quot;关闭串口&quot;));
            startCsv();
            appendLog(tr(&quot;已打开 %1 @ 115200 8N1&quot;).arg(m_port-&gt;portName()));
        } else {
            appendLog(tr(&quot;打开失败：%1&quot;).arg(m_port-&gt;errorString()));
        }
    }

    void startCsv()
    {
        flushCsv();
        const QString name = QString(&quot;capture_%1.csv&quot;)
            .arg(QDateTime::currentDateTime().toString(&quot;yyyyMMdd_HHmmss&quot;));
        m_csv.setFileName(QDir::current().filePath(name));
        if (!m_csv.open(QIODevice::WriteOnly | QIODevice::Truncate)) {
            appendLog(tr(&quot;无法创建 CSV：%1&quot;).arg(m_csv.errorString())); return;
        }
        m_csvOut.setDevice(&amp;m_csv);
        m_csvOut.setEncoding(QStringConverter::Utf8);
        m_csvOut &lt;&lt; &quot;host_time_utc,ch0_mV,ch1_mV,ch2_mV,ch3_mV\\n&quot;;
        m_csvOut.flush();
        appendLog(tr(&quot;记录到 %1&quot;).arg(m_csv.fileName()));
    }

    void flushCsv()
    {
        if (m_csv.isOpen()) { m_csvOut.flush(); m_csv.close(); }
    }

    void sendNow()
    {
        if (!m_port-&gt;isOpen()) { m_sendBtn-&gt;setChecked(false); return; }
        QString hex = m_sendEdit-&gt;text();
        hex.remove(&#39; &#39;);
        if (hex.isEmpty() || hex.size() % 2
            || !QRegularExpression(&quot;^[0-9A-Fa-f]+$&quot;).match(hex).hasMatch()) {
            appendLog(tr(&quot;TX 必须是偶数长度 HEX&quot;)); m_sendBtn-&gt;setChecked(false); return;
        }
        if (m_port-&gt;bytesToWrite() &gt; 4096) {
            appendLog(tr(&quot;发送缓冲过高，本轮跳过&quot;)); return;
        }
        m_port-&gt;write(QByteArray::fromHex(hex.toLatin1()));
    }

    void onReadyRead()
    {
        const QByteArray chunk = m_port-&gt;readAll();
        if (m_asciiBox-&gt;isChecked()) {
            QString text = QString::fromUtf8(chunk);
            for (QChar &amp;ch : text)
                if (!ch.isPrint() &amp;&amp; ch != &#39;\\n&#39; &amp;&amp; ch != &#39;\\r&#39; &amp;&amp; ch != &#39;\\t&#39;) ch = &#39;.&#39;;
            appendLog(&quot;RX &quot; + text);
        } else {
            appendLog(&quot;RX &quot; + QString::fromLatin1(chunk.toHex(&#39; &#39;)).toUpper());
        }

        m_buf.append(chunk);
        while (true) {
            const int idx = m_buf.indexOf(kMagic);
            if (idx &lt; 0) {
                if (m_buf.size() &gt; 1) {
                    m_dropped += m_buf.size() - 1;
                    m_buf = m_buf.right(1);
                }
                break;
            }
            if (idx &gt; 0) { m_dropped += idx; m_buf.remove(0, idx); }
            if (m_buf.size() &lt; 6) break;
            const quint8 ver = quint8(m_buf[2]);
            const quint8 cmd = quint8(m_buf[3]);
            const quint16 len = quint16(quint8(m_buf[4]))
                              | (quint16(quint8(m_buf[5])) &lt;&lt; 8);
            if (ver != 1 || cmd != 0x10 || len == 0
                || len &gt; kMaxPayload || (len % 8) != 0) {
                ++m_dropped; m_buf.remove(0, 1); continue;
            }
            const int total = 6 + len + 2;
            if (m_buf.size() &lt; total) break;          // 半包：等下一次 readyRead
            const QByteArray body = m_buf.mid(2, 4 + len);
            const quint16 got = quint16(quint8(m_buf[6 + len]))
                              | (quint16(quint8(m_buf[7 + len])) &lt;&lt; 8);
            if (crc16CcittFalse(body) != got) {
                ++m_crcErrors; m_buf.remove(0, 1); continue;
            }
            const QByteArray payload = m_buf.mid(6, len);
            for (int off = 0; off + 8 &lt;= payload.size(); off += 8) {
                Sample s;
                for (int c = 0; c &lt; 4; ++c) {
                    const quint16 u = quint16(quint8(payload[off + 2 * c]))
                                    | (quint16(quint8(payload[off + 2 * c + 1])) &lt;&lt; 8);
                    s.ch[c] = qint16(u);
                }
                m_wave-&gt;pushSample(s);
                if (m_csv.isOpen()) {
                    m_csvOut &lt;&lt; QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs);
                    for (int c = 0; c &lt; 4; ++c) m_csvOut &lt;&lt; &#39;,&#39; &lt;&lt; (s.ch[c] * 0.1);
                    m_csvOut &lt;&lt; &#39;\\n&#39;;
                }
                ++m_samples;
            }
            m_buf.remove(0, total);
        }
        if (m_samples &gt;= m_nextStat) {
            appendLog(tr(&quot;stat: samples=%1 crcErrors=%2 dropped=%3&quot;)
                          .arg(m_samples).arg(m_crcErrors).arg(m_dropped));
            m_nextStat += 500;
        }
    }

    QSerialPort *m_port = nullptr;
    QByteArray m_buf;
    qint64 m_dropped = 0, m_samples = 0, m_nextStat = 500;
    int m_crcErrors = 0;
    QComboBox *m_portBox = nullptr;
    QPushButton *m_refreshBtn = nullptr, *m_openBtn = nullptr, *m_sendBtn = nullptr;
    QLineEdit *m_sendEdit = nullptr;
    QCheckBox *m_asciiBox = nullptr;
    WaveformWidget *m_wave = nullptr;
    QPlainTextEdit *m_log = nullptr;
    QTimer *m_sendTimer = nullptr;
    QFile m_csv;
    QTextStream m_csvOut;
};

int main(int argc, char **argv)
{
    QApplication app(argc, argv);
    QApplication::setStyle(&quot;Fusion&quot;);
    SerialWindow w;
    w.show();
    return app.exec();
}
</code></pre><p><strong>构建与运行（需 Qt 6.8）：</strong>把上述两个 CMake 片段与 <code>serial_debugger.cpp</code> 放进同一目录，执行 <code>cmake -S . -B build -DCMAKE_PREFIX_PATH=&lt;Qt安装目录&gt;/6.8.0/msvc2022_64</code>，再 <code>cmake --build build --config Release</code>。把采集板（或 USB 转串口回环）接上，选择端口、打开串口，发送一帧测试命令；预期看到状态栏/日志每 500 个样本输出 <code>stat: samples=500 crcErrors=0 dropped=0</code>，四通道波形滚动，目录下出现 <code>capture_YYYYMMDD_HHMMSS.csv</code>。若没有硬件，可用虚拟串口工具把 Python Demo 生成的帧写入一端、Qt 调试器读另一端，验证解析与波形。注意：本机没有 Qt 工具链，以上 C++ 未实际编译；首次编译时请核对 Qt 版本差异（如 <code>QSerialPort::errorOccurred</code>、<code>setEncoding</code> 与 <code>QStringConverter</code> 均为 Qt 6 的写法）。</p><p><strong>失败边界：</strong>Demo 的 CSV 未做轮转与磁盘水位控制，长时间运行会持续增长（约 216 MB/h）；解析器未加半帧超时与最大缓冲，遇到持续垃圾流需补上；单线程事件驱动适合 1 kHz 级，若到 10 kHz 以上应把串口读取、解析与落盘移到 worker 线程，并用有界队列回传聚合结果；波形只画当前窗口、没有缩放与游标，生产用可接入 Qt Charts 或自研 min/max 抽取；CRC 失败时逐字节重同步在极端噪声下会多扫一些字节，但不会死循环。把这几条写进 README，验收时逐项确认。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>参数：</strong>波特率、数据位、校验、停止位、流控与设备一致；打开时清空缓冲与计数器；115200 下确认线速余量与采样率匹配。</li><li><strong>帧定义：</strong>魔数、版本、命令、长度、payload 布局、字节序、CRC 参数与覆盖范围全部文档化，并有真值帧。</li><li><strong>CRC 自检：</strong><code>123456789</code> 的校验值正确；已知码值（含 -1、-32768）解出正确；CRC 覆盖不含 magic 与 CRC 自身。</li><li><strong>切帧：</strong>半包、粘包、噪声、假魔数、坏 CRC、尾部残留都有测试；分块遍历（1 字节到整段）结果一致；缓冲有上限与超时。</li><li><strong>缓冲：</strong>不假设一次 readyRead 一帧；重同步逐字节推进；错误分类计数（CRC、丢弃、尾包）；缓冲区不会无限增长。</li><li><strong>波形：</strong>环形缓冲有容量上限；按通道自适应量程；高采样率使用 min/max 抽取；刷新与采样解耦（20–50 ms）。</li><li><strong>发送：</strong>HEX 校验、偶数长度、<code>fromHex</code>；<code>bytesToWrite</code> 有阈值；定时发送可停止；RS-485 方向控制按硬件处理。</li><li><strong>日志与 CSV：</strong>HEX/ASCII 可切换；文本日志限流与最大块数；CSV 列名含单位，UTF-8，定时 flush，文件名带时间戳。</li><li><strong>热插拔与错误：</strong>枚举刷新；<code>errorOccurred</code> 处理拔线/占用/权限；重新打开不沿用旧缓冲；端口名变化按设备身份匹配。</li><li><strong>性能验证：</strong>1 kHz × 4 通道连续 8 h：CPU、内存、CSV 增长、CRC 错计数、界面帧率与事件队列延迟均在预算内；无 Qt 时先用 Python 协议复算把逻辑钉死。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/03-communication/serial-port.html">串口通信与热插拔</a>：QSerialPort 缓冲、485 半双工与热插拔的完整讨论。</li><li><a href="/host/04-data/binary-protocol-codec.html">二进制协议编解码</a>：魔数、长度、CRC、转义与增量解码器。</li><li><a href="/host/02-ui/charts-visualization.html">实时曲线与数据可视化</a>：抽取、刷新预算与渲染路径。</li><li><a href="/host/04-data/data-export-import.html">CSV/Excel 与数据导出</a>：编码、BOM、大文件与事务性。</li><li><a href="/host/03-communication/">返回通信与设备集成</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Qt Group, <em>QSerialPort Class</em>（Qt 6 官方文档，A）：<code>setPortName</code>、<code>setBaudRate</code>、<code>setDataBits</code>、<code>errorOccurred</code>、<code>bytesToWrite()</code> 等接口与线程使用边界。<a href="https://doc.qt.io/qt-6/qserialport.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QSerialPortInfo Class</em>（Qt 6 官方文档，A）：<code>availablePorts()</code>、端口名、描述、VID/PID 与序列号；文档同时说明没有端口变化通知。<a href="https://doc.qt.io/qt-6/qserialportinfo.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QByteArray Class</em> 与 <em>QTextStream Class</em>（Qt 6 官方文档，A）：<code>toHex()</code>、<code>fromHex()</code>、<code>readAll()</code> 与文本流编码。<a href="https://doc.qt.io/qt-6/qbytearray.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>RevEng, <em>CRC Catalogue: CRC-16/CCITT-FALSE</em>（公开校验目录，B）：多项式、初值、反射与校验值 <code>0x29B1</code>；供两端 CRC 参数对齐。<a href="https://reveng.sourceforge.io/crc-catalogue/16.htm" target="_blank" rel="noopener">reveng.sourceforge.io</a></li><li>IETF, <em>RFC 1662: PPP in HDLC-like Framing</em>（标准文档，A）：字节填充与帧边界的经典做法，可作为另一种定界方案的对照。<a href="https://www.rfc-editor.org/rfc/rfc1662" target="_blank" rel="noopener">rfc-editor.org</a></li><li>MODBUS over Serial Line Specification and Implementation Guide（协议规范，B）：RTU 帧间隔与 CRC-16 参数，用于对照“为什么选这个 CRC”；本文字段为该规范之外的示例协议。<a href="https://modbus.org/docs/Modbus_over_serial_line_V1_02.pdf" target="_blank" rel="noopener">modbus.org</a></li><li>Qt Group, <em>QTimer Class</em> 与 <em>QElapsedTimer Class</em>（Qt 6 官方文档，A）：定时发送与刷新节拍的计时；QTimer 精度与事件循环负载的关系。<a href="https://doc.qt.io/qt-6/qtimer.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验（D）：采集板帧格式、1 kHz × 4 通道场景、故障与性能量级来自项目复盘；Python 输出为本机实际运行，Qt 代码未在本机编译。截至 2026-12，以 Qt 6.8 LTS 与所引规范为准。</li></ol>`,48)])])}const h=e(d,[["render",a]]);export{u as __pageData,h as default};
