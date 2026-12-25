import{_ as n,o,c as a,a6 as r}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"FMEA 与 FTA：从失效模式到系统安全论证","description":"区分 FMEA 的归纳式风险表与 FTA 的演绎式故障树，用可复算的 S/O/D、RPN 排序、最小割集、Birnbaum 重要度与共因事件，说明风险优先级怎样转成可验证的安全论证。","frontmatter":{"title":"FMEA 与 FTA：从失效模式到系统安全论证","description":"区分 FMEA 的归纳式风险表与 FTA 的演绎式故障树，用可复算的 S/O/D、RPN 排序、最小割集、Birnbaum 重要度与共因事件，说明风险优先级怎样转成可验证的安全论证。","outline":[2,3]},"headers":[],"relativePath":"system/01-foundations/fmea-fta.md","filePath":"system/01-foundations/fmea-fta.md","lastUpdated":1798114082000}'),d={name:"system/01-foundations/fmea-fta.md"};function s(i,t,e,u,l,p){return o(),a("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">系统 · 01 系统工程基础 · 失效分析与安全论证</div><h1>FMEA 与 FTA：从失效模式到系统安全论证</h1><p class="doc-lead"> 评审会上两张 RPN 都是 135 的条目并排放着，一张改起来只要两周，另一张牵动采样、软件与驱动三条链路；如果只按 RPN 从高到低派活，资源很可能压在“好改但不关键”的那一项上。FMEA 自下而上把失效模式列全，FTA 自上而下问“顶事件要发生，最少需要哪几个基本事件同时成立”，两者回答的不是同一个问题。本页用一组可复算的充电过压保护算例，给出 RPN 的正确用法、最小割集与顶事件概率、重要度与共因修正，并把分析结果接到验证用例与安全论证上。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-FND-FMEA</span><span class="chip">维度：01 系统工程基础 / 失效模式、故障树与安全论证</span><span class="chip">对象：电源保护、控制器与含软硬件的安全相关子系统</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>FMEA 管的不是“重要度排序”，而是“有没有漏项”</strong>：它从部件失效模式出发，逼团队回答“失效了会怎样、怎么被发现、现有控制够不够”；RPN 只是把讨论结果压成一个排序数，不能代替严重度判断。</li><li><strong>FTA 的产物不是一张图，而是最小割集与可验证的假设</strong>：顶事件概率由基本事件概率与逻辑结构共同决定；不写清独立性与共因，概率就只是好看的小数。</li><li><strong>安全论证要的是“证据链”</strong>：每条高严重度失效模式都要能追到故障树里的基本事件、对应的验证用例、诊断覆盖与残余风险；只交一张 FMEA 表或一棵故障树，都不算闭环。</li></ul></div><h2 id="工程现场-两个-rpn-135-先改哪一个" tabindex="-1">工程现场：两个 RPN 135，先改哪一个 <a class="header-anchor" href="#工程现场-两个-rpn-135-先改哪一个" aria-label="Permalink to &quot;工程现场：两个 RPN 135，先改哪一个&quot;">​</a></h2><p>一款直流充电控制板的过压保护链路在样机阶段做失效分析。FMEA 表里出现两个并列第一的条目：过压比较器失效（S=9、O=3、D=5，RPN=135）和保护软件未进入关断（S=9、O=5、D=3，RPN=135）。两者的严重度、发生度、探测度刚好互换，按 RPN 排序完全同分。项目组第一反应是“两个都改”，但预算只够先做一条；有人主张先改比较器，因为它是纯硬件、改动小；也有人主张先补软件，因为现场软件失效率更高。</p><p>真正把讨论拉回工程的是故障树。把顶事件定为“输出过压且关断通路未动作”，逻辑关系写成“采样失效（A 或 B）与关断失效（C 或 D 或 E）同时发生”。此时 6 个最小割集全部是二阶，没有单点失效；但只要把 A、B 共用的 3.3 V 基准漂移作为共因事件 G 加进去，最小割集立刻变成 9 个，其中 3 个是含 G 的二阶割集，顶事件年概率从 0.509% 抬到 0.641%。这个变化在 FMEA 的 RPN 列里完全看不出来，因为 FMEA 逐行看失效模式，天然不擅长表达“两个看起来独立的失效其实共享同一个电源/基准”。</p><p>这就是 FMEA 与 FTA 的分工：FMEA 负责把候选失效模式找全，FTA 负责在给定逻辑下把“组合路径”算清。前者防漏，后者防误判。把两者接起来，才能回答“先改哪一条、改到什么程度、用什么试验证明改有效”。</p><h2 id="概念边界-归纳的-fmea-与演绎的-fta" tabindex="-1">概念边界：归纳的 FMEA 与演绎的 FTA <a class="header-anchor" href="#概念边界-归纳的-fmea-与演绎的-fta" aria-label="Permalink to &quot;概念边界：归纳的 FMEA 与演绎的 FTA&quot;">​</a></h2><p><strong>失效模式与影响分析（Failure Mode and Effects Analysis，FMEA）</strong> 是归纳法：输入是系统结构、功能与失效模式清单，逐项问“这个部件/功能会怎样失效，后果是什么，现有设计或探测手段能不能提前发现”。它输出的是一张“失效模式—影响—严重度—原因—频度—探测—措施—责任”的表；如果再做危害性分析（Criticality Analysis），就常与 FMECA 合称。FMEA 的价值在覆盖面和可追踪性，它的弱点是组合爆炸与共因：每个部件单独看都做了防护，组合起来却可能失效。</p><p><strong>故障树分析（Fault Tree Analysis，FTA）</strong> 是演绎法：从选定的顶事件出发，用与门、或门、表决门逐层向下分解，直到不需要再展开的基本事件。它输出最小割集、顶事件概率、结构重要度/概率重要度与关键路径；逻辑严格、便于做共因与敏感性，但它只能分析“你想到并画进树里的”顶事件与基本事件，覆盖面取决于分析者的经验。实际项目中通常先用 FMEA 找候选，再对高严重度项做 FTA 深挖。</p><div class="table-wrap"><table class="data"><caption>表 1 · 四种失效/安全分析方法的适用条件（条件：以电子电气与机电控制系统为对象；标准名称以 IEC/ISO 官方发布为准，本文不引用具体条款号）</caption><thead><tr><th>方法</th><th>推理方向</th><th>输入</th><th>主要输出</th><th>适用场景</th><th>主要盲区</th></tr></thead><tbody><tr><td>FMEA / FMECA</td><td>归纳（自下而上）</td><td>功能/部件清单、失效模式、S/O/D 评分、现有控制</td><td>失效模式表、RPN 或行动优先级、改进措施</td><td>设计评审、工艺 FMEA、找漏项与探测缺口</td><td>组合失效、共因、软硬件交互、顺序相关失效容易漏</td></tr><tr><td>FTA</td><td>演绎（自上而下）</td><td>顶事件定义、系统逻辑、基本事件概率与相关性</td><td>最小割集、顶事件概率、重要度、敏感度</td><td>高严重度顶事件、安全完整性、冗余有效性论证</td><td>依赖建模者经验；未入树的事件不覆盖；概率数据质量决定结论</td></tr><tr><td>FMEDA</td><td>归纳 + 定量</td><td>安全机制、诊断覆盖率、器件失效率与失效模式分布</td><td>安全失效/危险失效 FIT、单点/残余/潜伏失效指标</td><td>功能安全硬件指标（如 ISO 26262 硬件架构度量）</td><td>诊断覆盖率估计敏感；需与 FTA/DFA 交叉验证</td></tr><tr><td>可靠性预计</td><td>自下而上定量</td><td>器件 FIT、应力/温度、冗余结构</td><td>系统失效率、MTBF、RBD 指标</td><td>可用性、寿命与备件预算</td><td>不含逻辑失效、共因与软件；不能替代安全分析</td></tr></tbody></table></div><p>边界要讲清：RPN 的 S、O、D 都是 1 到 10 的序数刻度，不是可以任意做比例运算的连续量。S=9 与 S=3 差的是“严重度等级”，不是“严重 3 倍”；O 与 D 的评分更依赖团队共识、历史数据与探测手段。因此 RPN 可以用来做初筛与资源排序，但不能作为“风险可接受”的唯一判据。汽车行业在 AIAG &amp; VDA FMEA 手册中改用行动优先级（Action Priority，AP）来缓解 RPN 的误用，把严重度、发生度、探测度的组合映射到高/中/低行动优先级；具体映射表以手册为准，本文不复述表格。工程上更稳妥的做法是：<strong>高严重度先无条件评审，再用 RPN 或 AP 在组内排序，用 FTA 验证关键组合</strong>。</p><h2 id="fmea-量化-rpn-能排序-但不能替你拍板" tabindex="-1">FMEA 量化：RPN 能排序，但不能替你拍板 <a class="header-anchor" href="#fmea-量化-rpn-能排序-但不能替你拍板" aria-label="Permalink to &quot;FMEA 量化：RPN 能排序，但不能替你拍板&quot;">​</a></h2><p>先看一组最小可用的 FMEA 记录。表 2 的 S/O/D 是教学假设，不是实测数据；真实项目里 S 应由后果严重度决定，O 应由历史失效率或过程能力支撑，D 应由现有探测手段的有效性支撑。RPN 按 S×O×D 计算。</p><div class="table-wrap"><table class="data"><caption>表 2 · 充电过压保护链路的 FMEA 节选（条件：S/O/D 为评审假设的 1~10 序数；RPN=S×O×D；真实评分须由跨职能团队按现行 FMEA 手册达成共识）</caption><thead><tr><th>失效模式</th><th>S</th><th>O</th><th>D</th><th>RPN</th><th>评分依据与现有探测</th></tr></thead><tbody><tr><td>过压比较器失效（输出恒为“未过压”）</td><td>9</td><td>3</td><td>5</td><td>135</td><td>后果为输出过压；比较器老化/漂移有历史数据；仅靠上电自检，运行中无独立校验</td></tr><tr><td>保护软件未进入关断</td><td>9</td><td>5</td><td>3</td><td>135</td><td>软件分支遗漏或任务卡死；看门狗与日志可发现一部分；发生度高于比较器</td></tr><tr><td>电压采样分压电阻漂移/开路</td><td>8</td><td>4</td><td>4</td><td>128</td><td>采样偏低导致误判“未过压”；有 ADC 自检但不校验分压比</td></tr><tr><td>驱动关断通路开路</td><td>9</td><td>2</td><td>6</td><td>108</td><td>驱动级或功率管无法被拉低；只能靠输出侧电压监测间接发现</td></tr><tr><td>辅助电源掉电致采样失准</td><td>7</td><td>4</td><td>3</td><td>84</td><td>采样基准跌落后读数偏低；欠压复位可覆盖部分场景</td></tr><tr><td>主接触器粘连</td><td>9</td><td>2</td><td>4</td><td>72</td><td>停机后无法切断负载；粘连检测可覆盖，但触点磨损后发生度上升</td></tr></tbody></table></div><p>用脚本把 RPN 排序和“高严重度清单”一起输出，可以看到两个 135 并列第一。</p><pre><code># RPN 排序（节选，与 Demo 脚本第一段一致）
S, O, D = 9, 3, 5
RPN = S * O * D          # 135：序数相乘，只用于组内排序
print(f&quot;过压比较器失效: S={S} O={O} D={D} -&gt; RPN={RPN}&quot;)
# 判定规则示例（教学用）：
# 1) S&gt;=9：无论 RPN 多少，必须进入安全评审；
# 2) RPN&gt;=100：进入改进计划候选；
# 3) 同 RPN：先看 S，再看 O 与现有探测是否独立。
print(&quot;S&gt;=9 且 RPN&gt;=100 -&gt; 进入安全评审与改进候选&quot;)</code></pre><p>RPN 有三个常见陷阱。第一，<strong>同分不同风险</strong>：135 与 135 的构成不同，O=5 意味着更频繁地发生，D=3 意味着更容易漏掉，两者对应的改进动作完全不同。第二，<strong>乘积放大序数差异</strong>：把 S 从 9 改成 10（只差一个等级），RPN 会涨 11%；但把 D 从 3 改成 4，也会涨 33%。这种“乘法”会诱导团队去改评分而不是改设计。第三，<strong>只盯 RPN 阈值</strong>：设一个“RPN 大于 100 才改”的门槛，会把 S=9、O=2、D=4（RPN=72）的接触器粘连挡在门外，而它一旦发生就是安全事件。</p><p>因此，本文的用法是：<strong>S≥9 的条目全部进入安全评审；RPN 用于在安全评审内部排序；对排在前面的条目做 FTA，看它在故障树里的位置与共因暴露；最后用验证用例验证“防护是否真的有效”。</strong> 这也正是 FTA 要接上的地方。</p><h2 id="fta-量化-最小割集、顶事件概率与重要度" tabindex="-1">FTA 量化：最小割集、顶事件概率与重要度 <a class="header-anchor" href="#fta-量化-最小割集、顶事件概率与重要度" aria-label="Permalink to &quot;FTA 量化：最小割集、顶事件概率与重要度&quot;">​</a></h2><p>把顶事件定义为“输出过压且关断通路未动作”。用字母表示基本事件：</p><ul><li>A：电压采样分压电阻漂移/开路，年失效概率假设 0.020；</li><li>B：ADC 基准漂移导致采样偏低，年失效概率假设 0.010；</li><li>C：过压比较器失效，年失效概率假设 0.050；</li><li>D：驱动关断通路失效，年失效概率假设 0.030；</li><li>E：保护软件未进入关断，年失效概率假设 0.100；</li><li>G（后加）：3.3 V 基准/供电漂移同时影响 A、B 的共因事件，年失效概率假设 0.008。</li></ul><p>顶事件的逻辑为：T =（A 或 B 或 G）与（C 或 D 或 E）。先不考虑 G，T =（A 或 B）与（C 或 D 或 E）。</p><p><strong>最小割集</strong>是“使顶事件发生的最小基本事件集合”：少一个事件顶事件就不发生。对上式，最小割集就是 {A,C}、{A,D}、{A,E}、{B,C}、{B,D}、{B,E}，共 6 个，全部为二阶。最小割集告诉我们：没有单点失效，但任何一条“采样失效路径”配上任何一条“关断失效路径”都会触发顶事件。<strong>共因</strong>的暴露也正来自这里：A 与 B 名义上独立，若二者共用同一个 3.3 V 基准，则基准漂移会同时推动 A、B，G 就是一条新的“采样失效”路径，最小割集变成 9 个。</p><p><strong>顶事件概率</strong>在基本事件相互独立的假设下，可以直接对 5 个二值事件穷举 2^5 个状态，也可以按逻辑分解手算：P(T) = P(A∪B) × P(C∪D∪E) = [1−(1−0.02)(1−0.01)] × [1−(1−0.05)(1−0.03)(1−0.10)] = 0.0298 × 0.17065 = 0.005085，即约 0.509%/年。这个例子也说明：<strong>顶事件概率不是“所有割集概率之和”</strong>，因为割集之间共享基本事件；简单相加会重复计数，穷举或用容斥/BDD 才准确。</p><p><strong>重要度</strong>回答的是“哪个基本事件对顶事件的边际影响最大”。Birnbaum 重要度定义为 I_i = P(T | i=1) − P(T | i=0)。在独立假设下，A 的 Birnbaum 重要度为 0.16894，B 为 0.16724，E 为 0.02746，C 为 0.02602，D 为 0.02548。注意 A、B 的单位是“概率差”，而不是“概率比”；重要度大只说明该事件在逻辑上更接近顶事件，不说明“改它的性价比最高”。所以还要看灵敏度：把单个事件的失效概率减半，顶事件概率的降幅分别是 A 33.2%、B 16.4%、C 12.8%、D 7.5%、E 27.0%。A 与 E 是两个最值得先动的杠杆，但它们对应的工程动作完全不同：A 要靠分压比自检/双通道采样，E 要靠软件保护路径的独立性与看门狗。</p><h2 id="可运行-demo-从-fmea-表到-fta-最小割集与顶事件概率" tabindex="-1">可运行 Demo：从 FMEA 表到 FTA 最小割集与顶事件概率 <a class="header-anchor" href="#可运行-demo-从-fmea-表到-fta-最小割集与顶事件概率" aria-label="Permalink to &quot;可运行 Demo：从 FMEA 表到 FTA 最小割集与顶事件概率&quot;">​</a></h2><p>下面的脚本把 FMEA 排序、最小割集穷举、顶事件概率、Birnbaum 重要度、灵敏度与共因修正串在一起。运行环境为 Python 3（仅用标准库），把脚本保存为 <code>fmea_fta.py</code>，执行 <code>python fmea_fta.py</code>。所有概率、评分都是教学假设，用来演示方法；真实项目应替换为故障率数据、试验数据与团队评分。</p><pre><code># fmea_fta.py -- FMEA 的 RPN 排序与 FTA 的最小割集/顶事件概率（构造算例）
from itertools import combinations

# 一、FMEA：S/O/D 均取 1~10，RPN = S*O*D。评分是教学假设，真实项目须跨职能团队共识。
fmea = [
    (&quot;电压采样分压电阻漂移&quot;, 8, 4, 4),
    (&quot;过压比较器失效&quot;, 9, 3, 5),
    (&quot;驱动关断通路开路&quot;, 9, 2, 6),
    (&quot;保护软件未进入关断&quot;, 9, 5, 3),
    (&quot;主接触器粘连&quot;, 9, 2, 4),
    (&quot;辅助电源掉电致采样失准&quot;, 7, 4, 3),
]
rows = sorted(((n, s, o, d, s * o * d) for n, s, o, d in fmea), key=lambda r: r[4], reverse=True)
print(&quot;一、FMEA：按 RPN 降序（S 严重度 / O 频度 / D 探测度）&quot;)
print(f&quot;{&#39;失效模式&#39;:&lt;22}{&#39;S&#39;:&gt;3}{&#39;O&#39;:&gt;3}{&#39;D&#39;:&gt;3}{&#39;RPN&#39;:&gt;6}&quot;)
for n, s, o, d, rpn in rows:
    print(f&quot;{n:&lt;22}{s:&gt;3}{o:&gt;3}{d:&gt;3}{rpn:&gt;6}&quot;)
print(&quot;RPN&gt;=100 的条目数：&quot;, sum(1 for r in rows if r[4] &gt;= 100))
print(&quot;S&gt;=9 的条目数：&quot;, sum(1 for r in rows if r[1] &gt;= 9), &quot;（RPN 相同不代表风险相同）&quot;)

# 二、FTA：顶事件 T =（采样失效）AND（关断通路失效）
# A 分压电阻漂移  B ADC 基准漂移  C 过压比较器失效  D 驱动关断通路失效  E 保护软件未关断
p = {&quot;A&quot;: 0.020, &quot;B&quot;: 0.010, &quot;C&quot;: 0.050, &quot;D&quot;: 0.030, &quot;E&quot;: 0.100}
names = list(p)


def top(assign):
    return (assign[&quot;A&quot;] or assign[&quot;B&quot;]) and (assign[&quot;C&quot;] or assign[&quot;D&quot;] or assign[&quot;E&quot;])


def prob(assign):
    q = 1.0
    for n in names:
        q *= p[n] if assign[n] else (1 - p[n])
    return q


def exact_prob():
    total = 0.0
    for bits in range(1 &lt;&lt; len(names)):
        assign = {n: bool((bits &gt;&gt; i) &amp; 1) for i, n in enumerate(names)}
        if top(assign):
            total += prob(assign)
    return total


def minimal_cut_sets():
    cuts = []
    for k in range(1, len(names) + 1):
        for c in combinations(names, k):
            cut = frozenset(c)
            a = {n: (n in cut) for n in names}
            if not top(a):
                continue
            if any(top({n: (n in sub) for n in names}) for sub in (cut - {x} for x in cut)):
                continue
            cuts.append(cut)
    return cuts


cuts = minimal_cut_sets()
print(&quot;\\n二、FTA 最小割集（穷举 2^5 个状态并做极小性检验）&quot;)
for c in cuts:
    print(&quot;  {&quot; + &quot;, &quot;.join(sorted(c)) + &quot;}&quot;)
print(f&quot;最小割集共 {len(cuts)} 个；最小阶数 = {min(len(c) for c in cuts)}&quot;)

p_top = exact_prob()
print(f&quot;\\n三、顶事件概率（独立二值假设）：P(T) = {p_top:.6f} = {p_top*100:.3f}% / 年&quot;)
print(f&quot;    手算核对：P(A∪B)*P(C∪D∪E) = {(1-(1-p[&#39;A&#39;])*(1-p[&#39;B&#39;])):.4f} * &quot;
      f&quot;{(1-(1-p[&#39;C&#39;])*(1-p[&#39;D&#39;])*(1-p[&#39;E&#39;])):.5f} = {p_top:.6f}&quot;)

# 四、Birnbaum 重要度 = P(T|i=1) - P(T|i=0)，对其它事件做条件枚举
print(&quot;\\n四、Birnbaum 重要度 = P(T|i=1) - P(T|i=0)&quot;)
for n in names:
    others = [m for m in names if m != n]
    s1 = s0 = 0.0
    for bits in range(1 &lt;&lt; len(others)):
        base = {m: bool((bits &gt;&gt; i) &amp; 1) for i, m in enumerate(others)}
        for force in (True, False):
            assign = dict(base)
            assign[n] = force
            q = 1.0
            for m in others:
                q *= p[m] if assign[m] else (1 - p[m])
            if top(assign):
                if force:
                    s1 += q
                else:
                    s0 += q
    print(f&quot;  {n}: {s1 - s0:.5f}&quot;)
print(&quot;  说明：重要度只回答“关掉哪个事件能最快缩小概率”，不等于“改造性价比”。&quot;)

print(&quot;\\n五、灵敏度：把单个事件的年失效概率降为原来的 50%&quot;)
base = exact_prob()
for n in names:
    old = p[n]
    p[n] = old * 0.5
    new = exact_prob()
    p[n] = old
    print(f&quot;  降 {n} {old:.3f}-&gt;{old*0.5:.3f}: P(T) {base*100:.3f}% -&gt; {new*100:.3f}% &quot;
          f&quot;（相对降幅 {(1-new/base)*100:.1f}%）&quot;)

print(&quot;\\n六、共因事件 G：3.3 V 基准/供电漂移同时影响 A、B（p=0.008）&quot;)
p[&quot;G&quot;] = 0.008
names.append(&quot;G&quot;)


def top(assign):
    return (assign[&quot;A&quot;] or assign[&quot;B&quot;] or assign[&quot;G&quot;]) and (
        assign[&quot;C&quot;] or assign[&quot;D&quot;] or assign[&quot;E&quot;])


def prob(assign):
    q = 1.0
    for n in names:
        q *= p[n] if assign[n] else (1 - p[n])
    return q


p_cc = exact_prob()
print(f&quot;  含共因的 P(T) = {p_cc*100:.3f}% / 年（不含共因 {base*100:.3f}%，上升 {(p_cc/base-1)*100:.1f}%）&quot;)
cuts2 = minimal_cut_sets()
print(&quot;  最小割集数：&quot;, len(cuts2), &quot;；其中含 G 的：&quot;,
      sum(1 for c in cuts2 if &quot;G&quot; in c))
for c in cuts2:
    if &quot;G&quot; in c:
        print(&quot;   &quot;, &quot;{&quot; + &quot;, &quot;.join(sorted(c)) + &quot;}&quot;)</code></pre><p>在本机用 Python 3.12 运行，输出如下（节选完整结构；数值由脚本直接打印）：</p><pre><code>一、FMEA：按 RPN 降序（S 严重度 / O 频度 / D 探测度）
失效模式                    S  O  D   RPN
过压比较器失效                 9  3  5   135
保护软件未进入关断               9  5  3   135
电压采样分压电阻漂移              8  4  4   128
驱动关断通路开路                9  2  6   108
辅助电源掉电致采样失准             7  4  3    84
主接触器粘连                  9  2  4    72
RPN&gt;=100 的条目数： 4
S&gt;=9 的条目数： 4 （RPN 相同不代表风险相同）

二、FTA 最小割集（穷举 2^5 个状态并做极小性检验）
  {A, C}
  {A, D}
  {A, E}
  {B, C}
  {B, D}
  {B, E}
最小割集共 6 个；最小阶数 = 2

三、顶事件概率（独立二值假设）：P(T) = 0.005085 = 0.509% / 年
    手算核对：P(A∪B)*P(C∪D∪E) = 0.0298 * 0.17065 = 0.005085

四、Birnbaum 重要度 = P(T|i=1) - P(T|i=0)
  A: 0.16894
  B: 0.16724
  C: 0.02602
  D: 0.02548
  E: 0.02746
  说明：重要度只回答“关掉哪个事件能最快缩小概率”，不等于“改造性价比”。

五、灵敏度：把单个事件的年失效概率降为原来的 50%
  降 A 0.020-&gt;0.010: P(T) 0.509% -&gt; 0.340% （相对降幅 33.2%）
  降 B 0.010-&gt;0.005: P(T) 0.509% -&gt; 0.425% （相对降幅 16.4%）
  降 C 0.050-&gt;0.025: P(T) 0.509% -&gt; 0.443% （相对降幅 12.8%）
  降 D 0.030-&gt;0.015: P(T) 0.509% -&gt; 0.470% （相对降幅 7.5%）
  降 E 0.100-&gt;0.050: P(T) 0.509% -&gt; 0.371% （相对降幅 27.0%）

六、共因事件 G：3.3 V 基准/供电漂移同时影响 A、B（p=0.008）
  含共因的 P(T) = 0.641% / 年（不含共因 0.509%，上升 26.0%）
  最小割集数： 9 ；其中含 G 的： 3
    {C, G}
    {D, G}
    {E, G}</code></pre><p>怎么读这组结果？第一，“最小割集共 6 个、最小阶数 2”说明在名义独立模型下没有单点失效，但任意一对“采样×关断”都会触发，工程含义是：<strong>单靠给比较器加冗余不够，采样链路与关断链路要同时有独立性</strong>。第二，A 的灵敏度 33.2% 高于 E 的 27.0%，但 A 的灵敏度里有很大一部分来自“采样失效概率”这个入口本身；把 A 的概率减半，相当于给采样通道加了自检或冗余。第三，共因 G 只有 0.008 的年概率，却让顶事件概率涨了 26%，因为它把原本需要 A、B 同时失效才成立的路径变成了“G 单独失效即可推动采样失效”。如果把 A、B 的供电与基准完全分开，G 的概率会显著下降；如果分不开，G 就是安全论证里必须承认的残余风险。</p><p>把脚本里 <code>p</code> 的数值换成你的项目数据，就能立刻复算。比如把 E 从 0.100 改成 0.030（假设软件保护路径增加了独立看门狗与自检），顶事件概率会降到约 0.361%；把 A 从 0.020 改成 0.005，则降到约 0.315%。这两个数可以拿到设计评审上，用来比较“改软件”与“改采样硬件”的边际收益，但要注意它们只对当前逻辑与独立性假设成立。</p><h2 id="失效反例-漏掉共因-六个割集变成九个" tabindex="-1">失效反例：漏掉共因，六个割集变成九个 <a class="header-anchor" href="#失效反例-漏掉共因-六个割集变成九个" aria-label="Permalink to &quot;失效反例：漏掉共因，六个割集变成九个&quot;">​</a></h2><p><strong>现象</strong>：FMEA 评审认为“采样分压电阻（A）与 ADC 基准（B）是两条独立原因，任一失效才影响采样；关断链路有比较器、驱动、软件三重防护”，因此判定“没有单点失效，顶事件概率 0.509%/年，满足目标”。样机在高温老化台上连续运行 72 小时，出现一次输出过压未及时关断；拆机后分压电阻与 ADC 基准都未见明显损坏，但 3.3 V 基准源的负载调整率在高温下变差，导致采样读数整体偏低，同时比较器阈值也随基准偏移。</p><p><strong>根因</strong>：A 与 B 共享同一颗 3.3 V 基准（或同一路供电），名义上的两条独立路径在共因下退化为一条；FMEA 逐行分析时，A 与 B 的“原因”栏都写了“基准漂移”，但没有把它提升为独立失效模式，也没有在 RPN 表里体现共因对系统概率的放大。FTA 如果只画 A、B 两个独立基本事件，同样会漏掉这条路径。</p><p><strong>验证</strong>：在故障树里加入共因事件 G（p=0.008），最小割集从 6 个增到 9 个，出现 {C,G}、{D,G}、{E,G} 三条二阶割集；顶事件概率从 0.509% 升到 0.641%，上升 26%。进一步做共因的“暴露试验”：把 3.3 V 基准单独拉偏（例如 −3%）并升高温度，观察采样读数与比较器阈值是否同向漂移；如果同向漂移，说明 G 的假设成立，必须把 A、B 改为独立基准/独立供电，或者在软件里增加“分压比自检”把 G 转化为可探测失效。</p><p><strong>对策</strong>：第一，在 FMEA 中增加“共因失效”检查项：同一电源、同一基准、同一时钟、同一地回流、同一连接器、同一软件任务、同一温度点的器件是否被当成独立事件。第二，在 FTA 中为共因建显式基本事件（而不是把 β 因子藏在概率里），并在最小割集里保留含 G 的路径，便于评审看到“二阶但共因”的风险。第三，对高严重度项做诊断覆盖评估：比较器自检、分压比自检、ADC 基准回读、软件看门狗；每项都要有对应的验证用例与失效注入方法（见 <a href="/system/05-verification/fault-injection-test.html">故障注入与异常验证</a>）。第四，把“残余风险”写进安全论证：如果共因无法完全消除，给出可接受的概率上限、监测措施与运行限制，而不是用一句“已加冗余”带过。</p><h2 id="让分析变成证据-从失效模式到验证用例" tabindex="-1">让分析变成证据：从失效模式到验证用例 <a class="header-anchor" href="#让分析变成证据-从失效模式到验证用例" aria-label="Permalink to &quot;让分析变成证据：从失效模式到验证用例&quot;">​</a></h2><p>FMEA 和 FTA 如果只停在文档里，就只是评审材料。要让它们变成安全论证，需要做三件事：<strong>编号可追踪、假设可验证、覆盖可量化</strong>。</p><p>第一，给每个失效模式与基本事件唯一编号，并在验证计划里建立映射：FMEA 行 → FTA 基本事件 → 验证用例 → 判据 → 结果。表 3 给出一个最小映射模板。第二，区分“名义独立”与“实际独立”：凡是共享电源、基准、时钟、通信总线、软件任务或结构件的路径，都要在 FTA 里显式建共因事件，或者在 FMEDA 里用诊断覆盖率与共因因子修正；不能只在 FMEA 的“备注”里写一句“注意共因”。第三，把诊断覆盖率变成可测试的量：对每一条安全机制，设计故障注入用例（拉偏基准、断开分压电阻、卡死软件任务、堵塞通信、翻转配置位），测“从故障注入到进入安全状态”的时间与可探测率；诊断覆盖率的估算值必须有试验证据支撑，否则只是纸面数字。</p><div class="table-wrap"><table class="data"><caption>表 3 · 从失效模式到验证证据的映射模板（条件：适用于含软硬件的安全相关子系统；具体 ASIL/SIL 目标与诊断覆盖率要求以适用功能安全标准与项目安全计划为准）</caption><thead><tr><th>FMEA 失效模式</th><th>FTA 基本事件</th><th>安全机制/诊断</th><th>验证方式</th><th>证据与判据</th></tr></thead><tbody><tr><td>分压电阻漂移/开路</td><td>A</td><td>分压比自检、双通道采样比对</td><td>注入 −5% 采样偏差与开路，记录自检响应</td><td>自检在 N 个周期内报错；误报率低于约定上限</td></tr><tr><td>ADC 基准漂移</td><td>B/G</td><td>基准回读、独立参考比对</td><td>拉偏基准并叠加高温，测采样误差与告警</td><td>采样误差超阈值前触发降功率/关断</td></tr><tr><td>比较器失效</td><td>C</td><td>上电自检、周期性注入测试脉冲</td><td>比较器输出卡死为“未过压”，观察保护动作</td><td>测试脉冲可发现卡死；响应时间满足安全目标</td></tr><tr><td>驱动关断通路失效</td><td>D</td><td>输出侧独立电压监测、驱动回读</td><td>断开驱动或短接功率管控制端</td><td>输出侧监测触发二级关断/熔断</td></tr><tr><td>保护软件未关断</td><td>E</td><td>看门狗、任务心跳、独立硬件比较器</td><td>卡死任务、屏蔽软件分支</td><td>硬件比较器仍能关断；看门狗复位可记录</td></tr><tr><td>主接触器粘连</td><td>—（不在本树）</td><td>粘连检测、预充/放电回路</td><td>触点短接并触发停机</td><td>检测到输出侧残压并禁止再次上电</td></tr></tbody></table></div><p>注意表 3 最后一行：主接触器粘连在 FMEA 里有，但在本文的故障树里没有对应基本事件，因为顶事件只定义到“输出过压且关断通路未动作”。这不是说它不重要，而是提醒：<strong>不同顶事件需要不同故障树</strong>；如果要做整机安全论证，应该为“停机后无法切断输出”“充电中意外断电”等分别建树，或者把顶事件扩展为“危险能量未被切断”，再决定哪些 FMEA 条目入树。把不同顶事件的树混在一起，会让概率口径与割集含义都变得模糊。</p><p>安全论证的呈现也要讲人话。评审页上不要只放一棵密密麻麻的树，而应放三张东西：第一张是顶事件与安全目标（例如“输出过压时应在多少毫秒内进入安全状态”），第二张是最小割集表与共因标注，第三张是“失效模式—诊断—验证—残余风险”的闭环表。任何“已满足”结论都要带条件：在什么假设下、什么诊断覆盖率下、什么样本与试验条件下成立；任何“未满足”项都要有临时措施（降额、限制使用、增加监测）与关闭计划，而不是留一句“后续优化”。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>确认分析对象与顶事件：FMEA 覆盖的功能/部件边界是什么，FTA 的顶事件是否唯一、可度量、与安全目标对齐；不同顶事件是否分别建树。</li><li>确认 FMEA 评分依据：S/O/D 是否有跨职能共识与数据支撑；S≥9 的条目是否无条件进入安全评审，而不是被 RPN 阈值过滤。</li><li>确认 RPN 用法：是否只用于组内排序；是否识别了同分不同构成；是否避免用“改评分”代替“改设计”。</li><li>确认 FTA 逻辑：与门/或门/表决门是否符合系统实际；是否对基本事件做了独立性与互斥性检查。</li><li>确认最小割集：是否覆盖一阶、二阶与共因路径；含共因的割集是否在评审中单列；是否计算了最小阶数。</li><li>确认概率假设：基本事件概率来源、时间口径（年/任务）、独立性假设、共因模型；是否对“所有割集概率相加”的错误做了规避。</li><li>确认重要度与灵敏度：是否只用 Birnbaum 重要度排序，还是同时看了“概率减半”的边际收益与改造成本。</li><li>确认诊断与验证：每条安全机制是否有注入用例、判据、响应时间与误报率；诊断覆盖率是否有试验证据而非估计值。</li><li>确认残余风险：无法消除的共因/单点是否有监测、降额、使用限制与安全目标对齐的说明。</li><li>确认变更闭环：设计、软件、供应商或工艺变更后，FMEA/FTA 是否重新评估并更新验证计划。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜IEC 60812:2018 <em>Failure modes and effects analysis (FMEA and FMECA)</em></strong>：FMEA/FMECA 的目的、流程、评分与结果应用；本文的“归纳式、找漏项与探测缺口”定位与该标准一致，具体评分量表与模板以标准文本为准。</li><li><strong>A｜IEC 61025:2006 <em>Fault tree analysis (FTA)</em></strong>：故障树符号、建树步骤、定性与定量分析（最小割集、顶事件概率）；本文的最小割集与重要度定义沿用其通用口径。</li><li><strong>A｜ISO 26262-5:2018 与 ISO 26262-9:2018（版本以 ISO 官方最新发布为准）</strong>：道路车辆功能安全的硬件级开发与 ASIL 导向分析，涉及 FMEDA、诊断覆盖率、共因/级联失效分析；本文未引用具体条款号或 ASIL 表格，实际项目须按适用版本执行。</li><li><strong>B｜AIAG &amp; VDA <em>FMEA Handbook</em>（2019 年第 1 版，版本以官方发布为准）</strong>：行动优先级（AP）与七步法 FMEA 的行业实践；本文只说明 AP 相对 RPN 的改进方向，未复述其映射表。</li><li><strong>C｜MIL-STD-1629A <em>Procedures for Performing a Failure Mode, Effects and Criticality Analysis</em>（1980，历史文件）</strong>：FMECA 的经典流程与危害性矩阵来源之一，适合作为方法史与评分口径的参考；新项目不应直接套用其数据库。</li><li><strong>C｜可靠性工程与系统安全教材中关于割集、Birnbaum 重要度、共因（β 因子）与故障树定量的通用推导</strong>：本文公式与算例为通用方法的再计算，未引用具体教材页码或题名。</li><li><strong>D｜本文算例与工程经验</strong>：FMEA 评分、基本事件概率、共因概率 0.008、灵敏度与“充电过压保护”场景均为构造算例，用于演示方法，不代表任何真实产品数据或失效率承诺；工程结论以项目实测、故障率数据与安全评审为准。</li></ul><p>以上来源检索与核对截至 2026-12；标准条款号、版本、评分表与认证要求可能更新，实际设计、认证与安全论证请以官方最新发布文档和认证机构要求为准。</p>`,48)])])}const c=n(d,[["render",s]]);export{q as __pageData,c as default};
