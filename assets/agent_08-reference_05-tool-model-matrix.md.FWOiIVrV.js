import{_ as o,o as n,c as r,a6 as e}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"模型、框架与工具选型速查矩阵","description":"把模型能力档、Agent 编排框架与评测/可观测/沙箱/存储工具放进同一张按条件选型的矩阵：先过硬门槛再看能力与成本，辨别榜单与自测差异，附可复算的加权评分、敏感性、TCO 与胜率演示，以及“按榜单选最贵模型却更慢更贵”的失效反例。","frontmatter":{"title":"模型、框架与工具选型速查矩阵","description":"把模型能力档、Agent 编排框架与评测/可观测/沙箱/存储工具放进同一张按条件选型的矩阵：先过硬门槛再看能力与成本，辨别榜单与自测差异，附可复算的加权评分、敏感性、TCO 与胜率演示，以及“按榜单选最贵模型却更慢更贵”的失效反例。","outline":[2,3]},"headers":[],"relativePath":"agent/08-reference/05-tool-model-matrix.md","filePath":"agent/08-reference/05-tool-model-matrix.md","lastUpdated":1798101588000}'),d={name:"agent/08-reference/05-tool-model-matrix.md"};function s(a,t,i,u,l,g){return n(),r("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">Agent · 08 模式、术语与资源 · 选型速查矩阵</div><h1>模型、框架与工具选型速查矩阵</h1><p class="doc-lead"> 选型讨论最常见的形式是“现在哪个模型最强、哪个框架最火”，然后按榜单或名气做决定。上线三个月后才发现：贵的那档模型在自家任务上并没有更高成功率，工具调用参数却经常格式出错；框架把状态锁进了私有存储，想换可观测或做审批要绕三层；低代码平台演示很炫，但数据驻留与私有化要求过不了关。选型不是挑最强，而是在合规、权限、时延、团队能力与总成本这些约束下，找一组“够用且可退出”的组合。本页按“门槛 → 模型能力档 → 编排形态 → 支撑工具”的顺序给出速查矩阵，并配一个可运行的加权评分与敏感性 Demo：硬门槛先淘汰一个高分候选，再告诉你领先方案在什么权重下会翻转、什么运行量下三年 TCO 会反超。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-REF-05</span><span class="chip">维度：08 · 模式、术语与资源</span><span class="chip tone-brand">对象：Agent 技术选型 / 架构评审</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">选型前先立五条规矩</div><ul><li><strong>先过硬门槛，再比分数</strong>：数据驻留、权限与审计、已有身份体系、时延上限——任一不满足就出局；不要让“总分高”把上不了线的方案送进决赛。</li><li><strong>模型按能力档选，不按型号名与榜单选</strong>：用自家任务样本测成功率、工具参数正确率、p95 延迟与单位成本；型号、价格、上下文与配额会变，以官方文档和复测为准（截至 2026-12）。</li><li><strong>框架选“最小心智负担 + 可退出”</strong>：先看能否保留自己的状态与工具契约、能否接入标准追踪、换掉它要改多少代码；自研并不天然低级，低代码也不天然高级。</li><li><strong>总成本按三年算，不只看调用单价</strong>：构建人力、平台费、迁移与退出成本、评测与运维投入都要进表；运行量变化时结论可能反转。</li><li><strong>选型是一次有到期日的决定</strong>：写下假设、权重与复评触发条件（新模型、涨价、量级翻倍、合规变化），到期或触发就重跑矩阵，而不是一次定终身。</li></ul></div><h2 id="选型的顺序-门槛、任务、团队、成本、能力" tabindex="-1">选型的顺序：门槛、任务、团队、成本、能力 <a class="header-anchor" href="#选型的顺序-门槛、任务、团队、成本、能力" aria-label="Permalink to &quot;选型的顺序：门槛、任务、团队、成本、能力&quot;">​</a></h2><p>多数选型争论之所以低效，是因为把不同层次的问题混在一起谈：有人关心模型效果，有人担心供应商锁定，有人算价格，有人问等保与数据出境。有效的顺序是先做<strong>淘汰</strong>，再做<strong>比较</strong>。第一层是硬门槛：数据能否出境或必须私有化、是否需要等保/审计/双人审批、能否接入现有 SSO 与权限、峰值时延与可用性要求、是否需要本地沙箱与内网工具。这些条件不因模型强弱而改变，过不了就出局，不进入打分。第二层是任务形状：任务是短问答还是小时级长任务、是否需要长链工具调用、输出是否必须严格 JSON、是否多语言、上下文是长文档还是检索片段、是否需要图片/语音。第三层是团队与运维：团队是否已有某类技术栈、能否自运维沙箱/队列/向量库、7×24 值班能力、发布与回滚流程成熟度。第四层才是成本与能力细节：单位任务成本、p95 时延、配额与速率、评测表现。</p><p>还要明确<strong>你选的是三层不同的东西</strong>：模型（推理能力与接口形态）、编排与运行时（状态、循环、恢复、可观测）、支撑工具（检索、评测、追踪、沙箱、浏览器、存储、协议接入）。三者可以独立更换，但耦合方式决定了退出成本：模型通过适配层接入，换供应商改适配器与评测；编排保留自己的工具契约与状态模型，换框架只改图/调度；工具尽量选标准协议（MCP、OpenAI 兼容接口、OpenTelemetry）与可替换组件。选型表应把“如果换掉它，要改哪里”写成一列；没有退出路径的“最强方案”，往往是最贵的选择。</p><p>评审结束后，把结论写成一份可追溯的决策记录，而不是只留一句“大家讨论后选 A”。记录里至少包含硬门槛、候选、权重与假设、被淘汰理由与复评触发条件；下次有人问“为什么不用某某”，先看这份记录再决定要不要重跑矩阵。</p><pre><code># 选型决策记录（示例模板，随评审归档）
decision_id: ADR-AGT-2026-12
scene: 多租户客服工单 Agent（工具调用 + 人工审批 + 可恢复长任务）
hard_gates:
  - 数据驻留：业务数据境内存储；私有化部署可选
  - 权限：接入 SSO 与租户隔离；写操作审批必须在模型之外
  - 时延：交互路径 p95 &lt; 5 s；长任务异步返回 run_id
candidates:
  - A 自研循环 + 托管队列
  - B 图编排框架 + 自研状态
  - C 低代码平台（SaaS）
  - D 托管 Agent 运行时（云）
weights: {speed: 0.15, control: 0.20, resume: 0.20, compliance: 0.20, cost: 0.10, team_fit: 0.15}
assumptions:
  - 日运行量 2,000 次；三年约 219 万次
  - 构建与单次运行成本为评估期估算，需每季度按实际账单复核
excluded:
  - C：合规评分 2 &lt; 3，且数据驻留不满足硬门槛（不进入加权排名）
chosen: A
residual_risks: [自研工作量被低估, 队列扩缩需按队列深度配置]
revisit_when:
  - 模型换代、单价变化超过 20%，或自家黄金集上出现更优档位
  - 日运行量翻倍或减半（TCO 盈亏平衡点约 120 万次/三年）
  - 合规、驻留或审计要求变化
  - 托管平台支持标准 trace 导出与状态迁移</code></pre><h2 id="模型选型矩阵-按能力档与任务形状" tabindex="-1">模型选型矩阵：按能力档与任务形状 <a class="header-anchor" href="#模型选型矩阵-按能力档与任务形状" aria-label="Permalink to &quot;模型选型矩阵：按能力档与任务形状&quot;">​</a></h2><p>这里不点名任何具体模型，因为型号、版本、价格、上下文长度、速率限制与多模态能力变化极快；用<strong>能力档</strong>做抽象更稳定，也便于把“为什么选它”写进评审记录。常见五档：<strong>推理增强型</strong>适合多步规划、长链工具调用、复杂代码/数学与高难判断，代价是单价与延迟通常更高；<strong>通用均衡型</strong>适合大多数问答、抽取、摘要与中等长度工具循环，是多数场景的起点；<strong>轻量高吞吐型</strong>适合分类、改写、路由、简单抽取、批量处理，单位成本低、延迟小，但复杂推理与长链稳定性弱；<strong>开源权重可自托管型</strong>适合私有化、数据不出域、深度定制与高吞吐批处理，代价是部署、微调、评测与运维都由自己承担，实际能力与硬件成本要自测；<strong>专用小模型</strong>（embedding/rerank、安全分类、OCR、语音转写等）通常不该由通用大模型兼任，它们更便宜、更可控，且能独立扩缩。</p><p>评测方式比档位名称更重要。公开榜单（尤其是通用知识与竞赛题）只能帮你排除明显不合适的候选，不能替你决定；至少用三样东西验证：<strong>自家黄金集上的任务成功率</strong>（含工具调用是否正确、参数是否合法、是否越权）、<strong>p95 延迟与超时率</strong>（不是平均延迟）、<strong>单位任务成本与配额</strong>（输入/输出/缓存/重试分别算）。此外要检四项“工程能力”：工具调用与结构化输出的稳定性（并行调用、参数类型、截断恢复）、长上下文是否真的比检索更好（长上下文常更贵且更易分心）、速率与并发上限能否覆盖峰值、数据处理条款与保留配置（是否用于训练、日志保留、区域）。最后为模型层设<strong>路由与降级</strong>：简单任务走轻量档，复杂任务走推理档；主供应商失败时按预计质量与成本降级，并在 trace 中标注实际使用的模型与原因，避免“静默降智”。</p><div class="table-wrap"><table class="data"><caption>表 1：模型能力档与任务形状对照（能力档为抽象分类，不对应任何具体型号；价格、上下文与配额以官方文档与复测为准，截至 2026-12）</caption><thead><tr><th>能力档</th><th>典型适合</th><th>先决条件</th><th>不建议用于</th><th>选型时要验证</th></tr></thead><tbody><tr><td>推理增强型</td><td>多步规划、长链工具调用、复杂代码/数学、高难判别、长任务恢复</td><td>高价值任务；可接受更高单价与延迟；有评测集证明收益</td><td>分类、短抽取、路由、高频简单问答（性价比差）</td><td>在自家任务上相对均衡档的成功率增量是否值得成本；工具链稳定性；p95 延迟</td></tr><tr><td>通用均衡型</td><td>客服/知识问答、摘要、常规工具循环、内容生成与审校</td><td>多数团队默认起点；需要基本评测与限额</td><td>极端长链高难任务；对私有化有硬要求的场景</td><td>任务成功率、结构化输出稳定性、单位成本、限流阈值</td></tr><tr><td>轻量高吞吐型</td><td>意图分类、路由、改写、字段抽取、批量标签、简单 RAG 回答</td><td>任务边界清晰、输出格式简单；有回归集防质量回退</td><td>开放规划、复杂工具编排、长文推理</td><td>与均衡档的差距是否在可接受范围；批处理吞吐；错分后的兜底</td></tr><tr><td>开源权重自托管型</td><td>私有化/数据不出域、深度定制、固定任务高吞吐、合规隔离</td><td>GPU 与推理运维能力；模型评测、量化与升级流程</td><td>团队没有推理运维与评测能力；任务频繁变化且要求最强推理</td><td>同等硬件下的有效吞吐与 p95；量化后质量；总拥有成本；安全补丁与版本维护</td></tr><tr><td>专用小模型</td><td>embedding/rerank、安全与注入分类、OCR、语音、NLP 预处理</td><td>独立服务与版本管理；与主模型解耦的评测</td><td>让通用大模型兼任所有预处理（贵、慢、不可控）</td><td>召回/精确率、领域适配、多语言、批量成本与延迟、隐私与区域</td></tr></tbody></table></div><h2 id="编排框架-自研、图编排、托管运行时与低代码" tabindex="-1">编排框架：自研、图编排、托管运行时与低代码 <a class="header-anchor" href="#编排框架-自研、图编排、托管运行时与低代码" aria-label="Permalink to &quot;编排框架：自研、图编排、托管运行时与低代码&quot;">​</a></h2><p>编排层决定“循环、状态、恢复、审批、可观测”怎么写。四类形态各有适合的阶段：<strong>自研循环</strong>用几百行代码把工具注册、消息、检查点与错误回填掌握在自己手里，适合任务简单、团队想完全控制、需要深度定制执行路径的场景；代价是工作流复杂后要自己补并发、恢复、可视化与守卫。<strong>图/状态机编排框架</strong>把节点、边、状态与分支显式化，适合多步骤、多分支、需要人机审批与检查点的流程，也便于把图可视化给业务看；代价是框架抽象与版本升级、调试复杂度，以及状态可能被框架的 checkpoint 格式绑定。<strong>托管 Agent 运行时/云服务</strong>提供会话、工具、记忆、追踪与扩缩的一体化能力，适合快速上线且已在对应云上的团队；要重点审查数据条款、配额、可迁移性与工具协议支持。<strong>低代码/工作流平台</strong>适合运营或业务团队自己编排审批、通知、简单 RAG 与表单流程，交付快；但不适合把复杂代码执行、精细权限与高并发状态机塞进去，容易出现“拖拽两小时、排障两周”。</p><p>选择时看五个问题：<strong>状态存在哪、格式公开吗？</strong> 换掉框架后历史会话与检查点能否迁移或回放；<strong>工具契约是否独立？</strong> 工具 schema、校验与权限应在你自己的注册表里，框架只负责调用；<strong>可观测是否标准？</strong> 是否输出 OpenTelemetry 风格的 span，还是只能用自己的控制台；<strong>失败恢复是否一等公民？</strong> 节点重试、幂等、审批挂起与恢复是否开箱可用，还是要自己拼；<strong>退出成本多大？</strong> 把“迁移到另一个编排层要改多少文件、多少天”写进评审。一个务实做法是先做 3 天 spike：用同一组 10–20 条任务，分别用最小自研骨架与候选框架实现，比较代码量、调试体验、trace 完整度、恢复能力与升级风险，再决定是否引入框架依赖。框架是加速器，不是能力来源；你的差异化在工具、评测与领域逻辑，不在图编辑器。</p><div class="table-wrap"><table class="data"><caption>表 2：四类编排形态的适用与代价（文中框架/项目仅作类别示例，非推荐或排名；版本、能力与许可以其官方仓库和文档为准）</caption><thead><tr><th>编排形态</th><th>代表类别 / 示例</th><th>适合</th><th>主要代价与锁定点</th><th>何时不要用</th><th>退出策略</th></tr></thead><tbody><tr><td>自研循环</td><td>最小 Agent 骨架、自建工具注册表与状态机</td><td>任务清晰、团队强工程、需深度控制或特殊执行环境</td><td>复杂流程的可视化、并发、恢复与守卫要自建；人员流动风险</td><td>流程分支多、审批多、需要业务可视化编辑</td><td>本就拥有契约与状态，可逐步替换组件；注意文档化与测试</td></tr><tr><td>图 / 状态机框架</td><td>LangGraph 等图编排或状态机类框架</td><td>多步骤、多分支、审批挂起、可恢复长流程；需要可视化与检查点</td><td>框架抽象与版本升级；checkpoint 格式绑定；调试链路变长</td><td>单轮问答、纯批处理、团队无力跟进框架升级</td><td>工具与策略保留在自有层；节点尽量薄；定期导出/回放检查点</td></tr><tr><td>托管 Agent 运行时</td><td>云厂商 Agent 服务、托管工作流平台</td><td>已在对应云、要快速上线、需要内置会话/追踪/扩缩</td><td>数据条款与区域、配额与单价、协议/迁移锁定、功能边界</td><td>强私有化、跨云、需要自定义沙箱或深层执行控制</td><td>保持工具协议与提示词可导出；核心状态与产物定期备份；保留自研适配层</td></tr><tr><td>低代码 / 工作流平台</td><td>Dify、n8n 等可视化编排与工作流平台</td><td>运营/业务主导的审批、通知、简单 RAG、表单与内部工具</td><td>复杂权限与代码执行受限；性能与排障黑盒；超出模板后维护困难</td><td>核心交易、高并发状态机、强隔离代码执行、精细多租户</td><td>把关键工具与数据留在自有服务；只把平台当入口/编排层，保留 API 出口</td></tr></tbody></table></div><h2 id="支撑工具-评测、可观测、沙箱、浏览器与存储" tabindex="-1">支撑工具：评测、可观测、沙箱、浏览器与存储 <a class="header-anchor" href="#支撑工具-评测、可观测、沙箱、浏览器与存储" aria-label="Permalink to &quot;支撑工具：评测、可观测、沙箱、浏览器与存储&quot;">​</a></h2><p>Agent 的选型清单里最容易漏的是“支撑面”。模型和框架只决定“怎么写”，支撑工具决定“怎么知道它对不对、挂了能不能查、危险动作能不能拦住”。<strong>评测与回归</strong>：最小可用是一套自研 harness（JSONL 用例、断言或裁判、通过率与门禁），规模化后引入评测平台（如 promptfoo、DeepEval、Ragas 等，示例非排名）做多版本对比、数据集管理与 CI 集成；选型看能否跑确定性断言、能否接自定义裁判、能否版本化数据集与提示词、是否绑定特定云。<strong>可观测与追踪</strong>：优先选支持 OpenTelemetry 与 GenAI 语义约定（该约定仍在演进，具体字段以官方仓库为准）的方案，至少能按 run/step/tool/model 维度看延迟、token、错误、重试与成本；示例项目包括 Langfuse、Arize Phoenix、LangSmith 等；注意数据出域与采样、保留期、PII 脱敏，不要把 trace 平台变成新的泄露源。<strong>沙箱与浏览器</strong>：代码执行、浏览器自动化与不可信内容处理需要隔离环境——容器、microVM（如 Firecracker 类）、用户态内核（如 gVisor 类）或托管沙箱（如 E2B 类）各有隔离强度与冷启动代价；浏览器自动化常用 Playwright 等驱动，配合受控的会话存储与网络出口；选型看隔离边界、冷启动、资源限制、出站代理、持久化与价格。<strong>检索与存储</strong>：向量库（如 pgvector、Qdrant、Milvus 等）在数据量小、已有 Postgres 时未必需要独立服务；关键是按租户过滤、可重建、可删除、备份与恢复；对象存储放大文件与快照；队列/持久执行（如 Temporal 或云队列）负责可靠调度。<strong>协议与集成</strong>：工具尽量走 MCP 或标准 HTTP/OpenAPI，避免每接一个系统就写一套私有胶水；MCP 的安全边界（工具授权、提示注入、审计）需另行设计，见 <a href="/agent/04-tools-environment/08-mcp-security.html">MCP 安全与权限</a>。</p><div class="table-wrap"><table class="data"><caption>表 3：支撑工具类别、选型要点与常见坑（项目名仅作类别示例，非推荐或排名；以官方文档与许可为准）</caption><thead><tr><th>类别</th><th>解决什么</th><th>选型先看</th><th>常见坑</th><th>示例项目 / 标准</th></tr></thead><tbody><tr><td>评测与回归</td><td>黄金集、断言/裁判、版本对比、CI 门禁</td><td>确定性断言能力；数据集版本化；自定义指标；CI 集成；可否自托管</td><td>只做离线平均分；裁判偏差与漂移；测试集泄漏；无法复现运行</td><td>自研 harness；promptfoo、DeepEval、Ragas 等</td></tr><tr><td>可观测与追踪</td><td>run/step/tool/model 的 trace、延迟、token、成本与错误归因</td><td>OpenTelemetry 兼容；字段可扩展；采样与保留；脱敏；自托管与区域</td><td>记录完整原文与 PII；成本无法归因到租户/版本；只看平均延迟</td><td>OpenTelemetry GenAI 语义约定；Langfuse、Arize Phoenix、LangSmith 等</td></tr><tr><td>沙箱与浏览器</td><td>隔离执行代码、操作浏览器、限制网络与资源</td><td>隔离强度；冷启动；CPU/内存/时长/磁盘限额；出站代理；会话恢复</td><td>用进程内 exec 当沙箱；共享浏览器配置与 Cookie；无出站限制</td><td>Firecracker、gVisor、E2B 类；Playwright 等</td></tr><tr><td>检索与存储</td><td>知识索引、向量检索、状态与产物存储、可靠任务调度</td><td>租户过滤；可重建与删除；备份恢复；与事务库一致性；运维成本</td><td>把向量库当真相源；忘记删除与保留；缓存跨租户复用；索引不可回滚</td><td>pgvector、Qdrant、Milvus 等；对象存储；Redis 等缓存</td></tr><tr><td>持久执行与队列</td><td>长任务恢复、重试、审批挂起、定时与队列削峰</td><td>至少一次投递语义；重试与超时；心跳与租约；可见性与可观测</td><td>把队列当状态真相；无幂等；重试无上限；审批挂起占住 worker</td><td>Temporal 等持久执行；Kafka、RabbitMQ 或云队列等</td></tr><tr><td>协议与工具接入</td><td>统一工具/资源接入、跨系统复用与权限边界</td><td>工具授权与审计；版本与清单；传输与认证；错误与限额语义</td><td>把 MCP 工具当可信；无版本与哈希校验；工具描述里带敏感信息</td><td>MCP；OpenAPI / HTTP；内部工具注册表</td></tr></tbody></table></div><h2 id="可复算示例-加权矩阵、硬门槛与敏感性" tabindex="-1">可复算示例：加权矩阵、硬门槛与敏感性 <a class="header-anchor" href="#可复算示例-加权矩阵、硬门槛与敏感性" aria-label="Permalink to &quot;可复算示例：加权矩阵、硬门槛与敏感性&quot;">​</a></h2><p>下面这个 Demo 用一个具体场景把选型讨论变成可复算的账：某多租户客服 Agent，需要工具调用、人工审批、分钟级长任务可恢复，且数据须满足驻留/私有化审查。候选有四类：A 自研循环 + 托管队列；B 图编排框架 + 自研状态；C 低代码平台（SaaS）；D 托管 Agent 运行时（云）。评分维度六个：交付速度、可控与可观测、长任务与恢复、数据驻留/合规、成本可预测、团队匹配；权重 15/20/20/20/10/15；<strong>硬门槛</strong>设为合规 ≥ 3 且恢复 ≥ 3（分值 1–5）。脚本还会做两件事：把每个权重单独上下调 20%，看领先者是否变化；再在 2,000 组随机权重下统计各候选胜率，最后用三年 TCO 比较 A 与 B 在不同运行量下的优劣。所有分数、权重、构建成本与单次运行成本都是构造示例，用于演示方法，不对应任何真实报价或产品评价。</p><p>运行方式：保存为 <code>selection_matrix.py</code>，执行 <code>python selection_matrix.py</code>（Python 3.10+ 标准库）。</p><pre><code>&quot;&quot;&quot;选型矩阵 Demo：加权评分、硬门槛、单因素敏感性与随机权重下的胜率。纯标准库，构造示例。&quot;&quot;&quot;
from __future__ import annotations

import random

WEIGHTS = {&quot;speed&quot;: 0.15, &quot;control&quot;: 0.20, &quot;resume&quot;: 0.20, &quot;compliance&quot;: 0.20, &quot;cost&quot;: 0.10, &quot;team_fit&quot;: 0.15}
NAMES = {&quot;speed&quot;: &quot;交付速度&quot;, &quot;control&quot;: &quot;可控与可观测&quot;, &quot;resume&quot;: &quot;长任务与恢复&quot;,
         &quot;compliance&quot;: &quot;数据驻留/合规&quot;, &quot;cost&quot;: &quot;成本可预测&quot;, &quot;team_fit&quot;: &quot;团队匹配&quot;}
GATES = {&quot;compliance&quot;: 3, &quot;resume&quot;: 3}   # 任一低于 3 分即淘汰（示例）
CANDIDATES = [
    {&quot;id&quot;: &quot;A&quot;, &quot;name&quot;: &quot;自研循环 + 托管队列&quot;,
     &quot;scores&quot;: {&quot;speed&quot;: 3, &quot;control&quot;: 5, &quot;resume&quot;: 4, &quot;compliance&quot;: 5, &quot;cost&quot;: 4, &quot;team_fit&quot;: 4}},
    {&quot;id&quot;: &quot;B&quot;, &quot;name&quot;: &quot;图编排框架 + 自研状态&quot;,
     &quot;scores&quot;: {&quot;speed&quot;: 4, &quot;control&quot;: 4, &quot;resume&quot;: 4, &quot;compliance&quot;: 4, &quot;cost&quot;: 4, &quot;team_fit&quot;: 3}},
    {&quot;id&quot;: &quot;C&quot;, &quot;name&quot;: &quot;低代码平台（SaaS）&quot;,
     &quot;scores&quot;: {&quot;speed&quot;: 5, &quot;control&quot;: 2, &quot;resume&quot;: 3, &quot;compliance&quot;: 2, &quot;cost&quot;: 2, &quot;team_fit&quot;: 5}},
    {&quot;id&quot;: &quot;D&quot;, &quot;name&quot;: &quot;托管 Agent 运行时（云）&quot;,
     &quot;scores&quot;: {&quot;speed&quot;: 5, &quot;control&quot;: 3, &quot;resume&quot;: 5, &quot;compliance&quot;: 3, &quot;cost&quot;: 3, &quot;team_fit&quot;: 5}},
]
DIMS = list(WEIGHTS)


def weighted(scores: dict, weights: dict) -&gt; float:
    return sum(weights[d] * scores[d] for d in DIMS)


def eligible(cand: dict) -&gt; bool:
    return all(cand[&quot;scores&quot;][d] &gt;= limit for d, limit in GATES.items())


def leader(weights: dict, pool: list[dict] | None = None) -&gt; tuple[str, float]:
    pool = pool if pool is not None else [c for c in CANDIDATES if eligible(c)]
    ranked = sorted(((weighted(c[&quot;scores&quot;], weights), c[&quot;id&quot;]) for c in pool), reverse=True)
    return ranked[0][1], ranked[0][0]


def perturb(base: dict, dim: str, factor: float) -&gt; dict:
    w = dict(base)
    w[dim] = base[dim] * factor
    total = sum(w.values())
    return {k: v / total for k, v in w.items()}


def main() -&gt; None:
    print(&quot;== 1. 加权矩阵与硬门槛（分数 1–5；权重与分数为构造示例）==&quot;)
    print(&quot;权重：&quot; + &quot; &quot;.join(f&quot;{d}={WEIGHTS[d]:.2f}&quot; for d in DIMS))
    print(f&quot;硬门槛：compliance &gt;= {GATES[&#39;compliance&#39;]} 且 resume &gt;= {GATES[&#39;resume&#39;]}（任一不过直接淘汰）\\n&quot;)
    print(f&quot;{&#39;候选&#39;:&lt;3}{&#39;方案&#39;:&lt;22}{&#39;速度&#39;:&gt;4}{&#39;可控&#39;:&gt;5}{&#39;恢复&#39;:&gt;5}{&#39;合规&#39;:&gt;5}{&#39;成本&#39;:&gt;5}{&#39;团队&#39;:&gt;5}{&#39;加权&#39;:&gt;7}  门槛/结论&quot;)
    print(&quot;-&quot; * 96)
    for c in CANDIDATES:
        ok = eligible(c)
        failed = [d for d, lim in GATES.items() if c[&quot;scores&quot;][d] &lt; lim]
        verdict = &quot;PASS 候选&quot; if ok else &quot;FAIL 淘汰(&quot; + &quot;,&quot;.join(failed) + &quot;)&quot;
        print(f&quot;{c[&#39;id&#39;]:&lt;3}{c[&#39;name&#39;]:&lt;22}&quot; + &quot;&quot;.join(f&quot;{c[&#39;scores&#39;][d]:&gt;6}&quot; for d in DIMS)
              + f&quot;{weighted(c[&#39;scores&#39;], WEIGHTS):&gt;8.2f}  {verdict}&quot;)
    pool = [c for c in CANDIDATES if eligible(c)]
    win, score = leader(WEIGHTS, pool)
    print(f&quot;\\n基准权重下胜出：{win}（{score:.2f}）；C 因合规 2 &lt; 3 不进入排名，避免“总分高但上不了线”。&quot;)

    print(&quot;\\n== 2. 单因素敏感性：每个权重单独 ±20%，看第一名是否变化 ==&quot;)
    print(f&quot;{&#39;维度&#39;:&lt;18}{&#39;基准权重&#39;:&gt;8}{&#39;降 20% 第一名&#39;:&gt;16}{&#39;升 20% 第一名&#39;:&gt;16}&quot;)
    for d in DIMS:
        lo, _ = leader(perturb(WEIGHTS, d, 0.8), pool)
        hi, _ = leader(perturb(WEIGHTS, d, 1.2), pool)
        flag = &quot;  &lt;-- 翻转&quot; if len({lo, hi}) &gt; 1 else &quot;&quot;
        print(f&quot;{NAMES[d]:&lt;18}{WEIGHTS[d]:&gt;8.2f}{lo:&gt;16}{hi:&gt;16}{flag}&quot;)

    print(&quot;\\n== 3. 随机权重下的胜率（2,000 次，权重围绕基准乘 lognormal，σ=0.25，归一化）==&quot;)
    rng = random.Random(20261224)
    wins = {c[&quot;id&quot;]: 0 for c in pool}
    for _ in range(2000):
        w = {d: WEIGHTS[d] * rng.lognormvariate(0, 0.25) for d in DIMS}
        s = sum(w.values())
        w = {k: v / s for k, v in w.items()}
        win, _ = leader(w, pool)
        wins[win] += 1
    for cid, n in sorted(wins.items(), key=lambda kv: -kv[1]):
        print(f&quot;  {cid}: {n / 2000:&gt;6.1%} 胜率&quot;)
    print(&quot;读法：如果某方案只在某一组权重下赢，它的“领先”是权重假设的产物；胜率与敏感性要一起看。&quot;)

    print(&quot;\\n== 4. 三年 TCO 敏感性（构造成本单位；A 自建 vs B 框架，仅比较两者）==&quot;)
    build = {&quot;A&quot;: 30_000.0, &quot;B&quot;: 24_000.0}
    per_run = {&quot;A&quot;: 0.08, &quot;B&quot;: 0.085}
    vol = 2_000 * 365 * 3
    print(f&quot;{&#39;3 年运行次数&#39;:&gt;14}{&#39;A 自研&#39;:&gt;12}{&#39;B 框架&#39;:&gt;12}{&#39;更优&#39;:&gt;8}&quot;)
    for runs in (500_000, 1_000_000, 1_200_000, round(vol)):
        ca, cb = build[&quot;A&quot;] + per_run[&quot;A&quot;] * runs, build[&quot;B&quot;] + per_run[&quot;B&quot;] * runs
        if abs(ca - cb) &lt; 1e-6:
            better = &quot;持平&quot;
        else:
            better = &quot;A&quot; if ca &lt; cb else &quot;B&quot;
        print(f&quot;{runs:&gt;14,d}{ca:&gt;12,.0f}{cb:&gt;12,.0f}{better:&gt;8}&quot;)
    print(&quot;盈亏平衡点 = (30,000 - 24,000) / (0.085 - 0.08) = 1,200,000 次；低量时构建快者省，高量时单位成本低者省。&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p>实际运行输出（Python 3.12，本机一次运行）：</p><pre><code>== 1. 加权矩阵与硬门槛（分数 1–5；权重与分数为构造示例）==
权重：speed=0.15 control=0.20 resume=0.20 compliance=0.20 cost=0.10 team_fit=0.15
硬门槛：compliance &gt;= 3 且 resume &gt;= 3（任一不过直接淘汰）

候选 方案                      速度   可控   恢复   合规   成本   团队     加权  门槛/结论
------------------------------------------------------------------------------------------------
A  自研循环 + 托管队列                3     5     4     5     4     4    4.25  PASS 候选
B  图编排框架 + 自研状态               4     4     4     4     4     3    3.85  PASS 候选
C  低代码平台（SaaS）                5     2     3     2     2     5    3.10  FAIL 淘汰(compliance)
D  托管 Agent 运行时（云）            5     3     5     3     3     5    4.00  PASS 候选

基准权重下胜出：A（4.25）；C 因合规 2 &lt; 3 不进入排名，避免“总分高但上不了线”。

== 2. 单因素敏感性：每个权重单独 ±20%，看第一名是否变化 ==
维度                    基准权重       降 20% 第一名       升 20% 第一名
交付速度                  0.15               A               A
可控与可观测                0.20               A               A
长任务与恢复                0.20               A               A
数据驻留/合规               0.20               A               A
成本可预测                 0.10               A               A
团队匹配                  0.15               A               A

== 3. 随机权重下的胜率（2,000 次，权重围绕基准乘 lognormal，σ=0.25，归一化）==
  A:  92.7% 胜率
  D:   7.3% 胜率
  B:   0.0% 胜率
读法：如果某方案只在某一组权重下赢，它的“领先”是权重假设的产物；胜率与敏感性要一起看。

== 4. 三年 TCO 敏感性（构造成本单位；A 自建 vs B 框架，仅比较两者）==
       3 年运行次数        A 自研        B 框架      更优
       500,000      70,000      66,500       B
     1,000,000     110,000     109,000       B
     1,200,000     126,000     126,000      持平
     2,190,000     205,200     210,150       A
盈亏平衡点 = (30,000 - 24,000) / (0.085 - 0.08) = 1,200,000 次；低量时构建快者省，高量时单位成本低者省。</code></pre><p>把输出读成四句话。第一，<strong>硬门槛先淘汰高分者</strong>：C 低代码平台在交付速度与团队匹配上都是 5 分，但合规 2、可控 2、成本可预测 2，过不了“合规 ≥ 3”，根本不进入排名；如果只用加权平均，它 3.10 分仍会被拿来讨论，甚至因“上线快”被业务强推。第二，<strong>基准权重下 A 领先（4.25），D（4.00）与 B（3.85）次之</strong>：A 在可控、合规、成本、团队匹配上更均衡，D 在速度、恢复与团队上强；差距 0.25 并不大，所以要看敏感性。第三，<strong>单因素 ±20% 时领先者没有翻转</strong>（六行都是 A），说明 A 的领先对单个权重扰动不敏感；但<strong>随机权重下 D 仍有 7.3% 胜率</strong>——当速度、恢复与团队匹配的权重同时上升（比如业务要求两周上线、流程很依赖会话恢复、团队更熟悉托管服务），D 就可能反超。这正是选型会该讨论的：“我们真的把交付速度看得和合规一样重吗？”第四，<strong>TCO 随运行量翻转</strong>：A 构建 30,000、单次 0.08；B 构建 24,000、单次 0.085。50 万次运行下 B 更便宜（66,500 对 70,000），100 万次时几乎持平，120 万次是盈亏平衡点（各 126,000），219 万次（2,000 次/日 × 3 年）时 A 更便宜（205,200 对 210,150）。“框架构建快”与“自研单位成本低”谁对，取决于你未来三年到底跑多少。</p><p>Demo 的边界要说明：评分与权重是人为构造的，改变分数或权重会改变结论，因此它的用途是<strong>把假设摆上桌面、暴露分歧</strong>，而不是给出“正确答案”；维度之间并不独立（例如合规要求往往也抬高构建成本），线性加权只能近似；单因素 ±20% 与限定分布的随机权重只是敏感性检查，不是对不确定性的完整概率建模；三年 TCO 只比较 A 与 B 的构建与运行两项，没有算迁移、培训、事故与机会成本。真实评审应让业务、工程、安全与财务各自出分并说明依据，对有争议的分数做区间估计，再决定是否做 spike 验证。</p><h2 id="失效反例-按榜单选了最贵模型-上线后更慢更贵" tabindex="-1">失效反例：按榜单选了最贵模型，上线后更慢更贵 <a class="header-anchor" href="#失效反例-按榜单选了最贵模型-上线后更慢更贵" aria-label="Permalink to &quot;失效反例：按榜单选了最贵模型，上线后更慢更贵&quot;">​</a></h2><p><strong>现象</strong>：某团队做合同要素抽取与问答，选型会上有人拿出公开榜单，说排名第一的推理增强型模型“能力最强，贵一点但省事”。团队没有用自家数据做对照，直接把全部请求接到这一档；同时为了“先进”，引入了一个托管 Agent 运行时，并把工具调用、状态与追踪都写在它上面。上线后发现：平均延迟从 PoC 的 4 秒涨到 11 秒，p95 超过 45 秒；月成本是预算的 2.6 倍；合同字段抽取的 JSON 合法率并没有更高，反而因为长输出与复杂格式，解析失败率上升；峰值时段还触发了供应商速率限制，重试又进一步拉高延迟。更麻烦的是，团队想换回轻量模型或加一层路由时，发现状态、工具与追踪都在托管平台里，换模型要改十几个工具适配点，评估了两周仍不敢动。</p><p><strong>根因</strong>有五条。其一，<strong>用公开榜单代替任务评测</strong>：榜单与合同抽取的分布不同，强推理不等于强格式遵循与低延迟；其二，<strong>只看平均不看长尾与配额</strong>：11 秒均值可以接受，但 45 秒 p95 在交互场景不可接受；峰值触发限流，说明没核对 RPM/TPM 与并发；其三，<strong>单位成本没有算</strong>：只比较单价，没有乘上长输出、重试与缓存命中率；其四，<strong>没有路由与降级</strong>：分类、路由、简单抽取本可以走轻量模型，复杂条款才用推理档；其五，<strong>架构锁定</strong>：状态、工具与追踪绑在托管平台，且没有保持标准协议与适配层，导致“选错模型”升级为“选错平台”。事后复测显示：在自家 300 条合同样本上，均衡档成功率与推理档相差不到 2 个百分点，但 p95 延迟约三分之一、单位成本约一半；若加一层轻量路由与缓存，成本还能再降。</p><p><strong>验证</strong>：从生产与标注样本中抽 300 条，做盲测对照：同一提示词、同一工具集，分别跑推理增强档、通用均衡档与“均衡档 + 路由”，比较字段级准确率、JSON 合法率、工具调用错误率、p95 延迟、每千次成本与速率限制触发次数。旧方案只在“最难的 10% 条款”上略好，整体准确率差异在样本波动内，但成本与延迟显著更差；把路由加上去后，整体准确率不降、成本下降约 40%。再检查退出：列出换模型需要改动的文件与配置——若状态与工具契约独立于平台，只需改适配层与评测；若绑死，则把“迁回自建”算成 4–6 人周的一次性成本，写进选型对比，最终决定把状态与工具迁回自有层、托管只做执行。</p><p><strong>对策</strong>：第一，<strong>用自家黄金集做盲测</strong>，比较任务指标以外还要看格式合法率、工具错误率、p95、限流触发与单位任务成本；至少两个候选档位，最好加一个路由方案。第二，<strong>先小流量灰度</strong>：路由按任务难度分档，记录实际模型与降级原因；失败时按策略降级，不让最高档默默成为唯一路径。第三，<strong>保持退出能力</strong>：模型走适配层；工具 schema、策略与状态在自有数据库或可导出存储；trace 用标准协议；至少每季度演练一次“把模型/平台换掉”的迁移评估。第四，<strong>把配额与时延写进验收</strong>：核对 RPM/TPM、并发与上下文限制，压测峰值与长尾；设缓存、批处理、超时与重试预算。第五，<strong>把选型文档化、定期复评</strong>：写明权重、假设、候选与排除理由；当模型换代、价格变化、运行量翻倍或合规要求变化时重跑矩阵与 TCO，而不是沿用半年前的结论。</p><div class="callout warn"><div class="callout-title">选型时最容易踩的四个坑</div><ul><li><strong>按榜单/名气选模型</strong>：通用榜单不测你的工具链、格式约束、领域术语与长尾时延；用 100–300 条自家样本盲测再用数据说话。</li><li><strong>只比单价，不算单位任务成本</strong>：长输出、重试、缓存未命中、路由失败与人工兜底都会进账单；按“每个成功任务的完全成本”算。</li><li><strong>把框架当能力，把状态交给别人</strong>：工具契约、策略与状态应是你的资产；框架应是可替换的加速器，迁移成本要提前量化。</li><li><strong>忽略低代码与托管的边界条件</strong>：合规、驻留、审计与私有化是门槛，不是可调和的“小缺点”；过不了就别进决赛圈。</li></ul></div><h2 id="按场景速查-默认起点与评审清单" tabindex="-1">按场景速查：默认起点与评审清单 <a class="header-anchor" href="#按场景速查-默认起点与评审清单" aria-label="Permalink to &quot;按场景速查：默认起点与评审清单&quot;">​</a></h2><p>下面的表是“从什么组合开始试”的默认起点，不是硬性规定。原则是先用最小组合拿到可测结果，再按硬门槛与评测决定升级哪一层；不要一开始就同时引入多 Agent、多个向量库与三个可观测平台。表中“起点”默认按已具备基本身份/权限与日志能力考虑；若合规要求私有化，模型档与存储/沙箱应优先选自托管选项。</p><div class="table-wrap"><table class="data"><caption>表 4：六类常见 Agent 场景的默认起点与首要验证项（起点为建议，需按门槛、评测与团队能力调整）</caption><thead><tr><th>场景</th><th>模型档起点</th><th>编排 / 运行时</th><th>关键支撑</th><th>首要验证项</th><th>不要一上来就做</th></tr></thead><tbody><tr><td>企业内部知识问答</td><td>均衡档；路由做简单问</td><td>自研 RAG 流程或轻量图编排</td><td>带权限过滤的检索与引用、评测集、trace</td><td>引用可核对率、无答案时是否拒答、越权检索</td><td>多 Agent 辩论；全量微调；独立向量库（数据量小可先用 pgvector）</td></tr><tr><td>客服工单 Agent</td><td>均衡档 + 轻量分类路由</td><td>自研循环 + 队列，或图编排 + 持久执行</td><td>工具闸门与审批、幂等账本、转人工队列、追踪与回放</td><td>越权/误退款（零容忍）、引用与政策一致性、转人工交接质量</td><td>让模型决定审批；把写工具开放给不可信来源；无对账上线</td></tr><tr><td>网页采集与研究</td><td>均衡档（抽取/总结）+ 轻量档做分类</td><td>可恢复任务队列 + 采集器/浏览器适配器</td><td>检查点与去重、限速与重试分类、robots/登录墙处理、快照与引用</td><td>崩溃恢复不重不漏、登录墙不绕过、证据可追溯</td><td>无限制并发抓取；把原始 HTML/会话塞进模型；用自动打码绕验证码</td></tr><tr><td>仓库级编码 Agent</td><td>推理增强档或强均衡档</td><td>自研或图编排 + 隔离执行环境</td><td>仓库索引、沙箱/容器、补丁与测试、权限与 diff 审查</td><td>隐藏测试通过率、回归失败、越权命令/外网访问</td><td>在生产账号/主干分支直接改；无沙箱执行模型生成代码</td></tr><tr><td>批量文档处理与抽取</td><td>轻量档 + 均衡档兜底</td><td>批处理队列或无状态 worker；不需要复杂 Agent 循环</td><td>结构化输出校验、幂等键、重试与死信、成本预算</td><td>JSON 合法率、字段级准确率、单件成本、失败重试是否会重复计费</td><td>用 Agent 多轮对话做单次抽取；逐条调用高价推理档</td></tr><tr><td>内容审校与多角色生成</td><td>均衡档 + 推理档用于核查/难例</td><td>轻量图编排或顺序流水线；状态自有</td><td>确定性核查、结构化意见、轮次与预算、人工终审</td><td>事实错误拦截率、无进展循环、成本/轮次、人工接管质量</td><td>三个同源模型互相点赞；无来源的自动“已核实”；无限修稿</td></tr></tbody></table></div><ol class="steps"><li><strong>写清硬门槛</strong>：数据驻留与出境、私有化/等保、审计与审批、SSO/权限、峰值时延与可用性；任一项不满足的方案直接出局，不做分数比较。</li><li><strong>描述任务形状与量级</strong>：单轮还是长任务、工具链长度、结构化输出要求、上下文来源、日/峰值调用量、可接受的单位成本与 p95。</li><li><strong>建 100–300 条自家评测样本</strong>：覆盖典型、边界、长尾与陷阱案例；定义任务成功率、格式合法率、工具错误率、p95、单位成本与安全护栏。</li><li><strong>列候选并按层拆开</strong>：模型 2–3 档（含路由/降级）、编排 2 类、支撑工具最小集；每层写“换掉它要改什么”，量化退出成本。</li><li><strong>先做 3 天 spike 再定</strong>：同一批任务跑最小实现，比较代码量、调试体验、trace 完整度、恢复与升级风险；不凭 Demo 演示效果拍板。</li><li><strong>把门槛与权重公开成矩阵</strong>：硬门槛先筛，再按权重打分；对分歧大的权重做敏感性分析，记录保留意见与假设。</li><li><strong>算三年 TCO 与敏感性</strong>：构建人力、平台费、运行成本、迁移与运维；至少看低/基准/高三档运行量，找盈亏平衡点。</li><li><strong>保持退出能力</strong>：模型走适配层；工具 schema/策略/状态在自有可导出存储；trace 用标准协议；避免把核心资产锁进托管平台。</li><li><strong>小流量灰度与路由</strong>：按任务难度分档、记录实际模型与降级原因；设成功率、p95、成本、限流与越权护栏；异常可回滚到保守档。</li><li><strong>写选型记录与复评条件</strong>：写明权重、假设、候选、排除理由、负责人与到期日；模型换代、价格变化、量级翻倍或合规变化时重跑矩阵。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>以下资料用于说明模型接口、Agent 编排、评测可观测、工具协议与持久执行的工程边界；具体产品能力、模型名称、价格、上下文长度、速率限制与许可会变化，以官方文档、合同与实测为准（截至 2026-12）。</p><ul><li><strong>A</strong> Model Context Protocol（MCP）官方规范与文档（modelcontextprotocol.io，2026-12 查阅）：工具、资源与提示的协议形态、能力协商与安全注意事项；本页将其作为工具接入与解耦的候选标准，不引用具体版本字段。</li><li><strong>A</strong> OpenTelemetry，<em>Semantic Conventions for GenAI / LLM</em>（官方仓库与文档，2026-12 查阅）：模型与工具调用的 span、属性与指标约定；该约定仍在演进，具体字段以官方最新文档为准。</li><li><strong>A</strong> OpenAI API 文档与 Anthropic API 文档（2026-12 查阅）：模型调用、工具调用、结构化输出、流式、批处理、速率限制与数据使用条款；本页的模型评测、路由、配额与数据保留讨论以官方说明为准，不点名具体型号或价格。</li><li><strong>A</strong> LangGraph 官方文档（2026-12 查阅）：图编排、状态、检查点、人工介入与持久执行等能力；作为“图/状态机编排”类别的示例，不构成推荐，版本与 API 以官方文档为准。</li><li><strong>A</strong> Playwright 官方文档（2026-12 查阅）：浏览器自动化、上下文、会话状态与定位器；作为“浏览器工具”类别的示例，具体能力与版本以官方文档为准。</li><li><strong>A</strong> Temporal 官方文档（2026-12 查阅）：持久执行、工作流/活动、重试、心跳与版本化；作为“持久执行与队列”类别的参考，不要求必须采用该产品。</li><li><strong>C</strong> OWASP GenAI Security Project，<em>OWASP Top 10 for LLM Applications 2025</em>（LLM01 提示注入、LLM06 过度代理、LLM10 无界消耗等）与 NIST，<em>AI Risk Management Framework (AI RMF 1.0)</em>（AI 100-1，2023）、<em>Generative AI Profile</em>（NIST AI 600-1，2024）：工具权限、过度代理、成本与治理的风险分类与自愿性框架；用于选型门槛与评审清单，不是产品评测或合规认证。</li><li><strong>D</strong> 本页的四类候选方案、六维评分（1–5）、权重（15/20/20/20/10/15）、硬门槛（合规、恢复 ≥ 3）、单因素 ±20% 敏感性、2,000 组随机权重胜率、构建成本（30,000 / 24,000）与单次运行成本（0.08 / 0.085）、三年 TCO 与 Demo 输出，均为构造示例；表中出现的项目名仅为类别示例，不构成推荐、排名或采购建议，也不代表任何供应商的真实价格、性能或服务承诺。</li></ul><p><strong>边界声明</strong>：本页是选型方法的速查与演示，不是对任何模型、框架、云服务或工具的评测报告。公开榜单与厂商基准存在版本、提示词、采样参数与任务分布差异，不能直接迁移到你的业务；任何选型都应以自家评测集、压测与实际报价为准，并经过安全、法务与采购评审。模型输出可能出错，多 Agent 与框架不能消除幻觉；涉及资金、对外通信、生产变更与个人数据的系统必须保留人工审批、最小权限、幂等与审计，并准备降级与回滚。选型决策会过时：本文的权重、成本与结论仅用于方法示例，请写下复评触发条件并定期重跑。</p>`,40)])])}const p=o(d,[["render",s]]);export{c as __pageData,p as default};
