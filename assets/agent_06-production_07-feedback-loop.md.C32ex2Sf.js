import{_ as n,o,c as r,a6 as e}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"线上反馈闭环：用户评分、数据回流与版本迭代","description":"把用户评分、隐式信号与结果标签拼成可用的反馈闭环：识别覆盖偏差与静默失败，按严重度与置信下界排问题，把可复现样本沉淀为回归集，并用可运行的 A/B 样本量算例说明为什么 200/臂 证明不了 +2.5 个点。","frontmatter":{"title":"线上反馈闭环：用户评分、数据回流与版本迭代","description":"把用户评分、隐式信号与结果标签拼成可用的反馈闭环：识别覆盖偏差与静默失败，按严重度与置信下界排问题，把可复现样本沉淀为回归集，并用可运行的 A/B 样本量算例说明为什么 200/臂 证明不了 +2.5 个点。","outline":[2,3]},"headers":[],"relativePath":"agent/06-production/07-feedback-loop.md","filePath":"agent/06-production/07-feedback-loop.md","lastUpdated":1798101588000}'),s={name:"agent/06-production/07-feedback-loop.md"};function a(i,t,u,l,d,g){return o(),r("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">Agent · 06 生产化与服务交付 · 线上反馈闭环</div><h1>线上反馈闭环：用户评分、数据回流与版本迭代</h1><p class="doc-lead"> 上线之后，团队最容易做的“闭环”是盯着点赞率：这周 72%，改完提示词 75%，大家庆祝。可点赞的人往往是最活跃的那一小撮，不满的人未必留评，结果没解决的人也可能顺手点个赞；等投诉与重开率上来，才发现优化的是评分、不是任务成功率。本页把反馈闭环当作一个带偏差的测量系统来设计：先分清显式评分、隐式修正与结果标签各自能说明什么，再讲问题归因、回归集准入、版本迭代与 A/B 样本量；最后用一周合成数据跑出一个可复算的 Demo，看原始 CSAT 72.9% 如何被校正到 68.5%，以及为什么 200/臂 的“+2.5 个点”证明不了任何事。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PROD-07</span><span class="chip">维度：06 · 生产化与服务交付</span><span class="chip tone-brand">对象：线上 Agent / 反馈与迭代系统</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">反馈闭环的四条原则</div><ul><li><strong>评分是信号，不是真值</strong>：谁愿意评分、在什么情况下评分，本身就有选择偏差；必须和结果标签（是否解决、是否重开、是否转人工）对齐后再下结论。</li><li><strong>先看分母，再看分数</strong>：留评率、各分群覆盖率、未留评任务的结果，决定了一个百分比能代表谁。</li><li><strong>回流的是“可复现的失败”，不是全部日志</strong>：带输入、环境、期望与证据的样本才配进回归集；原样搬进生产数据只会把噪声和隐私风险一起带进来。</li><li><strong>版本迭代要有对照与护栏</strong>：主指标之外设护栏（转人工率、重开率、时延、成本），并用有统计把握的样本或固定评测集验证，不用几十个赞宣布提升。</li></ul></div><h2 id="反馈不是标签-显式、隐式与结果三层信号" tabindex="-1">反馈不是标签：显式、隐式与结果三层信号 <a class="header-anchor" href="#反馈不是标签-显式、隐式与结果三层信号" aria-label="Permalink to &quot;反馈不是标签：显式、隐式与结果三层信号&quot;">​</a></h2><p>线上的反馈至少有三种来源，它们的覆盖、偏差与用途各不相同。<strong>显式反馈</strong>是用户主动给的：点赞点踩、1–5 分、文字吐槽、原因标签、NPS。它最容易被采集，也最容易被误用：愿意点的人通常是重度用户或情绪最强者，留评率常只有个位数到一两成；同一满意度的不同用户评分尺度也不同；用户可能对“态度好”点赞，哪怕问题没解决。<strong>隐式反馈</strong>是行为留下的：重新生成、复制、编辑、追问、转人工、放弃会话、反复打开同一工单。它覆盖面更广、成本更低，但含义模糊：重新生成可能是答案不好，也可能只是用户想换个说法；复制可能是好用，也可能只是为了粘贴到别处核对。<strong>结果标签</strong>来自业务系统：24 小时内是否解决、7 天内是否重开、是否升级投诉、退款是否被驳回、是否产生二次联系。它最接近“任务是否完成”，但往往有延迟、定义依赖业务、且不是每个任务都有。</p><p>三层信号应当组合使用：结果标签定义“做没做对”，显式反馈解释“用户感受与原因”，隐式信号提供高频的早期预警。只看向评分，会把“会哄用户”当成“会解决问题”；只看结果，会漏掉体验摩擦、解释不清、工具难用这些先于失败出现的信号。一个可操作的约定是：<strong>主指标用结果标签，体验指标用显式与隐式反馈，两者出现分歧时优先排查分歧</strong>，而不是挑好看的那个汇报。</p><div class="table-wrap"><table class="data"><caption>表 1：三类反馈信号的特征、偏差与用法（比例为工程经验示意，需以自身数据测量）</caption><thead><tr><th>信号</th><th>典型采集</th><th>覆盖与时效</th><th>主要偏差</th><th>适合回答</th><th>误用风险</th></tr></thead><tbody><tr><td>显式评分 / 文本</td><td>点赞点踩、1–5 分、原因标签、吐槽</td><td>留评率低（常个位数到两成）；即时</td><td>自选择、评分尺度、情绪主导、静默失败者点赞</td><td>用户感受、具体不满点、改进优先级线索</td><td>把 CSAT 当任务成功率；用少数愤怒反馈代表整体</td></tr><tr><td>隐式行为</td><td>重新生成、追问、复制、编辑、转人工、放弃</td><td>全覆盖；即时</td><td>动机歧义、界面位置影响、机器人/测试流量</td><td>交互摩擦、早期预警、埋点异常</td><td>把重新生成直接当失败；忽略“复制后核对”的含义</td></tr><tr><td>结果标签</td><td>24h 解决、7 天重开、升级投诉、退款结果、二次联系</td><td>依赖业务闭环；延迟数小时到数天</td><td>定义不一致、漏记线下解决、时间窗敏感</td><td>任务是否真正完成、长期质量、分群差异</td><td>口径频繁变更；只看短窗口漏掉重开</td></tr><tr><td>人工评审</td><td>抽检对话、标注对错与原因、红队样例</td><td>样本小；数小时到数天</td><td>评审者偏差、标注一致性、抽样非随机</td><td>细粒度错误归因、构建黄金集、校准自动指标</td><td>用极小样本外推总体；不测标注一致性</td></tr></tbody></table></div><h2 id="校正偏差-先问-这个分数代表谁" tabindex="-1">校正偏差：先问“这个分数代表谁” <a class="header-anchor" href="#校正偏差-先问-这个分数代表谁" aria-label="Permalink to &quot;校正偏差：先问“这个分数代表谁”&quot;">​</a></h2><p>原始评分的第一层偏差是<strong>覆盖</strong>。如果只取所有留评者的平均点赞率，实际在回答“愿意评分的那批人里有多满意”。要把它变成对整体有用的估计，至少要报出每个分群的任务量、留评率与正面率，并做<strong>按人群加权的校正</strong>（事后分层，post-stratification）：用各分群在总体中的任务占比去加权其正面率，而不是用留评者的构成去加权。Demo 里，重度用户只占任务的 21.3%，却贡献了 64.5% 的留评；原始正面率 72.9%，按人群占比加权后是 68.5%，而真实结果成功率是 69.6%——三者相差 4 个多百分点，足以改变对一次改版的判断。加权之后仍与真实成功率有差距，因为评分还受“静默失败”影响：问题没解决但用户仍给了好评，Demo 中这一比例为 5.3%。</p><p>第二层是<strong>定义与口径</strong>。同一句“解决了”在不同团队可能是“回答了问题”“用户没再追问”“工单关闭”，统计口径不一致会让周报失去可比性。建议把主指标写成可计算的事件组合，例如“24 小时内解决且 7 天内未重开”，并在每次改版时保持口径不变；口径一旦调整，旧数据要按新口径重算或明确断点。第三层是<strong>时间与延迟</strong>：重开、退款驳回、二次投诉可能在 7 天后才出现，按“当天满意”做优化会把问题后移。对变化快的业务，至少同时看短窗（24 小时）与长窗（7 天）两个结果；对变化慢的业务，接受更长的观察期，别用即时评分替代。</p><p>把评分与结果对齐后，反馈才真正变成可操作的信息。做法很朴素：以 <code>run_id</code> 或工单号把评分、隐式事件、结果标签、trace 串起来；对每条失败检查“是否有反馈、反馈说了什么、说的是不是同一个问题”；对每条正面评分检查“结果是否真的成功”。这一步常会发现两个高价值事实：大量失败从未收到任何反馈（Demo 里 365 次失败只有 30 次收到负面评分，覆盖率 8.2%），而部分负面反馈其实对应成功结果（Demo 中 7.7%）。前者说明只靠用户反馈会漏掉大多数问题，后者说明情绪反馈需要核实后再归类。</p><p>一条对齐后的反馈记录应当长这样：评分、隐式行为、结果标签、版本与分诊结论挂在同一个 <code>run_id</code> 上，任何人打开都能核对“谁在什么版本上遇到了什么问题”。</p><pre><code>{
  &quot;run_id&quot;: &quot;R0042&quot;,
  &quot;versions&quot;: {&quot;prompt&quot;: &quot;support-v7&quot;, &quot;model_route&quot;: &quot;balanced&quot;, &quot;kb&quot;: &quot;policies-2026-12-18&quot;},
  &quot;segment&quot;: &quot;power&quot;,
  &quot;explicit&quot;: {&quot;rated&quot;: true, &quot;rating&quot;: 2, &quot;text&quot;: &quot;金额不对，和订单差了一截&quot;},
  &quot;implicit&quot;: {&quot;regenerated&quot;: true, &quot;escalated&quot;: false, &quot;copied&quot;: false},
  &quot;outcome&quot;: {&quot;resolved_24h&quot;: false, &quot;reopened_7d&quot;: false, &quot;issue&quot;: &quot;wrong_amount&quot;},
  &quot;triage&quot;: {&quot;owner&quot;: &quot;payments-tool&quot;, &quot;severity&quot;: 5, &quot;in_regression&quot;: true}
}</code></pre><h2 id="从反馈到问题-归类、去重与排序" tabindex="-1">从反馈到问题：归类、去重与排序 <a class="header-anchor" href="#从反馈到问题-归类、去重与排序" aria-label="Permalink to &quot;从反馈到问题：归类、去重与排序&quot;">​</a></h2><p>反馈进来后不要直接“读几条吐槽就提需求”。先做<strong>去重与合并</strong>：同一 run 的评分、文本、重新生成、转人工是同一事件的多个信号，不能算成多次；同一问题在多条反馈里反复出现，要合并为问题卡并记录样本 run、频次与分群。再做<strong>归类</strong>：把问题分到稳定的类别里，例如知识缺失／引用缺失、事实或金额错误、工具失败或超时、格式不可用、误解意图、政策边界、体验与语气。类别最好与团队已有的责任域对应（知识库维护、工具服务、提示词/编排、产品交互），否则分完类也没人认领。自动分类可用规则与模型做初筛，但高风险类别（金额、合规、权限）要人工复核，并抽检分类一致率。</p><p>排序不能只看反馈条数。一个可落地的优先级是：<strong>真实失败数 × 严重度 × 置信度</strong>。真实失败数来自结果标签（而非只来自负面反馈），严重度看影响是否不可逆与业务损失，置信度用二项分布的 Wilson 置信下界或最小样本门槛，避免“3 条吐槽就立项”。Demo 中，真实失败最多的是“引用缺失”（102 次、严重度 4），其次“金额错误”（76 次、严重度 5）与“超时无结果”（74 次、严重度 3）；但按负面反馈条数排序，排第一的仍是引用缺失，金额错误只有 4 条反馈，超时只有 3 条，很容易被当成小问题。<strong>用户的抱怨量测的是“愿意说出来的人”，不是“受影响的人”。</strong> 因此要同时展示“真实失败数”和“反馈条数”，并对高严重度、低反馈的问题主动抽检。</p><p>排序之后要落到动作与验收：每条问题卡写清责任域、证据、建议改动、验收样例与预期指标。能通过改知识库解决的，不要靠提示词硬拗；能通过增加校验或工具兜底解决的，不要靠模型自觉。对“超时无结果”，动作可能是异步化或更换模型路由；对“金额错误”，动作可能是把金额计算从模型移到确定性工具；对“引用缺失”，动作是检索与引用校验。问题卡的验收要能被结果标签与回归集验证，而不是“发完版看评分有没有涨”。</p><h2 id="数据回流与版本迭代-让样本进入回归集" tabindex="-1">数据回流与版本迭代：让样本进入回归集 <a class="header-anchor" href="#数据回流与版本迭代-让样本进入回归集" aria-label="Permalink to &quot;数据回流与版本迭代：让样本进入回归集&quot;">​</a></h2><p>回流不是把生产日志整段复制进训练集或向量库。先回答三个问题：<strong>这条样本回流的目的是什么？</strong> 如果是修复验证，需要输入、环境版本、期望行为与证据；如果是评测集扩充，需要去标识化、固定期望、可重复执行；如果是模型微调或提示词示例，还需额外确认使用条款、数据授权与代表性，不能默认生产数据可用于训练。<strong>它足够干净吗？</strong> 反馈文本可能含 PII、脏话、与问题无关的信息，样本里的工具输出可能来自旧版本；入集前要脱敏、校正版本标签、去除一次性环境故障。<strong>它会让评测集过拟合吗？</strong> 如果只把“用户抱怨过的原句”放进回归集，团队会不断修同一批句子而覆盖不到变体；每条真实失败至少配 2–3 条变体，并把“看起来像失败的成功样本”抽进对照，防止模型学会一律拒答或一律道歉。</p><p>一个务实的回流节奏是“三层池子”。<strong>失败池</strong>收集带 trace 的失败，按原因归类，等人工确认后转为问题卡；<strong>回归池</strong>由问题卡沉淀而来，每条含输入、固定上下文或工具 mock、断言与来源，进入 CI 后每次提示词、模型、工具、知识库变更都跑；<strong>评估池</strong>用于版本比较，要求更大的样本量与稳定口径，尽量来自随机抽样或分层抽样，而不是只来自抱怨。三层之间可以流动（失败 → 回归；回归中达到稳定 → 评估），但不要混成一个“万能数据集”。生产数据进入回归池前做去标识化与访问控制，保留期限与删除流程要能覆盖到评测集，这与<a href="/agent/05-evaluation-safety/07-privacy-compliance.html">数据隐私与合规</a>中的要求一致。</p><div class="table-wrap"><table class="data"><caption>表 2：三层样本池的准入、内容与清理要求（示例规则，需结合数据授权与合规要求调整）</caption><thead><tr><th>池子</th><th>主要来源</th><th>准入条件</th><th>内容要求</th><th>清理与访问</th></tr></thead><tbody><tr><td>失败池</td><td>结果标签失败、负面反馈、隐式异常、抽检发现</td><td>可复现或可定位到版本与工具；非一次性环境故障；已脱敏</td><td>run 轨迹摘要、输入、工具 mock 或快照引用、原因初判、严重度</td><td>90 天内完成归类或归档；仅排障与产品负责人可读</td></tr><tr><td>回归池</td><td>失败池中已确认、已归因的问题卡</td><td>期望行为明确、断言可自动执行、与版本解耦；每条原失败配 2–3 条变体</td><td>输入与固定上下文、期望断言（状态/动作/文本）、对照样本、来源 run</td><td>随版本长期保留；去标识化；变更走评审并保留历史</td></tr><tr><td>评估池</td><td>分层随机抽样、经授权回流的历史任务、领域专家编写</td><td>抽样方法可说明、口径稳定、样本量满足功效要求；避免只含抱怨</td><td>真实分布的任务集、通过标准、分群标签、版本基线</td><td>按授权期限保留；原值样本单独审批；删除请求覆盖</td></tr><tr><td>示例 / 训练池（可选）</td><td>经明确授权的反馈与人工改写样本</td><td>条款允许、去标识化、质量复核、去重与多样性检查</td><td>输入—输出对或偏好对、改写说明、来源与授权记录</td><td>与生产隔离；定期清理；防过拟合与数据中毒</td></tr></tbody></table></div><p>版本迭代与反馈要形成闭环，还需要三件机制。第一，<strong>版本绑定</strong>：每次 run 记录提示词、模型、工具 schema、知识库与代码版本，反馈与结果标签才能归因到具体版本；版本混合时，周报的变化可能只是流量结构变了。第二，<strong>对照与护栏</strong>：改版用小流量随机对照或固定评测集比较，主指标用结果成功率，护栏看转人工率、投诉与重开率、时延、成本与拒绝率；不要只看评分。第三，<strong>统计把握</strong>：用功效分析先估样本量，对小流量场景宁可拉长观测期或使用配对评测，也不要对着 200 个样本的 +2.5 个点做重大决策。Demo 里，200/臂 的 A/B 得到 +2.5 个点，95% 置信区间是 −6.4% 到 +11.4%，p 约 0.58；要在 80% 把握下检出 +3 个点，每臂大约需要 3,663 次运行；按 12.9% 的留评率，靠用户评分攒够两臂样本约需 5.7 万次运行。这说明反馈驱动的决策要么扩大有效样本（结果标签覆盖全部任务），要么拉长观察窗，要么先用固定评测集筛掉明显无效的改动。</p><div class="callout tip"><div class="callout-title">把“周反馈会”开成一次数据审查</div><p>会前固定三张图：分群留评率与加权 CSAT、结果成功率与重开率、按“真实失败×严重度”排序的问题卡。会上先确认口径与样本量，再决定哪条问题进入改动；每次改动写明负责人、验收样例、预期主指标与护栏。没有结果标签的反馈只能作为线索，不能作为放行依据；有结果标签但样本不足的，先补观测再上线。</p></div><h2 id="可运行-demo-一周反馈的偏差、排序与样本量" tabindex="-1">可运行 Demo：一周反馈的偏差、排序与样本量 <a class="header-anchor" href="#可运行-demo-一周反馈的偏差、排序与样本量" aria-label="Permalink to &quot;可运行 Demo：一周反馈的偏差、排序与样本量&quot;">​</a></h2><p>下面的 Demo 用固定随机种子生成 1,200 次运行，模拟三个用户分群、显式评分、隐式信号与结果标签，然后计算四件事：分群留评率与加权 CSAT、静默失败与误报不满、按真实失败与严重度排序的问题卡、以及 200/臂 的 A/B 能否证明提升。<strong>所有数据、比例与样本量假设均为构造示例，不是任何真实产品的经营数据或统计结论。</strong> 运行方式：保存为 <code>feedback_loop.py</code>，执行 <code>python feedback_loop.py</code>（Python 3.10+ 标准库）。脚本中“真实结果成功”定义为“24 小时内解决且 7 天内未重开”；真实生产需要由工单、订单与客服系统的事件计算，并保持口径稳定。</p><pre><code>&quot;&quot;&quot;反馈闭环 Demo：用一周合成反馈与结果标签，演示覆盖偏差、静默失败、问题排序与变更评估。

纯标准库；1,200 次运行由固定种子生成，是构造数据，不代表任何真实产品。
运行：python feedback_loop.py
&quot;&quot;&quot;
from __future__ import annotations

import math
import random
from collections import Counter, defaultdict

SEED = 20261224
N_RUNS = 1200

# segment: (人数占比, 真实成功率, 留反馈倾向)
SEGMENTS = {
    &quot;new&quot;: (0.50, 0.62, 0.05),
    &quot;casual&quot;: (0.30, 0.72, 0.12),
    &quot;power&quot;: (0.20, 0.85, 0.35),
}
ISSUES = [
    (&quot;citation_missing&quot;, 0.30, 4, &quot;给出的政策条款没有引用来源&quot;),
    (&quot;wrong_amount&quot;, 0.22, 5, &quot;退款金额算错或与订单不符&quot;),
    (&quot;timeout_no_answer&quot;, 0.20, 3, &quot;等了很久没有结果&quot;),
    (&quot;format_unusable&quot;, 0.15, 2, &quot;格式混乱、无法直接使用&quot;),
    (&quot;other&quot;, 0.13, 1, &quot;其他&quot;),
]
NEG_TEMPLATES = {
    &quot;citation_missing&quot;: [&quot;答案没给依据，我不敢直接用&quot;, &quot;引用的政策条款找不到出处&quot;],
    &quot;wrong_amount&quot;: [&quot;金额不对，和订单差了一截&quot;, &quot;退款算错了，需要人工核对&quot;],
    &quot;timeout_no_answer&quot;: [&quot;等太久没反应，最后放弃了&quot;, &quot;一直转圈没有结果&quot;],
    &quot;format_unusable&quot;: [&quot;排版太乱，复制出来不能用&quot;, &quot;格式不对，要手动重排&quot;],
    &quot;other&quot;: [&quot;和我的问题对不上&quot;, &quot;答得不太对&quot;],
}
POS_TEMPLATES = [&quot;解决了，谢谢&quot;, &quot;很快，能用&quot;, &quot;这次答对了，省事&quot;]


def wilson(k: int, n: int, z: float = 1.96) -&gt; tuple[float, float]:
    if n == 0:
        return 0.0, 1.0
    p = k / n
    denom = 1 + z * z / n
    centre = (p + z * z / (2 * n)) / denom
    half = z * ((p * (1 - p) / n + z * z / (4 * n * n)) ** 0.5) / denom
    return max(0.0, centre - half), min(1.0, centre + half)


def two_prop_test(k1: int, n1: int, k2: int, n2: int) -&gt; tuple[float, float, float]:
    p1, p2, p = k1 / n1, k2 / n2, (k1 + k2) / (n1 + n2)
    se = math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2)
    diff = p2 - p1
    z = diff / se if se else 0.0
    pval = math.erfc(abs(z) / math.sqrt(2))
    return diff, (diff - 1.96 * se, diff + 1.96 * se), pval


def sample_size_per_arm(p: float, delta: float, alpha: float = 0.05, power: float = 0.80) -&gt; int:
    z_a = 1.959964
    z_b = 0.841621
    n = 2 * (z_a + z_b) ** 2 * p * (1 - p) / (delta * delta)
    return math.ceil(n)


def make_data() -&gt; list[dict]:
    rng = random.Random(SEED)
    names, probs = list(SEGMENTS), [v[0] for v in SEGMENTS.values()]
    issue_names = [i[0] for i in ISSUES]
    issue_probs = [i[1] for i in ISSUES]
    runs = []
    for rid in range(1, N_RUNS + 1):
        seg = rng.choices(names, weights=probs, k=1)[0]
        _, success_p, fb_p = SEGMENTS[seg]
        ok = rng.random() &lt; success_p
        issue = &quot;none&quot; if ok else rng.choices(issue_names, weights=issue_probs, k=1)[0]
        rated = rng.random() &lt; fb_p
        rating = None
        text = &quot;&quot;
        if rated:
            positive = rng.random() &lt; (0.92 if ok else 0.18)
            rating = rng.choice([4, 5]) if positive else rng.choice([1, 2])
            text = rng.choice(POS_TEMPLATES if positive else NEG_TEMPLATES.get(issue, [&quot;答得不太对，体验一般&quot;]))
        runs.append({
            &quot;run_id&quot;: f&quot;R{rid:04d}&quot;, &quot;segment&quot;: seg, &quot;outcome_ok&quot;: ok, &quot;issue&quot;: issue,
            &quot;rated&quot;: rated, &quot;rating&quot;: rating, &quot;text&quot;: text,
            &quot;regenerated&quot;: (not ok) and rng.random() &lt; 0.35,
            &quot;escalated&quot;: (not ok) and rng.random() &lt; 0.25,
        })
    return runs


def main() -&gt; None:
    runs = make_data()
    n = len(runs)
    ok_all = sum(r[&quot;outcome_ok&quot;] for r in runs)
    rated = [r for r in runs if r[&quot;rated&quot;]]
    pos = [r for r in rated if r[&quot;rating&quot;] &gt;= 4]
    print(&quot;== 1. 反馈覆盖、口径与静默失败（1,200 次运行，构造数据）==&quot;)
    print(f&quot;真实结果成功（24h 内解决且 7 天未重开）: {ok_all}/{n} = {ok_all / n:.1%}&quot;)
    print(f&quot;留下评分: {len(rated)}/{n} = {len(rated) / n:.1%}；正面评分 {len(pos)}/{len(rated)} = {len(pos) / len(rated):.1%}（原始 CSAT）&quot;)
    print(f&quot;\\n{&#39;segment&#39;:&lt;8}{&#39;runs&#39;:&gt;6}{&#39;占比&#39;:&gt;7}{&#39;真实成功率&#39;:&gt;9}{&#39;留评数&#39;:&gt;7}{&#39;留评率&#39;:&gt;7}{&#39;正面率&#39;:&gt;7}&quot;)
    pop_weight, strata_pos, strata_n = {}, {}, {}
    for seg, (share, _s, _f) in SEGMENTS.items():
        rows = [r for r in runs if r[&quot;segment&quot;] == seg]
        rr = [r for r in rows if r[&quot;rated&quot;]]
        pp = [r for r in rr if r[&quot;rating&quot;] &gt;= 4]
        pop_weight[seg] = share
        strata_pos[seg], strata_n[seg] = len(pp), len(rr)
        print(f&quot;{seg:&lt;8}{len(rows):&gt;6}{len(rows) / n:&gt;7.1%}{sum(r[&#39;outcome_ok&#39;] for r in rows) / len(rows):&gt;9.1%}&quot;
              f&quot;{len(rr):&gt;7}{len(rr) / len(rows):&gt;7.1%}{len(pp) / len(rr):&gt;7.1%}&quot;)
    weighted = sum(pop_weight[s] * strata_pos[s] / strata_n[s] for s in SEGMENTS)
    print(f&quot;按人群占比加权的正面率: {weighted:.1%}（原始 {len(pos) / len(rated):.1%}；真实成功率 {ok_all / n:.1%}）&quot;)
    silent = [r for r in pos if not r[&quot;outcome_ok&quot;]]
    false_alarm = [r for r in rated if r[&quot;rating&quot;] &lt;= 2 and r[&quot;outcome_ok&quot;]]
    print(f&quot;正面评分但结果未成功（静默失败）: {len(silent)}/{len(pos)} = {len(silent) / len(pos):.1%}；&quot;)
    print(f&quot;负面评分但结果成功（误报不满）: {len(false_alarm)}/{len(rated)} = {len(false_alarm) / len(rated):.1%}&quot;)
    regen = [r for r in runs if r[&quot;regenerated&quot;]]
    esc = [r for r in runs if r[&quot;escalated&quot;]]
    print(f&quot;隐式信号：重新生成 {len(regen)} 次（其中未成功 {sum(not r[&#39;outcome_ok&#39;] for r in regen)}），&quot;
          f&quot;转人工 {len(esc)} 次（其中未成功 {sum(not r[&#39;outcome_ok&#39;] for r in esc)}）&quot;)

    print(&quot;\\n== 2. 问题排序：真实失败 vs 负面反馈（避免只看“喊得响”的）==&quot;)
    print(f&quot;{&#39;issue&#39;:&lt;19}{&#39;严重度&#39;:&gt;5}{&#39;真实失败&#39;:&gt;7}{&#39;负面反馈&#39;:&gt;7}{&#39;暴露=失败×严重度&#39;:&gt;13}&quot;)
    neg_by_issue = Counter(r[&quot;issue&quot;] for r in rated if r[&quot;rating&quot;] &lt;= 2)
    true_by_issue = Counter(r[&quot;issue&quot;] for r in runs if not r[&quot;outcome_ok&quot;])
    sev = {i[0]: i[2] for i in ISSUES}
    desc = {i[0]: i[3] for i in ISSUES}
    rows = sorted(ISSUES, key=lambda i: true_by_issue[i[0]] * i[2], reverse=True)
    for name, _w, s, _d in rows:
        print(f&quot;{name:&lt;19}{s:&gt;5}{true_by_issue[name]:&gt;7}{neg_by_issue[name]:&gt;7}{true_by_issue[name] * s:&gt;13}&quot;)
    candidates = [i[0] for i in rows if true_by_issue[i[0]] &gt;= 30 and i[2] &gt;= 3]
    print(&quot;进入回归集候选（真实失败 &gt;= 30 且严重度 &gt;= 3）:&quot;)
    for i, name in enumerate(candidates, 1):
        print(f&quot;  E{ i:02d} {name}: {desc[name]}（本周 {true_by_issue[name]} 次）&quot;)

    print(&quot;\\n== 3. 变更评估与样本量：200/臂 的 A/B 能不能证明 +2.5 个点？==&quot;)
    k1, n1, k2, n2 = 140, 200, 145, 200
    diff, (lo, hi), pval = two_prop_test(k1, n1, k2, n2)
    print(f&quot;baseline {k1}/{n1} = {k1 / n1:.1%}；candidate {k2}/{n2} = {k2 / n2:.1%}&quot;)
    print(f&quot;差值 {diff:+.1%}，95% 置信区间 [{lo:+.1%}, {hi:+.1%}]，p≈{pval:.2f} -&gt; 结论：证据不足，不能宣布提升&quot;)
    need = sample_size_per_arm(0.70, 0.03)
    print(f&quot;要在 80% 把握下检出 +3 个点（基线 70%），每臂约需 {need} 次运行（双侧 α=0.05 的正态近似）&quot;)
    runs_needed = 2 * need / (len(rated) / n)
    print(f&quot;按本页 {len(rated) / n:.1%} 的留评率，攒够两臂样本约需 {runs_needed:,.0f} 次运行；&quot;)
    print(&quot;所以先扩结果标签与固定评测集，比等用户多点赞快得多。&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p>实际运行输出（本机 Python 3.12 一次运行）：</p><pre><code>== 1. 反馈覆盖、口径与静默失败（1,200 次运行，构造数据）==
真实结果成功（24h 内解决且 7 天未重开）: 835/1200 = 69.6%
留下评分: 155/1200 = 12.9%；正面评分 113/155 = 72.9%（原始 CSAT）

segment   runs     占比    真实成功率    留评数    留评率    正面率
new        569  47.4%    59.9%     24   4.2%  62.5%
casual     375  31.2%    74.7%     31   8.3%  74.2%
power      256  21.3%    83.6%    100  39.1%  75.0%
按人群占比加权的正面率: 68.5%（原始 72.9%；真实成功率 69.6%）
正面评分但结果未成功（静默失败）: 6/113 = 5.3%；
负面评分但结果成功（误报不满）: 12/155 = 7.7%
隐式信号：重新生成 114 次（其中未成功 114），转人工 94 次（其中未成功 94）

== 2. 问题排序：真实失败 vs 负面反馈（避免只看“喊得响”的）==
issue                严重度   真实失败   负面反馈    暴露=失败×严重度
citation_missing       4    102     13          408
wrong_amount           5     76      4          380
timeout_no_answer      3     74      3          222
format_unusable        2     60      7          120
other                  1     53      3           53
进入回归集候选（真实失败 &gt;= 30 且严重度 &gt;= 3）:
  E01 citation_missing: 给出的政策条款没有引用来源（本周 102 次）
  E02 wrong_amount: 退款金额算错或与订单不符（本周 76 次）
  E03 timeout_no_answer: 等了很久没有结果（本周 74 次）

== 3. 变更评估与样本量：200/臂 的 A/B 能不能证明 +2.5 个点？==
baseline 140/200 = 70.0%；candidate 145/200 = 72.5%
差值 +2.5%，95% 置信区间 [-6.4%, +11.4%]，p≈0.58 -&gt; 结论：证据不足，不能宣布提升
要在 80% 把握下检出 +3 个点（基线 70%），每臂约需 3663 次运行（双侧 α=0.05 的正态近似）
按本页 12.9% 的留评率，攒够两臂样本约需 56,717 次运行；
所以先扩结果标签与固定评测集，比等用户多点赞快得多。</code></pre><p>逐段读。第一段：真实结果成功率 69.6%，但只有 12.9% 的运行留下评分；重度用户占运行 21.3%，留评率 39.1%，而新用户留评率 4.2%，于是 155 条评分里有 100 条来自重度用户。原始 CSAT 72.9%，按各分群运行占比加权后降到 68.5%，与真实成功率 69.6% 接近；这说明“看评分”高估了约 4 个百分点，且高估主要来自样本构成而非用户撒谎。正面评分里有 6 条（5.3%）实际未成功，属于静默失败；负面评分里有 12 条（7.7%）实际成功，属于情绪性差评或体验问题，不能都算成任务错误。隐式信号里重新生成 114 次、转人工 94 次，全部落在未成功的运行上，说明行为信号对失败更敏感，但覆盖的仍只是失败的一部分。</p><p>第二段最能说明“别只看喊得响”：一周真实失败 365 次，但只有 42 条负面评分——其中 30 条对应失败、12 条对应成功；大量失败既没被评分也没被抱怨。按真实失败排序，引用缺失 102 次（严重度 4、暴露 408）、金额错误 76 次（严重度 5、暴露 380）、超时无结果 74 次（严重度 3、暴露 222）；而按负面反馈条数看，金额错误只有 4 条、超时只有 3 条，很容易被忽略。进入回归集候选的三类问题是引用缺失、金额错误、超时无结果（真实失败 ≥ 30 且严重度 ≥ 3），它们对应的动作分别落在检索与引用校验、确定性金额工具、异步化与路由，而不是同一句“请更认真回答”。</p><p>第三段：基线与候选各 200 次，成功率 70.0% 对 72.5%，表面提升 2.5 个百分点；但 95% 置信区间是 [−6.4%, +11.4%]，p≈0.58，统计上完全无法排除“没变化”。按双侧 α=0.05、80% 功效的正态近似，要检出 +3 个百分点、基线 70%，每臂约需 3,663 次；按本 Demo 12.9% 的留评率，靠评分攒样本约需 5.7 万次运行。真实项目里更可行的是用结果标签（覆盖全部运行）而不是只靠留评来做实验，或者先用固定评测集对提示词做离线筛选，把线上 A/B 留给少数有希望的候选。</p><p>边界要说清：Demo 的分群比例、成功率、留评率、模板文本与结果标签都是固定参数，不能用来推断真实用户行为；结果标签与评分的关系被简化为“评分受成功与分群影响”，没有模拟题目难度、模型版本、时间趋势、重复用户与刷评；“按人群加权”是最简单的事后分层，真实场景还需要考虑分群内留评差异与无回答偏差；样本量公式是正态近似，只适用于比例指标与足够大的样本，小样本或序贯实验应使用相应方法并由统计同学复核。</p><h2 id="失效反例-点赞率涨了-8-个点-投诉率却翻倍" tabindex="-1">失效反例：点赞率涨了 8 个点，投诉率却翻倍 <a class="header-anchor" href="#失效反例-点赞率涨了-8-个点-投诉率却翻倍" aria-label="Permalink to &quot;失效反例：点赞率涨了 8 个点，投诉率却翻倍&quot;">​</a></h2><p><strong>现象</strong>：某售后 Agent 的周会只看点赞率。团队发现“用户嫌回答太长、爱反问”，于是把提示词改得更短、更笃定，并把“先给结论”写进系统提示。改版两周后，点赞率从 72% 升到 80%，周报写成“体验显著提升”；同一周，升级投诉量却翻了一倍，7 天重开率从 18% 升到 31%，转人工率也上升了 6 个百分点。客服主管反馈：Agent 现在很快给结论，但遇到需要核对的订单金额与政策例外时，不再追问关键信息，直接给一个“看起来确定”的答案，用户发现错了之后再投诉。更讽刺的是，改版后的点赞多来自快速解决、心情好的用户，而真正被错误金额影响的用户大多直接在工单里投诉或重开，没有回来点踩。</p><p><strong>根因</strong>有四点。第一，<strong>优化了错误的目标</strong>：把点赞率当主指标，而它只覆盖 12.9% 的用户，且与任务成功率只有部分相关；第二，<strong>没看护栏与长窗结果</strong>：转人工率、7 天重开率、升级投诉都不在周报里，短窗点赞的收益掩盖了长窗质量的下降；第三，<strong>没做对照或对照无效</strong>：改版与一次活动同时上线，没有随机分流，无法区分“改版效果”与“活动带来更简单的工单”；第四，<strong>反馈闭环只收好评样本</strong>：改版后的回归集只加了“用户嫌长”的样本，没有加入“金额核对”“政策例外”等此前已存在但没被抱怨的失败，模型越改越倾向于快速给结论。四条叠加，一个看似“数据驱动”的优化把系统推向了更危险的方向。</p><p><strong>验证</strong>：在同一时间窗把运行按版本、工单类型与用户分群切开，对比改版前后的结果成功率、转人工率、7 天重开率与投诉率；结果成功率从约 69% 降到 63%，而点赞率上升，说明两者背离。抽检 30 条“点赞但重开”的对话，可以看到共同模式：回答变短、不再追问、直接给出未经核对的金额或政策结论。检查实验设计：改版没有随机分流、没有预注册主指标与护栏、样本量也未做功效分析，因此点赞率的上升无法归因；再检查反馈池，发现新增回归样本 80% 来自“回答太长”的抱怨，金额核对与政策例外几乎没有进入。修复后以结果成功率为主动指标、转人工与重开为护栏，重新跑 4 周随机对照，才得到可信的净效应。</p><p><strong>对策</strong>：第一，<strong>主指标换成结果成功率</strong>，CSAT、点赞、转人工、重开、投诉、时延、成本作为体验与护栏指标一起看；任何单指标改善若伴随护栏恶化，不得上线。第二，<strong>实验要随机、预注册、有把握</strong>：上线前定主指标与护栏、最小可检测效应与样本量；小流量时可以拉长观察期、用配对或分层随机，不能拿活动前对比当因果。第三，<strong>反馈池按失败补样</strong>：除了用户抱怨，按分层随机抽检所有结果失败的 run，特别是“零反馈失败”；每类问题都配变体与对照，避免只修“喊得响”的。第四，<strong>把静默失败和误报不满纳入周报</strong>：正面评分但结果失败的比例、负面评分但结果成功的比例，是校准反馈质量的两个好指标；比例异常时先检查埋点与口径，再谈模型。第五，<strong>在版本层面归因</strong>：把提示词、模型、工具与知识库版本写入 run 与反馈，发布前用固定评测集 + 结果指标双门禁；改动可回滚，回滚条件预先写清。</p><div class="callout warn"><div class="callout-title">三个让反馈闭环“看起来在转”的坑</div><ul><li><strong>用点赞率做唯一北极星</strong>：它奖励讨好与简短，不奖励把事做对；必须与结果标签和护栏同看。</li><li><strong>把抱怨条数当影响面</strong>：愿意抱怨的是少数，金额错误、超时这类高影响问题可能只有几条反馈；按真实失败 × 严重度排序。</li><li><strong>拿几十条样本宣布显著</strong>：没有功效分析与对照的“涨了 X 个点”只是噪声；先定最小可检测效应与样本量，再决定要不要上线。</li></ul></div><h2 id="落地节奏、角色与检查清单" tabindex="-1">落地节奏、角色与检查清单 <a class="header-anchor" href="#落地节奏、角色与检查清单" aria-label="Permalink to &quot;落地节奏、角色与检查清单&quot;">​</a></h2><p>反馈闭环要落到固定节奏：<strong>每日</strong>看自动告警与异常簇（投诉突增、转人工率、超时、解析错误、静默失败比例异常），只做止损与分诊；<strong>每周</strong>开数据审查会，确认口径与样本量、过问题卡、决定进入改动的少数问题、复核上周改动的结果与护栏；<strong>每月</strong>做评测集与回归池的策展：清理过时样本、补入新的失败族与变体、检查去标识化与访问记录、复核分类一致率；<strong>每季度</strong>复盘指标口径、反馈渠道与实验设计，抽查“对评分是否有操纵空间”。角色上，产品/运营负责定义“解决”的口径与问题分类，数据/平台负责埋点、结果标签、统计与看板，工程负责版本绑定、回滚与实验分流，客服/领域专家负责高风险案例复核与回归集验收；不要让做改动的同学自己定义主指标与挑选样本。</p><p>指标层建议至少保留四组：<strong>覆盖</strong>（留评率、各分群留评率、结果标签覆盖率、抽检比例）、<strong>结果</strong>（成功率、7 天重开率、升级投诉率、转人工率）、<strong>体验</strong>（CSAT、重新生成率、追问率、时延）、<strong>闭环效率</strong>（从首次报告到进入回归集的时间、从改版到验证的时间、问题卡按期关闭率、回归集新增与清理数）。这些指标要与<a href="/agent/05-evaluation-safety/02-tracing-observability.html">追踪与可观测性</a>的 trace 字段对齐，反馈数据也要按<a href="/agent/05-evaluation-safety/07-privacy-compliance.html">数据隐私与合规</a>治理：反馈文本可能含 PII，进入评测集前脱敏，保留期限与删除请求要覆盖到反馈库与样本库。</p><ol class="steps"><li><strong>先定义“解决”</strong>：把主指标写成可计算事件（如 24h 内解决且 7 天内未重开），写清数据源与刷新延迟；口径变更须重算旧数据并留断点。</li><li><strong>埋三层信号</strong>：显式评分与原因标签、隐式行为（重新生成、追问、复制、转人工、放弃）、结果标签；全部挂到 run_id，并记录版本。</li><li><strong>每周报覆盖与分群</strong>：留评率、各分群正面率、按人群加权的 CSAT、结果成功率，并同时报静默失败与误报不满比例。</li><li><strong>用结果标签核对反馈</strong>：正面评分但未成功的样本进入抽检；负面评分但成功的样本核实是体验问题还是标签错误。</li><li><strong>问题归类与责任域</strong>：按知识/引用、事实金额、工具超时、格式、意图、政策、体验分类；自动分类抽样复核，高风险类别人工确认。</li><li><strong>按“真实失败 × 严重度 × 置信度”排序</strong>：同时展示反馈条数，避免只修“喊得响”的；设最小样本门槛，低样本只进观察池。</li><li><strong>问题卡写到可验收</strong>：责任域、证据、动作、验收样例、预期主指标与护栏；能确定性校验的不靠提示词。</li><li><strong>失败池 → 回归池 → 评估池</strong>：真实失败配 2–3 条变体与对照样本；去标识化、限定访问、保留期与删除全覆盖；防止只修原句。</li><li><strong>版本绑定与发布门禁</strong>：run 记录提示词、模型、工具、知识库与代码版本；固定评测集 + 小流量对照 + 护栏共同决定放行。</li><li><strong>先算样本量再做实验</strong>：预注册主指标、护栏、最小可检测效应与观测期；不显著就不宣布提升；小流量优先用结果标签覆盖全部任务。</li><li><strong>复盘与回滚</strong>：每次改版看长窗结果与分群差异；护栏恶化即回滚或降级；把失败样本与教训写回问题卡与回归集。</li><li><strong>防刷与防操纵</strong>：识别异常评分、重复用户与机器人流量；高影响问题不只依赖用户是否愿意评分，定期分层抽检。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>以下资料用于说明反馈信号、人机交互原则、对照实验与样本量的一般方法；具体产品指标定义、埋点实现与统计方案需结合业务并由数据与法务团队确认（截至 2026-12）。</p><ul><li><strong>A</strong> Google PAIR，<em>People + AI Guidebook</em>（公开在线指南，2026-12 查阅）：反馈、纠错、用户控制与“解释与信任”相关模式，用于理解显式/隐式反馈的交互设计；不引用具体案例数据。</li><li><strong>B</strong> Amershi, S. et al.，<em>Guidelines for Human-AI Interaction</em>（CHI 2019，Microsoft HAX Toolkit）：如“支持高效纠正”“从用户行为中学习”“及时提供反馈”等交互准则，用于设计反馈入口与纠错闭环；为设计指南而非实证效应量。</li><li><strong>B</strong> NIST，<em>Artificial Intelligence Risk Management Framework (AI RMF 1.0)</em>（AI 100-1，2023）与 <em>Generative Artificial Intelligence Profile</em>（NIST AI 600-1，2024）：持续监测、反馈与风险管理活动的参考框架；为自愿性框架，不是合规认证。</li><li><strong>B</strong> Kohavi, R., Tang, D., &amp; Xu, Y.，<em>Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing</em>（Cambridge University Press，2020）：对照实验设计、指标选择、功效与样本量、护栏指标的实践参考；本页的样本量公式为比例指标的正态近似，复杂场景应参考原书并复核假设。</li><li><strong>C</strong> OWASP GenAI Security Project，<em>OWASP Top 10 for LLM Applications 2025</em>（LLM06 过度代理、LLM10 无界消耗等）：将安全与成本护栏纳入发布评估的参考；用于提示反馈循环不能只优化满意度。</li><li><strong>C</strong> ISO/IEC 42001:2023（AI 管理体系）公开标准介绍：AI 管理体系中的持续改进、监测与治理思路；认证与条款以标准原文为准。</li><li><strong>D</strong> 本页 Demo 的 1,200 次运行、三个分群的比例与成功率、留评倾向、模板文本、5.3% 静默失败、7.7% 误报不满、问题分布，以及 200/臂 A/B、+2.5 个点、−6.4% 到 +11.4% 的区间、3,663 次/臂与 5.7 万次运行等数字，均由构造参数生成，仅用于演示方法，不代表任何真实产品、行业基准或统计保证。</li></ul><p><strong>边界声明</strong>：本页讨论的是反馈闭环的工程与统计方法，不构成对任何业务增长或模型效果的承诺。真实反馈数据涉及个人信息与消费者权益，收集、使用与回流训练需取得合法依据并遵守隐私政策、告知同意与行业监管要求；将用户反馈用于训练或第三方处理前须确认条款与授权。A/B 实验需考虑公平性、可解释性与用户伤害风险，涉及价格、额度、退款等高风险动作时优先小流量与人工复核，并提前准备回滚与补偿。反馈指标只是决策证据之一，不能替代对具体失败案例的审查与领域专家的判断。</p>`,45)])])}const c=n(s,[["render",a]]);export{p as __pageData,c as default};
