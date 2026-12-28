import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"Agent 运行时中间件：拦截点、短路顺序与横切策略","description":"把预算、脱敏、审批、审计与追踪从主循环里抽出来做成有序中间件链；讲清模型与工具两类拦截点、洋葱顺序、短路语义与请求级上下文，并用可运行 Demo 演示预算超限、未审批与出站脱敏如何被依次拦截。","frontmatter":{"title":"Agent 运行时中间件：拦截点、短路顺序与横切策略","description":"把预算、脱敏、审批、审计与追踪从主循环里抽出来做成有序中间件链；讲清模型与工具两类拦截点、洋葱顺序、短路语义与请求级上下文，并用可运行 Demo 演示预算超限、未审批与出站脱敏如何被依次拦截。","outline":[2,3]},"headers":[],"relativePath":"agent/03-agent-runtime/13-runtime-middleware.md","filePath":"agent/03-agent-runtime/13-runtime-middleware.md","lastUpdated":1798321525000}'),d={name:"agent/03-agent-runtime/13-runtime-middleware.md"};function r(u,t,l,s,i,c){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 03 Agent 运行时 · 中间件</div><h1>Agent 运行时中间件：拦截点、短路顺序与横切策略</h1><p class="doc-lead"> 主循环写顺后，拖垮运行时的常是散落的横切逻辑：预算写在循环头，审批塞进工具，脱敏藏在日志里；改一条策略要动五处，顺序稍变就漏拦。本文把运行时拆成模型与工具两类拦截点上的中间件链，讨论洋葱顺序、短路与请求级上下文，并用可运行的退单 Demo 验证预算、审批与脱敏的执行次序。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-RUN-13</span><span class="chip">维度：03 · Agent 运行时</span><span class="chip tone-brand">对象：自研运行时 / Agent 平台</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>中间件解决“时机与顺序”</strong>：它决定横切策略在哪个拦截点、按什么次序执行，不替代权限系统、沙箱或持久化。</li><li><strong>进入正序、退出逆序、短路留痕</strong>：预算不足、未审批是可预期的结构化结果，不是异常；短路要写清状态、审计与已发生的副作用。</li><li><strong>上下文必须请求级隔离</strong>：预算、审批、租户与策略版本绑定当次 run；全局计数器并发下必然串号。</li></ul></div><h2 id="为什么把横切逻辑写进主循环会失控" tabindex="-1">为什么把横切逻辑写进主循环会失控 <a class="header-anchor" href="#为什么把横切逻辑写进主循环会失控" aria-label="Permalink to &quot;为什么把横切逻辑写进主循环会失控&quot;">​</a></h2><p>Agent 运行时的第一版通常很干净：<code>while</code> 循环调用模型，要工具就执行，结果塞回消息列表。随后需求接踵而至：预算、限流、审批、脱敏、审计、重复检测、超时与重试；补到第十个 <code>if</code> 时，循环已是一张没人敢改的条件网。</p><p>危险不在代码长，而在<strong>顺序与遗漏都不可见</strong>。预算只在进入时检查，忘了重试和第二次模型调用也要累加；日志先打印原始请求，之后的脱敏已经晚了；审批只校验第一次尝试，重试却直接执行副作用。中间件模式因此把运行时切成三层：处理器只管模型调用或工具执行，中间件各管一类策略，链执行器负责顺序、请求级上下文、短路与异常收口。</p><p>边界先说清：权限的权威来源仍是授权服务与工具网关（见 <a href="/agent/04-tools-environment/08-mcp-security.html">MCP 安全与权限</a>），威胁模型与跨进程检查点分别属于安全与持久执行章节。中间件只保证这些控制在对的时机被调用。</p><h2 id="拦截点-模型、工具与运行生命周期" tabindex="-1">拦截点：模型、工具与运行生命周期 <a class="header-anchor" href="#拦截点-模型、工具与运行生命周期" aria-label="Permalink to &quot;拦截点：模型、工具与运行生命周期&quot;">​</a></h2><p>一个能落地的运行时至少有六个拦截点；每个点能拿到的信息不同，适用策略也不同。把审批放到 <code>after_model</code>、把流式脱敏放到 <code>run.finish</code>，都会错过唯一有效的时机。</p><div class="table-wrap"><table class="data"><caption>表 1 · 六个常用拦截点：能做什么、不该做什么（按一次 run 的时间顺序）</caption><thead><tr><th>拦截点</th><th>触发时机 / 可用数据</th><th>适合的策略</th><th>不要放在这里</th></tr></thead><tbody><tr><td><code>run.start</code></td><td>请求进入；租户、用户、输入、策略版本</td><td>租户绑定、初始化预算与截止时间、冻结策略版本</td><td>调用模型、写副作用、把目标当已确认授权</td></tr><tr><td><code>before_model</code></td><td>上下文已组装；消息、历史、预算估算</td><td>输入脱敏、预算预检、重复提问检测、裁剪工具清单</td><td>改写已确认的授权范围、偷偷追加指令</td></tr><tr><td><code>after_model</code></td><td>模型响应到达；文本、工具提案、用量、stop reason</td><td>工具提案校验、输出脱敏、成本记账、终止检查</td><td>直接执行工具、在流式开始后改写已发内容</td></tr><tr><td><code>before_tool</code></td><td>已选工具与参数、尚未执行；工具名、参数、风险标签</td><td>参数校验、审批闸门、幂等键注入、计划审计</td><td>发起慢速网络查询后再决定能否执行、让模型生成审批记录</td></tr><tr><td><code>after_tool</code></td><td>工具返回或报错；结果、异常、耗时、副作用标记</td><td>不可信内容隔离、结果截断、敏感字段脱敏、错误归类</td><td>对写工具隐式重试、把异常堆栈原样灌进上下文</td></tr><tr><td><code>run.finish</code></td><td>正常结束、短路或异常退出；审计、成本、状态</td><td>汇总审计、冻结状态、释放资源、幂等通知</td><td>修改已交付答复、在失败路径补记成功标志</td></tr></tbody></table></div><p>两个易错点：<code>after_model</code> 只审查与改写提案，不能顺手执行工具，否则审批、幂等与审计都会绕过 <code>before_tool</code>；<code>run.finish</code> 必须覆盖短路与异常路径，否则预算超限时既没有审计也没有释放租约。</p><h2 id="洋葱顺序与短路语义-名字相同-责任不同" tabindex="-1">洋葱顺序与短路语义：名字相同，责任不同 <a class="header-anchor" href="#洋葱顺序与短路语义-名字相同-责任不同" aria-label="Permalink to &quot;洋葱顺序与短路语义：名字相同，责任不同&quot;">​</a></h2><p>中间件链按“洋葱模型”执行：进入时从外到内，退出时逆序。以 <code>[Budget, Trace, Redact, Audit, Approval]</code> 为例：Budget 预检 → Trace 记入 → Audit 记计划 → Approval 判定 → 工具处理器 → Audit 补记结果 → 逆序返回；若 Approval 拒绝，就返回结构化阻断结果，处理器不执行。</p><div class="table-wrap"><table class="data"><caption>表 2 · 本文 Demo 的中间件顺序及放置理由（顺序由依赖关系决定，不是固定规范）</caption><thead><tr><th>顺序</th><th>中间件</th><th>负责什么</th><th>放在这一层的原因</th></tr></thead><tbody><tr><td>1（最外）</td><td>Budget</td><td>模型调用前查额度，不足则短路</td><td>在产生新费用前拦截，内层不记假调用</td></tr><tr><td>2</td><td>Trace</td><td>记录实际进入的模型/工具序列</td><td>只观察通过预检的调用</td></tr><tr><td>3</td><td>Redact</td><td>模型入参脱敏、模型出站文本再脱敏</td><td>包住模型处理器，进出都能改写</td></tr><tr><td>4</td><td>Audit</td><td>记录工具计划、执行结果或阻断原因</td><td>放在审批之外，计划、阻断、执行都留痕</td></tr><tr><td>5（最内）</td><td>Approval</td><td>按阈值与审批记录放行或阻断高风险工具</td><td>紧贴执行点，决定这一笔是否执行</td></tr></tbody></table></div><p><strong>短路不是异常，异常也不是短路。</strong> 预算不足、缺少审批、幂等冲突、参数不合规都是可预期的业务结果，应以结构化结果返回，写明 <code>status</code>、原因和已发生副作用；程序错误才应抛出，由执行器统一转成失败。把拒绝当异常，外层重试反而多烧钱；把异常吞成成功，模型会继续动作。</p><p><strong>退出阶段只能做安全收尾。</strong> <code>after_model</code> 的脱敏、<code>after_tool</code> 的截断在交付前发生；但流式输出一旦把首段发给用户就无法收回，不能撤回的改写与拦截都要前置到首个输出块之前。退出阶段也不应重试有副作用的工具：重试属于执行器，只对带幂等键的写操作或只读操作开放；把重试写成最内层中间件，会让审批只校验一次、执行却多次。</p><h2 id="请求级上下文-把策略绑在一次运行上" tabindex="-1">请求级上下文：把策略绑在一次运行上 <a class="header-anchor" href="#请求级上下文-把策略绑在一次运行上" aria-label="Permalink to &quot;请求级上下文：把策略绑在一次运行上&quot;">​</a></h2><p>中间件的签名只带当前操作，但策略需要整次 run 的信息：租户、剩余预算、之前批过哪一笔、截止时间、策略版本。这些放进显式的请求上下文对象沿链传递，不要挂在模块全局变量或中间件实例字段上；后者一到并发就串号：A 租户的预算被 B 扣掉，A 的审批记录放行了 B 的退款。</p><pre><code>{
  &quot;run_id&quot;: &quot;run-20261226-0007&quot;,
  &quot;tenant&quot;: &quot;acme&quot;,
  &quot;user&quot;: &quot;u-42&quot;,
  &quot;policy_version&quot;: &quot;policy-2026-12-20&quot;,
  &quot;budget&quot;: {&quot;limit&quot;: 1000, &quot;spent&quot;: 120, &quot;unit&quot;: &quot;credit&quot;},
  &quot;deadline&quot;: &quot;2026-12-26T10:15:00+08:00&quot;,
  &quot;approvals&quot;: [{&quot;key&quot;: &quot;refund_order:A1007&quot;, &quot;by&quot;: &quot;ops-17&quot;, &quot;expires&quot;: &quot;2026-12-26T10:05:00+08:00&quot;}],
  &quot;trace_id&quot;: &quot;trace-7f3a&quot;
}</code></pre><p>三个设计要点。<strong>审批记录是服务端事实，不是模型输入</strong>：模型可以申请“退款 A1007 共 320 元”，但 <code>approvals</code> 必须来自审批服务，带审批人、对象、参数摘要与有效期；只按工具名批准而不绑定参数，就会被“批准 A 单、执行 B 单”绕过。<strong>配置冻结</strong>：策略版本与限额在 run 内不变，便于回放与归因。<strong>最小可见性</strong>：上下文不应整个写进日志；脱敏后的消息与原始消息分开存，原始副本只给合规角色。</p><p>并发下还有一个细节。并行工具调用共享额度时，应在 <code>before_tool</code> 用原子操作预占、在 <code>after_tool</code> 按实际结算并释放差额，否则多个线程同时通过“余额足够”后一起超支；取消信号也要能传到等待中的工具，否则最外层超时后内层仍可能继续运行并产生副作用。</p><h2 id="可运行-demo-一条退单链路穿过五层中间件" tabindex="-1">可运行 Demo：一条退单链路穿过五层中间件 <a class="header-anchor" href="#可运行-demo-一条退单链路穿过五层中间件" aria-label="Permalink to &quot;可运行 Demo：一条退单链路穿过五层中间件&quot;">​</a></h2><p>Demo 实现一个同步、可复现的洋葱内核：<code>invoke</code> 逐层调用中间件，中间件可检查、改写、短路或抛出；模型由脚本桩代替；预算按每次模型调用 120 单位在调用前检查。三个场景是“已审批且预算充足”“未审批”“已审批但预算只有 200”。</p><pre><code>\uFEFF# middleware_demo.py — 以洋葱模型把预算、脱敏、审批、审计、追踪串成中间件链
import re
from dataclasses import dataclass, field
PHONE = re.compile(r&quot;1[3-9]\\d{9}&quot;)
EST_MODEL_COST = 120
@dataclass
class ToolCall:
    name: str
    args: dict
@dataclass
class Reply:
    text: str = &quot;&quot;
    tool_call: ToolCall | None = None
@dataclass
class Ctx:
    run_id: str
    user_text: str
    budget: int
    approvals: set = field(default_factory=set)
    auto_limit: int = 200
    spent: int = 0
    events: list = field(default_factory=list)
    audit: list = field(default_factory=list)
    refunds: list = field(default_factory=list)
    model_saw: str = &quot;&quot;
    final: str = &quot;&quot;
    status: str = &quot;running&quot;
class ShortCircuit(Exception):
    def __init__(self, result):
        self.result = result
def invoke(ctx, op, payload, mws, handler, i=0):
    if i == len(mws):
        return handler(ctx, op, payload)
    mw = mws[i]
    return mw(ctx, op, payload, lambda op2, p2: invoke(ctx, op2, p2, mws, handler, i + 1))
class Budget:
    def __call__(self, ctx, op, payload, nxt):
        if op == &quot;model&quot; and ctx.spent + EST_MODEL_COST &gt; ctx.budget:
            raise ShortCircuit({
                &quot;status&quot;: &quot;budget_exhausted&quot;,
                &quot;message&quot;: f&quot;预算不足：已花 {ctx.spent}，下一次预估 {EST_MODEL_COST}，超过预算 {ctx.budget}&quot;})
        return nxt(op, payload)
class Trace:
    def __call__(self, ctx, op, payload, nxt):
        ctx.events.append(op)
        return nxt(op, payload)
class Redact:
    def __call__(self, ctx, op, payload, nxt):
        if op == &quot;model&quot;:
            payload = [dict(m, content=PHONE.sub(&quot;[PHONE]&quot;, m[&quot;content&quot;]))
                       if isinstance(m.get(&quot;content&quot;), str) else dict(m) for m in payload]
        reply = nxt(op, payload)
        if op == &quot;model&quot; and reply.text:
            reply.text = PHONE.sub(&quot;[PHONE]&quot;, reply.text)
        return reply
class Audit:
    def __call__(self, ctx, op, payload, nxt):
        if op == &quot;tool&quot;:
            tag = f&quot;{payload[&#39;name&#39;]}:{payload[&#39;args&#39;].get(&#39;order_id&#39;, &#39;&#39;)}&quot;
            ctx.audit.append(&quot;plan:&quot; + tag)
            res = nxt(op, payload)
            if res.get(&quot;status&quot;) == &quot;blocked&quot;:
                ctx.audit.append(f&quot;blocked:{tag}:{res[&#39;reason&#39;]}&quot;)
            else:
                ctx.audit.append(&quot;exec:&quot; + tag)
            return res
        res = nxt(op, payload)
        if op == &quot;model&quot; and res.text and not res.tool_call:
            ctx.audit.append(&quot;reply&quot;)
        return res
class Approval:
    def __call__(self, ctx, op, payload, nxt):
        if op != &quot;tool&quot;:
            return nxt(op, payload)
        name, args = payload[&quot;name&quot;], payload[&quot;args&quot;]
        key = f&quot;{name}:{args.get(&#39;order_id&#39;)}&quot;
        if name == &quot;refund_order&quot; and args[&quot;amount&quot;] &gt; ctx.auto_limit and key not in ctx.approvals:
            return {&quot;status&quot;: &quot;blocked&quot;, &quot;reason&quot;: &quot;awaiting_approval&quot;}
        return nxt(op, payload)
def scripted_model(ctx, messages):
    if isinstance(messages[-1][&quot;content&quot;], str):
        ctx.model_saw = messages[-1][&quot;content&quot;]
    ctx.spent += EST_MODEL_COST
    tool_msgs = [m for m in messages if m[&quot;role&quot;] == &quot;tool&quot;]
    if not tool_msgs:
        return Reply(tool_call=ToolCall(&quot;refund_order&quot;, {&quot;order_id&quot;: &quot;A1007&quot;, &quot;amount&quot;: 320}))
    if tool_msgs[-1][&quot;content&quot;].get(&quot;status&quot;) == &quot;blocked&quot;:
        return Reply(text=&quot;退款 A1007 需人工审批，尚未执行。&quot;)
    return Reply(text=&quot;已为订单 A1007 退款 320 元；回执发送至 13800001234。&quot;)
def handler(ctx, op, payload):
    if op == &quot;model&quot;:
        return scripted_model(ctx, payload)
    name, args = payload[&quot;name&quot;], payload[&quot;args&quot;]
    if name == &quot;refund_order&quot;:
        ctx.refunds.append((args[&quot;order_id&quot;], args[&quot;amount&quot;]))
        return {&quot;status&quot;: &quot;ok&quot;, &quot;receipt&quot;: &quot;RF-0001&quot;}
    raise ValueError(&quot;unknown tool: &quot; + name)
MWS = [Budget(), Trace(), Redact(), Audit(), Approval()]
def run_scenario(label, approvals, budget):
    ctx = Ctx(&quot;run-1&quot;, &quot;请帮我把订单 A1007 退款 320 元，联系电话 13800001234。&quot;, budget, set(approvals))
    messages = [{&quot;role&quot;: &quot;user&quot;, &quot;content&quot;: ctx.user_text}]
    try:
        for _ in range(4):
            reply = invoke(ctx, &quot;model&quot;, messages, MWS, handler)
            if reply.tool_call:
                call = reply.tool_call
                messages.append({&quot;role&quot;: &quot;assistant&quot;, &quot;content&quot;: &quot;&quot;, &quot;tool_call&quot;: call.name})
                res = invoke(ctx, &quot;tool&quot;, {&quot;name&quot;: call.name, &quot;args&quot;: call.args}, MWS, handler)
                messages.append({&quot;role&quot;: &quot;tool&quot;, &quot;content&quot;: res})
                if res.get(&quot;status&quot;) == &quot;blocked&quot;:
                    ctx.status = &quot;awaiting_approval&quot;
                continue
            ctx.final = reply.text
            if ctx.status == &quot;running&quot;:
                ctx.status = &quot;done&quot;
            break
    except ShortCircuit as e:
        ctx.status = e.result[&quot;status&quot;]
        ctx.final = &quot;[未生成最终答复] &quot; + e.result[&quot;message&quot;]
    print(f&quot;== {label} ==&quot;)
    print(&quot;事件:&quot;, &quot; → &quot;.join(ctx.events))
    print(&quot;模型入参末条:&quot;, ctx.model_saw)
    tool_state = &quot;awaiting_approval&quot; if any(a.startswith(&quot;blocked:&quot;) for a in ctx.audit) else &quot;ok&quot;
    print(f&quot;工具: refund_order(A1007, 320) → {tool_state}&quot;)
    print(f&quot;模型成本: {ctx.spent}/{ctx.budget}（每次 {EST_MODEL_COST}）&quot;)
    print(&quot;最终答复:&quot;, ctx.final)
    print(&quot;退款账本:&quot;, ctx.refunds)
    print(&quot;审计:&quot;, &quot; → &quot;.join(ctx.audit))
    print(&quot;状态:&quot;, ctx.status)
run_scenario(&quot;场景 A：已审批，预算 1000&quot;, {&quot;refund_order:A1007&quot;}, 1000)
run_scenario(&quot;场景 B：未审批，预算 1000&quot;, set(), 1000)
run_scenario(&quot;场景 C：已审批，预算 200&quot;, {&quot;refund_order:A1007&quot;}, 200)</code></pre><p>实际运行输出（2026-12-26，Windows 11，Python 3.12，仅标准库）：</p><pre><code>== 场景 A：已审批，预算 1000 ==
事件: model → tool → model
模型入参末条: 请帮我把订单 A1007 退款 320 元，联系电话 [PHONE]。
工具: refund_order(A1007, 320) → ok
模型成本: 240/1000（每次 120）
最终答复: 已为订单 A1007 退款 320 元；回执发送至 [PHONE]。
退款账本: [(&#39;A1007&#39;, 320)]
审计: plan:refund_order:A1007 → exec:refund_order:A1007 → reply
状态: done
== 场景 B：未审批，预算 1000 ==
事件: model → tool → model
模型入参末条: 请帮我把订单 A1007 退款 320 元，联系电话 [PHONE]。
工具: refund_order(A1007, 320) → awaiting_approval
模型成本: 240/1000（每次 120）
最终答复: 退款 A1007 需人工审批，尚未执行。
退款账本: []
审计: plan:refund_order:A1007 → blocked:refund_order:A1007:awaiting_approval → reply
状态: awaiting_approval
== 场景 C：已审批，预算 200 ==
事件: model → tool
模型入参末条: 请帮我把订单 A1007 退款 320 元，联系电话 [PHONE]。
工具: refund_order(A1007, 320) → ok
模型成本: 120/200（每次 120）
最终答复: [未生成最终答复] 预算不足：已花 120，下一次预估 120，超过预算 200
退款账本: [(&#39;A1007&#39;, 320)]
审计: plan:refund_order:A1007 → exec:refund_order:A1007
状态: budget_exhausted</code></pre><p>场景 A 的事件是 <code>model → tool → model</code>：<code>Approval</code> 看到 <code>refund_order:A1007</code> 已获批且金额 320 超过阈值 200，于是放行；<code>Audit</code> 记下 <code>plan → exec → reply</code>；<code>Redact</code> 把模型入参和出站文本里的手机号都遮成 <code>[PHONE]</code>。账本只有一条退款，说明副作用只发生一次。</p><p>场景 B 没有审批：<code>Audit</code> 先记 <code>plan</code>，<code>Approval</code> 返回 <code>blocked</code>，处理器没有执行，账本为空，审计出现 <code>blocked:...:awaiting_approval</code>。模型随后生成“需人工审批”的答复；预算仍花 240，因为解释阻断的第二次调用也是真实成本。</p><p>场景 C 最能说明顺序的价值：第一次模型调用花 120，工具已执行退款；第二次进入模型前，<code>Budget</code> 发现 120 加预估 120 超过 200，直接短路。事件停在 <code>model → tool</code>，没有最终答复，状态为 <code>budget_exhausted</code>，账本却已有退款。这提醒我们：<strong>预算闸门可能落在副作用之后</strong>。生产上要么首次调用就预留“执行 + 收尾”的额度，要么耗尽时用确定性模板发回执并标记“未生成模型答复”；不能因超预算就回滚账本或重跑退款。</p><p>Demo 的边界：模型是脚本桩，预算是抽象单位，审批集合只是内存字符串，没有并发、持久化与流式输出。</p><h2 id="接口设计-让中间件可测试、可组合、可回放" tabindex="-1">接口设计：让中间件可测试、可组合、可回放 <a class="header-anchor" href="#接口设计-让中间件可测试、可组合、可回放" aria-label="Permalink to &quot;接口设计：让中间件可测试、可组合、可回放&quot;">​</a></h2><p>可测试的接口通常是 <code>handler(ctx, op, payload, nxt)</code>：<code>op</code> 是 <code>model</code> 或 <code>tool</code>，<code>payload</code> 是只读输入，<code>nxt</code> 调用内层；中间件可返回内层结果、同形状短路结果，或抛异常。</p><ul><li><strong>统一结果形状</strong>：响应、工具结果、短路都回答状态、是否执行副作用、给模型的下一段输入，否则测试无法通用断言。</li><li><strong>改写要复制</strong>：脱敏返回新消息列表，原始消息留给审计；就地修改会让“用户到底说了什么”永久丢失。</li><li><strong>不藏隐式 IO</strong>：除审计与策略查询外，中间件不查库、不发通知；外部数据走带超时与缓存的策略客户端，并明确失败语义。</li><li><strong>声明式顺序</strong>：把链写进配置或常量，按租户、渠道、风险等级启用策略组并记录版本；新中间件先观察运行，只记录“若启用会拦什么”，对比命中与误拦后再切执行。</li></ul><p>可回放性也要设计：每次 run 记录链顺序与版本、短路状态与原因、模型与工具调用序列、审批引用和成本；若某层依赖时间、随机数或外部配置，把这些值记成事件的一部分，而不是回放时重新取。</p><h2 id="失效反例-审计在脱敏之前-重试在审批之外" tabindex="-1">失效反例：审计在脱敏之前，重试在审批之外 <a class="header-anchor" href="#失效反例-审计在脱敏之前-重试在审批之外" aria-label="Permalink to &quot;失效反例：审计在脱敏之前，重试在审批之外&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：一封退款回执，两笔真实退款与一份含手机号的日志</div><ul><li><strong>现象</strong>：用户获批退款 320 元后，支付网关首次调用超时，运行时自动重试两次并成功，客户收到两笔退款；审计又发现 trace 存着完整手机号。</li><li><strong>根因</strong>：重试中间件注册在审批之外，审批只校验第一次尝试；退款工具没有幂等键；Trace 位于最外层，记录的是进入脱敏前的原始 payload。</li><li><strong>验证</strong>：构造“审批通过 + 首次超时后成功”用例，检查退款账本与审计是否各只有一条；用手机号、证件号正则扫 trace 与错误日志；对账模型成本、工具调用次数与预算扣减。</li><li><strong>对策</strong>：写工具带幂等键并由执行器重试；重试绑定同一次具体调用；脱敏放到审计外层或让审计只读脱敏视图；各层共用一个请求上下文统一记账，并把用例加入回归测试。</li></ul></div><p>另一类常见失效是“失败放行”：审批超时返回 <code>allow</code>，预算不可达视为无限，脱敏加载失败原样输出。更稳的默认值是：高风险写拒绝或转待审批，低风险只读降级放行但告警，内容策略失败阻断交付。</p><h2 id="上线前的检查清单" tabindex="-1">上线前的检查清单 <a class="header-anchor" href="#上线前的检查清单" aria-label="Permalink to &quot;上线前的检查清单&quot;">​</a></h2><ol class="steps"><li><strong>列策略清单</strong>：预算、脱敏、审批、审计、重试、限流、幂等、追踪各落在哪个拦截点。</li><li><strong>画出进入与退出顺序</strong>：正序进入、逆序退出；审计能看到计划、阻断、执行、结果，而非只有成功路径。</li><li><strong>定义短路与异常契约</strong>：区分业务拒绝与程序错误；短路带状态、原因、已发生副作用；异常不被吞成成功。</li><li><strong>绑定请求级上下文</strong>：预算、审批、租户、策略版本都在 run 内；并发下用原子操作，禁止全局可变单例。</li><li><strong>前置不可撤回动作</strong>：脱敏、内容审查、提案校验在首个用户可见输出前完成；流式场景验证首块策略。</li><li><strong>让重试归执行器</strong>：写工具带幂等键；中间件不隐式重试；审批绑定参数摘要与幂等键。</li><li><strong>为策略失败设计默认值</strong>：审批、预算、脱敏服务不可达时是拒绝、排队还是降级，写清并演练。</li><li><strong>用用例与对账验收</strong>：覆盖正常、未审批、预算耗尽、超时重试、策略不可达；核对账本、审计与成本一致。</li></ol><p>要不要中间件取决于策略数量与变更频率：两三个 <code>if</code> 写在循环里更简单；一旦同一策略要在多处生效、改一次顺序牵动审计与安全，或不同租户要启用不同策略组，显式链就划算。相关阅读：<a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环</a>、<a href="/agent/05-evaluation-safety/02-tracing-observability.html">追踪与可观测性</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> Python 官方文档，<code>contextvars</code> 模块与上下文管理器说明。用于支撑“请求级上下文隔离、避免共享可变状态”的讨论；具体并发语义以所用 Python 版本为准。</li><li><strong>[B]</strong> OpenAI Agents SDK 文档，“Running agents”“Guardrails”与“Context management”章节（2025）。用于对照 run hooks、工具调用前后拦截与输入/输出护栏；命名与可用性随版本变化，本文未照搬其接口。</li><li><strong>[B]</strong> LangChain 文档，“Middleware overview”（2025）。用于对照模型/工具包装等中间件抽象；接口与语义需按安装版本核实。</li><li><strong>[B]</strong> OpenTelemetry，“Semantic Conventions for Generative AI Systems”（2025，演进中的规范）。用于说明模型与工具调用应形成可关联 span；Demo 只做事件序列。</li><li><strong>[C]</strong> Nygard, M. T. <em>Release It!: Design and Deploy Production-Ready Software</em>, 2nd ed., Pragmatic Bookshelf, 2018。用于对照断路器、隔离舱等横切稳定性模式；书中并非针对 LLM Agent。</li><li><strong>[D]</strong> 本文的退单场景、脚本模型、预算单位（每次 120）、审批阈值（200）与输出均为作者构造的算例，不代表真实支付系统的费率、审批制度或安全认证。</li></ul><p>边界说明：截至 2026-12，上述 SDK 文档仍在迭代，钩子名称、默认顺序与流式改写能力需按具体版本实测。本文的链是同步、单进程的；真实部署还要处理并发写上下文、分布式追踪、持久化审计、工具取消与审批服务高可用，这些超出 Demo 范围。中间件不构成权限或沙箱边界，不能替代工具网关校验，也不能防止模型被诱导；它只保证运行时策略按既定顺序被调用。若用于合规审计，请与法务和安全团队确认审计内容、保留期限与访问控制。</p>`,42)])])}const g=o(d,[["render",r]]);export{p as __pageData,g as default};
