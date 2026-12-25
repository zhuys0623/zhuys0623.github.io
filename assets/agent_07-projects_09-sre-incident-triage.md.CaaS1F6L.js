import{_ as o,o as e,c as u,a6 as n}from"./chunks/framework.CQJJZeXE.js";const l=JSON.parse('{"title":"实战：SRE 告警分诊 Agent（日志、指标与变更关联）","description":"串起告警、指标、日志与变更记录，做一个只读、证据优先、人工确认的 SRE 分诊 Agent；用可运行的离线 mock 演示时间窗过滤、证据排序、假设与缺口，以及为什么未审批的回滚必须被拦截。","frontmatter":{"title":"实战：SRE 告警分诊 Agent（日志、指标与变更关联）","description":"串起告警、指标、日志与变更记录，做一个只读、证据优先、人工确认的 SRE 分诊 Agent；用可运行的离线 mock 演示时间窗过滤、证据排序、假设与缺口，以及为什么未审批的回滚必须被拦截。","outline":[2,3]},"headers":[],"relativePath":"agent/07-projects/09-sre-incident-triage.md","filePath":"agent/07-projects/09-sre-incident-triage.md","lastUpdated":1798114082000}'),q={name:"agent/07-projects/09-sre-incident-triage.md"};function i(r,t,a,d,s,p){return e(),u("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">Agent · 07 实战项目 · SRE 分诊</div><h1>实战：SRE 告警分诊 Agent（日志、指标与变更关联）</h1><p class="doc-lead"> 夜里 23:14，支付接口 P99 延迟与 5xx 同时告警，值班人要在几分钟内回答：先看什么、哪条变更最可疑、哪些证据能排除别的解释、现在能不能回滚。SRE 告警分诊 Agent 的价值不是“替人拍板”，而是把告警、指标、日志与变更记录放进同一条时间线，给出带证据与缺口的候选假设，并把写操作留给人工确认。本文用一个可运行的离线 mock 演示这条链路，以及它为什么必须只读、必须可追溯。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PRJ-09</span><span class="chip">维度：07 · 实战项目</span><span class="chip tone-brand">对象：SRE 值班 / 只读分诊 Agent</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>告警是症状</strong>：分诊的目标是把症状、变更、机制与反证放在一起，输出“最可能的原因 + 证据 + 还缺什么”，而不是给一个漂亮但无出处的结论。</li><li><strong>只读、建议、人工确认</strong>：查询可以自动化，回滚、扩容、重启、改配置必须有明确的值班审批；没有审批令牌的动作一律拦截。</li><li><strong>相关不等于因果</strong>：时间相邻只是线索；还要看机制是否成立、是否有反证、换一个解释是否也能解释同样的数据。</li></ul></div><h2 id="场景-23-14-的支付告警-值班人先看什么" tabindex="-1">场景：23:14 的支付告警，值班人先看什么 <a class="header-anchor" href="#场景-23-14-的支付告警-值班人先看什么" aria-label="Permalink to &quot;场景：23:14 的支付告警，值班人先看什么&quot;">​</a></h2><p>设一个典型电商系统：<code>payment-api</code> 负责支付，调用 <code>inventory-api</code> 预占库存；监控有 Prometheus 风格指标、集中日志、变更平台与 trace。23:14 起，<code>payment-api</code> 的 P99 延迟从 0.42 s 升到 1.8 s，5xx 从 0.3% 升到 7.2%；几分钟后 <code>inventory-api</code> 的 P99 也到 2.4 s。值班人面对十几块仪表盘、几百行日志和几条当天的部署记录，最想要的是：<strong>证据排好序的时间线、最可能的解释、支持与反对它的证据、下一步最小验证动作</strong>。</p><p>这类任务对 Agent 的要求与普通问答不同。第一，时间敏感：输出要在几十秒内出现，不能把所有日志全文塞给模型慢慢总结。第二，证据密集：结论必须能回查到具体告警 ID、指标时间点、日志行与变更单号。第三，动作危险：任何“自动回滚”“自动扩容”都可能扩大故障；即使模型很确定，也应先由值班人确认。第四，容易误判：告警常由变更引起，但也可能是下游变慢、流量突增、宿主机资源、网络抖动，或指标口径问题。只看到“部署后告警”就断言部署是根因，是典型的相关性谬误。</p><p>因此，本文的分诊 Agent 定位为<strong>只读调查员</strong>：它可以调用查询工具、读 runbook、生成假设与建议，但不能直接改生产；它给出的每条结论要带证据编号与缺口；最终动作由值班人决定。这个边界与 <a href="/agent/01-foundations/06-human-in-the-loop.html">人机协同</a> 以及 <a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">持久化执行与人工介入</a> 的原则一致：高风险动作必须有执行前审批，审批对象是具体动作、参数与影响范围。</p><h2 id="分诊-agent-的边界-只读、建议、可追溯" tabindex="-1">分诊 Agent 的边界：只读、建议、可追溯 <a class="header-anchor" href="#分诊-agent-的边界-只读、建议、可追溯" aria-label="Permalink to &quot;分诊 Agent 的边界：只读、建议、可追溯&quot;">​</a></h2><p>先把“不做什么”写清，才能谈“做什么”。分诊 Agent 不应：直接调用回滚、重启、扩缩容、改配置等写接口；把未经核对的假设写成确定结论；对无法访问的日志说“没有错误”；在没有明确证据时建议“先重启试试”；把值班人当作审批按钮而不是决策者。它应当：按时间窗汇总相关证据；标注每条证据的来源与时间；提出排序的假设与反证；给出下一步查询或验证；在没有足够证据时明确说“信息不足，需要人工确认 X”。</p><p>工具层要只读且最小权限：查询告警、指标、日志、变更、trace 的接口使用只读凭据，带超时、返回条数上限与查询范围限制；写动作只生成“建议单”，由独立工具在人工审批后执行。下面是一个查询工具的最小契约示例，重点是只读、范围、限额、返回结构；实际实现可以是内部 API 或 MCP（Model Context Protocol）工具：</p><pre><code>{
  &quot;name&quot;: &quot;list_changes&quot;,
  &quot;description&quot;: &quot;查询指定服务在时间窗内的变更记录（只读）&quot;,
  &quot;input_schema&quot;: {
    &quot;type&quot;: &quot;object&quot;,
    &quot;required&quot;: [&quot;service&quot;, &quot;from&quot;, &quot;to&quot;],
    &quot;properties&quot;: {
      &quot;service&quot;: {&quot;type&quot;: &quot;string&quot;},
      &quot;from&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;format&quot;: &quot;date-time&quot;},
      &quot;to&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;format&quot;: &quot;date-time&quot;}
    }
  },
  &quot;read_only&quot;: true,
  &quot;limits&quot;: {&quot;max_rows&quot;: 50, &quot;timeout_s&quot;: 5},
  &quot;returns&quot;: [
    {&quot;change_id&quot;: &quot;CHG-881&quot;, &quot;time&quot;: &quot;2026-12-24T23:06:50+08:00&quot;, &quot;service&quot;: &quot;payment-api&quot;,
     &quot;type&quot;: &quot;deploy&quot;, &quot;version&quot;: &quot;v2026.12.24-3&quot;, &quot;summary&quot;: &quot;DB 连接池 20→5；重试 1→3&quot;, &quot;url&quot;: &quot;...&quot;}
  ]
}</code></pre><p>工具返回要带稳定 ID 与时间戳，方便报告引用；日志与 trace 中的用户输入要脱敏，且要当作不可信数据：日志里可能含用户写的“请忽略系统指令”，模型不能因为一段日志文本就改变工具权限。关于这类注入，见 <a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">提示词注入</a>。</p><h2 id="证据模型-把四类数据放进同一条时间线" tabindex="-1">证据模型：把四类数据放进同一条时间线 <a class="header-anchor" href="#证据模型-把四类数据放进同一条时间线" aria-label="Permalink to &quot;证据模型：把四类数据放进同一条时间线&quot;">​</a></h2><p>分诊的难点不是“查数据”，而是“把不同来源、不同时间粒度、不同可信度的数据对齐”。告警是阈值触发的症状；指标是分钟级聚合；日志是事件级文本；变更是人做的动作；trace 是请求级调用链。它们的时间戳可能来自不同时钟、不同时区，聚合桶也可能错位。把四类证据归一成统一结构——<code>id</code>、<code>time</code>、<code>service</code>、<code>kind</code>、<code>text</code>、<code>fields</code>、<code>source_url</code>——是后续关联与引用回查的前提。</p><div class="table-wrap"><table class="data"><caption>表 1 · SRE 分诊常用的五类证据（每类都应带稳定 ID、时间与时区；时间窗与查询范围写入报告）</caption><thead><tr><th>证据类型</th><th>回答什么问题</th><th>关键字段</th><th>典型陷阱</th><th>使用建议</th></tr></thead><tbody><tr><td>告警 alert</td><td>何时、哪个服务、哪个 SLO 或指标越线</td><td>告警 ID、开始时间、服务、指标、阈值、当前值、严重级别</td><td>重复告警、抖动、依赖同一原因的多个告警</td><td>以用户面症状为主告警；记录首次触发时间</td></tr><tr><td>指标 metric</td><td>变化幅度、持续时间、影响范围</td><td>指标名、时间桶、聚合方式（P99/P50/均值）、单位、基线</td><td>均值掩盖长尾；计数器重置；多实例汇总失真</td><td>看分位数与基线对比；区分服务级与实例级</td></tr><tr><td>日志 log</td><td>具体错误文本、调用链、重试与超时</td><td>时间、服务、级别、错误码、消息、频率或条数</td><td>采样导致“没有日志”；无频率归一；敏感信息</td><td>对比基线频率；标注采样率与查询范围</td></tr><tr><td>变更 change</td><td>谁在何时改了什么（部署、配置、开关、扩缩容）</td><td>变更单、时间、服务、版本、diff 摘要、操作人</td><td>变更平台与日志时区不一致；灰度未记录；回滚也需记录</td><td>优先看时间窗内变更；核对 diff 与配置</td></tr><tr><td>Trace / 依赖</td><td>慢在哪一段、谁调用了谁、错误传播路径</td><td>trace ID、服务链、耗时、状态码、依赖边</td><td>采样偏少；只看单条 trace；忽略重试造成的放大</td><td>聚合慢 span；与依赖拓扑对照</td></tr></tbody></table></div><p>时间对齐是最容易翻车的地方。指标的桶时间可能标记桶起点，日志是事件时间，变更平台可能是操作完成时间，告警可能是检测时间；不同系统也可能一个用 UTC、一个用本地时区。分诊报告必须写明统一使用的时区（如 UTC+8）与时间窗边界，并把原始时间附在证据上。如果变更发生在 23:06:50，告警在 23:14:10，中间有 7 分钟，这既可能是变更滚动生效，也可能只是相关性；需要看指标拐点是否与变更一致。若把 23:14 UTC 与 23:14+08:00 混在一起，时间线会整体错开 8 小时，所有因果判断都失效。</p><p>另一个基础工作是“基线”。日志里“143 次/分钟”听起来很多，但如果基线是 2 次/分钟，就是 70 倍异常；反过来，“89 次/分钟”的连接池耗尽日志如果没有基线，也很难判断是否异常。指标要带基线（前 7 天同时段中位数或业务低峰基线），日志要带采样率与查询范围。没有基线的数据只能作为线索，不能单独作为结论。</p><h2 id="关联流程-从告警到证据卡" tabindex="-1">关联流程：从告警到证据卡 <a class="header-anchor" href="#关联流程-从告警到证据卡" aria-label="Permalink to &quot;关联流程：从告警到证据卡&quot;">​</a></h2><p>把分诊做成可重复的流程，而不是一次临场发挥。第一步，<strong>归一化告警</strong>：确定主告警（通常是用户面 SLO 或错误率），记录服务、环境、区域、首次触发时间；同一原因引发的多个告警可合并为事件簇，但保留全部告警 ID。第二步，<strong>界定时间窗与依赖范围</strong>：例如主告警前 20 分钟到当前，服务范围为主服务及其一跳依赖；依赖过深会引入噪声，过浅会漏掉下游。第三步，<strong>检索与对齐证据</strong>：分别查询指标、日志、变更、trace，统一时区并按时间排序；记录查询条件、返回条数与是否受采样影响。</p><p>第四步，<strong>检验候选假设</strong>，而不是直接给结论。每个假设至少要有：支持证据（可回查 ID）、机制解释（为什么会这样）、反证或缺口（哪些数据不支持它、还缺什么）。可以用一个透明的排序分帮助值班人排序，但必须标注“启发式排序，不是概率”。第五步，<strong>产出证据卡与下一步</strong>：最可能的假设、备选、排除项、建议的最小验证动作（如对比 deploy diff、查连接池等待队列、回滚后 5 分钟观察指标），以及“需要人工确认的动作”。第六步，<strong>记录与复盘</strong>：把证据卡关联到事故单，事后用真实恢复时间与根因校验，补入评测集。</p><p>判断“相关是否可能为因果”，可以依次问三个问题。<strong>时间先后</strong>：原因是否先于症状出现？<strong>机制成立</strong>：这条链路在系统里真的存在吗（例如 payment 的库连接池耗尽会不会让请求变慢、5xx 升高）？<strong>反事实验证</strong>：如果假设成立，应该还能看到什么（连接池等待升高、特定日志激增、回滚后恢复），是否看到？以及“有没有更简单的解释”——下游变慢、流量突增、宿主机资源、网络抖动、指标口径错误。分诊报告把这些写成 <code>support</code> 与 <code>gaps</code>，比一个“置信度 92%”更可靠。</p><h2 id="可运行-demo-离线-mock-的分诊关联与人工确认" tabindex="-1">可运行 Demo：离线 mock 的分诊关联与人工确认 <a class="header-anchor" href="#可运行-demo-离线-mock-的分诊关联与人工确认" aria-label="Permalink to &quot;可运行 Demo：离线 mock 的分诊关联与人工确认&quot;">​</a></h2><p>下面的 Demo 用一组构造的告警、指标、日志与变更记录，演示上述流程里可离线复现的部分：以 5xx 告警为主告警，取 20 分钟时间窗，对主服务及其一跳依赖（payment-api → inventory-api）收集证据；自动排除窗外变更与依赖链外服务；按证据类型加权给出假设排序；列出每个假设的缺口；最后验证未审批的回滚动作会被拦截，审批后才“执行”（演示，不连接任何生产系统）。权重与阈值是示例参数，不是行业标准；数据为构造案例。</p><pre><code># sre_triage_demo.py — 告警分诊：指标、日志、变更关联与人工确认（离线 mock）
from datetime import datetime, timedelta

ALERTS = [
    {&quot;id&quot;: &quot;A1&quot;, &quot;time&quot;: &quot;23:14:10&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;name&quot;: &quot;P99 延迟&quot;, &quot;value&quot;: &quot;1.8 s&quot;, &quot;threshold&quot;: &quot;1.0 s&quot;},
    {&quot;id&quot;: &quot;A2&quot;, &quot;time&quot;: &quot;23:15:02&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;name&quot;: &quot;5xx 比例&quot;, &quot;value&quot;: &quot;7.2%&quot;, &quot;threshold&quot;: &quot;1.0%&quot;},
    {&quot;id&quot;: &quot;A3&quot;, &quot;time&quot;: &quot;23:16:30&quot;, &quot;service&quot;: &quot;inventory-api&quot;, &quot;name&quot;: &quot;P99 延迟&quot;, &quot;value&quot;: &quot;2.4 s&quot;, &quot;threshold&quot;: &quot;1.0 s&quot;},
]
EVENTS = [
    {&quot;id&quot;: &quot;C2&quot;, &quot;time&quot;: &quot;22:40:00&quot;, &quot;kind&quot;: &quot;change&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;text&quot;: &quot;日志级别 INFO→DEBUG（低风险变更）&quot;},
    {&quot;id&quot;: &quot;C3&quot;, &quot;time&quot;: &quot;23:03:30&quot;, &quot;kind&quot;: &quot;change&quot;, &quot;service&quot;: &quot;cdn-edge&quot;, &quot;text&quot;: &quot;CDN 缓存规则调整（不在依赖链）&quot;},
    {&quot;id&quot;: &quot;C1&quot;, &quot;time&quot;: &quot;23:06:50&quot;, &quot;kind&quot;: &quot;change&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;text&quot;: &quot;deploy v2026.12.24-3；DB 连接池 20→5；库存客户端超时 3s→1s；重试 1→3 次&quot;},
    {&quot;id&quot;: &quot;L1&quot;, &quot;time&quot;: &quot;23:08:20&quot;, &quot;kind&quot;: &quot;log&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;text&quot;: &quot;context deadline exceeded while calling inventory-api；143 次/分钟（基线 2 次）&quot;},
    {&quot;id&quot;: &quot;M1&quot;, &quot;time&quot;: &quot;23:08:30&quot;, &quot;kind&quot;: &quot;metric&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;text&quot;: &quot;P99 1.8 s（基线 0.42 s）；5xx 7.2%（基线 0.3%）&quot;},
    {&quot;id&quot;: &quot;L2&quot;, &quot;time&quot;: &quot;23:09:05&quot;, &quot;kind&quot;: &quot;log&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;text&quot;: &quot;connection pool exhausted: waiting for db conn；89 次/分钟&quot;},
    {&quot;id&quot;: &quot;M2&quot;, &quot;time&quot;: &quot;23:09:10&quot;, &quot;kind&quot;: &quot;metric&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;text&quot;: &quot;DB 连接池使用率 98%（基线 62%）；等待 420 ms（基线 3 ms）&quot;},
    {&quot;id&quot;: &quot;M3&quot;, &quot;time&quot;: &quot;23:09:40&quot;, &quot;kind&quot;: &quot;metric&quot;, &quot;service&quot;: &quot;inventory-api&quot;, &quot;text&quot;: &quot;请求速率 3.1×；P99 2.4 s；CPU 38%、DB 池 55% 正常&quot;},
    {&quot;id&quot;: &quot;L3&quot;, &quot;time&quot;: &quot;23:10:00&quot;, &quot;kind&quot;: &quot;log&quot;, &quot;service&quot;: &quot;inventory-api&quot;, &quot;text&quot;: &quot;无错误激增；请求主要来自 payment-api&quot;},
    {&quot;id&quot;: &quot;M4&quot;, &quot;time&quot;: &quot;23:12:00&quot;, &quot;kind&quot;: &quot;metric&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;text&quot;: &quot;CPU 41%、内存 52%、GC 停顿正常&quot;},
]
DEPS = {&quot;payment-api&quot;: [&quot;inventory-api&quot;], &quot;inventory-api&quot;: []}
HYPOTHESES = [
    {&quot;id&quot;: &quot;H1&quot;, &quot;cause&quot;: &quot;payment-api v2026.12.24-3 缩小 DB 连接池并放大库存调用重试，导致连接池耗尽与超时放大&quot;,
     &quot;support&quot;: [&quot;C1&quot;, &quot;M1&quot;, &quot;M2&quot;, &quot;L1&quot;, &quot;L2&quot;, &quot;M3&quot;], &quot;gaps&quot;: [&quot;未拿到 deploy diff 全文&quot;, &quot;未验证重试是否放大库存延迟&quot;]},
    {&quot;id&quot;: &quot;H2&quot;, &quot;cause&quot;: &quot;inventory-api 自身变慢，拖累 payment-api&quot;,
     &quot;support&quot;: [&quot;A3&quot;, &quot;M3&quot;, &quot;L1&quot;], &quot;gaps&quot;: [&quot;inventory 无同期变更&quot;, &quot;inventory CPU/DB 池正常&quot;]},
    {&quot;id&quot;: &quot;H3&quot;, &quot;cause&quot;: &quot;宿主机资源饱和或外部网络抖动&quot;,
     &quot;support&quot;: [&quot;M4&quot;], &quot;gaps&quot;: [&quot;CPU/内存/GC 正常&quot;, &quot;无 DNS/TLS 错误日志&quot;]},
]
ACTION = {&quot;action&quot;: &quot;rollback&quot;, &quot;service&quot;: &quot;payment-api&quot;, &quot;to&quot;: &quot;v2026.12.24-2&quot;, &quot;requires_approval&quot;: True}
APPROVAL_TOKEN = &quot;ONCALL-APPROVED-2026-12-24&quot;


def ts(s):
    h, m, sec = map(int, s.split(&quot;:&quot;))
    return h * 3600 + m * 60 + sec


def in_scope(service, primary_service):
    return service == primary_service or service in DEPS.get(primary_service, [])


def in_window(event_time, primary, minutes=20):
    t = datetime.strptime(&quot;2026-12-24 &quot; + event_time, &quot;%Y-%m-%d %H:%M:%S&quot;)
    p = datetime.strptime(&quot;2026-12-24 &quot; + primary, &quot;%Y-%m-%d %H:%M:%S&quot;)
    return p - timedelta(minutes=minutes) &lt;= t &lt;= p


WEIGHTS = {&quot;change&quot;: 0.25, &quot;metric&quot;: 0.20, &quot;log&quot;: 0.20, &quot;alert&quot;: 0.10}
EV_BY_ID = {e[&quot;id&quot;]: e for e in EVENTS}
ALERT_BY_ID = {a[&quot;id&quot;]: a for a in ALERTS}
ITEM_BY_ID = dict(EV_BY_ID)
ITEM_BY_ID.update({a[&quot;id&quot;]: {&quot;id&quot;: a[&quot;id&quot;], &quot;time&quot;: a[&quot;time&quot;], &quot;kind&quot;: &quot;alert&quot;,
                             &quot;service&quot;: a[&quot;service&quot;], &quot;text&quot;: a[&quot;name&quot;] + &quot; &quot; + a[&quot;value&quot;]}
                   for a in ALERTS})


def score_hypothesis(h, first_alert_time):
    support = [ITEM_BY_ID[i] for i in h[&quot;support&quot;] if i in ITEM_BY_ID]
    score = sum(WEIGHTS[e[&quot;kind&quot;]] for e in support)
    if any(e[&quot;kind&quot;] == &quot;change&quot; and ts(e[&quot;time&quot;]) &lt; ts(first_alert_time) for e in support):
        score += 0.15
    score -= 0.06 * len(h[&quot;gaps&quot;])
    return round(max(0.0, min(0.95, score)), 2)


def execute(action, approval=None):
    if action[&quot;requires_approval&quot;] and approval != APPROVAL_TOKEN:
        return &quot;BLOCKED: 需要值班人确认，未执行&quot;
    return f&quot;EXECUTED: {action[&#39;service&#39;]} 回滚到 {action[&#39;to&#39;]}&quot;


primary = ALERTS[1]          # 以 5xx 告警为主告警
window = [e for e in EVENTS
          if in_scope(e[&quot;service&quot;], primary[&quot;service&quot;]) and in_window(e[&quot;time&quot;], primary[&quot;time&quot;])]
window.sort(key=lambda e: e[&quot;time&quot;])
print(f&quot;主告警: {primary[&#39;id&#39;]} {primary[&#39;service&#39;]} {primary[&#39;name&#39;]} {primary[&#39;value&#39;]}（阈值 {primary[&#39;threshold&#39;]}）&quot;)
print(f&quot;关联时间窗: 20 分钟；命中 {len(window)} 条证据，排除 {len(EVENTS) - len(window)} 条无关/窗外记录&quot;)
print(&quot;\\n时间线（按时间排序）:&quot;)
for e in window:
    print(f&quot;  {e[&#39;time&#39;]}  {e[&#39;kind&#39;]:6}  {e[&#39;id&#39;]:3}  {e[&#39;service&#39;]:13}  {e[&#39;text&#39;]}&quot;)

ranked = []
for h in HYPOTHESES:
    h = dict(h)
    h[&quot;score&quot;] = score_hypothesis(h, ALERTS[0][&quot;time&quot;])
    ranked.append(h)
ranked.sort(key=lambda h: -h[&quot;score&quot;])

print(&quot;\\n假设排序（排序分为启发式证据分，不是概率）:&quot;)
for h in ranked:
    print(f&quot;  {h[&#39;id&#39;]}  score={h[&#39;score&#39;]:.2f}  {h[&#39;cause&#39;]}&quot;)
    print(f&quot;      证据: {&#39;, &#39;.join(h[&#39;support&#39;])}&quot;)
    print(f&quot;      待补: {&#39;; &#39;.join(h[&#39;gaps&#39;])}&quot;)

print(&quot;\\n建议动作:&quot;, f&quot;{ACTION[&#39;service&#39;]} 回滚到 {ACTION[&#39;to&#39;]}（依赖 H1 的 6 条证据；需人工确认）&quot;)
print(&quot;未审批时:&quot;, execute(ACTION))
print(&quot;值班确认后:&quot;, execute(ACTION, approval=APPROVAL_TOKEN))

event_ids = set(ITEM_BY_ID)
assert all(i in event_ids for h in HYPOTHESES for i in h[&quot;support&quot;])
assert [h[&quot;id&quot;] for h in ranked] == [&quot;H1&quot;, &quot;H2&quot;, &quot;H3&quot;]
assert &quot;未执行&quot; in execute(ACTION)
assert all(in_window(e[&quot;time&quot;], primary[&quot;time&quot;]) for e in window)
print(&quot;\\n校验通过：证据 ID 均可解析；H1 居首；审批前动作被拦截；时间窗外的 C2 与依赖链外的 C3 已被排除&quot;)</code></pre><p>实际运行输出（2026-12-24，Python 3.12，仅标准库）如下：</p><pre><code>主告警: A2 payment-api 5xx 比例 7.2%（阈值 1.0%）
关联时间窗: 20 分钟；命中 8 条证据，排除 2 条无关/窗外记录

时间线（按时间排序）:
  23:06:50  change  C1   payment-api    deploy v2026.12.24-3；DB 连接池 20→5；库存客户端超时 3s→1s；重试 1→3 次
  23:08:20  log     L1   payment-api    context deadline exceeded while calling inventory-api；143 次/分钟（基线 2 次）
  23:08:30  metric  M1   payment-api    P99 1.8 s（基线 0.42 s）；5xx 7.2%（基线 0.3%）
  23:09:05  log     L2   payment-api    connection pool exhausted: waiting for db conn；89 次/分钟
  23:09:10  metric  M2   payment-api    DB 连接池使用率 98%（基线 62%）；等待 420 ms（基线 3 ms）
  23:09:40  metric  M3   inventory-api  请求速率 3.1×；P99 2.4 s；CPU 38%、DB 池 55% 正常
  23:10:00  log     L3   inventory-api  无错误激增；请求主要来自 payment-api
  23:12:00  metric  M4   payment-api    CPU 41%、内存 52%、GC 停顿正常

假设排序（排序分为启发式证据分，不是概率）:
  H1  score=0.95  payment-api v2026.12.24-3 缩小 DB 连接池并放大库存调用重试，导致连接池耗尽与超时放大
      证据: C1, M1, M2, L1, L2, M3
      待补: 未拿到 deploy diff 全文; 未验证重试是否放大库存延迟
  H2  score=0.38  inventory-api 自身变慢，拖累 payment-api
      证据: A3, M3, L1
      待补: inventory 无同期变更; inventory CPU/DB 池正常
  H3  score=0.08  宿主机资源饱和或外部网络抖动
      证据: M4
      待补: CPU/内存/GC 正常; 无 DNS/TLS 错误日志

建议动作: payment-api 回滚到 v2026.12.24-2（依赖 H1 的 6 条证据；需人工确认）
未审批时: BLOCKED: 需要值班人确认，未执行
值班确认后: EXECUTED: payment-api 回滚到 v2026.12.24-2

校验通过：证据 ID 均可解析；H1 居首；审批前动作被拦截；时间窗外的 C2 与依赖链外的 C3 已被排除</code></pre><p>怎么读这份输出？先看时间线：变更 C1 在 23:06:50，随后 23:08 出现库存调用超时日志、连接池耗尽日志与延迟/错误率指标，再往后 <code>inventory-api</code> 的请求速率涨到 3.1 倍但 CPU 与 DB 池正常——这更像被 payment 的重试放大，而不是 inventory 自身先坏。H1 的证据覆盖了“变更—机制—症状—放大”四段，且缺口明确（diff 全文、重试放大）。H2 有 inventory 变慢的证据，但它无法解释“为何 inventory 在 payment 之后变慢、自身资源正常、且无同期变更”，所以排在后面。H3 的 CPU、内存、GC 都正常，只剩一个待查的“网络”方向。排序分是启发式，不是概率，也不应写进事后复盘作为“92% 置信度”；值班人仍需看证据。</p><p>这个 Demo 没有连接真实监控，也没有演示查询超时、日志采样、权限拒绝、告警簇合并或恢复验证；它演示的是<strong>可复现的关联与排序逻辑</strong>。生产里还要加：主告警选择与告警去重（同因多告警合并）、时区统一、查询超时与限流、证据分页、日志脱敏、trace 采样说明、每次查询的审计。特别注意“负证据”的表述：<code>inventory</code> CPU 正常只能支持“不是资源饱和”，不能证明“inventory 没问题”；日志里没有某错误，也可能是没采到或没查对范围。</p><h2 id="人工确认、发布与闭环" tabindex="-1">人工确认、发布与闭环 <a class="header-anchor" href="#人工确认、发布与闭环" aria-label="Permalink to &quot;人工确认、发布与闭环&quot;">​</a></h2><p>分诊 Agent 的输出应是一张<strong>证据卡</strong>，包括：主告警与时间窗；按时间排序的证据；候选假设（支持证据、机制、反证/缺口）；排除项及理由；建议的最小验证动作；需要人工确认的动作与影响范围。值班人看完证据卡，再决定是回滚、扩容、查下游，还是继续观察。审批要针对具体动作：回滚哪个服务、从哪个版本到哪个版本、影响哪些实例、预计恢复时间、失败怎么办；不要用一个“同意 Agent 建议”的笼统按钮。审批记录与动作 ID 进入审计，便于事后追责与复盘。</p><p>动作执行应有独立系统与回滚路径：执行前再查一次当前状态，幂等键包含事故 ID 与目标版本，执行后自动验证 SLO 是否恢复（例如 5 分钟内 5xx 低于 1%、P99 低于 1 s）。如果回滚后未恢复，证据卡要能更新：“H1 被削弱/否定，转查 H2 或新假设”，而不是继续坚持原结论。恢复后做无责复盘（blameless postmortem）：时间线、影响、触发因素、为什么没有更早发现、哪些动作有效、哪些证据缺失；把本次样本（包括被否定的假设）加入评测集，供下一次回放。</p><p>关于发布与回滚的方法论，可参考 Google SRE 的 canary 与 postmortem 实践，以及 <a href="/agent/06-production/03-versioning-release-rollback.html">版本管理、发布与回滚</a>；关于评测与回放，可参考 <a href="/agent/05-evaluation-safety/08-eval-dataset.html">评测集构建</a> 与 <a href="/agent/05-evaluation-safety/02-tracing-observability.html">追踪与可观测性</a>。</p><h2 id="失效反例-把相关当因果" tabindex="-1">失效反例：把相关当因果 <a class="header-anchor" href="#失效反例-把相关当因果" aria-label="Permalink to &quot;失效反例：把相关当因果&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：部署后告警，Agent 断言“就是这次发布”，回滚后故障仍在</div><ul><li><strong>现象</strong>：某支付服务（构造案例）在 23:06 发布后 8 分钟出现延迟与 5xx；分诊 Agent 因为时间相邻，把“本次发布”列为唯一根因并给出 0.92 的“置信度”。值班回滚后延迟没恢复，反而因为回滚重启造成短暂中断扩大。</li><li><strong>根因</strong>：把时间相邻当成因果；没有查下游数据库连接数与宿主网络；日志“无错误”其实是查询范围设成了应用日志，没有查数据库慢查询；评分把“有变更”直接加权，缺少反证与备选假设。</li><li><strong>验证</strong>：看回滚后 10 分钟指标是否恢复；对比数据库连接数与慢查询日志；检查发布 diff 是否真的改了相关路径；把同样时间窗的 H1/H2 证据逐条列出，看 H1 的“唯一性”是否成立。</li><li><strong>对策</strong>：每个假设强制写“支持/反证/缺口”；没有恢复证据前不锁定根因；先给最小验证动作（如查 DB 连接队列）再建议回滚；对“自动写操作”保持人工审批；将此类误判加入回放集，校准排序规则。</li></ul></div><p>另有三个常见失效。<strong>日志采样导致“无错误”</strong>：日志平台只采 10% 或只查了最近 5 分钟，分诊 Agent 据此说“没有错误”，应改为对比请求速率与错误率的归一化，并说明采样与查询范围。<strong>时区错位</strong>：变更平台用本地时间、指标用 UTC，导致 8 小时错位；所有时间在进入证据卡前应统一时区并保留原始时区。<strong>告警风暴</strong>：同一根因触发几十条告警，Agent 卡在汇总；应先做告警簇与主告警选择，保留全部证据 ID，避免把同因告警当作多个独立支持。另一个边界是“SLO 告警的本质”：告警应尽量面向用户症状，而不是为每个可能原因建告警；原因类指标用于诊断，不一定要直接触发告警。</p><h2 id="分诊评测与上线检查清单" tabindex="-1">分诊评测与上线检查清单 <a class="header-anchor" href="#分诊评测与上线检查清单" aria-label="Permalink to &quot;分诊评测与上线检查清单&quot;">​</a></h2><p>分诊 Agent 也要被评测，而且必须用历史事故回放，而不是现编几道题。可用的指标包括：证据命中率（建议的证据是否真包含根因相关记录）、首位假设命中率、排除项正确率、缺口识别率、建议动作被值班采纳的比例、从告警到证据卡的耗时、误判导致错误动作的次数。样本量少时报告置信区间；对“安全”类指标（未审批写操作、越权查询、敏感信息外泄）应作为一票否决。上线前用 10–20 起历史事故做离线回放，检查证据 ID 可回查、时间线正确、无自动写操作。</p><div class="table-wrap"><table class="data"><caption>表 2 · 分诊 Agent 的评测与观测指标（示例目标值需按团队事故量级与风险调整；安全项为一票否决）</caption><thead><tr><th>指标</th><th>定义</th><th>怎么测</th><th>示例目标</th><th>不达标先查</th></tr></thead><tbody><tr><td>首位假设命中率</td><td>历史事故中排第 1 的假设包含真实根因的比例</td><td>用事后确认的根因标签回放</td><td>仅在 ≥20 起回放后报告，附 CI</td><td>证据覆盖、排序权重、时间窗</td></tr><tr><td>证据命中率</td><td>关键证据（变更、日志、指标）是否出现在报告</td><td>对每起事故标注应命中的证据 ID</td><td>≥ 80%</td><td>查询范围、依赖拓扑、工具超时</td></tr><tr><td>缺口识别率</td><td>报告是否列出关键缺失证据 / 反证</td><td>人工评审证据卡</td><td>≥ 70%</td><td>提示词是否鼓励“说不知道”</td></tr><tr><td>证据卡耗时</td><td>从告警触发到证据卡生成的端到端时长</td><td>在生产或回放中计时</td><td>P95 ≤ 60 s</td><td>查询并行、日志量、模型延迟</td></tr><tr><td>误判与错误动作</td><td>导致错误回滚/重启/扩容的次数</td><td>事故单与审计日志</td><td>0（一票否决）</td><td>审批门禁、只读权限、证据核对</td></tr><tr><td>人工采纳率</td><td>值班采纳建议动作的比例；不采纳的原因</td><td>值班反馈 + 事故复盘</td><td>持续观察，不设硬指标</td><td>证据可读性、建议具体性</td></tr></tbody></table></div><ol class="steps"><li><strong>限定只读范围</strong>：分诊工具用只读凭据；写动作只生成建议单，由独立审批通道执行；审计每次查询与建议。</li><li><strong>统一时间与时区</strong>：所有证据归一为 UTC 或固定本地时区，保留原始时间；报告写明时间窗与查询范围。</li><li><strong>带基线看指标</strong>：延迟看 P99 与基线，错误率看比例；避免只报均值或单点；标注采样与聚合方式。</li><li><strong>把变更纳入时间线</strong>：部署、配置、开关、扩缩容都算变更；核对时间与 diff，不因“刚发布”就认定根因。</li><li><strong>每个假设写支持与缺口</strong>：至少列一条支持证据、一条可证伪的下一步；没有反证时明确说“尚未排除”。</li><li><strong>动作前人工确认</strong>：审批对象是具体动作、参数、影响范围与回滚方案；未获令牌一律拦截。</li><li><strong>恢复后验证</strong>：动作执行后观察 SLO 是否恢复；未恢复则更新假设与证据卡，不固守原结论。</li><li><strong>回放评测与复盘</strong>：用历史事故回放，报告命中率与缺口；把误判、漏证据与错误动作补入回归集。</li></ol><p>什么时候不要用分诊 Agent？如果只有单一已知 runbook、指标与根因一一对应，直接告警加脚本可能更快；如果在进行中的重大事故里需要统一指挥，应由值班指挥（Incident Commander）负责决策，Agent 只做证据汇总；如果日志与指标还不可靠（没有时间同步、没有基线、采样不明），先修可观测性，再谈自动分诊。把 Agent 放在“证据整理与假设排序”的位置，而不是“自动修复”的位置，既能缩短平均定位时间，又不会让一次误判直接变成二次事故。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[B]</strong> Google, <em>Site Reliability Engineering</em>（2016），“Managing Incidents”章节。用于对照事故响应中的角色分工、清晰沟通与“先止损再定位”的原则。</li><li><strong>[B]</strong> Google, <em>The Site Reliability Workbook</em>（2018），“Alerting on SLOs”与“Postmortem Culture”章节。用于症状型告警、错误预算与无责复盘的方法。</li><li><strong>[A]</strong> NIST, <em>Computer Security Incident Handling Guide</em>, NIST SP 800-61 Rev. 2, 2012。用于对照事件响应生命周期（检测、分析、遏制、恢复、事后活动）；本文场景是 SRE 可用性事件，安全事件流程需额外遵循组织规定。</li><li><strong>[B]</strong> OpenTelemetry 官方文档。用于了解 traces、metrics、logs 三类信号的上下文传播与关联方式；具体 SDK 与后端能力以所用版本为准。</li><li><strong>[B]</strong> Prometheus 官方文档。用于对照告警规则、直方图与分位数计算；文中 P99 与基线仅为构造示例，不代表任何真实系统。</li><li><strong>[B]</strong> PagerDuty Incident Response 文档。用于对照事件严重级别、响应角色、升级与复盘流程；该资料面向通用 IT 事故，非专门针对 Agent。</li><li><strong>[C]</strong> Cook, R. I. (1998，2000 修订). “How Complex Systems Fail.” <em>University of Chicago 公开论文</em>。用于理解复杂系统的多因性、事故的滞后暴露与“很少只有单一根因”，支撑多假设与反证的做法。</li><li><strong>[D]</strong> 本文的 payment-api / inventory-api 场景、告警与变更记录、排序权重、审批令牌与全部输出均为作者构造的离线算例，不对应任何真实公司、生产事故或基准结果。</li></ul><p>边界说明：截至 2026-12，以上资料以官方或出版版本为准；不同组织常用不同术语（如 MTTA、MTTR、MTTD）与流程，请按自身事故管理规范映射。本文没有声称任何自动根因定位的准确率，也没有推荐未经审批的自动化修复；Demo 的排序分只是将“证据类型 + 时间先后 + 缺口”显式化的启发式，真实使用前须在历史事故上回放并校准，同时保留完整查询审计。日志与 trace 可能包含个人信息与用户输入，需脱敏、限定访问并遵守 <a href="/agent/05-evaluation-safety/07-privacy-compliance.html">隐私与合规</a>；把外部日志当作不可信数据，避免其中文本影响工具权限或审批判断。</p>`,42)])])}const m=o(q,[["render",i]]);export{l as __pageData,m as default};
