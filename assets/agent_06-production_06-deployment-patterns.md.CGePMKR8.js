import{_ as e,o as r,c as n,a6 as o}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"部署形态：同步 API、异步任务与长驻 Worker","description":"把同一条 Agent 运行放进同步流式 API、异步队列与长驻会话 Worker 三种部署形态：比较超时、状态、扩缩容、成本与恢复边界，并用可运行的离散事件仿真量化长尾任务下的完成率、等待与浪费。","frontmatter":{"title":"部署形态：同步 API、异步任务与长驻 Worker","description":"把同一条 Agent 运行放进同步流式 API、异步队列与长驻会话 Worker 三种部署形态：比较超时、状态、扩缩容、成本与恢复边界，并用可运行的离散事件仿真量化长尾任务下的完成率、等待与浪费。","outline":[2,3]},"headers":[],"relativePath":"agent/06-production/06-deployment-patterns.md","filePath":"agent/06-production/06-deployment-patterns.md","lastUpdated":1798101588000}'),s={name:"agent/06-production/06-deployment-patterns.md"};function a(i,t,d,u,l,p){return r(),n("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">Agent · 06 生产化与服务交付 · 部署形态</div><h1>部署形态：同步 API、异步任务与长驻 Worker</h1><p class="doc-lead"> 同一个 Agent，放进同步接口还是队列后面，体验、失败率和账单会完全不同：同步接口把长尾任务交给网关超时，客户端一重试就重复付费；异步任务把等待挪到后端，却要求状态可恢复、队列能扩缩；长驻 Worker 适合浏览器与 IDE 这类有状态的会话，但按会话占资源、扩容不灵活。本页不争论哪种“更先进”，而是给出按任务时钟、状态归属与失败代价选形态的方法，配一张对照表、一段 worker 退出骨架和一个可运行的离散事件仿真，用同一批 600 次运行算出四种形态的完成率、等待、成本与浪费。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PROD-06</span><span class="chip">维度：06 · 生产化与服务交付</span><span class="chip tone-brand">对象：在线 Agent 服务 / 任务平台</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先看三个约束，再选形态</div><ul><li><strong>任务时钟，而不是平均耗时</strong>：决定形态的是长尾任务（比如 5% 超过 60 秒）和用户能否离开屏幕，不是平均 8 秒。平均 10 秒的任务只要长尾撞上网关超时，同步入口就会持续产生失败与重试。</li><li><strong>状态放在哪，决定由谁负责恢复</strong>：同步接口里状态多在进程内存，连接断开或实例回收就丢；队列与长驻 Worker 必须把会话、检查点或会话归属外置，部署才敢重启与滚动。</li><li><strong>每种形态都有“不擅长”的边界</strong>：同步不擅长长任务，异步不擅长需要秒回的交互，长驻 Worker 不擅长弹性与多租户成本分摊；选型是在可接受的代价之间取舍。</li></ul></div><h2 id="三种时钟-请求、任务与连接" tabindex="-1">三种时钟：请求、任务与连接 <a class="header-anchor" href="#三种时钟-请求、任务与连接" aria-label="Permalink to &quot;三种时钟：请求、任务与连接&quot;">​</a></h2><p>部署形态看起来是基础设施选择，实际由三种不同的时钟决定。<strong>请求时钟</strong>是客户端、网关与反向代理愿意等待的时间，常见量级从十几秒到几分钟；它归接入层管，不会因为你把服务端超时调大就自动变长。<strong>任务时钟</strong>是一次 Agent 运行从创建到终态的生命周期，可能跨越一次审批、一次外部回调或一次人工接管，从几十秒到几小时。<strong>连接时钟</strong>是用户与工作进程之间会话的持续时间，比如浏览器自动化、IDE 助手或连续多轮排障，可能是几分钟到几小时。把三种时钟混在一个 HTTP 请求里，通常就是“Demo 能跑、线上总超时”的根因。</p><p>因此先区分<strong>运行（run）<strong>与</strong>请求（request）</strong>：run 是有 ID、状态、预算和终态的持久化实体，请求只是触发它的一种方式。同步形态把 run 的生命周期绑在请求上，只适合任务时钟明显短于请求时钟且不需要人工等待的场景；异步形态在入队后立刻返回 <code>run_id</code>，请求结束而 run 继续；长驻 Worker 形态把 run 或会话绑定在某个工作进程上，连接可以断，但会话恢复要回到原归属或从检查点重建。这条边界与<a href="/agent/06-production/01-service-architecture.html">生产架构：网关、编排器与队列</a>一脉相承：先有 run 的状态归属，再谈部署几张副本。</p><div class="table-wrap"><table class="data"><caption>表 1：四种部署形态的边界与典型适用（超时与规模量级为工程经验示意，按实际网关与配额确认）</caption><thead><tr><th>形态</th><th>任务时钟 / 连接形态</th><th>状态归属</th><th>扩缩依据</th><th>适合</th><th>不擅长</th></tr></thead><tbody><tr><td>同步 API / SSE</td><td>单次请求，通常 &lt; 30–120 秒；长连接流式</td><td>进程内为主；可选按 run 落检查点</td><td>并发请求数、CPU、连接数</td><td>秒级问答、检索、字段抽取、单文档摘要、用户盯着的可取消操作</td><td>长尾运行、人工审批、小时级任务、断线续跑</td></tr><tr><td>异步队列 + Worker</td><td>任务级，分钟到小时；202 + run_id</td><td>状态库 + 检查点；worker 可替换</td><td>队列深度、在途 run 数、租约到期数</td><td>工单处理、批量资料整理、研究、需要审批与重试的流程</td><td>需要毫秒级首响的交互、纯实时对话</td></tr><tr><td>长驻会话 Worker</td><td>连接/Session 级，分钟到小时；绑定工作进程</td><td>会话状态 + 沙箱/浏览器 + 检查点</td><td>活跃会话数、池容量；预扩容</td><td>浏览器自动化、IDE/终端会话、Computer Use、多轮长任务</td><td>突发无状态流量、多租户共享、需要瞬间弹性的场景</td></tr><tr><td>Serverless / 定时任务</td><td>函数时限，秒到十几分钟；事件驱动</td><td>外部存储；冷启动影响首响</td><td>事件并发、排队请求数</td><td>短时抽取、定时巡检、低频回调、Webhook 处理</td><td>超过函数时限的长任务、需要本地会话或大缓存的场景</td></tr></tbody></table></div><p>可以先用三个问题做初筛：<strong>用户会一直盯着吗？</strong> 会，且任务多在请求预算内，考虑同步流式；不会或可能超时，走异步。<strong>流程里有没有人工审批、外部回调或长时间等待？</strong> 有，必须异步，因为不能用一条 HTTP 连接挂几个小时。<strong>任务是否需要占用本地浏览器、文件系统、终端或长连接？</strong> 需要，考虑长驻会话 Worker，否则优先无状态 Worker 池。三问下来仍不确定时，选异步队列通常最稳：它可以用“轮询或推送”模拟同步体验，而同步入口很难可靠地承载长任务。</p><h2 id="同步-api-把首响与截止时间同时管住" tabindex="-1">同步 API：把首响与截止时间同时管住 <a class="header-anchor" href="#同步-api-把首响与截止时间同时管住" aria-label="Permalink to &quot;同步 API：把首响与截止时间同时管住&quot;">​</a></h2><p>同步形态并非“落后”，它在交互式场景有不可替代的价值：首 token 快、用户可取消、错误即时可见、无需额外的状态查询接口。问题出在把它当默认形态套到所有任务上。同步流式（SSE，Server-Sent Events）在 Agent 里很常见：服务端把模型生成的增量文本、工具进度和最终状态用事件推给客户端；客户端断线后可以带 <code>Last-Event-ID</code> 重连，服务端据事件序号补发或至少从下一个事件继续。要让这条链路可靠，至少要同时对齐四层超时：客户端等待、反向代理空闲、网关总时限、服务端 run 截止时间；任何一层短于实际任务，都会在上层表现为“卡住”或“失败”，而服务端可能还在继续执行、继续计费。</p><p>同步入口的容量要用<strong>占用时长</strong>算，而不是只用请求数。假设每个流式请求平均占用 20 秒、p95 占用 75 秒，一台服务端进程最多并发 50 条流，则 50 条满打满算也只能支撑约 <code>50 / 20 = 2.5</code> 请求/秒的理论吞吐；如果 p95 的长请求把连接池占满，新请求会在队列里等待，甚至还没开始调用模型就超时。更隐蔽的是<strong>重试放大</strong>：客户端或网关在超时后重发，服务端未必已经停止旧请求；旧请求仍在消耗模型与工具配额，新请求又排进队。结果是一次“超时”，实际花了两份成本、占了两个槽位，还可能执行两次写操作。重试只应对幂等读取生效；写操作是否重试必须由 run 状态与幂等键决定，而不是接入层“超时重发”。</p><p>同步入口的工程重点因此落在三处。第一，<strong>截止时间预算</strong>：为每个请求设定服务端截止时间（比如略短于网关超时），在循环每步前检查剩余预算，快用完时收口成明确的“未完成”结果，而不是被上层粗暴切断；流式场景还应发送心跳注释，避免代理因空闲而断开。第二，<strong>取消传播</strong>：客户端断开后，服务端应取消模型调用与进行中的工具，释放并发槽位与配额；如果业务语义是“断线后继续”，就应直接把 run 落到异步通道，而不是让同步接口硬撑。第三，<strong>首响与总时长分开度量</strong>：首 token 延迟衡量体验，端到端完成率与 p95 衡量可用性；只报“平均 2 秒”会把 5% 的 90 秒长尾完全藏掉。长尾的处理方式通常不是把超时从 30 秒调到 120 秒了事，而是让长任务进入异步形态，同步入口只保留能在预算内完成的交互。</p><pre><code># 同步流式入口的预算与取消骨架（示意，非真实 SDK 调用）
async def stream_run(run, request, budget_s=25.0):
    deadline = monotonic() + budget_s
    yield sse_event(&quot;run.started&quot;, {&quot;run_id&quot;: run.id, &quot;seq&quot;: 1})
    seq = 1
    try:
        async for chunk in model.stream(run.messages, tools=run.tool_schemas):
            if await request.is_disconnected():
                await run.cancel(&quot;client_disconnected&quot;)   # 释放槽位、停止计费
                return
            if monotonic() &gt; deadline:
                yield sse_event(&quot;run.incomplete&quot;, {&quot;run_id&quot;: run.id, &quot;reason&quot;: &quot;deadline&quot;})
                return                                     # 明确收口，不等网关硬切
            seq += 1
            yield sse_event(&quot;model.delta&quot;, {&quot;seq&quot;: seq, &quot;text&quot;: chunk.text})
    except ModelUnavailable as exc:
        yield sse_event(&quot;run.failed&quot;, {&quot;seq&quot;: seq + 1, &quot;code&quot;: exc.code, &quot;retryable&quot;: True})</code></pre><p>这段骨架只说明一件事：<strong>同步入口要把“截止时间”当成业务结果显式返回</strong>。被网关切断的请求在客户端看来是网络错误、在服务端看来可能仍在运行，两边对状态的理解不一致；由 run 自己返回 <code>run.incomplete</code>，客户端才知道该查状态还是转异步，而不是盲目重试。若任务确实可能超过预算，正确做法是同步入口在入队后返回 <code>202 Accepted + run_id</code>，再通过轮询或 SSE 状态流获取进度与结果；用户看到的仍是“立即有回应”，只是回应是“已接收并开始处理”，而不是最终答案。</p><h2 id="异步任务-队列、租约与-worker-池" tabindex="-1">异步任务：队列、租约与 worker 池 <a class="header-anchor" href="#异步任务-队列、租约与-worker-池" aria-label="Permalink to &quot;异步任务：队列、租约与 worker 池&quot;">​</a></h2><p>异步形态的核心不是“加个消息队列”，而是把<strong>任务生命周期从请求生命周期里拆出来</strong>：入口创建 run、写入状态库、投递任务并立即返回 <code>run_id</code>；worker 领取任务、执行一步或整段循环、写检查点与状态；客户端通过轮询、SSE 或 Webhook 获知进展。这里每一步都可能是重试点，因此队列语义必须按**至少一次（at-least-once）**设计：消息会重复、worker 会重启、回执会丢；去重靠 run 状态与幂等键，而不是假设消息只来一次。</p><p>worker 池的部署要看三件事：<strong>并发、租约与退出</strong>。并发不是“进程数”的同义词：I/O 密集的 Agent worker 可以用一个进程同时持有几十条在途模型请求，内存与连接数才是限制；CPU 密集工具（PDF 解析、代码执行）应放到单独池或沙箱，避免拖慢模型轮询。租约（lease）是 worker 对某任务的处理权，通常配心跳续租；可见性超时与租约必须大于单步最坏耗时，否则任务会在第一个 worker 仍执行时被第二个 worker 领走。退出则是滚动发布最容易翻车的地方：收到 <code>SIGTERM</code> 后应先停止领取新任务，把当前 step 做到可检查点、写回结果、释放租约，再退出；平台给的宽限期要覆盖最坏 step 耗时，否则就会出现“部署一次、重复执行一批”的事故。</p><pre><code># 无状态 worker 的生命周期骨架：领取、心跳、优雅退出（示意）
import signal, threading, time

STOP = threading.Event()
signal.signal(signal.SIGTERM, lambda *_: STOP.set())
signal.signal(signal.SIGINT, lambda *_: STOP.set())


def worker_loop(api, worker_id):
    while not STOP.is_set():
        task = api.claim(worker_id, visibility_s=90)      # 原子领取；无任务时短暂退避
        if task is None:
            time.sleep(1.0)
            continue
        stop_heartbeat = threading.Event()
        hb = threading.Thread(target=api.heartbeat_loop, args=(task, stop_heartbeat), daemon=True)
        hb.start()
        try:
            result = execute_step(task)                    # 执行上限应小于租约，且可检查点
            api.commit(task, result)                       # 先写状态/回执，再 ack
        except RetryableStepError as exc:
            api.requeue(task, delay=min(60, 2 ** task.attempt), reason=exc.code)
        except Exception as exc:
            api.fail(task, reason=type(exc).__name__)      # 不可重试：写终态，进人工队列
        finally:
            stop_heartbeat.set()
            hb.join(timeout=2)
            api.ack(task)                                  # 提交后再 ack；至少一次语义
    api.drain(deadline_s=30)                               # 退出前等待进行中的提交写完</code></pre><p>部署上，异步 worker 最需要对齐的是<strong>扩缩容信号</strong>。CPU 利用率对“等模型、等工具、等回调”的 Agent 来说经常只有 10%–20%，按 CPU 扩容会长期滞后；应优先看队列深度、在途 run 数、租约到期数或每条 worker 的并发占用，并设置上限与背压。队列不是无限缓冲：到达率长期高于处理能力时，排队时间会无限增长；应设最大队列长度、最大排队年龄与优先级，超限时对低优先级任务暂停入队或返回 429/503，对交互任务保留预留容量。批量任务与交互任务最好分队列、分池，避免一个十万级批处理把在线请求饿死。worker 的数量估算可用 Little 定律做起点：<code>并发槽位 ≈ 到达率 × 平均占用时间</code>，再乘以峰值系数与重试余量；实际用压测校正，详见<a href="/agent/06-production/01-service-architecture.html">容量与延迟预算</a>里的算例。对需要人工审批或外部回调的步骤，应把状态转入等待并释放 worker，而不是让 worker 挂着睡觉。</p><h2 id="长驻-worker-与会话亲和-有状态-agent-的部署" tabindex="-1">长驻 Worker 与会话亲和：有状态 Agent 的部署 <a class="header-anchor" href="#长驻-worker-与会话亲和-有状态-agent-的部署" aria-label="Permalink to &quot;长驻 Worker 与会话亲和：有状态 Agent 的部署&quot;">​</a></h2><p>浏览器自动化、桌面控制、IDE 助手、需要持续终端的排障 Agent，都带有“状态长在本地”的特征：打开的标签页、登录态、临时文件、终端进程、内存里的中间结果。把这些状态搬进无状态任务并不总是值得，更自然的形态是<strong>长驻会话 Worker</strong>：每个会话绑定一个工作进程或沙箱实例，Worker 进程内维持会话状态，请求通过会话 ID 路由到同一实例。它的好处是延迟低、语义简单、可复用已登录页面与本地缓存；代价也明显：有状态实例难以随意扩缩、滚动发布需迁移或重建会话、空闲也会占资源。</p><p>部署长驻 Worker 要解决四个问题。<strong>路由</strong>：接入层按 <code>session_id</code> 做一致性哈希或查会话注册表，把请求送到持有该会话的实例；实例迁移后，旧路由必须失效，新实例从检查点或持久化会话恢复。<strong>生命周期</strong>：为会话设空闲超时、最大存活时间与心跳；实例失联时，会话被标记为不可用并可重建，而不是让客户端一直连到死连接。<strong>发布</strong>：滚动更新时先摘流、拒绝新会话，把现有会话排空或迁移；无法迁移的会话要明确重建成本，并预留旧版本并行时间。<strong>资源与隔离</strong>：每个会话实例有 CPU、内存、磁盘与出站网络限额；多租户共用池时，按租户配额与优先级调度，敏感任务优先使用独立池或专用沙箱，避免一个会话的浏览器把整个节点拖垮。</p><p>长驻 Worker 的扩缩容更像“容量预置”而不是“弹性伸缩”：活跃会话数的峰值决定池大小，冷启动或预热时长决定提前量。如果会话创建要 10–30 秒，突发流量下临时扩容来不及，只能预留热池或让新会话排队。成本上要单独核算空闲会话：一个 20 分钟无操作的浏览器会话如果仍占 1 核 2 GB，乘以并发会话数就是实打实的账单；常见做法是空闲回收、快照恢复、或把不依赖浏览器的子任务交给无状态 Worker。选型时别把“长驻”当成默认：如果任务只需要一次 HTTP 抓取或一段代码执行，用无状态 worker 或沙箱池更便宜、更容易扩；只有确实需要连续会话状态时，才值得承担有状态部署的复杂度。浏览器自动化的具体工具与环境边界可参考<a href="/agent/04-tools-environment/04-browser-computer-use.html">浏览器与 Computer Use</a>。</p><div class="table-wrap"><table class="data"><caption>表 2：有状态会话的三种承载方式与适用条件（架构示意，不是产品对比）</caption><thead><tr><th>承载方式</th><th>状态与路由</th><th>扩缩与发布</th><th>成本特征</th><th>适用条件</th></tr></thead><tbody><tr><td>粘性路由到普通服务实例</td><td>会话状态在进程内；按 session_id 哈希</td><td>滚动发布即丢会话；依赖重建或检查点</td><td>利用率较高，但发布与故障恢复体验差</td><td>会话短、可重建、非关键本地状态</td></tr><tr><td>会话注册表 + 独立 Worker 池</td><td>注册表记录 session → worker；Worker 持状态</td><td>可摘流、排空、迁移；需要会话恢复逻辑</td><td>池容量预置，空闲可控；运维复杂度中等</td><td>浏览器自动化、IDE 会话、分钟级长任务</td></tr><tr><td>每会话独立沙箱 / 实例</td><td>沙箱 ID 即会话；路由按会话绑定</td><td>创建慢、扩缩受限；适合快照恢复与强隔离</td><td>单价高、隔离强、可回收；适合高敏任务</td><td>不可信代码、跨租户强隔离、合规要求高的会话</td></tr></tbody></table></div><h2 id="可运行-demo-同一批运行在四种部署形态下的结果" tabindex="-1">可运行 Demo：同一批运行在四种部署形态下的结果 <a class="header-anchor" href="#可运行-demo-同一批运行在四种部署形态下的结果" aria-label="Permalink to &quot;可运行 Demo：同一批运行在四种部署形态下的结果&quot;">​</a></h2><p>下面这个 Demo 用离散事件仿真对比四种形态，输入完全相同：600 次运行在约 30 分钟内到达，平均间隔 3 秒；单次运行时长服从三段分布——70% 在 4–14 秒、24% 在 18–40 秒、6% 在 70–150 秒，均值约 19.9 秒。<strong>这些参数是构造出来的，用来演示长尾如何改变结论，不是任何真实业务的流量数据。</strong> 成本按模型执行时长线性计费，费率设为 0.02 CU/s（CU 为自定义成本单位），只用于相对比较；同步形态中，超时失败后 40% 的客户端会重试一次，重试同样消耗时长与成本。同步形态有 8 个并发槽位，超时分别为 30 秒与 120 秒；异步队列有 8 个 worker；长驻会话有 12 个 worker。仿真只保留到达、排队、执行与超时，不模拟工具失败、worker 崩溃、冷启动与网络波动。</p><p>运行方式：保存为 <code>deploy_sim.py</code>，执行 <code>python deploy_sim.py</code>（Python 3.10+ 标准库）。</p><pre><code>&quot;&quot;&quot;部署形态对照 Demo：同一批到达与时长分布，跑同步超时、异步队列与长驻会话 Worker。

纯标准库、构造参数；成本用“成本单位 CU”表示相对量，不代表任何供应商价格。
运行：python deploy_sim.py
&quot;&quot;&quot;
from __future__ import annotations

import heapq
import random
import statistics
from collections import deque

SEED = 20261224
N_RUNS = 600
MEAN_INTERVAL_S = 3.0
RATE_CU_PER_S = 0.02          # 模型执行成本率（构造值）
RETRY_PROB = 0.40             # 同步超时后客户端重试一次的概率
MIX = ((0.70, 4.0, 14.0), (0.24, 18.0, 40.0), (0.06, 70.0, 150.0))


def make_workload() -&gt; tuple[list[float], list[float]]:
    rng = random.Random(SEED)
    arrivals, durations = [], []
    t = 0.0
    for _ in range(N_RUNS):
        t += rng.expovariate(1.0 / MEAN_INTERVAL_S)
        arrivals.append(t)
        u = rng.random()
        acc = 0.0
        for prob, lo, hi in MIX:
            acc += prob
            if u &lt;= acc:
                durations.append(round(rng.uniform(lo, hi), 1))
                break
    return arrivals, durations


def p95(values: list[float]) -&gt; float:
    ordered = sorted(values)
    return ordered[max(0, int(round(0.95 * (len(ordered) - 1))))]


def simulate_sync(arrivals: list[float], durations: list[float], workers: int, timeout: float) -&gt; dict:
    &quot;&quot;&quot;同步流式入口：占住槽位直到完成或被网关超时切断；超时后 40% 客户端重试一次。&quot;&quot;&quot;
    rng = random.Random(SEED + int(timeout))
    events: list[tuple[float, int, str, tuple]] = []
    seq = 0
    for i, t in enumerate(arrivals):
        heapq.heappush(events, (t, seq, &quot;arrive&quot;, (i, 0, t, durations[i])))
        seq += 1
    queue: deque = deque()
    free = workers
    busy = 0.0
    cost = 0.0
    outcomes: dict[int, str] = {}
    spent: dict[int, float] = {}
    e2e: list[float] = []
    waits: list[float] = []
    finish = 0.0

    def dispatch(now: float) -&gt; None:
        nonlocal free, seq, busy, cost, finish
        while free &gt; 0 and queue:
            run_id, attempt, first_arrival, dur, queued_at = queue.popleft()
            start = now
            waited = start - queued_at
            if attempt == 0:
                waits.append(waited)
            run = min(dur, timeout)
            busy += run
            cost += RATE_CU_PER_S * run
            spent[run_id] = spent.get(run_id, 0.0) + RATE_CU_PER_S * run
            finish = max(finish, start + run)
            free -= 1
            seq += 1
            heapq.heappush(events, (start + run, seq, &quot;done&quot;, (run_id, attempt, first_arrival, dur, start)))

    while events:
        now = events[0][0]
        # 先处理同一时刻的所有到达与完成，再统一派发
        while events and events[0][0] == now:
            _, _, kind, payload = heapq.heappop(events)
            if kind == &quot;arrive&quot;:
                run_id, attempt, first_arrival, dur = payload
                queue.append((run_id, attempt, first_arrival, dur, now))
            else:
                run_id, attempt, first_arrival, dur, start = payload
                free += 1
                if dur &lt;= timeout:
                    outcomes[run_id] = &quot;ok&quot;
                    e2e.append(now - first_arrival)
                elif attempt == 0 and rng.random() &lt; RETRY_PROB:
                    queue.append((run_id, 1, first_arrival, dur, now))
                else:
                    outcomes[run_id] = &quot;timeout&quot;
                    e2e.append(now - first_arrival)
        dispatch(now)

    n_ok = sum(1 for v in outcomes.values() if v == &quot;ok&quot;)
    wasted = sum(c for rid, c in spent.items() if outcomes.get(rid) != &quot;ok&quot;)
    makespan = max(finish, arrivals[-1])
    return {
        &quot;completed&quot;: n_ok / N_RUNS, &quot;failed&quot;: 1 - n_ok / N_RUNS,
        &quot;p95_wait&quot;: p95(waits), &quot;p95_e2e&quot;: p95(e2e),
        &quot;cost&quot;: cost, &quot;cost_per_ok&quot;: cost / max(1, n_ok), &quot;wasted&quot;: wasted,
        &quot;util&quot;: busy / (workers * makespan),
    }


def simulate_queue(arrivals: list[float], durations: list[float], workers: int) -&gt; dict:
    &quot;&quot;&quot;异步队列或长驻 Worker：202 立即返回，worker 按 FIFO 领取，无网关切断。&quot;&quot;&quot;
    free_at = [0.0] * workers
    heapq.heapify(free_at)
    waits: list[float] = []
    e2e: list[float] = []
    busy = 0.0
    finish = 0.0
    for t, dur in zip(arrivals, durations):
        free = heapq.heappop(free_at)
        start = max(t, free)
        waits.append(start - t)
        e2e.append(start - t + dur)
        busy += dur
        finish = max(finish, start + dur)
        heapq.heappush(free_at, start + dur)
    cost = sum(durations) * RATE_CU_PER_S
    makespan = max(finish, arrivals[-1])
    return {
        &quot;completed&quot;: 1.0, &quot;failed&quot;: 0.0,
        &quot;p95_wait&quot;: p95(waits), &quot;p95_e2e&quot;: p95(e2e),
        &quot;cost&quot;: cost, &quot;cost_per_ok&quot;: cost / N_RUNS, &quot;wasted&quot;: 0.0,
        &quot;util&quot;: busy / (workers * makespan),
    }


def main() -&gt; None:
    arrivals, durations = make_workload()
    span = arrivals[-1] - arrivals[0]
    short = sum(1 for d in durations if d &lt;= 14)
    mid = sum(1 for d in durations if 14 &lt; d &lt;= 40)
    long_ = sum(1 for d in durations if d &gt; 40)
    mean_d = statistics.mean(durations)
    print(&quot;== 同一工作负载（构造参数，非真实流量）==&quot;)
    print(f&quot;runs={N_RUNS}  到达跨度={span:.0f}s  平均时长={mean_d:.1f}s  时长构成: &lt;=14s {short} / 14-40s {mid} / &gt;40s {long_}&quot;)
    print(f&quot;平均到达间隔={MEAN_INTERVAL_S}s  成本率={RATE_CU_PER_S} CU/s  同步超时重试概率={RETRY_PROB:.0%}\\n&quot;)
    rows = [
        (&quot;sync_30s&quot;, &quot;8 槽位 / 30s 超时&quot;, simulate_sync(arrivals, durations, 8, 30.0)),
        (&quot;sync_120s&quot;, &quot;8 槽位 / 120s 超时&quot;, simulate_sync(arrivals, durations, 8, 120.0)),
        (&quot;async_queue&quot;, &quot;8 worker / 无切断&quot;, simulate_queue(arrivals, durations, 8)),
        (&quot;session_12w&quot;, &quot;12 长驻会话 worker&quot;, simulate_queue(arrivals, durations, 12)),
    ]
    print(f&quot;{&#39;模式&#39;:&lt;14}{&#39;配置&#39;:&lt;20}{&#39;完成&#39;:&gt;7}{&#39;失败&#39;:&gt;7}{&#39;等待p95&#39;:&gt;8}{&#39;端到端p95&#39;:&gt;9}{&#39;总成本CU&#39;:&gt;9}{&#39;浪费CU&#39;:&gt;8}{&#39;每完成CU&#39;:&gt;9}{&#39;利用率&#39;:&gt;7}&quot;)
    print(&quot;-&quot; * 104)
    for name, cfg, r in rows:
        print(f&quot;{name:&lt;14}{cfg:&lt;20}{r[&#39;completed&#39;]:&gt;7.1%}{r[&#39;failed&#39;]:&gt;7.1%}{r[&#39;p95_wait&#39;]:&gt;7.1f}s{r[&#39;p95_e2e&#39;]:&gt;8.1f}s&quot;
              f&quot;{r[&#39;cost&#39;]:&gt;9.1f}{r[&#39;wasted&#39;]:&gt;8.1f}{r[&#39;cost_per_ok&#39;]:&gt;9.2f}{r[&#39;util&#39;]:&gt;7.0%}&quot;)
    print(&quot;\\n读法：同步 30s 把 &gt;30s 的运行整段切断并可能重付一次；同步 120s 完成率回升但用户要等更长；&quot;)
    print(&quot;      异步队列把等待移到后端、完成率 100%，代价是队列等待与需要可恢复状态；&quot;)
    print(&quot;      长驻会话 worker 等待最短，但按会话固定占用、利用率低，适合有状态交互。&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p>实际运行输出如下（随机种子固定，结果可复现）：</p><pre><code>== 同一工作负载（构造参数，非真实流量）==
runs=600  到达跨度=1819s  平均时长=19.9s  时长构成: &lt;=14s 425 / 14-40s 141 / &gt;40s 34
平均到达间隔=3.0s  成本率=0.02 CU/s  同步超时重试概率=40%

模式            配置                       完成     失败   等待p95   端到端p95    总成本CU    浪费CU    每完成CU    利用率
--------------------------------------------------------------------------------------------------------
sync_30s      8 槽位 / 30s 超时         83.2%  16.8%    5.9s    60.0s    197.8    85.8     0.40    67%
sync_120s     8 槽位 / 120s 超时        97.3%   2.7%   51.0s    92.4s    245.3    50.4     0.42    80%
async_queue   8 worker / 无切断       100.0%   0.0%   42.3s    89.0s    238.3     0.0     0.40    78%
session_12w   12 长驻会话 worker       100.0%   0.0%    0.0s    84.7s    238.3     0.0     0.40    52%

读法：同步 30s 把 &gt;30s 的运行整段切断并可能重付一次；同步 120s 完成率回升但用户要等更长；
      异步队列把等待移到后端、完成率 100%，代价是队列等待与需要可恢复状态；
      长驻会话 worker 等待最短，但按会话固定占用、利用率低，适合有状态交互。</code></pre><p>逐行读这张表。<strong><code>sync_30s</code> 完成率只有 83.2%</strong>：约六分之一的运行被网关超时切断，其中 40% 又重试了一次，白白多付一份成本；它的“每完成成本”约 0.40 CU 看着不高，是因为它<strong>放弃了 16.8% 的工作</strong>，失败浪费约 85.8 CU，而且用户看到的是超时。这正是同步入口的陷阱：总成本最低不代表更划算，失败的业务损失与重试放大不在这一列里。<strong><code>sync_120s</code> 把完成率拉到 97.3%</strong>，但长任务占住槽位，p95 排队等待升到 51.0 秒、端到端 p95 到 92.4 秒，用户要在浏览器前等一分半；同时超时重试仍浪费约 50.4 CU。<strong><code>async_queue</code> 用 8 个 worker 拿到 100% 完成</strong>，总成本 238.3 CU、没有因超时浪费，但等待被挪到了队列：p95 排队 42.3 秒，端到端 p95 89.0 秒；这些等待用户看不见，却真实存在，必须靠状态查询、进度推送与排队上限管理。<strong><code>session_12w</code> 把等待压到 0</strong>，代价是 12 个长驻 worker 的利用率只有 52%，为“随时可用”支付了约一半的空闲容量。四种形态没有绝对赢家：同步买的是即时反馈，异步买的是完成率与可恢复，长驻 Worker 买的是会话状态与低等待，账单里各有各的代价。</p><p>模型边界也要说明：<code>sync_120s</code> 的失败率较低只是一个构造结果，换一组长尾比例就会不同；队列等待对 worker 数与到达率极度敏感，8 个 worker 的利用率约 78%，已在排队恶化的边缘，再加 10% 流量等待就会明显变长；长驻 Worker 的 12 个并发是假设值，真实成本还要加空闲会话、内存与沙箱。Demo 没有模拟 worker 崩溃重试，也没有模拟同步调用被取消后服务端是否真正停止计费——这些都会让同步形态的浪费与异步形态的恢复成本更高，而不是更低。</p><h2 id="失效反例-异步化之后-队列反而越排越长" tabindex="-1">失效反例：异步化之后，队列反而越排越长 <a class="header-anchor" href="#失效反例-异步化之后-队列反而越排越长" aria-label="Permalink to &quot;失效反例：异步化之后，队列反而越排越长&quot;">​</a></h2><p><strong>现象</strong>：一个工单处理 Agent 从同步接口迁到“API + 队列 + worker”后，上线首周表现正常；第二周市场活动带来约 2 倍流量，团队发现 p95 排队时间从 8 秒涨到 6 分钟，大量任务在排队阶段就超过了用户耐心，投诉增加。值班工程师查看监控：CPU 利用率只有 18%，HPA（Horizontal Pod Autoscaler）始终没有扩容，8 个 worker 副本一动不动；队列深度却持续上涨，直到次日凌晨才慢慢消化。更糟的是，周三晚上做了一次常规发布，滚动更新期间约 12% 的在途任务出现重复执行或超时。</p><p><strong>根因</strong>有三条。第一，<strong>扩缩指标选错了</strong>：worker 大部分时间在等模型流式响应与工具返回，CPU 自然低；按 CPU 阈值扩容，等于永远不扩。第二，<strong>并发与配额没有建模</strong>：一个 worker 进程同时能持有多少条模型请求、供应商的 RPM/TPM 限额是多少，团队没有算过；流量翻倍后，先撞到的是队列与上游模型配额，而不是 CPU。第三，<strong>优雅退出没做</strong>：滚动发布时进程收到 <code>SIGTERM</code> 立刻退出，正在执行的 step 既没有写回结果也没有释放租约；租约到期后任务被其他 worker 重领，没有幂等键的步骤就执行了两遍。发布与扩缩两个环节叠加，才把一次普通活动变成了事故。</p><p><strong>验证</strong>：把同一时段的四个指标画在一张图上——队列深度、在途 run 数、worker CPU、租约过期数。可以看到流量上升后队列深度单调上涨，而 CPU 保持在 15%–20%，副本数不变，说明扩缩信号与瓶颈不匹配；对副本数做一次手工翻倍，队列深度立即回落，确认不是模型供应商限流而是 worker 容量不足。再在测试环境重放滚动发布：观察 <code>SIGTERM</code> 后 1 秒内进程退出、日志里出现“任务已领取但未提交”，随后租约过期计数上升与重复调用记录，复现了 12% 的重复执行。修复后用同样测试确认：发布期间没有任务丢失或重复，队列的等待在容量翻倍后可预测地下降。</p><p><strong>对策</strong>：第一，改用<strong>队列深度、在途任务数、租约到期数</strong>等外部指标扩缩，可借助支持事件驱动扩缩的工具（如 Kubernetes 的 external metrics 或 KEDA 这类事件驱动自动扩缩项目，具体 API 以官方文档为准），并给扩缩设上下限与稳定窗口，避免抖动。第二，为每个 worker 设置并发上限与上游配额预算，按 <code>worker 数 × 并发 × 平均耗时</code> 估算吞吐；到达率持续高于处理能力时，用队列长度上限与背压保护，而不是让等待无限增长。第三，实现<strong>优雅退出</strong>：<code>SIGTERM</code> 后停止领取、完成或安全回滚当前 step、提交状态后再 ack，平台宽限期大于最坏 step 耗时；写操作加幂等键，任务领取与提交都用条件更新。第四，把发布、扩缩与流量翻倍场景纳入压测与故障演练，监控同时看业务指标（p95 完成时间、失败率）与系统指标（队列深度、租约过期、重试次数）；只盯 CPU，异步队列会“看起来健康地”越排越长。第五，交互与批量分队列、分池，给交互任务留预留容量；必要时把小时级任务迁到独立批处理池，避免与在线流量抢同一批 worker。</p><div class="callout warn"><div class="callout-title">三个部署形态上的常见误判</div><ul><li><strong>“平均 12 秒，所以 30 秒超时够用”</strong>：让入口失败的是长尾，不是平均值；先画出时长分布与 p95/p99，再决定入口形态。</li><li><strong>“异步了就不怕慢”</strong>：队列只是把等待挪后，不会增加处理能力；没有扩缩信号、并发上限与背压，队列会从缓冲变成停车场。</li><li><strong>“worker 无状态，随时可杀”</strong>：只有把状态、检查点与幂等写进存储，worker 才真正可替换；否则滚动发布就是随机重复执行。</li></ul></div><h2 id="选型与容量-一张决策表与检查清单" tabindex="-1">选型与容量：一张决策表与检查清单 <a class="header-anchor" href="#选型与容量-一张决策表与检查清单" aria-label="Permalink to &quot;选型与容量：一张决策表与检查清单&quot;">​</a></h2><p>把前面的讨论收敛成一张决策表。表中“默认选择”不是硬规则，而是从最小复杂度出发的建议；当业务对等待、完成率或会话状态有明确要求时，再增加相应复杂度。</p><div class="table-wrap"><table class="data"><caption>表 3：按任务特征选择部署形态（默认建议，需结合团队运维能力与成本）</caption><thead><tr><th>任务特征</th><th>默认形态</th><th>关键配套</th><th>验收指标</th></tr></thead><tbody><tr><td>单轮问答、检索、短摘要，用户等待，可取消</td><td>同步 SSE</td><td>服务端截止时间、取消传播、心跳、各层超时对齐</td><td>首 token p50/p95、完成率、取消后资源释放</td></tr><tr><td>分钟级多步任务、批量处理、需审批或回调</td><td>异步队列 + 无状态 worker</td><td>状态机与检查点、租约/心跳、幂等、队列深度扩缩、死信</td><td>排队 p95、端到端 p95、失败率、租约过期、重复执行</td></tr><tr><td>浏览器、IDE、终端或长连接连续会话</td><td>长驻会话 Worker</td><td>会话注册表/粘性路由、空闲回收、摘流发布、每会话限额</td><td>会话建立时间、活跃会话数、利用率、发布时会话丢失率</td></tr><tr><td>低频、短时、事件驱动</td><td>Serverless / 定时任务</td><td>函数时限、冷启动预算、外部状态、幂等</td><td>冷启动延迟、超时率、事件积压</td></tr><tr><td>不确定，或需要同时满足即时反馈与长任务</td><td>同步入口 + 异步执行（202 + 进度）</td><td>run 状态查询、事件流、断线重连、预算收口</td><td>入队成功率、查询延迟、长任务完成率</td></tr></tbody></table></div><p>容量估算可以先做一页纸的粗算：用到达率 <code>λ</code>、平均占用时长 <code>W</code>、峰值系数 <code>k</code> 估并发槽位 <code>L ≈ k × λ × W</code>；同步入口还要把超时与重试乘进去，否则会低估占用；长驻 Worker 按“同时活跃会话数 × 每会话资源”预留，并加上空闲回收后的余量。算出平均值只是起点，必须用包含长尾、重试与故障的压测验证 p95/p99、排队时间与单位成本；压测至少覆盖峰值的 1 倍、2–3 倍与一个依赖变慢的场景。上线后再用真实流量回看模型：队列深度是否稳定、p95 是否随流量线性恶化、失败是否集中在某类长任务、发布期间是否出现重复执行；一旦发现长尾集中在少数场景，优先做任务分流或异步化，而不是继续把全局超时往上调。</p><ol class="steps"><li><strong>量出时长分布</strong>：按任务类型统计 p50、p95、p99 与超时比例，标出长尾来源（模型、工具、人工等待、外部回调）。</li><li><strong>定入口形态</strong>：任务 p95 明显小于网关预算且用户等待，选同步流式；否则异步；需要本地会话或浏览器，选长驻 Worker。</li><li><strong>对齐四层超时</strong>：客户端、代理空闲、网关、服务端截止时间依次收紧，服务端主动收口并返回可判定状态；流式入口发心跳。</li><li><strong>把状态外置</strong>：run 状态、检查点、幂等键、审批与配额存事务存储；worker 被杀后可从最后检查点恢复。</li><li><strong>租约与心跳</strong>：租约大于单步最坏耗时并留余量；心跳失败即停止后续动作；任务按至少一次语义设计。</li><li><strong>幂等与副作用</strong>：写工具带稳定幂等键，先写意图再执行并记回执；超时或未知结果先对账，不盲目重试。</li><li><strong>优雅退出</strong>：\`SIGTERM\` 后停止领取、完成或回滚当前 step、提交后再 ack；平台宽限期覆盖最坏耗时。</li><li><strong>选对扩缩信号</strong>：队列深度、在途 run、租约、并发占用优先于 CPU；设上下限、稳定窗口与预留容量。</li><li><strong>背压与优先级</strong>：设最大队列长度、最大排队年龄；交互与批量分队列；超限时暂停低优先级或返回 429/503。</li><li><strong>有状态会话治理</strong>：会话注册表或粘性路由；空闲超时与最大存活；摘流发布与恢复路径；每会话资源限额与隔离。</li><li><strong>压测与观测</strong>：用含长尾、重试、滚动发布的压测验证；看排队 p95、端到端 p95、失败率、重复执行与单位成本。</li><li><strong>准备降级路径</strong>：模型不可用、队列积压或依赖变慢时，降级到短回答、异步排队、只读模式或人工接管，并保留 kill switch。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>以下资料用于说明同步流式、异步任务、优雅退出与事件驱动扩缩的一般做法；具体 API、字段、配额与超时默认值会变化，以官方文档与实测为准（截至 2026-12）。</p><ul><li><strong>A</strong> Kubernetes 官方文档：<em>Horizontal Pod Autoscaling</em>、<em>Liveness, Readiness, and Startup Probes</em>、<em>Pod Lifecycle（Termination / preStop / terminationGracePeriodSeconds）</em>（2026-12 查阅）：按指标扩缩、探针与优雅退出的平台语义；具体行为与版本差异以官方文档为准。</li><li><strong>A</strong> KEDA 官方文档（Kubernetes Event-driven Autoscaling，CNCF 项目）：事件驱动的扩缩触发器与扩缩上限；用于说明“按队列深度扩缩”的实现方式，不引用具体版本号或默认参数。</li><li><strong>A</strong> MDN Web Docs：<em>Server-sent events</em>（<code>text/event-stream</code>、事件流、重连与 <code>Last-Event-ID</code> 等，2026-12 查阅）：同步流式入口的协议基础与浏览器行为边界。</li><li><strong>A</strong> OpenAI API 文档与 Anthropic API 文档（2026-12 查阅）：后台/异步模式、流式输出、超时与限流的官方说明；长任务入口与重试预算的设计参考，具体字段与配额以官方文档为准。</li><li><strong>B</strong> AWS Builders&#39; Library，Marc Brooker，<em>Timeouts, retries, and backoff with jitter</em>：超时预算、重试放大与抖动退避的通用原则；本页的重试分类与退避讨论参考其思想，未复制默认值。</li><li><strong>C</strong> Martin Kleppmann，<em>Designing Data-Intensive Applications</em>（O&#39;Reilly，2017）：至少一次投递、幂等、租约与状态提交顺序的经典讨论；用于解释异步 worker 的语义边界。</li><li><strong>C</strong> Michael T. Nygard，<em>Release It!</em>（第 2 版，Pragmatic Bookshelf，2018）：超时、熔断、舱壁隔离与优雅降级的工程模式；用于组织结构化故障讨论。</li><li><strong>D</strong> 本页的 600 次运行、到达间隔、三段时长分布、0.02 CU/s 成本率、40% 重试概率、30/120 秒超时、8/12 个 worker 以及 Demo 输出均为构造参数与一次本机仿真结果；不代表任何真实业务、供应商价格或 SLA，也不构成对任何产品的性能承诺。</li></ul><p><strong>边界声明</strong>：本页比较的是部署形态的工程取舍，不存在对所有任务都最优的单一形态；同一系统内也常是混合形态（同步入口 + 异步执行 + 独立会话池）。实际选型需要结合任务时长分布、用户等待容忍度、人工审批比例、状态与合规要求、团队运维能力与预算做压测和评审。Demo 只模拟了理想排队与超时，未覆盖工具故障、模型限流、冷启动、网络分区、多租户公平性与成本上限；上线前应在预发环境用真实形态的依赖与故障注入重新验证，参见<a href="/agent/05-evaluation-safety/03-reliability-ci.html">可靠性测试与 CI</a>与<a href="/agent/06-production/03-versioning-release-rollback.html">发布、回滚与版本化</a>。</p>`,46)])])}const q=e(s,[["render",a]]);export{g as __pageData,q as default};
