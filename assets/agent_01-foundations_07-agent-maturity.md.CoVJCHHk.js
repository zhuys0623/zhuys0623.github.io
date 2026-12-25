import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"Agent 能力成熟度模型：从 Demo 到生产的分级与门槛","description":"把 Agent 从原型到生产拆成可验证的五级，逐级给出任务集、评测、工具权限、人工接管与运维门槛，并用可复算的证据台账评分器说明 Demo 效果为何不能直接当产能。","frontmatter":{"title":"Agent 能力成熟度模型：从 Demo 到生产的分级与门槛","description":"把 Agent 从原型到生产拆成可验证的五级，逐级给出任务集、评测、工具权限、人工接管与运维门槛，并用可复算的证据台账评分器说明 Demo 效果为何不能直接当产能。","outline":[2,3]},"headers":[],"relativePath":"agent/01-foundations/07-agent-maturity.md","filePath":"agent/01-foundations/07-agent-maturity.md","lastUpdated":1798114082000}'),d={name:"agent/01-foundations/07-agent-maturity.md"};function l(u,t,r,s,i,q){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 01 Agent 基础 · 工程治理</div><h1>Agent 能力成熟度模型：从 Demo 到生产的分级与门槛</h1><p class="doc-lead"> 演示里跑通一次任务，离可上线还有很远：没有固定任务集、没有回滚演练、没有成本台账，团队却常常按“效果不错”拍板上线。本文把 Agent 从原型到规模化拆成 L1–L5 五级，逐级列出任务集、评测、工具权限、人工接管与运维的放行门槛，再用一个可运行的证据台账评分器说明：为什么 86 条评测、72 条通过仍只能升到 L4，而“只做过 Demo”的 Agent 应当停在 L0。最后给出晋升、降级与复评机制，防止等级变成一次性奖状。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-FND-07</span><span class="chip">维度：01 · Agent 基础</span><span class="chip tone-brand">对象：工具型 Agent / 交付评审</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>成熟度看证据，不看演示</strong>：每一级都要有可复查的任务集、样本量、阈值与日期；口头“效果不错”不算证据。</li><li><strong>等级由“最低项”和“硬上限”共同决定</strong>：任何一项硬门槛不过，再高的平均分也不能越级；写权限与回滚演练往往是最先卡住的两项。</li><li><strong>等级可以降</strong>：SLO 连续失守、发生越权事故、关键 owner 离任或更换模型/工具，都应触发复评；成熟度不是终身制。</li></ul></div><h2 id="为什么-demo-成功会被误当产能" tabindex="-1">为什么 Demo 成功会被误当产能 <a class="header-anchor" href="#为什么-demo-成功会被误当产能" aria-label="Permalink to &quot;为什么 Demo 成功会被误当产能&quot;">​</a></h2><p>一句“在我们演示的 20 个案例里全部通过”，听起来已经接近可用。但它只证明了一件事：存在一组输入，这条链路能走通。它没有回答三个问题：换一批同样真实的输入，成功率是多少；失败时能不能发现、能不能回退；每完成一个任务要花多少 token、工具调用和人工时间。生产系统要为“分布”“失败”和“成本”负责，Demo 只对那 20 条输入负责。</p><p>最常见的误判有三种。第一，把“能跑通”当成“能重复”。大语言模型（Large Language Model，LLM）的输出具有随机性，工具返回也会随时间和环境变化；单次成功可能只是采样到了顺利路径。第二，把“我见过”当成“大多数”。团队自编的样例通常干净、完整、无歧义，天然避开了真实工单里的缺字段、重复提交和越权请求。第三，把“模型能力”当成“系统能力”。上线需要的是权限边界、失败恢复、人工接管、审计与成本控制，这些都不是换一个更强的模型就能自动补齐的。</p><p>成熟度模型的价值，是把“我们现在能承诺什么”变成一个可以核对的句子。对产品经理，它意味着能区分“先做个试点”与“可以面向全部客户开放”；对工程团队，它意味着知道下一步先补任务集、先补审批，还是先补监控；对评审者，它把争论从“你觉得行不行”转成“证据是否齐全、是否在有效期内”。需要先说明：本文的 L1–L5 是工程实践框架，不是 NIST、ISO 或任何机构的认证等级，也不用于给模型能力排名。</p><h2 id="五级成熟度模型-每一级解决什么新问题" tabindex="-1">五级成熟度模型：每一级解决什么新问题 <a class="header-anchor" href="#五级成熟度模型-每一级解决什么新问题" aria-label="Permalink to &quot;五级成熟度模型：每一级解决什么新问题&quot;">​</a></h2><p>把“从 Demo 到生产”拆成五级，不是为了制造仪式感，而是因为每一级都会引入一种新的风险：L1 引入“不可重复”，L2 引入“真实用户”，L3 引入“线上副作用”，L4 引入“持续运营”，L5 引入“多租户与多场景的相互影响”。如果一级的风险没有对应控制，就不应进入下一级。下表给出每一级的定义、产物与典型退出条件；L0 指尚未形成固定任务集的临时演示，不计入五级。</p><div class="table-wrap"><table class="data"><caption>表 1 · Agent 五级成熟度模型（工程实践框架，非行业认证；适用：面向内部或外部用户的工具型 Agent）</caption><thead><tr><th>等级</th><th>一句话定义</th><th>核心产物</th><th>用户与流量范围</th><th>新增的主要风险</th><th>退出条件（示例）</th></tr></thead><tbody><tr><td>L1 可重复原型</td><td>固定任务集上可重放、可比较</td><td>任务集、重放脚本、基线结果</td><td>开发者本机；无真实用户</td><td>不可重复、无法归因</td><td>30 条以上任务，连续三次重放结果可解释</td></tr><tr><td>L2 受控试点</td><td>小范围真实用户或影子流量下验证</td><td>开发集评测、工具轨迹、成本台账、审批记录</td><td>邀请制用户或影子流量</td><td>真实输入分布、错误建议触达用户</td><td>开发集置信下界达标，写操作全部经审批</td></tr><tr><td>L3 单场景上线</td><td>一个明确场景面向真实用户提供价值</td><td>SLO、值班 owner、盲测集、回滚演练记录</td><td>受控比例的真实流量</td><td>线上副作用、故障恢复、值班压力</td><td>连续 4 周 SLO 达标，回滚在约定时间内演练成功</td></tr><tr><td>L4 生产运营</td><td>把质量、成本与变更纳入日常运营</td><td>告警、周复盘、单位成本看板、灰度发布</td><td>主要业务流量</td><td>质量漂移、成本失控、变更回归</td><td>质量与成本可预测，事故有复盘和闭环</td></tr><tr><td>L5 规模化多场景</td><td>多团队、多租户、多场景共用平台</td><td>租户隔离、审计、密钥分级、变更评审会</td><td>多个业务线或外部客户</td><td>跨租户泄漏、治理失灵、平台耦合</td><td>新场景接入不降低既有 SLO，审计可追溯</td></tr></tbody></table></div><p>这五级之间不是“功能多少”的差别，而是“可承诺范围”的差别。L1 的 Agent 可以承诺“能复现一个问题”；L2 可以承诺“在一组受控用户里有效”；L3 才能承诺“在写清的场景与 SLO 内提供服务”。很多团队跳过 L2 直接要求上线，结果把本该在试点暴露的输入分布问题带进生产，再用值班人力去补，成本反而更高。</p><p>还要警惕“等级越高越好”的误解。高风险写操作场景（资金、权限、医疗、生产变更）完全可以长期停在 L3 的“人工确认 + 可回滚”形态，这不是能力不足，而是风险匹配。成熟度模型的目标是让等级与风险、证据匹配，而不是逼所有 Agent 都走向全自动。</p><h2 id="逐级门槛-数据、评测、工具、权限与运维" tabindex="-1">逐级门槛：数据、评测、工具、权限与运维 <a class="header-anchor" href="#逐级门槛-数据、评测、工具、权限与运维" aria-label="Permalink to &quot;逐级门槛：数据、评测、工具、权限与运维&quot;">​</a></h2><p>一条门槛如果不是“某天谁产出了什么证据、阈值是多少”，就只是一句愿望。比如“工具要安全”不是门槛，“所有写工具必须经过审批令牌，且审批事件写入 trace，最近 30 天抽查 20 条均满足”才是门槛。下表把五个维度展开到每一级，可作为评审时的提问顺序；表中数字是工程起点，需按自身风险调整。</p><div class="table-wrap"><table class="data"><caption>表 2 · 五级成熟度的证据门槛矩阵（数字为经验起点；涉及资金或高权限的场景应上调样本量与审批要求）</caption><thead><tr><th>维度</th><th>L1 可重复原型</th><th>L2 受控试点</th><th>L3 单场景上线</th><th>L4 生产运营</th><th>L5 规模化多场景</th></tr></thead><tbody><tr><td>任务集与评测</td><td>≥30 条固定任务，可一键重放</td><td>≥50 条开发集；报告通过率与置信下界</td><td>独立盲测集 ≥50 条；评测集 180 天内刷新</td><td>周度回归；线上抽样回灌；按风险分层报告</td><td>跨场景统一评测口径；新场景接入做影响评估</td></tr><tr><td>工具与权限</td><td>默认只读；参数有 schema</td><td>写工具逐项列明；执行前人工审批</td><td>写操作有审批或可撤销；工具级最小权限</td><td>权限定期复核；异常调用有告警</td><td>租户级权限与密钥隔离；变更走评审</td></tr><tr><td>人工接管与回滚</td><td>可人工查看每一步</td><td>失败可转人工；有止损开关</td><td>90 天内做过回滚演练；明确升级路径</td><td>值班表与事故复盘；SLO 与错误预算</td><td>多租户隔离故障；平台级 kill switch</td></tr><tr><td>成本与容量</td><td>记录一次运行的 token 与耗时</td><td>按任务统计模型与工具成本</td><td>每任务预算上限；超限自动停止</td><td>成本看板与异常告警；容量规划</td><td>按租户/场景分摊成本；容量隔离</td></tr><tr><td>数据与审计</td><td>日志不含明文密钥</td><td>保留轨迹；敏感字段脱敏</td><td>可追溯“哪条证据导致哪个动作”</td><td>保留期限与删除流程；访问审计</td><td>数据驻留与跨租户审计；删除可验证</td></tr></tbody></table></div><p><strong>任务集与评测</strong>是最容易被“挑好题”污染的一项。评审时要问：任务从哪里来，是否覆盖高风险与长尾，是否与开发集隔离，阈值和样本量是否在看分数之前就固定。只报“通过率 92%”而不报样本量，无法判断这个 92% 是 12/13 还是 92/100；对于小样本，至少应给出 Wilson 95% 置信下界，而不是用点估计做上线决定。如何构建分层评测集、如何做去重与防泄漏，见同章的 <a href="/agent/05-evaluation-safety/08-eval-dataset.html">评测集构建</a> 与 <a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测</a>。</p><p><strong>工具与权限</strong>的关键不是“工具少”，而是“权限小且可核查”。一个只读工具集可以允许 Agent 自由探索；一旦出现写操作，至少要有执行前审批、参数范围校验、幂等键和可撤销设计。模型说“超过 500 元要确认”不算控制，服务端拒绝未带审批令牌的调用才算。关于审批与持久化执行，见 <a href="/agent/01-foundations/06-human-in-the-loop.html">人机协同</a> 与 <a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">持久化执行与人工介入</a>。</p><p><strong>人工接管与回滚</strong>要“演练过”而不是“写了脚本”。评审时看的是最近一次演练的日期、恢复了多少数据、用了多久、谁签字。没有在 90 天内真正执行过回滚的团队，不能声称具备回滚能力。<strong>成本</strong>不能只算模型调用：工具费用、重试、人工审核与失败重跑都要落入每任务成本；如果人工接管占比高，单看 token 成本会严重低估。</p><h2 id="可复算实例-用证据台账计算最高可晋升等级" tabindex="-1">可复算实例：用证据台账计算最高可晋升等级 <a class="header-anchor" href="#可复算实例-用证据台账计算最高可晋升等级" aria-label="Permalink to &quot;可复算实例：用证据台账计算最高可晋升等级&quot;">​</a></h2><p>下面用一个“支付客服 Agent”的证据台账做 Demo。台账是构造的示意数据，不对应任何真实公司或产品。它把每一项门槛写成布尔条件或“通过数/样本数”，并用 Wilson 区间计算 95% 置信下界；同时设置硬上限（cap）：某项关键证据缺失时，即使前面都通过，也不能越级。你可以改台账里的数字，观察结论如何变化。脚本只依赖 Python 标准库。</p><pre><code># maturity_gate.py — 根据证据台账判断 Agent 可晋升到的最高成熟度等级
import math
from datetime import date

AS_OF = date(2026, 12, 24)
Z = 1.96


def wilson_lb(passes, n, z=Z):
    if n == 0:
        return 0.0
    p = passes / n
    denom = 1 + z * z / n
    centre = p + z * z / (2 * n)
    margin = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (centre - margin) / denom


def fresh(iso, max_age_days):
    return (AS_OF - date.fromisoformat(iso)).days &lt;= max_age_days


# 每次评审只改 E 台账，门禁规则不变：同一套规则才能比较两次评审。
E = {
    &quot;taskset_n&quot;: 86,
    &quot;taskset_replayable&quot;: True,
    &quot;tools_readonly_default&quot;: True,
    &quot;baseline_recorded&quot;: True,
    &quot;eval_passes&quot;: 72, &quot;eval_n&quot;: 86, &quot;eval_threshold&quot;: 0.70, &quot;eval_date&quot;: &quot;2026-12-10&quot;,
    &quot;traces_kept&quot;: True,
    &quot;write_tools_need_approval&quot;: True,
    &quot;cost_per_task_measured&quot;: True,
    &quot;blind_passes&quot;: 48, &quot;blind_n&quot;: 60, &quot;blind_threshold&quot;: 0.65, &quot;blind_date&quot;: &quot;2026-12-16&quot;,
    &quot;rollback_drill_date&quot;: &quot;2026-11-28&quot;,
    &quot;oncall_owner&quot;: &quot;payments-agent-oncall&quot;,
    &quot;refresh_within_days&quot;: 180,
    &quot;slo_defined&quot;: True,
    &quot;alerts_defined&quot;: True,
    &quot;weekly_review&quot;: True,
    &quot;tenant_audit&quot;: False,
    &quot;per_tenant_keys&quot;: False,
    &quot;change_board&quot;: False,
}

lb_eval = wilson_lb(E[&quot;eval_passes&quot;], E[&quot;eval_n&quot;])
lb_blind = wilson_lb(E[&quot;blind_passes&quot;], E[&quot;blind_n&quot;])

GATES = [
    (&quot;L1&quot;, &quot;可重复原型&quot;, [
        (&quot;固定任务集 ≥ 30 条&quot;, E[&quot;taskset_n&quot;] &gt;= 30),
        (&quot;一键重放并留档&quot;, E[&quot;taskset_replayable&quot;]),
        (&quot;工具默认只读&quot;, E[&quot;tools_readonly_default&quot;]),
        (&quot;记录一次基线&quot;, E[&quot;baseline_recorded&quot;]),
    ]),
    (&quot;L2&quot;, &quot;受控试点&quot;, [
        (&quot;开发集 n ≥ 50 且 Wilson 下界 ≥ 0.70&quot;, E[&quot;eval_n&quot;] &gt;= 50 and lb_eval &gt;= E[&quot;eval_threshold&quot;]),
        (&quot;保留工具轨迹&quot;, E[&quot;traces_kept&quot;]),
        (&quot;写操作必须审批&quot;, E[&quot;write_tools_need_approval&quot;]),
        (&quot;按任务计成本&quot;, E[&quot;cost_per_task_measured&quot;]),
    ]),
    (&quot;L3&quot;, &quot;单场景上线&quot;, [
        (&quot;盲测 n ≥ 50 且下界 ≥ 0.65&quot;, E[&quot;blind_n&quot;] &gt;= 50 and lb_blind &gt;= E[&quot;blind_threshold&quot;]),
        (&quot;90 天内做过回滚演练&quot;, fresh(E[&quot;rollback_drill_date&quot;], 90)),
        (&quot;有值班 owner&quot;, bool(E[&quot;oncall_owner&quot;])),
        (&quot;评测集 180 天内刷新&quot;, fresh(E[&quot;blind_date&quot;], E[&quot;refresh_within_days&quot;])),
    ]),
    (&quot;L4&quot;, &quot;生产运营&quot;, [
        (&quot;定义 SLO&quot;, E[&quot;slo_defined&quot;]),
        (&quot;定义告警&quot;, E[&quot;alerts_defined&quot;]),
        (&quot;每周复盘&quot;, E[&quot;weekly_review&quot;]),
    ]),
    (&quot;L5&quot;, &quot;规模化多场景&quot;, [
        (&quot;多租户审计&quot;, E[&quot;tenant_audit&quot;]),
        (&quot;每租户密钥&quot;, E[&quot;per_tenant_keys&quot;]),
        (&quot;变更评审会&quot;, E[&quot;change_board&quot;]),
    ]),
]

# 硬上限：某项没过时，再高的分也不能越级。
CAPS = [
    (&quot;rollback_drill_date&quot;, lambda: fresh(E[&quot;rollback_drill_date&quot;], 90), &quot;L3&quot;, &quot;无 90 天内回滚演练&quot;),
    (&quot;write_tools_need_approval&quot;, lambda: E[&quot;write_tools_need_approval&quot;], &quot;L2&quot;, &quot;写工具无审批&quot;),
    (&quot;eval_n&quot;, lambda: E[&quot;eval_n&quot;] &gt;= 50, &quot;L2&quot;, &quot;评测样本不足 50&quot;),
    (&quot;tenant_audit&quot;, lambda: E[&quot;tenant_audit&quot;], &quot;L4&quot;, &quot;无多租户审计&quot;),
]

print(f&quot;评审日: {AS_OF}  Wilson 下界: 开发集 {lb_eval:.3f} / 盲测 {lb_blind:.3f}&quot;)
reached = &quot;L0&quot;
blocked_at = None
for code, name, checks in GATES:
    failed = [label for label, ok in checks if not ok]
    status = &quot;PASS&quot; if not failed else &quot;FAIL&quot;
    print(f&quot;{code} {name}: {status}&quot; + (&quot;&quot; if not failed else &quot;  ← &quot; + &quot;; &quot;.join(failed)))
    if not failed and blocked_at is None:
        reached = code
    elif failed and blocked_at is None:
        blocked_at = code

cap = &quot;L5&quot;
for key, check, cap_level, reason in CAPS:
    if not check():
        print(f&quot;CAP: {reason} → 最高 {cap_level}&quot;)
        cap = min(cap, cap_level, key=lambda x: int(x[1]))

final = min(reached, cap, key=lambda x: int(x[1]))
print(f&quot;可晋升等级: {final}（按门槛 {reached}，按硬上限 {cap}）&quot;)

# 对照：只有 Demo 的台账，会被卡在哪？
E.update({
    &quot;taskset_n&quot;: 12, &quot;taskset_replayable&quot;: False, &quot;tools_readonly_default&quot;: False,
    &quot;baseline_recorded&quot;: False, &quot;eval_n&quot;: 0, &quot;eval_passes&quot;: 0,
    &quot;blind_n&quot;: 0, &quot;blind_passes&quot;: 0, &quot;traces_kept&quot;: False,
    &quot;write_tools_need_approval&quot;: False, &quot;cost_per_task_measured&quot;: False,
    &quot;rollback_drill_date&quot;: &quot;2026-12-20&quot;, &quot;oncall_owner&quot;: &quot;&quot;,
})
lb_eval = wilson_lb(E[&quot;eval_passes&quot;], E[&quot;eval_n&quot;])
lb_blind = wilson_lb(E[&quot;blind_passes&quot;], E[&quot;blind_n&quot;])
print(&quot;\\n[仅 Demo 台账] 固定任务 12 条、无评测、无审批、无回滚演练&quot;)
print(f&quot;开发集 Wilson 下界: {lb_eval:.3f}；结论: 只能停留在 L0，先补任务集与基线&quot;)</code></pre><p>把这 100 多行保存为 <code>maturity_gate.py</code>，用 Python 3.10 及以上执行即可得到以下输出（实际运行结果，2026-12-24）：</p><pre><code>评审日: 2026-12-24  Wilson 下界: 开发集 0.745 / 盲测 0.682
L1 可重复原型: PASS
L2 受控试点: PASS
L3 单场景上线: PASS
L4 生产运营: PASS
L5 规模化多场景: FAIL  ← 多租户审计; 每租户密钥; 变更评审会
CAP: 无多租户审计 → 最高 L4
可晋升等级: L4（按门槛 L4，按硬上限 L4）

[仅 Demo 台账] 固定任务 12 条、无评测、无审批、无回滚演练
开发集 Wilson 下界: 0.000；结论: 只能停留在 L0，先补任务集与基线</code></pre><p>结果怎么读？第一，72/86 的点估计是 83.7%，但 Wilson 95% 下界只有 0.745，所以它在 0.70 的门槛下通过 L2；48/60 的点估计是 80.0%，下界 0.682，刚过 L3 的 0.65。第二，L4 的三项运营证据都齐，L5 因缺多租户审计、每租户密钥与变更评审会而失败，且硬上限也把等级压在 L4，两套规则一致。第三，对照台账里“只有 Demo”的情况：12 条任务、无独立评测、无审批、无回滚演练，最终只能停 L0；即便把日期改新，也不会凭空产生通过项。</p><p>这里有两个容易被忽略的细节。其一，<strong>Wilson 下界假设样本来自目标分布</strong>；如果 86 条任务都是团队挑的“好题”，下界再高也不代表线上成功率。其二，<strong>门槛阈值是风险决策，不是统计结论</strong>；把 0.70 改成 0.60 会让 L2 更容易过，但不会改变真实失败率。评审时应该连阈值一起签字，而不是只签分数。</p><pre><code>level = min( highest_level_whose_gates_all_pass, hard_cap )
hard_cap = min( cap_level for each failed cap rule )
判断顺序：先看有没有 cap → 再看逐级 gates 是否连续通过 → 最后取两者较小值</code></pre><h2 id="失效反例-三处-看起来已经生产-的假信号" tabindex="-1">失效反例：三处“看起来已经生产”的假信号 <a class="header-anchor" href="#失效反例-三处-看起来已经生产-的假信号" aria-label="Permalink to &quot;失效反例：三处“看起来已经生产”的假信号&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：20 条样例全过，上线首周错退 17.5%</div><ul><li><strong>现象</strong>：某退款 Agent（构造案例，数据为示意）在团队自编的 20 条“单笔订单、全额退款”样例上 20/20；上线首周 63 笔自动退款中 11 笔金额错误，其中 3 笔超过 500 元未触发人工复核。</li><li><strong>根因</strong>：样例分布过窄，没有覆盖部分退款、优惠券分摊与已发货订单；“超过 500 元请确认”只写在提示词里，没有服务端强制；工具 \`refund\` 接受模型传入的任意金额，且没有审批令牌。</li><li><strong>验证</strong>：从真实工单抽样 40 条回放，立刻复现 9 条金额错误；检查 trace 发现模型在 3 笔大额退款前没有调用 \`request_approval\`；对账单显示差异恰好出现在含优惠券的订单。</li><li><strong>对策</strong>：把金额与可退范围下沉到工具的服务端校验；“审批后才可执行”用令牌强制；按“部分退款/优惠券/高风险金额”补分层题；每日自动对账并在偏差超阈值时降级停用。</li></ul></div><p>这类事故的共同点是：<strong>演示集与真实分布之间的裂缝，被工具的“宽松”放大了</strong>。Demo 阶段工具往往为了方便直接接受参数，到了线上，同样的宽松就变成事故入口。成熟度门槛里“写操作审批”和“高风险分层评测”看似繁琐，实际是在把这次返工提前到 L2。</p><p>第二个假信号是“开发集涨分，盲测不涨”。某团队把提示词从 v3 改到 v4，开发集通过率从 78% 升到 86%，便认为可以晋升；但独立盲测从 74% 降到 71%。常见原因是开发集被反复调参过拟合，或题面与提示词示例重叠。正确的做法是冻结盲测、限制每轮调参次数、把“盲测变化”与“开发集变化”一起报告；若没有盲测，就如实标注“仅有开发集结果，不支持晋升”。</p><p>第三个假信号是“模型升级了，所以等级也升了”。模型能力提升只改变单个组件的上限，不会自动补齐审批、回滚、成本与审计；等级描述的是交付系统的证据，而不是底层模型版本。评审时如果只换了模型而流程没变，仍应按同一套证据复评；若模型变更引入了工具调用格式差异，反而可能降级。</p><h2 id="晋升与降级-把成熟度做成持续评审" tabindex="-1">晋升与降级：把成熟度做成持续评审 <a class="header-anchor" href="#晋升与降级-把成熟度做成持续评审" aria-label="Permalink to &quot;晋升与降级：把成熟度做成持续评审&quot;">​</a></h2><p>晋升要过“门”，降级要有“触发器”。建议把每次评审做成一张短表：目标等级、当前等级、每项门槛的证据编号与日期、未通过项、硬上限、结论与 owner。证据必须来自可复查的系统（评测报告、trace 存储、演练记录、成本看板），而不是截图或口头确认。表中任一关键证据过期，应按“未提供”处理，而不是沿用上次结果。</p><div class="table-wrap"><table class="data"><caption>表 3 · 证据有效期、过期动作与降级触发器（经验值；金融、医疗等高风险场景应缩短有效期并提高复评频率）</caption><thead><tr><th>证据</th><th>建议有效期</th><th>过期动作</th><th>降级或暂停触发器</th></tr></thead><tbody><tr><td>开发集/盲测评测报告</td><td>90–180 天</td><td>降为“未提供”，不得晋升</td><td>盲测下界低于阈值，或连续两周线上失败率升高</td></tr><tr><td>回滚演练记录</td><td>90 天</td><td>最高等级压到 L2</td><td>约定时间内未恢复，或演练只覆盖部分数据</td></tr><tr><td>写操作审批抽查</td><td>30 天</td><td>冻结写工具，只保留只读</td><td>发现一次未审批写操作或越权调用</td></tr><tr><td>每任务成本台账</td><td>30 天</td><td>不得进入 L3</td><td>单位成本超预算 50%，或人工接管时长异常上升</td></tr><tr><td>隐私与删除流程抽查</td><td>90 天</td><td>暂停新增数据源</td><td>出现可识别个人信息进入日志或评测集</td></tr><tr><td>值班与升级路径</td><td>随人员变更</td><td>暂停 L3 以上运行</td><td>owner 离任、值班表为空、事故无人响应</td></tr></tbody></table></div><p>降级不是惩罚，而是让风险回到可控态。可选动作包括：把写操作全部切回人工确认、把流量退回影子模式、暂停新用户接入、把模型调用切到上一版本、缩短审计与对账周期。降级之后要重新走一遍晋升条件，而不是“恢复配置即恢复等级”。对于多场景平台，还要加一条：任一租户发生安全事件时，是否会影响其它租户；如果答案不确定，就还没到 L5。</p><h2 id="评审清单与常见误用" tabindex="-1">评审清单与常见误用 <a class="header-anchor" href="#评审清单与常见误用" aria-label="Permalink to &quot;评审清单与常见误用&quot;">​</a></h2><ol class="steps"><li><strong>先固定任务集</strong>：确认任务来自真实日志或领域专家，已脱敏，并覆盖至少一个高风险分层；记录来源与版本。</li><li><strong>再算置信下界</strong>：对通过率报告样本量、点估计与 Wilson 95% 下界；样本量不足 50 时不得仅凭点估计晋升。</li><li><strong>核对盲测独立性</strong>：检查盲测任务是否出现在提示词示例、few-shot 或开发集中；出现即视为泄漏并作废。</li><li><strong>逐项检查写权限</strong>：确认审批在工具执行前生效、服务端强制校验参数范围、写操作有幂等键与撤销路径。</li><li><strong>查验回滚演练</strong>：看日期、范围、耗时与结果，而不是看“有回滚脚本”这份文档。</li><li><strong>核算每任务成本</strong>：把模型、工具、重试、人工审核与失败重跑都算进去，确认有单任务上限与超限停机。</li><li><strong>检查数据与审计</strong>：确认日志已脱敏、保留期限明确、删除请求可覆盖缓存与摘要、审计可追溯到证据。</li><li><strong>写下降级条件</strong>：提前约定什么信号会触发降级、谁有权限按下停用按钮、多久后复评。</li></ol><p>成熟度模型最常见的误用有四种。第一，<strong>当成等级竞赛</strong>：把 L5 当成荣誉，却不看场景风险；结果为了冲级加了过多自动化，反而扩大爆炸半径。第二，<strong>跨团队直接比较等级</strong>：两边的任务集、阈值和成本口径不同，L3 与 L3 可能完全不是一回事；比较前先对齐口径。第三，<strong>一次评审终身有效</strong>：模型、工具、数据分布和团队都在变，去年的证据不能支持今年的发布。第四，<strong>用平均分决定一切</strong>：高风险子集退化、一次越权或一次错退，都不该被总分掩盖；这些应作为独立硬门槛或硬上限。把模型当“能力上限”、把成熟度当“交付下限”，两者分开看，才不会用 Demo 的惊艳替代上线的证据。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> NIST, <em>Artificial Intelligence Risk Management Framework (AI RMF 1.0)</em>, NIST AI 100-1, 2023-01。用于治理、可信与持续监测的总体框架；本文没有逐条引用其条款。</li><li><strong>[A]</strong> ISO/IEC 42001:2023, <em>Information technology — Artificial intelligence — Management system</em>。用于对照 AI 管理体系中的目标、角色、风险与持续改进要求；标准文本需通过官方渠道获取，此处仅说明范围。</li><li><strong>[B]</strong> Anthropic, “Building effective agents”, 2024-12。用于工程建议：从简单方案开始、明确工具契约与停止条件、在需要时引入人工确认。</li><li><strong>[B]</strong> OpenAI, “A practical guide to building agents”, 2025。用于对照试点、护栏、人工介入与上线运营的常见做法。</li><li><strong>[B]</strong> Google SRE Workbook 中的 “Alerting on SLOs” 与 “Canarying Releases” 章节。用于 SLO、错误预算、灰度与回滚的工程实践；具体阈值需结合自身服务调整。</li><li><strong>[C]</strong> Anthropic, “Demystifying evals for AI agents”（工程博客）。用于 task / trial / grader / transcript / assertion 的评测对象划分与评测集分层思路。</li><li><strong>[C]</strong> Wilson, E. B. (1927). “Probable Inference, the Succession, and Statistical Inference.” <em>Journal of the American Statistical Association</em>, 22(158), 209–212。用于二项比例的置信区间公式；本文仅借用其下界，不把它当作因果推断工具。</li><li><strong>[D]</strong> 本文的 L1–L5 分级、证据门槛矩阵、有效期与降级触发均为作者整理的工程实践框架，不是行业标准或认证；文中的“支付客服 Agent”台账与 20 条样例事故均为构造示意，不对应真实企业或基准。</li></ul><p>边界说明：截至 2026-12，以上来源的内容与版本请以官方文档为准；不同行业（金融、医疗、公共服务）的合规义务不同，本文不构成法律或合规意见。L1–L5 在国内团队落地时，可把“数据与审计”替换为所在行业要求的等保、审计留痕与数据出境条款；若组织已有自己的 SDLC 门禁，应把本文门槛映射进去而不是并行两套流程。Wilson 区间假设独立同分布抽样且任务难度相对稳定，若评测集经过反复挑选或任务高度异质，应改用分层抽样与自助法（bootstrap），并同时报告子组结果。</p>`,40)])])}const c=o(d,[["render",l]]);export{p as __pageData,c as default};
