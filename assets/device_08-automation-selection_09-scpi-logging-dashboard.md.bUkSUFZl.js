import{_ as o,o as e,c as n,a6 as s}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"仪器自动化数据看板：采集、统计与异常报警 Demo","description":"用 Python 采集多台仪器、写 SQLite 时序日志、做滚动统计与带滞回/去抖的阈值报警，生成可回放的 HTML 看板；并解释为什么“采到了”不等于“知道何时异常”。","frontmatter":{"title":"仪器自动化数据看板：采集、统计与异常报警 Demo","description":"用 Python 采集多台仪器、写 SQLite 时序日志、做滚动统计与带滞回/去抖的阈值报警，生成可回放的 HTML 看板；并解释为什么“采到了”不等于“知道何时异常”。","outline":[2,3]},"headers":[],"relativePath":"device/08-automation-selection/09-scpi-logging-dashboard.md","filePath":"device/08-automation-selection/09-scpi-logging-dashboard.md","lastUpdated":1798114082000}'),a={name:"device/08-automation-selection/09-scpi-logging-dashboard.md"};function r(u,t,l,d,i,q){return e(),n("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">设备 · 08 自动化、选型与排障 · 数据看板</div><h1>仪器自动化数据看板：采集、统计与异常报警 Demo</h1><p class="doc-lead"> 台架连续跑 40 分钟，CSV 里躺着几万行电压、电流与温度，事后却没人说得清“过压发生在第几秒、持续多久、是不是被均值抹掉了”。数据看板的价值不在多漂亮，而在：每条读数有时间与序号、统计窗口说清楚、报警有滞回与去抖、异常可以回放与复算。本文从采集层讲到 SQLite 日志、滚动统计、报警状态机与 HTML 看板，并给出一个可离线运行、可回放的完整 Demo。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-AUTO-09</span><span class="chip">维度：08 · 自动化、选型与排障</span><span class="chip tone-brand">对象：SCPI 采集 / SQLite 日志 / 报警 / 数据看板</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住：看板是“采集 + 日志 + 统计 + 报警 + 回放”的闭环，不是一张截图</div><p>可靠的台架数据链要能回答四个问题：<strong>这条读数是什么时候、哪台仪器、第几次采的？</strong>（时间戳、序号、资源）；<strong>它存在哪里、丢了没有？</strong>（持久化日志、缺测标记）；<strong>这个统计量是怎么算的？</strong>（窗口、均值/中位数、是否包含异常点）；<strong>为什么报警、什么时候解除？</strong>（阈值、持续次数、滞回、级别、事件记录）。任何一环缺失，看板就会给出“看起来在跑、其实不可信”的结论。</p></div><p><strong>现场场景（构造案例）。</strong> 一块 12 V / 5 A 电源板做 60 s 老化：台架上有一个可编程电源、一个台式 DMM 和一路热电偶采集。第一版脚本每 5 s 轮询一次，把电压、电流、温度写进 CSV，最后算一个平均值、画一条折线，报告写“电压 12.00 V、温度 53 °C、正常”。但研发后来用示波器抓到一个 1 s 的 12.72 V 过压尖峰，以及一次约 0.7 s 的 10.9 V 输出跌落；5 s 的采样间隔完全错过了它们，均值把这些异常也抹平了。第二版他们把采样提到 4 Hz，增加了报警；结果报警在阈值附近来回跳：12.59–12.62 V 的噪声让 OVP 反复触发/解除，值班的人干脆把报警静音了。第三版才把“采样—日志—统计—报警—回放”做成一个闭环：原始样本逐条落库，报警按原始值 + 持续次数 + 滞回判断，滚动统计单独展示，看板从数据库重放生成。下面把这个过程拆开讲。 </p><p> 这类“采了但不知道何时异常”的问题，和仪器自动化基础、数据记录、数据分析是同一家族的相邻问题：SCPI/PyVISA 的链路与超时见 <a href="/device/08-automation-selection/01-scpi-pyvisa.html">SCPI 与 PyVISA 自动化基础</a>；DAQ 的扫描与采样见 <a href="/device/08-automation-selection/02-daq-datalogger.html">DAQ 与数据记录仪</a>；多路时钟对齐与能量统计见 <a href="/device/08-automation-selection/07-data-logging-analysis.html">数据记录与分析</a>。本页重点放在“在线看板”这一层：如何把多台仪器的读数变成可查询、可报警、可回放的时间序列。 </p><h2 id="看板的四层-采集、日志、统计、报警" tabindex="-1">看板的四层：采集、日志、统计、报警 <a class="header-anchor" href="#看板的四层-采集、日志、统计、报警" aria-label="Permalink to &quot;看板的四层：采集、日志、统计、报警&quot;">​</a></h2><p> 看板的第一层是<strong>采集</strong>：确定采样对象、采样率、时间戳与序号。第二层是<strong>日志</strong>：把原始样本持久化到可查询、可追加、可回放的存储中。第三层是<strong>统计</strong>：用明确的窗口算均值、中位数、标准差、极值，服务于趋势而不是替代原始值。第四层是<strong>报警</strong>：把工程限值变成带级别、持续次数、滞回与恢复条件的规则，并记录 raise/clear 事件。四层要解耦：统计可以慢、报警必须基于原始值；日志写入不能阻塞采集；看板展示可以刷新，但不能改变判定。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 数据看板四层的职责、典型失效与检查项（适用于实验室/产线慢变信号，不适用于高速波形或安全联锁）</caption><thead><tr><th>层</th><th>回答的问题</th><th>关键设计</th><th>典型失效</th><th>检查项</th></tr></thead><tbody><tr><td>采集</td><td>哪台仪器、何时、第几次、采到了吗？</td><td>单调时钟调度；样本级时间戳；序号；超时/重试；缺测标记</td><td>用主机收到数据的时间当采样时间；轮询超时后沿旧值；采样率不足</td><td>实际间隔分布；超时率；时间戳来源；最坏事件是否被采样覆盖</td></tr><tr><td>日志</td><td>原始数据有没有可靠落盘？</td><td>SQLite/JSONL/时序库；提交策略；保留期；单位与元数据</td><td>写事务阻塞采集；只存平均值；崩溃丢最后一批；重复/乱序</td><td>行数 vs 预期；seq 缺号；WAL/提交；重放是否一致</td></tr><tr><td>统计</td><td>趋势与波动有多大？</td><td>固定窗口；均值/中位数/标准差/极值；窗口与采样率对应</td><td>均值掩盖尖峰；窗口跨故障；把统计值当原始值报警</td><td>窗口长度；异常点处理；缺失值；统计与原始值交叉核对</td></tr><tr><td>报警</td><td>何时越限、多严重、何时恢复？</td><td>阈值 + 持续次数 + 滞回；级别；raise/clear 事件；抑制与确认</td><td>阈值附近抖动；报警风暴；只报不恢复；误报后静音</td><td>规则表；滞回带 vs 噪声；去抖次数；恢复条件；事件数</td></tr></tbody></table></div><h2 id="采集层-多仪器、时间戳与序号" tabindex="-1">采集层：多仪器、时间戳与序号 <a class="header-anchor" href="#采集层-多仪器、时间戳与序号" aria-label="Permalink to &quot;采集层：多仪器、时间戳与序号&quot;">​</a></h2><p> 多仪器采集的典型循环是：对每台仪器发起查询（如 <code>:MEASure:VOLTage:DC?</code>、<code>:MEASure:CURRent:DC?</code>、温度采集器的通道读数），读取并解析，再组成一条样本。这里“同一时刻”通常是“同一轮询周期内的近似同时”：仪器 A 的读数在 10:00:00.000 采到，仪器 B 在 10:00:00.080 采到，二者相差 80 ms；如果负载在变化，这个差值会变成功率计算的误差。需要更严格同步时，应使用带触发/同步采样的 DAQ 或仪器提供的同步测量功能；不要用一个“主机时间戳”把不同时刻的读数强行贴上同一时刻。 </p><p> 时间戳建议分两层：用 <code>time.monotonic()</code> 或 <code>perf_counter()</code> 计算采样间隔、调度与超时（不受系统校时影响）；用带时区的墙钟时间（如 UTC ISO 8601）写入日志，便于与现场事件对齐。每个样本带一个单调递增的 <code>seq</code>；SQLite 里用主键约束重复，查询时用 seq 检测缺号。还要记录：仪器资源字符串/型号、量程/功能、单位、原始值与换算后值（若不同）、采集质量标志（OK/TIMEOUT/CLAMPED/OUT_OF_RANGE）、软件版本。没有这些元数据，事后无法判断“这个 12.0 V 是量程 10 V 切到 100 V 后的读数，还是仪器进入了保持模式”。 </p><p> 采样率由“最慢的关心事件”和“日志容量”共同决定：如果有一个 0.7 s 的输出跌落，采样周期应远小于 0.7 s 的 1/2–1/5（例如 0.1–0.25 s），否则可能整段漏采；如果只是看 30 分钟温升，1 s 已足够。别把“轮询 3 台仪器总耗时 180 ms”当成“5 Hz 采样”——实际采样间隔会是 180 ms 加等待时间，还可能有更长的超时。用“每轮开始时刻 + 实测耗时”记录抖动；当耗时超过周期时，明确记录 gap，而不是悄悄跳到下一轮。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常见采样/调度方式的取舍（量级为示意；取决于仪器、接口与驱动，SCPI 命令树以具体型号手册为准）</caption><thead><tr><th>方式</th><th>时间精度 / 抖动</th><th>吞吐</th><th>适用</th><th>注意</th></tr></thead><tbody><tr><td>Python 循环 + sleep 轮询</td><td>毫秒级到数十毫秒（受 OS、查询耗时影响）</td><td>低（随仪器数与命令数下降）</td><td>慢变温度、电源电压、老化台架</td><td>sleep 会累计漂移；应基于截止时间调度并记录实际间隔</td></tr><tr><td>固定定时器 + 多线程/异步</td><td>毫秒级，需处理并发与仪器互斥</td><td>中；可并行多台仪器</td><td>多台低速仪器、多通道温度</td><td>同一仪器不要并发查询；锁与超时；线程退出</td></tr><tr><td>DAQ/仪器硬件触发扫描</td><td>由采样时钟决定，通常 µs 级通道间偏差</td><td>高（受 DAQ 扫描/缓冲限制）</td><td>多通道同步、波形/瞬态</td><td>扫描率按通道数分摊；建立时间与隔离；缓冲区</td></tr><tr><td>事件驱动 / 触发捕获</td><td>事件时刻 + 预触发缓冲</td><td>按需</td><td>偶发尖峰、保护动作、协议错误</td><td>触发条件、预触发长度、死区；不要只靠轮询发现</td></tr></tbody></table></div><h2 id="日志层-sqlite、jsonl-与数据模型" tabindex="-1">日志层：SQLite、JSONL 与数据模型 <a class="header-anchor" href="#日志层-sqlite、jsonl-与数据模型" aria-label="Permalink to &quot;日志层：SQLite、JSONL 与数据模型&quot;">​</a></h2><p> 日志的核心要求是“可追加、可查询、崩溃后还能读、能重放”。CSV 简单通用，但追加写、类型、索引、并发读与缺失值处理都弱；JSONL 适合事件流与原始报文，便于逐行追加与归档，但做范围查询与统计需要额外工具；SQLite 是单文件、零服务、支持 SQL/索引/事务，适合台式与产线单机；大规模多台架、长周期数据适合时序数据库（TSDB）或集中式数据平台。选型不必追求“最先进”，而要匹配保留期、查询方式、并发写入与数据量。 </p><p> 本页 Demo 用 SQLite：样本表以 <code>seq</code> 为主键，记录时间戳、各测量值、滚动统计量与能量；报警表记录规则名、级别、动作（RAISE/CLEAR）与触发值。写入策略是“每轮采集后批量提交”或“每 N 条提交”，避免每条都 fsync 拖慢采样；开启 WAL 让看板/查询可以并发读；采集线程只负责写，统计与看板用另一个连接或离线读取。不要在 GUI 回调或采样中断里做慢查询/画图；不要用网络共享盘承载需要低延迟写入的 SQLite WAL，除非确认文件锁与性能满足要求。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 几种日志存储形态的对比（用于看板/台架数据；非安全关键联锁；具体选型按数据量与运维条件）</caption><thead><tr><th>形态</th><th>写与查询</th><th>回放/复算</th><th>适用</th><th>风险 / 检查点</th></tr></thead><tbody><tr><td>CSV</td><td>追加简单；范围查询需自行扫描/解析</td><td>可读，但丢失类型/嵌套；容易单位混淆</td><td>导出给 Excel、短时小数据</td><td>逗号/编码/换行转义；崩溃时最后一行不完整；无索引</td></tr><tr><td>JSONL</td><td>逐行追加；可 grep/流处理；查询需工具</td><td>保留原始报文与字段，适合事件与协议流</td><td>原始报文、报警事件、跨语言数据</td><td>文件膨胀；需要压缩与轮转；逐行解析容错</td></tr><tr><td>SQLite</td><td>SQL、索引、事务；单文件零服务</td><td>直接按 seq/时间重放，适合报警状态机复算</td><td>单机台架、看板、数万到数百万行</td><td>并发写锁；WAL 与备份；磁盘满；schema 迁移</td></tr><tr><td>时序数据库</td><td>按时间分区、压缩、聚合查询；需服务/运维</td><td>回放需导出；复杂事件可存原始</td><td>多台架、长期趋势、跨机查询</td><td>部署与权限；采样基数；数据保留；网络故障</td></tr></tbody></table></div><h2 id="统计与报警-均值、滞回与去抖" tabindex="-1">统计与报警：均值、滞回与去抖 <a class="header-anchor" href="#统计与报警-均值、滞回与去抖" aria-label="Permalink to &quot;统计与报警：均值、滞回与去抖&quot;">​</a></h2><p> 滚动统计的窗口要与采样率对应：4 Hz、20 点窗口 = 5 s。窗口太小，统计随风噪跳；太大，异常被摊平。均值对尖峰不敏感，适合看趋势；中位数/极值/标准差更适合发现“偶发”和“抖动”。看板可以同时给出原始值、滚动均值、滚动标准差、窗口极值与报警事件；但<strong>报警判定应基于原始样本 + 持续次数 + 滞回</strong>，不要用“5 s 均值超过阈值”去代替原始越限判断，否则短时过压会被均值稀释。 </p><p> 报警要防“阈值附近抖动”。如果阈值是 12.60 V，噪声在 12.59–12.62 V 之间，单样本比较会反复 RAISE/CLEAR，形成报警风暴。常用做法是：<strong>滞回</strong>（例如 &gt;12.60 触发，&lt;12.40 才解除）、<strong>去抖</strong>（连续 3 个样本越限才触发）、<strong>恢复次数</strong>（连续 N 个正常样本才解除）、<strong>锁存/确认</strong>（关键报警保持到人工确认）、<strong>抑制</strong>（同一规则只保留一个活动实例）。阈值本身要结合测量不确定度与噪声设置，不要把“报警阈值”设得比测量重复性还窄；对关键保护，硬件 OVP/OCP 仍是最后防线，软件报警只负责发现与记录。 </p><pre><code>【滚动统计与报警状态机的状态定义】
窗口统计（每来一个样本更新）：
  v_mean = mean(v[k−W+1 … k])；v_std = pstdev(同窗口)；v_min/v_max = 窗口极值
  注意：窗口包含当前样本；不要把它当作“过去 W 点对未来的预测”。

单条规则（trip / clear / N 次持续 / 级别）：
  若 op 为 &quot;&gt;&quot;： hit = (x &gt; trip)         ； clear = (x &lt; clear_threshold)
  若 op 为 &quot;&lt;&quot;： hit = (x &lt; trip)         ； clear = (x &gt; clear_threshold)
  n = n + 1 if hit else 0
  若 not active and n ≥ N： active = True；记录 RAISE(seq, rule, severity, x)
  若 active and clear：       active = False；n = 0；记录 CLEAR(seq, rule, severity, x)

例（本页 Demo）：OVP  &gt;12.60 V 连续 3 样本触发，&lt;12.40 V 解除；
  OCP  &gt;5.20 A 连续 3 样本触发，&lt;4.80 A 解除；
  OTP  &gt;80.0 °C 连续 2 样本触发，&lt;75.0 °C 解除；
  VDROOP &lt;11.20 V 连续 2 样本触发，&gt;11.60 V 解除。
输出：RAISE/CLEAR 事件写入 alerts 表；看板从事件表生成时间线与统计。</code></pre><h2 id="可运行-demo-多仪器采集、sqlite-日志、报警与-html-看板" tabindex="-1">可运行 Demo：多仪器采集、SQLite 日志、报警与 HTML 看板 <a class="header-anchor" href="#可运行-demo-多仪器采集、sqlite-日志、报警与-html-看板" aria-label="Permalink to &quot;可运行 Demo：多仪器采集、SQLite 日志、报警与 HTML 看板&quot;">​</a></h2><p> 下面的 Python 脚本（标准库，无需安装第三方包）模拟一个 60 s、4 Hz 的电源老化台架：每 0.25 s 生成一条电压、电流、温度样本（<strong>合成数据</strong>，用来复现过流、过压、过温预警/过温、输出跌落等场景），逐条写入 SQLite，计算 20 点滚动均值/标准差/极值，用带滞回与去抖的规则产生报警事件，生成自包含的 <code>demo_dashboard.html</code>（含滚动曲线与事件表），再从 SQLite 重放样本、重跑报警状态机，校验事件完全一致。实际接入仪器时，把 <code>synth()</code> 换成 PyVISA 查询即可；SCPI 命令树以所用型号为准。 </p><pre><code># demo_dashboard.py — 多仪器采集、SQLite 日志、滚动统计、报警状态机与 HTML 看板
import sqlite3, statistics, random, math, html
from datetime import datetime, timedelta, timezone
from pathlib import Path

DB = Path(&quot;demo_dashboard.sqlite&quot;)
HTML_OUT = Path(&quot;demo_dashboard.html&quot;)
N, DT = 240, 0.25
BASE = datetime(2026, 12, 24, 10, 0, 0, tzinfo=timezone.utc)
rng = random.Random(20261224)
WINDOW = 20

RULES = [
    # name, field, trip, clear, count, severity, op
    (&quot;OVP&quot;, &quot;v_dmm&quot;, 12.6, 12.4, 3, &quot;critical&quot;, &quot;&gt;&quot;),
    (&quot;OCP&quot;, &quot;i_psu&quot;, 5.2, 4.8, 3, &quot;critical&quot;, &quot;&gt;&quot;),
    (&quot;OTP&quot;, &quot;t_c&quot;, 80.0, 75.0, 2, &quot;critical&quot;, &quot;&gt;&quot;),
    (&quot;VDROOP&quot;, &quot;v_dmm&quot;, 11.2, 11.6, 2, &quot;critical&quot;, &quot;&lt;&quot;),
    (&quot;T_WARN&quot;, &quot;t_c&quot;, 70.0, 65.0, 4, &quot;warn&quot;, &quot;&gt;&quot;),
    (&quot;I_WARN&quot;, &quot;i_psu&quot;, 4.8, 4.5, 5, &quot;warn&quot;, &quot;&gt;&quot;),
]

def synth():
    rows = []
    for k in range(N):
        t = k * DT
        v = 12.0 + rng.gauss(0, 0.006)
        i = 4.0 + rng.gauss(0, 0.025)
        temp = 45.0 + 0.10 * t + rng.gauss(0, 0.15)
        if 30 &lt;= t &lt; 32.25:                    # 过流
            i, v = 5.36 + rng.gauss(0, 0.03), 11.82 + rng.gauss(0, 0.01)
        if 36 &lt;= t &lt; 37.75:                    # 过压尖峰
            v = 12.72 + rng.gauss(0, 0.02)
        if 42 &lt;= t &lt; 44:                       # 过温预警
            temp = 72.0 + rng.gauss(0, 0.2)
        if 46 &lt;= t &lt; 54:                       # 过温
            temp = 83.0 + rng.gauss(0, 0.2)
        if 54 &lt;= t &lt; 58:
            temp = 64.0 + rng.gauss(0, 0.2)
        if 56 &lt;= t &lt; 56.8:                     # 输出跌落
            v = 10.90 + rng.gauss(0, 0.01)
        rows.append(dict(seq=k, ts=(BASE + timedelta(seconds=t)).isoformat().replace(&quot;+00:00&quot;, &quot;Z&quot;),
                         t_s=t, v_psu=v + 0.004, i_psu=i, v_dmm=v, t_c=temp))
    return rows

def run_alarms(rows):
    st = {r[0]: {&quot;n&quot;: 0, &quot;on&quot;: False} for r in RULES}
    ev = []
    for row in rows:
        for name, field, trip, clear, need, sev, op in RULES:
            x = row[field]
            hit = x &gt; trip if op == &quot;&gt;&quot; else x &lt; trip
            s = st[name]
            s[&quot;n&quot;] = s[&quot;n&quot;] + 1 if hit else 0
            if not s[&quot;on&quot;] and s[&quot;n&quot;] &gt;= need:
                s[&quot;on&quot;] = True
                ev.append((row[&quot;seq&quot;], name, sev, &quot;RAISE&quot;, round(x, 3)))
            elif s[&quot;on&quot;] and (x &lt; clear if op == &quot;&gt;&quot; else x &gt; clear):
                s[&quot;on&quot;] = False
                s[&quot;n&quot;] = 0
                ev.append((row[&quot;seq&quot;], name, sev, &quot;CLEAR&quot;, round(x, 3)))
    return ev

def spark(values, color, ymin=None, ymax=None, w=720, h=140):
    ymin = min(values) if ymin is None else ymin
    ymax = max(values) if ymax is None else ymax
    span = ymax - ymin or 1.0
    pts = &quot; &quot;.join(f&quot;{40 + (w - 60) * k / (len(values) - 1):.1f},&quot;
                   f&quot;{h - 20 - (h - 40) * (v - ymin) / span:.1f}&quot;
                   for k, v in enumerate(values))
    return (f&#39;&lt;svg viewBox=&quot;0 0 {w} {h}&quot; width=&quot;{w}&quot; height=&quot;{h}&quot; role=&quot;img&quot;&gt;&#39;
            f&#39;&lt;rect x=&quot;36&quot; y=&quot;10&quot; width=&quot;{w-56}&quot; height=&quot;{h-30}&quot; fill=&quot;#fafbfc&quot; stroke=&quot;#d8dee6&quot;/&gt;&#39;
            f&#39;&lt;polyline points=&quot;{pts}&quot; fill=&quot;none&quot; stroke=&quot;{color}&quot; stroke-width=&quot;2&quot;/&gt;&#39;
            f&#39;&lt;text x=&quot;40&quot; y=&quot;22&quot; font-size=&quot;12&quot; fill=&quot;#555&quot;&gt;{html.escape(f&quot;{ymax:.2f}&quot;)}&lt;/text&gt;&#39;
            f&#39;&lt;text x=&quot;40&quot; y=&quot;{h-24}&quot; font-size=&quot;12&quot; fill=&quot;#555&quot;&gt;{html.escape(f&quot;{ymin:.2f}&quot;)}&lt;/text&gt;&#39;
            f&#39;&lt;/svg&gt;&#39;)

def build_html(rows, events, stats):
    cards = &quot;&quot;.join(
        f&#39;&lt;div class=&quot;card&quot;&gt;&lt;div class=&quot;n&quot;&gt;{html.escape(str(v))}&lt;/div&gt;&#39;
        f&#39;&lt;div class=&quot;l&quot;&gt;{html.escape(label)}&lt;/div&gt;&lt;/div&gt;&#39;
        for label, v in stats.items())
    trs = &quot;&quot;.join(
        f&quot;&lt;tr&gt;&lt;td&gt;{r[&#39;t_s&#39;]:.2f}&lt;/td&gt;&lt;td&gt;{html.escape(r[&#39;ts&#39;])}&lt;/td&gt;&quot;
        f&quot;&lt;td&gt;&lt;b&gt;{html.escape(name)}&lt;/b&gt;&lt;/td&gt;&lt;td&gt;{html.escape(sev)}&lt;/td&gt;&quot;
        f&quot;&lt;td&gt;{html.escape(action)}&lt;/td&gt;&lt;td&gt;{value}&lt;/td&gt;&lt;/tr&gt;&quot;
        for seq, name, sev, action, value in events
        for r in (rows[seq],))
    css = (&quot;body{font:14px/1.6 system-ui,Segoe UI,sans-serif;margin:32px;color:#1f2937;background:#f5f7fa}&quot;
           &quot;.card{display:inline-block;min-width:150px;margin:0 12px 12px 0;padding:14px 18px;background:#fff;&quot;
           &quot;border:1px solid #dbe2ea;border-radius:8px}.n{font-size:26px;font-weight:700;color:#0f4c81}&quot;
           &quot;.l{color:#64748b}table{border-collapse:collapse;width:100%;background:#fff}&quot;
           &quot;td,th{border:1px solid #dbe2ea;padding:6px 10px;text-align:left}&quot;
           &quot;th{background:#eef3f8}svg{max-width:100%;margin:8px 0 20px}&quot;)
    body = (f&quot;&lt;h1&gt;台架数据看板（Demo，合成数据）&lt;/h1&gt;&lt;p&gt;生成时间：2026-12-24 · 采样间隔 {DT} s · &quot;
            f&quot;滚动窗口 {WINDOW} 点&lt;/p&gt;&lt;div&gt;{cards}&lt;/div&gt;&quot;
            f&quot;&lt;h2&gt;输出电压 V_dmm (V)&lt;/h2&gt;{spark([r[&#39;v_dmm&#39;] for r in rows], &#39;#0f4c81&#39;, 10.5, 13.0)}&quot;
            f&quot;&lt;h2&gt;输出电流 I_psu (A)&lt;/h2&gt;{spark([r[&#39;i_psu&#39;] for r in rows], &#39;#b45309&#39;, 3.5, 5.8)}&quot;
            f&quot;&lt;h2&gt;散热器温度 (degC)&lt;/h2&gt;{spark([r[&#39;t_c&#39;] for r in rows], &#39;#b91c1c&#39;, 40, 86)}&quot;
            f&quot;&lt;h2&gt;报警事件&lt;/h2&gt;&lt;table&gt;&lt;thead&gt;&lt;tr&gt;&lt;th&gt;t (s)&lt;/th&gt;&lt;th&gt;时间戳&lt;/th&gt;&lt;th&gt;规则&lt;/th&gt;&quot;
            f&quot;&lt;th&gt;级别&lt;/th&gt;&lt;th&gt;动作&lt;/th&gt;&lt;th&gt;触发值&lt;/th&gt;&lt;/tr&gt;&lt;/thead&gt;&lt;tbody&gt;{trs}&lt;/tbody&gt;&lt;/table&gt;&quot;)
    return (f&quot;&lt;!doctype html&gt;&lt;html lang=\\&quot;zh-CN\\&quot;&gt;&lt;head&gt;&lt;meta charset=\\&quot;utf-8\\&quot;&gt;&quot;
            f&quot;&lt;title&gt;台架数据看板 Demo&lt;/title&gt;&lt;style&gt;{css}&lt;/style&gt;&lt;/head&gt;&quot;
            f&quot;&lt;body&gt;{body}&lt;/body&gt;&lt;/html&gt;&quot;)

def main():
    rows = synth()
    con = sqlite3.connect(DB)
    con.execute(&quot;PRAGMA journal_mode=WAL&quot;)
    con.executescript(&quot;&quot;&quot;
        DROP TABLE IF EXISTS samples; DROP TABLE IF EXISTS alerts;
        CREATE TABLE samples(seq INTEGER PRIMARY KEY, ts TEXT, t_s REAL, v_psu REAL,
            i_psu REAL, v_dmm REAL, t_c REAL, v_mean_20 REAL, v_std_20 REAL, t_max_20 REAL);
        CREATE TABLE alerts(id INTEGER PRIMARY KEY AUTOINCREMENT, seq INTEGER, rule TEXT,
            severity TEXT, action TEXT, value REAL);&quot;&quot;&quot;)
    for k, r in enumerate(rows):
        w = rows[max(0, k - WINDOW + 1):k + 1]
        vs = [x[&quot;v_dmm&quot;] for x in w]
        r[&quot;v_mean_20&quot;] = statistics.fmean(vs)
        r[&quot;v_std_20&quot;] = statistics.pstdev(vs)
        r[&quot;t_max_20&quot;] = max(x[&quot;t_c&quot;] for x in w)
        con.execute(&quot;INSERT INTO samples VALUES(?,?,?,?,?,?,?,?,?,?)&quot;,
                    (r[&quot;seq&quot;], r[&quot;ts&quot;], r[&quot;t_s&quot;], r[&quot;v_psu&quot;], r[&quot;i_psu&quot;], r[&quot;v_dmm&quot;],
                     r[&quot;t_c&quot;], r[&quot;v_mean_20&quot;], r[&quot;v_std_20&quot;], r[&quot;t_max_20&quot;]))
    events = run_alarms(rows)
    con.executemany(&quot;INSERT INTO alerts(seq,rule,severity,action,value) VALUES(?,?,?,?,?)&quot;,
                    [(seq, name, sev, action, value) for seq, name, sev, action, value in events])
    con.commit()
    con.execute(&quot;PRAGMA wal_checkpoint(TRUNCATE)&quot;)

    # 回放：从 SQLite 重新读样本、重跑报警状态机，必须与写入的事件完全一致
    db_rows = [dict(zip((&quot;seq&quot;, &quot;ts&quot;, &quot;t_s&quot;, &quot;v_psu&quot;, &quot;i_psu&quot;, &quot;v_dmm&quot;, &quot;t_c&quot;,
                          &quot;v_mean_20&quot;, &quot;v_std_20&quot;, &quot;t_max_20&quot;), x))
               for x in con.execute(&quot;SELECT * FROM samples ORDER BY seq&quot;)]
    replay = run_alarms(db_rows)
    ok = replay == events
    max_v = max(r[&quot;v_dmm&quot;] for r in rows)
    max_i = max(r[&quot;i_psu&quot;] for r in rows)
    max_t = max(r[&quot;t_c&quot;] for r in rows)
    energy_wh = sum(r[&quot;v_dmm&quot;] * r[&quot;i_psu&quot;] * DT for r in rows) / 3600.0
    counts = {}
    for _, name, _, action, _ in events:
        if action == &quot;RAISE&quot;:
            counts[name] = counts.get(name, 0) + 1
    stats = {&quot;样本数&quot;: len(rows), &quot;报警事件&quot;: len(events), &quot;最高电压 (V)&quot;: round(max_v, 3),
             &quot;最高温度 (°C)&quot;: round(max_t, 1), &quot;输出能量 (Wh)&quot;: round(energy_wh, 4)}
    HTML_OUT.write_text(build_html(rows, events, stats), encoding=&quot;utf-8&quot;)
    print(&quot;samples:&quot;, len(rows), &quot;| events:&quot;, len(events), &quot;| rules raised:&quot;, counts)
    print(f&quot;max V={max_v:.3f} V, max I={max_i:.3f} A, max T={max_t:.1f} C, &quot;
          f&quot;energy={energy_wh:.4f} Wh&quot;)
    print(&quot;replay equal:&quot;, ok, &quot;| html bytes:&quot;, HTML_OUT.stat().st_size,
          &quot;| db bytes:&quot;, DB.stat().st_size)
    for seq, name, sev, action, value in events:
        print(f&quot;  seq={seq:3d} t={rows[seq][&#39;t_s&#39;]:5.2f}s {name:6s} {action:5s} &quot;
              f&quot;{sev:8s} value={value}&quot;)
    con.close()

if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 运行命令（在临时目录运行，避免把数据库与 HTML 留进仓库）：<code>python demo_dashboard.py</code>。本机 Python 3.12 实际输出如下；图表与数据库文件会生成在当前目录，浏览器打开 <code>demo_dashboard.html</code> 即可查看。 </p><pre><code>samples: 240 | events: 14 | rules raised: {&#39;OCP&#39;: 1, &#39;I_WARN&#39;: 1, &#39;OVP&#39;: 1, &#39;T_WARN&#39;: 2, &#39;OTP&#39;: 1, &#39;VDROOP&#39;: 1}
max V=12.753 V, max I=5.456 A, max T=83.3 C, energy=0.8096 Wh
replay equal: True | html bytes: 12179 | db bytes: 45056
  seq=122 t=30.50s OCP    RAISE critical value=5.324
  seq=124 t=31.00s I_WARN RAISE warn     value=5.311
  seq=129 t=32.25s OCP    CLEAR critical value=3.98
  seq=129 t=32.25s I_WARN CLEAR warn     value=3.98
  seq=146 t=36.50s OVP    RAISE critical value=12.717
  seq=151 t=37.75s OVP    CLEAR critical value=12.001
  seq=171 t=42.75s T_WARN RAISE warn     value=72.174
  seq=176 t=44.00s T_WARN CLEAR warn     value=49.245
  seq=185 t=46.25s OTP    RAISE critical value=83.035
  seq=187 t=46.75s T_WARN RAISE warn     value=83.064
  seq=216 t=54.00s OTP    CLEAR critical value=64.296
  seq=216 t=54.00s T_WARN CLEAR warn     value=64.296
  seq=225 t=56.25s VDROOP RAISE critical value=10.892
  seq=228 t=57.00s VDROOP CLEAR critical value=11.993</code></pre><p><strong>怎么读这组结果。</strong> ① 240 个样本、14 个报警事件（6 条规则共 7 次 RAISE、7 次 CLEAR；其中 T_WARN 在 42.75 s 与 46.75 s 各触发一次，因为第一次在 44.00 s 解除后温度再次越限）。② 最高电压 12.753 V、最高电流 5.456 A、最高温度 83.3 °C、输出能量 0.8096 Wh；这些统计来自逐条样本，不是看板上的“平滑均值”。③ 事件顺序清楚地给出了“何时开始、持续多久”：OCP 在 30.50 s 触发、32.25 s 解除；OVP 36.50–37.75 s；OTP 46.25–54.00 s；输出跌落 56.25–57.00 s。④ 回放结果与写入事件完全一致（<code>replay equal: True</code>），说明报警状态机是确定性的，看板重放不会“换个脚本算法就变”。⑤ 生成的 HTML 约 12 KB，含三张 SVG 趋势图与事件表，可离线打开。 </p><p><strong>如何验证。</strong> ① 把 <code>WINDOW</code> 从 20 改成 4，滚动均值会更贴近原始值但更毛躁；改成 80，均值会明显滞后。② 把 <code>OVP</code> 的 trip 从 12.60 调到 12.70，12.72 V 的过压尖峰应不再触发 OVP（但 T_WARN 等不受影响）；把 12.60 调到 12.45 而 trip_count 仍 3，则噪声可能触发误报——这正是阈值不能贴着噪声设的例子。③ 把 <code>trip_count</code> 从 3 改 1，然后观察报警在阈值附近抖动/事件数变化；再加/减滞回 clear 值，观察“恢复事件”的时机。④ 把采样间隔 <code>DT</code> 改为 5 s，过压与掉压事件会被漏掉（这就是本页开头反例的复现）；⑤ 在 <code>synth()</code> 中注入单点尖峰或缺失值，确认报警不会因单点毛刺误触发；⑥ 把 <code>alerts</code> 表里的某条事件删掉再重放，<code>replay equal</code> 应变为 False——这可以当作日志完整性的自检。 </p><div class="callout note"><div class="callout-title">Demo 的边界：合成数据、无真实 SCPI 与不用于安全联锁</div><p>本 Demo 的电压/电流/温度是合成序列，不含真实 SCPI 超时、仪器保持模式、量程切换、热电偶 CJC 或噪声统计；SQLite 写入也是单线程同步，未模拟磁盘满、断电与 WAL 恢复。真实台架要另行验证：时间戳源与 NTP、仪器超时/重试、量程与单位、数据保留、并发读、备份、权限与网络安全。看板与软件报警<strong>不能替代</strong>硬件 OVP/OCP/过温保护、急停与安全联锁；安全关键的停机必须由独立硬件或经认证的安全逻辑完成。</p></div><h2 id="失效反例-5-s-采样漏掉-1-s-过压-告警阈值又在噪声里抖动" tabindex="-1">失效反例：5 s 采样漏掉 1 s 过压，告警阈值又在噪声里抖动 <a class="header-anchor" href="#失效反例-5-s-采样漏掉-1-s-过压-告警阈值又在噪声里抖动" aria-label="Permalink to &quot;失效反例：5 s 采样漏掉 1 s 过压，告警阈值又在噪声里抖动&quot;">​</a></h2><p><strong>反例 A：采样率不足 + 只看均值。</strong> <strong>现象：</strong> 看板显示“电压均值 12.00 V、最高 12.02 V、正常”，但示波器在 36.5 s 抓到 12.72 V 的 1.25 s 过压；另一个台架 10.9 V、0.7 s 的跌落也没出现在报告里。 <strong>根因：</strong> 采样间隔 5 s，事件只有 0.7–1.25 s，落在两次采样之间；均值又把残余的异常摊平。 <strong>验证：</strong> 用示波器/高速记录仪与看板同时测，对比时间窗；把轮询间隔改为 0.25 s，过压与跌落应能被采到（本页 Demo 即 4 Hz 采样）；检查采样时刻是否与事件相位对齐。 <strong>对策：</strong> 按最短事件确定采样率（至少 1/2–1/5 的最短脉宽）；对很快的瞬态用硬件触发/预触发采集，而不是提高轮询率硬追；看板同时显示原始值、极值与均值；在测试计划里写清采样率与“未覆盖的瞬态”作为限制。 </p><p><strong>反例 B：报警没有滞回与去抖。</strong> <strong>现象：</strong> OVP 在 12.59–12.62 V 之间每几秒触发/解除一次，值班人员把声音关掉，后来真正的 12.75 V 过压也没人看。 <strong>根因：</strong> 阈值 12.60 V 落在测量噪声与负载调整率的波动带内，单样本比较 + 无滞回/去抖；报警风暴导致“狼来了”。 <strong>验证：</strong> 统计正常工况下 12.4–12.6 V 的噪声分布（均值、标准差、峰峰值）；计算阈值距均值有几个 σ；把阈值上下移动 10 mV，看误报率变化；临时把 trip_count 设 3、clear 设 12.40 V，观察是否稳定。 <strong>对策：</strong> 阈值应留出噪声与测量不确定度裕量；设置滞回、持续次数、恢复次数；同规则只保留一个活动报警；对反复触发的规则生成“抖动审计”而不是静音；关键过压仍由硬件保护兜底，并把硬件动作接入看板事件。 </p><p><strong>反例 C：时间戳用错，回放对不上。</strong> <strong>现象：</strong> 看板显示某次报警持续“−13 s”，或同一条报警在重放后出现在不同时间；事件表与原始 CSV 对不上。 <strong>根因：</strong> 采样用 <code>time.time()</code>（会被 NTP 校时跳变）计算间隔/超时，或每轮取“主机收到数据时刻”而不同仪器查询耗时不同；日志中的时间戳与 seq 顺序不一致。 <strong>验证：</strong> 对照 seq、单调时钟与墙钟；在采集期间人为校时/改时区，看是否出现负间隔或重复时间；检查数据库主键冲突与缺号。 <strong>对策：</strong> 调度与超时用 <code>time.monotonic()</code>；日志同时存 UTC 时间与单调时间；每样本带 seq 并以 seq 为回放顺序；对时间跳变、缺号、重复做质量标记并在看板上显示。</p><div class="callout warn"><div class="callout-title">安全与网络边界：看板不是安全仪表</div><p>台架可能连接市电、可编程电源、大电流负载、电池或高压设备；采集脚本与看板不能替代急停、硬件过压/过流/过温保护、隔离与安全联锁。不要为了提高采样率或实时性，把 SCPI 限值、保护阈值设到硬件保护之外；不要在带电/高压回路上插拔通信线。看板若通过浏览器访问，默认只监听本机或受控内网，必要时加认证与 HTTPS；不要暴露到公网。HTML 生成时对动态字段做转义（本页 Demo 用 <code>html.escape</code>），防止被测数据里的脚本/标签注入页面；日志中不要保存密码、密钥或客户敏感信息。涉及安全关键控制时，应由独立的硬件安全回路与经认证的安全逻辑完成停机，软件看板只做记录与提示。</p></div><h2 id="上线检查清单" tabindex="-1">上线检查清单 <a class="header-anchor" href="#上线检查清单" aria-label="Permalink to &quot;上线检查清单&quot;">​</a></h2><ol class="steps"><li><b>定义采样对象与事件：</b>列出仪器、量、量程、单位、采样率、最短关心事件、同步要求与最坏工况；确认轮询总耗时小于采样周期，超时/缺测如何处理。</li><li><b>时间与序号：</b>用单调时钟调度、UTC 时间写日志、样本带 seq；校准时钟；记录实际采样间隔、超时与缺号；不要用主机收到数据的时间替代采样时间。</li><li><b>数据模型：</b>定义样本表字段（原始值/换算值/单位/质量标志/仪器标识/软件版本）与报警事件表；主键/索引；保留期与轮转；权限与备份。</li><li><b>写入可靠性：</b>批量提交/WAL；采集与查询解耦；磁盘满/写失败的告警；断电恢复测试；确保“采到了”确实“落盘了”。</li><li><b>统计口径：</b>窗口长度与采样率对应；均值/中位数/极值/标准差；缺测与异常点处理；看板明确标注窗口、单位与时间范围。</li><li><b>报警规则：</b>阈值依据（规格、测量不确定度、噪声）；滞回；持续次数；恢复条件；级别（warn/critical）；锁存/确认；同规则只保留一个活动实例。</li><li><b>报警验证：</b>正常/边界/越限/恢复四类用例；噪声注入防误报；最短事件防漏报；报警事件与原始值/示波器交叉核对；报警总数与持续时长可复算。</li><li><b>看板与回放：</b>从数据库重放生成；离线可打开；显示原始值、趋势、事件表、缺测标志；重放事件与写入事件一致；刷新不改变结论。</li><li><b>权限与安全：</b>只读/写入角色分离；网络监听范围；HTML 转义；不记录敏感信息；看板不替代硬件保护、急停与安全联锁。</li><li><b>变更与留存：</b>脚本/规则/数据库 schema 版本化；阈值调整走评审；报告附采样率、窗口、规则、事件、缺测与限制；保存原始数据与看板生成参数。</li></ol><p> 多仪器通信与超时基础见 <a href="/device/08-automation-selection/01-scpi-pyvisa.html">SCPI 与 PyVISA 自动化基础</a>；DAQ 扫描与隔离见 <a href="/device/08-automation-selection/02-daq-datalogger.html">DAQ 与数据记录仪</a>；多路时间对齐、能量与不确定度见 <a href="/device/08-automation-selection/07-data-logging-analysis.html">数据记录与分析</a>；台架校准与不确定度预算见 <a href="/device/08-automation-selection/10-test-station-calibration.html">自动测试台架校准与期间核查</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 四级标注：A（标准/规范原文、原厂数据手册/编程手册）、B（原厂应用笔记/工具文档）、C（教材/手册）、D（工程经验）。截至 2026-12，SCPI 命令树、仪器超时/格式与数据库/浏览器行为会随版本变化；具体项目以仪器编程手册、PyVISA 文档、SQLite 文档与实验室规程为准。本页 Demo 输出由本机 Python 3.12 实际运行得到，数据为合成序列，不是任何真实台架的实测；文中的现场场景与失效反例为构造案例。 </p><ul><li><strong>（A 级）IEEE Std 488.2-1992</strong> 与 <strong>SCPI Consortium, SCPI-99</strong>：通用命令、状态报告、错误队列与 SCPI 命令语法；SCPI 仪器编程手册（Keysight、Tektronix、Fluke 等）给出具体命令树与数据格式。</li><li><strong>（A 级）SQLite 官方文档</strong>：<code>sqlite3</code> Python 接口、WAL 模式、事务、<code>PRAGMA wal_checkpoint</code> 与并发读写说明；具体行为以所用 SQLite 版本为准。</li><li><strong>（B 级）PyVISA 官方文档</strong>：资源发现、超时、查询与读写；<strong>Python 标准库文档</strong>：<code>sqlite3</code>、<code>statistics</code>、<code>html</code>、<code>datetime</code>、<code>time.monotonic</code>。</li><li><strong>（B 级）NI、Keysight、Tektronix 等厂商的台架自动化/数据记录应用笔记</strong>：轮询与触发采集、时间戳、日志与看板；<strong>Prometheus/Alertmanager 等告警系统文档</strong>（作为滞回/抑制/分组概念的参考，非本页实现）。</li><li><strong>（C 级）数据采集与工业互联网/时间序列教材与手册</strong>：采样定理、时间戳、数据质量、异常检测与报警管理（ISA-18.2 等报警管理理念）；用于本页“报警去抖、抑制与分级”的工程框架。</li><li><strong>（D 级）工程经验</strong>：5 s 采样漏掉 1 s 过压、阈值附近抖动、时间戳负间隔、均值掩盖尖峰与看板误用等案例来自实验室/产线实践，需按具体台架、仪器与风险调整。</li></ul>`,39)])])}const m=o(a,[["render",r]]);export{g as __pageData,m as default};
