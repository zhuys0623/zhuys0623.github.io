import{_ as a,o as e,c as n,a6 as i}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"1S/2S/多串电池包的电量计架构：AFE 分工、均衡与木桶 SOC","description":"串数一变，问题就从测一节电芯变成管一组电芯。本文比较 1S、2S、3S–4S 与 6S+ 电池包的采样、AFE/电量计分工、均衡与保护联动，解释多串 SOC 为何是木桶问题，并用 Python Demo 展示容量失配、初始 SOC 差、浅充循环与均衡对可用容量和 SOC 口径的影响。","frontmatter":{"title":"1S/2S/多串电池包的电量计架构：AFE 分工、均衡与木桶 SOC","description":"串数一变，问题就从测一节电芯变成管一组电芯。本文比较 1S、2S、3S–4S 与 6S+ 电池包的采样、AFE/电量计分工、均衡与保护联动，解释多串 SOC 为何是木桶问题，并用 Python Demo 展示容量失配、初始 SOC 差、浅充循环与均衡对可用容量和 SOC 口径的影响。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/05-application/15-multicell-pack-gauging.md","filePath":"gaugegas/05-application/15-multicell-pack-gauging.md","lastUpdated":1798321525000}'),o={name:"gaugegas/05-application/15-multicell-pack-gauging.md"};function s(d,t,r,l,h,S){return e(),n("div",null,[...t[0]||(t[0]=[i(`<header class="doc-head"><div class="eyebrow">GaugeGas · 05 应用与算法 · 多串电池包电量计架构</div><h1>1S/2S/多串电池包的电量计架构：AFE 分工、均衡与木桶 SOC</h1><p class="doc-lead"> 测一节电芯时，电量计只要管好一路电压、一路电流与温度；串数增加后，它面对的是“同电流、不同 SOC、不同容量、不同温度”的一串电芯。可用容量由最先放空的那颗决定，充电由最先充满的那颗决定，显示若用平均 SOC 就会在截止时还剩几个百分点。本页比较 1S、2S、3S–4S 与 6S+ 的架构分工、采样与均衡，并用 3S Demo 展示木桶效应与 SOC 口径的影响。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-APP-15</span><span class="chip">维度：应用与算法 · 多串电池包、AFE 与均衡</span><span class="chip">对象：电池包 / BMS / AE / 主机电源管理</span><span class="chip">主题：1S–多串架构、单体采样、均衡与木桶 SOC</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 在<a href="/gaugegas/05-application/01-theory.html">电量计理论基础</a>与<a href="/gaugegas/05-application/07-protection.html">保护、安全与认证</a>中，多数例子以 1S 便携设备为主；在<a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a>中，我们看过单体电压采集与均衡的电路。本篇从系统架构角度回答：串数增加后，电量计、AFE、保护与主机各自负责什么？多串 SOC 为什么不能简单取平均？均衡到底能解决什么、不能解决什么？ </p><p> 本页面向电池包、BMS、AE 与主机电源管理工程师。Demo 使用 3 颗 5.00/4.85/4.70 Ah 的构造电芯与线性 OCV（3.0 + 1.2×SOC），所有容量、能量、SOC 与均衡时间均为教学算例，不代表任何具体电芯或 BMS 产品；真实设计须按电芯规格、保护要求、安规与 BMS 方案核算。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 3S Demo 中，容量失配（5.00/4.85/4.70 Ah）在全满起点只能放出 4.70 Ah（94.0%），截止时最弱单体 0%、平均 SOC 仍报 3.03%；再叠加初始 SOC 差（100/97/94%），可用容量降到 4.42 Ah（88.4%），截止时平均 SOC 报 5.85%、容量加权 5.97%，而实际剩 0。把这次不平衡拉回全满需旁路 0.4185 Ah：100 mA 均衡要 4.18 h、50 mA 要 8.37 h，一次 1 h 浅充根本补不回来。<strong>多串 SOC 是木桶问题，截止点不能让“平均值”骗过用户。</strong></p></div><h2 id="串数一换-问题清单全变" tabindex="-1">串数一换，问题清单全变 <a class="header-anchor" href="#串数一换-问题清单全变" aria-label="Permalink to &quot;串数一换，问题清单全变&quot;">​</a></h2><p> 1S 电池包只需测一节电芯的电压，电流路径与保护管相邻，电量计可以把 AFE、保护、均衡与算法做进一颗芯片。2S 开始需要测量两节电压与中点，保护要同时看两颗单体；3S–4S 常由集成 AFE 的电池包管理器统一做电压采集、电流积分、保护与被动均衡；6S 以上的储能、电动工具与 E-bike 包，往往用多串 AFE 采单体与温度，再由 MCU/电量计或 BMS 做主控、SOC、通信与均衡策略。串数越高，分工越重要：谁采电压、谁算 SOC、谁驱动保护、谁决定均衡，必须在架构阶段写清。 </p><p> 串数变化还会改变电流采样的共模与位置：低边采样简单但会打断负载地，高边采样需要更高的共模范围与电平转换；大电流包的分流器与走线布局、热电势、保险丝与继电器压降都要一起算。保护也从“单节过压/欠压”变成“任一单体触发即动作”，并要处理单体压差、均衡发热、充电器与主机通信。很多“多串不准”其实是单体采样没校准、地回流没分开或保护阈值用了平均值。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 常见串数下的架构分工（来源等级 B/C；器件示例仅示意，具体以现行数据手册为准）</caption><thead><tr><th>串数</th><th>典型架构</th><th>电压/温度采样</th><th>保护与均衡</th></tr></thead><tbody><tr><td>1S</td><td>电量计 + 集成保护（如 bq27Z561 类）</td><td>单节电压、1 路 NTC（或内部温度）</td><td>片内 OV/UV/OCD/SCD，系统侧常无均衡</td></tr><tr><td>2S</td><td>多串电量计/AFE + 保护板，或 1S 方案扩展</td><td>两节电压、1–2 路 NTC、分流或检流电阻</td><td>外部保护 IC 或 AFE 驱动 FET；被动均衡</td></tr><tr><td>3S–4S</td><td>集成 AFE 的电池包管理器（如 bq40z50 类）</td><td>逐节电压、多路 NTC、库仑计</td><td>片内保护驱动、被动均衡、SMBus 通信</td></tr><tr><td>6S 及以上</td><td>多串 AFE（如 bq76952 类）+ MCU/BMS 主控</td><td>AFE 扫描单体与多路温度；主控做 SOC</td><td>AFE 驱动保护 FET；主控或 AFE 做均衡策略</td></tr></tbody></table></div><h2 id="多串计量-库仑计数没变-参照系变了" tabindex="-1">多串计量：库仑计数没变，参照系变了 <a class="header-anchor" href="#多串计量-库仑计数没变-参照系变了" aria-label="Permalink to &quot;多串计量：库仑计数没变，参照系变了&quot;">​</a></h2><p> 串联回路里每颗电芯流过相同的电流，因此库仑计仍然只需要一路电流；这是多串计量最有利的一点。但“同一个 Ah”对不同容量、不同初始 SOC 的电芯意味着不同的 SOC 变化：5.00 Ah 电芯放出 1 Ah 掉 20%，4.70 Ah 电芯掉 21.3%。所以多串 SOC 必须定义清楚：是各单体 SOC 的最小值、平均值、容量加权平均，还是“剩余可用容量 / 额定可用容量”？对保护和续航最有意义的是<strong>最弱单体</strong>，对能量显示有意义的是按各单体电压积分得到的剩余能量；平均值既不代表可用容量，也不代表能量。 </p><p> 能量还要逐节计算：总能量是各单体“电压 × 电荷”的积分之和，不是“总电压 × 总 Ah”。Demo 的线性 OCV 下，容量失配场景放出 4.70 Ah、能量 51.0 Wh，占额定 53.8 Wh 的 94.8%；初始 SOC 差场景放出 4.42 Ah、能量 47.9 Wh（89.1%）。若只按总电压乘以库仑 Ah 估算能量，或直接用平均 SOC 换算，误差会随压差与不平衡增大。主机侧还要区分“剩余可用能量”和“剩余 SOC”，前者更接近续航，后者更接近电芯状态。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 多串 SOC 的常见口径：回答什么问题、用在哪里、有什么陷阱（来源等级 C/D）</caption><thead><tr><th>口径</th><th>定义</th><th>适用场景</th><th>陷阱</th></tr></thead><tbody><tr><td>最弱单体 SOC</td><td>min(SOC<sub>i</sub>)</td><td>保护、可用容量、低电量提示</td><td>单体切换时可能跳变；需限幅与说明</td></tr><tr><td>算术平均 SOC</td><td>mean(SOC<sub>i</sub>)</td><td>健康状态粗看、调试日志</td><td>截止时虚高；不能作为保护或续航依据</td></tr><tr><td>容量加权平均</td><td>ΣQ<sub>i</sub>·SOC<sub>i</sub> / ΣQ<sub>i</sub></td><td>估计平均存量</td><td>仍非可用能量；不平衡时误导</td></tr><tr><td>剩余可用容量比</td><td>min(Q<sub>i</sub>·SOC<sub>i</sub>) / 额定可用容量</td><td>续航与放电截止</td><td>依赖 Q<sub>i</sub> 与 SOC 准确；需随温度修正</td></tr><tr><td>剩余能量比</td><td>Σ∫V<sub>i</sub>dQ<sub>i</sub> / 额定能量</td><td>续航显示与能量管理</td><td>计算量大；依赖 OCV/温度与均衡状态</td></tr></tbody></table></div><h2 id="木桶效应-容量失配、初始-soc-差与均衡" tabindex="-1">木桶效应：容量失配、初始 SOC 差与均衡 <a class="header-anchor" href="#木桶效应-容量失配、初始-soc-差与均衡" aria-label="Permalink to &quot;木桶效应：容量失配、初始 SOC 差与均衡&quot;">​</a></h2><p> 串联电池包的可用容量由<strong>最先到达截止条件的单体</strong>决定：放电时是最先放空（SOC 最低或电压最低）的那颗，充电时是最先充满的那颗。容量失配意味着总有一节提前到 0 或 100%，其余电芯的容量被“锁住”用不上；初始 SOC 差（例如储存后自放电不同、上一轮浅充）会进一步压缩可用容量。电量计若用平均 SOC，截止时可能仍显示几个百分点；若主机按平均 SOC 估算续航，就会高估可用能量。 </p><p> 均衡解决的是“SOC 不一致”，而不是“容量不一致”。被动均衡把高 SOC 单体的电荷通过电阻旁路掉，需要时间且发热；容量较小或自放电较大的单体，会在多次循环后再次落后。均衡只在充电或静置的合适窗口有效：当充电器在较高 SOC 进入 CV、或者 BMS 在静置时启动均衡，旁路电流通常只有几十到几百 mA；若用户只浅充 1 小时，这点时间可能远远不够。Demo 中把 6% 的不平衡拉平需要旁路 0.4185 Ah，100 mA 要 4.18 h，说明均衡是长期维护动作，不是一次充放电就能“修好”。 </p><h2 id="可运行-demo-3s-电池包的可用容量与-soc-口径" tabindex="-1">可运行 Demo：3S 电池包的可用容量与 SOC 口径 <a class="header-anchor" href="#可运行-demo-3s-电池包的可用容量与-soc-口径" aria-label="Permalink to &quot;可运行 Demo：3S 电池包的可用容量与 SOC 口径&quot;">​</a></h2><p> 下面的脚本只依赖标准库：3 颗容量 5.00/4.85/4.70 Ah 的电芯串联，OCV 取 3.0 + 1.2×SOC；模拟四种场景——全满起点、叠加初始 SOC 差、浅充 2.5 Ah 后再放、均衡充满后再放；计算每颗截止 SOC、平均/最小 SOC、放出能量与相对额定比例，并给出拉回全满所需旁路电荷与均衡时间。它用极简 OCV 与理想均衡演示“木桶”与“口径”，不代表真实电芯。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;3S 电池包 Demo（构造：3 颗 5.00/4.85/4.70 Ah 电芯，OCV=3.0+1.2*SOC，非实测）：
1) 容量失配、初始 SOC 差、浅充循环三种场景的可用容量、能量与截止点 SOC 口径；
2) 把 100/97/94% 拉回全满所需旁路电荷与不同均衡电流下的时间。
&quot;&quot;&quot;
Q = [5.00, 4.85, 4.70]
V_NOM = 3.7
E_NOM = sum(Q) * V_NOM  # 55.5 Wh（按 3.7 V 标称）


def ocv(s):
    return 3.0 + 1.2 * s


def energy(q_soc):
    &quot;&quot;&quot;每颗电芯从 q_soc[i] 放到 0 可放出的能量（Wh）。&quot;&quot;&quot;
    e = 0.0
    for qi, s in zip(Q, q_soc):
        e += qi * (3.0 * s + 0.6 * s * s)
    return e


def discharge(socs):
    q = min(qi * s for qi, s in zip(Q, socs))
    end = [s - q / qi for qi, s in zip(Q, socs)]
    return q, end, energy(socs) - energy(end)


def line(label, s_in, q, end, e):
    avg = sum(end) / 3 * 100
    print(f&quot;{label:&lt;30}{&#39;/&#39;.join(f&#39;{x * 100:.1f}&#39; for x in s_in):&lt;16}{q:&gt;8.2f}&quot;
          f&quot;  {&#39;/&#39;.join(f&#39;{x * 100:.1f}&#39; for x in end):&lt;16}{avg:&gt;9.2f}{min(end) * 100:&gt;10.1f}&quot;
          f&quot;{e:&gt;12.1f}{e / E_NOM * 100:&gt;9.1f}%&quot;)


print(&quot;== 表 1 · 3S 电池包放电场景（Q=5.00/4.85/4.70 Ah，OCV=3.0+1.2*SOC；构造） ==&quot;)
print(f&quot;额定能量按 3.7 V x 14.55 Ah 计：{E_NOM:.1f} Wh&quot;)
print(&quot;场景                          起点 SOC(%)     放出 Ah  截止 SOC(%)       均 SOC%   最小%  能量 Wh  相对额定&quot;)
A = [1.0, 1.0, 1.0]
qA, endA, eA = discharge(A)
line(&quot;A 容量失配、全满起点&quot;, A, qA, endA, eA)
B = [1.0, 0.97, 0.94]
qB, endB, eB = discharge(B)
line(&quot;B 容量失配 + 初始 SOC 差&quot;, B, qB, endB, eB)
C = [endB[i] + 2.5 / Q[i] for i in range(3)]
qC, endC, eC = discharge(C)
line(&quot;C B 后浅充 2.5 Ah 再放&quot;, C, qC, endC, eC)
D = [1.0, 1.0, 1.0]  # B 之后继续充 4.70 Ah，并把高 SOC 单体的多余电荷旁路
qD, endD, eD = discharge(D)
line(&quot;D B 后均衡充满再放&quot;, D, qD, endD, eD)

print(&quot;\\n== 表 2 · 截止点若用不同 SOC 口径，会报出多少（%） ==&quot;)
for label, end in ((&quot;A 截止点&quot;, endA), (&quot;B 截止点&quot;, endB)):
    avg = sum(end) / 3 * 100
    cap_w = sum(qi * s for qi, s in zip(Q, end)) / sum(Q) * 100
    print(f&quot;{label}: 最小单体 {min(end) * 100:.2f}% | 算术平均 {avg:.2f}% | 容量加权 {cap_w:.2f}% | 剩余可用 0.00%&quot;)

# 从 B 截止态 [11.6, 5.9, 0]% 充满：串入 4.70 Ah，高 SOC 单体多出的电荷需旁路
remain_to_full = [Q[0] * (1 - endB[0]), Q[1] * (1 - endB[1]), Q[2] * (1 - endB[2])]
need = sum(max(0.0, max(remain_to_full) - r) for r in remain_to_full)
print(&quot;\\n== 表 3 · 把 B 截止态充满：旁路电荷与均衡时间（构造） ==&quot;)
print(f&quot;充满需串入 {max(remain_to_full):.2f} Ah；第 1 颗满得早、旁路 {max(remain_to_full) - remain_to_full[0]:.4f} Ah，&quot;
      f&quot;第 2 颗旁路 {max(remain_to_full) - remain_to_full[1]:.4f} Ah，合计 {need:.4f} Ah&quot;)
for i_ma in (50, 100, 200):
    print(f&quot;均衡电流 {i_ma:&gt;3} mA：需 {need / (i_ma / 1000):.2f} h；若每次只浅充 1 h、其余时间静置，需要多个充电周期才能拉平。&quot;)
print(&quot;说明：旁路只发生在高 SOC 单体上；实际时间还受充电电流、CV 阶段与均衡阈值影响，这里给的是下限估计。&quot;)</code></pre><p> 保存为 <code>multicell_pack.py</code> 后执行 <code>python multicell_pack.py</code>，本机输出如下： </p><pre><code>== 表 1 · 3S 电池包放电场景（Q=5.00/4.85/4.70 Ah，OCV=3.0+1.2*SOC；构造） ==
额定能量按 3.7 V x 14.55 Ah 计：53.8 Wh
场景                          起点 SOC(%)     放出 Ah  截止 SOC(%)       均 SOC%   最小%  能量 Wh  相对额定
A 容量失配、全满起点                   100.0/100.0/100.0    4.70  6.0/3.1/0.0          3.03       0.0        51.0     94.8%
B 容量失配 + 初始 SOC 差             100.0/97.0/94.0     4.42  11.6/5.9/0.0         5.85       0.0        47.9     89.1%
C B 后浅充 2.5 Ah 再放             61.6/57.5/53.2      2.50  11.6/5.9/0.0         5.85       0.0        25.3     47.1%
D B 后均衡充满再放                   100.0/100.0/100.0    4.70  6.0/3.1/0.0          3.03       0.0        51.0     94.8%

== 表 2 · 截止点若用不同 SOC 口径，会报出多少（%） ==
A 截止点: 最小单体 0.00% | 算术平均 3.03% | 容量加权 3.09% | 剩余可用 0.00%
B 截止点: 最小单体 0.00% | 算术平均 5.85% | 容量加权 5.97% | 剩余可用 0.00%

== 表 3 · 把 B 截止态充满：旁路电荷与均衡时间（构造） ==
充满需串入 4.70 Ah；第 1 颗满得早、旁路 0.2820 Ah，第 2 颗旁路 0.1365 Ah，合计 0.4185 Ah
均衡电流  50 mA：需 8.37 h；若每次只浅充 1 h、其余时间静置，需要多个充电周期才能拉平。
均衡电流 100 mA：需 4.18 h；若每次只浅充 1 h、其余时间静置，需要多个充电周期才能拉平。
均衡电流 200 mA：需 2.09 h；若每次只浅充 1 h、其余时间静置，需要多个充电周期才能拉平。
说明：旁路只发生在高 SOC 单体上；实际时间还受充电电流、CV 阶段与均衡阈值影响，这里给的是下限估计。</code></pre><p><strong>输出表 1 是木桶效应。</strong>全满起点（场景 A）容量失配已经让可用容量只有 4.70 Ah（额定 5.00 Ah 的 94.0%），放出能量 51.0 Wh（94.8%）；截止时 SOC 为 6.0% / 3.1% / 0%，最弱单体到零，前两颗还有余量却放不出来。叠加初始 SOC 差（场景 B：100/97/94%）后，可用容量降到 4.42 Ah（88.4%），能量 47.9 Wh（89.1%）。若每次只浅充 2.5 Ah 再放（场景 C），不平衡一直保留，每个周期都只能放 2.50 Ah；而均衡充满后（场景 D）回到 A 的 4.70 Ah。可见“充满并均衡”对多串可用容量的意义。 </p><p><strong>输出表 2 是 SOC 口径的陷阱。</strong>场景 A 截止时最小单体 0%，算术平均 3.03%，容量加权 3.09%，剩余可用 0；场景 B 截止时平均 5.85%、容量加权 5.97%，剩余可用仍为 0。若电量计上报平均 SOC，用户会在“还剩 3%～6%”时突然断电；若上报最小单体 SOC，截止时是 0%，更符合“不能继续放电”的事实。容量加权平均也没有解决问题：它只是把平均值按容量重新加权，仍然不是可用能量，更不能替代最弱单体的保护判据。 </p><p><strong>输出表 3 是均衡时间。</strong>把 B 截止态充满，需要串入 4.70 Ah；第 1 颗早满，需旁路 0.2820 Ah；第 2 颗需旁路 0.1365 Ah；合计 0.4185 Ah。50 mA 要 8.37 h、100 mA 要 4.18 h、200 mA 要 2.09 h；若每次只浅充 1 h，需要多个充电周期才能拉平。实际均衡还受 CV 阶段、充电电流、阈值与温度影响，这里给的是下限估计。工程上应在 BMS 的长期策略里安排均衡窗口，并在显示与保护中使用最弱单体口径。 </p><h2 id="多串设计中的常见误判" tabindex="-1">多串设计中的常见误判 <a class="header-anchor" href="#多串设计中的常见误判" aria-label="Permalink to &quot;多串设计中的常见误判&quot;">​</a></h2><p><strong>误判一：用 pack 平均 SOC 做截止与显示。</strong>截止条件应由单体电压保护决定，SOC 显示应说明是“可用 SOC”还是“平均 SOC”；主机若按平均 SOC 估算续航，会在不平衡时高估剩余能量。误判二：把容量失配当“均衡能修”。均衡只能移走或耗散 SOC 差，不能把 4.70 Ah 的电芯变成 5.00 Ah；容量失配要靠电芯分选、配组与降额使用。<strong>误判三：只测总电压。</strong>多串保护、SOC 与均衡都需要逐节电压；缺一路采样或采样线开路，可能让“最弱单体”被漏掉。误判四：均衡发热与温升未评估，长期旁路会把热量堆在板子上，加速局部老化。误判五：更换单颗电芯后不做均衡与再学习，新的容量/SOC 差会让原有 SOC 与保护阈值失真。 </p><p> 还要注意采样链与保护联动：单体电压采样要按 AFE 的输入范围、滤波与断线诊断设计；温度要测到最冷/最热区域，低温充电禁充与高温降额应按单体温度而不是平均温度；保护 FET 动作时地电位跳变会影响通信与电量计读数，需与主机做兼容验证。对 6S 以上系统，AFE 与 MCU 的分工、菊花链通信、隔离与唤醒时序都是额外的失效点；SLT 与系统兼容验证应覆盖“单体丢失、采样开路、均衡开启、保护动作”等场景。 </p><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先定 SOC 口径。</b>明确上报的是最弱单体 SOC、可用容量比还是能量比；显示、保护、续航估算不得混用平均 SOC。</li><li><b>逐节采样 + 断线诊断。</b>覆盖全部单体与温度点；校验采样精度、开路/短路检测与缺失时的安全状态。</li><li><b>把木桶写进规格。</b>可用容量按最弱单体定义；容量失配、初始 SOC 差与温度差异要纳入额定可用容量与续航承诺。</li><li><b>均衡策略要有时钟与预算。</b>明确均衡阈值、旁路电流、允许窗口（充电/CV/静置）、温升限制与预计时长；不要假设一次浅充能拉平。</li><li><b>保护看单体，不看平均。</b>OV/UV/OT/UT 取最不利单体；保护动作与 SOC 显示、主机提示分离，避免“有电却关机”。</li><li><b>分选与配组。</b>容量、内阻、自放电与 OCV 分选；更换单颗后做均衡与容量再学习，记录配组与批次。</li><li><b>验证覆盖不均衡场景。</b>构造容量失配、初始 SOC 差、单体开路、均衡开启与浅充循环，检查 SOC、能量、保护与恢复。</li></ol><div class="callout tip"><div class="callout-title">给电池包负责人一句话</div><p> 多串电池包的可用容量不是额定容量的简单相加，而是“最弱单体 + 当前不平衡 + 温度”的函数。看到电量计报 5% 但保护已经跳闸，先问：它报的是平均 SOC 还是最弱单体？均衡有没有真正的运行窗口？ </p></div><p> 延伸阅读：<a href="/gaugegas/05-application/01-theory.html">电量计理论基础</a>、<a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>、<a href="/gaugegas/05-application/07-protection.html">保护、安全与认证</a>、<a href="/gaugegas/05-application/08-charging.html">充电管理与快充</a>与<a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 3 颗电芯容量（5.00/4.85/4.70 Ah）、初始 SOC（100/97/94%）、线性 OCV、额定能量 53.8 Wh、各场景容量/能量/截止 SOC 与均衡时间均为构造算例（D 级），不代表任何具体电芯、电池包或 BMS 产品；Demo 未模拟温度、老化、自放电、采样误差、均衡阈值与保护延时。真实多串设计须按电芯规格、AFE/BMS 数据手册、保护与安规要求、热设计与实测数据确定；文中 TI 器件仅作架构示例，具体串数、功能与参数以现行数据手册为准。截至 2026-12 的公开资料如下。 </p><ol><li>Texas Instruments, <em>bq40z50-R2 1-Series to 4-Series Lithium-Ion Battery Pack Manager</em> 数据手册（多串电量计、AFE、保护与均衡分工示例；具体以现行版本为准）。（来源等级 B；厂商文档）</li><li>Texas Instruments, <em>bq76952 3-Series to 16-Series High Accuracy Battery Monitor and Protector</em> 数据手册（多串 AFE、单体采样与保护；具体功能以现行版本为准）。（来源等级 B；厂商文档）</li><li>Texas Instruments, <em>bq27Z561 1-Series Impedance Track Battery Fuel Gauge With Integrated Protector</em> 数据手册（1S 集成方案对照；具体以现行版本为准）。（来源等级 B；厂商文档）</li><li>IEC 62619:2022, <em>Secondary cells and batteries containing alkaline or other non-acid electrolytes — Safety requirements for secondary lithium cells and batteries, for use in industrial applications</em>（工业用锂电安全要求；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>Plett, G. L., <em>Battery Management Systems, Volume II: Equivalent-Circuit Methods</em>, Artech House, 2015（多串电池组、SOC 估计与均衡的系统教材）。（来源等级 C）</li><li>本库 <a href="/gaugegas/01-chip-design/02-afe.html">模拟前端 AFE</a>、<a href="/gaugegas/05-application/07-protection.html">保护、安全与认证</a>、<a href="/gaugegas/05-application/08-charging.html">充电管理与快充</a>、<a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,33)])])}const p=a(o,[["render",s]]);export{c as __pageData,p as default};
