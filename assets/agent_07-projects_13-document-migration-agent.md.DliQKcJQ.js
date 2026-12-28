import{_ as o,o as e,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"实战：文档迁移 Agent（链接改写、幂等重跑与可回滚发布）","description":"把旧 Wiki 批量迁到新文档站的 Agent：先盘点 ID 与 slug、预检链接与锚点、改写旧语法，再按批次原子写入、幂等重跑并提供回滚；附可运行 Python Demo，演示 4 篇迁移、2 篇阻断、零字节重跑与 3 删 1 还原的回滚校验。","frontmatter":{"title":"实战：文档迁移 Agent（链接改写、幂等重跑与可回滚发布）","description":"把旧 Wiki 批量迁到新文档站的 Agent：先盘点 ID 与 slug、预检链接与锚点、改写旧语法，再按批次原子写入、幂等重跑并提供回滚；附可运行 Python Demo，演示 4 篇迁移、2 篇阻断、零字节重跑与 3 删 1 还原的回滚校验。","outline":[2,3]},"headers":[],"relativePath":"agent/07-projects/13-document-migration-agent.md","filePath":"agent/07-projects/13-document-migration-agent.md","lastUpdated":1798321525000}'),r={name:"agent/07-projects/13-document-migration-agent.md"};function i(u,t,s,a,l,c){return e(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">Agent · 07 实战项目 · 文档迁移</div><h1>实战：文档迁移 Agent（链接改写、幂等重跑与可回滚发布）</h1><p class="doc-lead"> 文档迁移最危险的不是“少搬了一篇”，而是搬完后链接悄悄失效、同名页面互相覆盖、旧入口仍指向旧地址，而没人说得清哪次批量改了什么。迁移 Agent 的职责不是让模型重写每篇，而是用确定性转换完成 ID→slug 映射、旧链接改写、预检阻断、批次留痕、幂等重跑与可回滚发布；本文用 Demo 展示 4 篇迁移、2 篇阻断、零字节重跑与回滚还原。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PRJ-13</span><span class="chip">维度：07 · 实战项目</span><span class="chip tone-brand">对象：文档工程师 / 平台迁移负责人</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>转换用代码，判断用 Agent</strong>：ID→slug、链接改写、锚点校验必须是确定性脚本；模型可做命名建议与例外归纳，但不能逐篇自由改写正文。</li><li><strong>先预检后写入</strong>：slug 冲突、断链、缺锚点、缺 frontmatter 应在 dry-run 暴露；被阻断的文档不写，依赖它的文档也要挡住。</li><li><strong>可重跑、可回滚</strong>：同一批次重跑要零写入；覆盖或删除前要有备份与清单，回滚只影响本批文件。</li></ul></div><h2 id="场景与边界-迁移不是批量另存" tabindex="-1">场景与边界：迁移不是批量另存 <a class="header-anchor" href="#场景与边界-迁移不是批量另存" aria-label="Permalink to &quot;场景与边界：迁移不是批量另存&quot;">​</a></h2><p>设想旧 Wiki 导出目录：6 篇 Markdown，使用 <code>[[page-id]]</code> wiki 链接与 <code>old:page-id#anchor</code> 旧跳转，每篇带 <code>id</code>、<code>title</code> 与正文。新站要求：路径由 slug 映射表决定；内部链接改为相对 <code>.md</code> 路径；frontmatter 带 <code>title</code>、<code>slug</code>、<code>source_id</code> 与迁移日期；新站已有占位文件的页面覆盖前必须备份；迁移后自动校验链接与锚点；同批重跑不重复写；发布后可一键回滚。Agent 在这里是迁移编排器：读取清单、调用确定性转换、汇总预检、按批准执行、校验证据、报告结果；规则未覆盖的例外（标题改名、合并页面、需人工判断的正文）交给人。</p><p>边界同样重要。迁移不应改变正文语义、删历史评论、丢附件引用，也不应把敏感旧页面搬到公开位置；slug 一旦发布就是 URL 契约，改 slug 必须配重定向。批量写入前要冻结源目录并记录哈希；批次范围、执行人、批准人与回滚窗口要留痕。Demo 只用 6 篇构造文档演示机制，不连接真实 Wiki，也不保证复杂富文本、图片、表格或脚注的完整性。与 <a href="/agent/04-tools-environment/05-files-data-documents.html">文件、表格与文档处理工具</a> 的边界是：本文关注站点结构、链接与发布安全，不讨论 PDF 排版保真。</p><h2 id="迁移映射与预检-slug、链接、锚点与冲突" tabindex="-1">迁移映射与预检：slug、链接、锚点与冲突 <a class="header-anchor" href="#迁移映射与预检-slug、链接、锚点与冲突" aria-label="Permalink to &quot;迁移映射与预检：slug、链接、锚点与冲突&quot;">​</a></h2><p>迁移的第一步是<strong>盘点与映射</strong>。清点源文档的 <code>id</code>、标题、路径、出链、入链、附件、访问范围与负责人；建立 <code>source_id → target_slug</code> 映射，并检查 slug 是否重复、是否与现有页面冲突、是否需要规范化。Demo 中 <code>deploy</code> 与 <code>deploy-copy</code> 都映射到 <code>deploy-guide</code>，政策是保留主文档、阻断副本并提示人工重命名；<code>refund</code> 映射到 <code>refund-policy</code>，新站已有同名占位文件，因此覆盖前要备份。slug 冲突不能靠“后写覆盖先写”或自动加后缀解决：自动加后缀会悄悄改变外链地址，必须由内容 owner 决定。</p><p>第二步是<strong>改写与预检</strong>。识别旧语法并替换：<code>[[invoice]]</code> 变成标题加新路径的 Markdown 链接；<code>old:refund#退款时限</code> 变成 <code>refund-policy.md#退款时限</code>。改写时要注意 Markdown 链接、引用式链接、代码块里的示例文本、HTML 的 <code>href</code>；代码块里的 <code>[[...]]</code> 是示例，不能改写。预检覆盖表 1 的项；能自动判定的阻断，需要人判断的进待确认。Demo 在写入前计算所有候选输出与目标映射，检查链接目标是否可迁移、锚点是否对应目标标题；<code>faq</code> 的 <code>[[missing-page]]</code> 没有目标，因此阻断，不写半成品。</p><div class="table-wrap"><table class="data"><caption>表 1 · 文档迁移预检项（“阻断”表示本批不写该文档；实际策略由迁移负责人按对外影响确定）</caption><thead><tr><th>检查项</th><th>Demo 样例</th><th>判定</th><th>处理</th></tr></thead><tbody><tr><td>slug 冲突</td><td>deploy 与 deploy-copy 同映射 deploy-guide</td><td>阻断副本</td><td>人工重命名；不得自动覆盖</td></tr><tr><td>内部链接失效</td><td>faq 引用不存在的 missing-page</td><td>阻断</td><td>补页或删除引用；不写半成品</td></tr><tr><td>锚点失效</td><td>链接 #退款时限 但目标无此标题</td><td>阻断</td><td>修标题锚点或改链接</td></tr><tr><td>旧语法残留</td><td>正文仍含 [[...]] 或 old:</td><td>阻断</td><td>补规则后重跑；不得静默发布</td></tr><tr><td>目标已存在</td><td>refund-policy.md 已有占位页</td><td>允许，先备份</td><td>记录备份；回滚可还原</td></tr><tr><td>外部链接</td><td>https://example.invalid/release-window</td><td>仅登记</td><td>不自动抓取；发布后抽查</td></tr></tbody></table></div><p>第三步是<strong>批次与依赖</strong>。页面之间有引用关系，若 A 链接到被阻断的 B，A 也不能按“链接有效”发布，除非策略明确允许临时断链并列入整改清单。Demo 的文档图很简单（refund 与 invoice 互链，deploy 与 ops 互链，faq 与 deploy-copy 是孤立阻断项），所以未出现依赖阻断；生产中应把阻断传播到依赖它的节点，再决定整批是否放行。对外发布还要生成旧 URL 到新 URL 的重定向表并纳入验收；只迁文件不迁地址，等于把旧链接变成 404。</p><h2 id="幂等、检查点与回滚-迁移必须可重复执行" tabindex="-1">幂等、检查点与回滚：迁移必须可重复执行 <a class="header-anchor" href="#幂等、检查点与回滚-迁移必须可重复执行" aria-label="Permalink to &quot;幂等、检查点与回滚：迁移必须可重复执行&quot;">​</a></h2><p>迁移脚本最常见的坏习惯是“重跑就重写”：每次都改 <code>migrated_at</code>、重排 frontmatter，甚至把人工修正覆盖掉。可重复的迁移应遵循三条规则。<strong>内容决定写入</strong>：目标内容与本次渲染结果一致就跳过，不更新时间戳；Demo 第二次运行输出“写入 0 篇 → 写入字节 0；跳过 4 篇；阻断 2 篇”。<strong>覆盖前备份</strong>：目标已存在时，把旧内容与路径记入清单，再原子替换（先写临时文件再 rename）。<strong>清单驱动回滚</strong>：清单记录 <code>created</code>、<code>backups</code>、<code>blocked</code>、校验和与执行人；回滚只删本批新建、只恢复本批备份，不碰其他文件或人工修改——那需要单独变更记录。</p><p>真实批处理还要处理中断恢复。如果第 3 篇写完后进程崩溃，重跑应能根据“已写入且哈希一致”跳过前两篇，从第 3 篇继续。清单可按 run 分片并原子更新；回滚前核对文件当前哈希是否仍等于本批写入值，若已被人工修改，先备份再决定。另一个问题是“批次漂移”：precheck 与执行之间源文件或映射表变了；执行前要核对源快照哈希与映射表版本，不一致就重新预检。</p><div class="table-wrap"><table class="data"><caption>表 2 · 幂等、备份与回滚语义（回滚只覆盖本批产生的副作用）</caption><thead><tr><th>操作</th><th>依据</th><th>失败时的行为</th><th>证据</th></tr></thead><tbody><tr><td>跳过已迁移</td><td>目标内容哈希等于渲染结果</td><td>不写、不计入变更</td><td>批次清单中的 checksum</td></tr><tr><td>覆盖已有目标</td><td>目标存在且内容不同</td><td>先写临时文件；备份成功后替换</td><td>备份路径 + 旧内容哈希</td></tr><tr><td>回滚</td><td>批次清单 created 与 backups</td><td>哈希不匹配时中止并告警</td><td>删除数、恢复数、还原校验</td></tr><tr><td>中断恢复</td><td>每篇写入后更新清单</td><td>重跑跳过已完成项</td><td>run_id、步骤日志</td></tr><tr><td>批次放行</td><td>阻断项为 0 或经 owner 豁免</td><td>有阻断则整批或按范围不发布</td><td>precheck 报告、审批记录</td></tr></tbody></table></div><h2 id="可运行-demo-迁移、阻断、重跑与回滚" tabindex="-1">可运行 Demo：迁移、阻断、重跑与回滚 <a class="header-anchor" href="#可运行-demo-迁移、阻断、重跑与回滚" aria-label="Permalink to &quot;可运行 Demo：迁移、阻断、重跑与回滚&quot;">​</a></h2><p>下面的 Demo 用 <code>tempfile</code> 建临时源目录与站点目录，不需要联网与第三方库。它会：预检 slug 与链接；迁移可迁移的 4 篇（新建 3、覆盖 1，覆盖前备份）；阻断 2 篇；写后校验内部链接与锚点；再跑一次验证零写入；最后回滚并确认占位页还原。输出中的校验和是实际计算结果。</p><pre><code># doc_migration_demo.py — 文档迁移：链接改写、阻断预检、幂等重跑与回滚（离线）
import hashlib
import re
import tempfile
from pathlib import Path

TODAY = &quot;2026-12-26&quot;
SLUG = {&quot;refund&quot;: &quot;refund-policy&quot;, &quot;invoice&quot;: &quot;invoice-guide&quot;, &quot;faq&quot;: &quot;faq&quot;,
        &quot;deploy&quot;: &quot;deploy-guide&quot;, &quot;deploy-copy&quot;: &quot;deploy-guide&quot;, &quot;ops&quot;: &quot;ops-runbook&quot;}
SOURCES = {
    &quot;refund&quot;: (&quot;退款政策&quot;, &quot;# 退款政策\\n\\n## 适用条件\\n\\n签收后 7 日内且商品未使用，可申请无理由退款。\\n\\n## 退款时限\\n\\n审核通过后 3 个工作日内原路退回；详见 [发票说明](old:invoice#发票类型) 与 [[invoice]]。\\n\\n## 申请流程\\n\\n在订单页提交申请，客服在 24 小时内受理。\\n&quot;),
    &quot;invoice&quot;: (&quot;发票开具&quot;, &quot;# 发票开具\\n\\n## 发票类型\\n\\n支持增值税普通发票与专用发票；退款时请先阅读 [[refund]] 与 [退款时限](old:refund#退款时限)。\\n\\n## 开票时限\\n\\n确认收货后 30 日内可申请开票。\\n&quot;),
    &quot;deploy&quot;: (&quot;部署手册&quot;, &quot;# 部署手册\\n\\n## 发布前检查\\n\\n确认变更单已审批，并阅读 [[ops]]。灰度窗口见 [发布窗规范](https://example.invalid/release-window)。\\n\\n## 回滚\\n\\n回滚前先通知值班，再执行上一版本镜像。\\n&quot;),
    &quot;ops&quot;: (&quot;值班手册&quot;, &quot;# 值班手册\\n\\n## 交接\\n\\n交接时核对 [[deploy]] 中的发布窗，并确认 [退款政策](old:refund) 的客服口径。\\n\\n## 告警\\n\\nP1 告警 5 分钟内响应，保留处理记录。\\n&quot;),
    &quot;faq&quot;: (&quot;常见问题&quot;, &quot;# 常见问题\\n\\n## 退款多久到账\\n\\n见 [[missing-page]] 的说明。\\n&quot;),
    &quot;deploy-copy&quot;: (&quot;部署手册&quot;, &quot;# 部署手册\\n\\n## 旧版\\n\\n这是从旧空间复制出来的副本。\\n&quot;),
}
PLACEHOLDER = &quot;旧占位页：尚未迁移\\n&quot;


def source_text(doc_id):
    title, body = SOURCES[doc_id]
    return &quot;---\\nid: %s\\ntitle: %s\\n---\\n\\n%s&quot; % (doc_id, title, body)


def parse(text):
    meta, body = {}, text
    if text.startswith(&quot;---\\n&quot;):
        _, fm, body = text.split(&quot;---\\n&quot;, 2)
        for line in fm.splitlines():
            k, _, v = line.partition(&quot;:&quot;)
            meta[k.strip()] = v.strip().strip(&#39;&quot;&#39;)
    return meta, body.lstrip(&quot;\\n&quot;)


def rewrite(doc_id, body, allowed):
    def old_link(m):
        target, anchor = m.group(1), m.group(2) or &quot;&quot;
        return &quot;](%s.md%s)&quot; % (SLUG[target], anchor)

    body = re.sub(r&quot;\\]\\(old:([a-z0-9-]+)(#[^)]+)?\\)&quot;, old_link, body)

    def wiki(m):
        target = m.group(1)
        if target not in SOURCES:
            return m.group(0)
        return &quot;[%s](%s.md)&quot; % (SOURCES[target][0], SLUG[target])

    body = re.sub(r&quot;\\[\\[([a-z0-9-]+)\\]\\]&quot;, wiki, body)
    return body


def links_of(body):
    out = []
    for target in re.findall(r&quot;\\]\\(([^)]+)\\)&quot;, body):
        if target.startswith(&quot;http&quot;):
            out.append((&quot;external&quot;, target))
        else:
            out.append((&quot;internal&quot;, target))
    return out


def render(doc_id, body):
    return &quot;---\\ntitle: \\&quot;%s\\&quot;\\nslug: \\&quot;%s\\&quot;\\nsource_id: \\&quot;%s\\&quot;\\nmigrated_at: \\&quot;%s\\&quot;\\n---\\n\\n%s&quot; % (
        SOURCES[doc_id][0], SLUG[doc_id], doc_id, TODAY, body)


def migrate(root, run_id):
    src, site = root / &quot;src&quot;, root / &quot;site&quot;
    src.mkdir(parents=True, exist_ok=True)
    site.mkdir(parents=True, exist_ok=True)
    for doc_id in SOURCES:
        (src / (doc_id + &quot;.md&quot;)).write_text(source_text(doc_id), encoding=&quot;utf-8&quot;, newline=&quot;\\n&quot;)
    placeholder = site / &quot;refund-policy.md&quot;
    if run_id == &quot;batch-001&quot; and not placeholder.exists():
        placeholder.write_text(PLACEHOLDER, encoding=&quot;utf-8&quot;, newline=&quot;\\n&quot;)

    # 阶段 1：slug 冲突检测（保留未带 -copy 的主文档）
    by_slug = {}
    for doc_id, slug in SLUG.items():
        by_slug.setdefault(slug, []).append(doc_id)
    blocked = {}
    for slug, ids in by_slug.items():
        if len(ids) &gt; 1:
            keep = [i for i in ids if not i.endswith(&quot;-copy&quot;)][0]
            for i in ids:
                if i != keep:
                    blocked[i] = [&quot;slug 冲突：%s 已被 %s 占用，阻断 %s&quot; % (slug, keep, i)]
    allowed = [i for i in sorted(SOURCES) if i not in blocked]

    # 阶段 2：改写并做链接/锚点预检（基于将生成的目标集合）
    rendered, link_errors = {}, {}
    targets = {SLUG[i]: i for i in allowed}
    for doc_id in allowed:
        meta, body = parse(source_text(doc_id))
        new_body = rewrite(doc_id, body, allowed)
        rendered[doc_id] = render(doc_id, new_body)
        bad = []
        for left in re.findall(r&quot;\\[\\[([^\\]]+)\\]\\]&quot;, new_body):
            bad.append(&quot;未解析 wiki 链接：%s&quot; % left)
        for kind, target in links_of(new_body):
            if kind == &quot;external&quot;:
                continue
            path, _, anchor = target.partition(&quot;#&quot;)
            tdoc = targets.get(path[:-3]) if path.endswith(&quot;.md&quot;) else None
            if tdoc is None:
                bad.append(&quot;链接目标未迁移：%s&quot; % path)
                continue
            if anchor and (&quot;## &quot; + anchor) not in rendered.get(tdoc, parse(source_text(tdoc))[1]):
                bad.append(&quot;锚点不存在：%s#%s&quot; % (path, anchor))
        if bad:
            link_errors[doc_id] = bad
    for doc_id, reasons in link_errors.items():
        blocked[doc_id] = reasons
    allowed = [i for i in allowed if i not in link_errors]

    # 阶段 3：幂等写入（内容相同则跳过；覆盖前备份）
    created, backups, written, skipped = [], [], [], []
    for doc_id in allowed:
        target = site / (SLUG[doc_id] + &quot;.md&quot;)
        content = rendered[doc_id]
        if target.exists() and target.read_text(encoding=&quot;utf-8&quot;) == content:
            skipped.append(doc_id)
            continue
        if target.exists():
            backups.append({&quot;path&quot;: str(target.relative_to(root)), &quot;content&quot;: target.read_text(encoding=&quot;utf-8&quot;)})
        else:
            created.append(str(target.relative_to(root)))
        tmp = target.with_suffix(&quot;.md.tmp&quot;)
        tmp.write_text(content, encoding=&quot;utf-8&quot;, newline=&quot;\\n&quot;)
        tmp.replace(target)
        written.append(doc_id)

    # 阶段 4：写后逐条校验残留语法与链接
    internal = anchors = external = 0
    unresolved = []
    for doc_id in allowed:
        text = (site / (SLUG[doc_id] + &quot;.md&quot;)).read_text(encoding=&quot;utf-8&quot;)
        if &quot;[[&quot; in text or &quot;](old:&quot; in text:
            unresolved.append(&quot;%s 仍有旧语法&quot; % doc_id)
        for kind, target in links_of(text):
            if kind == &quot;external&quot;:
                external += 1
                continue
            path, _, anchor = target.partition(&quot;#&quot;)
            internal += 1
            if anchor:
                anchors += 1
                if (&quot;## &quot; + anchor) not in (site / path).read_text(encoding=&quot;utf-8&quot;):
                    unresolved.append(&quot;%s 锚点失效 %s&quot; % (doc_id, target))
            elif not (site / path).exists():
                unresolved.append(&quot;%s 链接失效 %s&quot; % (doc_id, target))
    manifest = {&quot;run&quot;: run_id, &quot;written&quot;: written, &quot;skipped&quot;: skipped, &quot;created&quot;: created,
                &quot;backups&quot;: backups, &quot;blocked&quot;: blocked,
                &quot;checksums&quot;: {i: hashlib.sha256(rendered[i].encode(&quot;utf-8&quot;)).hexdigest()[:12] for i in allowed}}
    return manifest, {&quot;internal&quot;: internal, &quot;anchors&quot;: anchors, &quot;external&quot;: external, &quot;unresolved&quot;: unresolved}


def rollback(root, manifest):
    removed, restored = 0, 0
    for rel in manifest[&quot;created&quot;]:
        p = root / rel
        if p.exists():
            p.unlink()
            removed += 1
    for b in manifest[&quot;backups&quot;]:
        (root / b[&quot;path&quot;]).write_text(b[&quot;content&quot;], encoding=&quot;utf-8&quot;, newline=&quot;\\n&quot;)
        restored += 1
    return removed, restored


with tempfile.TemporaryDirectory(prefix=&quot;agdocs-&quot;) as tmp:
    root = Path(tmp)
    print(&quot;== A. 迁移预检与执行 batch-001 ==&quot;)
    m1, stats = migrate(root, &quot;batch-001&quot;)
    print(&quot;源文档 %d 篇；可迁移 %d 篇；阻断 %d 篇&quot; % (len(SOURCES), len(SOURCES) - len(m1[&quot;blocked&quot;]), len(m1[&quot;blocked&quot;])))
    for doc_id in sorted(m1[&quot;written&quot;]):
        print(&quot;  %-11s → %s.md  sha256=%s&quot; % (doc_id, SLUG[doc_id], m1[&quot;checksums&quot;][doc_id]))
    for doc_id, reasons in sorted(m1[&quot;blocked&quot;].items()):
        print(&quot;  [阻断] %s：%s&quot; % (doc_id, &quot;；&quot;.join(reasons)))
    print(&quot;写入 %d（新建 %d、覆盖 %d、跳过 %d）；覆盖前备份 %d 个&quot; % (len(m1[&quot;written&quot;]), len(m1[&quot;created&quot;]), len(m1[&quot;backups&quot;]), len(m1[&quot;skipped&quot;]), len(m1[&quot;backups&quot;])))
    print(&quot;写后校验：内部链接 %d 条（锚点 %d 个）全部可解析；外部链接 %d 条仅登记；失效 %d 条&quot; % (stats[&quot;internal&quot;], stats[&quot;anchors&quot;], stats[&quot;external&quot;], len(stats[&quot;unresolved&quot;])))

    print(&quot;\\n== B. 幂等重跑 batch-001 ==&quot;)
    m2, stats2 = migrate(root, &quot;batch-001&quot;)
    written_bytes = sum((root / p).stat().st_size for p in m2[&quot;written&quot;])
    print(&quot;写入 %d 篇 → 写入字节 %d；跳过 %d 篇；阻断 %d 篇&quot; % (len(m2[&quot;written&quot;]), written_bytes, len(m2[&quot;skipped&quot;]), len(m2[&quot;blocked&quot;])))

    print(&quot;\\n== C. 回滚 batch-001 ==&quot;)
    removed, restored = rollback(root, m1)
    files = sorted(p.name for p in (root / &quot;site&quot;).glob(&quot;*.md&quot;))
    restored_ok = (root / &quot;site&quot; / &quot;refund-policy.md&quot;).read_text(encoding=&quot;utf-8&quot;) == PLACEHOLDER
    print(&quot;删除本批新建 %d 个；恢复覆盖前备份 %d 个；site 剩余文件 %s；占位页已还原=%s&quot; % (removed, restored, files, restored_ok))

    assert len(m1[&quot;written&quot;]) == 4 and len(m1[&quot;created&quot;]) == 3 and len(m1[&quot;backups&quot;]) == 1
    assert len(m1[&quot;blocked&quot;]) == 2 and stats[&quot;internal&quot;] == 7 and stats[&quot;anchors&quot;] == 2 and stats[&quot;external&quot;] == 1
    assert not m2[&quot;written&quot;] and len(m2[&quot;skipped&quot;]) == 4 and written_bytes == 0
    assert removed == 3 and restored == 1 and restored_ok and len(stats[&quot;unresolved&quot;]) == 0
    print(&quot;\\n校验通过：4 篇迁移（3 新建 + 1 覆盖）且链接/锚点全部可解析；重跑零写入；回滚删除 3、恢复 1，占位页还原&quot;)</code></pre><p>实际运行输出（2026-12-26，Python 3.12，仅标准库）如下：</p><pre><code>\uFEFF== A. 迁移预检与执行 batch-001 ==
源文档 6 篇；可迁移 4 篇；阻断 2 篇
  deploy      → deploy-guide.md  sha256=35bddcd07131
  invoice     → invoice-guide.md  sha256=8a1d1d21dced
  ops         → ops-runbook.md  sha256=805ddf92f3d8
  refund      → refund-policy.md  sha256=59cdb61c9347
  [阻断] deploy-copy：slug 冲突：deploy-guide 已被 deploy 占用，阻断 deploy-copy
  [阻断] faq：未解析 wiki 链接：missing-page
写入 4（新建 3、覆盖 1、跳过 0）；覆盖前备份 1 个
写后校验：内部链接 7 条（锚点 2 个）全部可解析；外部链接 1 条仅登记；失效 0 条

== B. 幂等重跑 batch-001 ==
写入 0 篇 → 写入字节 0；跳过 4 篇；阻断 2 篇

== C. 回滚 batch-001 ==
删除本批新建 3 个；恢复覆盖前备份 1 个；site 剩余文件 [&#39;refund-policy.md&#39;]；占位页已还原=True

校验通过：4 篇迁移（3 新建 + 1 覆盖）且链接/锚点全部可解析；重跑零写入；回滚删除 3、恢复 1，占位页还原</code></pre><p>先看预检：6 篇源文档中 4 篇可迁移；<code>deploy-copy</code> 因与 <code>deploy</code> 同占 <code>deploy-guide</code> 被阻断；<code>faq</code> 因 <code>[[missing-page]]</code> 无对应文档被阻断。预检发生在写入之前，阻断文档不会留下半成品，也不会把断链带进新站。写入 4 篇里 3 篇新建、1 篇覆盖已有 <code>refund-policy.md</code> 占位页，覆盖前已备份；写后 7 条内部链接（含 2 个锚点）全部可解析，1 条外部链接仅登记。外部链接仅登记不代表可用，发布前仍要抽查。</p><p>再看可重复性：同批重跑，写入 0 篇、0 字节、跳过 4 篇、阻断 2 篇；第二轮渲染结果与目标逐字相同，因此跳过；<code>migrated_at</code> 是固定值 <code>2026-12-26</code>，不是 <code>now()</code>，否则每次都会重写。最后回滚：删除本批新建 3 个、恢复 1 个被覆盖占位页，<code>site</code> 只剩 <code>refund-policy.md</code>，内容与迁移前一致。回滚只依据清单 <code>created</code> 与 <code>backups</code>；生产中若目标已被人工修改，回滚前还应核对当前哈希，避免抹掉人工修订。</p><h2 id="失效反例与质量评测" tabindex="-1">失效反例与质量评测 <a class="header-anchor" href="#失效反例与质量评测" aria-label="Permalink to &quot;失效反例与质量评测&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：一次“看起来成功”的迁移，把 38 条链接变成了 404</div><ul><li><strong>现象</strong>：某团队把旧 Wiki 的 \`[[id]]\` 改成新 slug 并写入 120 篇文档，只抽查首页便宣布完成；一周后帮助中心 38 条链接打不开，3 篇同名页面互相覆盖，\`deploy-guide\` 只剩副本内容。</li><li><strong>根因</strong>：未预检 slug 冲突与入链；重写了代码块里的示例；锚点沿用旧标题但新站做了标题去重；覆盖无备份；只验收“文件数对得上”。</li><li><strong>验证</strong>：全站跑链接解析并抓取 200 与 301；对比源/目标清单与 slug 唯一性；抽查代码块与脚注；同批重跑确认零写入；演练回滚。</li><li><strong>对策</strong>：预检阻断再写；自动校验链接与锚点；代码块跳过改写；覆盖前备份；保留重定向表；验收看“可解析链接率、阻断数、重跑写入量、回滚演练”。</li></ul></div><p>还有几类常见失效。<strong>正则误伤</strong>：把代码块、行内代码或 HTML 属性里的文本也改写；应使用 Markdown 解析器或先切分代码块再改文本节点。<strong>slug 规范化不一致</strong>：大小写、空格、全角半角、Unicode NFC/NFD 导致同一标题生成不同锚点；应统一规范化规则并在预检验证。<strong>旧地址没有重定向</strong>：页面搬了但外链没搬；应配置 301/308 并在发布后抽查。<strong>部分写入</strong>：写到第 40 篇崩溃且无清单与临时文件；重跑时要人工对账。<strong>权限与敏感数据</strong>：迁移账号应限定目标目录与白名单；旧页面可能含个人信息、密钥或客户数据，迁移前须扫描并决定脱敏、删除或限权。</p><p>评测迁移质量看五类指标：<strong>完整性</strong>（清单对账、内容哈希或语义 diff、附件/代码块保真）、<strong>可解析性</strong>（内部链接解析率、锚点命中率、重定向命中率、外链抽查）、<strong>阻断与例外</strong>（slug 冲突数、未解析链接数、待确认与豁免数）、<strong>可重复性</strong>（重跑写入字节数、diff 行数、校验和稳定性）、<strong>可恢复性</strong>（回滚耗时、删除/恢复数、还原一致率）。上线前至少做一次“迁到临时站 + 重跑 + 回滚”演练；像 <a href="/agent/06-production/03-versioning-release-rollback.html">版本化、灰度发布与回滚</a> 一样先迁 10 篇低风险文档，确认重定向、搜索与权限，再扩大批次。</p><ol class="steps"><li><strong>冻结源与清单</strong>：记录源目录哈希、文档 ID、标题、链接、附件、访问范围与负责人。</li><li><strong>确定 slug 与重定向</strong>：冲突由 owner 决定；已发布 slug 原则上不改，必须改就配 301/308。</li><li><strong>先跑预检</strong>：检查 slug 冲突、断链、锚点、旧语法残留、frontmatter 与目标占用；阻断项不写。</li><li><strong>按批次执行并备份</strong>：先写临时文件再替换；覆盖前备份；清单记录 created、backups 与 checksum。</li><li><strong>写后校验、重跑与回滚演练</strong>：链接/锚点校验与渲染抽查；同批重跑零写入；回滚只影响本批并校验还原。</li></ol><p>什么时候不要用批量脚本？只有几篇文档时，手工迁移加检查表更稳；站点强依赖动态渲染、数据库与评论系统时，文件迁移只覆盖内容，需平台团队一起设计；旧页面语义混乱、需要合并或重写时，先用 Agent 做“分诊与建议”，正文改写由内容 owner 审阅。Agent 的价值是“把规则、预检、批次、证据与恢复串起来”，而不是“替所有页面重写”。旧站敏感数据、图片与附件迁移要先做数据分级与访问评审；对外发布前检查是否仍引用内部主机名、临时签名 URL 或个人邮箱。权限与审计边界见 <a href="/agent/04-tools-environment/03-code-sandbox.html">代码执行沙箱</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> RFC 3986，<em>Uniform Resource Identifier (URI): Generic Syntax</em>（STD 66，2005）。用于对照 URI 路径、查询与片段标识；本文锚点校验是文档站层面的简化实现。</li><li><strong>[A]</strong> Unicode Consortium，<em>Unicode Standard Annex #15: Unicode Normalization Forms</em>（UAX #15）。用于说明标题、slug 与锚点在 NFC/NFD 下可能不一致；规范化策略需与路由、搜索及现有 URL 兼容。</li><li><strong>[B]</strong> CommonMark Spec（0.31.2）与 WHATWG HTML Living Standard 中关于链接、标题与片段标识的规则。用于对照 Markdown 链接解析与页面内锚点；渲染器差异需实测。</li><li><strong>[B]</strong> OWASP GenAI Security Project，<em>Top 10 for Large Language Model Applications</em>（2025 版），尤其 Prompt Injection、Sensitive Information Disclosure 与 Supply Chain。用于旧页面内容进入 Agent 上下文时的注入、隐私与供应链风险参考；条目以官方发布为准。</li><li><strong>[C]</strong> 本文的 6 篇源文档、slug 映射、占位页、链接数与输出均为作者构造的离线算例，不代表任何真实 Wiki、文档站或迁移项目的规模与成功率。</li><li><strong>[D]</strong> Demo 只处理 Markdown 文本与内部链接；未覆盖富文本、附件、评论、权限迁移、搜索索引、CDN 缓存与发布平台接口。</li></ul><p>边界说明：本文是工程实践，不构成对迁移项目完整性、合规性或零停机的承诺。真实文档站还有富文本、图片、附件、评论、权限与搜索索引，需单独盘点、校验与回滚；Demo 只用 6 篇验证链接、slug、幂等与回滚，不能证明大规模吞吐与正确性。slug、锚点与 URL 必须与现有路由、重定向层、缓存和外部引用兼容；上线前应在临时环境做全量预检、抽查与回滚演练，并对旧站做只读冻结或双写。涉及个人信息、客户数据、密钥或未公开内容的旧页面，迁移前须完成分类、脱敏、访问控制与保留期审查，不能把“搬到新站”当作“仍可公开”。Agent 的例外建议须由文档 owner 确认；自动覆盖、删除或重定向变更应经审批并保留批次清单。</p>`,30)])])}const g=o(r,[["render",i]]);export{p as __pageData,g as default};
