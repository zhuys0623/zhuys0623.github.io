import{_ as e,o as n,c as o,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"多租户隔离与数据驻留：上下文、密钥与日志边界","description":"从租户身份、缓存、向量索引、连接池、对象存储与日志六条共享面出发，讲清 Silo/Pool/Bridge 隔离取舍、密钥与审计、区域驻留与级联删除，并用可复算 Demo 展示一个 query 缓存键如何串了客户。","frontmatter":{"title":"多租户隔离与数据驻留：上下文、密钥与日志边界","description":"从租户身份、缓存、向量索引、连接池、对象存储与日志六条共享面出发，讲清 Silo/Pool/Bridge 隔离取舍、密钥与审计、区域驻留与级联删除，并用可复算 Demo 展示一个 query 缓存键如何串了客户。","outline":[2,3]},"headers":[],"relativePath":"agent/06-production/08-tenant-isolation.md","filePath":"agent/06-production/08-tenant-isolation.md","lastUpdated":1798114082000}'),r={name:"agent/06-production/08-tenant-isolation.md"};function d(u,t,i,l,s,q){return n(),o("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 06 生产化 · 多租户与数据边界</div><h1>多租户隔离与数据驻留：上下文、密钥与日志边界</h1><p class="doc-lead"> 一个 Agent 服务同时服务多个客户时，最危险的不是模型答错，而是把 A 客户的订单状态、地址或退款政策答给了 B 客户。问题往往不在主库有没有 tenant_id，而在缓存键、向量索引、连接池、日志平台与提示词前缀这些“顺手共享”的地方。本文列出七条共享面与三类隔离模型，讨论密钥、审计、数据驻留与删除，并用一个可复算的 Python Demo 演示：只按 query 做 key 的缓存与“先召回后过滤”的检索，如何把 A 租户的数据送到 B 租户。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PROD-08</span><span class="chip">维度：06 · 生产化</span><span class="chip tone-brand">对象：多租户 Agent 平台 / 数据边界</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>tenant_id 只能来自认证层</strong>：不能来自请求体、提示词或模型输出；任何“请模型记住当前租户”的做法都不算隔离。</li><li><strong>共享结构必须强制过滤</strong>：缓存键、检索查询、数据库行级策略、对象存储前缀、日志视图都要带租户边界；靠调用方“记得过滤”迟早会漏。</li><li><strong>数据驻留是一组承诺</strong>：数据类别 × 存放区域 × 子处理者 × 保留期 × 删除证据；只把主库放在本地，不等于全部数据都驻留本地。</li></ul></div><h2 id="多租户隔离不是-加个-tenant-id" tabindex="-1">多租户隔离不是“加个 tenant_id” <a class="header-anchor" href="#多租户隔离不是-加个-tenant-id" aria-label="Permalink to &quot;多租户隔离不是“加个 tenant_id”&quot;">​</a></h2><p>单租户系统里，所有数据默认属于“我们”；多租户系统里，任何一次读写都必须先回答“这是哪个租户的数据、凭什么允许当前调用者访问”。<code>tenant_id</code> 字段只是数据模型的一部分，不是隔离本身。真正的隔离取决于：身份从哪里来、查询在什么条件下执行、缓存键怎么拼、索引是否按租户分区、日志给谁看、密钥由谁控制。即使每条 SQL 都带了 <code>WHERE tenant_id = ?</code>，只要有一处缓存或检索漏掉，数据仍会串。</p><p>一个常见的事故路径是这样的：为了降成本，团队给问答接口加了结果缓存，键是用户问题的哈希；两个租户的客服都问“我的订单到哪了”，第二个租户直接命中了第一个租户的答案，里面带着姓名、地址与订单号。代码评审时没人觉得有问题，因为“缓存只是优化”；上线后第一次跨租户投诉，才意识到缓存已经是数据面的一部分。另一个常见路径是向量检索：全库先做相似度 top-k，再在应用层按租户过滤，结果 top-k 里全是别家的文档，过滤后为空，或者过滤只作用于“返回给模型的片段”、摘要却已经写进了别家信息。</p><p>所以隔离要先画<strong>数据流图</strong>：请求带着什么身份进来，经过哪些共享组件，哪些组件能看到多个租户的数据，在哪里被过滤，谁有权限绕过。下面先给出共享面清单，再讨论不同隔离模型与驻留要求。</p><h2 id="七条共享面-最容易串数据的地方" tabindex="-1">七条共享面：最容易串数据的地方 <a class="header-anchor" href="#七条共享面-最容易串数据的地方" aria-label="Permalink to &quot;七条共享面：最容易串数据的地方&quot;">​</a></h2><p>下面七条共享面是 Agent 服务平台最常见的“顺手共享”之处。它们不一定都在同一个进程里，但只要同时承载多个租户的数据，就需要明确边界与验证方式。</p><div class="table-wrap"><table class="data"><caption>表 1 · 多租户 Agent 的七条共享面（“共享面”指同一进程、存储或账号同时承载多个租户数据的组件；验证方式应进入回归测试）</caption><thead><tr><th>共享面</th><th>常见串租户方式</th><th>强制控制</th><th>验证方式</th></tr></thead><tbody><tr><td>认证与会话</td><td>请求体自报 tenant；会话 ID 复用；从提示词读取“当前客户”</td><td>从认证令牌解析 tenant 与 user；会话绑定租户；默认拒绝跨租户对象 ID</td><td>用 A 租户令牌访问 B 租户资源，应返回 403 或 404</td></tr><tr><td>缓存</td><td>键只用 query；多租户共用前缀；payload 不记 tenant</td><td>键含 tenant、role、policy_version 与 query 哈希；返回前校验 payload.tenant；TTL 与按租户删除</td><td>同 query 两租户连续请求，检查缓存键与命中归属</td></tr><tr><td>检索与向量索引</td><td>全库 top-k 后再过滤；共享 namespace；删除未清索引</td><td>租户条件进入查询；按租户分区或强制 pre-filter；删除覆盖索引</td><td>用 B 租户查询，确认结果与引用只属于 B</td></tr><tr><td>数据库与连接池</td><td>ORM 默认 scope 被绕过；连接复用残留会话变量</td><td>行级安全策略（Row Level Security，RLS）或统一仓储层；连接重置；慢查询审计</td><td>注入式测试：直连查询、跨租户 ID 读取均应失败</td></tr><tr><td>对象存储与文件</td><td>共用 bucket；路径拼接用户输入；签名 URL 长期有效</td><td>每租户前缀与存储策略；短时签名 URL；拒绝路径穿越</td><td>用 B 的凭证访问 A 的对象应被拒绝</td></tr><tr><td>日志、追踪与评测</td><td>公共日志可查全部 prompt；trace 属性含原文与电话</td><td>日志带 tenant 字段；入口脱敏；支持视图按租户授权；评测样本准入</td><td>日志平台搜索另一租户关键字应无结果</td></tr><tr><td>密钥与后台任务</td><td>共享 API key；任务载荷丢失 tenant；Worker 缓存复用</td><td>租户级密钥或密钥命名空间；任务消息带 tenant 并校验；幂等键含 tenant</td><td>吊销 A 的密钥后 A 失败；注入跨租户任务被拒</td></tr></tbody></table></div><p>表中“验证方式”一列最容易被省略。隔离控制如果不在回归测试里，新加的缓存、新的检索路径、新的导出接口很快会把它绕开。建议把跨租户用例做成一组专门测试：同 query 两租户、跨 ID 读写、删除后召回、日志搜索、密钥吊销。它们不一定每次都跑全量数据，但每次涉及共享组件变更都应跑。</p><h2 id="隔离模型-silo、pool-与-bridge-的取舍" tabindex="-1">隔离模型：Silo、Pool 与 Bridge 的取舍 <a class="header-anchor" href="#隔离模型-silo、pool-与-bridge-的取舍" aria-label="Permalink to &quot;隔离模型：Silo、Pool 与 Bridge 的取舍&quot;">​</a></h2><p>多租户不是只有“共用”和“独享”两种。行业资料通常把 SaaS 隔离模型分为三类：<strong>Silo</strong>（每租户独享一套资源）、<strong>Pool</strong>（共享资源、逻辑隔离）、<strong>Bridge</strong>（混合：基础共享，大客户或强监管场景独享）。选择取决于合规要求、客户规模、单位成本与运维能力，而不是“技术先进程度”。下表给出对比；名称是常见行业术语，具体实现依平台而定。</p><div class="table-wrap"><table class="data"><caption>表 2 · 三类租户隔离模型的取舍（适用于 Agent 服务：数据库、对象存储、检索索引、推理配额与日志都需分别选型）</caption><thead><tr><th>模型</th><th>资源归属</th><th>隔离强度</th><th>单位成本与运维</th><th>适用场景</th><th>常见失效</th></tr></thead><tbody><tr><td>Silo</td><td>每租户独立数据库、存储、索引，必要时独立推理配额</td><td>最强；故障与密钥天然隔离</td><td>最高；版本、迁移、监控易漂移</td><td>强监管、大客户、数据驻留要求明确</td><td>各租户版本不一致；补丁遗漏；成本失控</td></tr><tr><td>Pool</td><td>共享数据库、索引与缓存，按 tenant 逻辑隔离</td><td>中；依赖过滤、RLS、键设计</td><td>最低；规模效应好</td><td>中小客户、标准产品、非敏感场景</td><td>漏过滤、缓存键错、噪声邻居</td></tr><tr><td>Bridge</td><td>共享基础 + 大客户专属分区或专属区域</td><td>中到高；边界配置复杂</td><td>中；需统一调度与计费</td><td>分层定价、混合客户群</td><td>边界配置错位；共享与专属路径不一致</td></tr></tbody></table></div><p>Pool 模型最容易“看起来没事”，因为测试环境里往往只有一两个租户，跨租户问题不会出现。若选 Pool，至少要做到：数据库层有 RLS 或强制仓储层注入 tenant；检索索引 query 层强制 tenant 过滤；缓存键与 payload 双重校验；日志平台按角色限制；所有后台任务携带 tenant 并二次校验。若选 Silo，也不是“天然安全”：每租户独立资源仍可能因为共享密钥、共享日志平台、共享运维账号或迁移脚本参数错误而串数据；要重点防“运维通道”与“版本漂移”。Bridge 则要保证共享路径与专属路径使用同一套策略，不能让大客户走另一条不被测试覆盖的代码。</p><p>对于 Agent 特有能力，还有两个额外维度：<strong>模型上下文</strong>与<strong>提示词缓存</strong>。如果把多租户的检索结果拼进同一个共享系统提示前缀，再使用服务商侧的提示词缓存，就要确认该缓存是否按组织隔离、是否可能被其他租户复用；拿不准时，不要把租户私有内容放进共享前缀，或关闭这类缓存。模型 API 的密钥也应按租户或项目隔离，至少做到用量可分摊、吊销可单独生效、日志可区分。不要因为“模型不存数据”就忽略推理侧的数据处理与子处理者条款；是否留存、是否用于训练、在哪个区域处理，都要看合同与官方文档。</p><h2 id="上下文、缓存与检索-把-tenant-写进查询" tabindex="-1">上下文、缓存与检索：把 tenant 写进查询 <a class="header-anchor" href="#上下文、缓存与检索-把-tenant-写进查询" aria-label="Permalink to &quot;上下文、缓存与检索：把 tenant 写进查询&quot;">​</a></h2><p>上下文隔离的第一条规则是：<strong>进入模型上下文的内容，先经过与当前调用者一致的检索与权限校验</strong>。不要把“用户上次会话”或“共享知识库里的全部内容”直接拼进去；跨会话记忆要按 tenant + user 取，共享知识按 tenant 授权可见范围取。系统提示里可以写“你正在服务租户 X”，但这只是表述，不是权限；模型可能把它当成事实去编，也可能被注入覆盖。真正决定能看什么的，是检索和工具调用时的租户过滤。</p><p>缓存是 Agent 服务最值得加、也最容易出错的一层。一个安全的缓存键至少包含：tenant、角色/权限范围、策略版本（影响答案的业务规则版本）、工具集版本、query 的规范化哈希，必要时再加 locale。缓存值里应保存 tenant、来源文档 ID、生成时间与 TTL；命中后先校验 tenant 一致，再返回。策略或权限变更时，要能按租户或按版本整体失效；用户要求删除时，要能按租户清除缓存。下面的结构是一个最小示例，具体字段可按系统调整：</p><pre><code>{
  &quot;cache_key&quot;: [&quot;t_acme&quot;, &quot;role_agent&quot;, &quot;pol-2026.12&quot;, &quot;qa-7f3c9a1b2d40&quot;],
  &quot;payload&quot;: {
    &quot;tenant&quot;: &quot;acme&quot;,
    &quot;answer&quot;: &quot;退款将在 7 天内原路退回。&quot;,
    &quot;source_ids&quot;: [&quot;kb/acme/refund-policy-v7#L12&quot;],
    &quot;policy_version&quot;: &quot;2026.12&quot;,
    &quot;created_at&quot;: &quot;2026-12-24T10:02:11+08:00&quot;,
    &quot;ttl_s&quot;: 300
  }
}</code></pre><p>检索侧的常见错误是“先召回过再过滤”。如果候选集有限、过滤在应用层做，往往看起来能工作；一旦索引变大、top-k 变小，就可能出现“过滤后为空”或“过滤逻辑在摘要之后”的泄漏。正确做法是把租户条件放进查询：分区索引、namespace 隔离、或在向量查询的 filter 中强制 <code>tenant_id == caller_tenant</code>，并且在返回对象上再校验一次 tenant。对于需要跨租户共享的公共知识（如通用产品说明），单独建公共知识区，明确标注“无租户私密数据”，不要让公共知识与私有知识混在同一个可召回集合里。</p><h2 id="密钥、日志与可观测性-最小暴露" tabindex="-1">密钥、日志与可观测性：最小暴露 <a class="header-anchor" href="#密钥、日志与可观测性-最小暴露" aria-label="Permalink to &quot;密钥、日志与可观测性：最小暴露&quot;">​</a></h2><p>密钥是多租户隔离的最后一道边界，也是最容易被“共享方便”破坏的一道。理想状态：每个租户有独立的密钥或密钥命名空间（数据加密密钥由密钥管理服务派生，按租户做信封加密），支持轮换、吊销与按租户审计；模型与工具调用使用按租户或按项目签发的短期凭据，权限最小化；密钥不进提示词、不进日志、不进代码仓库。对于高要求客户，可以讨论客户自管密钥（BYOK）与独立区域；但也要评估可用性风险：客户密钥不可用时，服务如何降级。</p><p>日志与追踪要同时满足“可排障”和“不泄漏”。建议在日志入口做三件事：必填 tenant 字段（来自认证上下文，而不是模型输出）；对请求/响应中的个人信息、密钥、完整订单号做结构化脱敏；按角色限制查询权限，支持人员跨租户排障需要审批与留痕。Trace 中记录工具名、参数摘要、证据 ID、策略版本与结果状态，比记录完整 prompt 更有用也更安全；原始对话如果必须保留，单独加密存储、限制访问、设短保留期。评测集与录音同样属于数据面：不能把 A 租户的真实对话直接复制进公共评测集，除非完成授权、脱敏与访问控制。</p><p>一个经常被忽略的通道是<strong>支持与运维导出</strong>。客服或实施人员为了排查问题，导出对话、下载附件、查询日志；如果导出脚本没有租户过滤，或导出文件放在公共目录，隔离就在“人”这一侧破了。对策是导出走统一工具、按租户授权、生成短时下载链接、记录导出人与原因，并纳入审计。另一个通道是<strong>后台任务与重试</strong>：异步摘要、索引构建、批量评测等任务如果只带资源 ID 不带 tenant，重试时可能用错上下文或写到别的分区；任务载荷应带 tenant，Worker 启动时校验，幂等键包含 tenant。</p><h2 id="数据驻留、跨境与删除-区域是一组承诺" tabindex="-1">数据驻留、跨境与删除：区域是一组承诺 <a class="header-anchor" href="#数据驻留、跨境与删除-区域是一组承诺" aria-label="Permalink to &quot;数据驻留、跨境与删除：区域是一组承诺&quot;">​</a></h2><p>数据驻留（data residency）常被简化成“主库放在哪个区域”。真实情况是：一次用户对话会派生出会话记录、摘要、向量、缓存、日志、监控指标、备份、导出文件、评测样本、工单附件，还可能经过模型服务商、检索服务商、日志 SaaS 等子处理者。每一个副本都在某个区域、受某个保留策略约束。要能对外承诺“数据只留在某区域”，就得逐类列出这些副本的位置与处理方式，并确认哪些子处理者会接触数据、在什么区域处理、是否留存。下表给出一个数据驻留清单的骨架；不是法律意见，具体以合同与法务结论为准。</p><div class="table-wrap"><table class="data"><caption>表 3 · 数据驻留与删除清单骨架（“要求”列为示例，需按客户合同与适用法律确定；所有副本都要覆盖）</caption><thead><tr><th>数据类别</th><th>典型位置</th><th>驻留要求示例</th><th>保留与删除</th><th>可验证证据</th></tr></thead><tbody><tr><td>租户配置与身份</td><td>主库、认证服务</td><td>存放在合同约定区域</td><td>关停后按约定期限删除</td><td>区域配置、删除回执</td></tr><tr><td>对话与附件</td><td>主库、对象存储</td><td>不离开主区域；备份同区域</td><td>TTL 到期删除；用户删除请求级联</td><td>存储策略、删除任务日志</td></tr><tr><td>摘要、向量与缓存</td><td>摘要表、向量索引、缓存</td><td>与源数据同区域</td><td>源删除后同步失效与清除</td><td>索引删除检查、召回测试为空</td></tr><tr><td>日志、Trace 与指标</td><td>日志平台、APM</td><td>区域化存储；最小化内容</td><td>按保留期删除；支持视图隔离</td><td>保留策略、访问审计</td></tr><tr><td>备份</td><td>对象存储、冷备</td><td>与主区域一致或合同允许</td><td>保留期内不可检索；到期清除</td><td>备份策略、恢复与删除记录</td></tr><tr><td>模型与子处理者</td><td>第三方推理、检索、日志服务</td><td>按合同约定区域；确认不留存 / 不训练</td><td>子处理者删除与退出安排</td><td>数据处理协议、子处理者清单</td></tr></tbody></table></div><p>跨境与驻留的法律要求因地区而异。在欧盟，GDPR 对向第三国传输个人数据设有条件与保障机制（第 44–49 条），并要求控制者说明处理活动与保留期限；在中国，《个人信息保护法》第 38–40 条对向境外提供个人信息规定了条件与安全评估等要求，第 47 条规定了删除情形。此外，若系统属于高风险 AI 或受行业监管，还可能涉及额外记录、审计与影响评估义务。这里只做工程视角的提示：遇到具体区域、行业或客户合同要求，必须让法务与合规确认，不能靠“把库放本地”一句承诺。</p><p>删除请求要能覆盖全部派生副本：主库、摘要、向量索引、缓存、日志明文、导出文件、评测样本；备份按保留策略处理并告知最晚失效时间。工程上可给每个数据对象打 tenant 与 subject 标签，删除任务按标签扫描；生成“删除证明”记录覆盖范围、时间、执行人与未完成项。若存在法定保留或法律保全（legal hold），要在删除前识别并记录例外，而不是静默保留。区域不可用时，应失败关闭（fail closed），而不是自动回退到另一区域；否则一次故障就可能造成跨境。关于隐私与合规的总体要求，见 <a href="/agent/05-evaluation-safety/07-privacy-compliance.html">隐私与合规</a>。</p><h2 id="可复算实例-缓存键与检索过滤的租户边界" tabindex="-1">可复算实例：缓存键与检索过滤的租户边界 <a class="header-anchor" href="#可复算实例-缓存键与检索过滤的租户边界" aria-label="Permalink to &quot;可复算实例：缓存键与检索过滤的租户边界&quot;">​</a></h2><p>下面的 Demo 用两租户（acme、globex）的 4 条知识文档与两条问答请求，演示两个最小但真实的串租户路径：检索“先全库召回再过滤”会让 globex 命中 acme 的退款政策文档；缓存只按 query 做键会让 globex 拿到 acme 的订单状态。修复方式分别是“把租户条件放进检索”与“把 tenant、role、policy_version 与 query 哈希一起组成缓存键，并在返回前校验 payload.tenant”。脚本只依赖 Python 标准库，数据与订单号为构造示例。</p><pre><code># tenant_boundary_demo.py — 两个最小反例：检索过滤与共享缓存
import hashlib

DOCS = [
    {&quot;id&quot;: &quot;acme-refund&quot;, &quot;tenant&quot;: &quot;acme&quot;, &quot;text&quot;: &quot;退款政策：7 天内原路退回&quot;, &quot;secret&quot;: &quot;ACME-REFUND-INTERNAL&quot;},
    {&quot;id&quot;: &quot;globex-refund&quot;, &quot;tenant&quot;: &quot;globex&quot;, &quot;text&quot;: &quot;退款政策：14 天内原路退回&quot;, &quot;secret&quot;: &quot;GLOBEX-REFUND-INTERNAL&quot;},
    {&quot;id&quot;: &quot;acme-ship&quot;, &quot;tenant&quot;: &quot;acme&quot;, &quot;text&quot;: &quot;发货政策：次日达&quot;, &quot;secret&quot;: &quot;ACME-SHIP-INTERNAL&quot;},
    {&quot;id&quot;: &quot;globex-ship&quot;, &quot;tenant&quot;: &quot;globex&quot;, &quot;text&quot;: &quot;发货政策：三日达&quot;, &quot;secret&quot;: &quot;GLOBEX-SHIP-INTERNAL&quot;},
]


def relevance(doc, query):
    return sum(1 for ch in set(query) if ch in doc[&quot;text&quot;])


# 反例：先在全库召回，再交给上层过滤；如果上层忘了过滤，就泄漏。
def naive_search(query, k=1):
    return sorted(DOCS, key=lambda d: -relevance(d, query))[:k]


# 修复：租户条件进入检索语句本身，先限定范围再排序。
def scoped_search(tenant, query, k=1):
    pool = [d for d in DOCS if d[&quot;tenant&quot;] == tenant]
    return sorted(pool, key=lambda d: -relevance(d, query))[:k]


print(&quot;[反例 1 · 先召回后过滤] query=退款政策&quot;)
hit = naive_search(&quot;退款政策&quot;)[0]
print(f&quot;  globex 请求 → 命中 {hit[&#39;id&#39;]}（tenant={hit[&#39;tenant&#39;]}，secret={hit[&#39;secret&#39;]}）← 跨租户泄漏&quot;)
hit = scoped_search(&quot;globex&quot;, &quot;退款政策&quot;)[0]
print(f&quot;  [修复] globex 请求 → 命中 {hit[&#39;id&#39;]}（tenant={hit[&#39;tenant&#39;]}）&quot;)

SHARED = {}


def uncached_answer(tenant, query):
    if tenant == &quot;acme&quot;:
        return &quot;订单 A-1001 已签收（acme 专用）&quot;
    return &quot;订单 B-2002 运输中（globex 专用）&quot;


def bad_answer(tenant, query):
    if query not in SHARED:
        SHARED[query] = uncached_answer(tenant, query)
    return SHARED[query]


print(&quot;\\n[反例 2 · 共享缓存只按 query 做 key]&quot;)
print(&quot;  acme   →&quot;, bad_answer(&quot;acme&quot;, &quot;我的订单到哪了&quot;))
print(&quot;  globex →&quot;, bad_answer(&quot;globex&quot;, &quot;我的订单到哪了&quot;), &quot;← 命中了 acme 的缓存&quot;)

SCOPED = {}


def cache_key(tenant, role, policy_version, query):
    digest = hashlib.sha256(query.encode(&quot;utf-8&quot;)).hexdigest()[:12]
    return (tenant, role, policy_version, digest)


def safe_answer(tenant, role, policy_version, query):
    key = cache_key(tenant, role, policy_version, query)
    rec = SCOPED.get(key)
    if rec is None:
        rec = {&quot;tenant&quot;: tenant, &quot;answer&quot;: uncached_answer(tenant, query)}
        SCOPED[key] = rec
    if rec[&quot;tenant&quot;] != tenant:      # 纵深防御：即使 key 拼错也拒绝返回
        raise PermissionError(&quot;cache tenant mismatch&quot;)
    return rec[&quot;answer&quot;]


print(&quot;\\n[修复 · key=(tenant, role, policy_version, sha256(query)[:12])]&quot;)
print(&quot;  acme   →&quot;, safe_answer(&quot;acme&quot;, &quot;agent&quot;, &quot;pol-2026.12&quot;, &quot;我的订单到哪了&quot;))
print(&quot;  globex →&quot;, safe_answer(&quot;globex&quot;, &quot;agent&quot;, &quot;pol-2026.12&quot;, &quot;我的订单到哪了&quot;))
print(&quot;  cache keys:&quot;, [k[0] for k in SCOPED])

purged = [k for k in list(SCOPED) if k[0] == &quot;acme&quot;]
for k in purged:
    del SCOPED[k]
print(f&quot;  [删除请求] 清除 acme 缓存 {len(purged)} 条；剩余键所属租户 {[k[0] for k in SCOPED]}&quot;)</code></pre><p>实际运行输出（2026-12-24，Python 3.12，仅标准库）：</p><pre><code>[反例 1 · 先召回后过滤] query=退款政策
  globex 请求 → 命中 acme-refund（tenant=acme，secret=ACME-REFUND-INTERNAL）← 跨租户泄漏
  [修复] globex 请求 → 命中 globex-refund（tenant=globex）

[反例 2 · 共享缓存只按 query 做 key]
  acme   → 订单 A-1001 已签收（acme 专用）
  globex → 订单 A-1001 已签收（acme 专用） ← 命中了 acme 的缓存

[修复 · key=(tenant, role, policy_version, sha256(query)[:12])]
  acme   → 订单 A-1001 已签收（acme 专用）
  globex → 订单 B-2002 运输中（globex 专用）
  cache keys: [&#39;acme&#39;, &#39;globex&#39;]
  [删除请求] 清除 acme 缓存 1 条；剩余键所属租户 [&#39;globex&#39;]</code></pre><p>输出说明了三件事。第一，检索的租户过滤必须在排序之前：naive 版本把 acme 的文档带进了 globex 的 top-1；修复版先限定 <code>tenant</code> 再排序，结果只可能是 globex 的文档。第二，缓存键缺 tenant 时，即使底层答案函数完全正确，也会串数据；修复版把租户、角色、策略版本与 query 哈希都放进键，并在返回前校验 payload 的租户，形成两层防线。第三，删除请求按租户前缀清除缓存后，acme 的键消失，globex 仍在；这比“等 TTL 自动过期”更符合删除承诺。Demo 没有展示向量索引、连接池、对象存储与日志，它们的边界应按表 1 同样验证；也没有演示真实认证与签名，<code>tenant</code> 参数在示例里是可信入参，生产环境必须从认证上下文注入。</p><h2 id="失效反例-一个缓存串了所有客户" tabindex="-1">失效反例：一个缓存串了所有客户 <a class="header-anchor" href="#失效反例-一个缓存串了所有客户" aria-label="Permalink to &quot;失效反例：一个缓存串了所有客户&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：为了省 token 加缓存，把 A 客户的订单答给了 B 客户</div><ul><li><strong>现象</strong>：某 SaaS 客服 Agent（构造案例）上线“相同问题缓存 10 分钟”的优化。上线一周后，B 客户客服截图显示，用户问“我的订单到哪了”，答案里出现了 A 客户的订单号、收货地址与手机号后四位。投诉升级到数据保护负责人。</li><li><strong>根因</strong>：缓存键只用了规范化后的问题文本；缓存值只存答案字符串，没有 tenant 与来源字段；测试环境只有一个租户，跨租户用例从未运行；日志里也看不到缓存命中时的租户归属。</li><li><strong>验证</strong>：用两个租户对同一问题连续请求，观察第二次是否命中同一缓存键；检查缓存值是否包含 tenant；审计最近 7 天缓存命中日志，按租户统计异常跨租户命中；确认答案里的订单号属于哪个租户。</li><li><strong>对策</strong>：缓存键加入 tenant、role、policy_version 与 query 哈希；payload 带 tenant 且返回前校验；策略变更与删除请求按租户清缓存；日志记录缓存键归属；把“同 query 两租户”加入回归测试并定期演练删除。</li></ul></div><p>第二类失效是“日志侧的泄漏”：为了排障，把完整 prompt 与响应写进共享日志平台，支持人员可全局搜索；某次客户投诉里，支持人员搜到另一客户的完整对话。根因不是检索，而是日志没有租户隔离与脱敏。对策是入口脱敏、tenant 字段必填、支持视图按租户授权、跨租户查询走审批与留痕。第三类是“删除不彻底”：主库删了，缓存键还在、向量索引仍能召回、备份里还有。删除必须按数据类别清单执行并验证召回为空，不能只看主库行数为 0。第四类是“驻留回退”：主区域故障时，自动把请求切到另一区域，导致数据落地到未承诺的区域；应失败关闭或只做经批准的灾难恢复切换。</p><h2 id="上线检查清单" tabindex="-1">上线检查清单 <a class="header-anchor" href="#上线检查清单" aria-label="Permalink to &quot;上线检查清单&quot;">​</a></h2><ol class="steps"><li><strong>画出数据流与共享面</strong>：列出认证、缓存、检索、数据库、对象存储、日志、密钥、队列，标明哪些组件同时承载多租户。</li><li><strong>固定 tenant 来源</strong>：tenant 与 user 只从认证上下文解析；所有对象读写做二次归属校验；默认拒绝未知租户。</li><li><strong>检查缓存键与值</strong>：键包含 tenant、角色、策略版本与 query 哈希；值带 tenant 与 TTL；支持按租户失效与删除。</li><li><strong>把过滤放进查询</strong>：检索、数据库、对象存储都在查询或策略层限定租户；返回对象再校验一次归属。</li><li><strong>做跨租户回归</strong>：同 query 两租户、跨 ID 读写、日志搜索、缓存命中、删除后召回、密钥吊销，逐项断言不泄漏。</li><li><strong>控制密钥与子处理者</strong>：租户级密钥或命名空间；确认模型与检索服务商的区域、留存与训练条款；密钥可吊销。</li><li><strong>列出驻留与删除清单</strong>：按数据类别覆盖副本、备份、日志与导出；删除有回执；区域故障失败关闭。</li><li><strong>审计与演练</strong>：记录跨租户支持访问；定期做删除演练与缓存清空演练；把事故补入回归集。</li></ol><p>多租户隔离没有“一次做完”的终点：每加一个缓存、一个索引、一个导出入口、一个后台任务，都可能开一条新路径。制度化做法是把“租户边界”列为设计评审的固定项（见 <a href="/agent/01-foundations/08-agent-design-doc.html">设计文档模板</a>），把跨租户测试放进发布门禁（见 <a href="/agent/08-reference/07-agent-launch-checklist.html">上线前检查清单</a>），并让数据驻留承诺与实际的区域配置、子处理者清单保持一致。需要更细的权限模型时，可结合 <a href="/agent/06-production/02-auth-multitenancy-permissions.html">认证、多租户与权限</a> 与 <a href="/agent/05-evaluation-safety/07-privacy-compliance.html">隐私与合规</a> 一起设计。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> NIST, <em>Zero Trust Architecture</em>, NIST SP 800-207, 2020。用于“每次访问都按身份、设备与策略动态授权”的零信任原则；本文将其落在 tenant 与资源归属校验上。</li><li><strong>[A]</strong> NIST, <em>Security and Privacy Controls for Information Systems and Organizations</em>, NIST SP 800-53 Rev. 5。用于对照信息流强制、边界保护与审计等控制族；此处只作映射，不逐条引用。</li><li><strong>[B]</strong> AWS Well-Architected Framework, <em>SaaS Lens</em>。用于对照 Silo、Pool、Bridge 等租户隔离模型与 SaaS 运营实践；具体实现因平台而异。</li><li><strong>[B]</strong> OWASP, <em>Top 10 for Large Language Model Applications</em>（2025 版），尤其是 Sensitive Information Disclosure 与 Vector and Embedding Weaknesses 条目。用于映射多租户检索与日志中的敏感信息风险。</li><li><strong>[A]</strong> Regulation (EU) 2016/679（GDPR）第 5、28、32 与 44–49 条，欧盟官方公报文本。用于数据最小化、处理者、安全与跨境传输的总体要求；具体适用需法务判断。</li><li><strong>[A]</strong> 《中华人民共和国个人信息保护法》（2021 年施行）第 38–40 条、第 47 条。用于跨境提供个人信息条件与删除情形的总体要求；具体适用以法务意见为准。</li><li><strong>[C]</strong> Ristenpart, T., Tromer, E., Shacham, H., &amp; Savage, S. (2009). “Hey, You, Get Off of My Cloud: Exploring Information Leakage in Third-Party Compute Clouds.” <em>CCS 2009</em>。用于说明共享资源侧的跨租户信息泄漏风险；原文研究虚拟化侧信道，不等同于 Agent 缓存泄漏，此处仅作风险类比。</li><li><strong>[D]</strong> 本文的 acme/globex 示例、缓存键结构、隔离模型对比与失效反例均为作者构造的工程算例，不代表真实客户、真实事故或某个云平台的实现。</li></ul><p>边界说明：截至 2026-12，上述法规与官方文档以最新发布版本为准；本文不构成法律意见，也不对任何云服务商或模型服务商的数据处理条款作担保。数据驻留、跨境传输、儿童数据、金融或医疗数据等要求因地区与行业差异很大，上线前需由法务、合规与客户合同共同确认。Demo 中的 <code>tenant</code> 是可信入参，未包含认证、签名、密钥管理与真实数据库权限；生产实现至少要把身份注入、行级安全、密钥轮换、日志脱敏与删除验证做成可测试的机制。若使用第三方缓存、向量数据库或可观测性平台，还需确认其多租户隔离、备份区域与删除接口是否满足承诺；以官方文档与合同为准。</p>`,44)])])}const h=e(r,[["render",d]]);export{p as __pageData,h as default};
