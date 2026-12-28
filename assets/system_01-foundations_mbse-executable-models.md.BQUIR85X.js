import{_ as o,o as e,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const T=JSON.parse('{"title":"MBSE 与可执行系统模型：让规格在评审前跑起来","description":"从 180 页状态机规格里找出不可达状态、死锁与非确定性：讲清 MBSE 的四类视图、可执行模型的检查项与模型治理，用 Python 状态机穷举 Demo 演示如何把规格变成可运行、可覆盖、可回归的资产。","frontmatter":{"title":"MBSE 与可执行系统模型：让规格在评审前跑起来","description":"从 180 页状态机规格里找出不可达状态、死锁与非确定性：讲清 MBSE 的四类视图、可执行模型的检查项与模型治理，用 Python 状态机穷举 Demo 演示如何把规格变成可运行、可覆盖、可回归的资产。","outline":[2,3]},"headers":[],"relativePath":"system/01-foundations/mbse-executable-models.md","filePath":"system/01-foundations/mbse-executable-models.md","lastUpdated":1798321525000}'),u={name:"system/01-foundations/mbse-executable-models.md"};function s(a,t,i,q,r,c){return e(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">系统 · 01 系统工程基础 · MBSE 与可执行模型</div><h1>MBSE 与可执行系统模型：让规格在评审前跑起来</h1><p class="doc-lead">一份 180 页的状态机规格，每个状态、每条迁移都写得清清楚楚，评审也顺利通过；到 EVT 才发现“深睡后按唤醒键没有出路”，整机再也醒不过来。文档描述的是作者脑子里的路径，模型才能穷举所有路径。本文区分“画了图的 MBSE”与“可执行、可检查、可回归的模型”，给出四类视图与检查项，并用 Python 状态机 Demo 复现不可达状态、死锁、非确定性与测试覆盖缺口。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-FND-MBSE</span><span class="chip">维度：01 · 系统工程基础 / MBSE、SysML 与可执行系统模型</span><span class="chip">对象：系统架构师、需求工程师、验证工程师与模型治理负责人</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>模型的价值在“可计算”，不在“画得漂亮”</strong>：只有图形、没有语义的框图只是文档插图；能被解析、检查、仿真、生成测试的模型才配得上“可执行”。</li><li><strong>状态机最先要查的不是功能，而是空间</strong>：不可达状态、死锁、非确定性、未覆盖迁移，靠人眼走过一遍很难发现，穷举几秒就能给出清单。</li><li><strong>模型必须像代码一样被管理</strong>：有 owner、有版本、进 CI、随需求变更做差异检查；否则半年后模型与实现各说各话，比没有模型更危险。</li></ul></div><h2 id="工程现场-180-页规格-评审全过-evt-醒不过来" tabindex="-1">工程现场：180 页规格，评审全过，EVT 醒不过来 <a class="header-anchor" href="#工程现场-180-页规格-评审全过-evt-醒不过来" aria-label="Permalink to &quot;工程现场：180 页规格，评审全过，EVT 醒不过来&quot;">​</a></h2><p>一款控制器把电源与启动状态机写成 180 页规格：9 个状态、17 条迁移，每条都有事件、守卫条件、动作与目标状态。需求评审时，五位专家逐页看过，认为“状态清晰、覆盖完整”；测试团队据此写了 5 条主流程用例，全部通过。EVT 第一周，工程师把样机置入深睡后按唤醒键，设备没有任何反应，只能断电重启。定位发现：规格里写了“深睡可由唤醒键唤醒”，但迁移表没有这条边；测试用例也从未进过深睡状态。更麻烦的是，另一处 <code>FAULT</code> 状态下收到看门狗复位，规格同时指向 <code>BOOT</code> 与 <code>RECOVERY</code>，软件实现“碰巧”选了前者，评审时没人注意到这个歧义。</p><p>把这份规格改写成可执行模型，只需把它变成“状态 + 事件 + 守卫 + 目标”的迁移表，再跑三件事：从初始状态做可达性搜索、找没有出边的可达状态、找同状态同事件同守卫却指向多个目标的迁移。几秒钟后，不可达的 <code>CALIB</code>、死锁的 <code>DEEP_SLEEP</code>、非确定的 <code>FAULT/WDT_RESET</code> 以及 7 条未覆盖迁移全部现形。下面先区分概念与边界，再看模型该长什么样、怎么查、怎么管。</p><h2 id="边界与概念-mbse、sysml-与-可执行模型" tabindex="-1">边界与概念：MBSE、SysML 与“可执行模型” <a class="header-anchor" href="#边界与概念-mbse、sysml-与-可执行模型" aria-label="Permalink to &quot;边界与概念：MBSE、SysML 与“可执行模型”&quot;">​</a></h2><p><strong>基于模型的系统工程（MBSE）</strong> 是用模型替代或补充文档，作为需求、设计、验证与变更的单一事实源。INCOSE 将其定义为在系统生命周期中正式应用建模方法，支持需求、设计、分析、验证与确认等活动。<strong>SysML</strong> 是 OMG 维护的系统建模语言：SysML v2.0 语言规范在 2025 年 7 月获 OMG 最终采纳、9 月发布，采用文本化语法与 KerML 语义基础；此前大量项目使用 SysML v1.x 图形化工具。<strong>可执行模型</strong>是其中能被解释或编译执行、可自动检查的部分：状态机、活动流、约束/参数模型、接口时序等。</p><p>三条边界：<strong>模型不是文档的插图</strong>——只用来生成 PPT 框图，就没有比文档多提供可验证性；<strong>模型不等于数字孪生</strong>——数字孪生接运行数据做在线校准与预测，本文讨论设计期可执行规格；<strong>模型有保真度取舍</strong>——状态机查模式与死锁，却算不出 CPU 周期；周期精确模型能算时序，却贵到评审前没人更新。</p><div class="table-wrap"><table class="data"><caption>表 1 · 四类模型视图与可自动检查的内容（条件：以 SysML/SysML v2 常见建模元素为例；具体元素名与工具实现以所用语言版本与工具文档为准）</caption><thead><tr><th>视图</th><th>回答的问题</th><th>典型元素</th><th>可自动检查</th><th>常见伪模型</th></tr></thead><tbody><tr><td>需求模型</td><td>为什么做、谁需要、验收判据</td><td>需求、用例、验证用例</td><td>需求可验证；需求—设计—测试追溯闭包</td><td>贴 Word 条目，没验收判据</td></tr><tr><td>结构模型</td><td>组成与接口连接</td><td>块、端口、接口、分配关系</td><td>连接完整、类型/方向匹配、孤立块</td><td>无端口定义；连线无协议约束</td></tr><tr><td>行为模型</td><td>状态迁移、事件与异常</td><td>状态机、活动图、序列图</td><td>可达、死锁、非确定、活性、覆盖</td><td>只画 happy path，缺异常路径</td></tr><tr><td>参数模型</td><td>预算闭合、约束满足</td><td>约束、参数、单位、绑定连接</td><td>单位、求解、边界与敏感性</td><td>Excel 算完截图；模型与数值脱节</td></tr></tbody></table></div><h2 id="原理与模型-把规格变成可判定对象" tabindex="-1">原理与模型：把规格变成可判定对象 <a class="header-anchor" href="#原理与模型-把规格变成可判定对象" aria-label="Permalink to &quot;原理与模型：把规格变成可判定对象&quot;">​</a></h2><p>可执行状态机的最小语义是五元组：状态集合、事件集合、迁移关系（源状态、事件、守卫、动作、目标状态）、初始状态与终止/接受条件。于是四类问题变成算法问题。<strong>可达性</strong>：从初始状态广度优先搜索，未访问到的即不可达；常见来源是旧需求遗留、入口条件永远不成立或事件拼写差异。<strong>死锁/无出路</strong>：可达状态中无出边、又不在终止集合；对设备常意味着“睡下去醒不来”。<strong>非确定性</strong>：同状态、同事件、守卫同时满足却有多条迁移；对软件是“实现碰巧选一条”，对测试是“有时过有时挂”。<strong>活锁与活属性</strong>：还要问是否永远在几状态间打转、到不了目标，需要更强的时序检查或强连通分量分析。</p><p>覆盖也要分层：状态、迁移、事件、守卫分支与路径覆盖。状态 100% 不代表迁移覆盖；迁移 100% 不代表异常路径走到。Demo 用“迁移覆盖 + 测试序列执行”，足以暴露主流程测试遗漏的深睡与异常。再上一层是把需求挂到模型：每条需求对应一个约束或测试；检查器与测试生成器共用同一状态机，避免文档、代码、测试各写一套。</p><pre><code>可执行模型最小检查项:
  reachable  = BFS(initial)                       # 不可达状态
  deadlock   = [s in reachable if no outgoing(s) and s not in finals]
  nondet     = [(s,e,g) with len(targets) &gt; 1]      # 同事件同守卫多目标
  progress   = SCC(reachable) 无出口的循环          # 活锁/无法到达终止
  coverage   = 测试序列命中的迁移 / 全部迁移
  trace      = 需求 ID → 迁移/守卫 → 测试用例 → 结果
治理:
  模型文件入版本库；变更走 diff + CI 检查；owner 跟随系统模块
  模型与实现同源：生成的 C/状态表 或 一致性回归至少选其一
  模型保真度写清：能回答什么、不能回答什么、何时校准</code></pre><h2 id="实现与接口-模型文件、生成与治理" tabindex="-1">实现与接口：模型文件、生成与治理 <a class="header-anchor" href="#实现与接口-模型文件、生成与治理" aria-label="Permalink to &quot;实现与接口：模型文件、生成与治理&quot;">​</a></h2><p>一个可落地的模型通常有三层文件：<strong>语义层</strong>（状态、迁移、约束，是唯一事实源）、<strong>视图层</strong>（由语义层生成的状态图、表格、时序图，供评审）、<strong>证据层</strong>（检查报告、测试序列、覆盖率、实现一致性结果）。视图层不手改，避免“图改了、语义没改”。工具选择上，SysML v2 的文本化有利于 diff 与合并，图形工具适合评审展示；但无论用什么工具，都应保留机器可读的源文件，并能在 CI 中解析。</p><p>模型治理要和需求、代码同等级：模型文件有 owner，变更走提交与评审；每次系统需求或接口变更触发模型 diff，检查新增/删除的状态、迁移与追溯项；发布时把模型版本与实现版本绑定，至少在每次集成构建跑一次“实现状态机 vs 模型”的一致性回归（例如由模型生成状态表或测试序列）。如果模型不能生成实现，就至少用它生成测试用例，并在测试结果里记录模型版本；否则模型会迅速退化成“评审时好看、之后没人更新”的死文档。</p><pre><code>model_ci.sh（示意）:
  parse model -&gt; check reachable / deadlock / nondet
  diff  previous tag -&gt; 新增状态、删除迁移、未覆盖需求
  generate tests -&gt; run on target -&gt; report transition coverage
  fail CI if: deadlock &gt; 0 或 nondet &gt; 0 或 追溯缺口 &gt; 0</code></pre><h2 id="可运行-demo-穷举-9-个状态、17-条迁移" tabindex="-1">可运行 Demo：穷举 9 个状态、17 条迁移 <a class="header-anchor" href="#可运行-demo-穷举-9-个状态、17-条迁移" aria-label="Permalink to &quot;可运行 Demo：穷举 9 个状态、17 条迁移&quot;">​</a></h2><p>下面用一个 9 状态、17 迁移的电源/启动状态机复现同样的现场：初始 <code>OFF</code>，包含 <code>DEEP_SLEEP</code>、<code>CALIB</code> 等状态；另有 5 条测试序列。脚本做四件事：可达性、死锁、非确定性检测，以及把每条测试序列放到模型上执行、统计迁移覆盖。数据为构造算例，运行：<code>python statecheck.py</code>。</p><pre><code># statecheck.py -- executable state-machine check: reachability, deadlock, nondeterminism, test coverage
# Transitions: (id, state, event, guard, next_state). The model is a constructed teaching example.
T = [
    (&quot;T01&quot;, &quot;OFF&quot;, &quot;PWR_ON&quot;, &quot;vpwr_good&quot;, &quot;STANDBY&quot;),
    (&quot;T02&quot;, &quot;STANDBY&quot;, &quot;PWR_BTN&quot;, &quot;&quot;, &quot;BOOT&quot;),
    (&quot;T03&quot;, &quot;STANDBY&quot;, &quot;PWR_OFF&quot;, &quot;&quot;, &quot;OFF&quot;),
    (&quot;T04&quot;, &quot;BOOT&quot;, &quot;BOOT_OK&quot;, &quot;&quot;, &quot;RUN&quot;),
    (&quot;T05&quot;, &quot;BOOT&quot;, &quot;BOOT_FAIL&quot;, &quot;&quot;, &quot;RECOVERY&quot;),
    (&quot;T06&quot;, &quot;BOOT&quot;, &quot;BOOT_TIMEOUT&quot;, &quot;&quot;, &quot;RECOVERY&quot;),
    (&quot;T07&quot;, &quot;RUN&quot;, &quot;SLEEP_REQ&quot;, &quot;&quot;, &quot;SLEEP&quot;),
    (&quot;T08&quot;, &quot;RUN&quot;, &quot;FAULT&quot;, &quot;&quot;, &quot;FAULT&quot;),
    (&quot;T09&quot;, &quot;RUN&quot;, &quot;PWR_OFF&quot;, &quot;&quot;, &quot;STANDBY&quot;),
    (&quot;T10&quot;, &quot;SLEEP&quot;, &quot;WAKE_TIMER&quot;, &quot;&quot;, &quot;STANDBY&quot;),
    (&quot;T11&quot;, &quot;SLEEP&quot;, &quot;WAKE_BTN&quot;, &quot;&quot;, &quot;STANDBY&quot;),
    (&quot;T12&quot;, &quot;SLEEP&quot;, &quot;DEEP_SLEEP_REQ&quot;, &quot;&quot;, &quot;DEEP_SLEEP&quot;),
    (&quot;T13&quot;, &quot;FAULT&quot;, &quot;WDT_RESET&quot;, &quot;&quot;, &quot;BOOT&quot;),
    (&quot;T14&quot;, &quot;FAULT&quot;, &quot;WDT_RESET&quot;, &quot;&quot;, &quot;RECOVERY&quot;),
    (&quot;T15&quot;, &quot;RECOVERY&quot;, &quot;RECOVER_OK&quot;, &quot;&quot;, &quot;STANDBY&quot;),
    (&quot;T16&quot;, &quot;RECOVERY&quot;, &quot;RECOVER_FAIL&quot;, &quot;&quot;, &quot;FAULT&quot;),
    (&quot;T17&quot;, &quot;CALIB&quot;, &quot;CALIB_OK&quot;, &quot;&quot;, &quot;STANDBY&quot;),
]
INIT = &quot;OFF&quot;
STATES = sorted({s for _, s, _, _, _ in T} | {d for _, _, _, _, d in T})
# Five event sequences from the (as yet unwritten) test plan.
TESTS = [
    [&quot;PWR_ON&quot;, &quot;PWR_BTN&quot;, &quot;BOOT_OK&quot;],
    [&quot;PWR_ON&quot;, &quot;PWR_BTN&quot;, &quot;BOOT_FAIL&quot;, &quot;RECOVER_OK&quot;],
    [&quot;PWR_ON&quot;, &quot;PWR_BTN&quot;, &quot;BOOT_OK&quot;, &quot;SLEEP_REQ&quot;, &quot;WAKE_TIMER&quot;],
    [&quot;PWR_ON&quot;, &quot;PWR_BTN&quot;, &quot;BOOT_OK&quot;, &quot;FAULT&quot;, &quot;WDT_RESET&quot;, &quot;BOOT_OK&quot;],
    [&quot;PWR_ON&quot;, &quot;PWR_OFF&quot;],
]

out = {}
for tid, s, ev, g, d in T:
    out.setdefault(s, []).append((tid, ev, g, d))
seen, stack = {INIT}, [INIT]
while stack:
    s = stack.pop()
    for _, _, _, d in out.get(s, []):
        if d not in seen:
            seen.add(d)
            stack.append(d)

print(f&quot;states={len(STATES)} transitions={len(T)} initial={INIT}&quot;)
print(&quot;reachable:&quot;, len(seen), &quot;/&quot;, len(STATES), &quot;| unreachable:&quot;, &quot;, &quot;.join(s for s in STATES if s not in seen))
dead = [s for s in STATES if not out.get(s)]
print(&quot;deadlocks (reachable, no outgoing):&quot;, &quot;, &quot;.join(s for s in dead if s in seen))
groups = {}
for tid, s, ev, g, d in T:
    groups.setdefault((s, ev, g), []).append((tid, d))
nondet = [(k, v) for k, v in groups.items() if len(v) &gt; 1]
for (s, ev, g), v in nondet:
    print(f&quot;nondeterministic: {s}/{ev} -&gt; &quot; + &quot;, &quot;.join(f&quot;{tid}:{d}&quot; for tid, d in v))

covered, flaky = set(), set()
for seq in TESTS:
    state, ok = INIT, True
    for i, ev in enumerate(seq):
        hits = [(tid, g, d) for tid, e, g, d in out.get(state, []) if e == ev]
        if not hits:
            ok = False
            break
        if len(hits) &gt; 1:
            flaky.add(tuple(t[0] for t in hits))
        tid, g, d = hits[0]
        covered.add(tid)
        state = d
    print(f&quot;test {&#39;PASS&#39; if ok else &#39;BLOCKED&#39;}: {&#39;-&gt;&#39;.join(seq)} ends at {state if ok else &#39;?&#39;}&quot;)
uncovered = [t[0] for t in T if t[0] not in covered]
print(f&quot;transition coverage: {len(covered)}/{len(T)}; uncovered: {&#39;, &#39;.join(uncovered)}&quot;)
print(&quot;flaky tests hit nondeterministic choice:&quot;, &quot;, &quot;.join(sorted(&quot;/&quot;.join(x) for x in flaky)) or &quot;none&quot;)</code></pre><p>实际输出如下：</p><pre><code>states=9 transitions=17 initial=OFF
reachable: 8 / 9 | unreachable: CALIB
deadlocks (reachable, no outgoing): DEEP_SLEEP
nondeterministic: FAULT/WDT_RESET -&gt; T13:BOOT, T14:RECOVERY
test PASS: PWR_ON-&gt;PWR_BTN-&gt;BOOT_OK ends at RUN
test PASS: PWR_ON-&gt;PWR_BTN-&gt;BOOT_FAIL-&gt;RECOVER_OK ends at STANDBY
test PASS: PWR_ON-&gt;PWR_BTN-&gt;BOOT_OK-&gt;SLEEP_REQ-&gt;WAKE_TIMER ends at STANDBY
test PASS: PWR_ON-&gt;PWR_BTN-&gt;BOOT_OK-&gt;FAULT-&gt;WDT_RESET-&gt;BOOT_OK ends at RUN
test PASS: PWR_ON-&gt;PWR_OFF ends at OFF
transition coverage: 10/17; uncovered: T06, T09, T11, T12, T14, T16, T17
flaky tests hit nondeterministic choice: T13/T14</code></pre><p>对照现场：<code>reachable: 8 / 9 | unreachable: CALIB</code> 说明 <code>CALIB</code> 是旧版本遗留的状态，规格里写了却没有任何入口；<code>deadlocks: DEEP_SLEEP</code> 精确命中“深睡后醒不来”；<code>nondeterministic: FAULT/WDT_RESET -&gt; T13:BOOT, T14:RECOVERY</code> 暴露看门狗复位的歧义；5 条测试全部 PASS，但迁移覆盖只有 10/17，未覆盖的 T06、T09、T11、T12、T14、T16、T17 恰好包括 <code>T11</code>（SLEEP 的唤醒键）、<code>T12</code>（进入深睡）、<code>T14</code>（复位到 RECOVERY）与 <code>T16</code>（恢复失败），都是异常或低频分支；第 4 条测试还踩中了非确定选择，属于“能过但不稳定”的 flaky 用例。模型检查几秒完成，而这些缺陷在 EVT 才暴露，代价可能是改固件、改唤醒时序、重跑一轮验证。</p><p>可以改模型验证检查器：给 <code>DEEP_SLEEP</code> 加一条 <code>WAKE_BTN → STANDBY</code> 的迁移，死锁会消失；把 <code>FAULT</code> 的 <code>T14</code> 改成事件 <code>WDT_RESET_LONG</code>，非确定性会消失；删掉 <code>T17</code>，不可达计数仍只报 <code>CALIB</code>。这些改动说明检查结果由模型决定，而不是脚本写死。Demo 的边界也清楚：它只做图级检查与测试覆盖，不做时间/概率、数据值、并发交错或活锁检测；对真正的实时与安全关键行为，需要参数化模型、模型检验或形式化方法补充。</p><h2 id="失效反例-模型为什么会-看起来有、其实没用" tabindex="-1">失效反例：模型为什么会“看起来有、其实没用” <a class="header-anchor" href="#失效反例-模型为什么会-看起来有、其实没用" aria-label="Permalink to &quot;失效反例：模型为什么会“看起来有、其实没用”&quot;">​</a></h2><p><strong>第一种是“图有语义没有”</strong>：用绘图工具画状态图，但事件、守卫、动作只写在备注里，工具无法解析；评审能看懂，机器查不了。<strong>第二种是“只画 happy path”</strong>：17 条迁移里 11 条正常路径，异常与恢复路径缺失；模型越整洁，越说明异常没建模。<strong>第三种是模型与实现漂移</strong>：需求变了、代码改了，模型没改，半年后各说各话。<strong>第四种是保真度错位</strong>：为检查死锁做周期精确仿真，搭建贵、跑得慢，评审前来不及更新；或用纯框图回答“1,000 次中断会不会丢帧”。<strong>第五种是工具锁定</strong>：模型存在私有格式里，无法 diff、进 CI 或交给供应商。</p><p>对应的纠偏不复杂：语义层可机读；检查项固定为可达性、死锁、非确定性、覆盖与追溯；模型进版本库与 CI；每次需求/接口变更触发 diff；明确模型“不回答什么”；关键模型至少生成测试或用契约测试与实现对齐。</p><div class="table-wrap"><table class="data"><caption>表 2 · 模型保真度档位与适用问题（条件：人周与成本为量级参考，取决于团队经验、工具链与既有资产；不要用高保真模型回答本可由简单检查回答的问题）</caption><thead><tr><th>档位</th><th>能回答</th><th>不能回答</th><th>投入</th><th>适用信号</th></tr></thead><tbody><tr><td>文档 + 框图</td><td>结构与职责</td><td>可达性、死锁、时序、预算</td><td>低</td><td>低风险、变更少</td></tr><tr><td>可执行状态机</td><td>模式、死锁、非确定、覆盖</td><td>周期时延、精度、并发竞争</td><td>1–2 人周起步</td><td>多模式、异常多、固件主导</td></tr><tr><td>参数/时序模型</td><td>预算、最坏响应、排队</td><td>完整功能语义、全异常组合</td><td>3–5 人周</td><td>实时/功耗/带宽受约束</td></tr><tr><td>形式化/模型检验</td><td>活性、安全性、全路径反例</td><td>物理误差、未建模环境</td><td>4–8 人周+</td><td>安全关键、强并发</td></tr><tr><td>数字孪生</td><td>在役状态、退化预测</td><td>设计期正确性</td><td>持续数据与平台投入</td><td>有传感与运维闭环</td></tr></tbody></table></div><h2 id="决策与放行-什么时候值得做可执行模型" tabindex="-1">决策与放行：什么时候值得做可执行模型 <a class="header-anchor" href="#决策与放行-什么时候值得做可执行模型" aria-label="Permalink to &quot;决策与放行：什么时候值得做可执行模型&quot;">​</a></h2><p>判断标准可以很具体：状态数、事件数、异常/恢复路径比例、跨团队接口数、变更频率、失效后果。若控制器有 8 个以上模式、异常路径占比超过三成、固件与硬件团队各改各的，或失效会导致安全/停机/召回，可执行状态机几乎总是划算；只有“开/关”两态、需求半年不变的模块，做完整 MBSE 只会增加维护成本。评审时问三句：模型回答了什么原本回答不了的问题？谁负责更新？变更时如何保证与实现同步？</p><p>模型进入阶段门应有证据：PDR 前给出需求/结构/行为模型最小闭环与检查报告；CDR 前给出关键状态机、参数预算与追溯矩阵；TRR 前用模型生成或对齐测试，报告迁移/状态覆盖与实现一致性；PRR 前确认模型版本随产线固件冻结。留下的不是截图，而是可解析模型、检查日志与差异记录。</p><div class="callout tip"><div class="callout-title">评审前用模型问三个问题</div><p>第一，所有可达状态是否都有出路，所有异常是否都有恢复或安全停机路径？第二，同一状态同一事件有没有两种解释，实现靠什么规则选？第三，哪条需求、哪条迁移、哪条测试是同一个 ID 串起来的？如果三个问题都只能靠口头回答，那份 180 页规格就还在“文档阶段”。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>确认模型要回答的问题清单：可达性、死锁、非确定性、预算闭合、追溯哪几项是本次评审必须的。</li><li>确认存在机器可读的语义层（状态/事件/守卫/目标、约束、端口与接口），而不是只有图形或备注。</li><li>把状态可达性、无出路状态、同事件同守卫多目标、未覆盖迁移与需求追溯缺口列为固定检查项。</li><li>把模型纳入版本库与 CI：变更触发 diff 与检查；发布记录模型版本与实现版本的绑定。</li><li>明确模型保真度与“不回答什么”；不要把周期精确仿真用于本可由状态机检查回答的问题。</li><li>至少用模型生成测试序列，或保留“实现状态机 vs 模型”的一致性回归；模型版本进入测试报告。</li><li>复核异常与恢复路径是否被建模：断电、复位、超时、看门狗、升级失败、传感器失效。</li><li>检查视图层是否由语义层生成，避免图、表、代码三处各改一套；需求、模型与测试用同一组 ID 追溯。</li><li>在阶段门评审中检查模型覆盖、开放缺陷与更新责任人；变更后确认再评审触发条件已执行。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜ISO/IEC/IEEE 15288:2023</strong> <em>Systems and software engineering — System life cycle processes</em>：生命周期过程框架；具体条款以标准原文为准。</li><li><strong>A｜OMG <em>SysML v2.0 Language Specification</em>（2025-09 发布，KerML 1.0 为语义基础；2025-07 获 OMG 最终采纳）</strong>：SysML v2 的文本化语法、语义与标准库；本文的视图分类为工程化归纳，元素名以规范与工具为准。</li><li><strong>B｜INCOSE <em>Systems Engineering Handbook</em>（第 5 版，2023）</strong>：MBSE、需求/架构/验证与模型治理的实践。</li><li><strong>B｜NASA-HDBK-1009A（2025-03-12）<em>NASA Systems Modeling Handbook for Systems Engineering</em></strong>：将 SysML 系统建模接入 NASA SE 过程的指南；本文只借用方法框架。</li><li><strong>B｜Friedenthal, S., Moore, A. &amp; Steiner, R., <em>A Practical Guide to SysML</em>（第 3 版，2014，Morgan Kaufmann）</strong>：SysML 四类视图与建模实践教材；表 1 的视图划分与之相承。</li><li><strong>B｜SEBoK（<em>Guide to the Systems Engineering Body of Knowledge</em>）MBSE 相关条目</strong>：MBSE 定义、成熟度与模型生命周期管理的综述；以官网最新为准。</li><li><strong>D｜本文构造的 180 页规格、9 状态/17 迁移模型、5 条测试序列、EVT 返工估算与表 2 投入量级</strong>：均为教学算例，不对应任何真实产品或项目；Demo 的检查结果由所附代码与输入模型决定，不代表真实产品的状态机。</li></ul><p><strong>边界</strong>：截至 2026-12，SysML v2 与工具生态仍在快速演进；本文以语言规范与通用方法为主，不评价任何具体建模工具。Demo 只做图级可达性、死锁、非确定性与迁移覆盖，不检查时序、概率、数据值、并发交错与活锁，也不替代形式化验证、仿真或安全分析；真实状态机应叠加参数、时间与故障模型。MBSE 的投入产出高度依赖团队、工具链与项目规模，表 2 的人周与档位只是量级参考，实际应以试点数据校准。模型不能证明需求本身正确——它只能让需求中的矛盾与遗漏更早、更便宜地暴露。</p>`,37)])])}const E=o(u,[["render",s]]);export{T as __pageData,E as default};
