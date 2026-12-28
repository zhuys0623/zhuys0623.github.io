import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"显式状态机与图编排：转移表、守卫与卡死诊断","description":"把 Agent 控制流从 while 循环与散落 if 中提出来，写成状态、事件、守卫与转移表；讲清 FSM、DAG 与有环图的边界、非法转移、幂等应用、卡死诊断与版本迁移，并用可运行 Demo 演示一次通过、审阅连续拒绝与非法事件。","frontmatter":{"title":"显式状态机与图编排：转移表、守卫与卡死诊断","description":"把 Agent 控制流从 while 循环与散落 if 中提出来，写成状态、事件、守卫与转移表；讲清 FSM、DAG 与有环图的边界、非法转移、幂等应用、卡死诊断与版本迁移，并用可运行 Demo 演示一次通过、审阅连续拒绝与非法事件。","outline":[2,3]},"headers":[],"relativePath":"agent/03-agent-runtime/14-explicit-state-machine.md","filePath":"agent/03-agent-runtime/14-explicit-state-machine.md","lastUpdated":1798321525000}'),u={name:"agent/03-agent-runtime/14-explicit-state-machine.md"};function r(s,t,q,i,d,l){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 03 Agent 运行时 · 状态机与图编排</div><h1>显式状态机与图编排：转移表、守卫与卡死诊断</h1><p class="doc-lead"> Agent 的可靠性问题，很少是模型不会调用工具，而是控制流在异常分支里失控：审阅连续拒绝仍在原路打转，非法事件被静默吞掉，循环跑了八轮才发现没有出口。把状态写进转移表、把合法性写进守卫，运行时才能回答“现在在哪、为什么来、下一步能去哪”。本文比较状态机与图编排的边界，并用可运行的转移表演示三类路径。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-RUN-14</span><span class="chip">维度：03 · Agent 运行时</span><span class="chip tone-brand">对象：有阶段与回退的 Agent / 工作流</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>状态机不是画图，是约束</strong>：真正的价值在于拒绝非法转移、让每个状态可诊断，而不是把流程画得漂亮。</li><li><strong>守卫只读，转移原子</strong>：守卫不调用模型、不写库；先判后转，进入动作只做可重放、幂等的副作用。</li><li><strong>卡死要能解释</strong>：只有“达到最大步数”不够；要能回答哪个状态被反复进入、最后事件与触发上限的边。</li></ul></div><h2 id="为什么把控制流交给显式状态机" tabindex="-1">为什么把控制流交给显式状态机 <a class="header-anchor" href="#为什么把控制流交给显式状态机" aria-label="Permalink to &quot;为什么把控制流交给显式状态机&quot;">​</a></h2><p>用 <code>while</code> 循环写 Agent 时，当前阶段通常藏在隐式信号里：消息长度、最后一条消息的角色、某个 <code>retry_count</code>、一个 <code>need_review</code> 布尔值。正常路径清晰，异常路径一多就出问题：工具失败后本应回到规划，却因标志位没清直接进入交付；审阅拒绝后再次规划，模型每轮都说“已修复”，系统在规划与审阅之间跑了八轮；只应出现在执行阶段的事件被提前消费，系统却默默忽略。</p><p>显式状态机把控制流从“代码里的 if”变成“可检查的数据”：列出合法状态与允许的转移，每条转移绑定事件与守卫。由此得到三种能力。<strong>穷举</strong>：某状态允许哪些事件可直接列出，非法事件被拒绝而非落进 <code>else</code>。<strong>可诊断</strong>：每次转移记录来源、事件与去向，卡死时能给出访问次数与最后事件。<strong>回放</strong>：给定初始状态与事件序列，转移结果确定。</p><p>这并不意味着所有 Agent 都该改成状态机。单轮问答、一次检索加一次总结、固定三步工具链，用顺序代码更直接。出现以下信号才值得引入：存在审批、重试、回退、人工接管等阶段跨越；需要限制某类回退次数；外部事件会驱动运行；或审计要求说明“为什么这一步被允许”。关于主循环与终止条件见 <a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环</a>，关于确定性流程包住不确定节点见 <a href="/agent/03-agent-runtime/10-workflow-agent-hybrid.html">Workflow 与 Agent 混合编排</a>。</p><h2 id="四类控制流-状态机、dag、有环图与-while" tabindex="-1">四类控制流：状态机、DAG、有环图与 while <a class="header-anchor" href="#四类控制流-状态机、dag、有环图与-while" aria-label="Permalink to &quot;四类控制流：状态机、DAG、有环图与 while&quot;">​</a></h2><p>“图编排”常被当作一个东西讲，实际至少三种结构，加上手写循环共四类。它们的表达能力、调度方式与失败模式不同，选错会让复杂度陡增。</p><div class="table-wrap"><table class="data"><caption>表 1 · 四类控制流结构的适用场景与代价（选型起点，不是互斥分类；同一条运行可混用）</caption><thead><tr><th>结构</th><th>典型形态</th><th>适合什么</th><th>主要风险</th></tr></thead><tbody><tr><td>while 循环</td><td>一个循环 + 模型决策 + 工具执行</td><td>单目标、步骤少、无需阶段约束的探索型任务</td><td>阶段与计数隐式，异常分支难穷举，回退无序</td></tr><tr><td>有限状态机 FSM</td><td>状态 × 事件 → 目标状态，带守卫</td><td>一个作业的生命周期：受理、审核、执行、复核、交付、失败</td><td>状态多时转移表组合爆炸；并行分支表达笨重</td></tr><tr><td>有向无环图 DAG</td><td>节点为步骤，边为依赖，扇出后汇合</td><td>可分解的独立子任务、批处理、并行取证后汇总</td><td>汇合失败与部分成功难处理；不适合表达持续回退</td></tr><tr><td>有环图 / 图编排</td><td>节点 + 条件边，允许环与动态边</td><td>规划、执行、反思、重规划等需要反复迭代的 Agent</td><td>环必须显式受控，否则退化成隐式 while；状态归属易混乱</td></tr></tbody></table></div><p>FSM 管“生命周期”，DAG 管“依赖与并行”，有环图管“可迭代的步骤网络”，while 是兜底实现。Agent 常见组合是：FSM 约束工单生命周期，阶段内部用有界循环跑“规划—执行—复核”，并行资料收集用 DAG 展开。关键是每层显式声明边界，不能把三种控制流揉进一个 <code>while</code> 靠注释区分。</p><h2 id="状态、事件、守卫与动作" tabindex="-1">状态、事件、守卫与动作 <a class="header-anchor" href="#状态、事件、守卫与动作" aria-label="Permalink to &quot;状态、事件、守卫与动作&quot;">​</a></h2><p>一个最小状态机有五个元素：有限状态集合、事件集合、转移表、守卫与动作。状态是离散标签，必须有唯一初始状态，终态至少包含成功与失败。事件来自用户输入、模型提案、工具结果、审批回调或定时器，进入运行前应归一化成有限事件名。转移表定义“在状态 S 收到事件 E 时，若守卫成立则进入 T”。守卫是只读谓词，如“计划非空”“重试未超限”；动作是转移时执行的有副作用操作，如写审计、发通知。</p><pre><code>{
  &quot;from&quot;: &quot;REVIEW&quot;, &quot;event&quot;: &quot;review_reject&quot;, &quot;to&quot;: &quot;PLAN&quot;,
  &quot;guard&quot;: &quot;visits[PLAN] &lt; max_visits&quot;,
  &quot;on_enter&quot;: &quot;append_review_note&quot;,
  &quot;priority&quot;: 10
}</code></pre><p>实现时有四条容易被忽视的规则。<strong>不匹配即拒绝，状态不变</strong>：没有转移、守卫为假、状态是终态时，都返回可区分的错误并保持原状态。<strong>先判后转</strong>：守卫在任何状态写入前求值；依赖外部数据时，把数据作为事件快照带入，不在守卫里查库或调模型，否则回放不可复现。<strong>动作只做幂等副作用</strong>：转移是纯内存状态变更，动作失败要有补偿或重试标记，不能让“发短信”夹在状态更新中间。<strong>只有动作能产生外部副作用</strong>；模型提案、守卫与审计读取都不改业务数据。</p><div class="table-wrap"><table class="data"><caption>表 2 · 异常情形的检测、处理与诊断字段（Demo 覆盖前四类；持久化与版本冲突需生产实现补齐）</caption><thead><tr><th>情形</th><th>检测方式</th><th>状态处理</th><th>应记录的诊断</th></tr></thead><tbody><tr><td>非法事件</td><td>当前状态 + 事件查不到转移</td><td>拒绝，状态不变</td><td>当前状态、事件名、允许的事件集合</td></tr><tr><td>守卫拒绝</td><td>匹配到转移但守卫返回假</td><td>拒绝，状态不变</td><td>守卫名、失败原因、相关计数</td></tr><tr><td>终态后收到事件</td><td>当前状态属于终态集合</td><td>拒绝，不重新进入</td><td>终态名、迟到事件、是否重复投递</td></tr><tr><td>状态反复进入</td><td>目标状态访问计数将超上限</td><td>转入失败态并告警</td><td>目标状态、最近事件序列、访问次数</td></tr><tr><td>总尝试超限</td><td>尝试计数超过上限</td><td>转入失败态</td><td>已完成转移数、当前状态、耗时</td></tr></tbody></table></div><h2 id="图编排-拓扑、汇合与动态边" tabindex="-1">图编排：拓扑、汇合与动态边 <a class="header-anchor" href="#图编排-拓扑、汇合与动态边" aria-label="Permalink to &quot;图编排：拓扑、汇合与动态边&quot;">​</a></h2><p>当任务可拆成多个独立子任务时，状态机就不够用了：三个资料源并行检索后汇总，用状态机表达要手写“已完成几个”的计数与多个事件，很快变成状态爆炸。图编排更自然：节点是步骤或子 Agent，边是依赖或条件，运行时按拓扑顺序或超步推进；扇出节点可并行，汇合节点等上游全部到达，再决定继续、部分交付还是失败。</p><p>图编排要注意四点。<strong>节点 ID 稳定</strong>：重试、恢复和回放都靠节点 ID 对齐，不能用列表下标。<strong>边条件显式</strong>：条件边要能回答“为什么选了这条边”，否则重规划生成的图会让审计无从下手。<strong>汇合策略明确</strong>：全部成功才继续、允许部分成功，还是任一成功即可，不同策略对应不同业务语义。<strong>环要有界</strong>：有环图适合“规划—执行—反思”，但必须带最大轮次、访问上限或显式退出边，否则就是把 while 画了一遍。Pregel 式的超步把节点状态更新与边消息分开，下一超步只看到上一超步结果；“每个超步结束后可检查点”的思想值得借用。</p><p>还有一个边界：<strong>图不是画布</strong>。参与运行的是邻接表、节点配置与边条件，可视化只是读视图。图结构若只能从截图或对话得到、无法导出为数据，就无法判断节点是否可达、是否存在死边、环是否有出口。上线前至少做三项静态检查：从初始节点能否到达每个节点、每个非终态节点是否至少一条出边、每个环是否被上限或退出边覆盖。</p><h2 id="可运行-demo-从-plan-到-done-的转移表" tabindex="-1">可运行 Demo：从 PLAN 到 DONE 的转移表 <a class="header-anchor" href="#可运行-demo-从-plan-到-done-的转移表" aria-label="Permalink to &quot;可运行 Demo：从 PLAN 到 DONE 的转移表&quot;">​</a></h2><p>Demo 用一张五状态转移表驱动退款工单：<code>PLAN → TOOL → REVIEW → DONE</code>，允许 <code>TOOL</code> 失败与 <code>REVIEW</code> 拒绝回到 <code>PLAN</code>，任意非终态可 <code>abort</code> 到 <code>FAILED</code>。引擎记录每次尝试与每个状态的进入次数，限制非终态最多进入 2 次、总尝试最多 10 次。三个场景是一次通过、审阅连续拒绝触发卡死诊断、非法事件与守卫拒绝。</p><pre><code>\uFEFF# state_machine_demo.py — 转移表 + 守卫 + 非法转移 + 卡死诊断
from collections import defaultdict
TERMINAL = {&quot;DONE&quot;, &quot;FAILED&quot;}
def has_plan(ctx):
    return ctx.get(&quot;plan&quot;) is not None
TRANSITIONS = [
    {&quot;from&quot;: &quot;PLAN&quot;, &quot;event&quot;: &quot;plan_ready&quot;, &quot;to&quot;: &quot;TOOL&quot;, &quot;guard&quot;: has_plan, &quot;guard_name&quot;: &quot;plan 非空&quot;},
    {&quot;from&quot;: &quot;TOOL&quot;, &quot;event&quot;: &quot;tool_ok&quot;, &quot;to&quot;: &quot;REVIEW&quot;, &quot;guard&quot;: None, &quot;guard_name&quot;: &quot;-&quot;},
    {&quot;from&quot;: &quot;TOOL&quot;, &quot;event&quot;: &quot;tool_fail&quot;, &quot;to&quot;: &quot;PLAN&quot;, &quot;guard&quot;: None, &quot;guard_name&quot;: &quot;-&quot;},
    {&quot;from&quot;: &quot;REVIEW&quot;, &quot;event&quot;: &quot;review_pass&quot;, &quot;to&quot;: &quot;DONE&quot;, &quot;guard&quot;: None, &quot;guard_name&quot;: &quot;-&quot;},
    {&quot;from&quot;: &quot;REVIEW&quot;, &quot;event&quot;: &quot;review_reject&quot;, &quot;to&quot;: &quot;PLAN&quot;, &quot;guard&quot;: None, &quot;guard_name&quot;: &quot;-&quot;},
    {&quot;from&quot;: &quot;*&quot;, &quot;event&quot;: &quot;abort&quot;, &quot;to&quot;: &quot;FAILED&quot;, &quot;guard&quot;: None, &quot;guard_name&quot;: &quot;-&quot;},
]
class Machine:
    def __init__(self, ctx, max_visits=2, max_attempts=10):
        self.state = &quot;PLAN&quot;
        self.ctx = ctx
        self.visits = defaultdict(int)
        self.visits[&quot;PLAN&quot;] = 1
        self.history = []
        self.attempts = 0
        self.max_visits = max_visits
        self.max_attempts = max_attempts
    def allowed(self):
        return [t[&quot;event&quot;] for t in TRANSITIONS
                if (t[&quot;from&quot;] == self.state or t[&quot;from&quot;] == &quot;*&quot;) and self.state not in TERMINAL]
    def fire(self, event):
        self.attempts += 1
        if self.state in TERMINAL:
            return {&quot;ok&quot;: False, &quot;error&quot;: &quot;terminal_state&quot;, &quot;state&quot;: self.state}
        if self.attempts &gt; self.max_attempts:
            self.state = &quot;FAILED&quot;
            return {&quot;ok&quot;: False, &quot;error&quot;: &quot;attempt_limit&quot;}
        t = next((t for t in TRANSITIONS
                  if (t[&quot;from&quot;] == self.state or t[&quot;from&quot;] == &quot;*&quot;) and t[&quot;event&quot;] == event), None)
        if t is None:
            self.history.append((&quot;reject&quot;, self.state, event, &quot;invalid_transition&quot;))
            return {&quot;ok&quot;: False, &quot;error&quot;: &quot;invalid_transition&quot;, &quot;allowed&quot;: self.allowed()}
        if t[&quot;guard&quot;] is not None and not t[&quot;guard&quot;](self.ctx):
            self.history.append((&quot;reject&quot;, self.state, event, &quot;guard_rejected&quot;))
            return {&quot;ok&quot;: False, &quot;error&quot;: &quot;guard_rejected&quot;, &quot;guard&quot;: t[&quot;guard_name&quot;]}
        target = t[&quot;to&quot;]
        if target not in TERMINAL and self.visits[target] + 1 &gt; self.max_visits:
            events = [h[2] for h in self.history if h[0] == &quot;ok&quot;]
            self.history.append((&quot;stuck&quot;, self.state, event, target))
            diag = {&quot;last_event&quot;: event, &quot;target&quot;: target,
                    &quot;visits&quot;: dict(self.visits), &quot;events&quot;: events}
            self.state = &quot;FAILED&quot;
            self.visits[&quot;FAILED&quot;] += 1
            return {&quot;ok&quot;: False, &quot;error&quot;: &quot;stuck&quot;, &quot;diagnostics&quot;: diag}
        self.state = target
        self.visits[target] += 1
        self.history.append((&quot;ok&quot;, t[&quot;from&quot;], event, target))
        return {&quot;ok&quot;: True, &quot;to&quot;: target}
def show(label, ctx, events, max_visits=2):
    m = Machine(ctx, max_visits=max_visits)
    print(f&quot;== {label} ==&quot;)
    for ev in events:
        before = m.state
        r = m.fire(ev)
        if r[&quot;ok&quot;]:
            print(f&quot;[{m.attempts}] {before} --{ev}--&gt; {m.state}&quot;)
        elif r[&quot;error&quot;] == &quot;invalid_transition&quot;:
            print(f&quot;[{m.attempts}] 在 {before} 触发 {ev} → 拒绝 invalid_transition；允许: {r[&#39;allowed&#39;]}；状态仍为 {m.state}&quot;)
        elif r[&quot;error&quot;] == &quot;guard_rejected&quot;:
            print(f&quot;[{m.attempts}] 在 {before} 触发 {ev} → 拒绝 guard_rejected（守卫: {r[&#39;guard&#39;]}）；状态仍为 {m.state}&quot;)
        elif r[&quot;error&quot;] == &quot;stuck&quot;:
            print(f&quot;[{m.attempts}] 在 {before} 触发 {ev} → 拒绝 stuck：目标 {r[&#39;diagnostics&#39;][&#39;target&#39;]} 将第 {m.visits[r[&#39;diagnostics&#39;][&#39;target&#39;]] + 1} 次进入，上限 {max_visits}&quot;)
            print(&quot;    诊断:&quot;, r[&quot;diagnostics&quot;])
        else:
            print(f&quot;[{m.attempts}] {ev} → {r[&#39;error&#39;]}&quot;)
    print(f&quot;结果: {m.state}；尝试 {m.attempts} 次；访问 {dict(m.visits)}&quot;)
show(&quot;场景 A：一次通过&quot;, {&quot;plan&quot;: {&quot;tool&quot;: &quot;refund_order&quot;, &quot;args&quot;: {&quot;order_id&quot;: &quot;A1007&quot;, &quot;amount&quot;: 320}}},
     [&quot;plan_ready&quot;, &quot;tool_ok&quot;, &quot;review_pass&quot;])
show(&quot;场景 B：审阅连续拒绝，触发卡死诊断&quot;, {&quot;plan&quot;: {&quot;tool&quot;: &quot;refund_order&quot;}},
     [&quot;plan_ready&quot;, &quot;tool_ok&quot;, &quot;review_reject&quot;, &quot;plan_ready&quot;, &quot;tool_ok&quot;, &quot;review_reject&quot;])
show(&quot;场景 C：非法事件、守卫拒绝与中止&quot;, {&quot;plan&quot;: None},
     [&quot;tool_ok&quot;, &quot;plan_ready&quot;, &quot;abort&quot;])</code></pre><p>实际运行输出（2026-12-26，Windows 11，Python 3.12，仅标准库）：</p><pre><code>== 场景 A：一次通过 ==
[1] PLAN --plan_ready--&gt; TOOL
[2] TOOL --tool_ok--&gt; REVIEW
[3] REVIEW --review_pass--&gt; DONE
结果: DONE；尝试 3 次；访问 {&#39;PLAN&#39;: 1, &#39;TOOL&#39;: 1, &#39;REVIEW&#39;: 1, &#39;DONE&#39;: 1}
== 场景 B：审阅连续拒绝，触发卡死诊断 ==
[1] PLAN --plan_ready--&gt; TOOL
[2] TOOL --tool_ok--&gt; REVIEW
[3] REVIEW --review_reject--&gt; PLAN
[4] PLAN --plan_ready--&gt; TOOL
[5] TOOL --tool_ok--&gt; REVIEW
[6] 在 REVIEW 触发 review_reject → 拒绝 stuck：目标 PLAN 将第 3 次进入，上限 2
    诊断: {&#39;last_event&#39;: &#39;review_reject&#39;, &#39;target&#39;: &#39;PLAN&#39;, &#39;visits&#39;: {&#39;PLAN&#39;: 2, &#39;TOOL&#39;: 2, &#39;REVIEW&#39;: 2}, &#39;events&#39;: [&#39;plan_ready&#39;, &#39;tool_ok&#39;, &#39;review_reject&#39;, &#39;plan_ready&#39;, &#39;tool_ok&#39;]}
结果: FAILED；尝试 6 次；访问 {&#39;PLAN&#39;: 2, &#39;TOOL&#39;: 2, &#39;REVIEW&#39;: 2, &#39;FAILED&#39;: 1}
== 场景 C：非法事件、守卫拒绝与中止 ==
[1] 在 PLAN 触发 tool_ok → 拒绝 invalid_transition；允许: [&#39;plan_ready&#39;, &#39;abort&#39;]；状态仍为 PLAN
[2] 在 PLAN 触发 plan_ready → 拒绝 guard_rejected（守卫: plan 非空）；状态仍为 PLAN
[3] PLAN --abort--&gt; FAILED
结果: FAILED；尝试 3 次；访问 {&#39;PLAN&#39;: 1, &#39;FAILED&#39;: 1}</code></pre><p>场景 A 三步到达 <code>DONE</code>，访问计数各为 1。场景 B 中前五次转移合法；第六次 <code>REVIEW --review_reject--&gt; PLAN</code> 本应第三次进入 <code>PLAN</code>，超过上限 2，引擎拒绝转移、把状态置为 <code>FAILED</code>，并输出诊断：<code>last_event=review_reject</code>、<code>target=PLAN</code>、<code>visits={PLAN:2, TOOL:2, REVIEW:2}</code> 与已发生事件序列。此时总尝试才 6 次，离上限 10 还有余量——<strong>单看总步数，要再空转四轮才会停</strong>；状态访问上限更早暴露了结构性循环。场景 C 中，<code>PLAN</code> 收到 <code>tool_ok</code> 被拒并返回允许事件集合；<code>plan_ready</code> 因计划为空被守卫拒绝；两次拒绝后状态仍是 <code>PLAN</code>，直到 <code>abort</code> 才进入 <code>FAILED</code>。拒绝不是静默消费：每次都有明确错误与状态保持。</p><p>Demo 的边界：单线程内存实现，没有持久化、并发事件、超时定时器与版本迁移；<code>max_visits</code> 与 <code>max_attempts</code> 是演示值。它证明转移校验与诊断信息可落成可测试代码，而不是通用工作流引擎。</p><h2 id="幂等、恢复与版本迁移" tabindex="-1">幂等、恢复与版本迁移 <a class="header-anchor" href="#幂等、恢复与版本迁移" aria-label="Permalink to &quot;幂等、恢复与版本迁移&quot;">​</a></h2><p>运行跨越请求、进程或发布会话时，状态机要面对持久化。最小快照包含：状态、访问与尝试计数、最近事件 ID、必要业务上下文、<code>machine_version</code>。应用事件以“读取版本 → 校验转移 → 写入新快照”做条件更新，冲突时重读并丢弃重复事件。事件要有唯一 ID，重复投递最多生效一次；否则“审批通过”回调重放两次，可能让同一条转移执行两遍动作。</p><p>版本迁移比想象中更早到来：状态改名、删除旧状态、调整守卫阈值，都可能让发布前进入流程的运行找不到出边。稳妥做法是每次运行固定 <code>machine_version</code>，新版本只服务新运行；旧运行在旧引擎跑完，或提供显式迁移表映射旧状态并重算访问计数。新增可选转移、放宽守卫通常兼容；删除状态、收紧守卫、改变终态语义则不兼容，需排空旧版本。状态机负责控制流，不负责业务实体的权威存储：订单金额、审批材料仍在业务库，快照只保存恢复所需的引用与上下文，不要让它成为第二份事实来源。</p><h2 id="失效反例与上线检查清单" tabindex="-1">失效反例与上线检查清单 <a class="header-anchor" href="#失效反例与上线检查清单" aria-label="Permalink to &quot;失效反例与上线检查清单&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：审阅拒绝三次，日志只写“达到最大步数”</div><ul><li><strong>现象</strong>：退款工单的审阅连续三次拒绝，每次模型都说“已修正”，运行在 12 步后终止；值班同学只看到“达到最大步数”，重跑后再次原路循环。</li><li><strong>根因</strong>：控制流用布尔标志位驱动，拒绝后只把 \`need_review\` 设回真，没有对“回到规划”设上限，也没有记录每次转移的来源与原因。</li><li><strong>验证</strong>：构造“审阅永远拒绝”的用例，检查是否有限步停下、诊断是否包含最后事件与访问次数；同一轨迹重放两次，比较转移结果是否一致。</li><li><strong>对策</strong>：把拒绝回退建模为显式转移并设访问上限；诊断带最后事件、重复状态与事件序列；超限进入人工队列；把用例加入回归测试。</li></ul></div><ol class="steps"><li><strong>列出状态与终态</strong>：初始状态唯一，成功、失败、人工接管各是什么状态。</li><li><strong>列事件与来源</strong>：用户、模型、工具、审批、定时器分别能发什么事件，统一命名。</li><li><strong>为每条转移写守卫</strong>：守卫只读、可解释、可回放；依赖数据随事件快照带入。</li><li><strong>定义非法与终态行为</strong>：未知事件、守卫失败、终态收到事件都拒绝并留痕，状态不变。</li><li><strong>设置两级上限</strong>：总尝试上限之外，为关键状态设进入/回退上限，避免结构性空转。</li><li><strong>给副作用加幂等</strong>：动作带事件 ID 与幂等键；失败不改变已完成的转移，按补偿或重试处理。</li><li><strong>让快照可恢复、可迁移</strong>：快照含版本与计数；事件 ID 去重；改转移表时评估运行中的旧版本。</li><li><strong>做可达性与出口检查</strong>：每个节点可达、非终态有出边、每个环有上限或退出边；用“永远拒绝”“永远失败”两类用例验收。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> Python 官方文档，<code>dataclasses</code> 与 <code>collections</code> 模块说明。用于说明 Demo 中快照结构、默认字典计数与数据类语义；具体行为以 Python 3.12 文档为准。</li><li><strong>[B]</strong> LangGraph 文档，“Graph API”“Low-level concepts”与持久化 / checkpointer 相关章节（2024–2025）。用于对照节点、条件边、状态与检查点的图编排实现；接口与持久化语义随版本变化，本文未绑定其 SDK。</li><li><strong>[B]</strong> AWS Step Functions 文档，“Amazon States Language”规范。用于对照显式状态、转移、条件与错误处理的语言化表达；具体字段与配额以 AWS 最新文档为准。</li><li><strong>[C]</strong> Harel, D. (1987). “Statecharts: A Visual Formalism for Complex Systems.” <em>Science of Computer Programming</em>, 8(3), 231–274。用于说明状态、转移、守卫与层次化状态机的基本形式化；本文 Demo 未实现层次状态。</li><li><strong>[C]</strong> Malewicz, G. et al. (2010). “Pregel: A System for Large-Scale Graph Processing.” <em>SIGMOD</em>。用于说明超步、顶点状态与消息传递的图计算模型；本文只借用“每步可检查点”的思想。</li><li><strong>[C]</strong> Lamport, L. (2002). <em>Specifying Systems: The TLA+ Language and Tools for Hardware and Software Engineers</em>. Addison-Wesley。用于对照“状态 + 迁移 + 不变量”的形式化规格方法；本文没有做模型检查。</li><li><strong>[D]</strong> 本文的五状态退款工单、2 次访问上限、10 次尝试上限、事件名与输出均为作者构造的算例；不对应任何真实工单系统或框架配额。</li></ul><p>边界说明：截至 2026-12，上述图编排框架与云状态机服务仍在更新，条件边、检查点与错误重试的语义需按实际版本核实。本文 Demo 为单进程内存实现，未覆盖并发事件、定时器、持久化冲突、分布式恢复与版本迁移；这些是生产实现的必要工作，不应把 Demo 当作可上线的流程引擎。模型决策的不确定性仍在状态机之外：它只约束“哪些转换合法、何时必须停”，不能保证某一阶段的计划一定正确。若用于资金、医疗等受监管流程，还需独立审计与合规评审。</p>`,35)])])}const p=o(u,[["render",r]]);export{g as __pageData,p as default};
