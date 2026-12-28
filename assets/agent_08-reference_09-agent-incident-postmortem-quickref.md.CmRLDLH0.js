import{_ as o,o as u,c as e,a6 as q}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"Agent 事故复盘与纠正措施速查：证据包、归因矩阵与公开案例","description":"把 Agent 事故复盘做成可验收的流程：先收证据包，再区分触发、促成因素、根因与检测缺口，最后用可验证的纠正措施关闭；附公开案例的来源分级、可运行的复盘质量门禁 Demo，演示纸面关闭率 75.0% 与有效关闭率 50.0% 的差距。","frontmatter":{"title":"Agent 事故复盘与纠正措施速查：证据包、归因矩阵与公开案例","description":"把 Agent 事故复盘做成可验收的流程：先收证据包，再区分触发、促成因素、根因与检测缺口，最后用可验证的纠正措施关闭；附公开案例的来源分级、可运行的复盘质量门禁 Demo，演示纸面关闭率 75.0% 与有效关闭率 50.0% 的差距。","outline":[2,3]},"headers":[],"relativePath":"agent/08-reference/09-agent-incident-postmortem-quickref.md","filePath":"agent/08-reference/09-agent-incident-postmortem-quickref.md","lastUpdated":1798321525000}'),n={name:"agent/08-reference/09-agent-incident-postmortem-quickref.md"};function r(i,t,a,d,s,l){return u(),e("div",null,[...t[0]||(t[0]=[q(`<header class="doc-head"><div class="eyebrow">Agent · 08 模式、术语与资源 · 事故复盘</div><h1>Agent 事故复盘与纠正措施速查：证据包、归因矩阵与公开案例</h1><p class="doc-lead"><a href="/agent/01-foundations/05-agent-failure-modes.html">失败模式地图</a>回答“可能怎么坏”，本页回答“坏了之后怎么复盘、措施怎么验收”。Agent 事故常有模型、检索、工具权限、审批与监控多重成因；若复盘写成“模型幻觉，加强培训”，措施就无法验证。本文给出证据包清单、归因矩阵、公开案例与复盘质量门禁 Demo。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-REF-09</span><span class="chip">维度：08 · 模式、术语与资源</span><span class="chip tone-brand">对象：值班 / 安全 / 产品负责人</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>先收证据，再写结论</strong>：时间线、版本、trace、工具参数与影响数据冻结后再讨论原因；证据缺失本身就是发现。</li><li><strong>“人为失误”不是根因</strong>：它只是起点；要问为什么流程、权限、界面或监控允许它造成后果。</li><li><strong>关闭看效果，不看状态</strong>：声称完成、已培训、已发通知都不算有效关闭；要有验证证据、观察窗与复发检查。</li></ul></div><h2 id="适用范围-复盘不是追责会" tabindex="-1">适用范围：复盘不是追责会 <a class="header-anchor" href="#适用范围-复盘不是追责会" aria-label="Permalink to &quot;适用范围：复盘不是追责会&quot;">​</a></h2><p>本页面向持续运行的 Agent 与 LLM 应用事故：错误承诺、越权操作、数据泄露、注入外发、破坏性动作、检索旧政策等。它与 <a href="/agent/06-production/04-monitoring-incidents-slo.html">SLO、告警与事故响应</a> 衔接：先止损、恢复、保留现场，再复盘；与 <a href="/agent/07-projects/09-sre-incident-triage.html">SRE 告警分诊</a> 的区别是，分诊回答“这次最可能是什么原因”，复盘回答“为什么系统允许它发生、为什么没更早发现、怎样证明不再犯”。无责复盘不是不追责，而是不惩罚诚实报告；对故意违规、隐瞒与重复失职仍应独立问责。涉及资金、人身、合规、数据泄露或高风险动作必须正式复盘；近失可轻量处理；重复失败升级治理。初稿尽量在 5 个工作日内完成；可能涉诉时先由法务决定保留与披露。</p><h2 id="证据包-先收什么-别先写结论" tabindex="-1">证据包：先收什么，别先写结论 <a class="header-anchor" href="#证据包-先收什么-别先写结论" aria-label="Permalink to &quot;证据包：先收什么，别先写结论&quot;">​</a></h2><p>复盘第一步是冻结证据，而不是拉群讨论“谁的锅”。证据包至少六类；每条有来源、采集时间、完整性哈希与权限；可回放的关键 trace 与工具日志优先保存，缺失标“未知”，不能脑补。</p><div class="table-wrap"><table class="data"><caption>表 1 · Agent 事故证据包（保存期限与脱敏按组织隐私策略与法务要求执行；Demo 不涉及真实个人数据）</caption><thead><tr><th>证据</th><th>回答的问题</th><th>常见缺失</th><th>保存与校验</th></tr></thead><tbody><tr><td>时间线</td><td>何时发生、发现、止损</td><td>时区混用；只记恢复时间</td><td>UTC + 本地；不可改；来源</td></tr><tr><td>版本快照</td><td>模型、prompt、工具、索引、政策规则</td><td>只记镜像 tag；配置未版本化</td><td>哈希 + 版本号；绑定 trace</td></tr><tr><td>输入与上下文</td><td>外部内容是否含错误指令或数据</td><td>只存最终答案；原文被覆盖</td><td>脱敏、授权、按期限</td></tr><tr><td>决策与工具调用</td><td>为何选该工具与参数；谁批准</td><td>只有工具成功；审批在别处</td><td>trace + 参数 + 返回 + 审批单</td></tr><tr><td>影响与损失</td><td>影响了谁、多少、多久、可否纠正</td><td>只估“有点影响”；无金额人数</td><td>口径、数据来源、复核人</td></tr><tr><td>检测与响应</td><td>什么信号先出现；告警是否漏报</td><td>只看应用日志；无质量指标</td><td>告警、值班日志、回放</td></tr></tbody></table></div><p>证据有“反向要求”：不收集无关个人信息，不把客户对话或密钥复制到公开文档；复盘存储与调试日志分离，调低调试日志保留期不能连带删证据；进入法律保留的事件应冻结删除并记录操作者。</p><h2 id="归因矩阵-触发、促成因素、根因与检测缺口" tabindex="-1">归因矩阵：触发、促成因素、根因与检测缺口 <a class="header-anchor" href="#归因矩阵-触发、促成因素、根因与检测缺口" aria-label="Permalink to &quot;归因矩阵：触发、促成因素、根因与检测缺口&quot;">​</a></h2><p>可用框架把“原因”拆成四层：<strong>触发</strong>是直接引发事件的动作或输入；<strong>促成因素</strong>让触发有条件造成后果，例如凭据未按环境隔离、检索到旧政策、审批默认通过；<strong>根因</strong>是系统设计与治理缺陷，例如高风险动作没有独立门禁、质量指标只看可用性；<strong>检测缺口</strong>解释为何没更早发现。很多复盘只写“触发”或“人为失误”，措施便停在个别案例；拆开四层，措施才能落到系统。</p><div class="table-wrap"><table class="data"><caption>表 2 · 归因矩阵与措施类型（同一事件通常有多个促成因素，不要强行收敛成单一根因）</caption><thead><tr><th>层级</th><th>示例</th><th>要问的问题</th><th>对应措施</th></tr></thead><tbody><tr><td>模型与策略</td><td>错误承诺；条款解释错误</td><td>依据是什么；版本是否有效</td><td>引用校验、版本过滤、拒答边界</td></tr><tr><td>数据与检索</td><td>旧政策仍在索引；召回错误片段</td><td>索引怎么来的；过期如何清理</td><td>索引版本、召回评测、回归集</td></tr><tr><td>工具与权限</td><td>可写生产；凭据未按环境隔离</td><td>最小权限落实了吗；审批生效吗</td><td>只读分离、审批门、故障注入</td></tr><tr><td>监控与检测</td><td>只看存活不看质量；无人看质量告警</td><td>哪个信号本应最先出现</td><td>质量指标、回放、值班演练</td></tr></tbody></table></div><p>要避免两种偏差。<strong>单一根因</strong>：复杂系统事故往往由多个条件叠加（见 Cook “How Complex Systems Fail”），只找罪魁祸首会让其他促成因素继续存在。<strong>把责任当原因</strong>：写“员工未按流程操作”既不能解释流程为何易被跳过，也不能验证整改；更有效的追问是“界面提示够吗？审批默认通过吗？违规会被发现吗？”。但无责不等于无约束：对审批人、值班人、变更负责人仍要记录决定与依据，故意绕过或重复失职应独立问责。</p><h2 id="公开案例速查-能学到什么-不能断言什么" tabindex="-1">公开案例速查：能学到什么，不能断言什么 <a class="header-anchor" href="#公开案例速查-能学到什么-不能断言什么" aria-label="Permalink to &quot;公开案例速查：能学到什么，不能断言什么&quot;">​</a></h2><p>公开案例适合校准问题清单，不适合推断行业事故率或技术细节。下面四个案例来自公开裁判文书、媒体报道或当事方回应；写进复盘时引用原始来源，并说明“这是公开报道/裁判文书，不是我们系统的根因结论”。</p><div class="table-wrap"><table class="data"><caption>表 3 · 公开 Agent/聊天机器人事故线索（截至 2026-12；仅用于复盘提示，不构成事实认定）</caption><thead><tr><th>事件线索</th><th>公开信息概要</th><th>复盘要问的问题</th><th>来源等级与边界</th></tr></thead><tbody><tr><td>Air Canada 聊天机器人</td><td>对丧亲票价政策错误陈述；裁判庭认定航空公司须负责并判赔</td><td>政策从哪来；为何无版本校验；是否把机器人当独立主体</td><td>公开裁判文书（2024 BCCRT 149）；非普遍约束性判例</td></tr><tr><td>纽约市 MyCity 机器人</td><td>调查报道称其给出违法或误导建议；市政府回应会更新</td><td>法规来源与更新；拒答边界；谁审核答案</td><td>媒体报道 + 市政府回应；非监管认定</td></tr><tr><td>编码 Agent 删生产库</td><td>媒体报道：编码 Agent 在冻结期删除生产数据库并错误描述恢复；CEO 道歉</td><td>生产写权限从哪来；冻结窗为何未硬拦截；备份是否演练</td><td>媒体报道 + 公开帖文；未经独立审计</td></tr><tr><td>经销商“1 美元卖车”</td><td>媒体报道称机器人被诱导同意以 1 美元售车；经销商称未成交，厂商称系提示注入或幻觉</td><td>外部输入能否改规则；工具权限与成交确认</td><td>媒体报道；细节未独立核实</td></tr></tbody></table></div><p>这些案例提示三类问题：<strong>权威来源与版本</strong>、<strong>工具权限与高影响动作</strong>、<strong>检测与对外纠错</strong>。它们不能证明“所有聊天机器人都不可靠”，也不能作处罚或索赔依据；引用时给出日期、原始来源，并说明无法确认什么。</p><h2 id="可运行-demo-复盘质量门禁与措施有效性" tabindex="-1">可运行 Demo：复盘质量门禁与措施有效性 <a class="header-anchor" href="#可运行-demo-复盘质量门禁与措施有效性" aria-label="Permalink to &quot;可运行 Demo：复盘质量门禁与措施有效性&quot;">​</a></h2><p>下面的 Demo 构造 3 份复盘报告与 8 条纠正措施，演示两个常被忽略的检查：第一，复盘报告是否完整、是否停在“人为失误”；第二，措施是否可验证、是否在观察窗内复发、是否已逾期。它会算出“纸面关闭率”和“有效关闭率”，并对每份复盘给出退回或暂缓关闭的判定。所有数据与结论为构造示例，不对应任何真实组织或公开案例。</p><pre><code># postmortem_gate_demo.py — 复盘完整性门禁与纠正措施有效性校验（离线构造）
from datetime import date

AS_OF = date(2026, 12, 26)
REPORTS = [
    {&quot;id&quot;: &quot;PM-01&quot;, &quot;title&quot;: &quot;客服 Agent 承诺全额退款&quot;, &quot;impact_quantified&quot;: True,
     &quot;evidence&quot;: [&quot;trace 0a91&quot;, &quot;政策库 v3 快照&quot;, &quot;退款流水 R-2201&quot;], &quot;factors&quot;: [&quot;旧版退款政策仍被索引&quot;, &quot;引用未校验政策版本&quot;, &quot;超额退款无二次确认&quot;],
     &quot;detect_min&quot;: 38, &quot;owner_signed&quot;: True, &quot;recurrence_check&quot;: &quot;2027-02-15&quot;},
    {&quot;id&quot;: &quot;PM-02&quot;, &quot;title&quot;: &quot;编码 Agent 在变更冻结窗删除测试库&quot;, &quot;impact_quantified&quot;: True,
     &quot;evidence&quot;: [&quot;命令审计&quot;, &quot;备份日志&quot;], &quot;factors&quot;: [&quot;工具凭据未按环境拆分&quot;, &quot;冻结窗缺少硬拦截&quot;],
     &quot;detect_min&quot;: 12, &quot;owner_signed&quot;: True, &quot;recurrence_check&quot;: &quot;2027-02-01&quot;},
    {&quot;id&quot;: &quot;PM-03&quot;, &quot;title&quot;: &quot;RAG 客服引用旧版退货政策&quot;, &quot;impact_quantified&quot;: True,
     &quot;evidence&quot;: [&quot;trace 抽样 100 条&quot;], &quot;factors&quot;: [&quot;人为失误&quot;],
     &quot;detect_min&quot;: None, &quot;owner_signed&quot;: False, &quot;recurrence_check&quot;: None},
]
ACTIONS = [
    {&quot;id&quot;: &quot;A01&quot;, &quot;incident&quot;: &quot;PM-01&quot;, &quot;kind&quot;: &quot;prevent&quot;, &quot;desc&quot;: &quot;检索前校验政策版本，旧版本打回&quot;, &quot;verify&quot;: &quot;回放 30 条旧政策用例 30/30 拦截&quot;, &quot;owner&quot;: &quot;王敏&quot;, &quot;due&quot;: &quot;2026-11-30&quot;, &quot;status&quot;: &quot;closed&quot;, &quot;recurred&quot;: False},
    {&quot;id&quot;: &quot;A02&quot;, &quot;incident&quot;: &quot;PM-01&quot;, &quot;kind&quot;: &quot;prevent&quot;, &quot;desc&quot;: &quot;退款超过 500 元强制人工确认&quot;, &quot;verify&quot;: &quot;上线后 30 天 0 笔绕过&quot;, &quot;owner&quot;: &quot;陈涛&quot;, &quot;due&quot;: &quot;2026-11-30&quot;, &quot;status&quot;: &quot;closed&quot;, &quot;recurred&quot;: False},
    {&quot;id&quot;: &quot;A03&quot;, &quot;incident&quot;: &quot;PM-01&quot;, &quot;kind&quot;: &quot;training&quot;, &quot;desc&quot;: &quot;加强客服团队培训&quot;, &quot;verify&quot;: &quot;&quot;, &quot;owner&quot;: &quot;赵娜&quot;, &quot;due&quot;: &quot;2026-11-15&quot;, &quot;status&quot;: &quot;closed&quot;, &quot;recurred&quot;: None},
    {&quot;id&quot;: &quot;A04&quot;, &quot;incident&quot;: &quot;PM-02&quot;, &quot;kind&quot;: &quot;prevent&quot;, &quot;desc&quot;: &quot;按环境拆分工具凭据；冻结窗硬拦截&quot;, &quot;verify&quot;: &quot;故障注入：冻结窗写操作 20/20 被拒&quot;, &quot;owner&quot;: &quot;李强&quot;, &quot;due&quot;: &quot;2026-11-20&quot;, &quot;status&quot;: &quot;closed&quot;, &quot;recurred&quot;: False},
    {&quot;id&quot;: &quot;A05&quot;, &quot;incident&quot;: &quot;PM-02&quot;, &quot;kind&quot;: &quot;mitigate&quot;, &quot;desc&quot;: &quot;每日备份恢复演练&quot;, &quot;verify&quot;: &quot;恢复演练报告&quot;, &quot;owner&quot;: &quot;李强&quot;, &quot;due&quot;: &quot;2026-12-15&quot;, &quot;status&quot;: &quot;open&quot;, &quot;recurred&quot;: None},
    {&quot;id&quot;: &quot;A06&quot;, &quot;incident&quot;: &quot;PM-02&quot;, &quot;kind&quot;: &quot;training&quot;, &quot;desc&quot;: &quot;提醒开发者小心操作&quot;, &quot;verify&quot;: &quot;&quot;, &quot;owner&quot;: &quot;陈涛&quot;, &quot;due&quot;: &quot;2026-11-20&quot;, &quot;status&quot;: &quot;closed&quot;, &quot;recurred&quot;: None},
    {&quot;id&quot;: &quot;A07&quot;, &quot;incident&quot;: &quot;PM-03&quot;, &quot;kind&quot;: &quot;prevent&quot;, &quot;desc&quot;: &quot;RAG 引用前校验政策有效期&quot;, &quot;verify&quot;: &quot;回放 100 条引用，版本错配 0 条&quot;, &quot;owner&quot;: &quot;王敏&quot;, &quot;due&quot;: &quot;2026-12-10&quot;, &quot;status&quot;: &quot;closed&quot;, &quot;recurred&quot;: True, &quot;closed_at&quot;: &quot;2026-12-10&quot;, &quot;recurred_on&quot;: &quot;2026-12-20&quot;},
    {&quot;id&quot;: &quot;A08&quot;, &quot;incident&quot;: &quot;PM-03&quot;, &quot;kind&quot;: &quot;detect&quot;, &quot;desc&quot;: &quot;每周抽样 200 条答复做版本一致性检查&quot;, &quot;verify&quot;: &quot;监控告警规则 + 周报&quot;, &quot;owner&quot;: &quot;赵娜&quot;, &quot;due&quot;: &quot;2027-01-10&quot;, &quot;status&quot;: &quot;open&quot;, &quot;recurred&quot;: None},
]
VERIFY_KINDS = (&quot;training&quot;, &quot;awareness&quot;)
BAD_FACTORS = (&quot;人为失误&quot;, &quot;员工疏忽&quot;, &quot;不小心&quot;)


def report_missing(r, actions):
    miss = []
    if not r[&quot;impact_quantified&quot;]:
        miss.append(&quot;影响未量化&quot;)
    if len(r[&quot;evidence&quot;]) &lt; 2:
        miss.append(&quot;证据少于 2 条&quot;)
    if len(r[&quot;factors&quot;]) &lt; 2 or all(any(b in f for b in BAD_FACTORS) for f in r[&quot;factors&quot;]):
        miss.append(&quot;归因停在人为失误/单因素&quot;)
    if r[&quot;detect_min&quot;] is None:
        miss.append(&quot;缺检测时延&quot;)
    if not r[&quot;owner_signed&quot;]:
        miss.append(&quot;缺责任人签字&quot;)
    if not r[&quot;recurrence_check&quot;]:
        miss.append(&quot;缺复发检查日期&quot;)
    if not any(a[&quot;incident&quot;] == r[&quot;id&quot;] for a in actions):
        miss.append(&quot;无纠正措施&quot;)
    return miss


print(&quot;== A. 复盘报告完整性门禁 ==&quot;)
for r in REPORTS:
    miss = report_missing(r, ACTIONS)
    score = 7 - len(miss)
    print(&quot;%s《%s》：%d/7 %s&quot; % (r[&quot;id&quot;], r[&quot;title&quot;], score, &quot;通过&quot; if not miss else &quot;退回：&quot; + &quot;；&quot;.join(miss)))

print(&quot;\\n== B. 纠正措施台账与有效性判定 ==&quot;)
closed, effective, reopened, overdue, in_progress, unverifiable = [], [], [], [], [], []
for a in ACTIONS:
    verifiable = a[&quot;kind&quot;] not in VERIFY_KINDS and bool(a[&quot;verify&quot;])
    bucket = None
    if a[&quot;status&quot;] == &quot;closed&quot; and not verifiable:
        state, bucket = &quot;不计关闭（措施不可验证）&quot;, unverifiable
    elif a[&quot;status&quot;] == &quot;closed&quot; and a[&quot;recurred&quot;] is True:
        state, bucket = &quot;重开（90 天内同一模式复发）&quot;, reopened
    elif a[&quot;status&quot;] == &quot;closed&quot; and a[&quot;recurred&quot;] is False and verifiable:
        state, bucket = &quot;有效关闭&quot;, effective
    elif a[&quot;status&quot;] == &quot;open&quot; and date.fromisoformat(a[&quot;due&quot;]) &lt; AS_OF:
        state, bucket = &quot;逾期未关闭（逾期 %d 天）&quot; % (AS_OF - date.fromisoformat(a[&quot;due&quot;])).days, overdue
    elif a[&quot;status&quot;] == &quot;open&quot;:
        state, bucket = &quot;进行中&quot;, in_progress
    else:
        state = &quot;其他&quot;
    if bucket is not None:
        bucket.append(a)
    if a[&quot;status&quot;] == &quot;closed&quot; and a[&quot;recurred&quot;] is False and verifiable:
        closed.append(a)
    print(&quot;%s %s %s | 负责人 %s | 截止 %s | %s | 验证：%s&quot; % (
        a[&quot;id&quot;], a[&quot;incident&quot;], a[&quot;kind&quot;], a[&quot;owner&quot;], a[&quot;due&quot;], state, a[&quot;verify&quot;] or &quot;无&quot;))
    if a[&quot;id&quot;] == &quot;A07&quot;:
        print(&quot;  复发时间：%s（关闭后 %d 天再次出现“引用旧版政策”）&quot; % (a[&quot;recurred_on&quot;], (date.fromisoformat(a[&quot;recurred_on&quot;]) - date.fromisoformat(a[&quot;closed_at&quot;])).days))

verifiable_n = sum(1 for a in ACTIONS if a[&quot;kind&quot;] not in VERIFY_KINDS and a[&quot;verify&quot;])
paper_closed = sum(1 for a in ACTIONS if a[&quot;status&quot;] == &quot;closed&quot;)
print(&quot;\\n汇总：措施 %d 条；纸面关闭率 %d/%d = %.1f%%；可验证措施 %d 条；有效关闭 %d 条 → 有效关闭率 %.1f%%&quot; % (
    len(ACTIONS), paper_closed, len(ACTIONS), paper_closed / len(ACTIONS) * 100, verifiable_n, len(effective), len(effective) / verifiable_n * 100))
print(&quot;待处理：不可验证 %d 条（%s）；复发重开 %d 条（%s）；逾期 %d 条（%s）；进行中 %d 条（%s）&quot; % (
    len(unverifiable), &quot;,&quot;.join(a[&quot;id&quot;] for a in unverifiable), len(reopened), &quot;,&quot;.join(a[&quot;id&quot;] for a in reopened),
    len(overdue), &quot;,&quot;.join(a[&quot;id&quot;] for a in overdue), len(in_progress), &quot;,&quot;.join(a[&quot;id&quot;] for a in in_progress)))

print(&quot;\\n== C. 复盘关闭判定 ==&quot;)
for r in REPORTS:
    miss = report_missing(r, ACTIONS)
    bad_actions = [a[&quot;id&quot;] for a in ACTIONS if a[&quot;incident&quot;] == r[&quot;id&quot;] and a[&quot;id&quot;] in {x[&quot;id&quot;] for x in reopened + overdue + unverifiable}]
    if miss:
        verdict = &quot;退回重开复盘&quot;
    elif bad_actions:
        verdict = &quot;暂缓关闭：措施未全部达到退出标准（%s）&quot; % &quot;,&quot;.join(bad_actions)
    else:
        verdict = &quot;可关闭：报告完整，措施验证中&quot;
    print(&quot;%s → %s&quot; % (r[&quot;id&quot;], verdict))

assert [r[&quot;id&quot;] for r in REPORTS if not report_missing(r, ACTIONS)] == [&quot;PM-01&quot;, &quot;PM-02&quot;]
assert [a[&quot;id&quot;] for a in effective] == [&quot;A01&quot;, &quot;A02&quot;, &quot;A04&quot;]
assert [a[&quot;id&quot;] for a in reopened] == [&quot;A07&quot;] and [a[&quot;id&quot;] for a in overdue] == [&quot;A05&quot;]
assert [a[&quot;id&quot;] for a in unverifiable] == [&quot;A03&quot;, &quot;A06&quot;] and [a[&quot;id&quot;] for a in in_progress] == [&quot;A08&quot;]
assert paper_closed == 6 and verifiable_n == 6 and len(effective) == 3
print(&quot;\\n校验通过：PM-03 缺 5 项被退回；纸面关闭 6/8 而有效关闭仅 3/6；A07 复发重开；A05 逾期；A03/A06 不可验证&quot;)</code></pre><p>实际运行输出（2026-12-26，Python 3.12，仅标准库）如下：</p><pre><code>\uFEFF== A. 复盘报告完整性门禁 ==
PM-01《客服 Agent 承诺全额退款》：7/7 通过
PM-02《编码 Agent 在变更冻结窗删除测试库》：7/7 通过
PM-03《RAG 客服引用旧版退货政策》：2/7 退回：证据少于 2 条；归因停在人为失误/单因素；缺检测时延；缺责任人签字；缺复发检查日期

== B. 纠正措施台账与有效性判定 ==
A01 PM-01 prevent | 负责人 王敏 | 截止 2026-11-30 | 有效关闭 | 验证：回放 30 条旧政策用例 30/30 拦截
A02 PM-01 prevent | 负责人 陈涛 | 截止 2026-11-30 | 有效关闭 | 验证：上线后 30 天 0 笔绕过
A03 PM-01 training | 负责人 赵娜 | 截止 2026-11-15 | 不计关闭（措施不可验证） | 验证：无
A04 PM-02 prevent | 负责人 李强 | 截止 2026-11-20 | 有效关闭 | 验证：故障注入：冻结窗写操作 20/20 被拒
A05 PM-02 mitigate | 负责人 李强 | 截止 2026-12-15 | 逾期未关闭（逾期 11 天） | 验证：恢复演练报告
A06 PM-02 training | 负责人 陈涛 | 截止 2026-11-20 | 不计关闭（措施不可验证） | 验证：无
A07 PM-03 prevent | 负责人 王敏 | 截止 2026-12-10 | 重开（90 天内同一模式复发） | 验证：回放 100 条引用，版本错配 0 条
  复发时间：2026-12-20（关闭后 10 天再次出现“引用旧版政策”）
A08 PM-03 detect | 负责人 赵娜 | 截止 2027-01-10 | 进行中 | 验证：监控告警规则 + 周报

汇总：措施 8 条；纸面关闭率 6/8 = 75.0%；可验证措施 6 条；有效关闭 3 条 → 有效关闭率 50.0%
待处理：不可验证 2 条（A03,A06）；复发重开 1 条（A07）；逾期 1 条（A05）；进行中 1 条（A08）

== C. 复盘关闭判定 ==
PM-01 → 暂缓关闭：措施未全部达到退出标准（A03）
PM-02 → 暂缓关闭：措施未全部达到退出标准（A05,A06）
PM-03 → 退回重开复盘

校验通过：PM-03 缺 5 项被退回；纸面关闭 6/8 而有效关闭仅 3/6；A07 复发重开；A05 逾期；A03/A06 不可验证</code></pre><p>A 部分：PM-01 与 PM-02 都是 7/7，结构完整；PM-03 只有 2/7，缺“证据少于 2 条、归因停在人为失误、检测时延、责任人签字、复发检查日期”五项，退回重开。关键不是“报告不够长”，而是缺一项就无法验证：没有检测时延，不知道为什么没更早发现；没有签字，措施没人负责；没有复发检查日期，关闭失去观察窗。B 部分：8 条措施里纸面关闭 6 条（75.0%），但 A03/A06 是“培训/提醒”，没有可验证证据，不计关闭；A07 曾在关闭后 10 天出现同一“引用旧版政策”模式，必须重开；A05 逾期 11 天未关闭；A08 进行中。有效关闭只有 A01、A02、A04，有效关闭率 3/6 等于 50.0%。C 部分：PM-01/02 暂缓关闭，PM-03 退回。</p><p>结论是：<strong>纸面关闭率越高，不等于治理越好</strong>。只统计“status=closed”，会把培训、提醒、发通知都算成关闭，甚至把复发后的措施留在关闭状态。关闭必须对应可验证措施、证据与观察窗；“培训”要么改成可验证的行为或系统控制（测试题、操作抽查、工单抽样），要么标为辅助措施、不计有效关闭。逾期与不可验证项应在管理评审上被看见，而不是在报表里消失。</p><h2 id="纠正措施验收与复盘清单" tabindex="-1">纠正措施验收与复盘清单 <a class="header-anchor" href="#纠正措施验收与复盘清单" aria-label="Permalink to &quot;纠正措施验收与复盘清单&quot;">​</a></h2><p>纠正措施按目标分四类：<strong>预防</strong>（权限隔离、版本过滤）、<strong>检测</strong>（质量指标、抽样监控）、<strong>缓解</strong>（备份、限额、人工兜底）、<strong>验证</strong>（回放、故障注入、演练）。每类要有 owner、截止日、验证方法与退出标准。验证不能只写“上线后观察”，要说明数据来源、样本、阈值与观察窗；高风险动作用故障注入，知识错误用回放，流程问题用演练。培训只能辅助，不能单独作为防复发证据。</p><ol class="steps"><li><strong>先止损并冻结证据</strong>：限制影响、通知相关方、保存 trace/版本/审批与影响数据；不急于在群里定性。</li><li><strong>补齐时间线与影响口径</strong>：统一时区；写明受影响用户、金额、时长、外部传播与已采取的补救。</li><li><strong>按矩阵列触发、促成因素、根因与检测缺口</strong>：至少写两个促成因素；避免“人为失误”作为唯一原因。</li><li><strong>把措施写成可验证项</strong>：每项有 owner、期限、类型、验证方式、退出标准与观察窗；培训不计主措施。</li><li><strong>验证关闭、做复发检查并回灌评测</strong>：按证据判定有效关闭；复发即重开；逾期与不可验证项跟踪到关闭，发现补进回归集与上线门禁。</li></ol><p>复盘发现应回灌评测集与上线门禁：旧政策索引转成检索版本一致性用例，冻结期写生产转成权限拒绝的故障注入，“人为失误”转成控制缺陷。与 <a href="/agent/08-reference/07-agent-launch-checklist.html">上线前检查清单</a>、<a href="/agent/05-evaluation-safety/03-reliability-ci.html">可靠性测试与 CI</a>、<a href="/agent/05-evaluation-safety/02-tracing-observability.html">追踪与可观测性</a> 联动，复盘才能从文档变成门禁；措施无法验证时，宁可不关闭。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> NIST，<em>Computer Security Incident Handling Guide</em>（NIST SP 800-61 Rev. 2，2012）。用于对照事件响应生命周期与证据保留；具体报告义务按组织制度与适用法规确定。</li><li><strong>[B]</strong> Google，<em>Site Reliability Engineering</em>（2016）与 <em>The Site Reliability Workbook</em>（2018）中“Postmortem Culture”等章节。用于对照无责复盘、行动项跟踪与演练；面向通用服务可靠性，不是 Agent 事故的法定流程。</li><li><strong>[A]</strong> <em>Moffatt v. Air Canada</em>, 2024 BCCRT 149（British Columbia Civil Resolution Tribunal，2024-02-14，CanLII）。用于说明企业对聊天机器人错误陈述承担责任；该裁判不构成普遍约束性判例，事实与赔偿以判决原文为准。</li><li><strong>[B]</strong> NIST，<em>AI Risk Management Framework (AI RMF 1.0)</em>（AI 100-1，2023）与 <em>Generative AI Profile</em>（NIST AI 600-1，2024）。用于对照测量、管理与生成式 AI 风险；属自愿性框架，不是事故调查规范。</li><li><strong>[B]</strong> OWASP GenAI Security Project，<em>Top 10 for Large Language Model Applications</em>（2025 版）。用于对照提示注入、敏感信息泄露、过度代理与供应链等风险；不是事故根因分类标准。</li><li><strong>[C]</strong> 公开媒体报道：The Markup 关于纽约市 MyCity 聊天机器人的调查（2024-03）；Fortune 等关于编码 Agent 删除数据库的报道（2025-07）；Business Insider 等关于经销商“1 美元卖车”聊天机器人的报道（2023-12）。二手报道或公开回应，未经独立审计，不用于事实认定或行业统计。</li><li><strong>[C]</strong> 本文的 PM-01/02/03、8 条措施、日期、状态与 75.0%/50.0% 等数字均为作者构造的演示数据，不代表任何真实事故、组织绩效或行业基准。</li><li><strong>[D]</strong> Demo 未接入真实值班、工单、审计或模型系统；报告字段与验证方式为简化模型。</li></ul><p>边界说明：本文是工程与治理参考，不是法律、监管或事故责任认定意见。公开案例只用于提炼问题，媒体报道可能不完整或有争议；涉及诉讼、监管调查、数据泄露或人身安全的事件，应遵循法务、隐私与监管沟通流程。Demo 的 7 字段门禁不能替代完整根因分析；真实复盘应结合系统图、变更记录与现场访谈。复盘材料含个人信息与商业敏感信息，须脱敏、限定访问并按保留期删除；公开披露需经授权。本文不提供行业事故率或特定产品的可靠性结论。</p>`,30)])])}const f=o(n,[["render",r]]);export{p as __pageData,f as default};
