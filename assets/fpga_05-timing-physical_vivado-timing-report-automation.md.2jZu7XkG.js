import{_ as e,o,c as r,a6 as n}from"./chunks/framework.CQJJZeXE.js";const _=JSON.parse('{"title":"Vivado 时序报告自动分析：Tcl、关键路径聚类与修复建议","description":"把 report_timing 的文本输出变成可汇总的路径表：用 Tcl 导出、Python 解析，按路径组、逻辑级数、布线占比聚类并映射修复动作；附可运行聚类 Demo 与失败反例。","frontmatter":{"title":"Vivado 时序报告自动分析：Tcl、关键路径聚类与修复建议","description":"把 report_timing 的文本输出变成可汇总的路径表：用 Tcl 导出、Python 解析，按路径组、逻辑级数、布线占比聚类并映射修复动作；附可运行聚类 Demo 与失败反例。","outline":[2,3]},"headers":[],"relativePath":"fpga/05-timing-physical/vivado-timing-report-automation.md","filePath":"fpga/05-timing-physical/vivado-timing-report-automation.md","lastUpdated":1798114082000}'),a={name:"fpga/05-timing-physical/vivado-timing-report-automation.md"};function d(i,t,s,l,c,u){return o(),r("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">FPGA · 05 时序与物理 · 时序分析</div><h1>Vivado 时序报告自动分析：Tcl、关键路径聚类与修复建议</h1><p class="doc-lead"> 时序报告最难的不是看一条路径，而是从上万条路径里判断“先修哪一类”。人工翻 <code>report_timing</code> 容易只盯 WNS 最差的一条，修完又冒出另一条；按路径组、逻辑级数与布线占比聚类，才能把零散违例变成可执行的修复顺序。本文给出报告导出方式、字段口径、可运行的 Python 聚类 Demo，以及从报告回到 RTL、约束与布局的处置建议。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-TIM-AUTO</span><span class="chip">维度：静态时序分析与收敛</span><span class="chip">适用：Vivado 实现的 setup/hold 报告后处理</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-修掉最差路径-tns-几乎没动" tabindex="-1">工程现场：修掉最差路径，TNS 几乎没动 <a class="header-anchor" href="#工程现场-修掉最差路径-tns-几乎没动" aria-label="Permalink to &quot;工程现场：修掉最差路径，TNS 几乎没动&quot;">​</a></h2><p> 一个 200 MHz 的采集控制设计在实现后出现 37 条 setup 违例，WNS 为 -1.234 ns，TNS 为 -4.387 ns。工程师打开 <code>report_timing</code>，看到最差路径在 <code>u_core</code> 的一个 14 级组合逻辑上，花了两天插入流水，WNS 回到 -0.61 ns。但下一次实现后，TNS 仍为负，违例端点数反而增加到 51 条，另一个时钟域 <code>clk_ddr</code> 的违例浮出水面。 </p><p> 问题在于修复顺序来自“最差的一条路径”，而不是“贡献最大的那一类路径”。37 条违例里 4 条来自 <code>clk_core</code> 的高逻辑级数组合，拖走 -2.885 ns 的 TNS；另 2 条来自 <code>clk_ddr</code> 的长布线，单独贡献 -1.427 ns。只修最差一条，等于只动了第一类中的一条，其他路径仍在原地。更糟的是，为了赶进度，报告只导出了 <code>-max_paths 10</code>，真正造成 TNS 的路径根本没进入视线。 </p><div class="callout key"><div class="callout-title">看时序先看分布，再看最差</div><p> WNS 告诉你“最坏能坏到哪”，TNS 与违例端点数告诉你“整体还差多少”，路径组与逻辑级数告诉你“问题属于哪一类”。三者缺一，修复就会沦为打地鼠。自动分析的价值不是替代人判断，而是把全量路径按可处置的类别摊开，让每次改动都能对应到类别与验收指标。 </p></div><h2 id="报告从哪里来-tcl-导出与字段口径" tabindex="-1">报告从哪里来：Tcl 导出与字段口径 <a class="header-anchor" href="#报告从哪里来-tcl-导出与字段口径" aria-label="Permalink to &quot;报告从哪里来：Tcl 导出与字段口径&quot;">​</a></h2><p> Vivado 的 <code>report_timing</code> 输出逐条路径的详细延迟分解，适合定位具体逻辑；<code>report_timing_summary</code> 给出按路径组的 WNS、TNS、违例端点数与时钟交互摘要，适合做整体判断。两者要一起用：摘要负责“还差多少”，逐路径报告负责“为什么差”。导出时建议显式指定路径类型（setup/hold）、路径组与最大路径数，并按路径组分别导出，避免不同时钟域互相挤占 <code>-max_paths</code> 名额。 </p><p> 下面是一个导出脚本骨架，在 Vivado Tcl Console 或 <code>vivado -mode batch -source</code> 中执行；本机没有 Vivado，未实际运行。它先写全量摘要，再按每个时钟导出最多 500 条 setup 路径，最后导出设计复杂度与工具建议，供后续聚类与交叉验证。命令选项以所用 Vivado 版本为准，例如 <code>report_qor_suggestions</code> 的可用性与参数在不同版本中可能不同。 </p><pre><code># export_timing.tcl —— Vivado 时序报告导出骨架（示意，未在本机执行）
set outdir reports/timing
file mkdir $outdir

# 1) 全量摘要：WNS / TNS / 违例端点数 / 时钟交互
report_timing_summary -delay_type min_max -max_paths 10 \\
  -file $outdir/timing_summary.rpt

# 2) 每个时钟组导出多条 setup 路径，供聚类
foreach grp [get_clocks *] {
  set gname [get_property NAME $grp]
  report_timing -group $gname -delay_type max -max_paths 500 -nworst 1 \\
    -path_type full_clock_expanded -file $outdir/setup_$gname.rpt
}

# 3) 复杂度与工具建议，用来交叉验证聚类结论
report_design_analysis -file $outdir/design_analysis.rpt
report_qor_suggestions -file $outdir/qor_suggestions.rpt

puts &quot;TIMING_REPORTS=$outdir&quot;</code></pre><p> 也可以用 <code>get_timing_paths</code> 在 Tcl 里取路径对象并写 CSV，字段更稳定、便于机器处理，但属性名与可选字段随版本变化，需要先用 <code>report_property</code> 核对。文本报告的好处是任何版本都能生成、便于人工回看；坏处是格式可能随版本调整，所以解析器要按字段名而不是固定列号取值，并在字段缺失时显式报错。 </p><div class="table-wrap"><table class="data"><caption>表 1 · Vivado 时序信息导出方式对比</caption><thead><tr><th>方式</th><th>主要命令</th><th>内容</th><th>适用</th><th>注意</th></tr></thead><tbody><tr><td>逐路径文本</td><td><code>report_timing -max_paths N -nworst 1</code></td><td>Slack、Source/Destination、逻辑级数、延迟分解</td><td>定位最差路径与聚类输入</td><td><code>-max_paths</code> 太小会漏掉 TNS 贡献者</td></tr><tr><td>时序摘要</td><td><code>report_timing_summary</code></td><td>WNS/TNS、违例端点数、时钟交互、hold 摘要</td><td>整体收敛判断与回归对比</td><td>摘要为全量，逐路径为抽样，两者需对齐口径</td></tr><tr><td>Tcl 路径对象</td><td><code>get_timing_paths</code> + <code>get_property</code></td><td>可脚本化输出 CSV/JSON</td><td>CI 自动汇总</td><td>属性名随版本变化，先 <code>report_property</code> 核对</td></tr><tr><td>设计复杂度</td><td><code>report_design_analysis</code></td><td>逻辑级数分布、拥塞、复杂度指标</td><td>交叉验证“逻辑多还是布线多”</td><td>选项与输出随版本变化</td></tr><tr><td>QoR 建议</td><td><code>report_qor_suggestions</code></td><td>工具基于当前结果的优化建议</td><td>补充修复候选</td><td>建议需结合设计语义判断，不能盲从</td></tr><tr><td>hold 报告</td><td><code>report_timing -delay_type min</code></td><td>hold 违例与最短路径</td><td>hold 修复</td><td>与 setup 的修复手段不同，不要混用聚类规则</td></tr></tbody></table></div><div class="table-wrap"><table class="data"><caption>表 2 · 逐路径报告字段与聚类口径（适用：setup 分析，单位 ns）</caption><thead><tr><th>字段</th><th>含义</th><th>聚类用途</th><th>常见误读</th></tr></thead><tbody><tr><td>Slack</td><td>要求时间减到达时间，负值为违例</td><td>WNS、TNS、优先级排序</td><td>只看最差值，不看累计 TNS</td></tr><tr><td>Path Group</td><td>报告归属的路径组，通常按捕获时钟划分</td><td>按时钟域分组</td><td>把跨时钟路径直接归入同名时钟域</td></tr><tr><td>Path Type</td><td>Setup（Max）或 Hold（Min），含工艺角说明</td><td>区分 setup 与 hold</td><td>把 hold 违例套用 setup 的流水线修法</td></tr><tr><td>Requirement</td><td>该路径的建立/保持要求</td><td>判断是周期紧还是延迟大</td><td>忽略时钟周期差异直接横比延迟</td></tr><tr><td>Data Path Delay</td><td>数据路径总延迟，可拆为 logic 与 route</td><td>计算布线占比</td><td>把 logic 与 route 百分比当固定阈值</td></tr><tr><td>Logic Levels</td><td>数据路径上的组合逻辑级数</td><td>按 1–5、6–10、11–15、16+ 分桶</td><td>把 CARRY8 等进位链当普通 LUT 级数</td></tr><tr><td>Source / Destination</td><td>起点与终点引脚</td><td>定位模块与共同端点</td><td>只看终点模块，忽略共同的起点寄存器</td></tr></tbody></table></div><h2 id="聚类维度-把-哪都慢-拆成可处置的几类" tabindex="-1">聚类维度：把“哪都慢”拆成可处置的几类 <a class="header-anchor" href="#聚类维度-把-哪都慢-拆成可处置的几类" aria-label="Permalink to &quot;聚类维度：把“哪都慢”拆成可处置的几类&quot;">​</a></h2><p> 聚类不是为了画漂亮的图，而是为了映射到不同的修复动作。第一维是路径组：不同时钟域的约束、周期与物理位置差异很大，混在一起算平均没有意义。第二维是逻辑级数：级数高的路径通常指向组合逻辑过深、多路选择器过宽或缺少流水；级数低但延迟大的路径往往指向布局、布线、高扇出或跨区域。第三维是布线占比，即 route / (logic + route)，用来区分“算得深”和“拉得远”。 </p><p> 一个实用的分桶是逻辑级数 1–5、6–10、11–15、16+，再叠加布线占比：≥70% 且级数 ≤6 视为“布局/布线优先”；级数 ≥10 且布线占比 ≥55% 视为“逻辑级数优先，同时查高扇出”；级数 ≥10 但布线占比低，则先做重定时或插流水。阈值没有普适值，应该用自己项目的历史收敛记录校准；它们只是帮助排序的启发式，不是签核规则。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 聚类特征与首选修复动作（启发式，需结合 design_analysis 验证）</caption><thead><tr><th>聚类特征</th><th>典型原因</th><th>先做什么</th><th>验证方式</th></tr></thead><tbody><tr><td>级数 ≥ 10，布线占比 55%–70%</td><td>组合逻辑深、扇出大、路径经过多级选择</td><td>重定时、拆流水、缩小组合深度；检查高扇出复制</td><td>看该组 TNS 与逻辑级数分布是否下降</td></tr><tr><td>级数 ≤ 6，布线占比 ≥ 70%</td><td>引脚/宏单元布局远、跨 SLR、拥塞</td><td>查 pblock、LOC、跨区域约束与拥塞；考虑复制或换布局</td><td>看 route 延迟是否下降、拥塞是否缓解</td></tr><tr><td>级数低、同一起点扇出高</td><td>控制信号扇出到大量寄存器</td><td>复制寄存器、加流水级、限制扇出</td><td>看起点到终点路径分布与扇出报告</td></tr><tr><td>同组多条路径共享终点</td><td>终点前的合并逻辑或输入寄存器受限</td><td>先修公共尾段（mux、进位链）或拆分终点</td><td>看同终点路径数与 TNS 集中度</td></tr><tr><td>单一组数值异常好或差</td><td>约束错误、漏约束、时钟定义不对</td><td>先核 SDC、时钟不确定性、false path 与异步组</td><td>去掉例外重跑对比，检查时钟交互</td></tr><tr><td>Hold 负裕量</td><td>同沿路径过短、时钟偏斜</td><td>延迟插入、布局调整、检查同沿约束</td><td>单独看 min 报告，避免与 setup 混修</td></tr></tbody></table></div><h2 id="可运行-demo-把-report-timing-文本变成聚类与修复优先级" tabindex="-1">可运行 Demo：把 report_timing 文本变成聚类与修复优先级 <a class="header-anchor" href="#可运行-demo-把-report-timing-文本变成聚类与修复优先级" aria-label="Permalink to &quot;可运行 Demo：把 report_timing 文本变成聚类与修复优先级&quot;">​</a></h2><p> 下面的 Python 脚本读取 10 条构造的 <code>report_timing</code> 文本块（3 个路径组、含 setup 违例与满足路径），解析出 Slack、路径组、逻辑级数、logic/route 延迟，按“路径组 × 逻辑级数桶”聚类，输出 WNS、TNS、组内 TNS 排名、布线占比和修复建议。两组输入数值为教学构造，不是真实 Vivado 报告；解析与聚类逻辑可直接换成真实报告。脚本在 Python 3 下运行，无第三方依赖。 </p><pre><code># timing_cluster.py —— Vivado report_timing 文本聚类与修复建议（构造样例）
import re

SAMPLE = &quot;&quot;&quot;
Slack (VIOLATED) :        -1.234ns  (required time - arrival time)
  Source:                 u_core/u_pipe_acc_reg/C
  Destination:            u_core/u_ctrl_reg/D
  Path Group:             clk_core
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        6.380ns  (logic 2.400ns (37.618%)  route 3.980ns (62.382%))
  Logic Levels:           14  (CARRY8=4 LUT6=8 MUXF7=2)

Slack (VIOLATED) :        -0.842ns  (required time - arrival time)
  Source:                 u_core/u_pipe_acc_reg/C
  Destination:            u_core/u_axis_reg/D
  Path Group:             clk_core
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        5.988ns  (logic 2.200ns (36.740%)  route 3.788ns (63.260%))
  Logic Levels:           13  (CARRY8=4 LUT6=7 MUXF7=2)

Slack (VIOLATED) :        -0.611ns  (required time - arrival time)
  Source:                 u_core/u_skid_reg/C
  Destination:            u_core/u_dma_req_reg/D
  Path Group:             clk_core
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        5.758ns  (logic 1.900ns (32.998%)  route 3.858ns (67.002%))
  Logic Levels:           12  (CARRY8=3 LUT6=7 MUXF7=2)

Slack (VIOLATED) :        -0.198ns  (required time - arrival time)
  Source:                 u_core/u_stat_reg/C
  Destination:            u_core/u_irq_reg/D
  Path Group:             clk_core
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        5.344ns  (logic 1.800ns (33.682%)  route 3.544ns (66.318%))
  Logic Levels:           11  (CARRY8=3 LUT6=6 MUXF7=2)

Slack (MET) :             0.042ns  (required time - arrival time)
  Source:                 u_core/u_stat_reg/C
  Destination:            u_core/u_led_reg/D
  Path Group:             clk_core
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        4.820ns  (logic 1.300ns (26.971%)  route 3.520ns (73.029%))
  Logic Levels:           8  (LUT6=6 MUXF7=2)

Slack (VIOLATED) :        -1.105ns  (required time - arrival time)
  Source:                 u_ddr/u_rd_fifo_reg/C
  Destination:            u_ddr/u_rd_data_reg/D
  Path Group:             clk_ddr
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        6.250ns  (logic 1.250ns (20.000%)  route 5.000ns (80.000%))
  Logic Levels:           5  (CARRY8=1 LUT6=3 MUXF7=1)

Slack (VIOLATED) :        -0.322ns  (required time - arrival time)
  Source:                 u_ddr/u_wr_ptr_reg/C
  Destination:            u_ddr/u_wr_data_reg/D
  Path Group:             clk_ddr
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        5.468ns  (logic 1.100ns (20.118%)  route 4.368ns (79.882%))
  Logic Levels:           4  (CARRY8=1 LUT6=2 MUXF7=1)

Slack (MET) :             0.210ns  (required time - arrival time)
  Source:                 u_ddr/u_wr_ptr_reg/C
  Destination:            u_ddr/u_wr_flag_reg/D
  Path Group:             clk_ddr
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        4.940ns  (logic 1.050ns (21.255%)  route 3.890ns (78.745%))
  Logic Levels:           4  (CARRY8=1 LUT6=2 MUXF7=1)

Slack (VIOLATED) :        -0.075ns  (required time - arrival time)
  Source:                 u_aux/u_sync_reg/C
  Destination:            u_aux/u_cfg_reg/D
  Path Group:             clk_aux
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        5.221ns  (logic 0.700ns (13.407%)  route 4.521ns (86.593%))
  Logic Levels:           3  (LUT6=2 MUXF7=1)

Slack (MET) :             0.520ns  (required time - arrival time)
  Source:                 u_aux/u_sync_reg/C
  Destination:            u_aux/u_ack_reg/D
  Path Group:             clk_aux
  Path Type:              Setup (Max at Slow Process Corner)
  Requirement:            5.000ns
  Data Path Delay:        4.560ns  (logic 0.650ns (14.254%)  route 3.910ns (85.746%))
  Logic Levels:           2  (LUT6=2)
&quot;&quot;&quot;


def parse_paths(text):
    paths = []
    for block in re.split(r&quot;(?=^Slack \\()&quot;, text, flags=re.M):
        m = re.search(r&quot;^Slack \\((VIOLATED|MET)\\)\\s*:\\s*(-?[\\d.]+)ns&quot;, block, re.M)
        if not m:
            continue
        def field(pat, block=block):
            mm = re.search(pat, block, re.M)
            return mm.group(1) if mm else &quot;&quot;
        delay = re.search(r&quot;Data Path Delay:\\s+([\\d.]+)ns\\s+\\(logic\\s+([\\d.]+)ns.*?route\\s+([\\d.]+)ns&quot;, block)
        paths.append({
            &quot;status&quot;: m.group(1), &quot;slack&quot;: float(m.group(2)),
            &quot;source&quot;: field(r&quot;^\\s*Source:\\s+(\\S+)&quot;, block),
            &quot;dest&quot;: field(r&quot;^\\s*Destination:\\s+(\\S+)&quot;, block),
            &quot;group&quot;: field(r&quot;^\\s*Path Group:\\s+(\\S+)&quot;, block),
            &quot;levels&quot;: int(field(r&quot;^\\s*Logic Levels:\\s+(\\d+)&quot;, block) or 0),
            &quot;logic&quot;: float(delay.group(2)) if delay else 0.0,
            &quot;route&quot;: float(delay.group(3)) if delay else 0.0,
        })
    return paths


def bucket(levels):
    for lo, hi in ((1, 5), (6, 10), (11, 15), (16, 99)):
        if lo &lt;= levels &lt;= hi:
            return f&quot;{lo}-{hi}&quot; if hi &lt; 99 else &quot;16+&quot;
    return &quot;0&quot;


paths = parse_paths(SAMPLE)
viol = [p for p in paths if p[&quot;slack&quot;] &lt; 0]
wns = min(p[&quot;slack&quot;] for p in paths)
tns = sum(p[&quot;slack&quot;] for p in viol)
print(f&quot;paths={len(paths)} violating={len(viol)} WNS={wns:.3f} ns TNS={tns:.3f} ns&quot;)

clusters = {}
for p in viol:
    key = (p[&quot;group&quot;], bucket(p[&quot;levels&quot;]))
    clusters.setdefault(key, []).append(p)

def advice(route_share, avg_levels):
    if route_share &gt;= 70 and avg_levels &lt;= 6:
        return &quot;布局/物理约束优先：查 pblock、跨 SLR、引脚 LOC 与高扇出&quot;
    if avg_levels &gt;= 10 and route_share &gt;= 55:
        return &quot;先降逻辑级数：重定时/拆流水，再复跑布局；查高扇出&quot;
    if avg_levels &gt;= 10:
        return &quot;逻辑级数为主：插流水或重定时，减少组合深度&quot;
    if route_share &gt;= 60:
        return &quot;布线为主：查布局拥塞与跨区域路径&quot;
    return &quot;核查约束：时钟不确定性、例外与时钟偏斜&quot;

rows = []
for (group, bkt), ps in clusters.items():
    c_tns = sum(p[&quot;slack&quot;] for p in ps)
    share = 100 * sum(p[&quot;route&quot;] for p in ps) / sum(p[&quot;logic&quot;] + p[&quot;route&quot;] for p in ps)
    avg_lv = sum(p[&quot;levels&quot;] for p in ps) / len(ps)
    rows.append({&quot;group&quot;: group, &quot;bucket&quot;: bkt, &quot;n&quot;: len(ps),
                 &quot;wns&quot;: min(p[&quot;slack&quot;] for p in ps), &quot;tns&quot;: c_tns,
                 &quot;avg_lv&quot;: avg_lv, &quot;share&quot;: share, &quot;advice&quot;: advice(share, avg_lv)})

for i, r in enumerate(sorted(rows, key=lambda r: r[&quot;tns&quot;]), 1):
    print(f&quot;[{i}] {r[&#39;group&#39;]} | levels {r[&#39;bucket&#39;]} | n={r[&#39;n&#39;]} | &quot;
          f&quot;WNS={r[&#39;wns&#39;]:.3f} TNS={r[&#39;tns&#39;]:.3f} | route={r[&#39;share&#39;]:.1f}% | {r[&#39;advice&#39;]}&quot;)

print(&quot;top paths:&quot;)
for p in sorted(viol, key=lambda p: p[&quot;slack&quot;])[:3]:
    print(f&quot;  {p[&#39;slack&#39;]:.3f} ns {p[&#39;group&#39;]} L{p[&#39;levels&#39;]} &quot;
          f&quot;{p[&#39;source&#39;]} -&gt; {p[&#39;dest&#39;]} (route {p[&#39;route&#39;]:.2f} ns)&quot;)</code></pre><p> 用 <code>python timing_cluster.py</code> 运行，本机实际输出如下： </p><pre><code>paths=10 violating=7 WNS=-1.234 ns TNS=-4.387 ns
[1] clk_core | levels 11-15 | n=4 | WNS=-1.234 TNS=-2.885 | route=64.6% | 先降逻辑级数：重定时/拆流水，再复跑布局；查高扇出
[2] clk_ddr | levels 1-5 | n=2 | WNS=-1.105 TNS=-1.427 | route=79.9% | 布局/物理约束优先：查 pblock、跨 SLR、引脚 LOC 与高扇出
[3] clk_aux | levels 1-5 | n=1 | WNS=-0.075 TNS=-0.075 | route=86.6% | 布局/物理约束优先：查 pblock、跨 SLR、引脚 LOC 与高扇出
top paths:
  -1.234 ns clk_core L14 u_core/u_pipe_acc_reg/C -&gt; u_core/u_ctrl_reg/D (route 3.98 ns)
  -1.105 ns clk_ddr L5 u_ddr/u_rd_fifo_reg/C -&gt; u_ddr/u_rd_data_reg/D (route 5.00 ns)
  -0.842 ns clk_core L13 u_core/u_pipe_acc_reg/C -&gt; u_core/u_axis_reg/D (route 3.79 ns)</code></pre><p> 读这份输出要抓三点。第一，总体缺口是 <code>TNS=-4.387 ns</code>，其中 <code>clk_core</code> 占 -2.885 ns，<code>clk_ddr</code> 占 -1.427 ns；只修 <code>clk_core</code> 最差的 -1.234 ns 路径，不可能把 TNS 拉正。第二，<code>clk_core</code> 的 4 条违例集中在 11–15 级、布线占比 64.6%，提示需要同时处理逻辑级数与高扇出；<code>clk_ddr</code> 只有 4–5 级却有 79.9% 的延迟在布线，优先查布局、MIG 引脚位置与拥塞，而不是继续加流水。第三，<code>clk_aux</code> 只有 1 条 -0.075 ns 的小违例、布线占比 86.6%，应先确认约束与时钟关系，不要急着改 RTL。 </p><div class="callout tip"><div class="callout-title">把建议当假设，不当结论</div><p> 聚类给出的是“先查什么”，不是“一定是这个原因”。若 <code>clk_ddr</code> 的布线占比高，可能是跨 SLR、引脚 LOC 不当，也可能是时钟树或拥塞；需用 <code>report_design_analysis</code>、拥塞与布局视图交叉验证。修复后按同一套字段重跑并对比 WNS、TNS、违例端点数与组内分布，才能证明改动有效。 </p></div><h2 id="修复顺序与回退-从-rtl-到布局到约束" tabindex="-1">修复顺序与回退：从 RTL 到布局到约束 <a class="header-anchor" href="#修复顺序与回退-从-rtl-到布局到约束" aria-label="Permalink to &quot;修复顺序与回退：从 RTL 到布局到约束&quot;">​</a></h2><p> 修复顺序建议先排除约束问题，再动 RTL 与布局。先核对时钟定义、周期、不确定性、输入输出延迟与例外；如果某个组的唯一违例只是 0.075 ns，且级数很低、路径跨域，很可能是约束或时钟关系没有写清。去掉可疑例外重跑一次，确认问题是否真实存在，比直接改 RTL 更快也更安全。 </p><p> 确认真实违例后，按聚类排序处理：逻辑级数高的组做重定时、拆流水、缩小组合深度、检查高扇出；布线占比高的组先看布局与物理约束，包括 pblock、跨 SLR 分配、MIG/引脚 LOC、时钟区域与拥塞。每改一处，都重新导出同一组报告，对比 WNS、TNS、违例端点数与资源占用；不要同时改 RTL、约束与布局，否则无法判断哪一项起了作用。hold 违例单独处理，常见手段是延迟插入与布局调整，不要用 setup 的流水线思路硬套。 </p><p> 最后是回退与锁定。每次改动保存报告摘要、TNS 变化与关键路径截图/表，确认改善来自目标类别而不是“挪走了别的违例”；当 WNS 与 TNS 同时满足目标且没有新增违例组时，才冻结这一版约束与实现策略。资源与拥塞的清理见 <a href="/fpga/05-timing-physical/drc-utilization-cleanup.html">DRC、利用率与布线清理</a>，时序例外的基础见 <a href="/fpga/05-timing-physical/timing-exceptions.html">时序例外</a>，整体收敛方法见 <a href="/fpga/05-timing-physical/timing-closure.html">时序收敛</a>。 </p><h2 id="报告之外-静态时序、温度与实测的边界" tabindex="-1">报告之外：静态时序、温度与实测的边界 <a class="header-anchor" href="#报告之外-静态时序、温度与实测的边界" aria-label="Permalink to &quot;报告之外：静态时序、温度与实测的边界&quot;">​</a></h2><p> 报告上的 slack 是工具在给定约束、工艺角与布线结果下算出的数字。板级时钟抖动、电源纹波、温度漂移与器件老化不会全部体现在单次报告中；如果约束里的 uncertainty 设得过松，静态报告“全绿”也可能在实测中出错。因此时序收敛之后还要做板级验证：用 ILA 或逻辑分析抓关键握手与时钟使能，观察最差温度与电压条件下的误码、丢包或超时，并把实测现象回写到约束与设计余量里。 </p><p> 同样要记住，静态时序分析不会证明 CDC、复位释放与异步接口正确。被 <code>set_false_path</code> 或 <code>set_clock_groups</code> 排除的路径不会出现在违例列表里；如果例外写得过宽，报告会安静地漏掉真实问题。每次看到“TNS 为 0”，都应顺手核对例外清单与 CDC 报告，而不是直接签核。相关检查见 <a href="/fpga/05-timing-physical/timing-exceptions.html">时序例外</a> 与 <a href="/fpga/02-hdl/cdc.html">跨时钟域设计</a>。 </p><h2 id="失效反例-wns-改善了-tns-却变差了" tabindex="-1">失效反例：WNS 改善了，TNS 却变差了 <a class="header-anchor" href="#失效反例-wns-改善了-tns-却变差了" aria-label="Permalink to &quot;失效反例：WNS 改善了，TNS 却变差了&quot;">​</a></h2><p><strong>现象：</strong>一个设计的 <code>report_timing -max_paths 10</code> 显示 WNS 从 -1.234 ns 改善到 -0.611 ns，团队判断“收敛趋势良好”；但 <code>report_timing_summary</code> 显示 TNS 从 -4.387 ns 恶化到 -5.87 ns，违例端点数从 37 增至 51，且新增了 1 个时钟组的违例。继续推进两轮后，报告仍只剩 10 条路径，问题却越修越多。 </p><p><strong>根因：</strong>验证只看固定 10 条最差路径，既没有按路径组导出，也没有看全量 TNS 与违例端点数。第一轮插入流水只修掉了 <code>u_core</code> 最差的 1 条路径，却因为新增寄存器改变了布局，使 <code>clk_ddr</code> 的布线更长、出现新违例；这些路径在 <code>-max_paths 10</code> 之外，直到 TNS 恶化才暴露。同时，团队没有按“路径组 × 逻辑级数”聚类，无法判断哪类改动才真正减少总缺口。 </p><p><strong>验证：</strong>用 <code>report_timing_summary</code> 对比改动前后的 WNS、TNS、违例端点数；按组导出 <code>-max_paths 500 -nworst 1</code> 的路径并聚类，确认 <code>clk_ddr</code> 的 TNS 与新增违例来自布局变化；回退该次流水改动后，<code>clk_ddr</code> 违例消失，证明是副作用而非原有问题。三项证据一致后，再按“先 <code>clk_core</code> 逻辑级数、后 <code>clk_ddr</code> 布局”的顺序分步修复。 </p><p><strong>对策：</strong>把 WNS、TNS、违例端点数、组内 TNS 与逻辑级数分布作为每次实现的固定报告项；导出路径数按组设置下限，不用全局 10 条；每次改动只针对一个聚类，并保留回退点。CI 中可让脚本比较前后两次报告，若 TNS 变差或新增违例组则直接拒绝；相关自动化参见 <a href="/fpga/05-timing-physical/vivado-timing-report-automation.html">Vivado 时序报告自动分析</a> 与 <a href="/fpga/04-altera/quartus-tcl-automation.html">Quartus Tcl 自动化</a>。 </p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><b>先导全量摘要：</b>WNS、TNS、违例端点数与时钟交互必须来自 <code>report_timing_summary</code>，不要从抽样路径反推。</li><li><b>按组导出路径：</b>每个时钟组至少导出 500 条 setup 路径（<code>-nworst 1</code>），跨时钟路径单独确认。</li><li><b>解析字段而非列号：</b>按字段名提取 Slack、Path Group、Logic Levels、logic/route 延迟；缺失字段显式报错。</li><li><b>先核约束：</b>查时钟周期、不确定性、输入输出延迟、false path 与异步组；低逻辑级数的小违例优先怀疑约束。</li><li><b>按聚类排序：</b>先处理 TNS 贡献大且可修的组合，再处理少量残余；不要只按 WNS 排序。</li><li><b>逻辑与布线分开：</b>级数高先重定时/拆流水；级数低而布线占比高先查布局、pblock、跨 SLR 与拥塞。</li><li><b>一次只改一类：</b>每轮记录改动、WNS、TNS、违例端点数与资源变化；TNS 恶化即回退。</li><li><b>hold 单独分析：</b>用 <code>-delay_type min</code> 报告与专用阈值，不与 setup 混在同一张聚类表。</li><li><b>固化口径：</b>归档报告、Tcl 命令、约束版本与工具版本；比较不同工具版本时注明差异。</li></ol><p> 相关阅读：STA 基础与时钟建模见 <a href="/fpga/05-timing-physical/sta-basics.html">静态时序分析基础</a>；布线拥塞与物理约束见 <a href="/fpga/05-timing-physical/floorplan-congestion.html">Floorplan 与拥塞</a>；约束写法见 <a href="/fpga/02-hdl/timing-constraints-sdc.html">时序约束与 SDC</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Design Analysis and Closure Techniques</em> (UG906)</strong>：<code>report_timing</code>、<code>report_timing_summary</code>、<code>get_timing_paths</code>、WNS/TNS、路径组字段与 QoR 建议的官方说明；以所用 Vivado 版本为准。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite Tcl Command Reference Guide</em> (UG835)</strong>：<code>report_timing</code>、<code>report_design_analysis</code>、<code>report_qor_suggestions</code> 等命令的参数与输出说明。</li><li><strong>[A] AMD/Xilinx, <em>UltraFast Design Methodology Guide for FPGAs and SoCs</em> (UG949)</strong>：时序收敛流程、逻辑级数、拥塞与布局规划的方法学依据。</li><li><strong>[B] AMD/Xilinx, <em>Vivado Design Suite User Guide: Implementation</em> (UG904)</strong>：实现阶段对布局、布线、拥塞与重定时的影响。</li><li><strong>[B] AMD/Xilinx, <em>Vivado Design Suite User Guide: Synthesis</em> (UG901)</strong>：重定时、流水线寄存器与综合属性对逻辑级数的影响。</li><li><strong>[C] 静态时序分析与数字集成电路教材（如 J. Bhasker、Rakesh Chadha, <em>Static Timing Analysis for Nanometer Designs</em>）</strong>：setup/hold、时钟偏斜与路径延迟分解的理论基础。</li><li><strong>[D] 工程经验与构造算例</strong>：开篇与失效反例为教学构造；Demo 的 10 条路径与 WNS/TNS 数值为构造样例，Python 输出为本机实际运行结果，不代表任何真实实现的时序数据；阈值属启发式，须按项目校准。</li></ul><p> 截至 2026-12，Vivado 报告格式、Tcl 选项与 QoR 建议能力随版本演进，路径组名、字段名与极限路径数应以所用版本官方文档与实跑报告为准。文中 Tcl 未在本机执行（本机无 Vivado），Python 解析与聚类已在本机运行；真实工程请用 <code>report_timing_summary</code> 与工具自带分析交叉校验，不要把聚类建议直接当作签核结论。 </p>`,41)])])}const h=e(a,[["render",d]]);export{_ as __pageData,h as default};
