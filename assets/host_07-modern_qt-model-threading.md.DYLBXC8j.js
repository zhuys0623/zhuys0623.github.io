import{_ as t,o,c as d,a6 as r}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"模型/视图与后台线程：QAbstractItemModel 的线程安全与批量更新","description":"从后台线程直接 appendRow 导致运行数小时后崩溃讲起，讲清 QAbstractItemModel 的线程亲和、队列连接、批量插入与代理过滤的正确做法，并给出可运行 Demo、通知次数与事件循环延迟的实测。","frontmatter":{"title":"模型/视图与后台线程：QAbstractItemModel 的线程安全与批量更新","description":"从后台线程直接 appendRow 导致运行数小时后崩溃讲起，讲清 QAbstractItemModel 的线程亲和、队列连接、批量插入与代理过滤的正确做法，并给出可运行 Demo、通知次数与事件循环延迟的实测。","outline":[2,3]},"headers":[],"relativePath":"host/07-modern/qt-model-threading.md","filePath":"host/07-modern/qt-model-threading.md","lastUpdated":1798101588000}'),n={name:"host/07-modern/qt-model-threading.md"};function a(s,e,c,i,l,h){return o(),d("div",null,[...e[0]||(e[0]=[r(`<header class="doc-head"><div class="eyebrow">上位机 · 07 现代架构与框架</div><h1>模型/视图与后台线程：QAbstractItemModel 的线程安全与批量更新</h1><p class="doc-lead">采集线程每秒产生几百条数据，界面却要稳定刷新：最直觉的做法是让线程直接往模型里 <code>appendRow</code>，它往往能“跑上几个小时”，然后在某个滚动或过滤动作里崩掉。问题不在某一行代码，而在线程亲和、通知语义与批量边界。本文把模型当作只有一个记账员的账本，讲清谁可以在哪个线程动它、怎样用队列连接交接快照、批量与代理如何取舍，并给出可运行的 PySide6 Demo 与实测。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MOD-MODEL</span><span class="chip">维度：07 · 模型/视图与并发</span><span class="chip tone-brand">基线：Qt 6.5 LTS · C++20 · QAbstractItemModel</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-采集线程直接-appendrow-四小时后崩在滚动条上" tabindex="-1">工程现场：采集线程直接 appendRow，四小时后崩在滚动条上 <a class="header-anchor" href="#工程现场-采集线程直接-appendrow-四小时后崩在滚动条上" aria-label="Permalink to &quot;工程现场：采集线程直接 appendRow，四小时后崩在滚动条上&quot;">​</a></h2><p>一个多通道电池测试台的上位机，4 个通道、每通道 50 Hz，后台线程每次读到一个采样就调用 <code>model-&gt;appendRow(...)</code>，界面用 <code>QTableView</code> 加一个按状态过滤的代理实时显示。开发阶段跑五分钟没问题，演示也正常。现场连续测试四小时后，程序在操作员拖动滚动条时崩溃；错误堆栈落在 <code>QSortFilterProxyModel::filterAcceptsRow</code> 与视图的 <code>data()</code> 里，指向已经被重分配的数组。把采集频率减半后，崩溃变成“偶发”，没有人能稳定复现。</p><p>根因有两个层面。第一是线程亲和：模型对象属于 GUI（Graphical User Interface，图形用户界面）线程，视图与代理都在 GUI 线程读它，而采集线程在另一个线程改它，既没有锁也没有队列交接；<code>beginInsertRows</code>/<code>endInsertRows</code> 的保护只能让 GUI 线程知道自己改了什么，防不了另一个线程同时改。第二是通知成本：每行一次 <code>rowsInserted</code>，代理每行重新过滤、视图每行更新滚动范围，200 次/秒的通知让界面在数据量上来后出现明显拖尾，操作员开始拖动滚动条时正好撞上竞态。</p><p>这类问题在 Debug 构建里可能被 <code>QAbstractItemModelTester</code> 或断言提前抓住，在 Release 里则表现为偶发崩溃、行错位或过滤结果缺失。修复不是加一把全局互斥锁了事：即使锁住了模型，视图仍可能在 GUI 线程读到一半时被 worker 阻塞，界面照样卡；正确方向是“单线程拥有模型 + 后台线程产出快照 + 队列连接批量入库”。</p><h2 id="直觉模型-模型是-账本-只有一个记账员" tabindex="-1">直觉模型：模型是“账本”，只有一个记账员 <a class="header-anchor" href="#直觉模型-模型是-账本-只有一个记账员" aria-label="Permalink to &quot;直觉模型：模型是“账本”，只有一个记账员&quot;">​</a></h2><p>把模型想成一本账：视图、代理、委托都只是查账的人，记账员（模型所属线程）只有一个。后台采集线程不是第二个记账员，它只是把一摞已经算好的流水交给记账员——通过队列连接把事件投到记账员所在的线程，由记账员统一改账本并发通知。只要坚持这个模型，就不需要为“谁在读、谁在写”发明复杂的锁协议。</p><p>由此得到五条硬规则。第一，模型的创建、读取与修改都在它所属的线程（通常是 GUI 线程）；worker 线程不持有模型指针，也不调用 <code>data()</code>、<code>rowCount()</code> 或任何 <code>begin*/end*</code>。第二，worker 只发不可变或独立拷贝的快照；C++ 里按值传 <code>QVector&lt;Sample&gt;</code>，Python 里传新列表或 frozen dataclass，且不要把 worker 还会继续修改的容器直接交出去。第三，跨线程连接使用 <code>Qt::QueuedConnection</code>（或 <code>AutoConnection</code> 在跨线程时自动排队），不要用 <code>DirectConnection</code>。第四，任何修改必须用成对的 <code>begin*</code>/<code>end*</code> 包住，且只在修改前后各调一次。第五，用 <code>QThread::currentThread()</code> 与模型 <code>thread()</code> 的断言作为最后一道保险，并让测试与 Debug 构建暴露越线调用。</p><div class="table-wrap"><table class="data"><caption>表 1 · 模型/视图相关对象的线程归属与允许操作（条件：Qt Widgets + 单 GUI 线程；QML（Qt Modeling Language）场景下视图同样在 GUI/渲染线程，模型归属原则不变）</caption><thead><tr><th>对象</th><th>线程归属</th><th>谁可以调用</th><th>禁止事项</th></tr></thead><tbody><tr><td><code>TelemetryModel</code></td><td>GUI 线程</td><td>GUI 线程的视图、代理、worker 投递的槽</td><td>worker 直接 <code>appendRow</code>、在锁外被并发读取</td></tr><tr><td><code>QTableView</code> / 委托</td><td>GUI 线程</td><td>仅 GUI 线程</td><td>worker 触碰控件、直接调用 <code>viewport()</code> 或设置模型</td></tr><tr><td><code>QSortFilterProxyModel</code></td><td>GUI 线程</td><td>仅 GUI 线程</td><td>worker 调 <code>invalidate()</code>；在源模型批量变更中频繁重排</td></tr><tr><td><code>TelemetryWorker</code></td><td>worker 线程</td><td>采集、解析、计算；发射信号</td><td>持有 QWidget、访问模型、发可变对象引用</td></tr><tr><td><code>QThread</code> 对象本身</td><td>创建它的线程（通常是 GUI）</td><td><code>start/quit/wait/requestInterruption</code> 等线程安全方法</td><td>把 worker 的槽写在 <code>QThread</code> 子类里再误以为在工作线程执行</td></tr></tbody></table></div><h2 id="更新语义-reset、insertrows、datachanged-与-layoutchanged" tabindex="-1">更新语义：reset、insertRows、dataChanged 与 layoutChanged <a class="header-anchor" href="#更新语义-reset、insertrows、datachanged-与-layoutchanged" aria-label="Permalink to &quot;更新语义：reset、insertRows、dataChanged 与 layoutChanged&quot;">​</a></h2><p>选错通知方式，即使线程安全也会卡。全量 <code>beginResetModel()</code>/<code>endResetModel()</code> 会把所有持久索引、选择、展开状态、代理映射一并作废，视图会重新查询整张表；它适合“换数据源”或“一次替换全部内容”，不适合每批追加。增量插入用 <code>beginInsertRows(parent, first, last)</code>/<code>endInsertRows()</code>，只影响新行区间；修改已有行用 <code>dataChanged(topLeft, bottomRight, roles)</code>，并尽量只发实际变化的列与角色；移动用 <code>beginMoveRows</code>；行列结构大改才用 <code>layoutAboutToBeChanged</code>/<code>layoutChanged</code> 并维护持久索引。</p><p>“全量刷新”在数据量小、刷新频率低时最省事，但在长稳测试里往往是性能问题的源头：每秒一次 reset，视图滚动条会跳回顶部、选中行丢失、代理重建映射，操作员无法在表格上工作。批量追加也有取舍：一批太大，单次插入在 GUI 线程占用时间过长，会卡顿；一批太小，通知次数又上去了。工程上的常见做法是按“行数或时间窗口”二选一，例如 50–250 行或 50–100 ms 触发一次；在高频采集时用后者，让界面以固定节奏更新而不是被数据速率牵着走。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常见模型更新方式的语义与代价（条件：QTableView + QSortFilterProxyModel；实际耗时受可见行数、代理复杂度、角色与委托绘制影响）</caption><thead><tr><th>方式</th><th>视图/代理重算范围</th><th>对持久索引与选区</th><th>适用场景</th></tr></thead><tbody><tr><td><code>beginResetModel</code></td><td>全表、全部映射</td><td>全部失效，滚动与选中可能丢</td><td>切换数据源、整体替换、结构变化</td></tr><tr><td><code>beginInsertRows</code></td><td>新增行区间；代理增量过滤</td><td>既有索引通常保留</td><td>追加日志/采样、批量入库</td></tr><tr><td><code>beginRemoveRows</code></td><td>被删行区间</td><td>受影响索引失效</td><td>环形缓冲淘汰旧数据、删除记录</td></tr><tr><td><code>dataChanged</code></td><td>给定矩形与角色</td><td>索引保留，视图只更新对应区域</td><td>状态变更、确认、数值刷新</td></tr><tr><td><code>layoutChanged</code></td><td>代理重新排序/过滤可能大量重算</td><td>需显式维护持久索引</td><td>排序键变化等结构性重排</td></tr></tbody></table></div><h2 id="后台线程与队列连接-worker-的正确骨架" tabindex="-1">后台线程与队列连接：worker 的正确骨架 <a class="header-anchor" href="#后台线程与队列连接-worker-的正确骨架" aria-label="Permalink to &quot;后台线程与队列连接：worker 的正确骨架&quot;">​</a></h2><p>C++ 里最常见的错误是继承 <code>QThread</code> 并在子类里加槽，以为槽会在新线程执行；实际上 <code>QThread</code> 对象仍属于创建它的线程，只有 <code>run()</code> 在新线程。推荐把 worker 做成独立 <code>QObject</code>，<code>moveToThread(thread)</code> 后通过 <code>thread-&gt;started</code> 触发 <code>run()</code>，worker 的信号与 GUI 侧模型的槽用 <code>QueuedConnection</code> 相连。退出时先发中断请求，让循环自然结束并发 <code>finished</code>，再 <code>quit()</code> 与 <code>wait()</code>；不要在析构里直接 <code>terminate()</code>，那会绕过一切清理。</p><p>退出顺序还有一个容易忽略的竞态：worker 已经 <code>finished</code>，但最后一批 <code>batchReady</code> 还在事件队列里等待投递。如果马上销毁模型或关闭窗口，队列里的槽可能落到已析构对象上。正确做法是让模型与 worker 的生命周期归属于同一个窗口/上下文，先断开连接或让 GUI 线程处理完积压事件，再销毁；或者让 worker 在 <code>finished</code> 前等待所有批次被确认。Demo 里用事件循环直到 <code>thread.finished</code> 再退出，简单但不等于通用；生产代码要把“最后一批数据”纳入关闭握手。</p><pre><code>
// 关键约束：模型只在 GUI 线程被修改；worker 只发不可变快照
struct Sample {
    int seq;
    QString device;
    int millivolt;
    QString status;
};
Q_DECLARE_METATYPE(Sample)

class TelemetryModel : public QAbstractTableModel {
    Q_OBJECT
public:
    void insertBatch(const QVector&lt;Sample&gt; &amp;rows) {
        if (QThread::currentThread() != thread()) {   // 只在该模型所属线程动手
            qWarning() &lt;&lt; &quot;model touched from worker thread&quot;;
            return;
        }
        if (rows.isEmpty()) return;
        const int first = m_rows.size();
        beginInsertRows(QModelIndex(), first, first + rows.size() - 1);
        m_rows += rows;
        endInsertRows();
    }
private:
    QVector&lt;Sample&gt; m_rows;
};

class TelemetryWorker : public QObject {
    Q_OBJECT
public slots:
    void run() {
        for (int b = 0; b &lt; m_batches &amp;&amp; !QThread::currentThread()-&gt;isInterruptionRequested(); ++b) {
            QVector&lt;Sample&gt; batch = acquireBatch();  // 耗时采集/解析留在 worker 线程
            emit batchReady(batch);                  // 值传递，队列投递到 GUI 线程
            QThread::msleep(m_intervalMs);
        }
        emit finished();
    }
signals:
    void batchReady(QVector&lt;Sample&gt; rows);
    void finished();
};

// 组合处（GUI 线程）；启动前 qRegisterMetaType&lt;QVector&lt;Sample&gt;&gt;() 并注册 Sample
auto *thread = new QThread(this);
auto *worker = new TelemetryWorker;
worker-&gt;moveToThread(thread);
QObject::connect(thread, &amp;QThread::started, worker, &amp;TelemetryWorker::run);
QObject::connect(worker, &amp;TelemetryWorker::batchReady,
                 model, &amp;TelemetryModel::insertBatch, Qt::QueuedConnection);
QObject::connect(worker, &amp;TelemetryWorker::finished, thread, &amp;QThread::quit);
QObject::connect(thread, &amp;QThread::finished, worker, &amp;QObject::deleteLater);
thread-&gt;start();
// 退出：requestInterruption() → thread-&gt;quit() → thread-&gt;wait()，不在 GUI 线程里无限等
</code></pre><p>上例把批量插入的边界放在模型方法里：worker 只负责采集与分块，模型只负责“一次 begin/end 插入一批”，连接处用 <code>Qt::QueuedConnection</code> 保证模型方法在 GUI 线程执行。若批大小是动态的（按时间窗口聚合），可以让 worker 在窗口结束时发一批，或由 GUI 侧定时器把队列里的批次合并后再 <code>insertBatch</code>；无论哪种，都要保证单次 <code>beginInsertRows</code> 的 <code>first/last</code> 与实际追加的行数一致，否则视图与代理会错位。</p><h2 id="批量与代理过滤-把通知次数降下来" tabindex="-1">批量与代理过滤：把通知次数降下来 <a class="header-anchor" href="#批量与代理过滤-把通知次数降下来" aria-label="Permalink to &quot;批量与代理过滤：把通知次数降下来&quot;">​</a></h2><p>批量并不是“越大越好”。把 10,000 行一次插进去，通知次数只有 1，但 GUI 线程会在一次事件里做大量工作，滚动与输入都要等；同时代理过滤、视图布局、滚动范围计算都集中在一次调用里，卡顿更明显。批次太小则相反：通知、代理重算与布局更新的固定成本被重复支付。选择批大小要从“事件循环预算”倒推：目标 60 Hz 下每帧 16.7 ms，留出绘制与输入余量，单次模型更新尽量控制在个位数毫秒；如果做不到，就把大任务切成小块并用定时器让出主循环。</p><p>代理模型是另一个放大器。源模型每插入一批，<code>QSortFilterProxyModel</code> 都要按过滤条件评估新行、按排序列重新排序并发出自己的通知；如果 <code>dynamicSortFilter</code> 开着，排序/过滤函数还会在数据变化时反复触发。批量填充期间可以暂时关闭动态排序过滤，填完后统一 <code>invalidate()</code>；但关闭期间视图看到的是旧映射，用户可能看到瞬时的中间状态，所以要配合忙碌指示或短时间窗口。过滤函数本身要轻：不要在 <code>filterAcceptsRow</code> 里做字符串拼接、正则编译或数据库查询；提前把可过滤字段放到角色里。</p><div class="table-wrap"><table class="data"><caption>表 3 · 批次大小与刷新策略的取舍（条件：单模型单视图、QSortFilterProxyModel 简单过滤；实际值需在目标机器上测）</caption><thead><tr><th>策略</th><th>通知次数</th><th>单次 GUI 占用</th><th>适用条件</th><th>注意点</th></tr></thead><tbody><tr><td>逐行插入</td><td>每行 1 次</td><td>小，但固定成本重复</td><td>低频、单条手工操作</td><td>200 行/秒以上通常拖尾；代理重算频繁</td></tr><tr><td>50–250 行一批</td><td>每批 1 次</td><td>通常 &lt; 数毫秒</td><td>高频遥测、日志汇总</td><td>批次边界要稳定；保证 first/last 正确</td></tr><tr><td>按 50–100 ms 时间窗聚合</td><td>固定频率</td><td>可预算、平滑</td><td>数据速率波动大、界面刷新有节奏</td><td>依赖定时器精度；关闭时要有最后 flush</td></tr><tr><td>整表 reset</td><td>1 次</td><td>全量查询与重建</td><td>切换数据源、重新加载</td><td>选区、滚动、持久索引丢失</td></tr></tbody></table></div><h2 id="可运行-demo-6000-行遥测的线程化批量入库" tabindex="-1">可运行 Demo：6000 行遥测的线程化批量入库 <a class="header-anchor" href="#可运行-demo-6000-行遥测的线程化批量入库" aria-label="Permalink to &quot;可运行 Demo：6000 行遥测的线程化批量入库&quot;">​</a></h2><p>Demo 用 PySide6 6.12.1 实现与上文 C++ 骨架同构的模型、代理与 worker，并在本机以 <code>QT_QPA_PLATFORM=offscreen</code> 运行。两部分：前半段对比“8 批 × 250 行”与“2,000 次逐行插入”的通知次数与耗时；后半段让 worker 线程按 200 行一批、间隔 12 ms 产生 6,000 行，主线程用 5 ms 心跳定时器记录事件循环延迟，<code>QSignalSpy</code> 统计 <code>rowsInserted</code> 次数，代理按状态过滤 WARN。Python 3.12.14，2026-12-24。</p><pre><code>
import statistics
import sys
import time
from dataclasses import dataclass

from PySide6.QtCore import (
    QAbstractTableModel, QEventLoop, QModelIndex, QObject, QSortFilterProxyModel, QThread, QTimer, Qt, Signal, Slot,
)
from PySide6.QtTest import QSignalSpy
from PySide6.QtWidgets import QApplication

HEADERS = [&quot;Seq&quot;, &quot;Device&quot;, &quot;mV&quot;, &quot;Status&quot;]


@dataclass(frozen=True)
class Sample:
    seq: int
    device: str
    millivolt: int
    status: str


class TelemetryModel(QAbstractTableModel):
    def __init__(self):
        super().__init__()
        self._rows = []
        self.wrong_thread = 0

    def rowCount(self, parent=QModelIndex()):
        return 0 if parent.isValid() else len(self._rows)

    def columnCount(self, parent=QModelIndex()):
        return 0 if parent.isValid() else len(HEADERS)

    def data(self, index, role=Qt.DisplayRole):
        if not index.isValid() or role != Qt.DisplayRole:
            return None
        s = self._rows[index.row()]
        return [s.seq, s.device, s.millivolt, s.status][index.column()]

    def headerData(self, section, orientation, role=Qt.DisplayRole):
        if orientation == Qt.Horizontal and role == Qt.DisplayRole:
            return HEADERS[section]
        return None

    @Slot(list)
    def insert_batch(self, rows):
        if QThread.currentThread() is not self.thread():
            self.wrong_thread += 1
            raise RuntimeError(&quot;model touched from worker thread&quot;)
        if not rows:
            return
        first = len(self._rows)
        last = first + len(rows) - 1
        self.beginInsertRows(QModelIndex(), first, last)
        self._rows.extend(rows)
        self.endInsertRows()


class TelemetryWorker(QObject):
    batchReady = Signal(list)
    finished = Signal()

    def __init__(self, batches, batch_size, interval_ms):
        super().__init__()
        self.batches = batches
        self.batch_size = batch_size
        self.interval_gap = interval_ms / 1000.0
        self._seq = 0

    @Slot()
    def run(self):
        for _ in range(self.batches):
            rows = []
            for _i in range(self.batch_size):
                seq = self._seq
                self._seq += 1
                rows.append(Sample(seq, f&quot;BMS-{seq % 4 + 1}&quot;, 3300 + seq % 17, &quot;WARN&quot; if seq % 50 == 0 else &quot;OK&quot;))
            self.batchReady.emit(rows)
            time.sleep(self.interval_gap)
        self.finished.emit()


def bulk_compare(app):
    model = TelemetryModel()
    proxy = QSortFilterProxyModel()
    proxy.setSourceModel(model)
    proxy.setFilterKeyColumn(3)
    proxy.setFilterFixedString(&quot;WARN&quot;)
    spy = QSignalSpy(model.rowsInserted)
    rows = [Sample(i, f&quot;BMS-{i % 4 + 1}&quot;, 3300 + i % 17, &quot;WARN&quot; if i % 50 == 0 else &quot;OK&quot;) for i in range(2000)]
    t0 = time.perf_counter()
    for i in range(0, len(rows), 250):
        model.insert_batch(rows[i : i + 250])
    batch_ms = (time.perf_counter() - t0) * 1000
    batch_signals = spy.count()
    batch_proxy = proxy.rowCount()

    model2 = TelemetryModel()
    proxy2 = QSortFilterProxyModel()
    proxy2.setSourceModel(model2)
    proxy2.setFilterKeyColumn(3)
    proxy2.setFilterFixedString(&quot;WARN&quot;)
    spy2 = QSignalSpy(model2.rowsInserted)
    t0 = time.perf_counter()
    for row in rows:
        model2.insert_batch([row])
    row_ms = (time.perf_counter() - t0) * 1000
    row_signals = spy2.count()
    row_proxy = proxy2.rowCount()
    print(f&quot;bulk 2000 rows: batch(250) signals={batch_signals} proxy={batch_proxy} time={batch_ms:.1f} ms&quot;)
    print(f&quot;bulk 2000 rows: per-row    signals={row_signals} proxy={row_proxy} time={row_ms:.1f} ms&quot;)


def threaded(app):
    model = TelemetryModel()
    proxy = QSortFilterProxyModel()
    proxy.setSourceModel(model)
    proxy.setFilterKeyColumn(3)
    proxy.setFilterFixedString(&quot;WARN&quot;)
    spy = QSignalSpy(model.rowsInserted)

    batches, batch_size, interval_ms = 30, 200, 12
    worker = TelemetryWorker(batches, batch_size, interval_ms)
    thread = QThread()
    worker.moveToThread(thread)
    thread.started.connect(worker.run)
    worker.batchReady.connect(model.insert_batch, Qt.QueuedConnection)

    gaps = []
    last = [time.perf_counter()]

    def heartbeat():
        now = time.perf_counter()
        gaps.append((now - last[0]) * 1000)
        last[0] = now

    timer = QTimer()
    timer.setTimerType(Qt.PreciseTimer)
    timer.setInterval(5)
    timer.timeout.connect(heartbeat)

    loop = QEventLoop()
    worker.finished.connect(thread.quit)
    thread.finished.connect(loop.quit)
    QTimer.singleShot(10000, loop.quit)

    t0 = time.perf_counter()
    timer.start()
    thread.start()
    loop.exec()
    elapsed = (time.perf_counter() - t0) * 1000
    timer.stop()
    thread.quit()
    thread.wait(2000)

    steady = gaps[1:]
    print(f&quot;threaded {batch_size}x{batches}={batch_size * batches} rows: rowsInserted signals={spy.count()} &quot;
          f&quot;proxy={proxy.rowCount()} wrong_thread={model.wrong_thread}&quot;)
    print(f&quot;elapsed={elapsed:.1f} ms  heartbeat n={len(steady)}  max_gap={max(steady):.1f} ms  &quot;
          f&quot;p95_gap={sorted(steady)[int(len(steady) * 0.95)]:.1f} ms&quot;)


def main():
    app = QApplication(sys.argv)
    bulk_compare(app)
    threaded(app)


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下（一次运行，耗时随机器负载波动，通知次数与行数是确定的）：批量插入 2,000 行只发 8 次 <code>rowsInserted</code>，逐行插入发 2,000 次；在本机没有挂视图的 offscreen 场景里耗时分别为 8.8 ms 与 16.3 ms，差异不算夸张，因为真正昂贵的布局/绘制没有发生——挂了真实视图并开代理排序时差距会更大。线程部分 30 批 × 200 行得到 30 次通知、代理 120 行（每 50 行一个 WARN）、越线计数为 0；总耗时约 379 ms（30 × 12 ms 的发送间隔加调度开销），心跳最大间隔 6.0 ms、P95 为 5.7 ms。</p><pre><code>
bulk 2000 rows: batch(250) signals=8 proxy=40 time=8.8 ms
bulk 2000 rows: per-row    signals=2000 proxy=40 time=16.3 ms
threaded 200x30=6000 rows: rowsInserted signals=30 proxy=120 wrong_thread=0
elapsed=378.9 ms  heartbeat n=74  max_gap=6.0 ms  p95_gap=5.7 ms
</code></pre><p>验证方式：把 <code>batch_size</code> 改成 1、<code>batches</code> 改成 2,000，确认通知次数接近 2,000、耗时上升；把 <code>interval_ms</code> 改成 100，确认心跳间隔随数据变稀而不变差；把 <code>model.insert_batch</code> 直接连成 <code>DirectConnection</code> 并让 worker 直接调用，观察 <code>wrong_thread</code> 断言或异常——这能证明保护逻辑在工作。再用真实 <code>QTableView</code> 挂上代理跑一遍，比较有视图与无视图的差异；本 Demo 的数字不能直接当作有视图时的性能。</p><p>两个边界需要明确。第一，<code>QTimer</code> 心跳的“最大间隔”只有 5 ms 粒度，用于发现几十毫秒级卡顿可以，用于微秒级测量不够；更严谨的延迟分布要用高分辨率计时与多次采样。第二，Python 的 GIL（Global Interpreter Lock，全局解释器锁）并不会让“跨线程传对象”变安全：Demo 的 <code>Sample</code> 是 frozen dataclass，worker 每次新建列表，主线程只读；如果传的是 worker 仍在修改的列表，即使队列连接也照样会出数据竞争。C++ 里按值传容器也一样：拷贝发生在发射线程，槽拿到的是独立副本。</p><h2 id="失效反例-worker-线程直接改模型-代理索引在滚动时越界" tabindex="-1">失效反例：worker 线程直接改模型，代理索引在滚动时越界 <a class="header-anchor" href="#失效反例-worker-线程直接改模型-代理索引在滚动时越界" aria-label="Permalink to &quot;失效反例：worker 线程直接改模型，代理索引在滚动时越界&quot;">​</a></h2><p><strong>现象</strong>：4 通道 50 Hz 采集运行约四小时后，拖动滚动条或切换过滤条件时崩溃，堆栈在 <code>QSortFilterProxyModel::filterAcceptsRow</code> 或 <code>QTableView::paintEvent</code>；有时不崩，而是表格出现重复行、漏行或过滤结果停留在旧状态；Debug 构建偶发 <code>QAbstractItemModelTester</code> 报告索引不一致。</p><p><strong>根因</strong>：worker 线程直接调用 <code>appendRow</code>，在 GUI 线程视图/代理读取 <code>rowCount()</code> 与 <code>data()</code> 的同时修改内部容器；<code>beginInsertRows</code> 只通知 GUI 线程“我要插入了”，并没有阻止另一个线程在同一时刻改数据。再叠加每行一次通知和动态过滤，代理的映射与源模型的尺寸短暂不一致，滚动或重绘时便访问越界。把频率降低、把 <code>QVector</code> 换成 <code>std::vector</code>、或者加一个只在 worker 侧使用的锁，都不能解决跨线程读写模型本身的问题。</p><p><strong>验证</strong>：在模型的 <code>insertBatch</code>、<code>data</code>、<code>rowCount</code> 与 <code>beginInsertRows</code>/<code>endInsertRows</code> 入口加线程断言（<code>QThread::currentThread() != thread()</code> 即 <code>qFatal</code> 或计数告警），Debug 构建挂 <code>QAbstractItemModelTester</code>；把采集频率拉高到 200 Hz 并持续滚动，观察越线计数或断言是否触发。再用 ThreadSanitizer 一类的数据竞争检测工具（在支持的平台上）确认跨线程读写。</p><p><strong>对策</strong>：worker 只产出不可变批次并用 <code>QueuedConnection</code> 投递；模型的读写全部留在 GUI 线程；批量插入用一次 <code>beginInsertRows</code>/<code>endInsertRows</code>；增加线程断言与模型测试器；压测时提高频率并同时滚动/过滤，确认越线计数为 0。修复后还要检查关闭顺序与最后一批数据，避免把崩溃从运行期转移到退出时。</p><div class="callout key"><div class="callout-title">模型不是线程安全的共享变量</div><p><code>QAbstractItemModel</code> 是 QObject，有线程亲和；视图与代理默认假设它在 GUI 线程被修改。用“加锁”硬扛跨线程访问，通常会把界面卡顿与数据竞争一起留下。把并发放在“产生数据”的线程，把“改模型”的动作通过队列交还给拥有者，才是与 Qt 设计一致的解法。</p></div><h2 id="长时间运行的验收-延迟、通知、内存与丢点" tabindex="-1">长时间运行的验收：延迟、通知、内存与丢点 <a class="header-anchor" href="#长时间运行的验收-延迟、通知、内存与丢点" aria-label="Permalink to &quot;长时间运行的验收：延迟、通知、内存与丢点&quot;">​</a></h2><p>模型线程问题往往在几分钟的演示里看不到，验收要按长时间运行设计。至少记录五类指标：每批插入的通知次数与单次耗时、事件循环心跳的最大间隔与 P95（95 分位）、代理刷新耗时与可见行数、进程 RSS（Resident Set Size，常驻内存集）随时间的增长、以及“采集序号是否连续”（丢点检测）。对环形缓冲，还要记录淘汰旧行的 <code>beginRemoveRows</code> 次数与保留上限，确认内存有界。指标采集本身要轻量，避免为了观测把界面拖慢。</p><p>验收场景应包含“数据最快 + 操作最重”的组合：最大采集速率、最大表格行数、过滤条件频繁切换、持续滚动、窗口最小化再恢复、打开模态对话框。每个场景跑至少 30 分钟，并保留一段可回放的数据；退出时确认线程已结束、最后一批数据已入库、日志无越线告警。若内存持续增长而数据量有界，优先检查模型是否只增不删、代理是否缓存了旧映射、以及信号连接是否重复。</p><div class="table-wrap"><table class="data"><caption>表 4 · 长时间运行的模型/线程验收指标（条件：单机 7×24 运行、4 通道 50 Hz、表格上限 20,000 行；阈值需按项目设定）</caption><thead><tr><th>指标</th><th>测量方法</th><th>示例判据</th><th>异常时先查</th></tr></thead><tbody><tr><td><code>rowsInserted</code> 次数</td><td><code>QSignalSpy</code> 或计数槽</td><td>与批次数一致，不随行数线性增长</td><td>是否逐行插入、是否漏批</td></tr><tr><td>事件循环最大间隔</td><td>5–10 ms 心跳定时器，记录 max/P95</td><td>最大 &lt; 100 ms（交互场景），无持续 16 ms 超发</td><td>单批过大、代理重算、同步 I/O</td></tr><tr><td>代理刷新耗时</td><td>过滤切换前后计时，含 <code>invalidate</code></td><td>典型过滤 &lt; 50 ms；批量后一次完成</td><td>过滤函数过重、动态排序、重复刷新</td></tr><tr><td>RSS 增长</td><td>每 10 分钟采样进程 RSS</td><td>达到行上限后进入平台期</td><td>未删旧行、信号/连接泄漏、代理缓存</td></tr><tr><td>丢点与序号连续</td><td>采集序号与入库序号对账</td><td>缺号数为 0；重试/丢弃有记录</td><td>队列溢出、背压策略、异常被吞</td></tr></tbody></table></div><h2 id="评审与验收清单" tabindex="-1">评审与验收清单 <a class="header-anchor" href="#评审与验收清单" aria-label="Permalink to &quot;评审与验收清单&quot;">​</a></h2><ol class="steps"><li><strong>所有权</strong>：模型、视图、代理的线程归属写明；worker 不持有模型或控件指针。</li><li><strong>交接方式</strong>：跨线程用队列连接，信号携带只读/拷贝数据；元类型已注册。</li><li><strong>成对通知</strong>：所有修改都有 <code>begin*</code>/<code>end*</code>；批量插入的 <code>first/last</code> 与实际行数一致。</li><li><strong>批量策略</strong>：按行数或时间窗聚合；单次 GUI 工作可预算；关闭时最后一批会 flush。</li><li><strong>代理成本</strong>：过滤/排序函数轻量；批量期间是否暂停动态排序、如何恢复刷新有说明。</li><li><strong>边界保护</strong>：模型入口有线程断言；Debug 挂 <code>QAbstractItemModelTester</code>；越线可观测。</li><li><strong>退出握手</strong>：中断、结束、处理积压、等待线程、销毁对象的顺序可验证；无退出崩溃。</li><li><strong>长稳压测</strong>：最大速率 + 滚屏 + 切换过滤 + 模态窗口，至少 30 分钟；记录延迟、通知、RSS 与丢点。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/01-foundation/model-view-delegate.html">Model/View 与委托</a>：模型契约、代理与通知的完整基础。</li><li><a href="/host/04-data/threading.html">线程、事件循环与跨线程投递</a>：QThread 生命周期、队列与背压的系统讲法。</li><li><a href="/host/06-python-mfc/qt-cpp-testing.html">Qt/C++ 单元测试与 GUI 自动化</a>：用 Qt Test 与 QSignalSpy 验收模型契约。</li><li><a href="/host/07-modern/qt-performance-tuning.html">Qt 渲染与启动性能调优</a>：把事件循环延迟与帧预算放进同一套测量。</li><li><a href="/host/07-modern/index.html">现代架构与框架</a>：本页所在章节的阅读顺序。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>Qt Group, <em>QAbstractItemModel Class</em>（官方文档，A）：索引、角色、<code>beginInsertRows</code>/<code>endInsertRows</code>、<code>dataChanged</code> 与持久索引语义。 <a href="https://doc.qt.io/qt-6/qabstractitemmodel.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>Model/View Programming</em>（官方文档，A）：模型、视图、代理与委托的职责划分与通知机制。 <a href="https://doc.qt.io/qt-6/model-view-programming.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>Threads and QObjects</em>（官方文档，A）：线程亲和、<code>moveToThread</code>、队列连接与跨线程对象访问的约束。 <a href="https://doc.qt.io/qt-6/threads-qobject.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QThread Class</em>（官方文档，A）：线程生命周期、事件循环、<code>requestInterruption</code> 与退出方式。 <a href="https://doc.qt.io/qt-6/qthread.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QSortFilterProxyModel Class</em>（官方文档，A）：动态排序过滤、映射与 <code>invalidate</code> 的语义。 <a href="https://doc.qt.io/qt-6/qsortfilterproxymodel.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QAbstractItemModelTester Class</em>（官方文档，A）：模型契约的运行时检查与常见错误定位。 <a href="https://doc.qt.io/qt-6/qabstractitemmodeltester.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt for Python, <em>PySide6 Documentation</em>（官方文档，A）：PySide6 的模型/视图、QThread 与 QtTest 绑定用法；具体行为以安装版本为准。 <a href="https://doc.qt.io/qtforpython-6/" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验与本次可复算 Demo（D）：四小时崩溃为匿名化项目复盘；Demo 的 8 次/2,000 次通知、8.8/16.3 ms、30 次通知、6.0 ms 最大心跳间隔等为本机 2026-12-24 一次运行结果，不是基准；有视图与真实绘制时会不同。</li></ol><p>截至 2026-12，Qt 版本差异、线程与模型的具体保证以所用版本文档为准；PySide6 的 GIL、对象生命周期与 C++ 侧并不完全等价，跨线程传递可变对象时尤其要小心，并以官方文档为准。本文的模型、代理与线程骨架是工程建议，不是对任意并发访问的保证；若必须多线程共享模型，请单独做锁与一致性设计并压测。</p>`,46)])])}const u=t(n,[["render",a]]);export{m as __pageData,u as default};
