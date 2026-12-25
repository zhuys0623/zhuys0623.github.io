import{_ as o,o as e,c as n,a6 as u}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"长期记忆与上下文管理：摘要、检索、遗忘与一致性","description":"比较会话摘要、情景记忆、结构化档案与程序记忆，讲清写入冲突、迟到数据、过期、级联删除与跨会话一致性，并用可运行的 SQLite 记忆库 Demo 展示更新、拒收、过期与彻底删除的全过程。","frontmatter":{"title":"长期记忆与上下文管理：摘要、检索、遗忘与一致性","description":"比较会话摘要、情景记忆、结构化档案与程序记忆，讲清写入冲突、迟到数据、过期、级联删除与跨会话一致性，并用可运行的 SQLite 记忆库 Demo 展示更新、拒收、过期与彻底删除的全过程。","outline":[2,3]},"headers":[],"relativePath":"agent/03-agent-runtime/12-memory-architecture.md","filePath":"agent/03-agent-runtime/12-memory-architecture.md","lastUpdated":1798114082000}'),r={name:"agent/03-agent-runtime/12-memory-architecture.md"};function a(d,t,s,i,q,l){return e(),n("div",null,[...t[0]||(t[0]=[u(`<header class="doc-head"><div class="eyebrow">Agent · 03 Agent 运行时 · 长期记忆</div><h1>长期记忆与上下文管理：摘要、检索、遗忘与一致性</h1><p class="doc-lead"> 给 Agent 加上“记住用户”的能力，常常从往上下文里多塞几段历史开始；很快上下文会超预算、旧偏好会压过新回答、用户要求删除数据时摘要里还留着旧地址。记忆不是“存得越多越好”，而是一套有写入规则、有失效机制、有删除证明的数据系统。本文比较四类记忆与三种写入冲突，讨论摘要与检索如何保持一致，并用一个可运行的 SQLite 记忆库 Demo 展示更新、迟到数据拒收、过期与级联删除。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-RUN-12</span><span class="chip">维度：03 · Agent 运行时</span><span class="chip tone-brand">对象：跨会话 Agent / 长期记忆</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>摘要也是缓存</strong>：摘要一旦生成，就要能定位到它引用的原始记忆；原记忆被更新或删除时，摘要必须失效或重建。</li><li><strong>时间要分两种</strong>：事实何时成立（valid_from）与何时被记录（recorded_at）不是一回事；迟到的旧数据不能覆盖更新的更正。</li><li><strong>删除要能证明</strong>：用户要求删除后，活跃记录、摘要、向量索引、缓存与可检索日志都要清掉，只留不含内容的墓碑。</li></ul></div><h2 id="为什么-记住更多-反而更糟-上下文预算与陈旧信息" tabindex="-1">为什么“记住更多”反而更糟：上下文预算与陈旧信息 <a class="header-anchor" href="#为什么-记住更多-反而更糟-上下文预算与陈旧信息" aria-label="Permalink to &quot;为什么“记住更多”反而更糟：上下文预算与陈旧信息&quot;">​</a></h2><p>长期记忆最直观的做法，是把历史对话摘要后拼进系统提示词，或者把全部对话放进向量库按相似度召回。前一种做法很快会遇到上下文预算：每多记一件事，就少留空间给当前任务；摘要越写越长，细节被压缩掉，更新时又不知道旧摘要里哪句过时了。后一种做法的问题更隐蔽：相似度高的旧信息——例如去年常用的收货地址——可能比今年的新地址更像“常用”，于是模型 confidently 地用了过时事实。</p><p>更根本的冲突在于，记忆同时承担两个目标：<strong>保留连续性</strong>（用户不用重复说）与<strong>反映当前真实</strong>（不把旧事实当现状）。这两个目标会拉扯：记得越多，越容易留下过时与相互矛盾的条目；忘得越快，又失去连续性。工程上的解法不是二选一，而是按记忆类型分别设定写入规则、有效期与检索权重，并在用户更新或要求删除时做好级联。上下文只是记忆的“视图”，不是记忆本身；视图可以重建，记忆需要治理。</p><p>还需要区分“模型记错了”和“记忆系统给错了”。如果检索返回的是三个月前的旧地址，模型照着回答并没有错——错在检索与新鲜度控制。把问题归到“模型不够聪明”上，会让团队反复换模型而不修数据层。以下所有设计都围绕一个原则：<strong>让每条进入上下文的记忆都带来源、时间与可信度，让每条离开的记忆都有明确原因。</strong></p><h2 id="四类记忆-各自存什么、什么时候忘" tabindex="-1">四类记忆：各自存什么、什么时候忘 <a class="header-anchor" href="#四类记忆-各自存什么、什么时候忘" aria-label="Permalink to &quot;四类记忆：各自存什么、什么时候忘&quot;">​</a></h2><p>把“记忆”当作一个表，很容易把所有内容混在一起：用户的偏好、昨天的工单、一次成功的工具调用、公司的退货政策。它们的生命周期与检索方式完全不同。至少要分成四类，并分别设定保留与遗忘策略。</p><div class="table-wrap"><table class="data"><caption>表 1 · 四类记忆的职责划分（适用于跨会话的服务型 Agent；表中保留期限为工程起点，需按行业与数据类型调整）</caption><thead><tr><th>类型</th><th>存什么</th><th>写入时机</th><th>检索与注入</th><th>保留与遗忘</th><th>主要风险</th></tr></thead><tbody><tr><td>工作记忆</td><td>当前任务目标、最近几轮对话、工具返回、待办</td><td>每次交互实时更新</td><td>直接放在当前上下文或任务状态中</td><td>任务结束即清理；会话内短期保留</td><td>上下文超预算、无关历史稀释当轮信息</td></tr><tr><td>情景记忆</td><td>事件、处理经过、时间线、结论与证据</td><td>任务结束或有意义事件发生后</td><td>按用户、实体、时间窗检索，作为案例参考</td><td>按类型设 30–180 天 TTL；到期归档或删除</td><td>把旧事件当成现状；日志含敏感数据</td></tr><tr><td>语义档案</td><td>稳定偏好、账户事实、长期约束（如默认目的地、语言）</td><td>用户明说、明确确认或高置信归并</td><td>结构化键值或按主题召回，直接注入</td><td>长期保存；到期复核；提供更正入口</td><td>过时、冲突、未经同意收集、隐私风险</td></tr><tr><td>程序记忆</td><td>成功流程、工具用法、纠正后的规则与示例</td><td>任务成功且人工认可后</td><td>按任务类型检索为 few-shot 或流程步骤</td><td>版本化；被更好流程替代即失效</td><td>把一次偶然成功当通用规则；带偏后续任务</td></tr></tbody></table></div><p>工作记忆属于运行时状态，不必持久化到长期记忆库；情景记忆适合用于“上次类似问题怎么处理”，但不应直接当作事实来源；语义档案是跨会话连续性的核心，也是最需要治理的部分；程序记忆最容易被忽略——一次成功的提示词或工具序列被保存下来反复复用，可能把偶然的偏差放大成系统性错误。四类记忆的边界不必绝对，但每类都要能回答三个问题：谁写入、依据什么可信、什么时候失效。</p><h2 id="写入路径-抽取、归并与冲突" tabindex="-1">写入路径：抽取、归并与冲突 <a class="header-anchor" href="#写入路径-抽取、归并与冲突" aria-label="Permalink to &quot;写入路径：抽取、归并与冲突&quot;">​</a></h2><p>长期记忆出问题，多数不是检索算法不好，而是<strong>写入太随意</strong>。每轮对话都抽事实、模型推断的偏好也当用户明说、同一字段更新时直接追加新行不废旧行——这些都会制造冲突。一个可控的写入路径至少包括：抽取候选（带来源与时间）→ 归一化（字段名、单位、大小写）→ 查现有活跃值 → 按规则合并或标冲突 → 失效旧摘要 → 写审计。下面是一条记忆记录的最小结构，重点是 <code>valid_from</code>、<code>authority</code>、<code>supersedes</code> 与 <code>status</code>：</p><pre><code>{
  &quot;id&quot;: 17,
  &quot;tenant&quot;: &quot;acme&quot;,
  &quot;user&quot;: &quot;u-42&quot;,
  &quot;kind&quot;: &quot;preference&quot;,
  &quot;key&quot;: &quot;默认目的地&quot;,
  &quot;value&quot;: &quot;杭州&quot;,
  &quot;valid_from&quot;: &quot;2026-03-20&quot;,
  &quot;valid_to&quot;: null,
  &quot;source&quot;: &quot;user_stated&quot;,
  &quot;authority&quot;: 3,
  &quot;status&quot;: &quot;active&quot;,
  &quot;supersedes&quot;: 9,
  &quot;recorded_at&quot;: &quot;2026-03-20T10:14:03+08:00&quot;
}</code></pre><p>冲突处理不能只有“后写覆盖先写”。至少要考虑：用户明确更正、迟到的旧数据、同一时刻的相互矛盾、来源权威不同、以及到了有效期。下表给出本文采用的默认规则；规则本身是工程选择，关键是要显式、可审计，并在冲突时宁可不记也不要静默选一个。</p><div class="table-wrap"><table class="data"><caption>表 2 · 五类写入冲突的判定与处理（authority：用户明说 3、外部导入 2、模型推断 1，可按业务调整）</caption><thead><tr><th>情形</th><th>示例</th><th>判定规则</th><th>处理</th><th>审计 / 用户体验</th></tr></thead><tbody><tr><td>用户明确更正</td><td>“之前说错了，默认目的地改成杭州”</td><td>来源为用户明说；valid_from 更晚</td><td>旧值置 superseded，valid_to 设为新值生效日；写新行并记 supersedes</td><td>保留旧版本；摘要与缓存失效；告知用户已更新</td></tr><tr><td>迟到的旧数据</td><td>4 月导入一份写着“目的地=南京”的 2 月记录</td><td>valid_from 早于当前活跃值</td><td>拒收为 stale，不覆盖当前值；进入待合并队列</td><td>记录拒收原因；必要时向数据源反馈</td></tr><tr><td>同刻冲突</td><td>同一时刻两条用户明说，分别为“大床”与“双床”</td><td>valid_from 与 authority 都相同、value 不同</td><td>不自动选；标记 conflict 或向用户确认；暂不注入</td><td>提示用户澄清；保留双方证据</td></tr><tr><td>来源权威不同</td><td>模型推断“喜欢亚朵”，用户明说“住全季”</td><td>authority 低者不得覆盖高者</td><td>低权威写入被拒或仅作为候选，等待确认</td><td>可询问“要不要记住这个偏好”</td></tr><tr><td>到期失效</td><td>临时偏好“靠窗”只对本次行程有效</td><td>valid_to 早于当前日期</td><td>置 expired；关联摘要置 stale；检索排除</td><td>不删除原始审计记录，但不再注入</td></tr></tbody></table></div><p>这里有一个容易被省略但很关键的字段：<code>recorded_at</code>。很多系统只存事实生效时间，却忽略“这条数据是什么时候进来的”。如果一条 2 月的旧记录在 4 月才导入，单看 <code>valid_from</code> 可能以为它更新；正确做法是同时比较两者，并在冲突时保留“迟到”的标记，而不是让它覆盖用户 3 月的更正。对用户隐私同样如此：记录时间决定保留期限的起算点，也决定删除请求需要覆盖哪些备份。</p><h2 id="检索与上下文组装-相关性、新近性与可信度" tabindex="-1">检索与上下文组装：相关性、新近性与可信度 <a class="header-anchor" href="#检索与上下文组装-相关性、新近性与可信度" aria-label="Permalink to &quot;检索与上下文组装：相关性、新近性与可信度&quot;">​</a></h2><p>检索不是“把最相似的都塞进去”。一个可用的打分通常由几部分组成：与当前问题的相关性、事实的新近程度、来源可信度（用户明说高于推断）、以及事件的重要性。相关性是必要条件，但不是充分条件——用户说“还是按老地址寄”，如果系统只按语义相似召回一年前的旧地址，而新地址的语义距离更远，就可能选错。因此新近性与权威性必须在排序里显式体现，而不是只靠向量相似度。</p><p>上下文组装还要做预算分配。一个常见结构是：系统规则与安全边界 → 当前任务与最近对话 → 检索到的记忆（按分数排序、去重、限量）→ 工具结果。长上下文中间位置的信息更容易被忽略，这是 Liu 等人在 “Lost in the Middle” 中的发现；所以重要且确定的事实应靠近问题或明确标注来源，不要把关键偏好埋在十段旧摘要中间。对语义档案，直接以结构化键值注入往往比召回一段长文本更可靠；对情景记忆，则保留来源与时间，让模型知道“这是 3 个月前的一次处理，不是当前事实”。</p><p>一个务实的规则是：<strong>能结构化存成键值的事实，不要只存成摘要句子</strong>。摘要便于人读，却难以精确更新；键值便于更新与冲突判定，却缺乏上下文。两者并存时，让摘要引用记忆 ID，并在记忆变化时失效摘要。这个“摘要依赖记忆”的约束，正是下节 Demo 要演示的核心。</p><h2 id="遗忘、删除与一致性" tabindex="-1">遗忘、删除与一致性 <a class="header-anchor" href="#遗忘、删除与一致性" aria-label="Permalink to &quot;遗忘、删除与一致性&quot;">​</a></h2><p>遗忘分三种，不要混用。<strong>过期</strong>是自动失效：例如临时偏好设 <code>valid_to</code>，到期后不再注入，但数据在保留期内仍可审计。<strong>降权</strong>是仍保留但降低检索分数：例如低频、低置信的推断；它适合逐渐淡出，而不适合涉及隐私或用户明确撤回的信息。<strong>删除</strong>是用户或合规要求：必须清除内容，并且覆盖所有派生副本——摘要、缓存、向量索引、搜索索引、导出文件、日志中的明文。三者目的不同，混在一起会导致要么删不干净，要么把审计需要的版本也删掉。</p><p>删除请求的执行要有清单，而不是一条 <code>DELETE</code> 语句：</p><pre><code>删除请求处理顺序（示例）
1. 认证并定位 subject（tenant + user + 关联设备/会话）
2. 找出直接存储：档案表、事件表、会话库、上传文件
3. 找出派生存储：摘要、缓存键、向量索引条目、搜索索引、导出文件
4. 标记 tombstone（只留 id、时间、原因，不含内容），再清除内容
5. 失效或重建仍在引用的摘要；清空含敏感内容的日志字段
6. 记录删除证明（覆盖范围、时间、执行人/任务 ID、未完成项）
7. 对备份按保留策略处理，并注明最晚失效时间</code></pre><p>需要明确说出边界：如果备份保留 30 天，那么“删除生效”在日常系统上是立即的，但在备份里可能要到保留期结束才真正消失；对用户和审计的说明应如实写清。向量索引尤其容易漏——很多团队删了主表，却忘了删 embedding，结果一次相似度召回又把内容带回来。摘要也会漏：摘要文本可能复述了被删的地址或电话，只删原表并不能让摘要失效。统一的办法是让摘要、缓存与索引都带来源记忆 ID，删除时按 ID 级联清理；或者为每个用户维护独立分区，删除时整体下线。</p><h2 id="可运行-demo-带冲突、过期与级联删除的记忆库" tabindex="-1">可运行 Demo：带冲突、过期与级联删除的记忆库 <a class="header-anchor" href="#可运行-demo-带冲突、过期与级联删除的记忆库" aria-label="Permalink to &quot;可运行 Demo：带冲突、过期与级联删除的记忆库&quot;">​</a></h2><p>下面的 Demo 用 Python 标准库 <code>sqlite3</code> 建一个最小记忆库，包含 <code>memories</code>、<code>summaries</code>、<code>tombstones</code> 三张表。它依次演示：用户明说偏好、用户更正（旧值置 superseded、旧摘要置 stale）、迟到的旧日期写入被拒、低权威推断被拒、同刻冲突被标记、临时偏好到期、摘要引用失效，以及最后删除请求的级联清理。代码中的日期、权威值与用户均为构造数据；检索打分只是可替换的启发式，重点在状态转换与不变量。</p><pre><code># memory_store.py — 带冲突、过期与级联删除的最小记忆库
import json
import sqlite3
from datetime import date

conn = sqlite3.connect(&quot;:memory:&quot;)
conn.row_factory = sqlite3.Row
conn.executescript(&quot;&quot;&quot;
CREATE TABLE memories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant TEXT NOT NULL, user TEXT NOT NULL, kind TEXT NOT NULL, key TEXT NOT NULL,
  value TEXT NOT NULL, valid_from TEXT NOT NULL, valid_to TEXT,
  authority INTEGER NOT NULL DEFAULT 1, source TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT &#39;active&#39;, supersedes INTEGER
);
CREATE TABLE summaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT, tenant TEXT, user TEXT,
  text TEXT NOT NULL, memory_ids TEXT NOT NULL, status TEXT NOT NULL DEFAULT &#39;active&#39;
);
CREATE TABLE tombstones (
  memory_id INTEGER, tenant TEXT, user TEXT, prior_status TEXT, deleted_at TEXT
);
&quot;&quot;&quot;)


def touch_summaries(cid, status):
    rows = conn.execute(&quot;SELECT id, memory_ids FROM summaries WHERE status=&#39;active&#39;&quot;).fetchall()
    for s in rows:
        if cid in json.loads(s[&quot;memory_ids&quot;]):
            conn.execute(&quot;UPDATE summaries SET status=? WHERE id=?&quot;, (status, s[&quot;id&quot;]))


def put(tenant, user, kind, key, value, valid_from, authority=3,
        source=&quot;user_stated&quot;, valid_to=None):
    rows = conn.execute(
        &quot;SELECT * FROM memories WHERE tenant=? AND user=? AND key=? AND status=&#39;active&#39;&quot;,
        (tenant, user, key)).fetchall()
    for old in rows:
        if old[&quot;valid_to&quot;] and old[&quot;valid_to&quot;] &lt;= valid_from:
            conn.execute(&quot;UPDATE memories SET status=&#39;expired&#39; WHERE id=?&quot;, (old[&quot;id&quot;],))
            touch_summaries(old[&quot;id&quot;], &quot;stale&quot;)
            continue
        if old[&quot;valid_from&quot;] &gt; valid_from:
            return &quot;stale_rejected&quot;
        if old[&quot;valid_from&quot;] == valid_from:
            if old[&quot;value&quot;] == value:
                return &quot;duplicate_noop&quot;
            if authority &lt; old[&quot;authority&quot;]:
                return &quot;authority_rejected&quot;
            if authority == old[&quot;authority&quot;]:
                return &quot;conflict_flagged&quot;
        conn.execute(&quot;UPDATE memories SET status=&#39;superseded&#39;, valid_to=? WHERE id=?&quot;,
                     (valid_from, old[&quot;id&quot;]))
        touch_summaries(old[&quot;id&quot;], &quot;stale&quot;)
    conn.execute(
        &quot;INSERT INTO memories(tenant,user,kind,key,value,valid_from,valid_to,authority,source) &quot;
        &quot;VALUES(?,?,?,?,?,?,?,?,?)&quot;,
        (tenant, user, kind, key, value, valid_from, valid_to, authority, source))
    conn.commit()
    return &quot;ok&quot;


def recall(tenant, user, q, as_of, limit=3):
    rows = conn.execute(
        &quot;SELECT * FROM memories WHERE tenant=? AND user=? AND status=&#39;active&#39; &quot;
        &quot;AND valid_from&lt;=? AND (valid_to IS NULL OR valid_to&gt;?)&quot;,
        (tenant, user, as_of, as_of)).fetchall()
    scored = []
    for r in rows:
        rel = 1.0 if (q in r[&quot;key&quot;] or q in r[&quot;value&quot;]) else 0.0
        if rel == 0.0:
            continue
        days = (date.fromisoformat(as_of) - date.fromisoformat(r[&quot;valid_from&quot;])).days
        recency = 1.0 / (1.0 + max(days, 0) / 30.0)
        score = round(0.6 * rel + 0.25 * recency + 0.15 * (r[&quot;authority&quot;] / 3), 3)
        scored.append((score, r[&quot;key&quot;], r[&quot;value&quot;], r[&quot;status&quot;]))
    return sorted(scored, reverse=True)[:limit]


def build_summary(tenant, user, as_of):
    rows = conn.execute(
        &quot;SELECT id, key, value FROM memories WHERE tenant=? AND user=? AND status=&#39;active&#39; &quot;
        &quot;AND valid_from&lt;=? AND (valid_to IS NULL OR valid_to&gt;?) ORDER BY id&quot;,
        (tenant, user, as_of, as_of)).fetchall()
    text = &quot;；&quot;.join(f&quot;{r[&#39;key&#39;]}={r[&#39;value&#39;]}&quot; for r in rows)
    cur = conn.execute(
        &quot;INSERT INTO summaries(tenant,user,text,memory_ids) VALUES(?,?,?,?)&quot;,
        (tenant, user, text, json.dumps([r[&quot;id&quot;] for r in rows])))
    conn.commit()
    return cur.lastrowid, text


def expire(as_of):
    rows = conn.execute(
        &quot;SELECT id FROM memories WHERE status=&#39;active&#39; AND valid_to IS NOT NULL AND valid_to&lt;=?&quot;,
        (as_of,)).fetchall()
    for r in rows:
        conn.execute(&quot;UPDATE memories SET status=&#39;expired&#39; WHERE id=?&quot;, (r[&quot;id&quot;],))
        touch_summaries(r[&quot;id&quot;], &quot;stale&quot;)
    conn.commit()
    return len(rows)


def erase(tenant, user, as_of):
    rows = conn.execute(
        &quot;SELECT id, status FROM memories WHERE tenant=? AND user=?&quot;, (tenant, user)).fetchall()
    for r in rows:
        conn.execute(&quot;INSERT INTO tombstones VALUES(?,?,?,?,?)&quot;,
                     (r[&quot;id&quot;], tenant, user, r[&quot;status&quot;], as_of))
    conn.execute(&quot;DELETE FROM memories WHERE tenant=? AND user=?&quot;, (tenant, user))
    conn.execute(&quot;UPDATE summaries SET status=&#39;invalidated&#39;, text=&#39;[deleted]&#39; &quot;
                 &quot;WHERE tenant=? AND user=?&quot;, (tenant, user))
    conn.commit()
    return len(rows)


T, U = &quot;acme&quot;, &quot;u-42&quot;
print(&quot;1)&quot;, put(T, U, &quot;preference&quot;, &quot;默认目的地&quot;, &quot;上海&quot;, &quot;2026-01-05&quot;), &quot;→ 默认目的地=上海&quot;)
sid1, text1 = build_summary(T, U, &quot;2026-01-06&quot;)
print(&quot;   摘要 S1:&quot;, text1)
print(&quot;2)&quot;, put(T, U, &quot;preference&quot;, &quot;默认目的地&quot;, &quot;杭州&quot;, &quot;2026-03-20&quot;), &quot;→ 默认目的地=杭州（更新）&quot;)
print(&quot;   S1 状态:&quot;, conn.execute(&quot;SELECT status FROM summaries WHERE id=?&quot;, (sid1,)).fetchone()[0])
print(&quot;3)&quot;, put(T, U, &quot;preference&quot;, &quot;默认目的地&quot;, &quot;南京&quot;, &quot;2026-02-01&quot;), &quot;→ 旧日期写入&quot;)
print(&quot;4)&quot;, put(T, U, &quot;preference&quot;, &quot;座位偏好&quot;, &quot;靠窗&quot;, &quot;2026-04-01&quot;, valid_to=&quot;2026-05-01&quot;), &quot;→ 临时偏好&quot;)
print(&quot;5)&quot;, put(T, U, &quot;preference&quot;, &quot;酒店品牌&quot;, &quot;全季&quot;, &quot;2026-04-02&quot;, authority=3), &quot;→ 用户明说&quot;)
print(&quot;6)&quot;, put(T, U, &quot;preference&quot;, &quot;酒店品牌&quot;, &quot;亚朵&quot;, &quot;2026-04-02&quot;, authority=1, source=&quot;inferred&quot;), &quot;→ 推断值&quot;)
print(&quot;7)&quot;, put(T, U, &quot;preference&quot;, &quot;房型偏好&quot;, &quot;大床&quot;, &quot;2026-05-02&quot;), &quot;→ 房型=大床&quot;)
print(&quot;8)&quot;, put(T, U, &quot;preference&quot;, &quot;房型偏好&quot;, &quot;双床&quot;, &quot;2026-05-02&quot;), &quot;→ 同日冲突写入&quot;)

print(&quot;9) 截至 2026-04-03 检索 &#39;目的地&#39;:&quot;, recall(T, U, &quot;目的地&quot;, &quot;2026-04-03&quot;))
sid2, text2 = build_summary(T, U, &quot;2026-04-03&quot;)
print(&quot;   摘要 S2:&quot;, text2)
print(&quot;10) 截至 2026-06-01 过期处理:&quot;, expire(&quot;2026-06-01&quot;), &quot;条&quot;)
print(&quot;    S2 状态:&quot;, conn.execute(&quot;SELECT status FROM summaries WHERE id=?&quot;, (sid2,)).fetchone()[0])
print(&quot;    检索 &#39;座位&#39;:&quot;, recall(T, U, &quot;座位&quot;, &quot;2026-06-01&quot;))
print(&quot;    检索 &#39;目的地&#39;:&quot;, recall(T, U, &quot;目的地&quot;, &quot;2026-06-01&quot;))

before = conn.execute(&quot;SELECT COUNT(*) FROM memories WHERE tenant=? AND user=?&quot;, (T, U)).fetchone()[0]
removed = erase(T, U, &quot;2026-06-01&quot;)
after = conn.execute(&quot;SELECT COUNT(*) FROM memories WHERE tenant=? AND user=?&quot;, (T, U)).fetchone()[0]
tomb = conn.execute(&quot;SELECT COUNT(*) FROM tombstones WHERE tenant=? AND user=?&quot;, (T, U)).fetchone()[0]
sums = conn.execute(&quot;SELECT DISTINCT status FROM summaries WHERE tenant=? AND user=?&quot;, (T, U)).fetchall()
print(f&quot;11) 删除请求: memories {before}→{after}; tombstones {tomb}; summaries={[s[0] for s in sums]}&quot;)
print(&quot;    删除后检索 &#39;目的地&#39;:&quot;, recall(T, U, &quot;目的地&quot;, &quot;2026-06-01&quot;))
assert after == 0 and tomb == before and recall(T, U, &quot;目的地&quot;, &quot;2026-06-01&quot;) == []
print(&quot;校验通过：无活跃记录、墓碑计数一致、检索为空&quot;)</code></pre><p>实际运行输出（2026-12-24，Python 3.12，仅标准库）：</p><pre><code>1) ok → 默认目的地=上海
   摘要 S1: 默认目的地=上海
2) ok → 默认目的地=杭州（更新）
   S1 状态: stale
3) stale_rejected → 旧日期写入
4) ok → 临时偏好
5) ok → 用户明说
6) authority_rejected → 推断值
7) ok → 房型=大床
8) conflict_flagged → 同日冲突写入
9) 截至 2026-04-03 检索 &#39;目的地&#39;: [(0.92, &#39;默认目的地&#39;, &#39;杭州&#39;, &#39;active&#39;)]
   摘要 S2: 默认目的地=杭州；座位偏好=靠窗；酒店品牌=全季
10) 截至 2026-06-01 过期处理: 1 条
    S2 状态: stale
    检索 &#39;座位&#39;: []
    检索 &#39;目的地&#39;: [(0.823, &#39;默认目的地&#39;, &#39;杭州&#39;, &#39;active&#39;)]
11) 删除请求: memories 5→0; tombstones 5; summaries=[&#39;invalidated&#39;]
    删除后检索 &#39;目的地&#39;: []
校验通过：无活跃记录、墓碑计数一致、检索为空</code></pre><p>逐步解读：第 1 步建立“默认目的地=上海”并生成摘要 S1，S1 记录了它引用的记忆 ID。第 2 步用户改成杭州，旧记忆被置为 <code>superseded</code>，引用它的 S1 也被标成 <code>stale</code>，不会再被注入——这是“摘要作为缓存”的关键约束。第 3 步一条 valid_from 更早的南京记录被拒收，避免迟到数据覆盖现状。第 6 步推断值因权威低于用户明说而被拒。第 8 步同一时刻两个用户明说值相互矛盾，系统不擅自选择，而是标记冲突。第 10 步临时偏好到期，相关摘要失效，检索结果不再包含它。第 11 步删除请求后，活跃记录归零、墓碑计数为 5、摘要置 <code>invalidated</code> 且文本清空，检索为空。</p><p>边界要说清：这个 Demo 是单进程、内存数据库，不展示并发写与真实向量索引；<code>authority</code> 与打分权重是示例参数，真实系统应通过离线回放与线上误用数据校准。<code>erase</code> 展示的是内容删除与墓碑计数，不代表所有备份与日志已即时清除；生产环境还需覆盖外部索引、缓存与备份保留期。若要支持“跨租户共享知识 + 用户私有档案”，检索前必须先按 tenant 过滤，不能先召回再过滤，后文与 <a href="/agent/06-production/08-tenant-isolation.html">多租户隔离</a> 会再谈这一点。</p><h2 id="失效反例-摘要缓存把已删除的地址又说了出来" tabindex="-1">失效反例：摘要缓存把已删除的地址又说了出来 <a class="header-anchor" href="#失效反例-摘要缓存把已删除的地址又说了出来" aria-label="Permalink to &quot;失效反例：摘要缓存把已删除的地址又说了出来&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：用户改了地址，Agent 仍按旧地址发货</div><ul><li><strong>现象</strong>：用户 3 月 20 日在对话中更正收货地址，系统回复“已更新”。4 月 2 日下单时，Agent 仍按 1 月的旧地址创建发货单；用户投诉后，删除请求执行完，客服仍能在“用户摘要”里看到旧手机号。</li><li><strong>根因</strong>：新地址只写入了主表，旧地址没有被置为 superseded；系统提示词里缓存的摘要 S1 仍是“默认地址=旧地址”，且没有引用记忆 ID，更新时无从失效；删除只删了主表，未清摘要、向量索引与缓存。</li><li><strong>验证</strong>：抽取最近 200 次更新，统计“主表已更新但摘要未变”的比例；对比检索结果与摘要文本；删除后做一次“用旧手机号召回”测试，若仍能召回即未清干净。</li><li><strong>对策</strong>：摘要记录来源记忆 ID，任何 supersede/expire/erase 都触发摘要 stale 或 invalidated；删除按清单覆盖摘要、索引、缓存与日志；在检索注入前加“active 且未过期”过滤；把这条事故加入回归测试。</li></ul></div><p>第二类失效是“跨租户召回”。共享向量索引中，租户 A 的客户档案与租户 B 的问题语义相近，如果检索只做相似度、不在查询前按 tenant 过滤，就会把 A 的地址或电话带到 B 的回答里。这类事故通常不会出现在功能测试里，只会在真实数据混杂后暴露。对策不是“提示模型不要泄露”，而是索引层强制租户分区或在查询条件中强制 tenant 过滤，并在输出前做一次来源校验。第三类失效是“推断记忆失控”：模型从一次对话推断“用户偏好高端酒店”，之后每次检索都注入，用户从未确认；一旦用户明确否定，必须能够纠正并追问是否删除此类推断。推断记忆应默认低权威、可撤回、并标注来源。</p><h2 id="验收指标与检查清单" tabindex="-1">验收指标与检查清单 <a class="header-anchor" href="#验收指标与检查清单" aria-label="Permalink to &quot;验收指标与检查清单&quot;">​</a></h2><p>记忆系统的验收，至少要同时看“有没有用”和“有没有害”。前者看任务连续性、重复询问率与用户更正后的响应；后者看陈旧污染、冲突率、越权召回与删除覆盖率。下表给出可操作的指标与验证方式；目标是示例，不是行业标准。</p><div class="table-wrap"><table class="data"><caption>表 3 · 长期记忆的验收指标（建议每周从回放与线上抽样计算；删除覆盖率为一票否决项）</caption><thead><tr><th>指标</th><th>定义</th><th>目标示例</th><th>怎么测</th><th>不达标时先查</th></tr></thead><tbody><tr><td>记忆精度</td><td>注入的记忆中与当前任务相关且正确的比例</td><td>≥ 90%</td><td>抽 100 条注入记录人工判定</td><td>检索打分、写入抽取规则</td></tr><tr><td>陈旧污染率</td><td>回答中被引用的已过期/被替代事实占比</td><td>0</td><td>回放更新类对话，检查最终回答</td><td>摘要失效、valid_to、状态过滤</td></tr><tr><td>冲突处理率</td><td>检测到的冲突中，被显式标记或澄清的比例</td><td>100%</td><td>构造同刻/迟到/低权威样本回放</td><td>写入规则是否静默覆盖</td></tr><tr><td>删除覆盖率</td><td>应删除副本中实际清除的比例（含摘要/索引/缓存）</td><td>100%</td><td>删除后用特征词做全库检索与召回测试</td><td>派生存储清单是否遗漏</td></tr><tr><td>上下文效率</td><td>每任务注入的记忆 token 与任务成功率之比</td><td>持续下降</td><td>对比开启/关闭记忆的 A/B 回归</td><td>是否重复注入、摘要是否过长</td></tr></tbody></table></div><ol class="steps"><li><strong>给记忆分类</strong>：确认每条数据属于工作、情景、语义档案还是程序记忆，分别设保留期限与检索方式。</li><li><strong>写入带来源与时间</strong>：记录 source、authority、valid_from、recorded_at 与 supersedes；没有来源的推断不进入长期档案。</li><li><strong>拒绝迟到与低权威覆盖</strong>：先比 valid_from，再比 authority；同刻同权威冲突时不静默选择。</li><li><strong>让摘要可失效</strong>：摘要必须引用记忆 ID，记忆更新、过期或删除时摘要自动 stale 或 invalidated。</li><li><strong>检索前过滤</strong>：只召回 active 且未过期、属于当前 tenant/user 的数据；不要把“过滤”交给提示词。</li><li><strong>删除可证明</strong>：覆盖主表、摘要、向量索引、缓存、导出与日志字段；留存墓碑与删除凭证，并说明备份时点。</li><li><strong>设用户入口</strong>：允许查看、更正、删除自己的记忆；对推断记忆提供“不要记住”的选项。</li><li><strong>用回放验收</strong>：构造更正、迟到、过期、删除、跨租户五类样本，检查最终回答与检索证据。</li></ol><p>最后提醒两类边界。第一，<strong>不要把记忆当知识库</strong>：公司政策、产品文档属于可检索的知识（通常放在检索增强生成流程里），不是用户画像；两者混在一起会让更新策略冲突。第二，<strong>不要用记忆绕过权限</strong>：用户能记住的不等于系统可向他展示，权限应在检索与输出两个环节都校验。关于检索链路与知识库，见 <a href="/agent/03-agent-runtime/05-rag-knowledge.html">RAG 知识</a> 与 <a href="/agent/03-agent-runtime/03-state-memory.html">状态与记忆</a>；关于会话摘要与上下文预算，见 <a href="/agent/02-model-interface/04-context-engineering.html">上下文工程</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[B]</strong> Anthropic, “Effective context engineering for AI agents”, 2025-09。用于上下文预算、压缩与“把上下文视为有限资源”的设计视角。</li><li><strong>[C]</strong> Packer, C. et al. (2023). “MemGPT: Towards LLMs as Operating Systems.” <em>arXiv:2310.08560</em>。用于分层记忆与在有限上下文内管理长期信息的思路。</li><li><strong>[C]</strong> Park, J. S. et al. (2023). “Generative Agents: Interactive Simulacra of Human Behavior.” <em>arXiv:2304.03442</em>。用于记忆检索中相关性、新近性与重要性的组合思路。</li><li><strong>[C]</strong> Liu, N. F. et al. (2023). “Lost in the Middle: How Language Models Use Long Contexts.” <em>arXiv:2307.03172</em>。用于说明长上下文中部信息利用率下降，支撑“重要记忆靠近问题或结构化注入”的做法。</li><li><strong>[C]</strong> Rasmussen, P. et al. (2025). “Zep: A Temporal Knowledge Graph Architecture for Agent Memory.” <em>arXiv:2501.13956</em>。用于对照带时间维度的记忆建模与冲突处理；本文没有照搬其实现。</li><li><strong>[A]</strong> Regulation (EU) 2016/679（General Data Protection Regulation，GDPR）第 17 条删除权与第 5 条数据处理原则，欧盟官方公报文本。用于删除与数据最小化的要求；具体适用需结合法务意见。</li><li><strong>[A]</strong> 《中华人民共和国个人信息保护法》（2021 年施行）第 47 条关于删除的情形。用于说明用户删除请求的义务边界；具体适用以法务意见为准。</li><li><strong>[D]</strong> 本文的记忆表结构、权威值、打分权重、保留期限与“默认目的地/酒店品牌”示例均为作者构造的工程算例；检索打分与示例阈值不是行业标准或基准结果。</li></ul><p>边界说明：截至 2026-12，上述论文与法规文本以官方发布或出版版本为准；本文不构成法律意见。真实部署要处理并发写、分布式一致性、加密存储与备份保留，这些在本 Demo 中被简化。若产品面向欧盟或中国境外的数据主体，删除、跨境与保留义务可能不同；若使用第三方记忆服务或向量数据库，需确认其删除与子处理者条款。任何记忆功能的评估都应同时报告“提升的连续性”与“引入的陈旧/隐私风险”，只报前者的体验数据是不完整的。</p>`,43)])])}const p=o(r,[["render",a]]);export{m as __pageData,p as default};
