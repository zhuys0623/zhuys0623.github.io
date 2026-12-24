import{_ as e,o,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"Qt 渲染与启动性能调优：帧、事件与启动预算","description":"把“启动慢、界面卡”拆成可测量的启动阶段与帧预算：用 QElapsedTimer、心跳定时器、事件循环延迟与帧日志定位瓶颈，给出可运行 Demo、本机实测数字和避免伪优化的判断表。","frontmatter":{"title":"Qt 渲染与启动性能调优：帧、事件与启动预算","description":"把“启动慢、界面卡”拆成可测量的启动阶段与帧预算：用 QElapsedTimer、心跳定时器、事件循环延迟与帧日志定位瓶颈，给出可运行 Demo、本机实测数字和避免伪优化的判断表。","outline":[2,3]},"headers":[],"relativePath":"host/07-modern/qt-performance-tuning.md","filePath":"host/07-modern/qt-performance-tuning.md","lastUpdated":1798101588000}'),a={name:"host/07-modern/qt-performance-tuning.md"};function r(s,t,i,l,p,c){return o(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">上位机 · 07 现代架构与框架</div><h1>Qt 渲染与启动性能调优：帧、事件与启动预算</h1><p class="doc-lead">“启动要 9 秒”“拖动表格像幻灯片”，这类反馈最大的陷阱是拿开发机上的感觉当指标。启动慢可能慢在构造里的同步 I/O，也可能慢在样式表与插件加载；界面卡可能卡在绘制，也可能卡在事件循环被一个同步函数占住。本文把启动拆成阶段账本、把渲染拆成每帧预算，讲清测量点、优化手段与失效边界，并用一个可运行 Demo 实测启动阶段与 60 ms 卡顿的拆片效果。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MOD-PERF</span><span class="chip">维度：07 · 性能预算与测量</span><span class="chip tone-brand">基线：Qt 6.5 LTS · Widgets/QML · Windows x64</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-开发机-1-1-秒-现场-4k-屏要-9-秒" tabindex="-1">工程现场：开发机 1.1 秒，现场 4K 屏要 9 秒 <a class="header-anchor" href="#工程现场-开发机-1-1-秒-现场-4k-屏要-9-秒" aria-label="Permalink to &quot;工程现场：开发机 1.1 秒，现场 4K 屏要 9 秒&quot;">​</a></h2><p>一个检测设备的上位机在开发机上冷启动约 1.1 秒，团队就认为“启动不是问题”。首批设备到现场后，客户反馈每天第一次开机要等八九秒，拖窗口时偶尔白屏。现场机器是 4K 显示器、核显、机械硬盘，装有客户统一的杀毒与终端管理软件；开发机是 NVMe、独显、缩放 100%。把安装包原样拿到一台相近的现场机器上，复现出 8 到 9 秒的启动，以及窗口出现后约 4 秒才可操作的卡顿。</p><p>团队最初做的“优化”是合并 QSS（Qt Style Sheets）并删掉几张装饰图，开发机上省了约 150 毫秒，现场几乎没变化。真正的大头在窗口构造里：同步查询 SQLite 中 30 天的历史曲线、枚举所有串口并逐个尝试打开、加载并缩放几张大图、创建全部页面的控件；这些全部发生在主窗口显示之前。另一个问题在渲染：数据到达后，主线程一次性对 5,000 行表格逐行发 <code>dataChanged</code> 并触发样式重算，事件循环被占住数百毫秒，拖动就白屏。</p><p>这个案例说明性能工作的顺序：先定义“用户感知的完成点”，再分段测量，最后才改代码。启动不是“窗口出现”就结束，而是“主界面可交互、关键数据可见”；渲染不是“画得好看”，而是“每帧在预算内完成，输入不被饿死”。下面先给预算模型，再给测量方法，然后才是优化清单。</p><h2 id="直觉模型-启动是串行账本-渲染是每-16-7-ms-的预算" tabindex="-1">直觉模型：启动是串行账本，渲染是每 16.7 ms 的预算 <a class="header-anchor" href="#直觉模型-启动是串行账本-渲染是每-16-7-ms-的预算" aria-label="Permalink to &quot;直觉模型：启动是串行账本，渲染是每 16.7 ms 的预算&quot;">​</a></h2><p>启动是一条关键路径：进程创建与加载 → 运行库/Qt 初始化 → <code>QApplication</code> 构造 → 主窗口与关键控件构造 → 首次布局与首次绘制 → 关键数据加载 → 可交互。每个阶段都可能被推迟、延后或移出主线程，但“可交互”这个终点不能被偷换。把阶段画成账本，标上“预算”和“实测”，才能看出是初始化本身慢、还是某个同步 I/O 把关键路径拉长。预算值必须按目标硬件与产品体验设定，例如“参考机冷启动到可交互 P95 不超过 2.5 秒”，而不是抄一个行业数字。</p><p>渲染则是周期性预算。60 Hz（frames per second，FPS，每秒帧数）下每帧约 16.7 ms，120 Hz 下约 8.3 ms，30 Hz 下约 33.3 ms。一帧里要完成输入与定时器回调、模型/代理解算、布局与样式、绘制与场景图提交，还要留余量给系统与新出现的事件。预算不是“平均值”，而是“最坏帧也要尽量守住”；偶尔一帧超过预算，用户会看到掉帧或拖影。事件循环是这两件事的交汇点：任何在主线程执行的同步工作，都会同时拖慢启动响应与帧节奏。</p><pre><code>
60 Hz：1000 / 60 ≈ 16.7 ms/帧     120 Hz：≈ 8.3 ms/帧     30 Hz：≈ 33.3 ms/帧

一帧的示例账本（60 Hz，预留约三成余量；仅为团队预算模板，不是实测值）：
  输入与定时器回调        2.0 ms
  模型/代理增量解算        2.5 ms
  布局与 QSS polish       2.0 ms
  绘制/场景图提交          5.0 ms
  余量                    5.2 ms
  合计                   16.7 ms
</code></pre><div class="table-wrap"><table class="data"><caption>表 1 · 启动阶段账本（条件：Windows x64 桌面端、Qt Widgets 或 QML（Qt Modeling Language）主窗口；预算为示例，需按产品与参考机设定）</caption><thead><tr><th>阶段</th><th>典型来源</th><th>示例预算</th><th>测量点</th><th>可用的优化方向</th></tr></thead><tbody><tr><td>进程加载与导入</td><td>EXE/DLL（可执行文件/动态链接库）、Qt 插件、Python/托管运行时、杀软扫描</td><td>≤ 600 ms</td><td>外部进程启动时间戳、日志首行</td><td>减少启动依赖、延后插件、Qt 静态/动态取舍、代码签名与白名单</td></tr><tr><td><code>QApplication</code> 初始化</td><td>样式、字体、平台插件、样式表解析</td><td>≤ 300 ms</td><td><code>QElapsedTimer</code> 打点</td><td>避免启动时加载大 QSS/大图；按需创建样式</td></tr><tr><td>窗口与关键控件构造</td><td>页面控件、表格模型、代理、图标</td><td>≤ 400 ms</td><td>构造函数前后打点</td><td>延迟创建非首屏页面；减少构造期 I/O；模型懒加载</td></tr><tr><td>首次布局与首次绘制</td><td>布局计算、QSS polish、首帧渲染</td><td>≤ 300 ms</td><td><code>paintEvent</code> 首次时间、帧日志</td><td>简化首屏、避免全量显示/隐藏切换、延后重控件</td></tr><tr><td>关键数据加载</td><td>SQLite、网络、配置、串口枚举</td><td>≤ 800 ms</td><td>数据可用时间戳</td><td>异步加载、分页、缓存；先展示骨架，再合并更新</td></tr><tr><td>可交互</td><td>事件循环空闲、输入可响应</td><td>≤ 2.5 s（示例 P95）</td><td>心跳/输入探测</td><td>把非关键路径移出首屏关键路径</td></tr></tbody></table></div><h2 id="测量-先把时间戳放对位置" tabindex="-1">测量：先把时间戳放对位置 <a class="header-anchor" href="#测量-先把时间戳放对位置" aria-label="Permalink to &quot;测量：先把时间戳放对位置&quot;">​</a></h2><p>启动测量第一条是“别用挂钟做差”。系统时间可能被 NTP（Network Time Protocol）调整，跨越校时点时差值会跳变；用 <code>QElapsedTimer</code> 的单调时钟测阶段耗时，用墙钟只做日志时间戳。第二条是“把进程启动也算进去”：如果只在 <code>main()</code> 里开始计时，加载器、杀软扫描与运行时的启动时间就被漏掉；可用启动器/外部脚本记录进程创建时间，或用系统性能工具看进程生命周期。第三条是“分清冷启动与热启动”：文件缓存、Qt 插件缓存、数据库页缓存、操作系统预读都会影响结果，验收要写清是冷启动、热启动还是“每天第一次开机”。</p><p>事件循环卡顿用“心跳”测：在 GUI（Graphical User Interface，图形用户界面）线程放一个 5–10 ms 的精确定时器，记录每次实际回调间隔；理想情况间隔接近设定值，出现几十毫秒的空档说明主线程被同步工作占住。心跳测的是“事件循环响应”，不是帧率：即使心跳平稳，GPU（图形处理器）绘制重或场景图提交慢，仍可能掉帧；真实显示环境还要结合 Qt Creator 的 QML Profiler、<code>QQuickWindow::frameSwapped</code> 帧日志、GammaRay，以及 Windows Performance Recorder/WPA（Windows Performance Analyzer）的 ETW（Event Tracing for Windows）时间线。不要只用一种工具就下结论。</p><p>offscreen 平台能验证逻辑与事件循环，却不能代表真实渲染：它没有窗口合成、GPU 与显示器刷新，字体也可能缺失。本文 Demo 的数字来自 offscreen，用于说明“阶段耗时分解”和“事件循环延迟”，不代表现场 4K 屏的启动与帧率。真实验收要在目标分辨率、缩放、显卡驱动与电源模式下进行，并在同一台参考机上对比优化前后。</p><pre><code>
// 启动打点：QElapsedTimer 使用单调时钟；每个阶段只记录一次，不在热路径打日志
#include &lt;QElapsedTimer&gt;
QElapsedTimer clock;
clock.start();
auto *app = new QApplication(argc, argv);
const qint64 appMs = clock.elapsed();
MainWindow win;
win.show();
const qint64 shownMs = clock.elapsed();
qInfo() &lt;&lt; &quot;startup&quot; &lt;&lt; &quot;app=&quot; &lt;&lt; appMs &lt;&lt; &quot;shown=&quot; &lt;&lt; shownMs;

// 事件循环心跳：每 5–10 ms 记一次实际间隔；回调里不要做重活
QElapsedTimer beat;
beat.start();
qint64 last = 0;
QTimer heartbeat;
heartbeat.setTimerType(Qt::PreciseTimer);
heartbeat.setInterval(5);
QObject::connect(&amp;heartbeat, &amp;QTimer::timeout, [&amp;] {
    const qint64 now = beat.elapsed();
    recordGap(now - last);
    last = now;
});
heartbeat.start();

// QML 场景可另接 QQuickWindow::frameSwapped；真实显示下以帧日志 + 外部 Profiler 为准
// QObject::connect(window, &amp;QQuickWindow::frameSwapped, [] { recordFrame(); });
</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 启动与渲染的测量口径（条件：同一参考机、同一构建配置；除冷启动外，重复 ≥ 5 次取中位数，并报告 P95）</caption><thead><tr><th>指标</th><th>定义</th><th>测量方式</th><th>容易踩的坑</th></tr></thead><tbody><tr><td>冷启动总时长</td><td>从进程创建到可交互</td><td>外部启动器时间戳 + 应用内打点</td><td>只在 <code>main()</code> 打点，漏掉加载器与杀软</td></tr><tr><td>首次绘制时间</td><td>首帧提交/首次 <code>paintEvent</code></td><td>事件过滤器、<code>paintEvent</code>、帧日志</td><td>把“窗口出现”当成“可交互”</td></tr><tr><td>关键数据就绪</td><td>首屏数据可用并可读</td><td>数据加载完成回调打点</td><td>用 spinner 消失来猜测</td></tr><tr><td>事件循环最大间隔</td><td>心跳 timer 相邻回调最大间隔</td><td>5–10 ms <code>PreciseTimer</code>，记录 max/P95</td><td>把定时器粒度当延迟；在回调里做重活</td></tr><tr><td>帧耗时/帧率</td><td>连续绘制与提交间隔</td><td><code>frameSwapped</code>、QML Profiler、WPA</td><td>只看平均 FPS，忽略长尾卡顿</td></tr><tr><td>单次操作响应</td><td>输入到界面更新的时间</td><td>自动化点击/按键 + 时间戳</td><td>在开发机用鼠标“感觉”，没有样本量</td></tr></tbody></table></div><h2 id="启动优化-缩短关键路径-而不是把窗口提前" tabindex="-1">启动优化：缩短关键路径，而不是把窗口提前 <a class="header-anchor" href="#启动优化-缩短关键路径-而不是把窗口提前" aria-label="Permalink to &quot;启动优化：缩短关键路径，而不是把窗口提前&quot;">​</a></h2><p>启动优化的第一原则是“关键路径只做首屏必需的事”。非首屏页面、历史曲线、报表、后台同步、插件初始化，都可以延后到首屏显示之后，用 <code>QTimer::singleShot(0, ...)</code> 或异步任务启动；但“延后”要从可交互时间账本里扣除，而不是把工作偷偷塞进 <code>show()</code> 后的同一轮事件里。重 I/O 放线程池或后台线程，完成后以批量结果回到 GUI 线程；首屏先显示骨架与关键状态，避免用户面对白屏。串口枚举、设备连接、网络请求这类可能阻塞的调用，启动时最多做“已知配置”的快速路径，把发现留到后台。</p><p>构造期要做“轻”：不加载大图、不在循环里 <code>new</code> 成千上万个控件、不在构造函数里查数据库、不对整个窗口应用复杂 QSS。QSS 的解析与 polish 成本常被低估：全局样式、通配选择器、动态属性切换都会触发重算；把首屏样式收窄，复杂样式在窗口显示后再设置，或用 <code>setUpdatesEnabled(false)</code> 包住批量布局并确保恢复。QML 项目要利用构建期的 QML 编译（如 <code>qt_add_qml_module</code> 的缓存生成）减少启动解析，同时避免启动时同步创建大量不可见项；<code>Loader</code>、按需 <code>visible</code> 与 delegate 复用比“全部建好再隐藏”更省。</p><p>“先显示一个空窗口再慢慢加载”不等于启动优化。用户的可交互目标是“看到有意义的内容并可以操作”，如果骨架屏之后还要卡 4 秒，感知并不会更好。合理的做法是把启动拆成“可呈现首屏”与“可完整操作”两个目标，分别设预算并分别告警：例如 P95 首屏 ≤ 1.2 秒、可交互 ≤ 2.5 秒。对设备类上位机，还要把“关键设备连接状态可见”纳入首屏，而不是只显示一个空表格。</p><h2 id="渲染与事件循环-帧预算怎么花" tabindex="-1">渲染与事件循环：帧预算怎么花 <a class="header-anchor" href="#渲染与事件循环-帧预算怎么花" aria-label="Permalink to &quot;渲染与事件循环：帧预算怎么花&quot;">​</a></h2><p>卡顿的第一大类是主线程同步工作：在点击回调里压缩大文件、在定时器里解析大 JSON、在 <code>dataChanged</code> 里同步写 SQLite、在 QSS 重算期间反复 <code>update()</code>。这类工作不一定“慢到能感知”，但只要超过一帧预算，输入与重绘就要排队。处理原则是切片与合并：把超过 8–10 ms 的工作拆成小块，用 <code>QTimer::singleShot(0, ...)</code> 或队列让出事件循环；把高频更新按帧或时间窗合并，一批只发一次通知；把日志、文件、数据库写到后台线程，GUI 只负责提交与显示。</p><p>第二大类是重绘与布局成本：大面积半透明、复杂委托、每行重复创建控件、频繁 <code>update()</code> 全窗口、布局在每次数据变化时整体激活、图片在绘制时缩放。Widgets 侧要让 <code>paintEvent</code> 只画必要的区域，缓存不变的 pixmap/路径，避免在绘制里做 I/O 与复杂计算；QML 侧要控制 overdraw（同一区域反复叠加绘制）、减少 <code>clip</code> 与嵌套 Loader、避免在绑定里做重计算、用 QSG（Qt Quick Scene Graph）的 <code>QSG_INFO</code> 与场景图日志观察批次与节点数量。第三大类是不必要的刷新：隐藏的页面、不可见的列、未变化的行也在更新；用 <code>dataChanged</code> 的 roles 收窄影响范围，用 <code>viewport()-&gt;update(rect)</code> 代替全量重绘。</p><p>注意 <code>processEvents()</code> 不是免费的重入点。嵌套事件循环会让定时器、网络回调与用户输入在“你以为同步的代码”中间执行，可能引发重入、顺序错乱与弹窗叠弹。优先把工作切片回主循环，而不是在业务函数里调用 <code>processEvents()</code>；如果不得不调用，要明确排除用户输入/压栈事件，并检查调用后的状态是否仍成立。</p><div class="table-wrap"><table class="data"><caption>表 3 · 帧内工作项与优化切入点（条件：60 Hz、单窗口 GUI 线程；数值为经验预算，须以测量替换）</caption><thead><tr><th>帧内工作</th><th>示例预算</th><th>常见触发</th><th>观测方式</th><th>优化方向</th></tr></thead><tbody><tr><td>输入/定时器回调</td><td>≤ 2 ms</td><td>点击、快捷键、5–16 ms 定时器</td><td>心跳间隔、回调计时</td><td>回调只改状态，重活入队；合并高频事件</td></tr><tr><td>模型与代理更新</td><td>≤ 3 ms</td><td><code>dataChanged</code> 风暴、过滤/排序</td><td>通知计数、单批耗时</td><td>批量通知、收窄 roles、暂停动态排序</td></tr><tr><td>布局与样式</td><td>≤ 2 ms</td><td>显隐切换、字体/样式变更、内容撑开</td><td>Qt Creator Profiler、打点</td><td>固定尺寸、减少嵌套、延后 QSS</td></tr><tr><td>绘制与场景图</td><td>≤ 6 ms</td><td>复杂委托、大图、透明叠加、大量节点</td><td>帧日志、WPA、QSG 日志</td><td>裁剪、缓存、减少 overdraw、降低节点数</td></tr><tr><td>系统与其它</td><td>余量</td><td>合成、输入法、后台同步</td><td>端到端响应</td><td>保留余量，不在预算里塞满工作</td></tr></tbody></table></div><h2 id="可运行-demo-启动账本与-60-ms-卡顿的拆片" tabindex="-1">可运行 Demo：启动账本与 60 ms 卡顿的拆片 <a class="header-anchor" href="#可运行-demo-启动账本与-60-ms-卡顿的拆片" aria-label="Permalink to &quot;可运行 Demo：启动账本与 60 ms 卡顿的拆片&quot;">​</a></h2><p>Demo 分两段。第一段用 7 个独立子进程启动一个空的 PySide6 主窗口，窗口内挂一张 5,000 行的表格模型，测量从函数入口到导入、<code>QApplication</code>、窗口构建、首次绘制、数据加载完成与可交互的时间；取中位数、最小与最大。第二段在同一个进程里安装 5 ms 心跳定时器，比较两种卡顿：一次 60 ms 的同步阻塞，以及拆成 6 段、每段 10 ms 的切片工作；记录心跳最大间隔与超过 16.7 ms 的帧数。环境为 Python 3.12.14、PySide6 6.12.1、<code>QT_QPA_PLATFORM=offscreen</code>，2026-12-24。</p><pre><code>
import json
import statistics
import subprocess
import sys
import time

RUNS = 7


def busy(ms):
    end = time.perf_counter() + ms / 1000.0
    while time.perf_counter() &lt; end:
        pass


def startup_sample():
    t0 = time.perf_counter()
    from PySide6.QtCore import QAbstractTableModel, QModelIndex, Qt
    from PySide6.QtWidgets import QApplication, QMainWindow, QTableView

    t_import = time.perf_counter()

    class Model(QAbstractTableModel):
        HEADERS = [&quot;Seq&quot;, &quot;Device&quot;, &quot;mV&quot;, &quot;Status&quot;]

        def __init__(self):
            super().__init__()
            self._rows = []

        def rowCount(self, parent=QModelIndex()):
            return 0 if parent.isValid() else len(self._rows)

        def columnCount(self, parent=QModelIndex()):
            return 0 if parent.isValid() else 4

        def data(self, index, role=Qt.DisplayRole):
            if not index.isValid() or role != Qt.DisplayRole:
                return None
            return self._rows[index.row()][index.column()]

        def headerData(self, section, orientation, role=Qt.DisplayRole):
            if orientation == Qt.Horizontal and role == Qt.DisplayRole:
                return self.HEADERS[section]
            return None

        def insert_batch(self, rows):
            first = len(self._rows)
            self.beginInsertRows(QModelIndex(), first, first + len(rows) - 1)
            self._rows.extend(rows)
            self.endInsertRows()

    class ProbeTable(QTableView):
        paints = []

        def paintEvent(self, event):
            ProbeTable.paints.append(time.perf_counter())
            super().paintEvent(event)

    app = QApplication.instance() or QApplication([])
    t_app = time.perf_counter()

    model = Model()
    table = ProbeTable()
    table.setModel(model)
    window = QMainWindow()
    window.setCentralWidget(table)
    window.resize(900, 560)
    window.show()
    t_build = time.perf_counter()
    app.processEvents()
    t_first_paint = ProbeTable.paints[0] if ProbeTable.paints else time.perf_counter()
    rows = [(i, f&quot;BMS-{i % 4 + 1}&quot;, 3300 + i % 17, &quot;WARN&quot; if i % 50 == 0 else &quot;OK&quot;) for i in range(5000)]
    model.insert_batch(rows)
    app.processEvents()
    t_ready = time.perf_counter()
    data_paint = ProbeTable.paints[-1] if len(ProbeTable.paints) &gt; 1 else t_ready
    result = {
        &quot;import&quot;: (t_import - t0) * 1000,
        &quot;app&quot;: (t_app - t_import) * 1000,
        &quot;build&quot;: (t_build - t_app) * 1000,
        &quot;first_paint&quot;: (t_first_paint - t_build) * 1000,
        &quot;load_5000&quot;: (t_ready - t_first_paint) * 1000,
        &quot;data_paint&quot;: (data_paint - t_first_paint) * 1000,
        &quot;total_to_ready&quot;: (t_ready - t0) * 1000,
    }
    print(&quot;SAMPLE &quot; + json.dumps(result))
    window.close()


def lag_experiment(app):
    from PySide6.QtCore import QEventLoop, QTimer, Qt

    def measure(work, window_ms=650):
        gaps = []
        last = [time.perf_counter()]

        def tick():
            now = time.perf_counter()
            gaps.append((now - last[0]) * 1000)
            last[0] = now

        timer = QTimer()
        timer.setTimerType(Qt.PreciseTimer)
        timer.setInterval(5)
        timer.timeout.connect(tick)
        timer.start()
        loop = QEventLoop()
        QTimer.singleShot(60, work)
        QTimer.singleShot(window_ms, loop.quit)
        loop.exec()
        timer.stop()
        steady = gaps[4:]
        missed = sum(g &gt; 16.7 for g in steady)
        return max(steady), sorted(steady)[int(len(steady) * 0.95)], missed

    def blocking_one():
        busy(60)

    chunks = [10] * 6

    def sliced():
        busy(chunks.pop())
        if chunks:
            QTimer.singleShot(1, sliced)

    m1, p1, miss1 = measure(blocking_one)
    m2, p2, miss2 = measure(sliced)
    print(f&quot;lag 60ms blocking:  max_gap={m1:.1f} ms  p95={p1:.1f} ms  frames&gt;16.7ms={miss1}&quot;)
    print(f&quot;lag 6x10ms sliced:  max_gap={m2:.1f} ms  p95={p2:.1f} ms  frames&gt;16.7ms={miss2}&quot;)


def main():
    if &quot;--sample&quot; in sys.argv:
        startup_sample()
        return
    samples = []
    for _ in range(RUNS):
        out = subprocess.check_output(
            [sys.executable, __file__, &quot;--sample&quot;], text=True, stderr=subprocess.DEVNULL, timeout=60
        )
        for line in out.splitlines():
            if line.startswith(&quot;SAMPLE &quot;):
                samples.append(json.loads(line[7:]))

    keys = [&quot;import&quot;, &quot;app&quot;, &quot;build&quot;, &quot;first_paint&quot;, &quot;load_5000&quot;, &quot;data_paint&quot;, &quot;total_to_ready&quot;]
    print(f&quot;startup budget, offscreen, median of {len(samples)} fresh processes (ms):&quot;)
    for key in keys:
        vals = sorted(s[key] for s in samples)
        print(f&quot;  {key:&lt;16s} median={statistics.median(vals):7.1f}  min={vals[0]:6.1f}  max={vals[-1]:6.1f}&quot;)

    from PySide6.QtWidgets import QApplication

    app = QApplication(sys.argv)
    lag_experiment(app)


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下。offscreen 下没有 GPU、窗口合成与真实字体，所以启动只有约 84 ms，其中导入 PySide6 占 75.1 ms，构建与首绘各约 1–2 ms，加载 5,000 行并处理事件 2.6 ms；这些数字只说明“在这台机器上，启动账本的逻辑与分阶段测量成立”，绝不代表现场 4K 屏的启动。卡顿实验更有参考价值：一次 60 ms 的同步阻塞让心跳最大间隔达到 60.1 ms，有 1 次超过 16.7 ms；拆成 6 段 10 ms 后最大间隔降到 12.1 ms、没有超过 16.7 ms 的帧——已占一帧预算的七成多，加上真实绘制与输入后余量有限，生产上宜按 6–8 ms 切。</p><pre><code>
startup budget, offscreen, median of 7 fresh processes (ms):
  import           median=   75.1  min=  73.0  max=  82.5
  app              median=    4.2  min=   3.6  max=   5.0
  build            median=    1.3  min=   1.2  max=   1.3
  first_paint      median=    1.5  min=   1.4  max=   1.5
  load_5000        median=    2.6  min=   2.4  max=   2.8
  data_paint       median=    2.6  min=   2.4  max=   2.8
  total_to_ready   median=   84.3  min=  82.3  max=  92.4
lag 60ms blocking:  max_gap=60.1 ms  p95=5.2 ms  frames&gt;16.7ms=1
lag 6x10ms sliced:  max_gap=12.1 ms  p95=5.5 ms  frames&gt;16.7ms=0
</code></pre><p>验证方式：把阻塞从 60 ms 改成 120 ms，确认最大间隔与超帧数同比上升；把切片改成 4 段 15 ms，确认最大间隔随之上升；把心跳间隔改成 20 ms，确认测得的“最大间隔”不再能反映 16.7 ms 级别的掉帧；把 5,000 行改成 50,000 行，观察加载与首次数据显示的耗时变化。Demo 用 <code>paintEvent</code> 首次记录作为首次绘制点，<code>data_paint</code> 是数据加载后最后一次绘制时间；实际窗口的“可交互”还应加上输入探测，不能只看绘制时间戳。</p><p>Demo 的边界：子进程计时从函数入口开始，不包含进程创建与加载器时间；<code>QApplication</code> 是进程级单例，所以每个样本必须新起进程；offscreen 的 <code>paintEvent</code> 不代表真实 GPU 提交。真实项目要补上外部启动时间、参考机冷/热缓存、真实显示器帧日志与 WPA/Profiler 时间线，才能把 Demo 的方法变成验收结论。</p><h2 id="失效反例-只测-窗口出现-漏掉了-可以操作" tabindex="-1">失效反例：只测“窗口出现”，漏掉了“可以操作” <a class="header-anchor" href="#失效反例-只测-窗口出现-漏掉了-可以操作" aria-label="Permalink to &quot;失效反例：只测“窗口出现”，漏掉了“可以操作”&quot;">​</a></h2><p><strong>现象</strong>：团队把“启动时间”定义为窗口出现的时间，优化到 1.1 秒就宣布达标；用户仍抱怨“打开后要等好几秒才能点”。现场录屏显示窗口确实很快出现，但标题栏无响应、菜单点不开、表格一直空白，约 7.9 秒后才恢复。另一个误判是开发机用热启动、100% 缩放测出 1.1 秒，现场 4K、150% 缩放、冷启动是 9 秒。</p><p><strong>根因</strong>：验收指标定义在错误的时间点。窗口构造里同步查 30 天历史、枚举串口、加载大图；<code>show()</code> 后事件循环又被数据解析与表格刷新占住，窗口虽然“出现”了，但输入与重绘都被阻塞。开发机测量又没有控制缓存状态、分辨率与缩放，导致指标不可迁移。把“首帧出现”当成“可交互”，等于用最容易达成的数字掩盖最影响体验的部分。</p><p><strong>验证</strong>：把 <code>data_ready</code>、<code>first_paint</code> 与“事件循环最大间隔小于阈值”三个时间戳都打出来，按同一参考机冷启动跑 5 次；用自动化脚本在窗口出现后立即点击菜单/快捷键，测量输入到响应的时间；用 WPA 或 Qt Creator Profiler 看主线程在 1.1–7.9 秒之间到底在做什么。把“窗口出现”与“可交互”两个指标分开上报，通常一眼就能看到差距。</p><p><strong>对策</strong>：定义两个验收目标——首屏可呈现与可交互，后者包含关键数据可见、输入可响应、事件循环心跳恢复；把首屏不需要的 I/O 与页面移出关键路径；用批量更新与分页替代全量填充；在参考机上按冷启动、4K/150% 缩放、无缓存与真实显示器验收。每次优化只改变一个变量，记录前后 P50/P95 与长尾帧，避免“感觉快了”。</p><div class="callout key"><div class="callout-title">先定义完成，再谈优化</div><p>“启动完成”是主界面可交互、关键数据可见、事件循环能及时处理输入；“流畅”是帧预算与心跳间隔在目标机器上可重复地守住。没有这两条定义，删掉一张图片、合并一段 QSS 都能叫“优化”，但用户体感可能完全不变。</p></div><h2 id="性能门禁与回归" tabindex="-1">性能门禁与回归 <a class="header-anchor" href="#性能门禁与回归" aria-label="Permalink to &quot;性能门禁与回归&quot;">​</a></h2><p>性能要进 CI（Continuous Integration，持续集成），先要可重复。做法是固定一台（或同一规格的）参考机，固定电源模式、分辨率、缩放、显卡驱动与系统版本；每次测同一构建配置，冷启动用清理缓存的脚本或重启后的首次启动，热启动用预热后的多次中位数。每个指标重复至少 5 次，报中位数与 P95，而不是最好的那一次；测启动时确保没有并发构建或杀毒扫描在抢资源。对波动大的指标，设“相对基线回退阈值”与“绝对上限”两条线，避免机器升级导致全员误报。</p><p>门禁要覆盖用户路径而不只是微基准。启动到可交互、首次点击响应、大表格加载、切换筛选、连续滚动 30 秒、最小化再恢复、退出时间，这些比“空窗口启动”更能代表体验。若使用自动化 GUI 测试，可把响应时间与心跳结果作为测试附件；在真实显示环境跑“渲染/帧”检查，在 offscreen 跑“事件循环/模型”检查，二者结果分开存储。优化 PR（Pull Request）要附前后对比与测量方法；没有复测数据的“性能优化”不收。</p><div class="table-wrap"><table class="data"><caption>表 4 · 性能门禁指标示例（条件：固定参考机与构建配置；阈值为示例，需按产品设定并定期校准）</caption><thead><tr><th>指标</th><th>示例判据</th><th>测量条件</th><th>门禁方式</th></tr></thead><tbody><tr><td>冷启动可交互</td><td>P95 ≤ 2.5 s，且不高于基线 110%</td><td>参考机重启后首次、4K/150%</td><td>发布候选必跑；超标阻断标签</td></tr><tr><td>窗口出现到可交互</td><td>≤ 1.0 s</td><td>同上，含数据与输入探测</td><td>看板趋势，连续两次超标告警</td></tr><tr><td>事件循环最大间隔</td><td>交互操作期间 &lt; 100 ms</td><td>5 ms 心跳 + 操作脚本</td><td>自动测试附件；回归时对比</td></tr><tr><td>帧耗时 P95</td><td>60 Hz 场景 ≤ 16.7 ms 的帧占比 ≥ 95%</td><td>真实显示 + 帧日志</td><td>夜间跑；渲染相关 PR 必测</td></tr><tr><td>关键操作响应</td><td>筛选/切换 ≤ 200 ms</td><td>自动化点击 + 时间戳</td><td>主干回归；超标查代理与模型</td></tr><tr><td>内存与句柄</td><td>30 分钟稳跑 RSS 平台期</td><td>长稳脚本 + 采样</td><td>夜间任务；持续增长告警</td></tr></tbody></table></div><h2 id="调优检查清单" tabindex="-1">调优检查清单 <a class="header-anchor" href="#调优检查清单" aria-label="Permalink to &quot;调优检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先定指标</strong>：写清“启动完成”和“流畅”的定义、目标硬件、冷/热启动与样本量，避免只量窗口出现。</li><li><strong>分阶段打点</strong>：用单调时钟记录进程加载、<code>QApplication</code>、窗口构建、首绘、数据就绪与可交互。</li><li><strong>看事件循环</strong>：心跳定时器 + 操作脚本测最大间隔；必要时结合 QML Profiler、WPA、GammaRay 与帧日志。</li><li><strong>关键路径瘦身</strong>：首屏不查大库、不枚举慢设备、不加载大图与大 QSS；非关键路径延后并异步。</li><li><strong>切片与合并</strong>：单块工作 ≤ 8 ms；按帧/时间窗合并模型通知；把 I/O 与解析移到后台。</li><li><strong>绘制与布局</strong>：减少重绘范围、overdraw、嵌套布局与重复 QSS polish；缓存不变量。</li><li><strong>真实环境复测</strong>：参考机冷启动、4K/高缩放、真实显示器与显卡；offscreen 结果不替代现场结论。</li><li><strong>回归门禁</strong>：每个优化 PR 附前后数据；设绝对预算与相对基线，避免“只有最好的一次”。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/04-data/performance-profiling.html">性能分析与火焰图</a>：采样、插桩与火焰图读法，和本文的预算视角互补。</li><li><a href="/host/07-modern/qt-model-threading.html">模型/视图与后台线程</a>：批量更新与事件循环延迟的来源。</li><li><a href="/host/02-ui/custom-widget-painting.html">自定义控件绘制</a>：<code>paintEvent</code> 的成本与优化边界。</li><li><a href="/host/07-modern/observability-testing.html">可观测性与发布门禁</a>：把性能指标变成可持续的门禁。</li><li><a href="/host/07-modern/index.html">现代架构与框架</a>：本页所在章节的阅读顺序。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>Qt Group, <em>QElapsedTimer Class</em>（官方文档，A）：单调时钟、<code>start</code>/<code>elapsed</code>/<code>nsecsElapsed</code> 的语义与分辨率限制。 <a href="https://doc.qt.io/qt-6/qelapsedtimer.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QTimer Class</em>（官方文档，A）：定时器精度、<code>Qt::PreciseTimer</code> 与事件循环关系。 <a href="https://doc.qt.io/qt-6/qtimer.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QCoreApplication Class</em>（官方文档，A）：事件循环、<code>processEvents</code> 与重入注意事项。 <a href="https://doc.qt.io/qt-6/qcoreapplication.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QQuickWindow Class</em>（官方文档，A）：<code>frameSwapped</code> 等帧生命周期信号与场景图渲染说明。 <a href="https://doc.qt.io/qt-6/qquickwindow.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>Qt Creator Manual</em>（官方文档，A）：QML Profiler、性能分析与调试工具的用法；具体菜单与功能以所用 Qt Creator 版本为准。 <a href="https://doc.qt.io/qtcreator/" target="_blank" rel="noopener">doc.qt.io</a></li><li>Microsoft Learn, <em>Windows Performance Analyzer</em>（官方文档，A）：ETW 采集、CPU/线程时间线与启动分析。 <a href="https://learn.microsoft.com/windows-hardware/test/wpt/windows-performance-analyzer" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>KDAB, <em>GammaRay</em>（第三方工具文档，C）：Qt 对象树、事件循环与渲染相关检查工具；具体支持以版本为准。 <a href="https://www.kdab.com/software-technologies/developer-tools/gammaray/" target="_blank" rel="noopener">kdab.com</a></li><li>工程经验与本次可复算 Demo（D）：9 秒启动与 1.1 秒“窗口出现”为匿名化项目复盘；Demo 的 75.1 ms 导入、84.3 ms 总计、60.1 ms 阻塞与 12.1 ms 切片后最大间隔等为本机 offscreen 2026-12-24 的一次运行，不是真实 4K 环境或行业基准。</li></ol><p>截至 2026-12，Qt 与 Qt Creator 的 API、工具与统计口径以所用版本官方文档为准；不同 GPU、驱动、DPI（每英寸点数，dots per inch）、系统电源策略与杀软环境会显著改变结果，本文数字与预算仅为示例，验收必须在目标参考机上复测，并以官方文档为准。offscreen Demo 不包含真实合成与帧提交，不能替代现场性能结论。</p>`,49)])])}const h=e(a,[["render",r]]);export{u as __pageData,h as default};
