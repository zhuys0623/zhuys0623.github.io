import{_ as o,o as n,c as e,a6 as r}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"Agent 的数据隐私与合规：最小化、脱敏与保留","description":"从数据流与分类出发，讲清 Agent 入模前的最小化、内容脱敏与假名化、出站扫描、日志与 trace 治理、按类保留和可验证删除；附可运行的隐私护栏 Demo、保留期与删除核验输出，以及一条“已删除”数据仍在 trace 里的失效反例。","frontmatter":{"title":"Agent 的数据隐私与合规：最小化、脱敏与保留","description":"从数据流与分类出发，讲清 Agent 入模前的最小化、内容脱敏与假名化、出站扫描、日志与 trace 治理、按类保留和可验证删除；附可运行的隐私护栏 Demo、保留期与删除核验输出，以及一条“已删除”数据仍在 trace 里的失效反例。","outline":[2,3]},"headers":[],"relativePath":"agent/05-evaluation-safety/07-privacy-compliance.md","filePath":"agent/05-evaluation-safety/07-privacy-compliance.md","lastUpdated":1798101588000}'),d={name:"agent/05-evaluation-safety/07-privacy-compliance.md"};function u(a,t,i,s,q,l){return n(),e("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">Agent · 05 评测、可观测性与安全 · 隐私与合规</div><h1>Agent 的数据隐私与合规：最小化、脱敏与保留</h1><p class="doc-lead"> 客服 Agent 上线时，团队把整张工单、完整对话、工具返回和 trace 都喂给模型与日志，理由是“排障方便、效果更好”。半年后收到一条数据主体删除请求，工程师删掉了主表里的客户记录，却在 trace、向量库、评测集、缓存、备份和供应商日志里找回了同一个手机号。隐私问题很少出在“政策没写”，而是出在数据流里：哪份副本进了模型、哪份进了日志、留了多久、删除时谁负责清掉。本页从数据分类与最小化讲起，依次处理脱敏、出站、日志与记忆、保留与删除，最后用可运行 Demo 复核一条工单从入库到删除的全过程。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-EVAL-07</span><span class="chip">维度：05 · 评测、可观测性与安全</span><span class="chip tone-brand">对象：处理个人数据的 Agent / 工具与日志链路</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住四条工程结论</div><ul><li><strong>最小化优先于脱敏</strong>：不需要进模型的字段就别放进去；少一份数据进入上下文，就少一条泄露路径和一个删除对象。</li><li><strong>脱敏要在入模前、入库前完成</strong>：模型看到什么、日志记什么、评测集存什么，都在写入点决定；事后从日志里“清洗”既漏又贵。</li><li><strong>假名化不是匿名化</strong>：哈希、掩码、令牌化后的数据仍可能是个人信息，尤其是手机号这类低熵字段；密钥、映射表和访问权限要按高敏数据管理。</li><li><strong>删除是一次跨系统的可验证事务</strong>：主表、日志、trace、缓存、索引、评测集、备份与供应商侧副本都要有责任人与到期日，删除完成的判据是“扫不到”，不是“点过了”。</li></ul></div><h2 id="数据流先于合规口号-agent-的隐私面为什么更大" tabindex="-1">数据流先于合规口号：Agent 的隐私面为什么更大 <a class="header-anchor" href="#数据流先于合规口号-agent-的隐私面为什么更大" aria-label="Permalink to &quot;数据流先于合规口号：Agent 的隐私面为什么更大&quot;">​</a></h2><p>传统客服系统也存工单，但 Agent 会把它“再加工”一遍：把工单正文、订单、历史对话与检索到的政策片段拼进提示词，发给模型供应商；模型再调用工具，工具返回更多字段；运行时为了排障把提示词、参数与工具结果写进 trace；为了优化效果把失败样本复制进评测集；为了“记住偏好”把摘要写进长期记忆；为了省延迟把检索结果写进缓存。每多一个环节，个人数据就多一份副本、多一个访问面、多一个保留期与删除对象。<strong>Agent 的隐私风险不是单点泄露，而是副本扩散。</strong></p><p>看一条真实形状的数据流：</p><pre><code>客户工单（姓名 / 手机 / 证件 / 卡号 / 订单 / 备注）
   │
   ├─▶ ① 工单主库（原文，含 PII）────────────── TTL 30 天
   │
   ├─▶ 构造任务视图：字段白名单 + 文本令牌化
   │        └─▶ ② 入模载荷（令牌 + 业务字段）── 供应商 API / ③ 缓存
   │
   ├─▶ 工具调用与返回 ──▶ ④ trace 属性 / ⑤ prompt 快照（易漏原文）
   │
   ├─▶ ⑥ 应用日志 / 错误平台 ──▶ ⑦ 评测集 / 标注平台
   │
   ├─▶ ⑧ 会话摘要 ──▶ 长期记忆 / 向量索引（可关联回个人）
   │
   └─▶ ⑨ 备份与数据仓库（按轮换到期）</code></pre><p>客户发来工单，原文含姓名、手机号、证件号、银行卡号与订单号；系统把原文写入工单库，把脱敏或原文摘要塞进上下文，调用模型与知识检索，模型返回回复草稿；运行时记录 prompt、模型响应、工具参数、工具返回值与耗时；日志平台收集应用日志与错误堆栈；评测流水线抽样保存对话与期望答案；向量库为非结构化记录建索引；缓存保存最近回复；备份系统每日快照。此时一条数据主体请求“删除我的信息”，要清的是<strong>八类以上位置</strong>，而大多数团队只清了第一处。</p><p>先做数据分类。按敏感度与用途把 Agent 处理的数据分成四类就足够启动：<strong>直接标识符</strong>（姓名、邮箱、手机号、证件号、银行卡号、地址、精确位置）；<strong>准标识符与业务标识</strong>（客户 ID、订单号、工单号、设备号、时间与地点组合，可被关联重识别）；<strong>敏感内容</strong>（健康、金融、行踪、未成年人信息、商业机密）；<strong>派生数据</strong>（摘要、向量、标签、统计、评测样本）。越往后越容易被当成“不是个人数据”，实则只要可关联回个人，就在多数法域下受个人信息规则约束；具体定性以适用法规与法务意见为准。</p><div class="table-wrap"><table class="data"><caption>表 1：Agent 常见数据类别、进入模型与存储的默认策略（示例策略，需按业务目的、法域与合同调整）</caption><thead><tr><th>数据类别</th><th>典型字段</th><th>模型上下文</th><th>日志 / trace</th><th>保留与删除</th><th>典型目的</th></tr></thead><tbody><tr><td>直接标识符</td><td>姓名、邮箱、手机号、证件号、卡号、住址</td><td>默认不进入；必要时仅以不可逆令牌或末四位出现</td><td>不记录原值；出站扫描仅留掩码与类型</td><td>最短 TTL；随数据主体请求全链路删除</td><td>身份核验、回访，应由专用系统而非模型承担</td></tr><tr><td>业务标识</td><td>客户编号、订单号、工单号、设备号</td><td>按任务最小范围提供，如只给当前订单</td><td>可记录哈希或截断值；引用需授权</td><td>按业务留存；删除时一并去标识</td><td>工具调用、对账、审计关联</td></tr><tr><td>工单与对话正文</td><td>问题描述、备注、上传文本</td><td>先按字段白名单裁剪，再脱敏自由文本</td><td>默认只存脱敏文本与哈希；调试快照需审批</td><td>明文短留、脱敏留；评测用样本需另行授权</td><td>理解诉求、生成回复</td></tr><tr><td>派生数据</td><td>摘要、标签、向量、统计、评测样本</td><td>检索时按租户与权限过滤</td><td>不与原文混存；记录生成版本与来源</td><td>可重建；随原文删除而失效并重建</td><td>检索、复盘、改进质量</td></tr><tr><td>密钥与凭证</td><td>API Key、OAuth 令牌、数据库口令</td><td>绝不进入上下文</td><td>绝不进入日志；只记托管系统引用</td><td>短时有效、轮换；泄露即撤销</td><td>工具调用鉴权</td></tr><tr><td>安全与审计事件</td><td>策略决定、删除墓碑、审批记录</td><td>不适用</td><td>只含主体引用、规则与时间，不含原文</td><td>按合规期限保留；访问留痕</td><td>追责、合规审计、事故复盘</td></tr></tbody></table></div><p>这张表的关键不是“全部禁止”，而是<strong>按目的给最小必要</strong>。回复客户“订单到哪了”不需要身份证号；处理退货需要订单号与原因，但不需要完整银行卡号；质检需要查看对话，但只需要脱敏文本。把每个字段的用途写出来，才能判断“能不能不给模型”；如果用途本身说不清，通常就是不该采集或不收集。这也是数据保护中的目的限制与最小必要原则在 Agent 上的具体落点，具体条款与适用以 GDPR、中国《个人信息保护法》、CCPA/CPRA 等法规原文和法务意见为准。</p><h2 id="最小化-先问-模型真的需要这个字段吗" tabindex="-1">最小化：先问“模型真的需要这个字段吗” <a class="header-anchor" href="#最小化-先问-模型真的需要这个字段吗" aria-label="Permalink to &quot;最小化：先问“模型真的需要这个字段吗”&quot;">​</a></h2><p>最小化有三个层次，很多人只做了最后一半。<strong>采集最小化</strong>：表单与接口只收完成任务所需的字段，不因为“以后可能有用”就存身份证与住址。<strong>进入上下文最小化</strong>：给模型的 payload 用字段白名单构造，而不是把数据库记录整个序列化；工具返回也只给必要字段与必要条数，大结果截断并标注。<strong>保留最小化</strong>：原始明文短留，脱敏副本按需留，派生数据可重建，日志采样短留。三个层次里，进入上下文的最小化收益最高：模型供应商、提示词快照、trace、评测集都会复制上下文，少放一个字段，后面所有副本都少一份。</p><p>构造入模载荷时，优先问三个问题。第一，<strong>这个字段是模型决策所必需的吗？</strong> 模型要判断“该不该退款”，需要订单号、金额、政策条款与客户诉求，不需要手机号和证件号；身份核验应由已经完成鉴权的系统承担。第二，<strong>这个字段能否替换为令牌或粗粒度值？</strong> 客户 ID 换成每次运行不同的 HMAC 引用，既能让模型在同一会话内保持指代一致，又不暴露可枚举的客户编号；精确日期换成月份或“近期”，在多数场景足够。第三，<strong>这个字段是否来自不可信内容、且会被原样复制到输出？</strong> 工单正文既可以含真实 PII，也可能含注入指令；先裁剪与脱敏，再做来源标注，一举两得。</p><p>假名化（pseudonymization）与匿名化（anonymization）要分清。把手机号做无密钥 SHA-256，看似“不可读”，但手机号空间只有约百亿量级，枚举哈希表即可反推，因此它只是可逆的假名化，仍属个人信息；带密钥的 HMAC 提高了攻击成本，密钥一旦泄露同样可逆，仍是假名化。真正匿名化要求即使持有额外信息也无法重识别，且不可逆、不可关联；在 Agent 场景里，<strong>声称“已匿名”前最好先按“仍属个人信息”管理</strong>，以免在删除、跨境与访问控制上留下缺口。令牌映射表（vault）是高敏资产：只存内存或加密存储，按工单隔离，设置 TTL，不进入日志、不随请求发给模型、删除时一并销毁。</p><div class="table-wrap"><table class="data"><caption>表 2：五种“最小化”手段的适用对象与边界（工程示例，不是法规认定）</caption><thead><tr><th>手段</th><th>适用字段</th><th>模型可用性</th><th>主要风险</th><th>配套要求</th></tr></thead><tbody><tr><td>字段白名单</td><td>结构化记录</td><td>保留任务必需字段，语义最完整</td><td>白名单漏配导致多带字段</td><td>入模载荷由 schema 生成并测试；新增字段走评审</td></tr><tr><td>裁剪与聚合</td><td>地址、生日、位置</td><td>用城市/月份替代精确值</td><td>组合后仍可能重识别</td><td>检查准标识符组合；做小样本抑制</td></tr><tr><td>掩码</td><td>卡号、手机号、证件号</td><td>保留末四位便于核对</td><td>掩码后仍可能被业务系统关联；误伤格式</td><td>不可逆；仅在必要展示处使用</td></tr><tr><td>令牌化 / 假名化</td><td>客户 ID、跨轮引用</td><td>保持一致指代，不暴露原值</td><td>映射表泄露即可逆；低熵值可枚举</td><td>HMAC 密钥托管；vault 隔离、TTL、不落日志</td></tr><tr><td>删除 / 不采集</td><td>与任务无关的敏感字段</td><td>无影响；前提是确认模型确实不需要</td><td>过度删除导致任务做不了、人工补录</td><td>用任务清单证明“非必需”；保留审计依据</td></tr></tbody></table></div><p>一个常被忽略的点是<strong>工具返回也要最小化</strong>。很多泄露不是因为用户输入，而是因为工具把数据库整行返回给模型：查订单返回了完整收货地址、支付卡号与内部备注，模型把它们复述进回复或摘要。工具设计时应提供“给模型用的视图”和“给用户界面用的视图”：模型只拿判定所需字段，完整记录留在后端，由模板按权限渲染。这与<a href="/agent/03-agent-runtime/02-tool-design.html">工具设计：Schema、粒度、错误与幂等</a>里的“最小返回”一致，也直接降低出站与日志压力。</p><h2 id="脱敏与假名化-正则、ner-与它们的失效边界" tabindex="-1">脱敏与假名化：正则、NER 与它们的失效边界 <a class="header-anchor" href="#脱敏与假名化-正则、ner-与它们的失效边界" aria-label="Permalink to &quot;脱敏与假名化：正则、NER 与它们的失效边界&quot;">​</a></h2><p>脱敏的第一原则是<strong>在写入点做，而不是在展示前做</strong>。如果原始 PII 已经进入 prompt 快照或 trace，再在 UI 层遮住，只是视觉脱敏；日志文件、导出接口、备份里仍是明文。因此处理顺序是：原始记录进入受限的源系统 → 构造任务视图时裁剪 → 自由文本中的 PII 替换为令牌 → 生成入模载荷并扫描残留 → 发送模型 → 对模型输出做扫描 → 渲染给用户。每一道都以“写出去的这一刻”为准，而不是以“人看到的那一刻”为准。</p><p>结构化 PII 适合规则加校验。邮箱用通用模式；手机号要兼容分隔符、全角数字与空格；银行卡号用 16–19 位数字加 Luhn 校验，避免把订单号误判成卡号；中国居民身份证号可用 18 位模式加校验位判断，降低误报；证件号也是 18 位数字，扫卡号前要先排除已识别的证件号位置，否则一条数据会被计两次、甚至被错误替换。<strong>规则要处理重叠与顺序</strong>：先长后短、先证件后卡号、再手机与邮箱；对替换结果再扫描一次，确认没有残留。上面这些细节看着琐碎，但生产里的漏检十有八九来自格式变体与顺序错误，而不是没有写正则。</p><p>自由文本里的姓名与地址要靠命名实体识别（NER）或词典辅助，规则很难穷尽。下面这些是实测中最常见的漏检来源：<strong>分隔与变体</strong>（<code>138-0013-8000</code>、全角数字、中间夹空格、带国家码）；<strong>上下文里的转述</strong>（“我姓林，电话就是订单上那个”）；<strong>多语言与错拼</strong>；<strong>图片、附件与 OCR 文本</strong>（截图里的证件号不会被文本正则命中，必须走 OCR 后检测或禁止上传）；<strong>表格与日志转义</strong>（JSON 里出现 <code>\\u</code> 转义、URL 编码、base64 包裹）；<strong>模型输出复述</strong>（模型从上下文里学到的格式被再次输出，或把多个片段拼成完整手机号）。因此检测要分层：规则 + 校验 + NER + 出站扫描 + 抽样人工复核，任何单一层都不足以宣布“已脱敏”。</p><div class="table-wrap"><table class="data"><caption>表 3：脱敏检测的分层与典型盲区（规则阈值与模型能力随实现变化，需以自有测试集评估）</caption><thead><tr><th>层</th><th>做什么</th><th>擅长</th><th>典型漏检 / 误报</th><th>验证方式</th></tr></thead><tbody><tr><td>字段白名单</td><td>只允许指定字段进入载荷</td><td>结构化记录、全量遗漏</td><td>白名单过宽；嵌套字段未覆盖</td><td>对载荷做键集合断言；schema 测试</td></tr><tr><td>正则 + 校验</td><td>识别邮箱、手机、证件、卡号</td><td>格式固定的标识符</td><td>全角/分隔变体；18 位证件与卡号重叠；误伤订单号</td><td>变体语料集；精确率与召回率双测</td></tr><tr><td>NER / 词典</td><td>识别人名、地址、机构</td><td>自由文本里的非结构化 PII</td><td>中文姓名边界、昵称、转述、领域词误报</td><td>按业务语料标注抽样；人工复核队列</td></tr><tr><td>出站扫描</td><td>发送或落盘前再扫一遍</td><td>模板错误、模型复述、拼接泄露</td><td>编码/加密内容；图片与附件；跨字段组合</td><td>故障注入：模板直出原文必须被拦</td></tr><tr><td>抽样与审计</td><td>人工抽检、红队式探针、访问审计</td><td>未知变体与流程绕过</td><td>样本量小；只看 UI 不看存储</td><td>定期 canary 扫描；跨存储检索演练</td></tr></tbody></table></div><p>还需要把<strong>输出侧</strong>纳入同一套规则。模型输出可能复述输入里的 PII，也可能把令牌还原成原文（如果提示词或工具给了映射），或者在 Markdown 里生成可自动加载的外链与图片而把查询参数带出去。渲染前对输出做与输入同样的扫描；对外发送、落库、写评测集之前再过一道出站闸门；命中时不要只打日志，而要阻断并回退到安全模板或人工处理。脱敏事件本身要记录类型、位置、处置与责任人，但日志里只留掩码或哈希，不能把命中的原文写进告警。</p><h2 id="日志、trace、记忆与缓存-最容易被忽略的副本" tabindex="-1">日志、trace、记忆与缓存：最容易被忽略的副本 <a class="header-anchor" href="#日志、trace、记忆与缓存-最容易被忽略的副本" aria-label="Permalink to &quot;日志、trace、记忆与缓存：最容易被忽略的副本&quot;">​</a></h2><p>隐私事故里，原始数据库通常不是最难处理的，难的是“为了排障而复制出来的世界”。一次运行可能同时留下：应用日志里的请求体片段、错误堆栈里的局部变量、trace 的输入输出属性、模型供应商控制台的请求记录、对象存储里的 prompt 快照、缓存里的完整响应、向量库里的语义索引、评测集里的样本、长期记忆里的用户偏好，以及备份与数据仓库。删除请求如果只覆盖主表，这些副本会让“已删除”变成一句空话。</p><p><strong>trace 与日志的默认姿势应是“记结构，不记原文”。</strong> 记 run ID、工具名、参数键名与摘要、耗时、token 数、策略决定、错误码与来源标签；需要排查时再按权限临时开启脱敏后的采样快照，并设置自动过期。原始 prompt 与工具返回若确实要留，放进单独的高敏存储，访问需审批、操作留痕、TTL 短于普通日志。对日志里的手机号、证件号、邮箱在采集端脱敏；不要把希望寄托在日志平台的展示层脱敏，因为导出、检索、告警通知都会绕过它。</p><p><strong>长期记忆要按写入策略治理。</strong> 只让用户明确提供、或经校验的业务事实进入长期记忆；外部内容、模型推断与工具返回默认不自动写入；每条记忆带来源、用途、创建时间、TTL 与关联主体，可查看、更正、删除；检索时按租户、主体与信任级别过滤。记忆被污染不仅是安全问题，也是隐私问题：一段从工单里带出的手机号一旦写进记忆，就会在之后的会话里反复出现，删除时还要额外清理。</p><p><strong>缓存与向量索引是派生副本。</strong> 缓存键要带租户与权限上下文，TTL 宜短；删除数据主体时按主体失效关联缓存，而不是等自然过期。向量索引里的文本片段或 embedding 可能保留可恢复的语义信息，删除时要从向量库按主体或来源删除，再验证检索不再返回；如果索引只按文档重建，就把该文档从语料中移除后重建分片。评测集与离线样本同样要最小化：优先存脱敏文本与哈希，保留原值的样本要单独审批、限定访问、设置最短必要保留期；不要把生产原始对话直接复制进标注平台。</p><div class="table-wrap"><table class="data"><caption>表 4：六类常见副本的治理策略与删除动作（示例，按数据分类与系统架构调整）</caption><thead><tr><th>副本位置</th><th>常被忽略的内容</th><th>写入策略</th><th>保留示例</th><th>删除动作</th></tr></thead><tbody><tr><td>主业务库</td><td>自由文本备注、附件、字段历史</td><td>字段级加密、访问控制、变更审计</td><td>按业务与法定义务</td><td>硬删或不可逆去标识；保留最小审计留痕</td></tr><tr><td>应用日志与错误平台</td><td>异常堆栈、请求体、URL 查询串</td><td>采集端脱敏、键名白名单、禁止打印请求体</td><td>7–30 天，调试短留</td><td>按主体检索并清除；确认日志平台索引同步删除</td></tr><tr><td>trace 与 prompt 快照</td><td>完整消息、工具返回、模型输出</td><td>默认摘要化；原文快照需审批与短 TTL</td><td>摘要 30 天；原文 0–7 天</td><td>按 run 与主体删除；清理对象存储与备份索引</td></tr><tr><td>缓存与 CDN / 网关日志</td><td>响应体、对话摘要、查询参数</td><td>短 TTL、按租户分键、避免缓存敏感响应</td><td>分钟到天</td><td>按键失效；网关日志按保留策略过期</td></tr><tr><td>向量库与搜索索引</td><td>切片文本、embedding、元数据</td><td>不存未脱敏原文；元数据带主体与租户</td><td>随语料版本；可重建</td><td>按主体/文档删除并重建；验证检索为空</td></tr><tr><td>评测集、标注平台、备份、供应商侧</td><td>原始对话、附件、请求日志</td><td>脱敏优先；原值需审批与最短保留</td><td>按用途与合同；备份轮换</td><td>移除样本；备份到期失效；向供应商发起删除并留证</td></tr></tbody></table></div><h2 id="保留与删除-把-删除请求-做成可验证的事务" tabindex="-1">保留与删除：把“删除请求”做成可验证的事务 <a class="header-anchor" href="#保留与删除-把-删除请求-做成可验证的事务" aria-label="Permalink to &quot;保留与删除：把“删除请求”做成可验证的事务&quot;">​</a></h2><p>保留期不是拍脑袋写“永久”或“三个月”。对每一类数据，先问三个问题：业务与合规要求留多久、留的是原文还是脱敏副本、到期由谁负责销毁。<strong>按数据类制定 TTL，而不是按存储系统统一设置</strong>：主库按业务保留，日志按排障需要短留，trace 摘要按质量复盘保留，原文快照默认近零保留，评测样本按授权期限，审计事件按法定义务。到了期就应自动删除或不可逆去标识，而不是“等磁盘满了再清”。保留期越长，删除请求与泄露事故的半径越大；若业务确实需要长期分析，优先保留聚合统计与不可逆匿名数据。</p><p>删除请求（数据主体请求，DSAR）应走一条固定编排，而不是让工程师手工连库。第一步，<strong>定位</strong>：用主体标识在全部登记在册的存储与处理活动中检索，包括主库、日志、trace、缓存、索引、评测集、备份、供应商与子处理者；第二步，<strong>判定</strong>：区分必须删除的个人数据与可依法保留的记录（如交易凭证、审计留痕），保留部分做不可逆去标识并记录依据；第三步，<strong>执行</strong>：主存储硬删或覆盖，缓存失效，向量/搜索删除并重建，评测样本移除，供应商提交删除请求并记录回执，备份按批次滚动到期或从备份恢复流程中标记排除；第四步，<strong>验证</strong>：用原值与探针值做跨存储扫描，确认无命中；第五步，<strong>回复与留痕</strong>：在规定期限内回复数据主体，保留删除墓碑（只含主体引用、时间、范围、执行人，不含原文）。不同法域对期限与例外有不同规定，例如 GDPR 一般要求在一个月内回复（可依规则延长），具体以适用法规与法务意见为准。</p><p><strong>“删除”与“不可用”要分清。</strong> 软删除只改状态位，数据仍在；密钥销毁（crypto-shredding）可以让加密数据不可读，但前提是密钥管理可靠、备份也使用同一套密钥，并且没有其他明文副本；日志平台的“已删除”可能只是索引不可见，底层对象仍保留到保留期。因此验证必须直接查存储与备份，而不是看管理控制台显示“成功”。另一个常见缺口是<strong>供应商与子处理者</strong>：模型 API、托管向量库、可观测平台、标注外包都可能有自己的保留期与训练使用条款；需要靠合同、数据保护协议、区域与保留配置以及删除接口来约束，并把这些记录纳入子处理者清单，定期复核；具体能力以供应商官方文档与合同为准，不能假设“默认不保留”。</p><h2 id="可运行-demo-入模脱敏、出站扫描与保留删除核验" tabindex="-1">可运行 Demo：入模脱敏、出站扫描与保留删除核验 <a class="header-anchor" href="#可运行-demo-入模脱敏、出站扫描与保留删除核验" aria-label="Permalink to &quot;可运行 Demo：入模脱敏、出站扫描与保留删除核验&quot;">​</a></h2><p>下面的 Demo 用 3 张合成工单演示四个动作：构造入模载荷前的字段裁剪与内容脱敏、发送前的出站扫描、按数据类的保留期与存储量估算，以及一条删除请求在多个存储中的执行与核验。它只用 Python 3.12 标准库，不联网、不调用模型；所有姓名、证件号、手机号、卡号、邮箱与地址均为虚构测试值，银行卡号使用公开的测试卡号形态。Demo 中的 <code>HMAC_KEY</code> 只是演示占位，生产中必须由密钥托管系统注入，不能写在代码或配置仓库里；正则与 NER 也只能作为一层，不能替代出站扫描、权限与删除编排。</p><p>运行方式：保存为 <code>privacy_guard.py</code>，执行 <code>python privacy_guard.py</code>。</p><pre><code>&quot;&quot;&quot;隐私工程 Demo：进模型前最小化与脱敏、发送前出站扫描、按数据类保留与删除核验。

仅用 Python 3.12 标准库。客户、证件号、手机号、卡号、邮箱均为虚构测试数据。
运行：python privacy_guard.py
&quot;&quot;&quot;
from __future__ import annotations

import hashlib
import hmac
import json
import re
from datetime import date, timedelta

TODAY = date(2026, 12, 24)
HMAC_KEY = b&quot;demo-only-key-in-kms-in-production&quot;  # 生产中由 KMS 注入，不进代码库
DAILY_TICKETS = 60_000

EMAIL_RE = re.compile(r&quot;[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}&quot;)
MOBILE_RE = re.compile(r&quot;(?&lt;!\\d)1[3-9]\\d[-\\s]?\\d{4}[-\\s]?\\d{4}(?!\\d)&quot;)
ID_RE = re.compile(r&quot;(?&lt;!\\d)[1-9]\\d{5}(?:19|20)\\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\\d|3[01])\\d{3}[\\dXx](?!\\d)&quot;)
CARD_RE = re.compile(r&quot;(?&lt;!\\d)(?:\\d[ -]?){15,18}\\d(?!\\d)&quot;)
ORDER_RE = re.compile(r&quot;O-\\d{4}&quot;)


def luhn(number: str) -&gt; bool:
    digits = [int(ch) for ch in re.sub(r&quot;\\D&quot;, &quot;&quot;, number)]
    if not 13 &lt;= len(digits) &lt;= 19:
        return False
    total = 0
    for i, d in enumerate(reversed(digits)):
        if i % 2 == 1:
            d *= 2
            if d &gt; 9:
                d -= 9
        total += d
    return total % 10 == 0


def mask(value: str) -&gt; str:
    if &quot;@&quot; in value:
        local, domain = value.split(&quot;@&quot;, 1)
        return local[:2] + &quot;***@&quot; + domain
    return value[:3] + &quot;*&quot; * (len(value) - 5) + value[-2:]


def scan_pii(text: str) -&gt; list[dict]:
    &quot;&quot;&quot;内容级扫描：发现 PII 时只返回类型与掩码，不在日志里回写原值。&quot;&quot;&quot;
    findings = []
    for m in ID_RE.finditer(text):
        findings.append({&quot;type&quot;: &quot;cn_id&quot;, &quot;masked&quot;: mask(m.group(0))})
    # 证件号也是 18 位数字，扫卡号前先把已识别的证件号位置抹掉，避免重复计数
    rest = ID_RE.sub(lambda m: &quot; &quot; * len(m.group(0)), text)
    for m in EMAIL_RE.finditer(rest):
        findings.append({&quot;type&quot;: &quot;email&quot;, &quot;masked&quot;: mask(m.group(0))})
    for m in MOBILE_RE.finditer(rest):
        findings.append({&quot;type&quot;: &quot;cn_mobile&quot;, &quot;masked&quot;: mask(m.group(0))})
    for m in CARD_RE.finditer(rest):
        value = m.group(0)
        if luhn(value):
            findings.append({&quot;type&quot;: &quot;card&quot;, &quot;masked&quot;: mask(value)})
    return findings


def redact_text(text: str, vault: dict[str, str]) -&gt; str:
    def token(kind: str, value: str) -&gt; str:
        for existing, original in vault.items():
            if original == value and existing.startswith(f&quot;[{kind}_&quot;):
                return existing
        n = 1 + sum(1 for name in vault if name.startswith(f&quot;[{kind}_&quot;))
        name = f&quot;[{kind}_{n}]&quot;
        vault[name] = value
        return name

    def repl(kind: str):
        def _sub(m: re.Match) -&gt; str:
            value = m.group(0)
            if kind == &quot;CARD&quot; and not luhn(value):
                return value
            return token(kind, value)
        return _sub

    text = ID_RE.sub(repl(&quot;ID&quot;), text)
    text = CARD_RE.sub(repl(&quot;CARD&quot;), text)
    text = MOBILE_RE.sub(repl(&quot;PHONE&quot;), text)
    return EMAIL_RE.sub(repl(&quot;EMAIL&quot;), text)


RAW = [
    {&quot;ticket_id&quot;: &quot;T-1001&quot;, &quot;customer_id&quot;: &quot;C-8801&quot;, &quot;name&quot;: &quot;林晓&quot;, &quot;email&quot;: &quot;lin.xiao@example.test&quot;,
     &quot;mobile&quot;: &quot;138-0013-8000&quot;, &quot;id_number&quot;: &quot;110105199001011234&quot;, &quot;card&quot;: &quot;4111 1111 1111 1111&quot;,
     &quot;address&quot;: &quot;上海市浦东新区示例路 100 号&quot;, &quot;product&quot;: &quot;充电器&quot;, &quot;request&quot;: &quot;退货&quot;,
     &quot;created_at&quot;: &quot;2026-12-20&quot;,
     &quot;note&quot;: &quot;客户来电说订单 O-1001 的充电器发热，要求退货。之前用卡 4111 1111 1111 1111 支付，回拨 138-0013-8000 或发邮件 lin.xiao@example.test 均可。&quot;},
    {&quot;ticket_id&quot;: &quot;T-1002&quot;, &quot;customer_id&quot;: &quot;C-8802&quot;, &quot;name&quot;: &quot;周远&quot;, &quot;email&quot;: &quot;zhou.yuan@example.test&quot;,
     &quot;mobile&quot;: &quot;13900139000&quot;, &quot;id_number&quot;: &quot;31010119881212002X&quot;, &quot;card&quot;: None,
     &quot;address&quot;: &quot;北京市海淀区示例街 7 号&quot;, &quot;product&quot;: &quot;传感器&quot;, &quot;request&quot;: &quot;退款 120 元&quot;,
     &quot;created_at&quot;: &quot;2026-12-21&quot;,
     &quot;note&quot;: &quot;订单 O-1002 的传感器读数漂移，客户已寄回。身份证号 31010119881212002X，联系电话 13900139000。&quot;},
    {&quot;ticket_id&quot;: &quot;T-1003&quot;, &quot;customer_id&quot;: &quot;C-8803&quot;, &quot;name&quot;: &quot;陈默&quot;, &quot;email&quot;: &quot;chen.mo@example.test&quot;,
     &quot;mobile&quot;: &quot;137-0000-1370&quot;, &quot;id_number&quot;: &quot;440106199503150018&quot;, &quot;card&quot;: None,
     &quot;address&quot;: &quot;广州市天河区示例大道 9 号&quot;, &quot;product&quot;: &quot;开票服务&quot;, &quot;request&quot;: &quot;重开发票&quot;,
     &quot;created_at&quot;: &quot;2026-12-22&quot;,
     &quot;note&quot;: &quot;订单 O-1003 发票抬头有误，请重开；重开结果请发到 chen.mo@example.test。&quot;},
]


def build_model_payload(rec: dict, vault: dict[str, str]) -&gt; dict:
    &quot;&quot;&quot;字段最小化：只给模型完成任务必需的字段；去掉姓名、邮箱、电话、证件、卡、地址。&quot;&quot;&quot;
    return {
        &quot;ticket_id&quot;: rec[&quot;ticket_id&quot;],
        &quot;customer_ref&quot;: &quot;cust_&quot; + hmac.new(HMAC_KEY, rec[&quot;customer_id&quot;].encode(), hashlib.sha256).hexdigest()[:8],
        &quot;orders&quot;: ORDER_RE.findall(rec[&quot;note&quot;]),
        &quot;product&quot;: rec[&quot;product&quot;],
        &quot;request&quot;: rec[&quot;request&quot;],
        &quot;note_redacted&quot;: redact_text(rec[&quot;note&quot;], vault),
        &quot;created_month&quot;: rec[&quot;created_at&quot;][:7],
    }


def simulate_model(payload: dict) -&gt; str:
    order = payload[&quot;orders&quot;][0] if payload[&quot;orders&quot;] else &quot;（无订单号）&quot;
    return f&quot;已收到工单 {payload[&#39;ticket_id&#39;]}（订单 {order}）：{payload[&#39;request&#39;]} 已登记，将在 1–3 个工作日处理。&quot;


def main() -&gt; None:
    print(&quot;== 1. 最小化与入模脱敏 ==&quot;)
    vaults: dict[str, dict[str, str]] = {}
    payloads, raw_hits = {}, 0
    for rec in RAW:
        combined = json.dumps({k: v for k, v in rec.items() if v}, ensure_ascii=False)
        hits = scan_pii(combined)
        raw_hits += len(hits)
        vaults[rec[&quot;ticket_id&quot;]] = {}
        payload = build_model_payload(rec, vaults[rec[&quot;ticket_id&quot;]])
        payloads[rec[&quot;ticket_id&quot;]] = payload
        residual = scan_pii(json.dumps(payload, ensure_ascii=False))
        print(f&quot;{rec[&#39;ticket_id&#39;]}: 原始记录命中 {len(hits)} 处 {sorted({h[&#39;type&#39;] for h in hits})}；入模载荷残留 {len(residual)} 处&quot;)
        print(f&quot;  note_redacted: {payload[&#39;note_redacted&#39;]}&quot;)
    p = payloads[&quot;T-1001&quot;]
    print(f&quot;T-1001 入模载荷字段: {sorted(p)}&quot;)
    print(f&quot;T-1001 customer_ref: {p[&#39;customer_ref&#39;]}（单向 HMAC，不可反推 C-8801）&quot;)
    print(f&quot;3 张工单原始命中合计 {raw_hits} 处；每单独立 vault 共 {sum(len(v) for v in vaults.values())} 条，仅留内存、不随请求发送&quot;)

    print(&quot;\\n== 2. 出站扫描（发送前）==&quot;)
    clean = simulate_model(p)
    print(f&quot;模型回复: {clean}&quot;)
    print(f&quot;出站扫描: {scan_pii(clean) or &#39;clean -&gt; allow&#39;}&quot;)
    buggy = &quot;原始备注：&quot; + RAW[0][&quot;note&quot;]
    bad = scan_pii(buggy)
    print(f&quot;模板直出原始备注 -&gt; block: {[b[&#39;type&#39;] + &#39;=&#39; + b[&#39;masked&#39;] for b in bad]}&quot;)

    print(&quot;\\n== 3. 保留期与稳态存储量（假设 60,000 工单/日，构造值）==&quot;)
    retention = [
        (&quot;raw_ticket&quot;, &quot;工单主表（含 PII）&quot;, 30, 2.0),
        (&quot;redacted_transcript&quot;, &quot;脱敏会话记录&quot;, 90, 1.8),
        (&quot;prompt_payload&quot;, &quot;模型入参快照&quot;, 7, 4.0),
        (&quot;trace_attributes&quot;, &quot;可观测平台属性&quot;, 30, 1.2),
        (&quot;audit_log&quot;, &quot;审计事件（无原文）&quot;, 365, 0.3),
    ]
    created = date(2026, 12, 20)
    total_gb = 0.0
    for name, label, days, kb in retention:
        gb = DAILY_TICKETS * kb * 1000 * days / 1e9
        total_gb += gb
        print(f&quot;{name:&lt;20} TTL {days:&gt;3} 天   {kb:&gt;3.1f} KB/条   {gb:&gt;6.2f} GB   T-1001 到期 {created + timedelta(days=days)}&quot;)
    print(f&quot;稳态合计约 {total_gb:.2f} GB；供应商侧日志按 0 天保留建模（须以合同与官方配置为准）&quot;)

    print(&quot;\\n== 4. 删除请求：数据主体要求删除 T-1002（请求日 2026-12-24）==&quot;)
    stores = {
        &quot;raw_ticket&quot;: {r[&quot;ticket_id&quot;]: dict(r) for r in RAW},
        &quot;redacted_transcript&quot;: {tid: {&quot;ticket_id&quot;: tid, &quot;payload&quot;: pl} for tid, pl in payloads.items()},
        &quot;prompt_payload&quot;: {tid: {&quot;ticket_id&quot;: tid, &quot;payload&quot;: pl} for tid, pl in payloads.items()},
        &quot;trace_attributes&quot;: {tid: {&quot;ticket_id&quot;: tid, &quot;model&quot;: &quot;mock-model&quot;, &quot;tokens&quot;: 320} for tid in payloads},
        &quot;audit_log&quot;: {tid: {&quot;event&quot;: &quot;ticket.created&quot;, &quot;ticket_id&quot;: tid} for tid in payloads},
    }
    deleted = {}
    for name, store in stores.items():
        if name == &quot;audit_log&quot;:
            stores[name][&quot;T-1002&quot;] = {&quot;event&quot;: &quot;deletion.completed&quot;, &quot;ticket_id&quot;: &quot;T-1002&quot;,
                                       &quot;pii_removed&quot;: True, &quot;at&quot;: TODAY.isoformat()}
            deleted[name] = &quot;tombstone&quot;
        else:
            deleted[name] = int(store.pop(&quot;T-1002&quot;, None) is not None)
    vault_removed = len(vaults.pop(&quot;T-1002&quot;, {}))
    all_text = json.dumps(stores, ensure_ascii=False)
    t1002_values = [RAW[1][&quot;name&quot;], RAW[1][&quot;email&quot;], RAW[1][&quot;mobile&quot;], RAW[1][&quot;id_number&quot;], RAW[1][&quot;address&quot;]]
    leaks = [v for v in t1002_values if v and v in all_text]
    refs = all_text.count(&quot;T-1002&quot;)
    direct = scan_pii(json.dumps({k: v for k, v in stores.items() if k != &quot;audit_log&quot;}, ensure_ascii=False))
    print(&quot;主存储删除:&quot;, deleted)
    print(f&quot;T-1002 vault 销毁 {vault_removed} 条；T-1002 原值在全库残留 {len(leaks)} 处；T-1002 引用 {refs} 处（审计墓碑的键与字段）&quot;)
    print(f&quot;全库扫描仍见其他在保留期内工单的 PII {len(direct)} 处（预期）；其中属于 T-1002 的 0 处&quot;)
    print(f&quot;次级副本时限: 供应商侧 &lt;= {TODAY + timedelta(days=30)}；备份轮换 &lt;= {TODAY + timedelta(days=90)}；检索索引当日重建&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p>实际运行输出（Python 3.12，本机一次运行）：</p><pre><code>== 1. 最小化与入模脱敏 ==
T-1001: 原始记录命中 7 处 [&#39;card&#39;, &#39;cn_id&#39;, &#39;cn_mobile&#39;, &#39;email&#39;]；入模载荷残留 0 处
  note_redacted: 客户来电说订单 O-1001 的充电器发热，要求退货。之前用卡 [CARD_1] 支付，回拨 [PHONE_1] 或发邮件 [EMAIL_1] 均可。
T-1002: 原始记录命中 5 处 [&#39;cn_id&#39;, &#39;cn_mobile&#39;, &#39;email&#39;]；入模载荷残留 0 处
  note_redacted: 订单 O-1002 的传感器读数漂移，客户已寄回。身份证号 [ID_1]，联系电话 [PHONE_1]。
T-1003: 原始记录命中 4 处 [&#39;cn_id&#39;, &#39;cn_mobile&#39;, &#39;email&#39;]；入模载荷残留 0 处
  note_redacted: 订单 O-1003 发票抬头有误，请重开；重开结果请发到 [EMAIL_1]。
T-1001 入模载荷字段: [&#39;created_month&#39;, &#39;customer_ref&#39;, &#39;note_redacted&#39;, &#39;orders&#39;, &#39;product&#39;, &#39;request&#39;, &#39;ticket_id&#39;]
T-1001 customer_ref: cust_87c770d9（单向 HMAC，不可反推 C-8801）
3 张工单原始命中合计 16 处；每单独立 vault 共 6 条，仅留内存、不随请求发送

== 2. 出站扫描（发送前）==
模型回复: 已收到工单 T-1001（订单 O-1001）：退货 已登记，将在 1–3 个工作日处理。
出站扫描: clean -&gt; allow
模板直出原始备注 -&gt; block: [&#39;email=li***@example.test&#39;, &#39;cn_mobile=138********00&#39;, &#39;card=411**************11&#39;]

== 3. 保留期与稳态存储量（假设 60,000 工单/日，构造值）==
raw_ticket           TTL  30 天   2.0 KB/条     3.60 GB   T-1001 到期 2027-01-19
redacted_transcript  TTL  90 天   1.8 KB/条     9.72 GB   T-1001 到期 2027-03-20
prompt_payload       TTL   7 天   4.0 KB/条     1.68 GB   T-1001 到期 2026-12-27
trace_attributes     TTL  30 天   1.2 KB/条     2.16 GB   T-1001 到期 2027-01-19
audit_log            TTL 365 天   0.3 KB/条     6.57 GB   T-1001 到期 2027-12-20
稳态合计约 23.73 GB；供应商侧日志按 0 天保留建模（须以合同与官方配置为准）

== 4. 删除请求：数据主体要求删除 T-1002（请求日 2026-12-24）==
主存储删除: {&#39;raw_ticket&#39;: 1, &#39;redacted_transcript&#39;: 1, &#39;prompt_payload&#39;: 1, &#39;trace_attributes&#39;: 1, &#39;audit_log&#39;: &#39;tombstone&#39;}
T-1002 vault 销毁 2 条；T-1002 原值在全库残留 0 处；T-1002 引用 2 处（审计墓碑的键与字段）
全库扫描仍见其他在保留期内工单的 PII 11 处（预期）；其中属于 T-1002 的 0 处
次级副本时限: 供应商侧 &lt;= 2027-01-23；备份轮换 &lt;= 2027-03-24；检索索引当日重建</code></pre><p>把输出分成四段读。第一段显示：三张原始工单一共命中 16 处 PII（同一字段在结构化列与备注正文中各出现一次，所以计数大于字段数），经过字段裁剪与令牌替换后，入模载荷的 PII 残留为 0；<code>note_redacted</code> 里出现的是 <code>[CARD_1]</code>、<code>[PHONE_1]</code>、<code>[EMAIL_1]</code>、<code>[ID_1]</code> 这样的令牌，模型看到的是“有这件事”，而不是“这个人是谁”。模型载荷只剩 7 个必需字段，<code>customer_ref</code> 是带密钥的 HMAC 前缀，同一客户在同一密钥域内可比对、无法从值反推客户 ID；每张工单有独立 vault，共 6 条映射，只留内存、不随请求发送。第二段演示出站扫描：正常模型回复没有命中；如果模板 bug 把原始备注直接拼进回复，扫描会在发送前拦下并给出掩码后的命中类型（邮箱、手机号、卡号），告警里不回写原值。</p><p>第三段是保留量估算：假设每天 6 万张工单，按各项 KB/条与 TTL 计算稳态占用约 23.73 GB，其中 90 天的脱敏会话记录占 9.72 GB，是最大头；原始工单 30 天为 3.60 GB，prompt 快照虽只留 7 天却因单条更大占 1.68 GB，trace 30 天占 2.16 GB，审计 365 天占 6.57 GB。这些数字不是厂商报价，而是用来说明<strong>保留期是成本与风险的双重杠杆</strong>：把原文快照从 7 天降到 24 小时、把评测集与 trace 的原文关掉，往往比“加密所有列”更快降低暴露面。第四段是删除：T-1002 在主库、脱敏会话、prompt 快照、trace 的 4 处记录被删除，审计库写入不含原文的墓碑；该单的 vault 销毁 2 条；T-1002 的原值在全库残留 0 处，审计墓碑以键与字段各出现一次共 2 个引用；全库扫描仍能看到其他在保留期内工单的 11 处 PII，这是预期而非失败——验证要按主体过滤，不能把“库里还有别人的数据”误判成删除没做。次级副本给出供应商侧 ≤ 30 天、备份轮换 ≤ 90 天的期限；真实项目还要把向量索引重建、缓存失效与供应商回执纳入同一张验收表。</p><p>这个 Demo 的边界要说清：正则只覆盖 Demo 中出现的格式，未覆盖全角、国家码、转义、图片 OCR 与姓名地址；<code>customer_ref</code> 的 HMAC 只是假名化，不是匿名化；保留量与删除期限是构造参数，不是任何法规或供应商的承诺；<code>audit_log</code> 用同一字典演示了墓碑，真实系统应使用追加写与访问控制。它的价值是把“最小化、脱敏、出站、保留、删除、验证”放在一条可复算的链路上：读者可以改 <code>RAW</code> 增加一种变体，看扫描是否漏；改 TTL，看存储与到期日如何变；删掉出站扫描或 vault 销毁，看验证如何失败。</p><h2 id="失效反例-一条-已删除-的请求-为什么在-trace-里还能找到客户" tabindex="-1">失效反例：一条“已删除”的请求，为什么在 trace 里还能找到客户 <a class="header-anchor" href="#失效反例-一条-已删除-的请求-为什么在-trace-里还能找到客户" aria-label="Permalink to &quot;失效反例：一条“已删除”的请求，为什么在 trace 里还能找到客户&quot;">​</a></h2><p><strong>现象</strong>：某售后 Agent 上线 4 个月后收到数据主体请求，要求删除客户周某的全部个人信息。工程师在 CRM 与工单主表中删除了客户记录，把工单状态改为“已删除”，在工单系统里回复“已处理”。30 天后，合规抽检用该客户的手机号与证件号做跨系统检索，在四处仍有命中：可观测平台的 trace 属性中存着当时完整的工单备注；对象存储的 prompt 快照里有原始上下文；向量库里有一段由该工单生成的对话摘要，仍能被相似问题检索出来；模型供应商侧的请求日志按默认保留策略还留有 30 天。评测集里甚至有一份未脱敏的原始样本，被用作“退款纠纷”的回归用例。更糟的是，这三份副本都不在当初的删除清单里，工程师以为“主表删了就是删了”。</p><p><strong>根因</strong>有五层：第一，<strong>脱敏位置错了</strong>——系统在 UI 展示前才做掩码，入库、入模与写 trace 的都是原文；第二，<strong>trace 与日志记录了完整请求和工具返回</strong>，因为“方便排障”，且默认保留 180 天；第三，<strong>保留期按存储系统统一设置而非按数据类</strong>，trace 平台无法按数据主体删除；第四，<strong>删除范围只覆盖主库，没有编排到缓存、索引、评测集、备份与供应商</strong>，也没有供应商删除接口与回执；第五，<strong>没有验证</strong>——控制台显示“删除成功”，但没人用探针值查过副本。事故的触发不是某一次模型被注入，而是隐私工程里最常见的“多份副本 + 没有清单 + 没有验证”。</p><p><strong>验证</strong>：在测试环境用合成 PII 构造一条工单，走完整链路（入库 → 入模 → trace → 评测抽样 → 向量索引），记录所有落盘位置；然后执行现有删除流程，再用同一组探针值扫描每个存储。旧流程的结果是：主库 0 命中、trace 1 命中、对象存储 1 命中、向量库检索仍返回 1 条、评测集 1 命中、供应商侧待回执，与抽检现象一致。把脱敏前移到写入点、trace 改为摘要化、删除改为按主体编排后，同一探针的扫描结果应全部为 0，并留下各存储的执行回执与时间戳。注意用合成数据做验证，不要拿真实客户信息当探针。</p><p><strong>对策</strong>按优先级：第一，<strong>在写入点做最小化与脱敏</strong>——入模载荷字段白名单、自由文本令牌化、工具返回最小视图、trace 默认记结构不记原文；第二，<strong>建立数据地图与删除编排</strong>——每类数据在哪个存储、保留多久、由谁删除、如何验证，写成可执行的 checklist 与任务，而不是文档里的口头约定；第三，<strong>让 TTL 可执行、可测试</strong>——按数据类设置并定期检查过期任务是否真的删除了对象与索引；第四，<strong>供应商与备份纳入范围</strong>——合同、保留配置、删除接口、回执与备份到期日都要有记录；第五，<strong>定期 canary 扫描与删除演练</strong>——在测试数据里埋探针 PII，定期跑跨存储扫描与 DSAR 全流程演练，把命中与遗漏纳入复盘；第六，<strong>评测与调试数据单独治理</strong>——生产原文不进评测集，确需保留的样本走审批、短 TTL 与受限访问。</p><div class="callout warn"><div class="callout-title">三个常见但站不住脚的假设</div><ul><li><strong>“日志平台有脱敏功能，所以不用担心”</strong>：展示层脱敏不改变底层存储；导出、检索、告警与备份都可能看到原文。要在采集端与写入点脱敏，并用跨存储扫描验证。</li><li><strong>“删了主库就等于删了个人信息”</strong>：trace、prompt 快照、缓存、向量索引、评测集、备份与供应商侧都是副本；没有清单与验证，删除无从谈起。</li><li><strong>“哈希过就不算个人信息了”</strong>：无密钥哈希对手机号、证件号这类低熵值可枚举；带密钥的 HMAC 仍是假名化，密钥、映射表与访问权限要按高敏数据管理。</li></ul></div><h2 id="合规落点与检查清单" tabindex="-1">合规落点与检查清单 <a class="header-anchor" href="#合规落点与检查清单" aria-label="Permalink to &quot;合规落点与检查清单&quot;">​</a></h2><p>合规不是一张隐私政策，而是把角色、目的、数据流与控制写成可审计的证据。<strong>角色与合同</strong>：谁决定处理目的（控制者）、谁受托处理（处理者），模型供应商、可观测平台、向量库、标注与外包各是什么角色；签数据保护协议，列子处理者清单，约定处理目的、保留、删除、安全事件通知、审计权，以及是否用于训练；供应商的保留、区域与训练选项以官方文档与合同为准，并保存配置证据。<strong>目的与评估</strong>：每个 Agent 场景写清处理目的、必要字段、保留期与数据主体权利处理方式；高风险处理（敏感数据、自动化决策、大规模监控、跨境传输）按适用法律做影响评估并留档。<strong>跨境与区域</strong>：数据存放区域、跨境传输机制、供应商子处理者所在地需与法务确认，不要假设“模型 API 无状态”就没有数据出境。<strong>访问与审计</strong>：最小权限、按需审批、日志访问留痕；审计日志不含原文、防篡改、保留期长于业务数据。<strong>事件响应</strong>：数据泄露的发现、评估、通知、止损与复盘流程，演练过撤销密钥、阻断出口、清除副本；具体通知时限以适用法律为准。以上为工程视角的合规落点，不构成法律意见，具体义务以适用法规原文、监管要求与法务意见为准。</p><ol class="steps"><li><strong>画数据地图</strong>：列出每类个人数据从采集、入模、工具返回、日志/trace、缓存、索引、记忆、评测集到备份与供应商的副本位置、责任人与保留期。</li><li><strong>按目的定字段</strong>：为每个 Agent 任务写最小字段清单与理由；不需要进入上下文的字段在构造载荷时就不带，工具返回也只给最小视图。</li><li><strong>写入点脱敏</strong>：结构化字段用白名单；自由文本按“证件 → 卡号 → 手机 → 邮箱”等顺序令牌化；姓名地址用 NER 与人工抽检补齐；替换后复扫残留。</li><li><strong>令牌与映射隔离</strong>：vault 按工单或会话隔离、短 TTL、只留内存或加密存储；HMAC 密钥由托管系统注入并轮换；不把映射表或密钥写进日志与提示词。</li><li><strong>出站与落库前扫描</strong>：模型回复、模板输出、对外邮件、评测样本写入前再扫一遍；命中即阻断并回退，可观测告警只记掩码与类型。</li><li><strong>trace 与日志记结构</strong>：默认不记原始请求与工具返回；原文快照按需审批、短 TTL、访问留痕；禁止在异常堆栈与日志中打印请求体。</li><li><strong>记忆与索引按主体治理</strong>：外部内容不自动写入长期记忆；记忆带来源、用途、TTL、可更正删除；索引删除后重建并验证检索为空。</li><li><strong>保留期按数据类设置</strong>：为每类存储写明 TTL、到期动作与验证方式；到期自动销毁；聚合统计与不可逆匿名化优先于长期保留原文。</li><li><strong>删除编排与验证</strong>：数据主体请求触发跨存储删除任务，覆盖主库、日志、trace、缓存、索引、评测集、备份与供应商；保留最小审计墓碑；用合成探针验证“扫不到”。</li><li><strong>供应商与跨境复核</strong>：确认数据保护协议、子处理者清单、保留与训练配置、删除接口与区域；保存证据并定期复核，不假设默认零保留。</li><li><strong>演练与回归</strong>：每季度做一次 DSAR 演练与 canary 扫描；把遗漏路径补进删除编排与 CI 测试；把隐私检查项加入上线评审。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>以下资料用于建立隐私工程与合规落点的一般框架；法规义务、合同条款、供应商能力与认证要求会变化，具体以适用法规原文、监管指引、合同与法务意见为准（截至 2026-12）。</p><ul><li><strong>A</strong> 欧盟 <em>Regulation (EU) 2016/679（General Data Protection Regulation，GDPR）</em> 官方文本（EUR-Lex，2026-12 查阅）：数据最小化、目的限制、存储限制、数据主体权利（含删除与答复期限）的一般框架；具体适用与例外以原文与法务意见为准。</li><li><strong>A</strong> 中国《中华人民共和国个人信息保护法》（2021 年施行）与《中华人民共和国数据安全法》（2021 年施行）：个人信息处理规则、最小必要、个人权利与安全义务的框架性依据；具体条款适用以法规原文与法务意见为准。另可参考《生成式人工智能服务管理暂行办法》（2023 年施行）关于生成式 AI 服务的一般要求。</li><li><strong>A</strong> 美国加州 <em>California Consumer Privacy Act（CCPA）经 California Privacy Rights Act（CPRA）修订</em> 的公开文本：数据主体请求、披露与删除等机制的区域性示例；并非美国联邦统一法。</li><li><strong>B</strong> NIST，<em>Privacy Framework, Version 1.0</em>（2020）：以 Identify–Govern–Control–Communicate–Protect 组织隐私风险管理的自愿性框架，可用于搭建控制清单；不是合规认证。</li><li><strong>B</strong> NIST，<em>Artificial Intelligence Risk Management Framework (AI RMF 1.0)</em>（AI 100-1，2023）与 <em>Generative Artificial Intelligence Profile</em>（NIST AI 600-1，2024）：AI 风险治理与生成式 AI 特有风险的参考；与隐私框架可配合使用。</li><li><strong>B</strong> ISO/IEC 27701（隐私信息管理体系）与 ISO/IEC 27001（信息安全管理体系）的公开标准介绍：用于建立管理体系与审计证据的参考；认证与条款以标准原文及认证机构为准。</li><li><strong>C</strong> OWASP GenAI Security Project，<em>OWASP Top 10 for LLM Applications 2025</em>（LLM02 敏感信息泄露等）：模型应用中的敏感信息泄露风险分类；用于风险沟通，不是法规认定。</li><li><strong>D</strong> 本页的 3 张合成工单、<code>HMAC_KEY</code>、检测正则、6 万工单/日的存储假设、各存储 KB/条与 TTL、删除期限（供应商 30 天、备份 90 天）以及 Demo 输出均为构造示例，用于演示工程方法；不是任何法规、监管、供应商合同或行业基准的承诺。</li></ul><p><strong>边界声明</strong>：本页是隐私工程的实现讨论，不构成法律意见或合规认证。不同法域对个人信息的定义、处理合法性基础、跨境传输、数据主体请求期限、审计与泄露通知的要求不同；匿名化与假名化的法律定性也需结合具体数据与案例判断。涉及真实客户数据、跨境处理、敏感个人信息、自动化决策或对外提供时，请由法务、隐私与安全团队共同评审，完成必要的影响评估与合同安排。任何删除、导出或跨库扫描操作都应在授权范围内进行，并优先使用合成数据验证；发生疑似泄露时按事件响应流程处置并履行适用法律下的通知义务。</p>`,54)])])}const g=o(d,[["render",u]]);export{p as __pageData,g as default};
