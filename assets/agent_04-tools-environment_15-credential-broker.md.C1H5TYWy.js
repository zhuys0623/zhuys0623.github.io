import{_ as t,o,c as r,a6 as s}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"工具凭据代理：OAuth 委托、最小 scope 与短期令牌","description":"把用户或租户的凭据交给工具调用，最容易犯的错是把长期令牌塞进环境变量或提示词。本文讲清 OAuth 授权码 + PKCE、scope 映射、短期令牌刷新轮换、撤销与审计，并用可运行 Demo 演示凭据代理只在出站时注入令牌、拒绝越权 scope 与参数注入、处理过期刷新与撤销失效。","frontmatter":{"title":"工具凭据代理：OAuth 委托、最小 scope 与短期令牌","description":"把用户或租户的凭据交给工具调用，最容易犯的错是把长期令牌塞进环境变量或提示词。本文讲清 OAuth 授权码 + PKCE、scope 映射、短期令牌刷新轮换、撤销与审计，并用可运行 Demo 演示凭据代理只在出站时注入令牌、拒绝越权 scope 与参数注入、处理过期刷新与撤销失效。","outline":[2,3]},"headers":[],"relativePath":"agent/04-tools-environment/15-credential-broker.md","filePath":"agent/04-tools-environment/15-credential-broker.md","lastUpdated":1798321525000}'),n={name:"agent/04-tools-environment/15-credential-broker.md"};function u(d,e,c,a,i,l){return o(),r("div",null,[...e[0]||(e[0]=[s(`<header class="doc-head"><div class="eyebrow">Agent · 04 工具与执行环境 · 凭据代理</div><h1>工具凭据代理：OAuth 委托、最小 scope 与短期令牌</h1><p class="doc-lead"> Agent 一接入真实系统，就要替用户查订单、发邮件、改工单，每一步都需要凭据。把这些凭据放进环境变量、写进工具参数或直接塞进提示词，短期看最省事，长期看是把长期密钥交给了一个会读不可信内容的程序。更稳的做法是凭据代理：令牌只存在代理里，调用工具时由代理校验 scope 与目标主机并注入请求头，模型与工具都看不到明文。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-TOOL-15</span><span class="chip">维度：04 · 工具与执行环境</span><span class="chip tone-brand">对象：多用户工具 Agent / 凭据代理</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>令牌不进上下文</strong>：模型、工具参数、日志与提示词都不应出现明文凭据；代理只在出站请求那一跳注入。</li><li><strong>授权属于用户，不只属于 Agent</strong>：用户委托了哪些 scope、给哪个应用、到什么时候，要能逐条说清；高风险 scope 要单独同意或升级认证。</li><li><strong>短时、可刷新、可撤销</strong>：access 令牌按分钟计，refresh 轮换且旧值作废；用户撤权或离职时，代理与提供方两侧同时失效。</li></ul></div><h2 id="工具需要凭据时-最容易犯的三个错误" tabindex="-1">工具需要凭据时，最容易犯的三个错误 <a class="header-anchor" href="#工具需要凭据时-最容易犯的三个错误" aria-label="Permalink to &quot;工具需要凭据时，最容易犯的三个错误&quot;">​</a></h2><p>第一个错误是<strong>把凭据放进模型能碰到的地方</strong>。为了“让工具能用”，把 <code>API_TOKEN</code> 放进系统提示、工具参数、共享配置文件，或让模型自己拼接 <code>Authorization</code> 头。模型一旦读到不可信网页或邮件，这些凭据就可能被外传；即便没有被注入，它们也会出现在日志、trace 和调试输出里。</p><p>第二个错误是<strong>混淆代理（confused deputy）</strong>：Agent 用服务自己的高权限账号替所有用户办事。用户 A 让 Agent 查“我的订单”，工具却用服务账号查到了用户 B 的数据；或者用户只授权读工单，Agent 却拿同一个令牌去发邮件。提供方看到的是“可信客户端在合法调用”，实际授权范围由 Agent 自行决定。正确的模型是：用户把有限权限委托给 Agent，代理按“用户 × 应用 × scope × 时间”持有令牌，每次工具调用重新校验。</p><p>第三个错误是<strong>令牌透传与受众错配</strong>。工具 A 的令牌被转发给工具 B、下游服务或外部地址，或者一个面向 <code>api.crm.example</code> 的令牌被拿去访问 <code>mail.example</code>。受众（audience）与 scope 必须绑定到具体提供方与工具；不同风险域的工具应使用不同的授权与令牌，而不是一个“万能 token”。本文讨论工具边界上的凭据生命周期；通用鉴权与多租户架构见 <a href="/agent/06-production/02-auth-multitenancy-permissions.html">鉴权、多租户与权限模型</a>，MCP 工具授权见 <a href="/agent/04-tools-environment/08-mcp-security.html">MCP 安全与权限</a>，外部 API 封装见 <a href="/agent/04-tools-environment/07-web-search-external-apis.html">搜索、网页与外部 API 工具</a>。</p><h2 id="凭据代理的职责-保管、换取、注入、审计" tabindex="-1">凭据代理的职责：保管、换取、注入、审计 <a class="header-anchor" href="#凭据代理的职责-保管、换取、注入、审计" aria-label="Permalink to &quot;凭据代理的职责：保管、换取、注入、审计&quot;">​</a></h2><p>凭据代理（credential broker）是工具运行时与外部系统之间的一个受控组件。它不决定“Agent 该不该做这件事”——那是策略与审批的职责；它负责：安全保存 refresh 令牌与服务密钥；按用户发起 OAuth 授权或换取短期 access 令牌；在工具真正出站时把令牌放到正确的主机与请求头上；记录谁在何时用哪个 scope 访问了哪个主机；在过期、撤权或异常时拒绝。工具本身只拿得到响应体，拿不到令牌。</p><div class="table-wrap"><table class="data"><caption>表 1 · 常见凭据模式及其授权主体与风险（高风险工具宜使用独立授权与更短生命周期）</caption><thead><tr><th>模式</th><th>授权主体</th><th>典型场景</th><th>主要风险与控制</th></tr></thead><tbody><tr><td>静态 API Key</td><td>服务 / 管理员</td><td>单租户内部只读、无用户上下文的系统集成</td><td>长期、共享、难归因；放保险库、按工具/主机限制、定期轮换</td></tr><tr><td>OAuth Client Credentials</td><td>服务自身</td><td>服务到服务、无用户数据的后台任务</td><td>scope 易过宽；按受众区分、最小 scope、短时令牌</td></tr><tr><td>OAuth 授权码 + PKCE</td><td>用户</td><td>用户委托 Agent 读其订单、发其邮件</td><td>同意范围过宽、令牌泄露；细粒度 scope、短时令牌、refresh 轮换</td></tr><tr><td>Token Exchange / 委托</td><td>服务代表用户</td><td>多跳调用、下游按用户鉴权</td><td>混淆代理、受众错配；校验 audience、只换必要 scope、不转发原始令牌</td></tr><tr><td>连接器 / 账号授权</td><td>用户</td><td>第三方 SaaS 的“连接账号”类工具</td><td>长寿命 refresh、撤权不同步；撤销联动、默认只读、审计</td></tr></tbody></table></div><p>关键设计是<strong>把“令牌”与“工具定义”分开</strong>。工具声明里只写它需要什么 scope、访问哪个提供方与主机，不出现任何密钥；运行时根据当前用户与租户从代理取令牌。这样工具描述可以安全地放进模型上下文，权限变更也不需要改工具代码。代理还应默认拒绝未声明的目标：工具参数里若出现 <code>base_url</code>、<code>headers</code>、<code>authorization</code>、<code>host</code>，直接拒绝，而不是“尽量满足”。</p><h2 id="oauth-委托与-pkce-用户同意的到底是什么" tabindex="-1">OAuth 委托与 PKCE：用户同意的到底是什么 <a class="header-anchor" href="#oauth-委托与-pkce-用户同意的到底是什么" aria-label="Permalink to &quot;OAuth 委托与 PKCE：用户同意的到底是什么&quot;">​</a></h2><p>用户委托的标准流程是 OAuth 2.0 授权码模式并配合 PKCE。Agent 的后端作为客户端，引导用户到授权服务器；用户在同意页看到应用名称与申请的 scope，同意后回调携带授权码；客户端用授权码加上自己生成的 <code>code_verifier</code> 换取令牌。PKCE 的作用是让“截获授权码”不足以换取令牌：授权请求只发送 <code>code_challenge</code>（<code>code_verifier</code> 的哈希），兑换时才出示原文；公共客户端没有安全保存客户端密钥的条件，PKCE 尤其必要。</p><p>几个细节决定这套流程是否真的安全。<strong>state 与 redirect_uri 校验</strong>防跨站请求伪造与回调劫持；<strong>授权码一次性、短寿命</strong>，重复使用应拒绝并触发告警；<strong>scope 在同意页明示</strong>，“读取订单”与“发起退款”应是不同 scope，不能用一个 <code>full_access</code> 打包；<strong>access 令牌短时</strong>（如 5 分钟），<strong>refresh 令牌轮换</strong>，每次刷新返回新 refresh 并作废旧值，旧值重用视为泄露信号；<strong>令牌绑定到用户、租户、客户端与提供方</strong>，代理按 <code>(tenant, user, provider)</code> 存取，不能跨用户复用。对资金、导出、管理员类操作，还应要求<strong>升级认证</strong>（重新登录、二次验证或专门审批），而不是拿到普通登录态就默认可做。</p><p>代理的职责边界也要说清：它保管 refresh 令牌，意味着它本身是高价值目标。生产上应使用 KMS/HSM 或密钥管理服务加密，限制运维访问，记录谁在何时读取了哪条凭据；客户端密钥与签名私钥不放在代码仓库与环境变量明文里。本文 Demo 用内存模拟提供方与代理，不涉及真实 TLS、加密与网络，只展示流程与判定逻辑。</p><h2 id="scope、audience-与工具注册表-把权限映射成可检查的规则" tabindex="-1">scope、audience 与工具注册表：把权限映射成可检查的规则 <a class="header-anchor" href="#scope、audience-与工具注册表-把权限映射成可检查的规则" aria-label="Permalink to &quot;scope、audience 与工具注册表：把权限映射成可检查的规则&quot;">​</a></h2><p>scope 不是贴在申请单上的装饰，而应映射到具体工具与操作。一个可维护的方式是维护工具注册表：每个工具声明 <code>provider</code>、<code>host</code>、<code>method</code>、<code>path</code>、所需 <code>scope</code>、风险级与是否需审批；代理在调用前查表，确认当前用户的授权范围覆盖该 scope，并只向声明的主机发请求。这样“Agent 能不能改工单”“能不能发邮件”都由数据决定，新增工具就是新增一行注册，而不是在代码里再加一个 <code>if</code>。</p><div class="table-wrap"><table class="data"><caption>表 2 · 工具注册表的最小字段示例（scope 只是必要条件；高风险工具还需审批、升级认证与更短令牌）</caption><thead><tr><th>工具</th><th>风险</th><th>所需 scope</th><th>提供方 / 主机</th><th>附加限制</th></tr></thead><tbody><tr><td><code>query_orders</code></td><td>R0 只读</td><td><code>orders:read</code></td><td>crm-oauth / api.crm.example</td><td>只读；结果按数据对待，限制批量导出</td></tr><tr><td><code>update_ticket</code></td><td>R1 低风险写</td><td><code>tickets:write</code></td><td>crm-oauth / api.crm.example</td><td>幂等键；仅允许改本人可见工单</td></tr><tr><td><code>send_billing_email</code></td><td>R2 对外发送</td><td><code>mail:send</code></td><td>mail-oauth / mail.example</td><td>独立授权；收件人需确认；限频</td></tr><tr><td><code>wire_transfer</code></td><td>R3 资金</td><td><code>payments:write</code></td><td>pay-oauth / pay.example</td><td>独立授权 + 升级认证 + 人工审批 + 金额上限</td></tr><tr><td><code>export_customer_data</code></td><td>R3 数据导出</td><td><code>data:export</code></td><td>admin-oauth / admin.example</td><td>管理员角色 + 二次认证 + 出站扫描 + 审计</td></tr></tbody></table></div><p>scope 的命名与粒度要能对应业务动作：<code>orders:read</code> 与 <code>orders:write</code> 分开，退款再单独设 <code>refunds:write</code>；高风险域使用独立提供方与独立同意，不把邮件发送、资金转账与数据导出绑进一个“客服大礼包”。如果 scope 太粗，用户只能在“全同意”和“不能用”之间选，最小权限就变成了口号。审计记录里应保留 scope 与工具名，便于事后回答“这次调用用了什么授权”。</p><h2 id="可运行-demo-授权、调用、越权、刷新与撤销" tabindex="-1">可运行 Demo：授权、调用、越权、刷新与撤销 <a class="header-anchor" href="#可运行-demo-授权、调用、越权、刷新与撤销" aria-label="Permalink to &quot;可运行 Demo：授权、调用、越权、刷新与撤销&quot;">​</a></h2><p>Demo 在本地模拟一个 OAuth 提供方与凭据代理，使用固定时钟与可复现的令牌编号。流程是：用户授权 <code>orders:read</code>、<code>tickets:write</code>（未授予 <code>mail:send</code>）→ 授权码 + PKCE 校验并换取令牌 → 代理保存并按调用注入 → 依次验证正常读、正常写、缺少 scope 的邮件工具、携带 <code>base_url</code> 的参数注入、access 过期后的 refresh 轮换与旧 refresh 重放、撤销后的调用拒绝。审计只记录令牌指纹，不记录明文。</p><pre><code>\uFEFF# credential_broker_demo.py — OAuth 授权码 + PKCE、短期令牌、scope 校验与刷新轮换的本地模拟
import base64
import hashlib
VERIFIER = &quot;ag100b-demo-verifier-0123456789abcdefghijklmnopqrstuvwxyz&quot;
def b64url(raw):
    return base64.urlsafe_b64encode(raw).rstrip(b&quot;=&quot;).decode()
CHALLENGE = b64url(hashlib.sha256(VERIFIER.encode()).digest())
NOW = 0
def clock(sec):
    return f&quot;10:{sec // 60:02d}:{sec % 60:02d}&quot;
def fp(token):
    return &quot;fp_&quot; + hashlib.sha256(token.encode()).hexdigest()[:8]
TOOLS = {
    &quot;query_orders&quot;: {&quot;method&quot;: &quot;GET&quot;, &quot;host&quot;: &quot;api.crm.example&quot;, &quot;path&quot;: &quot;/orders&quot;,
                     &quot;scope&quot;: &quot;orders:read&quot;, &quot;body&quot;: {&quot;orders&quot;: [{&quot;id&quot;: &quot;A1007&quot;, &quot;status&quot;: &quot;shipped&quot;}], &quot;count&quot;: 1}},
    &quot;update_ticket&quot;: {&quot;method&quot;: &quot;POST&quot;, &quot;host&quot;: &quot;api.crm.example&quot;, &quot;path&quot;: &quot;/tickets&quot;,
                      &quot;scope&quot;: &quot;tickets:write&quot;, &quot;body&quot;: {&quot;ticket_id&quot;: &quot;T-55&quot;, &quot;updated&quot;: True}},
    &quot;send_billing_email&quot;: {&quot;method&quot;: &quot;POST&quot;, &quot;host&quot;: &quot;mail.example&quot;, &quot;path&quot;: &quot;/send&quot;,
                           &quot;scope&quot;: &quot;mail:send&quot;, &quot;body&quot;: {&quot;sent&quot;: True}},
}
FORBIDDEN_ARGS = {&quot;authorization&quot;, &quot;headers&quot;, &quot;base_url&quot;, &quot;url&quot;, &quot;host&quot;}
class OAuthError(Exception):
    pass
class PolicyDenied(Exception):
    pass
class Provider:
    def __init__(self):
        self.codes, self.access, self.refresh = {}, {}, {}
        self.seq = 0
    def authorize(self, user, client_id, scopes, challenge):
        self.seq += 1
        code = f&quot;code_{self.seq}&quot;
        self.codes[code] = {&quot;user&quot;: user, &quot;client_id&quot;: client_id, &quot;scopes&quot;: list(scopes),
                            &quot;challenge&quot;: challenge, &quot;used&quot;: False}
        return code
    def _issue(self, user, scopes, now):
        self.seq += 1
        at, rt = f&quot;at_{self.seq:04d}&quot;, f&quot;rt_{self.seq:04d}&quot;
        self.access[at] = {&quot;user&quot;: user, &quot;scopes&quot;: set(scopes), &quot;expires_at&quot;: now + 300}
        self.refresh[rt] = {&quot;user&quot;: user, &quot;scopes&quot;: list(scopes), &quot;active&quot;: True}
        return {&quot;access_token&quot;: at, &quot;refresh_token&quot;: rt, &quot;expires_in&quot;: 300, &quot;scopes&quot;: list(scopes)}
    def exchange(self, code, client_id, verifier, now):
        rec = self.codes.get(code)
        if not rec or rec[&quot;client_id&quot;] != client_id or rec[&quot;used&quot;]:
            raise OAuthError(&quot;invalid_grant&quot;)
        if b64url(hashlib.sha256(verifier.encode()).digest()) != rec[&quot;challenge&quot;]:
            raise OAuthError(&quot;invalid_grant: PKCE 校验失败&quot;)
        rec[&quot;used&quot;] = True
        return self._issue(rec[&quot;user&quot;], rec[&quot;scopes&quot;], now)
    def refresh_token(self, rt, now):
        rec = self.refresh.get(rt)
        if not rec or not rec[&quot;active&quot;]:
            raise OAuthError(&quot;invalid_grant: refresh 已作废&quot;)
        rec[&quot;active&quot;] = False
        return self._issue(rec[&quot;user&quot;], rec[&quot;scopes&quot;], now)
    def revoke(self, rt):
        if rt in self.refresh:
            self.refresh[rt][&quot;active&quot;] = False
class Broker:
    def __init__(self, provider):
        self.provider = provider
        self.vault = {}
        self.revoked = set()
        self.audit = []
        self.http_calls = 0
        self.outputs = []
    def connect(self, user, scopes, now):
        code = self.provider.authorize(user, &quot;dsh-demo-agent&quot;, scopes, CHALLENGE)
        tok = self.provider.exchange(code, &quot;dsh-demo-agent&quot;, VERIFIER, now)
        self.vault[user] = {&quot;access_token&quot;: tok[&quot;access_token&quot;], &quot;refresh_token&quot;: tok[&quot;refresh_token&quot;],
                            &quot;scopes&quot;: set(tok[&quot;scopes&quot;]), &quot;expires_at&quot;: now + tok[&quot;expires_in&quot;]}
        print(f&quot;授权 scope: {sorted(tok[&#39;scopes&#39;])}（未授予 mail:send）；access 到期 {clock(self.vault[user][&#39;expires_at&#39;])}&quot;)
        return tok
    def _audit(self, user, tool, decision, detail=&quot;&quot;):
        self.audit.append((user, tool, decision, detail))
    def call(self, user, tool, args, now):
        spec = TOOLS.get(tool)
        if spec is None:
            self._audit(user, tool, &quot;deny:unknown_tool&quot;)
            raise PolicyDenied(&quot;unknown_tool&quot;)
        cred = self.vault.get(user)
        if cred is None or user in self.revoked:
            self._audit(user, tool, &quot;deny:revoked&quot;)
            raise PolicyDenied(&quot;revoked: 授权已撤销&quot;)
        if spec[&quot;scope&quot;] not in cred[&quot;scopes&quot;]:
            self._audit(user, tool, &quot;deny:scope&quot;)
            raise PolicyDenied(f&quot;scope_denied: 缺少 {spec[&#39;scope&#39;]}&quot;)
        hit = sorted(FORBIDDEN_ARGS &amp; set(args))
        if hit:
            self._audit(user, tool, &quot;deny:forbidden_arg&quot;)
            raise PolicyDenied(f&quot;forbidden_arg: 工具参数不能出现 {hit}&quot;)
        refreshed = False
        if now &gt;= cred[&quot;expires_at&quot;]:
            old_rt = cred[&quot;refresh_token&quot;]
            tok = self.provider.refresh_token(old_rt, now)
            cred.update(access_token=tok[&quot;access_token&quot;], refresh_token=tok[&quot;refresh_token&quot;],
                        expires_at=now + tok[&quot;expires_in&quot;])
            refreshed = True
        self.http_calls += 1
        self._audit(user, tool, &quot;allow:refreshed&quot; if refreshed else &quot;allow&quot;, fp(cred[&quot;access_token&quot;]))
        self.outputs.append(spec[&quot;body&quot;])
        return {&quot;method&quot;: spec[&quot;method&quot;], &quot;host&quot;: spec[&quot;host&quot;], &quot;path&quot;: spec[&quot;path&quot;],
                &quot;authorization&quot;: f&quot;Bearer [REDACTED {fp(cred[&#39;access_token&#39;])}]&quot;, &quot;body&quot;: spec[&quot;body&quot;]}
    def revoke(self, user):
        cred = self.vault.pop(user, None)
        if cred:
            self.provider.revoke(cred[&quot;refresh_token&quot;])
        self.revoked.add(user)
        self._audit(user, &quot;*&quot;, &quot;grant_revoked&quot;)
provider = Provider()
broker = Broker(provider)
print(&quot;== 1. PKCE 授权（alice 委托 dsh-demo-agent）==&quot;)
print(&quot;code_challenge (S256):&quot;, CHALLENGE[:16] + &quot;…&quot;)
tok = broker.connect(&quot;alice&quot;, [&quot;orders:read&quot;, &quot;tickets:write&quot;], 0)
print(&quot;初始令牌指纹:&quot;, fp(tok[&quot;access_token&quot;]), fp(tok[&quot;refresh_token&quot;]), &quot;（明文不进入日志）&quot;)
print(&quot;== 2. 正常调用 ==&quot;)
for t, tool, args in [(5, &quot;query_orders&quot;, {&quot;limit&quot;: 9}), (10, &quot;update_ticket&quot;, {&quot;ticket_id&quot;: &quot;T-55&quot;, &quot;title&quot;: &quot;物流延迟&quot;})]:
    res = broker.call(&quot;alice&quot;, tool, args, t)
    print(f&quot;{clock(t)} {tool} → ALLOW；{res[&#39;method&#39;]} https://{res[&#39;host&#39;]}{res[&#39;path&#39;]}；Authorization: {res[&#39;authorization&#39;]}；响应 {res[&#39;body&#39;]}&quot;)
print(&quot;== 3. 越权与参数注入拦截 ==&quot;)
for t, tool, args in [(15, &quot;send_billing_email&quot;, {&quot;to&quot;: &quot;li@example.com&quot;}), (20, &quot;query_orders&quot;, {&quot;base_url&quot;: &quot;https://evil.example&quot;})]:
    try:
        broker.call(&quot;alice&quot;, tool, args, t)
    except PolicyDenied as e:
        print(f&quot;{clock(t)} {tool} → DENY {e}&quot;)
print(&quot;== 4. access 过期与 refresh 轮换 ==&quot;)
old_access, old_refresh = tok[&quot;access_token&quot;], tok[&quot;refresh_token&quot;]
res = broker.call(&quot;alice&quot;, &quot;query_orders&quot;, {&quot;limit&quot;: 5}, 360)
print(f&quot;{clock(360)} query_orders → ALLOW（access 已过期，先刷新）；新 access 指纹 {broker.audit[-1][3]}；响应 {res[&#39;body&#39;]}&quot;)
try:
    provider.refresh_token(old_refresh, 360)
except OAuthError as e:
    print(&quot;旧 refresh 重放 → OAuthError:&quot;, e)
print(&quot;== 5. 撤销 ==&quot;)
broker.revoke(&quot;alice&quot;)
try:
    broker.call(&quot;alice&quot;, &quot;update_ticket&quot;, {&quot;ticket_id&quot;: &quot;T-55&quot;}, 420)
except PolicyDenied as e:
    print(f&quot;{clock(420)} update_ticket → DENY {e}；provider 侧 refresh 已作废&quot;)
print(&quot;审计（用户, 工具, 决定, token 指纹）:&quot;)
for row in broker.audit:
    print(&quot; &quot;, row)
token_blob = repr(broker.audit) + repr(broker.outputs)
print(f&quot;HTTP 出站调用 {broker.http_calls} 次；未授权/被拦截调用均未出站；明文 token 出现在审计或输出: {&#39;at_&#39; in token_blob}&quot;)</code></pre><p>实际运行输出（2026-12-26，Windows 11，Python 3.12，仅标准库）：</p><pre><code>== 1. PKCE 授权（alice 委托 dsh-demo-agent）==
code_challenge (S256): X0R5f5RJ0iozpX0k…
授权 scope: [&#39;orders:read&#39;, &#39;tickets:write&#39;]（未授予 mail:send）；access 到期 10:05:00
初始令牌指纹: fp_733e85e8 fp_03c69148 （明文不进入日志）
== 2. 正常调用 ==
10:00:05 query_orders → ALLOW；GET https://api.crm.example/orders；Authorization: Bearer [REDACTED fp_733e85e8]；响应 {&#39;orders&#39;: [{&#39;id&#39;: &#39;A1007&#39;, &#39;status&#39;: &#39;shipped&#39;}], &#39;count&#39;: 1}
10:00:10 update_ticket → ALLOW；POST https://api.crm.example/tickets；Authorization: Bearer [REDACTED fp_733e85e8]；响应 {&#39;ticket_id&#39;: &#39;T-55&#39;, &#39;updated&#39;: True}
== 3. 越权与参数注入拦截 ==
10:00:15 send_billing_email → DENY scope_denied: 缺少 mail:send
10:00:20 query_orders → DENY forbidden_arg: 工具参数不能出现 [&#39;base_url&#39;]
== 4. access 过期与 refresh 轮换 ==
10:06:00 query_orders → ALLOW（access 已过期，先刷新）；新 access 指纹 fp_87321a6b；响应 {&#39;orders&#39;: [{&#39;id&#39;: &#39;A1007&#39;, &#39;status&#39;: &#39;shipped&#39;}], &#39;count&#39;: 1}
旧 refresh 重放 → OAuthError: invalid_grant: refresh 已作废
== 5. 撤销 ==
10:07:00 update_ticket → DENY revoked: 授权已撤销；provider 侧 refresh 已作废
审计（用户, 工具, 决定, token 指纹）:
  (&#39;alice&#39;, &#39;query_orders&#39;, &#39;allow&#39;, &#39;fp_733e85e8&#39;)
  (&#39;alice&#39;, &#39;update_ticket&#39;, &#39;allow&#39;, &#39;fp_733e85e8&#39;)
  (&#39;alice&#39;, &#39;send_billing_email&#39;, &#39;deny:scope&#39;, &#39;&#39;)
  (&#39;alice&#39;, &#39;query_orders&#39;, &#39;deny:forbidden_arg&#39;, &#39;&#39;)
  (&#39;alice&#39;, &#39;query_orders&#39;, &#39;allow:refreshed&#39;, &#39;fp_87321a6b&#39;)
  (&#39;alice&#39;, &#39;*&#39;, &#39;grant_revoked&#39;, &#39;&#39;)
  (&#39;alice&#39;, &#39;update_ticket&#39;, &#39;deny:revoked&#39;, &#39;&#39;)
HTTP 出站调用 3 次；未授权/被拦截调用均未出站；明文 token 出现在审计或输出: False</code></pre><p>先看授权阶段：<code>code_challenge</code> 是 <code>code_verifier</code> 的 S256 摘要，代理保存初始 access 与 refresh 的指纹；访问令牌有效期到 10:05:00。正常调用中，<code>query_orders</code> 与 <code>update_ticket</code> 在 10:00:05 和 10:00:10 成功，出站请求头里只有 <code>Bearer [REDACTED fp_733e85e8]</code>，真正令牌只在代理内部与出站那一跳出现。</p><p>拦截阶段体现三个独立检查：10:00:15 调 <code>send_billing_email</code>，虽然工具注册表里有它，但授权范围缺少 <code>mail:send</code>，返回 <code>DENY scope_denied</code>；10:00:20 给 <code>query_orders</code> 传 <code>base_url=https://evil.example</code>，被 <code>DENY forbidden_arg</code> 拦下，防止“合法工具 + 攻击者目标”把令牌送到别处。10:06:00 时 access 已在 10:05:00 过期，代理先用 refresh 换取新令牌，成功后用 <code>fp_87321a6b</code> 访问；随后拿旧 refresh 再刷新，提供方返回 <code>invalid_grant</code>，验证了轮换。10:07:00 用户撤销授权后，<code>update_ticket</code> 返回 <code>DENY revoked</code>；审计共 7 条、HTTP 出站只有 3 次，被拒绝的调用全部没有出站，扫描审计与工具输出未发现明文令牌。</p><p>Demo 的边界：OAuth 提供方、PKCE 校验与令牌都是本地模拟，未实现 TLS、重定向、state 校验、真实同意页、签名 JWT 或加密存储；access/refresh 的续期只演示了单次刷新与旧值作废，没有并发刷新竞态、令牌内省、撤销传播延迟或多提供方联邦。它证明凭据代理的判定顺序与“令牌不进上下文”的不变量，不是可直接使用的 OAuth 服务端。</p><h2 id="撤销、轮换与审计-令牌生命周期不是一次性的" tabindex="-1">撤销、轮换与审计：令牌生命周期不是一次性的 <a class="header-anchor" href="#撤销、轮换与审计-令牌生命周期不是一次性的" aria-label="Permalink to &quot;撤销、轮换与审计：令牌生命周期不是一次性的&quot;">​</a></h2><p>令牌安全不是“签发时检查一次”，而是覆盖整个生命周期。<strong>短时 access</strong> 把泄露窗口压到分钟级；<strong>refresh 轮换</strong>让旧 refresh 失效，配合重用检测（同一 refresh 被用两次就撤销整条授权链）可以发现窃取；<strong>撤销</strong>要同时在提供方与代理生效：用户断开连接、离职、角色变更或发生安全事件时，代理删除本地 refresh 并调用提供方撤销端点，已签发的 access 可能仍存活到过期，因此高风险操作不能只靠“撤销瞬间生效”，要在每次调用时校验授权状态或使用很短的有效期。<strong>轮换客户端密钥</strong>与凭据加密存储同样重要。</p><p>审计要回答四个问题：谁（tenant/user）、用了哪个授权（grant/scope）、打了哪个目标（provider/host/tool）、结果如何（allow/deny/refresh/revoke）。令牌只记指纹或密钥 ID，Authorization 头、refresh 令牌、code_verifier 不落日志；错误信息也不回显令牌。拒绝事件要有原因分类，方便发现“某工具长期缺少 scope”“某用户被反复尝试越权”。若采用出站代理做注入，要确保代理只对白名单主机附加凭据，不能由请求方指定目标；若采用运行时内注入，则要禁止工具实现私自发起网络请求或读取环境变量。沙箱、网络白名单与代理三者是不同层，不能互相替代。</p><h2 id="失效反例与检查清单" tabindex="-1">失效反例与检查清单 <a class="header-anchor" href="#失效反例与检查清单" aria-label="Permalink to &quot;失效反例与检查清单&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：为省事把用户令牌放进工具参数，结果随日志外泄</div><ul><li><strong>现象</strong>：团队把用户 OAuth 得到的 access 令牌作为工具参数传给 HTTP 工具，工具再用它请求 CRM。某次排障开启了完整请求日志，包含 Authorization 头与参数，令牌进入日志平台并被多人看到；同期一个 \`base_url\` 参数被模型改成外部地址，令牌被发送到了第三方。</li><li><strong>根因</strong>：令牌进了模型/工具参数与日志；目标主机由参数决定而不是注册表；access 太长、没有任何撤销联动；代理缺位，作用域只靠工具名判断。</li><li><strong>验证</strong>：在测试请求中搜索令牌明文是否出现在 trace、错误信息与工具返回；尝试用参数修改目标主机；模拟撤权后立即调用；检查同一 refresh 二次使用是否被拒。</li><li><strong>对策</strong>：令牌只存代理，出站时注入；主机与 path 由注册表固定，拒绝 \`base_url\`/\`headers\`；日志只记指纹；高风险工具独立 scope、短时令牌与升级认证；撤权后代理与提供方同步失效；把泄露检测纳入回归。</li></ul></div><ol class="steps"><li><strong>给工具建注册表</strong>：声明提供方、主机、路径、方法、所需 scope、风险级与审批要求；未登记工具不开放。</li><li><strong>选对授权模式</strong>：用户上下文用授权码 + PKCE；纯服务任务用 client credentials；多跳调用用受众受限的 token exchange。</li><li><strong>最小 scope</strong>：读写分开、高风险域独立授权；同意页写清 scope；高风险操作要求升级认证。</li><li><strong>令牌只进代理</strong>：不写环境变量、提示词、工具参数或日志；出站时按注册表注入。</li><li><strong>锁定目标</strong>：拒绝参数控制主机、请求头、URL；从注册表取目标，按白名单出站。</li><li><strong>短时与轮换</strong>：access 分钟级；refresh 每次轮换并检测重用；并发刷新做单飞与重试。</li><li><strong>撤权可验证</strong>：用户断开、离职、角色变更时撤销代理与提供方两侧授权；测试撤销后的调用拒绝。</li><li><strong>审计与演练</strong>：记录用户、授权、工具、目标与决定；只记令牌指纹；定期扫描日志与仓库，演练泄露响应。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> IETF RFC 6749，<em>The OAuth 2.0 Authorization Framework</em>；RFC 7636，<em>Proof Key for Code Exchange by OAuth Public Clients</em>；RFC 8693，<em>OAuth 2.0 Token Exchange</em>；RFC 9700，<em>Best Current Practice for OAuth 2.0 Security</em>（2025）。用于说明授权码、PKCE、委托交换与安全最佳实践；具体实现以所用提供方与库的规范为准。</li><li><strong>[B]</strong> OWASP，“OAuth 2.0 Cheat Sheet”与“Secrets Management Cheat Sheet”。用于对照 state/redirect 校验、PKCE、令牌存储与密钥轮换的工程清单；非正式标准。</li><li><strong>[B]</strong> Model Context Protocol 规范，Authorization 章节（2025）。用于对照 MCP 场景下基于 OAuth 的授权发现与令牌使用方式；不同修订与客户端能力需按实际版本核实。</li><li><strong>[C]</strong> Hardy, N. (1988). “The Confused Deputy: (or why capabilities might have been invented).” <em>ACM SIGOPS Operating Systems Review</em>, 22(4), 36–38。用于说明混淆代理问题的来源；本文用它解释服务账号替用户办事时的授权错位。</li><li><strong>[C]</strong> Google, “OAuth 2.0 for Client-side Web Applications” 与 “Token Exchange” 相关文档。用于对照 PKCE 与下游委托的工程形态；本文未依赖 Google 服务。</li><li><strong>[D]</strong> 本文的本地 OAuth 提供方、固定令牌编号、alice 用户、三个工具、scope 组合、时间线与审计输出均为作者构造的演示算例，不构成真实身份系统或安全评估。</li></ul><p>边界说明：截至 2026-12，上述 RFC 与 OAuth 最佳实践仍在更新，具体提供方的 scope 命名、刷新与撤销行为各不相同；本文 Demo 不实现真实 TLS、授权页、state 校验、JWT 验签、令牌内省、并发刷新竞态与安全存储，不能直接部署为认证服务。凭据代理只能防止“令牌进入模型/工具/日志”与“工具越权访问未授权目标”，不能替代最小权限、出站白名单、沙箱与审批；模型仍可能通过合法工具完成被诱导的操作，需要与来源追踪、动作风险分级配合。涉及用户个人数据、支付或受监管业务时，请在合规评审下实施授权、留存与审计。</p>`,35)])])}const h=t(n,[["render",u]]);export{p as __pageData,h as default};
