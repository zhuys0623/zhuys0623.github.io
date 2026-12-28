import{_ as e,o as a,c as d,a6 as o}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"参考实现（一）：Python 核心模块、数据结构与可运行 Demo","description":"用可运行的 Python 把 Impedance Track 核心落成代码：R5 默认 OCV/Ra 表、插值与反查、Qmax 门禁、Ra 温度归一化/RScale、电压仿真与 FCC/RM/RSOC；附完整脚本、真实输出与实现假设。","frontmatter":{"title":"参考实现（一）：Python 核心模块、数据结构与可运行 Demo","description":"用可运行的 Python 把 Impedance Track 核心落成代码：R5 默认 OCV/Ra 表、插值与反查、Qmax 门禁、Ra 温度归一化/RScale、电压仿真与 FCC/RM/RSOC；附完整脚本、真实输出与实现假设。","outline":[2,3]},"headers":[],"relativePath":"gauge/11-it-implementation/13-python-reference.md","filePath":"gauge/11-it-implementation/13-python-reference.md","lastUpdated":1798321525000}'),n={name:"gauge/11-it-implementation/13-python-reference.md"};function r(c,t,l,s,i,m){return a(),d("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">电量计 · 11 TI Impedance Track 算法实现</div><h1>参考实现（一）：Python 核心模块与可运行 Demo</h1><p class="doc-lead"> 前 12 篇把 IT 拆成了方程、门禁和 R5 字段；这一篇把它们装成一套真正能跑的参考核心。目标不是复刻 TI 固件，而是提供一份<strong>可审计、可替换、可做数值实验</strong>的 Python 参照：读入 R5 默认 OCVa/OCVb、Ra 与 R_b 表，完成 OCV↔DOD 双向查表、Qmax 门禁与更新、Ra 温度归一化与 RScale、电压仿真与 FCC/RM/RSOC。代码全部来自 R5 的公开表和公开规则；平滑权重、温度模型、Fast Qmax、DOD0 加权等未公开部分明确留给后续篇或标注为假设。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> IT-IMPL-PY</span><span class="chip">维度：11 · TI IT 算法实现</span><span class="chip tone-brand">对象：BQ40Z50-R5 v5.05 · ChemID 0x1210</span><span class="chip">来源等级：A/B/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="c-ico" aria-hidden="true">◆</div><div class="c-body"><span class="c-title">先约定：代码里没有一个“魔法 Qmax”</span><p>IT 的核心不是把 OCV 查表得到 SOC 就完事，而是维护 <code>DOD0</code>、<code>PassedCharge</code>、<code>Qmax</code>、<code>Ra[4][15]</code>、<code>RScale</code>、<code>UpdateStatus</code> 这一组状态，并让“是否允许学”先于“学到多少”。所以本篇的参考核心先把状态与门禁写成显式函数，再把这些函数组合成可复现的实验；读懂这段代码，比背公式更接近“实现一套 IT”。</p></div></div><h2 id="一、实现边界-四个模块与一个状态对象" tabindex="-1">一、实现边界：四个模块与一个状态对象 <a class="header-anchor" href="#一、实现边界-四个模块与一个状态对象" aria-label="Permalink to &quot;一、实现边界：四个模块与一个状态对象&quot;">​</a></h2><p> 这份 Python 参考实现只覆盖 BQ40Z50-R5 的<strong>常规 Impedance Track 核心</strong>：化学表、DOD/Ra 模型、Qmax 学习门禁、Ra 更新与电压仿真。它不包含 TI 固件的热模型、Fast Qmax 的官方实现、Smooth/EDV Converge 的细节、DOD0 加权、TURBO 3.0 的 SPP/MPP 公式与 NVD 双备份写回——这些会在 04、06、08、09、11、14、15 篇分别讨论。这样分层的好处是：任何上层策略都可以在本篇的纯函数上做对比，而不会被“同时改六个变量”掩盖。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 参考核心的四个模块与接口（来源：本实现；输入/输出的物理单位见下）</caption><thead><tr><th>模块</th><th>函数 / 对象</th><th>输入 → 输出</th><th>对应 R5 依据</th></tr></thead><tbody><tr><td>化学表 / OCV</td><td><code>ocv_at()</code>、<code>dod_from_ocv()</code>、<code>OCVA</code>、<code>OCVB</code>、<code>OCV_DOD</code></td><td>DOD（0–1）、℃ → OCV（mV）；OCV、℃ → DOD</td><td><code>zt_chem_flash</code> 40 点 OCVa/OCVb；TRM 6.4.2 / 6.4.3；SLUA450 §2.2</td></tr><tr><td>Qmax 学习</td><td><code>try_qmax_update()</code>、<code>QmaxResult</code></td><td>两个 DOD 锚点、ΔQ、温度、状态 → accepted/reason/Qmax</td><td>TRM 6.4.2、6.4.4、6.4.5；R5 <code>zt_flash_priv/QmaxUpdate</code></td></tr><tr><td>Ra / RScale</td><td><code>ra_at()</code>、<code>apply_ra_update()</code>、<code>ITState</code></td><td>DOD、温度 → R（mΩ）；单点测量 → 新 Ra 与 RScale</td><td>TRM 6.4.6–6.4.8、17.15；R5 <code>zt_ra_flash</code>、<code>zt_flash_priv/ResUpdate</code></td></tr><tr><td>电压仿真</td><td><code>simulate()</code>、<code>cell_voltage()</code></td><td>DOD_start、温度、电流、Qmax → DOD_fin、RM、FCC、RSOC</td><td>TRM 6.5；R5 <code>IT/Simulation</code>；SLUA450 §2.6</td></tr></tbody></table></div><p> 一个必须最先说清的是<strong>电流符号</strong>。<code>Current()</code> 在 TI 口径下是充电为正、放电为负；而电池端电压在放电时低于 OCV，所以正确的负载方程是 <code>Vcell = OCV + I × R</code>（I 为 TI 有符号电流）。若你习惯用“放电电流 I_dis 为正”，则同一件事写成 <code>Vcell = OCV − I_dis × R</code>。两种写法不能混：Ra 残差在 TI 口径下是 <code>R = (V − OCV) / I</code>，在放电正电流口径下是 <code>R = (OCV − V) / I_dis</code>，两者等价。本实现内部使用 TI 有符号电流，输出打印时把负载标成 <code>-2.0 A</code>、<code>-4.0 A</code> 表示放电。 </p><p> 还要说清状态的“时间箭头”：<code>DOD0</code> 是上一次有效 OCV 对应的化学位置，<code>PassedCharge</code> 是从那一刻起累计的放电电荷，因此 DOD 随放电增加、随充电减少；一旦拿到新的有效 OCV，DOD0 会被新锚点替换、PassedCharge 归零，这两件事必须成对发生，否则 DOD 会跳。参考实现不在 <code>try_qmax_update()</code> 内部偷偷改 DOD0 或 PassedCharge，只把它们作为调用方传入的锚点；原因是“学习是否发生”与“锚点是否更新”是两条事件线，强行耦合会让门禁不通过时也改变状态。真正固件里应由“有效 OCV 事件”更新 DOD0/PassedCharge，再由“Qmax/Ra 学习事件”读取它们；这两条事件在日志里应可分别看到。 </p><h2 id="二、单位与原始值-先把-2-15、2-16-和-0-1-k-放回原处" tabindex="-1">二、单位与原始值：先把 2^-15、2^-16 和 0.1 K 放回原处 <a class="header-anchor" href="#二、单位与原始值-先把-2-15、2-16-和-0-1-k-放回原处" aria-label="Permalink to &quot;二、单位与原始值：先把 2^-15、2^-16 和 0.1 K 放回原处&quot;">​</a></h2><p> 参考实现的参数直接来自 R5 BCFGX：OCVa/OCVb 各 40 点，R_b_hi/lo 各 15 点，Ra 每串 15 点；<code>ChemID=0x1210</code>、<code>FlatVoltMax=3812 mV</code>、<code>FlatVoltMin=3760 mV</code>、<code>Qmax=4400 mAh</code>、<code>DesignResistance=96 mΩ</code>、<code>ReferenceGrid=4</code>。这些表的原始单位最容易翻车，先把换算关系单列如下。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 参考实现用到的 R5 原始单位与换算（来源：zt_chem_flash、zt_ra_flash、zt_flash_priv）</caption><thead><tr><th>量</th><th>BCFGX 单位 / 默认</th><th>参考实现中的表示</th><th>换算例子</th></tr></thead><tbody><tr><td>OCVa</td><td>mV，40 点，4286 → 2938</td><td>mV；DOD 轴按 0–100% 均布（假设）</td><td>DOD 50% → 3830.0 mV（线性插值）</td></tr><tr><td>OCVb</td><td><code>2^-15 mV/0.1°C</code>，raw −1599 … 1831</td><td>换算成 mV/℃：raw ÷ 32768 × 10</td><td>1831 → 0.5588 mV/℃；−1599 → −0.4880 mV/℃</td></tr><tr><td>Ra</td><td>mΩ，25 ℃ 基准；本快照四串相同</td><td>mΩ；15 点插值</td><td>Ra[4]=96 mΩ，Ra[14]=658 mΩ</td></tr><tr><td>R_b_hi / R_b_lo</td><td><code>2^-16 / 0.1°C</code>，raw −179…−106 / −427…−292</td><td>℃⁻¹：raw ÷ 65536 × 10；T&lt;25 ℃ 用 lo，T≥25 ℃ 用 hi</td><td>−129 → −0.01968 ℃⁻¹；−351 → −0.05356 ℃⁻¹</td></tr><tr><td>Qmax / Ra 内部值</td><td>mAh / mΩ（整数）</td><td>float 仅做演示；C 移植见第 14 篇</td><td>Qmax 4400；ΔQ 4000 mAh</td></tr><tr><td>温度</td><td>0.1 K 在 BCFGX；本实现的夹具用 ℃</td><td>℃</td><td>2832 → 10.05 ℃；3132 → 40.05 ℃</td></tr></tbody></table></div><p><strong>DOD 轴是一个必须公开的假设。</strong>R5 的 <code>OCVa_00..39</code> 只存 40 个电压，不存对应 DOD 标签；不同 ChemID 的 OCV 表 DOD 轴由化学数据集定义。本实现为可重复实验，将这 40 点按 0–100% 均布（索引 0→DOD 0，索引 39→DOD 1）。这与既有 R5 分析所用的“40 点等距 DOD 演示假设”一致，但不能当作所有 ChemID 的真实轴；接固件时应由 ChemID 元数据或 TI 化学表生成器提供。文中所有“DOD≈…”均在这个假设下计算。 </p><h2 id="三、ocv-↔-dod-正算与反查都要可逆" tabindex="-1">三、OCV ↔ DOD：正算与反查都要可逆 <a class="header-anchor" href="#三、ocv-↔-dod-正算与反查都要可逆" aria-label="Permalink to &quot;三、OCV ↔ DOD：正算与反查都要可逆&quot;">​</a></h2><p> OCV 正算的公式是 <code>OCV(DOD,T)=OCVa(DOD)+OCVb(DOD)×(T−25)</code>，其中 OCVb 已按上表换算成 mV/℃。反查 DOD 时不能简单用最后一条；必须先在当前温度下把 40 个 OCVa 加上温度修正，得到单调递减的 <code>OCV(DOD,T)</code> 序列，再找相邻包围区间做线性插值。用 <code>dod_from_ocv(4000,25)</code> 得到约 25.87% DOD；若直接用 OCVa 的 4000 mV 去查，会得到略不同的结果，原因就是温度修正与表格形状。下面输出三个温度下的几个点，说明“同一 DOD 的温度漂移”与“同一电压反查 DOD 的移动”。 </p><pre><code>OCV@25C DOD 10/50/90%: [4149.8, 3830.0, 3681.2]
OCV@0C / 45C at DOD 50%: 3826.96 3832.43
inverse OCV 4000 mV @25C -&gt; DOD 25.87 %</code></pre><p> 这组数字也解释了为什么平坦区会伤害学习：OCV(DOD,T) 的局部斜率越小，相同的 1–2 mV 测量误差就对应越大的 ΔDOD 误差。OCVa 中段每格只差几 mV；10 mV 的 OCV 误差在中段可能带来数个百分点的 DOD 误差，而在两端只有约 1 个百分点。参考实现没有在这里隐藏误差：<code>dod_from_ocv()</code> 保留线性插值，误差分析留给调用方。 </p><h2 id="四、qmax-先过门禁-再谈数字" tabindex="-1">四、Qmax：先过门禁，再谈数字 <a class="header-anchor" href="#四、qmax-先过门禁-再谈数字" aria-label="Permalink to &quot;四、Qmax：先过门禁，再谈数字&quot;">​</a></h2><p> 代码实现 Qmax 的第一原则是<strong>门禁先于公式</strong>。本参考实现按 TRM 6.4.2 / 6.4.4 / 6.4.5 和 R5 <code>zt_flash_priv/QmaxUpdate</code> 的默认值，把一次常规 Qmax 尝试写成固定顺序：IT 使能（Update Status bit2=1）→ 温度在 10.05–40.05 ℃ → 两个 OCV 都不在平坦区 → 容量变化（|ΔQ|/Design Capacity）满足首次 90% 或常规 37% → 计算 <code>Qmax=|ΔQ|/|ΔDOD|</code>（ΔDOD 只是分母，TRM 并未再设一道 ΔDOD 百分比门）→ 按 <code>Qmax Delta=5%×DesignCapacity</code> 限幅、按 <code>Qmax Upper Bound=130%×DesignCapacity</code> 设上界、必须大于 0 → 非首次再按 <code>QmaxUpdate.Filter=96%</code> 做一阶平滑。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 参考实现里的 Qmax 门禁顺序与默认值（来源：TRM 6.4.2–6.4.5、R5 zt_flash_priv）</caption><thead><tr><th>顺序</th><th>条件</th><th>默认 / 推导</th><th>不满足时</th></tr></thead><tbody><tr><td>1</td><td>Gauging 使能</td><td>Update Status bit2 <code>Enable</code></td><td>不尝试</td></tr><tr><td>2</td><td>温度窗口</td><td><code>TempMin=2832</code>（10.05 ℃）、<code>TempMax=3132</code>（40.05 ℃）</td><td>拒绝并保留旧 Qmax</td></tr><tr><td>3</td><td>不在平坦区</td><td><code>FlatVoltMin=3760</code>、<code>FlatVoltMax=3812</code>；OCVFR 时等待 48 h</td><td>拒绝</td></tr><tr><td>4</td><td>容量变化</td><td>首次 90% Design、之后 37% Design（|ΔQ|/Design）；ΔDOD 只作分母，需 &gt;0</td><td>拒绝；“没学”通常是这里</td></tr><tr><td>5</td><td>计算</td><td><code>Qmax=ΔQ/ΔDOD</code>；ΔQ 取正、DOD 用两次合格 OCV 锚点</td><td>—</td></tr><tr><td>6</td><td>边界</td><td>单次改动 ≤ <code>5%×Design=220 mAh</code>；绝对值 ≤ <code>130%×Design=5720 mAh</code>；&gt;0</td><td>限幅/拒绝（TRM 6.4.5）</td></tr><tr><td>7</td><td>平滑</td><td>非首次：<code>Filter=96%</code> 作为新值权重（工程假设，需固件确认）</td><td>—</td></tr></tbody></table></div><p> 参考代码演示了三种结果：首次只放了 1800 mAh（40.9% Design）→ 被首次 90% 门禁拒绝；首次放 4000 mAh（90.9% Design、ΔDOD 95.2%）→ 通过，实测 Qmax=4200 mAh；现场再放 1800 mAh（40.9% Design、ΔDOD 43.9%）且旧 Qmax=4200 → 通过，测得 4100，经 96% 平滑得到 <code>4200+0.96×(4100−4200)=4104</code>；45 ℃ 时同一次尝试被温度门禁拒绝。注意：这里的“96% 新值权重”是对 <code>QmaxUpdate.Filter=96</code> 的参考解读，TRM 没有给出完整一阶滤波公式；量产要实现时必须与 TI 固件版本、原厂工具结果对照。 </p><p><strong>Fast Qmax 不在这段常规门禁里。</strong>R5 的 Fast Qmax 允许“一个 OCV + 放电到 RSOC&lt;10%”完成更新，并由 <code>FAST_QMAX_LRN</code>（学习阶段）/<code>FAST_QMAX_FLD</code>（现场）使能；<code>FastQmaxStartDodPercent=85</code>、<code>End=90</code>、<code>MinDataPoints=3</code>、<code>FastQmaxFilter=192</code> 是数据窗口字段。这个分支在 06 篇展开，Python 参考核心未把它强行塞进常规门禁，避免把“不同算法路径”混成一条。 </p><h2 id="五、ra-的温度归一化、更新与-rscale" tabindex="-1">五、Ra 的温度归一化、更新与 RScale <a class="header-anchor" href="#五、ra-的温度归一化、更新与-rscale" aria-label="Permalink to &quot;五、Ra 的温度归一化、更新与 RScale&quot;">​</a></h2><p> 本实现用 <code>ra_at(DOD,T)=Ra(DOD)×exp(Rb(DOD)×(T−25))</code>；<code>Rb</code> 用 <code>2^-16/0.1℃</code> 换算成 ℃⁻¹，<code>T&lt;25 ℃</code> 选 <code>R_b_lo</code>、<code>T≥25 ℃</code> 选 <code>R_b_hi</code>。用 44.4% DOD 的 <code>Ra=96 mΩ</code> 做例：25 ℃ 为 96，0 ℃ 被拉到 241.7 mΩ，45 ℃ 降到 66.8 mΩ；同一张表在低温下对负载压降的放大远大于线性直觉，这也是“低温末端不能拿常温 Ra 估”的根源。R5 的 Ra 是 25 ℃ 基准（研讨会明确 Ra 25 ℃），旧 SLUA450 的 0 ℃ 归一化与 <code>2^-10 Ω</code> 不能直接套用；换算必须连同参考温度、单位与 R_b 定义一起迁移。 </p><p> 更新一个格点时，参考实现按 <code>R=(V−OCV)/I</code>（TI 电流口径）得到当前温度下的实测电阻，先除以 <code>exp(Rb×ΔT)</code> 归一化到 25 ℃，再以 <code>Ra Filter=80%</code> 做一阶滤波：<code>new = old + 0.8×(Ra25−old)</code>；然后按 <code>Ra Max Delta=15%</code> 限制单次变化，并把 <code>new/old</code> 作为 RScale 应用到更高 DOD 的格点（对应 <code>DOD_RSCALE_EN=1</code> 的“只向高 DOD 应用”）。示例中真实 Ra=120 mΩ、旧 Ra[4]=96，测得的 R 正是 120；滤波后 110.4（+15%，被上限截住），RScale=1.15，于是 Ra[5]=88.55、Ra[6]=110.4。注意：<code>Ra Max Delta</code> 在 TRM 中的精确语义、正/负方向与 Ra 双表写回协议，需要固件核对；本例展示的是可实现的参考流程，不是 TI 原码。 </p><pre><code>== Ra update + RScale (grid 4; measured true R=120 mOhm at 25 C) ==
R_meas 120.0 -&gt; Ra25 120.0 filtered 110.4 scale 1.15
Ra[4..6] after RScale: [110.4, 88.55, 110.4]</code></pre><p> 为什么只更新到“更高 DOD”？TRM 6.4.8 说明：<code>DOD_RSCALE_EN=1</code> 时 RScale 只作用于计算点之上的 DOD，避免在更低 DOD 的仿真中过早终止；这也是 <code>RFACTSTEP</code> 限制（old/new &gt; 3 时只允许按 3 更新一次）与 <code>RaMaxDelta</code> 的工程背景。参考实现提供了可替换的 <code>propagate_rscale</code> 与滤波/限幅入口，实际固件应按 R5 的双表 flag（0xFF55/0xFFFF）与写入寿命约束替换写回流程。 </p><h2 id="六、电压仿真-4s、2-a-与-4-a-为什么-fcc-不同" tabindex="-1">六、电压仿真：4S、2 A 与 4 A 为什么 FCC 不同 <a class="header-anchor" href="#六、电压仿真-4s、2-a-与-4-a-为什么-fcc-不同" aria-label="Permalink to &quot;六、电压仿真：4S、2 A 与 4 A 为什么 FCC 不同&quot;">​</a></h2><p> 仿真从 <code>DOD_start</code> 开始，每步增加 <code>Qinc=4.0%</code>（R5 <code>Simulation Qinc=40×0.1%</code>），最多 30 次；每步算 <code>Vcell=OCV(DOD,T)+I×R(DOD,T)</code>，与 <code>TermVoltage/4=2250 mV</code>（本模板 <code>TermVoltage=9000 mV</code>）比较；首次越过时在两点间线性插值得到 <code>DOD_fin</code>。剩余容量 <code>RM=(DOD_fin−DOD_start)×Qmax</code>；<code>FCC</code> 用从 0 到 <code>DOD_fin</code> 的同一截止条件折成 mAh；<code>RSOC=RM/FCC</code>；本演示 <code>ReserveCap=0</code>，<code>LoadSelect=7</code> 对应的负载以 <code>-2.0 A</code> 与 <code>-4.0 A</code> 手输代替，演示恒流模式。 </p><pre><code>== Voltage simulation: 4S / 25C / Qmax 4400 ==
load -2.0 A: DOD_end 100.00%  RM 3960 mAh  FCC 4400 mAh  RSOC 90.0%  iter 23
load -4.0 A: DOD_end 98.32%  RM 3886 mAh  FCC 4326 mAh  RSOC 89.8%  iter 23</code></pre><p> 两个负载的结果不同是有意的：4 A 下 IR 抬升更早把端电压压到 2.25 V/串，<code>DOD_fin</code> 只有 98.32%，因此 <code>FCC</code> 从 4400 降到 4326 mAh；而 <code>RM</code> 取决于同样从 10% 起放，所以 RSOC 差异不大（90.0% vs 89.8%）。这正是 <code>FCC</code> 与 <code>Qmax</code> 的区别：<code>Qmax</code> 是化学容量，<code>FCC</code> 是当前温度/负载/截止条件下的可用容量；把 FCC 当作 Qmax 去学习，会把负载和温度的影响错误地写进化学容量。另请注意，2 A 时 <code>DOD_fin</code> 达到了 100%，因为本模板的 9000 mV/4S 截止非常低（2.25 V/串），实际 4S 包应按电芯规格重设 <code>TermVoltage</code>；这是默认模板不能直接量产的又一个例子。 </p><h2 id="七、完整脚本与运行输出" tabindex="-1">七、完整脚本与运行输出 <a class="header-anchor" href="#七、完整脚本与运行输出" aria-label="Permalink to &quot;七、完整脚本与运行输出&quot;">​</a></h2><p> 下面是从零可运行的完整参考核心（仅依赖 Python 标准库）；同一份文件也已放在站内下载：<a href="/downloads/it_reference.py">it_reference.py</a>。脚本内嵌的是 R5 默认表，不读取 \`.tmp\`；如果你要换 ChemID，只需替换 <code>OCVA/OCVB/RB_HI/RB_LO/RA0</code> 并确认 DOD 轴。 </p><pre><code>&quot;&quot;&quot;TI Impedance Track reference core for BQ40Z50-R5 (教学参考实现, 非 TI 源码).

Data from the user-provided BQ40Z50-R5 v5.05 build 96 BCFGX snapshot:
OCVa/OCVb 40 points, R_b_hi/lo 15 points, Ra cell0 15 points, ChemID 0x1210.
Only tables and public-document rules are claimed; smoothing/filters/thermal
assumptions are marked and must be verified against firmware + bench data.
&quot;&quot;&quot;
from dataclasses import dataclass, field
from math import exp

# ---- R5 defaults (BQ40Z50-R5 snapshot, 2024-11-19) -------------------------
DESIGN_CAPACITY_MAH = 4400
DESIGN_VOLTAGE_MV = 14400
QMAX_INIT = 4400
DESIGN_RESISTANCE_MOHM = 96
FLAT_VOLT_MIN_MV = 3760
FLAT_VOLT_MAX_MV = 3812
CELLS = 4
QINC = 0.04                 # Simulation Qinc = 40 x 0.1% = 4.0%
MAX_SIM_ITER = 30
TERM_VOLTAGE_MV = 9000      # snapshot template: 2.25 V/cell for 4S
TERM_MIN_CELL_MV = 2800
LOAD_SELECT = 7
LOAD_MODE = 0               # constant current
RESERVE_CAP_MAH = 0
RA_FILTER = 0.80            # Ra Filter = 800 x 0.1% = 80% new value
RA_MAX_DELTA = 0.15         # per update (Ra Max Delta = 15%)
QMAX_DELTA = 0.05           # of Design Capacity per update
QMAX_UPPER = 1.30           # of Design Capacity
QMAX_FILTER = 0.96          # assumption: 96% new weight when status is not first
TEMP_MIN_C = 10.05          # 2832 x 0.1 K
TEMP_MAX_C = 40.05          # 3132 x 0.1 K
MIN_DELTA_DOD = 0.37
FIRST_MIN_DELTA_DOD = 0.90
INTERCONNECT_MOHM = 0.0

OCV_DOD = [i / 39 for i in range(40)]  # working assumption: 0..1 evenly spaced
OCVA = [
        4286, 4244, 4205, 4175, 4147, 4121, 4096, 4070, 4047, 4025,
        4002, 3980, 3959, 3940, 3920, 3900, 3883, 3865, 3850, 3836,
        3824, 3814, 3805, 3796, 3790, 3785, 3780, 3778, 3772, 3765,
        3759, 3747, 3734, 3718, 3694, 3683, 3665, 3610, 3450, 2938,
]
OCVB = [
        337, 394, 393, 484, 475, 429, 377, 522, 498, 401,
        711, 949, 1236, 1346, 1668, 1831, 1540, 1237, 589, 491,
        306, 314, 309, 427, 364, 267, 310, -74, -686, -1113,
        -1537, -1391, -1291, -1287, -514, -455, 288, -552, -1599, 1437,
]
RB_HI = [-129, -117, -133, -155, -119, -123, -148, -145, -123, -117,
         -106, -128, -157, -125, -179]
RB_LO = [-351, -333, -315, -224, -242, -306, -273, -313, -323, -337,
         -349, -368, -401, -427, -292]
RA_GRID = [0, 11.1, 22.2, 33.3, 44.4, 55.5, 66.6, 77.7,
           81.0, 84.3, 87.6, 90.9, 94.2, 97.5, 100.0]
RA0 = [67, 71, 83, 110, 96, 77, 96, 86, 84, 82, 81, 92, 103, 123, 658]


def interp(x, xs, ys):
    &quot;&quot;&quot;Piecewise-linear interpolation; clamp outside the table.&quot;&quot;&quot;
    if x &lt;= xs[0]:
        return ys[0]
    if x &gt;= xs[-1]:
        return ys[-1]
    for i in range(1, len(xs)):
        if x &lt;= xs[i]:
            f = (x - xs[i - 1]) / (xs[i] - xs[i - 1])
            return ys[i - 1] + f * (ys[i] - ys[i - 1])
    return ys[-1]


def _grid_dod():
    return [v / 100.0 for v in RA_GRID]


def ra_at(dod, temp_c, cell=0):
    &quot;&quot;&quot;R5 Ra(T) in mOhm. Ra table is at 25 C; T&lt;25 uses R_b_lo, else R_b_hi.&quot;&quot;&quot;
    dod = min(1.0, max(0.0, dod))
    grid = _grid_dod()
    base = interp(dod, grid, RA0)          # all four cells are equal in snapshot
    rb = interp(dod, grid, RB_LO if temp_c &lt; 25 else RB_HI)
    return base * exp((rb / 65536.0 * 10.0) * (temp_c - 25.0))


def ocv_at(dod, temp_c):
    &quot;&quot;&quot;OCV(DOD,T) in mV; OCVb unit is 2^-15 mV per 0.1 C.&quot;&quot;&quot;
    dod = min(1.0, max(0.0, dod))
    a = interp(dod, OCV_DOD, OCVA)
    b = interp(dod, OCV_DOD, OCVB)
    return a + (b / 32768.0 * 10.0) * (temp_c - 25.0)


def dod_from_ocv(voltage_mv, temp_c):
    &quot;&quot;&quot;Invert OCV(DOD,T); assumes a monotonic OCVa table (ChemID 0x1210).&quot;&quot;&quot;
    vals = [ocv_at(d, temp_c) for d in OCV_DOD]
    if voltage_mv &gt;= vals[0]:
        return 0.0
    if voltage_mv &lt;= vals[-1]:
        return 1.0
    for i in range(1, len(vals)):
        if vals[i] &lt;= voltage_mv &lt;= vals[i - 1]:
            f = (vals[i - 1] - voltage_mv) / (vals[i - 1] - vals[i])
            return OCV_DOD[i - 1] + f * (OCV_DOD[i] - OCV_DOD[i - 1])
    return 1.0


def cell_voltage(dod, temp_c, current_a, interconnect_mohm=INTERCONNECT_MOHM):
    &quot;&quot;&quot;V_cell in mV with TI current sign (charge +, discharge -).

    V = OCV + I*R: a negative discharge current lowers the terminal voltage.
    &quot;&quot;&quot;
    r = ra_at(dod, temp_c) + interconnect_mohm
    return ocv_at(dod, temp_c) + current_a * r


@dataclass
class QmaxResult:
    accepted: bool
    reason: str
    measured: float = 0.0
    new_qmax: float = 0.0


def try_qmax_update(dod0, dod1, charge_mah, temp_c, update_status=0x04,
                    flat_ocv=False, design_capacity=DESIGN_CAPACITY_MAH,
                    old_qmax=QMAX_INIT):
    &quot;&quot;&quot;Apply the R5-style gate sequence for a conventional Qmax update.

    dod0/dod1 are chemical DOD at the two qualified OCV anchors (0..1);
    charge_mah is the absolute charge passed between them. update_status is
    the R5 State.learned.status value (bit2 Enable, bits1..0 update, bit3 field).
    &quot;&quot;&quot;
    if not (update_status &amp; 0x04):
        return QmaxResult(False, &quot;IT disabled (Enable=0)&quot;)
    if temp_c &lt; TEMP_MIN_C or temp_c &gt; TEMP_MAX_C:
        return QmaxResult(False, f&quot;temperature outside {TEMP_MIN_C:.2f}..{TEMP_MAX_C:.2f} C&quot;)
    if flat_ocv:
        return QmaxResult(False, &quot;OCV inside FlatVoltMin..FlatVoltMax&quot;)
    delta = abs(dod1 - dod0)
    first = (update_status &amp; 0x03) == 0
    need = FIRST_MIN_DELTA_DOD if first else MIN_DELTA_DOD
    # TRM 6.4.2 gates on &quot;capacity change&quot; (|PassedCharge| / DesignCapacity).
    # |delta DOD| is only the denominator of Qmax = |dQ| / |dDOD|; it is not a
    # second percentage gate. Reference adds only a delta &gt; 0 sanity check.
    change_pct = abs(charge_mah) / design_capacity
    if change_pct &lt; need:
        return QmaxResult(False, f&quot;delta capacity {change_pct:.1%} &lt; {&#39;first&#39; if first else &#39;normal&#39;} gate {need:.0%} of design&quot;)
    if delta &lt;= 0:
        return QmaxResult(False, &quot;delta DOD must be &gt; 0&quot;)
    measured = abs(charge_mah) / delta
    old = old_qmax
    cap = QMAX_DELTA * design_capacity
    q = min(max(measured, old - cap), old + cap)
    q = min(q, QMAX_UPPER * design_capacity)
    if q &lt;= 0:
        return QmaxResult(False, &quot;Qmax &lt;= 0 after bounds&quot;)
    if not first:
        q = old + QMAX_FILTER * (q - old)
    return QmaxResult(True, f&quot;accepted; measured={measured:.1f}; deltaDOD={delta:.1%}&quot;, measured, q)


@dataclass
class ITState:
    qmax: float = QMAX_INIT
    qmax_pack: float = QMAX_INIT
    ra0: list = field(default_factory=lambda: list(RA0))
    update_status: int = 0x04
    rscale: float = 1.0
    mode: str = &quot;RELAX&quot;
    dod0: float = 0.0
    passed_charge_mah: float = 0.0


def apply_ra_update(state, grid_index, r_measured_mohm, temp_c,
                    filter_alpha=RA_FILTER, propagate_rscale=True):
    &quot;&quot;&quot;Update one Ra grid point from R=(OCV-V)/I, normalized to 25 C.

    r_measured_mohm is the un-normalized resistance at temp_c. Returns a dict
    with old/new/filtered/RScale; does not mutate if rejected.
    &quot;&quot;&quot;
    if grid_index &lt; 0 or grid_index &gt; 14:
        raise ValueError(&quot;grid_index 0..14&quot;)
    if r_measured_mohm &lt;= 0:
        return {&quot;ok&quot;: False, &quot;reason&quot;: &quot;negative/nonpositive Ra&quot;}
    grid = _grid_dod()
    dod = grid[grid_index]
    rb = interp(dod, grid, RB_LO if temp_c &lt; 25 else RB_HI)
    ra25 = r_measured_mohm / exp((rb / 65536.0 * 10.0) * (temp_c - 25.0))
    old = state.ra0[grid_index]
    blended = old + filter_alpha * (ra25 - old)
    # R5 Ra Max Delta=15%; a single update may not move outside this band.
    blended = min(max(blended, old * (1 - RA_MAX_DELTA)), old * (1 + RA_MAX_DELTA))
    scale = blended / old
    state.ra0[grid_index] = blended
    if propagate_rscale:
        for j in range(grid_index + 1, 15):
            state.ra0[j] = min(32767.0, state.ra0[j] * scale)
    state.rscale = scale
    return {&quot;ok&quot;: True, &quot;old&quot;: old, &quot;ra25&quot;: ra25, &quot;new&quot;: blended, &quot;scale&quot;: scale}


def simulate(dod_start, temp_c, load_current_a, cells=CELLS,
             qmax=QMAX_INIT, qinc=QINC, max_iter=MAX_SIM_ITER,
             term_voltage_mv=TERM_VOLTAGE_MV, term_min_cell_mv=TERM_MIN_CELL_MV,
             cell_term=False):
    &quot;&quot;&quot;Constant-current voltage simulation to termination (mAh, mV).&quot;&quot;&quot;
    dod = dod_start
    points = []
    for k in range(max_iter + 1):
        v_cell = cell_voltage(dod, temp_c, load_current_a)
        v_term = term_min_cell_mv if cell_term else term_voltage_mv / cells
        points.append((dod, v_cell * cells, v_cell))
        if v_cell &lt;= v_term:
            break
        dod = dod + qinc
        if dod &gt; 1.0 and v_cell &gt; v_term:
            # keep iterating beyond 100% only to expose a broken model/load
            pass
    # interpolate the crossing between last two points (if crossed)
    fin = points[-1][0]
    if len(points) &gt;= 2:
        d0, _, v0 = points[-2]
        d1, _, v1 = points[-1]
        vterm = term_min_cell_mv if cell_term else term_voltage_mv / cells
        if v1 &lt;= vterm &lt; v0:
            fin = d0 + (v0 - vterm) / (v0 - v1) * (d1 - d0)
        elif points[-1][2] &lt;= vterm:
            fin = points[-1][0]
    fin = min(fin, 1.0)
    rm = max(0.0, (fin - dod_start) * qmax - RESERVE_CAP_MAH)
    fcc = max(0.0, fin * qmax - RESERVE_CAP_MAH)
    rsoc = 100.0 * rm / fcc if fcc else 0.0
    return dict(dod_start=dod_start, dod_end=fin, rm=rm, fcc=fcc, rsoc=rsoc,
                iterations=len(points) - 1, points=points)


if __name__ == &quot;__main__&quot;:
    print(&quot;== R5 default tables ==&quot;)
    print(&quot;OCV@25C DOD 10/50/90%:&quot;, [round(ocv_at(d, 25), 1) for d in (0.10, 0.50, 0.90)])
    print(&quot;OCV@0C / 45C at DOD 50%:&quot;, round(ocv_at(0.5, 0), 2), round(ocv_at(0.5, 45), 2))
    print(&quot;Ra@25C grid 4/11/14:&quot;, [round(ra_at(RA_GRID[i] / 100, 25), 1) for i in (4, 11, 14)])
    print(&quot;Ra@0C,45C at DOD 44.4%:&quot;, round(ra_at(0.444, 0), 1), round(ra_at(0.444, 45), 1))
    print(&quot;inverse OCV 4000 mV @25C -&gt; DOD&quot;, round(dod_from_ocv(4000, 25) * 100, 2), &quot;%&quot;)

    print(&quot;\\n== Qmax gate examples (true Qmax 4200, old 4400) ==&quot;)
    d1 = dod_from_ocv(ocv_at(0.05, 25), 25)
    d2 = 0.05 + 1800.0 / 4200.0
    r = try_qmax_update(d1, d2, 1800, 25, update_status=0x04)
    print(&quot;first cycle, 1800 mAh:&quot;, r.accepted, r.reason)
    d3 = 0.05 + 4000.0 / 4200.0
    r = try_qmax_update(d1, d3, 4000, 25, update_status=0x04)
    print(&quot;first cycle, 4000 mAh:&quot;, r.accepted, r.reason, &quot;-&gt; Qmax&quot;, round(r.new_qmax, 1))
    d4 = 0.05 + 1800.0 / 4100.0
    r = try_qmax_update(d1, d4, 1800, 25, update_status=0x05, old_qmax=4200)
    print(&quot;field cycle, 1800 mAh:&quot;, r.accepted, r.reason, &quot;-&gt; Qmax&quot;, round(r.new_qmax, 1))
    r = try_qmax_update(d1, d2, 1800, 45, update_status=0x05, old_qmax=4200)
    print(&quot;field cycle at 45 C:&quot;, r.accepted, r.reason)

    print(&quot;\\n== Ra update + RScale (grid 4; measured true R=120 mOhm at 25 C) ==&quot;)
    st = ITState()
    dod = RA_GRID[4] / 100
    true_r = 120.0
    v_meas = ocv_at(dod, 25) + (-2.0) * true_r
    r_meas = (v_meas - ocv_at(dod, 25)) / (-2.0)
    res = apply_ra_update(st, 4, r_meas, 25)
    print(&quot;R_meas&quot;, round(r_meas, 2), &quot;-&gt; Ra25&quot;, round(res[&quot;ra25&quot;], 2),
          &quot;filtered&quot;, round(res[&quot;new&quot;], 2), &quot;scale&quot;, round(res[&quot;scale&quot;], 3))
    print(&quot;Ra[4..6] after RScale:&quot;, [round(st.ra0[i], 2) for i in (4, 5, 6)])

    print(&quot;\\n== Voltage simulation: 4S / 25C / Qmax 4400 ==&quot;)
    for load in (-2.0, -4.0):
        s = simulate(0.10, 25, load)
        print(f&quot;load {load:.1f} A: DOD_end {s[&#39;dod_end&#39;]*100:.2f}%  RM {s[&#39;rm&#39;]:.0f} mAh  &quot;
              f&quot;FCC {s[&#39;fcc&#39;]:.0f} mAh  RSOC {s[&#39;rsoc&#39;]:.1f}%  iter {s[&#39;iterations&#39;]}&quot;)
</code></pre><p>实际运行输出（2026-12-26，Python 3.12，Windows；命令：<code>python it_reference.py</code>）：</p><pre><code>== R5 default tables ==
OCV@25C DOD 10/50/90%: [4149.8, 3830.0, 3681.2]
OCV@0C / 45C at DOD 50%: 3826.96 3832.43
Ra@25C grid 4/11/14: [96.0, 92.0, 658.0]
Ra@0C,45C at DOD 44.4%: 241.7 66.8
inverse OCV 4000 mV @25C -&gt; DOD 25.87 %

== Qmax gate examples (true Qmax 4200, old 4400) ==
first cycle, 1800 mAh: False delta capacity 40.9% &lt; first gate 90% of design
first cycle, 4000 mAh: True accepted; measured=4200.0; deltaDOD=95.2% -&gt; Qmax 4200.0
field cycle, 1800 mAh: True accepted; measured=4100.0; deltaDOD=43.9% -&gt; Qmax 4104.0
field cycle at 45 C: False temperature outside 10.05..40.05 C

== Ra update + RScale (grid 4; measured true R=120 mOhm at 25 C) ==
R_meas 120.0 -&gt; Ra25 120.0 filtered 110.4 scale 1.15
Ra[4..6] after RScale: [110.4, 88.55, 110.4]

== Voltage simulation: 4S / 25C / Qmax 4400 ==
load -2.0 A: DOD_end 100.00%  RM 3960 mAh  FCC 4400 mAh  RSOC 90.0%  iter 23
load -4.0 A: DOD_end 98.32%  RM 3886 mAh  FCC 4326 mAh  RSOC 89.8%  iter 23</code></pre><h2 id="八、参考实现刻意没做什么" tabindex="-1">八、参考实现刻意没做什么 <a class="header-anchor" href="#八、参考实现刻意没做什么" aria-label="Permalink to &quot;八、参考实现刻意没做什么&quot;">​</a></h2><ol class="steps"><li><strong>没有实现 TI 的热模型与 AMB_PRED。</strong>示例固定 25 ℃；<code>Ra</code> 温度模型、<code>Thermal Constraints</code> 与 <code>lastrun.thermal</code> 的 k/a 更新留给第 07/09/11 篇，避免把未公开的滤波参数写进核心。</li><li><strong>没有把 Fast Qmax / FOCV / LFP_RELAX 合进常规门禁。</strong>它们改变的是“何时允许 OCV/Qmax”的路径；第 04/06 篇分开说明，代码保持可组合。</li><li><strong>没有实现 DOD0EW、SMOOTH、EDV_CONV 的精确权重。</strong>这些涉及 R5 固件内部权重与时间常数；第 11 篇给出配置与行为，实现时应保留可替换钩子。</li><li><strong>没有模拟 15 点 Ra 的逐格更新节奏与双表 flag 写回。</strong>示例只更新网格 4 并演示 RScale；第 08 篇与第 14 篇说明 TRM/SLUA450 的 11.1%/3.3% 节奏、<code>Ra Filter</code>、<code>RaMaxDelta</code>、<code>RFACTSTEP</code> 与掉电安全。</li><li><strong>没有把 Qmax 的平滑权重当成 TI 事实。</strong><code>QMAX_FILTER=0.96</code> 是对 <code>Filter=96</code> 的工程解读；TRM 未给出完整一阶权重公式，量产需与固件/台架数据对齐。</li><li><strong>没有测过真实电芯。</strong>所有输出是 R5 默认表的代数结果与构造工况；OCV 表 DOD 轴为演示假设，不能据此回归真实项目精度。</li></ol><h2 id="九、把参考核心接到产品-六步与六个扩展点" tabindex="-1">九、把参考核心接到产品：六步与六个扩展点 <a class="header-anchor" href="#九、把参考核心接到产品-六步与六个扩展点" aria-label="Permalink to &quot;九、把参考核心接到产品：六步与六个扩展点&quot;">​</a></h2><p> 这份 Python 实现可以当作“可执行规格”使用，但不要把它直接复制成量产固件。推荐的接法是把纯函数与状态机分开移植：先把本文件的 <code>ocv_at / dod_from_ocv / ra_at / try_qmax_update / simulate</code> 作为单元测试基准，再按第 14 篇的 C 分层替换驱动、持久化和任务调度。六步顺序是：<strong>① 固定 ChemID 与 DOD 轴</strong>（用目标化学表替换 40 点假设）；<strong>② 替换 R5 配置</strong>（DesignCapacity、TermVoltage、TempMin/Max、Ra 表、Qmax 初始值）；<strong>③ 接采样</strong>（电流积分、温度选择、OCV 滤波、模式计时）；<strong>④ 接门禁</strong>（按 06/08 篇补齐 Fast Qmax、FOCV、DOD0EW、SMOOTH、热模型）；<strong>⑤ 接持久化</strong>（Ra 双表、CRC、UpdateStatus 写入顺序，见第 14 篇）；<strong>⑥ 接验证</strong>（单元测试、台架学习循环、HIL 与量产读回，见第 17 篇）。每一步都应保留本文件对应函数作为黄金参考，避免“改完固件后不知道哪一步偏了”。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 参考核心的六个扩展点：现状、量产替换与验收信号（来源：本实现设计 + R5 文档边界）</caption><thead><tr><th>扩展点</th><th>参考实现现状</th><th>量产应替换/补齐</th><th>验收信号</th></tr></thead><tbody><tr><td>化学表 / DOD 轴</td><td>ChemID 0x1210、40 点均布 DOD 假设</td><td>目标 ChemID 的 OCV 轴、OCVa/OCVb、FlatVolt、R_b、Ra</td><td>OCV→DOD→OCV 回环误差；平坦区边界</td></tr><tr><td>热模型 / 温度</td><td>固定 25 ℃；不预测未来温度</td><td><code>therm_k/a</code>、AMB_PRED、SOH Temp、TS1..4 选择、热饱和</td><td>放电末段温度轨迹、仿真电压误差</td></tr><tr><td>Fast Qmax / FOCV</td><td>只实现常规 Qmax 门禁</td><td>Fast Qmax 分支、FOCV 的 Active/Transient/Measure、LFP_RELAX</td><td>0x06→0x0E 路径、10% RSOC 边界</td></tr><tr><td>DOD0EW / 平滑</td><td>不实现精确加权与平滑</td><td>DOD0 误差权重、RELAX/CHG100/DSG0 平滑、RSOC_CONV</td><td>静置前后 RSOC 跳变、0% 提前/延后</td></tr><tr><td>Ra 双表 / 持久化</td><td>只更新内存中的单点并演示 RScale</td><td>15 格点节奏、双表 flag、CRC/签名、掉电恢复</td><td>掉电注入后 Qmax/Ra 不丢、不混表</td></tr><tr><td>调度与保护</td><td>函数式 Demo，无 RTOS/中断</td><td>1 s tick、事件任务、看门狗、写电压与时序保护</td><td>最长任务耗时、ISR 不写 Flash</td></tr></tbody></table></div><p> 另一个实用建议是给参考核心加“可重放日志”：每次调用 <code>try_qmax_update</code> 或 <code>apply_ra_update</code> 时，记下输入（DOD0/DOD1、ΔQ、温度、UpdateStatus）、输出（accepted/reason、Qmax、Ra、RScale）和版本号。这样现场出现“学了但不对”时，可以把 BCFGX/日志回放到 Python 核心，逐字段定位是输入门禁、滤波还是写入顺序的问题。不要把只读的 <code>DesignResistance</code>、化学表或 Ra flag 当“调参旋钮”；它们应是化学表/产线/固件的结果，而不是每轮实验的变量。 </p><h2 id="十、三个用来审代码的数字" tabindex="-1">十、三个用来审代码的数字 <a class="header-anchor" href="#十、三个用来审代码的数字" aria-label="Permalink to &quot;十、三个用来审代码的数字&quot;">​</a></h2><p> 一段参考实现是否值得信任，先看它能否复算出与文档/既有分析一致的数字。本参考核心运行后有三个可直接核对的结果：第一，<code>FlatVoltMax=3812 mV</code> 在 25 ℃ 下对应约 54.42% DOD，<code>FlatVoltMin=3760 mV</code> 对应约 76.50% DOD，平台段宽约 22.1 个百分点。也就是说，如果两个 OCV 锚点中有一个落在 54.4–76.5% DOD，即使其他门禁全过，常规 Qmax 学习也应被拒收；这个结论与第 03 篇的敏感度分析一致，但在代码里必须由 <code>flat_ocv</code> 或直接查 <code>OCVFR</code> 状态实现，不能只写注释。第二，<code>Ra[0]=67 mΩ</code> 在 0 ℃ 被 <code>R_b_lo</code> 拉到约 255.6 mΩ，<code>Ra[14]=658 mΩ</code> 在同温度被拉到约 2004.4 mΩ；而在 45 ℃ 分别只有约 45.2 与 381.1 mΩ。这组数字可以快速验证 C 代码的 <code>R_b_lo/R_b_hi</code> 选择是否写反：若 0 ℃ 的末端只有几百 mΩ，通常是把 <code>R_b_hi</code> 用错或漏了 <code>×10/65536</code>。第三，DOD 50% 的 OCV 在 25 ℃ 是 3830.0 mV，而温度拉到 0/45 ℃ 分别约 3826.96/3832.43 mV——该点的 OCVb 约 +0.12 mV/℃，温度修正仍生效，只是幅度小；因此不能用“单点小温差”判断全表温度修正是否生效，必须看 OCVb 变化大的低/高 DOD 点。 </p><div class="table-wrap"><table class="data"><caption>表 5 · 参考核心可复算的边界数字（25 ℃ DOD 轴 40 点均布假设；Ra 为 cell0）</caption><thead><tr><th>检查项</th><th>输入</th><th>参考输出</th><th>若不一致先查</th></tr></thead><tbody><tr><td>平坦区 DOD 边界</td><td>OCV=3812 / 3760 mV，T=25 ℃</td><td>约 54.42% / 76.50% DOD</td><td>OCVa 表、DOD 轴、插值方向</td></tr><tr><td>末端 Ra 温度放大</td><td>Ra[14]=658 mΩ；T=0/45 ℃</td><td>约 2004.4 / 381.1 mΩ</td><td>R_b_lo/hi 选择、2^-16×10 换算</td></tr><tr><td>中段 Ra 温度放大</td><td>Ra[4]=96 mΩ；T=0/25/45 ℃</td><td>约 241.7 / 96.0 / 66.8 mΩ</td><td>R_b 插值、指数符号、参考温度 25 ℃</td></tr><tr><td>OCV 反查</td><td>4000 mV，T=25 ℃</td><td>DOD≈25.87%</td><td>OCVa/OCVb 温度修正、单调区间</td></tr><tr><td>4S 仿真 FCC（示例）</td><td>TermVoltage 9000 mV；-4 A；25 ℃</td><td>DOD_end≈98.32%，FCC≈4326 mAh</td><td>电流符号、Ra 温度、步长与终止插值</td></tr></tbody></table></div><p> 这些数字不是“先写文章再编结果”，而是脚本运行后的输出；你可以修改 <code>OCV_DOD</code>、<code>OCVB</code>、<code>RB_LO</code> 或 <code>TERM_VOLTAGE_MV</code>，观察哪一项先变，从而确认代码与模型的关系。也正因为这些数字依赖 DOD 轴与温度选择，文中反复强调：先确认假设，再看输出；否则一份参考实现会以很自信的语气给出错误结论。 </p><p> 当参考核心与目标固件出现差异时，按“表 → 单位 → 符号 → 更新时机 → 门禁顺序 → 边界”的顺序定位：先确认两边用的是同一版 OCV/Ra/Qmax 表与同一 DOD 轴，再确认 0.1 K、2^-15、2^-16 与电流符号，随后核对 DOD0/PassedCharge 何时更新、Qmax/Ra 门禁的先后与限幅、最后才看浮点/定点舍入。把这套顺序写进调试记录，比“再跑一次看看”更容易收敛。 </p><div class="callout warn"><div class="c-ico" aria-hidden="true">⚠</div><div class="c-body"><span class="c-title">把参考核心接到产品之前，先过三关</span><p><strong>① 替换表：</strong>用目标 ChemID 的 OCV/OCVb/Rb/Ra 与真实 DOD 轴，核对 <code>DesignCapacity</code>、<code>Qmax</code>、<code>TermVoltage</code>、<code>TermMinCellV</code>。<strong>② 对齐固件：</strong>Qmax 门限、Filter、DOD0EW、Fast Qmax、RScale 的精确行为以 TI 固件与台架读回为准；本代码只给可审计的参考。<strong>③ 做边界验证：</strong>用 04/06/08/11/15/16 篇的边界用例与故障注入验证“学不会/学不对/跳变/掉电”路径，再谈量产。</p></div></div><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/gauge/11-it-implementation/">TI Impedance Track 算法实现 · 章节导览</a></li><li><a href="/gauge/11-it-implementation/02-symbols-equations.html">符号、约定与核心方程</a> · <a href="/gauge/11-it-implementation/03-ocv-dod-temperature.html">OCV 表与温度补偿</a></li><li><a href="/gauge/11-it-implementation/06-qmax-learning.html">Qmax 学习</a> · <a href="/gauge/11-it-implementation/08-ra-update-rscale.html">Ra 在线更新与 RScale</a></li><li><a href="/gauge/11-it-implementation/14-c-firmware-port.html">参考实现（二）：C 固件移植</a> · <a href="/gauge/11-it-implementation/15-learning-walkthrough.html">一次完整学习循环</a></li><li><a href="/gauge/02-algorithms/impedance-track-r5-data-structures.html">TI IT 核心数据结构</a> · <a href="/gauge/10-r5-data-structures/12-data-dictionary-index.html">R5 数据字典总索引</a></li></ul></div><section class="sources"><h2>资料来源</h2><ol><li>Texas Instruments, <em>BQ40Z50-R5 Technical Reference Manual</em>, SLUUCN4B（2023-01，rev. 2024-12）：§6.4 QMax/Ra、6.4.2–6.4.8、6.5 FCC/RM/RSOC、17.14.10 IT Config、17.15 RA Table。<a href="https://www.ti.com/lit/ug/sluucn4b/sluucn4b.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">A</span></li><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq2750x Family</em>, SLUA450A（2008，rev. 2022）：§2.2 DOD、§2.3 Qmax、§2.4 Resistance、§2.6 RM/FCC 与电压仿真。<a href="https://www.ti.com/lit/an/slua450/slua450.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">B</span></li><li>Texas Instruments, <em>Battery Management Solutions Seminar — Mastering TI Impedance Tracking Technology</em>：Ra 25 ℃、R_b_hi/lo 表与 Gauging States。<a href="https://e2e.ti.com/cfs-file/__key/communityserver-discussions-components-files/196/1121.Advanced_5F00_battery_5F00_gauging_5F002D005F00_mastering_5F00_TI_5F00_impedance_5F00_tracking_5F00_technology.pdf" target="_blank" rel="noopener">研讨会 PDF</a><span class="badge">B</span></li><li>用户提供的 BQ40Z50-R5 配置快照：<code>zt_chem_flash.bcfgx</code>（OCVa/OCVb/R_b/FlatVolt）、<code>zt_ra_flash.bcfgx</code>（Ra 双表）、<code>zt_flash_priv.bcfgx</code>（门禁/时序）、<code>zt_flash.bcfgx</code>（状态）；bq40z50-R5 v5.05 build 96，2024-11-19。<span class="badge">D</span></li></ol><p>边界：本页代码是教学参考实现，不是 TI 生产固件；OCV 表 DOD 轴按 40 点等距 0–100% 的演示假设；Qmax 平滑权重、Ra 更新滤波、Ra Max Delta、RScale 与温度模型的具体固件行为需按 R5 固件版本与台架数据验证。所有数值为默认表上的代数/构造工况结果，不含电芯实测。</p></section>`,48)])])}const p=e(n,[["render",r]]);export{u as __pageData,p as default};
