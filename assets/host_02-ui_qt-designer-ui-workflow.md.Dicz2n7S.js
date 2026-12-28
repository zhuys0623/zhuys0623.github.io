import{_ as e,o,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"Qt Designer 与 .ui 工作流：控件晋升、uic 与运行时加载","description":"从一次改控件名后自动连接静默失效、晋升控件缺头文件的现场出发，讲清 .ui 的 XML 结构、uic 生成代码的三种用法、retranslateUi、控件晋升与 QUiLoader 的边界，并给出可运行的 .ui 结构审计 Demo 与单继承 C++ 骨架。","frontmatter":{"title":"Qt Designer 与 .ui 工作流：控件晋升、uic 与运行时加载","description":"从一次改控件名后自动连接静默失效、晋升控件缺头文件的现场出发，讲清 .ui 的 XML 结构、uic 生成代码的三种用法、retranslateUi、控件晋升与 QUiLoader 的边界，并给出可运行的 .ui 结构审计 Demo 与单继承 C++ 骨架。","outline":[2,3]},"headers":[],"relativePath":"host/02-ui/qt-designer-ui-workflow.md","filePath":"host/02-ui/qt-designer-ui-workflow.md","lastUpdated":1798321525000}'),i={name:"host/02-ui/qt-designer-ui-workflow.md"};function c(a,t,r,u,s,l){return o(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">HOST · 02 · 界面、交互与可视化</div><h1>Qt Designer 与 .ui 工作流：控件晋升、uic 与运行时加载</h1><p class="doc-lead">Qt Designer 让界面“画”出来，但 .ui 不是图片，而是一份会被 uic 翻译成 C++ 的 XML 契约：控件名决定生成的成员，晋升控件决定包含哪个头文件，连接与自动连接决定点击后调用谁。现场常见的事故是：改了按钮名，编译通过、点击却没反应；晋升控件头文件没写，uic 生成失败；运行时用 QUiLoader 加载带自定义控件的表单，返回空指针只说“加载失败”。本文把 .ui 的结构、生成代码的用法、晋升与插件、运行时加载的边界一次讲清，并给出可实跑的 .ui 审计 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-UI-DESIGNER</span><span class="chip">维度：.ui / 控件晋升 / uic</span><span class="chip">对象：Qt Widgets 上位机 · Qt 6.8 LTS · C++17</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">.ui 工作流的三条底线</div><ul><li><strong>.ui 是源码，不是二进制资源：</strong>它生成 <code>Ui::X</code> 代码，进版本管理、进评审；控件 <code>objectName</code> 是生成成员、样式选择器、测试定位与自动连接的共同契约，改名要当 API 变更处理。</li><li><strong>优先显式连接：</strong><code>on_&lt;控件名&gt;_&lt;信号名&gt;</code> 自动连接依赖运行时按名字匹配，重命名或拼错只会在控制台留警告；新代码用 <code>connect()</code>，<code>setupUi()</code> 后立刻连好。</li><li><strong>晋升控件靠头文件，运行时加载靠插件：</strong><code>Promote to...</code> 让 uic 包含自定义类头文件并实例化它；<code>QUiLoader</code> 加载含自定义控件的 .ui 默认会失败，要么子类化 <code>createWidget()</code>，要么在可信目录注册插件，且只加载可信 .ui。</li></ul></div><h2 id="工程现场-改了一个按钮名-点击就没反应" tabindex="-1">工程现场：改了一个按钮名，点击就没反应 <a class="header-anchor" href="#工程现场-改了一个按钮名-点击就没反应" aria-label="Permalink to &quot;工程现场：改了一个按钮名，点击就没反应&quot;">​</a></h2><p>某配方编辑页由 Qt Designer 设计，按钮叫 <code>applyButton</code>，代码里只有一个槽 <code>on_applyButton_clicked()</code>，靠 uic 生成的 <code>connectSlotsByName</code> 自动接上。后来设计者把按钮改成 <code>btnApply</code> 以便与工具栏动作统一，槽名没改；代码顺利编译，界面也能显示，测试却是在测试代码里直接调用槽函数，于是“全绿”通过。现场操作员点“应用”没有任何反应，日志里只有一行容易被忽略的 Qt 警告：<code>QMetaObject::connectSlotsByName: No matching signal for on_btnApply_clicked()</code>。另一处，页面用了一个自定义仪表控件 <code>GaugeWidget</code>，设计师只做了 <code>Promote to...</code>，头文件栏留空，结果 uic 生成的头文件里没有包含 <code>gaugewidget.h</code>，编译报 “GaugeWidget does not name a type”。</p><p>两起事故的根因都是“把 .ui 当静态图”：一个是对象名变更没有被当成契约变更，一个是晋升控件的 class 与 header 没成对维护。要减少这类问题，得先知道 uic 到底生成了什么、运行时加载又做了什么。</p><h2 id="ui-的结构与-uic-一份-xml-怎样变成-c" tabindex="-1">.ui 的结构与 uic：一份 XML 怎样变成 C++ <a class="header-anchor" href="#ui-的结构与-uic-一份-xml-怎样变成-c" aria-label="Permalink to &quot;.ui 的结构与 uic：一份 XML 怎样变成 C++&quot;">​</a></h2><p>.ui 文件用 XML 描述控件树：<code>&lt;widget class=&quot;QWidget&quot; name=&quot;RecipeEditor&quot;&gt;</code> 是根控件，内部有 <code>&lt;layout&gt;</code>、<code>&lt;item&gt;</code>、子 <code>&lt;widget&gt;</code> 与 <code>&lt;property&gt;</code>；<code>&lt;customwidgets&gt;</code> 声明晋升控件，<code>&lt;connections&gt;</code> 声明信号槽连接。在编译期，uic 读取它并生成 <code>ui_*&lt;form&gt;.h</code>：一个 <code>Ui::X</code> 结构体，包含所有命名控件的指针、布局与动作组，以及两个成员函数——<code>setupUi(QWidget*)</code> 负责构造并摆放整棵树、连好连接；<code>retranslateUi(QWidget*)</code> 负责把所有可翻译文本重新设一遍。CMake 中把 .ui 放进 <code>qt_add_executable()</code> 的源文件列表并开启 <code>CMAKE_AUTOUIC</code>，或在需要自定义生成路径与包含前缀时用 <code>qt_add_ui()</code>；生成物位于构建目录，不要提交进仓库，也不要手改。</p><p>编译期之外还有运行期路线：<code>QUiLoader</code>（Qt UiTools 模块）在运行时读 <code>QIODevice</code> 中的 .ui，动态构造控件树并返回顶层 <code>QWidget*</code>，失败返回空指针，用 <code>errorString()</code> 取原因。它适合“界面随配置换一版”“插件平台按资源文件加载页面”的场景，但运行时加载的自定义控件默认不被认识，需要处理插件路径或重写 <code>createWidget()</code>，且文档明确警告：只加载可信来源的表单，不可信 .ui 可能带来拒绝服务、界面欺骗与意外插件加载。两条路线怎么选，见表 1。</p><div class="table-wrap"><table class="data"><caption>表 1 · 编译期 uic 与运行期 QUiLoader 的边界（条件：Qt 6.8；运行期路线需 Qt UiTools 模块）</caption><thead><tr><th>维度</th><th>编译期 uic</th><th>运行期 QUiLoader</th></tr></thead><tbody><tr><td>代码形态</td><td>生成 Ui::X 结构体与 setupUi/retranslateUi</td><td>读 .ui 后动态构造 QWidget 树</td></tr><tr><td>类型检查</td><td>编译期检查成员、头文件与类型</td><td>失败多为运行时 nullptr + errorString()</td></tr><tr><td>自定义控件</td><td>晋升并包含头文件即可</td><td>默认不认识，需 createWidget/插件路径</td></tr><tr><td>语言切换</td><td>在 changeEvent 中调 retranslateUi</td><td>默认不自动重译，可 setLanguageChangeEnabled(true)</td></tr><tr><td>可改性与安全</td><td>随程序发布，改动受版本与评审控制</td><td>可热改界面；只允许加载可信 .ui 与可信插件路径</td></tr><tr><td>适合</td><td>常规窗口、需要编译期安全与测试</td><td>可配置页面、插件化工作台、原型探索</td></tr></tbody></table></div><h2 id="生成代码的三种用法-选单继承-指针成员留给库" tabindex="-1">生成代码的三种用法：选单继承，指针成员留给库 <a class="header-anchor" href="#生成代码的三种用法-选单继承-指针成员留给库" aria-label="Permalink to &quot;生成代码的三种用法：选单继承，指针成员留给库&quot;">​</a></h2><p>官方文档列出三种用法。<strong>直接法</strong>是在 <code>main</code> 或临时窗口里放一个 <code>Ui::X ui;</code>，调用 <code>ui.setupUi(widget)</code>，适合一次性小工具；缺点是业务槽与控件分离。<strong>单继承法</strong>是让窗口类继承 <code>QWidget</code>（或 <code>QDialog</code>），把 <code>Ui::X</code> 作为成员；槽与控件集中在一个类里，最常用于页面。<strong>多继承法</strong>同时继承 <code>QWidget</code> 与 <code>private Ui::X</code>，可以不加 <code>ui-&gt;</code> 直接访问控件，但继承层级变复杂，工程上使用较少。指针成员方案（<code>Ui::X *ui</code>）让头文件只做前向声明，改 .ui 不必让包含该头文件的所有源文件重编，官方建议在共享库或大型应用中使用。无论哪种，<code>setupUi(this)</code> 必须在访问控件前调用；析构函数若需要看到完整的 <code>Ui::X</code>，应放在包含生成头文件的源文件里定义。</p><p>语言切换依赖 <code>retranslateUi()</code>：重写 <code>changeEvent()</code>，收到 <code>QEvent::LanguageChange</code> 时调用；uic 生成的 <code>retranslateUi()</code> 会重新设置所有 <code>tr()</code> 文本，但不会自动调整布局尺寸，截图验收仍要覆盖长文本。运行期加载的表单默认不重译，需要调用 <code>QUiLoader::setLanguageChangeEnabled(true)</code>；这一点在运行时换语言的场景下经常被遗忘。生成代码里还会出现以 <code>_s</code> 或 <code>QStringLiteral</code> 字符串字面量保存的文本与对象名，它们是 uic 与翻译工具链的约定，不要手工改成业务数据。</p><h2 id="晋升控件与插件-designer-里-看得见-和-编得过-是两件事" tabindex="-1">晋升控件与插件：Designer 里“看得见”和“编得过”是两件事 <a class="header-anchor" href="#晋升控件与插件-designer-里-看得见-和-编得过-是两件事" aria-label="Permalink to &quot;晋升控件与插件：Designer 里“看得见”和“编得过”是两件事&quot;">​</a></h2><p>选择占位控件（例如 <code>QWidget</code> 或 <code>QComboBox</code> 的基类），右键 <strong>Promote to...</strong>，在对话框填 <code>Promoted class name</code> 与 <code>Header file</code>，之后保存的 .ui 会在 <code>&lt;customwidgets&gt;</code> 里写入 <code>class</code>、<code>extends</code> 与 <code>header</code>，并把相应控件改成晋升类。uic 看到晋升后会在生成头文件里包含 <code>header</code>、把成员声明为晋升类指针、用晋升类构造；因此头文件路径必须能在包含路径中找到，类必须可默认构造并继承占位基类，否则就是编译错误。<strong>只做晋升并不会让 Designer 在设计态画出真实外观</strong>：它仍显示占位控件；要让 Designer 真正认识控件并拖拽预览，需要编写 Qt Designer 自定义控件插件（<code>QDesignerCustomWidgetInterface</code> 与 <code>Q_PLUGIN_METADATA</code>），由项目与构建系统单独维护。</p><p>若用 <code>QUiLoader</code> 在运行期加载含晋升/自定义控件的 .ui，默认会失败，文档给两条路：继承 <code>QUiLoader</code> 并重写 <code>createWidget()</code>（以及必要时 <code>createLayout()</code>、<code>createAction()</code>），或通过 <code>addPluginPath()</code> 让加载器到可信目录加载 Designer 插件。后者只应指向应用自带、签名或受控的目录；文档警告不可信路径会带来安全风险。可加载的类名可用 <code>availableWidgets()</code> 查询，单个控件可用 <code>createWidget(className, parent, name)</code> 创建。另一个容易忽略的差异是：运行期加载的表单不会编译进类型安全的访问器，需要用 <code>findChild&lt;QPushButton*&gt;(&quot;applyButton&quot;)</code> 按名字取，于是 <code>objectName</code> 再次成为运行时契约。</p><div class="table-wrap"><table class="data"><caption>表 2 · 晋升、插件与运行期加载的职责分工（条件：Qt 6.8 + Qt Designer）</caption><thead><tr><th>做法</th><th>解决什么</th><th>不解决什么</th><th>常见失败</th></tr></thead><tbody><tr><td>Promote to...</td><td>uic 生成的代码使用自定义类与头文件</td><td>Designer 设计态的控件预览</td><td>header 为空或路径错；类无默认构造</td></tr><tr><td>Designer 自定义控件插件</td><td>设计器可拖拽、可设属性、可预览</td><td>运行期 QUiLoader 自动认识（仍需插件路径）</td><td>插件 ABI / Qt 版本不匹配；只部署了主程序</td></tr><tr><td>QUiLoader 重写 createWidget</td><td>运行期按类名手工构造自定义控件</td><td>通用属性编辑与设计器预览</td><td>忘记调用基类版本；类名拼写不一致</td></tr><tr><td>objectName + findChild</td><td>运行期或测试按名字定位控件</td><td>编译期成员检查</td><td>改名、重复名、不同父对象下重名</td></tr></tbody></table></div><h2 id="可运行-demo-ui-结构、晋升与连接审计" tabindex="-1">可运行 Demo：.ui 结构、晋升与连接审计 <a class="header-anchor" href="#可运行-demo-ui-结构、晋升与连接审计" aria-label="Permalink to &quot;可运行 Demo：.ui 结构、晋升与连接审计&quot;">​</a></h2><p><strong>场景：</strong>一份配方编辑页的 .ui 有 11 个控件、2 个布局、2 个晋升控件与 2 条 <code>&lt;connections&gt;</code>。审计器用标准库 <code>xml.etree.ElementTree</code> 检查五类问题：对象名重复、控件没有布局祖先、晋升控件缺失头文件、连接端点不存在、自动连接与显式连接重名可能重复触发。<strong>输入：</strong>内嵌的 .ui XML；<strong>运行环境：</strong>本机 bundled Python 3.12，无第三方依赖，纯 XML 解析，输出确定。</p><pre><code># ui-file-audit-demo.py — .ui 结构、晋升控件与连接审计（Python 3.12 直接运行）
import re
import xml.etree.ElementTree as ET
from collections import Counter

UI = &quot;&quot;&quot;&lt;?xml version=&quot;1.0&quot; encoding=&quot;UTF-8&quot;?&gt;
&lt;ui version=&quot;4.0&quot;&gt;
 &lt;class&gt;RecipeEditor&lt;/class&gt;
 &lt;widget class=&quot;QWidget&quot; name=&quot;RecipeEditor&quot;&gt;
  &lt;layout class=&quot;QVBoxLayout&quot; name=&quot;rootLayout&quot;&gt;
   &lt;item&gt;
    &lt;layout class=&quot;QFormLayout&quot; name=&quot;formLayout&quot;&gt;
     &lt;item row=&quot;0&quot; column=&quot;0&quot;&gt;&lt;widget class=&quot;QLabel&quot; name=&quot;portLabel&quot;&gt;&lt;property name=&quot;text&quot;&gt;&lt;string&gt;串口号&lt;/string&gt;&lt;/property&gt;&lt;/widget&gt;&lt;/item&gt;
     &lt;item row=&quot;0&quot; column=&quot;1&quot;&gt;&lt;widget class=&quot;QComboBox&quot; name=&quot;portEdit&quot;/&gt;&lt;/item&gt;
     &lt;item row=&quot;1&quot; column=&quot;0&quot;&gt;&lt;widget class=&quot;QLabel&quot; name=&quot;baudLabel&quot;&gt;&lt;property name=&quot;text&quot;&gt;&lt;string&gt;波特率&lt;/string&gt;&lt;/property&gt;&lt;/widget&gt;&lt;/item&gt;
     &lt;item row=&quot;1&quot; column=&quot;1&quot;&gt;&lt;widget class=&quot;QComboBox&quot; name=&quot;portEdit&quot;/&gt;&lt;/item&gt;
     &lt;item row=&quot;2&quot; column=&quot;0&quot;&gt;&lt;widget class=&quot;QLabel&quot; name=&quot;gaugeLabel&quot;&gt;&lt;property name=&quot;text&quot;&gt;&lt;string&gt;压力&lt;/string&gt;&lt;/property&gt;&lt;/widget&gt;&lt;/item&gt;
     &lt;item row=&quot;2&quot; column=&quot;1&quot;&gt;&lt;widget class=&quot;GaugeWidget&quot; name=&quot;pressureGauge&quot;/&gt;&lt;/item&gt;
     &lt;item row=&quot;3&quot; column=&quot;0&quot;&gt;&lt;widget class=&quot;QLabel&quot; name=&quot;sparkLabel&quot;&gt;&lt;property name=&quot;text&quot;&gt;&lt;string&gt;趋势&lt;/string&gt;&lt;/property&gt;&lt;/widget&gt;&lt;/item&gt;
     &lt;item row=&quot;3&quot; column=&quot;1&quot;&gt;&lt;widget class=&quot;SparklineWidget&quot; name=&quot;trendSpark&quot;/&gt;&lt;/item&gt;
    &lt;/layout&gt;
   &lt;/item&gt;
   &lt;item&gt;&lt;widget class=&quot;QPushButton&quot; name=&quot;applyButton&quot;&gt;&lt;property name=&quot;text&quot;&gt;&lt;string&gt;应用&lt;/string&gt;&lt;/property&gt;&lt;/widget&gt;&lt;/item&gt;
  &lt;/layout&gt;
  &lt;widget class=&quot;QLineEdit&quot; name=&quot;orphanEdit&quot;/&gt;
 &lt;/widget&gt;
 &lt;customwidgets&gt;
  &lt;customwidget&gt;&lt;class&gt;GaugeWidget&lt;/class&gt;&lt;extends&gt;QWidget&lt;/extends&gt;&lt;header&gt;gaugewidget.h&lt;/header&gt;&lt;/customwidget&gt;
  &lt;customwidget&gt;&lt;class&gt;SparklineWidget&lt;/class&gt;&lt;extends&gt;QWidget&lt;/extends&gt;&lt;header&gt;&lt;/header&gt;&lt;/customwidget&gt;
 &lt;/customwidgets&gt;
 &lt;connections&gt;
  &lt;connection&gt;&lt;sender&gt;applyButton&lt;/sender&gt;&lt;signal&gt;clicked()&lt;/signal&gt;&lt;receiver&gt;RecipeEditor&lt;/receiver&gt;&lt;slot&gt;on_applyButton_clicked()&lt;/slot&gt;&lt;/connection&gt;
  &lt;connection&gt;&lt;sender&gt;saveButton&lt;/sender&gt;&lt;signal&gt;clicked()&lt;/signal&gt;&lt;receiver&gt;RecipeEditor&lt;/receiver&gt;&lt;slot&gt;onSave()&lt;/slot&gt;&lt;/connection&gt;
 &lt;/connections&gt;
&lt;/ui&gt;
&quot;&quot;&quot;

root = ET.fromstring(UI)
form_class = root.findtext(&quot;class&quot;).strip()
top = root.find(&quot;widget&quot;)
names, widgets = [], []
def walk(e, ancestors):
    if &quot;name&quot; in e.attrib and e.tag in {&quot;widget&quot;, &quot;layout&quot;, &quot;spacer&quot;, &quot;action&quot;, &quot;actiongroup&quot;}:
        names.append(e.attrib[&quot;name&quot;])
    if e.tag == &quot;widget&quot;:
        widgets.append((e, ancestors))
    for c in e:
        walk(c, ancestors + [e])
walk(root, [])
widget_names = {e.attrib[&quot;name&quot;] for e, _ in widgets}
dup = [n for n, k in Counter(names).items() if k &gt; 1]
errors = warnings = 0

custom = {}
for cw in root.findall(&quot;./customwidgets/customwidget&quot;):
    custom[cw.findtext(&quot;class&quot;, &quot;&quot;).strip()] = cw.findtext(&quot;header&quot;, &quot;&quot;).strip()

print(&quot;== objectName ==&quot;)
print(f&quot;objects={len(names)} unique={len(set(names))}&quot; + (&quot; duplicate=&quot; + &quot;,&quot;.join(dup) if dup else &quot;&quot;))
for n in dup:
    errors += 1
    print(f&quot;ERROR duplicate objectName {n} (x{names.count(n)}); uic will hand out the same member twice&quot;)
for e, anc in widgets:
    if e is top:
        continue
    if not any(a.tag == &quot;layout&quot; for a in anc):
        warnings += 1
        print(f&quot;WARN  orphan widget {e.attrib[&#39;name&#39;]} has no layout ancestor&quot;)

print(&quot;== promoted widgets ==&quot;)
for e, _ in widgets:
    cls = e.attrib.get(&quot;class&quot;, &quot;&quot;)
    if cls.startswith(&quot;Q&quot;):
        continue
    if cls not in custom:
        errors += 1
        print(f&quot;ERROR {e.attrib[&#39;name&#39;]}: class {cls} is not declared in customwidgets&quot;)
    elif not custom[cls]:
        errors += 1
        print(f&quot;ERROR {e.attrib[&#39;name&#39;]}: promoted {cls} has empty header (uic cannot include it)&quot;)
    else:
        print(f&quot;OK    {e.attrib[&#39;name&#39;]}: promoted {cls} -&gt; {custom[cls]}&quot;)

print(&quot;== connections ==&quot;)
for conn in root.findall(&quot;./connections/connection&quot;):
    sender = conn.findtext(&quot;sender&quot;, &quot;&quot;).strip()
    receiver = conn.findtext(&quot;receiver&quot;, &quot;&quot;).strip()
    slot = conn.findtext(&quot;slot&quot;, &quot;&quot;).strip()
    if sender not in widget_names or receiver not in widget_names:
        errors += 1
        print(f&quot;ERROR connection {sender} -&gt; {receiver} ({slot}): endpoint not found&quot;)
        continue
    print(f&quot;OK    connection {sender} -&gt; {receiver} ({slot})&quot;)
    m = re.match(r&quot;on_(\\w+)_(\\w+)\\(\\)$&quot;, slot)
    if m and m.group(1) == sender and receiver == form_class:
        warnings += 1
        print(f&quot;WARN  {sender} -&gt; {slot} may double-connect: explicit connection plus connectSlotsByName&quot;)

print(f&quot;summary widgets={len(widgets)} customWidgets={len(custom)} errors={errors} warnings={warnings}&quot;)

</code></pre><p><strong>运行：</strong>保存为 <code>ui-file-audit-demo.py</code>，执行 <code>python ui-file-audit-demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>== objectName ==
objects=13 unique=12 duplicate=portEdit
ERROR duplicate objectName portEdit (x2); uic will hand out the same member twice
WARN  orphan widget orphanEdit has no layout ancestor
== promoted widgets ==
OK    pressureGauge: promoted GaugeWidget -&gt; gaugewidget.h
ERROR trendSpark: promoted SparklineWidget has empty header (uic cannot include it)
== connections ==
OK    connection applyButton -&gt; RecipeEditor (on_applyButton_clicked())
WARN  applyButton -&gt; on_applyButton_clicked() may double-connect: explicit connection plus connectSlotsByName
ERROR connection saveButton -&gt; RecipeEditor (onSave()): endpoint not found
summary widgets=11 customWidgets=2 errors=3 warnings=2
</code></pre><p><strong>怎么读：</strong>输出先报 13 个命名对象里 <code>portEdit</code> 出现了两次——uic 会为它生成两个同名成员，通常直接导致编译重定义；即便绕过，运行时 <code>findChild</code> 也只能拿到其中一个。<code>orphanEdit</code> 没有布局祖先，窗口缩放时不会跟随布局，是“只在某个分辨率下看起来正常”的常见来源。<code>trendSpark</code> 晋升的 <code>SparklineWidget</code> 头文件为空，uic 无法生成包含语句；<code>saveButton</code> 的连接端点不存在；<code>applyButton</code> 同时被显式连接与 <code>on_applyButton_clicked()</code> 自动连接命中，点击一次可能执行两次。<strong>验证与改动：</strong>把头文件补成 <code>sparklinewidget.h</code>，缺头文件错误消失；把 <code>portEdit</code> 改成 <code>baudCombo</code>，重复名消失；删掉 <code>&lt;connections&gt;</code> 里那条 <code>on_applyButton_clicked</code>，双击风险消失，但还要保留显式 <code>connect()</code> 或把槽改名。Demo 只做静态结构审计，不替代编译、Designer 加载与实际点击测试。</p><h2 id="objectname-是契约-自动连接、样式与测试都靠它" tabindex="-1">objectName 是契约：自动连接、样式与测试都靠它 <a class="header-anchor" href="#objectname-是契约-自动连接、样式与测试都靠它" aria-label="Permalink to &quot;objectName 是契约：自动连接、样式与测试都靠它&quot;">​</a></h2><p>自动连接是 Designer 与传统 Qt 代码里最顺手的机制：uic 在 <code>setupUi()</code> 末尾生成 <code>QMetaObject::connectSlotsByName()</code>，它按 <code>on_&lt;objectName&gt;_&lt;signalName&gt;</code> 的命名在接收者对象里找槽并连接。它能减少样板连接，但三个代价要写进规范：<strong>其一，改名即断连</strong>，按钮从 <code>applyButton</code> 改成 <code>btnApply</code> 后，旧槽不再被调用，编译与测试都可能发现不了；<strong>其二，重名会重复连接</strong>，如果 .ui 的 <code>&lt;connections&gt;</code> 已显式连到同一槽，自动连接又命中一次，点击会执行两次，日志与写操作都会重复；<strong>其三，作用对象是 <code>setupUi()</code> 传入的那个控件</strong>，把 .ui 装到另一个包装对象上时，自动连接槽要声明在那个对象上，否则也是静默无连接。Qt 文档也明确建议新代码不要使用自动连接命名约定，因为重命名维护成本高。</p><p>工程做法是把 <code>objectName</code> 当接口管理：每个窗口用唯一前缀（<code>recipe_</code>、<code>alarm_</code>）避免跨页重名；<code>QSS</code> 用 <code>#objectName</code> 或属性选择器时同样依赖它；<code>QTest</code> 用 <code>findChild</code> 定位按钮、<code>QMainWindow::saveState()</code> 用 <code>objectName</code> 识别工具栏与停靠窗；改名要同步改连接、样式、测试与相关文档。推荐在 <code>setupUi(this)</code> 之后立即写显式 <code>connect()</code>，把 <code>on_</code> 槽只作为遗留代码的兼容层；如果暂时保留自动连接，就在评审清单里列出“按钮改名后必须重跑点击用例”。</p><h2 id="落盘骨架-单继承-指针成员-显式连接" tabindex="-1">落盘骨架：单继承 + 指针成员 + 显式连接 <a class="header-anchor" href="#落盘骨架-单继承-指针成员-显式连接" aria-label="Permalink to &quot;落盘骨架：单继承 + 指针成员 + 显式连接&quot;">​</a></h2><pre><code>// RecipeEditor.h — 以 .ui 为界面源的单继承用法（Qt 6 示意，未编译）
#include &lt;QWidget&gt;
#include &lt;memory&gt;

namespace Ui { class RecipeEditor; }   // 头文件不包含生成的 ui_*.h

class RecipeEditor : public QWidget {
    Q_OBJECT
public:
    explicit RecipeEditor(QWidget *parent = nullptr);
    ~RecipeEditor() override;
protected:
    void changeEvent(QEvent *e) override;   // 语言切换时调用 retranslateUi()
private slots:
    void apply();
private:
    std::unique_ptr&lt;Ui::RecipeEditor&gt; ui;
};

// RecipeEditor.cpp
#include &quot;recipeeditor.h&quot;
#include &quot;ui_recipeeditor.h&quot;            // 由 uic 根据 recipes.ui 生成
#include &lt;QPushButton&gt;

RecipeEditor::RecipeEditor(QWidget *parent)
    : QWidget(parent), ui(std::make_unique&lt;Ui::RecipeEditor&gt;()) {
    ui-&gt;setupUi(this);
    GaugeWidget *gauge = ui-&gt;pressureGauge;   // 晋升控件成员类型为 GaugeWidget*
    gauge-&gt;setRange(0, 1000);
    connect(ui-&gt;applyButton, &amp;QPushButton::clicked, this, &amp;RecipeEditor::apply);
}

RecipeEditor::~RecipeEditor() = default;      // 必须看到完整 Ui::RecipeEditor

void RecipeEditor::changeEvent(QEvent *e) {
    QWidget::changeEvent(e);
    if (e-&gt;type() == QEvent::LanguageChange) ui-&gt;retranslateUi(this);
}
</code></pre><p>这段骨架体现三个决定：头文件只前向声明 <code>Ui::RecipeEditor</code>，改 .ui 不必让所有依赖者重编；<code>ui-&gt;setupUi(this)</code> 之后显式 <code>connect()</code> 按钮，不依赖 <code>on_</code> 命名；<code>changeEvent()</code> 中调用 <code>retranslateUi()</code>，保证切换语言时文字更新。真实的晋升控件访问用生成成员 <code>ui-&gt;pressureGauge</code>（类型为 <code>GaugeWidget*</code>），不需要 <code>findChild</code>；如果改成运行期 <code>QUiLoader</code> 加载，则要改为按名字查找并处理空指针。</p><div class="callout warn"><div class="callout-title">失效反例：槽名拼错一个字母，编译通过、点击无响应</div><p><strong>现象：</strong>“停止采集”按钮的自动连接槽写成 <code>on_stopButton_cliked()</code>（<code>clicked</code> 少了一个 c）。程序正常编译运行，界面上按钮可点，采集却停不下来；自动化测试直接调用业务函数，因此没有发现。现场只能强制结束进程。</p><p><strong>根因：</strong><code>connectSlotsByName()</code> 在运行时按“对象名 + 信号名”反射匹配，槽名拼错时既没有编译错误，也不会在界面上提示，只在控制台输出一条 <code>No matching signal</code> 警告；发布版通常不显示控制台。该机制是名字约定，不是类型检查。</p><p><strong>验证：</strong>在 <code>setupUi()</code> 后打印 <code>QObject::receivers()</code> 或给槽加日志；用 <code>QTest::mouseClick</code> 对按钮做一次点击用例；启动时把 Qt 警告接到应用日志，检查 <code>connectSlotsByName</code> 的告警。仅测业务槽函数不算测了连接。</p><p><strong>对策：</strong>新连接改为 <code>connect(ui-&gt;stopButton, &amp;QPushButton::clicked, this, &amp;Page::stopAcquisition)</code>，编译器检查函数名与签名；确需保留自动连接时，加一条“按钮点击到状态变化”的集成测试，并在代码评审里搜索 <code>on_</code> 命名；改名操作按接口变更流程处理。</p></div><h2 id="边界-designer-该画到哪一步" tabindex="-1">边界：Designer 该画到哪一步 <a class="header-anchor" href="#边界-designer-该画到哪一步" aria-label="Permalink to &quot;边界：Designer 该画到哪一步&quot;">​</a></h2><p>Designer 适合表单、参数页、标准对话框这类“控件树 + 布局”的页面；自绘仪表、实时曲线、复杂拖拽画布应手写控件并单独测试，再按晋升方式嵌回 .ui。不要把业务状态塞进 .ui 的动态属性，或依赖隐藏控件互相传值；.ui 只描述结构与静态文本，数据由控制器或 ViewModel 提供。多人改同一个 .ui 时，保持一个表单一个文件、把改动拆小，降低 XML 合并冲突；若表单在运行期被替换，先冻结 schema，再像插件一样做版本与可信来源校验。Designer 是界面源码的编辑器，不是业务逻辑的存放处，也不是“所见即所得”的运行时承诺。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>文件归位：</strong>.ui 与对应窗口类同目录或明确 <code>CMAKE_AUTOUIC_SEARCH_PATHS</code>；生成头文件不提交；一个 .ui 只属于一个窗口类。</li><li><strong>命名唯一：</strong>提交前检查重复 <code>objectName</code>；按页面前缀命名；重命名时同步连接、QSS、测试与文档。</li><li><strong>布局完整：</strong>除根控件外，每个可见控件都要有布局祖先；避免靠固定 <code>geometry</code> 摆放；在高 DPI 与长文本下截图验收。</li><li><strong>晋升成对：</strong><code>class</code>、<code>extends</code>、<code>header</code> 三件套齐全；头文件在包含路径；晋升类可默认构造；需要 Designer 预览时另做插件。</li><li><strong>连接显式：</strong>优先 <code>connect()</code>；避免 <code>on_</code> 槽与 <code>&lt;connections&gt;</code> 重复；用点击集成测试验证“按钮到状态”。</li><li><strong>运行期加载设防：</strong>只加载可信 .ui；把 <code>addPluginPath</code> 指向受控目录；对 <code>load()</code> 返回空指针与 <code>errorString()</code> 做可见错误处理；语言切换按需开启。</li><li><strong>语言与重译：</strong><code>changeEvent</code> 调 <code>retranslateUi()</code>；翻译后按钮、标签不截断；运行期加载表单显式开启重译并验证。</li><li><strong>测试与评审：</strong>检查 <code>.ui</code> 差异与 <code>objectName</code> 变更；测试用 <code>findChild</code> 与真实点击，不直接调槽；同时覆盖编译期 uic 与运行期加载两条路线。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Qt Group, <em>Using a Qt Widgets Designer UI File in Your C++ Application</em>（Qt 6 官方文档，A）：.ui 的 XML 形态、编译期 uic 生成内容、直接法/单继承/多继承、指针成员建议、<code>retranslateUi()</code> 与 <code>QEvent::LanguageChange</code>、自动连接约定与不推荐新代码使用的说明、<code>QUiLoader</code> 运行期加载。<a href="https://doc.qt.io/qt-6/designer-using-a-ui-file.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>Using Custom Widgets with Qt Widgets Designer</em>（Qt 6 官方文档，A）：控件晋升（Promote to）、占位基类选择、恢复基类与自定义控件插件的分工。<a href="https://doc.qt.io/qt-6/designer-using-custom-widgets.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QUiLoader Class</em>（Qt 6 官方文档，A）：运行期加载、<code>addPluginPath</code> 安全警告、自定义控件默认失败、<code>createWidget()</code> 重写、<code>setLanguageChangeEnabled</code> 默认值与可信 .ui 的安全提醒。<a href="https://doc.qt.io/qt-6/quiloader.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>qt_add_ui</em> 与 <em>CMake AUTOUIC</em>（Qt 6 官方构建文档，A）：.ui 何时由 AUTOUIC 自动处理、何时用 <code>qt_add_ui()</code> 指定生成路径与包含前缀。<a href="https://doc.qt.io/qt-6/qt-add-ui.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QMetaObject::connectSlotsByName()</em>（Qt 6 官方文档，A）：<code>on_&lt;objectName&gt;_&lt;signal&gt;</code> 命名匹配与运行时限制；用于解释改名后静默断连。<a href="https://doc.qt.io/qt-6/qmetaobject.html#connectSlotsByName" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验（D）：按钮改名后自动连接失效、晋升控件缺 header、运行时加载自定义控件失败、自动连接与显式连接重复触发等案例来自项目复盘；对象名、控件数与连接为本文构造的审计算例，Demo 输出为本机 bundled Python 3.12 实际运行。C++ 骨架未编译。</li></ol><p><strong>边界与未核实项：</strong>本文以 Qt 6.8 LTS、Qt Widgets、CMake + AUTOUIC 为常见基线；Designer 插件接口、<code>QUiLoader</code> 对具体控件与布局的覆盖范围、<code>qt_add_ui</code> 的选项随 Qt 小版本变化，需按所用文档验证。Demo 仅解析 .ui XML 的静态结构，不模拟 uic 的真实生成代码，也不检查 QSS、翻译与编译期错误；<code>portEdit</code> 重名在真实 uic 中通常表现为编译错误，不同版本行为以实际编译为准。运行期加载的安全结论来自 QUiLoader 文档警告；涉及不可信 .ui 或第三方插件时，应把它当作可执行代码同等对待，必要时看<a href="/host/07-modern/plugin-secure-loading.html">插件加载与安全边界</a>。</p>`,36)])])}const q=e(i,[["render",c]]);export{p as __pageData,q as default};
