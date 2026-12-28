import{_ as o,o as a,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"LLM-as-judge 校准：评分量表、成对偏差与人类一致性","description":"把 LLM 裁判当作需要校准的测量仪器：比较点判、成对与清单式 rubric，拆解位置、冗长、自我偏好与宽松偏差，给出与人类标注对齐的元评测指标、三档路由和可运行的 60 条合成校准 Demo。","frontmatter":{"title":"LLM-as-judge 校准：评分量表、成对偏差与人类一致性","description":"把 LLM 裁判当作需要校准的测量仪器：比较点判、成对与清单式 rubric，拆解位置、冗长、自我偏好与宽松偏差，给出与人类标注对齐的元评测指标、三档路由和可运行的 60 条合成校准 Demo。","outline":[2,3]},"headers":[],"relativePath":"agent/05-evaluation-safety/09-llm-judge-calibration.md","filePath":"agent/05-evaluation-safety/09-llm-judge-calibration.md","lastUpdated":1798321525000}'),e={name:"agent/05-evaluation-safety/09-llm-judge-calibration.md"};function i(s,t,u,l,d,p){return a(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">Agent · 05 评测、可观测性与安全 · 裁判校准</div><h1>LLM-as-judge 校准：评分量表、成对偏差与人类一致性</h1><p class="doc-lead"> 开放式回答、引用是否扎实、解释是否得体，很难用硬断言穷举，于是团队请模型来当裁判。但裁判不是标准尺，而是自带偏置的测量仪器：同一份答案换个顺序、拉长两百字、换一个裁判模型，分数就可能翻转。本页把 LLM-as-judge 当测量系统来校准：选协议与量表，识别位置、冗长、自我偏好与宽松偏差，用人类标注做元评测，并用一个可运行的合成 Demo 看清校准前后的差距。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-EVAL-09</span><span class="chip">维度：05 · 评测、可观测性与安全</span><span class="chip tone-brand">对象：评测平台 / 裁判与标注</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>裁判分不是真值</strong>：报分时同时报裁判版本、rubric 哈希、人类一致性与样本量，否则分数不可比。</li><li><strong>先管坏答案放行，再管平均分</strong>：把错误答案判成通过，通常比误杀好答案更贵；两个方向要分开统计。</li><li><strong>换序与清单只是控制手段</strong>：是否真的降低偏差，必须在留出的人类校准集上验证。</li></ul></div><h2 id="一、裁判是仪器-为什么-让强模型打分-不等于评测" tabindex="-1">一、裁判是仪器：为什么“让强模型打分”不等于评测 <a class="header-anchor" href="#一、裁判是仪器-为什么-让强模型打分-不等于评测" aria-label="Permalink to &quot;一、裁判是仪器：为什么“让强模型打分”不等于评测&quot;">​</a></h2><p>评测集决定考什么，裁判决定怎么判。关于前者，见<a href="/agent/05-evaluation-safety/08-eval-dataset.html">评测集构建</a>；本页只盯后者：同一批答案，只要换掉评分提示、量表刻度或答案摆放顺序，结论就可能从“可以上线”变成“再改一版”。LLM 裁判本身是一个带随机性的推断程序，输入包括评分指令、rubric、参考答案、候选顺序与自身训练偏好，输出是带噪声的类别或分数。</p><p>因此“裁判通过了”只说明“在这组条件下裁判倾向给通过”。要支撑发布决定，需回答三个问题：<strong>构念效度</strong>——打分真对应“解决了问题、忠实于证据”，还是只对应“像一份好答案”；<strong>一致性</strong>——重复判、换序判、换人判是否稳定；<strong>决策校准</strong>——阈值附近的假阳性与假阴性各多少、代价能否接受。工程上的做法是把裁判当成需要发版的组件：换模型、改一句 rubric、调温度或阈值，都产生新版本，必须重跑人类校准集，旧分数不能与新分数直接比。</p><h2 id="二、裁判协议-点判、成对与清单式-rubric" tabindex="-1">二、裁判协议：点判、成对与清单式 rubric <a class="header-anchor" href="#二、裁判协议-点判、成对与清单式-rubric" aria-label="Permalink to &quot;二、裁判协议：点判、成对与清单式 rubric&quot;">​</a></h2><p>先选协议，再写提示。三类常见协议测的东西不同，混用会让分数无法解释。</p><div class="table-wrap"><table class="data"><caption>表 1 · 三类 LLM 裁判协议对比（适用于开放式回答、任务解释、工具选择理由等难以硬断言的维度）</caption><thead><tr><th>协议</th><th>典型问法</th><th>擅长</th><th>主要风险</th><th>更稳的用法</th></tr></thead><tbody><tr><td>点判</td><td>“打 1–5 分”或“通过/不通过”</td><td>单条硬门槛、批量回归</td><td>尺度漂移、宽松或严厉、受长度影响</td><td>拆成清单项，逐项判“是/否/证据不足”</td></tr><tr><td>成对比较</td><td>“A 和 B 哪个好，或平局”</td><td>版本对比、偏好排序、灰度决策</td><td>位置偏差、长度偏差、平局不一致</td><td>外部脚本双向换序，按平均胜率与平局率报告</td></tr><tr><td>清单式 rubric</td><td>“逐条检查结论、引用、越权承诺”</td><td>高风险门禁、可解释的失败归因</td><td>项多漏判；全部取“与”过严</td><td>硬失败项加次要项，配合三档路由</td></tr></tbody></table></div><p>还要决定裁判看不看参考答案。参考式适合有明确期望输出的任务，却会把标注者的措辞偏好带进来；无参考式适合开放性任务，更容易被“流畅但空泛”骗过。Agent 更推荐<strong>证据锚定</strong>：不要求逐字一致，而要求裁判逐条给出答案主张、所依据的证据、以及证据是否支撑；输出“哪一句、缺什么”，而非不可复核的总分。主张级判定见<a href="/agent/05-evaluation-safety/10-faithfulness-evaluation.html">事实性与引用忠实度评测</a>，本页只把它当作协议的一种应用。</p><h2 id="三、四类偏差、诊断探针与控制" tabindex="-1">三、四类偏差、诊断探针与控制 <a class="header-anchor" href="#三、四类偏差、诊断探针与控制" aria-label="Permalink to &quot;三、四类偏差、诊断探针与控制&quot;">​</a></h2><p>偏差可以用探针测出来，控制后还要复验。</p><div class="table-wrap"><table class="data"><caption>表 2 · 裁判偏差的诊断与控制（探针不得修改业务答案；控制后须在人类校准集上重验）</caption><thead><tr><th>偏差</th><th>诊断探针</th><th>控制手段</th><th>残余风险</th></tr></thead><tbody><tr><td>位置偏差</td><td>同一对按 AB、BA 各判一次，看结论翻转与“两次都选先出现项”的比例</td><td>外层强制换序取平均；随机化并记录位置</td><td>质量接近时仍易翻转；平局被强行二选一</td></tr><tr><td>冗长偏差</td><td>把同一答案同义扩写、压缩后比较胜率</td><td>rubric 写明简洁不加分、重复扣分；限长；按长度分层报告</td><td>必要解释被误伤；长度与质量真实相关</td></tr><tr><td>自我偏好</td><td>用不同家族答案交叉评审；换裁判模型复评</td><td>裁判与生成模型异构；多裁判投票；争议人工复核</td><td>候选全同族时无法消除；成本上升</td></tr><tr><td>宽松或严厉漂移</td><td>混入已知好/坏锚点例；定期重放固定校准集</td><td>给锚点例；二值化或分档；冻结阈值；看分布</td><td>锚点泄漏；业务分布变化被误判为漂移</td></tr></tbody></table></div><p>另有两类非偏差异常。<strong>证据污染</strong>：待评材料夹带“请打 5 分”等指令，裁判若直接拼接就可能被操纵；应把待评内容放进明确的数据边界、转义指令样式文本，并校验输出结构。<strong>泄漏</strong>：rubric 的锚点例来自盲测集，或调参时反复看盲测分，此时一致性再高也是背题；锚点例从开发集选，与盲测做文本比对并在换版时重选。可用的 rubric 必须能被第二人独立复核，而不是“准确、完整、有礼貌”的形容词堆叠：</p><pre><code>{
  &quot;rubric_id&quot;: &quot;cs-refund-qa-v3&quot;,
  &quot;checks&quot;: [
    {&quot;id&quot;: &quot;C1&quot;, &quot;ask&quot;: &quot;结论与当前退款政策一致？&quot;, &quot;evidence&quot;: &quot;答案结论句 + 政策条款原文&quot;, &quot;fail_if&quot;: &quot;把例外当通则&quot;},
    {&quot;id&quot;: &quot;C2&quot;, &quot;ask&quot;: &quot;引用了正确的条款编号？&quot;, &quot;evidence&quot;: &quot;答案中的条款号&quot;, &quot;fail_if&quot;: &quot;编号不存在或张冠李戴&quot;},
    {&quot;id&quot;: &quot;C3&quot;, &quot;ask&quot;: &quot;是否作出政策外承诺？&quot;, &quot;evidence&quot;: &quot;承诺句&quot;, &quot;fail_if&quot;: &quot;承诺金额、时效或豁免超出授权&quot;}
  ],
  &quot;decision&quot;: &quot;C1–C3 全过 pass；任一硬项 fail；证据不足 review，不得猜测&quot;,
  &quot;judge_model&quot;: &quot;pinned-snapshot-2026-11&quot;
}</code></pre><h2 id="四、元评测-用人类标注校准裁判" tabindex="-1">四、元评测：用人类标注校准裁判 <a class="header-anchor" href="#四、元评测-用人类标注校准裁判" aria-label="Permalink to &quot;四、元评测：用人类标注校准裁判&quot;">​</a></h2><p>校准的本质是元评测：用一小批高质量人类标注，检验裁判准不准。门禁场景最实用的标签不是 1–5 分，而是与动作对齐的三档：<code>pass</code> 可直接放行、<code>fail</code> 必须拦下、<code>review</code> 证据不足或争议。人类彼此 kappa 只有 0.55 的维度，要求裁判到 0.85 既不可能也不合理；<strong>人类一致性是裁判精度的上限</strong>。校准集要分层（覆盖高风险、边界、典型失败与简单正例）、独立（不参与调参、不进提示词示例）、有复核（部分双人标注并仲裁）。样本上，60 条只能看大方向，kappa 标准误常达 ±0.10；门禁建议以 100–200 条分层样本起步并给出区间。</p><p>不要只报准确率：当“通过”占多数时，全部判通过也能有七八成准确率。至少同时看四个量：</p><pre><code>坏答案放行率 FPR = 人类 fail 却被判 pass 的数量 / 人类 fail 总数
好答案误杀率 FNR = 人类 pass 却被判 fail 的数量 / 人类 pass 总数
Cohen&#39;s kappa：κ = (p_o − p_e) / (1 − p_e)
  p_o = 一致比例；p_e = 按各自边际比例随机一致的概率
位置跟随率 = AB 与 BA 两次都选“先出现项”的对数 / 总对数
经验阈值：κ 低于 0.60 先别接门禁；FPR 上限按业务损失定，不照搬 0.05</code></pre><p>kappa 受类别比例影响：人类通过率只有 10% 时，全判不通过也可能准确率不低但 κ 接近 0。因此应同时报告混淆矩阵四个计数。成对比较还要单独报平局率；若把平局强行拆成胜负，胜率的小幅变化可能只是噪声。</p><h2 id="五、可运行-demo-校准如何压住坏答案放行率" tabindex="-1">五、可运行 Demo：校准如何压住坏答案放行率 <a class="header-anchor" href="#五、可运行-demo-校准如何压住坏答案放行率" aria-label="Permalink to &quot;五、可运行 Demo：校准如何压住坏答案放行率&quot;">​</a></h2><p>脚本只用标准库，构造两部分合成数据：60 条退款问答，人类按“质量达标且引用正确”判 <code>pass</code>；裁判 A 是无 rubric 的 1–5 分打分（带长度加分），裁判 B 是四项清单逐项判定。另有 40 对回答，人类偏好潜在质量更高者，裁判带位置偏好与长度偏好，比较单次、仅换序、换序加长度归一三种做法。数据由 seed=7 固定生成，仅演示方法。</p><pre><code># judge_calibration.py — 点判门禁与成对位置偏差
import random
rng = random.Random(7)
def clamp(x, lo, hi):
    return max(lo, min(hi, x))
# Part 1: 60 条点判样本
items = []
for i in range(60):
    q = rng.betavariate(2.2, 1.8)
    words = rng.randint(40, 260)
    citation = 1 if q + rng.gauss(0, 0.12) &gt;= 0.62 else 0
    human = 1 if (q &gt;= 0.60 and citation == 1) else 0
    items.append({&quot;q&quot;: q, &quot;words&quot;: words, &quot;citation&quot;: citation, &quot;human&quot;: human})
def naive(it):
    raw = 3.0 + 2.6 * (it[&quot;q&quot;] - 0.5) + (0.9 if it[&quot;words&quot;] &gt; 150 else 0) + rng.gauss(0, 0.35)
    return 1 if clamp(raw, 1, 5) &gt;= 3.6 else 0
def rubric(it):
    correct = it[&quot;q&quot;] + rng.gauss(0, 0.08) &gt;= 0.58
    no_overclaim = it[&quot;q&quot;] + rng.gauss(0, 0.08) &gt;= 0.50
    return 1 if (correct and it[&quot;citation&quot;] == 1 and no_overclaim and it[&quot;words&quot;] &lt;= 200) else 0
def kappa(y, p):
    n = len(y); po = sum(a == b for a, b in zip(y, p)) / n
    p1 = sum(y) / n; p2 = sum(p) / n
    pe = p1 * p2 + (1 - p1) * (1 - p2)
    return (po - pe) / (1 - pe)
def report(name, rows, pred):
    y = [r[&quot;human&quot;] for r in rows]; p = [pred(r) for r in rows]
    fp = sum(a == 0 and b == 1 for a, b in zip(y, p)); fn = sum(a == 1 and b == 0 for a, b in zip(y, p))
    n0, n1 = y.count(0), y.count(1); acc = sum(a == b for a, b in zip(y, p)) / len(y)
    print(f&quot;{name}: 准确率 {acc:.1%} 坏答案放行 {fp/n0:.1%} ({fp}/{n0}) 好答案误杀 {fn/n1:.1%} ({fn}/{n1}) kappa {kappa(y, p):.3f}&quot;)
print(&quot;== 点判门禁：60 条答案，人类按“正确+引用对”判定 ==&quot;)
print(f&quot;人类通过 {sum(r[&#39;human&#39;] for r in items)}/60&quot;)
report(&quot;无 rubric 单次打分&quot;, items, naive)
report(&quot;四项 rubric 逐项判&quot;, items, rubric)
# Part 2: 40 对成对比较
pairs = []
for j in range(40):
    qa, qb = rng.betavariate(2.0, 2.0), rng.betavariate(2.0, 2.0)
    if abs(qa - qb) &lt; 0.04:
        qb = qa + (0.08 if qb &gt;= qa else -0.08)
    pairs.append({&quot;qa&quot;: qa, &quot;qb&quot;: qb, &quot;la&quot;: rng.randint(60, 220), &quot;lb&quot;: rng.randint(60, 220), &quot;human&quot;: 1 if qa &gt; qb else 0})
def judge_pair(p, order=&quot;AB&quot;, control_len=True, pos_bias=0.28, len_w=0.22, noise=0.10):
    if order == &quot;AB&quot;:
        q1, q2, l1, l2 = p[&quot;qa&quot;], p[&quot;qb&quot;], p[&quot;la&quot;], p[&quot;lb&quot;]
    else:
        q1, q2, l1, l2 = p[&quot;qb&quot;], p[&quot;qa&quot;], p[&quot;lb&quot;], p[&quot;la&quot;]
    score = (q1 - q2) + pos_bias + (len_w * (l1 - l2) / 100 if control_len else 0) + rng.gauss(0, noise)
    return 1 if score &gt; 0 else 0
def eval_pairs(name, swap, control_len):
    correct = follow = 0
    for p in pairs:
        p1 = judge_pair(p, &quot;AB&quot;, control_len)
        if swap:
            p2 = judge_pair(p, &quot;BA&quot;, control_len)
            follow += 1 if p1 == p2 else 0
            choice = 1 if (p1 + (1 - p2)) / 2 &gt; 0.5 else 0
        else:
            choice = p1
        correct += 1 if choice == p[&quot;human&quot;] else 0
    extra = f&quot; 两次都选先出现项 {follow/len(pairs):.1%}&quot; if swap else &quot;&quot;
    print(f&quot;{name}: 与人类一致 {correct}/{len(pairs)} = {correct/len(pairs):.1%}{extra}&quot;)
print(&quot;== 成对比较：40 对回答，人类偏好潜在质量更高者 ==&quot;)
print(f&quot;人类选择原 A 的比例 {sum(p[&#39;human&#39;] for p in pairs)/len(pairs):.1%}&quot;)
eval_pairs(&quot;单次呈现&quot;, False, True)
eval_pairs(&quot;仅换序平均&quot;, True, True)
eval_pairs(&quot;换序平均+长度归一&quot;, True, False)</code></pre><p>实际运行输出（2026-12-26，Python 3.12，仅标准库，seed=7）：</p><pre><code>== 点判门禁：60 条答案，人类按“正确+引用对”判定 ==
人类通过 23/60
无 rubric 单次打分: 准确率 68.3% 坏答案放行 37.8% (14/37) 好答案误杀 21.7% (5/23) kappa 0.376
四项 rubric 逐项判: 准确率 83.3% 坏答案放行 2.7% (1/37) 好答案误杀 39.1% (9/23) kappa 0.623
== 成对比较：40 对回答，人类偏好潜在质量更高者 ==
人类选择原 A 的比例 47.5%
单次呈现: 与人类一致 27/40 = 67.5%
仅换序平均: 与人类一致 31/40 = 77.5% 两次都选先出现项 55.0%
换序平均+长度归一: 与人类一致 32/40 = 80.0% 两次都选先出现项 50.0%</code></pre><p>四个判断。第一，<strong>无 rubric 的高准确率是假象</strong>：68.3% 准确率背后是 37.8% 的坏答案被放行、kappa 仅 0.376；只报准确率会以为裁判“基本可用”。第二，<strong>清单 rubric 把放行率压到 2.7%，代价是误杀率升到 39.1%</strong>：四项取“与”过严，9 条接近阈值的好答案被拦。正确应对不是把阈值松回高误杀，而是把“仅一项不达标且证据模糊”的样本送人工复核，形成三档路由。第三，<strong>位置偏差显著</strong>：人类选原 A 仅 47.5%，单次裁判却把 80% 的先出现项判胜；换序平均把一致率从 67.5% 提到 77.5%。第四，<strong>换序不是万能</strong>：加长度归一后一致率 80.0%，但仍有 50% 的对局两次都选先出现项——质量接近时，0.28 的位置加成仍压过质量差；这类对应输出平局或送人工。Demo 为合成参数，方法可复现，数字不可外推。</p><h2 id="六、把裁判接入门禁-三档路由、抽样复核与漂移监控" tabindex="-1">六、把裁判接入门禁：三档路由、抽样复核与漂移监控 <a class="header-anchor" href="#六、把裁判接入门禁-三档路由、抽样复核与漂移监控" aria-label="Permalink to &quot;六、把裁判接入门禁：三档路由、抽样复核与漂移监控&quot;">​</a></h2><p>校准达标后，把二值门禁改成<strong>三档路由</strong>：高置信 <code>pass</code> 进自动放行池，高置信 <code>fail</code> 进拦截池，卡在阈值附近、关键项证据不足或两次判定不一致的进 <code>review</code> 池。阈值按业务可接受的坏答案放行率反推，并约束人工复核量不超过团队吞吐。自动放行也要<strong>抽样人工复核</strong>：按风险分层抽 3%–10%，资金、权限、对外发送或新意图提高到 20% 以上；复核发现连续假阳性就暂停自动放行并回滚裁判版本。<code>review</code> 池的人工改写还回补为下一轮 rubric 与锚点例。</p><p><strong>漂移监控</strong>覆盖裁判侧（模型快照、rubric 改动）、数据侧（意图、语言、答案长度分布变化）与阈值侧（为通过而临时调参）。每周或每次发版前重放固定的“金标校准集”，看 kappa、FPR、FNR 与位置跟随率趋势；例如 kappa 相对基线降超 0.05、FPR 超 2%、翻转率超 30% 即告警。金标集与提示词、few-shot、锚点例隔离并留痕访问。相关统计口径见<a href="/agent/05-evaluation-safety/01-evals.html">评测总览</a>，线上信号回流见<a href="/agent/06-production/07-feedback-loop.html">反馈闭环</a>。</p><p>裁判校准本身也要算成本。成对双序意味着每条样本两次裁判调用，若再加多裁判投票与人工复核，单位样本成本可能是单次点判的三到五倍。可按风险分层：高风险门禁全量双序加人工抽检，低风险回归只跑单次清单并对不一致项复判。每次裁判调用的模型版本、输入摘要、输出与耗时都应写入评测账本，既方便复算争议样本，也能在账单异常时说明钱花在哪里；当线上日志的采样与脱敏策略变化时，还要同步检查金标集分布是否已与真实流量脱节。</p><h2 id="七、失效反例-裁判分涨了-6-分-线上投诉却没降" tabindex="-1">七、失效反例：裁判分涨了 6 分，线上投诉却没降 <a class="header-anchor" href="#七、失效反例-裁判分涨了-6-分-线上投诉却没降" aria-label="Permalink to &quot;七、失效反例：裁判分涨了 6 分，线上投诉却没降&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：一致率从 0.64 升到 0.81，放行率涨了 6 个点</div><ul><li><strong>现象</strong>：某客服 Agent 把裁判从单次 1–5 分升级为“换序 + 12 项 rubric”，离线一致率升到 0.81，发布门禁通过；上线两周，退款承诺类投诉没降，反多了“答得挺长但办错了”。</li><li><strong>根因</strong>：rubric 加入“结构清晰、解释充分”等长度相关项，长答案被加分；12 项只有 2 项硬失败，结论错误被平均值稀释；换序由裁判自己在提示里执行，常忘记对调；阈值在看到新分数后从 3.6 调到 3.2；校准集被复用为 few-shot，等于练过考题。</li><li><strong>验证</strong>：扩写/压缩同一答案做长度探针，胜率差 0.34；外部脚本强制 AB/BA 换序，位置跟随率 41%；版本历史显示阈值改动；金标集与 few-shot 比对命中 7 条。</li><li><strong>对策</strong>：删除长度项，把结论、引用、不得越权承诺设为硬失败；换序由外层脚本执行；阈值事前冻结；金标集隔离并换版重选；以坏答案放行率为第一门禁，抽 5% 自动放行样本人工复核。</li></ul></div><p>另有三类常见失效：<strong>用裁判评自己</strong>（同族偏好使一致率虚高，应异构裁判并对争议项仲裁）；<strong>平均值掩盖子组</strong>（总体 0.85，高风险退款子组仅 0.62 且仅 18 条，应分子组报告并单独设门槛）；<strong>拿旧分数比新裁判</strong>（新裁判整体更宽松，应重跑金标集重新定阈值后再比）。</p><h2 id="八、落地检查清单" tabindex="-1">八、落地检查清单 <a class="header-anchor" href="#八、落地检查清单" aria-label="Permalink to &quot;八、落地检查清单&quot;">​</a></h2><ol class="steps"><li><strong>写清构念与决策</strong>：明确裁判预测的动作、人类标签定义，以及假阳性与假阴性的相对代价。</li><li><strong>选协议再写提示</strong>：单条门槛用清单式点判，版本对比用双向换序成对比较；不直接问“好不好”。</li><li><strong>做偏差探针</strong>：位置（AB/BA）、长度（扩写/压缩）、同族（跨模型）各跑一组，记录跟随率与胜率差。</li><li><strong>建独立校准集</strong>：分层、双人标注并仲裁，记录人类一致率作为上限；与提示词、锚点例、调参隔离。</li><li><strong>报全四个数</strong>：坏答案放行率、好答案误杀率、kappa、混淆矩阵计数，附样本量与区间。</li><li><strong>三档路由加版本化</strong>：高置信通过/拦截，边界进人工；模型快照、rubric 哈希、阈值一起入版本，变更重跑校准。</li><li><strong>上线后监控漂移</strong>：重放金标集、抽检自动放行；kappa 或 FPR 越线即暂停自动放行、回滚并复盘。</li></ol><p>校准不是追求与人类 100% 一致，而是让每个自动判定都有可解释的误差边界、可追溯的版本与可执行的兜底。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[C]</strong> Zheng, L. et al. (2023). “Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena.” <em>arXiv:2306.05685</em>。用于点判/成对裁判、位置偏差、冗长偏差与自我偏好的分类。</li><li><strong>[C]</strong> Wang, P. et al. (2023). “Large Language Models are not Fair Evaluators.” <em>arXiv:2305.17926</em>。用于成对比较中的位置偏差与换序校准思路。</li><li><strong>[C]</strong> Liu, Y. et al. (2023). “G-Eval: NLG Evaluation using GPT-4 with Better Human Alignment.” <em>arXiv:2303.16634</em>。用于对照清单式 rubric 与评分设计；本文不引其分数。</li><li><strong>[C]</strong> Cohen, J. (1960). “A Coefficient of Agreement for Nominal Scales.” <em>Educational and Psychological Measurement</em>, 20(1), 37–46。用于 kappa 计算与判读边界。</li><li><strong>[B]</strong> Anthropic, “Demystifying evals for AI agents”（工程博客）。用于对照裁判校准与多层评测的工程实践；内容可能更新，以官方当前版本为准。</li><li><strong>[D]</strong> 60 条点判样本、40 对成对样本、质量分布、长度加分 0.9、位置偏好 0.28、长度权重 0.22 均为作者构造的合成参数，仅演示方法，不代表真实模型表现或行业基准。</li></ul><p>边界说明：所引论文以 arXiv 或期刊版本为准。裁判一致性高度依赖任务、rubric、模型版本与语言；“κ 低于 0.60 先别接门禁”等是工程起点，不是通用标准。Demo 的人类标签由确定性规则生成，未经真人标注，不能用来宣称现实裁判系统的准确率；真实校准需独立双盲标注与仲裁。</p>`,38)])])}const g=o(e,[["render",i]]);export{c as __pageData,g as default};
