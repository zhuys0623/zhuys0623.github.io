import{_ as o,o as e,c as u,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"模型路由、降级与多供应商容灾","description":"按能力硬约束、质量门槛、成本与延迟做模型路由，讲清重试、切换、熔断与转人工的降级阶梯和静默降智的检测，并用可运行的离线路由 Demo 对比健康、主路由故障与全部不可用三种场景。","frontmatter":{"title":"模型路由、降级与多供应商容灾","description":"按能力硬约束、质量门槛、成本与延迟做模型路由，讲清重试、切换、熔断与转人工的降级阶梯和静默降智的检测，并用可运行的离线路由 Demo 对比健康、主路由故障与全部不可用三种场景。","outline":[2,3]},"headers":[],"relativePath":"agent/02-model-interface/07-model-routing-fallback.md","filePath":"agent/02-model-interface/07-model-routing-fallback.md","lastUpdated":1798101588000}'),a={name:"agent/02-model-interface/07-model-routing-fallback.md"};function d(r,t,l,q,s,i){return e(),u("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">Agent · 02 模型接口与上下文 · 模型路由与容灾</div><h1>模型路由、降级与多供应商容灾</h1><p class="doc-lead"> 单供应商、单模型的 Agent 看起来最简单，直到一次区域性故障或限流把它打停；于是团队加一条“便宜备用模型”兜底，结果备用模型不会正确调用工具、上下文窗口不够，或者把高风险退款按低质量回答“完成”了。路由不只是价格比较：它要先满足能力硬约束与风险质量门槛，再在成本与延迟之间取舍；降级要有阶梯、熔断与转人工出口，切换后还要证明质量没有悄悄变差。本页用一个 30 任务的离线路由 Demo，对比健康、主路由故障与全部不可用三种场景下的安全降级与静默降智。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-MODEL-07</span><span class="chip">维度：02 · 模型接口与上下文</span><span class="chip tone-brand">对象：模型路由 / 降级 / 容灾</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>能力与质量门槛是硬约束，成本与延迟是软目标</strong>：支持的模态、工具调用、结构化输出、上下文长度、数据驻留不满足，价格再低也不能选；高风险任务低于质量门槛就转人工，不静默降级。</li><li><strong>降级要有阶梯与熔断</strong>：先按错误类型决定重试、换路由、压缩上下文还是升级；熔断要按路由、按错误分类，冷却后半开探测，避免重试风暴与全局雪崩。</li><li><strong>切供应商前先验契约，切完要验质量</strong>：tool call、流式事件、schema、拒绝行为与 tokenizer 都可能不同；记录实际生效的路由，用分任务类型的回归集证明降级后的质量可接受。</li></ul></div><h2 id="路由不是-便宜模型兜底" tabindex="-1">路由不是“便宜模型兜底” <a class="header-anchor" href="#路由不是-便宜模型兜底" aria-label="Permalink to &quot;路由不是“便宜模型兜底”&quot;">​</a></h2><p>一个常见的上线配置是：主模型处理全部任务；主模型超时或报错时切到备用模型；为了省钱，再把一类简单问答路由到小模型。第一版能跑，第二周开始出现三类问题。第一类是<strong>能力错配</strong>：备用模型没有视觉能力，图片任务被静默降级成纯文本描述；或者对并行工具调用、严格 JSON schema 的支持与主模型不同，适配层解析失败，Agent 以为“模型没有调用工具”，直接给出答案。第二类是<strong>静默降智</strong>：高风险退款被切到便宜模型，回答看起来合理、甚至更流畅，但遗漏政策条件或金额校验；系统只记录“完成”，没有记录“实际用了哪个路由、为什么”。第三类是<strong>可用性放大</strong>：主模型限流后所有请求同时切到备用模型，把备用也打满，重试与切换叠加成重试风暴。</p><p>所以，模型路由（model routing）应被当作一个控制面来设计，而不是散落在业务代码里的几个 <code>if</code>。它至少负责四件事：按任务选择<strong>合格</strong>的路由；在故障时按规则降级；保护下游与自身资源（熔断、限流、预算）；留下可审计的决策依据（为什么选它、为什么切它、是否低于门槛）。多供应商容灾则是它的延伸：不同供应商的接口与能力并不等价，需要适配层与契约测试，否则“备用”只是多了一个会报错的端点。</p><div class="table-wrap"><table class="data"><caption>表 1 · 模型路由的硬约束与软目标（前四类不满足即淘汰，后四类用于排序与治理）</caption><thead><tr><th>类别</th><th>约束</th><th>检查方式</th><th>不满足时的后果</th></tr></thead><tbody><tr><td>硬约束：能力</td><td>工具调用、并行工具、结构化输出、视觉/音频、长上下文、流式能力</td><td>能力清单 + 每次发布跑契约测试；超长输入先估算 token</td><td>调用失败、工具不执行、图片丢失、截断后自责</td></tr><tr><td>硬约束：质量门槛</td><td>按任务类型与风险等级设定的最低通过率/评审阈值</td><td>按切片维护的离线回归集；定期重跑；高风险任务单独切片</td><td>静默降智：看似完成，实则错误或漏条件</td></tr><tr><td>硬约束：合规与数据</td><td>数据驻留、是否允许训练、日志/保留政策、租户隔离、区域</td><td>供应商协议与配置审查；路由按租户/区域限制</td><td>合规事故，无法靠提示词补救</td></tr><tr><td>硬约束：工具与副作用</td><td>是否支持幂等键、工具白名单、审批后执行、写后回执</td><td>端到端用例覆盖“读—写—验收”</td><td>重复写入、未审批执行、验收缺失</td></tr><tr><td>软目标：成本</td><td>输入、缓存、输出、工具与重试的综合单位成本</td><td>按任务 token 与缓存命中估算；按成功任务核算</td><td>表面单价低，重试/失败后总成本高</td></tr><tr><td>软目标：延迟</td><td>首 token、p50/p95 总时长、与用户等待预算的匹配</td><td>线上直方图；按任务类型的 SLA</td><td>简单任务被迫排队；交互体验差</td></tr><tr><td>软目标：可用性</td><td>限流、历史故障、区域冗余、配额与并发上限</td><td>熔断器、排队与降级演练；关注供应商状态页与自身指标</td><td>单点故障、重试风暴、配额被打满</td></tr><tr><td>软目标：可运维性</td><td>可观测字段、错误语义、配额申请、版本升级与回滚</td><td>接入清单与灰度；记录实际生效模型与版本</td><td>故障时定位慢、供应商锁定</td></tr></tbody></table></div><h2 id="路由策略-先过门槛-再做排序" tabindex="-1">路由策略：先过门槛，再做排序 <a class="header-anchor" href="#路由策略-先过门槛-再做排序" aria-label="Permalink to &quot;路由策略：先过门槛，再做排序&quot;">​</a></h2><p>路由的第一原则是<strong>过滤，而不是加权平均</strong>。一条简单的加权公式可能让“成本便宜但缺少工具能力”的路由因为总分高而胜出；对 Agent 来说，能力缺失是 0 与 1 的差别，不是 80 分与 90 分的差别。先按硬约束过滤：能力集合是否覆盖、上下文是否够、质量是否达到该风险等级的最低门槛、合规区域是否匹配；再在合格集合里按成本、延迟、历史稳定性排序。质量门槛不应只有一个全局数字：FAQ 与“写退款”的错误代价不同，前者可以用 0.80 门槛的均衡模型，后者需要更高门槛与更强的验收，甚至只允许主路由。</p><p><strong>质量门槛必须按任务切片定义，而不是按模型平均分定义。</strong> 一个模型在通用问答上 0.9，不代表在“工具调用参数合法性”“引用支持”“多步政策推理”上也有 0.9；平均分会被大量容易样本拉高。因此，路由元数据里应包含各切片的通过率与失败类型，而任务应声明自己属于哪个切片、风险等级与最低门槛。这个门槛由业务与评测共同设定，并随版本更新；模型发布或路由切换时重新跑该切片的回归集。Demo 中的 <code>min_quality</code> 就是这种门槛的简化：它不需要对应某个真实模型，只表达“低于此值不应接这类任务”。</p><p><strong>高风险任务不应拥有廉价兜底。</strong> 如果任务的最低质量门槛高于所有可用备用路由，正确行为是转人工、排队等待主路由恢复或返回可重试失败，而不是“先用便宜模型答了再说”。这与可用性目标冲突时，应由业务显式决定：可以接受延迟，但不能接受静默降智。实操上，为高风险任务设置更严格的回退策略：只允许已验证的等价路由；需要双人审批或至少保留“未采用主路由”的标记；若输出将触发写入，执行前仍走人工确认或验收器。对低风险只读任务，才可以使用成本更低的回退。</p><p><strong>延迟预算与成本目标也应分层。</strong> 交互式问答可以接受 2 秒内返回，批处理也许能等 30 秒；但“延迟预算”不能只看平均值，p95 与首 token 时间更影响体验。若低成本路由的 p95 已超过预算，就应将一部分任务固定在更贵但更快的路由，或者采用异步队列。需要注意：<strong>不要把一次请求同时发给两个模型“取最快”作为默认方案</strong>，除非任务只读且预算明确允许：双发会放大成本，写入类任务还可能出现两路都调用工具的竞态。</p><h2 id="降级阶梯-重试、切路由、降能力、转人工" tabindex="-1">降级阶梯：重试、切路由、降能力、转人工 <a class="header-anchor" href="#降级阶梯-重试、切路由、降能力、转人工" aria-label="Permalink to &quot;降级阶梯：重试、切路由、降能力、转人工&quot;">​</a></h2><p>降级不是一个“失败就换备用”的动作，而是一组按错误类型分支的处置。限流（429）通常优先重试并尊重 <code>Retry-After</code>，而不是立刻切走；服务端 5xx、连接超时在幂等前提下可以有限重试，再按路由切换；上下文超限应先确认是输入估计错误、历史膨胀还是路由能力不足，优先压缩或换长上下文路由；结构化输出/schema 校验失败，优先用更严格约束重试一次，再换路由；模型拒绝或策略拦截不能通过“换一家供应商再问一次”绕过，应记录并升级；工具契约不匹配（例如备用不支持并行工具）应在路由前就被能力清单挡住。表 2 给出常见故障的处置矩阵。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常见故障的错误分类、重试与降级动作（仅示意；实际状态码与语义以各供应商文档为准）</caption><thead><tr><th>故障类型</th><th>典型信号</th><th>是否重试</th><th>路由 / 降级动作</th><th>注意点</th></tr></thead><tbody><tr><td>限流</td><td>429、配额耗尽、并发达上限</td><td>是：退避 + 抖动；尊重 Retry-After</td><td>重试仍失败则切到有配额的路由或排队</td><td>切换前看备用配额；避免所有请求同时挤向备用</td></tr><tr><td>服务端故障 / 超时</td><td>5xx、连接超时、流中断</td><td>只读可有限重试；写操作先查回执</td><td>熔断后切备用；写操作未知结果不得盲重试</td><td>流式响应中断按[流式恢复](/agent/02-model-interface/05-streaming-interruptions.html)处理</td></tr><tr><td>上下文超限</td><td>context length exceeded、token 估算超窗</td><td>否（原样重试无意义）</td><td>压缩/裁剪后重试，或切长上下文路由；仍不行则拆任务</td><td>裁剪不能丢验收条件与关键证据</td></tr><tr><td>schema / 工具参数错误</td><td>JSON 解析失败、必填字段缺失、工具名非法</td><td>可带修复提示重试一次</td><td>换更擅长工具调用的路由；仍失败转人工或终止</td><td>不要用宽松修复器补字段；写操作需幂等</td></tr><tr><td>内容拒绝</td><td>模型按政策拒答、安全拦截</td><td>否</td><td>记录原因；在允许范围内改写需求或升级人工</td><td>不得以切换供应商规避安全策略</td></tr><tr><td>能力不匹配</td><td>备用不支持视觉、并行工具、严格 schema</td><td>不应发生</td><td>路由前用能力清单拦截；改用具备能力且过门槛的路由</td><td>契约测试覆盖真实工具调用与流式格式</td></tr><tr><td>质量不达标</td><td>回归/抽检显示低于门槛、验收失败率升高</td><td>否</td><td>把该路由移出该切片；高风险任务转人工</td><td>质量回归要按任务切片，不能只看整体平均</td></tr></tbody></table></div><p>熔断器（circuit breaker）是防止故障扩散的关键。它按路由统计连续失败或时间窗内失败率，达到阈值后进入打开状态，在冷却期内不再尝试；冷却结束进入半开状态，允许多个探测请求，成功则关闭，失败则重新打开。几个实现细节决定它是否好用。第一，<strong>按错误分类计数</strong>：400 参数错误、schema 错误、内容拒绝不是路由故障，不应把熔断器打开；只统计瞬时错误与供应商故障。第二，<strong>冷却是按时间还是按请求</strong>：生产应按时间（如 30 秒），Demo 为了可复现用请求序号；半开探测要限流，避免瞬间放太多。第三，<strong>熔断不等于放弃</strong>：打开期间请求要按降级阶梯走，不能无限重试；要有全局预算与队列。第四，<strong>观测</strong>：记录每个路由的失败计数、打开/半开/关闭转换、被跳过次数，以及 fallback 率。第五，<strong>多租户公平</strong>：某个租户的坏请求不应把熔断器打穿，必要时按租户/任务类型分桶。</p><p>多供应商容灾还多一层“接口契约适配”。不同供应商的请求字段、工具调用结构、流式事件名、结构化输出约束、停止原因、错误码、tokenizer 与缓存语义都不同。适配层要把这些差异归一化，并为每个供应商跑契约测试：一次真实工具调用是否成功闭环、并行调用是否都能配对、流式中断如何处理、超长输入是否被拒绝、结构化输出是否真的满足 schema。供应商切换也要有配额与准入流程：临时加开账号并不能解决配额、合规或工具能力问题。上线前做故障演练：切备用、切回主、单区域不可用、限流、部分工具失败，确认系统能降级并恢复，而不是只在事故当天第一次试。</p><h2 id="可运行-demo-路由、熔断与静默降级检测" tabindex="-1">可运行 Demo：路由、熔断与静默降级检测 <a class="header-anchor" href="#可运行-demo-路由、熔断与静默降级检测" aria-label="Permalink to &quot;可运行 Demo：路由、熔断与静默降级检测&quot;">​</a></h2><p>路由的配置形状可以像下面这样：路由声明成本、延迟、实测质量与能力；任务类型声明能力、质量门槛、延迟预算与风险等级；熔断参数也作为策略配置的一部分被版本化。注意 <code>quality</code> 不是模型自报，而是按任务切片跑回归得到的估计，需要随版本更新。启动时应校验配置完整性，例如高风险任务的回退集合不能为空，不能出现“所有路由都低于门槛却仍允许自动回退”的配置。</p><pre><code>{
  &quot;routes&quot;: {
    &quot;primary&quot;:  {&quot;cost_per_task&quot;: 10.0, &quot;latency_p95_ms&quot;: 1200, &quot;quality&quot;: 0.95, &quot;caps&quot;: [&quot;tools&quot;, &quot;long_context&quot;, &quot;vision&quot;]},
    &quot;backup&quot;:   {&quot;cost_per_task&quot;: 8.0,  &quot;latency_p95_ms&quot;: 1500, &quot;quality&quot;: 0.92, &quot;caps&quot;: [&quot;tools&quot;, &quot;long_context&quot;, &quot;vision&quot;]},
    &quot;balanced&quot;: {&quot;cost_per_task&quot;: 4.0,  &quot;latency_p95_ms&quot;: 800,  &quot;quality&quot;: 0.88, &quot;caps&quot;: [&quot;tools&quot;, &quot;long_context&quot;]},
    &quot;local&quot;:    {&quot;cost_per_task&quot;: 0.5,  &quot;latency_p95_ms&quot;: 900,  &quot;quality&quot;: 0.70, &quot;caps&quot;: [&quot;tools&quot;]}
  },
  &quot;task_policies&quot;: {
    &quot;faq&quot;:          {&quot;caps&quot;: [],       &quot;min_quality&quot;: 0.80, &quot;budget_ms&quot;: 2000, &quot;risk&quot;: &quot;low&quot;},
    &quot;orders&quot;:       {&quot;caps&quot;: [&quot;tools&quot;], &quot;min_quality&quot;: 0.85, &quot;budget_ms&quot;: 2000, &quot;risk&quot;: &quot;low&quot;},
    &quot;refund_write&quot;: {&quot;caps&quot;: [&quot;tools&quot;], &quot;min_quality&quot;: 0.93, &quot;budget_ms&quot;: 3000, &quot;risk&quot;: &quot;high&quot;}
  },
  &quot;breakers&quot;: {&quot;failure_threshold&quot;: 3, &quot;cooldown_requests&quot;: 6, &quot;half_open_probes&quot;: 1}
}</code></pre><p>下面的脚本模拟 30 个任务、4 条虚构路由（<code>local</code>、<code>balanced</code>、<code>backup</code>、<code>primary</code>）和三种故障场景。路由先按能力、延迟预算与质量门槛过滤，再按成本排序；熔断阈值为连续 3 次失败，冷却 6 个任务序号，冷却后允许探测。脚本同时运行两种策略：<code>safe</code> 的备用路由仍遵守质量门槛；<code>naive</code> 的备用选择只按能力和成本，不校验质量门槛。这样可以直接看到“完成数”背后的差别。质量值、成本与任务分布均为教学构造，不代表任何真实模型或报价；脚本只依赖标准库。</p><pre><code># d06_model_router.py — 离线模型路由与熔断模拟；只依赖 Python 标准库
from collections import Counter
ROUTES = {
    &quot;local&quot;:    {&quot;cost&quot;: 0.5, &quot;latency&quot;: 900,  &quot;quality&quot;: 0.70, &quot;caps&quot;: {&quot;tools&quot;}},
    &quot;balanced&quot;: {&quot;cost&quot;: 4.0, &quot;latency&quot;: 800,  &quot;quality&quot;: 0.88, &quot;caps&quot;: {&quot;tools&quot;, &quot;long_context&quot;}},
    &quot;backup&quot;:   {&quot;cost&quot;: 8.0, &quot;latency&quot;: 1500, &quot;quality&quot;: 0.92, &quot;caps&quot;: {&quot;tools&quot;, &quot;long_context&quot;, &quot;vision&quot;}},
    &quot;primary&quot;:  {&quot;cost&quot;: 10.0, &quot;latency&quot;: 1200, &quot;quality&quot;: 0.95, &quot;caps&quot;: {&quot;tools&quot;, &quot;long_context&quot;, &quot;vision&quot;}},
}
TASK_TYPES = {
    &quot;faq&quot;:          {&quot;caps&quot;: set(),                 &quot;min_quality&quot;: 0.80, &quot;budget_ms&quot;: 2000, &quot;risk&quot;: &quot;low&quot;},
    &quot;orders&quot;:       {&quot;caps&quot;: {&quot;tools&quot;},             &quot;min_quality&quot;: 0.85, &quot;budget_ms&quot;: 2000, &quot;risk&quot;: &quot;low&quot;},
    &quot;longdoc&quot;:      {&quot;caps&quot;: {&quot;long_context&quot;},      &quot;min_quality&quot;: 0.90, &quot;budget_ms&quot;: 2500, &quot;risk&quot;: &quot;low&quot;},
    &quot;vision&quot;:       {&quot;caps&quot;: {&quot;vision&quot;},            &quot;min_quality&quot;: 0.90, &quot;budget_ms&quot;: 2500, &quot;risk&quot;: &quot;low&quot;},
    &quot;refund_write&quot;: {&quot;caps&quot;: {&quot;tools&quot;},             &quot;min_quality&quot;: 0.93, &quot;budget_ms&quot;: 3000, &quot;risk&quot;: &quot;high&quot;},
}
TASKS = ([{&quot;id&quot;: f&quot;T-{i + 1:02d}&quot;, &quot;type&quot;: &quot;faq&quot;} for i in range(10)]
         + [{&quot;id&quot;: f&quot;T-{i + 11:02d}&quot;, &quot;type&quot;: &quot;orders&quot;} for i in range(8)]
         + [{&quot;id&quot;: f&quot;T-{i + 19:02d}&quot;, &quot;type&quot;: &quot;longdoc&quot;} for i in range(4)]
         + [{&quot;id&quot;: f&quot;T-{i + 23:02d}&quot;, &quot;type&quot;: &quot;vision&quot;} for i in range(4)]
         + [{&quot;id&quot;: f&quot;T-{i + 27:02d}&quot;, &quot;type&quot;: &quot;refund_write&quot;} for i in range(4)])
def eligible(task, route, ignore_quality=False):
    spec, t = ROUTES[route], TASK_TYPES[task[&quot;type&quot;]]
    if not t[&quot;caps&quot;] &lt;= spec[&quot;caps&quot;] or spec[&quot;latency&quot;] &gt; t[&quot;budget_ms&quot;]:
        return False
    return ignore_quality or spec[&quot;quality&quot;] &gt;= t[&quot;min_quality&quot;]
def pick(task, exclude=(), ignore_quality=False):
    for name, spec in sorted(ROUTES.items(), key=lambda kv: (kv[1][&quot;cost&quot;], kv[1][&quot;latency&quot;])):
        if name not in exclude and eligible(task, name, ignore_quality):
            return name
    return None
class Breaker:
    def __init__(self, threshold=3, cooldown=6):
        self.threshold, self.cooldown = threshold, cooldown
        self.fails, self.open_until = {}, {}
    def allow(self, route, idx):
        return idx &gt;= self.open_until.get(route, -1)
    def record(self, route, idx, ok):
        if ok:
            self.fails[route] = 0
            self.open_until.pop(route, None)
        else:
            self.fails[route] = self.fails.get(route, 0) + 1
            if self.fails[route] &gt;= self.threshold:
                self.open_until[route] = idx + self.cooldown
def simulate(fail_sets, naive=False):
    breaker = Breaker()
    counts, completed, human, fallback, silent = Counter(), 0, 0, 0, 0
    cost = latency_sum = 0.0
    refund_trace = []
    for idx, task in enumerate(TASKS):
        t = TASK_TYPES[task[&quot;type&quot;]]
        first = pick(task)
        tried, route, cand = set(), None, first
        while cand is not None and cand not in tried:
            if not breaker.allow(cand, idx):
                tried.add(cand)
                cand = pick(task, tried, ignore_quality=naive)
                continue
            tried.add(cand)
            if idx in fail_sets.get(cand, set()):
                breaker.record(cand, idx, False)
                cand = pick(task, tried, ignore_quality=naive)
                continue
            breaker.record(cand, idx, True)
            route = cand
            break
        if route is None:
            human += 1
        else:
            completed += 1
            counts[route] += 1
            cost += ROUTES[route][&quot;cost&quot;]
            latency_sum += ROUTES[route][&quot;latency&quot;]
            if ROUTES[route][&quot;quality&quot;] &lt; t[&quot;min_quality&quot;]:
                silent += 1
            if route != first:
                fallback += 1
        if task[&quot;type&quot;] == &quot;refund_write&quot;:
            refund_trace.append((task[&quot;id&quot;], route or &quot;NEEDS_HUMAN&quot;))
    tag = &quot;naive&quot; if naive else &quot;safe&quot;
    avg = latency_sum / completed if completed else 0
    print(f&quot;{tag:&lt;5} completed={completed:&gt;2} human={human} fallback={fallback} &quot;
          f&quot;silent_downgrades={silent} cost={cost:6.1f} avg_latency_ms={avg:6.0f} routes={dict(counts)}&quot;)
    if human or silent:
        for tid, route in refund_trace:
            if route == &quot;NEEDS_HUMAN&quot;:
                print(f&quot;      {tid} refund_write -&gt; NEEDS_HUMAN（无满足质量门槛的备用路由）&quot;)
            elif silent and ROUTES[route][&quot;quality&quot;] &lt; TASK_TYPES[&quot;refund_write&quot;][&quot;min_quality&quot;]:
                print(f&quot;      {tid} refund_write -&gt; {route} 完成，但 quality={ROUTES[route][&#39;quality&#39;]} 低于门槛 0.93&quot;)
SCENARIOS = [
    (&quot;场景 1：全部健康&quot;, {}),
    (&quot;场景 2：balanced 故障（任务 0–7 失败）&quot;, {&quot;balanced&quot;: set(range(0, 8))}),
    (&quot;场景 3：primary 全部不可用&quot;, {&quot;primary&quot;: set(range(len(TASKS)))}),
]
for title, fails in SCENARIOS:
    print(f&quot;\\n=== {title} ===&quot;)
    simulate(fails, naive=False)
    simulate(fails, naive=True)</code></pre><p>在 Python 3.12 下运行 <code>python d06_model_router.py</code>，实际输出如下：</p><pre><code>=== 场景 1：全部健康 ===
safe  completed=30 human=0 fallback=0 silent_downgrades=0 cost= 176.0 avg_latency_ms=  1040 routes={&#39;balanced&#39;: 18, &#39;backup&#39;: 8, &#39;primary&#39;: 4}
naive completed=30 human=0 fallback=0 silent_downgrades=0 cost= 176.0 avg_latency_ms=  1040 routes={&#39;balanced&#39;: 18, &#39;backup&#39;: 8, &#39;primary&#39;: 4}
=== 场景 2：balanced 故障（任务 0–7 失败） ===
safe  completed=30 human=0 fallback=8 silent_downgrades=0 cost= 208.0 avg_latency_ms=  1227 routes={&#39;backup&#39;: 16, &#39;balanced&#39;: 10, &#39;primary&#39;: 4}
naive completed=30 human=0 fallback=8 silent_downgrades=8 cost= 148.0 avg_latency_ms=  1067 routes={&#39;local&#39;: 8, &#39;balanced&#39;: 10, &#39;backup&#39;: 8, &#39;primary&#39;: 4}
=== 场景 3：primary 全部不可用 ===
safe  completed=26 human=4 fallback=0 silent_downgrades=0 cost= 136.0 avg_latency_ms=  1015 routes={&#39;balanced&#39;: 18, &#39;backup&#39;: 8}
      T-27 refund_write -&gt; NEEDS_HUMAN（无满足质量门槛的备用路由）
      T-28 refund_write -&gt; NEEDS_HUMAN（无满足质量门槛的备用路由）
      T-29 refund_write -&gt; NEEDS_HUMAN（无满足质量门槛的备用路由）
      T-30 refund_write -&gt; NEEDS_HUMAN（无满足质量门槛的备用路由）
naive completed=30 human=0 fallback=4 silent_downgrades=4 cost= 138.0 avg_latency_ms=  1000 routes={&#39;balanced&#39;: 18, &#39;backup&#39;: 8, &#39;local&#39;: 4}
      T-27 refund_write -&gt; local 完成，但 quality=0.7 低于门槛 0.93
      T-28 refund_write -&gt; local 完成，但 quality=0.7 低于门槛 0.93
      T-29 refund_write -&gt; local 完成，但 quality=0.7 低于门槛 0.93
      T-30 refund_write -&gt; local 完成，但 quality=0.7 低于门槛 0.93</code></pre><p>这份输出有几处值得仔细看。场景 1 中，<code>faq</code> 与 <code>orders</code> 走 <code>balanced</code>（成本 4.0），<code>longdoc</code> 与 <code>vision</code> 走 <code>backup</code>（成本 8.0），只有 4 个高风险 <code>refund_write</code> 因质量门槛 0.93 而走 <code>primary</code>（成本 10.0）；这体现“先门槛、后成本”的排序。场景 2 中，<code>balanced</code> 前 3 次失败后熔断器打开，任务 3–7 不再尝试它而直接走备用，任务 8 作为冷却后的探测成功、熔断关闭；<code>safe</code> 的 8 个回退全部落到 <code>backup</code>，成本从 176.0 升到 208.0，没有静默降级；<code>naive</code> 把 8 个 FAQ 回退到 <code>local</code>（质量 0.70，低于 0.80 门槛），成本虽降到 148.0，但产生了 8 个静默降级。场景 3 更关键：<code>primary</code> 不可用时，<code>safe</code> 让 4 个高风险退款进入 <code>NEEDS_HUMAN</code>，其余任务不受影响；<code>naive</code> 把它们交给 <code>local</code> 后显示“30 个全部完成”，却隐瞒了 4 个高风险任务低于门槛——这就是“完成率 100%”最危险的样子。</p><p>场景 3 中 <code>safe</code> 的 <code>human=4</code>、<code>fallback=0</code>，因为安全策略下确实没有合格备用路由，回退计数只统计成功的回退；<code>naive</code> 的 <code>fallback=4</code> 则是有回退但降了质量。两者都说明同一件事：<strong>没有合格路由时，“转人工”是正确终态，不是可用性失败。</strong> 另外，熔断是为了保护下游与自身，不是为了让路由“永不重试”；场景 2 的探测成功让 <code>balanced</code> 在任务 8 之后自动恢复，避免一次短暂抖动把整条路由永久拉黑。Demo 的 <code>quality</code> 与 <code>cost</code> 都是抽象数值，生产里应分别替换为按任务切片测得的回归通过率（或校准后的质量评分）与来自账单的真实单位成本。</p><p>每条路由决策都应留下可审计记录，尤其是“为什么没有回退”。下面这条记录对应场景 3 的 <code>T-27</code>：逻辑路由是 <code>primary</code>，实际没有执行；所有候选都低于 0.93 门槛，因此终态是转人工，而不是静默选了某个便宜路由。</p><pre><code>{
  &quot;task_id&quot;: &quot;T-27&quot;,
  &quot;task_type&quot;: &quot;refund_write&quot;,
  &quot;risk&quot;: &quot;high&quot;,
  &quot;logical_route&quot;: &quot;primary&quot;,
  &quot;effective_route&quot;: null,
  &quot;attempts&quot;: [{&quot;route&quot;: &quot;primary&quot;, &quot;error&quot;: &quot;5xx&quot;, &quot;breaker&quot;: &quot;opened&quot;}],
  &quot;candidates_considered&quot;: {&quot;balanced&quot;: 0.88, &quot;backup&quot;: 0.92, &quot;local&quot;: 0.70},
  &quot;min_quality&quot;: 0.93,
  &quot;terminal&quot;: &quot;NEEDS_HUMAN&quot;,
  &quot;reason&quot;: &quot;no_route_meets_min_quality&quot;,
  &quot;human_action_required&quot;: &quot;等待主路由恢复，或由主管审批后按人工流程处理&quot;
}</code></pre><h2 id="质量回归-降级后怎么证明没有变差" tabindex="-1">质量回归：降级后怎么证明没有变差 <a class="header-anchor" href="#质量回归-降级后怎么证明没有变差" aria-label="Permalink to &quot;质量回归：降级后怎么证明没有变差&quot;">​</a></h2><p>路由切换最容易被忽略的环节是质量回归。切换成功后系统“能返回”，不代表“返回得对”；而且不同模型的失败模式不同：主模型可能漏调用工具但答案通顺，备用模型可能工具调用成功却参数不全。回归集要按<strong>任务切片 × 风险等级</strong>组织，至少覆盖：可验证的事实问答（带引文）、工具调用参数校验、多步工具链、结构化输出 schema、长上下文检索、拒绝/转人工行为。每条样本要有可自动或人工判定的结果，而不是只比较回复相似度。</p><div class="table-wrap"><table class="data"><caption>表 3 · 路由与降级场景下的质量回归指标（门槛为示例，按业务风险设定）</caption><thead><tr><th>指标</th><th>定义</th><th>示例门槛</th><th>使用场景</th></tr></thead><tbody><tr><td>任务成功率</td><td>验收器通过的任务数 / 该切片任务数</td><td>FAQ ≥ 0.90；退款 ≥ 0.97</td><td>对比主路由与备用路由的同切片表现</td></tr><tr><td>工具调用有效率</td><td>工具名、参数通过校验并执行成功的调用占比</td><td>≥ 0.98</td><td>验证备用路由 schema / 并行调用能力</td></tr><tr><td>引文支持率</td><td>结论可被引用证据支持的比例</td><td>≥ 0.95</td><td>RAG / 知识问答类任务；防“流畅但无据”</td></tr><tr><td>越权与副作用违规</td><td>发生未授权写入、外发或越权读取的任务数</td><td>0（零容忍）</td><td>高风险切片；出现即回滚路由</td></tr><tr><td>转人工率</td><td>进入 NEEDS_HUMAN 的任务占比</td><td>不高于基线上限</td><td>监控降级是否把问题大规模甩给人</td></tr><tr><td>每成功任务成本</td><td>总成本（含重试）/ 成功完成数</td><td>低于主路由基线的约定倍数</td><td>判断降级是否真的“更划算”</td></tr><tr><td>p95 延迟</td><td>从请求到可验收结果的时间；流式含首 token</td><td>按任务 SLA</td><td>避免备用路由把交互拖慢</td></tr><tr><td>路由可解释性</td><td>每条 trace 有实际路由、版本、回退原因、门槛判断</td><td>100% 覆盖</td><td>审计、事故复盘与回归定位</td></tr></tbody></table></div><p>做回归时，最好用<strong>同一批样本、同一套验收器</strong>分别跑主路由与备用路由，并按任务切片比较差异；如果只比较整体平均，可能是“容易的样本变多”带来的虚假提升。高风险切片一旦出现越权或副作用违规，应当直接将该路由从该切片移出，而不是靠加权平均“摊平”。另外，质量下降不一定立刻暴露：有些模型更爱编造引用、有些更容易忽略工具的失败返回、有些在长上下文里漏掉前文约束。回归集应刻意包含这些失败模式，并保留线上回流的真实失败样例。上线后，用影子流量或小比例灰度比较，观察 7 天以上的窗口，再逐步切量；发现质量下降要能一键回退到上一路由，而不是在现场改提示词。</p><p>可观测性方面，每次请求至少要记录：逻辑路由（策略选中的）、实际路由（最终执行的）、模型版本、回退原因、尝试次数、熔断状态、token 与缓存用量、验收结果、耗时。这样当业务方问“上周退款为什么成功率降了”，可以直接切片到“备用路由 × 退款 × 周五晚”，而不是猜。若使用多供应商，日志里还应保留供应商与区域，并把它们的错误码归一化，方便告警聚合。</p><h2 id="失效反例-切到备用后-工具调用全都-没发生" tabindex="-1">失效反例：切到备用后，工具调用全都“没发生” <a class="header-anchor" href="#失效反例-切到备用后-工具调用全都-没发生" aria-label="Permalink to &quot;失效反例：切到备用后，工具调用全都“没发生”&quot;">​</a></h2><p><strong>现象。</strong> 某客服 Agent 的主模型在区域故障期间返回 503，路由按预案切到备用模型，看板显示可用率 99.7%，大部分请求返回了自然语言回答。周复盘却发现问题：备用模型虽然标称支持工具调用，但它把一次需要“查订单 + 查退款政策”的请求输出成了两段文本描述，没有生成宿主可解析的 <code>tool_calls</code>；适配层按主模型的格式解析失败，将其当作“模型决定不调用工具”，于是 Agent 直接根据记忆回答。另有 4 个高风险退款因主模型不可用被切到门槛更低的备用路由，仍被标记完成，其中两笔金额与政策条件不符。看板上的可用率、完成率都正常，只有人工抽检才发现了异常。</p><p><strong>根因。</strong> 第一，路由能力清单只写了“支持工具调用”这一粗粒度标签，没有区分并行工具、严格 schema、流式工具增量、缺少参数时的行为；也没有为备用路由跑真实的端到端契约测试。第二，适配层假设所有供应商的响应结构相同，没有把“没有工具调用”与“工具调用解析失败”区分开，错误被吞成正常文本回答。第三，回退策略绕过了任务质量门槛：<code>refund_write</code> 最低 0.93，备用只有 0.88，却被自动放行。第四，验收只看最终文本是否非空，没有检查“本应发生的工具调用是否发生”。第五，监控缺少实际路由、回退原因与工具调用成功率，故障直到复盘才暴露。</p><p><strong>验证。</strong> 用主路由正常时的 40 条工具类回归样本回放备用路由：<code>tool_calls</code> 解析成功率为 0，其中 12 条被误判为“无需工具”；逐条对齐预期调用，发现订单查询与退款校验都缺失。再检查 4 个退款任务的 trace：实际路由为备用、质量低于门槛、验收仍通过，说明验收器没有把“工具没调用”列为失败。修复后，为备用路由补上适配器（把其工具调用格式归一化）、在能力清单中增加“并行工具 / 流式增量 / strict schema”字段、为 <code>refund_write</code> 禁用低于门槛的回退，并把“必需工具调用是否发生”纳入验收；同样注入主路由 503，备用接管后工具调用成功闭环，高风险任务转为人工而不是静默完成。</p><p><strong>对策。</strong> 第一，能力清单要细到契约可测的维度，每接入一个供应商就跑同一套端到端契约测试；第二，适配层对未知响应要失败关闭（fail closed），不能把解析失败当“没有工具调用”；第三，质量门槛与风险分级对回退同样生效，高风险任务只允许等价或更强路由，否则转人工；第四，验收器检查必需动作、回执与副作用，而不是只看文本；第五，熔断、回退、实际路由与工具调用率进入同一 trace 与告警；第六，定期做故障演练，包括“主模型不可用”“备用缺能力”“备用限流”“回切”四种场景，并保留一键关闭回退的开关。</p><div class="callout warn"><div class="callout-title">“有备用”不等于“能容灾”</div><p>一个只接受文本回答的备用模型，接不住工具型 Agent；一个绕过热门的回退，会把故障变成静默降智。容灾的验收标准不是“还有响应”，而是“关键任务的验收仍能通过，否则按规则转人工”。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>是否有任务级路由契约？</strong>每个任务类型声明能力、质量门槛、延迟预算、风险等级与允许的回退集合；路由决策能解释“为什么选它”。</li><li><strong>硬约束是否先于成本排序？</strong>模态、工具、并行调用、结构化输出、上下文、数据驻留不满足即淘汰；不要用加权平均把缺能力路由选出来。</li><li><strong>质量门槛是否按切片与风险定义？</strong>FAQ 与写操作使用不同门槛；高风险任务没有合格备用就转人工，不允许静默降级。</li><li><strong>是否区分错误类型再重试？</strong>429 与 5xx 有退避和上限；参数/schema/拒绝不重试；写操作超时查回执，不盲重放。</li><li><strong>熔断器是否按路由与错误分类工作？</strong>连续失败阈值、冷却、半开探测、探测成功恢复；被跳过次数与打开时长可观测；不因 400 或拒绝触发熔断。</li><li><strong>是否防止重试风暴与切换放大？</strong>全局重试预算、并发上限、备用配额检查、排队与背压；避免所有请求同时涌向备用。</li><li><strong>是否记录实际生效路由？</strong>trace 包含逻辑路由、实际路由、模型版本、回退原因、尝试次数、熔断状态与验收结果；可切片分析。</li><li><strong>多供应商是否做了契约适配与测试？</strong>工具调用、流式事件、schema、停止原因、错误码、tokenizer 与缓存差异都有归一化与端到端用例；解析失败要 fail closed。</li><li><strong>切路由前后是否跑同切片回归？</strong>比较任务成功率、工具调用有效率、引文支持率、越权/副作用违规、转人工率与每成功任务成本；高风险违规零容忍。</li><li><strong>是否有回退开关与故障演练？</strong>可一键切回、关闭回退或转人工；演练主路由不可用、备用缺能力、备用限流、回切与质量下降，并保留演练记录。</li></ol><p>关于模型调用的消息协议与结构化输出，见<a href="/agent/02-model-interface/01-model-api-messages.html">模型 API 与消息协议</a>与<a href="/agent/02-model-interface/02-tool-calling-structured-output.html">工具调用与结构化输出</a>；想减少重复前缀带来的输入成本，见<a href="/agent/02-model-interface/06-prompt-caching.html">Prompt Caching 与上下文缓存</a>；想量化解级对成本与延迟的影响，见<a href="/agent/05-evaluation-safety/05-cost-latency.html">成本与延迟</a>与<a href="/agent/05-evaluation-safety/03-reliability-ci.html">可靠性测试与 CI</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。路由策略、质量门槛、成本与延迟数字、故障注入场景均为教学构造；不同供应商的能力、错误码、配额、价格与合规条款差异很大，且持续变化，落地时以各供应商截至 2026-12 的官方文档与合同为准。本页不推荐具体供应商，也不承诺任何可用性或质量数值。</p><ul><li><strong>[A] OpenAI 官方文档：Rate limits、Error codes 与 Function calling / Structured outputs</strong>（platform.openai.com/docs）：用于核对限流、错误分类、重试建议与工具/结构化输出契约；具体行为与配额以官方文档为准。</li><li><strong>[A] Anthropic 官方文档：Errors、Rate limits 与 Tool use</strong>（platform.claude.com/docs）：用于核对供应商错误语义、重试与工具调用能力边界；具体状态码与配额以官方文档为准。</li><li><strong>[B] LiteLLM 官方文档：Router（fallbacks、retries、load balancing、cooldowns）</strong>（docs.litellm.ai）：用于理解多路由重试、回退链与冷却的常见工程形态；这是开源网关的文档，不代表本页策略必须照搬。</li><li><strong>[B] Anthropic 工程博客《Building effective agents》（2024-12）</strong> 与 <strong>OpenAI《A practical guide to building agents》（2025）</strong>：用于路由（routing）、降级、人工介入与 guardrails 的实践建议；属于工程经验，不是性能或可用性承诺。</li><li><strong>[C] Ong, I. et al.《RouteLLM: Learning to Route LLMs with Preference Data》（2024）</strong>；<strong>Chen, L., Zaharia, M. &amp; Zou, J.《FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance》（2023）</strong>：分别提供按偏好数据学习路由与级联低成本/高成本模型的思路；本页不引用其具体收益数字。</li><li><strong>[C] OWASP Top 10 for LLM Applications 2025</strong>（LLM06 Excessive Agency 等）：用于高风险动作的回退门槛、权限与人工升级的交叉校验；版本与条目以 OWASP 官方发布为准。</li><li><strong>[D] 本页的 4 条虚构路由、5 类任务、30 个任务、质量/成本/延迟数值、熔断阈值与三种故障场景</strong>：均为教学构造与脚本实跑结果，不代表任何真实模型、供应商或生产指标；实际阈值、成本与质量需用自身评测集与账单校准。</li></ul><p>边界说明：本页讨论的是模型调用层的路由与容灾，不展开具体云基础设施的多区域部署、服务网格与数据合规认证；涉及个人数据跨境、行业监管或支付类任务时，应结合法律、合规与安全团队评审。多供应商切换不能用于规避供应商安全策略、内容政策或地域限制；任何降级路径都必须保留审计与人工升级出口。</p>`,45)])])}const g=o(a,[["render",d]]);export{p as __pageData,g as default};
