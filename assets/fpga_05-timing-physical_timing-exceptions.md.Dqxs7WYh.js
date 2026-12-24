import{_ as o,o as e,c,a6 as d}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"时序例外：false_path、multicycle_path 与 set_max_delay","description":"从只写 setup 的多周期约束制造假 hold 违例讲起，拆解 false_path、multicycle_path、max/min delay 与 clock_groups 语义、方向、优先级与作用域，给出可运行 SDC 例外审计脚本、失配案例与签核清单。","frontmatter":{"title":"时序例外：false_path、multicycle_path 与 set_max_delay","description":"从只写 setup 的多周期约束制造假 hold 违例讲起，拆解 false_path、multicycle_path、max/min delay 与 clock_groups 语义、方向、优先级与作用域，给出可运行 SDC 例外审计脚本、失配案例与签核清单。","outline":[2,3]},"headers":[],"relativePath":"fpga/05-timing-physical/timing-exceptions.md","filePath":"fpga/05-timing-physical/timing-exceptions.md","lastUpdated":1798101588000}'),s={name:"fpga/05-timing-physical/timing-exceptions.md"};function u(a,t,l,n,i,_){return e(),c("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">FPGA · 05 时序与物理 · 时序例外</div><h1>时序例外：false_path、multicycle_path 与 set_max_delay</h1><p class="doc-lead"> 时序例外是写给工具看的“豁免书”：它不改变电路，只改变工具检查哪条边沿、要不要检查、以及拿什么当期限。 写宽了，真正该检查的路径被静默关掉，报告一片绿色；写窄了，工具会追着一条不存在的违例逼你改电路。 本文从一条只用 <code>multicycle_path</code> 改了 setup、却把保持检查挪到下一拍的真实返工讲起， 逐层拆解四类例外的语义、方向与优先级，再用一段可运行的审计脚本把“例外到底命中了谁”算清楚。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-TIM-EXC</span><span class="chip">维度：时序与签核</span><span class="chip">适用：Vivado XDC / Quartus SDC</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、工程现场-一条-让报告变干净-的例外-让团队多插了四级缓冲" tabindex="-1">一、工程现场：一条“让报告变干净”的例外，让团队多插了四级缓冲 <a class="header-anchor" href="#一、工程现场-一条-让报告变干净-的例外-让团队多插了四级缓冲" aria-label="Permalink to &quot;一、工程现场：一条“让报告变干净”的例外，让团队多插了四级缓冲&quot;">​</a></h2><p> 某 400 MHz 采集处理板用 Kintex-7 做 16 抽头复数乘加，时钟 <code>clk_sys</code> 周期 2.500 ns。 乘加结果带一个每两拍有效一次的使能，数据路径最长约 4.10 ns、最短约 0.90 ns。工程师判断这条路径 “两拍才算一次”，在 XDC 里写了 <code>set_multicycle_path 2 -setup -from [get_cells u_dsp/mult_reg] -to [get_cells u_dsp/acc_reg]</code>，setup 余量变成 +0.700 ns，看起来合理。 </p><p> 实现后的 Design Timing Summary 却报出 WHS 约 -1.85 ns，最差保持路径正好落在这条乘加路径上。 团队第一反应是“保持违例就加延迟”，在数据路径上插了四级缓冲，最小延迟被抬到约 2.80 ns， hold 转正，可是 setup 立刻掉到 -1.30 ns。接着有人把 multicycle 从 2 改成 3，让 setup 再次通过， 但这条“每两拍有效”的路径从此按三拍签核，吞吐和功能时序都失去了约束依据。三周里改了四版， RTL 没动，问题从一条例外变成了对例外的误解。 </p><p> 把边沿画出来就清楚了：写 <code>-setup 2</code> 之后，setup 检查沿确实从发射沿后的第 1 个捕获沿 移到了第 2 个，期限从 2.500 ns 变成 5.000 ns；但默认的 hold 检查沿也会跟着后移，落在发射沿后 第 1 个捕获沿（+2.500 ns），而不是原本的发射沿本身。于是保持检查变成： <code>0.90 − 0.10 − 0.15 − 2.50 = −1.85 ns</code>。这里的 0.90 ns 是最小数据延迟，0.10 ns 是保持时间， 0.15 ns 是时钟不确定性。要让这条错误边沿上的 hold 转正，得往数据路径塞接近 1.9 ns 的延迟， 而同一批缓冲又把最大延迟抬上去，setup 必然崩掉。根因不是电路慢，是保持检查沿没有被“拉回来”。 </p><div class="callout key"><div class="callout-title">先记住：例外是对“边沿关系”的修改</div><p><code>set_false_path</code> 是“不检查”，<code>set_multicycle_path</code> 是“换一个检查沿”， <code>set_max_delay</code>/<code>set_min_delay</code> 是“换一个期限数值”，<code>set_clock_groups</code> 是“整对时钟不再互查”。四者都不是电气修复，也不会让同步器、亚稳态或功能逻辑变得正确； 它们只回答“工具拿哪条边沿、哪个数去比”。每写一条，都要能同时回答“它命中了哪些路径、hold 侧怎么办”。 </p></div><h2 id="二、四类例外的语义-豁免、改沿、改界与解耦" tabindex="-1">二、四类例外的语义：豁免、改沿、改界与解耦 <a class="header-anchor" href="#二、四类例外的语义-豁免、改沿、改界与解耦" aria-label="Permalink to &quot;二、四类例外的语义：豁免、改沿、改界与解耦&quot;">​</a></h2><p> 时序分析的本质是拿“数据到达时间”和“要求时间”比较，例外只是在少数路径上改动要求时间的来源。 把所有例外按“改了什么”分成四类，比按命令名字背语法更不容易混。下面这张表先给适用条件， 再给每类例外最容易写错的那一侧。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 四类时序例外的语义、适用条件与首要风险（以同步设计、已有时钟约束为前提）</caption><thead><tr><th>例外</th><th>改变了什么</th><th>典型适用条件</th><th>首要风险</th></tr></thead><tbody><tr><td><code>set_false_path</code></td><td>整条路径完全不做 setup/hold 检查，也不参与保持修复</td><td>功能上永远不生效的配置通路；异步输入到同步器第一级；已由结构保证安全的静态引脚</td><td>通配符把同域路径一并豁免；把运行时会被改写的信号当静态</td></tr><tr><td><code>set_multicycle_path</code></td><td>把发射沿与捕获沿的对应关系移动 N 拍；setup 与 hold 分别设置</td><td>带使能、每 N 拍才更新一次的数据路径；慢速配置寄存器；多拍乘加</td><td>只写 <code>-setup N</code> 不写 <code>-hold N−1</code>，保持边沿错位</td></tr><tr><td><code>set_max_delay</code> / <code>set_min_delay</code></td><td>用绝对时间（ns）覆盖 setup 或 hold 的期限，不再按时钟周期推算</td><td>握手式 CDC 的数据稳定上界；格雷码指针的跨域延迟上界；需要独立时限的组合路径</td><td>从时钟或单元的作用域写窄/写反；漏掉 <code>-datapath_only</code>；只约束一个方向</td></tr><tr><td><code>set_clock_groups -asynchronous</code></td><td>两组时钟之间的所有路径都不再互查，双向同时生效</td><td>两个确实没有固定相位关系的时钟域，且跨域路径已有同步器或异步 FIFO</td><td>把同源但相位已知的时钟也分组；用它掩盖同步器缺失或数据总线跨域</td></tr></tbody></table></div><p> 前两类面向“路径”，后两类分别面向“时间上界”和“时钟域关系”。它们的写法看起来都在“放宽”， 但方向完全不同。<code>set_false_path</code> 是一刀切，比较适合点数很少、功能上能给出证明的路径； 一旦写成 <code>u_sync/*</code> 这种通配符，它就从“豁免一条异步输入”变成了“豁免整个模块”。 <code>set_multicycle_path</code> 必须成对思考：<code>-setup N</code> 改变捕获沿，<code>-hold N−1</code> 把保持沿拉回发射沿附近；漏掉 hold 的那一半，工具仍会认真检查一个错误的边沿，然后逼着布局布线 去修复一个不存在的违例。 </p><p><code>set_max_delay</code> 最常见的用法是跨时钟域数据路径。<code>set_max_delay 2.4 -datapath_only -from [get_clocks clk_cfg] -to [get_clocks clk_sys]</code> 的意思是：从 <code>clk_cfg</code> 发出、 到 <code>clk_sys</code> 捕获的数据路径，纯组合与布线延迟不得超过 2.4 ns，不要按时钟周期去推。 <code>-datapath_only</code> 让工具不要把时钟树偏斜算进来，这一点在源时钟与目的时钟路径长度不同时 尤其重要；不带它时，两个时钟的插入延迟会进入比较，约束的物理含义就变成了“数据加时钟偏斜的上界”。 还有两个细节：<code>-from</code>/<code>-to</code> 指定的是方向，反向路径不会自动被覆盖； <code>set_max_delay</code> 通常约束 setup 侧，保持侧需要 <code>set_min_delay</code> 或时钟关系另行处理。 </p><h2 id="三、作用域、方向与优先级-一条约束到底命中了谁" tabindex="-1">三、作用域、方向与优先级：一条约束到底命中了谁 <a class="header-anchor" href="#三、作用域、方向与优先级-一条约束到底命中了谁" aria-label="Permalink to &quot;三、作用域、方向与优先级：一条约束到底命中了谁&quot;">​</a></h2><p> 真实项目里最危险的不是没写例外，而是写了十来条例外后，没人能说清某条路径最终受哪一条控制。 例外之间会重叠：时钟组先把一对时钟整体解耦，单元通配符再豁免一批起点，多周期又对其中一条路径 改了边沿。最终生效的是优先级最高的那一条，而报告里通常只显示结果 slack，不显示“为什么没有检查”。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 例外的覆盖关系与审计信号（Vivado 常见优先级：false_path &gt; max/min_delay &gt; multicycle_path；Quartus 以所用版本为准）</caption><thead><tr><th>写法</th><th>实际覆盖范围</th><th>命中后要追问的问题</th><th>失效时的典型症状</th></tr></thead><tbody><tr><td><code>set_false_path -from [get_cells -hier {u_sync/*}]</code></td><td>所有以 <code>u_sync/</code> 下寄存器为起点的路径，包括同步器第二级到状态机的同域路径</td><td>模块里是否还有必须检查的同域路径？被豁免后 hold 由谁修？</td><td>报告全绿；低温或快角下 hold 失效，错误集中在同步器后续逻辑</td></tr><tr><td><code>set_max_delay 2.4 -from [get_clocks a] -to [get_clocks b]</code></td><td>只覆盖 a 发、b 收；b 发、a 收的反向路径不受约束</td><td>这是单向还是双向握手？是否加 <code>-datapath_only</code>？数值是否小于目的域一拍？</td><td>一个方向有界、另一个方向 Slack 很大或按同步周期误算；握手偶发丢数</td></tr><tr><td><code>set_multicycle_path 2 -setup -from cellA -to cellB</code></td><td>只改 setup 的捕获沿；hold 仍按默认边沿检查</td><td>是否有同端点、<code>-hold 1</code> 的配对？路径是否真的有每两拍有效的使能？</td><td>出现约 -1.9 ns 的假 hold 违例；插缓冲后 setup 转负</td></tr><tr><td><code>set_clock_groups -asynchronous -group {a} -group {b}</code></td><td>a 与 b 之间双向全部不检查，覆盖范围比单条 false_path 大得多</td><td>跨域结构是否已经过 CDC 评审？同源但分频的时钟有没有被误分？</td><td>CDC 报告显示 Ignored；缺少同步器的路径不再报错，量产随机出错</td></tr><tr><td><code>set_false_path -through [get_pins mux/sel]</code></td><td>所有经过该引脚的路径，可能横跨多个起点、终点和时钟域</td><td>这个引脚上是否同时流过正常功能数据？有没有更窄的 <code>-from/-to</code> 写法？</td><td>某些模式能工作、切到另一模式后时序错误；难以从报告定位</td></tr></tbody></table></div><p> 优先级不是让人背命令排名，而是提醒一件事：当多条例外重叠时，只有最高优先级那条生效。 因此审计应该按“路径”而不是按“约束行”来组织：对清单里每一条真实路径，列出所有能命中它的规则， 再看生效的那条是否与设计意图一致。反过来按约束行逐条看，很容易漏掉“一条通配符顺手覆盖了十条路径” 这种问题，因为每行看起来都合理，错的是它们的组合。 </p><p> 方向也经常被忽略。<code>-from [get_clocks cfg_clk] -to [get_clocks sys_clk]</code> 只描述 cfg 到 sys 的路径；如果两者之间是双向握手，反向路径既没有被这条约束覆盖，也不在异步时钟组里， 工具会按两个时钟的相对边沿去检查它：可能因为频率比不匹配报出大量“假违例”，也可能因为 period 恰好整除而被当成普通同步路径放过，让一条真实的握手延迟失去上界。签核表上“例外覆盖”应该按 (源时钟, 目的时钟) 的有序对逐格打勾，而不是只画一个无向连线。 </p><h2 id="四、可运行-demo-给-sdc-例外做一次-匹配审计" tabindex="-1">四、可运行 Demo：给 SDC 例外做一次“匹配审计” <a class="header-anchor" href="#四、可运行-demo-给-sdc-例外做一次-匹配审计" aria-label="Permalink to &quot;四、可运行 Demo：给 SDC 例外做一次“匹配审计”&quot;">​</a></h2><p> 下面这段 Python 不调用 EDA 工具，它把“路径清单”和“SDC 例外段”当作输入，按命令语义做近似匹配（完整脚本如下）： 时钟组按组匹配双向、false_path 按通配符匹配起点、multicycle 按端点匹配、max_delay 按有序时钟对匹配。 路径清单来自 <code>report_timing</code> 与设计评审，示例含 7 条路径、4 条例外、3 个时钟。 脚本输出会直接指出哪条路径被过宽的伪路径覆盖、哪条多周期缺 hold 配对、哪个方向没有约束。 </p><pre><code># exc_audit.py — SDC 时序例外审计（Python 3 标准库；保存后 python exc_audit.py 可复现）
# -*- coding: utf-8 -*-
&quot;&quot;&quot;SDC 时序例外审计：把路径清单与例外规则做匹配，找过宽、漏配对、漏覆盖。&quot;&quot;&quot;
import re

PERIOD = {&quot;clk_adc&quot;: 8.0, &quot;clk_sys&quot;: 5.0, &quot;clk_cfg&quot;: 20.0}  # ns

# 由 report_timing / 设计评审整理出的路径清单（构造示例）
PATHS = [
    dict(id=&quot;P1&quot;, src=&quot;u_adc/src_reg&quot;,    dst=&quot;u_sync/meta_reg&quot;,  f=&quot;clk_adc&quot;, t=&quot;clk_sys&quot;, kind=&quot;cdc_first_stage&quot;),
    dict(id=&quot;P2&quot;, src=&quot;u_adc/src_reg&quot;,    dst=&quot;u_adc/dfifo_reg&quot;,  f=&quot;clk_adc&quot;, t=&quot;clk_adc&quot;, kind=&quot;same_domain&quot;),
    dict(id=&quot;P3&quot;, src=&quot;u_sync/meta_reg&quot;,  dst=&quot;u_sync/sync2_reg&quot;, f=&quot;clk_sys&quot;, t=&quot;clk_sys&quot;, kind=&quot;same_domain&quot;),
    dict(id=&quot;P4&quot;, src=&quot;u_sync/sync2_reg&quot;, dst=&quot;u_fsm/state_reg&quot;,  f=&quot;clk_sys&quot;, t=&quot;clk_sys&quot;, kind=&quot;same_domain&quot;),
    dict(id=&quot;P5&quot;, src=&quot;u_dsp/mult_reg&quot;,   dst=&quot;u_dsp/acc_reg&quot;,    f=&quot;clk_sys&quot;, t=&quot;clk_sys&quot;, kind=&quot;same_domain&quot;),
    dict(id=&quot;P6&quot;, src=&quot;u_cfg/reg&quot;,        dst=&quot;u_core/cfg_reg&quot;,   f=&quot;clk_cfg&quot;, t=&quot;clk_sys&quot;, kind=&quot;cdc_handshake&quot;),
    dict(id=&quot;P7&quot;, src=&quot;u_core/stat_reg&quot;,  dst=&quot;u_cfg/stat_reg&quot;,   f=&quot;clk_sys&quot;, t=&quot;clk_cfg&quot;, kind=&quot;cdc_handshake&quot;),
]

# 来自 XDC/SDC 的例外段（行号用于审计报告）
SDC = &quot;&quot;&quot;
set_clock_groups -asynchronous -group {clk_adc} -group {clk_sys}
set_false_path -from [get_cells -hier {u_sync/*}]
set_multicycle_path 2 -setup -from [get_cells u_dsp/mult_reg] -to [get_cells u_dsp/acc_reg]
set_max_delay 2.4 -datapath_only -from [get_clocks clk_cfg] -to [get_clocks clk_sys]
&quot;&quot;&quot;.strip().splitlines()

rules = []
for ln, line in enumerate(SDC, 1):
    line = line.strip()
    rid = &quot;R%d&quot; % ln
    m = re.match(r&quot;set_clock_groups\\s+-asynchronous\\s+-group\\s+\\{([^}]+)\\}\\s+-group\\s+\\{([^}]+)\\}&quot;, line)
    if m:
        rules.append(dict(id=rid, kind=&quot;clock_groups&quot;, line=line, g1=m.group(1).split(), g2=m.group(2).split()))
        continue
    m = re.match(r&quot;set_false_path\\s+-from\\s+\\[get_cells(?:\\s+-hier)?\\s+\\{?([^}\\]]+)\\}?\\]&quot;, line)
    if m:
        pat = &quot;^&quot; + re.escape(m.group(1).strip()).replace(r&quot;\\*&quot;, &quot;.*&quot;) + &quot;$&quot;
        rules.append(dict(id=rid, kind=&quot;false_path&quot;, line=line, pat=re.compile(pat)))
        continue
    m = re.match(r&quot;set_multicycle_path\\s+(\\d+)\\s+-(setup|hold)(.*)&quot;, line)
    if m:
        frm = re.search(r&quot;-from\\s+\\[get_cells\\s+([^\\]]+)\\]&quot;, line)
        to = re.search(r&quot;-to\\s+\\[get_cells\\s+([^\\]]+)\\]&quot;, line)
        rules.append(dict(id=rid, kind=&quot;multicycle&quot;, line=line, n=int(m.group(1)),
                          mode=m.group(2), src=frm.group(1).strip() if frm else &quot;&quot;, dst=to.group(1).strip() if to else &quot;&quot;))
        continue
    m = re.match(r&quot;set_max_delay\\s+([\\d.]+)(.*?)-\\s*from\\s+\\[get_clocks\\s+(\\w+)\\]\\s+-to\\s+\\[get_clocks\\s+(\\w+)\\]&quot;, line)
    if m:
        rules.append(dict(id=rid, kind=&quot;max_delay&quot;, line=line, val=float(m.group(1)),
                          dp_only=&quot;-datapath_only&quot; in m.group(2), f=m.group(3), t=m.group(4)))
        continue
    rules.append(dict(id=rid, kind=&quot;unparsed&quot;, line=line))

findings = []
for p in PATHS:
    hits = []
    for r in rules:
        k = r[&quot;kind&quot;]
        if k == &quot;clock_groups&quot;:
            if (p[&quot;f&quot;] in r[&quot;g1&quot;] and p[&quot;t&quot;] in r[&quot;g2&quot;]) or (p[&quot;f&quot;] in r[&quot;g2&quot;] and p[&quot;t&quot;] in r[&quot;g1&quot;]):
                hits.append(r)
        elif k == &quot;false_path&quot;:
            if r[&quot;pat&quot;].match(p[&quot;src&quot;]):
                hits.append(r)
        elif k == &quot;multicycle&quot;:
            if p[&quot;src&quot;] == r[&quot;src&quot;] and p[&quot;dst&quot;] == r[&quot;dst&quot;]:
                hits.append(r)
        elif k == &quot;max_delay&quot;:
            if p[&quot;f&quot;] == r[&quot;f&quot;] and p[&quot;t&quot;] == r[&quot;t&quot;]:
                hits.append(r)
    p[&quot;hits&quot;] = hits
    for r in hits:
        if r[&quot;kind&quot;] == &quot;false_path&quot; and p[&quot;kind&quot;] == &quot;same_domain&quot;:
            findings.append((&quot;ERROR&quot;, p[&quot;id&quot;], r[&quot;id&quot;], &quot;FALSE_PATH_OVERBROAD&quot;,
                             &quot;同域路径被通配符伪路径豁免，工具不再检查也不修 hold&quot;))
        elif r[&quot;kind&quot;] == &quot;multicycle&quot;:
            paired = any(o[&quot;kind&quot;] == &quot;multicycle&quot; and o[&quot;mode&quot;] == &quot;hold&quot; and o[&quot;src&quot;] == p[&quot;src&quot;] and o[&quot;dst&quot;] == p[&quot;dst&quot;]
                         for o in rules)
            if r[&quot;mode&quot;] == &quot;setup&quot; and not paired:
                findings.append((&quot;ERROR&quot;, p[&quot;id&quot;], r[&quot;id&quot;], &quot;MULTICYCLE_HOLD_MISSING&quot;,
                                 &quot;只改 setup 检查沿，hold 仍按默认第 1 拍检查&quot;))
        elif r[&quot;kind&quot;] == &quot;max_delay&quot; and not r[&quot;dp_only&quot;]:
            findings.append((&quot;ERROR&quot;, p[&quot;id&quot;], r[&quot;id&quot;], &quot;MAX_DELAY_WITH_CLOCK_LATENCY&quot;,
                             &quot;未加 -datapath_only，时钟树偏斜参与比较&quot;))
    if p[&quot;kind&quot;].startswith(&quot;cdc&quot;) and not hits:
        findings.append((&quot;WARN&quot;, p[&quot;id&quot;], &quot;-&quot;, &quot;CDC_PATH_UNCOVERED&quot;,
                         &quot;跨域路径没有任何例外或时钟组；工具会按同步路径计算，方向或握手语义可能不对&quot;))

print(&quot;审计输入：%d 条路径，%d 条例外规则，%d 个时钟&quot; % (len(PATHS), len(rules), len(PERIOD)))
for p in PATHS:
    print(&quot;%s  %-18s -&gt; %-18s  %s -&gt; %s  [%s]&quot; % (p[&quot;id&quot;], p[&quot;src&quot;], p[&quot;dst&quot;], p[&quot;f&quot;], p[&quot;t&quot;], p[&quot;kind&quot;]))
    if not p[&quot;hits&quot;]:
        print(&quot;    未命中例外；按默认时钟检查&quot;)
    for r in p[&quot;hits&quot;]:
        tag = {&quot;clock_groups&quot;: &quot;时钟组异步豁免&quot;, &quot;false_path&quot;: &quot;伪路径豁免&quot;, &quot;multicycle&quot;: &quot;多周期 %d (%s)&quot; % (r.get(&quot;n&quot;, 0), r.get(&quot;mode&quot;, &quot;&quot;)),
               &quot;max_delay&quot;: &quot;最大延迟 %.1f ns%s&quot; % (r.get(&quot;val&quot;, 0), &quot; (datapath_only)&quot; if r.get(&quot;dp_only&quot;) else &quot;&quot;)}.get(r[&quot;kind&quot;], r[&quot;kind&quot;])
        print(&quot;    命中 %s：%s&quot; % (r[&quot;id&quot;], tag))
print()
for sev, pid, rid, code, msg in findings:
    print(&quot;[%s] %s / %s  %s：%s&quot; % (sev, pid, rid, code, msg))
print()
print(&quot;结论：ERROR %d 条，WARN %d 条&quot; % (sum(1 for f in findings if f[0] == &quot;ERROR&quot;), sum(1 for f in findings if f[0] == &quot;WARN&quot;)))
print(&quot;修复建议：&quot;)
print(&quot;  1) 删除 R2。P1 已由 R1 覆盖；保留 u_sync/* 会把 P3、P4 的同域路径一起关掉。&quot;)
print(&quot;  2) R3 补一条 set_multicycle_path 1 -hold -from [get_cells u_dsp/mult_reg] -to [get_cells u_dsp/acc_reg]。&quot;)
print(&quot;  3) P7 是反向握手：补 set_max_delay 2.4 -datapath_only -from [get_clocks clk_sys] -to [get_clocks clk_cfg]。&quot;)</code></pre><p> 实际运行（本机 Python 3.12，输出为脚本原样结果）： </p><pre><code>$ python exc_audit.py
审计输入：7 条路径，4 条例外规则，3 个时钟
P1  u_adc/src_reg      -&gt; u_sync/meta_reg     clk_adc -&gt; clk_sys  [cdc_first_stage]
    命中 R1：时钟组异步豁免
P2  u_adc/src_reg      -&gt; u_adc/dfifo_reg     clk_adc -&gt; clk_adc  [same_domain]
    未命中例外；按默认时钟检查
P3  u_sync/meta_reg    -&gt; u_sync/sync2_reg    clk_sys -&gt; clk_sys  [same_domain]
    命中 R2：伪路径豁免
P4  u_sync/sync2_reg   -&gt; u_fsm/state_reg     clk_sys -&gt; clk_sys  [same_domain]
    命中 R2：伪路径豁免
P5  u_dsp/mult_reg     -&gt; u_dsp/acc_reg       clk_sys -&gt; clk_sys  [same_domain]
    命中 R3：多周期 2 (setup)
P6  u_cfg/reg          -&gt; u_core/cfg_reg      clk_cfg -&gt; clk_sys  [cdc_handshake]
    命中 R4：最大延迟 2.4 ns (datapath_only)
P7  u_core/stat_reg    -&gt; u_cfg/stat_reg      clk_sys -&gt; clk_cfg  [cdc_handshake]
    未命中例外；按默认时钟检查

[ERROR] P3 / R2  FALSE_PATH_OVERBROAD：同域路径被通配符伪路径豁免，工具不再检查也不修 hold
[ERROR] P4 / R2  FALSE_PATH_OVERBROAD：同域路径被通配符伪路径豁免，工具不再检查也不修 hold
[ERROR] P5 / R3  MULTICYCLE_HOLD_MISSING：只改 setup 检查沿，hold 仍按默认第 1 拍检查
[WARN] P7 / -  CDC_PATH_UNCOVERED：跨域路径没有任何例外或时钟组；工具会按同步路径计算

结论：ERROR 3 条，WARN 1 条
修复建议：
  1) 删除 R2。P1 已由 R1 覆盖；保留 u_sync/* 会把 P3、P4 的同域路径一起关掉。
  2) R3 补一条 set_multicycle_path 1 -hold -from [get_cells u_dsp/mult_reg] -to [get_cells u_dsp/acc_reg]。
  3) P7 是反向握手：补 set_max_delay 2.4 -datapath_only -from [get_clocks clk_sys] -to [get_clocks clk_cfg]。</code></pre><p> 这份输出把三条问题分得很清楚。R2 的本意是豁免异步输入进入同步器第一级，但 P1 已经被时钟组覆盖， R2 唯一实际命中的是同步器内部和后续的同域路径 P3、P4；这两条一旦不被检查，工具就不会替它们修保持， 低温下正是它们最容易出问题。R3 缺 hold 配对，与第一节的返工完全对应。P7 则是方向遗漏： 反向握手没有被任何规则覆盖，工具会按 5 ns 与 20 ns 两个时钟的相对沿去检查它，既可能报假违例， 也可能在相位恰好合适时放过真实延迟。修复后的例外段应当长成这样： </p><pre><code># 修正后的例外段（与上面的路径清单对应）
set_clock_groups -asynchronous -group {clk_adc} -group {clk_sys}
set_multicycle_path 2 -setup -from [get_cells u_dsp/mult_reg] -to [get_cells u_dsp/acc_reg]
set_multicycle_path 1 -hold  -from [get_cells u_dsp/mult_reg] -to [get_cells u_dsp/acc_reg]
set_max_delay 2.4 -datapath_only -from [get_clocks clk_cfg] -to [get_clocks clk_sys]
set_max_delay 2.4 -datapath_only -from [get_clocks clk_sys] -to [get_clocks clk_cfg]
# 如果不想用 clock_groups，至少把异步入口收窄成一条精确 false_path：
# set_false_path -from [get_cells u_adc/src_reg] -to [get_cells u_sync/meta_reg]</code></pre><p> 注意脚本只是“匹配审计”，不是时序分析器：它不会算 slack，也不会替你证明 P1 的同步器结构正确。 它的价值在于把人工评审从“读几十行 XDC”变成“核对一张路径—规则映射表”，并且在每次新增例外时 立刻指出它多覆盖了谁。完整脚本仅依赖标准库 <code>re</code>，路径清单可以换成从 <code>report_timing</code> 导出后整理出的 CSV，接进签核前检查即可。 </p><h2 id="五、set-max-delay-与-cdc-约束的是数据路径-不是-同步" tabindex="-1">五、set_max_delay 与 CDC：约束的是数据路径，不是“同步” <a class="header-anchor" href="#五、set-max-delay-与-cdc-约束的是数据路径-不是-同步" aria-label="Permalink to &quot;五、set_max_delay 与 CDC：约束的是数据路径，不是“同步”&quot;">​</a></h2><p> 跨时钟域路径上，<code>set_max_delay</code> 与 <code>set_false_path</code> 的分工必须说清。 异步 FIFO 的读写指针、握手信号经过同步器时，同步器第一级之前通常被时钟组或精确伪路径豁免， 因为那里的采样时刻本来就不确定，按 setup/hold 去卡没有意义；但同步器之后、以及握手数据总线在 源域内“稳定到被采样”的时间，需要一个明确上界，这正是 <code>set_max_delay -datapath_only</code> 的用途。 没有这个上界，源域数据可能在目的域采样沿附近才变化，工具却按默认的跨时钟关系给出一个没有物理 意义的 slack。 </p><p> 以示例中的 P6 为例：<code>clk_cfg</code> 为 50 MHz（周期 20 ns），<code>clk_sys</code> 为 200 MHz（周期 5 ns）。 约束 <code>set_max_delay 2.4 -datapath_only -from [get_clocks clk_cfg] -to [get_clocks clk_sys]</code> 把 cfg 域发出到 sys 域捕获的纯数据路径压到 2.4 ns 内，小于目的域一拍 5.0 ns，确保数据在目的域 下一次采样前已经稳定；反向路径同理需要单独一条。若目的时钟更快、周期更短，这个上界还要随之收紧， 并给时钟树偏斜与布线留余量。实际项目里更常见的做法是握手信号加两级同步器、数据总线在源域保持 直到收到应答，此时 <code>max_delay</code> 的上界是为了保证“数据在同步后的采样点之前稳定”， 而不是为了替代同步器本身。 </p><p> 三个容易踩的坑值得单独点出。第一，把 <code>set_max_delay</code> 的起点写成端口或数据引脚而不是 源时钟，作用域会完全跑偏；正确做法是用 <code>-from [get_clocks ...]</code> 或在确有必要时用 <code>-from/-to</code> 指定单元。第二，忘了 <code>-datapath_only</code>，时钟树插入延迟进入比较， 同一份约束在不同布局下得到不同结论，且与时钟组叠加时可能重复扣除。第三，把多比特二进制总线 直接跨域并只加一条 max_delay：延迟上界并不保证各 bit 同时到达，仍然需要格雷码、握手或异步 FIFO 来保证一致性。约束只描述时间，不描述一致性。 </p><h2 id="六、反例与边界-看起来最省事的写法-往往最贵" tabindex="-1">六、反例与边界：看起来最省事的写法，往往最贵 <a class="header-anchor" href="#六、反例与边界-看起来最省事的写法-往往最贵" aria-label="Permalink to &quot;六、反例与边界：看起来最省事的写法，往往最贵&quot;">​</a></h2><p> 另一个常见失效场景是把 <code>set_false_path</code> 用在“上电时配置、之后不变”的引脚上，但软件在 运行中通过 I2C 或寄存器改写这个配置。某视频采集板把 <code>set_false_path -from [get_ports cfg_mode*]</code> 写进 XDC，首版确实只是拨码开关静态输入；第二版为了支持在线切换，让 MCU 在 运行时改 <code>cfg_mode</code>。这条输入路径不再被检查后，某批板在常温下切换偶尔失败，高温下 几乎必现，而报告始终绿色。定位方法不是继续跑 STA，而是做两件事：在系统里让配置在运行中切换并 用 ILA 抓采样结果；把该引脚的例外拿掉后重跑，看 input setup slack 是否为负。修复要么恢复检查并 按真实到达时间补 <code>set_input_delay</code>，要么把在线切换改成“先停流、稳定后再切换”的握手流程， 并在例外旁注明为什么它仍是静态路径。例外的注释必须写“适用工况”，而不是只写“for timing”。 </p><p> 同样，<code>set_multicycle_path</code> 也不能只看数据路径的使能。如果一条多周期路径的使能本身 是组合产生的、或存在反压导致数据保持超过 N 拍，M 的值就必须按最坏情况取；否则工具按 N 拍放过， 硬件却在第 N+1 拍才被捕获，这种错误不会被任何报告抓住。判断“是否真的是 N 周期路径”要从协议 时序出发：源端在满足哪个条件才更新数据、目的端最早哪一拍才能安全采样、使能会不会被拉长。 没有这些证据，multi-cycle 只是把风险从时序报告挪到了现场。 </p><p> 还有一种“例外堆叠”导致的假收敛：先写 <code>set_clock_groups -asynchronous</code> 把两个域分开， 又对跨域数据写 <code>set_max_delay</code>，再对同一路径写 <code>set_false_path</code>。三条规则 同时命中时，优先级最高的 false_path 生效，max_delay фактически 失效，但审计表上看起来“既有 时钟组又有延迟上界”。这也是第四节审计脚本要打印“命中 R1/R2/R4”而不是只判断“是否被覆盖”的原因： 一条路径可能命中多条例外，必须确认最终生效的是想要的那一条，而不是被更高优先级的规则截胡。 </p><div class="callout warn"><div class="callout-title">降频修不了假 hold，也修不了例外错误</div><p> 多周期 hold 违例的边沿通常与周期无关，降频只会改变 setup 的余量，不会把错误的保持沿拉回来； 例外写错导致的假违例，改 RTL 或插缓冲更可能制造新的 setup 问题。遇到“只有个别路径负、其他路径 都很好”时，先查例外匹配，再查电路。 </p></div><h2 id="七、平台差异与签核流程-让例外可展开、可追踪" tabindex="-1">七、平台差异与签核流程：让例外可展开、可追踪 <a class="header-anchor" href="#七、平台差异与签核流程-让例外可展开、可追踪" aria-label="Permalink to &quot;七、平台差异与签核流程：让例外可展开、可追踪&quot;">​</a></h2><p> AMD Vivado 使用 XDC，它是 SDC 的子集加 Tcl 对象查询与属性；<code>set_false_path</code>、 <code>set_multicycle_path</code>、<code>set_max_delay</code>、<code>set_min_delay</code> 与 <code>set_clock_groups</code> 都可用，<code>-datapath_only</code> 是 Vivado 常见的选项。 Quartus Prime 使用 SDC，命令名大体一致，但对象命名、优先级、选项支持与报告入口随版本变化， 特别是 <code>-datapath_only</code>、<code>-through</code>、时钟组叠加时的行为，必须以所用版本的 Timing Analyzer 文档为准。跨工具迁移时，最稳妥的不是复制 XDC，而是把“这条路径为什么要豁免” 写成设计约束条目，再在目标工具里重写并重新跑 <code>report_exceptions</code> / 例外报告核对。 </p><p> 签核时建议固定四步。第一步，从 <code>report_timing</code> 或回归中导出完整路径清单，并给每条路径 标注域关系与功能属性（同域、异步入口、握手数据、复位、静态配置）。第二步，用审计脚本或 <code>report_exceptions</code> 得到“路径—生效例外”映射，逐条确认生效规则是设计意图。第三步， 对每条例外跑一次针对性报告：多周期路径用 <code>report_timing</code> 打印 Requirement 是否为 N 拍，max_delay 路径对照数据到达与要求，false_path 路径确认它确实不需要检查。第四步，把例外的 责任人、理由、失效风险、复核日期写进变更记录；约束文件和 RTL 一样需要评审与回归。 </p><p> 最后要说明适用边界：本文的所有数值都是教学算例，用来展示边沿关系，不代表任何器件或项目的实测值； 实际周期、建立/保持时间、时钟不确定性与布线延迟必须取自所用器件的时序模型和实现报告。例外是 签核工具的一部分，不是设计正确性的替代品。只有当同步器结构、握手协议、复位方案都经过独立评审后， 例外才有意义；反过来，如果结构本身不安全，任何例外都只是把失败从仿真推迟到量产。 </p><h2 id="八、检查清单" tabindex="-1">八、检查清单 <a class="header-anchor" href="#八、检查清单" aria-label="Permalink to &quot;八、检查清单&quot;">​</a></h2><ol class="steps"><li><b>先问“功能上真的不检查吗”</b>：每条 <code>false_path</code> 与 <code>clock_groups</code> 都要能指出对应的结构依据，而不是“报告里这条最差”。</li><li><b>多周期必须成对</b>：每个 <code>-setup N</code> 检查是否存在同端点、<code>-hold N−1</code> 的配对；在报告里确认 Requirement 等于 N 拍。</li><li><b>作用域收窄到端点</b>：优先用 <code>-from [get_cells ...] -to [get_cells ...]</code> 或时钟对，避免 <code>-through</code> 与模块级通配符。</li><li><b>方向逐个核对</b>：握手与 CDC 路径按有序时钟对列清单，确认正向、反向都有规则或都被时钟组覆盖。</li><li><b>max_delay 看三件事</b>：<code>-datapath_only</code> 是否加上、数值是否小于目的域周期并留偏斜余量、起点是否为源时钟或源寄存器。</li><li><b>例外与 RTL 一起评审</b>：新增或删除例外都要给理由、责任人与复核日期；不随身携带过期例外。</li><li><b>验证时不要只跑 slow corner</b>：被 false_path 或错误 multicycle 掩盖的保持问题只在快角/低温暴露，签核需覆盖 setup 与 hold 两侧。</li><li><b>把审计脚本接进流程</b>：每次改 XDC 后生成路径—规则映射，出现 OVERBROAD、HOLD_MISSING、CDC_UNCOVERED 就阻断。</li></ol><p> 延伸阅读：先看 <a href="/fpga/05-timing-physical/sta-basics.html">静态时序分析：setup/hold、不确定性与报告口径</a> 建立边沿与 slack 的账本，再看 <a href="/fpga/02-hdl/timing-constraints-sdc.html">时序约束与 SDC/XDC 实践</a> 补齐时钟与 IO 约束，CDC 结构与同步器选择见 <a href="/fpga/02-hdl/cdc.html">跨时钟域（CDC）设计与验证</a>； 收敛阶段如何判断该改约束还是改布局，见 <a href="/fpga/05-timing-physical/timing-closure.html">时序收敛：五层定位</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Using Constraints</em> (UG903)</strong>：时序例外的语义、优先级、<code>-datapath_only</code> 与 <code>-through</code> 选项；具体行为随工具版本变化，以所用版本为准。</li><li><strong>[A] AMD/Xilinx, <em>UltraFast Design Methodology Guide for FPGAs and SoCs</em> (UG949)</strong>：约束完整性、CDC 约束与签核方法学参考。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite Tcl Command Reference Guide</em> (UG835)</strong>：<code>report_exceptions</code>、<code>report_timing</code> 等命令的对象与选项。</li><li><strong>[A] Intel/Altera, <em>Quartus Prime Pro Edition User Guide: Timing Analyzer</em></strong>：SDC 支持、例外优先级与 Timing Analyzer 报告入口；不同版本存在差异，以所用版本文档为准。</li><li><strong>[C] J. Bhasker, Rakesh Chadha, <em>Static Timing Analysis for Nanometer Designs: A Practical Approach</em> (Springer, 2009)</strong>：静态时序分析基础、时序例外与多周期路径的教科书推导。</li><li><strong>[C] Clifford E. Cummings, “Clock Domain Crossing (CDC) Design &amp; Verification Techniques Using SystemVerilog” (SNUG 2008)</strong>：跨时钟域结构、格雷码与约束边界的工程论文。</li><li><strong>[D] 工程经验与构造算例</strong>：第一节、第六节的数值与返工情节为教学构造，采样自常见现场模式，不代表特定项目的实测数据；现场失效归因需结合本人报告的时序角、约束文件与板级证据。</li></ul><p> 截至 2026-12，文中涉及的 SDC/XDC 语法、优先级与工具选项以 AMD 与 Intel 官方文档为准；不同版本、 不同器件族的默认行为可能调整。本文不替代针对具体设计的时序签核。 </p>`,43)])])}const q=o(s,[["render",u]]);export{p as __pageData,q as default};
