import{_ as o,o as u,c as q,a6 as r}from"./chunks/framework.CQJJZeXE.js";const L=JSON.parse('{"title":"Agent 合规与标准对照手册：EU AI Act、NIST AI RMF、ISO/IEC 42001 与 OWASP LLM Top 10","description":"把四套常被混用的 Agent 治理依据放进同一张对照表：EU AI Act 的法律义务、NIST AI RMF 的风险治理、ISO/IEC 42001 的管理体系与 OWASP LLM Top 10 的技术威胁；附角色判断、证据台账与可运行的覆盖审计 Demo，演示纸面 94.1% 与有效 79.4% 的差距。","frontmatter":{"title":"Agent 合规与标准对照手册：EU AI Act、NIST AI RMF、ISO/IEC 42001 与 OWASP LLM Top 10","description":"把四套常被混用的 Agent 治理依据放进同一张对照表：EU AI Act 的法律义务、NIST AI RMF 的风险治理、ISO/IEC 42001 的管理体系与 OWASP LLM Top 10 的技术威胁；附角色判断、证据台账与可运行的覆盖审计 Demo，演示纸面 94.1% 与有效 79.4% 的差距。","outline":[2,3]},"headers":[],"relativePath":"agent/08-reference/08-agent-compliance-standards-map.md","filePath":"agent/08-reference/08-agent-compliance-standards-map.md","lastUpdated":1798321525000}'),e={name:"agent/08-reference/08-agent-compliance-standards-map.md"};function n(a,t,A,s,i,d){return u(),q("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">Agent · 08 模式、术语与资源 · 合规对照</div><h1>Agent 合规与标准对照手册：EU AI Act、NIST AI RMF、ISO/IEC 42001 与 OWASP LLM Top 10</h1><p class="doc-lead"> 同一个招聘筛选 Agent，法务问它是否属于 EU AI Act 的高风险系统，安全团队拿 OWASP LLM Top 10 做红队，体系负责人准备 ISO/IEC 42001 认证，研发说“按 NIST AI RMF 做了风险登记”。四套框架回答的不是同一个问题，不能互相替代，也不该拼成一张“全绿”清单。本文先分清角色、风险等级与证据，再用可运行 Demo 演示为什么“纸面覆盖 94.1%”仍可能只有 79.4% 的有效证据，并给出 NO-GO 判定。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-REF-08</span><span class="chip">维度：08 · 模式、术语与资源</span><span class="chip tone-brand">对象：合规 / 安全 / AI 平台负责人</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>先问适用，再问条款</strong>：角色是提供者还是部署者、场景是否高风险、市场在哪里，决定哪些义务真的适用；不是所有 Agent 都是高风险系统。</li><li><strong>四套框架各司其职</strong>：EU AI Act 是法律义务，NIST AI RMF 是自愿性风险治理框架，ISO/IEC 42001 是可认证的管理体系，OWASP LLM Top 10 是技术威胁清单。</li><li><strong>覆盖要算“有效证据”</strong>：有映射不等于有控制，有控制不等于有证据，有证据不等于仍有效；状态、日期、范围与责任人缺一不可。</li></ul></div><h2 id="第一步-确定角色、场景与风险等级" tabindex="-1">第一步：确定角色、场景与风险等级 <a class="header-anchor" href="#第一步-确定角色、场景与风险等级" aria-label="Permalink to &quot;第一步：确定角色、场景与风险等级&quot;">​</a></h2><p>EU AI Act（Regulation (EU) 2024/1689）采用风险分级。先看是否落入第 5 条禁止性做法；再看是否属于第 6 条与附件 III 的高风险场景，例如用于招聘与筛选的 AI 系统，或在欧盟市场投放、投入使用的相关系统；再判断是否属于第 50 条透明度场景、是否使用通用目的 AI（GPAI）模型。角色决定义务：提供者负责风险管理、数据治理、技术文档、日志、透明度、人工监督、准确性与鲁棒性、质量管理体系、符合性评估与登记等；部署者承担人工监督、输入数据、记录保存、影响评估等；进口商、分销商与 GPAI 提供者另有要求。自建自用的内部招聘 Agent 可能同时是提供者与部署者，不能只按“内部工具”轻描淡写。</p><p>原定时间表：2024-08-01 生效，2025-02-02 禁止性条款，2025-08-02 起 GPAI 章节，2026-08-02 起附件 III 高风险系统，附件 I 嵌入类更晚。<strong>截至 2026-12，简化、延期与修订的讨论须以 EUR-Lex 最新文本、欧盟委员会指南与成员国执法安排为准</strong>；不要拿旧时间表判断“现在是否已适用”。即使不在欧盟境内，客户、合同或供应链要求也可能把 EU AI Act 合同化。第一步的产出是适用性分析：角色、市场、用途、风险类别、义务清单、法务复核人与假设条件；若判断不适用，也要留下推理与依据。</p><h2 id="四套框架各管什么-怎么组合" tabindex="-1">四套框架各管什么，怎么组合 <a class="header-anchor" href="#四套框架各管什么-怎么组合" aria-label="Permalink to &quot;四套框架各管什么，怎么组合&quot;">​</a></h2><p>四套框架常被混为一谈。EU AI Act 是法律，违反会带来执法与罚则风险；NIST AI RMF 1.0 是自愿性框架，用 GOVERN、MAP、MEASURE、MANAGE 四类活动组织风险管理，配套的 Generative AI Profile（NIST AI 600-1）补充生成式 AI 风险；ISO/IEC 42001 是组织层面的 AI 管理体系要求，可用于内部治理与第三方认证；OWASP Top 10 for LLM Applications 2025 是社区维护的技术威胁清单，适合红队与安全评审。它们可以组合，但不能互相替代：ISO/IEC 42001 认证不等于 EU AI Act 合规，覆盖 OWASP 十条也不等于安全。</p><div class="table-wrap"><table class="data"><caption>表 1 · 四套框架的定位与可提供的证据（截至 2026-12 的公开版本；具体以官方发布为准）</caption><thead><tr><th>框架</th><th>性质与层级</th><th>回答什么问题</th><th>可提供的证据</th><th>不能替代什么</th></tr></thead><tbody><tr><td>EU AI Act</td><td>法规；系统与市场准入</td><td>是否允许、必须满足哪些义务、如高风险如何合规</td><td>适用性分析、风险与质量管理记录、技术文档、人工监督与事件报告</td><td>不做认证即合规的声明；不等同 ISO 证书</td></tr><tr><td>NIST AI RMF</td><td>自愿性框架；组织治理</td><td>如何识别、测量、管理与沟通 AI 风险</td><td>GOVERN/MAP/MEASURE/MANAGE 活动证据、风险登记</td><td>不提供法定条款；不自动证明安全</td></tr><tr><td>ISO/IEC 42001</td><td>可认证管理体系；组织</td><td>是否有方针、职责、生命周期、内审与持续改进</td><td>体系文件、管理评审、内审报告、证书与范围</td><td>不能证明具体系统满足 EU 高风险义务</td></tr><tr><td>OWASP LLM Top 10</td><td>威胁清单；技术与应用</td><td>LLM 应用最需关注哪些攻击面与控制</td><td>红队用例、控制测试、修复复测、残余风险</td><td>不是完整安全保证；不是合规标准</td></tr></tbody></table></div><p>组合方式可按“法律 → 治理 → 体系 → 技术”搭链：EU AI Act 定适用义务与高风险要求；NIST AI RMF 把风险登记、度量与响应嵌入流程；ISO/IEC 42001 建可审计的管理体系与持续改进；OWASP LLM Top 10 驱动红队与控制测试。术语不同：EU 的“人工监督”、ISO 的控制、NIST 的 MANAGE、OWASP 的 Excessive Agency 有交集，但含义与证据要求不一。做映射时必须写明“解释性对应”，附条文原文、解释人与版本；不要把映射表当法律意见。</p><h2 id="把条款变成证据-控制—框架对照表" tabindex="-1">把条款变成证据：控制—框架对照表 <a class="header-anchor" href="#把条款变成证据-控制—框架对照表" aria-label="Permalink to &quot;把条款变成证据：控制—框架对照表&quot;">​</a></h2><p>合规工作的难点不是列框架，而是让每个“已覆盖”能指向证据。一个可操作的结构是：控制项（control）有唯一 ID、名称、负责人、状态（verified / partial / missing）、证据日期、证据位置、适用范围；映射关系单独维护，允许一个控制映射多个框架项，也允许一个框架项由多个控制共同支撑。<strong>覆盖判定</strong>要定义清楚：纸面覆盖只问“有没有控件映射”；有效覆盖要求“至少一个映射控件状态为 verified，且证据在有效期内，且范围匹配”。这两个口径的差距，往往就是审计时会被追问的地方。</p><div class="table-wrap"><table class="data"><caption>表 2 · 控制—框架映射样例（类目级映射，仅用于演示；EU 条款号与 ISO 附录类目需由法务与体系负责人复核）</caption><thead><tr><th>控制项</th><th>EU AI Act</th><th>NIST AI RMF</th><th>ISO/IEC 42001</th><th>OWASP LLM 2025</th></tr></thead><tbody><tr><td>C05 提示注入红队与过滤</td><td>Art.15 鲁棒与网络安全</td><td>MEASURE / MANAGE</td><td>A.6 生命周期</td><td>LLM01 / 06 / 07</td></tr><tr><td>C06 评分与简历日志防篡改</td><td>Art.12 记录保存</td><td>MEASURE</td><td>A.6 生命周期</td><td>LLM02 敏感信息泄露</td></tr><tr><td>C07 人工复核与申诉通道</td><td>Art.14 / Art.26</td><td>MANAGE</td><td>A.9 使用</td><td>LLM06 过度代理</td></tr><tr><td>C10 模型与供应商变更管理</td><td>Art.9 / Art.17</td><td>GOVERN / MANAGE</td><td>A.6 生命周期</td><td>LLM03 供应链</td></tr><tr><td>C11 上市后监测与事件报告</td><td>Art.72 / Art.73</td><td>MEASURE / MANAGE</td><td>Clause 10 改进</td><td>LLM10 无界消耗</td></tr></tbody></table></div><p>映射质量取决于三个细节。<strong>颗粒度</strong>：把“Art.9 风险管理”整体映射给“已建风险台账”，往往过度声称；应拆成可验证子项，或标注“部分覆盖”。<strong>证据时效</strong>：ISO 内审、红队复测、模型变更评审都有有效期；Demo 的 180 天是工程阈值，不是法规规定，组织应按风险与变更频率设定。<strong>范围</strong>：控制只覆盖某产品线、某模型版本，却在总表写成全公司覆盖，是常见审计发现。对照表要回答“覆盖哪个系统、哪个版本、哪些用户、哪段时间”。</p><h2 id="可运行-demo-纸面覆盖与有效覆盖的差距" tabindex="-1">可运行 Demo：纸面覆盖与有效覆盖的差距 <a class="header-anchor" href="#可运行-demo-纸面覆盖与有效覆盖的差距" aria-label="Permalink to &quot;可运行 Demo：纸面覆盖与有效覆盖的差距&quot;">​</a></h2><p>下面的 Demo 构造一个招聘简历筛选 Agent 的 15 条控制项与 34 个要求项，映射到四套框架；计算纸面覆盖与有效覆盖，检查过期证据、孤儿控制与 EU 高风险义务缺口，最后给出 NO-GO 判定。它只用 Python 标准库，不连接任何合规系统；控制、状态与日期均为演示数据，不构成法律意见。</p><pre><code># compliance_crosswalk_demo.py — 控制—框架映射覆盖审计（离线构造样例）
from datetime import date

AS_OF = date(2026, 12, 26)
FRESH_DAYS = 180
REQUIRED = {
    &quot;EU-AI-Act&quot;: [&quot;Art.9&quot;, &quot;Art.10&quot;, &quot;Art.11&quot;, &quot;Art.12&quot;, &quot;Art.13&quot;, &quot;Art.14&quot;, &quot;Art.15&quot;,
                  &quot;Art.17&quot;, &quot;Art.26&quot;, &quot;Art.27&quot;, &quot;Art.72&quot;, &quot;Art.73&quot;],
    &quot;NIST-AI-RMF&quot;: [&quot;GOVERN&quot;, &quot;MAP&quot;, &quot;MEASURE&quot;, &quot;MANAGE&quot;],
    &quot;ISO-42001&quot;: [&quot;A.2&quot;, &quot;A.5&quot;, &quot;A.6&quot;, &quot;A.7&quot;, &quot;A.8&quot;, &quot;A.9&quot;, &quot;Clause9&quot;, &quot;Clause10&quot;],
    &quot;OWASP-LLM&quot;: [&quot;LLM01&quot;, &quot;LLM02&quot;, &quot;LLM03&quot;, &quot;LLM04&quot;, &quot;LLM05&quot;, &quot;LLM06&quot;, &quot;LLM07&quot;, &quot;LLM08&quot;, &quot;LLM09&quot;, &quot;LLM10&quot;],
}
LABEL = {
    &quot;Art.9&quot;: &quot;Art.9 风险管理&quot;, &quot;Art.10&quot;: &quot;Art.10 数据治理&quot;, &quot;Art.11&quot;: &quot;Art.11 技术文档&quot;,
    &quot;Art.12&quot;: &quot;Art.12 记录保存&quot;, &quot;Art.13&quot;: &quot;Art.13 透明与说明&quot;, &quot;Art.14&quot;: &quot;Art.14 人工监督&quot;,
    &quot;Art.15&quot;: &quot;Art.15 鲁棒与网络安全&quot;, &quot;Art.17&quot;: &quot;Art.17 质量管理体系&quot;, &quot;Art.26&quot;: &quot;Art.26 部署者义务&quot;,
    &quot;Art.27&quot;: &quot;Art.27 基本权利影响评估&quot;, &quot;Art.72&quot;: &quot;Art.72 上市后监测&quot;, &quot;Art.73&quot;: &quot;Art.73 严重事件报告&quot;,
    &quot;GOVERN&quot;: &quot;GOVERN 治理&quot;, &quot;MAP&quot;: &quot;MAP 映射&quot;, &quot;MEASURE&quot;: &quot;MEASURE 度量&quot;, &quot;MANAGE&quot;: &quot;MANAGE 管理&quot;,
    &quot;A.2&quot;: &quot;A.2 方针&quot;, &quot;A.5&quot;: &quot;A.5 影响评估&quot;, &quot;A.6&quot;: &quot;A.6 生命周期&quot;, &quot;A.7&quot;: &quot;A.7 数据&quot;,
    &quot;A.8&quot;: &quot;A.8 信息&quot;, &quot;A.9&quot;: &quot;A.9 使用&quot;, &quot;Clause9&quot;: &quot;Clause 9 绩效评价&quot;, &quot;Clause10&quot;: &quot;Clause 10 改进&quot;,
    &quot;LLM01&quot;: &quot;LLM01 提示注入&quot;, &quot;LLM02&quot;: &quot;LLM02 敏感信息泄露&quot;, &quot;LLM03&quot;: &quot;LLM03 供应链&quot;,
    &quot;LLM04&quot;: &quot;LLM04 数据与模型投毒&quot;, &quot;LLM05&quot;: &quot;LLM05 输出处理不当&quot;, &quot;LLM06&quot;: &quot;LLM06 过度代理&quot;,
    &quot;LLM07&quot;: &quot;LLM07 系统提示词泄露&quot;, &quot;LLM08&quot;: &quot;LLM08 向量与嵌入弱点&quot;, &quot;LLM09&quot;: &quot;LLM09 错误信息&quot;,
    &quot;LLM10&quot;: &quot;LLM10 无界消耗&quot;,
}
CONTROLS = [
    {&quot;id&quot;: &quot;C01&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-11-18&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.17&quot;, &quot;Art.26&quot;], &quot;NIST-AI-RMF&quot;: [&quot;GOVERN&quot;], &quot;ISO-42001&quot;: [&quot;A.2&quot;, &quot;Clause9&quot;], &quot;OWASP-LLM&quot;: []}},
    {&quot;id&quot;: &quot;C02&quot;, &quot;status&quot;: &quot;partial&quot;, &quot;date&quot;: &quot;2026-09-12&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.9&quot;, &quot;Art.27&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MAP&quot;, &quot;MANAGE&quot;], &quot;ISO-42001&quot;: [&quot;A.5&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM09&quot;]}},
    {&quot;id&quot;: &quot;C03&quot;, &quot;status&quot;: &quot;partial&quot;, &quot;date&quot;: &quot;2026-09-12&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.10&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MAP&quot;, &quot;MEASURE&quot;], &quot;ISO-42001&quot;: [&quot;A.7&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM04&quot;]}},
    {&quot;id&quot;: &quot;C04&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-11-02&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.11&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MAP&quot;], &quot;ISO-42001&quot;: [&quot;A.8&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM09&quot;]}},
    {&quot;id&quot;: &quot;C05&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-12-10&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.15&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MEASURE&quot;, &quot;MANAGE&quot;], &quot;ISO-42001&quot;: [&quot;A.6&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM01&quot;, &quot;LLM06&quot;, &quot;LLM07&quot;]}},
    {&quot;id&quot;: &quot;C06&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-12-05&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.12&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MEASURE&quot;], &quot;ISO-42001&quot;: [&quot;A.6&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM02&quot;]}},
    {&quot;id&quot;: &quot;C07&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-11-20&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.14&quot;, &quot;Art.26&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MANAGE&quot;], &quot;ISO-42001&quot;: [&quot;A.9&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM06&quot;]}},
    {&quot;id&quot;: &quot;C08&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-11-20&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.13&quot;], &quot;NIST-AI-RMF&quot;: [&quot;GOVERN&quot;], &quot;ISO-42001&quot;: [&quot;A.8&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM09&quot;]}},
    {&quot;id&quot;: &quot;C09&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-12-01&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.10&quot;, &quot;Art.26&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MANAGE&quot;], &quot;ISO-42001&quot;: [&quot;A.7&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM02&quot;]}},
    {&quot;id&quot;: &quot;C10&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2025-06-15&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.9&quot;, &quot;Art.17&quot;], &quot;NIST-AI-RMF&quot;: [&quot;GOVERN&quot;, &quot;MANAGE&quot;], &quot;ISO-42001&quot;: [&quot;A.6&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM03&quot;]}},
    {&quot;id&quot;: &quot;C11&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-12-08&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.72&quot;, &quot;Art.73&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MEASURE&quot;, &quot;MANAGE&quot;], &quot;ISO-42001&quot;: [&quot;Clause10&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM10&quot;]}},
    {&quot;id&quot;: &quot;C12&quot;, &quot;status&quot;: &quot;partial&quot;, &quot;date&quot;: &quot;2026-12-09&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.15&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MEASURE&quot;], &quot;ISO-42001&quot;: [&quot;A.6&quot;, &quot;Clause9&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM09&quot;]}},
    {&quot;id&quot;: &quot;C13&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-11-25&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.14&quot;, &quot;Art.15&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MANAGE&quot;], &quot;ISO-42001&quot;: [&quot;A.9&quot;], &quot;OWASP-LLM&quot;: [&quot;LLM06&quot;]}},
    {&quot;id&quot;: &quot;C14&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-10-01&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [&quot;Art.12&quot;, &quot;Art.72&quot;], &quot;NIST-AI-RMF&quot;: [&quot;MEASURE&quot;, &quot;MANAGE&quot;], &quot;ISO-42001&quot;: [&quot;Clause9&quot;], &quot;OWASP-LLM&quot;: []}},
    {&quot;id&quot;: &quot;C15&quot;, &quot;status&quot;: &quot;verified&quot;, &quot;date&quot;: &quot;2026-12-15&quot;, &quot;maps&quot;: {&quot;EU-AI-Act&quot;: [], &quot;NIST-AI-RMF&quot;: [], &quot;ISO-42001&quot;: [], &quot;OWASP-LLM&quot;: []}},
]


def age(c):
    return (AS_OF - date.fromisoformat(c[&quot;date&quot;])).days


def valid(c):
    return c[&quot;status&quot;] == &quot;verified&quot; and not (age(c) &gt; FRESH_DAYS)


def mapped(c, fw, req):
    return req in c[&quot;maps&quot;].get(fw, [])


by_id = {c[&quot;id&quot;]: c for c in CONTROLS}
stale = [c[&quot;id&quot;] for c in CONTROLS if c[&quot;status&quot;] == &quot;verified&quot; and age(c) &gt; FRESH_DAYS]
orphans = [c[&quot;id&quot;] for c in CONTROLS if not any(c[&quot;maps&quot;].values())]
print(&quot;== A. 控制—框架映射盘点 ==&quot;)
print(&quot;场景：招聘简历筛选 Agent（按 Annex III 招聘/筛选场景作高风险假设）；核对日：%s&quot; % AS_OF)
print(&quot;内部控件 %d 项：verified %d / partial %d / missing %d；过期证据 %d（%s）；孤儿控件 %d（%s）&quot; % (
    len(CONTROLS), sum(1 for c in CONTROLS if c[&quot;status&quot;] == &quot;verified&quot;),
    sum(1 for c in CONTROLS if c[&quot;status&quot;] == &quot;partial&quot;), sum(1 for c in CONTROLS if c[&quot;status&quot;] == &quot;missing&quot;),
    len(stale), &quot;,&quot;.join(&quot;%s 已 %d 天&quot; % (i, age(by_id[i])) for i in stale), len(orphans), &quot;,&quot;.join(orphans)))

print(&quot;\\n== B. 覆盖口径对比（纸面覆盖 vs 有效覆盖） ==&quot;)
totals = [0, 0, 0]
framework_rows = []
for fw, reqs in REQUIRED.items():
    paper = [r for r in reqs if any(mapped(c, fw, r) for c in CONTROLS)]
    verified = [r for r in reqs if any(mapped(c, fw, r) and valid(c) for c in CONTROLS)]
    gaps = [r for r in reqs if r not in verified]
    totals[0] += len(reqs); totals[1] += len(paper); totals[2] += len(verified)
    framework_rows.append((fw, len(reqs), len(paper), len(verified), gaps))
    print(&quot;%s | 要求 %d | 纸面 %d/%d (%.1f%%) | 有效 %d/%d (%.1f%%) | 缺口：%s&quot; % (
        fw, len(reqs), len(paper), len(reqs), len(paper) / len(reqs) * 100,
        len(verified), len(reqs), len(verified) / len(reqs) * 100,
        &quot;、&quot;.join(LABEL[g] for g in gaps) if gaps else &quot;无&quot;))
print(&quot;合计 | 要求 %d | 纸面 %d/%d (%.1f%%) | 有效 %d/%d (%.1f%%)&quot; % (
    totals[0], totals[1], totals[0], totals[1] / totals[0] * 100, totals[2], totals[0], totals[2] / totals[0] * 100))
print(&quot;口径：纸面=任一控件有映射；有效=映射控件中至少一个 status=verified 且证据龄不超过 %d 天&quot; % FRESH_DAYS)

print(&quot;\\n== C. 高风险门禁与缺口解释 ==&quot;)
eu_gaps = [r for r in REQUIRED[&quot;EU-AI-Act&quot;] if not any(mapped(c, &quot;EU-AI-Act&quot;, r) and valid(c) for c in CONTROLS)]
for r in eu_gaps:
    parts = []
    for c in CONTROLS:
        if mapped(c, &quot;EU-AI-Act&quot;, r):
            parts.append(&quot;%s(%s, %d 天)&quot; % (c[&quot;id&quot;], c[&quot;status&quot;], age(c)))
    print(&quot;EU 缺口：%s；相关证据：%s&quot; % (LABEL[r], &quot;、&quot;.join(parts) if parts else &quot;无控件映射&quot;))
verdict = &quot;NO-GO：先补齐并验证 EU 高风险义务缺口&quot; if eu_gaps else &quot;可进入人工评审：EU 高风险义务有效覆盖&quot;
print(&quot;硬门槛：EU 要求项有效覆盖 %d/%d；判定：%s&quot; % (len(REQUIRED[&quot;EU-AI-Act&quot;]) - len(eu_gaps), len(REQUIRED[&quot;EU-AI-Act&quot;]), verdict))
print(&quot;注：覆盖率只说明控制台账的映射完整度，不等于法律合规结论；正式评估需法务与独立审计&quot;)

assert totals == [34, 32, 27]
assert stale == [&quot;C10&quot;] and orphans == [&quot;C15&quot;]
assert eu_gaps == [&quot;Art.9&quot;, &quot;Art.27&quot;]
assert [r[0] for r in framework_rows if r[4] == [&quot;A.5&quot;]] == [&quot;ISO-42001&quot;]
owasp_gaps = [r[4] for r in framework_rows if r[0] == &quot;OWASP-LLM&quot;][0]
assert owasp_gaps == [&quot;LLM03&quot;, &quot;LLM04&quot;, &quot;LLM05&quot;, &quot;LLM08&quot;]
print(&quot;\\n校验通过：纸面 32/34 与有效 27/34 的差来自 3 项 partial 与 1 项过期证据；EU 缺 Art.9/Art.27，判 NO-GO&quot;)</code></pre><p>实际运行输出（2026-12-26，Python 3.12，仅标准库）如下：</p><pre><code>\uFEFF== A. 控制—框架映射盘点 ==
场景：招聘简历筛选 Agent（按 Annex III 招聘/筛选场景作高风险假设）；核对日：2026-12-26
内部控件 15 项：verified 12 / partial 3 / missing 0；过期证据 1（C10 已 559 天）；孤儿控件 1（C15）

== B. 覆盖口径对比（纸面覆盖 vs 有效覆盖） ==
EU-AI-Act | 要求 12 | 纸面 12/12 (100.0%) | 有效 10/12 (83.3%) | 缺口：Art.9 风险管理、Art.27 基本权利影响评估
NIST-AI-RMF | 要求 4 | 纸面 4/4 (100.0%) | 有效 4/4 (100.0%) | 缺口：无
ISO-42001 | 要求 8 | 纸面 8/8 (100.0%) | 有效 7/8 (87.5%) | 缺口：A.5 影响评估
OWASP-LLM | 要求 10 | 纸面 8/10 (80.0%) | 有效 6/10 (60.0%) | 缺口：LLM03 供应链、LLM04 数据与模型投毒、LLM05 输出处理不当、LLM08 向量与嵌入弱点
合计 | 要求 34 | 纸面 32/34 (94.1%) | 有效 27/34 (79.4%)
口径：纸面=任一控件有映射；有效=映射控件中至少一个 status=verified 且证据龄不超过 180 天

== C. 高风险门禁与缺口解释 ==
EU 缺口：Art.9 风险管理；相关证据：C02(partial, 105 天)、C10(verified, 559 天)
EU 缺口：Art.27 基本权利影响评估；相关证据：C02(partial, 105 天)
硬门槛：EU 要求项有效覆盖 10/12；判定：NO-GO：先补齐并验证 EU 高风险义务缺口
注：覆盖率只说明控制台账的映射完整度，不等于法律合规结论；正式评估需法务与独立审计

校验通过：纸面 32/34 与有效 27/34 的差来自 3 项 partial 与 1 项过期证据；EU 缺 Art.9/Art.27，判 NO-GO</code></pre><p>怎么读这份输出？第一，<strong>控制台账有 15 项</strong>：12 项 verified、3 项 partial、0 项 missing；但 C10 的证据是 2025-06-15，距核对日 559 天，超过 180 天有效期；C15 是“孤儿控制”，没有映射到任何框架项，需说明它是通用培训还是遗漏映射。第二，<strong>纸面与有效覆盖差 5 个百分点以上</strong>：34 个要求项中纸面覆盖 32 项（94.1%），有效覆盖只有 27 项（79.4%）；差距来自 3 项 partial 与 1 项过期证据：C02 只完成初稿、C03 数据偏差检验只做了一部分、C12 性能与公平性回归未完成，C10 的供应商变更管理证据已过期。第三，<strong>EU 高风险义务缺 2 项</strong>：Art.9 风险管理只有 C02（partial，105 天）与 C10（verified，但 559 天已过期），不计有效覆盖；Art.27 基本权利影响评估只有 C02（partial）。这两项足以让硬门槛失败，判定 NO-GO；ISO 的 A.5、OWASP 的 LLM03/04/05/08 也缺有效证据，应一并整改。</p><p>Demo 也有边界：它把“有效”定义为“verified 且证据龄不超过 180 天”，没有检查证据内容是否真的覆盖条款，也没有判断法条的适用性；它计算的是<strong>台账口径的覆盖</strong>，不是合规结论。真实评估还要看独立测试、样本量、控制是否在生产生效、人工监督能否执行、日志是否完整、供应商是否提供信息、员工是否具备 AI 素养。孤儿控制 C15 提醒：既不要漏看框架要求，也要向上看控制是否对应真实要求，否则会堆积与风险无关的文档工作。</p><h2 id="常见误读与失效反例" tabindex="-1">常见误读与失效反例 <a class="header-anchor" href="#常见误读与失效反例" aria-label="Permalink to &quot;常见误读与失效反例&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：证书与“全绿”报告掩盖了高风险缺口</div><ul><li><strong>现象</strong>：某团队（构造案例）拿到 ISO/IEC 42001 认证后，在内部汇报中写“已满足 EU AI Act 高风险要求”；同时用纸面覆盖口径统计，EU 12/12、NIST 4/4、ISO 8/8，几乎全绿。真正的高风险缺口 Art.9 与 Art.27 没有有效证据，供应商变更管理证据也已过期。</li><li><strong>根因</strong>：把管理体系认证当成系统级合规结论；把“有映射”当成“有控制”；把 partial 与过期证据计入覆盖；没有区分 role 与具体系统范围。</li><li><strong>验证</strong>：按条款逐项追问证据、日期、范围与抽样；核对证书范围是否覆盖该系统；用公开指南与法务意见复核适用性。</li><li><strong>对策</strong>：覆盖口径写清楚；只把 verified 且未过期、范围匹配的证据算有效；高风险要求设硬门槛；认证、法务意见与系统级证据分别归档。</li></ul></div><p>还有几种常见误读。<strong>“ISO/IEC 42001 认证 = 合规”</strong>：认证针对组织的 AI 管理体系与声明范围，不自动证明某个系统的具体高风险义务已满足；认证机构、范围与审核证据都要核对。<strong>“覆盖 OWASP 十条 = 安全”</strong>：OWASP 是风险清单，不是穷尽攻击面的保证；传统安全与隐私问题仍需单独处理。<strong>“NIST AI RMF 是强制标准”</strong>：它是自愿性框架，但合同、客户或内部治理可能引用它。<strong>“映射一次就永久有效”</strong>：EU AI Act 的实施指南、协调标准与修订仍在演进；截至 2026-12 需核对 EUR-Lex 最新文本与官方指南。<strong>“供应商说合规就合规”</strong>：要看技术文档、日志、事件报告、子处理者与变更通知；下游仍承担自己的义务。</p><h2 id="落地路线与检查清单" tabindex="-1">落地路线与检查清单 <a class="header-anchor" href="#落地路线与检查清单" aria-label="Permalink to &quot;落地路线与检查清单&quot;">​</a></h2><ol class="steps"><li><strong>做适用性分析</strong>：明确法域、市场、角色（提供者/部署者/GPAI 使用者）、风险等级与排除理由；由法务签字。</li><li><strong>建台账与解释性映射</strong>：控制逐项编号，记录 owner、状态、证据位置、日期与覆盖范围；映射到 EU 条款、NIST 功能、ISO 类目与 OWASP 条目，标注部分覆盖。</li><li><strong>定义有效证据口径</strong>：状态、时效、范围、独立性与样本量；高风险要求设硬门槛，不允许以“平均覆盖”通过。</li><li><strong>把缺口变成整改单</strong>：每项缺口有 owner、期限、验证方式与复评日期；过期证据自动提醒。</li><li><strong>做两层审计并跟踪变化</strong>：ISO 内审/管理评审，加上系统的红队、回放与事件演练；跟踪 EUR-Lex、欧盟委员会、NIST、ISO 与 OWASP 官方更新。</li></ol><p>落地时不要从“买一套合规平台”开始。先把适用性与控制台账做出来，再决定工具；平台只能存证据，不能替组织判断角色与风险。对高风险系统，建议每季度复核一次有效覆盖，每月看证据过期与整改闭环；对中低风险系统可按变更触发复核。若组织使用第三方大模型或工具，先做供应商尽调与数据流映射，再决定是否允许把个人信息、商业机密或生产系统凭据交给该 Agent。与 <a href="/agent/08-reference/07-agent-launch-checklist.html">Agent 上线前检查清单</a> 的关系是：上线清单关注“这次发布能否放行”，本页关注“放行依据是否与适用法规和标准对齐”；两者可以共享证据，但不要互相替代。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> Regulation (EU) 2024/1689 of the European Parliament and of the Council of 12 June 2024 laying down harmonised rules on artificial intelligence (EU AI Act), EUR-Lex，含第 5、6、9–15、17、26、27、43、49、50、72、73 条与附件 III。用于确定高风险分类、角色与义务框架；具体适用性、时间表、指南与修订以 EUR-Lex 最新文本及欧盟委员会官方发布为准，本文不构成法律意见。</li><li><strong>[A]</strong> NIST，<em>Artificial Intelligence Risk Management Framework (AI RMF 1.0)</em>，NIST AI 100-1，2023；<em>Generative AI Profile</em>，NIST AI 600-1，2024。用于对照 GOVERN、MAP、MEASURE、MANAGE 与生成式 AI 风险；属自愿性框架，不是强制法规。</li><li><strong>[A]</strong> ISO/IEC 42001:2023，<em>Information technology — Artificial intelligence — Management system</em>；ISO/IEC 23894:2023，<em>Guidance on risk management</em>。用于对照 AI 管理体系、治理、风险与持续改进；标准文本需通过 ISO 或国家标准化机构获取，本文不引用条款原文。</li><li><strong>[B]</strong> OWASP GenAI Security Project，<em>OWASP Top 10 for Large Language Model Applications</em>（2025 版），含 LLM01 Prompt Injection、LLM02 Sensitive Information Disclosure、LLM03 Supply Chain、LLM04 Data and Model Poisoning、LLM05 Improper Output Handling、LLM06 Excessive Agency、LLM07 System Prompt Leakage、LLM08 Vector and Embedding Weaknesses、LLM09 Misinformation、LLM10 Unbounded Consumption。用于技术威胁与控制映射；是社区项目，不是法律标准，条目与名称以官方发布为准。</li><li><strong>[B]</strong> 欧盟委员会，AI Act 官方页面与实施时间表／指南（digital-strategy.ec.europa.eu）。用于核对高风险义务的适用时点、指南与协调标准进展；截至 2026-12 的相关讨论与文本可能继续变化，须以官方最新发布为准。</li><li><strong>[C]</strong> 本文的招聘筛选场景、15 条控制、34 个要求项、覆盖口径、180 天时效与 NO-GO 判定均为作者构造的工程算例，不代表任何真实组织的控制状态、认证结论或监管认定。</li><li><strong>[D]</strong> Demo 未接入真实 GRC、法务、审计或红队系统；证据状态、日期与映射均为离线演示数据。</li></ul><p>边界说明：本文是工程与治理参考，不是法律意见或认证结论。EU AI Act 的适用性、高风险分类、时间表与义务可能因后续修订、实施指南、协调标准与成员国执法而变化；ISO/IEC 42001 认证不自动等于合规；NIST AI RMF 与 OWASP LLM Top 10 也不能单独证明安全。上线或对外声明前，应由法务、隐私、安全、体系负责人与业务 owner 共同确认适用性与证据；涉及就业、教育、医疗、金融、公共服务的场景，应假定风险更高并做独立评估。本页映射是类目级、解释性的，不是条款级法律对照；用于认证、审计或监管沟通时，应逐条核对原文并保留解释依据、版本与审批。覆盖口径、证据有效期与样本范围需统一并接受内审；Demo 的 79.4% 与 NO-GO 仅说明该构造案例的台账缺口。</p>`,29)])])}const I=o(e,[["render",n]]);export{L as __pageData,I as default};
