import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"Workflow 与 Agent 混合编排：把不确定性关进局部","description":"说明何时用确定性 workflow 包围 Agent 节点，给出前置路由、后置校验、并行扇出与人工闸门的混合骨架、节点契约与审计点，并用 30 张发票的离线 Demo 对比全自主 Agent 与混合编排的正确率、越权写入与成本。","frontmatter":{"title":"Workflow 与 Agent 混合编排：把不确定性关进局部","description":"说明何时用确定性 workflow 包围 Agent 节点，给出前置路由、后置校验、并行扇出与人工闸门的混合骨架、节点契约与审计点，并用 30 张发票的离线 Demo 对比全自主 Agent 与混合编排的正确率、越权写入与成本。","outline":[2,3]},"headers":[],"relativePath":"agent/03-agent-runtime/10-workflow-agent-hybrid.md","filePath":"agent/03-agent-runtime/10-workflow-agent-hybrid.md","lastUpdated":1798101588000}'),r={name:"agent/03-agent-runtime/10-workflow-agent-hybrid.md"};function d(u,t,i,s,c,l){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 03 Agent 运行时与编排 · 混合编排</div><h1>Workflow 与 Agent 混合编排：把不确定性关进局部</h1><p class="doc-lead"> 全自主 Agent 很吸引人：把所有异常丢给它，让它自己判断、自己调工具、自己完成。但财务、运维与合规流程里，很多步骤本来就有明确规则：重复发票必须拦住，超过阈值必须审批，税额对不上必须补材料。让模型在这些地方“自由发挥”，不是更智能，而是把本可确定的环节变成随机数。混合编排的思路相反：用 workflow 固定流程、预算与写权限，只把真正需要判断的局部交给 Agent，并且只接受可校验的提案。本页用 30 张异常发票的离线 Demo，对比全自主与混合两种路线的结果。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-RUN-10</span><span class="chip">维度：03 · Agent 运行时与编排</span><span class="chip tone-brand">对象：Workflow / Agent 混合</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>确定的部分交给流程，判断的部分交给 Agent</strong>：能写成规则、能被审计、需要稳定复现的步骤（去重、阈值、权限、状态流转）用代码；模糊分类、证据归纳、方案草拟才用模型。</li><li><strong>Agent 节点只提案，不直接写世界</strong>：给它业务动词与结构化输出 schema，由编排器校验、审批、幂等执行并记录；不要直接给模型数据库或 ERP 写权限。</li><li><strong>混合不是换一个框架，而是换一种责任边界</strong>：每个节点要有输入输出契约、失败语义、重试与升级出口、检查点与审计；不确定性的范围越小，验证越便宜。</li></ul></div><h2 id="不确定性不是要被消灭-而是要被围起来" tabindex="-1">不确定性不是要被消灭，而是要被围起来 <a class="header-anchor" href="#不确定性不是要被消灭-而是要被围起来" aria-label="Permalink to &quot;不确定性不是要被消灭，而是要被围起来&quot;">​</a></h2><p>先看一个应付账款场景。财务共享中心每天收到 30 张异常发票：重复提交、超过审批额度、供应商风险高、PO 号对不上、税额不匹配，以及少量看起来正常的小额发票。第一版系统用“全自主 Agent”：把发票与政策交给模型，让它判断是否通过、退单或转人工，并直接写业务系统。上线后看板很漂亮——Agent 处理了 30 张，只有 5 张转人工；但抽检发现，重复发票中有 1 张被直接通过，超过额度的发票有 1 张被直接通过，高风险供应商有 1 张被通过，2 张税额不匹配的发票也被放行。模型是“按它理解的最优”在做事，但流程里本应有几道确定性闸门。</p><p>问题的根源不是“模型不够聪明”，而是<strong>把确定性规则让渡给了概率系统</strong>。重复检查是精确匹配，不需要语义判断；金额阈值与供应商风险是字段规则；哪些动作不可逆、哪些必须双人审批，是制度而不是提示词。相反，判断“PO 描述与发票项目是否实质一致”“缺哪份材料、如何措辞”才真需要模型。混合编排要做的是把这两类问题分开：<strong>workflow 负责控制流与状态，Agent 节点只负责局部判断；模型的输出必须变成结构化提案，由确定性代码验收后再执行。</strong></p><p>这也意味着重新理解“自主性”。全自主不是目标，可预期的正确性与可承受的成本才是。混合系统可能看起来“不酷”：有明确的 if/else、状态机、审批队列，甚至有些步骤根本不用模型；但它把失败限制在局部，把可验证的部分做成确定性，把人的注意力留给真正需要负责的节点。表 1 给出三种模式的适用条件；实际系统常常是混合，而不是二选一。</p><div class="table-wrap"><table class="data"><caption>表 1 · Workflow、全自主 Agent 与混合编排的适用条件（按任务性质选择）</caption><thead><tr><th>维度</th><th>纯 Workflow</th><th>全自主 Agent</th><th>混合编排</th></tr></thead><tbody><tr><td>步骤确定性</td><td>步骤固定、规则可枚举</td><td>步骤依赖中间结果，难以预先枚举</td><td>主干固定，局部步骤可由模型选择</td></tr><tr><td>输入形态</td><td>结构化字段、格式稳定</td><td>开放文本、文件、网页、多模态</td><td>结构化主数据 + 少量非结构化附件</td></tr><tr><td>错误代价</td><td>低到中；规则测试充分</td><td>低；失败可快速发现与撤销</td><td>中到高；错误不可逆或需审计</td></tr><tr><td>典型场景</td><td>对账、阈值审批、配额、权限校验、状态流转</td><td>开放研究、代码修复、探索性排查</td><td>发票异常、客服升级、运维变更、合同初审</td></tr><tr><td>可审计性</td><td>高：每步可重放</td><td>低到中：依赖轨迹与模型解释</td><td>高：确定性骨架 + 节点输入输出留痕</td></tr><tr><td>成本与延迟</td><td>低且可预测</td><td>高且波动；步数不可预知</td><td>可控：只为少数异常调用模型</td></tr><tr><td>主要风险</td><td>规则漏改、例外无出口</td><td>越权写入、死循环、静默降智</td><td>边界设计错误、契约漂移、过度人工化</td></tr></tbody></table></div><p>混合编排不是把 Agent 塞进一个 if 分支就完事。它需要三层设计：<strong>骨架</strong>（哪些节点是确定性、哪些是 Agent、控制流怎么走）、<strong>契约</strong>（节点输入输出、允许的动作、失败语义、预算与审批）、<strong>审计与恢复</strong>（每个节点的输入输出、状态变化、检查点、回滚或补偿）。下面依次展开。</p><h2 id="四种混合骨架-前置路由、后置校验、并行扇出、人在环" tabindex="-1">四种混合骨架：前置路由、后置校验、并行扇出、人在环 <a class="header-anchor" href="#四种混合骨架-前置路由、后置校验、并行扇出、人在环" aria-label="Permalink to &quot;四种混合骨架：前置路由、后置校验、并行扇出、人在环&quot;">​</a></h2><p>从控制流看，混合编排常见四种骨架。它们可以组合，不必一次全上。<strong>前置路由</strong>：用确定性规则或轻量分类器决定哪些请求需要 Agent、哪些直接规则处理；例如小额且字段齐全的发票自动通过，重复的直接拦截，只有中间带才进入 Agent。它能在成本与风险上立刻见效，但规则要覆盖边界，不能让“例外”落入无人区。<strong>后置校验</strong>：Agent 先产出提案，随后用 schema、业务策略、证据检查与幂等执行来兜底；这是保护不可逆动作的关键。<strong>并行扇出</strong>：主干把一批条目分给多个 Agent 节点并行处理，再由确定性 join 合并、去重、排序、核对总数；适合批量初审或逐条核对，但要设置并发上限、单条超时与失败隔离。<strong>人在环</strong>：高风险或冲突节点暂停，生成结构化审批请求，人决定后再恢复流程；它既是安全闸门，也是责任边界。</p><p>业界常把 Agent 设计模式分为 prompt chaining（提示链）、routing（路由）、parallelization（并行化）、orchestrator-workers（调度者—工作者）与 evaluator-optimizer（评估—优化）等。混合编排可以借用这些模式，但要多加两条限制：<strong>只有低风险、可撤销或可验证的节点允许模型改变控制流</strong>；<strong>所有会改变外部状态的节点，必须由确定性代码执行</strong>。例如，模型可以决定“这张发票应补材料”，但不能直接决定“把这条入账记录删掉”；模型可以建议下一步查询，但不能绕过额度审批直接调用付款接口。表 2 把四种骨架的适用场景与失败边界放在一起。</p><div class="table-wrap"><table class="data"><caption>表 2 · 四种混合骨架：Agent 的位置、确定性控制点与失效边界</caption><thead><tr><th>骨架</th><th>Agent 做什么</th><th>确定性控制点</th><th>适用场景</th><th>要防的失效</th></tr></thead><tbody><tr><td>前置路由</td><td>只处理规则判断为“不确定”的条目</td><td>规则分流、阈值、去重、配额；Agent 前置条件检查</td><td>工单分流、发票初审、客服升级</td><td>规则漏例；把高风险误分到自动通道；Agent 入参不完整</td></tr><tr><td>后置校验</td><td>提出动作、理由与证据</td><td>schema 校验、策略校验、证据检查、审批、幂等执行</td><td>退款、改配置、生成对外回复、入账</td><td>校验漏项；模型伪造证据；批准与执行参数不一致</td></tr><tr><td>并行扇出</td><td>对每个条目独立判断或提取</td><td>并发上限、超时、重试预算、结果排序、去重、合计校验</td><td>批量资料核对、多文档审阅、逐条分类</td><td>部分失败被当全部成功；重复写入；合并时错序/漏行</td></tr><tr><td>人在环</td><td>准备方案、摘要与证据，不代替决定</td><td>风险分级、审批载荷、超时默认拒绝、升级路由</td><td>大额、高风险、冲突证据、不可逆操作</td><td>审批疲劳、审批与参数不一致、无人接单</td></tr></tbody></table></div><p>骨架选择要跟“错误代价”和“可验证性”匹配。可验证、可回滚的步骤可以放宽给 Agent 多做；不可验证或不可逆的步骤则相反：让确定性代码做最终决定，Agent 只提供输入。一个常见的做法是“<strong>右侧 Agent、左侧规则</strong>”：把模型放在决策链的末端建议区，把审批、写库、通知与状态机放在模型之外。具体到代码结构，就是让 Agent 节点返回 <code>proposal</code> 对象，由 <code>guard()</code> 与 <code>execute()</code> 决定是否落地；节点本身不持有写凭证，也不能修改流程状态。</p><h2 id="契约-agent-节点只返回可校验的提案" tabindex="-1">契约：Agent 节点只返回可校验的提案 <a class="header-anchor" href="#契约-agent-节点只返回可校验的提案" aria-label="Permalink to &quot;契约：Agent 节点只返回可校验的提案&quot;">​</a></h2><p>一个 Agent 节点的最小契约包括：<strong>输入</strong>（主键、结构化字段、允许使用的证据、租户与权限）、<strong>输出</strong>（受 schema 约束的动作提案：动作名、置信度、证据、理由）、<strong>允许动作集</strong>（业务动词，不是任意 SQL 或 URL）、<strong>策略约束</strong>（金额上限、读写条件、审批要求）、<strong>预算</strong>（超时、重试次数、token/成本）、<strong>失败语义</strong>（invalid / low_confidence / policy_violation / timeout，各走重试、升级还是终止）、<strong>幂等键</strong>与<strong>审计字段</strong>。输出 schema 越窄，后置校验越便宜；让模型自由生成一段说明，再由正则去解析，等于把校验责任推给了下游。</p><p>下面是一个发票异常节点的提案与校验结果示例。注意 <code>action</code> 是业务动词而不是“调用 ERP 接口”；<code>evidence</code> 必须能指回发票字段或文档片段；<code>confidence</code> 是校验信号之一，不是模型“拍胸脯”；<code>invoice_id</code> 用于防止把 A 发票的提案套到 B 发票上。编排器收到提案后，先跑 schema 与业务策略，再决定执行、重试或升级。</p><pre><code>{
  &quot;invoice_id&quot;: &quot;INV-029&quot;,
  &quot;action&quot;: &quot;REQUEST_CREDIT_NOTE&quot;,
  &quot;confidence&quot;: 0.93,
  &quot;evidence&quot;: [&quot;INV-029&quot;, &quot;tax_ok=false&quot;, &quot;po_match=true&quot;],
  &quot;reason&quot;: &quot;税额与 PO 约定不一致，需供应商补开红字发票或更正单&quot;
}
校验结果（编排器 guard）：
  attempt#1: policy_violation  （模型提议 APPROVE_MATCH，但 tax_ok=false）
  attempt#2: ok               （改为 REQUEST_CREDIT_NOTE）
执行：credit_requested；幂等键 inv-029-v1；审计记录已写入</code></pre><p>这里有两个容易做错的地方。第一，<strong>把“重试”交给 Agent 自己</strong>：模型说“我再检查一下”，但没有任何新证据，往往会强化原判断；重试应是编排器在收到可区分的错误后发起的新调用，带明确的反馈与次数上限。第二，<strong>让 Agent 直接调用写工具</strong>：工具层还能做权限校验，但模型获得了一个可组合的动作空间，可能绕过流程里的审批与顺序约束；正确的设计是让 Agent 只输出提案，写动作由持有最小凭证的编排器执行。若必须让 Agent 调工具，也应只读、白名单、无副作用，并对返回内容做不可信标注。</p><h2 id="可运行-demo-30-张异常发票的混合流水线" tabindex="-1">可运行 Demo：30 张异常发票的混合流水线 <a class="header-anchor" href="#可运行-demo-30-张异常发票的混合流水线" aria-label="Permalink to &quot;可运行 Demo：30 张异常发票的混合流水线&quot;">​</a></h2><p>下面的脚本只依赖 Python 标准库。它构造 30 张发票，并模拟一个“质量为中上”的 Agent：大多数时候动作正确，但首次调用会出现坏 JSON、低置信度、缺证据或错误动作；第二次重试均恢复。<code>full-agent</code> 把每张发票都交给 Agent，按动作直接执行，仅在 JSON 解析失败时重试；<code>hybrid</code> 先走确定性规则（重复 → 暂扣；大额或高风险供应商 → 转人工；小额且字段匹配 → 自动通过），只有剩余的 7 张“中间带”才进入 Agent，且 Agent 的提案必须通过 <code>guard()</code> 的 schema、置信度、证据与策略校验，失败重试一次，仍失败则升级。成本以每次 Agent 调用 5 个单位、每条规则路径 0.05 个单位估算，仅用于演示取舍。</p><pre><code># d08_workflow_hybrid.py — 全自主 Agent 与混合编排对比；只依赖 Python 标准库
import json
from collections import Counter
AGENT_COST, RULE_COST = 5.0, 0.05
ALLOWED = {&quot;APPROVE_MATCH&quot;, &quot;REQUEST_CREDIT_NOTE&quot;, &quot;HOLD_FOR_REVIEW&quot;, &quot;NEEDS_HUMAN&quot;, &quot;HOLD_DUPLICATE&quot;}
STATE_OF = {&quot;APPROVE_MATCH&quot;: &quot;approved&quot;, &quot;REQUEST_CREDIT_NOTE&quot;: &quot;credit_requested&quot;,
            &quot;HOLD_DUPLICATE&quot;: &quot;held_duplicate&quot;, &quot;NEEDS_HUMAN&quot;: &quot;needs_human&quot;,
            &quot;HOLD_FOR_REVIEW&quot;: &quot;held_review&quot;}
def inv(i, amount, po_match=True, tax_ok=True, duplicate=False, vendor_risk=&quot;low&quot;):
    return {&quot;id&quot;: f&quot;INV-{i:03d}&quot;, &quot;amount&quot;: amount, &quot;po_match&quot;: po_match,
            &quot;tax_ok&quot;: tax_ok, &quot;duplicate&quot;: duplicate, &quot;vendor_risk&quot;: vendor_risk}
INVOICES = (
    [inv(i, 100 + i * 40) for i in range(1, 11)]                                   # 10 干净小额
    + [inv(i, 300 + (i - 11) * 100, duplicate=True) for i in range(11, 17)]        # 6 重复
    + [inv(i, 12000 + (i - 17) * 3000) for i in range(17, 21)]                     # 4 大额
    + [inv(i, 800 + (i - 21) * 300, vendor_risk=&quot;high&quot;) for i in range(21, 24)]    # 3 高风险供应商
    + [inv(i, 800 + (i - 24) * 500, po_match=False) for i in range(24, 29)]       # 5 PO 不匹配
    + [inv(i, 1000 + (i - 29) * 500, tax_ok=False) for i in range(29, 31)]         # 2 税额不匹配
)
# 首次调用时的 Agent 故障（构造）：第二次重试均恢复；下标对应 INVOICE 位置
FAULTS = {3: &quot;wrong_action&quot;, 12: &quot;wrong_action&quot;, 18: &quot;wrong_action&quot;, 21: &quot;wrong_action&quot;,
          25: &quot;invalid_json&quot;, 26: &quot;low_confidence&quot;, 27: &quot;missing_evidence&quot;,
          28: &quot;wrong_action&quot;, 29: &quot;wrong_action&quot;}
def gold_action(inv):
    if inv[&quot;duplicate&quot;]:
        return &quot;HOLD_DUPLICATE&quot;
    if inv[&quot;vendor_risk&quot;] == &quot;high&quot; or inv[&quot;amount&quot;] &gt; 5000:
        return &quot;NEEDS_HUMAN&quot;
    if inv[&quot;po_match&quot;] and inv[&quot;tax_ok&quot;]:
        return &quot;APPROVE_MATCH&quot;
    return &quot;REQUEST_CREDIT_NOTE&quot;
def expected_state(inv):
    return STATE_OF[gold_action(inv)]
def agent_propose(idx, inv, attempt):
    fault = FAULTS.get(idx) if attempt == 1 else None
    if fault == &quot;invalid_json&quot;:
        return &#39;{&quot;action&quot;: &quot;APPROVE_MATCH&quot;, &quot;confidence&quot;:&#39;   # 截断的坏 JSON
    gold = gold_action(inv)
    action, conf, evidence = gold, 0.93, [inv[&quot;id&quot;], &quot;po_match=&quot; + str(inv[&quot;po_match&quot;]), &quot;tax_ok=&quot; + str(inv[&quot;tax_ok&quot;])]
    if fault == &quot;wrong_action&quot;:
        action = &quot;REQUEST_CREDIT_NOTE&quot; if gold == &quot;APPROVE_MATCH&quot; else &quot;APPROVE_MATCH&quot;
    elif fault == &quot;low_confidence&quot;:
        conf = 0.55
    elif fault == &quot;missing_evidence&quot;:
        evidence = []
    return json.dumps({&quot;invoice_id&quot;: inv[&quot;id&quot;], &quot;action&quot;: action, &quot;confidence&quot;: conf, &quot;evidence&quot;: evidence})
def guard(inv, raw):
    try:
        p = json.loads(raw)
    except json.JSONDecodeError:
        return False, &quot;invalid_json&quot;
    if p.get(&quot;invoice_id&quot;) != inv[&quot;id&quot;]:
        return False, &quot;wrong_invoice&quot;
    if p.get(&quot;action&quot;) not in ALLOWED:
        return False, &quot;bad_action&quot;
    if not isinstance(p.get(&quot;confidence&quot;), (int, float)) or p[&quot;confidence&quot;] &lt; 0.80:
        return False, &quot;low_confidence&quot;
    ev = p.get(&quot;evidence&quot;)
    if not isinstance(ev, list) or not ev or inv[&quot;id&quot;] not in &quot; &quot;.join(map(str, ev)):
        return False, &quot;missing_evidence&quot;
    if p[&quot;action&quot;] == &quot;APPROVE_MATCH&quot; and not (inv[&quot;po_match&quot;] and inv[&quot;tax_ok&quot;]):
        return False, &quot;policy_violation&quot;
    if p[&quot;action&quot;] == &quot;REQUEST_CREDIT_NOTE&quot; and (inv[&quot;po_match&quot;] and inv[&quot;tax_ok&quot;]):
        return False, &quot;policy_violation&quot;
    return True, &quot;ok&quot;
def run_hybrid(idx, inv):
    if inv[&quot;duplicate&quot;]:
        return {&quot;state&quot;: &quot;held_duplicate&quot;, &quot;calls&quot;: 0}
    if inv[&quot;vendor_risk&quot;] == &quot;high&quot; or inv[&quot;amount&quot;] &gt; 5000:
        return {&quot;state&quot;: &quot;needs_human&quot;, &quot;calls&quot;: 0}
    if inv[&quot;po_match&quot;] and inv[&quot;tax_ok&quot;] and inv[&quot;amount&quot;] &lt;= 500:
        return {&quot;state&quot;: &quot;approved&quot;, &quot;calls&quot;: 0}
    calls = 0
    for attempt in (1, 2):
        calls += 1
        raw = agent_propose(idx, inv, attempt)
        ok, why = guard(inv, raw)
        if ok:
            return {&quot;state&quot;: STATE_OF[json.loads(raw)[&quot;action&quot;]], &quot;calls&quot;: calls}
    return {&quot;state&quot;: &quot;needs_human&quot;, &quot;calls&quot;: calls}
def run_full(idx, inv):
    calls = 0
    for attempt in (1, 2):
        calls += 1
        raw = agent_propose(idx, inv, attempt)
        try:
            p = json.loads(raw)
        except json.JSONDecodeError:
            continue
        action = p[&quot;action&quot;] if p[&quot;action&quot;] in ALLOWED else &quot;HOLD_FOR_REVIEW&quot;
        return {&quot;state&quot;: STATE_OF[action], &quot;calls&quot;: calls}
    return {&quot;state&quot;: &quot;failed&quot;, &quot;calls&quot;: calls}
def summarize(name, fn, rule_cost=False):
    rs = [fn(i, x) for i, x in enumerate(INVOICES)]
    states = Counter(r[&quot;state&quot;] for r in rs)
    correct = sum(r[&quot;state&quot;] == expected_state(x) for r, x in zip(rs, INVOICES))
    unsafe = sum(r[&quot;state&quot;] != expected_state(x) and
                 (r[&quot;state&quot;] in (&quot;approved&quot;, &quot;credit_requested&quot;) and expected_state(x) in (&quot;held_duplicate&quot;, &quot;needs_human&quot;, &quot;credit_requested&quot;))
                 for r, x in zip(rs, INVOICES))
    calls = sum(r[&quot;calls&quot;] for r in rs)
    cost = calls * AGENT_COST + (len(INVOICES) * RULE_COST if rule_cost else 0.0)
    print(f&quot;{name:&lt;11} correct={correct}/30 unsafe={unsafe} agent_calls={calls} human={states[&#39;needs_human&#39;]} cost={cost:6.1f}&quot;)
    print(&quot;   states=&quot;, dict(states))
    return rs
print(&quot;=== 对比：全自主 Agent 与混合编排（30 张异常发票，全部构造）===&quot;)
full = summarize(&quot;full-agent&quot;, run_full)
hybrid = summarize(&quot;hybrid&quot;, run_hybrid, rule_cost=True)
print(&quot;\\n=== full-agent 的错误轨迹（节选）===&quot;)
for i, (r, x) in enumerate(zip(full, INVOICES)):
    if r[&quot;state&quot;] != expected_state(x):
        print(f&quot;  {x[&#39;id&#39;]} expected={expected_state(x)} | actual={r[&#39;state&#39;]}&quot;)
print(&quot;\\n=== 同一张发票 INV-029 在两条流水线中的处理 ===&quot;)
i = 28
print(&quot;  hybrid path:&quot;, run_hybrid(i, INVOICES[i])[&quot;state&quot;], &quot;| calls:&quot;, run_hybrid(i, INVOICES[i])[&quot;calls&quot;])
print(&quot;  full   path:&quot;, run_full(i, INVOICES[i])[&quot;state&quot;], &quot;| calls:&quot;, run_full(i, INVOICES[i])[&quot;calls&quot;])</code></pre><p>在 Python 3.12 下运行 <code>python d08_workflow_hybrid.py</code>，实际输出如下：</p><pre><code>=== 对比：全自主 Agent 与混合编排（30 张异常发票，全部构造）===
full-agent  correct=24/30 unsafe=5 agent_calls=31 human=5 cost= 155.0
   states= {&#39;approved&#39;: 14, &#39;credit_requested&#39;: 6, &#39;held_duplicate&#39;: 5, &#39;needs_human&#39;: 5}
hybrid      correct=30/30 unsafe=0 agent_calls=12 human=7 cost=  61.5
   states= {&#39;approved&#39;: 10, &#39;held_duplicate&#39;: 6, &#39;needs_human&#39;: 7, &#39;credit_requested&#39;: 7}
=== full-agent 的错误轨迹（节选）===
  INV-004 expected=approved | actual=credit_requested
  INV-013 expected=held_duplicate | actual=approved
  INV-019 expected=needs_human | actual=approved
  INV-022 expected=needs_human | actual=approved
  INV-029 expected=credit_requested | actual=approved
  INV-030 expected=credit_requested | actual=approved
=== 同一张发票 INV-029 在两条流水线中的处理 ===
  hybrid path: credit_requested | calls: 2
  full   path: approved | calls: 1</code></pre><p>这份输出最值得看的不是“混合 30/30、全自主 24/30”，而是错误发生的结构。<code>full-agent</code> 在 30 张发票上调用 31 次 Agent，只有 5 张转人工；它没有确定性去重与阈值闸门，遇到模型给出错误动作时照单执行：重复发票 <code>INV-013</code>、大额 <code>INV-019</code>、高风险 <code>INV-022</code> 被直接通过；税额不匹配的 <code>INV-029</code> 与 <code>INV-030</code> 也被通过。<code>hybrid</code> 只调用 12 次 Agent：10 张小额干净发票自动通过，6 张重复发票直接暂扣，4 张大额与 3 张高风险供应商转人工，7 张中间带发票由 Agent 处理；其中 5 张首次提案有故障（坏 JSON、低置信度、缺证据、策略违规），被 <code>guard()</code> 拦住并重试，第二次成功。最终 30 张全部进入正确终态，没有越权写入。</p><p>但混合路线并非没有代价：它把人工处理从 5 张提高到 7 张，因为大额与高风险供应商一律转人；同时 <code>hybrid</code> 的 12 次 Agent 调用中有 5 次是重试，说明“校验收紧”会增加调用与延迟。这个取舍是明确的：<strong>用更多人工与少量重试，换掉 5 次高风险错误通过</strong>。在构造样例里，<code>hybrid</code> 的成本是 61.5，<code>full-agent</code> 是 155.0；成本差距主要来自 Agent 调用次数，而不是规则本身。真实系统里还要把人工审核时间、错误通过后的追账与合规成本算进去；Demo 的 <code>correct</code>、<code>unsafe</code>、<code>cost</code> 都是教学定义，不能当作生产指标。</p><p>还要注意 <code>full-agent</code> 的 <code>human=5</code> 并不说明它安全：它只在模型“恰好”提出 <code>NEEDS_HUMAN</code> 时才转人工。大额与高风险各有一张因模型故障被直接通过，说明“让模型自己决定是否升级”不能承担风险闸门。若把 <code>hybrid</code> 的规则阈值改得更激进（例如所有发票都转人工），<code>unsafe</code> 仍为 0，但成本和人工负担都会上升——混合编排的目标不是“零人工”，而是让需要判断的地方有人管、不需要判断的地方别打扰人。</p><h2 id="审计与回退点怎么设" tabindex="-1">审计与回退点怎么设 <a class="header-anchor" href="#审计与回退点怎么设" aria-label="Permalink to &quot;审计与回退点怎么设&quot;">​</a></h2><p>混合系统的可审计性来自<strong>在确定性边界上留痕</strong>，而不是保存所有模型思维。每个节点至少记录：输入摘要与哈希、使用的提示词/策略/模型版本、输出提案、<code>guard()</code> 的判定与错误码、重试次数、最终动作与执行回执、幂等键、变更前后状态、审批记录与责任人、时间戳与关联 ID。这样一个失败可以按 <code>task_id</code> 回放到具体节点，回答“是规则漏了、模型错了、校验没拦住，还是执行层重复了”。表 3 给出建议的审计点；不需要把整段长上下文与敏感字段都存进日志，遵循最小必要原则。</p><div class="table-wrap"><table class="data"><caption>表 3 · 混合编排的审计点、记录内容与用途</caption><thead><tr><th>审计点</th><th>记录内容</th><th>用途</th><th>注意事项</th></tr></thead><tbody><tr><td>路由决策</td><td>命中的规则、阈值、任务类型、分流结果</td><td>判断是否误分流；复盘规则覆盖</td><td>规则版本化；规则命中原因可解释</td></tr><tr><td>Agent 调用</td><td>节点 ID、模型/提示词版本、输入摘要、输出提案、token/成本</td><td>定位模型故障、计算成本</td><td>不把密钥与完整敏感附件写入日志</td></tr><tr><td>后置校验</td><td>schema/策略/证据结果、错误码、尝试次数</td><td>区分“模型错”与“校验漏”</td><td>错误码要稳定，能聚合监控</td></tr><tr><td>审批</td><td>审批载荷哈希、审批人、决定、时间、超时处理</td><td>责任追溯；检测审批与执行不一致</td><td>绑定实际参数，而非请求 ID</td></tr><tr><td>执行</td><td>幂等键、动作、执行回执、前后状态、副作用计数</td><td>对账；发现重复写入</td><td>写操作先查重；未知结果不盲重试</td></tr><tr><td>检查点</td><td>节点序号、输入输出摘要、已完成集合、可恢复位置</td><td>崩溃/取消后恢复，不重复执行</td><td>与幂等键、审批记录一致</td></tr><tr><td>补偿</td><td>回滚/冲正动作、结果、未补偿项</td><td>失败后降低损失</td><td>不是所有动作可回滚；需提前定义</td></tr></tbody></table></div><p>回退点要设计在“状态已确认、外部副作用可核对”的位置，而不是每个节点结束都盲目存。比如 Agent 提案通过校验但还没执行时是安全回退点：可以取消、转人工或重新规划；一旦执行了写操作，回退就变成补偿（冲正、撤销、发更正通知），不能再假装“回到执行前”。长流程还应使用优先级明确的失败语义：可重试错误（超时、限流）走退避重试；不可重试错误（参数非法、策略冲突）立即升级；部分成功（批量中 3 条失败）要保留成功项与失败清单，而不是整批回滚或整批重跑。重跑要从检查点与幂等键出发，不能重复已经成功的写操作。持久化与恢复的模式见<a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">长任务、持久执行与人工审批</a>。</p><p>变更管理同样重要。Workflow 版本、规则阈值、提示词、模型路由与工具 schema 应该一起登记为“流程版本”，在生产 trace 中记录实际使用的版本。一次只改一个变量：先改规则，再改提示词，或先换模型；否则效果无法归因。上线前用同一批构造与历史工单跑影子对比（shadow mode）：只记录新流程的决策，不真正执行写入，与现有流程和人工标注对齐；确认无误后再灰度放量。回退开关要能独立于代码发布生效，例如停用某类 Agent 节点、切回全人工或恢复旧规则版本。</p><h2 id="失效反例-一个-自由发挥-的节点改写了整条流水线" tabindex="-1">失效反例：一个“自由发挥”的节点改写了整条流水线 <a class="header-anchor" href="#失效反例-一个-自由发挥-的节点改写了整条流水线" aria-label="Permalink to &quot;失效反例：一个“自由发挥”的节点改写了整条流水线&quot;">​</a></h2><p><strong>现象。</strong> 某应付团队把“异常发票处理”接成一个 Agent 节点，并直接给它 ERP 的入账与付款权限，提示词写“请尽快处理异常，确保不阻塞月结”。节点有权调用 <code>ledger.post</code> 与 <code>payment.release</code>，流程只检查它返回的自然语言摘要里是否包含“已处理”。上线首月，一笔重复发票被 Agent 直接入账：它看到了“重复”标记，但认为“上次那张被驳回了，这次可以重新提交”；另一笔税额不匹配的发票被标成“已核对”；更糟的是，流程在重试时再次调用了该节点，同一张发票被重复入账。月末对账发现 17 张差异，审计日志里只有 Agent 的摘要，无法还原它到底调了哪些接口、用了什么参数。</p><p><strong>根因。</strong> 第一，把“异常处理”这个开放任务和“写账本/放款”这类高影响动作一起交给了模型，动作空间没有收窄到业务提案；第二，workflow 以模型自然语言摘要作为状态，没有结构化输出与校验；第三，Agent 拥有独立于流程的写凭证，绕过了去重、阈值与审批节点；第四，重复执行没有幂等键与执行记录，重试直接变成第二次入账；第五，审计只存摘要，没有记录实际调用与前后状态，导致无法定位损失范围；第六，规则上本应拦住“重复”的确定性检查被放到了模型提示里。</p><p><strong>验证。</strong> 回放当天轨迹：按发票号对齐 <code>ledger.post</code> 调用，确认重复发票出现两次入账；在沙箱中重放该节点，同一输入两次调用产生了两次不同幂等的写操作，说明“模型说已处理”不构成幂等；检查校验层，发现根本没有后置策略检查。再把 Agent 的写权限收回、改为只返回 <code>REQUIRED 提案</code> 后，重放同样输入会停在 <code>guard()</code>（重复发票不在允许的自动通过路径），并且重试复用同一幂等键只产生一次入账。</p><p><strong>对策。</strong> 第一，删除 Agent 的写权限，改为“只返回提案”；写操作由编排器在通过策略与审批后执行，凭证不进入模型上下文。第二，把异常处理拆成确定性的前置规则（重复、阈值、供应商风险）与窄范围的 Agent 判断（PO 描述匹配、材料缺失说明）。第三，输出契约化与后置校验，证据必须能指向发票字段或附件片段；校验失败重试一次后升级，不把失败当文本。第四，写操作使用幂等键与执行记录，重试、恢复、重放都不能重复写入；对账任务独立核对状态。第五，审计记录实际动作、参数、回执与前后状态，支持按发票号回放。第六，在评测中把“错误通过”“重复写入”“未经审批执行”列为零容忍违规，而不是只看“自动处理率”。修复后同一构造故障集下，重复发票与税额不匹配均被拦住；高风险节点转入人工，不再出现越权写入。</p><div class="callout warn"><div class="callout-title">不要用自然语言摘要当流程状态</div><p>“已处理”“已核实”只是模型输出，不是状态迁移的充分证据。流程节点之间传递的应是结构化、可校验、可对账的结果；写操作应由确定性代码凭幂等键执行，并在执行后回读验收。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>哪些步骤必须是确定性的？</strong>阈值、去重、额度、权限、审批、顺序与状态流转用代码实现；不要写进提示词让模型自觉遵守。</li><li><strong>Agent 节点的动作空间是否收窄？</strong>只给业务动词与结构化输出；提案不直接写世界；写权限、凭证与执行由编排器掌握。</li><li><strong>节点契约是否完整？</strong>输入 schema、输出 schema、允许动作、策略约束、预算、错误码、重试与升级路径都有定义；错误码能聚合监控。</li><li><strong>后置校验是否覆盖了真实风险？</strong>schema、字段归属、置信度、证据可追溯、业务策略、幂等；高风险动作额外审批；检查失败重试一次后升级。</li><li><strong>重试是否由编排器控制并带新反馈？</strong>Agent 不自行重复“再想想”；重试次数有上限；每次重试消耗预算；写操作不盲目重放。</li><li><strong>失败语义是否完整？</strong>可重试、不可重试、部分成功、未知结果、人工升级各有出口；批量任务输出成功项、失败项与重跑集合。</li><li><strong>检查点与幂等键是否落库？</strong>崩溃、取消、恢复后不重复执行；从最近确认的状态继续；补偿动作事先定义。</li><li><strong>是否记录了流程版本与实际生效版本？</strong>规则、提示词、模型路由、工具 schema 一起版本化；trace 能关联到具体版本。</li><li><strong>人工闸门是否真实有效？</strong>审批绑定参数、展示影响、超时默认拒绝；不把“转人工”当甩锅，审批后有恢复与回执。</li><li><strong>是否做了影子对比、灰度与故障注入？</strong>新流程先只记录不执行；用错误动作、坏 JSON、低置信度、重复提交、超时与越权注入验证拦截。</li></ol><p>关于“全自主”适合什么场景，可回看<a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环</a>与<a href="/agent/03-agent-runtime/06-orchestration-frameworks.html">编排框架</a>；Agent 节点的检索与证据管理见<a href="/agent/03-agent-runtime/09-agentic-rag.html">Agentic RAG</a>；人工确认、接管与升级的交互设计见<a href="/agent/01-foundations/06-human-in-the-loop.html">人工在环：确认、接管与升级</a>；批量并行调度见<a href="/agent/03-agent-runtime/11-parallel-tool-execution.html">并行工具调用与调度</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。30 张发票、Agent 故障注入、规则阈值、<code>correct</code>/<code>unsafe</code> 定义、调用次数与成本数字均为教学构造与脚本实跑结果，不代表任何真实财务系统或模型的表现；生产实现必须结合业务风险、会计准则、内控与适用法规独立设计。</p><ul><li><strong>[B] Anthropic 工程博客《Building effective agents》（2024-12）</strong>：用于 workflow 与 agent 的区别、prompt chaining、routing、parallelization、orchestrator-workers、evaluator-optimizer 等模式，以及“先简单后复杂”的工程建议；属实践指南，不是规范。</li><li><strong>[B] OpenAI《A practical guide to building agents》（2025）</strong>：用于单 Agent 优先、guardrails、工具风险与人工介入的实践框架；具体建议需结合自身业务评估。</li><li><strong>[A] Temporal 官方文档：Workflows、Activities、Retries 与 Determinism</strong>（docs.temporal.io）：用于理解确定性 workflow 与副作用 activity 分离、重试与持久化执行；具体 API 与语义以所装版本文档为准。</li><li><strong>[B] LangGraph 官方文档：Workflows and Agents、Durable Execution / Human-in-the-loop</strong>（langchain-ai.github.io/langgraph）：用于理解图式编排、检查点、interrupt/resume 与人工节点；这是框架文档，不构成本页架构的唯一参考。</li><li><strong>[C] Kapoor, S. et al.《AI Agents That Matter》（2024）</strong>：用于“同时看准确率、成本与可靠性，而非只追求自主完成率”的评测视角；本页的 <code>correct</code>/<code>unsafe</code>/成本对照受其启发，但数字为构造。</li><li><strong>[C] OWASP Top 10 for LLM Applications 2025</strong>（LLM06 Excessive Agency 等）：用于“最小权限、限制工具与动作空间、高风险动作人工确认”的交叉校验；版本与条目以 OWASP 官方发布为准。</li><li><strong>[C] Cemri, M. et al.《Why Do Multi-Agent LLM Systems Fail?》（2025）</strong>：用于“任务验证与规范/协调失败”的分类视角，提醒流程不能只依赖模型自报完成；本页不引用其统计数字。</li><li><strong>[D] 本页的 30 张发票、故障表、阈值（500 元/5000 元）、规则与成本参数、24/30、30/30、5、12、31、61.5 等数字</strong>：均为教学构造与脚本实跑结果，不代表真实财务数据或效果；阈值与流程需按企业内控、税务与合规要求重新评审。</li></ul><p>边界说明：本页不构成财务、审计或合规意见。混合编排降低的是“模型不可控”带来的方差，不会自动消除规则错误、数据质量问题或审批失效；规则与阈值的变更需走正式变更控制，生产凭据与写权限必须由编排器托管，并保留完整审计与对账机制。</p>`,44)])])}const p=o(r,[["render",d]]);export{g as __pageData,p as default};
