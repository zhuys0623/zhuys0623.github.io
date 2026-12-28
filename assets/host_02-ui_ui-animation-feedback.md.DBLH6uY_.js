import{_ as e,o,c as d,a6 as a}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"界面动效与反馈：QPropertyAnimation、缓动曲线与帧预算","description":"从 20 Hz 采样配 300 ms 动画，仪表读数永远追不上目标、每次刷新都新建动画导致对象与重绘堆积的现场出发，讲清 QPropertyAnimation/QVariantAnimation 的工作方式、重定向与时长选择、OutCubic 等缓动曲线、属性重绘成本、减少动效与报警闪烁边界，并给出可运行的跟踪误差 Demo 与可重定向动画骨架。","frontmatter":{"title":"界面动效与反馈：QPropertyAnimation、缓动曲线与帧预算","description":"从 20 Hz 采样配 300 ms 动画，仪表读数永远追不上目标、每次刷新都新建动画导致对象与重绘堆积的现场出发，讲清 QPropertyAnimation/QVariantAnimation 的工作方式、重定向与时长选择、OutCubic 等缓动曲线、属性重绘成本、减少动效与报警闪烁边界，并给出可运行的跟踪误差 Demo 与可重定向动画骨架。","outline":[2,3]},"headers":[],"relativePath":"host/02-ui/ui-animation-feedback.md","filePath":"host/02-ui/ui-animation-feedback.md","lastUpdated":1798321525000}'),n={name:"host/02-ui/ui-animation-feedback.md"};function r(i,t,s,c,l,m){return o(),d("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">HOST · 02 · 界面、交互与可视化</div><h1>界面动效与反馈：QPropertyAnimation、缓动曲线与帧预算</h1><p class="doc-lead">“数字跳得太生硬，加个动画吧。”一句话加下去，20 Hz 的采集值配上 300 ms 的缓动，仪表读数从此永远比真实值慢半拍；每次采样都 <code>new QPropertyAnimation</code>、每次刷新都从零开始，动画还没走完就被下一次打断，界面看着“丝滑”，操作员看到的却是一直追不上的旧值。动效在上位机里不是装饰，而是显示值与数据之间的滤波器：它改变到达时间、占用帧预算，也可能在报警与急停场景拖慢判断。本文把属性动画、缓动曲线、重定向与降级放到同一张账本上，并给出可运行的跟踪误差与帧预算 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-UI-MOTION</span><span class="chip">维度：动效 / 缓动 / 帧预算</span><span class="chip">对象：Qt Widgets 上位机 · Qt 6.8 LTS · C++17</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">界面动效的三条底线</div><ul><li><strong>动画是显示层的滤镜，不是数据源：</strong>业务值、报警判定、记录与下发必须用即时值；只有“画出来的数字/指针/颜色”可以缓动。报警与急停类状态优先即时切换，不能等动画走完。</li><li><strong>时长要配得上更新周期：</strong>目标每 50 ms 来一次，动画却要 300 ms，就永远处于“重定向中”；要么缩短到更新周期内（如 40–80 ms），要么接受明确滞后并在设计上说明，不要用重启动画假装追上了。</li><li><strong>动效也要花帧预算：</strong>改 <code>pos/geometry</code> 会触发布局与重绘，改颜色与自绘数值只需重绘，透明特效可能多一层离屏；并发动画数量、属性类型与帧内耗时都要在目标机上量。</li></ul></div><h2 id="工程现场-仪表-丝滑-了-读数却总是旧的" tabindex="-1">工程现场：仪表“丝滑”了，读数却总是旧的 <a class="header-anchor" href="#工程现场-仪表-丝滑-了-读数却总是旧的" aria-label="Permalink to &quot;工程现场：仪表“丝滑”了，读数却总是旧的&quot;">​</a></h2><p>某储能监控页有 32 路电芯电压，每 50 ms 采样并刷新。原来文字直接跳变，产品经理觉得“看着生硬”，于是给每个数字加了 <code>QPropertyAnimation</code>：时长 300 ms，缓动 <code>OutCubic</code>，每次新值到达时从旧值动画到新值。上线后操作员抱怨“显示总比实际低一点”，尤其负载快速上升时；工程师拿万用表对比，发现界面读数滞后明显。更怪的是，页面开久后越来越卡，内存缓慢上涨，最后在切页时崩溃。代码一看：每次采样都 <code>new QPropertyAnimation</code>，没有父对象、没有 <code>DeleteWhenStopped</code>，动画对象和连接越积越多；而 32 路同时更新，每路都在 50 ms 内重启一次 300 ms 的动画，没有一路真正完成。</p><p>两件事分开看：一是“动画参数与更新率不匹配”，属于表现层设计；二是“对象与重绘成本失控”，属于资源与帧预算。先把动画框架的计价方式说清。</p><h2 id="动画框架-谁在推进-什么能被动画" tabindex="-1">动画框架：谁在推进，什么能被动画 <a class="header-anchor" href="#动画框架-谁在推进-什么能被动画" aria-label="Permalink to &quot;动画框架：谁在推进，什么能被动画&quot;">​</a></h2><p>Qt 的动画基类是 <code>QAbstractAnimation</code>，提供状态（Running / Paused / Stopped）、时间轴与循环；<code>QVariantAnimation</code> 在起止 <code>QVariant</code> 之间按缓动曲线插值并触发 <code>valueChanged</code>；<code>QPropertyAnimation</code> 是它的子类，把插值结果写到目标 <code>QObject</code> 的某个属性上，因此目标属性必须可写、类型可被 <code>QVariant</code> 插值。动画组可以编排多段，但不是“免费并行”，并发越多，每帧的回调与重绘越贵。</p><p>推进动画的是事件循环里的统一动画计时器，而不是渲染线程：通常约 60 次/秒更新（Qt 源码默认间隔 16 ms，具体以版本为准）。这意味着三点：动画推进依赖 GUI 线程的事件循环，GUI 被同步 I/O 堵住时动画同样卡；每帧回调与重绘要挤进 16.7 ms 预算；重定向、停止与销毁都要自己管。<code>QPropertyAnimation</code> 默认时长 250 ms；未显式设起始值时，它用动画对象创建时属性的当前值作起点——这正是“从零点重启”问题的来源之一。</p><p>不是所有视觉变化都该用属性动画。<strong>改 <code>pos</code>、<code>geometry</code>、<code>size</code></strong> 会让布局重新协商、触发子控件移动与重绘；<strong>改颜色、文字、自绘数值</strong>通常只触发该区域重绘；<strong>用 <code>QGraphicsOpacityEffect</code></strong> 会把控件绘到离屏表面再合成，省不了绘制反而多一层纹理，适合短时局部使用；<strong>改 <code>QStackedWidget</code> 当前页或 <code>setVisible</code></strong> 是切换可见性，不适合逐帧动画。自绘指针/柱状图若把“当前显示值”作为成员并在 <code>paintEvent</code> 里用，动画只需改这个成员并 <code>update()</code>，成本最可控。</p><div class="table-wrap"><table class="data"><caption>表 1 · 常见可动画属性的代价与适用（条件：Qt Widgets、Qt 6.8；帧时间为量级判断，依控件复杂度与平台而异）</caption><thead><tr><th>动画内容</th><th>触发路径</th><th>相对成本</th><th>适用</th><th>注意</th></tr></thead><tbody><tr><td><code>pos</code> / <code>geometry</code> / <code>size</code></td><td>布局或几何变化 + 重绘</td><td>高；可能带动子控件布局</td><td>少量面板滑入、停靠窗展开</td><td>不要给几十个数据项同时做几何动画</td></tr><tr><td>自绘数值 / 指针角度</td><td>属性变化 → <code>update()</code> 重绘</td><td>低到中，取决于 <code>paintEvent</code></td><td>仪表指针、液位、数值滚动</td><td>动画值只用于绘制，不参与业务判定</td></tr><tr><td>颜色 / 调色板角色</td><td>重绘</td><td>低</td><td>状态渐变、告警恢复</td><td>颜色变化不能作为唯一报警信号</td></tr><tr><td><code>windowOpacity</code></td><td>窗口级合成</td><td>中</td><td>对话框淡入</td><td>部分平台/远程桌面下表现不同</td></tr><tr><td><code>QGraphicsOpacityEffect</code></td><td>离屏绘制 + 合成</td><td>中到高</td><td>短时局部淡入</td><td>大面积或多控件常驻会涨内存与绘制</td></tr><tr><td>样式表 / QSS 属性</td><td>样式重算 + polish + 重绘</td><td>高</td><td>少量切换</td><td>不适合逐帧改 QSS；优先改调色板或自绘值</td></tr></tbody></table></div><h2 id="缓动曲线-感知的-快慢-与真实到达时间" tabindex="-1">缓动曲线：感知的“快慢”与真实到达时间 <a class="header-anchor" href="#缓动曲线-感知的-快慢-与真实到达时间" aria-label="Permalink to &quot;缓动曲线：感知的“快慢”与真实到达时间&quot;">​</a></h2><p><code>QEasingCurve</code> 把 0–1 的线性进度映射成另一条进度：<code>valueForProgress(0)</code> 对应起点、<code>valueForProgress(1)</code> 对应终点，中间可以快、可以慢、也可以越界（文档说明返回值可能超出 0–1，例如 <code>InBack</code> 开头为负、<code>OutBack</code> 末尾超过 1）。把 <code>OutBack</code> 用在百分比、不透明度、安全阈值上会越界，必须在最终赋值处 clamp 或不用。默认曲线是 <code>Linear</code>；<code>OutCubic</code> 进度为 1−(1−t)³，起步快、末段慢；<code>InOutCubic</code> 两头慢中间快，适合页面切换；<code>InQuad</code> 起步慢，适合“返回/收起”。</p><p>选择时长别只凭感觉。以 300 ms 为例，线性曲线到 95% 约 285 ms；<code>OutCubic</code> 解 1−(1−t)³=0.95 得 t≈0.632，约 190 ms；<code>OutQuad</code> 的 95% 在 t≈0.776，约 233 ms。OutCubic 让人“感觉已接近”，但真正到 100% 仍是 300 ms。读数、安全阈值、紧急状态不能依赖“看起来到了”：应取即时值或很短过渡（如 40–80 ms），并显示原始值或状态文字。急停、超温、联锁断开必须立即切换，不做淡入淡出。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常用缓动曲线的感知特征与适用边界（公式为 Qt 标准实现；到达 95% 指 300 ms 时长下）</caption><thead><tr><th>曲线</th><th>进度公式（p 为 [0,1] 内进度）</th><th>300 ms 到达 95%</th><th>适用</th><th>避免</th></tr></thead><tbody><tr><td><code>Linear</code></td><td>p</td><td>约 285 ms</td><td>进度条、确定性过渡</td><td>需要“立即有反馈”的短动效</td></tr><tr><td><code>OutQuad</code></td><td>1−(1−p)²</td><td>约 233 ms</td><td>轻量数值变化</td><td>与数据更新同频重启动</td></tr><tr><td><code>OutCubic</code></td><td>1−(1−p)³</td><td>约 190 ms</td><td>面板滑入、数值滚动</td><td>需要精确到达时间的同步</td></tr><tr><td><code>InOutCubic</code></td><td>分段：前半 4p³，后半 1−4(1−p)³</td><td>约 253 ms</td><td>页面切换、展开/收起</td><td>高频更新、状态闪烁</td></tr><tr><td><code>OutBack</code></td><td>带 overshoot 的回弹（可超过 1）</td><td>视 overshoot</td><td>装饰性印章、提示徽标</td><td>百分比、不透明度、安全指示</td></tr><tr><td><code>OutElastic</code></td><td>指数衰减的正弦</td><td>视 amplitude/period</td><td>极少量趣味反馈</td><td>工业读数、报警、长时长</td></tr></tbody></table></div><h2 id="可运行-demo-重定向、追不上与帧预算" tabindex="-1">可运行 Demo：重定向、追不上与帧预算 <a class="header-anchor" href="#可运行-demo-重定向、追不上与帧预算" aria-label="Permalink to &quot;可运行 Demo：重定向、追不上与帧预算&quot;">​</a></h2><p><strong>场景：</strong>60 fps 渲染，每隔 3 帧（约 50 ms）来一个新目标，目标序列在 10–100 之间波动，共 20 次更新。比较四种策略：<code>snap</code> 直接跳变；<code>retarget_300</code> 每次新目标都从当前显示值出发、300 ms OutCubic；<code>short_40</code> 同样重定向但只用 40 ms；<code>restart_initial</code> 是事故写法——每次从 0 重新动画到新目标、300 ms。再按 60 fps 的 16.67 ms 帧预算，估算同时动画 4/8/12 个属性、每个属性每帧 2.0 ms 的余量。<strong>运行环境：</strong>本机 bundled Python 3.12，确定性模拟，无第三方依赖；2.0 ms 为假设值。</p><pre><code># animation-retarget-demo.py — 动效重定向与帧预算模型（Python 3.12 直接运行）
# 60 fps 渲染帧，每 3 帧（约 50 ms）来一个新目标；OutCubic：ease(p)=1-(1-p)^3。
FPS = 60
DT = 1000.0 / FPS
DUR_LONG, DUR_SHORT = 300.0, 40.0
TARGETS = [10, 25, 18, 40, 35, 55, 60, 48, 70, 65, 80, 78, 90, 86, 100, 96, 95, 98, 100, 100]

def ease(p):
    p = max(0.0, min(1.0, p))
    return 1.0 - (1.0 - p) ** 3

def simulate(policy):
    cur, start, end, elapsed, active = 0.0, 0.0, 0.0, 0.0, False
    target = 0.0
    errs, retargets, completions = [], 0, 0
    for k in range(60):
        idx = k // 3
        if k % 3 == 0 and idx &lt; len(TARGETS):
            target = float(TARGETS[idx])
            retargets += 1
            if policy == &quot;snap&quot;:
                cur = target
                active = False
            elif policy == &quot;restart_initial&quot;:
                start, end, elapsed, active = 0.0, target, 0.0, True
            else:
                if active and elapsed &gt;= (DUR_SHORT if policy == &quot;short_40&quot; else DUR_LONG):
                    cur, completions, active = end, completions + 1, False
                start, end, elapsed, active = cur, target, 0.0, True
        if active:
            dur = DUR_SHORT if policy == &quot;short_40&quot; else DUR_LONG
            p = min(elapsed / dur, 1.0)
            cur = start + (end - start) * ease(p)
            if p &gt;= 1.0:
                cur, completions, active = end, completions + 1, False
            elapsed += DT
        errs.append(abs(cur - target))
    return retargets, completions, sum(errs) / len(errs), max(errs), errs[-1]

print(f&quot;{&#39;policy&#39;:16} {&#39;retargets&#39;:&gt;9} {&#39;completions&#39;:&gt;11} {&#39;mean_err&#39;:&gt;9} {&#39;max_err&#39;:&gt;8} {&#39;final_err&#39;:&gt;9}&quot;)
for pol in [&quot;snap&quot;, &quot;retarget_300&quot;, &quot;short_40&quot;, &quot;restart_initial&quot;]:
    r, c, mean, mx, final = simulate(pol)
    print(f&quot;{pol:16} {r:&gt;9} {c:&gt;11} {mean:&gt;9.2f} {mx:&gt;8.2f} {final:&gt;9.2f}&quot;)

print(&quot;\\nframe budget at 60 fps: budget=16.67ms, per-property tick=2.0ms (assumption)&quot;)
for n in (4, 8, 12):
    tick = n * 2.0
    head = 1000.0 / FPS - tick
    print(f&quot;animated={n:&gt;2} tick={tick:&gt;5.1f}ms headroom={head:&gt;6.2f}ms -&gt; {&#39;ok&#39; if head &gt;= 0 else &#39;MISS&#39;}&quot;)
</code></pre><p><strong>运行：</strong>保存为 <code>animation-retarget-demo.py</code>，执行 <code>python animation-retarget-demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>policy           retargets completions  mean_err  max_err final_err
snap                    20           0      0.00     0.00      0.00
retarget_300            20           0     13.71    30.27      3.79
short_40                20          19      3.61    22.00      0.00
restart_initial         20           0     57.21   100.00     70.23

frame budget at 60 fps: budget=16.67ms, per-property tick=2.0ms (assumption)
animated= 4 tick=  8.0ms headroom=  8.67ms -&gt; ok
animated= 8 tick= 16.0ms headroom=  0.67ms -&gt; ok
animated=12 tick= 24.0ms headroom= -7.33ms -&gt; MISS
</code></pre><p><strong>怎么读：</strong>四个策略都收到 20 次目标更新，但 <code>retarget_300</code> 与 <code>restart_initial</code> 的 <code>completions</code> 都是 0——300 ms 动画在 50 ms 就被新目标打断，永远到不了终点。<code>retarget_300</code> 的平均绝对误差 13.71、最大 30.27；改成 40 ms 的 <code>short_40</code> 后完成 19 次、平均误差降到 3.61，但最大误差仍有 22.00（阶跃瞬间），说明短动画改善跟踪却不能消灭阶跃延迟；<code>restart_initial</code> 更糟：每次弹回 0，平均误差 57.21，最后显示 70.23 而目标是 100。这正是“每次从零重启”与“从当前值重定向”的差别。<code>snap</code> 误差为 0 但视觉跳变，适合报警、急停和高频数字；它没有“完成次数”，因为根本不建动画。帧预算部分：4 个动画 8.0 ms 可接受，8 个 16.0 ms 只剩 0.67 ms 余量，12 个 24.0 ms 超预算 7.33 ms——还没算绘制与布局，所以并发动画必须限量，优先只对可见、重要的少数属性做。<strong>验证与改动：</strong>把 <code>DUR_LONG</code> 改成 150 ms，<code>retarget_300</code> 的误差会下降但仍难完成；把目标更新间隔改成每 6 帧（100 ms），300 ms 动画平均误差会上升、完成数仍为 0；把 <code>short_40</code> 改成 80 ms，观察最大/平均误差与完成数变化。<code>2.0 ms</code> 是假设，真实成本须用 <code>QElapsedTimer</code> 或性能剖析在目标机实测。</p><h2 id="反馈设计-动效、降级与安全边界" tabindex="-1">反馈设计：动效、降级与安全边界 <a class="header-anchor" href="#反馈设计-动效、降级与安全边界" aria-label="Permalink to &quot;反馈设计：动效、降级与安全边界&quot;">​</a></h2><p>动效的职责是“让状态变化可被看见、可被理解”，而不是“让界面显得高级”。上位机里值得做的动效很少：面板滑入/收起、数值滚动、进度条、告警恢复正常的短过渡。不适合做：报警闪烁、颜色循环、持续呼吸灯装饰、每个数值都做 300 ms 滚动。原因不仅是性能：<strong>高频闪烁可能诱发光敏性不适</strong>，WCAG 2.3.1 对“每秒超过 3 次闪烁”的内容有明确限制；工业报警应靠稳定的文字、图标、形状与颜色共同表达，而不是靠闪。颜色与动画都不能成为唯一信号。</p><p>必须提供“减少动效”的降级。Qt 6.8 没有统一跨平台的 reduced-motion 查询接口（以所用版本为准）；Windows 可读 <code>SystemParametersInfo(SPI_GETCLIENTAREAANIMATION)</code> 了解系统动画开关，<code>QApplication::isEffectEnabled()</code> 只覆盖少数桌面效果，不等于全局。工程做法是：应用内提供“减少动效”选项，启动时读取系统提示作默认值，允许用户覆盖；减少动效时把过渡时长置 0 或做极短淡入，绝不隐藏状态变化本身。远程桌面、低端工控机、高 DPI 与多屏切换都应验证。动画结束后要落到精确终值——<code>finished</code> 后显式赋值，或把数据值作为最终显示来源。</p><p>如果使用 Qt Quick，动画由渲染线程配合场景图推进，绑定上的 <code>Behavior on x { NumberAnimation { ... } }</code> 与 <code>QPropertyAnimation</code> 语义相近，但“每次绑定变化都重启动画”的坑一样存在；QML 侧绑定与帧预算已在 <a href="/host/02-ui/qml-quick-ui.html">QML 与 Qt Quick 界面</a> 讨论。跟踪误差、重定向与降级原则两边通用。</p><h2 id="c-骨架-可重定向的数值动画与降级" tabindex="-1">C++ 骨架：可重定向的数值动画与降级 <a class="header-anchor" href="#c-骨架-可重定向的数值动画与降级" aria-label="Permalink to &quot;C++ 骨架：可重定向的数值动画与降级&quot;">​</a></h2><pre><code>// ValueTween.h — 可重定向的数值动画与降级开关（Qt 6 示意，未编译）
#include &lt;QVariantAnimation&gt;
#include &lt;QObject&gt;

class ValueTween : public QObject {
    Q_OBJECT
public:
    explicit ValueTween(QObject *parent = nullptr) : QObject(parent) {
        m_anim.setDuration(180);                       // 要短于刷新周期，或明确接受滞后
        m_anim.setEasingCurve(QEasingCurve::OutCubic);
        connect(&amp;m_anim, &amp;QVariantAnimation::valueChanged, this,
                [this](const QVariant &amp;v) { m_value = v.toDouble(); emit valueChanged(m_value); });
        connect(&amp;m_anim, &amp;QVariantAnimation::finished, this, &amp;ValueTween::settled);
    }
    void setReducedMotion(bool on) { m_reduced = on; }
    void animateTo(double target, bool safetyCritical) {
        if (m_reduced || safetyCritical) {             // 减少动效或急停类状态：立即到位
            m_anim.stop();
            m_value = target;
            emit valueChanged(m_value);
            emit settled();
            return;
        }
        m_anim.stop();                                 // 重定向：从当前显示值出发，避免跳回旧起点
        m_anim.setStartValue(m_value);
        m_anim.setEndValue(target);
        m_anim.start();
    }
    double value() const { return m_value; }
signals:
    void valueChanged(double value);
    void settled();
private:
    QVariantAnimation m_anim;
    double m_value = 0.0;
    bool m_reduced = false;
};
</code></pre><p>这段骨架把“减少动效”和“安全关键状态”都做成即时路径，并规定重定向必须从当前显示值出发；<code>setDuration(180)</code> 是示例，若数据每 50 ms 更新，应压到 40–80 ms 以内或直接 snap，而不是继续用 180 ms 制造滞后。<code>QVariantAnimation</code> 适合“把值交给自绘”的场景；若动画的是真实控件属性，可换成 <code>QPropertyAnimation</code> 并指定 <code>targetObject</code> 与属性名，注意目标对象生命周期：动画对象一旦比目标活得久，属性写入会落空或触发警告，建议让动画以目标为 parent，或在目标析构时 <code>stop()</code>。需要删除的临时动画用 <code>start(QAbstractAnimation::DeleteWhenStopped)</code>，避免每帧新建、从不回收；但更好的做法是复用少量动画对象并重定向，而不是每来一个值就 new 一个。</p><div class="callout warn"><div class="callout-title">失效反例：每 50 ms 重启一次 300 ms 动画，读数永远追不上</div><p><strong>现象：</strong>储能页的 32 路电压加动画后，负载上升时界面显示持续偏低，操作员按显示值判断以为是正常，实际已有两路接近上限；页面运行越久越卡，内存每小时增长几十 MB；切到其他页面再回来，偶发崩溃。日志没有异常，只有界面帧率下降。</p><p><strong>根因：</strong>每次新采样都 <code>new QPropertyAnimation(target, &quot;value&quot;)</code>，从“上一次提交值”或甚至 0 开始，时长 300 ms、无父对象、无删除策略；当前动画未结束时新动画启动，两个动画同时写同一属性，最后谁赢取决于启动顺序。对象与连接无上限累积，直到切页销毁目标对象，动画回调访问已销毁对象导致崩溃。即使对象管理正确，300 ms 时长 vs 50 ms 更新周期也决定了显示值一直在追赶中间态。</p><p><strong>验证：</strong>在动画启动与 <code>finished</code> 里计数，比较“新目标次数 / 完成次数”；把每路显示的当前值与采样值对比，记录平均/最大误差；用对象计数或内存曲线确认动画对象是否增长；在调试器里给 <code>QPropertyAnimation::updateCurrentValue</code> 下断点，看是否与数据刷新同时反复命中。Demo 的 <code>retarget_300</code> 给出同结构下的 0 次完成与 13.71 平均误差量级。</p><p><strong>对策：</strong>每路复用一个动画对象，新值到达时 <code>stop()</code> 后从当前显示值重定向；时长压到更新周期内（40–80 ms），或在高速数据区直接 snap、只对少量汇总值做动效；报警、越限、急停立即显示原值并变色，不等动画；<code>finished</code> 后落精确终值；减少动效时全量降级；在目标工控机上量每帧总耗时与并发动画数，而不是只看开发机“挺顺”。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先分数据与显示：</strong>业务值、报警判定、记录与下发永远用即时值；动画只用于绘制，且 <code>finished</code> 后落到精确终值。</li><li><strong>时长配更新率：</strong>列出数据更新周期与动画时长；时长明显大于周期时，要么缩短、要么改 snap、要么明确接受并显示滞后，不做“追不上还要追”。</li><li><strong>复用与重定向：</strong>每路复用一个动画，新目标来时 <code>stop()</code>、把起始值设为当前显示值再启动；不每帧 new，不给同一属性叠两个动画。</li><li><strong>生命周期：</strong>动画对象以目标为父或显式管理删除；目标销毁前停止动画；临时动画用 <code>DeleteWhenStopped</code>；不跨线程操作控件。</li><li><strong>属性选择：</strong>优先自绘值/颜色等轻量属性；<code>pos/geometry</code> 只用于少量对象；慎用大面积 <code>QGraphicsOpacityEffect</code>；不逐帧改 QSS。</li><li><strong>缓动边界：</strong>百分比、不透明度、安全阈值不用会越界的 <code>OutBack</code>/<code>OutElastic</code>；状态变化以文字+图标+颜色共同表达，闪动遵守每秒不超过 3 次。</li><li><strong>降级与无障碍：</strong>提供“减少动效”，读取系统动画偏好作默认；急停、超温、联锁断开即时切换；键盘焦点、读屏公告不依赖动画完成。</li><li><strong>帧预算验收：</strong>在目标工控机与 4K/高 DPI 上测并发动画时的帧时间 P95/P99、掉帧、CPU 与内存斜率；超出预算时减并发、减面积、改自绘或 snap。</li><li><strong>测试：</strong>高频目标（20/50 Hz）跟踪误差、快速来回改目标、长时间运行对象数、目标析构、切页与隐藏、减少动效、远程桌面/低端机各跑一遍。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Qt Group, <em>QPropertyAnimation Class</em> 与 <em>QVariantAnimation Class</em>（Qt 6 官方文档，A）：属性动画的起止值、默认 250 ms 时长、未设起始值时取当前值、<code>QPropertyAnimation</code> 与 <code>QVariantAnimation</code> 的关系、<code>valueChanged/finished</code>。<a href="https://doc.qt.io/qt-6/qpropertyanimation.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QEasingCurve Class</em>（Qt 6 官方文档，A）：<code>valueForProgress()</code>、各类曲线定义、返回值可超出 0–1（overshoot/back）、<code>amplitude/period/overshoot</code> 的适用曲线。<a href="https://doc.qt.io/qt-6/qeasingcurve.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>The Animation Framework</em> 与 <em>QAbstractAnimation Class</em>（Qt 6 官方文档，A）：动画状态、循环与方向、删除策略（<code>KeepWhenStopped/DeleteWhenStopped</code>）、动画计时器通常约 60 次/秒；Qt 源码默认计时器间隔为 16 ms（以版本为准）。<a href="https://doc.qt.io/qt-6/animation-overview.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QGraphicsOpacityEffect Class</em>（Qt 6 官方文档，A）：离屏渲染与透明度效果的成本与用法边界。<a href="https://doc.qt.io/qt-6/qgraphicseffect.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>W3C, <em>Web Content Accessibility Guidelines 2.2 — 2.3.1 Three Flashes or Below Threshold</em>（W3C 推荐标准，A）：闪烁频率与红色闪烁阈值，用于报警/状态指示的动效边界。<a href="https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html" target="_blank" rel="noopener">w3.org</a></li><li>Microsoft Learn, <em>SystemParametersInfoW — SPI_GETCLIENTAREAANIMATION</em>（Windows 官方文档，A）：查询客户端区域动画开关；用于“减少动效”默认值设计，不代表 Qt 跨平台 API。<a href="https://learn.microsoft.com/windows/win32/api/winuser/nf-winuser-systemparametersinfow" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>工程经验（D）：20 Hz 采样配 300 ms 动画导致读数滞后、每次采样新建动画导致对象累积与切页崩溃等案例来自产线复盘；目标序列、时长、并发数与 2.0 ms 每帧成本为本文构造算例，Demo 输出为本机 bundled Python 3.12 实际运行。C++ 骨架未编译。</li></ol><p><strong>边界与未核实项：</strong>本文以 Qt 6.8 LTS、Qt Widgets、Windows 10/11 60 Hz 为基线；动画计时器间隔、<code>QPropertyAnimation</code> 对布局与重绘的实际影响、<code>QGraphicsOpacityEffect</code> 的代价随 Qt 版本、图形后端与目标机差异很大，必须实测。Demo 是 60 fps 网格上的确定性模型，未模拟真实事件循环抖动、布局嵌套、GPU 合成与高 DPI；2.0 ms/属性/帧为假设值，不是 Qt 基准。Qt 6 是否提供跨平台“减少动效”查询与 QML 动画的具体降级方式，以所用版本文档为准；QML 侧性能请看 QML 专题与性能剖析专题。报警闪烁的合规判定涉及具体闪烁面积、频率与亮度对比，不能只凭“每秒 3 次”一句概括，需按 WCAG 原文与现场安全评审执行。</p>`,33)])])}const h=e(n,[["render",r]]);export{u as __pageData,h as default};
