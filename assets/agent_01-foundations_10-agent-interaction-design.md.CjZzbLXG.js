import{_ as n,o,c as a,a6 as r}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"Agent 交互设计：等待、进度、解释与信任校准","description":"Agent 的体验不是一层皮肤，而是控制回路的一部分。本文讨论等待与进度、状态可见性、解释层级、撤销与纠错、置信度文案与信任校准，附可运行的 ECE 校准 Demo 与失效反例，给出可直接用于评审的界面清单。","frontmatter":{"title":"Agent 交互设计：等待、进度、解释与信任校准","description":"Agent 的体验不是一层皮肤，而是控制回路的一部分。本文讨论等待与进度、状态可见性、解释层级、撤销与纠错、置信度文案与信任校准，附可运行的 ECE 校准 Demo 与失效反例，给出可直接用于评审的界面清单。","outline":[2,3]},"headers":[],"relativePath":"agent/01-foundations/10-agent-interaction-design.md","filePath":"agent/01-foundations/10-agent-interaction-design.md","lastUpdated":1798321525000}'),e={name:"agent/01-foundations/10-agent-interaction-design.md"};function i(s,t,d,l,c,g){return o(),a("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">Agent · 01 Agent 基础 · 交互与信任</div><h1>Agent 交互设计：等待、进度、解释与信任校准</h1><p class="doc-lead"> Agent 跑在服务端，用户看到的却只是界面上的一句话、一个转圈和一条“已完成”。等待是否诚实、进度是否可信、解释是否足够、语气是否匹配真实准确率，决定了用户是适当依赖还是盲目相信。本文把界面当作控制回路的一部分，给出状态机、解释层级、置信度文案与可运行的校准 Demo，并附失效反例与评审清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-FND-10</span><span class="chip">维度：01 · Agent 基础</span><span class="chip tone-brand">对象：Agent 产品设计 / 前端与评测</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>界面是控制回路的一部分</strong>：用户看到的不是“模型的思考”，而是系统愿意承担的责任边界。</li><li><strong>诚实比流畅重要</strong>：假进度条、含糊的“处理中”、未经验证的“已完成”，都会把不确定性推给用户。</li><li><strong>信任要校准，不是越高越好</strong>：该自动时敢自动，该确认时要求确认，该交给人时明确交给人。</li></ul></div><h2 id="一、界面是控制回路的一部分" tabindex="-1">一、界面是控制回路的一部分 <a class="header-anchor" href="#一、界面是控制回路的一部分" aria-label="Permalink to &quot;一、界面是控制回路的一部分&quot;">​</a></h2><p>Agent 的自主性越强，界面承担的职责越重。传统软件里，用户点一个按钮，系统执行确定动作；Agent 里，用户交出一部分判断权，换来时间与认知负担的节省。这份让渡要成立，界面必须持续回答三个问题：<strong>它在做什么？还要多久？我该信到什么程度、能不能撤回？</strong> 回答不了，用户就会在“什么都问”和“什么都不管”之间摆动。</p><p>人因研究把这种状态分为过度信任与信任不足：前者是自动化偏差，用户不再核对；后者是弃用，用户宁可不使用。真正合适的状态是<strong>适当依赖</strong>（appropriate reliance）：系统在它能做好的地方被使用，在它不可靠的地方被人接管。交互设计的目标不是让用户觉得 Agent“很聪明”，而是让用户的依赖程度与系统真实准确率匹配。</p><p>这也是为什么交互不能留到最后：状态、进度、证据、错误文案都会反过来要求后端暴露步骤 ID、工具结果、校验状态、置信度与撤销令牌。界面空白往往对应可观测性缺口。</p><h2 id="二、等待与进度-把不确定变成可预期" tabindex="-1">二、等待与进度：把不确定变成可预期 <a class="header-anchor" href="#二、等待与进度-把不确定变成可预期" aria-label="Permalink to &quot;二、等待与进度：把不确定变成可预期&quot;">​</a></h2><p>人对等待的感知有三个阈值：约 0.1 秒内响应像是“即时”，1 秒内不会打断思路，10 秒后注意力开始转移。Agent 任务常跨越整段区间，第一原则是<strong>尽快给出可验证的反馈</strong>：哪怕模型还没返回，也应先确认“已收到、正在查订单”，而不是长时间空白。</p><p>第二原则是<strong>用阶段代替百分比</strong>。真实进度通常不可知，硬算“67%”只会制造假精确。更可靠的是展示阶段与已完成的事实：“已读取工单”“正在核对政策（第 3 步）”“下一步需要你确认”。若有确定性队列，可显示“前面还有 4 个任务”，但要注明这是排位而非时长承诺。</p><p>第三原则是<strong>让等待可离开、可找回</strong>。超过约 30 秒的任务应允许转入后台，完成后通知；离开页面不丢状态。需要用户决策时明确阻塞点：“等待你确认退款”，而非笼统的“处理中”。任务可能超预期时，给出时长范围与下一次更新的时间点，而不是无限转圈。</p><pre><code>等待：已读取工单，正在查询订单（第 2 步，共 5 步）
进展：订单已核对，下一步检索退款政策
阻塞：等你确认是否退款到原卡（预计执行后 3 秒内可撤销）
完成：已创建回调 C-2048，可在“我的操作”中撤销
失败：已读取工单并核对订单；退款未执行。可重试一次或转人工</code></pre><p>四句话都只陈述已发生的事实，并给出下一步可行动信息；这比“AI 正在努力思考”更能降低焦虑，也便于失败时让用户知道系统做过什么。</p><h2 id="三、状态机-每个界面状态都要回答一个问题" tabindex="-1">三、状态机：每个界面状态都要回答一个问题 <a class="header-anchor" href="#三、状态机-每个界面状态都要回答一个问题" aria-label="Permalink to &quot;三、状态机：每个界面状态都要回答一个问题&quot;">​</a></h2><p>很多 Agent 界面只有“加载中”和“完成”，排队、调工具、等审批、部分成功都被压成一个转圈。把状态拆开，用户才知道该等、该看、还是该动手。</p><div class="table-wrap"><table class="data"><caption>表 1 · Agent 界面的七个关键状态及其信息义务</caption><thead><tr><th>状态</th><th>用户最担心什么</th><th>界面必须回答</th><th>常见反模式</th></tr></thead><tbody><tr><td>接收 / 排队</td><td>是不是没提交成功</td><td>是否收到、排在第几、能否取消</td><td>按钮变灰后无任何文字</td></tr><tr><td>思考 / 规划</td><td>它到底在干什么</td><td>当前目标、已知道什么、还缺什么</td><td>“AI 正在深度思考”无限转圈</td></tr><tr><td>调用工具</td><td>会不会改错数据或发错消息</td><td>读了什么、写了什么、结果成功与否</td><td>只显示“处理中”，不显示动作</td></tr><tr><td>等待审批</td><td>卡住了还是等我</td><td>需要我决定什么、影响范围、超时怎么办</td><td>审批入口藏在通知里，逾期直接失败</td></tr><tr><td>后台执行</td><td>关掉页面就白做了</td><td>是否仍在运行、回来在哪看、何时通知</td><td>离开即丢状态，无完成通知</td></tr><tr><td>部分成功</td><td>到底成了哪些</td><td>成功清单、失败清单、可重试项</td><td>一句“部分失败”后整单重来</td></tr><tr><td>完成 / 失败 / 取消</td><td>还能不能改、有没有副作用</td><td>结果与证据、撤销窗口、下一步</td><td>把工具失败写成“已完成”</td></tr></tbody></table></div><p>其中“部分成功”最易被忽略。批量退款 10 笔、成功 7 笔失败 3 笔，若只说“任务失败”，用户不知道钱动没动，也不知重试哪几笔。正确呈现必须带明细：成功流水号、失败原因、只重试失败项的按钮。凡有副作用的操作，“结果”都应是逐项可核对的列表。</p><h2 id="四、解释不是思维链倾倒" tabindex="-1">四、解释不是思维链倾倒 <a class="header-anchor" href="#四、解释不是思维链倾倒" aria-label="Permalink to &quot;四、解释不是思维链倾倒&quot;">​</a></h2><p>用户问“为什么”，通常想知道：依据是什么、结论怎么来的、现在能做什么。把原始思维链整段贴出来，既冗长又可能暴露内部推理，也替代不了可核对的证据。解释应按层级披露。</p><div class="table-wrap"><table class="data"><caption>表 2 · 解释的四个层级：默认展示结论与依据，按需展开过程</caption><thead><tr><th>层级</th><th>回答什么</th><th>典型内容</th><th>适用场景</th></tr></thead><tbody><tr><td>L0 结论</td><td>做了什么判断</td><td>一句话结论、状态、下一步</td><td>所有场景默认显示</td></tr><tr><td>L1 依据</td><td>凭什么</td><td>引用的政策条款、订单字段、来源链接</td><td>建议、诊断、带事实的结论</td></tr><tr><td>L2 轨迹</td><td>做了哪些动作</td><td>工具名、入参摘要、返回状态、时间戳</td><td>写入、外发、跨系统操作；审计与纠错</td></tr><tr><td>L3 推理</td><td>如何权衡</td><td>假设、备选方案、未采纳原因（可为摘要）</td><td>复杂规划、人工复核、疑难升级</td></tr></tbody></table></div><p>设计要避免两个极端：“黑箱到底”只给结论不给证据，用户只能盲信或不用；“日志直接上屏”把所有调用与思考倒给用户，噪声淹没重点。更实用的默认是 L0 加可展开的 L1，涉及写入时强制展示 L2；L3 给复核人员或“查看推理摘要”，并声明它是摘要而非逐字记录。</p><p>解释还要<strong>与动作对齐</strong>。若说“已按最新政策处理”，L1 必须指向政策版本与生效日期；说“参考了历史订单”，就要给出具体订单号。没有可核对物的解释只是更长的说辞。对不确定性，应具体说“缺少订单号，无法确认归属”。</p><h2 id="五、信任校准-把-我觉得-换成可验证的频率" tabindex="-1">五、信任校准：把“我觉得”换成可验证的频率 <a class="header-anchor" href="#五、信任校准-把-我觉得-换成可验证的频率" aria-label="Permalink to &quot;五、信任校准：把“我觉得”换成可验证的频率&quot;">​</a></h2><p>界面上的置信表达必须与真实正确率对齐。校准（calibration）衡量的是：当系统说“我有 70% 把握”时，这类判断是否真的有约 70% 正确。若系统在“高置信”桶里只有 55% 正确，那么再礼貌的措辞也是在制造过度信任。常用的汇总指标是期望校准误差（ECE）：按置信度分桶，计算每桶实际正确率与平均置信度之差的加权平均。</p><p>但校准本身不等于有用。一个系统若永远只说“五五开”，ECE 可以很低，却无法帮助任何决策。因此还要看<strong>分辨力</strong>：不同置信桶是否对应不同的实际正确率，界面是否据此给出不同的动作策略。对 Agent 而言，这比展示一个漂亮的百分比更重要——分桶后决定“自动执行 / 确认后执行 / 仅给草案 / 先澄清”，才是置信度真正落地的地方。</p><p>需要注意样本量。每个桶低于 30 条时，单次波动足以让正确率跳动十几个百分点；一个“90% 正确”的桶可能只是 9 条里对了 8 条。上线前的校准集应覆盖真实流量分布，并按任务类型分层；上线后持续抽样复核，因为模型一换、提示一改，校准就会漂移。</p><h2 id="六、可运行-demo-置信度分桶与界面文案" tabindex="-1">六、可运行 Demo：置信度分桶与界面文案 <a class="header-anchor" href="#六、可运行-demo-置信度分桶与界面文案" aria-label="Permalink to &quot;六、可运行 Demo：置信度分桶与界面文案&quot;">​</a></h2><p>下面的脚本用 10 个置信桶共 500 条构造样本，计算 ECE，并把每个桶映射到界面动作。它同时对比两个“偷懒”基线：统一宣称 90% 把握，以及统一说“五五开”。数据为演示用，不代表任何真实模型。</p><pre><code># 置信度校准审计：每桶给出“界面该说什么、能自动做什么”
DATA = [
    (&quot;0.0-0.1&quot;, 0.05, 40, 2),
    (&quot;0.1-0.2&quot;, 0.15, 30, 3),
    (&quot;0.2-0.3&quot;, 0.25, 40, 8),
    (&quot;0.3-0.4&quot;, 0.35, 50, 14),
    (&quot;0.4-0.5&quot;, 0.45, 60, 25),
    (&quot;0.5-0.6&quot;, 0.55, 70, 37),
    (&quot;0.6-0.7&quot;, 0.65, 80, 52),
    (&quot;0.7-0.8&quot;, 0.75, 60, 45),
    (&quot;0.8-0.9&quot;, 0.85, 40, 34),
    (&quot;0.9-1.0&quot;, 0.95, 30, 27),
]
TOTAL = sum(row[2] for row in DATA)
CORRECT = sum(row[3] for row in DATA)
print(f&quot;总样本 {TOTAL}，总体准确率 {CORRECT}/{TOTAL} = {CORRECT / TOTAL:.1%}&quot;)
print(&quot;区间        样本  声称置信  实际正确率   偏差&quot;)
ece = 0.0
for label, conf, n, correct in DATA:
    acc = correct / n
    gap = abs(acc - conf)
    ece += n / TOTAL * gap
    print(f&quot;{label:&lt;10} {n:&gt;5}  {conf:&gt;8.2f}  {acc:&gt;10.1%}  {gap:&gt;6.1%}&quot;)
print(f&quot;加权 ECE = {ece:.1%}&quot;)
print(f&quot;对照一：统一宣称 90% 把握，ECE = {abs(CORRECT / TOTAL - 0.90):.1%}&quot;)
print(f&quot;对照二：统一说“五五开”，ECE = {abs(CORRECT / TOTAL - 0.50):.1%}&quot;)
print(&quot;界面策略（按实际正确率分层，且样本数不低于 30）:&quot;)
counts = {&quot;直接执行&quot;: 0, &quot;确认后执行&quot;: 0, &quot;草案不执行&quot;: 0, &quot;先澄清&quot;: 0}
for label, conf, n, correct in DATA:
    acc = correct / n
    if n &lt; 30:
        action = &quot;样本不足，不下结论&quot;
    elif acc &gt;= 0.85:
        action = &quot;直接执行&quot;
    elif acc &gt;= 0.70:
        action = &quot;确认后执行&quot;
    elif acc &gt;= 0.50:
        action = &quot;草案不执行&quot;
    else:
        action = &quot;先澄清&quot;
    if action in counts:
        counts[action] += n
    print(f&quot;  {label}: 正确率 {acc:&gt;5.1%} -&gt; {action}&quot;)
print(&quot;覆盖样本:&quot;, &quot;，&quot;.join(f&quot;{k} {v} 条&quot; for k, v in counts.items()))</code></pre><p>实际运行输出（Python 3.12，仅标准库）如下：</p><pre><code>总样本 500，总体准确率 247/500 = 49.4%
区间        样本  声称置信  实际正确率   偏差
0.0-0.1       40      0.05        5.0%    0.0%
0.1-0.2       30      0.15       10.0%    5.0%
0.2-0.3       40      0.25       20.0%    5.0%
0.3-0.4       50      0.35       28.0%    7.0%
0.4-0.5       60      0.45       41.7%    3.3%
0.5-0.6       70      0.55       52.9%    2.1%
0.6-0.7       80      0.65       65.0%    0.0%
0.7-0.8       60      0.75       75.0%    0.0%
0.8-0.9       40      0.85       85.0%    0.0%
0.9-1.0       30      0.95       90.0%    5.0%
加权 ECE = 2.4%
对照一：统一宣称 90% 把握，ECE = 40.6%
对照二：统一说“五五开”，ECE = 0.6%
界面策略（按实际正确率分层，且样本数不低于 30）:
  0.0-0.1: 正确率  5.0% -&gt; 先澄清
  0.1-0.2: 正确率 10.0% -&gt; 先澄清
  0.2-0.3: 正确率 20.0% -&gt; 先澄清
  0.3-0.4: 正确率 28.0% -&gt; 先澄清
  0.4-0.5: 正确率 41.7% -&gt; 先澄清
  0.5-0.6: 正确率 52.9% -&gt; 草案不执行
  0.6-0.7: 正确率 65.0% -&gt; 草案不执行
  0.7-0.8: 正确率 75.0% -&gt; 确认后执行
  0.8-0.9: 正确率 85.0% -&gt; 直接执行
  0.9-1.0: 正确率 90.0% -&gt; 直接执行
覆盖样本: 直接执行 70 条，确认后执行 60 条，草案不执行 150 条，先澄清 220 条</code></pre><p>这个结果有两处值得在评审时展开。第一，<strong>校准好不等于可自助</strong>：该模型 ECE 只有 2.4%，但总体准确率 49.4%，一半以上判断仍需澄清或人工确认；界面若因“校准良好”就全部自动执行，会把校准优势浪费掉。第二，<strong>“五五开”基线的 ECE 只有 0.6%，比逐桶校准还低</strong>，却没有决策价值；ECE 只能作为校准的体检项，不能单独当作“可信”的证据。真正要验收的是分桶后的动作策略与错误代价是否匹配。</p><h2 id="七、撤销、纠错与失败文案" tabindex="-1">七、撤销、纠错与失败文案 <a class="header-anchor" href="#七、撤销、纠错与失败文案" aria-label="Permalink to &quot;七、撤销、纠错与失败文案&quot;">​</a></h2><p>只要 Agent 会写数据、发消息或改状态，界面就必须提供<strong>可逆性</strong>。常见模式有三种：执行前先给可编辑的草案，尤其适合邮件、公告与长文本；执行后给明确的撤销窗口与入口，尤其适合改地址、建回调、发站内通知；对不可逆动作，在执行前强制展示“做什么、对谁做、能否撤销”，并记录审批人与参数。</p><p>纠错比撤销更常被低估。用户发现结果不对时，应能指出“哪一步错了”，不必从头重说。较好的做法是允许修正单个工具结果或单条结论，Agent 只重算受影响的下游步骤；做不到时，至少提供“回到第 N 步”的入口，并保留已确认信息。</p><p>失败文案要回答三件事：<strong>发生了什么、数据动没动、现在能做什么</strong>。例如“退款未执行：银行返回超时。订单状态未改变，可重试或转人工”，远好于“出错了，请稍后再试”。对于部分成功，要列出明细；对于不可重试的错误，不要给“重试”按钮；对于需要人工的错误，直接给入口并带上上下文摘要。</p><h2 id="八、失效反例-一条假进度条与一句-已处理" tabindex="-1">八、失效反例：一条假进度条与一句“已处理” <a class="header-anchor" href="#八、失效反例-一条假进度条与一句-已处理" aria-label="Permalink to &quot;八、失效反例：一条假进度条与一句“已处理”&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：界面显示 90%，后台其实在等审批</div><ul><li><strong>现象</strong>：某报销 Agent 的进度条按调用次数估算，连续三天出现“90% 卡住二十分钟”；用户以为系统坏了而重复提交，产生三张重复单据。另一处，工具超时后界面仍提示“已提交”，因为前端只判断请求是否发出。</li><li><strong>根因</strong>：进度没有对应真实阶段；未区分“工具调用已发出”与“业务写入已确认”；审批等待没有独立状态；没有把可重试与不可重试错误分开显示。</li><li><strong>验证</strong>：trace 显示第 5 步平均等待 14 分钟，全是“等审批”；重复单据均来自刷新后重点击；成功提示出现在工具结果返回之前。</li><li><strong>对策</strong>：进度改为阶段清单，审批等待单独提示；成功文案只在收到业务确认号后出现；重复提交用幂等键拦截；超时显示“未确认”并提供查询入口。</li></ul></div><p>第二个反例是<strong>过度解释</strong>。某数据分析 Agent 每次展开 40 行工具日志，用户抱怨“比看原始报表还累”，于是连关键假设也一起忽略。层级应可折叠，默认 L0 加关键 L1，写入才强制展开 L2；以“可展开”而非“全部铺开”为默认，证据才会被真正阅读。</p><h2 id="九、检查清单" tabindex="-1">九、检查清单 <a class="header-anchor" href="#九、检查清单" aria-label="Permalink to &quot;九、检查清单&quot;">​</a></h2><ol class="steps"><li><strong>状态齐全</strong>：接收、排队、思考、工具、审批、后台、部分成功、失败、取消都有界面与文案。</li><li><strong>进度诚实</strong>：用阶段与事实代替假百分比；审批等待单独标识，说明超时处理。</li><li><strong>第一反馈够快</strong>：先确认收到与正在做什么；长任务可后台、可通知、可回来续看。</li><li><strong>解释可核对</strong>：默认结论与依据；写入、外发强制显示动作轨迹；原始推理不整段倾倒。</li><li><strong>置信有校准</strong>：用分桶正确率而非拍脑袋文案；样本不足不下结论；ECE 与分辨力一起看。</li><li><strong>动作有阈值</strong>：高正确率才自动执行，中等给确认，低正确率给草案或先澄清；高风险动作提高门槛。</li><li><strong>可撤销可纠错</strong>：写入有撤销窗口或补偿路径；错误能定位到步骤并局部重算。</li><li><strong>失败说清楚</strong>：说明发生了什么、数据是否变动、能否重试或转人工。</li><li><strong>可度量</strong>：埋点记录等待时长、取消率、重复提交率、撤销率与纠错率。</li></ol><p>判断界面是否合格，有个简单测试：给没看过设计文档的同事看截图，问他“现在它在做什么、接下来谁要动作、做错了怎么办”。三个问题都能在十秒内答出，界面就基本合格；若只能答“它还在想”，再漂亮的动效也遮不住控制回路的信息缺失。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[B]</strong> Microsoft HAX Toolkit，“Guidelines for Human-AI Interaction”，<code>microsoft.github.io/hax-toolkit</code>；截至 2026-12。用于“明确能力边界、按情境择时、支持高效纠错、传达后果”等界面原则。</li><li><strong>[C]</strong> Amershi, S. et al. (2019)，“Guidelines for Human-AI Interaction”，CHI 2019。用于 18 条人机交互准则及其验证场景。</li><li><strong>[C]</strong> Lee, J. D., See, K. A. (2004)，“Trust in Automation: Designing for Appropriate Reliance”，Human Factors, 46(1)。用于适当依赖、过度信任与信任不足的概念框架。</li><li><strong>[C]</strong> Parasuraman, R., Riley, V. (1997)，“Humans and Automation: Use, Misuse, Disuse, Abuse”，Human Factors, 39(2)。用于自动化使用与弃用的分类。</li><li><strong>[C]</strong> Guo, C. et al. (2017)，“On Calibration of Modern Neural Networks”，ICML 2017。用于置信度校准与期望校准误差（ECE）的定义。</li><li><strong>[B]</strong> Nielsen, J. (1993)，“Response Times: The 3 Important Limits”，Nielsen Norman Group。用于 0.1 秒、1 秒、10 秒的响应时间感知阈值。</li><li><strong>[D]</strong> 本文的 500 条置信桶样本、动作阈值（85%/70%/50%）、进度文案与失效案例均为作者构造的说明性材料，不是真实产品数据或行业标准。</li></ul><p>边界说明：本文建议面向带工具调用、可能产生写入的对话式 Agent；纯只读检索或单人脚本可裁剪。校准阈值与分桶是工程取舍，应结合错误代价与业务风险调整；涉及资金、医疗、法律或人身安全的决策，“自动执行”门槛需由合规与业务负责人确认。ECE 在小样本下不稳定，上线后需持续抽样；可访问性与文案规范以所在组织设计系统为准。</p>`,44)])])}const h=n(e,[["render",i]]);export{p as __pageData,h as default};
