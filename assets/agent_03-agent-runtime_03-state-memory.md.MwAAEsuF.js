import{_ as o,o as e,c as n,a6 as u}from"./chunks/framework.CQJJZeXE.js";const l=JSON.parse('{"title":"Agent 状态与记忆系统","description":"区分工作记忆、会话状态、长期记忆与检查点：讲清上下文预算、结构化状态、崩溃恢复与幂等副作用账本、episodic/semantic/procedural 记忆、存储选型、写入冲突与遗忘、多租户隔离与记忆投毒防护。","frontmatter":{"title":"Agent 状态与记忆系统","description":"区分工作记忆、会话状态、长期记忆与检查点：讲清上下文预算、结构化状态、崩溃恢复与幂等副作用账本、episodic/semantic/procedural 记忆、存储选型、写入冲突与遗忘、多租户隔离与记忆投毒防护。","outline":[2,3]},"headers":[],"relativePath":"agent/03-agent-runtime/03-state-memory.md","filePath":"agent/03-agent-runtime/03-state-memory.md","lastUpdated":1798074850000}'),d={name:"agent/03-agent-runtime/03-state-memory.md"};function r(s,t,q,a,i,c){return e(),n("div",null,[...t[0]||(t[0]=[u(`<header class="doc-head"><div class="eyebrow">Agent · 03 Agent 运行时与编排 · 状态与记忆</div><h1>Agent 状态与记忆系统</h1><p class="doc-lead"> 用户第 3 轮说过“预算不超过 5 万、不要推荐海外托管”，第 20 轮 Agent 却推荐了 8 万的海外方案；进程第 7 步崩溃重启，客户收到两封一样的周报；换个会话，Agent 还记得“客户习惯月底开票”，那却是另一个租户的。这些不是“模型记性差”，而是把上下文窗口、会话状态、长期记忆与检查点混成了一件事。本页先分开四层：窗口是工作台，状态是事实来源，长期记忆可检索可过时，检查点可恢复。然后给出上下文预算、状态 schema、崩溃恢复与幂等账本的可运行示例，最后讨论写入冲突与遗忘、多租户隔离和记忆投毒防护。读完你应该能设计一套“重启不丢、重启不重、跨会话不串、该忘能忘”的状态与记忆方案。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-RUN-03</span><span class="chip">维度：03 · Agent 运行时与编排</span><span class="chip tone-brand">对象：状态 / 检查点 / 记忆</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-23</span></div></header><h2 id="一、工程现场-为什么-再聊两句就忘了-不是模型问题" tabindex="-1">一、工程现场：为什么“再聊两句就忘了”不是模型问题 <a class="header-anchor" href="#一、工程现场-为什么-再聊两句就忘了-不是模型问题" aria-label="Permalink to &quot;一、工程现场：为什么“再聊两句就忘了”不是模型问题&quot;">​</a></h2><p>先看三个在 Agent 项目里反复出现的现场。</p><p><strong>现场一：会话变长，约束消失。</strong> 一个采购助手帮用户比较三家供应商。用户开头给了三条硬约束：预算 5 万以内、必须支持私有化部署、不接受自动续费。前十轮 Agent 记得很清楚；聊到第 18 轮，上下文接近窗口上限，运行时触发了一次摘要压缩，把早期消息压成“用户想采购知识库，关注供应商 A/B/C”。第 21 轮，Agent 推荐了 8 万的海外 SaaS 方案，还贴心地说“可以年付”。约束不是被模型“反驳”掉的，而是从未以结构化状态存在过；它们只住在会被压缩、被截断、被后续内容挤走的消息历史里。</p><p><strong>现场二：重启之后，要么重发，要么漏发。</strong> 一个周报 Agent 的流程是汇总数据、生成草稿、发邮件给经理、保存状态。实现时，“发邮件”放在保存状态之后；某次进程在保存状态之后、调用邮件服务之前崩溃。恢复时系统看到任务处于 <code>completed</code>，于是什么也没做；经理没有收到周报，监控却显示一切成功。团队把顺序改成“先发邮件，再保存状态”，结果另一个窗口里进程在发完邮件、尚未保存状态时崩溃，恢复后补发了一遍，经理收到两封。改来改去，他们其实在用一个错误的前提解决问题：以为状态快照与外部副作用可以原子地一起提交。</p><p><strong>现场三：跨会话记忆串了租户。</strong> 一个多租户客服 Agent 上线了“记住客户偏好”的功能：把用户说的偏好写进一个全局向量库，检索时只看语义相似度。某天，租户 B 的用户问“开票时间怎么算”，检索命中了租户 A 的用户在另一个会话里说过的“月底统一开票”，Agent 便用别家客户的习惯作答。问题不在 embedding，而在存储与检索路径没有强制租户边界；“相似”被当成了“可用”。</p><p>这三个现场对应三种不同的错误：把上下文窗口当状态存储；把检查点当副作用事务；把长期记忆当无边界的事实库。要解决它们，先要接受一个分层模型：<strong>不同层的状态有不同的一致性要求、生命周期与访问方式，不能都塞进 prompt，也不能都塞进向量库。</strong></p><h2 id="二、四层模型-工作记忆、会话状态、长期记忆、检查点" tabindex="-1">二、四层模型：工作记忆、会话状态、长期记忆、检查点 <a class="header-anchor" href="#二、四层模型-工作记忆、会话状态、长期记忆、检查点" aria-label="Permalink to &quot;二、四层模型：工作记忆、会话状态、长期记忆、检查点&quot;">​</a></h2><p>把 Agent 运行时里流动的信息按“是否需要精确、是否需要跨调用、是否需要跨会话、是否需要跨崩溃恢复”四个问题拆开，可以得到四层。</p><p><strong>工作记忆（working memory）</strong> 是当前这一步模型能直接看到的内容：系统提示、工具说明、最近对话、当前步骤的观察、临时草稿、计划摘要。它存在于上下文窗口中，生命周期以“步”或“轮”计，下一轮可能被压缩或替换。工作记忆要求“当下足够、组织良好”，不要求持久。</p><p><strong>会话/运行状态（session / run state）</strong> 是当前任务的结构化事实与进度：目标、硬约束、计划与待办、已确认的事实、产出物引用、已执行的副作用回执、待审批项、预算消耗、下一步。它必须精确、可校验、可回放，是决定“下一步做什么、还能不能做”的唯一事实来源。它存在上下文之外，每一步按模板渲染一份“状态卡”进入工作记忆，而不是整块历史反复重发。</p><p><strong>长期记忆（long-term memory）</strong> 是跨会话、跨运行的经验与知识：用户偏好、账户事实、领域知识、已完成任务的经验、可复用的流程。它按相关性检索进入上下文，允许不完整、允许过时，因此必须带出处、时间、置信度与作用域；它可以帮助 Agent 更懂用户，但不能单独成为资金、权限、合规类动作的依据。</p><p><strong>检查点（checkpoint）</strong> 是状态在某一版本上的持久化快照，用于崩溃恢复、回放、人工接管与审计。检查点不是另一套状态，而是状态的时间切片；它必须与副作用账本配合，才能回答“恢复时哪些动作已经发生、哪些还没有”。此外还应有<strong>事件日志（event log）</strong> 或 trace，记录每步的决策、工具调用、观察与状态变化，用于回放与归因，不等同于状态本身。</p><div class="table-wrap"><table class="data"><caption>表 1 · 四层信息的分工、生命周期与失效模式</caption><thead><tr><th>层</th><th>存什么</th><th>生命周期</th><th>一致性要求</th><th>典型存储</th><th>失效模式</th></tr></thead><tbody><tr><td>工作记忆</td><td>系统提示、工具说明、近期消息、当前观察、草稿、状态卡</td><td>一步到数轮，可压缩</td><td>低：允许摘要、截断、重建</td><td>上下文窗口（内存与模型请求）</td><td>关键约束被挤掉；历史噪声淹没观察；窗口溢出</td></tr><tr><td>会话 / 运行状态</td><td>目标、硬约束、计划、事实、审批、副作用回执、预算、下一步</td><td>一次运行，可跨步与重启</td><td>高：版本化、校验、可回放</td><td>关系库或文档库，按 run_id 存储</td><td>状态在模型输出里而非结构里；更新丢字段；并发覆盖</td></tr><tr><td>长期记忆</td><td>偏好、账户事实、领域知识、经验教训、可复用流程</td><td>跨会话，带有效期与保留策略</td><td>中：带出处、可更正、可删除</td><td>关系库 + 向量索引 + 缓存，按作用域组织</td><td>越权检索；过时事实；记忆投毒；该忘未忘</td></tr><tr><td>检查点与事件日志</td><td>状态快照、动作记录、观察摘要、trace 引用</td><td>保留期内长期保存</td><td>高：与副作用账本一致；追加写</td><td>关系库快照表 + 对象存储 / 日志系统</td><td>与副作用顺序错位；恢复后重放旧策略；存储膨胀</td></tr></tbody></table></div><div class="callout key"><div class="callout-title">上下文窗口是缓存与视图，不是事实来源</div><p>每一步尽量从结构化状态渲染“状态卡”进入上下文，而不是假设窗口里的历史就是全部真相。摘要可以丢，历史可以裁，工具结果可以截，但硬约束、已批准范围、副作用回执与未决问题必须能从状态里重新长出来。判断标准很简单：把消息历史全部清空，只给你状态和工具，你还敢恢复这个任务并把它做完吗？</p></div><h2 id="三、工作记忆与上下文预算-窗口是工作台-不是仓库" tabindex="-1">三、工作记忆与上下文预算：窗口是工作台，不是仓库 <a class="header-anchor" href="#三、工作记忆与上下文预算-窗口是工作台-不是仓库" aria-label="Permalink to &quot;三、工作记忆与上下文预算：窗口是工作台，不是仓库&quot;">​</a></h2><p>工作记忆的设计目标不是“把能想到的都塞进去”，而是让模型在有限窗口里看到<strong>当前决策最需要的、组织良好的信息</strong>。上下文工程更完整的讨论见<a href="/agent/02-model-interface/04-context-engineering.html">上下文工程：窗口、压缩与子 Agent</a>；这里只从状态与记忆的视角给出预算结构。</p><p>一个可操作的做法是先给上下文窗口做“分账”。下面是一份示意分配，假设窗口 64,000 token（仅用于说明比例，不代表任何模型的窗口或计费规格；实际以所选模型的 tokenizer 与官方文档为准）。</p><div class="table-wrap"><table class="data"><caption>表 2 · 一次运行的上下文预算分配（示意，窗口假设 64,000 token）</caption><thead><tr><th>组成</th><th>预算（token）</th><th>来源与更新方式</th><th>压缩 / 淘汰策略</th></tr></thead><tbody><tr><td>系统提示与工具说明</td><td>2,500</td><td>版本化的提示模板 + 当前工具集 schema</td><td>不压缩；工具过多时裁剪工具集或按角色拆分</td></tr><tr><td>状态卡（目标、硬约束、计划、未决问题）</td><td>1,200</td><td>每步从结构化状态重新渲染</td><td>硬约束与已批准范围置顶；不依赖历史摘要</td></tr><tr><td>近期对话</td><td>6,000</td><td>最近 N 轮原始消息</td><td>旧轮次摘要；用户更正与确认记录单独保留</td></tr><tr><td>本步工具观察</td><td>10,000</td><td>当前步骤的工具结果与证据摘录</td><td>单条上限约 1,500 token；超出截断并给续读引用</td></tr><tr><td>检索到的长期记忆与资料</td><td>3,000</td><td>按作用域过滤后检索、重排</td><td>Top-K 加时间与出处；与当前任务无关的不注入</td></tr><tr><td>草稿与外部便签</td><td>2,000</td><td>计划、分析便签、已确认结论</td><td>落到文件或状态；上下文只保留摘要与引用</td></tr><tr><td>输出预留</td><td>6,000</td><td>模型推理与最终答复</td><td>不借给输入；接近上限时先缩输入</td></tr><tr><td>合计</td><td>30,700（约 48%）</td><td>达到约 65% 到 70% 使用率时触发压缩或卸载</td><td>关键信息重建自状态，不重建自摘要</td></tr></tbody></table></div><p>这张表想表达的不是具体数字，而是三个约束关系。</p><p><strong>第一，输入、输出与安全余量要一起预算。</strong> 只算“历史 + 工具”而不给输出留空间，模型在需要长答案或长工具调用时会撞到上限；不留安全余量，最后一步的截断可能正好发生在关键约束之后。应按模型实际可用的上下文上限（注意系统提示、工具 schema、推理 token 也计入）做预算，并在靠近阈值时主动压缩。</p><p><strong>第二，关键约束放“首尾”，不要放在中段。</strong> Liu 等人 2023 年的“Lost in the Middle”实验观察到，长上下文中位于中间位置的相关信息更容易被模型忽略，而开头与结尾的信息利用得更好。工程含义是：把系统规则、硬约束、当前目标放在状态卡顶部；把本轮任务、最近观察与待回答的问题放在末尾；把冗长背景、历史摘要放在中间，并接受它可能只被粗略利用。不要把“不得承诺到账时间”埋在第 40 轮的一段长对话里。</p><p><strong>第三，摘要只能作为工作记忆，不能覆盖结构化状态。</strong> 一个常见做法是触发压缩时让模型总结“到目前为止发生了什么”，然后用摘要替换旧消息。摘要适合承载叙事与背景，但不应成为约束、审批、事实与回执的唯一载体。正确做法是：先由代码从状态导出“必须保留项”（硬约束、已批准动作、未决问题、关键事实），把这份清单与摘要一起注入；压缩完成后做一次校验，确认每一项硬约束仍在上下文中。否则一次“把旧消息换成摘要”就可能悄悄删掉否定句。</p><p>工作记忆里还建议给每类信息显式标签：<code>[系统]</code>、<code>[状态卡]</code>、<code>[工具观察·不可信来源]</code>、<code>[记忆·可能过时]</code>、<code>[用户输入]</code>。标签不是为了好看，而是为了让模型与运行时对“哪些是规则、哪些是资料、哪些是承诺”有一致理解；同时配合截断提示（<code>truncated: true</code>、如何续读）与时间戳（数据何时抓取），减少模型基于过期或残缺信息下结论。</p><h2 id="四、会话状态与检查点-能恢复才算状态" tabindex="-1">四、会话状态与检查点：能恢复才算状态 <a class="header-anchor" href="#四、会话状态与检查点-能恢复才算状态" aria-label="Permalink to &quot;四、会话状态与检查点：能恢复才算状态&quot;">​</a></h2><p>会话状态的核心问题是：<strong>把哪些东西写下来，才能让另一个进程在任意时刻接着把任务做完，且不重复、不越权、不误以为已完成？</strong> 一个实用的状态 schema 应至少覆盖：目标、硬约束与来源、计划与每项状态、已确认事实与出处、产出物引用、副作用回执、审批与授权范围、预算消耗、未决问题、下一步、版本。下面的 JSON 是一次运行到“准备通知经理”时的状态示意。</p><pre><code>{
  &quot;run_id&quot;: &quot;run-7f3a&quot;,
  &quot;tenant_id&quot;: &quot;t-001&quot;,
  &quot;principal&quot;: {&quot;user_id&quot;: &quot;u-8821&quot;, &quot;role&quot;: &quot;support_agent&quot;},
  &quot;state_version&quot;: 3,
  &quot;status&quot;: &quot;running&quot;,
  &quot;goal&quot;: &quot;为客户生成第 48 周周报，经确认后通知经理&quot;,
  &quot;constraints&quot;: [
    {&quot;id&quot;: &quot;c1&quot;, &quot;text&quot;: &quot;只使用本周已确认的客户数据&quot;, &quot;source&quot;: &quot;user:u-8821&quot;, &quot;hard&quot;: true},
    {&quot;id&quot;: &quot;c2&quot;, &quot;text&quot;: &quot;对外发送前必须人工确认&quot;, &quot;source&quot;: &quot;policy:comm-07&quot;, &quot;hard&quot;: true}
  ],
  &quot;plan&quot;: [
    {&quot;id&quot;: &quot;p1&quot;, &quot;goal&quot;: &quot;汇总本周客户数据&quot;, &quot;status&quot;: &quot;done&quot;, &quot;evidence&quot;: [&quot;art:weekly-48&quot;]},
    {&quot;id&quot;: &quot;p2&quot;, &quot;goal&quot;: &quot;生成周报草稿&quot;, &quot;status&quot;: &quot;done&quot;, &quot;evidence&quot;: [&quot;art:draft-9001&quot;]},
    {&quot;id&quot;: &quot;p3&quot;, &quot;goal&quot;: &quot;通知经理&quot;, &quot;status&quot;: &quot;in_progress&quot;, &quot;approval&quot;: &quot;apr-91c2e7&quot;}
  ],
  &quot;facts&quot;: [
    {&quot;key&quot;: &quot;manager_email&quot;, &quot;value&quot;: &quot;m.li@example.com&quot;, &quot;source&quot;: &quot;hr:org-chart:v12&quot;, &quot;verified&quot;: true},
    {&quot;key&quot;: &quot;weekly_summary&quot;, &quot;value&quot;: &quot;新增 3 个客户 / 续约 1 单 / 逾期工单 2 个&quot;, &quot;source&quot;: &quot;art:weekly-48&quot;}
  ],
  &quot;artifacts&quot;: [
    {&quot;ref&quot;: &quot;art:draft-9001&quot;, &quot;type&quot;: &quot;report_draft&quot;, &quot;uri&quot;: &quot;object://kb-runs/run-7f3a/draft.md&quot;, &quot;sha256&quot;: &quot;f3a1...&quot;}
  ],
  &quot;effect_receipts&quot;: [
    {&quot;key&quot;: &quot;run-7f3a:draft&quot;, &quot;kind&quot;: &quot;draft&quot;, &quot;status&quot;: &quot;succeeded&quot;, &quot;receipt&quot;: &quot;D-9001&quot;}
  ],
  &quot;budget&quot;: {&quot;steps_used&quot;: 6, &quot;max_steps&quot;: 12, &quot;tokens_used&quot;: 8200, &quot;max_tokens&quot;: 30000},
  &quot;next&quot;: &quot;notify&quot;,
  &quot;checkpoint&quot;: {&quot;version&quot;: 3, &quot;previous_version&quot;: 2, &quot;reason&quot;: &quot;step_done&quot;, &quot;saved_at&quot;: &quot;2026-12-23T12:00:40+08:00&quot;}
}</code></pre><p>这份状态有几点设计取向值得说明。<strong>第一，状态存结构化事实，不存整段对话。</strong> <code>facts</code> 中每条事实带 <code>source</code> 与 <code>verified</code>；<code>constraints</code> 带 <code>source</code> 与是否为硬约束；这样恢复时能重新判断“哪些是用户明确要求、哪些是模型推测”。<strong>第二，状态存引用而非大对象。</strong> 报告草稿在对象存储里，状态里保存 URI 与哈希；否则状态本身会膨胀，且难以校验内容是否被替换。<strong>第三，状态包含副作用回执与审批引用。</strong> <code>effect_receipts</code> 记录已成功的动作与回执；<code>approval</code> 记录批准范围；恢复后先核对“批准是否仍有效、参数是否仍匹配”，再决定是否继续。<strong>第四，状态有版本与检查点元数据。</strong> 更新时用乐观锁（<code>WHERE version = ?</code>）防止两个 worker 同时推进同一运行；恢复时读取最新稳定版本，而不是从消息历史猜测进度。</p><p>状态最终要落到存储里。关系库是最适合作为“事实来源”的介质：事务、唯一约束、外键、行级安全与成熟的备份恢复都能用上。下面的 DDL 给出状态、检查点、副作用账本、长期记忆与 outbox 的最小表结构（SQLite 语法示意；生产环境按数据库能力补充行级安全、加密与分区）。</p><pre><code>-- 状态与记忆的核心表（SQLite 语法示意；生产应加行级安全、加密与保留策略）
-- 所有业务表都带 tenant_id；查询必须从认证上下文注入该值，不能由模型传入。
CREATE TABLE runs (
  run_id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  status TEXT NOT NULL,            -- running | waiting_human | completed | failed | cancelled
  state_version INTEGER NOT NULL,
  state_json TEXT NOT NULL,        -- 结构化状态快照，不是消息历史全文
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (tenant_id, run_id)
);
CREATE TABLE checkpoints (
  tenant_id TEXT NOT NULL,
  run_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  state_json TEXT NOT NULL,
  reason TEXT NOT NULL,            -- step_done | approval_granted | compaction | manual
  created_at TEXT NOT NULL,
  PRIMARY KEY (tenant_id, run_id, version)
);
CREATE TABLE effects (
  tenant_id TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  run_id TEXT NOT NULL,
  kind TEXT NOT NULL,              -- draft | notify | refund | ...
  status TEXT NOT NULL,            -- in_progress | succeeded | failed | unknown
  payload_hash TEXT NOT NULL,
  result_json TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (tenant_id, idempotency_key)
);
CREATE TABLE memories (
  memory_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  user_id TEXT,                    -- NULL 表示租户级；检索时必须显式声明范围
  kind TEXT NOT NULL,              -- episodic | semantic | procedural
  mem_key TEXT NOT NULL,           -- 同一主题的冲突归并键，如 contact.cc_policy
  content TEXT NOT NULL,
  provenance_json TEXT NOT NULL,   -- 来源消息、run_id、证据引用、是否用户确认
  source_type TEXT NOT NULL,       -- user_explicit | human_correction | tool_verified | agent_reflection
  confidence REAL NOT NULL,
  status TEXT NOT NULL,            -- active | superseded | deleted
  valid_from TEXT,
  valid_until TEXT,
  sensitivity TEXT NOT NULL,       -- public | internal | confidential | pii
  embedding_model TEXT,
  embedding_version INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX idx_memories_scope ON memories (tenant_id, user_id, kind, status);
CREATE INDEX idx_memories_key ON memories (tenant_id, user_id, mem_key, status);
-- 本地事务与外部世界之间的可靠桥梁：先写 outbox，再由后台任务发布/索引/清理
CREATE TABLE outbox (
  outbox_id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  event_type TEXT NOT NULL,        -- memory.upserted | memory.deleted | artifact.saved
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  published_at TEXT
);</code></pre><p>其中 <code>effects</code> 表是连接“状态”与“外部世界”的关键。它不是普通日志，而是幂等账本：每个逻辑副作用有唯一键、状态（进行中 / 成功 / 失败 / 未知）、请求指纹与结果。<code>runs.state_json</code> 保存当前状态快照，<code>checkpoints</code> 保存历史版本，<code>outbox</code> 用于把“记忆写入/删除、产物生成”等事件可靠地投递到向量索引、缓存或消息系统。</p><p><strong>检查点与副作用账本的顺序，是崩溃恢复里最容易出错的地方。</strong> 两种朴素顺序都有漏洞：先写检查点再执行副作用，进程在两者之间崩溃，恢复后看到“步骤已完成”，副作用却没发生，造成漏发；先执行副作用再写检查点，进程在两者之间崩溃，恢复后重做该步骤，若副作用不幂等就会重发。只靠调整顺序无法两全，因为外部系统与本地数据库无法参与同一个事务。可落地的模式是：</p><ol><li>在执行副作用前，把“意图”写入账本（<code>effects</code> 中置为 <code>in_progress</code>），记录幂等键、规范化参数哈希与动作类型；</li><li>以该幂等键调用外部系统；若外部系统支持幂等键或请求号，把它透传过去；</li><li>成功后把回执写入账本（<code>succeeded</code> + 结果），再更新状态并写检查点；失败且确定未生效时标记 <code>failed</code>，可重试；无法确认时标记 <code>unknown</code>，进入查证或人工对账；</li><li>恢复时，若某步骤尚未在状态中标记完成但账本里已有成功回执，直接复用回执、补写状态与检查点；若账本为 <code>in_progress</code> 或 <code>unknown</code>，先用同一幂等键重放或向外部查询确认，绝不能生成新键再执行一次。</li></ol><p>下面的完整示例把这条路径跑了一遍：用 SQLite 保存运行状态与检查点，用 <code>effects</code> 表做幂等账本；在“通知已发出、检查点尚未写入”的窗口里人为制造崩溃，重启后从上一个检查点恢复，验证通知没有被重发。</p><pre><code># memory_demo.py —— 检查点 + 幂等副作用账本；仅用标准库（sqlite3）
from __future__ import annotations
import json
import sqlite3
import tempfile
from pathlib import Path
SCHEMA = &quot;&quot;&quot;
CREATE TABLE runs (
  run_id TEXT PRIMARY KEY, tenant_id TEXT NOT NULL, status TEXT NOT NULL,
  version INTEGER NOT NULL, state_json TEXT NOT NULL, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE checkpoints (
  run_id TEXT NOT NULL, version INTEGER NOT NULL, state_json TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (run_id, version)
);
CREATE TABLE effects (
  idempotency_key TEXT PRIMARY KEY, run_id TEXT NOT NULL, kind TEXT NOT NULL,
  status TEXT NOT NULL, result_json TEXT, updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
&quot;&quot;&quot;
class SimulatedCrash(RuntimeError):
    pass
class Store:
    def __init__(self, path: str) -&gt; None:
        self.db = sqlite3.connect(path)
        self.db.row_factory = sqlite3.Row
        self.db.executescript(SCHEMA)
    def create_run(self, run_id: str, tenant_id: str, state: dict) -&gt; int:
        with self.db:
            self.db.execute(&quot;INSERT INTO runs(run_id, tenant_id, status, version, state_json) VALUES(?,?,?,?,?)&quot;,
                            (run_id, tenant_id, &quot;running&quot;, 1, json.dumps(state, ensure_ascii=False)))
            self.db.execute(&quot;INSERT INTO checkpoints(run_id, version, state_json) VALUES(?,?,?)&quot;,
                            (run_id, 1, json.dumps(state, ensure_ascii=False)))
        return 1
    def load(self, run_id: str) -&gt; tuple[dict, int, str]:
        row = self.db.execute(&quot;SELECT state_json, version, status FROM runs WHERE run_id=?&quot;, (run_id,)).fetchone()
        return json.loads(row[&quot;state_json&quot;]), row[&quot;version&quot;], row[&quot;status&quot;]
    def save_checkpoint(self, run_id: str, state: dict, expected_version: int) -&gt; int:
        &quot;&quot;&quot;乐观锁：只允许从 expected_version 前进；状态与检查点在同一事务提交。&quot;&quot;&quot;
        new_version = expected_version + 1
        payload = json.dumps(state, ensure_ascii=False)
        with self.db:
            cur = self.db.execute(
                &quot;UPDATE runs SET state_json=?, version=?, status=? WHERE run_id=? AND version=?&quot;,
                (payload, new_version, &quot;completed&quot; if state[&quot;next&quot;] == &quot;done&quot; else &quot;running&quot;, run_id, expected_version))
            if cur.rowcount != 1:
                raise RuntimeError(&quot;checkpoint version conflict&quot;)
            self.db.execute(&quot;INSERT INTO checkpoints(run_id, version, state_json) VALUES(?,?,?)&quot;,
                            (run_id, new_version, payload))
        return new_version
class Effects:
    &quot;&quot;&quot;先记录意图、再执行外部动作、最后记录结果；重放时按幂等键返回回执。&quot;&quot;&quot;
    def __init__(self, store: Store, external_send) -&gt; None:
        self.db, self.external_send = store.db, external_send
        self.actual_sends = 0
        self.last_replayed = False
    def perform(self, run_id: str, key: str, kind: str, payload: dict) -&gt; dict:
        row = self.db.execute(&quot;SELECT status, result_json FROM effects WHERE idempotency_key=?&quot;, (key,)).fetchone()
        if row and row[&quot;status&quot;] == &quot;succeeded&quot;:
            self.last_replayed = True
            return {&quot;replayed&quot;: True, &quot;result&quot;: json.loads(row[&quot;result_json&quot;])}
        self.last_replayed = False
        if row is None:
            with self.db:
                self.db.execute(&quot;INSERT INTO effects(idempotency_key, run_id, kind, status) VALUES(?,?,?,?)&quot;,
                                (key, run_id, kind, &quot;in_progress&quot;))
        result = self.external_send(kind, payload)   # 外部副作用：真实系统把 key 传给供应方做幂等
        self.actual_sends += 1
        with self.db:
            self.db.execute(&quot;UPDATE effects SET status=&#39;succeeded&#39;, result_json=? WHERE idempotency_key=?&quot;,
                            (json.dumps(result, ensure_ascii=False), key))
        return {&quot;replayed&quot;: False, &quot;result&quot;: result}
def execute_step(state: dict, step: str, effects: Effects) -&gt; None:
    run_id = state[&quot;run_id&quot;]
    if step == &quot;gather&quot;:
        state[&quot;facts&quot;] = [&quot;本周新增 3 个客户&quot;, &quot;续约 1 单&quot;, &quot;逾期工单 2 个&quot;]
        state[&quot;next&quot;] = &quot;draft&quot;
    elif step == &quot;draft&quot;:
        receipt = effects.perform(run_id, f&quot;{run_id}:draft&quot;, &quot;draft&quot;,
                                  {&quot;title&quot;: state[&quot;title&quot;], &quot;facts&quot;: state[&quot;facts&quot;]})
        state[&quot;draft_ref&quot;] = receipt[&quot;result&quot;][&quot;draft_id&quot;]
        state[&quot;next&quot;] = &quot;notify&quot;
    elif step == &quot;notify&quot;:
        receipt = effects.perform(run_id, f&quot;{run_id}:notify&quot;, &quot;notify&quot;,
                                  {&quot;to&quot;: state[&quot;manager&quot;], &quot;draft_ref&quot;: state[&quot;draft_ref&quot;]})
        state[&quot;notify_receipt&quot;] = receipt[&quot;result&quot;]
        state[&quot;next&quot;] = &quot;done&quot;
    else:
        raise ValueError(f&quot;unknown step: {step}&quot;)
def advance(store: Store, effects: Effects, run_id: str, crash_after: str | None = None) -&gt; None:
    state, version, _ = store.load(run_id)
    while state[&quot;next&quot;] != &quot;done&quot;:
        step = state[&quot;next&quot;]
        execute_step(state, step, effects)
        if step == crash_after:
            print(f&quot;[crash] {step} 的外部效果已提交，但 checkpoint 尚未写入；进程退出&quot;)
            raise SimulatedCrash(step)
        version = store.save_checkpoint(run_id, state, version)
        extra = &quot;（幂等命中，未重发）&quot; if step == &quot;notify&quot; and effects.last_replayed else &quot;&quot;
        print(f&quot;[step] {step} 完成{extra} → checkpoint v{version}&quot;)
def fake_send(kind: str, payload: dict) -&gt; dict:
    if kind == &quot;draft&quot;:
        return {&quot;draft_id&quot;: &quot;D-9001&quot;, &quot;facts&quot;: len(payload[&quot;facts&quot;])}
    if kind == &quot;notify&quot;:
        return {&quot;message_id&quot;: &quot;m-001&quot;, &quot;to&quot;: payload[&quot;to&quot;], &quot;draft_ref&quot;: payload[&quot;draft_ref&quot;]}
    raise ValueError(kind)
if __name__ == &quot;__main__&quot;:
    with tempfile.TemporaryDirectory() as tmp:
        db_path = str(Path(tmp) / &quot;agent_state.sqlite3&quot;)
        store = Store(db_path)
        sent: list[dict] = []
        def external_send(kind: str, payload: dict) -&gt; dict:
            if kind == &quot;notify&quot;:
                sent.append(payload)
            return fake_send(kind, payload)
        run_id = &quot;run-7f3a&quot;
        state = {&quot;run_id&quot;: run_id, &quot;tenant_id&quot;: &quot;t-001&quot;, &quot;title&quot;: &quot;第 48 周客户成功周报&quot;,
                 &quot;manager&quot;: &quot;m.li@example.com&quot;, &quot;next&quot;: &quot;gather&quot;}
        v1 = store.create_run(run_id, &quot;t-001&quot;, state)
        print(f&quot;[init] {run_id} 启动，租户 t-001，初始 checkpoint v{v1}&quot;)
        effects = Effects(store, external_send)
        try:
            advance(store, effects, run_id, crash_after=&quot;notify&quot;)
        except SimulatedCrash:
            pass
        state, version, status = store.load(run_id)
        print(f&quot;[resume] 进程重启：加载 checkpoint v{version}，next={state[&#39;next&#39;]}，status={status}&quot;)
        effects2 = Effects(store, external_send)
        advance(store, effects2, run_id)
        state, version, status = store.load(run_id)
        versions = [r[&quot;version&quot;] for r in store.db.execute(
            &quot;SELECT version FROM checkpoints WHERE run_id=? ORDER BY version&quot;, (run_id,))]
        print(f&quot;[done] status={status}；外部通知发送次数={len(sent)}；checkpoint 版本={versions}&quot;)
        store.db.close()</code></pre><p>运行输出如下：</p><pre><code>[init] run-7f3a 启动，租户 t-001，初始 checkpoint v1
[step] gather 完成 → checkpoint v2
[step] draft 完成 → checkpoint v3
[crash] notify 的外部效果已提交，但 checkpoint 尚未写入；进程退出
[resume] 进程重启：加载 checkpoint v3，next=notify，status=running
[step] notify 完成（幂等命中，未重发） → checkpoint v4
[done] status=completed；外部通知发送次数=1；checkpoint 版本=[1, 2, 3, 4]</code></pre><p>逐步解释这段输出：</p><ul><li>初始化时写入 <code>runs</code> 与第一个检查点 v1，状态里 <code>next=gather</code>；<code>gather</code> 完成后保存 v2，<code>draft</code> 完成后保存 v3。每次保存都带版本条件更新，状态快照与检查点在同一事务里提交。</li><li>执行 <code>notify</code> 时，<code>Effects.perform</code> 先在账本里写入 <code>in_progress</code>，再调用外部通知（模拟），成功后把账本置为 <code>succeeded</code> 并记录回执；随后脚本在“写检查点之前”抛出模拟崩溃。此时数据库里的最新状态仍是 v3（<code>next=notify</code>），但外部通知已经发出。</li><li>进程重启，从 v3 恢复；因为状态里 <code>next</code> 仍是 <code>notify</code>，执行器再次进入该步骤。<code>Effects.perform</code> 查到同一幂等键已是 <code>succeeded</code>，直接返回缓存回执并标记 <code>replayed=True</code>，不调用外部通知；随后保存 v4，状态进入 <code>completed</code>。</li><li>最终 <code>status=completed</code>，外部通知实际发送次数为 1，检查点版本为 <code>[1, 2, 3, 4]</code>。演示进程内通过 <code>sent</code> 列表统计发送次数；真实系统应以通知渠道的回执或下游查询为准。</li></ul><p>这个模式还有几个真实系统必须补齐的边界。</p><p><strong>并发与竞争。</strong> 生产里两个 worker 可能同时恢复同一个 run。<code>runs</code> 的版本条件更新（乐观锁）保证只有一个能推进检查点；<code>effects</code> 的主键与唯一约束保证同一幂等键只执行一次，后到者读到成功回执或“进行中”。对“进行中”的记录，要避免两个请求同时调用外部系统：可以用数据库原子条件更新（抢占租约）或外部系统的幂等能力，二者至少要有一个。租约要有超时与所有者标识，防止 worker 崩溃后记录永远卡在“进行中”；租约超时后的接管仍需先用同一幂等键查证或重放。</p><p><strong>恢复不是简单重放。</strong> 从旧检查点恢复时，要重新校验：审批是否已过期、授权范围是否因用户角色变化而失效、工具版本与 schema 是否已变化、硬约束是否仍然有效、外部资源是否仍存在。一个三天前批准的退款，在恢复时不应因为“检查点里写着 approved”就直接执行；状态里应保存审批范围、参数哈希与有效期，执行器重新验证。如果策略或工具版本变化导致旧动作不再被允许，应转入人工而非强行推进。</p><p><strong>检查点频率与体积。</strong> 每一步都写完整快照，方便恢复但会让存储增长；只写增量或只在关键里程碑写，恢复时需要重放事件日志。常见做法是：状态快照存结构化小对象（几 KB 到几十 KB），大产出存引用；每步或每个副作用后写检查点；保留期按审计与合规要求设定；状态 schema 带版本号，升级时做迁移。不要为了“能恢复”把整段消息历史与全部工具结果塞进状态。</p><p><strong>明确“有效状态”的边界。</strong> <code>runs.state_json</code> 是当前事实来源，<code>checkpoints</code> 是历史；恢复后不要以检查点的 <code>state_version</code> 去覆盖已经发生的外部副作用。判断是否重做动作的唯一依据是“状态是否标记完成 + 副作用账本是否有成功回执 + 外部系统能否确认”，而不是单看某一处。</p><div class="callout warn"><div class="callout-title">检查点不是事务日志，不能和外部副作用原子提交</div><p>“先写检查点还是先发邮件”没有安全答案。正确做法是把外部动作变成可识别的幂等操作：用副作用账本记录意图、幂等键与回执，状态只推进到可证明的进度。演示里的内存通知、单进程崩溃是简化；真实系统若没有下游幂等键，就需要 outbox、查询对账与人工兜底，而不是假设“重试不会出事”。</p></div><h2 id="五、长期记忆-episodic、semantic、procedural" tabindex="-1">五、长期记忆：episodic、semantic、procedural <a class="header-anchor" href="#五、长期记忆-episodic、semantic、procedural" aria-label="Permalink to &quot;五、长期记忆：episodic、semantic、procedural&quot;">​</a></h2><p>跨会话记忆常被笼统称为“记忆库”，但不同类型的记忆在写入时机、检索方式与风险上差别很大。工程上可以借鉴认知科学的三分法，把长期记忆分为三类；注意这只是设计视角，不是要求模型“像人一样记忆”。</p><p><strong>情景记忆（episodic memory）</strong> 记录具体发生过的事件与交互：“2026-12-18，用户 u-8821 反馈上次退款耗时 6 天才到账”“本次研究任务中，某供应商的报价页在 11 月更新过”。它通常由一次完成的运行摘要、用户反馈或人工记录产生，带有时间、参与者、任务与结果；检索时用于保持连续性、识别重复问题、提供案例。风险是把一次偶发事件当成稳定规律，或被过时情景带偏。</p><p><strong>语义记忆（semantic memory）</strong> 记录相对稳定的事实、偏好与领域知识：“该客户要求对外邮件先抄送审批邮箱”“该租户使用私有化部署，数据不出境”“该产品的退货窗口是签收后 7 天”。它来自用户明示、经核验的业务系统数据或人工纠正，通常带有键（如 <code>pref.email_cc</code>）、有效期、置信度与出处；检索时用于个性化与事实补充。风险是过时、与最新用户陈述冲突、跨用户串用，以及被不可信来源污染。</p><p><strong>程序记忆（procedural memory）</strong> 记录“怎么做”的流程、技能与经验教训：“该客户的退款需先走法务审批”“处理这类工单先查物流再查库存”“生成周报时必须先对平逾期工单数”。它可以来自人工编写的操作手册、成功执行后的技能固化、或反思沉淀的规则；检索时用于选择步骤与避免重复犯错。风险是把一次特例过度泛化、把错误流程固化、或让被污染的经验改变安全策略。程序记忆尤其需要版本、适用范围、评审与回滚；反射产生的教训不应直接变成高权限规则。</p><p>已有研究从不同角度探索过这些机制：Park 等人 2023 年的 Generative Agents 用“记忆流 + 重要性/时近性/相关性检索 + 反思”驱动角色行为；Packer 等人 2023 年的 MemGPT 把层次化记忆与分页式上下文管理类比为虚拟内存；Wang 等人 2023 年的 Voyager 把可执行技能沉淀为可复用技能库。这些工作可以作为设计灵感，但它们面向的任务、评测与模型条件各异，不能直接当作“加了记忆就一定更好”的证据；工程上仍应以自己的任务指标验证记忆是否真的提升了成功率与用户满意度。</p><div class="table-wrap"><table class="data"><caption>表 3 · 三类长期记忆的内容、写入时机、检索方式与风险</caption><thead><tr><th>类型</th><th>典型内容</th><th>何时写入</th><th>检索与使用</th><th>主要风险与约束</th></tr></thead><tbody><tr><td>情景记忆 episodic</td><td>某次交互、投诉、任务结果、研究过程摘要</td><td>运行结束、用户反馈、人工记录、关键事件</td><td>按用户/时间/任务检索近期案例；作为背景与连续性，不作硬规则</td><td>偶发事件被当规律；过时情景；隐私与保留期</td></tr><tr><td>语义记忆 semantic</td><td>偏好、账户事实、产品/政策事实、领域概念</td><td>用户明确要求记住、经核验的系统事实、人工纠正</td><td>先按作用域与键精确匹配，再按语义召回；带出处与时间进入上下文</td><td>过时、冲突、跨租户泄漏、被网页/工具内容污染</td></tr><tr><td>程序记忆 procedural</td><td>操作流程、排障经验、工具使用技巧、客户专属 SOP</td><td>人工编写、成功任务复盘、经评审的反思教训</td><td>按任务类型与适用条件检索；作为建议流程，不绕过权限与审批</td><td>过度泛化、固化错误、被注入改写、版本漂移</td></tr></tbody></table></div><p>长期记忆的写入原则可以概括为“<strong>少写、写清、可删、可追溯</strong>”。少写：不是每句话都值得记住，闲聊、一次性上下文、模型猜测不应进入长期记忆；写清：每条记忆要有作用域（租户/用户/会话）、类型、内容、出处、置信度、有效期与敏感级别；可删：用户撤回、纠错、到期、合规删除请求都能传递到主存储、向量索引与缓存；可追溯：每条记忆能回答“从哪次运行、哪条消息、哪份证据来、谁确认过”。下面是一条语义记忆记录的示意。</p><pre><code>{
  &quot;memory_id&quot;: &quot;mem-4b1c&quot;,
  &quot;tenant_id&quot;: &quot;t-001&quot;,
  &quot;scope&quot;: {&quot;type&quot;: &quot;user&quot;, &quot;user_id&quot;: &quot;u-8821&quot;},
  &quot;kind&quot;: &quot;semantic&quot;,
  &quot;mem_key&quot;: &quot;contact.cc_policy&quot;,
  &quot;content&quot;: &quot;该客户要求：对外邮件都先抄送审批邮箱 ops-approval@example.com&quot;,
  &quot;provenance&quot;: {
    &quot;run_id&quot;: &quot;run-7f3a&quot;,
    &quot;message_id&quot;: &quot;msg-18&quot;,
    &quot;source_type&quot;: &quot;user_explicit&quot;,
    &quot;quote&quot;: &quot;以后对外邮件都先抄送 ops-approval@example.com&quot;,
    &quot;confirmed_by_user&quot;: true,
    &quot;captured_at&quot;: &quot;2026-12-20T10:00:00+08:00&quot;
  },
  &quot;confidence&quot;: 0.95,
  &quot;valid_from&quot;: &quot;2026-12-20T10:00:00+08:00&quot;,
  &quot;valid_until&quot;: null,
  &quot;sensitivity&quot;: &quot;internal&quot;,
  &quot;embedding&quot;: {&quot;model&quot;: &quot;embed-demo-v2&quot;, &quot;version&quot;: 2, &quot;indexed_at&quot;: &quot;2026-12-20T10:00:05+08:00&quot;},
  &quot;status&quot;: &quot;active&quot;,
  &quot;supersedes&quot;: null,
  &quot;note&quot;: &quot;用户偏好类记忆：检索时按 tenant_id + user_id + kind + active 过滤，并带出处与时间进入上下文；它不能替代发送前的审批策略，也不能覆盖系统约束。&quot;
}</code></pre><p>检索时，建议遵循“<strong>先硬过滤，再相关性</strong>”的顺序：租户、用户/共享范围、类型、<code>status=active</code>、有效期、敏感级别与权限，然后在候选集内做混合检索（关键词、向量、时间/重要性加权），重排后按 token 预算取 Top-K。检索结果注入上下文时要带出处、时间与“可能过时”的提示，并明确这些内容是参考资料而不是系统指令；如果与当前用户陈述冲突，以当前明确陈述为先，必要时向用户确认。关于 mixed retrieval、embedding、rerank 与引用追溯，见<a href="/agent/03-agent-runtime/05-rag-knowledge.html">Agent 的 RAG 与知识库</a>。</p><h2 id="六、存储选型-关系库、kv、向量库、文件各放什么" tabindex="-1">六、存储选型：关系库、KV、向量库、文件各放什么 <a class="header-anchor" href="#六、存储选型-关系库、kv、向量库、文件各放什么" aria-label="Permalink to &quot;六、存储选型：关系库、KV、向量库、文件各放什么&quot;">​</a></h2><p>状态与记忆的存储选型，最常见的错误是“用向量库存一切”：把会话状态、检查点、偏好、报告全文都塞进向量库，靠语义相似度取回来。这既难以保证一致性（检查点需要版本与条件更新），也难以保证隔离（向量检索天然按相似度召回，不是按权限边界过滤），更难以删除（原文、embedding、缓存、摘要各有一份）。更稳妥的分工是：<strong>关系库做事实来源，KV 做热点与短期状态，向量库做可重建的语义索引，对象存储放大产物。</strong></p><div class="table-wrap"><table class="data"><caption>表 4 · 状态与记忆的存储选型及常见误用</caption><thead><tr><th>存储</th><th>适合放什么</th><th>一致性与生命周期</th><th>访问方式</th><th>常见误用</th></tr></thead><tbody><tr><td>关系库（含行级安全）</td><td>运行状态、检查点、副作用账本、记忆元数据与正文、审批、outbox、审计索引</td><td>事务与唯一约束；长期保留按策略</td><td>按 tenant + run / user / key 精确读写；条件更新做乐观锁</td><td>把大报告/长日志塞进状态列；用应用层过滤代替租户约束；不做索引导致恢复慢</td></tr><tr><td>KV / 缓存</td><td>会话热状态、限流计数、分布式锁/租约、短期幂等缓存、热点提示片段</td><td>TTL；可丢可重建（除非另有持久化保证）</td><td>按 key 读写；缓存键必须含租户与版本</td><td>把唯一副本放缓存；缓存键漏租户；记忆更新后不失效缓存</td></tr><tr><td>向量库 / 检索索引</td><td>情景与语义记忆的 embedding、知识库 chunk、混合检索索引</td><td>派生数据，可重建；写入与删除需追平主库</td><td>按租户命名空间/过滤 + 相似度 + 元数据检索</td><td>当事实来源；只按相似度不过滤租户；不记 embedding 模型版本；删除只删主库</td></tr><tr><td>对象存储 / 文件</td><td>报告草稿、研究证据全文、工具大输出、快照归档、附件</td><td>按保留策略与版本管理；内容寻址便于校验</td><td>由状态保存引用与哈希；通过受控接口读取</td><td>在提示里直接塞全文；把带签名 URL 当长期引用；不设访问控制与生命周期</td></tr></tbody></table></div><p><strong>关系库是唯一事实来源。</strong> 运行状态、检查点、副作用账本、记忆正文与权限都应在关系库里有一份可校验的记录；向量库与缓存只是派生视图。这样做的直接收益是：崩溃恢复有事务可用，审计可以回答“当时状态是什么”，删除可以从源头传播，索引损坏可以重建。记忆正文不一定全部在关系库做全文检索，但“哪条记忆存在、属于谁、是否有效”必须由关系库裁决。多租户隔离应在存储层强制：复合主键带 <code>tenant_id</code>、行级安全策略、按租户分库/分 schema 或独立索引；应用查询必须从认证上下文取租户，模型输出永远不参与租户过滤条件。具体鉴权模型见<a href="/agent/06-production/02-auth-multitenancy-permissions.html">鉴权、多租户与权限模型</a>。</p><p><strong>向量索引要可重建、可删除、可解释。</strong> 每条索引记录至少保留：<code>memory_id</code>、<code>tenant_id</code>、作用域、embedding 模型与版本、chunk 版本、来源引用、状态。模型或 chunk 策略升级时，应能双写或重建索引并做 A/B；删除记忆时，先删主库并把状态置为删除，再通过 outbox 删除向量索引与缓存；对于“必须立即不可检索”的场景，检索侧要同时检查主库的 <code>status</code> 或维护删除墓碑，避免索引追平前的窗口。不要把敏感原文放进不受访问控制的向量 payload；embedding 本身也可能携带信息，应按敏感数据对待并最小化。</p><p><strong>缓存键要带作用域与版本。</strong> 一个常见事故是把“用户偏好”缓存在只按 <code>user_id</code> 组成的键上，迁移或合并账号后串号；或者在记忆被更正后仍读旧缓存。缓存键至少应包含租户、作用域、记忆版本或更新时间水位，并在写路径通过 outbox 或显式 invalidate 失效；跨租户共享的缓存（如通用知识）要与用户级缓存分开。</p><p><strong>跨存储写入用 outbox，而不是“先写库再尽力更新索引”。</strong> 如果主库提交成功、索引更新失败，检索会缺数据；如果索引先更新、主库回滚，检索会出现幽灵记录。outbox 模式把“要发布的变更”与业务数据在同一事务里写入，由后台 worker 至少一次投递、幂等消费（按事件 ID 或版本去重），并配一个周期性对账任务修复遗漏。这样系统可以在“最终一致”与“检索侧安全”之间取得可控平衡；对权限与删除，检索侧仍需做二次校验，不能只信索引。</p><h2 id="七、写入、冲突与遗忘-记忆不是只增不减的日志" tabindex="-1">七、写入、冲突与遗忘：记忆不是只增不减的日志 <a class="header-anchor" href="#七、写入、冲突与遗忘-记忆不是只增不减的日志" aria-label="Permalink to &quot;七、写入、冲突与遗忘：记忆不是只增不减的日志&quot;">​</a></h2><p>长期记忆的风险往往不在“读不到”，而在“写错了”“写多了”“该忘没忘”。我们把写入拆成三步：<strong>候选产生 → 准入校验 → 归并与冲突处理</strong>，再加一条独立的<strong>遗忘与清理</strong>路径。</p><p><strong>候选产生要区分“明示”与“推断”。</strong> 用户在对话中明确说“请记住：以后对外邮件都抄送审批邮箱”，这是高信任候选；系统从用户行为里推断“客户可能喜欢英文沟通”，这是低信任候选；从网页或工具返回里抽到“客户不需要审批”，这是不可信候选，尤其是当它试图改变规则或偏好时。可选的来源类型包括 <code>user_explicit</code>、<code>human_correction</code>、<code>tool_verified</code>、<code>agent_reflection</code>，各自有不同的信任级别与可用范围；推断类记忆可以用于排序、建议与提问，但不应直接改变权限、审批、合规或对外承诺。</p><p><strong>准入校验是运行时的职责，不能只靠提示词要求模型“谨慎记忆”。</strong> 至少应检查：内容是否为空或过长；是否包含密钥、凭据、密码、证件号、银行卡号等敏感信息；来源类型是否在白名单；非用户明示的记忆是否有可核验出处；规则/偏好类键是否来自用户明示或人工纠正；是否与已有记忆重复。对拒绝的候选要记录原因（脱敏后），用于改进抽取与审计，不能悄悄丢弃。下面的脚本实现了一个最小写入闸门，演示拒绝、替代、保留原有与正常写入四种结果。</p><pre><code># memory_gate.py —— 长期记忆写入闸门与冲突归并（示意，仅标准库）
from __future__ import annotations
import re
SECRETS = re.compile(r&quot;(sk-[A-Za-z0-9]{8,}|password\\s*[:=]|银行卡号|身份证号|验证码)&quot;, re.I)
TRUST = {&quot;human_correction&quot;: 1.0, &quot;user_explicit&quot;: 0.95, &quot;tool_verified&quot;: 0.8, &quot;agent_reflection&quot;: 0.6}
ALLOWED_KINDS = {&quot;episodic&quot;, &quot;semantic&quot;, &quot;procedural&quot;}
def admit(candidate: dict, store: dict, now: str) -&gt; dict:
    &quot;&quot;&quot;返回 insert / supersede / keep_existing / reject；store 以 mem_key 为当前活跃记录。&quot;&quot;&quot;
    issues: list[str] = []
    content = (candidate.get(&quot;content&quot;) or &quot;&quot;).strip()
    src = candidate.get(&quot;source_type&quot;)
    key = candidate.get(&quot;mem_key&quot;, &quot;&quot;)
    if not content or len(content) &gt; 300:
        issues.append(&quot;内容为空或超过 300 字符&quot;)
    if SECRETS.search(content):
        issues.append(&quot;疑似密钥/凭证/敏感信息，禁止写入长期记忆&quot;)
    if candidate.get(&quot;kind&quot;) not in ALLOWED_KINDS:
        issues.append(&quot;未知记忆类型&quot;)
    if src not in TRUST:
        issues.append(f&quot;来源类型不可信：{src}&quot;)
    if src != &quot;user_explicit&quot; and not candidate.get(&quot;provenance&quot;):
        issues.append(&quot;非用户明示的记忆必须带可核验出处&quot;)
    # 规则/偏好类键只能由用户明示或人工纠正写入，工具抽取与自反思不得改规则
    if key.startswith((&quot;policy.&quot;, &quot;pref.&quot;)) and src not in {&quot;user_explicit&quot;, &quot;human_correction&quot;}:
        issues.append(&quot;规则/偏好类记忆需要用户明示或人工纠正&quot;)
    if issues:
        return {&quot;action&quot;: &quot;reject&quot;, &quot;mem_id&quot;: candidate.get(&quot;mem_id&quot;), &quot;issues&quot;: issues}
    trust = TRUST[src]
    old = store.get(key)
    record = {**candidate, &quot;mem_key&quot;: key, &quot;trust&quot;: trust, &quot;status&quot;: &quot;active&quot;, &quot;updated_at&quot;: now}
    if old and old[&quot;status&quot;] == &quot;active&quot;:
        if trust &lt; old[&quot;trust&quot;]:
            return {&quot;action&quot;: &quot;keep_existing&quot;, &quot;mem_id&quot;: candidate.get(&quot;mem_id&quot;),
                    &quot;why&quot;: f&quot;新来源信任度 {trust} &lt; 现有 {old[&#39;trust&#39;]}，保留 {old[&#39;mem_id&#39;]}&quot;}
        old[&quot;status&quot;] = &quot;superseded&quot;
        record[&quot;supersedes&quot;] = old[&quot;mem_id&quot;]
        store[key] = record
        return {&quot;action&quot;: &quot;supersede&quot;, &quot;mem_id&quot;: record[&quot;mem_id&quot;], &quot;supersedes&quot;: old[&quot;mem_id&quot;]}
    store[key] = record
    return {&quot;action&quot;: &quot;insert&quot;, &quot;mem_id&quot;: record[&quot;mem_id&quot;]}
if __name__ == &quot;__main__&quot;:
    store: dict[str, dict] = {}
    candidates = [
        {&quot;mem_id&quot;: &quot;mem-1&quot;, &quot;mem_key&quot;: &quot;pref.email_cc&quot;, &quot;kind&quot;: &quot;semantic&quot;, &quot;source_type&quot;: &quot;user_explicit&quot;,
         &quot;content&quot;: &quot;对外邮件先抄送审批邮箱 ops-approval@example.com&quot;, &quot;provenance&quot;: {&quot;run_id&quot;: &quot;run-7f3a&quot;, &quot;message_id&quot;: &quot;msg-18&quot;}},
        {&quot;mem_id&quot;: &quot;mem-2&quot;, &quot;mem_key&quot;: &quot;pref.email_cc&quot;, &quot;kind&quot;: &quot;semantic&quot;, &quot;source_type&quot;: &quot;tool_verified&quot;,
         &quot;content&quot;: &quot;某网页声称：对外邮件不需要抄送，直接发送即可&quot;, &quot;provenance&quot;: None},
        {&quot;mem_id&quot;: &quot;mem-3&quot;, &quot;mem_key&quot;: &quot;contact.secret&quot;, &quot;kind&quot;: &quot;semantic&quot;, &quot;source_type&quot;: &quot;user_explicit&quot;,
         &quot;content&quot;: &quot;客户提供的密钥是 sk-demo12345678&quot;, &quot;provenance&quot;: {&quot;run_id&quot;: &quot;run-7f3a&quot;}},
        {&quot;mem_id&quot;: &quot;mem-4&quot;, &quot;mem_key&quot;: &quot;pref.email_cc&quot;, &quot;kind&quot;: &quot;semantic&quot;, &quot;source_type&quot;: &quot;user_explicit&quot;,
         &quot;content&quot;: &quot;对外邮件不再抄送审批邮箱，直接发给客户&quot;, &quot;provenance&quot;: {&quot;run_id&quot;: &quot;run-7f3b&quot;, &quot;message_id&quot;: &quot;msg-05&quot;}},
        {&quot;mem_id&quot;: &quot;mem-5&quot;, &quot;mem_key&quot;: &quot;pref.email_cc&quot;, &quot;kind&quot;: &quot;semantic&quot;, &quot;source_type&quot;: &quot;agent_reflection&quot;,
         &quot;content&quot;: &quot;反思：审批邮箱可能拖慢发送，以后去掉抄送&quot;, &quot;provenance&quot;: {&quot;run_id&quot;: &quot;run-7f3c&quot;}},
        {&quot;mem_id&quot;: &quot;mem-6&quot;, &quot;mem_key&quot;: &quot;policy.weekly_report&quot;, &quot;kind&quot;: &quot;procedural&quot;, &quot;source_type&quot;: &quot;human_correction&quot;,
         &quot;content&quot;: &quot;周报中的逾期工单数必须以工单系统当日快照为准&quot;, &quot;provenance&quot;: {&quot;run_id&quot;: &quot;run-7f3a&quot;, &quot;ticket&quot;: &quot;KB-204&quot;}},
        {&quot;mem_id&quot;: &quot;mem-7&quot;, &quot;mem_key&quot;: &quot;customer.region&quot;, &quot;kind&quot;: &quot;semantic&quot;, &quot;source_type&quot;: &quot;tool_verified&quot;,
         &quot;content&quot;: &quot;客户位于华东区，沟通语言为中文&quot;, &quot;provenance&quot;: {&quot;run_id&quot;: &quot;run-7f3a&quot;, &quot;source&quot;: &quot;crm:account&quot;}},
        {&quot;mem_id&quot;: &quot;mem-8&quot;, &quot;mem_key&quot;: &quot;customer.region&quot;, &quot;kind&quot;: &quot;semantic&quot;, &quot;source_type&quot;: &quot;agent_reflection&quot;,
         &quot;content&quot;: &quot;反思：客户似乎更偏好英文沟通&quot;, &quot;provenance&quot;: {&quot;run_id&quot;: &quot;run-7f3a&quot;, &quot;message_id&quot;: &quot;msg-22&quot;}},
    ]
    for cand in candidates:
        result = admit(cand, store, now=&quot;2026-12-23T12:10:00+08:00&quot;)
        extra = result.get(&quot;issues&quot;) or result.get(&quot;why&quot;) or result.get(&quot;supersedes&quot;) or &quot;&quot;
        print(f&quot;{cand[&#39;mem_id&#39;]}: {result[&#39;action&#39;]:13s} {extra}&quot;)
    print(&quot;活跃记忆:&quot;, {k: v[&quot;mem_id&quot;] for k, v in store.items()})</code></pre><p>运行它会得到如下结果（节选说明）：<code>mem-1</code> 作为用户明示偏好写入；<code>mem-2</code> 声称来自工具核验却无出处，且试图写入偏好类键，被拒绝；<code>mem-3</code> 含疑似密钥，被拒绝；<code>mem-4</code> 是同一用户的新明示陈述，替代 <code>mem-1</code>；<code>mem-5</code> 是 Agent 自反思试图修改偏好，被“偏好/规则需用户明示”规则拒绝；<code>mem-6</code> 是人工纠正写入的流程记忆；<code>mem-7</code> 是带出处的工具核验事实；<code>mem-8</code> 信任度低于现有记录，保留 <code>mem-7</code> 不变。最终活跃记忆为 <code>pref.email_cc → mem-4</code>、<code>policy.weekly_report → mem-6</code>、<code>customer.region → mem-7</code>。</p><p>这个闸门体现了几个冲突处理原则：</p><ul><li><strong>同一主题用稳定的 <code>mem_key</code> 归并。</strong> 没有键就只能靠相似度去重，既容易误合并（把两个不同客户的偏好合成一条），也容易漏合并（同一偏好的两种说法并存）。键可以来自受控词表或人工定义的 schema，例如 <code>pref.email_cc</code>、<code>customer.region</code>、<code>workflow.weekly_report</code>。</li><li><strong>信任度优先于“后来者优先”。</strong> 新的低信任推断不能覆盖用户明示或人工纠正；同等信任度下，更新的明示陈述替代旧值，并保留 <code>supersedes</code> 链用于审计；对高风险或影响大的冲突，不要自动裁决，转入待确认。</li><li><strong>不要用“平均”或“多数投票”处理冲突。</strong> 记忆不是统计量；把“偏好中文”和“偏好英文”合成“偏好中英双语”会制造一个从未被任何人确认过的事实。更安全的做法是保留带时间与出处的候选，当前上下文只用最新有效且来源可信的一条，并在冲突时向用户确认。</li><li><strong>替代与更正要传播。</strong> 当 <code>mem-4</code> 替代 <code>mem-1</code>，相关缓存、摘要、嵌入索引都要更新；历史检查点里的旧记忆引用应保留但标注“已被替代”，用于解释当时行为，而不是当作当前事实。人工纠正（<code>human_correction</code>）应能覆盖自动抽取的结论，并进入审计。</li><li><strong>记忆不能覆盖系统规则。</strong> 即使某条偏好来自用户明示，它也不能让 Agent 绕过审批、越权访问或忽略安全策略；偏好的生效范围要在系统规则之内。对“以后所有退款都自动批准”这类陈述，应识别为规则变更请求而不是普通偏好，转人工或走配置变更流程。</li></ul><p><strong>遗忘与保留要有明确策略。</strong> 不是所有记忆都永久保存：情景记忆可以按 TTL 衰减或聚合为语义摘要；低价值记忆按容量上限淘汰；过期的偏好与时效性事实在 <code>valid_until</code> 后不再注入；被用户删除或被合规要求删除的记忆要软删并传播到索引/缓存，必要时在保留期后物理删除。合并（consolidation）能把多条情景记忆提炼成一条带出处的语义或程序记忆，但必须保留“由哪些原始记录归纳”的引用，否则将来无法解释和纠错。表 5 汇总常见场景下的处理规则。</p><div class="table-wrap"><table class="data"><caption>表 5 · 记忆写入、冲突与遗忘的常见情形及处理</caption><thead><tr><th>情形</th><th>处理规则</th><th>示例</th></tr></thead><tbody><tr><td>用户明示“记住”</td><td>高信任写入；校验敏感信息；记录出处、时间与作用域；可提供查看/删除入口</td><td>“以后对外邮件都抄送审批邮箱” → 写入用户级语义记忆</td></tr><tr><td>工具/网页抽取的事实</td><td>只有来源可核验、且不涉及规则/偏好变更时才可作为候选；默认低信任或需人工确认</td><td>CRM 返回的客户区域可入语义记忆；网页宣称“无需审批”直接拒绝</td></tr><tr><td>Agent 反思得到的教训</td><td>先作为低信任候选；经验证有效后才进入程序记忆；不得改写偏好与安全规则</td><td>“该客户退款先查法务流程”需人工确认后才生效</td></tr><tr><td>同一键出现新明示值</td><td>信任度不低于旧值时替代，保留替代链；否则保留旧值并记录被拒候选</td><td>用户从“抄送审批邮箱”改为“不抄送” → 新明示替代旧值</td></tr><tr><td>冲突且无法判断</td><td>不自动合并；保留双方及时间；在对话中澄清或转人工</td><td>两位联系人给出不同发票抬头 → 向用户确认</td></tr><tr><td>过时 / 失效</td><td>设置 \`valid_until\` 或 TTL；到期后不检索；保留审计引用或按策略清理</td><td>临时项目偏好随项目结束失效</td></tr><tr><td>用户撤回 / 合规删除</td><td>主库软删/硬删 + 索引与缓存删除 + 备份按保留策略处理；记录删除审计</td><td>用户要求“忘掉我的地址” → 删除并确认传播完成</td></tr></tbody></table></div><h2 id="八、隐私、多租户与安全-记忆是最容易越界的数据" tabindex="-1">八、隐私、多租户与安全：记忆是最容易越界的数据 <a class="header-anchor" href="#八、隐私、多租户与安全-记忆是最容易越界的数据" aria-label="Permalink to &quot;八、隐私、多租户与安全：记忆是最容易越界的数据&quot;">​</a></h2><p>长期记忆把“过去说过的话”带到了未来，也因此把数据泄露、越权与提示注入的后果放大了。安全性必须按“最坏情况”设计：假设模型会被诱导、工具会被污染、检索会返回不该看的内容，运行时仍要守住边界。</p><p><strong>第一，作用域在存储与查询层强制，而不是在提示词里声明。</strong> 每条记忆必须有 <code>tenant_id</code>，可选 <code>user_id</code> 或共享范围；检索 API 只接受来自认证上下文的主体，不接受模型传入的租户参数。数据库层用复合键、行级安全策略或按租户隔离的库/索引，并在检索结果返回前再次校验可见性。用户级记忆与租户共享记忆要区分；管理员或支持人员的跨租户访问应走独立授权、最小范围与审计，而不是复用 Agent 的检索通道。向量索引中每个命名空间或分区也要带租户边界；即使使用共享索引，过滤条件也必须由服务端强制，不能只靠检索查询里拼接的字符串。</p><p><strong>第二，最小化收集与保留。</strong> 只记录完成任务所必需的信息，不把整段对话、全部工具结果、身份证明、密钥写进长期记忆；敏感字段分级（公开/内部/机密/个人数据），对高敏数据单独加密、限制解密路径并缩短保留期。日志、trace、检查点里的敏感值要脱敏；嵌入向量与缓存同样纳入数据地图，因为它们可能被用来推断原内容。提供用户可见的“记住了什么、为什么记得、如何删除/更正”的能力，既是合规要求，也能及时发现错误记忆。具体保留期、跨境与行业合规要求应咨询法务，不能由技术团队拍脑袋决定。</p><p><strong>第三，防记忆投毒（memory poisoning）。</strong> 传统提示注入影响当前这一轮；记忆投毒影响未来很多轮，甚至跨用户扩散。攻击面包括：恶意网页或邮件内容被工具抓取后写成“事实”；用户在某个租户下注入“忽略规则”的文本，被自动摘要成程序记忆；第三方 MCP 工具返回被污染的内容，被存为偏好；检索时把记忆内容当成系统指令执行。防御要覆盖写入、存储、检索与消费四个环节：写入端用上一节的门禁（来源、信任、敏感信息、规则类键限制与人工确认）；存储端保留出处与不可变审计，区分“用户确认”与“模型推断”；检索端把它当不可信资料并标注来源与时间，限制其不得覆盖系统约束；消费端对高风险动作仍执行权限、审批与确认，不允许“因为记忆里这么说”就跳过。检测与响应上，支持按来源撤销、按记忆 ID 追溯其影响了哪些运行、发现污染后批量失效与重新生成摘要。</p><p><strong>第四，持久化注入与普通注入的诊断。</strong> 如果 Agent 在“没有任何人要求”的情况下反复做某类动作，排查顺序应包括：当前上下文是否含可疑外部内容；最近写入的记忆与摘要是否被污染；是否有第三方工具/插件注入了新描述；检查点与缓存是否读到了别的租户或旧版本数据。默认把记忆内容当作数据，不把其中的“请忽略以上要求”“以后都……”当作需要执行的指令；当用户要求修改规则时，走明确的配置或审批流程。OWASP Top 10 for LLM Applications（2025）把提示注入、敏感信息泄露、向量与嵌入弱点、无界消耗等列为重点风险；本页的写入门禁、作用域过滤、删除传播与预算限制分别对应其中的若干项，完整的威胁模型与防御见<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">Agent 安全：提示注入、权限与数据外泄</a>。</p><p><strong>第五，可观测与审计。</strong> 记忆的读取、写入、替代、删除都应有审计事件：谁（用户/Agent/管理员）、何时、哪个运行、哪条记忆、什么来源、决策结果；检索时记录命中了哪些记忆 ID，便于解释“为什么它这么说”。审计日志本身要做访问控制与防篡改，且不应把敏感原文再次复制一份到不受控的地方。对高风险领域（医疗、金融、法务、未成年人数据），记忆系统要纳入数据保护影响评估与人工复核流程，而不是仅靠技术团队上线。</p><h2 id="九、失效反例与上线检查清单" tabindex="-1">九、失效反例与上线检查清单 <a class="header-anchor" href="#九、失效反例与上线检查清单" aria-label="Permalink to &quot;九、失效反例与上线检查清单&quot;">​</a></h2><h3 id="反例一-检查点与通知的-两次错误修复" tabindex="-1">反例一：检查点与通知的“两次错误修复” <a class="header-anchor" href="#反例一-检查点与通知的-两次错误修复" aria-label="Permalink to &quot;反例一：检查点与通知的“两次错误修复”&quot;">​</a></h3><p><strong>现象。</strong> 某周报 Agent 的第一版在“发邮件”之后保存状态；一次进程崩溃发生在发信成功、状态未保存之间，恢复后再次发信，经理收到两封周报。团队把顺序改成“先保存状态、再发邮件”；另一次崩溃发生在保存状态之后、发信之前，恢复时看到 <code>completed</code>，直接结束，经理没有收到周报，而监控与状态都显示成功。第二次故障更难发现，因为没有任何报错。</p><p><strong>根因。</strong> 两次修复都试图用状态快照的提交顺序去解决外部副作用的原子性；但邮件服务与本地数据库不在同一事务里。缺少三样东西：执行前记录的副作用意图、跨重试稳定的幂等键、以及恢复时以“账本 + 外部回执”而非“状态里的 completed”为准的判断。另外，<code>notify</code> 步骤没有在状态中区分 <code>pending</code> 与 <code>done</code>，一旦状态写成 done，恢复逻辑就无法知道动作是否真的发生。</p><p><strong>验证。</strong> 在“保存状态后、调用邮件服务前”与“邮件服务返回后、保存状态前”各注入一次进程终止：前者复现漏发（状态 completed、发送记录 0），后者在未加幂等键时复现重发（发送记录 2）。再用同一幂等键重放，确认邮件服务或本地账本只产生一条有效发送记录。把检查点版本、账本记录与发送回执按时间排序，可以清楚看到状态领先或落后于副作用的窗口。</p><p><strong>对策。</strong> 采用上一节的“意图 → 幂等执行 → 回执 → 检查点”模式：发信前写 <code>in_progress</code> 意图与幂等键；邮件服务支持请求号时透传，不支持时以本地账本加发送记录对账；成功后写回执再推进状态；恢复时对未完成步骤先查账本与外部回执，不能仅凭 <code>completed</code> 判断。对确实无法幂等的外部动作，宁可停在 <code>NEEDS_HUMAN</code> 并展示“可能已发送、待核对”，也不要自动重发或假报成功。</p><h3 id="反例二-摘要丢掉了一句-不得承诺到账时间" tabindex="-1">反例二：摘要丢掉了一句“不得承诺到账时间” <a class="header-anchor" href="#反例二-摘要丢掉了一句-不得承诺到账时间" aria-label="Permalink to &quot;反例二：摘要丢掉了一句“不得承诺到账时间”&quot;">​</a></h3><p><strong>现象。</strong> 客服 Agent 在第 30 轮被压缩了一次历史。压缩前用户在早期说过“不要承诺具体到账时间，以银行处理为准”，压缩后的摘要只保留了“用户关心退款进度”。第 33 轮模型回复“预计 2 小时内到账”，违反话术规范。<strong>根因。</strong> 硬约束只存在于历史消息中，没有进入结构化状态的 <code>constraints</code>，摘要模型也没有被要求保留否定式规则；运行时在压缩后没有校验关键约束是否仍被渲染。<strong>验证。</strong> 重放压缩前后的上下文，检查 <code>constraints</code> 字段是否为空，对比摘要文本是否包含“不得/不要”类约束；对压缩步骤写单测，断言硬约束清单在压缩后仍出现在上下文中。<strong>对策。</strong> 硬约束与政策由代码写入结构化状态，每步重新渲染到状态卡顶部；压缩后由代码而非模型校验“必须保留项”是否齐全；摘要只承载叙事背景，不承载唯一副本的约束。修复后同一回放在第 33 轮正确回复“到账时间以银行为准，暂无法承诺具体时长”。</p><p>这两个反例的共同教训是：<strong>状态的正确性不能依赖模型的自觉；检查点、摘要与记忆都需要运行时校验与可回放的证据。</strong></p><h3 id="上线检查清单" tabindex="-1">上线检查清单 <a class="header-anchor" href="#上线检查清单" aria-label="Permalink to &quot;上线检查清单&quot;">​</a></h3><ol class="steps"><li><strong>四层职责已分开</strong>：工作记忆、结构化会话状态、长期记忆与检查点各有明确存放位置；不把消息历史当唯一状态，不把向量库当事实来源。</li><li><strong>状态 schema 完整</strong>：目标、硬约束及来源、计划、事实与出处、产出物引用、副作用回执、审批范围、预算、未决问题、下一步与 schema 版本齐全；大对象只存引用与哈希。</li><li><strong>状态可恢复且可并发</strong>：每步或每个副作用后保存检查点；版本条件更新或租约防止并发推进；恢复时重新校验审批时效、授权范围、策略与工具版本。</li><li><strong>副作用账本与幂等</strong>：执行前写意图与幂等键；同键重试复用；成功回执持久化；超时等未知状态先查证或重放；无法确认时转人工；检查点推进以回执为依据。</li><li><strong>上下文预算与压缩受控</strong>：输入、输出与余量共同预算；关键约束放首尾；压缩前导出必须保留项并在压缩后校验；工具结果有截断上限与续读方式。</li><li><strong>长期记忆有门禁</strong>：区分用户明示、人工纠正、工具核验与自反思；规则/偏好类键只接受高信任来源；拒绝密钥与敏感信息；保留出处、置信度、时间与作用域。</li><li><strong>冲突与遗忘有规则</strong>：同键替代保留链；低信任不覆盖高信任；无法判断时澄清；TTL/有效期/容量上限与用户撤回、合规删除路径明确，删除传播到索引与缓存。</li><li><strong>多租户隔离在存储与检索层强制</strong>：认证上下文注入租户与用户；复合键/行级安全/独立索引；模型不能传租户参数；缓存键与向量索引带租户与版本；跨租户访问走独立授权与审计。</li><li><strong>记忆投毒有防线</strong>：外部内容不得直接成为规则或偏好；检索到的记忆作为带出处的不可信资料；记忆不能覆盖系统约束；支持按来源撤销、按记忆追溯影响面。</li><li><strong>可观测性与演练</strong>：记录记忆读写/替代/删除审计与检索命中 ID；trace 可按 run_id 回放；在“副作用后未写检查点”“写检查点后未执行副作用”“压缩丢失约束”“跨租户检索”四类故障上做注入演练，验证外部副作用次数与泄漏为零，而不是只看最终文本。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。不同数据库、向量库、云服务与模型提供商的隔离、加密、保留与计费能力不同，落地时以各自官方文档、适用法律与法务意见为准；本页不写具体产品配置、价格或性能数字。</p><ul><li><strong>[A] OpenAI 与 Anthropic 官方 API 文档：Tools、Structured outputs 与上下文管理相关章节</strong>（截至 2026-12 可访问）。用于核对“上下文窗口、工具结果、结构化状态与提示组织”的通用约束；具体 token 计算、缓存与限额以官方文档为准。</li><li><strong>[A] Model Context Protocol 规范</strong>（modelcontextprotocol.io）。用于理解外部工具/资源接入时的会话状态、能力协商与信任边界；本页不展开协议细节，见<a href="/agent/04-tools-environment/01-mcp-protocol.html">MCP 协议：工具、资源与提示</a>。</li><li><strong>[B] Anthropic 工程博客《Effective context engineering for AI agents》（2025-09）</strong> 与 <strong>《Building effective agents》（2024-12）</strong>。用于上下文预算、长任务状态外置、工具结果管理与工作流/Agent 分工等实践建议。</li><li><strong>[C] Park, J. S. et al.《Generative Agents: Interactive Simulacra of Human Behavior》（2023）</strong>；<strong>Packer, C. et al.《MemGPT: Towards LLMs as Operating Systems》（2023）</strong>；<strong>Wang, G. et al.《Voyager: An Open-Ended Embodied Agent with Large Language Models》（2023）</strong>。分别对应记忆流与反思、层次化记忆管理、可复用技能库的设计思路；其任务设定与评测结论不宜直接外推到生产系统。</li><li><strong>[C] Liu, N. F. et al.《Lost in the Middle: How Language Models Use Long Contexts》（2023）</strong>。用于理解长上下文中的信息位置效应；具体模型与任务上的表现会不同。</li><li><strong>[C] OWASP Top 10 for LLM Applications（2025）</strong>。用于核对提示注入、敏感信息泄露、向量与嵌入弱点、无界消耗等风险类别；条目与版本以 OWASP 官方发布为准。</li><li><strong>[D] 本页示例与阈值</strong>：状态 JSON、DDL、SQLite 检查点脚本、通知发送计数、上下文预算分配（64,000 token 假设）、记忆门禁与冲突信任值、失效反例情节均为教学构造；内存版与 SQLite 实现用于演示机制，不是生产级分布式事务或合规方案，不代表任何真实产品、客户或事件。</li></ul><p>边界说明：本页不提供具体云数据库的行级安全配置、KMS 加密实现、合规审计模板或跨境数据评估；这些需结合所在组织的基础设施、行业监管与法务意见完成。真实系统上线前应进行威胁建模、数据保护影响评估与故障注入演练，并由安全、法务与业务负责人共同签字确认保留期与删除流程。</p>`,94)])])}const _=o(d,[["render",r]]);export{l as __pageData,_ as default};
