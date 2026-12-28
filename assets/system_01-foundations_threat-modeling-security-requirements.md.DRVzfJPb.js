import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"威胁建模与安全需求：从资产清单到可验证的安全条款","description":"把“支持 AES-256、安全启动、TLS”改写成可被攻击测试验证的安全条款：用资产与信任边界做 STRIDE/攻击树分析，以攻击图枚举与控制组合优化做算例，并给出安全需求字段、验证方法与残余风险边界。","frontmatter":{"title":"威胁建模与安全需求：从资产清单到可验证的安全条款","description":"把“支持 AES-256、安全启动、TLS”改写成可被攻击测试验证的安全条款：用资产与信任边界做 STRIDE/攻击树分析，以攻击图枚举与控制组合优化做算例，并给出安全需求字段、验证方法与残余风险边界。","outline":[2,3]},"headers":[],"relativePath":"system/01-foundations/threat-modeling-security-requirements.md","filePath":"system/01-foundations/threat-modeling-security-requirements.md","lastUpdated":1798321525000}'),r={name:"system/01-foundations/threat-modeling-security-requirements.md"};function s(u,t,i,l,d,q){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">系统 · 01 系统工程基础 · 威胁建模与安全需求</div><h1>威胁建模与安全需求：从资产清单到可验证的安全条款</h1><p class="doc-lead">很多产品的安全章节写满“支持 AES-256、安全启动、TLS 1.3”，渗透测试却两天就从管理口拿到 root。原因通常不是算法选错，而是安全被写成功能清单，没回答“保护什么资产、对手从哪进来、什么算被攻破、拿什么证据证明挡住了”。本文从资产与信任边界出发，用 STRIDE 与攻击图排风险，把风险转成带验收判据的安全条款，并用可复算的攻击图 Demo 比较控制成本与残余风险。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-FND-SECURITY</span><span class="chip">维度：01 · 系统工程基础 / 威胁建模、安全需求与安全验证</span><span class="chip">对象：系统架构师、安全工程师、产品经理与渗透测试负责人</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>安全不是功能清单，而是“资产—威胁—控制—证据”的闭环</strong>：AES-256 是机制，不是需求；需求要写清保护什么、在什么攻击下阻止或检测到什么程度。</li><li><strong>每条安全需求都要能验</strong>：验收判据应能被滥用测试、渗透或配置读取证伪；“应使用强密码”无法验收，“量产件 100 次未签名调试请求成功 0 次”可以。</li><li><strong>先算路径与残余风险，再决定控制</strong>：最贵的机制不一定降风险最多；控制组合按“风险下降 / 成本”排序，残余风险由业务接受。</li></ul></div><h2 id="工程现场-声明里什么都有-两天就被拿到-root" tabindex="-1">工程现场：声明里什么都有，两天就被拿到 root <a class="header-anchor" href="#工程现场-声明里什么都有-两天就被拿到-root" aria-label="Permalink to &quot;工程现场：声明里什么都有，两天就被拿到 root&quot;">​</a></h2><p>一款带 4G、Wi-Fi、Web 管理口与诊断服务的能源网关，安全规格书写着“AES-256、安全启动、TLS 1.3、签名 OTA、安全审计”。渗透测试第 1 天用低权限账号从 Web 拿到会话令牌，调用未鉴权的诊断 API；第 2 天经命令注入进入 shell，读到 /flash 中明文保存的设备私钥，并确认量产件 UART 仍可用 root 登录。更糟的是 bootloader 允许刷回有漏洞的旧版。整条链没有一步“破解 AES”。</p><p>复盘的三条根因：没有资产清单与信任边界；安全需求不可验收（只写“支持安全启动”，没写“拒绝未签名镜像与低于安全版本的滚回”）；验证只看功能是否存在。本文按“先建模、再写条款、再设计验证”展开。</p><h2 id="边界与概念-资产、威胁、风险与安全需求" tabindex="-1">边界与概念：资产、威胁、风险与安全需求 <a class="header-anchor" href="#边界与概念-资产、威胁、风险与安全需求" aria-label="Permalink to &quot;边界与概念：资产、威胁、风险与安全需求&quot;">​</a></h2><p><strong>资产</strong>是被保护的有价值对象：密钥与证书、固件与配置、用户数据、诊断与控制权限、设备可用性、签名能力。<strong>威胁</strong>是对手行为；<strong>脆弱性</strong>是弱点；<strong>风险</strong>是威胁利用脆弱性造成损害的可能性与影响；<strong>攻击面</strong>是所有可被利用的入口（网络服务、调试口、USB/串口、OTA、拆机、供应链、云平台）；<strong>控制</strong>是降低风险的措施，<strong>残余风险</strong>是实施后仍需接受的部分。</p><p>安全需求不等于功能安全需求：前者关心恶意对手改变行为或窃取资产，后者关心故障是否伤害；二者可能冲突也可能互补。汽车常用 ISO/SAE 21434 的 TARA，工业常用 IEC 62443 的分区、管道与安全等级，通用风险管理可参考 ISO/IEC 27005 与 NIST SP 800-30；STRIDE 按六类威胁提问，攻击树从目标反推路径。</p><div class="table-wrap"><table class="data"><caption>表 1 · STRIDE 六类威胁与安全属性、典型目标及验证入口（条件：STRIDE 是提问框架，不是完整威胁库；实际项目应叠加行业威胁情报与攻击者模型）</caption><thead><tr><th>威胁</th><th>破坏的安全属性</th><th>系统内典型目标</th><th>示例问题</th><th>常见验证手段</th></tr></thead><tbody><tr><td>欺骗 Spoofing</td><td>真实性</td><td>诊断 API、云、OTA、会话</td><td>能否伪造身份或重放令牌？</td><td>重放、双向认证、证书链检查</td></tr><tr><td>篡改 Tampering</td><td>完整性</td><td>固件、配置、日志、密钥</td><td>能否刷入未签名镜像或改配置？</td><td>签名验证、回滚测试、写保护/熔丝读取</td></tr><tr><td>抵赖 Repudiation</td><td>可审计性</td><td>管理操作、升级、诊断命令</td><td>谁在何时改了什么？</td><td>日志完整性、时间同步、审计</td></tr><tr><td>信息泄露</td><td>机密性</td><td>私钥、会话、用户数据、转储</td><td>root 后能否导出密钥？日志泄露密码？</td><td>权限测试、内存转储、日志审查</td></tr><tr><td>拒绝服务</td><td>可用性</td><td>控制环、网络栈、看门狗、启动链</td><td>畸形包/中断风暴能否让保护失效？</td><td>模糊测试、资源耗尽、限流降级</td></tr><tr><td>提权</td><td>授权</td><td>诊断服务、Web、调试口、容器</td><td>低权限令牌能否变成 root？</td><td>越权用例、注入扫描、最小权限</td></tr></tbody></table></div><h2 id="原理与模型-从数据流图到攻击图-再到风险排序" tabindex="-1">原理与模型：从数据流图到攻击图，再到风险排序 <a class="header-anchor" href="#原理与模型-从数据流图到攻击图-再到风险排序" aria-label="Permalink to &quot;原理与模型：从数据流图到攻击图，再到风险排序&quot;">​</a></h2><p>威胁建模通常从数据流图（DFD）开始：标出外部实体、进程、数据存储、数据流与<strong>信任边界</strong>——每跨一次边界，鉴权与加密假设都要重问。对每个元素套 STRIDE 提问，写成具体场景：“低权限 Web 攻击者经诊断 API 命令注入进入 shell，读取 flash 中的设备私钥”。再画攻击树或攻击图：节点是攻击者可达状态，边是成功利用某个弱点的条件。对每个场景评估影响（泄露、停机、安全、合规）与可行性（技能、时间、设备、可探测性），决定规避、降低、转移或接受。</p><p>攻击图适合比较“控制前 vs 控制后”，但不是精算模型：若把各路径概率相加，共享边会被重复计算；本文 Demo 用“每条边独立成功/失败、枚举全部 2^E 种状态、判断目标是否可达”计算可达概率，再乘单次影响得年化期望损失（ALE）。这仍依赖边独立强假设：攻击者会换路径、控制会失效、威胁会演化。它适合排控制优先级，不适合保险费率或合规结论。风险处置也不能只看 ROI——合同、法规与安全基线是约束。</p><pre><code>安全需求最小字段（每条一行合同）:
  id, 资产, 威胁场景, 安全条款（shall，含条件与对象）
  验收判据：给定攻击/条件 → 系统必须阻止/检测/恢复到什么程度
  验证方法：测试 / 分析 / 审查 / 渗透 / 配置读取；样本量与通过阈值
  证据：日志、截图、测试报告、配置快照、残余风险单
  责任人与阶段：设计 owner、验证 owner、门禁（PDR/CDR/PRR）
闭环：
  资产清单 → 数据流图/信任边界 → 威胁场景 → 风险排序
  → 安全需求 → 架构控制 → 验证证据 → 残余风险接受 → 变更触发重评审</code></pre><h2 id="从威胁到条款-把-应该安全-改写成可验证的句子" tabindex="-1">从威胁到条款：把“应该安全”改写成可验证的句子 <a class="header-anchor" href="#从威胁到条款-把-应该安全-改写成可验证的句子" aria-label="Permalink to &quot;从威胁到条款：把“应该安全”改写成可验证的句子&quot;">​</a></h2><p>安全条款可直接借用“条件 + 行为 + 判据”结构。避免三类词：形容词（“足够安全”）、实现词（“使用 AES-256”，是方案不是需求）、孤立名词（“支持安全启动”）。改成：“量产配置下，系统应拒绝任何未通过签名验证的固件镜像；验证：注入 20 个未签名/篡改镜像，成功进入应用的比例为 0，并记录拒绝事件。”每条条款同时确定范围、条件、行为与证据。</p><p>验证至少有五种：架构/设计审查（看信任边界有无绕过）、配置与密钥读取（熔丝、调试口与权限）、滥用与模糊测试（非法输入、重放、并发、资源耗尽）、渗透测试（独立团队组合路径）、供应链审查（密钥保管、构建可复现、SBOM 与漏洞响应）。不同条款要指定验证手段与通过阈值；表 2 给出四条示例。</p><div class="table-wrap"><table class="data"><caption>表 2 · 四条可验证的安全条款示例（条件：以带调试口、诊断服务与 OTA 的联网设备为背景；具体阈值与证据需按产品风险与行业标准确定）</caption><thead><tr><th>ID</th><th>资产/威胁场景</th><th>安全条款（shall）</th><th>验证方法与通过判据</th></tr></thead><tbody><tr><td>SR-01</td><td>调试权限 / 物理接触者启用 shell 提权</td><td>量产配置下 UART 调试会话必须要求每台唯一、不可预测的调试令牌；未认证会话不得执行任何命令</td><td>量产件发 100 次未签名调试命令，命令成功率 0；读熔丝确认调试认证已使能</td></tr><tr><td>SR-02</td><td>诊断 API / 远程攻击者越权调用</td><td>所有诊断命令必须双向 TLS 且按设备级权限授权；低权限账号不得调用写配置、重启、导出日志命令</td><td>重放、越权、降级三类用例共 60 条，成功 0 条；审计日志记录拒绝事件</td></tr><tr><td>SR-03</td><td>设备私钥 / root 后被导出</td><td>私钥只能由安全元件或受保护的密钥句柄使用，任何应用层读操作不得导出明文</td><td>root 下尝试 20 种导出路径（读 flash、/proc、调试接口、OTP 读）全部失败或仅返回句柄</td></tr><tr><td>SR-04</td><td>固件完整性 / 刷入恶意或旧版镜像</td><td>启动链必须验证镜像签名与最低安全版本号；低于安全版本的回滚必须拒绝并告警</td><td>未签名、篡改、旧版签名镜像各 10 个，均拒绝；拒绝后设备可恢复到上一可用槽</td></tr></tbody></table></div><h2 id="可运行-demo-攻击图枚举与控制组合的投入产出" tabindex="-1">可运行 Demo：攻击图枚举与控制组合的投入产出 <a class="header-anchor" href="#可运行-demo-攻击图枚举与控制组合的投入产出" aria-label="Permalink to &quot;可运行 Demo：攻击图枚举与控制组合的投入产出&quot;">​</a></h2><p>下面用 10 条边的攻击图模拟“互联网攻击者 → 设备私钥批量泄露”：S（互联网）经 W（Web）、D（诊断服务）、P（物理访问）、U（UART）、F（root shell）、K（密钥存储）到 T（批量密钥提取）。Demo 枚举每条边的成功/失败组合，算可达概率与年化期望损失，再在 60 万元预算内穷举六项控制，输出三年总成本最低的前五个组合。数据为构造算例，运行：<code>python attack_graph.py</code>。</p><pre><code># attack_graph.py -- exact path-reachability probability over an independent-edge attack graph
# Edges are (from, to, success probability). &quot;S&quot; = internet attacker, &quot;T&quot; = fleet key extraction.
EDGES = [
    (&quot;S&quot;, &quot;W&quot;, 0.12), (&quot;W&quot;, &quot;D&quot;, 0.35), (&quot;S&quot;, &quot;D&quot;, 0.06), (&quot;D&quot;, &quot;F&quot;, 0.40),
    (&quot;S&quot;, &quot;P&quot;, 0.05), (&quot;P&quot;, &quot;U&quot;, 0.70), (&quot;U&quot;, &quot;F&quot;, 0.85),
    (&quot;F&quot;, &quot;K&quot;, 0.80), (&quot;K&quot;, &quot;T&quot;, 0.90), (&quot;F&quot;, &quot;T&quot;, 0.25),
]
CONTROLS = {
    &quot;C1_UART_LOCK&quot;: {&quot;cost&quot;: 90_000, &quot;mul&quot;: {(&quot;U&quot;, &quot;F&quot;): 0.05}},
    &quot;C2_DIAG_MTLS&quot;: {&quot;cost&quot;: 180_000, &quot;mul&quot;: {(&quot;W&quot;, &quot;D&quot;): 0.10, (&quot;S&quot;, &quot;D&quot;): 0.05}},
    &quot;C3_SECURE_ELEMENT&quot;: {&quot;cost&quot;: 300_000, &quot;mul&quot;: {(&quot;F&quot;, &quot;K&quot;): 0.10}},
    &quot;C4_SECURE_BOOT&quot;: {&quot;cost&quot;: 220_000, &quot;mul&quot;: {(&quot;F&quot;, &quot;T&quot;): 0.05}},
    &quot;C5_EXPOSURE_CUT&quot;: {&quot;cost&quot;: 120_000, &quot;mul&quot;: {(&quot;S&quot;, &quot;W&quot;): 0.30}},
    &quot;C6_DIAG_HARDEN&quot;: {&quot;cost&quot;: 150_000, &quot;mul&quot;: {(&quot;D&quot;, &quot;F&quot;): 0.20}},
}
IMPACT = 20_000_000     # loss per successful fleet key extraction
BUDGET = 600_000        # annual security budget for these controls
YEARS = 3
NODES = [&quot;S&quot;, &quot;W&quot;, &quot;D&quot;, &quot;P&quot;, &quot;U&quot;, &quot;F&quot;, &quot;K&quot;, &quot;T&quot;]


def reachable(mask, probs):
    adj = {n: [] for n in NODES}
    for i, (u, v, _) in enumerate(EDGES):
        if mask &gt;&gt; i &amp; 1:
            adj[u].append(v)
    seen, stack = {&quot;S&quot;}, [&quot;S&quot;]
    while stack:
        u = stack.pop()
        for v in adj[u]:
            if v not in seen:
                seen.add(v)
                stack.append(v)
    return &quot;T&quot; in seen


def reach_prob(mul):
    probs = [p * mul.get((u, v), 1.0) for u, v, p in EDGES]
    total = 0.0
    for mask in range(1 &lt;&lt; len(EDGES)):
        pr = 1.0
        for i, p in enumerate(probs):
            pr *= p if mask &gt;&gt; i &amp; 1 else 1.0 - p
        if pr and reachable(mask, probs):
            total += pr
    return total


base_p = reach_prob({})
base_ale = base_p * IMPACT
print(f&quot;baseline reach probability = {base_p:.5f}; ALE = {base_ale:,.0f} CNY/yr&quot;)

names = list(CONTROLS)
results = []
for sub in range(1 &lt;&lt; len(names)):
    chosen = [names[i] for i in range(len(names)) if sub &gt;&gt; i &amp; 1]
    cost = sum(CONTROLS[c][&quot;cost&quot;] for c in chosen)
    if cost &gt; BUDGET:
        continue
    mul = {}
    for c in chosen:
        mul.update(CONTROLS[c][&quot;mul&quot;])
    p = reach_prob(mul)
    ale = p * IMPACT
    total = cost + YEARS * ale
    results.append((total, cost, ale, chosen))
results.sort()
base_total = YEARS * base_ale
print(f&quot;baseline 3-year loss = {base_total:,.0f} CNY; evaluating {len(results)} portfolios within {BUDGET:,} CNY&quot;)
print(f&quot;{&#39;cost&#39;:&gt;9}{&#39;residual_ALE&#39;:&gt;15}{&#39;3yr_total&#39;:&gt;13}  controls&quot;)
for total, cost, ale, chosen in results[:5]:
    print(f&quot;{cost:&gt;9,.0f}{ale:&gt;15,.0f}{total:&gt;13,.0f}  {&#39;,&#39;.join(c.split(&#39;_&#39;)[0] for c in chosen) or &#39;-&#39;}&quot;)
best_total, best_cost, best_ale, best = results[0]
print(f&quot;best net benefit vs baseline = {base_total - best_total:,.0f} CNY over {YEARS} years&quot;)
print(&quot;controls detail:&quot;)
for c in names:
    print(f&quot;  {c:&lt;22} cost={CONTROLS[c][&#39;cost&#39;]:&gt;7,}  &quot; + &quot;,&quot;.join(f&quot;{u}-&gt;{v} x{k}&quot; for (u, v), k in CONTROLS[c][&#39;mul&#39;].items()))
print(&quot;note: independent-edge assumption; use for control ranking, not actuarial pricing.&quot;)</code></pre><p>实际输出如下：</p><pre><code>baseline reach probability = 0.05400; ALE = 1,080,059 CNY/yr
baseline 3-year loss = 3,240,178 CNY; evaluating 39 portfolios within 600,000 CNY
     cost   residual_ALE    3yr_total  controls
  270,000         68,859      476,578  C1,C2
  420,000         32,574      517,722  C1,C2,C6
  390,000         50,362      541,085  C1,C2,C5
  540,000         28,874      626,623  C1,C2,C5,C6
  570,000         26,498      649,493  C1,C2,C3
best net benefit vs baseline = 2,763,600 CNY over 3 years
controls detail:
  C1_UART_LOCK           cost= 90,000  U-&gt;F x0.05
  C2_DIAG_MTLS           cost=180,000  W-&gt;D x0.1,S-&gt;D x0.05
  C3_SECURE_ELEMENT      cost=300,000  F-&gt;K x0.1
  C4_SECURE_BOOT         cost=220,000  F-&gt;T x0.05
  C5_EXPOSURE_CUT        cost=120,000  S-&gt;W x0.3
  C6_DIAG_HARDEN         cost=150,000  D-&gt;F x0.2
note: independent-edge assumption; use for control ranking, not actuarial pricing.</code></pre><p>基线：边独立假设下，一年内到达 T 的概率 0.0540；按单次影响 2,000 万元计，年化期望损失约 108 万元，三年约 324 万元。路径概率之和约 0.0684，大于 0.0540，因共享边被重复计数，这也是用全枚举的原因。预算 60 万元内共 39 个可行组合，最优为 C1（关 UART shell，9 万元）+ C2（诊断 API 双向认证，18 万元）：总投入 27 万元、残余年化期望损失约 6.89 万元、三年总成本约 47.66 万元，比基线省约 276 万元。最贵的 C3 安全元件与 C4 安全启动没有进入最优组合——不是不重要，而是在给定假设下边际风险下降不如 C1+C2。</p><p>这个结果要谨慎读：概率、影响与成本都是假设，换一个排序就可能变；控制之间可能不独立（C1 与 C6 都降诊断/调试路径，会高估组合收益）；合规要求的安全启动是约束，不能因 ROI 低就砍。Demo 的价值是把“凭感觉选控制”变成可讨论的假设表。</p><h2 id="失效反例-所有控制都在-为什么仍被绕过" tabindex="-1">失效反例：所有控制都在，为什么仍被绕过 <a class="header-anchor" href="#失效反例-所有控制都在-为什么仍被绕过" aria-label="Permalink to &quot;失效反例：所有控制都在，为什么仍被绕过&quot;">​</a></h2><p>回到开头。项目并非没有投入：AES 通过功能测试，TLS 配了证书，安全启动在 EVT 演示成功，诊断服务也接了登录。但逐条走攻击路径会发现三处“没接上”：UART 只在开发配置关闭，量产没有烧熔丝；诊断 API 鉴权只在前端做，后端信任了用户头；bootloader 只验签名、不校验最低版本号，可降级到旧镜像。共同点是安全需求没写成“量产配置下、面对哪类攻击者、达到什么判据”，验证自然只覆盖“功能可用”。</p><p>另一个常见失效是“威胁模型只做一次”。新增远程诊断、云 API、第三方 SDK 或更换供应链后，攻击面已变，旧模型却还在基线里。重评审触发条件应写进流程：新网络入口、新调试能力、密码库或引导加载器更换、重大架构变更、高危漏洞披露、密钥轮换与重大版本。评审不必重写全部，但要确认：新入口在不在资产与信任边界里？现有控制覆盖吗？要不要新增可验证条款？</p><h2 id="决策与放行-安全需求如何进入阶段门" tabindex="-1">决策与放行：安全需求如何进入阶段门 <a class="header-anchor" href="#决策与放行-安全需求如何进入阶段门" aria-label="Permalink to &quot;决策与放行：安全需求如何进入阶段门&quot;">​</a></h2><p>安全需求应与功能需求一样进入基线、变更控制与阶段门：PDR 前完成资产清单、数据流图与威胁场景，确定安全架构与关键条款；CDR 前关闭红线级威胁的架构控制与验证方案，开放项须有残余风险接受人与到期日；TRR 前完成滥用、渗透测试与配置审计，并给出未关闭漏洞处置计划；PRR 前确认量产烧录、密钥注入、日志与漏洞响应可执行。门禁不要只看“有没有渗透报告”，要看高危漏洞是否清零、控制是否在量产配置实测、证据是否可复现、残余风险是否由有权限的人签署。</p><p>安全验证要接受：没有“绝对安全”，只有在给定攻击者模型与成本下的可接受残余风险。文档应写明“不防什么”，例如不防无限物理接触的实验室级攻击者、已被攻陷的云管理员或供应链内部人员；这比“军工级”“银行级”之类形容词有用。安全论证由三部分组成：资产与威胁模型是假设，条款与控制是设计，测试与审计是证据；缺一不可。</p><div class="callout tip"><div class="callout-title">安全评审的三句话</div><p>第一句：“这个控制保护的资产是什么，少了它会怎样？”第二句：“如果我是攻击者，从哪个入口、用什么前置条件能绕过它？”第三句：“我们拿什么证据说明量产件上也生效，而不只是开发板上演示过？”三句都答得出来，这条安全需求才有资格进入基线。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>列出资产清单（密钥、固件、配置、数据、权限、可用性、供应链），标清所有者、机密性/完整性/可用性要求与生命周期。</li><li>画出数据流图与信任边界：每个网络入口、调试口、OTA、云接口、物理接口与供应链环节都在图上。</li><li>用 STRIDE 或攻击树形成威胁场景；写明攻击者能力、入口、路径、前置条件与预期影响，不为“万能攻击者”建模。</li><li>对每个场景做风险排序（可能性 × 影响），记录处置策略（规避/降低/转移/接受）与依据；合规义务单列为约束。</li><li>把每条安全需求写成“条件 + 行为 + 判据 + 验证方法 + 证据”，避免形容词与实现词；对照表 2 自检。</li><li>每条需求指定验证方法（审查、配置读取、滥用/模糊、渗透、供应链）与通过阈值；高危项要求量产配置实测。</li><li>把调试口关闭、熔丝状态、最小权限、密钥不可导出、回滚拒绝、日志完整性写成可读回、可测试的条目。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜ISO/SAE 21434:2021</strong> <em>Road vehicles — Cybersecurity engineering</em>：道路车辆网络安全工程与 TARA 流程；本文借用其结构，不构成汽车合规声明。</li><li><strong>A｜IEC 62443 系列</strong>（如 IEC 62443-4-1:2018 安全开发生命周期、IEC 62443-4-2:2019 组件技术安全要求）：工业自动化与控制系统的安全开发与组件安全要求；具体条款以标准原文为准。</li><li><strong>A｜NIST SP 800-30 Rev.1（2012）</strong> <em>Guide for Conducting Risk Assessments</em>：风险识别、分析与应对流程；本文沿用其基本思路。</li><li><strong>A｜ISO/IEC 27005:2022</strong> <em>Information security, cybersecurity and privacy protection — Guidance on managing information security risks</em>：信息安全风险管理框架；用于校准“风险不能只看 ROI”的边界。</li><li><strong>B｜Shostack, A., <em>Threat Modeling: Designing for Security</em>, Wiley, 2014</strong>：STRIDE、攻击树与数据流图威胁建模的实践方法。</li><li><strong>C｜Kohnfelder, L. &amp; Garg, P., “The Threats to Our Products”, Microsoft Interface, 1999</strong>：STRIDE 的早期来源。</li><li><strong>C｜FIRST, <em>Common Vulnerability Scoring System v4.0</em>（2023）与 MITRE ATT&amp;CK 知识库</strong>：漏洞严重度与攻击战术参考；“CVSS 不是业务风险的全部”。</li><li><strong>D｜本文构造的能源网关案例、攻击图节点/边概率、2,000 万元影响、60 万元预算、控制成本与 39 个组合</strong>：均为教学算例，不对应任何真实产品、攻击事件或损失数据；攻击图采用边独立假设，不能用于精算或合规结论。</li></ul><p><strong>边界</strong>：截至 2026-12，标准与知识库均以官方最新发布为准。不同行业（汽车、工业、医疗、消费电子）在安全生命周期、漏洞响应时限、加密算法与密钥管理上有强制要求，本文的模板不能替代合规审计与专业渗透测试。攻击图 Demo 只演示“枚举可达概率 + 预算内组合优化”，未建模控制相关性、攻击者学习、0day、供应链攻击与检测响应时间；真实项目需用自身资产、威胁情报与实测数据校准。文中“AES-256、TLS 1.3、安全启动”等只是示例性声明，不代表对任何具体实现安全性的评价。</p>`,36)])])}const h=o(r,[["render",s]]);export{p as __pageData,h as default};
