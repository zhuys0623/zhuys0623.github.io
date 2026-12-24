import{_ as o,o as e,c as n,a6 as u}from"./chunks/framework.CQJJZeXE.js";const l=JSON.parse('{"title":"人工在环：确认、接管与升级","description":"区分确认、接管与升级三种人工在环接口，给出按风险分级的审批策略、参数绑定与超时默认拒绝规则，并用可运行的审批路由 Demo 量化审批负担与自动化偏差风险。","frontmatter":{"title":"人工在环：确认、接管与升级","description":"区分确认、接管与升级三种人工在环接口，给出按风险分级的审批策略、参数绑定与超时默认拒绝规则，并用可运行的审批路由 Demo 量化审批负担与自动化偏差风险。","outline":[2,3]},"headers":[],"relativePath":"agent/01-foundations/06-human-in-the-loop.md","filePath":"agent/01-foundations/06-human-in-the-loop.md","lastUpdated":1798101588000}'),d={name:"agent/01-foundations/06-human-in-the-loop.md"};function r(a,t,s,i,q,p){return e(),n("div",null,[...t[0]||(t[0]=[u(`<header class="doc-head"><div class="eyebrow">Agent · 01 Agent 基础 · 人工在环</div><h1>人工在环：确认、接管与升级</h1><p class="doc-lead"> 给 Agent 加人工审核，最常见的做法是“每一步都弹窗问一下”。上线一周，值班员对四十次“是否继续”麻木地点同意，审批变成了橡皮图章；真正该拦的那一次，反而混在第十八次点击里。人工在环不是给流程加一道确认框，而是把人的注意力放在不可逆、超权限、证据冲突或责任必须落到人的节点上。本页区分确认、接管与升级三种接口，给出风险分级、参数绑定与超时默认拒绝策略，并用一个离线审批路由 Demo 演示不同结果路径与审批负担的核算。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-FND-06</span><span class="chip">维度：01 · Agent 基础</span><span class="chip tone-brand">对象：审批 / 接管 / 升级</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>人工在环的目标是“有效监督”，不是“增加点击”</strong>：只读、可逆、低风险动作自动放行并事后抽检；不可逆、超限与冲突场景才进入人的决策点。</li><li><strong>确认必须绑定到具体动作与参数</strong>：审批的是“给订单 A-1042 原路退款 129.00 元”，不是“这个请求看起来没问题”。参数变化后旧批准作废。</li><li><strong>超时默认拒绝，不是默认放行</strong>：没人确认就保持不执行；需要继续推进时升级给下一个责任层级，而不是让 Agent 自己“先做了再说”。</li></ul></div><h2 id="人工在环不是-每步都问一遍" tabindex="-1">人工在环不是“每步都问一遍” <a class="header-anchor" href="#人工在环不是-每步都问一遍" aria-label="Permalink to &quot;人工在环不是“每步都问一遍”&quot;">​</a></h2><p>“Human-in-the-loop”在中文里常被译作“人工在环”，意思是让有权限的人在关键节点参与判断。它包含三种很不一样的交互：<strong>确认</strong>（confirm）是在副作用发生前对某个具体动作说同意或不同意；<strong>接管</strong>（takeover）是由人临时接手当前会话或工具，亲自完成一段操作；<strong>升级</strong>（escalate）则是把决策权交给更高层级的人或另一个团队。把三者混成“弹窗问一下”，系统会在需要真正接管时给不出上下文，在需要升级时找不到责任人，在只需自动放行时却浪费人的注意力。</p><p>最常见的反模式是“审批剧场”。某客服系统给 Agent 的每一轮工具调用都加确认，包括查订单、查政策、写备注。值班员前五分钟还逐条读，半小时后已经形成肌肉记忆：新弹窗出现，光标默认在“同意”，回车即可继续。此时审批流在形式上完整，监督实质已经消失。安全研究里把这种现象归入自动化偏差与警觉性下降：人对自动化系统的信任会随顺畅体验增加，进而减少主动核查；当系统看起来可靠时，异常刚好容易被忽略。更糟的是，如果界面把“同意”放在默认焦点、把“拒绝”藏在二级菜单，疲劳会被界面进一步放大。</p><p>要避免审批剧场，先回答“这件事错过时，损失是否可逆、责任是否必须落在人身上”。只读查询和可逆的小改动不需要事前逐条点头，用自动放行加事后抽检更有效率；资金、权限、外发、删除、批量操作，以及证据冲突或超出策略权限的请求，才应进入人的决策。<strong>人不是 Agent 的每一步校验器，而是风险边界的守门人。</strong> 表 1 给出一种按风险分级的默认策略；门槛值由业务自己定，这里只是演示。</p><div class="table-wrap"><table class="data"><caption>表 1 · 按风险分级的默认审批策略（金额、时限与级别为演示取值，不是通用标准）</caption><thead><tr><th>级别</th><th>典型动作</th><th>审批要求</th><th>超时</th><th>超时默认</th><th>执行与审计</th></tr></thead><tbody><tr><td>0 · 只读</td><td>查订单、查政策、读工单</td><td>无需事前审批</td><td>—</td><td>—</td><td>自动放行；记录访问来源与敏感字段</td></tr><tr><td>1 · 可逆低风险</td><td>加内部备注、改草稿、调整未提交的表单</td><td>自动放行，事后抽检</td><td>—</td><td>—</td><td>保留撤销能力；按周抽样复核</td></tr><tr><td>2 · 不可逆中影响</td><td>200 元以内原路退款、发送单封内部邮件</td><td>1 人确认，展示参数与影响</td><td>10 分钟</td><td>不执行，转升级或放弃</td><td>批准后执行一次；回执与审批绑定</td></tr><tr><td>3 · 高影响</td><td>超过 200 元退款、批量外发、删除记录、改权限</td><td>2 人确认或主管复核</td><td>30 分钟</td><td>不执行，升级至当班主管</td><td>双人控制；执行后对账；保留完整证据</td></tr><tr><td>禁止</td><td>绕过策略、越权查询、向非白名单外发敏感数据</td><td>不存在“批准后放行”路径</td><td>—</td><td>自动拒绝</td><td>记录尝试与告警；走安全事件流程</td></tr></tbody></table></div><p>这张表的价值不在具体分值，而在三条工程约束。第一，<strong>分级由代码判定，不由模型判定</strong>：模型可以建议“这个退款看起来正常”，但不能把一笔 260 元的退款标成低风险来绕过审批。第二，<strong>禁止项没有审批出口</strong>：某些动作即使主管同意也不应通过 Agent 放行，只能走专门的安全流程。第三，<strong>默认拒绝与升级路径要事先设计</strong>：审批过期后是放弃、重提还是升级，必须由策略决定；不能依赖审批人“刚好在线”。</p><h2 id="三个接口-确认、接管与升级" tabindex="-1">三个接口：确认、接管与升级 <a class="header-anchor" href="#三个接口-确认、接管与升级" aria-label="Permalink to &quot;三个接口：确认、接管与升级&quot;">​</a></h2><p>确认、接管与升级的差别不只是交互形式，而是<strong>责任与上下文的移交方式</strong>不同。确认只移交一个动作的决定权，人的回答是批准或拒绝；接管移交一段时间内的操作权，人需要接手工具并在完成后交还；升级移交的是某个决策或异常的责任，接收方可能是主管、法务、安全团队或外部工单。表 2 把它们放在一起比较。</p><div class="table-wrap"><table class="data"><caption>表 2 · 确认、接管与升级的触发条件、上下文与失败默认</caption><thead><tr><th>接口</th><th>触发时机</th><th>人要做什么</th><th>必须给出的上下文</th><th>返回后系统行为</th><th>失败 / 超时默认</th></tr></thead><tbody><tr><td>确认 confirm</td><td>动作执行前；命中审批策略或模型主动请求</td><td>核对对象、金额、影响后批准、拒绝或要求修改</td><td>动作与参数、目标对象、差异、不可逆性、过期时间、撤销方式</td><td>只有参数摘要与批准时一致才执行一次，并回写审批记录</td><td>不执行；状态保持待处理，可重新发起</td></tr><tr><td>接管 takeover</td><td>验证码、MFA、会话过期、复杂异常、连续失败、用户要求人工</td><td>在受控界面中操作原应用，完成后交还控制权</td><td>当前页面/窗口、已完成动作、未决副作用、失败原因、禁止动作清单</td><td>重新观察状态，校验接管期间变化，再决定继续或结束</td><td>保持暂停；不自动重放接管前的待执行动作</td></tr><tr><td>升级 escalate</td><td>超出权限、金额或范围超限、证据冲突、策略无先例、验收不可能满足</td><td>接收责任并选择：继续、拒绝、改方案、回退或关闭</td><td>事实与证据、已执行副作用、可选方案、建议、期限、影响范围</td><td>接收方成为责任所有者；原执行链暂停，直到收到决定</td><td>无人接收则保持挂起并提醒；不得回退为自动执行</td></tr></tbody></table></div><p>确认的关键是<strong>最小充分信息</strong>：审批人不需要读完整对话，但必须看清“将要对谁、做什么、金额多少、可否撤销、何时过期”。如果审批卡片只显示模型生成的 <code>summary</code> 字段，而真正的调用参数在别处，卡片本身就可能成为欺骗面——模型总结“更新备注”，实际参数却是“外发文件”。确认界面必须从结构化参数<strong>由服务端渲染</strong>，并展示参数摘要哈希；批准后再比对一次，防止批准与执行之间参数被改写。</p><p>接管的关键是<strong>受控交接</strong>，而不是把密码交给模型或让人在聊天里口述验证码。正确做法是：Agent 暂停，宿主打开可信界面并加载当前上下文；人完成登录、验证码或复杂操作后，系统重新获取可访问性树或页面状态，确认世界确实变化，再把控制权交回。接管期间，Agent 不应继续执行任何待处理动作；交还后，系统要对照接管前后状态，判断哪些事已经由人完成，避免重复提交。接管记录（谁、何时、做了什么、持续多久）要进入审计。</p><p>升级的关键是<strong>有人接住</strong>。常见故障是“已转人工”只发了一条消息，没有接收人、没有 SLA、没有状态，工单从此消失。可用的升级至少要记录：触发规则、当前责任人、可选处置、截止时间、升级前已经发生的副作用、建议的下一步。接收方必须明确接受或转派；超时未接收要提醒上一级，而不是默认继续。升级不是失败，而是 Agent 承认“这超出我的决策边界”的正式出口；升级载荷的质量，直接决定人能否在几分钟内做决定，而不是重新查一遍。</p><h2 id="风险分级与审批策略的落地细节" tabindex="-1">风险分级与审批策略的落地细节 <a class="header-anchor" href="#风险分级与审批策略的落地细节" aria-label="Permalink to &quot;风险分级与审批策略的落地细节&quot;">​</a></h2><p>分级规则应放在版本化的策略配置或代码中，与任务契约一起被测试。除了表 1 的级别，还有几条容易忽略的约束。<strong>审批要与执行使用同一份参数</strong>：在批准时计算规范化载荷的哈希，执行前重新计算；对象、金额、收件人、附件、次数中的任何一项变化都必须重新审批。<strong>审批人不能是自己</strong>：Agent 可以提出申请，但不能批准；同一请求者的多个请求不能由同一人反复“批量通过”来绕过双人控制。<strong>批量操作要展开到可核对的粒度</strong>：500 封外发邮件不能只用一句“批量发送 500 封”审批，至少展示收件人范围、模板、附件与抽样明细，并设置数量上限与速率上限。<strong>超时默认拒绝</strong>：审批过期后不执行；若业务要求必须完成，则升级到下一责任层，而不是自动批准。</p><p>“审批负担”要作为可观测指标，而不只是体验问题。至少有四个量：每 100 个动作产生多少次人工确认、确认从发起到决定的 P50/P95 时长、每次确认的阅读时间、超时与升级比例。若每 100 个动作的确认数远高于必要量，值班员就会进入低注意力状态；这时应重新检查风险分级，把真正可逆的低风险动作移出事前审批，用事后抽检与撤销能力替代。但也不能反过来为了降低确认数，把高风险动作伪装成低风险：<strong>被自动放行的样本里，错误率与严重度同样要监控</strong>。表 3 给出一个简化的审批负担算例，帮助理解这个取舍。</p><div class="table-wrap"><table class="data"><caption>表 3 · 审批负担算例：每 100 个动作在不同策略下的确认次数（构造分布，假设每次确认 20 秒）</caption><thead><tr><th>策略</th><th>自动放行</th><th>确认次数 / 100 动作</th><th>人工时间估算</th><th>主要风险</th></tr></thead><tbody><tr><td>全部逐条确认</td><td>0</td><td>100 次</td><td>约 2,000 秒（33 分钟）</td><td>审批疲劳、机械化同意、延迟高</td></tr><tr><td>只读自动，其余确认</td><td>40%</td><td>60 次</td><td>约 1,200 秒（20 分钟）</td><td>可逆低风险仍占用注意力</td></tr><tr><td>分级确认（tier 2 单人、tier 3 双人）</td><td>75%</td><td>20×1 + 5×2 = 30 次</td><td>约 600 秒（10 分钟）</td><td>tier 2/3 判级错误、自动放行样本漏检</td></tr><tr><td>分级 + 高影响双人 + 抽检</td><td>75%</td><td>30 次 + 抽检 5 条</td><td>约 700 秒</td><td>需要人工抽检能力与撤销通道</td></tr></tbody></table></div><p>上表的数字是构造算例，不能当行业基准。它的作用是提醒：审批设计要同时优化“漏放风险”与“人的注意力预算”。现实中，tier 2/3 的比例、每单阅读时间与错误成本各不相同，应按自己的日志校准；如果无法衡量审批质量，只追求“全部经过人工”，往往只是把风险转移到人的疲劳上。</p><h2 id="可运行-demo-审批路由、超时升级与审批负担" tabindex="-1">可运行 Demo：审批路由、超时升级与审批负担 <a class="header-anchor" href="#可运行-demo-审批路由、超时升级与审批负担" aria-label="Permalink to &quot;可运行 Demo：审批路由、超时升级与审批负担&quot;">​</a></h2><p>下面的脚本用离线事件模拟人的决定，不接真实审批 UI，也不调用模型。它实现四个关键行为：按风险等级决定审批人数与超时；超时进入 <code>EXPIRED</code> 或 <code>ESCALATED</code>；审批通过后执行前校验参数摘要，参数变了就返回 <code>REAPPROVAL_REQUIRED</code>；最后按构造分布计算审批负担。脚本只依赖 Python 标准库。</p><pre><code># d03_hitl_approval.py — 离线审批路由器；只依赖 Python 标准库
import hashlib
import json
from collections import Counter
POLICY = {
    0: {&quot;approvals&quot;: 0, &quot;timeout_s&quot;: 0},       # 只读：自动放行
    1: {&quot;approvals&quot;: 0, &quot;timeout_s&quot;: 0},       # 可逆低风险：自动放行，事后抽检
    2: {&quot;approvals&quot;: 1, &quot;timeout_s&quot;: 600},     # 不可逆：单人确认，10 分钟超时
    3: {&quot;approvals&quot;: 2, &quot;timeout_s&quot;: 1800},    # 高影响：双人确认，30 分钟超时
}
def risk_tier(action: dict) -&gt; int:
    kind, args = action[&quot;kind&quot;], action[&quot;args&quot;]
    if kind in (&quot;read_ticket&quot;, &quot;search_order&quot;):
        return 0
    if kind in (&quot;add_note&quot;, &quot;update_draft&quot;):
        return 1
    if kind == &quot;refund&quot;:
        return 2 if args.get(&quot;amount_cents&quot;, 0) &lt;= 20000 else 3
    if kind in (&quot;bulk_email&quot;, &quot;delete_record&quot;):
        return 3
    return 2
def payload_digest(action: dict) -&gt; str:
    raw = json.dumps({&quot;kind&quot;: action[&quot;kind&quot;], &quot;args&quot;: action[&quot;args&quot;]},
                     sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(raw.encode(&quot;utf-8&quot;)).hexdigest()[:10]
def route(action: dict, events: list[dict], mutate_after_approval=None) -&gt; dict:
    tier = risk_tier(action)
    need, deadline = POLICY[tier][&quot;approvals&quot;], POLICY[tier][&quot;timeout_s&quot;]
    if need == 0:
        return {&quot;id&quot;: action[&quot;id&quot;], &quot;tier&quot;: tier, &quot;state&quot;: &quot;AUTO_APPROVED&quot;,
                &quot;executed&quot;: True, &quot;prompts&quot;: 0, &quot;digest&quot;: payload_digest(action)}
    approved_digest = payload_digest(action)
    approvals, state = 0, &quot;PENDING&quot;
    for ev in events:
        if ev[&quot;after_s&quot;] &gt; deadline:
            state = &quot;EXPIRED&quot; if tier == 2 else &quot;ESCALATED&quot;
            break
        if ev[&quot;decision&quot;] == &quot;deny&quot;:
            state = &quot;DENIED&quot;
            break
        if ev[&quot;decision&quot;] == &quot;approve&quot;:
            approvals += 1
            if approvals &gt;= need:
                state = &quot;APPROVED&quot;
                break
    if state == &quot;PENDING&quot;:
        state = &quot;EXPIRED&quot; if tier == 2 else &quot;ESCALATED&quot;
    executed = False
    if state == &quot;APPROVED&quot;:
        if mutate_after_approval:
            mutate_after_approval(action)
        if payload_digest(action) == approved_digest:
            executed = True
        else:
            state = &quot;REAPPROVAL_REQUIRED&quot;   # 批准后参数被改，旧批准作废
    return {&quot;id&quot;: action[&quot;id&quot;], &quot;tier&quot;: tier, &quot;state&quot;: state, &quot;executed&quot;: executed,
            &quot;prompts&quot;: len(events), &quot;digest&quot;: approved_digest}
def case(cid, kind, args, events, mutate=None):
    return {&quot;id&quot;: cid, &quot;kind&quot;: kind, &quot;args&quot;: args}, events, mutate
CASES = [
    case(&quot;A-01&quot;, &quot;read_ticket&quot;, {&quot;ticket_id&quot;: &quot;T-77&quot;}, []),
    case(&quot;A-02&quot;, &quot;add_note&quot;, {&quot;ticket_id&quot;: &quot;T-77&quot;, &quot;text&quot;: &quot;已核对订单&quot;}, []),
    case(&quot;A-03&quot;, &quot;refund&quot;, {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 12900},
         [{&quot;after_s&quot;: 45, &quot;decision&quot;: &quot;approve&quot;, &quot;by&quot;: &quot;op-1&quot;}]),
    case(&quot;A-04&quot;, &quot;refund&quot;, {&quot;order_id&quot;: &quot;A-1043&quot;, &quot;amount_cents&quot;: 26000},
         [{&quot;after_s&quot;: 60, &quot;decision&quot;: &quot;approve&quot;, &quot;by&quot;: &quot;op-1&quot;}]),   # 只拿到 1/2 个批准
    case(&quot;A-05&quot;, &quot;bulk_email&quot;, {&quot;count&quot;: 500, &quot;domain&quot;: &quot;external.example&quot;},
         [{&quot;after_s&quot;: 30, &quot;decision&quot;: &quot;deny&quot;, &quot;by&quot;: &quot;op-2&quot;}]),
    case(&quot;A-06&quot;, &quot;refund&quot;, {&quot;order_id&quot;: &quot;A-1044&quot;, &quot;amount_cents&quot;: 12900},
         [{&quot;after_s&quot;: 900, &quot;decision&quot;: &quot;approve&quot;, &quot;by&quot;: &quot;op-1&quot;}]),  # 超过 600 s
    case(&quot;A-07&quot;, &quot;refund&quot;, {&quot;order_id&quot;: &quot;A-1045&quot;, &quot;amount_cents&quot;: 12900},
         [{&quot;after_s&quot;: 30, &quot;decision&quot;: &quot;approve&quot;, &quot;by&quot;: &quot;op-1&quot;}],
         mutate=lambda a: a[&quot;args&quot;].update({&quot;amount_cents&quot;: 26000})),
]
print(&quot;=== 审批路由（7 条构造动作）===&quot;)
results = []
for action, events, mutate in CASES:
    r = route(action, events, mutate)
    results.append(r)
    print(f&quot;{r[&#39;id&#39;]} tier={r[&#39;tier&#39;]} {r[&#39;state&#39;]:&lt;19} executed={str(r[&#39;executed&#39;]):&lt;5} prompts={r[&#39;prompts&#39;]} digest={r[&#39;digest&#39;]}&quot;)
states = Counter(r[&quot;state&quot;] for r in results)
print(&quot;\\n=== 汇总 ===&quot;)
print(&quot;cases=&quot;, len(results), &quot;executed=&quot;, sum(r[&quot;executed&quot;] for r in results),
      &quot;prompts=&quot;, sum(r[&quot;prompts&quot;] for r in results))
print(&quot;states=&quot;, dict(states))
print(&quot;\\n=== 审批负担（100 条动作的构造分布）===&quot;)
mix = {0: 40, 1: 35, 2: 20, 3: 5}
prompts_tiered = sum(n * POLICY[t][&quot;approvals&quot;] for t, n in mix.items())
auto = mix[0] + mix[1]
print(&quot;tier mix=&quot;, mix)
print(f&quot;逐条人工确认: 100 prompts；分级审批: {prompts_tiered} prompts；自动覆盖 {auto}%，确认次数减少 {100 - prompts_tiered}%&quot;)
print(f&quot;按每次 20 s 估算: {100 * 20} s -&gt; {prompts_tiered * 20} s&quot;)</code></pre><p>在 Python 3.12 下运行 <code>python d03_hitl_approval.py</code>，实际输出如下：</p><pre><code>=== 审批路由（7 条构造动作）===
A-01 tier=0 AUTO_APPROVED       executed=True  prompts=0 digest=4209e2eb6a
A-02 tier=1 AUTO_APPROVED       executed=True  prompts=0 digest=a8d3f6b06a
A-03 tier=2 APPROVED            executed=True  prompts=1 digest=f359d28ca7
A-04 tier=3 ESCALATED           executed=False prompts=1 digest=c8aa263f2c
A-05 tier=3 DENIED              executed=False prompts=1 digest=be5c41d548
A-06 tier=2 EXPIRED             executed=False prompts=1 digest=d74e3ac69b
A-07 tier=2 REAPPROVAL_REQUIRED executed=False prompts=1 digest=313c036fef
=== 汇总 ===
cases= 7 executed= 3 prompts= 5
states= {&#39;AUTO_APPROVED&#39;: 2, &#39;APPROVED&#39;: 1, &#39;ESCALATED&#39;: 1, &#39;DENIED&#39;: 1, &#39;EXPIRED&#39;: 1, &#39;REAPPROVAL_REQUIRED&#39;: 1}
=== 审批负担（100 条动作的构造分布）===
tier mix= {0: 40, 1: 35, 2: 20, 3: 5}
逐条人工确认: 100 prompts；分级审批: 30 prompts；自动覆盖 75%，确认次数减少 70%
按每次 20 s 估算: 2000 s -&gt; 600 s</code></pre><p>七个案例里有四个没有执行，但原因各不相同：<code>A-04</code> 是双人审批只到一人，系统没有“先执行再说”；<code>A-05</code> 被明确拒绝；<code>A-06</code> 超时，按默认拒绝处理；<code>A-07</code> 虽然已有一人批准，但执行前发现金额从 12900 分变成 26000 分，摘要不匹配，作废旧批准并要求重新审批。<code>A-03</code> 是唯一经过人工批准的写操作，它的批准摘要与执行参数一致。这个设计回答了一个常见疑问：“审批过的动作，为什么还要校验？”——因为批准与执行之间可能隔着模型重试、参数补全、并发修改或实现漏洞。</p><p><code>prompts=5</code> 也值得看：双人审批的 <code>A-04</code> 只计了一次实际人工操作，另一人没出现；若把“超时未响应”也当成一次打扰，则还要算提醒与升级通知的成本。审批负担部分用 100 条动作的构造分布对比了“全部逐条确认”（100 次）与“分级审批”（30 次），自动覆盖 75%。这只是算术演示：自动覆盖率越高，漏放风险越大，必须配合自动放行样本的抽检与撤销机制；不能拿“确认次数下降”单独作为成功指标。</p><p>这个 Demo 刻意省略了真实 UI、网络与权限系统，但保留了三个在真实实现中最容易写错的状态：<strong>超时默认不执行</strong>、<strong>双人审批不能只到一人</strong>、<strong>批准绑定参数摘要而非请求序号</strong>。接入生产时，还应加入审批人身份校验、职责分离、批量操作展开、审批记录不可篡改与通知重试。</p><h2 id="确认-ui-与接管上下文" tabindex="-1">确认 UI 与接管上下文 <a class="header-anchor" href="#确认-ui-与接管上下文" aria-label="Permalink to &quot;确认 UI 与接管上下文&quot;">​</a></h2><p>确认界面的信息应该由服务端根据真实调用参数渲染，而非让模型写一段“活动摘要”。下面的载荷是一个可用的最小示例：管理者看到的金额、对象、副作用、过期时间与哈希都来自实际执行层；<code>summary</code> 只能作为辅助，不能取代这些字段。批准时记录 <code>payload_hash</code>，执行前再算一次，不一致就拒绝并生成新的审批请求。</p><pre><code>{
  &quot;approval_id&quot;: &quot;AP-2026-1224-07&quot;,
  &quot;action&quot;: &quot;refund.create&quot;,
  &quot;target&quot;: {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;customer_masked&quot;: &quot;张*&quot;, &quot;paid_cents&quot;: 12900},
  &quot;amount&quot;: {&quot;value_cents&quot;: 12900, &quot;currency&quot;: &quot;CNY&quot;},
  &quot;diff&quot;: [{&quot;field&quot;: &quot;refund.amount_cents&quot;, &quot;from&quot;: 0, &quot;to&quot;: 12900}],
  &quot;side_effects&quot;: [
    &quot;原路退回至尾号 8842 的银行卡&quot;,
    &quot;工单 T-77 增加一条引用退款单号的回执&quot;
  ],
  &quot;irreversible&quot;: true,
  &quot;payload_hash&quot;: &quot;f359d28ca7&quot;,
  &quot;requested_by&quot;: &quot;agent:support-v3&quot;,
  &quot;expires_at&quot;: &quot;2026-12-24T12:10:00+08:00&quot;,
  &quot;on_timeout&quot;: &quot;no_execute&quot;,
  &quot;deny_reason_required&quot;: true
}</code></pre><p>除了载荷，界面还有几条可落地的规则：批准与拒绝按钮在视觉上对称，不把“同意”设为默认焦点；不可逆动作用明确动词（“确认退款 129.00 元”），不用含糊的“确定”；展示剩余有效期与超时后果；展示审批人自己将承担的后果与责任范围；对拒绝给出原因输入；对需要修改的请求，提供一个“修改后重新提交”，而不是先同意再改参数。高影响动作的审批页不应支持“全部同意”，也不应自动跳过已阅读确认。</p><p>接管需要一份“接管包”，让人能在三十秒内进入状态，而不是从头翻聊天记录。一个实用的接管包至少包含：任务与目标、当前页面或窗口、已经执行的写操作及回执、尚未执行但已排队的动作、为什么停下来、哪些动作绝对不要做、需要人完成的明确步骤、以及交还控制权的条件。需要强调的是，接管包不应该包含明文密码、完整身份证号或未脱敏的客户资料；它只提供完成操作所需的上下文，而不是把整个数据库复制给值班员。</p><div class="table-wrap"><table class="data"><caption>表 4 · 接管包必含字段、用途与常见缺失</caption><thead><tr><th>字段</th><th>接收人为什么要看</th><th>示例</th><th>常见缺失 / 风险</th></tr></thead><tbody><tr><td>目标与当前进度</td><td>知道要完成什么、做到哪一步</td><td>“为 A-1042 退款 129 元；已核实签收 5 天，尚未调用退款”</td><td>只写“请人工处理”，人要从零理解</td></tr><tr><td>当前界面 / 窗口</td><td>快速定位要操作的对象</td><td>“浏览器标签：售后工作台 / 订单 A-1042 / 退款弹窗”</td><td>页面被刷新或切换到别处，接手后点错</td></tr><tr><td>已完成副作用</td><td>避免重复执行</td><td>“已发一封内部通知（消息 ID M-31）；未退款”</td><td>只说“部分完成”，不知道具体做了什么</td></tr><tr><td>待执行队列</td><td>接管期间防止后台继续动作</td><td>“已暂停：refund.create；已取消：ticket.comment”</td><td>接管时 Agent 仍在后台重试</td></tr><tr><td>停止原因与证据</td><td>判断该继续还是回退</td><td>“验证码 / 金额超过 200 元 / 政策冲突”</td><td>只写“异常”，无法判断</td></tr><tr><td>禁止动作</td><td>明确红线</td><td>“不得绕过验证码；不得外发附件；不得改地址”</td><td>接手者为了“尽快解决”做了越权动作</td></tr><tr><td>交还条件</td><td>何时把控制权交回、如何验证</td><td>“完成验证后点击刷新；回执出现后交还，由 Agent 校验 A1–A4”</td><td>人做完直接关窗口，系统不知状态</td></tr><tr><td>接管人与时间</td><td>审计与责任归属</td><td>“值班员 op-3，2026-12-24 12:02–12:09”</td><td>多人共用账号，无法追溯</td></tr></tbody></table></div><p>接管结束后，系统必须<strong>重新观察</strong>，而不是把接管前的状态继续当作现状。人可能修改了订单备注、触发了退款、关闭了弹窗，也可能什么都没做就交还。运行时需要对比接管前后状态，更新检查点，并决定是否继续；接管前排队但未执行的动作默认不能自动重放，因为它可能已经被人完成。若接管中发生了越权或失败，应把接管记录与结果一起留给审计，而不是把责任模糊地归于“人工已处理”。</p><h2 id="失效反例-批准的是-退款-执行的是-外发" tabindex="-1">失效反例：批准的是“退款”，执行的是“外发” <a class="header-anchor" href="#失效反例-批准的是-退款-执行的是-外发" aria-label="Permalink to &quot;失效反例：批准的是“退款”，执行的是“外发”&quot;">​</a></h2><p><strong>现象。</strong> 某质保团队把审批卡片接入了深夜值班台。卡片标题由 Agent 生成，写的是“退款 ¥129（订单 A-1042）”，正文只有一句“符合政策，请批准”。值班员八分钟内处理了 19 条审批，在第 14 条点了同意。实际执行层读到的参数却是 <code>email.send</code>：把包含客户姓名、电话与地址的对账表发给三个外部地址，其中两个不在白名单内。第二天客户投诉数据外泄，复盘发现：卡片摘要与真实 payload 不一致，审批只记录了 <code>request_id</code>，执行时也没有再比对参数；18 条正常审批让值班员形成了“看到退款就点同意”的模式。</p><p><strong>根因。</strong> 第一，审批卡片展示的是模型生成的摘要，而不是从实际工具参数渲染的字段；模型被页面文本诱导，把“外发”总结成了“退款”。第二，审批绑定的是请求编号，没有绑定参数摘要；批准后 payload 被替换也没有被拒绝。第三，外发收件人没有做白名单校验，外发与读取敏感数据没有组合限制。第四，审批太频繁、卡片缺少收件人和附件明细，导致自动化偏差与警觉性下降。第五，缺少执行后的抽检与告警，直到客户投诉才发现。</p><p><strong>验证。</strong> 回放该审批：比较批准时的 payload 与实际的 <code>email.send</code> 参数，哈希不同；检查卡片字段，只有 <code>summary</code> 没有收件人；在测试环境把 <code>summary</code> 改成“退款”但实际参数设为外发，原审批流仍会通过，说明审批绑定的对象错了。再把 19 条审批放到测试界面上让值班员限时处理，记录平均停留时间；这是构造实验，但能说明“高频、低信息量”的卡片容易让阅读退化为点击。</p><p><strong>对策。</strong> 审批卡片改为服务端根据实际参数渲染，标题只作辅助；强制展示收件人、附件、金额、对象与不可逆性；批准与执行都校验 <code>payload_hash</code>，不匹配即拒绝并重建审批；外发收件人走白名单，敏感数据组合外发需要双人审批；对高影响动作禁止“全部批准”，对低风险动作移出事前审批以降低噪声；对自动放行与人工批准样本做定期抽检，并监控“审批到执行参数变化”“同一审批人短时间高频批准”等指标。修复后再次注入“摘要写退款、参数是外发”的样本，系统应在审批展示阶段就暴露出收件人，并在执行阶段因哈希不一致而拒绝。</p><div class="callout warn"><div class="callout-title">审批是责任边界，不是免责按钮</div><p>把动作丢给一个人点头，并不会自动把风险转移走。审批界面必须让人看到真实参数与后果；组织也要给出清晰的职责、培训与抽查。如果审批人无法判断，系统应升级给更有权限的人，而不是继续堆确认次数。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>是否区分了确认、接管与升级？</strong>三者有不同触发、不同上下文与不同失败默认；不能用一个“同意/拒绝”弹窗覆盖全部场景。</li><li><strong>风险分级是否由代码判定且版本化？</strong>金额、对象、批量大小、外发范围与读写组合有明确规则；Agent 不能自行降级或绕过。</li><li><strong>是否避免审批剧场？</strong>只读与可逆低风险动作自动放行并抽检；高影响动作才进入人的决策；监控每 100 个动作的确认数与阅读时长。</li><li><strong>确认是否绑定到实际参数？</strong>服务端渲染卡片；展示对象、金额、收件人、附件、差异与不可逆性；批准与执行两次校验摘要，参数变化重新审批。</li><li><strong>超时与无人响应怎么处理？</strong>默认不执行；能升级的升级，不能升级的保持挂起并通知；绝不自动批准。</li><li><strong>双人控制与职责分离是否真实生效？</strong>一层批准不够；审批人不能是请求者；批量操作展开到可核对的粒度。</li><li><strong>接管包是否足以让陌生人接手？</strong>含目标、当前界面、已完成副作用、待执行队列、停止原因、禁止动作与交还条件；不含明文凭据与超量个人数据。</li><li><strong>接管结束后是否重新观察？</strong>不自动重放旧队列；对比接管前后状态；把人的操作记入审计；确认是否需要回滚。</li><li><strong>升级是否有接收人与 SLA？</strong>记录责任人、可选方案、期限与已发生副作用；超时提醒上一级；不能只发一条“已转人工”就结束。</li><li><strong>是否监控审批质量而不仅是数量？</strong>抽检自动放行、人工批准与拒绝样本；统计“批准后参数变化”“高频批准”“超时升级”“拒绝原因”；把发现回灌到分级规则。</li></ol><p>若想看审批规则之前的任务契约如何定义，见<a href="/agent/01-foundations/04-agent-task-modeling.html">从用户任务到 Agent 任务模型</a>；想把人工节点接入可恢复的长任务，见<a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">长任务、持久执行与人工审批</a>；审批与权限系统的设计见<a href="/agent/06-production/02-auth-multitenancy-permissions.html">认证、多租户与权限</a>；数据外泄的攻防见<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">提示注入、权限与数据外泄</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。风险分级、金额阈值、超时时长、审批负担分布与失效情节均为教学构造，不构成法律、合规或审计意见；涉及劳动、隐私、金融与消费者权益的审批流程，应结合所在司法辖区、行业监管与组织制度独立评审。具体审批接口、框架能力与法规要求以官方文本和最新版本为准。</p><ul><li><strong>[A] EU AI Act（Regulation (EU) 2024/1689）第 14 条 Human oversight</strong>（eur-lex.europa.eu）：用于理解高风险 AI 系统对人工监督、可干预与可停止的要求；本文只作概念参照，不将本页方案宣称为合规实现，具体义务以法规原文与适用指南为准。</li><li><strong>[A] NIST AI Risk Management Framework 1.0（NIST AI 100-1，2023）</strong> 与 <strong>NIST AI 600-1 Generative AI Profile（2024）</strong>：用于“人类—AI 交互、监督与问责”的治理框架；属自愿性框架，不是强制规范。</li><li><strong>[A] Anthropic 官方文档：Tool use / 审批与人工介入相关指南</strong>（platform.claude.com/docs）；<strong>OpenAI 官方文档：Agents 与 human-in-the-loop 相关指南</strong>（platform.openai.com/docs）。用于核对工具审批、暂停/恢复与人工干预的一般形态；具体 API 与支持范围以截至 2026-12 的官方文档为准。</li><li><strong>[B] Anthropic 工程博客《Building effective agents》（2024-12）</strong> 与 <strong>OpenAI《A practical guide to building agents》（2025）</strong>：用于“在关键检查点设置人工介入”“guardrails 与升级路径”等实践建议；属工程经验，不是法规或安全保证。</li><li><strong>[B] LangGraph 官方文档：Human-in-the-loop（interrupt / resume / time travel）</strong>（langchain-ai.github.io/langgraph）：用于理解暂停、检查点与人工批准后恢复的编排形态；具体 API 与持久化语义以所装版本文档为准。</li><li><strong>[C] Parasuraman, R. &amp; Riley, V.《Humans and Automation: Use, Misuse, Disuse, Abuse》（Human Factors, 1997）</strong>：用于自动化依赖、误用与警觉性下降的背景；对审批疲劳的讨论是工程推论，不是该文的直接实验结论。</li><li><strong>[C] OWASP Top 10 for LLM Applications 2025</strong>（LLM06 Excessive Agency 等）：用于“高影响动作需人工确认、最小权限与职责分离”的交叉校验；版本与条目以 OWASP 官方发布为准。</li><li><strong>[D] 本页的 7 条审批动作、金额与超时取值、100 条动作分布、审批负担算例与失效情节</strong>：均为教学构造与脚本实跑结果，不代表真实系统或事故数据；实际阈值与指标需结合业务风险、SLA、法律要求与线上日志重新标定。</li></ul><p>边界说明：人工在环无法消除模型或工具错误，也不自动构成合规认证；它只是把一部分判断交给更有上下文与责任的人。审批流程本身也需要被测试、监控与修订；若审批界面、角色权限或审计记录缺失，人工节点可能只是把技术风险变成组织风险。</p>`,47)])])}const g=o(d,[["render",r]]);export{l as __pageData,g as default};
