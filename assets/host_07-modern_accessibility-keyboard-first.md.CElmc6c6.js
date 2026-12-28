import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const b=JSON.parse('{"title":"可访问性与键盘优先：Qt 上位机的焦点、读屏、对比度与自动化验收","description":"从鼠标失灵导致产线停摆、图标按钮读屏念不出、状态只靠红绿区分三个现场切入，把 WCAG 2.2 AA 换成可测阈值，讲 Qt/QML 的无障碍语义、焦点管理、颜色之外的状态编码，并给出可运行的对比度与焦点审计 Demo。","frontmatter":{"title":"可访问性与键盘优先：Qt 上位机的焦点、读屏、对比度与自动化验收","description":"从鼠标失灵导致产线停摆、图标按钮读屏念不出、状态只靠红绿区分三个现场切入，把 WCAG 2.2 AA 换成可测阈值，讲 Qt/QML 的无障碍语义、焦点管理、颜色之外的状态编码，并给出可运行的对比度与焦点审计 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/07-modern/accessibility-keyboard-first.md","filePath":"host/07-modern/accessibility-keyboard-first.md","lastUpdated":1798321525000}'),u={name:"host/07-modern/accessibility-keyboard-first.md"};function r(c,t,d,l,i,s){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">上位机 · 07 现代架构与框架</div><h1>可访问性与键盘优先：Qt 上位机的焦点、读屏、对比度与自动化验收</h1><p class="doc-lead">可访问性常被当成“合规项”，直到现场鼠标坏了、操作员只能等换鼠标，或色觉异常的师傅分不清红绿状态，才发现它其实是可用性底线。上位机还多了一层约束：戴手套、强光、远距离、单人值守、不能误触。本文把 WCAG 2.2 的抽象条款翻成可测阈值，讲清 Qt/QML 的无障碍语义、键盘焦点的可达性、颜色之外的编码方式与自动化审计，并给出一个能直接运行的对比度、焦点与状态编码检查 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MOD-A11Y</span><span class="chip">维度：07 · 可访问性与键盘优先</span><span class="chip tone-brand">基线：Qt 6.8 LTS · WCAG 2.2 AA · QAccessible</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="工程现场-鼠标一坏-产线停摆" tabindex="-1">工程现场：鼠标一坏，产线停摆 <a class="header-anchor" href="#工程现场-鼠标一坏-产线停摆" aria-label="Permalink to &quot;工程现场：鼠标一坏，产线停摆&quot;">​</a></h2><p>一条包装线上位机只有触摸屏加鼠标。某班鼠标失灵，确认告警只能双击列表行再点弹窗里的“确认”，而弹窗焦点不在按钮上；Tab 键只在两个输入框间来回跳，怎么按都到不了确认按钮，最后停线十分钟换鼠标。同期还有三类投诉：工具栏几个纯图标按钮被读屏统一念成“按钮”，视障支持团队无法使用；正常/告警/离线状态只靠绿、黄、灰圆点区分，一位红绿色觉异常的操作员在强光下频繁看错；深色主题里灰色提示文字几乎融进背景，夜间值班看不清。</p><p>这些问题单看都不是“功能缺陷”，叠加起来却直接决定现场能不能操作。可访问性在这里不是给少数人用的附加模式，而是<strong>不用鼠标、看不清颜色、听读屏、放大字体时仍然能完成关键任务</strong>的系统性质。上位机还有自己的场景约束：戴手套时点击目标要更大，强光下对比度要更高，报警可能要求限时确认，键盘快捷键要避免误触；这些都应落成可检查的阈值和流程。</p><h2 id="把-wcag-2-2-aa-换成可测阈值" tabindex="-1">把 WCAG 2.2 AA 换成可测阈值 <a class="header-anchor" href="#把-wcag-2-2-aa-换成可测阈值" aria-label="Permalink to &quot;把 WCAG 2.2 AA 换成可测阈值&quot;">​</a></h2><p>WCAG 2.2 针对 Web 内容，原生桌面应用不能简单声称“符合 WCAG”，但其成功准则可作设计基线与验收语言。对工控上位机最有用的几条：普通文字对比度至少 4.5:1，大号文字（约 18pt 或 14pt 粗体）与 UI 图形至少 3:1；不能只靠颜色传达信息；所有功能可仅用键盘完成；焦点可见、顺序合理、无键盘陷阱；文字放大 200% 不丢内容；点击目标不小于 24×24 CSS 像素（AA 要求，工控触摸通常还需更大）。</p><p>拿到具体数字后，争议会少很多。灰色提示算出来只有 2.54:1，普通字号直接不合格；把警告文字从 <code>#D97706</code> 加深到 <code>#B45309</code> 就能过 4.5:1（以实际计算为准）。对比度只是门槛：达到 4.5:1 的文字在强光、低质量屏幕与防眩膜下仍可能难读，现场应留余量。</p><div class="table-wrap"><table class="data"><caption>表 1 · WCAG 2.2 条款与上位机场景映射（条件：Qt 6.8 桌面端；WCAG 用于 Web 内容，此处借作验收基线）</caption><thead><tr><th>条款</th><th>上位机对应场景</th><th>可测阈值或做法</th></tr></thead><tbody><tr><td>1.4.3 / 1.4.11 对比度</td><td>正文、提示、按钮文字、焦点环、图表线、图标边框</td><td>普通文字 ≥ 4.5:1；大字与 UI 图形 ≥ 3:1；表格与图表单独算</td></tr><tr><td>1.4.1 颜色使用</td><td>告警等级、设备在线/离线、选中行、曲线分组</td><td>颜色之外至少再有一种提示：图标、文字、形状/纹理、位置</td></tr><tr><td>2.1.1 / 2.1.2 键盘与陷阱</td><td>确认告警、切页、导出、关闭弹窗、退出全屏</td><td>主流程全键盘可完成；弹窗 Tab 循环且有 Esc 出口</td></tr><tr><td>2.4.3 / 2.4.7 焦点顺序与可见焦点</td><td>Tab 顺序、弹窗返回、报警弹窗抢焦点</td><td>顺序符合视觉与任务流；焦点环 3:1 且不被裁切；关闭后焦点回到触发点</td></tr><tr><td>2.5.8 目标尺寸（WCAG 2.2 AA）</td><td>工具栏小图标、表格行操作、触摸屏确认按钮</td><td>≥ 24×24 CSS 像素；触摸/戴手套场景另行放大并拉开间距</td></tr><tr><td>4.1.2 名称、角色、值</td><td>图标按钮、自定义曲线控件、开关、表格</td><td>读屏能读出名称、角色与当前值/状态，动态变化可感知</td></tr></tbody></table></div><div class="callout note"><div class="callout-title">先做“关键任务可达”，再谈全面合规</div><p>不必一上来按全部准则逐项改造。先选三条关键任务——连接设备、确认告警、导出记录——要求“仅键盘、读屏、200% 缩放、单色显示”四种条件下都能完成，再覆盖其余界面。关键路径可用，比漂亮的合规清单更能改变现场体验。</p></div><h2 id="qt-与-qml-的无障碍语义-名字、角色、状态" tabindex="-1">Qt 与 QML 的无障碍语义：名字、角色、状态 <a class="header-anchor" href="#qt-与-qml-的无障碍语义-名字、角色、状态" aria-label="Permalink to &quot;Qt 与 QML 的无障碍语义：名字、角色、状态&quot;">​</a></h2><p>Qt 把无障碍信息经平台桥接给辅助技术：Windows 上是 UI Automation，Linux 上是 AT-SPI，macOS 上是 NSAccessibility。读屏软件读到什么，取决于控件暴露的“名称、角色、值/状态、关系”。对标准控件，Qt 通常能根据文本和类型推断：一个带文字“确认告警”的 <code>QPushButton</code>，角色是按钮，名称来自文字。问题几乎都出在非标准与纯图标控件上：图标按钮没有名称；自绘曲线、仪表、状态灯继承成通用面板，读屏只读出无意义的“面板”；图片模拟的复选框不通知状态变化。此时必须显式提供语义。</p><p>Widgets 侧可用 <code>setAccessibleName()</code>、<code>setAccessibleDescription()</code>，<code>QLabel::setBuddy()</code> 把标签与输入控件关联；复杂自绘控件需要实现 <code>QAccessibleInterface</code> 并通过 <code>QAccessible::installFactory()</code> 注册工厂，动态变化时发送可访问性事件让读屏刷新。QML 侧在可交互元素上设置 <code>Accessible.name</code>、<code>Accessible.description</code>、<code>Accessible.role</code>，按钮类还要设置 <code>Accessible.checkable</code>/<code>checked</code> 等状态，并在 <code>Accessible.onPressAction</code> 中响应读屏的“激活”动作；装饰图片设为 <code>Accessible.ignored: true</code>。图标按钮的 <code>Accessible.name</code> 应描述动作（“导出当前曲线”）而不是图标形状（“下载箭头”）。</p><pre><code>
// Widgets：图标按钮必须有可读名称；自定义曲线控件暴露摘要。
btnExport-&gt;setIcon(QIcon(&quot;:/icons/export.svg&quot;));
btnExport-&gt;setAccessibleName(tr(&quot;Export trend data&quot;));
btnExport-&gt;setAccessibleDescription(tr(&quot;Opens the export dialog for the visible time range&quot;));
btnExport-&gt;setToolTip(tr(&quot;Export trend data&quot;));

// 动态状态变化时通知辅助技术（事件枚举以锁定 Qt 版本为准）
QAccessibleEvent nameEvt(btnExport, QAccessible::NameChanged);
QAccessible::updateAccessibility(&amp;nameEvt);

// QML：图标按钮 + 状态开关 + 自定义图表摘要
Image {
    source: &quot;qrc:/icons/alarm.svg&quot;
    Accessible.role: Accessible.Button
    Accessible.name: qsTr(&quot;Acknowledge alarm %1&quot;).arg(alarm.deviceId)
    Accessible.description: qsTr(&quot;Current severity: %1&quot;).arg(alarm.severityText)
    Accessible.onPressAction: root.acknowledge(alarm.id)
}
CheckBox {
    text: qsTr(&quot;Mute audible alarm&quot;)
    Accessible.description: qsTr(&quot;Silences the buzzer; visual alarms stay active&quot;)
}
</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 常见控件的无障碍语义与易漏点（条件：Qt Widgets 与 Qt Quick 混合项目；读屏实测以目标平台辅助技术为准）</caption><thead><tr><th>控件/场景</th><th>需要的语义</th><th>常见遗漏</th></tr></thead><tbody><tr><td>图标按钮</td><td>名称=动作，描述=结果或范围</td><td>只设 tooltip 不设 accessibleName；图标文件名当名称</td></tr><tr><td>自绘曲线/仪表</td><td>角色、名称、当前值摘要、可选的文本数据表</td><td>继承通用角色；读屏读不出趋势与越限</td></tr><tr><td>开关/复选框</td><td>名称 + 勾选状态 + 激活动作</td><td>用图片模拟，状态不更新；读屏不知道当前开/关</td></tr><tr><td>表格</td><td>列头名称、行号、排序与选中状态</td><td>只给数值不给列头；行操作按钮无上下文名称</td></tr><tr><td>告警与提示</td><td>等级、来源、时间、可确认；重要变化可感知</td><td>只弹窗不聚焦；自动消失过快；读屏无提示</td></tr></tbody></table></div><h2 id="键盘优先与焦点管理-不用鼠标走完整流程" tabindex="-1">键盘优先与焦点管理：不用鼠标走完整流程 <a class="header-anchor" href="#键盘优先与焦点管理-不用鼠标走完整流程" aria-label="Permalink to &quot;键盘优先与焦点管理：不用鼠标走完整流程&quot;">​</a></h2><p>键盘可用的起点是正确的焦点链。Widgets 中设置 <code>Qt::StrongFocus</code> 或 <code>Qt::TabFocus</code> 让控件进入 Tab 链，用 <code>setTabOrder()</code> 纠正视觉顺序；自定义控件若只响应鼠标、不处理按键，就必须补上焦点与按键逻辑。QML 中可交互元素设 <code>activeFocusOnTab: true</code>；弹窗出现时把初始焦点放到最合理的位置，关闭后还给触发按钮。模态弹窗内 Tab 循环、Esc 关闭、Enter 触发默认动作，不能出现“进去出不来”的陷阱，也不能让报警弹窗在用户输入时抢走焦点导致误确认。</p><p>快捷键要与菜单、工具栏、命令面板共享同一份命令定义，避免菜单写 Ctrl+S、工具栏写 Ctrl+Shift+S 的错位；键位设计、冲突检测与改键属于命令系统。可访问性只强调四点：仅鼠标可做的操作都有键盘路径；焦点样式不能去掉（不要用 <code>outline: none</code> 抹掉焦点却不给替代样式）；单键快捷键在输入框中不触发；快捷键可查看、可重映射、可恢复默认。不要用 Tab 切换业务焦点，否则读屏用户会被困在输入框里；表格内方向键导航要明确，必要时提供“进入/离开表格”按键。</p><p>验收方法很土但有效：拔掉鼠标，从登录开始用键盘完成连接设备、筛选与确认告警、打开趋势、导出、切主题、关闭程序，记录卡住的位置；再开读屏（Windows 的 Narrator/NVDA、Linux 的 Orca）走主流程，检查焦点移动是否念出有意义的名称与状态；最后在 200% 字体和窄窗口下重复。任何“必须用鼠标”或“念出来不知道在哪”的点都记成缺陷。</p><div class="callout warn"><div class="callout-title">别让“隐藏的悬停操作”成为唯一入口</div><p>只在鼠标悬停时出现的行内按钮、右键菜单里才有的关键动作、双击表格行才能打开的详情，对键盘与触摸用户都等于不存在。关键操作至少要有一种常驻可见入口，并在菜单或快捷键中可达；悬停提示与右键菜单可以作为加速手段，但不能是唯一通道。</p></div><h2 id="颜色之外的编码、字体与可读性" tabindex="-1">颜色之外的编码、字体与可读性 <a class="header-anchor" href="#颜色之外的编码、字体与可读性" aria-label="Permalink to &quot;颜色之外的编码、字体与可读性&quot;">​</a></h2><p>“不要只靠颜色”在上位机尤其重要：红绿状态灯在色觉异常、单色打印、强光反射和低质量屏幕上都会失效。冗余线索包括图标形状（▲ 警告、○ 离线、✓ 已确认）、文字标签、填充/描边/纹理、位置与排序、数值本身。告警等级不能只靠颜色深浅区分，越严重的告警应在顺序、文案与声音上也有层次；选中行除了底色还要有左侧标记或勾选。图表曲线除颜色外应有实线/虚线/点划线与数据点形状区分。</p><p>对比度问题多出在“次级文字”和“装饰性线条”：浅灰提示、占位符、禁用态、图表网格、分隔线最容易低于阈值。文本对比度不足时优先加深文字或调整背景，而不是减小字号；大字与粗体虽可按 3:1 放宽，但现场远距离阅读不等于可以无限降低对比。焦点框需在浅色与深色主题下都保持 ≥3:1 且不被容器裁切。字体缩放方面，布局用相对约束，不要给文本控件写死高度；至少验证 125%、150%、200% 与 4K 分数缩放。</p><div class="table-wrap"><table class="data"><caption>表 3 · 状态编码的冗余设计（条件：告警/设备状态在浅色与深色主题、黑白打印、色觉异常条件下都要可辨）</caption><thead><tr><th>状态</th><th>颜色（仅作辅助）</th><th>形状/图标</th><th>文字与其它线索</th><th>审计结论</th></tr></thead><tbody><tr><td>严重告警</td><td>红</td><td>▲ 填充三角</td><td>“严重”、置顶排序、可听提示</td><td>通过：颜色+图标+文字+排序</td></tr><tr><td>设备正常</td><td>绿</td><td>无</td><td>无</td><td>不通过：仅颜色</td></tr><tr><td>设备离线</td><td>灰</td><td>○ 空心圆</td><td>“离线”、末次通信时间</td><td>通过：颜色+图标+文字</td></tr><tr><td>选中行</td><td>蓝底</td><td>无</td><td>无</td><td>不通过：仅底色</td></tr></tbody></table></div><h2 id="可运行-demo-对比度、焦点可达性与状态编码审计" tabindex="-1">可运行 Demo：对比度、焦点可达性与状态编码审计 <a class="header-anchor" href="#可运行-demo-对比度、焦点可达性与状态编码审计" aria-label="Permalink to &quot;可运行 Demo：对比度、焦点可达性与状态编码审计&quot;">​</a></h2><p>下面的 Demo 用纯 Python 标准库做四项静态审计：计算 10 组前景/背景对比度，区分普通文字 4.5、大字与 UI 图形 3.0 两档；沿 Tab 顺序做广度优先遍历，找键盘陷阱与不可达控件；检查可访问名称缺失与泛化名称；最后检查状态编码是否只有颜色。它是设计规范与控件清单的“可执行版本”，不读取 Qt 对象树，也不能替代真机读屏测试。运行环境为 Python 3.12.14（2026-12-26），输出为实际运行结果。</p><pre><code>
&quot;&quot;&quot;Accessibility audit: WCAG contrast, focus reachability, names, color-only cues.&quot;&quot;&quot;
import sys
from collections import deque

PALETTE = [
    (&quot;正文&quot;, &quot;#1F2937&quot;, &quot;#FFFFFF&quot;, 14, &quot;normal&quot;),
    (&quot;次级说明&quot;, &quot;#9CA3AF&quot;, &quot;#FFFFFF&quot;, 13, &quot;normal&quot;),
    (&quot;主按钮文字&quot;, &quot;#FFFFFF&quot;, &quot;#2563EB&quot;, 14, &quot;normal&quot;),
    (&quot;告警横幅文字&quot;, &quot;#FFFFFF&quot;, &quot;#DC2626&quot;, 14, &quot;normal&quot;),
    (&quot;警告文字&quot;, &quot;#D97706&quot;, &quot;#FFFFFF&quot;, 14, &quot;normal&quot;),
    (&quot;警告大标题&quot;, &quot;#D97706&quot;, &quot;#FFFFFF&quot;, 24, &quot;large&quot;),
    (&quot;链接（浅灰底）&quot;, &quot;#3B82F6&quot;, &quot;#F3F4F6&quot;, 14, &quot;normal&quot;),
    (&quot;焦点环&quot;, &quot;#2563EB&quot;, &quot;#FFFFFF&quot;, 0, &quot;ui&quot;),
    (&quot;图表网格&quot;, &quot;#CBD5E1&quot;, &quot;#FFFFFF&quot;, 0, &quot;ui&quot;),
    (&quot;深色底说明&quot;, &quot;#94A3B8&quot;, &quot;#0F172A&quot;, 13, &quot;normal&quot;),
]

# id, tabbable, next control in Tab order, role
CONTROLS = [
    (&quot;toolbar.connect&quot;, True, &quot;toolbar.export&quot;, &quot;button&quot;),
    (&quot;toolbar.export&quot;, True, &quot;tabs.alarms&quot;, &quot;button&quot;),
    (&quot;tabs.alarms&quot;, True, &quot;table.alarms&quot;, &quot;tab&quot;),
    (&quot;table.alarms&quot;, True, &quot;btn.ack&quot;, &quot;table&quot;),
    (&quot;btn.ack&quot;, True, &quot;btn.advanced&quot;, &quot;button&quot;),
    (&quot;btn.advanced&quot;, True, &quot;dialog.advanced&quot;, &quot;button&quot;),
    (&quot;dialog.advanced&quot;, True, &quot;dialog.advanced&quot;, &quot;button&quot;),
    (&quot;status.help&quot;, True, &quot;toolbar.connect&quot;, &quot;button&quot;),
    (&quot;btn.legend&quot;, False, &quot;toolbar.connect&quot;, &quot;button&quot;),
]
START = &quot;toolbar.connect&quot;
FOCUSABLE = {&quot;button&quot;, &quot;tab&quot;, &quot;table&quot;, &quot;chart&quot;}

NAMES = [
    (&quot;toolbar.connect&quot;, &quot;连接设备&quot;, &quot;button&quot;),
    (&quot;toolbar.export&quot;, &quot;&quot;, &quot;button&quot;),
    (&quot;btn.ack&quot;, &quot;确认告警&quot;, &quot;button&quot;),
    (&quot;btn.advanced&quot;, &quot;高级设置&quot;, &quot;button&quot;),
    (&quot;status.help&quot;, &quot;帮助&quot;, &quot;button&quot;),
    (&quot;btn.legend&quot;, &quot;图例&quot;, &quot;button&quot;),
    (&quot;btn.refresh&quot;, &quot;按钮&quot;, &quot;button&quot;),
    (&quot;chart.trend&quot;, &quot;&quot;, &quot;chart&quot;),
]

STATUS = [
    (&quot;alarm.critical&quot;, &quot;red&quot;, &quot;▲&quot;, &quot;严重&quot;, &quot;filled-triangle&quot;),
    (&quot;alarm.warning&quot;, &quot;amber&quot;, &quot;▲&quot;, &quot;告警&quot;, &quot;filled-triangle&quot;),
    (&quot;state.normal&quot;, &quot;green&quot;, &quot;&quot;, &quot;&quot;, &quot;&quot;),
    (&quot;state.offline&quot;, &quot;gray&quot;, &quot;○&quot;, &quot;离线&quot;, &quot;&quot;),
    (&quot;state.acked&quot;, &quot;blue&quot;, &quot;✓&quot;, &quot;已确认&quot;, &quot;&quot;),
    (&quot;row.selected&quot;, &quot;blue&quot;, &quot;&quot;, &quot;&quot;, &quot;&quot;),
]

THRESHOLD = {&quot;normal&quot;: 4.5, &quot;large&quot;: 3.0, &quot;ui&quot;: 3.0}


def rgb(hex_color):
    h = hex_color.lstrip(&quot;#&quot;)
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def luminance(hex_color):
    def lin(c):
        return c / 12.92 if c &lt;= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (lin(c) for c in rgb(hex_color))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(fg, bg):
    a, b = luminance(fg), luminance(bg)
    hi, lo = max(a, b), min(a, b)
    return (hi + 0.05) / (lo + 0.05)


def focus_audit():
    by_id = {c[0]: c for c in CONTROLS}
    seen = {START}
    q = deque([START])
    while q:
        cur = q.popleft()
        nxt = by_id[cur][2]
        if nxt not in seen:
            seen.add(nxt)
            q.append(nxt)
    traps = sorted(n for n in seen if by_id[n][2] == n)
    unreachable = [(c[0], &quot;focusPolicy=NoFocus&quot;) for c in CONTROLS if c[0] not in seen and not c[1]]
    unreachable += [(c[0], &quot;blocked by trap&quot;) for c in CONTROLS if c[0] not in seen and c[1]]
    return seen, traps, unreachable


def main():
    sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
    print(&quot;== Contrast audit (WCAG 2.2 AA) ==&quot;)
    c_pass = c_fail = 0
    for name, fg, bg, px, kind in PALETTE:
        ratio = contrast(fg, bg)
        need = THRESHOLD[kind]
        ok = ratio &gt;= need
        c_pass += ok
        c_fail += not ok
        print(f&quot;  [{&#39;PASS&#39; if ok else &#39;FAIL&#39;}] {kind:6} {px:&gt;2}px {name:8} &quot;
              f&quot;{fg} on {bg}  {ratio:5.2f}:1 (need {need})&quot;)

    print(f&quot;== Keyboard reachability (start: {START}) ==&quot;)
    seen, traps, unreachable = focus_audit()
    print(f&quot;  [{&#39;PASS&#39; if not traps and not unreachable else &#39;FAIL&#39;}] &quot;
          f&quot;reached_by_tab={len(seen)} controls={len(CONTROLS)}&quot;)
    for node in traps:
        print(f&quot;  [FAIL] focus trap: {node} -&gt; {node}&quot;)
    for node, why in unreachable:
        print(f&quot;  [FAIL] unreachable by Tab: {node} ({why})&quot;)

    print(&quot;== Accessible names ==&quot;)
    n_fail = 0
    for cid, name, role in NAMES:
        if not name:
            n_fail += 1
            print(f&quot;  [FAIL] missing accessible name: {cid} ({role})&quot;)
        elif name == &quot;按钮&quot;:
            print(f&quot;  [WARN] generic name &#39;{name}&#39;: {cid}&quot;)
    if n_fail == 0:
        print(&quot;  [PASS] all controls have names&quot;)

    print(&quot;== Status encoding (color must not be the only cue) ==&quot;)
    s_fail = 0
    for sid, color, icon, text, pattern in STATUS:
        cues = []
        if icon:
            cues.append(&quot;icon&quot;)
        if text:
            cues.append(&quot;text&quot;)
        if pattern:
            cues.append(&quot;pattern&quot;)
        ok = bool(cues)
        s_fail += not ok
        detail = &quot;color only&quot; if not cues else &quot;color+&quot; + &quot;+&quot;.join(cues)
        print(f&quot;  [{&#39;PASS&#39; if ok else &#39;FAIL&#39;}] {sid:15} color={color:5} {detail}&quot;)

    print(f&quot;== Summary: contrast {c_pass} pass/{c_fail} fail; focus &quot;
          f&quot;{len(traps)} traps/{len(unreachable)} unreachable; names {n_fail} fail; &quot;
          f&quot;color-only {s_fail} ==&quot;)


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下。对比度 10 组中 4 组不达标：浅灰提示 2.54:1、白底橙字警告 3.19:1（作为 24px 大字时达标，14px 不达标）、浅灰底蓝链接 3.34:1、图表网格 1.48:1。焦点遍历到达 7/9 个控件：<code>dialog.advanced</code> 的下一焦点指向自己形成陷阱，导致其后的 <code>status.help</code> 被挡在陷阱后；<code>btn.legend</code> 因 <code>NoFocus</code> 不可达。名称审计发现两个图标按钮/图表缺名称，一个按钮只叫“按钮”；状态编码中“设备正常”和“选中行”只靠颜色，不通过。</p><pre><code>
== Contrast audit (WCAG 2.2 AA) ==
  [PASS] normal 14px 正文       #1F2937 on #FFFFFF  14.68:1 (need 4.5)
  [FAIL] normal 13px 次级说明     #9CA3AF on #FFFFFF   2.54:1 (need 4.5)
  [PASS] normal 14px 主按钮文字    #FFFFFF on #2563EB   5.17:1 (need 4.5)
  [PASS] normal 14px 告警横幅文字   #FFFFFF on #DC2626   4.83:1 (need 4.5)
  [FAIL] normal 14px 警告文字     #D97706 on #FFFFFF   3.19:1 (need 4.5)
  [PASS] large  24px 警告大标题    #D97706 on #FFFFFF   3.19:1 (need 3.0)
  [FAIL] normal 14px 链接（浅灰底）  #3B82F6 on #F3F4F6   3.34:1 (need 4.5)
  [PASS] ui      0px 焦点环      #2563EB on #FFFFFF   5.17:1 (need 3.0)
  [FAIL] ui      0px 图表网格     #CBD5E1 on #FFFFFF   1.48:1 (need 3.0)
  [PASS] normal 13px 深色底说明    #94A3B8 on #0F172A   6.96:1 (need 4.5)
== Keyboard reachability (start: toolbar.connect) ==
  [FAIL] reached_by_tab=7 controls=9
  [FAIL] focus trap: dialog.advanced -&gt; dialog.advanced
  [FAIL] unreachable by Tab: btn.legend (focusPolicy=NoFocus)
  [FAIL] unreachable by Tab: status.help (blocked by trap)
== Accessible names ==
  [FAIL] missing accessible name: toolbar.export (button)
  [WARN] generic name &#39;按钮&#39;: btn.refresh
  [FAIL] missing accessible name: chart.trend (chart)
== Status encoding (color must not be the only cue) ==
  [PASS] alarm.critical  color=red   color+icon+text+pattern
  [PASS] alarm.warning   color=amber color+icon+text+pattern
  [FAIL] state.normal    color=green color only
  [PASS] state.offline   color=gray  color+icon+text
  [PASS] state.acked     color=blue  color+icon+text
  [FAIL] row.selected    color=blue  color only
== Summary: contrast 6 pass/4 fail; focus 1 traps/2 unreachable; names 2 fail; color-only 2 ==
</code></pre><p>验证方式：把失败色对换成达标颜色（如警告 <code>#B45309</code>、链接 <code>#1D4ED8</code>、网格 <code>#64748B</code>），确认对应项转绿；把 <code>dialog.advanced</code> 的下一焦点改为 <code>status.help</code>、<code>btn.legend</code> 的 <code>tabbable</code> 改为 <code>True</code>，确认 <code>reached_by_tab=9</code> 且无陷阱；给空名称控件补名称、<code>btn.refresh</code> 改成“刷新当前页”；给“设备正常”补 <code>○/正常</code>、选中行加勾选，确认只剩 0 个仅颜色项。Demo 的焦点模型只沿“下一焦点”线性推进，真实 Qt 焦点链还会受窗口、代理、Tab 顺序与禁用态影响，需真机验证。</p><h2 id="验收清单与常见反例" tabindex="-1">验收清单与常见反例 <a class="header-anchor" href="#验收清单与常见反例" aria-label="Permalink to &quot;验收清单与常见反例&quot;">​</a></h2><p>常见反例有四类：颜色在设计稿里够用，强光或色觉异常下就失效；键盘只做 Tab，对话框没出口、关闭后焦点丢失；读屏念了但没用，图标按钮念成“按钮”、曲线只念“面板”；放大就乱，200% 时按钮被裁。共同点是只在默认主题、字号与鼠标操作下验证过。验收要把输入方式、显示条件与主题作为矩阵维度，而不是最后加一轮抽查。</p><ol class="steps"><li><strong>挑关键任务</strong>：连接设备、确认告警、查看/导出趋势三条主流程先做到可用，再扩展。</li><li><strong>量对比度</strong>：正文、提示、按钮、焦点环、图表线、状态图标逐项计算；普通文字 4.5:1、大字与 UI 3:1。</li><li><strong>补语义</strong>：图标按钮、自绘曲线、仪表、开关、表格补可访问名称、角色、值/状态与上下文。</li><li><strong>键盘走全流程</strong>：拔掉鼠标，从登录到退出；检查 Tab 顺序、焦点可见、弹窗出口、关闭后焦点归还、无单键误触。</li><li><strong>读屏实测</strong>：用目标平台读屏软件走关键任务，记录念不出的控件与状态变化，不只看静态名称。</li><li><strong>颜色之外再编码</strong>：告警、在线/离线、选中、曲线分组至少再加图标、文字、形状之一；做一次灰度或单色打印检查。</li><li><strong>缩放与主题矩阵</strong>：125%/150%/200%、浅色/深色、高对比、4K、窄窗口、触摸/戴手套逐项走查；控件 ID、颜色对、Tab 边与状态编码纳入审计脚本与评审。</li></ol><div class="callout warn"><div class="callout-title">自动化审计只能覆盖“能算的”，不能替代真机读屏</div><p>对比度、名称缺失、焦点图与颜色冗余可以脚本化，但“读屏念出来是否让人明白”“焦点移动是否符合任务直觉”“200% 时布局是否还能用”必须由人实测。脚本把可计算的错误拦在提交前；只跑脚本通过就宣称无障碍达标，和只做单元测试就宣称系统可靠一样不可信。</p></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>W3C, <em>Web Content Accessibility Guidelines (WCAG) 2.2</em>（标准规范，A）：对比度 1.4.3、非文字对比 1.4.11、颜色使用 1.4.1、键盘 2.1.1/2.1.2、焦点 2.4.3/2.4.7、目标尺寸 2.5.8、名称角色值 4.1.2 等条款与等级定义。<a href="https://www.w3.org/TR/WCAG22/" target="_blank" rel="noopener">w3.org</a></li><li>W3C WAI, <em>ARIA Authoring Practices Guide (APG)</em>（行业指南，B）：对话框、菜单、表格、快捷键等交互模式与焦点管理参考；用于桌面端时需按 Qt 控件能力裁剪。<a href="https://www.w3.org/WAI/ARIA/apg/" target="_blank" rel="noopener">w3.org</a></li><li>Qt Group, <em>Accessibility</em>（官方文档，A）：Qt 无障碍架构、<code>QAccessible</code> 接口、平台桥接与测试工具说明。<a href="https://doc.qt.io/qt-6/accessible.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QAccessible</em> 与 <em>Accessible QML Type</em>（官方文档，A）：可访问名称/描述/角色、事件与 QML 的 <code>Accessible</code> 附加属性。<a href="https://doc.qt.io/qt-6/qaccessible.html" target="_blank" rel="noopener">doc.qt.io</a> · <a href="https://doc.qt.io/qt-6/qml-qtquick-accessible.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QWidget::setTabOrder</em> 与 Qt Style Sheets 文档（官方文档，A）：Tab 顺序、焦点策略与焦点样式的实现边界。<a href="https://doc.qt.io/qt-6/qwidget.html#setTabOrder" target="_blank" rel="noopener">doc.qt.io</a></li><li>WebAIM, <em>Contrast Checker</em>（工具说明，B）：WCAG 对比度公式与 4.5:1/3:1 阈值的手工核算工具，用于交叉验证 Demo 数值。<a href="https://webaim.org/resources/contrastchecker/" target="_blank" rel="noopener">webaim.org</a></li><li>本页 Demo 与项目现场复盘（工程经验，D）：调色板、控件焦点图、状态编码为审计示例；对比度与审计输出为本机 2026-12-26 使用 Python 3.12.14 的实际运行结果；鼠标失灵与现场投诉为匿名化复盘。</li></ol><p><strong>边界：</strong>WCAG 2.2 针对 Web 内容，本文将其条款作为 Qt 原生桌面应用的验收参照，不构成法律意义上的合规声明；合规义务需按行业、地区与客户合同确认。Demo 的对比度计算按 WCAG 相对亮度公式实现，未考虑透明叠加、渐变、抗锯齿与屏幕实测亮度；焦点模型是线性简化，未覆盖模态窗口、QAbstractItemView 内部导航、代理控件与禁用态。读屏行为依赖平台与辅助技术版本（Windows UI Automation、Linux AT-SPI、macOS NSAccessibility），Qt 桥接支持程度需按锁定版本与目标平台实测；本文未覆盖语音输入、开关控制、认知障碍与本地化无障碍法规。</p>`,36)])])}const p=o(u,[["render",r]]);export{b as __pageData,p as default};
