import{_ as t,o,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"Qt/C++ 单元测试与 GUI 自动化：Qt Test、QSignalSpy 与验收","description":"从模型契约、QSignalSpy 信号断言到 QTest 鼠标键盘驱动，给出 Qt/C++ 上位机的测试分层、CMake/CTest 接法与可运行 Demo，说明怎样避免固定等待和易碎 GUI 用例。","frontmatter":{"title":"Qt/C++ 单元测试与 GUI 自动化：Qt Test、QSignalSpy 与验收","description":"从模型契约、QSignalSpy 信号断言到 QTest 鼠标键盘驱动，给出 Qt/C++ 上位机的测试分层、CMake/CTest 接法与可运行 Demo，说明怎样避免固定等待和易碎 GUI 用例。","outline":[2,3]},"headers":[],"relativePath":"host/06-python-mfc/qt-cpp-testing.md","filePath":"host/06-python-mfc/qt-cpp-testing.md","lastUpdated":1798101588000}'),d={name:"host/06-python-mfc/qt-cpp-testing.md"};function s(r,e,l,i,c,u){return o(),n("div",null,[...e[0]||(e[0]=[a(`<header class="doc-head"><div class="eyebrow">上位机 · 06 Python、MFC 与系统集成</div><h1>Qt/C++ 单元测试与 GUI 自动化：Qt Test、QSignalSpy 与验收</h1><p class="doc-lead">“测试全绿”与“验收通过”之间，往往隔着一层没有被自动化的信号与控件路径：模型对了，按钮状态可能没刷新；信号发出了，参数可能错了；返回值正确，键盘确认可能无效。Qt Test 把模型契约、信号监听和鼠标键盘事件放进同一套可执行程序，让这些路径能在无显示器环境里回归。本文按测试分层、QSignalSpy、图形用户界面（GUI，Graphical User Interface）驱动、持续集成（CI）与失效边界展开，并给出七条契约测试的可运行 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-PY-TEST</span><span class="chip">维度：06 · 测试与验收</span><span class="chip tone-brand">基线：Qt 6.5 LTS · QTest/QSignalSpy · CMake/CTest</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-187-个测试全绿-确认按钮却-点不动" tabindex="-1">工程现场：187 个测试全绿，确认按钮却“点不动” <a class="header-anchor" href="#工程现场-187-个测试全绿-确认按钮却-点不动" aria-label="Permalink to &quot;工程现场：187 个测试全绿，确认按钮却“点不动”&quot;">​</a></h2><p>一个报警确认面板上线后，现场反馈“点确认没反应”。开发复现后发现，第一次点击其实已经生效，模型里的报警被确认了；但按钮的启用状态只绑定在表格的 <code>selectionChanged</code> 上，键盘按 Enter 确认时选区没有变化，按钮仍保持可用，操作员又点了一次，焦点跳到筛选框，看起来就像“没反应”。单元测试全绿：模型有覆盖、代理过滤有覆盖、<code>acknowledge()</code> 的幂等也有覆盖，唯独“用户点下去以后控件是什么状态”没人测。</p><p>这个故障不是“测试写得不够多”，而是测试层次没有覆盖到风险。模型测试回答“数据是否正确”，信号测试回答“通知是否准确”，GUI 测试回答“事件经过控件与事件循环之后，用户看到的行为是否正确”。三者不能互相替代：模型测试跑 1,800 个用例只要几秒，但它对信号参数、代理刷新与按钮状态一无所知；GUI 自动化慢、易碎，却恰好能抓到“绑定错、状态没刷新、键盘路径不通”这类问题。</p><p>Qt Test 是 Qt 自带的测试框架，提供测试类、数据驱动、断言宏，以及 <code>QTest</code> 的鼠标/键盘事件模拟和 <code>QSignalSpy</code> 的信号监听。它和 Qt 对象模型天然配合，不需要再引入一套 UI 驱动。下面先给分层与边界，再逐层讲怎么写、怎么断言、怎么进 CI，最后用七条契约测试把 AlarmPanel 从模型到 GUI 跑一遍。</p><h2 id="测试分层-把-值得自动化-的部分分开" tabindex="-1">测试分层：把“值得自动化”的部分分开 <a class="header-anchor" href="#测试分层-把-值得自动化-的部分分开" aria-label="Permalink to &quot;测试分层：把“值得自动化”的部分分开&quot;">​</a></h2><p>上位机的测试可以按“离用户多远”分成五层。L0 是不依赖 Qt 的纯逻辑：限值判定、单位换算、协议帧解析、告警分级；这些用普通断言框架即可，速度最快，失败定位最直接。L1 是模型契约：行数列数、角色、标题、插入/删除通知、排序过滤；用 Qt Test 加 <code>QAbstractItemModelTester</code> 检查。L2 是信号与命令：谁在什么条件下发什么信号、参数是什么、发了几次。L3 是控件交互：鼠标点击、键盘输入、焦点与启用状态。L4 是端到端：真实设备或录制的回放、HIL（Hardware-in-the-Loop，硬件在环）与验收场景。</p><p>分层的意义是“用最便宜的手段抓最可能的问题”，而不是追求层数。多数 Qt 工程最缺的其实是 L1 与 L2：模型测试写了 <code>rowCount()</code> 却没用 <code>QAbstractItemModelTester</code>，信号测试只数次数不验参数，控件测试则完全依赖人工点击。反过来，也有人把所有逻辑塞进 L3，导致每次 CI 要跑几分钟 QT 事件循环，失败时只能看截图猜原因。较好的配比是：L0/L1 占数量大头，L2 覆盖关键状态通知，L3 只做冒烟与关键路径，L4 在发布前或夜间跑。</p><div class="table-wrap"><table class="data"><caption>表 1 · 上位机测试分层与工具选择（条件：Qt Widgets 主导的桌面端；QML（Qt Modeling Language）项目可把 L3 替换为 Qt Quick Test，其余层次同理）</caption><thead><tr><th>层</th><th>验证对象</th><th>工具与关键点</th><th>典型耗时</th><th>能抓到什么</th></tr></thead><tbody><tr><td>L0 纯逻辑</td><td>算法、换算、判定、编解码</td><td>任意断言库；不需要 <code>QApplication</code></td><td>毫秒级</td><td>边界值、单位、溢出、协议解析错误</td></tr><tr><td>L1 模型契约</td><td><code>QAbstractItemModel</code> 行/列/角色/通知</td><td>Qt Test + <code>QAbstractItemModelTester</code></td><td>毫秒级</td><td>越界、索引失效、begin/end 不配对</td></tr><tr><td>L2 信号与代理</td><td>自定义信号、<code>rowsInserted</code>、过滤刷新</td><td><code>QSignalSpy</code>、<code>QTRY_COMPARE</code></td><td>毫秒级</td><td>发了没、发了几次、参数对不对、先后顺序</td></tr><tr><td>L3 控件交互</td><td>按钮启用、键盘输入、焦点、视图过滤</td><td><code>QTest::mouseClick</code>、<code>QTest::keyClicks</code>、<code>QTRY_VERIFY</code></td><td>几十毫秒/例</td><td>绑定错误、状态未刷新、键盘路径不通</td></tr><tr><td>L4 端到端</td><td>真实设备/回放、完整业务闭环</td><td>录制的协议回放、HIL、真实显示环境冒烟</td><td>秒到分钟</td><td>集成、时序、渲染与现场配置问题</td></tr></tbody></table></div><h2 id="qt-test-基础-一个可被-cmake-调度的测试可执行文件" tabindex="-1">Qt Test 基础：一个可被 CMake 调度的测试可执行文件 <a class="header-anchor" href="#qt-test-基础-一个可被-cmake-调度的测试可执行文件" aria-label="Permalink to &quot;Qt Test 基础：一个可被 CMake 调度的测试可执行文件&quot;">​</a></h2><p>Qt Test 的测试类是普通 <code>QObject</code> 子类，带 <code>Q_OBJECT</code>；<code>private slots</code> 里每个方法就是一个用例，<code>initTestCase()</code>/<code>cleanupTestCase()</code> 做前后置，<code>init()</code>/<code>cleanup()</code> 做每个用例的前后置。断言用 <code>QCOMPARE</code>（比较值并打印期望/实际）与 <code>QVERIFY</code>（判断条件）。<code>_data()</code> 方法配合 <code>QFETCH</code> 可以做数据驱动；测试入口用 <code>QTEST_MAIN(TestClass)</code>，链接 <code>Qt6::Test</code>，链接 Widgets 时它自动创建 <code>QApplication</code>。</p><p>测试工程要和产品工程一起构建，但不能把测试代码链进发布包。常见做法是每个模块一个测试可执行文件，或者按领域合并；用 CMake 的 <code>add_test</code> 注册到 CTest。无显示器的 CI 上设置 <code>QT_QPA_PLATFORM=offscreen</code>，避免依赖 X server、Wayland 或远程桌面。注意 offscreen 只保证对象与事件循环能跑，字体、样式、真实绘制与窗口管理行为可能不同；它不能替代真实显示环境下的冒烟与截图检查。</p><pre><code>
cmake_minimum_required(VERSION 3.21)
project(alarm_tests LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 20)
set(CMAKE_AUTOMOC ON)

find_package(Qt6 6.5 REQUIRED COMPONENTS Widgets Test)
qt_standard_project_setup()

qt_add_executable(tst_alarmtest
    tests/tst_alarmtest.cpp
    src/alarmmodel.cpp
    src/alarmpanel.cpp
)
target_include_directories(tst_alarmtest PRIVATE src)
target_link_libraries(tst_alarmtest PRIVATE Qt6::Widgets Qt6::Test)
# 测试是控制台程序：Windows 下保留 stdout/stderr，便于 CI 收集日志
set_target_properties(tst_alarmtest PROPERTIES WIN32_EXECUTABLE FALSE)

enable_testing()
add_test(NAME alarmtest COMMAND tst_alarmtest)
set_tests_properties(alarmtest PROPERTIES
    ENVIRONMENT &quot;QT_QPA_PLATFORM=offscreen&quot;
    TIMEOUT 60
)

# 运行：ctest --test-dir build --output-on-failure -j 4
# JUnit 结果：ctest --test-dir build -T Test --output-on-failure
# 或直接运行：tst_alarmtest -platform offscreen -o result.xml,junitxml
</code></pre><p>下面的 C++ 用例展示了 Qt Test 的三个核心动作：用 <code>QSignalSpy</code> 监听模型通知与自定义信号，用 <code>QCOMPARE</code> 断言参数，用 <code>QTest::mouseClick</code>/<code>keyClicks</code> 驱动真实控件。这里的 <code>AlarmModel</code>、<code>AlarmFilterProxy</code>、<code>AlarmPanel</code> 与后文 Demo 同名同构；生产代码需要给控件暴露稳定的 <code>objectName</code> 或访问器，避免测试直接依赖布局坐标。</p><pre><code>
// tests/tst_alarmtest.cpp（C++ 版示意；本机未编译，API 与 PySide6 Demo 同构）
#include &lt;QtTest&gt;
#include &lt;QSignalSpy&gt;
#include &quot;alarmmodel.h&quot;
#include &quot;alarmpanel.h&quot;

class AlarmTest : public QObject {
    Q_OBJECT
private slots:
    void rowsInsertedContract();
    void alarmSignalPayload();
    void proxyFiltersSeverityAndQuery();
    void mouseClickAcknowledges();
    void typingFiltersView();
};

void AlarmTest::rowsInsertedContract() {
    AlarmModel model;
    QSignalSpy spy(&amp;model, &amp;QAbstractItemModel::rowsInserted);
    model.addAlarm(&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;);
    QCOMPARE(spy.count(), 1);
    QCOMPARE(spy.at(0).at(1).toInt(), 0);   // first
    QCOMPARE(spy.at(0).at(2).toInt(), 0);   // last
}

void AlarmTest::alarmSignalPayload() {
    AlarmModel model;
    QSignalSpy spy(&amp;model, &amp;AlarmModel::alarmRaised);
    model.addAlarm(&quot;PUMP-02&quot;, &quot;Critical&quot;, &quot;Overpressure&quot;);
    QCOMPARE(spy.count(), 1);
    QCOMPARE(spy.at(0).at(0).toString(), QStringLiteral(&quot;PUMP-02&quot;));
    QCOMPARE(spy.at(0).at(1).toString(), QStringLiteral(&quot;Critical&quot;));
}

void AlarmTest::proxyFiltersSeverityAndQuery() {
    AlarmModel model;
    AlarmFilterProxy proxy;
    proxy.setSourceModel(&amp;model);
    model.addAlarm(&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;);
    model.addAlarm(&quot;DEV-02&quot;, &quot;Info&quot;, &quot;Heartbeat lost 3 s&quot;);
    proxy.setSeverity(&quot;Critical&quot;);
    QCOMPARE(proxy.rowCount(), 1);
    proxy.setQuery(&quot;battery&quot;);
    QCOMPARE(proxy.rowCount(), 0);
}

void AlarmTest::mouseClickAcknowledges() {
    AlarmModel model;
    AlarmPanel panel(&amp;model);
    panel.show();
    QVERIFY(QTest::qWaitForWindowExposed(&amp;panel));
    model.addAlarm(&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;);
    panel.table()-&gt;selectRow(0);
    QVERIFY(panel.ackButton()-&gt;isEnabled());
    QTest::mouseClick(panel.ackButton(), Qt::LeftButton);
    QTRY_VERIFY(!panel.ackButton()-&gt;isEnabled());
    QCOMPARE(model.pendingCount(), 0);
}

void AlarmTest::typingFiltersView() {
    AlarmModel model;
    AlarmPanel panel(&amp;model);
    panel.show();
    QVERIFY(QTest::qWaitForWindowExposed(&amp;panel));
    model.addAlarm(&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;);
    model.addAlarm(&quot;DEV-03&quot;, &quot;Warning&quot;, &quot;Battery low 18%&quot;);
    panel.search()-&gt;setFocus();
    QTest::keyClicks(panel.search(), &quot;battery&quot;);
    QTRY_COMPARE(panel.proxy()-&gt;rowCount(), 1);
}

QTEST_MAIN(AlarmTest)
#include &quot;tst_alarmtest.moc&quot;
</code></pre><p><code>QTest::qWaitForWindowExposed()</code> 在真实桌面上等待窗口真正可见后再发事件，比固定 sleep 稳；但在 offscreen 或某些远程会话里它可能返回 false 或永远不满足。Demo 在 offscreen 下用短的 <code>QTest::qWait()</code> 让事件循环转几圈，再发送输入；这属于“平台受限时的退让”，不能当成首选。更好的做法是让测试判断条件（<code>QTRY_VERIFY</code>）而不是窗口暴露状态，并在 CI 中尽量保持入口路径统一。</p><h2 id="qsignalspy-验证-有没有发出、发了什么、发了多少次" tabindex="-1">QSignalSpy：验证“有没有发出、发了什么、发了多少次” <a class="header-anchor" href="#qsignalspy-验证-有没有发出、发了什么、发了多少次" aria-label="Permalink to &quot;QSignalSpy：验证“有没有发出、发了什么、发了多少次”&quot;">​</a></h2><p><code>QSignalSpy</code> 把一个信号变成可计数的记录：构造时绑定对象与信号，之后每次发射都会追加一条参数列表。断言要覆盖三件事而不是只看次数：次数（<code>count()</code>）、参数（<code>at(i)</code> 取第 i 次，再按索引取参数）、时机（在动作之前构造，避免漏掉同步发射）。如果信号来自队列连接或另一个线程，发射会异步到达，必须用 <code>QTRY_COMPARE(spy.count(), n)</code> 或 <code>spy.wait()</code> 等待事件循环处理，而不是立刻 <code>QCOMPARE</code>。</p><p>对模型通知还要检查参数语义：<code>rowsInserted</code> 的 <code>first</code> 与 <code>last</code> 是否正确，<code>dataChanged</code> 的左右索引与 roles 是否只覆盖受影响区域。批量插入时，正确实现只发一次 <code>rowsInserted</code>，首尾覆盖整批；逐行插入会发 N 次。Demo 中的 <code>test_rows_inserted_contract</code> 就断言了 <code>spy.at(0)[1:] == [0, 0]</code>。<code>QSignalSpy</code> 记录的是拷贝后的 <code>QVariant</code>，自定义类型若要通过队列传递，需要注册元类型；否则可能拿不到参数或出现警告。</p><p>Spy 也有边界：它只能证明“信号发了”，不能证明“视图刷新了”“用户看到了”。比如 <code>dataChanged</code> 发出去了，但视图的 <code>data()</code> 返回旧值，Spy 依然满足。因此 L2 之后仍需要 L3：点击、输入、检查控件状态与代理行数。另一个常见坑是把 Spy 建在动作之后，或对已被 <code>takeFirst()</code> 清空的 Spy 继续断言；测试失败时要先看日志里“实际 0 次”还是“实际 3 次”，再判断是产品问题还是测试构造顺序问题。</p><h2 id="gui-自动化-qtest-驱动鼠标键盘-但不承诺像素" tabindex="-1">GUI 自动化：QTest 驱动鼠标键盘，但不承诺像素 <a class="header-anchor" href="#gui-自动化-qtest-驱动鼠标键盘-但不承诺像素" aria-label="Permalink to &quot;GUI 自动化：QTest 驱动鼠标键盘，但不承诺像素&quot;">​</a></h2><p>Qt Widgets 的 GUI 自动化有三条常用路径：直接调用槽函数（最快，但绕过了控件状态与事件）；用 <code>QTest</code> 向控件发送鼠标/键盘事件（走事件分发，能覆盖启用状态、焦点与快捷键）；用可访问性接口或外部工具驱动（更接近真实用户，但依赖平台）。<code>QTest::mouseClick(widget, Qt::LeftButton)</code> 会把点击定位到控件中心；<code>QTest::keyClicks(lineEdit, &quot;battery&quot;)</code> 逐字符输入；<code>QTest::keyClick(widget, Qt::Key_Return)</code> 可以测试键盘确认路径。所有这些都依赖事件循环，所以测试进程里要有 <code>QApplication</code> 与事件处理。</p><p>定位元素时优先级应该是：稳定的 <code>objectName</code> 或访问器 &gt; 可访问性名称/角色 &gt; 模型索引 &gt; 显示文本 &gt; 截图坐标。坐标最脆：布局、字体缩放、DPI（每英寸点数，dots per inch）、主题、语言切换都会让坐标失效；文本也会因翻译、动态内容变化而漂移。对自绘控件，<code>objectName</code> 只解决“找到它”，点击位置仍需要约定；更好的方式是把交互区域抽象成可测试的槽或命令，再用少量像素级用例验证绘制。截图对比适合做视觉回归，但要固定主题、字体、缩放与渲染后端，并将差异阈值、基线更新流程写进 CI，否则会变成噪声源。</p><div class="table-wrap"><table class="data"><caption>表 2 · GUI 元素定位策略的稳定性与代价（条件：Qt Widgets 桌面应用，CI 使用 offscreen；真实显示环境的 DPI 与主题可能另设矩阵）</caption><thead><tr><th>定位方式</th><th>稳定性</th><th>维护成本</th><th>适用场景与边界</th></tr></thead><tbody><tr><td><code>objectName</code> / 公开访问器</td><td>高</td><td>低</td><td>按钮、输入框、表格等命名控件；改名后测试会明显失败，便于同步维护</td></tr><tr><td>可访问性名称与角色</td><td>中高</td><td>低</td><td>需要同时覆盖屏幕阅读器；翻译后需回归，但比纯文本稳定</td></tr><tr><td>模型索引 + 代理映射</td><td>中</td><td>中</td><td>表格/列表交互；依赖排序与过滤结果，应在测试中显式设置</td></tr><tr><td>显示文本 / 占位符</td><td>低到中</td><td>中</td><td>动态数据与本地化会变；仅适合稳定的短标签</td></tr><tr><td>截图坐标</td><td>低</td><td>高</td><td>自绘控件、拖拽、Canvas 类交互；要固定主题、字体、DPI 与平台</td></tr><tr><td>纯像素截图对比</td><td>低</td><td>高</td><td>视觉回归与排版验收；须设差异阈值与基线评审，不充当功能测试</td></tr></tbody></table></div><h2 id="可运行-demo-alarmpanel-的七条契约测试" tabindex="-1">可运行 Demo：AlarmPanel 的七条契约测试 <a class="header-anchor" href="#可运行-demo-alarmpanel-的七条契约测试" aria-label="Permalink to &quot;可运行 Demo：AlarmPanel 的七条契约测试&quot;">​</a></h2><p>本机没有 MSVC（Microsoft Visual C++）与 Qt C++ 工具链，因此 Demo 用 PySide6 6.12.1 的 <code>PySide6.QtTest</code> 运行，API 与 C++ 的 <code>QtTest</code> 同名同构；C++ 版与 CMake 接法见上文。Demo 是一个报警确认面板：<code>AlarmModel</code> 维护五列（时间、设备、等级、描述、确认），<code>AlarmFilterProxy</code> 按等级与关键字过滤，<code>AlarmPanel</code> 提供筛选、表格与确认按钮。运行环境为 Python 3.12.14、PySide6 6.12.1、<code>QT_QPA_PLATFORM=offscreen</code>，2026-12-24。</p><pre><code>
import sys
import time
from dataclasses import dataclass

from PySide6.QtCore import QAbstractTableModel, QModelIndex, QSortFilterProxyModel, Qt, Signal
from PySide6.QtTest import QSignalSpy, QTest
from PySide6.QtWidgets import (
    QApplication, QComboBox, QHBoxLayout, QLabel, QLineEdit, QPushButton, QTableView, QVBoxLayout, QWidget,
)


@dataclass
class Alarm:
    ts: str
    device: str
    severity: str
    message: str
    acked: bool = False


class AlarmModel(QAbstractTableModel):
    alarmRaised = Signal(str, str, str)
    HEADERS = [&quot;Time&quot;, &quot;Device&quot;, &quot;Severity&quot;, &quot;Message&quot;, &quot;Ack&quot;]

    def __init__(self):
        super().__init__()
        self._rows = []

    def rowCount(self, parent=QModelIndex()):
        return 0 if parent.isValid() else len(self._rows)

    def columnCount(self, parent=QModelIndex()):
        return 0 if parent.isValid() else len(self.HEADERS)

    def data(self, index, role=Qt.DisplayRole):
        if not index.isValid() or not (0 &lt;= index.row() &lt; len(self._rows)):
            return None
        a = self._rows[index.row()]
        if role == Qt.DisplayRole:
            return [a.ts, a.device, a.severity, a.message, &quot;yes&quot; if a.acked else &quot;no&quot;][index.column()]
        if role == Qt.TextAlignmentRole and index.column() in (2, 4):
            return int(Qt.AlignCenter)
        return None

    def headerData(self, section, orientation, role=Qt.DisplayRole):
        if role == Qt.DisplayRole and orientation == Qt.Horizontal:
            return self.HEADERS[section]
        return None

    def flags(self, index):
        return Qt.ItemIsEnabled | Qt.ItemIsSelectable

    def add_alarm(self, device, severity, message, ts=&quot;12:00:00&quot;):
        row = len(self._rows)
        self.beginInsertRows(QModelIndex(), row, row)
        self._rows.append(Alarm(ts, device, severity, message))
        self.endInsertRows()
        self.alarmRaised.emit(device, severity, message)
        return row

    def acknowledge(self, row):
        if not (0 &lt;= row &lt; len(self._rows)) or self._rows[row].acked:
            return
        self._rows[row].acked = True
        idx = self.index(row, 4)
        self.dataChanged.emit(idx, idx, [Qt.DisplayRole])


class AlarmFilterProxy(QSortFilterProxyModel):
    def __init__(self):
        super().__init__()
        self._severity = &quot;&quot;
        self._query = &quot;&quot;
        self.setDynamicSortFilter(True)

    def set_severity(self, severity):
        self._severity = &quot;&quot; if severity == &quot;All&quot; else severity
        self.invalidate()

    def set_query(self, text):
        self._query = text.strip().lower()
        self.invalidate()

    def filterAcceptsRow(self, row, parent):
        src = self.sourceModel()
        alarm = src._rows[row]
        if self._severity and alarm.severity != self._severity:
            return False
        return self._query in alarm.message.lower() or self._query in alarm.device.lower()


class AlarmPanel(QWidget):
    def __init__(self, model):
        super().__init__()
        self.model = model
        self.proxy = AlarmFilterProxy()
        self.proxy.setSourceModel(model)
        self.search = QLineEdit()
        self.search.setObjectName(&quot;search&quot;)
        self.search.setPlaceholderText(&quot;Filter message or device&quot;)
        self.severity = QComboBox()
        self.severity.setObjectName(&quot;severity&quot;)
        self.severity.addItems([&quot;All&quot;, &quot;Critical&quot;, &quot;Warning&quot;, &quot;Info&quot;])
        self.table = QTableView()
        self.table.setObjectName(&quot;alarmTable&quot;)
        self.table.setModel(self.proxy)
        self.ack_btn = QPushButton(&quot;Acknowledge&quot;)
        self.ack_btn.setObjectName(&quot;ackButton&quot;)
        self.ack_btn.setEnabled(False)
        self.summary = QLabel(&quot;0 alarms&quot;)

        bar = QHBoxLayout()
        bar.addWidget(self.search)
        bar.addWidget(self.severity)
        bar.addWidget(self.ack_btn)
        lay = QVBoxLayout(self)
        lay.addLayout(bar)
        lay.addWidget(self.table)
        lay.addWidget(self.summary)

        self.search.textChanged.connect(self.proxy.set_query)
        self.severity.currentTextChanged.connect(self.proxy.set_severity)
        self.ack_btn.clicked.connect(self._ack_selected)
        self.table.selectionModel().selectionChanged.connect(self._update_button)
        model.rowsInserted.connect(self._update_summary)
        model.dataChanged.connect(self._update_summary)
        self._update_summary()

    def _source_row(self):
        rows = self.table.selectionModel().selectedRows()
        return self.proxy.mapToSource(rows[0]).row() if rows else None

    def _ack_selected(self):
        row = self._source_row()
        if row is not None:
            self.model.acknowledge(row)
            self.table.clearSelection()

    def _update_button(self, *args):
        row = self._source_row()
        self.ack_btn.setEnabled(row is not None and not self.model._rows[row].acked)

    def _update_summary(self, *args):
        total, pending = len(self.model._rows), sum(not a.acked for a in self.model._rows)
        self.summary.setText(f&quot;{total} alarms, {pending} pending&quot;)


RESULTS = []
TESTS = []


def case(fn):
    TESTS.append(fn)
    return fn


def fresh_panel():
    model = AlarmModel()
    panel = AlarmPanel(model)
    panel.resize(720, 260)
    panel.show()
    QTest.qWait(30)
    return model, panel


@case
def test_model_shape_and_roles():
    model = AlarmModel()
    assert model.rowCount() == 0 and model.columnCount() == 5
    model.add_alarm(&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;)
    assert model.rowCount() == 1
    assert model.data(model.index(0, 2), Qt.DisplayRole) == &quot;Critical&quot;
    assert model.headerData(1, Qt.Horizontal, Qt.DisplayRole) == &quot;Device&quot;


@case
def test_rows_inserted_contract():
    model = AlarmModel()
    spy = QSignalSpy(model.rowsInserted)
    model.add_alarm(&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;)
    assert spy.count() == 1, spy.count()
    assert spy.at(0)[1:] == [0, 0], spy.at(0)
    model.add_alarm(&quot;DEV-02&quot;, &quot;Info&quot;, &quot;Heartbeat lost 3 s&quot;)
    assert spy.count() == 2


@case
def test_alarm_signal_payload():
    model = AlarmModel()
    spy = QSignalSpy(model.alarmRaised)
    model.add_alarm(&quot;PUMP-02&quot;, &quot;Critical&quot;, &quot;Overpressure&quot;)
    assert spy.count() == 1
    assert list(spy.at(0)) == [&quot;PUMP-02&quot;, &quot;Critical&quot;, &quot;Overpressure&quot;]


@case
def test_proxy_filter_and_query():
    model = AlarmModel()
    proxy = AlarmFilterProxy()
    proxy.setSourceModel(model)
    for device, sev, msg in [
        (&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;),
        (&quot;DEV-02&quot;, &quot;Info&quot;, &quot;Heartbeat lost 3 s&quot;),
        (&quot;DEV-03&quot;, &quot;Warning&quot;, &quot;Battery low 18%&quot;),
        (&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 96 C&quot;),
    ]:
        model.add_alarm(device, sev, msg)
    assert proxy.rowCount() == 4
    proxy.set_severity(&quot;Critical&quot;)
    assert proxy.rowCount() == 2
    proxy.set_query(&quot;temp&quot;)
    assert proxy.rowCount() == 2
    proxy.set_query(&quot;battery&quot;)
    assert proxy.rowCount() == 0
    proxy.set_severity(&quot;All&quot;)
    assert proxy.rowCount() == 1


@case
def test_data_changed_on_ack():
    model = AlarmModel()
    model.add_alarm(&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;)
    spy = QSignalSpy(model.dataChanged)
    model.acknowledge(0)
    assert spy.count() == 1
    assert model.data(model.index(0, 4), Qt.DisplayRole) == &quot;yes&quot;
    model.acknowledge(0)
    assert spy.count() == 1, &quot;second ack must be a no-op&quot;


@case
def test_mouse_click_acknowledges():
    model, panel = fresh_panel()
    panel.model.add_alarm(&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;)
    panel.table.selectRow(0)
    QTest.qWait(10)
    assert panel.ack_btn.isEnabled()
    QTest.mouseClick(panel.ack_btn, Qt.LeftButton)
    QTest.qWait(10)
    assert model._rows[0].acked is True
    assert panel.ack_btn.isEnabled() is False
    assert &quot;0 pending&quot; in panel.summary.text()


@case
def test_typing_filters_view():
    model, panel = fresh_panel()
    for device, sev, msg in [
        (&quot;DEV-01&quot;, &quot;Critical&quot;, &quot;Over temperature 92 C&quot;),
        (&quot;DEV-02&quot;, &quot;Info&quot;, &quot;Heartbeat lost 3 s&quot;),
        (&quot;DEV-03&quot;, &quot;Warning&quot;, &quot;Battery low 18%&quot;),
    ]:
        model.add_alarm(device, sev, msg)
    panel.search.setFocus()
    QTest.keyClicks(panel.search, &quot;battery&quot;)
    QTest.qWait(10)
    assert panel.proxy.rowCount() == 1, panel.proxy.rowCount()
    assert panel.proxy.index(0, 3).data() == &quot;Battery low 18%&quot;


def main():
    app = QApplication(sys.argv)
    for fn in TESTS:
        t0 = time.perf_counter()
        try:
            fn()
            RESULTS.append((fn.__name__, True, (time.perf_counter() - t0) * 1000, &quot;&quot;))
        except Exception as exc:  # noqa: BLE001
            RESULTS.append((fn.__name__, False, (time.perf_counter() - t0) * 1000, repr(exc)))
    failed = 0
    for name, ok, ms, err in RESULTS:
        print(f&quot;[{&#39;PASS&#39; if ok else &#39;FAIL&#39;}] {name:&lt;32s} {ms:6.1f} ms {err}&quot;)
        failed += 0 if ok else 1
    print(f&quot;{len(RESULTS) - failed} passed, {failed} failed&quot;)
    return 1 if failed else 0


if __name__ == &quot;__main__&quot;:
    sys.exit(main())
</code></pre><p>本机实际输出如下：七条用例全部通过，其中模型与信号类用例在 1 ms 以内，涉及窗口显示、鼠标点击与键盘输入的用例需要事件循环，分别约 68 ms 与 48 ms。最关键的三条是：<code>test_rows_inserted_contract</code> 证明一次插入只发一次通知且首尾索引为 0；<code>test_alarm_signal_payload</code> 不只数次数，还比对了设备、等级与描述；<code>test_mouse_click_acknowledges</code> 通过真实 <code>mouseClick</code> 触发按钮，验证模型被确认、按钮被禁用、摘要从 pending 变为 0 pending。</p><pre><code>
[PASS] test_model_shape_and_roles          0.1 ms 
[PASS] test_rows_inserted_contract         0.1 ms 
[PASS] test_alarm_signal_payload           0.0 ms 
[PASS] test_proxy_filter_and_query         0.2 ms 
[PASS] test_data_changed_on_ack            0.1 ms 
[PASS] test_mouse_click_acknowledges      68.4 ms 
[PASS] test_typing_filters_view           47.5 ms 
7 passed, 0 failed
</code></pre><p>如何验证测试本身有效？把上述任意一条断言改错（例如把 <code>spy.count() == 1</code> 改成 <code>== 2</code>），确认测试变红；把按钮的 <code>setEnabled(False)</code> 逻辑删掉，确认鼠标用例失败；把代理的 <code>invalidate()</code> 去掉，确认筛选用例失败。再连续跑 50 次，观察涉及事件的用例是否稳定。如果测试只验证“没崩”，它可能永远绿，也可能在改坏后继续绿——能力验证比通过率更重要。</p><p>注意 offscreen 的边界：本机 stderr 会提示找不到字体目录、offscreen 插件不支持 <code>propagateSizeHints()</code>，这不影响本 Demo 的模型、信号与事件断言，但说明没有做真实字体与绘制验证。若要验收视觉、DPI 缩放、快捷键冲突与真实窗口焦点，必须到带显示器的 CI runner 或人工验收环境再跑一轮；可以把同一测试二进制的 <code>-platform windows</code> 运行作为夜间任务。</p><h2 id="失效反例-qwait-200-带来的-1-50-偶发失败" tabindex="-1">失效反例：<code>qWait(200)</code> 带来的 1/50 偶发失败 <a class="header-anchor" href="#失效反例-qwait-200-带来的-1-50-偶发失败" aria-label="Permalink to &quot;失效反例：\`qWait(200)\` 带来的 1/50 偶发失败&quot;">​</a></h2><p><strong>现象</strong>：一个调用 <code>QTest::keyClicks()</code> 后立即断言行数的用例，在开发机 50 次全过，在 CI 上约每 50 次失败 1 次，失败时行数仍是旧值；重跑又通过。团队先把它标成“环境抖动”，把等待从 100 ms 加到 200 ms，失败率下降但没有消失；后来一次真实回归也出现“筛选没生效”，才发现测试等待掩盖了问题。</p><p><strong>根因</strong>：键盘事件被投递到事件队列后，输入法/代理过滤与视图刷新是异步的；<code>qWait(200)</code> 只是“睡 200 ms 并顺带处理事件”，在负载高的 runner 上不保证相关事件已经处理完。把固定睡眠当同步原语，失败概率随机器负载变化，且一旦变慢就误报。更隐蔽的是，测试里用同一个固定等待去等三个不同阶段，只要其中一个慢，就会把“测试环境慢”和“产品刷新慢”混在一起。</p><p><strong>验证</strong>：把 <code>qWait(200)</code> 换成 <code>QTRY_COMPARE(proxy.rowCount(), 1, 2000)</code>，并去掉睡眠；在 CI 上连续跑 500 次（或让 runner 并发压测），确认失败率为 0。再人为把过滤实现改成延迟刷新，确认 <code>QTRY_COMPARE</code> 会在超时后失败并打印实际值，而不是跟着变慢一起通过。把“固定 sleep”的用例单独打标签，统计其失败率，通常能直接找到不稳定来源。</p><p><strong>对策</strong>：用 <code>QTRY_VERIFY</code>/<code>QTRY_COMPARE</code> 等待“可观察条件”而不是时间；信号到达用 <code>QSignalSpy::wait()</code>；窗口显示用 <code>qWaitForWindowExposed</code> 并保留超时；确需等待动画或防抖时，用“最终状态 + 宽限上限”并记录理由。测试中禁止裸 sleep（或至少集中到一个有说明的 helper 中），CI 失败时保留 Qt Test 的 XML/文本日志与随机种子；不要用“失败自动重试”掩盖不稳定，先修根因。</p><div class="callout tip"><div class="callout-title">等待条件，不等待时间</div><p>GUI 测试里最值得反复检查的一句话是：“我到底在等什么？”如果答案是一个事件、一个属性变化或一个模型通知，就让框架等这个条件；如果只能等时间，说明同步点没有被设计出来。把等待条件写清楚，测试会同时更稳、更快，也更能暴露产品刷新逻辑的问题。</p></div><h2 id="ci-接法与测试预算" tabindex="-1">CI 接法与测试预算 <a class="header-anchor" href="#ci-接法与测试预算" aria-label="Permalink to &quot;CI 接法与测试预算&quot;">​</a></h2><p>CI 里把测试分成几个层次跑，比“一套全量”更容易定位。提交或合并请求阶段跑 L0–L2，外加少量 L3 冒烟；每次合并到主干跑完整的 offscreen L3；夜间或在带显示器的 runner 上跑 L4 与真实显示冒烟。CTest 支持并行（<code>ctest -j</code>），但 GUI 用例共享桌面/显示时要注意串行或使用独立 <code>QT_QPA_PLATFORM</code> 实例；offscreen 下多个进程互不干扰，通常可以并行。</p><p>测试输出要能被机器读。Qt Test 支持 <code>-o result.xml,junitxml</code> 之类的输出格式，CTest 也能生成 JUnit XML；把结果与失败日志作为构建产物保留。对超时设置硬上限（例如单用例 60 秒），避免一个卡死的 GUI 用例拖住整条流水线。失败时不要自动重试到通过；可以先标记 flaky 并隔离，但必须有负责人与期限。测试预算按“P95（95 分位）反馈时间”管理：如果 L3 变慢到 5 分钟，开发者会绕过它，门禁就失效了。</p><div class="table-wrap"><table class="data"><caption>表 3 · CI 测试分层触发与门禁建议（条件：中小团队单仓、Linux/Windows runner 各一；具体阈值按团队节奏设定）</caption><thead><tr><th>阶段</th><th>范围</th><th>触发</th><th>预算（示例）</th><th>门禁</th></tr></thead><tbody><tr><td>提交前/合并请求</td><td>L0 + L1 + 关键 L2</td><td>每次 push / PR（Pull Request）</td><td>≤ 2 分钟</td><td>失败阻断合并</td></tr><tr><td>主干</td><td>完整 L2 + offscreen L3</td><td>合并后</td><td>≤ 10 分钟</td><td>失败阻断发布标签</td></tr><tr><td>夜间</td><td>L4、回放、长稳、真实显示冒烟</td><td>每日定时</td><td>按设备占用定</td><td>失败通知负责人，不静默</td></tr><tr><td>发布候选</td><td>全套 + 干净环境 + 验收样例</td><td>打标签前</td><td>≤ 30 分钟</td><td>必须全部通过</td></tr><tr><td>不稳定用例</td><td>隔离集 + 统计</td><td>连续失败</td><td>不占主干预算</td><td>限期修复，不自动重试到绿</td></tr></tbody></table></div><h2 id="测试评审清单" tabindex="-1">测试评审清单 <a class="header-anchor" href="#测试评审清单" aria-label="Permalink to &quot;测试评审清单&quot;">​</a></h2><ol class="steps"><li><strong>层次对应</strong>：每个需求至少有一条测试落在正确的层；模型、信号、控件、端到端不互相冒充。</li><li><strong>信号三件事</strong>：<code>QSignalSpy</code> 同时断言次数、参数与时机；队列连接用 <code>QTRY_*</code> 等待。</li><li><strong>模型契约</strong>：自定义模型加 <code>QAbstractItemModelTester</code>；批量操作只发一次首尾正确的通知。</li><li><strong>控件可定位</strong>：关键控件有稳定 <code>objectName</code> 或访问器；测试不依赖纯文本与坐标，除非明确是视觉用例。</li><li><strong>事件同步</strong>：没有裸 sleep；使用 <code>QTRY_VERIFY</code>/<code>QTRY_COMPARE</code>/<code>QSignalSpy::wait()</code> 等待可观察条件。</li><li><strong>能力验证</strong>：至少做过一次“故意改坏实现”或“改错断言”，确认测试会失败；不是只看通过率。</li><li><strong>平台边界</strong>：offscreen 与真实显示各覆盖哪些风险写清楚；视觉、DPI、字体、焦点在真实环境验收。</li><li><strong>CI 预算</strong>：分层触发、超时、日志与 JUnit 产物齐全；不稳定用例有负责人和期限。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/05-engineering/testing.html">测试分层与 HIL</a>：替身、仿真、HIL 与测试门禁的完整体系。</li><li><a href="/host/01-foundation/model-view-delegate.html">Model/View 与委托</a>：模型契约、代理与通知成本的来源。</li><li><a href="/host/07-modern/qt-model-threading.html">模型/视图与后台线程</a>：<code>QAbstractItemModel</code> 的线程边界与批量更新。</li><li><a href="/host/01-foundation/cmake-qt-project.html">CMake 与 Qt 工程结构</a>：测试目标如何与产品目标共存。</li><li><a href="/host/06-python-mfc/index.html">Python、MFC 与系统集成</a>：本页所在章节的阅读顺序。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>Qt Group, <em>Qt Test Overview</em>（官方文档，A）：测试类结构、<code>QTEST_MAIN</code>、断言、数据驱动与输出格式。 <a href="https://doc.qt.io/qt-6/qtest-overview.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QSignalSpy Class</em> 与 <em>QTest Namespace</em>（官方文档，A）：信号记录、<code>wait()</code>、鼠标/键盘事件模拟与 <code>QTRY_*</code> 宏。 <a href="https://doc.qt.io/qt-6/qsignalspy.html" target="_blank" rel="noopener">doc.qt.io</a> · <a href="https://doc.qt.io/qt-6/qtest.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QAbstractItemModelTester Class</em> 与 <em>QAbstractItemModel Class</em>（官方文档，A）：模型契约的测试类与索引、通知规则。 <a href="https://doc.qt.io/qt-6/qabstractitemmodeltester.html" target="_blank" rel="noopener">doc.qt.io</a> · <a href="https://doc.qt.io/qt-6/qabstractitemmodel.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Kitware, <em>CTest Command-Line Interface</em>（官方文档，A）：<code>ctest</code> 的环境变量、输出与 JUnit 结果生成。 <a href="https://cmake.org/cmake/help/latest/manual/ctest.1.html" target="_blank" rel="noopener">cmake.org</a></li><li>Qt for Python, <em>QtTest Module Documentation</em>（官方文档，A）：PySide6 中 <code>QTest</code> 与 <code>QSignalSpy</code> 的 Python 用法；具体 API 以安装的 PySide6 版本为准。 <a href="https://doc.qt.io/qtforpython-6/" target="_blank" rel="noopener">doc.qt.io</a></li><li>Gerard Meszaros, <em>xUnit Test Patterns: Refactoring Test Code</em>（教材，C）：测试替身、可维护测试与同步等待的模式来源。</li><li>可复现实测（C）：Demo 的七条用例输出来自本机 Python 3.12.14 / PySide6 6.12.1 / offscreen，2026-12-24；耗时只用于说明事件用例与纯模型用例的量级差异，不是基准。</li><li>工程经验（D）：187 个测试全绿与 1/50 偶发失败的场景为匿名化项目复盘；修复方向与 <code>QTRY_*</code> 的使用原则为工程经验。</li></ol><p>截至 2026-12，Qt 6 的 Qt Test 宏、输出格式与 PySide6 支持情况以所用版本的官方文档为准；不同平台的事件投递、窗口暴露与 offscreen 行为可能存在差异，验收前请在本项目目标系统上复测，并以官方文档为准。本文的 C++ 代码为示意，未在本机编译；实际项目请按目标 Qt 版本与编译器验证。</p>`,48)])])}const q=t(d,[["render",s]]);export{m as __pageData,q as default};
