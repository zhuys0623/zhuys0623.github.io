import{_ as n,o,c as a,a6 as s}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"工程变更与断点切换：ECO/ECN、在制品与序列号边界","description":"一个连接器改版，为什么日期断点后仍有 1,000 台旧 BOM 被当成新机？本文区分 ECR/ECO/ECN 与日期、批次、序列号三种效力，用 10 天生产窗口与三套切换方案算清在制品暴露、返工成本与盈亏平衡，并给出变更分级、断点规则和检查清单。","frontmatter":{"title":"工程变更与断点切换：ECO/ECN、在制品与序列号边界","description":"一个连接器改版，为什么日期断点后仍有 1,000 台旧 BOM 被当成新机？本文区分 ECR/ECO/ECN 与日期、批次、序列号三种效力，用 10 天生产窗口与三套切换方案算清在制品暴露、返工成本与盈亏平衡，并给出变更分级、断点规则和检查清单。","outline":[2,3]},"headers":[],"relativePath":"system/07-productization/engineering-change-cut-in.md","filePath":"system/07-productization/engineering-change-cut-in.md","lastUpdated":1798321525000}'),r={name:"system/07-productization/engineering-change-cut-in.md"};function e(i,t,d,l,c,g){return o(),a("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">系统 · 07 产品化、质量与运营 · 工程变更与断点切换</div><h1>工程变更与断点切换：ECO/ECN、在制品与序列号边界</h1><p class="doc-lead"> 连接器改版，研发说“新 BOM 从 6 月 1 日生效”，产线却在当天包装出 1,000 台旧 BOM 整机。断点不是日历上的一条线，而是设计、采购、在制、成品、在途与售后备件共同遵守的边界。本页区分 ECR/ECO/ECN 与三种效力，用 10 天生产窗口与三套切换方案算清暴露与成本，并给出变更分级与检查清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-PROD-ECO</span><span class="chip">维度：07 产品化、质量与运营 / 工程变更与断点切换</span><span class="chip">对象：研发、NPI、制造、采购、SQE、质量与售后团队</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>断点必须说清“对谁生效”</strong>：日期断点按包装/发货日切，容易漏掉在制品；序列号断点按投料起点切，能逐台区分，但要求序列号在投料时生成并写入 MES；批次断点介于两者之间。</li><li><strong>日期断点的风险在在制品与返修品</strong>：旧板还能投料 6 天，第 7 天包装的 1,000 台仍是旧 BOM，却被判成“新机”；序列号断点能识别全部 6,000 台旧机。</li><li><strong>要不要全量返工，是比较期望成本</strong>：增量失效率 11.5%、换机服务 480 元时，自然耗尽 331,200 元，全量返工 270,000 元；若增量失效率仅 2%，自然耗尽 57,600 元更省。</li></ul></div><h2 id="工程现场-断点之后-为什么-新机-里混着-1-000-台旧板" tabindex="-1">工程现场：断点之后，为什么“新机”里混着 1,000 台旧板 <a class="header-anchor" href="#工程现场-断点之后-为什么-新机-里混着-1-000-台旧板" aria-label="Permalink to &quot;工程现场：断点之后，为什么“新机”里混着 1,000 台旧板&quot;">​</a></h2><p>某工业网关的控制板改版：旧连接器在高温高湿现场出现接触电阻漂移，失效率约 12%；新连接器验证失效率 0.5%。变更委员会在 D0 决定切换，旧板还能投料 6 天（D0~D5，每天 1,000 台），新板 D6 起投料；从 PCBA 投料到包装需 2 天，新 BOM 最早 D8 包装。研发把“新版本生效日”填成 D7，认为 D7 后包装的都是新机；采购按 D7 停旧料，产线按 FIFO 消耗。</p><p>结果 D7 当天，有 1,000 台 D5 投料的旧板完成包装。按日期规则，它们的包装日等于断点日，被归为“新机”；售后按日期排查，只查 D7 之前包装的 5,000 台旧机，漏掉这 1,000 台。D7 当天包装线上还混着返修回来的旧板，返修记录未绑定序列号与 BOM 版本，MES 的“当前 BOM”已被刷成新版，现场无法回答“哪一批用了旧连接器”。</p><p>这个案例暴露了三个问题。第一，<strong>把“生效日期”当成“物理断点”</strong>：生效日只是行政字段，真正的断点取决于投料、在制、包装、发货的时序；第二，<strong>序列号生成太晚</strong>：包装时才打印，就只能按日期/批次追溯，无法按序列号回查 BOM；第三，<strong>只改 ERP 的 BOM，没有在 MES/SOP/条码层面做硬约束</strong>：现场仍能领旧料，系统也不拦。后续改为“序列号断点 + 旧料冻结窗 + 返工工单绑定”，并在 MES 按序列号校验 BOM，才补上追溯闭环。</p><h2 id="边界与概念-ecr、eco、ecn、pcn-与三种效力" tabindex="-1">边界与概念：ECR、ECO、ECN、PCN 与三种效力 <a class="header-anchor" href="#边界与概念-ecr、eco、ecn、pcn-与三种效力" aria-label="Permalink to &quot;边界与概念：ECR、ECO、ECN、PCN 与三种效力&quot;">​</a></h2><p><strong>ECR</strong> 是变更申请：为什么改、影响哪些文件/物料/工艺、风险与验证；<strong>ECO</strong> 是批准后的执行指令；<strong>ECN</strong> 是通知采购、制造、质量与售后的正式通知——缩写因公司而异，关键是职责与证据可追溯。<strong>PCN</strong> 通常是供应商发给客户的变更通知；<strong>偏差/让步</strong> 是特定批次暂时偏离规格的授权，不是永久改版。</p><p><strong>变更效力（effectivity）</strong> 说明变更从哪一天、哪一批或哪个序列号开始生效：<strong>日期效力</strong>按日历日切，<strong>批次/工单效力</strong>按批号或工单切，<strong>序列号效力</strong>按单台切。<strong>断点（cut-in）</strong> 是从旧版本切换到新版本的物理时点；<strong>冻结窗</strong>是断点前后暂停投料、清空在制、隔离旧料的时间窗；<strong>在制品（WIP）</strong> 是已投料但未包装完的半成品/成品。落地方式分<strong>返工</strong>、<strong>报废</strong>、<strong>现场改装</strong>与<strong>自然耗尽</strong>。</p><p>与相邻主题的分界：<a href="/system/01-foundations/requirements-change-config.html">需求变更与配置管理</a>关注需求基线与追溯；<a href="/system/07-productization/sqe-ppap.html">SQE 与 PPAP</a>关注供应商 PCN 与再批准；<a href="/system/07-productization/lifecycle.html">生命周期与版本管理</a>关注兼容矩阵、EOL 与召回。本页聚焦<strong>内部变更的断点落地</strong>：划生效边界、清在制与库存、控制风险批次、算返工账，并让售后按序列号回查；供应商变更按 PCN 并入同一张断点表。</p><div class="table-wrap"><table class="data"><caption>表 1 · 三种断点效力的比较（条件：以 PCBA 改版为例，选择取决于序列号生成时点、MES 能力与追溯要求）</caption><thead><tr><th>效力类型</th><th>切分依据</th><th>优点</th><th>主要风险</th><th>适用场景</th></tr></thead><tbody><tr><td>日期效力</td><td>生效日、包装日或发货日</td><td>简单；改 ERP/计划即可</td><td>在制、返修、补货跨日混批；日期是行政日期</td><td>低风险、无在制混流</td></tr><tr><td>批次/工单效力</td><td>生产批号、工单号或领料单</td><td>与 MES 工单、来料批次绑定；整批隔离</td><td>同批混料时失效；返工回批破坏边界</td><td>来料批次可追溯、按工单领料</td></tr><tr><td>序列号效力</td><td>单台序列号或序列号段</td><td>逐台回查 BOM/工艺；适合售后筛选与定向改装</td><td>要求投料即生成并绑定；手工贴码易错；查询成本高</td><td>安全/法规变更、高价值设备</td></tr></tbody></table></div><h2 id="断点怎么定-从投料到包装的在制品暴露" tabindex="-1">断点怎么定：从投料到包装的在制品暴露 <a class="header-anchor" href="#断点怎么定-从投料到包装的在制品暴露" aria-label="Permalink to &quot;断点怎么定：从投料到包装的在制品暴露&quot;">​</a></h2><p>断点计算要从<strong>流程时序</strong>出发，不能从生效日倒推。设每天投料 1,000 台、制程 2 天、旧板还能投 6 天（D0~D5），旧板包装会持续到 D7：D5 投的旧板在 D7 包装。若生效日定在 D7 且按包装日判断，D7 会同时出现新旧 BOM 包装，必须靠冻结窗提前清完旧板，或改用序列号断点标出 D5 旧板。</p><p>一般做法有三步：画<strong>价值流时序</strong>（来料 → 齐套 → SMT → 组装 → 老化 → 测试 → 包装 → 入库 → 发运），标出各段平均与最大停留；确定<strong>断点候选</strong>（新料到货、旧料耗尽、最后旧投料、首台新机包装）；选<strong>断点规则</strong>并算暴露 = 断点前已投料但断点后仍在流程的旧板 + 旧料库存 + 返修/备件旧件。若暴露或风险不可接受，就提前设冻结窗、改序列号控制，或推迟断点等自然耗尽。</p><p>冻结窗的代价要提前算：停线 1 天可能损失 1,000 台产出，换型、清线、盘点都是成本。低风险成本类变更通常选“自然耗尽 + 日期码/批次隔离”；安全、法规或高失效率变更则值得付冻结窗代价，甚至全量返工/召回。<strong>断点不是越早越好，而是与风险、库存和交期匹配</strong>。</p><h2 id="可运行-demo-日期断点-vs-序列号断点-三套方案的成本" tabindex="-1">可运行 Demo：日期断点 vs 序列号断点，三套方案的成本 <a class="header-anchor" href="#可运行-demo-日期断点-vs-序列号断点-三套方案的成本" aria-label="Permalink to &quot;可运行 Demo：日期断点 vs 序列号断点，三套方案的成本&quot;">​</a></h2><p>脚本模拟 10 天投料窗口：D0~D5 旧 BOM、D6 起新 BOM，制程 2 天；日期规则按“包装日 D7 起算新机”，序列号规则按“投料日 D6 起算新机”。三套方案：A 自然耗尽、B 序列号断点全量返工、C 日期断点只返工被识别的旧机。假设旧/新失效率 12%/0.5%、换机 480 元、返工 45 元。运行环境 Python 3，保存为 <code>eco_cutin.py</code> 后执行 <code>python eco_cutin.py</code>；数字为构造算例。</p><pre><code># eco_cutin.py -- 日期断点 vs 序列号断点，以及三套切换方案的成本（构造算例）
DAILY = 1000
LEAD = 2            # 从 PCBA 投料到包装的天数
OLD_LAST_START = 5  # 第 0~5 天投料的板仍为旧 BOM
CUT_PACK_DAY = 7    # 按“包装日期 &gt;= 第 7 天”作为日期断点

print(&quot;一、10 天生产窗口：两种效力规则的差别&quot;)
print(&quot;  投料日  旧/新BOM  包装日  日期规则  序列号规则  判定&quot;)
old_date, old_serial, mismatch = 0, 0, 0
for s in range(10):
    bom = &quot;旧&quot; if s &lt;= OLD_LAST_START else &quot;新&quot;
    pack = s + LEAD
    by_date = &quot;新&quot; if pack &gt;= CUT_PACK_DAY else &quot;旧&quot;
    by_serial = &quot;新&quot; if s &gt; OLD_LAST_START else &quot;旧&quot;
    ok = &quot;一致&quot; if by_date == by_serial else &quot;误判&quot;
    if by_date == &quot;旧&quot;:
        old_date += DAILY
    if by_serial == &quot;旧&quot;:
        old_serial += DAILY
    if by_date != by_serial:
        mismatch += DAILY
    print(f&quot;  D{s:&lt;3}    {bom}        D{pack:&lt;3}   {by_date}       {by_serial}        {ok}&quot;)
print(f&quot;  实际旧 BOM = {old_serial} 台；日期规则识别旧机 = {old_date} 台；漏判 = {mismatch} 台&quot;)
print(f&quot;  漏判的 {mismatch} 台投料在 D5、包装在 D7，恰是日期断点当天。&quot;)

OLD_UNITS = old_serial
FAIL_OLD, FAIL_NEW = 0.12, 0.005
FIELD_COST = 480
REWORK = 45
inc = FAIL_OLD - FAIL_NEW
print(&quot;\\n二、三套切换方案（旧 12% / 新 0.5% 现场失效率、换机服务 480 元、返工 45 元）&quot;)
natural = OLD_UNITS * inc * FIELD_COST
serial = OLD_UNITS * REWORK
date_only = old_date * REWORK + mismatch * inc * FIELD_COST
for name, cost, detail in (
    (&quot;A 自然耗尽，只做失败后换机&quot;, natural, f&quot;{OLD_UNITS} x {inc:.1%} x {FIELD_COST}&quot;),
    (&quot;B 序列号断点，旧 BOM 全量返工&quot;, serial, f&quot;{OLD_UNITS} x {REWORK}&quot;),
    (&quot;C 日期断点，只返工日期规则识别的旧机&quot;, date_only, f&quot;{old_date} x {REWORK} + {mismatch} x {inc:.1%} x {FIELD_COST}&quot;),
):
    print(f&quot;  {name}: 期望成本 {cost:,.0f} 元  [{detail}]&quot;)
print(f&quot;  B 比 A 省 {natural-serial:,.0f} 元；B 比 C 省 {date_only-serial:,.0f} 元。&quot;)
be = serial / (OLD_UNITS * FIELD_COST)
print(f&quot;  全量返工盈亏平衡的增量失效率 = {serial}/({OLD_UNITS}x{FIELD_COST}) = {be:.2%}&quot;)
print(f&quot;  若增量失效率仅 2%，自然耗尽期望成本 = {OLD_UNITS*0.02*FIELD_COST:,.0f} 元，低于全量返工。&quot;)
</code></pre><p>运行脚本，实际输出如下（Python 3.12）：</p><pre><code>一、10 天生产窗口：两种效力规则的差别
  投料日  旧/新BOM  包装日  日期规则  序列号规则  判定
  D0      旧        D2     旧       旧        一致
  D1      旧        D3     旧       旧        一致
  D2      旧        D4     旧       旧        一致
  D3      旧        D5     旧       旧        一致
  D4      旧        D6     旧       旧        一致
  D5      旧        D7     新       旧        误判
  D6      新        D8     新       新        一致
  D7      新        D9     新       新        一致
  D8      新        D10    新       新        一致
  D9      新        D11    新       新        一致
  实际旧 BOM = 6000 台；日期规则识别旧机 = 5000 台；漏判 = 1000 台
  漏判的 1000 台投料在 D5、包装在 D7，恰是日期断点当天。

二、三套切换方案（旧 12% / 新 0.5% 现场失效率、换机服务 480 元、返工 45 元）
  A 自然耗尽，只做失败后换机: 期望成本 331,200 元  [6000 x 11.5% x 480]
  B 序列号断点，旧 BOM 全量返工: 期望成本 270,000 元  [6000 x 45]
  C 日期断点，只返工日期规则识别的旧机: 期望成本 280,200 元  [5000 x 45 + 1000 x 11.5% x 480]
  B 比 A 省 61,200 元；B 比 C 省 10,200 元。
  全量返工盈亏平衡的增量失效率 = 270000/(6000x480) = 9.38%
  若增量失效率仅 2%，自然耗尽期望成本 = 57,600 元，低于全量返工。
</code></pre><p>这组输出有四个含义。第一，<strong>日期断点本身不是错，错在没清在制</strong>：D7 包装的 1,000 台旧板是 D5 投料的必然结果；若 D5 后设冻结窗清完旧板，或把断点日延到 D8，日期规则也成立。第二，<strong>序列号断点的前提是投料时已有序列号</strong>：若序列号到包装才打印，只能退回日期/批次断点并加冻结窗。第三，<strong>B 与 C 只差 10,200 元，但风险不同</strong>：日期断点漏掉的 1,000 台旧机仍会以 11.5% 的增量失效率出现在现场，一旦引发安全或停线事件，损失远高于 10,200 元。第四，<strong>返工不是默认正确</strong>：盈亏平衡增量失效率 9.38%；若增量失效率仅 2%，自然耗尽 57,600 元低于全量返工 270,000 元。</p><h2 id="失效反例-断点没清在制、供应商换料与返修库混批" tabindex="-1">失效反例：断点没清在制、供应商换料与返修库混批 <a class="header-anchor" href="#失效反例-断点没清在制、供应商换料与返修库混批" aria-label="Permalink to &quot;失效反例：断点没清在制、供应商换料与返修库混批&quot;">​</a></h2><p><strong>反例一：只改 ERP BOM，不清在制与旧料。</strong> ERP 中 BOM 从 D7 起改为新版，但产线 D6 还在用旧料套件，MES 仍允许领料；D7 包装的旧板按日期归为新机。验证：断点前做“在制盘点 + 旧料封存 + 套件退库”，MES 在断点日按序列号/BOM 版本硬校验；对断点日前后 3 天全量追溯抽检，回查投料批次、BOM、工单与测试记录。</p><p><strong>反例二：供应商换料，内部变更单没接住。</strong> 供应商发来 PCN，把连接器镀层从 A 改为 B；采购认为“同规格”，研发未评估，内部 ECN 未开，来料检验仍按旧图纸。现场出现接触电阻漂移后，才发现旧/新镀层混批。验证：PCN 必须进入变更评审，按“材料/工艺/产地/分供方/软件”判定是否触发内部 ECO 与 PPAP 再批准；生效后来料按日期码/批次隔离，旧料挂牌冻结。</p><p><strong>反例三：返修库、备件库、成品库不同步。</strong> 旧机故障率高，售后把返修后的旧版本整机重新入库当备件；断点后新机发货，备件库却继续发旧机，客户拿到“新版本产品 + 旧版本备件”。验证：返修/备件库按 BOM 版本、序列号与断点规则重新标识；旧版本备件限定用途（仅修旧机、内部测试）；把序列号-版本对照表同步给客服与备件计划。</p><aside class="callout warn"><div class="callout-title">口径提醒</div><p>“变更生效日”与“断点”是两个字段：前者是管理/合同日期，后者是物理执行边界；合并填进 ERP 会掩盖在制、返修与备件库存暴露。评审至少要有四张清单：旧料库存、在制/成品、返修/备件、已发货/在途。</p></aside><h2 id="变更分级与断点决策" tabindex="-1">变更分级与断点决策 <a class="header-anchor" href="#变更分级与断点决策" aria-label="Permalink to &quot;变更分级与断点决策&quot;">​</a></h2><div class="table-wrap"><table class="data"><caption>表 2 · 变更分级与断点执行规则（条件：示例分级，实际按安全目标、法规、客户合同与供应商协议调整）</caption><thead><tr><th>等级</th><th>典型情形</th><th>评审与证据</th><th>断点与库存处置</th><th>客户/供应商动作</th></tr></thead><tbody><tr><td>A 安全/法规/重大功能</td><td>安全回路、绝缘、电池保护、认证关键件、可能导致伤害的缺陷</td><td>ECR+ECO+ECN；FMEA/验证/法规评估；必要时第三方</td><td>优先序列号断点 + 冻结窗；在制/成品/在途/备件逐项评估返工、报废或召回</td><td>客户批准；供应商 PCN；必要时停出货</td></tr><tr><td>B 功能/质量/可靠性</td><td>连接器、电容、散热、EMC 余量、器件替代、关键工艺</td><td>ECR+ECO+ECN；验证、可靠性抽检、PPAP 再批准</td><td>序列号或批次断点；旧料隔离；确定全返/部分返/自然耗尽</td><td>关键客户提前通知；PCN 与批次追溯</td></tr><tr><td>C 成本/二供/文档</td><td>降本、二供、非关键料、标签/包装、文档</td><td>ECR+ECO；样件验证、过程能力、试产</td><td>自然耗尽为主；按日期/批次断点；旧料可标记消耗</td><td>内部通知；合同要求的除外</td></tr><tr><td>D 纠正/返修方案</td><td>特定批次问题，临时改装/返修</td><td>返修方案、验证样本、风险评估；必要时偏差许可</td><td>按序列号段定向处理；返修件重新标识；不得混入新机</td><td>客户批准；供应商索赔/8D；追溯记录</td></tr></tbody></table></div><p>断点决策按四步走：定<strong>风险等级</strong>、定<strong>断点类型</strong>、算<strong>暴露与成本</strong>、定<strong>验证与回退</strong>。选序列号断点要回答“序列号哪步生成、谁绑定 BOM、MES 是否硬校验、售后能否查询”；选日期断点要回答“在制如何清、冻结窗多长、同日混批如何隔离”；选自然耗尽要回答“旧机失效率、保修与现场成本、客户能否接受”。<strong>变更后的验证</strong>还要抽检断点日前后，核对序列号、BOM、投料批次、测试记录与包装标签。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>是否有 ECR、批准记录、ECO 与 ECN；涉及客户/法规/安全的是否完成批准与评估；供应商 PCN 是否并入。</li><li>BOM、图纸、SOP、测试程序、标签、包装与 ERP/MES 是否同步；是否有旧版本“在系统中已改、现场未改”的工位。</li><li>断点规则是否明确日期/批次/序列号/组合；生效日与物理断点是否区分；序列号是否在投料时生成并绑定 BOM。</li><li>是否盘点旧料、在制、成品、在途、返修与备件；是否设冻结窗、隔离区与领料硬停。</li><li>是否计算残余暴露、返工/报废/现场改装成本与盈亏平衡失效率；是否评估安全、法规与客户停线影响。</li><li>返工/返修方案是否有验证与放行标准；返修件是否重新标识、是否可能混入新机或备件；供应商是否按日期码/批次隔离旧料，二供变更是否重新 PPAP。</li><li>售后、客服与备件计划是否收到序列号-版本对照与断点说明；现场筛选/改装是否可按序列号执行；异常时是否有回退/冻结/升级路径。</li><li>断点前后抽检是否覆盖序列号、BOM、投料批次与测试记录；变更关闭时是否更新追溯库与 Lessons Learned，并把“断点清尾”写入下一次 NPI 就绪评审。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜ISO 9001:2015 第 8.5.6 条“Control of changes（变更控制）”</strong>：组织应评审、批准变更，并在实施前验证其充分性；本文的变更分级、评审证据与断点验证与该要求一致，条款解释以标准原文为准。</li><li><strong>A｜ISO 10007:2017《Quality management — Guidelines for configuration management》</strong>：配置标识、变更控制、状态记录与审核的指南；本文的 ECR/ECO/ECN 角色、效力与追溯字段参考其思路，流程以组织程序文件为准。</li><li><strong>A｜AIAG PPAP（第 4 版）与 APQP（第 3 版）</strong>：工程变更文件、客户批准、PFMEA/控制计划更新与量产件再批准；供应商变更与内部变更的衔接应遵循客户特殊要求与现行手册。</li><li><strong>A｜IEC 62402:2019《Obsolescence management》</strong>：停产/替代/最后购买（LTB）与变更管理的框架；用于理解旧料自然耗尽与供应链生命周期的衔接，具体以标准原文为准。</li><li><strong>B｜公开的配置管理、MES 序列号追溯与工程变更实践资料（版本以发布方为准）</strong>：日期/批次/序列号效力、冻结窗、返修隔离与“序列号—BOM”绑定做法；不同 MES 功能差异较大。</li><li><strong>D｜本文算例与工程经验</strong>：每天 1,000 台、2 天制程、旧料可投 6 天、旧/新失效率 12%/0.5%、换机 480 元、返工 45 元、三套方案成本与盈亏平衡均为构造算例，不代表任何真实产品；实际决策需代入失效分布、合同与安全评估。</li></ul><p>以上来源检索与核对截至 2026-12；标准、客户要求、MES 能力与供应条件都会变化。工程变更、断点与返工/召回决策请以现行标准、合同、实测数据与变更程序为准。</p>`,34)])])}const h=n(r,[["render",e]]);export{u as __pageData,h as default};
