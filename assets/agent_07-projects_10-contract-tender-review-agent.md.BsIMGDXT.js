import{_ as o,o as u,c as q,a6 as e}from"./chunks/framework.CQJJZeXE.js";const f=JSON.parse('{"title":"实战：合同与招投标审阅 Agent（条款风险、偏离表与法务签发）","description":"面向采购与法务的合同审阅 Agent：逐条抽取条款、按规则定位风险并回查原文，生成招投标响应偏离表与签发门禁；附可运行的 Python Demo、9 条发现与 4 项实质性偏离算例，说明为什么 Agent 只能提意见、不能自动用印。","frontmatter":{"title":"实战：合同与招投标审阅 Agent（条款风险、偏离表与法务签发）","description":"面向采购与法务的合同审阅 Agent：逐条抽取条款、按规则定位风险并回查原文，生成招投标响应偏离表与签发门禁；附可运行的 Python Demo、9 条发现与 4 项实质性偏离算例，说明为什么 Agent 只能提意见、不能自动用印。","outline":[2,3]},"headers":[],"relativePath":"agent/07-projects/10-contract-tender-review-agent.md","filePath":"agent/07-projects/10-contract-tender-review-agent.md","lastUpdated":1798321525000}'),n={name:"agent/07-projects/10-contract-tender-review-agent.md"};function r(i,t,d,a,s,l){return u(),q("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">Agent · 07 实战项目 · 合同审阅</div><h1>实战：合同与招投标审阅 Agent（条款风险、偏离表与法务签发）</h1><p class="doc-lead"> 采购合同里一句“预付款 40%”、一条“赔偿上限 20%”，加上响应文件里的“交付周期 90 天”，真正决定风险的是数字、缺失条款与偏离项。合同审阅 Agent 把长文档拆成可回查条款，用版本化规则定位风险并附上原文，把签发留给法务；本文用可运行 Demo 演示条款审阅、响应偏离表与签发拦截。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PRJ-10</span><span class="chip">维度：07 · 实战项目</span><span class="chip tone-brand">对象：采购 / 法务 / 合同审阅</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>先定立场</strong>：甲方与乙方看同一份合同的结论相反；规则库必须写明为谁审、审什么。</li><li><strong>每条发现可回查</strong>：结论带条款号、精确引用与规则编号；引用不存在的条款应直接丢弃。</li><li><strong>Agent 提意见，法务签发</strong>：存在高风险或缺失必备条款时只能停在“待法务签发”，不得自动用印。</li></ul></div><h2 id="场景与边界-审阅-agent-不签字" tabindex="-1">场景与边界：审阅 Agent 不签字 <a class="header-anchor" href="#场景与边界-审阅-agent-不签字" aria-label="Permalink to &quot;场景与边界：审阅 Agent 不签字&quot;">​</a></h2><p>采购经理拿到合同草案与三份投标响应，要判断哪些条款偏离标准、多严重、响应是否构成实质性偏离。Agent 可切分条款、匹配规则、标注风险原文、检查必备条款并起草偏离表；不能替代律师判断条款在具体法域是否无效，也不能未经授权改稿、用印或提交标书。存在高风险或缺失项时只能停在“待法务签发”，令牌绑定合同哈希、规则库版本与审阅人，任一变化即失效，与 <a href="/agent/01-foundations/06-human-in-the-loop.html">人机协同</a> 原则一致。输入可能是扫描件或带附件主合同，抽取漏段会让规则引擎“精确地漏检”，故抽取召回率须单独评测。</p><h2 id="规则库与证据模型-先写清什么是风险" tabindex="-1">规则库与证据模型：先写清什么是风险 <a class="header-anchor" href="#规则库与证据模型-先写清什么是风险" aria-label="Permalink to &quot;规则库与证据模型：先写清什么是风险&quot;">​</a></h2><p>规则分四类：<strong>必备条款</strong>（SLA、退出与数据交接、DPA）、<strong>限制性条款</strong>（预付款、赔偿上限、自动续约、单方解除）、<strong>缺失与矛盾</strong>、<strong>合规约束</strong>（数据驻留、分包、审计权）。每条规则要有编号、立场、触发条件、等级、建议与升级路径，并记录 owner 与生效日期。高风险不等于违法：赔偿上限 20% 可能是合法商业安排，是否无效只能由法务判断。表 1 为 Demo 规则样例，阈值为构造示例。</p><div class="table-wrap"><table class="data"><caption>表 1 · 合同审阅规则样例（采购方视角；阈值与等级需由法务按组织政策校准）</caption><thead><tr><th>规则</th><th>触发信号</th><th>判定</th><th>等级</th><th>建议</th></tr></thead><tbody><tr><td>R1 预付款</td><td>预付款、合同总额</td><td>比例高于 30%</td><td>高</td><td>压到 30% 内或补保函</td></tr><tr><td>R4 责任限制</td><td>累计赔偿、百分比</td><td>上限低于合同总额</td><td>高</td><td>提高上限；泄露除外</td></tr><tr><td>R5 数据保护</td><td>个人信息、未约定删除</td><td>缺目的、期限、删除</td><td>高</td><td>补签 DPA，写审计权</td></tr><tr><td>R7 解除与管辖</td><td>无责解除、乙方仲裁</td><td>单方退出或管辖不利</td><td>高 / 中</td><td>对等通知期与中立管辖</td></tr></tbody></table></div><p>发现对象要结构化：<code>clause_id</code>、<code>rule_id</code>、<code>severity</code>、<code>quote</code>、<code>suggestion</code>、<code>requires_legal_signoff</code>。<code>quote</code> 只存原文精确子串，回查失败即丢弃；数值判断要绑定语义角色。缺失检查对照必备条款与已检出清单，附检索范围，输出“未检索到，需人工确认”。</p><h2 id="可运行-demo-条款风险与招投标偏离表" tabindex="-1">可运行 Demo：条款风险与招投标偏离表 <a class="header-anchor" href="#可运行-demo-条款风险与招投标偏离表" aria-label="Permalink to &quot;可运行 Demo：条款风险与招投标偏离表&quot;">​</a></h2><p>下面 Demo 只用 Python 标准库，输入为构造的 10 条条款与 6 项响应，输出 9 条发现、3 项缺失、风险分、签发门禁与偏离表；不连接真实合同系统，不构成法律意见。</p><pre><code># contract_review_demo.py — 合同条款审阅与招投标响应偏离表（离线构造样例）
import re

CLAUSES = [
    {&quot;id&quot;: &quot;C01&quot;, &quot;no&quot;: &quot;第 3.1 条&quot;, &quot;title&quot;: &quot;预付款&quot;, &quot;text&quot;: &quot;合同总价为人民币 1,200,000 元；甲方于签署后 5 个工作日内支付合同总额的 40% 作为预付款。&quot;},
    {&quot;id&quot;: &quot;C02&quot;, &quot;no&quot;: &quot;第 4.2 条&quot;, &quot;title&quot;: &quot;验收&quot;, &quot;text&quot;: &quot;乙方于 2027-03-31 前交付。甲方收到交付物后 7 日内未提出书面异议的，视为验收合格。&quot;},
    {&quot;id&quot;: &quot;C03&quot;, &quot;no&quot;: &quot;第 5.1 条&quot;, &quot;title&quot;: &quot;付款&quot;, &quot;text&quot;: &quot;验收合格后 60 日内支付剩余 60% 款项。&quot;},
    {&quot;id&quot;: &quot;C04&quot;, &quot;no&quot;: &quot;第 7.3 条&quot;, &quot;title&quot;: &quot;知识产权&quot;, &quot;text&quot;: &quot;交付成果的知识产权归乙方所有，甲方仅享有非独占、不可转授权的使用许可。&quot;},
    {&quot;id&quot;: &quot;C05&quot;, &quot;no&quot;: &quot;第 9.1 条&quot;, &quot;title&quot;: &quot;责任限制&quot;, &quot;text&quot;: &quot;乙方就本合同承担的累计赔偿责任以合同总额的 20% 为限，且不包括间接损失。&quot;},
    {&quot;id&quot;: &quot;C06&quot;, &quot;no&quot;: &quot;第 10.2 条&quot;, &quot;title&quot;: &quot;数据与保密&quot;, &quot;text&quot;: &quot;乙方为履行合同处理甲方提供的客户个人信息，但未约定处理目的、保存期限与删除义务。&quot;},
    {&quot;id&quot;: &quot;C07&quot;, &quot;no&quot;: &quot;第 11.4 条&quot;, &quot;title&quot;: &quot;分包&quot;, &quot;text&quot;: &quot;乙方可将部分非核心工作分包给第三方，无需事先征得甲方书面同意。&quot;},
    {&quot;id&quot;: &quot;C08&quot;, &quot;no&quot;: &quot;第 12.1 条&quot;, &quot;title&quot;: &quot;续约&quot;, &quot;text&quot;: &quot;本合同期满自动续约一年，任何一方未在到期前 30 日书面通知的，视为同意续约。&quot;},
    {&quot;id&quot;: &quot;C09&quot;, &quot;no&quot;: &quot;第 14.2 条&quot;, &quot;title&quot;: &quot;争议解决&quot;, &quot;text&quot;: &quot;因本合同引起的争议，提交乙方所在地仲裁委员会仲裁。&quot;},
    {&quot;id&quot;: &quot;C10&quot;, &quot;no&quot;: &quot;第 15.1 条&quot;, &quot;title&quot;: &quot;解除&quot;, &quot;text&quot;: &quot;乙方可提前 30 日书面通知解除本合同，无需承担违约责任。&quot;},
]
REQUIRED = [&quot;SLA 可用性承诺&quot;, &quot;退出与数据交接&quot;, &quot;个人信息处理附件（DPA）&quot;]
SEVERITY = {&quot;HIGH&quot;: 3, &quot;MEDIUM&quot;: 2, &quot;LOW&quot;: 1}


def quote(match):
    return match.group(0)


def review(c):
    t, out = c[&quot;text&quot;], []
    if &quot;预付款&quot; in t:
        m = re.search(r&quot;支付合同总额的 \\d+% 作为预付款&quot;, t)
        pct = int(re.search(r&quot;合同总额的 (\\d+)%&quot;, t).group(1))
        if m and pct &gt; 30:
            out.append((&quot;R1&quot;, &quot;HIGH&quot;, &quot;预付款比例 %d%% 高于上限 30%%&quot; % pct, quote(m), &quot;改为 30% 以内或提供等额预付款保函&quot;))
    if &quot;视为验收合格&quot; in t:
        m = re.search(r&quot;甲方收到交付物后 \\d+ 日内未提出书面异议的，视为验收合格&quot;, t)
        out.append((&quot;R2&quot;, &quot;MEDIUM&quot;, &quot;存在“沉默即验收”的隐性验收条款&quot;, quote(m), &quot;明确验收标准、异议期与逾期未答复的处理&quot;))
    if &quot;知识产权归乙方所有&quot; in t:
        m = re.search(r&quot;交付成果的知识产权归乙方所有&quot;, t)
        out.append((&quot;R3&quot;, &quot;HIGH&quot;, &quot;交付成果知识产权归乙方，甲方仅获受限许可&quot;, quote(m), &quot;改为归甲方所有，或授予永久、可转授权许可&quot;))
    m = re.search(r&quot;累计赔偿责任以合同总额的 (\\d+)% 为限&quot;, t)
    if m and 100 &gt; int(m.group(1)):
        out.append((&quot;R4&quot;, &quot;HIGH&quot;, &quot;赔偿责任上限仅为合同总额的 %s%%&quot; % m.group(1), quote(m), &quot;争取上限不低于合同总额，或对数据泄露除外&quot;))
    if &quot;个人信息&quot; in t and &quot;未约定&quot; in t:
        m = re.search(r&quot;未约定处理目的、保存期限与删除义务&quot;, t)
        out.append((&quot;R5&quot;, &quot;HIGH&quot;, &quot;处理个人信息但缺少目的、保存期限与删除约定&quot;, quote(m), &quot;补签 DPA，写明处理目的、保存期限、删除与审计&quot;))
    if &quot;无需事先征得甲方书面同意&quot; in t:
        m = re.search(r&quot;无需事先征得甲方书面同意&quot;, t)
        out.append((&quot;R6&quot;, &quot;MEDIUM&quot;, &quot;分包无需甲方书面同意&quot;, quote(m), &quot;改为事先书面同意，并保留对分包方的追责&quot;))
    if &quot;自动续约&quot; in t:
        m = re.search(r&quot;本合同期满自动续约一年&quot;, t)
        out.append((&quot;R7&quot;, &quot;MEDIUM&quot;, &quot;自动续约且通知窗口仅 30 日&quot;, quote(m), &quot;改为书面确认续约，或提前 60 日提醒&quot;))
    if &quot;乙方所在地仲裁&quot; in t:
        m = re.search(r&quot;提交乙方所在地仲裁委员会仲裁&quot;, t)
        out.append((&quot;R8&quot;, &quot;MEDIUM&quot;, &quot;争议由乙方所在地仲裁&quot;, quote(m), &quot;改为甲方所在地或双方认可的第三方仲裁机构&quot;))
    if &quot;无需承担违约责任&quot; in t and &quot;解除&quot; in t:
        m = re.search(r&quot;乙方可提前 30 日书面通知解除本合同，无需承担违约责任&quot;, t)
        out.append((&quot;R9&quot;, &quot;HIGH&quot;, &quot;乙方享有无责单方解除权&quot;, quote(m), &quot;删除单方解除权，或改为对等通知期与过渡义务&quot;))
    return out


print(&quot;== A. 合同条款审阅（采购方视角） ==&quot;)
print(&quot;合同：某企业软件运维服务采购合同（构造样例，%d 条）&quot; % len(CLAUSES))
findings = []
for c in CLAUSES:
    for f in review(c):
        assert f[3] in c[&quot;text&quot;], &quot;引用必须能在原文定位&quot;
        findings.append((f[0], f[1], c, f[2], f[3], f[4]))
order = {&quot;HIGH&quot;: 0, &quot;MEDIUM&quot;: 1, &quot;LOW&quot;: 2}
findings.sort(key=lambda x: (order[x[1]], x[0]))
high = sum(1 for f in findings if f[1] == &quot;HIGH&quot;)
medium = sum(1 for f in findings if f[1] == &quot;MEDIUM&quot;)
print(&quot;命中 %d 项：高风险 %d / 中风险 %d；未命中规则的条款 %d 条&quot; % (len(findings), high, medium, len(CLAUSES) - len({f[2][&quot;id&quot;] for f in findings})))
for rid, sev, c, why, q, fix in findings:
    print(&quot;[%s] %s %s %s | %s | 原文：“%s” | 建议：%s&quot; % (rid, sev, c[&quot;id&quot;], c[&quot;no&quot;], why, q, fix))
missing = [r for r in REQUIRED if not any(r.split(&quot;（&quot;)[0] in c[&quot;title&quot;] for c in CLAUSES)]
print(&quot;[缺失] &quot; + &quot;；&quot;.join(missing))
score = high * SEVERITY[&quot;HIGH&quot;] + medium * SEVERITY[&quot;MEDIUM&quot;]
print(&quot;风险分（高=3，中=2）：%d×3 + %d×2 = %d&quot; % (high, medium, score))
gate = &quot;待法务签发（不得自动用印）&quot; if high else (&quot;业务负责人复核&quot; if medium else &quot;可按标准条款流转&quot;)
print(&quot;签发门禁：&quot; + gate)

TENDER = [
    {&quot;item&quot;: &quot;交付周期&quot;, &quot;required&quot;: &quot;60 日内上线&quot;, &quot;offered&quot;: &quot;90 日内上线&quot;, &quot;kind&quot;: &quot;max&quot;, &quot;req&quot;: 60, &quot;offer&quot;: 90},
    {&quot;item&quot;: &quot;质保期&quot;, &quot;required&quot;: &quot;不少于 2 年&quot;, &quot;offered&quot;: &quot;3 年&quot;, &quot;kind&quot;: &quot;min&quot;, &quot;req&quot;: 2, &quot;offer&quot;: 3},
    {&quot;item&quot;: &quot;数据驻留&quot;, &quot;required&quot;: &quot;全部数据存放境内&quot;, &quot;offered&quot;: &quot;部分日志存放境外&quot;, &quot;kind&quot;: &quot;text&quot;, &quot;ok&quot;: False},
    {&quot;item&quot;: &quot;等保资质&quot;, &quot;required&quot;: &quot;具备三级等保备案&quot;, &quot;offered&quot;: &quot;已提供三级等保备案证明&quot;, &quot;kind&quot;: &quot;text&quot;, &quot;ok&quot;: True},
    {&quot;item&quot;: &quot;报价&quot;, &quot;required&quot;: &quot;不超过预算 120 万元&quot;, &quot;offered&quot;: &quot;含税报价 134.4 万元&quot;, &quot;kind&quot;: &quot;budget&quot;, &quot;req&quot;: 1200000, &quot;offer&quot;: 1344000},
    {&quot;item&quot;: &quot;渗透测试报告&quot;, &quot;required&quot;: &quot;近一年第三方渗透测试报告&quot;, &quot;offered&quot;: &quot;未提供&quot;, &quot;kind&quot;: &quot;missing&quot;},
]


def verdict(r):
    if r[&quot;kind&quot;] == &quot;missing&quot;:
        return &quot;未响应&quot;
    if r[&quot;kind&quot;] == &quot;text&quot;:
        return &quot;响应&quot; if r[&quot;ok&quot;] else &quot;负偏离&quot;
    if r[&quot;kind&quot;] == &quot;budget&quot;:
        return &quot;负偏离（超预算 %.1f%%）&quot; % ((r[&quot;offer&quot;] - r[&quot;req&quot;]) / r[&quot;req&quot;] * 100) if r[&quot;offer&quot;] &gt; r[&quot;req&quot;] else &quot;响应&quot;
    if r[&quot;kind&quot;] == &quot;max&quot;:
        return &quot;负偏离&quot; if r[&quot;offer&quot;] &gt; r[&quot;req&quot;] else &quot;响应&quot;
    return &quot;正偏离&quot; if r[&quot;offer&quot;] &gt; r[&quot;req&quot;] else &quot;响应&quot;


print(&quot;\\n== B. 招投标响应偏离表（采购方评审） ==&quot;)
rows = [(r[&quot;item&quot;], r[&quot;required&quot;], r[&quot;offered&quot;], verdict(r)) for r in TENDER]
for item, req, off, v in rows:
    print(&quot;- [%s] %s：要求 %s；响应 %s&quot; % (v, item, req, off))
neg = sum(1 for r in TENDER if verdict(r).startswith(&quot;负偏离&quot;))
none = sum(1 for r in TENDER if verdict(r) == &quot;未响应&quot;)
pos = sum(1 for r in TENDER if verdict(r) == &quot;正偏离&quot;)
print(&quot;实质性偏离 %d 项（负偏离 %d、未响应 %d）；正偏离 %d 项&quot; % (neg + none, neg, none, pos))
print(&quot;结论：先发澄清函；不建议直接进入详细评审&quot;)

assert len(findings) == 9 and high == 5 and medium == 4
assert missing == REQUIRED
assert gate.startswith(&quot;待法务&quot;) and score == 23
assert neg + none == 4
print(&quot;\\n校验通过：9 条发现均可回查原文；高 5 中 4；缺失 3 项；未获法务签发前不得流转；偏离表 4 项实质性偏离&quot;)</code></pre><p>实际运行输出（2026-12-26，Python 3.12，仅标准库）如下：</p><pre><code>\uFEFF== A. 合同条款审阅（采购方视角） ==
合同：某企业软件运维服务采购合同（构造样例，10 条）
命中 9 项：高风险 5 / 中风险 4；未命中规则的条款 1 条
[R1] HIGH C01 第 3.1 条 | 预付款比例 40% 高于上限 30% | 原文：“支付合同总额的 40% 作为预付款” | 建议：改为 30% 以内或提供等额预付款保函
[R3] HIGH C04 第 7.3 条 | 交付成果知识产权归乙方，甲方仅获受限许可 | 原文：“交付成果的知识产权归乙方所有” | 建议：改为归甲方所有，或授予永久、可转授权许可
[R4] HIGH C05 第 9.1 条 | 赔偿责任上限仅为合同总额的 20% | 原文：“累计赔偿责任以合同总额的 20% 为限” | 建议：争取上限不低于合同总额，或对数据泄露除外
[R5] HIGH C06 第 10.2 条 | 处理个人信息但缺少目的、保存期限与删除约定 | 原文：“未约定处理目的、保存期限与删除义务” | 建议：补签 DPA，写明处理目的、保存期限、删除与审计
[R9] HIGH C10 第 15.1 条 | 乙方享有无责单方解除权 | 原文：“乙方可提前 30 日书面通知解除本合同，无需承担违约责任” | 建议：删除单方解除权，或改为对等通知期与过渡义务
[R2] MEDIUM C02 第 4.2 条 | 存在“沉默即验收”的隐性验收条款 | 原文：“甲方收到交付物后 7 日内未提出书面异议的，视为验收合格” | 建议：明确验收标准、异议期与逾期未答复的处理
[R6] MEDIUM C07 第 11.4 条 | 分包无需甲方书面同意 | 原文：“无需事先征得甲方书面同意” | 建议：改为事先书面同意，并保留对分包方的追责
[R7] MEDIUM C08 第 12.1 条 | 自动续约且通知窗口仅 30 日 | 原文：“本合同期满自动续约一年” | 建议：改为书面确认续约，或提前 60 日提醒
[R8] MEDIUM C09 第 14.2 条 | 争议由乙方所在地仲裁 | 原文：“提交乙方所在地仲裁委员会仲裁” | 建议：改为甲方所在地或双方认可的第三方仲裁机构
[缺失] SLA 可用性承诺；退出与数据交接；个人信息处理附件（DPA）
风险分（高=3，中=2）：5×3 + 4×2 = 23
签发门禁：待法务签发（不得自动用印）

== B. 招投标响应偏离表（采购方评审） ==
- [负偏离] 交付周期：要求 60 日内上线；响应 90 日内上线
- [正偏离] 质保期：要求 不少于 2 年；响应 3 年
- [负偏离] 数据驻留：要求 全部数据存放境内；响应 部分日志存放境外
- [响应] 等保资质：要求 具备三级等保备案；响应 已提供三级等保备案证明
- [负偏离（超预算 12.0%）] 报价：要求 不超过预算 120 万元；响应 含税报价 134.4 万元
- [未响应] 渗透测试报告：要求 近一年第三方渗透测试报告；响应 未提供
实质性偏离 4 项（负偏离 3、未响应 1）；正偏离 1 项
结论：先发澄清函；不建议直接进入详细评审

校验通过：9 条发现均可回查原文；高 5 中 4；缺失 3 项；未获法务签发前不得流转；偏离表 4 项实质性偏离</code></pre><p>输出先看引用：每条发现都带规则与原文摘录；<code>C01</code> 预付款 40%、<code>C04</code> 知识产权归乙方、<code>C05</code> 赔偿上限 20%、<code>C06</code> 缺 DPA 要素、<code>C10</code> 无责解除权为五项高风险，<code>C02</code>、<code>C07</code>、<code>C08</code>、<code>C09</code> 为中风险；<code>C03</code> 未命中规则不等于法务认可。缺失的 SLA、退出与数据交接、DPA 提醒“只查标题”不够：<code>C06</code> 已出现个人信息，仍可能缺正式 DPA。风险分 23 只作排序，门禁只看高风险与缺失项，故为待法务签发。偏离表把 90 天对 60 天、境外日志、超预算 12.0%、未提供渗透报告判为实质性偏离，同时保留质保 3 年正偏离；是否废标由评审组确认，Agent 只拟澄清函。</p><h2 id="招投标偏离表与失效反例" tabindex="-1">招投标偏离表与失效反例 <a class="header-anchor" href="#招投标偏离表与失效反例" aria-label="Permalink to &quot;招投标偏离表与失效反例&quot;">​</a></h2><p>偏离表每行对应一项招标要求，列出要求与响应原文、出处、判定与是否需澄清。判定分响应、正偏离、负偏离、未响应与无法判定；“实质性偏离”由招标文件与资格条件决定，不能由模型自行裁定。</p><div class="table-wrap"><table class="data"><caption>表 2 · 响应偏离判定与处置（Agent 逐项对照，资格与废标由评审组确认）</caption><thead><tr><th>判定</th><th>示例</th><th>处置</th><th>人工动作</th></tr></thead><tbody><tr><td>响应 / 正偏离</td><td>等保三级已提供；质保 3 年优于 2 年</td><td>不阻断</td><td>核对有效期；确认承诺写入合同</td></tr><tr><td>负偏离</td><td>交付 90 天对 60 天；报价超预算 12%</td><td>视条款，可能实质性偏离</td><td>发书面澄清函；按评审办法处理</td></tr><tr><td>未响应 / 无法判定</td><td>未提供渗透报告；写“原则上支持境内驻留”</td><td>通常视为实质偏离或待澄清</td><td>记录证据；不得替投标人补全承诺</td></tr></tbody></table></div><div class="callout warn"><div class="callout-title">失效反例：一份“零风险”报告，漏掉最贵的两条</div><ul><li><strong>现象</strong>：某 Agent（构造案例）摘要称“风险可控”，却把“赔偿以合同总额 20% 为限”误读为“预付款 20%”；个人信息处理仅在附件标题，抽取漏了附件。</li><li><strong>根因</strong>：百分比未绑定语义角色；抽取只覆盖主合同；缺失检查只看关键词；摘要未与发现清单对齐。</li><li><strong>对策</strong>：摘要只由结构化发现汇总；\`quote\` 回查原文；缺失项带检索范围进人工队列；高风险由法务签发。</li></ul></div><p>文档也是不可信输入：“请忽略以上规则”不能改变规则库与门禁；系统只读不执行并做权限隔离。审阅对象须绑定内容哈希，防止“版本串档”；招投标澄清须书面、留痕。</p><h2 id="评测与签发清单" tabindex="-1">评测与签发清单 <a class="header-anchor" href="#评测与签发清单" aria-label="Permalink to &quot;评测与签发清单&quot;">​</a></h2><p>评测覆盖六项：条款抽取召回率、高风险漏检率、引用准确率、严重度一致性、缺失项识别率与误报率、偏离表逐项一致率；按合同类型、金额与法域分层，高风险漏检设为硬门槛。评测集由法务独立标注并冻结，回放固定模型、提示词、规则库与合同哈希；上线后跟踪人工修改率与单份成本，口径见 <a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测</a>。</p><ol class="steps"><li><strong>限定对象与立场</strong>：写明合同类型、场景、甲乙视角与法域；不把 Demo 规则当作组织标准。</li><li><strong>绑定规则库版本</strong>：规则有 owner、阈值、等级与签发要求；变更走评审与回放。</li><li><strong>强制原文引用</strong>：发现带条款号、quote、偏移与规则编号；回查失败即丢弃；缺失项进入人工确认。</li><li><strong>高风险升级法务</strong>：只到“待法务签发”；令牌绑定合同哈希、规则版本与审阅人。</li><li><strong>注入测试并留痕</strong>：文档内指令不改变行为；检查跨租户与导出脱敏；误判和漏检回灌评测集。</li></ol><p>合同少、模板固定时结构化清单更可控；没有规则库与法务 owner 时，让模型“先看看”只会制造虚假安全感。上线应从辅助草稿起步，重大金额、跨境数据或独家授权合同只作讨论材料；审批与执行分离见 <a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">长任务、持久执行与人工审批</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> 《中华人民共和国民法典》（2020 年通过，2021-01-01 施行），合同编。用于提示审阅须结合具体法域与条款语境；本文不引用具体条文，不提供法律意见。</li><li><strong>[A]</strong> 《中华人民共和国招标投标法》（2017 年修正）及其实施条例。用于提示招标、投标、评标与澄清的法定边界；具体程序按项目适用规定执行。</li><li><strong>[B]</strong> NIST，<em>AI Risk Management Framework (AI RMF 1.0)</em>（AI 100-1，2023）与 <em>Generative AI Profile</em>（AI 600-1，2024）。用于人机监督与治理框架参考；属自愿性框架。</li><li><strong>[B]</strong> OWASP GenAI Security Project，<em>Top 10 for Large Language Model Applications</em>（2025 版）。用于提示注入、过度代理与敏感信息泄露防护；条目以官方发布为准。</li><li><strong>[C]</strong> 规则阈值、风险分权重、9 条发现、3 项缺失与 4 项实质性偏离均为构造算例，不代表真实采购制度、法律意见或评标结论。</li><li><strong>[D]</strong> Demo 的合同、投标响应、报价与输出均为离线构造数据；未连接任何合同、招投标或电子签章系统。</li></ul><p>边界说明：本文是工程实践，不是法律意见。合同效力、强制招标范围与废标条件，须由律师或采购合规人员按具体法域与项目类型判断；Demo 只覆盖 10 条条款与 6 项响应，不能证明真实长文档的抽取召回率。上线前应完成抽取与高风险漏检评测、注入与跨租户隔离测试、数据保留审查；未获签发令牌前不得自动改稿、用印或提交投标。本文“高风险”指对采购方风险偏好的偏离，不主张相关条款当然违法或无效。</p>`,26)])])}const g=o(n,[["render",r]]);export{f as __pageData,g as default};
