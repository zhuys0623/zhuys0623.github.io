import{_ as n,o as e,c as o,a6 as a}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"时序预算分配与集成签核：把整芯片余量拆到模块、接口与时钟域","description":"三个模块单独看都收敛，合到顶层却离保护带差 0.13 ns：预算没在架构阶段分配，集成时就只能靠降频和加流水。本文把周期拆成固定扣减、逻辑、布线与风险预留，讲清自顶向下分配与实测回填，并给出可运行的预算账本 Demo。","frontmatter":{"title":"时序预算分配与集成签核：把整芯片余量拆到模块、接口与时钟域","description":"三个模块单独看都收敛，合到顶层却离保护带差 0.13 ns：预算没在架构阶段分配，集成时就只能靠降频和加流水。本文把周期拆成固定扣减、逻辑、布线与风险预留，讲清自顶向下分配与实测回填，并给出可运行的预算账本 Demo。","outline":[2,3]},"headers":[],"relativePath":"fpga/05-timing-physical/timing-budget-allocation.md","filePath":"fpga/05-timing-physical/timing-budget-allocation.md","lastUpdated":1798321525000}'),d={name:"fpga/05-timing-physical/timing-budget-allocation.md"};function s(r,t,i,l,c,p){return e(),o("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">FPGA · 05 时序与物理 · 时序预算与集成</div><h1>时序预算分配与集成签核：把整芯片余量拆到模块、接口与时钟域</h1><p class="doc-lead"> 三个子模块分别做 STA 时都留有余量，合到顶层却出现 WNS −0.01 ns、离 0.12 ns 保护带差 0.13 ns； 把每条路径的估算、预留与实测放在同一本账上，才发现缺的不是某一个模块，而是“这条跨区路径 由谁负责、预留多少”从未被分配。时序预算要在架构阶段自上而下拆，再在实现后用实测自下而上 回填，而不是集成时靠降频碰运气。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-TIM-BUDGET</span><span class="chip">维度：时序预算分配与集成签核</span><span class="chip">适用：多模块集成、接口时序预算与顶层时序会诊</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-单模块都过-顶层却差-0-13-ns" tabindex="-1">一、工程现场：单模块都过，顶层却差 0.13 ns <a class="header-anchor" href="#一、工程现场-单模块都过-顶层却差-0-13-ns" aria-label="Permalink to &quot;一、工程现场：单模块都过，顶层却差 0.13 ns&quot;">​</a></h2><p> 某 200 MHz 信号处理板分为核心运算、DSP 滤波、BRAM 缓存、DDR 控制与 IO 五个部分。每个模块单独 综合实现时 WNS 都为正，评审也就逐个签了字；集成到顶层后，WNS 变成 −0.01 ns，离项目要求的 +0.12 ns 保护带差 0.13 ns，另有两条路径分别只有 +0.04 ns 与 +0.09 ns。复测发现，问题不在 某一级逻辑突然变慢，而是跨区 DSP 路径与高扇出 IO 路径的实际布线延迟比估算高 0.36–0.40 ns， 而预算表里根本没有给它们留对应的风险预留。 </p><p> 更常见的是“接口没人管”：核心与 DSP 模块各自按 200 MHz 收敛，两者之间的 32 位接口横跨两个 区域，却既没被核心计入，也没被 DSP 计入。模块签核只证明内部路径，不证明模块到模块的接口； 顶层若没有预算表，接口就会成为真空地带。 </p><div class="callout warn"><div class="callout-title">模块签核不等于顶层签核</div><p> 每个模块都用“自己的时钟周期减去自己的逻辑延迟”算余量，得到的只是模块内部路径的结论。接口 路径包含发送端输出延迟、互连延迟、接收端输入逻辑与时钟偏斜，必须单独分配预算、单独回填。 顶层集成时才第一次看到完整路径，此时再发现预算缺口，往往只能靠加流水或降频补救。 </p></div><h2 id="二、三层预算-架构、子系统与模块-接口" tabindex="-1">二、三层预算：架构、子系统与模块/接口 <a class="header-anchor" href="#二、三层预算-架构、子系统与模块-接口" aria-label="Permalink to &quot;二、三层预算：架构、子系统与模块/接口&quot;">​</a></h2><p> 时序预算分三层。第一层是架构预算：根据目标频率、工艺/器件速度等级、时钟方案与典型路径长度， 决定“一个周期里固定开销占多少、可用于逻辑与布线多少、保护带留多少”。第二层是子系统预算： 把可用时间分给核心逻辑、存储访问、DSP 计算、跨区互连与 IO，并给每类路径设风险预留。第三层是 模块与接口预算：每个模块拿到逻辑与内部布线的上限；每对模块之间的接口拿到“输出 + 互连 + 输入” 的独立预算。三层之间是加减关系，不是各自为政。 </p><p> 预算有两种口径：时间预算指路径允许花多少纳秒；余量预算指扣掉固定项后最终要剩多少保护带。 前者指导实现，后者指导签核。200 MHz 周期 5.000 ns，扣掉 Tco、Tsu 与时钟不确定度后剩 4.390 ns；若要求最坏路径仍有 0.12 ns 余量，逻辑与布线合计只能花 4.270 ns，这就是预算上限。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 一个周期的预算科目、归属与常见漏项（数值口径示例：200 MHz、4.390 ns 数据预算）</caption><thead><tr><th>科目</th><th>含义</th><th>预算归属</th><th>常见漏项/误算</th></tr></thead><tbody><tr><td>Tco</td><td>源寄存器 clock-to-out 延迟</td><td>全局固定扣减</td><td>用典型值而非最坏值；与 IO 输出延迟混淆</td></tr><tr><td>Tsu</td><td>目的寄存器建立时间</td><td>全局固定扣减</td><td>只看数据手册典型值，未含库角</td></tr><tr><td>Tunc</td><td>时钟抖动与不确定性</td><td>全局固定扣减</td><td>把抖动重复计入 input_delay 或 derate</td></tr><tr><td>Tlogic</td><td>组合逻辑与局部走线延迟</td><td>模块预算</td><td>模块只算 LUT 延迟，不含模块内高扇出</td></tr><tr><td>Troute</td><td>模块间/跨区互连延迟</td><td>接口/顶层预算</td><td>两边都没算，成为真空地带</td></tr><tr><td>Reserve</td><td>跨区、高扇出、拥塞与模型误差的预留</td><td>路径责任人</td><td>用“历史差不多”代替显式预留</td></tr></tbody></table></div><h2 id="三、预算怎么分-估算-风险预留-而不是只报一个数" tabindex="-1">三、预算怎么分：估算 + 风险预留，而不是只报一个数 <a class="header-anchor" href="#三、预算怎么分-估算-风险预留-而不是只报一个数" aria-label="Permalink to &quot;三、预算怎么分：估算 + 风险预留，而不是只报一个数&quot;">​</a></h2><p> 初始预算来自三样东西：综合后的逻辑估算、接口/布线估算、以及显式的风险预留。逻辑估算可以从 综合路径报告与模块历史数据来；布线估算按区域跨度、扇出与历史超额系数来；风险预留则按路径 特征分类。一个可操作的初始公式是：路径预算 = 逻辑估算 + 布线估算 +（基础预留 + 跨区附加 + 高扇出附加）。基础预留覆盖普通路径的模型误差与时钟偏斜；跨区附加覆盖跨 clock region/SLR 的 不确定；高扇出附加覆盖复制与绕行。等实现后有了真实数据，再按模块/路径组回填“实测 − 估算”， 修正下一轮的系数。 </p><p> 关键是把预算与责任人绑定：每条路径有 owner，每个接口有双方共同的条目，模块不能自己“按需 上调”。预算评审既看是否低于上限，也看余量最紧的是谁、特征是否被低估。跨区路径预算若刚卡 上限而历史同类平均超额 25%，预算检查通过也仍高风险，这正是 Demo 要展示的。 </p><pre><code>预算口径（单周期，示例）：
  Tclk = 5.000 ns（200 MHz）
  固定扣减 = Tco 0.35 + Tsu 0.08 + Tunc 0.18 = 0.610 ns
  数据预算 = 5.000 − 0.610 = 4.390 ns
  目标余量 = 0.120 ns → 路径分配上限 = 4.390 − 0.120 = 4.270 ns
  分配预算 = 逻辑估算 + 布线估算 +（0.12 + 0.10×跨区 + 0.06×高扇出）
  实际余量 = 4.390 − 实测逻辑 − 实测布线</code></pre><h2 id="四、可运行-demo-预算账本、实测回填与重分配" tabindex="-1">四、可运行 Demo：预算账本、实测回填与重分配 <a class="header-anchor" href="#四、可运行-demo-预算账本、实测回填与重分配" aria-label="Permalink to &quot;四、可运行 Demo：预算账本、实测回填与重分配&quot;">​</a></h2><p> 下面的脚本把 6 条顶层路径做成预算账本：先按估算和风险预留分配，再填入实测逻辑/布线延迟算 实际余量；情景 A 暴露跨区与高扇出预留不足；情景 B 提高这两类预留，并用流水/重定时把三条 路径的逻辑延迟降下来。所有数值均为教学构造，演示“预算检查通过”与“实测仍可能失败”的区别。 </p><pre><code># timing_budget.py —— 200 MHz 顶层路径的时序预算账本：分配、实测回填与重分配
TCLK = 5.000
TCO, TSU, TUNC = 0.35, 0.08, 0.18
TARGET = 0.12                       # 期望的最坏余量（保护带）
DATA_BUDGET = TCLK - TCO - TSU - TUNC
BUDGET_CEIL = DATA_BUDGET - TARGET
# 字段：路径, 逻辑估算, 布线估算, 跨区, 高扇出, 实测逻辑, 实测布线
BASE = [
    (&quot;core_alu&quot;, 2.70, 1.26, 0, 0, 2.70, 1.45),
    (&quot;core_dsp&quot;, 2.60, 1.44, 1, 0, 2.60, 1.80),
    (&quot;dsp_bram&quot;, 2.85, 1.13, 0, 0, 2.85, 1.30),
    (&quot;bram_ddr&quot;, 2.50, 1.48, 1, 0, 2.50, 1.85),
    (&quot;io_core&quot;,  2.90, 1.15, 0, 1, 2.95, 1.35),
    (&quot;cfg_io&quot;,   2.40, 0.96, 0, 0, 2.40, 1.10),
]
# 情景 B：加跨区/高扇出风险预留，并用流水/重定时把三条路径的逻辑延迟降下来
SCEN_B = [
    (&quot;core_alu&quot;, 2.70, 1.26, 0, 0, 2.70, 1.45),
    (&quot;core_dsp&quot;, 2.35, 1.44, 1, 0, 2.35, 1.80),
    (&quot;dsp_bram&quot;, 2.85, 1.13, 0, 0, 2.85, 1.30),
    (&quot;bram_ddr&quot;, 2.30, 1.48, 1, 0, 2.30, 1.85),
    (&quot;io_core&quot;,  2.80, 1.15, 0, 1, 2.80, 1.35),
    (&quot;cfg_io&quot;,   2.40, 0.96, 0, 0, 2.40, 1.10),
]
def report(title, rows, r_base, r_cross, r_fanout):
    print(f&quot;== {title} ==&quot;)
    print(&quot;  路径        逻辑估  布线估  预留  分配预算  实测逻辑  实测布线  实际slack  判定&quot;)
    tight, wns, shortfall, over, budget_over = None, 9.9, 0.0, [], []
    for name, le, re, cross, fan, la, ra in rows:
        reserve = r_base + r_cross * cross + r_fanout * fan
        budget = le + re + reserve
        slack = DATA_BUDGET - la - ra
        ok = slack &gt;= TARGET
        if not ok:
            shortfall += TARGET - slack
        wns = min(wns, slack)
        if slack &lt; TARGET:
            over.append(f&quot;{name}(-{TARGET - slack:.3f})&quot;)
        if budget &gt; BUDGET_CEIL:
            budget_over.append(f&quot;{name}(+{budget - BUDGET_CEIL:.3f})&quot;)
        if tight is None or BUDGET_CEIL - budget &lt; tight[1]:
            tight = (name, BUDGET_CEIL - budget)
        print(f&quot;  {name:&lt;10} {le:5.2f}  {re:5.2f}  {reserve:4.2f}   {budget:5.2f}     {la:5.2f}     {ra:5.2f}    {slack:+7.3f}   {&#39;PASS&#39; if ok else &#39;FAIL&#39;}&quot;)
    print(f&quot;  可分配上限 {BUDGET_CEIL:.3f} ns；预算余量最紧: {tight[0]}（{tight[1]:+.3f} ns）；&quot;
          f&quot;预算检查: {&#39;FAIL &#39; + &#39;,&#39;.join(budget_over) if budget_over else &#39;PASS&#39;}&quot;)
    print(f&quot;  WNS={wns:+.3f} ns，低于目标 {TARGET:.2f} 的缺口合计 {shortfall:.3f} ns；&quot;
          f&quot;未达标: {&#39;, &#39;.join(over) if over else &#39;无&#39;}&quot;)
    print(&quot;-&quot; * 62)
print(&quot;== 固定账 ==&quot;)
print(f&quot;  Tclk={TCLK:.3f}；Tco={TCO:.3f} + Tsu={TSU:.3f} + Tunc={TUNC:.3f} = {TCO+TSU+TUNC:.3f} ns&quot;)
print(f&quot;  数据预算 = {TCLK:.3f} − {TCO+TSU+TUNC:.3f} = {DATA_BUDGET:.3f} ns；&quot;
      f&quot;目标余量 {TARGET:.2f} → 路径分配上限 {BUDGET_CEIL:.3f} ns&quot;)
report(&quot;情景 A：初始预算（预留 = 0.12 + 0.10×跨区 + 0.06×高扇出）&quot;, BASE, 0.12, 0.10, 0.06)
report(&quot;情景 B：提高预留（0.12 + 0.35×跨区 + 0.20×高扇出）+ 优化三条路径逻辑&quot;,
       SCEN_B, 0.12, 0.35, 0.20)</code></pre><p>运行 <code>python timing_budget.py</code>，本机实际输出如下：</p><pre><code>== 固定账 ==
  Tclk=5.000；Tco=0.350 + Tsu=0.080 + Tunc=0.180 = 0.610 ns
  数据预算 = 5.000 − 0.610 = 4.390 ns；目标余量 0.12 → 路径分配上限 4.270 ns
== 情景 A：初始预算（预留 = 0.12 + 0.10×跨区 + 0.06×高扇出） ==
  路径        逻辑估  布线估  预留  分配预算  实测逻辑  实测布线  实际slack  判定
  core_alu    2.70   1.26  0.12    4.08      2.70      1.45     +0.240   PASS
  core_dsp    2.60   1.44  0.22    4.26      2.60      1.80     -0.010   FAIL
  dsp_bram    2.85   1.13  0.12    4.10      2.85      1.30     +0.240   PASS
  bram_ddr    2.50   1.48  0.22    4.20      2.50      1.85     +0.040   FAIL
  io_core     2.90   1.15  0.18    4.23      2.95      1.35     +0.090   FAIL
  cfg_io      2.40   0.96  0.12    3.48      2.40      1.10     +0.890   PASS
  可分配上限 4.270 ns；预算余量最紧: core_dsp（+0.010 ns）；预算检查: PASS
  WNS=-0.010 ns，低于目标 0.12 的缺口合计 0.240 ns；未达标: core_dsp(-0.130), bram_ddr(-0.080), io_core(-0.030)
--------------------------------------------------------------
== 情景 B：提高预留（0.12 + 0.35×跨区 + 0.20×高扇出）+ 优化三条路径逻辑 ==
  路径        逻辑估  布线估  预留  分配预算  实测逻辑  实测布线  实际slack  判定
  core_alu    2.70   1.26  0.12    4.08      2.70      1.45     +0.240   PASS
  core_dsp    2.35   1.44  0.47    4.26      2.35      1.80     +0.240   PASS
  dsp_bram    2.85   1.13  0.12    4.10      2.85      1.30     +0.240   PASS
  bram_ddr    2.30   1.48  0.47    4.25      2.30      1.85     +0.240   PASS
  io_core     2.80   1.15  0.32    4.27      2.80      1.35     +0.240   PASS
  cfg_io      2.40   0.96  0.12    3.48      2.40      1.10     +0.890   PASS
  可分配上限 4.270 ns；预算余量最紧: io_core（+0.000 ns）；预算检查: PASS
  WNS=+0.240 ns，低于目标 0.12 的缺口合计 0.000 ns；未达标: 无
--------------------------------------------------------------</code></pre><p> 情景 A 的预算检查全部通过：最紧的 <code>core_dsp</code> 只差 0.010 ns。但实测回填后， <code>core_dsp</code> 布线从 1.44 ns 涨到 1.80 ns，余量 −0.010 ns；<code>bram_ddr</code> +0.040 ns、<code>io_core</code> +0.090 ns，都低于 0.12 ns 目标，缺口合计 0.240 ns。原因是 普通布线约超估算 15%，跨区与高扇出超得更多，0.22 ns 预留被 0.36 ns 超额吃穿。情景 B 把跨区 预留提到 0.35、高扇出提到 0.20，并将三条路径逻辑延迟各降 0.25/0.20/0.15 ns，实测 WNS 回到 +0.240 ns，六条路径全部达标。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 情景 A 与情景 B 的预算与实测对照（单位 ns；WNS 与缺口来自 Demo 实际输出）</caption><thead><tr><th>指标</th><th>情景 A：初始预算</th><th>情景 B：加预留并优化逻辑</th><th>读法</th></tr></thead><tbody><tr><td>路径分配上限</td><td>4.270</td><td>4.270</td><td>由 4.390 − 0.12 得到</td></tr><tr><td>预算检查</td><td>PASS（最紧 +0.010）</td><td>PASS（最紧 0.000）</td><td>预算不超上限，只是必要不充分</td></tr><tr><td>实测 WNS</td><td>−0.010</td><td>+0.240</td><td>预算必须用实测回填</td></tr><tr><td>低于 0.12 ns 的缺口</td><td>0.240（3 条）</td><td>0.000</td><td>缺口按目标余量而非 0 计</td></tr><tr><td>核心修正</td><td>—</td><td>跨区预留 0.10→0.35；高扇出 0.06→0.20；逻辑 −0.25/−0.20/−0.15</td><td>先修风险预留，再改逻辑</td></tr></tbody></table></div><h2 id="五、接口预算-最容易成为-两不管-的地带" tabindex="-1">五、接口预算：最容易成为“两不管”的地带 <a class="header-anchor" href="#五、接口预算-最容易成为-两不管-的地带" aria-label="Permalink to &quot;五、接口预算：最容易成为“两不管”的地带&quot;">​</a></h2><p> 接口预算要单独建条目。AXI/AXI4-Stream 这类带 valid/ready 的接口，除了数据路径的建立/保持， 还要给反压路径留预算：<code>ready</code> 从接收端回到发送端再影响输出寄存器，可能跨模块、跨区， 不能只按正向数据算。异步 FIFO/CDC 接口要区分同步路径与异步路径：异步路径用握手或格雷码 保证安全，不再套普通的建立检查；同步侧仍要按预算检查。IO 接口则把片内逻辑、输出寄存器、 IO 延迟与板级走线分成两侧预算，不能把板级飞行时间重复算进片内路径。 </p><p> 跨 SLR 接口要额外留预算：信号经 SLL 或 Laguna 跨 die，延迟与布线资源都与单 die 不同；把跨 SLR 当普通区域间路径算，会系统性低估实现延迟。接口预算表应写明起点、终点、是否跨区/跨 SLR、 是否经 FIFO/CDC、数据预算、预留、owner、回填结果与日期，避免“我这边够了，你那边没算”。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 预算中的重复扣减与漏算（按出现频率排列）</caption><thead><tr><th>问题</th><th>表现</th><th>后果</th><th>修正</th></tr></thead><tbody><tr><td>抖动重复扣</td><td>uncertainty 已含 jitter，input_delay 或 derate 又加一次</td><td>虚紧约束，推动无谓流水</td><td>列出每项来源，统一在一处扣减</td></tr><tr><td>接口无人认领</td><td>两端模块只报内部路径，接口预算为空</td><td>集成后突发违例</td><td>接口条目必须指定 owner 并双方签字</td></tr><tr><td>跨区/跨 SLR 未预留</td><td>按普通布线估算，未加风险附加</td><td>实现后延迟超估算 20%+</td><td>按跨度与历史超额设显式预留</td></tr><tr><td>板级与片内重复</td><td>input_delay 与片内预算都含板级飞行时间</td><td>一侧预算被重复吃掉</td><td>约定边界：input_delay 归板级，片内只算内部</td></tr><tr><td>保护带被当成余量</td><td>把目标余量与实际余量混为一谈</td><td>报“还有 0.12 ns”实际已违约</td><td>先扣目标余量，再比较预算与实测</td></tr></tbody></table></div><h2 id="六、集成签核流程-自上而下分-自下而上填" tabindex="-1">六、集成签核流程：自上而下分，自下而上填 <a class="header-anchor" href="#六、集成签核流程-自上而下分-自下而上填" aria-label="Permalink to &quot;六、集成签核流程：自上而下分，自下而上填&quot;">​</a></h2><p> 推荐的流程是：架构阶段定周期、固定扣减与目标余量，算出可分配上限；按模块/接口拆预算并写入 清单；模块实现后回填“实测 vs 预算”，偏差超过阈值（例如 15%）就触发复核；顶层集成时先看 预算账本，再看报告；最后用整芯片 WNS/TNS、路径级报告与跨区报告签核。签核报告里要同时有 “预算口径”“实测口径”与“偏差解释”，而不是只贴一张 WNS 截图。 </p><p> 预算也要有变更控制。频率、时钟方案、pblock、接口位宽或实现策略变化时，旧预算立即失效， 需要重新分配并通知所有 owner；不能一边改了跨区布局，一边沿用旧的跨区预留。临时降低目标余量 或提高预留，都应记录原因与到期条件。若某版本实在收敛不了，应明确是降频、改架构还是接受 风险并给出监控与回滚方案，而不是悄悄把保护带改成 0。 </p><div class="callout key"><div class="callout-title">预算签核要回答的三个问题</div><p> 第一，每个周期的钱花在哪里：固定扣减、逻辑、布线、预留与目标余量各占多少；第二，每条接口 由谁负责、实测超估算多少、是否还在预算内；第三，若把最高环温、最坏业务与拥塞考虑进来， 最紧的预算条目是否仍留有余量。回答不了这三点，WNS 为正也不能算集成完成。 </p></div><h2 id="七、失效反例-预算错法如何把收敛变成碰运气" tabindex="-1">七、失效反例：预算错法如何把收敛变成碰运气 <a class="header-anchor" href="#七、失效反例-预算错法如何把收敛变成碰运气" aria-label="Permalink to &quot;七、失效反例：预算错法如何把收敛变成碰运气&quot;">​</a></h2><p><strong>反例一：把目标余量当预算花掉。</strong>某项目算出的 4.39 ns 数据预算被全部拆给模块， 没有给 0.12 ns 保护带留位置；模块各自“刚好用满预算”，集成后 WNS 贴近 0，温度与电压一偏就 违例。修复是先从数据预算里扣掉目标余量，再分配；保护带不是“最后剩多少算多少”，而是事先 必须留出的预算。 </p><p><strong>反例二：跨区路径按普通路径估。</strong>某设计把一条从核心到 DDR 控制器的路径按 1.4 ns 布线估算分配，实际跨了两个 clock region 与一个 SLR 边界，布线到 1.85 ns，预算检查却通过。 修复是按跨度加风险预留，并在实现后用 report_design_analysis 回填超额系数；连续两个版本的 超额数据让模型落到 1.6–1.9 ns 区间，再分配就不会再“刚好通过、实测失败”。 </p><p><strong>反例三：模块签字、接口空白。</strong>模块 A 的签核报告写“WNS +0.20 ns”，模块 B 写 “WNS +0.18 ns”，两者之间的 64 位接口却没人算。集成后接口路径 −0.22 ns，双方都不认账。 修复是把接口预算列为独立条目，由顶层 owner 负责、A/B 共同确认；位宽或区域位置变化后重签。 </p><h2 id="八、检查清单-集成前把预算账平" tabindex="-1">八、检查清单：集成前把预算账平 <a class="header-anchor" href="#八、检查清单-集成前把预算账平" aria-label="Permalink to &quot;八、检查清单：集成前把预算账平&quot;">​</a></h2><ol class="steps"><li><b>算上限。</b>用目标周期减去 Tco、Tsu、Tunc 与目标余量，得到路径可分配上限，并写清数值来源。</li><li><b>列科目。</b>把路径拆成逻辑估算、布线估算、基础/跨区/高扇出预留，每项有 owner 与数据出处。</li><li><b>建接口条目。</b>每条跨模块接口、反压路径、CDC 同步侧与跨 SLR 路径单独建账，双方签字。</li><li><b>先跑预算检查。</b>所有路径预算不超上限；最紧条目的特征与历史超额是否匹配。</li><li><b>实测回填。</b>实现后用报告回填实测逻辑/布线/余量，偏差大的路径触发复核并更新预留系数。</li><li><b>看目标余量。</b>签核按“实测余量 − 目标余量”判断；缺口与 WNS 一起汇报，不只看是否为负。</li><li><b>管变更。</b>频率、时钟、pblock、接口或实现策略变化后重分预算；临时例外有到期与回滚条件。</li><li><b>归档口径。</b>预算表、实测报告、偏差解释与工具版本绑定存档；下一次集成先对照上一版回填数据。</li></ol><p> 时序预算的本质，是把“整芯片能不能跑 200 MHz”翻译成每一条路径、每一个接口的具体数字和责任。 相关阅读：周期拆分与报告口径见 <a href="/fpga/05-timing-physical/sta-basics.html">静态时序分析</a>； 收敛的五层定位见 <a href="/fpga/05-timing-physical/timing-closure.html">时序收敛方法</a>； 板级 IO 预算见 <a href="/fpga/05-timing-physical/board-timing-budget.html">板级时序预算</a>； 跨区与布局见 <a href="/fpga/05-timing-physical/floorplan-congestion.html">Floorplan、布局与拥塞</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>UltraFast Design Methodology Guide for FPGAs and SoCs</em> (UG949)</strong>：时序预算、早期规划、收敛流程与增量实现方法学；具体数值与流程以项目及工具版本为准。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Using Constraints</em> (UG903)</strong>：周期、时钟不确定度、IO 延迟与例外的约束口径；预算表中的固定扣减要与实际约束一致。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Design Analysis and Closure Techniques</em> (UG906)</strong>：路径级时序、QoR、跨区与拥塞分析，用于实测回填与偏差解释。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Implementation</em> (UG904)</strong>：布局布线、phys_opt 与实现策略对路径延迟的影响；作为风险预留与优化的依据。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Tcl Command Reference Guide</em> (UG835)</strong>：report_timing、report_timing_summary、report_design_analysis 等报告命令及字段。</li><li><strong>[B] Intel/Altera, <em>Quartus Prime Pro Edition User Guide: Timing Analyzer</em></strong>：周期、时钟不确定度、IO 延迟与 Fmax 口径；与 Vivado 的预算科目命名不同。</li><li><strong>[C] J. Bhasker, Rakesh Chadha, <em>Static Timing Analysis for Nanometer Designs</em>（Springer）</strong>：setup/hold、时钟不确定度与多周期约束的教材参考。</li><li><strong>[D] 工程经验与构造算例</strong>：200 MHz 口径、6 条路径、估算/实测延迟与情景 A/B 结果均为教学构造，由本机 Python 脚本生成；不构成任何器件、板卡或项目的时序签核结论。</li></ul><p> 截至 2026-12，时序约束、报告字段与实现行为以 AMD/Xilinx、Intel/Altera 对应版本官方文档为准。 本文的预算数字与“普通布线超 15%、跨区超 25%”等比例来自教学假设，实际超额分布须用自身历史 版本回填；Tco/Tsu/Tunc、跨 SLR 预留与目标余量由器件库、约束与项目签核规范确定。预算账本 不能替代布局布线后的 STA、IO 预算、CDC 检查与板级实测；预算通过不等于时序收敛。 </p>`,38)])])}const g=n(d,[["render",s]]);export{h as __pageData,g as default};
