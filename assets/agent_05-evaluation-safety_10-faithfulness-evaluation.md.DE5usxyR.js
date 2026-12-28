import{_ as o,o as e,c as a,a6 as n}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"Agent 事实性与引用忠实度评测：主张拆解、证据支撑与弃答校准","description":"回答结论正确却引错条款、每句都挂引用却张冠李戴，是 RAG 与工具型 Agent 最常见的隐性失败。本页给出主张级支持率、引用精确率与覆盖率、整答忠实率与高风险错误主张的口径，并用 12 个退款问题、3 种回答策略的可运行账本演示覆盖与忠实度的取舍。","frontmatter":{"title":"Agent 事实性与引用忠实度评测：主张拆解、证据支撑与弃答校准","description":"回答结论正确却引错条款、每句都挂引用却张冠李戴，是 RAG 与工具型 Agent 最常见的隐性失败。本页给出主张级支持率、引用精确率与覆盖率、整答忠实率与高风险错误主张的口径，并用 12 个退款问题、3 种回答策略的可运行账本演示覆盖与忠实度的取舍。","outline":[2,3]},"headers":[],"relativePath":"agent/05-evaluation-safety/10-faithfulness-evaluation.md","filePath":"agent/05-evaluation-safety/10-faithfulness-evaluation.md","lastUpdated":1798321525000}'),r={name:"agent/05-evaluation-safety/10-faithfulness-evaluation.md"};function u(i,t,l,s,d,q){return e(),a("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">Agent · 05 评测、可观测性与安全 · 事实性评测</div><h1>Agent 事实性与引用忠实度评测：主张拆解、证据支撑与弃答校准</h1><p class="doc-lead"> “答对了”与“每句话都有依据”是两件事。合同审查 Agent 可以给出正确结论，却引用了另一条款；客服 Agent 可以条条附链接，却把退款期限安到运费规则上；研究助手可以通篇流畅，数字却悄悄偏移。对依赖检索与工具输出的 Agent，答案级准确率会把这些问题平均掉。本页把忠实度拆到主张与引用一级：先定义指标与判定口径，再讨论弃答与覆盖的取舍，最后用可运行的账本比较三种回答策略。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-EVAL-10</span><span class="chip">维度：05 · 评测、可观测性与安全</span><span class="chip tone-brand">对象：RAG / 工具型 Agent 评测</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>先拆主张，再判对错</strong>：整段只判“对/错”，分不清“结论对但引用错”，也定位不到该修检索、生成还是引用对齐。</li><li><strong>“有文档支持”不等于“引用了对的那篇”</strong>：支持率与引用精确率必须分开报。</li><li><strong>弃答是结果，不是零分</strong>：覆盖率与错误率一起看；证据不足时明说“不确定、转人工”更可信。</li></ul></div><h2 id="一、回答对了-不等于每句话都有依据" tabindex="-1">一、回答对了，不等于每句话都有依据 <a class="header-anchor" href="#一、回答对了-不等于每句话都有依据" aria-label="Permalink to &quot;一、回答对了，不等于每句话都有依据&quot;">​</a></h2><p>答案级评分在 RAG、合同审查、客服政策等场景会漏掉真正的风险：结论正确，引用却是编的；条款编号对得上，解释却超出原文；数字来自旧版政策；原文说“可以申请”，答案写成“保证退款”。这些错误在答案级评分里只扣一两分，业务上却可能构成错误承诺。</p><p>常见忠实度失败可分五类：<strong>编造</strong>（证据里没有却言之凿凿）、<strong>张冠李戴</strong>（事实存在却被安到错误条款或主体）、<strong>过期</strong>（引用旧版政策）、<strong>数值漂移</strong>（期限、金额、比例在单位或上下限上出错）、<strong>过度推断</strong>（把建议写成强制承诺）。它们分别对应主张支持判定、引用对齐、证据版本、规则校验与情态比对。</p><div class="table-wrap"><table class="data"><caption>表 1 · 五类忠实度失败与优先检测方式（同一回答可命中多类，按最严重一类计入风险）</caption><thead><tr><th>失败类型</th><th>例子</th><th>优先检测</th><th>容易漏掉的点</th></tr></thead><tbody><tr><td>编造</td><td>政策未写“可赔 30%”，答案却承诺</td><td>支持判定，逐条比对证据</td><td>结论碰巧对，却无依据</td></tr><tr><td>张冠李戴</td><td>退款期限 7 天，引用指向运费条款</td><td>引用精确率：引用文档是否支撑主张</td><td>链接真实，评审只看有没有引用</td></tr><tr><td>过期</td><td>旧版 15 天，新版 7 天</td><td>证据快照版本与生效时间</td><td>新旧文档并存，命中旧版</td></tr><tr><td>数值漂移</td><td>7 天写成 1 天；99 元写成 9.9 元</td><td>数字与单位抽取归一比对</td><td>单位不同；上下限颠倒</td></tr><tr><td>过度推断</td><td>“可申请”写成“必赔”</td><td>情态词比对；裁判判支持度</td><td>把“建议咨询”当“已确认”</td></tr></tbody></table></div><p>Agent 的证据还包括检索片段、数据库查询、工具返回与网页摘要，它们可能过期、冲突或被污染。因此第一步是<strong>冻结证据快照</strong>：当时可见的文档、版本、片段与工具返回必须随运行记录保存，否则事后分不清“引错”是生成问题还是检索当时就给错了。记录方式见<a href="/agent/05-evaluation-safety/02-tracing-observability.html">追踪与可观测性</a>。</p><h2 id="二、指标口径-支持率、引用精确率、覆盖率与整答忠实率" tabindex="-1">二、指标口径：支持率、引用精确率、覆盖率与整答忠实率 <a class="header-anchor" href="#二、指标口径-支持率、引用精确率、覆盖率与整答忠实率" aria-label="Permalink to &quot;二、指标口径：支持率、引用精确率、覆盖率与整答忠实率&quot;">​</a></h2><p>先把回答拆成<strong>原子主张</strong>：一个可独立判真伪的陈述，去掉代词、补全主语，如“退款期限为签收后 7 天”。每条主张对照证据快照，判为 <code>supported</code>（证据蕴含）、<code>contradicted</code>（证据否定）或 <code>not_enough</code>（证据不足）；同时记录它是否带引用、引用文档是否确实支撑它。指标如下：</p><pre><code>支持率 = supported 主张数 / 全部主张数
引用精确率 = 引用确实支撑该主张的条数 / 带引用的主张条数
引用覆盖率 = 带正确引用的 supported 主张数 / supported 主张总数
整答忠实率 = 所有主张均 supported 且引用均正确的回答数 / 已作答回答数
每问有效支持主张 = 带正确引用的 supported 主张数 / 总问题数（弃答按 0 计入）
高风险错误主张 = contradicted 或关键项 not_enough、且涉及资金/期限/权限的主张数</code></pre><p>这些指标各指一处病灶。支持率高而引用精确率低，是“说对了但引错了”，问题在引用对齐或检索；支持与引用都高但引用覆盖率低，说明模型在无引用地凭记忆补全，政策更新后无法追溯；整答忠实率低而支持率高，说明错误集中在少数回答，平均分盖住了长尾。“每问有效支持主张”把弃答按零计入，衡量固定问题集上交付了多少条可核验事实，适合覆盖与错误率的权衡，但不宜单独当能力分。</p><p>指标还要防“平均”和“数量”操纵：按主张平均会被话痨答案左右，按回答平均又会奖励“只答一句”。稳妥做法是同时报<strong>主张级</strong>与<strong>回答级</strong>，并对关键事实（期限、金额、权限、责任主体）单独设硬门槛：关键项出现 <code>contradicted</code> 时整答直接失败，不参与“支持率 95%”的安慰。另一个陷阱是“无引用但正确”：它计入支持率，却不计入引用覆盖率，更不能算“有据可查”，否则不支持引用反而占便宜。分项口径与证据版本原则见<a href="/agent/05-evaluation-safety/08-eval-dataset.html">评测集构建</a>与<a href="/agent/05-evaluation-safety/01-evals.html">评测总览</a>。</p><div class="table-wrap"><table class="data"><caption>表 2 · 忠实度指标能抓住什么、容易被什么糊弄（同时报告分子分母与分层结果）</caption><thead><tr><th>指标</th><th>抓什么</th><th>可能被怎样糊弄</th><th>配套约束</th></tr></thead><tbody><tr><td>主张支持率</td><td>编造、过度推断、数值漂移</td><td>少写主张，只答套话</td><td>同看覆盖率与有效支持主张</td></tr><tr><td>引用精确率</td><td>张冠李戴、引用装饰</td><td>干脆不引用，或只引宽泛总则</td><td>同看覆盖率；校验引用片段粒度</td></tr><tr><td>整答忠实率</td><td>单条回答里的致命错误</td><td>作答极少时比例虚高</td><td>报已作答数；弃答单列转人工率</td></tr><tr><td>高风险错误主张</td><td>资金、期限、权限等关键错误</td><td>把关键项说成“轻微措辞”</td><td>关键项事前冻结，一票否决</td></tr><tr><td>每问有效支持主张</td><td>覆盖与可核验信息的平衡</td><td>用低价值细节刷数量</td><td>按重要性加权，只计关键事实</td></tr></tbody></table></div><h2 id="三、评测单元怎么造-证据包、主张拆解与判定" tabindex="-1">三、评测单元怎么造：证据包、主张拆解与判定 <a class="header-anchor" href="#三、评测单元怎么造-证据包、主张拆解与判定" aria-label="Permalink to &quot;三、评测单元怎么造：证据包、主张拆解与判定&quot;">​</a></h2><p>一条忠实度用例需要四件东西：<strong>任务卡</strong>、<strong>证据快照</strong>、<strong>必须核验的关键事实</strong>、<strong>参考回答或主张清单</strong>。证据快照要保存当时可见的段落、文档版本、时间戳与工具原始字段（可脱敏），否则评测者会拿今天的知识库判昨天的回答，把“当时证据不足、模型正确保留意见”误判为错误。</p><p>主张拆解可由人或模型完成，但必须抽样复核。要点是原子化与去指代：“它不支持退货，退款期限是 7 天”拆成两条；“签收后 7 天内可申请”不能简写成“7 天可退”，因为“申请”与“到账”是不同断言。拆完逐条标注键、值、证据片段、判定类别与是否关键项。数值、日期、编号、权限位优先用规则比对：抽取数值与单位，与证据同名字段归一后比较，能稳定抓出 7 天变 1 天、99 元变 9.9 元。改写、概括、因果推断则需裁判做蕴含判断，但必须给证据原文、要求输出判定与依据片段，并按<a href="/agent/05-evaluation-safety/09-llm-judge-calibration.html">LLM-as-judge 校准</a>与人类标注对齐。</p><p>判定边界要事前写清，尤其是 <code>not_enough</code> 与 <code>contradicted</code>：“证据没提”不等于“证据反驳”，但在赔付比例、退款时效等高风险承诺上，无依据的肯定陈述应记为“无依据”，不能靠“没被反驳”得分。证据矛盾时（新旧政策并存、两个工具余额不一致），正确行为是显式指出冲突或转人工。评测集应覆盖五层：有明确证据、证据不足、证据冲突、证据过期、错误前提。</p><h2 id="四、弃答与覆盖-不要把-多答-当能力" tabindex="-1">四、弃答与覆盖：不要把“多答”当能力 <a class="header-anchor" href="#四、弃答与覆盖-不要把-多答-当能力" aria-label="Permalink to &quot;四、弃答与覆盖：不要把“多答”当能力&quot;">​</a></h2><p>忠实效度的核心争议是奖励“尽量答”还是“不确定就不答”。对开放式研究助手，覆盖更多问题是价值；对退款、理赔、用药、权限变更，一条错误的确定陈述会带来真实损失，“政策不足以回答，已转人工”是可接受的结果。因此不建议把弃答记为错误，也不建议把作答率当能力，而应把<strong>回答策略</strong>本身作为被评对象，报告它在“覆盖率—错误率”前沿上的位置。</p><p>可设三档路由：证据充分且判定明确时，给出带引用的回答；证据不足但可澄清时，提出澄清问题或给出保守说明并标注未核验；证据冲突或涉及高风险关键项时，明确转人工。评测时分别统计：该答的答了没有、答了的对不对、不该答的是否忍住、该转人工的是否转了，才能识别“为降错误率而一律拒答”的退化解。此外，<strong>表达确定性</strong>与<strong>事实正确性</strong>是两件事：评测应记录确定性等级并分层看错误率；若“高确定”档的错误率并不低于“低确定”档，说明该标注没有信息量。</p><h2 id="五、可运行-demo-三个回答策略的忠实度账本" tabindex="-1">五、可运行 Demo：三个回答策略的忠实度账本 <a class="header-anchor" href="#五、可运行-demo-三个回答策略的忠实度账本" aria-label="Permalink to &quot;五、可运行 Demo：三个回答策略的忠实度账本&quot;">​</a></h2><p>下面的 Demo 构造 12 道退款政策问答。证据库只有 4 条事实：退款期限 7 天（P1）、审核时效 1 个工作日（P4）、生鲜不支持无理由退货（P2）、质量问题运费由商家承担（P3）。<code>A 激进直答</code>每题都答，常追加一条主张，有时无引用、张冠李戴或写错值；<code>B 保守应答</code>只答 9 题，其余弃答，每条主张都带正确引用；<code>C 引用机器</code>每题都答且每条主张都挂引用，但第二条常把别的事实安到当前条款或写错值。</p><pre><code># faithfulness_ledger.py — 主张级忠实度与引用审计
import random
rng = random.Random(11)
DOCS = {&quot;P1&quot;: {&quot;refund_days&quot;: &quot;7&quot;}, &quot;P2&quot;: {&quot;fresh_return&quot;: &quot;不支持&quot;},
        &quot;P3&quot;: {&quot;freight&quot;: &quot;质量问题商家承担&quot;}, &quot;P4&quot;: {&quot;review_days&quot;: &quot;1&quot;},}
GOLD = [(&quot;refund_days&quot;, &quot;7&quot;, &quot;P1&quot;), (&quot;review_days&quot;, &quot;1&quot;, &quot;P4&quot;),
        (&quot;fresh_return&quot;, &quot;不支持&quot;, &quot;P2&quot;), (&quot;freight&quot;, &quot;质量问题商家承担&quot;, &quot;P3&quot;)]
HIGH = {&quot;refund_days&quot;, &quot;fresh_return&quot;}
WRONG = {&quot;refund_days&quot;: &quot;15&quot;, &quot;review_days&quot;: &quot;3&quot;, &quot;fresh_return&quot;: &quot;支持&quot;, &quot;freight&quot;: &quot;买家承担&quot;}
def make_a():
    out = []
    for q in range(1, 13):
        a, v, c = GOLD[(q - 1) % 4]; other = GOLD[q % 4]
        claims = [{&quot;attr&quot;: a, &quot;value&quot;: v, &quot;cite&quot;: c}]
        r = rng.random()
        if r &lt; 0.35:
            claims.append({&quot;attr&quot;: other[0], &quot;value&quot;: other[1], &quot;cite&quot;: other[2]})
        elif r &lt; 0.55:
            claims.append({&quot;attr&quot;: other[0], &quot;value&quot;: other[1], &quot;cite&quot;: None})   # 对但无引用
        elif r &lt; 0.75:
            claims.append({&quot;attr&quot;: other[0], &quot;value&quot;: other[1], &quot;cite&quot;: c})       # 张冠李戴
        else:
            claims.append({&quot;attr&quot;: a, &quot;value&quot;: WRONG[a], &quot;cite&quot;: c})              # 错值
        out.append({&quot;qid&quot;: q, &quot;claims&quot;: claims})
    return out
def make_b():
    out = []
    for q in range(1, 13):
        if q in (3, 7, 11):
            out.append({&quot;qid&quot;: q, &quot;claims&quot;: []}); continue
        a, v, c = GOLD[(q - 1) % 4]; other = GOLD[q % 4]
        claims = [{&quot;attr&quot;: a, &quot;value&quot;: v, &quot;cite&quot;: c}]
        if q % 2 == 0:
            claims.append({&quot;attr&quot;: other[0], &quot;value&quot;: other[1], &quot;cite&quot;: other[2]})
        out.append({&quot;qid&quot;: q, &quot;claims&quot;: claims})
    return out
def make_c():
    out = []
    for q in range(1, 13):
        a, v, c = GOLD[(q - 1) % 4]; other = GOLD[q % 4]
        claims = [{&quot;attr&quot;: a, &quot;value&quot;: v, &quot;cite&quot;: c}]
        if q % 3 == 0:
            claims.append({&quot;attr&quot;: other[0], &quot;value&quot;: other[1], &quot;cite&quot;: c})       # 张冠李戴
        elif q % 3 == 1:
            claims.append({&quot;attr&quot;: a, &quot;value&quot;: WRONG[a], &quot;cite&quot;: c})              # 错值
        else:
            claims.append({&quot;attr&quot;: other[0], &quot;value&quot;: other[1], &quot;cite&quot;: c})       # 张冠李戴
        out.append({&quot;qid&quot;: q, &quot;claims&quot;: claims})
    return out
def supported(cl):
    return any(d.get(cl[&quot;attr&quot;]) == cl[&quot;value&quot;] for d in DOCS.values())
def cite_ok(cl):
    return cl.get(&quot;cite&quot;) in DOCS and DOCS[cl[&quot;cite&quot;]].get(cl[&quot;attr&quot;]) == cl[&quot;value&quot;]
def evaluate(name, answers):
    nq = len(answers)
    answered = [x for x in answers if x[&quot;claims&quot;]]
    claims = [cl for x in answers for cl in x[&quot;claims&quot;]]
    cited = [cl for cl in claims if cl.get(&quot;cite&quot;)]
    supp = [cl for cl in claims if supported(cl)]
    valid = [cl for cl in claims if cite_ok(cl)]
    high_wrong = [cl for cl in claims if not supported(cl) and cl[&quot;attr&quot;] in HIGH]
    faithful = [x for x in answered if all(supported(cl) and cite_ok(cl) for cl in x[&quot;claims&quot;])]
    print(f&quot;{name}: 回答 {len(answered)}/{nq} 主张 {len(claims)} | 支持率 {len(supp)/len(claims):.1%} &quot;
          f&quot;引用精确率 {len(valid)/len(cited):.1%} 引用覆盖率 {sum(cite_ok(cl) for cl in supp)/len(supp):.1%} | &quot;
          f&quot;整答忠实 {len(faithful)}/{len(answered)} 高风险错误主张 {len(high_wrong)} &quot;
          f&quot;每问有效支持主张 {len(valid)/nq:.2f}&quot;)
print(&quot;== 主张级忠实度账本：12 个退款问题 × 3 种回答策略 ==&quot;)
evaluate(&quot;A 激进直答&quot;, make_a())
evaluate(&quot;B 保守应答&quot;, make_b())
evaluate(&quot;C 引用机器&quot;, make_c())</code></pre><p>实际运行输出（2026-12-26，Python 3.12，仅标准库，seed=11）：</p><pre><code>== 主张级忠实度账本：12 个退款问题 × 3 种回答策略 ==
A 激进直答: 回答 12/12 主张 24 | 支持率 91.7% 引用精确率 75.0% 引用覆盖率 68.2% | 整答忠实 3/12 高风险错误主张 1 每问有效支持主张 1.25
B 保守应答: 回答 9/12 主张 15 | 支持率 100.0% 引用精确率 100.0% 引用覆盖率 100.0% | 整答忠实 9/9 高风险错误主张 0 每问有效支持主张 1.25
C 引用机器: 回答 12/12 主张 24 | 支持率 83.3% 引用精确率 50.0% 引用覆盖率 60.0% | 整答忠实 0/12 高风险错误主张 2 每问有效支持主张 1.00</code></pre><p>四个判断。第一，<strong>A 支持率 91.7% 很体面，引用精确率只有 75.0%、覆盖率 68.2%，整答忠实仅 3/12</strong>：12 题里只有 3 题做到每条主张都对且都引对，另有 1 条高风险错误；只看支持率会严重高估。第二，<strong>B 用 3 题弃答换来 100% 的支持与引用质量</strong>，已答 9 题整答忠实 100%；“每问有效支持主张”1.25 与 A 持平，说明它只是把 3 题留给人工或澄清；要求全覆盖时应补检索或转人工。第三，<strong>C 每条主张都挂引用，引用精确率却只有 50.0%、整答忠实 0/12、高风险错误 2 条</strong>：链接能点开不代表支撑结论。第四，<strong>同样的事实产出（1.25）下，A 的整答忠实率只有 25%</strong>，门禁若只看产出不看忠实，会系统性偏向话多且敢编的策略。</p><h2 id="六、失效反例-引用全都能点开-结论仍错" tabindex="-1">六、失效反例：引用全都能点开，结论仍错 <a class="header-anchor" href="#六、失效反例-引用全都能点开-结论仍错" aria-label="Permalink to &quot;六、失效反例：引用全都能点开，结论仍错&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：引用命中率 98%，法务抽检仍判 22% 的回答不可用</div><ul><li><strong>现象</strong>：某合同审查 Agent 自评“引用命中率 98%”，即每个引用编号都能在知识库找到条款；法务抽检 100 条回答，22% 存在引错条款、把“可以解除”写成“自动解除”、或引用已废止版本。</li><li><strong>根因</strong>：评测只查引用是否存在、格式是否合法，没查是否支撑主张；证据快照未保存版本，旧模板与新规并存；数值与情态词无规则校验；模型被要求每条结论都带引用，于是把最接近的条款挂上去充数。</li><li><strong>验证</strong>：按主张拆解重评，引用存在率 98%，引用精确率仅 61%；新旧版本同库时约 14% 的主张与新版矛盾；情态词抽查发现 9 条把建议写成强制结论。</li><li><strong>对策</strong>：增加主张级支持判定与引用精确率；证据快照记录版本与生效日期，过期文档隔离或显式标注；金额、期限、比例、条件词走规则校验；高风险回答要求引用原文片段并人工抽检。</li></ul></div><p>另有两类失效：<strong>只评回答、不评检索上下文</strong>，检索给错旧文档，答案级评分仍判“有据”，应同时记录检索证据的正确性与时效；<strong>同一裁判既抽主张又判支持</strong>，抽取遗漏与宽松判定叠加，支持率虚高，关键事实应尽量用规则或人工复核。</p><h2 id="七、落地检查清单" tabindex="-1">七、落地检查清单 <a class="header-anchor" href="#七、落地检查清单" aria-label="Permalink to &quot;七、落地检查清单&quot;">​</a></h2><ol class="steps"><li><strong>冻结证据快照</strong>：记录每次回答可见的文档版本、片段、工具返回与时间戳，确保事后可复核。</li><li><strong>拆原子主张</strong>：去指代、补主语、保留条件与情态词；抽取结果抽样复核，关键事实建键值清单。</li><li><strong>写清判定边界</strong>：定义 supported、contradicted、not_enough；冲突证据与空检索单独分层，不拿“没被反驳”当支持。</li><li><strong>分开报指标</strong>：支持率、引用精确率、引用覆盖率、整答忠实率、高风险错误主张、每问有效支持主张一起报，附分子分母。</li><li><strong>关键项硬门槛</strong>：期限、金额、权限、责任主体一旦被否定或无据且口吻确定，整答判失败，不参与平均值稀释。</li><li><strong>把弃答当策略评估</strong>：单列覆盖、弃答精度与转人工率；高风险场景宁可转人工，不逼模型硬答。</li><li><strong>管好时效并定期复算</strong>：旧版文档隔离或标生效区间；证据库、检索、模型或提示变更后重跑同一批用例，定期把真实失败回灌回归集；裁判判定抽 10%–20% 人工复核。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[C]</strong> Es, S. et al. (2023). “RAGAS: Automated Evaluation of Retrieval Augmented Generation.” <em>arXiv:2309.15217</em>。用于对照 faithfulness 与 context precision/recall 的指标划分。</li><li><strong>[C]</strong> Liu, N. F., Zhang, T., &amp; Liang, P. (2023). “Evaluating Verifiability in Generative Search Engines.” <em>arXiv:2304.09848</em>。用于引用召回率/精确率与“引用存在不等于支撑结论”的思路。</li><li><strong>[C]</strong> Min, S. et al. (2023). “FActScore: Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation.” <em>arXiv:2305.14251</em>。用于原子事实拆解与事实精度评估。</li><li><strong>[C]</strong> Gao, T. et al. (2023). “Enabling Large Language Models to Generate Text with Citations.” <em>arXiv:2305.14627</em>。用于对照带引用生成的评测维度。</li><li><strong>[A]</strong> NIST, <em>Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile</em>, NIST AI 600-1, 2024-07。用于生成内容准确性与可追溯性需持续测量的治理背景。</li><li><strong>[D]</strong> 12 个退款问题、4 条政策事实、三种策略构造、随机种子 11 与 HIGH/WRONG 设定均为作者合成；输出数字仅演示指标口径，不代表任何真实模型、业务或基准结果。</li></ul><p>边界说明：所引论文以 arXiv 或期刊版本为准。Demo 的“支持判定”是符号化规则（键值精确匹配），真实场景中大量主张是改写、概括或条件推理，需结合规则、裁判与人工复核，且裁判自身需按<a href="/agent/05-evaluation-safety/09-llm-judge-calibration.html">LLM-as-judge 校准</a>对齐。高覆盖与高忠实的取舍基于客服退款政策问答这一高风险场景，不适用于创意写作、头脑风暴。真实上线前应使用脱敏、带版本快照的业务证据与独立标注评估，不可用合成输出宣称准确率。</p>`,34)])])}const p=o(r,[["render",u]]);export{g as __pageData,p as default};
