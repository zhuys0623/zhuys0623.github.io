import{_ as a,o as e,c as n,a6 as o}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"RMA 与现场失效闭环：退货率置信区间、批次遏制与设计反馈","description":"把 RMA 从售后登记做成验证闭环：区分 NTF、误用与真实器件失效，计算退货率的精确置信上界、零失效接受数与周度聚集，给出批次遏制、样本回流与设计反馈的触发器和 8D 闭环；附可运行 Python Demo 与判据表。","frontmatter":{"title":"RMA 与现场失效闭环：退货率置信区间、批次遏制与设计反馈","description":"把 RMA 从售后登记做成验证闭环：区分 NTF、误用与真实器件失效，计算退货率的精确置信上界、零失效接受数与周度聚集，给出批次遏制、样本回流与设计反馈的触发器和 8D 闭环；附可运行 Python Demo 与判据表。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/04-validation/09-rma-field-feedback.md","filePath":"gaugegas/04-validation/09-rma-field-feedback.md","lastUpdated":1798321525000}'),d={name:"gaugegas/04-validation/09-rma-field-feedback.md"};function i(r,t,l,s,p,c){return e(),n("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">GaugeGas · 04 验证与确认 · RMA 与现场失效闭环</div><h1>RMA 与现场失效闭环：退货率置信区间、批次遏制与设计反馈</h1><p class="doc-lead"> 首硅验证通过、AEC-Q100 报告齐全，不代表芯片在客户手里不会出问题。现场退货覆盖真实用户、电池包与工况，但噪声大：2 台与 6 台退货可能只是抽样波动，集中在某几周却可能是批次共因。本页把 RMA 变成验证闭环：先分诊，再算置信上界与聚集，最后落到遏制、复现与设计反馈。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-VAL-09</span><span class="chip">维度：验证与确认 · 现场数据、RMA 与批次遏制</span><span class="chip">对象：售后 RMA / 质量与验证 / 量产放行</span><span class="chip">主题：退货率、置信区间、聚集检验与 8D 闭环</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 在<a href="/gaugegas/04-validation/05-failure-analysis.html">失效分析与 Debug</a>中，我们关注拿到坏样品后怎么查；在<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>中，关注怎么把实验写成可签核证据。本篇补上第三块：当坏样品来自现场、只有一小部分出问题，怎么判断是不是批次问题、要不要遏制、怎样反馈回设计。RMA 的分母是整个发货量，分子却混着客户误用、装配、配置与真实器件失效；混在一起算一个退货率，既不能证明可靠，也不能证明安全。 </p><p> 本页面向质量、验证、AE 与产品经理。Demo 中两批各 20,000 台与周度分布为构造算例，不代表真实产品；目标 DPPM、置信度与遏制阈值须按产品规格、合同与质量体系确定。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 单批 20,000 台出现 2 台器件相关退货，点估计 100 DPPM，95% 精确区间 12 到 361 DPPM；另一批 6 台为 300 DPPM，区间 110 到 653 DPPM，Fisher 精确检验 p = 0.289，<strong>不能凭点估计断言 B 批更差</strong>。要把真实不合格率上界压到 500 DPPM，零退货至少需 4,605 台（90% 置信）或 5,990 台（95% 置信）。反过来，8 次退货有 4 次集中在同一周，均匀假设下概率仅约 0.35%，这比“总率 200 DPPM 还行”更值得立即行动。 </p></div><h2 id="现场数据是硅后验证的最后一环" tabindex="-1">现场数据是硅后验证的最后一环 <a class="header-anchor" href="#现场数据是硅后验证的最后一环" aria-label="Permalink to &quot;现场数据是硅后验证的最后一环&quot;">​</a></h2><p> 实验室控制变量，能回答“给定条件下准不准”；AEC 与可靠性试验回答“规定应力与样本量下有没有失效”。现场回答的是：成千上万种主机、电池包、充电器与使用习惯组合里，失效率多少、是否集中在某日期码、批次或平台？30 颗样品与 20,000 台不是一个量级；把 RMA 当成售后的事，等于放弃唯一能估计真实 DPPM、发现批次共因的机会。 </p><p> 现场数据有三个麻烦：<strong>分子不纯</strong>，退货里可能没有器件问题；<strong>分母不完整</strong>，发货量、激活量、退货窗口不同则比例不可比；<strong>观测有截断</strong>，晚发货批次经历时间短，累计退货率天然偏低。因此第一步不是算比例，而是定清定义、窗口与分类。 </p><div class="table-wrap"><table class="data"><caption>表 1 · RMA 退货的六类分诊与验证动作（来源等级 C/D；分类与流程按公司质量体系调整）</caption><thead><tr><th>类别</th><th>典型证据</th><th>计入器件 DPPM</th><th>下一步</th></tr></thead><tbody><tr><td>NTF / 未复现</td><td>常温正常；客户现场为低温、脉冲或特定主机</td><td>暂不计，单独跟踪</td><td>索取现场日志；按客户工况复现；累计趋势</td></tr><tr><td>客户误用 / 装配</td><td>反接、过压、进水、连接器损坏、非原装充电器</td><td>否</td><td>记为应用问题；反馈 AE 与应用笔记</td></tr><tr><td>固件 / 配置</td><td>ChemID、容量、阈值或校准未按规格写入</td><td>否（单列）</td><td>核对配置快照与烧录记录；修工装或固件</td></tr><tr><td>板级 / 系统设计</td><td>采样点接错、地弹、去耦不足、NTC 位置不当</td><td>否（单列）</td><td>复现并给布局整改建议；复测整改板</td></tr><tr><td>器件随机失效</td><td>电参数超规格或有明确物理失效点</td><td>是</td><td>8D 与批次追溯；计算置信区间与聚集</td></tr><tr><td>批次共因 / 设计边际</td><td>同日码或同工况集中出现；边界参数漂移</td><td>是（批次类）</td><td>立即遏制；扩大抽样；评估改版或规格修订</td></tr></tbody></table></div><h2 id="先分诊-ntf、误用与真实器件失效" tabindex="-1">先分诊：NTF、误用与真实器件失效 <a class="header-anchor" href="#先分诊-ntf、误用与真实器件失效" aria-label="Permalink to &quot;先分诊：NTF、误用与真实器件失效&quot;">​</a></h2><p> 分诊要有时间表与证据标准。收样时保留原始状态，先无损读取通信、配置、故障标志与日志，再决定是否上电、充放电或拆解；最怕一上来“恢复出厂”，把现场留下的 OCV、Qmax、Ra 表与保护标志覆盖掉。NTF 不能只在常温静态测一遍，要按客户工况做温压与系统复现，也不能全算成器件缺陷，否则会在错误方向上做 8D。 </p><p> 确认器件失效时，要把<strong>失效模式</strong>（电性曲线、故障标志、物理失效点）与<strong>失效批次</strong>（日期码、晶圆批、封装批、测试程序版本）分开记录。两者交叉才能区分随机缺陷与共因：同批号短时间出现多例相同模式，即使总率低于目标也要按批次事件处理；不同批次、不同客户分散出现同一模式，则更像设计边际或应用工况问题。 </p><h2 id="退货率不是点估计-置信上界与零失效" tabindex="-1">退货率不是点估计：置信上界与零失效 <a class="header-anchor" href="#退货率不是点估计-置信上界与零失效" aria-label="Permalink to &quot;退货率不是点估计：置信上界与零失效&quot;">​</a></h2><p> 设发货量 <code>n</code>、确认器件相关退货数 <code>x</code>，退货近似服从二项分布（小概率大样本可用泊松近似）。点估计 <code>x/n</code> 只是一把尺：<code>x = 2</code> 与 <code>x = 6</code> 在 <code>n = 20,000</code> 时可能完全由随机波动解释。报告必须同时给置信区间或上界，并按批次、时间窗口与工况分层，否则平均率会抹平聚集与差异。 </p><p> 零失效不等于零风险。真实不合格率为 <code>p</code> 时，连续 <code>n</code> 台零失效的概率是 <code>(1 − p)<sup>n</sup></code>；置信度 <code>C</code> 下要证明 <code>p</code> 不超目标，需 <code>n ≥ ln(1 − C) / ln(1 − p<sub>target</sub>)</code>。95% 置信、目标 1,000 DPPM 需约 2,995 台，500 DPPM 需 5,990 台；30 台零失效的 95% 上界仍约 9.5%，这就是“30 颗全过”不能支撑“失效率 1% 以下”的原因。 </p><div class="table-wrap"><table class="data"><caption>表 2 · RMA 统计口径：回答什么问题、有哪些陷阱（来源等级 C；公式需按抽样模型与样本量核实）</caption><thead><tr><th>口径</th><th>回答的问题</th><th>方法 / 公式</th><th>容易踩的坑</th></tr></thead><tbody><tr><td>点估计 DPPM</td><td>平均每百万台退货多少</td><td><code>x / n × 10<sup>6</sup></code></td><td>没有区间；分子混入 NTF；口径随窗口变化</td></tr><tr><td>精确二项区间</td><td>真实不合格率可能范围</td><td>Clopper–Pearson；<code>x</code> 小时上界远高于点估计</td><td>把区间当真实值；不报分母与窗口</td></tr><tr><td>零失效上界</td><td>零退货能证明多低的上界</td><td><code>1 − C<sup>1/n</sup></code> 或上式</td><td>把“没看到”当“不存在”；样本不随机</td></tr><tr><td>批次差异检验</td><td>两批退货率是否真的不同</td><td>Fisher 精确检验或两比例检验</td><td>用倍数下结论；忽略多批比较的多重性</td></tr><tr><td>时间 / 批次聚集</td><td>退货是否集中在某周或某批</td><td>泊松 / 二项上尾概率、扫描统计量</td><td>把正常波动当共因，或对明显聚集不反应</td></tr></tbody></table></div><h2 id="可运行-demo-两批退货、零失效台数与周度聚集" tabindex="-1">可运行 Demo：两批退货、零失效台数与周度聚集 <a class="header-anchor" href="#可运行-demo-两批退货、零失效台数与周度聚集" aria-label="Permalink to &quot;可运行 Demo：两批退货、零失效台数与周度聚集&quot;">​</a></h2><p> 下面的 Python 只依赖标准库，实现 Clopper–Pearson 精确区间、Fisher 精确检验、零失效接受数与周度聚集概率。它用两批各 20,000 台、2 台与 6 台退货的构造数据，说明“点估计差 3 倍但统计上不能断言”；再用 8 次退货在 26 周中的分布，说明“总率低但周度聚集”。把 <code>lots</code> 或周度列表换成自己的数据即可复用。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;RMA 退货率统计 Demo（构造数据，非真实售后）：
1) 单批退货率的点估计与 Clopper-Pearson 精确 95% 置信区间；
2) 两批退货率比较（Fisher 精确检验）；
3) 零失效接受数：要证明 DPPM 低于目标，需要多少台零退货；
4) 周度退货聚集：均匀分布假设下出现观察聚集的概率。
&quot;&quot;&quot;
import math

ALPHA = 0.05


def binom_cdf(k, n, p):
    if p &lt;= 0.0:
        return 1.0
    if p &gt;= 1.0:
        return 1.0 if k &gt;= n else 0.0
    total = 0.0
    for i in range(0, min(k, n) + 1):
        total += math.comb(n, i) * (p ** i) * ((1.0 - p) ** (n - i))
    return total


def cp_interval(x, n, alpha=ALPHA):
    &quot;&quot;&quot;Clopper-Pearson 精确区间（双侧 1-alpha）。&quot;&quot;&quot;
    if x == 0:
        lo = 0.0
    else:
        a, b = 0.0, 1.0
        for _ in range(100):
            mid = (a + b) / 2
            if binom_cdf(x - 1, n, mid) &gt; 1 - alpha / 2:
                a = mid
            else:
                b = mid
        lo = (a + b) / 2
    a, b = 0.0, 1.0
    for _ in range(100):
        mid = (a + b) / 2
        if binom_cdf(x, n, mid) &gt; alpha / 2:
            a = mid
        else:
            b = mid
    return lo, (a + b) / 2


def fisher_p(a, b, c, d):
    r1, c1, n = a + b, a + c, a + b + c + d

    def prob(x):
        return math.comb(c1, x) * math.comb(n - c1, r1 - x) / math.comb(n, r1)

    obs = prob(a)
    total = 0.0
    for x in range(max(0, r1 - (n - c1)), min(r1, c1) + 1):
        pr = prob(x)
        if pr &lt;= obs * (1 + 1e-12):
            total += pr
    return total


def zero_fail_n(p, conf):
    &quot;&quot;&quot;零失效时，P(零失效 | 真实不合格率=p) = (1-p)^n &lt;= 1-conf。&quot;&quot;&quot;
    return math.ceil(math.log(1 - conf) / math.log(1 - p))


lots = [(&quot;A&quot;, 20000, 2), (&quot;B&quot;, 20000, 6)]
print(&quot;== 表 1 · 两批退货率（构造：每批 20,000 台，退货均确认为器件相关） ==&quot;)
print(&quot;批次   发货台数   退货数   点估计 DPPM   95% 下限   95% 上限&quot;)
for name, n, x in lots:
    lo, hi = cp_interval(x, n)
    print(f&quot;{name:&lt;5}{n:&gt;9}{x:&gt;8}{x / n * 1e6:&gt;13.0f}{lo * 1e6:&gt;12.0f}{hi * 1e6:&gt;10.0f}&quot;)
n_all, x_all = 40000, 8
lo, hi = cp_interval(x_all, n_all)
print(f&quot;{&#39;合并&#39;:&lt;5}{n_all:&gt;9}{x_all:&gt;8}{x_all / n_all * 1e6:&gt;13.0f}{lo * 1e6:&gt;12.0f}{hi * 1e6:&gt;10.0f}&quot;)
p_fisher = fisher_p(2, 19998, 6, 19994)
print(f&quot;\\nFisher 双侧 p = {p_fisher:.3f}：B 批点估计是 A 批的 3 倍，但样本量不足以断言两批不同。&quot;)

print(&quot;\\n== 表 2 · 零失效接受数（连续 n 台零退货时，真实不合格率的上界） ==&quot;)
print(&quot;目标上界 DPPM     90% 置信所需台数     95% 置信所需台数     99% 置信所需台数&quot;)
for dppm in (500, 1000, 2000):
    p = dppm / 1e6
    print(f&quot;{dppm:&gt;12}{zero_fail_n(p, 0.90):&gt;22}{zero_fail_n(p, 0.95):&gt;22}{zero_fail_n(p, 0.99):&gt;22}&quot;)

print(&quot;\\n== 表 3 · 周度退货聚集（8 次退货，26 周；构造） ==&quot;)
weeks = [2, 2, 2, 2, 3, 3, 3, 23]
from collections import Counter
cnt = Counter(weeks)
print(&quot;退货所在周：&quot; + &quot; &quot;.join(str(w) for w in weeks))
print(&quot;按周计数：&quot; + &quot;，&quot;.join(f&quot;第{w}周={cnt[w]}次&quot; for w in sorted(cnt)))
p_week = 1.0 / 26
p_ge4 = sum(math.comb(8, i) * (p_week ** i) * ((1 - p_week) ** (8 - i)) for i in range(4, 9))
p_any = 1 - (1 - p_ge4) ** 26
print(f&quot;均匀假设下，单周期望退货 {8 / 26:.2f} 次；指定一周出现 &gt;=4 次的概率 {p_ge4 * 100:.4f}%&quot;)
print(f&quot;26 周内至少一周出现 &gt;=4 次的概率约 {p_any * 100:.2f}%（近似上界，未做多重比较校正）&quot;)
print(&quot;结论：点估计 200 DPPM 低于许多消费产品的年度目标，但周度聚集提示存在批次/工序共因，应先遏制再谈放行。&quot;)</code></pre><p> 保存为 <code>rma_stats.py</code> 后执行 <code>python rma_stats.py</code>，本机输出如下： </p><pre><code>== 表 1 · 两批退货率（构造：每批 20,000 台，退货均确认为器件相关） ==
批次   发货台数   退货数   点估计 DPPM   95% 下限   95% 上限
A        20000       2          100          12       361
B        20000       6          300         110       653
合并       40000       8          200          86       394

Fisher 双侧 p = 0.289：B 批点估计是 A 批的 3 倍，但样本量不足以断言两批不同。

== 表 2 · 零失效接受数（连续 n 台零退货时，真实不合格率的上界） ==
目标上界 DPPM     90% 置信所需台数     95% 置信所需台数     99% 置信所需台数
         500                  4605                  5990                  9209
        1000                  2302                  2995                  4603
        2000                  1151                  1497                  2301

== 表 3 · 周度退货聚集（8 次退货，26 周；构造） ==
退货所在周：2 2 2 2 3 3 3 23
按周计数：第2周=4次，第3周=3次，第23周=1次
均匀假设下，单周期望退货 0.31 次；指定一周出现 &gt;=4 次的概率 0.0135%
26 周内至少一周出现 &gt;=4 次的概率约 0.35%（近似上界，未做多重比较校正）
结论：点估计 200 DPPM 低于许多消费产品的年度目标，但周度聚集提示存在批次/工序共因，应先遏制再谈放行。</code></pre><p><strong>表 1 先看区间。</strong>A 批 2 台点估计 100 DPPM，95% 区间 12 到 361 DPPM，上界是点估计的 3.6 倍；B 批 6 台为 300 DPPM，区间 110 到 653 DPPM；合并 200 DPPM，区间 86 到 394 DPPM。Fisher 双侧 p = 0.289，说明样本不足以断言两批不同；这不等于两批相同，还需要更多发货或分层证据。 </p><p><strong>表 2 是样本量校准。</strong>零失效要把真实不合格率压到 500 DPPM 以下，90% 置信需 4,605 台、95% 需 5,990 台、99% 需 9,209 台；目标 2,000 DPPM 时 95% 也需 1,497 台。前提是样本随机、同质、覆盖目标工况。 </p><p><strong>表 3 是行动信号。</strong>8 次退货中第 2 周 4 次、第 3 周 3 次、第 23 周 1 次；若均匀分布，单周期望仅 0.31 次，指定一周出现至少 4 次的概率 0.0135%，26 周内至少一周出现 4 次的概率约 0.35%。应立即按日期码与发货周扩大抽样，查晶圆批、封装批、测试程序与主机平台，并暂停相关批次放行。Demo 是单周固定计数的简化二项模型；真实分析要按周发货量作暴露校正，并处理多重比较。 </p><h2 id="批次遏制-从单件异常升级为批次行动" tabindex="-1">批次遏制：从单件异常升级为批次行动 <a class="header-anchor" href="#批次遏制-从单件异常升级为批次行动" aria-label="Permalink to &quot;批次遏制：从单件异常升级为批次行动&quot;">​</a></h2><p> 遏制是把可能受影响的库存、在途与已发货产品圈出来，防止继续流出，而不是只给客户换一台。触发条件应事先写进质量计划：确认器件相关退货短时聚集；同日期码或晶圆批出现多例相同失效模式；单批精确上界显著超目标；涉及安全（过充、过温、起火、SOC 严重虚报）；根因指向设计边际、工艺窗口或测试漏检。触发后先界定范围，再决定停线、冻结、加严筛选、通知或召回。 </p><p> 遏制速度取决于追溯链：能否从成品丝印/二维码追到封装批、晶圆批、CP/FT 记录、烧录配置、校准数据与出货日期。对电量计，不少现场问题其实是配置或校准错误，必须能追到配置镜像版本。追溯断裂时只能扩大到同型号同配置产品，代价高得多；在途与客户库存也要圈定，不能只处理已产生退货的那一小部分。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 批次升级与遏制触发器（示例；阈值需按产品安全等级、合同与工程判断修订）</caption><thead><tr><th>信号</th><th>示例条件</th><th>立即动作</th><th>升级对象</th></tr></thead><tbody><tr><td>时间聚集</td><td>8 次中 7 次落在相邻两周，或周上尾概率低于 0.1%</td><td>暂停问题批次；抽同周批号做加严电测与温循</td><td>质量、封装/测试工程</td></tr><tr><td>批号集中</td><td>同一晶圆批/封装批出现两例以上同模式</td><td>冻结库存与在途；调阅 CP/FT 数据与 WAT</td><td>产品、工艺整合、供应商质量</td></tr><tr><td>上界超目标</td><td>某批 95% 上界超目标 2 倍且持续扩大</td><td>启动 8D；临时加严出货筛选与系统级测试</td><td>质量、验证、AE</td></tr><tr><td>安全相关</td><td>过充/过温/起火或保护未动作</td><td>立即停发并评估召回；核查保护阈值与固件版本</td><td>产品安全委员会、法务</td></tr></tbody></table></div><h2 id="样本回流与设计反馈" tabindex="-1">样本回流与设计反馈 <a class="header-anchor" href="#样本回流与设计反馈" aria-label="Permalink to &quot;样本回流与设计反馈&quot;">​</a></h2><p> 失效样品从客户到实验室，每一步都可能破坏证据。售后常做的“先复位、先充满、先升级、先换板”会清掉电量计状态与故障日志；应要求客户先导出日志与配置，退回时保持原包装与防静电，不预充电、不恢复出厂，记录使用时长、充放电习惯、环境温度与失效现象。实验室收到后先做无损检查：外观、X-ray、通信与配置读取、静态电流、引脚阻抗；记录完原始状态才允许上电循环、去层或开封。NTF 要带客户工况复现，并对照良品做 ABBA 交换。 </p><p> 根因最终分流到三类动作：设计边际触发改版、Errata 或规格修订；测试漏检补充 CP/FT/SLT 测试项、限值与 guardband；应用或配置反馈到应用笔记、参考设计与 AE 清单。8D 的 D4 要区分“发生原因”与“流出原因”，D8 必须由后续批次同类退货率或复现数据证明有效性，而不是会议纪要。最后把新失效模式写入设计规则、测试用例库与下一轮验证的工况权重；安全相关问题不能只靠软件 workaround 或文档提示收尾。 </p><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先定定义。</b>明确分母、窗口、保修期、器件相关判定标准与六类分类。</li><li><b>收样先保全证据。</b>客户侧导出日志与配置、保留原包装；实验室先无损读取再上电、拆解。</li><li><b>每批都报区间。</b>给精确置信区间或零失效上界；批次比较给出检验与等效性结论，不用倍数下结论。</li><li><b>按时间与批号分层。</b>做周度/日期码聚集检验并校正多重比较；触发即遏制，不等年度汇总。</li><li><b>按窗口比较批次。</b>不同发货年龄按暴露时间分层，或等窗口足够后再比；不用累计率直接对比。</li><li><b>让 8D 可验证。</b>D4 分发生与流出原因；措施对应到测试项、限值、配置、固件或掩模，并用后续批次数据关闭。</li><li><b>把现场反馈回验证矩阵。</b>高发工况与主机组合加入下一轮硅后验证；新失效模式写入设计规则与 AE 清单。</li></ol><div class="callout tip"><div class="callout-title">给验证负责人的一句话</div><p> 看到“退货率 200 DPPM，低于目标”，先追问：95% 上界是多少、退货在时间与批号上是否聚集、其中多少是确认器件相关。三问答不上来，这个数字只是分子除以分母。 </p></div><p> 延伸阅读：<a href="/gaugegas/04-validation/05-failure-analysis.html">失效分析与 Debug</a>、<a href="/gaugegas/04-validation/07-ate-system-correlation.html">ATE 与系统级电量计相关性</a>、<a href="/gaugegas/04-validation/08-aecq100-qualification.html">AEC-Q100 车规认证</a>、<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>与<a href="/gaugegas/03-test/07-yield-data.html">量产良率与数据分析</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的每批 20,000 台、2 台与 6 台退货、8 次周度分布、100/300/200 DPPM、置信区间、p 值、零失效接受数与聚集概率均为构造算例（D 级），不代表任何实际芯片、客户或售后数据。目标 DPPM、置信度、观察窗口与遏制/召回阈值须按产品安全等级、合同、法规与企业质量体系确定；二项独立同分布、泊松暴露与 Fisher 检验的假设应结合真实发货、返修与截断结构检查。截至 2026-12 的公开资料如下，具体以现行标准与原文为准。 </p><ol><li>Clopper, C. J. &amp; Pearson, E. S., “The use of confidence or fiducial limits illustrated in the case of the binomial,” <em>Biometrika</em>, 26(4), 404–413, 1934（二项精确置信区间原始文献）。（来源等级 C）</li><li>ISO 2859-1:1999, <em>Sampling procedures for inspection by attributes — Part 1: Sampling schemes indexed by AQL for lot-by-lot inspection</em>（按属性抽检与 AQL 框架；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>IEC 61124:2012, <em>Reliability testing — Compliance tests for constant failure rate and constant failure intensity</em>（恒定失效率符合性试验；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>JEDEC JESD85A, <em>Methods for Calculating Failure Rates in Units of FITs</em>（失效率与 FIT 计算方法；版本以 JEDEC 现行发布为准）。（来源等级 B；行业标准）</li><li>AIAG, <em>CQI-20: Effective Problem Solving</em> 与 AIAG/VDA 8D 材料（8D 与根因分析实践；版本以 AIAG 现行发布为准）。（来源等级 B；行业手册）</li><li>IATF 16949:2016, <em>Quality management system requirements for automotive production and relevant service parts organizations</em>，10.2 不合格与纠正措施（版本以现行标准为准）。（来源等级 A；国际标准）</li><li>Montgomery, D. C., <em>Introduction to Statistical Quality Control</em>, 8th ed., Wiley, 2019（统计过程控制与抽样教材）。（来源等级 C）</li><li>本库 <a href="/gaugegas/04-validation/05-failure-analysis.html">失效分析与 Debug</a>、<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>、<a href="/gaugegas/04-validation/07-ate-system-correlation.html">ATE 与系统级电量计相关性</a>、<a href="/gaugegas/03-test/07-yield-data.html">量产良率与数据分析</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,37)])])}const m=a(d,[["render",i]]);export{u as __pageData,m as default};
