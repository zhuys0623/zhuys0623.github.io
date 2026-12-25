import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"芯片项目阶段门评审：从规格到量产 Go/No-Go","description":"把阶段门评审从进度汇报会拉回放行裁决：用证据成熟度与新鲜度评分、一票否决与条件放行单、错判代价盈亏平衡和可追溯的评审记录，决定芯片项目继续、限范围放行还是停线补证，并给出可复算的 Python 评分实例与失效反例。","frontmatter":{"title":"芯片项目阶段门评审：从规格到量产 Go/No-Go","description":"把阶段门评审从进度汇报会拉回放行裁决：用证据成熟度与新鲜度评分、一票否决与条件放行单、错判代价盈亏平衡和可追溯的评审记录，决定芯片项目继续、限范围放行还是停线补证，并给出可复算的 Python 评分实例与失效反例。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/00-overview/06-stage-gate-review.md","filePath":"gaugegas/00-overview/06-stage-gate-review.md","lastUpdated":1798114082000}'),r={name:"gaugegas/00-overview/06-stage-gate-review.md"};function d(i,t,u,l,s,q){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">GaugeGas · 00 总览与导航 · 阶段门评审</div><h1>芯片项目阶段门评审：从规格到量产 Go/No-Go</h1><p class="doc-lead"> 阶段门评审最常见的失败，不是没人提反对意见，而是把评审开成了进度汇报：资料齐了、PPT 很漂亮、排期很紧，于是“先过了再说”。可阶段门真正要裁决的只有三件事——现有证据是否足以支撑下一段不可逆投入，剩余风险由谁在什么期限内补什么证据来关闭，以及错误放行与延期一个月相比哪个代价更大。本页不重复阶段作业清单，而是把 Go/No-Go 做成一套可打分、可复核、可留痕的裁决方法，并给出可运行的评分实例和条件放行单模板。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-OV-06</span><span class="chip">维度：项目治理 · 阶段门与放行决策</span><span class="chip">对象：芯片项目 / 规格、流片、硅后、量产评审</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 关于“芯片从立项到量产要经过哪些阶段、每道门交哪些材料”，本模块的<a href="/gaugegas/00-overview/03-full-flow.html">全流程总图与阶段门</a>和<a href="/gaugegas/00-overview/05-stage-playbook.html">阶段作业手册</a>已经给出了作业地图。但很多团队照着清单把材料交齐了，门还是“过”得心里没底：某项可靠性数据是三周前旧版图跑出来的，良率只来自一个工程批，客户要的低温精度还没测，算法同事口头说“问题不大”。这些信息在汇报里都被压缩成一句“基本完成”，评审人没有可操作的标尺，只能凭感觉拍板。 </p><p> 本页面向项目负责人、技术评审人、质量工程师和要签字放行的部门主管。读完后你应当能设计一页评审记分卡、区分 Go、条件放行与 No-Go、写出带责任人和期限的条件放行单，并能用历史返工数据校准“延期 versus 错误放行”的取舍。所有评分权重、项目案例与成本数字都是构造示例，目的是展示方法，不是行业基准。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 阶段门是<strong>证据与承诺的匹配测试</strong>，不是对团队努力的评分。没有一票否决的红线，任何加权总分都可能被“进度紧”压过去；没有期限和关闭证据的条件放行，等于悄悄把 No-Go 改成了 Go；没有把证据日期与版本写进记录，评审只能证明“当时有人同意”，不能证明“当时的依据支持这个决定”。 </p></div><h2 id="阶段门要裁决的三件事-而不是汇报进度" tabindex="-1">阶段门要裁决的三件事，而不是汇报进度 <a class="header-anchor" href="#阶段门要裁决的三件事-而不是汇报进度" aria-label="Permalink to &quot;阶段门要裁决的三件事，而不是汇报进度&quot;">​</a></h2><p> 第一件事是<strong>证据强度</strong>：我们声称“已完成”的每一项，究竟是有一个计划、有一份初步数据、有可复现的实验，还是在目标工况下闭环并且可追溯？成熟度不同，放行所能承担的承诺就不同。第二件事是<strong>剩余风险的所有权</strong>：还有哪些没关闭的问题，它们最坏会造成什么，由谁在什么日期前用什么证据关闭，逾期怎么办。第三件事是<strong>经济取舍</strong>：多等两周所损失的现金流与机会成本，是否低于此刻放行的期望损失。三件事里只要有一件没答案，评审就还没结束，只是时间到了。 </p><p> 现实中还有第四个隐形变量：组织压力。阶段门越晚，沉没成本越大，“都已经投了这么多”的声音越响；越靠近客户承诺，延期看起来越像个人失职。行为决策研究早就指出，人在面临损失时容易冒险，且倾向把已经投入的成本当作继续投入的理由。对抗它的办法不是喊“客观”，而是把判据在会前写死、把证据日期写清、把条件放行单写实，让会场只做核对，不做重新发明。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 四类阶段门的裁决对象与不可逆动作（来源等级 D；具体阶段划分按公司流程调整）</caption><thead><tr><th>阶段门</th><th>要裁决的核心问题</th><th>放行后的不可逆动作</th><th>最容易被总分掩盖的项</th></tr></thead><tbody><tr><td>规格冻结门</td><td>指标是否可测、预算是否闭合、测试与封装方案是否可行</td><td>冻结需求，架构与预算锁定，变更走变更控制</td><td>可测性：规格里无法在 CP/FT 或系统台架验证的条款</td></tr><tr><td>设计冻结 / 流片评审</td><td>签核、后仿、DRC/LVS、ESD/LUP、DFT 是否闭环</td><td>提交 GDS/OASIS 与光罩订单，流片费用开始发生</td><td>Waiver 是否到期、签核报告是否对应当前版图</td></tr><tr><td>硅后验证门</td><td>首硅是否达规格、Errata 是否有绕过、是否需改版</td><td>进入认证、小批量或改版投片</td><td>“实测通过”是否覆盖温度、电压、批次与系统工况</td></tr><tr><td>量产放行门</td><td>可靠性、良率、测试成本、供应、文档与客户导入是否齐备</td><td>批量投料、出货、对客户承诺交付</td><td>可靠性证据的批次代表性与证据新鲜度</td></tr></tbody></table></div><h2 id="证据成熟度与新鲜度-把-做完了-变成可比较的量" tabindex="-1">证据成熟度与新鲜度：把“做完了”变成可比较的量 <a class="header-anchor" href="#证据成熟度与新鲜度-把-做完了-变成可比较的量" aria-label="Permalink to &quot;证据成熟度与新鲜度：把“做完了”变成可比较的量&quot;">​</a></h2><p> 评审吵架往往源于同一个词的不同含义：“可靠性做完了”可以指“试验计划已批准”，也可以指“三批高温寿命零失效、报告已签核”，两者对放行的支持力度天差地别。把成熟度写成 0 到 4 级，能让会场迅速对齐。0 级是没有证据或只有口头承诺；1 级是计划、方法或仿真已就绪但无实测；2 级是有初步数据，例如单批、单温或工程样品的粗略结果；3 级是在目标工况下可复现，有完整数据与报告并通过同行评审；4 级是覆盖多批次、边界条件并留下可追溯的记录，可以直接支撑该门的承诺。达到 4 级才允许作为量产放行的主证据。 </p><p> 成熟度之外还要乘一个<strong>新鲜度</strong>系数。芯片项目的版图、测试程序、封装、算法与工况都在变，一份三个月前的数据很可能对应的是旧版设计。Demo 采用的分段是：60 天以内记 1.00，61 至 120 天记 0.85，121 至 240 天记 0.60，超过 240 天记 0.40。分段阈值不是自然常数，项目可以按迭代节奏调整，但必须写进评审规则并在会前公示，不能等看到分数再改公式。 </p><p> 这里有一个反直觉但重要的细节：<strong>新鲜度衰减不等于证据作废</strong>。一份 120 天前的 DRC 报告可能仍然完全有效，只要版图此后没有改动；反过来，一份昨天的报告也可能因为设计未冻结而毫无意义。因此 Demo 只是把“时间”当作变更风险的代理指标，真正稳妥的做法是在证据包里同时登记<strong>对应的设计版本、测试程序版本与变更单号</strong>。当版本号与当前基线不一致时，无论日期多新，都应当降级处理。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 证据成熟度分级与可支持的结论（来源等级 D；团队应在项目启动时定稿并写入评审规则）</caption><thead><tr><th>成熟度</th><th>证据形态</th><th>可支持的结论</th><th>典型反例</th></tr></thead><tbody><tr><td>0</td><td>无证据、口头承诺或只有责任人</td><td>只能列为待办，不能作为放行依据</td><td>“算法同事说没问题”</td></tr><tr><td>1</td><td>计划、方法、仿真或检查表已评审</td><td>说明知道怎么做，不能说明结果达标</td><td>仿真 TT 角通过，被写成“精度达标”</td></tr><tr><td>2</td><td>单批、单温、工程样品的初步数据</td><td>可支持“继续投入”，不支持量产放行</td><td>3 颗样品 25 ℃ 数据被当成全温证据</td></tr><tr><td>3</td><td>目标工况、可复现、有报告并经过评审</td><td>可支持阶段结论，仍要标注样本量与边界</td><td>只做 25 ℃，却在结论里覆盖 −40~85 ℃</td></tr><tr><td>4</td><td>多批次、边界条件、可追溯到版本与原始数据</td><td>可作为量产放行的主证据</td><td>报告只写“通过”，无原始数据与版本号</td></tr></tbody></table></div><h2 id="一票否决、短板与条件放行-规则要会前写死" tabindex="-1">一票否决、短板与条件放行：规则要会前写死 <a class="header-anchor" href="#一票否决、短板与条件放行-规则要会前写死" aria-label="Permalink to &quot;一票否决、短板与条件放行：规则要会前写死&quot;">​</a></h2><p> 加权总分适合比较“整体准备度”，却不适合守住红线。一颗芯片的 ESD 签核缺失、可靠性试验未完成、关键规格未验证，这些不是“扣几分”的问题，而是一票否决项。Demo 把每个分项标成三档：none 表示无红旗；watch 表示有风险但可通过条件关闭；block 表示不可放行。只要出现 block，总分再高也是 No-Go。 </p><p> 没有 block 时，规则分三档：有效分达到 80，并且没有任何分项的有效得分率低于 75%，判 Go；有效分在 65 以上但存在短板或 watch，判条件放行；低于 65 判 No-Go。条件放行不是“打折通过”，必须同时写清四件事：<strong>范围</strong>（只放行哪一批、哪个客户、哪组工况）、<strong>关闭条件</strong>（补哪份证据、达到什么数值）、<strong>责任人</strong>（一个具体的人，不是部门）、<strong>期限与逾期后果</strong>（到期未关闭自动升级为 No-Go 或停线）。四项缺一项，条件放行单就不该签字。 </p><p> 另一个常见误区是把“风险接受”与“条件放行”混为一谈。风险接受是明知某问题不修、评估影响可承受并签字承担；条件放行是问题必须在约定期限内关闭，只是先让有限范围的工作继续。前者要写“接受什么风险、依据是什么、谁承担”，后者要写“拿什么证据来关、何时关”。两者都需要记录，但不能互相替代。 </p><h2 id="可复算实例-三个项目的放行评分" tabindex="-1">可复算实例：三个项目的放行评分 <a class="header-anchor" href="#可复算实例-三个项目的放行评分" aria-label="Permalink to &quot;可复算实例：三个项目的放行评分&quot;">​</a></h2><p> 下面这段 Python 只依赖标准库，把上面的规则实现成一张记分卡：每个分项有成熟度、证据年龄与红旗等级，计算原始分、新鲜度折扣后的有效分，并自动给出决定与条件放行清单。三个项目的数据都是构造的：A 是新平台首颗的量产门，设计签核完成但可靠性只做到单批、关键寿命试验未完成；B 是迭代颗的小批量门，可靠性已闭环，但良率数据是 120 天前的、供应产能成熟度只有 2；C 是成熟平台的量产门，各项均为近期可复现证据。 </p><pre><code># 判定规则（伪代码；完整可运行实现见下方 gate_score.py）
for each criterion (weight, maturity 0~4, age, flag):
    eff = weight * maturity / 4.0 * freshness(age)
    if flag == &quot;block&quot;: redline = True
    elif flag == &quot;watch&quot; or maturity / 4.0 * freshness(age) &lt; 0.75:
        conditions.append((name, maturity, age))
if redline: decision = &quot;NO-GO&quot;
elif eff_total &gt;= 80 and not conditions: decision = &quot;GO&quot;
elif eff_total &gt;= 65: decision = &quot;CONDITIONAL GO&quot;
else: decision = &quot;NO-GO&quot;</code></pre><p> 完整脚本把三个项目写入 <code>PROGRAMS</code> 字典并打印四张表。保存为 <code>gate_score.py</code> 后执行 <code>python gate_score.py</code>，应得到下面的输出；由于没有随机数和外部依赖，任何机器上的结果都一致。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;阶段门放行评分 Demo：证据成熟度 × 证据新鲜度，配合一票否决与错判代价。
所有项目数据均为构造示例，不代表任何真实项目。&quot;&quot;&quot;
import math

CRITERIA = [
    (&quot;规格与需求闭合&quot;, 15), (&quot;设计签核与后仿&quot;, 20), (&quot;测试程序与限值&quot;, 15),
    (&quot;良率与测试成本&quot;, 15), (&quot;可靠性认证&quot;, 15), (&quot;算法精度与系统验证&quot;, 10),
    (&quot;交付文档与追溯&quot;, 5), (&quot;供应与产能&quot;, 5),
]

# 每个分项：(成熟度 0~4, 证据距今天数, 红旗等级 none/watch/block)
PROGRAMS = {
    &quot;A 新平台首颗（量产门）&quot;: {
        &quot;规格与需求闭合&quot;: (4, 20, &quot;none&quot;), &quot;设计签核与后仿&quot;: (4, 25, &quot;none&quot;),
        &quot;测试程序与限值&quot;: (3, 40, &quot;none&quot;), &quot;良率与测试成本&quot;: (2, 15, &quot;watch&quot;),
        &quot;可靠性认证&quot;: (2, 18, &quot;block&quot;), &quot;算法精度与系统验证&quot;: (2, 12, &quot;watch&quot;),
        &quot;交付文档与追溯&quot;: (3, 30, &quot;none&quot;), &quot;供应与产能&quot;: (3, 20, &quot;none&quot;),
    },
    &quot;B 迭代颗（小批量门）&quot;: {
        &quot;规格与需求闭合&quot;: (4, 20, &quot;none&quot;), &quot;设计签核与后仿&quot;: (4, 25, &quot;none&quot;),
        &quot;测试程序与限值&quot;: (3, 45, &quot;none&quot;), &quot;良率与测试成本&quot;: (3, 120, &quot;watch&quot;),
        &quot;可靠性认证&quot;: (4, 20, &quot;none&quot;), &quot;算法精度与系统验证&quot;: (3, 50, &quot;watch&quot;),
        &quot;交付文档与追溯&quot;: (4, 10, &quot;none&quot;), &quot;供应与产能&quot;: (2, 20, &quot;watch&quot;),
    },
    &quot;C 成熟平台（量产门）&quot;: {
        &quot;规格与需求闭合&quot;: (4, 15, &quot;none&quot;), &quot;设计签核与后仿&quot;: (4, 20, &quot;none&quot;),
        &quot;测试程序与限值&quot;: (4, 25, &quot;none&quot;), &quot;良率与测试成本&quot;: (3, 45, &quot;none&quot;),
        &quot;可靠性认证&quot;: (4, 10, &quot;none&quot;), &quot;算法精度与系统验证&quot;: (4, 20, &quot;none&quot;),
        &quot;交付文档与追溯&quot;: (4, 10, &quot;none&quot;), &quot;供应与产能&quot;: (3, 30, &quot;none&quot;),
    },
}


def freshness(age):
    if age &lt;= 60:
        return 1.00
    if age &lt;= 120:
        return 0.85
    if age &lt;= 240:
        return 0.60
    return 0.40


def evaluate(prog):
    eff_total, raw_total, rows, flags, conditions = 0.0, 0.0, [], [], []
    for name, weight in CRITERIA:
        maturity, age, flag = prog[name]
        f = freshness(age)
        raw = weight * maturity / 4.0
        eff = raw * f
        raw_total += raw
        eff_total += eff
        ratio = maturity / 4.0 * f
        rows.append((name, weight, maturity, age, f, raw, eff, flag))
        if flag == &quot;block&quot;:
            flags.append(f&quot;BLOCK:{name}&quot;)
        elif flag == &quot;watch&quot; or ratio &lt; 0.75:
            conditions.append(f&quot;{name}（成熟度 {maturity}/4，证据 {age} 天前）&quot;)
    if flags:
        decision = &quot;NO-GO&quot;
    elif eff_total &gt;= 80 and not conditions:
        decision = &quot;GO&quot;
    elif eff_total &gt;= 65:
        decision = &quot;CONDITIONAL GO&quot;
    else:
        decision = &quot;NO-GO&quot;
    return raw_total, eff_total, rows, flags, conditions, decision


print(&quot;== 表 1 · 阶段门评分与决定（满分 100；构造数据） ==&quot;)
print(f&quot;{&#39;项目&#39;:&lt;24}{&#39;原始分&#39;:&gt;7}{&#39;有效分&#39;:&gt;8}{&#39;短板/红旗&#39;:&gt;10}  决定&quot;)
for label, prog in PROGRAMS.items():
    raw, eff, rows, flags, cond, dec = evaluate(prog)
    weak = sum(1 for r in rows if r[2] &lt; 3 or r[3] &gt; 120)
    print(f&quot;{label:&lt;24}{raw:&gt;7.1f}{eff:&gt;8.1f}{weak:&gt;10}  {dec}&quot;)

print(&quot;\\n== 表 2 · B 项目分项明细（有效分 = 权重 × 成熟度/4 × 新鲜度） ==&quot;)
print(f&quot;{&#39;分项&#39;:&lt;22}{&#39;权重&#39;:&gt;5}{&#39;成熟&#39;:&gt;5}{&#39;证据天数&#39;:&gt;8}{&#39;新鲜度&#39;:&gt;7}{&#39;有效分&#39;:&gt;7}{&#39;等级&#39;:&gt;7}&quot;)
for name, weight, maturity, age, f, raw, eff, flag in evaluate(PROGRAMS[&quot;B 迭代颗（小批量门）&quot;])[2]:
    print(f&quot;{name:&lt;22}{weight:&gt;5}{maturity:&gt;5}{age:&gt;8}{f:&gt;7.2f}{eff:&gt;7.2f}{flag:&gt;7}&quot;)

print(&quot;\\n== 表 3 · 条件放行单（由短板自动生成，示例） ==&quot;)
raw, eff, rows, flags, cond, dec = evaluate(PROGRAMS[&quot;B 迭代颗（小批量门）&quot;])
print(f&quot;决定：{dec}；有效分 {eff:.1f}；放行范围：仅限本批，不覆盖新高低温规格&quot;)
for i, c in enumerate(cond, 1):
    print(f&quot;  C{i}: 关闭 {c}；责任人=待指派；期限=10 个工作日；逾期自动升级为 NO-GO&quot;)

print(&quot;\\n== 表 4 · 错判代价的盈亏平衡概率（成本为示例假设，非行业报价） ==&quot;)
COST_FAIL = 2_400_000     # 示例：错误放行后隔离、重工与客户索赔的估计损失
print(f&quot;错误放行损失 C_fail = {COST_FAIL:,}（示例单位）；盈亏平衡：p* = 延期成本 / C_fail&quot;)
for weeks, delay_cost in [(1, 120_000), (2, 240_000), (4, 600_000)]:
    p_star = delay_cost / COST_FAIL
    verdict = &quot;建议先补证再放行&quot; if p_star &lt; 0.10 else &quot;可接受风险、边放边补&quot;
    print(f&quot;  延期 {weeks} 周、成本 {delay_cost:&gt;9,} → p* = {p_star*100:5.1f}%  {verdict}&quot;)
print(&quot;\\n提醒：p* 只把‘延期成本’与‘错误放行损失’放在同一把尺上；&quot;)
print(&quot;      可靠性与安全红线不能折算成金额后放行。&quot;)</code></pre><p> 运行输出如下（节选自本机实测）： </p><pre><code>== 表 1 · 阶段门评分与决定（满分 100；构造数据） ==
项目                          原始分     有效分     短板/红旗  决定
A 新平台首颗（量产门）               73.8    73.8         3  NO-GO
B 迭代颗（小批量门）                87.5    85.8         1  CONDITIONAL GO
C 成熟平台（量产门）                95.0    95.0         0  GO

== 表 2 · B 项目分项明细（有效分 = 权重 × 成熟度/4 × 新鲜度） ==
分项                       权重   成熟    证据天数    新鲜度    有效分     等级
规格与需求闭合                  15    4      20   1.00  15.00   none
设计签核与后仿                  20    4      25   1.00  20.00   none
测试程序与限值                  15    3      45   1.00  11.25   none
良率与测试成本                  15    3     120   0.85   9.56  watch
可靠性认证                    15    4      20   1.00  15.00   none
算法精度与系统验证                10    3      50   1.00   7.50  watch
交付文档与追溯                   5    4      10   1.00   5.00   none
供应与产能                     5    2      20   1.00   2.50  watch

== 表 3 · 条件放行单（由短板自动生成，示例） ==
决定：CONDITIONAL GO；有效分 85.8；放行范围：仅限本批，不覆盖新高低温规格
  C1: 关闭 良率与测试成本（成熟度 3/4，证据 120 天前）；责任人=待指派；期限=10 个工作日；逾期自动升级为 NO-GO
  C2: 关闭 算法精度与系统验证（成熟度 3/4，证据 50 天前）；责任人=待指派；期限=10 个工作日；逾期自动升级为 NO-GO
  C3: 关闭 供应与产能（成熟度 2/4，证据 20 天前）；责任人=待指派；期限=10 个工作日；逾期自动升级为 NO-GO

== 表 4 · 错判代价的盈亏平衡概率（成本为示例假设，非行业报价） ==
错误放行损失 C_fail = 2,400,000（示例单位）；盈亏平衡：p* = 延期成本 / C_fail
  延期 1 周、成本   120,000 → p* =   5.0%  建议先补证再放行
  延期 2 周、成本   240,000 → p* =  10.0%  可接受风险、边放边补
  延期 4 周、成本   600,000 → p* =  25.0%  可接受风险、边放边补

提醒：p* 只把‘延期成本’与‘错误放行损失’放在同一把尺上；
      可靠性与安全红线不能折算成金额后放行。</code></pre><p> 逐段读结果。表 1 里 A 项目的原始分 73.8 并不算低，但可靠性认证是 block，直接 No-Go；它的原始分与有效分相同，是因为各分项证据都很新，说明“新鲜”并不能救回缺失的关键试验。B 项目原始分 87.5，看上去可以放行，但良率证据 120 天前（新鲜度 0.85）、供应与产能成熟度只有 2/4，有效分降到 85.8，并且触发了条件放行——这正是“总分很高但仍有短板”的典型情形。C 项目原始分与有效分均为 95.0，无短板、无红旗，判 Go。 </p><p> 表 2 是 B 项目的分项明细。良率的有效分 9.56 来自 15 × 0.75 × 0.85；算法精度与系统验证的成熟度 3、证据 50 天前，有效得分率 0.75，刚好不低于 0.75 的底线；供应与产能只有 2/4，有效分 2.50，因此被列入关单。这里能看出评分的一个用途：它把“到底差在哪”变成可讨论的几行，而不是“感觉还差点意思”。表 3 自动生成的条件放行单给出范围限定“仅限本批，不覆盖新高低温规格”与逾期升级规则，实际使用时要替换为真实的责任人和期限。 </p><p> 需要强调，评分只是<strong>结构化讨论的工具</strong>，不能替代红线清单。权重和阈值要在项目启动时写入评审规则，并由质量与项目负责人共同批准；任何临时改权重的行为都应视为评审异常并记录理由。如果评审人认为某个分项本应是一票否决，正确做法是修改红旗定义，而不是在分数上多扣几分。 </p><h2 id="错判代价-什么时候-再等一周-更便宜" tabindex="-1">错判代价：什么时候“再等一周”更便宜 <a class="header-anchor" href="#错判代价-什么时候-再等一周-更便宜" aria-label="Permalink to &quot;错判代价：什么时候“再等一周”更便宜&quot;">​</a></h2><p> 有了证据评分，还要回答经济问题：差一项证据就放行，值不值得冒这个险？一个足够简单、也足够有启发性的模型是盈亏平衡概率：记延期一周的成本为 <code>C_delay</code>，错误放行一旦发生造成的期望损失为 <code>C_fail</code>，则当放行失败的主观概率 <code>p</code> 高于 <code>C_delay / C_fail</code> 时，先补证再放行在经济上更划算。Demo 取 <code>C_fail = 2,400,000</code>（示例单位，可理解为隔离、重工、客户索赔与信誉损失的量级估计），分别计算延期一周、两周、四周的盈亏平衡点。 </p><pre><code>p* = C_delay / C_fail
延期 1 周、成本 120,000  → p* = 5.0%
延期 2 周、成本 240,000  → p* = 10.0%
延期 4 周、成本 600,000  → p* = 25.0%

含义：若你认为当前放行后出问题的概率高于 5%，
      等一周补齐证据的期望成本更低。
      但安全、法规与客户强制红线不参与这个折算。</code></pre><p> 表 4 的输出给出三个门槛：5%、10%、25%。如果团队评估 B 项目当前放行的失败概率大约一成以上，那么花一周关闭良率与供应两项的条件，比立即放行更合算；反过来，如果失败概率确实低于 5%，且风险可接受、有兜底方案，那么为了追求“全绿”多等四周未必明智。这个模型的价值不在于算出精确金额，而在于逼团队把“我觉得风险不大”翻译成一个可讨论的概率区间，并和历史数据对齐——过去 20 次类似放行里有几次返工？返工平均花了多少？没有历史数据时，宁可给概率区间取保守上界。 </p><p> 必须写清边界：这个式子只比较可货币化的延期与返工成本，<strong>不适用于安全、法规、人身伤害与客户强制红线</strong>。可靠性失效、ESD 防护缺失、车规认证未完成这类问题不能靠“赔得起”来放行；它们要么是 block，要么需要在合规框架内由有权限的人书面接受并设定停止条件。把红线折成钱再和延期费比较，是阶段门评审里最危险的一种“理性”。 </p><h2 id="条件放行单、证据包与评审记录长什么样" tabindex="-1">条件放行单、证据包与评审记录长什么样 <a class="header-anchor" href="#条件放行单、证据包与评审记录长什么样" aria-label="Permalink to &quot;条件放行单、证据包与评审记录长什么样&quot;">​</a></h2><p> 评审的产出不是“通过”两个字，而是三份可追溯的记录：一份带有结论与限定范围的<strong>评审纪要</strong>，一份逐条列明关闭证据的<strong>条件放行单</strong>，以及一份冻结版本的<strong>证据包清单</strong>。纪要要在会后 24 小时内发出，写明每个结论、反对意见、弃权与保留意见；条件放行单要能直接导入项目管理工具；证据包则按统一目录存放，文件名带版本与日期，评审后不再修改，只能追加新版本。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 条件放行单字段模板（示例；所有带“待”字样的内容必须在签字前填实）</caption><thead><tr><th>字段</th><th>填写要求</th><th>反例</th></tr></thead><tbody><tr><td>放行范围</td><td>批次/客户/工况/时间窗口，越具体越好</td><td>“先小批量出货”</td></tr><tr><td>条件编号与描述</td><td>可验证的关闭标准，含数值与测试条件</td><td>“补充可靠性数据”</td></tr><tr><td>关闭证据</td><td>报告名称、版本、覆盖批次与工况、签核人</td><td>“到时发个邮件”</td></tr><tr><td>责任人 / 备份</td><td>具体姓名与替补，不写部门</td><td>“质量部负责”</td></tr><tr><td>期限</td><td>具体日期；到期未关闭的自动动作</td><td>“尽快”</td></tr><tr><td>逾期处置</td><td>自动升级为 No-Go / 停线 / 冻结出货</td><td>“再开会讨论”</td></tr><tr><td>批准与接受</td><td>提议人、技术评审人、质量、业务负责人签字</td><td>只留会议口头同意</td></tr></tbody></table></div><p> 证据包建议按“门禁—分项—证据”的三级目录组织，每份证据至少包含五个要素：对应设计或测试程序版本、执行日期与地点、样本量与工况、原始数据位置、结论与签核人。一个便于脚本检查的目录示意如下。 </p><pre><code>review/
  GATE3_2027-01-20_量产放行/
    00_minutes.md                 # 结论、限定范围、反对意见、签字
    01_conditions.md              # 条件放行单（含期限与逾期动作）
    02_evidence_manifest.sha256   # 证据包哈希清单，评审后冻结
    10_规格与验证/  spec_v1.2.pdf  validation_matrix_r3.xlsx
    20_可靠性/      htol_report_r2.pdf  htsl_report_r1.pdf  fa_log_r1.md
    30_测试与良率/  ft_program_r5.txt  yield_3lots_2027-01-10.csv
    40_系统与算法/  soc_report_r4.pdf  field_returns_2026Q4.csv
    50_供应与变更/  pcn_ledger_2027-01-18.xlsx  capacity_letter.pdf
    90_waivers/     open_waivers_2027-01-18.md</code></pre><p> 如果条件放行单跨了多个门（例如先允许小批量，量产门再查），要用同一个条件编号追踪到底，并在每次评审时逐条核对“已关闭 / 部分关闭 / 逾期”。经验上，条件放行单超过五条或平均关闭周期超过两周，通常说明上一道门本就不该放行，或者项目范围已经失控；此时应当回到 No-Go 讨论，而不是继续堆条件。 </p><h2 id="失效反例-一次-全绿-的量产评审-三个月后低温批量失效" tabindex="-1">失效反例：一次“全绿”的量产评审，三个月后低温批量失效 <a class="header-anchor" href="#失效反例-一次-全绿-的量产评审-三个月后低温批量失效" aria-label="Permalink to &quot;失效反例：一次“全绿”的量产评审，三个月后低温批量失效&quot;">​</a></h2><p><strong>现象：</strong>某项目量产评审记分卡 91 分，全部红旗为 none，两个月后小批量出货，第三个月客户在 −10 ℃ 户外工况集中出现 SOC 跳变投诉，批次性返修比例明显偏高。<strong>根因：</strong>回看证据包发现三处“有效分”失真。第一，可靠性报告是 7 个月前旧版图的结果，期间芯片改过一次电源上电时序，报告未重跑，新鲜度却被填成了“本季度已确认”；第二，低温精度数据只覆盖 0 ℃，评审时被写在“全温验证”分项下；第三，条件放行单中“补 −20 ℃ 数据”只有责任部门没有期限，到期无人跟踪。算法分项的 4 级证据来自旧版固件的仿真，与出货固件版本不一致。<strong>验证：</strong>把每个证据文件与对应版图/固件/测试程序版本逐一比对，复现“同一证据被多次复用、日期晚于内容”的台账错误；对返修件重跑低温工况，确认失效与旧版时序下的上电行为吻合。<strong>对策：</strong>证据包清单强制记录对应版本；证据复用必须重新签核；条件放行单由质量部门每周自动催办并逾期升级；把“版本不一致”定义为 block，而不是 watch。 </p><div class="callout warn"><div class="callout-title">四种假放行，评审人应直接叫停</div><ul><li><strong>用高总分盖过红线。</strong>“总分 88，所以可靠性未完成也可以过”——有 block 时总分不参与决策。</li><li><strong>用计划代替结果。</strong>“试验下个月就做完了”属于成熟度 1，只能支持继续投入，不能支持放行。</li><li><strong>用旧证据代表新版本。</strong>版图、固件、测试程序或工艺变了，旧报告要重新评估或降级，不能换个日期继续用。</li><li><strong>用口头条件代替关单。</strong>没有责任人、期限、关闭证据和逾期后果的条件，等于没有条件。</li></ul></div><h2 id="评审人与项目负责人的检查清单" tabindex="-1">评审人与项目负责人的检查清单 <a class="header-anchor" href="#评审人与项目负责人的检查清单" aria-label="Permalink to &quot;评审人与项目负责人的检查清单&quot;">​</a></h2><ol class="steps"><li><b>会前发规则与材料。</b>至少提前三个工作日发出评审规则（权重、红线、阈值）、证据包索引和记分卡初稿；会上不改规则，只认证据。</li><li><b>逐项核对版本与日期。</b>每份证据都要能回答“对应哪个版图/固件/测试程序、哪一批、哪一天”；对不上当前基线的，先降级再讨论。</li><li><b>先审红线，再看总分。</b>逐条过 block 清单，确认没有“已经发生但没人愿意写上去”的红旗；再看有效分与短板。</li><li><b>把条件写成可验收的证据。</b>每条条件都要有数值判据、报告名称、责任人、期限与逾期动作；超过五条或跨两个门时，重新考虑是否改为 No-Go。</li><li><b>做一次错判代价对照。</b>用历史返工率与延期成本校准 p*；对安全、法规与客户强制红线，明确不适用经济折算。</li><li><b>记录反对意见与保留意见。</b>纪要写清谁反对、反对理由是什么、最终依据是什么；反对者签字不等于同意，可以是“知悉并保留”。</li><li><b>评审后冻结证据包并跟踪关单。</b>24 小时内发出纪要与哈希清单；条件放行单进入周跟踪，逾期自动升级；关闭证据归档到同一目录的新版本。</li><li><b>重大变更触发重评。</b>版图、工艺、封装、固件或关键客户工况发生变化时，重新评估受影响的证据与条件，不用“小改动”口头放行。</li></ol><div class="callout tip"><div class="callout-title">给要签字的人一句话</div><p> 如果一份材料让你无法在五分钟内指出“它对应哪个版本、哪一批、哪个工况、谁签的字”，那么它还没有准备好支撑放行。把评审推迟到这些信息补齐，通常比签字后再解释要便宜得多。阶段门不是给团队打分，而是帮组织在不可逆投入之前，把“不知道”诚实地标出来。 </p></div><p> 阶段门的方法与证据评审，最终要落在具体的技术证据上：可靠性证据的组织与判定见<a href="/gaugegas/03-test/06-reliability.html">可靠性认证</a>与<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>，验证数据的归档口径见<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>，变更与 Errata 的追踪见<a href="/gaugegas/06-reference/06-errata-pcn.html">Errata、PCN 与变更管理</a>。把这三条证据链做实，阶段门上的每一个 Go 才有分量。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的评分权重、成熟度与新鲜度分段、三个项目的数据、成本数字、排期与组织案例均为教学用构造值（D 级），不代表任何真实项目、公司流程或行业基准；真实项目的阶段门判据、阈值与授权矩阵应按组织治理文件与客户合同确定。阶段门与门径管理的方法来自产品开发管理文献，证据分级、成熟度与决策记录的做法可参考质量管理与系统工程通用实践；截至 2026-12 的公开资料如下，具体以原版文献、现行标准与组织制度为准。 </p><ol><li>Cooper, R. G., “Perspective: The Stage-Gate Idea-to-Launch Process—Update, What&#39;s New, and NexGen Systems,” <em>Journal of Product Innovation Management</em>, 25(3), 213–232, 2008（门径管理流程、关口决策与资源承诺的经典论述）。（来源等级 C）</li><li>Cooper, R. G., <em>Winning at New Products: Creating Value Through Innovation</em>, 5th ed., Basic Books, 2017（产品开发关口、组合管理与上市决策的实践框架）。（来源等级 C）</li><li>Kahneman, D., <em>Thinking, Fast and Slow</em>, Farrar, Straus and Giroux, 2011（损失厌恶、沉没成本与规划谬误的行为决策研究综述）。（来源等级 C）</li><li>NASA, <em>NASA Systems Engineering Handbook</em>, NASA/SP-2016-6105 Rev 2, 2016（技术评审、决策分析与证据成熟度的系统工程实践；版本以 NASA 官方发布为准）。（来源等级 B）</li><li>ISO/IEC/IEEE 15288:2023, <em>Systems and software engineering — System life cycle processes</em>（系统生命周期过程与评审活动；具体条款以现行标准原文为准）。（来源等级 A；国际标准）</li><li>ISO 9001:2015, <em>Quality management systems — Requirements</em>（变更控制、成文信息与放行管理的通用要求；条款以现行标准原文为准）。（来源等级 A；国际标准）</li><li>本库 <a href="/gaugegas/00-overview/03-full-flow.html">全流程总图与阶段门</a>、<a href="/gaugegas/00-overview/05-stage-playbook.html">阶段作业手册</a>、<a href="/gaugegas/00-overview/04-roles.html">角色·工具·交付物矩阵</a> 与 <a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,48)])])}const p=o(r,[["render",d]]);export{g as __pageData,p as default};
