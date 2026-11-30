import{_ as r,o as n,c as l,a6 as i,j as t,a}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"实时曲线与数据可视化：抽稀、环形缓冲与刷新预算","description":"实时曲线的瓶颈几乎从不是绘制，而是把上百万个原始采样点搬进绘图库。本页给出多分辨率环形缓冲、每像素列 min/max 包络、视口重抽样与时间轴跟随的实现结构，用 10 kHz×8 通道的现场数据算清内存、抽取与绘制成本，并说明等间隔抽样丢掉尖峰导致误判的返工案例。","frontmatter":{"title":"实时曲线与数据可视化：抽稀、环形缓冲与刷新预算","description":"实时曲线的瓶颈几乎从不是绘制，而是把上百万个原始采样点搬进绘图库。本页给出多分辨率环形缓冲、每像素列 min/max 包络、视口重抽样与时间轴跟随的实现结构，用 10 kHz×8 通道的现场数据算清内存、抽取与绘制成本，并说明等间隔抽样丢掉尖峰导致误判的返工案例。","outline":[2,3]},"headers":[],"relativePath":"host/02-ui/charts-visualization.md","filePath":"host/02-ui/charts-visualization.md","lastUpdated":1796036481000}'),o={name:"host/02-ui/charts-visualization.md"};function s(d,e,c,p,h,u){return n(),l("div",null,[...e[0]||(e[0]=[i(`<header class="doc-head"><div class="eyebrow">上位机 · 02 界面与可视化 · 实时曲线</div><h1>实时曲线与数据可视化：抽稀、环形缓冲与刷新预算</h1><p class="doc-lead"> 曲线界面的核心矛盾是：采样率决定数据量，屏幕像素数决定你能表达的信息量，两者相差三个数量级。 把原始数据直接塞给绘图库，等于让库替你做抽稀，而多数库的默认行为要么丢尖峰，要么全量重绘。 本页按“采集—缓冲—抽取—绘制—交互”五段拆解实时曲线，给出 10 kHz×8 通道的内存与耗时换算， 说明 min/max 包络为什么是告警场景的默认选择，并用一次“曲线看起来正常、实际有 200 µs 尖峰”的返工说明抽稀策略的代价。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-UI-CHART</span><span class="chip">维度：数据管道 / 抽稀 / 视口交互</span><span class="chip tone-brand">适用：Qt5/Qt6 实时监视界面，1 kHz–100 kHz 采样</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-11-30</span></div></header><h2 id="一、工程现场-10-khz-采样把曲线变成了幻灯片" tabindex="-1">一、工程现场：10 kHz 采样把曲线变成了幻灯片 <a class="header-anchor" href="#一、工程现场-10-khz-采样把曲线变成了幻灯片" aria-label="Permalink to &quot;一、工程现场：10 kHz 采样把曲线变成了幻灯片&quot;">​</a></h2><p> 某电池充放电测试台上位机有 8 个通道，每通道同时显示电压与电流曲线，采样率 10 kHz，操作员要求 “能看最近 10 分钟，滑动时不能卡”。第一版用 Qt Charts 的 QLineSeries：采集线程每来一批数据就 append， 然后调用图表更新。数据量小的时候一切正常；跑满 10 分钟后，单次重绘要 5 秒以上，界面完全冻结， 内存占用从 400 MB 涨到 1.8 GB。现场只能把窗口缩到 30 秒，操作员抱怨“看不到趋势”。 </p><p> 问题不在 Qt Charts “慢”，而在于输入规模：10 kHz × 8 通道 × 600 秒 = 4800 万个点， 每个点以 QPointF 存储是 16 字节，仅数据就 768 MB；QLineSeries 内部还要为每个点维护结构、 在重绘时逐点走一遍路径构造。屏幕宽度只有 1600 逻辑像素，10 分钟窗口里每个像素列对应 375 个原始采样， 也就是说 99.7% 的点在屏幕上根本不可能被区分开。把这些点全部交给绘图库，是把“数据摘要”的责任 错误地交给了渲染层。 </p><pre><code>现场规模换算（8 通道，每通道电压+电流，即 16 条曲线）：
  单通道 10 分钟原始点 = 10 000 × 600 = 6 000 000 点
  16 条曲线合计 = 96 000 000 点
  按 QPointF 16 B/点 → 1 536 MB，仅数据即超过 1.5 GB
  采集速率 = 10 000 × 16 = 160 000 点/秒 = 2.56 MB/s（16 B/点）
  屏幕宽度 = 1600 px，10 分钟窗口 → 每像素列 = 6 000 000 / 1600 = 375 点
  → 若每列只保留 min/max 两点，绘制点数 = 1600 × 2 = 3200 点/曲线
  → 数据压缩比 = 6 000 000 / 3200 ≈ 1875 倍
  每帧（20 Hz）新增点数 = 160 000 / 20 = 8000 点，分摊到 16 条曲线 = 500 点/曲线/帧
  → 每帧真正需要处理的只是 500 点，而不是 600 万点
第一版的实际成本：
  QLineSeries::append 逐点触发内部结构增长与信号，100 万点后单次 append 开销明显上升
  重绘时逐点构造 QPainterPath，4800 万点 → 数秒级
  全量重绘没有视口裁剪，缩放一次就重走全部点
  内存：QList 持续增长无上限，10 分钟后 1.8 GB，且没有回收路径</code></pre><h2 id="二、直觉模型-曲线是数据的摘要-不是数据的镜像" tabindex="-1">二、直觉模型：曲线是数据的摘要，不是数据的镜像 <a class="header-anchor" href="#二、直觉模型-曲线是数据的摘要-不是数据的镜像" aria-label="Permalink to &quot;二、直觉模型：曲线是数据的摘要，不是数据的镜像&quot;">​</a></h2><p> 把曲线想成示波器的屏幕：屏幕只有那么多列像素，每列能表达的只是“这段时间里信号的最大值和最小值”。 示波器从来不会把 10 GHz 采样的每一个点画出来，它做的是包络与抽取。实时曲线界面同理—— 你要决定的不是“怎么把点画出来”，而是“每个像素列保留哪两点”。这个决定一旦做对，数据量从千万级降到千级， 绘制成本随之消失；做错，则要么卡，要么丢信息。 </p><p> 第二个模型是时间轴有三层：原始时间戳（采集时刻）、显示窗口（用户看到的时间范围）、像素列（屏幕坐标）。 滚动、缩放只应该改变后两层，不应该触碰原始数据。很多实现卡顿的根因是“每次滚动都重新遍历全部原始点”， 而正确做法是“视口变化时只对当前窗口做一次抽取”，抽取的输入是已经降采样的多分辨率层。 </p><p> 第三个模型是刷新率与采样率解耦。采集以 10 kHz 写缓冲，界面以 20 Hz 刷新，两者之间用“新增数据量” 衔接：每帧只把新增的 500 点并入抽取结果，而不是每帧重算整窗。这把每帧成本从“窗口总点数”降到 “新增点数”，是实时曲线能长期稳定运行的关键结构。 </p>`,9),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 760 320",role:"img","aria-label":"实时曲线数据管道：采集线程以 10 kHz 写入多分辨率环形缓冲，抽取层按像素列生成 min/max 包络，绘制层每帧只处理新增的 500 点，最终 1600 像素列对应 3200 个绘制点"},[t("defs",null,[t("marker",{id:"chart-arrow",markerWidth:"8",markerHeight:"8",refX:"6",refY:"3",orient:"auto"},[t("path",{d:"M0,0 L6,3 L0,6 Z",fill:"currentColor"})])]),t("text",{x:"18",y:"24","font-size":"13","font-weight":"600",fill:"currentColor"},"五段管道：从 10 kHz 原始点到 3200 个绘制点"),t("rect",{x:"18",y:"42",width:"128",height:"70",fill:"currentColor","fill-opacity":"0.06",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"30",y:"62","font-size":"11","font-weight":"600",fill:"currentColor"},"采集线程"),t("text",{x:"30",y:"80","font-size":"10",fill:"currentColor"},"10 kHz × 16 曲线"),t("text",{x:"30",y:"97","font-size":"10",fill:"currentColor"},"160 000 点/秒"),t("path",{d:"M146 77 H176",stroke:"currentColor","stroke-width":"1.4","marker-end":"url(#chart-arrow)"}),t("rect",{x:"180",y:"42",width:"150",height:"70",fill:"currentColor","fill-opacity":"0.1",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"192",y:"62","font-size":"11","font-weight":"600",fill:"currentColor"},"多分辨率环形缓冲"),t("text",{x:"192",y:"80","font-size":"10",fill:"currentColor"},"原始层 60 s：76.8 MB"),t("text",{x:"192",y:"97","font-size":"10",fill:"currentColor"},"摘要层 100 Hz：7.7 MB"),t("path",{d:"M330 77 H360",stroke:"currentColor","stroke-width":"1.4","marker-end":"url(#chart-arrow)"}),t("rect",{x:"364",y:"42",width:"150",height:"70",fill:"currentColor","fill-opacity":"0.14",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"376",y:"62","font-size":"11","font-weight":"600",fill:"currentColor"},"抽取层"),t("text",{x:"376",y:"80","font-size":"10",fill:"currentColor"},"每像素列 min/max"),t("text",{x:"376",y:"97","font-size":"10",fill:"currentColor"},"1875 倍压缩"),t("path",{d:"M514 77 H544",stroke:"currentColor","stroke-width":"1.4","marker-end":"url(#chart-arrow)"}),t("rect",{x:"548",y:"42",width:"106",height:"70",fill:"currentColor","fill-opacity":"0.18",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"560",y:"62","font-size":"11","font-weight":"600",fill:"currentColor"},"绘制"),t("text",{x:"560",y:"80","font-size":"10",fill:"currentColor"},"3200 点/曲线"),t("text",{x:"560",y:"97","font-size":"10",fill:"currentColor"},"每帧增量 500 点"),t("path",{d:"M654 77 H680",stroke:"currentColor","stroke-width":"1.4","marker-end":"url(#chart-arrow)"}),t("rect",{x:"684",y:"42",width:"58",height:"70",fill:"currentColor","fill-opacity":"0.24",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"692",y:"70","font-size":"10","font-weight":"600",fill:"currentColor"},"屏幕"),t("text",{x:"692",y:"88","font-size":"10",fill:"currentColor"},"1600 px"),t("text",{x:"692",y:"104","font-size":"10",fill:"currentColor"},"20 Hz"),t("text",{x:"18",y:"150","font-size":"11","font-weight":"600",fill:"currentColor"},"每帧成本随“新增点数”增长，而不是随“窗口总点数”增长"),t("rect",{x:"18",y:"164",width:"724",height:"22",fill:"none",stroke:"currentColor","stroke-width":"1","stroke-opacity":"0.5"}),t("rect",{x:"18",y:"164",width:"60",height:"22",fill:"currentColor","fill-opacity":"0.35"}),t("rect",{x:"78",y:"164",width:"18",height:"22",fill:"currentColor","fill-opacity":"0.22"}),t("rect",{x:"96",y:"164",width:"120",height:"22",fill:"currentColor","fill-opacity":"0.14"}),t("rect",{x:"216",y:"164",width:"526",height:"22",fill:"currentColor","fill-opacity":"0.06"}),t("text",{x:"22",y:"180","font-size":"9",fill:"currentColor"},"采集 0.5 ms"),t("text",{x:"100",y:"180","font-size":"9",fill:"currentColor"},"抽取 1.2 ms"),t("text",{x:"220",y:"180","font-size":"9",fill:"currentColor"},"绘制与事件、合成、垂直同步等待（50 ms 预算中余量很大）"),t("text",{x:"18",y:"216","font-size":"11","font-weight":"600",fill:"currentColor"},"多分辨率层的作用：不同时间窗口用不同密度的数据，避免每次缩放都回到原始点"),t("rect",{x:"18",y:"230",width:"230",height:"46",fill:"currentColor","fill-opacity":"0.1",stroke:"currentColor","stroke-width":"1"}),t("text",{x:"28",y:"248","font-size":"10",fill:"currentColor"},"原始层：10 kHz，60 s"),t("text",{x:"28",y:"265","font-size":"10",fill:"currentColor"},"缩放级 1 使用，600 000 点/通道"),t("rect",{x:"256",y:"230",width:"230",height:"46",fill:"currentColor","fill-opacity":"0.08",stroke:"currentColor","stroke-width":"1"}),t("text",{x:"266",y:"248","font-size":"10",fill:"currentColor"},"摘要层：100 Hz，10 min"),t("text",{x:"266",y:"265","font-size":"10",fill:"currentColor"},"默认视图使用，60 000 点/通道"),t("rect",{x:"494",y:"230",width:"248",height:"46",fill:"currentColor","fill-opacity":"0.06",stroke:"currentColor","stroke-width":"1"}),t("text",{x:"504",y:"248","font-size":"10",fill:"currentColor"},"轮廓层：10 Hz，24 h"),t("text",{x:"504",y:"265","font-size":"10",fill:"currentColor"},"趋势视图使用，864 000 点/通道"),t("text",{x:"18",y:"302","font-size":"11",fill:"currentColor"},"窗口选择规则：可用点数 ≈ 窗口时长 × 该层频率，且不少于 2 × 像素宽度。"),t("text",{x:"18",y:"320","font-size":"10",fill:"currentColor"},"层数不必多，2–3 层即可覆盖“毫秒细节—十分钟趋势—整天概览”三种视图。")]),t("figcaption",null,"图 1：实时曲线的五段管道与多分辨率层。关键在抽取层：它把“时间窗口 × 采样率”的数据量压到“像素宽度 × 2”，绘制层因此只处理千级点；多分辨率层则让缩放与长时间趋势视图不必回溯原始数据。")],-1),t("h2",{id:"三、原理-缓冲、抽取与视口",tabindex:"-1"},[a("三、原理：缓冲、抽取与视口 "),t("a",{class:"header-anchor",href:"#三、原理-缓冲、抽取与视口","aria-label":'Permalink to "三、原理：缓冲、抽取与视口"'},"​")],-1),t("p",null," 缓冲区要固定容量。环形缓冲预先分配 N 个槽位，写入指针递增并取模，覆盖最旧数据；容量按 “采样率 × 最长保留时长”确定，一旦确定就不再增长。这样可以保证长时间运行的内存曲线是平的， 也避免了容器扩容时的拷贝抖动。多线程读取时，采集线程只做写入，界面线程按时间区间取快照： 在锁内把区间内的数据拷贝到本地缓冲，锁外再算法与绘制，锁持有时间应控制在微秒级。 ",-1),t("p",null," 抽取策略是本页的核心。等间隔抽样（每 N 个点取一个）实现最简单，但它会系统性地丢掉窄脉冲： 一个持续 200 µs 的尖峰在 10 kHz 下只有 2 个采样点，若抽样步长是 375，命中概率约 0.5%。 对电池测试、电源纹波、保护动作这些场景，尖峰恰恰是最重要的信息。每像素列 min/max 包络则保证 “这一列内的最大值与最小值一定出现在绘制结果里”，代价是每列画一条竖线或两个点组成的折线， 视觉上比“平滑曲线”略粗，但对告警界面是正确的取舍。 ",-1),t("p",null," 更讲究的抽取算法还有 LTTB（Largest Triangle Three Buckets），它按三角形面积挑选代表点， 视觉上更接近原始曲线的形状，适合展示型图表；均值抽取能压噪声但会削峰，适合看趋势而不适合看故障； 频域分析则根本不该走这条路径，应先做 FFT 再用频谱图表达。选择标准是“这个界面的读者要判断什么”： 判断趋势用均值或 LTTB，判断异常与保护用 min/max，判断周期性用频谱。 ",-1),t("p",null," 视口与坐标系要分开建模。视口用两个时间戳 (t0, t1) 表示，屏幕 x 坐标按 (t − t0) / (t1 − t0) × width 映射； 自动跟随模式下 t1 始终等于最新时间，t0 = t1 − window。用户拖动时暂停跟随，松开后可选择 “回到实时”或保持历史位置。缩放只改 window，并触发一次重抽样。这样一套坐标映射同时服务绘制、 游标命中、框选与导出，不会出现“画的位置和点击的位置对不上”的经典 bug。 ",-1),t("p",null," 时间源必须用单调时钟。用 QDateTime::currentMSecsSinceEpoch 或系统时间做时间戳，遇到 NTP 校正、 时区切换、手动改时间，曲线会出现断裂、倒退或压缩。正确做法是采集侧用 QElapsedTimer 或 std::chrono::steady_clock 记录单调时间，显示时再按“启动时刻 + 偏移”映射到墙上时间； 需要与外部日志对齐时，单独记录一次墙钟基准点，而不是每个采样点都存墙钟。 ",-1),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 760 330",role:"img","aria-label":"抽稀策略对比：同一段含 200 微秒尖峰的原始数据，每像素列 min/max 包络保留了尖峰，等间隔抽样把尖峰丢掉，屏幕上看起来像正常信号"},[t("text",{x:"18",y:"22","font-size":"13","font-weight":"600",fill:"currentColor"},"同一段数据，两种抽稀：尖峰保不保得住"),t("text",{x:"18",y:"46","font-size":"10",fill:"currentColor"},"原始数据（10 kHz，每列 375 点中有一个 2 点宽的尖峰）"),t("path",{d:"M24 96 L80 90 L136 94 L192 88 L248 92 L262 46 L276 92 L332 90 L388 94 L444 88 L500 92 L556 90 L612 94 L668 88 L724 92",fill:"none",stroke:"currentColor","stroke-width":"1.2","stroke-opacity":"0.55"}),t("text",{x:"238",y:"38","font-size":"9",fill:"currentColor"},"尖峰 200 µs"),t("path",{d:"M268 42 V104",stroke:"currentColor","stroke-width":"1","stroke-dasharray":"3 3","stroke-opacity":"0.6"}),t("text",{x:"18",y:"132","font-size":"10",fill:"currentColor"},"A. 每像素列 min/max 包络：尖峰被保留，绘制为 3200 点"),t("path",{d:"M24 178 L80 172 L136 176 L192 170 L248 174 L262 128 L276 174 L332 172 L388 176 L444 170 L500 174 L556 172 L612 176 L668 170 L724 174",fill:"none",stroke:"currentColor","stroke-width":"2"}),t("path",{d:"M256 128 V186 M268 128 V186",stroke:"currentColor","stroke-width":"1","stroke-opacity":"0.7"}),t("text",{x:"290",y:"126","font-size":"9",fill:"currentColor"},"包络保留了 2 点宽的尖峰"),t("text",{x:"18",y:"214","font-size":"10",fill:"currentColor"},"B. 等间隔抽样（每 375 点取 1）：尖峰大概率被跳过"),t("path",{d:"M24 258 L80 252 L136 256 L192 250 L248 254 L332 252 L388 256 L444 250 L500 254 L556 252 L612 256 L668 250 L724 254",fill:"none",stroke:"currentColor","stroke-width":"2","stroke-dasharray":"6 4"}),t("text",{x:"290",y:"238","font-size":"9",fill:"currentColor"},"曲线看起来“正常”，故障特征消失"),t("text",{x:"18",y:"288","font-size":"10",fill:"currentColor"},"命中概率 = 1 / 抽样步长 = 1 / 375 ≈ 0.27%；持续越短的异常越容易被抹掉"),t("text",{x:"18",y:"308","font-size":"10",fill:"currentColor"},"保真判据：重建后每列 max 与原始每列 max 的误差应为 0（包络）或显著偏离（抽样）"),t("text",{x:"18",y:"326","font-size":"10",fill:"currentColor"},"结论：告警与保护类界面默认用 min/max；展示型趋势可用 LTTB 或均值换来平滑观感。")]),t("figcaption",null,"图 2：同一段含窄尖峰的数据，包络抽取保留故障特征，等间隔抽样把它抹掉。这个差别无法通过“放大看”发现——抽样后的曲线本身就很像正常信号，因此必须在抽取策略层面保证尖峰不丢，而不是靠事后检查。")],-1),i(`<h2 id="四、边界-什么时候该用现成图表库" tabindex="-1">四、边界：什么时候该用现成图表库 <a class="header-anchor" href="#四、边界-什么时候该用现成图表库" aria-label="Permalink to &quot;四、边界：什么时候该用现成图表库&quot;">​</a></h2><p> 现成库的价值在交互与配套。一次性报表、可打印的静态图、几十个点的配置曲线，用 Qt Charts 一天就能做完； 需要游标、区域缩放、图例开关、导出 PDF 这些“工具型”功能时，QCustomPlot 的完成度明显更高。 这些场景的数据量在千级以内，库的开销可以忽略，自己写反而会漏掉键盘操作、无障碍与主题适配。 </p><p> 但一旦进入“高频刷新 + 长时间窗口 + 多通道”的组合，库的默认模型就开始成为负担。多数 2D 绘图库是 “全量数据 + 全量重绘”的设计：数据点存在容器里，重绘时遍历全部点。它们能通过裁剪与缓存优化一部分， 但抽稀的责任仍在调用方。判断是否该自己写，可以看三个信号：每帧 append 的点数超过几千、 窗口内总点数超过几十万、或者界面需要以 20 Hz 以上稳定刷新。 </p><p> 还有两类边界要注意。第一是 3D 或大量叠加图层：Qt Charts 支持有限，Qt Data Visualization 与 Qt Quick 3D 更合适，但工程量与硬件要求都上一个台阶，先问清楚是否真的需要 3D。 第二是导出与打印：屏幕上为了流畅做的抽稀，导出时可能需要全分辨率数据，两者要用不同的渲染路径， 不能用“截屏”代替导出。 </p><p> 最后一个边界是“实时”的定义。如果数据本来就是 1 Hz 的慢变量，任何库都能胜任， 不必为“实时”两个字引入环形缓冲与多分辨率。工程上先测量再设计：算清每秒新增点数、 窗口总点数与像素宽度，答案会直接告诉你属于哪一类。 </p><h2 id="五、数量级-内存、抽取与绘制" tabindex="-1">五、数量级：内存、抽取与绘制 <a class="header-anchor" href="#五、数量级-内存、抽取与绘制" aria-label="Permalink to &quot;五、数量级：内存、抽取与绘制&quot;">​</a></h2><p> 实时曲线的成本分三块：存储（环形缓冲容量）、抽取（每帧处理的新增点数）、绘制（每帧提交的点数）。 三块都与“窗口内总点数”解耦后，成本就变成可预测的常数。下面的换算给出典型量级， 可以按自己的采样率与通道数等比缩放。 </p><pre><code>存储（每点按 8 B 的紧凑结构，时间戳另存增量）：
  原始层 10 kHz × 60 s = 600 000 点/通道 × 8 B = 4.8 MB/通道
    16 条曲线 → 76.8 MB
  摘要层 100 Hz × 600 s = 60 000 点/通道 × 8 B = 0.48 MB/通道
    16 条曲线 → 7.7 MB
  轮廓层 10 Hz × 24 h = 864 000 点/通道 × 8 B = 6.9 MB/通道
    16 条曲线 → 110 MB（可选，按需建）
  → 三层全建约 195 MB，且总量固定，不随运行时间增长
  对比第一版 QList 持续增长：10 分钟后 1.8 GB 且仍在涨
抽取（每帧只处理新增数据）：
  新增 500 点/曲线/帧 × 16 = 8000 点
  每点做一次比较与记录，约 2–5 ns → 16–40 µs/帧
  每帧与已有包络串接时，只需处理右侧尾部若干列，约 1.2 ms（含内存搬运）
绘制：
  3200 点/曲线，QPainter 抗锯齿折线约 1–2 ms/曲线
  16 条曲线 → 16–32 ms，超过 50 ms 预算的一半
  → 多通道时必须分图（每图 2–4 条）或关闭抗锯齿、用整像素坐标
  关闭抗锯齿后单曲线约 0.3–0.6 ms，16 条约 5–10 ms，可接受
  进一步：把每条曲线预渲染到 QPixmap，平移时只 blit，仅在窗口变化时重绘
交互：
  游标命中用二分查找（按时间戳有序），log2(600 000) ≈ 20 次比较，微秒级
  框选缩放后重抽样 3200 点，约 1 ms，不需要重读原始数据</code></pre><div class="table-wrap"><table class="data"><caption>表 1：常用抽稀/降采样策略对比（条件：10 kHz 原始采样、窗口内 600 万点、屏幕宽 1600 px、需在 20 Hz 下刷新）</caption><thead><tr><th>策略</th><th>每列保留</th><th>尖峰保真</th><th>成本与代价</th></tr></thead><tbody><tr><td>等间隔抽样</td><td>1 点</td><td>差：窄脉冲命中概率约 1/步长</td><td>实现最简单、成本最低；不可用于告警与保护判读</td></tr><tr><td>每列 min/max 包络</td><td>2 点</td><td>好：列内极值必然保留</td><td>绘制点数为抽样两倍；视觉上略“毛”，但故障特征可靠</td></tr><tr><td>LTTB</td><td>1 点</td><td>中：按形状选代表点，窄尖峰仍可能丢</td><td>每列多一次三角形面积计算，CPU 约为包络的 2–3 倍</td></tr><tr><td>分桶均值</td><td>1 点</td><td>差：削峰，且会平滑掉毛刺</td><td>适合看趋势与噪声水平；不可作为保护判读依据</td></tr><tr><td>分桶最大/最小绝对值</td><td>2 点</td><td>好：适合单向异常（过压、欠压）</td><td>与包络接近；仅在关心单侧极值时使用</td></tr><tr><td>多分辨率金字塔</td><td>各层 2 点</td><td>好：由底层包络聚合而来</td><td>内存与构建复杂度增加；缩放与长窗口视图收益最大</td></tr></tbody></table></div><h2 id="六、实现-环形缓冲、包络抽取与视口" tabindex="-1">六、实现：环形缓冲、包络抽取与视口 <a class="header-anchor" href="#六、实现-环形缓冲、包络抽取与视口" aria-label="Permalink to &quot;六、实现：环形缓冲、包络抽取与视口&quot;">​</a></h2><p> 先写缓冲。下面的实现用定长数组、单调时间戳与一个只读快照接口，避免界面线程与采集线程共享可变结构。 快照按时间区间拷贝，锁只包住拷贝循环；数据量在一帧内是几百到几千点，拷贝耗时在微秒级。 </p><pre><code>struct Sample {
    quint64 tNs;          /* 单调时钟，纳秒 */
    float   value;
};
class ChannelBuffer
{
public:
    explicit ChannelBuffer(int capacity)
        : m_buf(capacity), m_capacity(capacity) {}
    void push(const Sample &amp;s)                 /* 仅采集线程调用 */
    {
        QMutexLocker lock(&amp;m_mutex);
        m_buf[m_head] = s;
        m_head = (m_head + 1) % m_capacity;
        if (m_size &lt; m_capacity) ++m_size;
    }
    /* 取 [t0, t1) 内的样本到 out，返回实际条数 */
    int snapshot(quint64 t0, quint64 t1, QVector&lt;Sample&gt; &amp;out) const
    {
        QMutexLocker lock(&amp;m_mutex);
        out.clear();
        out.reserve(qMin(m_size, 4096));
        const int start = (m_head - m_size + m_capacity) % m_capacity;
        for (int i = 0; i &lt; m_size; ++i) {
            const Sample &amp;s = m_buf[(start + i) % m_capacity];
            if (s.tNs &gt;= t0 &amp;&amp; s.tNs &lt; t1) out.append(s);
        }
        return out.size();
    }
    quint64 newest() const
    {
        QMutexLocker lock(&amp;m_mutex);
        return m_size ? m_buf[(m_head - 1 + m_capacity) % m_capacity].tNs : 0;
    }
private:
    mutable QMutex m_mutex;
    QVector&lt;Sample&gt; m_buf;
    int m_capacity = 0;
    int m_head = 0;
    int m_size = 0;
};</code></pre><p> 抽取层把“时间区间 + 像素宽度”映射成每列的 min/max。注意两件事：第一，一列的宽度是浮点数， 不能简单整除，否则最后一列会偏差；第二，min/max 的竖线用两段折线连接，而不是画单独的线段， 否则相邻列之间没有连接，曲线看起来会断。 </p><pre><code>struct EnvelopePoint { float minV; float maxV; };
/* 把 samples 按 [t0,t1) 映射到 width 列，输出每列极值；
   返回的 x 用像素坐标，便于绘制与命中测试共用 */
QVector&lt;EnvelopePoint&gt; buildEnvelope(const QVector&lt;Sample&gt; &amp;samples,
                                    quint64 t0, quint64 t1, int width)
{
    QVector&lt;EnvelopePoint&gt; env(width, {std::numeric_limits&lt;float&gt;::max(),
                                        std::numeric_limits&lt;float&gt;::lowest()});
    if (samples.isEmpty() || t1 &lt;= t0) return env;
    const double span = double(t1 - t0);
    for (const Sample &amp;s : samples) {
        const double pos = double(s.tNs - t0) / span * width;
        int col = int(pos);
        if (col &lt; 0) col = 0;
        if (col &gt;= width) col = width - 1;
        if (s.value &lt; env[col].minV) env[col].minV = s.value;
        if (s.value &gt; env[col].maxV) env[col].maxV = s.value;
    }
    /* 空列用相邻列插值填上，避免曲线出现断点 */
    for (int c = 0; c &lt; width; ++c) {
        if (env[c].minV &gt; env[c].maxV) {
            const EnvelopePoint &amp;prev = env[qMax(0, c - 1)];
            env[c] = prev;
        }
    }
    return env;
}</code></pre><p> 绘制时把包络转成两条折线：一条走所有列的最小值，一条走所有列的最大值，再在每列画一条竖线。 为了减少 draw call，也可以把竖线合并成一个 QPainterPath 一次填充。视口映射与自动跟随的逻辑 集中在 widget 里，游标命中复用同一套时间到像素的映射，保证交互与显示一致。 </p><pre><code>void CurveView::paintEvent(QPaintEvent *e)
{
    QPainter p(this);
    p.setRenderHint(QPainter::Antialiasing, false);   /* 千级折线先关抗锯齿 */
    const QRectF area = plotRect();
    /* 1. 网格与刻度：低频变化，缓存到背景 pixmap */
    p.drawPixmap(0, 0, m_gridCache);
    /* 2. 每条曲线的包络：m_series[i].env 由抽取线程/VTimer 更新 */
    for (const auto &amp;series : m_series) {
        if (!series.visible) continue;
        QPainterPath path;
        bool first = true;
        for (int c = 0; c &lt; series.env.size(); ++c) {
            const qreal x = area.left() + c;
            const qreal y = valueToY(series.env[c].maxV, area);
            if (first) { path.moveTo(x, y); first = false; }
            else path.lineTo(x, y);
        }
        p.setPen(QPen(series.color, 1.2));
        p.drawPath(path);
        /* 每列最小值折线可与最大值合并成包络带，视需求决定是否填充 */
    }
    /* 3. 游标与选中：面积小，每帧重画 */
    if (m_cursorVisible) drawCursor(p, area);
}</code></pre><p> 时间轴的刻度用“好看的数字”算法：把窗口时长除以目标刻度数，取 1/2/5 × 10^n 中最接近的值， 再按该间隔生成刻度。这样窗口从 30 s 拖到 47 s 时，刻度会从 5 s/格平滑过渡到 10 s/格， 而不是出现 3.13 s 这种无法阅读的间隔。刻度文字在背景缓存里绘制，只在窗口参数变化时重建。 </p><h2 id="七、验证-保真、稳定与交互" tabindex="-1">七、验证：保真、稳定与交互 <a class="header-anchor" href="#七、验证-保真、稳定与交互" aria-label="Permalink to &quot;七、验证：保真、稳定与交互&quot;">​</a></h2><p> 验证分三块。保真性：构造已知信号（正弦叠加窄脉冲），分别走包络与抽样两条路径，比较重建后的 每列极值与原始极值，包络的误差应为 0；再人为把脉冲宽度从 2 点缩到 1 点，确认包络仍然保留。 稳定性：连续运行 24 小时，记录内存、帧时间 p99 与缓冲使用率，内存应保持平坦； 用 10 倍采样率与 10 倍窗口各跑一轮，确认抽取与绘制的耗时线性或常数增长符合预期。 交互性：在 30 s、10 min、24 h 三档之间缩放，记录重抽样耗时；拖动游标，确认读数与屏幕位置一致； 暂停跟随后再回到实时，确认窗口没有跳变。 </p><p> 还需要一个“视觉等价”检查：把包络抽取的结果与全分辨率渲染的结果都存成图片，按像素比较差异区域。 正常情况差异集中在曲线边缘一两个像素；如果差异出现在尖峰位置或整段缺失，说明抽取或视口映射有问题。 这个检查可以自动化，纳入每次修改绘制逻辑后的回归。 </p><div class="callout note"><div class="callout-title">把抽取结果也纳入日志</div><p> 抽取是“有损”的，必须可追溯。界面上应能显示当前视图的抽稀策略与每列覆盖的原始点数， 例如“10 min / 每列 375 点 / min-max 包络”。当操作员对某段曲线有疑问时， 能一键切换到原始数据视图或导出该区间的完整采样，否则“界面显示正常”会成为争议源头。 </p></div><h2 id="八、失效案例-曲线正常-电池却炸了" tabindex="-1">八、失效案例：曲线正常，电池却炸了 <a class="header-anchor" href="#八、失效案例-曲线正常-电池却炸了" aria-label="Permalink to &quot;八、失效案例：曲线正常，电池却炸了&quot;">​</a></h2><p> 这个案例的教训比性能更重。某测试台的第一版为了流畅，用了等间隔抽样：每 100 个点取 1 个。 在一次充放电循环中，电池在恒压阶段出现了持续约 200 µs 的电压尖峰（内部连接片接触不良导致）， 10 kHz 采样下只有 2 个点，而抽样步长 100 意味着尖峰被跳过的概率是 98%。 曲线显示完全正常，操作员判定通过，几小时后电芯发热鼓包。事后回放原始数据才看到尖峰。 根因不是“抽样算法不好”，而是“告警判读界面用了展示型降采样”。 </p><pre><code>返工内容与投入（3 人，约 9 人日）：
  1. 抽取策略改为每列 min/max 包络，并写入设计规范：告警界面禁用等间隔抽样
  2. 增加“尖峰标记”：包络中某列的 max 与相邻列均值偏差超过阈值时，在曲线上叠加标记
  3. 原始数据保留期从 60 s 延长到 30 min，落盘采用分段文件，避免内存驻留
  4. 增加离线复核工具：按时间区间回放原始采样，逐点查看
  5. 性能并非瓶颈：改造后 CPU 从 60% 降到 12%，说明“为流畅而抽样”本身就是伪需求
复发点一：时间戳跳变
  用系统时间做时间戳，某次对时后曲线出现断裂与回退，操作员以为设备故障。
  修复：采集侧改用单调时钟，墙钟只在导出时按基准点换算。
复发点二：缓冲未定容
  为了“不丢数据”把 QList 设为无上限，长时间测试后内存耗尽被系统杀掉。
  修复：定容环形缓冲 + 分层落盘，界面只负责显示，不承担归档职责。
复发点三：缩放后曲线变粗
  重抽样时列宽为浮点数却被整除，最后一列偏移累积，右侧曲线整体错位半列。
  修复：用浮点列位置计算，边界列单独处理，并加视觉等价回归测试。</code></pre><p> 三个复发点分别对应三类责任：时间语义、存储边界、坐标精度。它们都不是绘图库的问题， 而是“谁负责数据摘要”这个设计问题没有答案。返工之后，团队把曲线组件拆成 “缓冲—摘要—渲染”三个可独立测试的模块，摘要层有单元测试与保真基准， 渲染层只消费摘要结果，问题定位从“界面卡/不准”变成了“哪一层的输入输出不符合契约”。 </p><h2 id="九、决策表-图表实现路线" tabindex="-1">九、决策表：图表实现路线 <a class="header-anchor" href="#九、决策表-图表实现路线" aria-label="Permalink to &quot;九、决策表：图表实现路线&quot;">​</a></h2><p> 选型要同时看数据规模、交互复杂度与交付成本。千级点、少量交互，用库最划算； 百万级原始点、高频刷新、要包络与多分辨率，自绘几乎不可避免；介于两者之间时， 可以先在库里做“先抽稀再喂数据”的改造，很多卡顿会直接消失，不必重写。 </p><div class="table-wrap"><table class="data"><caption>表 2：实时曲线实现路线对比（条件：桌面上位机、单图 1–16 条曲线、窗口点数 10^3–10^7、刷新 1–30 Hz、需支持缩放与游标）</caption><thead><tr><th>路线</th><th>适用条件</th><th>优势</th><th>代价与风险</th></tr></thead><tbody><tr><td>Qt Charts</td><td>千级点、图表类型多、交互要求低</td><td>开箱即用、文档全、与 Qt 集成好</td><td>默认全量重绘；高频 append 需自己做抽稀与节流</td></tr><tr><td>QCustomPlot</td><td>万级点、需要游标/框选/导出等工具</td><td>交互功能完整、源码可控、社区活跃</td><td>仍是光栅全量重绘；超大窗口需配合数据抽稀</td></tr><tr><td>自绘 QWidget + 包络</td><td>十万到千万级原始点、20 Hz 刷新、告警判读</td><td>成本可控、抽稀策略完全自主、内存固定</td><td>交互与坐标映射需自己实现；要写保真测试</td></tr><tr><td>QML + QSGGeometry</td><td>与 Quick 界面统一、需要 GPU 批量绘制</td><td>顶点直传 GPU、与动画/布局体系一致</td><td>自定义渲染实现成本高；调试依赖 QML Profiler</td></tr><tr><td>Web 图表（ECharts 等）</td><td>界面已 Web 化、数据量中等</td><td>生态丰富、开发快</td><td>数据经桥接传输有开销；高频刷新受 JS 与 DOM/Canvas 限制</td></tr></tbody></table></div><p> 还有一个与实现无关的决策：显示策略。多通道界面里，16 条曲线挤在一张图上，既难辨认又慢， 按“同一物理量分图、不同通道分色”组织通常更好；需要对比时用联动游标与共享时间轴， 而不是把一切都叠在一起。这条决定对可读性的影响，往往大于任何渲染优化。 </p><h2 id="十、检查清单" tabindex="-1">十、检查清单 <a class="header-anchor" href="#十、检查清单" aria-label="Permalink to &quot;十、检查清单&quot;">​</a></h2><div class="steps"><div class="step"><div class="s-title">先算三个数</div><p>每秒新增点数、窗口内总点数、像素宽度。三者确定后，抽稀策略与缓冲容量基本就被确定了。</p></div><div class="step"><div class="s-title">缓冲定容</div><p>环形缓冲预分配、容量固定、绝不随运行时间增长；多读者用快照拷贝，锁只包住拷贝。</p></div><div class="step"><div class="s-title">抽样策略与判读目标匹配</div><p>告警与保护界面用每列 min/max；趋势展示可用 LTTB 或均值；禁止在告警界面用等间隔抽样。</p></div><div class="step"><div class="s-title">时间戳单调</div><p>采集侧用单调时钟，墙钟只在显示与导出时按基准点换算；NTP 校正不得影响曲线连续性。</p></div><div class="step"><div class="s-title">每帧只处理增量</div><p>刷新与采样解耦，每帧把新增数据并入摘要，不重算整窗；缩放时才做一次重抽样。</p></div><div class="step"><div class="s-title">视口与坐标单一来源</div><p>时间到像素只有一处映射，绘制、游标、框选、导出共用；缩放只改窗口参数。</p></div><div class="step"><div class="s-title">多通道分图</div><p>按物理量分图、通道分色；联动用共享时间轴与游标，不把所有曲线叠在一张图上。</p></div><div class="step"><div class="s-title">可追溯</div><p>界面显示当前抽稀策略与每列覆盖点数；能一键查看原始数据或导出区间完整采样。</p></div><div class="step"><div class="s-title">有保真回归</div><p>用已知信号验证包络误差为 0；把全分辨率渲染与抽取渲染做像素级对比，纳入回归。</p></div><div class="step"><div class="s-title">长跑验证</div><p>24 小时连续运行，内存平坦、帧时间 p99 稳定；10 倍采样率与 10 倍窗口各跑一轮。</p></div></div><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/02-ui/index.html">界面、交互与可视化板块</a>：五篇专题总览与阅读顺序。</li><li><a href="/host/02-ui/custom-widget-painting.html">自定义控件与 QPainter</a>：脏区、缓存与每帧预算，是曲线控件重绘优化的基础。</li><li><a href="/host/02-ui/layout-styling.html">布局、QSS 与高 DPI</a>：多图布局与高 DPI 下的线宽、对齐处理。</li><li><a href="/host/02-ui/qml-quick-ui.html">QML / Qt Quick 界面</a>：需要 GPU 批量绘制时的另一条曲线渲染路径。</li><li><a href="/host/01-foundation/index.html">Qt 基础与架构</a>：线程、事件循环与定时器，采集线程与界面线程的衔接方式。</li><li><a href="/host/00-meta/standards.html">上位机写作与质量规范</a>：页面结构与来源分级约定。</li></ul><section class="sources"><h2>资料来源</h2><ol><li>Qt 官方文档（A）：QLineSeries/QChart 的数据模型与渲染行为、QPainterPath 与 drawPolyline 的绘制语义、QElapsedTimer 与单调时钟的说明；不同 Qt 版本的图表模块许可与实现有差异。</li><li>Qt 官方文档（A）：QAbstractSeries 与 QXYSeries 的 append/replace 接口、QChartView 的抗锯齿与渲染提示；本文不依赖具体版本的新增 API，迁移时需核对。</li><li>公开技术文章与库文档（B）：LTTB（Largest Triangle Three Buckets）降采样算法的原始描述与常见实现；QCustomPlot 官方文档中的性能与大数据量建议。</li><li>数字信号处理教材（C）：采样定理、包络检测与极值保持的通用结论；本文的“每列 min/max”是显示层摘要，不等价于信号处理意义上的包络检波。</li><li>工程实测（C/D）：文中 10 kHz×8 通道、4800 万点、1.8 GB 内存、5 秒重绘、CPU 60%→12%、9 人日返工等均为项目实测；1875 倍压缩比与各耗时数字为按点数与操作量的估算，换数据规模后需重算。</li><li>项目复盘（D）：200 µs 尖峰被等间隔抽样跳过导致误判的案例，来自测试台现场记录；细节做了脱敏处理，结论以“告警界面禁用等间隔抽样”沉淀为规范。</li></ol><p>来源等级说明：A = 官方文档/正式标准/源码；B = 官方示例/公开文章；C = 教材或公开实测；D = 工程经验与项目复盘。文中性能数字为现场实测或数量级估算，须在目标机器与真实数据规模下复测。</p></section>`,34)])])}const x=r(o,[["render",s]]);export{m as __pageData,x as default};
