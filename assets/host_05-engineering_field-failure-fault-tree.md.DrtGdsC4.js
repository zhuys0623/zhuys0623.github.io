import{_ as o,o as e,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"现场失效复盘与故障树：证据链、最小割集与整改验证","description":"从连续三晚夜间采集缺口切入，把现场证据固定、时间线还原、故障树建模、最小割集与概率计算做成可复算流程，并给出整改优先级和效果验证口径。","frontmatter":{"title":"现场失效复盘与故障树：证据链、最小割集与整改验证","description":"从连续三晚夜间采集缺口切入，把现场证据固定、时间线还原、故障树建模、最小割集与概率计算做成可复算流程，并给出整改优先级和效果验证口径。","outline":[2,3]},"headers":[],"relativePath":"host/05-engineering/field-failure-fault-tree.md","filePath":"host/05-engineering/field-failure-fault-tree.md","lastUpdated":1798321525000}'),a={name:"host/05-engineering/field-failure-fault-tree.md"};function s(i,t,u,d,p,l){return e(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">HOST · 05 · 工程化与交付</div><h1>现场失效复盘与故障树：证据链、最小割集与整改验证</h1><p class="doc-lead">现场最常见的复盘结论是“串口卡了，重启就好”，可三晚之后同样的问题又换了个工位出现。没有固定证据、没有把原因画成可检验的结构、没有验证整改是否真的切断了失效路径，复盘就退化成更换零件的仪式。本文用一次夜间采集中断的复盘，串起证据保全、时间线、故障树、最小割集、概率计算与整改验证，并给出一个可运行的 Python 计算器。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-ENG-FTA</span><span class="chip">维度：05 · 工程化与交付</span><span class="chip">适用：现场失效复盘、可靠性整改与验收</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>复盘从保全证据开始：</strong>重启会清掉内存、覆盖日志、重置状态；先把原始日志、事件日志、转储、配置差异与操作时间线按哈希固定下来，再谈原因。</li><li><strong>“根因”往往不是一条链：</strong>故障树用 AND 门表达“两件事同时发生才失效”，用重复事件表达共因；最小割集告诉你最少要切断哪一组事件。</li><li><strong>概率只用于排优先级：</strong>没有基础事件率别编数字；重复事件会让独立假设失真，必须说清口径。</li><li><strong>关闭条件是“路径被切断且被验证”：</strong>换线、重启、升级驱动都不算关闭；要写清割集对应的屏障，做故障注入与至少一个复发周期的观察。</li></ul></div><h2 id="工程现场-三晚缺口-三份-重启就好了" tabindex="-1">工程现场：三晚缺口，三份“重启就好了” <a class="header-anchor" href="#工程现场-三晚缺口-三份-重启就好了" aria-label="Permalink to &quot;工程现场：三晚缺口，三份“重启就好了”&quot;">​</a></h2><p>某产线视觉采集中位机连续三个夜班出现数据缺口：02:14–02:20、01:52–02:03、03:07–03:12。操作员重启软件后恢复，交班记录只有“串口又卡，重启正常”；现场没保存内存与完整日志，只剩三段 CSV 缺口和三条“通信超时”。</p><p>第一次复盘把原因归为“串口驱动偶发阻塞”，换 USB 转串口线并升级驱动；一周没复发，报告准备关闭。第二周同一台机器又出现 9 分钟缺口，这次事件日志里多了一条应用崩溃记录。复盘被迫重来：串口阻塞、进程退出、看门狗误杀在界面上都表现为“停在等待”；如果不把“为什么没有自动恢复”也画进去，就只会反复修一条并非唯一的链。</p><p>因此把问题拆成两层。<strong>触发层</strong>：为什么采集停止——驱动读阻塞、重连失败，还是进程退出？<strong>恢复层</strong>：中断后看门狗为什么没重启、补采为什么没接管？两层合起来才是顶事件“夜间采集中断超过 5 分钟且未补采”。</p><h2 id="证据保全-先固定-再解释" tabindex="-1">证据保全：先固定，再解释 <a class="header-anchor" href="#证据保全-先固定-再解释" aria-label="Permalink to &quot;证据保全：先固定，再解释&quot;">​</a></h2><p>复盘最怕证据被重启和清理脚本改写。接到现场消息后先做三件事：<strong>止损但不销毁证据</strong>——能进系统时先停自动清理与自动升级，保留进程与端口状态；<strong>打包原始证据</strong>——应用日志、System/Application 事件日志、崩溃转储、待补传队列、当前配置、最近安装的更新与驱动；<strong>记录采集动作</strong>——谁在何时取走什么文件，对每个原件算 SHA-256 并登记，只在副本上分析。重启前能取的转储优先取，取不到就在清单里写“未取得”。</p><p>时间线要区分设备时间、上位机时间与操作员回忆，统一换算为 UTC，同时保留原始本地时间；优先采用第三方记录（交换机、UPS、域控、MES 收包时间）。还要记录“没有发生什么”：UPS 没有掉电、系统没有蓝屏、磁盘没满、网络没断——否定证据能排除假设，但必须写清查询范围与日志保留期。按 IEC 62740:2015 的口径，RCA 负责焦点事件、证据、原因、措施与验证；5Why 容易把“同时成立的两个条件”压成一条链，本文用故障树补足逻辑与组合。</p><pre><code>evidence-manifest.json（示例）
{
  &quot;incident_id&quot;: &quot;INC-2026-1128-03&quot;,
  &quot;host&quot;: &quot;LINE-03-PC07&quot;,
  &quot;utc_window&quot;: [&quot;2026-11-27T18:00:00Z&quot;, &quot;2026-11-28T02:10:00Z&quot;],
  &quot;items&quot;: [
    {&quot;path&quot;: &quot;logs/host-2026-11-27.log&quot;, &quot;bytes&quot;: 4218933, &quot;sha256&quot;: &quot;…&quot;, &quot;source&quot;: &quot;host&quot;},
    {&quot;path&quot;: &quot;evtx/System.evtx&quot;, &quot;bytes&quot;: 1048576, &quot;sha256&quot;: &quot;…&quot;, &quot;source&quot;: &quot;windows-eventlog&quot;},
    {&quot;path&quot;: &quot;dumps/HostApp_2026-11-28_0307.dmp&quot;, &quot;bytes&quot;: 18440221, &quot;sha256&quot;: &quot;…&quot;, &quot;source&quot;: &quot;wer&quot;},
    {&quot;path&quot;: &quot;timeline/operator-interview.md&quot;, &quot;bytes&quot;: 2140, &quot;sha256&quot;: &quot;…&quot;, &quot;source&quot;: &quot;interview&quot;}
  ],
  &quot;collected_by&quot;: &quot;field-engineer-A&quot;,
  &quot;notes&quot;: &quot;03:12 重启软件前进程仍存活；未取得内存镜像。&quot;
}
</code></pre><div class="table-wrap"><table class="data"><caption>表 1 · 现场证据的用途与常见污染方式（条件：夜间无人值守、重启即恢复类失效）</caption><thead><tr><th>证据</th><th>回答的问题</th><th>常见污染/丢失方式</th><th>保全动作</th></tr></thead><tbody><tr><td>应用日志与待补传队列</td><td>最后动作、重试次数、缺口长度</td><td>重启截断；滚动删除；格式不统一</td><td>复制原始文件并算哈希；再解析</td></tr><tr><td>事件日志与更新历史</td><td>崩溃、驱动、更新、睡眠唤醒</td><td>只查 Application 漏 System；日志被清</td><td>导出 evtx 与 Get-HotFix 结果</td></tr><tr><td>进程转储与内存镜像</td><td>崩溃线程、锁持有者、对象状态</td><td>重启后消失；未配 WER 本地转储</td><td>重启前复制 dump；记录未取得项</td></tr><tr><td>串口/USB 抓包与设备日志</td><td>驱动阻塞、断链、帧超时</td><td>现场无抓包工具；端口被独占</td><td>旁路监听或事后复现；记固件版本</td></tr></tbody></table></div><h2 id="因果模型-把-串口卡了-画成故障树" tabindex="-1">因果模型：把“串口卡了”画成故障树 <a class="header-anchor" href="#因果模型-把-串口卡了-画成故障树" aria-label="Permalink to &quot;因果模型：把“串口卡了”画成故障树&quot;">​</a></h2><p>顶事件定为“夜间采集链路中断达到 5 分钟且未被补采”。第一层用或门连到三类直接原因：采集进程退出（G1）、采集线程僵死且看门狗未恢复（G2）、通信恢复失败且补采未接管（G3）。“线程僵死”本身还不够，必须“看门狗未在 60 秒内重启”，所以 G2 用与门；“通信恢复失败”由“串口阻塞或连续重连超时”与“补采未接管”同时成立。B3（串口读阻塞超过 30 秒）在两个分支都出现，是重复事件——它让两个中间事件不再独立，也是概率最容易算错的地方。</p><pre><code>顶事件 T：夜间采集链路中断 &gt;= 5 分钟且未被补采
├─ G1 采集进程退出（OR）
│  ├─ B1 未捕获异常导致采集进程退出           p = 0.020
│  └─ B2 看门狗误判并终止采集进程             p = 0.008
├─ G2 采集线程僵死且未恢复（AND）
│  ├─ B3 串口驱动读阻塞超过 30 s（重复事件）  p = 0.050
│  └─ B4 看门狗未能在 60 s 内重启             p = 0.200
└─ G3 通信恢复失败且补采未接管（AND）
   ├─ G5 通信恢复失败（OR）
   │  ├─ B3 串口驱动读阻塞超过 30 s（同上）
   │  └─ B5 连续 3 次重连均超时               p = 0.060
   └─ B6 补采任务未接管缺口                   p = 0.100
</code></pre><p>最小割集是“同时发生会使顶事件发生、且去掉任一成员就不再成立”的基本事件集合。T 的一阶割集是 {B1}、{B2}，它们就是单点故障；二阶割集是 {B3,B4}、{B3,B6}、{B5,B6}。注意没有 {B4,B6}：若 B3 不发生，G2 不成立，单靠 B4 与 B6 顶不起来；{B3,B5} 也不是割集，因为还缺 B6。消除一个一阶割集等于消掉一个单点故障；切断一个二阶割集只需让其中任意一个事件不再发生。</p><p>概率必须说明口径：本文定义为“一个夜班任务窗口内该事件发生的概率”，由 500 个夜班的历史计数与专家判断标定，仅用于排整改优先级，不是安全完整性论证——B1 的 0.020 对应 500 晚中 10 次未捕获异常退出。基础事件率没有统计意义时只做定性排序（一阶割集优先），不要靠小数位制造精确感。</p><div class="table-wrap"><table class="data"><caption>表 2 · 最小割集、可操作的屏障与验证方式（条件：独立基本事件假设；重复事件 B3 需专门处理）</caption><thead><tr><th>最小割集</th><th>它代表什么</th><th>优先屏障</th><th>怎么验证</th></tr></thead><tbody><tr><td>{B1}</td><td>单点：未捕获异常直接导致进程退出</td><td>顶层异常边界、监督进程拉起、退出前落盘</td><td>注入异常/杀进程，观察 10 秒内恢复并补数</td></tr><tr><td>{B2}</td><td>单点：看门狗误判并终止采集</td><td>心跳判据改为“数据新鲜度 + 线程状态”；杀前留 dump</td><td>模拟 UI 卡顿但采集仍在，看门狗不得误杀</td></tr><tr><td>{B3, B4}</td><td>线程僵死且看门狗没恢复</td><td>串口异步读超时、独立硬件看门狗、恢复后校验队列</td><td>阻塞串口读 60 秒，确认 60 秒内重建会话并补采</td></tr><tr><td>{B3, B6}</td><td>串口阻塞且补采未接管</td><td>采集与补采进程解耦；补采独立调度并告警</td><td>停掉采集进程，验证仅靠原始队列即可补齐</td></tr><tr><td>{B5, B6}</td><td>重连耗尽且补采未接管</td><td>有上限的指数退避；耗尽前写缺口并触发补采</td><td>拔设备 5 分钟后恢复，核对缺口条数与时间戳</td></tr></tbody></table></div><h2 id="可运行-demo-最小割集、精确概率与整改排序" tabindex="-1">可运行 Demo：最小割集、精确概率与整改排序 <a class="header-anchor" href="#可运行-demo-最小割集、精确概率与整改排序" aria-label="Permalink to &quot;可运行 Demo：最小割集、精确概率与整改排序&quot;">​</a></h2><p>下面的 Python 只依赖标准库，对 6 个基本事件做 2^6 穷举：同一份布尔结构同时算最小割集与顶事件概率，并额外算两个常被写错的对照值——把三个中间事件当独立计算，以及把割集概率直接相加。重复事件 B3 作为同一个变量，穷举会自动保留相关性；若把 G2、G3 当独立，就会高估顶事件概率。</p><pre><code>from itertools import product
from math import prod

BASIC = {
    &quot;B1&quot;: (&quot;未捕获异常导致采集进程退出&quot;, 0.020),
    &quot;B2&quot;: (&quot;看门狗误判并终止采集进程&quot;, 0.008),
    &quot;B3&quot;: (&quot;串口驱动读阻塞超过 30 s&quot;, 0.050),
    &quot;B4&quot;: (&quot;看门狗未能在 60 s 内重启&quot;, 0.200),
    &quot;B5&quot;: (&quot;连续 3 次重连均超时&quot;, 0.060),
    &quot;B6&quot;: (&quot;补采任务未接管缺口&quot;, 0.100),
}
ORDER = list(BASIC)

def top(ev):
    g1 = ev[&quot;B1&quot;] or ev[&quot;B2&quot;]
    g2 = ev[&quot;B3&quot;] and ev[&quot;B4&quot;]
    g3 = (ev[&quot;B3&quot;] or ev[&quot;B5&quot;]) and ev[&quot;B6&quot;]
    return g1 or g2 or g3

def exact(probs):
    total = 0.0
    for bits in product((False, True), repeat=len(ORDER)):
        p = 1.0
        for name, b in zip(ORDER, bits):
            q = probs[name]
            p *= q if b else 1 - q
        if top(dict(zip(ORDER, bits))):
            total += p
    return total

def naive(probs):
    g1 = 1 - (1 - probs[&quot;B1&quot;]) * (1 - probs[&quot;B2&quot;])
    g2 = probs[&quot;B3&quot;] * probs[&quot;B4&quot;]
    g3 = (1 - (1 - probs[&quot;B3&quot;]) * (1 - probs[&quot;B5&quot;])) * probs[&quot;B6&quot;]
    return 1 - (1 - g1) * (1 - g2) * (1 - g3)

def minimal_cut_sets():
    cuts = set()
    for bits in product((False, True), repeat=len(ORDER)):
        ev = dict(zip(ORDER, bits))
        if not top(ev):
            continue
        active = frozenset(k for k, v in ev.items() if v)
        if not any(top({n: (n in active and n != k) for n in ORDER})
                   for k in active):
            cuts.add(active)
    return sorted(cuts, key=lambda s: (len(s), sorted(s)))

probs = {k: v[1] for k, v in BASIC.items()}
cuts = minimal_cut_sets()
p_exact, p_naive = exact(probs), naive(probs)

print(&quot;最小割集（按阶数）:&quot;)
for cs in cuts:
    print(&quot;  {&quot; + &quot; , &quot;.join(sorted(cs)) + &quot;}&quot;)
print(f&quot;top exact   = {p_exact:.6f}  ({p_exact * 100:.3f}%)&quot;)
print(f&quot;top naive   = {p_naive:.6f}  ({p_naive * 100:.3f}%)&quot;)
print(f&quot;独立假设偏差 = {(p_naive - p_exact) * 100:+.4f} 个百分点（正=高估）&quot;)
cut_sum = sum(prod(probs[x] for x in cs) for cs in cuts)
print(f&quot;割集概率相加 = {cut_sum:.6f}  ({cut_sum * 100:.3f}%)，忽略割集相交会高估&quot;)

print(&quot;单项减半灵敏度:&quot;)
rows = []
for k in ORDER:
    reduced = dict(probs); reduced[k] = probs[k] / 2
    rows.append((p_exact - exact(reduced), k, BASIC[k][0]))
for delta, k, desc in sorted(rows, reverse=True):
    print(f&quot;  {k}: -{delta * 100:.4f} pp  {desc}&quot;)

fixed = dict(probs); fixed[&quot;B2&quot;] = 0.001; fixed[&quot;B4&quot;] = 0.020
p_fixed = exact(fixed)
print(f&quot;整改后 exact = {p_fixed:.6f} ({p_fixed * 100:.3f}%), 降幅 {(p_exact - p_fixed) * 100:.3f} pp&quot;)
</code></pre><p><strong>运行：</strong>保存为 <code>fta_demo.py</code>，执行 <code>python fta_demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>最小割集（按阶数）:
  {B1}
  {B2}
  {B3 , B4}
  {B3 , B6}
  {B5 , B6}
top exact   = 0.046992  (4.699%)
top naive   = 0.047860  (4.786%)
独立假设偏差 = +0.0868 个百分点（正=高估）
割集概率相加 = 0.049000  (4.900%)，忽略割集相交会高估
单项减半灵敏度:
  B1: -0.9725 pp  未捕获异常导致采集进程退出
  B3: -0.6659 pp  串口驱动读阻塞超过 30 s
  B6: -0.4715 pp  补采任务未接管缺口
  B4: -0.4375 pp  看门狗未能在 60 s 内重启
  B2: -0.3843 pp  看门狗误判并终止采集进程
  B5: -0.2771 pp  连续 3 次重连均超时
整改后 exact = 0.032337 (3.234%), 降幅 1.465 pp
</code></pre><p><strong>怎么读：</strong>前五行是五个最小割集；<code>top exact</code> 为 4.699%，即按这组假设平均每晚约 4.7% 的概率发生“中断且未补采”。<code>top naive</code> 把 G1、G2、G3 当独立，得 4.786%，高估 0.0868 个百分点——B3 同时在 G2 与 G3 中，两分支正相关。割集概率直接相加得 4.900%，是未扣交叠的上界。最后一行整改把 B2 降到 0.001、B4 降到 0.020，顶事件降到 3.234%，因为 {B1} 与 {B5,B6} 两条路径未被覆盖。</p><p><strong>验证与改动：</strong>把 B3 从 G3 中删掉，<code>top naive</code> 会等于 <code>top exact</code>，可验证偏差来源；把 B1 概率改 0，顶事件降到约 2.75%。若三晚连续，先查共因，不要用独立事件的乘法解释“运气差”。</p><h2 id="从割集到整改-优先级、共因与有效性验证" tabindex="-1">从割集到整改：优先级、共因与有效性验证 <a class="header-anchor" href="#从割集到整改-优先级、共因与有效性验证" aria-label="Permalink to &quot;从割集到整改：优先级、共因与有效性验证&quot;">​</a></h2><p>最小割集的价值在于把“改什么”变成可讨论的组合。<strong>一阶割集先处理</strong>：B1 排单项减半收益首位（减 0.9725 个百分点），且存在“异常→进程退出→无人拉起”的恢复缺口；与其先换串口线，不如先补顶层异常边界、崩溃落盘与独立监督进程。<strong>二阶割集选最容易切断的一环</strong>：{B3,B4} 中改 B4（看门狗覆盖数据心跳并可靠重启）比继续调串口驱动更有效；{B5,B6} 中把补采从采集线程拆出去，可同时改善两条含 B6 的路径。多项措施叠加时要重算整棵树。</p><p>还要单独查共因。B2“看门狗误判”与 B4“看门狗未能恢复”可能来自同一套心跳逻辑失效；B1 进程退出与 B6 补采未接管可能同由一次磁盘写满触发；电源或系统更新可能同时抬高多个基本事件概率。重复事件或共享资源时独立假设不成立，应显式加入共因事件或做保守上界。上面的穷举能处理重复事件的基本相关性，但发现不了未画出的共因，这仍是人的工作。</p><p>无效整改的典型样子是“把零件换掉”：换 USB 线后一周不复发，可能只是压低 B3 的触发率，或把故障推到另一条路径。看门狗若只监控 UI 线程卡顿、重启后不校验设备会话与补采队列，就只是把“卡住”变成“反复重启”。整改要同时检查检测与恢复：30 秒内发现数据心跳异常，60 秒内重建设备会话、校验缺口并补采。</p><div class="callout warn"><div class="callout-title">失效反例：三周无复发就关闭，第四周换个工位复发</div><p><strong>现象：</strong>换串口线、升级驱动后三周没有缺口，报告关闭“串口阻塞”整改项。第四周另一台同型号工位出现更长缺口，日志显示重连耗尽后补采任务也因队列锁未接管。</p><p><strong>根因：</strong>原报告只覆盖 {B3,B4} 一条路径，没有识别 {B3,B6} 与 {B5,B6}；换线只降低 B3 触发率，补采未接管（B6）从未修复，看门狗也没在真实阻塞中被验证。按原模型 4.7%/晚，三周不复发并不罕见。</p><p><strong>整改：</strong>补采独立进程、会话重建后的队列校验、看门狗故障注入用例；再以至少 60 个夜班观察加演练确认。只有“屏障存在、演练通过、观察期达到”才可关闭；3.234% 只是模型预测，验证靠现场证据。</p></div><h2 id="复盘报告-把结论写到可被反驳" tabindex="-1">复盘报告：把结论写到可被反驳 <a class="header-anchor" href="#复盘报告-把结论写到可被反驳" aria-label="Permalink to &quot;复盘报告：把结论写到可被反驳&quot;">​</a></h2><p>一份能用的复盘报告至少包含：事件编号与影响；时间线与证据清单（含哈希与缺数据项）；故障树版本与假设；已确认割集与待验证假设；整改措施（对应割集、负责人、验证方法）；验证结果与残余风险；关闭批准人。报告里最好写明“什么证据会推翻本文结论”，让下一位工程师知道该验证哪里。</p><ol class="steps"><li><strong>定义事件并保全证据：</strong>写清窗口、影响范围与阈值；复制原始日志、事件日志、转储与待补传队列，算 SHA-256 并登记采集人、时间与缺口。</li><li><strong>对齐时间线并建树：</strong>统一 UTC，标注来源与可信度，查“没发生什么”；把需同时成立的条件写成 AND 门，重复影响写成重复事件。</li><li><strong>算割集与概率：</strong>先看一阶割集，再比二阶；用穷举或成熟工具处理重复事件；不要直接相加割集概率，也不要在无数据时编造精确概率。</li><li><strong>整改、验证与关闭：</strong>为关键割集指定屏障与负责人；做故障注入核对检测与恢复时间；满足“屏障上线、注入通过、观察期达到、指标未回退”才关闭，并把故障树、注入脚本与证据加入回归资产。</li></ol><p>适用边界：本文面向单机或少量工位的上位机失效复盘，尤其是“重启可恢复、夜间发生、跨进程/设备/看门狗”的采集类问题。它不替代功能安全认证、网络安全事件响应或法务调查；若失效可能导致人身伤害、重大设备损坏或监管义务，应按行业标准升级处理。故障树只覆盖建树时想到的逻辑，未画出的共因、规格缺陷和流程问题仍需排查；概率均为演示输入，不能用于 SIL 或 MTBF 声明。</p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/05-engineering/crash-diagnostics.html">崩溃诊断与现场排障</a>：dump、符号与日志关联，负责把证据变成可定位的栈。</li><li><a href="/host/05-engineering/testing.html">测试体系与自动化</a>：故障注入与回归门禁如何融进测试分层。</li><li><a href="/host/05-engineering/">返回工程化与交付</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>IEC, <em>IEC 61025:2006 Fault tree analysis (FTA)</em>（国际标准，A）：故障树符号、AND/OR 门、最小割集与定性/定量分析的基本规则。<a href="https://webstore.iec.ch/en/publication/4311" target="_blank" rel="noopener">webstore.iec.ch</a></li><li>IEC, <em>IEC 62740:2015 Root cause analysis (RCA)</em>（国际标准，A）：RCA 的原则、步骤，以及各类 RCA 技术的适用性与优缺点。<a href="https://webstore.iec.ch/en/publication/21810" target="_blank" rel="noopener">webstore.iec.ch</a></li><li>NASA Office of Safety and Mission Assurance, <em>Fault Tree Handbook with Aerospace Applications</em>, Version 1.1, 2002（政府技术手册，A）：AND/OR 门语义、割集、重复事件与定量计算假设。<a href="https://skybrary.aero/sites/default/files/bookshelf/394.pdf" target="_blank" rel="noopener">skybrary.aero（NASA 手册副本 PDF）</a></li><li>U.S. Food and Drug Administration, <em>21 CFR Part 11 — Electronic Records; Electronic Signatures</em>（法规，B）：电子记录、审计追踪与签名要求；受监管行业保存复盘与验收记录时需结合适用范围评估。<a href="https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11" target="_blank" rel="noopener">ecfr.gov</a></li><li>工程经验（D）：连续三晚采集缺口、串联换线与看门狗误杀、补采未接管等事件来自现场复盘场景的合成；故障树结构与概率为演示输入，Python Demo 在本机 CPython 3.12.14 实际运行，输出与正文一致。概率不能用于安全认证或 MTBF 声明；真实看门狗硬件、补采队列锁与 USB 驱动超时行为未验证，正式项目需按具体设备与版本复测。</li></ol>`,36)])])}const h=o(a,[["render",s]]);export{c as __pageData,h as default};
