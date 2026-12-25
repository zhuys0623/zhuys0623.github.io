import{_ as e,o as r,c as s,a6 as a}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"逻辑分析仪搭配嵌入式 Trace：SWO、ETM 与时间对齐","description":"比较逻辑分析仪抓引脚与 SWO/ITM、ETM 抓内核事件的差别，讲清带宽、缓冲、时间戳漂移与多工具联调，并用可运行 Python 复算 0.6% 时钟偏差如何把事件顺序颠倒。","frontmatter":{"title":"逻辑分析仪搭配嵌入式 Trace：SWO、ETM 与时间对齐","description":"比较逻辑分析仪抓引脚与 SWO/ITM、ETM 抓内核事件的差别，讲清带宽、缓冲、时间戳漂移与多工具联调，并用可运行 Python 复算 0.6% 时钟偏差如何把事件顺序颠倒。","outline":[2,3]},"headers":[],"relativePath":"device/03-logic-analyzer/06-trace-capture.md","filePath":"device/03-logic-analyzer/06-trace-capture.md","lastUpdated":1798114082000}'),n={name:"device/03-logic-analyzer/06-trace-capture.md"};function o(d,t,c,i,l,T){return r(),s("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">设备 · 03 逻辑分析仪 · 嵌入式 Trace</div><h1>逻辑分析仪搭配嵌入式 Trace：SWO、ETM 与时间对齐</h1><p class="doc-lead"> 逻辑分析仪能告诉你“外部中断在 800.300 ms 来了”，却看不到内核为什么 4.5 ms 后才响应；SWO 能打印任务切换与错误码，ETM 能还原指令流，但它们各有自己的时钟、带宽与缓冲。本文先比较三种证据的能力边界，再算清带宽、缓冲与时间戳漂移，并用可运行 Demo 演示如何用同步脉冲把两套时钟拉回同一时间轴。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-LA-06</span><span class="chip">维度：03 · 逻辑分析仪</span><span class="chip tone-brand">对象：逻辑分析仪 / SWO / ITM / ETM / 多工具联调</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住：三类工具回答不同问题，时间轴必须自己对齐</div><p>逻辑分析仪抓的是<strong>引脚上的电平与协议</strong>，分辨率由采样时钟决定，能看到外部中断、SPI 事务、复位与 GPIO 翻转；SWO/ITM 抓的是<strong>内核主动发出的事件与变量</strong>，带宽窄、会溢出；ETM 抓的是<strong>指令级控制流</strong>，带宽高、解码复杂、不是每颗 MCU 都引出。把它们拼在一起时，LA 的采样时钟、MCU 的 DWT 周期计数器与 SWO 时间戳来自不同的晶振/RC 振荡器；不建立映射，跨工具比较会得到“因果倒置”的结论。</p></div><p><strong>现场场景（构造案例）。</strong> 一台电机控制器偶尔触发看门狗复位。工程师用逻辑分析仪抓到了外部电流采样中断（GPIO 翻转）在 800.300 ms 到达，又从 SWO 日志看到任务切换在 800.700 ms、错误处理在 800.900 ms；日志里的时间戳却显示“任务切换 804.868 ms、看门狗 982.772 ms”，于是有人判断“中断来了以后 4.5 ms 才进任务，是调度器延迟”，把优化方向指向 RTOS 配置。另一位工程师把 LA 与 SWO 的同步脉冲拉出来做线性拟合，发现 SWO 时间戳基于内部 RC 振荡器、比 LA 时钟快 0.6%；校正后任务切换其实发生在 799.700 ms，<strong>早于</strong> 800.300 ms 的外部中断，真正的问题在另一条路径。没有对齐的时间戳，比没有日志更危险：它看起来精确，却把因果关系排反了。对齐之前，先别急着下因果结论。 </p><p> 这类“跨工具破案”在嵌入式调试里很常见：LA 负责外部世界，SWO/ITM 负责软件事件，ETM 负责指令流，RTT（Real-Time Transfer）负责后台日志，DWT（Data Watchpoint and Trace）负责周期计数、PC 采样与数据观察点。它们不是互相替代，而是像不同角度的摄像头；拼起来之前，必须先知道每台摄像头的帧率、时基、丢帧方式与触发条件。逻辑分析仪基础见 <a href="/device/03-logic-analyzer/01-architecture-sampling.html">逻辑分析仪架构与采样</a>；协议解码见 <a href="/device/03-logic-analyzer/04-protocol-decode-demo.html">协议解码 Demo</a>；高定时序见 <a href="/device/03-logic-analyzer/05-high-speed-timing-analysis.html">高速时序分析</a>。 </p><h2 id="两类证据-引脚时序与内核事件" tabindex="-1">两类证据：引脚时序与内核事件 <a class="header-anchor" href="#两类证据-引脚时序与内核事件" aria-label="Permalink to &quot;两类证据：引脚时序与内核事件&quot;">​</a></h2><p> 逻辑分析仪把每个采样时刻的引脚电平存入内存，再用协议解码器还原 I²C、SPI、UART、SWD 或自定义波形。它的强项是“外部可见的因果”：复位脉冲宽度、片选到时钟的建立时间、外部中断边沿、MOSI 与 MISO 的实际内容、GPIO 调试标记。它的弱项是“看不见的因果”：中断是否被屏蔽、ISR 里是否发生了优先级反转、任务栈是否溢出、一次异常返回花了多少周期——这些不体现在引脚上，除非软件特意翻转 GPIO 并通过示波器/LA 测出来。 </p><p> 内核 trace 从 MCU 内部取事件。SWO 通过一根引脚把 ITM（Instrumentation Trace Macrocell）软件消息、DWT 硬件事件与时间戳发出来；ETM 通过 1/2/4 根数据线加时钟，把压缩后的指令流送到 TPIU（Trace Port Interface Unit），再写入 trace 缓冲或由调试探头捕获；RTT 不占用 SWO 引脚，而是通过调试探头读写目标 RAM 中的环形缓冲区；DWT 还能做 PC 采样与数据观察点。它们的共同优点是“看得见内核”；共同代价是“要占用引脚、带宽、内存与目标 CPU 周期”，而且不是每颗 MCU 都实现全部组件。选型前要看芯片参考手册里的 CoreSight 配置与引脚复用，而不是只看内核型号。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 逻辑分析仪、SWO/ITM、ETM、RTT 与 DWT 的能力对比（具体可用性取决于 MCU 的 CoreSight 实现、封装引脚与调试探头；带宽为量级示意）</caption><thead><tr><th>手段</th><th>观测内容</th><th>时基 / 分辨率</th><th>带宽与存储</th><th>能回答</th><th>不能回答 / 常见坑</th></tr></thead><tbody><tr><td>逻辑分析仪</td><td>引脚电平、总线事务、GPIO、外部中断</td><td>LA 独立采样时钟；1 MSa/s–1 GSa/s</td><td>深度受缓冲限制；通常几十 M 至 G 采样点</td><td>外部事件何时到达、协议时序、复位/片选/时钟关系</td><td>看不到内核屏蔽/优先级/栈；采样率不足会漏窄脉冲</td></tr><tr><td>SWO + ITM/DWT</td><td>软件 printf、事件、错误码；DWT 计数/观察点</td><td>MCU 时钟域；SWO 包与本地时间戳</td><td>单线 NRZ；常见 0.1–2 Mbaud，量级 10–200 kB/s</td><td>任务切换、错误码、关键变量、ISR 进出（需插桩）</td><td>会溢出丢包；printf 有开销；时间戳与 LA 不同源</td></tr><tr><td>ETM</td><td>指令级控制流、分支、异常返回、部分数据</td><td>内核时钟；经 TPIU 输出</td><td>并行 trace port（1/2/4 位 DDR）或片上缓冲；吞吐远高于 SWO</td><td>死循环、跑飞、异常返回路径、精确指令序列</td><td>需 ETM 硬件与解码工具；不是所有 MCU 引出；缓冲窗口有限</td></tr><tr><td>RTT</td><td>通过调试器读 RAM 环形缓冲的日志</td><td>目标写入时刻；主机侧读取时刻</td><td>取决于 RAM 缓冲与 SWD 轮询速度</td><td>高吞吐 printf、变量快照、低侵入日志</td><td>不是实时“推”出来；缓冲满会覆盖；依赖调试器连接</td></tr><tr><td>DWT 周期计数 / PC 采样</td><td>CYCCNT 计数、PC 采样、数据观察点</td><td>内核时钟；计数值可换算时间</td><td>极低（计数/采样）</td><td>中断延迟、代码热点、变量被谁改写</td><td>计数器会回绕；采样是统计，不是完整轨迹</td></tr></tbody></table></div><h2 id="swo-itm-单线输出能带多少信息" tabindex="-1">SWO/ITM：单线输出能带多少信息 <a class="header-anchor" href="#swo-itm-单线输出能带多少信息" aria-label="Permalink to &quot;SWO/ITM：单线输出能带多少信息&quot;">​</a></h2><p> SWO（Serial Wire Output）通常与 SWD（Serial Wire Debug）配合使用，用一根线在调试时把 ITM/DWT 的包发出来。它采用异步串行（常见 NRZ，也有 Manchester 选项），波特率由 HCLK 分频得到；引脚常常与 JTAG 的 TDO 或其它功能复用，使用前要确认 SWO 引脚已经分配给 trace 功能，并且调试探头/示波器接的是正确的那一根。ITM 提供多个 stimulus port，软件可以向端口写字节；DWT 提供周期计数器、比较器、数据匹配与 PC 采样；时间戳可由 DWT 周期计数或专用计数器提供。它们以协议包的形式经过 SWO 输出，若输出端来不及接收或内部 FIFO 满，就会丢包，而不是“慢一点”。 </p><p> SWO 的带宽预算很容易被低估。NRZ 每个字节通常占 10 bit（8N1 加起始/停止），2 Mbaud 的理论上限约 200 kB/s；如果每个事件打 12 字节（含时间戳、端口与头），1 kHz 事件率就要 12 kB/s，看起来余量很大，但一旦加上 10 kHz 的高频日志、调试打印栈回溯或长字符串，或者波特率只有 115200（约 11.5 kB/s），就会立刻溢出。更隐蔽的是软件开销：在 ISR 里同步等待 ITM 端口空闲再写字节，会把 ISR 拉长；高频打印还会改变调度时序，让“观测”本身制造出被测问题。 </p><pre><code>【SWO 带宽的粗算】
可用吞吐（8N1 近似） ≈ Baud / 10          [字节/s]
  115200 baud → 约 11.5 kB/s
  2 Mbaud     → 约 200 kB/s
消息率 = 事件率 × 每条字节数
  1 kHz × 12 B = 12 kB/s   → 115200 不够（超 100%），2 Mbaud 富余
  10 kHz × 12 B = 120 kB/s → 2 Mbaud 已用 60%，加长日志或突发就会溢出
  100 kHz × 12 B = 1.2 MB/s → 单线 SWO 不可能，需换 RTT/ETM 或降采样

缓冲与窗口：
  若 trace 写入 8 MB 片上缓冲、平均 30 MB/s，则窗口 ≈ 8/30 ≈ 0.27 s；
  若用循环缓冲，只能看到“最近 0.27 s”；要靠触发/DWT 比较器把感兴趣窗口留住。
DWT CYCCNT：168 MHz 时 2^32 个计数 ≈ 25.57 s 回绕一次；
  超过 25.57 s 的采集需处理回绕，或用硬件时间戳/同步脉冲重新建立绝对时间。</code></pre><p> SWO 的“时间戳”也有两种含义。一种是包自带的同步/本地时间戳，用来给 ITM 事件排序；另一种是软件在日志里读 DWT-&gt;CYCCNT 或 HAL 的 tick 写入的字段，它的分辨率、回绕与时钟源由软件决定。两者都可能与 LA 的采样时钟不同源。更麻烦的是，SWO 传输延迟、调试探头的接收延迟和软件插桩开销会让“事件发生时刻”与“日志包到达主机时刻”产生抖动；因此不要拿主机收到的墙钟时间对齐 LA，而要用事件发生时的内核时间戳，并用同步脉冲校正时钟域。 </p><p> SWO 配置通常是：使能 DWT 跟踪与 CYCCNT，使能 ITM 及所需 stimulus port，选择 SWO 时钟源与分频（波特率），再把 SWO 引脚设为复用功能。下面这段 C 片段是 Cortex-M 风格的<strong>示意</strong>，寄存器与位名以具体芯片的 CMSIS 头文件和参考手册为准；它没有在本机编译。配置完成后，建议先发一条固定模式的消息（如 0x55 或递增计数）用逻辑分析仪抓 SWO 引脚，确认波特率、空闲电平与引脚复用都正确，再接 ITM/DWT 数据。 </p><pre><code>/* Cortex-M 风格示意，未编译；实际寄存器/位名以芯片手册与 CMSIS 为准 */
CoreDebug-&gt;DEMCR |= CoreDebug_DEMCR_TRCENA_Msk;   // 使能 debug/trace 块
DWT-&gt;CYCCNT = 0;
DWT-&gt;CTRL |= DWT_CTRL_CYCCNTENA_Msk;              // 32 位周期计数器
ITM-&gt;TCR |= ITM_TCR_ITMENA_Msk;                   // 使能 ITM
ITM-&gt;TER |= 1UL;                                  // 使能 stimulus port 0
/* SWO 时钟分频/波特率、SWO 引脚复用、TPIU 配置依芯片手册，通常在调试初始化中完成 */
while (!(ITM-&gt;PORT[0].u32 &amp; 1U)) { }              // 端口 FIFO 满则等待；高频日志时注意开销
ITM-&gt;PORT[0].u8 = 0x01U;                          // 写一个字节到 port 0
</code></pre><p> “在 ISR 里翻转 GPIO 并打印”是最常见的联合调试手法，但要意识到它改变了被测对象：GPIO 翻转通常很快（几个周期），可以作为 LA 与内核事件的硬同步点；printf 可能要几十到几百微秒，高频时足以改变中断延迟。建议只在“进入/退出关键 ISR”“任务切换钩子”“错误分支”等少量位置打点，用位掩码或状态字代替长字符串；需要持续高频记录时改用 RTT 或 ETM，把日志从“同步等待”变成“写入 RAM 环形缓冲”。 </p><h2 id="etm-从指令流到控制流" tabindex="-1">ETM：从指令流到控制流 <a class="header-anchor" href="#etm-从指令流到控制流" aria-label="Permalink to &quot;ETM：从指令流到控制流&quot;">​</a></h2><p> SWO 回答“软件告诉我发生了什么”，ETM 回答“CPU 实际执行了哪些指令”。ETM（Embedded Trace Macrocell）在内核里压缩记录分支、异常、返回与部分数据，经 TPIU 从并行 trace 端口输出，或写入片上 trace 缓冲。它不需要在代码里插桩，因此对“跑飞、死循环、异常返回错误、栈被踩后跳到非法地址”这类问题特别有价值：SWO 可能根本没来得及打印，ETM 仍能给出最后执行到哪里。代价是：引脚多、带宽高、解码依赖工具链与芯片支持，且采集窗口受缓冲大小限制。 </p><p> ETM 的带宽同样要算。假设 TPIU 用 4 位数据、100 MHz DDR，理论上 800 Mb/s（约 100 MB/s）原始带宽；实际经过压缩后的有效速率取决于代码分支密度，量级可能是几十 MB/s。一个 16 MB 的 trace 缓冲，在高码率下只能覆盖几百毫秒；如果故障在一个 5 秒循环的第 4 秒才出现，就必须用触发（DWT 比较器、ETM 触发、外部触发）或循环缓冲把窗口“停”在故障附近，而不是盲目开长记录。用 2 位或 4 位端口能显著提高带宽，但要占用更多 MCU 引脚、PCB 走线与高速连接器；如果芯片封装没有引出 ETM/TPIU，后补是补不出来的。 </p><div class="table-wrap"><table class="data"><caption>表 2 · SWO 与 ETM 的带宽/窗口量级对比（数值为示意；实际由 MCU 的 trace 时钟、端口宽度、压缩率、缓冲大小与工具决定）</caption><thead><tr><th>通道 / 配置</th><th>原始带宽</th><th>典型有效载荷</th><th>8 MB 缓冲覆盖</th><th>适用问题</th><th>先决条件</th></tr></thead><tbody><tr><td>SWO，115200 baud</td><td>约 11.5 kB/s</td><td>约 8–10 kB/s（留协议开销）</td><td>约 800–1000 s</td><td>低频状态、错误码、版本信息</td><td>SWO 引脚、探头、正确波特率</td></tr><tr><td>SWO，2 Mbaud</td><td>约 200 kB/s</td><td>约 120–180 kB/s</td><td>约 45–65 s</td><td>1–10 kHz 事件、任务切换、关键变量</td><td>同上；注意 FIFO 溢出与 ISR 开销</td></tr><tr><td>ETM，1 位 trace port</td><td>约 25–100 MB/s（视时钟）</td><td>压缩后约数 MB/s 至数十 MB/s</td><td>约 0.1–1 s</td><td>指令级跑飞、异常返回</td><td>ETM + TPIU 引出、解码工具</td></tr><tr><td>ETM，2/4 位 DDR trace port</td><td>约 50–400 MB/s（视时钟/位宽）</td><td>压缩后约 10–50 MB/s</td><td>约 0.1–0.8 s</td><td>短窗口高细节、复杂中断嵌套</td><td>更多引脚与高速捕获硬件</td></tr><tr><td>RTT（RAM 环形缓冲）</td><td>受 SWD 读取与 RAM 大小限制</td><td>可达数百 kB/s 至 MB/s 级</td><td>取决于缓冲</td><td>高吞吐日志、变量快照</td><td>调试探头在线、RAM 预算</td></tr></tbody></table></div><p> ETM 与 SWO 不是二选一。常见做法是：用 ETM 抓一段短窗口的控制流，用 SWO 标记“进入哪个任务/哪个错误分支”，用 LA 记录外部中断与总线事务，再用同步信号对齐。ETM 的解码需要芯片对应的描述文件与工具；在报告里写结论时，最好把原始 trace（或可重放的导出文件）、触发点与解码版本一并归档，而不是只留一句“trace 显示死在这里”。如果项目不具备 ETM，仍可用 SWO + DWT + GPIO + LA 组合，但能回答的问题要相应收敛。 </p><h2 id="时间对齐-把两套时钟拉回同一时间轴" tabindex="-1">时间对齐：把两套时钟拉回同一时间轴 <a class="header-anchor" href="#时间对齐-把两套时钟拉回同一时间轴" aria-label="Permalink to &quot;时间对齐：把两套时钟拉回同一时间轴&quot;">​</a></h2><p> 时间对齐有三层：<strong>时基</strong>（各自时钟的频率与起点）、<strong>事件时刻</strong>（事件发生时的时间戳，而不是主机收到包的时刻）、<strong>延迟与抖动</strong>（中断入口、SWO 传输、LA 采样量化、软件插桩）。LA 采样时钟通常是独立晶振，MCU 的 HCLK 可能来自 HSI（内部 RC，随温度与电压变化，偏差可达 ±1% 甚至更多）或外部晶振（几十 ppm 量级）；即使两边都是晶振，也会有 ppm 级频差。0.6% 的偏差在 1 s 处就是 6 ms，足以让 0.6 ms 间隔的两个事件颠倒。 </p><p> 最可靠的同步是“把同一个物理事件送到两套系统”。可选方式包括：① 软件在固定定时器节拍翻转一根调试 GPIO，LA 抓该 GPIO，MCU 在自己的时间戳里记录翻转时刻；② 用 MCU 定时器输出比较/PWM 直接驱动 GPIO，减少软件延迟；③ 用外部信号同时触发 LA 与调试探头的 trigger input（若探头支持交叉触发）；④ 让 LA 抓 TPIU 的 trace clock 与数据，把 trace 直接纳入同一个采样域（需要 LA 支持 DDR 与足够带宽）；⑤ 若 ETM 使用 trace 缓冲再导出，则依靠缓冲自身时间戳与触发点对齐。无论哪种，都建议在记录首尾各放一个同步脉冲，用最小二乘拟合 <code>t_LA = α·t_MCU + β</code>，检查残差；如果残差随时间是“弯的”，说明时钟还在漂移或丢包。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 多工具时间对齐方法对比（准确度与代价为工程经验量级；实际取决于时钟源、调试探头、软件插桩与采样率）</caption><thead><tr><th>方法</th><th>做法</th><th>典型残余误差</th><th>优点</th><th>局限 / 检查点</th></tr></thead><tbody><tr><td>共享硬件触发</td><td>外部信号同时送 LA 与调试探头/ETM 触发</td><td>纳秒至微秒级（取决于触发路径）</td><td>只对齐触发点，简单可靠</td><td>只给一个锚点；时钟频差在长窗口仍会漂移；需触发输入支持</td></tr><tr><td>周期同步 GPIO + 线性拟合</td><td>定时器周期性翻转调试 GPIO；LA 采样、SWO 记录时间戳；拟合 t_LA 与 t_MCU</td><td>约 0.1–2 µs（受采样率、抖动与软件延迟）</td><td>成本低、可校正频差与起点；可查漂移</td><td>GPIO 翻转会有中断/软件抖动；SWO 记录本身可能延迟/丢包</td></tr><tr><td>LA 捕获 TPIU 时钟/数据</td><td>LA 直接采 trace port 的时钟与数据</td><td>与 LA 采样分辨率同量级</td><td>统一时基，无跨时钟拟合</td><td>需支持 DDR/高速、引脚多；解码仍靠 trace 工具</td></tr><tr><td>仅软件时间戳</td><td>日志里写 DWT CYCCNT 或 RTOS tick</td><td>与 LA 比较可差 ms 级；依赖时钟源</td><td>无需额外硬件</td><td>需处理时钟源误差、回绕、tick 分辨率与插桩延迟</td></tr><tr><td>无同步、按“同时开始”</td><td>默认两套设备在同一时刻启动</td><td>漂移随窗口线性增长</td><td>省事</td><td>只适合 ms 级以下短窗口或 ppm 级同源时钟；不要用于因果判断</td></tr></tbody></table></div><p> 对齐时还有两个容易忽略的细节。其一是<strong>量化</strong>：LA 在 1 MSa/s 下每个采样点间隔 1 µs，边沿时刻最多有 ±0.5 µs 的不确定度；如果被测脉宽只有 1–2 µs，1 MSa/s 很可能整个漏掉。其二是<strong>回绕</strong>：DWT CYCCNT 是 32 位，168 MHz 下 25.57 s 回绕；若日志跨过回绕点，直接相减会得到负值或巨大跳变。解决方法是记录同步脉冲与回绕次数，或使用 64 位扩展、硬件时间戳与较短的采集窗口。 </p><h2 id="可运行-demo-la-边沿与-swo-时间戳的漂移修正" tabindex="-1">可运行 Demo：LA 边沿与 SWO 时间戳的漂移修正 <a class="header-anchor" href="#可运行-demo-la-边沿与-swo-时间戳的漂移修正" aria-label="Permalink to &quot;可运行 Demo：LA 边沿与 SWO 时间戳的漂移修正&quot;">​</a></h2><p> 下面的 Python 脚本生成一组<strong>合成数据</strong>：LA 以 1 MSa/s 采样 GPIO 边沿；MCU 时间戳由 1 µs tick 计数，因内部 RC 时钟快 0.6%，时间戳比真实时间快 0.6%，且两套时钟起点差 370 µs；每 200 ms 发一次同步脉冲，SWO 侧记录同步时刻有 ±0.3 µs 抖动。脚本先用同步点拟合 <code>t_LA = α·t_MCU + β</code>，再看事件对齐误差与一对“先后顺序相反”的事件。它不依赖任何硬件，纯标准库即可运行。 </p><pre><code># demo_trace_align.py — LA 边沿与 SWO 时间戳对齐（合成数据）
LA_DT = 1e-6                  # 逻辑分析仪 1 MSa/s → 1 µs 分辨率
MCU_ERR = 0.006               # 以 168 MHz 标称值换算，但 MCU 实际时钟快 0.6%
MCU_OFFSET = 0.00037          # 两套时钟起点差 370 µs
SYNC_T = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0]

def la_ts(t):
    return round(t / LA_DT) * LA_DT

def mcu_ts(t):
    return round((t * (1 + MCU_ERR) + MCU_OFFSET) / 1e-6) * 1e-6

def fit_linear(xs, ys):
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    a = sxy / sxx
    b = my - a * mx
    return a, b

sync_la = [la_ts(t) for t in SYNC_T]
SYNC_JITTER = [0.0, 0.2, -0.1, 0.3, -0.2, 0.1]   # SWO 侧记录 sync 的 ±0.3 µs 抖动
sync_mcu = [mcu_ts(t) + j * 1e-6 for t, j in zip(SYNC_T, SYNC_JITTER)]
alpha, beta = fit_linear(sync_mcu, sync_la)
res = [la - (alpha * mcu + beta) for la, mcu in zip(sync_la, sync_mcu)]
print(&quot;sync pairs (mcu_s, la_s):&quot;)
for m, l in zip(sync_mcu, sync_la):
    print(f&quot;  {m:.6f}  {l:.6f}&quot;)
print(f&quot;fit: t_la = {alpha:.8f} * t_mcu + {beta*1e6:.3f} us&quot;)
print(f&quot;sync residual: max {max(abs(r) for r in res)*1e6:.2f} us, &quot;
      f&quot;rms {(sum(r*r for r in res)/len(res))**0.5*1e6:.2f} us&quot;)

# 事件：LA 抓 GPIO ISR，SWO 记录 task/error 事件（true time）
swo_events = [(&quot;task_switch&quot;, 0.045678), (&quot;swo_err&quot;, 0.300120),
              (&quot;task_switch&quot;, 0.799700), (&quot;watchdog&quot;, 0.976543)]
la_events = [(&quot;GPIO_ISR&quot;, 0.012345), (&quot;GPIO_ISR&quot;, 0.300050), (&quot;GPIO_IRQ&quot;, 0.800300)]

print(&quot;\\nevent alignment error (corrected vs true):&quot;)
for name, t in swo_events:
    m = mcu_ts(t)
    naive = m
    corr = alpha * m + beta
    print(f&quot;  SWO {name:11s} true={t*1e3:8.3f} ms  mcu={m*1e3:8.3f} ms  &quot;
          f&quot;corr={corr*1e3:8.3f} ms  err={((corr-t)*1e6):+6.2f} us  &quot;
          f&quot;naive_err={((naive-t)*1e6):+7.1f} us&quot;)
for name, t in la_events:
    print(f&quot;  LA  {name:11s} true={t*1e3:8.3f} ms  la={la_ts(t)*1e3:8.3f} ms&quot;)

# 关键顺序：SWO 事件 0.799700 与 LA GPIO 0.800300，谁在前？
swo_t = 0.799700
la_t = 0.800300
print(f&quot;\\nordering: SWO true {swo_t*1e3:.3f} ms, LA true {la_t*1e3:.3f} ms&quot;)
print(f&quot;  naive comparison: mcu={mcu_ts(swo_t)*1e3:.3f} ms &gt; la={la_ts(la_t)*1e3:.3f} ms &quot;
      f&quot;-&gt; wrongly puts SWO after LA by {(mcu_ts(swo_t)-la_ts(la_t))*1e3:.3f} ms&quot;)
print(f&quot;  corrected:        {((alpha*mcu_ts(swo_t)+beta)*1e3):.3f} ms &lt; la={la_ts(la_t)*1e3:.3f} ms &quot;
      f&quot;-&gt; SWO before LA by {(la_ts(la_t)-(alpha*mcu_ts(swo_t)+beta))*1e3:.3f} ms&quot;)

# SWO 带宽与缓冲
for baud in (115200, 2_000_000):
    cap = baud / 10                      # 8N1，约 10 bit/字节
    need = 1000 * 12                     # 1 kHz × 12 byte 消息（含时间戳/头开销）
    print(f&quot;SWO {baud} baud -&gt; ~{cap/1000:.1f} kB/s, need {need/1000:.1f} kB/s, &quot;
          f&quot;{&#39;OK&#39; if cap &gt; need else &#39;OVERFLOW&#39;}&quot;)
# DWT CYCCNT wrap at 168 MHz
print(f&quot;CYCCNT wrap @168 MHz: {2**32/168e6:.2f} s&quot;)</code></pre><p> Python 3.12 实际输出如下（不同版本浮点末位可能略有差异）。关键结果是：校正后的 SWO 事件误差约 ±0.3 µs，与同步抖动同量级；而直接拿 MCU 时间戳去和 LA 比较，在 0.8 s 处已经偏了 5.17 ms。那对真实间隔 0.6 ms 的事件，朴素比较会得到“SWO 晚 4.57 ms”的相反结论；校正后恢复为“SWO 早 0.6 ms”。同时，115200 baud 下 12 kB/s 的需求已经超过约 11.5 kB/s 的上限，脚本会给出 OVERFLOW。 </p><pre><code>sync pairs (mcu_s, la_s):
  0.000370  0.000000
  0.201570  0.200000
  0.402770  0.400000
  0.603970  0.600000
  0.805170  0.800000
  1.006370  1.000000
fit: t_la = 0.99403583 * t_mcu + -367.864 us
sync residual: max 0.25 us, rms 0.17 us

event alignment error (corrected vs true):
  SWO task_switch true=  45.678 ms  mcu=  46.322 ms  corr=  45.678 ms  err= -0.14 us  naive_err= +644.0 us
  SWO swo_err     true= 300.120 ms  mcu= 302.291 ms  corr= 300.120 ms  err= +0.22 us  naive_err=+2171.0 us
  SWO task_switch true= 799.700 ms  mcu= 804.868 ms  corr= 799.700 ms  err= -0.24 us  naive_err=+5168.0 us
  SWO watchdog    true= 976.543 ms  mcu= 982.772 ms  corr= 976.543 ms  err= -0.29 us  naive_err=+6229.0 us
  LA  GPIO_ISR    true=  12.345 ms  la=  12.345 ms
  LA  GPIO_ISR    true= 300.050 ms  la= 300.050 ms
  LA  GPIO_IRQ    true= 800.300 ms  la= 800.300 ms

ordering: SWO true 799.700 ms, LA true 800.300 ms
  naive comparison: mcu=804.868 ms &gt; la=800.300 ms -&gt; wrongly puts SWO after LA by 4.568 ms
  corrected:        799.700 ms &lt; la=800.300 ms -&gt; SWO before LA by 0.600 ms
SWO 115200 baud -&gt; ~11.5 kB/s, need 12.0 kB/s, OVERFLOW
SWO 2000000 baud -&gt; ~200.0 kB/s, need 12.0 kB/s, OK
CYCCNT wrap @168 MHz: 25.57 s</code></pre><p><strong>如何验证。</strong> ① 把 <code>MCU_ERR</code> 取 0、<code>MCU_OFFSET</code> 取 0，事件误差应接近 0；② 只把 <code>MCU_ERR</code> 改成 0.02（2%），未校正误差在 1 s 处应约 20 ms，而拟合后仍只剩微秒级；③ 把 <code>LA_DT</code> 改为 10 µs（100 kSa/s），观察采样量化误差与可能漏掉的窄事件——这时需要在 LA 侧提高采样率，而不是继续调拟合；④ 把同步点从 6 个减到 2 个，观察拟合对抖动的敏感度；⑤ 把 <code>SYNC_JITTER</code> 调大，残差会随之增大，这对应“软件打点抖动”的真实上限。最后一条：如果残差呈弯曲趋势，说明还有未建模的漂移（例如频率随温度变化）或丢包，应回到硬件同步，而不是硬套线性拟合。 </p><h2 id="失效反例-swo-时间戳-快-5-ms-导致因果倒置" tabindex="-1">失效反例：SWO 时间戳“快 5 ms”导致因果倒置 <a class="header-anchor" href="#失效反例-swo-时间戳-快-5-ms-导致因果倒置" aria-label="Permalink to &quot;失效反例：SWO 时间戳“快 5 ms”导致因果倒置&quot;">​</a></h2><p><strong>现象：</strong> 台架复现看门狗复位时，LA 记录的外部中断在 800.300 ms，SWO 日志的“任务切换”在 804.868 ms、“错误处理”在 800.900 ms；工程师据此写报告：“外部中断到达后约 4.5 ms 才发生任务切换，说明调度器延迟，建议提高任务优先级”。但提高优先级后问题依旧，反而偶发更频繁。 </p><p><strong>根因：</strong> SWO 时间戳来自 MCU 内部的 HSI 时钟（±1% 量级），经 168 MHz 标称值换算后比 LA 的晶振时基快 0.6%，且起点差 370 µs；两套时间轴没有做任何对齐。所谓“4.5 ms 调度延迟”其实是 5 ms 的时基漂移。校正后，任务切换发生在 799.700 ms，早于 800.300 ms 的外部中断；真正的问题是外部中断到来时系统已经处于异常状态，或者中断被屏蔽/优先级配置导致未及时响应，需从另一条证据链查。 </p><p><strong>验证：</strong> ① 在固定定时器节拍翻转 GPIO，LA 抓边沿，同时用 SWO 记录同一时刻的时间戳，做线性拟合；若斜率偏离 1 且随采集时长累积，就确认是时钟误差而不是调度延迟；② 对比 LA 抓到的 GPIO 调试标记与 SWO 的 ISR 进入日志，看两者的相对位置；③ 换用 HSE 晶振作为系统时钟，重复采集，看偏差是否收敛到 ppm 级；④ 核对 SWO 时间戳来源（DWT CYCCNT 还是 RTOS tick）与是否发生回绕。只有这些检查通过，才能把“时间差”解释为软件行为。 </p><p><strong>对策：</strong> 在测试固件中保留一个“同步脉冲”任务/定时器：周期性翻转调试 GPIO，并在 SWO 日志中记录该时刻的内核时间戳；采集脚本读取 LA 边沿与 SWO 记录，按本页 Demo 做线性拟合，报告对齐后的时间轴与残差。把同步脉冲与触发条件、时钟源（HSI/HSE）、温度与时长期望写入测试记录。若同步残差超过预算，应先解决丢包、采样率或时钟漂移，再分析业务事件。不要用“主机收到日志的时间”作为时间轴；也不要把不同工具的“0 时刻”默认成同一时刻。 </p><p><strong>另一个常见失效是 SWO 溢出。</strong> <strong>现象：</strong> 复现时日志时多时少，关键错误码偶尔缺失，但系统看起来“没有崩溃”。 <strong>根因：</strong> ISR 里按 10 kHz 打印 12 B 消息，需求 120 kB/s，2 Mbaud 下单线 SWO 已用到 60%，叠加突发与调试探头缓冲后 FIFO 溢出；ITM 在溢出时丢弃数据而非阻塞（阻塞又会拉长 ISR）。 <strong>验证：</strong> 统计日志条数与预期事件数之差；检查 ITM/SWO 溢出标志或工具报告；把打印频率减半、缩短字符串、提高波特率或换 RTT，比较丢失率与 ISR 时长。 <strong>对策：</strong> 错误码用 1–2 字节状态字 + 环形缓冲，把详细字符串移到 RTT 或事后读取；在 ISR 里只写内存标志，由低优先级任务负责格式化与输出；把“日志完整性”纳入验证：记录发送数、接收数与溢出数，丢失必须可见。 </p><p><strong>第三个失效是 LA 采样率不够。</strong> <strong>现象：</strong> 2 µs 宽的 ISR 标记脉冲有时抓不到，导致“事件没有发生”的误判。 <strong>根因：</strong> LA 以 1 MSa/s 采样，脉宽 2 µs 只有 2 个采样点，若相位落在采样间隙或阈值附近，就可能漏掉；同时 1 µs 量化误差会影响边沿时刻。 <strong>验证：</strong> 用已知脉宽的信号源或固件固定脉宽做自检；把采样率提高到 10–20 MSa/s 再抓。 <strong>对策：</strong> 采样率至少为最窄脉宽的 5–10 倍；用触发器（边沿/脉宽/模式）而不是全程盲采；必要时让 ISR 拉长调试脉冲或改用 SWO/DWT 时间戳，不要用降低采样率换深度。 </p><h2 id="联调方案与检查清单" tabindex="-1">联调方案与检查清单 <a class="header-anchor" href="#联调方案与检查清单" aria-label="Permalink to &quot;联调方案与检查清单&quot;">​</a></h2><ol class="steps"><li><b>先定义问题：</b>是外部时序、软件事件，还是指令级控制流？外部时序用 LA；软件事件/时间戳用 SWO/ITM；跑飞/异常返回用 ETM；高吞吐日志用 RTT。不要用 SWO 去证明一个它根本没记录的事件。</li><li><b>核对硬件：</b>确认 MCU 的 CoreSight 组件（ITM、DWT、ETM、TPIU）、封装是否引出 SWO/ETM 引脚、调试探头是否支持、SWO 引脚复用是否正确；ETM 还需确认 trace 端口时钟与解码器。</li><li><b>估带宽与缓冲：</b>按事件率 × 每条字节数估 SWO；按 trace 位宽/时钟/压缩率估 ETM；确认 LA 的采样率与深度；为突发与协议开销留 2–3 倍余量。</li><li><b>选时基与同步：</b>记录 MCU 时钟源（HSI/HSE/PLL）与 LA 时钟；布置首尾及周期同步脉冲；能共享触发则共享；明确 DWT CYCCNT 回绕与 tick 分辨率。</li><li><b>先做短窗口验证：</b>用固定节拍/已知脉宽验证 SWO 波特率、LA 采样率、时间戳与同步拟合；确认残差在预算内，再抓长窗口。</li><li><b>降低侵入性：</b>只打关键点；ISR 里用内存标志/状态字，不在高频路径同步打印长字符串；记录插桩带来的额外延迟并评估是否影响结论。</li><li><b>设置触发与窗口：</b>用外部中断、DWT 比较器或“条件+超时”触发；ETM 用循环缓冲/触发窗口；避免无限长采集把关键事件冲掉。</li><li><b>保存原始证据：</b>保存 LA 原始采样、SWO 原始流、ETM 导出、同步点、配置与时钟源；不要只保存截图；时间轴对齐脚本与参数一并归档。</li><li><b>检查丢包与完整性：</b>SWO 溢出、ITM 丢包、ETM 缓冲溢出、LA 触发错过、时间戳回绕；将发送/接收/丢弃计数写入报告。</li><li><b>下结论前复核：</b>用第二种证据交叉验证（例如 SWO 标记 + GPIO 翻转 + ETM 窗口）；对“因果顺序”尤其要确认时间轴已对齐、残差远小于事件间隔。</li></ol><p> SWO 的配置与 ITM/DWT 的实现细节，以所用 MCU 的参考手册与 ARM CoreSight 文档为准；逻辑分析仪采样、阈值与存储深度的基础见 <a href="/device/03-logic-analyzer/01-architecture-sampling.html">逻辑分析仪架构与采样</a>；抓 I²C/SPI/UART 的协议解码见 <a href="/device/03-logic-analyzer/04-protocol-decode-demo.html">协议解码 Demo</a>。若下一步要做示波器自动化或把 LA/电源/探头数据汇总，可参考 <a href="/device/02-oscilloscope/13-scope-automation-demo.html">示波器自动化 Demo</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 四级标注：A（标准/规范原文、原厂数据手册/参考手册）、B（原厂应用笔记/工具文档）、C（教材/手册）、D（工程经验）。截至 2026-12，ARM CoreSight 组件在不同 Cortex-M 型号上的实现、SWO 波特率上限、ETM/TPIU 引脚与缓冲能力差异很大，必须以具体芯片参考手册、调试探头与工具版本为准。本页 Demo 输出由本机 Python 3.12 实际运行得到，使用合成数据，不是任何硬件平台的实测结果；C 代码片段为示意、未编译。文中的现场场景与失效反例为构造案例。 </p><ul><li><strong>（A 级）Arm</strong>，<em>CoreSight Architecture Specification</em> 及 <em>Armv7-M Architecture Reference Manual</em> / <em>Armv8-M Architecture Reference Manual</em>：ITM、DWT、ETM、TPIU 与调试接口的体系结构、寄存器与包协议；具体版本以 Arm 现行发布为准。</li><li><strong>（A 级）ST、NXP、Infineon、TI、Renesas 等 MCU 厂商的参考手册与数据手册</strong>：SWO/TRACESWO 引脚复用、ITM/DWT/ETM/TPIU 配置、trace 时钟与 SWO 波特率上限；具体芯片与封装不同。</li><li><strong>（A 级）Segger、Lauterbach、Keil、IAR 等调试工具厂商的 J-Link/J-Trace、Trace32、µVision 文档</strong>：SWO 捕获、ETM 解码、RTT、触发与时间戳说明；以所用工具版本为准。</li><li><strong>（B 级）Arm</strong>，<em>CoreSight Trace and Debug</em> 相关技术文章与白皮书，以及 MCU 厂商的 trace 调试应用笔记：SWO/ETM 配置示例、带宽规划与多工具联调方法。</li><li><strong>（B 级）逻辑分析仪厂商（Saleae、Teledyne LeCroy、Keysight 等）的应用文档</strong>：采样率、存储深度、触发与协议解码；本页仅取其通用采样与时序概念。</li><li><strong>（C 级）嵌入式系统调试与实时系统教材</strong>：中断延迟、调度、指令跟踪与事件时间戳的原理；用于解释“LA 与 trace 证据互补”的分析框架。</li><li><strong>（D 级）工程经验</strong>：同步脉冲、线性拟合、SWO 溢出、LA 采样不足与因果倒置案例来自嵌入式联调实践，需按具体芯片、工具与项目风险调整。</li></ul>`,45)])])}const S=e(n,[["render",o]]);export{u as __pageData,S as default};
