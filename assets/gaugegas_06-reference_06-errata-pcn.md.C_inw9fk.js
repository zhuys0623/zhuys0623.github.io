import{_ as o,o as e,c as a,a6 as r}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"Errata、PCN 与变更管理：芯片资料的可追溯使用","description":"把芯片资料看成一组随时间与批次演化的文档：区分数据手册、Errata、PCN、PDN 与 EOL，讲清 Errata 如何转成设计/固件/测试动作、PCN 何时需要确认与再验证、版本与批次怎样追溯，并给出可复算的 Python 台账校验实例与旧手册放行失效反例。","frontmatter":{"title":"Errata、PCN 与变更管理：芯片资料的可追溯使用","description":"把芯片资料看成一组随时间与批次演化的文档：区分数据手册、Errata、PCN、PDN 与 EOL，讲清 Errata 如何转成设计/固件/测试动作、PCN 何时需要确认与再验证、版本与批次怎样追溯，并给出可复算的 Python 台账校验实例与旧手册放行失效反例。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/06-reference/06-errata-pcn.md","filePath":"gaugegas/06-reference/06-errata-pcn.md","lastUpdated":1798114082000}'),u={name:"gaugegas/06-reference/06-errata-pcn.md"};function n(d,t,i,q,s,l){return e(),a("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">GaugeGas · 06 参考资料 · Errata、PCN 与资料追溯</div><h1>Errata、PCN 与变更管理：芯片资料的可追溯使用</h1><p class="doc-lead"> 一颗芯片的资料从来不是“一份数据手册”，而是一组随硅片改版、工艺变更、封装调整与生命周期演进而不断变化的文档：数据手册、勘误表（Errata）、技术参考手册、应用笔记、可靠性报告、产品变更通知（PCN）与停产通知（PDN）。最危险的从来不是“没有资料”，而是手上的资料是旧的、批次对应错了、或者 PCN 确认了却没做内部验证，而团队并不知道。本页把七类文档的职责、Errata 的行动转化、PCN/PDN 的处理流程与版本批次追溯讲清，并给出一个可复算的 Errata/PCN 台账放行检查实例。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-REF-06</span><span class="chip">维度：参考资料 · 资料适用性、变更与追溯</span><span class="chip">对象：电量计芯片 / BOM / 量产维护 / 客户支持</span><span class="chip">主题：Errata、PCN、PDN、版本矩阵与确认流程</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 在<a href="/gaugegas/00-overview/05-stage-playbook.html">阶段作业手册</a>里，量产后维护（S9）看起来像收尾工作：发数据手册、回客户问题、偶尔改个固件。实际上，量产后的资料管理才是错误成本最高的环节之一：设计定型后，客户 BOM 已冻结、测试程序已上线、固件已烧录；此时一份 Errata 的新发现、一次晶圆/封装/组装地变更或一版数据手册修订，如果没有及时、准确地传达到设计、固件、测试与商务，下一批货就可能带着旧假设出厂。 </p><p> 本页面向芯片应用工程师（AE）、质量与可靠性工程师、固件与测试负责人，以及需要读懂资料条款的系统/采购人员。它不重复<a href="/gaugegas/06-reference/03-registers.html">寄存器与命令速查</a>或具体器件对照手册的内容，而是讲“怎么确认一份资料仍然适用于你手上这一批芯片”。Demo 中的所有型号（GG-G100）、Errata 编号、PCN/PDN 编号、日期与确认状态都是构造示例，不对应任何真实厂商公告；真实资料请以原厂官网、正式通知与合同约定为准。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 读芯片资料要同时回答三个问题：<strong>哪颗芯片（die revision、封装、批次）</strong>、<strong>哪版文档（数据手册、Errata、TRM、PCN 状态）</strong>、<strong>哪个日期</strong>。Errata 要逐条转成设计规避、固件条件与测试覆盖；PCN 要区分“通知即可”“需确认”“需重新验证/再认证”；PDN/EOL 要提前做备货与替代。收到厂商的 PCN 确认回执不等于内部验证完成，更不等于测试限值与固件已经更新。 </p></div><h2 id="资料不是一份-pdf-七类文档各管什么" tabindex="-1">资料不是一份 PDF：七类文档各管什么 <a class="header-anchor" href="#资料不是一份-pdf-七类文档各管什么" aria-label="Permalink to &quot;资料不是一份 PDF：七类文档各管什么&quot;">​</a></h2><p> 数据手册（datasheet）描述“这颗芯片按规格应该怎样”，Errata 描述“已知在哪些版本、哪些条件下不这样”，技术参考手册（TRM）描述寄存器、状态机与软件接口，应用笔记描述推荐用法与外围设计，可靠性报告/认证证书描述应力试验与质量状态，PCN 描述“产品、工艺、组装地或文档发生了哪些变更”，PDN/EOL 描述“什么时候停止供应”。它们回答的问题不同，更新节奏也不同，不能互相替代，也不能只看其中一份。 </p><p> 误解最常见的是把“数据手册”当唯一事实源。数据手册的某一版可能纠正了上一版的错误，也可能补充了新的测试条件；Errata 可能揭示数据手册未覆盖的硅片限制；PCN 可能改变封装材料、组装地或测试程序，但 Form-Fit-Function（外形、装配、功能）不变并不意味着电性能、热特性、可靠性或你的系统校准完全不受影响。可靠性报告也不是“终身有效”：它通常对应特定批次、工艺版本与封装，变更后需要评估是否重做或补充。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 芯片资料的七类文档：回答什么、何时变化、误用的后果（来源等级 B/C/D；各厂商文档体系与命名略有差异）</caption><thead><tr><th>文档类型</th><th>回答的问题</th><th>更新触发</th><th>误用/漏读的后果</th></tr></thead><tbody><tr><td>数据手册（Datasheet）</td><td>规格、引脚、电气参数、测试条件与典型应用</td><td>改版勘误、补充参数、指标澄清；常伴随 PCN 或版本记录</td><td>按旧限值测试/设计；把典型值当保证值；测试限值与新版不符</td></tr><tr><td>勘误表（Errata）</td><td>已知硅片缺陷、影响 revision、触发条件、规避方法与修复版本</td><td>新发现、根因明确、修复版发布</td><td>固件未加规避；测试未覆盖触发条件；现场异常被误判为随机故障</td></tr><tr><td>技术参考手册（TRM）</td><td>寄存器、内存映射、状态机、固件编程模型</td><td>功能变更、文档勘误、新版发布</td><td>固件写错寄存器/时序；升级后兼容性错误</td></tr><tr><td>应用笔记（App Note）</td><td>外围设计、布局、校准、算法与典型问题</td><td>新应用、新发现、器件适配更新</td><td>外围/布局照旧；系统级问题重复出现</td></tr><tr><td>可靠性/质量报告</td><td>认证试验、批次质量、失效分析结论</td><td>新认证、年度复核、变更后再认证、失效调查完成</td><td>把旧批/旧封装结论用于新变更；客户审核缺证据</td></tr><tr><td>产品变更通知（PCN）</td><td>产品、工艺、组装地、材料、测试或文档将发生什么变更</td><td>厂商发起变更；可能需客户确认或验证</td><td>未评估/未确认导致停供；未验证导致系统偏差；测试限值过期</td></tr><tr><td>停产通知（PDN/EOL）</td><td>产品何时停止接单、最后发运与替代建议</td><td>产品生命周期结束、产线调整</td><td>没有过渡库存/替代方案；客户断料；重新设计超期</td></tr></tbody></table></div><h2 id="errata-把已知缺陷翻译成设计、固件与测试动作" tabindex="-1">Errata：把已知缺陷翻译成设计、固件与测试动作 <a class="header-anchor" href="#errata-把已知缺陷翻译成设计、固件与测试动作" aria-label="Permalink to &quot;Errata：把已知缺陷翻译成设计、固件与测试动作&quot;">​</a></h2><p> 一条合格的 Errata 至少包括：编号与标题、受影响的产品与 die revision、现象与触发条件、根因（若已明确）、规避方法（workaround）、修复版本与修复日期、以及可能的勘误历史。读 Errata 不能停在“知道了”，而要回答三个问题：我们的芯片版本是否落在受影响范围？我们的设计与固件是否创造了触发条件？我们的测试是否覆盖了该条件，能证明规避有效？很多现场异常并不是新问题，而是 Errata 早已写明、但设计没有规避、固件没有限制、测试没有覆盖。 </p><p> 把 Errata 转成行动时，要区分三类措施。设计规避（改板、加外围、改引脚处理）一旦流片或量产就难以更改；固件规避（上电时序、延时、重试、状态机限制）可以在现场通过升级修复，但必须限定适用固件版本并在发布说明里写清；测试覆盖（增加特定温度/上电顺序/通信异常场景的筛选）可以在量产中拦截，但会增加测试时间与成本，且要验证筛查不会误杀。Errata 修复于新 revision 后，旧 revision 的规避不能立刻删除：库存、在途、客户手中仍有旧版本，必须按批次/版本分别管理，直到旧版退出。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 构造示例：一条 Errata 如何转成设计、固件、测试与资料动作（素材为虚构，不对应任何真实器件）</caption><thead><tr><th>Errata 要素</th><th>构造示例内容</th><th>要落到哪里</th><th>验收证据</th></tr></thead><tbody><tr><td>编号 / 严重度</td><td>ERR-01，高：低温冷启动后首次 I²C 访问可能 NACK</td><td>问题跟踪系统、风险登记册</td><td>已评估影响客户与出货批次</td></tr><tr><td>受影响版本</td><td>die rev A1；修复于 A2</td><td>BOM、来料批次、库存与在途清单</td><td>逐批核对 die revision，不按采购型号想当然</td></tr><tr><td>触发条件</td><td>约 −20 ℃ 以下冷启动，初始化后 5 ms 内主机发起第一次 I²C 访问</td><td>系统验证矩阵、客诉复现条件</td><td>低温冷启动测试用例与波形</td></tr><tr><td>规避方法</td><td>A1 器件使用固件 ≥1.4.3：初始化后延时 5 ms 再访问；或主机侧重试 NACK</td><td>固件发布说明、驱动初始化、主机兼容性说明</td><td>旧/新固件在低温下的对比测试记录</td></tr><tr><td>修复版本</td><td>A2 器件已修复；A1 仍需规避</td><td>PCN/Errata 版本对照表、客户通知</td><td>客户确认收到的 Errata 版本与适用批次</td></tr><tr><td>测试覆盖</td><td>FT 增加上电后 I²C 首帧读回的低温抽测？或系统端验证覆盖？</td><td>测试计划、抽样方案、可靠性矩阵</td><td>覆盖率与误杀率评估；放行记录</td></tr></tbody></table></div><h2 id="pcn、pdn-与-eol-变更通知和停产怎么管" tabindex="-1">PCN、PDN 与 EOL：变更通知和停产怎么管 <a class="header-anchor" href="#pcn、pdn-与-eol-变更通知和停产怎么管" aria-label="Permalink to &quot;PCN、PDN 与 EOL：变更通知和停产怎么管&quot;">​</a></h2><p> PCN（Product Change Notification）是厂商对产品、工艺、组装地、材料、封装、测试程序或数据手册变更的正式通知。JEDEC JESD46 对半导体供应商向客户发出产品/工艺变更通知的内容与流程提出了行业要求，具体通知时限、确认方式与是否允许替代方案由标准、供应商政策与客户合同共同决定。实务中，PCN 通常包含：变更编号与类型、受影响的产品清单与批次/日期码、变更前后的差异、变更原因、影响评估、可靠性/认证数据、样品与验证建议、生效日期与客户需采取的动作（仅通知、确认、批准或重新验证）。 </p><p> 收到 PCN 后的动作不应只有“回一封同意邮件”。正确的流程是：登记编号与版本，确认受影响的产品/料号与在库/在途批次，评估对本公司设计、固件、测试限值、校准、系统可靠性、客户承诺与认证状态的影响，必要时索取样品与认证报告做内部验证，在合同/客户要求期限内书面确认，并把结论同步到测试程序与 BOM。对车规或关键客户，PCN 可能触发再认证（见<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>中的再认证触发矩阵）；对电量计，尤其要关注封装/组装地变化对压力、温漂与热特性的影响，以及测试程序或数据手册改版对限值与校准的影响。 </p><p> PDN（Product Discontinuance Notice）与 EOL 是停产通知：通常给出最后订购日（Last Time Buy）、最后发运日、替代料建议与过渡支持。PDN 不是“马上断货”，但留给备货、改板、重新验证与客户切换的时间往往按季度计；对长生命周期产品（如车规、表计、储能），应在项目立项就关注器件的生命周期状态与替代路径，而不是等收到 PDN 才行动。IEC 62402 等淘汰管理（obsolescence management）实践建议建立器件生命周期风险清单与替代预案；对电量计，替代不仅是引脚兼容，还涉及算法与校准参数的迁移。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 变更与通知类型：对设计、固件、测试、客户分别意味着什么（来源等级 B/D；实际以厂商 PCN 与合同为准）</caption><thead><tr><th>变更类型</th><th>典型例子</th><th>影响评估重点</th><th>可能需要的动作</th></tr></thead><tbody><tr><td>晶圆工艺 / die 改版</td><td>工艺步骤、金属层、设计改版；die revision 变化</td><td>电参数、ESD/LUP、精度、温漂、可靠性、Errata 适用性</td><td>重新评估规格与 Errata；必要时重新验证/再认证；更新固件规避条件</td></tr><tr><td>封装 / 组装地 / 材料</td><td>新增组装地、键合线材料、塑封料、焊球变化</td><td>外形装配功能（FFF）、热阻、机械应力、湿敏/回流、长期可靠性、精度漂移</td><td>评估 FFF 之外的电/热/可靠性影响；做系统级验证；更新 MSL/回流条件与可靠性证据</td></tr><tr><td>测试程序 / 筛选变化</td><td>测试项删减、限值放宽、测试机台/站点迁移</td><td>出货质量、覆盖率、限值与 guardband、批次一致性</td><td>复核出货质量与测试数据；要求补偿性筛选或验证；更新验收标准</td></tr><tr><td>数据手册改版</td><td>指标澄清、限值变更、测试条件补充、勘误</td><td>规格承诺、测试限值、系统设计裕量、客户说明书</td><td>逐条比对差异；更新测试程序、校准与规格书；通知客户并评估已出货影响</td></tr><tr><td>停产 / 替代</td><td>PDN/EOL，最后订购与发运日、替代型号</td><td>库存与在途、替代兼容性、重新验证周期、客户切换</td><td>备货计划、替代认证、板卡/固件迁移、客户沟通与最后一次订购</td></tr></tbody></table></div><h2 id="版本、批次与追溯-说清-哪颗芯片用哪版资料" tabindex="-1">版本、批次与追溯：说清“哪颗芯片用哪版资料” <a class="header-anchor" href="#版本、批次与追溯-说清-哪颗芯片用哪版资料" aria-label="Permalink to &quot;版本、批次与追溯：说清“哪颗芯片用哪版资料”&quot;">​</a></h2><p> 追溯的起点是把“型号”拆开：一个采购料号可能对应不同 die revision、不同封装或组装地、不同日期码/批次。数据手册的修订版、Errata 的版本、PCN 的确认状态与固件版本，都必须能映射回具体批次。建议维护一张<strong>资料适用性矩阵</strong>：行是产品/料号/版本/批次区间，列是数据手册版本、Errata 版本与适用条目、PCN/PDN 状态与确认日期、对应固件最低版本、测试程序版本、系统验证结论；每次资料更新或出货前检查时更新，并由质量/研发/测试共同确认。 </p><p> 文件本身的版本管理也要可追溯：文档版本号、发布日期、来源 URL/工单号、哈希或存档副本、谁在什么时候评估过、结论是什么。不要把“在官网下载了最新版”当成评估完成；要留下“与上一版的差异逐条比对”的记录，尤其是数据手册改版中电气参数、测试条件、绝对最大额定值与推荐工作条件的差异。对于客户提供的 BOM 或来料，要能反向回答：这批芯片的 die revision 是什么、对应哪版 Errata、哪些规避必须在固件/系统中生效、是否收到并确认了某份 PCN。 </p><pre><code>资料适用性记录示例（CSV/表格字段，构造）：
  part, die_rev, package, lot_or_datecode, datasheet_rev, errata_rev, applicable_errata, fw_min, pcn_status, last_review, owner
  GG-G100, A1, QFN-32, 2648~2703批次, C, 2, ERR-01(需fw&gt;=1.4.3); ERR-02(fw&gt;=1.4.2), 1.4.3, PCN-2026-10 已确认; PCN-2026-08 待确认, 2027-01-18, 质量/研发
  GG-G100, A2, QFN-32, 2708起批次, C, 2, ERR-02(fw&gt;=1.4.2), 1.4.2, PCN-2026-08 待确认, 2027-01-18, 质量/研发

核对规则：
  1) 每条 Errata 的 affected 列表必须与 die_rev 对照；若 die_rev == fixed_in，才可标“不受影响”
  2) 规避所需的 fw_min 必须 ≤ 该批产品/客户系统实际固件版本；否则阻断发运/出货
  3) PCN 生效日 ≤ 发运日且未确认 → 阻断；生效日晚于发运日 → 列为跟踪项
  4) 数据手册版本 ≠ 最新版本 → 阻断，直到完成差异评估与测试限值复核
  5) PDN/EOL → 跟踪项：备货、替代方案与最后订购日</code></pre><h2 id="可复算实例-把-errata-与-pcn-台账变成放行检查" tabindex="-1">可复算实例：把 Errata 与 PCN 台账变成放行检查 <a class="header-anchor" href="#可复算实例-把-errata-与-pcn-台账变成放行检查" aria-label="Permalink to &quot;可复算实例：把 Errata 与 PCN 台账变成放行检查&quot;">​</a></h2><p> 下面的 Python 脚本把一组合成的 Errata、PCN、PDN 记录变成规则检查：给定一次发布所用的芯片 revision、固件版本、数据手册版本与发运日期，逐条判断 Errata 的规避是否已包含、PCN 是否生效而未经确认、数据手册是否落后，以及 PDN 还剩多少天。脚本构造三次发布：发布 A 沿用旧固件 1.4.2 与旧手册 rev B，应出现三个阻断项；发布 B 升级固件到 1.4.3、手册用 rev C 并确认 PCN-2026-10 后，只剩跟踪项；发布 C 改用 die A2（2027-03 发运，PCN-2026-08/10 均已确认），ERR-01 因已修复不再适用，但 ERR-02 仍需固件规避。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;Errata / PCN 资料适用性台账校验（构造数据，非任何厂商真实公告）：
给定一次发运/发布所用的芯片 revision、固件版本、数据手册版本与日期，
自动列出适用的 Errata、工作绕过是否已包含、PCN/PDN 状态与资料版本差异。&quot;&quot;&quot;
from datetime import date

DS_LATEST = &quot;C&quot;
ERRATA = [
    {&quot;id&quot;: &quot;ERR-01&quot;, &quot;affected&quot;: [&quot;A1&quot;], &quot;fixed_in&quot;: &quot;A2&quot;, &quot;severity&quot;: &quot;高&quot;,
     &quot;summary&quot;: &quot;低温冷启动后首次 I2C 访问可能 NACK&quot;, &quot;fw_min&quot;: (1, 4, 3),
     &quot;workaround&quot;: &quot;固件 ≥1.4.3：初始化后延时 5 ms 再访问&quot;},
    {&quot;id&quot;: &quot;ERR-02&quot;, &quot;affected&quot;: [&quot;A1&quot;, &quot;A2&quot;], &quot;fixed_in&quot;: None, &quot;severity&quot;: &quot;中&quot;,
     &quot;summary&quot;: &quot;写配置后需重新上电才生效&quot;, &quot;fw_min&quot;: (1, 4, 2),
     &quot;workaround&quot;: &quot;固件 ≥1.4.2：写配置后执行软复位&quot;},
]
PCNS = [
    {&quot;id&quot;: &quot;PCN-2026-03&quot;, &quot;type&quot;: &quot;增加第二组装地&quot;, &quot;parts&quot;: [&quot;GG-G100&quot;], &quot;effective&quot;: date(2026, 11, 1),
     &quot;ack&quot;: &quot;已确认&quot;, &quot;ack_date&quot;: date(2026, 10, 10), &quot;qual&quot;: &quot;已附&quot;, &quot;fit&quot;: &quot;不变&quot;},
    {&quot;id&quot;: &quot;PCN-2026-08&quot;, &quot;type&quot;: &quot;键合线材料变更&quot;, &quot;parts&quot;: [&quot;GG-G100&quot;], &quot;effective&quot;: date(2027, 2, 15),
     &quot;ack&quot;: &quot;待确认&quot;, &quot;ack_date&quot;: None, &quot;qual&quot;: &quot;已附&quot;, &quot;fit&quot;: &quot;不变&quot;},
    {&quot;id&quot;: &quot;PCN-2026-10&quot;, &quot;type&quot;: &quot;数据手册改版：低温精度指标澄清&quot;, &quot;parts&quot;: [&quot;GG-G100&quot;],
     &quot;effective&quot;: date(2026, 12, 15), &quot;ack&quot;: &quot;待确认&quot;, &quot;ack_date&quot;: None, &quot;qual&quot;: &quot;不适用&quot;, &quot;fit&quot;: &quot;不变&quot;},
    {&quot;id&quot;: &quot;PDN-2026-11&quot;, &quot;type&quot;: &quot;停产通知：最后订购日 2027-06-30&quot;, &quot;parts&quot;: [&quot;GG-G100&quot;],
     &quot;effective&quot;: date(2027, 6, 30), &quot;ack&quot;: &quot;已确认&quot;, &quot;ack_date&quot;: date(2026, 12, 1), &quot;qual&quot;: &quot;不适用&quot;, &quot;fit&quot;: &quot;不变&quot;},
]


def check(rel, confirmed=()):
    errs, warns = [], []
    die, fw = rel[&quot;die&quot;], rel[&quot;fw&quot;]
    fw_s = &quot;.&quot;.join(map(str, fw))
    for e in ERRATA:
        if die == e[&quot;fixed_in&quot;]:
            warns.append(f&quot;{e[&#39;id&#39;]} 已在 {e[&#39;fixed_in&#39;]} 修正，本件 {die} 不受影响&quot;)
            continue
        if die not in e[&quot;affected&quot;]:
            continue
        if tuple(fw) &gt;= e[&quot;fw_min&quot;]:
            warns.append(f&quot;{e[&#39;id&#39;]}（{e[&#39;severity&#39;]}）适用；绕过条件已满足（fw {fw_s}）&quot;)
        else:
            errs.append(f&quot;{e[&#39;id&#39;]}（{e[&#39;severity&#39;]}）适用但绕过未包含：需 fw ≥ &quot;
                        f&quot;{&#39;.&#39;.join(map(str, e[&#39;fw_min&#39;]))}，现为 {fw_s}&quot;)
    for p in PCNS:
        if rel[&quot;part&quot;] not in p[&quot;parts&quot;]:
            continue
        if p[&quot;id&quot;].startswith(&quot;PDN&quot;):
            days = (p[&quot;effective&quot;] - rel[&quot;ship&quot;]).days
            warns.append(f&quot;{p[&#39;id&#39;]}：{p[&#39;type&#39;]}（距最后订购日 {days} 天，需备货/替代方案）&quot;)
            continue
        acked = p[&quot;ack&quot;] == &quot;已确认&quot; or p[&quot;id&quot;] in confirmed
        if not acked and p[&quot;effective&quot;] &lt;= rel[&quot;ship&quot;]:
            errs.append(f&quot;{p[&#39;id&#39;]}（{p[&#39;type&#39;]}）已于 {p[&#39;effective&#39;]} 生效但未确认；不得发运&quot;)
        elif not acked:
            warns.append(f&quot;{p[&#39;id&#39;]}（{p[&#39;type&#39;]}）将于 {p[&#39;effective&#39;]} 生效，发运前完成确认与系统评估&quot;)
        else:
            warns.append(f&quot;{p[&#39;id&#39;]} 已确认（FIT {p[&#39;fit&#39;]}，认证资料 {p[&#39;qual&#39;]}）&quot;)
    if rel[&quot;ds&quot;] != DS_LATEST:
        errs.append(f&quot;数据手册仍用 rev {rel[&#39;ds&#39;]}，最新为 rev {DS_LATEST}：测试限值与精度声明需按新版复核&quot;)
    return errs, warns


CASES = [
    (&quot;发布 A：量产首发（沿用旧固件与旧手册）&quot;,
     {&quot;part&quot;: &quot;GG-G100&quot;, &quot;die&quot;: &quot;A1&quot;, &quot;fw&quot;: (1, 4, 2), &quot;ds&quot;: &quot;B&quot;, &quot;ship&quot;: date(2027, 1, 20)}, ()),
    (&quot;发布 B：升级固件与手册，并确认 PCN-2026-10&quot;,
     {&quot;part&quot;: &quot;GG-G100&quot;, &quot;die&quot;: &quot;A1&quot;, &quot;fw&quot;: (1, 4, 3), &quot;ds&quot;: &quot;C&quot;, &quot;ship&quot;: date(2027, 1, 20)}, (&quot;PCN-2026-10&quot;,)),
    (&quot;发布 C：改版 die A2（2027-03 发运，PCN-2026-08/10 均已确认）&quot;,
     {&quot;part&quot;: &quot;GG-G100&quot;, &quot;die&quot;: &quot;A2&quot;, &quot;fw&quot;: (1, 4, 3), &quot;ds&quot;: &quot;C&quot;, &quot;ship&quot;: date(2027, 3, 1)},
     (&quot;PCN-2026-08&quot;, &quot;PCN-2026-10&quot;)),
]

print(&quot;== 表 1 · Errata 台账（构造） ==&quot;)
for e in ERRATA:
    print(f&quot;  {e[&#39;id&#39;]} [{e[&#39;severity&#39;]}] 影响 {&#39;,&#39;.join(e[&#39;affected&#39;])}；已修正于 {e[&#39;fixed_in&#39;] or &#39;未修正&#39;}；{e[&#39;summary&#39;]}&quot;)
print(&quot;\\n== 表 2 · PCN/PDN 台账（构造） ==&quot;)
for p in PCNS:
    print(f&quot;  {p[&#39;id&#39;]} {p[&#39;type&#39;]}；生效 {p[&#39;effective&#39;]}；确认：{p[&#39;ack&#39;]}；FIT {p[&#39;fit&#39;]}；认证资料 {p[&#39;qual&#39;]}&quot;)

print(&quot;\\n== 表 3 · 三次发布检查结果 ==&quot;)
for title, rel, confirmed in CASES:
    errs, warns = check(rel, confirmed)
    print(f&quot;\\n[{title}]  die {rel[&#39;die&#39;]} / fw {&#39;.&#39;.join(map(str, rel[&#39;fw&#39;]))} / DS rev {rel[&#39;ds&#39;]} / ship {rel[&#39;ship&#39;]}&quot;)
    print(f&quot;  结论：{&#39;可放行（仅带跟踪项）&#39; if not errs else &#39;BLOCK：&#39; + str(len(errs)) + &#39; 个阻断项&#39;}&quot;)
    for x in errs:
        print(&quot;  [BLOCK] &quot; + x)
    for x in warns:
        print(&quot;  [TRACK] &quot; + x)</code></pre><p> 保存为 <code>pcn_ledger.py</code> 后执行 <code>python pcn_ledger.py</code>。本机输出如下： </p><pre><code>== 表 1 · Errata 台账（构造） ==
  ERR-01 [高] 影响 A1；已修正于 A2；低温冷启动后首次 I2C 访问可能 NACK
  ERR-02 [中] 影响 A1,A2；已修正于 未修正；写配置后需重新上电才生效

== 表 2 · PCN/PDN 台账（构造） ==
  PCN-2026-03 增加第二组装地；生效 2026-11-01；确认：已确认；FIT 不变；认证资料 已附
  PCN-2026-08 键合线材料变更；生效 2027-02-15；确认：待确认；FIT 不变；认证资料 已附
  PCN-2026-10 数据手册改版：低温精度指标澄清；生效 2026-12-15；确认：待确认；FIT 不变；认证资料 不适用
  PDN-2026-11 停产通知：最后订购日 2027-06-30；生效 2027-06-30；确认：已确认；FIT 不变；认证资料 不适用

== 表 3 · 三次发布检查结果 ==

[发布 A：量产首发（沿用旧固件与旧手册）]  die A1 / fw 1.4.2 / DS rev B / ship 2027-01-20
  结论：BLOCK：3 个阻断项
  [BLOCK] ERR-01（高）适用但绕过未包含：需 fw ≥ 1.4.3，现为 1.4.2
  [BLOCK] PCN-2026-10（数据手册改版：低温精度指标澄清）已于 2026-12-15 生效但未确认；不得发运
  [BLOCK] 数据手册仍用 rev B，最新为 rev C：测试限值与精度声明需按新版复核
  [TRACK] ERR-02（中）适用；绕过条件已满足（fw 1.4.2）
  [TRACK] PCN-2026-03 已确认（FIT 不变，认证资料 已附）
  [TRACK] PCN-2026-08（键合线材料变更）将于 2027-02-15 生效，发运前完成确认与系统评估
  [TRACK] PDN-2026-11：停产通知：最后订购日 2027-06-30（距最后订购日 161 天，需备货/替代方案）

[发布 B：升级固件与手册，并确认 PCN-2026-10]  die A1 / fw 1.4.3 / DS rev C / ship 2027-01-20
  结论：可放行（仅带跟踪项）
  [TRACK] ERR-01（高）适用；绕过条件已满足（fw 1.4.3）
  [TRACK] ERR-02（中）适用；绕过条件已满足（fw 1.4.3）
  [TRACK] PCN-2026-03 已确认（FIT 不变，认证资料 已附）
  [TRACK] PCN-2026-08（键合线材料变更）将于 2027-02-15 生效，发运前完成确认与系统评估
  [TRACK] PCN-2026-10 已确认（FIT 不变，认证资料 不适用）
  [TRACK] PDN-2026-11：停产通知：最后订购日 2027-06-30（距最后订购日 161 天，需备货/替代方案）

[发布 C：改版 die A2（2027-03 发运，PCN-2026-08/10 均已确认）]  die A2 / fw 1.4.3 / DS rev C / ship 2027-03-01
  结论：可放行（仅带跟踪项）
  [TRACK] ERR-01 已在 A2 修正，本件 A2 不受影响
  [TRACK] ERR-02（中）适用；绕过条件已满足（fw 1.4.3）
  [TRACK] PCN-2026-03 已确认（FIT 不变，认证资料 已附）
  [TRACK] PCN-2026-08 已确认（FIT 不变，认证资料 已附）
  [TRACK] PCN-2026-10 已确认（FIT 不变，认证资料 不适用）
  [TRACK] PDN-2026-11：停产通知：最后订购日 2027-06-30（距最后订购日 121 天，需备货/替代方案）</code></pre><p> 逐段读输出。发布 A 被判 3 个阻断项：ERR-01 要求固件至少 1.4.3，而发布用的是 1.4.2；PCN-2026-10（数据手册改版，2026-12-15 已生效）尚未确认；数据手册仍是 rev B，而最新为 rev C。ERR-02 的固件要求 1.4.2 已满足，因此只列为跟踪项。PCN-2026-08 的生效日在发运日之后，属于“发运前完成确认与系统评估”的预警，而不是当日阻断；PDN-2026-11 距最后订购日 161 天，提示备货或替代。发布 B 升级并确认后通过，但仍保留 PCN-2026-08 与 PDN 两条跟踪项；这就是“可放行但带条件”的现实形态。发布 C 中 die A2 已修复 ERR-01，脚本不再要求对应规避，但 ERR-02 仍适用于 A2，固件 1.4.3 满足，故通过。 </p><p> 这个实例的要点是：Errata/PCN 台账不能只存成 PDF 或邮件附件，而应变成可查询、可规则化的结构化记录，并接入发布/发运检查。实际落地时还要补两类规则：一是“变更影响评估完成”字段——PCN 确认不等于内部验证完成，尤其数据手册改版与封装/组装地变更，应有内部差异评估与测试限值更新记录；二是“确认期限”——按合同/客户要求设置到期提醒，避免错过 PCN 确认窗口。脚本检查的是构造数据，真实数据里的 Errata 版本、die revision、固件版本与批次映射需要从 PLM/ERP/QMS 与厂商通知中可靠采集，并定期审计一致性。 </p><h2 id="失效反例-一张旧数据手册-让整批低温不合格品出了厂" tabindex="-1">失效反例：一张旧数据手册，让整批低温不合格品出了厂 <a class="header-anchor" href="#失效反例-一张旧数据手册-让整批低温不合格品出了厂" aria-label="Permalink to &quot;失效反例：一张旧数据手册，让整批低温不合格品出了厂&quot;">​</a></h2><p><strong>现象：</strong>某电量计项目按数据手册 rev B 设定了量产测试的精度限值与校准流程，首年出货正常；之后厂商发布数据手册 rev C，对低温下的精度指标与测试条件做了澄清，并通过 PCN-2026-10 通知客户，但项目团队只在采购邮件里回了“已知悉”，没有更新测试程序与系统验证矩阵。第二个冬季，客户在低温工况集中投诉 SOC 误差偏大，抽检发现芯片在低温下偏差超出旧版限值所隐含的范围，按旧测试程序判定仍为合格。<strong>根因：</strong>团队把 PCN 确认当成了内部已完成评估；没有逐条比对 rev B 与 rev C 的电气参数、测试条件与限值差异；测试限值、校准系数与系统验证矩阵都基于旧版，固件也未更新温补参数；Errata 台账与数据手册版本没有绑定，导致“哪批芯片适用哪版限值”说不清。<strong>验证：</strong>调取 rev B 与 rev C 的差异逐条比对，确认低温精度与测试条件条目变化；复测留样在低温下的偏差；回查 PCN 确认记录与内部评估记录，确认只有邮件回复、无验证与测试程序更新。<strong>对策：</strong>PCN 处理流程加入“差异比对 + 内部影响评估 + 测试/固件/校准更新 + 验证 + 客户沟通”闭环；数据手册版本与 Errata/PCN 状态进入发布前检查；对已出货批次做风险评估与客户通知；在 PLM/QMS 中保留适用性矩阵与哈希存档。此案例为构造示例，但“收到通知≠完成评估、确认≠验证”在量产维护中极具代表性。 </p><div class="callout warn"><div class="callout-title">资料管理的四个不要</div><ul><li><strong>不要把“型号”当成“版本”。</strong>同一料号下可能有不同 die revision、封装/组装地与日期码；Errata 适用性必须按 revision 与批次核对。</li><li><strong>不要把 PCN 回执当验证完成。</strong>确认收到通知与完成内部差异评估、测试更新、系统验证是两件事，尤其数据手册改版与封装/组装地变更。</li><li><strong>不要只维护一份“最新版”。</strong>在库、在途、客户手中与售后备件可能跨多个版本；旧版规避与资料要保留到旧版退出。</li><li><strong>不要等 PDN 来了才想替代。</strong>长生命周期项目的器件生命周期风险与替代预案应在选型阶段就评估，替代料还要重新验证算法与校准。</li></ul></div><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>建立资料适用性矩阵并指定 owner。</b>行到料号/die revision/批次，列到数据手册、Errata、TRM、应用笔记、PCN/PDN、固件与测试程序版本；定期更新并审计。</li><li><b>每个项目指定资料监控责任人。</b>订阅原厂 PCN/Errata/数据手册更新，登记来源、日期、版本与评估结论；不依赖个人邮箱转发。</li><li><b>Errata 逐条闭环。</b>确认受影响 revision、触发条件、设计/固件/测试规避、验收证据与旧版退出计划；在固件发布说明与客户资料中写清最低固件版本。</li><li><b>PCN 按流程评估。</b>登记编号、受影响批次、差异、可靠性/认证资料；完成内部影响评估、样品验证、测试/固件/校准更新、客户沟通与合同要求的书面确认。</li><li><b>数据手册改版必须逐条 diff。</b>电气参数、测试条件、绝对最大额定值、推荐工作条件、封装/引脚与典型应用；同步更新测试限值、规格书与客户说明。</li><li><b>把版本检查接入发运/发布门。</b>用脚本或系统校验 Errata 规避固件版本、PCN 生效/确认状态、数据手册版本与 PDN 期限；阻断项未关闭不得出货。</li><li><b>PDN/EOL 提前行动。</b>评估最后订购量、在库/在途、替代料与重新验证周期；对车规与长生命周期客户预留切换与再认证时间。</li><li><b>保留可审计记录。</b>文档版本、发布日期、来源、哈希存档、评估记录、确认邮件/工单、验证报告与批准人；任何“已评估”都要能追到证据。</li></ol><div class="callout tip"><div class="callout-title">给 AE 与质量人员的一句话</div><p> 客户问“这颗芯片现在是什么状态”时，最有用的回答不是“最新数据手册在这里”，而是“你手上这批的 die revision 是 A1，数据手册 rev C，ERR-01 需要固件 1.4.3，PCN-2026-08 将在下月生效、我们已评估并计划验证”。把版本、批次与日期说清，资料才真正变成可用的工程信息。 </p></div><p> 想继续展开，量产后的变更与再认证见<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>，阶段门评审中的证据与放行见<a href="/gaugegas/00-overview/06-stage-gate-review.html">芯片项目阶段门评审</a>，交付包与版本校验见<a href="/gaugegas/02-tapeout/06-foundry-handoff.html">Foundry 沟通与流片排期</a>，可靠性数据的口径见<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>；具体器件的寄存器、命令与对照手册请回到<a href="/gaugegas/06-reference/03-registers.html">寄存器与命令速查</a>与相应型号手册。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 GG-G100 型号、ERR-01/ERR-02、PCN-2026-03/08/10、PDN-2026-11、版本号、日期、固件要求、发运条件与失效案例均为构造示例（D 级），不对应任何真实厂商的产品、文档编号、PCN、Errata 或客户案例。SPC/PCN 的编号、格式、通知时限、确认方式、再认证范围与合同责任以原厂正式通知、JEDEC 现行标准、客户合同与公司质量体系为准；本页不提供法律或合同解释。截至 2026-12 的公开资料如下。 </p><ol><li>JEDEC JESD46, <em>Customer Notification of Product/Process Changes by Semiconductor Suppliers</em>（半导体供应商产品/工艺变更的客户通知行业标准；版本与具体条款以现行版为准）。（来源等级 A；行业标准）</li><li>JEDEC JEP122, <em>Failure Mechanisms and Models for Semiconductor Devices</em>（失效机理与可靠性背景；用于理解变更可能影响的机理；版本以现行版为准）。（来源等级 A；行业技术报告）</li><li>IEC 62402:2019, <em>Obsolescence management</em>（淘汰管理与生命周期风险管理的国际标准；条款以现行版为准）。（来源等级 A；国际标准）</li><li>ISO 9001:2015, <em>Quality management systems — Requirements</em>（成文信息、变更控制与客户沟通的通用要求；条款以现行标准原文为准）。（来源等级 A；国际标准）</li><li>IATF 16949:2016, <em>Quality management system requirements for automotive production and relevant service parts organizations</em>（汽车供应链变更管理、可追溯性与客户通知要求；条款以现行版与认证机构解释为准）。（来源等级 A；行业标准）</li><li>JEDEC JESD47, <em>Stress-Test-Driven Qualification of Integrated Circuits</em>（变更后可靠性再评估与认证的通用框架；版本以现行版为准）。（来源等级 A；行业标准）</li><li>本库 <a href="/gaugegas/00-overview/05-stage-playbook.html">阶段作业手册</a>、<a href="/gaugegas/00-overview/06-stage-gate-review.html">芯片项目阶段门评审</a>、<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a> 与 <a href="/gaugegas/06-reference/03-registers.html">寄存器与命令速查</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,38)])])}const C=o(u,[["render",n]]);export{c as __pageData,C as default};
