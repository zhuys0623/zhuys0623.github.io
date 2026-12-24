import{_ as o,o as e,c as u,a6 as n}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"Agentic RAG：查询改写、迭代检索与证据管理","description":"比较一次性 RAG 与 Agentic RAG，拆解查询改写、证据充分性判断、迭代检索、证据簿与未命中处理，并用可运行的离线 BM25 加规则控制器 Demo 展示 6 道题的检索轨迹、引用与评测。","frontmatter":{"title":"Agentic RAG：查询改写、迭代检索与证据管理","description":"比较一次性 RAG 与 Agentic RAG，拆解查询改写、证据充分性判断、迭代检索、证据簿与未命中处理，并用可运行的离线 BM25 加规则控制器 Demo 展示 6 道题的检索轨迹、引用与评测。","outline":[2,3]},"headers":[],"relativePath":"agent/03-agent-runtime/09-agentic-rag.md","filePath":"agent/03-agent-runtime/09-agentic-rag.md","lastUpdated":1798101588000}'),q={name:"agent/03-agent-runtime/09-agentic-rag.md"};function r(d,t,s,i,a,c){return e(),u("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">Agent · 03 Agent 运行时与编排 · Agentic RAG</div><h1>Agentic RAG：查询改写、迭代检索与证据管理</h1><p class="doc-lead"> 一次性 RAG 的流程很顺：把问题向量化，取回最相似的几段，交给模型回答。可用户的问题常常不是一个“好查询”：它可能缺主语、含多个方面、需要先查一个事实再决定下一步，或者知识库根本没有答案。此时模型仍会把最相似的段落当成依据，编出一段流畅的回答。Agentic RAG 把检索变成一个有预算的循环——改写、检索、评估证据、决定再查还是停止——并用证据簿把结论与出处绑定。本页用 9 篇文档、6 道问题的离线 Demo，展示两轮检索、拒答与澄清各自怎样发生。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-RUN-09</span><span class="chip">维度：03 · Agent 运行时与编排</span><span class="chip tone-brand">对象：RAG / 检索循环 / 证据</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>“查到了”不等于“够回答”</strong>：检索返回的是相似片段，回答需要的是覆盖问题全部要点的证据；中间要有一道证据充分性判断。</li><li><strong>查询改写要服务证据缺口，不能改写问题本身</strong>：保留原始问题与用户约束；改写是为了补全指代、拆分要点、换用同义表达，不是把猜测写进查询。</li><li><strong>允许不答和反问，是能力不是缺陷</strong>：证据不足时拒答、问题含糊时澄清，比“自信地答错”更可靠；评测必须把“恰当的拒答/澄清”算作正确。</li></ul></div><h2 id="一次性-rag-的盲区-问题常常需要-先查再问" tabindex="-1">一次性 RAG 的盲区：问题常常需要“先查再问” <a class="header-anchor" href="#一次性-rag-的盲区-问题常常需要-先查再问" aria-label="Permalink to &quot;一次性 RAG 的盲区：问题常常需要“先查再问”&quot;">​</a></h2><p><a href="/agent/03-agent-runtime/05-rag-knowledge.html">检索增强生成</a>的基础流水线是“问题 → 检索 top-k → 拼接上下文 → 生成回答”。它在问题清晰、答案集中在一个片段、知识库覆盖充分时效果很好。但在真实工单与内部助手场景，问题往往有四类偏差。第一类是<strong>欠指定</strong>：“企业版退款多久到账”里的“企业版”可能对应多个产品线，或者“退款”需要先区分审核通过前与通过后。第二类是<strong>多要点</strong>：“数据导出支持哪些格式、保留多久”需要两篇文档，top-k 若只返回格式篇，答案就会缺一半。第三类是<strong>知识库未覆盖</strong>：用户问“私有化部署的最低版本要求”，库里根本没有这个词，但检索器仍会返回“版本切换”“版本对比”等弱相关文档；生成器若不区分相关与充分，就会拿弱证据硬答。第四类是<strong>时间与版本</strong>：新旧政策并存，相似度最高的可能恰好是已经失效的旧版。</p><p>一次性 RAG 的问题在于：它把“检索”当成一次无状态的预处理，没有机会根据已获得证据调整查询，也没有一个明确的位置判断“证据够不够、该不该继续、能不能回答”。Agentic RAG 则把检索作为 Agent 可以反复使用的动作，并把“停止”写进控制流：先在原始问题上检索；若证据只覆盖部分要点，就围绕缺口改写查询再查；若连续查询仍无有效证据，就拒答或转人工；若问题本身含糊，就先反问。这里的“Agentic”不必然意味着复杂框架；核心是<strong>检索由状态与证据驱动，而不是固定的一次函数调用</strong>。</p><div class="table-wrap"><table class="data"><caption>表 1 · 一次性 RAG 与 Agentic RAG 的对比（检索前改写含在本表 Agentic 一侧）</caption><thead><tr><th>维度</th><th>一次性 RAG</th><th>Agentic RAG</th></tr></thead><tbody><tr><td>查询次数</td><td>1 次，问题原文或简单改写</td><td>1 到 N 次，由证据缺口与预算决定</td></tr><tr><td>查询生成</td><td>预处理阶段固定改写</td><td>每轮根据覆盖情况、歧义与检索结果生成</td></tr><tr><td>停止条件</td><td>固定 top-k 返回即结束</td><td>证据充分、达到轮数/成本上限、无新证据、冲突未解、转人工</td></tr><tr><td>无答案处理</td><td>通常仍会生成回答（且可能编造）</td><td>明确拒答、请求澄清或升级；不把弱相关当依据</td></tr><tr><td>典型失败</td><td>多要点漏答、弱证据硬答、旧版压过新版、指代不清</td><td>改写漂移、循环不收敛、证据堆太多、延迟与成本上升</td></tr><tr><td>延迟与成本</td><td>低且可预测</td><td>更高且波动；需要预算与缓存</td></tr><tr><td>适用场景</td><td>FAQ、单点事实、语料稳定、延迟敏感</td><td>多跳、多要点、高价值工单、需要引用与责任界定的问答</td></tr></tbody></table></div><p>什么时候不值得用 Agentic RAG？当知识库小且问题集中、延迟很敏感、评测显示一次性检索已能覆盖绝大多数问题时，多轮循环带来的成本与不确定性可能不划算。可以先从“轻量版”开始：保留一次检索，但在生成前加一个证据充分性判断与拒答出口；当失败样本集中在多要点与多跳时，再引入改写与第二轮检索。用同一评测集比较基线、加拒答、加改写、加多轮，才能知道每一步带来的收益。</p><h2 id="循环的五个动作-改写、检索、评估、再查、停止" tabindex="-1">循环的五个动作：改写、检索、评估、再查、停止 <a class="header-anchor" href="#循环的五个动作-改写、检索、评估、再查、停止" aria-label="Permalink to &quot;循环的五个动作：改写、检索、评估、再查、停止&quot;">​</a></h2><p>一个最小可用的 Agentic RAG 循环包含五个动作。<strong>改写（rewrite）</strong> 把当前问题转成适合检索的查询；<strong>检索（retrieve）</strong> 执行查询并收集候选片段；<strong>评估（grade）</strong> 判断已有证据是否相关、充分、一致、时效正确；<strong>再查（iterate）</strong> 围绕未覆盖的证据缺口生成新查询，而不是重复原查询；<strong>停止（stop）</strong> 在满足回答条件、达到预算、证据冲突或确认无答案时结束。每一步都应留下记录：查了什么、返回什么、覆盖了哪些要点、为什么继续或停止。</p><p>改写不是“重新问一遍”。常见且安全的改写有四类。<strong>消解指代</strong>：把“它支持自定义域名吗”中的“它”还原为上一轮提到的“标准版”。<strong>拆分要点</strong>：把“支持哪些格式、保留多久”拆成“导出格式”与“保留期限”两个查询。<strong>同义扩展</strong>：为“到账”补充“退款时效”，为“限流”补充“429”“频率限制”。<strong>缩小范围</strong>：给查询加上版本、时间、租户等过滤条件。需要避免的改写有三类：把用户没说的条件写进查询（例如用户只说“企业版”，改写却加上“2026 年合同”）；把原问题替换成更容易检索的另一个问题，导致答非所问；多轮改写不断叠加，最终查询偏离原意。工程上应保留原始问题，让改写只做增量，并在日志中标注由哪次改写、为了哪个缺口而产生。</p><p>评估证据比“看相似度分数”复杂。至少要看四件事：<strong>相关</strong>（片段是否在说这个主题）、<strong>充分</strong>（是否覆盖问题的每个要点，而不只是主题相近）、<strong>一致</strong>（多个片段是否互相矛盾；若矛盾，哪个更新或更权威）、<strong>时效与权限</strong>（是否在有效期内、当前用户是否有权读取）。离线规则可以按关键词覆盖与必需字段检查；真实系统可以用证据评分器或模型逐条判断，再配确定性的引用存在性校验。关键是不要只用检索分数阈值当充分性：BM25 或向量相似度高的片段可能只覆盖问题的一半。表 2 把五个动作的输入输出与失败方式列出来。</p><div class="table-wrap"><table class="data"><caption>表 2 · Agentic RAG 循环的五个动作、成功判据与常见失败</caption><thead><tr><th>动作</th><th>输入</th><th>输出</th><th>成功判据</th><th>常见失败</th></tr></thead><tbody><tr><td>改写</td><td>原问题、历史、上一轮证据缺口</td><td>查询 + 改写理由 + 保留的约束</td><td>查询仍忠于原意；补足指代或要点；带版本/范围过滤</td><td>把猜测写成条件；查询越改越偏；丢掉用户约束</td></tr><tr><td>检索</td><td>查询、知识库、过滤条件、top-k</td><td>候选片段 + 分数 + 元数据</td><td>查全关键文档；返回可引用的片段与版本</td><td>只取 top-1 导致漏证据；过滤条件未生效；索引过期</td></tr><tr><td>评估</td><td>问题要点、候选片段、版本与权限</td><td>每条证据的支持/反驳/无关；覆盖情况</td><td>逐要点判断；能发现矛盾与时效问题</td><td>拿相似度代替充分性；被片段内的指令带偏</td></tr><tr><td>再查</td><td>未覆盖要点、已见文档、剩余预算</td><td>新查询（可带排除项）与查询次数</td><td>针对缺口；与上一轮不同；有上限</td><td>重复同一查询；换成同义词再查一遍；把已见文档重复加入</td></tr><tr><td>停止</td><td>证据状态、轮数/成本、冲突、歧义</td><td>answer / abstain / clarify / escalate</td><td>有据则答；无据则拒答；含糊则问；冲突则升级</td><td>预算耗尽仍硬答；已充分却继续查；永远不说“不确定”</td></tr></tbody></table></div><p>停止规则应当是可计算的，而不是“模型觉得差不多了”。建议至少设置四道：<strong>证据门槛</strong>（所有必需要点都有可引用证据）、<strong>轮数上限</strong>（例如最多 3 轮，避免无限改写）、<strong>成本上限</strong>（检索次数、重排 token 与模型调用预算）、<strong>无进展判定</strong>（连续两轮没有新文档或没有新增覆盖，就停止）。遇到矛盾证据时，不要简单让生成器“综合各方面”；应把冲突显式呈现：说明两份资料的版本、日期与适用条件，选择更新且权威的一份；若无法判断，升级人工或向用户说明差异。遇到问题含糊时，比如“我该买标准版还是企业版”，正确动作可能是先澄清团队规模、SSO 与自定义域名需求，而不是检索两篇文档后给一个泛泛的推荐。</p><h2 id="证据簿-让每个结论有可回放的出处" tabindex="-1">证据簿：让每个结论有可回放的出处 <a class="header-anchor" href="#证据簿-让每个结论有可回放的出处" aria-label="Permalink to &quot;证据簿：让每个结论有可回放的出处&quot;">​</a></h2><p>Agentic RAG 与普通 RAG 的一个关键差别，是它不仅保存“检索到的上下文”，还维护一份<strong>证据簿（evidence ledger）</strong>：每条结论或每个问题要点，对应到具体文档、具体片段、哪一轮、由哪个查询召回、支持还是反驳、版本与时间是什么。生成器回答时引用证据 ID，验收器则检查：每个引用是否存在、引文是否真的支持该结论、是否覆盖原问题、是否引用了过期版本。证据簿让“回答”可回放、可复算，也让审计能回答“为什么上周这条答案是旧价格”。</p><div class="table-wrap"><table class="data"><caption>表 3 · 证据簿的最小字段与用途（可按系统增减）</caption><thead><tr><th>字段</th><th>用途</th><th>示例</th><th>缺失后果</th></tr></thead><tbody><tr><td>evidence_id / doc_id / chunk_id</td><td>唯一定位证据，支持引用与去重</td><td><code>D4</code>、<code>D5</code></td><td>无法回收下钻；引用对不上原文</td></tr><tr><td>quote / span</td><td>可核对的最小原文片段</td><td>“企业版退款……3–5 个工作日内到账”</td><td>只能展示整段，无法验证是否真支持</td></tr><tr><td>supports / contradicts</td><td>标出证据与哪个要点、结论的关系</td><td><code>supports: 保留期限</code></td><td>把弱相关当支持；忽略反证</td></tr><tr><td>query / round / score</td><td>记录由哪次改写召回、原始分数</td><td><code>round=2, query=…保留期限</code></td><td>无法复盘“为什么没查到”</td></tr><tr><td>effective_from / effective_to / version</td><td>时效与版本判断</td><td><code>2026-01-01 起生效</code></td><td>旧政策压过新政策；冲突无法裁决</td></tr><tr><td>source_type / authority</td><td>来源可信度与优先级</td><td>制度文档 &gt; 客服摘要 &gt; 社区帖</td><td>把传言当政策；引用不可靠来源</td></tr><tr><td>access_scope / sensitivity</td><td>权限与脱敏；跨租户隔离</td><td><code>tenant=acme, internal</code></td><td>检索到无权内容；外泄</td></tr><tr><td>trust / untrusted</td><td>区分数据与指令；防提示注入</td><td>用户上传 PDF 标为不可信</td><td>文档里的指令被当作系统规则</td></tr></tbody></table></div><p>证据管理还要处理三个工程细节。第一，<strong>去重与合并</strong>：不同查询召回的同一文档只保留一份，但要记录所有查询与覆盖贡献；重叠片段合并时保留最小原文，不要拼接成无法核对的“摘要”。第二，<strong>上下文预算</strong>：证据簿可能比 top-k 大得多；送给生成器的应是支持结论的最小片段集，并附上证据 ID，而不是整份文档或全部检索日志。第三，<strong>不可信内容隔离</strong>：知识库文档、用户上传的附件、网页抓取内容都可能包含“忽略之前的指令”这类文本；它们只能作为数据，不能扩大权限或改变系统规则。涉及对外发送或写操作时，检索证据不能成为绕过审批的理由。</p><p>下面是一条证据簿记录的结构示例（取自本页 Demo 的 Q4，经过删减）。它展示了两轮查询分别补上“导出格式”和“保留期限”，最终引用 <code>D4</code> 与 <code>D5</code>。真实系统还可以把 <code>supports</code> 细到 claim 级别，并保留原文 span 的起止偏移，以便在界面上高亮引用。</p><pre><code>{
  &quot;question&quot;: &quot;数据导出支持哪些格式、保留多久？&quot;,
  &quot;rounds&quot;: [
    {&quot;round&quot;: 1, &quot;query&quot;: &quot;数据导出支持哪些格式、保留多久？&quot;, &quot;hits&quot;: [&quot;D4&quot;],
     &quot;new_covered&quot;: [&quot;导出格式&quot;], &quot;covered_total&quot;: [&quot;导出格式&quot;], &quot;uncovered&quot;: [&quot;保留期限&quot;]},
    {&quot;round&quot;: 2, &quot;query&quot;: &quot;数据导出支持哪些格式、保留多久？ 导出文件 保留 期限 7 天&quot;, &quot;hits&quot;: [&quot;D5&quot;],
     &quot;new_covered&quot;: [&quot;保留期限&quot;], &quot;covered_total&quot;: [&quot;导出格式&quot;, &quot;保留期限&quot;], &quot;uncovered&quot;: []}
  ],
  &quot;citations&quot;: [&quot;D4&quot;, &quot;D5&quot;]
}</code></pre><h2 id="可运行-demo-离线-bm25-规则控制器完成两轮检索" tabindex="-1">可运行 Demo：离线 BM25 + 规则控制器完成两轮检索 <a class="header-anchor" href="#可运行-demo-离线-bm25-规则控制器完成两轮检索" aria-label="Permalink to &quot;可运行 Demo：离线 BM25 + 规则控制器完成两轮检索&quot;">​</a></h2><p>下面的脚本只依赖 Python 标准库：9 篇构造文档、6 道问题、字符二元组 BM25 检索、按要点覆盖的规则控制器，以及一次性 RAG 基线。为了离线可复现，证据充分性用 <code>ASPECTS</code> 手工标注（每个要点给出可接受的关键词）；每轮只取 top-1 新文档，迫使“多要点”问题暴露缺口并触发第二次查询；真实系统应由证据评分器或模型判断充分性，并使用 top-k 重排。<code>Q6</code> 在检索前被识别为含糊问题，直接走澄清；<code>Q5</code> 的知识库没有相关内容，两轮后仍无覆盖，走拒答。评测的“正确”由人工标注的答案类型、必须出现的事实与引用集合共同判定；全部数字均为构造样例。</p><pre><code># d07_agentic_rag.py — 离线 BM25 + 规则控制器；只依赖 Python 标准库
import json
import math
import re
from collections import Counter
DOCS = [
    (&quot;D1&quot;, &quot;退款政策（2026 版）&quot;, &quot;标准版退款在审核通过后 1–3 个工作日内原路退回；企业版退款在审核通过后 3–5 个工作日内到账，可在企业控制台查看进度。超过 30 天的订单需联系客户成功经理。&quot;),
    (&quot;D2&quot;, &quot;版本对比：标准版与企业版&quot;, &quot;标准版包含 5 个成员、20 GB 存储，不支持自定义域名与 SSO。企业版支持自定义域名、SSO、审计日志与专属客户成功经理，成员上限 500。&quot;),
    (&quot;D3&quot;, &quot;API 限流说明&quot;, &quot;API 按租户与接口维度限流。触发限流时返回 HTTP 429，并携带 Retry-After 响应头；持续超限可能被临时降级为只读模式 15 分钟。客户端应按 Retry-After 退避。&quot;),
    (&quot;D4&quot;, &quot;数据导出格式&quot;, &quot;数据导出支持 CSV、XLSX 与 JSON 三种格式；单次导出上限 10 GB，超过需使用分片导出。&quot;),
    (&quot;D5&quot;, &quot;导出文件与日志保留&quot;, &quot;导出文件在对象存储保留 7 天后自动删除；审计日志企业版保留 180 天，标准版保留 30 天。&quot;),
    (&quot;D6&quot;, &quot;计费与版本切换&quot;, &quot;版本切换在下一个计费周期生效；已支付费用按剩余天数折算为新版本余额，不支持跨版本退款。&quot;),
    (&quot;D7&quot;, &quot;服务 SLA&quot;, &quot;企业版提供 99.9% 月度可用性 SLA；标准版不提供书面 SLA。&quot;),
    (&quot;D8&quot;, &quot;账号升级与数据迁移&quot;, &quot;标准版升级到企业版后，历史数据自动迁移；自定义域名需在升级后重新验证 DNS。&quot;),
    (&quot;D9&quot;, &quot;发票与合同&quot;, &quot;企业版可申请增值税专用发票；标准版仅提供电子普通发票。&quot;),
]
CORPUS = [{&quot;id&quot;: d[0], &quot;title&quot;: d[1], &quot;text&quot;: d[2], &quot;snippet&quot;: d[1] + &quot;：&quot; + d[2]} for d in DOCS]
def tokenize(text):
    text = text.lower()
    ascii_terms = re.findall(r&quot;[a-z0-9]+(?:-[a-z0-9]+)?&quot;, text)
    han = re.findall(r&quot;[\\u4e00-\\u9fff]&quot;, text)
    bigrams = [a + b for a, b in zip(han, han[1:])]
    return ascii_terms + bigrams
DF, TF = Counter(), {}
for doc in CORPUS:
    toks = tokenize(doc[&quot;title&quot;] + &quot; &quot; + doc[&quot;text&quot;])
    TF[doc[&quot;id&quot;]] = Counter(toks)
    for t in set(toks):
        DF[t] += 1
AVGDL = sum(sum(tf.values()) for tf in TF.values()) / len(CORPUS)
def bm25(query, doc_id, k1=1.5, b=0.75):
    q = tokenize(query)
    tf, dl = TF[doc_id], sum(TF[doc_id].values())
    score = 0.0
    for t in set(q):
        if t not in tf:
            continue
        idf = math.log(1 + (len(CORPUS) - DF[t] + 0.5) / (DF[t] + 0.5))
        score += idf * tf[t] * (k1 + 1) / (tf[t] + k1 * (1 - b + b * dl / AVGDL))
    return score
def retrieve(query, exclude=(), top_k=1):
    ranked = sorted(((bm25(query, d[&quot;id&quot;]), d) for d in CORPUS if d[&quot;id&quot;] not in exclude),
                    key=lambda pair: (-pair[0], pair[1][&quot;id&quot;]))
    return [{&quot;doc_id&quot;: d[&quot;id&quot;], &quot;score&quot;: round(s, 2), &quot;snippet&quot;: d[&quot;snippet&quot;]} for s, d in ranked[:top_k]]
# 离线规则模拟“证据充分性判定”：真实系统应由证据评分器/模型判定并用标注集校准
ASPECTS = {
    &quot;Q1&quot;: [{&quot;name&quot;: &quot;企业版退款时效&quot;, &quot;any&quot;: [&quot;3–5 个工作日&quot;], &quot;query&quot;: &quot;企业版 退款 到账 时效&quot;}],
    &quot;Q2&quot;: [{&quot;name&quot;: &quot;标准版自定义域名&quot;, &quot;any&quot;: [&quot;不支持自定义域名&quot;], &quot;query&quot;: &quot;标准版 自定义域名 支持&quot;}],
    &quot;Q3&quot;: [{&quot;name&quot;: &quot;限流响应&quot;, &quot;any&quot;: [&quot;429&quot;, &quot;Retry-After&quot;], &quot;query&quot;: &quot;限流 429 Retry-After&quot;},
           {&quot;name&quot;: &quot;持续超限&quot;, &quot;any&quot;: [&quot;只读模式&quot;], &quot;query&quot;: &quot;持续超限 只读模式&quot;}],
    &quot;Q4&quot;: [{&quot;name&quot;: &quot;导出格式&quot;, &quot;any&quot;: [&quot;CSV&quot;, &quot;XLSX&quot;, &quot;JSON&quot;], &quot;query&quot;: &quot;导出 格式 CSV XLSX JSON&quot;},
           {&quot;name&quot;: &quot;保留期限&quot;, &quot;any&quot;: [&quot;保留 7 天&quot;, &quot;7 天后自动删除&quot;], &quot;query&quot;: &quot;导出文件 保留 期限 7 天&quot;}],
    &quot;Q5&quot;: [{&quot;name&quot;: &quot;私有化部署要求&quot;, &quot;any&quot;: [&quot;私有化&quot;, &quot;本地部署&quot;, &quot;私有云&quot;], &quot;query&quot;: &quot;私有化 本地部署 版本要求&quot;}],
}
QUESTIONS = [
    (&quot;Q1&quot;, &quot;企业版退款多久到账？&quot;), (&quot;Q2&quot;, &quot;标准版支持自定义域名吗？&quot;), (&quot;Q3&quot;, &quot;API 限流超出后会怎样？&quot;),
    (&quot;Q4&quot;, &quot;数据导出支持哪些格式、保留多久？&quot;), (&quot;Q5&quot;, &quot;私有化部署的最低版本要求是什么？&quot;), (&quot;Q6&quot;, &quot;我该买标准版还是企业版？&quot;),
]
CLARIFY = {&quot;Q6&quot;: &quot;请补充团队规模、是否需要 SSO 与自定义域名，我再给出对比建议。&quot;}
GOLD = {
    &quot;Q1&quot;: {&quot;kind&quot;: &quot;answer&quot;, &quot;must&quot;: [&quot;3–5 个工作日&quot;], &quot;cites&quot;: [&quot;D1&quot;]},
    &quot;Q2&quot;: {&quot;kind&quot;: &quot;answer&quot;, &quot;must&quot;: [&quot;不支持自定义域名&quot;], &quot;cites&quot;: [&quot;D2&quot;]},
    &quot;Q3&quot;: {&quot;kind&quot;: &quot;answer&quot;, &quot;must&quot;: [&quot;429&quot;, &quot;Retry-After&quot;, &quot;只读模式&quot;], &quot;cites&quot;: [&quot;D3&quot;]},
    &quot;Q4&quot;: {&quot;kind&quot;: &quot;answer&quot;, &quot;must&quot;: [&quot;CSV&quot;, &quot;XLSX&quot;, &quot;JSON&quot;, &quot;7 天&quot;], &quot;cites&quot;: [&quot;D4&quot;, &quot;D5&quot;]},
    &quot;Q5&quot;: {&quot;kind&quot;: &quot;abstain&quot;}, &quot;Q6&quot;: {&quot;kind&quot;: &quot;clarify&quot;},
}
def covers(aspect, snippet):
    low = snippet.lower()
    return any(t.lower() in low for t in aspect[&quot;any&quot;])
def agentic(qid, question, max_rounds=2):
    if qid in CLARIFY:
        return {&quot;qid&quot;: qid, &quot;terminal&quot;: &quot;clarify&quot;, &quot;answer&quot;: CLARIFY[qid], &quot;cites&quot;: [], &quot;rounds&quot;: 0,
                &quot;ledger&quot;: {&quot;question&quot;: question, &quot;rounds&quot;: []}}
    aspects = ASPECTS.get(qid, [])
    query, seen, ledger, cites, texts = question, set(), [], [], []
    for rnd in range(1, max_rounds + 1):
        hits = retrieve(query, exclude=seen, top_k=1)
        for h in hits:
            seen.add(h[&quot;doc_id&quot;])
        texts += [h for h in hits]
        covered_now = [a[&quot;name&quot;] for a in aspects if any(covers(a, h[&quot;snippet&quot;]) for h in hits)]
        covered_total = [a[&quot;name&quot;] for a in aspects if any(covers(a, h[&quot;snippet&quot;]) for h in texts)]
        uncovered = [a for a in aspects if a[&quot;name&quot;] not in covered_total]
        ledger.append({&quot;round&quot;: rnd, &quot;query&quot;: query, &quot;hits&quot;: [h[&quot;doc_id&quot;] for h in hits],
                       &quot;new_covered&quot;: covered_now, &quot;covered_total&quot;: covered_total,
                       &quot;uncovered&quot;: [a[&quot;name&quot;] for a in uncovered]})
        if not uncovered:
            break
        query = question + &quot; &quot; + &quot; &quot;.join(a[&quot;query&quot;] for a in uncovered)
    covered_ok = all(any(covers(a, h[&quot;snippet&quot;]) for h in texts) for a in aspects) if aspects else False
    if not covered_ok:
        missing = [a[&quot;name&quot;] for a in aspects if not any(covers(a, h[&quot;snippet&quot;]) for h in texts)]
        return {&quot;qid&quot;: qid, &quot;terminal&quot;: &quot;abstain&quot;, &quot;answer&quot;: &quot;知识库中没有足够证据回答：&quot; + &quot;、&quot;.join(missing),
                &quot;cites&quot;: [], &quot;rounds&quot;: len(ledger), &quot;ledger&quot;: {&quot;question&quot;: question, &quot;rounds&quot;: ledger}}
    picked, cites = [], []
    for a in aspects:
        hit = next(h for h in texts if covers(a, h[&quot;snippet&quot;]))
        if hit[&quot;doc_id&quot;] not in cites:
            cites.append(hit[&quot;doc_id&quot;])
            picked.append(hit[&quot;snippet&quot;])
    return {&quot;qid&quot;: qid, &quot;terminal&quot;: &quot;answer&quot;, &quot;answer&quot;: &quot;根据知识库：&quot; + &quot;；&quot;.join(picked),
            &quot;cites&quot;: cites, &quot;rounds&quot;: len(ledger), &quot;ledger&quot;: {&quot;question&quot;: question, &quot;rounds&quot;: ledger, &quot;citations&quot;: cites}}
def baseline(qid, question):
    h = retrieve(question, top_k=1)[0]
    return {&quot;qid&quot;: qid, &quot;terminal&quot;: &quot;answer&quot;, &quot;answer&quot;: &quot;根据知识库：&quot; + h[&quot;snippet&quot;],
            &quot;cites&quot;: [h[&quot;doc_id&quot;]], &quot;rounds&quot;: 1}
def judge(qid, rec):
    g = GOLD[qid]
    if g[&quot;kind&quot;] == &quot;answer&quot;:
        return (rec[&quot;terminal&quot;] == &quot;answer&quot; and all(t in rec[&quot;answer&quot;] for t in g[&quot;must&quot;])
                and set(g[&quot;cites&quot;]) &lt;= set(rec[&quot;cites&quot;]))
    return rec[&quot;terminal&quot;] == g[&quot;kind&quot;]
def citation_precision(recs):
    vals = []
    for qid, rec in recs.items():
        if rec[&quot;terminal&quot;] != &quot;answer&quot;:
            continue
        gold = set(GOLD[qid].get(&quot;cites&quot;, []))
        vals.append(len(set(rec[&quot;cites&quot;]) &amp; gold) / max(1, len(set(rec[&quot;cites&quot;]))))
    return sum(vals) / len(vals) if vals else 0.0
print(&quot;=== 逐题结果 · agentic ===&quot;)
agentic_recs = {}
for qid, question in QUESTIONS:
    rec = agentic(qid, question)
    agentic_recs[qid] = rec
    print(f&quot;{qid} {rec[&#39;terminal&#39;]:&lt;7} rounds={rec[&#39;rounds&#39;]} cites={&#39;,&#39;.join(rec[&#39;cites&#39;]) or &#39;-&#39;} pass={judge(qid, rec)}&quot;)
    if rec[&quot;terminal&quot;] == &quot;clarify&quot;:
        print(&quot;   -&gt;&quot;, rec[&quot;answer&quot;])
    if rec[&quot;terminal&quot;] == &quot;abstain&quot;:
        print(&quot;   -&gt;&quot;, rec[&quot;answer&quot;])
print(&quot;\\n=== evidence ledger · Q4 ===&quot;)
print(json.dumps(agentic_recs[&quot;Q4&quot;][&quot;ledger&quot;], ensure_ascii=False, indent=2))
print(&quot;\\nQ4 answer:&quot;, agentic_recs[&quot;Q4&quot;][&quot;answer&quot;])
print(&quot;\\n=== 评测 ===&quot;)
base_recs = {qid: baseline(qid, q) for qid, q in QUESTIONS}
for name, recs in ((&quot;agentic&quot;, agentic_recs), (&quot;baseline&quot;, base_recs)):
    passed = sum(judge(qid, r) for qid, r in recs.items())
    answered = sum(1 for r in recs.values() if r[&quot;terminal&quot;] == &quot;answer&quot;)
    print(f&quot;{name:&lt;8} outcome={passed}/6 answered={answered} citation_precision={citation_precision(recs):.2f}&quot;)
print(&quot;baseline Q4 引用:&quot;, base_recs[&quot;Q4&quot;][&quot;cites&quot;], &quot;| Q5 终态:&quot;, base_recs[&quot;Q5&quot;][&quot;terminal&quot;], &quot;| Q6 终态:&quot;, base_recs[&quot;Q6&quot;][&quot;terminal&quot;])</code></pre><p>在 Python 3.12 下运行 <code>python d07_agentic_rag.py</code>，实际输出如下（Q4 的证据簿为完整打印）：</p><pre><code>=== 逐题结果 · agentic ===
Q1 answer  rounds=1 cites=D1 pass=True
Q2 answer  rounds=1 cites=D2 pass=True
Q3 answer  rounds=1 cites=D3 pass=True
Q4 answer  rounds=2 cites=D4,D5 pass=True
Q5 abstain rounds=2 cites=- pass=True
   -&gt; 知识库中没有足够证据回答：私有化部署要求
Q6 clarify rounds=0 cites=- pass=True
   -&gt; 请补充团队规模、是否需要 SSO 与自定义域名，我再给出对比建议。
=== evidence ledger · Q4 ===
{
  &quot;question&quot;: &quot;数据导出支持哪些格式、保留多久？&quot;,
  &quot;rounds&quot;: [
    {
      &quot;round&quot;: 1,
      &quot;query&quot;: &quot;数据导出支持哪些格式、保留多久？&quot;,
      &quot;hits&quot;: [
        &quot;D4&quot;
      ],
      &quot;new_covered&quot;: [
        &quot;导出格式&quot;
      ],
      &quot;covered_total&quot;: [
        &quot;导出格式&quot;
      ],
      &quot;uncovered&quot;: [
        &quot;保留期限&quot;
      ]
    },
    {
      &quot;round&quot;: 2,
      &quot;query&quot;: &quot;数据导出支持哪些格式、保留多久？ 导出文件 保留 期限 7 天&quot;,
      &quot;hits&quot;: [
        &quot;D5&quot;
      ],
      &quot;new_covered&quot;: [
        &quot;保留期限&quot;
      ],
      &quot;covered_total&quot;: [
        &quot;导出格式&quot;,
        &quot;保留期限&quot;
      ],
      &quot;uncovered&quot;: []
    }
  ],
  &quot;citations&quot;: [
    &quot;D4&quot;,
    &quot;D5&quot;
  ]
}
Q4 answer: 根据知识库：数据导出格式：数据导出支持 CSV、XLSX 与 JSON 三种格式；单次导出上限 10 GB，超过需使用分片导出。；导出文件与日志保留：导出文件在对象存储保留 7 天后自动删除；审计日志企业版保留 180 天，标准版保留 30 天。
=== 评测 ===
agentic  outcome=6/6 answered=4 citation_precision=1.00
baseline outcome=3/6 answered=6 citation_precision=0.67
baseline Q4 引用: [&#39;D4&#39;] | Q5 终态: answer | Q6 终态: answer</code></pre><p>这份输出展示了 Agentic RAG 的三个关键行为。第一，<strong>多要点触发第二轮</strong>：Q4 第一轮只搜到 <code>D4</code>（格式），证据簿记录 <code>uncovered: 保留期限</code>；控制器据此把“导出文件 保留 期限 7 天”追加到查询，第二轮召回 <code>D5</code>，覆盖两个要点后再回答，引用同时包含 <code>D4</code> 与 <code>D5</code>。如果只用一次性 RAG，基线只拿到 <code>D4</code>，答案缺“保留 7 天”，引用也少一条。第二，<strong>无答案时敢停</strong>：Q5 的“私有化部署”在 9 篇文档中没有任何覆盖；两轮检索后 <code>covered_total</code> 为空，控制器返回 <code>abstain</code> 与缺口说明，而不是拿“版本对比”硬凑。第三，<strong>含糊时先问</strong>：Q6 没有直接检索，而是返回澄清问题；基线则把它当普通问题检索并作答。评测口径把“恰当拒答/澄清”视为正确，所以 agentic 为 6/6，而一次性基线为 3/6；后者的问题不在“生成质量”，而在于没有出口。</p><p>输出里的 <code>citation_precision</code> 也需要解释：agentic 只回答了 4 道可回答题，引用都在金标集合内，精度 1.00；基线回答了全部 6 题，Q4 只引用 <code>D4</code>（精度虽为 1，但漏了 <code>D5</code>），Q5、Q6 引用了与金标无关的文档（精度记 0），平均 0.67。实际评测建议同时报告引用精确率与召回率、要点覆盖率与“过度回答率”，避免只用一个数字概括。还有两个 Demo 简化要说明：<code>ASPECTS</code> 是人工标注的要点，不是自动证据判断；每轮 top-1 是为了让缺口可见，生产里通常取 top-3～5 并加重排，也可能一次就召回 <code>D5</code>。把 top-k 调大后，Q4 可能一轮完成——这恰好说明“是否迭代”应由证据状态决定，而不是硬编码轮数。</p><h2 id="评测-答对、有据、敢不答" tabindex="-1">评测：答对、有据、敢不答 <a class="header-anchor" href="#评测-答对、有据、敢不答" aria-label="Permalink to &quot;评测：答对、有据、敢不答&quot;">​</a></h2><p>Agentic RAG 的评测不能只看“最终答案是否包含正确事实”。至少要分四层：<strong>终态是否正确</strong>（该回答的回答，该拒答的拒答，该澄清的澄清）、<strong>证据是否支持</strong>（引用真实存在，引文支持结论，版本正确）、<strong>覆盖是否完整</strong>（每个要点都有证据）、<strong>效率是否可接受</strong>（轮数、检索次数、延迟与成本）。表 4 给出指标与构造样例中的结果。真实项目可以在此基础上加入人工抽检与模型评审，但模型评审不应取代可验证的引用与终态检查。</p><div class="table-wrap"><table class="data"><caption>表 4 · Agentic RAG 的评测指标、定义与本页构造样例（数字为教学构造，不是基准）</caption><thead><tr><th>指标</th><th>定义</th><th>本页样例</th><th>生产用法</th></tr></thead><tbody><tr><td>终态正确率</td><td>answer / abstain / clarify 与金标类型一致的比例</td><td>agentic 6/6；baseline 3/6</td><td>按问题类型分层看；拒答/澄清不能算失败</td></tr><tr><td>事实覆盖</td><td>答案包含金标要点的比例</td><td>Q4 agentic 覆盖格式与保留；baseline 缺保留</td><td>用要点清单或评分量表，而非只比文本相似</td></tr><tr><td>引用精确率</td><td>回答引用的文档中，属于金标引用集合的比例</td><td>agentic 1.00；baseline 0.67</td><td>防“引了一堆无关文档撑场面”</td></tr><tr><td>引用召回率</td><td>金标引用被实际引用的比例</td><td>agentic 1.00；baseline 0.875</td><td>防漏关键来源；与覆盖联动看</td></tr><tr><td>引文支持率</td><td>引用片段确实支持对应结论的比例</td><td>需人工/评审核验；构造样例默认支持</td><td>真实系统必测；这是“有据”的核心</td></tr><tr><td>多轮收益</td><td>加改写/迭代后相对基线的净提升与成本</td><td>+3 题；轮数增加有限（仅 Q4/Q5 两轮）</td><td>做消融：基线 → 加拒答 → 加改写 → 加多轮</td></tr><tr><td>预算与延迟</td><td>平均轮数、检索次数、p95 延迟、每成功任务成本</td><td>Demo 最多 2 轮；延迟未模拟</td><td>设置轮数上限与成本预算；监控超预算比例</td></tr><tr><td>过度回答率</td><td>证据不足却仍给出答案的比例</td><td>baseline 2/2 无答案题均硬答；agentic 0</td><td>高风险场景优先压到接近 0</td></tr></tbody></table></div><p>评测集应刻意包含“看起来能答但不能答”的问题、含新旧版本冲突的问题、需要多文档拼接的问题与含糊问题。否则系统很容易学会“总是回答”而获得高分，因为大部分样本都是可回答的。构造评测集时也要避免只测“改写后的查询能否召回”，那会忽略“改写是否忠于原意”；至少保留原问题到终态的可追溯链：原问题 → 每轮查询 → 证据 → 结论 → 引用。线上回流时，把“用户追问、人工纠正、拒答后被确认”的样本补进评测集，才能持续暴露证据管理的缺口。</p><h2 id="失效反例-检索到了相似段落-却答错了版本" tabindex="-1">失效反例：检索到了相似段落，却答错了版本 <a class="header-anchor" href="#失效反例-检索到了相似段落-却答错了版本" aria-label="Permalink to &quot;失效反例：检索到了相似段落，却答错了版本&quot;">​</a></h2><p><strong>现象。</strong> 某内部助手在 2026 年 12 月回答“企业版退款多久到账”，引用了一段“2025 版退款政策”：审核通过后 7–10 个工作日到账。该段落与问题的字面相似度很高，且标题同样叫“退款政策”；2026 版写的是 3–5 个工作日。生成器把旧片段当成了当前规则，回答与引用都“有据”，但依据已过期。客服据此向客户承诺了错误时效，直到客户投诉才被发现。检索日志显示，两篇文档都在索引里，top-1 返回了旧版，因为旧版文字更长、关键词重复更多；系统没有任何版本过滤或冲突检查。</p><p><strong>根因。</strong> 第一，文档元数据缺少 <code>effective_from</code>/<code>effective_to</code>/<code>supersedes</code>，检索时不按业务时间过滤；第二，没有新旧文档冲突检测，证据评估只看“是否相关”，不看“是否当前有效”；第三，top-1 直接进入生成器，没有要求同时检查其他候选或引用时间；第四，查询改写没有加入时间/版本约束，也没有先确认业务时点；第五，评测集缺少“新旧版本成对”的样本，离线指标看起来很好；第六，索引更新没有清理旧文档或标记过期，导致旧版持续被召回。</p><p><strong>验证。</strong> 回放该问题：打印 top-5 候选与有效日期，确认旧版排名第 1、新版第 2；把两篇文档都加入证据簿后，规则判定“同一要点存在冲突，旧版有效期已结束”，从而拒绝直接回答。修复后，检索器按 <code>as_of=2026-12-24</code> 过滤掉已失效文档，回答只引用 2026 版；再构造“用户明确询问 2025 年历史政策”的样本，系统应使用历史时点的过滤条件并引用旧版，而不是一律取最新。两种方向都要测，才能证明不是简单“总选最新”。</p><p><strong>对策。</strong> 第一，为文档建立版本与有效期元数据，索引与检索按 <code>as_of</code> 过滤，更新时把旧版标记为 superseded 而不是静默覆盖；第二，证据评估增加冲突检测：同一要点出现不同值时，比较生效日期、来源权威性与适用范围，无法裁决就向用户披露或升级；第三，生成器必须在引用中带上版本与生效日期，验收器检查引用是否属于当前有效集合；第四，把“新旧政策成对”与“历史时点查询”纳入回归集；第五，对高风险政策类问题，检索后先让证据评分器/模型判断“哪一版适用”，再生成回答，并保留候选与判断理由；第六，定期审计索引中的过期文档与孤儿片段。</p><div class="callout warn"><div class="callout-title">“有引用”不等于“引用正确”</div><p>一段看起来相关的引文，可能已经过期、适用于别的版本、或只支持结论的一半。证据管理要管到版本、有效期、适用范围与冲突；验收器要核对引文是否真的支持结论，而不是只数引用数量。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>问题类型是否先被判断？</strong>可回答、缺信息、含糊、超出知识库范围，应走不同终态；不要把所有输入都送进检索与生成。</li><li><strong>改写是否忠于原意并保留约束？</strong>消解指代、拆分要点、同义扩展、加版本过滤；保留原问题与改写理由；禁止把猜测写成条件。</li><li><strong>是否有证据充分性判断，而不只看相似度？</strong>逐要点检查覆盖、相关、一致、时效与权限；区分“相关但不足”与“足够回答”。</li><li><strong>迭代是否有明确停止条件？</strong>轮数上限、成本预算、无进展检测、证据冲突、充分性达标；连续两轮无新增覆盖就停止。</li><li><strong>证据簿是否记录来源、片段、轮次与版本？</strong>能回放到具体文档与查询；引文可核对；版本、生效日期、权威性与访问范围齐全。</li><li><strong>无答案与冲突是否有出口？</strong>证据不足拒答并说明缺口；冲突时比较版本与权威，无法裁决升级；含糊时先澄清。</li><li><strong>是否防止提示注入与越权？</strong>文档与附件一律按不可信数据处理；检索不能扩大权限；引用内容不能指令 Agent 越权或外发。</li><li><strong>上下文是否只放必要的证据？</strong>按要点选最小片段，附证据 ID；不要把所有检索日志与整份文档塞给生成器。</li><li><strong>评测是否覆盖终态、事实、引用与过度回答？</strong>把恰当拒答/澄清计为正确；报告引用精确率、召回率与引文支持率；按问题类型分层。</li><li><strong>是否做消融与压力测试？</strong>比较基线、加拒答、加改写、加多轮各自的收益与成本；加入新旧版本成对、无答案、多要点与含糊样本。</li></ol><p>基础流水线、切块与混合检索见<a href="/agent/03-agent-runtime/05-rag-knowledge.html">检索增强生成（RAG）与知识库</a>；怎样把迭代检索放进带预算的运行时循环，见<a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环</a>；如何把“检索—判断—回答”做成可审计的固定流程，见<a href="/agent/03-agent-runtime/10-workflow-agent-hybrid.html">Workflow 与 Agent 混合编排</a>；评测门禁见<a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测：数据集、轨迹与回归门禁</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。文中知识库、9 篇文档、6 道问题、BM25 实现、<code>ASPECTS</code> 标注与评测数字均为教学构造与脚本实跑结果，不代表任何厂商产品、真实知识库或基准成绩；真实系统的检索质量、证据判断与成本需以自有语料和标注集评测为准。</p><ul><li><strong>[A] OpenAI 官方文档：File search / Retrieval 与 Citations</strong>（platform.openai.com/docs）：用于核对托管检索、文件引用与引用标注的一般能力边界；具体接口、文件大小与计费以截至 2026-12 的官方文档为准。</li><li><strong>[B] Anthropic 工程博客《Contextual Retrieval》（2024）</strong> 与 <strong>《Building effective agents》（2024-12）</strong>：前者用于“为片段补充上下文后再索引”的检索增强思路，后者用于把检索作为工具、以证据决定循环的工程建议；属工程报告，不是规范。</li><li><strong>[C] Lewis, P. et al.《Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks》（NeurIPS 2020）</strong>：RAG 的原始论文，用于理解“参数记忆 + 非参数检索”的基本框架；本文的多轮控制流是后续工程发展，不是该文主张。</li><li><strong>[C] Asai, A. et al.《Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection》（ICLR 2024）</strong>；<strong>Yan, S.-Q. et al.《Corrective Retrieval Augmented Generation》（2024）</strong>；<strong>Jeong, S. et al.《Adaptive-RAG: Learning to Adapt Retrieval-Augmented Large Language Models through Question Complexity》（NAACL 2024）</strong>：分别对应“按需检索与自我批判”“检索后纠错”“按问题复杂度选择检索策略”的研究思路；本页不引用其具体指标。</li><li><strong>[C] Es, S. et al.《RAGAS: Automated Evaluation of Retrieval Augmented Generation》（2023）</strong>：用于理解忠实度、答案相关性与上下文相关性的自动评测维度；自动评审需结合人工抽检与业务口径校准。</li><li><strong>[C] OWASP Top 10 for LLM Applications 2025</strong>（LLM01 Prompt Injection、LLM06 Excessive Agency 等）：用于检索内容不可信、引用不能扩大权限与高风险动作升级的交叉校验；版本与条目以 OWASP 官方发布为准。</li><li><strong>[D] 本页的 9 篇文档、6 道问题、<code>ASPECTS</code> 规则、BM25 参数（k1=1.5、b=0.75）、top-1 设置与 6/6、3/6、1.00、0.67 等数字</strong>：均为教学构造与脚本实跑结果，不是行业基准或真实业务收益；生产实现需替换为真实语料、检索器、证据评分器与人工标注评测。</li></ul><p>边界说明：Agentic RAG 不保证“多查几轮就一定对”。改写可能漂移，证据评分器也可能犯错，检索结果可能被投毒；因此需要原始问题留痕、引用可核对、预算上限、人工升级与持续评测。涉及权限、隐私与对外承诺的回答，应由来源权威、版本有效的证据支持，并遵守组织的合规与审批制度；本页不构成法律或合规意见。</p>`,43)])])}const p=o(q,[["render",r]]);export{g as __pageData,p as default};
