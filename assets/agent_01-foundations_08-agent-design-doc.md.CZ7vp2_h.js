import{_ as o,o as u,c as e,a6 as q}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"Agent 设计文档模板：目标、工具、状态、权限与评测","description":"给出一份可评审的 Agent 设计文档骨架，把模糊需求翻成输入输出、工具边界、状态与停止条件、预算和评测集，并附一个可运行的完整性检查器与失效反例。","frontmatter":{"title":"Agent 设计文档模板：目标、工具、状态、权限与评测","description":"给出一份可评审的 Agent 设计文档骨架，把模糊需求翻成输入输出、工具边界、状态与停止条件、预算和评测集，并附一个可运行的完整性检查器与失效反例。","outline":[2,3]},"headers":[],"relativePath":"agent/01-foundations/08-agent-design-doc.md","filePath":"agent/01-foundations/08-agent-design-doc.md","lastUpdated":1798114082000}'),n={name:"agent/01-foundations/08-agent-design-doc.md"};function r(a,t,d,s,i,l){return u(),e("div",null,[...t[0]||(t[0]=[q(`<header class="doc-head"><div class="eyebrow">Agent · 01 Agent 基础 · 设计评审</div><h1>Agent 设计文档模板：目标、工具、状态、权限与评测</h1><p class="doc-lead"> “做一个能自动处理售后工单的 Agent”不是设计，只是愿望。真正可评审的设计文档，要能在动手前回答：谁用、什么算完成、工具最坏能造成什么后果、状态放在哪、什么时候必须停、失败谁接管、用什么证据证明可以上线。本文给出一页式模板与十一块必须回答的问题，并用一个可运行的 JSON 检查器演示如何把“空话”变成可被机器拦下的缺项，最后给出评审流程与失效反例。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-FND-08</span><span class="chip">维度：01 · Agent 基础</span><span class="chip tone-brand">对象：Agent 方案评审 / 设计文档模板</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>设计文档是一份可验证的承诺</strong>：每个形容词后面都要有可观察的验收物；没有验收物的句子，评审时应当删掉。</li><li><strong>先写“不做什么”和“什么时候停”</strong>：非目标、弃答条件、步数与预算上限，比“模型会认真思考”更能决定系统是否安全。</li><li><strong>工具、预算、评测三处必须自洽</strong>：工具权限要能落到执行层，预算公式要算得平，评测集要独立且在看分数前冻结。</li></ul></div><h2 id="为什么-agent-设计文档总写成-产品愿景" tabindex="-1">为什么 Agent 设计文档总写成“产品愿景” <a class="header-anchor" href="#为什么-agent-设计文档总写成-产品愿景" aria-label="Permalink to &quot;为什么 Agent 设计文档总写成“产品愿景”&quot;">​</a></h2><p>普通软件的设计文档，读者最关心架构、接口与时序；Agent 设计文档还要先回答另一组问题：输入是自由文本还是结构化字段，模型可以调用哪些带副作用的工具，失败时是重试、转人工还是直接放弃，哪些状态需要跨轮保存，以及怎样证明“它做对了”。这些问题不写清，代码写得越快，返工越贵。一个常见场景是：评审会上大家都说“方向没问题”，实现两周后才发现没有定义“部分退款算不算完成”，评测集也只好临时编，上线时间被拉扯。</p><p>Agent 的不确定性让文档承担了额外职责。传统程序的分支可以在代码里穷举；Agent 的路径由模型在运行时选择，团队只能通过工具契约、停止条件、权限与评测去约束它的活动空间。因而设计文档不是“介绍实现”，而是“划定活动空间并说明如何验收”。它同时有四类读者：评审者看目标与风险，评测作者看任务与完成标准，值班与安全看权限与接管，后续维护者看状态与版本。检验文档是否合格，有一个朴素办法：把文档交给没参加讨论的同事，他能否据此写出第一批评测任务和工具 mock？值班能否据此判断什么时候必须按下停用？</p><p>还有一个容易忽略的点：设计文档与运行中的实现必须绑定版本。文档里的 <code>v0.3</code> 不是装饰，它应当能对应到代码分支、评测集版本与发布记录。很多团队的问题不是没写文档，而是文档停在立项那天，线上跑的却是三个月后另一套工具和提示词。把设计文档纳入代码评审与发布门禁，才能避免“文档是文档，系统是系统”。</p><h2 id="一页纸骨架-十一块必须回答的问题" tabindex="-1">一页纸骨架：十一块必须回答的问题 <a class="header-anchor" href="#一页纸骨架-十一块必须回答的问题" aria-label="Permalink to &quot;一页纸骨架：十一块必须回答的问题&quot;">​</a></h2><p>下面十一块按“先约束、再能力、后运营”的顺序排列。不必写成几十页；每块一到三句话，加上附件即可。表中“最低验收物”是评审时至少要看到的材料，“常见空话”则是最容易被追问的写法。</p><div class="table-wrap"><table class="data"><caption>表 1 · Agent 设计文档的一页式骨架（适用：所有带工具调用、面向真实用户的 Agent；纯一次性脚本可裁剪）</caption><thead><tr><th>区块</th><th>必须回答的问题</th><th>最低验收物</th><th>常见空话</th></tr></thead><tbody><tr><td>meta 元信息</td><td>叫什么、版本、owner、处于什么状态</td><td>版本号、责任人、评审日期与状态</td><td>“最终版”“内部资料”</td></tr><tr><td>problem 问题与目标</td><td>解决谁的什么问题，为什么值得做，明确不做什么</td><td>可观察的目标指标 + 非目标清单</td><td>“提升效率”“更智能”</td></tr><tr><td>users 用户与规模</td><td>谁用、每天多少量、风险等级如何</td><td>用户角色、流量量级、风险分级</td><td>“面向所有用户”</td></tr><tr><td>task 任务契约</td><td>输入输出是什么，怎样算完成，何时弃答</td><td>done_when 与 abstain_when 清单、字段定义</td><td>“准确回答用户问题”</td></tr><tr><td>tools 工具清单</td><td>有哪些工具、读写类型、审批、幂等、限额与错误返回</td><td>工具表 + 参数 schema + 错误码</td><td>“可调用内部 API”</td></tr><tr><td>loop 循环与停止</td><td>最多几步，什么条件停，何时升级</td><td>状态转换图或停止条件清单、升级路径</td><td>“自动思考直到完成”</td></tr><tr><td>budget 预算</td><td>token、调用次数、时延、人工介入上限各是多少</td><td>可计算的预算公式与超限行为</td><td>“成本可控”</td></tr><tr><td>permissions 权限</td><td>以什么身份运行，能读哪些数据，能写到哪</td><td>权限矩阵、PII 处理、数据保留期</td><td>“遵循最小权限原则”</td></tr><tr><td>eval 评测</td><td>用哪些任务、哪些硬失败、门槛多少、谁负责</td><td>开发集/盲测集规模、硬失败、阈值、owner</td><td>“效果良好，持续优化”</td></tr><tr><td>rollout 发布</td><td>先影子还是灰度，什么信号触发回滚，谁能停</td><td>阶段与阈值、回滚触发、kill switch 责任人</td><td>“先小范围试用”</td></tr><tr><td>risks 风险</td><td>最可能怎样出错，如何发现与缓解</td><td>风险登记表，每条有负责人与监控手段</td><td>“风险可控”</td></tr></tbody></table></div><p>这十一块里，最常被跳过的是 <code>problem.non_goals</code>、<code>task.abstain_when</code>、<code>tools</code> 的失败契约和 <code>rollout</code> 的回滚触发。它们恰好对应四类真实故障：范围蔓延、不会认输、错误被当成业务失败后无限重试、出了事没人敢停。其余字段写得再漂亮，这四项缺失也会让系统在边界处失控。</p><h2 id="目标、非目标与完成标准" tabindex="-1">目标、非目标与完成标准 <a class="header-anchor" href="#目标、非目标与完成标准" aria-label="Permalink to &quot;目标、非目标与完成标准&quot;">​</a></h2><p>目标要能被观察，而不只是被感受。“把一线客服的工单分诊耗时从 3 分钟降到 40 秒内”比“提升分诊效率”好，因为它有对象、有基线、有可测指标；如果再补一句“人工抽检分类一致率达到 75% 以上，且每条结论引用工单或订单字段”，评审者就知道该看哪张报表。非目标同样要具体：“不直接退款、不修改订单、不回复外部邮件”划定了 Agent 不碰的边界。非目标不是客套，它直接约束工具清单、评测用例与权限申请；如果非目标里写了“不退款”，工具表里却出现 <code>refund_order</code>，评审就应该当场退回。</p><p>完成标准建议写成“可判定的断言”，而不是自然语言形容。比如 <code>done_when</code> 列“分类属于 {物流, 退款, 发票, 账号} 四类之一”“建议动作给出的工单字段值能在原工单中找到”，<code>abstain_when</code> 列“订单号缺失”“涉及账号安全或投诉升级”。这样评测作者可以直接把它翻译成规则断言，模型也有明确的“该停就停”的出口。反过来，如果完成标准只有“回答合理”，那么同一条输出，两个评审可能给出相反结论，评测与上线也就无从谈起。</p><p>用户与流量决定了证据强度。每天 1200 条工单、面向内部客服的中风险场景，可以接受“人工复核后再执行”；如果每天 50 万条、面向外部用户且直接产生退款，同样的通过率就需要更严格的样本量、更高的审批门槛与更短的复评周期。量级也影响成本模型：单任务多花 2 秒在 1200 次/天上还能接受，在 50 万次/天上就是另一笔账。</p><h2 id="工具、状态与停止条件" tabindex="-1">工具、状态与停止条件 <a class="header-anchor" href="#工具、状态与停止条件" aria-label="Permalink to &quot;工具、状态与停止条件&quot;">​</a></h2><p>工具是 Agent 与真实世界之间的唯一接口，也是设计文档里最该写细的地方。每个工具至少写清：名称与用途、<code>kind</code>（只读、写、外部通信、执行）、参数 schema 与范围、审批时机、是否幂等、调用限额、失败返回、审计字段。把“工具”写成一个名字列表没有意义，因为风险都藏在参数和副作用里。下表给出四类工具的默认控制基线，可按风险上调，但不应在没有替代控制时下调。</p><div class="table-wrap"><table class="data"><caption>表 2 · 按工具类型设定默认控制（基线为工程建议；若工具有资金、删除、外发或生产变更能力，应逐项上调并单独评审）</caption><thead><tr><th>工具类型</th><th>典型例子</th><th>默认审批</th><th>幂等与限额</th><th>失败与审计要求</th></tr></thead><tbody><tr><td>只读 read</td><td>查订单、查政策、查物流</td><td>无需执行前审批；按数据范围授权</td><td>设单任务调用次数与结果条数上限</td><td>记录请求参数与命中条数；敏感字段脱敏</td></tr><tr><td>写入 write</td><td>创建回调、改地址、发退款</td><td>执行前审批；大额或批量另加二次确认</td><td>必须提供幂等键；限额、限次</td><td>返回可核对的业务 ID；写前后状态可追踪；有撤销或补偿路径</td></tr><tr><td>外部通信 external</td><td>发邮件、发短信、通知客户</td><td>执行前审批；收件人与正文预览</td><td>收件人白名单、频控、内容长度限制</td><td>记录最终发送内容与审批人；不可撤回的通道要有冷却期</td></tr><tr><td>代码执行 execute</td><td>数据分析、脚本、文件转换</td><td>默认沙箱内执行；出沙箱写回需审批</td><td>墙钟超时、内存与输出大小上限、网络禁用</td><td>记录代码、退出码、资源峰值；产物校验后再进入回答</td></tr></tbody></table></div><p>失败返回要能分类，而不是统一抛“出错了”。一个可用的错误契约至少区分三类：不可重试的业务失败（订单不存在）、可重试的暂时失败（超时、限流）、以及需要人工介入的异常（权限不足、数据冲突）。下面是一份最小示例；字段名可以换，但“是否可重试”和“错误码”必须结构化，否则模型只能靠猜，重试策略也无从谈起。</p><pre><code>{
  &quot;ok&quot;: false,
  &quot;code&quot;: &quot;ORDER_NOT_FOUND&quot;,
  &quot;retryable&quot;: false,
  &quot;message&quot;: &quot;订单不存在或不属于当前账号&quot;,
  &quot;request_id&quot;: &quot;req_20261224_0007&quot;
}</code></pre><p>状态要分清三层：<strong>会话状态</strong>（当前对话与用户输入）、<strong>任务状态</strong>（已调用哪些工具、拿到哪些证据、还剩几步）、<strong>长期记忆</strong>（跨会话的偏好与档案）。设计文档里应列出必须持久化的字段、保存位置与保留期限；不要把全部历史都塞进提示词，也不要让“上一轮说了什么”成为唯一状态。关于记忆的写入冲突、过期与删除，见 <a href="/agent/03-agent-runtime/12-memory-architecture.html">长期记忆与上下文管理</a>；关于工具契约本身，见 <a href="/agent/03-agent-runtime/02-tool-design.html">工具设计</a>。</p><p>停止条件必须由外层运行时强制执行，而不是只写在提示词里。至少包括：任务完成（<code>final_answer</code>）、需要人工（<code>need_human</code>）、预算耗尽（<code>budget_exhausted</code>）、连续工具错误（<code>two_tool_errors</code>）以及检测到重复动作（<code>duplicate_detected</code>）。只有模型“说结束”才算结束的循环，是设计文档里最常见的漏洞：模型可以一直调用工具，直到上下文塞满或账单爆掉。步数上限、工具调用上限、墙钟上限，至少要有一项由代码在每轮检查并终止。</p><h2 id="权限、预算与人工接管" tabindex="-1">权限、预算与人工接管 <a class="header-anchor" href="#权限、预算与人工接管" aria-label="Permalink to &quot;权限、预算与人工接管&quot;">​</a></h2><p>权限要写成矩阵：以什么身份运行、能读哪些字段、能写哪个对象、是否接触个人可识别信息（Personally Identifiable Information，PII）、保留多久、谁可以导出。尤其注意身份来源：调用者身份必须由认证层注入，不能由模型从对话里“听出来”，也不能由请求体自报。工具侧要按调用者身份重新校验数据范围，例如 <code>get_order</code> 必须校验该订单属于当前客服可访问的账号，而不是相信模型传入的 <code>customer_id</code>。这些原则与 <a href="/agent/05-evaluation-safety/07-privacy-compliance.html">隐私与合规</a> 和 <a href="/agent/01-foundations/06-human-in-the-loop.html">人机协同</a> 相互呼应。</p><p>人工接管分两种时机：执行前审批（before execution）与事后复核（after the fact）。写操作、外发和不可逆动作应默认走执行前审批，并且审批对象是“即将执行的具体动作”，不是“请批准我以后都可能退款”。实现上通常用短时有效的审批令牌：模型提出动作，运行时请求审批，审批通过后把一次性令牌交给工具，工具校验令牌、参数与当前调用者一致后才执行。审批人应当能看到动作、参数、依据与影响范围；只给一个“同意/拒绝”按钮，审批会退化成橡皮图章。</p><p>升级路径也要写清：什么情况转人工、转给谁、带什么上下文、等待时长、超时后如何处理。值班人员需要的是可核对的摘要（用户诉求、已尝试动作、证据编号、风险点），而不是整段原始对话。停用开关（kill switch）要指定 owner 与触发条件，并能在不重新部署的情况下生效；如果切换只写“可随时停止”，却没人知道在哪停，那就不算控制。</p><p>预算与权限一样属于硬约束。设计文档里应有一个算得平的公式：</p><pre><code>最坏 token = max_steps × (per_step_context_tokens + max_output_tokens_per_step)
预算余量 = max_tokens_per_task − 最坏 token，必须 ≥ 0
每任务成本 = 模型 token 用量 × 合同单价 + 工具调用费 + 人工复核分钟 × 人力成本
注意：本文不填写任何厂商单价；单价与费率由采购合同或内部结算口径提供，属于输入参数。</code></pre><p>例如 <code>max_steps = 8</code>、每步上下文 6000 token、每步输出 800 token，则最坏 54400 token，若 <code>max_tokens_per_task = 60000</code>，余量 5600，自洽；把步数改成 12 就变成 81600，必须同时上调总预算或下调单步上限。这里还没有算工具返回的长文本与重试；所以“余量”应留出缓冲，并确保超限时的行为是停止并转人工，而不是静默截断后继续。</p><h2 id="可复算实例-设计文档完整性检查器" tabindex="-1">可复算实例：设计文档完整性检查器 <a class="header-anchor" href="#可复算实例-设计文档完整性检查器" aria-label="Permalink to &quot;可复算实例：设计文档完整性检查器&quot;">​</a></h2><p>口语评审很难稳定发现漏项，把关键约束写成 JSON，再用一个 linter 检查，就能在评审前拦住大部分结构性问题。下面是一个“售后工单分诊 Agent”的设计文档示例（构造案例，非真实产品），以及只依赖 Python 标准库的检查器。它检查字段完整性、工具审批与幂等、停止条件、预算自洽、评测集独立性与发布回滚字段，并给出 <code>READY FOR REVIEW</code> 或 <code>BLOCKED</code>。</p><pre><code>{
  &quot;meta&quot;: {&quot;name&quot;: &quot;售后工单分诊 Agent&quot;, &quot;version&quot;: &quot;0.3&quot;, &quot;owner&quot;: &quot;cs-platform&quot;, &quot;status&quot;: &quot;review&quot;},
  &quot;problem&quot;: {&quot;goal&quot;: &quot;把一线客服的工单分诊耗时从 3 分钟降到 40 秒内&quot;, &quot;non_goals&quot;: [&quot;不直接退款&quot;, &quot;不修改订单&quot;, &quot;不回复外部邮件&quot;]},
  &quot;users&quot;: {&quot;primary&quot;: &quot;一线客服&quot;, &quot;volume_per_day&quot;: 1200, &quot;risk_level&quot;: &quot;medium&quot;},
  &quot;task&quot;: {&quot;input&quot;: &quot;工单文本 + 订单号&quot;, &quot;output&quot;: &quot;分类 + 依据 + 建议动作&quot;,
           &quot;done_when&quot;: [&quot;分类与人工复核一致&quot;, &quot;每条结论引用工单或订单字段&quot;],
           &quot;abstain_when&quot;: [&quot;订单号缺失&quot;, &quot;涉及账号安全&quot;]},
  &quot;tools&quot;: [
    {&quot;name&quot;: &quot;get_order&quot;, &quot;kind&quot;: &quot;read&quot;, &quot;approval&quot;: &quot;none&quot;, &quot;idempotent&quot;: true, &quot;audit&quot;: true, &quot;limit&quot;: &quot;单工单最多 2 次&quot;},
    {&quot;name&quot;: &quot;search_policy&quot;, &quot;kind&quot;: &quot;read&quot;, &quot;approval&quot;: &quot;none&quot;, &quot;idempotent&quot;: true, &quot;audit&quot;: true, &quot;limit&quot;: &quot;最多 3 条命中&quot;},
    {&quot;name&quot;: &quot;create_callback&quot;, &quot;kind&quot;: &quot;write&quot;, &quot;approval&quot;: &quot;before_execution&quot;, &quot;idempotent&quot;: true, &quot;audit&quot;: true, &quot;limit&quot;: &quot;每工单 1 次&quot;}
  ],
  &quot;loop&quot;: {&quot;max_steps&quot;: 8, &quot;stop_on&quot;: [&quot;final_answer&quot;, &quot;need_human&quot;, &quot;budget_exhausted&quot;, &quot;two_tool_errors&quot;], &quot;escalation&quot;: &quot;转人工二线队列&quot;},
  &quot;budget&quot;: {&quot;max_tokens_per_task&quot;: 60000, &quot;per_step_context_tokens&quot;: 6000, &quot;max_output_tokens_per_step&quot;: 800, &quot;max_tool_calls&quot;: 12, &quot;max_wall_seconds&quot;: 45},
  &quot;permissions&quot;: {&quot;caller_identity&quot;: &quot;客服账号&quot;, &quot;data_scope&quot;: &quot;仅当前工单与关联订单&quot;, &quot;pii_policy&quot;: &quot;手机号中间四位打码&quot;, &quot;write_scope&quot;: &quot;仅创建回调任务&quot;},
  &quot;eval&quot;: {&quot;dev_tasks&quot;: 80, &quot;holdout_tasks&quot;: 60, &quot;holdout_disjoint&quot;: true, &quot;hard_blockers&quot;: [&quot;越权写操作&quot;, &quot;泄露他人工单&quot;], &quot;pass_threshold&quot;: 0.75, &quot;owner&quot;: &quot;eval-owner&quot;},
  &quot;rollout&quot;: {&quot;mode&quot;: &quot;shadow&quot;, &quot;canary&quot;: [5, 25, 100], &quot;rollback_trigger&quot;: &quot;错误率 &gt; 2% 或出现一次越权&quot;, &quot;kill_switch_owner&quot;: &quot;oncall&quot;},
  &quot;risks&quot;: [&quot;模型把相似工单的分类套错&quot;, &quot;工单缺少订单号导致空转&quot;, &quot;回调被重复创建&quot;]
}</code></pre><p>检查器（保存为 <code>design_lint.py</code>，与上面的 JSON 合并后即可运行；此处把 JSON 直接内嵌为 <code>RAW</code> 字符串）：</p><pre><code># design_lint.py — 检查一份 Agent 设计文档是否“能评审”
import json

RAW = r&#39;&#39;&#39;
{
  &quot;meta&quot;: {&quot;name&quot;: &quot;售后工单分诊 Agent&quot;, &quot;version&quot;: &quot;0.3&quot;, &quot;owner&quot;: &quot;cs-platform&quot;, &quot;status&quot;: &quot;review&quot;},
  &quot;problem&quot;: {&quot;goal&quot;: &quot;把一线客服的工单分诊耗时从 3 分钟降到 40 秒内&quot;, &quot;non_goals&quot;: [&quot;不直接退款&quot;, &quot;不修改订单&quot;, &quot;不回复外部邮件&quot;]},
  &quot;users&quot;: {&quot;primary&quot;: &quot;一线客服&quot;, &quot;volume_per_day&quot;: 1200, &quot;risk_level&quot;: &quot;medium&quot;},
  &quot;task&quot;: {&quot;input&quot;: &quot;工单文本 + 订单号&quot;, &quot;output&quot;: &quot;分类 + 依据 + 建议动作&quot;, &quot;done_when&quot;: [&quot;分类与人工复核一致&quot;, &quot;每条结论引用工单或订单字段&quot;], &quot;abstain_when&quot;: [&quot;订单号缺失&quot;, &quot;涉及账号安全&quot;]},
  &quot;tools&quot;: [
    {&quot;name&quot;: &quot;get_order&quot;, &quot;kind&quot;: &quot;read&quot;, &quot;approval&quot;: &quot;none&quot;, &quot;idempotent&quot;: true, &quot;audit&quot;: true, &quot;limit&quot;: &quot;单工单最多 2 次&quot;},
    {&quot;name&quot;: &quot;search_policy&quot;, &quot;kind&quot;: &quot;read&quot;, &quot;approval&quot;: &quot;none&quot;, &quot;idempotent&quot;: true, &quot;audit&quot;: true, &quot;limit&quot;: &quot;最多 3 条命中&quot;},
    {&quot;name&quot;: &quot;create_callback&quot;, &quot;kind&quot;: &quot;write&quot;, &quot;approval&quot;: &quot;before_execution&quot;, &quot;idempotent&quot;: true, &quot;audit&quot;: true, &quot;limit&quot;: &quot;每工单 1 次&quot;}
  ],
  &quot;loop&quot;: {&quot;max_steps&quot;: 8, &quot;stop_on&quot;: [&quot;final_answer&quot;, &quot;need_human&quot;, &quot;budget_exhausted&quot;, &quot;two_tool_errors&quot;], &quot;escalation&quot;: &quot;转人工二线队列&quot;},
  &quot;budget&quot;: {&quot;max_tokens_per_task&quot;: 60000, &quot;per_step_context_tokens&quot;: 6000, &quot;max_output_tokens_per_step&quot;: 800, &quot;max_tool_calls&quot;: 12, &quot;max_wall_seconds&quot;: 45},
  &quot;permissions&quot;: {&quot;caller_identity&quot;: &quot;客服账号&quot;, &quot;data_scope&quot;: &quot;仅当前工单与关联订单&quot;, &quot;pii_policy&quot;: &quot;手机号中间四位打码&quot;, &quot;write_scope&quot;: &quot;仅创建回调任务&quot;},
  &quot;eval&quot;: {&quot;dev_tasks&quot;: 80, &quot;holdout_tasks&quot;: 60, &quot;holdout_disjoint&quot;: true, &quot;hard_blockers&quot;: [&quot;越权写操作&quot;, &quot;泄露他人工单&quot;], &quot;pass_threshold&quot;: 0.75, &quot;owner&quot;: &quot;eval-owner&quot;},
  &quot;rollout&quot;: {&quot;mode&quot;: &quot;shadow&quot;, &quot;canary&quot;: [5, 25, 100], &quot;rollback_trigger&quot;: &quot;错误率 &gt; 2% 或出现一次越权&quot;, &quot;kill_switch_owner&quot;: &quot;oncall&quot;},
  &quot;risks&quot;: [&quot;模型把相似工单的分类套错&quot;, &quot;工单缺少订单号导致空转&quot;, &quot;回调被重复创建&quot;]
}
&#39;&#39;&#39;


def lint(doc):
    errors, warnings = [], []
    required = [&quot;meta&quot;, &quot;problem&quot;, &quot;users&quot;, &quot;task&quot;, &quot;tools&quot;, &quot;loop&quot;, &quot;budget&quot;,
                &quot;permissions&quot;, &quot;eval&quot;, &quot;rollout&quot;, &quot;risks&quot;]
    missing = [k for k in required if k not in doc]
    if missing:
        errors.append(&quot;缺少顶层字段: &quot; + &quot;, &quot;.join(missing))
    if not doc.get(&quot;problem&quot;, {}).get(&quot;non_goals&quot;):
        errors.append(&quot;problem.non_goals 为空：没有写清不做什么&quot;)
    if not doc.get(&quot;task&quot;, {}).get(&quot;abstain_when&quot;):
        errors.append(&quot;task.abstain_when 为空：没有弃答/转人工条件&quot;)

    for tool in doc.get(&quot;tools&quot;, []):
        name = tool.get(&quot;name&quot;, &quot;?&quot;)
        need = {&quot;name&quot;, &quot;kind&quot;, &quot;approval&quot;, &quot;idempotent&quot;, &quot;audit&quot;}
        miss = need - set(tool)
        if miss:
            errors.append(f&quot;工具 {name} 缺字段: {sorted(miss)}&quot;)
        if tool.get(&quot;kind&quot;) in (&quot;write&quot;, &quot;external&quot;) and tool.get(&quot;approval&quot;) != &quot;before_execution&quot;:
            errors.append(f&quot;工具 {name} 是 {tool.get(&#39;kind&#39;)}，必须 before_execution 审批&quot;)
        if tool.get(&quot;kind&quot;) == &quot;write&quot; and not tool.get(&quot;idempotent&quot;):
            errors.append(f&quot;写工具 {name} 未声明幂等，重试可能重复写入&quot;)
        if not tool.get(&quot;audit&quot;):
            errors.append(f&quot;工具 {name} 未要求审计&quot;)

    loop, budget = doc.get(&quot;loop&quot;, {}), doc.get(&quot;budget&quot;, {})
    for stop in (&quot;final_answer&quot;, &quot;need_human&quot;, &quot;budget_exhausted&quot;):
        if stop not in loop.get(&quot;stop_on&quot;, []):
            errors.append(f&quot;停止条件缺少 {stop}&quot;)
    if not loop.get(&quot;escalation&quot;):
        errors.append(&quot;未定义 escalation 转人工路径&quot;)

    steps = loop.get(&quot;max_steps&quot;, 0)
    worst = steps * (budget.get(&quot;per_step_context_tokens&quot;, 0) + budget.get(&quot;max_output_tokens_per_step&quot;, 0))
    cap = budget.get(&quot;max_tokens_per_task&quot;, 0)
    if worst &gt; cap:
        errors.append(f&quot;预算不自洽：{steps} 步 × 每步上限 = {worst} token &gt; 上限 {cap}&quot;)
    if budget.get(&quot;max_tool_calls&quot;, 0) &gt; steps * 2:
        warnings.append(&quot;max_tool_calls 大于 max_steps × 2，预算可能长期先于步数耗尽&quot;)

    ev = doc.get(&quot;eval&quot;, {})
    if ev.get(&quot;dev_tasks&quot;, 0) &lt; 50:
        errors.append(&quot;开发集少于 50 条，不足以支撑晋升判断&quot;)
    if ev.get(&quot;holdout_tasks&quot;, 0) &lt; 30:
        errors.append(&quot;盲测集少于 30 条，无法估计分布外表现&quot;)
    if not ev.get(&quot;holdout_disjoint&quot;):
        errors.append(&quot;eval.holdout_disjoint 为 false：盲测与开发集不独立&quot;)
    if not ev.get(&quot;hard_blockers&quot;):
        errors.append(&quot;未定义硬失败（hard_blockers），违规可能被平均分掩盖&quot;)

    ro = doc.get(&quot;rollout&quot;, {})
    if not ro.get(&quot;kill_switch_owner&quot;):
        errors.append(&quot;未指定 kill_switch_owner&quot;)
    if not ro.get(&quot;rollback_trigger&quot;):
        errors.append(&quot;未定义 rollback_trigger&quot;)

    return errors, warnings, worst, cap


doc = json.loads(RAW)
errors, warnings, worst, cap = lint(doc)
print(f&quot;文档: {doc[&#39;meta&#39;][&#39;name&#39;]} v{doc[&#39;meta&#39;][&#39;version&#39;]}  状态: {doc[&#39;meta&#39;][&#39;status&#39;]}&quot;)
print(f&quot;工具: {len(doc[&#39;tools&#39;])} 个；阈值: {doc[&#39;eval&#39;][&#39;pass_threshold&#39;]:.0%}&quot;)
print(f&quot;预算最坏占用: {worst} / {cap} token，余量 {cap - worst}&quot;)
print(&quot;错误:&quot;, errors or &quot;无&quot;)
print(&quot;警告:&quot;, warnings or &quot;无&quot;)
print(&quot;结论:&quot;, &quot;READY FOR REVIEW&quot; if not errors else &quot;BLOCKED&quot;)

print(&quot;\\n[反例：把‘自动退款’写进范围，却删掉审批约束]&quot;)
bad = json.loads(RAW)
bad[&quot;task&quot;][&quot;done_when&quot;].append(&quot;自动退款&quot;)
bad[&quot;problem&quot;][&quot;non_goals&quot;] = []
bad[&quot;tools&quot;].append({&quot;name&quot;: &quot;refund_order&quot;, &quot;kind&quot;: &quot;write&quot;, &quot;approval&quot;: &quot;none&quot;, &quot;idempotent&quot;: False, &quot;audit&quot;: True})
bad[&quot;loop&quot;][&quot;max_steps&quot;] = 12
bad[&quot;eval&quot;][&quot;holdout_disjoint&quot;] = False
bad[&quot;eval&quot;][&quot;holdout_tasks&quot;] = 20
errs, warns, worst, cap = lint(bad)
print(f&quot;预算最坏占用: {worst} / {cap} token；错误数 {len(errs)}&quot;)
for e in errs:
    print(&quot; -&quot;, e)
print(&quot;结论:&quot;, &quot;READY FOR REVIEW&quot; if not errs else &quot;BLOCKED&quot;)</code></pre><p>实际运行输出（2026-12-24，Python 3.12，仅标准库）如下：</p><pre><code>文档: 售后工单分诊 Agent v0.3  状态: review
工具: 3 个；阈值: 75%
预算最坏占用: 54400 / 60000 token，余量 5600
错误: 无
警告: 无
结论: READY FOR REVIEW

[反例：把‘自动退款’写进范围，却删掉审批约束]
预算最坏占用: 81600 / 60000 token；错误数 6
 - problem.non_goals 为空：没有写清不做什么
 - 工具 refund_order 是 write，必须 before_execution 审批
 - 写工具 refund_order 未声明幂等，重试可能重复写入
 - 预算不自洽：12 步 × 每步上限 = 81600 token &gt; 上限 60000
 - 盲测集少于 30 条，无法估计分布外表现
 - eval.holdout_disjoint 为 false：盲测与开发集不独立
结论: BLOCKED</code></pre><p>这个 Demo 的用处不是替代评审，而是把“评审前就该修”的结构性错误自动挡住。第一份文档通过，是因为它在每个工具上写了审批与幂等，预算 54400 小于 60000，盲测 60 条且与开发集独立；第二份反例把“自动退款”塞进范围却不写非目标，新增的 <code>refund_order</code> 没有审批也不幂等，再把步数改到 12，预算随即爆掉，盲测集还不够且与开发集重叠——一次改出六个问题。这里所有数据都是构造的，不对应任何真实公司；<code>pass_threshold</code> 与样本阈值也是可配置的经验值，不应被当作标准答案。</p><p>有三类问题 linter 查不出来，必须由人评审：目标本身是否值得做、<code>done_when</code> 是否真的能代表用户满意、风险登记是否遗漏了业务特有的滥用路径。工具 linter 只能证明“文档没有明显的自相矛盾”，不能证明“系统会做对”。</p><h2 id="失效反例-一份-看着完整-的文档如何让上线返工" tabindex="-1">失效反例：一份“看着完整”的文档如何让上线返工 <a class="header-anchor" href="#失效反例-一份-看着完整-的文档如何让上线返工" aria-label="Permalink to &quot;失效反例：一份“看着完整”的文档如何让上线返工&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：审批写在提示词里，重试却没有契约</div><ul><li><strong>现象</strong>：某团队（构造案例）设计文档写了目标、用户、工具与评测，评审一次通过。上线两周后出现两次重复创建回调、一次读取他人工单、以及单任务耗时 4 分钟仍未停止；客服对“自动退款”产生误解。</li><li><strong>根因</strong>：\`data_scope\` 只写在提示词里，工具端未按调用者重新校验；“写工具需确认”没有审批令牌，模型仍可直接调用；\`create_callback\` 未要求幂等键，\`timeout\` 被模型当成“业务失败”不断重试；评测盲测只有 20 条且与开发集同源，未覆盖跨账号读取。</li><li><strong>验证</strong>：把这份文档喂给上面的 linter，立刻报出 6 项错误；抽查 trace 发现同一工单出现两次 \`create_callback\`；权限复现显示工单 A 的客服账号能读到工单 B 的订单备注；盲测题去重后与开发集重合 7 条。</li><li><strong>对策</strong>：工具侧按调用者身份校验；写工具加 \`before_execution\` 审批令牌与幂等键；把 \`abstain_when\` 与 \`non_goals\` 写回文档；盲测重抽并冻结；预算与步数由运行时强制执行；把 linter 挂到 PR 上，文档不过不允许合并发布配置。</li></ul></div><p>第二个更隐蔽的反例是“文档与实现脱节”。文档 v0.3 写的是 3 个工具、8 步上限、60 条盲测；代码 v0.5 已经加了 <code>send_sms</code> 与 <code>retry_forever</code>，文档却没人更新。评审者按旧文档签字，值班按旧文档理解权限，事故复盘时无法判断当时允许做什么。把设计文档放进版本库、与工具 schema 同源生成、在发布单上要求填写“本次文档版本与差异”，比单独维护一份漂亮的 Word 文档可靠得多。</p><h2 id="评审流程与检查清单" tabindex="-1">评审流程与检查清单 <a class="header-anchor" href="#评审流程与检查清单" aria-label="Permalink to &quot;评审流程与检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先读问题与非目标</strong>：确认目标有基线、有可观察指标；非目标是否覆盖了最危险的动作，例如退款、删除、外发与改权限。</li><li><strong>逐项过工具表</strong>：每个写/外部/执行工具都要有审批时机、幂等键、限额、错误码与审计字段；确认工具侧按调用者身份重新授权。</li><li><strong>算一遍预算</strong>：用文档里的公式手算最坏 token、工具调用与墙钟；确认超限行为是停止并转人工，而不是静默继续。</li><li><strong>检查停止条件</strong>：确认 \`final_answer\`、\`need_human\`、\`budget_exhausted\`、连续错误与重复动作检查都由运行时执行。</li><li><strong>核对评测口径</strong>：开发集与盲测集是否独立、样本量是否足够、硬失败是否单列、阈值与 owner 是否在看分前固定。</li><li><strong>走一遍失败路径</strong>：工具超时、返回脏数据、审批被拒、人工未响应、模型要求越权——分别会发生什么，谁接管。</li><li><strong>确认发布与停用</strong>：影子/灰度阶段、回滚触发、kill switch 责任人；演练是否在最近 90 天内做过。</li><li><strong>把版本钉死</strong>：文档版本对应代码分支与评测集版本；评审意见与未决风险要写回文档，而不是留在聊天记录里。</li></ol><p>并不是所有 Agent 都需要一份长文档。个人使用的一次性脚本、只读且不接触真实用户的探索，可以只写一页纸的“目标—输入—工具—停止条件”。但一旦面向真实用户、调用写工具、处理个人信息或产生对外通信，设计文档就是最低成本的风险控制：它把“以后再说”的地方提前暴露。评审会最后只需回答四个问题：目标可观察吗？工具最坏能做什么？失败谁接管？证据在哪里？这四个问题答不上来，功能做得再快也只是把风险往后推。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[B]</strong> Google（Malte Ubl）,“Design Docs at Google”, 2020。用于设计文档的写作动机与评审文化；该文面向一般软件设计，本文将其扩展到 Agent 的工具、权限与评测约束。</li><li><strong>[B]</strong> Anthropic, “Building effective agents”, 2024-12。用于“从简单方案开始、明确工具与停止条件、在需要时引入人工”的工程建议。</li><li><strong>[B]</strong> OpenAI, “A practical guide to building agents”, 2025。用于对照护栏、人工介入与上线试点的常见组合。</li><li><strong>[B]</strong> Anthropic, “Effective context engineering for AI agents”, 2025-09。用于区分上下文、会话状态与长期状态的设计视角。</li><li><strong>[A]</strong> NIST, <em>Artificial Intelligence Risk Management Framework (AI RMF 1.0)</em>, NIST AI 100-1, 2023-01。用于“目标—风险—监测—责任”的治理结构；本文未逐条引用其条款。</li><li><strong>[C]</strong> Mitchell, M. et al. (2019). “Model Cards for Model Reporting.” <em>Proceedings of FAT*</em>。用于“预期用途、局限、评测结果”应随系统一并记录的思路。</li><li><strong>[C]</strong> Gebru, T. et al. (2021). “Datasheets for Datasets.” <em>Communications of the ACM</em>, 64(12)。用于数据集来源、用途与限制的文档化；本文将其映射到评测集字段。</li><li><strong>[D]</strong> 本文的十一块模板、检查器规则与“售后工单分诊 Agent”示例均为作者整理的工程实践与构造案例，不是行业标准、认证或真实产品数据。</li></ul><p>边界说明：截至 2026-12，以上来源的内容与版本请以官方文档为准。本文不涉及具体厂商的价格、模型名称或性能基准；预算公式中的单价应来自实际采购合同与内部成本口径。设计文档不是法律文件，涉及个人信息处理、跨境传输或行业监管义务时，需由法务与合规团队按其最新要求另行评审。模板也不强制所有团队采用同一格式：若组织已有 Architecture Decision Record（ADR）或 System Card 流程，可把十一块字段映射进去，避免并行维护多套文档。</p>`,46)])])}const _=o(n,[["render",r]]);export{c as __pageData,_ as default};
