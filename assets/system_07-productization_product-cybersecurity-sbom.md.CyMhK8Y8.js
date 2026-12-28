import{_ as o,o as n,c as e,a6 as r}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"产品网络安全合规：SBOM、漏洞响应与支持期管理","description":"一台工业网关的 SBOM 缺 39 个版本、扫描命中 120 条 CVE：拆解 CRA 的 24h/72h/14 天报告时钟、支持期至少 5 年、SBOM 与 VEX，用 74 条受影响漏洞的修复工作量、48,000 台超支持期设备暴露与可运行 Demo 说明产品化落点。","frontmatter":{"title":"产品网络安全合规：SBOM、漏洞响应与支持期管理","description":"一台工业网关的 SBOM 缺 39 个版本、扫描命中 120 条 CVE：拆解 CRA 的 24h/72h/14 天报告时钟、支持期至少 5 年、SBOM 与 VEX，用 74 条受影响漏洞的修复工作量、48,000 台超支持期设备暴露与可运行 Demo 说明产品化落点。","outline":[2,3]},"headers":[],"relativePath":"system/07-productization/product-cybersecurity-sbom.md","filePath":"system/07-productization/product-cybersecurity-sbom.md","lastUpdated":1798321525000}'),s={name:"system/07-productization/product-cybersecurity-sbom.md"};function a(d,t,u,i,l,S){return n(),e("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">系统 · 07 产品化、质量与运营 · 产品网络安全合规</div><h1>产品网络安全合规：SBOM、漏洞响应与支持期管理</h1><p class="doc-lead"> 一台出口欧盟的工业网关，SBOM 仍是三个月前的 Excel，412 个组件里 39 个缺版本；刚收到 OpenSSL 在野利用情报，CRA 的 24 小时预警时钟已开始。产品网络安全不是一次渗透测试，而是 SBOM、漏洞分级、报告时限、安全更新与支持期组成的生命周期能力。本页用 Demo 算清覆盖、修复产能与超期暴露。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-PROD-CYBER</span><span class="chip">维度：07 产品化、质量与运营 / 产品网络安全合规</span><span class="chip">对象：产品安全、研发、固件/软件、质量、法务与售后团队</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>报告义务自 2026-09-11 已适用，不必等到 2027-12-11</strong>：CRA 要求对在野利用漏洞与严重安全事件 24 小时内早期预警、72 小时内完整通报，纠正措施可用后 14 天内提交最终报告。</li><li><strong>SBOM 不是清单，而是可查询的证据链</strong>：412 个组件缺 39 个版本或 purl，覆盖率 90.53%，扫描器无法把 CVE 映射到固件与序列号；先补标识再谈 VEX。</li><li><strong>漏洞处置按“组件升级”聚合，而非逐条开单</strong>：74 条受影响 CVE 逐条修需 77.6 人日，按上游组件升级只需 43 人日；否则 P0 约 35 天，越过 14 天处置线。</li></ul></div><h2 id="工程现场-sbom-缺-39-个版本-报告时钟已开始" tabindex="-1">工程现场：SBOM 缺 39 个版本，报告时钟已开始 <a class="header-anchor" href="#工程现场-sbom-缺-39-个版本-报告时钟已开始" aria-label="Permalink to &quot;工程现场：SBOM 缺 39 个版本，报告时钟已开始&quot;">​</a></h2><p>一款面向欧盟市场的工业边缘网关，月出货 2,000 台，承诺 5 年支持，现场设备预期使用 7 年。产品原计划 2027 年完成 CRA 符合性准备，却忽略了一个时间点：<strong>2026-09-11 起报告义务已经适用</strong>。2026-12-01 08:00 UTC，安全团队收到情报：固件所用的 OpenSSL 一个漏洞已在野利用。按 CRA，知悉后 24 小时内要发早期预警、72 小时内完整通报；但团队当天连“哪些固件版本用了这个版本”都答不出来。</p><p>原因是 SBOM 只在发布前导出过一份 Excel，之后换了三次构建：新增的 39 个组件没有版本号或 purl，扫描器只能按名称模糊匹配；同一组件在不同构建中有两个拼写；SBOM 没有与固件版本、生产批次、序列号建立映射。扫描命中 120 条 CVE，46 条经 VEX 判定不受影响，剩下 74 条受影响；研发把每条 CVE 都开成工单，按 2.5 人日估出 P0 需 42.5 人日，而团队每月只有 36 人日产能。法务问何时报告，研发问先修哪个，销售问是否通知客户——三个问题没有共用一张表。</p><p>问题可拆成四层：<strong>清单不新、不全、不可关联</strong>；<strong>风险分级只看 CVSS</strong>；<strong>报告与修复流程脱节</strong>；<strong>支持期与产品寿命错配</strong>——支持 5 年、现场用 7 年，第 7 年有 48,000 台不再收到安全更新。</p><h2 id="边界与概念-cra、sbom、vex-与漏洞优先级" tabindex="-1">边界与概念：CRA、SBOM、VEX 与漏洞优先级 <a class="header-anchor" href="#边界与概念-cra、sbom、vex-与漏洞优先级" aria-label="Permalink to &quot;边界与概念：CRA、SBOM、VEX 与漏洞优先级&quot;">​</a></h2><p><strong>CRA（Cyber Resilience Act）</strong> 是 Regulation (EU) 2024/2847，针对“含数字元素的产品”提出安全设计、漏洞处理、SBOM、安全更新、支持期与 CE 等要求；医疗、汽车、航空等另有法规衔接或排除，需按产品确认。<strong>制造商</strong> 对安全设计、漏洞处置、更新与文档负责；<strong>支持期</strong> 是有效处理产品及组件漏洞的期间，CRA 要求至少 5 年，除非预期使用更短；预期使用更长时应与之匹配。</p><p><strong>SBOM</strong> 记录软件组件的名称、版本、供应方、唯一标识（purl/CPE）、依赖与许可，CRA 要求机器可读。<strong>VEX</strong> 说明某产品对某漏洞的状态（not affected、affected、fixed、under investigation）及依据，把“扫描命中”转成“是否处置”。<strong>CVSS</strong> 是严重性评分，<strong>EPSS</strong> 预测 30 天内被利用概率，<strong>KEV</strong> 列出已观察到在野利用的漏洞；三者都不是风险的全部，还要看可达性、暴露面、补偿控制与商业影响。</p><p><strong>与相邻主题的分界</strong>：<a href="/system/05-verification/compliance.html">合规与认证</a>讲 EMC、安规与市场准入；<a href="/system/01-foundations/threat-modeling-security-requirements.html">威胁建模与安全需求</a>讲设计阶段的安全需求；<a href="/system/04-hw-sw/boot-chain.html">启动链与安全启动</a>、<a href="/system/04-hw-sw/ota-rollback.html">OTA、A/B 分区与回滚</a>讲技术实现；本页聚焦<strong>全生命周期网络安全管理</strong>：SBOM、漏洞响应、CRA 报告、支持期与证据链。</p><div class="table-wrap"><table class="data"><caption>表 1 · 关键概念与产品化落点（条件：示例映射；CRA 义务以 Regulation (EU) 2024/2847 原文与官方指南为准）</caption><thead><tr><th>概念</th><th>回答什么问题</th><th>产品化落点/证据</th><th>常见误区</th></tr></thead><tbody><tr><td>SBOM</td><td>产品里有哪些软件组件、什么版本、从哪来？</td><td>构建时生成（SPDX/CycloneDX）、签名、关联固件/序列号</td><td>发布前手工导出 Excel；缺版本、缺 purl</td></tr><tr><td>VEX</td><td>某个漏洞对本产品到底有没有影响？</td><td>状态、依据、有效期、审批人与适用版本</td><td>把“未复现”当 not affected；用 VEX 掩盖不修</td></tr><tr><td>CVSS / EPSS / KEV</td><td>多严重、多可能被利用、是否已在野？</td><td>分级阈值、时间戳、来源；与可达性/暴露面结合</td><td>只看 CVSS；把“高分”当“必须停线”</td></tr><tr><td>支持期</td><td>安全更新覆盖到什么时候？</td><td>合同/说明书/官网明示起算日与时长；与寿命匹配</td><td>把支持期等同保修期；到期后不管</td></tr><tr><td>漏洞处理流程</td><td>收到报告后谁评估、谁修、何时发？</td><td>受理、分级、修复、验证、发布、通知、复盘；SLA 与记录</td><td>只有研发工单，没有对外接口与报告路径</td></tr></tbody></table></div><h2 id="合规时间线与报告时钟" tabindex="-1">合规时间线与报告时钟 <a class="header-anchor" href="#合规时间线与报告时钟" aria-label="Permalink to &quot;合规时间线与报告时钟&quot;">​</a></h2><p>CRA 于 2024-12-10 生效，主体义务自 2027-12-11 起适用，<strong>报告义务自 2026-09-11 起适用</strong>。制造商通过 ENISA 的 CRA Single Reporting Platform 向主营业地 CSIRT 报告并同步 ENISA；强制报告针对已观察到被利用的漏洞与严重安全事件。报告不等于修复：可在修复未可用时先发预警，但时钟从“知悉”起算。</p><div class="table-wrap"><table class="data"><caption>表 2 · CRA 时间点与报告时限（条件：以 Regulation (EU) 2024/2847 与欧盟委员会公开说明为准；具体适用核对官方文本）</caption><thead><tr><th>时间/时限</th><th>义务</th><th>产品化动作</th><th>证据</th></tr></thead><tbody><tr><td>2026-09-11</td><td>报告义务适用</td><td>建值班、受理、分级、上报与沟通；接入 SRP</td><td>预案、联系人、演练记录、模板</td></tr><tr><td>2027-12-11</td><td>主体义务全面适用</td><td>安全设计、SBOM、漏洞处理、更新、技术文档、CE</td><td>技术文档、SBOM/VEX、测试与更新记录</td></tr><tr><td>知悉后 24 小时</td><td>早期预警</td><td>确认影响版本与初步影响；定对外口径</td><td>预警回执、事实时间线</td></tr><tr><td>知悉后 72 小时</td><td>完整通报</td><td>补充漏洞性质、受影响产品与缓解建议</td><td>SRP 提交记录、追踪号</td></tr><tr><td>纠正措施可用后 14 天 / 72 小时通报后 1 个月</td><td>最终报告（在野利用漏洞 / 严重事件）</td><td>根因、修复、影响范围、客户沟通与复盘</td><td>最终报告、修复验证、客户通知</td></tr><tr><td>支持期内</td><td>有效处理漏洞；至少 5 年（使用更短除外）</td><td>定期或按事件发布安全更新；说明支持期</td><td>支持期声明、发布记录、组件 EOL 计划</td></tr></tbody></table></div><p>除 CRA 外，RED 的网络安全委托法规与 EN 18031、NIS2、IEC 62443 也可能适用；医疗、汽车、航空各有法规。<strong>不要拿 CRA 清单当全球准入</strong>：先画“市场 × 产品类别 × 法规”矩阵，再把安全需求与证据并入产品化计划。</p><h2 id="可运行-demo-sbom-覆盖、漏洞分级与支持期暴露" tabindex="-1">可运行 Demo：SBOM 覆盖、漏洞分级与支持期暴露 <a class="header-anchor" href="#可运行-demo-sbom-覆盖、漏洞分级与支持期暴露" aria-label="Permalink to &quot;可运行 Demo：SBOM 覆盖、漏洞分级与支持期暴露&quot;">​</a></h2><p>脚本复算四件事：SBOM 覆盖率；120 条命中经 VEX 去掉 46 条后，74 条受影响 CVE 按组件聚合分 P0/P1/P2；逐条修与组件升级的人日及 36 人日/月产能；支持期与寿命错配的暴露及延长成本；并用 <code>datetime</code> 演示报告时钟。保存为 <code>cyber_sbom.py</code> 后执行 <code>python cyber_sbom.py</code>。</p><pre><code># cyber_sbom.py -- SBOM 覆盖率、漏洞分级处置与支持期暴露（构造算例）
from datetime import datetime, timedelta

TOTAL, MISSING = 412, 39
COVERAGE = (TOTAL - MISSING) / TOTAL * 100
print(&quot;一、SBOM 完整性&quot;)
print(f&quot;  组件 {TOTAL} 个，缺版本号或 purl 的 {MISSING} 个，可关联覆盖率 {COVERAGE:.2f}%&quot;)
print(f&quot;  扫描命中 120 条；VEX 判定不受影响 46 条，确认受影响 74 条，需进入修复队列。&quot;)

# 按上游组件聚合：name, cve 数, 最高 CVSS, 最高 EPSS, 是否在 KEV, 组件升级人日, 等级
groups = [
    (&quot;OpenSSL 3.0.x&quot;, 6, 9.8, 0.62, True, 5, &quot;P0&quot;),
    (&quot;Linux kernel 6.1&quot;, 9, 8.8, 0.12, False, 8, &quot;P0&quot;),
    (&quot;zlib 1.2.13&quot;, 2, 8.2, 0.15, False, 2, &quot;P0&quot;),
    (&quot;BusyBox 1.36&quot;, 4, 8.6, 0.08, False, 3, &quot;P1&quot;),
    (&quot;libcurl 8.2&quot;, 3, 7.5, 0.04, False, 2, &quot;P1&quot;),
    (&quot;systemd 254&quot;, 5, 7.2, 0.02, False, 3, &quot;P1&quot;),
    (&quot;nginx 1.24&quot;, 3, 7.8, 0.05, False, 2, &quot;P1&quot;),
    (&quot;OpenSSH 9.3&quot;, 2, 6.8, 0.03, False, 2, &quot;P2&quot;),
    (&quot;Python 3.11&quot;, 4, 6.5, 0.01, False, 4, &quot;P2&quot;),
    (&quot;其他 40 个组件&quot;, 36, 5.5, 0.005, False, 12, &quot;P2&quot;),
]
CAP_DAYS = 36.0     # 安全修复容量：人日/月
SLA = {&quot;P0&quot;: 14, &quot;P1&quot;: 30, &quot;P2&quot;: 90}
NAIVE = {&quot;P0&quot;: 2.5, &quot;P1&quot;: 1.5, &quot;P2&quot;: 0.3}
counts, effort = {&quot;P0&quot;: 0, &quot;P1&quot;: 0, &quot;P2&quot;: 0}, {&quot;P0&quot;: 0, &quot;P1&quot;: 0, &quot;P2&quot;: 0}
print(&quot;\\n二、按上游组件聚合后的修复队列&quot;)
print(&quot;  组件               CVE数  最高CVSS  EPSS   KEV   等级  升级人日&quot;)
for name, n, cvss, epss, kev, days, tier in groups:
    counts[tier] += n
    effort[tier] += days
    print(f&quot;  {name:&lt;18} {n:&gt;4}   {cvss:&gt;5.1f}   {epss:&gt;4.2f}   {&#39;是&#39; if kev else &#39;否&#39;:&lt;2}   {tier:&lt;3}  {days:&gt;4}&quot;)
raw = sum(counts[t] * NAIVE[t] for t in counts)
clustered = sum(effort.values())
print(f&quot;  受影响 CVE 合计 {sum(counts.values())} 条：P0={counts[&#39;P0&#39;]}、P1={counts[&#39;P1&#39;]}、P2={counts[&#39;P2&#39;]}&quot;)
print(f&quot;  逐条修复估算 {raw:.1f} 人日；按组件升级聚合 {clustered:.0f} 人日，节省 {raw-clustered:.1f} 人日&quot;)
print(f&quot;  按 {CAP_DAYS:.0f} 人日/月：P0={effort[&#39;P0&#39;]}、P1={effort[&#39;P1&#39;]}、P2={effort[&#39;P2&#39;]} 人日&quot;)
print(f&quot;  逐条修复时 P0 约需 {counts[&#39;P0&#39;]*NAIVE[&#39;P0&#39;]/CAP_DAYS*30:.0f} 天，超过 {SLA[&#39;P0&#39;]} 天时限；聚合后约 {effort[&#39;P0&#39;]/CAP_DAYS*30:.0f} 天。&quot;)
print(f&quot;  P0+P1 合计 {effort[&#39;P0&#39;]+effort[&#39;P1&#39;]} 人日，约 {(effort[&#39;P0&#39;]+effort[&#39;P1&#39;])/CAP_DAYS*30:.0f} 天，可压进 P1 的 {SLA[&#39;P1&#39;]} 天窗口。&quot;)

print(&quot;\\n三、支持期与未修复暴露&quot;)
MONTHLY, SUPPORT_M, LIFE_M = 2000, 60, 84
unsupported = MONTHLY * (LIFE_M - SUPPORT_M)
print(f&quot;  月出货 {MONTHLY} 台、支持 {SUPPORT_M} 个月、预期使用 {LIFE_M} 个月&quot;)
print(f&quot;  稳态下超出支持期的在网设备 = {MONTHLY} x {LIFE_M-SUPPORT_M} = {unsupported:,} 台&quot;)
EXTRA_REL, REL_DAYS, DAY_COST, TEST_RIG = 4, 8, 1800, 40000
ext_days = 2 * EXTRA_REL * REL_DAYS
ext_cost = ext_days * DAY_COST + TEST_RIG
print(f&quot;  延长 2 年支持：每年 {EXTRA_REL} 次安全版本 x {REL_DAYS} 人日 = {ext_days} 人日，约 {ext_cost:,} 元&quot;)
print(f&quot;  摊到 {unsupported:,} 台 = {ext_cost/unsupported:.2f} 元/台；若每年 2% 设备遇利用事件、单次 600 元，期望损失 {unsupported*0.02*600:,.0f} 元/年。&quot;)

print(&quot;\\n四、CRA 报告时钟（以 2026-12-01 08:00 UTC 知悉在野利用为例）&quot;)
aware = datetime(2026, 12, 1, 8, 0)
fix_at = datetime(2026, 12, 10, 12, 0)
fmt = &quot;%Y-%m-%d %H:%M UTC&quot;
print(&quot;  早期预警（+24h）  :&quot;, (aware + timedelta(hours=24)).strftime(fmt))
print(&quot;  完整通报（+72h）  :&quot;, (aware + timedelta(hours=72)).strftime(fmt))
print(&quot;  纠正措施可用      :&quot;, fix_at.strftime(fmt))
print(&quot;  最终报告（措施可用+14 天）:&quot;, (fix_at + timedelta(days=14)).strftime(fmt))
</code></pre><p>运行脚本，实际输出如下（Python 3.12）：</p><pre><code>一、SBOM 完整性
  组件 412 个，缺版本号或 purl 的 39 个，可关联覆盖率 90.53%
  扫描命中 120 条；VEX 判定不受影响 46 条，确认受影响 74 条，需进入修复队列。

二、按上游组件聚合后的修复队列
  组件               CVE数  最高CVSS  EPSS   KEV   等级  升级人日
  OpenSSL 3.0.x         6     9.8   0.62   是    P0      5
  Linux kernel 6.1      9     8.8   0.12   否    P0      8
  zlib 1.2.13           2     8.2   0.15   否    P0      2
  BusyBox 1.36          4     8.6   0.08   否    P1      3
  libcurl 8.2           3     7.5   0.04   否    P1      2
  systemd 254           5     7.2   0.02   否    P1      3
  nginx 1.24            3     7.8   0.05   否    P1      2
  OpenSSH 9.3           2     6.8   0.03   否    P2      2
  Python 3.11           4     6.5   0.01   否    P2      4
  其他 40 个组件            36     5.5   0.01   否    P2     12
  受影响 CVE 合计 74 条：P0=17、P1=15、P2=42
  逐条修复估算 77.6 人日；按组件升级聚合 43 人日，节省 34.6 人日
  按 36 人日/月：P0=15、P1=10、P2=18 人日
  逐条修复时 P0 约需 35 天，超过 14 天时限；聚合后约 12 天。
  P0+P1 合计 25 人日，约 21 天，可压进 P1 的 30 天窗口。

三、支持期与未修复暴露
  月出货 2000 台、支持 60 个月、预期使用 84 个月
  稳态下超出支持期的在网设备 = 2000 x 24 = 48,000 台
  延长 2 年支持：每年 4 次安全版本 x 8 人日 = 64 人日，约 155,200 元
  摊到 48,000 台 = 3.23 元/台；若每年 2% 设备遇利用事件、单次 600 元，期望损失 576,000 元/年。

四、CRA 报告时钟（以 2026-12-01 08:00 UTC 知悉在野利用为例）
  早期预警（+24h）  : 2026-12-02 08:00 UTC
  完整通报（+72h）  : 2026-12-04 08:00 UTC
  纠正措施可用      : 2026-12-10 12:00 UTC
  最终报告（措施可用+14 天）: 2026-12-24 12:00 UTC
</code></pre><p>这组输出给出四个行动信号。第一，<strong>90.53% 的 SBOM 覆盖率不是“接近完成”</strong>：缺版本/purl 的 39 个组件恰是扫描器无法关联的部分；哪怕 5 个含漏洞，也可能让 P0 漏项、让预警基于不完整事实。第二，<strong>VEX 把 120 条降到 74 条，但每条都要有依据与有效期</strong>：not affected 要说明是未编译、不可达、已有缓解还是仅不适用。第三，<strong>产能账决定处置策略</strong>：逐条修 77.6 人日、P0 约 35 天；按组件升级聚合 43 人日，P0 约 12 天、P0+P1 约 21 天，能压进 SLA。第四，<strong>支持期要按预期使用时间设计</strong>：支持 60 个月、现场用 84 个月，稳态有 48,000 台无安全更新；延长 2 年约 64 人日、15.52 万元。</p><p>报告时钟说明：<strong>24h/72h/14d 是“动作时限”，不是“修复时限”</strong>；本例 12-02 08:00 前早期预警、12-04 08:00 前完整通报，12-10 12:00 修复可用则最终报告不晚于 12-24 12:00。</p><h2 id="工程机制-从构建到售后的证据链" tabindex="-1">工程机制：从构建到售后的证据链 <a class="header-anchor" href="#工程机制-从构建到售后的证据链" aria-label="Permalink to &quot;工程机制：从构建到售后的证据链&quot;">​</a></h2><p><strong>SBOM 生成与维护</strong>：在 CI 中从源码依赖、构建系统、容器镜像与固件包自动生成 SPDX 或 CycloneDX，记录组件名、版本、purl/CPE、供应商、许可、依赖与哈希；签名并与构建号、固件版本、批次关联，每次发版或补丁都重新生成、存档。供应商组件要随交付提供 SBOM 与漏洞通知，关键组件的 EOL 与安全补丁承诺写进合同。</p><p><strong>漏洞响应</strong>：持续扫描（SCA、镜像扫描、Pentest、CVE 订阅）→ 去重与 VEX → 按 CVSS/EPSS/KEV/可达性/暴露面分级 → 修复或缓解 → 验证 → 发布 → 通知与复盘。在野利用走快速通道：24 小时内评估影响版本与缓解、72 小时内完成通报。对外提供 <code>security.txt</code> 与 CVD 流程；P0 要有紧急发布与回滚方案。</p><p><strong>安全更新</strong>：更新包须签名并经设备验证，采用 A/B 分区或可回滚机制；灰度到小批量，观察启动、功能与连通再放量；失败自动回到旧槽位并记录原因。安全更新也要回归测试、保留回退路径，并在支持期声明中写清。机制见 <a href="/system/04-hw-sw/ota-rollback.html">OTA、A/B 分区与回滚</a> 与 <a href="/system/04-hw-sw/boot-chain.html">启动链与安全启动</a>。</p><p><strong>支持期管理</strong>：在合同、说明书与官网明示支持期起算日、结束日与覆盖版本；建立组件 EOL 清单，提前替代或 LTB；对延长或终止支持给出政策与迁移路径。支持期不是保修：保修覆盖硬件故障，支持期覆盖漏洞与安全更新，两者可不同但须写清。与 <a href="/system/07-productization/lifecycle.html">生命周期与版本管理</a>、<a href="/system/07-productization/supply-chain.html">供应链与元器件风险</a>、<a href="/system/07-productization/sqe-ppap.html">SQE 与 PPAP</a> 协同，把组件 EOL 与补丁能力纳入供应评审。</p><h2 id="失效反例-sbom-是-excel、只看-cvss、支持期等于保修" tabindex="-1">失效反例：SBOM 是 Excel、只看 CVSS、支持期等于保修 <a class="header-anchor" href="#失效反例-sbom-是-excel、只看-cvss、支持期等于保修" aria-label="Permalink to &quot;失效反例：SBOM 是 Excel、只看 CVSS、支持期等于保修&quot;">​</a></h2><p><strong>反例一：发布前手工导出一份 SBOM。</strong> 39 个组件缺版本；CVE 警报来了，无法判断哪些固件与批次受影响，只能全量排查，24 小时预警发不出去。验证：构建自动生成 SBOM，发版门禁要求版本/purl 覆盖率 100%；演练“抽一个历史 CVE，5 分钟内定位受影响版本与序列号段”。</p><p><strong>反例二：只看 CVSS，或只看“有没有利用”。</strong> 只看 CVSS 会把 9 分但不可达的漏洞排到前面，挤占 P0 产能；只看 KEV 会漏掉尚未在野利用但攻击面大的问题。验证：CVSS + EPSS + KEV + 可达性/暴露面分级，保留理由与时间戳；P0 逐条复核，P1/P2 按组件升级。</p><p><strong>反例三：把支持期写成保修期。</strong> 保修 2 年、支持期 2 年，现场设计寿命 7 年；2 年后漏洞不修，证书过期、组件 EOL。验证：支持期以预期使用与法规为准；建立“支持期—寿命—备件—组件 EOL”四列表；对超期设备给出迁移、换机或付费延保。</p><p><strong>反例四：报告流程只在法务抽屉里。</strong> 没有值班人、模板与“知悉”判定；安全团队先内部排期，三天后才通知法务，24 与 72 小时时限已过。验证：每季度做“在野利用”桌面演练，从收到情报开始计时，产出早期预警与完整通报草稿，检查联系人与 SRP 账号。</p><aside class="callout warn"><div class="callout-title">边界提醒</div><p>合规证据只能证明“流程与设计在某一时点满足要求”，不能保证产品不被攻破。CRA 报告义务、适用范围与期限以欧盟官方文本与主管机构解释为准；本文是工程视角，不构成法律意见，具体市场请让法务核对现行法规、标准与客户合同。</p></aside><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>是否完成“市场 × 产品类别 × 适用法规”矩阵：CRA、RED/EN 18031、NIS2、IEC 62443 是否适用，谁负责？</li><li>SBOM 是否由构建自动生成（SPDX/CycloneDX）、签名，并关联固件版本、构建号、批次/序列号；版本/purl 覆盖率是否 100%？</li><li>是否建立持续漏洞扫描与组件级 VEX；VEX 是否有依据、有效期、审批人；命中项中哪些 not affected、哪些 affected？</li><li>是否有分级规则（CVSS + EPSS + KEV + 可达性/暴露面）与处置 SLA；是否按上游组件聚合升级，产能是否覆盖 P0/P1？</li><li>是否定义“知悉”判定、24h/72h/14d（或严重事件 1 个月）报告流程、值班人、对外口径、SRP 提交与归档？</li><li>支持期是否按预期使用时间与法规确定并在合同/说明书/官网明示；组件 EOL、LM/备件与延长支持是否预算？</li><li>安全更新是否签名、可验证、支持 A/B 回滚与灰度；更新失败如何恢复；旧版本是否仍可回退？</li><li>是否建立漏洞披露入口（security.txt/CVD）并明确受理、反馈、CVE 分配与致谢政策？</li><li>技术文档、SBOM/VEX、评估与测试报告、更新记录、事件与报告记录是否可审计、可检索、保留至要求期限？</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜Regulation (EU) 2024/2847（CRA）及欧盟委员会 CRA 官方页面</strong>：生效 2024-12-10、报告义务适用 2026-09-11、主体义务适用 2027-12-11；在野利用漏洞与严重事件的 24h/72h 及最终报告时限；支持期与漏洞处理义务。条款以 EUR-Lex 原文与委员会指南为准。</li><li><strong>A｜CRA Article 13(8) 与欧盟委员会 CRA 指南/FAQ（支持期）</strong>：支持期应反映预期使用时间，至少 5 年（预期使用更短者除外）；本文支持期与超期暴露算例依此构造。</li><li><strong>A｜ENISA SBOM 资料与 CRA Single Reporting Platform 说明</strong>：SBOM 的机器可读格式、组件标识与漏洞关联；报告通过 SRP 提交至 CSIRT/ENISA。SPDX 为 ISO/IEC 5962:2021；CycloneDX 1.6 已形成 ECMA-424 标准（版本以发布方为准）。</li><li><strong>A｜FIRST CVSS（含 v3.1/v4.0）与 EPSS、CISA KEV 目录</strong>：严重性评分、利用概率与在野利用清单；本文分级阈值为工程示例，实际应标注版本、时间戳并结合可达性/暴露面。</li><li><strong>B｜ISO/IEC 29147:2018（漏洞披露）、ISO/IEC 30111:2019（漏洞处理）与 IEC 62443-4-1/-4-2</strong>：漏洞披露/处置流程与工业控制系统安全开发生命周期、组件要求；具体条款以标准原文为准。</li><li><strong>D｜本文算例与工程经验</strong>：412 个组件/39 个缺版本、120 条命中/74 条受影响、P0/P1/P2 与人日、36 人日/月产能、支持 60/使用 84 个月、延长支持 64 人日与 15.52 万元、报告时间示例均为构造算例，不代表任何真实产品。</li></ul><p>以上来源检索与核对截至 2026-12；CRA 的配套标准、指南与执行实践仍在演进。产品网络安全合规与支持期承诺请以欧盟官方文本、主管机构要求、现行标准、合同与法务意见为准；本页不构成法律意见或安全保证。</p>`,38)])])}const P=o(s,[["render",a]]);export{c as __pageData,P as default};
