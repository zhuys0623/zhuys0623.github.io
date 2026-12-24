import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"FPGA 时钟树架构：BUFG/MMCM、全局/区域时钟与偏斜","description":"同一份 RTL 换一种时钟接法，hold 余量从 +0.200 ns 掉到 -0.450 ns。本文拆解从时钟源、MMCM、BUFG/BUFGCE 到叶寄存器的时钟树，算清插入延迟、跨区偏斜与扇出，并给出可运行的时钟树预算脚本与上板验证步骤。","frontmatter":{"title":"FPGA 时钟树架构：BUFG/MMCM、全局/区域时钟与偏斜","description":"同一份 RTL 换一种时钟接法，hold 余量从 +0.200 ns 掉到 -0.450 ns。本文拆解从时钟源、MMCM、BUFG/BUFGCE 到叶寄存器的时钟树，算清插入延迟、跨区偏斜与扇出，并给出可运行的时钟树预算脚本与上板验证步骤。","outline":[2,3]},"headers":[],"relativePath":"fpga/05-timing-physical/clock-tree-architectures.md","filePath":"fpga/05-timing-physical/clock-tree-architectures.md","lastUpdated":1798101588000}'),s={name:"fpga/05-timing-physical/clock-tree-architectures.md"};function l(d,t,c,i,r,u){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">FPGA · 05 时序与物理 · 时钟树架构</div><h1>FPGA 时钟树架构：BUFG/MMCM、全局/区域时钟与偏斜</h1><p class="doc-lead"> 时钟不是一根“跑得很快的线”，而是一棵从源到每个触发器时钟脚的树：每一级缓冲、每一段布线、每一个 跨时钟区的拐弯，都会变成发射与捕获之间的到达时间差。工程师常常只盯着逻辑级数，却让一条“同域路径” 因为捕获时钟多走了 0.65 ns 而保持违例。本文从一次跨区布局加 BUFGCE 门控引起的 hold 失效讲起， 把时钟资源、MMCM 位置、偏斜预算与上板验证串成一条可复算的链路。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-TIM-CLK</span><span class="chip">维度：时序与物理</span><span class="chip">适用：Xilinx 7 Series / UltraScale+；Altera Cyclone–Agilex</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、工程现场-setup-余量更大了-hold-却崩了" tabindex="-1">一、工程现场：setup 余量更大了，hold 却崩了 <a class="header-anchor" href="#一、工程现场-setup-余量更大了-hold-却崩了" aria-label="Permalink to &quot;一、工程现场：setup 余量更大了，hold 却崩了&quot;">​</a></h2><p> 某 200 MHz 数据采集板在 Kintex-7 上做 8 通道抽取滤波。初版把滤波器的发射寄存器与捕获累加器放在 同一时钟区域，共用 MMCM 的一路 200 MHz 输出和同一个 BUFG，时序报告 WNS +1.20 ns、WHS +0.20 ns， 余量不算宽裕但稳定。第二版为了给高速收发器让出布局，把累加器搬到了相邻时钟区，并顺手用一个 BUFGCE 给累加器时钟加了使能门控，逻辑和约束都没有改。 </p><p> 重跑实现后，setup 余量反而涨到 +1.85 ns，团队以为布局优化奏效；但 WHS 变成 -0.450 ns，最差路径 正是滤波器到累加器这条同域路径。最初有人怀疑是 BUFGCE 的使能时序，尝试把使能固定为常高，问题 原样存在；又把 200 MHz 降到 100 MHz，setup 余量继续变大，hold 违例仍是 -0.450 ns。直到把实现后的 时钟路径报告打印出来，才看到真正原因：发射分支的时钟插入延迟约 2.35 ns，捕获分支因为跨区绕行再加 BUFGCE 约 3.00 ns，捕获时钟比发射时钟晚到 0.65 ns。 </p><p> 把数代进保持不等式就明白了：数据最小延迟 0.45 ns，保持时间 0.10 ns，不确定性 0.15 ns，偏斜按 “捕获减发射”记 +0.65 ns，于是 <code>slack_hold = 0.45 − 0.10 − 0.15 − 0.65 = −0.45 ns</code>。 同样这 0.65 ns 对 setup 是“捕获沿更晚、期限更宽”，所以 setup 从 +1.20 涨到 +1.85 ns。一个延迟差 同时把一侧变松、另一侧变紧，而 hold 与周期无关，降频自然不会让 -0.45 变成正数。修复不是加缓冲， 而是把发射与捕获拉回同一时钟区域、共用同一 BUFG 分支，捕获分支插入延迟回到 2.35 ns；若必须跨区， 则要在发射端补最小延迟或改用能平衡两边延迟的架构。 </p><div class="callout key"><div class="callout-title">偏斜是有符号的：先定“捕获减发射”</div><p> 时钟偏斜不是“差多少”的绝对值，而是“捕获时钟到达时刻减发射时钟到达时刻”。同一份正偏斜会让 setup 变松、hold 变紧；负偏斜反之。报告里“Clock Path Skew”符号与定义要逐字确认，再代入公式， 否则很容易把 -0.45 ns 的根因归到错误的方向上。 </p></div><h2 id="二、时钟树的全貌-从源到叶寄存器经过哪几段" tabindex="-1">二、时钟树的全貌：从源到叶寄存器经过哪几段 <a class="header-anchor" href="#二、时钟树的全貌-从源到叶寄存器经过哪几段" aria-label="Permalink to &quot;二、时钟树的全貌：从源到叶寄存器经过哪几段&quot;">​</a></h2><p> 一颗现代 FPGA 的时钟路径可以分成五段：时钟源、源到芯片的输入路径、片内时钟生成与去抖（MMCM/PLL）、 时钟分发缓冲（全局/区域/IO 时钟）、以及缓冲到叶寄存器的专用布线。每一段都有自己的插入延迟，且 随工艺、电压、温度以及布局位置变化；所谓“时钟树偏斜”，就是任意两个叶端之间这五段累计延迟的差。 </p><pre><code>时钟树（Xilinx 7 系列概念示意，具体资源随器件与封装变化）

  板级晶振/恢复时钟
       │ 专用时钟引脚（MRCC/SRCC，差分或单端）
       ▼
  IBUFG / 输入缓冲 ──► MMCM/PLL（倍频/分频/相移/去抖）
                              │  CLKOUT0/1/2…
                              ▼
               BUFG / BUFGCE / BUFGCE_DIV（全局，可到所有区域）
               BUFH（区域水平）、BUFR（区域）、BUFIO（IO 时钟）
                              │  专用时钟布线
                              ▼
                 叶寄存器 CLK 脚（时钟路径）
   数据路径：叶 A 的 Q ──► 组合逻辑/布线 ──► 叶 B 的 D
   偏斜 Tskew = 叶 B 的时钟到达时刻 − 叶 A 的时钟到达时刻</code></pre><p> 这条链上，MMCM/PLL 的作用是“生成想要的频率与相位，并尽量把输入抖动滤掉”；BUFG 的作用是把一路 时钟低偏斜地送到全芯片；BUFGCE 在 BUFG 前加使能，可以关断整条分支；区域时钟（BUFH/BUFR）只在 一个时钟区域内可用，插入延迟与负载通常更小，但不能随意驱动到区域外。Altera 的对应概念是全局时钟 网络（GCLK）、区域时钟（RCLK）、PLL 输出与 Clock Control Block；术语不同，但“源—生成—分发—叶” 的分层和偏斜账本是一样的。 </p><p> 第一类常见错误是把“普通逻辑产生的时钟”当成真正的时钟树。用触发器 Q 输出经组合逻辑接到 BUFG， 虽然最终也走了全局缓冲，但源端是普通布线、经过组合门，抖动、占空比和到达时间都不可控；若直接拿 普通 IO 驱动区域时钟，还可能因为该引脚不在时钟能力引脚上而借用普通布线，偏斜和抖动同时变差。 第二类错误是忽略“门控的位置”：BUFGCE 放在全局缓冲上，关断的是整条全局分支，启动时还要计入 CE 到输出的使能延迟与重新锁定/稳定时间；把使能做成逻辑与门串在时钟上，则会产生毛刺与 runt pulse。 第三类错误是布局：同一时钟域的两个寄存器分处不同区域，即使都来自同一个 BUFG，树枝长度与负载不同， skew 也可能从几十皮秒涨到几百皮秒，足以吃掉保持余量。 </p><h2 id="三、时钟资源与适用边界" tabindex="-1">三、时钟资源与适用边界 <a class="header-anchor" href="#三、时钟资源与适用边界" aria-label="Permalink to &quot;三、时钟资源与适用边界&quot;">​</a></h2><p> 选哪种缓冲不是“全局最好”这么简单。全局缓冲驱动范围大、偏斜控制好，但数量有限、插入延迟和功耗 更高；区域与 IO 缓冲延迟小、灌电流能力有限，只适合局部；MMCM/PLL 是生成与去抖资源，不应被当成 普通时钟缓冲用。下面这张表按“这条时钟要驱动多大范围”给出选择条件，具体可用数量以器件资源报告为准。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 常见时钟资源的适用范围与约束注意（Xilinx 与 Altera 对应关系为概念映射）</caption><thead><tr><th>资源（Xilinx / 典型用途）</th><th>Altera 对应概念</th><th>适用条件</th><th>布局与约束注意</th></tr></thead><tbody><tr><td><code>BUFG</code>：全局缓冲，驱动全芯片时钟域</td><td>GCLK 全局时钟网络</td><td>一个时钟域跨越多个时钟区；需要全芯片低偏斜分发</td><td>数量有限；尽量一域一个全局缓冲，不要用多个 BUFG 拼同一时钟树</td></tr><tr><td><code>BUFGCE</code>：带使能的全局缓冲</td><td>Clock Control Block 的 enable/bypass 控制</td><td>需要整域停钟做低功耗；停机期间下游逻辑无翻转</td><td>会使能同步到时钟域避免毛刺；停机时 ILA 等采样也会停；恢复有使能延迟</td></tr><tr><td><code>BUFH</code> / <code>BUFR</code>：区域时钟缓冲</td><td>RCLK 区域时钟网络</td><td>时钟只在一个时钟区内部使用；区域边界固定</td><td>不能驱动到区域外；跨区域寄存器要改回全局时钟或分域处理</td></tr><tr><td><code>BUFIO</code> / <code>BUFMR</code>：IO 与多区域缓冲</td><td>IO 时钟网络与区域级联</td><td>源同步 IO 的采样时钟、串行器/解串器随路时钟</td><td>一般只在同一 IO bank 或相邻区域；不能当通用全局时钟用</td></tr><tr><td><code>MMCM</code> / <code>PLL</code>：生成、倍频/分频、相移与去抖</td><td>PLL 与 Clock Control Block</td><td>需要非整数倍频、相位偏移、多个同源输出或抖动滤除</td><td>VCO 频率与 M/D/O 有范围；输出必须走专用时钟路径；输入抖动不能被“修复”，只能被滤掉一部分</td></tr></tbody></table></div><p> 还有一类边界是“时钟来自哪里”。外部晶振经专用时钟引脚进入，能保持较好的抖动；从普通 IO 或逻辑 内部生成的时钟，抖动和偏斜都要计入预算；从高速收发器恢复出的时钟，其抖动指标来自收发器手册， 与参考时钟质量有关。无论哪一种，只要同一时钟域内存在“发射叶”和“捕获叶”，时钟树偏斜就必须与 数据路径的最小/最大延迟一起算。下一节把它写成可以手算的账。 </p><h2 id="四、偏斜、插入延迟与-setup-hold-的关系" tabindex="-1">四、偏斜、插入延迟与 setup/hold 的关系 <a class="header-anchor" href="#四、偏斜、插入延迟与-setup-hold-的关系" aria-label="Permalink to &quot;四、偏斜、插入延迟与 setup/hold 的关系&quot;">​</a></h2><p> 设发射叶的时钟插入延迟为 <code>Tclk_launch</code>，捕获叶为 <code>Tclk_capture</code>，则 <code>Tskew = Tclk_capture − Tclk_launch</code>。数据从发射触发器 Q 出来，经过 <code>Tco</code>、 组合逻辑 <code>Tlogic</code> 与布线 <code>Troute</code>，到达捕获触发器 D。忽略公共路径悲观量时： </p><pre><code>setup: setup_slack = Tclk − Tsu − Tunc + Tskew − (Tco_max + Tlogic_max + Troute_max)
hold : hold_slack  = (Tco_min + Tlogic_min + Troute_min) − Th − Tunc − Tskew

代入示例（200 MHz，Tclk = 5.000 ns，Tsu = 0.050，Th = 0.100，Tunc = 0.150 ns）：
  数据路径 max = 0.350 + 2.200 + 1.050 = 3.600 ns
  数据路径 min = 0.250 + 0.100 + 0.100 = 0.450 ns

场景 A（同一区域、共用 BUFG 分支）：Tskew = 0.000
  setup_slack = 5.000 − 0.050 − 0.150 + 0.000 − 3.600 = +1.200 ns
  hold_slack  = 0.450 − 0.100 − 0.150 − 0.000 = +0.200 ns

场景 B（捕获叶跨区 + BUFGCE）：Tskew = 3.000 − 2.350 = +0.650
  setup_slack = 5.000 − 0.050 − 0.150 + 0.650 − 3.600 = +1.850 ns
  hold_slack  = 0.450 − 0.100 − 0.150 − 0.650 = −0.450 ns

判据示例（团队约定）：setup ≥ +0.100 ns，hold ≥ +0.050 ns
  A 通过；B 在 setup 上更宽松，却在 hold 上失败。</code></pre><p> 这张算例把三件事钉死。第一，偏斜不是“越小越安全”的单向指标，正偏斜对 setup 是收益、对 hold 是 代价；第二，hold 与 Tclk 无关，降低频率不会改变 -0.450 ns；第三，修复要针对偏斜符号与结构，而不是 盲目加延迟。若 B 场景中确实必须让捕获时钟晚到，可在发射端的数据路径补最小延迟（增加 <code>Tco_min + Tlogic_min + Troute_min</code>）或在发射分支加同样的时钟延迟来抵消 Tskew，但这会 消耗 setup 余量；更根本的办法是让两个叶回到同一时钟区、共用同一 BUFG 分支，从源头消除跨区差。 </p><p> 实际报告里还要处理时钟不确定性、公共路径悲观量（CPR）与 OCV 降额：<code>Tunc</code> 应包含 MMCM 输出抖动、时钟树偏斜余量与设计留量，而不是把 <code>Tskew</code> 再扣一次；工具报出的 “Clock Path Skew”和“Clock Pessimism Removal”在 <a href="/fpga/05-timing-physical/sta-basics.html">静态时序分析</a> 中有完整读法。本文的偏斜只讲树本身造成的到达时间差，两者不要混为一谈。 </p><h2 id="五、可运行-demo-算清-mmcm-分频与两分支偏斜" tabindex="-1">五、可运行 Demo：算清 MMCM 分频与两分支偏斜 <a class="header-anchor" href="#五、可运行-demo-算清-mmcm-分频与两分支偏斜" aria-label="Permalink to &quot;五、可运行 Demo：算清 MMCM 分频与两分支偏斜&quot;">​</a></h2><p> 下面的脚本把两件事放一起做：先用“参考 25 MHz、目标 200/100/50 MHz、VCO 600–1200 MHz、M 2–64、 D 1–106、O 1–128”这组典型假设搜索合法的 MMCM 分频组合；再把上一节的分支插入延迟、数据路径与 setup/hold 公式代进去，输出两个布局场景的余量。参数是示例值，实际项目应把 VCO 范围、M/D/O 上下限 换成所用器件与速度等级的值，并用实现后的时钟报告校准插入延迟。 </p><pre><code># clk_tree.py — MMCM 分频可行性 + 两分支偏斜预算（Python 3 标准库，保存后 python clk_tree.py 可复现）
# -*- coding: utf-8 -*-
&quot;&quot;&quot;时钟树预算：MMCM 分频可行性 + 两分支插入延迟/偏斜与 setup/hold 余量。&quot;&quot;&quot;
FREF = 25.0          # MHz
VCO_MIN, VCO_MAX = 600.0, 1200.0
TARGETS = [(&quot;CLKOUT0&quot;, 200.0), (&quot;CLKOUT1&quot;, 100.0), (&quot;CLKOUT2&quot;, 50.0)]

sols, seen = [], set()
for m in range(2, 65):
    for d in range(1, 107):
        fvco = FREF * m / d
        if not (VCO_MIN &lt;= fvco &lt;= VCO_MAX):
            continue
        outs, ok = [], True
        for name, f in TARGETS:
            o = fvco / f
            if abs(o - round(o)) &gt; 1e-9 or not (1 &lt;= round(o) &lt;= 128):
                ok = False
                break
            outs.append(int(round(o)))
        if ok and (round(fvco, 6), tuple(outs)) not in seen:
            seen.add((round(fvco, 6), tuple(outs)))
            sols.append((fvco, m, d, outs))
sols.sort()
print(&quot;参考 %.3f MHz；VCO 假设 %.0f-%.0f MHz；M 2-64，D 1-106，O 1-128&quot; % (FREF, VCO_MIN, VCO_MAX))
print(&quot;可行分频解（按 VCO 升序、去掉等价解后取前 3 组）：&quot;)
print(&quot;  M   D   VCO(MHz)   O0(200MHz) O1(100MHz) O2(50MHz)&quot;)
for fvco, m, d, outs in sols[:3]:
    print(&quot;  %-3d %-3d %-10.3f %-10d %-10d %-10d&quot; % (m, d, fvco, outs[0], outs[1], outs[2]))
print()

# 时钟树插入延迟预算（示例假设，单位为 ns；应用报告校准）
launch = dict(name=&quot;launch S&quot;, mmcm=0.00, buf=1.80, route=0.55)
same = dict(name=&quot;capture C 同区&quot;, mmcm=0.00, buf=1.80, route=0.55)
cross = dict(name=&quot;capture C 跨区+CE&quot;, mmcm=0.00, buf=1.95, route=1.05)
for b in (launch, same, cross):
    b[&quot;total&quot;] = b[&quot;mmcm&quot;] + b[&quot;buf&quot;] + b[&quot;route&quot;]

TCLK = 5.000
TSU, TH, TUNC = 0.050, 0.100, 0.150
TCO_MIN, TLOGIC_MIN, TROUTE_MIN = 0.250, 0.100, 0.100
TCO_MAX, TLOGIC_MAX, TROUTE_MAX = 0.350, 2.200, 1.050
data_min = TCO_MIN + TLOGIC_MIN + TROUTE_MIN
data_max = TCO_MAX + TLOGIC_MAX + TROUTE_MAX


def margins(skew):
    return TCLK - TSU - TUNC + skew - data_max, data_min - TH - TUNC - skew


print(&quot;分支插入延迟（ns，示例假设）：&quot;)
for b in (launch, same, cross):
    print(&quot;  %-18s buf=%.2f route=%.2f total=%.2f&quot; % (b[&quot;name&quot;], b[&quot;buf&quot;], b[&quot;route&quot;], b[&quot;total&quot;]))
print(&quot;数据路径：max=%.3f ns, min=%.3f ns；Tclk=%.3f ns；Tsu=%.3f, Th=%.3f, Tunc=%.3f&quot; % (data_max, data_min, TCLK, TSU, TH, TUNC))
print()
print(&quot;场景                         capture-launch skew   setup slack   hold slack   判定&quot;)
for label, cap in ((&quot;A 两叶同区、同一 BUFG&quot;, same), (&quot;B capture 跨区且经 BUFGCE&quot;, cross)):
    skew = cap[&quot;total&quot;] - launch[&quot;total&quot;]
    setup, hold = margins(skew)
    verdict = &quot;PASS&quot; if (setup &gt;= 0.100 and hold &gt;= 0.050) else &quot;FAIL(HOLD)&quot;
    print(&quot;%-28s %+7.3f ns            %+7.3f ns    %+7.3f ns    %s&quot; % (label, skew, setup, hold, verdict))
skew_b = cross[&quot;total&quot;] - launch[&quot;total&quot;]
print()
print(&quot;解释：B 让捕获时钟晚到 %.2f ns，setup 多出 %.2f ns 余量，hold 却从 %+.3f 掉到 %+.3f ns。&quot; % (
    skew_b, skew_b, margins(0)[1], margins(skew_b)[1]))
print(&quot;hold 与周期无关，降频不会恢复；要么把两叶放回同一时钟区，要么在发射端补最小延迟。&quot;)</code></pre><p> 在本机 Python 3.12 上运行（脚本使用标准库，无第三方依赖），实际输出如下： </p><pre><code>$ python clk_tree.py
参考 25.000 MHz；VCO 假设 600-1200 MHz；M 2-64，D 1-106，O 1-128
可行分频解（按 VCO 升序、去掉等价解后取前 3 组）：
  M   D   VCO(MHz)   O0(200MHz) O1(100MHz) O2(50MHz)
  24  1   600.000    3          6          12
  32  1   800.000    4          8          16
  40  1   1000.000   5          10         20

分支插入延迟（ns，示例假设）：
  launch S           buf=1.80 route=0.55 total=2.35
  capture C 同区       buf=1.80 route=0.55 total=2.35
  capture C 跨区+CE    buf=1.95 route=1.05 total=3.00
数据路径：max=3.600 ns, min=0.450 ns；Tclk=5.000 ns；Tsu=0.050, Th=0.100, Tunc=0.150

场景                         capture-launch skew   setup slack   hold slack   判定
A 两叶同区、同一 BUFG                +0.000 ns             +1.200 ns     +0.200 ns    PASS
B capture 跨区且经 BUFGCE         +0.650 ns             +1.850 ns     -0.450 ns    FAIL(HOLD)

解释：B 让捕获时钟晚到 0.65 ns，setup 多出 0.65 ns 余量，hold 却从 +0.200 掉到 -0.450 ns。
hold 与周期无关，降频不会恢复；要么把两叶放回同一时钟区，要么在发射端补最小延迟。</code></pre><p> 输出第一段给出的 24/1/600、32/1/800、40/1/1000 都是合法的 M/D 组合，但它们并不等价：600 MHz VCO 更省动态功耗，800 MHz 更常见于需要同时生成 200/100/50 的配置，1000 MHz 则要给 VCO 与输出 分频比留更多裕量。实际选型还要核对 PFD 频率范围、输入抖动、输出相位与占空比限制，以及 MMCM 是否离目标时钟区足够近。第二段把拓扑后果算成了可检查的数字：同一个 0.65 ns 偏斜，setup 余量 从 +1.200 涨到 +1.850，hold 从 +0.200 掉到 -0.450，结论与第一节的现场完全一致。 </p><div class="callout tip"><div class="callout-title">Demo 能验证什么、不能验证什么</div><p> 脚本验证的是“分频可行性”和“偏斜预算公式”，不能替代 Vivado/Quartus 的时钟树布线结果，也不能 证明 MMCM 锁定或抖动达标。把它放进方案评审：先算 VCO 与输出分频是否合法，再把报告里的实际 插入延迟填回去，看各分支的 hold 余量是否在阈值以上；若你的器件 VCO 范围不同，改常量重跑即可。 </p></div><h2 id="六、上板验证与失效案例-偏斜只能在报告和板上同时看" tabindex="-1">六、上板验证与失效案例：偏斜只能在报告和板上同时看 <a class="header-anchor" href="#六、上板验证与失效案例-偏斜只能在报告和板上同时看" aria-label="Permalink to &quot;六、上板验证与失效案例：偏斜只能在报告和板上同时看&quot;">​</a></h2><p> 把时钟树设计落到板上，验证要回答三个问题：时钟到底有没有以正确频率和相位到达每个叶；分支之间 的偏斜在实现后是否仍被预算覆盖；跨区与门控有没有引入额外延迟。Vivado 一侧可先看 <code>report_clock_utilization</code> 与 <code>report_clock_networks</code> 确认每个时钟的根、缓冲 类型与扇出，再看 <code>report_timing</code> 中 Clock Path Skew 与 Clock Pessimism Removal； Quartus Timing Analyzer 对应查看 Clock 报告与路径报告，并在 TimeQuest/STA 中核对生成的时钟与 分频关系。布局不满足预算时，用 pblock 或布局约束把同域寄存器拉回同一区域，或把区域时钟改成全局。 </p><p> 板级验证不能直接量片内时钟树偏斜，但可以量它造成的结果：用源同步接口或双沿采样点观察建立/保持 窗口，在低温与高温、不同电源电压下做长时间误码统计；用 ILA 抓同一时钟域两端的有效信号，确认 没有因为门控或跨区造成“捕获晚一拍”。观察者效应也要计入：ILA 的采样时钟若取自被门控的时钟， 停钟时 ILA 自身也会停止采集，此时“抓不到”并不等于逻辑停止，相关讨论见 <a href="/fpga/06-verification/ila-signaltap-debug.html">ILA 与 SignalTap</a>。 </p><p> 再看一个与时钟树直接相关的反例：某设计为省功耗，用 BUFGCE 给一个 125 MHz 处理域停钟，恢复时 只保证外部复位释放，却没有等待 MMCM/PLL 锁定与时钟稳定，结果下游状态机在时钟恢复后的前几拍 出现建立违例，表现为“刚唤醒时偶发错包”。根因是门控恢复顺序而非数据路径：使能信号重新拉高后， BUFGCE 输出要经过使能延迟才稳定，MMCM 输出相位也要重新建立；若状态机在时钟未稳定时就脱离复位， 时序检查之外的“时钟无效区”就会产生错误。对策是把“时钟稳定”做成复位链的一部分：先等锁定/稳定 计时器，再释放域复位；并把 BUFGCE 使能同步到源时钟域，避免毛刺。验证时在低温与掉电重启循环下 统计唤醒失败率，而不是只看常温一次。 </p><p> 另一个边界是“时钟域划分”。时钟树架构不只决定偏斜，也决定跨域路径的数量：把本来同源同相的 分频时钟错误地划成两个时钟域，会多出一批 CDC 路径与亚稳态风险；把真正异步的两个时钟硬塞进同一 组，又会让工具按同步关系计算它们之间的路径。跨域结构本身应遵循 <a href="/fpga/02-hdl/cdc.html">跨时钟域（CDC）设计与验证</a> 的同步器与约束规则；时钟树层面要保证 同源关系用 generated clock 或 MMCM 输出正确表达，异步关系用时钟组或精确例外分开，详细写法见 <a href="/fpga/05-timing-physical/timing-exceptions.html">时序例外</a>。 </p><h2 id="七、平台映射与决策表" tabindex="-1">七、平台映射与决策表 <a class="header-anchor" href="#七、平台映射与决策表" aria-label="Permalink to &quot;七、平台映射与决策表&quot;">​</a></h2><p> Xilinx 与 Altera 在时钟资源命名、约束语法与报告入口上都有差异。下面这张表按“设计时最常做的 决定”对照，帮助把同一套架构思路迁到另一家工具；具体原语名、可用数量与约束选项以所用器件手册和 工具版本为准。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 时钟树决策与两平台映射（具体器件可能不同；约束示例，非通用签核值）</caption><thead><tr><th>设计问题</th><th>Xilinx 做法</th><th>Altera 做法</th><th>验证证据</th></tr></thead><tbody><tr><td>时钟跨多个区域</td><td>MMCM 输出接 BUFG/BUFGCE，再进专用时钟布线</td><td>PLL 输出经 GCLK 全局网络</td><td><code>report_clock_networks</code> / Clock 报告看根与扇出</td></tr><tr><td>只在单区域使用的时钟</td><td>BUFH/BUFR 区域缓冲，限定寄存器在同一区域</td><td>RCLK 区域时钟，配合布局区域</td><td>检查布局约束是否把叶寄存器约束在区域内</td></tr><tr><td>需要整域低功耗停钟</td><td>BUFGCE/BUFGCE_DIV，使能同步；恢复前等锁定与稳定</td><td>Clock Control Block 的 enable，或门控 PLL 输出</td><td>看门狗/复位链验证停钟与恢复；测动态功耗与唤醒时延</td></tr><tr><td>产生多个同源频率</td><td>一片 MMCM 多路 CLKOUT；避免用逻辑分频当第二时钟源</td><td>PLL 多路输出 + 分频计数器（作为使能或 generated clock）</td><td><code>create_generated_clock</code> 与报告中的时钟关系</td></tr><tr><td>跨区寄存器之间的保持余量</td><td>同域拉回同一区域；必要时发射端补最小延迟</td><td>Logic Lock/区域约束把两叶放近；重新看 hold 报告</td><td>WHS/THS、Clock Path Skew、快角/低温报告</td></tr></tbody></table></div><p> 什么样的时钟树算“架构正确”？至少满足四条：每个时钟域有清晰、唯一的根与缓冲类型；同源关系与 异步关系在约束里分别表达；跨区与门控带来的偏斜被显式预算并留有快角保持余量；停钟、唤醒与锁定 顺序有复位链或状态机保证。至于要不要为省一点偏斜把全局时钟换成区域时钟，要看该域是否真的局限 在一个区域以及布局能否保持稳定；若布局会随综合结果漂移，区域时钟省下的插入延迟可能换来更大的 批次散差。 </p><h2 id="八、检查清单" tabindex="-1">八、检查清单 <a class="header-anchor" href="#八、检查清单" aria-label="Permalink to &quot;八、检查清单&quot;">​</a></h2><ol class="steps"><li><b>先画树再写码</b>：列出每个时钟的源、MMCM/PLL 参数、缓冲类型、覆盖区域与叶寄存器数量，确认没有隐藏的逻辑分频时钟。</li><li><b>核对时钟引脚与缓冲</b>：外部时钟是否走专用时钟引脚；MMCM 输出是否经 BUFG/BUFGCE；是否把 PRIMITIVE 时钟资源当普通信号用。</li><li><b>查 MMCM 合法域</b>：VCO、PFD、M/D/O 与相移是否落在器件手册范围；用脚本或 Clocking Wizard 复核，不靠手算估。</li><li><b>查时钟根与扇出</b>：用 <code>report_clock_utilization</code>、<code>report_clock_networks</code>（或 Quartus Clock 报告）确认每个时钟只被正确驱动一次。</li><li><b>把偏斜写进预算</b>：同域跨区前先算 <code>Tskew</code> 对 setup 与 hold 的双向影响；正偏斜不能只看 setup 变好。</li><li><b>hold 用快角/低温确认</b>：对跨区路径在快角报告里看 WHS/THS；降频无效，优先改布局或补发射端最小延迟。</li><li><b>门控与停钟有顺序</b>：使能同步、停钟后 ILA/采样时钟的可见性、恢复前锁定等待与复位释放都写进状态机。</li><li><b>上板用可观测结果验证</b>：低温/高温、掉电重启、长时间误码统计；用 ILA 看两端有效脉冲，不把“抓不到”误判成“没发生”。</li></ol><p> 相关阅读：时钟抖动、MMCM 参数与约束基础见 <a href="/fpga/01-foundation/clocking-pll-mmcm.html">时钟网络、PLL/MMCM 与抖动</a>； 分区与跨区布局见 <a href="/fpga/05-timing-physical/floorplan-congestion.html">Floorplan、布局与拥塞</a>； 偏斜造成违例后如何区分 RTL、约束与布局责任，见 <a href="/fpga/05-timing-physical/timing-closure.html">时序收敛：五层定位</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>7 Series FPGAs Clocking Resources User Guide</em> (UG472)</strong>：MMCM/PLL、BUFG/BUFGCE/BUFH/BUFR/BUFIO/BUFMR、时钟区域与 VCO/分频参数范围；具体速度等级与器件以手册为准。</li><li><strong>[A] AMD/Xilinx, <em>UltraScale Architecture Clocking Resources User Guide</em> (UG572)</strong>：UltraScale/UltraScale+ 的时钟资源与 BUFGCE/BUFGCE_DIV/GT 时钟架构。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Using Constraints</em> (UG903)</strong>：时钟定义、generated clock、时钟组与时钟路径报告字段。</li><li><strong>[A] Intel/Altera, <em>Quartus Prime Pro Edition User Guide: Clocking and PLLs</em></strong> 与 <em>Timing Analyzer</em> 手册：全局/区域时钟网络、PLL 与 Clock Control Block、时钟报告口径；不同版本与器件族存在差异。</li><li><strong>[C] J. Bhasker, Rakesh Chadha, <em>Static Timing Analysis for Nanometer Designs: A Practical Approach</em> (Springer, 2009)</strong>：时钟偏斜、插入延迟与 setup/hold 关系的教材推导。</li><li><strong>[C] Clifford E. Cummings, “Clock Domain Crossing (CDC) Design &amp; Verification Techniques Using SystemVerilog” (SNUG 2008)</strong>：跨时钟域结构与时钟关系划分的工程参考。</li><li><strong>[D] 工程经验与构造算例</strong>：第一、四、六节的偏斜数值、器件情节与返工故事为教学构造，用于说明“同一偏斜对 setup/hold 的反向作用”，不代表特定项目实测；实际值请以实现的时钟报告与板级测试为准。</li></ul><p> 截至 2026-12，文中 VCO 范围、分频上下限、原语名称与约束行为以 AMD 与 Intel 官方文档及所用器件版本为准； 不同速度等级、器件族与工具版本的时钟资源和默认处理可能变化。Clock 树预算脚本只用于方案评审与复核， 不替代实现后的时序签核与上板验证。 </p>`,42)])])}const C=o(s,[["render",l]]);export{h as __pageData,C as default};
