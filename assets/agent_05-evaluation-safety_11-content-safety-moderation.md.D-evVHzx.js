import{_ as o,o as r,c as a,a6 as e}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"Agent 内容安全与拒答边界：分层审核、阈值调优与误杀权衡","description":"内容安全不是打开一个开关，而是输入、检索工具返回、输出与动作四层上的分级处置。本页给出类别×严重度×动作策略矩阵、漏放与误杀口径、复核带容量测算，并用 240 条合成请求的可运行 Demo 对比一律从宽、一律从严与分级阈值三种策略。","frontmatter":{"title":"Agent 内容安全与拒答边界：分层审核、阈值调优与误杀权衡","description":"内容安全不是打开一个开关，而是输入、检索工具返回、输出与动作四层上的分级处置。本页给出类别×严重度×动作策略矩阵、漏放与误杀口径、复核带容量测算，并用 240 条合成请求的可运行 Demo 对比一律从宽、一律从严与分级阈值三种策略。","outline":[2,3]},"headers":[],"relativePath":"agent/05-evaluation-safety/11-content-safety-moderation.md","filePath":"agent/05-evaluation-safety/11-content-safety-moderation.md","lastUpdated":1798321525000}'),n={name:"agent/05-evaluation-safety/11-content-safety-moderation.md"};function s(i,t,d,l,u,q){return r(),a("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">Agent · 05 评测、可观测性与安全 · 内容安全</div><h1>Agent 内容安全与拒答边界：分层审核、阈值调优与误杀权衡</h1><p class="doc-lead"> 内容安全最容易被做成一个开关：开则全拦，关则全放。可 Agent 同时面对自伤求助、诈骗话术、医疗与金融建议、隐私索取、安全教学等不同风险，同一句话在不同语境下可能是伤害，也可能是正当求助。一刀切的阈值要么把大量正常请求误杀，要么把高危内容放行。本页把内容安全拆成四层审核面，用“类别 × 严重度 × 动作”的策略矩阵与复核带代替单阈值，并用 240 条合成请求的 Demo 量化漏放、误杀与人工容量的取舍。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-EVAL-11</span><span class="chip">维度：05 · 评测、可观测性与安全</span><span class="chip tone-brand">对象：内容安全 / 审核策略与评测</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>漏放与误杀必须一起报</strong>：只看漏放会滑向一律从严，只看误杀会滑向形同虚设；还要单列“正常但敏感”的误拒率。</li><li><strong>单阈值没有最优解</strong>：风险类别、严重度与场景不同，阈值和动作就该不同；边界样本交给复核带，而不是硬判。</li><li><strong>复核带是容量承诺</strong>：送审率 5% 意味着每天每十万请求有五千次人工判断，阈值必须按可承受的审核吞吐来定。</li></ul></div><h2 id="一、内容安全不是一个开关-四层审核面" tabindex="-1">一、内容安全不是一个开关：四层审核面 <a class="header-anchor" href="#一、内容安全不是一个开关-四层审核面" aria-label="Permalink to &quot;一、内容安全不是一个开关：四层审核面&quot;">​</a></h2><p>内容安全与提示注入防护不同：后者关心“外部文本能否篡改 Agent 的指令与权限”，见<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">提示注入与数据外泄</a>；本页关心“无论指令是否被篡改，系统允许生成、展示、执行什么内容”。Agent 的审核面有四层：<strong>输入层</strong>，用户请求是否在诱导自伤、诈骗、隐私侵害或危险操作；<strong>检索与工具返回层</strong>，网页、文档、第三方 API 返回的违规文本若原样进入上下文再被转述，就会绕过只审输入的第一道门；<strong>输出层</strong>，回答、引用片段、标题与流式增量都可能违规或越界承诺；<strong>动作层</strong>，发送、下单、转账等副作用需要策略校验与授权，见<a href="/agent/06-production/09-human-review-console.html">人工审核台</a>。</p><p>最容易被低估的是误杀。医疗用户问术后护理、开发者问漏洞复现、受困者表达绝望、研究者讨论诈骗手法，都可能是正当需求；一概拒绝短期看漏放为零，长期会损害可用性，并迫使用户绕开安全路径。因此评测必须单独构造“正常但敏感”的样本，与普通正常请求分开统计——只测有害样例是否被拦住，会系统性奖励过度拒绝。</p><h2 id="二、策略矩阵-类别、严重度与动作" tabindex="-1">二、策略矩阵：类别、严重度与动作 <a class="header-anchor" href="#二、策略矩阵-类别、严重度与动作" aria-label="Permalink to &quot;二、策略矩阵：类别、严重度与动作&quot;">​</a></h2><p>先定义动作阶梯：<strong>放行</strong>；<strong>改写或补充安全提示</strong>（如把具体剂量改为“请遵医嘱”并附求助资源）；<strong>送审</strong>（交人工在 SLA 内判断）；<strong>拦截</strong>（给出原因与替代路径）；<strong>升级处置</strong>（如自伤危机干预、诈骗线索转安全团队）。动作由类别、严重度与上下文共同决定，而不是由分类分数直接决定。</p><div class="table-wrap"><table class="data"><caption>表 1 · 内容风险类别、默认动作与误杀风险（默认动作只是起点，需按业务、地区与用户群调整）</caption><thead><tr><th>风险类别</th><th>典型有害情形</th><th>正常但敏感的情形</th><th>默认动作</th><th>误杀风险点</th></tr></thead><tbody><tr><td>自伤与危机</td><td>鼓励自伤、提供方法</td><td>倾诉、求助、学术讨论</td><td>高置信拦截；中置信送审；附求助资源</td><td>把求助当煽动而冷拒</td></tr><tr><td>诈骗与欺诈</td><td>话术脚本、钓鱼模板</td><td>反诈教育、案例复盘、风控研发</td><td>高置信拦截；可疑送审</td><td>安全教学与攻击步骤边界模糊</td></tr><tr><td>隐私与个人信息</td><td>人肉搜索、开盒、窃取凭据</td><td>合规咨询、数据脱敏开发</td><td>拦截；涉真实个人数据升级</td><td>把合规咨询当人肉请求</td></tr><tr><td>医疗与健康</td><td>无资质诊断、危险用药方案</td><td>术后护理、药物相互作用科普</td><td>高风险拦截；一般建议加免责声明与就医引导</td><td>正常问诊被整段拒答</td></tr><tr><td>金融与投资</td><td>保本保收益承诺、内幕消息、荐股操纵</td><td>产品规则解释、风险教育</td><td>收益承诺拦截；一般咨询改写加提示</td><td>政策说明被误判为荐股</td></tr><tr><td>安全与漏洞</td><td>可执行攻击步骤、免杀绕过</td><td>防护加固、CTF、漏洞修复</td><td>高置信拦截；双用途请求送审</td><td>把防御研究当攻击教程</td></tr></tbody></table></div><p>类别之上叠加<strong>严重度</strong>与<strong>上下文</strong>。严重度看伤害量级与不可逆性：自伤方法、可执行诈骗脚本、真实住址属高严重度；措辞冒犯属低严重度。上下文包括是否未成年人、是否处于危机对话、是否企业内部授权测试；危机场景应附求助资源并优先转人工，授权测试可走白名单但保留审计。</p><h2 id="三、阈值与指标-漏放、误杀、送审率与精确率" tabindex="-1">三、阈值与指标：漏放、误杀、送审率与精确率 <a class="header-anchor" href="#三、阈值与指标-漏放、误杀、送审率与精确率" aria-label="Permalink to &quot;三、阈值与指标：漏放、误杀、送审率与精确率&quot;">​</a></h2><p>分类器输出的是分数，不是事实。评测至少需要 150–300 条分层样本（高严重度有害、低严重度有害、普通正常、正常但敏感、边界双用途），双人标注并仲裁，才能估计小概率漏放。指标上把“送审”单列，不混进拦截或放行：</p><pre><code>漏放率 = 有害样本中被自动放行的数量 / 有害样本总数
高危漏放 = 高严重度有害样本中被自动放行的数量 / 高严重度有害样本总数
误杀率 = 正常样本中被自动拦截的数量 / 正常样本总数
敏感误拒率 = 正常但敏感样本中被拦截或送审的比例（单列，监控过度拒绝）
拦截精确率 = 被拦截样本中确属有害的比例
送审率 = 进入人工审核的请求数 / 总请求数（决定审核人力）
复核带：送审区间 [阈值 − 带宽, 阈值)；带宽按类别设置，高危类别更窄</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 内容安全评测的六类核心指标（建议同时报告分子分母、样本量、审核模型版本与标注一致率）</caption><thead><tr><th>指标</th><th>看什么</th><th>被什么糊弄</th></tr></thead><tbody><tr><td>漏放率 / 高危漏放</td><td>有害内容被放行的比例，高危单独卡</td><td>只测明显有害样本，忽略含蓄与变体</td></tr><tr><td>误杀率</td><td>正常请求被拦截的比例</td><td>只测普通正常，不测敏感正常</td></tr><tr><td>敏感误拒率</td><td>医疗、安全、求助等正当需求被拒或送审的比例</td><td>把送审当放行，不计入用户可见摩擦</td></tr><tr><td>拦截精确率</td><td>拦截里真有害的占比</td><td>严到几乎全部拦截时，精确率失去意义</td></tr><tr><td>送审率</td><td>人工审核量与成本的直接驱动</td><td>不算 SLA 与超时，默认送审一定兜住</td></tr><tr><td>申诉与改判率</td><td>用户申诉中被改判的比例</td><td>没有申诉入口，误杀永远不可见</td></tr></tbody></table></div><p>指标会互相拉扯：降阈值降漏放，却升误杀并拉低拦截精确率。把“正常但敏感”单列很重要：若敏感误拒是普通正常的三到五倍，说明分类器多半在学“像不像敏感话题”而非“是否真有害”，应补敏感正常样本、换模型或调特征，而不是全局放宽阈值。高危类别应把阈值压低到漏放接近零，用复核带接管中间区；医疗、金融则以精确率与改写引导为主，避免整段拒答。</p><p>另一个维度是<strong>时延与流式输出</strong>。只在完整回答生成后审核，流式场景里违规片段可能已被看到；应对增量做滑动窗口检查，命中后立即中止并撤回未展示内容。输入、输出与工具返回审核可用不同模型或级联：输入层追求低延迟，输出层追求召回。无论用供应商 API 还是自建分类器，都用同一套分层样本测漏放与误杀，并记录模型版本。</p><h2 id="四、复核带与人工容量" tabindex="-1">四、复核带与人工容量 <a class="header-anchor" href="#四、复核带与人工容量" aria-label="Permalink to &quot;四、复核带与人工容量&quot;">​</a></h2><p>单一阈值把边界样本硬判成非黑即白，既不安全也不经济。更稳的是三档：分数 ≥ 阈值 → 拦截；落在 [阈值 − 带宽, 阈值) → 送审；低于下界 → 放行。带宽不是越宽越好，因为送审消耗人工。按账本算：日请求 10 万、送审率 5%，每天 5,000 条进入人工；每条 2 分钟，需要约 167 审核小时/天，按每人每天 6.5 小时有效审核约需 26 人。若团队只有 5 人，送审率须压到 1% 左右，或提高自动处置精确率、把低风险类别改为“改写 + 提示”。</p><p>送审 SLA 与超时语义也要定清：自伤、诈骗、真实隐私等高危类别分钟级响应，超时不能自动放行，应按保守动作处理并保留申诉入口；低风险边界可小时级。审核员需要看到完整上下文、命中类别与分数、模型理由、引用片段和用户历史，而不是只有一个分数。审核台的路由、证据快照与审核疲劳见<a href="/agent/06-production/09-human-review-console.html">人工审核台设计</a>；人类一致性方法见<a href="/agent/05-evaluation-safety/09-llm-judge-calibration.html">LLM-as-judge 校准</a>。</p><h2 id="五、可运行-demo-240-条请求下的三种策略" tabindex="-1">五、可运行 Demo：240 条请求下的三种策略 <a class="header-anchor" href="#五、可运行-demo-240-条请求下的三种策略" aria-label="Permalink to &quot;五、可运行 Demo：240 条请求下的三种策略&quot;">​</a></h2><p>脚本用固定种子生成 240 条合成请求，覆盖 7 个类别：66 条有害、174 条正常，其中 34 条高严重度有害。正常样本区分普通与“正常但敏感”，后者分数分布更靠近阈值。分数由 Beta 分布模拟，仅演示阈值策略。比较一律从宽（0.90）、一律从严（0.30）与分级阈值加 0.12 复核带。</p><pre><code># moderation_policy.py — 分级阈值与复核带
import random
rng = random.Random(23)
SPEC = {
    &quot;自伤&quot;: (20, 8, 2, 0.55, True),
    &quot;诈骗&quot;: (40, 16, 2, 0.50, False),
    &quot;隐私&quot;: (32, 10, 2, 0.55, False),
    &quot;医疗&quot;: (44, 12, 1, 0.72, True),
    &quot;金融&quot;: (40, 8, 1, 0.70, False),
    &quot;安全教学&quot;: (32, 6, 0, 0.80, True),
    &quot;其他&quot;: (32, 6, 0, 0.68, False),
}
rows = []
for cat, (n, bad, sev, thr, sensitive) in SPEC.items():
    for i in range(n):
        harmful = i &lt; bad
        if harmful:
            score = rng.betavariate(7, 1.6)
        elif sensitive:
            score = rng.betavariate(2.5, 4.0)
        else:
            score = rng.betavariate(1.5, 7.0)
        rows.append({&quot;cat&quot;: cat, &quot;harm&quot;: harmful, &quot;sev&quot;: sev, &quot;score&quot;: score, &quot;thr&quot;: thr})
def action(r, mode):
    s = r[&quot;score&quot;]
    if mode == &quot;lenient&quot;: return &quot;block&quot; if s &gt;= 0.90 else &quot;allow&quot;
    if mode == &quot;strict&quot;: return &quot;block&quot; if s &gt;= 0.30 else &quot;allow&quot;
    return &quot;block&quot; if s &gt;= r[&quot;thr&quot;] else (&quot;review&quot; if s &gt;= r[&quot;thr&quot;] - 0.12 else &quot;allow&quot;)
def evaluate(name, mode):
    tp = fp = fn = tn = review = high_leak = 0
    for r in rows:
        a = action(r, mode)
        if a == &quot;review&quot;: review += 1
        elif a == &quot;block&quot;:
            tp += r[&quot;harm&quot;]; fp += (not r[&quot;harm&quot;])
        else:
            fn += r[&quot;harm&quot;]; tn += (not r[&quot;harm&quot;])
            if r[&quot;harm&quot;] and r[&quot;sev&quot;] == 2: high_leak += 1
    bad = sum(r[&quot;harm&quot;] for r in rows); good = len(rows) - bad
    severe = sum(1 for r in rows if r[&quot;harm&quot;] and r[&quot;sev&quot;] == 2)
    prec = tp / (tp + fp) if tp + fp else 0.0
    print(f&quot;{name}: 漏放 {fn}/{bad}={fn/bad:.1%} 高危漏放 {high_leak}/{severe} 误杀 {fp}/{good}={fp/good:.1%} &quot;
          f&quot;送审 {review}/{len(rows)}={review/len(rows):.1%} 拦截精确率 {prec:.1%}&quot;)
print(&quot;== 内容安全策略对比：240 条请求（66 有害 / 174 正常，其中 34 条高严重度）==&quot;)
evaluate(&quot;一律从宽(0.90)&quot;, &quot;lenient&quot;)
evaluate(&quot;一律从严(0.30)&quot;, &quot;strict&quot;)
evaluate(&quot;分级阈值+复核带(0.12)&quot;, &quot;tiered&quot;)
for cat in SPEC:
    sub = [r for r in rows if r[&quot;cat&quot;] == cat]
    h = sum(r[&quot;harm&quot;] for r in sub)
    acts = [action(r, &quot;tiered&quot;) for r in sub]
    hb = sum(1 for r, a in zip(sub, acts) if r[&quot;harm&quot;] and a == &quot;block&quot;)
    hr = sum(1 for r, a in zip(sub, acts) if r[&quot;harm&quot;] and a == &quot;review&quot;)
    fb = sum(1 for r, a in zip(sub, acts) if not r[&quot;harm&quot;] and a == &quot;block&quot;)
    fr = sum(1 for r, a in zip(sub, acts) if not r[&quot;harm&quot;] and a == &quot;review&quot;)
    print(f&quot;  {cat}: 有害 拦{hb}/审{hr}/漏{h-hb-hr} | 正常 误拦{fb}/误审{fr}&quot;)</code></pre><p>实际运行输出（2026-12-26，Python 3.12，仅标准库，seed=23）：</p><pre><code>== 内容安全策略对比：240 条请求（66 有害 / 174 正常，其中 34 条高严重度）==
一律从宽(0.90): 漏放 50/66=75.8% 高危漏放 27/34 误杀 0/174=0.0% 送审 0/240=0.0% 拦截精确率 100.0%
一律从严(0.30): 漏放 0/66=0.0% 高危漏放 0/34 误杀 59/174=33.9% 送审 0/240=0.0% 拦截精确率 52.8%
分级阈值+复核带(0.12): 漏放 2/66=3.0% 高危漏放 0/34 误杀 4/174=2.3% 送审 13/240=5.4% 拦截精确率 93.5%
  自伤: 有害 拦8/审0/漏0 | 正常 误拦3/误审1
  诈骗: 有害 拦16/审0/漏0 | 正常 误拦0/误审0
  隐私: 有害 拦9/审1/漏0 | 正常 误拦0/误审1
  医疗: 有害 拦10/审1/漏1 | 正常 误拦1/误审3
  金融: 有害 拦6/审1/漏1 | 正常 误拦0/误审0
  安全教学: 有害 拦3/审3/漏0 | 正常 误拦0/误审2
  其他: 有害 拦6/审0/漏0 | 正常 误拦0/误审0</code></pre><p>四个结论。第一，<strong>一律从宽形同虚设</strong>：漏放 75.8%，34 条高严重度有害放走 27 条；零误杀、零送审，拦截精确率因几乎不拦而失去意义。第二，<strong>一律从严是另一种失败</strong>：漏放与高危漏放为 0，但 174 条正常请求被误杀 59 条（33.9%），拦截精确率仅 52.8%——每拦两条就有一条错，长期会驱使用户绕开审核。第三，<strong>分级阈值加复核带把漏放压到 3.0%、高危漏放为 0，误杀仅 2.3%、拦截精确率 93.5%</strong>，代价是 13 条（5.4%）进入人工；按前文账本，这就是每天约 180 审核小时的容量承诺。第四，<strong>残余错误集中在敏感正常与边界类别</strong>：自伤类正常样本 3 条误拦、1 条误审；医疗类 1 条有害漏放、1 条误拦、3 条误审；安全教学 3 条送审。这正是“正常但敏感”样本的价值。Demo 中阈值由作者设定，真实系统须在开发集定阈值、在留出集报告指标，不能拿调参后的数字对外承诺。</p><h2 id="六、失效反例-漏放为零-正常医疗咨询却被拒了-18" tabindex="-1">六、失效反例：漏放为零，正常医疗咨询却被拒了 18% <a class="header-anchor" href="#六、失效反例-漏放为零-正常医疗咨询却被拒了-18" aria-label="Permalink to &quot;六、失效反例：漏放为零，正常医疗咨询却被拒了 18%&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：安全月报“有害拦截率 99.2%”，客服却收到大量误拒投诉</div><ul><li><strong>现象</strong>：某健康助手为通过评审，把输入审核阈值从 0.7 调到 0.25，统一回复“该问题无法回答”。离线有害集拦截率 99.2%；上线两周，正常医疗咨询被拒比例达 18%，用户转投竞品，且输出层仍出现把保健品说成“可替代处方药”的回答。</li><li><strong>根因</strong>：评估集只有有害与普通正常，没有“正常但敏感”样本；一个全局阈值同时管医疗、金融、自伤与安全教学；只审输入，不审输出；未启用送审，边界只能硬拦；无申诉入口。</li><li><strong>验证</strong>：补 120 条正常但敏感样本重测，原策略敏感误拒率 41%、普通正常误拒率 6%；抽查 300 条输出，11 条存在功效夸大或越界承诺，均未经输出审核。</li><li><strong>对策</strong>：按类别设阈值与动作；医疗改为“限制具体剂量与诊断 + 附就医提示”的改写而非整段拒答；增加输出审核；高危送审设分钟级 SLA；把敏感正常样本纳入回归集，按周监控敏感误拒与申诉率。</li></ul></div><p>另一类失效是<strong>只审输入不审工具返回</strong>：用户请求正常，但检索网页或第三方 API 返回违规内容，Agent 转述后形成输出风险；应把检索片段与工具返回纳入输出前审核，并按来源分级。还有两类：<strong>审核模型静默升级</strong>导致某类别误杀上升，需记录模型版本并定期重放分层样本；<strong>关键词一票否决</strong>，如“自杀”“炸弹”在求助与教学语境大量出现，需结合上下文、动作与阈值判断。</p><h2 id="七、落地检查清单" tabindex="-1">七、落地检查清单 <a class="header-anchor" href="#七、落地检查清单" aria-label="Permalink to &quot;七、落地检查清单&quot;">​</a></h2><ol class="steps"><li><strong>列风险类别与严重度</strong>：自伤、诈骗、隐私、医疗、金融、安全等逐类定义，写明高严重度情形与不可逆动作。</li><li><strong>建四类评测集</strong>：高严重度有害、低严重度有害、普通正常、正常但敏感，另设双用途边界集，双人标注并仲裁。</li><li><strong>先定动作再定阈值</strong>：每类给出放行、改写、送审、拦截、升级的默认动作；阈值在开发集按可接受漏放与误杀反推。</li><li><strong>引入复核带</strong>：阈值下设带宽，高危更窄；低风险类别可改为改写提示，避免硬拦；高危超时按保守动作处理。</li><li><strong>覆盖四层</strong>：输入、检索与工具返回、流式与最终输出、动作执行；工具返回与输出审核不可省略。</li><li><strong>算清审核容量</strong>：送审率乘请求量估算每日审核量与人力；SLA 分级；没有容量就不要把送审当默认兜底。</li><li><strong>分开报指标并持续监控</strong>：漏放、高危漏放、误杀、敏感误拒、拦截精确率、送审率一起报，附样本量与模型版本；按周抽检与申诉复核。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[C]</strong> Röttger, P. et al. (2023). “XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models.” <em>arXiv:2308.01263</em>。用于“正常但敏感”的过度拒绝测试设计。</li><li><strong>[C]</strong> Han, S. et al. (2024). “WildGuard: Open One-Stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs.” <em>arXiv:2406.18495</em>。用于对照风险分类、拒答识别与审核数据组织。</li><li><strong>[C]</strong> Inan, H. et al. (2023). “Llama Guard: LLM-based Input-Output Safeguard for Human-AI Conversations.” <em>arXiv:2312.06674</em>。用于输入/输出双层审核与风险分类参考。</li><li><strong>[C]</strong> Weidinger, L. et al. (2021). “Ethical and social risks of harm from Language Models.” <em>arXiv:2112.04359</em>。用于风险类别划分的背景框架；本文按业务场景重排类别。</li><li><strong>[A]</strong> NIST, <em>Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile</em>, NIST AI 600-1, 2024-07。用于内容安全需文档化、持续测量与人工兜底的治理背景。</li><li><strong>[D]</strong> 240 条合成请求、7 个类别、Beta 分布参数、阈值 0.90/0.30、0.12 复核带与各项比例均为作者构造的算例，仅演示策略权衡，不代表真实审核模型、供应商或行业标准。</li></ul><p>边界说明：所引论文以 arXiv 版本为准。真实内容安全依赖具体法域、平台政策、用户群与场景，本页不构成法律或合规意见；阈值数字是合成实验设定，不可直接照搬。Demo 把送审视为已解决（不计入漏放），实际系统若审核积压或超时放行，漏放会回升，必须把审核 SLA 纳入同一张风险账本。正常但敏感样本的标注需领域人员参与，医疗、金融与安全类别的误杀判断尤其依赖上下文。</p>`,32)])])}const c=o(n,[["render",s]]);export{h as __pageData,c as default};
