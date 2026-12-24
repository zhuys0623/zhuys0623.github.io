import{_ as e,o as n,c as a,a6 as o}from"./chunks/framework.CQJJZeXE.js";const _=JSON.parse('{"title":"板级时序预算：FPGA IO、走线延迟与源同步余量","description":"200 MHz DDR 源同步接口跑三天没事，改版缩短时钟线 22 mm 后高低温开始丢点。本文把 FPGA IO 延迟、FR4 走线延迟、封装偏斜、时钟相位与建立保持余量折成可复算预算，给出 Python 脚本、SDC 约束值与 TDR/示波器验证步骤。","frontmatter":{"title":"板级时序预算：FPGA IO、走线延迟与源同步余量","description":"200 MHz DDR 源同步接口跑三天没事，改版缩短时钟线 22 mm 后高低温开始丢点。本文把 FPGA IO 延迟、FR4 走线延迟、封装偏斜、时钟相位与建立保持余量折成可复算预算，给出 Python 脚本、SDC 约束值与 TDR/示波器验证步骤。","outline":[2,3]},"headers":[],"relativePath":"fpga/05-timing-physical/board-timing-budget.md","filePath":"fpga/05-timing-physical/board-timing-budget.md","lastUpdated":1798101588000}'),d={name:"fpga/05-timing-physical/board-timing-budget.md"};function c(m,t,s,l,i,r){return n(),a("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">FPGA · 05 时序与物理 · 板级时序预算</div><h1>板级时序预算：FPGA IO、走线延迟与源同步余量</h1><p class="doc-lead"> 片内时序收敛只证明“寄存器到寄存器”在 FPGA 里合规；数据一旦离开引脚，就要和 PCB 走线、连接器、 封装、外部器件的建立保持时间一起重新算账。很多“实验室没问题、量产偶尔错一帧”的接口，根因 不在 RTL，而在时钟与数据的走线失配吃掉了不足 100 ps 的余量。本文从一条 200 MHz DDR 源同步 接口的改版失配讲起，把走线延迟、时钟相位、输入延迟约束与板级测量串成一套可复算的预算。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-TIM-BRD</span><span class="chip">维度：时序与物理</span><span class="chip">适用：源同步/系统同步 IO 与板级签核</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、工程现场-实验室三天无误码-改版后高低温开始丢点" tabindex="-1">一、工程现场：实验室三天无误码，改版后高低温开始丢点 <a class="header-anchor" href="#一、工程现场-实验室三天无误码-改版后高低温开始丢点" aria-label="Permalink to &quot;一、工程现场：实验室三天无误码，改版后高低温开始丢点&quot;">​</a></h2><p> 某 8 通道采集卡用 Artix-7 接收一颗 12 位 ADC 的 200 MHz DDR 源同步 LVDS 数据：ADC 随路输出 200 MHz 时钟，数据在时钟双沿变化，每 bit 周期 2.500 ns。基线 PCB 上，转发时钟走线 62 mm，数据 线 D0、D1 分别 60 mm 与 64 mm，FPGA 内用 MMCM 把采样沿相移约 90°（1.25 ns），把采样点放在 数据眼中心。常温实验室连续跑了三天 PRBS 无误码，时序报告里的输入路径 slack 也是正的。 </p><p> 第一次小批量改版为了避开一个新加的连接器，Layout 把时钟线绕短到 40 mm，同时把数据线统一拉到 65 mm，功能验证“基本正常”，但高低温循环与老化线上开始出现零星误码：常温约每几小时一帧， 低温 -20 ℃ 与高温 70 ℃ 下升到每几分钟一帧。抓到的错误集中在个别 bit，重传可恢复，换板换线 无法稳定复现。团队起初怀疑 ADC 输出抖动或电源，换了三批 ADC、加了去耦，误码率没有明显变化。 </p><p> 真正的原因在走线失配：改版后时钟比数据短 25 mm，按 FR4 带状线约 6.5 ps/mm 估算，时钟比数据早到 约 0.163 ns，采样沿整体前移。按本文第五节的预算，基线最差 setup 余量是 +0.087 ns，改版后只剩 -0.063 ns；也就是说，设计在改版前就只有约 87 ps 的余量，却没有任何预算表记录它，实验室 常温三天只是没有踩到误码统计的门槛。温度与电压偏移进一步改变器件输出延迟与走线延迟，让原本 擦边的窗口彻底闭合。 </p><div class="callout warn"><div class="callout-title">“实验室跑三天”不是时序证据</div><p> 高速接口的误码是概率事件。余量为正 80 ps 时可能三天零误码，余量为负 60 ps 时也可能常温偶尔 正常；真正决定放行的是最坏条件下的余量、样本量与温度电压覆盖。板级审计应当要求一张按 最坏 corner 算出的预算表，而不是“跑了几天没看到”。 </p></div><h2 id="二、三类接口-先确认数据和时钟怎么-一起旅行" tabindex="-1">二、三类接口：先确认数据和时钟怎么“一起旅行” <a class="header-anchor" href="#二、三类接口-先确认数据和时钟怎么-一起旅行" aria-label="Permalink to &quot;二、三类接口：先确认数据和时钟怎么“一起旅行”&quot;">​</a></h2><p> 板级预算的第一步不是算走线，而是确认接口属于哪一类。系统同步（common clock）里，FPGA 与外部 器件共用同一个时钟源，数据与时钟各走各的线；源同步（source-synchronous）里，发送端把时钟 与数据一起送出，接收端用随路时钟采样；自同步（embedded clock）把时钟嵌入数据流，由 CDR 恢复。 三类的余量来源、约束写法和失效形态完全不同，混用会得到“数字看起来对、物理上不成立”的预算。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 三类板级接口的预算结构与失效边界（以单端/差分同步接口为例）</caption><thead><tr><th>类型</th><th>时钟与数据关系</th><th>预算要点</th><th>典型失效与定位手段</th></tr></thead><tbody><tr><td>系统同步</td><td>发送端与接收端共用同一时钟源，时钟树分别到达两边</td><td>两边时钟偏斜、数据飞行时间、外部 Tco 与 FPGA Tsu/Th</td><td>时钟线不等长导致保持/建立违例；用 TDR 量时钟到两器件的走线差</td></tr><tr><td>源同步（SDR/DDR）</td><td>发送端随路输出时钟，接收端用该时钟或其相移版本采样</td><td>数据/时钟走线失配、发送端 Tco 变化、采样相位、封装偏斜</td><td>改版缩短时钟线或数据线导致眼图偏心；用 TDR + 扫相/IDELAY 找窗口中心</td></tr><tr><td>自同步（串行/CDR）</td><td>时钟从数据跳变恢复，无随路时钟</td><td>抖动、均衡、参考时钟与 CDR 带宽、码型相关性</td><td>抖动超标或均衡不足；用眼图、BER 扫描与误码统计定位，不适用本文的输入延迟公式</td></tr></tbody></table></div><p> 本文以源同步 DDR 为主，因为它在 ADC、图像传感器、存储器与 FPGA 之间最常见，也最容易在改版时 被 Layout 当成“普通等长线”处理。源同步的核心是：发送端在时钟沿附近把数据推出（Tco），接收端 把时钟移相到数据眼中心再采样。预算要把“发送端 Tco 的不确定范围”“板上数据相对时钟的到达差” “接收端建立/保持与片内偏斜”“时钟抖动与不确定性”“采样相位误差”全部放进同一张表。缺一项， 余量就会被高估。 </p><h2 id="三、走线延迟-把毫米换算成皮秒" tabindex="-1">三、走线延迟：把毫米换算成皮秒 <a class="header-anchor" href="#三、走线延迟-把毫米换算成皮秒" aria-label="Permalink to &quot;三、走线延迟：把毫米换算成皮秒&quot;">​</a></h2><p> 信号在 PCB 上的传播速度由介质有效介电常数决定：<code>v = c / sqrt(εeff)</code>，其中 c 为光速 约 299.79 mm/ns。FR4 的带状线（stripline）εr 通常在 4.0–4.5，传播延迟约 6.5–7.1 ps/mm； 表层微带线（microstrip）因为部分电场在空气中，εeff 较小，约 5.7–6.3 ps/mm。工程上常先用 6.5 ps/mm 做预算，再用 TDR 或板材参数校准；高精度场景应让板厂给出叠层与阻抗，按实际 εr 和 线宽/间距计算。 </p><pre><code>走线延迟估算：
  v = c / sqrt(εeff)
    c = 299.79 mm/ns
    带状线 εr = 4.2  -&gt; sqrt = 2.049 -&gt; v = 146.3 mm/ns -&gt; 6.83 ps/mm
    微带线 εeff = 3.2 -&gt; sqrt = 1.789 -&gt; v = 167.6 mm/ns -&gt; 5.97 ps/mm
  常用预算值：6.5 ps/mm（154 mm/ns），留 ~5% 给叠层与工艺偏差

示例：62 mm 时钟线与 64 mm 数据线
  t_clk = 62 × 6.5e-3 = 0.403 ns
  t_d1  = 64 × 6.5e-3 = 0.416 ns（D1 比时钟晚到 13 ps）
  改版后：时钟 40 mm -&gt; 0.260 ns；数据 65 mm -&gt; 0.4225 ns
  时钟相对数据早到 0.1625 ns = 25 mm × 6.5 ps/mm

除走线外还要计入的延迟/偏斜：
  - 连接器与过孔：每处约几十 ps，需按器件/叠层仿真或 TDR 实测
  - 封装内走线：FPGA/ADC 封装引脚到 die 的差异，常以数据手册或封装模型给出
  - 发送端 Tco 随 PVT 的变化范围（不是单个典型值）
  - 接收端建立/保持、时钟抖动与时钟不确定性</code></pre><p> 走线失配只是预算中的一项，但它最容易在改版时被“顺手”改掉。长度匹配的正确对象是“数据线 + 封装 + 连接器”相对“时钟线 + 封装 + 连接器”的总延迟，而不是只把数据线彼此等长。若数据线 之间等长、但整组相对时钟偏了 25 mm，眼图会整体偏心，所有 bit 一起变差；若只有某根数据线 偏长，则错误集中在该 bit。定位时可以先看误码的 bit 分布，再量对应走线。 </p><h2 id="四、可运行-demo-源同步-ddr-的预算与约束值" tabindex="-1">四、可运行 Demo：源同步 DDR 的预算与约束值 <a class="header-anchor" href="#四、可运行-demo-源同步-ddr-的预算与约束值" aria-label="Permalink to &quot;四、可运行 Demo：源同步 DDR 的预算与约束值&quot;">​</a></h2><p> 下面这个 Python 脚本把第 1–3 节的参数做成预算器：输入时钟/数据线长、发送端 Tco 范围、Tsu/Th、 不确定性、抖动与封装偏斜，输出每个 lane 的建立/保持余量、是否满足 50 ps 保护带，以及可直接 写进 XDC 的 <code>set_input_delay</code> 值。脚本只用标准库，读者可改参数复算自己的板子。 </p><pre><code># board_budget.py — 源同步 DDR 预算（Python 3 标准库，保存后 python board_budget.py 可复现）
# -*- coding: utf-8 -*-
&quot;&quot;&quot;板级源同步 DDR 预算：走线延迟、封装偏斜、时钟相位与约束值。&quot;&quot;&quot;
FWD_MHZ = 200.0
T_BIT = 2.5            # ns，200 MHz DDR = 400 Mb/s
T_SHIFT = 1.25         # ns，90 度相位 = 半个 bit 周期（眼图中心）
V = 6.5e-3             # ns/mm，FR4 带状线假设（约 154 mm/ns）
TCO_MIN, TCO_MAX = 0.30, 0.80
TSU, TH, TUNC, TJIT, TPKG = 0.08, 0.06, 0.07, 0.10, 0.10
GUARD = 0.05


def calc(clk_mm, lanes):
    t_clk = clk_mm * V
    out = []
    for name, mm in lanes:
        t_d = mm * V
        cap = T_SHIFT + t_clk
        latest = TCO_MAX + t_d
        earliest_next = T_BIT + TCO_MIN + t_d
        setup = cap - latest - TSU - TUNC - TJIT - TPKG
        hold = earliest_next - cap - TH - TUNC - TJIT - TPKG
        out.append(dict(name=name, mm=mm, t_d=t_d, cap=cap, latest=latest,
                        setup=setup, hold=hold,
                        dmax=TCO_MAX + t_d - t_clk, dmin=TCO_MIN + t_d - t_clk))
    return out


def report(title, clk_mm, lanes):
    print(&quot;== %s ==&quot; % title)
    print(&quot;转发时钟 %.1f MHz，DDR 双沿 =&gt; bit 周期 %.3f ns；capture=T_SHIFT %.2f + t_pcb_clk %.3f = %.3f ns&quot; % (
        FWD_MHZ, T_BIT, T_SHIFT, clk_mm * V, T_SHIFT + clk_mm * V))
    print(&quot;lane  长度mm  t_pcb(ns)  最晚数据(ns)  setup余量(ns)  hold余量(ns)  判定&quot;)
    ok = True
    for r in calc(clk_mm, lanes):
        good = r[&quot;setup&quot;] &gt;= GUARD and r[&quot;hold&quot;] &gt;= GUARD
        ok = ok and good
        print(&quot;%-4s  %5.1f   %7.3f   %10.3f   %+11.3f   %+10.3f   %s&quot; % (
            r[&quot;name&quot;], r[&quot;mm&quot;], r[&quot;t_d&quot;], r[&quot;latest&quot;], r[&quot;setup&quot;], r[&quot;hold&quot;], &quot;PASS&quot; if good else &quot;FAIL&quot;))
    worst = min(r[&quot;setup&quot;] for r in calc(clk_mm, lanes))
    print(&quot;最差 setup 余量 = %+.3f ns；要求 &gt;= +%.3f ns =&gt; %s&quot; % (worst, GUARD, &quot;PASS&quot; if ok else &quot;FAIL&quot;))
    return worst, ok


base_lanes = [(&quot;D0&quot;, 60.0), (&quot;D1&quot;, 64.0)]
print(&quot;参数：Tco %.2f-%.2f ns，Tsu %.2f，Th %.2f，Tunc %.2f，Tjit %.2f，Tpkg %.2f ns；走线 %.1f ps/mm&quot; % (
    TCO_MIN, TCO_MAX, TSU, TH, TUNC, TJIT, TPKG, V * 1e3))
w0, ok0 = report(&quot;基线：clk 62 mm，数据 60/64 mm&quot;, 62.0, base_lanes)
print()
print(&quot;基线约束值（以 FPGA 端口处的转发时钟 adc_fwd_clk 为参考，MAX/MIN 分别给）：&quot;)
for r in calc(62.0, base_lanes):
    print(&quot;  %s: set_input_delay -clock [get_clocks adc_fwd_clk] -max %.3f -min %.3f [get_ports adc_d%c]&quot; % (
        r[&quot;name&quot;], r[&quot;dmax&quot;], r[&quot;dmin&quot;], r[&quot;name&quot;][1]))
print()
w1, ok1 = report(&quot;ECO 后：clk 40 mm，数据 65/65 mm&quot;, 40.0, [(&quot;D0&quot;, 65.0), (&quot;D1&quot;, 65.0)])
print()
allow = (w0 - GUARD) / V
mismatch = 65.0 - 40.0
print(&quot;基线允许的时钟-数据总失配 = (%.3f - %.2f) / %.4f = %.1f mm&quot; % (w0, GUARD, V, allow))
print(&quot;ECO 失配 = %.0f mm，超出允许值 %.1f mm；最差余量变化 %+.3f ns ≈ %.1f mm x %.1f ps/mm&quot; % (
    mismatch, allow, w1 - w0, mismatch, V * 1e3))
print(&quot;结论：基线 PASS、ECO FAIL；长度匹配约束应写成 |L_data - L_clk| &lt;= %.0f mm（再留 2 mm 给封装/连接器差异）。&quot; % (allow - 2))</code></pre><p> 在本机 Python 3.12 实际运行（基线 62 mm 时钟、60/64 mm 数据；ECO 后 40 mm 时钟、65/65 mm 数据）， 输出如下： </p><pre><code>$ python board_budget.py
参数：Tco 0.30-0.80 ns，Tsu 0.08，Th 0.06，Tunc 0.07，Tjit 0.10，Tpkg 0.10 ns；走线 6.5 ps/mm
== 基线：clk 62 mm，数据 60/64 mm ==
转发时钟 200.0 MHz，DDR 双沿 =&gt; bit 周期 2.500 ns；capture=T_SHIFT 1.25 + t_pcb_clk 0.403 = 1.653 ns
lane  长度mm  t_pcb(ns)  最晚数据(ns)  setup余量(ns)  hold余量(ns)  判定
D0     60.0     0.390        1.190        +0.113       +1.207   PASS
D1     64.0     0.416        1.216        +0.087       +1.233   PASS
最差 setup 余量 = +0.087 ns；要求 &gt;= +0.050 ns =&gt; PASS

基线约束值（以 FPGA 端口处的转发时钟 adc_fwd_clk 为参考，MAX/MIN 分别给）：
  D0: set_input_delay -clock [get_clocks adc_fwd_clk] -max 0.787 -min 0.287 [get_ports adc_d0]
  D1: set_input_delay -clock [get_clocks adc_fwd_clk] -max 0.813 -min 0.313 [get_ports adc_d1]

== ECO 后：clk 40 mm，数据 65/65 mm ==
转发时钟 200.0 MHz，DDR 双沿 =&gt; bit 周期 2.500 ns；capture=T_SHIFT 1.25 + t_pcb_clk 0.260 = 1.510 ns
lane  长度mm  t_pcb(ns)  最晚数据(ns)  setup余量(ns)  hold余量(ns)  判定
D0     65.0     0.422        1.223        -0.063       +1.382   FAIL
D1     65.0     0.422        1.223        -0.063       +1.382   FAIL
最差 setup 余量 = -0.063 ns；要求 &gt;= +0.050 ns =&gt; FAIL

基线允许的时钟-数据总失配 = (0.087 - 0.05) / 0.0065 = 5.7 mm
ECO 失配 = 25 mm，超出允许值 5.7 mm；最差余量变化 -0.150 ns ≈ 25.0 mm x 6.5 ps/mm
结论：基线 PASS、ECO FAIL；长度匹配约束应写成 |L_data - L_clk| &lt;= 4 mm（再留 2 mm 给封装/连接器差异）。</code></pre><p> 这张输出里有三个值得逐行读的结论。第一，基线本身也只有 +0.087 ns 余量，距离 50 ps 保护带只多 37 ps，这解释了为什么它“常温能跑”却经不起改版。第二，失配 25 mm 带来约 0.163 ns 的时钟提前， 但最差余量只下降 0.150 ns，是因为数据线从 64 mm 变为 65 mm 还多损失了约 6.5 ps；两个方向叠加 要逐项算，不能只拿“25 mm × 6.5”当全部。第三，脚本给出的 <code>set_input_delay</code> 是 <code>Tco + t_pcb_data − t_pcb_clk</code>：D0 的 <code>-max 0.787</code> 与 <code>-min 0.287</code> 分别对应最晚和最早到达，两个值必须分别写，不能把 <code>-max</code> 抄给 <code>-min</code>。 </p><div class="callout tip"><div class="callout-title">Demo 的复现方式与边界</div><p> 把上面脚本保存为 <code>board_budget.py</code>，<code>python board_budget.py</code> 即可复现； 改 <code>FWD_MHZ</code>、<code>TCO_*</code>、<code>V</code> 与线长即可算自己的接口。脚本是 确定性预算，不是 SPICE 或 IBIS 仿真：它不建模反射、串扰、过孔残桩与接收端均衡，也不替代 TDR/眼图实测；它回答的是“在给定假设下余量够不够、失配允许多少毫米”。 </p></div><h2 id="五、约束落地-input-delay-怎样对应到板级预算" tabindex="-1">五、约束落地：input_delay 怎样对应到板级预算 <a class="header-anchor" href="#五、约束落地-input-delay-怎样对应到板级预算" aria-label="Permalink to &quot;五、约束落地：input_delay 怎样对应到板级预算&quot;">​</a></h2><p> 以转发时钟为例，<code>set_input_delay</code> 的数值是数据在 FPGA 引脚处相对参考时钟边沿的 到达时间：<code>-max = Tco_max + t_pcb_data_max − t_pcb_clk_max</code>， <code>-min = Tco_min + t_pcb_data_min − t_pcb_clk_min</code>。这里的 PCB 延迟要按“数据相对 时钟”的差来取，而不是各自相对源端的绝对值；若走线存在长度差，数据与时钟的差会直接进入 input_delay。采样沿的 90° 相移不在 input_delay 里，而在 MMCM 输出相位或 IDELAY 中实现，工具 会把生成时钟的相位带入 setup/hold 关系。DDR 双沿采样时，两个沿都要约束，用 <code>-clock_fall -add_delay</code> 追加下降沿约束；漏写上升或下降任一沿，就有一半数据没被 分析。相关时钟、IO 约束基础见 <a href="/fpga/02-hdl/timing-constraints-sdc.html">时序约束与 SDC/XDC 实践</a>。 </p><pre><code># 源同步 DDR 输入约束骨架（XDC 示例，端口名/时钟名按实际工程替换）
create_clock -name adc_fwd_clk -period 5.000 [get_ports adc_fwd_p]
# 采样沿相移在 MMCM/IDELAY 中产生；也可用 create_generated_clock 描述实际捕获时钟
set_input_delay -clock [get_clocks adc_fwd_clk] -max 0.787 -min 0.287 [get_ports {adc_d0}]
set_input_delay -clock [get_clocks adc_fwd_clk] -max 0.813 -min 0.313 [get_ports {adc_d1}]
set_input_delay -clock [get_clocks adc_fwd_clk] -clock_fall -max 0.787 -min 0.287 -add_delay [get_ports {adc_d0}]
set_input_delay -clock [get_clocks adc_fwd_clk] -clock_fall -max 0.813 -min 0.313 -add_delay [get_ports {adc_d1}]
# 报告核对：输入 hold 不能只看 -max 是否覆盖；检查 Requirement 与 Clock Path Skew
report_timing -from [get_ports {adc_d*}] -delay_type min_max -max_paths 20</code></pre><p> 如果是 FPGA 向外发送数据（比如驱动 DAC 或存储器），方向反过来：<code>set_output_delay</code> 的 <code>-max</code> 等于外部器件建立时间加数据相对时钟的 PCB 延迟，<code>-min</code> 等于 数据相对时钟的 PCB 延迟减去外部器件保持时间，因此 <code>-min</code> 完全可能为负。 Quartus 的 SDC 同样使用 <code>set_input_delay</code>/<code>set_output_delay</code>，但对象 查询、虚拟时钟与默认时序模型的处理不同；从 XDC 迁到 SDC 时，应把每条约束的物理含义重写一遍， 不要机械替换命令。源同步接口的电气标准、端接与电平边界见 <a href="/fpga/01-foundation/io-logic-levels.html">IO 标准、源同步接口与端接</a>。 </p><h2 id="六、测量验证-走线延迟、眼图与温度电压扫描" tabindex="-1">六、测量验证：走线延迟、眼图与温度电压扫描 <a class="header-anchor" href="#六、测量验证-走线延迟、眼图与温度电压扫描" aria-label="Permalink to &quot;六、测量验证：走线延迟、眼图与温度电压扫描&quot;">​</a></h2><p> 板级预算必须在样机上闭环，否则它只是一份纸面推导。走线延迟用 TDR（时域反射）测量最直接： 在空闲时测量时钟线与数据线的传播延迟，或测量两线之间的差值；TDR 需要校准测试夹具与过孔延迟， 对于短走线，校零误差本身可能达到几十皮秒。没有 TDR 时，可用矢网测相位差换算群时延，或用 两路等长探头同时看驱动端与接收端的边沿；示波器探头的地线长度不一致会引入几十皮秒误差， 测量时钟与数据的偏斜要用同一型号、同一接地方式、相近长度的探头。 </p><p> 眼图与扫相更接近“系统级余量”。方法一：用 IDELAY/MMCM 相位扫描，把采样沿从早到晚逐档移动， 记录每档的误码率，得到误码率浴盆曲线；曲线两侧交点就是可用窗口，窗口中心对应最佳相位， 窗口宽度减去建立/保持与抖动后才是余量。方法二：用示波器在接收端（最好用低负载差分探头） 测数据眼图，把时钟边沿位置叠加到眼图上，检查时钟沿是否落在眼图中心附近。两种方法都要看 最坏温度与电压，而不是只在 25 ℃ 测一次；发送端 Tco 与走线延迟都随温度和电压变化，基线看似 居中的眼图可能在低温下偏移。 </p><p> 还要验证“其他板子也一样”。在至少 3–5 块样机、不同批次 PCB 与不同温度点上重复眼图/误码测试， 观察窗口中心的漂移范围；若板间漂移已经超过预算中的保护带，说明叠层、连接器或器件批次带来的 散差比预期大，需要把散差计入预算并收紧匹配规则。对于量产，可把 IDELAY 扫描或误码计数做成 上电自检；但不要在不知道原因的情况下用“自动扫到能过”去掩盖板级设计问题，相关在线调试方法 见 <a href="/fpga/06-verification/jtag-debug-live.html">JTAG 与在线调试</a>。 </p><h2 id="七、失效反例复盘-改版、误码与把-max-抄给-min" tabindex="-1">七、失效反例复盘：改版、误码与把 -max 抄给 -min <a class="header-anchor" href="#七、失效反例复盘-改版、误码与把-max-抄给-min" aria-label="Permalink to &quot;七、失效反例复盘：改版、误码与把 -max 抄给 -min&quot;">​</a></h2><p> 回到开篇的采集卡。现象是改版后高低温零星丢点，且只在长时间统计里出现。定位过程分四步： 第一步，读误码的 bit 分布，发现 D0、D1 都有，不集中某一个 bit；第二步，把误码率对温度与 采样相位扫描，看到最佳采样点整体偏向晚相位，且低温更差；第三步，用 TDR 量得时钟 40 mm、 数据 65 mm，失配 25 mm；第四步，把改版后的线长代入预算，setup 余量 -0.063 ns，与扫相看到的 “窗口右移、左侧不足”完全一致。 </p><p> 对策不是继续加去耦或换 ADC，而是改板：把时钟与数据在源端同层同组走线，恢复时钟 55 mm 左右、 数据控制在 53–57 mm，并在连接器两侧等长；如果来不及改板，则在 FPGA 端用 IDELAY 把采样沿 整体后移约两个 tap 的等效延迟，同时把输入约束更新为新的线长。临时补救只适用于少量样机，量产 必须回到版图修正，因为 IDELAY 的 tap 延迟随温度电压漂移，靠寄存器“补出来的余量”不可重复。 修复后用三温高低温循环与每板扫相复测，把最佳相位与可用窗口记录下来，作为下一版的匹配公差依据。 </p><p> 另一个更常见的现场错误是把 <code>-max</code> 抄给 <code>-min</code>。比如基线 D0 的 <code>-max</code> 是 0.787 ns，工程师图省事写成 <code>-min 0.787</code>，却把真实的最早到达 0.287 ns 隐藏掉；工具算出的保持余量会凭空多出约 0.5 ns，实际板上早到数据可能已经在采样沿 之后变化。反向的错误是只写 <code>-min</code> 不写 <code>-max</code>，建立检查失去依据。签核 脚本应强制要求每个输入端口都有独立的 max/min 值，并把它们与预算表逐项对账。 </p><h2 id="八、决策表与检查清单" tabindex="-1">八、决策表与检查清单 <a class="header-anchor" href="#八、决策表与检查清单" aria-label="Permalink to &quot;八、决策表与检查清单&quot;">​</a></h2><div class="table-wrap"><table class="data"><caption>表 2 · 板级时序问题的分诊与处置（距离/延迟按 FR4 约 6.5 ps/mm 估算，实际以叠层与 TDR 为准）</caption><thead><tr><th>现象或证据</th><th>优先检查</th><th>处置</th><th>不要做</th></tr></thead><tbody><tr><td>眼图整体偏心、最佳相位不在中心</td><td>时钟与数据总长度差、连接器/封装差异</td><td>改版等长或 IDELAY/相位补偿，更新 input_delay</td><td>只调 IDELAY 不更新约束与原因记录</td></tr><tr><td>只有某个 bit 错</td><td>该数据线长度、过孔、串扰、端接</td><td>TDR 量单线；检查邻线间距与回流路径</td><td>当成抖动或电源问题处理</td></tr><tr><td>误码随温度/电压变化、常温正常</td><td>最坏 corner 余量、Tco 范围、走线延迟漂移</td><td>按最坏条件重算预算，三温复测并留保护带</td><td>用常温长跑代替高低温验证</td></tr><tr><td>报告 slack 很大但板上错</td><td>约束是否按实际线长与真实 Tco 填写；min 是否被抄成 max</td><td>重新量线长，逐端口核对 max/min</td><td>相信报告数字、跳过 TDR/眼图</td></tr><tr><td>换多批板表现不同</td><td>叠层 εr、线宽、连接器批次、器件 Tco 散差</td><td>把散差计入预算；收紧匹配公差；逐板记录</td><td>只挑“能过”的板子交付</td></tr><tr><td>降频后误码消失</td><td>setup 余量是否不足；并非 hold</td><td>按预算补余量或改版</td><td>把降频当量产方案而不查根因</td></tr></tbody></table></div><ol class="steps"><li><b>先确认接口类型</b>：系统同步、源同步还是自同步；源同步要确认采样相位由 MMCM、IDELAY 还是外部时钟芯片产生。</li><li><b>拿真实线长</b>：从版图/叠层导出时钟与每根数据的走线长度、连接器与过孔，按实际 εr 换算延迟，不用“目测等长”。</li><li><b>取最坏 Tco 与 Tsu/Th</b>：发送端与接收端都用数据手册的最大/最小值，再叠加温度电压范围，不用典型值。</li><li><b>算三项</b>：建立余量、保持余量、允许的总失配；同时确认保护带（如 50 ps）与板间散差。</li><li><b>约束写全</b>：DDR 双沿、max/min 分开、时钟相移正确；更新线长后同步更新 input_delay/output_delay。</li><li><b>样机实测</b>：TDR 量走线差；扫相/眼图找窗口中心；至少三温与 3–5 块板，记录窗口漂移。</li><li><b>改版留痕</b>：把匹配规则写成 Layout 约束（如时钟与数据总长差 ≤ 4 mm），并在原理图/版图评审时逐项签核。</li><li><b>量产可测</b>：把误码计数或 IDELAY 健康检查纳入上电自检；异常时保存相位/温度证据，不要静默“扫到能过”。</li></ol><p> 板级时序预算的终点不是一张“算过”的表，而是一条从版图到 FPGA 约束再到实测的眼图证据链。相关 阅读：高速接口的 SI、均衡与眼图细节见 <a href="/fpga/05-timing-physical/high-speed-io.html">高速 IO 与源同步接口</a>； 时钟相位与偏斜见 <a href="/fpga/05-timing-physical/clock-tree-architectures.html">FPGA 时钟树架构</a>； 片内 IO 约束与报告口径见 <a href="/fpga/05-timing-physical/sta-basics.html">静态时序分析</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>7 Series FPGAs SelectIO Resources User Guide</em> (UG471)</strong>：输入/输出延迟、IDELAY/ODELAY、DDR 采样与源同步接口的 FPGA 侧参数；具体器件与速度等级以手册为准。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Using Constraints</em> (UG903)</strong>：<code>set_input_delay</code>/<code>set_output_delay</code>、<code>-clock_fall</code>、<code>-add_delay</code> 与生成时钟约束。</li><li><strong>[A] JEDEC, <em>JESD79-4</em> (DDR4 SDRAM) 与 <em>JESD79-5</em> (DDR5 SDRAM)</strong>：源同步时序、建立/保持与训练相关定义；不把其中数值当作任意接口的通用余量。</li><li><strong>[A] IPC, <em>IPC-2141A: Design Guide for High-Speed Controlled Impedance Circuit Boards</em> 与 <em>IPC-2221B: Generic Standard on Printed Board Design</em></strong>：叠层、阻抗、走线延迟与 PCB 设计约定。</li><li><strong>[C] Howard Johnson, Martin Graham, <em>High-Speed Digital Design: A Handbook of Black Magic</em> (Prentice Hall, 1993)</strong> 与 <strong>Eric Bogatin, <em>Signal and Power Integrity – Simplified</em></strong>：传输线、反射、串扰与测量基础的经典参考。</li><li><strong>[A] Intel/Altera, <em>Quartus Prime Pro Edition User Guide: Timing Analyzer</em></strong>：SDC 输入/输出延迟与源同步时序分析口径；与 Vivado 的选项与默认处理不同，以所用版本为准。</li><li><strong>[D] 工程经验与构造算例</strong>：第一、四、七节的情节、线长与误码现象为教学构造，数值由公开的 FR4 传播速度与典型器件参数假设推算；实际项目需以叠层参数、器件手册与 TDR/眼图实测替换。</li></ul><p> 截至 2026-12，文中 FPGA 时序参数、SDC/XDC 语法与板级测量建议以 AMD、Intel、JEDEC 与 IPC 官方文档为准； 不同速度等级、封装与叠层会改变具体数值。本文提供的是预算框架与可复算示例，不替代针对具体板卡的 信号完整性仿真与实测签核。 </p>`,40)])])}const u=e(d,[["render",c]]);export{_ as __pageData,u as default};
