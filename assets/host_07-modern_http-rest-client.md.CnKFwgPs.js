import{_ as e,o as r,c as o,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"Qt HTTP/REST 客户端：认证、重试与 JSON 模型","description":"从 401 刷新风暴讲起，给出 Qt 6 + QNetworkAccessManager 的 REST 客户端设计：单飞 token 刷新、按幂等性重试、传输超时、JSON 边界校验与错误呈现，并附可运行的本地 Mock API Demo。","frontmatter":{"title":"Qt HTTP/REST 客户端：认证、重试与 JSON 模型","description":"从 401 刷新风暴讲起，给出 Qt 6 + QNetworkAccessManager 的 REST 客户端设计：单飞 token 刷新、按幂等性重试、传输超时、JSON 边界校验与错误呈现，并附可运行的本地 Mock API Demo。","outline":[2,3]},"headers":[],"relativePath":"host/07-modern/http-rest-client.md","filePath":"host/07-modern/http-rest-client.md","lastUpdated":1798101588000}'),a={name:"host/07-modern/http-rest-client.md"};function s(d,t,l,i,c,u){return r(),o("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">上位机 · 07 现代架构与框架</div><h1>Qt HTTP/REST 客户端：认证、重试与 JSON 模型</h1><p class="doc-lead">REST 客户端不是给 <code>QNetworkAccessManager</code> 包一层 <code>get()</code> 就完了。令牌会过期、刷新会并发、网络会超时、服务会 503、JSON（JavaScript Object Notation）会缺字段；每一个分支都决定用户看到的是“稍后自动恢复”还是“被踢下线”或“重复提交”。本文用一次 20 个面板同时 401 的现场事故，讲清认证、重试、超时和 JSON 边界，并给出一个可在本机跑通的 Mock API（Application Programming Interface）Demo；读完后你能为 Qt 客户端划清令牌管理、请求重试与数据校验的边界，并判断哪些问题该在客户端解决、哪些必须交给服务端。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MOD-HTTP</span><span class="chip">维度：07 · Qt 网络与客户端架构</span><span class="chip tone-brand">基线：Qt 6.5 LTS · QNetworkAccessManager · JSON API</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-20-个面板同时-401-用户被随机踢下线" tabindex="-1">工程现场：20 个面板同时 401，用户被随机踢下线 <a class="header-anchor" href="#工程现场-20-个面板同时-401-用户被随机踢下线" aria-label="Permalink to &quot;工程现场：20 个面板同时 401，用户被随机踢下线&quot;">​</a></h2><p>一个产线监控上位机接入了新的 REST（Representational State Transfer，表述性状态转移）后端，访问令牌 30 分钟过期，刷新令牌每次使用后轮换。界面有 20 个独立面板：告警、设备列表、批次、统计、趋势……每个面板有自己的加载逻辑，都在启动或刷新时直接调用 <code>QNetworkAccessManager::get()</code>。令牌过期后的某个时刻，20 个请求几乎同时返回 401，20 段代码各自去刷新令牌，只有第一个成功；其余 19 个拿到 <code>invalid_grant</code>，其中几个按“刷新失败就退出登录”处理，界面弹回登录页。用户感到的是“聊着天突然被踢下线”，而且每次发生的时间点不固定。</p><p>同一时期还出现了第二个问题：确认告警的 POST 在超时后被统一重试逻辑重发，服务端没有幂等键，结果生成两条确认记录，统计报表翻倍。两个问题看似一个是认证、一个是重试，根因却是同一个：客户端没有把“请求”当作带身份、可重放性与错误语义的对象来建模，而是把每个面板的 HTTP（HyperText Transfer Protocol，超文本传输协议）调用各写一遍，401、超时、5xx 的处理散落在各处。</p><p>一个可维护的 REST 客户端要把三件事从业务代码里收回来：令牌生命周期（拿到、刷新、失效、单飞）、请求生命周期（超时、重试、取消、错误分类）、数据边界（JSON 解析、字段校验、类型转换）。三者有先后：先有身份才谈重试，先能判断幂等才决定重试，先把响应解析成领域模型才谈界面呈现。下面按这个顺序展开，最后给出可运行 Demo。</p><h2 id="直觉模型-请求是-有身份、有期限、可重放-的委托" tabindex="-1">直觉模型：请求是“有身份、有期限、可重放”的委托 <a class="header-anchor" href="#直觉模型-请求是-有身份、有期限、可重放-的委托" aria-label="Permalink to &quot;直觉模型：请求是“有身份、有期限、可重放”的委托&quot;">​</a></h2><p>把每个请求想成一次委托，有四条属性。身份：带着 <code>Authorization: Bearer ...</code>，代表某个用户或设备；它可能过期，也可能被服务端撤销。期限：连接、传输与排队都有超时，超过就应中止并归类为网络错误，而不是无限等待。可重放性：GET、HEAD、PUT、DELETE 等按 HTTP 语义是幂等的（重复执行效果相同），POST 通常不是；只有可重放的请求才适合自动重试，或者必须带幂等键让服务端识别重复。数据契约：响应体是 JSON（JavaScript Object Notation），但“是 JSON”不等于“符合我们的模型”，缺字段、类型错、值域越界都应视为契约错误。</p><p>这四条决定了重试与错误处理的形状。令牌过期（401）不是“重试原请求”的同义词：要先刷新令牌，再用新令牌重放；若刷新也失败，转入重新登录，而不是无限循环。503 与 429 通常是暂时性的，可以按 <code>Retry-After</code> 与退避策略重试；400、404、422 是请求本身有问题，重试不会改变结果。网络超时对 GET 可以重试一次，对 POST 则要看是否带幂等键；没有幂等键的 POST 宁可返回“状态未知，请确认”，也不要悄悄重发。</p><div class="table-wrap"><table class="data"><caption>表 1 · 请求的可重放性与重试边界（条件：遵循 RFC 9110 语义；业务接口可用幂等键把非幂等方法变成可重放，服务端必须真正去重）</caption><thead><tr><th>方法/操作</th><th>安全</th><th>幂等</th><th>自动重试条件</th><th>说明</th></tr></thead><tbody><tr><td>GET / HEAD</td><td>是</td><td>是</td><td>网络错误、超时、429、500/502/503/504</td><td>读取类；仍要设重试上限与预算</td></tr><tr><td>PUT / DELETE</td><td>否</td><td>是</td><td>同上，但确认业务语义确为幂等</td><td>“把资源设为此值”或“删除指定资源”；响应可不同</td></tr><tr><td>POST（无幂等键）</td><td>否</td><td>否</td><td>不自动重试</td><td>超时后结果未知；向用户确认或先查询再决定</td></tr><tr><td>POST（带幂等键）</td><td>否</td><td>业务上可重放</td><td>网络错误、超时、503，且键在有效期内</td><td>服务端按幂等键去重并返回同一结果</td></tr><tr><td>PATCH</td><td>否</td><td>不一定</td><td>仅当接口文档声明幂等</td><td>部分更新可能是增量语义，重放会叠加</td></tr></tbody></table></div><h2 id="认证-令牌生命周期与单飞刷新" tabindex="-1">认证：令牌生命周期与单飞刷新 <a class="header-anchor" href="#认证-令牌生命周期与单飞刷新" aria-label="Permalink to &quot;认证：令牌生命周期与单飞刷新&quot;">​</a></h2><p>访问令牌（access token）与刷新令牌（refresh token）要分开管理：访问令牌短期有效、随请求发送；刷新令牌用于换取新的访问令牌，不应随每个业务请求发送。刷新令牌轮换（每次刷新后旧令牌失效）是降低泄露风险的常见设计，但它要求客户端严格串行化刷新：同一时刻只允许一个刷新请求在途，其他遇到 401 的调用排队等待结果，刷新成功后一起重放。这个模式常被称为“单飞”（single-flight）。如果客户端做不到，就会出现本文开头的 19 个失败。</p><p>401 与 403 的语义要分清：401 表示未认证或凭据过期，通常可以尝试刷新一次；403 表示已认证但无权访问，刷新令牌也无济于事。即使 401，也必须只重放一次——用新令牌再次收到 401 时，应视为认证失败并退出，而不是进入“刷新—重试—再刷新”的循环。并发等待者共享刷新结果；如果刷新失败，所有等待者都应得到同一个认证错误。刷新本身也要有超时、重试上限与错误分类，不能让一个挂起的刷新把 20 个面板全部卡死。</p><p>令牌存哪里同样重要。Windows 桌面端可放进 Windows Credential Manager 或使用 DPAPI（Data Protection API）保护；不要把访问令牌、刷新令牌明文写进 <code>QSettings</code>、日志、崩溃转储或 URL 查询串。日志里只记录令牌类型、哈希前缀或会话 ID，绝不记录完整令牌。传输层必须使用 TLS（Transport Layer Security）并校验证书；遇到证书错误应显式失败并提示，而不是用“忽略 SSL 错误”的开关放行。若产品使用设备证书或企业代理，把这些作为部署前置条件写清楚，并在真实代理环境下验证。</p><div class="table-wrap"><table class="data"><caption>表 2 · 令牌与会话信息的保存方式（条件：单用户桌面端或工位机；多用户共用设备时还要处理系统级凭据与用户隔离）</caption><thead><tr><th>存储方式</th><th>安全性</th><th>适用条件</th><th>注意事项</th></tr></thead><tbody><tr><td>Windows Credential Manager</td><td>高</td><td>需要持久化刷新令牌的桌面应用</td><td>按当前用户隔离；换用户/换机器需重新登录</td></tr><tr><td>DPAPI（<code>CryptProtectData</code>）加密文件</td><td>高</td><td>需要自定义加密配置或附加数据</td><td>绑定用户/机器范围；备份与迁移要重新加密</td></tr><tr><td>内存中的 token store</td><td>中</td><td>短会话、可接受重启后重新登录</td><td>崩溃转储与调试器可能读出；退出时清空</td></tr><tr><td><code>QSettings</code> 明文</td><td>低</td><td>不应保存任何令牌</td><td>注册表/INI 可读；容易进入日志与备份</td></tr><tr><td>URL 查询参数</td><td>极低</td><td>不适用</td><td>进入代理日志、浏览器历史与服务端访问日志</td></tr></tbody></table></div><h2 id="超时、重试与取消-只重放可重放的请求" tabindex="-1">超时、重试与取消：只重放可重放的请求 <a class="header-anchor" href="#超时、重试与取消-只重放可重放的请求" aria-label="Permalink to &quot;超时、重试与取消：只重放可重放的请求&quot;">​</a></h2><p>Qt 6 里 <code>QNetworkRequest::setTransferTimeout(ms)</code> 可以为单次传输设置超时；超时后 <code>QNetworkReply</code> 结束并给出错误（Demo 的 PySide6 6.12.1 上观察到 <code>TimeoutError</code>，不同版本的错误码可能不同，应以状态属性是否为空与错误枚举共同判断）。这个超时是“整个传输”的上限，不等于连接超时；如果还要更细粒度的 DNS（Domain Name System，域名系统）、连接、首字节超时，需要额外的定时器或网络层配置。对用户而言，“超时”应当映射成一个可理解的错误：若请求可重放，就自动重试并提示“正在重试”；重试耗尽后展示“网络不稳定，请稍后重试”，同时保留手动重试入口。</p><p>重试策略要同时限制三件事：哪些错误、最多几次、间隔多久。常见做法是对 429、500、502、503、504 与网络错误做指数退避加抖动，初始 100–500 ms、上限数秒，并尊重 <code>Retry-After</code>；遇到 400/401（刷新后仍失败）/403/404/422 不重试。重试次数通常 2–3 次足够，再多只会把请求堆在上游故障期间；还要设总预算或熔断，例如同一主机连续多次失败就暂停新请求，显示离线状态。音频/轮询类高频请求更要限制重试，避免故障时把线程池和网络栈打满。</p><p>取消与生命周期容易出 bug。页面关闭或用户切换筛选时，旧的 <code>QNetworkReply</code> 还在路上；回调里若继续更新已经销毁的控件，或者把旧响应写进新筛选结果，就会产生错乱。请求对象应对应一个“代次”（generation）或可取消句柄，回调前检查是否仍有效；<code>QNetworkReply</code> 在完成后必须 <code>deleteLater()</code>，避免泄漏。坚持“谁创建、谁释放”，不要在槽里直接 <code>delete reply</code>。</p><pre><code>
# 两个并发 GET 都带着已过期的 access-1
GET /api/alarms?limit=50 HTTP/1.1
Authorization: Bearer access-1
-&gt; 401 {&quot;error&quot;:&quot;token_expired&quot;}

POST /api/token HTTP/1.1
Content-Type: application/json
{&quot;refresh_token&quot;:&quot;refresh-1&quot;}
-&gt; 200 {&quot;access_token&quot;:&quot;access-2&quot;,&quot;refresh_token&quot;:&quot;refresh-2&quot;}   # 只刷新一次

GET /api/alarms?limit=50 HTTP/1.1
Authorization: Bearer access-2
-&gt; 200 {&quot;alarms&quot;:[{&quot;id&quot;:&quot;A-1001&quot;,&quot;device&quot;:&quot;BMS-01&quot;,&quot;severity&quot;:&quot;critical&quot;,...}, ...]}

# 503 带 Retry-After；客户端等待后重试
GET /api/alarms?limit=50&amp;flaky=1 HTTP/1.1
-&gt; 503 {&quot;error&quot;:&quot;busy&quot;}   Retry-After: 0
GET /api/alarms?limit=50&amp;flaky=1 HTTP/1.1
-&gt; 200 {&quot;alarms&quot;:[...]}
</code></pre><p>下面是与 Demo 等价的 C++ 关键点，展示请求构造、超时、完成回调与资源释放；真正的重试与刷新状态机较长，见 Demo。注意 <code>QNetworkReply::error()</code> 对 HTTP 4xx/5xx 也会返回非零（例如 401 是认证错误、404 是内容未找到），所以不能简单地“有 error 就网络失败”，要先看 HTTP 状态码属性与状态是否为空，再分类。</p><pre><code>
// C++ 关键点示意；完整重试/刷新状态机见下文 PySide6 Demo
QNetworkRequest req{QUrl(baseUrl + &quot;/api/alarms?limit=50&quot;)};
req.setTransferTimeout(1200);                         // 单次请求的总传输时限，ms
req.setRawHeader(&quot;Authorization&quot;, &quot;Bearer &quot; + token.toUtf8());
req.setRawHeader(&quot;Accept&quot;, &quot;application/json&quot;);
QNetworkReply *reply = nam.get(req);
connect(reply, &amp;QNetworkReply::finished, this, [this, reply, attempt] {
    const QVariant statusAttr = reply-&gt;attribute(QNetworkRequest::HttpStatusCodeAttribute);
    const QByteArray raw = reply-&gt;readAll();
    const auto error = reply-&gt;error();                // 超时/取消/连接失败等
    const QString retryAfter = reply-&gt;rawHeader(&quot;Retry-After&quot;);
    reply-&gt;deleteLater();                             // reply 的生命周期由连接管理
    handleReply(statusAttr, raw, error, retryAfter, attempt);
});
</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · 响应分类、重试决策与用户呈现（条件：访问令牌可单飞刷新；所有请求有单次传输超时；重试次数可配置）</caption><thead><tr><th>结果</th><th>是否重试</th><th>等待与动作</th><th>对用户呈现</th></tr></thead><tbody><tr><td>网络错误 / 传输超时</td><td>仅可重放请求，最多 2–3 次</td><td>指数退避 + 抖动；总预算内</td><td>“网络不稳定，正在重试…”；耗尽后可手动重试</td></tr><tr><td>401（首次）</td><td>刷新后重放一次</td><td>单飞刷新；等待者共享结果</td><td>刷新期间显示加载态，不弹登录框</td></tr><tr><td>401（刷新后）/ 403</td><td>否</td><td>清会话、跳登录或无权限提示</td><td>“登录已过期”或“没有权限”，不要显示成网络错误</td></tr><tr><td>429</td><td>是</td><td>优先按 <code>Retry-After</code>，否则退避</td><td>“请求过于频繁，稍后自动重试”</td></tr><tr><td>500/502/503/504</td><td>可重放请求可重试</td><td>退避；尊重 <code>Retry-After</code></td><td>“服务暂时不可用”；重试耗尽后给出手动入口</td></tr><tr><td>400/404/409/422</td><td>否</td><td>解析错误体，按字段提示</td><td>指出具体字段或资源问题，不提供“再试一次”</td></tr><tr><td>200 但 JSON 契约不符</td><td>否</td><td>记录原始响应与服务端追踪 ID（脱敏）</td><td>“数据格式异常，请联系支持”；避免空表格假装正常</td></tr></tbody></table></div><h2 id="json-边界-把响应解析成可验证的领域模型" tabindex="-1">JSON 边界：把响应解析成可验证的领域模型 <a class="header-anchor" href="#json-边界-把响应解析成可验证的领域模型" aria-label="Permalink to &quot;JSON 边界：把响应解析成可验证的领域模型&quot;">​</a></h2><p>收到 200 与一段 JSON 只是开始。客户端要在边界处完成三件事：解析、校验、转换。解析用 <code>QJsonDocument::fromJson</code>（Qt 6 中出错时可用 <code>QJsonParseError</code> 获取偏移与错误码）；校验要检查必需字段是否存在、类型是否正确、枚举值是否在允许集合、数值是否在合理范围；转换是把通用的 <code>QJsonObject</code> 变成强类型模型（例如 <code>Alarm</code> 结构体），让界面层不直接依赖字段名。不要一路用 <code>QVariantMap</code> 传下去：字段缺了会在某个界面表达式里变成“空字符串”或 0，问题离根因越来越远。</p><p>契约还要考虑演进：新增字段应被忽略而不是报错；删除或重命名字段应有版本或兼容策略；枚举值新增时，客户端应明确是“未知类型”还是“解析失败”。时间统一用带时区的 ISO 8601 字符串（例如 <code>2026-12-24T06:00:00Z</code>）并在进入模型时转成 UTC（Coordinated Universal Time，协调世界时）；数值与单位分开存，避免把“12.4 V”当字符串比较；金额、计数等对精度敏感的字段要约定整数或十进制表示。错误响应也要有统一结构，RFC 9457 的 <code>application/problem+json</code> 是一个可参考的通用格式；即使后端不用它，客户端也应把 <code>error</code>、<code>message</code>、<code>traceId</code> 作为可选字段读取并写入日志。</p><p>错误分类应独立于界面文案。Demo 中把 <code>ApiError</code> 分为 <code>network</code>、<code>auth</code>、<code>http</code>、<code>schema</code> 四类：网络类可以重试，认证类需要刷新或重新登录，HTTP 类按状态码映射，schema 类说明后端契约变了或代理返回了错误页面。界面根据“种类 + 状态码 + 用户动作”决定展示，而不是在控件的错误回调里硬编码“请求失败”。</p><h2 id="可运行-demo-本地-mock-api-上的-401、503、schema-与超时" tabindex="-1">可运行 Demo：本地 Mock API 上的 401、503、schema 与超时 <a class="header-anchor" href="#可运行-demo-本地-mock-api-上的-401、503、schema-与超时" aria-label="Permalink to &quot;可运行 Demo：本地 Mock API 上的 401、503、schema 与超时&quot;">​</a></h2><p>Demo 用 PySide6 6.12.1 的 <code>QtNetwork</code> 实现一个回调式 <code>RestClient</code>，并在本机起一个 <code>ThreadingHTTPServer</code> 模拟 API：初始访问令牌 <code>access-1</code> 已过期、刷新令牌为 <code>refresh-1</code>，服务端只允许刷新一次并轮换刷新令牌；<code>/api/alarms?flaky=1</code> 第一次返回 503 且带 <code>Retry-After: 0</code>；<code>/api/alarms?bad=1</code> 返回缺少字段的 JSON；<code>/api/slow</code> 第一次故意延迟 0.9 秒；<code>/api/missing</code> 返回 404。请求传输超时默认 1,200 ms，慢接口单独用 350 ms 触发超时。运行环境为 Python 3.12.14、PySide6 6.12.1（Qt 6.12.1），2026-12-24；全部走本机 HTTP，没有 TLS、代理与真实登录页面。</p><pre><code>
import json
import sys
import threading
import time
from dataclasses import dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from PySide6.QtCore import QEventLoop, QObject, QTimer, QUrl, Qt
from PySide6.QtNetwork import QNetworkAccessManager, QNetworkReply, QNetworkRequest
from PySide6.QtWidgets import QApplication

ALARMS = [
    {&quot;id&quot;: &quot;A-1001&quot;, &quot;device&quot;: &quot;BMS-01&quot;, &quot;severity&quot;: &quot;critical&quot;, &quot;value&quot;: 12.41, &quot;unit&quot;: &quot;V&quot;},
    {&quot;id&quot;: &quot;A-1002&quot;, &quot;device&quot;: &quot;BMS-02&quot;, &quot;severity&quot;: &quot;warning&quot;, &quot;value&quot;: 38.0, &quot;unit&quot;: &quot;C&quot;},
    {&quot;id&quot;: &quot;A-1003&quot;, &quot;device&quot;: &quot;BMS-03&quot;, &quot;severity&quot;: &quot;info&quot;, &quot;value&quot;: 0.91, &quot;unit&quot;: &quot;A&quot;},
]


class ApiError(Exception):
    def __init__(self, kind, message, status=None):
        super().__init__(message)
        self.kind = kind
        self.status = status


@dataclass(frozen=True)
class Alarm:
    id: str
    device: str
    severity: str
    value: float
    unit: str

    @classmethod
    def from_json(cls, obj):
        if not isinstance(obj, dict):
            raise TypeError(&quot;alarm must be an object&quot;)
        for key in (&quot;id&quot;, &quot;device&quot;, &quot;severity&quot;, &quot;value&quot;, &quot;unit&quot;):
            if key not in obj:
                raise KeyError(f&quot;missing field: {key}&quot;)
        if obj[&quot;severity&quot;] not in (&quot;info&quot;, &quot;warning&quot;, &quot;critical&quot;):
            raise ValueError(&quot;bad severity&quot;)
        return cls(str(obj[&quot;id&quot;]), str(obj[&quot;device&quot;]), obj[&quot;severity&quot;], float(obj[&quot;value&quot;]), str(obj[&quot;unit&quot;]))


class MockApi:
    def __init__(self):
        self.lock = threading.Lock()
        self.refresh_calls = 0
        self.flaky_calls = 0
        self.slow_calls = 0
        self.valid_access = &quot;access-2&quot;
        self.valid_refresh = &quot;refresh-1&quot;
        MockApi.port = None

    def handle(self, handler):
        parsed = urlparse(handler.path)
        query = parse_qs(parsed.query)
        auth = handler.headers.get(&quot;Authorization&quot;, &quot;&quot;)
        if parsed.path == &quot;/api/token&quot; and handler.command == &quot;POST&quot;:
            length = int(handler.headers.get(&quot;Content-Length&quot;, &quot;0&quot;))
            body = json.loads(handler.rfile.read(length) or b&quot;{}&quot;)
            with self.lock:
                self.refresh_calls += 1
                ok = body.get(&quot;refresh_token&quot;) == self.valid_refresh and self.refresh_calls == 1
                if ok:
                    self.valid_refresh = &quot;refresh-2&quot;
            if not ok:
                return 400, {&quot;error&quot;: &quot;invalid_grant&quot;}
            return 200, {&quot;access_token&quot;: &quot;access-2&quot;, &quot;refresh_token&quot;: &quot;refresh-2&quot;}
        if auth != f&quot;Bearer {self.valid_access}&quot;:
            return 401, {&quot;error&quot;: &quot;token_expired&quot;}
        if parsed.path == &quot;/api/alarms&quot;:
            if query.get(&quot;bad&quot;) == [&quot;1&quot;]:
                return 200, {&quot;alarms&quot;: [{&quot;device&quot;: &quot;BMS-01&quot;}]}
            if query.get(&quot;flaky&quot;) == [&quot;1&quot;]:
                with self.lock:
                    self.flaky_calls += 1
                    first = self.flaky_calls == 1
                if first:
                    return 503, {&quot;error&quot;: &quot;busy&quot;}
            return 200, {&quot;alarms&quot;: ALARMS}
        if parsed.path == &quot;/api/slow&quot;:
            with self.lock:
                self.slow_calls += 1
                first = self.slow_calls == 1
            if first:
                time.sleep(0.9)
            return 200, {&quot;alarms&quot;: ALARMS[:1]}
        return 404, {&quot;error&quot;: &quot;not_found&quot;}


API = MockApi()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def _respond(self, status, payload):
        body = json.dumps(payload).encode(&quot;utf-8&quot;)
        try:
            self.send_response(status)
            self.send_header(&quot;Content-Type&quot;, &quot;application/json&quot;)
            self.send_header(&quot;Content-Length&quot;, str(len(body)))
            if status == 503:
                self.send_header(&quot;Retry-After&quot;, &quot;0&quot;)
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, OSError):
            pass

    def do_GET(self):
        status, payload = API.handle(self)
        self._respond(status, payload)

    def do_POST(self):
        status, payload = API.handle(self)
        self._respond(status, payload)


class RestClient(QObject):
    def __init__(self, base_url, access_token, refresh_token, timeout_ms=1200, max_attempts=3):
        super().__init__()
        self.nam = QNetworkAccessManager(self)
        self.base_url = base_url.rstrip(&quot;/&quot;)
        self.access_token = access_token
        self.refresh_token = refresh_token
        self.timeout_ms = timeout_ms
        self.max_attempts = max_attempts
        self.trace = []
        self.refresh_calls = 0
        self._refreshing = False
        self._waiters = []

    def fetch_alarms(self, limit, on_ok, on_error, *, bad=False, flaky=False, timeout_ms=None):
        path = f&quot;/api/alarms?limit={limit}&quot;
        if bad:
            path += &quot;&amp;bad=1&quot;
        if flaky:
            path += &quot;&amp;flaky=1&quot;
        self._get_json(path, on_ok, on_error, 1, False, timeout_ms or self.timeout_ms)

    def fetch_slow(self, on_ok, on_error):
        self._get_json(&quot;/api/slow&quot;, on_ok, on_error, 1, False, 350)

    def _get_json(self, path, on_ok, on_error, attempt, retried_auth, timeout_ms):
        req = QNetworkRequest(QUrl(self.base_url + path))
        req.setTransferTimeout(timeout_ms)
        req.setRawHeader(b&quot;Authorization&quot;, b&quot;Bearer &quot; + self.access_token.encode())
        req.setRawHeader(b&quot;Accept&quot;, b&quot;application/json&quot;)
        reply = self.nam.get(req)
        reply.finished.connect(
            lambda: self._on_reply(reply, path, on_ok, on_error, attempt, retried_auth, timeout_ms)
        )

    def _on_reply(self, reply, path, on_ok, on_error, attempt, retried_auth, timeout_ms):
        status = reply.attribute(QNetworkRequest.HttpStatusCodeAttribute)
        raw = bytes(reply.readAll()).decode(&quot;utf-8&quot;, &quot;replace&quot;) if reply.isOpen() else &quot;&quot;
        error_string = reply.errorString()
        error_name = getattr(reply.error(), &quot;name&quot;, str(reply.error()))
        retry_after = reply.rawHeader(&quot;Retry-After&quot;).data().decode(&quot;ascii&quot;, &quot;ignore&quot;)
        reply.deleteLater()
        self.trace.append(
            f&quot;GET {path} -&gt; {status or &#39;network-error:&#39; + error_name}&quot; + (f&quot; [try {attempt}]&quot; if attempt &gt; 1 else &quot;&quot;)
        )
        if status is None:
            if attempt &lt; self.max_attempts:
                self._retry(path, on_ok, on_error, attempt, retried_auth, timeout_ms)
            else:
                on_error(ApiError(&quot;network&quot;, f&quot;{error_string} after {attempt} attempts&quot;))
            return
        status = int(status)
        if status == 401 and not retried_auth:
            self._refresh(lambda: self._get_json(path, on_ok, on_error, attempt, True, timeout_ms), on_error)
            return
        if status in (429, 500, 502, 503, 504) and attempt &lt; self.max_attempts:
            self._retry(path, on_ok, on_error, attempt, retried_auth, timeout_ms, retry_after)
            return
        if status == 200:
            try:
                payload = json.loads(raw)
                alarms = [Alarm.from_json(item) for item in payload[&quot;alarms&quot;]]
            except (ValueError, KeyError, TypeError) as exc:
                on_error(ApiError(&quot;schema&quot;, f&quot;invalid payload: {exc}&quot;))
                return
            on_ok(alarms)
            return
        try:
            detail = json.loads(raw).get(&quot;error&quot;, raw[:80])
        except ValueError:
            detail = raw[:80]
        on_error(ApiError(&quot;http&quot;, f&quot;HTTP {status}: {detail}&quot;, status=status))

    def _retry(self, path, on_ok, on_error, attempt, retried_auth, timeout_ms, retry_after=&quot;&quot;):
        delay = min(400, 80 * (2 ** (attempt - 1)))
        if retry_after.isdigit():
            delay = min(400, int(retry_after) * 1000)
        QTimer.singleShot(
            delay + 5,
            lambda: self._get_json(path, on_ok, on_error, attempt + 1, retried_auth, timeout_ms),
        )

    def _refresh(self, retry_cb, on_error):
        if self._refreshing:
            self._waiters.append((retry_cb, on_error))
            return
        self._refreshing = True
        self.refresh_calls += 1
        req = QNetworkRequest(QUrl(self.base_url + &quot;/api/token&quot;))
        req.setHeader(QNetworkRequest.ContentTypeHeader, &quot;application/json&quot;)
        req.setTransferTimeout(self.timeout_ms)
        body = json.dumps({&quot;refresh_token&quot;: self.refresh_token}).encode(&quot;utf-8&quot;)
        reply = self.nam.post(req, body)
        reply.finished.connect(lambda: self._on_refresh(reply, retry_cb, on_error))

    def _on_refresh(self, reply, retry_cb, on_error):
        status = reply.attribute(QNetworkRequest.HttpStatusCodeAttribute)
        raw = bytes(reply.readAll()).decode(&quot;utf-8&quot;, &quot;replace&quot;)
        reply.deleteLater()
        self.trace.append(f&quot;POST /api/token -&gt; {status or &#39;network-error&#39;}&quot;)
        waiters = [(retry_cb, on_error)] + self._waiters
        self._waiters = []
        self._refreshing = False
        if int(status or 0) != 200:
            error = ApiError(&quot;auth&quot;, &quot;refresh failed&quot; + (f&quot;: HTTP {status}&quot; if status else &quot;&quot;))
            for _cb, err_cb in waiters:
                err_cb(error)
            return
        try:
            data = json.loads(raw)
            self.access_token = str(data[&quot;access_token&quot;])
            self.refresh_token = str(data[&quot;refresh_token&quot;])
        except (ValueError, KeyError) as exc:
            for _cb, err_cb in waiters:
                err_cb(ApiError(&quot;auth&quot;, f&quot;bad token response: {exc}&quot;))
            return
        for cb, _err_cb in waiters:
            cb()


def collect(starts, count, timeout_ms=10000):
    loop = QEventLoop()
    oks, errs = [], []
    state = {&quot;done&quot;: 0}

    def on_ok(value):
        oks.append(value)
        state[&quot;done&quot;] += 1
        if state[&quot;done&quot;] == count:
            loop.quit()

    def on_error(error):
        errs.append(error)
        state[&quot;done&quot;] += 1
        if state[&quot;done&quot;] == count:
            loop.quit()

    QTimer.singleShot(timeout_ms, loop.quit)
    for start in starts:
        start(on_ok, on_error)
    loop.exec()
    return oks, errs


def main():
    app = QApplication(sys.argv)
    server = ThreadingHTTPServer((&quot;127.0.0.1&quot;, 0), Handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f&quot;http://127.0.0.1:{server.server_address[1]}&quot;
    client = RestClient(base, &quot;access-1&quot;, &quot;refresh-1&quot;)

    print(&quot;== T1: two concurrent calls hit 401, one refresh ==&quot;)
    oks, errs = collect([
        lambda ok, err: client.fetch_alarms(50, ok, err),
        lambda ok, err: client.fetch_alarms(50, ok, err),
    ], 2)
    print(f&quot;ok={len(oks)} errors={len(errs)} refresh_calls={client.refresh_calls} &quot;
          f&quot;server_refresh_calls={API.refresh_calls}&quot;)
    print(&quot;alarms =&quot;, [a.id for a in sorted(oks[0], key=lambda x: x.id)], &quot;token =&quot;, client.access_token)
    for line in client.trace:
        print(&quot;  trace:&quot;, line)

    client.trace.clear()
    print(&quot;== T2: 503 then Retry-After retry ==&quot;)
    oks, errs = collect([lambda ok, err: client.fetch_alarms(50, ok, err, flaky=True)], 1)
    print(f&quot;ok={len(oks)} errors={len(errs)} flaky_server_calls={API.flaky_calls}&quot;)
    for line in client.trace:
        print(&quot;  trace:&quot;, line)

    print(&quot;== T3: bad JSON shape is rejected at the boundary ==&quot;)
    oks, errs = collect([lambda ok, err: client.fetch_alarms(50, ok, err, bad=True)], 1)
    print(f&quot;ok={len(oks)} error_kind={errs[0].kind} message={errs[0]}&quot;)

    print(&quot;== T4: 404 is not retried ==&quot;)
    client.trace.clear()
    oks, errs = collect([lambda ok, err: client._get_json(&quot;/api/missing&quot;, ok, err, 1, False, 800)], 1)
    print(f&quot;ok={len(oks)} error_kind={errs[0].kind} status={errs[0].status} requests_in_trace={len(client.trace)}&quot;)

    client.trace.clear()
    print(&quot;== T5: transfer timeout aborts, idempotent GET is retried ==&quot;)
    oks, errs = collect([lambda ok, err: client.fetch_slow(ok, err)], 1)
    print(f&quot;ok={len(oks)} errors={len(errs)} slow_server_calls={API.slow_calls}&quot;)
    for line in client.trace:
        print(&quot;  trace:&quot;, line)

    server.shutdown()
    server.server_close()


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下，五组场景都按预期完成。T1 中两个并发 GET 同时收到 401，客户端只调用了 1 次 <code>/api/token</code>（服务端 <code>refresh_calls=1</code>），两个请求都用新令牌重放成功；T2 第一次 503 后按 <code>Retry-After</code> 重试，第二次 200；T3 的响应虽然 HTTP 200，但缺少 <code>id</code> 字段，被 <code>schema</code> 错误拦在边界；T4 的 404 没有被重试（trace 只有 1 条）；T5 第一次因传输超时被中止，客户端识别为 <code>network-error:TimeoutError</code>，重试后 200。</p><pre><code>
== T1: two concurrent calls hit 401, one refresh ==
ok=2 errors=0 refresh_calls=1 server_refresh_calls=1
alarms = [&#39;A-1001&#39;, &#39;A-1002&#39;, &#39;A-1003&#39;] token = access-2
  trace: GET /api/alarms?limit=50 -&gt; 401
  trace: GET /api/alarms?limit=50 -&gt; 401
  trace: POST /api/token -&gt; 200
  trace: GET /api/alarms?limit=50 -&gt; 200
  trace: GET /api/alarms?limit=50 -&gt; 200
== T2: 503 then Retry-After retry ==
ok=1 errors=0 flaky_server_calls=2
  trace: GET /api/alarms?limit=50&amp;flaky=1 -&gt; 503
  trace: GET /api/alarms?limit=50&amp;flaky=1 -&gt; 200 [try 2]
== T3: bad JSON shape is rejected at the boundary ==
ok=0 error_kind=schema message=invalid payload: &#39;missing field: id&#39;
== T4: 404 is not retried ==
ok=0 error_kind=http status=404 requests_in_trace=1
== T5: transfer timeout aborts, idempotent GET is retried ==
ok=1 errors=0 slow_server_calls=2
  trace: GET /api/slow -&gt; network-error:TimeoutError
  trace: GET /api/slow -&gt; 200 [try 2]
</code></pre><p>验证方式：把两个并发请求改成串行，确认仍然只有一次刷新；故意让刷新返回 400，确认所有等待者都得到 <code>auth</code> 错误且不会无限重放；把 <code>Retry-After</code> 改成 2，观察退避时间是否被尊重（Demo 把上限压到 400 ms，便于运行）；把 <code>max_attempts</code> 改成 1，确认 503 与超时不再重试；把 <code>Alarm.from_json</code> 的字段改成可选，确认 schema 用例不再报错。Demo 的 <code>collect()</code> 用事件循环等待异步回调，生产 GUI 要把回调接到具体面板，并在关闭时取消请求。</p><p>Demo 没有覆盖 TLS、证书固定、代理、重定向策略与取消传播；这些应在接入真实服务时补齐。它也简化了刷新逻辑：用 <code>_waiters</code> 队列让并发请求共享一次刷新，但没处理“刷新期间又收到 401 的请求”与“刷新失败后的令牌清理”，生产代码要把这些状态写清楚并测试。另一点是：Demo 的 Mock API 运行在 Python 线程，Qt 网络客户端在 Qt 事件循环里，两者共用本机回环网络，适合验证协议语义；它不能证明真实后端的认证、跨域或超时行为。</p><h2 id="失效反例-刷新风暴与-refresh-token-轮换" tabindex="-1">失效反例：刷新风暴与 refresh token 轮换 <a class="header-anchor" href="#失效反例-刷新风暴与-refresh-token-轮换" aria-label="Permalink to &quot;失效反例：刷新风暴与 refresh token 轮换&quot;">​</a></h2><p><strong>现象</strong>：令牌 30 分钟过期后，用户用着用着突然弹回登录页；服务端日志显示同一秒内同一会话发起了 20 次 <code>/api/token</code>，其中 19 次返回 <code>invalid_grant</code>。客户端日志里既有“刷新成功”，也有多个“刷新失败”，界面有的面板更新成功、有的空白，用户重试几次后偶尔又恢复。</p><p><strong>根因</strong>：界面每个数据面板各自处理 401，没有共享刷新状态；后端启用了刷新令牌轮换，第一次刷新后旧的 <code>refresh-1</code> 立即失效，其余 19 个请求拿着同一个旧刷新令牌自然失败。部分失败处理直接清空本地会话并跳转登录，导致“随机踢下线”；另一些只把当前面板留空。去掉轮换或把刷新令牌设成长有效期能暂时掩盖问题，但会降低安全性，也会在更多并发场景下暴露竞争。</p><p><strong>验证</strong>：在服务端按会话统计 <code>/api/token</code> 调用次数与结果；在客户端用两个并发请求复现，确认 <code>refresh_calls</code> 是 1 还是 2；用 Demo 的 T1 对照单飞实现（本机输出 <code>refresh_calls=1</code>、<code>server_refresh_calls=1</code>）。如果客户端日志里出现同一时刻多个 401 与多个刷新结果，基本可以确认是刷新风暴。再加一轮故障注入：让刷新接口延迟 2 秒，观察等待的请求是否都暂停、是否只有一次刷新。</p><p><strong>对策</strong>：在客户端建一个唯一的 token 管理器与刷新状态：401 时若已有刷新在途则入队等待，否则发起一次刷新；刷新成功后统一重放；刷新失败则统一转认证失败；对重放次数设上限（一次），避免循环。把“刷新次数、等待者数量、刷新耗时、重放成功/失败数”做成指标；后端保留刷新令牌轮换，但对“同一旧令牌的并发刷新”可以返回相同结果或明确的错误码，帮助客户端区分“被重放”与“被撤销”。客户端测试要覆盖：两路并发 401、刷新超时、刷新失败、刷新后再次 401。</p><div class="callout warn"><div class="callout-title">不要把刷新令牌写进日志</div><p>排障时最想看的往往是请求头与响应体，但 <code>Authorization</code>、<code>refresh_token</code>、<code>access_token</code> 一旦进入日志或崩溃转储，就等于把会话交给了任何能读日志的人。日志里只保留令牌哈希前缀、<code>kid</code>、过期时间与会话 ID；响应体中的个人数据同样要按字段脱敏。</p></div><h2 id="错误呈现、取消与线程模型" tabindex="-1">错误呈现、取消与线程模型 <a class="header-anchor" href="#错误呈现、取消与线程模型" aria-label="Permalink to &quot;错误呈现、取消与线程模型&quot;">​</a></h2><p>错误呈现的原则是“用户知道自己能做什么”。网络超时且自动重试中，显示“正在重试”而不是弹窗；重试耗尽后给“重试”按钮；无权限时提示联系管理员；数据格式错误时给出追踪 ID 方便支持排查，而不是显示一屏 JSON。HTTP 状态码不应直接变成用户文案，但要在日志里保留；错误对象中应包含方法、路径（不含查询中的敏感值）、状态码、错误种类、重试次数、服务端追踪 ID 与耗时。用户取消操作（关闭窗口、切换页面）时，已发出的请求要尽量取消，回调要检查代次；取消不是错误，不应弹“请求失败”。</p><p>线程模型上，<code>QNetworkAccessManager</code> 与 <code>QNetworkReply</code> 都依附于创建它们的线程与事件循环。GUI（Graphical User Interface，图形用户界面）线程可以发请求，但要避免在回调里做重解析与大批次更新；需要时把响应体投到工作线程解析，再以不可变模型回到 GUI 线程。不要在 GUI 线程用嵌套事件循环等同步结果——那会让界面“活着但点不动”，并且重入风险很高。若 <code>RestClient</code> 放在工作线程，则所有回调都要按队列投递回 GUI，且退出时先停止新请求、取消在途请求、等待线程结束。Demo 为简化在 GUI 线程使用回调 + <code>QEventLoop</code> 等待，这只适合脚本/测试；生产 GUI 不应照搬阻塞等待。</p><div class="table-wrap"><table class="data"><caption>表 4 · 错误种类、用户提示与日志字段（条件：中文桌面端；服务端返回错误体，日志入库前脱敏）</caption><thead><tr><th>错误种类</th><th>典型原因</th><th>用户提示</th><th>建议日志字段</th></tr></thead><tbody><tr><td><code>network</code></td><td>超时、DNS、连接重置、证书错误</td><td>“网络不稳定，正在重试…”/“无法连接服务器”</td><td>方法、路径、耗时、重试次数、错误名（不含令牌）</td></tr><tr><td><code>auth</code></td><td>刷新失败、令牌被撤销、账号被禁用</td><td>“登录已过期，请重新登录”</td><td>会话 ID、刷新结果、是否首次 401</td></tr><tr><td><code>http</code></td><td>400/403/404/409/422/5xx</td><td>按状态与错误体给出具体说明</td><td>状态码、错误码、traceId、重试次数</td></tr><tr><td><code>schema</code></td><td>字段缺失、类型不符、枚举未知</td><td>“数据格式异常，请联系支持”</td><td>失败字段、响应长度、traceId、接口版本</td></tr><tr><td><code>cancelled</code></td><td>页面关闭、用户取消、代次过期</td><td>不提示或轻提示</td><td>请求 ID、取消原因；不计入错误率</td></tr></tbody></table></div><p>缓存与分页也是客户端设计的一部分。列表类 GET 可用 <code>ETag</code>（实体标签）/<code>If-None-Match</code> 获得 304，减少流量；分页要固定排序键，避免翻页时数据移动造成重复或漏项；刷新与分页并发时，用请求代次丢弃旧结果。对高频轮询，退避与暂停策略同样适用：窗口最小化、设备离线、服务端 503 时降低频率，而不是保持固定 1 秒轮询。所有“自动恢复”的行为都应有可观测计数，否则线上只会看到“偶尔慢”，无法判断是网络、后端还是客户端重试在放大。</p><h2 id="客户端验收清单" tabindex="-1">客户端验收清单 <a class="header-anchor" href="#客户端验收清单" aria-label="Permalink to &quot;客户端验收清单&quot;">​</a></h2><ol class="steps"><li><strong>401 并发</strong>：两路以上并发遇到 401，确认只有一次刷新；刷新后各重放一次，不进入循环。</li><li><strong>刷新失败</strong>：刷新返回 400/超时，确认所有等待者收到同一个认证错误并清理会话，不残留半登录状态。</li><li><strong>幂等边界</strong>：无幂等键的 POST 超时不自动重试；带键的 POST 重试不会产生重复记录。</li><li><strong>状态码矩阵</strong>：400/403/404/409/422 不重试；429/5xx 按退避与 <code>Retry-After</code> 重试并设上限。</li><li><strong>超时</strong>：用慢接口验证传输超时、取消、重试与错误呈现；不要把超时当成空数据。</li><li><strong>JSON 契约</strong>：缺字段、类型错、未知枚举、空响应、非 JSON 错误页各跑一次，均走到 <code>schema</code> 分支。</li><li><strong>令牌安全</strong>：日志、崩溃转储、配置文件中搜索不到完整令牌；退出登录后内存与持久存储都清理。</li><li><strong>取消与关闭</strong>：在请求在途时关闭页面/退出应用，无崩溃、无“请求失败”弹窗、无线程未退出。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/03-communication/tcp-udp.html">TCP/UDP 与网络基础</a>：连接、超时与重传的传输层背景。</li><li><a href="/host/03-communication/protocol-design.html">设备与业务协议设计</a>：把请求、状态与幂等放进协议层设计。</li><li><a href="/host/07-modern/event-driven-command.html">事件驱动与命令</a>：异步任务、取消与状态机的更大框架。</li><li><a href="/host/07-modern/qt-model-threading.html">模型/视图与后台线程</a>：把网络响应安全地投递到界面线程。</li><li><a href="/host/07-modern/index.html">现代架构与框架</a>：本页所在章节的阅读顺序。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>IETF, <em>RFC 9110: HTTP Semantics</em>（标准规范，A）：安全方法、幂等方法的定义，状态码语义与 <code>Retry-After</code> 的约定。 <a href="https://www.rfc-editor.org/rfc/rfc9110" target="_blank" rel="noopener">rfc-editor.org</a></li><li>IETF, <em>RFC 6749: The OAuth 2.0 Authorization Framework</em>（标准规范，A）：访问令牌与刷新令牌的基本流程与错误响应。 <a href="https://www.rfc-editor.org/rfc/rfc6749" target="_blank" rel="noopener">rfc-editor.org</a></li><li>IETF, <em>RFC 6750: The OAuth 2.0 Authorization Framework: Bearer Token Usage</em>（标准规范，A）：<code>Authorization: Bearer</code> 的用法与 401/403 的语义。 <a href="https://www.rfc-editor.org/rfc/rfc6750" target="_blank" rel="noopener">rfc-editor.org</a></li><li>IETF, <em>RFC 9700: Best Current Practice for OAuth 2.0 Security</em>（标准规范，A）：刷新令牌轮换、重放检测与公共客户端的安全建议。 <a href="https://www.rfc-editor.org/rfc/rfc9700" target="_blank" rel="noopener">rfc-editor.org</a></li><li>IETF, <em>RFC 9457: Problem Details for HTTP APIs</em>（标准规范，A）：<code>application/problem+json</code> 的错误结构，可作为错误体设计参考。 <a href="https://www.rfc-editor.org/rfc/rfc9457" target="_blank" rel="noopener">rfc-editor.org</a></li><li>Qt Group, <em>QNetworkAccessManager</em>、<em>QNetworkRequest</em> 与 <em>QNetworkReply</em> 类文档（官方文档，A）：请求生命周期、HTTP 状态属性、<code>setTransferTimeout</code>、错误枚举与资源释放。 <a href="https://doc.qt.io/qt-6/qnetworkaccessmanager.html" target="_blank" rel="noopener">doc.qt.io</a> · <a href="https://doc.qt.io/qt-6/qnetworkrequest.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QJsonDocument</em> 与 <em>QJsonParseError</em> 类文档（官方文档，A）：JSON 解析、错误偏移与从 <code>QByteArray</code> 构造文档的方式。 <a href="https://doc.qt.io/qt-6/qjsondocument.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验与本次可复算 Demo（D）：20 个面板并发 401 与 POST 重复提交为匿名化项目复盘；Demo 的 5 组场景、<code>refresh_calls=1</code>、<code>TimeoutError</code> 与 404 不重试等输出为本机 2026-12-24 对本地 Mock API 的实际运行结果，不是对真实后端的基准。</li></ol><p>截至 2026-12，上述 RFC 与 Qt 文档以各发布机构当前版本为准；不同 Qt 版本的网络错误码、重定向默认策略与超时实现可能有差异，TLS/代理/证书固定与后端 OAuth 实现也需按实际环境验证，并以官方文档为准。Demo 使用本地 HTTP 与内存令牌，不代表生产环境的认证强度；任何令牌、设备证书与私钥都不得进入日志或仓库。</p>`,51)])])}const f=e(a,[["render",s]]);export{p as __pageData,f as default};
