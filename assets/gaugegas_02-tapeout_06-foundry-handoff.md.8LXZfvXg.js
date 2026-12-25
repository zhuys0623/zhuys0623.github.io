import{_ as e,o as a,c as r,a6 as o}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"Foundry 沟通与流片排期：数据包、Waiver 与交付","description":"把流片交接拆成数据包、签核报告、Waiver 台账与倒排计划四个可核对的对象，讲清版本命名、哈希清单、Waiver 到期管理和与 foundry 的沟通升级路径，并给出可复算的 Python 交付包校验实例与 T-1 缺件失效反例。","frontmatter":{"title":"Foundry 沟通与流片排期：数据包、Waiver 与交付","description":"把流片交接拆成数据包、签核报告、Waiver 台账与倒排计划四个可核对的对象，讲清版本命名、哈希清单、Waiver 到期管理和与 foundry 的沟通升级路径，并给出可复算的 Python 交付包校验实例与 T-1 缺件失效反例。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/02-tapeout/06-foundry-handoff.md","filePath":"gaugegas/02-tapeout/06-foundry-handoff.md","lastUpdated":1798114082000}'),d={name:"gaugegas/02-tapeout/06-foundry-handoff.md"};function n(u,t,i,s,p,l){return a(),r("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">GaugeGas · 02 流片与制造 · Foundry 交接</div><h1>Foundry 沟通与流片排期：数据包、Waiver 与交付</h1><p class="doc-lead"> 流片延期最常见的理由，并不是“设计没做完”，而是数据包在最后 72 小时里缺了一份报告、层映射表还是上一版、Waiver 在流片日前悄悄过期，或者没人敢在截止时间前拍板。Foundry 只接受可执行、可复现、可追溯的输入；邮件里一句“按最新版”在对方那里可能对应三个不同文件。本页把交接拆成数据包、签核报告、Waiver 台账与倒排计划四个对象，给出可复算的交付包校验实例，并说明与 foundry 沟通时哪些事必须落到书面。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-TO-06</span><span class="chip">维度：流片与制造 · 数据交付与排期</span><span class="chip">对象：Tapeout 数据包 / Foundry 接口 / 光罩订单</span><span class="chip">主题：版本命名、SHA-256、Waiver、倒排计划</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 流片是芯片项目里少有的“交出去就难撤回”的动作：光罩一旦开工，改版意味着重新付费与重排产线；晶圆一旦投片，周期与成本都无法压缩。也正因为如此，流片前的交接质量高度依赖流程纪律。技术上的 DRC/LVS 签核由<a href="/gaugegas/02-tapeout/02-tapeout-signoff.html">Tapeout 签核与交付</a>负责展开，工艺与 PDK 的背景见<a href="/gaugegas/02-tapeout/01-process-pdk.html">工艺平台与 PDK</a>；本页聚焦一个更“项目管理”的问题：怎样确保 foundry 收到的东西，和我们评审通过的东西是同一份，并且双方对“还差什么、什么时候能补”有完全一致的理解。 </p><p> 文中项目名、日期、哈希、Waiver 与联系人都是构造示例，校验脚本可直接运行。读者可以把 <code>REGISTER</code>、<code>WAIVERS</code> 与目录结构替换成自己的项目，用作流片前的自动检查，也可以只用其中的清单与排期模板。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 流片交接的单一事实源应该是一份<strong>冻结的数据包清单（manifest）</strong>：每个文件有唯一版本、生成时间、SHA-256 与责任人；签核报告必须绑定到同一版 GDS/OASIS；每个未关闭 Waiver 都有到期日与关闭证据；排期用倒排里程碑加缓冲管理，T−72 小时只做冻结、核对与书面确认。任何“以邮件最新版为准”的约定，都会在时区、转发和压缩包重命名中失效。 </p></div><h2 id="交接的四个对象-数据包、报告、waiver-与排期" tabindex="-1">交接的四个对象：数据包、报告、Waiver 与排期 <a class="header-anchor" href="#交接的四个对象-数据包、报告、waiver-与排期" aria-label="Permalink to &quot;交接的四个对象：数据包、报告、Waiver 与排期&quot;">​</a></h2><p> 和 foundry 的沟通之所以容易混乱，是因为双方在四个不同层面上同时交换信息。第一层是<strong>数据包</strong>：GDSII 或 OASIS 版图、层映射表、填充与密度结果、LVS 网表、光罩订单与签核清单，它们是生产的直接输入。第二层是<strong>签核报告</strong>：DRC、LVS、天线效应、密度、ESD/Latch-up、IR/EM 等结论及对应版本，它们证明“数据包满足规则”。第三层是<strong>Waiver 与例外</strong>：哪些规则违例被批准豁免、依据是什么、有效期到哪天、批准人是谁。第四层是<strong>排期与承诺</strong>：数据包何时冻结、光罩何时下单、晶圆何时投片、每个节点的输入输出与责任人。 </p><p> 这四层经常被混在一封长邮件里，结果谁也说不清某项“已确认”指的是哪一层。建议把每层拆成独立记录：manifest 表管文件，报告索引表管证据，Waiver 台账管例外，倒排表管时间。四者用同一套版本号与日期对齐；任何一层变化都要触发另外三层的复核。尤其是设计冻结之后的版图改动，即使只改了一根线，也会让之前的 DRC/LVS 报告、Waiver 依据与光罩订单同时失效。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 流片交付数据包清单模板（来源等级 B/D；格式与命名以 foundry 的 tapeout checklist 为准，角色名按团队调整）</caption><thead><tr><th>交付物</th><th>典型格式</th><th>版本与命名规则</th><th>责任角色</th><th>常见缺项</th></tr></thead><tbody><tr><td>最终版图</td><td>GDSII / OASIS</td><td>顶层名_功能_rev 号_date，如 chip_top_revD_20270315</td><td>版图/后端负责人</td><td>不是最终 rev、层次未展开、单元格命名冲突</td></tr><tr><td>层映射表</td><td>CSV / foundry 模板</td><td>与版图 rev 绑定，如 layer_map_revC</td><td>版图/工艺接口</td><td>沿用旧版、层号与 GDS 不一致、缺工艺选项</td></tr><tr><td>DRC 报告</td><td>foundry 工具报告</td><td>报告内写运行日期、工具版本、规则文件版本</td><td>版图/签核</td><td>只给总结页、规则版本缺失、改版后未重跑</td></tr><tr><td>LVS 报告与网表</td><td>报告 + SPICE/CDL</td><td>与版图 rev 一致，记录器件数目与端口</td><td>版图/电路设计</td><td>网表与版图不同步、器件数目不匹配未解释</td></tr><tr><td>天线效应与密度报告</td><td>工具报告 / 汇总表</td><td>与最终版图一致；附带填充策略说明</td><td>后端/工艺整合</td><td>密度只报局部、天线违例挂在 open waiver 未续期</td></tr><tr><td>ESD/Latch-up 签核</td><td>报告 / 检查表</td><td>与 IO 版本绑定，注明标准与等级</td><td>模拟/可靠性</td><td>只给 HBM、缺 CDM 或 LUP；规则版本过期</td></tr><tr><td>WAT/PCM 与测试计划</td><td>计划文档 / 表格</td><td>wafers 编号规则、抽样与判据写清</td><td>测试/工艺整合</td><td>只写“常规 WAT”、缺抽样与失效处置</td></tr><tr><td>光罩订单与付款凭证</td><td>foundry 表单 / PDF</td><td>订单号与 rev 绑定，注明层数与特殊选项</td><td>运营/工艺接口</td><td>订单按旧 rev 下、付款节点未到、选项漏填</td></tr><tr><td>签核清单与变更记录</td><td>清单 / 变更单</td><td>逐项勾选并签字，列出冻结后变更</td><td>项目经理/质量</td><td>清单是上一版、缺签字人、变更未记录</td></tr></tbody></table></div><h2 id="数据包-清单、版本与命名" tabindex="-1">数据包：清单、版本与命名 <a class="header-anchor" href="#数据包-清单、版本与命名" aria-label="Permalink to &quot;数据包：清单、版本与命名&quot;">​</a></h2><p> 数据包管理的第一原则是<strong>一个文件只有一个当前版本，而且当前版本可以被机器识别</strong>。很多团队用“final”“final_v2”“final_改完这版”命名，靠邮件时间判断新旧；一旦有人把文件重命名为“最新”再附在转发邮件里，接收方就无法知道它对应哪次评审。建议采用“项目_顶层_交付物_rev_日期”的固定格式，在 manifest 中登记字节数、SHA-256 与对应设计版本；压缩包只是传输容器，其内容必须与 manifest 逐项一致，不允许在压缩包里替换同名文件。 </p><p> 第二原则是<strong>报告必须绑定到同一版图</strong>。DRC/LVS 报告如果只写“通过”而不写运行日期、工具版本与规则文件版本，就不能证明它是针对当前 rev 跑的。foundry 收到报告后通常会抽查或重跑，报告与版图不一致会直接退回。第三原则是<strong>数据包要么全量、要么明确缺项</strong>：缺一份报告却用“先流片、后补”的方式推进，等于把风险留给产线和你自己。缺项应当进入阻塞清单，而不是用口头承诺担保。 </p><pre><code>推荐目录（压缩包内保持同样结构）：
  GG-TO-2027-03/
    00_manifest.txt                # 文件名、版本、字节数、SHA-256、生成时间、责任人
    00_sha256sums.txt              # sha256sum -c 可直接校验
    01_layout/   chip_top_revD.gds  layer_map_revC.csv
    02_signoff/  drc_revD_20270312.txt  lvs_revD_20270312.txt  antenna_revD.txt  density_revD.txt
    03_io_esd/   esd_lup_revD.pdf
    04_waivers/  waivers_20270314.csv
    05_mask/     mask_order_revD.pdf
    06_plan/     wat_pcm_plan_revB.txt  tapeout_checklist_revD.pdf
    07_change/   revision_history.md

manifest 单行示例（制表符或固定列宽）：
  chip_top.gds   revD   2048576 B  sha256:05ca…  owner:layout@team  generated:2027-03-12T18:20+08:00</code></pre><h2 id="waiver-把例外变成有期限的债务" tabindex="-1">Waiver：把例外变成有期限的债务 <a class="header-anchor" href="#waiver-把例外变成有期限的债务" aria-label="Permalink to &quot;Waiver：把例外变成有期限的债务&quot;">​</a></h2><p> Waiver 是对某条规则的临时豁免，不是“这条规则不重要”的声明。一个合格的 Waiver 记录至少包含：编号、对应规则与版图位置、违例数量与测量值、为什么不能/不值得在本版修复、风险与影响（电性、良率、可靠性、产能）、临时措施、批准人（含 foundry 工艺/质量确认）、批准日期、<strong>到期日</strong>与关闭证据。Demo 中 W-01 是已关闭的密度 waiver，W-02 是仍开放但到期日在流片日之后的 ESD 泄放路径宽度 waiver；当 W-02 的到期日早于流片日时，校验器直接判 FAIL，提示续期或关闭。 </p><p> 为什么要把到期日看得这么重？因为 Waiver 会随条件变化失效：工艺角变化、设计改版、规则文件升级、foundry 对某条规则的内部解释调整，都可能让原本可接受的豁免不再成立。很多项目在流片前把 Waiver 当作“已知问题清单”，却没有为每条设定失效日期；几个月后改版或转厂时，旧 Waiver 被默认沿用，最终变成良率或可靠性问题。把 Waiver 当作“有期限的债务”来管理：到期前要么关闭，要么重新评估并续期，要么明确接受并写进风险登记册。 </p><p> 另一个容易忽略的细节是<strong>审批链</strong>。技术上的合理不等于组织上的可放行：有些 Waiver 需要 foundry 的工艺整合或质量部门书面确认，有些需要内部设计负责人和可靠性负责人共同签字。邮件里 foundry 接口人一句“可以接受”通常只代表接口人意见，不代表规则豁免已经生效。把批准人、批准方式（邮件/工单/会议纪要编号）与批准日期写进台账，比事后争论“当时不是说可以吗”有用得多。 </p><h2 id="排期倒排-t-相对里程碑与缓冲" tabindex="-1">排期倒排：T-相对里程碑与缓冲 <a class="header-anchor" href="#排期倒排-t-相对里程碑与缓冲" aria-label="Permalink to &quot;排期倒排：T-相对里程碑与缓冲&quot;">​</a></h2><p> 流片排期应当从目标交付日 T0 往回倒排，而不是从今天往后加乐观工期。倒排的好处是每个节点的截止时间由下游决定，一旦上游延误就能立刻看到它吃掉多少缓冲。下表是一个构造示例：假设光罩制作约两周、流片启动在 T0 后四周，具体周期必须用 foundry 的当前排期与节假日校准，不能把示例当承诺。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 流片倒排里程碑示例（T0 = 2027-03-15；日期与周期为构造假设，实际以 foundry 排期为准）</caption><thead><tr><th>里程碑</th><th>目标日期</th><th>必须完成的输入</th><th>最晚输入</th><th>延误后果</th></tr></thead><tbody><tr><td>数据包与签核计划冻结</td><td>T−8 周（01-18）</td><td>版图 rev 计划、签核矩阵、Waiver 清单</td><td>01-15</td><td>后续所有节点顺延，抢回成本最高</td></tr><tr><td>候选版图冻结，启动终验</td><td>T−6 周（02-01）</td><td>候选 GDS/OASIS、层映射表 rev、测试结构</td><td>01-29</td><td>终验被压缩，DRC/LVS 返工风险上升</td></tr><tr><td>签核报告齐套 + foundry 预检</td><td>T−4 周（02-15）</td><td>DRC/LVS/天线/密度/ESD 报告、预检问题关闭</td><td>02-12</td><td>预检排队延后，可能错过当班 MPW/量产档期</td></tr><tr><td>Waiver 全部关闭或续期</td><td>T−3 周（02-22）</td><td>Waiver 台账、批准邮件/工单、关闭证据</td><td>02-19</td><td>到期未关直接阻塞下单，旧版被误用风险高</td></tr><tr><td>光罩订单与付款节点</td><td>T−2 周（03-01）</td><td>最终 manifest、订单表、付款凭证</td><td>02-26</td><td>光罩排产顺延，T0 交付化为泡影</td></tr><tr><td>交付预演（dry run）与最终核对</td><td>T−1 周（03-08）</td><td>冻结包、校验脚本报告、foundry 回执</td><td>03-05</td><td>最后一周才发现缺件，只能延期</td></tr><tr><td>Tapeout 数据交付</td><td>T0（03-15）</td><td>最终包哈希、签核清单、联系人清单</td><td>—</td><td>所有后续节点整体后移</td></tr><tr><td>光罩完成 / 晶圆启动</td><td>T+2 周 / T+4 周</td><td>foundry 制作与投片回执</td><td>—</td><td>交期承诺需重新评估</td></tr></tbody></table></div><p> 倒排表里最重要的是“最晚输入”一列：它比“目标日期”更早，差额就是缓冲。缓冲应当显式写出来并指定谁有权决定是否动用。如果每个节点都按目标日期排、没有任何缓冲，那么任何一次工具排队、人员请假或 foundry 回复延迟都会直接击穿 T0。另一个建议是把“foundry 预检”和“dry run”当作正式里程碑：预检可以提前发现层映射、填充或报告格式问题；dry run 则用同一套校验脚本在模拟的交付包上跑一遍，确保 T−1 周不是第一次检查。 </p><h2 id="可复算实例-sha-256、版本一致性与-waiver-到期校验" tabindex="-1">可复算实例：SHA-256、版本一致性与 Waiver 到期校验 <a class="header-anchor" href="#可复算实例-sha-256、版本一致性与-waiver-到期校验" aria-label="Permalink to &quot;可复算实例：SHA-256、版本一致性与 Waiver 到期校验&quot;">​</a></h2><p> 下面的 Python 脚本用内存中的“文件”构造一个流片交付包，自动生成 SHA-256 清单并执行五类检查：必需文件是否齐全、哈希是否匹配、文件版本是否与登记表一致、Waiver 是否在流片日前到期，以及清单里有而包里没有的条目。场景 0 按登记表打包且 Waiver 仍在有效期，应通过并给出开放 Waiver 警告；场景 1 至 4 分别注入“GDS 生成摘要后被改”“漏交 DRC 报告”“层映射表还是旧版”“Waiver 未续期”，应全部被拦截。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;Tapeout 交付包校验实例（构造演示）：清单完整性、SHA-256、版本一致性与 Waiver 有效期。
真实项目请把 REQUIRED / REGISTER / WAIVERS 换成自己的项目登记表。&quot;&quot;&quot;
import hashlib
from datetime import date

TAPEOUT = date(2027, 3, 15)
# (文件名, 登记版本, 角色)
REGISTER = [
    (&quot;chip_top.gds&quot;, &quot;D&quot;, &quot;最终 GDS/OASIS&quot;), (&quot;layer_map.csv&quot;, &quot;C&quot;, &quot;层映射表&quot;),
    (&quot;drc_report.txt&quot;, &quot;D&quot;, &quot;DRC 报告&quot;), (&quot;lvs_report.txt&quot;, &quot;D&quot;, &quot;LVS 报告&quot;),
    (&quot;antenna_report.txt&quot;, &quot;D&quot;, &quot;天线效应报告&quot;), (&quot;density_report.txt&quot;, &quot;D&quot;, &quot;密度报告&quot;),
    (&quot;esd_lup_report.txt&quot;, &quot;D&quot;, &quot;ESD/Latch-up 签核&quot;), (&quot;chip_top_lvs.spi&quot;, &quot;D&quot;, &quot;LVS 网表&quot;),
    (&quot;wafer_acceptance_plan.txt&quot;, &quot;B&quot;, &quot;WAT/PCM 计划&quot;), (&quot;mask_order_form.txt&quot;, &quot;D&quot;, &quot;光罩订单&quot;),
    (&quot;revision_history.txt&quot;, &quot;D&quot;, &quot;变更记录&quot;), (&quot;tapeout_checklist.txt&quot;, &quot;D&quot;, &quot;签核清单&quot;),
]
# 未关闭 Waiver：(编号, 说明, 状态, 到期日)
WAIVERS = [(&quot;W-01&quot;, &quot;M1 局部密度 waiver，已由工艺整合确认&quot;, &quot;closed&quot;, date(2027, 2, 1)),
           (&quot;W-02&quot;, &quot;ESD 泄放路径宽度的设计规则豁免，待 foundry 最终确认&quot;, &quot;open&quot;, date(2027, 4, 15))]


def make_package(shift=0):
    pkg = {}
    for i, (name, rev, _role) in enumerate(REGISTER):
        body = f&quot;{name}|rev={rev}|project=GG-DEMO|seq={i + shift}\\n&quot;
        pkg[name] = {&quot;rev&quot;: rev, &quot;data&quot;: body.encode(&quot;utf-8&quot;)}
    return pkg


def sha256sums(pkg):
    return &quot;&quot;.join(f&quot;{hashlib.sha256(pkg[n][&#39;data&#39;]).hexdigest()}  {n}\\n&quot; for n in sorted(pkg))


def validate(pkg, sums_text, waivers, tapeout=TAPEOUT):
    errors, warnings = [], []
    registered = {n: (rev, role) for n, rev, role in REGISTER}
    for name, (rev, role) in registered.items():
        if name not in pkg:
            errors.append(f&quot;缺件：{name}（{role}）&quot;)
    for line in sums_text.strip().splitlines():
        digest, name = line.split(&quot;  &quot;, 1)
        if name not in pkg:
            errors.append(f&quot;清单里有、包里没有：{name}&quot;)
        elif hashlib.sha256(pkg[name][&quot;data&quot;]).hexdigest() != digest:
            errors.append(f&quot;哈希不匹配：{name}（清单生成后被改动）&quot;)
    for name, entry in pkg.items():
        if name not in registered:
            warnings.append(f&quot;登记表外的附加文件：{name}&quot;)
            continue
        if entry[&quot;rev&quot;] != registered[name][0]:
            errors.append(f&quot;版本不一致：{name} 为 rev {entry[&#39;rev&#39;]}，登记要求 rev {registered[name][0]}&quot;)
    for wid, desc, status, expiry in waivers:
        if status == &quot;open&quot; and expiry &lt; tapeout:
            errors.append(f&quot;Waiver 到期：{wid} 于 {expiry} 到期，流片日 {tapeout} 前未关闭&quot;)
        elif status == &quot;open&quot;:
            warnings.append(f&quot;Waiver 开放中：{wid}（到期 {expiry}，须在流片日前关闭）&quot;)
    return errors, warnings


def report(title, pkg, sums_text, waivers):
    errors, warnings = validate(pkg, sums_text, waivers)
    print(f&quot;\\n[{title}]  {len(pkg)} 个文件；结论：{&#39;PASS&#39; if not errors else &#39;FAIL&#39;}&quot;)
    for e in errors:
        print(&quot;  ERROR  &quot; + e)
    for w in warnings:
        print(&quot;  WARN   &quot; + w)
    return not errors


base = make_package()
base_sums = sha256sums(base)
print(&quot;== 交付清单与 SHA-256 摘要（前 16 位） ==&quot;)
for name, entry in base.items():
    digest = hashlib.sha256(entry[&quot;data&quot;]).hexdigest()[:16]
    print(f&quot;  {name:&lt;28} rev {entry[&#39;rev&#39;]}  {len(entry[&#39;data&#39;]):&gt;4} B  {digest}…&quot;)

results = []
results.append(report(&quot;场景 0：按登记表打包（W-02 仍在有效期内）&quot;, base, base_sums, WAIVERS))

pkg = make_package()
pkg[&quot;chip_top.gds&quot;][&quot;data&quot;] += b&quot;# hotfix after freeze\\n&quot;
results.append(report(&quot;场景 1：GDS 在生成摘要后被改&quot;, pkg, base_sums, WAIVERS))

pkg = make_package()
del pkg[&quot;drc_report.txt&quot;]
results.append(report(&quot;场景 2：漏交 DRC 报告&quot;, pkg, base_sums, WAIVERS))

pkg = make_package()
pkg[&quot;layer_map.csv&quot;][&quot;rev&quot;] = &quot;B&quot;
pkg[&quot;layer_map.csv&quot;][&quot;data&quot;] = b&quot;layer_map.csv|rev=B|project=GG-DEMO\\n&quot;
results.append(report(&quot;场景 3：层映射表仍是旧版&quot;, pkg, sha256sums(pkg), WAIVERS))

pkg = make_package()
expired = [(&quot;W-01&quot;, WAIVERS[0][1], &quot;closed&quot;, WAIVERS[0][3]),
           (&quot;W-02&quot;, WAIVERS[1][1], &quot;open&quot;, date(2027, 3, 10))]
results.append(report(&quot;场景 4：Waiver 未续期&quot;, pkg, base_sums, expired))
expected = [True, False, False, False, False]
print(&quot;\\n全部场景结果：&quot;, &quot;按预期（场景 0 通过，场景 1~4 被拦截）&quot; if results == expected else &quot;与预期不符&quot;)</code></pre><p> 保存为 <code>tapeout_pkg.py</code> 后执行 <code>python tapeout_pkg.py</code>，本机输出如下： </p><pre><code>== 交付清单与 SHA-256 摘要（前 16 位） ==
  chip_top.gds                 rev D    41 B  05ca8e8c8d764abd…
  layer_map.csv                rev C    42 B  131d76e172a5094d…
  drc_report.txt               rev D    43 B  3bf18d67814d8418…
  lvs_report.txt               rev D    43 B  a631158b270f180d…
  antenna_report.txt           rev D    47 B  1e2d820686eab604…
  density_report.txt           rev D    47 B  ff173dc644d949f4…
  esd_lup_report.txt           rev D    47 B  00b0c152e3deedda…
  chip_top_lvs.spi             rev D    45 B  3dd20317abccc7c1…
  wafer_acceptance_plan.txt    rev B    54 B  a378f3da0455428d…
  mask_order_form.txt          rev D    48 B  f252a1fa3bfad494…
  revision_history.txt         rev D    50 B  35f9c6c0fa34d6cc…
  tapeout_checklist.txt        rev D    51 B  04b86ac99ddfc1dd…

[场景 0：按登记表打包（W-02 仍在有效期内）]  12 个文件；结论：PASS
  WARN   Waiver 开放中：W-02（到期 2027-04-15，须在流片日前关闭）

[场景 1：GDS 在生成摘要后被改]  12 个文件；结论：FAIL
  ERROR  哈希不匹配：chip_top.gds（清单生成后被改动）
  WARN   Waiver 开放中：W-02（到期 2027-04-15，须在流片日前关闭）

[场景 2：漏交 DRC 报告]  11 个文件；结论：FAIL
  ERROR  缺件：drc_report.txt（DRC 报告）
  ERROR  清单里有、包里没有：drc_report.txt
  WARN   Waiver 开放中：W-02（到期 2027-04-15，须在流片日前关闭）

[场景 3：层映射表仍是旧版]  12 个文件；结论：FAIL
  ERROR  版本不一致：layer_map.csv 为 rev B，登记要求 rev C
  WARN   Waiver 开放中：W-02（到期 2027-04-15，须在流片日前关闭）

[场景 4：Waiver 未续期]  12 个文件；结论：FAIL
  ERROR  Waiver 到期：W-02 于 2027-03-10 到期，流片日 2027-03-15 前未关闭

全部场景结果： 按预期（场景 0 通过，场景 1~4 被拦截）</code></pre><p> 这个输出值得逐行读。首先注意场景 0：12 个文件、版本与哈希全部匹配、结论 PASS，但仍有 <code>WARN Waiver 开放中</code>。这是有意设计的——开放 Waiver 在有效期内不阻塞交付，但必须出现在回执与跟踪清单里，并在流片日前关闭或续期。如果脚本把开放 Waiver 静默当通过，团队就会忘记它；如果直接当 FAIL，又会让所有合理豁免都卡死，所以用 WARN 把它显式暴露出来。 </p><p> 场景 1 只往 GDS 尾部追加了一行注释，文件名、大小与版本都没变，但 SHA-256 变了，被“哈希不匹配”拦截。这正是流片前最常见的真实问题：版图同事在冻结后做了一次“只改注释/只挪一根线”的保存，报告与清单却还是旧的。场景 2 漏交 DRC 报告，同时触发“缺件”与“清单里有、包里没有”两条报错，避免收件方以为只是清单多写了一行。场景 3 把层映射表改成 rev B 并重新生成摘要，哈希仍能通过，但版本与登记表不一致，被版本检查拦截。场景 4 把 W-02 的到期日改到流片日之前，即使其余全部正常，也因 Waiver 到期被拦截。 </p><p> 要在真实项目里使用它，把 <code>REGISTER</code> 换成项目的交付物清单，把 <code>WAIVERS</code> 换成从台账导出的记录，<code>sha256sums()</code> 换成对真实目录逐文件计算；再加一条检查：manifest 中的生成时间必须晚于最后一个文件的修改时间。不要只依赖压缩包的修改时间，也不要只比较文件名与大小——大小相同、内容不同的文件在真实项目里并不罕见。 </p><h2 id="沟通节奏与升级路径" tabindex="-1">沟通节奏与升级路径 <a class="header-anchor" href="#沟通节奏与升级路径" aria-label="Permalink to &quot;沟通节奏与升级路径&quot;">​</a></h2><p> 与 foundry 的沟通要区分“例行同步”和“需要决策的升级”。例行同步可以是每周一次的清单核对：待关闭问题、Waiver 状态、交付物齐套度、排期风险。需要升级的问题必须带编号、影响、已尝试动作与需要的决定，例如“层映射表 rev 与 GDS rev 不一致，影响预检，预期延后 2 天，需 foundry 确认以哪版为准并重跑密度检查”。升级要有明确时间盒：发出后 24 小时未回复由接口人升级到项目经理，48 小时未解决升级到双方负责人；时区差异要写清“按哪边的工作时间计算”。 </p><p> 沟通语言尽量用表格、编号与数据，少用形容词。把“有点紧”“应该没问题”换成“T−2 周的订单节点还剩 3 个工作日，当前缺 W-02 续期邮件与光罩订单签字”。所有关键确认都要落到可检索的书面记录：邮件、工单、会议纪要或正式函件；会议上的口头承诺要在会后 24 小时内写成纪要并请对方回复确认。特别是付款、光罩层数、特殊工艺选项与交付地址，这些信息一旦出错，损失远大于一封确认邮件的成本。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 流片问题的分级、响应时限与升级路径（示例；按项目风险等级调整）</caption><thead><tr><th>级别</th><th>定义与例子</th><th>响应时限</th><th>升级对象</th><th>关闭证据</th></tr></thead><tbody><tr><td>P0 阻断</td><td>缺关键报告、版本错配、Waiver 到期、订单未下</td><td>2 小时内响应，当日有处置结论</td><td>项目经理 + foundry 接口负责人</td><td>书面结论 + 重新校验通过的回执</td></tr><tr><td>P1 高风险</td><td>预检发现需返工、排期缓冲被吃掉一半、关键人员不可用</td><td>1 个工作日内给出方案</td><td>技术负责人 + foundry 工艺接口</td><td>方案与修订后的排期</td></tr><tr><td>P2 一般</td><td>文档格式、非关键报告表述、联系人变更</td><td>2 个工作日内处理</td><td>交付负责人</td><td>更新后的 manifest / 通讯录</td></tr></tbody></table></div><h2 id="失效反例-t−1-发现层映射表是旧版-整批延后两周" tabindex="-1">失效反例：T−1 发现层映射表是旧版，整批延后两周 <a class="header-anchor" href="#失效反例-t−1-发现层映射表是旧版-整批延后两周" aria-label="Permalink to &quot;失效反例：T−1 发现层映射表是旧版，整批延后两周&quot;">​</a></h2><p><strong>现象：</strong>项目 T−1 周做交付预演，foundry 预检反馈“密度报告与层映射对不上，请确认以哪一版为准”。团队检查后发现，GDS 已是 rev D，但 <code>layer_map.csv</code> 还是 rev C；密度报告由 rev D 版图跑出，却按 rev C 的层号被预检工具解析，填充层与金属层对错位。距离光罩订单截止只剩 3 个工作日。<strong>根因：</strong>文件按日期命名而不是按版本绑定，交接清单只核对了“文件名在不在”，没有核对版本；层映射表的更新由版图同事单独发给 foundry 接口人，未进入 manifest；预演也只用了同一份旧层映射做本地检查，形成“自洽但错误”的闭环。<strong>验证：</strong>用本页脚本的版本一致性检查立即复现报错；对比 GDS 层号、层映射表与密度报告，确认错位层为填充层；foundry 以书面形式确认需用 rev D 层映射重跑预检。重跑与重新排预检耗时一周多，光罩订单顺延，T0 后整体延后约两周。<strong>对策：</strong>层映射表与 GDS 版本写入同一 manifest 并由脚本绑定校验；foundry 预检提前到 T−4 周；所有发给 foundry 的文件只从冻结包发出，不让个人转发“单独更新”；dry run 用 foundry 的预检回执作为正式里程碑；在排期中显式预留预检返工缓冲。 </p><p> 这个反例的教训不是“有人粗心”，而是流程允许了“版本靠文件名与记忆绑定”。只要交付物之间存在版本对应关系，就必须由 manifest 或数据库显式记录，并用脚本检查。人在截止日前会疲劳，脚本不会。 </p><div class="callout warn"><div class="callout-title">四个不要</div><ul><li><strong>不要让数据包以邮件里的“最新版”为准。</strong>邮件可转发、附件可重命名；只认 manifest 与哈希。</li><li><strong>不要让 Waiver 没有到期日。</strong>没有期限的豁免等于永久放行一条已知违例；到期前必须关闭、续期或升级为风险接受。</li><li><strong>不要用口头确认替代书面回执。</strong>付款、层数、工艺选项与交付节点，至少留邮件或工单编号。</li><li><strong>不要把缓冲藏进“乐观工期”。</strong>倒排表要显式写出最晚输入与缓冲，并指定动用缓冲的批准人。</li></ul></div><h2 id="交接检查清单" tabindex="-1">交接检查清单 <a class="header-anchor" href="#交接检查清单" aria-label="Permalink to &quot;交接检查清单&quot;">​</a></h2><ol class="steps"><li><b>在 T−8 周确定单一 manifest 与责任人。</b>列出全部交付物、格式、版本规则、责任人；每一项都要能在脚本中被检查。</li><li><b>为每个交付物绑定设计版本与生成时间。</b>GDS/OASIS、层映射、报告与网表必须绑定同一 rev；任何冻结后改动重新生成哈希并重跑受影响检查。</li><li><b>逐条登记 Waiver 并设定到期日。</b>合规、风险、临时措施、批准人、到期日、关闭证据缺一不可；到期日早于流片日的必须续期或关闭。</li><li><b>用脚本做 dry run。</b>对真实目录计算 SHA-256、检查缺件、版本与 Waiver 到期；把校验报告与最终包一起发给 foundry 接口人。</li><li><b>提前做 foundry 预检。</b>把层映射、填充、报告格式等问题在 T−4 周前暴露；预检回执作为里程碑输入。</li><li><b>按倒排表管理节点与缓冲。</b>每个里程碑写明最晚输入、责任人与延误后果；缓冲动用需要书面批准。</li><li><b>提交、付款与回执留痕。</b>光罩订单、付款凭证、foundry 回执与最终 manifest 一并归档；版本号与日期写入项目记录。</li><li><b>交付后冻结并复盘。</b>流片后不再“顺手改一版”；把本次缺件、返工与延期原因写入下一项目的检查表。</li></ol><div class="callout tip"><div class="callout-title">给流片接口人的一句话</div><p> 当你能在五分钟内回答“现在交付的是哪一版、哈希是多少、还有哪些 Waiver 没关、下一个截止点是谁负责”时，流片就从一场焦虑的赶工变成了可管理的交付。Foundry 不怕你说“还差一项”，怕的是你到最后一刻才发现差的是哪一项。 </p></div><p> 数据包与排期确定后，接下来要理解版图如何被排进 reticle、如何切出来并进入封装，可继续读<a href="/gaugegas/02-tapeout/07-reticle-seal-ring.html">Reticle、Seal Ring 与晶圆级封装</a>；流片后的晶圆接受测试见<a href="/gaugegas/02-tapeout/03-wafer-wat.html">晶圆制造与 WAT/PCM</a>；签核细节见<a href="/gaugegas/02-tapeout/02-tapeout-signoff.html">Tapeout 签核与交付</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的日期、排期、文件内容、哈希值、Waiver 编号、项目案例与响应时限均为构造示例（D 级），不代表任何 foundry 的实际交期、规则或商业条款。不同 foundry 的交付清单、命名、预检流程、光罩制作周期、付款节点与 Waiver 审批链差异很大，必须以对应 foundry 的 tapeout checklist、商务合同与当前排期为准；截至 2026-12 的公开资料如下。 </p><ol><li>SEMI P39 系列, <em>OASIS — Open Artwork System Interchange Standard</em>（版图交换格式；版本以 SEMI 现行标准为准）。（来源等级 A；行业标准）</li><li>GDSII Stream Format（Calma 定义并被 EDA 生态长期沿用的版图交换格式；实现细节以工具厂商文档为准）。（来源等级 B/C；行业事实标准）</li><li>Baker, R. J., <em>CMOS: Circuit Design, Layout, and Simulation</em>, 4th ed., Wiley-IEEE Press, 2019（版图、验证与制造接口的基础教材）。（来源等级 C）</li><li>Plummer, J. D., Deal, M. D. &amp; Griffin, P. B., <em>Silicon VLSI Technology: Fundamentals, Practice and Modeling</em>, Prentice Hall, 2000（光罩、光刻、晶圆制造与工艺集成的经典教材）。（来源等级 C）</li><li>ISO 9001:2015, <em>Quality management systems — Requirements</em>（成文信息、变更控制与交付管理的通用要求；条款以现行标准原文为准）。（来源等级 A；国际标准）</li><li>本库 <a href="/gaugegas/02-tapeout/02-tapeout-signoff.html">Tapeout 签核与交付</a>、<a href="/gaugegas/02-tapeout/01-process-pdk.html">工艺平台与 PDK</a>、<a href="/gaugegas/02-tapeout/03-wafer-wat.html">晶圆制造与 WAT/PCM</a> 与 <a href="/gaugegas/00-overview/06-stage-gate-review.html">芯片项目阶段门评审</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,43)])])}const v=e(d,[["render",n]]);export{c as __pageData,v as default};
