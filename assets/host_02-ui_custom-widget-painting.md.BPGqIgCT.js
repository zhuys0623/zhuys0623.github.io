import{_ as n,o as r,c as a,a6 as i,j as t,a as o}from"./chunks/framework.CQJJZeXE.js";const v=JSON.parse('{"title":"自定义控件与 QPainter：坐标、重绘边界与每帧预算","description":"从一台无独显工控机上自绘面板吃掉 38% CPU 的现场讲起，拆开 QWidget 的 backing store、update 与 repaint 的合并语义、脏区裁剪、坐标变换与半像素对齐、缓存分层与命中测试，给出可复算的填充率、脏区收益与分配成本，以及自绘控件的验证与故障注入方法。","frontmatter":{"title":"自定义控件与 QPainter：坐标、重绘边界与每帧预算","description":"从一台无独显工控机上自绘面板吃掉 38% CPU 的现场讲起，拆开 QWidget 的 backing store、update 与 repaint 的合并语义、脏区裁剪、坐标变换与半像素对齐、缓存分层与命中测试，给出可复算的填充率、脏区收益与分配成本，以及自绘控件的验证与故障注入方法。","outline":[2,3]},"headers":[],"relativePath":"host/02-ui/custom-widget-painting.md","filePath":"host/02-ui/custom-widget-painting.md","lastUpdated":1796206704000}'),l={name:"host/02-ui/custom-widget-painting.md"};function d(s,e,p,c,h,u){return r(),a("div",null,[...e[0]||(e[0]=[i(`<header class="doc-head"><div class="eyebrow">上位机 · 02 界面与可视化 · 自定义绘制</div><h1>自定义控件与 QPainter：坐标、重绘边界与每帧预算</h1><p class="doc-lead"> 自绘控件的性能问题几乎都不是“QPainter 慢”，而是“每帧重画了整个窗口”“每帧重建了本可缓存的路径”“脏区给成了全窗口”。 本页把 QWidget 的绘制链路拆成状态、脏区、坐标、缓存四件事，说明 backing store 与 update 合并的真实语义， 给出填充率与分配成本的数量级，并用一个 16 个自绘面板把 CPU 从 38% 降到 6% 的案例说明取舍顺序。 读完应当能判断：这个控件该自绘、该用场景图，还是该换一种数据组织方式。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-UI-PAINT</span><span class="chip">维度：绘制 / 脏区 / 交互</span><span class="chip tone-brand">适用：Qt5.12+ 与 Qt6 QWidgets 自绘控件</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-11-30</span></div></header><h2 id="一、工程现场-16-个自绘面板把工控机吃到-38" tabindex="-1">一、工程现场：16 个自绘面板把工控机吃到 38% <a class="header-anchor" href="#一、工程现场-16-个自绘面板把工控机吃到-38" aria-label="Permalink to &quot;一、工程现场：16 个自绘面板把工控机吃到 38%&quot;">​</a></h2><p> 某半导体测试机台的上位机有一块实时状态区：8 个通道的液位条、8 个通道的温度环，全部是自绘控件，数据以 20 Hz 更新。 研发阶段在带独显的机器上开发，任务管理器显示 CPU 12%，没人深究。设备装到产线后用的是无独显的工控机， 同样的程序 CPU 常驻 38%，鼠标划过状态区时整机响应延迟 200–400 ms，操作员反馈“按钮要按两下才生效”。 更奇怪的是，把数据刷新频率从 20 Hz 降到 5 Hz，CPU 只降到 31%，说明大头不在数据量，而在每次绘制本身。 </p><p> 用 Qt Creator 的性能分析器抓了一次，绘制栈里最重的三件事依次是：每帧对整个控件矩形做抗锯齿圆角填充、 每帧重建液位条的渐变与路径、以及每次 update() 都不带矩形参数。前两项是“每帧做了本可缓存的工作”， 第三项是“让 Qt 每帧重画整个 1920×1080 窗口里的所有面板”。三项叠加，才把一块本来很轻的界面拖成 38%。 </p><pre><code>现场换算（工控机 1920×1080，16 个自绘控件，每个 360×220 逻辑像素）：
  单控件面积 = 360 × 220 = 79 200 px
  16 个控件合计 = 1 267 200 px
  32 bpp 下单帧写入量 = 1 267 200 × 4 B = 5.07 MB
  20 fps 时 = 5.07 MB × 20 = 101 MB/s 的像素写入
  若开启抗锯齿，圆角与斜线边缘按 2–4 倍采样估算：
    有效填充成本 ≈ 101 × 2.5 = 253 MB/s
  每帧还重建 8 条线性渐变 + 16 个 QPainterPath：
    单条渐变对象构造约 1–2 µs，路径 200 段约 5–10 µs
    → (8 × 1.5 + 16 × 7) µs ≈ 124 µs/帧 → 20 fps 只占 2.5 ms/s，不是主因
  真正的差别在脏区：
    全窗口 update() → 每帧 1920×1080 = 2 073 600 px
    正确脏区（只有数值变化的两个控件）→ 2 × 79 200 = 158 400 px
    面积比 = 13.1 倍；若再按“变化的那一条液位”裁剪，可到 26 倍
  结论：先修脏区，再修缓存，最后才谈抗锯齿开关</code></pre><p> 这张换算表说明一个常被跳过的顺序：自绘优化的第一优先级永远是“少画”，第二是“少算”，第三才是“算得快”。 抗锯齿、渐变、路径复杂度都排在后面。把顺序倒过来，常见的结局是花两天调渲染参数，CPU 只从 38% 降到 35%。 </p><h2 id="二、直觉模型-paintevent-是纯翻译-不是状态机" tabindex="-1">二、直觉模型：paintEvent 是纯翻译，不是状态机 <a class="header-anchor" href="#二、直觉模型-paintevent-是纯翻译-不是状态机" aria-label="Permalink to &quot;二、直觉模型：paintEvent 是纯翻译，不是状态机&quot;">​</a></h2><p> 把 paintEvent 想成一台印刷机：它接收“当前状态 + 这次要印的区域”，输出像素。它不保存状态，不负责调度， 也不应该在这里修改控件属性。所有需要跨帧保留的东西——路径、渐变、字形、背景——都应该在别处准备好， paintEvent 只做“把准备好的东西贴到指定区域”。 </p><p> 第二个心智模型是脏区。屏幕上真正变化的区域通常只占窗口的百分之几，但 update() 不带参数时， Qt 会认为整个控件都脏了。脏区越小，裁剪掉的工作越多；而脏区的来源应该是“数据变化的那一部分”， 不是“控件整体”。这也是为什么实时曲线的优化总是从“只重绘新数据覆盖的列”开始，而不是从“换更快的绘图库”开始。 </p><p> 第三个模型是坐标。paintEvent 里的坐标是逻辑坐标，QPainter 会把它们映射到设备像素； 一条 1 逻辑像素的线在 DPR=2 的屏上占 2 个设备像素，在 DPR=1.5 的屏上落在一个半设备像素上， 抗锯齿会把它摊成 2 px 灰边。想让线条锐利，要么按 DPR 换算线宽，要么把坐标对齐到设备像素网格。 “画得对但看着糊”几乎都能在这条映射上找到原因。 </p>`,10),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 760 320",role:"img","aria-label":"QWidget 绘制链路示意：状态变化触发 update 并合并脏区，paintEvent 在 backing store 上绘制，再合成上屏；全窗口重绘 207 万像素与脏区 15.8 万像素相差约 13 倍"},[t("defs",null,[t("marker",{id:"paint-arrow",viewBox:"0 0 10 10",refX:"9",refY:"5",markerWidth:"6",markerHeight:"6",orient:"auto-start-reverse"},[t("path",{d:"M0 0 L10 5 L0 10 z",fill:"currentColor"})])]),t("defs",null,[t("marker",{id:"paint-arrow",markerWidth:"8",markerHeight:"8",refX:"6",refY:"3",orient:"auto"},[t("path",{d:"M0,0 L6,3 L0,6 Z",fill:"currentColor"})])]),t("text",{x:"20",y:"24","font-size":"13","font-weight":"600",fill:"currentColor"},"一次自绘刷新的路径：脏区决定成本"),t("rect",{x:"20",y:"48",width:"124",height:"62",fill:"currentColor","fill-opacity":"0.05",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"32",y:"70","font-size":"11","font-weight":"600",fill:"currentColor"},"数据/状态变化"),t("text",{x:"32",y:"90","font-size":"10",fill:"currentColor"},"值、悬停、选中"),t("path",{d:"M144 79 H176",stroke:"currentColor","stroke-width":"1.4","marker-end":"url(#paint-arrow)"}),t("rect",{x:"180",y:"48",width:"140",height:"62",fill:"currentColor","fill-opacity":"0.05",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"192",y:"70","font-size":"11","font-weight":"600",fill:"currentColor"},"update(rect)"),t("text",{x:"192",y:"90","font-size":"10",fill:"currentColor"},"异步，可合并"),t("path",{d:"M320 79 H352",stroke:"currentColor","stroke-width":"1.4","marker-end":"url(#paint-arrow)"}),t("rect",{x:"356",y:"48",width:"140",height:"62",fill:"currentColor","fill-opacity":"0.05",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"368",y:"70","font-size":"11","font-weight":"600",fill:"currentColor"},"事件队列合并"),t("text",{x:"368",y:"90","font-size":"10",fill:"currentColor"},"多次 update 并成一次"),t("path",{d:"M496 79 H528",stroke:"currentColor","stroke-width":"1.4","marker-end":"url(#paint-arrow)"}),t("rect",{x:"532",y:"48",width:"96",height:"62",fill:"currentColor","fill-opacity":"0.05",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"544",y:"70","font-size":"11","font-weight":"600",fill:"currentColor"},"paintEvent"),t("text",{x:"544",y:"90","font-size":"10",fill:"currentColor"},"只画 region 内"),t("path",{d:"M628 79 H660",stroke:"currentColor","stroke-width":"1.4","marker-end":"url(#paint-arrow)"}),t("rect",{x:"664",y:"48",width:"76",height:"62",fill:"currentColor","fill-opacity":"0.05",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"674",y:"70","font-size":"11","font-weight":"600",fill:"currentColor"},"backing store"),t("text",{x:"674",y:"90","font-size":"10",fill:"currentColor"},"合成上屏"),t("text",{x:"20",y:"146","font-size":"11","font-weight":"600",fill:"currentColor"},"两种脏区的成本对比（1920×1080 窗口，16 个 360×220 面板）"),t("rect",{x:"20",y:"160",width:"700",height:"20",fill:"currentColor","fill-opacity":"0.18",stroke:"currentColor","stroke-width":"1"}),t("text",{x:"28",y:"175","font-size":"10",fill:"currentColor"},"全窗口 update()：2 073 600 px，所有面板重画"),t("rect",{x:"20",y:"192",width:"54",height:"20",fill:"currentColor","fill-opacity":"0.35",stroke:"currentColor","stroke-width":"1"}),t("text",{x:"84",y:"207","font-size":"10",fill:"currentColor"},"正确脏区：2 个面板 = 158 400 px（面积比 13.1 倍）"),t("rect",{x:"20",y:"224",width:"26",height:"20",fill:"currentColor","fill-opacity":"0.55",stroke:"currentColor","stroke-width":"1"}),t("text",{x:"56",y:"239","font-size":"10",fill:"currentColor"},"按变化条裁剪：约 79 200 px（面积比 26 倍）"),t("text",{x:"20",y:"272","font-size":"11",fill:"currentColor"},"t_frame ≈ A_dirty × bpp × (1 + k_aa + k_grad) / R_fill"),t("text",{x:"20",y:"292","font-size":"11",fill:"currentColor"},"A_dirty = 脏区面积；bpp = 4 B；R_fill ≈ 0.5–2 GB/s（软件光栅单核经验量级）"),t("text",{x:"20",y:"310","font-size":"10",fill:"currentColor"},"同一块窗口，脏区从 2.07 M px 降到 0.16 M px，绘制预算直接多出 13 倍余量")]),t("figcaption",null,"图 1：QWidget 的绘制链路与脏区成本。update() 是异步的，多次调用会被事件循环合并；paintEvent 收到的 QPaintEvent 带有 region，QPainter 默认已被裁剪到该区域。真正决定每帧成本的是 region 面积，而不是控件里画了多少东西——画在 region 外的内容会被裁掉，但路径构造与渐变计算仍可能白做。")],-1),t("h2",{id:"三、原理-backing-store、合并语义与坐标变换",tabindex:"-1"},[o("三、原理：backing store、合并语义与坐标变换 "),t("a",{class:"header-anchor",href:"#三、原理-backing-store、合并语义与坐标变换","aria-label":'Permalink to "三、原理：backing store、合并语义与坐标变换"'},"​")],-1),t("p",null," QWidget 的绘制不是直接写屏幕。每个顶层窗口有一块 backing store（后备存储），子控件的绘制都发生在这块缓冲上， 再由窗口系统合成上屏。这意味着两件事：第一，QWidget 默认已经是双缓冲的，不需要自己在 paintEvent 里再开一层 QPixmap 来防闪烁；第二，backing store 的尺寸按设备像素分配，DPR 越大，内存与填充成本越高。 QOpenGLWidget 是例外，它有自己的 FBO 与合成路径，和 QWidget 的 backing store 不是同一套机制。 ",-1),t("p",null," update() 与 repaint() 的区别是合并语义。update() 把矩形并入控件的脏区，向事件循环投递一个 UpdateRequest， 多次调用在同一个事件循环轮次里会合并成一次 paintEvent，region 是各次矩形的并集； repaint() 则立即同步触发绘制，不经过合并队列。实践中的规则很简单：数据变化用 update(rect)， 绝不要用 repaint()，更不要在 paintEvent 里调用 update() 或 repaint()，那会形成自激循环， 表现为界面卡死但 CPU 不高（事件被反复排队）。 ",-1),t("p",null," paintEvent 拿到的 QPaintEvent 提供两个信息：rect() 是脏区的包围盒，region() 是精确的 QRegion。 QPainter 在进入 paintEvent 前已经被设置好裁剪，落在 region 外的绘制会被丢弃，但构造路径、 计算渐变、遍历数据的 CPU 成本仍然发生。所以“按 region 提前跳过不可见条目”是有意义的优化： 对一条有 5000 个数据点的曲线，先用 region 与数据点的 x 区间求交，只遍历可见段， 比让 QPainter 裁剪掉 90% 的线段要快得多。 ",-1),t("p",null," 坐标变换分三层：world transform 由 translate/scale/rotate 设置，影响逻辑坐标到窗口坐标的映射； window/viewport 是逻辑窗口与设备视口的矩形映射；device transform 把窗口坐标映射到设备像素， 高 DPI 缩放就发生在这一层。日常自绘只需要关心前两层，但涉及 1 px 线、图标对齐、缓存位图时， 必须知道 device transform 里有 DPR。QPainter 的 save()/restore() 保存的是完整状态栈， 漏掉 restore 会在调试输出里留下“Painter ended with N saved states”的警告， 更隐蔽的后果是后续绘制继承了错误的变换或裁剪。 ",-1),t("p",null," 锐利线条的规则可以记成两条：整数宽度的 pen（1、3、5）画在整数坐标上时，边缘恰好落在像素边界， 看起来会偏 1 px，把坐标加 0.5 让线心落在像素中心即可；偶数宽度的 pen 则画在整数坐标上刚好。 在 DPR=1.5 的环境里，1 逻辑像素的线无论如何都对不齐设备像素，要么把线宽改成 1/DPR（即 0.667）， 以设备像素为单位思考；要么接受两像素灰边。要求严格锐利的界面（示波器栅格、对齐辅助线） 应该把线宽与坐标都换算到设备像素再画。 ",-1),t("p",null," 缓存是第二层优化，按“变化频率”分层最有效。背景（边框、刻度、静态文字）只在 resize、DPR 变化、 主题切换时重建；数据层（液位、曲线）在数据变化时重画；交互层（悬停高亮、十字光标）在鼠标移动时重画。 三层里只有交互层是每帧级频率，其余都可以缓存。缓存对象必须是 QPixmap（不是 QImage，避免每次绘制时的格式转换）， 并且要设置 devicePixelRatio，否则在高 DPI 下会被当成低分辨率图放大。 ",-1),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 740 330",role:"img","aria-label":"自绘控件缓存分层示意：背景层只在尺寸或 DPR 变化时重建，数据层在数值变化时重画，交互层随鼠标移动每帧更新；右侧时间轴显示多数帧只更新交互层"},[t("text",{x:"18",y:"24","font-size":"13","font-weight":"600",fill:"currentColor"},"按变化频率分层缓存，而不是每帧从零画"),t("rect",{x:"18",y:"44",width:"440",height:"52",fill:"currentColor","fill-opacity":"0.06",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"30",y:"66","font-size":"11","font-weight":"600",fill:"currentColor"},"背景层：边框、刻度、单位、静态文字"),t("text",{x:"30",y:"86","font-size":"10",fill:"currentColor"},"触发：resize、DPR 变化、主题/语言切换 → 重建整张 QPixmap"),t("rect",{x:"18",y:"106",width:"440",height:"52",fill:"currentColor","fill-opacity":"0.1",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"30",y:"128","font-size":"11","font-weight":"600",fill:"currentColor"},"数据层：液位条、曲线、数值块"),t("text",{x:"30",y:"148","font-size":"10",fill:"currentColor"},"触发：采样值变化（20 Hz）→ 只重画变化条目的包围盒"),t("rect",{x:"18",y:"168",width:"440",height:"52",fill:"currentColor","fill-opacity":"0.16",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"30",y:"190","font-size":"11","font-weight":"600",fill:"currentColor"},"交互层：悬停高亮、十字光标、提示框"),t("text",{x:"30",y:"210","font-size":"10",fill:"currentColor"},"触发：鼠标移动、焦点变化 → 面积小，可以每帧重画"),t("text",{x:"18",y:"248","font-size":"11","font-weight":"600",fill:"currentColor"},"合成顺序与成本"),t("text",{x:"18",y:"270","font-size":"11",fill:"currentColor"},"每帧：先 bitBlt 背景缓存（一次大块拷贝），再画数据层，最后画交互层"),t("text",{x:"18",y:"290","font-size":"11",fill:"currentColor"},"背景缓存的代价：360×220×4 B = 316.8 KB/控件，16 个约 5.1 MB，可接受"),t("text",{x:"18",y:"310","font-size":"11",fill:"currentColor"},"若背景层每帧重建：抗锯齿圆角 + 12 条刻度文字，单控件约 0.8–2 ms，16 个就吃掉 13–32 ms/帧"),t("rect",{x:"486",y:"44",width:"236",height:"176",fill:"none",stroke:"currentColor","stroke-width":"1","stroke-opacity":"0.5"}),t("text",{x:"498",y:"64","font-size":"11","font-weight":"600",fill:"currentColor"},"时间轴（20 fps，每帧 50 ms）"),t("path",{d:"M498 84 H708",stroke:"currentColor","stroke-width":"1.2","marker-end":"url(#paint-arrow)"}),t("rect",{x:"498",y:"92",width:"18",height:"18",fill:"currentColor","fill-opacity":"0.5"}),t("rect",{x:"520",y:"92",width:"18",height:"18",fill:"currentColor","fill-opacity":"0.16"}),t("rect",{x:"542",y:"92",width:"18",height:"18",fill:"currentColor","fill-opacity":"0.16"}),t("rect",{x:"564",y:"92",width:"18",height:"18",fill:"currentColor","fill-opacity":"0.5"}),t("text",{x:"498",y:"132","font-size":"10",fill:"currentColor"},"深色 = 背景重建（很少发生）"),t("text",{x:"498",y:"152","font-size":"10",fill:"currentColor"},"浅色 = 只更新数据层与交互层"),t("text",{x:"498",y:"180","font-size":"10",fill:"currentColor"},"每帧预算 50 ms，实际使用 2–5 ms"),t("text",{x:"498",y:"200","font-size":"10",fill:"currentColor"},"留出的余量给通信与日志线程")]),t("figcaption",null,"图 2：缓存分层。背景层重建一次约 0.8–2 ms（含抗锯齿与文字），数据层每帧只处理变化条目，交互层面积最小。分层的判断标准不是“代码好不好看”，而是“这一层多久变一次”：变化频率低的内容放缓存，变化频率高的内容才进 paintEvent 的每帧路径。")],-1),i(`<h2 id="四、边界-什么时候不该用-qwidget-自绘" tabindex="-1">四、边界：什么时候不该用 QWidget 自绘 <a class="header-anchor" href="#四、边界-什么时候不该用-qwidget-自绘" aria-label="Permalink to &quot;四、边界：什么时候不该用 QWidget 自绘&quot;">​</a></h2><p> 自绘的优势是像素级控制与低开销，代价是你要自己实现布局、命中测试、焦点、键盘操作与辅助功能。 第一类不该自绘的场景是“需要文本输入”的控件：输入法、光标、选区、复制粘贴、无障碍读屏，这些能力 QLineEdit/QTextEdit 已经做了十几年，自绘一个等价物通常要几千行且仍有边角 bug。确实需要在画布上编辑文字时， 用 QGraphicsTextItem 或 QML 的 TextInput，而不是在 paintEvent 里画字符。 </p><p> 第二类是图元数量大、需要缩放平移选择的场景。QWidget 自绘没有场景图、没有空间索引、没有项级事件分发， 几百个图元还能维持，几千个图元加框选、缩放、层级调整就会变成重新发明 QGraphicsView。 判断门槛可以粗略定为：图元超过 500 个、或需要按 z 序管理、或需要“点选某个图元并拖动”，就直接上场景图。 图元超过数万且要 GPU 加速时，QGraphicsView 也开始吃力，此时应评估 QML 的 scene graph 或 OpenGL 渲染。 </p><p> 第三类是需要原生外观与系统主题跟随的控件。自绘控件不会自动跟随 Windows 深色模式、高对比度主题、 系统字体变化，QStyle 帮你处理了这些。只有当你确定要自定义外观、且能承担主题适配成本时才自绘。 第四类是需要打印或导出 PDF 的视图：QPaintDevice 抽象让同一段绘制代码可以输出到 QPrinter， 但如果绘制逻辑依赖 widget 的实时尺寸、DPR、屏幕字体，导出的结果会和屏幕不一致； 这类场景要在绘制前显式设定目标设备的尺寸与 DPI。 </p><p> 还有一个反直觉的边界：数据量不大但更新极频繁的自绘控件，有时比“更新数据模型 + 普通控件”更慢。 因为每次 update 都会带来一次事件、一次裁剪、一次合成，当控件只有几十个像素时， 这些固定开销远大于绘制本身。此时应该合并更新（定时器 16–33 ms 批量刷一次），而不是追求“每次变化立刻重画”。 </p><h2 id="五、数量级-填充率、脏区收益与每帧分配" tabindex="-1">五、数量级：填充率、脏区收益与每帧分配 <a class="header-anchor" href="#五、数量级-填充率、脏区收益与每帧分配" aria-label="Permalink to &quot;五、数量级：填充率、脏区收益与每帧分配&quot;">​</a></h2><p> 软件光栅的填充率可以用“有效像素写入带宽”估算。单核 3 GHz 的机器上，整块填充（memcpy 级别） 大约 2–8 GB/s，带 alpha 混合降到 0.5–2 GB/s，抗锯齿圆角再乘 2–4 倍采样成本。 用这些量级去套，就能判断一帧的绘制在预算内还是已经超了。 </p><pre><code>一帧的绘制预算（60 fps 对应 16.7 ms，20 fps 对应 50 ms）：
  全屏 1920×1080 清屏 + 填充 = 2.07 M px × 4 B = 8.3 MB
    按 1 GB/s 有效带宽 → 8.3 ms/帧（60 fps 下只剩 8.4 ms 给所有控件）
  16 个自绘面板合计 1.27 M px → 5.07 MB → 约 5 ms/帧
  加上抗锯齿（×2.5 采样）→ 约 12.5 ms/帧 → 60 fps 已不可能，20 fps 尚可
  局部脏区（2 个面板 158 400 px）→ 0.63 MB → 0.6 ms，抗锯齿后 1.6 ms
  → 同一块界面，脏区优化把每帧成本从 12.5 ms 压到 1.6 ms，差 7.8 倍
每帧分配成本（易被忽略）：
  QPainterPath 200 段构造约 5–10 µs；QLinearGradient + QBrush 约 1–2 µs
  每帧新建 16 个路径 + 8 个渐变 ≈ 120 µs/帧 → 20 fps 只占 2.4 ms/s
  但若每个控件还 new 一个 QPixmap 做背景 → 每次分配 316.8 KB 并清零，
    16 个 × 20 fps = 101 MB/s 的额外分配与清零，CPU 与内存带宽都会被拖住
  → 缓存对象必须是成员变量，paintEvent 里不允许 new/delete
字体与文字：
  drawText 每次都要布局字形；同一段静态文字改用 QStaticText 后，
  重复绘制的成本可从几十微秒降到几微秒；动态数字则相反，QStaticText 会频繁失效</code></pre><div class="table-wrap"><table class="data"><caption>表 1：刷新入口与裁剪属性对照（条件：QWidget 自绘控件，未使用 QOpenGLWidget，DPR 为 1.0–2.0）</caption><thead><tr><th>调用/属性</th><th>语义</th><th>成本</th><th>适用条件与坑</th></tr></thead><tbody><tr><td>update()</td><td>异步，整个控件标脏，事件循环合并</td><td>最贵：脏区等于控件面积</td><td>只在控件很小或确实全变时用；大控件上等于放弃裁剪</td></tr><tr><td>update(rect)</td><td>异步，只把矩形并入脏区</td><td>按面积线性</td><td>首选；矩形应是数据变化的包围盒，不是控件矩形</td></tr><tr><td>update(QRegion)</td><td>异步，支持多个不连续区域</td><td>区域复杂度有额外成本</td><td>多个条目同时变化且分散时用；区域过于零碎时合并成包围盒更快</td></tr><tr><td>repaint()</td><td>同步立即绘制，不合并</td><td>高，且阻塞调用线程</td><td>只在必须立即看到结果时用（如打印前），事件处理中禁用</td></tr><tr><td>WA_OpaquePaintEvent</td><td>声明控件自己画满所有像素</td><td>省一次背景填充</td><td>必须保证 paintEvent 覆盖整个 rect，否则出现残影</td></tr><tr><td>WA_StaticContents</td><td>内容静态且左上对齐，允许滚动优化</td><td>滚动时省重绘</td><td>只适用于内容不随尺寸重排的控件，误用会画出错位</td></tr><tr><td>autoFillBackground</td><td>用 palette 填背景</td><td>一次全区域填充</td><td>与自绘背景缓存同时用时注意重复填充，通常应关闭</td></tr></tbody></table></div><h2 id="六、实现-一个可缓存、可命中测试、按脏区刷新" tabindex="-1">六、实现：一个可缓存、可命中测试、按脏区刷新 <a class="header-anchor" href="#六、实现-一个可缓存、可命中测试、按脏区刷新" aria-label="Permalink to &quot;六、实现：一个可缓存、可命中测试、按脏区刷新&quot;">​</a></h2><p> 下面给出一段结构化的自绘骨架。它把“数据、缓存、绘制、命中测试”分成四个成员区域， paintEvent 只做三件事：贴背景缓存、画变化的数据、画交互层。所有分配都发生在构造或尺寸变化时。 代码省略了业务细节，保留线程边界与刷新语义。 </p><pre><code>class ChannelPanel : public QWidget
{
    Q_OBJECT
public:
    explicit ChannelPanel(int channel, QWidget *parent = nullptr);
    void setLevel(qreal level);            /* 0.0–1.0，允许从采集线程投递 */
protected:
    void paintEvent(QPaintEvent *e) override;
    void resizeEvent(QResizeEvent *e) override;
    void changeEvent(QEvent *e) override;
    void mouseMoveEvent(QMouseEvent *e) override;
    void leaveEvent(QEvent *e) override;
private:
    void rebuildBackground();              /* 只在尺寸/DPR/主题变化时调用 */
    QRectF levelRect() const;              /* 液位条的几何，命中测试复用 */
    int    channelId;
    qreal  level = 0.0;
    int    hoverPart = -1;                 /* 0 无，1 条体，2 刻度区 */
    QPixmap background;                    /* 已设置 devicePixelRatio */
};</code></pre><pre><code>void ChannelPanel::setLevel(qreal v)
{
    if (qFuzzyCompare(v, level)) return;
    const QRectF before = levelRect();
    level = qBound(0.0, v, 1.0);
    const QRectF after = levelRect();
    /* 只标脏“旧液位与新液位的并集”，再并上数值文字区域 */
    QRect dirty = before.united(after).toAlignedRect().adjusted(-8, -8, 8, 8);
    dirty |= QRect(width() - 64, 8, 56, 20);       /* 数值文本区 */
    update(dirty);
}
void ChannelPanel::paintEvent(QPaintEvent *e)
{
    QPainter p(this);
    p.setClipRegion(e-&gt;region());                 /* 显式裁剪，减少意外全量绘制 */
    /* 1. 背景：一次 bitBlt，不做任何计算 */
    p.drawPixmap(0, 0, background);
    /* 2. 数据层：只画与脏区相交的部分 */
    const QRectF r = levelRect();
    if (e-&gt;region().intersects(r.toAlignedRect())) {
        QLinearGradient g(r.topLeft(), r.bottomLeft());
        g.setColorAt(0.0, QColor(0x2563eb));
        g.setColorAt(1.0, QColor(0x60a5fa));
        p.setRenderHint(QPainter::Antialiasing, false);   /* 矩形不需要抗锯齿 */
        p.fillRect(r, g);
        p.setPen(QPen(QColor(0x1e3a8a), 1));
        p.drawRect(r.adjusted(0.5, 0.5, -0.5, -0.5));       /* 半像素对齐 */
    }
    /* 3. 交互层：悬停高亮面积小，可以每帧重画 */
    if (hoverPart == 1) {
        p.setRenderHint(QPainter::Antialiasing, true);
        p.setPen(QPen(QColor(0xf59e0b), 2));
        p.drawRoundedRect(rect().adjusted(1, 1, -1, -1), 6, 6);
    }
}</code></pre><p> 命中测试不要通过“重新画一遍再判断”来实现，而是维护与绘制同源的几何。上面的 levelRect() 同时服务于 绘制与命中，保证两者不会漂移；多个条目的控件则维护一个 QVector&lt;Item&gt;，每个 Item 带 id 与 rect， 鼠标移动时先做包围盒粗筛，再对候选做精确判断。条目数量在几百以内时线性扫描就够； 上千时按 y 区间排序后二分，或建一张固定网格索引。关键是索引在数据变化时增量更新，而不是每次鼠标移动重建。 </p><pre><code>void ChannelPanel::mouseMoveEvent(QMouseEvent *e)
{
    const QPointF pos = e-&gt;position();           /* Qt6：Qt5 用 e-&gt;localPos() */
    int part = levelRect().adjusted(-4, -4, 4, 4).contains(pos) ? 1 : 0;
    if (part != hoverPart) {
        hoverPart = part;
        /* 只重画边框这一圈，不重画数据层 */
        update(rect().adjusted(0, 0, 0, 0).adjusted(-3, -3, 3, 3));
        /* 悬停提示用 tooltip 或独立浮层，避免在控件内画大块文字 */
        setToolTip(part == 1 ? tr(&quot;通道 %1：%2 %&quot;).arg(channelId).arg(level * 100, 0, &#39;f&#39;, 1)
                             : QString());
    }
    QWidget::mouseMoveEvent(e);
}
void ChannelPanel::resizeEvent(QResizeEvent *e)
{
    rebuildBackground();                          /* 尺寸变化才重建背景缓存 */
    QWidget::resizeEvent(e);
}
void ChannelPanel::changeEvent(QEvent *e)
{
    if (e-&gt;type() == QEvent::DevicePixelRatioChange ||
        e-&gt;type() == QEvent::PaletteChange ||
        e-&gt;type() == QEvent::FontChange) {
        rebuildBackground();                      /* DPR/主题/字体变化都要重建 */
    }
    QWidget::changeEvent(e);
}</code></pre><p> rebuildBackground 里有一个容易漏掉的细节：缓存 pixmap 必须按设备像素分配，并设置 devicePixelRatio。 如果按逻辑尺寸创建、不设 DPR，在 150% 屏上 Qt 会把它放大 1.5 倍，边框与文字全糊； 如果按设备尺寸创建但忘了设 DPR，Qt 会把它当逻辑尺寸，画面只显示左上角一块。 正确写法是 size() 乘 devicePixelRatioF() 取整后创建，再 setDevicePixelRatio。 </p><pre><code>void ChannelPanel::rebuildBackground()
{
    const qreal dpr = devicePixelRatioF();
    const QSize devSize = (QSizeF(size()) * dpr).toSize();
    background = QPixmap(devSize);
    background.setDevicePixelRatio(dpr);
    background.fill(Qt::transparent);
    QPainter p(&amp;background);
    p.setRenderHint(QPainter::Antialiasing, true);
    /* 圆角底板、刻度线、单位文字；这些都只在尺寸变化时执行一次 */
    const QRectF frame = QRectF(rect()).adjusted(0.5, 0.5, -0.5, -0.5);
    p.setPen(QPen(QColor(0xcbd5e1), 1));
    p.setBrush(QColor(0xf8fafc));
    p.drawRoundedRect(frame, 6, 6);
    /* 刻度：按高度等分，文字用 QStaticText 缓存布局 */
    for (int i = 0; i &lt;= 10; ++i) {
        const qreal y = frame.top() + frame.height() * i / 10.0;
        p.drawLine(QPointF(frame.left() + 4, y), QPointF(frame.left() + 10, y));
    }
}</code></pre><h2 id="七、验证-测什么、怎么注入故障" tabindex="-1">七、验证：测什么、怎么注入故障 <a class="header-anchor" href="#七、验证-测什么、怎么注入故障" aria-label="Permalink to &quot;七、验证：测什么、怎么注入故障&quot;">​</a></h2><p> 自绘控件的验证分三层。第一层是视觉正确性：在 DPR=1、1.5、2 下各抓一次图，检查边框是否 1 设备像素、 文字是否被裁、缓存位图是否模糊。抓图用 QWidget::grab() 后取 toImage()，读它的 devicePixelRatio() 与像素尺寸，确认缓存与 DPR 一致；跨屏拖动后再抓一次，检查 changeEvent 是否重建了缓存。 </p><p> 第二层是性能：在 paintEvent 首尾用 QElapsedTimer 打点，统计 p50/p95/p99，而不是只看平均值。 一个 20 fps 的界面，p99 如果超过 16 ms，说明偶发帧会拖慢事件循环，用户的感受是“偶尔卡一下”； p99 超过 50 ms 则会出现明显的掉帧与输入延迟。同时统计每秒 paintEvent 次数与平均脏区面积， 这两个数能直接暴露“update 给成了全窗口”这类问题。 </p><p> 第三层是故障注入，按成本从低到高：打开抗锯齿并放大字体到 150%，看是否超出预算； 把窗口拖到 200% 屏，看缓存是否重建；同时打开 3 个可视化面板，看帧率是否线性下降； 在数据线程里以 200 Hz 灌数据，看是否触发了 update 合并（paintEvent 次数应远小于数据条数）。 这几种注入不需要改代码，适合每次发版前跑一遍。需要更细的归因时，用 perf/Very Sleepy 抓 CPU 采样， 看热点落在 Qt 的栅格化、字体渲染还是自己的路径构造上。 </p><div class="callout tip"><div class="callout-title">一个便宜的基准</div><p> 给自绘控件加一个隐藏的“基准模式”：固定画 1000 段折线、100 个圆角矩形、50 个文字， 在启动时跑 60 帧并记录总耗时，把结果写进日志。升级 Qt、换显卡、改 DPR 策略后， 这个数字的变化能立刻告诉你绘制性能是否回退，比等现场报障早得多。 </p></div><h2 id="八、失效案例-38-到-6-的返工与三个复发点" tabindex="-1">八、失效案例：38% 到 6% 的返工与三个复发点 <a class="header-anchor" href="#八、失效案例-38-到-6-的返工与三个复发点" aria-label="Permalink to &quot;八、失效案例：38% 到 6% 的返工与三个复发点&quot;">​</a></h2><p> 回到开头的项目。失败链是：早期为了“画得好看”，每个控件的 paintEvent 都从零开始画圆角底板、刻度、渐变、 数值文字；update() 不带参数，因为“反正整个控件都要重画”；数据 20 Hz 刷新，没有合并。 三件事单独看都在“合理”范围内，叠加后每帧处理 2.07 M 像素，是必要工作量的 13 倍。 更糟的是，其中 8 个控件在 20 Hz 下各自重建渐变，虽然只占 2.5 ms/s，但每个 QLinearGradient 都触发一次 画刷构造与像素插值，属于“每帧重复计算常量”。 </p><pre><code>优化顺序与实际收益（同一台工控机，同一份数据源）：
  1. update() 改为 update(dirtyRect)：脏区从 2.07 M px 降到 0.16 M px
     CPU 38% → 17%，界面输入延迟 300 ms → 90 ms
  2. 背景层缓存为 QPixmap（含 DPR），resize 时才重建
     CPU 17% → 10%，p99 帧耗时 31 ms → 14 ms
  3. 渐变与路径改为成员变量，paintEvent 不再 new
     CPU 10% → 8%
  4. 抗锯齿只对圆角与文字开启，矩形填充关闭
     CPU 8% → 6.5%
  5. 数据刷新从 20 Hz 降到 10 Hz，并用 50 ms 定时器合并多次变化
     CPU 6.5% → 5.2%，视觉上无明显差异
  合计：38% → 5.2%，优化主体（38% → 10%）来自“少画”和“缓存”，
  渲染参数只贡献了最后的 1.3 个百分点
复发点一：页面切换后残影
  控件 A 用 WA_OpaquePaintEvent 声明“我画满所有像素”，但 paintEvent 里只在
  数据区填充，四周留白依赖父窗口背景。切换页面后旧内容残留在留白处。
  修复：要么去掉该属性，要么真的画满整个 rect。
复发点二：paintEvent 里 update() 自激
  某次重构把“数值变化时刷新”写进了 paintEvent 末尾，逻辑上等价于
  “画完再标脏”，事件循环被 UpdateRequest 塞满，界面完全无响应但 CPU 只有 15%。
  修复：状态变化只允许在 setter 里 update()，paintEvent 只读不写。
复发点三：高 DPI 下的双倍缓存
  rebuildBackground 按 size() 建 pixmap 且没设 DPR，在 200% 屏上缓存被放大 2 倍，
  看起来只是“有点糊”；后来有人为了清晰改成按 size()×2 建图，又忘了设 DPR，
  结果只显示左上角四分之一。两次都是同一个知识缺口：逻辑尺寸与设备像素没有分开。</code></pre><p> 这三个复发点的共同特征是“改一处、坏一处”，因为它们都依赖同一条隐含约定：paintEvent 只读状态、 缓存与 DPR 匹配、脏区由 setter 负责。把约定写进代码结构（paintEvent 里不出现任何 setProperty/update 调用， 缓存创建统一走一个 helper）比写在文档里有效得多。返工之后，这个团队给自绘控件加了一条编译期约束： paintEvent 里禁止出现 update、repaint、setFixedSize 三个符号，由代码评审与静态检查兜底。 </p><h2 id="九、决策表-自绘、场景图还是声明式" tabindex="-1">九、决策表：自绘、场景图还是声明式 <a class="header-anchor" href="#九、决策表-自绘、场景图还是声明式" aria-label="Permalink to &quot;九、决策表：自绘、场景图还是声明式&quot;">​</a></h2><p> 选型的判断顺序是：先看交互复杂度，再看图元数量，最后看外观定制需求。 如果只是“外观特别”，用 QSS + QProxyStyle 往往比自绘便宜；如果“数量特别多”，QGraphicsView 或 QML 更合适； 只有当“数量可控、需要像素级控制、且没有文本编辑需求”三者同时成立时，QWidget 自绘才是最优解。 </p><div class="table-wrap"><table class="data"><caption>表 2：自绘实现路线对比（条件：Qt5/Qt6 桌面端，单窗口图元规模 1–10000，需支持高 DPI）</caption><thead><tr><th>路线</th><th>适用条件</th><th>优势</th><th>代价与风险</th></tr></thead><tbody><tr><td>QWidget + paintEvent</td><td>控件数少、外观定制强、无文本编辑、无复杂选择</td><td>开销最低、与布局/QSS 共存、可直接 grab 做像素测试</td><td>命中测试、焦点、无障碍全要自己写；图元多时退化为手写场景管理</td></tr><tr><td>QGraphicsView/Scene</td><td>图元数百到数千、要缩放平移框选、需要 z 序与项级事件</td><td>成熟的坐标变换、碰撞检测、项事件与动画框架</td><td>默认光栅渲染，图元多时要注意 BSP 索引与视口裁剪；高 DPI 下要核对缓存模式</td></tr><tr><td>QQuickPaintedItem</td><td>QML 界面里嵌一块 QPainter 自绘内容</td><td>复用既有 QPainter 代码，能接入 QML 布局与动画</td><td>每帧走纹理上传，面积大时反而更贵；不建议做全屏实时波形</td></tr><tr><td>QSGGeometry / 自定义场景图节点</td><td>需要 GPU 批量绘制大量同构图元</td><td>批处理与 GPU 加速，吞吐上限最高</td><td>实现复杂、调试难、跨平台渲染差异需要实测</td></tr><tr><td>预渲染位图 + 简单贴图</td><td>外观固定、状态少（指示灯、图标按钮）</td><td>实现最简单，成本接近零</td><td>状态组合多时资源爆炸；缩放后失真，需要多倍率资源</td></tr></tbody></table></div><p> 还有一个与自绘无关但经常一起出现的决策：数据刷新频率。20 Hz 与 10 Hz 在产线监视场景下人的感受几乎没有差别， 但绘制成本差一倍。把“数据采样率”和“界面刷新率”分开，采样保持 1 kHz 甚至更高，界面按 10–20 Hz 合并刷新， 是实时监视类界面的通用做法；这属于数据层的决策，但它直接决定了绘制预算，所以应在绘制方案确定前先定下来。 </p><h2 id="十、检查清单" tabindex="-1">十、检查清单 <a class="header-anchor" href="#十、检查清单" aria-label="Permalink to &quot;十、检查清单&quot;">​</a></h2><div class="steps"><div class="step"><div class="s-title">先算预算</div><p>算出控件面积、帧率、抗锯齿系数，按 0.5–2 GB/s 的有效填充带宽估算每帧耗时；超过帧预算的一半就先改脏区，不要先调渲染参数。</p></div><div class="step"><div class="s-title">脏区最小化</div><p>所有 update 都带矩形或区域；矩形取“变化前后的并集”，不是控件矩形；统计每秒 paintEvent 次数与平均脏区面积。</p></div><div class="step"><div class="s-title">paintEvent 无副作用</div><p>paintEvent 里禁止 update/repaint/setFixedSize/new 大对象；状态修改只发生在 setter 与事件处理里；用代码评审或静态检查兜底。</p></div><div class="step"><div class="s-title">缓存分层</div><p>背景、数据、交互三层按变化频率拆分；背景缓存用 QPixmap 并按 DPR 创建；缓存失效点覆盖 resize、DPR、主题、字体变化。</p></div><div class="step"><div class="s-title">坐标与对齐</div><p>明确哪些坐标是逻辑、哪些是设备像素；1 px 线与边框做半像素对齐；DPR=1.5 时逐屏截图确认线宽与文字边缘。</p></div><div class="step"><div class="s-title">命中测试同源</div><p>绘制与命中使用同一份几何函数；维护条目索引并在数据变化时增量更新；不要用绘制反查或重画判断。</p></div><div class="step"><div class="s-title">裁剪属性审慎</div><p>WA_OpaquePaintEvent 必须真的画满；WA_StaticContents 只用于内容静态且左上对齐的控件；autoFillBackground 与自绘背景二选一。</p></div><div class="step"><div class="s-title">文字有缓存策略</div><p>静态文字用 QStaticText 或背景层；动态数字每次重排是正常的，但要避免整段富文本每帧解析。</p></div><div class="step"><div class="s-title">可观测</div><p>记录 paintEvent 的 p50/p95/p99、每秒帧数、脏区面积、缓存重建次数；异常时能导出这些计数，而不是只说“有点卡”。</p></div><div class="step"><div class="s-title">有基准与回归</div><p>内置一个固定图元规模的绘制基准，升级 Qt 或换机器后对比；DPR 与多屏组合纳入发版前回归。</p></div></div><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/02-ui/index.html">界面、交互与可视化板块</a>：五篇专题总览与阅读顺序。</li><li><a href="/host/02-ui/layout-styling.html">布局、QSS 与高 DPI</a>：DPR 映射、QSS 与自绘的边界、1 px 对齐的系统性处理。</li><li><a href="/host/02-ui/charts-visualization.html">实时曲线与数据可视化</a>：把本页的脏区与缓存策略用到大数据量曲线上。</li><li><a href="/host/02-ui/qml-quick-ui.html">QML / Qt Quick 界面</a>：场景图渲染模型与 QPainter 自绘的差异。</li><li><a href="/host/01-foundation/index.html">Qt 基础与架构</a>：事件循环与对象树，理解 update 合并的前提。</li><li><a href="/host/00-meta/standards.html">上位机写作与质量规范</a>：页面结构与来源分级约定。</li></ul><section class="sources"><h2>资料来源</h2><ol><li>Qt 官方文档（A）：QWidget 的 paintEvent、update、repaint、backing store 与 WA_OpaquePaintEvent/WA_StaticContents 属性说明；事件合并与 UpdateRequest 的语义以该文档为准。</li><li>Qt 官方文档（A）：QPainter、QPainterPath、QRegion、QLinearGradient、QStaticText 类参考，含坐标变换、裁剪、渲染提示与状态栈的说明；不同 Qt 版本的绘制后端实现有差异。</li><li>Qt 官方文档（A）：High DPI 与 devicePixelRatio 相关章节，解释逻辑坐标与设备像素的映射、QPixmap::setDevicePixelRatio 与缓存位图的倍率要求。</li><li>Qt 官方示例（B）：painter 示例、widgets/analogclock 与 Qt Creator 性能分析器文档，用于核对绘制骨架与采样方法，不含本文的性能数字。</li><li>工程实测（C/D）：文中 16 个自绘面板、38%→5.2% 的优化过程、p99 31 ms→14 ms、101 MB/s 像素写入等为项目实测与按面积/带宽的估算；填充率 0.5–2 GB/s 为软件光栅的经验量级，随 CPU、编译选项与绘制内容波动，需在目标机器上复测。</li><li>图形学与系统教材（C）：光栅化填充率、alpha 混合带宽与抗锯齿采样的通用结论；具体数值不针对某一显卡或 CPU 型号，仅作数量级参考。</li></ol><p>来源等级说明：A = 官方文档/正式标准/源码；B = 官方示例/应用笔记；C = 教材或公开实测；D = 工程经验与项目复盘。文中未标文档号的性能数字均为数量级估算，实际项目须以自身基准测试为准。</p></section>`,35)])])}const x=n(l,[["render",d]]);export{v as __pageData,x as default};
