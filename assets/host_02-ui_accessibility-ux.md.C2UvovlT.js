import{_ as e,o,c as n,a6 as c}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"无障碍与键盘导航：让上位机可被所有人操作","description":"从只能鼠标点、焦点看不见、单键快捷键抢输入与报警只靠红绿的现场切入，讲清键盘、焦点、语义与对比四个验收面，给出 Qt 焦点链、QAccessible、公告事件与快捷键冲突审计的可运行 Demo。","frontmatter":{"title":"无障碍与键盘导航：让上位机可被所有人操作","description":"从只能鼠标点、焦点看不见、单键快捷键抢输入与报警只靠红绿的现场切入，讲清键盘、焦点、语义与对比四个验收面，给出 Qt 焦点链、QAccessible、公告事件与快捷键冲突审计的可运行 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/02-ui/accessibility-ux.md","filePath":"host/02-ui/accessibility-ux.md","lastUpdated":1798101588000}'),s={name:"host/02-ui/accessibility-ux.md"};function d(i,t,r,a,u,l){return o(),n("div",null,[...t[0]||(t[0]=[c(`<header class="doc-head"><div class="eyebrow">HOST · 02 · 界面、交互与可视化</div><h1>无障碍与键盘导航：让上位机可被所有人操作</h1><p class="doc-lead">无障碍常被误解为“给少数人做的额外功能”，但在产线里它直接等于可用性：戴手套的值班员、看不清小字的老师傅、必须全键盘操作的验收场景，以及任何在紧急时刻不想摸鼠标的人。本文从一台“只能用鼠标点”的上位机讲起，把无障碍拆成键盘可达、焦点可见、语义可读、对比与状态可辨四个验收面，落到 Qt 的焦点链、QAccessible、公告事件与快捷键作用域，并给出可运行的审计 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-UI-A11Y</span><span class="chip">维度：键盘 / 无障碍 / 交互</span><span class="chip tone-brand">基线：Qt 6.8 LTS · Windows 10/11</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">把无障碍当验收项，不是事后补丁</div><ul><li><strong>先保证键盘能走通：</strong>每个功能都能通过 Tab、Shift+Tab、方向键与 Enter/Space 到达和触发；焦点顺序与视觉阅读顺序一致，焦点框清晰可见。</li><li><strong>再保证信息不只靠颜色：</strong>报警同时有文字、图标或形状；文字对比度与焦点环按 WCAG 门槛计算；禁用态仍可辨认。</li><li><strong>最后让辅助技术读得懂：</strong>控件有名称、角色与状态；关键状态变化通过受控公告通知，而不是把 1 kHz 数据念给屏幕阅读器。</li></ul></div><h2 id="工程现场-一条-只能用鼠标点-的产线" tabindex="-1">工程现场：一条“只能用鼠标点”的产线 <a class="header-anchor" href="#工程现场-一条-只能用鼠标点-的产线" aria-label="Permalink to &quot;工程现场：一条“只能用鼠标点”的产线&quot;">​</a></h2><p>某产线换线核对工位需要逐项确认报警。原界面里，报警卡片是自绘的 <code>QWidget</code>，没有焦点策略，也不响应键盘；操作员必须先点一下卡片，再用鼠标点“确认”。一名手部受伤恢复期的操作员无法完成这项动作，只能请同事代点；质量工程师把系统字体调到 150% 后，底部按钮被截断；一名色觉障碍的操作员分不清红色与绿色状态灯，只能看数值。更麻烦的是，有人为了“提高效率”注册了一个全局单键快捷键 <code>A</code> 用于确认报警，结果在批次输入框里键入以 A 开头的批号时，报警被批量确认。</p><p>这些问题看起来分散，其实是同一个缺失：交互设计默认了“用户能用鼠标、能看清颜色、每次只做一个动作”。修复之后收益超出预期：全键盘流程把高频确认从“移动鼠标 + 两次点击”变成“Tab + Enter”，换线核对时间反而缩短；焦点框与状态文字让新员工误操作减少；色觉障碍操作员不再需要询问他人。团队也把快捷键从全局单键改为窗口内的组合键，输入框里的“抢键”问题一起消失。</p><p>无障碍不是给产品“加一个朗读按钮”，而是让界面在多种输入方式与感知能力下都成立。可把它拆成四个可验收的面：键盘、焦点、语义、对比与状态。每个面都有对应的 Qt 机制与验证方法，也都有常见的反模式。</p><h2 id="无障碍的四个验收面-键盘、焦点、语义、对比" tabindex="-1">无障碍的四个验收面：键盘、焦点、语义、对比 <a class="header-anchor" href="#无障碍的四个验收面-键盘、焦点、语义、对比" aria-label="Permalink to &quot;无障碍的四个验收面：键盘、焦点、语义、对比&quot;">​</a></h2><p>第一是<strong>键盘可操作</strong>。所有可交互控件都应可由键盘到达与触发：按钮用 Enter 或 Space，列表用方向键，复选框用 Space，下拉框用方向键与 Enter，对话框用 Esc 取消、Enter 触发默认按钮。自定义控件要提供等效按键，并提供可发现性（tooltip、菜单、快捷键提示）。同时不能有键盘陷阱：焦点不能卡在某个区域出不来，模态对话框要能被 Esc 关闭并归还焦点。</p><p>第二是<strong>焦点可见与顺序合理</strong>。焦点框必须与背景有足够对比，不能因 QSS 覆盖而消失；Tab 顺序应与视觉上从左到右、从上到下的阅读顺序一致。表单里把“端口、波特率、连接”排成一行、却按“端口—浏览—波特率—连接”跳，用户会以为漏了字段。动态显示/隐藏的控件会改变 Tab 链，弹出面板、标签页切换与表格内编辑都要单独验证；禁用或隐藏的控件会被跳过，不要依赖它们作为“占位”。</p><p>第三是<strong>语义可读</strong>。屏幕阅读器通过可访问性树了解每个控件的角色、名称、状态与值：按钮叫“开始采集”、复选框是否勾选、滑块当前多少、曲线当前峰值多少。Qt 标准控件会自动暴露大部分信息，但自绘控件、图标按钮、曲线图与状态卡往往只能读到“一个图形”或什么都没有。给它们设置 <code>accessibleName</code>、<code>accessibleDescription</code> 和正确的角色，必要时实现自定义的可访问接口与值接口，并在值变化时发出事件。</p><p>第四是<strong>对比与非颜色线索</strong>。文字与背景至少 4.5:1（大号文字 3:1），非文本边界与焦点环至少 3:1；同时不要用颜色作为唯一区分：报警等级用图标、文字、形状或位置冗余编码。还要考虑时序：自动刷新的数值不要让屏幕阅读器每秒朗读；错误提示既要有视觉位置，也要能被辅助技术获知；闪烁与动画要能停止。WCAG 2.2 还给出目标尺寸等要求（例如 24×24 CSS 像素的最小目标），桌面工控场景的按钮通常更大，但紧凑工具栏里仍值得检查。</p><div class="table-wrap"><table class="data"><caption>表 1 · 无障碍四个验收面的 Qt 落点与验证（条件：Qt 6.8 QWidget 上位机，键盘与屏幕阅读器场景）</caption><thead><tr><th>验收面</th><th>用户侧的问题</th><th>Qt 落点</th><th>怎么验证</th></tr></thead><tbody><tr><td>键盘可达</td><td>没有鼠标就点不到、快捷键抢输入</td><td><code>focusPolicy</code>、<code>QAction</code>/<code>QShortcut</code>、<code>keyPressEvent</code></td><td>拔掉鼠标走完全流程；逐个输入框敲字验证快捷键</td></tr><tr><td>焦点可见</td><td>不知道当前焦点在哪、跳序</td><td><code>setTabOrder</code>、<code>State_HasFocus</code>、焦点框绘制、<code>QStyleHints</code></td><td>Tab 全程录屏；检查每个焦点框的对比与可见性</td></tr><tr><td>语义可读</td><td>屏幕阅读器只念“图形”或沉默</td><td><code>accessibleName/Description</code>、<code>QAccessible</code>、公告事件</td><td>NVDA/Narrator 实际朗读；查看可访问性树</td></tr><tr><td>对比与状态</td><td>色觉障碍、低视力、强光下看不清</td><td>调色板/令牌、<code>QPalette::Disabled</code>、文字/图标冗余</td><td>对比度脚本；灰度/色觉模拟；高对比模式</td></tr><tr><td>反馈与时序</td><td>错误无提示、朗读刷屏、动画无法停</td><td>公告优先级、节流、焦点转移、可暂停刷新</td><td>高频数据下听读；错误注入；取消与恢复</td></tr><tr><td>目标与布局</td><td>高缩放下按钮被截、目标过小</td><td>布局约束、字号随系统、最小点击区</td><td>125%/150%/200% + 长文本 + 键盘焦点</td></tr></tbody></table></div><h2 id="qt-焦点系统与键盘导航" tabindex="-1">Qt 焦点系统与键盘导航 <a class="header-anchor" href="#qt-焦点系统与键盘导航" aria-label="Permalink to &quot;Qt 焦点系统与键盘导航&quot;">​</a></h2><p>Qt 的键盘焦点由 <code>focusPolicy</code> 决定：<code>Qt::StrongFocus</code> 同时接受 Tab 与点击，<code>Qt::TabFocus</code> 只接受 Tab，<code>Qt::ClickFocus</code> 只接受点击，<code>Qt::NoFocus</code> 完全不接收。自定义控件若只重写了 <code>paintEvent</code> 而忘了设置焦点策略，就永远进不了 Tab 链；把它设为 <code>StrongFocus</code> 后，还要在绘制里处理 <code>hasFocus()</code>/<code>State_HasFocus</code>，否则焦点虽然存在却看不见。标准按钮在获得焦点时由样式绘制焦点框；如果你用 QSS 把边框覆盖掉，或自绘时只用颜色变化表示焦点，就同时违反了“可见”与“不依赖颜色”两条。</p><p>Tab 顺序默认按控件的创建顺序，布局变化、动态插入或使用 Designer 时很容易与视觉顺序不一致。用 <code>QWidget::setTabOrder(first, second)</code> 显式重排：它把 <code>second</code> 放到 <code>first</code> 之后；多次调用可串成完整链。另一种做法是把一组控件按视觉顺序创建，然后用一个“焦点顺序”单元测试或人工录屏验证。自定义复合控件往往包含多个内部子控件，外部希望把它当成一个可聚焦整体，可用 <code>setFocusProxy()</code> 把焦点转给内部真正的输入控件；表单里的说明标签则用 <code>QLabel::setBuddy()</code> 关联到输入框，这样 Alt+助记符会把焦点送过去。</p><p>菜单与快捷键要按“作用域”设计。<code>QAction</code> 是菜单、工具栏与快捷键的统一载体：<code>setShortcut()</code> 定义键位，<code>setShortcutContext()</code> 定义何时有效——<code>Qt::WidgetShortcut</code> 只在所属控件有焦点时触发，<code>Qt::WindowShortcut</code> 在所属窗口内有效，<code>Qt::ApplicationShortcut</code> 在整个应用内有效。对“开始采集”“停止采集”“导出”这类窗口级命令，用 <code>WindowShortcut</code> 加功能键（F5、F6、Ctrl+E）通常更安全；对“复制单元格”这类局部操作，用控件或窗口级作用域。单字符、不带修饰键的全局快捷键几乎一定会抢输入框的键，应改成组合键，或者只在确认没有文本输入焦点的面板里启用。需要平台一致键位时用 <code>QKeySequence::StandardKey</code>（如 <code>QKeySequence::Save</code>、<code>QKeySequence::Find</code>），它会在不同平台映射到用户习惯的组合。</p><p>快捷键冲突不是只有“两个动作同一个键”这一种。更隐蔽的情形是：一个动作在窗口级、另一个在应用级，看似作用域不同，实际在同一个窗口里同时生效；或者两个动作分别属于不同标签页，但标签页切换后旧页仍可触发。<code>QShortcut</code> 和 <code>QAction</code> 的阈值、<code>Qt::WindowShortcut</code> 与 <code>Qt::ApplicationShortcut</code> 的叠加、菜单打开时快捷键是否生效，都需要实际按一遍。发布时间前建议维护一份“动作—键位—作用域—所在界面”的表，用脚本检查重复与裸键，再人工做一次全键盘走查；这比让用户在现场撞上便宜得多。</p><div class="table-wrap"><table class="data"><caption>表 2 · 快捷键与焦点设计的常用取舍（条件：多窗口、多标签页、含文本输入的上位机）</caption><thead><tr><th>场景</th><th>推荐做法</th><th>反模式</th><th>验证</th></tr></thead><tbody><tr><td>开始/停止采集</td><td>F5/F6 或 Ctrl+Enter，<code>WindowShortcut</code></td><td>裸键 <code>S</code> 当全局启动</td><td>在输入框内敲 S，确认不触发</td></tr><tr><td>确认报警</td><td>Ctrl+Enter，聚焦在报警面板时有效</td><td><code>ApplicationShortcut</code> + <code>A</code></td><td>批号输入“A1”不误确认</td></tr><tr><td>复制单元格</td><td>Ctrl+C，控件/窗口作用域，不覆盖文本框</td><td>全局劫持 Ctrl+C</td><td>QLineEdit 中复制粘贴正常</td></tr><tr><td>关闭窗口</td><td>Esc 取消、Alt+F4 交给系统</td><td>自己注册 Alt+F4 做别的</td><td>系统窗口行为不被覆盖</td></tr><tr><td>标签页切换</td><td>Ctrl+Tab 或显式菜单项，保留 Tab 在页内遍历</td><td>Tab 直接跨页、焦点丢失</td><td>仅键盘切换后焦点落在合理位置</td></tr><tr><td>模态对话框</td><td>初始焦点在安全按钮，Esc 取消，焦点归还来源</td><td>弹出后焦点仍在背景窗</td><td>Esc 关闭后 Tab 回到原控件</td></tr></tbody></table></div><pre><code>// 推荐：显式作用域 + 组合键；让动作可从菜单、工具栏与快捷键统一触发
auto *start = new QAction(tr(&quot;开始采集&quot;), this);
start-&gt;setShortcut(QKeySequence(Qt::Key_F5));
start-&gt;setShortcutContext(Qt::WindowShortcut);
addAction(start);
connect(start, &amp;QAction::triggered, this, &amp;MainWindow::startCapture);

// 反模式：应用级单字符快捷键会在任何输入框里抢键
auto *ack = new QAction(tr(&quot;确认报警&quot;), this);
ack-&gt;setShortcut(QKeySequence(Qt::Key_A));          // 改成 Ctrl+Enter 并在报警面板内启用
ack-&gt;setShortcutContext(Qt::ApplicationShortcut);   // 或 Qt::WindowShortcut

// 自定义控件：进入 Tab 链 + 等效键盘动作
class AlarmCard : public QWidget {
    Q_OBJECT
public:
    explicit AlarmCard(QWidget *parent = nullptr) : QWidget(parent)
    {
        setFocusPolicy(Qt::StrongFocus);
        setAccessibleName(tr(&quot;告警卡&quot;));
        setAccessibleDescription(tr(&quot;按 Enter 确认，按 Delete 忽略&quot;));
        setToolTip(tr(&quot;Enter 确认 / Delete 忽略&quot;));
    }
protected:
    void keyPressEvent(QKeyEvent *e) override
    {
        if (e-&gt;key() == Qt::Key_Return || e-&gt;key() == Qt::Key_Enter) {
            emit confirmRequested(); return;
        }
        if (e-&gt;key() == Qt::Key_Space) { toggleSelection(); return; }
        QWidget::keyPressEvent(e);
    }
signals:
    void confirmRequested();
};
</code></pre><h2 id="语义暴露-qaccessible、名称与公告" tabindex="-1">语义暴露：QAccessible、名称与公告 <a class="header-anchor" href="#语义暴露-qaccessible、名称与公告" aria-label="Permalink to &quot;语义暴露：QAccessible、名称与公告&quot;">​</a></h2><p>Qt 标准控件（按钮、标签、输入框、表格、滚动条等）已经向可访问性树暴露了角色、名称与状态；<code>QWidget::setAccessibleName()</code> 与 <code>setAccessibleDescription()</code> 可以覆盖或补充读屏时的说法。名称应短而明确（“开始采集”，不是“按钮 1”）；描述用于补充操作方式或后果（“将按当前配方启动 8 个工位”）。图标按钮、纯图形状态卡、自定义滑块必须有名称；值变化的控件还需要状态与值信息。不要把冗长日志塞进 <code>accessibleName</code>；屏幕阅读器在 Tab 到控件时朗读名称，在状态变化时通过事件与公告获知更新。</p><p>自绘控件要真正可读，通常需要自定义可访问接口：继承 <code>QAccessibleWidget</code>（或实现 <code>QAccessibleInterface</code>），返回正确的 <code>role()</code>、<code>text()</code>、<code>state()</code> 与矩形，并在需要时实现 <code>QAccessibleValueInterface</code> 让滑块、仪表可读当前值；再用 <code>QAccessible::installFactory()</code> 注册工厂，或用 <code>QAccessible::queryAccessibleInterface()</code> 验证。值或状态变化时，通过 <code>QAccessibleValueChangeEvent</code>、<code>QAccessibleStateChangeEvent</code> 等配合 <code>QAccessible::updateAccessibility()</code> 通知；Qt 接管事件对象所有权。实现前先判断 <code>QAccessible::isActive()</code>，没有辅助技术运行时可以跳过昂贵的可访问性计算。</p><p>“公告”（announcement）用于那些不属于焦点变化、但需要被读出的重要信息：采集已暂停、配方下发完成、通信中断。Qt 6.8 提供了 <code>QAccessibleAnnouncementEvent</code>，可用 <code>QAccessible::AnnouncementPoliteness::Polite</code> 或 <code>Assertive</code> 指定优先级。原则是：<strong>Polite 用于不打断当前任务的完成提示，Assertive 只用于确实需要立刻打断的告警</strong>；同一信息要节流与去重，避免 1 kHz 数据把读屏淹没；只对“用户需要知道的离散状态变化”发公告，不要播报每个采样点。公告事件是 Qt 6.8 才有的接口；若项目还在 Qt 6.5/6.6，可用可访问名称/状态事件或辅助文本区域作为降级方案，并在升级计划里登记。</p><pre><code>void AlarmPanel::announce(const QString &amp;message, bool urgent)
{
    if (!QAccessible::isActive())            // 没有辅助技术时不做额外工作
        return;
    auto *ev = new QAccessibleAnnouncementEvent(this, message);
    ev-&gt;setPoliteness(urgent
        ? QAccessible::AnnouncementPoliteness::Assertive
        : QAccessible::AnnouncementPoliteness::Polite);
    QAccessible::updateAccessibility(ev);    // Qt 接管事件对象的所有权
}

// 只在状态真正变化时调用，并做去重/节流：
// if (msg == m_lastAnnounced &amp;&amp; now - m_lastAt &lt; 5s) return;
// 例如：announce(tr(&quot;采集已暂停，已采 1 284 点&quot;), false);
</code></pre><h2 id="自定义控件与图表-给视觉信息留替代通道" tabindex="-1">自定义控件与图表：给视觉信息留替代通道 <a class="header-anchor" href="#自定义控件与图表-给视觉信息留替代通道" aria-label="Permalink to &quot;自定义控件与图表：给视觉信息留替代通道&quot;">​</a></h2><p>自绘告警卡、仪表盘、趋势图是无障碍最容易漏掉的区域。最低要求是：能被 Tab 到、有可读名称、有等效的键盘动作（确认、切换、查看详情），并用形状/图标/文字冗余表达状态。比如告警等级同时用“圆形/三角形/菱形 + 文字 警告/严重/提示 + 不同位置”表示，颜色只是辅助。仪表盘要提供当前值与单位，屏幕阅读器才能读出“当前电压 3.62 V，正常”；趋势图可以提供“最新值、最大值、最小值、时间窗”的文本摘要，以及可聚焦的游标与左右键逐点查看。对于批量数据，提供“导出/复制当前值”比让读屏逐点念更实用。</p><p>高对比模式与缩放是另外两条边界。Windows 高对比度主题会改变系统调色板与部分颜色，应用应尊重系统调色板，不要在检测到高对比时继续套用固定的深色 QSS；QSS 里的硬编码颜色会覆盖系统设置，使对比失效。字体放大到 150% 或 200% 时，固定高度按钮与单行布局会截断；用布局的最小尺寸与换行策略，避免把字号写死为像素。测试时至少做一遍“200% 字体 + 高对比 + 仅键盘”的组合，因为单个条件都可能过，组合起来才会暴露问题。QML 界面的 <code>Accessible</code> 附加属性、<code>activeFocusOnTab</code> 与 <code>KeyNavigation</code> 也有对应机制，但同样需要逐个 delegate 检查，不能假设声明式界面自动可读。</p><p>验证上，自动检查能覆盖对比度、Tab 顺序声明、快捷键重复与裸键，但不能替代真实屏幕阅读器。建议至少用 NVDA 或 Windows Narrator 走一遍主流程：确认能听到控件名称、角色、状态；确认报警公告只在预期时机出现；确认弹窗打开后焦点进入、关闭后归位。自动化可借助 UI Automation 或 Qt 的可访问性接口查询名称与状态，但朗读的自然度、语速与打断体验仍要人耳判断。无障碍测试应写进验收清单与回归测试，而不是某次临时加班。</p><h2 id="失效反例-全局单键快捷键吃掉输入框" tabindex="-1">失效反例：全局单键快捷键吃掉输入框 <a class="header-anchor" href="#失效反例-全局单键快捷键吃掉输入框" aria-label="Permalink to &quot;失效反例：全局单键快捷键吃掉输入框&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：在批号框里打“A1”，报警被确认了</div><p><strong>现象：</strong>操作员在批次输入框键入“A1…”时，报警列表中一条未读报警忽然被确认，日志显示 <code>ack</code> 动作被触发；更换输入法或英文键盘都可能复现。另有一个反馈：自绘告警卡按 Tab 根本停不下来，屏幕阅读器只读出“图形”。</p><p><strong>根因：</strong>“确认报警”的 <code>QAction</code> 使用 <code>ApplicationShortcut</code> + 单字符 <code>A</code>，无论焦点在哪个输入框都会触发；告警卡只重写了绘制、没有设置 <code>focusPolicy</code> 与可访问名称。团队把“快捷键越快越好”当成唯一目标，没有检查作用域与输入冲突。</p><p><strong>验证：</strong>打开任意输入框，键下 <code>A</code> 观察动作是否触发；用快捷键审计脚本列出所有动作的键位与作用域，标出裸键、重复键与保留键；按 Tab 遍历主界面，记录哪些功能必须用鼠标；用屏幕阅读器读告警卡确认是否为“图形”。</p><p><strong>对策：</strong>把确认改为 <code>Ctrl+Enter</code>，作用域限制在报警面板（<code>WindowShortcut</code> 或 <code>WidgetShortcut</code>），并在菜单/提示中展示；给告警卡设置 <code>StrongFocus</code>、名称、描述与 Enter/Space 处理；对比度与 Tab 顺序纳入审计脚本；把“仅键盘完成主流程”加入验收。</p></div><p>另一个常见失效是“焦点明明在，用户却看不见”。为了统一视觉，某次改版在 QSS 中去掉所有按钮边框、自绘控件用与背景相近的颜色画焦点态，Tab 时只有非常细微的变化；低视力用户因此在表单里迷路。修复不是把焦点框“加粗一点”，而是把焦点指示作为状态设计的一部分：至少 3:1 的对比、稳定的可见形态、不依赖颜色；并且对每个自定义控件验证焦点进入/离开时的绘制。注意 <code>QSS</code> 对原生焦点框的覆盖、<code>setFlat(true)</code>、自定义 <code>paintEvent</code> 不绘制焦点，都会让焦点“消失”。</p><p>还有一类是“读了等于没读”：把整行日志塞进 <code>accessibleName</code>、每次刷新都公告“当前值”，导致屏幕阅读器不停打断；或者只给控件设置了 <code>toolTip</code> 却以为读屏会读它（读屏未必读 tooltip，且键盘用户无法悬停）。正确做法是：名称短、描述精；状态变化才发事件；公告分优先级并节流；验证时听读实际体验。</p><h2 id="可运行-demo-对比度、tab-顺序与快捷键冲突审计" tabindex="-1">可运行 Demo：对比度、Tab 顺序与快捷键冲突审计 <a class="header-anchor" href="#可运行-demo-对比度、tab-顺序与快捷键冲突审计" aria-label="Permalink to &quot;可运行 Demo：对比度、Tab 顺序与快捷键冲突审计&quot;">​</a></h2><p><strong>场景：</strong>把“发布前必须过”的无障碍检查写成脚本：检查关键文字/背景对比度、Tab 顺序是否符合视觉阅读顺序、快捷键是否重复/保留/裸键。它只能覆盖可自动化的部分，但足以在 CI 里拦住大多数低级问题。Demo 只依赖 Python 标准库，本机已实际运行。</p><p><strong>输入数据（节选）：</strong>五组颜色对；两行三列的控件与声明 Tab 顺序（故意把第二行第一个“浏览”排到了“波特率”之前）；十个动作的键位与作用域（含一个重复的 Ctrl+R、一个裸键 A、一个系统保留的 Alt+F4）。</p><pre><code>from collections import defaultdict

PAIRS = [
    (&quot;body&quot;,        &quot;#1B2733&quot;, &quot;#FFFFFF&quot;, 4.5),
    (&quot;muted&quot;,       &quot;#4E5F70&quot;, &quot;#FFFFFF&quot;, 4.5),
    (&quot;placeholder&quot;, &quot;#7C8B9C&quot;, &quot;#FFFFFF&quot;, 4.5),
    (&quot;focus ring&quot;,  &quot;#0B6E99&quot;, &quot;#FFFFFF&quot;, 3.0),
    (&quot;error&quot;,       &quot;#B42318&quot;, &quot;#FFFFFF&quot;, 4.5),
]
widgets = [(&quot;port&quot;, 1, 1), (&quot;baud&quot;, 1, 2), (&quot;connect&quot;, 1, 3),
           (&quot;browse&quot;, 2, 1), (&quot;start&quot;, 2, 2)]
tab_order = [&quot;port&quot;, &quot;browse&quot;, &quot;baud&quot;, &quot;connect&quot;, &quot;start&quot;]

SHORTCUTS = [
    (&quot;start&quot;,      &quot;F5&quot;,          &quot;window:main&quot;,   &quot;开始采集&quot;),
    (&quot;stop&quot;,       &quot;Shift+F5&quot;,    &quot;window:main&quot;,   &quot;停止采集&quot;),
    (&quot;refresh&quot;,    &quot;Ctrl+R&quot;,      &quot;window:main&quot;,   &quot;刷新列表&quot;),
    (&quot;reset&quot;,      &quot;Ctrl+R&quot;,      &quot;window:main&quot;,   &quot;复位统计&quot;),
    (&quot;ack&quot;,        &quot;A&quot;,           &quot;window:main&quot;,   &quot;确认报警&quot;),
    (&quot;export&quot;,     &quot;Ctrl+E&quot;,      &quot;window:main&quot;,   &quot;导出 CSV&quot;),
    (&quot;saveRecipe&quot;, &quot;Ctrl+S&quot;,      &quot;window:recipe&quot;, &quot;保存配方&quot;),
    (&quot;copy&quot;,       &quot;Ctrl+C&quot;,      &quot;window:recipe&quot;, &quot;复制单元&quot;),
    (&quot;exit&quot;,       &quot;Alt+F4&quot;,      &quot;app&quot;,           &quot;退出&quot;),
    (&quot;goto&quot;,       &quot;Ctrl+G&quot;,      &quot;app&quot;,           &quot;跳转工位号&quot;),
]
RESERVED = {&quot;ALT+F4&quot;, &quot;ALT+TAB&quot;, &quot;CTRL+ALT+DEL&quot;, &quot;WIN+L&quot;, &quot;CTRL+SHIFT+ESC&quot;}

def lum(h):
    h = h.lstrip(&quot;#&quot;)
    rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [c / 12.92 if c &lt;= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]

def ratio(a, b):
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)

def canon(seq):                       # &quot;ctrl + shift + r&quot; -&gt; &quot;CTRL+SHIFT+R&quot;
    parts = [p.strip().upper() for p in seq.split(&quot;+&quot;)]
    key = {&quot;ESC&quot;: &quot;ESCAPE&quot;, &quot;DEL&quot;: &quot;DELETE&quot;}.get(parts[-1], parts[-1])
    return &quot;+&quot;.join(sorted(parts[:-1]) + [key])

def scope_overlap(a, b):
    return &quot;app&quot; in (a, b) or a == b

by_seq = defaultdict(list)
for ident, seq, scope, label in SHORTCUTS:
    by_seq[canon(seq)].append((ident, scope, label))

issues = 0
print(&quot;contrast (normal text 4.5:1, non-text 3:1):&quot;)
for name, fg, bg, need in PAIRS:
    r = ratio(fg, bg); ok = r &gt;= need; issues += not ok
    print(f&quot;  {&#39;PASS&#39; if ok else &#39;FAIL&#39;} {name:12s} {fg}/{bg} {r:5.2f}:1 (need {need}:1)&quot;)

visual = [w[0] for w in sorted(widgets, key=lambda w: (w[1], w[2]))]
if tab_order != visual:
    issues += 1
    first = next(i for i, (a, b) in enumerate(zip(tab_order, visual)) if a != b)
    print(f&quot;TAB ORDER: jump at index {first}: visual expects {visual[first]!r}, got {tab_order[first]!r}&quot;)
else:
    print(&quot;TAB ORDER: OK (matches visual reading order)&quot;)

print(&quot;shortcut audit:&quot;)
shortcut_issues = 0
for seq, entries in sorted(by_seq.items()):
    if seq in RESERVED:
        shortcut_issues += 1
        print(f&quot;  ERROR {seq:12s} {entries[0][0]}: reserved by the OS; remove it&quot;)
    for i in range(len(entries)):
        for j in range(i + 1, len(entries)):
            if scope_overlap(entries[i][1], entries[j][1]):
                shortcut_issues += 1
                print(f&quot;  ERROR {seq:12s} {entries[i][0]} conflicts with {entries[j][0]} &quot;
                      f&quot;(both active in {entries[i][1]})&quot;)
    if &quot;+&quot; not in seq and len(seq) == 1:
        shortcut_issues += 1
        print(f&quot;  WARN  {seq:12s} {entries[0][0]}: bare key steals typing in line edits&quot;)
print(f&quot;shortcut issues: {shortcut_issues}; contrast/tab issues: {issues}&quot;)
raise SystemExit(1 if (shortcut_issues or issues) else 0)
</code></pre><p><strong>运行：</strong><code>python a11y_audit.py</code>。下面是在本机 Python 3.12 上的实际输出（已执行，退出码 1，因为发现了问题）：</p><pre><code>contrast (normal text 4.5:1, non-text 3:1):
  PASS body         #1B2733/#FFFFFF 15.17:1 (need 4.5:1)
  PASS muted        #4E5F70/#FFFFFF  6.57:1 (need 4.5:1)
  FAIL placeholder  #7C8B9C/#FFFFFF  3.48:1 (need 4.5:1)
  PASS focus ring   #0B6E99/#FFFFFF  5.67:1 (need 3.0:1)
  PASS error        #B42318/#FFFFFF  6.57:1 (need 4.5:1)
TAB ORDER: jump at index 1: visual expects &#39;baud&#39;, got &#39;browse&#39;
shortcut audit:
  WARN  A            ack: bare key steals typing in line edits
  ERROR ALT+F4       exit: reserved by the OS; remove it
  ERROR CTRL+R       refresh conflicts with reset (both active in window:main)
shortcut issues: 3; contrast/tab issues: 2
exit=1
</code></pre><p><strong>按报告修正后复跑：</strong>占位文字从 <code>#7C8B9C</code> 加深为 <code>#5F6F80</code>（5.16:1）；Tab 顺序改为 <code>port → baud → connect → browse → start</code>；复位改用 <code>Ctrl+Shift+R</code>，确认报警改用 <code>Ctrl+Enter</code>，退出交给系统（或改用 <code>Ctrl+Q</code>）。再次运行的实际输出为：</p><pre><code>contrast (normal text 4.5:1, non-text 3:1):
  PASS body         #1B2733/#FFFFFF 15.17:1 (need 4.5:1)
  PASS muted        #4E5F70/#FFFFFF  6.57:1 (need 4.5:1)
  PASS placeholder  #5F6F80/#FFFFFF  5.16:1 (need 4.5:1)
  PASS focus ring   #0B6E99/#FFFFFF  5.67:1 (need 3.0:1)
  PASS error        #B42318/#FFFFFF  6.57:1 (need 4.5:1)
TAB ORDER: OK (matches visual reading order)
shortcut audit:
shortcut issues: 0; contrast/tab issues: 0
exit=0
</code></pre><p><strong>怎么验证：</strong>把 <code>placeholder</code> 改回原来的浅灰，确认脚本重新以非零码退出；把 <code>Ctrl+R</code> 的重复键改到不同作用域（如一个在 <code>window:main</code>、一个在 <code>window:recipe</code>），观察它们不再冲突，但在同一窗口内仍应人工确认；给“A”加 <code>Ctrl</code> 后裸键告警消失。<strong>失败边界：</strong>脚本只审计声明的数据，不读取真实 QAction/QShortcut，所以需要从代码或配置生成清单；它不检查平台保留键的完整集合、不模拟输入法、不判断焦点是否真的可见，也不验证可访问名称与屏幕阅读器朗读。真实发布前仍需“拔掉鼠标走一遍 + 屏幕阅读器听一遍 + 200% 字体 + 高对比模式”的人工验收。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>键盘走查：</strong>拔掉鼠标，能完成启动、停止、确认、切换页面、导出与关闭；无键盘陷阱；Esc/Enter 行为符合预期。</li><li><strong>焦点可见：</strong>所有可交互控件进入 Tab 链；焦点框与背景达到 3:1 且不依赖颜色；自绘控件在 <code>paintEvent</code> 中处理焦点态。</li><li><strong>Tab 顺序：</strong>与视觉阅读顺序一致；动态显示/隐藏、标签页、弹窗打开后焦点位置正确，关闭后归还来源控件。</li><li><strong>快捷键：</strong>动作有明确作用域；无重复、无裸键、无系统保留键冲突；输入框内逐键验证；菜单与提示中可发现。</li><li><strong>名称与描述：</strong>图标按钮、自绘卡片、图表有 <code>accessibleName</code> 与必要的描述；<code>QLabel</code> 用 buddy 关联输入控件；不把长日志塞入名称。</li><li><strong>状态与值：</strong>复选框、滑块、仪表、列表选中项暴露状态与当前值；自定义控件提供 <code>QAccessible</code> 接口与事件；键盘操作同步更新。</li><li><strong>公告：</strong>关键离散状态使用 <code>QAccessibleAnnouncementEvent</code>；Polite 为主、Assertive 慎用；节流去重；无辅助技术时跳过。</li><li><strong>对比与冗余：</strong>文字 4.5:1、大号 3:1、非文本 3:1；报警等级同时用文字/图标/形状；灰度或色觉模拟下仍能区分。</li><li><strong>缩放与高对比：</strong>125%/150%/200% 字体下不截断；尊重系统高对比调色板；不覆盖系统焦点与关键颜色。</li><li><strong>人工验收：</strong>至少用 NVDA 或 Narrator 走主流程，并做“仅键盘 + 高对比 + 200% 字体”的组合测试；问题记录到缺陷系统并回归。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/02-ui/themes-dark-mode.html">主题、深色模式与设计令牌</a>：对比度门禁、焦点环与高对比模式。</li><li><a href="/host/02-ui/custom-widget-painting.html">自定义控件与 QPainter</a>：焦点态、自绘与可访问性接口。</li><li><a href="/host/02-ui/i18n-ux.html">国际化、可访问性与交互细节</a>：文本膨胀、字体回退与反馈时序。</li><li><a href="/host/07-modern/observability-testing.html">可观测与测试</a>：把键盘与可访问性检查接入回归。</li><li><a href="/host/02-ui/">返回界面、交互与可视化</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>W3C, <em>Web Content Accessibility Guidelines (WCAG) 2.2</em>（W3C Recommendation，A）：1.4.3 Contrast (Minimum)、1.4.11 Non-text Contrast、1.4.1 Use of Color、2.1.1 Keyboard、2.1.2 No Keyboard Trap、2.4.3 Focus Order、2.4.7 Focus Visible、2.5.8 Target Size (Minimum) 等条款。<a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener">w3.org</a></li><li>Qt Group, <em>Accessibility for QWidget Applications</em>（Qt 6 官方文档，A）：可访问性树、<code>QAccessibleInterface</code>、<code>QAccessibleWidget</code> 与工厂的用法。<a href="https://doc.qt.io/qt-6/accessible-qwidget.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QAccessible Class</em>（Qt 6 官方文档，A）：<code>isActive()</code>、<code>updateAccessibility()</code>、角色/状态/事件枚举与 6.8 新增的 Announcement 事件。<a href="https://doc.qt.io/qt-6/qaccessible.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QAccessibleAnnouncementEvent Class</em>（Qt 6.8 官方文档，A）：构造函数、<code>setPoliteness()</code> 与 Polite/Assertive 的语义、使用方式。<a href="https://doc.qt.io/qt-6/qaccessibleannouncementevent.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QKeySequence Class</em> 与 <em>QAction Class</em>（Qt 6 官方文档，A）：标准键位、快捷键上下文（Widget/Window/Application）、菜单与工具栏动作。<a href="https://doc.qt.io/qt-6/qkeysequence.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QWidget Class</em>（Qt 6 官方文档，A）：焦点策略、<code>setTabOrder()</code>、<code>setFocusProxy()</code>、<code>setAccessibleName()</code> 与焦点事件。<a href="https://doc.qt.io/qt-6/qwidget.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>NV Access, <em>NVDA User Guide</em>（开源读屏官方文档，B）：用 NVDA 漫游、焦点与朗读模式的真实行为，可作为人工验收操作参考。<a href="https://www.nvaccess.org/files/nvda/documentation/userGuide.html" target="_blank" rel="noopener">nvaccess.org</a></li><li>工程经验（D）：换线工位故障、单键快捷键事故、审计输出与修正结果来自项目复盘和本机运行；<code>24×24</code> 等数值出自 WCAG 2.2，具体产品是否适用需结合行业规范与客户合同判断。文中 C++ 片段为按 Qt 6.8 API 的语法推演，本机没有 Qt 工具链，未编译；审计脚本已实际运行。截至 2026-12，以 WCAG 2.2、Qt 6.8 LTS 官方文档为准。</li></ol>`,46)])])}const h=e(s,[["render",d]]);export{p as __pageData,h as default};
