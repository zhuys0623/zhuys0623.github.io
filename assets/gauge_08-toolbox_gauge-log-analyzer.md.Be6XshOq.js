import{_ as n,o,c as e,a6 as d}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"电量计日志解析与寄存器回放：Python 工具箱 Demo","description":"解析主机日志中的 I²C 读写、SOC/SOH、电压电流与错误码，重放到寄存器时间线并定位跳变、断联或学习失败，给出可直接复用的 Python 解析器、判定规则与边界。","frontmatter":{"title":"电量计日志解析与寄存器回放：Python 工具箱 Demo","description":"解析主机日志中的 I²C 读写、SOC/SOH、电压电流与错误码，重放到寄存器时间线并定位跳变、断联或学习失败，给出可直接复用的 Python 解析器、判定规则与边界。","outline":[2,3]},"headers":[],"relativePath":"gauge/08-toolbox/gauge-log-analyzer.md","filePath":"gauge/08-toolbox/gauge-log-analyzer.md","lastUpdated":1798114082000}'),a={name:"gauge/08-toolbox/gauge-log-analyzer.md"};function s(r,t,i,u,l,C){return o(),e("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">电量计 · 08 工具箱 · 日志解析与寄存器回放</div><h1>电量计日志解析与寄存器回放：Python 工具箱 Demo</h1><p class="doc-lead"> “SOC 在 40% 附近跳了一下”“学习一直失败”“读到的数偶尔卡住不动”——这些现象在主机日志里往往只是几百行 I²C 十六进制。靠肉眼翻日志，既慢又容易把“读回旧值”误判成算法跳变，把 OCV 没静置好误判成电芯坏。本页给出一套可复用的 Python 工具箱：约定寄存器映射、解析原始字节、重放寄存器时间线，再用“电流积分对账、NACK 后陈旧值检测、学习状态与错误位”三类规则定位异常。Demo 用一段包含跳变、NACK、学习失败与只读寄存器误写的合成日志，代码可直接运行，输出与判定过程一一对应。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> BOX-LOG</span><span class="chip">章节：08 工具箱 · 日志与寄存器回放</span><span class="chip">对象：1S–4S 电量计 / 主机日志、FA 与产线</span><span class="chip">方法：Python 解析 + 时间线回放 + 规则定位</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 主机日志通常有两种形态：一种是驱动或应用层打印的“解码后数值”，例如 <code>SOC=62.4 V=3.900 I=-0.5</code>；另一种是总线抓包或调试口打印的原始 I²C 读写，例如 <code>READ 0x55 0x00 60 18</code>。前者读起来快，但一旦打印逻辑本身有 bug（字节序、缩放、寄存器偏移、读到旧缓存），日志会“自洽地错”；后者更接近现场，但需要自己解码。工具箱最好两者都能吃：保留原始字节，解析时按寄存器映射解码，并把原始行号与时间戳留在结果里，方便复核。 </p><p> 回放能回答的问题很具体：SOC 变化能否被同一时间窗的电流积分解释？跳变前有没有 NACK、重试或读回陈旧值？学习失败时状态寄存器与 ERR 位是什么？主机有没有写只读寄存器或保留位？它不能回答“真实 SOC 是多少”“电芯是否真的老化”——那需要台架、参考表与对照样。把回放结论写成“日志证据”，而不是“最终根因”，是使用这类工具的第一原则。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 日志解析的核心不是正则，而是<strong>可追溯的语义层</strong>：每条结论都要能追到原始行、原始字节、寄存器地址与时间戳。先统一寄存器映射、字节序、缩放与时间基准，再做回放；先查通信完整性（NACK、重试、陈旧值），再解释算法行为；先看电流积分对账，再谈 SOC 跳变。工具只给“异常候选 + 证据”，根因仍要台架与对照样确认。 </p></div><h2 id="日志回放能回答什么-不能回答什么" tabindex="-1">日志回放能回答什么，不能回答什么 <a class="header-anchor" href="#日志回放能回答什么-不能回答什么" aria-label="Permalink to &quot;日志回放能回答什么，不能回答什么&quot;">​</a></h2><p> 回放的第一层是“事务层”：哪一时刻、向哪个地址、读写了哪个寄存器、原始字节是什么、有没有 NACK 或重试。第二层是“语义层”：按寄存器映射把字节解成 SOC、SOH、电压、电流、温度、标志位与学习状态。第三层是“行为层”：把同一时刻的多个量放在一起，检查它们是否自洽，例如 SOC 变化是否与电流积分一致、电压跳变是否有对应的负载事件、学习状态变化是否伴随错误位。第四层才是“根因候选”：结合固件配置、硬件与现场工况，给出待验证假设。 </p><p> 容易越界的地方有三类。第一，把“日志里 SOC 跳”直接等同于“算法 bug”：跳变可能来自合法的 OCV 锚点修正（长时间静置后）、电量计复位、主机读错寄存器、字节序/缩放变化，甚至是日志时间戳错位。第二，把“学习失败”直接等同于“电芯坏”：OCV 不稳定、静置时间不足、温度变化、Qmax 超出范围都会让学习失败，日志里的 ERR 位往往已经给出线索。第三，把“回放能复现”当成“根因已定位”：回放只证明算法/数据在给定输入下会产生该输出，不能证明输入本身来自真实传感器而非总线错误。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 日志回放的能力与边界（条件：主机侧 I²C/调试日志、带时间戳；不含电量计内部黑盒跟踪数据时）</caption><thead><tr><th>问题</th><th>回放能否回答</th><th>需要什么证据</th><th>不能回答时的下一步</th></tr></thead><tbody><tr><td>SOC 跳变是否与电流积分一致</td><td>能，给出 ΔSOC 与积分期望的差</td><td>连续 SOC、电流、时间戳；容量 Qmax</td><td>若时间戳/采样缺失，补同步日志或逻辑分析仪</td></tr><tr><td>跳变是否由通信错误引起</td><td>部分能：NACK、重试、陈旧值可提示</td><td>总线错误计数、原始字节、读回序列</td><td>用逻辑分析仪抓 I²C 波形与地址/ACK</td></tr><tr><td>学习为何失败</td><td>能读到状态与 ERR 位；能否归因取决于位定义</td><td>状态寄存器、ERR、静置/温度/电流历史</td><td>查手册位定义；台架复现 OCV 静置窗口</td></tr><tr><td>主机是否写了非法配置</td><td>能发现只读/保留位/越界写入</td><td>写事务日志、寄存器访问权限表</td><td>核对主机命令表、结构体位域与字节序</td></tr><tr><td>电芯是否老化/真实 SOC</td><td>不能</td><td>台架容量、DCIR、参考库仑真值</td><td>返回件复现与失效分析</td></tr><tr><td>电压跳变是否由负载引起</td><td>能看相关性，需同步电流/温度</td><td>同拍电压、电流、温度与工况记录</td><td>加示波器/电子负载复现</td></tr></tbody></table></div><h2 id="先约定寄存器映射与日志格式" tabindex="-1">先约定寄存器映射与日志格式 <a class="header-anchor" href="#先约定寄存器映射与日志格式" aria-label="Permalink to &quot;先约定寄存器映射与日志格式&quot;">​</a></h2><p> 为了让解析器可复用，必须把“寄存器映射”从代码里抽出来：每个寄存器一项，包含地址、名称、字节数、是否有符号、缩放、单位、读写属性与枚举值。真实项目应以器件数据手册/技术参考手册为准；本页 Demo 使用一套<strong>为演示约定的虚构寄存器映射</strong>（地址 0x55 的虚构电量计），不对应任何厂商型号。映射一旦确定，解析器、回放器、规则引擎都读同一份配置，避免“工具里一套、固件里一套”。 </p><p> 日志行建议固定语法，保留原始字节与可选注释。Demo 的格式是：<code>[时:分:秒.毫秒] I2C READ 地址 寄存器 数据…</code>、<code>[时:分:秒.毫秒] I2C WRITE 地址 寄存器 数据…</code>、<code>[时:分:秒.毫秒] EVT ERROR 错误码</code>。NACK 用 <code>NACK</code> 代替数据字节。多字节数据按小端（低字节在前）存放，寄存器表标明字节数；读取时按字节数截取，不能按整行长度硬解。时间戳必须来自同一时钟域；如果主机日志与电量计内部时间不同步，先做对齐（例如用一次已知写入或读回做锚点），否则“同拍”判断会错位。 </p><pre><code>[09:15:00.100] I2C READ  0x55 0x06 0C FE   # I=-0.500 A
[09:15:00.101] I2C READ  0x55 0x04 3C 0F   # V=3.900 V
[09:15:00.102] I2C READ  0x55 0x00 60 18   # SOC=62.40%
[09:15:00.103] I2C READ  0x55 0x0A 01 00   # FLAGS=0x0001
[09:15:04.102] I2C READ  0x55 0x00 68 15   # SOC=54.80%（跳变）
[09:15:07.000] I2C READ  0x55 0x00 NACK
[09:15:07.005] EVT ERROR 0x04
[09:15:11.000] I2C WRITE 0x55 0x1A 01 00   # 启动学习
[09:15:12.000] I2C READ  0x55 0x10 02 00   # 学习失败
[09:15:12.010] I2C READ  0x55 0x12 06 00   # ERR=0x0006</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · Demo 使用的虚构寄存器映射（条件：地址 0x55；多字节小端；仅用于演示，真实器件请以数据手册/TRM 为准）</caption><thead><tr><th>地址</th><th>名称</th><th>字节</th><th>类型 / 缩放</th><th>访问</th><th>解码说明</th></tr></thead><tbody><tr><td>0x00</td><td>SOC</td><td>2</td><td>u16 × 0.01 %</td><td>R</td><td>0x1860 → 6240 → 62.40%</td></tr><tr><td>0x02</td><td>SOH</td><td>2</td><td>u16 × 0.01 %</td><td>R</td><td>0x2634 → 9780 → 97.80%</td></tr><tr><td>0x04</td><td>VBAT</td><td>2</td><td>u16 × 1 mV</td><td>R</td><td>0x0F3C → 3900 → 3.900 V</td></tr><tr><td>0x06</td><td>CURR</td><td>2</td><td>i16 × 1 mA</td><td>R</td><td>0xFE0C → −500 → −0.500 A（放电为负，本 Demo 约定）</td></tr><tr><td>0x0A</td><td>FLAGS</td><td>2</td><td>u16 位域</td><td>R</td><td>bit0 OCV 锚点有效；bit1 学习有效；bit2 I²C 异常；bit3 配置有效</td></tr><tr><td>0x0E</td><td>QMAX</td><td>2</td><td>u16 × 1 mAh</td><td>R</td><td>0x1388 → 5000 mAh；用于电流积分对账</td></tr><tr><td>0x10</td><td>LEARN</td><td>2</td><td>u16 枚举</td><td>R</td><td>0 idle、1 learning、2 failed、3 done</td></tr><tr><td>0x12</td><td>ERR</td><td>2</td><td>u16 位域</td><td>R</td><td>bit0 I²C timeout、bit1 OCV unstable、bit2 Qmax out of range、bit3 config CRC</td></tr><tr><td>0x1A</td><td>CONTROL</td><td>2</td><td>u16 命令</td><td>W</td><td>bit0 启动学习、bit1 中止、bit2 软复位；其余保留</td></tr><tr><td>0x1C</td><td>DEVICE_ID</td><td>2</td><td>u16 常数</td><td>R</td><td>只读；写入应被拒绝或忽略，工具按错误标记</td></tr></tbody></table></div><h2 id="解析器-把文本变成事务与寄存器时间线" tabindex="-1">解析器：把文本变成事务与寄存器时间线 <a class="header-anchor" href="#解析器-把文本变成事务与寄存器时间线" aria-label="Permalink to &quot;解析器：把文本变成事务与寄存器时间线&quot;">​</a></h2><p> 解析器按“逐行 → 事务 → 寄存器事件 → 时间线”四步走。逐行阶段去掉注释、跳过空行、解析时间戳与方向；事务阶段区分 READ/WRITE/NACK/EVT，保留原始行号与原始字节；寄存器事件阶段按映射表查地址、取字节数、按小端拼成整数、处理有符号数与缩放；时间线阶段把同一时刻或同一采样窗口的 SOC/V/I/FLAGS 组合成快照。每一层都保留原始行索引，出问题时能回跳原日志，而不是只给一个“解析后 CSV”。 </p><p> 工程上最容易出错的不是正则，而是语义细节。第一，<strong>字节序与有符号</strong>：<code>FE 0C</code> 按小端是 0x0CFE 还是 0xFE0C，取决于文档；如果按大端解，−500 mA 会变成巨大的正数。第二，<strong>缩放与单位</strong>：SOC 的 0.01% 与 0.1%、电流的 mA 与 A、温度的 0.1 ℃ 与 0.01 ℃，混一个就会差十倍。第三，<strong>多字节读的原子性</strong>：如果主机分两次读 0x00/0x01，中间电量计更新了 SOC，可能拼出“高字节旧、低字节新”的跳变；回放时看到跳变要先排除这种读撕裂。第四，<strong>重试与缓存</strong>：NACK 后主机若直接返回上次缓存值，日志里会出现“数值不变但时间在走”，要与真实 SOC 不变区分。第五，<strong>时间戳</strong>：串口打印、主机系统时间与总线时间可能不同源，跨源比较前要校准。 </p><ol class="steps"><li><strong>冻结映射：</strong>从数据手册/TRM 抄出地址、字节数、符号、缩放、访问属性与位定义，写成一份 JSON/CSV；版本与固件版本绑定。</li><li><strong>保留原文：</strong>解析前先归档原始日志与校验和；解析结果每行带原文件行号、时间戳与原始字节，便于复核。</li><li><strong>检查完整性：</strong>统计 NACK、超时、重试、异常长度、未知地址、读写权限冲突；先看通信层再解释业务层。</li><li><strong>解成物理量：</strong>按映射解码并做范围检查（SOC 0–100%、电压在合理区间、温度合理）；超出范围先标记，不静默截断。</li><li><strong>组快照并对账：</strong>把同拍或同窗口的 SOC、电流、电压、FLAGS 组合；用电流积分计算期望 ΔSOC，与实测 ΔSOC 比较。</li><li><strong>跑规则并留证：</strong>每条异常给出规则名、阈值、原始行号与上下文；按时间排序，区分“通信异常”“行为异常”“配置异常”。</li></ol><h2 id="可运行-demo-解析日志、回放时间线、定位三类异常" tabindex="-1">可运行 Demo：解析日志、回放时间线、定位三类异常 <a class="header-anchor" href="#可运行-demo-解析日志、回放时间线、定位三类异常" aria-label="Permalink to &quot;可运行 Demo：解析日志、回放时间线、定位三类异常&quot;">​</a></h2><p> 下面的脚本只依赖 Python 标准库，保存为 <code>gauge_log_analyzer.py</code> 后运行 <code>python gauge_log_analyzer.py</code> 即可复现。日志是内嵌的合成数据，约 50 行，模拟 09:15:00–09:15:13 的一段主机采样：前 3 s 正常放电，SOC 从 62.40% 缓慢降到 62.37%；第 4.1 s 突然读到 54.80%，而电流仍是 −0.52 A、电压只是从 3.897 V 缓降到 3.896 V；第 7 s 出现 NACK 与 <code>ERR=0x04</code>，之后两拍 SOC 保持 54.78%；第 11 s 主机写 <code>CONTROL=0x0001</code> 启动学习，读回状态先 1（进行中）后 2（失败），<code>ERR=0x0006</code>；第 13 s 主机向只读 <code>DEVICE_ID</code> 写入 0x0042。所有数据为构造，寄存器映射为虚构。 </p><p> 脚本输出三部分：解析计数、寄存器时间线（每个 SOC 读回一行，带同拍电压/电流/FLAGS）、按时间排序的定位结果。规则包括：SOC 跳变对账（阈值 1 个百分点）、NACK 后连续两拍 SOC 不变且电流非零的陈旧值检测、学习状态从进行中变失败并结合 ERR 位、写入只读寄存器、CONTROL 保留位检查。阈值、映射与规则都应放在配置里，便于不同产品复用。 </p><pre><code># 电量计主机日志解析与寄存器回放（示意寄存器映射，不对应任何真实型号）
# 日志格式：[时间] I2C READ/WRITE 地址 寄存器 数据... 或 EVT ERROR 错误码
LOG = &quot;&quot;&quot;\\
[09:15:00.000] I2C READ  0x55 0x02 34 26   # SOH=97.80%
[09:15:00.001] I2C READ  0x55 0x0E 88 13   # QMAX=5000 mAh
[09:15:00.100] I2C READ  0x55 0x06 0C FE   # I=-0.500 A
[09:15:00.101] I2C READ  0x55 0x04 3C 0F   # V=3.900 V
[09:15:00.102] I2C READ  0x55 0x00 60 18   # SOC=62.40%
[09:15:00.103] I2C READ  0x55 0x0A 01 00   # FLAGS=0x0001
[09:15:01.100] I2C READ  0x55 0x06 02 FE   # I=-0.510 A
[09:15:01.101] I2C READ  0x55 0x04 3B 0F   # V=3.899 V
[09:15:01.102] I2C READ  0x55 0x00 5F 18   # SOC=62.39%
[09:15:01.103] I2C READ  0x55 0x0A 01 00
[09:15:02.100] I2C READ  0x55 0x06 F8 FD   # I=-0.520 A
[09:15:02.101] I2C READ  0x55 0x04 3A 0F   # V=3.898 V
[09:15:02.102] I2C READ  0x55 0x00 5E 18   # SOC=62.38%
[09:15:02.103] I2C READ  0x55 0x0A 01 00
[09:15:03.100] I2C READ  0x55 0x06 F8 FD
[09:15:03.101] I2C READ  0x55 0x04 39 0F   # V=3.897 V
[09:15:03.102] I2C READ  0x55 0x00 5D 18   # SOC=62.37%
[09:15:03.103] I2C READ  0x55 0x0A 01 00
[09:15:04.100] I2C READ  0x55 0x06 F8 FD
[09:15:04.101] I2C READ  0x55 0x04 38 0F   # V=3.896 V
[09:15:04.102] I2C READ  0x55 0x00 68 15   # SOC=54.80%  &lt;- 跳变
[09:15:04.103] I2C READ  0x55 0x0A 01 00
[09:15:05.100] I2C READ  0x55 0x06 F8 FD
[09:15:05.101] I2C READ  0x55 0x04 37 0F   # V=3.895 V
[09:15:05.102] I2C READ  0x55 0x00 67 15   # SOC=54.79%
[09:15:05.103] I2C READ  0x55 0x0A 01 00
[09:15:06.100] I2C READ  0x55 0x06 F8 FD
[09:15:06.101] I2C READ  0x55 0x04 36 0F   # V=3.894 V
[09:15:06.102] I2C READ  0x55 0x00 66 15   # SOC=54.78%
[09:15:06.103] I2C READ  0x55 0x0A 01 00
[09:15:07.000] I2C READ  0x55 0x00 NACK
[09:15:07.005] EVT ERROR 0x04
[09:15:08.100] I2C READ  0x55 0x06 F8 FD
[09:15:08.101] I2C READ  0x55 0x04 35 0F   # V=3.893 V
[09:15:08.102] I2C READ  0x55 0x00 66 15   # SOC=54.78%  &lt;- 未更新
[09:15:08.103] I2C READ  0x55 0x0A 05 00   # FLAGS: I2C error
[09:15:09.100] I2C READ  0x55 0x06 F8 FD
[09:15:09.101] I2C READ  0x55 0x04 34 0F   # V=3.892 V
[09:15:09.102] I2C READ  0x55 0x00 66 15   # SOC=54.78%  &lt;- 未更新
[09:15:09.103] I2C READ  0x55 0x0A 05 00
[09:15:10.100] I2C READ  0x55 0x06 F8 FD
[09:15:10.101] I2C READ  0x55 0x04 33 0F   # V=3.891 V
[09:15:10.102] I2C READ  0x55 0x00 64 15   # SOC=54.76%
[09:15:10.103] I2C READ  0x55 0x0A 01 00
[09:15:11.000] I2C WRITE 0x55 0x1A 01 00   # CONTROL: 启动学习
[09:15:11.100] I2C READ  0x55 0x10 01 00   # LEARN: 进行中
[09:15:12.000] I2C READ  0x55 0x10 02 00   # LEARN: 失败
[09:15:12.010] I2C READ  0x55 0x12 06 00   # ERR: 0x0006
[09:15:13.000] I2C WRITE 0x55 0x1C 42 00   # 写只读 DEVICE_ID
&quot;&quot;&quot;

REGS = {
    0x00: (&quot;SOC&quot;, 2, False, 0.01, &quot;%&quot;, &quot;R&quot;),
    0x02: (&quot;SOH&quot;, 2, False, 0.01, &quot;%&quot;, &quot;R&quot;),
    0x04: (&quot;VBAT&quot;, 2, False, 0.001, &quot;V&quot;, &quot;R&quot;),
    0x06: (&quot;CURR&quot;, 2, True, 0.001, &quot;A&quot;, &quot;R&quot;),
    0x08: (&quot;TEMP&quot;, 2, True, 0.1, &quot;C&quot;, &quot;R&quot;),
    0x0A: (&quot;FLAGS&quot;, 2, False, 1.0, &quot;&quot;, &quot;R&quot;),
    0x0C: (&quot;CYCLE&quot;, 2, False, 1.0, &quot;&quot;, &quot;R&quot;),
    0x0E: (&quot;QMAX&quot;, 2, False, 1.0, &quot;mAh&quot;, &quot;R&quot;),
    0x10: (&quot;LEARN&quot;, 2, False, 1.0, &quot;&quot;, &quot;R&quot;),
    0x12: (&quot;ERR&quot;, 2, False, 1.0, &quot;&quot;, &quot;R&quot;),
    0x1A: (&quot;CONTROL&quot;, 2, False, 1.0, &quot;&quot;, &quot;W&quot;),
    0x1C: (&quot;ID&quot;, 2, False, 1.0, &quot;&quot;, &quot;R&quot;),
}
ERR_BITS = {0: &quot;I2C timeout&quot;, 1: &quot;OCV unstable&quot;, 2: &quot;Qmax out of range&quot;, 3: &quot;config CRC&quot;}
LEARN = {0: &quot;idle&quot;, 1: &quot;learning&quot;, 2: &quot;failed&quot;, 3: &quot;done&quot;}


def to_s(ts):
    h, m, s = ts.split(&quot;:&quot;)
    return int(h) * 3600 + int(m) * 60 + float(s)


def decode(reg, data):
    name, nbytes, signed, scale, unit, access = REGS[reg]
    if len(data) &lt; nbytes:
        return None
    raw = int.from_bytes(bytes(data[:nbytes]), &quot;little&quot;, signed=signed)
    return raw, raw * scale, unit


lines = LOG.strip().splitlines()
reads = {}
events = []
writes = []
for ln in lines:
    body = ln.split(&quot;#&quot;, 1)[0].strip()
    if not body:
        continue
    ts, rest = body[1:].split(&quot;]&quot;, 1)
    t = to_s(ts)
    parts = rest.strip().split()
    if parts[0] == &quot;EVT&quot; and parts[1] == &quot;ERROR&quot;:
        events.append((t, ts, int(parts[2], 16)))
        continue
    direction, addr, reg_s, *tail = parts[1:]
    reg = int(reg_s, 16)
    if direction == &quot;READ&quot;:
        if tail and tail[0] == &quot;NACK&quot;:
            events.append((t, ts, &quot;NACK&quot;))
            continue
        data = [int(x, 16) for x in tail]
        dec = decode(reg, data)
        if dec is None:
            continue
        reads.setdefault(reg, []).append((t, ts, dec[0], dec[1]))
    else:
        val = int.from_bytes(bytes(int(x, 16) for x in tail[:2]), &quot;little&quot;)
        writes.append((t, ts, reg, val))

# 回放：按 SOC 读回值组织时间线
soc_reads = reads[0x00]
nack_at = None
for (t, ts, code) in events:
    if code == &quot;NACK&quot;:
        nack_at = ts
print(f&quot;解析：I2C 读 {sum(len(v) for v in reads.values())} 条，写 {len(writes)} 条，异常事件 {len(events)} 条&quot;)
print(&quot;寄存器时间线：&quot;)
print(&quot;  时间          SOC%    SOH%    Vbat/V   I/A     FLAGS  LEARN     备注&quot;)
prev_soc = prev_t = prev_i = None
stale_hits = 0
soc_seen = []
findings = []
for (t, ts, raw, soc) in soc_reads:
    # 找与 SOC 同一拍（最近一次）的电流/电压/标志
    i_now = min(reads[0x06], key=lambda r: abs(r[0] - t))[3] if 0x06 in reads else 0.0
    v_now = min(reads[0x04], key=lambda r: abs(r[0] - t))[3] if 0x04 in reads else 0.0
    f_now = min(reads[0x0A], key=lambda r: abs(r[0] - t))[2] if 0x0A in reads else 0
    soh_now = min(reads[0x02], key=lambda r: abs(r[0] - t))[3] if 0x02 in reads else float(&quot;nan&quot;)
    learn_now = next((r[2] for r in reads.get(0x10, []) if abs(r[0] - t) &lt; 0.2), None)
    note = &quot;&quot;
    if prev_soc is not None:
        dt = t - prev_t
        expected = (prev_i + i_now) / 2.0 * dt / 3600.0 / 5.0 * 100.0
        delta = soc - prev_soc
        if abs(delta - expected) &gt; 1.0:
            note = f&quot;跳变 {delta:+.2f}%（1 s 电流积分应约 {expected:+.3f}%）&quot;
            findings.append((&quot;高&quot;, ts, f&quot;SOC 从 {prev_soc:.2f}% 跳到 {soc:.2f}%，Δ={delta:+.2f}%，&quot;
                                f&quot;同拍电流 {i_now:.3f} A、电压 {v_now:.3f} V 无突变；跳变无法由库仑积分解释，&quot;
                                f&quot;优先查 SOC 更新/OCV 锚点/读回对齐。&quot;))
        if nack_at is not None and ts &gt; nack_at and soc_seen and abs(soc - soc_seen[-1]) &lt; 1e-9 and abs(i_now) &gt; 0.1:
            stale_hits += 1
            note = (note + &quot;；&quot; if note else &quot;&quot;) + &quot;SOC 未随电流更新&quot;
            if stale_hits == 2:
                findings.append((&quot;中&quot;, ts, f&quot;SOC 连续 {stale_hits} 拍保持 {soc:.2f}% 附近而电流 {i_now:.3f} A 持续；&quot;
                                    f&quot;此前 {nack_at} 出现 NACK 与 ERR=0x04，判为通信中断/读回旧值，不是真实 SOC 不变。&quot;))
        if stale_hits and abs(delta) &gt; 1e-9:
            stale_hits = 0
    print(f&quot;  {ts}  {soc:6.2f}  {soh_now:6.2f}  {v_now:6.3f}  {i_now:+6.3f}  0x{f_now:04X}  &quot;
          f&quot;{(LEARN.get(learn_now, &#39;-&#39;) if learn_now is not None else &#39;-&#39;):9s} {note}&quot;)
    soc_seen.append(soc)
    prev_soc, prev_t, prev_i = soc, t, i_now

# 事件类异常
for (t, ts, code) in events:
    if code == 0x04:
        findings.append((&quot;中&quot;, ts, &quot;EVT ERROR 0x04（I2C timeout）：与 NACK 同一时刻，属于通信层异常。&quot;))

# 学习失败
learn_vals = reads.get(0x10, [])
start_writes = [w for w in writes if w[2] == 0x1A and w[3] &amp; 0x0001]
failed = [r for r in learn_vals if r[2] == 2]
if failed:
    findings.append((&quot;高&quot;, failed[0][1], &quot;学习启动后状态从 0x0001（进行中）变为 0x0002（failed）；&quot;
                                          &quot;需结合 ERR 与 OCV 静置窗口、Qmax 范围排查，不应直接判定电芯坏。&quot;))
    err_reads = reads.get(0x12, [])
    if err_reads:
        ev = err_reads[-1][2]
        bits = [ERR_BITS[b] for b in ERR_BITS if (ev &gt;&gt; b) &amp; 1]
        findings.append((&quot;高&quot;, err_reads[-1][1], f&quot;ERR=0x{ev:04X}：&quot; + &quot;、&quot;.join(bits) +
                                                  &quot;；与学习失败一致，优先查 OCV 稳定窗口与 Qmax 学习条件。&quot;))

# 写只读 / 保留位
for (t, ts, reg, val) in writes:
    name, nbytes, signed, scale, unit, access = REGS.get(reg, (&quot;?&quot;, 2, False, 1, &quot;&quot;, &quot;?&quot;))
    if access == &quot;R&quot;:
        findings.append((&quot;中&quot;, ts, f&quot;向只读寄存器 0x{reg:02X}（{name}）写入 0x{val:04X}；应检查主机命令表/寄存器定义/位域错位。&quot;))
    if reg == 0x1A and (val &amp; ~0x0007):
        findings.append((&quot;高&quot;, ts, f&quot;CONTROL 写入 0x{val:04X}，含保留位；只允许 bit0–bit2，避免误触发复位/学习。&quot;))

print()
print(&quot;定位结果（按时间）：&quot;)
for sev, ts, msg in sorted(findings, key=lambda x: x[1]):
    print(f&quot;  [{sev}] {ts} {msg}&quot;)
</code></pre><p> 输出先给出解析统计：45 条解码后的 I²C 读、2 条写、2 条异常事件（NACK 与 EVT ERROR）；时间线上 4.102 s 的 SOC 行直接标出“跳变 −7.57%（1 s 电流积分应约 −0.003%）”。为什么是 −0.003%？0.52 A × 1 s = 0.52 As；5 Ah = 18000 As；比例 0.52/18000 ≈ 0.0000289，即约 0.0029 个百分点。7.57 与 0.003 差三个数量级，显然不能由库仑积分解释；同拍电压只降了 1 mV，也不像真实负载突变。定位结果因此把这条列为“高优先级行为异常”，并明确下一步查 SOC 更新/OCV 锚点/读回对齐，而不是直接说“算法错”。 </p><p> 第二条线索是通信：7.000 s 的 NACK 读、7.005 s 的 <code>EVT ERROR 0x04</code>（本 Demo 约定为 I²C timeout），随后 8.102 s 与 9.102 s 两拍 SOC 都停在 54.78%，FLAGS 的 bit2（I²C 异常）为 1，直到 10.102 s 才恢复更新。脚本在第二拍相同值时给出“陈旧值/通信中断”的定位：单看“SOC 两拍不变”可能是电流接近零，但这里电流 −0.52 A 持续，加上 NACK 与 FLAGS，通信异常更可信。这个区分很重要：如果没有 NACK 与电流信息，仅凭“SOC 不变”就会误判。 </p><pre><code>解析：I2C 读 45 条，写 2 条，异常事件 2 条
寄存器时间线：
  时间          SOC%    SOH%    Vbat/V   I/A     FLAGS  LEARN     备注
  09:15:00.102   62.40   97.80   3.900  -0.500  0x0001  -         
  09:15:01.102   62.39   97.80   3.899  -0.510  0x0001  -         
  09:15:02.102   62.38   97.80   3.898  -0.520  0x0001  -         
  09:15:03.102   62.37   97.80   3.897  -0.520  0x0001  -         
  09:15:04.102   54.80   97.80   3.896  -0.520  0x0001  -         跳变 -7.57%（1 s 电流积分应约 -0.003%）
  09:15:05.102   54.79   97.80   3.895  -0.520  0x0001  -         
  09:15:06.102   54.78   97.80   3.894  -0.520  0x0001  -         
  09:15:08.102   54.78   97.80   3.893  -0.520  0x0005  -         SOC 未随电流更新
  09:15:09.102   54.78   97.80   3.892  -0.520  0x0005  -         SOC 未随电流更新
  09:15:10.102   54.76   97.80   3.891  -0.520  0x0001  -         

定位结果（按时间）：
  [高] 09:15:04.102 SOC 从 62.37% 跳到 54.80%，Δ=-7.57%，同拍电流 -0.520 A、电压 3.896 V 无突变；跳变无法由库仑积分解释，优先查 SOC 更新/OCV 锚点/读回对齐。
  [中] 09:15:07.005 EVT ERROR 0x04（I2C timeout）：与 NACK 同一时刻，属于通信层异常。
  [中] 09:15:09.102 SOC 连续 2 拍保持 54.78% 附近而电流 -0.520 A 持续；此前 09:15:07.000 出现 NACK 与 ERR=0x04，判为通信中断/读回旧值，不是真实 SOC 不变。
  [高] 09:15:12.000 学习启动后状态从 0x0001（进行中）变为 0x0002（failed）；需结合 ERR 与 OCV 静置窗口、Qmax 范围排查，不应直接判定电芯坏。
  [高] 09:15:12.010 ERR=0x0006：OCV unstable、Qmax out of range；与学习失败一致，优先查 OCV 稳定窗口与 Qmax 学习条件。
  [中] 09:15:13.000 向只读寄存器 0x1C（ID）写入 0x0042；应检查主机命令表/寄存器定义/位域错位。
</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · Demo 日志的定位结果与处置（条件：合成日志、虚构寄存器映射；阈值为演示值，实际按产品调整）</caption><thead><tr><th>时间</th><th>现象</th><th>规则 / 证据</th><th>优先怀疑</th><th>下一步</th></tr></thead><tbody><tr><td>09:15:04.102</td><td>SOC 62.37% → 54.80%（−7.57%）</td><td>电流积分期望约 −0.003%；电压、电流同拍无突变</td><td>SOC 更新/OCV 锚点异常、寄存器读回错位、主机缓存</td><td>查同拍原始字节与读序；核对 OCV 锚点/复位事件；台架回放</td></tr><tr><td>09:15:07.000–07.005</td><td>NACK；ERR=0x04</td><td>EVT ERROR 0x04 = I²C timeout</td><td>总线/主机 I²C 时序、上拉、地弹</td><td>逻辑分析仪抓波形；查 400 kHz 边沿与重试策略</td></tr><tr><td>09:15:08.102–09.102</td><td>SOC 连续两拍停在 54.78%，电流 −0.52 A</td><td>NACK 后数值不变 + FLAGS bit2=1</td><td>主机读回旧值、驱动缓存、通信中断</td><td>检查驱动重试/缓存逻辑；确认是否把旧值当新值上报</td></tr><tr><td>09:15:12.000–12.010</td><td>学习从 1 变 2（failed）；ERR=0x0006</td><td>LEARN 枚举 + ERR bit1/bit2 = OCV unstable、Qmax out of range</td><td>静置不足/OCV 未稳、Qmax 学习窗口不对、容量参数超范围</td><td>看学习前静置与温度；核对 OCV 锚点条件；不要先换电芯</td></tr><tr><td>09:15:13.000</td><td>向只读 DEVICE_ID（0x1C）写入 0x0042</td><td>读写权限表 + 写事务</td><td>主机命令表/结构体位域错位</td><td>核对写地址、字节序与保留位；加写前权限校验</td></tr></tbody></table></div><p> 最后一条“向只读寄存器写入”在真实系统里可能被器件静默忽略，也可能触发未定义行为；无论哪种，工具都应把它列为配置风险，因为同一套写逻辑可能顺带写错别的寄存器。Demo 里 <code>ERR=0x0006</code> 同时置了 OCV unstable 与 Qmax out of range，这正是学习失败常见的两类原因；如果只看“学习失败”就退电芯，会漏掉静置窗口或 OCV 表的问题。实际器件的 ERR 位定义可能不同，必须按手册解码，不能照搬本 Demo。 </p><h2 id="失效反例-把-soc-跳变-判成算法-bug-结果漏了读到旧值" tabindex="-1">失效反例：把“SOC 跳变”判成算法 bug，结果漏了读到旧值 <a class="header-anchor" href="#失效反例-把-soc-跳变-判成算法-bug-结果漏了读到旧值" aria-label="Permalink to &quot;失效反例：把“SOC 跳变”判成算法 bug，结果漏了读到旧值&quot;">​</a></h2><p><strong>现象：</strong>现场日志显示 SOC 从 41% 突然掉到 13%，随后又回到 40%；算法工程师按“平台区跳变”改了滤波与锚点，问题仍在。回放原始日志发现：掉到 13% 的那一拍之前有一次 NACK，主机驱动在 NACK 后没有重试成功，直接用上次缓存拼了一个值；同时读到的一帧 SOC 原始字节与寄存器地址错位（读 0x00 却拿到相邻寄存器的低字节），把一个小数值解成了 13%。由于主机上报的是“解码后值”，CSV 里看不出原始字节，算法团队被表象带走了。 </p><p><strong>根因：</strong>两层问题叠加。通信层：NACK 后重试/缓存策略不当，把陈旧或部分数据当新值；解析层：日志只记录解码后的物理量，没有保留原始寄存器与字节，无法验证读回是否合法。第三层才是算法：即使算法完全正确，输入了一个错误的 SOC 读回值，输出当然会跳。 </p><p><strong>验证：</strong>①拿原始总线日志/逻辑分析仪抓包，核对 NACK 时刻的地址、ACK 与读回字节；②在解析器里按寄存器映射重新解码，检查跳变拍的原始字节是否符合范围与编码；③对同一工况重放，若把 NACK 后的缓存值剔除，跳变是否消失；④在主机驱动里注入 NACK，确认重试与上报逻辑是否会泄漏旧值。只有这些都排除后，才回到算法/OCV 表。 </p><p><strong>对策：</strong>主机驱动对 NACK 做重试与超时上报，不把缓存值当新值；日志同时保留原始行与解码值；解析器加“通信完整性优先”规则：跳变前若有 NACK/重试/长度异常，先标通信风险；跳变对账不通过时，给出原始字节与期望范围，而不是只给一个差值；对学习失败先读 ERR 位与静置/温度历史，再决定是否动电芯。工具层面保留“规则 → 原始行”的追溯链，避免二次误判。 </p><div class="callout warn"><div class="callout-title">回放不是“真相机”</div><p> 日志回放的是记录下来的数据与固件行为；如果日志本身缺字节、时间戳错位、采样丢帧，回放再精细也只能在“记录的世界”里自洽。任何“高优先级”结论都应回到原始总线波形、台架复现或对照样验证，不要把解析器的规则输出直接当失效分析报告。 </p></div><h2 id="把一次性脚本变成工具箱" tabindex="-1">把一次性脚本变成工具箱 <a class="header-anchor" href="#把一次性脚本变成工具箱" aria-label="Permalink to &quot;把一次性脚本变成工具箱&quot;">​</a></h2><p> 一次排查写的脚本很容易变成“只有作者会跑”的孤本。要让它可维护，建议拆成四层：<strong>读取层</strong>负责归档、去重、时间归一与脱敏；<strong>解码层</strong>读取寄存器映射 JSON，输出带原始行号与字节的事件；<strong>回放层</strong>组织时间线、对账与状态机（SOC、学习、保护）；<strong>规则层</strong>用独立配置的阈值与表达式产生异常，并输出 JSON/CSV/HTML 报告。每层都有最小测试样例：已知原始字节 → 期望物理量、已知时间线 → 期望异常、已知异常 → 期望报告。 </p><p> 工具还要考虑工程约束。时间戳要统一到 UTC 或设备单调时钟，跨源比较前做对齐；日志量按天轮转与压缩，保留关键事件前后各若干秒的快照；敏感信息（序列号、密钥、客户标识）可按需脱敏，但内部排查要保留映射；寄存器映射与规则配置要版本化，和固件版本绑定；输出的每条异常都要带原始日志行号与原始字节，便于复核和作为 RMA 证据。对多台设备/多个夹具的批量日志，可按序列号分组、按时间对齐，先算每台的对账残差，再做分布与聚类。 </p><pre><code>{
  &quot;reg_map&quot;: &quot;gauge_regs_v1.json&quot;,
  &quot;rules&quot;: {
    &quot;soc_jump_pct&quot;: 1.0,
    &quot;stale_samples&quot;: 2,
    &quot;min_abs_current_a&quot;: 0.1,
    &quot;learning_fail_states&quot;: [2],
    &quot;readonly_regs&quot;: [&quot;0x1C&quot;],
    &quot;control_reserved_mask&quot;: &quot;0xFFF8&quot;
  },
  &quot;output&quot;: [&quot;timeline.csv&quot;, &quot;findings.json&quot;, &quot;report.html&quot;]
}</code></pre><div class="table-wrap"><table class="data"><caption>表 4 · 工具箱模块与验收口径（条件：主机侧日志、单设备或小批量；多设备批量需增加分组与对齐）</caption><thead><tr><th>模块</th><th>输入</th><th>输出</th><th>最小验收</th><th>常见坑</th></tr></thead><tbody><tr><td>读取 / 归档</td><td>原始日志、固件/配置版本、设备 SN</td><td>规范化日志、校验和、索引</td><td>不丢行、不改字节、时间可追溯</td><td>边读边覆盖、时区混用、注释被误当数据</td></tr><tr><td>解码</td><td>寄存器映射 JSON、原始字节</td><td>物理量、范围标记、原始行号</td><td>有符号/字节序/缩放/保留值测试全过</td><td>大端小端、字节数错、缩放差十倍</td></tr><tr><td>回放</td><td>事件、容量、时间戳</td><td>时间线、ΔSOC 对账、状态机</td><td>跳变/陈旧/学习/配置异常可复现</td><td>时间错位、丢帧、把缓存值当新值</td></tr><tr><td>规则 / 报告</td><td>时间线、阈值配置</td><td>findings JSON/CSV/HTML</td><td>每条结论带原始行与阈值；误报有说明</td><td>规则互相覆盖、无上下文、把候选当根因</td></tr></tbody></table></div><h2 id="上线前检查清单" tabindex="-1">上线前检查清单 <a class="header-anchor" href="#上线前检查清单" aria-label="Permalink to &quot;上线前检查清单&quot;">​</a></h2><ol class="steps"><li><strong>映射与固件同版本：</strong>寄存器映射、位定义、ERR/枚举与固件/配置版本一一对应，变更时同步更新并重跑样例。</li><li><strong>原始数据可追溯：</strong>归档原始日志与校验和；解析结果保留原文件行号、时间戳、设备 SN 与原始字节。</li><li><strong>先通信后算法：</strong>统计 NACK、超时、重试、异常长度、写只读/保留位；这些异常存在时，先标通信风险再解释 SOC。</li><li><strong>对账口径写清：</strong>容量 Qmax、电流符号、采样时间、缩放单位；ΔSOC 期望按同一时间窗积分，不能用平均电流拍脑袋。</li><li><strong>陈旧值规则带上下文：</strong>“数值不变”只有在电流非零、NACK/重试/超时存在时才判陈旧；电流接近零或静置时不变是正常。</li><li><strong>学习失败先看 ERR：</strong>区分 OCV unstable、Qmax range、温度/静置不足与真实电芯异常；不要先退电芯。</li><li><strong>规则可配置、可回归：</strong>阈值不进硬编码；用已知金样日志做回归，规则改动要能解释误报/漏报变化。</li><li><strong>输出可交付：</strong>findings 带严重级、时间、证据、下一步；报告可用于 RMA/8D 附件，并与<a href="/gauge/09-field/rma-log-evidence-loop.html">现场日志闭环</a>衔接。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · 电量计数据手册、技术参考手册与勘误：</strong>TI bq27z561、bq34z100-G1、bq40z50-R2，ADI/Maxim MAX17201，ST STC3115 等器件的寄存器地址、位定义、字节序、ERR/状态枚举与访问属性以对应厂商当前文档为准；本页寄存器映射为虚构示例。</li><li><strong>A 级 · NXP <em>I²C-bus specification and user manual</em>（UM10204，Rev. 7.0，2021）：</strong>I²C 事务格式、NACK、时钟拉伸与电气约束的规范依据；用于理解日志中的地址/ACK 与总线异常。</li><li><strong>A 级 · SMBus Specification（Smart Battery System Specifications）：</strong>电量计常用的 SMBus 事务、超时与告警机制；具体版本与限值以 SBS 官方文档为准。</li><li><strong>B 级 · TI 电量计评估工具与日志导出说明（bqStudio 等，ti.com 当前版本）：</strong>主机日志/寄存器快照的常见字段与导出方式；用于对照真实工具的日志格式。</li><li><strong>B 级 · Saleae <em>Logic 2</em> 文档与 sigrok/PulseView 文档：</strong>逻辑分析仪抓 I²C 波形、协议解码与触发设置；用于把主机日志与总线波形交叉验证。</li><li><strong>B 级 · Linux 内核 i2c-dev 文档与 i2c-tools 文档：</strong>主机侧 I²C 访问、重试与错误码的工程背景；用于理解驱动层缓存/NACK 行为。</li><li><strong>D 级 · 本页 Demo 与合成日志：</strong>日志内容、寄存器地址/位域、容量 5 Ah、阈值与异常时刻均为构造；−7.57%、−0.003%、ERR=0x0006、54.78% 等为脚本输出，不对应任何真实设备或现场。实际分析须以真实日志、器件手册与台架验证为准。</li></ol><p> 边界：本页聚焦主机侧日志的解析、回放与异常候选定位，不替代逻辑分析仪波形、电量计内部黑盒跟踪数据与台架失效分析；也不展开日志平台、云端存储与大规模流处理。与返回件复现、对照样和根因分类的关系见<a href="/gauge/06-validation/field-rma-validation.html">《现场返回件复现与失效验证》</a>；现场该采哪些日志、如何形成证据链见<a href="/gauge/09-field/rma-log-evidence-loop.html">《现场日志采集与 RMA 闭环》</a>；产线误报的第一时间排查见<a href="/gauge/09-field/production-line-troubleshooting.html">《产线误报与不良排查》</a>；数据手册寄存器读法见<a href="/gauge/07-reference/datasheet-reading.html">《电量计数据手册关键参数解读》</a>。 </p><p> 本页核对截至 2026-12；器件手册、I²C/SMBus 规范与工具文档可能更新，寄存器与错误码以官方最新版本为准。Demo 仅依赖 Python 3 标准库，已在编写环境实跑；用于实际日志前，请替换寄存器映射与日志格式，并保留原始证据与版本记录。 </p>`,43)])])}const R=n(a,[["render",s]]);export{q as __pageData,R as default};
