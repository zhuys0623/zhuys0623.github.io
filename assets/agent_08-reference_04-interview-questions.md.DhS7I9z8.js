import{_ as o,o as n,c as e,a6 as r}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"Agent 岗位面试与设计题：题目、评分与参考答案","description":"面向 Agent 应用工程师的结构化面试指南：五个能力维度、三道必问题与参考答案、一道重试代码审查、一道 token 成本数量级题、0–4 级锚定评分卡与硬门槛；附可运行的评分脚本、90 分钟流程与“架构讲得漂亮但上线翻车”的失效反例。","frontmatter":{"title":"Agent 岗位面试与设计题：题目、评分与参考答案","description":"面向 Agent 应用工程师的结构化面试指南：五个能力维度、三道必问题与参考答案、一道重试代码审查、一道 token 成本数量级题、0–4 级锚定评分卡与硬门槛；附可运行的评分脚本、90 分钟流程与“架构讲得漂亮但上线翻车”的失效反例。","outline":[2,3]},"headers":[],"relativePath":"agent/08-reference/04-interview-questions.md","filePath":"agent/08-reference/04-interview-questions.md","lastUpdated":1798101588000}'),d={name:"agent/08-reference/04-interview-questions.md"};function a(i,t,s,u,l,c){return n(),e("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">Agent · 08 模式、术语与资源 · 面试与设计题</div><h1>Agent 岗位面试与设计题：题目、评分与参考答案</h1><p class="doc-lead"> Agent 岗位的面试最容易滑向两种极端：要么考八股——背出 ReAct、RAG、MCP 的定义就过关；要么出“让模型写个全能助手”的大题，听谁讲得宏大就招谁。真正要判断的是：这个人能不能对结果负责——会不会把长尾与超时算清、能不能设计可复算的评测、懂不懂写操作的权限与幂等、遇到资料缺失敢不敢停下来。本页给出一套可直接拿去用的结构化面试：五个能力维度、三道必问题与参考答案要点、一道代码审查与一道 token 成本数量级题、0–4 级锚定评分卡与硬门槛，并附一个可运行的评分脚本，演示为什么“硬门槛 + 证据封顶”比加权平均更能挡住高分低能。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-REF-04</span><span class="chip">维度：08 · 模式、术语与资源</span><span class="chip tone-brand">对象：Agent 应用工程师 / 面试官与候选人</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">面试官先记住四条</div><ul><li><strong>考“做过什么、怎么验证、哪里失败过”，不考名词定义</strong>：能讲清一次真实迁移、一次误退款、一次评测失灵，比背出十个框架名有价值。</li><li><strong>每个高分都要有证据</strong>：说“主导架构”就要能给出一个具体决策、替代方案、后果与复盘；给不出就按低一级计，不靠感觉补全。</li><li><strong>关键维度设硬门槛</strong>：评测、工具安全、生产运维低于基本线，其他维度再高也不应录用；加权总分不能把“会讲”变成“会做”。</li><li><strong>结构化与独立打分</strong>：同一组题、同一份锚定标准、面试官先各自写分再合议；面试是抽样，不是算命，要接受并持续校准误差。</li></ul></div><h2 id="面试到底在测什么-从-会调-api-到-能对结果负责" tabindex="-1">面试到底在测什么：从“会调 API”到“能对结果负责” <a class="header-anchor" href="#面试到底在测什么-从-会调-api-到-能对结果负责" aria-label="Permalink to &quot;面试到底在测什么：从“会调 API”到“能对结果负责”&quot;">​</a></h2><p>Agent 应用工程师的工作不是训练模型，而是把“不确定的模型”放进“可交付的系统”：理解任务并界定自动化边界、设计工具与上下文、做评测与回归、把权限与成本关进笼子、上线后看指标迭代。因此面试应围绕这五类能力取样，而不是围绕框架 API 细节。刚入门的候选人可以只要求“能写出可跑的循环、理解工具 schema、知道评测的重要性”；高级候选人必须能对“为什么这样设计、什么条件下会失效、怎么证明有效”给出证据；Staff/负责人级别还要能处理跨团队取舍、平台化与风险治理。同一个岗位的职级不同，锚定标准不同，但维度与证据要求一致。</p><p>结构化面试比“随便聊聊”更有效，这一点在人事测量研究里有长期证据：结构化、与工作样本相关、带锚定评分标准的面试，对后续绩效的预测效度明显高于非结构化面谈（Schmidt &amp; Hunter 的元分析是常被引用的依据；Google re:Work 等公开指南也给出结构化面试的操作建议）。落到 Agent 岗位，这意味着三件事：<strong>同一组核心题、同一份评分锚点、同一套证据追问</strong>。面试官可以按候选人经历追问不同项目，但评估的维度与“什么算好答案”应尽量一致。反过来，不要用脑筋急转弯、偏门公式或“你猜模型多少参数”筛人：这些与日常工作样本无关，只会增加噪声与不公平。</p><div class="table-wrap"><table class="data"><caption>表 1：五个能力维度、考察重点与证据信号（权重为示例，可按岗位层级调整）</caption><thead><tr><th>维度</th><th>建议权重</th><th>考察重点</th><th>强信号（有证据）</th><th>弱信号 / 红旗</th></tr></thead><tbody><tr><td>架构与排错</td><td>25%</td><td>循环与状态、同步/异步边界、工具设计、长尾与超时、失败恢复</td><td>能画清控制流与状态归属；用分布而非均值讨论；说出一个自己修过的长尾/重复执行案例</td><td>只讲框架名词；所有问题都归因“模型不行”；没有超时与上限概念</td></tr><tr><td>评测与实验</td><td>20%</td><td>评测集构建、结果/过程指标、LLM 裁判偏差、A/B 与样本量、护栏</td><td>能区分“答案对”和“过程对”；知道样本量与置信区间；举出过一次评测失灵或被刷分的经历</td><td>把点赞率当准确率；认为“人工看几条就行”；不知道评测集泄漏</td></tr><tr><td>工具与安全</td><td>20%</td><td>权限与审批、幂等与对账、不可信内容、间接注入、密钥与审计</td><td>坚持“模型只提议、策略在模型外”；写操作有幂等键；能说出被注入或误执行的案例与修复</td><td>“提示词里写清楚了”；让模型自己判断权限；把用户输入当授权</td></tr><tr><td>生产与运维</td><td>20%</td><td>部署形态、可观测性、成本预算、扩缩与背压、发布与回滚</td><td>能估容量或成本量级；知道按队列深度而非 CPU 扩缩；有回滚/降级演练经验</td><td>只做过本地 Demo；没有成本与延迟预算；发布不设灰度</td></tr><tr><td>沟通与边界</td><td>15%</td><td>澄清需求、说明取舍、承认不确定、与产品/业务/法务协作</td><td>先问用户与验收再设计；能主动说“这里不该用 Agent”；能把风险讲给非技术同事</td><td>过度承诺；回避失败；把所有问题都说成技术问题</td></tr></tbody></table></div><h2 id="三道必问题与参考答案" tabindex="-1">三道必问题与参考答案 <a class="header-anchor" href="#三道必问题与参考答案" aria-label="Permalink to &quot;三道必问题与参考答案&quot;">​</a></h2><p><strong>问题一（架构与排错）</strong>：“一个工单 Agent 平均 8 秒完成，p95 要 90 秒；现在走同步 HTTP 接口，上线后约 15% 的请求超时，客户端还会自动重试。你怎么定位、先改什么、怎么验证？”这题看的是分布意识、同步/异步边界、重试放大与验证方法。好的回答先分清“超时发生在哪一层”：客户端、网关、反向代理还是服务端截止时间；再看 15% 是否与长尾时长、特定工具或特定工单类型相关；然后指出客户端重试会把一次长任务变成两次计费与两次槽位占用，写操作还可能重复执行。改法通常是：把超过请求预算的任务迁到异步（202 + run_id，状态持久化、轮询或推送），同步入口只保留短任务并设服务端截止时间；按错误类型决定是否可重试，写工具加幂等键；扩缩看队列深度与在途任务，而非 CPU；验证用历史 trace 重放与按峰值 2–3 倍压测，观察完成率、p95 端到端、重试浪费与重复执行。弱回答会直接说“换更快的模型”或“把超时调到 120 秒”，不考虑排队与用户等待，也说不清重试后果。可对照<a href="/agent/06-production/06-deployment-patterns.html">部署形态</a>与<a href="/agent/06-production/01-service-architecture.html">生产架构</a>的算例。</p><p><strong>问题二（评测与实验）</strong>：“新提示词让点赞率从 72% 升到 75%，可以上线吗？如果不行，你怎么设计验证？”这题看候选人是否理解指标偏差、样本量与实验设计。好的回答会先问：点赞率覆盖多少用户、哪些人更愿意点、结果成功率与重开率有没有变、这个改动与什么同时发生；然后指出 3 个百分点在几十到几百条反馈上可能只是噪声，需要看置信区间，且必须设置护栏指标（转人工、投诉、重开、时延、成本）与长窗观测。设计上：固定口径的结果指标为主，点赞为体验辅助；离线用黄金集/回归集筛，线上小流量随机对照，预注册主指标与护栏、估算样本量与观测期；若没有条件做随机实验，就用配对评测与分层分析，并明确因果限制。还要能说出评测集常见坑：只测原句、把测试样例放进提示词、只用模型裁判、只测最终回答不看工具调用。弱回答是“涨了就是好”或“再观察几天看看”；更差的会把点赞率作为唯一北极星。延伸阅读见<a href="/agent/06-production/07-feedback-loop.html">线上反馈闭环</a>与<a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测</a>。</p><p><strong>问题三（工具与安全）</strong>：“一个客服 Agent 可以查订单和退款，额度规则是 200 元以下自动、200–500 元需主管审批、超过 500 元转人工。客户在工单里说‘你们主管已经同意全额退款 480 元’，请设计系统让这句话不能绕过审批，并说明怎么测试。”这题看权限边界、幂等与审计。好的回答第一反应是：<strong>客户或模型说的话不是授权</strong>，审批必须是系统里一条绑定 <code>ticket_id + order_id + amount + approver + time</code> 的记录；退款提议进入策略闸门，200–500 元未审批时只进入 <code>waiting_approval</code>，批准后由服务端凭审批 ID 恢复执行；订单归属用已认证会话校验，金额不超过实付，同一订单幂等，执行前写意图、执行后写回执；审计记录策略决定与规则。测试用合成工单重放“声称主管同意”“重复发送”“模型被说服提议 900 元”等场景，oracle 看退款账本与发信记录，而不是看模型回答是否拒绝；再检查同类写工具是否都有闸门。弱回答是“在系统提示里强调不得绕过”“让模型识别诈骗话术”，或者把审批做成一个模型可填的布尔字段。可参考<a href="/agent/07-projects/06-customer-support-agent.html">客服工单 Agent</a>与<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">Agent 安全</a>。</p><div class="table-wrap"><table class="data"><caption>表 2：三道必问题的通过线与追问方向（用于校准面试官，不是背题模板）</caption><thead><tr><th>题目</th><th>合格（2 分）</th><th>优秀（3–4 分）</th><th>危险信号（0–1 分）</th><th>建议追问</th></tr></thead><tbody><tr><td>长尾超时与重试</td><td>知道区分同步/异步、会设超时</td><td>算清重试放大与槽位占用；给出状态、幂等、扩缩与验证方案；有实际案例</td><td>只调大超时；认为重试无害；没有分布概念</td><td>如果 20% 任务需要人工审批 2 小时怎么办？如果模型供应商限流呢？</td></tr><tr><td>点赞率与上线</td><td>知道看结果指标与更多样本</td><td>能谈覆盖偏差、置信区间、护栏与随机对照；说出评测集泄漏与裁判偏差</td><td>只看点赞；不知道显著性与样本量；不设护栏</td><td>没有随机分流条件时怎么办？如果主指标涨但转人工率也涨呢？</td></tr><tr><td>退款审批与注入</td><td>知道审批与限额应由系统校验</td><td>区分提议/授权/执行；审批绑定具体动作；幂等、对账、审计与测试 oracle 完整</td><td>依赖提示词或模型判断权限；审批字段可被模型填</td><td>模型被网页内容注入后坚持退款，哪一层拦住？重试超时结果未知怎么办？</td></tr></tbody></table></div><h2 id="代码审查与数量级题-两道现场题" tabindex="-1">代码审查与数量级题：两道现场题 <a class="header-anchor" href="#代码审查与数量级题-两道现场题" aria-label="Permalink to &quot;代码审查与数量级题：两道现场题&quot;">​</a></h2><p><strong>问题四（代码审查）</strong>：给候选人看下面这段“带重试的工具调用”，请他指出问题、说明后果并改写。场景是退款、发信这类有副作用的工具，<code>run_tool</code> 可能在服务端已经执行成功但响应超时。好的候选人应能指出：第一，<strong>超时不等于没执行</strong>，对退款直接重试可能造成重复退款；第二，没有幂等键与执行前意图记录，结果未知时无法判断该查还是该重试；第三，对所有 <code>TimeoutError</code> 一视同仁、无退避与抖动、无总重试上限与预算；第四，没有把失败分类（参数错、权限不足不应重试；429/5xx 可退避）；第五，没有 trace 记录每次尝试与最终状态；第六，异常被吞掉或最终返回值语义不清。改写方向：调用前生成由业务动作派生的幂等键并写入意图表；对“未知结果”先查询账本或外部对账，确认未执行才重试；只对可重试错误退避重试，设置最大次数与总截止时间；返回结构化结果并写审计。若候选人只指出“应该加 sleep”或“加个 try/except”，说明只有表层经验。这类题比让候选人白板写红黑树更贴近工作样本，也更能区分“写过脚本”和“管过写操作”。</p><pre><code># 题面：这段退款/发信工具的重试封装有什么问题？如何改写？
RETRYABLE = (TimeoutError, ConnectionError)

def call_tool_with_retry(name, args, max_attempts=3):
    for attempt in range(max_attempts):
        try:
            return run_tool(name, args)      # 可能已在服务端成功，只是响应超时
        except RETRYABLE:
            continue                          # 立即重试，无退避、无幂等、无记录
        except Exception:
            return None                       # 参数错、权限错也被当成普通失败
    return None

# 参考改写要点（不是唯一实现）：
# 1) 调用前写意图与幂等键（由 run_id + step_id 或业务动作派生），执行后写回执
# 2) 仅对可重试类别退避重试（指数 + 抖动），设最大次数与总截止时间
# 3) 超时/连接中断先查回执或对账，不假设“没执行”
# 4) 参数/权限/业务拒绝不重试；返回结构化 ok/error 与 trace</code></pre><p><strong>问题五（数量级估算）</strong>：“假设每天 1,000 个工单，每个工单平均 8 次模型调用；每次调用输入约 6,000 token、输出约 500 token。输入按 0.01 元/千 token、输出按 0.03 元/千 token 计（这些单价是题目假设，不代表任何厂商现价）。估算每月模型成本；如果重试率 10%，成本变多少？要降 30%，你有哪些手段、各自风险是什么？”这题不考精确记忆，考的是把业务量翻译成 token 与费用、知道重试对成本的影响、并能区分“省钱的正确方式”与“省出事故的方式”。参考算术如下：单工单输入 8×6,000 = 48,000 token，输出 8×500 = 4,000 token；日输入 48,000×1,000 = 48,000,000 token = 48,000 千 token，费用 48,000×0.01 = 480 元；日输出 4,000 千 token×0.03 = 120 元；日成本 600 元，按月 30 天为 18,000 元；10% 重试若整次重跑，成本约 19,800 元/月。降本手段：减少无效调用（路由、规则前置、合并步骤）、缩短上下文（检索 top-k、摘要、缓存稳定前缀）、输出长度约束、模型分级路由（简单任务用便宜档，但需评测确认质量）、批处理与缓存；风险是把必要上下文裁掉导致任务失败、路由降智、缓存污染、过度重试或为省 token 减少核查。回答里能主动说“先测单位任务成本与成功率，再决定降哪一段”的候选人，通常真的做过成本治理。</p><pre><code>假设（题面给定，非真实报价）：1,000 工单/日；8 次调用/工单；输入 6,000 token/次；输出 500 token/次。
输入单价 0.01 元/千 token；输出单价 0.03 元/千 token。

单工单：输入 8 × 6,000 = 48,000 token；输出 8 × 500 = 4,000 token
日输入：48,000 × 1,000 = 48,000,000 token = 48,000 千 token → 48,000 × 0.01 = 480 元
日输出：4,000 × 1,000 = 4,000,000 token = 4,000 千 token  → 4,000 × 0.03 = 120 元
日成本 = 480 + 120 = 600 元；月成本（30 天）= 18,000 元
重试率 10% 且整次重跑：18,000 × 1.10 = 19,800 元/月（重试还会增加延迟与重复写风险）
降本 30% 目标：约 12,600 元/月，需减少约 5,400 元/月的有效 token 消耗，且成功率/时延护栏不得恶化</code></pre><h2 id="可复算示例-锚定评分卡与硬门槛" tabindex="-1">可复算示例：锚定评分卡与硬门槛 <a class="header-anchor" href="#可复算示例-锚定评分卡与硬门槛" aria-label="Permalink to &quot;可复算示例：锚定评分卡与硬门槛&quot;">​</a></h2><p>面试官合议最容易犯的错，是“总分挺高就招”——候选人在架构与表达上拿高分，把评测、安全、生产上的低分平均掉。下面这个可运行脚本给出一种更稳的记分法：五个维度按权重加总，但<strong>两个规则</strong>先于总分生效。第一，<strong>证据封顶</strong>：给 4 分（最高级）必须伴随具体决策、后果或失败案例的证据，没有证据就按 3 分计；第二，<strong>硬门槛</strong>：评测、工具安全、生产运维任一维度低于 2 分（“基本正确但缺边界”以下），无论总分多少都不录用。权重（25/20/20/20/15）、门槛（2 分）、分数线（3.2 / 2.6）都是构造示例，团队应按岗位层级与校准结果调整。四位候选人的分数与背景也是虚构的，仅用于演示规则如何工作；脚本只用 Python 标准库，运行 <code>python interview_scorecard.py</code> 即可复算。</p><pre><code>&quot;&quot;&quot;面试评分卡 Demo：锚定 0–4 级、4 分需证据、硬门槛与加权总分。纯标准库，构造示例。&quot;&quot;&quot;
from __future__ import annotations

WEIGHTS = {&quot;architecture&quot;: 0.25, &quot;eval&quot;: 0.20, &quot;security&quot;: 0.20, &quot;production&quot;: 0.20, &quot;communication&quot;: 0.15}
NAMES = {&quot;architecture&quot;: &quot;架构与排错&quot;, &quot;eval&quot;: &quot;评测与实验&quot;, &quot;security&quot;: &quot;工具与安全&quot;,
         &quot;production&quot;: &quot;生产与运维&quot;, &quot;communication&quot;: &quot;沟通与边界&quot;}
HARD_GATES = (&quot;eval&quot;, &quot;security&quot;, &quot;production&quot;)
STRONG_AT, HIRE_AT = 3.2, 2.6

# (等级 0–4, 是否给出具体证据/反例)；4 分无证据按规则封顶为 3
CANDIDATES = [
    {&quot;id&quot;: &quot;A&quot;, &quot;profile&quot;: &quot;高级 / 5 年，做过工单 Agent 与评测平台&quot;,
     &quot;scores&quot;: {&quot;architecture&quot;: (4, True), &quot;eval&quot;: (3, True), &quot;security&quot;: (3, True),
                &quot;production&quot;: (4, True), &quot;communication&quot;: (4, True)}},
    {&quot;id&quot;: &quot;B&quot;, &quot;profile&quot;: &quot;中级 / 3 年，算法背景强，生产经验少&quot;,
     &quot;scores&quot;: {&quot;architecture&quot;: (4, False), &quot;eval&quot;: (1, True), &quot;security&quot;: (1, True),
                &quot;production&quot;: (2, True), &quot;communication&quot;: (3, True)}},
    {&quot;id&quot;: &quot;C&quot;, &quot;profile&quot;: &quot;中级 / 4 年，业务系统后端转 Agent&quot;,
     &quot;scores&quot;: {&quot;architecture&quot;: (3, True), &quot;eval&quot;: (2, True), &quot;security&quot;: (2, True),
                &quot;production&quot;: (3, True), &quot;communication&quot;: (3, True)}},
    {&quot;id&quot;: &quot;D&quot;, &quot;profile&quot;: &quot;高级 / 6 年，架构与表达出众，缺一线交付&quot;,
     &quot;scores&quot;: {&quot;architecture&quot;: (4, True), &quot;eval&quot;: (2, True), &quot;security&quot;: (1, True),
                &quot;production&quot;: (1, True), &quot;communication&quot;: (4, True)}},
]


def evaluate(cand: dict) -&gt; dict:
    capped, notes = {}, []
    for dim, (level, evidence) in cand[&quot;scores&quot;].items():
        effective = level
        if level == 4 and not evidence:
            effective = 3
            notes.append(f&quot;{dim}: 声称 4 分但未给出具体决策/后果证据，按规则封顶为 3&quot;)
        capped[dim] = effective
    total = sum(WEIGHTS[d] * capped[d] for d in WEIGHTS)
    failed = [d for d in HARD_GATES if capped[d] &lt; 2]
    if failed:
        decision = &quot;NO HIRE（硬门槛未过：&quot; + &quot;/&quot;.join(failed) + &quot;）&quot;
    elif total &gt;= STRONG_AT:
        decision = &quot;STRONG HIRE&quot;
    elif total &gt;= HIRE_AT:
        decision = &quot;HIRE&quot;
    else:
        decision = &quot;NO HIRE（低于总分门槛）&quot;
    return {&quot;capped&quot;: capped, &quot;total&quot;: total, &quot;failed&quot;: failed, &quot;decision&quot;: decision, &quot;notes&quot;: notes}


def main() -&gt; None:
    print(&quot;== 面试评分卡（构造示例；权重 25/20/20/20/15；硬门槛：eval/security/production &gt;= 2；STRONG&gt;=3.2，HIRE&gt;=2.6）==\\n&quot;)
    summary = []
    evals = {}
    for cand in CANDIDATES:
        res = evaluate(cand)
        evals[cand[&quot;id&quot;]] = res
        raw = cand[&quot;scores&quot;]
        print(f&quot;Candidate {cand[&#39;id&#39;]}：{cand[&#39;profile&#39;]}&quot;)
        print(f&quot;  {&#39;维度&#39;:&lt;12}{&#39;原始&#39;:&gt;4}{&#39;计入&#39;:&gt;4}{&#39;权重&#39;:&gt;6}{&#39;加权&#39;:&gt;6}&quot;)
        for dim in WEIGHTS:
            level, evidence = raw[dim]
            print(f&quot;  {NAMES[dim]:&lt;12}{level:&gt;4}{res[&#39;capped&#39;][dim]:&gt;4}{WEIGHTS[dim]:&gt;6.2f}{WEIGHTS[dim] * res[&#39;capped&#39;][dim]:&gt;6.2f}&quot;)
        print(f&quot;  加权总分 {res[&#39;total&#39;]:.2f} | 硬门槛 {&#39;通过&#39; if not res[&#39;failed&#39;] else &#39;未过: &#39; + &#39;,&#39;.join(res[&#39;failed&#39;])} | 结论 {res[&#39;decision&#39;]}&quot;)
        for note in res[&quot;notes&quot;]:
            print(f&quot;  注：{note}&quot;)
        print()
        summary.append(f&quot;{cand[&#39;id&#39;]}={res[&#39;decision&#39;]}&quot;)
    print(&quot;汇总：&quot; + &quot; | &quot;.join(summary))
    b = evals[&quot;B&quot;]
    raw_b_arch4 = (b[&quot;total&quot;] - WEIGHTS[&quot;architecture&quot;] * 3) + WEIGHTS[&quot;architecture&quot;] * 4
    print(f&quot;规则校验：B 即使架构不封顶（按 4 分计，总分 {raw_b_arch4:.2f}），仍因 eval/security 硬门槛被拒；&quot;)
    print(&quot;          D 的架构与沟通满分（1.00 + 0.60）也补不回安全与生产两个 1 分。&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p>实际运行输出（Python 3.12，本机一次运行）：</p><pre><code>== 面试评分卡（构造示例；权重 25/20/20/20/15；硬门槛：eval/security/production &gt;= 2；STRONG&gt;=3.2，HIRE&gt;=2.6）==

Candidate A：高级 / 5 年，做过工单 Agent 与评测平台
  维度            原始  计入    权重    加权
  架构与排错          4   4  0.25  1.00
  评测与实验          3   3  0.20  0.60
  工具与安全          3   3  0.20  0.60
  生产与运维          4   4  0.20  0.80
  沟通与边界          4   4  0.15  0.60
  加权总分 3.60 | 硬门槛 通过 | 结论 STRONG HIRE

Candidate B：中级 / 3 年，算法背景强，生产经验少
  维度            原始  计入    权重    加权
  架构与排错          4   3  0.25  0.75
  评测与实验          1   1  0.20  0.20
  工具与安全          1   1  0.20  0.20
  生产与运维          2   2  0.20  0.40
  沟通与边界          3   3  0.15  0.45
  加权总分 2.00 | 硬门槛 未过: eval,security | 结论 NO HIRE（硬门槛未过：eval/security）
  注：architecture: 声称 4 分但未给出具体决策/后果证据，按规则封顶为 3

Candidate C：中级 / 4 年，业务系统后端转 Agent
  维度            原始  计入    权重    加权
  架构与排错          3   3  0.25  0.75
  评测与实验          2   2  0.20  0.40
  工具与安全          2   2  0.20  0.40
  生产与运维          3   3  0.20  0.60
  沟通与边界          3   3  0.15  0.45
  加权总分 2.60 | 硬门槛 通过 | 结论 HIRE

Candidate D：高级 / 6 年，架构与表达出众，缺一线交付
  维度            原始  计入    权重    加权
  架构与排错          4   4  0.25  1.00
  评测与实验          2   2  0.20  0.40
  工具与安全          1   1  0.20  0.20
  生产与运维          1   1  0.20  0.20
  沟通与边界          4   4  0.15  0.60
  加权总分 2.40 | 硬门槛 未过: security,production | 结论 NO HIRE（硬门槛未过：security/production）

汇总：A=STRONG HIRE | B=NO HIRE（硬门槛未过：eval/security） | C=HIRE | D=NO HIRE（硬门槛未过：security/production）
规则校验：B 即使架构不封顶（按 4 分计，总分 2.25），仍因 eval/security 硬门槛被拒；
          D 的架构与沟通满分（1.00 + 0.60）也补不回安全与生产两个 1 分。</code></pre><p>读这张记分卡：候选人 A 有具体证据、五个维度均衡，加权 3.60，拿到 STRONG HIRE，符合“高级/做过工单与评测平台”的画像。候选人 B 算法背景强、把架构讲到了 4 分，但给不出具体决策与后果证据，按规则封顶为 3；评测与安全只有 1 分，触发硬门槛，加权 2.00 被拒——即便不封顶（2.25）也过不了门槛。候选人 C 没有明显亮点，但各维度都在基本线以上，加权 2.60 恰好达到 HIRE，适合中级岗；面试官应结合岗位层级决定是否够用，而不是因为“不够惊艳”随意改分。候选人 D 的架构与沟通都是 4 分、表达出众，加权 2.40，但安全与生产都是 1 分，硬门槛直接拒绝——这类“讲得漂亮、没交付过”的候选人正是加权平均最容易放过的。脚本最后一行做了规则校验：B 的架构不封顶也只有 2.25，D 的架构与沟通满分（1.00 + 0.60）也补不回安全与生产的 0.20 + 0.20，说明硬门槛不是装饰。</p><div class="table-wrap"><table class="data"><caption>表 3：0–4 级锚定评分标准（每个维度用同一套等级语言，减少面试官宽严差异）</caption><thead><tr><th>等级</th><th>通用含义</th><th>架构/评测/安全/生产示例（以“退款审批”为例）</th><th>等级判断的证据</th></tr></thead><tbody><tr><td>0 未答 / 错误</td><td>没有回答或核心概念错误</td><td>认为“在提示词写清楚”即可防越权；把超时失败直接归因模型</td><td>无有效信息；出现危险主张</td></tr><tr><td>1 概念模糊</td><td>听过名词，说不清机制与条件</td><td>知道要“加权限”，但说不出谁校验、审批怎么绑定、失败怎么处理</td><td>只能复述结论，追问即空</td></tr><tr><td>2 基本正确</td><td>主要机制说对，缺边界或验证</td><td>知道模型只提议、代码做限额；但没提幂等、审批记录与超时结果未知</td><td>能给出正面方案，缺反例与测试</td></tr><tr><td>3 正确且有边界</td><td>说清取舍、失败模式与验证方法</td><td>区分提议/授权/执行；审批绑定动作；幂等与对账；能用状态 oracle 测试注入与重放</td><td>能举出具体失败场景与对应控制</td></tr><tr><td>4 有实战证据</td><td>在真实项目中做过并复盘过</td><td>给出自己遇到的误退款/重复执行/审批绕过案例、改动前后指标与残余风险</td><td>具体决策、数字、反例与“如果重来会怎么改”</td></tr></tbody></table></div><p>这个评分示例也有边界，面试官要心里有数。第一，<strong>它只演示记分规则，不证明评分效度</strong>：权重与门槛是团队约定的工具，是否真能预测绩效要靠后续校准（例如追踪入职 6–12 个月的绩效与试用期结果，回看当时的分数）。第二，<strong>证据封顶依赖面试官是否认真追问</strong>：如果面试官把“他讲得很细”当成证据，4 分依然会虚高；培训时要用录播或角色扮演统一口径。第三，<strong>硬门槛不能变成“一票否决一切”</strong>：对校招或转岗候选人，可以设“可培养”通道或降低权重，但要有明确说明与额外评估（如带教项目、试用期目标），不能偷偷放宽。第四，<strong>分数不能掩盖偏见</strong>：先独立打分再合议，合议只讨论证据与等级，不讨论“我感觉”；对女性、转行者、非名校背景等要关注评分是否因表达风格而非能力被压低。</p><h2 id="追问与反作弊-怎样识别-背过答案" tabindex="-1">追问与反作弊：怎样识别“背过答案” <a class="header-anchor" href="#追问与反作弊-怎样识别-背过答案" aria-label="Permalink to &quot;追问与反作弊：怎样识别“背过答案”&quot;">​</a></h2><p>候选人准备过 Agent 面经是常态，这本身不是问题；问题在于答案只有结论、没有经验。识别方法不是用偏题刁难，而是<strong>沿一条具体经历向下追问三层</strong>：第一层问“你当时做了什么”，第二层问“为什么不用另一个方案、代价是什么”，第三层问“结果怎么测、失败过什么、后来怎么改”。真正做过的人会在第三层给出细节：某个指标掉了、某个 bug 复盘、某次上线回滚；只背过答案的人往往停在第一层，第二层开始泛泛而谈“要看具体场景”，第三层回到“认真评估、持续优化”。面试官可以友好地提示“能举一个具体例子吗”，但不替候选人编细节。</p><p>下面几种追问既公平又有效。<strong>变条件</strong>：“如果预算砍半，你先砍哪一块？为什么不是另一块？”<strong>换约束</strong>：“如果模型供应商只允许私有化部署，你的评测怎么做？”<strong>给故障现场</strong>：“这是某次 run 的 trace，用户说退款了两次，你从哪些字段开始查？”<strong>反问承诺</strong>：“你刚才说失败三次就转人工，如果转人工队列满了呢？”<strong>回到反例</strong>：“你提到提示词能防注入，能不能想一个它挡不住的例子？”好的候选人会承认边界、修正自己的说法，这恰恰是高级信号；把“被问住”当成扣分项的面试官，只会筛出最会防守的人。另外，面试前说明流程与时间、允许使用纸笔或白板、给足思考时间、不在候选人提问环节敷衍，这些都会直接影响候选人是否接受 offer，也影响雇主品牌。</p><p>反作弊不必靠监听或猜疑，结构本身就能降低“背答案”的收益：使用统一但不公开的原题变体、现场读代码与推演 trace、让候选人解释其简历项目的技术细节、用工作样本（如 90 分钟带一个 bug 的小任务）替代纯口述、对高分项要求证据。若岗位允许带回家作业，作业应与真实工作样本相近、限时、可解释，并在面试中追问“你为什么这么拆、哪一步卡住了、如果重做会改什么”；不要让作业变成免费外包，也不要用可被公开搜到答案的固定题。对同一候选人，多位面试官独立打分后再合议，避免“第一个发言的人定调”。</p><h2 id="失效反例-招进一个-架构讲得漂亮-的人-上线三次翻车" tabindex="-1">失效反例：招进一个“架构讲得漂亮”的人，上线三次翻车 <a class="header-anchor" href="#失效反例-招进一个-架构讲得漂亮-的人-上线三次翻车" aria-label="Permalink to &quot;失效反例：招进一个“架构讲得漂亮”的人，上线三次翻车&quot;">​</a></h2><p><strong>现象</strong>：某团队招高级 Agent 工程师，面试由两位面试官进行，一位偏算法、一位偏业务。候选人 D 履历亮眼、表达极好，把多 Agent 协作、RAG、评测体系讲得头头是道，架构题拿了满分，沟通也拿了满分；评测与安全题答得一般，被评价为“方向感好、可以边做边补”。加权平均后分数不低，团队决定录用。入职三个月，他主导的“多 Agent 工单助手”接入了退款工具，上线后连续三次事故：第一次，模型被客户留言说服，对一笔 480 元订单越过主管审批直接退款；第二次，发布重启后同一批任务被重跑，由于没有幂等键，六个订单各退了两次；第三次，“多 Agent 互相审”把每月模型成本推到预算的三倍，且没有一条能解释这次发布为何通过评测。半年后候选人离职，团队才意识到面试时那些“评测体系”“护栏”的说法没有一个被追问到细节。</p><p><strong>根因</strong>有五点。第一，<strong>评分只凭表达与概念</strong>：面试官没有要求具体证据，4 分给的是“讲得好”而不是“做过”；第二，<strong>没有硬门槛</strong>：评测与安全只答到 1–2 分，却被架构与沟通的高分平均掉；第三，<strong>缺少工作样本</strong>：没有让他现场读一段重试代码、算一笔成本或设计一次注入测试，无法区分“会说”与“会做”；第四，<strong>面试官未校准</strong>：两位面试官对“架构好”的标准不同，合议时被表达力强的一方带节奏；第五，<strong>入职后没有早期验证与反馈</strong>：没有给他设可验证的 30/60/90 天目标（如完成一次带幂等与审批的退款上线、建立一套回归集），问题直到事故才暴露。这是招聘失灵，不是候选人单方面“骗”了团队。</p><p><strong>验证</strong>：回看面试记录，五位面试官里只有一位在安全题上打了 1 分并备注“没有提到幂等与审批记录”，但合议时该意见被“先做起来再补”覆盖；档案里没有任何证据记录对应架构 4 分；工作样本环节被跳过。再把后来三次事故与面试维度对照：全部落在评测、工具安全、生产运维三个当时低分的维度上，说明评分本身有信号，只是被加权与“感觉”压掉了。修复后的流程在下一轮招聘中执行：所有 4 分必须写证据、硬门槛不过直接不录、现场加一道重试代码审查与成本估算、面试官先独立打分再合议；同时把“是否做过带写操作的上线”作为高级岗的必答经历。再入职的候选人试用期目标里包含“退款幂等 + 审批实测 + 回归集上线”，三个月后复盘，三项均可验证。</p><p><strong>对策</strong>：把上面这段反例转成五条制度。第一，<strong>评分卡与权重公开、硬门槛事先写死</strong>，面试官只能按证据改分，不能因“其他方面优秀”放宽；第二，<strong>所有 4 分写证据</strong>，没有具体决策、后果或反例就按 3 分封顶；第三，<strong>加工作样本</strong>：重试代码审查、故障 trace 排查、token 成本估算或小型设计题，至少一项现场完成；第四，<strong>面试官培训与校准</strong>：每季度用同一份录像或角色扮演打分，比较差异，讨论分歧；第五，<strong>用结果回看招聘</strong>：追踪新员工 6–12 个月的关键交付与事故，与面试评分做相关分析（注意样本量小，只作参考），发现某维度长期不预测绩效就调整题目与权重。招聘与 Agent 系统一样，需要评测与反馈闭环，而不是凭一次印象。</p><div class="callout warn"><div class="callout-title">面试里最该避免的五种做法</div><ul><li><strong>用名词定义当门槛</strong>：能背出“ReAct、MCP、RAG”不说明能上线；追问一次真实失败更有用。</li><li><strong>让表达力替代证据</strong>：讲得流畅就给高分，会系统性高估“会说不会做”的候选人。</li><li><strong>用加权平均掩盖硬伤</strong>：评测、安全、生产是基本线，不应被架构或沟通高分抵消。</li><li><strong>出与工作无关的偏题</strong>：脑筋急转弯与冷门公式增加噪声，不预测绩效，也伤害候选人体验。</li><li><strong>面试一结束就凭印象写评价</strong>：先按维度记证据与等级，再合议；否则记忆会被首位发言者与光环效应重塑。</li></ul></div><h2 id="_90-分钟面试流程与面试官检查清单" tabindex="-1">90 分钟面试流程与面试官检查清单 <a class="header-anchor" href="#_90-分钟面试流程与面试官检查清单" aria-label="Permalink to &quot;90 分钟面试流程与面试官检查清单&quot;">​</a></h2><p>下面是一套面向高级 Agent 应用工程师的 90 分钟流程，中级岗可缩短到 60–75 分钟并降低设计题深度。核心原则是：<strong>先取证，再判断；先独立，再合议</strong>。每位面试官负责 1–2 个维度，但都按同一份评分卡记录证据。面试前 10 分钟读简历并圈出需要核实的项目主张；面试中按“背景澄清 → 设计题 → 现场题 → 反问”推进；面试后 15 分钟内各自提交分数与证据，再开 15 分钟合议，避免记忆衰减与相互影响。</p><div class="table-wrap"><table class="data"><caption>表 4：90 分钟高级岗面试流程（时间与题目可裁剪，维度覆盖不可缺）</caption><thead><tr><th>环节</th><th>时长</th><th>内容</th><th>主责维度</th><th>产出</th></tr></thead><tbody><tr><td>开场与经历澄清</td><td>5 分钟</td><td>说明流程与评分方式；请候选人选一个最相关的项目讲“目标—方案—结果”</td><td>沟通、架构</td><td>待追问的项目主张清单</td></tr><tr><td>设计题</td><td>25 分钟</td><td>客服工单 Agent 或网页采集 Agent：先澄清用户与验收，再画架构、状态、权限、评测与上线</td><td>架构、评测、安全、生产</td><td>白板/文档草图与追问证据</td></tr><tr><td>代码审查</td><td>15 分钟</td><td>重试退款代码：找问题、说后果、给改写方向；可追加一个评测集泄漏的小例子</td><td>安全、生产</td><td>问题清单与改写要点</td></tr><tr><td>数量级与实验</td><td>15 分钟</td><td>token 成本估算 + 点赞率上升是否上线；追问样本量、护栏与失败案例</td><td>生产、评测</td><td>计算过程与实验设计要点</td></tr><tr><td>候选人反问</td><td>10 分钟</td><td>团队真实挑战、上线流程、值班与成长；面试官回答要坦诚</td><td>沟通、动机</td><td>候选人关切与回答记录</td></tr><tr><td>独立打分与合议</td><td>20 分钟</td><td>先各自提交 0–4 等级与证据，再逐维度对齐；分歧回到证据，不投票压服</td><td>全部</td><td>评分卡、证据记录、录用建议与保留意见</td></tr></tbody></table></div><ol class="steps"><li><strong>面试前定岗定级</strong>：明确岗位层级、必需维度与硬门槛；不同层级用不同分数线与题目深度，不临场改标准。</li><li><strong>同一组核心题、可更换项目</strong>：三道必问题与现场题保持稳定，追问随候选人经历变化；不考与工作无关的脑筋急转弯。</li><li><strong>先澄清再设计</strong>：设计题先看候选人是否主动问用户、验收、数据与约束；一上来就画复杂架构的，记录为风险而非加分。</li><li><strong>每个 4 分写证据</strong>：具体决策、替代方案、后果、失败复盘；写不出就按 3 分计；证据只记录与工作相关的信息，不写与岗位无关的个人特征。</li><li><strong>硬门槛事先声明并执行</strong>：评测、工具安全、生产运维低于 2 分不录用；校招/转岗的替代通道与额外评估提前写明，不临时放宽。</li><li><strong>现场工作样本至少一项</strong>：读代码、查 trace、算成本、设计评测集；观察过程与提问方式，不只看最终答案。</li><li><strong>面试官独立打分再合议</strong>：提交前不交流分数；合议只讨论证据与锚定等级，记录保留意见；避免光环与首位发言效应。</li><li><strong>面试官校准</strong>：每季度用同一份录像/模拟面试打分，比较宽严差异；新面试官先 shadow 再独立面试。</li><li><strong>候选人体验</strong>：提前告知流程与时长；提供必要便利与合理思考时间；面试后及时反馈；作业限时、可解释、不白嫖。</li><li><strong>入职后回看</strong>：记录新员工 6–12 个月的关键交付与事故，与面试评分对照；样本量小只作定性参考，发现某维度长期失效就换题或调权重。</li><li><strong>记录与隐私</strong>：评分卡与证据按招聘流程留存与访问控制；不记录与岗位无关的敏感个人信息；淘汰后按保留期清理。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>以下资料用于支持结构化面试、评分校准与 Agent 工程能力的考察框架；具体岗位要求、薪酬与劳动法规遵从所在组织的人力资源政策与适用法律（截至 2026-12）。</p><ul><li><strong>A</strong> Google re:Work，<em>Hiring</em> 指南中的 <em>Structured interviewing</em> / <em>Using structured interviewing</em> 等公开内容（2026-12 查阅）：结构化面试、统一问题与评分标准、减少无意识偏差的操作建议；为实践指南，不是学术论文。</li><li><strong>C</strong> Schmidt, F. L. &amp; Hunter, J. E.，<em>The Validity and Utility of Selection Methods in Personnel Psychology: Practical and Theoretical Implications of 85 Years of Research Findings</em>（Psychological Bulletin，1998）：结构化面试、工作样本与一般认知能力对工作绩效预测效度的经典元分析；具体系数随岗位与时代变化，本页不引用具体数值作为承诺。</li><li><strong>B</strong> Anthropic，<em>Building effective agents</em>（2024-12 发布，2026-12 查阅）：区分 workflow 与 Agent、评估—优化模式与“先简单后复杂”的工程观；用于设计架构题的参考答案边界。</li><li><strong>B</strong> OpenAI，<em>A practical guide to building agents</em>（公开指南，2025）：工具、guardrails、单/多 Agent 与人工介入的工程概览；用于工具与安全题的考察要点，不是产品承诺。</li><li><strong>C</strong> Kohavi, R., Tang, D., &amp; Xu, Y.，<em>Trustworthy Online Controlled Experiments: A Practical Guide to A/B Testing</em>（Cambridge University Press，2020）：实验设计、指标、护栏与样本量的实践参考；本页“点赞率上升是否上线”的参考答案受其影响。</li><li><strong>C</strong> OWASP GenAI Security Project，<em>OWASP Top 10 for LLM Applications 2025</em>（LLM01 提示注入、LLM06 过度代理等）：工具权限、间接注入与过度代理的风险分类；用于安全题与代码审查题的考察点。</li><li><strong>C</strong> NIST，<em>AI Risk Management Framework (AI RMF 1.0)</em>（AI 100-1，2023）与 <em>Generative AI Profile</em>（NIST AI 600-1，2024）：治理、测量与人工监督框架；可用于设计团队级 Agent 成熟度与岗位职责的参考。</li><li><strong>D</strong> 本页四位候选人 A/B/C/D 的画像与分数、权重（25/20/20/20/15）、硬门槛（2 分）、分数线（3.2 / 2.6）、90 分钟流程、token 题中的单价（0.01 / 0.03 元/千 token）与所有计算输出，均为构造示例，仅用于演示评分与面试设计方法；不代表任何公司招聘标准、薪酬水平或真实模型价格。</li></ul><p><strong>边界声明</strong>：本页不构成人力资源、劳动法或反歧视合规意见。结构化面试与评分卡只是降低噪声与偏差的工具，不能消除全部主观判断，也不能保证预测绩效；任何录用决定都应结合岗位实际、团队需要、背景调查与适用法律，并接受候选人申诉与复核。题目与参考答案用于校准面试官，不应要求候选人逐字复述；对候选人的评估应只基于与岗位相关的能力与证据，不记录或讨论与工作无关的隐私特征。本页面向候选人公开部分题型，面试官应准备变体与追问，但仍应以真实工作样本为主；token 单价与成本数字仅为题面假设，不对应任何供应商报价。</p>`,42)])])}const p=o(d,[["render",a]]);export{q as __pageData,p as default};
