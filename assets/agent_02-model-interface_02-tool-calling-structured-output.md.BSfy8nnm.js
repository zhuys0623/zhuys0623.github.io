import{_ as o,o as e,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"工具调用与结构化输出","description":"从工具 schema、tool_choice、并行调用与参数流式拼接出发，讲清 JSON Schema 严格模式的能与不能、校验修复与错误回填，以及何时该用结构化输出而非对话；附可运行的校验、并发与流式拼接代码。","frontmatter":{"title":"工具调用与结构化输出","description":"从工具 schema、tool_choice、并行调用与参数流式拼接出发，讲清 JSON Schema 严格模式的能与不能、校验修复与错误回填，以及何时该用结构化输出而非对话；附可运行的校验、并发与流式拼接代码。","outline":[2,3]},"headers":[],"relativePath":"agent/02-model-interface/02-tool-calling-structured-output.md","filePath":"agent/02-model-interface/02-tool-calling-structured-output.md","lastUpdated":1798074850000}'),r={name:"agent/02-model-interface/02-tool-calling-structured-output.md"};function u(a,t,s,c,i,q){return e(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">Agent · 02 模型接口与上下文 · 工具调用</div><h1>工具调用与结构化输出</h1><p class="doc-lead"> 工具调用（tool calling）是 Agent 与外部世界之间唯一受约束的通道：模型只负责提出调用名与参数，宿主负责校验、授权、执行并把结果回填。它看起来只是“多返回一个 JSON”，实际包含 schema 设计、调用时机、并行与流式拼接、严格模式、错误回填与结构化输出（structured output）等一整套契约。本页按“声明 → 决策 → 执行 → 校验 → 修复 → 输出”的顺序展开，给出可运行的校验与并发代码，并说明什么时候该用工具调用、什么时候只用结构化输出。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-MODEL-02</span><span class="chip">维度：02 · 模型接口与上下文</span><span class="chip tone-brand">对象：工具调用 / 结构化输出</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-23</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>模型只提议，宿主才执行</strong>：工具名与参数是模型输出，和其他模型输出一样是“不可信输入”；校验、授权、幂等都在宿主侧。</li><li><strong>schema 保证形状，不保证业务正确</strong>：严格模式能让 JSON 更像样，但“这笔退款是否超过剩余可退金额”必须由业务规则判断。</li><li><strong>错误要回填给模型，而不是变成异常</strong>：把可读的 <code>code</code>、<code>message</code>、<code>hint</code> 作为工具结果送回，模型才有机会修正；宿主该重试的限流不要丢给模型。</li></ul></div><h2 id="一、工具调用是什么-模型提议、宿主执行、结果回灌" tabindex="-1">一、工具调用是什么：模型提议、宿主执行、结果回灌 <a class="header-anchor" href="#一、工具调用是什么-模型提议、宿主执行、结果回灌" aria-label="Permalink to &quot;一、工具调用是什么：模型提议、宿主执行、结果回灌&quot;">​</a></h2><p>“Function calling”这个名字容易让人误以为模型在调用函数。实际上，模型做的只有一件事：按宿主提供的工具清单，输出“要调用哪个工具、参数是什么”的结构化提议；它不接触文件系统、数据库或网络。宿主拿到提议后，依次做参数解析、schema 校验、权限与策略检查、业务确认，然后执行真正的函数；执行结果再作为一条带调用 id 的工具消息，回到下一轮模型输入。模型看到结果后，要么继续调用工具，要么给出最终回答。<strong>执行权、授权权和结果解释权始终在宿主</strong>，这是工具调用与“让模型直接写代码执行”的根本区别，也是所有安全设计的起点。</p><p>因此，一次工具调用至少包含三重契约。<strong>Schema 契约</strong>：参数的名字、类型、必填项、枚举与取值范围，用来判断“这次调用是否成形”。<strong>执行契约</strong>：工具是否有副作用、是否幂等、超时多久、失败时返回什么结构，用来决定“这次调用能否做、做失败怎么办”。<strong>结果契约</strong>：回填给模型的内容是什么形态、多长、是否标记错误、哪些字段可操作，用来决定“模型能否从结果里读出下一步”。三者缺一，系统就会以可预期的方式坏掉：只有 schema 没有执行契约，会出现重复退款；只有执行没有结果契约，模型会反复调用同一个失败工具或从日志里“脑补”结论。</p><div class="table-wrap"><table class="data"><caption>表 1：工具调用闭环中的职责划分（按调用顺序排列；每一项失败都需要明确的回填或终止动作）</caption><thead><tr><th>阶段</th><th>模型做什么</th><th>宿主做什么</th><th>典型失败</th><th>不能交给模型的事</th></tr></thead><tbody><tr><td>① 声明</td><td>读取工具清单与描述</td><td>提供工具 schema、描述与边界说明</td><td>描述含糊、工具过多、参数含义不明</td><td>用“请自行判断”代替权限与范围声明</td></tr><tr><td>② 提议</td><td>输出工具名与参数（可并行多个）</td><td>解析、识别停止原因、记录原始调用</td><td>JSON 截断、参数类型错、调用未注册工具</td><td>把模型参数当已授权、已校验</td></tr><tr><td>③ 校验与授权</td><td>不参与</td><td>schema 校验、业务校验、权限与审批、幂等键</td><td>金额越界、越权、重复提交</td><td>授权、身份、租户、审批判断</td></tr><tr><td>④ 执行</td><td>不参与</td><td>设置超时、隔离环境、审计字段、捕获异常</td><td>超时、上游 5xx、部分成功</td><td>把执行异常直接抛给用户或吞掉</td></tr><tr><td>⑤ 回填</td><td>读取结果，决定继续或回答</td><td>构造成功/错误载荷，按调用 id 写回</td><td>错配 id、结果过大、错误不可读</td><td>把堆栈、密钥、内网地址原样回填</td></tr><tr><td>⑥ 收尾</td><td>生成最终回答或再次提议</td><td>判断终止、检查回答与证据是否一致</td><td>越步数上限、模型编造结论</td><td>用模型自述代替结果校验</td></tr></tbody></table></div><h2 id="二、工具声明-写给模型看的契约-也是宿主校验的蓝本" tabindex="-1">二、工具声明：写给模型看的契约，也是宿主校验的蓝本 <a class="header-anchor" href="#二、工具声明-写给模型看的契约-也是宿主校验的蓝本" aria-label="Permalink to &quot;二、工具声明：写给模型看的契约，也是宿主校验的蓝本&quot;">​</a></h2><p>工具声明通常由 <code>name</code>、<code>description</code> 与 JSON Schema 形态的 <code>parameters</code> 组成。名字要稳定、可读、动宾结构清晰（如 <code>get_order</code>、<code>refund_order</code>），不要用 <code>do_stuff</code> 这种语义不明的入口；描述要回答三个问题——<strong>什么时候用、什么时候不要用、参数是什么含义</strong>；参数 schema 要尽量把“可枚举的选择”变成 <code>enum</code>，把“单位”写进字段名与描述（<code>amount_cents</code> 比 <code>amount</code> 少一类错误），把取值范围写进 <code>minimum</code> / <code>maximum</code> 或 <code>enum</code>，并用 <code>required</code> 明确必填集合。</p><p>下面是一组“查询订单 + 退款”的工具声明。它体现了几个实用约定：查询工具用 <code>enum</code> 表达状态，<code>limit</code> 有上下界；退款工具把金额单位写进字段名，原因用枚举；幂等键、租户、操作者这些<strong>由宿主注入</strong>的字段不在 schema 里——模型永远不应该“决定自己是谁、属于哪个租户”。</p><pre><code>[
  {
    &quot;type&quot;: &quot;function&quot;,
    &quot;function&quot;: {
      &quot;name&quot;: &quot;search_orders&quot;,
      &quot;description&quot;: &quot;按关键词与状态查询订单摘要，最多返回 20 条。用户给出订单号时应优先使用 get_order 精确查询；本工具只读，不会修改订单。&quot;,
      &quot;parameters&quot;: {
        &quot;type&quot;: &quot;object&quot;,
        &quot;additionalProperties&quot;: false,
        &quot;required&quot;: [&quot;query&quot;, &quot;status&quot;, &quot;limit&quot;],
        &quot;properties&quot;: {
          &quot;query&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;description&quot;: &quot;订单号、客户名或商品关键词；留空字符串表示不限定&quot;},
          &quot;status&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;enum&quot;: [&quot;any&quot;, &quot;pending&quot;, &quot;shipped&quot;, &quot;refunded&quot;], &quot;description&quot;: &quot;订单状态；不确定填 any&quot;},
          &quot;limit&quot;: {&quot;type&quot;: &quot;integer&quot;, &quot;minimum&quot;: 1, &quot;maximum&quot;: 20, &quot;description&quot;: &quot;最多返回条数；常规查询建议 5&quot;}
        }
      }
    }
  },
  {
    &quot;type&quot;: &quot;function&quot;,
    &quot;function&quot;: {
      &quot;name&quot;: &quot;refund_order&quot;,
      &quot;description&quot;: &quot;对已支付订单发起退款并返回退款单号。amount_cents 单位是分；只应在用户明确要求退款、且已核对订单与金额后调用。单笔超过当前授权额度时不要调用，改为向用户说明需要人工审批；本工具会按调用 id 做幂等。&quot;,
      &quot;parameters&quot;: {
        &quot;type&quot;: &quot;object&quot;,
        &quot;additionalProperties&quot;: false,
        &quot;required&quot;: [&quot;order_id&quot;, &quot;amount_cents&quot;, &quot;reason&quot;],
        &quot;properties&quot;: {
          &quot;order_id&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;description&quot;: &quot;订单号，例如 A-1007&quot;},
          &quot;amount_cents&quot;: {&quot;type&quot;: &quot;integer&quot;, &quot;minimum&quot;: 1, &quot;maximum&quot;: 100000000, &quot;description&quot;: &quot;退款金额，单位分；不得超过该订单剩余可退金额&quot;},
          &quot;reason&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;enum&quot;: [&quot;damaged&quot;, &quot;late_delivery&quot;, &quot;wrong_item&quot;, &quot;customer_request&quot;], &quot;description&quot;: &quot;退款原因，选最贴近的一项&quot;}
        }
      }
    }
  }
]</code></pre><p>部分厂商提供“严格模式（strict mode）”或严格工具 schema：启用后，模型输出更可能严格满足 schema 允许的 JSON 子集；代价是通常要求所有属性都出现在 <code>required</code> 中、禁止未声明的额外属性，并且只支持一部分 JSON Schema 关键字。不同厂商的开关位置、字段名、支持的关键字集合与是否默认开启都不同，<strong>以官方文档为准</strong>；本页的示例刻意只使用可移植的公共子集，不依赖某个厂商的严格模式开关。</p><div class="table-wrap"><table class="data"><caption>表 2：工具声明的写法对照（“差”并非语法错误，而是容易让模型或维护者误判的写法）</caption><thead><tr><th>设计项</th><th>常见差写法</th><th>更稳的写法</th><th>原因</th></tr></thead><tbody><tr><td>工具名</td><td><code>order</code>、<code>do_refund</code>、<code>sql</code></td><td><code>get_order</code>、<code>search_orders</code>、<code>refund_order</code></td><td>名字本身应传达动作与对象；一个工具只做一类意图</td></tr><tr><td>描述</td><td>“退款工具”</td><td>何时用、何时不用、金额单位、副作用、失败返回什么</td><td>描述是提示词的一部分；模型选错工具往往因为描述缺少否定条件</td></tr><tr><td>金额与数量</td><td><code>amount</code>，不写单位；<code>limit</code> 无上下界</td><td><code>amount_cents</code> + <code>minimum</code>/<code>maximum</code></td><td>单位歧义是最常见的“schema 合法但业务错了”的来源</td></tr><tr><td>可选参数</td><td>缺省结构靠猜，所有字段都 optional</td><td>必填项齐全，枚举覆盖“未知/任意”</td><td>严格模式往往要求字段齐全；可选值缺失比“任意”更难校验</td></tr><tr><td>权限字段</td><td>让模型传 <code>user_id</code>、<code>tenant_id</code>、<code>is_admin</code></td><td>从会话与鉴权上下文注入；schema 不出现</td><td>模型输出不可信，身份字段可直接导致越权</td></tr><tr><td>自由文本入口</td><td><code>run_sql</code>、<code>shell</code>、<code>http_request</code> 直接暴露</td><td>领域化工具 + 服务端白名单/参数化</td><td>通用执行入口把注入、越权与数据外泄风险一次性放大</td></tr><tr><td>返回值</td><td>整张表、整段日志、嵌套十层对象</td><td>摘要字段 + 证据 id + 可继续查询的游标</td><td>返回值会进入下一轮上下文；过大既贵又稀释注意力</td></tr></tbody></table></div><p>工具粒度也值得在评审时讨论。一个 Agent 挂 30 个相似工具，模型选错的概率会上升，schema 与描述本身也吃掉大量上下文；相反，把“查订单、改地址、退款、发通知”塞进一个 <code>manage_order(action=...)</code> 的大工具，参数会退化成无法校验的自由文本。经验上，一个助手面向 5–10 个高内聚的工具起步，按“用户意图类别”而不是“后端表结构”来切分；新增工具前先问“已有工具能否通过一个清晰的参数覆盖”，而不是能加就加。工具描述与系统提示有分工：<strong>单个工具怎么用写在工具描述里，跨工具的先后顺序、审批与停止规则写在系统提示里</strong>；同一规则写两处，迟早会漂移，详见<a href="/agent/02-model-interface/03-prompt-design-for-agents.html">Agent 的提示词设计</a>。</p><h2 id="三、tool-choice-与停止语义-控制-何时调、调哪个" tabindex="-1">三、tool_choice 与停止语义：控制“何时调、调哪个” <a class="header-anchor" href="#三、tool-choice-与停止语义-控制-何时调、调哪个" aria-label="Permalink to &quot;三、tool_choice 与停止语义：控制“何时调、调哪个”&quot;">​</a></h2><p>很多实现只把工具“声明”给模型，然后祈祷模型在需要时调用。更稳的做法是显式控制调用策略：有些步骤必须查数据（先调工具），有些步骤必须给结论（禁止再调工具），有些步骤只允许调用某个只读工具。<code>tool_choice</code> 及其同类参数就是为这件事准备的，不过各厂商的取值名称与组合方式不同，常见语义可以归为四档。</p><div class="table-wrap"><table class="data"><caption>表 3：调用策略的四种档位（参数名、取值与是否支持特定工具强制，以各厂商官方文档为准）</caption><thead><tr><th>档位</th><th>语义</th><th>适用步骤</th><th>风险与防线</th></tr></thead><tbody><tr><td><code>auto</code>（自动）</td><td>模型自行决定回答还是调用工具</td><td>通用 Agent 循环、开放式任务</td><td>可能不查就答，也可能过度调用；靠提示词与评测约束</td></tr><tr><td><code>none</code>（禁用）</td><td>本轮不允许调用工具，只能给文本</td><td>已有足够证据后的最终总结、解释与格式化</td><td>证据不足时模型可能编造；只在证据已回填后开启</td></tr><tr><td>必须调用（required / any）</td><td>至少调用一个工具才允许结束</td><td>必须先检索的步骤、强制路由</td><td>模型可能随手调用一个不合适的工具；仍需校验，且设重试上限</td></tr><tr><td>指定工具</td><td>只能调用某个工具（或只能在给定集合内选）</td><td>首步分类、固定查询、抽取后规范化</td><td>模型不需要该工具时也被迫调用；只适合只读或强校验场景</td></tr></tbody></table></div><p>一个常见的失败是“强制调用”与“自然结束”互相打架：宿主设了必须调用，模型却返回了文本。这时协议层应当把它当异常而不是成功——可以把这段文本连同一条“本轮必须调用工具，请选择合适工具；若信息不足，请调用查询工具而不是猜测”的提示再发一次，最多重试一次；仍然不调用，就按失败处理并把原始响应记录到 trace。另一个常见失败是反向的：宿主设了 <code>none</code>，模型却输出了工具调用（或旧版本适配器没把工具声明去掉），应按协议违例丢弃调用并重新请求，绝不能“既然它调了就执行”。<strong>工具选择策略不是授权机制</strong>：即使模型选择了一个被允许的工具，宿主仍要做参数、权限与审批检查；反过来，强制调用也不能突破工具本身的范围限制。</p><p><code>parallel_tool_calls</code> 之类的开关控制模型是否可以在一次回复里给出多个调用。在只读查询、彼此独立的场景里打开它可以减少往返；在写操作、依赖前一步结果、需要人工审批的场景里应关闭，或至少让执行器串行并逐项确认。部分厂商不支持显式关闭，这时需要用提示词与工具描述约束，并在调度层做“遇到写操作只执行第一个、其余暂缓”的防线。停止语义上，只有“本轮没有任何工具调用且停止原因为自然结束”才应进入最终回答分支；如果存在工具调用但停止原因是长度截断，调用参数通常不完整，应直接丢弃并重试，而不是拿去解析。</p><h2 id="四、并行工具调用-快-但别把-并行-变成-并发副作用" tabindex="-1">四、并行工具调用：快，但别把“并行”变成“并发副作用” <a class="header-anchor" href="#四、并行工具调用-快-但别把-并行-变成-并发副作用" aria-label="Permalink to &quot;四、并行工具调用：快，但别把“并行”变成“并发副作用”&quot;">​</a></h2><p>并行工具调用（parallel tool calling）是指模型在一轮里给出多个工具调用，本意是让宿主并行获取独立信息，例如同时查订单与物流、同时读三个相关文件。并行能显著降低工具往返时间，但它把“模型提议”变成了“宿主并发执行”，风险与校验要求都随之上升。判断能否并行的依据不是“模型把它们放在同一轮”，而是<strong>这些调用之间是否有数据依赖或副作用冲突</strong>。</p><div class="table-wrap"><table class="data"><caption>表 4：并行执行的判定（模型给出同轮多调用时，执行器仍需逐项判断）</caption><thead><tr><th>同轮调用组合</th><th>能否并行</th><th>依据</th><th>处理方式</th></tr></thead><tbody><tr><td>查订单 + 查物流（同一订单）</td><td>可以</td><td>两个独立只读查询，无共享写状态</td><td>并发执行，结果按原调用顺序回填</td></tr><tr><td>查订单 + 根据订单结果退款</td><td>不可以</td><td>后者的参数依赖前者结果</td><td>只执行前者；提示模型在拿到结果后再提议退款</td></tr><tr><td>对同一订单两次退款</td><td>不可以</td><td>写冲突与重复扣款风险</td><td>串行 + 幂等键；重复调用返回同一结果或冲突</td></tr><tr><td>两个不同订单的查询</td><td>可以，但限并发</td><td>彼此独立；扇出过大会压垮上游</td><td>信号量限流、逐项超时、总预算封顶</td></tr><tr><td>创建工单 + 给客户发通知</td><td>不可以</td><td>通知内容依赖工单号</td><td>先创建，拿到 id 后再通知</td></tr><tr><td>执行退款 + 读取订单状态</td><td>不可以</td><td>读到的是写前还是写后不确定</td><td>先写后读，保证读到的是一致状态</td></tr></tbody></table></div><p>实现上，建议把“并发执行”与“结果回填”分开：并发只负责把每个调用独立执行成“成功结果或错误载荷”，回填时按模型给出的调用顺序组装，保证提示缓存前缀与审计记录稳定；任何单个调用失败都不应让整轮崩溃——把该调用的错误回填，让模型决定是重试、换工具还是告知用户。下面是一个只用标准库的调度器：用信号量限制并发，用 <code>wait_for</code> 给每个调用设超时，把超时、未注册工具与执行异常统一转换成可回填的 JSON。</p><pre><code>import asyncio
import json

async def run_one(call, handlers, timeout_s, sem):
    async with sem:
        base = {&quot;tool_call_id&quot;: call[&quot;id&quot;]}
        handler = handlers.get(call[&quot;name&quot;])
        if handler is None:
            return {**base, &quot;content&quot;: json.dumps(
                {&quot;ok&quot;: False, &quot;error&quot;: {&quot;code&quot;: &quot;unknown_tool&quot;, &quot;message&quot;: &quot;未注册工具&quot;, &quot;retryable&quot;: False}},
                ensure_ascii=False)}
        try:
            result = await asyncio.wait_for(handler(**call[&quot;arguments&quot;]), timeout=timeout_s)
            return {**base, &quot;content&quot;: json.dumps({&quot;ok&quot;: True, &quot;result&quot;: result}, ensure_ascii=False)}
        except asyncio.TimeoutError:
            return {**base, &quot;content&quot;: json.dumps(
                {&quot;ok&quot;: False, &quot;error&quot;: {&quot;code&quot;: &quot;timeout&quot;, &quot;message&quot;: &quot;工具执行超时&quot;, &quot;retryable&quot;: True}},
                ensure_ascii=False)}
        except Exception as exc:  # 单个工具失败不拖垮整轮
            return {**base, &quot;content&quot;: json.dumps(
                {&quot;ok&quot;: False, &quot;error&quot;: {&quot;code&quot;: &quot;tool_execution_failed&quot;,
                                        &quot;message&quot;: f&quot;{type(exc).__name__}&quot;, &quot;retryable&quot;: False}},
                ensure_ascii=False)}

async def run_parallel(calls, handlers, *, timeout_s=5.0, max_concurrency=4):
    sem = asyncio.Semaphore(max_concurrency)
    return await asyncio.gather(*(run_one(c, handlers, timeout_s, sem) for c in calls))

if __name__ == &quot;__main__&quot;:
    async def get_order(order_id):
        await asyncio.sleep(0.01)
        return {&quot;order_id&quot;: order_id, &quot;status&quot;: &quot;shipped&quot;}

    async def get_logistics(order_id):
        await asyncio.sleep(0.01)
        return {&quot;order_id&quot;: order_id, &quot;carrier&quot;: &quot;示例承运商&quot;}

    calls = [
        {&quot;id&quot;: &quot;call_1&quot;, &quot;name&quot;: &quot;get_order&quot;, &quot;arguments&quot;: {&quot;order_id&quot;: &quot;A-1007&quot;}},
        {&quot;id&quot;: &quot;call_2&quot;, &quot;name&quot;: &quot;get_logistics&quot;, &quot;arguments&quot;: {&quot;order_id&quot;: &quot;A-1007&quot;}},
    ]
    handlers = {&quot;get_order&quot;: get_order, &quot;get_logistics&quot;: get_logistics}
    for row in asyncio.run(run_parallel(calls, handlers)):
        print(row[&quot;tool_call_id&quot;], row[&quot;content&quot;])</code></pre><p>这段调度器的输出顺序与 <code>calls</code> 一致（<code>gather</code> 保序），每条结果都能按 <code>tool_call_id</code> 对上原调用。生产实现还应补上：总时长截止（而不是每个调用各自超时）、并发上限与队列、对写操作的“单飞”互斥、调用次数计入步数预算、以及重复调用的检测——同一个工具拿着完全相同的参数在短时间重复出现，值得在调度层直接返回“已调用过，结果如下”而不是重新执行。并行还会放大“组合风险”：两个各自合法的写调用（例如对同一订单的两笔部分退款）放在同一轮，可能绕过单笔额度；<strong>组合级别的业务校验必须在服务端原子完成</strong>，不能假设模型会替你排队。</p><h2 id="五、流式参数拼接-json-是一段一段长出来的" tabindex="-1">五、流式参数拼接：JSON 是一段一段长出来的 <a class="header-anchor" href="#五、流式参数拼接-json-是一段一段长出来的" aria-label="Permalink to &quot;五、流式参数拼接：JSON 是一段一段长出来的&quot;">​</a></h2><p>流式响应里，工具调用的 <code>arguments</code> 不是一次到达的：它可能被拆成任意片段，有的片段停在转义字符中间，有的停在数字中间，名字与 id 则常常只在首片出现。因此流式工具调用的处理原则只有一条：<strong>先按槽位完整拼接，收到结束信号且 JSON 合法后，再交给校验器；在此之前不解析、不执行、不触发任何副作用</strong>。在前端可以显示“正在准备调用工具…”，但那只是状态提示，不代表调用参数已可用。</p><pre><code>import json

def assemble_tool_calls(events, *, max_arg_chars=20_000):
    &quot;&quot;&quot;events 为适配器归一化后的事件序列；不完整就抛错，绝不返回半截参数。&quot;&quot;&quot;
    slots: dict[int, dict] = {}
    finished = False
    for ev in events:
        kind = ev.get(&quot;type&quot;)
        if kind == &quot;tool_call_start&quot;:
            slots[ev[&quot;index&quot;]] = {&quot;id&quot;: ev[&quot;id&quot;], &quot;name&quot;: ev[&quot;name&quot;], &quot;arguments&quot;: &quot;&quot;}
        elif kind == &quot;tool_args_delta&quot;:
            slot = slots.get(ev[&quot;index&quot;])
            if slot is None:
                raise ValueError(&quot;收到未开始的参数片段&quot;)
            slot[&quot;arguments&quot;] += ev[&quot;delta&quot;]
            if len(slot[&quot;arguments&quot;]) &gt; max_arg_chars:
                raise ValueError(&quot;工具参数超过长度上限，拒绝拼接&quot;)
        elif kind == &quot;finish&quot;:
            if ev.get(&quot;reason&quot;) == &quot;length&quot;:
                raise ValueError(&quot;输出被长度截断，工具参数视为不完整&quot;)
            finished = True
        elif kind == &quot;error&quot;:
            raise RuntimeError(f&quot;流式错误：{ev.get(&#39;message&#39;, &#39;unknown&#39;)}&quot;)
    if not finished:
        raise ValueError(&quot;流结束时未收到 finish 事件&quot;)
    calls = []
    for index in sorted(slots):
        slot = slots[index]
        try:
            arguments = json.loads(slot[&quot;arguments&quot;] or &quot;{}&quot;)
        except json.JSONDecodeError as exc:
            raise ValueError(f&quot;{slot[&#39;name&#39;]} 的参数不是合法 JSON&quot;) from exc
        calls.append({&quot;id&quot;: slot[&quot;id&quot;], &quot;name&quot;: slot[&quot;name&quot;], &quot;arguments&quot;: arguments})
    return calls</code></pre><p>这段代码有意把“不完整”当错误处理：缺少 <code>finish</code>、<code>reason == &quot;length&quot;</code>、参数超长、JSON 非法，都会抛出异常，交给上层决定是重试、要求模型重发，还是终止这一轮。它不负责识别“拼出来的 JSON 看起来像不像完整的”——那是解析器的职责。实际工程里还应注意：不要用“自动补右括号”之类的宽松解析去修复被截断的写操作参数，因为你不知道缺的是金额、订单号还是整个字段；截断的读操作可以重试，截断的写操作必须丢弃。与流式片段打交道的底层累加器（按 provider chunk 的 <code>index</code> 合并、读取 usage）已在<a href="/agent/02-model-interface/01-model-api-messages.html">模型 API 与消息协议</a>给出，本页的版本额外强调了上限、结束信号与拒绝半截参数。</p><p>如果模型在流里同时输出文本与工具调用，文本应当被缓冲而不是立即当作最终回答；真正决定流程的是完整的工具调用。部分厂商在严格模式下对流式工具参数有额外的约束（例如参数必须整体合法或只支持特定的结构化流式形态），是否可用、如何拼接，以官方文档为准。一个保守策略是：<strong>面向用户展示的最终回答用流式；工具调用轮用非流式</strong>，既简单又能避免中途失败导致的重复副作用。</p><h2 id="六、严格模式与校验-语法正确不等于业务合法" tabindex="-1">六、严格模式与校验：语法正确不等于业务合法 <a class="header-anchor" href="#六、严格模式与校验-语法正确不等于业务合法" aria-label="Permalink to &quot;六、严格模式与校验：语法正确不等于业务合法&quot;">​</a></h2><p>JSON Schema 严格模式常被误解成“安全开关”。它真正解决的是“模型输出的形状不可靠”问题：借助受约束的解码，输出更可能满足给定 schema，减少缺字段、类型错、乱加字段之类的格式错误。但它不解决语义与授权问题：schema 只写“金额是整数且 ≤ 1 亿分”，并不会知道这笔订单只付了 100 元、此前已经退了 99 元；schema 只写“order_id 是字符串”，并不会知道这个订单属于当前用户。更现实的是，严格模式支持的关键字通常是 JSON Schema 的子集，数值范围、字符串格式、正则等约束是否由解码器强制执行，不同厂商、不同模型并不一致。</p><div class="table-wrap"><table class="data"><caption>表 5：工具调用的六层校验（越往下越靠近业务，越不能交给模型或 schema 单独保证）</caption><thead><tr><th>层次</th><th>检查什么</th><th>执行者</th><th>失败后的动作</th><th>典型例子</th></tr></thead><tbody><tr><td>协议层</td><td>HTTP 成功、停止原因正常、事件流完整</td><td>适配器 / 客户端</td><td>按错误类型重试或终止</td><td>流中途断开、<code>length</code> 截断</td></tr><tr><td>JSON 语法</td><td>参数能解析为 JSON 对象</td><td>宿主解析器</td><td>回填解析错误；最多重试一次</td><td>参数被截断、尾随逗号</td></tr><tr><td>JSON Schema</td><td>必填、类型、枚举、范围、额外字段</td><td>宿主校验器</td><td>回填字段级错误，让模型修正</td><td><code>limit</code> 传成字符串、缺 <code>order_id</code></td></tr><tr><td>业务规则</td><td>订单存在、状态可退、金额不超剩余可退</td><td>领域服务（原子检查）</td><td>回填业务错误，模型解释或转人工</td><td>已退 99 元仍退 100 元</td></tr><tr><td>权限与政策</td><td>租户、角色、额度、是否需要审批</td><td>策略层 / 审批流</td><td>拒绝或转人工；不交给模型改参数</td><td>用户要求退他人订单</td></tr><tr><td>事实一致性</td><td>最终回答里的数字与证据一致</td><td>断言 / 评审 / 校验脚本</td><td>拦截回答、重试或人工复核</td><td>工具结果 25%，回答写 40%</td></tr></tbody></table></div><p>校验器可以手写一个覆盖常用子集的实现，生产环境更推荐成熟的 JSON Schema 库或 Pydantic 等模型库。下面这个标准库版本只处理 <code>type</code>、<code>required</code>、<code>enum</code>、<code>minimum</code>、<code>maximum</code>、<code>additionalProperties</code> 与基本嵌套对象，用来演示“字段级错误信息如何产生”；它的价值不在完备，而在于<strong>错误信息要能被模型读懂并据此修复</strong>。</p><pre><code>def validate_arguments(schema: dict, args: object) -&gt; list[str]:
    &quot;&quot;&quot;覆盖本页示例用到的 JSON Schema 子集；嵌套与联合类型请使用成熟库。&quot;&quot;&quot;
    if not isinstance(args, dict):
        return [&quot;arguments 必须是 JSON 对象&quot;]
    errors: list[str] = []
    props = schema.get(&quot;properties&quot;, {})
    for key in schema.get(&quot;required&quot;, []):
        if key not in args:
            errors.append(f&quot;缺少必填参数 {key}&quot;)
    for key, value in args.items():
        spec = props.get(key)
        if spec is None:
            if schema.get(&quot;additionalProperties&quot;) is False:
                errors.append(f&quot;不允许的参数 {key}&quot;)
            continue
        kind = spec.get(&quot;type&quot;)
        if kind == &quot;string&quot; and not isinstance(value, str):
            errors.append(f&quot;{key} 应为 string&quot;)
        elif kind == &quot;integer&quot; and (not isinstance(value, int) or isinstance(value, bool)):
            errors.append(f&quot;{key} 应为 integer&quot;)
        elif kind == &quot;number&quot; and (not isinstance(value, (int, float)) or isinstance(value, bool)):
            errors.append(f&quot;{key} 应为 number&quot;)
        if &quot;enum&quot; in spec and value not in spec[&quot;enum&quot;]:
            errors.append(f&quot;{key} 只能是 {spec[&#39;enum&#39;]}&quot;)
        if &quot;minimum&quot; in spec and isinstance(value, (int, float)) and value &lt; spec[&quot;minimum&quot;]:
            errors.append(f&quot;{key} 不能小于 {spec[&#39;minimum&#39;]}&quot;)
        if &quot;maximum&quot; in spec and isinstance(value, (int, float)) and value &gt; spec[&quot;maximum&quot;]:
            errors.append(f&quot;{key} 不能大于 {spec[&#39;maximum&#39;]}&quot;)
    return errors

if __name__ == &quot;__main__&quot;:
    schema = {&quot;type&quot;: &quot;object&quot;, &quot;additionalProperties&quot;: False,
              &quot;required&quot;: [&quot;expression&quot;], &quot;properties&quot;: {&quot;expression&quot;: {&quot;type&quot;: &quot;string&quot;}}}
    print(validate_arguments(schema, {&quot;expr&quot;: &quot;1/0&quot;}))
    # [&#39;缺少必填参数 expression&#39;, &#39;不允许的参数 expr&#39;]</code></pre><p>修复（repair）要讲节制。<strong>只让模型改参数，不让模型改事实</strong>：错误信息里给出字段名、期望类型/范围、允许值即可，不要暗示“你看着改一个能过的值”。<strong>限制修复次数</strong>：同一调用 id 最多再试一次，仍失败就把它当业务失败回填，并让 Agent 转人工或说明原因；无限修复循环既烧钱又容易把错误金额“修”成另一个错误金额。<strong>不要自动把 <code>&quot;100&quot;</code> 转成 <code>100</code> 或把 <code>999999</code> 截到上限</strong>——类型强转与静默截断会掩盖模型对单位的误解，写操作尤其危险；可以在 schema 层统一单位与类型，把规范化限制在无歧义且无副作用的字段（如去首尾空格）。若 JSON 语法都解析不了，仍可以带着原调用的 <code>tool_call_id</code> 回填一条 <code>invalid_json</code> 工具消息；只有在连调用 id 都拿不到（例如结构化输出模式下整段 JSON 坏了）时，才退回“请重新输出”的 user 消息。</p><h2 id="七、把错误回填给模型-可读、可行动、可重试" tabindex="-1">七、把错误回填给模型：可读、可行动、可重试 <a class="header-anchor" href="#七、把错误回填给模型-可读、可行动、可重试" aria-label="Permalink to &quot;七、把错误回填给模型：可读、可行动、可重试&quot;">​</a></h2><p>工具失败时，最省事也最糟的做法是抛异常、返回空字符串，或把 <code>str(exc)</code> 原样塞回去。模型看到 <code>KeyError: &#39;order_id&#39;</code> 不知道怎么改；看到空结果会以为“查无此单”；看到一大段堆栈既读不懂，又可能把内部路径和密钥带进上下文。更好的做法是把错误当成<strong>给模型看的 API 文档</strong>：在统一的工具消息里返回结构化载荷，包含稳定的错误码、人话说明、字段级细节、下一步提示，以及“是否值得重试”。</p><div class="table-wrap"><table class="data"><caption>表 6：建议的错误码与回填策略（<code>retryable</code> 表示模型侧可修正或可换路径，不代表宿主应无限重试）</caption><thead><tr><th>错误码</th><th>触发条件</th><th>回填要点</th><th>建议下一动作</th><th>谁处理</th></tr></thead><tbody><tr><td><code>unknown_tool</code></td><td>调用了未注册工具</td><td>列出可用工具名</td><td>从清单中选择正确工具</td><td>模型修正，不重试原调用</td></tr><tr><td><code>invalid_arguments</code></td><td>缺字段、类型错、越界、额外字段</td><td>字段名 + 期望值 + 当前值</td><td>只改参数后重试一次</td><td>模型修正</td></tr><tr><td><code>not_found</code></td><td>订单、文件、记录不存在</td><td>查询条件与可用的近似结果</td><td>换查询条件或向用户确认</td><td>模型决定</td></tr><tr><td><code>permission_denied</code></td><td>越权、跨租户、无审批权限</td><td>拒绝原因与可走的申请路径</td><td>不得换参数重试</td><td>宿主拒绝；必要时转人工</td></tr><tr><td><code>approval_required</code></td><td>金额或风险超过阈值</td><td>待审批内容、审批编号、状态</td><td>等待人工审批后再执行</td><td>宿主 / HITL 流程</td></tr><tr><td><code>conflict</code></td><td>状态已变化、重复提交、版本冲突</td><td>当前状态与操作前状态</td><td>重新读取状态后决定</td><td>模型重查；宿主保证幂等</td></tr><tr><td><code>rate_limited</code> / <code>timeout</code></td><td>上游限流、执行超时</td><td>是否可重试、建议等待时间</td><td>宿主有限重试；模型暂缓</td><td>宿主优先；仍失败再回填</td></tr><tr><td><code>upstream_error</code></td><td>第三方 5xx、依赖不可用</td><td>错误摘要与 request id</td><td>降级或稍后重试；不反复轰炸</td><td>宿主</td></tr><tr><td><code>policy_blocked</code></td><td>安全策略、内容规则、风控拦截</td><td>规则类别与合规说明</td><td>停止该动作，说明原因</td><td>宿主终止</td></tr></tbody></table></div><p>错误载荷不要写“请重试”这种空话，而要写清“改哪里、改成什么范围、为什么不行”。下面的对照展示同一个业务失败的两种回填方式：左边既没有可操作信息，又泄露了实现细节；右边让模型知道金额单位、剩余额度与下一步，同时不暴露 SQL、堆栈与内部账号。</p><pre><code>// 不要这样回填：模型无法行动，还可能泄露内部信息
{&quot;error&quot;: &quot;Traceback (most recent call last):\\n  File \\&quot;/srv/refund/service.py\\&quot;, line 88 ...&quot;}

// 建议的回填：作为 tool 消息的 content 字符串（Anthropic 风格可放入 tool_result 并标记 is_error）
{
  &quot;ok&quot;: false,
  &quot;error&quot;: {
    &quot;code&quot;: &quot;refund_exceeds_remaining&quot;,
    &quot;message&quot;: &quot;退款金额 10000 分超过订单 A-1007 的剩余可退金额 100 分&quot;,
    &quot;details&quot;: {&quot;order_id&quot;: &quot;A-1007&quot;, &quot;requested_cents&quot;: 10000, &quot;remaining_cents&quot;: 100},
    &quot;hint&quot;: &quot;请先向用户确认是否只退剩余 100 分，或取消本次退款；不要直接再次调用 refund_order。&quot;,
    &quot;retryable&quot;: false,
    &quot;request_id&quot;: &quot;req_01JABC&quot;
  }
}</code></pre><p>还有两个边界需要明确。第一，<strong>“模型可修正”与“宿主该重试”不是一回事</strong>：参数写错应该回填给模型；429 与短暂 5xx 属于宿主传输层的事，应在客户端重试预算内消化，只有确实无法恢复时才作为工具错误告知模型。第二，<strong>错误回填不能绕过权限拒绝</strong>：如果策略层判定越权，模型说“那换个订单号”也不能继续尝试，宿主应终止该分支，必要时转人工；不要用“再试一次”把拒绝变成可探索的空间。错误载荷同样要控制长度：截断超长堆栈、去掉 HTML 错误页、对路径与邮箱等做脱敏，保留 <code>code</code>、<code>message</code>、<code>hint</code> 与 <code>request_id</code> 即可。</p><h2 id="八、结构化输出-共享-schema-的另一条路径" tabindex="-1">八、结构化输出：共享 schema 的另一条路径 <a class="header-anchor" href="#八、结构化输出-共享-schema-的另一条路径" aria-label="Permalink to &quot;八、结构化输出：共享 schema 的另一条路径&quot;">​</a></h2><p>工具调用与结构化输出经常被放在一起讨论，因为它们共享同一件事：<strong>让模型按给定 schema 产出结构化数据</strong>。区别在于执行契约：工具调用表达的是“请宿主做一件事，我等你结果”，通常发生在一个循环里；结构化输出表达的是“这次生成的结果就是最终数据”，通常用于抽取、分类、路由、打分、表单填充、查询改写等不需要宿主执行动作的任务。两者也可以互相模拟：用“强制调用一个只读工具”来拿结构化数据，或者用“结构化输出”让宿主自己执行动作——但前者会多出一个无意义的工具结果回填，后者则失去了工具调用自带的停止语义、错误回填与多步循环支持。选择原则很简单：<strong>要改变外部状态或需要外部信息，用工具调用；只是把输入变成受约束的数据，用结构化输出</strong>。</p><div class="table-wrap"><table class="data"><caption>表 7：什么时候用工具调用、什么时候用结构化输出</caption><thead><tr><th>任务</th><th>推荐形态</th><th>理由</th></tr></thead><tbody><tr><td>查订单、读文件、发邮件、退款</td><td>工具调用</td><td>需要外部状态与执行结果；可回填错误、可审计</td></tr><tr><td>从工单中抽取类别、紧急度、订单号</td><td>结构化输出</td><td>无副作用，一次生成；schema 明确枚举</td></tr><tr><td>根据问题选择处理队列或路由</td><td>结构化输出（或强制路由工具）</td><td>输出是单次分类；用枚举比自由文本稳</td></tr><tr><td>先检索证据、再生成带引用的回答</td><td>工具调用 + 结构化输出组合</td><td>工具负责取证据，最终回答可再用 schema 约束引用字段</td></tr><tr><td>需要用户确认后才执行写操作</td><td>工具调用 + 人工审批</td><td>审批是宿主流程，不是 schema 能表达的</td></tr><tr><td>长文本总结、解释、对话回答</td><td>纯文本（可选流式）</td><td>嵌套 JSON 反而伤害可读性；必要时另出引用结构</td></tr></tbody></table></div><p>结构化输出也有几种实现形态：一种只保证“输出是合法 JSON”（常称 JSON mode），但字段与类型仍可能漂移；一种允许传入 JSON Schema，在解码时约束形状（有的厂商称为 Structured Outputs 或 strict JSON schema）；还有一种是工具调用的特例。不同厂商对 <code>response_format</code> 这类参数的命名、是否支持 schema、支持哪些 JSON Schema 关键字、是否有拒绝字段，都不相同。下面用 OpenAI 风格的请求形状示意，重点不在字段名，而在最后一行的“<strong>拿到之后仍在本地校验</strong>”：即使开了严格模式，解析失败、拒绝、schema 漂移与业务不一致仍要处理。</p><pre><code>import json

TICKET_SCHEMA = {
    &quot;type&quot;: &quot;object&quot;,
    &quot;additionalProperties&quot;: False,
    &quot;required&quot;: [&quot;category&quot;, &quot;urgency&quot;, &quot;order_id&quot;, &quot;summary&quot;],
    &quot;properties&quot;: {
        &quot;category&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;enum&quot;: [&quot;billing&quot;, &quot;shipping&quot;, &quot;refund&quot;, &quot;other&quot;]},
        &quot;urgency&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;enum&quot;: [&quot;low&quot;, &quot;normal&quot;, &quot;high&quot;]},
        &quot;order_id&quot;: {&quot;type&quot;: &quot;string&quot;},
        &quot;summary&quot;: {&quot;type&quot;: &quot;string&quot;},
    },
}

def build_request(model: str, ticket_text: str) -&gt; dict:
    # 字段形状按 OpenAI 风格示意；是否支持 strict 与哪些关键字，以官方文档为准
    return {
        &quot;model&quot;: model,
        &quot;messages&quot;: [
            {&quot;role&quot;: &quot;system&quot;, &quot;content&quot;: &quot;从工单中抽取字段。没有把握时 order_id 留空字符串，不要编造；摘要不超过 80 字。&quot;},
            {&quot;role&quot;: &quot;user&quot;, &quot;content&quot;: ticket_text},
        ],
        &quot;response_format&quot;: {&quot;type&quot;: &quot;json_schema&quot;, &quot;json_schema&quot;: {
            &quot;name&quot;: &quot;ticket&quot;, &quot;strict&quot;: True, &quot;schema&quot;: TICKET_SCHEMA}},
    }

def parse_ticket(raw_text: str) -&gt; dict:
    data = json.loads(raw_text)
    errors = validate_arguments(TICKET_SCHEMA, data)   # 复用上一节的校验器
    if errors:
        raise ValueError(&quot;; &quot;.join(errors))
    return data</code></pre><p>结构化输出有几个容易忽略的细节。<strong>必填与空值</strong>：严格模式常要求所有字段都在 <code>required</code> 中，缺省字段可能不被允许；与其让模型猜一个假值，不如把字段设计成可空并明确“未知填 null / 空字符串”。<strong>拒绝与安全过滤</strong>：模型可能返回拒绝信号或空内容，解析前先检查停止原因与原始响应，不要把拒绝文本当 JSON 去解析。<strong>流式</strong>：结构化 JSON 的流式片段不一定能逐段解析，若 UI 需要流式展示，建议先把数据当纯文本流，或在完整结束后再解析；不要用“边流边 <code>json.loads</code>”的方式处理关键数据。<strong>重试</strong>：schema 解析失败时，把校验错误作为修正提示重试一次，仍失败就降级为人工或默认路由；不要反复采样同一个模型直到“撞对”。<strong>本地校验</strong>：schema 校验与业务校验都要做，尤其当模型会输出金额、订单号、收件人这类高风险字段时；引用与证据字段最好能回查。</p><h2 id="九、失效反例-schema-合法-却多退了-99-元" tabindex="-1">九、失效反例：schema 合法，却多退了 99 元 <a class="header-anchor" href="#九、失效反例-schema-合法-却多退了-99-元" aria-label="Permalink to &quot;九、失效反例：schema 合法，却多退了 99 元&quot;">​</a></h2><p><strong>现象</strong>：一个售后 Agent 在测试环境“退款 100 元”的用例上通过了，上线后却出现一笔订单累计退款超过实付金额。这是一笔 100.00 元的订单，此前已经成功退款 99.00 元；用户说“那 1 块钱也退了吧”，模型在上下文里看到的是“100 元订单”，输出了 <code>refund_order</code> 调用，<code>amount_cents</code> 为 10000（100 元）。schema 只要求 <code>1 ≤ amount_cents ≤ 100000000</code>，完全合法；工具描述写着“不得超过剩余可退金额”，但服务端只校验了“单笔不超过订单实付”，于是又退了 100 元，累计退款 199 元。<strong>根因</strong>：把 schema 校验和工具描述当成了业务约束；剩余可退金额既没出现在查询结果里，也没在写操作里做原子校验；模型看到的是旧摘要中的“100 元订单”，而不是权威的剩余额度。<strong>验证</strong>：重放这条轨迹，打印 <code>paid_cents</code>、<code>refunded_cents</code>、<code>amount_cents</code> 与退款后的累计值，断言 <code>refunded_cents + amount_cents ≤ paid_cents</code>；同时在工具返回里检查是否带权威的 <code>remaining_refundable_cents</code>。此类断言应进入回归集，而不是只测“是否调用了 refund_order”。<strong>对策</strong>：第一，服务端执行退款时，在同一事务里读取并检查累计已退 + 本次金额，且用调用 id 做幂等，防止重复提交；第二，查询订单的返回中带上 <code>remaining_refundable_cents</code>，工具描述明确要求模型“退款前先读剩余可退金额”；第三，把 <code>maximum</code> 动态写进 schema 或做二次校验，但不能只依赖它；第四，超过阈值的退款走人工审批；第五，对“部分退款后再次退款”的用例做专项评测。</p><p>这个反例的教训可以推广成一句检查规则：<strong>任何有副作用的工具，其安全边界必须由服务端在写入时原子检查，不能由 schema、提示词或模型记忆来保证。</strong> 同类的失效模式还有：把 <code>amount_cents</code> 的单位理解成元，导致退错数量级；商品数量字段没有上限，模型传入 999；只校验了“单笔不超过库存”，没有校验并发扣减后的总库存。它们的共同点是形状合法、语义错误，只有把业务规则落到代码与测试里才拦得住。</p><p>另一个值得单独说的反例是“宽松修复”。某实现为了“提高成功率”，在流式参数被截断时自动补上缺失的引号与右括号，再用正则抠出能解析的部分；结果一次 <code>finish_reason=length</code> 的调用被补成了 <code>{&quot;order_id&quot;: &quot;A-1007&quot;, &quot;amount_cents&quot;: 100}</code>，原本没说完的金额被当成了 100 分。截断意味着缺失的内容不可知，正确动作是丢弃这次调用、提高输出上限或缩短输入后重试，而不是“修复”它。<strong>拒绝不完整参数</strong>应当写进单元测试：构造缺 <code>finish</code>、<code>reason=length</code>、参数超长、JSON 断在中间的流，断言拼接器抛错且执行器未被调用。</p><h2 id="十、检查清单" tabindex="-1">十、检查清单 <a class="header-anchor" href="#十、检查清单" aria-label="Permalink to &quot;十、检查清单&quot;">​</a></h2><ol class="steps"><li><strong>一个工具一个意图</strong>：名字动宾清晰、描述写明何时用/何时不用、参数单位与枚举进 schema；没有 <code>run_sql</code>、<code>shell</code> 这类万能入口。</li><li><strong>身份与授权不进参数</strong>：租户、用户、角色、幂等键由宿主注入；模型传入的 id 必须经过归属校验。</li><li><strong>严格模式不是安全边界</strong>：schema 校验之外，业务规则在服务端原子执行；写操作有幂等与审计。</li><li><strong>调用策略显式</strong>：哪些步骤必须调用、哪些禁止调用、是否允许并行；协议违例（该调不调、不该调却调）有明确处理与重试上限。</li><li><strong>并行只给独立调用</strong>：依赖、写冲突、审批链上的调用串行；并发有上限、超时、错误隔离与顺序稳定的回填。</li><li><strong>流式只在完整后执行</strong>：参数拼完、结束信号正常、JSON 与 schema 通过才执行；截断、超长、错误事件一律拒绝。</li><li><strong>错误可行动</strong>：统一错误码、字段级 details、hint 与 retryable；不泄漏堆栈、密钥、内部路径；宿主该重试的限流不丢给模型。</li><li><strong>修复有节制</strong>：最多一次修正；不静默强转或截断业务值；修复失败走降级或转人工。</li><li><strong>结构化输出要本地校验</strong>：区分 JSON mode 与 schema 约束；处理拒绝、空内容与解析失败；必填/可空设计避免模型编造。</li><li><strong>回归集覆盖语义失败</strong>：至少包含“schema 合法但业务非法”、单位误解、部分退款、重复提交、截断参数与越权尝试。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul><li><a href="/agent/02-model-interface/01-model-api-messages.html">模型 API 与消息协议</a>：tool_calls 与 tool 消息的配对、流式累加器与停止原因归一化。</li><li><a href="/agent/02-model-interface/03-prompt-design-for-agents.html">Agent 的提示词设计</a>：工具使用规则、停止条件与安全策略应该写在系统提示的哪一层。</li><li><a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环：感知、决策、行动、反馈</a>：工具调用如何进入循环，以及步数、重试与重复闸门。</li><li><a href="/agent/03-agent-runtime/02-tool-design.html">工具设计：Schema、粒度、错误与幂等</a>：从工具本身出发的粒度、幂等与审计设计。</li><li><a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">Agent 安全：提示注入、权限与数据外泄</a>：工具参数被注入内容影响时，宿主侧如何设防。</li><li><a href="/agent/07-projects/01-minimal-agent-from-scratch.html">从零实现一个最小 Agent（Python）</a>：把 schema 注册、校验、错误回填写成可运行代码。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>以下资料用于支撑本页的工具调用机制、schema 设计、错误回填与结构化输出方法；接口字段、严格模式支持范围、事件形态与限制会随厂商与版本变化，以官方文档为准（截至 2026-12）。</p><ul><li><strong>A</strong> OpenAI 开发者文档：Function calling、Structured outputs、JSON mode 与工具 schema 指南（<a href="https://platform.openai.com/docs">platform.openai.com/docs</a>，截至 2026-12 可访问）。本页的 schema 与请求形状按公开文档改写作示意，字段名以官方为准。</li><li><strong>A</strong> Anthropic 开发者文档：Tool use（<code>tool_use</code> / <code>tool_result</code>、工具选择等）与流式文档（<a href="https://docs.claude.com/">docs.claude.com</a>，截至 2026-12 可访问）。</li><li><strong>A</strong> Google AI for Developers：Gemini API 文档中 function calling 与结构化输出（JSON schema）相关章节（<a href="https://ai.google.dev/gemini-api/docs">ai.google.dev/gemini-api/docs</a>，截至 2026-12 可访问）。</li><li><strong>C</strong> JSON Schema，<em>Draft 2020-12</em> 规范（<a href="https://json-schema.org/specification">json-schema.org</a>）：类型、枚举、范围、<code>additionalProperties</code> 等关键字的语义来源；各厂商支持的是其子集。</li><li><strong>B</strong> Anthropic，<em>Building effective agents</em>（2024-12，<a href="https://www.anthropic.com/research/building-effective-agents">anthropic.com</a>）：工具与循环的分层、简单优先的工程原则。</li><li><strong>B</strong> OpenAI Cookbook：Function calling 与 Structured outputs 的示例与最佳实践（<a href="https://cookbook.openai.com/">cookbook.openai.com</a>，截至 2026-12 可访问）。</li><li><strong>C</strong> Patil, S. G. 等，<em>Gorilla: Large Language Model Connected with Massive APIs</em>（arXiv:2305.15334，2023）：早期 API 调用模型与参数生成的研究。</li><li><strong>D</strong> 本页的校验器、并发调度、流式拼接器与错误码表为工程示意；第 1/2 节工具 schema、第 9 节退款反例（100 元订单、已退 99 元、误退 100 元）均为构造示例，不代表任何实际系统或厂商数据。</li></ul><p><strong>边界声明</strong>：严格模式与 schema 只能降低格式错误概率，不能替代授权、业务校验、幂等与审计；任何能改变外部状态的工具都应在服务端做最终判定。本页不评价具体模型的工具调用能力或基准排名，也不引用任何厂商报价；接入前请核对所用模型版本的官方文档与限制。</p>`,59)])])}const h=o(r,[["render",u]]);export{m as __pageData,h as default};
