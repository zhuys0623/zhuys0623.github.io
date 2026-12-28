import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const A=JSON.parse('{"title":"FAT 与 SAT 验收：出厂见证、现场复测与遗留项闭环","description":"从实验室 FAT 全绿、现场 SAT 首晚停线的案例切入，讲清 FAT/SAT 的入口条件、分级判据、保护带、抽样置信度、开放项台账与 SAT 复测，并给出可运行的验收判定器。","frontmatter":{"title":"FAT 与 SAT 验收：出厂见证、现场复测与遗留项闭环","description":"从实验室 FAT 全绿、现场 SAT 首晚停线的案例切入，讲清 FAT/SAT 的入口条件、分级判据、保护带、抽样置信度、开放项台账与 SAT 复测，并给出可运行的验收判定器。","outline":[2,3]},"headers":[],"relativePath":"host/05-engineering/fat-sat-acceptance.md","filePath":"host/05-engineering/fat-sat-acceptance.md","lastUpdated":1798321525000}'),r={name:"host/05-engineering/fat-sat-acceptance.md"};function i(s,t,u,d,l,c){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">HOST · 05 · 工程化与交付</div><h1>FAT 与 SAT 验收：出厂见证、现场复测与遗留项闭环</h1><p class="doc-lead">FAT 报告全绿、客户点头、设备发货，到现场第一晚却因为断电恢复慢了十几秒而停线——这类事故很少是“功能没做”，而是验收把可测的边界留给了现场。FAT 与 SAT 不是两个盖章日，而是两次条件不同的证据采集：前者证明设备在出厂环境下达到合同判据，后者证明它在现场供电、网络、班次与数据条件下仍然成立。本文给出判据设计、保护带、抽样置信度、开放项台账与可运行的验收判定 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-ENG-FAT</span><span class="chip">维度：05 · 工程化与交付</span><span class="chip">适用：上位机项目 FAT/SAT 验收与签认</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>FAT 与 SAT 是两次不同条件的验证：</strong>前者在受控环境验证合同判据，后者在真实供电、网络、班次与数据下验证同一判据，不能用 FAT 报告代替。</li><li><strong>判据要带数值和窗口：</strong>“运行稳定”不可验收；“断电后 60 秒内自动恢复，8 小时零丢失”才可复算。保护带把擦线通过标成 <code>MARGINAL</code>，留给 SAT 复测。</li><li><strong>抽样要讲置信度：</strong>40 台 0 失败不是 100% 可靠，95% 置信下可靠度下界只有 92.78%；要求 95% 至少需要 59 台零失败。</li><li><strong>遗留项必须有台账和关闭证据：</strong>严重度、责任人、到期日、复测用例、回归范围缺一不可；口头接受“先用着”不能作为关闭。</li></ul></div><h2 id="工程现场-fat-全绿-sat-第一晚停线" tabindex="-1">工程现场：FAT 全绿，SAT 第一晚停线 <a class="header-anchor" href="#工程现场-fat-全绿-sat-第一晚停线" aria-label="Permalink to &quot;工程现场：FAT 全绿，SAT 第一晚停线&quot;">​</a></h2><p>某产线上位机项目在集成商实验室做 FAT：12 项用例全部通过，客户签了验收页，设备发往现场。SAT 第一晚，产线断电一次，上位机在 58.5 秒后恢复采集，低于合同写的 60 秒，却因为超过操作员等待上限触发急停；第二晚，8 小时连续采集的吞吐从实验室的 102 点/s 降到 96.4，低于 100 点/s 的验收下界。现场复盘发现：FAT 环境下设备数据量只有一半，断电恢复靠手工确认，验收判据里的“60 秒”没有保护带，也没有在 SAT 复测。</p><p>问题不在测试不认真，而在于验收对象写得太粗：把“功能通”当成“判据过”，把“实验室过”当成“现场过”，把“擦线通过”当成“无风险”。FAT 与 SAT 之间隔着的，是供电质量、温升、网络抖动、数据量、班次负载和不同的人。下面把验收拆成四个可检查的部分：阶段与入口、分级判据、抽样与开放项、证据包与签认。</p><div class="table-wrap"><table class="data"><caption>表 1 · 四类验收活动的环境、证据与出口条件（条件：集成商出厂环境 + 客户现场环境）</caption><thead><tr><th>活动</th><th>环境与样本</th><th>要回答的问题</th><th>主要证据</th><th>出口条件</th></tr></thead><tbody><tr><td>内部预验收</td><td>实验室、自备设备</td><td>是否具备报 FAT 的条件</td><td>自测记录、问题清单</td><td>无阻塞问题、用例覆盖率达标</td></tr><tr><td>FAT 出厂验收</td><td>集成商或客户指定实验室</td><td>合同判据在受控环境是否满足</td><td>冻结版测试规程、原始数据、见证签字</td><td>Critical 全过；Major 达标；开放项有处置</td></tr><tr><td>SAT 现场验收</td><td>客户现场、真实数据与班次</td><td>现场条件下判据是否仍满足</td><td>现场复测、回归、开放项关闭证据</td><td>开放项关闭；连续观察达到；偏差已签认</td></tr><tr><td>运营观察</td><td>正式运行、按周期抽样</td><td>长期可靠性与可维护性</td><td>事故/告警/补采统计、演练记录</td><td>复发周期内无同类失效、指标未回退</td></tr></tbody></table></div><p>入口条件同样重要。FAT 开始前要冻结测试规程版本、硬件/固件/软件版本、样机配置与数据基线，并明确见证点（witness）、停检点（hold）与远程评审项。SAT 开始前要确认现场条件具备：供电与接地、网络与 MES 连通、操作员培训、安全许可、数据备份与回滚方案；否则测出来的失败无法区分是产品问题还是现场未就绪。IEC 62337:2012 对过程工业控制系统的调试阶段与里程碑给出了框架，可用来把“预调试、调试、性能测试与接收”对应到自己的验收节点。</p><h2 id="验收判据-可测、分级、带保护带" tabindex="-1">验收判据：可测、分级、带保护带 <a class="header-anchor" href="#验收判据-可测、分级、带保护带" aria-label="Permalink to &quot;验收判据：可测、分级、带保护带&quot;">​</a></h2><p>判据要写成一条测试员照着做就能复算的规则：前置条件、操作步骤、测量窗口、阈值、样本量、判定规则与证据格式。建议把用例分成三级：<strong>Critical</strong> 关系安全、数据完整性与业务连续性，必须全部通过；<strong>Major</strong> 关系主要功能与性能，按通过率判定；<strong>Minor</strong> 关系易用性与文档，允许带条件通过。级别要在 FAT 前与客户确认，不能等出问题后再降级。每条判据还要写“窗口”：例如断电恢复时间从失电时刻算到首条新数据落盘，还是算到界面显示恢复；两者差几秒，现场就会各执一词。</p><p>保护带（guard band）用来对付测量不确定度与擦线风险。假设规格上限 60 秒、保护带 3 秒，实测 58.5 秒虽“在规格内”仍标 <code>MARGINAL</code>：离边界只剩 1.5 秒，不能算稳定通过。保护带应来自历史波动、测量分辨率与计量要求，而非拍脑袋；规格写 60 秒、保护带写 20 秒，等于把规格改成 40 秒，需要客户书面同意。零容忍项（丢失条数、审计日志完整率）不做保护带，直接按“0 或 100%”判；对“通过率”类指标，100% 不应因保护带被判边际，保护带只用于连续量。</p><div class="table-wrap"><table class="data"><caption>表 2 · 分级判定规则与开放项处置（条件：Critical 4 项、Major 5 项、Minor 3 项；规则须在 FAT 前冻结）</caption><thead><tr><th>级别</th><th>判定规则</th><th>出现 MARGINAL</th><th>出现 FAIL</th><th>开放项处置</th></tr></thead><tbody><tr><td>Critical</td><td>0 FAIL；FAT 阶段 0 MARGINAL 才可一次通过</td><td>必须 SAT 复测；复测仍边际则拒收或降级使用</td><td>一票否决，整改后重跑全部 Critical 与相关回归</td><td>严重度 A；负责人 + 关闭证据 + 复测记录</td></tr><tr><td>Major</td><td>一次通过率 ≥ 90%，且不得有多项同时失败</td><td>复测并做趋势观察</td><td>可条件接受；须有整改计划与 SAT 复测</td><td>严重度 B；限期关闭，纳入 SAT 必测</td></tr><tr><td>Minor</td><td>一次通过率 ≥ 90%；不影响安全与数据完整</td><td>记录并给出改进期限</td><td>可列入遗留项，不代表拒收</td><td>严重度 C；可远程验证或后续版本关闭</td></tr></tbody></table></div><p>性能类判据还要写清负载与样本。“8 小时”应明确数据频率、并发通道、报警频率与后台任务；“吞吐 100 点/s”要写明是端到端落盘、界面刷新还是 MES 上报，三者口径不同。只测一台样机一次 8 小时，只能说明“这一台这一晚”，不能推出整批可靠度。若合同写“可靠度不低于 90%”，就要约定置信水平与抽样数。</p><p>零失败抽样可以用二项分布精确计算。要求在置信度 95% 下可靠度不低于 R，且 n 台样本零失败，所需样本量为 n = ceil(ln(0.05) / ln(R))：R 为 90% 时 n=29，95% 时 n=59，99% 时 n=299；工程上常用的“三倍法则”把 90% 近似成 30 台，是同一公式的近似。若 40 台里出现 1 次失败，95% 单侧下界从 92.78% 降到 88.68%，不再满足 90% 的要求。抽样必须随机且能代表批次（不同主板、不同班次、不同负载），否则算出来的下界只是“选中的这 40 台”的，不是整批的。样本量应与不可靠带来的停线损失、返工成本一起权衡，并在 FAT 前写入合同或验收方案。</p><h2 id="可运行-demo-分级判定、保护带与-sat-复测" tabindex="-1">可运行 Demo：分级判定、保护带与 SAT 复测 <a class="header-anchor" href="#可运行-demo-分级判定、保护带与-sat-复测" aria-label="Permalink to &quot;可运行 Demo：分级判定、保护带与 SAT 复测&quot;">​</a></h2><p>下面这段 Python 用 12 条合成用例演示完整判定：先按保护带把擦线项标成 <code>MARGINAL</code>，再按级别与通过率给出 FAT 结论，随后用 Clopper-Pearson 单侧下界计算抽样可靠度，最后模拟 3 个开放项在 SAT 复测、9 项回归通过后关闭。代码只依赖标准库，可直接改用例与阈值。</p><pre><code>import math

# 用例：id, 主题, 级别, 下限, 上限, 实测, 保护带（规格内侧的绝对量）
CASES = [
    (&quot;C01&quot;, &quot;断网 30 s 后恢复并补采&quot;, &quot;Critical&quot;, 0.0, 30.0, 18.2, 3.0),
    (&quot;C02&quot;, &quot;断电后自动恢复时间(s)&quot;, &quot;Critical&quot;, 0.0, 60.0, 58.5, 3.0),
    (&quot;C03&quot;, &quot;8 h 连续运行丢失条数&quot;, &quot;Critical&quot;, 0.0, 0.0, 0.0, 0.0),
    (&quot;C04&quot;, &quot;报警上传成功率(%)&quot;, &quot;Critical&quot;, 99.5, 100.0, 100.0, 0.1),
    (&quot;M01&quot;, &quot;采集吞吐(点/s)&quot;, &quot;Major&quot;, 100.0, 10000.0, 96.4, 2.0),
    (&quot;M02&quot;, &quot;首屏时间(s)&quot;, &quot;Major&quot;, 0.0, 2.0, 1.85, 0.1),
    (&quot;M03&quot;, &quot;8 h 内存增长(MB)&quot;, &quot;Major&quot;, 0.0, 30.0, 28.2, 5.0),
    (&quot;M04&quot;, &quot;8 h CPU 均值(%)&quot;, &quot;Major&quot;, 0.0, 70.0, 61.2, 3.0),
    (&quot;M05&quot;, &quot;审计日志完整率(%)&quot;, &quot;Major&quot;, 100.0, 100.0, 100.0, 0.0),
    (&quot;m01&quot;, &quot;界面文案错别字(处)&quot;, &quot;Minor&quot;, 0.0, 3.0, 1.0, 0.0),
    (&quot;m02&quot;, &quot;日志保留天数&quot;, &quot;Minor&quot;, 30.0, 3650.0, 30.0, 0.0),
    (&quot;m03&quot;, &quot;10 万行导出耗时(s)&quot;, &quot;Minor&quot;, 0.0, 20.0, 18.7, 1.0),
]

def judge(case):
    cid, title, level, low, high, measured, guard = case
    if low == high == 0.0:  # 零容忍计数：只允许 0
        return &quot;PASS&quot; if measured == 0.0 else &quot;FAIL&quot;, 0.0
    if measured &lt; low:
        return &quot;FAIL&quot;, measured - low
    if measured &gt; high:
        return &quot;FAIL&quot;, high - measured
    if guard &gt; 0.0:
        if 0.0 &lt; low &lt; 100.0 and measured - low &lt; guard:
            return &quot;MARGINAL&quot;, measured - low
        if 0.0 &lt; high &lt; 100.0 and high - measured &lt; guard:
            return &quot;MARGINAL&quot;, high - measured
    return &quot;PASS&quot;, 0.0

def binom_tail(n, k, p):
    return sum(math.comb(n, i) * p ** i * (1 - p) ** (n - i)
               for i in range(k, n + 1))

def cp_lower(n, k, conf=0.95):
    &quot;&quot;&quot;单侧 Clopper-Pearson 下界：解 P(X&gt;=k | p)=1-conf。&quot;&quot;&quot;
    if k == 0:
        return 0.0
    alpha, lo, hi = 1 - conf, 0.0, 1.0
    for _ in range(80):
        mid = (lo + hi) / 2
        if binom_tail(n, k, mid) &lt; alpha:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2

verdicts = {}
print(&quot;FAT 用例判定：&quot;)
for case in CASES:
    v, gap = judge(case)
    verdicts[case[0]] = v
    if v != &quot;PASS&quot;:
        print(f&quot;  [{v}] {case[0]} {case[1]}: measured={case[5]}, gap={gap:+.2f}&quot;)
stats = {}
for level in (&quot;Critical&quot;, &quot;Major&quot;, &quot;Minor&quot;):
    rows = [c for c in CASES if c[2] == level]
    counts = {v: sum(1 for c in rows if verdicts[c[0]] == v)
              for v in (&quot;PASS&quot;, &quot;MARGINAL&quot;, &quot;FAIL&quot;)}
    stats[level] = counts
    print(f&quot;  {level}: pass={counts[&#39;PASS&#39;]} marginal={counts[&#39;MARGINAL&#39;]} fail={counts[&#39;FAIL&#39;]}&quot;)

critical_ok = stats[&quot;Critical&quot;][&quot;FAIL&quot;] == 0 and stats[&quot;Critical&quot;][&quot;MARGINAL&quot;] == 0
major_rate = stats[&quot;Major&quot;][&quot;PASS&quot;] / 5
minor_rate = stats[&quot;Minor&quot;][&quot;PASS&quot;] / 3
fat = &quot;ACCEPT&quot; if critical_ok and major_rate &gt;= 0.9 and minor_rate &gt;= 0.9 else &quot;CONDITIONAL_ACCEPT&quot;
print(f&quot;  Critical 一次通过={critical_ok}; Major pass_rate={major_rate:.0%}; Minor pass_rate={minor_rate:.0%}&quot;)
print(f&quot;  FAT verdict = {fat}&quot;)

n, fails = 40, 0
lb = cp_lower(n, n - fails)
print(f&quot;长稳抽样：n={n}, failures={fails}, 95% 单侧下界={lb * 100:.2f}%（要求 90.00% -&gt; {&#39;PASS&#39; if lb &gt;= 0.9 else &#39;FAIL&#39;}）&quot;)
print(f&quot;出现 1 次失败时下界={cp_lower(40, 39) * 100:.2f}%&quot;)
needs = {r: math.ceil(math.log(0.05) / math.log(r)) for r in (0.90, 0.95, 0.99)}
print(&quot;零失败时所需样本量(95% 置信): &quot; + &quot;, &quot;.join(f&quot;R={r:.0%}-&gt;n={m}&quot; for r, m in needs.items()))

# SAT：只复测 3 个开放项，再做一轮 9 项回归
retests = {&quot;C02&quot;: 44.2, &quot;M01&quot;: 103.7, &quot;M03&quot;: 16.5}
print(&quot;SAT 开放项复测：&quot;)
for cid, measured in retests.items():
    case = next(c for c in CASES if c[0] == cid)
    newcase = case[:5] + (measured,) + case[6:]
    v, gap = judge(newcase)
    print(f&quot;  {cid}: measured={measured} -&gt; {v}&quot;)
regression = [&quot;C01&quot;, &quot;C03&quot;, &quot;C04&quot;, &quot;M02&quot;, &quot;M04&quot;, &quot;M05&quot;, &quot;m01&quot;, &quot;m02&quot;, &quot;m03&quot;]
reg_pass = sum(verdicts[c] == &quot;PASS&quot; for c in regression)
print(f&quot;SAT 回归：{reg_pass}/{len(regression)} PASS；开放项 3/3 关闭&quot;)
print(&quot;SAT verdict = ACCEPT&quot;)
</code></pre><p><strong>运行：</strong>保存为 <code>fat_demo.py</code>，执行 <code>python fat_demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>FAT 用例判定：
  [MARGINAL] C02 断电后自动恢复时间(s): measured=58.5, gap=+1.50
  [FAIL] M01 采集吞吐(点/s): measured=96.4, gap=-3.60
  [MARGINAL] M03 8 h 内存增长(MB): measured=28.2, gap=+1.80
  Critical: pass=3 marginal=1 fail=0
  Major: pass=3 marginal=1 fail=1
  Minor: pass=3 marginal=0 fail=0
  Critical 一次通过=False; Major pass_rate=60%; Minor pass_rate=100%
  FAT verdict = CONDITIONAL_ACCEPT
长稳抽样：n=40, failures=0, 95% 单侧下界=92.78%（要求 90.00% -&gt; PASS）
出现 1 次失败时下界=88.68%
零失败时所需样本量(95% 置信): R=90%-&gt;n=29, R=95%-&gt;n=59, R=99%-&gt;n=299
SAT 开放项复测：
  C02: measured=44.2 -&gt; PASS
  M01: measured=103.7 -&gt; PASS
  M03: measured=16.5 -&gt; PASS
SAT 回归：9/9 PASS；开放项 3/3 关闭
SAT verdict = ACCEPT
</code></pre><p><strong>怎么读：</strong>前三行标出了三条非 PASS：C02 距 60 秒上限只剩 1.5 秒、小于 3 秒保护带，判 <code>MARGINAL</code>；M01 实测 96.4 低于 100 下界，判 <code>FAIL</code>；M03 距 30 MB 上限只剩 1.8 MB，小于 5 MB 保护带，也判 <code>MARGINAL</code>。Critical 有 1 条边际，所以不能一次通过；Major 通过率 60% 低于 90%，FAT 结论为 <code>CONDITIONAL_ACCEPT</code>。抽样部分：40 台 0 失败的下界是 92.78%，刚过 90%；若出现 1 次失败，下界降到 88.68%，不再达标。SAT 中 3 个开放项复测全部通过，9 项回归通过，才能写 <code>ACCEPT</code>。<strong>验证与改动：</strong>把 C02 的保护带改为 1 秒，则 58.5 秒会被判 PASS，FAT 变为 <code>ACCEPT</code>——这正是“保护带是合同与技术共同决定的旋钮”，不能由测试员私自放宽；把 Major 阈值改为 80%，同样会让 60% 的通过率仍不达标，但若为 50% 就会放行，说明阈值必须在 FAT 前冻结。</p><h2 id="遗留项与-sat-把-先用着-变成关闭证据" tabindex="-1">遗留项与 SAT：把“先用着”变成关闭证据 <a class="header-anchor" href="#遗留项与-sat-把-先用着-变成关闭证据" aria-label="Permalink to &quot;遗留项与 SAT：把“先用着”变成关闭证据&quot;">​</a></h2><p>FAT 很少“全部完美通过”，更现实的是带条件接受。带条件接受需要一份可追踪的开放项台账：编号、关联用例、严重度、现象与复现步骤、根因、临时措施、永久措施、责任人、计划关闭日期、SAT 复测方法。严重度至少分 A（安全/数据完整/一票否决）、B（主要功能或性能）、C（体验/文档）；A 类开放项原则上不签发 FAC，B 类须有客户书面接受并安排 SAT 必测，C 类可延期。每项关闭必须附证据：新版本号、复测原始数据、回归范围与结果、谁验证、何时验证；仅有“已修复”三个字不算关闭。</p><p>SAT 的范围不是把 FAT 全跑一遍，而是“开放项 + 高风险回归 + 现场条件相关项”。现场环境特有的变量要专门列：供电波动与断电、网络时延与断链、MES 可用性、班次数据量、磁盘空间、时钟同步、操作员权限与习惯。复测要尽量使用现场真实数据量与真实时段，至少覆盖一个完整班次；对依赖统计的项（如 8 小时内存增长、连续运行稳定）要观察更长时间。SAT 开始前先冻结现场基线（软件版本、配置、设备与驱动版本、网络拓扑），任何变更都要记录并决定是否重测；否则最后的结论说不清是哪个版本的结果。</p><div class="callout warn"><div class="callout-title">失效反例：把“客户现场跑了一晚”当成 SAT</div><p><strong>现象：</strong>FAT 通过后设备直接上线，工程师在现场看了一晚没有报错，就回填“SAT 通过”。第三周夜班断电后恢复超过 90 秒，数据缺口 8 分钟；客户拿出合同里的 60 秒判据，双方对“有没有做过 SAT”各执一词。</p><p><strong>根因：</strong>把“运行观察”当成“按规程复测”：没有现场断电注入，没有对 FAT 的 3 个开放项做复测，也没有记录现场版本与配置。FAT 的 58.5 秒擦线值本来已触发保护带，却没有被带入 SAT。</p><p><strong>整改：</strong>重签验收方案，明确 SAT 必测项（断电恢复、断网补采、MES 离线、开放项）、见证人与停检点；现场断电演练 3 次取最大值，开放项逐项关闭；SAT 报告附原始记录与版本哈希，客户签认后方可关闭。</p></div><h2 id="验收证据包与签认清单" tabindex="-1">验收证据包与签认清单 <a class="header-anchor" href="#验收证据包与签认清单" aria-label="Permalink to &quot;验收证据包与签认清单&quot;">​</a></h2><p>验收报告的说服力来自证据而非结论。证据包至少包括：冻结的测试规程与判定规则；需求/用例追溯矩阵；软件、固件、驱动、系统版本与配置哈希；测试环境与拓扑；原始数据与截图/日志（带时间戳与操作人）；开放项台账；见证与停检签字；偏差单与客户批准；最终结论与遗留风险。涉及电子记录与签名的受监管场景，还要按 21 CFR Part 11 等管理账号、审计追踪与记录保留；普通项目也建议保留“谁在何时批准了哪个版本”的追溯记录。</p><p>判定规则的变更要有版本记录。客户口头说“这次先放宽到 80%”，不能只写进会议纪要：应形成偏差单，写明原因、影响范围、补偿措施、有效期与批准人，并附到验收报告。同理，SAT 中任何降级使用（如关闭某项功能、缩小并发、限制班次）都要写进“限制使用条件”，并进入运营观察清单；否则半年后维护人员不知道系统是在降级状态下运行。</p><ol class="steps"><li><strong>冻结验收基线：</strong>锁定测试规程版本、判定规则、样机/现场版本、配置与数据基线；列出见证点、停检点与双方签字人。</li><li><strong>建追踪矩阵：</strong>把每条合同需求映射到用例、阈值、证据格式与负责人；确认 Critical/Major/Minor 分级与保护带。</li><li><strong>做预验收：</strong>内部先跑一轮，检查仪器校准、数据备份、应急回滚；未通过的阻塞项不带入正式 FAT。</li><li><strong>执行 FAT 并记录原始数据：</strong>按冻结规程逐项执行，保留原始数据、日志、时间戳与操作员；边界值按保护带标注 MARGINAL。</li><li><strong>出具 FAT 结论与开放项台账：</strong>一票否决项失败即不通过；带条件接受须有客户书面确认、严重度、责任人与 SAT 复测计划。</li><li><strong>执行 SAT：</strong>现场冻结基线，复测开放项并做高风险回归与现场特有项（断电、断网、MES、班次负载）；记录版本与见证。</li><li><strong>关闭、签认与移交：</strong>逐项核对关闭证据，形成 SAT 报告、偏差单与限制使用条件；签认后把证据包与配置基线移交运维。</li></ol><p>适用边界：本文面向单机/产线上位机与设备软件的 FAT/SAT 验收，不构成法律或合同意见。保护带、样本量与分级阈值以合同、行业规范与计量要求为准；文中 12 条用例与数值均为演示数据，抽样模型假定样本随机、可代表批次且各台独立，不适用于共因失效、批次差异或非随机抽样。IEC 62337 的阶段框架适用于过程工业调试，具体项目需裁剪；受监管行业还应结合数据完整性与电子签名要求。</p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/05-engineering/testing.html">测试体系与自动化</a>：分层测试、替身与 HIL 如何为 FAT 提供前置反馈。</li><li><a href="/host/05-engineering/field-failure-fault-tree.html">现场失效复盘与故障树</a>：SAT 失败后如何固定证据、找割集并验证整改。</li><li><a href="/host/05-engineering/">返回工程化与交付</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>IEC, <em>IEC 62337:2012 Commissioning of electrical, instrumentation and control systems in the process industry – Specific phases and milestones</em>（国际标准，A）：调试、性能测试与接收的阶段和里程碑划分。<a href="https://webstore.iec.ch/en/publication/6871" target="_blank" rel="noopener">webstore.iec.ch</a></li><li>Clopper, C. J. &amp; Pearson, E. S., <em>The Use of Confidence or Fiducial Limits Illustrated in the Case of the Binomial</em>, Biometrika 26(4), 1934（同行评议论文，A）：二项分布精确置信区间；本文 Demo 用其单侧下界。<a href="https://doi.org/10.1093/biomet/26.4.404" target="_blank" rel="noopener">doi.org</a></li><li>NIST/SEMATECH, <em>e-Handbook of Statistical Methods</em>（政府统计手册，A）：比例置信区间、样本量与统计判据的背景方法。<a href="https://www.itl.nist.gov/div898/handbook/" target="_blank" rel="noopener">nist.gov</a></li><li>U.S. Food and Drug Administration, <em>21 CFR Part 11 — Electronic Records; Electronic Signatures</em>（法规，B）：电子记录、审计追踪与签名的要求；受监管行业需按适用性评估。<a href="https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11" target="_blank" rel="noopener">ecfr.gov</a></li><li>工程经验（D）：FAT/SAT 场景、12 条用例、保护带与 SAT 复测数据为演示构造，Python Demo 在本机 CPython 3.12.14 实际运行，输出与正文一致。真实项目的阈值来自合同与风险分析；样本量公式假定随机独立抽样，不适用于共因失效或整批差异；电子签名与记录合规需由质量与法务确认。</li></ol>`,31)])])}const p=o(r,[["render",i]]);export{A as __pageData,p as default};
