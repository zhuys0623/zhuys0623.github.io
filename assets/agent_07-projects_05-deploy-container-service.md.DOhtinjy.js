import{_ as e,o,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"实战：把 Agent 容器化并上线","description":"从 Dockerfile、无状态服务与外部状态、环境变量与密钥、健康检查、SSE 流式 API，到 Nginx 反向代理、限流、日志监控、GitLab CI 与回滚，完整演练一次可上线的 Agent 服务。","frontmatter":{"title":"实战：把 Agent 容器化并上线","description":"从 Dockerfile、无状态服务与外部状态、环境变量与密钥、健康检查、SSE 流式 API，到 Nginx 反向代理、限流、日志监控、GitLab CI 与回滚，完整演练一次可上线的 Agent 服务。","outline":[2,3]},"headers":[],"relativePath":"agent/07-projects/05-deploy-container-service.md","filePath":"agent/07-projects/05-deploy-container-service.md","lastUpdated":1798074850000}'),r={name:"agent/07-projects/05-deploy-container-service.md"};function a(c,t,i,s,l,u){return o(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">Agent · 07 实战项目：从零搭起来 · 容器化上线</div><h1>实战：把 Agent 容器化并上线</h1><p class="doc-lead"> 本地跑通的 Agent 脚本，换到真实用户面前会遇到一串新问题：进程重启后会话没了，两个副本之间的限流各算各的，SSE 经过反向代理后迟迟不出字，镜像层里躺着测试环境的密钥，出了故障只能重新构建而不敢回滚。本页用一个最小但完整的 Agent API 服务，把容器化上线拆成镜像、状态、配置、流式接口、代理、健康检查、日志监控与 CI 回滚八段，给出可照着搭的 Dockerfile、FastAPI SSE、Nginx 与 GitLab CI，并用一次构建—验证—回滚演练和一个“代理缓冲导致流式卡死”的反例收口；读完后你能把原型变成可部署、可观测、可逆的线上服务。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PRJ-05</span><span class="chip">维度：07 · 实战项目</span><span class="chip tone-brand">对象：单服务 / 容器 / 流式 API</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-23</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>容器里的一切临时物都会消失</strong>：会话、任务、限流计数、文件与密钥都不能只活在进程内存或镜像层里。</li><li><strong>构建成功、服务可用、用户可用是三件事</strong>：镜像能启动只说明第一层；健康检查、端到端 SSE 与真实代理链路才说明后两层。</li><li><strong>流式的可靠性是全链路问题</strong>：应用、反向代理、CDN、客户端任一处缓冲或超时，都会把“逐字输出”变成“最后一次性吐出”。</li></ul></div><div class="callout note"><div class="callout-title">本页在专栏里的位置</div><p>本页假设你已经有一个能调用模型、带工具循环的 Agent 服务骨架（可从 <a href="/agent/07-projects/01-minimal-agent-from-scratch.html">从零实现一个最小 Agent</a> 起步），重点讲“怎样把它装进容器并安全上线”。服务分层设计与队列取舍见 <a href="/agent/06-production/01-service-architecture.html">生产架构：网关、编排器与队列</a>，版本灰度与回滚策略见 <a href="/agent/06-production/03-versioning-release-rollback.html">版本化、灰度发布与回滚</a>。</p></div><h2 id="一、从本地脚本到上线服务-先改四个假设" tabindex="-1">一、从本地脚本到上线服务：先改四个假设 <a class="header-anchor" href="#一、从本地脚本到上线服务-先改四个假设" aria-label="Permalink to &quot;一、从本地脚本到上线服务：先改四个假设&quot;">​</a></h2><p>原型阶段最舒服的写法是：一个 Python 文件，全局字典存会话，<code>.env</code> 放密钥，日志直接 <code>print</code>，用 <code>uvicorn app:app --reload</code> 跑着；请求慢一点也没关系，反正是自己用。上线之后，这些假设逐个失效：容器会被重启、替换、扩成多个副本；用户会并发、会重试、会半路断开；请求可能持续几十秒；发布要做多次，还必须能退回去。</p><p>因此，容器化之前先改四个假设：</p><ul><li><strong>进程是一次性的</strong>：任何需要跨请求、跨重启保留的状态都放到外部；容器内只留可重建的缓存与临时文件。</li><li><strong>实例不止一个</strong>：会话、限流、并发名额与事件日志都不能只在本进程的字典里；客户端可能在下一次请求时被负载均衡到另一个副本。</li><li><strong>响应是流式的、长生命的</strong>：接口需要心跳、断开检测、超时预算与背压策略；代理层必须配合关闭缓冲和延长读超时。</li><li><strong>发布是可逆的操作</strong>：构建一次产出不可变镜像；部署引用确切版本；健康检查通过才接流量；出问题能按版本回滚，而不是临时改配置或重建。</li></ul><p>本页采用最小可上线形态：一个无状态 API 服务（后面可扩多副本），前面放 Nginx 做 TLS、鉴权、限流与 SSE 透传；状态放 PostgreSQL 与 Redis，文件放对象存储，密钥由运行环境注入；CI 负责测试、构建、推送、部署与回滚。它不追求一次讲完 Kubernetes 的所有细节，也不覆盖多区域、服务网格与复杂多 Agent 编排；目标是把“一个 Agent 服务从镜像到可回滚上线”的最小闭环讲清楚、能照做。</p><h2 id="二、参考架构与目录-一个最小可上线形态" tabindex="-1">二、参考架构与目录：一个最小可上线形态 <a class="header-anchor" href="#二、参考架构与目录-一个最小可上线形态" aria-label="Permalink to &quot;二、参考架构与目录：一个最小可上线形态&quot;">​</a></h2><p>一次请求的生命周期大致是：客户端经 TLS 进入 Nginx（或云负载均衡与 Ingress），在那里完成身份校验、请求体大小限制与按用户/租户限流，再把请求转给内部的 Agent API；API 先校验输入并在外部状态里创建 run，然后打开 SSE 流：上游模型适配层产生 token，应用把 token 包成 SSE 事件推给客户端，同时把 run 状态与事件写入数据库或事件存储；日志、指标与追踪送往可观测平台；密钥由 Secret 管理器或编排平台注入环境变量。用户看到的是逐段出现的回答，运维看到的是一条带 <code>request_id</code> 与 <code>run_id</code> 的完整链路。</p><p>为了讲清楚，目录约定如下。它不是唯一结构，但每一行都对应后面要讲的一个部署问题：镜像怎么构建、状态放哪、密钥怎么进、代理怎么配、CI 怎么跑。</p><div class="table-wrap"><table class="data"><caption>表 1 · 示例服务的目录与职责（最小可上线形态，按团队规范可调整）</caption><thead><tr><th>路径</th><th>职责</th><th>关键约束</th></tr></thead><tbody><tr><td><code>app/main.py</code></td><td>FastAPI 入口：健康检查、创建 run、SSE 输出</td><td>薄层：不把业务状态放在模块全局；启动时校验配置</td></tr><tr><td><code>app/llm.py</code></td><td>模型适配层：上游调用、超时、错误映射</td><td>密钥只在服务端读取；不把供应商细节泄露给路由层</td></tr><tr><td><code>app/store.py</code></td><td>RunStore：run、事件、状态、幂等键的持久化</td><td>所有查询带租户/用户隔离；实现可替换（Postgres、Redis 等）</td></tr><tr><td><code>app/settings.py</code></td><td>环境变量解析、必填校验、默认值</td><td>无默认密钥；失败即启动失败；不在日志与错误中打印值</td></tr><tr><td><code>requirements.txt</code>、<code>requirements-dev.txt</code></td><td>运行依赖与测试/构建依赖</td><td>锁定版本或哈希；开发依赖不进运行镜像</td></tr><tr><td><code>Dockerfile</code>、<code>.dockerignore</code></td><td>可复现镜像与非根运行</td><td>不复制 <code>.env</code>、密钥、Git 历史与测试缓存</td></tr><tr><td><code>deploy/nginx.conf</code></td><td>TLS、反向代理、SSE 透传、连接与频率限制</td><td>关闭响应缓冲；代理头只信任入口；不绕过上游超时</td></tr><tr><td><code>.gitlab-ci.yml</code>、<code>scripts/smoke.sh</code></td><td>验证、构建推送、部署、冒烟与手动回滚</td><td>镜像以提交为标签；一次构建多处部署；凭据来自 CI 变量</td></tr><tr><td><code>tests/</code></td><td>单元测试、SSE 集成测试、代理链路测试</td><td>测试失败阻断构建；关键流式断言必须经由代理验证</td></tr></tbody></table></div><p>接口约定尽量小：<code>GET /healthz</code> 返回进程存活，<code>GET /readyz</code> 返回是否可接流量，<code>POST /v1/runs</code> 接受 JSON 输入并返回 <code>text/event-stream</code>；事件类型为 <code>meta</code>、<code>token</code>、<code>done</code>、<code>error</code>。认证放在入口层完成，入口把已校验的用户/租户标识传给内部服务；应用不直接暴露在公网，也绝不信任客户端自己传来的“我是某某”请求头。这个边界在后面的代理与健康检查里会反复出现。</p><h2 id="三、镜像-dockerfile-的每一层在防什么" tabindex="-1">三、镜像：Dockerfile 的每一层在防什么 <a class="header-anchor" href="#三、镜像-dockerfile-的每一层在防什么" aria-label="Permalink to &quot;三、镜像：Dockerfile 的每一层在防什么&quot;">​</a></h2><p>Dockerfile 不只是“把代码装进去”。它决定镜像可复现性、启动速度、攻击面与密钥是否会留在层里。下面这份示例面向“纯 Python 运行时、依赖少”的服务：使用 slim 基础镜像、创建非 root 用户、先装依赖再拷代码以利用缓存、只复制 <code>app/</code> 而不 <code>COPY . .</code>、通过 <code>HEALTHCHECK</code> 提供独立运行时自检。生产环境还应当把基础镜像固定到具体摘要，并定期扫描与重建；示例使用版本标签，仅为可读性。</p><pre><code># syntax=docker/dockerfile:1
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \\
    PYTHONUNBUFFERED=1 \\
    PIP_NO_CACHE_DIR=1 \\
    PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app
RUN groupadd --system app &amp;&amp; useradd --system --gid app --create-home \\
    --home-dir /home/app --shell /usr/sbin/nologin app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=app:app app ./app
USER app
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=3 \\
  CMD python -c &quot;import urllib.request; urllib.request.urlopen(&#39;http://127.0.0.1:8080/healthz&#39;, timeout=2)&quot; || exit 1
CMD [&quot;uvicorn&quot;, &quot;app.main:app&quot;, &quot;--host&quot;, &quot;0.0.0.0&quot;, &quot;--port&quot;, &quot;8080&quot;, &quot;--proxy-headers&quot;, &quot;--forwarded-allow-ips&quot;, &quot;127.0.0.1&quot;]</code></pre><p>逐层看这份文件在防什么。<code>PYTHONDONTWRITEBYTECODE=1</code> 与 <code>PYTHONUNBUFFERED=1</code> 让日志即时可见、镜像更干净；<code>groupadd</code>/<code>useradd</code> 创建非 root 用户，容器被攻破时不能直接写系统目录，但注意它并非强隔离（真正的边界是容器运行时、只读根文件系统与网络策略）；先复制 <code>requirements.txt</code> 再安装，依赖没变时复用缓存；只复制 <code>app/</code> 而非整个构建上下文，能避免把 <code>.env</code>、<code>.git</code>、测试夹具与本地虚拟环境带进镜像。<code>.dockerignore</code> 应至少排除 <code>.git</code>、<code>.env</code>、<code>.venv</code>、<code>__pycache__</code>、<code>tests</code>、<code>dist</code> 与本地缓存；不要把排除对象写成“只排除几个明显文件”，否则一次误操作就可能把密钥烤进层里。</p><p><code>--proxy-headers</code> 与 <code>--forwarded-allow-ips 127.0.0.1</code> 让 Uvicorn 只接受来自本机（或并置代理）的转发头。若 Nginx 与 API 不在同一网络命名空间，要把它改成实际的代理地址段，绝不能为了“能跑”随意放开一切来源：否则任何直连客户端都能伪造 <code>X-Forwarded-For</code>、<code>X-Forwarded-Proto</code>，污染访问日志、限流键与生成的外部链接。若不需要在应用层读转发头，也可以完全关闭代理头，改由入口层统一处理。<code>HEALTHCHECK</code> 只探测 <code>/healthz</code>，不探测依赖；容器编排平台通常用自己的 liveness/readiness 探针覆盖它，二者不要互相冲突。</p><p>镜像构建还有三条底线。第一，<strong>不要让密钥进入任何一层</strong>：<code>ARG</code>、<code>ENV</code>、<code>RUN echo</code>、<code>COPY .env</code> 都会留下可被历史与层内容看到的痕迹；确实需要私有包源凭据时，用构建器提供的 secret 挂载，并确保不写入最终层。第二，<strong>不要把镜像当配置载体</strong>：测试、预发、生产用同一个镜像，用运行环境注入不同配置；不同环境重新构建一次，会破坏“我测的版本就是我发布的版本”。第三，<strong>固定依赖与基础镜像</strong>：用锁定文件安装依赖，基础镜像固定到版本摘要；否则今天能构建，明天可能因上游更新而行为不同。镜像构建由 CI 完成，不鼓励在服务器上现场 <code>docker build</code>；生产部署引用不可变标签或摘要，而不是 <code>latest</code>。</p><h2 id="四、无状态服务与外部状态-重启、扩容与流中断怎么办" tabindex="-1">四、无状态服务与外部状态：重启、扩容与流中断怎么办 <a class="header-anchor" href="#四、无状态服务与外部状态-重启、扩容与流中断怎么办" aria-label="Permalink to &quot;四、无状态服务与外部状态：重启、扩容与流中断怎么办&quot;">​</a></h2><p>“无状态服务”（stateless service）不是“没有状态”，而是<strong>把状态从进程里搬出去</strong>，让任何副本都能处理任何请求，让重启不丢已提交的数据。对 Agent 服务，容易误放的状态至少有三类：会话/对话历史；run 状态与流式事件（决定了用户能否继续或重连）；限流计数、并发租约与幂等键。它们如果只在内存字典里，扩成两个副本就会出现“同一会话时而 404、时而正常”，滚动发布时会话被清空，重试可能重复触发模型调用与计费。</p><div class="table-wrap"><table class="data"><caption>表 2 · 状态分类、存放位置与重启后的恢复方式（示意；按一致性与成本要求选型）</caption><thead><tr><th>状态</th><th>示例</th><th>建议存放</th><th>为什么不能只放容器内</th><th>重启/扩容后怎么办</th></tr></thead><tbody><tr><td>会话与历史</td><td>messages、摘要、用户设置</td><td>PostgreSQL 或受管数据库</td><td>副本不共享；重启即丢；升级后用户上下文断裂</td><td>按 session_id 重读；写入带版本或乐观锁</td></tr><tr><td>Run 与事件流</td><td>run 状态、事件序列、最终回答</td><td>PostgreSQL、Redis Stream 或消息日志</td><td>SSE 是长连接，发布或断网就会断</td><td>按 run_id 查询状态；可选按事件 ID 续传或重放</td></tr><tr><td>限流与并发租约</td><td>每分钟请求数、每租户并发流、令牌桶</td><td>API 网关或 Redis</td><td>各副本独立计数会放大配额；重启清零</td><td>共享计数；租约带过期时间；429 时给出重试时间</td></tr><tr><td>幂等键</td><td>client_request_id、重复提交结果</td><td>数据库唯一约束或 Redis</td><td>重试被负载均衡到另一副本会重复执行</td><td>唯一键去重；返回第一次的 run_id 或结果</td></tr><tr><td>文件与产物</td><td>上传附件、导出报告、日志归档</td><td>对象存储（S3 兼容）</td><td>容器文件系统随重启消失；副本不共享</td><td>对象键与元数据入库；使用签名 URL 下载</td></tr><tr><td>配置与密钥</td><td>模型密钥、数据库 URL、开关</td><td>Secret 管理器与运行时注入</td><td>镜像会被复制、缓存与扫描；轮换困难</td><td>重新注入并滚动重启；记录生效版本</td></tr><tr><td>版本与成本记录</td><td>模型/Prompt/工具版本、token、费用</td><td>数据库或分析仓库</td><td>本地磁盘会丢；日志采集未必含结构化字段</td><td>每次 run 写入元数据；按租户聚合与对账</td></tr></tbody></table></div><p>流式场景要特别说明“断连之后发生什么”。一次 SSE 请求可能持续几十秒到几分钟；部署滚动更新、节点回收、客户端网络切换都会打断它。如果应用只在内存里累积 token，客户端断开后这段回答就永远丢失；如果请求在副本 A 上开始、重连后被分到副本 B，而 B 没有 A 的状态，就只能从零重来。可行的做法有两种层级：<strong>简单档</strong>是在 run 开始时落库、结束时保存完整结果，客户端断线后按 run_id 轮询或重新拉取结果，代价是重连期间看不到逐字输出；<strong>完整档</strong>是把事件以递增 ID 追加到事件存储，客户端用 <code>Last-Event-ID</code> 或游标续传，服务端回放缺失事件后继续推送。前者足以支撑多数内部应用，后者在长任务、弱网与高价值会话中更值得投入。</p><p>一个常见误区是把“会话粘滞”（sticky session）当作无状态的替代品：它只能降低命中错误副本的概率，不能解决副本重启、扩缩容与节点故障；而且一旦开始依赖粘滞，负载均衡与滚动发布都会变得难以推理。正确姿势是把 run 状态落到外部，让粘滞成为可选优化而不是正确性前提。另一个误区是“每个 token 都同步写库”：逐 token 持久化会放大数据库压力，通常可以批量写或用事件流，至少保证开始、检查点与结束状态可靠；写入失败要如何处理，要与“用户看到 token 但刷新后没有记录”的体验取舍写清楚。</p><p>长任务还需要更进一步的持久执行：超过一次 HTTP 连接生命周期的任务，应该由队列与后台 worker 执行，API 只负责创建任务与订阅进度；否则请求超时、客户端关闭页面都会杀掉执行。审批、取消与恢复的设计可参考 <a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">长任务、持久执行与人工审批</a>。本页的最小示例仍以“单请求内流式完成”为主，但把 run 与结果外置，已经为后续升级留下接口。</p><h2 id="五、配置与密钥-环境变量、secret-与最小权限" tabindex="-1">五、配置与密钥：环境变量、Secret 与最小权限 <a class="header-anchor" href="#五、配置与密钥-环境变量、secret-与最小权限" aria-label="Permalink to &quot;五、配置与密钥：环境变量、Secret 与最小权限&quot;">​</a></h2><p>配置从环境变量进入、代码里不做环境分支、镜像与配置分离，是十二要素应用（Twelve-Factor App）的基本做法。对本服务来说，需要注入的至少包括数据库 URL、Redis URL、模型访问地址与密钥、并发与超时阈值。开发环境可以用 <code>.env</code> 文件方便启动，但该文件绝不进 Git、绝不进镜像；预发与生产由编排平台、密钥管理器或 CI/CD 的受保护变量注入。每个环境使用同一镜像，不同环境只换配置。</p><p>配置要在启动时一次加载并校验：缺必填项直接启动失败，数值超出合理范围就报错，而非等到第一个用户请求时才抛异常。下面的 <code>load_settings</code> 在导入阶段执行，缺少变量会让容器退出，平台据此重启或告警；密钥字段用 <code>repr=False</code>，避免有人不小心把整个 settings 打进日志。实际项目也可以用 Pydantic Settings 一类的库，原则相同。</p><pre><code>import os
from dataclasses import dataclass, field
@dataclass(frozen=True)
class Settings:
    database_url: str
    redis_url: str
    model_api_key: str = field(repr=False)
    model_base_url: str
    max_concurrency: int = 8
    request_timeout_s: int = 60
def load_settings() -&gt; Settings:
    required = (&quot;DATABASE_URL&quot;, &quot;REDIS_URL&quot;, &quot;MODEL_API_KEY&quot;, &quot;MODEL_BASE_URL&quot;)
    missing = [name for name in required if not os.environ.get(name)]
    if missing:
        raise RuntimeError(f&quot;missing settings: {&#39;, &#39;.join(missing)}&quot;)
    return Settings(
        database_url=os.environ[&quot;DATABASE_URL&quot;],
        redis_url=os.environ[&quot;REDIS_URL&quot;],
        model_api_key=os.environ[&quot;MODEL_API_KEY&quot;],
        model_base_url=os.environ[&quot;MODEL_BASE_URL&quot;],
        max_concurrency=int(os.environ.get(&quot;MAX_CONCURRENCY&quot;, &quot;8&quot;)),
        request_timeout_s=int(os.environ.get(&quot;REQUEST_TIMEOUT_S&quot;, &quot;60&quot;)),
    )</code></pre><p>密钥治理比“放进环境变量”多几步。第一，<strong>不要用构建参数或镜像层携带密钥</strong>：<code>ARG</code> 会出现在构建元数据里，<code>ENV</code> 与复制进镜像的文件会被任何能拉取镜像的人看到；需要私有源凭据时用构建 secret，且不写入最终层。第二，<strong>不要把密钥放进命令行参数</strong>：<code>docker run -e MODEL_API_KEY=...</code> 会留在 shell 历史与进程信息中，改用 <code>--env-file</code>（仅限本机演练）或编排平台的 Secret 对象与运行时注入。第三，<strong>区分开发与生产</strong>：开发可用低权限测试密钥，生产密钥只授予所需模型与资源；按环境隔离，禁止把生产密钥用于本地调试。第四，<strong>最小权限与轮换</strong>：模型密钥、数据库账号、仓库凭据各自独立，按服务账号授权；有轮换预案，轮换时支持新旧密钥短暂并存，避免发布与轮换互相阻塞。第五，<strong>日志与错误脱敏</strong>：请求头、响应体、异常堆栈都可能带密钥，日志系统要统一过滤；不要把完整上游错误原样回给客户端。</p><p>配置变更要能审计。模型名、Prompt 版本、工具集与超时阈值会影响行为与成本，建议为每次 run 记录所引用的版本标识（写入数据库而非只留在环境变量里）；否则事后无法解释“为什么同一问题昨天的回答不同”。改配置要能触发滚动更新、观察指标、必要时回退。密钥例外：只记录“已轮换到某个版本/时间”，不要记录值本身；审计日志只记谁在何时更新了哪个 secret 名称。</p><div class="callout warn"><div class="callout-title">密钥最常见的三个泄露点</div><ul><li><strong>镜像层</strong>：<code>COPY . .</code> 把 <code>.env</code> 带进去、<code>ARG</code> 传 token、<code>RUN echo</code> 留痕；镜像可被拉取与扫描。</li><li><strong>日志与错误</strong>：把完整配置对象、上游请求头、异常堆栈直接打印，或把第三方错误原样返回给用户。</li><li><strong>命令行与进程表</strong>：把密钥写在 <code>docker run</code>、<code>kubectl exec</code> 或诊断脚本的参数里，进入 shell 历史与进程列表。</li></ul></div><h2 id="六、流式-api-sse、心跳、断连与背压" tabindex="-1">六、流式 API：SSE、心跳、断连与背压 <a class="header-anchor" href="#六、流式-api-sse、心跳、断连与背压" aria-label="Permalink to &quot;六、流式 API：SSE、心跳、断连与背压&quot;">​</a></h2><p>流式接口的选择要看方向与交互需求。SSE（Server-Sent Events）基于普通 HTTP 响应，服务端单向推送文本事件，客户端可用浏览器 <code>EventSource</code> 或基于 <code>fetch</code> 的流式读取；实现与调试都比 WebSocket 简单，经过 Nginx 也只需关闭响应缓冲。它不适合需要高频双向交互的场景（例如实时语音或复杂画布协作），那种情况考虑 WebSocket；如果基础设施屏蔽长连接，长轮询是最保守的回退。</p><div class="table-wrap"><table class="data"><caption>表 3 · 流式传输方式对比（面向“token 逐段输出 + 状态进度”的 Agent 接口）</caption><thead><tr><th>方式</th><th>方向与传输</th><th>优点</th><th>主要代价</th><th>适用场景</th></tr></thead><tbody><tr><td>SSE</td><td>服务端 → 客户端；HTTP 长响应，<code>text/event-stream</code></td><td>协议简单、可读、易抓包；浏览器自动重连；易复用 HTTP 鉴权与代理</td><td>单向；需处理代理缓冲；浏览器原生 <code>EventSource</code> 不能自定义请求头</td><td>回答逐字输出、任务进度、通知</td></tr><tr><td>WebSocket</td><td>双向；独立升级协议</td><td>全双工、低开销帧、适合多模态交互</td><td>网关与鉴权更复杂、连接状态与心跳需自管</td><td>语音对话、实时协作、浏览器内 Agent 交互</td></tr><tr><td>长轮询</td><td>客户端反复 GET；服务端挂起后返回</td><td>兼容性最好、实现简单</td><td>延迟高、请求开销大、难以逐字</td><td>短任务状态查询、受限网络回退</td></tr></tbody></table></div><p>SSE 的线格式很朴素：每个事件由若干 <code>field: value</code> 行组成，事件之间以空行分隔；<code>event</code> 指定类型，<code>data</code> 承载内容，<code>id</code> 可用于续传，冒号开头的一行是注释（常用作心跳）。对应到 Agent，事件可以设计成：<code>meta</code> 带 <code>run_id</code>；<code>token</code> 带增量文本；<code>status</code> 带阶段；<code>error</code> 带稳定错误码；<code>done</code> 表示正常结束。不要在每个事件里放完整累积文本，那会让长回答的传输量呈平方增长；推送增量，客户端自行拼接。浏览器侧如果使用 <code>fetch</code> 流式读取，需要自己解析事件边界与多字节 UTF-8 字符，不能假设一次 <code>read()</code> 正好对应一个事件。</p><p>一个关键约束是 <strong>HTTP 状态码只能在响应头发出前决定</strong>。参数校验、鉴权与配额检查必须在开始流之前完成，失败时返回普通的 JSON 错误与 4xx；一旦开始 <code>StreamingResponse</code>，状态码已经发出，上游模型中途失败时只能发送 <code>event: error</code> 再关闭连接，不能事后改成 502。若希望“上游首 token 失败”时仍能返回 502，可以先等待首个 token 再开始流，代价是用户要多等一会儿才看到响应；这个取舍要与前端约定清楚。应用层还要在流结束后发送 <code>done</code>，让客户端区分“正常结束”与“连接被中断”。</p><p>下面的最小实现展示了 run 创建、SSE 编码、心跳与断连清理。<code>RunStore</code> 与 <code>stream_answer</code> 分别位于 <code>app/store.py</code> 与 <code>app/llm.py</code>；前者对接外部数据库，后者封装模型 SDK。示例省略了逐 token 落库与续传回放，后面会在正文里说明如何补上。</p><pre><code>import asyncio
import json
import uuid
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field
from app.llm import stream_answer
from app.settings import load_settings
from app.store import RunStore
settings = load_settings()
store = RunStore(settings.database_url)
app = FastAPI(title=&quot;Agent API&quot;, docs_url=None, redoc_url=None)
class RunRequest(BaseModel):
    input: str = Field(min_length=1, max_length=4000)
def sse(event: str, data: dict) -&gt; str:
    return f&quot;event: {event}\\ndata: {json.dumps(data, ensure_ascii=False)}\\n\\n&quot;
@app.get(&quot;/healthz&quot;)
async def healthz() -&gt; dict:
    return {&quot;status&quot;: &quot;ok&quot;}
@app.get(&quot;/readyz&quot;)
async def readyz():
    try:
        await store.ping()
    except Exception:
        return JSONResponse(status_code=503, content={&quot;status&quot;: &quot;not_ready&quot;})
    return {&quot;status&quot;: &quot;ready&quot;}
@app.post(&quot;/v1/runs&quot;)
async def create_run(payload: RunRequest, request: Request):
    user_id = request.headers.get(&quot;x-user-id&quot;)
    if not user_id:
        return JSONResponse(status_code=401, content={&quot;error&quot;: &quot;unauthenticated&quot;})
    run_id = uuid.uuid4().hex
    await store.save_run(run_id, user_id, payload.input)
    queue: asyncio.Queue[str | None] = asyncio.Queue()
    async def pump() -&gt; None:
        try:
            async for token in stream_answer(payload.input):
                await queue.put(sse(&quot;token&quot;, {&quot;text&quot;: token}))
        except Exception:
            await queue.put(sse(&quot;error&quot;, {&quot;code&quot;: &quot;upstream_error&quot;, &quot;run_id&quot;: run_id}))
        finally:
            await queue.put(None)
    task = asyncio.create_task(pump())
    async def events():
        yield sse(&quot;meta&quot;, {&quot;run_id&quot;: run_id})
        try:
            while True:
                try:
                    item = await asyncio.wait_for(queue.get(), timeout=15)
                except asyncio.TimeoutError:
                    yield &quot;: keep-alive\\n\\n&quot;
                    continue
                if item is None:
                    break
                yield item
            await store.finish_run(run_id, &quot;done&quot;)
            yield sse(&quot;done&quot;, {&quot;run_id&quot;: run_id})
        finally:
            task.cancel()
    return StreamingResponse(events(), media_type=&quot;text/event-stream&quot;,
                             headers={&quot;Cache-Control&quot;: &quot;no-cache&quot;, &quot;X-Accel-Buffering&quot;: &quot;no&quot;})</code></pre><p>代码里有几处设计值得说明。<code>meta</code> 事件先给出 <code>run_id</code>，客户端记下来后即可查询、重连或取消；心跳每 15 秒发一次注释行，用来穿过中间设备的空闲超时，注意心跳是等不到 token 时才发；<code>task.cancel()</code> 放在生成器的 <code>finally</code> 里，客户端断连时清理上游流。示例里 <code>x-user-id</code> 来自入口层的可信转发，应用本身不对外暴露；如果直接暴露，任何人都能伪造这个头，所以网络边界与代理配置必须配套。<code>docs_url=None</code> 关闭生产环境的自动文档，减少暴露面；调试环境可按需开启。</p><p>生产化还要补三件事。其一，<strong>并发与背压</strong>：每个副本限制同时进行的流数量，队列设上限；如果模型产出速度远超慢客户端消费速度，队列会膨胀，应中止该流并返回可重试错误，或丢弃非关键状态事件；在开始流之前检查租户并发配额能避免大量“已连上却排不到模型”的连接。其二，<strong>断点与持久化</strong>：至少把 run 状态与最终结果落库；需要续传时在事件里带递增 <code>id</code>，客户端重连时带 <code>Last-Event-ID</code>，服务端从事件存储回放。其三，<strong>优雅关闭</strong>：收到终止信号后停止接收新流，通知平台摘除实例，再等待在途流在宽限期内结束；超过宽限期仍要清理资源并标记中断，客户端靠重连或查询恢复。具体平台的优雅关闭参数以所用服务器与编排文档为准，关键是给流式连接留出比普通请求更长的宽限，并验证重连路径真的可用。</p><h2 id="七、反向代理与限流-nginx-前面的那一层" tabindex="-1">七、反向代理与限流：Nginx 前面的那一层 <a class="header-anchor" href="#七、反向代理与限流-nginx-前面的那一层" aria-label="Permalink to &quot;七、反向代理与限流：Nginx 前面的那一层&quot;">​</a></h2><p>把应用端口直接暴露给公网通常不是好主意。反向代理（reverse proxy）承担了 TLS 终止、路径与请求体限制、访问日志、基础限流、SSE 透传与内网隔离等职责；认证应在这里或更前面的网关完成，例如校验 OIDC/JWT 后把经过验证的用户/租户标识写入内部请求头，并<strong>剥离客户端自带的同名头</strong>，避免伪造。应用只监听内网地址，安全组与网络策略禁止外部直连。若前面还有云负载均衡、CDN 或 API 网关，它们同样要检查超时、空闲连接与响应缓冲设置，不能只调 Nginx。</p><p>下面是一份面向 SSE 的 Nginx 配置骨架（位于 Nginx 的 http 上下文，可放入 conf.d 目录）。示例假设 Nginx 与 API 在同一主机或 Pod（上游为 127.0.0.1:8080）；若分开部署，应把 upstream 换成内部 Service 地址，并同步调整应用对代理头的信任范围。注意三处关键：<code>location /v1/runs</code> 里关闭代理缓冲、缓存与 gzip，并延长读超时；频率与并发限制都在入口做；健康检查不写访问日志、也不做频率限制，便于平台轮询。证书路径、上游地址与域名需替换为实际值。</p><pre><code>upstream agent_api {
    server 127.0.0.1:8080;
    keepalive 32;
}
limit_req_zone $binary_remote_addr zone=agent_api_rl:10m rate=5r/s;
limit_conn_zone $binary_remote_addr zone=agent_api_conn:10m;
server {
    listen 443 ssl;
    server_name agent.example.com;
    ssl_certificate /etc/nginx/tls/fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/privkey.pem;
    client_max_body_size 1m;
    limit_req_status 429;
    limit_conn_status 429;
    location /v1/runs {
        limit_req zone=agent_api_rl burst=10 nodelay;
        limit_conn agent_api_conn 4;
        proxy_http_version 1.1;
        proxy_set_header Connection &quot;&quot;;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Request-ID $request_id;
        proxy_connect_timeout 5s;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
        proxy_buffering off;
        proxy_cache off;
        gzip off;
        proxy_pass http://agent_api;
    }
    location = /healthz {
        access_log off;
        proxy_pass http://agent_api;
    }
    location / {
        return 404;
    }
}</code></pre><p><code>proxy_buffering off</code> 让 Nginx 把上游到达的数据尽快转给客户端；<code>proxy_cache off</code> 防止把流式响应错误缓存；<code>gzip off</code> 针对该 location 关闭压缩，因为压缩器为凑满块可能引入延迟。<code>proxy_read_timeout 300s</code> 要大于应用心跳间隔并能容纳长回答；如果代理在 60 秒默认值上先超时，用户会看到连接被切断。<code>X-Accel-Buffering: no</code> 也在应用响应头里设置了，作为双保险；但如果 CDN 或云网关有独立缓冲参数，仍需单独关闭。<code>X-Request-ID</code> 用入口生成的请求 ID 贯穿访问日志与应用日志；若没有这一行，应用与代理的日志要靠时间戳猜关联，排障会非常痛苦。</p><p>限流要明确“限谁、限什么、超了怎么办”。按 IP 的频率限制实现简单，但同一办公网出口的许多用户会共享配额，而攻击者换 IP 就能绕过；对登录用户，应按用户/租户限流，并在网关或 Redis 里做共享计数，避免各 Nginx 副本各算一份。除了每分钟请求数，还要限制并发流数量、单请求输入长度、单次任务的 token/费用预算，以及每个租户的日配额。被限流时返回 429 并带 <code>Retry-After</code>，让客户端与 Agent 知道“稍后再试”，而不是立刻循环重试；对写操作与昂贵调用，配额耗尽应快速失败，不要先创建任务再拒绝。Nginx 的 <code>limit_req</code> 是漏桶式算法，<code>burst</code> 允许短暂突发，<code>nodelay</code> 决定突发是否立即处理；这些参数要按真实流量与实例数压测，不能照抄。</p><p>还有两个与 SSE 相关的细节。其一，HTTP/1.1 对同一域名的并发连接数有限，而浏览器对 <code>EventSource</code> 也在连接数上受限；如果页面同时开很多流，要考虑合并到单条 SSE 多路复用或使用 WebSocket/HTTP2 多路复用，并在客户端限制并发流数。其二，流式响应的日志与超时指标要能看到“首事件时间”，而不仅是总时长；Nginx 访问日志里的请求耗时与上游耗时可以用来定位代理层问题，但需要配合应用侧指标一起看。认证、授权与租户配额模型的完整设计见 <a href="/agent/06-production/02-auth-multitenancy-permissions.html">鉴权、多租户与权限模型</a>。</p><h2 id="八、健康检查-不要用-进程活着-代替-服务可用" tabindex="-1">八、健康检查：不要用“进程活着”代替“服务可用” <a class="header-anchor" href="#八、健康检查-不要用-进程活着-代替-服务可用" aria-label="Permalink to &quot;八、健康检查：不要用“进程活着”代替“服务可用”&quot;">​</a></h2><p>健康检查至少分两个语义：<strong>liveness</strong> 回答“这个进程还需要被重启吗”，<strong>readiness</strong> 回答“现在能接流量吗”。前者探测自身进程与事件循环是否正常，不能依赖数据库或模型供应商；否则数据库抖动会让所有副本同时被判死并重启，造成雪崩。后者可以检查关键依赖是否可达、迁移是否就绪、必要配置是否完整；失败时从负载均衡摘除，而不是杀掉进程。二者混用是容器上线后最常见的问题之一。</p><div class="table-wrap"><table class="data"><caption>表 4 · 健康检查的分层、依赖与失败动作（以 Kubernetes 与 Docker 的常见用法为例）</caption><thead><tr><th>检查</th><th>回答的问题</th><th>依赖与开销</th><th>失败时平台动作</th><th>注意事项</th></tr></thead><tbody><tr><td><code>GET /healthz</code>（liveness）</td><td>进程与事件循环是否还能响应</td><td>不访问外部依赖；极轻</td><td>按阈值重启容器</td><td>不要让数据库/模型故障导致全量重启；返回信息最小化</td></tr><tr><td><code>GET /readyz</code>（readiness）</td><td>现在能否接新请求</td><td>数据库/Redis ping；迁移版本；配置检查</td><td>从服务端点摘除，不杀进程</td><td>超时短；失败阈值避免抖动；摘除要快于终止</td></tr><tr><td>启动探针（startup）</td><td>冷启动与迁移是否完成</td><td>应用启动耗时</td><td>失败则重启；成功前不跑 liveness</td><td>适合加载模型或执行迁移较慢的实例</td></tr><tr><td>Docker <code>HEALTHCHECK</code></td><td>单独运行时容器是否可用</td><td><code>/healthz</code> 自检</td><td>显示 unhealthy；编排器可据此重启</td><td>Kubernetes 不读 Dockerfile 的 HEALTHCHECK，别误以为生效</td></tr><tr><td>外部合成探测</td><td>端到端链路（DNS、TLS、代理、鉴权）是否可用</td><td>周期性真实请求，成本可控</td><td>告警；可触发回滚</td><td>不替代内网探针；频率与账号权限要受限</td></tr></tbody></table></div><p><code>/readyz</code> 的依赖选择要看“不可用时会怎样”。数据库连不上，通常应判未就绪，因为大多数请求都会失败；模型供应商短暂故障时，若应用可以降级到备用模型或返回可重试错误，未必需要把整个服务摘掉；是否把“模型可达”纳入 readiness 要慎重：每个探针都去调一次模型既烧钱又会撞上供应商限流。更稳妥的是依赖最小集合（数据库、配置、必要缓存）判定就绪，模型健康通过异步巡检与告警呈现。<code>/healthz</code> 与 <code>/readyz</code> 通常不暴露给公网，或至少仅允许平台网段访问；响应不含版本细节、密钥、内部地址，避免成为信息泄露点。关闭流程中，实例先变为未就绪、被摘除，再收到终止信号；这要求探针周期与平台摘除延迟之和小于终止宽限期，否则仍会有少量请求打到正在退出的实例。</p><h2 id="九、日志、追踪与监控-让一次失败能被还原" tabindex="-1">九、日志、追踪与监控：让一次失败能被还原 <a class="header-anchor" href="#九、日志、追踪与监控-让一次失败能被还原" aria-label="Permalink to &quot;九、日志、追踪与监控：让一次失败能被还原&quot;">​</a></h2><p>容器日志要写到标准输出/标准错误，由平台日志驱动采集，而不是只写容器内文件（容器一死就没了，还会撑爆可写层）。使用结构化 JSON，一行一个事件，至少包含：UTC 时间、级别、服务名、环境、版本/提交号、<code>request_id</code>、<code>run_id</code>、租户标识（可哈希）、事件名、耗时与稳定错误码。不要把完整 Prompt、用户输入、上游响应、Authorization 头或密钥默认打进日志；需要排查内容问题时用受控抽样、脱敏或单独的高权限审计通道。应用正常关闭时刷新日志缓冲区；错误处理不要把堆栈直接返回给客户端，日志里保留带 <code>request_id</code> 的堆栈供排障。</p><p>监控至少覆盖四层：<strong>流量与错误</strong>（请求量、状态码、429 比例、按错误分类）、<strong>流式体验</strong>（首事件延迟、流总时长、完成率、断连率、心跳超时次数）、<strong>上游与成本</strong>（模型调用延迟与错误、重试次数、每 run 的输入/输出 token 与估算费用）、<strong>实例与依赖</strong>（副本就绪数、重启次数、数据库/Redis 延迟、并发流数、队列深度）。延迟看分位数而不是平均值，因为 SSE 的长尾会直接变成用户感知的“卡住”；至少看 p50、p95、p99。指标基线与环境、版本绑定，发布时在看板上打标记，能快速判断“指标变化是不是这次发布带来的”。</p><div class="table-wrap"><table class="data"><caption>表 5 · 上线后应至少具备的观测信号与告警示例（阈值为示意，需按 SLO 与历史基线设定）</caption><thead><tr><th>信号</th><th>采集方式</th><th>告警/看板示例</th><th>排障价值</th></tr></thead><tbody><tr><td>请求成功率与 429 比例</td><td>入口与应用指标按状态码、错误类聚合</td><td>5 分钟错误率超过阈值；429 突增</td><td>区分容量不足、限流配置与业务错误</td></tr><tr><td>首事件延迟</td><td>SSE 建立到首个 <code>token</code> 事件耗时直方图</td><td>p95 超过目标；与发布标记对比</td><td>暴露模型、队列、代理缓冲问题</td></tr><tr><td>流完成与断连</td><td><code>done</code>/<code>error</code>/断连计数与比例</td><td>断连率、超时率异常上升</td><td>判断是客户端网络、代理超时还是应用崩溃</td></tr><tr><td>上游模型延迟与错误</td><td>适配层记录重试、状态码、耗时</td><td>上游错误率、重试率、限流命中</td><td>定位供应商故障与降级触发</td></tr><tr><td>Token 与估算费用</td><td>每次 run 记录用量，按租户聚合</td><td>日费用或单请求成本异常</td><td>防止循环、提示词膨胀与滥用</td></tr><tr><td>并发流与队列</td><td>应用导出 gauge；队列/worker 指标</td><td>并发接近上限、排队时间上升</td><td>容量规划与限流阈值校准</td></tr><tr><td>实例状态</td><td>平台指标：就绪副本、重启、OOM</td><td>就绪副本下降；重启激增</td><td>发现探针误判、内存泄漏与发布问题</td></tr><tr><td>链路追踪</td><td>入口生成 trace 上下文；模型/工具 span</td><td>按 trace 查失败与慢请求</td><td>把一次请求从代理还原到模型与工具</td></tr></tbody></table></div><p>链路追踪方面，至少让入口的 <code>request_id</code> 贯穿应用、数据库与模型调用日志；更完整的方式是使用 OpenTelemetry 一类的标准，把模型调用、工具执行、检索与持久化都做成 span，并把 trace 上下文传给下游（如果下游支持）。日志用于看细节，指标用于看趋势，trace 用于还原单次请求的因果；三者用同一组 ID 关联，才能避免“指标说慢，日志说没报错，trace 没开”的尴尬。具体字段、采样与告警分段见 <a href="/agent/05-evaluation-safety/02-tracing-observability.html">追踪与可观测性</a> 与 <a href="/agent/06-production/04-monitoring-incidents-slo.html">SLO、告警与事故响应</a>。</p><h2 id="十、ci-与回滚-用不可变产物换可逆发布" tabindex="-1">十、CI 与回滚：用不可变产物换可逆发布 <a class="header-anchor" href="#十、ci-与回滚-用不可变产物换可逆发布" aria-label="Permalink to &quot;十、CI 与回滚：用不可变产物换可逆发布&quot;">​</a></h2><p>CI 的目标不是“在流水线上再构建一次”，而是把“测试过的那份产物”原样部署，并让回滚变成一条可执行、可验证的操作。推荐流水线分三段：验证（安装依赖、lint、测试、安全扫描）→ 构建并推送带提交 SHA 的不可变镜像 → 部署到环境并做冒烟与观测。部署只引用已经存在的镜像标签或摘要，不在部署阶段重新构建。下面是一份 GitLab CI 骨架：测试与构建分开；只有主分支才部署预发；回滚是手动 job。镜像仓库认证与 <code>kubectl</code> 上下文由 Runner 或受保护的 CI/CD 变量提供，绝不写进 YAML。</p><pre><code>stages: [verify, build, deploy]
verify:
  stage: verify
  image: python:3.12-slim
  script:
    - pip install --no-cache-dir -r requirements-dev.txt
    - pytest -q
build:
  stage: build
  image: docker:27
  services:
    - docker:27-dind
  script:
    - docker build --pull -t &quot;registry.example.com/agent/agent-api:$CI_COMMIT_SHA&quot; .
    - docker push &quot;registry.example.com/agent/agent-api:$CI_COMMIT_SHA&quot;
deploy_staging:
  stage: deploy
  image: bitnami/kubectl:latest
  environment: staging
  rules:
    - if: $CI_COMMIT_BRANCH == &quot;main&quot;
  script:
    - kubectl set image deployment/agent-api &quot;agent-api=registry.example.com/agent/agent-api:$CI_COMMIT_SHA&quot;
    - kubectl rollout status deployment/agent-api --timeout=180s
    - ./scripts/smoke.sh
rollback:
  stage: deploy
  image: bitnami/kubectl:latest
  rules:
    - if: $CI_COMMIT_BRANCH == &quot;main&quot;
      when: manual
  script:
    - kubectl rollout undo deployment/agent-api
    - kubectl rollout status deployment/agent-api --timeout=180s</code></pre><p>这份 YAML 是示意，落地时要补齐：示例假设 Runner 已按 GitLab 官方方式配置好 DinD 连接与证书，并注入镜像仓库与集群凭据；Docker 构建权限（DinD 通常需要特权 Runner，安全要求高时改用受管构建服务或无特权构建方案）、镜像扫描与签名、生产环境的手动审批、变更窗口与通知；<code>bitnami/kubectl</code> 等工具镜像应固定到与集群匹配的版本或摘要，避免 <code>latest</code> 漂移。关键词是<strong>一次构建、多处部署、按摘要引用</strong>：测试针对某个提交的镜像；预发验证过的是它；生产应部署同一镜像（推广时按摘要或不可变标签），而不是从同一个分支重新构建一个“应该差不多”的镜像。部署后要跑冒烟：健康检查返回 200 不代表流式可用，<code>scripts/smoke.sh</code> 至少应验证 <code>/healthz</code>、<code>/readyz</code>(内部)、一次完整的 SSE 流（收到 <code>meta</code>、至少一个 <code>token</code>、<code>done</code>）以及一条带 <code>run_id</code> 的日志；条件允许再验证经代理的路径。</p><p>回滚不只是“把镜像换回去”。如果新版本包含数据库迁移，旧代码必须能读取新 schema，否则回滚会比故障本身更难收拾。推荐扩展—收缩式迁移：先加兼容字段/表、双写、回填，再切读，最后在确认不再需要回滚后删除旧结构；部署与迁移分开编排，让回滚窗口内前后两个版本都能运行。特征开关可以把“代码上线”与“功能启用”解耦，遇到问题先关开关，再决定回滚或热修。回滚决策要有明确的触发条件（例如首事件延迟、错误率、流完成率突破阈值），回滚后要确认指标恢复并保留现场：镜像版本、配置版本、迁移版本、日志与 trace。完整的版本绑定、影子流量与灰度策略见 <a href="/agent/06-production/03-versioning-release-rollback.html">版本化、灰度发布与回滚</a>。</p><h2 id="十一、完整例子-构建、验证、观察一次-sse-请求" tabindex="-1">十一、完整例子：构建、验证、观察一次 SSE 请求 <a class="header-anchor" href="#十一、完整例子-构建、验证、观察一次-sse-请求" aria-label="Permalink to &quot;十一、完整例子：构建、验证、观察一次 SSE 请求&quot;">​</a></h2><p>现在把前面的片段接起来做一次本地演练：构建镜像、用环境文件启动、检查健康、发起一次 SSE 请求、看日志，再执行回滚。真实部署时，前两步由 CI 完成、最后一步由平台执行，这里用 Docker 与 kubectl 命令模拟相同顺序。下面用 <code>#</code> 注释展示命令与预期输出：以 <code>#</code> 开头的行并非 curl 的原样输出；真实 SSE 事件之间有空行，镜像 ID、耗时、run_id 与实际内容会不同。</p><pre><code># 1. 构建并记录镜像 ID（生产应使用不可变摘要）
docker build -t agent-api:local .
docker image ls agent-api:local
# REPOSITORY   TAG     IMAGE ID       CREATED          SIZE
# agent-api    local   &lt;image-id&gt;     10 seconds ago   &lt;size&gt;
# 2. 本机演练：用环境文件启动（生产由 Secret 注入，不使用 .env）
docker run --rm -d --name agent-api --env-file .env -p 8080:8080 agent-api:local
curl -fsS http://127.0.0.1:8080/healthz
# {&quot;status&quot;:&quot;ok&quot;}
curl -fsS http://127.0.0.1:8080/readyz
# {&quot;status&quot;:&quot;ready&quot;}
# 3. 发起流式请求；-N 关闭 curl 自身的输出缓冲
curl -N -sS -X POST http://127.0.0.1:8080/v1/runs \\
  -H &quot;Content-Type: application/json&quot; \\
  -d &#39;{&quot;input&quot;:&quot;用三句话解释 SSE&quot;}&#39;
# event: meta
# data: {&quot;run_id&quot;:&quot;7f2a9c...&quot;}
# （真实 SSE 在事件之间有一个空行；此处用注释行表示分隔）
# event: token
# data: {&quot;text&quot;:&quot;SSE &quot;}
# event: token
# data: {&quot;text&quot;:&quot;让服务器通过一条 HTTP 连接持续推送文本事件。&quot;}
# event: done
# data: {&quot;run_id&quot;:&quot;7f2a9c...&quot;}
# 4. 查看结构化日志（stdout 采集），核对 request_id 与 run_id
docker logs agent-api | tail -n 3
# {&quot;ts&quot;:&quot;2026-12-23T10:20:02Z&quot;,&quot;level&quot;:&quot;info&quot;,&quot;event&quot;:&quot;run_done&quot;,&quot;request_id&quot;:&quot;...&quot;,&quot;run_id&quot;:&quot;7f2a9c...&quot;,&quot;duration_ms&quot;:3120}
# 5. 回滚到上一个 Deployment 版本，并等待就绪
kubectl rollout undo deployment/agent-api
kubectl rollout status deployment/agent-api --timeout=180s</code></pre><p>在假设条件下，这次演练的预期结果是：冷构建约 40–90 秒（依赖缓存命中时明显更快），容器启动到 <code>/readyz</code> 通过约 2–5 秒；<code>curl -N</code> 在首个 token 前先收到 <code>meta</code>，首个 <code>token</code> 约 1 秒内到达，随后按模型速度逐个到达，约 3.1 秒后收到 <code>done</code>；应用日志中同一条 <code>request_id</code> 下能按时间顺序看到 <code>run_started</code>、<code>run_done</code>，且 <code>run_id</code> 与客户端 <code>meta</code> 事件一致；<code>kubectl rollout undo</code> 后副本恢复为上一版本的镜像摘要。总耗时与 token 成本以实际环境为准，这里只用来对“该观察什么”建立预期。</p><p>验证时最容易漏掉的是代理与重连。本地直连正常，不代表经过 Nginx 后仍逐段输出；单副本正常，不代表滚动发布时会话不断。建议再补两项检查：一是经由代理发送同一条请求，比较首事件时间与事件到达间隔；二是在流进行中触发一次实例替换或副本切换，确认客户端能拿到明确错误、可查询结果或可续传，而不是半个答案后静默挂起。两项都通过，才配得上“可上线”。</p><h2 id="十二、失效反例-sse-被代理缓冲-看起来像-服务卡死" tabindex="-1">十二、失效反例：SSE 被代理缓冲，看起来像“服务卡死” <a class="header-anchor" href="#十二、失效反例-sse-被代理缓冲-看起来像-服务卡死" aria-label="Permalink to &quot;十二、失效反例：SSE 被代理缓冲，看起来像“服务卡死”&quot;">​</a></h2><p><strong>现象</strong>：直连容器时 <code>curl -N</code> 大约 1 秒就出现第一个事件；经过 Nginx 后，浏览器一直转圈，约 40 秒后所有 token 一次性出现，长回答还会在 60 秒左右收到 504。应用日志显示模型 token 早已产生，接口单元测试也全部通过。团队先怀疑模型变慢，又重启了容器，问题依旧。</p><p><strong>根因</strong>：Nginx 默认开启上游响应缓冲，SSE 这种小包长流在缓冲区未满时会先攒着；<code>gzip</code> 如果对 <code>text/event-stream</code> 生效，也会等凑块；<code>proxy_read_timeout</code> 若沿用默认 60 秒，长回答期间上游恰好没有新数据就会超时。与此同时，客户端如果还经过 CDN 或云网关，它们各自也有缓冲与空闲超时。应用侧虽然用了 <code>StreamingResponse</code>，但没有设置 <code>X-Accel-Buffering: no</code>，也没有心跳，排障时看起来“应用没问题”。</p><p><strong>验证</strong>：对比直连端口与经代理的请求，记录第一个 <code>event: token</code> 的到达时间（而不是只记录总时长）；用 <code>curl -N</code> 观察数据是否逐块到达。检查 Nginx 配置里该 location 的 <code>proxy_buffering</code>、<code>gzip</code>、<code>proxy_read_timeout</code>，以及响应头中的缓冲相关字段；访问日志中对比请求总耗时与上游耗时，通常能看到上游很快结束而客户端很晚才收完，或连接被代理提前关闭。打开浏览器开发者工具查看 <code>text/event-stream</code> 响应是否一次到达。最后检查是否有心跳、心跳间隔是否小于代理的空闲超时。</p><p><strong>对策</strong>：在 Nginx 的流式 location 关闭 <code>proxy_buffering</code>、<code>proxy_cache</code> 与 <code>gzip</code>，把 <code>proxy_read_timeout</code>/<code>proxy_send_timeout</code> 提高到覆盖最长空闲与总时长；应用响应头设置 <code>X-Accel-Buffering: no</code>，并定期发送注释心跳；CDN/云网关若有独立缓冲和空闲超时，一并调整或让流式路径旁路。客户端需要处理断线重连与错误事件，不能把“连接中断”呈现为“模型还在想”。最后，把“经代理的首事件时间”纳入冒烟与集成测试：单测只测试函数返回了生成器，测不出代理缓冲；至少一条经过真实入口（或等价测试代理）的 SSE 断言，才能让这类回归在发布前被发现。</p><div class="callout warn"><div class="callout-title">另一个常见事故：内存里的会话</div><p>把会话放在进程字典里，单副本演示时一切正常；扩到两个副本后，用户第二次请求落到另一副本就“失忆”，滚动发布后所有会话一起消失。验证方法很直接：用两个副本、固定同一 session，交替发请求，或重启副本后再发一次，看历史是否还在；不要在单副本上反复重试后下结论。对策就是表 2：会话、run、幂等键与限流计数全部外置；内存缓存只能作为可失效的加速层。</p></div><h2 id="十三、检查清单" tabindex="-1">十三、检查清单 <a class="header-anchor" href="#十三、检查清单" aria-label="Permalink to &quot;十三、检查清单&quot;">​</a></h2><ol class="steps"><li><strong>镜像最小化</strong>：使用 slim/受控基础镜像；先依赖后代码；只复制必要目录；有 <code>.dockerignore</code>。</li><li><strong>非 root 与只读</strong>：应用以非 root 用户运行；根文件系统尽量只读；临时目录与缓存明确挂载。</li><li><strong>不可变产物</strong>：镜像固定依赖；按提交 SHA 或摘要引用；一次构建、多处部署；扫描漏洞后再上线。</li><li><strong>无状态服务</strong>：会话、run、事件、幂等键、限流计数、文件全部外置；容器内不存唯一副本。</li><li><strong>密钥不入镜像</strong>：不用 ARG/ENV/COPY 注入密钥；生产用 Secret 管理器或编排平台注入；日志与错误脱敏。</li><li><strong>配置启动即校验</strong>：缺必填项直接失败；范围校验；密钥字段不参与 repr 与日志；版本化 Prompt/模型配置可追溯。</li><li><strong>SSE 协议正确</strong>：事件有类型与 JSON；增量推送；有空事件心跳；开始流后错误用事件表达；断连清理上游任务。</li><li><strong>代理适配流式</strong>：关闭缓冲、缓存与压缩；读超时大于心跳与长回答；代理头只信任入口；请求 ID 贯穿。</li><li><strong>限流与配额</strong>：按用户/租户而非仅按 IP；限制并发流与输入大小；429 带重试时间；昂贵操作有预算上限。</li><li><strong>健康检查分层</strong>：liveness 不依赖外部；readiness 检查必要依赖与迁移；启动探针覆盖冷启动；探针不泄露信息。</li><li><strong>可观测性</strong>：结构化日志带请求/run ID；首事件延迟、断连率、上游错误、token 成本、并发与重启有指标与告警。</li><li><strong>CI 门禁</strong>：单元测试、经代理的 SSE 集成测试、构建、扫描、部署冒烟；生产发布有人工审批与变更记录。</li><li><strong>回滚可执行</strong>：数据库迁移向前兼容；回滚步骤经过演练；回滚后核对指标与日志；保留现场用于复盘。</li><li><strong>发布演练</strong>：滚动更新时在途 SSE 有明确结果；客户端能重连或查询；长任务走队列与持久执行，不依赖单连接。</li></ol><h2 id="相关阅读" tabindex="-1">相关阅读 <a class="header-anchor" href="#相关阅读" aria-label="Permalink to &quot;相关阅读&quot;">​</a></h2><ul><li><a href="/agent/06-production/01-service-architecture.html">生产架构：网关、编排器与队列</a>：本页单服务形态在完整系统中的位置。</li><li><a href="/agent/06-production/02-auth-multitenancy-permissions.html">鉴权、多租户与权限模型</a>：入口鉴权、租户隔离与配额设计。</li><li><a href="/agent/06-production/03-versioning-release-rollback.html">版本化、灰度发布与回滚</a>：镜像之外的 Prompt、模型、工具与 Schema 版本治理。</li><li><a href="/agent/06-production/04-monitoring-incidents-slo.html">SLO、告警与事故响应</a>：把本页的观测信号变成告警与值班流程。</li><li><a href="/agent/05-evaluation-safety/02-tracing-observability.html">追踪与可观测性：把一次运行摊开</a>：日志、指标之外的 trace 与错误分类。</li><li><a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">长任务、持久执行与人工审批</a>：超出单次 SSE 生命周期的任务如何排队、恢复与审批。</li><li><a href="/agent/07-projects/01-minimal-agent-from-scratch.html">从零实现一个最小 Agent（Python）</a>：本页容器化的应用骨架来源。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理的是截至 2026-12 的公开文档与工程实践。Docker、Nginx、FastAPI/Starlette、Uvicorn、Kubernetes 与 GitLab CI 的具体选项、默认值与版本行为会变化，示例配置与命令需在所用版本上验证，并以各自官方文档为准；文中的耗时、镜像大小、并发数、阈值与示例输出均为教学假设（D 级），不构成对任何生产环境的性能或价格承诺。</p><ul><li>（A 级）Docker Docs：Dockerfile reference、Best practices for writing Dockerfiles、Build secrets、<code>.dockerignore</code>（docs.docker.com）。用于多阶段/缓存、非 root、HEALTHCHECK 与密钥不入镜像的依据；截至 2026-12 查阅。</li><li>（A 级）NGINX Docs：<code>ngx_http_proxy_module</code>、<code>ngx_http_limit_req_module</code>、<code>ngx_http_limit_conn_module</code>、<code>ngx_http_gzip_module</code>（nginx.org/en/docs）。用于反向代理、SSE 缓冲与限流配置；参数以所用版本为准。</li><li>（A 级）FastAPI 与 Starlette 文档（fastapi.tiangolo.com、www.starlette.io）；Uvicorn 部署文档（www.uvicorn.org/deployment）。用于 <code>StreamingResponse</code>、断连检测、代理头与进程部署；版本行为以当前文档为准。</li><li>（A 级）Kubernetes Docs：Configure Liveness, Readiness and Startup Probes、Deployment 的滚动更新与回滚、Pod 终止流程（kubernetes.io/docs）。用于探针语义、<code>rollout undo</code> 与终止宽限期。</li><li>（A 级）GitLab Docs：CI/CD YAML 语法、<code>rules</code>、手动 job、受保护变量与环境（docs.gitlab.com）。用于流水线、部署与手动回滚示例；Runner 的 DinD 与凭据配置以环境为准。</li><li>（C 级）IETF，RFC 9110《HTTP Semantics》；WHATWG，HTML Living Standard 中 Server-sent events 一节。用于状态码、超时、重试语义与 SSE 线格式的规范依据；浏览器实现差异需实测。</li><li>（B 级）The Twelve-Factor App（12factor.net）。用于配置外置、无状态进程与日志作为事件流的方法学参考；不是针对 Agent 的专门规范。</li><li>（D 级）本页的目录划分、超时/阈值、限流参数、示例运行输出、容量与成本估算均为工程经验与教学数据，需要按实际流量、SLO、模型与云平台重新校准。</li></ul><p><strong>边界声明</strong>：本页是最小上线骨架，不是生产安全认证或容量保证；真实上线还需结合组织的网络分区、WAF、身份提供方、备份恢复、密钥托管与事件响应流程。涉及多租户数据、个人隐私、模型供应商数据出境与内容合规时，应做专门评估。任何自动部署、自动回滚与自动扩缩容都应设置人工接管与 kill switch，并在预发与回滚演练通过后再启用。</p>`,81)])])}const h=e(r,[["render",a]]);export{g as __pageData,h as default};
