import{_ as o,o as e,c as r,a6 as s}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"工具录放与回放：确定性测试、脱敏与漂移检测","description":"让 Agent 的工具测试脱离真实后端：录制请求与响应、脱敏敏感字段、规范化请求指纹、按 TTL 管理新鲜度，并在回放时检测请求漂移、重放过期数据与历史异常。本文用可运行 Demo 演示录制、离线回放、参数键顺序无关命中、未命中与过期处理。","frontmatter":{"title":"工具录放与回放：确定性测试、脱敏与漂移检测","description":"让 Agent 的工具测试脱离真实后端：录制请求与响应、脱敏敏感字段、规范化请求指纹、按 TTL 管理新鲜度，并在回放时检测请求漂移、重放过期数据与历史异常。本文用可运行 Demo 演示录制、离线回放、参数键顺序无关命中、未命中与过期处理。","outline":[2,3]},"headers":[],"relativePath":"agent/04-tools-environment/14-tool-record-replay.md","filePath":"agent/04-tools-environment/14-tool-record-replay.md","lastUpdated":1798321525000}'),n={name:"agent/04-tools-environment/14-tool-record-replay.md"};function a(d,t,u,i,c,l){return e(),r("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">Agent · 04 工具与执行环境 · 工具录放</div><h1>工具录放与回放：确定性测试、脱敏与漂移检测</h1><p class="doc-lead"> 工具测试最常见的失败不是断言写错，而是“昨天还能跑”：上游接口限流、测试账号数据变了、物流状态往前走了一天。把真实调用录下来、离线回放，可以让 Agent 测试稳定、便宜、可复现；但录放也很容易变成“录了一次，永远绿灯”的假象。录什么、在哪截、怎么脱敏、何时失效、请求变了怎么发现，决定了回放是可靠资产还是定时炸弹。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-TOOL-14</span><span class="chip">维度：04 · 工具与执行环境</span><span class="chip tone-brand">对象：工具集成测试 / Agent 回归</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>录放是快照，不是契约</strong>：回放通过只说明“旧响应能喂进当前代码”，不说明“真实后端今天仍返回这个结构”；契约测试与过期刷新要另做。</li><li><strong>录制时脱敏，而不是回放时</strong>：手机号、邮箱、令牌一旦写进 cassette 文件就已经泄露；保存前做替换或假名化。</li><li><strong>未命中要吵，过期要停</strong>：请求指纹不匹配时默认失败而不是偷偷联网；超过 TTL 的 cassette 应报过期，不能继续当“新鲜数据”。</li></ul></div><h2 id="为什么工具测试会变得不稳定" tabindex="-1">为什么工具测试会变得不稳定 <a class="header-anchor" href="#为什么工具测试会变得不稳定" aria-label="Permalink to &quot;为什么工具测试会变得不稳定&quot;">​</a></h2><p>Agent 的工具边界连接着真实世界：订单状态会变，库存会变，第三方接口会限流或升级字段，测试账号也可能被同事误操作。直接依赖真实后端的测试有三个毛病。<strong>慢</strong>：一次回归要发几十个网络请求，CI 从两分钟拖到二十分钟。<strong>脆</strong>：上游偶发 429、超时或数据变化，测试随机失败，团队很快学会“重跑一次就好”，真正的回归被噪声淹没。<strong>脏</strong>：测试会写真实数据、发真实通知、扣真实款项，或读到他人隐私。</p><p>录放（record and replay）把工具边界拍成快照：录制模式走真实后端，把“工具名 + 请求参数 → 响应或异常”写入 cassette；回放模式不接网络，按请求找到记录并返回。这样 Agent 的规划、参数拼装、结果处理与错误恢复都能离线回归。它借鉴了 HTTP 测试里 VCR 式的做法，但 Agent 工具还有些额外问题：参数是模型生成的，同一意图可能有多种参数写法；响应要进模型上下文，长度与脱敏影响后续行为；工具可能带副作用，回放时绝不能真的执行。</p><p>需要区分录放与“模型回放”。录工具只能固定外部世界的返回，模型的随机性仍在；要让整条 Agent 轨迹可复现，还要固定模型输出或至少固定种子与解码参数，那是另一层录制（见 <a href="/agent/01-foundations/11-nondeterminism-reproducibility.html">非确定性与复现</a>）。本文专注工具边界。它与故障注入也不矛盾：录下真实错误（或手工构造错误 cassette）正是做确定性故障测试的好材料（见 <a href="/agent/05-evaluation-safety/03-reliability-ci.html">可靠性测试与 CI</a>）。</p><h2 id="录放边界-录什么、在哪里截、怎么匹配" tabindex="-1">录放边界：录什么、在哪里截、怎么匹配 <a class="header-anchor" href="#录放边界-录什么、在哪里截、怎么匹配" aria-label="Permalink to &quot;录放边界：录什么、在哪里截、怎么匹配&quot;">​</a></h2><p>录制层级决定了回放的覆盖范围与维护成本。层级越高越接近用户看到的真实路径，但 cassette 越大、越容易因无关变化失配；层级越低越稳定，但可能漏掉真实链路的拼接错误。</p><div class="table-wrap"><table class="data"><caption>表 1 · 四类录制层级的选择（可按测试目标混用；Agent 工具回归通常以“工具边界”为主）</caption><thead><tr><th>层级</th><th>截在哪里</th><th>适合验证</th><th>主要代价</th></tr></thead><tbody><tr><td>真实后端</td><td>不截，直接调用</td><td>发布前的端到端冒烟、契约真实性</td><td>慢、不稳定、有副作用与费用，不适合高频回归</td></tr><tr><td>工具边界</td><td>工具适配器入口：工具名 + 参数 → 响应/异常</td><td>Agent 规划、参数、结果处理、错误恢复</td><td>需自己定义规范化、脱敏与新鲜度；不覆盖传输层</td></tr><tr><td>HTTP 客户端 / 代理</td><td>HTTP 库或录制代理（如 VCR 类工具）</td><td>SDK 与 HTTP 封装、重试与限流行为</td><td>与语言或库绑定；headers、时间戳与分页细节多</td></tr><tr><td>手工替身</td><td>自写 fake/stub</td><td>边界条件、异常、超时与并发竞态</td><td>维护成本高；容易与真实后端漂移</td></tr></tbody></table></div><p>工具边界的匹配键通常是“工具名 + 规范化参数”。规范化至少要处理：对象键排序（<code>{&quot;a&quot;:1,&quot;b&quot;:2}</code> 与 <code>{&quot;b&quot;:2,&quot;a&quot;:1}</code> 等价）、空白与编码、数字表示（<code>120</code> 与 <code>120.0</code> 是否等价）、大小写与去空格策略、分页游标与时间范围。做完规范化后取哈希作为指纹，同时保存脱敏后的请求副本，便于未命中时对比。只按工具名匹配很省事，但会让“查 A 订单”拿回“查 B 订单”的响应，测试看似通过、逻辑全错；这种错误比失败更危险。</p><p>录制还要记上下文：录制时间、环境（staging/prod 脱敏）、工具版本或 API 版本、TTL、录制的请求 ID、样本来源。没有这些元数据，cassette 过几个月就没人敢删：不知道它对应哪个接口版本、是否含真实数据、还能不能用。cassette 是代码资产，应随仓库或制品库版本化，并走评审；含个人信息的 cassette 不应进公共仓库。</p><h2 id="脱敏、规范化与新鲜度" tabindex="-1">脱敏、规范化与新鲜度 <a class="header-anchor" href="#脱敏、规范化与新鲜度" aria-label="Permalink to &quot;脱敏、规范化与新鲜度&quot;">​</a></h2><p>脱敏必须在<strong>写入 cassette 之前</strong>完成，而不是回放时再遮。对响应递归遍历：手机号替换为 <code>[PHONE]</code>、邮箱替换为 <code>[EMAIL]</code>、令牌与 Authorization 整段删除或替换为 <code>[TOKEN]</code>；请求里的敏感参数同样处理，但指纹要对原始参数计算，否则回放时相同的敏感参数无法命中。替换后的值要满足 schema 的类型与长度，否则校验器会把脱敏本身当成接口错误。更好的做法是格式保留的假名化（同一手机号映射为同一假号码），让需要跨记录关联的业务逻辑仍可测试。</p><p>脱敏会带来回放失真：录制时工具返回 <code>13800001234</code>，回放返回 <code>[PHONE]</code>，如果 Agent 的后续逻辑依赖号码格式，离线行为可能与真实不同。因此要在测试里明确“回放验证的是流程与结构，不是 PII 相关分支”；对必须测试的号码逻辑，用格式保留假数据并单独标注。不要把原始敏感数据另存一份“仅供本地调试”，那等于绕过了脱敏。</p><p>新鲜度用 TTL 表达，且要按工具的数据波动程度分别设置：库存、价格、排队号这类秒级变化的数据，TTL 可能只有几十秒；订单状态可以是几十分钟；商品描述、汇率表可以按天。回放时读取 cassette 的 <code>recorded_at</code>，用注入的“当前时间”计算年龄，超过 TTL 就报 <code>StaleCassette</code>，而不是默默返回旧值。时间必须可注入：用真实系统时间会让 CI 在午夜或跨时区出现难查的失败，也不能靠改机器时间复现。上线时把“录制时间、TTL、过期策略”写进测试报告，团队才知道哪些绿灯是有时效的。</p><h2 id="漂移与未命中-严格、宽松与重新录制" tabindex="-1">漂移与未命中：严格、宽松与重新录制 <a class="header-anchor" href="#漂移与未命中-严格、宽松与重新录制" aria-label="Permalink to &quot;漂移与未命中：严格、宽松与重新录制&quot;">​</a></h2><p>回放时请求找不到记录，叫<strong>未命中</strong>；找到了但年龄超过 TTL，叫<strong>过期</strong>；两者都不是“返回空”。未命中要打印工具名、参数、cassette 中的近似候选项，帮助判断是请求合法变化（加入新测试）还是 Agent 参数拼错（代码回归）。默认应当是严格模式：未命中直接失败，绝不访问实时后端，否则 CI 会在不知不觉中联网，既不稳定又可能产生副作用。</p><div class="table-wrap"><table class="data"><caption>表 2 · 回放策略与适用场景（CI 默认严格；宽松模式只用于本地探索，不能作为发布门禁）</caption><thead><tr><th>策略</th><th>行为</th><th>适用场景</th><th>风险</th></tr></thead><tbody><tr><td>严格回放</td><td>未命中/过期/指纹不符直接失败</td><td>CI 回归、发布门禁</td><td>新增合法请求时要补录，维护成本略高</td></tr><tr><td>宽松回放</td><td>未命中时允许联网并补录</td><td>本地开发、首次录制</td><td>隐藏漂移与网络依赖，结果不可复现</td></tr><tr><td>强制刷新</td><td>忽略旧值，重新调用后端并覆盖</td><td>定时刷新关键 cassette、staging 巡检</td><td>可能把后端故障或脏数据录进去</td></tr><tr><td>错误重放</td><td>返回录制时的异常类型、错误码与可重试标记</td><td>测试重试、降级、熔断与人工升级路径</td><td>过时的错误会误导恢复逻辑；需 TTL</td></tr><tr><td>近似匹配</td><td>按部分参数或模糊规则命中</td><td>探索性分析、搜索类工具</td><td>错配响应难以发现，不建议用于写工具</td></tr></tbody></table></div><p>漂移有两类：<strong>请求漂移</strong>是 Agent 发来的参数组合变了，<strong>响应漂移</strong>是后端返回的结构或语义变了。录放能可靠发现前者（指纹未命中或断言失败），对后者只能靠定期刷新 cassette 并与真实后端对照。因此 cassette 的“保质期”不是可选项：可以给每条记录 TTL，也可以按周期在 staging 重录一批样本并做 diff。真正与后端行为绑定的契约检查（字段、枚举、错误码）应与录放并存，由专门的契约测试负责；录放负责让 Agent 侧回归快、稳、无副作用。</p><h2 id="可运行-demo-录制-4-个调用、回放-5-个场景" tabindex="-1">可运行 Demo：录制 4 个调用、回放 5 个场景 <a class="header-anchor" href="#可运行-demo-录制-4-个调用、回放-5-个场景" aria-label="Permalink to &quot;可运行 Demo：录制 4 个调用、回放 5 个场景&quot;">​</a></h2><p>Demo 用一个确定性的假后端模拟四类工具：<code>get_order</code>（含手机号，TTL 3600 秒）、<code>get_inventory</code>（秒级变化，TTL 60 秒）、<code>notify</code>（有真实副作用，TTL 3600 秒）与 <code>fraud_check</code>（稳定抛出 503，TTL 300 秒）。录制阶段全部走 live 并记下 4 条 cassette；回放阶段不接后端，依次验证：正常命中、参数键顺序调换仍命中、异常重放、请求未命中、超过 TTL 的过期请求。</p><pre><code>\uFEFF# tool_replay_demo.py — 工具边界录制/回放：脱敏、键规范化、过期、漂移与异常重放
import hashlib
import json
from datetime import datetime
T0 = datetime.fromisoformat(&quot;2026-12-26T10:00:00&quot;)
TTL = {&quot;get_order&quot;: 3600, &quot;get_inventory&quot;: 60, &quot;notify&quot;: 3600, &quot;fraud_check&quot;: 300}
LIVE_CALLS = 0
SIDE_EFFECTS = 0
CASSETTE = {&quot;version&quot;: 1, &quot;recorded_at&quot;: T0.isoformat(), &quot;entries&quot;: {}}
class ToolError(Exception):
    def __init__(self, code, message, retryable):
        super().__init__(f&quot;{code}: {message}&quot;)
        self.code, self.message, self.retryable = code, message, retryable
class CassetteMiss(Exception):
    pass
class StaleCassette(Exception):
    pass
def live_call(tool, args):
    global LIVE_CALLS, SIDE_EFFECTS
    LIVE_CALLS += 1
    if tool == &quot;get_order&quot;:
        return {&quot;order_id&quot;: args[&quot;order_id&quot;], &quot;status&quot;: &quot;shipped&quot;,
                &quot;phone&quot;: &quot;13800001234&quot;, &quot;total&quot;: 320}
    if tool == &quot;get_inventory&quot;:
        return {&quot;sku&quot;: args[&quot;sku&quot;], &quot;stock&quot;: 42, &quot;checked_at&quot;: &quot;2026-12-26T10:00:00&quot;}
    if tool == &quot;notify&quot;:
        SIDE_EFFECTS += 1
        return {&quot;sent&quot;: True, &quot;to&quot;: args[&quot;customer_email&quot;], &quot;message_id&quot;: &quot;MSG-9&quot;}
    if tool == &quot;fraud_check&quot;:
        raise ToolError(&quot;UPSTREAM_503&quot;, &quot;风控服务暂时不可用&quot;, retryable=True)
    raise ValueError(&quot;unknown tool &quot; + tool)
def redact(obj):
    if isinstance(obj, dict):
        out = {}
        for k, v in obj.items():
            if &quot;phone&quot; in k:
                out[k] = &quot;[PHONE]&quot;
            elif &quot;email&quot; in k or k == &quot;to&quot;:
                out[k] = &quot;[EMAIL]&quot;
            elif &quot;token&quot; in k:
                out[k] = &quot;[TOKEN]&quot;
            else:
                out[k] = redact(v)
        return out
    if isinstance(obj, list):
        return [redact(x) for x in obj]
    return obj
def key_of(tool, args):
    canonical = json.dumps(args, ensure_ascii=False, sort_keys=True, separators=(&quot;,&quot;, &quot;:&quot;))
    return hashlib.sha256(f&quot;{tool}|{canonical}&quot;.encode(&quot;utf-8&quot;)).hexdigest()[:12]
def record(tool, args):
    k = key_of(tool, args)
    try:
        res = live_call(tool, args)
        CASSETTE[&quot;entries&quot;][k] = {&quot;tool&quot;: tool, &quot;request&quot;: redact(args), &quot;response&quot;: redact(res),
                                  &quot;ttl_s&quot;: TTL[tool], &quot;error&quot;: None}
        print(f&quot;录制 {tool} → {redact(res)}&quot;)
        return res
    except ToolError as e:
        CASSETTE[&quot;entries&quot;][k] = {&quot;tool&quot;: tool, &quot;request&quot;: redact(args), &quot;response&quot;: None,
                                  &quot;ttl_s&quot;: TTL[tool],
                                  &quot;error&quot;: {&quot;code&quot;: e.code, &quot;message&quot;: e.message, &quot;retryable&quot;: e.retryable}}
        print(f&quot;录制 {tool} → 异常 {e.code}（retryable={e.retryable}）&quot;)
        raise
def replay(tool, args, now):
    k = key_of(tool, args)
    e = CASSETTE[&quot;entries&quot;].get(k)
    if e is None:
        raise CassetteMiss(f&quot;{tool} 请求未命中（cassette 共 {len(CASSETTE[&#39;entries&#39;])} 条）&quot;)
    age = (now - T0).total_seconds()
    if age &gt; e[&quot;ttl_s&quot;]:
        raise StaleCassette(f&quot;{tool} 记录年龄 {int(age)}s &gt; ttl {e[&#39;ttl_s&#39;]}s&quot;)
    if e[&quot;error&quot;]:
        raise ToolError(e[&quot;error&quot;][&quot;code&quot;], e[&quot;error&quot;][&quot;message&quot;], e[&quot;error&quot;][&quot;retryable&quot;])
    return e[&quot;response&quot;]
print(&quot;== 录制阶段（2026-12-26 10:00:00）==&quot;)
record(&quot;get_order&quot;, {&quot;order_id&quot;: &quot;A1007&quot;})
record(&quot;get_inventory&quot;, {&quot;sku&quot;: &quot;SKU-1&quot;})
record(&quot;notify&quot;, {&quot;customer_email&quot;: &quot;li@example.com&quot;, &quot;message&quot;: &quot;订单已发货&quot;})
try:
    record(&quot;fraud_check&quot;, {&quot;order_id&quot;: &quot;A1007&quot;})
except ToolError:
    pass
print(f&quot;cassette 条目 {len(CASSETTE[&#39;entries&#39;])}；实时后端调用 {LIVE_CALLS}；真实副作用 {SIDE_EFFECTS}（notify 已发送）&quot;)
print(&quot;cassette 键（请求指纹）:&quot;, sorted(CASSETTE[&quot;entries&quot;]))
print(&quot;== 回放阶段（2026-12-26 10:00:30；不接实时后端）==&quot;)
r1 = replay(&quot;get_order&quot;, {&quot;order_id&quot;: &quot;A1007&quot;}, datetime.fromisoformat(&quot;2026-12-26T10:00:30&quot;))
print(&quot;回放 get_order →&quot;, r1)
r2 = replay(&quot;notify&quot;, {&quot;message&quot;: &quot;订单已发货&quot;, &quot;customer_email&quot;: &quot;li@example.com&quot;},
            datetime.fromisoformat(&quot;2026-12-26T10:00:30&quot;))
print(&quot;回放 notify（参数键顺序调换）→ 命中；返回&quot;, r2, &quot;；真实发送新增 0 次&quot;)
try:
    replay(&quot;fraud_check&quot;, {&quot;order_id&quot;: &quot;A1007&quot;}, datetime.fromisoformat(&quot;2026-12-26T10:00:30&quot;))
except ToolError as e:
    print(f&quot;回放 fraud_check → 重放异常 ToolError({e.code}, retryable={e.retryable})&quot;)
try:
    replay(&quot;get_order&quot;, {&quot;order_id&quot;: &quot;A1008&quot;}, datetime.fromisoformat(&quot;2026-12-26T10:00:30&quot;))
except CassetteMiss as e:
    print(&quot;回放 get_order(A1008) → CassetteMiss:&quot;, e)
try:
    replay(&quot;get_inventory&quot;, {&quot;sku&quot;: &quot;SKU-1&quot;}, datetime.fromisoformat(&quot;2026-12-26T10:02:00&quot;))
except StaleCassette as e:
    print(&quot;回放 get_inventory（10:02:00）→ StaleCassette:&quot;, e)
print(f&quot;录制阶段之后：实时后端调用累计 {LIVE_CALLS}，真实副作用累计 {SIDE_EFFECTS}；回放未触碰网络&quot;)</code></pre><p>实际运行输出（2026-12-26，Windows 11，Python 3.12，仅标准库）：</p><pre><code>== 录制阶段（2026-12-26 10:00:00）==
录制 get_order → {&#39;order_id&#39;: &#39;A1007&#39;, &#39;status&#39;: &#39;shipped&#39;, &#39;phone&#39;: &#39;[PHONE]&#39;, &#39;total&#39;: 320}
录制 get_inventory → {&#39;sku&#39;: &#39;SKU-1&#39;, &#39;stock&#39;: 42, &#39;checked_at&#39;: &#39;2026-12-26T10:00:00&#39;}
录制 notify → {&#39;sent&#39;: True, &#39;to&#39;: &#39;[EMAIL]&#39;, &#39;message_id&#39;: &#39;MSG-9&#39;}
录制 fraud_check → 异常 UPSTREAM_503（retryable=True）
cassette 条目 4；实时后端调用 4；真实副作用 1（notify 已发送）
cassette 键（请求指纹）: [&#39;ab033c17799a&#39;, &#39;b023d57ef923&#39;, &#39;f44ebfba293e&#39;, &#39;fefd0566e67f&#39;]
== 回放阶段（2026-12-26 10:00:30；不接实时后端）==
回放 get_order → {&#39;order_id&#39;: &#39;A1007&#39;, &#39;status&#39;: &#39;shipped&#39;, &#39;phone&#39;: &#39;[PHONE]&#39;, &#39;total&#39;: 320}
回放 notify（参数键顺序调换）→ 命中；返回 {&#39;sent&#39;: True, &#39;to&#39;: &#39;[EMAIL]&#39;, &#39;message_id&#39;: &#39;MSG-9&#39;} ；真实发送新增 0 次
回放 fraud_check → 重放异常 ToolError(UPSTREAM_503, retryable=True)
回放 get_order(A1008) → CassetteMiss: get_order 请求未命中（cassette 共 4 条）
回放 get_inventory（10:02:00）→ StaleCassette: get_inventory 记录年龄 120s &gt; ttl 60s
录制阶段之后：实时后端调用累计 4，真实副作用累计 1；回放未触碰网络</code></pre><p>先看录制阶段：4 次 live 调用生成 4 个指纹（<code>get_order</code>、<code>get_inventory</code>、<code>notify</code>、<code>fraud_check</code> 各一条），真实副作用计数为 1，因为只有 <code>notify</code> 产生了发送。cassette 里 <code>get_order</code> 的 <code>phone</code> 已是 <code>[PHONE]</code>、<code>notify</code> 的 <code>to</code> 已是 <code>[EMAIL]</code>，而错误条目保存了 <code>UPSTREAM_503</code> 与 <code>retryable=True</code>：成功与失败都要录，否则恢复逻辑没有素材。</p><p>回放阶段先在 10:00:30 执行：<code>get_order</code> 命中，返回脱敏后的响应；<code>notify</code> 故意把参数键顺序调换为 <code>message</code> 在前、<code>customer_email</code> 在后，由于指纹按规范化 JSON 计算，仍然命中，且没有新增真实发送；<code>fraud_check</code> 重放同一个 <code>ToolError(UPSTREAM_503, retryable=True)</code>，可以稳定测试重试与降级；<code>get_order(A1008)</code> 从未录过，返回 <code>CassetteMiss</code>，并说明 cassette 共 4 条，严格模式不去访问后端。最后把时钟拨到 10:02:00 回放 <code>get_inventory</code>：记录年龄 120 秒超过 TTL 60 秒，返回 <code>StaleCassette</code>，即使指纹命中也不返回旧库存。整段回放结束时实时后端调用累计仍是 4、副作用仍是 1，证明回放阶段零网络、零副作用。</p><p>Demo 的边界：它是内存里的单进程实现，没有真实 HTTP 代理、并发回放、请求模糊匹配与 cassette 加密；TTL 以整数秒存在内存里，实际要持久化为元数据。<code>redact</code> 只按字段名关键词替换三类字段，不是通用 PII 识别器；<code>key_of</code> 只做 JSON 规范化，未处理语义等价（如 <code>limit=10</code> 与缺省 <code>limit=10</code>）。它演示录放的基本不变量——录制即脱敏、回放不联网、未命中失败、过期失败、异常可重放——而不是生产级 VCR 库。</p><h2 id="失效反例与检查清单" tabindex="-1">失效反例与检查清单 <a class="header-anchor" href="#失效反例与检查清单" aria-label="Permalink to &quot;失效反例与检查清单&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：回放连续三个月全绿，上线当天库存字段改名</div><ul><li><strong>现象</strong>：库存 Agent 的回归测试全部走 cassette，连续三个月通过；上线当天上游把响应里的 \`stock\` 改成 \`available\`，Agent 读不到库存、默认按“有货”处理。复盘还发现仓库里旧 cassette 留有真实邮箱与手机号。</li><li><strong>根因</strong>：cassette 没有 TTL 与录制时间，唯一一次录制发生在三个月前；测试只验证回放通过，没有定期与真实后端做契约对照；脱敏写成了回放时替换，原始数据已进仓库。</li><li><strong>验证</strong>：把过期 cassette 强制刷新，与旧记录做响应 diff；统计测试中“从未在近期重录”的条目；扫描仓库中的手机号、邮箱与令牌模式。</li><li><strong>对策</strong>：录制时脱敏并保存元数据；按工具设 TTL，过期失败；关键工具定时在 staging 重录，并叠加契约测试；错误与成功都录；cassette 与代码一起评审，敏感样本只进受控制品库。</li></ul></div><ol class="steps"><li><strong>选录制层</strong>：Agent 行为回归录工具边界；SDK 与传输录 HTTP 客户端；边界与异常用人工替身补齐。</li><li><strong>规范化请求指纹</strong>：键排序、空白、数字与大小写规则写死；指纹用完整参数，不用工具名代替。</li><li><strong>录制即脱敏</strong>：写入前替换手机号、邮箱、令牌与凭据；保留类型与长度，必要时用格式保留假名。</li><li><strong>记录元数据</strong>：录制时间、环境、工具/API 版本、TTL、来源；cassette 版本化并评审。</li><li><strong>注入时钟</strong>：回放按给定时间判断年龄；超过 TTL 报过期，不返回旧值。</li><li><strong>默认严格模式</strong>：未命中、指纹不符、过期都失败；错误信息给出近似候选，便于判断是漂移还是回归。</li><li><strong>录异常与生成异常</strong>：成功、4xx/5xx、超时、空结果都要有；错误 cassette 同样设 TTL。</li><li><strong>定期刷新与对照</strong>：关键工具按周期重录并与真实后端 diff；契约测试独立存在，不把回放绿灯当接口兼容证明。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> Python 官方文档，<code>json</code> 模块（<code>sort_keys</code>、<code>ensure_ascii</code>）与 <code>hashlib</code> 模块。用于说明 Demo 中规范化 JSON 与请求指纹的实现语义；实际实现应固定所用 Python 版本。</li><li><strong>[B]</strong> vcrpy 文档，“Record modes”与 cassette 持久化相关章节。用于对照 HTTP 层录制的录制模式（once/new/none/all）与匹配思路；本文在工具边界自行实现，不使用 vcrpy 的匹配器与存储。</li><li><strong>[B]</strong> Netflix, Polly.JS 文档，录制、回放与适配器说明。用于对照前端/HTTP 场景的录制回放与请求匹配选项；其实现针对 HTTP，不直接覆盖 Agent 工具语义。</li><li><strong>[C]</strong> Fowler, M. (2010). “Test Double.” <em>martinfowler.com</em> bliki。用于区分 stub、fake 与录制回放等测试替身的职责；录放不是契约测试的替代品。</li><li><strong>[C]</strong> Humble, J. &amp; Farley, D. (2010). <em>Continuous Delivery: Reliable Software Releases through Build, Test, and Release Automation</em>. Addison-Wesley。用于对照分层测试与部署流水线中快速、可复现测试的位置；书中案例不是 LLM Agent。</li><li><strong>[D]</strong> 本文的四类工具、TTL 3600/60/300 秒、固定时钟 2026-12-26 10:00:00、录制与回放输出均为作者构造的算例，不对应真实上游接口、测试数据或安全审计结果。</li></ul><p>边界说明：截至 2026-12，vcrpy、Polly.JS 等工具仍在更新，录制模式与匹配选项以官方文档为准；本文 Demo 是内存实现，未覆盖并发、跨进程共享 cassette、录制加密、HTTP 传输与多语言调用。录放解决的是测试的确定性与隔离，不证明上游当前行为正确，也不替代契约测试、端到端冒烟与生产监控。脱敏规则基于字段名与简单模式，可能漏掉自由文本中的个人信息；真实数据应先在数据源侧最小化，再考虑写入 cassette。若回放被用于安全回归，请单独评估“过期 cassette 掩盖真实漏洞”的风险。</p>`,33)])])}const T=o(n,[["render",a]]);export{g as __pageData,T as default};
