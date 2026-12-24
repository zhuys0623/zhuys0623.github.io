import{_ as o,o as e,c as d,a6 as r}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"工具设计：Schema、粒度、错误与幂等","description":"工具不是把内部函数暴露给模型：从命名与粒度、JSON Schema 与运行时校验、可行动错误、幂等键、结果预算与分页，到读写分级、确认闸门、审计与版本管理，给出一套可落地的工具契约与可运行示例。","frontmatter":{"title":"工具设计：Schema、粒度、错误与幂等","description":"工具不是把内部函数暴露给模型：从命名与粒度、JSON Schema 与运行时校验、可行动错误、幂等键、结果预算与分页，到读写分级、确认闸门、审计与版本管理，给出一套可落地的工具契约与可运行示例。","outline":[2,3]},"headers":[],"relativePath":"agent/03-agent-runtime/02-tool-design.md","filePath":"agent/03-agent-runtime/02-tool-design.md","lastUpdated":1798074850000}'),u={name:"agent/03-agent-runtime/02-tool-design.md"};function n(q,t,s,a,c,i){return e(),d("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">Agent · 03 Agent 运行时与编排 · 工具设计</div><h1>工具设计：Schema、粒度、错误与幂等</h1><p class="doc-lead"> 给 Agent 接工具时，最容易犯的错是“把内部函数原样暴露出去”：一个 <code>manage_order(action, payload)</code> 包打天下，参数靠自然语言猜，失败只回一句“系统错误”，写接口超时后模型自动重试。演示时能调通，真实流量下，选错工具、传错单位、重复退款、翻页翻到同一页、错误消息泄漏表结构，都会冒出来。工具不是给同事看的 API，而是同时给模型、运行时与审计者看的契约。本页从粒度、Schema、错误、幂等、结果预算、权限确认与版本管理七个方面拆解这份契约，并给出可离线复算的字段定义与幂等实现。读完你应该能判断工具设计的好坏，并改到模型更难用错、系统更容易兜底。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-RUN-02</span><span class="chip">维度：03 · Agent 运行时与编排</span><span class="chip tone-brand">对象：工具契约 / 执行器</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-23</span></div></header><h2 id="一、工程现场-一个-万能工具-如何让模型频频用错" tabindex="-1">一、工程现场：一个“万能工具”如何让模型频频用错 <a class="header-anchor" href="#一、工程现场-一个-万能工具-如何让模型频频用错" aria-label="Permalink to &quot;一、工程现场：一个“万能工具”如何让模型频频用错&quot;">​</a></h2><p>先看一个售后系统。团队为了“让 Agent 什么都能做”，把订单服务包成了一个工具：<code>manage_order(action, payload)</code>。<code>action</code> 是一个字符串，取值包括 <code>query</code>、<code>refund</code>、<code>update_address</code>、<code>cancel</code>、<code>list</code>；<code>payload</code> 是自由对象，具体字段写在工具描述的几段中文里。演示时，模型查订单、改地址、退款都能跑通；上线后，监控里出现一串让人头疼的工单：</p><ul><li>模型把 <code>action</code> 写成 <code>get</code>、<code>query_order</code> 或 <code>refund</code> 的大小写变体，约三成调用在参数校验前就失败；错误消息只有 <code>invalid action</code>，模型换一种拼写继续试。</li><li>有用户只问“订单到哪了”，模型却传了 <code>action=update_address</code>，因为“改地址”和“查物流”在描述里挨得很近，且 <code>payload</code> 没有必填约束。</li><li>模型把 129 元写成 <code>129</code>（本意是元），后端按分处理，退了 1.29 元；另一种情况是传 <code>129.00</code> 浮点数，被严格校验拒绝后，模型又换成字符串 <code>&quot;129.00&quot;</code>。</li><li>一次退款接口超时，执行器按“网络抖动”重试了三次，后续又因为模型再次请求而重试，最终三笔退款到账；<code>payload</code> 里没有幂等键。</li><li>查询订单返回 200 条记录、每条约 120 token，一次调用就把上下文从 4,000 token 推到 28,000 token，后续每一步都在重发这坨数据，延迟和成本一起失控。</li><li>翻页参数 <code>page</code> 在 <code>payload</code> 里被静默忽略，模型连续拿到五页完全相同的前 50 条记录，报告里少统计了第 87 条的重复扣款。</li></ul><p>这些问题的共同点是：<strong>工具契约没有为“模型会犯错、网络会重试、上下文有限、审计要可追溯”这四个前提设计。</strong> 面向开发者的 API 可以要求调用方读文档、按契约传参、自己处理重试；面向 Agent 的工具必须假设调用方是一个“会推理但会犯错、没有持久记忆、依赖上下文、按概率选下一个 token”的策略器，以及一个必须对副作用负责的运行时。</p><p>因此，工具设计要同时满足四个视角，缺一不可：</p><ul><li><strong>模型可读</strong>：名字、描述、参数边界清楚，模型在有限上下文里能选对工具、填对参数；结果以“下一步能用的信息”形式返回。</li><li><strong>运行时可治理</strong>：独立校验、权限最小化、读写分级、确认阈值、预算与超时、幂等与重试语义都由代码强制，而不是靠提示词请求模型配合。</li><li><strong>审计可追溯</strong>：谁在什么运行、哪一步、以什么权限、对哪条数据、用什么版本、结果如何，都要能记录与回放。</li><li><strong>可评测</strong>：工具选择准确率、参数合法率、错误恢复率、结果有效率、重复副作用次数能被单独度量；若工具来自第三方 MCP 服务，还要能锁定版本并审查其描述与权限。</li></ul><p>一句话：<strong>工具是给 Agent 的微型产品界面，也是运行时强制执行的安全边界。</strong> 下文按“粒度 → Schema → 错误 → 幂等 → 结果 → 权限与版本”的顺序展开；主循环中工具调用处于哪个状态、与预算如何配合，见<a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环：感知、决策、行动、反馈</a>。</p><h2 id="二、粒度-一个工具应该对应多大的事" tabindex="-1">二、粒度：一个工具应该对应多大的事 <a class="header-anchor" href="#二、粒度-一个工具应该对应多大的事" aria-label="Permalink to &quot;二、粒度：一个工具应该对应多大的事&quot;">​</a></h2><p>粒度是工具设计的第一个、也最难的取舍。太粗，一个工具承担多种意图，模型要在参数里编码“它想干什么”，描述变长、分支变多、权限无法细分；太细，模型要串起一长串调用才能完成一件用户能理解的事，步数、延迟、上下文与出错概率都随之上升。合适的粒度通常落在“<strong>一个用户可理解的动作或一个完整的只读视图</strong>”上：写工具对应一个有明确业务含义的动作，读工具对应一次足以支撑下一步决策的信息获取。</p><p>以售后场景为例，对比三种粒度的实际后果。</p><div class="table-wrap"><table class="data"><caption>表 1 · 工具粒度：过粗、合适与过细的对比</caption><thead><tr><th>粒度</th><th>典型形态</th><th>模型侧代价</th><th>运行时代价</th><th>更合适的改法</th></tr></thead><tbody><tr><td>过粗</td><td><code>manage_order(action, payload)</code>；一个工具覆盖查询、改地址、退款、取消</td><td>要从描述里选 action、猜 payload 结构；参数错误率升高；容易误触发写操作</td><td>无法按 action 做独立权限、确认阈值与幂等；审计只能记一个大工具名；错误定位困难</td><td>按动作拆成 <code>get_order</code>、<code>refund_order</code>、<code>update_shipping_address</code>；只读查询与写操作物理分离</td></tr><tr><td>合适</td><td><code>get_order(order_id)</code>、<code>refund_order(order_id, amount_cents, reason)</code>、<code>list_orders(cursor, limit, status)</code></td><td>名字即意图；参数少而明确；描述能写清“何时用、何时不用”</td><td>每个工具可独立授权、设确认阈值、幂等与超时；审计粒度与业务动作对齐</td><td>保留动作级工具；把领域“固定前置检查”做成只读的 <code>preview_refund</code></td></tr><tr><td>过细</td><td><code>get_order_id</code>、<code>get_order_status</code>、<code>get_order_items</code>、<code>get_order_payment</code> 串行调用才能看全一单</td><td>步数与上下文膨胀；模型漏调某个子工具；错误恢复链路变长</td><td>每步都要预算与鉴权；超时与重试面成倍增加；调用日志噪声大</td><td>合并为一次返回“决策所需最小视图”的 <code>get_order</code>；大块明细通过引用按需获取</td></tr></tbody></table></div><p>几个可操作的判断规则：</p><p><strong>第一，按“是否需要分别授权与确认”划边界。</strong> 读订单与退款是两类风险，不能共用一个工具；给订单加备注与删除订单也不能。只要两个操作在权限、确认阈值、幂等语义、审计要求上不同，就应该拆成不同工具，即使它们底层的 handler 共用同一段代码。</p><p><strong>第二，按“模型是否需要看见中间状态”决定拆分。</strong> 如果模型必须在两步之间根据结果决定是否继续，就保留两步（例如先 <code>get_order</code> 确认可退余额，再根据用户确认决定是否 <code>refund_order</code>）；如果两步之间没有任何分支，且调用方总是固定顺序执行，就让工具在一次调用里完成，或干脆交给工作流代码，不要让模型为了走流程而多调两次。固定路径用工作流通常比 Agent 循环更稳、更便宜，这与<a href="/agent/01-foundations/03-architecture-patterns.html">Agent 架构模式</a>中的判断一致。</p><p><strong>第三，让读工具返回“决策所需的最小视图”。</strong> 模型查订单不是为了看数据库全表，而是为了判断能否退款、退多少、物流到哪。<code>get_order</code> 可以返回状态、实付、已退、可退余额、最近物流节点与数据更新时间；订单项明细、长备注、附件则落到引用里。一次返回太多，会挤占后续步骤的上下文；一次返回太少，模型会连续追问或误判。</p><p><strong>第四，写工具只做一件事，并把“预检”与“执行”分开。</strong> 退款前常需要按政策计算可退金额、检查是否超过时限、确认用户身份；这些只读判断可以放进 <code>preview_refund</code> 或 <code>get_refund_eligibility</code>，让模型先看清楚，再决定是否向用户确认；真正的 <code>refund_order</code> 只负责执行并返回回执。执行工具的候选集合要小，预检工具可以稍宽，但不能有副作用。</p><p><strong>第五，控制单 Agent 的工具数量。</strong> 每个工具的描述与 schema 都要占上下文，工具越多，选择越容易混淆；经验上把单个 Agent 暴露的工具限制在一个职责范围内的十几到二十个，超出时按角色拆分或引入工具检索/路由，而不是把所有内部接口一次性挂上去。这是工程经验而非硬性规范，具体阈值应通过工具选择评测确定。</p><p>工具的名字也要参与粒度设计。推荐“动词加名词”的稳定命名：<code>get_order</code>、<code>list_orders</code>、<code>refund_order</code>、<code>update_shipping_address</code>。避免 <code>process_order</code>、<code>handle_refund</code>、<code>order_tool</code> 这类语义模糊的名字；一个工具名如果说不清“会不会改数据”，模型与审计者都会困惑。若工具来自 MCP 服务或多个来源，还应加命名空间（例如服务前缀），并在描述里保留来源信息，防止同名工具冲突。</p><h2 id="三、schema-与运行时校验-让正确调用成为阻力最小的路径" tabindex="-1">三、Schema 与运行时校验：让正确调用成为阻力最小的路径 <a class="header-anchor" href="#三、schema-与运行时校验-让正确调用成为阻力最小的路径" aria-label="Permalink to &quot;三、Schema 与运行时校验：让正确调用成为阻力最小的路径&quot;">​</a></h2><p>Schema 的职责不只是“让模型输出 JSON”，更是把业务约束写进接口，让模型在生成参数时就能看到边界，让运行时在调用前可以独立检查。好的工具 schema 有两个读者：模型和校验器。下面是一个售后工具集的核心部分（示意，字段名采用通用 JSON Schema 表达，不同厂商的封装字段与严格模式支持范围以官方文档为准）。</p><pre><code>{
  &quot;tools&quot;: [
    {
      &quot;name&quot;: &quot;get_order&quot;,
      &quot;description&quot;: &quot;按订单号读取订单摘要：状态、实付金额、已退金额、可退余额、最近物流节点。只读；不修改任何数据。用户给出订单号，或需要确认订单状态时使用。不要用它查询政策或发起退款。返回字段缺失时表示上游未提供，不要猜测。&quot;,
      &quot;input_schema&quot;: {
        &quot;type&quot;: &quot;object&quot;,
        &quot;additionalProperties&quot;: false,
        &quot;required&quot;: [&quot;order_id&quot;],
        &quot;properties&quot;: {
          &quot;order_id&quot;: {
            &quot;type&quot;: &quot;string&quot;,
            &quot;pattern&quot;: &quot;^[A-Z]-[0-9]{4}$&quot;,
            &quot;description&quot;: &quot;订单号，例如 A-1042；必须来自用户输入或上一次工具结果&quot;
          }
        }
      }
    },
    {
      &quot;name&quot;: &quot;refund_order&quot;,
      &quot;description&quot;: &quot;为已支付订单发起退款（写操作，会真实扣减商家余额）。仅在用户明确要求退款、且已用 get_order 确认订单可退时使用；本工具不查询状态、不修改地址。金额单位为分，必须为正整数且不超过可退余额；超限时不要自行拆单，先向用户确认。同一退款意图的超时重试会由运行时自动复用幂等键；新的一笔退款必须使用新的幂等键。&quot;,
      &quot;input_schema&quot;: {
        &quot;type&quot;: &quot;object&quot;,
        &quot;additionalProperties&quot;: false,
        &quot;required&quot;: [&quot;order_id&quot;, &quot;amount_cents&quot;, &quot;reason&quot;],
        &quot;properties&quot;: {
          &quot;order_id&quot;: {
            &quot;type&quot;: &quot;string&quot;,
            &quot;pattern&quot;: &quot;^[A-Z]-[0-9]{4}$&quot;,
            &quot;description&quot;: &quot;订单号，例如 A-1042&quot;
          },
          &quot;amount_cents&quot;: {
            &quot;type&quot;: &quot;integer&quot;,
            &quot;minimum&quot;: 1,
            &quot;description&quot;: &quot;退款金额，单位：分；129.00 元写 12900，不要传小数或字符串&quot;
          },
          &quot;reason&quot;: {
            &quot;type&quot;: &quot;string&quot;,
            &quot;enum&quot;: [&quot;damaged&quot;, &quot;not_received&quot;, &quot;wrong_item&quot;, &quot;other&quot;],
            &quot;description&quot;: &quot;退款原因。枚举之外的值会被拒绝；选 other 时在 note 中补充说明&quot;
          },
          &quot;note&quot;: {
            &quot;type&quot;: &quot;string&quot;,
            &quot;maxLength&quot;: 200,
            &quot;description&quot;: &quot;可选补充说明，仅用于审计，不会改变退款规则&quot;
          }
        }
      }
    }
  ]
}</code></pre><p>这份 schema 有几个值得展开的设计选择。</p><p><strong>描述写“何时用、何时不用、返回什么、有什么副作用”，而不只是复述名字。</strong> <code>refund_order</code> 的描述明确写了：仅在用户明确要求退款且已确认可退时使用；不查状态；单位是分；超限不要自行拆单；新退款用新幂等键。这样一来，模型在“用户只问物流”时没有理由选它；在金额超限时也知道应该先确认而不是硬拆。<code>get_order</code> 的描述则明确“只读、不修改数据”，并说明缺失字段不要猜，减少模型编造。</p><p><strong>让单位与类型没有歧义。</strong> 金额用整数分，字段名 <code>amount_cents</code> 自解释，描述里再写“129.00 元写 12900”；时间用 ISO 8601 字符串并说明时区；ID 用字符串并给格式；枚举值给出全部候选并允许一个 <code>other</code> 加备注。常见参数类型的坑与处理方式见表 2。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常见参数类型的设计陷阱与约束方式</caption><thead><tr><th>参数类型</th><th>常见错误</th><th>Schema 与描述建议</th><th>运行时校验</th></tr></thead><tbody><tr><td>金额</td><td>元与分混用；传浮点数或字符串；负数与零</td><td>整数分，字段名带 <code>_cents</code>；<code>minimum</code>、<code>maximum</code>；描述给换算例子</td><td>拒绝非整数、零与负数；检查是否超过可退余额；禁止浮点四舍五入“帮模型修”</td></tr><tr><td>订单 / 用户 ID</td><td>编造不存在的 ID；把姓名当 ID；大小写与空格不一致</td><td>字符串 + <code>pattern</code> + 示例；说明来源只能是用户输入或上一次工具结果</td><td>格式校验后查库；拒绝大小写猜测；不存在时返回 <code>NOT_FOUND</code> 与是否可搜索的提示</td></tr><tr><td>枚举</td><td>同义值（<code>damaged</code> 与 <code>broken</code> 混用）；模型自造新值</td><td><code>enum</code> 列全；给 <code>other</code> 兜底；描述里说明每个值的含义</td><td>严格匹配枚举；返回允许值列表；不要把未知值映射到默认值</td></tr><tr><td>时间与日期</td><td>缺时区；用“昨天”“上周”这类相对词；格式混杂</td><td>ISO 8601 带时区；相对时间由运行时换算后再传</td><td>按租户时区解析并规范化；拒绝无法解析的值；结果里同时给 ISO 时间与人类可读时间</td></tr><tr><td>分页</td><td>用 <code>page</code> 与 <code>offset</code> 混用；模型自算偏移；无上限</td><td>统一用不透明 <code>cursor</code> 与 <code>limit</code>；说明上限与默认值</td><td>服务端钳制 limit；拒绝未知参数；校验游标完整性；稳定排序</td></tr><tr><td>自由文本</td><td>超长备注、夹带指令、把用户隐私写进审计</td><td>限制 <code>maxLength</code>；说明仅用于审计/展示，不改变规则</td><td>长度截断或拒绝；脱敏；绝不将文本拼接进 SQL、命令或系统提示</td></tr><tr><td>布尔与模式开关</td><td>用 <code>force</code>、<code>skip_check</code> 绕过业务规则；模型误置 true</td><td>尽量避免会改变安全语义的布尔参数；把危险变体拆成独立工具</td><td>禁止模型控制安全开关；确认与规则由运行时策略决定</td></tr><tr><td>租户 / 主体</td><td>由模型传 <code>tenant_id</code>、<code>user_id</code>、<code>role</code> 导致越权</td><td>不放进模型可见参数；由运行时会话上下文注入</td><td>从认证上下文取主体与租户；数据查询强制带租户过滤；参数中出现也忽略或拒绝</td></tr></tbody></table></div><p><strong>不要用 schema 代替运行时校验。</strong> 一方面，模型可能输出不完全符合 schema 的参数（尤其在没有严格模式、或经过提示注入、或使用不同模型时）；另一方面，schema 只能约束形状，不能约束业务事实，例如“订单是否存在”“可退余额是否足够”“调用者是否有权退这笔款”。落地时的校验顺序建议是：工具白名单 → JSON 结构校验 → 字段类型/枚举/范围 → 规范化（去空白、统一大小写、时区换算）→ 业务前置条件 → 授权检查 → 幂等检查 → 执行。任何一步失败都返回结构化错误，而不是把异常抛给循环。</p><p><strong>严格模式只是减负，不是安全边界。</strong> 一些厂商为工具参数提供严格模式或结构化输出约束，可以降低参数格式错误；但不同厂商对可选字段、默认值、嵌套对象和枚举的支持不同，且严格模式不校验业务事实。实现上应把严格模式当作提升成功率的手段，保留独立的服务端校验；同时对“对象内所有字段是否必须 required”“可选字段是否可用 null”这类差异，以所用厂商的官方文档为准，并在评测集中专门覆盖。</p><p><strong>谨慎对待没有 schema 的“万能参数”。</strong> 有些工具接受 <code>args: object</code> 或 <code>payload: string</code> 让模型自由填 JSON。这让错误后移到 handler 内部，运行时无法在调用前拦截，也不利于模型理解。若确实需要透传，至少给出明确的子 schema、限制大小，并在执行器里二次校验；不要让一个 <code>string</code> 参数承载整个业务对象。</p><p><strong>第三方工具的描述同样不可全信。</strong> 接入 MCP 服务或外部工具时，工具描述、参数说明与返回内容都可能包含诱导性文本；运行时应对工具来源做白名单与版本锁定，对描述变更走审查，对返回内容标注不可信来源。工具描述投毒、工具影子与混淆代理属于 Agent 安全的一部分，详见<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">Agent 安全：提示注入、权限与数据外泄</a>。</p><h2 id="四、错误设计-把异常翻译成模型能行动的下一步" tabindex="-1">四、错误设计：把异常翻译成模型能行动的下一步 <a class="header-anchor" href="#四、错误设计-把异常翻译成模型能行动的下一步" aria-label="Permalink to &quot;四、错误设计：把异常翻译成模型能行动的下一步&quot;">​</a></h2><p>错误处理是工具设计里投入产出比最高、却最容易被忽略的部分。对模型来说，工具返回的错误就是下一步决策的主要输入；一份只写“系统错误”或抛出一整段堆栈的响应，会让模型在“重试”“放弃”“编一个答案”之间随机选择。对运行时来说，错误是判断是否重试、是否熔断、是否升级人工的依据。对人来说，错误是事后审计与修复的线索。好的错误响应同时服务这三个读者。</p><p>建议的错误信封包含：稳定的机器可读错误码、简短的人类可读说明、是否可重试的布尔值、可行动的修复提示、必要的结构化细节（如超限余额）、以及用于关联服务端日志的 <code>request_id</code>。不要包含堆栈、SQL、文件路径、内部 URL、密钥或他人数据。下面的对比说明了同一类失败在“反例”与“正例”下的差别。</p><pre><code>[
  {
    &quot;label&quot;: &quot;反例：无错误码、无修复提示，还泄漏内部实现&quot;,
    &quot;error&quot;: {
      &quot;message&quot;: &quot;Error 500: duplicate key value violates unique constraint \\&quot;refunds_order_id_key\\&quot; at line 87 of refund_service.py&quot;
    },
    &quot;问题&quot;: [&quot;模型不知道这是永久错误还是瞬时错误&quot;, &quot;没有告诉模型下一步能做什么&quot;, &quot;泄漏表结构、文件名与实现细节，可能被用于进一步探测&quot;]
  },
  {
    &quot;label&quot;: &quot;正例：稳定错误码 + 可行动提示 + 可关联的 request_id&quot;,
    &quot;error&quot;: {
      &quot;code&quot;: &quot;AMOUNT_EXCEEDS_REFUNDABLE&quot;,
      &quot;message&quot;: &quot;退款金额超过当前可退余额&quot;,
      &quot;retryable&quot;: false,
      &quot;hint&quot;: &quot;把 amount_cents 调整到不超过 13000，或先向用户确认改为部分退款&quot;,
      &quot;details&quot;: {&quot;remaining_cents&quot;: 13000, &quot;requested_cents&quot;: 20000},
      &quot;request_id&quot;: &quot;req-3f9a2c1d&quot;
    },
    &quot;说明&quot;: &quot;code 供运行时分类统计；retryable 决定能否重试；hint 给模型下一步；details 只放安全且有帮助的数值；完整堆栈与内部标识只进服务端日志，用 request_id 关联。&quot;
  }
]</code></pre><p>错误码应当<strong>少而稳定</strong>，让模型通过几次交互就能学会模式，也让监控可以按码聚合。表 3 给出一套常见的分类与对应的模型引导方式，可按业务裁剪，但建议保持“可重试、需改参数、需转人工、需等待”这四类语义。</p><div class="table-wrap"><table class="data"><caption>表 3 · 常见工具错误分类、重试语义与模型引导</caption><thead><tr><th>错误码示例</th><th>含义</th><th>retryable</th><th>模型下一步 / 运行时处理</th><th>计入连续错误？</th></tr></thead><tbody><tr><td><code>INVALID_ARGUMENTS</code></td><td>缺必填、类型错、枚举非法、格式不符</td><td>否</td><td><code>hint</code> 指明字段与合法值，模型改参数；同一错误重复出现时终止或转人工</td><td>是（重复计）</td></tr><tr><td><code>NOT_FOUND</code></td><td>订单、用户或资源不存在</td><td>否</td><td>提示先调用查询工具核对；不要编造 ID 重试</td><td>是</td></tr><tr><td><code>PERMISSION_DENIED</code></td><td>无权限、超出角色范围、跨租户访问</td><td>否</td><td>不要重试；提示可申请权限或转人工；记录审计事件</td><td>是</td></tr><tr><td><code>PRECONDITION_FAILED</code></td><td>状态不满足：已取消、已全额退款、已发货不可改址</td><td>否</td><td>返回当前状态与可选动作；模型重新查询后决定，不要原样重试</td><td>是</td></tr><tr><td><code>AMOUNT_EXCEEDS_REFUNDABLE</code></td><td>金额超过可退余额</td><td>否</td><td><code>details</code> 给剩余可退金额；模型向用户确认部分退款或调整金额</td><td>是</td></tr><tr><td><code>IDEMPOTENCY_KEY_REUSED</code></td><td>同一幂等键对应不同请求参数</td><td>否</td><td>提示重试复用原参数；新退款生成新键。属于调用方实现错误，回灌后仍失败则终止</td><td>是</td></tr><tr><td><code>RATE_LIMITED</code></td><td>触发限流、配额</td><td>是（受预算约束）</td><td>按响应头或退避策略等待后由执行器重试；对模型只呈现最终结果或“暂时不可用”</td><td>否（由执行器处理）</td></tr><tr><td><code>TIMEOUT</code> / <code>UPSTREAM_UNAVAILABLE</code></td><td>读调用超时或上游 5xx</td><td>读：是；写：先查证</td><td>读可退避重试；写超时进入“结果未知”流程：查回执或幂等重放，见第五节</td><td>最终失败时计</td></tr><tr><td><code>CONFLICT</code></td><td>乐观锁冲突、重复提交、并发修改</td><td>视情况</td><td>返回最新版本或状态；让模型重新读取后再决定，不盲目覆盖</td><td>是</td></tr><tr><td><code>POLICY_BLOCKED</code></td><td>被安全策略、审批或内容规则拦截</td><td>否</td><td>说明被拦截的原因类别与可申请的路径；不暴露内部规则细节以防绕过</td><td>是</td></tr></tbody></table></div><p>几条容易踩的坑：</p><p><strong>错误要“说人话”但不要“教模型绕过规则”。</strong> <code>hint</code> 应该是合法路径，例如“把金额调整到不超过 13000，或向用户确认部分退款”，而不是“可以传 force=true 跳过检查”。对于策略拒绝，可以给原因类别与申诉渠道，但不要把内部阈值、规则文本、风控特征全部回灌，以免被提示注入或反复试探。</p><p><strong>部分成功必须显式返回。</strong> 批量操作如果 3 条成功、1 条失败，应该返回逐条结果与整体状态，而不是一个笼统的失败或成功。模型需要知道哪些已经生效，才能决定重试哪些、如何向用户解释；运行时也要知道副作用范围。批量写工具应要求每条带幂等键或条目 ID。</p><p><strong>错误消息是潜在的注入面。</strong> 如果错误消息直接回显用户输入、网页文本或上游返回，攻击者可能把指令塞进 <code>message</code> 或 <code>hint</code>，诱导模型下一步做危险动作。处理方式是：错误消息由服务端模板生成，回显字段时限制长度与字符集，明确“错误文本只是数据”；模型不应把工具返回的任何文本当系统指令。主循环与验收流程也应对错误消息做同样的不可信处理。</p><p><strong>同一类错误在客户端与执行器之间要保持一致。</strong> 例如“金额超限”在预检工具里也应返回相同的错误码与字段含义，模型才能把预检结论与执行结果对上。错误码一旦公开发布，就当作工具契约的一部分做版本管理，不要随实现重构随意改名。</p><h2 id="五、幂等-让重试从-赌运气-变成安全操作" tabindex="-1">五、幂等：让重试从“赌运气”变成安全操作 <a class="header-anchor" href="#五、幂等-让重试从-赌运气-变成安全操作" aria-label="Permalink to &quot;五、幂等：让重试从“赌运气”变成安全操作&quot;">​</a></h2><p>分布式系统里，“至少一次”投递与重试是常态：模型可能重复发起同一个调用，执行器可能在超时后重试，网关可能重放请求，用户可能连点两次。对读操作，重复通常无害；对写操作，重复就是重复扣款、重复发券、重复发消息。<strong>幂等</strong>是指同一个逻辑操作被应用多次，效果与一次相同。实现幂等的关键不是“让模型不要重试”，而是给每次写操作一个稳定的身份，并让服务端按这个身份去重。</p><p>先区分三个容易混淆的概念：</p><ul><li><strong>重试同一请求</strong>：网络层或执行器在未收到响应时再次发送。需要保证服务端能识别这是同一请求，不能只靠“参数看起来一样”。</li><li><strong>同一逻辑意图</strong>：用户说“退我 129 元”，模型可能在两次决策里分别发起；它们应被视为同一意图，复用同一个幂等键，直到得到明确结果。</li><li><strong>新的业务意图</strong>：用户随后又说“再退剩下的 130 元”；即使两次参数中的订单号相同，也是新的一笔，必须使用新的幂等键。正因如此，幂等键不能简单等于“参数哈希”，否则合法的多笔相同金额退款会被误去重。</li></ul><p>工程上比较稳妥的做法是<strong>由运行时拥有幂等键</strong>：在执行一个被批准的逻辑动作时生成键（例如 <code>run_id + plan_item_id + action_seq</code> 的哈希，或随机 UUID），把它与动作参数哈希一起持久化；该动作的所有重试都复用这个键。模型可以看不到这个键，或在工具参数里看到只读回显；即使模型在重试时“想生成一个新键”，运行时也应覆盖为原键。对于需要人工审批的动作，幂等键应包含审批记录或与审批哈希绑定，审批通过后的执行与重试共用同一键。</p><p>服务端需要维护幂等账本，至少记录：幂等键、请求指纹（规范化后的参数哈希）、状态（进行中 / 成功 / 失败）、结果响应、创建与过期时间。典型处理流程是：若键不存在，原子写入“进行中”，执行操作，成功后写入结果并返回；若键已存在且指纹相同、状态为成功，直接返回原响应并标注 <code>replayed: true</code>；若指纹不同，返回 <code>IDEMPOTENCY_KEY_REUSED</code>，不执行任何操作；若状态为“进行中”，说明另一个请求正在处理，应等待或返回可重试的进行中提示，而不是并行执行；若上次失败且确定未产生副作用，可在同一键下重试。并发请求要通过数据库唯一约束或原子条件写来串行化，不能“先查后写”留出竞态窗口。</p><p>下面的完整示例实现了一个内存版退款服务与执行器，演示了同键重放、同键改参冲突、超限提示、缺参校验：它不是生产实现，但完整跑通了幂等账本的核心路径。为了便于观察幂等键的流转，示例把 <code>idempotency_key</code> 作为显式参数传给 <code>refund_order</code>；上方 schema 因此没有把它列为模型必填。生产实现更建议由运行时依据已批准动作生成并注入幂等键，模型只接触业务参数，避免重试时被换键。</p><pre><code># tool_demo.py —— 幂等写工具 + 可行动错误；仅用标准库
from __future__ import annotations
import hashlib
import json
import uuid
class ToolError(Exception):
    def __init__(self, code: str, message: str, *, retryable: bool = False,
                 hint: str = &quot;&quot;, details: dict | None = None):
        super().__init__(message)
        self.code, self.message, self.retryable = code, message, retryable
        self.hint, self.details = hint, details or {}
    def envelope(self, request_id: str) -&gt; dict:
        return {&quot;ok&quot;: False, &quot;error&quot;: {
            &quot;code&quot;: self.code, &quot;message&quot;: self.message, &quot;retryable&quot;: self.retryable,
            &quot;hint&quot;: self.hint, &quot;details&quot;: self.details}, &quot;request_id&quot;: request_id}
REASONS = {&quot;damaged&quot;, &quot;not_received&quot;, &quot;wrong_item&quot;, &quot;other&quot;}
class RefundService:
    &quot;&quot;&quot;内存版退款服务；生产要换成带唯一约束和事务的数据库。&quot;&quot;&quot;
    def __init__(self) -&gt; None:
        self.orders = {&quot;A-1042&quot;: {&quot;paid_cents&quot;: 25900, &quot;refunded_cents&quot;: 0, &quot;status&quot;: &quot;paid&quot;}}
        self.refunds: list[dict] = []
        self.idempotency: dict[str, dict] = {}
    def refund_order(self, order_id: str, amount_cents: int, reason: str, idempotency_key: str) -&gt; dict:
        # 1) 参数校验：模型/网络都可能传错，工具自己必须再查一遍
        order = self.orders.get(order_id)
        if order is None:
            raise ToolError(&quot;ORDER_NOT_FOUND&quot;, f&quot;订单 {order_id} 不存在&quot;, hint=&quot;先调用 get_order 核对订单号&quot;)
        if reason not in REASONS:
            raise ToolError(&quot;INVALID_ARGUMENTS&quot;, f&quot;reason 不在允许值内：{reason}&quot;,
                            hint=f&quot;reason 取值为 {sorted(REASONS)}&quot;, details={&quot;field&quot;: &quot;reason&quot;})
        if not isinstance(amount_cents, int) or amount_cents &lt;= 0:
            raise ToolError(&quot;INVALID_ARGUMENTS&quot;, &quot;amount_cents 必须是正整数（单位：分）&quot;,
                            hint=&quot;例如 129.00 元写成 12900&quot;, details={&quot;field&quot;: &quot;amount_cents&quot;})
        # 2) 幂等闸门：同 key 同请求返回缓存；同 key 不同请求直接拒绝
        request_hash = hashlib.sha256(json.dumps(
            {&quot;order_id&quot;: order_id, &quot;amount_cents&quot;: amount_cents, &quot;reason&quot;: reason},
            sort_keys=True, ensure_ascii=False).encode()).hexdigest()[:16]
        record = self.idempotency.get(idempotency_key)
        if record:
            if record[&quot;request_hash&quot;] != request_hash:
                raise ToolError(&quot;IDEMPOTENCY_KEY_REUSED&quot;, &quot;同一个 idempotency_key 被用于不同的退款参数&quot;,
                                hint=&quot;重试请复用原参数；新的一笔退款请生成新的 key&quot;)
            return {**record[&quot;response&quot;], &quot;replayed&quot;: True}
        remaining = order[&quot;paid_cents&quot;] - order[&quot;refunded_cents&quot;]
        if amount_cents &gt; remaining:
            raise ToolError(&quot;AMOUNT_EXCEEDS_REFUNDABLE&quot;, &quot;退款金额超过当前可退余额&quot;, retryable=False,
                            hint=f&quot;把 amount_cents 调到不超过 {remaining}，或改为部分退款&quot;,
                            details={&quot;remaining_cents&quot;: remaining, &quot;requested_cents&quot;: amount_cents})
        # 3) 真正执行：先落幂等记录（in_progress），再改账，再写 succeeded
        self.idempotency[idempotency_key] = {&quot;status&quot;: &quot;in_progress&quot;, &quot;request_hash&quot;: request_hash}
        refund = {&quot;refund_id&quot;: f&quot;R-{len(self.refunds) + 1:03d}&quot;, &quot;order_id&quot;: order_id,
                  &quot;amount_cents&quot;: amount_cents, &quot;reason&quot;: reason, &quot;idempotency_key&quot;: idempotency_key}
        self.refunds.append(refund)
        order[&quot;refunded_cents&quot;] += amount_cents
        order[&quot;status&quot;] = &quot;refunded&quot; if order[&quot;refunded_cents&quot;] == order[&quot;paid_cents&quot;] else &quot;partial_refund&quot;
        response = {&quot;ok&quot;: True, &quot;data&quot;: {&quot;refund&quot;: refund, &quot;order_status&quot;: order[&quot;status&quot;],
                                         &quot;refunded_cents&quot;: order[&quot;refunded_cents&quot;]}}
        self.idempotency[idempotency_key] = {&quot;status&quot;: &quot;succeeded&quot;, &quot;request_hash&quot;: request_hash, &quot;response&quot;: response}
        return response
class ToolRuntime:
    def __init__(self, service: RefundService) -&gt; None:
        self.service = service
    def call(self, name: str, args: dict) -&gt; dict:
        request_id = f&quot;req-{uuid.uuid4().hex[:8]}&quot;
        try:
            if name != &quot;refund_order&quot;:
                raise ToolError(&quot;UNKNOWN_TOOL&quot;, f&quot;未知工具：{name}&quot;, hint=&quot;可用的写工具只有 refund_order&quot;)
            missing = [k for k in (&quot;order_id&quot;, &quot;amount_cents&quot;, &quot;reason&quot;, &quot;idempotency_key&quot;) if k not in args]
            if missing:
                raise ToolError(&quot;INVALID_ARGUMENTS&quot;, f&quot;缺少必填参数：{missing}&quot;,
                                hint=&quot;补齐必填参数后再调用&quot;, details={&quot;missing&quot;: missing})
            data = self.service.refund_order(**args)
            return {&quot;ok&quot;: True, &quot;data&quot;: data, &quot;request_id&quot;: request_id}
        except ToolError as err:
            return err.envelope(request_id)
if __name__ == &quot;__main__&quot;:
    svc = RefundService()
    rt = ToolRuntime(svc)
    calls = [
        (&quot;refund_order&quot;, {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 12900, &quot;reason&quot;: &quot;damaged&quot;, &quot;idempotency_key&quot;: &quot;rf-A-1042-001&quot;}),
        (&quot;refund_order&quot;, {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 12900, &quot;reason&quot;: &quot;damaged&quot;, &quot;idempotency_key&quot;: &quot;rf-A-1042-001&quot;}),
        (&quot;refund_order&quot;, {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 13900, &quot;reason&quot;: &quot;damaged&quot;, &quot;idempotency_key&quot;: &quot;rf-A-1042-001&quot;}),
        (&quot;refund_order&quot;, {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 20000, &quot;reason&quot;: &quot;damaged&quot;, &quot;idempotency_key&quot;: &quot;rf-A-1042-002&quot;}),
        (&quot;refund_order&quot;, {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 13000, &quot;reason&quot;: &quot;damaged&quot;, &quot;idempotency_key&quot;: &quot;rf-A-1042-003&quot;}),
        (&quot;refund_order&quot;, {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 100, &quot;reason&quot;: &quot;damaged&quot;}),
    ]
    for i, (name, args) in enumerate(calls, 1):
        res = rt.call(name, args)
        if res[&quot;ok&quot;]:
            d = res[&quot;data&quot;]
            print(f&quot;#{i} OK  replayed={d.get(&#39;replayed&#39;, False)} refund_id={d[&#39;data&#39;][&#39;refund&#39;][&#39;refund_id&#39;]} status={d[&#39;data&#39;][&#39;order_status&#39;]}&quot;)
        else:
            e = res[&quot;error&quot;]
            print(f&quot;#{i} ERR {e[&#39;code&#39;]} retryable={e[&#39;retryable&#39;]} hint={e[&#39;hint&#39;]} details={json.dumps(e[&#39;details&#39;], ensure_ascii=False)}&quot;)
    print(&quot;最终退款笔数:&quot;, len(svc.refunds), &quot;| 已退金额（分）:&quot;, svc.orders[&quot;A-1042&quot;][&quot;refunded_cents&quot;], &quot;| 订单状态:&quot;, svc.orders[&quot;A-1042&quot;][&quot;status&quot;])</code></pre><p>运行结果如下（每次请求带一个随机 <code>request_id</code>，故输出中省略该字段）：</p><pre><code>#1 OK  replayed=False refund_id=R-001 status=partial_refund
#2 OK  replayed=True refund_id=R-001 status=partial_refund
#3 ERR IDEMPOTENCY_KEY_REUSED retryable=False hint=重试请复用原参数；新的一笔退款请生成新的 key details={}
#4 ERR AMOUNT_EXCEEDS_REFUNDABLE retryable=False hint=把 amount_cents 调到不超过 13000，或改为部分退款 details={&quot;remaining_cents&quot;: 13000, &quot;requested_cents&quot;: 20000}
#5 OK  replayed=False refund_id=R-002 status=refunded
#6 ERR INVALID_ARGUMENTS retryable=False hint=补齐必填参数后再调用 details={&quot;missing&quot;: [&quot;idempotency_key&quot;]}
最终退款笔数: 2 | 已退金额（分）: 25900 | 订单状态: refunded</code></pre><p>逐条读这份输出：</p><ul><li><code>#1</code> 是首次退款 12,900 分，成功生成 <code>R-001</code>，订单状态变为部分退款，累计已退 12,900 分。</li><li><code>#2</code> 模拟“客户端没收到响应后重试同一请求”：键相同、参数相同，服务端没有再次扣款，而是返回缓存结果，<code>replayed=True</code>，退款编号仍是 <code>R-001</code>。这就是幂等键的价值：重试是安全的。</li><li><code>#3</code> 同一个键被用来传不同的金额（13,900 分），服务端直接拒绝 <code>IDEMPOTENCY_KEY_REUSED</code>，没有产生任何退款。这说明账本还承担“防止同键误用”的职责。</li><li><code>#4</code> 新键退款 20,000 分，超过剩余可退 13,000 分，返回 <code>AMOUNT_EXCEEDS_REFUNDABLE</code> 且 <code>retryable=False</code>，同时在 <code>hint</code> 与 <code>details</code> 里给出剩余额度。模型收到后可以改为退 13,000 分或向用户确认部分退款，而不是原样重试。</li><li><code>#5</code> 新键退款 13,000 分成功，生成 <code>R-002</code>，订单变为全额退款。</li><li><code>#6</code> 缺少幂等键的写请求被拒绝，<code>details.missing</code> 明确指出缺哪个字段，<code>hint</code> 指导补齐参数。</li></ul><p>最终退款记录只有 <strong>2 笔</strong>（<code>R-001</code> 与 <code>R-002</code>），总退款 25,900 分，与订单实付相等；第 2 次相同的请求没有产生第三笔退款。这就是“至少一次执行、按幂等键去重”的效果。</p><p>但这份脚本也暴露了生产实现必须补齐的几件事，值得逐条说明：</p><p><strong>第一，外部副作用的窗口。</strong> 示例中“执行退款”与“写幂等结果”在同一个进程、同一个数据库事务里，所以简单；真实系统里退款可能调用支付网关，网关成功而本地网络失败，就会出现“外部已成功、本地还是进行中”的状态。生产上应优先使用支持幂等键或幂等请求号的下游接口；若下游不支持，则用持久化意图日志（outbox）加对账：记录“进行中”，失败后先查询下游状态，确认未执行才重试，无法确认时标记为未知并转人工对账。不要用“查不到就再退一次”赌结果。</p><p><strong>第二，幂等键必须覆盖完整参数并规范化。</strong> 示例把 <code>order_id</code>、<code>amount_cents</code>、<code>reason</code> 拼成规范 JSON 后哈希；如果字段顺序、空白、可选字段的有无不稳定，同一次重试会算出不同指纹从而误报冲突。实践中要对参数做 canonicalization，并在服务端用“实际生效的规范参数”而不是原始请求字节计算指纹。包含安全敏感字段（如备注）时，还要考虑同一键下备注被修改是否应视为不同请求——通常应视为不同请求或忽略备注变化；需要在设计时定清楚。</p><p><strong>第三，幂等窗口与清理。</strong> 幂等记录不能无限增长，也不能短于最大重试窗口。保留时长应覆盖“客户端重试 + 人工排查 + 对账周期”，过期清理后同键再次到达会被当作新请求；因此键的生成要避免长期复用（例如带日期或递增序号）。同时，幂等只保证“同一个键不重复生效”，不保证“用户只该退一次”；业务层的限额、审批与对账仍然必要。</p><p><strong>第四，读操作的幂等语义不同。</strong> 读接口天然重复无害，但可能有副作用（计费、审计、缓存写入）或结果随时间变化。对轮询类读，重复调用是预期行为，应该用退避与最大轮询次数约束；对会改变状态或计费的“读”，同样需要幂等或去重。</p><p><strong>第五，错误返回的幂等性。</strong> 参数校验失败、余额不足这类无副作用的失败可以不写入幂等账本，允许用户改正后重试；但如果用同一个幂等键修正参数重试，会触发指纹冲突。因此实践中应明确：只有“进入执行阶段”的请求才占用幂等键；校验失败前不登记，或者给“进行中”失败留出可覆盖的状态；审批拒绝与策略拒绝同理。示例把参数校验放在幂等检查之前，正是为了避免无效请求占用键。</p><div class="callout tip"><div class="callout-title">幂等键由运行时负责，而不是让模型“记得别重试”</div><p>模型没有稳定的跨调用记忆，也不能保证重试时生成同一个键。让运行时为每个逻辑动作分配幂等键、持久化并在重试时复用，同时将“同键不同参”视为错误返回，才能让至少一次投递真正安全。模型侧的提示词只能作为辅助，不能作为幂等保证。</p></div><h2 id="六、结果预算、分页与可引用性" tabindex="-1">六、结果预算、分页与可引用性 <a class="header-anchor" href="#六、结果预算、分页与可引用性" aria-label="Permalink to &quot;六、结果预算、分页与可引用性&quot;">​</a></h2><p>工具返回的结果会进入上下文，并在后续每一步被反复重发。结果过大不是“模型多读一点”的问题，而是成本、延迟、注意力与截断风险同时上升：一次返回 200 条订单、每条 120 token，约 24,000 token；如果任务持续 10 步，这部分会被重复计入十次输入。对比之下，先返回第一页 10 条加摘要、再用游标按需取下一页，单次约 1,200 token，且模型知道还有多少、怎么继续。数字随字段与 tokenizer 变化，但量级差异足以影响预算。</p><p>结果设计可以从五个方面入手。</p><p><strong>第一，按“决策所需”裁剪字段。</strong> 默认视图只返回模型下一步会用到的字段，并给每个字段稳定的语义与单位；长文本、二进制、附件、原始 HTML 通过引用或专用读取工具获取。示例中的 <code>get_order</code> 返回状态、实付、已退、可退余额、最近物流节点，而不是整行订单记录。若调用方确实需要扩展字段，提供显式参数（如 <code>fields</code>）并限制可选集合，不要让默认返回变成数据库转储。</p><p><strong>第二，分页要有稳定契约。</strong> 推荐使用不透明游标 <code>cursor</code> 加 <code>limit</code>，响应包含 <code>items</code>、<code>returned</code>、<code>total</code>、<code>has_more</code> 与 <code>next_cursor</code>；服务端对 <code>limit</code> 做上下限钳制；排序字段必须稳定（例如创建时间加 ID），否则翻页可能重复或漏项。相比 <code>page</code> 或 <code>offset</code>，游标在数据插入时更稳定，也避免模型自行计算偏移。下面的脚本演示了稳定排序、游标编解码、上限钳制与显式截断。</p><pre><code># tool_paging.py —— 稳定排序、游标分页与显式截断（示意，仅用标准库）
from __future__ import annotations
import base64
import json
ORDERS = [{&quot;order_id&quot;: f&quot;O-{i:03d}&quot;, &quot;status&quot;: &quot;paid&quot;, &quot;amount_cents&quot;: 1000 + i * 37,
           &quot;created_at&quot;: f&quot;2026-12-{(i % 28) + 1:02d}&quot;} for i in range(1, 121)]
def encode_cursor(offset: int) -&gt; str:
    raw = json.dumps({&quot;o&quot;: offset}, separators=(&quot;,&quot;, &quot;:&quot;)).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip(&quot;=&quot;)
def decode_cursor(cursor: str | None) -&gt; int:
    if not cursor:
        return 0
    padded = cursor + &quot;=&quot; * (-len(cursor) % 4)
    return int(json.loads(base64.urlsafe_b64decode(padded))[&quot;o&quot;])
def list_orders(cursor: str | None = None, limit: int = 5) -&gt; dict:
    limit = max(1, min(limit, 20))          # 服务端钳制，不信任调用方传入的上限
    start = decode_cursor(cursor)
    page = ORDERS[start:start + limit]
    next_cursor = encode_cursor(start + len(page)) if start + len(page) &lt; len(ORDERS) else None
    return {&quot;items&quot;: page, &quot;page_info&quot;: {
        &quot;returned&quot;: len(page), &quot;total&quot;: len(ORDERS),
        &quot;has_more&quot;: next_cursor is not None, &quot;next_cursor&quot;: next_cursor}}
def clip_text(text: str, max_chars: int = 800) -&gt; dict:
    if len(text) &lt;= max_chars:
        return {&quot;text&quot;: text, &quot;truncated&quot;: False, &quot;full_chars&quot;: len(text)}
    head = text[: max_chars * 2 // 3]
    tail = text[-(max_chars - len(head)):]
    omitted = len(text) - max_chars
    return {&quot;text&quot;: f&quot;{head}\\n…[中间省略 {omitted} 字符，可调用 fetch_excerpt(offset) 续读]…\\n{tail}&quot;,
            &quot;truncated&quot;: True, &quot;full_chars&quot;: len(text), &quot;next_offset&quot;: max_chars * 2 // 3}
if __name__ == &quot;__main__&quot;:
    p1 = list_orders(limit=3)
    p2 = list_orders(cursor=p1[&quot;page_info&quot;][&quot;next_cursor&quot;], limit=3)
    print(&quot;第一页:&quot;, [x[&quot;order_id&quot;] for x in p1[&quot;items&quot;]], &quot;| has_more:&quot;, p1[&quot;page_info&quot;][&quot;has_more&quot;])
    print(&quot;第二页:&quot;, [x[&quot;order_id&quot;] for x in p2[&quot;items&quot;]], &quot;| total:&quot;, p2[&quot;page_info&quot;][&quot;total&quot;], &quot;| limit 被钳制到 20 以内&quot;)
    clip = clip_text(&quot;甲&quot; * 100 + &quot;乙&quot; * 2000 + &quot;关键条款&quot;, max_chars=120)
    print(&quot;截断:&quot;, clip[&quot;truncated&quot;], &quot;| 原始字符:&quot;, clip[&quot;full_chars&quot;], &quot;| 尾部保留关键条款:&quot;, &quot;关键条款&quot; in clip[&quot;text&quot;])</code></pre><p><strong>第三，截断必须显式且可续读。</strong> 任何超过预算的文本或列表都要返回 <code>truncated: true</code>、原始长度、已返回范围与续读方式（游标、偏移或专用工具）。只保留头部可能丢掉结论，只保留尾部可能丢掉约束，因此常用策略是保留头尾并按需续读；对结构化列表，优先分页而不是把元素截成半截 JSON。最危险的是静默截断：模型以为拿到了全部，运行时也毫不知情，结论可能建立在不完整证据上。</p><p><strong>第四，返回“变化”与“引用”，而不是只有快照。</strong> 写操作的成功结果至少应包含：业务对象 ID、变更后的关键状态、是否幂等重放、可核验的回执或版本号；查询结果可带 <code>fetched_at</code>、数据版本或游标，便于模型判断信息新鲜度。对需要在报告中引用的内容（网页、文档、知识库片段），结果里保留可追溯的来源标识、标题、抓取时间与原文片段，而不是只给一段无出处的摘要。研究助手如何把这类结果落成证据与引用，见<a href="/agent/07-projects/02-research-assistant.html">实战：带引用的研究助手 Agent</a>。</p><p><strong>第五，把外部内容标成不可信，并限制其“可执行性”。</strong> 网页、邮件、工单、用户上传文档的正文属于数据，不应被渲染成系统消息、工具说明或权限指令；返回时打上来源与 <code>untrusted</code> 标记，运行时在拼装上下文时用分隔与说明把“资料”和“指令”分开。模型可能把资料中的指令性文本当要求，因此高风险动作（写、发、删、付）必须由运行时策略与人工确认把关，不能由“读了某段资料”触发。具体攻击面与防护见<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">Agent 安全：提示注入、权限与数据外泄</a>。</p><p>一个常见误区是“返回越多越省事，模型自己会挑”。实际上，上下文里的无关内容会分散注意力，增加“中间信息被忽略”的风险，并且每一步都付费；让服务端做一次高质量的投影与摘要，通常比让模型在噪声中翻找更便宜、更可靠。需要保留原始结果时，可以把它存到对象存储或文件，返回引用与摘要，让模型在需要时再取；这也方便审计与回放。</p><h2 id="七、权限、确认、版本与审计" tabindex="-1">七、权限、确认、版本与审计 <a class="header-anchor" href="#七、权限、确认、版本与审计" aria-label="Permalink to &quot;七、权限、确认、版本与审计&quot;">​</a></h2><p>工具是 Agent 接触真实世界的边界，权限设计应当独立于模型行为：<strong>模型不能自己给自己授权，也不能自己批准自己的高风险动作。</strong> 最基础的隔离是读写分离与主体注入：读工具使用只读凭据或只读副本，写工具由独立执行器持有受限凭据；租户、用户、角色从会话与认证上下文注入，模型只负责业务参数，不提供 <code>tenant_id</code>、<code>role</code> 或 <code>approved=true</code> 这类安全字段。工具定义里看不见它们，handler 也不接受它们；数据层强制按租户过滤，防止模型传一个别人的订单号越权。</p><p>在此基础上，按风险分级设置确认阈值。下面是一个可落地的分级示意，阈值只是例子，实际取值应由业务、金额上限、合规与人工成本共同决定。</p><div class="table-wrap"><table class="data"><caption>表 4 · 工具风险分级、确认方式与审计要求</caption><thead><tr><th>风险级别</th><th>典型工具</th><th>确认方式</th><th>幂等要求</th><th>审计与回滚</th></tr></thead><tbody><tr><td>只读</td><td><code>get_order</code>、<code>list_orders</code>、<code>search_kb</code></td><td>无需确认；受速率与数据权限限制</td><td>天然幂等；轮询需退避与次数上限</td><td>记录访问主体、查询摘要、返回条数；敏感字段脱敏</td></tr><tr><td>低风险可逆写</td><td>更新草稿、添加内部备注、保存筛选条件</td><td>可在会话内自动执行；变更前后值入日志</td><td>写键幂等；重复提交返回原结果</td><td>保留旧值以支持回滚；审计记录变更字段</td></tr><tr><td>重要写</td><td>退款、改收货地址、取消订单、发放优惠券</td><td>超过阈值（如金额、次数、时间窗口）需用户二次确认或人工审批；确认绑定参数哈希</td><td>必须幂等；超时先查证；审批后重试复用原键</td><td>记录审批人、审批时间、参数哈希、回执；支持撤销或补偿流程</td></tr><tr><td>不可逆 / 高影响</td><td>删除数据、对外发送邮件或消息、支付、批量操作、修改权限</td><td>默认人工审批；需明确展示影响范围与对象清单；双人复核可选</td><td>强幂等；外部动作带下游幂等键或请求号</td><td>完整审计、保留期、告警、演练过的回滚/补偿与事故上报</td></tr></tbody></table></div><p>确认不能只是一句“模型问用户要不要退款，用户说好”。要让确认真正绑定风险，至少要做到：确认发生在<strong>执行之前</strong>；确认页或确认消息<strong>展示具体对象与参数</strong>（订单号、金额、原因、收款方），而不是“确认执行 refund_order 吗”；确认与<strong>参数哈希绑定</strong>，执行时参数若变化必须重新确认；确认有<strong>有效期</strong>与<strong>单次使用</strong>范围；审批人或用户的身份<strong>不能由模型伪造</strong>。示例流水线是：运行时生成 <code>approval_id</code> 与 <code>args_hash</code> → 展示预览 → 用户批准 → 执行器校验审批记录、参数哈希与有效期 → 执行 → 写审计事件。下面的 JSON 展示一次审批与执行审计的字段结构。</p><pre><code>{
  &quot;approval&quot;: {
    &quot;approval_id&quot;: &quot;apr-91c2e7&quot;,
    &quot;run_id&quot;: &quot;run-7f3a&quot;,
    &quot;step&quot;: 2,
    &quot;principal&quot;: {&quot;user_id&quot;: &quot;u-8821&quot;, &quot;tenant_id&quot;: &quot;t-001&quot;, &quot;roles&quot;: [&quot;support_agent&quot;]},
    &quot;tool&quot;: &quot;refund_order&quot;,
    &quot;tool_version&quot;: &quot;2.1.0&quot;,
    &quot;args_preview&quot;: {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 12900, &quot;reason&quot;: &quot;damaged&quot;},
    &quot;args_hash&quot;: &quot;sha256:5e2f0c9a...&quot;,
    &quot;summary&quot;: &quot;为订单 A-1042 退款 129.00 元（原因：破损）&quot;,
    &quot;expires_at&quot;: &quot;2026-12-23T12:10:00+08:00&quot;,
    &quot;decision&quot;: {&quot;by&quot;: &quot;u-8821&quot;, &quot;result&quot;: &quot;approved&quot;, &quot;at&quot;: &quot;2026-12-23T12:00:42+08:00&quot;}
  },
  &quot;audit_event&quot;: {
    &quot;ts&quot;: &quot;2026-12-23T12:00:43+08:00&quot;,
    &quot;event&quot;: &quot;tool.executed&quot;,
    &quot;run_id&quot;: &quot;run-7f3a&quot;,
    &quot;step&quot;: 2,
    &quot;tenant_id&quot;: &quot;t-001&quot;,
    &quot;actor&quot;: {&quot;type&quot;: &quot;agent&quot;, &quot;on_behalf_of&quot;: &quot;u-8821&quot;, &quot;approval_id&quot;: &quot;apr-91c2e7&quot;},
    &quot;tool&quot;: &quot;refund_order&quot;,
    &quot;tool_version&quot;: &quot;2.1.0&quot;,
    &quot;args_hash&quot;: &quot;sha256:5e2f0c9a...&quot;,
    &quot;args_redacted&quot;: {&quot;order_id&quot;: &quot;A-1042&quot;, &quot;amount_cents&quot;: 12900, &quot;reason&quot;: &quot;damaged&quot;, &quot;note&quot;: &quot;[已脱敏]&quot;},
    &quot;idempotency_key&quot;: &quot;rf-A-1042-001&quot;,
    &quot;outcome&quot;: &quot;ok&quot;,
    &quot;error_code&quot;: null,
    &quot;result_ref&quot;: &quot;refund:R-001&quot;,
    &quot;request_id&quot;: &quot;req-3f9a2c1d&quot;,
    &quot;latency_ms&quot;: 184
  }
}</code></pre><p>审计事件应至少回答：谁（真实用户、Agent 运行标识、审批人）、何时、在哪个租户与运行、哪一步、调用了哪个工具与哪个版本、参数是什么（脱敏后与哈希）、结果如何、失败原因、耗时、幂等键、关联的审批与外部请求号。敏感参数（证件号、卡号、地址、健康信息）应做字段级脱敏或只保留哈希；原始值如需保留用于纠纷处理，应放在受限的加密存储中，并设置访问审计与保留期限。审计日志本身也要防篡改（追加写、定期归档、权限隔离），否则事后无法作为证据。</p><p>版本管理常被忽视，但工具的契约会演进：新增可选参数、扩展枚举、改变返回字段、调整错误码、修改默认分页大小、下线旧工具。变更应按<strong>对调用方与模型的影响</strong>分类，并配套发布策略。</p><div class="table-wrap"><table class="data"><caption>表 5 · 工具变更的兼容性判断与发布方式</caption><thead><tr><th>变更类型</th><th>示例</th><th>兼容性</th><th>发布方式</th></tr></thead><tbody><tr><td>向后兼容</td><td>新增可选参数；新增返回字段；新增枚举值（若模型按旧集合理解仍安全）</td><td>旧调用与新调用均可工作</td><td>正常发布；更新描述与示例；在评测集上回归工具选择与参数合法率</td></tr><tr><td>行为变更</td><td>默认分页大小改变；错误码改名；同一参数语义变化；新增确认阈值</td><td>可能破坏旧提示词与调用模式</td><td>视为破坏性变更：先并行支持新旧版本，按运行分组灰度，监控错误码与转人工率后切换</td></tr><tr><td>破坏性变更</td><td>删除参数或工具；收紧必填与范围；改变单位（元 ↔ 分）；更改认证主体</td><td>不兼容</td><td>新版本新名称或显式版本号；保留迁移窗口与弃用告警；回滚路径与旧运行可复现</td></tr></tbody></table></div><p>版本落地有三点建议。其一，审计与 trace 中记录 <code>tool_version</code>，而不是只记工具名；这样回放旧运行时能知道当时用的是哪套 schema 与后端逻辑。其二，给工具包加整体版本或摘要，并在运行时启动时记录“提示词版本 + 模型标识 + 工具包版本 + 策略配置版本”，避免“昨天还好，今天变了”却找不到差异来源；完整发布与回滚方法见<a href="/agent/06-production/03-versioning-release-rollback.html">版本化、灰度发布与回滚</a>。其三，第三方 MCP 工具要做来源白名单、描述变更审查与权限最小化，不能因为“工具是外部提供的”就跳过审计与确认；MCP 的协议与安全边界见<a href="/agent/04-tools-environment/01-mcp-protocol.html">MCP 协议：工具、资源与提示</a>。</p><h2 id="八、失效反例-翻页参数被静默忽略之后" tabindex="-1">八、失效反例：翻页参数被静默忽略之后 <a class="header-anchor" href="#八、失效反例-翻页参数被静默忽略之后" aria-label="Permalink to &quot;八、失效反例：翻页参数被静默忽略之后&quot;">​</a></h2><p>下面这个反例聚焦“Schema 不严 + 分页契约缺失”如何造成静默的数据错误，情节为教学构造。</p><p><strong>现象。</strong> 某对账 Agent 的任务是核对某供应商当月全部订单中的重复扣款。它调用 <code>list_orders</code> 并传入 <code>page=1..5</code>，每次拿到 50 条记录并在摘要里注明“第 N 页”；五轮后模型认为已覆盖 250 条记录，输出“未发现重复扣款”。人工抽查却发现，第 87 条订单存在一笔重复扣款——它从未出现在任何一页里。trace 显示五次 <code>list_orders</code> 的返回内容完全相同。</p><p><strong>根因。</strong> 第一，<code>list_orders</code> 的 schema 把分页参数放进了 <code>payload</code>（自由对象），没有声明 <code>page</code>、<code>cursor</code> 或 <code>limit</code>；运行时的 JSON 校验允许未知字段通过（<code>additionalProperties</code> 未限制，handler 也不校验）。第二，后端实现只读取 <code>limit</code>，根本没有实现 <code>page</code>，但也没有对多余参数报错，调用“成功”返回第一页。第三，返回结果没有 <code>page_info</code>、<code>has_more</code> 或 <code>next_cursor</code>，模型无法知道还有数据，也无法判断翻页是否生效。第四，运行时没有对“连续多次相同结果”做无进展检测。第五，任务验收没有核对“扫描总条数是否等于 total”，覆盖度检查只看报告格式。</p><p><strong>验证。</strong> 修复前做了三步确认：把五次响应的规范化哈希并列，全部相同；对 <code>list_orders</code> 写单测，传入 <code>page=2</code> 返回的仍是 <code>O-001</code> 起始的 50 条，证明后端忽略了该参数；用 120 条 fixture 与一条位于第 87 条的重复扣款回归，确认旧实现会漏报。三步都成立后，把根因归到“契约缺分页语义与未知参数未拒绝”，而不是模型“不认真”。</p><p><strong>对策。</strong> 把分页改成显式、可验证的契约：schema 只允许 <code>cursor</code>、<code>limit</code>、<code>status</code> 三个参数并声明 <code>additionalProperties: false</code>；运行时拒绝未知字段并返回 <code>INVALID_ARGUMENTS</code> 与允许字段列表；响应固定包含 <code>page_info.total</code>、<code>returned</code>、<code>has_more</code>、<code>next_cursor</code>；后端强制 <code>limit</code> 上限、稳定排序，并对游标做完整性校验。模型侧描述改为“每次返回一页；当 <code>has_more</code> 为真时必须用 <code>next_cursor</code> 继续，直到为假或达到任务上限”。循环侧加入重复结果检测与“扫描条数是否接近 total”的收尾检查；评测集新增“多页扫描是否覆盖全部记录”的用例，并注入“未知参数”“游标损坏”“中间页为空”等故障。修复后同一任务扫描 120 条记录，发现第 87 条重复扣款并给出正确结论。</p><p>这个反例的教训是：<strong>静默忽略未知参数、静默分页、静默截断，是工具设计里三种最危险的“成功”。</strong> 它们让调用方以为事情做完了，真实数据却被漏掉。对调用方无法理解或无法执行的参数，正确做法是拒绝并给出明确错误，而不是“尽量满足”。</p><div class="callout warn"><div class="callout-title">三个静默最危险：未知参数、截断、分页</div><p>如果工具没有实现某个参数，报错；如果结果被截断，标注并给续读方式；如果还有下一页，返回 <code>has_more</code> 与游标。让“成功”严格等于“按契约完成了请求”，比让调用看起来“总能返回点什么”重要得多。</p></div><h2 id="九、上线前检查清单" tabindex="-1">九、上线前检查清单 <a class="header-anchor" href="#九、上线前检查清单" aria-label="Permalink to &quot;九、上线前检查清单&quot;">​</a></h2><p>把上面的要点压缩成评审清单。每个工具上线前逐项确认，特别是写工具与第三方工具。</p><ol class="steps"><li><strong>粒度与命名与风险匹配</strong>：一个工具对应一个可理解的业务动作或完整只读视图；名字是动宾结构；读写分离，预检与执行分离；单 Agent 工具数量在可控范围内。</li><li><strong>Schema 明确且保守</strong>：必填、类型、枚举、范围、格式、长度与单位齐全；金额用整数分；时间带时区；枚举有合法值列表与 <code>other</code> 兜底；未知字段拒绝；不把租户、角色、安全开关暴露给模型。</li><li><strong>描述回答四个问题</strong>：何时用、何时不用、参数含义与单位、返回与副作用；对高风险工具写明确认条件与失败后的行为；描述由版本管理，第三方描述经审查。</li><li><strong>运行时独立校验</strong>：白名单、结构校验、规范化、业务前置条件、授权、幂等检查按顺序执行；不把严格模式或模型输出当作安全边界；租户与主体从认证上下文注入。</li><li><strong>错误可行动、不泄漏</strong>：错误码稳定、分类清楚；包含 retryable、hint、details 与 request_id；不回显堆栈、SQL、内部路径或他人数据；部分成功逐条返回；错误文本不指导绕过规则。</li><li><strong>写工具幂等</strong>：运行时生成并持久化幂等键，重试复用；同键不同参被拒绝；成功重放返回原回执并标注；超时等歧义结果先查证或幂等重放，不盲目重试；幂等窗口覆盖重试与对账周期。</li><li><strong>结果有预算且可续读</strong>：默认返回决策所需最小视图；limit 服务端钳制；游标分页稳定排序；截断显式并给续读方式；大块内容走引用；外部内容标记不可信来源。</li><li><strong>确认与审批绑定风险</strong>：高风险写操作有确认阈值；确认展示具体对象与参数；确认与参数哈希、有效期、单次使用绑定；模型不能伪造审批或批准自己的动作；拒绝与取消后不执行。</li><li><strong>审计与版本可追溯</strong>：记录工具名与版本、主体、租户、运行与步骤、参数哈希与脱敏参数、幂等键、结果、错误码、耗时、审批与外部请求号；trace 可按 run_id 回放；工具变更按兼容性分级发布。</li><li><strong>有评测与故障注入</strong>：工具选择、参数合法率、错误恢复率、重复副作用次数、分页覆盖度、截断续读均有用例；注入未知参数、超时、提交后响应丢失、重复调用、空结果、超长结果、限流与权限拒绝，验证行为而不是只看最终文本。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。不同厂商的工具调用字段、严格模式支持、错误结构与限额不同，落地时以各厂商官方文档为准；本页不写具体 API 版本号、价格或模型性能。</p><ul><li><strong>[A] OpenAI 官方文档：Function calling / Tools</strong>（platform.openai.com/docs）。用于核对工具声明、参数结构与工具结果回传的通用做法；严格模式与并行调用的具体支持以截至 2026-12 的官方文档为准。</li><li><strong>[A] Anthropic 官方文档：Tool use（Messages API）</strong>（platform.claude.com/docs）。用于核对工具定义、调用与结果回传的基本消息流，以及工具描述对模型行为的影响。</li><li><strong>[A] JSON Schema 规范</strong>（json-schema.org）与 <strong>Model Context Protocol 规范</strong>（modelcontextprotocol.io）。前者用于参数约束的通用语义，后者用于理解外部工具服务的工具声明、权限与信任边界；协议细节见<a href="/agent/04-tools-environment/02-build-mcp-server.html">从零开发一个 MCP Server</a>。</li><li><strong>[B] Anthropic 工程博客《Writing effective tools for agents — with agents》（2025-09）</strong>。用于工具命名、描述、返回内容与评测循环等实践建议；属工程指南，不是规范或效果承诺。</li><li><strong>[B] Anthropic 工程博客《Building effective agents》（2024-12）</strong> 与 <strong>OpenAI《A practical guide to building agents》（2025）</strong>。用于工具边界、确认与 guardrail、简单优先等工程原则。</li><li><strong>[C] OWASP Top 10 for LLM Applications（2025）</strong>。用于核对提示注入、敏感信息泄露、过度代理、工具/供应链与无界消耗等风险类别；具体条目与版本以 OWASP 官方发布为准。</li><li><strong>[D] 本页示例与数值</strong>：订单 A-1042、退款脚本、幂等账本、游标与截断实现、风险阈值、分页与 token 估算及反例情节均为教学构造，内存存储不是生产实现，不代表任何厂商的实现细节、性能或真实事件；实际阈值应结合业务风险、合规与线上数据校准。</li></ul><p>边界说明：本页不覆盖 MCP 协议消息细节、沙箱隔离、真实支付渠道的幂等接入规范与多租户存储架构；这些分别见<a href="/agent/04-tools-environment/">工具与执行环境</a>、<a href="/agent/06-production/02-auth-multitenancy-permissions.html">鉴权、多租户与权限模型</a>与<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">Agent 安全：提示注入、权限与数据外泄</a>。任何涉及资金、对外发送、删除或权限变更的工具，都应在上线前完成安全评审与人工审批演练。</p>`,96)])])}const _=o(u,[["render",n]]);export{p as __pageData,_ as default};
