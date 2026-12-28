import{_ as n,o,c as a,a6 as s}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"新产品导入（NPI）与量产就绪评审：从试产放行到可承诺交付","description":"把 NPI 从“试产做出来了”推进到“能按承诺交付”：拆解 EVT/DVT/PVT/MP 的阶段门、六本账就绪证据、加权评分与红线规则，用 12 周爬坡算例说明 FPY 学习曲线、测试产能、利用率与预建缓冲如何决定交付缺口，并给出 Conditional Go 的关闭条件与检查清单。","frontmatter":{"title":"新产品导入（NPI）与量产就绪评审：从试产放行到可承诺交付","description":"把 NPI 从“试产做出来了”推进到“能按承诺交付”：拆解 EVT/DVT/PVT/MP 的阶段门、六本账就绪证据、加权评分与红线规则，用 12 周爬坡算例说明 FPY 学习曲线、测试产能、利用率与预建缓冲如何决定交付缺口，并给出 Conditional Go 的关闭条件与检查清单。","outline":[2,3]},"headers":[],"relativePath":"system/07-productization/npi-launch-readiness.md","filePath":"system/07-productization/npi-launch-readiness.md","lastUpdated":1798321525000}'),r={name:"system/07-productization/npi-launch-readiness.md"};function d(e,t,i,l,p,u){return o(),a("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">系统 · 07 产品化、质量与运营 · NPI 与量产就绪</div><h1>新产品导入（NPI）与量产就绪评审：从试产放行到可承诺交付</h1><p class="doc-lead"> 工程样机通过 DVT、试产 300 台直通率 92%、测试产能按节拍算也够，MP 第一周却只交付承诺量的 38%。问题常在于把“设计验证”误当成“量产就绪”：工装未定型、关键料无产能承诺、良率与利用率按最理想值估算。本页把 NPI 拆成阶段门、六本账、加权评分与 12 周爬坡模型，并给出 Conditional Go 的关闭条件与检查清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-PROD-NPI</span><span class="chip">维度：07 产品化、质量与运营 / 新产品导入与量产就绪</span><span class="chip">对象：NPI/项目经理、制造、测试、供应链、质量与研发团队</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>NPI 的交付承诺是“学习曲线 × 产能 × 利用率 × 供应”的乘积</strong>：PVT 直通率 92% 只代表一个时点；若 MP 初期 FPY 88%、利用率 60%，4,000 台/周的理论产能第一周只能产出约 2,112 台，低于 3,000 台周需求。</li><li><strong>就绪评审看“证据”，不看“结论”</strong>：工装验收、SOP 下发、关键料产能承诺、测试限值冻结、红线责任人与关闭日期；只有 PPT 没有证据的项，一律视为未就绪。</li><li><strong>有红线的加权分不能直接放行</strong>：75.75 分看似过线，但工艺工装 68、质量良率 65 两个红线项应压到 Conditional Go；红线未关闭就全量铺开，等于拿客户订单做试产。</li></ul></div><h2 id="工程现场-pvt-通过、产能算够-mp-第一周为何只交付-38" tabindex="-1">工程现场：PVT 通过、产能算够，MP 第一周为何只交付 38% <a class="header-anchor" href="#工程现场-pvt-通过、产能算够-mp-第一周为何只交付-38" aria-label="Permalink to &quot;工程现场：PVT 通过、产能算够，MP 第一周为何只交付 38%&quot;">​</a></h2><p>一款工业边缘网关计划从试产转量产：PVT 做了 300 台，直通率 92%，按测试节拍与两班制测算周产能约 4,000 台，客户提货需求 3,000 台/周。周会结论是“产能足够、可以 MP 放行”。量产第一周结束，客户只拿到 1,150 台，完成率 38%；第二周仍未追平。复盘发现，问题不是“测试站算错了”，而是把相互作用的变量都按最理想值填进了承诺：</p><p>第一，<strong>良率不是 92% 一直保持</strong>。PVT 的 92% 由工程、PE、SQE 驻线支持，节拍也低；MP 初期换班、新员工、料号切换、夹具磨损同时出现，FPY 回落到 88%，再按学习曲线缓慢爬升。第二，<strong>利用率不是 100%</strong>：两条测试线共用一名维护工程师，首周还要做治具验收、程序确认、抽检与异常停线，利用率只有约 60%。第三，<strong>关键料没有“产能承诺”</strong>：电源模块二供认证刚过，新供应商首批交期比样件晚两周；采购认为“有一供兜底”，制造却停线待料。第四，<strong>工装与 SOP 的红线未关闭</strong>：老化架插箱夹具少做两套，SOP 的扭矩值仍是工程版；这类问题不会在 DVT 暴露，却会在量产停线。</p><p>更隐蔽的是，<strong>“全量铺开”与“承诺交付”被混为一谈</strong>。销售按 3,000 台/周承诺，生产按稳态 4,000 台/周排产，中间没有学习曲线决定的爬坡缓冲。客户不管“第 10 周会追平”，只问“第 4 周累计能不能到 12,000 台”。按后文模型，第 4 周末累计只有 10,010 台，首次追平要等到第 10 周。项目需要的不是一句“产能够”，而是一张能解释缺口、缓冲与关闭条件的评审表。</p><h2 id="边界与概念-npi、evt-dvt-pvt、mp-与量产就绪" tabindex="-1">边界与概念：NPI、EVT/DVT/PVT、MP 与量产就绪 <a class="header-anchor" href="#边界与概念-npi、evt-dvt-pvt、mp-与量产就绪" aria-label="Permalink to &quot;边界与概念：NPI、EVT/DVT/PVT、MP 与量产就绪&quot;">​</a></h2><p><strong>NPI（New Product Introduction，新产品导入）</strong> 是把产品从开发推进到量产并可交付客户的跨职能过程，覆盖设计冻结、工艺开发、试产、工装治具、供应爬坡、测试与质量、成本与服务准备。它不是部门，而是一组阶段门（gate）和证据包，由项目经理、研发、制造、测试、SQE、采购、质量与售后共同签字。</p><p><strong>EVT</strong> 验证工程样机功能、接口与性能；<strong>DVT</strong> 用近量产的设计、工艺与物料验证余量、环境与法规预测试；<strong>PVT</strong> 在真实产线、工装、SOP、操作员与量产料下做小批量，验证工艺窗口、测试覆盖、良率与产能；<strong>MP（Mass Production）</strong> 才是持续按承诺交付。<strong>PRR（Production Readiness Review，量产就绪评审）</strong> 在 PVT 后、MP 放量前决定 Go、Conditional Go 还是 Hold。</p><p>与相邻主题的分工：<a href="/system/01-foundations/system-lifecycle-gates.html">阶段门</a>讲通用退出条件，<a href="/system/05-verification/validation-test.html">验证与测试</a>讲 EVT/DVT/PVT 验证内容，<a href="/system/07-productization/manufacturing-test.html">制造测试</a>讲测试站与限值，<a href="/system/07-productization/sqe-ppap.html">SQE 与 PPAP</a>讲供应商过程批准；本页专注<strong>把证据组织成可放行、可承诺、可追责的就绪决策</strong>。</p><div class="table-wrap"><table class="data"><caption>表 1 · NPI 六本账：就绪评审的证据、参考线与常见“假就绪”（条件：以电子整机为例，参考线须按产品复杂度、客户合同与风险等级校准）</caption><thead><tr><th>账本</th><th>必须给出的证据</th><th>放行参考线</th><th>常见“假就绪”</th></tr></thead><tbody><tr><td>设计冻结与变更</td><td>受控 BOM 与图纸版本、未关闭 ECN 清单、偏差许可、关键特性清单</td><td>无影响量产的高等级开口项；ECN 有断点与批次</td><td>口头冻结，BOM 与现场 SOP 不同版</td></tr><tr><td>工艺与工装</td><td>PFMEA、控制计划、工装治具验收记录、扭矩/压装/点胶参数窗口、SOP 与培训记录</td><td>关键工位 CPK 达标或防错验证通过；工装≥2 套且寿命验证</td><td>手工样机夹具；操作员凭经验</td></tr><tr><td>供应与来料</td><td>关键料二供认证、产能承诺函、交期与安全库存、PPAP 状态、批次追溯字段</td><td>关键料无单点；覆盖爬坡峰值，含 2 周波动缓冲</td><td>样件到货当量产料；口头保供</td></tr><tr><td>测试与产能</td><td>测试程序版本、限值与 guardband、机台相关性、UTS/老化架数量、OEE 与换线时间</td><td>峰值需求下 ≥1.2 倍余量；关键测试站有备份</td><td>理论节拍当产能；忽略维护与返修</td></tr><tr><td>质量与良率</td><td>PVT FPY/RTY、缺陷 Pareto、老化/环境抽检、不合格品隔离、直通率学习计划</td><td>PVT FPY 达到目标或差距有 2 周内关闭计划；无批次性缺陷</td><td>挑好做的 300 台算良率；返修未回算</td></tr><tr><td>成本与服务</td><td>量产成本 roll-up、模具/NRE 摊销、包装物流、备件与 RMA 准备、维修手册</td><td>实际成本不高于目标 5%；服务与备件就绪</td><td>只算 BOM 单价，不算损耗、返修与运费</td></tr></tbody></table></div><h2 id="可运行-demo-就绪评分与-12-周爬坡交付推演" tabindex="-1">可运行 Demo：就绪评分与 12 周爬坡交付推演 <a class="header-anchor" href="#可运行-demo-就绪评分与-12-周爬坡交付推演" aria-label="Permalink to &quot;可运行 Demo：就绪评分与 12 周爬坡交付推演&quot;">​</a></h2><p>模型假设：周需求 3,000 台；测试与包装瓶颈在 100% 利用率下为 4,000 台/周；FPY 从 88% 按学习曲线升向 97%，每周与上限的差距乘 0.55；利用率从 60% 经 6 周升到 90%；周供给 = 4,000 × 利用率 × FPY（取整）。合同要求第 4 周末累计交付不少于 12,000 台。脚本把就绪评分、红线规则、基线 12 周与三种补救情景放在一起。运行环境为 Python 3，保存为 <code>npi_ramp.py</code> 后执行 <code>python npi_ramp.py</code>；数字均为构造算例。</p><pre><code># npi_ramp.py -- 量产就绪评分与 12 周爬坡交付推演（构造算例）
dims = [
    (&quot;设计冻结与变更&quot;, 0.20, 86, False),
    (&quot;工艺与工装&quot;, 0.20, 68, True),
    (&quot;供应与来料&quot;, 0.20, 79, False),
    (&quot;测试与产能&quot;, 0.15, 82, False),
    (&quot;质量与良率&quot;, 0.15, 65, True),
    (&quot;成本与服务&quot;, 0.10, 71, False),
]
score = sum(w * s for _, w, s, _ in dims)
red = [(n, s) for n, _, s, flag in dims if flag]
decision = &quot;Go&quot; if (not red and score &gt;= 80) else (&quot;Hold&quot; if score &lt; 70 else &quot;Conditional Go&quot;)
print(&quot;一、量产就绪评分（红线：单项低于 70 即阻断）&quot;)
print(f&quot;  加权得分 = {score:.2f}/100&quot;)
print(f&quot;  红线项   = {&#39;, &#39;.join(f&#39;{n}({s})&#39; for n, s in red)}&quot;)
print(f&quot;  评分决策 = {decision}（须 10 天内关闭红线项，否则 Hold）&quot;)

CAP = 4000          # 100% 利用率下每周可测试/包装的整机数
DEMAND = 3000       # 客户每周提货需求
WEEKS = 12
need = 12000        # 合同承诺：第 4 周结束前累计交付不少于 12000 台


def fpy(w, shift=0):
    return 0.97 - 0.09 * 0.55 ** (w + shift)


def util(w, boost=False):
    if boost and w &lt; 4:
        return 0.82 + 0.08 * w / 3
    return 0.60 + 0.30 * min(w, 6) / 6


def simulate(shift=0, prebuild=0, boost=False):
    cum_s = prebuild
    cum_d = 0
    max_gap = 0
    catch = None
    rows = []
    for w in range(WEEKS):
        s = round(CAP * util(w, boost) * fpy(w, shift))
        cum_s += s
        cum_d += DEMAND
        gap = cum_d - cum_s
        max_gap = max(max_gap, gap)
        if catch is None and gap &lt;= 0:
            catch = w + 1
        rows.append((w + 1, fpy(w, shift), util(w, boost), s, cum_s, gap))
    return rows, max_gap, catch


rows, max_gap, catch = simulate()
print(&quot;\\n二、基线：FPY 从 88% 学习到 97%，利用率 60%→90%，无预建&quot;)
print(&quot;  周  FPY    利用率  当周供给  累计供给  累计缺口(需求-供给)&quot;)
for w, y, u, s, cs, gap in rows:
    print(f&quot;  {w:&gt;2}  {y*100:5.1f}%  {u*100:5.1f}%  {s:&gt;6}    {cs:&gt;6}    {gap:&gt;6}&quot;)
print(f&quot;  累计最大缺口 = {max_gap} 台；首次追平 = 第 {catch} 周&quot;)
cum4 = rows[3][4]
print(f&quot;  第 4 周末累计供给 {cum4} 台，合同要求 {need} 台，缺口 {max(0, need-cum4)} 台&quot;)

print(&quot;\\n三、三种补救情景&quot;)
for label, shift, pre, boost in (
    (&quot;工装提前 2 周，学习曲线前移&quot;, 2, 0, False),
    (&quot;前 4 周加开一个班（利用率 82%→90%）&quot;, 0, 0, True),
    (&quot;预建 1600 台缓冲&quot;, 0, 1600, False),
):
    r, mg, ct = simulate(shift, pre, boost)
    print(f&quot;  {label}：最大缺口 {mg} 台；第 4 周末累计 {r[3][4]} 台；首次追平 第 {ct} 周&quot;)
    print(&quot;    第 6 周累计供给 =&quot;, r[5][4], &quot;台；第 12 周累计供给 =&quot;, r[11][4], &quot;台&quot;)
</code></pre><p>运行脚本，实际输出如下（Python 3.12）：</p><pre><code>一、量产就绪评分（红线：单项低于 70 即阻断）
  加权得分 = 75.75/100
  红线项   = 工艺与工装(68), 质量与良率(65)
  评分决策 = Conditional Go（须 10 天内关闭红线项，否则 Hold）

二、基线：FPY 从 88% 学习到 97%，利用率 60%→90%，无预建
  周  FPY    利用率  当周供给  累计供给  累计缺口(需求-供给)
   1   88.0%   60.0%    2112      2112       888
   2   92.0%   65.0%    2393      4505      1495
   3   94.3%   70.0%    2640      7145      1855
   4   95.5%   75.0%    2865     10010      1990
   5   96.2%   80.0%    3078     13088      1912
   6   96.5%   85.0%    3283     16371      1629
   7   96.8%   90.0%    3483     19854      1146
   8   96.9%   90.0%    3487     23341       659
   9   96.9%   90.0%    3489     26830       170
  10   97.0%   90.0%    3491     30321      -321
  11   97.0%   90.0%    3491     33812      -812
  12   97.0%   90.0%    3492     37304     -1304
  累计最大缺口 = 1990 台；首次追平 = 第 10 周
  第 4 周末累计供给 10010 台，合同要求 12000 台，缺口 1990 台

三、三种补救情景
  工装提前 2 周，学习曲线前移：最大缺口 1665 台；第 4 周末累计 10335 台；首次追平 第 9 周
    第 6 周累计供给 = 16724 台；第 12 周累计供给 = 37671 台
  前 4 周加开一个班（利用率 82%→90%）：最大缺口 114 台；第 4 周末累计 12734 台；首次追平 第 2 周
    第 6 周累计供给 = 19095 台；第 12 周累计供给 = 40028 台
  预建 1600 台缓冲：最大缺口 390 台；第 4 周末累计 11610 台；首次追平 第 1 周
    第 6 周累计供给 = 17971 台；第 12 周累计供给 = 38904 台
</code></pre><p>这组输出给出四条结论。第一，<strong>评分必须带红线</strong>：75.75 分若按“75 分过线”会误判为 Go，但工艺工装 68、质量良率 65 未过红线，只能是 Conditional Go；加权分适合排资源，不适合掩盖单点风险。第二，<strong>第 4 周的缺口来自“学习 + 爬坡”而非“产能不足”</strong>：100% 产能 4,000 台/周高于需求，但第 4 周实际供给仅 2,865 台，累计缺 1,990 台，第 10 周才追平，合同交付早已违约。第三，<strong>工装提前 2 周只把缺口降到 1,665 台</strong>，学习曲线前移补不上早期利用率低的坑；“前 4 周加开一个班”把最大缺口压到 114 台、第 4 周末累计 12,734 台；预建 1,600 台缓冲也能压到 390 台，但占用现金且有过期风险。第四，<strong>交付承诺看累计曲线最低点，不看期末总量</strong>：基线 12 周累计 37,304 台，总量未必少，但客户按周提货，前 4 周的缺口会触发违约、插单与信誉损失。</p><p>模型边界：真实爬坡不会严格按 0.55 的指数收敛，FPY 可能因来料、变更或测试程序更新而回退；利用率损失还包括换线、停线、返修复测与抽检；按周汇总会平滑日间波动。应用 PVT 数据校准初始 FPY、学习速度、利用率与产能，并做悲观/基准/乐观三档。</p><h2 id="失效反例-把-试产通过-当-量产放行-的三条路径" tabindex="-1">失效反例：把“试产通过”当“量产放行”的三条路径 <a class="header-anchor" href="#失效反例-把-试产通过-当-量产放行-的三条路径" aria-label="Permalink to &quot;失效反例：把“试产通过”当“量产放行”的三条路径&quot;">​</a></h2><p><strong>路径一：用工程条件跑出的良率做承诺。</strong> 某项目 PVT 的 92% 由 PE 和研发驻线、用挑过的料、只做白班得来；转 MP 后新员工与夜班上线，FPY 掉到 85%，返修工位成为瓶颈。根因是把“试产条件下的一次结果”当成“量产条件下的过程能力”，未写明班次、操作员与料批。验证方法：PVT 用至少两个班次、不同操作员、量产料与工装跑 2~3 个批次，报告 FPY 批次间波动；未达标项给出学习曲线与关闭证据。</p><p><strong>路径二：只审“有没有”，不审“能不能撑住峰值”。</strong> 工装清单上“老化架 6 套”看似齐全，但漏算老化后复测、抽检样机占用、换型清洗与维修；测试站成为瓶颈，周供给比计划少 20%。验证方法：对瓶颈工位用“可用时间 × OEE × 良率”算产能，把老化、抽检、返修与停线计入；评审前做一次 4 小时以上连续压力试跑（line trial），记录实际节拍与停线原因。</p><p><strong>路径三：关键料的“二供认证”被当成“供应就绪”。</strong> 二供通过样件认证，但量产交期、模具产能、二级物料分供方未锁定；切换时出现 2 周断料。验证方法：对每个关键料建立“认证状态 × 产能承诺 × 当前交期 × 安全库存 × 变更通知”五格表，要求≥2 个可用来源，且至少一个覆盖 2 周以上峰值；单一来源要有 LTB、备料或替代方案。</p><aside class="callout warn"><div class="callout-title">口径提醒</div><p>“MP 就绪”不等于“风险清零”。评审要允许有条件的风险，但必须写清：哪一条风险、影响哪些工位/批次/客户、用什么证据、谁负责、何时关闭、关闭前允许到什么范围（例如只发 A 客户、只做 1 条线、只允许白班）。没有边界与到期日的“有条件通过”，最后都会变成默认放行。</p></aside><h2 id="决策表-go、conditional-go、hold-与-re-plan" tabindex="-1">决策表：Go、Conditional Go、Hold 与 Re-plan <a class="header-anchor" href="#决策表-go、conditional-go、hold-与-re-plan" aria-label="Permalink to &quot;决策表：Go、Conditional Go、Hold 与 Re-plan&quot;">​</a></h2><div class="table-wrap"><table class="data"><caption>表 2 · 量产就绪评审的四种结论与关闭条件（条件：示例门槛，实际按产品安全等级、客户合同与组织风险偏好设定）</caption><thead><tr><th>结论</th><th>触发条件</th><th>允许动作</th><th>关闭/升级条件</th></tr></thead><tbody><tr><td>Go</td><td>加权分 ≥80；无红线；六本账证据齐全；爬坡峰值下产能 ≥1.2 倍</td><td>按计划全量爬坡；按周复盘 FPY/交付</td><td>周度跟踪；FPY 或交付连续 2 周低于计划触发复查</td></tr><tr><td>Conditional Go</td><td>总分 70~80，或 1~2 项红线，且有关闭证据与明确期限（如 10 天）</td><td>限定线别、班次、客户或批量试销；不得同时全量铺开</td><td>到期逐项验证；任一红线未关闭转 Hold；关闭后可升 Go</td></tr><tr><td>Hold</td><td>总分低于 70，或红线 ≥3 项，或存在安全/认证/关键料断点</td><td>冻结交付承诺；保留样品与工程支持；重排计划</td><td>重新评审；必须提交根因、措施与新证据</td></tr><tr><td>Re-plan</td><td>客户交期不可变，但产能/供应/工装短期无法补齐</td><td>与客户重谈分批交付、替换配置或推迟上市</td><td>新承诺须与爬坡模型、缓冲和合同条款一致</td></tr></tbody></table></div><p>从 Demo 看，合理动作不是“全量 MP”，而是<strong>Conditional Go：只开白班一条线，先交付 A 客户 2 周，同时 10 天内关闭工装与质量红线</strong>；若必须按 3,000 台/周全量承诺，则前 4 周加开一个班或预建 1,600 台缓冲，并把缺口与成本写入交付风险单。预建不是“创造产能”，而是把前期可用产出提前，必须来自已通过测试的良品。加班的代价也要算：夜班良率、维护窗口与培训质量应纳入下一轮评审，否则第 1 周补上了，第 3 周仍可能掉回去。</p><h2 id="检查清单-从试产放行到量产承诺" tabindex="-1">检查清单：从试产放行到量产承诺 <a class="header-anchor" href="#检查清单-从试产放行到量产承诺" aria-label="Permalink to &quot;检查清单：从试产放行到量产承诺&quot;">​</a></h2><ol class="steps"><li><strong>确认阶段与基线</strong>：这是 PVT 的 PRR、MP 放量前复查，还是新线/新供应商再评审？客户承诺、批量与允许范围是否写明；BOM、图纸、SOP、测试程序、包装与追溯是否同版；未关闭 ECN 是否影响本批。</li><li><strong>确认良率口径</strong>：FPY、RTY 是否只统计一次通过；返修、复测、报废、待判定如何处理；PVT 是否覆盖班次、操作员与料批。</li><li><strong>确认产能不是“理论节拍”</strong>：瓶颈工位是否用“可用时间 × OEE × 良率”计算；换型、点检、抽检、老化、返修与停线是否计入；FPY 学习曲线与周度实际/计划是否有人跟踪。</li><li><strong>确认供应就绪</strong>：关键料是否有≥2 个来源、产能承诺、交期、安全库存与变更通知；二级物料与分供方是否可追溯；备件、维修手册、RMA 与包装物流是否就绪。</li><li><strong>确认工装与防错</strong>：关键工位是否完成验收与能力验证；扭矩、压装、点胶等参数是否有窗口与监控；防错是否做了“反例验证”。</li><li><strong>确认质量闸门</strong>：不合格品隔离、首件检验、巡检、老化/环境抽检与批次追溯是否可执行；是否有批次性失效或安全相关开口项。</li><li><strong>确认成本并写出结论</strong>：实际成本（含损耗、返修、运费）是否达标；选择 Go/Conditional Go/Hold/Re-plan；列明红线项、责任人、证据、期限、允许范围与升级路径；一周内复核交付与良率。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜AIAG APQP（第 3 版，2024）与 AIAG PPAP（第 4 版）</strong>：先期产品质量策划、控制计划与生产件批准框架，强调设计记录、PFMEA、控制计划、MSA 与量产放行证据；本文“六本账”参考其思路，具体要素以现行手册及客户要求为准。</li><li><strong>A｜ISO 9001:2015 / IATF 16949:2016</strong>：产品实现、过程控制与不合格输出的质量体系要求；实际认证范围与审核要求以现行标准与认证机构为准。</li><li><strong>A｜IPC-9261《In-Process DPMO and Estimated Yield for Printed Circuit Assemblies》</strong>：用 DPMO 与工序良率估算整板/整机良率的思想；本文 FPY/RTY 学习模型为简化教学，未引其具体公式。</li><li><strong>B｜Robert G. Cooper 的 Stage-Gate 研究（如 “Perspective: The Stage-Gate Idea-to-Launch Process”，Journal of Product Innovation Management，2008）与公开 NPI/爬坡实践资料</strong>：阶段门、跨职能评审、FPY 学习、利用率爬升与瓶颈产能的通用做法；门禁与放行标准需按组织调整。</li><li><strong>D｜本文算例与工程经验</strong>：4,000 台/周产能、3,000 台/周需求、88%→97% FPY、60%→90% 利用率、六项权重与红线、三种情景及所有交付缺口均为教学假设，不代表任何真实项目；真实预测需以 PVT 数据、线体试验、供应商承诺与合同条款校准。</li></ul><p>以上来源检索与核对截至 2026-12；标准版本、客户要求、工艺与供应条件都会变化。NPI 就绪评审、交付承诺与量产放行请以现行标准、合同、实测数据与公司质量体系为准；本页不构成对具体项目进度或收益的承诺。</p>`,31)])])}const g=n(r,[["render",d]]);export{c as __pageData,g as default};
