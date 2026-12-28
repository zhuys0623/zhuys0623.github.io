import{_ as e,o,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"系统生命周期与阶段门评审：从 SRR 到 PRR 的退出条件","description":"把阶段门从进度汇报会变成可判定的投资决策：用 SRR、PDR、CDR、TRR、PRR 的退出条件、红线项与限时豁免组织证据，并以 NRE 释放、评审 ROI 与停/放期望损失的 Python 算例，解释何时该停、何时该放行。","frontmatter":{"title":"系统生命周期与阶段门评审：从 SRR 到 PRR 的退出条件","description":"把阶段门从进度汇报会变成可判定的投资决策：用 SRR、PDR、CDR、TRR、PRR 的退出条件、红线项与限时豁免组织证据，并以 NRE 释放、评审 ROI 与停/放期望损失的 Python 算例，解释何时该停、何时该放行。","outline":[2,3]},"headers":[],"relativePath":"system/01-foundations/system-lifecycle-gates.md","filePath":"system/01-foundations/system-lifecycle-gates.md","lastUpdated":1798321525000}'),i={name:"system/01-foundations/system-lifecycle-gates.md"};function r(s,t,a,l,u,c){return o(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">系统 · 01 系统工程基础 · 生命周期与阶段门</div><h1>系统生命周期与阶段门评审：从 SRR 到 PRR 的退出条件</h1><p class="doc-lead">很多项目并不缺评审：SRR、PDR、CDR、TRR、PRR 一场不落，PPT 一份不少。可到试产，热设计、接口时序或产线测试仍然集中爆雷。问题不在“有没有评审”，而在评审被当成了文档验收会，而不是有退出条件、有红线、有资金动作的投资决策。本页把阶段门与技术评审分开，给出可判定的门禁规则、可复算的评审经济账与检查清单，并用一个构造的 CDR 案例说明：完成率 91.7% 的项目为何应判 NO-GO。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-FND-LIFECYCLE</span><span class="chip">维度：01 · 系统工程基础 / 生命周期、阶段门与技术评审</span><span class="chip">对象：项目负责人、系统工程师、阶段门评审人与 NRE 审批人</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>技术评审看证据，阶段门做投资决策</strong>：前者回答“设计是否成熟”，后者回答“是否继续投入、还缺什么条件”；评审通过不等于放行。</li><li><strong>完成率不是准备度，红线项一票否决</strong>：12 项打勾 11 项，若剩下的是热余量或安全合规，准备度就是零；加权得分、豁免与证据抽样必须一起看。</li><li><strong>评审价值用逃逸成本算</strong>：成本为人数 × 时长 × 时薪，收益来自“更早发现、更便宜地修”；检出率低或修复成本差小，ROI 会迅速归零。</li></ul></div><h2 id="工程现场-cdr-的-91-7-完成率-为什么换不来一次放行" tabindex="-1">工程现场：CDR 的 91.7% 完成率，为什么换不来一次放行 <a class="header-anchor" href="#工程现场-cdr-的-91-7-完成率-为什么换不来一次放行" aria-label="Permalink to &quot;工程现场：CDR 的 91.7% 完成率，为什么换不来一次放行&quot;">​</a></h2><p>一款工业网关在 CDR 前提交了 12 项评审材料：系统架构、原理图、PCB 初步布局、接口 ICD、软件分区、测试计划、DFM 检查、热预算、降额分析、风险清单、合规预扫与变更记录。项目组统计“12 项完成 11 项，完成率 91.7%”，加权准备度 88.5%，申请“有条件通过”，以便下周释放模具与样机 NRE。唯一欠缺的是热预算：散热器数据来自供应商估算，45 ℃、满载 30 分钟的实测尚未做。</p><p>评审会开了 2 小时：前 100 分钟逐页过架构与原理图，最后 20 分钟才讨论热预算。主持人提出“先通过、两周内补测”，项目负责人当场同意，纪要写的是“CDR 有条件通过，行动项 2 项”。两周后，团队补了一份重新计算的文档，却没有把样机放进温箱。到 TRR 时，45 ℃ 满载实测结温 108 ℃，超过 105 ℃ 的器件降额边界；换散热器、改风道、重跑 EMC 与可靠性，追加 NRE 约 36 万元，节点推迟 9 周。</p><p>复盘时大家才发现：这不是一次“意外”，而是阶段门规则从头就失效了。用完成率替代加权准备度，把权重最高的热余量当成普通条目；“有条件通过”没有绑定可验证的关闭证据、责任人和失效日期；评审会上没有热设计与测试负责人拍板，行动项由项目组自我确认；结论没有进入技术基线，TRR 时仍在引用旧热预算。</p><h2 id="边界与概念-生命周期是地图-阶段门是路口-技术评审是路检" tabindex="-1">边界与概念：生命周期是地图，阶段门是路口，技术评审是路检 <a class="header-anchor" href="#边界与概念-生命周期是地图-阶段门是路口-技术评审是路检" aria-label="Permalink to &quot;边界与概念：生命周期是地图，阶段门是路口，技术评审是路检&quot;">​</a></h2><p>系统生命周期（system life cycle）描述系统从概念、开发、生产、使用到退役的阶段与过程。ISO/IEC/IEEE 15288:2023 给出的是过程框架：需求、架构、设计、集成、验证、确认、运行、维护、处置等，并强调过程可迭代、递归与并发，并不规定每个项目必须设几个“评审会”。行业里的 SRR、PDR、CDR、TRR、PRR 是技术评审（technical review）的常见命名；EVT、DVT、PVT 是硬件开发阶段的命名。三者必须在项目计划里显式映射：阶段说明“现在该产出什么”，评审检查“证据是否够硬”，阶段门（phase gate）决定“是否继续投钱”。</p><p>常见误区是把阶段门开成“大型汇报会”：按页数分配议程、没有红线与退出条件；或把技术评审当审批，只看文档格式、不抽原始数据。两者都会让关键风险在“绿灯”下继续前进。</p><div class="table-wrap"><table class="data"><caption>表 1 · 常见技术评审与阶段门的关注点（条件：SRR/PDR/CDR/TRR/PRR 为常见命名，具体裁剪以项目计划与行业规范为准；EVT/DVT/PVT 与它们的映射不是标准强制）</caption><thead><tr><th>关口</th><th>典型时点</th><th>必须回答的问题</th><th>最低证据包</th><th>不通过时的动作</th></tr></thead><tbody><tr><td>SRR</td><td>需求基线冻结前</td><td>需求是否完整、可验证、边界与接口清楚</td><td>需求条目与验收准则、接口清单、风险清单、验证方法</td><td>回炉需求；不得“边做边改”进入方案</td></tr><tr><td>PDR</td><td>方案冻结、详细设计前</td><td>架构、预算与关键器件是否有闭合路径</td><td>架构视图、资源预算树、ICD 草案、关键器件数据</td><td>重做方案或补实验；不得启动大额 NRE</td></tr><tr><td>CDR</td><td>详细设计完成、开模或流片前</td><td>设计基线与证据是否足以承担大额投入</td><td>原理图/PCB 或 RTL 基线、热与降额、DFM/DFT、测试计划、风险关闭记录</td><td>Hold 或 Kill；冻结大额 NRE，直至红线关闭</td></tr><tr><td>TRR</td><td>样机上电、试产或正式测试前</td><td>测试环境、样机、仪器与判据是否就绪</td><td>测试就绪清单、样机状态、校准记录、用例与判据</td><td>推迟测试；不得“先测再补仪器”</td></tr><tr><td>PRR</td><td>量产或出货前</td><td>制造、良率、供应链与服务是否就绪</td><td>PVT 数据、良率与爬坡、PFMEA、产线控制计划、包装与备件</td><td>限制放量或延迟出货；不得“边产边改”</td></tr></tbody></table></div><p>这张表最重要的不是五个名字，而是最后一列：每个关口都必须预先写出“不通过时怎么办”。小团队做低风险迭代可以合并评审；但涉及安全、法规、大额投入或不可逆窗口时，必须明确退出条件。</p><h2 id="退出条件-把-通过-拆成可判定的四件东西" tabindex="-1">退出条件：把“通过”拆成可判定的四件东西 <a class="header-anchor" href="#退出条件-把-通过-拆成可判定的四件东西" aria-label="Permalink to &quot;退出条件：把“通过”拆成可判定的四件东西&quot;">​</a></h2><p>一个能执行的门禁至少要包含四件东西：<strong>带权重的检查项、红线项、限时豁免、决策记录</strong>。检查项不是“文档是否提交”，而是“证据是否足以支撑决策”，状态分“未做、部分、已关闭”，对应 0、0.5、1 分，加权后求和得到准备度。权重来自风险而非页数：热余量、安全合规、关键接口、不可逆的模具/流片决策应占高权重。红线项是“无论总分多少，只要未关闭就不得放行”的条目，例如安全认证缺证据、关键器件没有降额、法规项未通过；它与加权得分并行，构成一票否决。</p><p>豁免（waiver）不是“以后再说”，而是一份有价证券：必须写清关闭什么、谁负责、何时到期、用什么补偿措施、残余风险由谁接受。豁免必须有失效日期且不得跨过下一个门；否则就会像现场案例那样，“两周内补”拖到 TRR 才被验证。决策记录则是门的正式产出：结论、依据、条件、资金动作、责任人、复验日期与版次。没进入配置基线的结论，等于没开过这个门。</p><pre><code>gate_verdict(criteria):
  red_open   = [c for c in criteria if c.redline and c.state != closed]
  ready      = sum(c.weight * c.score) / sum(c.weight)   # 0 / 0.5 / 1
  if red_open:                       return NO-GO   # 红线项一票否决
  if ready &lt; 0.85:                   return HOLD
  if open_waivers &gt; 2 or expired:    return HOLD
  if ready &lt; 0.92 or open_P1 &gt; 0:   return CONDITIONAL-GO (owner, date, expiry)
  return GO

funding 规则：
  仅在决策记录签署后释放本阶段 NRE；CONDITIONAL-GO 只释放 60%–70%
  历史结论与基线版本一起归档；重开或复审必须重算准备度
  证据抽样：随机抽 5 项，核对原始数据、版本与复现方法</code></pre><p>这里的关键不是权重精确到小数点后一位，而是三条纪律：检查项可追溯到原始证据；红线、豁免与结论在评审前定义；资金释放与门结论绑定。配套经验是材料会前 48 小时冻结、主持人独立于项目组。门的时点应与设计成熟度挂钩——PDR 通常在方案设计过半、CDR 在图纸接近完成时召开——宁可等证据，也不要赶日程。</p><h2 id="可运行-demo-阶段门记分卡、评审-roi-与停-放期望损失" tabindex="-1">可运行 Demo：阶段门记分卡、评审 ROI 与停/放期望损失 <a class="header-anchor" href="#可运行-demo-阶段门记分卡、评审-roi-与停-放期望损失" aria-label="Permalink to &quot;可运行 Demo：阶段门记分卡、评审 ROI 与停/放期望损失&quot;">​</a></h2><p>下面用一小段 Python 把三笔账放在一起：先用“加权准备度 + 红线 + 待关闭项”给五道门判定；再计算 10 次正式评审的成本、避免的后期修复与 ROI，并对检出率做敏感性；最后对“现在放行还是再等两周”做期望损失比较。脚本只用标准库，数据为构造算例，不是任何真实项目记录。运行方式：<code>python stage_gate.py</code>。</p><pre><code># stage_gate.py -- phase-gate scorecard, review ROI and hold-vs-go expected loss
# All numbers are constructed teaching inputs, not any real project record.
GATES = {
    &quot;SRR&quot;: {&quot;items&quot;: 8, &quot;done&quot;: 8, &quot;red&quot;: 0, &quot;weighted&quot;: 96.3},
    &quot;PDR&quot;: {&quot;items&quot;: 10, &quot;done&quot;: 9, &quot;red&quot;: 0, &quot;weighted&quot;: 91.5},
    &quot;CDR&quot;: {&quot;items&quot;: 12, &quot;done&quot;: 11, &quot;red&quot;: 1, &quot;weighted&quot;: 88.5},
    &quot;TRR&quot;: {&quot;items&quot;: 9, &quot;done&quot;: 5, &quot;red&quot;: 2, &quot;weighted&quot;: 62.0},
    &quot;PRR&quot;: {&quot;items&quot;: 7, &quot;done&quot;: 0, &quot;red&quot;: 0, &quot;weighted&quot;: 0.0},
}


def verdict(g):
    if g[&quot;done&quot;] == 0:
        return &quot;PENDING&quot;
    if g[&quot;red&quot;] &gt; 0:
        return &quot;NO-GO&quot;
    if g[&quot;weighted&quot;] &lt; 85.0:
        return &quot;HOLD&quot;
    if g[&quot;weighted&quot;] &lt; 92.0 or g[&quot;items&quot;] - g[&quot;done&quot;] &gt; 0:
        return &quot;COND-GO&quot;
    return &quot;GO&quot;


print(&quot;Gate scorecard: weighted readiness vs simple completion&quot;)
print(f&quot;{&#39;gate&#39;:&lt;5}{&#39;items&#39;:&gt;6}{&#39;done&#39;:&gt;6}{&#39;red&#39;:&gt;5}{&#39;weighted%&#39;:&gt;11}{&#39;simple%&#39;:&gt;9}  verdict&quot;)
for name, g in GATES.items():
    simple = 100.0 * g[&quot;done&quot;] / g[&quot;items&quot;]
    print(f&quot;{name:&lt;5}{g[&#39;items&#39;]:&gt;6}{g[&#39;done&#39;]:&gt;6}{g[&#39;red&#39;]:&gt;5}{g[&#39;weighted&#39;]:&gt;11.1f}{simple:&gt;9.1f}  {verdict(g)}&quot;)

# Review economics: 10 formal reviews, 8 people, 2.5 h each, loaded cost 450 CNY/h.
reviews, people, hours, rate = 10, 8, 2.5, 450
review_cost = reviews * people * hours * rate
findings, avoided, early_fix, late_fix = 46, 31, 6000, 42000
saving = avoided * (late_fix - early_fix)
roi = (saving - review_cost) / review_cost
print(&quot;\\nReview economics (CNY)&quot;)
print(f&quot;review cost = {reviews} x {people} x {hours:g} h x {rate} = {review_cost:,.0f}&quot;)
print(f&quot;avoided late fixes = {avoided} x ({late_fix:,} - {early_fix:,}) = {saving:,.0f}; ROI = {roi:.1f}x&quot;)
for det in (1.0, 0.5, 0.25):
    eff = round(avoided * det)
    s = eff * (late_fix - early_fix)
    print(f&quot;  detection retained {det:&gt;4.0%}: avoided={eff:&gt;2}  saving={s:&gt;10,.0f}  ROI={(s-review_cost)/review_cost:&gt;5.1f}x&quot;)

# Hold vs go: expected loss of escaping a red-line item.
go_loss = 0.35 * 1_200_000 + 0.20 * 800_000
delay_cost = 180_000
residual_cut = 0.80
hold_loss = delay_cost + (1 - residual_cut) * go_loss
breakeven = delay_cost / go_loss
print(&quot;\\nHold vs go on an open red-line item (CNY)&quot;)
print(f&quot;go now: expected loss = {go_loss:,.0f}&quot;)
print(f&quot;hold 2 weeks: delay {delay_cost:,} + residual {hold_loss-delay_cost:,.0f} = {hold_loss:,.0f}&quot;)
print(f&quot;break-even risk reduction = {breakeven:.1%}; planned reduction = {residual_cut:.0%}&quot;)
print(&quot;decision:&quot;, &quot;HOLD&quot; if hold_loss &lt; go_loss else &quot;GO&quot;)</code></pre><p>在 Python 3.12 下运行，实际输出如下：</p><pre><code>Gate scorecard: weighted readiness vs simple completion
gate  items  done  red  weighted%  simple%  verdict
SRR       8     8    0       96.3    100.0  GO
PDR      10     9    0       91.5     90.0  COND-GO
CDR      12    11    1       88.5     91.7  NO-GO
TRR       9     5    2       62.0     55.6  NO-GO
PRR       7     0    0        0.0      0.0  PENDING

Review economics (CNY)
review cost = 10 x 8 x 2.5 h x 450 = 90,000
avoided late fixes = 31 x (42,000 - 6,000) = 1,116,000; ROI = 11.4x
  detection retained 100%: avoided=31  saving= 1,116,000  ROI= 11.4x
  detection retained  50%: avoided=16  saving=   576,000  ROI=  5.4x
  detection retained  25%: avoided= 8  saving=   288,000  ROI=  2.2x

Hold vs go on an open red-line item (CNY)
go now: expected loss = 580,000
hold 2 weeks: delay 180,000 + residual 116,000 = 296,000
break-even risk reduction = 31.0%; planned reduction = 80%
decision: HOLD</code></pre><p>先看第一张表。PRR 无数据，判 PENDING 合理；SRR 准备度 96.3% 且无红线，判 GO；PDR 加权 91.5%、1 项部分完成，判 COND-GO；CDR 完成率 91.7%，但有 1 个红线项未关闭，按规则必须判 NO-GO，这与现场“有条件通过”的做法正好相反；TRR 只有 5/9 完成且 2 个红线未关，判 NO-GO。CDR 的简单完成率甚至高于 PDR，却恰恰踩了红线：完成率不能单独决定放行。</p><p>第二段经济账假设 10 次正式评审、每次 8 人、2.5 小时、综合人力成本 450 元/小时，总成本 9 万元；共发现 46 个问题，其中 31 个若未在当期发现会逃逸到后期，早期修复均 6,000 元、后期修复均 42,000 元，避免的额外修复成本约 111.6 万元，ROI 约 11.4 倍。检出率降到 50%，ROI 约 5.4 倍；降到 25%，仍有约 2.2 倍——认真评审通常划算，但会而不审时收益会按比例缩小。第三段把“继续放行”的期望损失 58 万元，与“再等两周”的 18 万元延期成本加残余期望 11.6 万元相比，后者合计 29.6 万元；盈亏平衡的验证减险比例是 31%，计划中的两周验证预期能降低 80% 的失效率，因此应 HOLD。</p><p>可以改数据验证逻辑：CDR 的 red 改为 0，结论从 NO-GO 变为 COND-GO；TRR 的 weighted 改为 93 且 red 仍为 2，仍是 NO-GO，说明红线优先；后期修复成本改为 9,000，ROI 接近 1，说明评审经济性依赖“越早越便宜”。脚本不计货币时间价值与组合风险，只把“该不该放行”变成可复算的问题。</p><h2 id="失效反例-一条没有关闭证据的豁免-如何拖出九周返工" tabindex="-1">失效反例：一条没有关闭证据的豁免，如何拖出九周返工 <a class="header-anchor" href="#失效反例-一条没有关闭证据的豁免-如何拖出九周返工" aria-label="Permalink to &quot;失效反例：一条没有关闭证据的豁免，如何拖出九周返工&quot;">​</a></h2><p>按上面的规则，CDR 有两个问题会被立刻拦住：红线项“热预算与降额证据”未关闭，必须 NO-GO；“有条件通过”没有绑定“45 ℃ 满载复测报告”、责任人与失效日期，只是纪要里的一句口头承诺。当时的决策链是：主持人说“先通过”，项目负责人说“两周内补”，热设计工程师不在场。两周后，项目组把“补文档”当成“补证据”，温箱复测被排到 TRR 之后。</p><p>后果是：TRR 时测出 108 ℃，超过 105 ℃ 降额限值；散热器重新选型、风道与结构件修改，EMC 和高温寿命测试全部重跑，追加 NRE 约 36 万元，节点推迟 9 周。若在 CDR 后做两周热验证，花费约 18 万元并保留改设计机会；按 Demo 模型，只要验证减险超过三成，等待就划算。</p><p>根因是五条：完成率崇拜、豁免无期限、角色错位、行动项无复验、结论未入基线。</p><div class="table-wrap"><table class="data"><caption>表 2 · 阶段门常见的五种失效模式（条件：以有硬件打样、模具或流片投入的中大型项目为背景；小型迭代项目可裁剪频次，但红线与证据原则不应取消）</caption><thead><tr><th>失效模式</th><th>早期信号</th><th>纠偏动作</th><th>应留下的证据</th></tr></thead><tbody><tr><td>完成率冒充准备度</td><td>汇报只报“已提交/未提交”，不报证据等级</td><td>按 0/0.5/1 打分，权重按风险分配</td><td>记分卡、权重依据、红线清单</td></tr><tr><td>红线项被口头豁免</td><td>“先通过、后面补”，无日期无责任人</td><td>红线一票否决；豁免须有 owner、失效日与残余风险接受人</td><td>豁免单、复验日期、关闭证据</td></tr><tr><td>参会角色缺位</td><td>热、测试、制造、合规不到场</td><td>按门定义“必须到场”的角色；缺席则延期</td><td>签到与角色表、独立主持人</td></tr><tr><td>行动项无复验</td><td>文档补了，实测没做；关闭标准含糊</td><td>行动项写成“证据 + 判据 + 复验日期”</td><td>复验报告、原始数据、版本号</td></tr><tr><td>结论未入基线</td><td>TRR 仍引用 CDR 前的旧数据</td><td>决策记录与基线版本绑定，变更走配置流程</td><td>基线快照、决策记录、变更单</td></tr></tbody></table></div><h2 id="决策表-go、conditional-go、hold-与-kill-怎么用" tabindex="-1">决策表：Go、Conditional Go、Hold 与 Kill 怎么用 <a class="header-anchor" href="#决策表-go、conditional-go、hold-与-kill-怎么用" aria-label="Permalink to &quot;决策表：Go、Conditional Go、Hold 与 Kill 怎么用&quot;">​</a></h2><p>阶段门的输出不应只有“通过”和“不通过”。至少应区分四种：<strong>GO</strong>（证据齐备，按计划释放资金）、<strong>CONDITIONAL GO</strong>（非红线项有条件通过，限定豁免数量、责任人与到期日，资金分批释放）、<strong>HOLD</strong>（不否决方向，但需补证据，保留团队与预算）、<strong>KILL / STOP</strong>（方向不成立或路线已证伪，及时止损）。只给两档的组织，往往把 HOLD 压成“有条件通过”，把 KILL 拖成“再观察一期”。</p><p>评审治理还要回答几个问题：<strong>谁有权签字</strong>（阶段门由能调度预算与资源的人主持，技术评审由独立技术负责人主持）；<strong>材料何时冻结</strong>（至少会前 48 小时）；<strong>多久开一次</strong>（由设计成熟度与不可逆节点触发）；<strong>如何度量有效性</strong>（只看每 10 人时发现的 P1 数、逃逸问题数、按期关闭率、复审通过率）。不要用开会次数或纪要页数衡量评审，那只会激励做文档而不是找问题。</p><div class="callout tip"><div class="callout-title">评审会前必须回答的三个问题</div><p>第一，本门有哪些红线项，哪一项还没关闭、谁能在什么时候用哪种证据关闭？第二，如果今天放行而三个月后出事，最坏损失是多少；如果推迟两周做验证，损失减少多少？第三，过去一次同类评审中“应该发现却没发现”的问题，这次靠什么机制避免？三个问题答不出，会议就还停留在汇报层面，不应当签署放行结论。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>确认生命周期阶段、技术评审与阶段门的映射已写进计划；EVT/DVT/PVT 与 SRR/PDR/CDR/TRR/PRR 的对应关系有书面说明。</li><li>确认每道门都有预先冻结的检查项、权重、红线项与通过阈值；权重来自风险，而不是材料页数或部门习惯。</li><li>确认检查项的证据等级可判定（未做/部分/已关闭），且每项能追溯到原始数据、版本与复现方法。</li><li>确认红线项一票否决；任何豁免都有 owner、关闭证据、失效日期、残余风险接受人与补偿措施，且不跨过下一道门。</li><li>确认决策记录写明 GO、CONDITIONAL GO、HOLD 或 KILL，并绑定资金释放比例、责任人与复验日期。</li><li>确认必须到场的角色（系统、热、测试、制造、合规、采购等）到场；核心角色缺席时改期，而不是会后补签字。</li><li>确认材料会前冻结、有独立主持人；并用 P1 发现数、逃逸数、按期关闭率、复审通过率与 ROI 校验评审有效性。</li><li>确认结论进入配置基线；后续变更走变更流程，旧版本资料不得在下一道门继续被引用。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜ISO/IEC/IEEE 15288:2023</strong> <em>Systems and software engineering — System life cycle processes</em>：系统生命周期过程框架，强调过程可迭代、递归与并发；具体条款以官方发布文本为准。</li><li><strong>B｜INCOSE <em>Systems Engineering Handbook</em>（第 5 版，2023）</strong>：技术评审、基线、验证规划与阶段门的工程实践。</li><li><strong>B｜NASA <em>Systems Engineering Handbook</em>（NASA/SP-2016-6105 Rev 2）</strong>：技术评审、生命周期阶段与项目评审的实践；其评审命名与裁剪与商业项目不同。</li><li><strong>B｜NASA-HDBK-1009A（2025-03-12）<em>NASA Systems Modeling Handbook for Systems Engineering</em></strong>：生命周期过程与模型化系统工程的衔接。</li><li><strong>C｜Cooper, R.G., “Perspective: The Stage-Gate Idea-to-Launch Process—Update, What&#39;s New, and NexGen Systems”, <em>Journal of Product Innovation Management</em>, 2008</strong>：阶段门作为投资决策点的起源与 Go/Kill 框架。</li><li><strong>D｜本文构造的工业网关案例、91.7% 完成率、45 ℃/108 ℃、36 万元 NRE、9 周延期，以及 Demo 中的权重、评审成本、修复成本与失效率</strong>：均为教学算例，不对应任何真实客户、产品或认证结论；真实项目应将成本、概率与样本替换为自有数据。</li></ul><p><strong>边界</strong>：截至 2026-12，本文引用的标准与手册以各自官方最新版本为准。阶段门的命名、数量、审批层级与证据形式高度依赖行业与客户合同，本文规则不能替代行业认证、合同条款或公司治理制度。Demo 中的“期望损失”与“ROI”是简化的一阶模型，未计货币时间价值、组合风险与声誉损失，不能精确预测单个项目；它适合在 Go/HOLD 讨论时把假设摆上桌面。红线项的实际关闭标准应由对应领域的责任人与合规要求确定。</p>`,38)])])}const g=e(i,[["render",r]]);export{p as __pageData,g as default};
