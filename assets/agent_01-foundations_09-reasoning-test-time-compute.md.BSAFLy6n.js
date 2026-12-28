import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const k=JSON.parse('{"title":"推理模型与测试时计算：思考预算、收益递减与选型边界","description":"推理模型把“想多久”变成了可计价的 token 预算。本文拆解 reasoning.effort 与 budget_tokens 的接口差异、思考 token 的计量与可见性，用收益递减模型和可运行 Demo 算出三类任务的最优思考量，并给出评测、止损与上线检查清单。","frontmatter":{"title":"推理模型与测试时计算：思考预算、收益递减与选型边界","description":"推理模型把“想多久”变成了可计价的 token 预算。本文拆解 reasoning.effort 与 budget_tokens 的接口差异、思考 token 的计量与可见性，用收益递减模型和可运行 Demo 算出三类任务的最优思考量，并给出评测、止损与上线检查清单。","outline":[2,3]},"headers":[],"relativePath":"agent/01-foundations/09-reasoning-test-time-compute.md","filePath":"agent/01-foundations/09-reasoning-test-time-compute.md","lastUpdated":1798321525000}'),r={name:"agent/01-foundations/09-reasoning-test-time-compute.md"};function s(d,t,i,l,p,c){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 01 Agent 基础 · 推理经济学</div><h1>推理模型与测试时计算：思考预算、收益递减与选型边界</h1><p class="doc-lead"> 回答“退款到账要几天”几乎不需要思考，规划一次跨系统对账却值得多想几十秒。推理模型把“想多久”变成了显式参数，每一项都在为测试时计算定价。本文拆解这些参数的计量方式与可见性，用收益递减模型和可运行 Demo 算清什么任务该多想、该想多少，以及如何止损与验收。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-FND-09</span><span class="chip">维度：01 · Agent 基础</span><span class="chip tone-brand">对象：推理模型选型 / Agent 预算设计</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>思考不是免费的质量保证金</strong>：它同时消耗输出 token、首响延迟与用户耐心，换来的只是边际递减的成功率。</li><li><strong>思考不能替代事实</strong>：缺证据或工具权限时，更长的推理链只会把猜测写得更长。</li><li><strong>预算按任务算，不按调用设</strong>：一个任务可能调用模型十几次，失控常发生在第 4 到第 7 步。</li></ul></div><h2 id="一、思考不是美德-而是一项预算" tabindex="-1">一、思考不是美德，而是一项预算 <a class="header-anchor" href="#一、思考不是美德-而是一项预算" aria-label="Permalink to &quot;一、思考不是美德，而是一项预算&quot;">​</a></h2><p>用户问“退货地址是什么”，答案在知识库里，模型只需一次准确抽取；用户说“把三月的回款和账单对一遍，找出差异并给建议”，模型要先理解口径、决定查哪些表、解释差异、判断是否重试。前者多思考 2,000 token 通常不会更准；后者不思考，往往在第一处口径假设上就错。</p><p>工程上把“多想一会儿”称为测试时计算（test-time compute）：模型在给出最终动作前，用额外的前向计算换更高质量。它与扩大参数规模是两条杠杆。Snell 等人 2024 年的工作比较了二者，结论并非“多想永远更好”，而是“在合适难度上按合适方式分配测试时计算，可以比单纯扩大模型更划算”。关键词有两个：<strong>合适难度</strong>、<strong>合适方式</strong>。</p><p>所以，“开最高思考强度”不是可以安心交付的默认值，而是未经优化的策略。决定是否多想，至少要回答：一次做错的代价多大？多花 k 个思考 token 能把成功率提高多少？同样的钱花在检索、验证器或换模型上是否更值？它们分别对应错误成本、收益曲线与机会成本。</p><h2 id="二、推理模型在接口上多出来的东西" tabindex="-1">二、推理模型在接口上多出来的东西 <a class="header-anchor" href="#二、推理模型在接口上多出来的东西" aria-label="Permalink to &quot;二、推理模型在接口上多出来的东西&quot;">​</a></h2><p>推理模型在输出最终回答前，会先生成内部推理 token，按输出 token 计费，但<strong>不一定原样返回</strong>：有的只给推理摘要，有的完全不暴露内容，只在用量里报告数量。因此接口层有三处差异必须处理。</p><p>第一是<strong>预算字段</strong>。OpenAI Responses API 用 <code>reasoning.effort</code> 指导思考程度，取值随模型而异，可能包括 none、minimal、low、medium、high、xhigh、max；有的模型默认 medium，有的不接受 none 并返回 400。Anthropic 的手动模式用 <code>thinking: {type: &quot;enabled&quot;, budget_tokens: N}</code>，文档要求 N 至少 1,024 且小于 <code>max_tokens</code>；较新模型则转向自适应思考，旧参数在部分模型上会被拒。<strong>两者不可按字符串直接互换</strong>：一个是离散强度，一个是 token 上限。</p><p>第二是<strong>输出上限的重新理解</strong>。过去 <code>max_tokens</code> 大致等于“回答最长多少字”；推理模型下，它要同时装下思考、最终回答与工具调用参数。只留 800 token 而模型思考了 900 token，结果可能是没有可见回答、工具参数被截断，或以长度原因结束。检查器必须区分“任务完成”“达到步数上限”“输出预算耗尽”，不能都当成“模型不配合”。</p><p>第三是<strong>用量账本</strong>。多数厂商会在 usage 中单独给出 reasoning token，但字段名、流式返回方式、是否计入输出 token 都要以当前文档为准。下面结构仅作示意，重点是把输入、输出、思考 token、停止原因和耗时一起写进日志。</p><pre><code>{
  &quot;model&quot;: &quot;provider-reasoning-model&quot;,
  &quot;input&quot;: &quot;核对 2026-03 账单与回款记录，列出差异并给出处理建议&quot;,
  &quot;reasoning&quot;: { &quot;effort&quot;: &quot;medium&quot; },
  &quot;max_output_tokens&quot;: 6000
}
{
  &quot;status&quot;: &quot;completed&quot;,
  &quot;usage&quot;: {
    &quot;input_tokens&quot;: 1840,
    &quot;output_tokens&quot;: 3276,
    &quot;output_tokens_details&quot;: { &quot;reasoning_tokens&quot;: 2810 }
  }
}</code></pre><p>如果只能看到“这次花了多少 token”，却看不到其中多少是思考、模型为什么停止，成本归因与故障定位就无从谈起。把思考 token 与停止原因写进每轮 trace，往往比换一个更强的模型更快见效。</p><h2 id="三、测试时计算的四种花法" tabindex="-1">三、测试时计算的四种花法 <a class="header-anchor" href="#三、测试时计算的四种花法" aria-label="Permalink to &quot;三、测试时计算的四种花法&quot;">​</a></h2><p>“多想”至少有四种实现：单链思考（一次调用内多想 k 个 token）、自洽投票（采样 n 次后对最终答案表决）、最佳 N 验证（采样后用验证器挑选）、交替工具（思考与工具调用交错并保留推理状态）。混在一起讨论，就会出现“加了投票没变好”“effort 开到 high 还是错”这类无法归因的争论。</p><div class="table-wrap"><table class="data"><caption>表 1 · 四种测试时计算策略的适用边界（成本倍数为相对单次调用的粗略量级，不含工具与排队）</caption><thead><tr><th>策略</th><th>机制</th><th>成本</th><th>最适合</th><th>常见失效</th></tr></thead><tbody><tr><td>单链思考</td><td>一次调用内生成更长推理链</td><td>约 1 倍调用，思考 token 线性增长</td><td>步骤明确、需规划与解释的中等难度任务</td><td>缺事实时“想得更长”；几百 token 后收益递减</td></tr><tr><td>自洽投票</td><td>多种子采样，对结构化答案多数表决</td><td>约 n 倍输出成本与延迟</td><td>答案可枚举、错误相对独立（分类、计算、抽取）</td><td>系统性偏差下一致地错；开放式答案无法表决</td></tr><tr><td>最佳 N 验证</td><td>采样 n 个候选，用测试或校验器挑选</td><td>约 n 倍生成 + 验证成本</td><td>可自动验证的任务（代码测试、数值校验、schema）</td><td>验证器弱于生成器时只挑出“看起来对”的错答案</td></tr><tr><td>交替工具</td><td>思考与工具调用交错，用外部结果校正</td><td>思考 token + 工具调用 + 多轮上下文</td><td>信息不在模型内、需查库或运行代码的任务</td><td>把“再查一次”当“再想一次”；推理状态丢失</td></tr></tbody></table></div><p>一个容易忽略的事实是：<strong>验证器往往比额外思考更便宜</strong>。与其再想 4,000 token，不如先输出结构化差异，再用确定性规则核对。</p><h2 id="四、收益递减-算清-多想-的账" tabindex="-1">四、收益递减：算清“多想”的账 <a class="header-anchor" href="#四、收益递减-算清-多想-的账" aria-label="Permalink to &quot;四、收益递减：算清“多想”的账&quot;">​</a></h2><p>用一个说明性的边际收益递减模型，把直觉变成可比较的数字。设不思考时成功率为 p0，投入 k 个思考 token 后为 p(k)，收益递减常数为 K：</p><pre><code>p(k)        = 1 - (1 - p0) × e^(-k / K)
期望总成本(k) = C_token × k + C_wait × (L0 + t × k / 1000) + (1 - p(k)) × C_error
盈亏平衡错误代价 C* = (C_token × k + C_wait × t × k / 1000) / (p(k) - p0)</code></pre><p>其中 <code>C_token</code> 是每个思考 token 的边际成本，<code>C_wait</code> 是用户等待每秒的折算成本，<code>L0</code> 是不思考时的基础延迟，<code>t</code> 是每千个思考 token 增加的秒数，<code>C_error</code> 是一次错误的返工、赔付或信任损失。<code>C*</code> 的含义很实用：<em><em>如果一次错误的代价低于 C</em>，就不该花这 k 个 token</em>*。这个模型逼团队说清错误值多少钱、基线成功率多少、收益曲线长什么样；现实中 p(k) 还受难度、工具质量、上下文影响，延迟也包含排队与工具调用，所以应实测几个档位后再选，而不是照搬“推荐 effort”。</p><h2 id="五、可运行-demo-三类任务的最优思考量" tabindex="-1">五、可运行 Demo：三类任务的最优思考量 <a class="header-anchor" href="#五、可运行-demo-三类任务的最优思考量" aria-label="Permalink to &quot;五、可运行 Demo：三类任务的最优思考量&quot;">​</a></h2><p>下面的脚本只依赖 Python 标准库。它把三个典型任务放进同一成本模型，比较五个思考档位，并计算相对“不思考”的盈亏平衡错误代价。所有单价与等待成本都是示例参数，不对应任何厂商报价。</p><pre><code>import math
# 全部为示例参数（元/秒/token），不代表任何厂商报价
TOKEN_COST = 0.00004
MS_PER_TOKEN = 6
WAIT_COST = 0.003
BASE_LATENCY = 1.1
EFFORTS = [0, 256, 1024, 4096, 8192]
TASKS = [
    (&quot;工单分类&quot;, 0.97, 120, 2.0),
    (&quot;跨表对账&quot;, 0.60, 1000, 80.0),
    (&quot;多工具调研&quot;, 0.45, 1500, 300.0),
]
def p_ok(p0, k, K):
    return 1 - (1 - p0) * math.exp(-k / K)
def expected_total(p0, K, k, error_cost):
    ok = p_ok(p0, k, K)
    token_cost = TOKEN_COST * k
    wait_cost = WAIT_COST * (k * MS_PER_TOKEN / 1000)
    error_loss = (1 - ok) * error_cost
    return ok, token_cost, wait_cost, error_loss, token_cost + wait_cost + error_loss
for name, p0, K, error_cost in TASKS:
    print(f&quot;[{name}] 基础成功率 {p0:.0%}，一次错误代价 {error_cost:.0f} 元&quot;)
    print(&quot;  k    成功率   思考成本  等待成本  错误损失   期望总成本&quot;)
    best = None
    for k in EFFORTS:
        ok, tc, wc, el, total = expected_total(p0, K, k, error_cost)
        if best is None or total &lt; best[1]:
            best = (k, total)
        print(f&quot;  {k:&lt;4} {ok:7.1%} {tc:9.3f} {wc:9.3f} {el:9.2f} {total:11.2f}&quot;)
    print(f&quot;  -&gt; 最优思考量 k = {best[0]}，期望总成本 {best[1]:.2f} 元&quot;)
    thresholds = []
    for k in EFFORTS[1:]:
        gain = p_ok(p0, k, K) - p0
        extra = TOKEN_COST * k + WAIT_COST * (k * MS_PER_TOKEN / 1000)
        thresholds.append(f&quot;k={k}: {extra / gain:.2f} 元&quot;)
    print(&quot;  -&gt; 盈亏平衡错误代价: &quot; + &quot;；&quot;.join(thresholds))</code></pre><p>实际运行输出（Python 3.12，仅标准库）如下：</p><pre><code>[工单分类] 基础成功率 97%，一次错误代价 2 元
  k    成功率   思考成本  等待成本  错误损失   期望总成本
  0      97.0%     0.000     0.000      0.06        0.06
  256    99.6%     0.010     0.005      0.01        0.02
  1024  100.0%     0.041     0.018      0.00        0.06
  4096  100.0%     0.164     0.074      0.00        0.24
  8192  100.0%     0.328     0.147      0.00        0.48
  -&gt; 最优思考量 k = 256，期望总成本 0.02 元
  -&gt; 盈亏平衡错误代价: k=256: 0.56 元；k=1024: 1.98 元；k=4096: 7.92 元；k=8192: 15.84 元
[跨表对账] 基础成功率 60%，一次错误代价 80 元
  k    成功率   思考成本  等待成本  错误损失   期望总成本
  0      60.0%     0.000     0.000     32.00       32.00
  256    69.0%     0.010     0.005     24.77       24.79
  1024   85.6%     0.041     0.018     11.49       11.55
  4096   99.3%     0.164     0.074      0.53        0.77
  8192  100.0%     0.328     0.147      0.01        0.48
  -&gt; 最优思考量 k = 8192，期望总成本 0.48 元
  -&gt; 盈亏平衡错误代价: k=256: 0.16 元；k=1024: 0.23 元；k=4096: 0.60 元；k=8192: 1.19 元
[多工具调研] 基础成功率 45%，一次错误代价 300 元
  k    成功率   思考成本  等待成本  错误损失   期望总成本
  0      45.0%     0.000     0.000    165.00      165.00
  256    53.6%     0.010     0.005    139.11      139.13
  1024   72.2%     0.041     0.018     83.37       83.43
  4096   96.4%     0.164     0.074     10.75       10.99
  8192   99.8%     0.328     0.147      0.70        1.18
  -&gt; 最优思考量 k = 8192，期望总成本 1.18 元
  -&gt; 盈亏平衡错误代价: k=256: 0.17 元；k=1024: 0.22 元；k=4096: 0.46 元；k=8192: 0.87 元</code></pre><p>结果说明三件事。第一，<strong>最优档位随错误代价移动</strong>：分类错误只值 2 元时 256 token 已足够；对账错误值 80 元，思考到 8192 token 仍划算。第二，<strong>盈亏平衡点比直觉低</strong>：错误只值 2 元时，k=1024 的盈亏平衡点是 1.98 元，几乎已不值得；很多团队对“2 元错误”也开高思考，是把代价估高了。第三，模型成功率最终会逼近 100%，现实不会，因此它只用于比较档位；上线前须用真实评测集校准 p0 与 K。</p><h2 id="六、把思考预算接进-agent-循环" tabindex="-1">六、把思考预算接进 Agent 循环 <a class="header-anchor" href="#六、把思考预算接进-agent-循环" aria-label="Permalink to &quot;六、把思考预算接进 Agent 循环&quot;">​</a></h2><p>单次调用的问题放进循环会放大。一个 8 步任务每步开高思考，累计思考 token 可能比最终回答多一个数量级；如果第 6 步因思考耗尽输出上限，前几步的投入可能白费。</p><pre><code>任务总思考预算 = 规划步数 × 单步思考上限 + 验证/升级预留
例：8 步 × 1,200 + 2 次升级 × 2,400 = 14,400 个思考 token
超过总预算时：停止继续升级，输出当前结论、证据与未决问题，转人工或降级</code></pre><p>思考应放在最不确定的决策点：规划、异常解释、最终验收值得多想；固定字段抽取、格式转换、简单路由尽量不思考。常见接法有三种：</p><div class="table-wrap"><table class="data"><caption>表 2 · 思考预算的三种接入策略：从简单到精细，按团队运维能力选择</caption><thead><tr><th>策略</th><th>做法</th><th>优点</th><th>代价与风险</th></tr></thead><tbody><tr><td>全局固定档</td><td>所有任务用同一 effort 或 thinking 预算</td><td>实现最简单，行为可预测</td><td>简单任务浪费，复杂任务不够；成本随步数放大</td></tr><tr><td>任务路由</td><td>入口按任务类型与风险选档</td><td>覆盖多数场景，易解释、易灰度</td><td>路由错误系统性错配；规则需维护</td></tr><tr><td>验证后升级</td><td>低档执行，校验失败再升一档重试</td><td>预算花在难任务上，平均成本低</td><td>依赖可信验证器；重试长尾且须幂等</td></tr></tbody></table></div><p>还有三处细节。其一，<strong>思考与工具交错时推理状态需跨轮保留</strong>：有的接口通过会话或响应 ID 自动带回推理项，有的要求原样回传思考块，丢了会重复推导。其二，<strong>prompt caching 不能缓存“想出来的结论”</strong>：思考 token 每轮重新生成、计费。其三，<strong>降级时不要静默去掉思考</strong>：换模型而不改提示词与工具策略，工具调用率与格式遵循率都会变。</p><h2 id="七、失效反例-被思考吃光的-max-tokens" tabindex="-1">七、失效反例：被思考吃光的 max_tokens <a class="header-anchor" href="#七、失效反例-被思考吃光的-max-tokens" aria-label="Permalink to &quot;七、失效反例：被思考吃光的 max_tokens&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：思考 900 token，回答只剩 124 token</div><ul><li><strong>现象</strong>：某售后 Agent（构造案例）把 \`reasoning.effort\` 设为 high，沿用旧的 \`max_output_tokens=1024\`。上线后约 18% 的请求返回空回答或截断的工具参数，重试产生重复查询。</li><li><strong>根因</strong>：输出上限没有为思考让位；代码把所有空回答都当成“模型没想好”并重试，未检查停止原因；trace 未记录思考 token 与输出 token 的分配。</li><li><strong>验证</strong>：抽样 100 次异常调用，约 7 成思考 token 超过 800、最终回答不足 150 token；把上限提高到 4096 后截断率降到 0.4%，平均总成本反而下降。</li><li><strong>对策</strong>：按“思考预算 + 回答预算 + 工具参数余量”设置输出上限；把停止原因纳入告警；任务级思考上限兜底。</li></ul></div><p>第二个反例更常见：全部任务切到最高思考强度，评测却只用 30 条样本做 A/B，看到“准确率从 81% 到 83%”就宣布胜利。这 2 个百分点多半落在抽样波动内，而成本与 p95 延迟已明显上升。关于重复运行与置信区间，见 <a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测</a>；核算方法见 <a href="/agent/05-evaluation-safety/05-cost-latency.html">成本与延迟工程</a>。</p><p>方向相反的失效是<strong>该想的时候没想</strong>：把推理模型当普通模型用，思考预算设为 none 或最小档，却要求多工具规划一次成功；或者把“不确定时先检索”换成“不确定时多想一会儿”。后者把可验证的事实问题变成内部猜测。思考优化的是“给定信息下的决策”，信息缺失时应先取数。</p><h2 id="八、评测与上线-怎么证明值得多想" tabindex="-1">八、评测与上线：怎么证明值得多想 <a class="header-anchor" href="#八、评测与上线-怎么证明值得多想" aria-label="Permalink to &quot;八、评测与上线：怎么证明值得多想&quot;">​</a></h2><p>思考预算的收益必须在<strong>同一批任务、同一套工具与上下文</strong>下比较。至少记录五个指标：按任务分层的成功率、每个成功任务的总成本（含重试与工具）、p50 与 p95 延迟、思考 token 占比、截断与升级率。只看每次调用成本会低估长任务，只看平均延迟会漏掉长尾。</p><p>评测设计做三组对照：固定模型与任务只变思考档位，画出成功率—成本曲线找拐点；比较“单链思考”与“验证后升级”，看验证器是否真省钱；固定配置重复运行，确认差异超过噪声。若评测集只有 30 条，成功率 80% 的置信区间宽度约 14 个百分点，小于这个幅度的“提升”不能直接拍板；扩到每档 200 条以上或做配对比较才看得清。</p><p>上线预设三条止损线。<strong>输出止损</strong>：最大输出上限覆盖思考与回答，并为工具参数留余量；达到上限返回明确状态。<strong>延迟止损</strong>：为高思考任务设单独的服务等级目标，超时后降级并标注，或转人工。<strong>成本止损</strong>：按任务统计思考 token 的 p95，超过任务预算即停止升级。</p><h2 id="九、检查清单" tabindex="-1">九、检查清单 <a class="header-anchor" href="#九、检查清单" aria-label="Permalink to &quot;九、检查清单&quot;">​</a></h2><ol class="steps"><li><strong>按任务分层</strong>：列出值得思考的任务与确定性抽取；不统一设置最高档位。</li><li><strong>校准错误代价</strong>：把返工、赔付、人工接管折算成统一成本单位，并标明是估算。</li><li><strong>实测收益曲线</strong>：在同一任务集上跑多个思考档位，记录成功率、思考 token、p95 与总成本。</li><li><strong>预留输出上限</strong>：最大输出同时覆盖思考、回答与工具参数，并处理长度截断这一停止原因。</li><li><strong>记录用量账本</strong>：trace 记录思考 token、输出 token、停止原因、重试与升级次数。</li><li><strong>验证器优先</strong>：能用测试、规则或 schema 校验的任务先做验证，不要用思考替代缺失的事实。</li><li><strong>跨轮保留推理状态</strong>：检查工具调用之间思考块或推理项是否正确回传。</li><li><strong>设置任务级止损</strong>：明确总思考预算、延迟上限与超限后的降级或转人工路径。</li><li><strong>重复运行再下结论</strong>：任何“换档位带来的提升”都要给出样本量、方差或置信区间。</li></ol><p>思考预算的目标不是“想得最少”，而是“在给定风险下让每个成功任务的期望成本最低、最坏延迟可控”。错误代价高且无法自动验证时，多花思考 token 是理性的；任务简单、错误可逆、等待昂贵时，快速给出可撤销的答案再让用户纠正，往往更划算。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> OpenAI，“Reasoning models”指南（Responses API），<code>developers.openai.com/api/docs/guides/reasoning</code>，截至 2026-12 的在线文档。用于 <code>reasoning.effort</code> 的取值与默认值、思考 token 的计量方式；具体取值随模型变化。</li><li><strong>[A]</strong> Anthropic，“Extended thinking”文档，<code>platform.claude.com/docs/en/build-with-claude/extended-thinking</code>，截至 2026-12。用于 <code>budget_tokens</code> 的最小值、与 <code>max_tokens</code> 的关系，以及较新模型转向自适应思考后手动参数可能被拒的说明。</li><li><strong>[C]</strong> Snell, C., Lee, J., Xu, K., Kumar, A. (2024)，“Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters”，arXiv:2408.03314。用于测试时计算与模型规模的关系及按难度分配预算的思路。</li><li><strong>[C]</strong> Wang, X. et al. (2022)，“Self-Consistency Improves Chain of Thought Reasoning in Language Models”，arXiv:2203.11171。用于自洽投票的机制。</li><li><strong>[C]</strong> Cobbe, K. et al. (2021)，“Training Verifiers to Solve Math Word Problems”，arXiv:2110.14168。用于采样多个候选并用验证器选择的思路。</li><li><strong>[D]</strong> 本文的收益递减函数、示例单价、等待成本、三组任务参数与输出数值均为作者构造的说明性算例，不是厂商报价、基准测试或真实业务数据。</li></ul><p>边界说明：截至 2026-12，推理模型的接口字段、可用档位、是否返回思考内容与计费方式仍在快速变化；落地前须核对所用模型与 API 版本的当前文档。成本模型忽略排队、批量折扣、缓存与工具耗时，适合档位比较而非财务预算。本文不推荐具体模型；缺少事实、权限或工具能力时，应优先补齐信息与验证手段，而不是增加思考预算。</p>`,47)])])}const u=o(r,[["render",s]]);export{k as __pageData,u as default};
