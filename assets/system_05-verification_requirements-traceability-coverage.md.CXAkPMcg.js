import{_ as o,o as n,c as e,a6 as r}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"需求追踪与覆盖率审计：双向矩阵、追溯缺口与变更影响","description":"周报写覆盖率 98%，审计却算出 75%。本文用 12 条需求、14 个测试的可运行审计 Demo，讲清需求追踪矩阵的正反双向链路、追踪存在率/验证完成率/风险加权覆盖率三种口径、孤儿测试、变更影响回归集与可签核门禁。","frontmatter":{"title":"需求追踪与覆盖率审计：双向矩阵、追溯缺口与变更影响","description":"周报写覆盖率 98%，审计却算出 75%。本文用 12 条需求、14 个测试的可运行审计 Demo，讲清需求追踪矩阵的正反双向链路、追踪存在率/验证完成率/风险加权覆盖率三种口径、孤儿测试、变更影响回归集与可签核门禁。","outline":[2,3]},"headers":[],"relativePath":"system/05-verification/requirements-traceability-coverage.md","filePath":"system/05-verification/requirements-traceability-coverage.md","lastUpdated":1798321525000}'),u={name:"system/05-verification/requirements-traceability-coverage.md"};function s(q,t,i,d,a,l){return n(),e("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">系统 · 05 验证、确认与量产 · 需求追踪与覆盖率审计</div><h1>需求追踪与覆盖率审计：双向矩阵、追溯缺口与变更影响</h1><p class="doc-lead"> 评审前周报写着“覆盖率 98%，仅 1 条待补测试”；两小时后的审计却算出验证完成率只有 75%，还有 2 个孤儿测试。差别在口径：有设计链接不等于有测试，有测试链接不等于通过，平均值也盖不住高风险缺口。本页用 12 条需求、14 个测试的矩阵，演示双向追踪、风险加权覆盖、变更影响回归集与门禁。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-VER-TRACE</span><span class="chip">维度：05 验证、确认与量产 / 需求追踪与覆盖率审计</span><span class="chip">对象：需求管理、验证计划、测试用例、变更与缺陷闭环</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>覆盖率至少有三个口径</strong>：追踪存在率（有链接）、验证完成率（链接测试全部通过且有验收判据）、风险加权验证完成率。只报一个数，等于把测了、测过了、关键项测过了混为一谈。</li><li><strong>追踪必须双向且带版本</strong>：正向为需求→设计→实现→测试→缺陷，反向为测试→需求；孤儿测试、失效链接与旧版本链接都要审计。</li><li><strong>变更影响靠追踪图扩散，但不能只靠它</strong>：需求改动经共享设计单元扩散到其他需求和测试；孤儿测试不会被选中，所以要保留固定冒烟集与接口回归集。</li></ul></div><h2 id="一、工程现场-覆盖率-98-的周报-挡不住一条未测试的安全需求" tabindex="-1">一、工程现场：覆盖率 98% 的周报，挡不住一条未测试的安全需求 <a class="header-anchor" href="#一、工程现场-覆盖率-98-的周报-挡不住一条未测试的安全需求" aria-label="Permalink to &quot;一、工程现场：覆盖率 98% 的周报，挡不住一条未测试的安全需求&quot;">​</a></h2><p>某工业控制器固件进入验证评审前，需求管理工具里有 12 条基线需求，测试团队维护 14 个用例。周报的“需求覆盖率 98%”来自工具默认视图：需求只要链接到设计单元或测试计划就算覆盖。评审前两小时，质量工程师按另一套口径重算：有测试且通过的只有 9 条，验证完成率 75.0%；A 级“固件签名校验”没有任何测试链接；A 级“过温降额与恢复”一条通过、一条失败；B 级“OTA 升级断电恢复”的测试待定；另有 2 个测试不覆盖任何需求。</p><p>复盘发现三处结构性缺口。第一，签名校验需求在迭代中期由安全评审新增，开发已实现却没有挂测试就并入基线，工具只统计“已分配设计单元”，把它算成已覆盖。第二，过温降额的失败测试被标成“已知问题待修复”，计算覆盖率时未移出分子。第三，“寄存器回环”与“72 小时随机压力”两个历史用例没有需求归属；平时一直跑，但基于追踪图选回归集时永远不会被选中。</p><p>影响也很具体：过温降额阈值误判可能在高温现场触发过流保护；签名校验缺口使 OTA 负向用例缺失；待定的断电恢复测试正落在上一轮掉电回滚的高发路径。审计给出三张清单：未闭环需求、孤儿测试、变更波及测试；评审延期一周，补测通过后才签核。</p><h2 id="二、边界与概念-追踪矩阵追踪什么、不追踪什么" tabindex="-1">二、边界与概念：追踪矩阵追踪什么、不追踪什么 <a class="header-anchor" href="#二、边界与概念-追踪矩阵追踪什么、不追踪什么" aria-label="Permalink to &quot;二、边界与概念：追踪矩阵追踪什么、不追踪什么&quot;">​</a></h2><p><strong>需求追踪矩阵（Requirements Traceability Matrix，RTM）</strong> 是把需求与设计、实现、测试、缺陷、变更连起来的证据图。最小形态是带唯一标识与版本的节点和边：需求 <code>Rxx@基线版本</code>、设计单元 <code>Dxx</code>、实现提交、测试 <code>Txx@版本</code>、执行结果（通过/失败/待定/未运行）、缺陷 <code>BUGxx</code>。需求拆分、合并、退役或测试重构都会让旧链接失效；每条链接应能回答“指向哪个版本、何时建立、最近何时核对”。</p><p>追踪至少三层：<strong>纵向</strong>从需求到设计、实现、测试与发布，回答“由什么实现、被什么证明”；<strong>横向</strong>连接同层相关项，如需求派生依赖、测试共享夹具；<strong>变更追踪</strong>记录每次修改影响的下游产物。只做“需求到测试计划”链接、不回填结果与测试版本，链接就存在而证据过期。</p><p>还要区分需求覆盖与测试覆盖。需求覆盖回答“每条需求有没有验证证据”；测试覆盖（代码行、分支、MC/DC、状态迁移、输入等价类）回答“测试集有没有打到每条路径”。两者不能互替：100% 需求有测试仍可能只测正常路径；分支覆盖 95% 也可能漏掉整条安全需求。<strong>确认（Validation）</strong> 靠现场与系统级证据回答“是不是用户真正需要的”；追踪矩阵只证明需求有验证记录，不证明需求正确。</p><h2 id="三、指标口径-同一个矩阵-为什么会算出四个数" tabindex="-1">三、指标口径：同一个矩阵，为什么会算出四个数 <a class="header-anchor" href="#三、指标口径-同一个矩阵-为什么会算出四个数" aria-label="Permalink to &quot;三、指标口径：同一个矩阵，为什么会算出四个数&quot;">​</a></h2><p>覆盖率是一族指标，要写清分母、分子与证据规则。<strong>追踪存在率</strong>只要求“至少有一个测试链接”，不要求运行过；<strong>验证完成率</strong>要求关联测试已执行通过且绑定判据；<strong>风险加权覆盖率</strong>按风险等级赋权；<strong>孤儿测试率</strong>反向统计无需求归属的测试；<strong>变更回归命中率</strong>衡量追踪选中的测试占应回归测试的比例。</p><div class="table-wrap"><table class="data"><caption>表 1 · 需求追踪与覆盖率口径（条件：版本化需求基线与带结果的测试用例；阈值按风险与标准设定，表中为 Demo 示例）</caption><thead><tr><th>指标</th><th>分子 / 分母</th><th>回答的问题</th><th>常见误用</th><th>Demo 数值</th></tr></thead><tbody><tr><td>追踪存在率</td><td>有测试链接的需求 / 基线需求</td><td>有没有安排验证</td><td>计划链接当已测</td><td>11/12 = 91.7%</td></tr><tr><td>验证完成率</td><td>全部关联测试通过的需求 / 基线需求</td><td>是否被证据闭环</td><td>待定/失败/已知问题算通过</td><td>9/12 = 75.0%</td></tr><tr><td>风险加权追踪存在率</td><td>有链接需求权重 / 总权重</td><td>高风险是否都安排验证</td><td>自定权重当安全等级</td><td>39/44 = 88.6%</td></tr><tr><td>风险加权验证完成率</td><td>已验证需求权重 / 总权重</td><td>剩余风险是否集中在关键项</td><td>平均掩盖 A 级缺口</td><td>31/44 = 70.5%</td></tr><tr><td>孤儿测试率</td><td>无需求归属的测试 / 测试总数</td><td>测试资产是否脱节</td><td>跑得多当覆盖充分</td><td>2/14 = 14.3%</td></tr><tr><td>变更回归命中率</td><td>追踪选中的相关测试 / 应回归测试</td><td>变更时回归集够不够</td><td>只选直接测试漏扩散</td><td>4 个选中，T13/T14 未选中</td></tr></tbody></table></div><p>口径之外还有<strong>粒度</strong>。需求写到“系统应安全可靠”，任何测试都能声称覆盖；粒度应细到可判定、可验证、有判据。一个测试对应十条需求，反向追踪就模糊。折中是每条需求至少一个主验证用例，关键需求拆正常、边界、异常；一个测试可关联多条需求，但要说明各自由哪个断言验证。</p><h2 id="四、可运行-demo-12-条需求、14-个测试的双向审计与变更扩散" tabindex="-1">四、可运行 Demo：12 条需求、14 个测试的双向审计与变更扩散 <a class="header-anchor" href="#四、可运行-demo-12-条需求、14-个测试的双向审计与变更扩散" aria-label="Permalink to &quot;四、可运行 Demo：12 条需求、14 个测试的双向审计与变更扩散&quot;">​</a></h2><p>脚本构造 12 条需求（含风险等级与设计单元）、14 个测试及其结果；推导需求状态，计算四种覆盖率、孤儿测试与 A 级未闭环清单，执行门禁，再对 R03 变更做影响扩散。仅用 Python 标准库，保存为 <code>trace_audit.py</code> 运行即可。</p><pre><code># trace_audit.py -- 需求追踪矩阵与覆盖率审计（构造数据，可运行）
import sys
sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
WEIGHT = {&quot;A&quot;: 5, &quot;B&quot;: 3, &quot;C&quot;: 1}
# 需求: (名称, 风险等级, 设计单元)
reqs = {
    &quot;R01&quot;: (&quot;上电自检与安全状态&quot;, &quot;A&quot;, &quot;D1&quot;),
    &quot;R02&quot;: (&quot;看门狗超时复位&quot;, &quot;A&quot;, &quot;D1&quot;),
    &quot;R03&quot;: (&quot;过温降额与恢复&quot;, &quot;A&quot;, &quot;D2&quot;),
    &quot;R04&quot;: (&quot;急停输入响应不超过 50 ms&quot;, &quot;A&quot;, &quot;D3&quot;),
    &quot;R05&quot;: (&quot;掉电配置回滚&quot;, &quot;A&quot;, &quot;D2&quot;),
    &quot;R06&quot;: (&quot;CAN 总线错误恢复&quot;, &quot;B&quot;, &quot;D2&quot;),
    &quot;R07&quot;: (&quot;固件签名校验&quot;, &quot;A&quot;, &quot;D4&quot;),
    &quot;R08&quot;: (&quot;日志落盘不阻塞&quot;, &quot;C&quot;, &quot;D5&quot;),
    &quot;R09&quot;: (&quot;OTA 升级断电恢复&quot;, &quot;B&quot;, &quot;D6&quot;),
    &quot;R10&quot;: (&quot;默认参数合法性校验&quot;, &quot;B&quot;, &quot;D4&quot;),
    &quot;R11&quot;: (&quot;低功耗待机&quot;, &quot;C&quot;, &quot;D7&quot;),
    &quot;R12&quot;: (&quot;通信超时与重试上限&quot;, &quot;B&quot;, &quot;D5&quot;),
}
# 测试: (结果, 覆盖的需求列表)
tests = {
    &quot;T01&quot;: (&quot;通过&quot;, [&quot;R01&quot;]), &quot;T02&quot;: (&quot;通过&quot;, [&quot;R02&quot;]),
    &quot;T03&quot;: (&quot;通过&quot;, [&quot;R03&quot;]), &quot;T04&quot;: (&quot;失败&quot;, [&quot;R03&quot;]),
    &quot;T05&quot;: (&quot;通过&quot;, [&quot;R04&quot;]), &quot;T06&quot;: (&quot;通过&quot;, [&quot;R05&quot;]),
    &quot;T07&quot;: (&quot;通过&quot;, [&quot;R06&quot;]), &quot;T08&quot;: (&quot;通过&quot;, [&quot;R08&quot;]),
    &quot;T09&quot;: (&quot;待定&quot;, [&quot;R09&quot;]), &quot;T10&quot;: (&quot;通过&quot;, [&quot;R10&quot;]),
    &quot;T11&quot;: (&quot;通过&quot;, [&quot;R11&quot;]), &quot;T12&quot;: (&quot;通过&quot;, [&quot;R12&quot;]),
    &quot;T13&quot;: (&quot;通过&quot;, []), &quot;T14&quot;: (&quot;通过&quot;, []),
}
req_to_tests = {r: [] for r in reqs}
for t, (_, covered) in tests.items():
    for r in covered:
        req_to_tests[r].append(t)
def status(r):
    ts = req_to_tests[r]
    if not ts:
        return &quot;未追踪&quot;
    results = [tests[t][0] for t in ts]
    if &quot;失败&quot; in results:
        return &quot;测试失败&quot;
    if &quot;待定&quot; in results:
        return &quot;待定&quot;
    return &quot;已验证&quot;
print(&quot;一、需求追踪矩阵（12 条需求 / 14 个测试；风险权重 A=5 B=3 C=1）&quot;)
print(&quot;需求 | 名称 | 等级 | 设计 | 测试 | 状态&quot;)
for r, (name, level, design) in reqs.items():
    print(f&quot;{r} | {name} | {level} | {design} | {&#39;、&#39;.join(req_to_tests[r]) or &#39;-&#39;} | {status(r)}&quot;)
total = len(reqs)
present = [r for r in reqs if req_to_tests[r]]
verified = [r for r in reqs if status(r) == &quot;已验证&quot;]
w_total = sum(WEIGHT[v[1]] for v in reqs.values())
w_present = sum(WEIGHT[reqs[r][1]] for r in present)
w_verified = sum(WEIGHT[reqs[r][1]] for r in verified)
orphans = [t for t, (_, cov) in tests.items() if not cov]
a_open = [r for r, (_, lv, _) in reqs.items() if lv == &quot;A&quot; and status(r) != &quot;已验证&quot;]
print(&quot;二、覆盖率口径对比&quot;)
print(f&quot;  追踪存在率（有至少 1 个测试链接）: {len(present)}/{total} = {len(present)/total*100:.1f}%&quot;)
print(f&quot;  验证完成率（全部链接测试通过）  : {len(verified)}/{total} = {len(verified)/total*100:.1f}%&quot;)
print(f&quot;  风险加权追踪存在率              : {w_present}/{w_total} = {w_present/w_total*100:.1f}%&quot;)
print(f&quot;  风险加权验证完成率              : {w_verified}/{w_total} = {w_verified/w_total*100:.1f}%&quot;)
print(f&quot;  孤儿测试（不覆盖任何需求）      : {&#39;、&#39;.join(orphans)} -&gt; {len(orphans)}/{len(tests)} = {len(orphans)/len(tests)*100:.1f}%&quot;)
print(f&quot;  A 级未闭环需求                  : {&#39;、&#39;.join(f&#39;{r}({status(r)})&#39; for r in a_open)}&quot;)
print(&quot;三、门禁判定（规则：A 级全部已验证；风险加权验证完成率不低于 95%；孤儿测试为 0）&quot;)
reasons = []
if a_open:
    reasons.append(f&quot;A 级未闭环 {len(a_open)} 条&quot;)
if w_verified / w_total * 100 &lt; 95.0:
    reasons.append(f&quot;风险加权验证完成率 {w_verified/w_total*100:.1f}% 低于 95%&quot;)
if orphans:
    reasons.append(f&quot;孤儿测试 {len(orphans)} 个待归类&quot;)
print(&quot;  结论: &quot; + (&quot;PASS&quot; if not reasons else &quot;FAIL（&quot; + &quot;；&quot;.join(reasons) + &quot;）&quot;))
print(&quot;四、变更影响分析：R03 需求变更&quot;)
changed = &quot;R03&quot;
design = reqs[changed][2]
direct = req_to_tests[changed]
ripple_reqs = [r for r, v in reqs.items() if v[2] == design and r != changed]
ripple_tests = sorted({t for r in ripple_reqs for t in req_to_tests[r]})
regression = sorted(set(direct) | set(ripple_tests))
print(f&quot;  变更需求 {changed} -&gt; 设计单元 {design}&quot;)
print(f&quot;  直接关联测试: {&#39;、&#39;.join(direct)}&quot;)
print(f&quot;  同设计单元的需求: {&#39;、&#39;.join(f&#39;{r}({reqs[r][0]})&#39; for r in ripple_reqs)}&quot;)
print(f&quot;  经设计单元扩散的测试: {&#39;、&#39;.join(ripple_tests) or &#39;-&#39;}&quot;)
print(f&quot;  追踪驱动回归集: {&#39;、&#39;.join(regression)}（共 {len(regression)} 个）&quot;)
print(f&quot;  未被追踪选中的测试: {&#39;、&#39;.join(sorted(set(tests) - set(regression)))}&quot;)</code></pre><p>运行脚本，实际输出如下（Python 3.12）：</p><pre><code>一、需求追踪矩阵（12 条需求 / 14 个测试；风险权重 A=5 B=3 C=1）
需求 | 名称 | 等级 | 设计 | 测试 | 状态
R01 | 上电自检与安全状态 | A | D1 | T01 | 已验证
R02 | 看门狗超时复位 | A | D1 | T02 | 已验证
R03 | 过温降额与恢复 | A | D2 | T03、T04 | 测试失败
R04 | 急停输入响应不超过 50 ms | A | D3 | T05 | 已验证
R05 | 掉电配置回滚 | A | D2 | T06 | 已验证
R06 | CAN 总线错误恢复 | B | D2 | T07 | 已验证
R07 | 固件签名校验 | A | D4 | - | 未追踪
R08 | 日志落盘不阻塞 | C | D5 | T08 | 已验证
R09 | OTA 升级断电恢复 | B | D6 | T09 | 待定
R10 | 默认参数合法性校验 | B | D4 | T10 | 已验证
R11 | 低功耗待机 | C | D7 | T11 | 已验证
R12 | 通信超时与重试上限 | B | D5 | T12 | 已验证
二、覆盖率口径对比
  追踪存在率（有至少 1 个测试链接）: 11/12 = 91.7%
  验证完成率（全部链接测试通过）  : 9/12 = 75.0%
  风险加权追踪存在率              : 39/44 = 88.6%
  风险加权验证完成率              : 31/44 = 70.5%
  孤儿测试（不覆盖任何需求）      : T13、T14 -&gt; 2/14 = 14.3%
  A 级未闭环需求                  : R03(测试失败)、R07(未追踪)
三、门禁判定（规则：A 级全部已验证；风险加权验证完成率不低于 95%；孤儿测试为 0）
  结论: FAIL（A 级未闭环 2 条；风险加权验证完成率 70.5% 低于 95%；孤儿测试 2 个待归类）
四、变更影响分析：R03 需求变更
  变更需求 R03 -&gt; 设计单元 D2
  直接关联测试: T03、T04
  同设计单元的需求: R05(掉电配置回滚)、R06(CAN 总线错误恢复)
  经设计单元扩散的测试: T06、T07
  追踪驱动回归集: T03、T04、T06、T07（共 4 个）
  未被追踪选中的测试: T01、T02、T05、T08、T09、T10、T11、T12、T13、T14</code></pre><p>先看四个数：追踪存在率 91.7%，验证完成率 75.0%，风险加权验证完成率 70.5%。追踪存在率只差 R07 一条；验证完成率把失败测试 R03 与待定 R09 移出分子；加权后进一步下降，因为未闭环的 R03、R07 是 A 级（各 5 分），R09 是 B 级（3 分），合计 13 分，占 44 分总权重的 29.5%。</p><p>孤儿测试 T13、T14 占 14.3%，未必无用但无法由追踪图管理：要么补需求归属，要么归入探索性测试与固定冒烟集。变更分析中，R03 直接关联 T03、T04，而共享设计单元 D2 的 R05、R06 使 T06、T07 也应回归，回归集从 2 个变成 4 个；T13、T14 及其余测试不会被选中。若 D2 实际影响公共定时器或总线驱动，还应下挂共享模块节点做多层扩散；D2 边界过粗时，结果只是近似最小集。</p><h2 id="五、失效反例-覆盖率被做高的六种方式" tabindex="-1">五、失效反例：覆盖率被做高的六种方式 <a class="header-anchor" href="#五、失效反例-覆盖率被做高的六种方式" aria-label="Permalink to &quot;五、失效反例：覆盖率被做高的六种方式&quot;">​</a></h2><p>审计最常见的失败不是算错百分比，而是分母和链接被改掉。一是<strong>删分母</strong>：新增需求标“不适用”或不并入基线。二是<strong>链接即覆盖</strong>：脚本从未运行、失败或断言为空。三是<strong>失败项不计</strong>：失败测试标“已知问题”，计算时当通过。四是<strong>孤儿测试不管</strong>：用例很多但与需求无映射，变更时选不中。五是<strong>陈旧链接</strong>：需求升版而测试仍链旧版。六是<strong>加权洗白</strong>：难测需求降为 C 级，或用加权平均稀释 A 级缺口。</p><div class="table-wrap"><table class="data"><caption>表 2 · 覆盖率失真的六种模式与审计动作（条件：适用于需求工具与测试工具分离或链接人工维护的团队；审计频率按质量计划确定）</caption><thead><tr><th>失真模式</th><th>表面数字</th><th>审计动作</th><th>真实风险</th></tr></thead><tbody><tr><td>删分母 / 标不适用</td><td>覆盖率 100%</td><td>比对基线与变更单；抽查“不适用”记录</td><td>新增安全需求无验证</td></tr><tr><td>链接即覆盖</td><td>追踪率 96%</td><td>核对结果状态、版本与判据；抽测链接用例</td><td>测试未运行，需求实际未验证</td></tr><tr><td>失败/待定算通过</td><td>完成率 98%</td><td>按结果重算；失败与待定单列</td><td>已知缺陷带风险进入下阶段</td></tr><tr><td>孤儿测试不归类</td><td>用例数充足</td><td>反向追溯为空者列入清单；补需求或转探索性</td><td>变更漏选，或靠全量回归兜底</td></tr><tr><td>链接指向旧版本</td><td>链接率 100%</td><td>核对需求、测试与验收判据版本</td><td>测的是旧条件</td></tr><tr><td>风险权重自定</td><td>加权覆盖 95%</td><td>等级由安全/架构/质量共同评审；A 级一票否决</td><td>高风险缺口被平均稀释</td></tr></tbody></table></div><p>这些模式常叠加。把 R07 标成“不适用（硬件已有安全启动）”，追踪存在率立刻到 100%；再补一个只检查函数被调用的桩测试，完成率也上去了，但“错误签名必须被拒绝”仍没测。审计要问的不是“有没有链接”，而是“需求被违反时哪个测试会失败、改哪行代码会触发它”。验证计划定风险与方法，矩阵让每条需求落到证据上。</p><h2 id="六、把追踪审计落到门禁-八个动作" tabindex="-1">六、把追踪审计落到门禁：八个动作 <a class="header-anchor" href="#六、把追踪审计落到门禁-八个动作" aria-label="Permalink to &quot;六、把追踪审计落到门禁：八个动作&quot;">​</a></h2><ol class="steps"><li><strong>冻结需求基线并给唯一 ID</strong>：变更走变更单；拆分、合并、退役保留旧 ID 映射，禁止靠删需求或标“不适用”改善覆盖率。</li><li><strong>每条需求至少链接一个设计单元和一个主验证用例</strong>：关键需求补边界、异常、负向用例；写明验收判据与断言。</li><li><strong>把结果与版本写进矩阵</strong>：执行结果、时间、被测版本、需求版本、证据链接；只有“通过且有判据”才进入验证完成率分子。</li><li><strong>同时报告三种覆盖率</strong>并列出 A 级未闭环清单；不允许只报一个总分。</li><li><strong>反向审计孤儿测试</strong>：每条测试有需求归属或明确分类；长期无归属的用例要评审去留。</li><li><strong>权重与门禁绑定</strong>：A 级未闭环一票否决；加权完成率设阈值；调整必须评审留痕，不能为通过门禁临时降级。</li><li><strong>变更时计算扩散回归集</strong>：沿需求→设计单元→共享模块→接口→测试扩散，再与固定冒烟集、历史缺陷回归集取并集。</li><li><strong>用缺陷反向校验追踪</strong>：现场缺陷回填需求、遗漏测试与新增回归用例；同类缺陷反复落在无测试需求上，说明粒度或方法有系统性问题。</li></ol><p>边界提醒：A/B/C 权重只是 Demo 排序工具，不等同 ASIL、SIL、DAL 或医疗软件安全分级；真实分级与证据要求须遵循适用标准与客户规范。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜ISO/IEC/IEEE 29148:2018 <em>Systems and software engineering — Life cycle processes — Requirements engineering</em></strong>（版本以 ISO/IEEE 官方发布为准）：需求属性、可验证性、追踪与变更管理要求；本文原则与该标准一致，具体条款以原文为准。</li><li><strong>A｜IEEE 1012-2016 <em>IEEE Standard for System, Software, and Hardware Verification and Validation</em></strong>（版本以 IEEE 官方发布为准）：V&amp;V 计划、完整性级别、方法与追溯证据；本文的覆盖率口径是其工程化用法。</li><li><strong>A｜RTCA DO-178C <em>Software Considerations in Airborne Systems and Equipment Certification</em></strong>（2011，版本以 RTCA 发布为准）：需求追溯、验证独立性与变更影响分析要求；机载软件应按适用等级与审定计划执行。</li><li><strong>A｜IEC 62304:2006+AMD1:2015 <em>Medical device software — Software life cycle processes</em></strong>（版本以 IEC 官方发布为准）：需求、架构、单元与系统测试的追溯要求；适用按法规核实。</li><li><strong>B｜NASA Systems Engineering Handbook（NASA/SP-2016-6105 Rev2）与 CMMI for Development V1.3 需求管理/验证过程域</strong>（版本以发布方为准）：追踪矩阵、验证证据与变更控制的一般工程实践。</li><li><strong>D｜本文构造 Demo</strong>：12 条需求、14 个测试、风险权重 5/3/1、四项覆盖率、门禁结论与 R03→D2→T06/T07 的变更扩散均为 <code>trace_audit.py</code> 的构造输入与输出，不对应任何真实产品或认证结论。</li></ul><p><strong>边界与未验证事项</strong>：本文给出需求追踪审计的方法与可复算示例，不构成功能安全或医疗法规的合规声明。权重、阈值与审计频率需按产品风险、适用标准与合同裁剪；真实项目还应把基线、测试结果、缺陷与变更单接入版本化存储，并核实链接时效。Demo 未覆盖多层接口依赖、需求拆合并的版本迁移与跨团队追踪，需按项目实际扩展数据模型后再验证。</p>`,31)])])}const g=o(u,[["render",s]]);export{c as __pageData,g as default};
