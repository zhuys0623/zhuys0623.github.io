import{_ as e,o,c as d,a6 as c}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"C++ 异常、RTTI 与 Qt 边界：异常安全、错误码与失败传播","description":"以批量下发偶发退出为线索，讲清 Qt 的异常契约、异常安全三档、信号槽与事件循环边界、QFuture/QException 跨线程通道，以及 qobject_cast 与 RTTI 的取舍，并给出可实跑的异常边界账本与槽入口收口骨架。","frontmatter":{"title":"C++ 异常、RTTI 与 Qt 边界：异常安全、错误码与失败传播","description":"以批量下发偶发退出为线索，讲清 Qt 的异常契约、异常安全三档、信号槽与事件循环边界、QFuture/QException 跨线程通道，以及 qobject_cast 与 RTTI 的取舍，并给出可实跑的异常边界账本与槽入口收口骨架。","outline":[2,3]},"headers":[],"relativePath":"host/01-foundation/qt-exception-error-boundaries.md","filePath":"host/01-foundation/qt-exception-error-boundaries.md","lastUpdated":1798321525000}'),r={name:"host/01-foundation/qt-exception-error-boundaries.md"};function n(a,t,u,i,s,l){return o(),d("div",null,[...t[0]||(t[0]=[c(`<header class="doc-head"><div class="eyebrow">HOST · 01 · Qt 基础与架构</div><h1>C++ 异常、RTTI 与 Qt 边界：异常安全、错误码与失败传播</h1><p class="doc-lead">槽函数里抛出的一次 <code>std::runtime_error</code>，开发机上可能被展开得干干净净，到了现场却让整条产线的主界面直接消失；同一个异常，在 <code>QtConcurrent</code> 任务里能跨线程带到 <code>result()</code>，在信号槽或事件循环里却被文档定义为未定义行为。异常在 C++ 里是语言机制，在 Qt 里先要问“它现在站在哪条边界上”。本文把 Qt 的异常契约、异常安全三档、跨线程通道与 RTTI 取舍放进同一张账本，用可运行的边界模型与槽入口收口骨架，把错误传播变成可评审、可验收的代码。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-FND-EXCEPT</span><span class="chip">维度：异常安全 / RTTI / 错误传播</span><span class="chip">对象：Qt Widgets / Qt Quick 上位机 · Qt 6.8 LTS · C++17</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">异常边界的三句结论</div><ul><li><strong>Qt 不用异常报错，异常安全也不完整：</strong>Qt 靠返回值与 <code>errorString()</code> 报错；<code>try/catch</code> 不是让 Qt 对象恢复可用的手段。</li><li><strong>异常不能穿过槽、事件循环与线程：</strong>槽内未处理的异常、队列连接的回调、事件处理器里的异常都不受支持；唯一文档明确的跨线程通道是 <code>QFuture</code> 配合 <code>QException</code>，而且要有人观察结果。</li><li><strong>边界前转成错误值，RTTI 能少用就少用：</strong>槽入口把异常收口成错误码或错误信号；对象多态优先用 <code>qobject_cast</code>，它依赖元对象而不是 C++ RTTI。</li></ul></div><h2 id="工程现场-一条-偶尔退出-的下发链路" tabindex="-1">工程现场：一条“偶尔退出”的下发链路 <a class="header-anchor" href="#工程现场-一条-偶尔退出-的下发链路" aria-label="Permalink to &quot;工程现场：一条“偶尔退出”的下发链路&quot;">​</a></h2><p>某电池模组产线的配方下发工具，点击“批量下发”后，按钮槽里解析 200 条配方、写暂存文件，再调用厂商 SDK 写设备。开发机测试两周都正常，现场却每两三天出现一次主窗口消失，日志停在“device write done”。复盘发现三个叠加问题：解析函数在字段缺失时抛 <code>std::runtime_error</code>，按钮槽没接；队列连接的完成槽里，旧版本兼容分支又抛了一次；解码任务在 <code>QtConcurrent</code> 里把异常存进 <code>QFuture</code>，却没人调用 <code>result()</code>，错误被悄悄吞掉。开发机看不出，是因为测试时信号槽直连，异常被外层 <code>try/catch</code> 接住；换成队列连接后，那个 <code>try</code> 根本包不到接收者的槽。</p><p>这不是“多加几个 catch”能解决的问题。先要分清：哪些位置抛出会被 Qt 接住，哪些位置抛出直接终止进程，哪些位置抛出了也没人知道。下面先看 Qt 文档的承诺，再算异常安全的账。</p><h2 id="qt-的异常契约-少数会抛-多数只是-不保证" tabindex="-1">Qt 的异常契约：少数会抛，多数只是“不保证” <a class="header-anchor" href="#qt-的异常契约-少数会抛-多数只是-不保证" aria-label="Permalink to &quot;Qt 的异常契约：少数会抛，多数只是“不保证”&quot;">​</a></h2><p>官方《Exception Safety》开篇写明：Qt 不用异常报告错误，而是返回 <code>false</code>、错误码，或让类提供 <code>errorString()</code>、<code>lastError()</code>，也有类发 <code>errorOccurred</code> 信号；打开异常支持会让库体积增加两成以上。Qt 只在少数地方抛异常，例如内存分配失败，以及把 <code>QtConcurrent</code> 任务中的异常通过 <code>QFuture</code> 传递。</p><p>其次看“异常安全”的程度。Qt 容器通常是<strong>异常中性</strong>的：元素拷贝或赋值抛异常时，容器把异常继续抛给调用者，自身保持有效。但文档点出一个反例：<code>takeAt()</code> 这类“取出并删除”接口，若赋值给返回值的拷贝构造抛异常，元素已从容器移除却还没进入返回值，数据就丢了；稳妥写法是先 <code>at()</code> 读出、再 <code>removeAt()</code>。内存不足时，<code>QList</code>、<code>QString</code>、<code>QByteArray</code> 用 <code>Q_CHECK_PTR</code> 检查并抛 <code>std::bad_alloc</code>。</p><p>最重要的是恢复边界。文档明确写：目前<strong>唯一受支持的异常恢复用法，是捕获后退出事件循环、做清理再退出应用</strong>；异常发生后，与窗口服务器的连接可能已经关闭，此时再调用 GUI 相关函数不安全。捕获 <code>std::bad_alloc</code> 后弹“保存成功”对话框或继续刷新曲线，都不在支持范围内。</p><div class="table-wrap"><table class="data"><caption>表 1 · 异常所在位置与 Qt 6 的承诺（依据 Qt 6 Exception Safety / 信号槽文档；未写“保证”即未承诺）</caption><thead><tr><th>异常所在位置</th><th>文档语义</th><th>可用做法</th><th>典型后果</th></tr></thead><tbody><tr><td>返回码 / errorString 的 Qt API</td><td>Qt 自身用返回值报错，不抛异常</td><td>检查返回值，转成领域错误</td><td>忽略返回值时失败被静默吞掉</td></tr><tr><td>经信号槽调用的槽</td><td>槽内未处理即未定义行为；直接调用槽例外</td><td>在槽内 catch 并转错误信号或返回码</td><td>栈展开穿过 Qt 代码，崩溃或偶发退出</td></tr><tr><td>队列连接槽 / 事件处理器</td><td>异常逃出事件循环不受支持</td><td>槽内收口；致命错误只做清理并退出循环</td><td>进程终止，上下文丢失</td></tr><tr><td>QtConcurrent 任务</td><td>异常存入 QFuture，result() 重抛</td><td>QException 子类 + clone/raise；onFailed 消费</td><td>没人观察 future 时错误丢失</td></tr><tr><td>析构函数 / noexcept 函数</td><td>noexcept 边界，逃出即 std::terminate</td><td>析构函数默认 noexcept，内部吞掉并记录</td><td>二次异常直接终止，清理无保证</td></tr><tr><td>main 中的 exec()</td><td>仅支持捕获后清理并退出</td><td>catch bad_alloc，保存最小现场后退出</td><td>捕获后继续调 GUI，可能二次崩溃</td></tr></tbody></table></div><h2 id="异常安全三档-把-失败后还能不能用-写进设计" tabindex="-1">异常安全三档：把“失败后还能不能用”写进设计 <a class="header-anchor" href="#异常安全三档-把-失败后还能不能用-写进设计" aria-label="Permalink to &quot;异常安全三档：把“失败后还能不能用”写进设计&quot;">​</a></h2><p>异常安全分三档。<strong>无保证</strong>是失败后对象状态未知，只能丢弃或重启；<strong>基本保证</strong>是失败后对象仍有效、不泄漏，但内容可能已变；<strong>强保证</strong>是失败后回到操作前状态，像事务一样要么全做要么全不做。另有“不抛保证”：析构、<code>swap</code>、移动构造应不抛。</p><p>上位机最值得上强保证的是“解析并落盘”与“批量下发”。可行结构：先把输入解析到临时对象，写入同目录临时文件，校验通过后用不失败的 <code>commit</code> 替换正式文件，再更新内存状态。这里没有“捕获后把改了一半的模型改回去”的魔法，而是把失败挡在提交点之前：任何一步抛异常，RAII 释放文件与锁，调用方得到原状态；提交点之后只剩不抛的交换与赋值。<code>std::expected</code>（C++23）或 <code>std::variant</code>（C++17）适合表达“可预期的失败”，异常留给构造失败、第三方库与资源耗尽。</p><p>还有一条常被忽略的规则：<strong>析构函数默认是 <code>noexcept</code></strong>。异常展开栈时若另一个析构又抛，<code>std::terminate</code> 立即被调用，清理不保证走完。因此析构里写日志、关文件、释放句柄都要用不抛的 API；自定义 <code>flush()</code> 若可能抛，必须在析构中吞掉并记录。</p><h2 id="可运行-demo-异常边界账本" tabindex="-1">可运行 Demo：异常边界账本 <a class="header-anchor" href="#可运行-demo-异常边界账本" aria-label="Permalink to &quot;可运行 Demo：异常边界账本&quot;">​</a></h2><p><strong>场景：</strong>把批量下发中遇到的九条异常路径按 Qt 文档规则逐条判定：内层 <code>catch</code> 接住、从槽逃出、从队列连接槽逃出、从事件处理器逃出、从析构函数逃出、从独立线程逃出、由 <code>QtConcurrent</code> 任务抛出后被 <code>future.result()</code> 捕获、以及 future 从未被观察。<strong>输入：</strong>每条路径的栈帧序列与异常类型，规则来源是 Qt 6 的 Exception Safety、QFuture 与 QException 文档。<strong>运行环境：</strong>本机 bundled Python 3.12，确定性纯模型，无第三方依赖。</p><pre><code># exception-boundary-ledger.py — Qt 6 异常边界规则模型，Python 3.12 直接运行
# 规则依据：Qt 6 Exception Safety / QFuture / QException 文档（见文末来源）。
from dataclasses import dataclass

@dataclass(frozen=True)
class Frame:
    name: str
    kind: str  # plain / catch / noexcept / slot / event_loop / future_task / thread_entry

# 每个用例：名称、异常类型、栈（索引 0 是最内层，即 throw 发生处）。
CASES = [
    (&quot;slot_catches&quot;, &quot;std::runtime_error&quot;, [
        Frame(&quot;parseRecipe()&quot;, &quot;plain&quot;),
        Frame(&quot;onApply() catch&quot;, &quot;catch&quot;),
        Frame(&quot;onApply() slot&quot;, &quot;slot&quot;),
        Frame(&quot;QPushButton::clicked&quot;, &quot;plain&quot;),
    ]),
    (&quot;slot_escapes&quot;, &quot;std::runtime_error&quot;, [
        Frame(&quot;parseRecipe()&quot;, &quot;plain&quot;),
        Frame(&quot;onApply() slot&quot;, &quot;slot&quot;),
        Frame(&quot;QPushButton::clicked&quot;, &quot;plain&quot;),
    ]),
    (&quot;queued_slot_escapes&quot;, &quot;std::runtime_error&quot;, [
        Frame(&quot;parseRecipe()&quot;, &quot;plain&quot;),
        Frame(&quot;onReady() slot (Queued)&quot;, &quot;slot&quot;),
        Frame(&quot;event loop&quot;, &quot;event_loop&quot;),
    ]),
    (&quot;event_handler_escapes&quot;, &quot;std::runtime_error&quot;, [
        Frame(&quot;repaintAll()&quot;, &quot;plain&quot;),
        Frame(&quot;QWidget::paintEvent&quot;, &quot;event_loop&quot;),
    ]),
    (&quot;noexcept_dtor_throws&quot;, &quot;std::runtime_error&quot;, [
        Frame(&quot;~Session() noexcept&quot;, &quot;noexcept&quot;),
        Frame(&quot;parseRecipe()&quot;, &quot;plain&quot;),
    ]),
    (&quot;detached_thread_throws&quot;, &quot;std::runtime_error&quot;, [
        Frame(&quot;decodeLoop()&quot;, &quot;plain&quot;),
        Frame(&quot;std::thread entry&quot;, &quot;thread_entry&quot;),
    ]),
    (&quot;worker_plain_throw&quot;, &quot;std::runtime_error&quot;, [
        Frame(&quot;decodeFrame()&quot;, &quot;plain&quot;),
        Frame(&quot;QtConcurrent task&quot;, &quot;future_task&quot;),
        Frame(&quot;try { future.result(); }&quot;, &quot;catch&quot;),
    ]),
    (&quot;worker_qexception&quot;, &quot;RecipeError : QException&quot;, [
        Frame(&quot;decodeFrame()&quot;, &quot;plain&quot;),
        Frame(&quot;QtConcurrent task&quot;, &quot;future_task&quot;),
        Frame(&quot;try { future.result(); }&quot;, &quot;catch&quot;),
    ]),
    (&quot;future_never_observed&quot;, &quot;std::runtime_error&quot;, [
        Frame(&quot;decodeFrame()&quot;, &quot;plain&quot;),
        Frame(&quot;QtConcurrent task&quot;, &quot;future_task&quot;),
    ]),
]

def audit(frames, exc):
    unwound = 0
    stored = False
    for f in frames:
        if f.kind == &quot;plain&quot;:
            unwound += 1
            continue
        if f.kind == &quot;catch&quot;:
            if stored:
                return &quot;SAFE&quot;, unwound, &quot;stored in QFuture; result() rethrows; caught at join&quot;
            return &quot;SAFE&quot;, unwound, &quot;caught inside slot; convert to error code&quot;
        if f.kind == &quot;future_task&quot;:
            stored = True
            continue
        if f.kind == &quot;slot&quot;:
            return &quot;UNSAFE&quot;, unwound + 1, &quot;escapes signal-slot invocation (undefined behaviour)&quot;
        if f.kind == &quot;event_loop&quot;:
            return &quot;UNSAFE&quot;, unwound + 1, &quot;escapes event handler; only exit loop is supported&quot;
        if f.kind == &quot;noexcept&quot;:
            return &quot;TERMINATE&quot;, unwound, &quot;throw exits noexcept; std::terminate&quot;
        if f.kind == &quot;thread_entry&quot;:
            return &quot;TERMINATE&quot;, unwound + 1, &quot;uncaught in thread; std::terminate&quot;
    if stored:
        return &quot;SILENT&quot;, unwound, &quot;stored in QFuture; never observed means error is lost&quot;
    return &quot;TERMINATE&quot;, unwound, &quot;uncaught at top level; std::terminate&quot;

counts = {}
print(f&quot;{&#39;case&#39;:24} {&#39;transport&#39;:22} {&#39;verdict&#39;:10} {&#39;unwound&#39;:&gt;7}  result&quot;)
for name, exc, frames in CASES:
    verdict, unwound, result = audit(frames, exc)
    transport = &quot;QException clone/raise&quot; if &quot;QException&quot; in exc else &quot;direct unwind&quot;
    counts[verdict] = counts.get(verdict, 0) + 1
    print(f&quot;{name:24} {transport:22} {verdict:10} {unwound:&gt;7}  {result}&quot;)
print(&quot;summary &quot; + &quot; &quot;.join(f&quot;{k.lower()}={counts.get(k, 0)}&quot; for k in [&quot;SAFE&quot;, &quot;UNSAFE&quot;, &quot;TERMINATE&quot;, &quot;SILENT&quot;]))
</code></pre><p><strong>运行：</strong>保存为 <code>exception-boundary-ledger.py</code>，执行 <code>python exception-boundary-ledger.py</code>。<strong>本机实际输出：</strong></p><pre><code>case                     transport              verdict    unwound  result
slot_catches             direct unwind          SAFE             1  caught inside slot; convert to error code
slot_escapes             direct unwind          UNSAFE           2  escapes signal-slot invocation (undefined behaviour)
queued_slot_escapes      direct unwind          UNSAFE           2  escapes signal-slot invocation (undefined behaviour)
event_handler_escapes    direct unwind          UNSAFE           2  escapes event handler; only exit loop is supported
noexcept_dtor_throws     direct unwind          TERMINATE        0  throw exits noexcept; std::terminate
detached_thread_throws   direct unwind          TERMINATE        2  uncaught in thread; std::terminate
worker_plain_throw       direct unwind          SAFE             1  stored in QFuture; result() rethrows; caught at join
worker_qexception        QException clone/raise SAFE             1  stored in QFuture; result() rethrows; caught at join
future_never_observed    direct unwind          SILENT           1  stored in QFuture; never observed means error is lost
summary safe=3 unsafe=3 terminate=2 silent=1
</code></pre><p><strong>怎么读：</strong>九条路径里三条是“捕获并处理”，三条是未定义行为，两条直接终止，一条表面成功、实际丢错。<code>slot_escapes</code> 与 <code>queued_slot_escapes</code> 的 <code>verdict</code> 相同：队列连接只是把槽的调用推到事件循环，没有为异常加保护。再看 <code>worker_plain_throw</code>：跨线程不等于异常自然消失，<code>QFuture</code> 会把它存下来，只有 <code>result()</code> 或 <code>onFailed</code> 被调用时才会重抛或处理，<code>future_never_observed</code> 就是“没人看的失败”。<strong>验证与改动：</strong>删掉 worker 用例里的 <code>try</code> 帧会得到 <code>SILENT</code>；把 <code>slot_catches</code> 的 <code>catch</code> 帧移到槽外会得到 <code>UNSAFE</code>；给 <code>noexcept_dtor_throws</code> 加外层 <code>catch</code> 仍是 <code>TERMINATE</code>，因为检查发生在栈展开前。模型只复算文档规则，不能代替目标 Qt 版本上的实机验证。</p><h2 id="跨线程-qfuture-是通道-不是自动兜底" tabindex="-1">跨线程：QFuture 是通道，不是自动兜底 <a class="header-anchor" href="#跨线程-qfuture-是通道-不是自动兜底" aria-label="Permalink to &quot;跨线程：QFuture 是通道，不是自动兜底&quot;">​</a></h2><p>Qt 6 的 <code>QFuture</code> 与 <code>QtConcurrent</code> 是一段“带错误槽的异步计算”：任务抛出的异常被保存，调用 <code>result()</code>、<code>resultAt()</code> 时重抛；<code>then</code> 续接、<code>onFailed</code> 失败处理器与 <code>onCanceled</code> 组成链式处理。自定义异常继承 <code>QException</code> 并实现 <code>clone()</code> 与 <code>raise()</code>，异常按值抛出、按引用捕获，跨线程靠这两个函数复制与重抛。普通异常（不继承 <code>QException</code>）会被包成 <code>QUnhandledException</code>，其中保存 <code>std::exception_ptr</code>，到 <code>result()</code> 处重抛；调用方必须自己接住。</p><p>两个生命周期细节必须写进评审。<strong>第一，<code>QFuture</code> 析构既不等待也不取消计算</strong>，“任务还在跑、窗口已经关了”是常态；销毁前用 <code>waitForFinished()</code> 或 <code>QFutureSynchronizer</code> 收尾，或用带 <code>QObject *context</code> 的 <code>then</code>/<code>onFailed</code> 绑定接收者生命周期。<strong>第二，<code>onFailed</code> 只接住失败，不负责取消</strong>；任务已排进线程池时，后续批次仍可能继续，要用取消标志、<code>QPromise</code> 或协作式取消停止。</p><div class="table-wrap"><table class="data"><caption>表 2 · 五种错误传播手段的边界与成本（条件：Qt 6.8 LTS · C++17；异常开关与 ABI 一致为前提）</caption><thead><tr><th>手段</th><th>能穿过什么</th><th>主要成本</th><th>适合</th><th>失败信号</th></tr></thead><tbody><tr><td>返回码 + errorString</td><td>任意函数边界；跨线程需随消息带</td><td>每个调用点都要检查，易漏</td><td>驱动、I/O、Qt API 包装层</td><td>调用者忽略返回值</td></tr><tr><td>异常（槽内收口）</td><td>同线程普通调用；不能穿过槽与事件循环</td><td>抛出路径有展开成本；异常开关与 ABI 要一致</td><td>解析、构造、强保证事务</td><td>逃出槽即未定义行为或 terminate</td></tr><tr><td>QFuture + QException</td><td>worker 到调用线程；跨线程</td><td>异常复制、future 生命周期管理</td><td>并行解码、批处理、耗时任务</td><td>没调 result()/onFailed() 观察</td></tr><tr><td>errorOccurred 信号</td><td>对象内异步通知到事件循环</td><td>需连接与处理；可能多次、延迟到达</td><td>设备、网络等长生命周期服务</td><td>连接晚于错误发生或忘了连接</td></tr><tr><td>std::expected / variant</td><td>普通返回值；跨模块需 ABI 一致</td><td>错误类型与样板代码；Qt 元类型需注册</td><td>库内与业务层的可预期失败</td><td>调用者不检查；作为信号参数未注册</td></tr></tbody></table></div><h2 id="rtti-qobject-cast-与-dynamic-cast-不是同一把尺" tabindex="-1">RTTI：qobject_cast 与 dynamic_cast 不是同一把尺 <a class="header-anchor" href="#rtti-qobject-cast-与-dynamic-cast-不是同一把尺" aria-label="Permalink to &quot;RTTI：qobject_cast 与 dynamic_cast 不是同一把尺&quot;">​</a></h2><p>Qt 元对象文档说得很直接：<code>QMetaObject::className()</code> 不需要编译器原生 RTTI；<code>qobject_cast()</code> 类似 <code>dynamic_cast()</code>，但不要求 RTTI，还能跨动态库边界工作。它靠 <code>Q_OBJECT</code> 生成的元对象与继承链，适合“界面拿到 <code>QObject *</code>，判断它是不是某个面板或接口”。代价是：目标类型必须带 <code>Q_OBJECT</code>（或通过 <code>Q_DECLARE_INTERFACE</code> 声明接口），否则返回值未定义；跨模块时两边都要看到同一份类声明与一致的构建配置。</p><p><code>dynamic_cast</code> 适合非 QObject 的普通多态类型；对 QObject 也能工作，但需要 RTTI，并受动态库可见性、符号与类型信息比较规则影响，涉及插件或第三方库要独立验证。工程优先级很清楚：<strong>QObject 族用 <code>qobject_cast</code>，非 QObject 接口用 <code>dynamic_cast</code>，不拿类名字符串当业务分支的长期契约。</strong></p><p>关闭 RTTI 或异常（MSVC 的 <code>/GR-</code>、<code>/EHs-c-</code>，GCC/Clang 的 <code>-fno-rtti</code>、<code>-fno-exceptions</code>）前先核对：Qt 库与依赖是否用相同开关构建；异常代码是否只在 <code>QT_NO_EXCEPTIONS</code> 未定义时编译；第三方库与插件是否依赖 RTTI。QML 等模块可能依赖 RTTI，具体以所用版本与构建配置为准。为省体积把整个工程切到 <code>-fno-rtti</code>，再被 QML 或某个 SDK 的 <code>dynamic_cast</code> 绊倒，是典型的“优化造成故障”。</p><h2 id="收口骨架-槽入口把异常变成错误信号" tabindex="-1">收口骨架：槽入口把异常变成错误信号 <a class="header-anchor" href="#收口骨架-槽入口把异常变成错误信号" aria-label="Permalink to &quot;收口骨架：槽入口把异常变成错误信号&quot;">​</a></h2><p>可维护的约定是：<strong>业务层可以抛，边界层必须收口</strong>。下面示意把槽标成 <code>noexcept</code>，表示“不允许异常逃出”；槽内先捕 <code>std::bad_alloc</code>，只做最小清理并退出事件循环；普通异常转为带代码与上下文的 <code>failed</code> 信号，界面只负责展示。代码未在 Qt 6.8 实机编译，不依赖某次运行“碰巧没抛”。</p><pre><code>// ErrorBoundary.h — 槽入口收口 + 可预期错误返回（Qt 6 示意，未编译）
#include &lt;QObject&gt;
#include &lt;QString&gt;
#include &lt;new&gt;
#include &lt;optional&gt;

struct LoadError { QString code; QString detail; };
template &lt;class T&gt;
struct LoadResult {
    std::optional&lt;T&gt; value;
    std::optional&lt;LoadError&gt; error;
};

class RecipeController : public QObject {
    Q_OBJECT
public slots:
    void onApplyClicked() noexcept {            // 不会让异常离开槽
        try {
            auto r = loadAndApply(m_path);       // 可预期失败用返回值；突发异常在此收口
            if (!r) {
                emit failed(r.error-&gt;code, r.error-&gt;detail);
                return;
            }
            emit applied(*r.value);
        } catch (const std::bad_alloc &amp;) {       // 内存耗尽：只做最小清理并退出循环
            emit failed(QStringLiteral(&quot;E_OOM&quot;), tr(&quot;out of memory&quot;));
            QCoreApplication::exit(EXIT_FAILURE);
        } catch (const std::exception &amp;e) {
            emit failed(QStringLiteral(&quot;E_UNEXPECTED&quot;), QString::fromUtf8(e.what()));
        } catch (...) {
            emit failed(QStringLiteral(&quot;E_UNKNOWN&quot;), tr(&quot;unknown error&quot;));
        }
    }
signals:
    void failed(const QString &amp;code, const QString &amp;detail);
    void applied(const QString &amp;recipeId);
private:
    LoadResult&lt;QString&gt; loadAndApply(const QString &amp;path);
    QString m_path;
};
</code></pre><p>若任务在 <code>QtConcurrent</code> 里，错误应收敛到提交任务的那层：任务内抛 <code>RecipeError</code>（继承 <code>QException</code>），调用方用 <code>future.then(...)</code> 或 <code>future.onFailed(this, ...)</code> 处理；带 <code>QObject *context</code> 的重载让回调在 <code>context</code> 所在线程执行，也能在对象销毁时取消续接。用 <code>result()</code> 同步取值要避开 GUI 等待，并预备 <code>catch (const QException &amp;)</code> 与 <code>catch (...)</code>；只写 <code>try { future.result(); }</code> 就等于把跨线程异常又带回主线程。</p><h2 id="失效反例-try-包住-emit-并不等于包住槽" tabindex="-1">失效反例：try 包住 emit，并不等于包住槽 <a class="header-anchor" href="#失效反例-try-包住-emit-并不等于包住槽" aria-label="Permalink to &quot;失效反例：try 包住 emit，并不等于包住槽&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：在发送端 try/catch，接收端的异常照样终止进程</div><p><strong>现象：</strong>某历史代码把 <code>try { emit requestSave(); } catch (...) { qWarning() &lt;&lt; &quot;save failed&quot;; }</code> 当保存失败的兜底。开发阶段同线程直连，接收槽里的异常在 <code>emit</code> 调用栈中展开，被 <code>catch</code> 接住；上线后为了不卡界面改成队列连接，保存槽的异常在事件循环里抛出，进程直接终止，<code>catch</code> 里的日志一行都没执行。</p><p><strong>根因：</strong>直连时槽同步调用，异常沿 <code>emit</code> 栈向上走；队列连接时 <code>emit</code> 只把事件放进接收者线程队列，早已返回，后续槽执行与发送端 <code>try</code> 没有调用栈关系。文档对“槽抛出未处理异常”给的是未定义行为；换用 <code>QMetaObject::invokeMethod(..., Qt::QueuedConnection)</code> 也一样。</p><p><strong>对策：</strong>把 <code>try/catch</code> 从发送端移到接收槽入口，或把错误统一收敛成 <code>failed</code> 信号/返回值；发送端只处理“请求没发出”这类同步失败。耗时保存用异步任务返回 <code>QFuture</code>，在 <code>onFailed</code> 中展示错误。</p></div><p>另一个反例是“捕获 <code>std::bad_alloc</code> 后继续运行”。有项目在槽内统一 <code>catch (const std::exception &amp;)</code>，而 <code>bad_alloc</code> 继承自 <code>std::exception</code>，内存耗尽被当成业务错误弹提示框，界面继续申请内存，几秒后再次崩溃，第一现场反而没了。OOM 必须单独捕获、只做最小记录并退出进程；其他异常才走业务错误通道。</p><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><strong>标出边界：</strong>在代码审查图上圈出所有槽、事件处理器、<code>QtConcurrent</code> 入口、析构函数与 <code>main</code> 的 <code>exec()</code>；每个边界只允许一种错误出口。</li><li><strong>槽内收口：</strong>需要抛的业务函数放在槽的 <code>try</code> 里；槽声明 <code>noexcept</code> 前先确保它真的 catch 了所有异常，并单独处理 <code>std::bad_alloc</code>；<code>catch (...)</code> 至少转成带代码、时间、操作名的错误，不写“忽略”。</li><li><strong>跨线程用 QFuture：</strong>自定义异常继承 <code>QException</code> 并实现 <code>clone()/raise()</code>；每个 future 都有 <code>result()</code>、<code>then</code> 或 <code>onFailed</code> 的消费者；用 <code>QObject *context</code> 约束回调线程与生命周期，析构前 <code>waitForFinished()</code> 或 <code>QFutureSynchronizer</code>。</li><li><strong>异常安全分档：</strong>解析、事务、配置写入争取强保证；析构、<code>swap</code>、移动操作为不抛；<code>takeAt()</code> 这类接口按文档提示先读后删。</li><li><strong>RTTI 取舍：</strong>QObject 族用 <code>qobject_cast</code>，接口转换确保 <code>Q_OBJECT</code> 或 <code>Q_DECLARE_INTERFACE</code>；关闭异常/RTTI 前确认 Qt、第三方库与插件使用同一套构建开关。</li><li><strong>ABI 与部署：</strong>Debug/Release、运行库、异常与 RTTI 选项在 Qt、业务代码和第三方库间一致；发布前在干净机器上验证跨 DLL 转换与异常传递。</li><li><strong>故障注入与证据：</strong>准备“解析抛异常”“worker 抛普通异常”“worker 抛 QException”“槽内 bad_alloc”“future 不观察”五组用例，在队列与直连下各跑一遍；错误信号、错误码与日志字段要能对应到操作与对象，事后能区分“未处理异常”“二次异常”“错误被吞”。</li></ol><p>边界也要说清：本文讨论 Qt 6 桌面端 C++ 的常规边界，不覆盖硬实时控制与无异常嵌入式构建。Qt 异常安全“尚未完成”，不同模块、不同版本的保证程度要用目标版本文档与实机测试确认；C++ 骨架未编译，不能替代编译、sanitizer 与故障注入。涉及跨进程或插件崩溃隔离时，异常处理不能代替进程边界；这属于 <a href="/host/01-foundation/qt-process-ipc.html">QProcess 与本地 IPC</a> 的范畴。相关：<a href="/host/04-data/threading.html">线程模型</a>、<a href="/host/04-data/memory-resource-leaks.html">内存与资源泄漏</a>、<a href="/host/01-foundation/qobject-signals-slots.html">信号槽与线程亲和</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Qt Group, <em>Exception Safety</em>（Qt 6 官方文档，A）：Qt 不用异常报错、容器异常中性、<code>takeAt()</code> 注意点、OOM 行为、唯一受支持的恢复方式是退出事件循环；槽内未处理异常属于未定义行为。<a href="https://doc.qt.io/qt-6/exceptionsafety.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QFuture</em>、<em>QException</em>、<em>QUnhandledException</em>（Qt 6 官方文档，A）：异常经 future 传递与重抛、<code>clone()/raise()</code>、<code>then/onFailed/onCanceled</code> 与 context 重载。<a href="https://doc.qt.io/qt-6/qfuture.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>The Meta-Object System</em> 与 <em>qobject_cast()</em>（Qt 6 官方文档，A）：<code>qobject_cast</code> 不依赖 RTTI、可跨动态库边界、目标类型需 Q_OBJECT。<a href="https://doc.qt.io/qt-6/metaobjects.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>Qt 6 Development Mailing List: Exceptions</em>（2024-05 讨论，B）：维护者说明各模块异常开关与测试覆盖不一致、Qt Widgets 不应让异常穿过事件循环；属公开工程讨论，需按具体版本核实。<a href="https://lists.qt-project.org/pipermail/development/2024-May/045325.html" target="_blank" rel="noopener">lists.qt-project.org</a></li><li>cppreference, <em>std::terminate</em>、<em>noexcept specifier</em>、<em>std::bad_alloc</em>（C++ 参考资料，B）：noexcept 边界调用 <code>std::terminate</code>、异常按值抛出按引用捕获、<code>std::exception_ptr</code> 语义。<a href="https://en.cppreference.com/w/cpp/error/terminate" target="_blank" rel="noopener">en.cppreference.com</a></li><li>Bjarne Stroustrup / Herb Sutter, <em>C++ Core Guidelines</em>（E.6、E.12、C.36，B）：RAII 与异常安全保证、析构函数不得抛出、资源所有权约定。<a href="https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines" target="_blank" rel="noopener">isocpp.github.io</a></li><li>工程经验（D）：批量下发偶发退出、发送端 <code>try/catch</code> 包不住队列槽、OOM 被当作业务异常等案例来自产线复盘；九条路径是本文构造的规则模型，Demo 输出为本机 bundled Python 3.12 实际运行。</li></ol><p><strong>边界与未核实项：</strong>本文以 Qt 6.8 LTS、C++17、MSVC 2022 x64 为基线，示例 C++ 未编译；异常/RTTI 开关、QML 与第三方插件对 RTTI 的依赖须按具体构建实测；<code>QFuture</code> 的取消与续接在不同 Qt 6.x 小版本有差异，升级前核对文档。Demo 是文档规则的确定性复算，不能替代编译验证与故障注入。</p>`,41)])])}const h=e(r,[["render",n]]);export{q as __pageData,h as default};
