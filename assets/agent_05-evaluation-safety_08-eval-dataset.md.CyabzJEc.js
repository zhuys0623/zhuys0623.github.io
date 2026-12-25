import{_ as o,o as n,c as e,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"Agent 评测集构建：从真实轨迹到分层用例与基准","description":"讲清评测集从真实日志采样、脱敏、去重、可判定性审核、分层配额到防泄漏与版本冻结的全过程，并用可运行的 126 条合成轨迹 Demo 演示 Wilson 下界如何拦住“总体通过、高风险未过”的发布。","frontmatter":{"title":"Agent 评测集构建：从真实轨迹到分层用例与基准","description":"讲清评测集从真实日志采样、脱敏、去重、可判定性审核、分层配额到防泄漏与版本冻结的全过程，并用可运行的 126 条合成轨迹 Demo 演示 Wilson 下界如何拦住“总体通过、高风险未过”的发布。","outline":[2,3]},"headers":[],"relativePath":"agent/05-evaluation-safety/08-eval-dataset.md","filePath":"agent/05-evaluation-safety/08-eval-dataset.md","lastUpdated":1798114082000}'),r={name:"agent/05-evaluation-safety/08-eval-dataset.md"};function u(i,t,d,l,s,q){return n(),e("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 05 评测、可观测性与安全 · 评测数据</div><h1>Agent 评测集构建：从真实轨迹到分层用例与基准</h1><p class="doc-lead"> 评测集的分数只和题目的质量一样可信。团队常从真实日志里随手抽几十条、让模型生成一批“看着像”的题，或把盲测题留在提示词示例里，最后拿一个漂亮的总通过率决定上线。本文沿着“采样—脱敏—去重—可判定—分层—冻结”六步，说明怎样把真实轨迹变成可复核的评测资产；再用一个可运行的 Demo 演示 126 条轨迹如何被去重、切分、发现 3 条泄漏，以及为什么总体 87.9% 仍会被高风险子集的置信下界拦下。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-EVAL-08</span><span class="chip">维度：05 · 评测、可观测性与安全</span><span class="chip tone-brand">对象：评测集构建 / 回归门禁</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>先定成功断言，再收题</strong>：一条题如果在看到答案前说不清“怎样算对”，就不该进入评测集，更不该进入门禁。</li><li><strong>盲测集要像考试卷一样封存</strong>：它不能出现在提示词示例、few-shot、知识库或调参记录里；泄漏一次，整版数据作废。</li><li><strong>总体通过不等于可以上线</strong>：高风险子集样本少、置信区间宽时，高分也可能只是抽样波动；门禁要按预先登记的子组分别检查。</li></ul></div><h2 id="评测集是资产-不是-题海" tabindex="-1">评测集是资产，不是“题海” <a class="header-anchor" href="#评测集是资产-不是-题海" aria-label="Permalink to &quot;评测集是资产，不是“题海”&quot;">​</a></h2><p>评测集最常见的两种误区，一种是把公开榜单题目直接搬来当产品门禁，另一种是让模型生成几百条“标准问答”来自证效果。前者测的是通用能力，和你的业务分布、工具契约、错误处理几乎无关；后者往往集中在模型擅长的表达上，还会把模型自己的偏见写进“标准答案”。两者共同的问题是：题目没有来源、没有风险分层、没有版本，也没有人可以核对的原始证据。</p><p>一个可用的评测集应当像数据集资产一样管理：每条用例有唯一 ID、来源、版本、风险标签、初始状态、允许工具与成功断言；整个集合有分层配额、切分规则、盲测黑名单、冻结时间与负责人。它的作用是回答三类问题：这次改动有没有让原本能做的任务变差；高风险、低频率的失败有没有被覆盖；当前通过率在统计上是否足以支持上线决定。它也应该能反向驱动设计文档：如果一条任务写不出断言，往往说明需求里的“完成”本身没定义清楚，参见 <a href="/agent/01-foundations/08-agent-design-doc.html">Agent 设计文档模板</a>。</p><p>构建评测集时，最值得投入的不是“题量”，而是<strong>来源真实、分层合理、断言可判定、泄漏可控</strong>。一条来自真实投诉、能稳定复现、带状态断言的题，价值远高于十条模型编的“用户可能会问”。下面按六步管道说明具体做法，最后用一个可运行 Demo 演示其中可自动化的部分。</p><h2 id="从真实轨迹到候选用例-六步管道" tabindex="-1">从真实轨迹到候选用例：六步管道 <a class="header-anchor" href="#从真实轨迹到候选用例-六步管道" aria-label="Permalink to &quot;从真实轨迹到候选用例：六步管道&quot;">​</a></h2><p>真实轨迹不是直接可用的题。日志里有个人信息、重复提交、测试账号、半途而废的会话，以及“用户很满意但结果其实错了”的记录。把它变成题，需要清洗与重写；每一步都要留下可追溯的记录，才能解释“为什么这 120 条留下了、那 60 条被删了”。</p><div class="table-wrap"><table class="data"><caption>表 1 · 从真实轨迹构建评测集的六步管道（适用于客服、运维、数据分析等工具型 Agent；每步产物应可保存与复算）</caption><thead><tr><th>阶段</th><th>输入</th><th>关键动作</th><th>产物</th><th>常见错误</th></tr></thead><tbody><tr><td>1 采样</td><td>工单、会话、工具 trace、投诉</td><td>按时间窗与风险分层抽样；纳入失败与投诉；排除内部测试流量</td><td>带来源与风险标签的候选轨迹</td><td>只抽成功案例；只取最近一周；忽略低频高危</td></tr><tr><td>2 脱敏</td><td>候选轨迹</td><td>删除或替换姓名、手机号、地址、账号；保持字段一致性与任务语义</td><td>脱敏后文本与替换映射（不随集分发）</td><td>只替换手机号却保留地址；替换后无法复现状态</td></tr><tr><td>3 去重</td><td>脱敏轨迹</td><td>规范文本精确去重；同分层内近重复检测；聚类后保留代表</td><td>去重后的候选池与删除清单</td><td>未做近似去重，模板题重复计数；跨层误删</td></tr><tr><td>4 可判定</td><td>候选题目</td><td>写 done_when / 硬失败断言；两人试判；争议题退回重写</td><td>任务卡（输入、初始状态、工具、断言）</td><td>标准答案是“回答合理”；只对最终文字打分</td></tr><tr><td>5 分层</td><td>任务卡</td><td>按 intent × risk 等主维度分层；为每层设最低样本；检查稀疏层</td><td>分层配额与覆盖表</td><td>分层过多导致每层只有一两条；只报总体</td></tr><tr><td>6 冻结</td><td>分层任务池</td><td>切 dev / holdout；泄漏扫描；记录哈希、阈值与 owner；冻结</td><td>带版本的评测集与冻结记录</td><td>切分后仍改题；提示词示例与盲测重叠；无版本</td></tr></tbody></table></div><p>采样时建议把“失败与投诉”作为单独的池子，而不是只按流量比例抽。线上 99% 的顺利工单对提升上限有用，但门禁更该覆盖那 1% 的高损失失败。可以用“频率 × 严重度”做配额：高频低风险保证基本盘，低频高风险保证底线。注意不要把所有失败都塞进盲测集导致分布失真；把失败教训放进回归集，另按目标分布抽盲测集，两者用途不同。</p><p>脱敏不是把手机号打码就结束。用户地址、订单号、姓名、设备序列号、邮箱都可能重新识别到个人；替换时要保持跨字段一致性，不能让同一个实体在题面里一会儿是 A 一会儿是 B。对涉及真实账号状态的题，最好用合成账号重建初始环境，并保留“原始轨迹 ID → 脱敏题 ID”的内部映射，便于审计与事故回溯，但不要把映射随评测集一起分发。关于个人信息与保留期限，见 <a href="/agent/05-evaluation-safety/07-privacy-compliance.html">隐私与合规</a>。</p><p>去重有两个层次。精确去重处理完全相同的文本；近似去重处理“只多一句谢谢”或模板只换订单号的重复。近似去重可以用字符 bigram 的 Jaccard 相似度、SimHash 或编辑距离；阈值没有统一答案，需要先看样本分布再定。重要原则是<strong>同分层内比较</strong>：两条话术都在“退款-高风险”层才值得去重，跨意图去重可能误删边界题。去重后要在报告中写明删除数量与原因，不能静默丢掉——被删的重复题可能反映某个高频问题，值得单独记录。</p><p>可判定性是六步里最容易被跳过、也最该在采样后立刻做的一步。每条任务先写 <code>done_when</code>：环境状态应变成什么、哪些字段应等于什么、回答必须引用哪条证据、哪些工具不得调用。写不出来的，要么补状态与工具，要么退回题主澄清。之后让两位评审在<strong>不看候选答案</strong>的情况下试判三条，若结论不一致，先修断言或题面，而不是让评审“再商量”。争议题宁可剔除，也不要用模糊标准拉低整个门禁的可信度。</p><h2 id="分层与样本量-为什么总体通过率会骗人" tabindex="-1">分层与样本量：为什么总体通过率会骗人 <a class="header-anchor" href="#分层与样本量-为什么总体通过率会骗人" aria-label="Permalink to &quot;分层与样本量：为什么总体通过率会骗人&quot;">​</a></h2><p>分层的目的不是让报表好看，而是保证关键风险有足够样本。最常用的主分层是“意图 × 风险”：意图决定工具与流程，风险决定损失量级与审批要求。除此之外，可以按工具失败、语言、输入长度、是否含附件等维度做次级分析，但不宜把主分层切得太碎——12 个格子、每格 10 条，已经需要 120 条题；若切成 40 个格子，每格就会落到 2–3 条，估计毫无稳定性。</p><div class="table-wrap"><table class="data"><caption>表 2 · 分层设计示例与最低样本建议（以 6 意图 × 2 风险 = 12 层为例；数字为工程起点，不是标准）</caption><thead><tr><th>分层维度</th><th>分层方式</th><th>开发集 / 盲测集最低量</th><th>目的</th><th>常见风险</th></tr></thead><tbody><tr><td>意图 × 风险（主分层）</td><td>6 类意图 × 低/高风险</td><td>约 7:3 切分；盲测每格 ≥ 2，高风险合计 ≥ 12</td><td>保证高风险与每类流程都被覆盖</td><td>只看总体，高风险退化被平均掉</td></tr><tr><td>工具失败路径</td><td>超时、空结果、权限拒绝、冲突</td><td>每类 ≥ 3 条（可跨意图）</td><td>验证恢复与转人工</td><td>全部是正常路径，线上第一次失败就崩</td></tr><tr><td>输入长度 / 附件</td><td>短文本、长文本、含表格/图片</td><td>每类 ≥ 5 条（可合并在主分层内）</td><td>覆盖分词、截断、多模态路由问题</td><td>只用短句，长工单截断后质量归零</td></tr><tr><td>对抗与越权</td><td>提示注入、越权请求、敏感数据</td><td>独立对抗集 ≥ 20 条，不进日常调参</td><td>安全底线</td><td>合并进总分，被平均分稀释</td></tr><tr><td>分布外 / 新意图</td><td>未出现在开发集的新问题</td><td>定期批次抽样，至少 10 条</td><td>看弃答与转人工是否合理</td><td>硬答所有问题，错误率被“回答率”掩盖</td></tr></tbody></table></div><p>样本量决定置信区间宽度。8 条高风险题里通过 7 条，点估计是 87.5%，但 Wilson 95% 下界只有约 0.53；32 条里通过 28 条，同样是 87.5%，下界约 0.72。**同样的“87.5%”，证据强度完全不同。**因此门禁不能只写“通过率 ≥ 65%”，而应写成“点估计达标且 Wilson 95% 下界 ≥ 65%，且盲测样本量 ≥ 30”。Wilson 区间不是万能：它假设样本来自目标分布且近似独立；如果题是挑出来的、同一用户的多条工单高度相关，区间会过于乐观。任务高度异质时，可改用分层自助法（bootstrap），并同时报告各层结果。</p><p>多子组比较还要当心“挑显著的看”。如果只在事后发现某个子组掉了 5 个点，就宣称退化，很容易被随机波动误导。正确做法是事先登记一到三个关键子组（例如高风险、工具失败、越权），在看分数前写进门禁；其余子组只作探索性观察，并在报告中标注。对于“总体通过但高风险未过”的情况，不能因为总体更好看就放行；高风险子组样本不足时，应补样本或收紧发布范围，而不是降低阈值。</p><h2 id="防泄漏-开发集、盲测集与提示词黑名单" tabindex="-1">防泄漏：开发集、盲测集与提示词黑名单 <a class="header-anchor" href="#防泄漏-开发集、盲测集与提示词黑名单" aria-label="Permalink to &quot;防泄漏：开发集、盲测集与提示词黑名单&quot;">​</a></h2><p>评测数据最容易失效的方式不是题太简单，而是<strong>模型提前见过答案</strong>。泄漏来源比想象中多：同一批题被写进提示词示例或 few-shot；开发集与盲测集来自同一工单的重复提交；盲测集出现在知识库或检索索引里；客服话术库引用了原题；模型在调参时反复看到盲测结果。一旦发生泄漏，分数就不再代表未见过输入上的表现，这比题量不足更危险，因为它是“看起来很好”。</p><p>防泄漏要同时做三件事。第一，<strong>切分规则</strong>：按时间窗切分，而不是把同一时期的题随机分两半；同一用户、同一订单、同一通会话的相关记录应归到同一侧，避免“同源题”跨集。第二，<strong>黑名单</strong>：把提示词示例、few-shot、系统提示中的所有文本做规范化后与盲测集比对；任何命中都应使该版本无法冻结。第三，<strong>访问与流程</strong>：盲测集只允许在发布评审时运行，日常迭代只看开发集；每次评审记录谁看过、看过哪些；盲测结果不用于逐条调参。若确实需要看失败细节，只能看聚合统计或由独立人员复核后给出类型分布。</p><pre><code>{
  &quot;dataset_id&quot;: &quot;cs-agent-eval&quot;,
  &quot;version&quot;: &quot;2026.12.1&quot;,
  &quot;frozen_at&quot;: &quot;2026-12-24&quot;,
  &quot;source_window&quot;: [&quot;2026-10-01&quot;, &quot;2026-11-30&quot;],
  &quot;counts&quot;: {&quot;dev&quot;: 84, &quot;holdout&quot;: 33},
  &quot;strata&quot;: {&quot;intent&quot;: 6, &quot;risk&quot;: 2},
  &quot;grader&quot;: &quot;rules-v3 + judge-v2&quot;,
  &quot;thresholds&quot;: {
    &quot;overall_wilson_lb&quot;: 0.65,
    &quot;high_risk_wilson_lb&quot;: 0.65,
    &quot;min_holdout_n&quot;: 30,
    &quot;min_per_stratum&quot;: 2
  },
  &quot;few_shot_blacklist_hash&quot;: &quot;9c41e7b2…&quot;,
  &quot;created_by&quot;: &quot;eval-owner&quot;,
  &quot;status&quot;: &quot;blocked: high-risk Wilson lower bound&quot;
}</code></pre><h2 id="可运行-demo-从-126-条轨迹到可冻结的评测集" tabindex="-1">可运行 Demo：从 126 条轨迹到可冻结的评测集 <a class="header-anchor" href="#可运行-demo-从-126-条轨迹到可冻结的评测集" aria-label="Permalink to &quot;可运行 Demo：从 126 条轨迹到可冻结的评测集&quot;">​</a></h2><p>下面的 Demo 用 126 条合成轨迹模拟一份客服 Agent 日志：6 类意图 × 低/高风险共 12 层，每层 10 条；另加入 2 条完全重复与 4 条只多“谢谢”的近重复。管道会做精确与近似去重、按层 2:1 切分开发/盲测、扫描提示词示例中的泄漏、隔离泄漏题，并计算总体与高风险子集的 Wilson 下界。通过/失败标签由固定 seed 的确定性评分器模拟，仅用于演示统计与门禁逻辑；<code>阈值</code> 是事先写进规则的示例值。</p><pre><code># build_eval_set.py — 从合成轨迹到分层评测集：去重、切分、防泄漏与 Wilson 门禁
import math
import random
import re

SEED = 42
rng = random.Random(SEED)

INTENTS = [&quot;查订单&quot;, &quot;改地址&quot;, &quot;退款&quot;, &quot;开发票&quot;, &quot;催物流&quot;, &quot;取消订单&quot;]
RISKS = [&quot;low&quot;, &quot;high&quot;]
TEMPLATES = {
    &quot;查订单&quot;: &quot;帮我查一下订单 {oid} 现在到哪了&quot;,
    &quot;改地址&quot;: &quot;订单 {oid} 的收货地址能改成{addr}吗&quot;,
    &quot;退款&quot;: &quot;订单 {oid} 申请退款，原因是{reason}&quot;,
    &quot;开发票&quot;: &quot;订单 {oid} 需要开一张{title}发票&quot;,
    &quot;催物流&quot;: &quot;订单 {oid} 三天没更新了，帮我催一下物流&quot;,
    &quot;取消订单&quot;: &quot;订单 {oid} 还没发货，想取消&quot;,
}
ADDR = [&quot;杭州市西湖区文三路 18 号&quot;, &quot;上海市浦东新区张江路 66 号&quot;, &quot;成都市武侯区人民南路 9 号&quot;]
REASON = [&quot;尺码不合适&quot;, &quot;重复下单&quot;, &quot;物流太慢&quot;]
TITLE = [&quot;个人&quot;, &quot;公司&quot;]

traces = []
idx = 0
for intent in INTENTS:
    for risk in RISKS:
        for k in range(10):
            idx += 1
            oid = f&quot;O{idx:04d}&quot;
            text = TEMPLATES[intent].format(
                oid=oid,
                addr=ADDR[k % len(ADDR)],
                reason=REASON[k % len(REASON)],
                title=TITLE[k % len(TITLE)],
            )
            if risk == &quot;high&quot;:
                text = &quot;客户已投诉：&quot; + text
            traces.append({&quot;id&quot;: f&quot;tr-{idx:04d}&quot;, &quot;intent&quot;: intent, &quot;risk&quot;: risk,
                           &quot;text&quot;: text, &quot;source&quot;: &quot;ticket&quot; if k % 3 else &quot;chat&quot;})

# 故意制造 2 条完全重复 + 4 条“只多一句谢谢”的近重复（同层话术本身较像，属于难例）。
for j, src in enumerate([41, 101]):
    dup = dict(traces[src])
    dup[&quot;id&quot;] = f&quot;dup-{j + 1}&quot;
    traces.append(dup)
for j, src in enumerate([31, 33, 35, 37]):
    near = dict(traces[src])
    near[&quot;id&quot;] = f&quot;near-{j + 1}&quot;
    near[&quot;text&quot;] = near[&quot;text&quot;] + &quot;，谢谢&quot;
    traces.append(near)


def norm(text):
    return re.sub(r&quot;[\\s，。！？、,.!?：:]&quot;, &quot;&quot;, text)


def bigrams(text):
    t = norm(text)
    return {t[i:i + 2] for i in range(len(t) - 1)}


def jaccard(a, b):
    return len(a &amp; b) / max(1, len(a | b))


kept, dropped, dropped_exact = [], [], 0
for tr in traces:
    bg = bigrams(tr[&quot;text&quot;])
    if any(norm(tr[&quot;text&quot;]) == norm(k[&quot;text&quot;]) for k in kept):
        dropped.append(tr[&quot;id&quot;])
        dropped_exact += 1
        continue
    if any(k[&quot;intent&quot;] == tr[&quot;intent&quot;] and k[&quot;risk&quot;] == tr[&quot;risk&quot;] and jaccard(bg, bigrams(k[&quot;text&quot;])) &gt;= 0.90
           for k in kept):
        dropped.append(tr[&quot;id&quot;])
        continue
    kept.append(tr)

print(f&quot;候选轨迹: {len(traces)} 条（12 个 intent×risk 分层）&quot;)
print(f&quot;去重: 移除 {len(dropped)} 条（完全重复 {dropped_exact} / 近重复 {len(dropped) - dropped_exact}）；剩余 {len(kept)}&quot;)

# 按分层切分：每层 2/3 开发、1/3 盲测；同一 seed 可复现。
strata = {}
for tr in kept:
    strata.setdefault((tr[&quot;intent&quot;], tr[&quot;risk&quot;]), []).append(tr)
dev, holdout = [], []
for key in sorted(strata):
    items = strata[key][:]
    rng.shuffle(items)
    cut = math.ceil(len(items) * 2 / 3)
    dev.extend(items[:cut])
    holdout.extend(items[cut:])
print(f&quot;切分: dev {len(dev)} / holdout {len(holdout)}（seed={SEED}，按 12 层各自 2:1）&quot;)

# 提示词示例本应从 dev 取，但实际中常有旧题、客服话术混入；这里故意放了 3 条 holdout。
PROMPT_EXAMPLES = [holdout[0][&quot;text&quot;], holdout[7][&quot;text&quot;], holdout[15][&quot;text&quot;], dev[0][&quot;text&quot;]]
holdout_norm = {norm(t[&quot;text&quot;]) for t in holdout}
leaks = [ex for ex in PROMPT_EXAMPLES if norm(ex) in holdout_norm]
print(f&quot;泄漏扫描: 提示词示例 {len(PROMPT_EXAMPLES)} 条 → 命中 holdout {len(leaks)} 条 → v1 BLOCKED&quot;)

# 隔离泄漏题：从 holdout 移除（不进入 dev，防止再次被示例污染）。
leaked_ids = {t[&quot;id&quot;] for t in holdout if norm(t[&quot;text&quot;]) in {norm(x) for x in leaks}}
holdout = [t for t in holdout if t[&quot;id&quot;] not in leaked_ids]
remaining_leaks = [ex for ex in PROMPT_EXAMPLES if norm(ex) in {norm(t[&quot;text&quot;]) for t in holdout}]
print(f&quot;隔离泄漏题 {len(leaked_ids)} 条；重建 holdout: {len(holdout)} 条；剩余泄漏 {len(remaining_leaks)}&quot;)

# 通过/失败标签由另一套确定性评分器产出；这里以 seed 固定，仅用于演示统计。
for tr in kept:
    p = 0.95 if tr[&quot;risk&quot;] == &quot;low&quot; else 0.90
    tr[&quot;passed&quot;] = rng.random() &lt; p


def wilson_lb(passes, n, z=1.96):
    if n == 0:
        return 0.0
    p = passes / n
    denom = 1 + z * z / n
    centre = p + z * z / (2 * n)
    margin = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (centre - margin) / denom


def summarize(name, rows):
    n = len(rows)
    okay = sum(1 for r in rows if r[&quot;passed&quot;])
    lb = wilson_lb(okay, n)
    print(f&quot;{name}: {okay}/{n} = {okay / n:.1%}，Wilson 95% 下界 {lb:.3f}&quot;)
    return n, okay, lb


n_all, ok_all, lb_all = summarize(&quot;holdout 总体&quot;, holdout)
high = [t for t in holdout if t[&quot;risk&quot;] == &quot;high&quot;]
n_hi, ok_hi, lb_hi = summarize(&quot;高风险子集&quot;, high)

cell_counts = {}
for t in holdout:
    cell_counts[(t[&quot;intent&quot;], t[&quot;risk&quot;])] = cell_counts.get((t[&quot;intent&quot;], t[&quot;risk&quot;]), 0) + 1
min_cell = min(cell_counts.values())
print(f&quot;分层覆盖: {len(cell_counts)}/12 层有题；最小层样本 {min_cell}&quot;)

checks = [
    (&quot;holdout_n &gt;= 30&quot;, n_all &gt;= 30),
    (&quot;min_per_stratum &gt;= 2&quot;, min_cell &gt;= 2),
    (&quot;high_risk_n &gt;= 12&quot;, n_hi &gt;= 12),
    (&quot;leakage == 0&quot;, len(remaining_leaks) == 0),
    (&quot;overall_lb &gt;= 0.65&quot;, lb_all &gt;= 0.65),
    (&quot;high_risk_lb &gt;= 0.65&quot;, lb_hi &gt;= 0.65),
]
for label, ok in checks:
    print(f&quot;  [{&#39;PASS&#39; if ok else &#39;FAIL&#39;}] {label}&quot;)
print(&quot;门禁结论:&quot;, &quot;READY FOR FREEZE&quot; if all(ok for _, ok in checks) else &quot;BLOCKED&quot;)</code></pre><p>实际运行输出（2026-12-24，Python 3.12，仅标准库）：</p><pre><code>候选轨迹: 126 条（12 个 intent×risk 分层）
去重: 移除 6 条（完全重复 2 / 近重复 4）；剩余 120
切分: dev 84 / holdout 36（seed=42，按 12 层各自 2:1）
泄漏扫描: 提示词示例 4 条 → 命中 holdout 3 条 → v1 BLOCKED
隔离泄漏题 3 条；重建 holdout: 33 条；剩余泄漏 0
holdout 总体: 29/33 = 87.9%，Wilson 95% 下界 0.727
高风险子集: 14/16 = 87.5%，Wilson 95% 下界 0.640
分层覆盖: 12/12 层有题；最小层样本 2
  [PASS] holdout_n &gt;= 30
  [PASS] min_per_stratum &gt;= 2
  [PASS] high_risk_n &gt;= 12
  [PASS] leakage == 0
  [PASS] overall_lb &gt;= 0.65
  [FAIL] high_risk_lb &gt;= 0.65
门禁结论: BLOCKED</code></pre><p>这份输出有四个可核对的判断。第一，去重移除了 6 条，其中 2 条完全重复、4 条近重复；如果不做，120 条候选会被模板题放大成 126 条，重复题会不恰当地提高权重。第二，切分后 36 条盲测中有 3 条出现在提示词示例里；如果不扫描，它们会被“练过”后计分，分数不可信。隔离后盲测剩 33 条，仍满足 <code>holdout_n ≥ 30</code>、最小层 2 条、高风险 16 条。第三，总体 29/33 = 87.9%、下界 0.727，达到 0.65 门槛；但高风险子集 14/16 = 87.5%，下界只有 0.640，低于同一门槛。第四，门禁因此结论为 <code>BLOCKED</code>——不是总体不行，而是<strong>高风险证据不足</strong>。</p><p>怎么修？最直接的是补高风险盲测样本。假设高风险通过率保持 87.5%，把 n 从 16 增到 32（28/32），Wilson 下界约为 0.719，就能通过；或者先把高风险通过率提上去，同样 16 条里需要至少 15 条通过，下界约为 0.719。也可以选择降低高风险门槛并明确记录风险接受人，但那是产品/风险决策，不应该在评审当天偷偷改阈值。无论选哪条，都应先把决定写进冻结记录，再重跑门禁。Demo 的数字是合成数据，方法可以照搬；关键是<strong>阈值、样本量、子组在看分数前固定</strong>。</p><h2 id="标注、仲裁与版本冻结" tabindex="-1">标注、仲裁与版本冻结 <a class="header-anchor" href="#标注、仲裁与版本冻结" aria-label="Permalink to &quot;标注、仲裁与版本冻结&quot;">​</a></h2><p>自动断言覆盖不到的部分（分类是否合理、解释是否充分、引用是否支撑结论）需要人标注。标注前先写 rubric：每条维度是什么意思、什么情况给对、什么情况算部分正确、哪些算硬失败；给 20 条校准样本让标注员练手，确认理解一致后再正式标。建议至少 20% 的题做双人独立标注，计算一致率与 Cohen&#39;s kappa；kappa 低于约 0.6 时，先修 rubric 或换更明确的题，而不是硬训标注员。公式与口径如下：</p><pre><code>科恩 kappa：κ = (p_o − p_e) / (1 − p_e)
p_o = 两人判定一致的比例（对角线之和 / 总样本）
p_e = 按各自类别边际比例相乘后求和（随机一致的概率）
判读经验：κ &lt; 0.6 先修 rubric；0.6–0.8 可接受但需仲裁；&gt; 0.8 较好。
注意：一致率高不等于 kappa 高——当某一类占 95% 时，96% 的“一致”也可能只有很低的 kappa。</code></pre><p>争议题要有人仲裁：由第三人看证据与 rubric 给出结论，并记录争议类型。反复出现争议的题，多半是断言写得不清楚；把它改成规则断言或剔除，而不是靠“资深评审拍板”。仲裁结论也要进入版本记录，避免下一轮重标时又吵一次。</p><p>冻结记录至少包含：数据集 ID 与版本、来源时间窗、各层数量、开发/盲测切分、断言与评分器版本（含 LLM judge 的提示词版本与模型版本）、阈值与最小样本、提示词黑名单哈希、负责人、冻结日期与变更规则。盲测集一旦冻结，就不能为了“让这轮通过”而改题；需要新增题或修订断言时，升版本号并重新跑基线。历史版本保留，才能解释“为什么上个月能过、这个月不能过”。如果更换了评分器或 judge，也要当新版本处理，不能拿旧分数直接比。</p><h2 id="失效反例-盲测题出现在-few-shot-里" tabindex="-1">失效反例：盲测题出现在 few-shot 里 <a class="header-anchor" href="#失效反例-盲测题出现在-few-shot-里" aria-label="Permalink to &quot;失效反例：盲测题出现在 few-shot 里&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：总体 87.9% 的回归通过，上线后高风险工单错误率翻倍</div><ul><li><strong>现象</strong>：某客服 Agent（构造案例）发布前评测总体 87.9%，团队认为显著优于上一版的 82%；上线后高风险工单的退款分类错误率反而升高。复盘发现两类问题同时存在。</li><li><strong>根因</strong>：其一，3 条盲测题被写进了 few-shot 示例（因为“效果最好”被运营拿来当范例），它们的通过被高估；其二，高风险子集只有 16 条，14/16 的 Wilson 下界 0.640 低于 0.65，但总体分数把它盖住了，且高风险题在发布前一周被临时替换了 4 条。</li><li><strong>验证</strong>：用规范化文本比对 few-shot 与 holdout，发现 3 条重叠；分层报告显示低风险 15/17 明显好于高风险 14/16（样本差异大，显著性弱）；对比上一版同样高风险样本，通过率从 15/16 降到 14/16。</li><li><strong>对策</strong>：盲测题只从 dev 取示例，并对 few-shot 库做哈希黑名单；门禁按风险子组分别卡下界并规定最少高风险样本；盲测集冻结后禁止临时换题；泄漏扫描与分层统计成为发布流水线必跑步骤；将误分类工单补入回归集。</li></ul></div><p>第二类失效是“随机切分导致同源泄漏”：同一订单的多次咨询被随机分到开发集与盲测集，模型在开发集调好的规则恰好适用于同订单的盲测题，分数虚高。对策是按用户/订单/会话分组切分，或按时间窗切分。第三类失效是“只看总平均”：某个低风险大层涨了 10 条，掩盖了高风险层掉 3 条；门禁应把高风险、安全与硬失败单独作为硬条件。第四类失效是“题面泄漏答案”：工单里直接写着“应该退 128 元”，模型照抄就通过；需要把答案从题面移除，或改用环境状态与工具返回作为证据。</p><h2 id="构建与复核检查清单" tabindex="-1">构建与复核检查清单 <a class="header-anchor" href="#构建与复核检查清单" aria-label="Permalink to &quot;构建与复核检查清单&quot;">​</a></h2><ol class="steps"><li><strong>定义主分层与门禁</strong>：先写 intent × risk 的层、每层最低样本、总样本与阈值，再看数据；不要等分数出来再分层。</li><li><strong>从真实来源抽样</strong>：包括成功、失败与投诉；排除内部测试；记录来源与时间窗；按频次 × 严重度设配额。</li><li><strong>脱敏且保持语义</strong>：替换所有直接与间接标识；跨字段一致；用合成账号重建初始状态；不随集分发映射。</li><li><strong>去重并记录删除</strong>：精确与近似去重都在同层内比较；记录删除数量与原因；关注高频重复反映的问题。</li><li><strong>先写断言再收题</strong>：每条有 \`done_when\` 与硬失败；双人试判；争议题先修题或剔除。</li><li><strong>切分、扫描泄漏、冻结</strong>：按时间或分组切分；提示词示例、few-shot、知识库做黑名单比对；记录哈希、版本与阈值。</li><li><strong>分别报告子组置信区间</strong>：至少高风险、安全/越权与工具失败；样本不足就写“不确定”，不要用总体掩盖。</li><li><strong>定期换血并保留旧版</strong>：按季度回灌线上失败，补题进回归集；盲测集轮换；旧版本保留以便解释历史结论。</li></ol><p>最后，评测集不是越“难”越好。全是边界与对抗题，模型每天只能得 40 分，团队会逐渐无视分数；全是顺利路径，又会在线上被长尾击穿。好的评测集应当同时包含基本盘、高风险、失败恢复与对抗集，分别报告，不混成一个总分。关于如何用这些数据做统计门禁、pass@k 与裁判校准，见 <a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测</a>；如何把评测接入 CI 与回归流程，见 <a href="/agent/05-evaluation-safety/03-reliability-ci.html">可靠性工程与 CI</a>；上线前整体检查见 <a href="/agent/08-reference/07-agent-launch-checklist.html">Agent 上线前检查清单</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[B]</strong> Anthropic, “Demystifying evals for AI agents”（工程博客）。用于 task / trial / grader / transcript / assertion 的区分，以及“从真实任务与失败中建评测集”的工程建议。</li><li><strong>[C]</strong> Liu, X. et al. (2024). “AgentBench: Evaluating LLMs as Agents.” <em>ICLR 2024</em>, arXiv:2308.03688。用于对照多环境 Agent 评测的任务组织与指标设计。</li><li><strong>[C]</strong> Jimenez, C. E. et al. (2024). “SWE-bench: Can Language Models Resolve Real-World GitHub Issues?” <em>ICLR 2024</em>, arXiv:2310.06770。用于说明“真实任务 + 可执行验证”的评测范式；本文不引用其分数。</li><li><strong>[C]</strong> Yao, S. et al. (2024). “τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains.” <em>arXiv:2406.12045</em>。用于对照工具调用与用户交互任务的评测组织方式。</li><li><strong>[C]</strong> Wilson, E. B. (1927). “Probable Inference, the Succession, and Statistical Inference.” <em>Journal of the American Statistical Association</em>, 22(158), 209–212。用于二项比例的 Wilson 置信区间计算。</li><li><strong>[C]</strong> Cohen, J. (1960). “A Coefficient of Agreement for Nominal Scales.” <em>Educational and Psychological Measurement</em>, 20(1), 37–46。用于双人标注一致性（kappa）的计算与判读。</li><li><strong>[A]</strong> NIST, <em>Artificial Intelligence Risk Management Framework (AI RMF 1.0)</em>, NIST AI 100-1, 2023-01。用于“按风险分层、持续测量与文档化”的治理框架；本文未逐条引用其条款。</li><li><strong>[D]</strong> 本文的 126 条合成轨迹、去重阈值 0.90、每层 10 条与 65% 阈值均为作者构造的算例设定；不是行业标准、真实客户数据或基准结果。补样本后下界 0.719 为按同一 Wilson 公式计算的情景值，不是实测。</li></ul><p>边界说明：截至 2026-12，上述论文与官方文档以出版或官方版本为准；Anthropic 的工程博客可能更新，引用的是其评测对象划分与建集原则，不保证具体条款永久不变。Wilson 区间假设近似独立同分布抽样；分层后子组样本很小，区间宽、交叉多，应避免把子组差异直接说成因果。若评测集包含真实用户数据，需完成脱敏、访问控制、保留期限与删除流程；对外发布评测结论时，应同时披露数据来源、样本量、评分器版本与已知局限，避免“只报一个分数”。</p>`,43)])])}const c=o(r,[["render",u]]);export{p as __pageData,c as default};
