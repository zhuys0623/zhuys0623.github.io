import{_ as t,o,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"Embedding 与重排接口：批处理、维度、相似度与 Top-K 校准","description":"检索质量不只取决于模型，也取决于接口契约。本文拆解 embedding 与 rerank 的输入限制、批处理、维度截断、查询与文档前缀、Top-K 校准和验收指标，附可运行的哈希向量召回与重排 Demo，并给出换模型、改维度时的失效反例。","frontmatter":{"title":"Embedding 与重排接口：批处理、维度、相似度与 Top-K 校准","description":"检索质量不只取决于模型，也取决于接口契约。本文拆解 embedding 与 rerank 的输入限制、批处理、维度截断、查询与文档前缀、Top-K 校准和验收指标，附可运行的哈希向量召回与重排 Demo，并给出换模型、改维度时的失效反例。","outline":[2,3]},"headers":[],"relativePath":"agent/02-model-interface/10-embedding-rerank-api.md","filePath":"agent/02-model-interface/10-embedding-rerank-api.md","lastUpdated":1798321525000}'),r={name:"agent/02-model-interface/10-embedding-rerank-api.md"};function a(i,e,s,l,c,g){return o(),n("div",null,[...e[0]||(e[0]=[d(`<header class="doc-head"><div class="eyebrow">Agent · 02 模型接口与上下文 · 检索接口</div><h1>Embedding 与重排接口：批处理、维度、相似度与 Top-K 校准</h1><p class="doc-lead"> 一个 RAG 系统答得不准，团队常先怀疑“模型不够强”，却忽略接口层的几个决定：文档怎么切、批量怎么发、用了哪个前缀、维度是否截断、召回多少候选、重排后留下几条。Embedding 负责把候选捞进来，Rerank 负责把最相关的排到前面；两者是不同工序，也有不同的失败模式。本文从接口契约出发，配可运行 Demo 与验收指标。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-MODEL-10</span><span class="chip">维度：02 · 模型接口与上下文</span><span class="chip tone-brand">对象：RAG 工程 / 检索与评测</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>召回决定上限，重排决定首屏</strong>：重排只能在候选窗口里挑，没被召回的文档不可能被救回来。</li><li><strong>换 embedding 模型或维度，必须重建索引</strong>：新旧向量不在同一空间，混用检索结果是无声的错误。</li><li><strong>分数只在同一请求内有意义</strong>：不要用一个固定的“相关度阈值”跨查询、跨模型判断。</li></ul></div><h2 id="一、召回与重排-两个接口-两道工序" tabindex="-1">一、召回与重排：两个接口，两道工序 <a class="header-anchor" href="#一、召回与重排-两个接口-两道工序" aria-label="Permalink to &quot;一、召回与重排：两个接口，两道工序&quot;">​</a></h2><p>检索通常分两步。第一步用 embedding 把查询与文档各自编码成向量，通过余弦相似度或近似最近邻（ANN）索引快速找出几十条候选；第二步用 rerank 模型把“查询—文档”成对打分，从候选里精排出最相关的几条。前者是双塔（bi-encoder），文档向量可以离线预算并缓存；后者是交叉编码（cross-encoder）或专门的排序接口，每次查询都要对候选逐条打分，延迟与成本更高。</p><p>这个分工决定了两者的优化目标不同。Embedding 要的是<strong>召回率</strong>：真正相关的文档尽量进入候选集；Rerank 要的是<strong>排序质量</strong>：最前面的几条尽量都是有用证据。很多系统只做向量检索，直接把 Top-5 塞进提示词，结果“答案就在第 9 条”却答不对。加一层重排，往往比换更大的生成模型更便宜。</p><div class="table-wrap"><table class="data"><caption>表 1 · Embedding 与 Rerank 的接口差异：分工不同，失败模式也不同</caption><thead><tr><th>维度</th><th>Embedding</th><th>Rerank</th></tr></thead><tbody><tr><td>模型形态</td><td>双塔；查询与文档独立编码</td><td>交叉编码或排序模型；查询与文档联合打分</td></tr><tr><td>调用模式</td><td>文档可离线批处理；查询在线单条</td><td>每次查询带候选文档列表，同步调用</td></tr><tr><td>典型输入限制</td><td>单条约 8k token；单请求有总量与条数上限</td><td>候选条数与总块数有上限；单文档有长度上限</td></tr><tr><td>输出</td><td>固定维度向量（可配置缩短）</td><td>每条文档的索引与相关度分数</td></tr><tr><td>成本与延迟</td><td>批处理摊薄；索引可复用</td><td>随候选条数线性增长；难以跨查询复用</td></tr><tr><td>主要失败</td><td>切块丢失关键句；前缀不匹配；维度截断</td><td>候选窗口太小；分数阈值误用；超长文档被截断</td></tr></tbody></table></div><h2 id="二、embedding-接口契约-输入、批处理、维度与归一化" tabindex="-1">二、Embedding 接口契约：输入、批处理、维度与归一化 <a class="header-anchor" href="#二、embedding-接口契约-输入、批处理、维度与归一化" aria-label="Permalink to &quot;二、Embedding 接口契约：输入、批处理、维度与归一化&quot;">​</a></h2><p>Embedding 接口通常接受字符串或字符串数组，返回等长向量列表。截至 2026-12 的 OpenAI 参考文档给出的限制包括：单条输入不超过模型上限（其 embedding 模型为 8192 token）、单请求合计不超过 300,000 token、数组最多 2,048 项；其他厂商与模型不同，务必按当前文档核对。输入不能为空串；超出单条上限的内容会被截断或报错。</p><p><strong>批处理</strong>是成本与延迟的主要杠杆。文档入库可按几十到几百条一批发送：批太小，请求开销与限流等待占比高；批太大，失败时要重试更多内容，也更容易触发总量上限。工程上记录每条文档的 token 数，按“条数、总 token、单条”三个上限取最小值切批；失败批次做退避重试，并用内容哈希去重。长文档切块要保留标题与章节路径，块间留少量重叠，否则答案会被切断在边界上。</p><p><strong>维度</strong>是另一个常被忽略的接口参数。部分模型支持 <code>dimensions</code> 参数，可在写入时把向量缩短（如从 1536 维降到 512 维）以节省存储与检索成本；这类能力通常与 Matryoshka 训练有关。收益是存储与延迟下降，代价是召回率可能下降。Demo 里把 32 维截到 8 维，Recall@1 从 3/5 掉到 2/5；真实模型通常更稳健，但必须在自己的评测集上验证。若使用点积而非余弦，截断后应重新归一化；预归一化还能让点积直接等于余弦。</p><p><strong>编码格式</strong>与存储也要约定：<code>encoding_format</code> 可指定浮点数组或 base64，后者减少传输体积，但客户端要解码并校验长度；向量入库时记录模型名、版本、维度、归一化方式与时间，索引与这些元数据绑定。一个常见坏味道是“索引里混着两个模型的向量”：相似度数值仍算得出来，却完全不可比。</p><h2 id="三、相似度、前缀与查询-文档不对称" tabindex="-1">三、相似度、前缀与查询/文档不对称 <a class="header-anchor" href="#三、相似度、前缀与查询-文档不对称" aria-label="Permalink to &quot;三、相似度、前缀与查询/文档不对称&quot;">​</a></h2><p>多数向量检索用余弦相似度；如果接口输出已归一化，点积与余弦等价。若自己算，至少保证查询与文档用同一套归一化；不要一条路径归一化、另一条直接用原始向量。距离度量（cosine、dot、L2）要与索引类型、模型训练目标一致；模型若在点积上训练，硬换成欧氏距离可能损失效果。</p><p>更隐蔽的是<strong>查询与文档的不对称</strong>。很多检索模型要求查询加“query: ”、文档加“passage: ”一类前缀；有的接口用 <code>input_type</code> 区分 <code>search_query</code> 与 <code>search_document</code>；有的支持任务指令。查询不带前缀、文档带前缀，或者上线时换了前缀却只重算了查询，都会造成召回下降，而且不会有任何报错。做法很朴素：把前缀/类型写成索引元数据的一部分，入库与查询用同一份配置；改前缀视为“换模型”，必须全量重建索引并跑召回评测。</p><h2 id="四、重排接口-候选窗口、top-n-与分数语义" tabindex="-1">四、重排接口：候选窗口、Top-N 与分数语义 <a class="header-anchor" href="#四、重排接口-候选窗口、top-n-与分数语义" aria-label="Permalink to &quot;四、重排接口：候选窗口、Top-N 与分数语义&quot;">​</a></h2><p>Cohere 的 Rerank 接口是一个典型样本：请求包含 <code>query</code>、<code>documents</code>、<code>model</code> 与 <code>top_n</code>；文档可以是字符串，也可以是带文本字段的对象（可通过 <code>rank_fields</code> 指定排序字段）；返回按相关度从高到低排列的 <code>index</code> 与 <code>relevance_score</code>。其文档建议候选文档数控制在约 1,000 条以内，总块数（文档数乘以每文档块数）小于 10,000；这些是接口的保护上限，不是效果最优值。实际系统常从向量召回 20 到 50 条，重排后留下 5 到 8 条。</p><p>参数上有三处要定。<strong>候选窗口</strong>：窗口太小，真正相关的文档进不来；太大，延迟与费用上升，且重排模型在长列表上的区分度未必更好。Demo 中把窗口从 Top-4 缩到 Top-2，Recall@1 从 5/5 降到 4/5，说明“重排能力”受制于“召回上限”。<strong>Top-N</strong>：交给生成模型的条数取决于上下文预算与噪声容忍度；不是越多越好，多余的片段会稀释证据、增加成本。<strong>分数语义</strong>：重排分数通常只在同一次请求内可比，不同查询的 0.8 与 0.3 不代表同一个“相关度”；若要设阈值，应在标注集上按查询类型分别校准，或使用“分数间隔”（top1 与 top2 的差）判断歧义，而不是拍一个全局数字。</p><h2 id="五、可运行-demo-哈希向量召回与词面重排" tabindex="-1">五、可运行 Demo：哈希向量召回与词面重排 <a class="header-anchor" href="#五、可运行-demo-哈希向量召回与词面重排" aria-label="Permalink to &quot;五、可运行 Demo：哈希向量召回与词面重排&quot;">​</a></h2><p>下面用纯 Python 演示接口流程：6 条中文文档、5 条查询、32 维字符二元组哈希向量、批大小 4，以及一个“向量相似度 + 字符重叠”的玩具重排器。它不是真实 embedding 模型，只用于展示批处理、候选窗口、维度截断与重排的机制，不能代表任何模型的实际效果。</p><pre><code>import math

DOCS = [
    (&quot;D1&quot;, &quot;退款到账时间取决于银行清算，通常三到五个工作日，节假日顺延&quot;),
    (&quot;D2&quot;, &quot;发票抬头可以在订单详情页修改，已开票的订单需联系客服重开&quot;),
    (&quot;D3&quot;, &quot;修改收货地址仅在未发货前允许，已发货后无法更改&quot;),
    (&quot;D4&quot;, &quot;会员积分满一百可抵扣一元，积分有效期为十二个月&quot;),
    (&quot;D5&quot;, &quot;企业账号退款需提供对公账户与开户行信息，审核后原路退回&quot;),
    (&quot;D6&quot;, &quot;物流延迟可申请运费补偿，需上传签收异常凭证&quot;),
]
QUERIES = [
    (&quot;Q1&quot;, &quot;退款多久能到账&quot;, &quot;D1&quot;),
    (&quot;Q2&quot;, &quot;怎么修改发票抬头&quot;, &quot;D2&quot;),
    (&quot;Q3&quot;, &quot;已经发货还能改收货地址吗&quot;, &quot;D3&quot;),
    (&quot;Q4&quot;, &quot;积分怎么抵扣&quot;, &quot;D4&quot;),
    (&quot;Q5&quot;, &quot;企业退款要什么账户&quot;, &quot;D5&quot;),
]
DIM, BATCH_SIZE = 32, 4

def grams(text):
    text = &quot;&quot;.join(ch for ch in text if ch.isalnum())
    return [text[i:i + 2] for i in range(len(text) - 1)] or [text]

def signed_hash(g):
    h = 0
    for ch in g:
        h = (h * 131 + ord(ch)) &amp; 0xFFFFFFFF
    return h

def embed(text, dim=DIM):
    vec = [0.0] * dim
    for g in grams(text):
        h = signed_hash(g)
        vec[h % dim] += 1.0 if (h &gt;&gt; 8) &amp; 1 else -1.0
    norm = math.sqrt(sum(x * x for x in vec)) or 1.0
    return [x / norm for x in vec]

def cosine(a, b):
    return sum(x * y for x, y in zip(a, b))

def overlap(query, doc):
    q, d = set(grams(query)), set(grams(doc))
    return len(q &amp; d) / len(q)

def rerank_score(qv, q, doc):
    return 0.4 * cosine(qv, embed(doc)) + 0.6 * overlap(q, doc)

def recall_at_1(score_fn):
    hits = 0
    for qid, q, gold in QUERIES:
        ranked = sorted(DOCS, key=lambda d: score_fn(q, d[1]), reverse=True)
        hits += ranked[0][0] == gold
    return hits

def rerank_recall(window):
    hits = 0
    for qid, q, gold in QUERIES:
        qv = embed(q)
        top = sorted(DOCS, key=lambda d: cosine(qv, embed(d[1])), reverse=True)[:window]
        best = sorted(top, key=lambda d: rerank_score(qv, q, d[1]), reverse=True)[0]
        hits += best[0] == gold
    return hits

batches = [DOCS[i:i + BATCH_SIZE] for i in range(0, len(DOCS), BATCH_SIZE)]
print(f&quot;文档 {len(DOCS)} 条，批大小 {BATCH_SIZE} -&gt; {len(batches)} 批；查询 {len(QUERIES)} 条；维度 {DIM}&quot;)
print(&quot;查询  向量 Top-1   重排 Top-1   正确答案   重排是否命中&quot;)
v_hits = r_hits = 0
for qid, q, gold in QUERIES:
    qv = embed(q)
    ranked = sorted(DOCS, key=lambda d: cosine(qv, embed(d[1])), reverse=True)
    top = ranked[:4]
    reranked = sorted(top, key=lambda d: rerank_score(qv, q, d[1]), reverse=True)
    hit = reranked[0][0] == gold
    v_hits += ranked[0][0] == gold
    r_hits += hit
    print(f&quot;{qid}    {ranked[0][0]} ({cosine(qv, embed(ranked[0][1])):.2f})   {reranked[0][0]} ({rerank_score(qv, q, reranked[0][1]):.2f})        {gold}       {&#39;是&#39; if hit else &#39;否&#39;}&quot;)
print(f&quot;向量召回: recall@1 = {v_hits}/{len(QUERIES)}&quot;)
print(f&quot;重排后:   recall@1 = {r_hits}/{len(QUERIES)}（候选窗口 Top-4）&quot;)
print(f&quot;候选窗口 Top-2: recall@1 = {rerank_recall(2)}/{len(QUERIES)}&quot;)
print(f&quot;截断到 8 维: recall@1 = {recall_at_1(lambda q, d: cosine(embed(q, 8), embed(d, 8)))}/{len(QUERIES)}&quot;)</code></pre><p>实际运行输出（Python 3.12，仅标准库）如下：</p><pre><code>文档 6 条，批大小 4 -&gt; 2 批；查询 5 条；维度 32
查询  向量 Top-1   重排 Top-1   正确答案   重排是否命中
Q1    D2 (0.29)   D1 (0.26)        D1       是
Q2    D2 (0.20)   D2 (0.42)        D2       是
Q3    D3 (0.58)   D3 (0.50)        D3       是
Q4    D4 (0.26)   D4 (0.34)        D4       是
Q5    D1 (0.31)   D5 (0.27)        D5       是
向量召回: recall@1 = 3/5
重排后:   recall@1 = 5/5（候选窗口 Top-4）
候选窗口 Top-2: recall@1 = 4/5
截断到 8 维: recall@1 = 2/5</code></pre><p>这个玩具实验读出四点。第一，<strong>向量召回只有 3/5，重排后到 5/5</strong>：Q1 的向量 Top-1 是 D2，Q5 是 D1，但真正相关的 D1、D5 都在候选窗口里，重排用词面重叠把顺序纠正过来。第二，<strong>窗口决定天花板</strong>：把候选窗口从 Top-4 缩到 Top-2，Q5 的 D5 被挡在外面，Recall@1 回落到 4/5；再好的重排也无法救回未召回的文档。第三，<strong>维度截断会损失召回</strong>：从 32 维截到 8 维，Recall@1 降到 2/5；真实模型通常更平稳，但“免费降维”必须在自己的数据上验证。第四，<strong>哈希向量不是语义模型</strong>：它只按字符重叠，不能理解同义改写；真实 embedding 会好得多，但接口流程与失败模式相同。</p><h2 id="六、top-k-校准与验收指标" tabindex="-1">六、Top-K 校准与验收指标 <a class="header-anchor" href="#六、top-k-校准与验收指标" aria-label="Permalink to &quot;六、Top-K 校准与验收指标&quot;">​</a></h2><p>检索验收不能只看“感觉答案好了”。建议准备 100 到 300 条带标注查询：每条标出至少一条能回答问题的文档（gold），按业务类型分层（政策、订单、售后、账号），离线比较不同切块、embedding 模型、维度、候选窗口与重排模型。下表给出常用指标。</p><div class="table-wrap"><table class="data"><caption>表 2 · 检索验收指标：召回看覆盖，排序看首屏，线上看空结果与延迟</caption><thead><tr><th>指标</th><th>定义</th><th>回答什么</th><th>使用建议</th></tr></thead><tbody><tr><td>Recall@k</td><td>gold 文档出现在前 k 条的比例</td><td>候选窗口是否装得下答案</td><td>重点看 k 等于候选窗口；分任务类型统计</td></tr><tr><td>MRR</td><td>第一条 gold 排名倒数的平均值</td><td>首条有多相关</td><td>首屏只有 1 到 2 条时关注</td></tr><tr><td>nDCG@k</td><td>考虑多级相关性与位置的折损累计增益</td><td>多条证据的排序质量</td><td>有分级标注时用；需定义相关性等级</td></tr><tr><td>空结果率</td><td>无结果或低于阈值的查询占比</td><td>拒答与兜底是否合理</td><td>与转人工、澄清联动</td></tr><tr><td>分数间隔</td><td>top1 与 top2 的重排分差</td><td>首条是否明显领先</td><td>低间隔触发复核；阈值按类型校准</td></tr><tr><td>p95 延迟与成本</td><td>召回到重排的端到端时间与费用</td><td>窗口与候选数是否可承受</td><td>并发下测；与候选条数一起看曲线</td></tr></tbody></table></div><p>Top-K 的选择是覆盖、噪声与成本的三角。候选窗口以 Recall@k 达到平台为准：从 Top-20 加到 Top-50，若 Recall 只涨 1 个百分点而重排成本翻倍，就不划算。最终交给模型的条数看 nDCG@k 与下游答案质量：多塞几条常常不会更准。分数间隔可做成运行时信号：top1 与 top2 接近且问题涉及金额或政策时，触发澄清或转人工；阈值按查询类型分别校准。关于上游检索，见 <a href="/agent/03-agent-runtime/05-rag-knowledge.html">RAG 与知识库</a>；关于迭代检索，见 <a href="/agent/03-agent-runtime/09-agentic-rag.html">Agentic RAG</a>。</p><h2 id="七、失效反例-换了模型没重建索引" tabindex="-1">七、失效反例：换了模型没重建索引 <a class="header-anchor" href="#七、失效反例-换了模型没重建索引" aria-label="Permalink to &quot;七、失效反例：换了模型没重建索引&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：向量都是 1536 维，相似度却“不对了”</div><ul><li><strong>现象</strong>：某知识库把 embedding 模型升级到新版本，维度同为 1536，服务用新模型编码查询，但离线索引未重建。上线后 grounded answer 率从 84% 掉到 61%，检索仍能返回结果，没有报错。</li><li><strong>根因</strong>：新旧模型向量空间不可比；线上指标按“有召回条数”统计，而不是按“gold 是否命中”；评测集只在升级前跑过，升级后没有回归。</li><li><strong>验证</strong>：在 120 条标注查询上重跑 Recall@10，从 0.91 掉到 0.54；用新模型全量重算后回到 0.93；旧索引里还有 7% 的前缀与查询不一致。</li><li><strong>对策</strong>：索引元数据绑定模型、维度、前缀与切块版本；升级走“全量重建 + 影子索引 + 离线评测 + 灰度切换”；上线后监控空结果率与 Top-1 分数分布；回滚保留旧索引快照。</li></ul></div><p>第二个反例是<strong>把重排当过滤器</strong>：先对所有文档做重排，再按一个“相关性 0.7 以上”的全局阈值过滤，结果不同查询的分数分布差异巨大，有的查询全军覆没、有的混入噪声。更稳妥的是只在候选窗口内做相对排序，用窗口内的间隔与标注集校准决定保留条数；阈值若要跨查询使用，必须按查询类型与标注集校准并持续监控。第三个反例是<strong>切块过大</strong>：单块 3,000 token，看似“保留更多上下文”，实际超过 embedding 输入上限的部分被截断，或关键句被稀释；应按语义边界切成 300 到 800 token 左右，并在评测集上比较不同块大小。</p><h2 id="八、检查清单" tabindex="-1">八、检查清单 <a class="header-anchor" href="#八、检查清单" aria-label="Permalink to &quot;八、检查清单&quot;">​</a></h2><ol class="steps"><li><strong>写清索引元数据</strong>：embedding 模型与版本、维度、归一化、前缀、切块规则与时间。</li><li><strong>批处理可控</strong>：按条数、总 token、单条上限切批；失败重试有退避；内容哈希去重。</li><li><strong>切块保留边界</strong>：按语义与标题层级切；留少量重叠；记录块所属文档与章节。</li><li><strong>前缀与类型一致</strong>：查询与文档用同一份前缀/\`input_type\` 配置；变更视为换模型并重建索引。</li><li><strong>维度变更先评测</strong>：降维前在标注集比较 Recall@k 与 nDCG；点积路径重新归一化。</li><li><strong>设候选窗口与 Top-N</strong>：以 Recall 平台定窗口、以 nDCG 与上下文预算定 Top-N。</li><li><strong>分数阈值按类型校准</strong>：不用全局阈值；用分数间隔、空结果率与转人工联动。</li><li><strong>重排有降级</strong>：超时或失败时回退到向量顺序；记录降级率与 index 映射。</li><li><strong>离线评测可复跑</strong>：固定查询集与 gold，分层报告 Recall@k、MRR、nDCG、空结果率与 p95。</li><li><strong>升级走影子索引</strong>：新旧索引并行、回放评测、灰度流量、保留回滚快照。</li></ol><p>检索接口的优化很少靠“换个更贵的模型”一步到位。多数时候，把切块、前缀、维度、候选窗口、分数语义与评测集这六件事做对，收益比换模型更大、更稳定。尤其记住：embedding 与 rerank 是两个接口、两道工序，必须分别验收，再用端到端答案质量确认组合效果。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> OpenAI，Embeddings API 参考（Create embeddings），<code>developers.openai.com/api/reference/resources/embeddings/methods/create</code>，截至 2026-12。用于输入结构、单条与单请求 token 上限、数组条数、<code>dimensions</code> 与 <code>encoding_format</code>；具体数值随模型变化。</li><li><strong>[A]</strong> Cohere，“An Overview of Cohere&#39;s Rerank Model”与 Rerank API 参考，<code>docs.cohere.com/docs/rerank-overview</code>，截至 2026-12。用于 <code>query</code>、<code>documents</code>、<code>top_n</code>、<code>rank_fields</code>、返回的索引与分数，以及候选与总块数上限。</li><li><strong>[B]</strong> OpenAI (2024-01)，“New embedding models and API updates”，OpenAI Blog。用于 <code>text-embedding-3</code> 系列的可配置维度与 Matryoshka 表示思路。</li><li><strong>[C]</strong> Reimers, N., Gurevych, I. (2019)，“Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks”，EMNLP 2019。用于双塔检索与交叉编码的架构差异。</li><li><strong>[C]</strong> Nogueira, R., Cho, K. (2019)，“Passage Re-ranking with BERT”，arXiv:1901.04085。用于 rerank 阶段对候选重排的思路。</li><li><strong>[C]</strong> Wang, L. et al. (2022)，“Text Embeddings by Weakly-Supervised Contrastive Pre-training”（E5），arXiv:2212.03533。用于查询/文档前缀与对比训练的背景；具体前缀要求以模型卡为准。</li><li><strong>[C]</strong> Thakur, N. et al. (2021)，“BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of Information Retrieval Models”，NeurIPS 2021。用于在多样任务上评测检索、而非只看单一数据集的思路。</li><li><strong>[D]</strong> 本文的 6 条文档、5 条查询、32 维哈希向量、重排权重与 3/5、5/5、2/5 等数字均为作者构造的机制演示，不是真实 embedding 模型或业务基准；候选上限、切块大小与指标阈值属于工程建议。</li></ul><p>边界说明：不同厂商的 embedding 与 rerank 接口在字段、limit、计费、返回格式上差异很大；本文对字段的描述以 2026-12 公开文档为参照，落地前须核对所用模型版本。语义检索效果受语言、领域、切块、标注质量影响，Demo 的字符哈希向量不具备语义理解能力，不能用于选型。候选条数、维度与阈值需按业务评测集校准；文中的 1,000 条候选、300 到 800 token 切块是经验起点，不是硬性标准。涉及数据出境、隐私或第三方内容时，还需遵循组织的数据治理要求。</p>`,36)])])}const h=t(r,[["render",a]]);export{u as __pageData,h as default};
