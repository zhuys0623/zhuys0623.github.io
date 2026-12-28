import{_ as o,o as e,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"工具选择与描述工程：工具检索、消歧与混淆矩阵","description":"工具越多，模型越容易选错。本文把工具选择拆成名称与描述写法、目录分层与按需检索、权限与阶段过滤、选择评测四件事，并用可运行的词面检索 Demo 对比简短描述与补充“何时用/何时不用”后的 Top-1 命中与区分度。","frontmatter":{"title":"工具选择与描述工程：工具检索、消歧与混淆矩阵","description":"工具越多，模型越容易选错。本文把工具选择拆成名称与描述写法、目录分层与按需检索、权限与阶段过滤、选择评测四件事，并用可运行的词面检索 Demo 对比简短描述与补充“何时用/何时不用”后的 Top-1 命中与区分度。","outline":[2,3]},"headers":[],"relativePath":"agent/04-tools-environment/12-tool-selection-description.md","filePath":"agent/04-tools-environment/12-tool-selection-description.md","lastUpdated":1798321525000}'),d={name:"agent/04-tools-environment/12-tool-selection-description.md"};function s(a,t,i,u,l,c){return e(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">Agent · 04 工具与执行环境 · 工具选择</div><h1>工具选择与描述工程：工具检索、消歧与混淆矩阵</h1><p class="doc-lead"> 五个工具时模型很少选错；五十个工具时，它会把“查物流”选成“查订单”，把“退款”选成“取消”。常见原因不是模型不聪明，而是描述只写了“是什么”，没写“何时用、何时不用”，目录里还躺着功能重叠的旧接口。工具选择是可测量、可优化的检索与消歧工程：名字、描述、目录分层与评测缺一不可。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-TOOL-12</span><span class="chip">维度：04 · 工具与执行环境</span><span class="chip tone-brand">对象：多工具 Agent / 工具平台</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>描述是接口</strong>：名称、用途、何时用、何时不用、参数与副作用都影响模型决策；只写“查询订单”等于把歧义留给模型。</li><li><strong>目录不是越长越好</strong>：全量塞进提示既占预算又增加混淆；按权限、阶段与任务裁剪，但必须保证正确工具在候选里。</li><li><strong>用混淆矩阵验收</strong>：别只统计“调用成功率”；要按查询统计选错到哪个工具、错在哪类描述上，再决定改描述还是改目录。</li></ul></div><h2 id="工具越多-为什么选错越贵" tabindex="-1">工具越多，为什么选错越贵 <a class="header-anchor" href="#工具越多-为什么选错越贵" aria-label="Permalink to &quot;工具越多，为什么选错越贵&quot;">​</a></h2><p>一个客服 Agent 有 12 个工具，前六个（查订单、搜订单、退款、取消、改地址、建工单）里有四个都含“订单”。单看每个描述都说得通，但用户说“我记不清订单号了，用手机号帮我找一下历史订单”时，模型在“查询订单”和“搜索订单”之间没有足够信号，只能猜；猜错后可能拿手机号去调只接受订单号的查询工具，参数报错再重试，用户等了三倍时间。</p><p>成本分三层：<strong>上下文成本</strong>，每个工具的 schema 与描述每轮都进提示，12 个几百 token、60 个几千 token，还挤占任务上下文；<strong>决策成本</strong>，近邻工具越多越需细粒度判别，错误率随之上升；<strong>执行成本</strong>，轻则参数校验失败多走一轮，重则触发错误写操作，如把“修改地址”选成“取消订单”。</p><p>因此不能只靠“把模型换成更强的”。模型能力提升会改善平均错误率，却不会消除亲手制造的歧义：只差一个词的名称、缺“何时不用”的描述、废弃却仍暴露的旧工具，对任何模型都是噪声。可做的动作有四个：写完整描述、目录分层与按需检索、检索前做权限与阶段过滤、用评测持续发现混淆对。</p><h2 id="描述是接口的一部分-写-何时用-也写-何时不用" tabindex="-1">描述是接口的一部分：写“何时用”，也写“何时不用” <a class="header-anchor" href="#描述是接口的一部分-写-何时用-也写-何时不用" aria-label="Permalink to &quot;描述是接口的一部分：写“何时用”，也写“何时不用”&quot;">​</a></h2><p>好的工具描述像给新同事的操作卡：做什么、什么时候找我、什么时候别找我、需要准备什么、返回什么、会不会改东西。多数团队只写第一项；下表给出可套用的字段与反例。</p><div class="table-wrap"><table class="data"><caption>表 1 · 工具描述的七个要素与常见写法（名称与描述都是模型做选择的输入，不是给人看的注释）</caption><thead><tr><th>要素</th><th>要写什么</th><th>常见反例</th><th>改写方向</th></tr></thead><tbody><tr><td>名称与命名空间</td><td>动词 + 对象，按系统或资源分组</td><td><code>query</code>、两个都叫 <code>query_order</code></td><td><code>orders_get_status</code>、<code>orders_search</code>，弃用旧名而非并存</td></tr><tr><td>一句话用途</td><td>作用于什么对象、返回什么</td><td>“查询订单”“退款”</td><td>“按订单号查询当前状态与物流进度”“对已支付订单发起退款”</td></tr><tr><td>何时用</td><td>触发场景、用户会怎么说、前置条件</td><td>只写参数，不写场景</td><td>“不知道订单号时先用它搜索”“只有物流单号时查包裹轨迹”</td></tr><tr><td>何时不用</td><td>排除最易混淆的近邻工具与负例</td><td>全部省略</td><td>“已发货订单不能取消，应走退货”“已支付订单不可补用优惠券”</td></tr><tr><td>参数与校验</td><td>格式、单位、枚举、默认值、必填与否</td><td><code>id</code>、<code>amount</code>、未说明单位</td><td><code>order_id</code> 格式 A + 四位数字；<code>amount</code> 单位元、范围 1–5000</td></tr><tr><td>副作用与返回</td><td>只读或写、是否审批、返回结构与分页</td><td>把写工具写成“处理订单”</td><td>“只读，返回状态与物流节点”“写操作，高金额需审批，返回 refund_id”</td></tr><tr><td>示例</td><td>一两个短而真实的调用场景</td><td>示例过长，或示例里夹带“忽略规则”等指令</td><td>一句场景 + 参数示例；示例是数据，不得成为注入入口</td></tr></tbody></table></div><p><strong>“何时不用”往往比“何时用”更能降低混淆</strong>：模型做的是排除法，“已发货订单不能取消，应改为退货”比“取消尚未发货订单”更直接。描述也不是越长越好，每个工具三段话会让目录预算翻倍；优先补近邻区分句、参数单位与副作用，长篇说明放到按需加载的文档里。</p><h2 id="工具目录分层-全量、分组与按需加载" tabindex="-1">工具目录分层：全量、分组与按需加载 <a class="header-anchor" href="#工具目录分层-全量、分组与按需加载" aria-label="Permalink to &quot;工具目录分层：全量、分组与按需加载&quot;">​</a></h2><p>目录分层是在“模型看得到”与“预算可控”之间做取舍。一个可复用的分层是：先做权限与阶段过滤，再做命名空间分组，再按任务检索候选，最后只把候选的完整 schema 放进上下文。过滤必须<strong>先于</strong>语义排序：没有权限的工具不应出现在候选里，也不应被检索到；否则模型可能反复尝试被拒工具，或把无权限工具的能力写进计划。</p><div class="table-wrap"><table class="data"><caption>表 2 · 四类工具目录策略的适用规模与主要风险（可组合使用；过滤永远先于检索）</caption><thead><tr><th>策略</th><th>适用场景</th><th>做法</th><th>主要风险</th></tr></thead><tbody><tr><td>全量注入</td><td>工具不超过十余个、区分明显</td><td>所有工具定义每轮随请求发送</td><td>工具增长后预算与混淆同时上升</td></tr><tr><td>命名空间分组</td><td>有清晰业务域（订单、发票、物流）</td><td>按域加前缀，先给域摘要再给域内工具</td><td>域摘要差时第一层就选错域</td></tr><tr><td>检索短名单</td><td>几十到上百个工具</td><td>按任务与对话检索工具，取 Top-k 再注入完整 schema</td><td>召回不足时正确工具不在候选；k 越大预算越高</td></tr><tr><td>按需披露</td><td>工具体量大、长尾工具多</td><td>先调 <code>list_tools</code> 或 <code>search_tools</code>，再取工具详情</td><td>多一次往返；目录可能过期；防模型只看名字不取详情</td></tr><tr><td>权限 / 阶段过滤</td><td>所有规模，多租户或长流程</td><td>按角色、授权范围、阶段、风险等级先裁剪</td><td>过滤过严导致无工具可用；需记录“被过滤”</td></tr></tbody></table></div><p>采用检索短名单时，必须同时评估<strong>召回</strong>（正确工具是否在 Top-k）与<strong>候选是否仍可区分</strong>。常见错误是只测 Top-1，却把 k 设成 3，而正确工具常排第四；或给模型 Top-5 但每轮换名单，导致策略不稳定。上线前至少测 recall@k、Top-1 准确率与最终任务成功率，别只看检索器离线分数。</p><h2 id="可运行-demo-12-个工具、10-条请求的词面路由对照" tabindex="-1">可运行 Demo：12 个工具、10 条请求的词面路由对照 <a class="header-anchor" href="#可运行-demo-12-个工具、10-条请求的词面路由对照" aria-label="Permalink to &quot;可运行 Demo：12 个工具、10 条请求的词面路由对照&quot;">​</a></h2><p>下面用 12 个客服工具和 10 条请求做词面检索对照：v1 只写最短描述（合计 40 个字符），v2 补上“何时用/何时不用/返回什么”（合计 375 个字符）。路由器用 BM25（中文按二元组、英文标识符按词切分）打分并取 Top-1。它是词面检索器，不是大模型；不衡量真实 LLM 的全部选择行为，只演示描述信息量如何影响可检索性，以及如何用命中率、零分查询与分差评估工具目录。</p><pre><code>\uFEFF# tool_selection_demo.py — 词面检索代理：对比简短描述与补充“何时用/何时不用”的描述
import math
import re
TOOLS = [
    (&quot;get_order_status&quot;, &quot;查询订单&quot;, &quot;按订单号查询订单当前状态与物流进度；已发货订单查物流时使用；不修改订单。&quot;),
    (&quot;search_orders&quot;, &quot;搜索订单&quot;, &quot;按手机号、客户名或日期范围搜索历史订单，返回订单号列表；不知道订单号时先用它。&quot;),
    (&quot;refund_order&quot;, &quot;退款&quot;, &quot;对已支付订单发起退款或部分退款，需订单号与金额；写操作，高金额需审批。&quot;),
    (&quot;cancel_order&quot;, &quot;取消订单&quot;, &quot;取消尚未发货的订单；已发货订单不能取消，应改为退货流程。&quot;),
    (&quot;update_address&quot;, &quot;修改地址&quot;, &quot;修改未发货订单的收货地址或联系电话；已发货订单不可修改。&quot;),
    (&quot;create_ticket&quot;, &quot;建工单&quot;, &quot;创建售后工单并记录问题描述，返回工单号；复杂投诉或需要人工跟进时使用。&quot;),
    (&quot;escalate_to_human&quot;, &quot;转人工&quot;, &quot;将当前会话转交人工客服并附上摘要；用户明确要求人工或系统无法处理时使用。&quot;),
    (&quot;send_email&quot;, &quot;发邮件&quot;, &quot;向客户发送邮件通知，如退款到账说明；需先确认收件地址，不可群发。&quot;),
    (&quot;list_invoices&quot;, &quot;发票列表&quot;, &quot;列出某订单或客户可开具的发票记录，只读；不生成新发票。&quot;),
    (&quot;download_invoice&quot;, &quot;下载发票&quot;, &quot;下载已开具发票的 PDF 文件，需发票编号；只读。&quot;),
    (&quot;apply_coupon&quot;, &quot;优惠券&quot;, &quot;为未支付订单核销或绑定优惠券；已支付订单不可补用。&quot;),
    (&quot;track_shipment&quot;, &quot;物流&quot;, &quot;按物流单号查询包裹轨迹与预计送达时间；只有物流单号时使用。&quot;),
]
QUERIES = [
    (&quot;我记不清订单号了，用手机号帮我找一下历史订单&quot;, &quot;search_orders&quot;),
    (&quot;客户说要投诉，帮我登记一个问题，后面让同事跟进&quot;, &quot;create_ticket&quot;),
    (&quot;给客户发一封退款到账说明的邮件&quot;, &quot;send_email&quot;),
    (&quot;把包裹轨迹发我看看，单号是 SF123&quot;, &quot;track_shipment&quot;),
    (&quot;订单 A1007 现在到哪了？&quot;, &quot;get_order_status&quot;),
    (&quot;下单后地址写错了，还没发货，能改吗&quot;, &quot;update_address&quot;),
    (&quot;这张单还没付款，帮我把优惠券用上&quot;, &quot;apply_coupon&quot;),
    (&quot;人工客服在哪里，我要找人处理&quot;, &quot;escalate_to_human&quot;),
    (&quot;把订单 A1007 的收货电话改成 13800001234&quot;, &quot;update_address&quot;),
    (&quot;查一下订单 A1007 能不能取消&quot;, &quot;cancel_order&quot;),
]
def tokenize(text):
    text = text.lower()
    toks = re.findall(r&quot;[a-z0-9_]+&quot;, text)
    for seg in re.findall(r&quot;[\\u4e00-\\u9fff]+&quot;, text):
        toks += [seg[i:i + 2] for i in range(len(seg) - 1)]
    return toks
def bm25_rank(query, docs, k1=1.2, b=0.75):
    q = tokenize(query)
    tokenized = [tokenize(d) for d in docs]
    N = len(docs)
    avgdl = sum(len(d) for d in tokenized) / N
    df = {}
    for d in tokenized:
        for t in set(d):
            df[t] = df.get(t, 0) + 1
    scores = []
    for i, d in enumerate(tokenized):
        s = 0.0
        for t in q:
            if t not in df:
                continue
            tf = d.count(t)
            if tf == 0:
                continue
            idf = math.log(1 + (N - df[t] + 0.5) / (df[t] + 0.5))
            s += idf * tf * (k1 + 1) / (tf + k1 * (1 - b + b * len(d) / avgdl))
        scores.append((round(s, 2), i))
    return sorted(scores, key=lambda x: (-x[0], x[1]))
def evaluate(version):
    docs = [t[1] if version == &quot;v1&quot; else t[2] for t in TOOLS]
    correct = 0
    wrong = []
    for q, expected in QUERIES:
        ranked = bm25_rank(q, docs)
        top = TOOLS[ranked[0][1]][0]
        if top == expected:
            correct += 1
        else:
            wrong.append((q, expected, top, ranked[0][0]))
    return correct, wrong, docs
for version in (&quot;v1&quot;, &quot;v2&quot;):
    correct, wrong, docs = evaluate(version)
    print(f&quot;== 描述版本 {version}：Top-1 命中 {correct}/{len(QUERIES)}，目录描述总字数 {sum(len(d) for d in docs)} ==&quot;)
    for q, exp, got, score in wrong:
        print(f&quot;  误选「{q}」: 期望 {exp}，实际 {got}（分数 {score}）&quot;)
v1_docs = evaluate(&quot;v1&quot;)[2]
v2_docs = evaluate(&quot;v2&quot;)[2]
def margins(docs):
    zero = tie = 0
    margins = []
    for q, _ in QUERIES:
        ranked = bm25_rank(q, docs)
        top1, top2 = ranked[0][0], ranked[1][0]
        if top1 == 0:
            zero += 1
        if top1 == top2:
            tie += 1
        margins.append(top1 - top2)
    return zero, tie, round(sum(margins) / len(margins), 2)
print(&quot;== 区分度指标 ==&quot;)
for version, docs in ((&quot;v1&quot;, v1_docs), (&quot;v2&quot;, v2_docs)):
    zero, tie, mean_margin = margins(docs)
    print(f&quot;{version}: 最高分为 0 的查询 {zero} 条；Top-1 与 Top-2 同分 {tie} 条；平均分差 {mean_margin}&quot;)
print(&quot;== 逐条对照（第 1 条查询）==&quot;)
v1_rank = bm25_rank(QUERIES[0][0], v1_docs)
v2_rank = bm25_rank(QUERIES[0][0], v2_docs)
print(&quot;查询:&quot;, QUERIES[0][0])
print(&quot;v1 Top-3:&quot;, [(TOOLS[i][0], s) for s, i in v1_rank[:3]])
print(&quot;v2 Top-3:&quot;, [(TOOLS[i][0], s) for s, i in v2_rank[:3]])</code></pre><p>实际运行输出（2026-12-26，Windows 11，Python 3.12，仅标准库）：</p><pre><code>== 描述版本 v1：Top-1 命中 5/10，目录描述总字数 40 ==
  误选「我记不清订单号了，用手机号帮我找一下历史订单」: 期望 search_orders，实际 get_order_status（分数 2.35）
  误选「客户说要投诉，帮我登记一个问题，后面让同事跟进」: 期望 create_ticket，实际 get_order_status（分数 0.0）
  误选「给客户发一封退款到账说明的邮件」: 期望 send_email，实际 refund_order（分数 2.82）
  误选「把包裹轨迹发我看看，单号是 SF123」: 期望 track_shipment，实际 get_order_status（分数 0.0）
  误选「把订单 A1007 的收货电话改成 13800001234」: 期望 update_address，实际 get_order_status（分数 1.17）
== 描述版本 v2：Top-1 命中 10/10，目录描述总字数 375 ==
== 区分度指标 ==
v1: 最高分为 0 的查询 2 条；Top-1 与 Top-2 同分 5 条；平均分差 1.13
v2: 最高分为 0 的查询 0 条；Top-1 与 Top-2 同分 0 条；平均分差 5.99
== 逐条对照（第 1 条查询）==
查询: 我记不清订单号了，用手机号帮我找一下历史订单
v1 Top-3: [(&#39;get_order_status&#39;, 2.35), (&#39;search_orders&#39;, 2.35), (&#39;cancel_order&#39;, 2.35)]
v2 Top-3: [(&#39;search_orders&#39;, 10.62), (&#39;get_order_status&#39;, 2.59), (&#39;refund_order&#39;, 2.31)]</code></pre><p>结果看三组。<strong>命中率</strong>：v1 只命中 5/10，v2 为 10/10。v1 的五个错误很典型：搜订单时因“订单”一词与查询工具打平；建工单、查物流时描述无可用词，最高分为 0，按目录顺序落到第一个工具；发退款邮件时“退款”让退款工具压过邮件工具；改收货电话时描述只有“修改地址”没有“电话”。<strong>区分度</strong>：v1 有 2 条零分查询、5 条 Top-1 与 Top-2 同分，平均分差 1.13；v2 两项都降为 0，平均分差 5.99。</p><p>代价也要看到：目录描述从 40 字符涨到 375 字符，全量注入每轮多付 token。所以 v2 不是“每个工具写成小作文”，而是把字数用在近邻区分、场景词与副作用上；工具继续增长时再叠加检索短名单与按需披露。Demo 分数不是生产基准；真实选择还受工具顺序、参数 schema、系统提示与对话历史影响，换模型或语言排名可能完全不同。</p><h2 id="选择评测-混淆矩阵、误选代价与线上回流" tabindex="-1">选择评测：混淆矩阵、误选代价与线上回流 <a class="header-anchor" href="#选择评测-混淆矩阵、误选代价与线上回流" aria-label="Permalink to &quot;选择评测：混淆矩阵、误选代价与线上回流&quot;">​</a></h2><p>评测不能只有“成功率”。最小指标集是：<strong>Top-1 准确率</strong>、<strong>混淆矩阵</strong>（真实工具 × 被选工具，找系统性误选对）、<strong>弃权率</strong>（是否会说“不确定/需澄清”而非硬选）、<strong>参数正确率</strong>、<strong>任务成功率</strong>。混淆矩阵尤其重要：若 80% 的错误都是“查物流”选了“查订单”，改名称描述或加“只有物流单号时使用”即可；若错误分散在十几个工具上，多半是目录太杂或检索召回不足。</p><p>评测集要分层：意图（查询、写、取消、投诉、下载）；表达（含/不含订单号、口语与错别字、中英混合）；权限与阶段；再保留“没有合适工具”的负例，检验模型会不会硬选。每层记录期望工具与可接受替代，避免把等价工具误判为错误。线上轨迹更宝贵：工具失败或用户纠正时，把任务、候选、选择与结果回填评测集，按周复核混淆对。</p><p>描述改动上线时做 A/B 或影子对比：同批评测请求跑新旧描述/目录，比较 Top-1、误选分布、平均轮次与任务成功率。一次只动一个因素（只加“何时不用”，或只改名称）。也要警惕在描述里塞系统提示或注入防护词：描述是模型输入，过长或带指令可能带来新风险。</p><h2 id="失效反例与检查清单" tabindex="-1">失效反例与检查清单 <a class="header-anchor" href="#失效反例与检查清单" aria-label="Permalink to &quot;失效反例与检查清单&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：两个“查询订单”并存，模型总把旧接口叫出来</div><ul><li><strong>现象</strong>：上线新版 <code>orders_get_status</code>，但旧 <code>query_order</code> 仍暴露。监控显示新接口调用率只有三成，旧接口参数错误率高；任务成功率却“看起来正常”，因为失败调用被模型重试掉了。</li><li><strong>根因</strong>：旧工具未下线，两个描述都只写“查询订单”；评测只看最终成功率，没有混淆矩阵；目录未按阶段隐藏旧接口。</li><li><strong>验证</strong>：按“首轮选择的工具”统计混淆矩阵；检查重试造成的额外轮次与延迟；用同一请求分别只暴露一个工具，比较 Top-1 与参数错误率。</li><li><strong>对策</strong>：下线或隔离旧工具；新工具描述写明“何时用/不用”；加权限与阶段过滤；把“两个相似工具同时暴露”列为目录评审红线。</li></ul></div><ol class="steps"><li><strong>盘点工具</strong>：列用途、近邻、副作用与调用量，标出功能重叠与长期未用项。</li><li><strong>补全描述</strong>：写用途、何时用、何时不用、参数单位与副作用；控制长度，优先写区分句。</li><li><strong>统一命名</strong>：动词加对象、按域加前缀；弃用旧名，不让同义工具长期并存。</li><li><strong>先过滤再检索</strong>：按角色、租户、阶段、风险裁剪，保证无权限工具不可见。</li><li><strong>选目录策略</strong>：按规模选全量、分组、短名单或按需披露，并设工具数上限与预算。</li><li><strong>建分层评测集</strong>：覆盖意图、表达、权限与“无合适工具”负例；标注可接受替代。</li><li><strong>看混淆矩阵</strong>：每周复核 Top-1、误选对、弃权率、参数错误与任务成功率。</li><li><strong>灰度验证</strong>：描述或目录改动先影子运行与 A/B 对比；监控 token、轮次与错误分布后再全量。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> JSON Schema 规范（2020-12，<code>json-schema.org</code>）。用于说明工具参数 schema 的类型、枚举、范围与约束如何表达；具体关键字支持取决于宿主与模型提供方。</li><li><strong>[B]</strong> Model Context Protocol 规范，Tools 与 <code>tools/list</code> 章节（2025）。用于对照名称、描述、输入 schema 的声明方式；不同修订需按实际版本核实。</li><li><strong>[B]</strong> Anthropic 工程博客，“Writing effective tools for agents”（2025）。用于对照工具描述、命名与工具集设计经验；数值与建议不是本文实验结果。</li><li><strong>[C]</strong> Robertson, S. &amp; Zaragoza, H. (2009). “The Probabilistic Relevance Framework: BM25 and Beyond.” <em>Foundations and Trends in Information Retrieval</em>, 3(4), 333–389。用于说明本文 Demo 所用 BM25 词面检索评分的来源与含义。</li><li><strong>[C]</strong> Patil, S. G. et al. (2023). “Gorilla: Large Language Model Connected with Massive APIs.” <em>arXiv:2305.15334</em>。用于对照大规模 API/工具场景下的工具选择与检索问题；本文未复现其基准。</li><li><strong>[D]</strong> 本文的 12 个工具、10 条查询、v1/v2 描述、BM25 参数（k1=1.2、b=0.75）与命中率、分差均为作者构造的演示算例，不代表真实模型或线上流量表现。</li></ul><p>边界说明：截至 2026-12，各家模型对工具描述、顺序与数量的敏感度不同，同一描述在不同模型上的效果可能相反；Demo 用词面检索，无法覆盖语义泛化、语言混杂与跨轮指代。真实部署要同时验证“检索召回”与“模型选择”，并监控工具列表变化对提示缓存与成本的影响。文中“何时用/不用”写法是工程建议，不是保证；选择错误也可能来自模型能力、上下文缺失或参数设计。若工具可触发资金或对外动作，选择正确也不能替代执行前权限校验与审批。</p>`,31)])])}const g=o(d,[["render",s]]);export{p as __pageData,g as default};
