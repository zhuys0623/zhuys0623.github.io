import{_ as e,o as d,c as a,a6 as o}from"./chunks/framework.CQJJZeXE.js";const C=JSON.parse('{"title":"CHARGE / DISCHARGE / RELAX 状态机与 R5 时序参数","description":"用 R5 默认阈值与计时器画出三态转换：100/50/10 mA、1 s/60 s、直接切换、MinRelaxTime=600 s、RelaxRemCapUpdateTime=18000 s、48 h 平坦区、PrimeRelaxTime=500 s、SecRelaxTime=30 s、Qmax EOC 与 Fast Qmax；附可运行事件驱动状态机。","frontmatter":{"title":"CHARGE / DISCHARGE / RELAX 状态机与 R5 时序参数","description":"用 R5 默认阈值与计时器画出三态转换：100/50/10 mA、1 s/60 s、直接切换、MinRelaxTime=600 s、RelaxRemCapUpdateTime=18000 s、48 h 平坦区、PrimeRelaxTime=500 s、SecRelaxTime=30 s、Qmax EOC 与 Fast Qmax；附可运行事件驱动状态机。","outline":[2,3]},"headers":[],"relativePath":"gauge/11-it-implementation/10-state-machine.md","filePath":"gauge/11-it-implementation/10-state-machine.md","lastUpdated":1798321525000}'),s={name:"gauge/11-it-implementation/10-state-machine.md"};function n(c,t,r,i,R,l){return d(),a("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">电量计 · 11 TI Impedance Track 算法实现</div><h1>CHARGE / DISCHARGE / RELAX 状态机与 R5 时序参数</h1><p class="doc-lead"> Impedance Track 的每一类动作都受模式约束：OCV 与 Qmax 只在 RELAX 取，Ra 只在 DISCHARGE 学，Fast Qmax 只在放电末端发生；而“现在是什么模式”由有符号电流、100/50/10 mA 三档阈值和 1 s/60 s 两个退出计时器共同决定。更麻烦的是，TRM §6.3 的文字规则之外还有 CHARGE 与 DISCHARGE 之间的直接切换，以及 PrimeRelaxTime=500 s、SecRelaxTime=30 s、MinRelaxTime=600 s、MaxTime=18000 s、48 h 平坦区、Qmax EOC 与 Fast Qmax 等一串各自计时的触发器。本文用 R5 快照默认值把三态画成可执行的表与事件账，并给出一个 1 s tick、可跑出完整时间线的参考状态机。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> IT-IMPL-FSM</span><span class="chip">维度：11 · TI IT 算法实现</span><span class="chip tone-brand">对象：BQ40Z50-R5 v5.05 · ChemID 0x1210</span><span class="chip">来源等级：A/B/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="c-ico" aria-hidden="true">◆</div><div class="c-body"><span class="c-title">先把“模式”“计时器”“学习事件”分成三层</span><p><strong>模式层</strong>只看有符号电流：<code>I&gt;+50 mA</code> 可进 CHARGE、<code>I&lt;−100 mA</code> 可进 DISCHARGE、<code>|I|&lt;10 mA</code> 持续 60 s/1 s 才退到 RELAX；跨越相反阈值时可以不经过 RELAX 直接切换。<strong>计时器层</strong>至少有六套：Mode 退出、OCV 等待（600 s）、5 h 强制/重算（18000 s）、平坦区 48 h（172800 s）、Ra 采样（500 s + 30 s）、Fast OCV（200/300/200 s）。<strong>事件层</strong>才决定谁能学：只有 RELAX 的合格 OCV 触发常规 Qmax，只有 DISCHARGE 的残差触发 Ra，只有放电末端/有效充电终止才触发 Fast Qmax 与 Qmax EOC。把三层混成一个 <code>relax_timer</code>，状态机就会出现“模式对了但不学”或“时间到了却学错”的怪现象。</p></div></div><h2 id="一、三态职责-谁在什么时候能做什么" tabindex="-1">一、三态职责：谁在什么时候能做什么 <a class="header-anchor" href="#一、三态职责-谁在什么时候能做什么" aria-label="Permalink to &quot;一、三态职责：谁在什么时候能做什么&quot;">​</a></h2><p> TRM §6.3 开篇就给了最硬的三条约束：<strong>电阻更新只在 DISCHARGE 发生；OCV 与 Qmax 更新只在 RELAX 发生；若启用 Fast Qmax，Qmax 也可以在放电末端更新（要求至少 37% 的电荷变化）</strong>。其余规则都围绕这三条展开。进入与退出由 <code>Gas Gauging: Current Thresholds</code> 的五个字段控制；RELAX 中取到有效 OCV 时置 <code>GaugingStatus()[REST]</code>；RELAX 或 DISCHARGE 时 <code>BatteryStatus()[DSG]</code> 置位。表 1 把每个模式的“可做/不可做/进入/退出”固定下来；这个表是后文事件账的骨架。 </p><div class="table-wrap"><table class="data"><caption>表 1 · CHARGE / DISCHARGE / RELAX 三态职责与边界（来源：SLUUCN4B §6.3、§6.4、§6.5；R5 BCFGX 默认值）</caption><thead><tr><th>模式</th><th>允许动作</th><th>禁止 / 不发生</th><th>典型进入与退出</th></tr></thead><tbody><tr><td><strong>CHARGE</strong></td><td>电流积分推进 DOD；充电起点触发 FCC/RM 重算；有效充电终止可触发 Qmax EOC；VOK 置位</td><td>不取常规 OCV、不做 Ra 更新；Fast Qmax 不在 CHARGE 中直接发生</td><td><code>I&gt;+50 mA</code> 进入；<code>I&lt;+10 mA</code> 连续 60 s 转 RELAX；<code>I&lt;−100 mA</code> 可直接转 DISCHARGE</td></tr><tr><td><strong>DISCHARGE</strong></td><td>电流积分推进 DOD；按 500 s/30 s 节奏采 Ra 残差；放电末端触发 Fast Qmax（若使能）；<code>DSG=1</code></td><td>不取常规 OCV；Qmax 只在末端 Fast 路径或后续 RELAX 中更新；R_DIS 可禁止 Ra</td><td><code>I&lt;−100 mA</code> 进入；<code>I&gt;−10 mA</code> 连续 1 s 转 RELAX；<code>I&gt;+50 mA</code> 可直接转 CHARGE</td></tr><tr><td><strong>RELAX</strong></td><td>等待 dV/dt 合格后取 OCV、更新 DOD0、触发 Qmax 评估；<code>REST=1</code>；<code>DSG=1</code>；每 5 h 重算 FCC/RM；Fast OCV（若 FOCV_EN）</td><td>不做 Ra 更新；不会只因为“电流为 0”就立即取 OCV；平坦区 48 h 等待时 <code>REST</code> 可能一直不置位</td><td>由 CHARGE/DISCHARGE 退出计时进入；<code>I&gt;+50 mA</code> 回 CHARGE；<code>I&lt;−100 mA</code> 回 DISCHARGE</td></tr></tbody></table></div><p> 有两个细节容易被“模式”二字掩盖。第一，<code>BatteryStatus()[DSG]</code> 在 RELAX 与 DISCHARGE 都置位，所以不能用 <code>DSG</code> 单独区分“正在放电”还是“在静置”；必须同时看模式判定与电流。第二，<code>REST</code> 不是“静置计时器到点”标志，而是“取到了一次有效 OCV”的标志；<code>VOK</code> 则是“上一次 OCV 对 Qmax 有效”的标志，它在充电或放电开始时置位，在 Qmax 更新、失调误差判废或完全复位时清零。现场看到“已经静置很久但没有 REST”，应先查 dV/dt、平坦区 48 h、OCVFR 与 FOCV，而不是怀疑“状态机卡死”。 </p><h2 id="二、电流阈值、死区与直接切换" tabindex="-1">二、电流阈值、死区与直接切换 <a class="header-anchor" href="#二、电流阈值、死区与直接切换" aria-label="Permalink to &quot;二、电流阈值、死区与直接切换&quot;">​</a></h2><p> R5 的阈值在 <code>da_flash/Current</code>，TRM 归入 §17.14.1 Current Thresholds。它们不是三条“相等线”，而是一组带迟滞的三档：充电进入线 <strong>+50 mA</strong>、放电进入线 <strong>−100 mA</strong>、退出线 <strong>±10 mA</strong>，再加两个退出时间 60 s/1 s。电流采用 TI 有符号口径：充电为正、放电为负；用 <code>Current()</code> 而不是 <code>AverageCurrent()</code> 判态（TRM 的规则文字使用 Current 语义；若产品要对电流做滤波，必须另外写明，不能把平均电流与瞬时阈值混用）。 </p><div class="table-wrap"><table class="data"><caption>表 2 · R5 默认电流阈值与退出时间（来源：da_flash/Current；SLUUCN4B §6.3、§17.14.1；数值来自 2024-11-19 快照）</caption><thead><tr><th>字段</th><th>默认</th><th>语义</th><th>实现要点</th></tr></thead><tbody><tr><td><code>Chg Current Threshold</code></td><td>50 mA</td><td><code>I &gt; +50 mA</code> 可进入/保持 CHARGE</td><td>从 RELAX 进 CHARGE 立即生效；从 DISCHARGE 也可直接进 CHARGE</td></tr><tr><td><code>Dsg Current Threshold</code></td><td>100 mA</td><td><code>I &lt; −100 mA</code> 可进入/保持 DISCHARGE</td><td>从 RELAX 进 DISCHARGE 立即生效；从 CHARGE 可直接切</td></tr><tr><td><code>Quit Current</code></td><td>10 mA</td><td>退出/静默门限：<code>I&lt;+10 mA</code> 或 <code>I&gt;−10 mA</code> 持续计时</td><td>不是绝对值统一的 10 mA；要按当前模式的有符号方向解释</td></tr><tr><td><code>Chg Relax Time</code></td><td>60 s</td><td>CHARGE 在 Quit 条件下连续 60 s 后退出到 RELAX</td><td>先判直接切换（<code>I&lt;−100</code>），再判 Quit 计时</td></tr><tr><td><code>Dsg Relax Time</code></td><td>1 s</td><td>DISCHARGE 在 Quit 条件下连续 1 s 后退出到 RELAX</td><td>短于 1 s 的脉冲不得触发；与 60 s 分开计数</td></tr></tbody></table></div><p> 这组阈值的关键是<strong>死区</strong>与<strong>直接切换</strong>。在 RELAX 里，若电流只有 +20 mA，它既没有超过 +50，也不小于 −100，因此仍留在 RELAX；在 CHARGE 里 +20 mA 高于 Quit 10，仍留在 CHARGE；但在 DISCHARGE 里 +20 mA 高于 −10，会被认为“放电结束”，1 s 后转 RELAX。类似地，在 CHARGE 里 −50 mA：它没有低于 −100 的放电阈值，因此不直接进 DISCHARGE，而是满足 <code>I&lt;+10</code>，60 s 后转 RELAX。把阈值写成“绝对值大于 100 就是放电、小于 50 就是充电”会在这两个区间全部判错。 </p><p> “直接切换”来自 TRM §6.3 的四条文字规则：DISCHARGE 在 <code>I&lt;−100 mA</code> 时进入，CHARGE 在 <code>I&gt;+50 mA</code> 时进入；文字并未要求“必须先经过 RELAX”。§6.3 的 Figure 6-1 也画了 CHARGE 与 DISCHARGE 之间跨越相反阈值的路径。参考实现据此把两条直接路径放在计时器之前：<strong>CHARGE→DISCHARGE 当 <code>I&lt;−100 mA</code>，DISCHARGE→CHARGE 当 <code>I&gt;+50 mA</code>，均无 60 s/1 s 等待</strong>。这会带来两个实际差异：一是插枪/拔枪或充放电切换时，不用先等 60 s 的 CHARGE 退出；二是从 CHARGE 直接切 DISCHARGE 时立刻开始计 Ra 的 500 s 等待，而不是先进入 RELAX 再等 1 s、再进 DISCHARGE。若你的固件或规格书把切换写成“必须经 RELAX”，应把它当作与 R5 图 6-1 的已知差异记录，而不是默默照抄。 </p><pre><code># 1-second tick, TI current sign: charge +, discharge -. Thresholds in mA.
if mode == RELAX:
    if I &gt; +50:    -&gt; CHARGE
    elif I &lt; -100: -&gt; DISCHARGE
elif mode == CHARGE:
    if I &lt; -100:   -&gt; DISCHARGE            # direct switch, no 60 s wait
    elif I &lt; +10:  quit60 += 1; if quit60 &gt;= 60: -&gt; RELAX   # Chg Relax Time
    else:          quit60 = 0
elif mode == DISCHARGE:
    if I &gt; +50:    -&gt; CHARGE               # direct switch, no 1 s wait
    elif I &gt; -10:  quit1 += 1; if quit1 &gt;= 1: -&gt; RELAX       # Dsg Relax Time
    else:          quit1 = 0</code></pre><p> 计时器语义要固定三件事：<strong>起点</strong>（条件首次连续成立的 tick）、<strong>复位</strong>（任一 tick 不满足就清零）、<strong>阈值</strong>（“达到”算满足还是“超过”算满足）。例如 <code>Chg Relax Time=60 s</code> 表示连续 60 个 1 s 采样都在 <code>I&lt;+10 mA</code> 才转 RELAX；在第 59 秒时仍应保持 CHARGE。短脉冲或噪声穿越 Quit 线会清零计时器，因此不应把“累计 60 s”实现成“总时长达到 60 s”。如果主循环不是 1 s 而是 250 ms，应先把时间戳差累计到秒再判，避免采样周期变化改变阈值行为；同时记录 <code>mode_entry_t</code> 与 <code>quit_since_t</code>，现场才能复现“为什么这次等了 61 s 才切”。 </p><h2 id="三、relax-内部-ocv-等待、5-h-强制与-48-h-平坦区" tabindex="-1">三、RELAX 内部：OCV 等待、5 h 强制与 48 h 平坦区 <a class="header-anchor" href="#三、relax-内部-ocv-等待、5-h-强制与-48-h-平坦区" aria-label="Permalink to &quot;三、RELAX 内部：OCV 等待、5 h 强制与 48 h 平坦区&quot;">​</a></h2><p> 进入 RELAX 只是“允许取 OCV”，不是“立即取 OCV”。TRM §6.4.2 定义的合格静置是 <code>dV/dt &lt; 4 µV/s</code>；典型充电后约 2 h、放电后约 5 h 才能满足；若超过 5 h 仍未满足，也会强制取一次读数。R5 用 <code>MinRelaxTime=600 s</code>（OCV Wait Time）、<code>QmaxDetect.MaxTime=18000 s</code>（5 h）以及 <code>OCVFR</code> 下的 48 h 等待把这套流程字段化。表 4 把所有与 RELAX 相关的计时器放在一起，特别标出哪些起点是 TRM 明确、哪些是字段语义推断。 </p><div class="table-wrap"><table class="data"><caption>表 3 · RELAX 与 OCV/Qmax 相关计时器（来源：zt_flash_priv；TRM §6.4.2、§6.4.3、§6.5、§6.6；04 篇）</caption><thead><tr><th>字段 / 默认</th><th>起点与作用</th><th>触发 / 上限</th><th>依据与注意</th></tr></thead><tbody><tr><td><code>MinRelaxTime=600 s</code></td><td>进入 RELAX 起算的 OCV 等待下限</td><td>即使 dV/dt 已合格，也不早于 600 s 取 OCV</td><td>字段名 OCV Wait Time；TRM 未逐字规定起点，04 篇已标注需固件核对</td></tr><tr><td><code>QmaxDetect.MaxTime=18000 s</code></td><td>进入 RELAX 起算的 5 h 强制边界</td><td>到 18000 s 仍未满足 dV/dt，也取一次读数</td><td>TRM §6.4.2「If five hours is exceeded…」；与 MaxTime 名字对应</td></tr><tr><td><code>MinRelaxTimeAfterCharge=17280×10 s</code></td><td>充电停止在平坦区时，OCVFR=1 的 48 h 等待</td><td>172800 s；放电不取消，只有充到 <code>FlatVoltMax</code> 以上才清</td><td>TRM §6.6；字段 10 s 单位；不是所有充电都等 48 h</td></tr><tr><td><code>OCVUpdate=18000 s</code></td><td>另一 5 h 计时器（OCV Update Time）</td><td>TRM 未展开起点与用途；参考实现视作 RELAX 内候选 OCV/输出刷新窗口</td><td>D 级语义；不要与 MaxTime 合并成一个变量</td></tr><tr><td><code>RelaxRemCapUpdateTime=18000 s</code></td><td>RELAX 内 FCC/RM 重算周期</td><td>每 5 h 重算一次；进入 RELAX 后从头计</td><td>TRM §6.5「Every five hours in RELAX mode」；与 48 h 计时器独立</td></tr><tr><td><code>TimeActiveLimit=200 s</code> / <code>TransientTime=300 s</code> / <code>MeasureRelaxTime=200 s</code></td><td>Fast OCV：之前充放电活动 ≥200 s → RELAX 后 300 s → 再积累 200 s</td><td>最早 500 s 给预测；FOCV_EN=0 默认关闭</td><td>TRM §6.4.3；GaugingExt=0x005A bit8=0</td></tr><tr><td><code>wake_up=100 s</code> / <code>dod_valid_time=25 s</code> / <code>HysVoltage=0 mV</code></td><td>采样唤醒、DOD 有效窗与迟滞的私有参数</td><td>TRM 未展开；参考实现只作为可配置窗口</td><td>D 级；换固件版本前读回核对</td></tr><tr><td><code>TempMin=2832</code> / <code>TempMax=3132</code>（0.1 K）</td><td>Qmax 有效温度窗 10.05–40.05 ℃</td><td>超出则 OCV 合格也不能用于 Qmax</td><td>TRM §6.4.2；不要与 2 h/5 h 的时间窗混</td></tr></tbody></table></div><p> 把 OCV 流程走一遍：进入 RELAX 后，参考实现每 tick 检查是否已过 <code>MinRelaxTime</code> 且 <code>dV/dt&lt;4 µV/s</code>；若满足且不处于平坦区等待，则取 OCV，置 <code>REST=1</code>，用当前温度反查 DOD0，并把这次读数作为常规 Qmax 的候选锚点；若到 <code>MaxTime=18000 s</code> 仍未满足，则按“强制读数”取 OCV 并记录原因码 <code>MAX_TIME</code>。若这次充电停在 <code>FlatVoltMax</code>（3812 mV）以下且 <code>OCVFR=1</code>（默认），则不能按 5 h 强制——TRM §6.6 要求 48 h 等待，字段 <code>MinRelaxTimeAfterCharge=172800 s</code>。参考实现让 48 h 等待压过 5 h 强制；TRM 没有逐字说明 5 h 与 48 h 的优先顺序，这一处需要目标固件或日志确认。 </p><p> 这里还埋着一条<strong>与 02 篇时间线不同</strong>的细节：<code>Chg Relax Time=60 s</code> 只是从“电流停止”到进入 RELAX，<code>MinRelaxTime=600 s</code> 再从 RELAX 起算；如果充电停在平坦区，<code>MinRelaxTimeAfterCharge=172800 s</code> 又从“充电停止”起算。现场若在充电器拔出后第 61 秒就期待 OCV，是把 60 s 当成了静置时间；若在平坦区只等 10 分钟或 5 小时，是漏了 48 h；若把 2 h/5 h 经验值写成硬等待，则是把 TRM 的“典型需要”误当字段。三者必须各自有独立计时器与日志。 </p><p><strong>RELAX 中还有输出与 Qmax 的触发。</strong>每次有效 OCV 都可能导致 DOD0 更新，进而触发 Qmax 评估（还要过温度、ΔDOD、平坦区、失调、5%/130%/Filter 等门禁，见第 06 篇）；每 5 h 由 <code>RelaxRemCapUpdateTime</code> 重算 FCC/RM；温度变化超过 <code>TempDelta=50×0.1 K=5.0 K</code> 也会触发重算。RELAX 内 Qmax 的另一种路径是<strong>有效充电终止</strong>：TRM §6.4.2 结尾说，若有有效 DOD0，QMax 也会在检测到有效充电终止时更新。R5 快照的 <code>Gauging2</code> bit4 字段名为 <code>QmaxEOC</code>（默认 <code>0x01F7</code> 中为 1），可作为这条路径的配置线索；但 R5 TRM 没有公开 Gauging2 的逐位定义，因此它是<strong>文件事实 + 与 TRM 句子的工程对应</strong>，不是 TRM 明文。 </p><h2 id="四、discharge-内部-ra-采样、qmax-eoc-与-fast-qmax" tabindex="-1">四、DISCHARGE 内部：Ra 采样、Qmax EOC 与 Fast Qmax <a class="header-anchor" href="#四、discharge-内部-ra-采样、qmax-eoc-与-fast-qmax" aria-label="Permalink to &quot;四、DISCHARGE 内部：Ra 采样、Qmax EOC 与 Fast Qmax&quot;">​</a></h2><p> 放电期间不是只有库仑积分。R5 在放电中按 <code>PrimeRelaxTime=500 s</code> 等待后，每 <code>SecRelaxTime=30 s</code> 采一次 Ra 残差；跨过 0/11.1/…/77.7/81.0/…/100% 的 15 点网格时用期间样本做回归。到 1800 s 时共 44 个样本：<code>(1800−500)//30+1=44</code>；这解释了为什么 <code>MinResistancePoints=4</code> 在典型 30 分钟放电里能满足。若只在放电开始后 <code>PrimeRelaxTime</code> 以内做采样、或把 <code>SecRelaxTime=30 s</code> 当成 30 分钟，都得不到有效网格。Ra 更新还受 <code>MinDOD=50%</code>、<code>MaxCapacityError=2%</code>、<code>MaxCurrentChange=10%</code>、<code>ResistanceUpdateVoltage=50 mV</code>、<code>Ra Filter=800=80%</code>、<code>Ra Max Delta=15%</code> 等条件限制；<code>R_DIS</code> 被置位后要等有效 OCV 或一次“无 OCV 的 Fast Qmax”才清除（TRM §6.4.7）。优化循环中 <code>UpdateStatus=4</code> 时 Ra 更新也会被禁用，直到 Qmax 更新。 </p><p><strong>Qmax EOC</strong> 与 <strong>Fast Qmax</strong> 是两条不同的“非 RELAX 学习”路径，最容易混。Qmax EOC 依赖“有效 DOD0 + 有效充电终止”，发生在充电终止事件；Fast Qmax 依赖“一次 OCV + 放电到 RSOC&lt;10%”，发生在放电末端，且仍需温度、Δ容量、电压平坦区、失调误差等全部门禁。TRM §6.4.4 还明确：<code>FAST_QMAX_LRN=1</code> 只在产线 learning（Update Status=6）启用；<code>FAST_QMAX_FLD=1</code> 在 IT 使能且 Update Status≥6 时启用。R5 默认 <code>Gauging=0xD0FE</code> 的 bit7=1、bit8=0，所以<strong>默认只允许产线 Fast Qmax，现场 Fast Qmax 关闭</strong>；要把 <code>FAST_QMAX_FLD</code> 打开，例如 <code>0xD0FE | 0x0100 = 0xD1FE</code>。 </p><div class="table-wrap"><table class="data"><caption>表 4 · OCV、Qmax、Qmax EOC、Fast Qmax 与 Ra 的触发条件（来源：SLUUCN4B §6.3、§6.4.2、§6.4.4、§6.4.7；R5 BCFGX）</caption><thead><tr><th>事件</th><th>发生位置 / 触发</th><th>前置条件（摘要）</th><th>结果与证据</th></tr></thead><tbody><tr><td>常规 OCV 锚点</td><td>RELAX；dV/dt&lt;4 µV/s 且 ≥600 s，或到 18000 s 强制</td><td>不在平坦区 48 h 等待；温度、平坦区、dQ 等由后续 Qmax 门禁再判</td><td><code>REST=1</code>；DOD0 更新；进入 Qmax 评估</td></tr><tr><td>常规 Qmax</td><td>两个合格 OCV 之间（RELAX）</td><td>ΔDOD/容量变化 ≥37%（首次 ≥90%）、10.05–40.05 ℃、非平坦、失调 &lt;1%、±5%/130% 限幅</td><td>Qmax 与 QmaxPack 更新；<code>VOK</code> 清 0；<code>QMAX</code> 翻转；UpdateStatus</td></tr><tr><td><strong>Qmax EOC</strong></td><td>有效充电终止（<code>FC/TC</code> 等终止事件）</td><td>“valid DOD0 available”；<code>Gauging2</code> bit4 <code>QmaxEOC</code>=1（BCFGX 默认 0x01F7）</td><td>按 Qmax 门禁与边界更新；是 TRM §6.4.2 的末句路径</td></tr><tr><td><strong>Fast Qmax</strong></td><td>放电末端（RSOC 已低于 10%）</td><td>一个有效 OCV + 放电 &lt;10% RSOC；LRN/FLD 使能；UpdateStatus=6 或 ≥6；其余 Qmax 门禁</td><td>Qmax 更新；Clear <code>R_DIS</code>（TRM §6.4.7）；现场需 FLD=1</td></tr><tr><td>Ra 采样 / 更新</td><td>DISCHARGE；进入后 500 s，每 30 s；跨 Ra 网格</td><td>UpdateStatus≠4；容量误差 ≤2%；Ra 非负、RScale 有效；电流/电压/限幅条件</td><td>15 点 Ra 更新、RScale 传播、<code>RX</code> 翻转；<code>R_DIS</code> 置位表示禁用</td></tr><tr><td>FCC/RM 重算</td><td>RELAX 每 18000 s；Qmax/Ra 更新；充放电起点/终点；温度变化 &gt;5 K；充电终止</td><td>TRM §6.5 的完整列表</td><td>FCC/RM 更新；不直接改 Qmax</td></tr></tbody></table></div><p> 把 Fast Qmax 的使能条件再展开一次：假设 <code>UpdateStatus=0x06</code>，则 <code>FAST_QMAX_LRN=1</code> 允许产线路径；此时只要有一个有效 OCV、放电到 RSOC&lt;10%，温度/Δ容量/平坦区/失调都通过，就可以在放电末端更新 Qmax；如果 <code>UpdateStatus=0x0E</code>（现场已更新过）而 <code>FAST_QMAX_FLD=0</code>，同样“8% RSOC + 一个 OCV”也不会走 Fast 路径。脚本第 6 节的输出正是这三个对照：<code>0x06+8%+OCV → True</code>、<code>0x0E+8%+OCV → False</code>、<code>0x0E+45% → False</code>。这个判断只检验使能位与两个最显眼的条件，真实固件还要叠加温度、Δ容量（TRM §6.3 给 37%）、平坦区与失调误差，不能用脚本的 True 直接当“已学”。 </p><div class="callout warn"><div class="c-ico" aria-hidden="true">⚠</div><div class="c-body"><span class="c-title">三组最常被混写的时序</span><p><strong>① 2 h/5 h 不是固定等待。</strong>它们是 TRM 对“dV/dt 何时低于 4 µV/s”的经验典型；真正的判据是 dV/dt，5 h=18000 s 是强制上限。<strong>② 60 s 不是静置。</strong><code>Chg Relax Time=60 s</code> 只是退出 CHARGE 的确认；之后还要 <code>MinRelaxTime=600 s</code> 与 dV/dt 条件，平坦区充电还要叠加 48 h。<strong>③ <code>UpdateStatus=0x0E</code> 不是 Fast Qmax 已触发的证据。</strong>bit3 只表示“现场更新过”，<code>FAST_QMAX_FLD</code> 是 <code>Gauging</code> bit8，两者不在同一寄存器、也不能互相替代；读回时请同时看 <code>Gauging</code>、<code>UpdateStatus</code> 与 Qmax 数值。</p></div></div><h2 id="五、事件账-每次迁移与每次学习各改了什么" tabindex="-1">五、事件账：每次迁移与每次学习各改了什么 <a class="header-anchor" href="#五、事件账-每次迁移与每次学习各改了什么" aria-label="Permalink to &quot;五、事件账：每次迁移与每次学习各改了什么&quot;">​</a></h2><p> 可执行状态机不仅要知道“何时切换”，还要知道“切换时清什么、置什么、谁触发重算”。下面这张表是参考实现的账本；它把模式、标志与学习事件放在一起，便于在日志里逐事件对账。表中的“必须清/置”是依据 TRM 的 <code>REST</code>/<code>VOK</code>/<code>R_DIS</code> 语义整理的工程契约；R5 没有公开每一条内部状态更新的完整顺序，因此把它当规格而不是对 TI 原码的断言。 </p><div class="table-wrap"><table class="data"><caption>表 5 · 状态机事件与副作用账（来源：SLUUCN4B §6.3、§6.4.2、§6.4.5、§6.4.7、§6.5、§6.6；参考实现契约）</caption><thead><tr><th>事件</th><th>必须做的动作</th><th>标志 / 状态变化</th><th>容易漏或做错的点</th></tr></thead><tbody><tr><td>进入 CHARGE</td><td>重置 Chg/Dsg 退出计数；记录入口时间；触发充电起点仿真（FCC/RM）</td><td><code>VOK=1</code>；若从 RELAX 来，清 <code>REST</code></td><td>从 RELAX 进 CHARGE 不需要 60 s；直接从 DISCHARGE 进 CHARGE 也一样</td></tr><tr><td>进入 DISCHARGE</td><td>重置退出计数；记录入口时间；启动 500 s/30 s Ra 采样计时；触发放电起点仿真</td><td><code>VOK=1</code>；<code>DSG=1</code>；进入后 500 s 才开始第一样本</td><td>不要用 RELAX 的 600 s 等 Ra；不要把 500 s 写成第一样本间隔</td></tr><tr><td>进入 RELAX</td><td>清退出计数；记录入口时间；清旧 OCV 候选；重置 MinRelax、MaxTime、5 h RemCap 计时</td><td>开始等待；<code>REST</code> 尚为 0；若来自本次充电终止，按需启动 48 h</td><td>不能沿用上一次 RELAX 的计时器；不能清 VOK（它由充/放电开始置）</td></tr><tr><td>有效 OCV</td><td>用当前温度反查 DOD0；置 REST；启动 Qmax 评估；记录原因码（DV_DT_OK/MAX_TIME/FOCV）</td><td><code>REST=1</code>；DOD0 更新；可能触发 Qmax</td><td>OCV 在平坦区/温度窗之外仍可能“取到”，但 Qmax 会被拒；48 h 等待时不得取</td></tr><tr><td>Qmax 接受</td><td>按边界与 Filter 写 Qmax；触发仿真；更新 UpdateStatus 的必要位</td><td>Qmax/QmaxPack 更新；<code>VOK=0</code>；<code>QMAX</code> 翻转；标志位切换/写回</td><td>0x05/0x06/0x0E 是位组合；先在 RAM 改完再写回，掉电顺序见 14 篇</td></tr><tr><td>Ra 更新</td><td>写当前网格与 RScale 传播；切换/保留双表；触发 FCC/RM 重算</td><td><code>RX</code> 翻转；<code>R_DIS</code> 可能置位；RScale 更新</td><td>只向高 DOD 传播（<code>DOD_RSCALE_EN=1</code>）；负 Ra 或坏 RScale 要拒收</td></tr><tr><td>有效充电终止</td><td>若有效 DOD0 存在，按 QmaxEOC 路径评估；触发 FCC/RM；<code>CSYNC</code> 可选同步</td><td><code>FC</code>/<code>TC</code> 可置；可能更新 Qmax；UpdateStatus 可能变</td><td>不是“电流小于 10 mA”就自动等于有效充电终止；需要充电器终止判据</td></tr><tr><td>Fast Qmax 结束</td><td>在放电末端按一次 OCV 路径更新 Qmax；清除 <code>R_DIS</code></td><td>Qmax 更新；<code>VOK</code> 清；<code>R_DIS</code> 清；UpdateStatus 进入现场位</td><td>默认 FLD=0；只有 LRN 时现场不生效；仍需 Δ容量/温度/平坦区</td></tr><tr><td>RELAX 每 5 h</td><td>重算 FCC/RM；可刷新 OCV 候选（<code>OCVUpdate</code> 语义不确定）</td><td>FCC/RM 更新；不自动写 Qmax</td><td>与 48 h、5 h 强制读数是不同计时器；日志应分列</td></tr></tbody></table></div><p> 事件顺序里最容易出错的是“先改状态还是先算”。比如进入 CHARGE 时<code>VOK</code> 要置 1，但此时还没有新的 OCV 锚点；有效 OCV 到来时又要以“本次 RELAX 的 DOD0”为准，如果先拿新 OCV 更新 DOD0 再把 <code>VOK</code> 清掉，可能让 Qmax 评估看不到锚点。再如 Ra 更新后应先重算 RScale 与 FCC/RM，再更新 <code>RX</code>，否则掉电时会留下“标志已翻转、表还是旧的”。这些顺序问题在第 14 篇的提交协议与第 16 篇的排障里还会展开；在状态机层面，最实用的约束是：<strong>每个 tick 先判迁移，再做该模式内的事件，最后做输出层（FCC/RM、FCC 同步、写回候选）</strong>，并且把所有“当前模式/入口时间/计时器/原因码”打印到日志，而不是只打印最终 SOC。 </p><h2 id="六、可运行事件驱动状态机与实测输出" tabindex="-1">六、可运行事件驱动状态机与实测输出 <a class="header-anchor" href="#六、可运行事件驱动状态机与实测输出" aria-label="Permalink to &quot;六、可运行事件驱动状态机与实测输出&quot;">​</a></h2><p> 下面的脚本以 1 s 为 tick，实现表 1–5 的迁移、OCV 等待（600 s / dV/dt / 18000 s / 48 h）、Ra 500 s/30 s 采样、5 h RemCap 重算，以及 Qmax EOC 与 Fast Qmax 的使能门控。它只依赖标准库，事件用合成电流、合成 dV/dt 与“平坦区充电停止在 t=0”的构造；这些构造只验证时间算术与事件次序，不代表任何实测电芯。为了能直接对照，脚本把每次迁移和关键事件打印成时间线。 </p><pre><code># IT-IMPL-FSM: event-driven CHARGE / DISCHARGE / RELAX reference state machine.
# R5 defaults: Dsg Current Threshold=100 mA, Chg Current Threshold=50 mA,
# Quit Current=10 mA, Dsg Relax=1 s, Chg Relax=60 s; timers from zt_flash_priv.
# The direct CHARGE&lt;-&gt;DISCHARGE paths follow TRM Figure 6-1 / section 6.3.
# Reference design, not TI firmware. Time is a 1-second tick.

DSG_TH, CHG_TH, QUIT = 100.0, 50.0, 10.0
DSG_RELAX_S, CHG_RELAX_S = 1, 60
MIN_RELAX_S = 600
MAX_TIME_S = 18000
REMCAP_PERIOD_S = 18000
AFTER_CHARGE_48H_S = 17280 * 10
PRIME_RELAX_S, SEC_RELAX_S = 500, 30
FOCV_ACTIVE_S, FOCV_TRANSIENT_S, FOCV_MEASURE_S = 200, 300, 200


class GaugeFSM:
    &quot;&quot;&quot;Minimal three-state machine with OCV / RA / RemCap event generation.&quot;&quot;&quot;

    def __init__(self, mode=&quot;RELAX&quot;, dvdt_uv_s=0.5, flat_hold_until=None,
                 charge_stop_t=0, t=0):
        self.mode = mode
        self.dvdt = dvdt_uv_s            # synthetic dV/dt in uV/s
        self.flat_hold_until = flat_hold_until  # absolute t of 48 h expiry
        self.charge_stop_t = charge_stop_t
        self.t = t
        self.chg_q = 0
        self.dsg_q = 0
        self.relax_entry = t
        self.ocv_taken = False
        self.next_remcap = t + REMCAP_PERIOD_S
        self.ra_entry = None
        self.ra_samples = 0
        self.events = []

    def emit(self, kind, detail=&quot;&quot;):
        self.events.append((self.t, kind, detail))
        print(f&quot;{self.t:6d} s  {kind:&lt;15} {detail}&quot;)

    def enter(self, new_mode, reason):
        old = self.mode
        self.mode = new_mode
        self.chg_q = self.dsg_q = 0
        if new_mode == &quot;RELAX&quot;:
            self.relax_entry = self.t
            self.ocv_taken = False
            self.next_remcap = self.t + REMCAP_PERIOD_S
            self.ra_entry = None
        elif new_mode == &quot;DISCHARGE&quot;:
            self.ra_entry = self.t
            self.ra_samples = 0
        self.emit(&quot;MODE&quot;, f&quot;{old} -&gt; {new_mode} ({reason})&quot;)

    def tick(self, i_ma):
        self.t += 1
        t = self.t
        # ---- transitions: direct switch has priority over quit timers ----
        if self.mode == &quot;RELAX&quot;:
            if i_ma &gt; CHG_TH:
                self.enter(&quot;CHARGE&quot;, &quot;I &gt; Chg Current Threshold&quot;)
            elif i_ma &lt; -DSG_TH:
                self.enter(&quot;DISCHARGE&quot;, &quot;I &lt; -Dsg Current Threshold&quot;)
        elif self.mode == &quot;CHARGE&quot;:
            if i_ma &lt; -DSG_TH:
                self.enter(&quot;DISCHARGE&quot;, &quot;DIRECT: I &lt; -Dsg Current Threshold&quot;)
            elif i_ma &lt; QUIT:
                self.chg_q += 1
                if self.chg_q &gt;= CHG_RELAX_S:
                    self.enter(&quot;RELAX&quot;, &quot;I &lt; Quit for Chg Relax Time=60 s&quot;)
            else:
                self.chg_q = 0
        elif self.mode == &quot;DISCHARGE&quot;:
            if i_ma &gt; CHG_TH:
                self.enter(&quot;CHARGE&quot;, &quot;DIRECT: I &gt; Chg Current Threshold&quot;)
            elif i_ma &gt; -QUIT:
                self.dsg_q += 1
                if self.dsg_q &gt;= DSG_RELAX_S:
                    self.enter(&quot;RELAX&quot;, &quot;I &gt; -Quit for Dsg Relax Time=1 s&quot;)
            else:
                self.dsg_q = 0

        # ---- events after the transition tick ----
        if self.mode == &quot;DISCHARGE&quot; and self.ra_entry is not None:
            dt = t - self.ra_entry
            if dt &gt;= PRIME_RELAX_S and (dt - PRIME_RELAX_S) % SEC_RELAX_S == 0:
                self.ra_samples += 1
                if self.ra_samples &lt;= 3:
                    self.emit(&quot;RA_SAMPLE&quot;, f&quot;#{self.ra_samples} (t_entry+{dt} s)&quot;)
        if self.mode == &quot;RELAX&quot;:
            # OCV: MinRelaxTime + dV/dt&lt;4 uV/s, or 5 h MaxTime. A charge stop
            # in the flat region (OCVFR=1) holds the OCV until 48 h.
            if not self.ocv_taken:
                min_ok = t &gt;= self.relax_entry + MIN_RELAX_S
                flat_ok = self.flat_hold_until is None or t &gt;= self.flat_hold_until
                dvdt_ok = min_ok and self.dvdt &lt; 4.0 and flat_ok
                max_ok = t &gt;= self.relax_entry + MAX_TIME_S and flat_ok
                if dvdt_ok or max_ok:
                    self.ocv_taken = True
                    if self.flat_hold_until is not None and t &gt;= self.flat_hold_until:
                        reason = &quot;FLAT_48H (OCVFR)&quot;
                    elif dvdt_ok:
                        reason = f&quot;DV_DT_OK ({self.dvdt} uV/s)&quot;
                    else:
                        reason = f&quot;MAX_TIME ({MAX_TIME_S} s)&quot;
                    self.emit(&quot;OCV_TAKEN&quot;, reason)
            if t &gt;= self.next_remcap:
                self.emit(&quot;REMCAP_UPDATE&quot;, &quot;RELAX every 5 h: recompute FCC/RM&quot;)
                self.next_remcap += REMCAP_PERIOD_S


def run(fsm, seconds, i_ma):
    for _ in range(seconds):
        fsm.tick(i_ma)


print(&quot;== 1. Main timeline: direct switches, 60 s charge quit, 1 s discharge quit ==&quot;)
fsm = GaugeFSM(&quot;RELAX&quot;, dvdt_uv_s=0.5)
run(fsm, 600, 0.0)                 # OCV at 600 s
run(fsm, 10, 2000.0)               # RELAX -&gt; CHARGE
run(fsm, 5, -2000.0)               # CHARGE -&gt; DISCHARGE directly
run(fsm, 5, 0.0)                   # DISCHARGE -&gt; RELAX after 1 s
run(fsm, 5, 20.0)                  # 20 mA: neither charge nor discharge
run(fsm, 30, 2000.0)               # RELAX -&gt; CHARGE
run(fsm, 70, 5.0)                  # +5 mA: quit timer; RELAX after 60 s
print(f&quot;  events: {len(fsm.events)}; final mode={fsm.mode} at t={fsm.t}&quot;)

print(&quot;\\n== 2. Long discharge: Ra sampling cadence (Prime 500 s, Sec 30 s) ==&quot;)
fsm2 = GaugeFSM(&quot;RELAX&quot;, dvdt_uv_s=0.5)
run(fsm2, 700, 0.0)                # take OCV
run(fsm2, 1800, -2000.0)           # enter DISCHARGE at 701; run 1800 s
print(f&quot;  RA_SAMPLE count in 1800 s = {fsm2.ra_samples} (formula: (1800-500)//30 + 1 = 44)&quot;)
print(&quot;  first samples:&quot;, [e[2] for e in fsm2.events if e[1] == &quot;RA_SAMPLE&quot;])

print(&quot;\\n== 3. RELAX 5 h MaxTime: dV/dt stays at 5 uV/s ==&quot;)
fsm3 = GaugeFSM(&quot;RELAX&quot;, dvdt_uv_s=5.0)
run(fsm3, 18000, 0.0)
print(f&quot;  OCV after 18000 s: {[e for e in fsm3.events if e[1]==&#39;OCV_TAKEN&#39;]}&quot;)

print(&quot;\\n== 4. Flat charge stop (OCVFR=1): 48 h wait overrides 5 h MaxTime ==&quot;)
fsm4 = GaugeFSM(&quot;CHARGE&quot;, dvdt_uv_s=0.5, flat_hold_until=AFTER_CHARGE_48H_S, t=0)
run(fsm4, 60, 0.0)                 # CHARGE -&gt; RELAX at t=60
run(fsm4, AFTER_CHARGE_48H_S - 60, 0.0)
print(f&quot;  OCV events: {[e for e in fsm4.events if e[1]==&#39;OCV_TAKEN&#39;]}&quot;)

print(&quot;\\n== 5. Long RELAX: OCV then RemCap every 18000 s ==&quot;)
fsm5 = GaugeFSM(&quot;RELAX&quot;, dvdt_uv_s=0.5)
run(fsm5, 36000, 0.0)
print(f&quot;  RemCap update times: {[e[0] for e in fsm5.events if e[1]==&#39;REMCAP_UPDATE&#39;]}&quot;)

print(&quot;\\n== 6. Qmax EOC and Fast Qmax gates (pure checks, defaults) ==&quot;)
GAUGING, GAUGING2, GAUGINGEXT = 0xD0FE, 0x01F7, 0x005A
print(f&quot;  qmax_eoc: Gauging2 bit4={((GAUGING2 &gt;&gt; 4) &amp; 1)}, valid DOD0=True -&gt; &quot;
      f&quot;{&#39;candidate at valid charge termination&#39; if ((GAUGING2 &gt;&gt; 4) &amp; 1) else &#39;disabled&#39;}&quot;)
lrn, fld = (GAUGING &gt;&gt; 7) &amp; 1, (GAUGING &gt;&gt; 8) &amp; 1
print(f&quot;  FAST_QMAX_LRN={lrn}  FAST_QMAX_FLD={fld} (Gauging=0x{GAUGING:04X})&quot;)
for status, rsoc, has_ocv in ((0x06, 8.0, True), (0x0E, 8.0, True), (0x0E, 45.0, True)):
    learn_ok = status == 0x06 and lrn == 1
    field_ok = status &gt;= 0x06 and fld == 1
    fast_ok = (learn_ok or field_ok) and has_ocv and rsoc &lt; 10.0
    print(f&quot;  status=0x{status:02X} RSOC={rsoc:4.1f}% has_ocv={has_ocv}: fast_qmax_enabled={fast_ok}&quot;)
print(&quot;  note: temperature 10.05..40.05 C, delta capacity &gt;=37%, non-flat, offset&lt;1% still apply.&quot;)</code></pre><p>实际运行输出（Python 3.12，Windows，2026-12-26；命令：<code>python it10_fsm.py</code>）：</p><pre><code>\uFEFF== 1. Main timeline: direct switches, 60 s charge quit, 1 s discharge quit ==
   600 s  OCV_TAKEN       DV_DT_OK (0.5 uV/s)
   601 s  MODE            RELAX -&gt; CHARGE (I &gt; Chg Current Threshold)
   611 s  MODE            CHARGE -&gt; DISCHARGE (DIRECT: I &lt; -Dsg Current Threshold)
   616 s  MODE            DISCHARGE -&gt; RELAX (I &gt; -Quit for Dsg Relax Time=1 s)
   626 s  MODE            RELAX -&gt; CHARGE (I &gt; Chg Current Threshold)
   715 s  MODE            CHARGE -&gt; RELAX (I &lt; Quit for Chg Relax Time=60 s)
  events: 6; final mode=RELAX at t=725

== 2. Long discharge: Ra sampling cadence (Prime 500 s, Sec 30 s) ==
   600 s  OCV_TAKEN       DV_DT_OK (0.5 uV/s)
   701 s  MODE            RELAX -&gt; DISCHARGE (I &lt; -Dsg Current Threshold)
  1201 s  RA_SAMPLE       #1 (t_entry+500 s)
  1231 s  RA_SAMPLE       #2 (t_entry+530 s)
  1261 s  RA_SAMPLE       #3 (t_entry+560 s)
  RA_SAMPLE count in 1800 s = 44 (formula: (1800-500)//30 + 1 = 44)
  first samples: [&#39;#1 (t_entry+500 s)&#39;, &#39;#2 (t_entry+530 s)&#39;, &#39;#3 (t_entry+560 s)&#39;]

== 3. RELAX 5 h MaxTime: dV/dt stays at 5 uV/s ==
 18000 s  OCV_TAKEN       MAX_TIME (18000 s)
 18000 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
  OCV after 18000 s: [(18000, &#39;OCV_TAKEN&#39;, &#39;MAX_TIME (18000 s)&#39;)]

== 4. Flat charge stop (OCVFR=1): 48 h wait overrides 5 h MaxTime ==
    60 s  MODE            CHARGE -&gt; RELAX (I &lt; Quit for Chg Relax Time=60 s)
 18060 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
 36060 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
 54060 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
 72060 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
 90060 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
108060 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
126060 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
144060 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
162060 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
172800 s  OCV_TAKEN       FLAT_48H (OCVFR)
  OCV events: [(172800, &#39;OCV_TAKEN&#39;, &#39;FLAT_48H (OCVFR)&#39;)]

== 5. Long RELAX: OCV then RemCap every 18000 s ==
   600 s  OCV_TAKEN       DV_DT_OK (0.5 uV/s)
 18000 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
 36000 s  REMCAP_UPDATE   RELAX every 5 h: recompute FCC/RM
  RemCap update times: [18000, 36000]

== 6. Qmax EOC and Fast Qmax gates (pure checks, defaults) ==
  qmax_eoc: Gauging2 bit4=1, valid DOD0=True -&gt; candidate at valid charge termination
  FAST_QMAX_LRN=1  FAST_QMAX_FLD=0 (Gauging=0xD0FE)
  status=0x06 RSOC= 8.0% has_ocv=True: fast_qmax_enabled=True
  status=0x0E RSOC= 8.0% has_ocv=True: fast_qmax_enabled=False
  status=0x0E RSOC=45.0% has_ocv=True: fast_qmax_enabled=False
  note: temperature 10.05..40.05 C, delta capacity &gt;=37%, non-flat, offset&lt;1% still apply.</code></pre><p> 读输出时抓住五条主线。第一，<strong>直接切换确实没有等 60 s</strong>：t=601 进入 CHARGE，t=611 在 −2000 mA 下直接进入 DISCHARGE；之后 t=616 在 0 mA 下 1 s 即回 RELAX。第二，<strong>60 s 退出计时是“连续”的</strong>：t=626 再进 CHARGE，t=656 起电流降到 +5 mA，直到 t=715 才转 RELAX，正好 60 个 tick。第三，<strong>Ra 采样从进入 DISCHARGE 后 500 s 开始、每 30 s 一次</strong>：t=701 进 DISCHARGE，第一样本在 1201 s，1800 s 内共 44 个；这不是 OCV 等待，也不是 RELAX 计时。第四，<strong>5 h MaxTime 与 48 h 是两条不同的等待</strong>：dV/dt 一直 5 µV/s 的 RELAX 在 18000 s 强制取 OCV；而 t=0 停在平坦区的充电，在 60 s 进 RELAX 后一直等到 172800 s 才取 OCV，即使中间已过 18000 s；期间每 5 h 的 RemCap 重算仍照常发生。第五，<strong>Fast Qmax 的默认现场门是关的</strong>：0x06+8%+OCV 返回 True（产线 LRN），0x0E+8%+OCV 返回 False（FLD=0）；不是“到 10% 就自动学”。 </p><p> 这里对 48 h 的实现有一个必须说明的假设：脚本让 <code>MinRelaxTimeAfterCharge</code> 的 48 h 等待阻断 5 h 强制读数（否则 “48 h” 永远无法生效）；TRM §6.6 只说要等 48 h 再取 OCV，没有逐字给出它与 <code>MaxTime=18000 s</code> 的优先关系，也没有逐字定义 48 h 从“充电停止”还是“进入 RELAX”起算。脚本按“充电停止”起算，故 OCV 出现在 172800 s 而不是 172860 s；若你的固件以 RELAX 入口起算或把 5 h 强制放在 48 h 之前，读数时间会差 60 s 或更早。这属于需读回/台架确认的固件行为，不应把 172800 当唯一正确值。类似地，<code>OCVUpdate=18000 s</code> 未被脚本单独实现为 OCV 刷新；它是一个独立的 5 h 类计时器，语义比 <code>MaxTime</code> 与 <code>RelaxRemCapUpdateTime</code> 更不透明。 </p><h2 id="七、实现契约、测试场景与边界" tabindex="-1">七、实现契约、测试场景与边界 <a class="header-anchor" href="#七、实现契约、测试场景与边界" aria-label="Permalink to &quot;七、实现契约、测试场景与边界&quot;">​</a></h2><p> 把状态机落到代码前，建议按下面六条写死接口与日志；它们比“再调一个阈值”更能避免现场扯皮。 </p><ol class="steps"><li><strong>单一入口、单一 tick。</strong>先用 <code>Current()</code> 与阈值判迁移，再在同一 tick 内处理该模式的时间事件；不要在一个函数里既改模式又立即拿新 DOD 算 Qmax。模式变化与事件都由同一个调度器驱动，禁止在中断里写 Flash 或触发 Qmax 提交。</li><li><strong>计时器带起点与清零条件。</strong>每个计时器至少存 <code>since_t</code>；模式变化时清对应计数器；短时条件不满足即清零。缺省一个“累计计时”是短脉冲和噪声穿越阈值的主要来源。</li><li><strong>直接切换优先于退出计时。</strong>先判 <code>I&lt;−100</code>/<code>I&gt;+50</code>，再判 Quit；否则会在 CHARGE 被 −50 mA 或 DISCHARGE 被 +20 mA 的“死区”里等错时间。阈值边界用 0.1 mA 或 1 mA 的测试向量锁定。</li><li><strong>OCV 资格与模式分开。</strong>RELAX 只是必要条件；还需 MinRelax、dV/dt、48 h、平坦区、温度与 FOCV 的选择。取到 OCV 不等于能用于 Qmax；<code>REST</code>、<code>VOK</code>、<code>OCVFR</code> 要分别可读。</li><li><strong>学习路径显式选择。</strong>常规 Qmax（两个 OCV）、Qmax EOC（有效充电终止 + 有效 DOD0）、Fast Qmax（一个 OCV + RSOC&lt;10%）写成三个函数、三个 reason code；不要让一个 <code>try_qmax()</code> 混吃三种输入。</li><li><strong>日志能复现时间线。</strong>至少记 <code>t</code>、<code>mode</code>、<code>Current</code>、阈值判定、模式入口时刻、各计时器值、<code>REST/VOK/OCVFR/R_DIS</code>、OCV 原因码、Ra 样本计数、UpdateStatus 与 Qmax/Ra 变化。模式切换没有日志，后面的“没学/学错”就只能猜。</li></ol><p> 最小测试矩阵可以直接用本文的数值：① 0 mA 从 RELAX 出发，到 599 s 不取 OCV、600 s 取；② CHARGE 在 +5 mA 第 59 s 仍为 CHARGE、第 60 s 转 RELAX；③ DISCHARGE 在 0 mA 第 1 s 转 RELAX；④ CHARGE 中 −2000 mA 立即转 DISCHARGE、不经过 RELAX；⑤ DISCHARGE 中 +2000 mA 立即转 CHARGE；⑥ 死区：RELAX 的 +20 mA 保持 RELAX、CHARGE 的 −50 mA 仅走 60 s 计时、DISCHARGE 的 +20 mA 走 1 s 计时；⑦ 5 h 强制与 48 h 平坦区两个长计时器用可控时钟各跑一遍；⑧ Ra 样本数在 1800 s 内应等于 44；⑨ Fast Qmax 三个门（0x06/LRN、0x0E/FLD=0、RSOC=45%）分别断言；⑩ Qmax EOC 在“有效 DOD0 + 有效充电终止”与缺一条件时分别断言。把这些用例写成假时钟测试，比在台架上等 5 小时/48 小时便宜得多。 </p><p> 最后重申本文的边界：状态迁移、阈值、计时器数值与事件说明来自 SLUUCN4B 与用户 R5 快照；直接切换的“无等待”读法、<code>OCVUpdate</code>/<code>wake_up</code>/<code>dod_valid_time</code> 的精确语义、48 h 与 5 h 的优先顺序、Qmax EOC 作为 <code>Gauging2</code> bit4 的行为，以及 Fast Qmax 的内部权重都没有在 TRM 中完整公开。参考脚本中的 dV/dt 与电流是合成的，不能用来证明真实电芯会在 1200 s 或 18000 s 达到某一状态；它只保证“给定输入，状态机按表走、事件顺序与计时算术自洽”。量产前请在目标固件上读回 <code>Gauging</code>、<code>Gauging2</code>、<code>UpdateStatus</code>、<code>R_DIS</code>/<code>REST</code>/<code>VOK</code> 与 Ra 样本日志，用第 15 篇的完整学习循环和第 17 篇的验收矩阵复核。 </p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/gauge/11-it-implementation/">TI Impedance Track 算法实现 · 章节导览</a> —— 17 篇路线与阅读顺序。</li><li><a href="/gauge/11-it-implementation/04-relax-fast-ocv.html">RELAX 与 OCV 采集</a> —— dV/dt、2 h/5 h、48 h 与 Fast OCV 的完整时序。</li><li><a href="/gauge/11-it-implementation/09-voltage-simulation.html">电压仿真与 FCC / RM / RSOC</a> —— 模式切换与每 5 h 重算如何驱动仿真输出。</li><li><a href="/gauge/11-it-implementation/11-smoothing-soh-turbo.html">RSOC 平滑、SOH、TURBO 与 LFP_RELAX</a> —— 模式内的输出平滑、SOH 热模型与 TURBO 3.0。</li><li><a href="/gauge/11-it-implementation/12-r5-config-map.html">BQ40Z50-R5 配置总表</a> —— 本文阈值与时序字段在 76 个私有字段中的位置与门禁分组。</li><li><a href="/gauge/11-it-implementation/13-python-reference.html">参考实现（一）：Python 核心模块</a> · <a href="/gauge/11-it-implementation/15-learning-walkthrough.html">一次完整学习循环</a></li><li><a href="/gauge/02-algorithms/impedance-track-learning.html">IT 学习机制（Qmax / Ra）（02 章）</a> · <a href="/gauge/02-algorithms/impedance-track-r5-data-structures.html">TI IT 核心数据结构</a></li><li><a href="/gauge/10-r5-data-structures/">BQ40Z50-R5 数据结构</a> · <a href="/gauge/10-r5-data-structures/12-data-dictionary-index.html">数据字典总索引</a></li></ul></div><section class="sources"><h2>资料来源</h2><ol><li>Texas Instruments, <em>BQ40Z50-R5 Technical Reference Manual</em>, SLUUCN4B（2023-01，rev. 2024-12）：§6.3 Gas Gauge Modes 与 Figure 6-1/6-2、§6.4.2 QMax Update Conditions（dV/dt、2 h/5 h、5 h 强制、平坦区、充电终止）、§6.4.3 OCV Prediction、§6.4.4 Fast Qmax、§6.4.7 Ra 更新条件、§6.5 FCC/RM 更新条件、§6.6 IT 配置选项、§17.3.1.16–17 位域、§17.14.1 Current Thresholds、§17.14.8.2 Update Status。<a href="https://www.ti.com/lit/ug/sluucn4b/sluucn4b.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">A</span></li><li>用户提供的 BQ40Z50-R5 配置快照（2024-11-19，v5.05 build 96）：<code>da_flash.bcfgx</code> 的 <code>Current Thresholds</code>（100/50/10 mA、1 s/60 s）；<code>zt_flash_priv.bcfgx</code> 的 <code>IT/Level</code>（PrimeRelaxTime=500、SecRelaxTime=30、MinRelaxTime=600）、<code>QmaxDetect</code>（MaxTime=18000、OCVUpdate=18000、wake_up=100、dod_valid_time=25、TempMin/Max=2832/3132）、<code>RelaxRemCapUpdateTime=18000</code>、<code>MinRelaxTimeAfterCharge=17280×10 s</code>、<code>QmaxUpdate</code> 的 FOCV 三窗；<code>zt_flash.bcfgx</code> 的 <code>Gauging=0xD0FE</code>、<code>Gauging2=0x01F7</code>、<code>GaugingExt=0x005A</code>。<span class="badge">D</span></li><li>Texas Instruments, <em>Battery Management Solutions Seminar — Mastering TI Impedance Tracking Technology</em>：Gauging States、PrimeRelaxTime=500 s 与 SecRelaxTime=30 s 的语义；旧版 <code>ResRelaxTime</code> 例子（50 s）不作为 R5 默认。<a href="https://e2e.ti.com/cfs-file/__key/communityserver-discussions-components-files/196/1121.Advanced_5F00_battery_5F00_gauging_5F002D005F00_mastering_5F00_TI_5F00_impedance_5F00_tracking_5F00_technology.pdf" target="_blank" rel="noopener">研讨会 PDF</a><span class="badge">B</span></li><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq20zxx Product Family</em>, SLUA450A：§2.2 静置判据、§2.3 Qmax、§2.4 Ra 与 FCC/RM 仿真；其 30 分钟/100 s/500 s 等旧平台节奏与 R5 的字段化计时器不同，仅作机制旁证。<a href="https://www.ti.com/lit/an/slua450/slua450.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">B</span></li></ol><p>边界：本文是公开 TI 文档 + 用户 R5 快照的参考状态机与时间线，不是 TI 固件源码或实测。直接切换的无等待读法、OCVUpdate/wake_up/dod_valid_time 的精确语义、48 h 与 5 h 强制的优先关系、Qmax EOC 位（Gauging2 bit4）与 Fast Qmax 内部权重都未被 TRM 完整公开，文中已分别标注“TRM 规则 / 字段事实 / 工程读法 / 假设”。脚本中的电流、dV/dt 与平坦区场景为合成数据，仅验证时间算术与事件顺序；不构成对 2 h/5 h 实际静置时间、Qmax 更新时刻或学习精度的保证。量产前须用目标固件读回状态位与 Ra/Qmax 值，并按第 15、17 篇做学习循环、故障注入与 HIL 验证。</p></section>`,43)])])}const A=e(s,[["render",n]]);export{C as __pageData,A as default};
