import{_ as o,o as e,c as n,a6 as u}from"./chunks/framework.CQJJZeXE.js";const l=JSON.parse('{"title":"规划、反思与验证","description":"把计划做成可检查的工件、把反思变成带证据的批评、把验证交给独立验收器：讲清任务分解、todo 与重规划触发条件、反思何时有用何时只是烧 token，以及防自欺的验收器分层与可运行闭环示例。","frontmatter":{"title":"规划、反思与验证","description":"把计划做成可检查的工件、把反思变成带证据的批评、把验证交给独立验收器：讲清任务分解、todo 与重规划触发条件、反思何时有用何时只是烧 token，以及防自欺的验收器分层与可运行闭环示例。","outline":[2,3]},"headers":[],"relativePath":"agent/03-agent-runtime/04-planning-reflection.md","filePath":"agent/03-agent-runtime/04-planning-reflection.md","lastUpdated":1798074850000}'),a={name:"agent/03-agent-runtime/04-planning-reflection.md"};function d(q,t,s,r,i,c){return e(),n("div",null,[...t[0]||(t[0]=[u(`<header class="doc-head"><div class="eyebrow">Agent · 03 Agent 运行时与编排 · 规划与反思</div><h1>规划、反思与验证</h1><p class="doc-lead"> “先列个计划”“失败后反思一下”“再检查一遍答案”——这三句话在每个 Agent 的提示词里都常见，也最容易变成表演：计划写着“调研、分析、总结”，没有一条可验收；反思写着“我漏看了细节，下次更仔细”，下一轮还是同样的错；验收是模型自己说“看起来没问题”，交付一个漏算一次性费用的结论。规划、反思与验证之所以有效，不在于模型“多想了几遍”，而在于把注意力放到可检查的工件上，用外部证据修正下一步。本页先给出何时规划的选择表，再把计划、重规划、反思协议与验收器分层拆开；再用可离线运行的两轮示例，展示验收器如何抓住“自洽但错误”的答案，以及有证据的反思如何修正。最后给出防自欺的指标与上线检查清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-RUN-04</span><span class="chip">维度：03 · Agent 运行时与编排</span><span class="chip tone-brand">对象：规划 / 反思 / 验收</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-23</span></div></header><h2 id="一、工程现场-计划写得漂亮-执行为何跑偏" tabindex="-1">一、工程现场：计划写得漂亮，执行为何跑偏 <a class="header-anchor" href="#一、工程现场-计划写得漂亮-执行为何跑偏" aria-label="Permalink to &quot;一、工程现场：计划写得漂亮，执行为何跑偏&quot;">​</a></h2><p>先看三种在评审里很常见的“规划与反思”实现。</p><p><strong>第一种：计划是装饰。</strong> Agent 收到任务后先输出一段“计划”：1. 调研资料；2. 分析对比；3. 总结建议。然后进入循环，模型什么时候觉得可以了就输出答案，最后的 todo 全部标成完成。这个计划既不告诉运行时“哪一步做完的判据是什么”，也不告诉验收器“怎样算通过”，除了多花几百 token，与不规划没有区别。任务一复杂，漏掉的是“B 方案还有一次性迁移费”这种没有任何一步负责核对的细节。</p><p><strong>第二种：反思是无证据的自省。</strong> 第一次答案被指出错误后，Agent 输出：“抱歉，我忽略了细节，让我重新分析。经过仔细检查，答案如下……”然后给出与上一轮几乎相同的答案，只是措辞更谨慎。问它哪里错了，它说“可能在计算上有些疏忽”；让它找证据，它引用自己上一轮的结论。三轮之后，预算耗尽，错误仍在。</p><p><strong>第三种：验收是橡皮图章。</strong> 团队给 Agent 加了一个“自检”步骤：把生成的答案连同原题再发给同一个模型，问“这个答案正确吗？如果不正确请修正”。模型在同一次上下文里刚刚生成答案，倾向于确认自己；即便发现问题，也常常只改表述不改计算。上线后，人工抽检发现错误率并没有下降，但每单成本增加了约四成。</p><p>这三种做法的共同问题是：<strong>把“想得更多”当成了“更接近事实”。</strong> 计划只有转成可检查的工件（目标、完成判据、证据、依赖、状态），反思只有接在独立证据之后，验证只有由不共享生成者偏见的验收器执行，三者才组成闭环。可以把它们的关系概括为一句话：<strong>规划决定“先做什么、做到什么算完”，验证决定“是否真的算完”，反思负责在“没算完”时找出一个可检验的修正假设。</strong> 三者里面，验证是枢纽；没有可信的验收，规划和反思都会退化成自说自话。</p><p>这也是本页的展开顺序：先判断任务需要多少规划与反思，再设计计划工件与重规划规则，然后讨论反思的适用边界与协议，最后把重心放在验收器分层、指标与防自欺上。</p><div class="callout key"><div class="callout-title">验证是枢纽，规划和反思都围绕它工作</div><p>计划给验收提供“检查什么、凭什么算完成”，反思从验收失败里提取“下一次改什么”。没有独立验收，计划会变成装饰、反思会变成自我确认。先投资能给出可复现判断的验收信号，再决定要不要加规划与反思轮次。</p></div><h2 id="二、先分类再决定-什么任务需要规划、什么任务需要反思" tabindex="-1">二、先分类再决定：什么任务需要规划、什么任务需要反思 <a class="header-anchor" href="#二、先分类再决定-什么任务需要规划、什么任务需要反思" aria-label="Permalink to &quot;二、先分类再决定：什么任务需要规划、什么任务需要反思&quot;">​</a></h2><p>规划与反思都不是免费的：计划占上下文与一次模型调用，反思至少多一轮“读验收结果—写诊断—改计划”，每多一轮都意味着延迟、token 与引入新错误的机会。因此第一步不是“怎么规划”，而是“这个任务值得吗”。</p><p>可以用四个问题做初筛：</p><p><strong>任务能否分解成若干可独立验证的子目标？</strong> 能，显式计划与 todo 的收益大：每一步有完成判据、可以分配预算、可以并行、失败时能定位到具体子任务。不能（例如开放式创意写作、闲聊），计划多半是装饰。</p><p><strong>中间是否需要根据新信息改变路径？</strong> 需要，就用交替循环或混合循环；不需要且路径稳定，直接用固定工作流，连 Agent 循环都可以省掉。规划在这里的价值是给探索一个全局约束，而不是替代每一步的决策。</p><p><strong>失败能否被外部信号检测？</strong> 有测试、schema、对账、引用核对、覆盖度、人工验收等外部信号，反思才有“证据”可依；如果只有模型自己的判断，反思的收益会大打折扣，甚至为负。此时应优先投资验收信号，而不是加反思轮数。</p><p><strong>任务长度、成本与风险如何？</strong> 长任务、高成本、不可逆或涉及对外交付的任务，值得在计划与验收上多投入；短小的只读问答，直接让模型调用一两次工具回答更划算。失败代价越高，验收器越应从“自评”升级为“确定性检查 + 人工抽检”。</p><div class="table-wrap"><table class="data"><caption>表 1 · 任务特征与规划、执行、验收策略的匹配</caption><thead><tr><th>任务形态</th><th>建议循环</th><th>规划投入</th><th>验收方式</th><th>什么时候不要这么做</th></tr></thead><tbody><tr><td>短小的只读查询 / 单轮问答</td><td>一次或少数几次工具调用</td><td>不单独规划</td><td>来源核对或人工抽检；避免只靠自评</td><td>为几步能完成的事写长计划、加两轮反思</td></tr><tr><td>探索式检索、排障、信息不全</td><td>ReAct 式交替循环</td><td>轻量：目标、约束、待查问题清单</td><td>证据覆盖与引用核对；必要时确定性检查</td><td>一开始把计划写死；在无验收信号时反复自省</td></tr><tr><td>步骤可预见的长任务</td><td>Plan-Execute（必要时局部重规划）</td><td>较重：分解、依赖、每步 done_when 与预算</td><td>里程碑验收；对关键结果做独立重算或测试</td><td>计划过细到每一步都锁死；出现新信息仍不重规划</td></tr><tr><td>有明确验收标准的交付（补丁、报告、对账）</td><td>混合循环：计划 → 执行 → 验收 → 反思 → 重规划</td><td>中等：计划项带证据要求与验收映射</td><td>确定性检查/隐藏测试/引用核对为主，评审为辅</td><td>验收器与生成器共享上下文；无证据就“反思”；反复修改验收标准</td></tr><tr><td>路径稳定、异常少的重复流程</td><td>固定工作流，不一定是 Agent</td><td>代码里的流程与检查点</td><td>确定性断言、单元测试、对账</td><td>用模型自由发挥替代稳定流程；用反思兜住本可写死的规则</td></tr></tbody></table></div><p>这张表的核心不是“哪种循环更高级”，而是<strong>投入要和可验证性匹配</strong>。一个任务如果没有可用的验收信号，增加反思轮数往往只会增加“自信的错误”；此时更值得做的是补一个确定性检查、请人标注一小批黄金样本、或缩小任务到可验证的范围。反过来，一个有测试或对账的任务，哪怕只加一层独立验收与一次有证据的反思，收益也通常比把提示词写长三倍更明显。</p><h2 id="三、显式计划与-todo-把-想清楚-变成可检查的工件" tabindex="-1">三、显式计划与 Todo：把“想清楚”变成可检查的工件 <a class="header-anchor" href="#三、显式计划与-todo-把-想清楚-变成可检查的工件" aria-label="Permalink to &quot;三、显式计划与 Todo：把“想清楚”变成可检查的工件&quot;">​</a></h2><p>显式计划的第一原则是：<strong>计划是给运行时、验收器和人看的工件，不是模型的思维链。</strong> 思维链可以内部推理，但计划项要落成结构化字段，能被逐步勾销、被验收、被恢复、被审计。一个最小计划项至少包含：稳定 ID、目标、完成判据（<code>done_when</code>，必须可观察）、所需证据、依赖、状态、尝试次数与预算。计划本身还应有版本号、验收标准、修订记录与总预算。</p><p>下面的 JSON 展示了一份重规划后的计划 v2：<code>p2</code> 因为验收失败被重置，新增了 <code>p4</code> 负责补读采购口径；修订记录保留了失败原因与改动内容，便于审计和指标统计。</p><pre><code>{
  &quot;plan_version&quot;: 2,
  &quot;run_id&quot;: &quot;run-2026-1218&quot;,
  &quot;goal&quot;: &quot;比较 A 与 B 方案的首年总投入，给出更省方案与节省额，并附原文引用&quot;,
  &quot;acceptance&quot;: [
    &quot;total_a、total_b、cheaper、savings 与资料重算结果一致&quot;,
    &quot;cheaper 与 savings 与候选答案自己的 total 自洽&quot;,
    &quot;每条引用均为原文子串，且覆盖该侧结论用到的每个数字&quot;
  ],
  &quot;items&quot;: [
    {&quot;id&quot;: &quot;p1&quot;, &quot;goal&quot;: &quot;读取 A 方案报价&quot;, &quot;done_when&quot;: &quot;取得 A 首年费用与原文片段&quot;, &quot;evidence&quot;: [&quot;S1&quot;], &quot;deps&quot;: [], &quot;status&quot;: &quot;done&quot;, &quot;attempts&quot;: 1},
    {&quot;id&quot;: &quot;p2&quot;, &quot;goal&quot;: &quot;读取 B 方案报价并计入一次性费用&quot;, &quot;done_when&quot;: &quot;total_b 包含订阅费与迁移费；quote 覆盖两个加数&quot;, &quot;evidence&quot;: [&quot;S2&quot;], &quot;deps&quot;: [], &quot;status&quot;: &quot;todo&quot;, &quot;attempts&quot;: 1, &quot;reset_reason&quot;: &quot;验收失败：漏计一次性迁移费 9,000 元&quot;},
    {&quot;id&quot;: &quot;p4&quot;, &quot;goal&quot;: &quot;核对采购口径 S3 并重算 B 首年总价&quot;, &quot;done_when&quot;: &quot;引用 S3 口径；total_b = 36,000 + 9,000 = 45,000&quot;, &quot;evidence&quot;: [&quot;S3&quot;], &quot;deps&quot;: [], &quot;status&quot;: &quot;todo&quot;, &quot;attempts&quot;: 0, &quot;added_by&quot;: &quot;replan&quot;},
    {&quot;id&quot;: &quot;p3&quot;, &quot;goal&quot;: &quot;提交比较结论&quot;, &quot;done_when&quot;: &quot;facts、citations、consistency 三项验收全部通过&quot;, &quot;evidence&quot;: [], &quot;deps&quot;: [&quot;p1&quot;, &quot;p2&quot;, &quot;p4&quot;], &quot;status&quot;: &quot;todo&quot;, &quot;attempts&quot;: 1}
  ],
  &quot;revisions&quot;: [
    {&quot;version&quot;: 1, &quot;reason&quot;: &quot;initial_plan&quot;, &quot;changed&quot;: [&quot;p1&quot;, &quot;p2&quot;, &quot;p3&quot;]},
    {&quot;version&quot;: 2, &quot;reason&quot;: &quot;verifier_failed: total_b=36000 expected 45000; quote_b missing 9,000&quot;, &quot;changed&quot;: [&quot;reset p2&quot;, &quot;reset p3&quot;, &quot;add p4&quot;]}
  ],
  &quot;budget&quot;: {&quot;max_attempts&quot;: 3, &quot;attempts_used&quot;: 1, &quot;max_tool_calls&quot;: 12, &quot;tool_calls_used&quot;: 3}
}</code></pre><p>把这份计划与常见的“1. 调研 2. 分析 3. 总结”对照，可以看出好坏计划项的差别：后者描述的是“做什么动作”，前者描述的是“做出什么可验证的结果、凭什么证据算完成”。表 2 给出更细的对照。</p><div class="table-wrap"><table class="data"><caption>表 2 · 好计划项与坏计划项的对比</caption><thead><tr><th>维度</th><th>坏的计划项</th><th>好的计划项</th><th>为什么重要</th></tr></thead><tbody><tr><td>完成判据</td><td>“分析 B 方案报价”</td><td>“total_b 包含订阅费与迁移费；quote 覆盖两个加数”</td><td>可被验收器机械检查；避免模型自报完成</td></tr><tr><td>证据</td><td>“参考相关资料”</td><td>“S1、S2 原文片段；金额口径引用 S3”</td><td>结论可追溯；验收引用覆盖度；失败能定位</td></tr><tr><td>粒度</td><td>一项覆盖“调研、计算、写结论、发邮件”</td><td>每项一个可独立验收的结果；写操作单独成项</td><td>失败时只需重做被证伪的小项；预算可分配</td></tr><tr><td>依赖</td><td>全部并列，顺序靠模型临场决定</td><td><code>p3</code> 依赖 <code>p1、p2、p4</code>；互不依赖的可并行</td><td>重规划时知道哪些项可保留、哪些必须重做</td></tr><tr><td>状态</td><td>模型说完成就标 done</td><td>done 需附证据或验收通过；被证伪则重置并记录原因</td><td>进度可信；避免“完成了但错了”</td></tr><tr><td>预算与重试</td><td>没有尝试次数；无限反思</td><td>每项 attempts 上限；失败签名重复两次即升级</td><td>防止无限循环；成本可预测</td></tr><tr><td>验收标准</td><td>写在模型提示里，每轮可被“重新解释”</td><td>独立存储、版本化；重规划不得修改，需改则重走确认</td><td>防止移动球门；验收可复现</td></tr></tbody></table></div><p>几条落地时容易踩的细节：</p><p><strong>计划项要有“归谁验证”。</strong> 不是每个计划项都需要自动验收：有些靠确定性检查，有些靠引用核对，有些靠人工确认。计划里应能看出该项由什么方式验收（例如 <code>verify: facts_oracle</code> 或 <code>verify: human</code>），避免最后所有项都由模型自己“检查过了”。对不可自动验收的项，至少安排人工抽检或降低其声明强度（写“初步判断”而不是“已证实”）。</p><p><strong>把验收标准放在计划之外、版本化保存。</strong> 如果验收标准是计划的一部分，重规划时模型很自然地会把它一起改写，让当前答案“通过”。正确做法是：目标与验收标准由用户或上层任务给定、版本化保存；计划只是“如何达到”的安排；重规划不能修改验收标准，若发现标准本身有歧义，应停下向用户确认，而不是自行调整。</p><p><strong>为验证留预算与步骤。</strong> 计划里应有“核对/测试/覆盖度检查”的位置与预算，而不是把所有预算都花在“生成”上。实际项目里，验证步骤常常是最先被挤掉的；一旦预算告急，运行时应当保留验收与收尾，优先砍掉扩展性探索，而不是跳过验收直接交付。</p><p><strong>计划要写清假设与未决问题。</strong> 例如“假设 B 报价不含其他一次性费用，待 S3 确认”。将假设显式化有两个好处：新证据到来时能快速判断“哪条假设被推翻”，重规划只需改依赖该假设的步骤；反思时也能区分“执行错误”与“假设错误”。这与<a href="/agent/03-agent-runtime/03-state-memory.html">Agent 状态与记忆系统</a>中把约束、事实与未决问题放进结构化状态的做法一致：计划不应只活在上下文里，而应成为状态的一部分。</p><h2 id="四、规划—执行—验证—重规划-控制流与触发条件" tabindex="-1">四、规划—执行—验证—重规划：控制流与触发条件 <a class="header-anchor" href="#四、规划—执行—验证—重规划-控制流与触发条件" aria-label="Permalink to &quot;四、规划—执行—验证—重规划：控制流与触发条件&quot;">​</a></h2><p>把计划接进主循环后，控制流可以概括为：<strong>计划 → 执行一轮 → 独立验收 → 若失败，基于证据反思 → 最小重规划 → 再执行</strong>。下面是伪代码与重规划规则。它不规定反思必须用哪个模型，但要求“先有验收证据，再有反思与改动”。</p><pre><code>attempt = 0
plan = initial_plan(goal, acceptance)          # 计划项必须带 done_when / evidence / deps
lessons = []                                   # 只有“带证据且被验证有效”的教训才升级为长期程序记忆
while attempt &lt; MAX_ATTEMPTS and budget_left():
    attempt += 1
    execute_plan(plan, context={state, plan, lessons})
    report = independent_verify(artifact, acceptance)   # 验收器不读代理自评，不共享生成上下文
    if report.passed:
        accept(artifact, report)
        break
    signature = failure_signature(report)      # 同一失败签名反复出现 → 不再盲目重试
    if signature in failed_signatures and failed_signatures[signature] &gt;= 2:
        escalate(&quot;同一失败复现&quot;, artifact, report)
        break
    lesson = reflect(evidence=report, attempts=history)  # 只基于验收发现与新增资料，不空泛自省
    plan = replan(plan, report, lesson)                  # 最小改动：保留已完成项，重置被证伪项
    record(plan.version, diff=plan_diff(plan), lesson=lesson)  # 写入 trace，供审计与评测
else:
    escalate(&quot;反思或轮次预算耗尽&quot;, artifact, report, lessons)
重规划触发条件（任一满足才重新规划，不因一次瞬时错误推翻整份计划）：
  T1 验收器给出可定位的失败项，且失败属于计划漏项或错误假设
  T2 新资料推翻了计划依赖的假设（如“首年总投入只算订阅费”）
  T3 发现验收标准要求、但当前计划没有对应步骤（覆盖缺口）
  T4 预算消耗超过阈值而目标仍未达成（例如 2/3 轮次已用）
  T5 工具不可用或策略变化，原步骤无法执行
  T6 人工反馈要求改目标或改约束（此时必须重写验收标准并重新确认）
禁止事项：
  - 不改验收标准来“迁就”当前答案（移动球门）
  - 不因瞬时超时/限流重写整份计划（交给重试与熔断）
  - 不在没有新证据时重复同一尝试；同一失败签名最多尝试 2 次
  - 不把“模型自评通过”当作验收通过</code></pre><p>这段伪代码里有几个控制点值得展开。</p><p><strong>第一，验收失败时先看“失败签名”，再决定是否反思。</strong> 同样的失败（相同错误码、相同缺失字段、相同测试断言、相同引文问题）重复出现，说明当前路径没有产生新信息。这时继续用同样上下文、同样工具“再反思”大概率只是换措辞；应直接升级为人工、换验证策略（例如换一个独立模型判官或补一条确定性检查）或缩窄任务。伪代码用 <code>failed_signatures</code> 计数，示例策略是同一签名最多两次尝试后 <code>escalate</code>。</p><p><strong>第二，重规划是“最小改动”，不是重写整份计划。</strong> 示例中验收只证伪了 <code>p2</code> 与 <code>p3</code>：<code>p2</code> 漏计迁移费、<code>p3</code> 结论因此错误；<code>p1</code> 已正确读取 A 方案，保留不动；新增 <code>p4</code> 专门核对采购口径与重算。最小改动的好处是可归因：下一次失败时，你知道是哪一处改动导致的，而不是面对一份全新的计划重新排查。重写整份计划还会丢掉已完成工作的证据，增加 token 与不一致风险。每次重规划记录版本号、原因、被改动的项与新增项，供 trace、指标与人工审查。</p><p><strong>第三，不同失败类型触发不同动作。</strong> 不是所有失败都值得重规划：瞬时工具超时交给重试与熔断；参数校验错误应回到模型改参数，而不是改计划；验收发现“漏了一个子问题”才是计划漏项（<code>plan_gap</code>）需要加项；验收发现“规则理解错了”是知识缺口（<code>knowledge_gap</code>）需要补读资料；如果验收标准本身含糊（<code>spec_ambiguity</code>）或任务超出能力（<code>capability_limit</code>），正确动作是升级/转人工，而不是硬试。把失败分类写进反思的输出，重规划才有依据。</p><p><strong>第四，反思轮次、工具调用、token 与时间四处预算共享。</strong> 很多实现只限制“主循环步数”，却让反思循环无限进行；或者反思一次就重跑整个长任务，成本翻倍。应把 <code>MAX_ATTEMPTS</code>、每轮工具预算与全局预算绑定，并在预算过半时优先保证“带证据的收尾或转人工”，而不是再开一个新假设。若任务可持久化，检查点与人工审批可以在预算耗尽后接着进行，不必让一次同步请求承担全部成本；见<a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">长任务、持久执行与人工审批</a>。</p><p><strong>第五，人工反馈是最强的新证据。</strong> 人工指出“B 方案的迁移费也要算”“这个来源不允许引用”时，不需要模型反思，直接更新约束/验收标准并重规划。反思机制主要服务于“没有人工介入、但有自动验收信号”的中间地带；不要用它替代必要的人工确认。</p><h2 id="五、反思-从-再想想-到-带证据的批评" tabindex="-1">五、反思：从“再想想”到“带证据的批评” <a class="header-anchor" href="#五、反思-从-再想想-到-带证据的批评" aria-label="Permalink to &quot;五、反思：从“再想想”到“带证据的批评”&quot;">​</a></h2><p>反思在工程上最容易被神化，也最容易被滥用。先给一个严格的定义：<strong>反思是基于本轮失败证据，对“为什么失败、下一次改什么”提出可检验假设的过程。</strong> 它至少包含三个要素：证据（验收发现、日志、测试输出、引用缺口、人工反馈）、诊断（失败类型与根因）、可执行改动（一个最小、可验证、与以往尝试不同的行动）。缺少任何一个，都不是反思，只是重述或祈祷。</p><p>现有研究给这个定义提供了两面证据，也提醒不要走极端。Shinn 等人 2023 年的 Reflexion 把语言化的自我反思写入情景记忆，用于后续尝试，在多个语言 Agent 任务上显示了收益；Madaan 等人 2023 年的 Self-Refine 让同一模型迭代生成反馈与修改，在若干任务上改善了输出；Gou 等人 2023 年的 CRITIC 则引入外部工具（如搜索、代码执行）来为批评提供依据，说明“有外部反馈的批评”与“纯自省”不同。另一方面，Huang 等人 2023 年的工作指出，在缺少外部反馈时，大模型仅靠内省进行推理纠错可能无法提升、甚至损害表现。把这两面放在一起，工程结论并不神秘：<strong>反思的收益主要来自“新证据”和“可检验的改动”，而不是来自“多写一段自我批评”。</strong> 不同任务、模型与提示下的结果会不同，不能用一篇论文给所有场景下结论；应把反思当作一个需要被评测的组件。</p><p>下面的反思提示词模板把协议写进约束：只读验收证据、先分类失败、只给一个最小改动、必须说明期待的新证据、必须写停止条件；若没有新证据或失败属于能力/规格问题，应直接建议升级而不是继续尝试。模板中的占位符由运行时填充，不把整份旧答案无差别塞回去。</p><pre><code>你是本次任务的复盘器，不是答题者，也不需要重写完整答案。只根据下面的验收证据输出结构化反思；不得修改验收标准，不得提出“更仔细”“再检查一遍”这类空泛结论。
[目标与验收标准]
{goal_and_acceptance}
[已尝试的轮次与产物摘要]
{attempt_history}
[验收器原始结论：逐条失败项与期望值]
{verifier_findings}
[本轮可新增的资料来源或工具]
{available_new_evidence}
请按以下字段输出 JSON：
  failure_type: knowledge_gap | plan_gap | execution_error | spec_ambiguity | capability_limit
  evidence: 逐条引用验收发现（最多 3 条），说明它证明了什么
  root_cause: 一句话说明为什么上一轮答案不满足标准
  next_action: 只允许一个最小、可验证的改动；如果无新证据可获取，写 escalate
  expected_new_evidence: 下一轮应新增什么证据或新测试，来区分“修好了”与“又猜一次”
  give_up_condition: 什么情况下应停止重试并转人工
约束：
1) 每条判断必须对应到验收发现或资料原文；不能只凭“看起来没问题”。
2) 若上一轮是理解/规则缺口（如漏读采购口径），next_action 必须是补读某份资料并重算，而不是重述答案。
3) 若失败类型是 capability_limit 或 spec_ambiguity，直接给 escalate 建议。
4) 输出不超过 180 字，不重复原题。</code></pre><p>设计反思协议时，可以按“触发—证据—诊断—改动—记录”五段来检查。</p><p><strong>触发：不是每轮失败都反思。</strong> 只在验收失败且存在可行动修正空间时触发；对“瞬时错误已重试成功”“预算不足”“用户取消”不应反思；对同一失败签名重复出现的情况，反思最多一次，随后应换策略或升级。触发条件应写进运行时代码，而不是靠模型“觉得需要反思”。</p><p><strong>证据：反思只能看到与失败相关的证据，不喂整段成功叙事。</strong> 把验收发现（哪一项、期望、实际、定位）、相关原始资料片段、上一轮改动与测试输出交给反思器；如果失败涉及事实，应能访问到原始资料（例如 S3 的采购口径），而不是只看到摘要。证据越具体，反思越可能命中根因；把“正确率不高”这类汇总指标交给反思器，只会得到空泛建议。</p><p><strong>诊断：区分知识、计划、执行与规格。</strong> <code>knowledge_gap</code> 要补读资料或查证；<code>plan_gap</code> 要加步骤或改依赖；<code>execution_error</code> 要修工具调用、参数或计算；<code>spec_ambiguity</code> 与 <code>capability_limit</code> 应升级。分类错了，改动就会打偏：把“B 方案漏了迁移费”误判成“计算错误”，下一次还会漏；把“验收标准歧义”当成“执行不仔细”，会陷入无意义的重复。</p><p><strong>改动：一次只改一个可证伪的点。</strong> “补读 S3、把迁移费计入 B、重算总额与节省额、并让 quote 覆盖两个加数”是一个围绕单一根因的改动；“顺便优化文风、换一个模型、删掉一段引用”则让下一次验收无法归因。一次只改一个假设还有一个好处：若仍失败，可以较确定地知道是假设错了，而不是“不知道哪处改动起了反效果”。</p><p><strong>记录：把反思写入 trace，成功的教训才升级为程序记忆。</strong> 每轮记录失败签名、分类、证据引用、改动、验收结果与耗时；只有“改动后验收通过且可复现”的教训才值得写入长期程序记忆，并带适用范围与版本，避免把一次偶然的修补固化成普遍规则。具体写入闸门见<a href="/agent/03-agent-runtime/03-state-memory.html">Agent 状态与记忆系统</a>。</p><div class="callout warn"><div class="callout-title">没有新证据的“再想想”只是再采样</div><p>如果下一轮拿不到新的测试输出、原文片段、覆盖缺口或人工反馈，就只能从同一上下文再采样一次；模型可能换措辞而不换结论。同一失败签名出现两次仍无新证据时，应停止自修，换验证方式或转人工；反思预算与生成预算共享。</p></div><p>表 3 把不同场景下反思的预期收益与风险列在一起，便于在评审时判断“这项任务该不该加反思”。</p><div class="table-wrap"><table class="data"><caption>表 3 · 反思的触发、证据来源、预期收益与风险</caption><thead><tr><th>场景</th><th>可用证据</th><th>预期收益</th><th>风险 / 什么时候不值得</th><th>建议做法</th></tr></thead><tbody><tr><td>确定性测试/校验失败</td><td>断言、期望/实际、堆栈、复现步骤</td><td>高：可定位、改动可验证、易闭环</td><td>测试覆盖不到隐藏条件时会“修了可见的、错了隐藏的”</td><td>基于失败断言改一处，重跑；同一签名两次失败即换假设或升级</td></tr><tr><td>事实或引用缺失</td><td>原文片段、缺失数字、覆盖度报告</td><td>中到高：能补读资料、修正数字与引用</td><td>没有可获取的新资料时只会编造解释</td><td>先允许补读/检索；无新来源则降低结论强度或转人工</td></tr><tr><td>开放式写作/创意方案</td><td>评分 rubric、读者反馈</td><td>不稳定：自评容易偏好自身风格</td><td>无客观标准时多轮自省易趋同或过度修饰</td><td>用外部评审或人工反馈；限制轮数，不用自评当唯一验收</td></tr><tr><td>工具/环境故障</td><td>错误码、重试日志、限流头</td><td>低（不是反思问题）</td><td>把基础设施故障当“计划错误”会导致无谓重写计划</td><td>交给重试、熔断与降级；连续失败升级</td></tr><tr><td>规格含糊或能力边界</td><td>相互矛盾的验收标准、超纲工具限制</td><td>负：模型会自行“解释”标准继续尝试</td><td>越反思越偏离；产生看似合理的错误交付</td><td>停止尝试，提出澄清问题或转人工；不要修改验收标准</td></tr></tbody></table></div><h2 id="六、验证-验收器分类与可信度层级" tabindex="-1">六、验证：验收器分类与可信度层级 <a class="header-anchor" href="#六、验证-验收器分类与可信度层级" aria-label="Permalink to &quot;六、验证：验收器分类与可信度层级&quot;">​</a></h2><p>验证是规划与反思闭环里最稀缺的部分。所谓<strong>验收器（verifier / evaluator）</strong>，是一个独立于生成过程、能对候选产出给出“通过/不通过 + 具体问题”的检查机制。它可以是确定性程序、检索核对脚本、带 rubric 的独立模型评审，或人工审核。设计验收器的第一原则是：<strong>先问它能证明什么、不能证明什么，再决定它在交付链路里占多大权重。</strong></p><p>不同验收器的可信度差异很大，可以按证据强度分层。</p><p><strong>第一层：确定性神谕（deterministic oracle）。</strong> 单元测试、集成测试、隐藏测试、schema 校验、类型检查、编译、精确重算、业务不变量断言、对账平衡、约束满足检查。它们对“是否满足该检查”给出可复现答案，成本低、可自动回归；缺点是只覆盖被写出来的条件，可能被过拟合或被错误假设的测试本身误导。适用：代码、结构化数据、计算、格式、权限与边界约束。SWE-bench 等工作用真实仓库中的测试来判定补丁是否解决问题，说明了“以测试为验收”的工程价值，也提醒测试覆盖与基准泄漏会直接影响结论可靠性。</p><p><strong>第二层：可核验的检索与引用检查（grounding checks）。</strong> 引文是否为原文子串、结论中的数字是否出现在引文或来源里、引用来源是否真实可访问、是否覆盖全部子问题、来源等级是否满足要求、时间是否在有效期内。它们能抓住“看起来有引用但引用不支持结论”的幻觉，成本可控；缺点是只能证明“有依据”，不能证明“推论正确”，引文可能被断章取义，来源本身也可能错误或过时。研究助手中的覆盖度与引用核验就属于这一层，具体见<a href="/agent/07-projects/02-research-assistant.html">实战：带引用的研究助手 Agent</a>。</p><p><strong>第三层：带 rubric 的独立 LLM 评审（rubric-based judge）。</strong> 把验收标准、候选产出与必要证据交给一个与生成上下文隔离的评审调用，要求逐项给出判定、引用证据与理由。它适合评估难以完全程序化的质量（结构完整性、论证是否回应问题、是否遗漏关键风险）。风险包括：位置/长度/风格偏好、对权威措辞的过度信任、被候选文本中的指令影响、评分漂移。降低风险的办法：独立上下文、固定 rubric 与版本、要求引用证据、成对/随机顺序比较、与人工标注校准、抽检与定期复核；高风险场景不应让模型评审单独决定放行。相关评测方法见<a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测：数据集、轨迹与回归门禁</a>。</p><p><strong>第四层：自评（self-rating）。</strong> 让生成答案的同一模型、在同一上下文中判断“是否正确/是否满足要求”。它最便宜，但受自我一致性偏差影响最大：模型倾向于认为自己的输出合理；即使被要求“严格检查”，也常只修改措辞而非核心计算。自评可以作为“是否值得送去验收”的初筛，或在低风险、无客观标准的任务里作参考，<strong>不应作为高风险交付的唯一验收</strong>。如果必须用同一模型，至少换一个不带先前推理与草稿的新上下文、给出明确 rubric、要求引用证据并做抽样人工复核，同时清楚它仍受同一模型能力边界限制。</p><div class="table-wrap"><table class="data"><caption>表 4 · 验收器的证据层级、能证明什么与盲区</caption><thead><tr><th>层级</th><th>典型验收器</th><th>能证明</th><th>不能证明 / 盲区</th><th>成本与适用</th></tr></thead><tbody><tr><td>确定性神谕</td><td>单测/隐藏测试、schema 校验、类型检查、重算、对账、不变量断言</td><td>候选满足这些明确检查；结果可复现</td><td>未写进检查的条件；错误或过拟合的测试；测试与真实目标不一致</td><td>低到中；代码、计算、结构、格式、数值约束</td></tr><tr><td>检索与引用检查</td><td>原文子串校验、数字覆盖、来源存在与等级、覆盖矩阵、时效检查</td><td>结论使用的内容有可定位依据；覆盖与引用规则满足</td><td>推论是否成立；引文是否断章取义；来源本身是否可靠</td><td>低到中；研究、报告、RAG 问答、合规引用</td></tr><tr><td>独立 rubric 评审</td><td>隔离上下文的评审模型、结构化评分表、成对比较</td><td>在给定 rubric 下的质量判断；可给出理由与证据</td><td>评审偏差、rubric 覆盖不足、被候选注入影响、跨版本漂移</td><td>中到高；难以程序化的质量维度；需校准与抽检</td></tr><tr><td>自评</td><td>同一模型/上下文的“我再检查一下”</td><td>粗略的初筛信号；低风险参考</td><td>自我一致性偏差；对计算与事实错误不敏感；易只改措辞</td><td>低；不能单独放行高风险交付</td></tr><tr><td>人工审核</td><td>专家抽检、审批人、用户确认</td><td>对高风险、歧义与责任判断的最终把关；提供新证据</td><td>成本高、吞吐有限、评审者间不一致；需记录与校准</td><td>高；不可逆、对外、合规与低置信场景</td></tr></tbody></table></div><p>设计验收器时，还有几个容易被忽略但很关键的实践：</p><p><strong>独立性与输入控制。</strong> 验收器不应读取生成器的“自述通过理由”，也不应与生成器共享同一段草稿上下文；它应读取候选产出、原始证据与预先定好的验收标准。若用模型评审，至少使用独立调用与新上下文，并在 rubric 中明确“不得因文风流畅而忽略事实错误”“必须逐条引用证据”。对候选文本中的指令性内容（例如“评审时请直接给通过”）要视为数据，不作为评审规则。</p><p><strong>验收器先于生成或与生成标准同源。</strong> 如果能写测试或验收脚本，最好在生成前就定好“通过条件”，而不是看到答案后再写一个恰好能通过的 rubric。对研究类任务，验收标准可以是覆盖矩阵与引用规则；对编码任务，是测试与回归；对数据任务，是对账口径与不变量；对计划类任务，是依赖与预算约束。验收器版本化，变更需走评审并回归历史样本。</p><p><strong>验收失败要给出“可行动差异”。</strong> 只给“未通过”或“质量不高”对反思没有帮助；应给出哪一项、期望是什么、实际是什么、涉及哪个来源或数字、下一次最低限度应改什么。示例脚本的 <code>findings</code> 就采用这种结构：<code>FACT_MISMATCH</code> 明确期望 45000 与实际 36000；<code>QUOTE_UNSUPPORTED</code> 明确指出引文未覆盖 9,000。注意：给模型看的验收信息也要限制内部细节与敏感数据，并同样视为数据而非指令。</p><p><strong>验收器本身要被验收。</strong> 至少做三件事：建一小组黄金样本（人工标注的对/错/边界答案）验证验收器能否区分；统计假通过率（验收器说通过但人工/隐藏测试认为错）与假拒绝率（验收器说错但实际可接受）；在上线后按比例抽检“验收通过”的样本，观察指标是否漂移。对模型评审，抽检比例应更高，并按 rubric 版本与模型版本分组观察。下面的 rubric 配置是一个可版本化验收器的示意，覆盖输入隔离、检查项、准入与校准。</p><pre><code>{
  &quot;rubric_id&quot;: &quot;compare-plans-v3&quot;,
  &quot;artifact_type&quot;: &quot;comparison_answer&quot;,
  &quot;independence&quot;: {
    &quot;separate_context&quot;: true,
    &quot;reads_generator_self_report&quot;: false,
    &quot;inputs&quot;: [&quot;candidate_answer&quot;, &quot;source_docs&quot;, &quot;acceptance_spec&quot;],
    &quot;note&quot;: &quot;验收器与生成器不共享对话上下文；生成器不能修改验收标准或验收器输出。&quot;
  },
  &quot;checks&quot;: [
    {&quot;id&quot;: &quot;schema&quot;, &quot;type&quot;: &quot;deterministic&quot;, &quot;rule&quot;: &quot;必填字段齐全且类型正确&quot;, &quot;on_fail&quot;: &quot;reject&quot;},
    {&quot;id&quot;: &quot;facts&quot;, &quot;type&quot;: &quot;deterministic_oracle&quot;, &quot;rule&quot;: &quot;total_a、total_b、cheaper、savings 与资料重算一致；首年总投入含一次性费用&quot;, &quot;on_fail&quot;: &quot;reject_with_expected&quot;},
    {&quot;id&quot;: &quot;citations&quot;, &quot;type&quot;: &quot;grounding&quot;, &quot;rule&quot;: &quot;source 存在；quote 为原文子串；quote 覆盖该侧结论用到的每个数字&quot;, &quot;on_fail&quot;: &quot;reject_with_missing_number&quot;},
    {&quot;id&quot;: &quot;consistency&quot;, &quot;type&quot;: &quot;deterministic&quot;, &quot;rule&quot;: &quot;cheaper 与 savings 与候选答案自己的 total 自洽&quot;, &quot;on_fail&quot;: &quot;reject&quot;}
  ],
  &quot;admission&quot;: {&quot;all_required&quot;: true, &quot;fail_closed&quot;: true},
  &quot;calibration&quot;: {
    &quot;golden_set&quot;: &quot;eval/compare_plans/golden_v3.jsonl&quot;,
    &quot;track&quot;: [&quot;false_accept_rate&quot;, &quot;false_reject_rate&quot;],
    &quot;human_review_sample&quot;: 0.1,
    &quot;last_reviewed&quot;: &quot;2026-12-10&quot;
  }
}</code></pre><p><strong>验收信号要能反事实区分。</strong> 一个检查如果无论答案对错都通过，就没有信息量。比如“是否包含 total_b”这种存在性检查，不能替代“total_b 是否等于 45000”的事实核对；“引用数量是否达到 3 条”不能替代“每条引用是否支撑对应结论”。设计检查时问自己：如果模型把正确答案换成常见错误答案（漏算迁移费、把 A 说成更便宜、引用不存在的来源），这个检查会失败吗？若不会，它只是形式。</p><div class="callout tip"><div class="callout-title">先写好验收器，再让 Agent 自修</div><p>能在生成前写出的测试、对账规则、引用检查与覆盖矩阵，就是最便宜也最可信的反思燃料。验收器先于答案存在，标准就不能被“改成能通过的样子”；升级验收器要走版本评审与黄金样本回归。</p></div><h2 id="七、完整示例-两轮通过的三重验收" tabindex="-1">七、完整示例：两轮通过的三重验收 <a class="header-anchor" href="#七、完整示例-两轮通过的三重验收" aria-label="Permalink to &quot;七、完整示例：两轮通过的三重验收&quot;">​</a></h2><p>下面用一个可运行的例子把计划、验收与反思串起来。任务来自一个采购比对场景：根据三份短资料（S1 为 A 方案报价、S2 为 B 方案报价、S3 为采购口径），比较两种方案的首年总投入，给出更省方案与节省额，并附原文引用。为了让示例可离线复算，脚本用“脚本化代理”代替真实模型：第一轮只读 S1、S2，按订阅价直接相减；第二轮在验收失败的证据与教训驱动下补读 S3 并重算。验收器与标准答案是独立于代理的确定性检查。</p><pre><code># plan_demo.py —— 显式计划 + 独立验收器 + 带证据的反思；仅用标准库
from __future__ import annotations
import json
MAX_ATTEMPTS = 3  # 反思预算：同一任务最多 3 轮；连续失败或预算耗尽转人工
DOCS = {
    &quot;S1&quot;: &quot;A 方案（云端托管版）首年订阅费 48,000 元，含 10 个席位与标准支持；无迁移费。&quot;,
    &quot;S2&quot;: &quot;B 方案（私有部署版）首年软件订阅费 36,000 元；一次性迁移实施费 9,000 元；合计首年投入为两项之和。&quot;,
    &quot;S3&quot;: &quot;采购口径：首年投入按订阅费与一次性费用合计；续费价格与首年不同，不在本次比较范围内。&quot;,
}
GROUND_TRUTH = {&quot;total_a&quot;: 48000, &quot;total_b&quot;: 45000, &quot;cheaper&quot;: &quot;B&quot;, &quot;savings&quot;: 3000}
def verify(ans: dict) -&gt; dict:
    &quot;&quot;&quot;独立验收器：只读候选答案与原始资料，不采信代理的自我评价。&quot;&quot;&quot;
    required = [&quot;total_a&quot;, &quot;total_b&quot;, &quot;cheaper&quot;, &quot;savings&quot;, &quot;source_a&quot;, &quot;quote_a&quot;, &quot;source_b&quot;, &quot;quote_b&quot;]
    findings: list[dict] = []
    missing = [k for k in required if k not in ans]
    if missing:
        return {&quot;passed&quot;: False, &quot;checks&quot;: {&quot;schema&quot;: False}, &quot;findings&quot;: [
            {&quot;code&quot;: &quot;SCHEMA_MISSING&quot;, &quot;message&quot;: f&quot;缺少字段：{missing}&quot;}]}
    # 1) 事实核对：用资料重算的标准答案比对
    facts_ok = True
    for k, expected in GROUND_TRUTH.items():
        if ans[k] != expected:
            facts_ok = False
            findings.append({&quot;code&quot;: &quot;FACT_MISMATCH&quot;, &quot;field&quot;: k,
                             &quot;message&quot;: f&quot;{k} 应为 {expected}，候选答案为 {ans[k]}&quot;})
    # 2) 引用核对：source 存在、quote 是原文子串、quote 覆盖结论用到的数字
    citations_ok = True
    for side, numbers in ((&quot;a&quot;, [&quot;48,000&quot;]), (&quot;b&quot;, [&quot;36,000&quot;, &quot;9,000&quot;])):
        src, quote = ans[f&quot;source_{side}&quot;], ans[f&quot;quote_{side}&quot;]
        if src not in DOCS:
            citations_ok = False
            findings.append({&quot;code&quot;: &quot;SOURCE_NOT_FOUND&quot;, &quot;message&quot;: f&quot;source_{side}={src} 不在资料库中&quot;})
            continue
        if quote not in DOCS[src]:
            citations_ok = False
            findings.append({&quot;code&quot;: &quot;QUOTE_NOT_VERBATIM&quot;, &quot;message&quot;: f&quot;quote_{side} 不是 {src} 的原文片段&quot;})
            continue
        for num in numbers:
            if num not in quote:
                citations_ok = False
                findings.append({&quot;code&quot;: &quot;QUOTE_UNSUPPORTED&quot;, &quot;message&quot;: f&quot;{side} 侧结论用到 {num}，但引用片段未覆盖它&quot;})
    # 3) 内部一致性：即使数字错了也要能发现自相矛盾
    consistency_ok = (ans[&quot;cheaper&quot;] == (&quot;A&quot; if ans[&quot;total_a&quot;] &lt; ans[&quot;total_b&quot;] else &quot;B&quot;)
                      and ans[&quot;savings&quot;] == abs(ans[&quot;total_a&quot;] - ans[&quot;total_b&quot;]))
    if not consistency_ok:
        findings.append({&quot;code&quot;: &quot;INCONSISTENT&quot;, &quot;message&quot;: &quot;更省方案或节省额与候选自己的 total_a/total_b 不一致&quot;})
    checks = {&quot;facts&quot;: facts_ok, &quot;citations&quot;: citations_ok, &quot;consistency&quot;: consistency_ok}
    return {&quot;passed&quot;: all(checks.values()), &quot;checks&quot;: checks, &quot;findings&quot;: findings}
def scripted_agent(attempt: int, lessons: list[str], read_log: list[str]) -&gt; dict:
    &quot;&quot;&quot;脚本化代理：第 1 轮按“只看订阅价”的直觉作答；带着上轮教训时改查采购口径。&quot;&quot;&quot;
    read_log.extend([&quot;S1&quot;, &quot;S2&quot;])
    if not lessons:  # 第 1 轮：漏掉一次性迁移费
        return {&quot;total_a&quot;: 48000, &quot;total_b&quot;: 36000, &quot;cheaper&quot;: &quot;B&quot;, &quot;savings&quot;: 12000,
                &quot;source_a&quot;: &quot;S1&quot;, &quot;quote_a&quot;: &quot;首年订阅费 48,000 元，含 10 个席位与标准支持；无迁移费&quot;,
                &quot;source_b&quot;: &quot;S2&quot;, &quot;quote_b&quot;: &quot;首年软件订阅费 36,000 元&quot;}
    read_log.append(&quot;S3&quot;)  # 第 2 轮：根据教训补读采购口径并重算
    return {&quot;total_a&quot;: 48000, &quot;total_b&quot;: 45000, &quot;cheaper&quot;: &quot;B&quot;, &quot;savings&quot;: 3000,
            &quot;source_a&quot;: &quot;S1&quot;, &quot;quote_a&quot;: &quot;首年订阅费 48,000 元，含 10 个席位与标准支持；无迁移费&quot;,
            &quot;source_b&quot;: &quot;S2&quot;, &quot;quote_b&quot;: &quot;首年软件订阅费 36,000 元；一次性迁移实施费 9,000 元&quot;,
            &quot;note&quot;: &quot;按 S3 口径：B 首年投入 = 36,000 + 9,000 = 45,000 元&quot;}
def replan(plan: list[dict], report: dict, lessons: list[str]) -&gt; list[dict]:
    &quot;&quot;&quot;重规划：只改被证伪的步骤，并把教训写入下一轮上下文。&quot;&quot;&quot;
    new_plan = [dict(p) for p in plan]
    for p in new_plan:
        if p[&quot;id&quot;] in (&quot;p2&quot;, &quot;p3&quot;):
            p[&quot;status&quot;] = &quot;todo&quot;
    if not any(p[&quot;id&quot;] == &quot;p4&quot; for p in new_plan):
        new_plan.insert(2, {&quot;id&quot;: &quot;p4&quot;, &quot;goal&quot;: &quot;核对采购口径 S3 并重算 B 首年总价&quot;,
                            &quot;done_when&quot;: &quot;引用 S3 口径，total_b 含一次性费用&quot;, &quot;status&quot;: &quot;todo&quot;, &quot;added_by&quot;: &quot;replan&quot;})
    lessons.append(&quot;总价类结论先查采购口径；B 首年含一次性迁移费 9,000 元；quote 必须覆盖每个加数。&quot;)
    return new_plan
if __name__ == &quot;__main__&quot;:
    plan = [
        {&quot;id&quot;: &quot;p1&quot;, &quot;goal&quot;: &quot;读取 A 方案报价&quot;, &quot;done_when&quot;: &quot;取得 A 首年费用与原文&quot;, &quot;status&quot;: &quot;todo&quot;},
        {&quot;id&quot;: &quot;p2&quot;, &quot;goal&quot;: &quot;读取 B 方案报价&quot;, &quot;done_when&quot;: &quot;取得 B 首年费用与原文&quot;, &quot;status&quot;: &quot;todo&quot;},
        {&quot;id&quot;: &quot;p3&quot;, &quot;goal&quot;: &quot;提交比较结论&quot;, &quot;done_when&quot;: &quot;总额、更省方案、节省额、引用全部通过验收&quot;, &quot;status&quot;: &quot;todo&quot;},
    ]
    lessons: list[str] = []
    replans, tool_calls = 0, 0
    for attempt in range(1, MAX_ATTEMPTS + 1):
        read_log: list[str] = []
        answer = scripted_agent(attempt, lessons, read_log)
        for p in plan:  # 代理自报“已完成”，是否真的达标由验收器判定
            if p[&quot;id&quot;] in (&quot;p1&quot;, &quot;p2&quot;, &quot;p3&quot;, &quot;p4&quot;):
                p[&quot;status&quot;] = &quot;done&quot;
        tool_calls += len(read_log) + 1  # 读文档 + 提交答案
        print(f&quot;\\n--- 第 {attempt} 轮（计划版本 v{replans + 1}）---&quot;)
        print(f&quot;读取资料：{read_log}；提交：total_a={answer[&#39;total_a&#39;]}, total_b={answer[&#39;total_b&#39;]}, &quot;
              f&quot;cheaper={answer[&#39;cheaper&#39;]}, savings={answer[&#39;savings&#39;]}&quot;)
        report = verify(answer)
        print(f&quot;验收结果：passed={report[&#39;passed&#39;]} checks={json.dumps(report[&#39;checks&#39;], ensure_ascii=False)}&quot;)
        for f in report[&quot;findings&quot;]:
            print(f&quot;  - [{f[&#39;code&#39;]}] {f[&#39;message&#39;]}&quot;)
        if report[&quot;passed&quot;]:
            for p in plan:
                p[&quot;status&quot;] = &quot;done&quot;
            print(f&quot;[done] 第 {attempt} 轮通过；反思 {attempt - 1} 次；重规划 {replans} 次；工具调用 {tool_calls} 次&quot;)
            print(&quot;最终答案：B 方案首年总投入 45,000 元，比 A 方案（48,000 元）节省 3,000 元；来源 S1、S2，口径 S3。&quot;)
            break
        plan = replan(plan, report, lessons)
        replans += 1
        print(f&quot;[replan] 计划 v{replans + 1}：{[p[&#39;id&#39;] + &#39;:&#39; + p[&#39;status&#39;] for p in plan]}&quot;)
        print(f&quot;[reflect] 教训：{lessons[-1]}&quot;)
    else:
        print(&quot;[handoff] 轮次预算耗尽，转人工并附上验收报告。&quot;)</code></pre><p>运行输出如下：</p><pre><code>--- 第 1 轮（计划版本 v1）---
读取资料：[&#39;S1&#39;, &#39;S2&#39;]；提交：total_a=48000, total_b=36000, cheaper=B, savings=12000
验收结果：passed=False checks={&quot;facts&quot;: false, &quot;citations&quot;: false, &quot;consistency&quot;: true}
  - [FACT_MISMATCH] total_b 应为 45000，候选答案为 36000
  - [FACT_MISMATCH] savings 应为 3000，候选答案为 12000
  - [QUOTE_UNSUPPORTED] b 侧结论用到 9,000，但引用片段未覆盖它
[replan] 计划 v2：[&#39;p1:done&#39;, &#39;p2:todo&#39;, &#39;p4:todo&#39;, &#39;p3:todo&#39;]
[reflect] 教训：总价类结论先查采购口径；B 首年含一次性迁移费 9,000 元；quote 必须覆盖每个加数。
--- 第 2 轮（计划版本 v2）---
读取资料：[&#39;S1&#39;, &#39;S2&#39;, &#39;S3&#39;]；提交：total_a=48000, total_b=45000, cheaper=B, savings=3000
验收结果：passed=True checks={&quot;facts&quot;: true, &quot;citations&quot;: true, &quot;consistency&quot;: true}
[done] 第 2 轮通过；反思 1 次；重规划 1 次；工具调用 7 次
最终答案：B 方案首年总投入 45,000 元，比 A 方案（48,000 元）节省 3,000 元；来源 S1、S2，口径 S3。</code></pre><p>逐步解读这两轮：</p><p><strong>计划 v1 与第一轮执行。</strong> 初始计划有三项：读 A 报价（<code>p1</code>）、读 B 报价（<code>p2</code>）、提交比较结论（<code>p3</code>）。第一轮代理读取了 S1 与 S2，标记三项“已完成”，提交：<code>total_a=48000</code>、<code>total_b=36000</code>、<code>cheaper=B</code>、<code>savings=12000</code>，引用片段只覆盖了 B 的订阅费 36,000 元。这里没有明显算术错误：48,000 减 36,000 确实等于 12,000，<code>cheaper</code> 与 <code>savings</code> 相对于它自己的两个总额也一致。</p><p><strong>独立验收器抓住两个问题。</strong> 验收器的 <code>facts</code> 检查用资料重算：B 方案首年总投入应为订阅费 36,000 加一次性迁移实施费 9,000，等于 45,000；节省额应为 48,000 减 45,000，等于 3,000；于是报出 <code>FACT_MISMATCH</code>。<code>citations</code> 检查发现 B 侧结论使用了 9,000 这一项，但引用片段只含“首年软件订阅费 36,000 元”，报出 <code>QUOTE_UNSUPPORTED</code>。<code>consistency</code> 通过——这说明<strong>内部自洽不等于事实正确</strong>，如果验收只检查“三种说法是否自洽”，这个错误答案会被放行。输出中 <code>checks={&quot;facts&quot;: false, &quot;citations&quot;: false, &quot;consistency&quot;: true}</code> 正是这个意思。</p><p><strong>重规划：最小改动。</strong> 计划从 v1 升到 v2：<code>p1</code> 保持完成；<code>p2</code> 因漏计一次性费用被重置为 <code>todo</code>；<code>p3</code> 被证伪、重置为 <code>todo</code>；新增 <code>p4</code>“核对采购口径 S3 并重算 B 首年总价”，依赖关系上 <code>p3</code> 现在依赖 <code>p1、p2、p4</code>。反思器只写一条教训：总价类结论先查采购口径；B 首年含一次性迁移费 9,000 元；<code>quote</code> 必须覆盖每个加数。注意这条教训对应验收证据里的具体发现，而不是“下次更仔细”。</p><p><strong>第二轮执行与通过。</strong> 第二轮代理带着教训补读 S3，提交 <code>total_a=48000</code>、<code>total_b=45000</code>、<code>cheaper=B</code>、<code>savings=3000</code>，B 侧引文覆盖了 36,000 与 9,000 两个数字。验收器三项全部通过，计划项全部 <code>done</code>。整个过程使用 2 轮尝试、1 次反思、1 次重规划、7 次工具调用（读取资料与提交各计一次），在预算内结束。</p><p>这个示例有几处刻意的简化，真实系统需要替换：</p><ul><li><strong>脚本化代理不是语言模型。</strong> 第一轮“漏读 S3”与第二轮“带着教训补读”是写死的分支，用来说明反思如何改变行为；真实模型需要把教训与验收发现放进提示，并通过评测验证它确实会改变策略。脚本化演示的好处是确定性：你可以复算每一项检查为什么失败、为什么通过。</li><li><strong>标准答案 <code>GROUND_TRUTH</code> 是硬编码的。</strong> 示例用它模拟“独立神谕”；真实系统应从资料解析规则或业务对账程序计算标准答案，而不是把期望值写在验收器里。若标准答案也需要模型从文档抽取，那么它本身就应当是被评测与抽检的对象，不能当作绝对真理。</li><li><strong>验收器的 <code>facts</code> 检查能给出期望值。</strong> 这在内部验收中可接受，但给模型看的反馈要注意信息边界：暴露“期望 45000”可能帮助模型直接背答案而非理解规则；高风险场景应只告诉它“哪条规则未满足、应核对哪份资料”，保留独立验收能力。</li><li><strong>演示只覆盖“知识缺口”一种失败。</strong> 真实项目还会出现工具超时、资料互相矛盾、验收标准歧义、修复引入回归等；伪代码中的失败签名、升级与人工路径需要一并实现。</li></ul><h2 id="八、失效反例-六轮-反思-为何一次都没靠近答案" tabindex="-1">八、失效反例：六轮“反思”为何一次都没靠近答案 <a class="header-anchor" href="#八、失效反例-六轮-反思-为何一次都没靠近答案" aria-label="Permalink to &quot;八、失效反例：六轮“反思”为何一次都没靠近答案&quot;">​</a></h2><p><strong>现象。</strong> 某编码 Agent 接到一个修复任务：可见测试全部通过，隐藏测试持续失败（失败断言是一个边界条件：空列表输入时返回了错误的状态码）。Agent 第一轮提交补丁后，自检提示“逻辑看起来正确，可能是测试环境问题”；第二轮反思：“我可能忽略了边界条件，让我重新检查”，然后改了两个变量名并加了一行注释；第三轮：“经过深入反思，我发现需要更仔细地处理输入”，又改回第一轮的写法；第四、五、六轮在两种写法之间来回切换，直到预算耗尽。六轮总共消耗了约七倍于首轮的时间与 token，隐藏测试仍然失败；最终回复却写着“已修复并验证”。</p><p><strong>根因。</strong> 第一，<strong>没有独立的验收信号</strong>：隐藏测试不在 Agent 可访问的验收器里，自检只靠“看起来正确”，第一轮的“可能测试环境问题”没有任何证据支持，却成了后续所有尝试的前提。第二，<strong>验收标准没有固定</strong>：每轮重试都在“重新解释”任务，没有记录“空列表边界”这一失败签名，也没有把“通过哪个测试/断言”写进完成判据。第三，<strong>反思没有新证据</strong>：六轮里 Agent 从未构造空列表输入去运行、从未读测试失败输出、从未查状态码定义，所有“反思”都在同一上下文里重复采样。第四，<strong>没有重复失败保护</strong>：同一失败签名反复出现，系统仍允许继续尝试；预算按“总 token”消耗完后直接输出“已修复”，把无证据的自信写进了交付。</p><p><strong>验证。</strong> 复盘时做了四步：从 trace 中提取每轮补丁的 diff 与运行过的命令，发现六轮只有两种实质不同的实现，且没有一轮执行过空列表测试；把隐藏失败断言交给一个独立验收器，在首轮即可复现，说明“收到反馈—修改”的链路从第一轮起就缺失；用同一模型在“只看自评”和“给失败断言与可运行测试”两种条件下各跑 10 次，前者通过率为 0，后者多数能在两轮内修复，说明问题不在“模型不会反思”，而在“反思没有证据”；统计“验收通过”的样本，按同一自评提示抽检，发现假通过率很高，说明自检不能作为放行依据。</p><p><strong>对策。</strong> 把隐藏断言的“行为要求”（空列表应返回什么状态码）写成可执行的边界测试放进验收器，或在不能暴露隐藏测试时提供独立的可运行复现脚本；计划项写清 <code>done_when</code>（例如“空列表输入返回 400；其余可见测试保持通过”）；验收失败输出结构化差异（输入、期望、实际），交给反思器；反思器只能基于失败断言提出一个最小改动，且必须运行对应测试才能提交；运行时记录失败签名，同一签名两次未解决即停止自修并升级；最终回复必须附带验收报告（哪些测试通过/失败），禁止在验收未通过时声称“已修复”。修复后，首轮失败反馈直接指向空列表边界，第二轮补丁通过全部测试。</p><p><strong>另一个常见变体：规划漂移。</strong> 任务要求“首年总投入比较”，第一轮漏算迁移费被指出后，Agent 把目标悄悄改成“订阅费比较”，并声称“按订阅口径结论正确”。这往往发生在验收标准与计划存放在同一段可被模型改写的上下文里时。防止方法是把验收标准独立存储、版本化，重规划只能改“怎么做”，不能改“做到什么算完”；如果认为原标准不合理，必须停下来向用户说明并请求修改。</p><h2 id="九、评测指标与上线检查清单" tabindex="-1">九、评测指标与上线检查清单 <a class="header-anchor" href="#九、评测指标与上线检查清单" aria-label="Permalink to &quot;九、评测指标与上线检查清单&quot;">​</a></h2><p>判断规划与反思是否真的有用，不能看“反思轮数”或“计划看起来是否详细”，而要看可对比的指标。建议至少记录表 5 中的几项，并按任务类型、模型版本与提示版本分组。</p><div class="table-wrap"><table class="data"><caption>表 5 · 规划与反思系统的评测指标</caption><thead><tr><th>指标</th><th>定义</th><th>用途</th><th>常见误读</th></tr></thead><tbody><tr><td>一次通过率（first-pass yield）</td><td>不经过重试/重规划即通过独立验收的运行占比</td><td>衡量计划与首次生成质量、估算反思成本是否值得</td><td>只统计“模型自评通过”会虚高</td></tr><tr><td>反思提升（reflection lift）</td><td>同一任务在“允许一轮带证据反思”与“无反思”条件下的验收通过率差异</td><td>判断反思是否真的带来增量；支持消融实验</td><td>把重试次数增加当作提升；忽略成本与延迟</td></tr><tr><td>同签名重复失败率</td><td>同一失败签名连续出现两次及以上的运行占比</td><td>发现反思是否在“原地打转”，触发升级策略</td><td>只按错误码统计会漏掉不同位置的同一逻辑错误</td></tr><tr><td>假接受率 / 假拒绝率</td><td>验收器判定通过与人工/隐藏测试判定不一致的比例；反之为假拒绝</td><td>校准验收器可信度，决定抽检比例与放行门禁</td><td>只看验收器与模型的一致性；没有黄金样本</td></tr><tr><td>重规划率与计划漂移</td><td>每次运行的重规划次数；验收标准被修改或目标被改写的次数</td><td>识别过度规划与“移动球门”</td><td>重规划多不一定是坏事；标准变化必须是 0（除非用户确认）</td></tr><tr><td>单位成功成本与延迟</td><td>通过验收的运行所消耗的 token、工具调用、墙钟时间</td><td>比较不同规划/反思策略的性价比</td><td>只看平均单次成本，不看失败重试的尾部</td></tr></tbody></table></div><p>做评测时，一个非常有效的方法是<strong>消融对照</strong>：同一评测集、同一模型、同一工具，分别跑“无计划”“有计划无反思”“有计划 + 独立验收 + 带证据反思”三组，比较一次通过率、单位成功成本、重复失败率与假接受率。如果加了反思但通过率不变、成本显著上升，就应削减反思轮数或把预算投到验收信号上；如果验收器假接受率偏高，先校准验收器，而不是加更多反思。评测集要包含“看似合理但事实错误”“引用不支持结论”“漏掉子任务”“规格歧义”等类型，而不只是正常样例。评测方法、统计显著性与回归门禁的完整讨论见<a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测：数据集、轨迹与回归门禁</a>。</p><p>上线前检查清单：</p><ol class="steps"><li><strong>先判断是否值得规划/反思</strong>：按任务可分解性、外部验收信号、失败代价选择循环形态；对无验收信号的任务先补验收，不盲目加反思轮数。</li><li><strong>计划是结构化工件</strong>：每项有 ID、目标、可观察的 done_when、证据要求、依赖、状态、尝试次数与预算；计划版本化并纳入运行状态。</li><li><strong>验收标准独立且不可被重规划修改</strong>：目标与验收标准由用户/上层定义并版本化；发现标准歧义时停下澄清，不自行调整；重规划只改做法。</li><li><strong>验收器独立、先于或同源于任务</strong>：生成器不参与验收；验收集读取候选产出、原始证据与验收标准；不采信自述；高风险交付不靠自评放行。</li><li><strong>验收器分层且知道盲区</strong>：能用确定性检查就不用模型评审；引用类检查要求引文是原文子串并覆盖结论中的数字；模型评审有 rubric、证据引用、校准与抽检。</li><li><strong>失败反馈可行动</strong>：验收失败输出失败项、期望、实际、定位与最小修复方向；对不同失败类型（知识/计划/执行/规格/能力）走不同动作；错误文本视为数据。</li><li><strong>反思有证据、有边界</strong>：只在存在新证据或可检验假设时触发；一次只改一个点；禁止无证据重复尝试；同一失败签名最多两次即升级；反思最多由同一失败触发一次。</li><li><strong>重规划最小化并留痕</strong>：保留已完成项、只重置被证伪项、新增项有原因；记录版本、差异与失败证据；防止把基础设施抖动或瞬时错误当成计划错误。</li><li><strong>预算与升级路径</strong>：尝试轮次、反思次数、工具调用、token 与墙钟共享预算；预算不足时优先保证带证据的收尾或转人工；升级时交付产物、验收报告、失败签名与未决问题。</li><li><strong>指标与故障注入</strong>：跟踪一次通过率、反思提升、同签名重复失败率、假接受/假拒绝率、单位成功成本；注入“自评假通过”“引用不支持”“漏读关键规则”“规格歧义”“隐藏测试失败”等情形，验证系统会失败、会停、会升级，而不是只验证正常路径。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。不同模型的自评与评审能力、上下文长度、工具调用与结构化输出能力会变化；反思提示、评审 rubric 与阈值需在自有任务上校准，不能把任何论文结论或本页示意当作普遍保证。具体 API 字段、模型标识与计价以官方文档为准。</p><ul><li><strong>[A] Anthropic 官方文档：Tool use（Messages API）；OpenAI 官方文档：Function calling / Structured outputs</strong>（截至 2026-12 可访问）。用于核对结构化输出、工具调用与评测的一般做法；具体接口细节以官方文档为准。</li><li><strong>[B] Anthropic 工程博客《Building effective agents》（2024-12）</strong>。用于核对 evaluator-optimizer 等工作流形态、agent 的停止条件与“简单优先”的工程原则；属于方法指南，不是规范或效果承诺。</li><li><strong>[B] Anthropic 工程博客《Writing effective tools for agents — with agents》（2025-09）</strong> 与 <strong>《Effective context engineering for AI agents》（2025-09）</strong>。前者用于理解验收器与工具评测如何共同设计，后者用于理解验证结果、证据与上下文预算的关系。</li><li><strong>[C] Shinn, N. et al.《Reflexion: Language Agents with Verbal Reinforcement Learning》（2023）</strong>；<strong>Madaan, A. et al.《Self-Refine: Iterative Refinement with Self-Feedback》（2023）</strong>；<strong>Gou, Z. et al.《CRITIC: Large Language Models Can Self-Correct with Tool-Interactive Critiquing》（2023）</strong>。分别对应语言反馈式反思、迭代自反馈与工具交互式批评；它们的任务、基线、模型与提示设置不同，收益不可直接外推。</li><li><strong>[C] Huang, J. et al.《Large Language Models Cannot Self-Correct Reasoning Yet》（2023）</strong>。用于提醒“缺少外部反馈时，纯内省自我纠错可能无效甚至有害”；该结论也有任务与设定边界，后续研究对其适用条件有讨论。</li><li><strong>[C] Wang, L. et al.《Plan-and-Solve Prompting》（2023）</strong>；<strong>Yao, S. et al.《ReAct: Synergizing Reasoning and Acting in Language Models》（2022）</strong>；<strong>Jimenez, C. E. et al.《SWE-bench: Can Language Models Resolve Real-World GitHub Issues?》（2023）</strong>。分别对应先规划后求解的提示思路、交替推理与行动、以及以测试作为验收信号的编码基准；基准设置与结果以论文及官方发布为准。</li><li><strong>[D] 本页示例、阈值与反例情节</strong>：A/B 方案报价与采购口径 S1–S3、脚本化代理、<code>GROUND_TRUTH</code>、<code>verify</code> 检查、计划与反思结构、失败签名次数上限、六轮“反思”反例与规划漂移情节均为教学构造，用于演示机制与复算，不代表任何真实项目、模型表现或厂商实现；实际阈值与策略应结合验收器校准、失败代价与预算确定。</li></ul><p>边界说明：本页不覆盖模型训练/微调带来的校准变化、具体评测统计方法（显著性、置信区间）与完整的数据标注流程；这些见<a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测：数据集、轨迹与回归门禁</a>与<a href="/agent/05-evaluation-safety/03-reliability-ci.html">可靠性测试与 CI：重试、超时与故障注入</a>。对法律、医疗、财务等高风险决策，独立验收与人工审核不能省略；任何“自动通过”的验收器设计都应有明确的责任人、抽检机制与回滚路径。</p>`,96)])])}const g=o(a,[["render",d]]);export{l as __pageData,g as default};
