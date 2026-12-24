import{_ as e,o,c as s,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"实战：网页自动化采集 Agent（可恢复任务）","description":"把网页采集做成可恢复的长任务：任务规格、浏览器会话、分页抽取、检查点与幂等去重、重试分类、robots 与登录墙转人工；附本地夹具站点上可运行的崩溃—恢复 Demo、请求计数与预期输出，以及 Playwright 适配示意。","frontmatter":{"title":"实战：网页自动化采集 Agent（可恢复任务）","description":"把网页采集做成可恢复的长任务：任务规格、浏览器会话、分页抽取、检查点与幂等去重、重试分类、robots 与登录墙转人工；附本地夹具站点上可运行的崩溃—恢复 Demo、请求计数与预期输出，以及 Playwright 适配示意。","outline":[2,3]},"headers":[],"relativePath":"agent/07-projects/07-browser-research-agent.md","filePath":"agent/07-projects/07-browser-research-agent.md","lastUpdated":1798101588000}'),r={name:"agent/07-projects/07-browser-research-agent.md"};function u(a,t,d,q,l,c){return o(),s("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">Agent · 07 实战项目：从零搭起来 · 网页采集 Agent</div><h1>实战：网页自动化采集 Agent（可恢复任务）</h1><p class="doc-lead"> 网页采集最容易被低估的是“跑不完”：页面会 503、会 429、会突然要求登录；浏览器进程会崩，发布会被重启，翻页时商品还会插队。一个只能一次跑完的脚本，在这些情况下要么从头重抓、产生重复，要么悄悄漏掉几页却没人发现。本页把采集 Agent 当作一个可恢复的长任务来设计：先写清任务规格与抽取字段，再把“浏览”“记账”“重试”“转人工”分开，最后用本地夹具站点上的可运行 Demo 演示崩溃后从检查点恢复、503/429 重试、robots 跳过、登录墙暂停与 18 条原始记录去重为 17 个商品；并给出 Playwright 生产适配的示意骨架与一条“检查点写早了”的失效反例。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PRJ-07</span><span class="chip">维度：07 · 实战项目</span><span class="chip tone-brand">对象：网页自动化采集 / 可恢复任务</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">可恢复采集的四条规矩</div><ul><li><strong>先有任务规格，再开浏览器</strong>：采哪些 seed、跟哪些链接、每页抽什么字段、最多多少页、什么算完成，必须写成可校验的任务规格；“把网站上的东西都抓下来”不是任务。</li><li><strong>一页一个检查点，且“数据 + 下一页指针 + 已完成页”一起提交</strong>：先记“已抓”再写数据会漏页，先写数据再记“已抓”会重复；原子提交加幂等键才能两者都避免。</li><li><strong>重试要分类，暂停要带原因</strong>：503/429/超时可重试且有上限；404、robots 禁止、登录墙、验证码不能靠重试解决——应跳过或转人工，并保留现场。</li><li><strong>页面是外部世界，不是数据库</strong>：翻页会漂移、商品会下架、价格会变；记录抓取时间与来源 URL，按稳定业务键去重，并在报告里保留对账数字（原始条数、唯一数、失败页数）。</li></ul></div><h2 id="采集任务为什么必须可恢复" tabindex="-1">采集任务为什么必须可恢复 <a class="header-anchor" href="#采集任务为什么必须可恢复" aria-label="Permalink to &quot;采集任务为什么必须可恢复&quot;">​</a></h2><p>先把这类任务和“搜索 + 总结”的研究助手区分开。<a href="/agent/07-projects/02-research-assistant.html">带引用的研究助手</a>关心的是证据、引用与覆盖度，回答“结论有没有出处”；本页的采集 Agent 关心的是<strong>执行</strong>：照着任务规格把一个站点上的多页清单完整取下来、抽取成结构化记录、落盘并交付，中间允许崩溃、限流、登录墙与页面漂移，但最终交付必须能说清“取了哪些、漏了哪些、为什么”。它更接近数据工程里的抓取作业，只是多了浏览器会话、动态渲染与需要人接手的场景。</p><p>真实采集任务的时长与外部性决定了它不能靠“一次运行”。一个 3 个分类、每类 3 页的目录在 Demo 里 20 多秒就能跑完；真实场景可能是 200 个 seed、每页要等 JS 渲染、站点限速 1 请求/秒、部分页面需要登录后才有内容，跑完要几十分钟到几小时。这段时间里，进程可能被发布或 OOM 杀掉，网络会抖动，站点会返回 429，验证码或登录失效会突然出现。<strong>没有检查点，恢复就只能从头再来</strong>：重复抓取会浪费配额、加重站点负担，还可能把已抓到的页面再算一遍，导致报告里重复计数。更糟的是“看起来能恢复”的实现——检查点写在了数据落盘之前——会让恢复后的任务恰好跳过没写成功的页，错误静默而难以发现。</p><p>所以可恢复性的核心不是“加一个 resume 参数”，而是<strong>把一次采集拆成可提交的单元，并让每个单元幂等</strong>。最自然的单元是一页：抓到一页 → 解析出条目 → 按业务键去重 → 与下一页指针、已完成页集合一起写入状态 → 提交检查点 → 再抓下一页。崩溃可能发生在任意一步：提交前崩溃，恢复后重做这一页，没问题；提交后崩溃，恢复后跳过这一页，也没问题；唯一危险的是“标记完成”和“写入数据”不一致。Demo 用“先写数据与下一页指针，再记完成页，原子替换状态文件，最后才可能崩溃”的顺序来保证这一点。</p><div class="table-wrap"><table class="data"><caption>表 1：采集过程中的失败类型、识别方式与处理策略（重试次数与退避为示例，需按站点条款与配额调整）</caption><thead><tr><th>失败类型</th><th>典型信号</th><th>是否可重试</th><th>处理方式</th><th>状态与交付影响</th></tr></thead><tbody><tr><td>上游临时错误</td><td>HTTP 500/502/503/504、连接重置、读超时</td><td>是，有上限</td><td>指数退避加抖动，最多 3 次；仍失败则该 seed 标记 <code>failed</code>，保留已完成页</td><td>可恢复；报告中列失败页与原因，不悄悄少数据</td></tr><tr><td>限流</td><td>HTTP 429、带 <code>Retry-After</code></td><td>是，遵循站点提示</td><td>按 <code>Retry-After</code> 等待并降低速率；持续 429 则暂停该 seed 等待人工或稍后重试</td><td>不计为数据缺失；记录等待与重试次数</td></tr><tr><td>永久客户端错误</td><td>HTTP 404/410、链接失效</td><td>否</td><td>跳过该 URL 并记录；若为 seed 则标记 <code>failed</code>；不重试</td><td>缺口进入报告；由任务规格决定是否阻塞交付</td></tr><tr><td>robots 禁止</td><td><code>robots.txt</code> 的 <code>Disallow</code> 规则</td><td>否</td><td>不发请求；seed 或链接标记 <code>skipped_robots</code></td><td>合法合规优先；报告中说明排除范围</td></tr><tr><td>登录墙 / 验证码</td><td>HTTP 401/403、跳转登录页、验证码挑战</td><td>否（不可绕过）</td><td>暂停该 seed，状态 <code>needs_human</code>；其余 seed 继续；通过受控浏览器由人工登录后恢复</td><td>需人工接管；不尝试绕过验证码或未授权访问</td></tr><tr><td>页面结构变化</td><td>抽取字段为空、选择器命中 0 条、校验失败</td><td>有限</td><td>保留 HTML 快照；若连续多页为空则暂停并告警；不要用空值静默填充</td><td>可能需要更新解析器；进入人工核对</td></tr><tr><td>重复与翻页漂移</td><td>同一业务键多次出现、跨页重叠、页序变化</td><td>不适用</td><td>按稳定键去重并计数；固定排序或游标；对账原始条数与唯一数</td><td>不改变交付数量；报告注明去重数</td></tr><tr><td>进程崩溃 / 重启</td><td>进程被杀、实例回收、发布滚动</td><td>不适用</td><td>从最后一个检查点恢复；跳过已完成页；不重复产生条目</td><td>需要检查点与幂等；恢复时间取决于剩余页数</td></tr></tbody></table></div><h2 id="架构-把-浏览-抽取-记账-调度-分开" tabindex="-1">架构：把“浏览”“抽取”“记账”“调度”分开 <a class="header-anchor" href="#架构-把-浏览-抽取-记账-调度-分开" aria-label="Permalink to &quot;架构：把“浏览”“抽取”“记账”“调度”分开&quot;">​</a></h2><p>可恢复采集的系统可以分成五块：<strong>任务规格</strong>（采什么、抽什么、上限与验收）、<strong>浏览器/抓取适配器</strong>（打开页面、等待渲染、处理会话）、<strong>抽取与规范化</strong>（字段解析、清洗、业务键）、<strong>检查点与状态机</strong>（seed 进度、下一页指针、已完成页、已见键、重试计数）、<strong>调度与人工接管</strong>（租约、重试、暂停与恢复）。模型在这里不是必需的：如果选择器稳定，纯规则解析更便宜、更可测；当页面结构多变、需要根据页面内容决定下一步点击或抽取时，再让模型参与“选择与抽取”，但<strong>状态与检查点仍由代码管理</strong>，不能交给模型即兴决定。把采集做成 Agent，通常是“模型选路径/补字段，代码管进度与边界”。</p><p>一个重要的设计选择是：<strong>检查点以页为粒度、以 seed 为进度条</strong>。状态里为每个 seed 记录 <code>status</code>、<code>next</code>（下一页 URL）、<code>pages</code>（已完成页数），全局记录 <code>done_pages</code>、<code>items</code>（按业务键）、<code>duplicates</code>、<code>fetches</code>。续跑时，从状态文件恢复，凡 <code>status</code> 已是 <code>completed / needs_human / skipped_robots / failed</code> 的 seed 直接跳过；<code>in_progress</code> 的 seed 从 <code>next</code> 继续，并跳过 <code>done_pages</code> 中已有的 URL，防止重复抓取。每处理完一页，先把新条目合并进 <code>items</code>、计算 <code>next</code>、更新 <code>done_pages</code>，再原子写入状态文件，最后才进入下一页。为了防“半个状态文件”，写入用临时文件加原子替换；真实系统里这一步应落在事务数据库或带条件写的对象存储上，并用租约防止两个 worker 同时推进同一 seed。</p><pre><code>任务规格（seed 列表 / 可跟随链接规则 / 字段 schema / 最大页数 / 速率）
      │
      ▼
调度器 ── 领取 seed 或页（租约 + 心跳）──▶ 抓取适配器（HTTP 或真实浏览器会话）
      │                                              │
      │                                    ┌─────────┴──────────┐
      │                                    ▼                    ▼
      │                              401/验证码 → 暂停     429/5xx → 重试
      │                                    │                    │
      │                                    ▼                    ▼
      │                               needs_human          有上限退避
      │
      ◀── 原子提交：items(按业务键去重) + next 指针 + done_pages + attempts ──┐
      │                                                                       │
      ▼                                                                       │
检查点存储（状态机 / 租约 / 幂等）──────────────────────────────────────────┘
      │
      ├─▶ items.jsonl / 数据库表（唯一键约束）
      ├─▶ 证据快照（HTML 哈希、抓取时间、来源 URL）
      └─▶ 报告：完成 seed、失败页、robots 排除、待人工、去重与对账</code></pre><p>生产目录可以按上面的边界拆：浏览器适配器与解析器分离，便于分别替换站点选择器与执行环境；检查点独立于进程，便于崩溃恢复；人工接管队列独立于采集任务，便于运营处理登录与异常。若用真实浏览器（如 Playwright），会话状态（cookies、localStorage）应通过受控的会话存储或登录态文件管理，不写进日志、不进入任务规格、也不提交到仓库；需要人工登录时，由人在隔离的浏览器会话里完成，采集任务只拿到“可用的会话句柄”，不接触明文密码。浏览器自动化工具的通用能力与权限边界见<a href="/agent/04-tools-environment/04-browser-computer-use.html">浏览器与 Computer Use</a>。</p><h2 id="检查点、重试与幂等-恢复正确的三个细节" tabindex="-1">检查点、重试与幂等：恢复正确的三个细节 <a class="header-anchor" href="#检查点、重试与幂等-恢复正确的三个细节" aria-label="Permalink to &quot;检查点、重试与幂等：恢复正确的三个细节&quot;">​</a></h2><p><strong>细节一：提交顺序决定“漏”还是“重”。</strong> 假设先写 <code>done_pages</code> 再写数据：写入 <code>done_pages</code> 后进程崩溃，恢复时该页被跳过，但数据没写，形成<strong>静默漏页</strong>；反过来先写数据再写 <code>done_pages</code>，崩溃后恢复重做该页，数据可能重复，需要靠业务键去重兜底。更稳的是把“数据 + 指针 + 完成标记”作为一次原子提交：要么都生效，要么都没生效；恢复时重做整页即可。Demo 用一个 JSON 状态文件模拟事务提交，读者可以把它对应到数据库事务、或“对象存储写成功后再更新检查点 + 幂等键”的组合；无论哪种，验收都要用崩溃注入测“提交前后各崩一次”，检查最终条数与对账。</p><p><strong>细节二：幂等键要选稳定业务键，而不是行号或 URL。</strong> 同一商品可能出现在多个分类页、链接带追踪参数、URL 因分页参数顺序不同而变化；用 URL 当键会把同一商品算多次，用行号会在页面漂移时错位。应优先用站点提供的 SKU、订单号、商品编码等稳定标识；若页面没有稳定键，则用规范化后的“名称 + 规格 + 价格”并标记为弱键，报告里提示可能碰撞。Demo 中 <code>R-04</code> 同时出现在 relays 第 2 页与第 3 页，采集器按 <code>sku</code> 去重，原始 18 条、唯一 17 条、去重 1 条；同时保留首次出现的来源 URL 与抓取时间，便于回溯。幂等不只用于去重：写库时用唯一键与 <code>INSERT ... ON CONFLICT</code>，重放同一页不会产生重复行；若后续要发下游系统，再带一个由“任务 ID + seed + 页 + 条目键”派生的幂等键。</p><p><strong>细节三：重试与状态机要区分“暂时”和“永远”。</strong> 429、5xx、超时、连接重置可以退避重试，但要有次数上限、总时长上限与抖动，且尊重 <code>Retry-After</code>；401/403 与跳转登录页不应被当作暂时错误反复重试，否则会把登录墙刷成风控事件；404/410 直接跳过；robots 禁止的 URL 在发请求前就过滤；解析连续为空要暂停而不是写入空记录。每次重试都记录次数与最后错误，状态在 <code>in_progress / retrying / completed / needs_human / skipped_robots / failed</code> 之间迁移，任何非终态都能续跑，任何终态都不会被重试唤醒，除非人工显式重置。任务还要有全局预算：最大页数、最大请求数、最长墙钟时间、最大并发；到达上限时保存状态并标记“未完成”，而不是悄悄截断后当作完成。</p><pre><code>// 状态文件的关键字段（Demo 中 collect_state.json 的简化结构）
{
  &quot;seeds&quot;: {
    &quot;/catalog/meters?page=1&quot;: {&quot;status&quot;: &quot;in_progress&quot;, &quot;next&quot;: &quot;/catalog/meters?page=3&quot;, &quot;pages&quot;: 2},
    &quot;/catalog/restricted?page=1&quot;: {&quot;status&quot;: &quot;needs_human&quot;, &quot;reason&quot;: &quot;login_required&quot;, &quot;pages&quot;: 0}
  },
  &quot;done_pages&quot;: [&quot;/catalog/sensors?page=1&quot;, &quot;…共 5 项&quot;],
  &quot;items&quot;: {&quot;S-01&quot;: {&quot;sku&quot;: &quot;S-01&quot;, &quot;price&quot;: 128.0, &quot;source&quot;: &quot;/catalog/sensors?page=1&quot;}},
  &quot;duplicates&quot;: 0,
  &quot;fetches&quot;: 5,
  &quot;crash_fired&quot;: true
}</code></pre><h2 id="人在环与站点边界-登录墙、验证码与条款" tabindex="-1">人在环与站点边界：登录墙、验证码与条款 <a class="header-anchor" href="#人在环与站点边界-登录墙、验证码与条款" aria-label="Permalink to &quot;人在环与站点边界：登录墙、验证码与条款&quot;">​</a></h2><p>采集 Agent 一定会撞上“代码解决不了”的边界：需要登录才能看的目录、突然弹出的验证码、需要二次验证的账号、明确禁止自动化访问的条款、只对特定区域开放的内容。这些不是靠更聪明的模型或更长的重试能解决的。正确姿势是<strong>暂停、保留现场、交给人</strong>：状态置为 <code>needs_human</code> 并写明原因（<code>login_required</code>、<code>captcha</code>、<code>forbidden</code>、<code>layout_changed</code>），保留当前 URL、已采集进度、页面截图或 HTML 快照（脱敏、按保留期清理），其余 seed 继续运行，不因一个 seed 卡住整个任务；人工在隔离的浏览器会话中完成登录或确认条款后，再把“会话可用”作为事件通知调度器恢复该 seed。验证码与访问控制不得绕过、不得自动识别或转交第三方打码；站点条款禁止自动采集时，应停止该站点并回到法务/业务确认，而不是换 IP、伪装浏览器指纹或绕过限制。</p><p>同样重要的是<strong>采集范围与数据最小化</strong>。任务规格要写清允许的域名与路径、可跟随的链接类型、最大页数与速率、是否允许抓取图片或附件；只抽取业务需要的字段，不把整页 HTML、登录态、无关个人信息写进结果与日志。真实浏览器会话里的 Cookie、令牌只保存在受控的会话存储，进不了报告与模型上下文；需要把页面内容交给模型抽取时，先过滤脚本与隐藏元素、截断长度、标注为不可信内容，防止页面里的指令性文字影响后续动作（这与<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">Agent 安全</a>里的间接注入边界一致）。对于公开目录以外的内容，应取得站点授权或使用官方 API；<code>robots.txt</code> 是技术层面的访问约定（RFC 9309），不是唯一法律依据，具体合规义务以站点条款与适用法律为准。</p><div class="table-wrap"><table class="data"><caption>表 2：登录墙与异常页面的处置矩阵（恢复动作必须由人工或受控事件触发，不能由重试自动绕过）</caption><thead><tr><th>现场</th><th>自动动作</th><th>人工动作</th><th>恢复条件</th><th>禁止事项</th></tr></thead><tbody><tr><td>登录过期 / 401</td><td>暂停该 seed，保存进度与快照，其余 seed 继续</td><td>在隔离会话中重新登录，确认账号与授权范围</td><td>会话可用事件 + 人工点“继续”</td><td>把账号密码写进配置或日志；反复重试登录</td></tr><tr><td>验证码 / 人机挑战</td><td>暂停并标记 <code>captcha</code>，不重试</td><td>人工判断是否属于允许访问；必要时停止采集</td><td>人工完成验证且站点允许自动化访问</td><td>自动识别、打码、租用打码服务或绕过挑战</td></tr><tr><td>403 / 条款禁止</td><td>停止该站点任务；记录响应与时间</td><td>联系站点确认授权或改用官方 API</td><td>取得明确授权并更新任务规格</td><td>换 IP、伪造指纹、规避访问控制</td></tr><tr><td>页面结构变化</td><td>连续空结果则暂停，保留 HTML 快照与选择器版本</td><td>核对页面、更新解析规则与测试夹具</td><td>解析器回归通过后重跑未完成页</td><td>用空值或猜测值静默补齐字段</td></tr><tr><td>批量导出 / 敏感字段</td><td>不采集任务规格之外的字段；对结果做最小化</td><td>确认采集目的、保留期与访问权限</td><td>数据分类与授权确认后恢复</td><td>把整页原始 HTML 或个人信息写入报告</td></tr></tbody></table></div><h2 id="可运行-demo-崩溃、重试、去重与登录墙" tabindex="-1">可运行 Demo：崩溃、重试、去重与登录墙 <a class="header-anchor" href="#可运行-demo-崩溃、重试、去重与登录墙" aria-label="Permalink to &quot;可运行 Demo：崩溃、重试、去重与登录墙&quot;">​</a></h2><p>下面这个 Demo 只用 Python 3.10+ 标准库，在本机临时启动一个夹具站点（随机端口、仅监听 127.0.0.1），然后用同一个采集器跑两轮：第一轮在第 5 个成功页之后<strong>主动抛出模拟崩溃</strong>，第二轮<strong>重新从磁盘状态文件构造采集器</strong>并续跑。夹具站点刻意设置了几个真实世界里常见的状况：<code>sensors</code> 第 2 页前两次返回 503、第三次成功；<code>meters</code> 第 3 页第一次返回 429 并带 <code>Retry-After</code>；<code>relays</code> 第 3 页重复出现 <code>R-04</code> 用于验证去重；<code>/catalog/restricted</code> 返回 401 模拟登录墙；<code>/admin/export</code> 被 <code>robots.txt</code> 的 <code>Disallow: /admin</code> 禁止且出现在页面链接里；<code>/robots.txt</code> 本身被读取。Demo 以 JSON 文件模拟检查点，用“临时文件 + 原子替换”模拟事务提交；生产应改为数据库事务或条件写，并用真实浏览器会话与站点速率限制。所有页面、商品、价格均为构造数据。</p><p>运行方式：保存为 <code>web_collect_agent.py</code>，执行 <code>python web_collect_agent.py</code>。</p><pre><code>&quot;&quot;&quot;网页采集 Agent Demo：本地夹具站点 + 检查点恢复 + 重试 + robots 与登录墙边界。

纯标准库；所有页面、商品、价格均为构造数据，仅访问本机临时 HTTP 服务。
运行：python web_collect_agent.py
&quot;&quot;&quot;
from __future__ import annotations

import json
import re
import tempfile
import threading
import time
import urllib.error
import urllib.request
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

CRASH_AFTER = 5          # 第 5 个成功页之后模拟进程被杀
MAX_PAGES_PER_SEED = 10
MAX_RETRIES = 3
USER_AGENT = &quot;demo-collector/1.0 (contact: demo@example.test)&quot;
SEEDS = [&quot;/catalog/sensors?page=1&quot;, &quot;/catalog/meters?page=1&quot;, &quot;/catalog/relays?page=1&quot;,
         &quot;/catalog/restricted?page=1&quot;, &quot;/admin/export&quot;]
CATALOG = {
    &quot;sensors&quot;: [[(&quot;S-01&quot;, &quot;压力传感器 P1&quot;, 128, 4.6), (&quot;S-02&quot;, &quot;温度传感器 T2&quot;, 96, 4.4)],
                [(&quot;S-03&quot;, &quot;流量传感器 F3&quot;, 215, 4.7), (&quot;S-04&quot;, &quot;液位传感器 L4&quot;, 189, 4.3)],
                [(&quot;S-05&quot;, &quot;光电传感器 O5&quot;, 76, 4.2), (&quot;S-06&quot;, &quot;霍尔传感器 H6&quot;, 54, 4.5)]],
    &quot;meters&quot;: [[(&quot;M-01&quot;, &quot;数字万用表 M1&quot;, 320, 4.8), (&quot;M-02&quot;, &quot;钳形表 C2&quot;, 268, 4.6)],
               [(&quot;M-03&quot;, &quot;功率计 P3&quot;, 410, 4.5), (&quot;M-04&quot;, &quot;绝缘电阻表 I4&quot;, 520, 4.7)],
               [(&quot;M-05&quot;, &quot;电能质量分析仪 Q5&quot;, 1280, 4.4), (&quot;M-06&quot;, &quot;示波表 S6&quot;, 990, 4.6)]],
    &quot;relays&quot;: [[(&quot;R-01&quot;, &quot;中间继电器 K1&quot;, 42, 4.3), (&quot;R-02&quot;, &quot;固态继电器 K2&quot;, 88, 4.5)],
               [(&quot;R-03&quot;, &quot;时间继电器 K3&quot;, 65, 4.4), (&quot;R-04&quot;, &quot;电压监测继电器 K4&quot;, 150, 4.6)],
               [(&quot;R-04&quot;, &quot;电压监测继电器 K4&quot;, 150, 4.6), (&quot;R-05&quot;, &quot;相序继电器 K5&quot;, 72, 4.2)]],
}
HITS: Counter = Counter()
FAILS = {&quot;sensors_p2&quot;: 0, &quot;meters_p3&quot;: 0}
ITEM_RE = re.compile(r&#39;&lt;li data-sku=&quot;([^&quot;]+)&quot;&gt;&lt;a href=&quot;([^&quot;]+)&quot;&gt;([^&lt;]+)&lt;/a&gt;&#39;
                     r&#39;&lt;span class=&quot;price&quot;&gt;¥([\\d.]+)&lt;/span&gt;&lt;span class=&quot;rating&quot;&gt;([\\d.]+)&lt;/span&gt;&lt;/li&gt;&#39;)
NEXT_RE = re.compile(r&#39;&lt;a rel=&quot;next&quot; href=&quot;([^&quot;]+)&quot;&gt;&#39;)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):  # 静默日志
        pass

    def _send(self, code: int, body: str, ctype: str = &quot;text/html; charset=utf-8&quot;, headers: dict | None = None) -&gt; None:
        data = body.encode(&quot;utf-8&quot;)
        self.send_response(code)
        self.send_header(&quot;Content-Type&quot;, ctype)
        self.send_header(&quot;Content-Length&quot;, str(len(data)))
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -&gt; None:
        parsed = urlparse(self.path)
        path, query = parsed.path, parsed.query
        HITS[self.path] += 1
        if path == &quot;/robots.txt&quot;:
            return self._send(200, &quot;User-agent: *\\nDisallow: /admin\\nAllow: /catalog\\n&quot;, &quot;text/plain; charset=utf-8&quot;)
        if path == &quot;/admin/export&quot;:
            return self._send(200, &quot;admin-only data (should never be fetched)&quot;)
        if path == &quot;/catalog/restricted&quot;:
            return self._send(401, &quot;&lt;h1&gt;请先登录后查看&lt;/h1&gt;&quot;)
        if path == &quot;/catalog/sensors&quot; and query == &quot;page=2&quot;:
            FAILS[&quot;sensors_p2&quot;] += 1
            if FAILS[&quot;sensors_p2&quot;] &lt;= 2:
                return self._send(503, &quot;upstream busy&quot;)
        if path == &quot;/catalog/meters&quot; and query == &quot;page=3&quot;:
            FAILS[&quot;meters_p3&quot;] += 1
            if FAILS[&quot;meters_p3&quot;] == 1:
                return self._send(429, &quot;slow down&quot;, headers={&quot;Retry-After&quot;: &quot;0.05&quot;})
        m = re.match(r&quot;^/catalog/(sensors|meters|relays)$&quot;, path)
        page_match = re.search(r&quot;page=(\\d+)&quot;, query)
        page = int(page_match.group(1)) if page_match else 0
        if not m or not 1 &lt;= page &lt;= len(CATALOG[m.group(1)]):
            return self._send(404, &quot;not found&quot;)
        cat = m.group(1)
        lis = &quot;&quot;.join(
            f&#39;&lt;li data-sku=&quot;{sku}&quot;&gt;&lt;a href=&quot;/p/{sku.lower()}&quot;&gt;{name}&lt;/a&gt;&#39;
            f&#39;&lt;span class=&quot;price&quot;&gt;¥{price}&lt;/span&gt;&lt;span class=&quot;rating&quot;&gt;{rating}&lt;/span&gt;&lt;/li&gt;&#39;
            for sku, name, price, rating in CATALOG[cat][page - 1]
        )
        nxt = f&#39;&lt;a rel=&quot;next&quot; href=&quot;/catalog/{cat}?page={page + 1}&quot;&gt;下一页&lt;/a&gt;&#39; if page &lt; len(CATALOG[cat]) else &quot;&quot;
        html = (f&#39;&lt;html&gt;&lt;head&gt;&lt;title&gt;{cat} 第 {page} 页&lt;/title&gt;&lt;/head&gt;&lt;body&gt;&lt;h1&gt;{cat} · 第 {page} 页&lt;/h1&gt;&#39;
                f&#39;&lt;ul class=&quot;items&quot;&gt;{lis}&lt;/ul&gt;{nxt}&lt;a href=&quot;/admin/export&quot;&gt;导出&lt;/a&gt;&lt;/body&gt;&lt;/html&gt;&#39;)
        self._send(200, html)


class LoginRequired(Exception):
    pass


class FetchError(Exception):
    pass


class SimulatedCrash(Exception):
    pass


class Collector:
    def __init__(self, base: str, workdir: str):
        self.base = base.rstrip(&quot;/&quot;)
        self.workdir = Path(workdir)
        self.state_path = self.workdir / &quot;collect_state.json&quot;
        self.state = self._load()
        self.robots = self._fetch_robots()

    def _load(self) -&gt; dict:
        if self.state_path.exists():
            return json.loads(self.state_path.read_text(encoding=&quot;utf-8&quot;))
        return {&quot;seeds&quot;: {}, &quot;done_pages&quot;: [], &quot;items&quot;: {}, &quot;duplicates&quot;: 0, &quot;fetches&quot;: 0, &quot;crash_fired&quot;: False}

    def _save(self) -&gt; None:
        payload = json.dumps(self.state, ensure_ascii=False, indent=2)
        tmp = self.state_path.with_suffix(&quot;.tmp&quot;)
        tmp.write_text(payload, encoding=&quot;utf-8&quot;)
        for attempt in range(6):
            try:
                tmp.replace(self.state_path)  # 原子替换：要么旧状态，要么完整新状态
                return
            except PermissionError:
                time.sleep(0.03 * (attempt + 1))  # Windows 上索引/杀毒可能短暂占用目标文件
        self.state_path.write_text(payload, encoding=&quot;utf-8&quot;)

    def _fetch_robots(self) -&gt; list[str]:
        try:
            req = urllib.request.Request(self.base + &quot;/robots.txt&quot;, headers={&quot;User-Agent&quot;: USER_AGENT})
            with urllib.request.urlopen(req, timeout=2) as resp:
                text = resp.read().decode(&quot;utf-8&quot;, &quot;replace&quot;)
        except Exception:
            return []  # 取不到 robots 时保守做法是暂停；Demo 为简化返回空
        return [line.split(&quot;:&quot;, 1)[1].strip() for line in text.splitlines()
                if line.lower().startswith(&quot;disallow:&quot;) and line.split(&quot;:&quot;, 1)[1].strip()]

    def allowed(self, url: str) -&gt; bool:
        path = urlparse(url).path
        return not any(path.startswith(prefix) for prefix in self.robots)

    def fetch(self, url: str) -&gt; str:
        last = &quot;unknown&quot;
        for attempt in range(1, MAX_RETRIES + 1):
            try:
                req = urllib.request.Request(self.base + url, headers={&quot;User-Agent&quot;: USER_AGENT})
                with urllib.request.urlopen(req, timeout=3) as resp:
                    time.sleep(0.01)  # 限速占位：真实采集按站点条款与速率配置
                    return resp.read().decode(&quot;utf-8&quot;, &quot;replace&quot;)
            except urllib.error.HTTPError as exc:
                if exc.code == 401:
                    raise LoginRequired(&quot;login_required&quot;) from exc
                last = f&quot;HTTP {exc.code}&quot;
                if exc.code == 429:
                    time.sleep(min(float(exc.headers.get(&quot;Retry-After&quot;, &quot;0.05&quot;)), 0.2))
                    continue
                if 500 &lt;= exc.code &lt; 600:
                    time.sleep(0.02 * attempt)
                    continue
                raise FetchError(last) from exc
        raise FetchError(f&quot;retries_exhausted:{last}&quot;)

    def run(self) -&gt; None:
        for seed in SEEDS:
            st = self.state[&quot;seeds&quot;].setdefault(seed, {&quot;status&quot;: &quot;pending&quot;, &quot;next&quot;: seed, &quot;pages&quot;: 0})
            if st[&quot;status&quot;] in (&quot;completed&quot;, &quot;needs_human&quot;, &quot;skipped_robots&quot;, &quot;failed&quot;):
                continue
            if not self.allowed(seed):
                st.update(status=&quot;skipped_robots&quot;, reason=&quot;robots_disallow&quot;)
                self._save()
                continue
            st[&quot;status&quot;] = &quot;in_progress&quot;
            self._save()
            while st[&quot;next&quot;] and st[&quot;pages&quot;] &lt; MAX_PAGES_PER_SEED:
                url = st[&quot;next&quot;]
                if url in self.state[&quot;done_pages&quot;]:
                    break
                if not self.allowed(url):
                    st.update(status=&quot;skipped_robots&quot;, reason=f&quot;robots_disallow:{url}&quot;)
                    self._save()
                    break
                try:
                    html = self.fetch(url)
                except LoginRequired:
                    st.update(status=&quot;needs_human&quot;, reason=&quot;login_required&quot;)
                    self._save()
                    break
                except FetchError as exc:
                    st.update(status=&quot;failed&quot;, reason=str(exc))
                    self._save()
                    break
                for sku, href, name, price, rating in ITEM_RE.findall(html):
                    if sku in self.state[&quot;items&quot;]:
                        self.state[&quot;duplicates&quot;] += 1
                        continue
                    self.state[&quot;items&quot;][sku] = {&quot;sku&quot;: sku, &quot;name&quot;: name, &quot;price&quot;: float(price),
                                                &quot;rating&quot;: float(rating), &quot;url&quot;: href, &quot;source&quot;: url}
                m = NEXT_RE.search(html)
                nxt = m.group(1) if m else None
                st[&quot;pages&quot;] += 1
                self.state[&quot;done_pages&quot;].append(url)
                st[&quot;next&quot;] = nxt
                if not nxt:
                    st[&quot;status&quot;] = &quot;completed&quot;
                self._save()  # 检查点：本页数据、下一页指针、已完成页一起原子落盘
                self.state[&quot;fetches&quot;] += 1
                if self.state[&quot;fetches&quot;] == CRASH_AFTER and not self.state[&quot;crash_fired&quot;]:
                    self.state[&quot;crash_fired&quot;] = True
                    self._save()
                    raise SimulatedCrash(f&quot;进程在第 {CRASH_AFTER} 个成功页之后被终止（模拟）&quot;)
            if st[&quot;status&quot;] == &quot;in_progress&quot;:
                st[&quot;status&quot;] = &quot;completed&quot;
            self._save()


def main() -&gt; None:
    server = ThreadingHTTPServer((&quot;127.0.0.1&quot;, 0), Handler)
    base = f&quot;http://127.0.0.1:{server.server_address[1]}&quot;
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        with tempfile.TemporaryDirectory(prefix=&quot;collect-demo-&quot;) as workdir:
            c1 = Collector(base, workdir)
            print(&quot;== 第一次运行 ==&quot;)
            try:
                c1.run()
            except SimulatedCrash as exc:
                print(f&quot;[crash] {exc}&quot;)
            print(f&quot;检查点已落盘：完成页 {len(c1.state[&#39;done_pages&#39;])}，已收集 {len(c1.state[&#39;items&#39;])} 条&quot;)
            c2 = Collector(base, workdir)  # 重新从磁盘加载状态：等价于新进程
            print(&quot;== 重启后恢复运行 ==&quot;)
            nxt = c2.state[&quot;seeds&quot;][&quot;/catalog/meters?page=1&quot;][&quot;next&quot;]
            print(f&quot;resume：从磁盘恢复 {len(c2.state[&#39;done_pages&#39;])} 个已完成页；meters 从 {nxt} 继续&quot;)
            c2.run()
            state = c2.state
            out = Path(workdir) / &quot;items.jsonl&quot;
            out.write_text(&quot;&quot;.join(json.dumps(v, ensure_ascii=False) + &quot;\\n&quot; for _, v in sorted(state[&quot;items&quot;].items())), encoding=&quot;utf-8&quot;)
            print(&quot;\\n== 采集结果 ==&quot;)
            for seed in SEEDS:
                st = state[&quot;seeds&quot;][seed]
                print(f&quot;  {seed:&lt;32} {st[&#39;status&#39;]:&lt;14} pages={st[&#39;pages&#39;]} reason={st.get(&#39;reason&#39;, &#39;-&#39;)}&quot;)
            print(f&quot;唯一商品 {len(state[&#39;items&#39;])} 个（原始条目 {len(state[&#39;items&#39;]) + state[&#39;duplicates&#39;]}，去重 {state[&#39;duplicates&#39;]} 个）；items.jsonl {out.stat().st_size} 字节&quot;)
            print(&quot;关键请求计数：sensors?page=2=%d  meters?page=3=%d  restricted=%d  admin=%d  robots=%d  总请求=%d&quot; % (
                HITS[&quot;/catalog/sensors?page=2&quot;], HITS[&quot;/catalog/meters?page=3&quot;], HITS[&quot;/catalog/restricted?page=1&quot;],
                HITS[&quot;/admin/export&quot;], HITS[&quot;/robots.txt&quot;], sum(HITS.values())))
            print(&quot;样本条目：&quot;)
            for sku in (&quot;S-01&quot;, &quot;M-02&quot;, &quot;R-04&quot;):
                print(&quot;  &quot; + json.dumps(state[&quot;items&quot;][sku], ensure_ascii=False))
            blocked = state[&quot;seeds&quot;][&quot;/catalog/restricted?page=1&quot;]
            print(f&quot;人工接管提示：{blocked[&#39;reason&#39;]} → 暂停该 seed，不重试；其余 seed 不受影响&quot;)
    finally:
        server.shutdown()
        server.server_close()


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p>实际运行输出（Python 3.12，本机一次运行）：</p><pre><code>== 第一次运行 ==
[crash] 进程在第 5 个成功页之后被终止（模拟）
检查点已落盘：完成页 5，已收集 10 条
== 重启后恢复运行 ==
resume：从磁盘恢复 5 个已完成页；meters 从 /catalog/meters?page=3 继续

== 采集结果 ==
  /catalog/sensors?page=1          completed      pages=3 reason=-
  /catalog/meters?page=1           completed      pages=3 reason=-
  /catalog/relays?page=1           completed      pages=3 reason=-
  /catalog/restricted?page=1       needs_human    pages=0 reason=login_required
  /admin/export                    skipped_robots pages=0 reason=robots_disallow
唯一商品 17 个（原始条目 18，去重 1 个）；items.jsonl 2238 字节
关键请求计数：sensors?page=2=3  meters?page=3=2  restricted=1  admin=0  robots=2  总请求=15
样本条目：
  {&quot;sku&quot;: &quot;S-01&quot;, &quot;name&quot;: &quot;压力传感器 P1&quot;, &quot;price&quot;: 128.0, &quot;rating&quot;: 4.6, &quot;url&quot;: &quot;/p/s-01&quot;, &quot;source&quot;: &quot;/catalog/sensors?page=1&quot;}
  {&quot;sku&quot;: &quot;M-02&quot;, &quot;name&quot;: &quot;钳形表 C2&quot;, &quot;price&quot;: 268.0, &quot;rating&quot;: 4.6, &quot;url&quot;: &quot;/p/m-02&quot;, &quot;source&quot;: &quot;/catalog/meters?page=1&quot;}
  {&quot;sku&quot;: &quot;R-04&quot;, &quot;name&quot;: &quot;电压监测继电器 K4&quot;, &quot;price&quot;: 150.0, &quot;rating&quot;: 4.6, &quot;url&quot;: &quot;/p/r-04&quot;, &quot;source&quot;: &quot;/catalog/relays?page=2&quot;}
人工接管提示：login_required → 暂停该 seed，不重试；其余 seed 不受影响</code></pre><p>逐段看。第一轮在第 5 个成功页（<code>sensors</code> 3 页 + <code>meters</code> 前 2 页）之后崩溃，落盘的检查点显示已完成 5 页、已收集 10 条；第二轮从磁盘恢复后没有重抓任何已完成页，而是从 <code>/catalog/meters?page=3</code> 继续，最终 3 个目录 seed 全部完成，<code>restricted</code> 因 401 进入 <code>needs_human</code>（<code>pages=0</code>，没有反复重试），<code>/admin/export</code> 在发请求前就被 robots 规则跳过。请求计数证明了幂等与重试行为：<code>sensors?page=2</code> 恰好 3 次请求（2 次 503 + 1 次成功），<code>meters?page=3</code> 恰好 2 次（1 次 429 + 1 次成功），<code>/admin/export</code> 为 0 次；<code>robots.txt</code> 为 2 次，因为两个 <code>Collector</code> 实例（等价于崩溃前后两个进程）各自读取了一次 robots。唯一商品 17 个、原始条目 18 条、去重 1 个：<code>R-04</code> 在 relays 第 2 页首次入库，第 3 页再次出现时被 SKU 键拦下，并保留了首次出现的来源页；若用 URL 或行号当键，这个重复就会被漏掉或错位。登录墙的处理也符合预期：<code>restricted</code> 被标为 <code>needs_human</code> 且记录了 <code>login_required</code>，其余 seed 不受影响，交付报告能明确说明“3 个目录采完、1 个待人工、1 个按 robots 排除”。</p><p>这个 Demo 的边界要讲清：它是 HTTP 抓取器而非真实浏览器，没有执行 JavaScript，也没有处理登录会话或验证码；“崩溃”是脚本内抛异常，不等于真实进程被杀，但它验证了“只靠磁盘状态即可恢复”的语义；夹具站点固定、无动态渲染、无反爬、无速率配额，因此 <code>time.sleep</code> 只是占位；状态文件没有租约与并发锁，单进程顺序执行才成立；机器人规则只实现了 <code>Disallow</code> 前缀匹配，真实解析还需处理 <code>User-agent</code> 分组、<code>Allow</code> 优先级与爬取延迟。把这些边界补齐，才是可上生产的采集器。</p><p>如果页面必须由真实浏览器渲染或需要复用登录态，可把 <code>fetch()</code> 换成 Playwright 适配器（下面为<strong>示意代码，本机未安装 Playwright 与浏览器，未执行</strong>；API 细节以 Playwright 官方文档为准）。注意登录态文件与浏览器上下文属于敏感资产：存放在受控目录、加密或由密钥管理托管、按会话过期清理，且不要进入模型上下文或日志：</p><pre><code># 示意：Playwright 同步 API 适配器（未在本机执行；选择器按目标站点调整）
from playwright.sync_api import sync_playwright

def fetch_with_browser(url: str, session_path: str = &quot;state/session.json&quot;) -&gt; str:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(storage_state=session_path if Path(session_path).exists() else None)
        page = context.new_page()
        try:
            resp = page.goto(url, wait_until=&quot;domcontentloaded&quot;, timeout=30_000)
            if resp is not None and resp.status == 401:
                raise LoginRequired(&quot;login_required&quot;)
            page.wait_for_selector(&quot;li[data-sku]&quot;, timeout=10_000)   # 等待动态列表渲染
            html = page.locator(&quot;body&quot;).inner_html()
            context.storage_state(path=session_path)                # 仅保存受控会话，不记录内容
            return html
        finally:
            context.close()
            browser.close()</code></pre><h2 id="失效反例-检查点写早了-恢复后漏页又重复" tabindex="-1">失效反例：检查点写早了，恢复后漏页又重复 <a class="header-anchor" href="#失效反例-检查点写早了-恢复后漏页又重复" aria-label="Permalink to &quot;失效反例：检查点写早了，恢复后漏页又重复&quot;">​</a></h2><p><strong>现象</strong>：一个电商价格采集任务在预发环境跑得很好，上线后按每半小时一轮运行。某晚发布重启，采集器从“上次记录”恢复，但最终报告少了 6 个商品、多了 9 条重复。值班同学先怀疑是页面改版，手工打开页面发现商品都在；再查状态文件，最后一轮的 <code>done_pages</code> 里有第 3 页，但 <code>items</code> 里没有这一页的商品；第 4 页的条目重复出现在两轮结果里。更严重的是，需要登录的“会员价”seed 每 5 分钟重试一次，一晚打了 400 多次 401，触发了站点风控，连正常账号都被临时限制。</p><p><strong>根因</strong>有四处。第一，<strong>提交顺序反了</strong>：代码在抓取前就把当前页写进 <code>done_pages</code>，抓取或解析失败后没有回滚，恢复时直接跳过该页，造成静默漏页；第二，<strong>没有稳定业务键去重</strong>：结果按“页 + 行号”写入，重启后从不同页边界开始，同一商品被记成两条；第三，<strong>重试不分类型</strong>：401 被当成网络错误指数退避无限重试，既没有转人工也没有次数上限；第四，<strong>翻页没有固定排序</strong>：价格排序活动期间商品会移动，第 3 页与第 4 页的边界在两轮之间变化，导致部分条目漂移与重复。四个缺陷各自都不致命，但在“重启 + 活动改价”的同一晚叠加，最终报告数量与真实目录对不上，采到的数据既少又重复。</p><p><strong>验证</strong>：在测试环境用夹具站点复现。先构造“抓取前写 done_pages、解析时抛错”的故障注入，恢复后对账 <code>done_pages</code> 与 <code>items</code> 的来源页，立刻看到某页标记完成却没有条目；再在两次运行之间改动列表顺序，比较按 SKU 去重与按行号写入的结果，后者重复 9 条、缺失 6 条。最后把 401 的 fixture 连续跑 20 次，观察请求计数：旧实现重试 20 次并一直占用该 seed，新实现 1 次即暂停为 <code>needs_human</code>、其余 seed 正常完成。修复后重复同一组注入：崩溃发生在提交前后各一次，最终唯一商品数与原始条目数、去重数、失败页数完全对账，<code>done_pages</code> 与 <code>items</code> 的来源页一一对应；登录墙只请求一次并等待人工。</p><p><strong>对策</strong>：第一，<strong>把一页当作一个事务</strong>：合并条目、计算下一页、更新已完成页，三者原子提交；提交前崩溃就重做，提交后崩溃就跳过。第二，<strong>业务键去重</strong>：用 SKU/编码等稳定键，结果表加唯一约束；对没有稳定键的站点使用规范化组合键并标注弱键；每一轮记录原始条数、唯一数、去重数与来源页，做自动对账。第三，<strong>重试分类与上限</strong>：429/5xx/超时按 <code>Retry-After</code> 与带抖动的指数退避重试，设总次数、总时长与速率上限；401/403/验证码/robots 属于不可重试边界，立即暂停或跳过并写清原因；连续空解析触发暂停。第四，<strong>翻页与快照</strong>：优先级按站点提供的稳定排序或游标分页；无法稳定排序时，在任务开始记录目录快照或时间窗，接受“同一轮内一致、跨轮可能变化”，并把抓取时间写入每条记录。第五，<strong>让恢复能力进入回归</strong>：在 CI 里对采集器做崩溃注入（提交前后各崩一次）、返回 503/429 的夹具、登录墙夹具、重复条目与翻页漂移夹具；任何解析或状态机改动都必须通过恢复与对账测试。</p><div class="callout warn"><div class="callout-title">采集场景里最容易越界的三个“优化”</div><ul><li><strong>把重试当成万能药</strong>：401、验证码、条款禁止都不该靠重试解决；高频重试只会升级为风控或安全事故。</li><li><strong>为了“更稳”把整页 HTML 与会话都存下来</strong>：这会放大敏感数据与登录态的暴露面；只存任务需要的字段与必要的脱敏快照，并设保留期。</li><li><strong>让模型直接决定进度与跳过规则</strong>：模型可以辅助判断页面与字段，但状态机、幂等与边界必须由代码控制，否则恢复语义不可测。</li></ul></div><h2 id="上线检查清单" tabindex="-1">上线检查清单 <a class="header-anchor" href="#上线检查清单" aria-label="Permalink to &quot;上线检查清单&quot;">​</a></h2><ol class="steps"><li><strong>任务规格可校验</strong>：seed、允许域名与路径、可跟随链接、字段 schema、最大页数、速率与预算；规格有版本号并随任务保存。</li><li><strong>先读 robots 与条款</strong>：发请求前解析 robots 规则；确认站点条款允许自动化采集；禁止的路径与未授权内容不抓取，不用换 IP、伪造指纹等方式绕过。</li><li><strong>一页一检查点</strong>：条目、下一页指针、已完成页一起原子提交；状态文件/事务带版本与校验；提交顺序不要颠倒。</li><li><strong>幂等键与唯一约束</strong>：用稳定业务键去重；结果表唯一约束；重复页、重复条目、弱键都计数并在报告中说明。</li><li><strong>重试分类</strong>：5xx/超时/429 指数退避 + 抖动 + 上限，尊重 <code>Retry-After</code>；401/403、验证码、robots 禁止立即暂停或跳过，不自动重试。</li><li><strong>状态机清晰</strong>：<code>pending / in_progress / completed / needs_human / skipped_robots / failed</code>；终态不被重试唤醒；人工可查看原因并重置。</li><li><strong>登录墙与验证码转人工</strong>：隔离浏览器会话；会话文件加密且不进日志/模型；人工登录后通过受控事件恢复；验证码不自动绕过。</li><li><strong>限速与预算</strong>：按站点条款与配额设置并发与间隔；设最大页数、最大请求数、最长墙钟时间与成本上限；触顶时保存状态并标记未完成。</li><li><strong>数据最小化</strong>：只抽取任务需要的字段；页面内容进入模型前过滤、截断并视为不可信；快照含个人信息时脱敏并设保留期与删除流程。</li><li><strong>证据与对账</strong>：每条记录带来源 URL 与抓取时间；报告列完成 seed、失败页与原因、robots 排除、待人工、原始/唯一/去重数与对账结果。</li><li><strong>崩溃注入回归</strong>：在提交前、提交后、解析中、限流中、登录墙场景下验证恢复；故障注入至少覆盖 503、429、401、重复项、空页面与发布重启。</li><li><strong>人工运营就绪</strong>：谁处理 <code>needs_human</code>、SLA 多长、如何通知、恢复与关闭记录；定期检查被暂停 seed 是否无限期积压。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>以下资料用于说明网页抓取、浏览器自动化、状态恢复与访问约定的通用做法；各站点条款、robots 规则、浏览器版本与 API 细节会变化，以官方文档与站点政策为准（截至 2026-12）。</p><ul><li><strong>A</strong> Playwright 官方文档：<em>Browsers / Pages / Locators / Storage state / Authentication</em> 等章节（2026-12 查阅）：浏览器上下文、会话状态保存与等待机制；本页的适配器仅为示意，API 以官方文档为准，且未在本机执行。</li><li><strong>A</strong> RFC 9309，<em>Robots Exclusion Protocol</em>（2022）：<code>robots.txt</code> 的解析与匹配语义，包括 <code>User-agent</code>、<code>Allow</code>、<code>Disallow</code> 与最长匹配原则；Demo 只实现 <code>Disallow</code> 前缀简化，生产应按规范解析。</li><li><strong>A</strong> RFC 9110，<em>HTTP Semantics</em>（2022）：状态码语义，429（Too Many Requests）、503（Service Unavailable）、401/403 与 <code>Retry-After</code> 的定义；用于重试分类与暂停策略的依据。</li><li><strong>A</strong> MDN Web Docs：<em>HTTP response status codes</em> 与 <em>Retry-After</em> 等条目（2026-12 查阅）：429/503 与重试等待的实践口径；具体站点行为仍以实际响应为准。</li><li><strong>B</strong> Temporal 官方文档：<em>Durable Execution / Activities / Retries / Heartbeats</em>（2026-12 查阅）：持久执行、活动重试、心跳与事件历史的工程模型；用于对照检查点、租约与可恢复任务的语义，不要求必须采用该产品。</li><li><strong>C</strong> Kleppmann, M.，<em>Designing Data-Intensive Applications</em>（O&#39;Reilly，2017）：至少一次投递、幂等写、唯一约束与原子提交的经典讨论；用于解释“提交顺序决定漏页还是重复”。</li><li><strong>C</strong> OWASP GenAI Security Project，<em>OWASP Top 10 for LLM Applications 2025</em>（LLM01 提示注入、LLM06 过度代理等）：当页面内容进入模型抽取或决策时的间接注入与过度代理风险参考；采集边界仍需以站点条款与授权为准。</li><li><strong>D</strong> 本页的夹具站点、4 类目录/登录页、<code>S-01</code> 至 <code>R-05</code> 等商品、价格与评分、崩溃点（第 5 个成功页）、重试次数、请求计数与输出，均为构造示例，仅用于演示可恢复采集的工程方法；不代表任何真实站点、业务数据或性能指标。</li></ul><p><strong>边界声明</strong>：本页只讨论在授权范围内、遵守站点条款与 robots 约定的工程采集方法，不提供绕过登录、验证码、访问控制、反爬或付费墙的手段；不鼓励高频抓取、规避速率限制或采集未授权数据。真实采集前应确认目标站点的使用条款、<code>robots.txt</code>、数据授权与适用法律（含个人信息保护与数据库权利等），必要时取得书面许可或改用官方 API。Demo 运行在本机临时服务上，不访问任何外部站点；生产中使用真实浏览器与登录态时，须对会话凭据加密、隔离、限权并审计，按数据分类设置保留与删除策略，并在页面结构变化、登录失效或条款不明时暂停采集、转人工确认。</p>`,43)])])}const g=e(r,[["render",u]]);export{p as __pageData,g as default};
