import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"时序约束的质量保证与回归：check_timing、例外审计与 XDC 变更门禁","description":"改了一个端口名，WNS 反而变好 0.6 ns，板子却开始错数：约束失效常以“报告变绿”的形式出现。本文把约束当代码来测，讲清空匹配、过宽例外、时钟组误配与场景漂移六类问题，并给出可运行的 XDC 目标审计 Demo 与变更门禁。","frontmatter":{"title":"时序约束的质量保证与回归：check_timing、例外审计与 XDC 变更门禁","description":"改了一个端口名，WNS 反而变好 0.6 ns，板子却开始错数：约束失效常以“报告变绿”的形式出现。本文把约束当代码来测，讲清空匹配、过宽例外、时钟组误配与场景漂移六类问题，并给出可运行的 XDC 目标审计 Demo 与变更门禁。","outline":[2,3]},"headers":[],"relativePath":"fpga/05-timing-physical/constraint-quality-regression.md","filePath":"fpga/05-timing-physical/constraint-quality-regression.md","lastUpdated":1798321525000}'),s={name:"fpga/05-timing-physical/constraint-quality-regression.md"};function d(c,t,i,r,u,_){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">FPGA · 05 时序与物理 · 约束质量保证</div><h1>时序约束的质量保证与回归：check_timing、例外审计与 XDC 变更门禁</h1><p class="doc-lead"> 把端口名从 <code>spi_cs</code> 改成 <code>spi_cs_n</code> 后，WNS 从 +0.18 ns 涨到 +0.78 ns， 团队以为时序变好了，板子却在第一批样机上丢配置。约束失效往往不是“语法错”，而是目标对象悄悄 消失、通配符范围悄悄变大、某个 scenario 少了一条例外。本文把约束当代码来测：审计命中范围、 时钟关系与 IO 覆盖，并用 diff 与回归把 XDC 变更关进笼子。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-TIM-CQA</span><span class="chip">维度：时序约束质量保证与回归</span><span class="chip">适用：XDC/SDC 评审、时序签核与约束变更门禁</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-wns-变好了-板子却开始丢配置" tabindex="-1">一、工程现场：WNS 变好了，板子却开始丢配置 <a class="header-anchor" href="#一、工程现场-wns-变好了-板子却开始丢配置" aria-label="Permalink to &quot;一、工程现场：WNS 变好了，板子却开始丢配置&quot;">​</a></h2><p> 某板卡在版本迭代中把 SPI 片选端口从 <code>spi_cs</code> 改名为 <code>spi_cs_n</code>。旧 XDC 里 有一条 <code>set_false_path -from [get_ports spi_cs]</code> 和一条覆盖 <code>spi_*</code> 的 输入延迟例外。改名后，精确匹配的那条不再命中，工具只给出不起眼的 warning；而通配符 <code>spi_*</code> 仍然匹配，甚至连新加的 16 位同步数据输入 <code>spi_dat[0..15]</code> 也一起匹配。旧路径被去掉， 新数据路径又被错误豁免，WNS 自然“变好”了 0.6 ns。 </p><p> 首板在实验室跑通了大部分功能，但上电配置与高速写入时偶发丢包，低温下更频繁。查了两周电源与 信号完整性，最后才回到约束：被 false_path 盖住的同步输入从未参与建立/保持分析，报告里也没有 任何“未约束端点”的红色提示，因为每一根线都能在报告里找到“被例外覆盖”的理由。这不是 STA 算错，而是约束本身已经不能代表真实电路。 </p><div class="callout warn"><div class="callout-title">报告全绿的前提，是约束还“活着”</div><p> 时序报告只在约束描述的世界里成立。若时钟名改了、端口名变了、通配符把新逻辑一并吞掉，或者 某条例外被更高优先级的时钟组覆盖，工具会安静地少检查一批路径，WNS 反而更漂亮。签核前必须 像测试 RTL 一样测试约束：目标是否命中、例外是否只覆盖意图、每个 scenario 是否生效。 </p></div><h2 id="二、六类约束失效-症状与可检出的证据" tabindex="-1">二、六类约束失效：症状与可检出的证据 <a class="header-anchor" href="#二、六类约束失效-症状与可检出的证据" aria-label="Permalink to &quot;二、六类约束失效：症状与可检出的证据&quot;">​</a></h2><p> 约束失效大致分六类。第一类是“目标消失”：端口、单元、时钟改名后，<code>get_ports</code> 或 <code>get_cells</code> 返回空集合，工具只 warning。第二类是“空匹配”：<code>get_pins -hier</code> 层次写错，例外从未生效。第三类是“过宽例外”：通配符、正则或 <code>-through</code> 把新逻辑一起 豁免。第四类是“时钟关系错”：把同源同步时钟设成异步，或把真实异步路径当成同步。第五类是 “场景漂移”：某条约束只在默认 scenario 生效，签核的另一个 corner/mode 没有加载。第六类是 “优先级覆盖”：多周期、max_delay 被 false_path 或 clock group 吞掉，写的值与实际分析不符。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 六类约束失效的症状、风险与首选检查（工具命令以 Vivado 为例，Quartus 有对应报告）</caption><thead><tr><th>失效类型</th><th>典型症状</th><th>风险</th><th>首选检查</th></tr></thead><tbody><tr><td>目标消失/空匹配</td><td>get_* 返回空，仅 warning；WNS 变好</td><td>整条路径或例外未生效，实际未检查</td><td>check_timing、report_exceptions、Tcl 命中计数</td></tr><tr><td>过宽例外</td><td>false_path 命中的端口/单元比预期多</td><td>新逻辑被静默豁免，报告看不出</td><td>逐条例外列出匹配对象并与意图清单比对</td></tr><tr><td>时钟关系错</td><td>同步域被设为 async；跨域路径被当同步</td><td>真违例被隐藏，或过度约束导致无谓改逻辑</td><td>report_clock_interaction、时钟组对照 CDC 清单</td></tr><tr><td>场景漂移</td><td>某 mode/corner 的约束与主场景不一致</td><td>签核版图与本场景不一致</td><td>逐 scenario 导出 SDC/例外并 diff</td></tr><tr><td>优先级覆盖</td><td>max_delay/multicycle 与 false_path 同时存在</td><td>写的约束不生效，报告显示另一种检查</td><td>report_exceptions -ignored / -covered</td></tr><tr><td>IO 约束缺口</td><td>输入端口缺 input_delay 或只写 max 不写 min</td><td>端口路径未按板级时序检查</td><td>逐端口核对 input_delay/output_delay 的 max/min</td></tr></tbody></table></div><h2 id="三、把约束当代码-四层质量模型" tabindex="-1">三、把约束当代码：四层质量模型 <a class="header-anchor" href="#三、把约束当代码-四层质量模型" aria-label="Permalink to &quot;三、把约束当代码：四层质量模型&quot;">​</a></h2><p> 约束质量保证可以分四层。第一层是静态检查：用 <code>check_timing</code>、<code>report_exceptions</code>、 <code>report_clock_interaction</code> 找出未约束端点、无时钟寄存器、被忽略的例外与不安全的 CDC 关系。第二层是命中审计：把每条约束展开成它实际命中的端口、单元、引脚与时钟，和“意图清单” 逐项对照。第三层是基线快照：签核版本的全部约束、例外命中集合、时钟关系和报告摘要存成可 diff 的文本。第四层是变更回归：任何 XDC 修改都在独立分支跑约束审计 + 小规模综合/实现，确认 WNS 的 变化来自真实逻辑而不是检查范围缩小。 </p><p> 这四层的核心是“意图清单”。它不该从 XDC 反推，而应从接口规格与 CDC 清单来：哪些时钟同源同步、 哪些跨域异步、哪些端口是真正的异步控制、哪些接口有板级输入延迟。审计脚本把 XDC 的语义展开， 再与意图清单比较；这样能发现“工具没报错、但约束已经和设计意图分叉”的情况。没有意图清单， 审计只能做语法检查，发现不了过宽例外。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 约束质量保证的层次、产物与放行门禁</caption><thead><tr><th>层次</th><th>主要动作</th><th>产物</th><th>建议门禁</th></tr></thead><tbody><tr><td>静态检查</td><td>check_timing、report_clock_interaction、report_exceptions</td><td>未约束清单、忽略例外清单、CDC 关系表</td><td>未解释项为 0 才能进入实现</td></tr><tr><td>命中审计</td><td>展开每条约束的匹配对象，与意图清单比对</td><td>例外覆盖表、端口延迟覆盖表、空匹配列表</td><td>空匹配/过宽匹配/缺口均为 0 或附豁免</td></tr><tr><td>基线快照</td><td>导出约束、命中集合、时钟组与报告摘要</td><td>版本化快照与 diff</td><td>每次签核存档；变更需说明与评审</td></tr><tr><td>变更回归</td><td>改 XDC 后跑审计与短回归，对照 WNS 变化来源</td><td>回归记录、差异解释</td><td>WNS 变好必须能归因到逻辑或约束修正</td></tr></tbody></table></div><p> 约束审计也不是一次性的。设计迭代中端口、层次、时钟与 IP 版本都会变，建议在每次综合后、每次 实现前各跑一次；签核前把正在使用的约束与快照对照，确认没有在 GUI 里临时改过。审计结果要能 回答三个问题：每条例外为什么存在、它命中了谁、如果删掉会暴露哪些路径；回答不了的例外不应 留在签核版本里。对无法在本地复现的第三方 IP 约束，也要单独列出“已接受但未审计”的清单， 不能混进“已审”范围。 </p><h2 id="四、可运行-demo-时钟关系、例外范围与-io-覆盖审计" tabindex="-1">四、可运行 Demo：时钟关系、例外范围与 IO 覆盖审计 <a class="header-anchor" href="#四、可运行-demo-时钟关系、例外范围与-io-覆盖审计" aria-label="Permalink to &quot;四、可运行 Demo：时钟关系、例外范围与 IO 覆盖审计&quot;">​</a></h2><p> 下面用一个 5 时钟、8 条路径组、20 个 SPI 输入端口的小模型复现约束审计。Rev A 是“能编译但已与 意图分叉”的约束集：DDR 被单独放进 async 组，新时钟 <code>aux_clk</code> 从未入组，<code>spi_*</code> 通配符覆盖了全部 20 个端口，旧层次 <code>u_top/u_old_*</code> 已不存在，16 个 <code>spi_dat</code> 输入没有 input_delay，另有一条 max_delay 被时钟组吞掉。Rev B 是修正后的约束。 </p><pre><code># Rev A（节选，示意）
set_clock_groups -asynchronous -group {sys_clk adc_clk} -group {ddr_clk} -group {cfg_clk}
set_false_path -from [get_ports spi_*]
set_input_delay -clock sys_clk -max 1.2 [get_ports {spi_clk spi_mosi spi_miso spi_cs_n}]
set_max_delay -datapath_only 2.0 -from [get_clocks adc_clk] -to [get_clocks cfg_clk]
set_false_path -from [get_cells u_top/u_old_*]
# Rev B（节选，示意）
set_clock_groups -asynchronous -group {sys_clk adc_clk ddr_clk} -group {cfg_clk aux_clk}
set_false_path -from [get_ports spi_cs_n]
set_input_delay -clock sys_clk -max 1.2 [get_ports spi_*]</code></pre><pre><code># constraint_audit.py —— 把时钟关系、例外范围与 IO 约束放在一张账上审计
import fnmatch
from itertools import combinations
CLOCKS = [&quot;sys_clk&quot;, &quot;adc_clk&quot;, &quot;ddr_clk&quot;, &quot;cfg_clk&quot;, &quot;aux_clk&quot;]
IN_PORTS = [&quot;spi_clk&quot;, &quot;spi_mosi&quot;, &quot;spi_miso&quot;, &quot;spi_cs_n&quot;] + [f&quot;spi_dat[{i}]&quot; for i in range(16)]
PORTS = CLOCKS + IN_PORTS
CELLS = [&quot;u_top&quot;, &quot;u_core&quot;, &quot;u_dsp&quot;, &quot;u_new_if&quot;, &quot;u_ddr&quot;, &quot;u_spi&quot;,
         &quot;u_cdc_cfg&quot;, &quot;u_cdc_adc&quot;, &quot;u_aux_cdc&quot;]
# (路径组, 起点时钟, 终点时钟, 端点数)
PATHS = [
    (&quot;u_core&quot;, &quot;sys_clk&quot;, &quot;sys_clk&quot;, 1200),
    (&quot;u_dsp&quot;, &quot;sys_clk&quot;, &quot;sys_clk&quot;, 380),
    (&quot;u_new_if&quot;, &quot;adc_clk&quot;, &quot;sys_clk&quot;, 64),
    (&quot;u_ddr&quot;, &quot;sys_clk&quot;, &quot;ddr_clk&quot;, 210),
    (&quot;u_spi&quot;, &quot;sys_clk&quot;, &quot;sys_clk&quot;, 96),
    (&quot;u_cdc_cfg&quot;, &quot;sys_clk&quot;, &quot;cfg_clk&quot;, 16),
    (&quot;u_cdc_adc&quot;, &quot;adc_clk&quot;, &quot;cfg_clk&quot;, 8),
    (&quot;u_aux_cdc&quot;, &quot;aux_clk&quot;, &quot;sys_clk&quot;, 40),
]
INTENT_SYNC = {frozenset((&quot;sys_clk&quot;, &quot;adc_clk&quot;)), frozenset((&quot;sys_clk&quot;, &quot;ddr_clk&quot;))}
INTENT_ASYNC = {frozenset((&quot;adc_clk&quot;, &quot;cfg_clk&quot;)), frozenset((&quot;sys_clk&quot;, &quot;cfg_clk&quot;)),
                frozenset((&quot;aux_clk&quot;, &quot;sys_clk&quot;))}
REV_A = {
    &quot;name&quot;: &quot;Rev A&quot;,
    &quot;clock_groups&quot;: [{&quot;sys_clk&quot;, &quot;adc_clk&quot;}, {&quot;ddr_clk&quot;}, {&quot;cfg_clk&quot;}],
    &quot;false_ports&quot;: [&quot;spi_*&quot;],
    &quot;stale_globs&quot;: [&quot;u_top/u_old_*&quot;],
    &quot;input_delay_ports&quot;: [&quot;spi_clk&quot;, &quot;spi_mosi&quot;, &quot;spi_miso&quot;, &quot;spi_cs_n&quot;],
    &quot;max_delay_pairs&quot;: [(&quot;adc_clk&quot;, &quot;cfg_clk&quot;)],
}
REV_B = {
    &quot;name&quot;: &quot;Rev B&quot;,
    &quot;clock_groups&quot;: [{&quot;sys_clk&quot;, &quot;adc_clk&quot;, &quot;ddr_clk&quot;}, {&quot;cfg_clk&quot;, &quot;aux_clk&quot;}],
    &quot;false_ports&quot;: [&quot;spi_cs_n&quot;],
    &quot;stale_globs&quot;: [],
    &quot;input_delay_ports&quot;: list(IN_PORTS),
    &quot;max_delay_pairs&quot;: [],
}
def path_count(pair):
    return sum(n for _, a, b, n in PATHS if frozenset((a, b)) == pair)
def audit(x):
    errors, warns = [], []
    groups = x[&quot;clock_groups&quot;]
    grouped = set().union(*groups) if groups else set()
    async_decl = set()
    for i, g1 in enumerate(groups):
        for g2 in groups[i + 1:]:
            for a in g1:
                for b in g2:
                    async_decl.add(frozenset((a, b)))
    # 1) 本应同步、却被 async 组隐藏的时钟对
    hidden = 0
    for pair in sorted(INTENT_SYNC, key=lambda p: sorted(p)):
        if pair in async_decl:
            n = path_count(pair)
            hidden += n
            errors.append(f&quot;CLOCK_GROUP: {sorted(pair)} 被声明为 async，误隐藏 {n} 条同步路径&quot;)
    # 2) 应声明 async、却没有得到 async 关系（或时钟完全没进组）
    missing = 0
    for pair in sorted(INTENT_ASYNC, key=lambda p: sorted(p)):
        if pair not in async_decl:
            n = path_count(pair)
            missing += n
            who = [c for c in sorted(pair) if c not in grouped]
            hint = f&quot;；未入组时钟: {&#39;,&#39;.join(who)}&quot; if who else &quot;&quot;
            errors.append(f&quot;CLOCK_GROUP: {sorted(pair)} 缺少 async 关系，{n} 条路径被当同步分析{hint}&quot;)
    # 3) 通配符例外范围是否超出意图
    intent_false = {&quot;spi_cs_n&quot;}
    matched = sorted(p for p in PORTS if any(fnmatch.fnmatchcase(p, g) for g in x[&quot;false_ports&quot;]))
    over = sorted(set(matched) - intent_false)
    if over:
        dat = [p for p in over if p.startswith(&quot;spi_dat&quot;)]
        errors.append(f&quot;FALSE_PATH: {x[&#39;false_ports&#39;]} 匹配 {len(matched)} 个端口（意图 1 个），&quot;
                      f&quot;过度覆盖 {len(over)} 个（其中 spi_dat[0..15] 共 {len(dat)} 个同步输入）&quot;)
    # 4) 陈旧对象
    for g in x[&quot;stale_globs&quot;]:
        hit = [c for c in CELLS if fnmatch.fnmatchcase(c, g)]
        if not hit:
            errors.append(f&quot;STALE: {g} 匹配 0 个单元（改名后遗留的约束）&quot;)
    # 5) 输入端口是否都有 input_delay
    miss_io = sorted(set(IN_PORTS) - set(x[&quot;input_delay_ports&quot;]))
    if miss_io:
        errors.append(f&quot;INPUT_DELAY: {len(miss_io)} 个输入端口缺少 set_input_delay：&quot;
                      f&quot;spi_dat[0..{len(miss_io) - 1}]&quot;)
    # 6) 与 async 组重复、实际会被覆盖的 max_delay
    for a, b in x[&quot;max_delay_pairs&quot;]:
        if frozenset((a, b)) in async_decl:
            warns.append(f&quot;OVERRIDDEN: set_max_delay {a}-&gt;{b} 被 async 时钟组吞掉，实际不生效&quot;)
    total = sum(n for _, _, _, n in PATHS)
    good = total - hidden - missing
    print(f&quot;== 约束审计：{x[&#39;name&#39;]} ==&quot;)
    for e in errors:
        print(&quot;  [ERROR]&quot;, e)
    for w in warns:
        print(&quot;  [WARN ]&quot;, w)
    print(f&quot;  时钟关系: 同步类 {sum(n for _, a, b, n in PATHS if frozenset((a, b)) in INTENT_SYNC or a == b)} / &quot;
          f&quot;async 类 {sum(n for _, a, b, n in PATHS if frozenset((a, b)) in INTENT_ASYNC)}；&quot;
          f&quot;误隐藏 {hidden}，缺约束 {missing}&quot;)
    print(f&quot;  正确分类 {good}/{total} = {good / total * 100:.1f}%；例外匹配端口 {len(matched)} 个；&quot;
          f&quot;IO 输入约束 {len(set(IN_PORTS)) - len(miss_io)}/{len(IN_PORTS)}&quot;)
    print(f&quot;  结果: {&#39;FAIL&#39; if errors else &#39;PASS&#39;}（{len(errors)} errors, {len(warns)} warnings）&quot;)
audit(REV_A)
audit(REV_B)</code></pre><p>运行 <code>python constraint_audit.py</code>，本机实际输出如下：</p><pre><code>== 约束审计：Rev A ==
  [ERROR] CLOCK_GROUP: [&#39;ddr_clk&#39;, &#39;sys_clk&#39;] 被声明为 async，误隐藏 210 条同步路径
  [ERROR] CLOCK_GROUP: [&#39;aux_clk&#39;, &#39;sys_clk&#39;] 缺少 async 关系，40 条路径被当同步分析；未入组时钟: aux_clk
  [ERROR] FALSE_PATH: [&#39;spi_*&#39;] 匹配 20 个端口（意图 1 个），过度覆盖 19 个（其中 spi_dat[0..15] 共 16 个同步输入）
  [ERROR] STALE: u_top/u_old_* 匹配 0 个单元（改名后遗留的约束）
  [ERROR] INPUT_DELAY: 16 个输入端口缺少 set_input_delay：spi_dat[0..15]
  [WARN ] OVERRIDDEN: set_max_delay adc_clk-&gt;cfg_clk 被 async 时钟组吞掉，实际不生效
  时钟关系: 同步类 1950 / async 类 64；误隐藏 210，缺约束 40
  正确分类 1764/2014 = 87.6%；例外匹配端口 20 个；IO 输入约束 4/20
  结果: FAIL（5 errors, 1 warnings）
== 约束审计：Rev B ==
  时钟关系: 同步类 1950 / async 类 64；误隐藏 0，缺约束 0
  正确分类 2014/2014 = 100.0%；例外匹配端口 1 个；IO 输入约束 20/20
  结果: PASS（0 errors, 0 warnings）</code></pre><p> 输出抓住的问题，几乎都是“报告不会主动喊”的：DDR 与系统时钟本应同步，却被 async 组隐藏了 210 条路径；新加的 25 MHz <code>aux_clk</code> 没进任何组，40 条异步路径被当同步分析；通配符 例外匹配 20 个端口，而意图只有 1 个，多覆盖了 16 个同步数据输入；旧层次匹配 0 个单元；16 个 输入端口缺 input_delay；<code>set_max_delay</code> 写在 async 组内，实际被覆盖，等于没写。 Rev A 的时钟关系正确分类只有 87.6%，Rev B 才回到 100%。这些数字不是“形式指标”，每一条都对应 真实路径是否进入分析范围。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 两版约束的审计对照（条件：5 时钟、2014 条路径、20 个 SPI 输入的教学模型）</caption><thead><tr><th>审计项</th><th>Rev A</th><th>Rev B</th><th>说明</th></tr></thead><tbody><tr><td>时钟关系正确分类</td><td>1764 / 2014（87.6%）</td><td>2014 / 2014（100%）</td><td>含误隐藏 210、缺约束 40</td></tr><tr><td>例外匹配端口数</td><td>20（意图 1）</td><td>1</td><td>过宽匹配会吞掉新接口</td></tr><tr><td>IO 输入延迟覆盖</td><td>4 / 20</td><td>20 / 20</td><td>缺 input_delay 的端口不被正确检查</td></tr><tr><td>空匹配/陈旧约束</td><td>1 条</td><td>0</td><td>层次改名后遗留</td></tr><tr><td>被覆盖的例外</td><td>1 条（max_delay）</td><td>0</td><td>被 async 时钟组吞掉</td></tr><tr><td>门禁结果</td><td>FAIL（5 errors, 1 warning）</td><td>PASS</td><td>警告也需评审说明</td></tr></tbody></table></div><h2 id="五、变更门禁-让每一条-xdc-修改都有出处" tabindex="-1">五、变更门禁：让每一条 XDC 修改都有出处 <a class="header-anchor" href="#五、变更门禁-让每一条-xdc-修改都有出处" aria-label="Permalink to &quot;五、变更门禁：让每一条 XDC 修改都有出处&quot;">​</a></h2><p> 约束进入版本库后，应当像 RTL 一样走变更评审。第一，禁止在实现目录里直接改 XDC；所有修改以补丁 形式提交，并在提交说明里写清“改什么、为什么改、依据哪条规格/测量”。第二，CI 中增加约束审计 步骤：XDC 语法与展开、命中集合、时钟关系、未约束端点、例外覆盖，任何一项变差都要人工确认。 第三，保存报告基线：把 <code>report_timing_summary</code>、<code>report_clock_interaction</code>、 <code>report_exceptions</code> 与约束快照一起归档，WNS 变化时先比对这些快照，再决定是否相信报告。 </p><p> 多 scenario 项目还要做逐场景核对：同一 mode 下不同 corner 应只差库与 derate，SDC 与例外集合一致； 如果某个 scenario 的 false_path 数量不同，或某条 max_delay 只在默认场景存在，签核结论就不能 跨场景套用。对于“为了收敛”新增的例外，应加到期清单中，写明到期条件、影响路径与复测方法； 不能让临时例外在版本里无限积累，否则一年后没人敢删，也没人说得清它盖住了什么。 </p><div class="callout key"><div class="callout-title">WNS 变好时，先问“是不是少检查了”</div><p> 约束变更后如果 WNS 显著变好，第一步不是庆祝，而是对比约束命中集合与未约束端点数量：路径数 减少、例外覆盖变宽、某时钟从 report_clock_interaction 里消失，都可能是检查范围缩小。只有当 “检查的路径没少、例外没变宽、时钟关系与意图一致”，WNS 改善才能归因到逻辑或布局。 </p></div><h2 id="六、失效反例-三条约束如何让报告-变干净" tabindex="-1">六、失效反例：三条约束如何让报告“变干净” <a class="header-anchor" href="#六、失效反例-三条约束如何让报告-变干净" aria-label="Permalink to &quot;六、失效反例：三条约束如何让报告“变干净”&quot;">​</a></h2><p><strong>反例一：通配符例外吞掉新接口。</strong>某设计原本只有 4 根 SPI 控制线，<code>spi_*</code> 的 false_path 没人觉得有问题；新版本把 SPI 升级为带 16 位同步数据输入的接口，端口名仍以 <code>spi_</code> 开头，全部被静默豁免。报告变绿、测试却偶发错位。修复是删掉通配符，只对真正 异步的 <code>spi_cs_n</code> 写例外，并给 <code>spi_dat</code> 补 input_delay。 </p><p><strong>反例二：时钟组一设，CDC 路径全没了。</strong>工程师为了消除 CDC 报错，把 <code>adc_clk</code> 与 <code>sys_clk</code> 一起塞进 async 组；实际上这两个时钟来自同一 MMCM，中间还有大量同步数据 通路。结果这些路径不再被检查，WNS 看似提升，布局也按更松的约束优化。正确做法是按生成的时钟 关系保留同步，只把真正异步的域分组，并对异步路径做 CDC 结构检查。 </p><p><strong>反例三：max_delay 写了，但被吞了。</strong>某设计一边用 clock group 声明 <code>adc_clk</code> 与 <code>cfg_clk</code> 异步，一边又对这对时钟写 <code>set_max_delay -datapath_only</code>； 评审以为 CDC 总线有最大延迟约束，实际报告显示该路径被 async 组覆盖。修复是二选一：要么保留 async 并依靠握手/异步 FIFO 保证安全，要么取消组、只对多比特总线做 max_delay 与结构检查， 不能既声明异步又指望延时例外生效。 </p><p><strong>反例四：新时钟没进组，过约束与漏约束同时发生。</strong>某项目新增 25 MHz 辅助时钟 <code>aux_clk</code> 做低功耗管理，却忘了把它写进时钟组。工具把它与系统时钟当同步关系分析， 40 条跨域路径被套上 5 ns 的建立检查，实现被迫插了两级流水；更隐蔽的是，同一份约束被复制到 另一个 mode 后，<code>aux_clk</code> 在该 mode 根本不存在，相关路径为空，报告却显示“无违例”。 修复是补全时钟定义与异步关系，并把“每个 mode 的新增时钟都必须出现在时钟报告与时钟交互表里” 写进检查清单。约束审计因此要同时防“检查过宽”和“检查过紧”两类错误，而不是只追求 WNS 变好。 </p><h2 id="七、检查清单-每次签核都跑一遍约束审计" tabindex="-1">七、检查清单：每次签核都跑一遍约束审计 <a class="header-anchor" href="#七、检查清单-每次签核都跑一遍约束审计" aria-label="Permalink to &quot;七、检查清单：每次签核都跑一遍约束审计&quot;">​</a></h2><ol class="steps"><li><b>维护意图清单。</b>列出每个时钟的来源与同步/异步关系、每个接口的 IO 约束、每条例外的对象与理由，并随规格更新。</li><li><b>跑静态检查。</b>check_timing、report_clock_interaction、report_exceptions；未约束端点、无时钟寄存器与忽略例外逐条解释。</li><li><b>展开每条例外。</b>打印实际匹配的端口/单元/时钟，确认范围等于意图；禁止无边界的 <code>*</code> 与空层次。</li><li><b>核对 IO 延迟。</b>每个输入/输出端口都有 max 与 min；源同步、DDR 双沿与虚拟时钟的参考写对。</li><li><b>逐场景比对。</b>同一 mode 的各 corner 约束一致；不同 mode 的例外差异有清单与理由。</li><li><b>做约束 diff。</b>每次修改解释出处；WNS 大幅改善时先检查路径数与例外范围，再归因。</li><li><b>管住临时例外。</b>记录到期条件与复测方法；到期未清理的例外阻塞签核。</li><li><b>归档快照。</b>约束文件、命中集合、报告摘要与工具版本一起存档，供下一次回归对照。</li></ol><p> 约束是设计的“外部世界模型”，它的质量决定了时序报告是否可信。相关阅读：约束语法与语义见 <a href="/fpga/02-hdl/timing-constraints-sdc.html">时序约束与 SDC/XDC 实践</a>； 例外语义与反例见 <a href="/fpga/05-timing-physical/timing-exceptions.html">时序例外</a>； 报告自动汇总见 <a href="/fpga/05-timing-physical/vivado-timing-report-automation.html">Vivado 时序报告自动分析</a>； 报告口径见 <a href="/fpga/05-timing-physical/sta-basics.html">静态时序分析</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Using Constraints</em> (UG903)</strong>：XDC/SDC 命令、时钟组、例外优先级、IO 延迟与 check_timing/report_exceptions 的语义；以所用版本为准。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Design Analysis and Closure Techniques</em> (UG906)</strong>：时序报告、时钟交互、例外覆盖与 QoR 分析；报告字段随版本变化。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Tcl Command Reference Guide</em> (UG835)</strong>：get_ports/get_cells/get_clocks、report_exceptions、report_clock_interaction 等命令的参数与返回语义。</li><li><strong>[A] Intel/Altera, <em>Quartus Prime Pro Edition User Guide: Timing Analyzer</em> 与 SDC 支持文档</strong>：Quartus 的约束、例外报告与检查命令；语法与默认行为与 Vivado 不完全相同。</li><li><strong>[B] Synopsys, <em>SDC User Guide</em> 与 Design Compiler 约束文档</strong>：SDC 例外优先级与语义的通用说明；各工具实现有细微差异。</li><li><strong>[C] J. Bhasker, Rakesh Chadha, <em>Static Timing Analysis for Nanometer Designs</em>（Springer）</strong>：setup/hold、例外与多时钟分析的教材参考。</li><li><strong>[D] 工程经验与构造算例</strong>：5 时钟、2014 条路径、20 个输入端口与 Rev A/Rev B 约束为教学构造；审计输出由本机 Python 脚本生成，不代表任何具体项目的签核结论。</li></ul><p> 截至 2026-12，XDC/SDC 语法、例外优先级与检查命令以 AMD/Xilinx 与 Intel/Altera 对应版本官方文档 为准；不同工具对 get_* 无匹配、clock group 与 max_delay 的优先级处理可能不同。本文的审计脚本是 简化语义模型，只覆盖时钟关系、例外范围、空匹配与 IO 延迟四类，不解释复杂生成的时钟、多周期 边沿与 OCV/CPR；真实项目应结合工具报告、约束快照与人工评审，不能以脚本通过替代签核。 </p>`,36)])])}const q=o(s,[["render",d]]);export{p as __pageData,q as default};
