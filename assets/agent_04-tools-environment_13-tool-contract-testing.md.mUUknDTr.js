import{_ as o,o as e,c as n,a6 as u}from"./chunks/framework.CQJJZeXE.js";const l=JSON.parse('{"title":"工具契约测试与 Schema 兼容：把破坏性变更拦在上线前","description":"工具契约不只是一段 JSON Schema：输入、输出、错误与行为都算契约。本文讲清请求与响应兼容的方向差异、黄金样例回放、响应契约与版本弃用，并用可运行 Demo 对 v1→v2 的 Schema 做破坏性变更检测、样例回放与缺陷拦截。","frontmatter":{"title":"工具契约测试与 Schema 兼容：把破坏性变更拦在上线前","description":"工具契约不只是一段 JSON Schema：输入、输出、错误与行为都算契约。本文讲清请求与响应兼容的方向差异、黄金样例回放、响应契约与版本弃用，并用可运行 Demo 对 v1→v2 的 Schema 做破坏性变更检测、样例回放与缺陷拦截。","outline":[2,3]},"headers":[],"relativePath":"agent/04-tools-environment/13-tool-contract-testing.md","filePath":"agent/04-tools-environment/13-tool-contract-testing.md","lastUpdated":1798321525000}'),a={name:"agent/04-tools-environment/13-tool-contract-testing.md"};function q(d,t,r,s,i,c){return e(),n("div",null,[...t[0]||(t[0]=[u(`<header class="doc-head"><div class="eyebrow">Agent · 04 工具与执行环境 · 契约测试</div><h1>工具契约测试与 Schema 兼容：把破坏性变更拦在上线前</h1><p class="doc-lead"> 工具改一个字段，看起来只是后端的小版本升级：返回体加了个 \`estimated_days\`，金额从整数变成小数，参数里多了一个必填的 \`reason_code\`。上线后，旧调用方开始报校验错误，模型的工具调用成功率悄悄下降。工具契约同时面向模型与调用方，兼容性必须像 API 一样被测试：入参、出参、错误与行为都要有可执行的样例和规则。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-TOOL-13</span><span class="chip">维度：04 · 工具与执行环境</span><span class="chip tone-brand">对象：工具平台 / MCP Server / API 封装</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>契约有四部分</strong>：请求 schema、响应 schema、错误信封、行为约定（幂等、副作用、分页）；只测入参等于只测了四分之一。</li><li><strong>兼容性有方向</strong>：请求要“放宽”（新服务接受旧请求），响应要“收窄”（新服务只返回旧消费者能读的）；同一变更在两个方向结论可能相反。</li><li><strong>兼容以消费者为准</strong>：能自动检查的只是 Schema 近似；旧客户端、旧模型调用与真实消费代码的回放，才是最终验收。</li></ul></div><h2 id="工具契约不只是入参-schema" tabindex="-1">工具契约不只是入参 Schema <a class="header-anchor" href="#工具契约不只是入参-schema" aria-label="Permalink to &quot;工具契约不只是入参 Schema&quot;">​</a></h2><p>工具一旦发布，就有多个消费者：模型的工具定义、宿主运行时的校验器、其他 Agent 或工作流的调用代码，以及按工具名编排的业务脚本。它们依赖的远不止入参：响应里有哪些字段、错误长什么样、调用失败后能否重试、同一个幂等键重复调用会发生什么，都是契约的一部分。只维护入参 schema，出参和错误仍可能悄悄破坏调用方。</p><p>一个可测试的契约包含四层。<strong>请求 schema</strong>：类型、必填、枚举、范围、格式、是否允许额外字段。<strong>响应 schema</strong>：成功时返回什么、哪些字段稳定、分页与游标怎么表达。<strong>错误信封</strong>：错误码、可读信息、是否可重试、哪些字段可能为空；错误也是模型输入的一部分，改错误码可能让模型的恢复逻辑失灵。<strong>行为约定</strong>：只读还是写、是否幂等、幂等键在哪、审批门槛、超时与副作用。本文关注前三层与可执行测试；行为测试在最后以清单形式给出，不写进 Demo。</p><p>这与工具设计不同：设计回答“工具该长什么样”，契约测试回答“这次改动有没有破坏已有承诺”。为了可执行，契约应有单一事实来源（schema 文件或注册表中的定义），工具声明、文档、运行时校验与 CI 都从它派生，而不是各抄一份。否则模型看到的新描述与运行时执行的新校验可能不是同一版本。</p><h2 id="兼容方向-请求要放宽-响应要收窄" tabindex="-1">兼容方向：请求要放宽，响应要收窄 <a class="header-anchor" href="#兼容方向-请求要放宽-响应要收窄" aria-label="Permalink to &quot;兼容方向：请求要放宽，响应要收窄&quot;">​</a></h2><p>兼容性最常见的误解，是把“加了字段”“放宽了类型”一律当成兼容。方向取决于谁是旧内容的消费者。对<strong>请求</strong>，新服务要接受旧调用方发来的所有合法请求，因此要求“旧 schema 的合法值集合 ⊆ 新 schema 的合法值集合”：放宽安全，收紧破坏。对<strong>响应</strong>，旧消费者要能读懂新服务返回的所有合法响应，因此要求“新 schema 的合法值集合 ⊆ 旧 schema 的合法值集合”：收窄安全，放宽破坏。加字段的结论也随方向与旧 schema 的 <code>additionalProperties</code> 变化。</p><div class="table-wrap"><table class="data"><caption>表 1 · 常见 Schema 变更在两个方向上的兼容性（请求要求旧 ⊆ 新，响应要求新 ⊆ 旧；最终以真实消费者实现为准）</caption><thead><tr><th>变更（v1 → v2）</th><th>请求兼容？</th><th>响应兼容？</th><th>原因</th></tr></thead><tbody><tr><td>新增必填字段</td><td>破坏</td><td>破坏</td><td>旧调用方不会传；旧消费者或旧生产者不识别</td></tr><tr><td>新增可选字段</td><td>兼容</td><td>视旧 schema 而定</td><td>旧调用方不传也能过；旧响应 schema 若禁止额外字段则破坏</td></tr><tr><td>删除字段</td><td>破坏</td><td>破坏</td><td>旧调用方仍可能传；旧消费者可能读取该字段</td></tr><tr><td>integer → number</td><td>兼容（放宽）</td><td>破坏（放宽）</td><td>请求多接受小数无妨；响应可能出现旧消费者不接受的小数</td></tr><tr><td>number → integer</td><td>破坏（收紧）</td><td>兼容（收窄）</td><td>旧请求可能传小数；新响应更严格，旧消费者能读</td></tr><tr><td>enum 新增取值</td><td>兼容（放宽）</td><td>破坏（放宽）</td><td>请求多接受新值；响应出现旧消费者不认识的值</td></tr><tr><td>enum 删除取值</td><td>破坏（收紧）</td><td>兼容（收窄）</td><td>旧请求可能仍用旧值；新响应不再出现该值</td></tr><tr><td>提高 minimum / 收紧上限</td><td>破坏（收紧）</td><td>兼容（收窄）</td><td>请求侧拒绝旧合法值；响应侧范围更小</td></tr><tr><td>降低 minimum / 放宽上限</td><td>兼容（放宽）</td><td>破坏（放宽）</td><td>请求侧多接受；响应侧可能出现旧消费者意料之外的值</td></tr></tbody></table></div><p>这张表是近似规则，不是形式化证明：真正判定要尊重 <code>additionalProperties</code>、<code>oneOf</code>、格式与业务语义。例如把 <code>reason</code> 从“必填、最多 100 字”改成“可选、最多 80 字”，长度上限收紧了，请求侧会拒绝旧的长理由，属于破坏；把错误码从两个合并成一个，响应枚举收窄看似“兼容”，但依赖旧错误码做分支的调用方会坏。所以规则只能当第一道筛子，兼容结论要结合消费者测试与人工评审。</p><h2 id="契约测试的四个层次" tabindex="-1">契约测试的四个层次 <a class="header-anchor" href="#契约测试的四个层次" aria-label="Permalink to &quot;契约测试的四个层次&quot;">​</a></h2><p>把契约测试做成 CI 门禁，至少需要四层。它们成本递增、发现问题的类型不同，不能互相替代。</p><div class="table-wrap"><table class="data"><caption>表 2 · 工具契约测试的四层：验证对象、典型缺陷与运行位置</caption><thead><tr><th>层次</th><th>验证什么</th><th>典型能抓到的缺陷</th><th>运行位置</th></tr></thead><tbody><tr><td>请求样例回放</td><td>旧合法请求在新 schema 下仍通过；新合法请求按预期被旧 schema 拒绝</td><td>新增必填、枚举收紧、额外字段被禁、类型收窄</td><td>每次 schema 提交</td></tr><tr><td>Schema 兼容 diff</td><td>机械比较 v1→v2 的必填、字段、类型、枚举与范围，按方向判定</td><td>评审时漏看的破坏性变更；无意的字段删除</td><td>PR 的 CI 门禁</td></tr><tr><td>响应契约测试</td><td>真实或假实现返回的成功/错误响应是否符合响应与错误 schema</td><td>漏字段、类型不符、错误码漂移、空值未声明</td><td>每次实现改动</td></tr><tr><td>行为与消费者回放</td><td>幂等、副作用次数、错误重试语义；旧客户端/旧模型定义调用新服务</td><td>schema 对但重复扣款；旧调用方在新服务上失败</td><td>集成测试与发布前</td></tr></tbody></table></div><p>黄金样例是这四层的共同资产：一组带来源的请求与响应，标注“旧客户端发送”“新客户端发送”“历史缺陷”“边界值”。样例应来自真实流量脱敏或按业务构造，不能只写一个最顺利的正例。每次修 bug 都补一条样例；每次 schema 变更都先回放旧样例，再看新样例。响应契约测试里尤其要准备“缺陷实现”样例：一个漏返回 <code>refund_id</code> 的 stub 被发现，比线上靠模型重试兜底便宜得多。</p><h2 id="可运行-demo-v1→v2-的兼容检查、样例回放与响应契约" tabindex="-1">可运行 Demo：v1→v2 的兼容检查、样例回放与响应契约 <a class="header-anchor" href="#可运行-demo-v1→v2-的兼容检查、样例回放与响应契约" aria-label="Permalink to &quot;可运行 Demo：v1→v2 的兼容检查、样例回放与响应契约&quot;">​</a></h2><p>Demo 包含一个仅依赖标准库的 JSON Schema 子集校验器、一个按方向判定兼容性的 diff 器，以及 <code>create_refund</code> 的请求/响应 schema 样例。请求 v1→v2 同时做了四类变更：移除 <code>currency</code>、新增必填 <code>reason_code</code>、新增可选 <code>channel</code>、<code>amount</code> 从整数放宽为小数；响应 v1→v2 把 <code>amount</code> 从 number 收窄为 integer，并新增可选 <code>estimated_days</code>。随后回放三条请求样例，并用正常与缺陷两个 stub 检验响应契约。</p><pre><code>\uFEFF# contract_demo.py — 请求/响应 Schema 双向兼容检查 + 黄金样例 + 响应契约测试
import re
REQ_V1 = {
    &quot;type&quot;: &quot;object&quot;,
    &quot;required&quot;: [&quot;order_id&quot;, &quot;amount&quot;, &quot;currency&quot;],
    &quot;properties&quot;: {
        &quot;order_id&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;pattern&quot;: r&quot;^A\\d{4}$&quot;},
        &quot;amount&quot;: {&quot;type&quot;: &quot;integer&quot;, &quot;minimum&quot;: 1, &quot;maximum&quot;: 5000},
        &quot;currency&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;enum&quot;: [&quot;CNY&quot;, &quot;USD&quot;]},
        &quot;reason&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;minLength&quot;: 2, &quot;maxLength&quot;: 100},
    },
    &quot;additionalProperties&quot;: False,
}
REQ_V2 = {
    &quot;type&quot;: &quot;object&quot;,
    &quot;required&quot;: [&quot;order_id&quot;, &quot;amount&quot;, &quot;reason_code&quot;],
    &quot;properties&quot;: {
        &quot;order_id&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;pattern&quot;: r&quot;^A\\d{4}$&quot;},
        &quot;amount&quot;: {&quot;type&quot;: &quot;number&quot;, &quot;minimum&quot;: 1, &quot;maximum&quot;: 5000},
        &quot;reason_code&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;enum&quot;: [&quot;damaged&quot;, &quot;late&quot;, &quot;other&quot;]},
        &quot;reason&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;minLength&quot;: 2, &quot;maxLength&quot;: 100},
        &quot;channel&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;enum&quot;: [&quot;web&quot;, &quot;app&quot;, &quot;api&quot;]},
    },
    &quot;additionalProperties&quot;: False,
}
RESP_V1 = {
    &quot;type&quot;: &quot;object&quot;, &quot;required&quot;: [&quot;refund_id&quot;, &quot;status&quot;, &quot;amount&quot;],
    &quot;properties&quot;: {
        &quot;refund_id&quot;: {&quot;type&quot;: &quot;string&quot;},
        &quot;status&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;enum&quot;: [&quot;pending&quot;, &quot;done&quot;]},
        &quot;amount&quot;: {&quot;type&quot;: &quot;number&quot;},
    },
    &quot;additionalProperties&quot;: False,
}
RESP_V2 = {
    &quot;type&quot;: &quot;object&quot;, &quot;required&quot;: [&quot;refund_id&quot;, &quot;status&quot;, &quot;amount&quot;],
    &quot;properties&quot;: {
        &quot;refund_id&quot;: {&quot;type&quot;: &quot;string&quot;},
        &quot;status&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;enum&quot;: [&quot;pending&quot;, &quot;done&quot;]},
        &quot;amount&quot;: {&quot;type&quot;: &quot;integer&quot;},
        &quot;estimated_days&quot;: {&quot;type&quot;: &quot;integer&quot;, &quot;minimum&quot;: 1},
    },
    &quot;additionalProperties&quot;: False,
}
def type_ok(v, t):
    if t == &quot;object&quot;:
        return isinstance(v, dict)
    if t == &quot;array&quot;:
        return isinstance(v, list)
    if t == &quot;string&quot;:
        return isinstance(v, str)
    if t == &quot;boolean&quot;:
        return isinstance(v, bool)
    if t == &quot;integer&quot;:
        return isinstance(v, int) and not isinstance(v, bool)
    if t == &quot;number&quot;:
        return isinstance(v, (int, float)) and not isinstance(v, bool)
    return True
def validate(value, schema, path=&quot;$&quot;):
    errs = []
    t = schema.get(&quot;type&quot;)
    if t and not type_ok(value, t):
        return [f&quot;{path}: 期望 {t}，实际 {type(value).__name__}&quot;]
    if &quot;enum&quot; in schema and value not in schema[&quot;enum&quot;]:
        errs.append(f&quot;{path}: {value!r} 不在枚举 {schema[&#39;enum&#39;]} 中&quot;)
    if isinstance(value, str):
        if &quot;minLength&quot; in schema and len(value) &lt; schema[&quot;minLength&quot;]:
            errs.append(f&quot;{path}: 长度 {len(value)} &lt; {schema[&#39;minLength&#39;]}&quot;)
        if &quot;maxLength&quot; in schema and len(value) &gt; schema[&quot;maxLength&quot;]:
            errs.append(f&quot;{path}: 长度 {len(value)} &gt; {schema[&#39;maxLength&#39;]}&quot;)
        if &quot;pattern&quot; in schema and not re.search(schema[&quot;pattern&quot;], value):
            errs.append(f&quot;{path}: 不匹配 {schema[&#39;pattern&#39;]}&quot;)
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if &quot;minimum&quot; in schema and value &lt; schema[&quot;minimum&quot;]:
            errs.append(f&quot;{path}: {value} &lt; minimum {schema[&#39;minimum&#39;]}&quot;)
        if &quot;maximum&quot; in schema and value &gt; schema[&quot;maximum&quot;]:
            errs.append(f&quot;{path}: {value} &gt; maximum {schema[&#39;maximum&#39;]}&quot;)
    if isinstance(value, dict):
        for k in schema.get(&quot;required&quot;, []):
            if k not in value:
                errs.append(f&quot;{path}.{k}: 缺少必填字段&quot;)
        for k, sub in schema.get(&quot;properties&quot;, {}).items():
            if k in value:
                errs += validate(value[k], sub, f&quot;{path}.{k}&quot;)
        if schema.get(&quot;additionalProperties&quot;) is False:
            for k in value:
                if k not in schema.get(&quot;properties&quot;, {}):
                    errs.append(f&quot;{path}.{k}: 不允许的额外字段&quot;)
    return errs
def compat(old, new, direction):
    &quot;&quot;&quot;返回 [(级别, 说明)]。请求要求 old ⊆ new（放宽安全）；响应要求 new ⊆ old（收窄安全）。&quot;&quot;&quot;
    changes = []
    is_req = direction == &quot;request&quot;
    oreq = set(old.get(&quot;required&quot;, []))
    nreq = set(new.get(&quot;required&quot;, []))
    oprops, nprops = old.get(&quot;properties&quot;, {}), new.get(&quot;properties&quot;, {})
    for k in sorted(nreq - oreq):
        if k in oprops and k in nprops:
            changes.append((&quot;破坏&quot;, f&quot;required 新增 {k}&quot;))
    for k in sorted(oreq - nreq):
        if k in nprops:
            changes.append((&quot;放宽&quot;, f&quot;required 移除 {k}（字段仍可选）&quot;))
    for k in sorted(set(oprops) - set(nprops)):
        changes.append((&quot;破坏&quot;, f&quot;移除字段 {k}&quot; + (&quot;（旧调用方仍可能传）&quot; if is_req else &quot;（旧消费者可能读取）&quot;)))
    for k in sorted(set(nprops) - set(oprops)):
        if k in nreq:
            changes.append((&quot;破坏&quot;, f&quot;新增必填字段 {k}&quot;))
        elif is_req:
            changes.append((&quot;兼容&quot;, f&quot;新增可选字段 {k}&quot;))
        elif old.get(&quot;additionalProperties&quot;) is False:
            changes.append((&quot;破坏&quot;, f&quot;新增可选字段 {k}（旧 schema 禁止额外字段）&quot;))
        else:
            changes.append((&quot;兼容&quot;, f&quot;新增可选字段 {k}&quot;))
    for k in sorted(set(oprops) &amp; set(nprops)):
        o, n = oprops[k], nprops[k]
        ot, nt = o.get(&quot;type&quot;), n.get(&quot;type&quot;)
        if ot != nt:
            widen = (ot, nt) == (&quot;integer&quot;, &quot;number&quot;)
            narrow = (ot, nt) == (&quot;number&quot;, &quot;integer&quot;)
            safe = widen if is_req else narrow
            changes.append((&quot;兼容&quot; if safe else &quot;破坏&quot;, f&quot;{k}: {ot} → {nt}（{&#39;放宽&#39; if widen else &#39;收窄&#39; if narrow else &#39;类型变化&#39;}）&quot;))
        for bound, looser in ((&quot;minimum&quot;, &quot;lower&quot;), (&quot;minLength&quot;, &quot;lower&quot;)):
            if bound in o or bound in n:
                ov, nv = o.get(bound), n.get(bound)
                if ov != nv:
                    widened = nv is None or (ov is not None and nv &lt; ov)
                    safe = widened if is_req else not widened
                    changes.append((&quot;兼容&quot; if safe else &quot;破坏&quot;, f&quot;{k}.{bound}: {ov} → {nv}&quot;))
        for bound in (&quot;maximum&quot;, &quot;maxLength&quot;):
            if bound in o or bound in n:
                ov, nv = o.get(bound), n.get(bound)
                if ov != nv:
                    widened = nv is None or (ov is not None and nv &gt; ov)
                    safe = widened if is_req else not widened
                    changes.append((&quot;兼容&quot; if safe else &quot;破坏&quot;, f&quot;{k}.{bound}: {ov} → {nv}&quot;))
        if &quot;enum&quot; in o or &quot;enum&quot; in n:
            oe, ne = set(o.get(&quot;enum&quot;, [])), set(n.get(&quot;enum&quot;, []))
            if oe != ne:
                removed, added = oe - ne, ne - oe
                if is_req:
                    safe = not removed
                else:
                    safe = not added
                detail = []
                if added:
                    detail.append(&quot;新增 &quot; + &quot;,&quot;.join(sorted(added)))
                if removed:
                    detail.append(&quot;删除 &quot; + &quot;,&quot;.join(sorted(removed)))
                changes.append((&quot;兼容&quot; if safe else &quot;破坏&quot;, f&quot;{k}.enum: {&#39;；&#39;.join(detail)}&quot;))
        if o.get(&quot;pattern&quot;) != n.get(&quot;pattern&quot;):
            changes.append((&quot;破坏&quot;, f&quot;{k}.pattern 变化&quot;))
    return changes
def report(title, old, new, direction):
    changes = compat(old, new, direction)
    bad = sum(1 for lvl, _ in changes if lvl == &quot;破坏&quot;)
    print(f&quot;== {title}：破坏性变更 {bad} 项 ==&quot;)
    for lvl, msg in changes:
        print(f&quot;  [{lvl}] {msg}&quot;)
    return bad
report(&quot;请求 v1→v2&quot;, REQ_V1, REQ_V2, &quot;request&quot;)
report(&quot;响应 v1→v2&quot;, RESP_V1, RESP_V2, &quot;response&quot;)
print(&quot;== 黄金样例回放 ==&quot;)
FIXTURES = [
    (&quot;旧客户端纯整数请求&quot;, {&quot;order_id&quot;: &quot;A1007&quot;, &quot;amount&quot;: 120, &quot;currency&quot;: &quot;CNY&quot;, &quot;reason&quot;: &quot;破损&quot;}),
    (&quot;新客户端小数请求&quot;, {&quot;order_id&quot;: &quot;A1007&quot;, &quot;amount&quot;: 120.5, &quot;reason_code&quot;: &quot;damaged&quot;, &quot;channel&quot;: &quot;web&quot;}),
    (&quot;金额为 0 且字段混杂&quot;, {&quot;order_id&quot;: &quot;A1007&quot;, &quot;amount&quot;: 0, &quot;reason_code&quot;: &quot;damaged&quot;}),
]
for label, payload in FIXTURES:
    e1 = validate(payload, REQ_V1)
    e2 = validate(payload, REQ_V2)
    print(f&quot;{label}: v1={&#39;PASS&#39; if not e1 else e1} | v2={&#39;PASS&#39; if not e2 else e2}&quot;)
print(&quot;== 响应契约测试（stub 实现） ==&quot;)
def stub_ok(order_id, amount, reason_code):
    return {&quot;refund_id&quot;: &quot;RF-2001&quot;, &quot;status&quot;: &quot;done&quot;, &quot;amount&quot;: 120, &quot;estimated_days&quot;: 2}
def stub_bug(order_id, amount, reason_code):
    return {&quot;status&quot;: &quot;done&quot;, &quot;amount&quot;: 120, &quot;estimated_days&quot;: 2}
for name, fn in ((&quot;正常实现&quot;, stub_ok), (&quot;漏 refund_id 的缺陷实现&quot;, stub_bug)):
    resp = fn(&quot;A1007&quot;, 120, &quot;damaged&quot;)
    errs = validate(resp, RESP_V2, &quot;$&quot;)
    print(f&quot;{name}: {&#39;PASS&#39; if not errs else errs}&quot;)</code></pre><p>实际运行输出（2026-12-26，Windows 11，Python 3.12，仅标准库）：</p><pre><code>== 请求 v1→v2：破坏性变更 2 项 ==
  [破坏] 移除字段 currency（旧调用方仍可能传）
  [兼容] 新增可选字段 channel
  [破坏] 新增必填字段 reason_code
  [兼容] amount: integer → number（放宽）
== 响应 v1→v2：破坏性变更 1 项 ==
  [破坏] 新增可选字段 estimated_days（旧 schema 禁止额外字段）
  [兼容] amount: number → integer（收窄）
== 黄金样例回放 ==
旧客户端纯整数请求: v1=PASS | v2=[&#39;$.reason_code: 缺少必填字段&#39;, &#39;$.currency: 不允许的额外字段&#39;]
新客户端小数请求: v1=[&#39;$.currency: 缺少必填字段&#39;, &#39;$.amount: 期望 integer，实际 float&#39;, &#39;$.reason_code: 不允许的额外字段&#39;, &#39;$.channel: 不允许的额外字段&#39;] | v2=PASS
金额为 0 且字段混杂: v1=[&#39;$.currency: 缺少必填字段&#39;, &#39;$.amount: 0 &lt; minimum 1&#39;, &#39;$.reason_code: 不允许的额外字段&#39;] | v2=[&#39;$.amount: 0 &lt; minimum 1&#39;]
== 响应契约测试（stub 实现） ==
正常实现: PASS
漏 refund_id 的缺陷实现: [&#39;$.refund_id: 缺少必填字段&#39;]</code></pre><p>先看 diff 结果。请求 v1→v2 有 2 项破坏：<code>currency</code> 被移除（旧调用方仍可能传，而 v2 禁止额外字段）与 <code>reason_code</code> 成为必填（旧调用方不会传）；<code>channel</code> 新增可选与 <code>amount</code> 从 integer 放宽为 number 是兼容的。响应 v1→v2 只有 1 项破坏：<code>estimated_days</code> 是新增可选字段，但旧响应 schema 设置了 <code>additionalProperties: false</code>，旧消费者会拒绝它；而 <code>amount</code> 从 number 收窄为 integer 反而兼容——新服务只会返回整数，旧消费者本来就接受 number。同一句“金额改成整数”，在请求侧是破坏，在响应侧是兼容，这就是方向差异。</p><p>再看样例回放。旧客户端的整数请求在 v1 下 PASS，在 v2 下报 <code>缺少 reason_code</code> 与 <code>currency 不允许</code>；新客户端的小数请求在 v1 下报缺少币种、金额不是整数、多出 <code>reason_code</code>/<code>channel</code>，在 v2 下 PASS；金额为 0 的请求两个版本都拒绝，说明范围约束被保留。响应契约测试里，正常 stub 返回 <code>refund_id</code>、<code>status</code>、<code>amount</code>、<code>estimated_days</code>，在 v2 下 PASS；漏掉 <code>refund_id</code> 的缺陷实现立刻被校验器抓出。注意：v2 schema 如果直接上线，旧客户端请求会失败，所以要么保留 <code>currency</code> 的可选兼容并给 <code>reason_code</code> 默认值，要么走新版本与弃用窗口，而不是在同一路径上硬切。</p><p>Demo 的边界：校验器只覆盖 <code>type</code>、<code>required</code>、<code>properties</code>、<code>additionalProperties</code>、<code>enum</code>、数值范围、字符串长度与 <code>pattern</code>，不支持 <code>oneOf</code>/<code>anyOf</code>/<code>$ref</code>/<code>format</code> 等完整 JSON Schema 语义；兼容 diff 是启发式规则，不比较业务含义，也不检查 <code>allOf</code> 等组合。它演示的是“把兼容性判断写成可测试代码”的方法，不是可直接用于生产的 schema 注册中心。</p><h2 id="版本演进与上线-弃用窗口、双版本与迁移" tabindex="-1">版本演进与上线：弃用窗口、双版本与迁移 <a class="header-anchor" href="#版本演进与上线-弃用窗口、双版本与迁移" aria-label="Permalink to &quot;版本演进与上线：弃用窗口、双版本与迁移&quot;">​</a></h2><p>兼容性测试告诉你会不会破坏，版本策略决定破坏性变更如何发生。稳妥的路径是 <strong>expand–contract</strong>：先扩展（新增可选字段、新接口），让新旧调用方都能工作；等旧调用方迁移完，再收缩（移除字段、收紧枚举）。需要破坏时，发布新版本而非原地修改：主版本进工具名或路由，例如 <code>create_refund_v2</code>，同时只让模型看到当前推荐版本，避免工具列表里两个相似工具并存导致选错。</p><p>工具版本还要考虑模型的工具定义与提示缓存。很多模型服务会把工具 schema 纳入缓存键或直接拼进提示，schema 一改，缓存命中下降、上下文长度变化；如果改的是名称或描述，模型的行为也会变。因此版本发布应与评测绑定：保留旧版本的工具定义与轨迹，按版本对比选择正确率、参数错误率与任务成功率。对已有存储在数据库、队列或工作流里的调用（例如异步任务里存了 v1 的参数），不能假设它们会自动升级；要么服务端继续兼容读取，要么提供迁移脚本并按批次回放。</p><p>弃用要可观测：在响应或审计里标记使用了已弃用字段的调用方，设定公告与关闭日期；对模型，通过工具描述或单独的变更日志告知，但不要依赖模型“记住”弃用公告。契约测试在弃用期应同时保留旧样例（保证兼容）与新样例（保证新功能），直到旧版本真正下线。</p><h2 id="失效反例与检查清单" tabindex="-1">失效反例与检查清单 <a class="header-anchor" href="#失效反例与检查清单" aria-label="Permalink to &quot;失效反例与检查清单&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：响应多了个“可选字段”，旧客户端全挂了</div><ul><li><strong>现象</strong>：退款服务 v2 在响应里新增 \`estimated_days\`（可选），团队认为“加字段不破坏兼容”直接发布。旧版客户端与严格校验的调用方开始报“未知字段”，模型拿到的工具结果被运行时校验拒绝，重试后仍失败。</li><li><strong>根因</strong>：旧消费者 schema 设置了 \`additionalProperties: false\`；兼容判断只看“必需字段没少”，没看旧消费者对额外字段的约束，也没有旧响应样例回放。</li><li><strong>验证</strong>：用旧消费者 schema 校验 v2 的真实响应；用旧客户端代码跑新服务；在 CI 中对响应方向做 schema diff，而不是复用请求方向规则。</li><li><strong>对策</strong>：响应兼容按“新 ⊆ 旧”检查；旧消费者若允许额外字段或忽略未知字段，可加可选字段；否则走新版本或先让旧消费者放宽。为每个出参准备黄金响应，并在发布前用旧消费者回放。</li></ul></div><ol class="steps"><li><strong>单一定义来源</strong>：请求、响应、错误 schema 存放一处；工具声明、运行时校验与文档都从它生成。</li><li><strong>写全四层契约</strong>：入参、出参、错误信封、行为（幂等/副作用/分页）；别只校验入参。</li><li><strong>为请求与响应分设方向</strong>：请求要求“旧 ⊆ 新”，响应要求“新 ⊆ 旧”；同一变更分别检查。</li><li><strong>准备黄金样例</strong>：旧客户端、新客户端、历史缺陷、边界值与错误响应；修 bug 必补样例。</li><li><strong>CI 做 diff 与回放</strong>：兼容 diff 作为门禁；样例回放检查请求与响应两侧；缺陷 stub 纳入响应测试。</li><li><strong>用真实消费者验收</strong>：旧客户端、旧模型工具定义、旧轨迹在发布前各跑一遍；不只看 schema 测试通过。</li><li><strong>走 expand–contract</strong>：先扩展后收缩；破坏性变更发新版本；模型只看到推荐版本。</li><li><strong>保留弃用期证据</strong>：统计旧版本/旧字段调用量，公告与关闭日期，旧样例保留到下线；下线后移除代码与文档。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> JSON Schema 规范，Draft 2020-12（<code>json-schema.org</code>）：校验关键字、<code>additionalProperties</code>、<code>enum</code>、<code>required</code> 与类型语义。用于定义请求/响应 schema 与 Demo 的校验子集；完整语义高于 Demo 实现。</li><li><strong>[A]</strong> Semantic Versioning 2.0.0（<code>semver.org</code>）。用于对照主版本、次版本、修订号与破坏性变更的关系；工具的版本命名仍需结合调用方与模型可见性设计。</li><li><strong>[B]</strong> Model Context Protocol 规范（2025-06-18 修订）Tools 章节，含工具输入/输出 schema 与结构化结果相关约定。用于对照 MCP 工具契约的声明方式；不同修订的字段与能力需按实际版本核实。</li><li><strong>[B]</strong> Pact 文档，“Consumer-driven contract testing”相关指南。用于对照消费者驱动契约测试的实践；本文 Demo 是轻量 schema 检查，不使用 Pact 的 broker 与协议。</li><li><strong>[C]</strong> Fowler, M. (2011). “ContractTest.” <em>martinfowler.com</em> bliki。用于说明契约测试的定位：以集成边界上的约定为中心，避免重复测试内部实现。</li><li><strong>[D]</strong> 本文的 <code>create_refund</code> v1/v2 schema、三条请求样例、正常/缺陷 stub、兼容性规则与全部输出均为作者构造的工程算例，不对应任何真实支付接口或企业规范。</li></ul><p>边界说明：截至 2026-12，JSON Schema、MCP 与各框架的工具契约能力仍在演进；本文兼容性规则是常见变更的经验表，不构成对任意 schema 的形式化证明，遇到组合关键字、条件 schema、格式与业务语义时必须结合真实消费者验证。Demo 校验器与 diff 器仅覆盖子集，未处理远程引用、内容编码与递归 schema。契约测试能减少接口变更导致的回归，但不能保证工具语义正确、模型一定按契约调用，或业务规则不变；仍需评测、灰度与监控。若工具有资金或对外副作用，schema 兼容之外还要单独验证幂等、审批与补偿路径。</p>`,32)])])}const p=o(a,[["render",q]]);export{l as __pageData,p as default};
