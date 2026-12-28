import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"分支、回滚与提交：多方案探索的状态语义与副作用边界","description":"让 Agent 在检查点分叉出多条尝试路线、比较后只提交一条，需要区分哪些状态可回滚、哪些只能延后到提交。本文讲清 fork、暂存副作用、单一赢家提交与回滚成本，并用可运行 Demo 演示两分支择优提交，以及不可逆工具绕过暂存后留下的真实扣款。","frontmatter":{"title":"分支、回滚与提交：多方案探索的状态语义与副作用边界","description":"让 Agent 在检查点分叉出多条尝试路线、比较后只提交一条，需要区分哪些状态可回滚、哪些只能延后到提交。本文讲清 fork、暂存副作用、单一赢家提交与回滚成本，并用可运行 Demo 演示两分支择优提交，以及不可逆工具绕过暂存后留下的真实扣款。","outline":[2,3]},"headers":[],"relativePath":"agent/03-agent-runtime/16-branching-rollback-commit.md","filePath":"agent/03-agent-runtime/16-branching-rollback-commit.md","lastUpdated":1798321525000}'),r={name:"agent/03-agent-runtime/16-branching-rollback-commit.md"};function d(i,t,s,l,u,c){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 03 Agent 运行时 · 分支与提交</div><h1>分支、回滚与提交：多方案探索的状态语义与副作用边界</h1><p class="doc-lead"> “先多试几条路，再挑最好的”落到工程上会立刻遇到三个问题：试错改动的文件怎么退回、试错中发出去的邮件怎么收回、两条分支同时判断自己赢了怎么办。多方案探索的核心不是并发调用，而是给状态分清“可回滚、可重建、不可逆”，并把不可逆动作全部推到提交之后。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-RUN-16</span><span class="chip">维度：03 · Agent 运行时</span><span class="chip tone-brand">对象：探索型 Agent / 可回滚工作区</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>只回滚自己拥有的状态</strong>：消息、工作区文件、草稿可快照；已发出的邮件、已扣的款、已发的通知不能撤销。</li><li><strong>不可逆动作必须在提交之后</strong>：分支内只做“暂存”，由唯一的提交点按赢家执行；暂存不等于执行，丢弃时什么都不发生。</li><li><strong>先算投机账</strong>：多分支的价值是降低错误决策的代价；若分支成本与浪费超过选错一次的损失，单路更好。</li></ul></div><h2 id="什么时候需要分支-探索、容错与-先试后交" tabindex="-1">什么时候需要分支：探索、容错与“先试后交” <a class="header-anchor" href="#什么时候需要分支-探索、容错与-先试后交" aria-label="Permalink to &quot;什么时候需要分支：探索、容错与“先试后交”&quot;">​</a></h2><p>分支在 Agent 里有三种动机。<strong>探索</strong>：同一任务有多个可行方案（三种文案风格），并行产出候选再选优。<strong>容错</strong>：某条路线可能卡住或工具失败，准备备用路线。<strong>假设验证</strong>：先在隔离工作区修改并跑测试，通过验证才带到主工作区。共同点是“允许多个尝试并存，但对外只承认一个结果”。</p><p>它与“重试”不同。重试是同一路线的再次执行，分支是不同路线的并存；重试关注幂等键与退避，分支关注状态隔离与择优。它与“检查点恢复”也不同：恢复是单条执行前进后遇到故障、从最近检查点继续；分支是从一个检查点同时长出多条执行。这也是本文与 <a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">持久执行</a> 的边界——那里解决单作业向前恢复，这里解决多候选共存与只提交一个。</p><p>只有“试错成本低、选错代价高、评估标准明确”时分支才划算。若最后由模型随机挑一个，或两条路线高度相似，分支只是为不确定性付三份钱。实用判断是：把最好与次好候选的预期收益差，与分支多付的令牌、工具、延迟成本比较；再考虑评测阶段才发现选错的返工成本。</p><h2 id="三种状态-可回滚、可重建、不可逆" tabindex="-1">三种状态：可回滚、可重建、不可逆 <a class="header-anchor" href="#三种状态-可回滚、可重建、不可逆" aria-label="Permalink to &quot;三种状态：可回滚、可重建、不可逆&quot;">​</a></h2><p>分支设计的第一个动作，是把运行涉及的状态逐项分类，而不是默认“快照一切”。多数事故来自把不可逆的外部效果当成了可回滚的内部状态。</p><div class="table-wrap"><table class="data"><caption>表 1 · 按可回滚性划分运行状态（外部世界不参与回滚；分支只能隔离与延后，不能撤销）</caption><thead><tr><th>状态类别</th><th>例子</th><th>能否回滚</th><th>分支中的处理</th></tr></thead><tbody><tr><td>执行上下文</td><td>消息、计划、中间推理、待办</td><td>可以，按值或写时复制</td><td>每分支独立副本；提交时只采纳赢家上下文</td></tr><tr><td>工作区文件</td><td>草稿、补丁、生成的数据文件</td><td>可以，按快照或独立工作树</td><td>每分支独立目录；提交时整体切换或合并</td></tr><tr><td>可逆内部记录</td><td>草稿单、预留库存、待确认记录</td><td>可以，通过状态或补偿</td><td>只在分支内预留；丢弃时释放，提交时转正</td></tr><tr><td>只读外部查询</td><td>查库存、检索网页、读账户余额</td><td>无状态可回滚，但结果会过时</td><td>可提前执行；记录时间与数量，提交前复核关键值</td></tr><tr><td>不可逆外部副作用</td><td>发邮件、扣款、转账、发通知、删外部数据</td><td>不能</td><td>只在分支内暂存；由提交点执行，且带幂等键</td></tr></tbody></table></div><p>最危险的是最后一行，而它常藏在“看起来无害”的工具里：发通知、调外部 CRM 写接口、上传附件，都可能对外产生可见影响。判断标准不是工具名，而是<strong>调用之后世界是否已发生不可撤销的变化</strong>：对方是否已看到、资金是否已移动、能否用反向调用干净抵消。不确定就按不可逆处理。</p><p>长期记忆与用户可见输出也要单独考虑。分支中模型产生的“用户偏好”若直接写进长期记忆，即使分支被丢弃也已留下痕迹；用户若已看到流式输出，回滚也无法“收回阅读”。这两类都应放到提交之后，或至少打上分支 ID 并在丢弃时清理。</p><h2 id="分支生命周期-fork、执行、评估、提交或丢弃" tabindex="-1">分支生命周期：fork、执行、评估、提交或丢弃 <a class="header-anchor" href="#分支生命周期-fork、执行、评估、提交或丢弃" aria-label="Permalink to &quot;分支生命周期：fork、执行、评估、提交或丢弃&quot;">​</a></h2><p>一个完整的分支生命周期包含五步，每一步都有明确的准入与退出条件。</p><div class="table-wrap"><table class="data"><caption>表 2 · 分支生命周期各阶段的允许动作与失败处理（崩溃恢复时按 branch_id 与阶段重放）</caption><thead><tr><th>阶段</th><th>允许的动作</th><th>禁止的动作</th><th>失败或中断后</th></tr></thead><tbody><tr><td>fork</td><td>从已落盘检查点复制上下文、分配 branch_id 与子预算</td><td>写父状态、直接调外部写工具</td><td>未完成则以基础检查点重来，丢弃半成品</td></tr><tr><td>execute</td><td>跑模型、读工具、改独立工作区、暂存外部动作</td><td>执行不可逆外部效果、写共享记忆</td><td>标记分支失败并计入已花成本；不影响其他分支</td></tr><tr><td>evaluate</td><td>按预注册标准打分、收集证据、检测硬约束</td><td>边跑边改评分标准、看其他分支结果后调分</td><td>评估缺失视为未达阈值，不提交</td></tr><tr><td>commit</td><td>单一赢家 CAS 提交、切换工作区、执行暂存副作用</td><td>并行提交多个赢家、执行第二条分支的暂存动作</td><td>提交记录已落盘但副作用未完成时，按幂等键续跑</td></tr><tr><td>discard</td><td>释放工作区、丢弃暂存、保留元数据与成本</td><td>尝试撤销已发出的外部效果</td><td>清理失败只记警告并定时重试，不阻塞结果交付</td></tr></tbody></table></div><p>speculative execution 在分布式计算里早有先例：MapReduce 对慢任务启动备份尝试，先完成者胜出。Agent 分支借鉴同一模式，但难在副作用：计算任务重复执行只消耗资源，Agent 重复执行可能发两封邮件。因此必须多一个<strong>暂存层</strong>，把“产生效果”拆成“计划效果”与“真正执行”。</p><p>评估容易做成品味投票。更可靠的是预注册标准：硬约束（格式、预算、权限、事实校验）一票否决；软质量（风格、完整性）再打分；同分时用确定性规则（更短、更保守、更早完成）打破平局，而不是让模型“再选一次”。证据与分数随分支保存，便于解释为何选 B。</p><h2 id="提交协议-两阶段副作用、单一赢家与幂等" tabindex="-1">提交协议：两阶段副作用、单一赢家与幂等 <a class="header-anchor" href="#提交协议-两阶段副作用、单一赢家与幂等" aria-label="Permalink to &quot;提交协议：两阶段副作用、单一赢家与幂等&quot;">​</a></h2><p>提交是整条链路唯一允许触碰外部世界的时刻。它至少要做四件事：先以条件写（CAS）把“赢家是 B、提交令牌是 T”落盘，保证并发下只有一个赢家；再把 B 的工作区原子地切到正式位置或按补丁合并；然后执行 B 暂存的外部动作，每个动作带幂等键；最后写审计：候选、评分、浪费多少、丢弃了哪些暂存动作。</p><p>分支阶段只做 <code>stage(effect)</code>，把目标、参数摘要、幂等键写入暂存清单；提交阶段按清单逐条执行，成功写回执；若执行到一半崩溃，恢复后先查回执与幂等键，只补做尚未生效的动作。暂存清单必须和分支快照一起持久化，否则崩溃后要么漏发、要么重复发。</p><p>“单一赢家”不是口号。若两个评估者同时提交，工作区会补丁叠写，外部动作可能执行两次。条件更新要检查“当前提交版本/租约”与预期一致才写入；失败者重读，发现已有赢家后退回评估或丢弃。提交记录一旦写入，后续只能沿它推进幂等补偿，不能改选。丢弃时清工作区与暂存，但保留分支元数据（成本、分数、原因），它们是审计与调参依据。</p><h2 id="可运行-demo-两条分支、一次提交与一处泄漏" tabindex="-1">可运行 Demo：两条分支、一次提交与一处泄漏 <a class="header-anchor" href="#可运行-demo-两条分支、一次提交与一处泄漏" aria-label="Permalink to &quot;可运行 Demo：两条分支、一次提交与一处泄漏&quot;">​</a></h2><p>Demo 从基础检查点出发（成本 40，工作区只有 <code>notes.md</code>），分叉 A、B 两条路线：A 走快速通道，成本 120、质量 0.62；B 做三项复核，成本 150、质量 0.91。阈值 0.80，只有 B 达标；脚本提交 B、丢弃 A，并核对副作用账本。随后追加反例 C：它在评估前直接调用扣款工具，即使最终被拒，扣款也已进入账本。</p><pre><code>\uFEFF# branch_demo.py — 从检查点分叉、暂存副作用、择优提交与反例
from dataclasses import dataclass, field
BASE_FILES = {&quot;notes.md&quot;: &quot;初始&quot;}
BASE_COST = 40
THRESHOLD = 0.80
EXTERNAL = []
@dataclass
class Branch:
    name: str
    quality: float
    cost: int = 0
    files: dict = field(default_factory=dict)
    staged: list = field(default_factory=list)
def fork_from_base(name):
    return Branch(name, quality=0.0, files=dict(BASE_FILES))
def stage(b, tool, **args):
    b.staged.append({&quot;tool&quot;: tool, &quot;args&quot;: args})
def commit(b):
    EXTERNAL.extend((b.name, e[&quot;tool&quot;], e[&quot;args&quot;]) for e in b.staged)
    return &quot;committed:&quot; + b.name
def discard(b):
    b.files.clear()
    dropped = len(b.staged)
    b.staged.clear()
    return dropped
def run_branch(name, plan):
    b = fork_from_base(name)
    for cost, edits, effect, quality in plan:
        b.cost += cost
        b.files.update(edits)
        if effect:
            stage(b, **effect)
        if quality is not None:
            b.quality = quality
    return b
print(&quot;== 主流程：两分支竞争，只提交达标者 ==&quot;)
a = run_branch(&quot;A&quot;, [(70, {&quot;notes.md&quot;: &quot;快速：直接通过&quot;}, None, None),
                     (50, {&quot;summary.md&quot;: &quot;A 结论&quot;}, {&quot;tool&quot;: &quot;send_email&quot;, &quot;to&quot;: &quot;finance@example.com&quot;, &quot;body&quot;: &quot;A&quot;}, 0.62)])
b = run_branch(&quot;B&quot;, [(60, {&quot;audit.md&quot;: &quot;已核对流水、税率、抬头&quot;}, None, None),
                     (90, {&quot;notes.md&quot;: &quot;复核：三项核对通过&quot;}, {&quot;tool&quot;: &quot;send_email&quot;, &quot;to&quot;: &quot;finance@example.com&quot;, &quot;body&quot;: &quot;B&quot;}, 0.91)])
for br in (a, b):
    print(f&quot;分支 {br.name}: 成本 {br.cost}，质量 {br.quality}，暂存 {[e[&#39;tool&#39;] for e in br.staged]}，文件 {sorted(br.files)}&quot;)
eligible = [br for br in (a, b) if br.quality &gt;= THRESHOLD]
winner = max(eligible, key=lambda br: br.quality) if eligible else None
print(f&quot;提交分支: {winner.name}（质量 {winner.quality:.2f} &gt;= 阈值 {THRESHOLD:.2f}）&quot;)
commit(winner)
losers = [br for br in (a, b) if br is not winner]
for br in losers:
    dropped = discard(br)
    print(f&quot;丢弃分支 {br.name}: 回滚文件，清掉 {dropped} 个暂存副作用；外部账本不含 {br.name}&quot;)
print(&quot;提交后的工作区 notes.md:&quot;, winner.files[&quot;notes.md&quot;])
print(&quot;外部副作用账本:&quot;, [(n, t, args[&quot;to&quot;]) for n, t, args in EXTERNAL])
total = BASE_COST + a.cost + b.cost
waste = sum(br.cost for br in losers)
print(f&quot;总成本: {total}（基础 {BASE_COST} + A {a.cost} + B {b.cost}）；投机浪费: {waste}（{waste / total * 100:.1f}%）&quot;)
print(&quot;检查: 外部副作用只来自已提交分支 →&quot;, all(n == winner.name for n, _, _ in EXTERNAL))
print(&quot;== 反例：不可逆工具绕过暂存，被拒分支也留下副作用 ==&quot;)
c = Branch(&quot;C&quot;, quality=0.55, cost=30, files=dict(BASE_FILES))
c.files[&quot;notes.md&quot;] = &quot;未复核，直接扣款&quot;
EXTERNAL.append((&quot;C&quot;, &quot;charge_card&quot;, {&quot;order_id&quot;: &quot;A-77&quot;, &quot;amount&quot;: 88}))
print(f&quot;分支 C: 成本 {c.cost}，质量 {c.quality}；直接执行 charge_card(A-77, 88) 已写入外部账本&quot;)
eligible = [br for br in (a, b, c) if br.quality &gt;= THRESHOLD]
print(&quot;达标分支:&quot;, [br.name for br in eligible], &quot;→ 不提交 C&quot;)
print(&quot;外部副作用账本:&quot;, [(n, t, args.get(&quot;to&quot;) or args.get(&quot;order_id&quot;)) for n, t, args in EXTERNAL])
print(&quot;结论: 被拒分支 C 的扣款无法回滚；不可逆动作必须等在提交之后&quot;)</code></pre><p>实际运行输出（2026-12-26，Windows 11，Python 3.12，仅标准库）：</p><pre><code>== 主流程：两分支竞争，只提交达标者 ==
分支 A: 成本 120，质量 0.62，暂存 [&#39;send_email&#39;]，文件 [&#39;notes.md&#39;, &#39;summary.md&#39;]
分支 B: 成本 150，质量 0.91，暂存 [&#39;send_email&#39;]，文件 [&#39;audit.md&#39;, &#39;notes.md&#39;]
提交分支: B（质量 0.91 &gt;= 阈值 0.80）
丢弃分支 A: 回滚文件，清掉 1 个暂存副作用；外部账本不含 A
提交后的工作区 notes.md: 复核：三项核对通过
外部副作用账本: [(&#39;B&#39;, &#39;send_email&#39;, &#39;finance@example.com&#39;)]
总成本: 310（基础 40 + A 120 + B 150）；投机浪费: 120（38.7%）
检查: 外部副作用只来自已提交分支 → True
== 反例：不可逆工具绕过暂存，被拒分支也留下副作用 ==
分支 C: 成本 30，质量 0.55；直接执行 charge_card(A-77, 88) 已写入外部账本
达标分支: [&#39;B&#39;] → 不提交 C
外部副作用账本: [(&#39;B&#39;, &#39;send_email&#39;, &#39;finance@example.com&#39;), (&#39;C&#39;, &#39;charge_card&#39;, &#39;A-77&#39;)]
结论: 被拒分支 C 的扣款无法回滚；不可逆动作必须等在提交之后</code></pre><p>主流程中 A、B 各自暂存一条 <code>send_email</code>，但只有 B 真正提交：外部账本里只有 <code>(&#39;B&#39;, &#39;send_email&#39;, &#39;finance@example.com&#39;)</code>。丢弃 A 时，它写出的 <code>summary.md</code> 随工作区回滚，暂存的 1 个副作用被清掉；最终 <code>notes.md</code> 是 B 的“复核：三项核对通过”。成本账要算全：总成本 310 含基础 40、A 120、B 150，其中 A 的 120 是纯投机浪费，占 38.7%。</p><p>反例 C 说明“回滚”的边界：它直接执行 <code>charge_card(A-77, 88)</code>，钱已进入外部账本；即使 C 质量只有 0.55、没有被提交，也没有任何本地操作能撤销这笔扣款。现实中的冲正、退款、撤回都是新的外部动作，有各自的失败概率与手续费，不能当作回滚原语。</p><p>Demo 的边界：分支是顺序执行的模拟，没有并发、分布式锁与真实文件系统隔离；质量分是预设值，未涉及评估器方差；暂存清单在内存里，未演示崩溃恢复；真实实现需要独立工作区（如 git worktree）、持久化提交日志与幂等键。</p><h2 id="成本、评估与停止-分支不是免费的" tabindex="-1">成本、评估与停止：分支不是免费的 <a class="header-anchor" href="#成本、评估与停止-分支不是免费的" aria-label="Permalink to &quot;成本、评估与停止：分支不是免费的&quot;">​</a></h2><p>分支把成本变成 <code>基础成本 + Σ 各分支成本</code>，无论最终采纳哪条。上面 Demo 的浪费率是 120/310 ≈ 38.7%；三条分支只采纳一条，浪费更高。第一个要算的是：选错一次的代价是否大于多分支额外成本？日常回复多半不值得，不可逆的批量迁移可能值得。</p><p>第二个问题是分支相关性。若多条分支只是同一提示词换随机种子，评估者又用同一模型、同一套偏见，它们会一起选错，分支只增加成本而不增加信息。让分支有价值的是<strong>路线差异</strong>而非温度差异：一条“快速草稿”、一条“核对规则”、一条“保守人工升级”；评估时至少一项证据来自确定性检查（测试、金额对账、schema 校验）。</p><p>第三个问题是停止与预算。每分支有独立子预算和截止时间，父运行有总预算；单条分支超时或超预算只淘汰自己。对“是否再开一条”做边际判断：最佳候选已满足硬约束、次佳明显落后时，再开的期望提升很小。把每次分支的成本、采纳结果与返工记入审计，用数据校准“投机收益/浪费比”，比拍脑袋设条数可靠。</p><h2 id="失效反例与检查清单" tabindex="-1">失效反例与检查清单 <a class="header-anchor" href="#失效反例与检查清单" aria-label="Permalink to &quot;失效反例与检查清单&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：两条分支各发了一封邮件，客户收到相反结论</div><ul><li><strong>现象</strong>：工单 Agent 分叉“批准”与“拒绝”两条路线，各自在末尾调用 \`send_email\`；系统采信“批准”并回滚另一条消息与文件，但客户已收到两封结论相反的邮件。</li><li><strong>根因</strong>：把“回滚”误解为可撤销外部效果；\`send_email\` 没有区分暂存与执行；评估前没有副作用闸门。</li><li><strong>验证</strong>：在分支内调用写工具，检查是否进入暂存清单而非外部账本；构造“评估失败”用例确认外部动作数为 0；提交重放时验证幂等键只发送一次。</li><li><strong>对策</strong>：不可逆工具在分支上下文强制暂存，执行层校验 branch_id 与提交令牌；只在 commit 后执行；邮件正文引用提交记录与版本号；把“分支内直接外发”设为运行时拒绝并告警。</li></ul></div><ol class="steps"><li><strong>列出状态清单</strong>：执行上下文、工作区、内部可逆记录、只读查询与不可逆外部效果，别漏通知、记忆和上传。</li><li><strong>隔离工作区</strong>：每分支独立目录或写时复制，从已落盘快照 fork，分支不能写父状态。</li><li><strong>给副作用加暂存</strong>：分支内不可逆工具调用只写暂存清单；清单持久化，带目标、参数摘要、幂等键。</li><li><strong>预注册评估标准</strong>：硬约束先否决，软质量再打分；记录证据与分数；平局用确定性规则。</li><li><strong>单一赢家提交</strong>：提交记录条件写入；先切工作区，再执行暂存；失败按幂等键续跑。</li><li><strong>丢弃只清本地</strong>：释放工作区与暂存，保留成本与元数据；不假装撤销外部动作；清理失败进入重试。</li><li><strong>设预算与停止规则</strong>：父预算、子预算、分支数上限、超时淘汰；满足硬约束且领先明显时停止开新分支。</li><li><strong>用故障与重放验收</strong>：覆盖分支失败、评估失败、提交崩溃、提交重放、同分平局；核对外部动作数为一且来自赢家。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> Git 官方文档，<code>git worktree</code> 与分支机制说明。用于对照“同一仓库多工作区、按分支隔离文件”的实现；权限与回收需按实际环境配置。</li><li><strong>[B]</strong> LangGraph 文档，持久化、检查点与 time travel / 分支相关章节（2024–2025）。用于对照从历史检查点恢复与探索不同路径的设计；接口随版本变化，本文未绑定其 SDK。</li><li><strong>[C]</strong> Garcia-Molina, H. &amp; Salem, K. (1987). “Sagas.” <em>Proceedings of SIGMOD</em>, 249–259。用于对照长事务与补偿思想：补偿是新的业务动作，不是回滚。</li><li><strong>[C]</strong> Dean, J. &amp; Ghemawat, S. (2004). “MapReduce: Simplified Data Processing on Large Clusters.” <em>OSDI</em>。用于对照 speculative execution 的备份任务模式；其任务无外部副作用，与 Agent 分支不同。</li><li><strong>[C]</strong> Gray, J. &amp; Reuter, A. (1993). <em>Transaction Processing: Concepts and Techniques</em>. Morgan Kaufmann。用于对照原子提交、幂等与恢复的基本概念；本文未实现分布式事务协议。</li><li><strong>[D]</strong> 本文的 A/B/C 分支、成本 40/120/150/30、质量 0.62/0.91/0.55、阈值 0.80 与 38.7% 浪费率均为作者构造的算例，不对应真实业务评估结果。</li></ul><p>边界说明：截至 2026-12，上述框架的检查点与分支能力仍在演进；不同产品对“回退”的定义可能不同（回退消息、回退文件或两者），需按实际版本确认。本文 Demo 为顺序执行的内存模拟，未实现并行调度、工作区隔离、持久化提交日志、幂等执行与崩溃恢复；它展示状态分类与提交语义，不是可直接使用的分支引擎。任何“回滚”承诺都应明确覆盖范围：本地拥有的状态可以恢复，外部副作用只能补偿；涉及资金、合规或第三方系统时，请与业务方确认冲正流程与审计要求。</p>`,38)])])}const p=o(r,[["render",d]]);export{m as __pageData,p as default};
