import{_ as o,o as e,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"CI 台架与硬件在环：把仪器测量接进持续集成","description":"从快车道、慢车道与硬件在环车道的分工讲起，拆解自托管 runner、台架锁、校准门禁、保护带判定与重跑隔离；用可运行 Demo 复算 CI 门禁状态，并给出不稳定测试、安全权限与证据留存的做法。","frontmatter":{"title":"CI 台架与硬件在环：把仪器测量接进持续集成","description":"从快车道、慢车道与硬件在环车道的分工讲起，拆解自托管 runner、台架锁、校准门禁、保护带判定与重跑隔离；用可运行 Demo 复算 CI 门禁状态，并给出不稳定测试、安全权限与证据留存的做法。","outline":[2,3]},"headers":[],"relativePath":"device/08-automation-selection/13-ci-bench-hardware-in-loop.md","filePath":"device/08-automation-selection/13-ci-bench-hardware-in-loop.md","lastUpdated":1798321525000}'),u={name:"device/08-automation-selection/13-ci-bench-hardware-in-loop.md"};function a(i,t,s,d,q,l){return e(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">设备 · 08 自动化、选型与排障 · CI 台架与硬件在环</div><h1>CI 台架与硬件在环：把仪器测量接进持续集成</h1><p class="doc-lead"> 软件测试在每次提交后几十秒内跑完，硬件台架却往往“晚上有人值守才跑一次”；好不容易接上 CI，又遇到校准过期、同一台仪器被两个 job 抢、失败后重跑变绿、报告却说不清那一次到底测了什么。把仪器测量接进持续集成，难点不在写一条 pipeline，而在于分清哪些事该在快车道做、哪些必须上真实硬件，并把校准、锁、保护带、重跑与证据做成可审计的门禁。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-AUTO-13</span><span class="chip">维度：08 · 自动化、选型与排障</span><span class="chip tone-brand">对象：CI 台架 / HIL / 门禁 / 校准 / 重跑隔离</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住：CI 通过只代表“这次测量与规则满足”，不代表产品可靠或合规</div><p>把测量放进 CI，是把“重复性、可追溯、失败即停”带进硬件回归；但 CI 不能替代校准溯源、测量不确定度评估、型式认证与安全验收。硬件在环（HIL）的价值在于尽早发现驱动、夹具、时序与固件问题，而不是把一次台架测量包装成“绿色勾”。门禁必须区分<strong>模拟通道</strong>与<strong>真实台架通道</strong>，并把校准有效期、保护带、重跑与评审状态写进结果。</p></div><p><strong>现场场景（构造案例）。</strong> 一条 5 V/2 A 电源板台架接入 CI：PR 先跑模拟，夜间跑真实台架。某周起夜间在 22:00 附近频繁“偶发失败”，重跑又通过，团队加了“失败重试 3 次”后全绿。两周后客户比对发现输出电压偏高。追溯发现：校准两周前已过期但 CI 未检查；重跑覆盖了首次 HOLD；一次重试发生在湿度偏高、夹具接触不良的时段。门禁必须把校准、保护带、重跑历史与评审一起纳入。 </p><p> 自动测试系统的顺序与保护见 <a href="/device/08-automation-selection/06-test-automation-demo.html">自动测试系统 Demo</a>，台架不确定度与期间核查见 <a href="/device/08-automation-selection/10-test-station-calibration.html">自动测试台架校准与期间核查</a>，驱动与模拟器见 <a href="/device/08-automation-selection/12-driver-layer-simulator-regression.html">仪器驱动层与模拟器</a>。本页讨论如何把台架变成可审计的 CI 门禁。 </p><h2 id="一、快车道、慢车道与硬件车道-什么该进-ci" tabindex="-1">一、快车道、慢车道与硬件车道：什么该进 CI <a class="header-anchor" href="#一、快车道、慢车道与硬件车道-什么该进-ci" aria-label="Permalink to &quot;一、快车道、慢车道与硬件车道：什么该进 CI&quot;">​</a></h2><p> 持续集成不是把所有测试都塞进每次提交。合理的分工是三条车道：<strong>快车道</strong>（每次 PR，纯软件模拟、单元测试、驱动契约、协议解析，秒到分钟级）验证“代码逻辑没坏”；<strong>慢车道</strong>（每晚或合并后，较长模拟、边界场景、跨版本回归）验证“非功能与长时逻辑”；<strong>硬件车道</strong>（HIL，真实台架与 DUT，按标签/时间/发布触发）验证“物理测量、驱动真机行为、夹具与保护”。三条车道失败的处置不同：快车道阻断合并；硬件车道可阻断发布，也可先进入评审队列；慢车道可按风险分级。 </p><p> 硬件车道的时间成本高：一台仪器同一时刻只能给一个 job 用，台架还要预热、稳定、清洁、复位；如果每次 PR 都跑 20 分钟真实扫描，仪器会被排队淹没，团队也会开始“绕过”。可行做法是把硬件车道分成两类：一类是<strong>冒烟/验收</strong>（少量关键点，例如 10 分钟内完成，用于 PR 加标签触发或合并后运行）；另一类是<strong>夜间全量</strong>（完整扫描、温升、老化、EMC 预扫）；发布前再跑一次带完整证据的 release 台架。这样既保留早期反馈，也不让仪器成为瓶颈。 </p><div class="table-wrap"><table class="data"><caption>表 1 · CI 三条车道的分工（时长、触发与证明范围按团队规模与风险调整）</caption><thead><tr><th>车道</th><th>跑什么</th><th>触发</th><th>典型时长</th><th>能证明</th><th>不能证明</th></tr></thead><tbody><tr><td>快车道（模拟）</td><td>单元、驱动契约、解析、模拟器故障注入</td><td>每次 PR / push</td><td>秒到分钟</td><td>代码逻辑、协议与异常路径</td><td>真仪器增益、噪声、夹具与安全</td></tr><tr><td>慢车道（模拟/回放）</td><td>长序列、回放、统计回归、边界扫描</td><td>合并后 / 夜间</td><td>十分钟到小时</td><td>长时间逻辑、回归趋势</td><td>硬件物理效应与校准状态</td></tr><tr><td>硬件车道（HIL）</td><td>真实台架：驱动、DUT、夹具、保护与实测</td><td>标签 / 夜间 / 发布前</td><td>分钟到小时</td><td>实际测量、保护动作、真机兼容性</td><td>产品认证、现场可靠性与全部批次</td></tr></tbody></table></div><h2 id="二、台架接入-ci-的架构-runner、锁与隔离" tabindex="-1">二、台架接入 CI 的架构：runner、锁与隔离 <a class="header-anchor" href="#二、台架接入-ci-的架构-runner、锁与隔离" aria-label="Permalink to &quot;二、台架接入 CI 的架构：runner、锁与隔离&quot;">​</a></h2><p> 硬件车道通常用<strong>自托管 runner</strong>（self-hosted runner）运行在实验室网段，固定绑定某台台架。它与云端托管 runner 最大不同是：runner 能物理地控制电源、负载与仪器，因此必须隔离——不要让它直接暴露在公网，不要接受来自 fork 的未知代码，限制它能访问的仪器与网络，只允许受保护分支/标签触发；凭证与 token 用最小权限并定期轮换。runner 宿主机要固定 IP、关闭休眠、记录环境温度与 UPS 状态，避免“跑着跑着主机休眠”造成的假失败。 </p><p> “同一台仪器只能有一个所有者”在 CI 里变成<strong>台架锁</strong>：一个 job 开始前申请锁与预约，锁定期间独占仪器、继电器、DUT 与电源；超时或 runner 掉线要能自动释放并执行安全关断。只靠“队列看起来是串行的”不够：手工重跑、其他项目、临时调试都可能并发。建议用外部锁服务/数据库记录 lock owner、job id、开始时间与心跳，并在 runner 崩溃后由看门狗释放。每次运行要记录 DUT 序列号与固件、夹具编号、线缆/探头、仪器序列号与校准到期日、环境温湿度；结束时无论成功失败都复位到安全状态（输出 OFF、负载断开、 discharged）。 </p><pre><code>【硬件在环 CI 流水线骨架（示意，语法按 GitHub Actions / GitLab CI 调整）】
fast:      PR 触发 → 模拟器 + 驱动契约 + 静态检查（无硬件）
hardware:  label &quot;bench&quot; / nightly / release → 申请台架锁 → 校验校准有效期 →
           配置保护 → 烧录/上电 → 执行序列 → 采集 → 判定 → 安全关断 → 释放锁
artifacts: 原始数据、配置快照、校准证书编号、IDN、固件、控制图与门禁结论
rules:     校准过期 → BLOCKED；越保护带 → HOLD；重跑不抹去历史；失败进评审</code></pre><p> 环境一致性也属于 CI 设计：台架预热、线缆与夹具位置、DUT 安装扭矩、温湿度、仪器量程/NPLC/滤波、脚本版本与仪器固件都要固定或记录。建议把“台架配方”（bench recipe）存成受控文件：它列出仪器序列号、驱动版本、校准到期、关键设置与允许的容差；与代码一起版本化。runner 在开始前比对配方与现场 id，任何关键项变化就阻断并要求重新确认。这与台架校准的“配置受控”一脉相承。 </p><h2 id="三、门禁规则-校准、保护带、重跑与评审" tabindex="-1">三、门禁规则：校准、保护带、重跑与评审 <a class="header-anchor" href="#三、门禁规则-校准、保护带、重跑与评审" aria-label="Permalink to &quot;三、门禁规则：校准、保护带、重跑与评审&quot;">​</a></h2><p> CI 门禁至少要回答四个问题：<strong>测量是否在有效溯源内</strong>（校准未过期、期间核查受控、标准器适用）；<strong>结果是否满足判据</strong>（规格、保护带与测量不确定度）；<strong>这次结果是否可信</strong>（环境、夹具、重复性、时间与锁）；<strong>失败后发生了什么</strong>（重跑、评审、隔离与放行）。本页 Demo 用四个运行实例演示这些规则：规格 4.95–5.05 V、测量不确定度 U=4 mV 时，保护带把“规格内但靠近边界”的读数判为 HOLD，而不是直接 PASS；校准到期日的运行直接 BLOCKED；出现 FAIL 且有评审标记时进入 FAIL/ESCALATE；一次 HOLD 后重跑 PASS 的 run 只能记 CONDITIONAL_PASS，并保留首次记录。 </p><p> 保护带规则必须在测试计划中事先约定，并与客户/质量体系一致：常用“以 U 作 guard band”，接受区间为 [LSL+U, USL−U]，落在 [LSL, LSL+U) 或 (USL−U, USL] 的读数判为 HOLD（复测/评审），超出规格判 FAIL。也可以按 ILAC-G8 的简单接受或共担风险规则，但不能这次用 U、下次用仪器允差。判定所用的 U 应覆盖台架路径（仪器、线缆、负载、夹具、重复性等），而不是只抄仪器手册；保护带过宽会吞掉合格品，过窄会放过临界品，权衡要写清。对安全/法规相关的判定，必须按产品标准与认证要求，而不是只按 CI 的自定义规则。 </p><div class="table-wrap"><table class="data"><caption>表 2 · CI 门禁状态、触发条件与动作（本页 Demo 的示例规则；实际须与质量体系约定）</caption><thead><tr><th>门禁状态</th><th>触发条件（示例）</th><th>含义</th><th>动作</th></tr></thead><tbody><tr><td>PASS</td><td>校准有效；全部项目在保护带内</td><td>本次测量满足判据</td><td>允许继续/发布（按流程）</td></tr><tr><td>CONDITIONAL_PASS</td><td>重跑 PASS，但首次为 HOLD</td><td>重跑不能抹去历史；需评审</td><td>保留两次记录，人工评审后放行</td></tr><tr><td>HOLD</td><td>读数在规格内但落在保护带</td><td>测量不确定度与规格重叠</td><td>复测/加测/评审；不得直接判合格</td></tr><tr><td>FAIL</td><td>任一项目超出规格</td><td>DUT 或测量链异常</td><td>阻断；分析是 DUT、夹具还是台架问题</td></tr><tr><td>FAIL/ESCALATE</td><td>FAIL 且存在评审标记或客户特批流程</td><td>不得静默豁免</td><td>升级给评审者；记录原因与决策</td></tr><tr><td>BLOCKED</td><td>校准过期、配方不匹配、锁/环境异常</td><td>测量不满足溯源或条件</td><td>不发布测量结论；修好台架/校准后重跑</td></tr></tbody></table></div><h2 id="四、可运行-demo-ci-门禁判定" tabindex="-1">四、可运行 Demo：CI 门禁判定 <a class="header-anchor" href="#四、可运行-demo-ci-门禁判定" aria-label="Permalink to &quot;四、可运行 Demo：CI 门禁判定&quot;">​</a></h2><p> 下面的 Python 脚本（标准库）复算表 2 的规则：对 4 个 run（5 次尝试）做逐项判定、保护带 HOLD、校准过期 BLOCKED、FAIL/ESCALATE 与重跑后的 CONDITIONAL_PASS，并给出每次尝试的 sha256 证据摘要。数据为<strong>构造示例</strong>，规格、U、校准日期与读数均为演示，不对应任何产品；实际请替换为你的规格、不确定度预算、校准证书与 CI 记录。 </p><pre><code># demo_ci_gate.py — 硬件在环 CI 门禁：校准、保护带、重跑与评审（构造数据，标准库）
import hashlib
import json

RUN_DATE = &quot;2026-12-27&quot;
LIMITS = {&quot;vout&quot;: (4.95, 5.05), &quot;ripple&quot;: (0.0, 0.050)}  # V, Vpp
U = {&quot;vout&quot;: 0.004, &quot;ripple&quot;: 0.002}                     # 扩展不确定度 k=2（示例）

def item_status(name, value):
    lo, hi = LIMITS[name]
    u = U[name]
    if value &lt; lo or value &gt; hi:
        return &quot;FAIL&quot;
    if value &lt; lo + u or value &gt; hi - u:
        return &quot;HOLD&quot;  # 落在保护带内，不能自动放行
    return &quot;PASS&quot;

RUNS = [
    {&quot;id&quot;: &quot;R-1041&quot;, &quot;attempt&quot;: 1, &quot;commit&quot;: &quot;a1b2c3d&quot;, &quot;cal_due&quot;: &quot;2026-12-31&quot;, &quot;review&quot;: False,
     &quot;items&quot;: {&quot;vout&quot;: 5.012, &quot;ripple&quot;: 0.049}},
    {&quot;id&quot;: &quot;R-1041&quot;, &quot;attempt&quot;: 2, &quot;commit&quot;: &quot;a1b2c3d&quot;, &quot;cal_due&quot;: &quot;2026-12-31&quot;, &quot;review&quot;: False,
     &quot;items&quot;: {&quot;vout&quot;: 5.011, &quot;ripple&quot;: 0.031}},
    {&quot;id&quot;: &quot;R-1042&quot;, &quot;attempt&quot;: 1, &quot;commit&quot;: &quot;b7e9f01&quot;, &quot;cal_due&quot;: &quot;2026-12-20&quot;, &quot;review&quot;: False,
     &quot;items&quot;: {&quot;vout&quot;: 5.012, &quot;ripple&quot;: 0.025}},
    {&quot;id&quot;: &quot;R-1043&quot;, &quot;attempt&quot;: 1, &quot;commit&quot;: &quot;c3d4e5f&quot;, &quot;cal_due&quot;: &quot;2027-01-31&quot;, &quot;review&quot;: True,
     &quot;items&quot;: {&quot;vout&quot;: 5.061, &quot;ripple&quot;: 0.028}},
    {&quot;id&quot;: &quot;R-1044&quot;, &quot;attempt&quot;: 1, &quot;commit&quot;: &quot;d5e6f7a&quot;, &quot;cal_due&quot;: &quot;2027-01-31&quot;, &quot;review&quot;: False,
     &quot;items&quot;: {&quot;vout&quot;: 5.004, &quot;ripple&quot;: 0.022}},
]

def attempt_status(run):
    if run[&quot;cal_due&quot;] &lt; RUN_DATE:
        return &quot;BLOCKED&quot;, [&quot;calibration expired on &quot; + run[&quot;cal_due&quot;]]
    st = {k: item_status(k, v) for k, v in run[&quot;items&quot;].items()}
    reasons = [f&quot;{k}={run[&#39;items&#39;][k]} {s}&quot; for k, s in st.items() if s != &quot;PASS&quot;]
    if &quot;FAIL&quot; in st.values():
        return &quot;FAIL&quot;, reasons
    if &quot;HOLD&quot; in st.values():
        return &quot;HOLD&quot;, reasons
    return &quot;PASS&quot;, reasons

def gate_run(attempts):
    states = [(r, attempt_status(r)) for r in attempts]
    if any(s == &quot;BLOCKED&quot; for _, (s, _) in states):
        return &quot;BLOCKED&quot;, &quot;calibration gate; do not release&quot;
    if any(s == &quot;FAIL&quot; for _, (s, _) in states):
        if any(r[&quot;review&quot;] for r in attempts):
            return &quot;FAIL/ESCALATE&quot;, &quot;review flag set; no silent waiver&quot;
        return &quot;FAIL&quot;, &quot;release blocked&quot;
    if len(attempts) &gt; 1 and any(s == &quot;HOLD&quot; for _, (s, _) in states):
        return &quot;CONDITIONAL_PASS&quot;, &quot;retest passed but prior HOLD retained; review&quot;
    return &quot;PASS&quot;, &quot;release allowed&quot;

def digest(run):
    payload = {&quot;commit&quot;: run[&quot;commit&quot;], &quot;cal_due&quot;: run[&quot;cal_due&quot;], &quot;items&quot;: run[&quot;items&quot;]}
    return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()[:12]

print(&quot;== 1. guard bands ==&quot;)
for name, (lo, hi) in LIMITS.items():
    print(f&quot;  {name}: spec [{lo}, {hi}], guard +/-{U[name]}, hold zone edges [{lo + U[name]}, {hi - U[name]}]&quot;)

print(&quot;== 2. per-attempt evaluation ==&quot;)
by_run = {}
for r in RUNS:
    by_run.setdefault(r[&quot;id&quot;], []).append(r)
    state, reasons = attempt_status(r)
    print(f&quot;  {r[&#39;id&#39;]}#{r[&#39;attempt&#39;]} {state}: &quot; + (&quot;; &quot;.join(reasons) if reasons else &quot;all items inside guard band&quot;))

print(&quot;== 3. run-level gate ==&quot;)
for rid, attempts in by_run.items():
    gate, note = gate_run(attempts)
    print(f&quot;  {rid}: {gate} -&gt; {note}&quot;)

print(&quot;== 4. artifact digests (sha256[:12]) ==&quot;)
for r in RUNS:
    print(f&quot;  {r[&#39;id&#39;]}#{r[&#39;attempt&#39;]}: {digest(r)}&quot;)

gates = [gate_run(a)[0] for a in by_run.values()]
print(&quot;== 5. summary ==&quot;)
print(f&quot;  runs={len(by_run)} attempts={len(RUNS)} retries={len(RUNS) - len(by_run)}&quot;)
print(&quot;  gates: &quot; + &quot;, &quot;.join(f&quot;{g}={gates.count(g)}&quot; for g in sorted(set(gates))))</code></pre><p> 运行命令：<code>python demo_ci_gate.py</code>。本机 Python 3.12 的实际输出如下。 </p><pre><code>== 1. guard bands ==
  vout: spec [4.95, 5.05], guard +/-0.004, hold zone edges [4.954, 5.046]
  ripple: spec [0.0, 0.05], guard +/-0.002, hold zone edges [0.002, 0.048]
== 2. per-attempt evaluation ==
  R-1041#1 HOLD: ripple=0.049 HOLD
  R-1041#2 PASS: all items inside guard band
  R-1042#1 BLOCKED: calibration expired on 2026-12-20
  R-1043#1 FAIL: vout=5.061 FAIL
  R-1044#1 PASS: all items inside guard band
== 3. run-level gate ==
  R-1041: CONDITIONAL_PASS -&gt; retest passed but prior HOLD retained; review
  R-1042: BLOCKED -&gt; calibration gate; do not release
  R-1043: FAIL/ESCALATE -&gt; review flag set; no silent waiver
  R-1044: PASS -&gt; release allowed
== 4. artifact digests (sha256[:12]) ==
  R-1041#1: dc53fba110ad
  R-1041#2: 9a42e25cd5bf
  R-1042#1: 78e0c98440aa
  R-1043#1: ebcf264b5afe
  R-1044#1: 1539cc7c0e57
== 5. summary ==
  runs=4 attempts=5 retries=1
  gates: BLOCKED=1, CONDITIONAL_PASS=1, FAIL/ESCALATE=1, PASS=1</code></pre><p><strong>怎么读。</strong> ① 保护带：vout 的 HOLD 区是 4.954–5.046 V，ripple 是 0.002–0.048 V；R-1041 首次 ripple=0.049 落在 HOLD 区，说明“在规格内”不等于“可直接放行”。② R-1041 第二次重跑 PASS，但 run 级只能给 CONDITIONAL_PASS，且首次 HOLD 记录保留；重跑是补充证据，不是洗掉失败的橡皮擦。③ R-1042 的读数看似都合格，但校准在 2026-12-20 已过期，直接 BLOCKED——先有有效溯源，再谈数值。④ R-1043 的 vout=5.061 V 超出 5.05 V 规格，且带 review 标记，进入 FAIL/ESCALATE，不能静默豁免。⑤ 每次尝试都有独立摘要（如 R-1041#1=dc53fba110ad），把 commit、校准到期与读数绑在一起；注意两次尝试摘要不同，证据链能区分“测了两次”。⑥ 汇总：4 个 run、5 次尝试、1 次重试；结果分布 BLOCKED/CONDITIONAL_PASS/FAIL-ESCALATE/PASS 各 1。 </p><p><strong>如何验证脚本。</strong> 把 ripple 的 U 从 0.002 改为 0.005，HOLD 区扩大为 0.005–0.045，R-1041 首次会被判 HOLD、第二次 0.031 则落入 PASS；把 RUN_DATE 改为 2026-12-15，R-1042 不再 BLOCKED；把 R-1043 的 review 改为 False，输出变为 FAIL；把 R-1044 的 vout 改为 5.046，正好在保护带边界，应按规则判 HOLD（边界是否包含要事先约定）。这些改动提示：门禁不是“写死一组阈值”，而是把规则、边界与证据写清楚。 </p><h2 id="五、不稳定测试与证据-重跑不是洗白" tabindex="-1">五、不稳定测试与证据：重跑不是洗白 <a class="header-anchor" href="#五、不稳定测试与证据-重跑不是洗白" aria-label="Permalink to &quot;五、不稳定测试与证据：重跑不是洗白&quot;">​</a></h2><p> “重跑一次就过”是 CI 中最危险的状态之一。重跑是合理的诊断手段，但必须区分原因：<strong>DUT 真不稳定</strong>（接触、温漂、固件竞态）、<strong>夹具/线缆问题</strong>（继电器氧化、探针脏污）、<strong>台架环境</strong>（温湿度、地线、供电）、<strong>测试代码</strong>（超时太短、未清缓冲、共享状态）以及<strong>测量系统本身</strong>（干扰、量程切换、校准确认）。对应处置不同：DUT 问题要修设计；夹具问题要清洁或更换；环境问题要记录并排除；代码问题要修脚本；不确定度不足要改进测量系统。若只加“重试 3 次”，失败率会降低，但风险被隐藏了。 </p><p> 建议把结果分为：首次结果（first-attempt result）、重跑结果（retest）、隔离状态（quarantined）与评审决定（review）。首次 FAIL/HOLD 必须保留在报告与控制图中；重跑 PASS 只能改变“是否再升级处理”，不能删除首次记录。对连续失败的测试，进入 quarantine 并指派负责人、限期修复；quarantine 中的测试不能作为放行依据。失败归因要留日志、波形与夹具/环境快照；如果 CI 页面只显示最后一次颜色，没人能复盘。 </p><p> 证据链要与 commit 绑定：运行 manifest 至少包含 run id、commit/tag、DUT 序列号与固件、夹具/线缆编号、台架配方版本、仪器序列号与校准到期日、环境温湿度、原始数据校验和、脚本/驱动版本、判定规则与 U、首次与重跑结果、评审人与时间。产物应可下载并保留一定期限；敏感数据可脱敏，但校验和与判定必须可核验。若需要更强的不可抵赖性，可用 CI 产物签名与审计日志，但不要把普通哈希称为电子签名。 </p><h2 id="六、安全与权限-ci-runner-在实验室里的风险" tabindex="-1">六、安全与权限：CI runner 在实验室里的风险 <a class="header-anchor" href="#六、安全与权限-ci-runner-在实验室里的风险" aria-label="Permalink to &quot;六、安全与权限：CI runner 在实验室里的风险&quot;">​</a></h2><p> runner 一旦能控制仪器与电源，它就不再是普通构建代理，而是“能改变物理世界的自动执行器”。安全设计至少包括：硬件车道只接受来自受保护分支、受信任标签或受控触发源的 job，禁止 fork PR 直接访问；仪器与电源放在独立网段，runner 不直接暴露公网；凭证按 job 临时签发、最小权限；每个台架并发度为 1；超时、取消或 runner 掉线时强制安全关断；高压、大电流、电池、高温与运动设备必须有独立硬件联锁、急停和现场人员，CI 只能作为辅助，不能成为唯一保护。不要用 CI 去“远程重启”不明状态的设备；对校准源、耐压与 EMC 设备，先确认资质与安全边界。 </p><p> 物理与信息安全还要一起考虑：runner 主机要打补丁、禁用无关服务、限制外连、记录登录与操作；测试数据可能含客户产品信息，上传到外部制品库前要审计；第三方 Action/插件要锁定版本与来源，避免供应链攻击。CI 运行失败后的现场也要善后：关闭输出、断开负载、复位 DUT、记录异常、通知台架负责人；不要留下“CI 红了但电源还开着”的状态。若 CI 能远程给 DUT 上电，必须有硬件限流、保险丝、急停与本地人员监督。 </p><h2 id="七、上线检查清单" tabindex="-1">七、上线检查清单 <a class="header-anchor" href="#七、上线检查清单" aria-label="Permalink to &quot;七、上线检查清单&quot;">​</a></h2><ol class="steps"><li><b>划分三条车道：</b>模拟快车道、回放/长时慢车道、真实台架 HIL；明确每条车道的触发、时长、阻断范围与负责团队。</li><li><b>隔离 runner：</b>自托管 runner 放实验室网段，禁止 fork/未知来源访问，限定可访问仪器与网络，固定 IP、禁休眠、记录环境与 UPS。</li><li><b>做台架锁与配方：</b>一台台架同一时刻一个 job；锁记录 owner/心跳，超时自动释放；受控配方记录仪器序列号、驱动、校准到期、关键设置与容差。</li><li><b>校准门禁：</b>运行前检查校准有效期、期间核查与标准器适用性；过期/不匹配直接 BLOCKED；记录证书编号与修正值。</li><li><b>保护带与判定：</b>定义规格、U、HOLD 区与边界包含规则；与客户/质量体系一致；安全/法规判定按产品标准另行确认。</li><li><b>重跑与隔离：</b>保留首次结果与所有尝试；重跑 PASS 不抹去 HOLD/FAIL；连续失败进 quarantine 并限期归因，不用于放行。</li><li><b>证据链：</b>manifest 绑定 commit、DUT、夹具、仪器、环境、校准、规则、U、原始数据与摘要；产物可下载、可复核、期限明确。</li><li><b>安全与善后：</b>硬件急停/联锁不可被 CI 绕过；取消、超时、掉线强制安全关断；失败后复位现场、通知负责人；禁止无人值守高风险设备。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 四级标注：A（标准/规范原文、原厂数据手册）、B（平台官方文档）、C（教材/手册）、D（工程经验）。截至 2026-12，GitHub Actions、GitLab CI、Jenkins 的自托管 runner 行为与权限模型可能更新；ISO/IEC 17025、ILAC-G8 与 GUM 的版本须按质量体系确认。本页 Demo 由本机 Python 3.12 实际运行得到，规格、U、读数、日期与 run 均为构造示例，不是实测结论；场景与反例为构造案例。 </p><ul><li><strong>（A 级）ISO/IEC 17025:2017</strong>：测试/校准实验室能力、溯源性、结果报告与质量记录；<strong>JCGM 100:2008（GUM）</strong>与 <strong>ILAC-G8:09/2019</strong>：测量不确定度评定、判定规则与保护带。</li><li><strong>（B 级）GitHub Docs，About self-hosted runners / GitHub Actions security hardening；GitLab Docs，The GitLab Runner executor 与 CI/CD 安全；Jenkins 官方文档</strong>：自托管 runner 的信任边界、标签路由、受保护环境、密钥与制品配置；以现行文档为准。</li><li><strong>（B 级）pytest 等测试框架文档</strong>：fixture、重试/隔离、标记与报告；<strong>标准机构与应用手册</strong>（如 NIST、ILAC 关于不确定度与符合性判定的指南）：判定规则与报告口径。</li><li><strong>（C 级）持续集成与测试工程教材/手册</strong>：测试金字塔、flake 管理、构建可重复性、制品与证据链；<strong>硬件在环与自动化测试台架</strong>相关工程资料。</li><li><strong>（D 级）工程经验</strong>：校准过期仍放行、重跑覆盖首次 HOLD、夹具接触不良、runner 并发抢仪器、CI 远程上电等案例来自自动测试台架与 CI 实践，需按具体产品、台架与质量体系验证。</li></ul><p> 边界声明：本页的门禁状态与规则是示例，不构成任何产品的合格判定、认证结论或安全许可。CI 台架能提高重复性与可追溯性，但不能替代校准溯源、测量不确定度评估、型式试验、认证与安全验收；涉及高压、大电流、电池、高温、运动或辐射设备时，必须由具备资质的人员按实验室安全规程操作，并保证独立硬件联锁与急停。模拟通道与真实台架通道的结论不得互相替代。</p>`,37)])])}const h=o(u,[["render",a]]);export{c as __pageData,h as default};
