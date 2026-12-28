import{_ as t,o as d,c as o,a6 as c}from"./chunks/framework.CQJJZeXE.js";const D=JSON.parse('{"title":"电压仿真与 FCC / RM / RSOC：Terminate Voltage、Load Select 与平滑","description":"从当前 DOD 以 4% Qinc 步进仿真到截止电压：Load Select 0–7、恒流/恒功率、Reserve Cap、CELL_TERM、FCC=Qstart+PassedCharge+RM、平滑与 EDV 收敛；附可运行 4S 仿真脚本。","frontmatter":{"title":"电压仿真与 FCC / RM / RSOC：Terminate Voltage、Load Select 与平滑","description":"从当前 DOD 以 4% Qinc 步进仿真到截止电压：Load Select 0–7、恒流/恒功率、Reserve Cap、CELL_TERM、FCC=Qstart+PassedCharge+RM、平滑与 EDV 收敛；附可运行 4S 仿真脚本。","outline":[2,3]},"headers":[],"relativePath":"gauge/11-it-implementation/09-voltage-simulation.md","filePath":"gauge/11-it-implementation/09-voltage-simulation.md","lastUpdated":1798321525000}'),a={name:"gauge/11-it-implementation/09-voltage-simulation.md"};function r(n,e,s,i,l,m){return d(),o("div",null,[...e[0]||(e[0]=[c(`<header class="doc-head"><div class="eyebrow">电量计 · 11 TI Impedance Track 算法实现</div><h1>电压仿真与 FCC / RM / RSOC：Terminate Voltage、Load Select 与平滑</h1><p class="doc-lead"> Qmax 学得再准，用户看到的仍是 <code>FCC</code>、<code>RM</code> 与 <code>RSOC</code>；而这三个数不是从 Qmax 直接除出来的，它们来自同一件事：从当前 DOD 出发，按选定负载沿 OCV、Ra 与温度模型一步步放电，直到预测端电压撞上截止阈值。本文把这条仿真链拆成可实现的规格——<code>Qinc=4.0%</code>、最多 30 步、<code>TermVoltage=9000 mV</code>、<code>CELL_TERM</code>、<code>TermVHoldTime=15 s</code>、<code>TermVoltageDelta</code>、<code>SimNearTermDelta</code>、<code>Load Select 0–7</code>、<code>LoadMode 0/1</code>、<code>FastScaleLoadSelect=3</code> 与 <code>ReserveCap=0</code>，并给出可运行 4S 数值脚本，与第 13 篇的输出逐项对照。这里的每个结果都是参考模型在 R5 默认表上的计算，不是 TI 固件源码或实车精度承诺。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> IT-IMPL-SIM</span><span class="chip">维度：11 · TI IT 算法实现</span><span class="chip tone-brand">对象：BQ40Z50-R5 v5.05 · ChemID 0x1210</span><span class="chip">来源等级：A/B/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="c-ico" aria-hidden="true">◆</div><div class="c-body"><span class="c-title">先给结论：仿真给出 DOD_fin，FCC/RM 再按“三段电荷”拼回来</span><p>第一步不是算 SOC，而是从 <code>DOD_start</code> 以 <code>Qinc=4.0%</code> 步进，用当前温度、Ra 与负载求每步 <code>V=OCV+I·R</code>（TI 电流：充电正、放电负）；首次越限的 DOD 就是 <code>DOD_fin</code>。第二步才是记账：<code>RM=(DOD_fin−DOD_start)×Qmax−ReserveCap</code>，<code>FCC=Qstart+Q_passed+RM</code>，而 <code>Qstart</code> 是从满充点 <code>DOD_charge</code> 走到 <code>DOD0</code> 的电荷。R5 的 <code>TermVoltage=9000 mV</code> 在 4S 下只有 <strong>2.25 V/串</strong>，且 <code>CELL_TERM=0</code> 让 <code>TermMinCellV=2800 mV</code> 不参与判定——这是模板，不是可量产截止条件；<code>FCC</code> 会随负载、温度和 ReserveCap 变化，绝不能写成“Qmax 的别名”。</p></div></div><h2 id="一、仿真输出的是三个数-dod-fin、rm-fcc-与-rsoc-asoc" tabindex="-1">一、仿真输出的是三个数：DOD_fin、RM/FCC 与 RSOC/ASOC <a class="header-anchor" href="#一、仿真输出的是三个数-dod-fin、rm-fcc-与-rsoc-asoc" aria-label="Permalink to &quot;一、仿真输出的是三个数：DOD_fin、RM/FCC 与 RSOC/ASOC&quot;">​</a></h2><p> Impedance Track 用两种观测确定状态：静置时看 OCV，带载时看电流积分；但“现在还能放多少”不能等真放到截止才回答，只能在每个更新时刻，用当前模型推演未来。这个推演就是电压仿真。它从当前化学位置 <code>DOD_start</code> 出发，沿着由 OCV、Ra、温度与负载共同决定的端电压曲线前进，找到撞上截止阈值的化学位置 <code>DOD_fin</code>，再把“还剩多深的 DOD 可走”换算成 mAh。表 1 把这组量的定义、方向和 R5 里的落点列清；后面的公式与代码都以此为准。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 电压仿真中的量、公式与 R5 载体（来源：SLUUCN4B §6.5；SLUA450A §2.6；R5 BCFGX）</caption><thead><tr><th>量</th><th>定义 / 公式</th><th>说明与 R5 落点</th></tr></thead><tbody><tr><td><code>DOD_start</code></td><td><code>DOD0 + Q_passed / Qmax</code></td><td>当前化学 DOD；<code>DOD0</code> 来自最近有效 OCV，<code>Q_passed</code> 为净放电电荷。本页为与第 13 篇对照取 10%。</td></tr><tr><td><code>DOD_charge</code></td><td>满充终止时的化学 DOD</td><td>充电器通常不把电芯充到化学 100%，所以 <code>DOD_charge</code> 略高于 0；第 02 篇演示取 2%。本页对照 13 篇时取 0。</td></tr><tr><td><code>DOD_fin</code></td><td>首次使 <code>V(DOD_k,T,I) &lt; 截止阈值</code> 的 DOD</td><td>参考实现在最后两点间线性插值；R5 字段给步长与迭代上限，未规定插值。见第四节。</td></tr><tr><td><code>Qstart</code></td><td>恒流：<code>Qmax×(DOD0−DOD_charge)</code>；恒功率：从 <code>DOD_charge</code> 仿真的电荷</td><td>“从满态走到当前锚点”的那一段；SLUA450A §2.6 的分解。参考实现以 <code>DOD_charge</code> 配 <code>Qmax</code> 近似。</td></tr><tr><td><code>RM</code></td><td><code>max(0, (DOD_fin−DOD_start)×Qmax − ReserveCap)</code></td><td>当前到截止的预测剩余；放电中还可按每秒积分继续扣减（SLUA450A §2.7）。</td></tr><tr><td><code>FCC</code></td><td><code>Qstart + Q_passed + RM</code>；等价 <code>(DOD_fin−DOD_charge)×Qmax − ReserveCap</code></td><td>当前工况下从满态到截止的可用量；<code>R5 TRM §6.5</code> 的隐含式与 <code>SLUA450A §2.6</code> 的分解一致。不是 Qmax。</td></tr><tr><td><code>RSOC</code> / <code>ASOC</code></td><td><code>RM/FCC×100</code> / <code>RM/Qmax×100</code></td><td>相对/绝对 SOC；分母不同。FCC&lt;Qmax 时 RSOC 会高于 ASOC，例如 −4 A 算例为 89.8% 对 88.3%。</td></tr><tr><td><code>ReserveCap</code></td><td><code>Reserve Cap-mAh</code>（LoadMode=0）/ <code>Reserve Cap-cWh</code>（LoadMode=1）</td><td>默认均 0；表示 RM 报 0 之后到 <code>TermVoltage</code> 仍保留的余量。参考实现从 RM 与 FCC 中同时扣除，见第五节。</td></tr></tbody></table></div><p> 为什么 <code>FCC=Qstart+Q_passed+RM</code> 不等于“从当前 DOD 到截止的 RM”？因为 FCC 回答的是“如果从满态开始放到截止，一共能放多少”，它必须把“满态→当前锚点”和“当前锚点→现在”两段补回来。把 <code>Qstart</code> 与 <code>Q_passed</code> 加上后，当前点恰好被连续地拼成一条完整放电：<code>Qstart</code> 对应 <code>DOD_charge→DOD0</code>，<code>Q_passed</code> 对应 <code>DOD0→DOD_start</code>，<code>RM</code> 对应 <code>DOD_start→DOD_fin</code>。若误把 <code>RM</code> 当 <code>FCC</code>，<code>RSOC</code> 会恒等于 100%；若误把 <code>FCC</code> 写回 <code>Qmax</code>，负载与温度造成的可用容量下降就会被当成电池老化。这两种混写是第 02 篇与第 16 篇反复强调的根因。 </p><p> TRM §6.5 列出了什么时刻重算这一组输出：上电复位、Qmax 更新、Ra 更新、充放电起点、放电退出、RELAX 中每 5 小时、温度变化超过 5 ℃、有效充电终止。R5 对应字段分别是 <code>RelaxRemCapUpdateTime=18000 s</code>、<code>TempDelta=50×0.1 K=5.0 K</code> 与充电终止事件；这些触发点决定了仿真不是每秒重跑，而是“状态变化时重算、放电中按每秒积分扣减”。因此同一颗电芯在低频重算之间，RM 的轨迹是“阶梯式重算 + 线性扣减”，FCC 则在两次重算之间保持；这也解释了现场日志里 FCC 偶尔跳、RSOC 却连续变化的现象。到了放电终止，TRM §6.5 还规定 FCC 用“初始电荷 + 已放 DOD 电荷”重算、RM 清 0——这是终止事件对输出层的一次强制对齐。 </p><h2 id="二、r5-仿真参数-4-×-30、截止阈值与-15-s-保持" tabindex="-1">二、R5 仿真参数：4% × 30、截止阈值与 15 s 保持 <a class="header-anchor" href="#二、r5-仿真参数-4-×-30、截止阈值与-15-s-保持" aria-label="Permalink to &quot;二、R5 仿真参数：4% × 30、截止阈值与 15 s 保持&quot;">​</a></h2><p> 表 2 是 R5 快照里直接决定仿真的参数。它们分三类：<strong>步进与预算</strong>（<code>QincPercent=40</code>、<code>MaximumIterations=30</code>）、<strong>终止条件</strong>（<code>TerminateVoltage=9000 mV</code>、<code>TermVoltageMinCell=2800 mV</code>、<code>CELL_TERM=0</code>、<code>TermVHoldTime=15 s</code>）、<strong>末端与收敛</strong>（<code>TermVoltageDelta=300 mV</code>、<code>SimNearTermDelta=250 mV</code>、<code>FastScaleStartSOC=10%</code>、<code>FastScaleLoadSelect=3</code>、<code>Qinc</code> 与 <code>ReserveCap</code>）。每一行都同时给出“值”和“在算法哪一步用”，避免把 15 s、300 mV 与 250 mV 混成同一个时间或电压常量。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 与电压仿真直接相关的 R5 默认值（来源：zt_flash_priv IT/Simulation、zt_flash、zt_flash_priv IT/FastRaScale、TRM §6.2、§6.5、§6.6、§17.14.10）</caption><thead><tr><th>字段 / 默认值</th><th>算法位置</th><th>读法与边界</th></tr></thead><tbody><tr><td><code>QincPercent=40</code>（0.1% 单位）</td><td>每步 DOD 增量</td><td><code>40×0.1%=4.0%</code> DOD；<code>Qmax=4400</code> 时一步约 176 mAh。不是电流积分步长。</td></tr><tr><td><code>MaximumIterations=30</code></td><td>仿真最多步数</td><td>4.0%×30=120% DOD 覆盖；<code>TRM §17.14.10.16</code> 说 30 为最优，4S 不建议设 50；若 30 步仍未越限，参考实现标 <code>sim_fail</code>。</td></tr><tr><td><code>TerminateVoltage=9000 mV</code></td><td>整包截止</td><td>R5 模板值；4S 下 2.25 V/串，远低于 <code>TermMinCellV=2800</code>。必须按项目串数与电芯规格重设。</td></tr><tr><td><code>TermVHoldTime=15 s</code></td><td>运行时强制 RM=0</td><td>整包电压达到 <code>TermVoltage</code> 持续 15 s 后强制 <code>RemainingCapacity()=0</code>；<code>CELL_TERM=1</code> 时也可由最低串触发。它不是步进时间，也不改变 <code>DOD_fin</code>。</td></tr><tr><td><code>TermVoltageMinCell=2800 mV</code></td><td>单串截止（仅 CELL_TERM=1）</td><td>当前 <code>Gauging</code> bit9 <code>CELL_TERM=0</code>（<code>0xD0FE</code>），所以 2800 不参与判定；改为 1 后才比较最低串电压。</td></tr><tr><td><code>TermVoltageDelta=300 mV</code></td><td><code>RSOC_CONV</code> 启动判据之一</td><td>TRM 17.14.10.15 推荐 <strong>3300 mV − TermVoltage/串数</strong>；默认 300 mV 是假设 3.0 V/串（3300−3000）。按模板 9000/4=2250，推荐约 1050 mV。PDF 的减号易被读成乘号，详见下方勘误框。</td></tr><tr><td><code>SimNearTermDelta=250 mV</code></td><td>定义 near-EDV 区域</td><td>TRM：<code>TermVoltage+此值</code> 宜保持在 3.2–3.5 V/串的拐点附近。模板 9000+250=9250 mV=2312.5 mV/串，明显低于拐点。</td></tr><tr><td><code>LoadSelect=7</code> / <code>LoadMode=0</code></td><td>默认负载选择</td><td>恒流 + Max Avg I Last Run；快照该值为 −2000 mA。不是 4 A，也不是 Design/5=880 mA。</td></tr><tr><td><code>FastScaleLoadSelect=3</code></td><td>末端快缩放区的负载</td><td>恒流下取 <code>AverageCurrent()</code>，恒功率下取 <code>AverageCurrent()×average Voltage()</code>；与 <code>RSOC_CONV=1</code> 配套。</td></tr><tr><td><code>FastScaleStartSOC=10%</code></td><td><code>RSOC_CONV</code> 的 SOC 触发</td><td>RSOC 低于 10% 进入快速缩放区；<code>TermVoltageDelta</code> 提供另一个电压触发，TRM 说“任一满足”。</td></tr><tr><td><code>ReserveCap=0</code>（mAh / cWh）</td><td>RM/FCC 扣减</td><td>默认 0；LoadMode=0 用 mAh 档，LoadMode=1 用 cWh 档。参考实现同时从 RM 与 FCC 扣；精确的“报 0 点”处理需固件确认。</td></tr><tr><td><code>SmoothRelaxTime=1000 s</code></td><td>RELAX 平滑时长</td><td>作用于输出层 RSOC，不改变 DOD_fin；<code>RELAX_SMOOTH_OK=1</code> 时使用。详见第 11 篇。</td></tr><tr><td><code>EDVCnvPct=60%</code> / <code>EDVCnvV=3500 mV</code></td><td><code>EDV_CONV</code> 相关私有字段</td><td>默认 <code>GaugingExt</code> bit9 <code>EDV_CONV=0</code>，不生效；TRM 未公开两者如何合成。不要当成已启用的收敛门限。</td></tr><tr><td><code>SMOOTH=1</code>、<code>RSOC_CONV=1</code>、<code>EDV_CONV=0</code>、<code>DSG_0_SMOOTH_OK=0</code></td><td>输出层开关</td><td><code>Gauging=0xD0FE</code> 与 <code>GaugingExt=0x005A</code> 的位域实读；<code>CHG_100_SMOOTH_OK=1</code>、<code>RELAX_SMOOTH_OK=1</code>、<code>RELAX_JUMP_OK=0</code>。</td></tr></tbody></table></div><p> 这里有两个容易读错的“阈值”。第一，<code>TermVHoldTime=15 s</code> 是<strong>运行时保护</strong>，不是仿真轮数：它的语义是“实测端电压已到 <code>TermVoltage</code> 并持续 15 s 就强制把 RM 清零”；而仿真预测的 <code>DOD_fin</code> 是模型对未来的外推，两者可能在数值上不一致（模型误差、瞬态负载、温度变化）。第二，<code>TermVoltageDelta=300 mV</code> 是 <strong>RSOC_CONV 启动压差</strong>，不是 near-EDV 宽度；后者是 <code>SimNearTermDelta=250 mV</code>。两字段都在 <code>IT/Simulation</code> 里、都以 mV 计，却是完全不同的判据。 </p><div class="callout warn"><div class="c-ico" aria-hidden="true">⚠</div><div class="c-body"><span class="c-title">一个公式勘误：Term Voltage Delta 是 “3.3 − Term Voltage/N”，不是乘号</span><p>R5 TRM §17.14.10.15 的推荐式是 <code>3.3 − Term Voltage/Number Cells</code>（单位 V）：每串截止 3.0 V 时，3300−3000=300 mV，恰好解释默认值 300 mV；若按 9000/4=2250 mV/串，推荐值应为 <strong>1050 mV</strong>。用“3.3×Term Voltage/N”会得到 7425 mV，与“默认 300 mV 对应 3 V/串”自相矛盾。本库 02 篇在概述里沿用了乘号的转写，本页以 TRM 原文和默认值反推为准；量产改 <code>TermVoltage</code> 时请同步核算该 delta。若单串截止高于 3.3 V（如 3500 mV），公式会给出负值，此时应改由 <code>FastScaleStartSOC=10%</code> 的 SOC 条件触发，而不是设负的 delta。</p></div></div><p> 把截止条件写进实现时，还要决定“低于阈值”的等号边界与电压来源。R5 的 <code>TermVoltage</code> 是整包电压，<code>TermMinCellV</code> 只在 <code>CELL_TERM=1</code> 时按最低串判定；<code>GaugingExt=0x005A</code> 的 TS 位决定 IT 温度取最低温，因此低串、低温会把仿真更早推过阈值。参考实现以 <code>Vcell &lt;= 阈值</code> 为终止；<code>&lt;</code> 与 <code>&lt;=</code> 的差别不会超过一个 4% 步长，但必须在代码中固定并写进测试。 </p><p> 仿真循环可压缩成下面这段规格。注意 <code>DOD_k</code> 是从 <code>DOD_start</code> 起算的增量序列，不是全局 4% 网格；因此 <code>DOD_start</code> 不同，停点与 <code>FCC</code> 都会受步长对齐影响，这正是仿真必须随事件重跑的原因。 </p><pre><code>DOD_start = DOD0 + Q_passed / Qmax                 # RM/FCC 仿真的起点
DOD_k     = DOD_start + k * Qinc                   # k=1..MaxSimulationIterations, Qinc=4.0%
V(DOD_k)  = N * (OCV(DOD_k,T) + I * R(DOD_k,T))    # TI 符号：I&lt;0 放电；R 含 interconnect
stop      = 首次 V(DOD_k) &lt; TermVoltage             # CELL_TERM=1 时改比 min(Vcell) &lt; TermMinCellV
DOD_fin   = 最后两点之间对 V=TermVoltage 线性插值的 DOD（参考实现约定，非 TRM 明文）
RM        = max(0, (DOD_fin - DOD_start) * Qmax - ReserveCap)
FCC       = (DOD_fin - DOD_charge) * Qmax - ReserveCap = Qstart + Q_passed + RM
RSOC      = RM / FCC * 100;   ASOC = RM / Qmax * 100

# 恒功率 LoadMode=1：I = -P / Vpack，Vpack 与 I 联立，取二次方程较大根
Vpack^2 - N*OCV*Vpack + N*R*P*1000 = 0</code></pre><h2 id="三、负载预测-load-select-0–7、恒流-恒功率与-fastscaleloadselect-3" tabindex="-1">三、负载预测：Load Select 0–7、恒流/恒功率与 FastScaleLoadSelect=3 <a class="header-anchor" href="#三、负载预测-load-select-0–7、恒流-恒功率与-fastscaleloadselect-3" aria-label="Permalink to &quot;三、负载预测：Load Select 0–7、恒流/恒功率与 FastScaleLoadSelect=3&quot;">​</a></h2><p> 仿真里唯一无法从电芯模型推出的量是“未来会用多大负载”。R5 用 <code>Load Select</code> 在 8 种口径间选择，用 <code>Load Mode</code> 决定把它解释成电流还是功率；两者组合后，同一组 <code>DOD_start/T/Qmax</code> 会给出不同的 <code>DOD_fin</code> 与 <code>FCC</code>。表 3 是 TRM §6.2 的完整 0–7 映射，并列出 R5 快照里能解析到的负载来源；表 4 则把默认快照代入，看看“默认到底选了谁”。 </p><div class="table-wrap"><table class="data"><caption>表 3 · Load Select 0–7 的恒流 / 恒功率含义及快照来源（来源：SLUUCN4B §6.2 Load Select 表；zt_flash.StateFlash.lastrun；zt_flash.IT Config）</caption><thead><tr><th>选择</th><th>LoadMode=0 恒流</th><th>LoadMode=1 恒功率</th><th>快照中的取值 / 风险</th></tr></thead><tbody><tr><td><strong>0</strong></td><td>Avg I Last Run</td><td>Avg P Last Run</td><td>−2000 mA / −3022 cW（−30.22 W）；上一次放电平均。</td></tr><tr><td><strong>1</strong></td><td>Present average discharge current</td><td>Present average discharge power</td><td>运行时平均；TURBO 3.0 推荐 <code>Load Select=1</code>（TRM 17.14.10.20）。</td></tr><tr><td><strong>2</strong></td><td><code>Current()</code></td><td><code>Current()×Voltage()</code></td><td>瞬时值；脉冲负载下会让仿真随瞬时尖峰抖动，不宜作为默认。</td></tr><tr><td><strong>3</strong></td><td><code>AverageCurrent()</code></td><td><code>AverageCurrent()×average Voltage()</code></td><td>平均电流；本快照也被用作 <code>FastScaleLoadSelect=3</code>。</td></tr><tr><td><strong>4</strong></td><td>Design Capacity / 5</td><td>Design Capacity cWh / 5</td><td>4400/5=<strong>880 mA</strong>；6336/5=<strong>1267.2 cW=12.672 W</strong>。是 5 小时率（约 0.2C），不是 5C，也不是 DesignCapacity 本身。</td></tr><tr><td><strong>5</strong></td><td><code>AtRate()</code> (mA)</td><td><code>AtRate()</code> (cW)</td><td>主机/产线设定的 AtRate；快照没有该值，默认 0 时会让仿真无负载，必须显式配置。</td></tr><tr><td><strong>6</strong></td><td>User Rate-mA</td><td>User Rate-mW（BCFGX 字段为 <code>User Rate-cW</code>）</td><td>快照 <code>User Rate-mA=0</code>、<code>User Rate-cW=0</code>；默认即 0，误选会得到“无负载”仿真。</td></tr><tr><td><strong>7</strong></td><td>Max Avg I Last Run（默认）</td><td>Max Avg P Last Run</td><td>−2000 mA / −3022 cW；R5 默认 <code>LoadSelect=7</code>。TRM 说高度可变负载优先选 7，最保守。</td></tr></tbody></table></div><div class="table-wrap"><table class="data"><caption>表 4 · 把 R5 默认快照代入 Load Select：默认到底选了什么（来源：zt_flash.StateFlash.lastrun / max_average / DesignCapacity 默认值）</caption><thead><tr><th>选择</th><th>恒流模式下解析为</th><th>恒功率模式下解析为</th><th>结论</th></tr></thead><tbody><tr><td>0 / 7</td><td>−2000 mA</td><td>−30.22 W</td><td>默认 7 与 0 在此快照同值，因为 lastrun 与 max_average 都为 −2000 mA / −3022 cW。</td></tr><tr><td>4</td><td>880 mA</td><td>12.672 W</td><td>“Design Capacity/5” 是 0.2C 档，不是 4 A 或 2 A；容易把 5 小时率误读成 5C。</td></tr><tr><td>5</td><td>AtRate（未配置）</td><td>AtRate（未配置）</td><td>BCFGX 不存 AtRate；若固件未写入，可能为 0。必须检查读回。</td></tr><tr><td>6</td><td>0 mA（User Rate-mA=0）</td><td>0 cW</td><td>不能当“自动取设计值”；默认 0 会用零负载仿真，导致 <code>DOD_fin=100%</code> 的假象。</td></tr><tr><td>2 / 3</td><td>瞬时 / 平均 Current()</td><td>瞬时 / 平均功率</td><td>适合在线动态负载，但必须与平均窗口一起定义；不要混用 <code>Current()</code> 与 <code>AverageCurrent()</code>。</td></tr></tbody></table></div><p> 把表 3、表 4 连起来看，最重要的结论是：<strong>第 13 篇里的 “−4.0 A” 是直接指定负载用于对照，不是默认 <code>LoadSelect=7</code> 会选出的值</strong>。默认快照的 lastrun/max_average 都是 −2000 mA，所以一台只配了模板的 4S 包，仿真会按 2 A 推演；要让它按 4 A 推演，必须让最近一次放电的平均/最大平均电流记录变成 −4000 mA，或把 LoadSelect 改到 2/3 并在平均窗内提供 4 A。现场“FCC 看起来高”时，先查 <code>Load Select</code> 与 <code>Avg I Last Run / Max Avg I Last Run</code>，往往比先改 Qmax 更接近根因。 </p><p><strong>恒功率不是把电流换成 P/V 就完事。</strong>恒流下 <code>Vcell=OCV+I·R</code> 一次算出；恒功率下负载电流随端电压反向变化，必须联立 <code>Vpack=N(OCV+I·R)</code> 与 <code>I=−P/Vpack</code>。消去电流后得到关于 <code>Vpack</code> 的二次方程：<code>Vpack²−N·OCV·Vpack+N·R·P·1000=0</code>（P 用 W、V 用 mV、R 用 mΩ）。判别式小于 0 意味着该功率在该 DOD 下无法维持，参考实现按“已越过截止”处理；正常取较大根，因为较小根对应低压大电流的不稳定工作点。用默认 <code>Avg P Last Run=−3022 cW=−30.22 W</code> 代入，<code>DOD_start=10%</code> 时 25 ℃ 下 <code>DOD_fin≈98.66%</code>、<code>FCC≈4341 mAh</code>；而 20 W 与 40 W 分别是 98.95%/98.19%。恒功率下把电流钉在初值是常见错误：随着电压下降，真实电流会上升，截止会提前，<code>FCC</code> 偏大。 </p><p><code>FastScaleLoadSelect=3</code> 只在末端快速缩放区生效。TRM 说 <code>[RSOC_CONV]</code> 在 RSOC 约 10% 或电压接近 <code>TermVoltage+TermVoltageDelta</code> 时启动（“either condition”）；进入该区后，仿真的负载口径从 <code>LoadSelect</code> 切换到 <code>FastScaleLoadSelect</code>。R5 默认 <code>RSOC_CONV=1</code>、<code>FastScaleStartSOC=10</code>、<code>FastScaleLoadSelect=3</code>，所以接近末端时用平均电流（或平均功率）替代“最大平均历史”，避免因瞬时大负载把末端 FCC 压得过低。参考脚本只用 RSOC&lt;10% 触发、没有实现电压触发和内部 FastRaScale 的 200/5000/80（0.25 s）缩放参数——后两者的数学形式未公开，只把它们作为可替换接口；这一点在第 08、12 篇展开。 </p><h2 id="四、步进与终止-首次越限、30-次上限与-sim-fail" tabindex="-1">四、步进与终止：首次越限、30 次上限与 sim_fail <a class="header-anchor" href="#四、步进与终止-首次越限、30-次上限与-sim-fail" aria-label="Permalink to &quot;四、步进与终止：首次越限、30 次上限与 sim_fail&quot;">​</a></h2><p> SLUA450A §2.6 的原文是：从 <code>DOD_start</code> 起以 4% 增量求 <code>V(DOD_k,T)=OCV+I·R</code>，直到 <code>V</code> 小于 <code>Terminate Voltage</code>，此时的 DOD 即终点，<code>RM=(DOD_fin−DOD_start)×Qmax</code>。R5 把迭代上限字段化为 <code>MaximumIterations=30</code>。这里有三处必须写进规格的细节。 </p><ol class="steps"><li><strong>步进从当前 DOD 开始，且不预先跨过 100%。</strong><code>DOD_k=DOD_start+k×Qinc</code>；参考实现允许 <code>DOD_k</code> 超过 100% 时用 100% 处的 OCV/Ra 计算电压，再在最后两点之间插值求越限点，这样 −2 A 算例得到 100.00%、−4 A 得到 98.32%，与第 13 篇一致。若严格按“首次低于阈值就停止”且把 DOD 钳在 100%，−4 A 会停在 100%（<code>FCC=4400</code>），与插值版相差约 1.7 pp；R5 与 SLUA450A 都没有公开“是否插值”，所以两种都只能标注为参考约定。</li><li><strong>越限后要区分“真到截止”与“走到上限仍未越限”。</strong>本脚本返回 <code>crossed</code>。−1 A 时 25 ℃、9000 mV 模板下，100% DOD 的端电压仍有 <code>2938−1×658=2280 mV &gt; 2250 mV</code>，30 步（4%×30=120%，到 100% 后被钳制）始终不越限：<code>DOD_fin=100%</code>、<code>RM=3960</code> 只是“上限封顶”的结果，不代表化学上真的能放到 100%。这种场景必须标 <code>sim_fail</code> 并在诊断里显示，而不是当成正常输出。</li><li><strong>30 次不是可随意增大的目标。</strong>TRM §17.14.10.16 说默认 30 是最优值，若看门狗被触发可降低；4S 应用不建议设到 50。原因很直白：4%×30 已给 120% 的覆盖，再加步数只是在不可能越限的工况上做更多插值/exp 运算。参考脚本用 <code>max_iter=20</code> 复现了预算不足：−4 A 时 20 步内没有越限，返回 <code>DOD_fin=90.00%</code>、<code>RM=3520</code>、<code>crossed=False</code>，必须当失败而不是当作“少放了一点”。</li></ol><p><code>Qinc</code> 的量化误差也值得估：一步 4% DOD 对应 <code>0.04×4400=176 mAh</code>；即使线性插值，末点仍受 OCV/Ra 在 4% 区间内非线性的影响。终点附近 <code>Ra</code> 从 97.5% 的 123 mΩ 跳到 100% 的 658 mΩ，用 4% 步长跨过这个拐点时，插值对真实曲线的敏感度高于中段。这也是 R5 把末端网格加密到 3.3%、把 <code>RaParamFilterNearEDV</code> 设为 59 220（约 2.34 s）、把 <code>RSOC_CONV</code> 默认打开的原因。 </p><div class="callout note"><div class="c-ico" aria-hidden="true">ℹ</div><div class="c-body"><span class="c-title">SimNearTermDelta 与 MaxIRCorrect 在本页脚本中的位置</span><p>R5 的 <code>SimNearTermDelta=250 mV</code> 定义“距 <code>TermVoltage</code> 的 near-EDV 区域”，<code>MaxIRCorrect=400 mV</code> 限制 IR 修正量；它们与末端滤波器、<code>RSOC_CONV</code> 的联动在 TRM §6.6 只给原则，没有逐行算法。本页脚本为了把 <code>DOD_fin→RM/FCC</code> 的算术单独讲清，<strong>没有实现</strong> near-EDV 分支、IR 修正上限、<code>Reff1sec=0</code>、<code>ResRelaxTime=200 s</code> 与温度预测；这些字段应作为实现钩子保留，而不是假装已被脚本覆盖。量产前要用目标固件读回确认 near-EDV 对 <code>FCC</code> 的具体修正。</p></div></div><h2 id="五、4s-数值仿真-不同负载、恒功率、reservecap-与-cell-term" tabindex="-1">五、4S 数值仿真：不同负载、恒功率、ReserveCap 与 CELL_TERM <a class="header-anchor" href="#五、4s-数值仿真-不同负载、恒功率、reservecap-与-cell-term" aria-label="Permalink to &quot;五、4S 数值仿真：不同负载、恒功率、ReserveCap 与 CELL_TERM&quot;">​</a></h2><p> 下面的脚本只依赖标准库，内嵌 R5 的 OCVa/OCVb、Ra、R_b_hi/lo 默认表与 <code>Qinc=4.0%</code>、<code>TermVoltage=9000 mV</code>、<code>Qmax=4400 mAh</code>。它沿用第 13 篇的参考约定（DOD 坐标不提前截断、越限后线性插值、<code>DOD_charge=0</code>），所以 <code>−2 A</code> 与 <code>−4 A</code> 两行可以直接与 13 篇的输出对照。脚本额外实现了恒功率二次方程、温度扫描、<code>ReserveCap</code>、<code>CELL_TERM</code>、<code>max_iter</code> 失败路径与 <code>FastScaleLoadSelect</code> 切换。OCVb 采用 02–04 篇与 BCFGX 同源的数组；13 篇脚本内嵌的 OCVb 是另一组值，在 25 ℃ 不影响输出，但做 0/45 ℃ 扫描时应以本页与 03 篇为准。 </p><pre><code># IT-IMPL-SIM: 4S voltage simulation, FCC/RM/RSOC, Load Select and termination.
# Tables: BQ40Z50-R5 ChemID 0x1210 defaults (zt_chem_flash / zt_ra_flash).
# ASSUMPTION: 40 OCV points evenly spaced over DOD 0..100%; DODcharge = 0 here so
# that the -2 A / -4 A rows can be compared with article 13. TI current sign:
# charge +, discharge -, Vcell = OCV + I*R.
from math import exp, sqrt


OCVA = [
    4286,4244,4205,4175,4147,4121,4096,4070,4047,4025,
    4002,3980,3959,3940,3920,3900,3883,3865,3850,3836,
    3824,3814,3805,3796,3790,3785,3780,3778,3772,3765,
    3759,3747,3734,3718,3694,3683,3665,3610,3450,2938]
OCVB = [
    337,394,393,484,475,429,377,522,498,401,
    711,949,1236,1346,1668,1831,1540,1237,589,491,
    306,314,309,427,364,267,310,-74,-686,-1113,
    -1537,-1391,-1291,-1287,-514,-455,288,-552,-1599,1437]
RA = [67,71,83,110,96,77,96,86,84,82,81,92,103,123,658]
RB_HI = [-129,-117,-133,-155,-119,-123,-148,-145,
         -123,-117,-106,-128,-157,-125,-179]
RB_LO = [-351,-333,-315,-224,-242,-306,-273,-313,
         -323,-337,-349,-368,-401,-427,-292]
RD = [0,11.1,22.2,33.3,44.4,55.5,66.6,77.7,81.0,84.3,87.6,90.9,94.2,97.5,100.0]

CELLS = 4
QMAX = 4400.0
QINC = 0.04                  # QincPercent=40 x 0.1% = 4.0%
MAX_ITER = 30
TERM_V = 9000.0              # template: 2.25 V/cell for 4S
TERM_MIN_CELL = 2800.0
RESERVE_MAH = 0.0            # Reserve Cap-mAh default
DOD_CHARGE = 0.0             # ASSUMPTION for parity with article 13


def interp(x, xs, ys):
    if x &lt;= xs[0]:
        return ys[0]
    if x &gt;= xs[-1]:
        return ys[-1]
    for i in range(1, len(xs)):
        if x &lt;= xs[i]:
            f = (x - xs[i - 1]) / (xs[i] - xs[i - 1])
            return ys[i - 1] + f * (ys[i] - ys[i - 1])
    return ys[-1]


def ocv(dod, temp_c):
    &quot;&quot;&quot;OCV(DOD,T) = OCVa + OCVb*10/32768*(T-25), linear interpolation.&quot;&quot;&quot;
    dod = min(1.0, max(0.0, dod))
    xd = [i / 39 for i in range(40)]
    a = interp(dod, xd, OCVA)
    b = interp(dod, xd, OCVB)
    return a + (b / 32768.0 * 10.0) * (temp_c - 25.0)


def ra(dod, temp_c):
    &quot;&quot;&quot;Ra(DOD,T) = Ra(DOD)*exp(Rb(DOD)*(T-25)); Rb = raw*10/65536.&quot;&quot;&quot;
    dod = min(1.0, max(0.0, dod))
    grid = [v / 100.0 for v in RD]
    base = interp(dod, grid, RA)
    rb = interp(dod, grid, RB_LO if temp_c &lt; 25 else RB_HI)
    return base * exp((rb / 65536.0 * 10.0) * (temp_c - 25.0))


def cell_at_power(dod, temp_c, power_w):
    &quot;&quot;&quot;Return Vcell (mV) for a constant-power discharge, or None if infeasible.

    Vpack = N*(OCV + I*R), I = -P/Vpack. Solve the larger root of
    Vpack^2 - N*OCV*Vpack + N*R*P*1000 = 0.
    &quot;&quot;&quot;
    oc, r = ocv(dod, temp_c), ra(dod, temp_c)
    b = CELLS * oc
    c = CELLS * r * power_w * 1000.0
    disc = b * b - 4.0 * c
    if disc &lt; 0:
        return None
    return ((b + sqrt(disc)) / 2.0) / CELLS


def simulate(dod_start, temp_c, current_a=None, power_w=None,
             term_v=TERM_V, cell_term=False, term_min_cell=TERM_MIN_CELL,
             qmax=QMAX, reserve=0.0, dod_charge=DOD_CHARGE,
             qinc=QINC, max_iter=MAX_ITER):
    &quot;&quot;&quot;Step DOD by Qinc until Vcell &lt;= threshold, then interpolate the crossing.

    Same convention as article 13: the step coordinate is not clipped before
    the crossing; OCV/Ra are clamped to DOD=100%. See article 09 for why the
    crossing interpolation is a reference choice, not a TI-published rule.
    &quot;&quot;&quot;
    term_cell = term_min_cell if cell_term else term_v / CELLS
    pts = []
    d = dod_start
    crossed = False
    for k in range(max_iter + 1):
        if power_w is None:
            vc = ocv(d, temp_c) + current_a * ra(d, temp_c)
            if power_w is not None:
                pass
        else:
            vc = cell_at_power(d, temp_c, power_w)
            if vc is None:
                vc = -1.0
        pts.append((d, vc))
        if vc &lt;= term_cell:
            crossed = True
            break
        d += qinc
    fin = pts[-1][0]
    if len(pts) &gt;= 2 and crossed:
        d0, v0 = pts[-2]
        d1, v1 = pts[-1]
        if v1 &lt;= term_cell &lt; v0:
            fin = d0 + (v0 - term_cell) / (v0 - v1) * (d1 - d0)
    fin = min(fin, 1.0)
    rm = max(0.0, (fin - dod_start) * qmax - reserve)
    fcc = max(0.0, (fin - dod_charge) * qmax - reserve)
    rsoc = 100.0 * rm / fcc if fcc else 0.0
    asoc = 100.0 * rm / qmax
    return dict(fin=fin, rm=rm, fcc=fcc, rsoc=rsoc, asoc=asoc,
                iterations=len(pts) - 1, crossed=crossed,
                last_dod=pts[-1][0], last_v=pts[-1][1], pts=pts)


print(&quot;== 1. Parity with article 13: 4S, 25 C, DODstart=10%, DODcharge=0, TermV=9000 mV ==&quot;)
for i_a in (-2.0, -4.0):
    s = simulate(0.10, 25.0, current_a=i_a)
    print(f&quot;CC {i_a:+.1f} A: DODfin={s[&#39;fin&#39;]*100:6.2f}%  RM={s[&#39;rm&#39;]:5.0f}  FCC={s[&#39;fcc&#39;]:5.0f}&quot;
          f&quot;  RSOC={s[&#39;rsoc&#39;]:5.1f}%  ASOC={s[&#39;asoc&#39;]:5.1f}%  iter={s[&#39;iterations&#39;]}&quot;)

print(&quot;\\n== 2. Load sweep, constant current (25 C, TermV=9000 mV) ==&quot;)
print(&quot;load_A  DODfin%    RM_mAh  FCC_mAh  RSOC%  ASOC%  iter  crossed&quot;)
for i_a in (-1.0, -2.0, -3.0, -4.0, -5.0, -6.0):
    s = simulate(0.10, 25.0, current_a=i_a)
    print(f&quot;{i_a:+6.1f}  {s[&#39;fin&#39;]*100:7.2f}  {s[&#39;rm&#39;]:8.0f}  {s[&#39;fcc&#39;]:8.0f}  {s[&#39;rsoc&#39;]:5.1f}  {s[&#39;asoc&#39;]:5.1f}  {s[&#39;iterations&#39;]:4d}  {s[&#39;crossed&#39;]}&quot;)

print(&quot;\\n== 3. Temperature sweep, -2.0 A (DODstart=10%, TermV=9000 mV) ==&quot;)
for t in (0.0, 10.0, 25.0, 45.0):
    s = simulate(0.10, t, current_a=-2.0)
    print(f&quot;T={t:4.0f}C: DODfin={s[&#39;fin&#39;]*100:6.2f}%  RM={s[&#39;rm&#39;]:5.0f}  FCC={s[&#39;fcc&#39;]:5.0f}&quot;
          f&quot;  RSOC={s[&#39;rsoc&#39;]:5.1f}%  iter={s[&#39;iterations&#39;]}&quot;)

print(&quot;\\n== 4. Constant power, 25 C (LoadMode=1; P from Avg/Max P Last Run -&gt; 30.22 W) ==&quot;)
for p in (20.0, 30.22, 40.0):
    s = simulate(0.10, 25.0, power_w=p)
    print(f&quot;CP {p:5.2f} W: DODfin={s[&#39;fin&#39;]*100:6.2f}%  RM={s[&#39;rm&#39;]:5.0f}  FCC={s[&#39;fcc&#39;]:5.0f}&quot;
          f&quot;  RSOC={s[&#39;rsoc&#39;]:5.1f}%  ASOC={s[&#39;asoc&#39;]:5.1f}%  iter={s[&#39;iterations&#39;]}&quot;)

print(&quot;\\n== 5. Reserve Cap and CELL_TERM variants (DODstart=10%, 25 C) ==&quot;)
a = simulate(0.10, 25.0, current_a=-4.0, reserve=0.0)
b = simulate(0.10, 25.0, current_a=-4.0, reserve=200.0)
print(f&quot;-4 A reserve=0   : RM={a[&#39;rm&#39;]:5.0f}  FCC={a[&#39;fcc&#39;]:5.0f}  RSOC={a[&#39;rsoc&#39;]:5.1f}%  ASOC={a[&#39;asoc&#39;]:5.1f}%&quot;)
print(f&quot;-4 A reserve=200 : RM={b[&#39;rm&#39;]:5.0f}  FCC={b[&#39;fcc&#39;]:5.0f}  RSOC={b[&#39;rsoc&#39;]:5.1f}%  ASOC={b[&#39;asoc&#39;]:5.1f}%&quot;)
for i_a in (-2.0, -4.0):
    s = simulate(0.10, 25.0, current_a=i_a, cell_term=True)
    print(f&quot;-{abs(i_a):.0f} A CELL_TERM=1 (2800 mV/cell): DODfin={s[&#39;fin&#39;]*100:6.2f}%  RM={s[&#39;rm&#39;]:5.0f}  FCC={s[&#39;fcc&#39;]:5.0f}  RSOC={s[&#39;rsoc&#39;]:5.1f}%&quot;)

print(&quot;\\n== 6. Step trace and 30-step failure demo (25 C, -4 A) ==&quot;)
s = simulate(0.10, 25.0, current_a=-4.0)
tr = simulate(0.10, 25.0, current_a=-4.0, max_iter=20)
print(f&quot;normal : iter={s[&#39;iterations&#39;]}  DODfin={s[&#39;fin&#39;]*100:.2f}%  crossed={s[&#39;crossed&#39;]}&quot;)
print(f&quot;maxiter20: iter={tr[&#39;iterations&#39;]}  DODfin={tr[&#39;fin&#39;]*100:.2f}%  crossed={tr[&#39;crossed&#39;]}  RM={tr[&#39;rm&#39;]:.0f}  (sim_fail)&quot;)

print(&quot;\\n== 7. Term Voltage Delta arithmetic ==&quot;)
term_v, n = 9000.0, 4
print(f&quot;template TermV/N = {term_v/n:.0f} mV/cell; recommended delta = 3300 - TermV/N = {3300-term_v/n:.0f} mV; configured = 300 mV&quot;)
print(f&quot;project TermV=14000 mV -&gt; {14000/n:.0f} mV/cell; recommended delta = {3300-14000/n:.0f} mV&quot;)
print(f&quot;near-EDV with default 250 mV: {term_v+250:.0f} mV pack = {(term_v+250)/n:.1f} mV/cell (knee target 3.2-3.5 V/cell)&quot;)
print(f&quot;Qinc={QINC*100:.1f}% x {MAX_ITER} iterations = {QINC*100*MAX_ITER:.0f}% DOD coverage; one step = {QINC*QMAX:.0f} mAh&quot;)

print(&quot;\\n== 8. Last simulation steps (-2 A and -4 A, 25 C, TermV=9000 mV) ==&quot;)
for i_a in (-2.0, -4.0):
    s = simulate(0.10, 25.0, current_a=i_a)
    print(f&quot;CC {i_a:+.1f} A, last 5 points (DOD%, Vcell mV):&quot;)
    for d, vc in s[&quot;pts&quot;][-5:]:
        print(f&quot;  {d*100:6.2f}%  {vc:7.1f}&quot;)

print(&quot;\\n== 9. FastScaleLoadSelect=3 near the knee (hypothetical runtime averages) ==&quot;)
STATE = {&quot;max_avg_i_ma&quot;: -2000.0, &quot;avg_i_ma&quot;: -1500.0}
for dod_start in (0.86, 0.91):
    base = simulate(dod_start, 25.0, current_a=STATE[&quot;max_avg_i_ma&quot;] / 1000.0)
    rsoc_est = base[&quot;rsoc&quot;]          # RSOC at this operating point with method 7
    method = 3 if rsoc_est &lt; 10.0 else 7
    i_ma = STATE[&quot;avg_i_ma&quot;] if method == 3 else STATE[&quot;max_avg_i_ma&quot;]
    s = simulate(dod_start, 25.0, current_a=i_ma / 1000.0)
    print(f&quot;DODstart={dod_start*100:4.0f}% RSOC~{rsoc_est:4.1f}% -&gt; LoadSelect={method} ({i_ma:+.0f} mA): &quot;
          f&quot;DODfin={s[&#39;fin&#39;]*100:6.2f}%  RM={s[&#39;rm&#39;]:4.0f}  FCC={s[&#39;fcc&#39;]:4.0f}  RSOC={s[&#39;rsoc&#39;]:5.1f}%&quot;)</code></pre><p> 实际运行输出（Python 3.12，Windows，2026-12-26；命令：<code>python it09_sim.py</code>）： </p><pre><code>\uFEFF== 1. Parity with article 13: 4S, 25 C, DODstart=10%, DODcharge=0, TermV=9000 mV ==
CC -2.0 A: DODfin=100.00%  RM= 3960  FCC= 4400  RSOC= 90.0%  ASOC= 90.0%  iter=23
CC -4.0 A: DODfin= 98.32%  RM= 3886  FCC= 4326  RSOC= 89.8%  ASOC= 88.3%  iter=23

== 2. Load sweep, constant current (25 C, TermV=9000 mV) ==
load_A  DODfin%    RM_mAh  FCC_mAh  RSOC%  ASOC%  iter  crossed
  -1.0   100.00      3960      4400   90.0   90.0    30  False
  -2.0   100.00      3960      4400   90.0   90.0    23  True
  -3.0    98.94      3914      4354   89.9   88.9    23  True
  -4.0    98.32      3886      4326   89.8   88.3    23  True
  -5.0    97.73      3860      4300   89.8   87.7    22  True
  -6.0    96.89      3823      4263   89.7   86.9    22  True

== 3. Temperature sweep, -2.0 A (DODstart=10%, TermV=9000 mV) ==
T=   0C: DODfin= 95.21%  RM= 3749  FCC= 4189  RSOC= 89.5%  iter=22
T=  10C: DODfin= 97.75%  RM= 3861  FCC= 4301  RSOC= 89.8%  iter=22
T=  25C: DODfin=100.00%  RM= 3960  FCC= 4400  RSOC= 90.0%  iter=23
T=  45C: DODfin=100.00%  RM= 3960  FCC= 4400  RSOC= 90.0%  iter=23

== 4. Constant power, 25 C (LoadMode=1; P from Avg/Max P Last Run -&gt; 30.22 W) ==
CP 20.00 W: DODfin= 98.95%  RM= 3914  FCC= 4354  RSOC= 89.9%  ASOC= 88.9%  iter=23
CP 30.22 W: DODfin= 98.66%  RM= 3901  FCC= 4341  RSOC= 89.9%  ASOC= 88.7%  iter=23
CP 40.00 W: DODfin= 98.19%  RM= 3881  FCC= 4321  RSOC= 89.8%  ASOC= 88.2%  iter=23

== 5. Reserve Cap and CELL_TERM variants (DODstart=10%, 25 C) ==
-4 A reserve=0   : RM= 3886  FCC= 4326  RSOC= 89.8%  ASOC= 88.3%
-4 A reserve=200 : RM= 3686  FCC= 4126  RSOC= 89.3%  ASOC= 83.8%
-2 A CELL_TERM=1 (2800 mV/cell): DODfin= 98.25%  RM= 3883  FCC= 4323  RSOC= 89.8%
-4 A CELL_TERM=1 (2800 mV/cell): DODfin= 96.09%  RM= 3788  FCC= 4228  RSOC= 89.6%

== 6. Step trace and 30-step failure demo (25 C, -4 A) ==
normal : iter=23  DODfin=98.32%  crossed=True
maxiter20: iter=20  DODfin=90.00%  crossed=False  RM=3520  (sim_fail)

== 7. Term Voltage Delta arithmetic ==
template TermV/N = 2250 mV/cell; recommended delta = 3300 - TermV/N = 1050 mV; configured = 300 mV
project TermV=14000 mV -&gt; 3500 mV/cell; recommended delta = -200 mV
near-EDV with default 250 mV: 9250 mV pack = 2312.5 mV/cell (knee target 3.2-3.5 V/cell)
Qinc=4.0% x 30 iterations = 120% DOD coverage; one step = 176 mAh

== 8. Last simulation steps (-2 A and -4 A, 25 C, TermV=9000 mV) ==
CC -2.0 A, last 5 points (DOD%, Vcell mV):
   86.00%   3542.1
   90.00%   3503.2
   94.00%   3424.0
   98.00%   2877.4
  102.00%   1622.0
CC -4.0 A, last 5 points (DOD%, Vcell mV):
   86.00%   3379.1
   90.00%   3325.2
   94.00%   3219.4
   98.00%   2417.4
  102.00%    306.0

== 9. FastScaleLoadSelect=3 near the knee (hypothetical runtime averages) ==
DODstart=  86% RSOC~14.0% -&gt; LoadSelect=7 (-2000 mA): DODfin=100.00%  RM= 616  FCC=4400  RSOC= 14.0%
DODstart=  91% RSOC~ 8.1% -&gt; LoadSelect=3 (-1500 mA): DODfin=100.00%  RM= 396  FCC=4400  RSOC=  9.0%</code></pre><p> 先看与第 13 篇的对照：<code>−2.0 A</code> 得 <code>DOD_fin=100.00%</code>、<code>RM=3960</code>、<code>FCC=4400</code>、<code>RSOC=90.0%</code>；<code>−4.0 A</code> 得 <code>98.32%</code>、<code>3886</code>、<code>4326</code>、<code>89.8%</code>，与 13 篇输出逐项一致。不同之处是本页还打印了 <code>ASOC</code> 与 <code>crossed</code>：−4 A 的 <code>ASOC=88.3%</code> 低于 <code>RSOC=89.8%</code>，因为 <code>FCC=4326&lt;Qmax=4400</code>；−1 A 的 <code>crossed=False</code> 则说明 9000 mV 模板在轻载下 30 步也走不到截止，<code>DOD_fin=100%</code> 是钳制值。 </p><div class="table-wrap"><table class="data"><caption>表 5 · 4S/25 ℃/DOD_start=10% 的仿真结果摘录（来源：上述脚本实跑；Qmax=4400 mAh、TermV=9000 mV、DODcharge=0）</caption><thead><tr><th>工况</th><th>DOD_fin</th><th>RM / mAh</th><th>FCC / mAh</th><th>RSOC</th><th>ASOC</th><th>备注</th></tr></thead><tbody><tr><td>CC −1 A</td><td>100.00%</td><td>3960</td><td>4400</td><td>90.0%</td><td>90.0%</td><td><code>crossed=False</code>，30 步未越限，属 sim_fail</td></tr><tr><td>CC −2 A</td><td>100.00%</td><td>3960</td><td>4400</td><td>90.0%</td><td>90.0%</td><td>与 13 篇一致；越限点在 100% 附近</td></tr><tr><td>CC −4 A</td><td>98.32%</td><td>3886</td><td>4326</td><td>89.8%</td><td>88.3%</td><td>与 13 篇一致；ASOC≠RSOC</td></tr><tr><td>CC −6 A</td><td>96.89%</td><td>3823</td><td>4263</td><td>89.7%</td><td>86.9%</td><td>负载越大，FCC 越低</td></tr><tr><td>CP 30.22 W</td><td>98.66%</td><td>3901</td><td>4341</td><td>89.9%</td><td>88.7%</td><td>默认 Avg/Max P Last Run=−3022 cW</td></tr><tr><td>CC −2 A，CELL_TERM=1</td><td>98.25%</td><td>3883</td><td>4323</td><td>89.8%</td><td>88.3%</td><td>2800 mV/串先于 2250 mV/串触发</td></tr><tr><td>CC −4 A，CELL_TERM=1</td><td>96.09%</td><td>3788</td><td>4228</td><td>89.6%</td><td>86.1%</td><td>比整包阈值早约 2.2 pp</td></tr><tr><td>CC −4 A，ReserveCap=200</td><td>98.32%</td><td>3686</td><td>4126</td><td>89.3%</td><td>83.8%</td><td>DOD_fin 不变，RM/FCC 各扣 200</td></tr></tbody></table></div><p> 这张表里至少有三条可复用的结论。第一，<strong><code>FCC</code> 随负载下降，而 <code>RSOC</code> 对负载不敏感</strong>：−2 A 到 −6 A，FCC 从 4400 降到 4263，但 RSOC 只在 90.0%→89.7% 间移动，因为 RM 与 FCC 同向缩小。第二，<strong>CELL_TERM 不是“更精确的同一个阈值”，而是另一条判定路径</strong>：在 <code>TermVoltage=9000</code>（2.25 V/串）的模板下，打开 <code>CELL_TERM</code> 并给 2800 mV 会把截止提前，−4 A 的 FCC 从 4326 降到 4228；若项目实际 <code>TermVoltage</code> 是 14000 mV，则整包阈值更严，CELL_TERM 只在串间不一致时提前触发。第三，<strong>ReserveCap 只改记账，不改化学停点</strong>：DOD_fin 仍是 98.32%，RM 与 FCC 各扣 200 后 RSOC=89.3%、ASOC=83.8%；若只扣 RM 不扣 FCC，RSOC 会虚高。 </p><div class="table-wrap"><table class="data"><caption>表 6 · 温度与恒功率扫描（来源：脚本实跑；DOD_start=10%、TermV=9000 mV、DODcharge=0）</caption><thead><tr><th>工况</th><th>DOD_fin</th><th>RM / mAh</th><th>FCC / mAh</th><th>RSOC</th><th>说明</th></tr></thead><tbody><tr><td>−2 A，0 ℃</td><td>95.21%</td><td>3749</td><td>4189</td><td>89.5%</td><td>R_b_lo 把 Ra 放大，−2 A 下 FCC 降 211 mAh</td></tr><tr><td>−2 A，10 ℃</td><td>97.75%</td><td>3861</td><td>4301</td><td>89.8%</td><td>接近 10.05 ℃ 的 Qmax 学习下限</td></tr><tr><td>−2 A，25 ℃</td><td>100.00%</td><td>3960</td><td>4400</td><td>90.0%</td><td>模板 9000 mV 下已到 100%</td></tr><tr><td>−2 A，45 ℃</td><td>100.00%</td><td>3960</td><td>4400</td><td>90.0%</td><td>Ra 更小，仍被 100% 封顶</td></tr><tr><td>CP 20 W，25 ℃</td><td>98.95%</td><td>3914</td><td>4354</td><td>89.9%</td><td>恒功率；末端电流随 V 下降而上升</td></tr><tr><td>CP 40 W，25 ℃</td><td>98.19%</td><td>3881</td><td>4321</td><td>89.8%</td><td>比 30.22 W 早 0.47 pp 截止</td></tr></tbody></table></div><p> 恒功率行的对照对象是“功率”而非“电流”：在 3.5 V/串附近，−2 A×4 串≈28 W；但 CP 30.22 W 的电流随电压下降从约 2.1 A 升到 2.4 A，所以截止更早（98.66% 对 100.00%）。恒流 −2 A 在 0 ℃ 与 25 ℃ 的差别来自 Ra 温度模型：0 ℃ 时 FCC 从 4400 压到 4189 mAh，而 45 ℃ 时 Ra 更小，仍受 9000 mV 模板“太深”的封顶影响。 </p><p> 脚本第 9 节演示了 <code>FastScaleLoadSelect=3</code> 的影响：假设运行时 <code>Max Avg I Last Run=−2000 mA</code>、<code>AverageCurrent=−1500 mA</code>，在 86% DOD、RSOC≈14% 时仍用选择 7（−2 A），得到 <code>DOD_fin=100%</code>、<code>RM=616</code>；到 91% DOD 时基准 RSOC≈8.1%&lt;10%，切换为选择 3（−1.5 A），得到 <code>DOD_fin=100%</code>、<code>RM=396</code>、<code>RSOC=9.0%</code>。两组都被 9000 mV 模板封顶，差别主要来自假设的负载变轻，而不是 4% 步长；这个演示的重点是“负载口径会在末端切换”，不是数值本身。真实固件还有 <code>TermVoltageDelta</code> 的电压触发与 FastRaScale 的内部缩放，切换时机与幅度会不同。 </p><h2 id="六、仿真之后-smooth、edv-conv-与-termvholdtime" tabindex="-1">六、仿真之后：SMOOTH、EDV_CONV 与 TermVHoldTime <a class="header-anchor" href="#六、仿真之后-smooth、edv-conv-与-termvholdtime" aria-label="Permalink to &quot;六、仿真之后：SMOOTH、EDV_CONV 与 TermVHoldTime&quot;">​</a></h2><p> 仿真算出的是“真实（true）”的 <code>RM/FCC</code>；SBS 命令返回的却可能是平滑后的值。R5 的 <code>[SMOOTH]</code>（<code>Gauging</code> bit12，默认 1）说：温度或电流倍率突变会让 <code>RemCap/FCC</code> 出现跳变，器件会比较跳变量与预期终点（充电终止或放电 EDV），并自动平滑，最终收敛到实际终点；<code>actual</code> 与 <code>filtered</code> 两套值始终可用，<code>[SMOOTH]</code> 只决定 SBS 返回哪一套。因此仿真代码必须同时保留 true 与 smoothed 两组输出，不能把平滑结果再写回 DOD 或 Qmax。 </p><div class="table-wrap"><table class="data"><caption>表 7 · 仿真之后的输出层：四个机制别混（来源：SLUUCN4B §6.6、§17.3.1.16–17、§17.14.11、§17.14.10.15；zt_flash）</caption><thead><tr><th>机制</th><th>默认 / 字段</th><th>改变什么</th><th>不改变什么</th></tr></thead><tbody><tr><td><code>SMOOTH</code></td><td>1（<code>Gauging</code> bit12）；<code>SmoothRelaxTime=1000 s</code></td><td>返回给 SBS 的 FCC/RM/RSOC 平滑；RELAX 平滑由 <code>RELAX_SMOOTH_OK=1</code>、<code>RELAX_JUMP_OK=0</code> 控制</td><td>DOD_fin、真实 RM/FCC；也不改 Qmax/Ra</td></tr><tr><td><code>RSOC_CONV</code> / Fast Scaling</td><td>1（bit6）；<code>FastScaleStartSOC=10%</code>、<code>FastScaleLoadSelect=3</code>、<code>TermVoltageDelta=300 mV</code></td><td>末端仿真用的负载口径与 Ra 缩放；<code>FastRaScale</code> 私有字段 <code>MinScale=200</code>、<code>MaxScale=5000</code>、<code>HoldTime=80×0.25 s</code></td><td>Qmax；也不等于 <code>SMOOTH</code> 的输出滤波</td></tr><tr><td><code>EDV_CONV</code> (EVCS)</td><td>0（<code>GaugingExt</code> bit9）；<code>EDVCnvPct=60%</code>、<code>EDVCnvV=3500 mV</code></td><td>开启后，只有实测电压到 <code>TermVoltage</code> 才报 0% SOC，防止模型误差导致提前掉 0</td><td>不对 DOD_fin 做平滑；默认关闭，60%/3500 的合成逻辑 TRM 未公开</td></tr><tr><td><code>TermVHoldTime</code></td><td>15 s；<code>TermVoltage=9000 mV</code>；<code>CELL_TERM=0</code></td><td>实测端电压到阈值并持续 15 s 后，强制 <code>RemainingCapacity()=0</code></td><td>仿真结束时刻；也不要求 <code>SMOOTH=0</code></td></tr><tr><td><code>CHG_100_SMOOTH_OK</code> / <code>DSG_0_SMOOTH_OK</code></td><td>1 / 0（<code>GaugingExt</code> bit1 / bit0）；<code>TermSmoothStart=150</code>、<code>Final=100</code>、<code>Time=20 s</code></td><td>充电到 100% / 放电到 0% 方向的时间平滑；DSG_0 默认关闭</td><td>仿真的 DOD_fin 与 Qmax；具体时序见第 11 篇</td></tr></tbody></table></div><p><strong>EDV_CONV 与 TermVHoldTime 不是同一个“末端保护”。</strong><code>EDV_CONV</code> 是“模型预测到 0% 时先不许报 0，等实测到截止电压再报”，属于 EVCS 收敛；<code>TermVHoldTime</code> 是“实测已到截止电压并保持 15 s，强制 RM=0”。前者处理“报得太早”，后者处理“报得太晚仍未归零”。R5 默认 <code>EDV_CONV=0</code>、<code>TermVHoldTime=15</code>；<code>TermVoltageDelta</code> 与 <code>EDVCnvV=3500 mV</code> 也不应互相替换。现场看到“0% 前突然跳 0”或“0% 还能放很久”，先查这三条路径各自的开关，而不是改 <code>Qinc</code>。 </p><p> SMOOTH 的权重与滤波公式在 TRM 中没有给出；本文不编造系数。可以确定的只有语义边界：<code>SMOOTH=1</code> 时 SBS 返回平滑值，<code>actual</code> 仍可读；平滑最终要与实际充电终止或 EDV 对齐。<code>CHG_100_SMOOTH_OK=1</code> 使用两个 40 s taper 窗，<code>DSG_0_SMOOTH_OK=0</code> 默认关闭；后者打开时 <code>TermSmoothStart=150 mV/串</code>、<code>Final=100 mV/串</code>、<code>Time=20 s</code> 的阈值按整包计算（<code>9000+4×150=9600 mV</code> 启动、<code>9000−4×100=8600 mV</code> 强制），与 9000 mV 模板的组合明显是占位值，量产必须与 TermVoltage 一起重算；详见第 11 篇。 </p><div class="callout warn"><div class="c-ico" aria-hidden="true">⚠</div><div class="c-body"><span class="c-title">模板 TermVoltage=9000 mV 是本文最大的“看起来对”的坑</span><p>4S 下 9000 mV=2.25 V/串，远低于 <code>TermMinCellV=2800 mV</code>；<code>CELL_TERM=0</code> 时 2800 不生效。于是 −2 A 的仿真会走到 100%，−1 A 甚至 30 步也越不了限，看起来“FCC 很高、RSOC 很好”，实际上是把截止放到了化学容量之外。另一个连带问题是 <code>SimNearTermDelta=250 mV</code> 让 near-EDV 落在 2312.5 mV/串，低于拐点 3.2–3.5 V/串；<code>TermVoltageDelta=300 mV</code> 的推荐值是 1050 mV 而配置是 300 mV。把这三个默认值直接带进量产，FCC 与 RSOC 的偏差会先于任何 Qmax 学习问题暴露。换项目时请按“电芯截止×串数”重设 TermVoltage，并同步核算这两个 delta 与 <code>CELL_TERM/TermMinCellV</code>。</p></div></div><h2 id="七、实现契约、验收向量与误读清单" tabindex="-1">七、实现契约、验收向量与误读清单 <a class="header-anchor" href="#七、实现契约、验收向量与误读清单" aria-label="Permalink to &quot;七、实现契约、验收向量与误读清单&quot;">​</a></h2><p> 把仿真接到产品代码前，下面的契约比“公式写对”更早决定结果是否可信。它同时适用于第 13 篇的 Python 核心与第 14 篇的 C 移植；每一条都能直接变成断言或评审项。 </p><ol class="steps"><li><strong>入口统一物理量。</strong>电流用 A 且 TI 符号（充电正、放电负）；OCV/端电压 mV；Ra mΩ；温度 ℃；Qmax/RM/FCC mAh。仿真内部不要混入 0.1 K、0.1% 或 raw OCVb。</li><li><strong>先解析负载，再进入步进。</strong><code>resolve_load()</code> 必须同时看到 <code>LoadMode</code>、<code>LoadSelect</code>、<code>FastScaleLoadSelect</code>、<code>RSOC_CONV</code>、<code>FastScaleStartSOC</code> 与上次运行记录；解析结果写日志（method、I 或 P、触发原因）。默认 LoadSelect=7 不等于“当前电流”，更不等于 −4 A。</li><li><strong>恒功率每步解二次方程或迭代到收敛。</strong>不能把 P/V 的初值固定；<code>Vpack²−N·OCV·Vpack+N·R·P·1000=0</code> 的判别式与取根规则写清；CP 模式与 ReserveCap-cWh 匹配。</li><li><strong>截止条件单一来源。</strong><code>CELL_TERM=0</code> 只比较整包；<code>CELL_TERM=1</code> 比较最低串；<code>TermMinCellV</code> 未被启用时不能偷偷使用。每次终止记录 <code>crossed</code> 与 <code>sim_fail</code>；达到 <code>MaximumIterations</code> 仍未越限时禁止把“上限 DOD”当正常结果。</li><li><strong>容量记账分四步。</strong><code>DOD_fin → RM（减 ReserveCap）→ FCC（Qstart+Q_passed+RM）→ RSOC/ASOC</code>；<code>DOD_charge</code> 与 <code>DOD0</code> 不是同一个量，FCC 与 Qmax 不互写。</li><li><strong>输出层与模型层分离。</strong>仿真输出 true RM/FCC；SMOOTH 只在输出层生成 filtered 值；<code>TermVHoldTime</code> 与 <code>EDV_CONV</code> 是运行时强制/收敛，不应反向改写 DOD0 或 Qmax。</li></ol><p> 最小验收向量建议直接锁定本文跑出的几组数：<strong>①</strong> 4S、25 ℃、<code>DOD_start=10%</code>、<code>TermV=9000</code>、<code>Qinc=4%</code>、<code>DOD_charge=0</code>：−2 A→<code>RM 3960/FCC 4400/RSOC 90.0%</code>，−4 A→<code>3886/4326/89.8%</code>，与 13 篇一致；<strong>②</strong> −1 A 的 <code>crossed=False</code> 与 <code>max_iter=20</code> 时 −4 A 的 <code>crossed=False</code>，验证失败路径没有被压成正常值；<strong>③</strong> 0 ℃/−2 A→<code>FCC 4189</code>，用于验证 R_b_lo 快照与温度源；<strong>④</strong> CP 30.22 W→<code>FCC 4341</code>，验证二次方程取根与电流方向；<strong>⑤</strong> ReserveCap=200 时 RM/FCC 各减 200，CELL_TERM=1 时 −2 A 的 <code>DOD_fin=98.25%</code>。任何一条不一致，先查单位、符号、负载解析与 Reserve/CELL_TERM 分支，再谈模型精度。 </p><p> 三类误读要特别警惕：<strong>把 FCC 当 Qmax</strong>（−4 A 的 FCC=4326，Qmax 仍是 4400）；<strong>把 4% 步进当积分步长</strong>（Qinc 只用于预测，积分用 µAh）；<strong>把模板当配置</strong>（9000 mV、2800 mV、TermVoltageDelta 300、SimNearTermDelta 250 都与 4S 实际不匹配）。对照第 12 篇的配置总表逐项确认，再去看“为什么 FCC 和实验室容量差 5%”。 </p><p></p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/gauge/11-it-implementation/">TI Impedance Track 算法实现 · 章节导览</a> —— 17 篇路线、术语与证据分级。</li><li><a href="/gauge/11-it-implementation/02-symbols-equations.html">符号、约定与核心方程</a> —— DOD、Qmax、FCC/RM/RSOC 与 4S 基础算例。</li><li><a href="/gauge/11-it-implementation/13-python-reference.html">参考实现（一）：Python 核心模块</a> —— 本文 <code>−2 A / −4 A</code> 输出与 13 篇对照；仿真函数在同一核心中。</li><li><a href="/gauge/11-it-implementation/08-ra-update-rscale.html">Ra 在线更新与 RScale</a> —— <code>RSOC_CONV</code>、FastRaScale 与末端阻抗缩放。</li><li><a href="/gauge/11-it-implementation/10-state-machine.html">CHARGE / DISCHARGE / RELAX 状态机</a> —— 仿真何时触发、末端保持与事件时序。</li><li><a href="/gauge/11-it-implementation/11-smoothing-soh-turbo.html">RSOC 平滑、SOH、TURBO 与 LFP_RELAX</a> —— SMOOTH、CHG_100/DSG_0、EDV 收敛的边界细节。</li><li><a href="/gauge/11-it-implementation/12-r5-config-map.html">BQ40Z50-R5 配置总表</a> —— 本页字段在 76 个 <code>zt_flash_priv</code> 字段中的分组与误读风险。</li><li><a href="/gauge/02-algorithms/impedance-track.html">Impedance Track 阻抗追踪（02 章）</a> · <a href="/gauge/02-algorithms/impedance-track-learning.html">IT 学习机制（Qmax / Ra）</a> · <a href="/gauge/02-algorithms/impedance-track-r5-data-structures.html">TI IT 核心数据结构</a></li><li><a href="/gauge/10-r5-data-structures/">BQ40Z50-R5 数据结构（第 10 章）</a> · <a href="/gauge/10-r5-data-structures/12-data-dictionary-index.html">数据字典总索引</a></li></ul></div><section class="sources"><h2>资料来源</h2><ol><li>Texas Instruments, <em>BQ40Z50-R5 Technical Reference Manual</em>, SLUUCN4B（2023-01，rev. 2024-12）：§6.2 Impedance Track Configuration（Load Mode / Load Select / Reserve / CELL_TERM / Term V Hold Time）、§6.5 FCC/RM/RSOC 与更新条件、§6.6 IT Configuration Options（SMOOTH、RSOC_CONV、EDV_CONV、DSG_0_SMOOTH_OK）、§17.14.10 IT Config（Term Voltage Delta、Max Simulation Iterations、Simulation Near Term Delta、Load Select、Reserve Cap）、§17.14.11 Smoothing。<a href="https://www.ti.com/lit/ug/sluucn4b/sluucn4b.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">A</span></li><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq20zxx Product Family</em>, SLUA450A（2008-01，rev. 2022-11）：§2.6 的 <code>FCC=Qstart+PassedCharge+RM</code>、4% 步进与 <code>RM=(DOD_fin−DOD_start)×Qmax</code>、恒流/恒功率仿真；§2.7 的每秒 RM 扣减。属较老平台，R5 的 25 ℃ Ra、48 h、TermVHoldTime 等以 R5 文档为准。<a href="https://www.ti.com/lit/an/slua450/slua450.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">B</span></li><li>用户提供的 BQ40Z50-R5 配置快照（2024-11-19，v5.05 build 96）：<code>zt_flash_priv.bcfgx</code> 的 <code>IT/Simulation/*</code>、<code>IT/FastRaScale/*</code>；<code>zt_flash.bcfgx</code> 的 <code>LoadSelect=7</code>、<code>FastScaleLoadSelect=3</code>、<code>LoadMode=0</code>、<code>ReserveCapacity=0</code>、<code>StateFlash.lastrun</code>（−2000 mA、−3022 cW、max_average 同值）、<code>Gauging</code>/<code>GaugingExt</code>；<code>zt_chem_flash</code>/<code>zt_ra_flash</code> 默认表。全部字段与默认值由文件直接解析。<span class="badge">D</span></li><li>Texas Instruments, <em>Battery Management Solutions Seminar — Mastering TI Impedance Tracking Technology</em>：Ra 25 ℃ 基准、Gauging States 与仿真/负载预测的工程背景；旧例中的 <code>ResRelaxTime</code> 数值不作为 R5 默认。<a href="https://e2e.ti.com/cfs-file/__key/communityserver-discussions-components-files/196/1121.Advanced_5F00_battery_5F00_gauging_5F002D005F00_mastering_5F00_TI_5F00_impedance_5F00_tracking_5F00_technology.pdf" target="_blank" rel="noopener">研讨会 PDF</a><span class="badge">B</span></li></ol><p>边界：本页是公开 TI 文档 + 用户 R5 快照的参考实现与数值实验，不是 TI 固件源码，也不含电芯实测。40 点 OCV 按 0–100% 等距展开、<code>DOD_charge=0</code> 的对照设定、越限插值、恒功率取较大根、ReserveCap 同时扣 RM/FCC 均为参考约定；R5 未公开仿真是否插值、near-EDV/IR 修正的内部算法、<code>EDVCnv</code> 两字段的组合、FastRaScale 的数学形式与 SMOOTH 权重。模板 <code>TerminateVoltage=9000 mV</code> 在 4S 下为 2.25 V/串，不能直接量产；<code>TermVoltageDelta</code> 推荐按 <code>3300 mV − TermVoltage/串数</code> 重算（本页已更正乘号转写）。量产前须用目标电芯、目标固件和台架数据复核 Load Select、截止条件与温度模型，并读回 FCC/RM 对账。</p></section>`,52)])])}const R=t(a,[["render",r]]);export{D as __pageData,R as default};
