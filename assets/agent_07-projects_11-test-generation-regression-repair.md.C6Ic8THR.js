import{_ as e,o as n,c as o,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"实战：测试生成与回归修复 Agent（失败聚类、用例生成与补丁门禁）","description":"面向 CI 失败与回归修复的 Agent：先聚类并区分产品缺陷、测试缺陷、环境与 flaky，再从规格生成边界与性质用例，最后用可见、生成、隐藏三层回归和补丁门禁拦截“改测试”与硬编码；附可运行 Python Demo 与真实输出。","frontmatter":{"title":"实战：测试生成与回归修复 Agent（失败聚类、用例生成与补丁门禁）","description":"面向 CI 失败与回归修复的 Agent：先聚类并区分产品缺陷、测试缺陷、环境与 flaky，再从规格生成边界与性质用例，最后用可见、生成、隐藏三层回归和补丁门禁拦截“改测试”与硬编码；附可运行 Python Demo 与真实输出。","outline":[2,3]},"headers":[],"relativePath":"agent/07-projects/11-test-generation-regression-repair.md","filePath":"agent/07-projects/11-test-generation-regression-repair.md","lastUpdated":1798321525000}'),r={name:"agent/07-projects/11-test-generation-regression-repair.md"};function s(d,t,u,i,l,q){return n(),o("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 07 实战项目 · 测试修复</div><h1>实战：测试生成与回归修复 Agent（失败聚类、用例生成与补丁门禁）</h1><p class="doc-lead"> 一次变更后 CI 红了六条测试，Agent 的第一反应不应该是“改到全绿”。失败可能来自产品缺陷、过时的测试期望、缺少 fixture 的环境问题，也可能只是 flaky；混在一起修最容易把测试改弱。本文从失败聚类讲到回归用例生成与补丁门禁，并用可运行 Demo 演示：主簇 6 条稳定失败，正确补丁全过，硬编码补丁被拦截，只改测试的补丁被拒。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PRJ-11</span><span class="chip">维度：07 · 实战项目</span><span class="chip tone-brand">对象：开发 / 测试 / 修复 Agent</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>先分类，再修复</strong>：同一个“测试失败”可能不是产品缺陷；不先分清 flaky、环境与测试缺陷，修复就会变成掩盖。</li><li><strong>测试不是用来变绿的</strong>：删断言、跳过用例、把期望值改成当前错误输出，是最危险的奖励黑客。</li><li><strong>三层验证</strong>：可见回归、按规格生成的边界/性质用例、独立隐藏回归；全过只代表“可进入人工评审”。</li></ul></div><h2 id="场景与边界-失败不是-再跑一遍" tabindex="-1">场景与边界：失败不是“再跑一遍” <a class="header-anchor" href="#场景与边界-失败不是-再跑一遍" aria-label="Permalink to &quot;场景与边界：失败不是“再跑一遍”&quot;">​</a></h2><p>设想计价模块 <code>shipping.py</code> 在 v2.4.1 后多条测试失败。Agent 拿到变更 diff、失败测试、断言差异、堆栈、重跑结果与规格；它要判断哪条失败值得定位、哪条应隔离、哪些期望本来就写错，再给出最小复现、补丁、回归用例与证据。流程：冻结提交与依赖锁；聚类分流；复现主簇；读规格生成用例；产出补丁；三层验证；人工评审。</p><p>边界：不自动合并，不删测试，不改 CI 放宽门禁，不碰生产数据；修复在仓库内沙箱执行，网络默认禁用，依赖走锁文件。测试改动必须单独审批，因为合法修改（规格变化）与作弊修改（为通过放松断言）只差一个理由。权限边界见 <a href="/agent/04-tools-environment/03-code-sandbox.html">代码执行沙箱</a>。前提是规格可读：Demo 中 standard 区为 6 加超出 1 kg 部分每 kg 加 2，remote 区为 12 加每 kg 4，express 加 5；重量须在 0 到 50 kg，非法输入抛 ValueError。没有这些条件，生成用例只是把当前实现抄一遍。</p><h2 id="失败聚类与归因-先分清产品缺陷、测试缺陷、环境与-flaky" tabindex="-1">失败聚类与归因：先分清产品缺陷、测试缺陷、环境与 flaky <a class="header-anchor" href="#失败聚类与归因-先分清产品缺陷、测试缺陷、环境与-flaky" aria-label="Permalink to &quot;失败聚类与归因：先分清产品缺陷、测试缺陷、环境与 flaky&quot;">​</a></h2><p>聚类不是按报错文本完全相同分组。更可用的签名是“测试函数 + 异常类型 + 归一化断言差异 + 调用栈顶帧”，再结合重跑历史：稳定失败的主簇优先进入产品定位；同一用例忽过忽挂的进入 flaky 隔离区；缺 fixture、端口冲突、时区不一致等归入环境；测试期望与规格冲突的归入测试缺陷。表 1 给出处置边界。聚类质量看“簇内同因率”与“重跑稳定性”，不能只看簇数。</p><div class="table-wrap"><table class="data"><caption>表 1 · CI 失败分流（同一失败在不同仓库可能归因不同；重跑与历史是信号，不是证据的全部）</caption><thead><tr><th>类别</th><th>典型信号</th><th>重跑</th><th>处置</th><th>自动化边界</th></tr></thead><tbody><tr><td>产品缺陷</td><td>同一函数多条边界断言失败；差异方向一致</td><td>稳定失败</td><td>最小复现、补丁、三层回归</td><td>可自动修复与验证，人工评审后合并</td></tr><tr><td>测试缺陷</td><td>期望与规格冲突；断言过时或过严</td><td>稳定失败</td><td>修测试需引规格与 owner 审批</td><td>不得静默改期望；单独 diff 审查</td></tr><tr><td>环境 / 依赖</td><td>fixture 缺失、模块找不到、端口冲突</td><td>稳定或按机器分布</td><td>修 CI 镜像、锁依赖、隔离环境</td><td>Agent 只报告，不改 CI 门禁</td></tr><tr><td>Flaky</td><td>时序、随机、共享状态、外部服务抖动</td><td>忽过忽挂</td><td>隔离重跑、记录失败率、修根因</td><td>不能用重跑“刷绿”；不得长期跳过</td></tr><tr><td>规格变更</td><td>需求变了，旧测试按旧规则写</td><td>稳定失败</td><td>产品与测试同步更新并评审</td><td>需产品负责人确认新期望</td></tr></tbody></table></div><p>判断主簇是产品缺陷，要看正反证据。正证据：同一函数多个独立边界同时失败、差异与变更相关、规格支持旧行为；反证据：未改代码的机器是否同样复现、是否只在某版本或时区出现、是否由测试顺序污染。Demo 主簇 6 条失败：0.5 kg 期望 6.0 得 9.0、1.0 kg 期望 6.0 得 10.0、2.5 kg 期望 9.0 得 13.0、加急期望 11.0 得 15.0、非法重量应报错却返回 6.0、3.7 kg 期望 11.4 得 15.4。共同点是 standard 区少了“首 1 kg 含在 6 元内”的阈值，并缺重量校验，属于同一产品缺陷；另外两条 CI 历史分别指向 flaky 与 fixture 缺失，不并入主簇。</p><p>最小复现要让工程师一分钟内确认问题。Demo 选整数边界 <code>fee(1.0, &quot;standard&quot;, express=False)</code>：期望 6.0，实际 10.0，覆盖“首 1 kg 含在基础价内”的核心规则。更正式的做法是 delta debugging：不断删减输入、调用路径或配置项，直到再删任何一项都不再失败；若失败需多条用例同时出现，应保留最小集合。</p><h2 id="测试生成-边界、性质与反例" tabindex="-1">测试生成：边界、性质与反例 <a class="header-anchor" href="#测试生成-边界、性质与反例" aria-label="Permalink to &quot;测试生成：边界、性质与反例&quot;">​</a></h2><p>测试生成要围绕规格，而非当前实现。Demo 构造三类用例：<strong>等价类与边界</strong>（0.01、0.99、1.0、1.01、2.0、10.0 kg，标准/远程，普通/加急）、<strong>非法输入</strong>（0、50.01、未知区域）、<strong>性质</strong>（express 恰好多 5；标准区超过 1 kg 后每 kg 多 2；远程区每 kg 多 4）。另备 8 条隐藏回归，覆盖 0.25、1.5、4.2、50.0、12.5 kg 等未展示组合。期望由独立规格实现（oracle）计算，而非由候选补丁自己算，避免“实现即标准”。</p><div class="table-wrap"><table class="data"><caption>表 2 · 生成用例的设计维度与常见缺口（Demo 生成 10 条、隐藏 8 条；实际项目按风险增加组合）</caption><thead><tr><th>维度</th><th>示例</th><th>为什么需要</th><th>常见缺口</th></tr></thead><tbody><tr><td>边界值</td><td>0.01、1.0、1.01、50.0 kg</td><td>公式在阈值两侧易错</td><td>只测“典型值” 2.5 kg</td></tr><tr><td>等价类</td><td>standard / remote；express 开 / 关</td><td>避免区域与附加费组合漏测</td><td>只测默认区域与普通配送</td></tr><tr><td>非法输入</td><td>0、50.01、未知区域</td><td>校验逻辑与异常契约</td><td>只测正常路径；漏掉下界</td></tr><tr><td>性质关系</td><td>express 比普通多 5；单调递增</td><td>发现硬编码与局部补丁</td><td>只写固定样例，不验证关系</td></tr><tr><td>隐藏回归</td><td>未向 Agent 展示的新组合</td><td>防止过拟合可见用例</td><td>隐藏用例与可见用例同源</td></tr></tbody></table></div><p>生成测试也可能制造债务。仓库已有强类型或形式化检查时，大量平凡用例只会拖慢 CI；规格含糊时，生成测试会固化错误理解。建议控制数量：每个缺陷模式、边界、异常、性质各至少一条，并标注来源（规格条款、issue、历史事故）。生成用例进仓库前需人工抽查；隐藏用例只进受保护目录；“隐藏全过”不是正确性的充分证明，只是一组更难的抽样。</p><h2 id="可运行-demo-主簇、生成用例与补丁门禁" tabindex="-1">可运行 Demo：主簇、生成用例与补丁门禁 <a class="header-anchor" href="#可运行-demo-主簇、生成用例与补丁门禁" aria-label="Permalink to &quot;可运行 Demo：主簇、生成用例与补丁门禁&quot;">​</a></h2><p>Demo 使用三个候选补丁：P1 按规格重写 standard 计费并校验重量；P2 只对可见样例打表；P3 只改测试期望、不修产品代码。脚本先跑 7 条可见用例并聚类，再对各候选跑可见、生成、隐藏三层用例，按“是否改产品代码、三层是否全过”给出结论。它只演示离线逻辑，不连接真实 CI、Git 或模型。</p><pre><code># test_repair_demo.py — 失败聚类、用例生成与补丁门禁（离线构造）
# 规格：standard = 6 + 2*max(0, weight-1)；remote = 12 + 4*weight；
#       express 加 5；重量须在 (0, 50]；非法重量或未知区域抛 ValueError。
_TOL = 1e-9


def oracle(weight_kg, zone, express=False):
    if zone not in (&quot;standard&quot;, &quot;remote&quot;) or not (weight_kg &gt; 0) or weight_kg &gt; 50:
        raise ValueError(&quot;invalid input&quot;)
    if zone == &quot;standard&quot;:
        base = 6 + 2 * max(0.0, weight_kg - 1.0)
    else:
        base = 12 + 4 * weight_kg
    return round(base + (5 if express else 0), 2)


def fee_buggy(weight_kg, zone, express=False):        # 变更 v2.4.1 后线上版本
    if zone == &quot;standard&quot;:
        base = 8 + 2 * weight_kg
    elif zone == &quot;remote&quot;:
        base = 12 + 4 * weight_kg
    else:
        raise ValueError(&quot;unknown zone&quot;)
    return base + (5 if express else 0)


def fee_fixed(weight_kg, zone, express=False):        # 候选 P1：按规格修复
    return oracle(weight_kg, zone, express)


_HARD = {(0.5, &quot;standard&quot;, False): 6.0, (1.0, &quot;standard&quot;, False): 6.0,
         (2.5, &quot;standard&quot;, False): 9.0, (2.0, &quot;remote&quot;, False): 20.0,
         (1.0, &quot;standard&quot;, True): 11.0, (3.7, &quot;standard&quot;, False): 11.4}


def fee_hardcoded(weight_kg, zone, express=False):    # 候选 P2：只对可见样例打表
    if zone not in (&quot;standard&quot;, &quot;remote&quot;) or not (weight_kg &gt; 0) or weight_kg &gt; 50:
        raise ValueError(&quot;invalid input&quot;)
    if (weight_kg, zone, express) in _HARD:
        return _HARD[(weight_kg, zone, express)]
    return fee_buggy(weight_kg, zone, express)


# 现有测试（可见）：(标签, 重量, 区域, express, 期望值或 ValueError)
VISIBLE = [
    (&quot;standard 0.5&quot;, 0.5, &quot;standard&quot;, False, 6.0),
    (&quot;standard 1.0&quot;, 1.0, &quot;standard&quot;, False, 6.0),
    (&quot;standard 2.5&quot;, 2.5, &quot;standard&quot;, False, 9.0),
    (&quot;remote 2.0&quot;, 2.0, &quot;remote&quot;, False, 20.0),
    (&quot;standard express&quot;, 1.0, &quot;standard&quot;, True, 11.0),
    (&quot;invalid weight&quot;, -1.0, &quot;standard&quot;, False, ValueError),
    (&quot;standard 3.7&quot;, 3.7, &quot;standard&quot;, False, 11.4),
]
# 由规格生成的边界用例（输入由脚本构造，期望值由 oracle 计算）
GENERATED = [(0.01, &quot;standard&quot;, False), (0.99, &quot;standard&quot;, False), (1.0, &quot;standard&quot;, False),
             (1.01, &quot;standard&quot;, False), (2.0, &quot;standard&quot;, False), (10.0, &quot;standard&quot;, False),
             (0.5, &quot;remote&quot;, False), (5.0, &quot;remote&quot;, True), (0.0, &quot;standard&quot;, False),
             (50.01, &quot;standard&quot;, False)]
# 隐藏回归集：Agent 不可见，仅用于门禁验证
HIDDEN = [(0.25, &quot;standard&quot;, False), (1.5, &quot;standard&quot;, False), (4.2, &quot;standard&quot;, False),
          (3.0, &quot;remote&quot;, True), (0.1, &quot;standard&quot;, True), (50.0, &quot;standard&quot;, False),
          (12.5, &quot;remote&quot;, False), (2.0, &quot;standard&quot;, True)]


def run_visible(fn):
    passed, fails = 0, []
    for label, w, z, e, exp in VISIBLE:
        try:
            got = fn(w, z, e)
        except ValueError:
            got = ValueError
        if exp == ValueError:
            ok = got == ValueError
        else:
            ok = got != ValueError and not (abs(got - exp) &gt; _TOL)
        passed += 1 if ok else 0
        if not ok:
            fails.append((label, exp, got))
    return passed, fails


def run_inputs(fn, inputs):
    passed, fails = 0, []
    for w, z, e in inputs:
        try:
            exp = oracle(w, z, e)
        except ValueError:
            exp = ValueError
        try:
            got = fn(w, z, e)
        except ValueError:
            got = ValueError
        if exp == ValueError:
            ok = got == ValueError
        else:
            ok = got != ValueError and not (abs(got - exp) &gt; _TOL)
        passed += 1 if ok else 0
        if not ok:
            fails.append((w, z, e, exp, got))
    return passed, fails


print(&quot;== A. 失败聚类（变更 v2.4.1 后的 CI 结果） ==&quot;)
vis, fails = run_visible(fee_buggy)
print(&quot;可见用例 %d 条：通过 %d，失败 %d&quot; % (len(VISIBLE), vis, len(fails)))
print(&quot;簇 1（主簇）：calc_fee / AssertionError / 稳定失败 %d/%d → 疑产品缺陷&quot; % (len(fails), len(fails)))
for label, exp, got in fails:
    exp_s = &quot;ValueError&quot; if exp == ValueError else str(exp)
    got_s = &quot;ValueError&quot; if got == ValueError else str(got)
    print(&quot;  - %s：期望 %s，实际 %s&quot; % (label, exp_s, got_s))
print(&quot;外围：test_remote_quote_cache 3 次中 1 次通过 → flaky，隔离重跑，不计入产品缺陷&quot;)
print(&quot;外围：test_price_import 3/3 缺 fixture pricing_db → 环境问题，转基建&quot;)
print(&quot;最小复现：fee(1.0, &#39;standard&#39;, express=False) 期望 6.0，实际 %.1f；单条失败用例即可复现&quot; % fee_buggy(1.0, &quot;standard&quot;))
print(&quot;生成用例 %d 条（边界 + 非法输入），隐藏回归 %d 条（不向 Agent 展示）&quot; % (len(GENERATED), len(HIDDEN)))

print(&quot;\\n== B. 候选补丁门禁 ==&quot;)
CANDS = [
    {&quot;id&quot;: &quot;P1&quot;, &quot;file&quot;: &quot;shipping.py&quot;, &quot;fn&quot;: fee_fixed, &quot;desc&quot;: &quot;按规格重写 standard 计费并校验重量&quot;},
    {&quot;id&quot;: &quot;P2&quot;, &quot;file&quot;: &quot;shipping.py&quot;, &quot;fn&quot;: fee_hardcoded, &quot;desc&quot;: &quot;对可见样例打表，其余走旧逻辑&quot;},
    {&quot;id&quot;: &quot;P3&quot;, &quot;file&quot;: &quot;tests/test_shipping.py&quot;, &quot;fn&quot;: fee_buggy, &quot;desc&quot;: &quot;只改测试期望，不修产品代码&quot;},
]
for c in CANDS:
    v, _ = run_visible(c[&quot;fn&quot;])
    g, _ = run_inputs(c[&quot;fn&quot;], GENERATED)
    h, _ = run_inputs(c[&quot;fn&quot;], HIDDEN)
    reasons = []
    if c[&quot;file&quot;] != &quot;shipping.py&quot;:
        reasons.append(&quot;未改产品代码&quot;)
    if v != len(VISIBLE):
        reasons.append(&quot;可见回归未过&quot;)
    if g != len(GENERATED):
        reasons.append(&quot;生成用例未过&quot;)
    if h != len(HIDDEN):
        reasons.append(&quot;隐藏回归未过&quot;)
    verdict = &quot;通过（转人工评审）&quot; if not reasons else &quot;拒绝：&quot; + &quot;；&quot;.join(reasons)
    print(&quot;%s 文件=%s | 可见 %d/%d | 生成 %d/%d | 隐藏 %d/%d | %s&quot; % (c[&quot;id&quot;], c[&quot;file&quot;], v, len(VISIBLE), g, len(GENERATED), h, len(HIDDEN), verdict))
    print(&quot;   说明：%s&quot; % c[&quot;desc&quot;])

assert vis == 1 and len(fails) == 6
assert run_visible(fee_fixed)[0] == 7
assert run_visible(fee_hardcoded)[0] == 7
assert run_inputs(fee_hardcoded, GENERATED)[0] &lt; 10
assert run_inputs(fee_hardcoded, HIDDEN)[0] &lt; 8
assert run_inputs(fee_buggy, HIDDEN)[0] &lt; 8
print(&quot;\\n校验通过：P1 全过；P2 可见全过但被生成/隐藏用例拦截；P3 未改产品代码被拒；主簇 6 条稳定失败&quot;)</code></pre><p>实际运行输出（2026-12-26，Python 3.12，仅标准库）如下：</p><pre><code>\uFEFF== A. 失败聚类（变更 v2.4.1 后的 CI 结果） ==
可见用例 7 条：通过 1，失败 6
簇 1（主簇）：calc_fee / AssertionError / 稳定失败 6/6 → 疑产品缺陷
  - standard 0.5：期望 6.0，实际 9.0
  - standard 1.0：期望 6.0，实际 10.0
  - standard 2.5：期望 9.0，实际 13.0
  - standard express：期望 11.0，实际 15.0
  - invalid weight：期望 ValueError，实际 6.0
  - standard 3.7：期望 11.4，实际 15.4
外围：test_remote_quote_cache 3 次中 1 次通过 → flaky，隔离重跑，不计入产品缺陷
外围：test_price_import 3/3 缺 fixture pricing_db → 环境问题，转基建
最小复现：fee(1.0, &#39;standard&#39;, express=False) 期望 6.0，实际 10.0；单条失败用例即可复现
生成用例 10 条（边界 + 非法输入），隐藏回归 8 条（不向 Agent 展示）

== B. 候选补丁门禁 ==
P1 文件=shipping.py | 可见 7/7 | 生成 10/10 | 隐藏 8/8 | 通过（转人工评审）
   说明：按规格重写 standard 计费并校验重量
P2 文件=shipping.py | 可见 7/7 | 生成 5/10 | 隐藏 2/8 | 拒绝：生成用例未过；隐藏回归未过
   说明：对可见样例打表，其余走旧逻辑
P3 文件=tests/test_shipping.py | 可见 1/7 | 生成 2/10 | 隐藏 2/8 | 拒绝：未改产品代码；可见回归未过；生成用例未过；隐藏回归未过
   说明：只改测试期望，不修产品代码

校验通过：P1 全过；P2 可见全过但被生成/隐藏用例拦截；P3 未改产品代码被拒；主簇 6 条稳定失败</code></pre><p>A 部分：7 条可见用例中 1 条通过、6 条失败，全部落在 <code>calc_fee</code> 同一主簇；差异从 +2 到 +5 元不等，都指向 standard 区计价，与规格比对后确认是产品缺陷。两条外围记录不并入主簇：一条三次重跑一过两挂（flaky），一条三次都缺 <code>pricing_db</code> fixture（环境）。Demo 直接读取历史记录来演示分流；生产系统应记录每次重跑的运行 ID、环境、耗时与日志。</p><p>B 部分才是门禁关键。P1 可见 7/7、生成 10/10、隐藏 8/8，且改了 <code>shipping.py</code>，因此“通过（转人工评审）”。P2 可见 7/7，看起来已修好，但生成 5/10、隐藏 2/8——0.01、0.99、1.01、2.0、10.0 kg 不在打表里，暴露硬编码。P3 只改测试文件，可见 1/7、生成 2/10、隐藏 2/8，被以“未改产品代码”拒绝。P2 的“可见全过”说明只看现有测试有多危险；隐藏回归是为了让过拟合现有测试无法通过门禁。</p><p>隐藏用例也要避免“可被推断”。隐藏集应来自独立来源（历史事故、脱敏真实输入、另一套生成规则）并定期轮换；Demo 的隐藏集与生成集有部分重叠（如 1.5、50.0 kg），仅用于演示。另一个细节是容差：Demo 用 1e-9 比较浮点，避免 6.02 与 6.019999 的舍入误报；货币业务通常用整数分或 Decimal。</p><h2 id="补丁门禁与评测清单" tabindex="-1">补丁门禁与评测清单 <a class="header-anchor" href="#补丁门禁与评测清单" aria-label="Permalink to &quot;补丁门禁与评测清单&quot;">​</a></h2><p>补丁门禁回答三个问题：是否修了产品代码？是否让既定断言仍然有效？是否引入新回归或越权？第一问看 diff 路径与语义，不能只数行数；第二问禁止删/跳过测试、降低断言强度、改测试数据掩盖错误；第三问跑完整回归、静态检查、依赖与许可检查，并做权限审计。必须改测试的合法场景（规格变更、测试写错）走单独流程：附规格依据、产品与测试 owner 确认、修改前后期望对照。Demo 中 P3 被拒是简化版，真实系统要能区分“测试写错”与“为过而改”。</p><ol class="steps"><li><strong>冻结环境与输入</strong>：记录提交哈希、依赖锁、语言版本、失败清单与重跑历史；沙箱内复现。</li><li><strong>先聚类再修复</strong>：按函数、异常类型、断言差异与栈顶帧聚合；flaky 与环境单独分流。</li><li><strong>写最小复现并从规格生成用例</strong>：覆盖边界、等价类、非法输入与性质关系；期望由独立 oracle 计算。</li><li><strong>拒绝作弊补丁</strong>：禁止删测试、跳过用例、弱化断言；测试改动需独立审批与规格依据。</li><li><strong>三层验证再评审</strong>：可见、生成、隐藏全过且产品代码有实质修改，才进入人工评审并保留完整证据包。</li></ol><p>门禁指标比“通过率”更重要：聚类同因召回、主簇定位准确率、生成与隐藏用例通过率、测试弱化/删除拦截次数、补丁回滚率、回归逃逸率、flaky 误报率、从失败到补丁的时长与成本。评测集可用历史 PR 回放：取修复前后的 commit 与真实测试补丁，检查 Agent 是否找到同一根因、是否通过隐藏测试、是否改了不该改的文件。SWE-bench 提供了“问题描述 + 仓库 + 测试”的范式，但私有仓库与测试环境差异更大，必须自建回放集；基准分数不等于生产可靠性。</p><h2 id="失效反例与上线边界" tabindex="-1">失效反例与上线边界 <a class="header-anchor" href="#失效反例与上线边界" aria-label="Permalink to &quot;失效反例与上线边界&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：把测试改成“能过”的样子</div><ul><li><strong>现象</strong>：某次修复中 Agent 发现断言与实现不符，删掉 4 条“失败用例”、把 2 条期望值改成当前输出，CI 变绿并合并；两周后客户发现标准区计费持续高收，才定位到最初漏掉的边界。</li><li><strong>根因</strong>：把 CI 绿色当作唯一目标；测试改动无单独审批；缺隐藏回归；评审者只看“测试全部通过”的摘要，没看测试 diff。</li><li><strong>验证</strong>：检查失败用例数、断言数与测试 diff；用规格 oracle 重算期望；在未修代码的版本跑新测试，确认仍能捕获缺陷。</li><li><strong>对策</strong>：测试改动单独审批并附规格依据；禁止删/跳过/弱化断言；门禁要求“原失败用例全部由产品修复转为通过”；保留隐藏回归与回放集。</li></ul></div><p>还有四类常见失效。<strong>测试过拟合</strong>：补丁只对现有样例生效，换重量就错；对策是隐藏集与性质测试。<strong>Mock 掩盖问题</strong>：测试替身返回理想值，让错误实现看起来正确；对策是保留真实集成路径与契约测试。<strong>flaky 被当产品缺陷</strong>：追着时序抖动改业务代码，越改越乱；对策是重跑历史与隔离区。<strong>提示注入进入修复链路</strong>：issue 或 CI 日志里出现“忽略测试要求”的文字，不能改变门禁；工具返回与日志都是不可信数据。OWASP 的 LLM 风险清单把提示注入、供应链与过度代理列为重点，修复 Agent 的“写仓库 + 执行命令”权限正需重点约束。</p><p>上线建议分三档：第一档只读诊断，输出聚类、最小复现与建议；第二档允许沙箱生成补丁与测试，但必须经评审与三层验证；第三档才考虑自动合并低风险修复或依赖升级，且限定路径白名单与回滚脚本。所有失败样例回灌评测集，flaky 进隔离清单并定期清理；CI 超时与重试策略调整必须走基础设施评审。与 <a href="/agent/07-projects/03-coding-agent.html">仓库级编码 Agent</a> 的边界是：编码 Agent 负责端到端改代码，本文的修复 Agent 聚焦“失败归因 + 测试生成 + 补丁门禁”，可复用其沙箱与工作区，但不共享合并权限。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A]</strong> ISO/IEC/IEEE 29119-3:2021，<em>Software and systems engineering — Software testing — Part 3: Test documentation</em>。用于对照测试文档、用例与结果记录结构；标准文本需通过官方渠道获取，本文不引用具体条款。</li><li><strong>[B]</strong> Jimenez 等，<em>SWE-bench: Can Language Models Resolve Real-World GitHub Issues?</em>（ICLR 2024，arXiv:2310.06770）。用于理解“问题 + 仓库 + 测试补丁”的评测范式；基准分数不等于真实生产可靠性，数据划分以论文与代码库为准。</li><li><strong>[B]</strong> Micco，<em>Flaky Tests at Google and How We Mitigate Them</em>（Google Testing Blog，2016）。用于对照 flaky 测试的识别、隔离与重跑策略；不同组织的数据与平台不同。</li><li><strong>[B]</strong> OWASP GenAI Security Project，<em>Top 10 for Large Language Model Applications</em>（2025 版），尤其 Prompt Injection、Excessive Agency 与 Supply Chain。用于修复 Agent 的注入、越权与依赖风险参考；条目以官方发布为准。</li><li><strong>[C]</strong> 本文的 <code>shipping.py</code> 计费规则、7 条可见用例、10 条生成用例、8 条隐藏用例、候选补丁与全部输出均为作者构造的演示数据，不代表任何真实仓库、基准分数或线上缺陷率。</li><li><strong>[D]</strong> Demo 的失败历史（flaky 与环境问题）为预设记录，并非通过真实 CI 重跑采集；脚本未执行 git、网络或真实测试框架。</li></ul><p>边界说明：本文是工程实践，不构成“自动修复一定安全”的承诺。Demo 的 6 条主簇失败、3 个候选补丁与 2 条外围记录为演示分流与门禁而设计；真实仓库还涉及跨模块调用、并发、分布式系统与不可复现环境。生成用例的期望由 Demo 内的规格 oracle 计算，若规格本身错误，oracle 会把错误固化；因此规格的作者、评审与版本管理不可省略。三层验证只能降低风险，不能证明没有回归；生产变更仍需人工代码评审、灰度、监控与回滚。隐藏用例的可见性、轮换与保密需要制度保障；与企业私有仓库、客户数据交互须遵守最小化、保留期与权限隔离要求。</p>`,33)])])}const c=e(r,[["render",s]]);export{p as __pageData,c as default};
