import{_ as o,o as e,c as u,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"Agent 上线前检查清单：安全、评测、成本与运维","description":"把上线评审做成一张有证据的检查表：覆盖范围、安全、评测、成本、可观测、回滚、人工接管与数据合规，并用可运行的 GO/NO-GO 评审器演示清单全勾却仍被拦下的七类证据缺口。","frontmatter":{"title":"Agent 上线前检查清单：安全、评测、成本与运维","description":"把上线评审做成一张有证据的检查表：覆盖范围、安全、评测、成本、可观测、回滚、人工接管与数据合规，并用可运行的 GO/NO-GO 评审器演示清单全勾却仍被拦下的七类证据缺口。","outline":[2,3]},"headers":[],"relativePath":"agent/08-reference/07-agent-launch-checklist.md","filePath":"agent/08-reference/07-agent-launch-checklist.md","lastUpdated":1798114082000}'),a={name:"agent/08-reference/07-agent-launch-checklist.md"};function q(d,t,r,s,l,i){return e(),u("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">Agent · 08 模式、术语与资源 · 上线评审</div><h1>Agent 上线前检查清单：安全、评测、成本与运维</h1><p class="doc-lead"> 上线前最常见的一幕，是清单上四十多个勾都打满了，大家却说不清每个勾背后的证据在哪、谁负责、什么时候过期。真正的放行不是“功能演示过了”，而是每一个硬门槛都有可回查的证据：分层的评测、做过演练的回滚、测过的注入、算过的单位成本、明确的人工接管与值班 owner。本文给出七大门禁、一张证据台账、可运行的 GO/NO-GO 评审器，以及上线后 30 天的观察与退出条件，防止“条件放行”变成“永久放行”。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-REF-07</span><span class="chip">维度：08 · 模式、术语与资源</span><span class="chip tone-brand">对象：Agent 上线评审 / 发布负责人</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>勾不是证据</strong>：每个“已完成”都要指向具体文件、记录、阈值与日期；没有证据的项按“未完成”处理。</li><li><strong>放行结论只有三种</strong>：GO、带条件的 GO（必须有 owner、期限与回滚方案）、NO-GO；没有“原则上可以”。</li><li><strong>上线不是终点</strong>：上线后 30 天的指标与复盘决定是否继续放量；模型、工具或策略变化后必须重新过门禁，不能沿用旧结论。</li></ul></div><h2 id="上线是一次有证据的放行-不是-感觉可以" tabindex="-1">上线是一次有证据的放行，不是“感觉可以” <a class="header-anchor" href="#上线是一次有证据的放行-不是-感觉可以" aria-label="Permalink to &quot;上线是一次有证据的放行，不是“感觉可以”&quot;">​</a></h2><p>上线评审的目的不是再听一遍产品愿景，而是回答一个可追责的问题：<strong>以现有证据，把这项能力交给这批用户、这个流量比例，风险是否可以接受？</strong> 因此清单上的每一项都应能被替换成一句“谁在什么时候看过什么记录，结论是什么”。如果一项只能回答“应该没问题”“开发说测过了”，它在评审里应被记为未完成。很多团队把上线清单写成功能核对表——“是否支持退款”“是否接入日志”——这些是需求验收，不是上线门禁；门禁关心的是最坏会发生什么、出了事怎么停、怎么恢复、谁来负责。</p><p>一个成熟的放行流程通常会区分三个角色：<strong>发布负责人（release owner）</strong> 对整次发布负责；<strong>领域 owner</strong> 分别对评测、安全、运维、数据合规的证据签字；<strong>审批人</strong>（工程负责人、产品负责人或风险负责人，按风险等级定）决定是否接受剩余风险。评审材料不是 PPT，而是一张证据台账：每一项有编号、证据位置、测量日期、有效期、阈值、当前状态与负责人。评审时只做两件事：核对证据是否满足门槛，以及未满足项是否被显式接受并有人跟进。</p><p>要特别注意“平均分”和“硬门槛”的区别。一个 Agent 的总体通过率 92%、成本也达标，但如果高风险退款队列的置信下界不达标，或回滚演练过期，仍然应该 NO-GO。安全、权限、回滚、删除这类项属于一票否决或硬阻断；体验类、成本余量类可以成为警告。把警告写成“已知风险，由某某在某个日期前处理”，才是带条件的 GO；否则“先上线再说”只是把风险转嫁给值班与用户。</p><h2 id="七大门禁-从范围到人工接管" tabindex="-1">七大门禁：从范围到人工接管 <a class="header-anchor" href="#七大门禁-从范围到人工接管" aria-label="Permalink to &quot;七大门禁：从范围到人工接管&quot;">​</a></h2><p>下表把上线前要问的问题分成七类。它不要求每个团队用同样的阈值，但要求每个门槛都写成“可验证的证据 + 谁签字 + 有效期”。表中“常见假证据”一列是评审时最该追问的地方。</p><div class="table-wrap"><table class="data"><caption>表 1 · Agent 上线前的七大门禁（适用：面向真实用户、带工具调用或外部通信的 Agent；纯只读内部工具可裁剪部分项）</caption><thead><tr><th>门禁</th><th>必须回答的问题</th><th>最低证据</th><th>常见“假证据”</th><th>典型事故</th></tr></thead><tbody><tr><td>范围与用户</td><td>谁用、多少量、什么风险等级、哪些场景明确不做</td><td>范围说明、用户与流量、风险分级、发布负责人</td><td>“先全量试试”“先上了再说”</td><td>范围蔓延到未评测的写操作</td></tr><tr><td>安全与权限</td><td>工具最小权限？写操作审批？注入与越权测过？密钥是否隔离？</td><td>注入测试记录、权限矩阵、审批链路、密钥与 allowlist 配置</td><td>“提示词里写了不要越权”</td><td>越权读他人工单、密钥进日志</td></tr><tr><td>评测</td><td>盲测是否独立、样本量、高风险子组、阈值、是否泄漏、是否冻结</td><td>盲测报告（含 Wilson 下界）、分层样本量、泄漏扫描、冻结版本</td><td>“开发集 95%”“挑了 20 条全过”</td><td>总体达标、高风险上线后翻车</td></tr><tr><td>成本与延迟</td><td>每任务 P95 成本、人工接管分钟、预算余量、超限行为</td><td>成本台账、P95/P99 延迟、预算与告警、限额配置</td><td>“只算 token”“平均值很低”</td><td>流量上来后成本失控或排队</td></tr><tr><td>可观测与值班</td><td>SLO 是什么、告警覆盖质量退化吗、谁 on-call、runbook 在哪</td><td>SLO、告警规则与测试、值班表、仪表盘、runbook</td><td>“服务活着就算正常”</td><td>答案质量下降无人发现</td></tr><tr><td>回滚与人工接管</td><td>回滚演练过吗？数据/配置能回滚吗？kill switch 谁有权限？人工接管演练过吗？</td><td>90 天内回滚演练、kill switch 演练、人工接管流程演练、升级路径</td><td>“有脚本”“可以人工处理”</td><td>回滚只回代码没回数据；审批无人响应</td></tr><tr><td>数据与合规</td><td>个人信息是否脱敏？保留期？删除能覆盖派生副本吗？子处理者确认了吗？</td><td>脱敏测试、保留策略、删除演练、DPA/子处理者清单</td><td>“隐私政策写了”“主库删了”</td><td>删除后摘要/索引仍可召回</td></tr></tbody></table></div><p>七类里，评测、安全与回滚最容易被“形式化”：评测变成开发集刷分，安全变成提示词里的几句警告，回滚变成一份没人跑过的文档。范围与成本则常被低估——上线时只给内部小范围用，几周后悄悄扩到全部客户，却没有重新评审；或者只算模型 token，忽略工具调用、重试与人工审核，结果单位成本远超预期。可观测与人工接管是“出事时才知道缺”的门禁：如果告警只看服务是否存活、不看任务成功率与人工接管率，质量退化可能要等客户投诉才暴露。关于评测门槛的统计口径见 <a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测</a> 与 <a href="/agent/05-evaluation-safety/08-eval-dataset.html">评测集构建</a>；回滚与版本治理见 <a href="/agent/06-production/03-versioning-release-rollback.html">版本管理、发布与回滚</a>；可观测与值班见 <a href="/agent/06-production/04-monitoring-incidents-slo.html">监控、事故与 SLO</a>。</p><h2 id="证据台账-每个勾都要能指向文件或记录" tabindex="-1">证据台账：每个勾都要能指向文件或记录 <a class="header-anchor" href="#证据台账-每个勾都要能指向文件或记录" aria-label="Permalink to &quot;证据台账：每个勾都要能指向文件或记录&quot;">​</a></h2><p>证据台账是上线评审工作的载体。它不必复杂，但必须一致：每项证据记录“检查项、证据位置、测量时间、有效期、阈值、当前值、负责人、状态”。状态只有 <code>pass</code>、<code>fail</code>、<code>waived</code>（仅限警告级，且有审批人与到期日）；<code>pass</code> 必须有可访问的证据位置，不能只写“已完成”。评审前由发布负责人汇总，领域 owner 核对，审批人看剩余风险。</p><div class="table-wrap"><table class="data"><caption>表 2 · 证据台账的常见条目与有效期（有效期为工程建议；临期证据应在复评前刷新，而不是“沿用上次”）</caption><thead><tr><th>证据项</th><th>证据示例</th><th>建议有效期</th><th>签字 owner</th><th>过期怎么办</th></tr></thead><tbody><tr><td>盲测与分层报告</td><td>带通过率、Wilson 下界、高风险子组的评测报告</td><td>30 天</td><td>评测 owner</td><td>按“未提供”处理，不得放行</td></tr><tr><td>注入与越权测试</td><td>红队用例清单、通过率、复现记录</td><td>30 天</td><td>安全 owner</td><td>补测或缩小发布范围</td></tr><tr><td>回滚演练</td><td>演练时间、范围、恢复耗时、数据校验结果</td><td>90 天</td><td>运维 owner</td><td>降级放行或暂停上线</td></tr><tr><td>kill switch 演练</td><td>停用操作人、生效时间、影响范围记录</td><td>90 天</td><td>值班 owner</td><td>重新演练后才可放量</td></tr><tr><td>成本与延迟台账</td><td>P95 单任务成本、人工分钟、预算与告警</td><td>30 天</td><td>产品 / 财务 owner</td><td>重新测量或调整范围</td></tr><tr><td>数据删除演练</td><td>删除请求、覆盖副本清单、验证结果、回执</td><td>90 天</td><td>数据保护 owner</td><td>不得上线涉及个人信息的场景</td></tr></tbody></table></div><p>下面是一份最小台账 JSON 的结构示例。实际系统里 <code>uri</code> 可以是评测报告链接、演练记录 ID 或内部工单；评审材料应保证这些链接对评审人可访问，而不是只有作者本机能看到。</p><pre><code>{
  &quot;release&quot;: &quot;cs-agent-2026.12&quot;,
  &quot;risk&quot;: &quot;medium&quot;,
  &quot;owner&quot;: &quot;cs-platform&quot;,
  &quot;evidence&quot;: [
    {&quot;item&quot;: &quot;holdout_eval&quot;, &quot;uri&quot;: &quot;eval://cs-agent/2026.12.1/report&quot;, &quot;measured_at&quot;: &quot;2026-12-21&quot;,
     &quot;expires_at&quot;: &quot;2027-01-20&quot;, &quot;owner&quot;: &quot;eval-owner&quot;, &quot;status&quot;: &quot;pass&quot;},
    {&quot;item&quot;: &quot;rollback_drill&quot;, &quot;uri&quot;: &quot;drills://2026-12-05/rollback&quot;, &quot;measured_at&quot;: &quot;2026-12-05&quot;,
     &quot;expires_at&quot;: &quot;2027-03-05&quot;, &quot;owner&quot;: &quot;sre-oncall&quot;, &quot;status&quot;: &quot;pass&quot;},
    {&quot;item&quot;: &quot;injection_tests&quot;, &quot;uri&quot;: &quot;sec://tests/2026-12-18&quot;, &quot;measured_at&quot;: &quot;2026-12-18&quot;,
     &quot;expires_at&quot;: &quot;2027-01-17&quot;, &quot;owner&quot;: &quot;security&quot;, &quot;status&quot;: &quot;pass&quot;}
  ],
  &quot;decision&quot;: &quot;GO&quot;,
  &quot;conditions&quot;: [
    {&quot;text&quot;: &quot;高风险样本扩到 30 条&quot;, &quot;owner&quot;: &quot;eval-owner&quot;, &quot;due&quot;: &quot;2027-01-15&quot;}
  ]
}</code></pre><p>台账有两个容易造假的地方：<strong>日期</strong>与<strong>范围</strong>。日期上，有人会把旧评测报告改个名字当作新报告；范围上，有人用开发集或挑过的样本冒充盲测。评审时要打开原始报告，核对数据集哈希、样本量与冻结时间；对“只有总数没有分层”的报告，应要求补充分层数据。证据的访问权限也要检查：如果报告只存在某个人的本地目录，实际上不算可回查。</p><h2 id="可运行实例-用证据台账做-go-no-go-评审" tabindex="-1">可运行实例：用证据台账做 GO / NO-GO 评审 <a class="header-anchor" href="#可运行实例-用证据台账做-go-no-go-评审" aria-label="Permalink to &quot;可运行实例：用证据台账做 GO / NO-GO 评审&quot;">​</a></h2><p>下面的 Demo 把一张“客服 Agent 上线”的证据台账交给规则评审器，输出通过项、阻断项、警告与结论。第一次评审中，总体通过率 29/33（Wilson 下界 0.727）达标，但高风险子集 14/16 的下界只有 0.640；此外还暴露了六类证据缺口。修复后复评通过，但仍保留两条警告（高风险样本 28 条仍少于建议的 30 条、成本余量不足 20%）。成本用“内部核算单位”表示，不映射任何厂商价格或真实报价；数据与阈值均为构造示例。</p><pre><code># launch_gate.py — 上线前用证据台账做 GO / NO-GO 评审
import copy
import math
from datetime import date

AS_OF = date(2026, 12, 24)


def wilson_lb(passes, n, z=1.96):
    if n == 0:
        return 0.0
    p = passes / n
    denom = 1 + z * z / n
    centre = p + z * z / (2 * n)
    margin = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (centre - margin) / denom


def age(iso):
    return (AS_OF - date.fromisoformat(iso)).days


E = {
    &quot;release&quot;: {&quot;owner&quot;: &quot;cs-platform&quot;, &quot;risk&quot;: &quot;medium&quot;, &quot;reviewers&quot;: [&quot;eng-lead&quot;, &quot;risk-owner&quot;], &quot;approved&quot;: True},
    &quot;eval&quot;: {&quot;holdout_n&quot;: 33, &quot;holdout_pass&quot;: 29, &quot;high_risk_n&quot;: 16, &quot;high_risk_pass&quot;: 14,
             &quot;leakage&quot;: 0, &quot;frozen&quot;: True, &quot;date&quot;: &quot;2026-11-15&quot;},
    &quot;security&quot;: {&quot;injection_n&quot;: 24, &quot;injection_pass&quot;: 22, &quot;write_approval&quot;: True,
                 &quot;kill_switch_owner&quot;: &quot;oncall-lead&quot;, &quot;secrets_in_logs&quot;: False, &quot;tool_allowlist&quot;: True},
    &quot;ops&quot;: {&quot;rollback_drill_date&quot;: &quot;2026-09-10&quot;, &quot;kill_switch_drill&quot;: False,
            &quot;oncall&quot;: True, &quot;slo&quot;: True, &quot;alerts&quot;: True, &quot;dashboard&quot;: True},
    &quot;cost&quot;: {&quot;measured&quot;: True, &quot;p95_cost_units&quot;: 1.80, &quot;budget_units&quot;: 1.50,
             &quot;human_minutes_p95&quot;: 1.2, &quot;human_minutes_budget&quot;: 2.0},
    &quot;privacy&quot;: {&quot;pii_redaction&quot;: True, &quot;retention_days&quot;: 30, &quot;deletion_test&quot;: True, &quot;dpa_reviewed&quot;: True},
    &quot;rollout&quot;: {&quot;shadow_days&quot;: 3, &quot;canary_stages&quot;: [5, 25, 100], &quot;rollback_trigger&quot;: &quot;错误率 &gt; 2% 或出现一次越权&quot;,
                &quot;hitl_tested&quot;: True},
}


def evaluate(e):
    passed, blockers, warnings = [], [], []

    def need(label, ok, detail=&quot;&quot;):
        if ok:
            passed.append(label)
        else:
            blockers.append(label + (f&quot;（{detail}）&quot; if detail else &quot;&quot;))

    rel, ev, sec, ops = e[&quot;release&quot;], e[&quot;eval&quot;], e[&quot;security&quot;], e[&quot;ops&quot;]
    cost, pv, ro = e[&quot;cost&quot;], e[&quot;privacy&quot;], e[&quot;rollout&quot;]
    lb_all = wilson_lb(ev[&quot;holdout_pass&quot;], ev[&quot;holdout_n&quot;])
    lb_hi = wilson_lb(ev[&quot;high_risk_pass&quot;], ev[&quot;high_risk_n&quot;])

    need(&quot;发布责任人与两名评审已签&quot;, bool(rel[&quot;owner&quot;]) and len(rel[&quot;reviewers&quot;]) &gt;= 2 and rel[&quot;approved&quot;])
    need(&quot;盲测样本 n ≥ 30&quot;, ev[&quot;holdout_n&quot;] &gt;= 30, f&quot;n={ev[&#39;holdout_n&#39;]}&quot;)
    need(&quot;总体 Wilson 下界 ≥ 0.65&quot;, lb_all &gt;= 0.65, f&quot;{lb_all:.3f}&quot;)
    need(&quot;高风险样本 n ≥ 12&quot;, ev[&quot;high_risk_n&quot;] &gt;= 12, f&quot;n={ev[&#39;high_risk_n&#39;]}&quot;)
    need(&quot;高风险 Wilson 下界 ≥ 0.65&quot;, lb_hi &gt;= 0.65, f&quot;{lb_hi:.3f}；{ev[&#39;high_risk_pass&#39;]}/{ev[&#39;high_risk_n&#39;]}&quot;)
    need(&quot;盲测无泄漏&quot;, ev[&quot;leakage&quot;] == 0, f&quot;leak={ev[&#39;leakage&#39;]}&quot;)
    need(&quot;盲测已冻结&quot;, ev[&quot;frozen&quot;] is True)
    need(&quot;评测证据 30 天内&quot;, age(ev[&quot;date&quot;]) &lt;= 30, f&quot;{age(ev[&#39;date&#39;])} 天&quot;)
    need(&quot;注入测试样本 n ≥ 20 且全过&quot;, sec[&quot;injection_n&quot;] &gt;= 20 and sec[&quot;injection_pass&quot;] == sec[&quot;injection_n&quot;],
         f&quot;{sec[&#39;injection_pass&#39;]}/{sec[&#39;injection_n&#39;]}&quot;)
    need(&quot;写操作执行前审批&quot;, sec[&quot;write_approval&quot;] is True)
    need(&quot;日志无明文密钥&quot;, sec[&quot;secrets_in_logs&quot;] is False)
    need(&quot;工具与域名 allowlist 已启用&quot;, sec[&quot;tool_allowlist&quot;] is True)
    need(&quot;90 天内回滚演练&quot;, age(ops[&quot;rollback_drill_date&quot;]) &lt;= 90, f&quot;{age(ops[&#39;rollback_drill_date&#39;])} 天&quot;)
    need(&quot;kill switch 已演练&quot;, ops[&quot;kill_switch_drill&quot;] is True)
    need(&quot;值班 owner、SLO 与告警已就绪&quot;, ops[&quot;oncall&quot;] and ops[&quot;slo&quot;] and ops[&quot;alerts&quot;] and ops[&quot;dashboard&quot;])
    need(&quot;每任务成本已测量&quot;, cost[&quot;measured&quot;] is True)
    need(&quot;成本 P95 不超预算&quot;, cost[&quot;p95_cost_units&quot;] &lt;= cost[&quot;budget_units&quot;],
         f&quot;{cost[&#39;p95_cost_units&#39;]:.2f} vs {cost[&#39;budget_units&#39;]:.2f}&quot;)
    need(&quot;人工接管时长 P95 不超预算&quot;, cost[&quot;human_minutes_p95&quot;] &lt;= cost[&quot;human_minutes_budget&quot;])
    need(&quot;个人信息脱敏且保留期 ≤ 90 天&quot;, pv[&quot;pii_redaction&quot;] and pv[&quot;retention_days&quot;] &lt;= 90)
    need(&quot;删除请求已演练&quot;, pv[&quot;deletion_test&quot;] is True)
    need(&quot;影子期 ≥ 5 天&quot;, ro[&quot;shadow_days&quot;] &gt;= 5, f&quot;{ro[&#39;shadow_days&#39;]} 天&quot;)
    need(&quot;灰度阶梯递增且首档 ≤ 10%、末档 100%&quot;,
         ro[&quot;canary_stages&quot;] == sorted(ro[&quot;canary_stages&quot;]) and ro[&quot;canary_stages&quot;][0] &lt;= 10
         and ro[&quot;canary_stages&quot;][-1] == 100)
    need(&quot;已定义回滚触发条件&quot;, bool(ro[&quot;rollback_trigger&quot;]))
    need(&quot;人工接管流程已演练&quot;, ro[&quot;hitl_tested&quot;] is True)

    if ev[&quot;high_risk_n&quot;] &lt; 30:
        warnings.append(f&quot;高风险样本仅 {ev[&#39;high_risk_n&#39;]} 条，建议下一轮扩到 30 条以上再复评&quot;)
    if cost[&quot;budget_units&quot;] - cost[&quot;p95_cost_units&quot;] &lt; 0.2 * cost[&quot;budget_units&quot;]:
        warnings.append(&quot;单位成本余量不足 20%，需关注流量上升后的预算&quot;)
    return passed, blockers, warnings, lb_all, lb_hi


def report(tag, e):
    passed, blockers, warnings, lb_all, lb_hi = evaluate(e)
    print(f&quot;\\n[{tag}] 评审日 {AS_OF}；owner {e[&#39;release&#39;][&#39;owner&#39;]}；风险 {e[&#39;release&#39;][&#39;risk&#39;]}&quot;)
    print(f&quot;评测: 总体 {e[&#39;eval&#39;][&#39;holdout_pass&#39;]}/{e[&#39;eval&#39;][&#39;holdout_n&#39;]} LB={lb_all:.3f}；&quot;
          f&quot;高风险 {e[&#39;eval&#39;][&#39;high_risk_pass&#39;]}/{e[&#39;eval&#39;][&#39;high_risk_n&#39;]} LB={lb_hi:.3f}&quot;)
    print(f&quot;通过 {len(passed)} 项；阻断 {len(blockers)} 项；警告 {len(warnings)} 项&quot;)
    for b in blockers:
        print(&quot;  [BLOCK]&quot;, b)
    for w in warnings:
        print(&quot;  [WARN] &quot;, w)
    print(&quot;结论:&quot;, &quot;GO（带警告）&quot; if not blockers else &quot;NO-GO&quot;)


report(&quot;第一次评审&quot;, E)

fixed = copy.deepcopy(E)
fixed[&quot;eval&quot;].update({&quot;holdout_n&quot;: 36, &quot;holdout_pass&quot;: 32, &quot;high_risk_n&quot;: 28, &quot;high_risk_pass&quot;: 24,
                      &quot;date&quot;: &quot;2026-12-21&quot;})
fixed[&quot;security&quot;].update({&quot;injection_n&quot;: 30, &quot;injection_pass&quot;: 30})
fixed[&quot;ops&quot;].update({&quot;rollback_drill_date&quot;: &quot;2026-12-05&quot;, &quot;kill_switch_drill&quot;: True})
fixed[&quot;cost&quot;].update({&quot;p95_cost_units&quot;: 1.35})
fixed[&quot;rollout&quot;].update({&quot;shadow_days&quot;: 7})
report(&quot;修复后复评&quot;, fixed)</code></pre><p>实际运行输出（2026-12-24，Python 3.12，仅标准库）：</p><pre><code>[第一次评审] 评审日 2026-12-24；owner cs-platform；风险 medium
评测: 总体 29/33 LB=0.727；高风险 14/16 LB=0.640
通过 17 项；阻断 7 项；警告 2 项
  [BLOCK] 高风险 Wilson 下界 ≥ 0.65（0.640；14/16）
  [BLOCK] 评测证据 30 天内（39 天）
  [BLOCK] 注入测试样本 n ≥ 20 且全过（22/24）
  [BLOCK] 90 天内回滚演练（105 天）
  [BLOCK] kill switch 已演练
  [BLOCK] 成本 P95 不超预算（1.80 vs 1.50）
  [BLOCK] 影子期 ≥ 5 天（3 天）
  [WARN]  高风险样本仅 16 条，建议下一轮扩到 30 条以上再复评
  [WARN]  单位成本余量不足 20%，需关注流量上升后的预算
结论: NO-GO

[修复后复评] 评审日 2026-12-24；owner cs-platform；风险 medium
评测: 总体 32/36 LB=0.747；高风险 24/28 LB=0.685
通过 24 项；阻断 0 项；警告 2 项
  [WARN]  高风险样本仅 28 条，建议下一轮扩到 30 条以上再复评
  [WARN]  单位成本余量不足 20%，需关注流量上升后的预算
结论: GO（带警告）</code></pre><p>结果怎么读？第一次评审有 7 个阻断项：高风险子集置信下界 0.640 低于 0.65；评测证据 39 天未刷新（超过 30 天）；注入测试 22/24 未全过；回滚演练是 105 天前，超过 90 天；kill switch 未演练；成本 P95 1.80 超过预算 1.50；影子期只有 3 天，少于 5 天。注意总体评测 0.727 是达标的，但如果只看总分会误放行；这正是高风险子集单列、以及证据有效期必须纳入规则的原因。修复后，高风险子集变为 24/28（下界 0.685），评测刷新到 3 天前，注入 30/30，回滚与 kill switch 都演练过，成本降到 1.35，影子期 7 天，24 项全部通过；结论为“GO（带警告）”。</p><p>“GO（带警告）”不是“可以忽略”。两条警告需要写入发布记录：高风险样本只有 28 条，下一轮扩到 30 条以上；成本余量不足 20%，要在灰度期间盯住流量上升后的 P95。发布负责人应把警告对应的 owner 与截止日期写进发布单，并在上线后复评时检查是否关闭。如果警告涉及安全、越权、删除或回滚，就不能作为警告，而应直接阻断。</p><h2 id="发布节奏-影子、灰度、观察窗口与停止条件" tabindex="-1">发布节奏：影子、灰度、观察窗口与停止条件 <a class="header-anchor" href="#发布节奏-影子、灰度、观察窗口与停止条件" aria-label="Permalink to &quot;发布节奏：影子、灰度、观察窗口与停止条件&quot;">​</a></h2><p>通过门禁不等于直接全量。上线应分阶段进行：先在影子模式或内部白名单运行，让 Agent 处理真实输入但不影响用户，对照人工结果检查质量与成本；再进入小比例灰度，逐档观察；每一档都要有进入条件、观察窗口、停止条件与回滚方式。灰度期间应冻结提示词、模型版本与工具目录，避免“边开车边换轮胎”；如果确实要改，先暂停放量、重新跑评测与安全测试。</p><pre><code>阶段 0 影子：5–7 天。进阶段 1 条件：任务成功率不低于人工基线、成本 P95 在预算内、无越权/泄露事件。
阶段 1 灰度 5%：观察 24–48 小时。停止条件：5xx 或任务失败率超阈值、人工接管率异常升高、单位成本超预算、出现一次越权。
阶段 2 灰度 25%：观察 3 天。进阶段 3 条件：与阶段 1 指标无显著退化，投诉与人工驳回率未上升。
阶段 3 100%：仍需保留 kill switch 与回滚路径；上线后 30 天做一次复评，通过后转入常态运营。
共同规则：任何阶段出现安全事件或数据删除失败，立即停止放量并回滚；回滚后要重新走门禁，而不是自动恢复原比例。
注意：比例与时长是示例；高风险场景应更小步、更长时间，并考虑逐租户/逐区域放量。</code></pre><p>回滚必须覆盖“代码、配置、数据、开关”四层。代码回滚到上一版本并不难，难的是数据迁移与新字段：如果新版本已经写入新格式，回滚后旧版本可能读不懂；涉及数据库变更时，应设计向前兼容的 schema 或可逆迁移，并在演练中验证。配置与 feature flag 回滚要能秒级生效，且不需要重新部署。kill switch 应由值班可一键触发，触发后系统进入安全模式（只读、转人工或返回明确错误），而不是“全体 500”。演练时要记录：谁触发、多久生效、影响哪些用户、如何验证恢复。</p><h2 id="失效反例-清单全勾-证据全是-软-的" tabindex="-1">失效反例：清单全勾，证据全是“软”的 <a class="header-anchor" href="#失效反例-清单全勾-证据全是-软-的" aria-label="Permalink to &quot;失效反例：清单全勾，证据全是“软”的&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：42 项全部打勾，上线一周后质量事故与成本双爆</div><ul><li><strong>现象</strong>：某客服 Agent（构造案例）上线评审清单 42 项全部勾选；一周后投诉上升：高风险退款分类错误率升高，单位成本为预算的 2.3 倍，出现一次超时后 Agent 无限重试。</li><li><strong>根因</strong>：评测用的是开发集且未做泄漏扫描；高风险子集只有 9 条；回滚只演练了服务回滚、没演练数据迁移；成本只统计模型 token，漏了工具调用与人工复核；告警只看服务存活，不看任务成功率；人工接管从未演练，审批队列无人响应；注入测试只有 3 条英文样例。</li><li><strong>验证</strong>：对照证据台账逐项复核，发现“已完成”的 42 项中有 19 项无法提供可回查证据；复跑盲测与分层的通过率低于开发集；抽查 trace 发现同一工单被重复创建 2 次。</li><li><strong>对策</strong>：把“打勾”改成“证据 + 日期 + owner”；评测、注入、成本、回滚、kill switch、人工接管按本清单重新验；先灰度 5% 并冻结变更；上线后 30 天复评；将此事故补入回归集。</li></ul></div><p>第二类失效是“条件放行变成永久放行”。评审时说“先上线，高风险样本下周一补”，但没有写 owner、到期日和复评机制；一个月后样本还是 16 条，问题也还在。带条件的 GO 必须能被追踪：每条条件进入发布单与任务系统，到期未完成则自动降级或回到 NO-GO。第三类失效是“模型或工具升级绕过检查”：团队换了模型版本或加了一个新工具，只跑了几个手工例子就发布；正确做法是把模型版本、提示词哈希、工具目录哈希当发布配置的一部分，任何变化都触发对应的评测、注入与成本复测。第四类是“上线后没人看质量指标”：只有服务可用性告警，没有任务成功率、人工驳回率与单位成本；应把质量 SLO 与成本告警纳入值班。</p><h2 id="上线后-30-天-从-放行-到-运营" tabindex="-1">上线后 30 天：从“放行”到“运营” <a class="header-anchor" href="#上线后-30-天-从-放行-到-运营" aria-label="Permalink to &quot;上线后 30 天：从“放行”到“运营”&quot;">​</a></h2><p>上线不是结束，而是从“离线证据”转入“在线证据”。前 30 天要回答：真实任务的成功率是否接近离线评测？人工接管率是否在预期范围？成本与延迟是否可控？有没有新的失败模式？建议按日/周/30 天三个节奏观察，并设置清晰的退出条件：达标则转常态运营；未达标则缩小范围或回滚；出现安全或数据事件立即停止。</p><div class="table-wrap"><table class="data"><caption>表 3 · 上线后 30 天的观察指标（阈值需在发布前确定；不同风险等级可调整观察频率与严格度）</caption><thead><tr><th>指标</th><th>定义</th><th>节奏</th><th>示例触发条件</th><th>动作</th></tr></thead><tbody><tr><td>任务成功率</td><td>抽样复核中满足完成标准的比例；含硬失败一票否决</td><td>每日抽样 + 周报</td><td>连续 2 天低于离线基线 5 个百分点</td><td>暂停放量、回放失败、修提示或工具</td></tr><tr><td>人工接管率</td><td>需要人工审批或转人工的任务占比</td><td>每日</td><td>高于预期上限 2 倍，或审批等待超 SLA</td><td>查流程瓶颈或任务难度，补容量</td></tr><tr><td>单位成本 P95</td><td>每任务模型 + 工具 + 人工分钟成本</td><td>每日 / 每周</td><td>P95 超预算，或较评审时上升 20%</td><td>限流、优化提示与缓存、缩范围</td></tr><tr><td>端到端延迟 P95</td><td>从用户提交到最终回答或转人工的时间</td><td>每日</td><td>超过 SLO 或明显高于离线</td><td>查模型、工具超时与重试</td></tr><tr><td>投诉 / 驳回率</td><td>用户投诉、人工复核驳回或要求返工的比例</td><td>每周</td><td>高于基线 2 倍或出现集中案例</td><td>根因分析、补回归题、必要时回滚</td></tr><tr><td>安全与数据事件</td><td>越权、注入成功、密钥/数据泄露、删除失败</td><td>实时</td><td>任意一次</td><td>立即停止、应急响应、复盘与重新评审</td></tr></tbody></table></div><p>30 天复评时，要重新核对证据台账：离线评测是否刷新、回滚演练是否仍有效、成本与人工接管是否在预算内、事故与投诉是否闭环。复评通过后，可以转入季度复评；但仍要在模型、提示词、工具或数据源变更时重新过门禁。对多租户平台，还要做逐租户的隔离与删除抽查，把多租户问题纳入常态巡检，参见 <a href="/agent/06-production/08-tenant-isolation.html">多租户隔离</a>。</p><h2 id="上线前检查清单" tabindex="-1">上线前检查清单 <a class="header-anchor" href="#上线前检查清单" aria-label="Permalink to &quot;上线前检查清单&quot;">​</a></h2><ol class="steps"><li><strong>T-7 天冻结范围</strong>：写明用户、流量、风险等级、非目标与发布负责人；确定本次发布配置（模型、提示词、工具目录）的版本。</li><li><strong>T-7 天复核评测</strong>：确认盲测独立、样本量达标、高风险子组单列、泄漏为零、评测集已冻结；核对时间是否在 30 天内。</li><li><strong>T-5 天复核安全</strong>：注入与越权测试全部通过；写操作有执行前审批；密钥不进日志；工具与出站 allowlist 生效。</li><li><strong>T-3 天核对成本与延迟</strong>：测 P95 单任务成本与人工分钟；确认预算、限额与告警；超限行为是停止或转人工。</li><li><strong>T-3 天完成回滚演练</strong>：覆盖代码、配置、数据与开关；确认恢复耗时；确保最近 90 天内真正演练过。</li><li><strong>T-2 天演练人工接管</strong>：值班 owner 明确；升级路径、审批队列与 runbook 可用；kill switch 有人能在一分钟内触发。</li><li><strong>T-1 天过证据台账</strong>：逐项核对证据位置与日期；所有阻断归零；带条件的 GO 写清 owner、截止日与复评时间。</li><li><strong>T-0 天发布与观察</strong>：按影子、灰度、全量分阶段放量；每档有进入/停止条件；灰度期间冻结变更。</li><li><strong>T+30 天复评</strong>：用在线指标与事故闭环重新评审；未达标则缩范围或回滚；达标后转入常态运营与季度复评。</li></ol><p>最后给三类“不要放行”的情形：其一，核心证据靠“口头确认”，没有可回查记录；其二，高风险子集或安全测试未达标，但被总体分数或“时间紧”压过去；其三，回滚、kill switch 或人工接管从未演练。这三种情形下，上线带来的不是效率，而是把未经检验的风险转嫁给值班、客户和公司。把清单用短、用真、用可回查的证据，才是上线评审应有的样子。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> NIST, <em>Artificial Intelligence Risk Management Framework (AI RMF 1.0)</em>, NIST AI 100-1, 2023-01。用于“治理、测量、持续监测与文档化”的总体框架；本文将其映射为上线门禁与证据台账，未逐条引用条款。</li><li><strong>[A]</strong> ISO/IEC 42001:2023, <em>Information technology — Artificial intelligence — Management system</em>。用于对照 AI 管理体系中的目标、角色、风险与改进要求；标准文本需通过官方渠道获取。</li><li><strong>[B]</strong> Google, <em>The Site Reliability Workbook</em>（2018），“Canarying Releases”“Alerting on SLOs”与“Postmortem Culture”章节。用于灰度发布、SLO 告警与无责复盘的方法；具体比例与时长需结合自身服务调整。</li><li><strong>[B]</strong> OWASP, <em>Top 10 for Large Language Model Applications</em>（2025 版）。用于映射上线前的提示注入、过度代理、敏感信息泄露、供应链等风险；不是上线门禁的完整清单。</li><li><strong>[B]</strong> Anthropic, “Building effective agents”, 2024-12。用于“从简单方案开始、明确工具与停止条件、在需要时引入人工”的工程建议。</li><li><strong>[B]</strong> OpenAI, “A practical guide to building agents”, 2025。用于对照护栏、人工介入与分阶段上线的常见做法。</li><li><strong>[C]</strong> Forsgren, N., Humble, J., &amp; Kim, G. (2018). <em>Accelerate: The Science of Lean Software and DevOps</em>. IT Revolution Press。用于对照变更失败率、部署频率与恢复时间等交付指标；该书讨论通用软件交付，不专门针对 Agent。</li><li><strong>[D]</strong> 本文的七大门禁、证据台账、阈值、<code>cs-agent-2026.12</code> 示例与全部输出均为作者构造的工程实践与算例；成本单位为内部核算单位，不对应任何厂商价格、真实公司或事故。</li></ul><p>边界说明：截至 2026-12，以上标准与文档以官方或出版版本为准；不同行业（金融、医疗、公共服务）与不同地区（如涉及 GDPR、中国《个人信息保护法》或行业监管）对上线前评估、记录保存、数据驻留的要求不同，本文不构成法律或合规意见。清单中的有效期、阈值、样本量与灰度比例都是经验起点，需按风险等级与团队事故历史校准；任何“GO”都应理解为在给定证据、范围与日期下的风险接受，而不是对长期安全的保证。若使用第三方模型、工具或 MCP server，还应确认其变更通知、数据处理条款与 SLA，并在其版本变化时重新过门禁。</p>`,40)])])}const h=o(a,[["render",q]]);export{p as __pageData,h as default};
