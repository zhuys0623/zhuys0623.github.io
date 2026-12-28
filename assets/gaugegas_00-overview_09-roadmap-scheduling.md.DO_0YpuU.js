import{_ as e,o,c as a,a6 as n}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"产品路线与项目排期：平台化节奏、关键路径与流片窗口","description":"把电量计产品路线图拆成平台代际、复用边界与外部窗口；用依赖网络、关键路径、缓冲与带流片窗口的蒙特卡洛模拟，量化 56 周交付承诺的按期概率，并给出路线图治理与重排规则。","frontmatter":{"title":"产品路线与项目排期：平台化节奏、关键路径与流片窗口","description":"把电量计产品路线图拆成平台代际、复用边界与外部窗口；用依赖网络、关键路径、缓冲与带流片窗口的蒙特卡洛模拟，量化 56 周交付承诺的按期概率，并给出路线图治理与重排规则。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/00-overview/09-roadmap-scheduling.md","filePath":"gaugegas/00-overview/09-roadmap-scheduling.md","lastUpdated":1798321525000}'),i={name:"gaugegas/00-overview/09-roadmap-scheduling.md"};function d(r,t,s,u,l,p){return o(),a("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">GaugeGas · 00 总览与导航 · 产品路线与项目排期</div><h1>产品路线与项目排期：平台化节奏、关键路径与流片窗口</h1><p class="doc-lead"> 产品路线图不是把几颗芯片的计划画成甘特图，而是决定“哪颗先做、哪些能力复用、哪次流片窗口必须赶上”。排期也不该是日期列表：它是由依赖、资源与外部窗口组成的网络，任何一条长路径的波动都会穿过流片窗口被放大。本页给出平台化路线图的决策层、关键路径与缓冲方法，并用带流片窗口的蒙特卡洛模拟，把“56 周能不能交”变成一个可计算、可讨论的概率。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-OV-09</span><span class="chip">维度：产品规划 · 路线图与进度风险</span><span class="chip">对象：产品线 / PMO / 研发负责人 / 项目经理</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 一颗电量计从立项到量产通常跨 12~18 个月，期间要经历规格冻结、数模设计、顶层集成、物理签核、流片、封装、硅后验证与可靠性认证。路线图要回答的不仅是“有哪些型号”，更是“平台能力何时就绪、哪些型号共用同一颗裸片或同一套 IP、每次流片能带哪些变体、客户窗口是否能对上”。把这些问题留到排期阶段再讨论，通常意味着已经晚了：工艺、封装、引脚与关键 IP 的锁定周期，远长于一份甘特图的制作时间。 </p><p> 本页与<a href="/gaugegas/00-overview/03-full-flow.html">全流程总图与阶段门</a>、<a href="/gaugegas/00-overview/05-stage-playbook.html">阶段作业手册</a>和<a href="/gaugegas/00-overview/06-stage-gate-review.html">阶段门评审</a>配套使用。文中工期、窗口与概率均为教学构造值（D 级），不代表任何真实项目或代工厂排期。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 路线图的单位是<strong>平台代际与代际间的复用边界</strong>，排期的单位是<strong>任务、依赖、资源与外部窗口</strong>。项目最常用的错误是把所有任务都按“最可能工期”相加得到一个日期，再把它当承诺；正确做法是给出 P50、P80、P90 三个数，说明承诺取哪个分位、缓冲放在哪里、流片窗口错过一次会多等多久。 </p></div><h2 id="路线图先定平台与代际-再谈日期" tabindex="-1">路线图先定平台与代际，再谈日期 <a class="header-anchor" href="#路线图先定平台与代际-再谈日期" aria-label="Permalink to &quot;路线图先定平台与代际，再谈日期&quot;">​</a></h2><p> 以本库对标的 1S 电量计与 1~4S 电池组管理器为例，路线图通常分为三层：<strong>市场窗口</strong>（哪类电池包、哪类客户、什么价位）、<strong>平台代际</strong>（模拟前端、ADC、数字内核、存储、封装与固件架构）、<strong>衍生型号</strong>（同一平台的容量、封装、保护、通信或车规版本）。只在衍生层做“小改”，研发周期可以压到几个月；一旦触及模拟前端、工艺或封装，周期就回到平台级，且旧型号的验证结论不能直接复用。可参考<a href="/gaugegas/00-overview/02-product.html">产品定义与竞品拆解</a>中的规格树与替代模型。 </p><p> 平台化带来复用收益，也带来“假设复用”的风险：同一颗裸片换一个封装，不只需要验证引脚与热；换一个固件版本，可能需要重新做精度与保护回归；换一个工艺节点，模拟 IP 的失调、温漂与匹配全部要重新评估。路线图评审要逐项标出“哪些是硬复用、哪些是移植、哪些必须重做”，否则排期会把移植当成复用，把重做当成移植。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 路线图的决策层级、锁定周期与复用边界（来源等级 D；量级仅作讨论示例，按工艺与团队规模调整）</caption><thead><tr><th>决策层级</th><th>典型提前量</th><th>可复用边界</th><th>变更代价</th></tr></thead><tbody><tr><td>工艺节点与平台架构</td><td>18~24 个月</td><td>模拟 IP 需移植与重验证；数字与固件部分复用</td><td>流片、封装与验证重做，客户窗口整体后移</td></tr><tr><td>模拟前端与关键 IP</td><td>12~18 个月</td><td>跨型号复用需重新核对匹配、噪声与温漂</td><td>可能触发改版；精度与保护指标受影响</td></tr><tr><td>封装、引脚与测试方案</td><td>9~12 个月</td><td>同封装不同固件可复用 tooling；换封装重开模</td><td>tooling、负载板、测试座与客户板级设计重做</td></tr><tr><td>流片窗口与硅后验证</td><td>6~9 个月</td><td>同平台变体可共片；新功能需新版本</td><td>错过窗口等下一班；硅后问题可能再改版</td></tr><tr><td>客户导入与量产认证</td><td>6~12 个月</td><td>同客户、同工况可部分复用验证</td><td>客户验证重来；量产日期与收入确认后移</td></tr></tbody></table></div><h2 id="排期是依赖网络-关键路径、资源与外部窗口" tabindex="-1">排期是依赖网络：关键路径、资源与外部窗口 <a class="header-anchor" href="#排期是依赖网络-关键路径、资源与外部窗口" aria-label="Permalink to &quot;排期是依赖网络：关键路径、资源与外部窗口&quot;">​</a></h2><p> 排期的骨架是任务依赖，而不是日期排布。对每项任务给出工期与前置任务，做一次前向与后向遍历，就能得到最早开工、最早完工、最晚开工、最晚完工与浮动时间；浮动为零的链路就是关键路径。关键路径之外的任务可以晚一点，但它们会争抢同一位模拟工程师、同一台示波器、同一个可靠性试验箱或同一套 ATE 机台。逻辑上的非关键任务，在资源约束下也可能变成关键。 </p><pre><code>前向遍历：ES(i) = max{ EF(p) | p 为 i 的前置 }； EF(i) = ES(i) + D(i)
后向遍历：LF(i) = min{ LS(s) | s 为 i 的后继 }； LS(i) = LF(i) - D(i)
浮动时间：Float(i) = LS(i) - ES(i)；关键路径上的任务 Float = 0
窗口约束：Start(T06) = min{ w ∈ Windows | w ≥ EF(T05) }，错过窗口会整体跳到下一班</code></pre><p> 对电量计项目，最少要把三类外部窗口放进网络：流片窗口（MPW 或全掩模排期）、封装 tooling 与测试座交期、可靠性试验与客户认证窗口。它们不是“内部任务”，不能靠加班压缩；流片窗口错过一次，通常不是补一周，而是整体平移数周甚至一个季度。资源方面，模拟设计、版图、验证与可靠性工程师往往同时服务多个项目；路线图上并行三个衍生型号，可能让每一个都错过窗口。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 项目常见外部窗口与错过代价（来源等级 D；均为示例量级，须按代工厂、OSAT 与认证机构当期排期核实）</caption><thead><tr><th>外部窗口</th><th>示例提前期</th><th>错过一次的典型后果</th><th>缓冲 / 应对</th></tr></thead><tbody><tr><td>MPW / shuttle 流片</td><td>8~12 周一班</td><td>等下一班；硅后验证整体后移</td><td>提前冻结；留出窗口前一周的签核缓冲</td></tr><tr><td>全掩模与晶圆制造</td><td>光罩 2~4 周 + 晶圆 8~12 周</td><td>交付顺延；产能分配需重新排</td><td>提前锁定 wafer start；预留可靠性批次</td></tr><tr><td>封装 tooling 与测试座</td><td>4~8 周</td><td>有晶圆却无法封装或上机测试</td><td>把 tooling 提前到设计冻结前启动</td></tr><tr><td>可靠性认证</td><td>8~14 周</td><td>量产放行延后；客户审核被动</td><td>与硅后验证并行；预留失效重测窗口</td></tr><tr><td>客户系统导入与认证</td><td>8~16 周</td><td>错过整机发布窗口或年度计划</td><td>提前送样；与客户确认样品与资料清单</td></tr></tbody></table></div><h2 id="可运行-demo-带流片窗口的蒙特卡洛进度模拟" tabindex="-1">可运行 Demo：带流片窗口的蒙特卡洛进度模拟 <a class="header-anchor" href="#可运行-demo-带流片窗口的蒙特卡洛进度模拟" aria-label="Permalink to &quot;可运行 Demo：带流片窗口的蒙特卡洛进度模拟&quot;">​</a></h2><p> 下面的模型把电池管理芯片的开发拆成 11 项任务，每项用三角分布描述最乐观、最可能、最悲观工期；T06 流片与晶圆制造只能从 26、38、50 周的流片窗口启动。目标交付期为 56 周。脚本用固定随机种子跑 5 万次，输出分位数、按期概率、错过首轮窗口的概率以及各任务落在关键链上的频率。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;带流片窗口的项目进度模拟：三角分布 + 关键路径回溯，参数为教学构造。&quot;&quot;&quot;
import random
TASKS = [
    (&quot;T01&quot;, &quot;规格冻结&quot;,       (3, 4, 5),   []),
    (&quot;T02&quot;, &quot;模拟与混合信号&quot;, (9, 11, 14), [&quot;T01&quot;]),
    (&quot;T03&quot;, &quot;数字与验证&quot;,     (8, 10, 13), [&quot;T01&quot;]),
    (&quot;T04&quot;, &quot;顶层集成&quot;,       (2, 3, 4),   [&quot;T02&quot;, &quot;T03&quot;]),
    (&quot;T05&quot;, &quot;物理实现与签核&quot;, (4, 6, 8),   [&quot;T04&quot;]),
    (&quot;T06&quot;, &quot;流片与晶圆&quot;,     (9, 10, 12), [&quot;T05&quot;]),
    (&quot;T07&quot;, &quot;封装与测试准备&quot;, (3, 4, 5),   [&quot;T05&quot;]),
    (&quot;T08&quot;, &quot;首硅 bring-up&quot;,  (2, 3, 4),   [&quot;T06&quot;, &quot;T07&quot;]),
    (&quot;T09&quot;, &quot;硅后验证&quot;,       (4, 5, 7),   [&quot;T08&quot;]),
    (&quot;T10&quot;, &quot;可靠性认证&quot;,     (8, 10, 14), [&quot;T08&quot;]),
    (&quot;T11&quot;, &quot;量产导入&quot;,       (3, 4, 6),   [&quot;T09&quot;, &quot;T10&quot;]),
]
WINDOWS = [26.0, 38.0, 50.0, 62.0]
TARGET = 56.0
ID2TASK = {t[0]: t for t in TASKS}
def next_window(t):
    for w in WINDOWS:
        if t &lt;= w:
            return w
    return WINDOWS[-1] + 12.0
def schedule(dur):
    fin, pred, wait = {}, {}, 0.0
    for tid, name, _, deps in TASKS:
        base = max([fin[d] for d in deps], default=0.0)
        if tid == &quot;T06&quot;:
            start = next_window(base)
            wait = start - base
            pred[tid] = &quot;T05&quot;
        else:
            start = base
            pred[tid] = max(deps, key=lambda d: fin[d]) if deps else None
        fin[tid] = start + dur[tid]
    return fin, pred, wait
means = {t[0]: sum(t[2]) / 3.0 for t in TASKS}
fin0, pred0, wait0 = schedule(means)
path = []
x = &quot;T11&quot;
while x:
    path.append(x)
    x = pred0[x]
path.reverse()
print(&quot;== 确定性计划（按三角分布均值；窗口 26/38/50 周） ==&quot;)
print(f&quot;T05 均值完成 {fin0[&#39;T05&#39;]:.1f} 周；T06 启动 {fin0[&#39;T06&#39;] - means[&#39;T06&#39;]:.1f} 周；等待 {wait0:.1f} 周&quot;)
print(f&quot;确定性完工 {fin0[&#39;T11&#39;]:.1f} 周；关键链 &quot; + &quot; -&gt; &quot;.join(path))
rng = random.Random(20261226)
N = 50000
finishes, waits, missed, hits = [], [], 0, {t[0]: 0 for t in TASKS}
for _ in range(N):
    dur = {t[0]: rng.triangular(t[2][0], t[2][2], t[2][1]) for t in TASKS}
    fin, pred, wait = schedule(dur)
    finishes.append(fin[&quot;T11&quot;])
    waits.append(wait)
    if fin[&quot;T05&quot;] &gt; WINDOWS[0]:
        missed += 1
    x = &quot;T11&quot;
    while x:
        hits[x] += 1
        x = pred[x]
finishes.sort()
def pct(xs, p):
    return xs[int(round((len(xs) - 1) * p))]
print(f&quot;== 蒙特卡洛（N={N}，seed=20261226） ==&quot;)
print(f&quot;P50={pct(finishes, .50):.1f} 周  P80={pct(finishes, .80):.1f} 周  P90={pct(finishes, .90):.1f} 周&quot;)
for t in (52.0, 56.0, 60.0):
    ontime = sum(1 for f in finishes if f &lt;= t) / N
    print(f&quot;按期概率（≤{t:.0f} 周）：{ontime:.1%}&quot;)
print(f&quot;错过首轮窗口概率：{missed / N:.1%}；平均窗口等待 {sum(waits) / N:.1f} 周&quot;)
print(&quot;关键任务出现率：&quot; + &quot;  &quot;.join(f&quot;{k}={v / N:.0%}&quot; for k, v in sorted(hits.items())))</code></pre><p> 运行 <code>python schedule_mc.py</code>，输出如下（本机实测，全部为构造参数）： </p><pre><code>== 确定性计划（按三角分布均值；窗口 26/38/50 周） ==
T05 均值完成 24.3 周；T06 启动 26.0 周；等待 1.7 周
确定性完工 54.3 周；关键链 T01 -&gt; T02 -&gt; T04 -&gt; T05 -&gt; T06 -&gt; T08 -&gt; T10 -&gt; T11
== 蒙特卡洛（N=50000，seed=20261226） ==
P50=54.6 周  P80=56.8 周  P90=65.5 周
按期概率（≤52 周）：5.6%
按期概率（≤56 周）：72.1%
按期概率（≤60 周）：85.4%
错过首轮窗口概率：14.6%；平均窗口等待 3.2 周
关键任务出现率：T01=100%  T02=75%  T03=25%  T04=100%  T05=100%  T06=100%  T07=0%  T08=100%  T09=0%  T10=100%  T11=100%</code></pre><p> 先看确定性计划：按三角分布均值，T05 物理实现与签核在 24.3 周完成，刚好赶上 26 周窗口，等待 1.7 周；确定性完工 54.3 周，关键链是 T01→T02→T04→T05→T06→T08→T10→T11。这个数字看起来只比 56 周目标早 1.7 周，似乎“很稳”；但蒙特卡洛给出了更完整的故事。 </p><p> P50 为 54.6 周、P80 为 56.8 周、P90 为 65.5 周。按 56 周承诺，按期概率只有 72.1%；按 52 周承诺，概率只有 5.6%；要到约 85% 的把握，需要按 60 周量级准备。P90 突然跳到 65.5 周，是流片窗口造成的“悬崖”：14.6% 的模拟错过了 26 周首班窗口，只能等到 38 周，平均窗口等待 3.2 周；对这部分样本，后面所有任务整体平移，P90 因此被拉开。这也说明，为什么一次“只晚了两周”的 T05 可能让交付晚一个多月。 </p><p> 关键任务出现率同样有信息量：T02 模拟与混合信号设计占 75%、T03 数字与验证占 25%，说明多数情况下模拟路径决定进度；T10 可靠性认证为 100%、T09 硅后验证为 0%，说明可靠性比常规硅后表征更早成为瓶颈；T07 封装与测试准备为 0%，说明它虽有交付风险，但不是当前关键链任务。团队资源应优先加在模拟与可靠性上，而不是平均撒到所有任务。 </p><p> 这些结论成立的前提是三角分布、任务独立、窗口固定的假设。真实项目需要历史工期、人员占用与相关性（例如模拟延期会同时推迟 T04 与 T05）；若某位工程师同时承担两个变体，还要加资源约束。把 P80 或 P90 当作对外承诺，把 P50 当作内部目标，是比“单点工期 + 拍脑袋缓冲”更成熟的排期方式。 </p><h2 id="缓冲放在哪里-项目缓冲、接驳缓冲与窗口缓冲" tabindex="-1">缓冲放在哪里：项目缓冲、接驳缓冲与窗口缓冲 <a class="header-anchor" href="#缓冲放在哪里-项目缓冲、接驳缓冲与窗口缓冲" aria-label="Permalink to &quot;缓冲放在哪里：项目缓冲、接驳缓冲与窗口缓冲&quot;">​</a></h2><p> 传统排期常给每项任务各加 20% 的安全时间，结果任务之间相互等待、末尾却仍然超期。关键链方法建议把安全时间从单任务中抽出，集中放在关键链末尾的<strong>项目缓冲</strong>；对非关键链汇入关键链的路径放<strong>接驳缓冲</strong>，对共享资源放<strong>资源缓冲</strong>。对电量计项目，还应增加<strong>窗口缓冲</strong>：不是给流片任务加时间，而是在冻结与签核前留出足以赶上窗口的提前量。 </p><p> 缓冲大小可以从蒙特卡洛的分位数读出：如果 P80 是 56.8 周、P50 是 54.6 周，那么要获得约 80% 的把握，项目承诺应至少取 57 周，或者在 54.6 周计划上加 2~3 周项目缓冲。缓冲不是“留白越多越好”，它占用的也是交付窗口；关键是明确取哪个分位、用历史数据校准分布，并在项目进行中跟踪缓冲消耗率，而不是只在月末问“还有几周”。 </p><p> 另一个常被忽略的变量是多项目共享资源。如果同一支模拟团队同时推进两个衍生型号，单项目模型里的“独立工期”不再成立；此时要么错开流片窗口，要么限制在制品数量，要么把一部分设计外包并承担集成与验证成本。路线图层面的选择，往往比在单项目里挤时间更有效。 </p><h2 id="路线图治理-什么时候该重排-而不是硬扛" tabindex="-1">路线图治理：什么时候该重排，而不是硬扛 <a class="header-anchor" href="#路线图治理-什么时候该重排-而不是硬扛" aria-label="Permalink to &quot;路线图治理：什么时候该重排，而不是硬扛&quot;">​</a></h2><p> 路线图需要固定的复查节奏，例如每月一次路线图评审、每两周一次进度与风险滚动。评审不应只看“完成了多少任务”，而要看三件事：关键路径是否变化、缓冲消耗是否超出计划、外部窗口是否仍成立。触发重排的典型事件包括：规格发生影响流片的功能变更、关键 IP 晚于计划、错过流片窗口、首硅发现需要改版的问题、客户导入窗口提前或延后、核心人员流失。 </p><p> 重排时要先动范围与顺序，再动日期：能否推迟非关键型号、拆分成两次流片、把部分指标降级到下一版？压缩验证、取消可靠性或跳过冻结核对，往往是把今天的进度风险变成明天的客户风险。与<a href="/gaugegas/00-overview/06-stage-gate-review.html">阶段门评审</a>结合使用时，路线图提供“时间与依赖”的背景，阶段门回答“当前证据是否足以承诺下一段投入”。</p><div class="callout warn"><div class="callout-title">排期评审中应当叫停的四个做法</div><ul><li><strong>把最可能工期相加当承诺：</strong>只给一个数，没有 P50/P80/P90 与缓冲说明。</li><li><strong>忽略窗口约束：</strong>计划里写“第 25 周流片”，却没有说明窗口是第 26 周还是下一班。</li><li><strong>用资源假设填坑：</strong>默认同一个人可以同时承担三个变体的模拟设计与验证。</li><li><strong>以压缩验证换日期：</strong>把可靠性、硅后验证或客户导入的周期按“应该没问题”缩短。</li></ul></div><h2 id="排期评审清单" tabindex="-1">排期评审清单 <a class="header-anchor" href="#排期评审清单" aria-label="Permalink to &quot;排期评审清单&quot;">​</a></h2><ol class="steps"><li><b>画出单张依赖网络。</b>把设计、版图、验证、流片、封装、硅后、可靠性与客户导入放进同一个网络，标出外部窗口与硬依赖。</li><li><b>用三点估算替换点估算。</b>每项任务至少给出乐观/最可能/悲观工期，并注明数据来自历史项目还是专家判断；没有历史数据时，分布只会更宽。</li><li><b>把窗口写成约束。</b>明确流片、tooling、可靠性、认证与客户导入的窗口日期，计算错过后的下一班时间与连带影响。</li><li><b>检查资源冲突。</b>列出共享人员、设备与实验室；把资源约束加进模型，或明确项目优先级与错峰策略。</li><li><b>运行蒙特卡洛。</b>至少输出 P50、P80、P90 与目标日期按期概率；把关键路径变化与关键任务出现率讲清楚。</li><li><b>把承诺与目标分开。</b>内部目标取 P50 附近，对外承诺取 P80~P90；写清缓冲位置、大小和缓冲消耗的预警阈值。</li><li><b>定义重排触发条件。</b>列出规格变更、IP 延期、窗口错过、首硅问题、客户窗口变化等触发事件，以及谁有权决定重排。</li><li><b>在阶段门复盘。</b>用“关键路径、缓冲消耗、窗口状态”三项证据，与<a href="/gaugegas/00-overview/06-stage-gate-review.html">阶段门评审</a>一起决定是否按原日期继续投入。</li></ol><p> 排期不是对未来的精确预测，而是对不确定性的公开管理。给出概率、缓冲与触发条件，团队才能在流片窗口前做取舍；只给一个日期，等于把不确定性留到交付前才暴露。流片窗口与排期细节可继续参阅<a href="/gaugegas/02-tapeout/05-mpw-shuttle.html">MPW 与 Shuttle</a>与<a href="/gaugegas/02-tapeout/06-foundry-handoff.html">Foundry 沟通与流片排期</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页关于路线图、项目排期、关键链缓冲与进度风险的框架，参考了项目管理与关键链的公开著作与标准；11 项任务、三角分布、窗口日期、56 周目标与全部概率均为教学构造（D 级），不对应任何真实项目或代工厂排期。实际排期应以历史工期、团队资源、供应商窗口与客户协议为准；蒙特卡洛结果对分布假设敏感，不能替代项目经验与合同义务。 </p><ol><li>Project Management Institute, <em>A Guide to the Project Management Body of Knowledge (PMBOK® Guide)</em>, 7th ed., 2021（项目进度、干系人与不确定性管理的通用框架）。（来源等级 C）</li><li>ISO 21502:2020, <em>Project, programme and portfolio management — Guidance on project management</em>（项目生命周期、进度与治理；条款以现行标准原文为准）。（来源等级 A）</li><li>E. M. Goldratt, <em>Critical Chain</em>, North River Press, 1997。（来源等级 C）</li><li>R. G. Cooper, “Perspective: The Stage-Gate Idea-to-Launch Process—Update, What&#39;s New, and NexGen Systems,” <em>Journal of Product Innovation Management</em>, 25(3), 213–232, 2008（门径管理与项目关口决策）。（来源等级 C）</li><li>B. W. Boehm, <em>Software Engineering Economics</em>, Prentice Hall, 1981。（来源等级 C）</li><li>本库<a href="/gaugegas/00-overview/03-full-flow.html">全流程总图与阶段门</a>、<a href="/gaugegas/00-overview/05-stage-playbook.html">阶段作业手册：S0~S9</a>、<a href="/gaugegas/00-overview/06-stage-gate-review.html">芯片项目阶段门评审</a>、<a href="/gaugegas/02-tapeout/05-mpw-shuttle.html">MPW 与 Shuttle</a>、<a href="/gaugegas/04-validation/01-bringup.html">硅后 Bring-up 与验证体系</a>（站内配套阅读）。（来源等级 D）</li></ol><p> 边界说明：本页不提供具体代工厂的流片日期、产能承诺或客户交付承诺；实际窗口与提前期须向供应商确认。三角分布是为演示而选的简化，真实工期可能相关、偏态或受资源约束；在做正式承诺前，应由项目负责人结合历史数据、风险偏好与合同条款重新建模。 </p>`,37)])])}const g=e(i,[["render",d]]);export{q as __pageData,g as default};
