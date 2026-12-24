import{_ as t,o,c as d,a6 as c}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"主题、深色模式与设计令牌：QSS/调色板的工程实现","description":"从深色模式上线后白色表格、看不见的选中行与切换卡顿的现场切入，讲清设计令牌、QPalette、QSS 三层关系，缓存与重绘时机，以及自定义控件避免颜色写死的做法，并给出可运行的令牌与对比度门禁 Demo。","frontmatter":{"title":"主题、深色模式与设计令牌：QSS/调色板的工程实现","description":"从深色模式上线后白色表格、看不见的选中行与切换卡顿的现场切入，讲清设计令牌、QPalette、QSS 三层关系，缓存与重绘时机，以及自定义控件避免颜色写死的做法，并给出可运行的令牌与对比度门禁 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/02-ui/themes-dark-mode.md","filePath":"host/02-ui/themes-dark-mode.md","lastUpdated":1798101588000}'),n={name:"host/02-ui/themes-dark-mode.md"};function a(r,e,l,s,i,u){return o(),d("div",null,[...e[0]||(e[0]=[c(`<header class="doc-head"><div class="eyebrow">HOST · 02 · 界面、交互与可视化</div><h1>主题、深色模式与设计令牌：QSS/调色板的工程实现</h1><p class="doc-lead">深色模式不是把背景刷成黑色：只要有一处 <code>#fff</code> 写死在 QSS 里、一个自绘控件用常量颜色画选中态，或者切换时粗暴重建整个主窗口，界面就会在“看起来能用”和“现场不可读”之间摇摆。本文从一次深色模式上线后的三类故障出发，把主题拆成设计令牌、QPalette 与 QSS 三层，讲清缓存、polish 与重绘时机，并给出令牌生成 QSS 与对比度自动门禁的 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-UI-THEME</span><span class="chip">维度：主题 / 调色板 / 绘制</span><span class="chip tone-brand">基线：Qt 6.8 LTS · QWidget</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">主题实现的三条底线</div><ul><li><strong>颜色只定义一次：</strong>所有颜色来自设计令牌；QSS、QPalette、自绘控件与图表读同一套语义名，不出现散落的十六进制常量。</li><li><strong>一套控件只用一条着色路径：</strong>同一个控件不同时被 QSS 背景与 QPalette 角色争夺；原生控件优先 QPalette，定制外观用由令牌生成的 QSS。</li><li><strong>切换是状态变更，不是重建窗口：</strong>更新调色板、替换 QSS、让缓存失效并重绘；不重建主窗口，不重新启动事件循环。</li></ul></div><h2 id="工程现场-深色模式上线后的三类故障" tabindex="-1">工程现场：深色模式上线后的三类故障 <a class="header-anchor" href="#工程现场-深色模式上线后的三类故障" aria-label="Permalink to &quot;工程现场：深色模式上线后的三类故障&quot;">​</a></h2><p>某夜间值守用的电池监控上位机，为了减少夜班眩光，产品决定支持深色模式。开发在 QSS 里加了三十多行深色样式，把主窗口和表格背景改成深灰，按钮描边改成浅色，看起来在开发机上已经“好了”。上线后第一周，现场反馈集中为三类：打开“历史数据”页，表格仍然是白的，选中的行却是深蓝底、深色字，几乎看不见；自绘的通道状态卡片在新主题下仍然画浅灰底，和周围格格不入；切换主题时窗口黑一下、白一下，随后整个界面卡顿约 1.5 秒，连续切换几次后越来越慢。</p><p>三类问题的根因并不相同。白色表格来自旧代码里一条 <code>QTableView { background: #ffffff; }</code>，它比全局调色板优先级更高；选中行不可读是因为只改了背景，没有同步 <code>selection-color</code> 与 <code>QPalette::HighlightedText</code>；自绘卡片用 <code>QColor(&quot;#e8eef4&quot;)</code> 常量绘制，根本不读主题。卡顿则来自“切换时销毁主窗口再重建”的实现：每次重建都要重新构造上百个控件与布局，旧对象还留在缓存里。现场没有一个人是“颜色没设计好”，而是<strong>颜色没有单一来源、切换没有清晰的状态边界</strong>。</p><p>把主题做成工程系统，需要先回答三个问题：颜色从哪里来（令牌）、谁来应用（QPalette 与 QSS 的分工）、什么时候生效（polish 与重绘）。</p><h2 id="三层模型-设计令牌、qpalette-与-qss" tabindex="-1">三层模型：设计令牌、QPalette 与 QSS <a class="header-anchor" href="#三层模型-设计令牌、qpalette-与-qss" aria-label="Permalink to &quot;三层模型：设计令牌、QPalette 与 QSS&quot;">​</a></h2><p>设计令牌（design token）是“有语义的颜色名”，例如 <code>color.bg.canvas</code>、<code>color.text.primary</code>、<code>color.accent.default</code>、<code>color.danger</code>、<code>color.border.default</code>；它描述用途而不是具体色值。令牌之上可以有一层原始色板（primitive），但业务代码不应引用原始色板。令牌按主题给出一组值：浅色与深色各一份。这样“换主题”只是换一份令牌表，组件代码不需要知道色值；以后做高对比度主题或客户换肤，也只是新增一份令牌。</p><p>QPalette 是 Qt 原生控件的着色机制。它按“颜色角色 × 状态组”组织：角色有 <code>Window</code>、<code>WindowText</code>、<code>Base</code>、<code>AlternateBase</code>、<code>Text</code>、<code>Button</code>、<code>ButtonText</code>、<code>Highlight</code>、<code>HighlightedText</code>、<code>Link</code>、<code>PlaceholderText</code> 等；状态组有 <code>Active</code>、<code>Inactive</code>、<code>Disabled</code>。Qt 样式（尤其是 Fusion 与原生风格）按这些角色绘制按钮、输入框、菜单、滚动条与表格。只要控件没有被 QSS 深度覆盖，改 <code>QApplication::setPalette()</code> 就能让大部分界面一起变化。QPalette 对“禁用态”的区分也在这里：同一角色在 <code>Disabled</code> 组可以给更灰的文字，避免禁用控件与可用控件难以分辨。</p><p>QSS 是 Qt 的样式表，语法接近 CSS，适合精确控制某一类控件的背景、边框、内边距、状态（<code>:hover</code>、<code>:focus</code>、<code>:disabled</code>、<code>:checked</code>）以及按动态属性选择（<code>QPushButton[severity=&quot;danger&quot;]</code>）。它的限制必须说清：QSS 不支持变量、混入或主题继承，也没有运行时热替换的“变量表”；想用令牌，必须在启动时或切换时把模板里的占位符替换成真实色值，再整体设置给 <code>qApp</code>。此外，QSS 的优先级高于调色板：一旦你给 <code>QTableView</code> 写了背景，<code>QPalette::Base</code> 就管不到它了。混用两套机制，正是“表格还是白的”这类问题的来源。</p><div class="table-wrap"><table class="data"><caption>表 1 · 设计令牌、QPalette 与 QSS 的分工（条件：Qt 6.8 QWidget 界面，支持浅色/深色）</caption><thead><tr><th>层次</th><th>负责什么</th><th>典型入口</th><th>不要用它做什么</th></tr></thead><tbody><tr><td>设计令牌</td><td>语义名与每个主题的色值；对比度与状态定义</td><td>JSON/代码常量/生成脚本</td><td>不要在业务代码里直接写十六进制颜色</td></tr><tr><td>QPalette</td><td>原生控件、对话框、菜单、禁用态的默认着色</td><td><code>QApplication::setPalette()</code>、<code>palette()</code></td><td>不要与同一控件的 QSS 背景混用；不要只改 Active 组</td></tr><tr><td>QSS（令牌生成）</td><td>特定控件的边框、圆角、内边距、选中态与动态属性样式</td><td><code>qApp-&gt;setStyleSheet()</code></td><td>不要写死颜色、不要逐控件设样式、不要用注释外的 CSS 语法</td></tr><tr><td>自绘控件</td><td>卡片、曲线、状态灯等定制绘制</td><td><code>QPainter</code> + 主题令牌或调色板角色</td><td>不要持有旧主题的 QPixmap/QColor 缓存而不刷新</td></tr><tr><td>图表与图标</td><td>系列颜色、图例、状态图标</td><td>令牌中的图表色板；<code>QIcon::Mode</code></td><td>不要只靠红绿区分状态；不要用写死的深色图标</td></tr></tbody></table></div><p>实践上建议“两套路径、清晰分工”：绝大多数标准控件由 QPalette 负责，QSS 只写不依赖调色板的装饰性规则；如果产品要求高度定制的视觉，就把 QSS 做全，并接受“原生风格退居其次”，用 Fusion 风格打底以保证跨平台一致。最忌讳的是“这个表格用 QSS 改成深色、那个对话框靠调色板、自绘卡片又读全局变量”，三条路径互不知晓，缺陷就会出现在每一条缝隙里。主题模块应暴露一个 <code>ThemeManager</code>：持有当前令牌、应用调色板、生成并设置 QSS、发出主题变化信号；其他模块只订阅它，不自行改色。</p><h2 id="令牌设计与对比度-让颜色有名字、有约束" tabindex="-1">令牌设计与对比度：让颜色有名字、有约束 <a class="header-anchor" href="#令牌设计与对比度-让颜色有名字、有约束" aria-label="Permalink to &quot;令牌设计与对比度：让颜色有名字、有约束&quot;">​</a></h2><p>令牌命名要回答“用在哪里”，而不是“是什么颜色”。建议至少分这几组：背景（<code>bg</code>、<code>surface</code>、<code>surfaceAlt</code>）、文字（<code>text</code>、<code>textMuted</code>、<code>textOnAccent</code>）、边界（<code>border</code>、<code>focus</code>）、语义状态（<code>accent</code>、<code>danger</code>、<code>warning</code>、<code>ok</code>）与图表色板。深色模式不要只用“把浅色取反”：纯黑背景配纯白文字会产生光晕与疲劳，建议用略偏蓝的深灰作为画布（如 <code>#0F141A</code>），用更亮一点的表面（<code>#182028</code>）表现层级，用边框而非阴影区分卡片——阴影在深色下几乎不可见，反而增加绘制成本。</p><p>颜色必须满足对比度约束，否则“好看”会变成“看不清”。WCAG 2.2 的常用门槛是：普通文字与背景至少 4.5:1；大号文字（约 18 pt 或 14 pt 加粗）至少 3:1；界面组件边界与焦点指示等非文本内容至少 3:1。计算用 sRGB 相对亮度：先把每个通道归一化到 0–1，再按阈值 0.04045 做线性化，加权得到亮度 L，最后用 <code>(L1 + 0.05) / (L2 + 0.05)</code> 求比值。不要凭感觉判断，尤其深色模式下的“次要对文字”“禁用文字”“placeholder”和“边框”最容易掉到门槛以下。需要注意：禁用控件在 WCAG 中通常豁免，但现场可读性仍有要求；placeholder 属于文字，不应按装饰色对待。</p><p>对比度还要覆盖状态，而不只是默认态。一个按钮至少有默认、悬停、按下、焦点、禁用五种状态；输入框有默认、焦点、错误、只读；表格有普通行、交替行、选中行、悬停行。常见错误是只设计了默认态：高亮色在浅色下好看，深色下与文字对比不足；错误边框只在默认背景上验过，换到深色表面就不达标。更稳妥的做法是把“前景令牌 + 背景令牌 + 最低比值”写成一张检查表，由脚本在构建前统一验证（本文 Demo 正是这样）。此外，状态不能只靠颜色表达：报警同时要有图标、文字或形状差异，照顾色觉障碍用户，也避免黑白打印与截图失真。</p><div class="table-wrap"><table class="data"><caption>表 2 · 主题对比度验收对象（条件：WCAG 2.2 AA 常用门槛；禁用态豁免但不能不可辨认）</caption><thead><tr><th>对象</th><th>前景/背景组合</th><th>最低比值</th><th>容易漏掉的场景</th></tr></thead><tbody><tr><td>正文</td><td><code>text</code> / <code>bg</code> 或 <code>surface</code></td><td>4.5:1</td><td>半透明叠加后的实际颜色、图表上的文字标签</td></tr><tr><td>次要文字</td><td><code>textMuted</code> / <code>surface</code></td><td>4.5:1</td><td>深色下的说明文字、表格单位</td></tr><tr><td>占位符</td><td><code>textMuted</code> 或专用 placeholder / 输入框背景</td><td>4.5:1</td><td>用边框色当占位文字色，比值常低于 3:1</td></tr><tr><td>主按钮文字</td><td><code>accentText</code> / <code>accent</code></td><td>4.5:1</td><td>悬停/按下时换成更亮或更暗的主色后未复验</td></tr><tr><td>错误文字</td><td><code>danger</code> / <code>surface</code></td><td>4.5:1</td><td>深色背景上红字发暗；只做了浅色主题</td></tr><tr><td>非文本边界</td><td><code>border</code> / <code>surface</code>、<code>focus</code> / <code>surface</code></td><td>3:1</td><td>输入框描边、焦点环、图表坐标轴</td></tr><tr><td>选中文字</td><td><code>selectionText</code> / <code>selection</code></td><td>4.5:1</td><td>只换背景没换文字，出现深底深字</td></tr></tbody></table></div><h2 id="qss-的生效路径-缓存、polish-与重绘" tabindex="-1">QSS 的生效路径：缓存、polish 与重绘 <a class="header-anchor" href="#qss-的生效路径-缓存、polish-与重绘" aria-label="Permalink to &quot;QSS 的生效路径：缓存、polish 与重绘&quot;">​</a></h2><p>QSS 的生效不是“设置完立刻重画每个像素”，而是一条样式计算与 polish 的链。调用 <code>qApp-&gt;setStyleSheet()</code> 时，Qt 会为受影响的控件重新匹配规则、计算样式并发出 <code>StyleChange</code>，随后安排重绘。给单个控件调用 <code>setStyleSheet()</code> 会把它从父级样式链中摘出来、单独包装一层 <code>QStyleSheetStyle</code>，成本远高于全局设置一次；在循环里给上千个控件逐个设样式，会显著拖慢启动与切换。正确做法是：把规则集中到一个由令牌生成的字符串，设置到 <code>qApp</code> 一次；需要局部差异时用动态属性选择器，而不是给每个控件写内联样式。</p><p>动态属性选择器有一个容易踩的坑：改了属性值之后，控件不会自动重新匹配规则。例如按钮初始没有 <code>severity</code>，代码 <code>btn-&gt;setProperty(&quot;severity&quot;, &quot;danger&quot;)</code> 之后，样式表里的 <code>QPushButton[severity=&quot;danger&quot;]</code> 不会立刻生效；必须让样式重新 polish：<code>btn-&gt;style()-&gt;unpolish(btn); btn-&gt;style()-&gt;polish(btn); btn-&gt;update();</code>。这也是“状态变了颜色没变”的最常见原因。更稳定的做法是把动态属性放在控件构造时设置，或者在小的封装函数里统一执行“设属性 → unpolish/polish → update”，避免调用方忘记。另一个边界是 QSS 不支持 <code>//</code> 注释，只支持 <code>/* */</code>；写错语法时 Qt 往往只是静默忽略部分规则，因此要把生成的 QSS 存成文件并在评审中查看。</p><p>调色板变化走的是另一条链。<code>QApplication::setPalette()</code> 会更新应用的默认调色板，现有控件收到 <code>QEvent::ApplicationPaletteChange</code> 或 <code>QEvent::PaletteChange</code>，随后重绘；自定义控件若要按调色板绘制，应在 <code>changeEvent()</code> 里识别 <code>PaletteChange</code> 并 <code>update()</code>。自绘控件若缓存了 QPixmap、QStaticText 或颜色数组，必须监听主题变化并让缓存失效；否则出现“主窗口变了，图表还是旧配色”。若使用令牌而不是调色板，就让 <code>ThemeManager</code> 发出 <code>themeChanged</code> 信号，由控件连接并重算缓存。这里也要防连接悬空：<code>connect(theme, &amp;ThemeManager::themeChanged, this, [this]{ ... })</code> 用 <code>this</code> 作上下文对象，控件销毁时自动断开，符合 Qt 的对象生命周期规则。</p><pre><code>// 主题切换的最小正确顺序：先算令牌，再更新调色板，最后整体替换 QSS
void ThemeManager::apply(Theme theme)
{
    const Tokens t = tokensFor(theme);          // 同一套语义名，浅色/深色各一份
    QPalette p = QApplication::palette();
    p.setColor(QPalette::Window, t.bg);
    p.setColor(QPalette::WindowText, t.text);
    p.setColor(QPalette::Base, t.surface);
    p.setColor(QPalette::AlternateBase, t.surfaceAlt);
    p.setColor(QPalette::Text, t.text);
    p.setColor(QPalette::Button, t.surface);
    p.setColor(QPalette::ButtonText, t.text);
    p.setColor(QPalette::Highlight, t.accent);
    p.setColor(QPalette::HighlightedText, t.accentText);
    p.setColor(QPalette::PlaceholderText, t.textMuted);
    p.setColor(QPalette::Disabled, QPalette::Text, t.textMuted);
    QApplication::setPalette(p);

    qApp-&gt;setStyleSheet(renderQss(t));           // 只设一次；模板不含写死色值
    emit themeChanged(theme);                    // 自绘控件据此刷新缓存
}
</code></pre><h2 id="调色板与自定义控件-不写死颜色的做法" tabindex="-1">调色板与自定义控件：不写死颜色的做法 <a class="header-anchor" href="#调色板与自定义控件-不写死颜色的做法" aria-label="Permalink to &quot;调色板与自定义控件：不写死颜色的做法&quot;">​</a></h2><p>自绘控件的第一原则是“优先用 <code>palette()</code> 里的角色，而不是自己记颜色”。在 <code>paintEvent</code> 里取 <code>palette().color(QPalette::WindowText)</code>、<code>palette().color(QPalette::Base)</code>、<code>palette().color(QPalette::Highlight)</code>，可以自动跟随系统调色板与主题切换；需要画禁用态时，用 <code>palette().color(QPalette::Disabled, QPalette::Text)</code>；需要画焦点环时，用 <code>QPalette::Highlight</code> 或语义令牌里的 <code>focus</code>，并按 <code>QStyle::State_HasFocus</code> 决定是否绘制。这样即使主题模块尚未接入，控件也不会在深色系统下“白得刺眼”。</p><p>但调色板只有有限的角色，图表系列色、告警等级色、状态灯颜色并不都能映射进去。这时应让控件订阅 <code>ThemeManager</code> 的令牌，而不是自己读全局单例或常量。为了兼顾两种来源，可以在控件里定义一个小的颜色解析函数：优先从令牌取，没有对应令牌时回落到调色板角色；绘制前统一调用，避免一半代码读 <code>palette()</code>、一半读常量。对于自定义的 <code>QWidget</code>，还要记得设置 <code>setAttribute(Qt::WA_OpaquePaintEvent)</code> 只在确实铺满背景时使用，否则容易在圆角或透明区域留下残影；<code>QPainter::setRenderHint(QPainter::Antialiasing)</code> 适合曲线与圆角，但要控制绘制量。</p><p>图标与位图是另一类“颜色写死”的重灾区。深色主题下，黑色 SVG/PNG 图标会消失在背景里；如果图标资源只有一套，可以用 <code>QIcon</code> 的 <code>Mode</code>（<code>Normal</code>、<code>Disabled</code>、<code>Active</code>、<code>Selected</code>）与 <code>State</code>（<code>On</code>、<code>Off</code>）提供不同变体，或按主题生成着色版本并缓存。缓存键必须包含主题标识与设备像素比，否则切换主题后仍拿到旧图，或者在高 DPI 屏上发虚。对于曲线颜色，建议准备一组经过对比度与色觉检查的系列色，并在图例、线型（实线/虚线）或标记形状上做冗余编码，别让红绿成为唯一区分。</p><pre><code>void ChannelCard::paintEvent(QPaintEvent *)
{
    QPainter p(this);
    p.setRenderHint(QPainter::Antialiasing);
    const auto &amp;t = ThemeManager::instance().tokens();   // 令牌随主题更新

    const QColor bg = isEnabled() ? t.surface : t.surfaceAlt;
    const QColor fg = isEnabled() ? t.text : t.textMuted;
    p.setPen(QPen(isFocus() ? t.focus : t.border, isFocus() ? 2 : 1));
    p.setBrush(bg);
    p.drawRoundedRect(rect().adjusted(1, 1, -1, -1), 6, 6);

    p.setPen(fg);
    p.drawText(rect().adjusted(12, 10, -12, -10), Qt::AlignLeft | Qt::AlignVCenter, m_title);

    if (hasFocus()) {                                    // 不靠颜色单独表达焦点
        QStyleOptionFocusRect opt;
        opt.initFrom(this);
        opt.backgroundColor = bg;
        style()-&gt;drawPrimitive(QStyle::PE_FrameFocusRect, &amp;opt, &amp;p, this);
    }
}

void ChannelCard::changeEvent(QEvent *e)
{
    QWidget::changeEvent(e);
    if (e-&gt;type() == QEvent::PaletteChange || e-&gt;type() == QEvent::StyleChange)
        update();
}
</code></pre><h2 id="系统深浅色与切换时机" tabindex="-1">系统深浅色与切换时机 <a class="header-anchor" href="#系统深浅色与切换时机" aria-label="Permalink to &quot;系统深浅色与切换时机&quot;">​</a></h2><p>Qt 6.5 起，<code>QStyleHints::colorScheme()</code> 返回当前系统的颜色方案（<code>Qt::ColorScheme::Light</code>、<code>Dark</code>、<code>Unknown</code>），并在变化时发出 <code>colorSchemeChanged</code>。Qt 6.8 又增加了 <code>setColorScheme()</code> 与 <code>unsetColorScheme()</code>，允许应用显式覆盖方案或恢复跟随系统。一个完整的产品通常提供三种偏好：跟随系统、浅色、深色；保存到 <code>QSettings</code>，启动时读取用户偏好；选“跟随系统”时订阅 <code>colorSchemeChanged</code>，选显式方案时调用 <code>setColorScheme()</code> 并停止跟随。注意 <code>colorSchemeChanged</code> 与 <code>QEvent::ThemeChange</code> 的来源不同：前者偏“明暗方案”，后者涵盖更广的主题变化；两者都可以在应用层归并成一次 <code>apply()</code>，但要防抖，避免短时间重复重绘。</p><p>切换时机也要设计。启动时应在创建主窗口之前确定主题并设置调色板，避免先以浅色构造、再刷成深色造成闪屏；运行中切换时，先更新令牌与调色板，再替换 QSS、发出主题变化信号、最后让需要强制刷新的控件失效缓存并 <code>update()</code>。这整个流程应在一次事件循环里完成，不进入嵌套事件循环、不重建窗口。若某些控件必须重建才能换肤（例如第三方控件不支持运行时改色），把它们放到独立区域，在切换后替换该区域；这是例外，不是默认方案。</p><p>性能上要关注三处。第一是 QSS 解析与 polish：规则越多、选择器越复杂、控件越多，一次全局替换越贵；把 QSS 控制在几百行内、避免通配选择器与复杂后代选择器，能明显降低切换成本。第二是缓存失效：主题切换让所有图标与离屏缓存失效，如果每个控件都同步重算位图，会集中卡顿；应懒重算，在下一帧需要时再生成。第三是频繁切换导致的增长：如果每次切换都 <code>new</code> 新对象、连接新信号而不释放，内存与连接会缓慢上升。验证时可连续切换 1,000 次，观察私有字节、对象数与切换耗时的分位数；对比 10 次与 1,000 次的指标，而不是只看第一次。</p><h2 id="失效反例-切换主题后表格还是白的" tabindex="-1">失效反例：切换主题后表格还是白的 <a class="header-anchor" href="#失效反例-切换主题后表格还是白的" aria-label="Permalink to &quot;失效反例：切换主题后表格还是白的&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：全局 QSS 换了，历史表格仍旧白底深字</div><p><strong>现象：</strong>深色模式下主窗口与按钮都变色，只有“历史数据”页的表格仍是白底；选中行变成深蓝背景配深色文字，几乎看不见；自绘状态卡保持浅灰。切换主题时窗口闪白，约 1.5 秒无响应，多次切换后变慢。</p><p><strong>根因：</strong>旧代码在某个页面的 QSS 中写了 <code>QTableView { background: #ffffff; }</code>，并给选中行写了局部 <code>selection-color</code>；这条更具体的规则覆盖了全局主题。自绘卡片用 <code>QColor(&quot;#e8eef4&quot;)</code> 常量。切换逻辑销毁并重建主窗口，所有控件与缓存重新构造，造成卡顿与对象增长。</p><p><strong>验证：</strong>用像素采样或截图对比表格实际颜色；在 QSS 中搜索所有 <code>#</code> 开头的色值，定位写死规则；打印切换前后 <code>qApp-&gt;styleSheet()</code> 的差异；统计切换耗时与私有字节随次数变化。把主题切换改成更新 <code>QPalette</code> + 全局 QSS + 发信号，观察是否仍需重建。</p><p><strong>对策：</strong>删除局部写死色值，由令牌生成完整 QSS；选中态统一使用 <code>selection</code> 与 <code>selectionText</code> 令牌，并同时覆盖 <code>QPalette::Highlight</code>/<code>HighlightedText</code>；自绘控件订阅 <code>themeChanged</code> 并刷新缓存；主题切换改为原地更新，不再重建窗口；增加对比度自动门禁与切换压力测试。</p></div><p>另一个常见问题是“改了动态属性但样式没变”。按钮从普通变危险态时只调用了 <code>setProperty(&quot;severity&quot;, &quot;danger&quot;)</code>，没有重新 polish，于是 QSS 选择器仍按旧状态匹配。这类问题在自动化测试里也不容易发现，因为属性值本身是对的。修复方式是把“设属性 → unpolish/polish → update”封装成一个函数，并在代码评审里禁止裸露地改样式相关属性。还有一种情况是只更新了 <code>QPalette</code> 但没有重新生成 QSS，结果 QSS 里的旧色值仍覆盖调色板；或者反过来，只改了 QSS 但原生对话框、菜单仍按旧调色板绘制。两者必须一起更新，这也是 ThemeManager 存在的理由。</p><h2 id="可运行-demo-令牌生成-qss-与对比度门禁" tabindex="-1">可运行 Demo：令牌生成 QSS 与对比度门禁 <a class="header-anchor" href="#可运行-demo-令牌生成-qss-与对比度门禁" aria-label="Permalink to &quot;可运行 Demo：令牌生成 QSS 与对比度门禁&quot;">​</a></h2><p><strong>场景：</strong>把浅色/深色两套令牌作为唯一数据源，脚本完成三件事：验证“文字、按钮、边界、焦点、错误、选中”等前景/背景组合是否达到最低对比度；用同一套令牌渲染一份 QSS；任何一对不达标就以非零退出码阻止发布。Demo 只依赖 Python 标准库，本机已实际运行；Qt 侧可直接把生成的 QSS 与调色板应用到应用。</p><p><strong>令牌与模板（节选）：</strong>浅色与深色使用相同键名，<code>Template</code> 用 <code>$name</code> 占位符填充。对比度检查表把“谁压在谁上面、最低多少”显式写出来；这也是设计评审最该看的那张表。</p><pre><code>from string import Template

TOKENS = {
    &quot;light&quot;: dict(bg=&quot;#F4F6F8&quot;, surface=&quot;#FFFFFF&quot;, surfaceAlt=&quot;#EEF2F6&quot;,
                  border=&quot;#7C8B9C&quot;, text=&quot;#1B2733&quot;, textMuted=&quot;#4E5F70&quot;,
                  accent=&quot;#0B6E99&quot;, accentText=&quot;#FFFFFF&quot;, danger=&quot;#B42318&quot;,
                  dangerText=&quot;#FFFFFF&quot;, focus=&quot;#0B6E99&quot;),
    &quot;dark&quot;:  dict(bg=&quot;#0F141A&quot;, surface=&quot;#182028&quot;, surfaceAlt=&quot;#202B36&quot;,
                  border=&quot;#63788C&quot;, text=&quot;#E6EDF3&quot;, textMuted=&quot;#A7B4C2&quot;,
                  accent=&quot;#4CC2FF&quot;, accentText=&quot;#06202E&quot;, danger=&quot;#FF7B72&quot;,
                  dangerText=&quot;#1F0A08&quot;, focus=&quot;#7DD3FC&quot;),
}
PAIRS = [(&quot;text&quot;, &quot;bg&quot;, 4.5, &quot;body text on window&quot;),
         (&quot;text&quot;, &quot;surface&quot;, 4.5, &quot;text on card/table&quot;),
         (&quot;textMuted&quot;, &quot;surface&quot;, 4.5, &quot;secondary text&quot;),
         (&quot;accentText&quot;, &quot;accent&quot;, 4.5, &quot;text on accent button&quot;),
         (&quot;danger&quot;, &quot;surface&quot;, 4.5, &quot;error text&quot;),
         (&quot;dangerText&quot;, &quot;danger&quot;, 4.5, &quot;button on danger&quot;),
         (&quot;accent&quot;, &quot;surface&quot;, 3.0, &quot;links and icons&quot;),
         (&quot;border&quot;, &quot;surface&quot;, 3.0, &quot;input border&quot;),
         (&quot;focus&quot;, &quot;surface&quot;, 3.0, &quot;focus ring&quot;)]

QSS = Template(&quot;&quot;&quot;
QWidget { background: $bg; color: $text; }
QPushButton { background: $surface; border: 1px solid $border; padding: 6px 14px; }
QPushButton:focus { border: 2px solid $focus; }
QPushButton[primary=&quot;true&quot;] { background: $accent; color: $accentText; }
QLineEdit, QComboBox { background: $surface; border: 1px solid $border; }
QTableView { background: $surface; alternate-background-color: $surfaceAlt;
             gridline-color: $border; selection-background-color: $accent;
             selection-color: $accentText; }
QLabel[role=&quot;error&quot;] { color: $danger; }
&quot;&quot;&quot;)

def luminance(hex_color):
    h = hex_color.lstrip(&quot;#&quot;)
    rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c &lt;= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]

def contrast(a, b):
    hi, lo = sorted((luminance(a), luminance(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)

failed = 0
for theme, t in TOKENS.items():
    print(f&quot;[{theme}]&quot;)
    for fg, bg, minimum, purpose in PAIRS:
        r = contrast(t[fg], t[bg]); ok = r &gt;= minimum; failed += not ok
        print(f&quot;  {fg:10s}/{bg:10s} {r:5.2f}:1 &gt;= {minimum}:1  &quot;
              f&quot;{&#39;PASS&#39; if ok else &#39;FAIL&#39;}  {purpose}&quot;)
print(f&quot;contrast gate: {failed} failure(s)&quot;)
print(&quot;--- generated QSS (dark, first lines) ---&quot;)
print(&quot;\\n&quot;.join(QSS.substitute(TOKENS[&quot;dark&quot;]).strip().splitlines()[:8]))
assert failed == 0, &quot;fix tokens before shipping&quot;
</code></pre><p><strong>运行：</strong><code>python theme_tokens.py</code>。下面是在本机 Python 3.12 上的实际输出（已执行）：</p><pre><code>[light]
  text      /bg         14.00:1 &gt;= 4.5:1  PASS  body text on window
  text      /surface    15.17:1 &gt;= 4.5:1  PASS  text on card/table
  textMuted /surface     6.57:1 &gt;= 4.5:1  PASS  secondary text
  accentText/accent      5.67:1 &gt;= 4.5:1  PASS  text on accent button
  danger    /surface     6.57:1 &gt;= 4.5:1  PASS  error text
  dangerText/danger      6.57:1 &gt;= 4.5:1  PASS  button on danger
  accent    /surface     5.67:1 &gt;= 3.0:1  PASS  links and icons
  border    /surface     3.48:1 &gt;= 3.0:1  PASS  input border
  focus     /surface     5.67:1 &gt;= 3.0:1  PASS  focus ring
[dark]
  text      /bg         15.65:1 &gt;= 4.5:1  PASS  body text on window
  text      /surface    13.93:1 &gt;= 4.5:1  PASS  text on card/table
  textMuted /surface     7.80:1 &gt;= 4.5:1  PASS  secondary text
  accentText/accent      8.35:1 &gt;= 4.5:1  PASS  text on accent button
  danger    /surface     6.53:1 &gt;= 4.5:1  PASS  error text
  dangerText/danger      7.54:1 &gt;= 4.5:1  PASS  button on danger
  accent    /surface     8.20:1 &gt;= 3.0:1  PASS  links and icons
  border    /surface     3.60:1 &gt;= 3.0:1  PASS  input border
  focus     /surface     9.87:1 &gt;= 3.0:1  PASS  focus ring
contrast gate: 0 failure(s)
--- generated QSS (dark, first lines) ---
QWidget { background: #0F141A; color: #E6EDF3; }
QPushButton { background: #182028; border: 1px solid #63788C; padding: 6px 14px; }
QPushButton:focus { border: 2px solid #7DD3FC; }
QPushButton[primary=&quot;true&quot;] { background: #4CC2FF; color: #06202E; }
QLineEdit, QComboBox { background: #182028; border: 1px solid #63788C; }
QTableView { background: #182028; alternate-background-color: #202B36;
             gridline-color: #63788C; selection-background-color: #4CC2FF;
             selection-color: #06202E; }
</code></pre><p><strong>这个 Demo 真的拦住过一次错误：</strong>初版浅色 <code>border</code> 用 <code>#C9D3DE</code>、深色用 <code>#3A4A5A</code>，其余组合全部通过，但脚本报出 <code>border/surface</code> 只有 <code>1.52:1</code> 与 <code>1.81:1</code>，低于 3:1；把边框加深到 <code>#7C8B9C</code> 与 <code>#63788C</code> 后，分别达到 <code>3.48:1</code> 与 <code>3.60:1</code>，重跑才变成 0 failure。这个案例说明：靠眼睛在开发机上“看着还行”，很容易漏掉输入框边界与焦点环。<strong>失败边界：</strong>脚本只验证令牌表中的静态组合，不计算透明度叠加、渐变、QSS 阴影与图片背景，也不验证真实显示的字体大小（大号文字门槛是 3:1）；它不能替代在 100%/125%/150% 缩放与真实显示器上的截图检查，更不能代替色觉障碍模拟与用户测试。</p><p><strong>怎么验证：</strong>把 <code>border</code> 改回 <code>#C9D3DE</code> 再运行，应得到 2 个 FAIL 并以非零码退出；把 <code>textMuted</code> 调浅到接近 <code>surface</code>，应触发 4.5:1 失败；把 QSS 模板里的占位符写错，<code>Template.substitute</code> 会抛 <code>KeyError</code>，比生成出带 <code>$text</code> 字样的 QSS 更早暴露问题。Qt 侧接入时，按前文 <code>ThemeManager::apply()</code> 先设置调色板再设置 QSS，并在真机上切换 100 次以上，观察耗时与内存是否稳定。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>单一来源：</strong>所有颜色来自令牌表；全仓搜索 QSS/自绘代码中的十六进制色值，逐一迁移或说明理由。</li><li><strong>命名语义：</strong>令牌按用途命名；浅色、深色、高对比主题键名一致，缺失键在启动时报错。</li><li><strong>对比度：</strong>正文、次要文字、占位符、按钮、错误、选中态达到 4.5:1；边框、焦点环、图标达到 3:1；脚本门禁通过。</li><li><strong>状态完整：</strong>默认、悬停、按下、焦点、禁用、选中、错误各状态都验过；禁用态可辨认；不只靠红绿表达状态。</li><li><strong>路径统一：</strong>同一控件不同时被 QSS 背景与 QPalette 角色争夺；标准控件尽量走调色板，定制外观走令牌 QSS。</li><li><strong>QSS 性能：</strong>全局设置一次；规则不过度复杂；动态属性变化时执行 unpolish/polish/update；不逐控件内联设样式。</li><li><strong>自定义绘制：</strong>读取调色板角色或令牌；监听调色板/主题变化；缓存键包含主题与 DPR；焦点与禁用态有可辨识的绘制。</li><li><strong>系统联动：</strong>Qt 6.5+ 读 <code>colorScheme()</code>；Qt 6.8+ 才使用 <code>setColorScheme()</code>；提供跟随系统/浅色/深色三档并持久化。</li><li><strong>切换体验：</strong>启动前确定主题避免闪屏；运行中原地切换不重建窗口；必要时防抖；第三方控件例外处理。</li><li><strong>压力与回归：</strong>连续切换 100 次以上观察耗时、内存、对象数；对关键界面做截图/像素对比与高 DPI、多屏验证；升级 Qt 后复核样式行为。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/02-ui/layout-styling.html">布局、QSS 与高 DPI</a>：QSS 级联、尺寸协商与缩放。</li><li><a href="/host/02-ui/custom-widget-painting.html">自定义控件与 QPainter</a>：离屏缓存、脏区与命中测试。</li><li><a href="/host/02-ui/accessibility-ux.html">无障碍与键盘导航</a>：焦点可见性、对比度与状态表达。</li><li><a href="/host/01-foundation/qt6-migration.html">Qt 5 到 Qt 6 迁移</a>：QStyleHints 与高 DPI 的变化。</li><li><a href="/host/02-ui/">返回界面、交互与可视化</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Qt Group, <em>QPalette Class</em>（Qt 6 官方文档，A）：颜色角色、Active/Inactive/Disabled 状态组、调色板传播与 PaletteChange 事件。<a href="https://doc.qt.io/qt-6/qpalette.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>Qt Style Sheets Reference</em>（Qt 6 官方文档，A）：QSS 选择器、状态伪类、动态属性选择器、盒模型与支持/不支持属性清单。<a href="https://doc.qt.io/qt-6/stylesheet-reference.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QStyleHints Class</em>（Qt 6.8 官方文档，A）：colorScheme（6.5 起）、colorSchemeChanged、setColorScheme/unsetColorScheme（6.8 起）。<a href="https://doc.qt.io/qt-6/qstylehints.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QStyle Class</em> 与 <em>QStyleOption</em>（Qt 6 官方文档，A）：PE_FrameFocusRect、State_HasFocus 与原生绘制入口。<a href="https://doc.qt.io/qt-6/qstyle.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>W3C, <em>Web Content Accessibility Guidelines (WCAG) 2.2</em>（W3C Recommendation，A）：1.4.3 Contrast (Minimum)、1.4.11 Non-text Contrast 与 1.4.1 Use of Color。<a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener">w3.org</a></li><li>Qt Group, <em>Qt Style Sheets Examples</em>（Qt 6 官方文档，B）：样式表与调色板混用、QStyleSheetStyle 行为及常见样例。<a href="https://doc.qt.io/qt-6/stylesheet-examples.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QEvent Class</em>（Qt 6 官方文档，A）：PaletteChange、ApplicationPaletteChange、StyleChange、ThemeChange 的触发条件。<a href="https://doc.qt.io/qt-6/qevent.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验（D）：文中的夜间值守项目故障、切换 1.5 秒卡顿、初版边框对比度失败与压力测试建议来自项目复盘与本次实际运行的 Python 脚本；具体耗时与阈值是构造量级，不作为基准。文中 C++ 片段按 Qt 6.8 API 做语法推演，本机没有 Qt 工具链，未编译。截至 2026-12，API 细节以 Qt 6.8 LTS 与 WCAG 2.2 官方文本为准。</li></ol>`,47)])])}const g=t(n,[["render",a]]);export{h as __pageData,g as default};
