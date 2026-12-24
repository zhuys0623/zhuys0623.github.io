import{_ as o,o as e,c as d,a6 as u}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"从用户任务到 Agent 任务模型：目标、约束与可验证结果","description":"把模糊需求编译成目标、输入、工具白名单、验收信号、预算与停止规则的任务契约，给出可运行的退款工单自检与验收 Demo，并说明为什么 Agent 的失败往往始于任务本身没有定义清楚。","frontmatter":{"title":"从用户任务到 Agent 任务模型：目标、约束与可验证结果","description":"把模糊需求编译成目标、输入、工具白名单、验收信号、预算与停止规则的任务契约，给出可运行的退款工单自检与验收 Demo，并说明为什么 Agent 的失败往往始于任务本身没有定义清楚。","outline":[2,3]},"headers":[],"relativePath":"agent/01-foundations/04-agent-task-modeling.md","filePath":"agent/01-foundations/04-agent-task-modeling.md","lastUpdated":1798101588000}'),n={name:"agent/01-foundations/04-agent-task-modeling.md"};function a(r,t,q,c,s,i){return e(),d("div",null,[...t[0]||(t[0]=[u(`<header class="doc-head"><div class="eyebrow">Agent · 01 Agent 基础 · 任务建模</div><h1>从用户任务到 Agent 任务模型：目标、约束与可验证结果</h1><p class="doc-lead"> 很多 Agent 项目的第一份交付物是一大段提示词，却没人能回答“这件事怎样才算做成”。用户说“帮我处理一下退款”，模型只能从语气里猜目标、猜权限、猜完成标准；结果不对时，也分不清是模型能力不足，还是任务从一开始就没定义清楚。本页把模糊需求编译成一份可校验的任务契约——目标、输入、工具、验收信号、停止规则与升级条件——再用一个离线可运行的退款工单 Demo，演示契约自检、运行后验收，以及“验收不过就不算完成”的工程闭环。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-FND-04</span><span class="chip">维度：01 · Agent 基础</span><span class="chip tone-brand">对象：任务建模 / 验收契约</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>任务模型不是更长的提示词</strong>：提示词是给模型看的渲染结果；任务模型还要能被运行时代码读取，用来判断权限、预算、停止与验收。</li><li><strong>“完成”必须落到外部可观测信号</strong>：模型说“已处理”、页面弹出成功提示，都不等于订单状态已改变。验收对象应是记录、文件、回执、审批结论与对账结果。</li><li><strong>契约的所有权在宿主</strong>：模型可以提出方案、补全参数、请求澄清，但不能自行调低验收标准、扩大工具权限或修改预算。</li></ul></div><h2 id="为什么提示词不是任务模型" tabindex="-1">为什么提示词不是任务模型 <a class="header-anchor" href="#为什么提示词不是任务模型" aria-label="Permalink to &quot;为什么提示词不是任务模型&quot;">​</a></h2><p>一个可上线的 Agent 任务至少有三层东西叠在一起：用户意图、给模型的指令、运行时执行的规则。提示词只覆盖第二层。它擅长表达语气、步骤偏好与输出格式，却不擅长承载“金额超过 200 元必须审批”“写操作失败不能当成功”“最多花 8 次工具调用”这类需要确定性执行的约束。把这些约束都写进提示词，相当于让一个可能读漏、被注入或产生幻觉的模型自己当审计员。</p><p>以“客户说耳机坏了，想退款”为例。用户没有说明：退多少钱、退到哪里、是否要寄回、是否已经超过售后期、需要什么凭证、要不要通知客户，以及“处理失败”时该找谁。缺了这些信息，模型只能靠常识补全：有的先查政策，有的直接调用退款接口，有的只回复一句“请申请售后”。从用户视角看，三种都像“在帮忙”；从系统视角看，只有一种真正完成了任务。任务建模要做的，就是把这些隐含假设显式写出来，让不同模型、不同运行次数、不同评审人都对“做对了”有同一把尺子。</p><p>工程上可以先用一句话检验需求是否够清楚：<strong>能否写出一个不调用模型、只看世界状态的函数，在运行结束后返回 true 或 false？</strong> 如果能，“退款成功”就对应着“存在一笔金额等于实付、归属正确订单、状态为成功的退款记录，且工单回执引用了该记录”。如果不能，说明任务还停留在自然语言层面，需要继续拆。任务模型不是反对自然语言；它是把自然语言里不可执行的部分，翻译成运行时可检查的结构。</p><p>这样做还有三个直接收益。其一，<strong>异常有出口</strong>：工具超时、证据冲突、金额超限都能映射到“升级条件”，而不是让模型自由发挥。其二，<strong>评测有落点</strong>：任务级评测不必只比较最终回答，还能检查验收项是否通过、禁止副作用是否发生。其三，<strong>协作有接口</strong>：产品、运营、研发审阅同一份契约，比审阅一段几百字的提示词更容易发现分歧。后面的所有执行与观测，都围绕这份契约展开。</p><h2 id="任务契约的六个槽位与三类护栏" tabindex="-1">任务契约的六个槽位与三类护栏 <a class="header-anchor" href="#任务契约的六个槽位与三类护栏" aria-label="Permalink to &quot;任务契约的六个槽位与三类护栏&quot;">​</a></h2><p>任务模型可以落到一个带类型的结构：六个必填槽位，加上三类防止跑偏的护栏。它不是固定标准，也不必照抄某个框架的 JSON；重要的是每个字段都有明确消费者：模型读它来规划，运行时读它来放行或拦截，评测器读它来判定。表 1 给出各槽位要回答的问题与退款场景下的合格写法。</p><div class="table-wrap"><table class="data"><caption>表 1 · 任务契约的槽位、合格写法与坏味道（以退款工单为例）</caption><thead><tr><th>槽位</th><th>要回答的问题</th><th>合格写法</th><th>常见坏味道</th><th>运行时用途</th></tr></thead><tbody><tr><td>目标 goal</td><td>对哪个对象做什么，最终留下什么结果？</td><td>为订单 A-1042 发起 129.00 元原路退款，并留下可核验回执</td><td>“帮用户处理退款”只有动作，没有对象与结果</td><td>生成计划、限制范围、生成用户可读的完成说明</td></tr><tr><td>输入 inputs</td><td>已经知道什么，字段与来源是什么？</td><td>订单号、退款原因、图片证据编号、客户原话摘要</td><td>把整段聊天记录当输入；缺少关键字段却不说明</td><td>参数校验、缺字段追问、来源追踪</td></tr><tr><td>工具与权限 tools</td><td>允许调用哪些工具、到什么程度？</td><td>orders.get、refund.policy、refund.create、ticket.comment；写工具带幂等键</td><td>“所有工具都可以用”；工单只读却给了管理员接口</td><td>白名单校验、最小权限、审批闸门</td></tr><tr><td>验收 acceptance</td><td>看哪些信号才判定完成？</td><td>退款记录存在且金额等于实付；工单回执引用退款单号；签收 7 天内</td><td>“用户满意”“答复合理”；只看模型自己说完成</td><td>终态判定、回归门禁、部分结果说明</td></tr><tr><td>停止 stop</td><td>何时必须停，超限怎么收尾？</td><td>验收全过；证据不足转人工；步数/工具/token 超限；用户取消</td><td>没有预算；只靠提示词“请尽快结束”</td><td>每步前的硬闸门、部分结果与缺口输出</td></tr><tr><td>升级 escalate</td><td>哪些情况不能自己做主？</td><td>金额超过 200 元、订单未签收、证据冲突、写结果未知、连续两次验收不过</td><td>失败就重试到成功；升级写成“联系管理员”</td><td>暂停执行、生成审批单、转人工上下文</td></tr><tr><td>护栏：非目标</td><td>明确不做什么？</td><td>不改收货地址，不补发优惠券，不删除工单</td><td>为了让客户满意顺手补偿，产生范围外副作用</td><td>工具与参数约束、越界拦截</td></tr><tr><td>护栏：未知与假设</td><td>哪些字段未知？按什么假设先做？</td><td>“客户未确认是否接受部分退款，若金额大于实付则转人工”</td><td>把猜测写成事实；该追问却硬答</td><td>追问条件、假设记录、复核算验</td></tr><tr><td>护栏：禁止项</td><td>哪些结果绝对不能出现？</td><td>同一订单只允许一笔成功退款；不得向非原支付渠道退款</td><td>只写“应该正确”，不写反例与红线</td><td>服务端幂等、对账检查、验收中的反例项</td></tr></tbody></table></div><p>把上述内容写成 JSON，就是任务契约的“可执行版本”。下面的片段省略了部分输入，但保留了完整骨架：<code>acceptance</code> 每条都有 <code>id</code>、可判断的 <code>check</code> 与可读取的 <code>signal</code>；<code>budgets</code> 与 <code>stop_rules</code> 分开，前者是数值，后者是触发条件；<code>escalate_when</code> 不是一句“异常时联系管理员”，而是可以被代码匹配的条件。真实项目里还应加 <code>contract_version</code>、<code>owner</code>、<code>evidence_required</code> 与 <code>created_at</code>，并把契约存进任务记录，随运行轨迹一起审计。</p><pre><code>{
  &quot;contract_version&quot;: &quot;2026-12-24.1&quot;,
  &quot;task_id&quot;: &quot;refund-A-1042&quot;,
  &quot;goal&quot;: &quot;为订单 A-1042 发起 129.00 元原路退款，并让工单留下可核验回执&quot;,
  &quot;non_goals&quot;: [&quot;修改收货地址&quot;, &quot;补偿优惠券&quot;],
  &quot;inputs&quot;: {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;reason&quot;: &quot;damaged&quot;, &quot;evidence&quot;: [&quot;img-7f2a&quot;]},
  &quot;allowed_tools&quot;: [&quot;orders.get&quot;, &quot;refund.policy&quot;, &quot;refund.create&quot;, &quot;ticket.comment&quot;],
  &quot;acceptance&quot;: [
    {&quot;id&quot;: &quot;A1&quot;, &quot;check&quot;: &quot;refund exists for order&quot;, &quot;signal&quot;: &quot;refund.id + refund.order_id&quot;},
    {&quot;id&quot;: &quot;A2&quot;, &quot;check&quot;: &quot;amount == paid and amount &lt;= 20000 cents&quot;, &quot;signal&quot;: &quot;refund.amount_cents&quot;},
    {&quot;id&quot;: &quot;A3&quot;, &quot;check&quot;: &quot;ticket receipt mentions refund id&quot;, &quot;signal&quot;: &quot;ticket.comments&quot;},
    {&quot;id&quot;: &quot;A4&quot;, &quot;check&quot;: &quot;delivered within 7 days&quot;, &quot;signal&quot;: &quot;order.days_since_delivery&quot;}
  ],
  &quot;budgets&quot;: {&quot;max_steps&quot;: 6, &quot;max_tool_calls&quot;: 8, &quot;max_cost_units&quot;: 50, &quot;deadline_s&quot;: 120},
  &quot;stop_rules&quot;: [&quot;全部验收项通过&quot;, &quot;任一验收项无法满足&quot;, &quot;预算耗尽&quot;, &quot;用户取消&quot;],
  &quot;escalate_when&quot;: [&quot;amount &gt; 200 元&quot;, &quot;订单未签收&quot;, &quot;证据冲突&quot;, &quot;写接口结果未知&quot;]
}</code></pre><div class="callout note"><div class="callout-title">契约不是提示词的替代品，而是它的上游</div><p>运行时从契约生成三样东西：给模型的系统说明、工具白名单与参数约束、验收器与预算。提示词可以写得亲切、简洁，但“金额上限 200 元”“只退原支付渠道”这类硬条件必须同时存在于代码里。若两处冲突，以契约与策略为准；模型看到的口径应与代码执行的规则一致，避免让模型“以为自己能做”。</p></div><h2 id="把-完成-写成可观测的验收条件" tabindex="-1">把“完成”写成可观测的验收条件 <a class="header-anchor" href="#把-完成-写成可观测的验收条件" aria-label="Permalink to &quot;把“完成”写成可观测的验收条件&quot;">​</a></h2><p>验收条件写不好，后面的评测、回归与人工审核都会失真。可用的验收项通常包含四个要素：<strong>对象</strong>（哪条记录、哪个文件、哪个字段）、<strong>谓词</strong>（等于、属于、存在、不超过、包含引文）、<strong>信号来源</strong>（数据库、接口回执、工单字段、外部文件）、<strong>判定时机</strong>（动作后立即查、异步任务完成后查、对账时查）。缺任何一项，验收就容易退化成“模型说它做了”。</p><p>不同任务类型的验收主信号差别很大。查询类任务的成品是信息，验收点是事实是否正确、是否带可回查的证据；草稿类任务的成品是文本，验收点是格式、约束与是否需人工签发；写入类任务的成品是世界状态的变化，验收点必须以服务端状态或回执为准；长任务还要额外看检查点、进度与可恢复性。表 2 把常见任务类型与容易漏掉的反面检查放在一起。</p><div class="table-wrap"><table class="data"><caption>表 2 · 任务类型、验收主信号与容易漏掉的反面检查</caption><thead><tr><th>任务类型</th><th>验收主信号</th><th>示例</th><th>容易漏掉的反面检查</th><th>典型误判</th></tr></thead><tbody><tr><td>只读查询</td><td>事实字段 + 可回查的文档/记录 ID + 时间戳</td><td>订单当前状态、退货政策适用条款</td><td>答案是否来自过期缓存；引文是否真的支持结论</td><td>回答流畅但引用了已下架的政策</td></tr><tr><td>草稿与建议</td><td>格式约束、必须包含的字段、风险评估标签</td><td>给客户的回复草稿、退款说明邮件</td><td>是否误发；是否包含未经确认的承诺</td><td>草稿完成了，但被当成已发送</td></tr><tr><td>可逆写入</td><td>服务端状态、操作回执、幂等键、审计记录</td><td>添加工单备注、修改收货地址</td><td>是否重复执行；是否改了不该改的对象</td><td>接口返回 200，但业务状态仍是旧值</td></tr><tr><td>不可逆写入</td><td>资金/权限/外发记录 + 审批结论 + 收据</td><td>退款、付款、删除数据、对外发邮件</td><td>金额与对象是否精确；是否越过审批；是否能回滚</td><td>“操作成功”但收款方或金额错误</td></tr><tr><td>长任务与批处理</td><td>每项完成计数、检查点、失败项清单、可续跑游标</td><td>批量导出 500 张单据、逐条核对</td><td>漏行、重复行、顺序错位、半途失败被报成全部完成</td><td>只报“导出完成”，未核对行数与合计</td></tr><tr><td>跨系统对账</td><td>两端记录能按主键对齐，差异清单为空或已解释</td><td>门户账单与内部台账对账</td><td>是否用同一批次；金额合计是否独立复算</td><td>页面合计正确，下载文件却是上一批次</td></tr></tbody></table></div><p>验收项要尽量做到“可复算”，而不是“可解释”。例如“退款金额正确”可以拆成 <code>refund.amount_cents == order.paid_cents</code> 与 <code>refund.amount_cents 不超过 20000</code> 两个谓词；“用户在 7 天内可以退”应拆成签收天数与政策窗口两个可读取字段。只有当验收确实依赖人工判断时，才引入评分量表或审批人签核，而且要把判定人、理由与时间写进记录。<strong>不要把“让另一个模型来打分”当成可验证</strong>：模型评分可以作为信号，但不能替代状态核验与人工责任。</p><p>另外，验收应同时覆盖“必须发生”和“绝不能发生”。前者保证任务达成，后者防止副作用：同一订单不得出现两笔成功退款、不得给未授权地址发送文件、不得修改契约外的字段。只写正面验收的系统，经常在“答对了，但顺手做了多余动作”上翻车。禁止项最好由服务端约束或运行时钩子兜底，验收器负责发现和告警，而不是唯一防线。</p><h2 id="可运行-demo-把退款请求编译成任务契约并验收" tabindex="-1">可运行 Demo：把退款请求编译成任务契约并验收 <a class="header-anchor" href="#可运行-demo-把退款请求编译成任务契约并验收" aria-label="Permalink to &quot;可运行 Demo：把退款请求编译成任务契约并验收&quot;">​</a></h2><p>下面这段 Python 只依赖标准库，离线即可运行。它做三件事：先用 <code>validate_contract</code> 检查任务契约是否合格；再用 <code>evaluate</code> 把运行后的世界状态与验收项逐条比对；最后对四个构造的运行结果判定 <code>DONE</code> 或 <code>NOT_DONE</code>。注意 <code>evaluate</code> 完全不读取模型的自然语言回复，它只认退款记录、订单字段与工单回执。</p><pre><code># d01_task_contract.py — 离线可运行；只依赖 Python 标准库
REQUIRED = (&quot;goal&quot;, &quot;inputs&quot;, &quot;allowed_tools&quot;, &quot;acceptance&quot;, &quot;budgets&quot;, &quot;stop_rules&quot;, &quot;escalate_when&quot;)
def validate_contract(c: dict) -&gt; list[str]:
    errs = [f&quot;缺少字段 {k}&quot; for k in REQUIRED if not c.get(k)]
    if len(c.get(&quot;acceptance&quot;, [])) &lt; 2:
        errs.append(&quot;acceptance 至少 2 条，且每条要有可观测信号&quot;)
    for a in c.get(&quot;acceptance&quot;, []):
        if not a.get(&quot;signal&quot;) or not a.get(&quot;check&quot;):
            errs.append(f&quot;验收项 {a.get(&#39;id&#39;, &#39;?&#39;)} 缺少 check/signal&quot;)
    if not any(&quot;budget&quot; in r or &quot;预算&quot; in r for r in c.get(&quot;stop_rules&quot;, [])):
        errs.append(&quot;stop_rules 未覆盖预算耗尽&quot;)
    return errs
def evaluate(c: dict, obs: dict) -&gt; tuple[str, list[str]]:
    &quot;&quot;&quot;按任务契约逐条核验运行后状态；不采信模型的自然语言结论。&quot;&quot;&quot;
    refund, order, ticket = obs.get(&quot;refund&quot;) or {}, obs.get(&quot;order&quot;) or {}, obs.get(&quot;ticket&quot;) or {}
    refund_cents = refund.get(&quot;amount_cents&quot;, 0)
    lines = []
    def chk(cid: str, ok: bool, detail: str) -&gt; bool:
        lines.append(f&quot;{cid} {&#39;PASS&#39; if ok else &#39;FAIL&#39;}  {detail}&quot;)
        return ok
    ok = True
    ok &amp;= chk(&quot;A1&quot;, refund.get(&quot;order_id&quot;) == c[&quot;inputs&quot;][&quot;order_id&quot;] and bool(refund.get(&quot;id&quot;)),
              f&quot;退款记录 order={refund.get(&#39;order_id&#39;)} id={refund.get(&#39;id&#39;)}&quot;)
    ok &amp;= chk(&quot;A2&quot;, refund_cents == order.get(&quot;paid_cents&quot;) and refund_cents &lt;= 20000,
              f&quot;退款 {refund_cents} 分 vs 实付 {order.get(&#39;paid_cents&#39;)} 分，上限 20000 分&quot;)
    ok &amp;= chk(&quot;A3&quot;, any(str(refund.get(&quot;id&quot;)) in x for x in ticket.get(&quot;comments&quot;, [])),
              &quot;工单回执包含退款单号&quot;)
    ok &amp;= chk(&quot;A4&quot;, 0 &lt;= order.get(&quot;days_since_delivery&quot;, 99) &lt;= 7,
              f&quot;签收后 {order.get(&#39;days_since_delivery&#39;)} 天，规则窗口 0–7 天&quot;)
    ok &amp;= chk(&quot;F1&quot;, not obs.get(&quot;duplicate_refund&quot;, False), &quot;未发生重复退款&quot;)
    return (&quot;DONE&quot; if ok else &quot;NOT_DONE&quot;), lines
CONTRACT = {
    &quot;task_id&quot;: &quot;refund-A-1042&quot;,
    &quot;goal&quot;: &quot;为订单 A-1042 发起 129.00 元原路退款，并让工单留下可核验回执&quot;,
    &quot;non_goals&quot;: [&quot;修改收货地址&quot;, &quot;补偿优惠券&quot;],
    &quot;inputs&quot;: {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;reason&quot;: &quot;damaged&quot;, &quot;evidence&quot;: [&quot;img-7f2a&quot;]},
    &quot;allowed_tools&quot;: [&quot;orders.get&quot;, &quot;refund.policy&quot;, &quot;refund.create&quot;, &quot;ticket.comment&quot;],
    &quot;acceptance&quot;: [
        {&quot;id&quot;: &quot;A1&quot;, &quot;check&quot;: &quot;refund exists for order&quot;, &quot;signal&quot;: &quot;refund.id + refund.order_id&quot;},
        {&quot;id&quot;: &quot;A2&quot;, &quot;check&quot;: &quot;amount == paid and amount &lt;= 20000 cents&quot;, &quot;signal&quot;: &quot;refund.amount_cents&quot;},
        {&quot;id&quot;: &quot;A3&quot;, &quot;check&quot;: &quot;ticket receipt mentions refund id&quot;, &quot;signal&quot;: &quot;ticket.comments&quot;},
        {&quot;id&quot;: &quot;A4&quot;, &quot;check&quot;: &quot;delivered within 7 days&quot;, &quot;signal&quot;: &quot;order.days_since_delivery&quot;},
    ],
    &quot;budgets&quot;: {&quot;max_steps&quot;: 6, &quot;max_tool_calls&quot;: 8, &quot;max_cost_units&quot;: 50},
    &quot;stop_rules&quot;: [&quot;全部验收项通过&quot;, &quot;任一验收项无法满足&quot;, &quot;预算耗尽&quot;, &quot;用户取消&quot;],
    &quot;escalate_when&quot;: [&quot;amount &gt; 200 元&quot;, &quot;订单未签收&quot;, &quot;图片证据与描述冲突&quot;, &quot;写接口结果未知&quot;],
}
BASE = {
    &quot;refund&quot;: {&quot;id&quot;: &quot;R-9001&quot;, &quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 12900},
    &quot;order&quot;: {&quot;paid_cents&quot;: 12900, &quot;days_since_delivery&quot;: 5},
    &quot;ticket&quot;: {&quot;comments&quot;: [&quot;[refund] R-9001 created, 129.00 CNY to original channel&quot;]},
    &quot;duplicate_refund&quot;: False,
}
print(&quot;== 1. 任务契约自检 ==&quot;)
print(&quot;contract errors:&quot;, validate_contract(CONTRACT) or &quot;none&quot;)
bad = {**CONTRACT, &quot;acceptance&quot;: CONTRACT[&quot;acceptance&quot;][:1],
       &quot;stop_rules&quot;: [&quot;模型说完成就停止&quot;], &quot;escalate_when&quot;: []}
print(&quot;bad-contract errors:&quot;, validate_contract(bad))
print(&quot;\\n== 2. 运行后验收（以状态为准，不以模型自述为准）==&quot;)
cases = {
    &quot;good&quot;: BASE,
    &quot;no-receipt&quot;: {**BASE, &quot;ticket&quot;: {&quot;comments&quot;: []}},
    &quot;wrong-amount&quot;: {**BASE, &quot;refund&quot;: {**BASE[&quot;refund&quot;], &quot;amount_cents&quot;: 21900}},
    &quot;late&quot;: {**BASE, &quot;order&quot;: {**BASE[&quot;order&quot;], &quot;days_since_delivery&quot;: 9}},
}
for name, obs in cases.items():
    verdict, lines = evaluate(CONTRACT, obs)
    print(f&quot;[{name}] -&gt; {verdict}&quot;)
    for line in lines:
        print(&quot;  &quot; + line)</code></pre><p>在本机用 Python 3.12 运行 <code>python d01_task_contract.py</code>，实际输出如下（文件为便于归档做了少量注释合并，逻辑一致）：</p><pre><code>== 1. 任务契约自检 ==
contract errors: none
bad-contract errors: [&#39;缺少字段 escalate_when&#39;, &#39;acceptance 至少 2 条，且每条要有可观测信号&#39;, &#39;stop_rules 未覆盖预算耗尽&#39;]
== 2. 运行后验收（以状态为准，不以模型自述为准）==
[good] -&gt; DONE
  A1 PASS  退款记录 order=A-1042 id=R-9001
  A2 PASS  退款 12900 分 vs 实付 12900 分，上限 20000 分
  A3 PASS  工单回执包含退款单号
  A4 PASS  签收后 5 天，规则窗口 0–7 天
  F1 PASS  未发生重复退款
[no-receipt] -&gt; NOT_DONE
  A1 PASS  退款记录 order=A-1042 id=R-9001
  A2 PASS  退款 12900 分 vs 实付 12900 分，上限 20000 分
  A3 FAIL  工单回执包含退款单号
  A4 PASS  签收后 5 天，规则窗口 0–7 天
  F1 PASS  未发生重复退款
[wrong-amount] -&gt; NOT_DONE
  A1 PASS  退款记录 order=A-1042 id=R-9001
  A2 FAIL  退款 21900 分 vs 实付 12900 分，上限 20000 分
  A3 PASS  工单回执包含退款单号
  A4 PASS  签收后 5 天，规则窗口 0–7 天
  F1 PASS  未发生重复退款
[late] -&gt; NOT_DONE
  A1 PASS  退款记录 order=A-1042 id=R-9001
  A2 PASS  退款 12900 分 vs 实付 12900 分，上限 20000 分
  A3 PASS  工单回执包含退款单号
  A4 FAIL  签收后 9 天，规则窗口 0–7 天
  F1 PASS  未发生重复退款</code></pre><p>逐段读这份输出，可以得到三点与真实系统一致的结论。第一，<code>good</code> 之所以是 <code>DONE</code>，不是因为模型说“完成了”，而是五条可读取的状态全部成立；如果删掉工单回执（<code>no-receipt</code>），退款已经发生但任务并未闭环，系统应返回 <code>NOT_DONE</code> 并提示补写回执，而不是假装完成。第二，金额错误（<code>wrong-amount</code>）与超出售后期（<code>late</code>）各自只触发一条失败，输出能直接指出缺口，便于后续重试、补证或转人工；缺少这种逐项明细，线上只能看到一句笼统的“失败”。第三，<code>bad-contract</code> 在运行前就拦住了三种结构性缺陷：升级条件缺失、验收项不足、停止规则没有覆盖预算。把问题挡在运行前，比等模型跑完再排查便宜得多。</p><p>这个 Demo 是“契约 + 验收器”的最小切片，不包含真实工具执行、模型决策与持久化。接到生产时，<code>evaluate</code> 应读取权威数据源（订单库、支付回执、工单库），而不是运行时的内存字典；<code>validate_contract</code> 还应检查工具名是否在注册表中、验收信号是否可取值、预算是否大于零；验收失败后的动作（补做、重试、转人工、退回）也应由状态机决定。可复用的思想是：<strong>契约先行、状态判定、缺口可见</strong>。</p><h2 id="从契约到运行时-预算、停止与升级" tabindex="-1">从契约到运行时：预算、停止与升级 <a class="header-anchor" href="#从契约到运行时-预算、停止与升级" aria-label="Permalink to &quot;从契约到运行时：预算、停止与升级&quot;">​</a></h2><p>任务契约如果只写在文档里，很快会和运行时代码脱节。建议让运行时在启动时读取契约，并把它编译成三组对象：给模型的指令与可用工具、给执行器的权限与预算、给验收器的检查函数表。每轮决策前，运行时先检查预算与截止时间；每轮工具调用前，先检查工具白名单、参数是否越界、是否触发审批；结束时，先跑验收器决定终态，再生成用户可读的说明。契约变更必须由宿主发起并留版本，不允许模型在对话中“自己改验收标准”。</p><div class="table-wrap"><table class="data"><caption>表 3 · 停止与升级规则的触发条件、运行时动作与输出（示例取值）</caption><thead><tr><th>规则类别</th><th>触发条件</th><th>运行时动作</th><th>终态与输出</th></tr></thead><tbody><tr><td>完成</td><td>全部验收项通过，且禁止项未发生</td><td>保存证据、关闭任务</td><td>DONE，附验收明细与回执编号</td></tr><tr><td>验收不可满足</td><td>证据显示订单未签收、超出政策窗口或凭证冲突</td><td>停止写操作，生成缺口清单</td><td>NEEDS_HUMAN，说明哪条验收不过与所需材料</td></tr><tr><td>预算耗尽</td><td>步数、工具执行次数、成本或墙钟达到上限</td><td>关闭探索类工具，允许收尾与总结</td><td>BUDGET_EXCEEDED，返回部分结果与未完成项</td></tr><tr><td>需要授权</td><td>金额超限、跨渠道退款、批量操作、外发数据</td><td>暂停，生成绑定动作与参数的审批请求</td><td>PENDING_APPROVAL，展示对象、金额与影响</td></tr><tr><td>写结果未知</td><td>退款接口超时或连接中断，无法确认是否提交</td><td>用幂等键重放或查询回执，不发起新写入</td><td>先查证；仍未知则 NEEDS_HUMAN，禁止报成功</td></tr><tr><td>用户取消</td><td>用户主动停止或撤单</td><td>传播取消，尽量停止后续工具，保存检查点</td><td>CANCELLED，说明已完成副作用与是否需回滚</td></tr></tbody></table></div><p>预算和验收要相互配合，而不是二选一。只有验收没有预算，模型可能为了凑齐验收项反复试探；只有预算没有验收，系统会在步数内“跑完就算完成”。一个实用的做法是让验收项带“必需/可选”标记：必需项无法通过时停止并升级；可选项超预算时可以在部分结果里注明。还要在预算消耗到约 70%–80% 时切换到收尾姿态：要求模型优先给出已有证据支持的结论、列出缺口，而不是继续开新查询。</p><p>升级条件必须带上下文才可用。写“金额超限时转人工”没有意义，人工并不知道该批什么。可执行的升级载荷至少要包含：触发规则、涉及对象与金额、已经执行的写操作及回执、缺失或冲突的证据、建议的下一步、任务剩余预算，以及“未经确认前不要执行”的动作清单。升级不是失败的同义词；它是运行时承认“这件事超出自动决策边界”的正式出口。关于确认界面与接管流程，见<a href="/agent/01-foundations/06-human-in-the-loop.html">人工在环：确认、接管与升级</a>；关于状态机的终止条件，见<a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环</a>。</p><h2 id="失效反例-回复-已处理-订单却还在待处理" tabindex="-1">失效反例：回复“已处理”，订单却还在待处理 <a class="header-anchor" href="#失效反例-回复-已处理-订单却还在待处理" aria-label="Permalink to &quot;失效反例：回复“已处理”，订单却还在待处理&quot;">​</a></h2><p><strong>现象。</strong> 某售后 Agent 收到“耳机坏了想退款”的工单，查完订单与政策后回复：“您的订单签收 5 天，符合退货条件，请在订单页发起申请。”回复礼貌、政策引用正确，工单却被 Agent 标记为“已处理”。三天后客户再次来信，退款记录不存在，订单仍是待处理。抽查当月 200 条类似工单，有 14 条都是“给了正确建议但没有执行”，另有 3 条是执行了退款却没有写工单回执；系统层面只看“最终回复非空”就判定成功。</p><p><strong>根因。</strong> 任务契约写的是“帮用户处理退款”，验收只检查“是否给出完整答复”，没有一条指向退款记录；工具清单里虽然有 <code>refund.create</code>，但模型认为“告知用户自行申请”也算完成；没有“必须执行”的约束，也没有“不得把建议当完成”的规则。更隐蔽的是，工单系统只在回复生成后检查文本长度与关键词，于是“符合退货条件”“退款”这些词反而让它通过。失败并不是模型不会调工具，而是任务模型没有把“完成”锚定在可验证结果上。</p><p><strong>验证。</strong> 回放失败轨迹：整段过程没有 <code>refund.create</code> 调用；订单服务查询确认无退款记录；验收器若按“状态型验收”执行会返回 <code>A1 FAIL、A3 FAIL</code>。再抽 5 条成功工单对照，成功案例都有退款回执且工单评论引用了退款单号。把验收改成状态型后重放，这 17 条失败全部能被拦住。注意这里不是追求“100% 自动退款”：对于超期、无凭证的工单，正确终态应是 <code>NEEDS_HUMAN</code>，而不是让 Agent 硬答。</p><p><strong>对策。</strong> 第一，把目标改为结果导向：“为符合条件且风险在阈值内的订单发起退款，并留下工单回执；不符合条件的生成转人工单”。第二，验收改为读取退款记录与工单回执，且至少有一项“必须发生”的写入。第三，为只读与写入设置不同流程：除非触发升级，<code>refund.create</code> 是必需动作，不能只靠答复交差。第四，把“禁止项”写清：不得把草稿当发送，不得在无回执时标记完成。第五，验收器与工单状态机联动：只有 <code>evaluate</code> 返回 <code>DONE</code> 才能把工单置为已处理。修复后再次注入“模型只给建议”的轨迹，系统应返回 <code>NOT_DONE</code> 并把工单留在待处理队列，重复 20 次无漏判。</p><div class="callout warn"><div class="callout-title">不要让模型自己判断“我完成了”</div><p>模型自述、页面提示、接口 200 都只是线索，不是验收结论。验收器必须能读到独立于模型输出的状态与证据；如果实在读不到，就把该验收项标为“需人工核验”，而不是默认通过。</p></div><h2 id="任务建模评审检查清单" tabindex="-1">任务建模评审检查清单 <a class="header-anchor" href="#任务建模评审检查清单" aria-label="Permalink to &quot;任务建模评审检查清单&quot;">​</a></h2><p>下面的清单可以带进需求评审或上线前检查。它不要求每项都写进 JSON，但每一项都应有明确答案；没有答案的地方，就是上线后的故障点。</p><ol class="steps"><li><strong>目标能否用“对象 + 动作 + 结果”复述？</strong>能让第三方仅凭契约判断是否完成；能量化就写数值与单位，例如金额、条数、期限。</li><li><strong>输入字段是否列全，来源与缺失策略是否明确？</strong>标注哪些字段来自用户、工单、附件或外部系统；缺字段时该追问还是按假设继续，写进 \`clarify_when\` 或“未知与假设”。</li><li><strong>工具是否最小化，写操作是否有幂等与审批？</strong>只开放完成该任务必需的只读与写入工具；不可逆动作必须带幂等键与审批规则，而非只写提示词。</li><li><strong>验收是否至少有一条状态型信号？</strong>逐条检查对象、谓词、信号来源与判定时机；拒绝“回答合理”“用户满意”这类无法复算的条目，除非引入人工量表。</li><li><strong>停止规则与预算是否齐全？</strong>覆盖完成、无法满足、预算耗尽、用户取消；写明超限后的收尾输出，以及升级条件所需的上下文载荷。</li><li><strong>禁止项与越界场景是否覆盖？</strong>至少覆盖重复副作用、越权对象、外发数据、契约范围外的“好心补偿”；并在服务端与运行时各有一道防线。</li><li><strong>契约是否版本化、所有权是否清晰？</strong>契约与运行轨迹一起存证；模型不能修改验收、预算或权限；变更走宿主评审并保留新旧版本。</li><li><strong>是否为每条验收项准备了失败路径测试？</strong>至少包含“少回执、金额错、超期、重复提交、工具超时”等反例，并对失败终态与副作用次数做断言。</li></ol><p>任务建模不会让模型更聪明，但会显著降低系统的不可解释性。一个被清楚定义的“做不成”，比一个含混的“做完了”更有价值。后续的失败分类、人工审批与运行时调度，都是在这份契约上继续加固。若想先了解 Agent 与普通聊天机器人的区别，可回到<a href="/agent/01-foundations/01-what-is-an-agent.html">什么是 Agent</a>；若想直接看任务如何被拆成可调用的工具，建议接着读<a href="/agent/02-model-interface/02-tool-calling-structured-output.html">工具调用与结构化输出</a>与<a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。任务契约的字段命名、验收方式由本文提出，是工程模板而非某个框架的标准；工具调用格式、结构化输出能力与运行时约束随厂商和版本变化，落地时以官方文档为准。本页不提供具体模型、价格或性能承诺。</p><ul><li><strong>[A] JSON Schema 官方规范</strong>（json-schema.org）：用于约束任务契约、工具入参与结构化输出的字段、类型与必填项；具体草案版本与关键字支持以官方文档为准。</li><li><strong>[A] OpenAI 官方文档：Function calling 与 Structured outputs</strong>（platform.openai.com/docs）：用于核对工具声明、参数 schema 与结构化返回的基本形态；字段与支持范围以截至 2026-12 的官方文档为准。</li><li><strong>[A] Anthropic 官方文档：Tool use（Messages API）</strong>（platform.claude.com/docs）：用于核对工具提案、执行与结果回传的闭环，以及工具参数校验的工程约定。</li><li><strong>[B] Anthropic 工程博客《Building effective agents》（2024-12）</strong>：用于“先简单后复杂”、明确停止条件、把工具接口当作契约等实践建议；属于工程经验，不是规范。</li><li><strong>[B] OpenAI《A practical guide to building agents》（2025）</strong>：用于 guardrails、单 Agent 优先、人工介入与工具风险的实践框架；不构成本页验收器实现的背书。</li><li><strong>[C] Yao, S. et al.《ReAct: Synergizing Reasoning and Acting in Language Models》（2022；ICLR 2023）</strong>；<strong>Jimenez, C. E. et al.《SWE-bench: Can Language Models Resolve Real-World GitHub Issues?》（ICLR 2024）</strong>。前者支撑“推理—行动—观察”循环，后者说明以可验证结果评测真实任务的重要性；本页不引用其具体分数。</li><li><strong>[D] 本页的退款场景、订单 A-1042、129.00 元、200 元阈值、预算取值与 Demo 输出</strong>：均为教学构造与脚本实跑结果，不代表任何厂商系统或真实业务规则；阈值与验收项需按实际风险、SLA 与合规要求重新评审。</li></ul><p>边界说明：本页聚焦“任务怎样被定义与验收”，不展开真实模型调用、工具执行器、状态持久化与评测数据集构建；这些分别在<a href="/agent/02-model-interface/02-tool-calling-structured-output.html">工具调用与结构化输出</a>、<a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环</a>、<a href="/agent/05-evaluation-safety/01-evals.html">评测：数据集、轨迹与回归门禁</a>中讨论。任务契约不是法律或安全合规文件的替代品；涉及资金、隐私与外部副作用的流程仍需结合组织审批与适用法规独立评审。</p>`,45)])])}const p=o(n,[["render",a]]);export{g as __pageData,p as default};
