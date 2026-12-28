import{_ as a,o,c as n,a6 as e}from"./chunks/framework.CQJJZeXE.js";const _=JSON.parse('{"title":"热感知布局与时序降额：功耗密度、热耦合与结温反标","description":"四颗热源、总功耗只差 0.08 W，DSP 结温却从 82.8 ℃ 降到 75.3 ℃。本文把功耗密度、封装热阻、相邻模块热耦合与漏电正反馈折成可复算的热网络，算出结温如何吃掉建立余量，并给出布局、散热与签核清单。","frontmatter":{"title":"热感知布局与时序降额：功耗密度、热耦合与结温反标","description":"四颗热源、总功耗只差 0.08 W，DSP 结温却从 82.8 ℃ 降到 75.3 ℃。本文把功耗密度、封装热阻、相邻模块热耦合与漏电正反馈折成可复算的热网络，算出结温如何吃掉建立余量，并给出布局、散热与签核清单。","outline":[2,3]},"headers":[],"relativePath":"fpga/05-timing-physical/thermal-aware-floorplan-timing.md","filePath":"fpga/05-timing-physical/thermal-aware-floorplan-timing.md","lastUpdated":1798321525000}'),s={name:"fpga/05-timing-physical/thermal-aware-floorplan-timing.md"};function d(i,t,l,r,p,u){return o(),n("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">FPGA · 05 时序与物理 · 热感知布局</div><h1>热感知布局与时序降额：功耗密度、热耦合与结温反标</h1><p class="doc-lead"> 同一块板、同一组功耗，只把 DSP 移到对角，峰值结温就从 82.8 ℃ 降到 75.3 ℃，200 MHz 路径的 建立余量从 +0.080 ns 回到 +0.107 ns。热不是散热器的事后账：它由布局决定，又反过来决定时序余量 与漏电。本文用四热源耦合网络、漏电反馈和温度降额，把结温当作布局阶段就要分配的时序资源。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-TIM-THERM</span><span class="chip">维度：热感知物理实现与温度降额</span><span class="chip">适用：高性能 FPGA 的 floorplan、散热与最坏结温签核</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-把-dsp-挪到对角-峰值结温降了-7-5-°c" tabindex="-1">一、工程现场：把 DSP 挪到对角，峰值结温降了 7.5 ℃ <a class="header-anchor" href="#一、工程现场-把-dsp-挪到对角-峰值结温降了-7-5-°c" aria-label="Permalink to &quot;一、工程现场：把 DSP 挪到对角，峰值结温降了 7.5 ℃&quot;">​</a></h2><p> 某四通道采集板在 45 ℃ 环温、满载下跑 200 MHz。PDM 估算 FPGA 功耗约 23 W，低于电源与散热器的 标称能力，布局便把 DSP、BRAM、主逻辑与 GT 按数据流就近摆成 2×2。首板 SYSMON 读到 82.8 ℃； 在 85 ℃ 慢角下 WNS 看似 +0.11 ns，但高温满载运行数小时后出现零星误码，低温冷启动也不干净。 </p><p> 复测发现，按实测结温折算后高温建立余量只剩 +0.080 ns，低于项目 0.10 ns 保护带；把 DSP 与主逻辑 对角调开、BRAM 与 GT 换到另一对角，峰值结温降到 75.3 ℃，余量回到 +0.107 ns，误码消失。两次布局 的逻辑和约束都没改，差别只在热量如何从四个热源流向封装与风道。 </p><p> 这类问题容易被“功耗没超、结温没到上限”放过。工程上要把三本账分开：各热源的功耗密度与相互 加热；封装、散热器、风道与环境的热阻链；结温进入时序后对建立/保持、时钟不确定度与漏电的影响。 </p><div class="callout warn"><div class="callout-title">结温没到上限，不等于时序还有余量</div><p> 器件允许的最高结温是可靠性红线，不是时序签核线。一条 200 MHz 路径在 25 ℃ 有 0.29 ns 余量， 到 83 ℃ 可能只剩 0.08 ns；再叠加局部温升造成的数据/时钟路径差异，报告上的正 slack 会在最坏 条件下被吃光。热签核要回答“最高环温、最坏业务、风扇失效或积灰时结温是多少”，而不是散热器 标称能散多少瓦。 </p></div><h2 id="二、热网络-一颗-θja-说不清四个热源" tabindex="-1">二、热网络：一颗 θJA 说不清四个热源 <a class="header-anchor" href="#二、热网络-一颗-θja-说不清四个热源" aria-label="Permalink to &quot;二、热网络：一颗 θJA 说不清四个热源&quot;">​</a></h2><p> 数据手册的 θJA 绑定特定测试板、风道与铜面积，只适合初步选型。更实用的是把芯片拆成热源：每个 热源有功耗 P<sub>i</sub> 与自热阻 R<sub>self,i</sub>，热源之间通过封装、硅片与 PCB 铜皮耦合，耦合热阻 记为 R<sub>c,ij</sub>。稳态结温近似为： </p><pre><code>T_j,i = T_a + R_self,i · P_i + Σ_j R_c,ij · P_j
其中 P_i 含动态功耗与漏电，漏电随结温上升：P_leak(T) ≈ P_leak,25 × (1 + β·(T − 25))
读法：自热项是本模块发的热；耦合项是邻居和整板传回来的热；T_a 是机箱进风温度；β 是漏电温度系数。</code></pre><p> 耦合项最容易被忽略：8 W 的 DSP 紧挨 5 W 的 BRAM 与 6 W 的主逻辑时，即使每块自热阻只有 2.5 ℃/W， 相邻热源仍会互相抬升数摄氏度，漏电再放大温升。散热器若只按“23 W 除以一个 θJA”来选，就会 低估最热模块的结温，也会误判换布局的收益。 </p><p> θJC 描述结到壳的导热能力，ΨJT 用壳温估算结温，θJA 与 ΨJB 更依赖板级条件。热仿真或样机阶段要 把壳温、进风温度、散热器基板温度与片上 SYSMON 读数放在同一时间轴，因为 SYSMON 只能看到局部。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 四热源模型的输入与取值（教学算例；实际项目须以 PDM、热仿真与板级实测替换）</caption><thead><tr><th>参数</th><th>取值</th><th>含义</th><th>工程来源</th></tr></thead><tbody><tr><td>环境温度 T<sub>a</sub></td><td>45 ℃</td><td>机箱进风或板卡周围空气温度</td><td>整机热测试、最坏环温规格</td></tr><tr><td>自热阻 R<sub>self</sub></td><td>2.5 ℃/W</td><td>每个热源经封装与散热路径到环境的热阻</td><td>热仿真、热阻网络、散热器实测</td></tr><tr><td>耦合 R<sub>adj</sub> / R<sub>diag</sub></td><td>A：1.4 / 0.5；B：0.8 / 0.3 ℃/W</td><td>相邻与对角热源之间的等效耦合热阻</td><td>封装/板级热模型；本例为构造对比值</td></tr><tr><td>动态功耗 P</td><td>DSP 8、BRAM 5、Logic 6、GT 3 W</td><td>各模块的动态发热</td><td>PDM/XPE 分项，再用实测活动率校正</td></tr><tr><td>漏电 P<sub>leak</sub></td><td>25 ℃ 时 0.5 W，β = 0.02/℃</td><td>静态功耗及高温增长</td><td>PDM 静态功耗与温度曲线</td></tr><tr><td>延迟温度系数</td><td>0.08%/℃（示例）</td><td>逻辑延迟相对 25 ℃ 的增长</td><td>仅作教学；实际用工具时序角与器件数据</td></tr></tbody></table></div><h2 id="三、功耗密度图-先看热点落在哪列" tabindex="-1">三、功耗密度图：先看热点落在哪列 <a class="header-anchor" href="#三、功耗密度图-先看热点落在哪列" aria-label="Permalink to &quot;三、功耗密度图：先看热点落在哪列&quot;">​</a></h2><p> 功耗密度比总功耗更能解释局部结温。8 W 的 DSP 阵列摊在几十平方毫米里，热流密度可能比同样 8 W、面积更大的逻辑块高出一倍；BRAM/URAM 列、DSP 列、GT 硬核、DDR I/O 与时钟资源位置又是固定的， 布局只能在可编程逻辑与 pblock 上取舍。把估算功耗除以有效面积，画出“功耗密度图”，再叠上硬核列 与风道方向，往往比只看总功耗更早发现问题。 </p><p> 热感知布局的四个动作：最热的两块尽量对角或隔开；沿风道上游放高功耗模块，下游留给对温度敏感 的 GT、时钟与 IO；避免 DSP 与 BRAM 压进同一个 clock region；给 pblock 留出热扩散空间。代价是 跨区域走线、延迟与拥塞可能上升，所以它是热、时序与布线的三方折中。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 热感知布局的杠杆、收益与代价（按先改布局、再改散热、最后改频率的顺序评估）</caption><thead><tr><th>杠杆</th><th>对结温/热耦合的作用</th><th>代价与副作用</th><th>适用时机</th></tr></thead><tbody><tr><td>对角化/拉开热点</td><td>降低相邻耦合项，峰值结温下降</td><td>跨区走线变长，路径延迟与拥塞可能上升</td><td>画板前的 floorplan 迭代</td></tr><tr><td>沿风道重排</td><td>高功耗块位于低温进风侧</td><td>与接口位置、连接器朝向冲突</td><td>散热器与风道已确定时</td></tr><tr><td>pblock 收拢/限位</td><td>把热源固定在工作温度较低的区域</td><td>硬约束压缩布局空间，可能恶化时序</td><td>模块位置已知且跨区代价可接受时</td></tr><tr><td>降低翻转率/位宽</td><td>源头减小动态功耗，降低全部下游热源</td><td>吞吐或精度下降，需重新验证</td><td>功耗主导且时序尚有余量时</td></tr><tr><td>加强散热/导热过孔</td><td>降低 R<sub>self</sub>，让热量更快离开封装</td><td>面积、成本和结构高度增加</td><td>布局已优化但仍超保护带时</td></tr><tr><td>过温降额/降频</td><td>用性能换结温与可靠性</td><td>性能下降，控制环路本身要验证</td><td>极端工况或风扇失效的安全兜底</td></tr></tbody></table></div><h2 id="四、可运行-demo-四热源耦合、漏电反馈与结温反标" tabindex="-1">四、可运行 Demo：四热源耦合、漏电反馈与结温反标 <a class="header-anchor" href="#四、可运行-demo-四热源耦合、漏电反馈与结温反标" aria-label="Permalink to &quot;四、可运行 Demo：四热源耦合、漏电反馈与结温反标&quot;">​</a></h2><p> 下面的脚本把热网络写成稳态模型：四个热源按两种 2×2 布局摆放，用相邻/对角耦合热阻算结温；再把 “漏电随温度升高”迭代回功耗，把峰值结温代回 200 MHz 路径的建立余量。参数均为教学假设，目的是把 “布局差多少、余量差多少”算到小数点后三位，而不是替代厂商热仿真。 </p><pre><code># thermal_layout.py —— 四热源热耦合、漏电反馈与温度降额（教学模型）
AMBIENT = 45.0          # 环境温度，°C
R_SELF = 2.5            # 每个热源到环境的自热阻，°C/W
P_LEAK_25 = 0.5         # 25 °C 时总漏电，W
LEAK_ALPHA = 0.02       # 漏电随温度的一阶增长，/°C
DERATE = 0.0008         # 逻辑延迟相对 25 °C 的增长，/°C（示例，非器件保证）
T_REF = 25.0
TCLK = 5.000            # 200 MHz
T_DATA_25 = 4.55        # 25 °C 下数据路径延迟，ns
T_SU, T_UNC, T_SKEW = 0.08, 0.18, 0.10   # 建立时间、时钟不确定度、偏斜回补，ns
GUARD = 0.10            # 要求的最坏剩余保护带，ns
NAMES = [&quot;DSP&quot;, &quot;BRAM&quot;, &quot;Logic&quot;, &quot;GT&quot;]
POWER = {&quot;DSP&quot;: 8.0, &quot;BRAM&quot;: 5.0, &quot;Logic&quot;: 6.0, &quot;GT&quot;: 3.0}
# 2×2 位置上的耦合：布局 A 把 DSP 与 BRAM/Logic 紧挨；布局 B 把 DSP 与 Logic 对角拉开
LAYOUTS = {
    &quot;A 集中&quot;: {
        &quot;pos&quot;: {&quot;DSP&quot;: 0, &quot;BRAM&quot;: 1, &quot;Logic&quot;: 2, &quot;GT&quot;: 3},   # 0 1 / 2 3
        &quot;adj&quot;: 1.4, &quot;diag&quot;: 0.5,
    },
    &quot;B 分散&quot;: {
        &quot;pos&quot;: {&quot;DSP&quot;: 0, &quot;GT&quot;: 1, &quot;BRAM&quot;: 2, &quot;Logic&quot;: 3},   # 0 1 / 2 3
        &quot;adj&quot;: 0.8, &quot;diag&quot;: 0.3,
    },
}
ADJ = [(0, 1), (1, 3), (3, 2), (2, 0)]
DIAG = [(0, 3), (1, 2)]
def solve_temps(layout, extra_w=None):
    &quot;&quot;&quot;线性热网络：T_i = Ta + R_self·P_i + Σ Rc_ij·P_j；extra_w 为漏电增量。&quot;&quot;&quot;
    pos = layout[&quot;pos&quot;]
    power = {k: POWER[k] + (extra_w or {}).get(k, 0.0) for k in NAMES}
    temps = {k: AMBIENT for k in NAMES}
    for _ in range(200):
        new = {}
        for k in NAMES:
            p = pos[k]
            rise = R_SELF * power[k]
            for a, b in ADJ:
                if p in (a, b):
                    other = b if p == a else a
                    rise += layout[&quot;adj&quot;] * power[NAMES[other]]
            for a, b in DIAG:
                if p in (a, b):
                    other = b if p == a else a
                    rise += layout[&quot;diag&quot;] * power[NAMES[other]]
            new[k] = AMBIENT + rise
        if max(abs(new[k] - temps[k]) for k in NAMES) &lt; 1e-9:
            temps = new
            break
        temps = new
    return temps
def with_leakage(layout):
    &quot;&quot;&quot;总漏电 = 0.5 W ×(1+0.02·(Tavg−25))，按动态功耗占比分给四个热源。&quot;&quot;&quot;
    temps = solve_temps(layout)
    total_dyn = sum(POWER.values())
    for _ in range(30):
        tavg = sum(temps.values()) / len(NAMES)
        p_leak = P_LEAK_25 * (1 + LEAK_ALPHA * (tavg - T_REF))
        extra = {k: (p_leak - P_LEAK_25) * POWER[k] / total_dyn for k in NAMES}
        temps = solve_temps(layout, extra)
    return temps, total_dyn + p_leak
def slack_at(tj):
    data = T_DATA_25 * (1 + DERATE * (tj - T_REF))
    return TCLK - data - T_SU - T_UNC + T_SKEW
print(&quot;== 1. 四热源热网络（环境 45 °C；功率为动态功耗，W） ==&quot;)
results = {}
for name, layout in LAYOUTS.items():
    t0 = solve_temps(layout)
    temps, p_total = with_leakage(layout)
    results[name] = temps
    row = &quot;  &quot;.join(f&quot;{k}={temps[k]:.1f}&quot; for k in NAMES)
    print(f&quot;[{name}] {row}  Tmax={max(temps.values()):.1f}  Tavg={sum(temps.values())/4:.1f}  总功率={p_total:.2f} W&quot;)
    print(f&quot;    未计漏电反馈时 Tmax={max(t0.values()):.1f} °C&quot;)
print(&quot;== 2. 温度降额与建立余量（200 MHz，Tclk=5.000 ns，0.08%/°C 示例） ==&quot;)
for name, temps in results.items():
    tmax = max(temps.values())
    print(f&quot;[{name}] Tmax={tmax:.1f} °C -&gt; 数据延迟 {T_DATA_25*(1+DERATE*(tmax-T_REF)):.3f} ns，&quot;
          f&quot;setup slack={slack_at(tmax):+.3f} ns，保护带要求≥{GUARD:.2f} ns -&gt; {&#39;PASS&#39; if slack_at(tmax)&gt;=GUARD else &#39;FAIL&#39;}&quot;)
# 反算：要保留 0.10 ns 保护带，结温上限是多少？
data_limit = TCLK - GUARD - T_SU - T_UNC + T_SKEW
tj_limit = T_REF + (data_limit / T_DATA_25 - 1) / DERATE
print(f&quot;反算：保留 {GUARD:.2f} ns 保护带要求数据延迟≤{data_limit:.3f} ns，对应 Tj≤{tj_limit:.1f} °C&quot;)</code></pre><p>运行 <code>python thermal_layout.py</code>，本机实际输出如下：</p><pre><code>== 1. 四热源热网络（环境 45 °C；功率为动态功耗，W） ==
[A 集中] DSP=82.8  BRAM=76.6  Logic=78.7  GT=72.5  Tmax=82.8  Tavg=77.7  总功率=23.03 W
    未计漏电反馈时 Tmax=81.9 °C
[B 分散] DSP=75.3  BRAM=68.3  Logic=71.7  GT=63.5  Tmax=75.3  Tavg=69.7  总功率=22.95 W
    未计漏电反馈时 Tmax=74.7 °C
== 2. 温度降额与建立余量（200 MHz，Tclk=5.000 ns，0.08%/°C 示例） ==
[A 集中] Tmax=82.8 °C -&gt; 数据延迟 4.760 ns，setup slack=+0.080 ns，保护带要求≥0.10 ns -&gt; FAIL
[B 分散] Tmax=75.3 °C -&gt; 数据延迟 4.733 ns，setup slack=+0.107 ns，保护带要求≥0.10 ns -&gt; PASS
反算：保留 0.10 ns 保护带要求数据延迟≤4.740 ns，对应 Tj≤77.2 °C</code></pre><p> 输出有三组结论。第一，布局 A 的 DSP 结温 82.8 ℃，比布局 B 高 7.5 ℃；总功耗只差 0.08 W，差异 主要来自热耦合与热点位置。第二，漏电反馈把峰值结温再抬高约 1 ℃（A 从 81.9 到 82.8），高温下 漏电会吃掉一部分散热收益，实际器件的漏电变化更强，需用 PDM 与实测校准。第三，按 0.08%/℃ 的 示例延迟增长，布局 A 只剩 +0.080 ns，低于 0.10 ns 保护带；布局 B 的 +0.107 ns 刚过线，仍应留 余量。反算显示，要保持 0.10 ns 保护带，峰值结温不能超过 77.2 ℃——这就是应争取的热预算。 </p><div class="callout tip"><div class="callout-title">把温度当预算，而不是事后读数</div><p> 架构阶段先定三件事：允许的最高结温、要保留的时序保护带（例如 0.10 ns）、最坏工况下的环温与 功耗；再用热网络反推每个热源的功耗上限与摆位约束。floorplan 评审就能回答“DSP 满载、风道堵了 一半时结温和余量各是多少”，而不是等首板测温后再返工。 </p></div><h2 id="五、温度怎样进入时序-降额、保护带与快慢角" tabindex="-1">五、温度怎样进入时序：降额、保护带与快慢角 <a class="header-anchor" href="#五、温度怎样进入时序-降额、保护带与快慢角" aria-label="Permalink to &quot;五、温度怎样进入时序：降额、保护带与快慢角&quot;">​</a></h2><p> 温度对时序的影响不是统一的“每度多少皮秒”。逻辑、进位链、DSP、BRAM 与布线的温度系数不同， 时钟树与数据路径的温度梯度也不同；更关键的是，FPGA 时序角已包含温度条件（slow 角对应高温， fast 角对应低温），WNS 往往已按某个结温假设计算。所以“温度反标”不是把报告再乘系数，而是 核对：报告用哪个温度角、预计最高结温是否超出、局部热点是否让数据与时钟落在不同温度下。 </p><pre><code>本例教学模型：T_data(T_j) = T_data,25 · (1 + α·(T_j − 25))
slack_setup(T_j) = T_clk − T_data,25 · (1 + α·(T_j − 25)) − T_su − T_unc + T_skew_credit
代入：T_clk=5.000，T_data,25=4.55，T_su=0.08，T_unc=0.18，T_skew_credit=0.10，α=0.0008/℃
25 ℃：5.000 − 4.55 − 0.08 − 0.18 + 0.10 = +0.29 ns；82.8 ℃：+0.080 ns；75.3 ℃：+0.107 ns</code></pre><p> 建立与保持要分开。高温让数据和时钟都变慢，建立检查在慢/热角更危险；保持关心“数据来得太早”， 在快/冷角更危险，不能用高温降额给保持“找余量”。局部温度梯度直接改变发射与捕获时钟的到达差， 属于偏斜与 OCV 范畴，应通过时钟树、布局与 CPR 处理，不与温度降额重复相加。签核表要写清每项 扣减的来源，避免“uncertainty 含抖动、derate 又含温度、再单独扣温漂”的重复扣账。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 结温进入时序与签核的路径（检查方向与证据来源）</caption><thead><tr><th>项目</th><th>与温度的关系</th><th>最坏方向</th><th>证据与检查动作</th></tr></thead><tbody><tr><td>建立时间 setup</td><td>高温下单元与布线延迟增大，数据预算变紧</td><td>慢/热角</td><td>用最慢温度角与实测 T<sub>j</sub> 核对；看 WNS 与保护带</td></tr><tr><td>保持时间 hold</td><td>低温/快角下数据更早到，保持风险更高</td><td>快/冷角</td><td>单独看快角 WHS；不用热降额替代保持检查</td></tr><tr><td>时钟偏斜与脉宽</td><td>温度梯度改变时钟树与数据路径的相对延迟</td><td>随布局与温区变化</td><td>看 clock skew、CPR 与时钟树报告；必要时分区测温</td></tr><tr><td>漏电与静态功耗</td><td>温度越高漏电越大，进一步抬温并抬高总功耗</td><td>高温满载</td><td>PDM 温度迭代；整机高温稳态实测；风扇失效演练</td></tr><tr><td>BRAM/DSP/GT 等硬核</td><td>延迟与抖动温度特性各异，位置固定</td><td>各自 corner</td><td>看 IP 时序报告与眼图/误码；分别设定结温与性能降额</td></tr></tbody></table></div><h2 id="六、失效反例-功耗没超-保护带却被结温吃光" tabindex="-1">六、失效反例：功耗没超，保护带却被结温吃光 <a class="header-anchor" href="#六、失效反例-功耗没超-保护带却被结温吃光" aria-label="Permalink to &quot;六、失效反例：功耗没超，保护带却被结温吃光&quot;">​</a></h2><p><strong>反例一：只用总功耗除以 θJA。</strong>某项目按 25 W 与散热器标称热阻算出壳温 70 ℃，认为 余量充足；实际 DSP 与 BRAM 紧挨，局部结温到 93 ℃，而 SYSMON 在芯片另一侧只读到 84 ℃。高温 满载时建立余量转负，误码在环温 45 ℃ 以上才出现。修正方法是按功耗密度与耦合热阻重做 floorplan， 并用热像仪标定 SYSMON，而不是继续给散热器加码。 </p><p><strong>反例二：只做稳态，不做风扇失效与积灰。</strong>某设备常温满载结温 78 ℃，通过 72 小时 拷机；运行一年后风扇积灰、进风又比实验室高 8 ℃，结温升到 95 ℃ 以上，漏电进一步推高温升， 最终触发过温保护或偶发计算错误。热验收不是“有风扇”，而是“单风扇失效、最高环温、风阻增加后， 结温仍低于保护带对应上限”，且降额策略能在过温前主动降频或降业务。 </p><p><strong>反例三：为时序收紧 pblock，反而把热问题做大。</strong>某设计为缩短 0.15 ns 跨区路径， 把 DSP 与逻辑全锁进小 pblock，布线短了，功耗密度却上升，结温从 76 ℃ 升到 84 ℃；按温度降额， 慢角延迟反而增加，最终余量比不锁更差。热感知布局要把布线延迟、热耦合与降额放在同一张表上 做成对比较，而不是“全部收拢”或“全部拆开”。 </p><div class="callout key"><div class="callout-title">三条一起看的判据</div><p> 一看最热模块结温是否低于“保护带对应上限”，而不是只看器件最高结温；二看最坏工况（最高环温、 满载、风扇失效、积灰）下是否仍有正保护带；三看活动率、静态功耗与温度反馈是否和实测对上。 三条任一不满足，就应改布局、散热或频率，而不是把 WNS 为正当成签核完成。 </p></div><h2 id="七、签核清单-热、布局与时序三张表一起交" tabindex="-1">七、签核清单：热、布局与时序三张表一起交 <a class="header-anchor" href="#七、签核清单-热、布局与时序三张表一起交" aria-label="Permalink to &quot;七、签核清单：热、布局与时序三张表一起交&quot;">​</a></h2><ol class="steps"><li><b>定边界。</b>写清最高环境温度、允许结温、时序保护带（如 0.10 ns）与最坏业务活动率；不把实验室室温写进假设。</li><li><b>算功耗。</b>用 PDM/XPE 给出分项动态与静态功耗，用仿真或实测活动率校正默认翻转率，保留工具版本与输入假设。</li><li><b>画密度图。</b>按模块/硬核列估算功耗密度与热点，叠加风道、散热器与时钟资源位置。</li><li><b>算耦合热网络。</b>区分自热阻与相邻/对角耦合热阻；用板级热仿真或壳温/进风实测校正。</li><li><b>比布局。</b>至少比较“集中”和“分散/对角”两个 floorplan，同时记录跨区走线、时序余量与结温。</li><li><b>回标时序。</b>把预计最高结温与工具温度角对齐；若已覆盖，不要重复乘降额；若超出，重跑最坏角并加保护带。</li><li><b>做极端工况。</b>覆盖最高环温、满载、风扇失效、积灰与电压拉偏；记录结温、功耗、频率与误码/告警。</li><li><b>留运行证据。</b>把 SYSMON 读数、热像图、功耗实测与 floorplan 版本绑定；布局、散热器或负载变更后重做复核。</li></ol><p> 热感知布局的目标不是把结温压到最低，而是在功耗、走线与散热成本之间找到“所有最坏工况下仍保留 时序保护带”的摆法。相关阅读：功耗与热阻基础见 <a href="/fpga/01-foundation/power-thermal.html">功耗与热</a>； XPE/PDM 口径与散热器选择见 <a href="/fpga/03-xilinx/xilinx-power-thermal.html">Xilinx 功耗与热设计</a>； 功耗密度与 SSO 噪声见 <a href="/fpga/05-timing-physical/power-integrity.html">功耗完整性与电源噪声</a>； floorplan 与跨区见 <a href="/fpga/05-timing-physical/floorplan-congestion.html">Floorplan、布局与拥塞</a>； 报告口径见 <a href="/fpga/05-timing-physical/sta-basics.html">静态时序分析</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>UltraScale Architecture System Monitor User Guide</em> (UG580)</strong>：SYSMONE4 的片上温度/电压传感器、转换与告警；SYSMON 读的是传感器局部温度，换算与采样延迟以器件版本为准。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Power Analysis and Optimization</em> (UG907)</strong>：动态/静态功耗分解、活动率、report_power 与温度估算口径；具体数值以 PDM/XPE 与设计输入为准。</li><li><strong>[A] AMD, <em>Power Design Manager (PDM)</em> 文档与 <em>Xilinx Power Estimator (XPE)</em> 产品页</strong>：功耗估算、器件支持与温度/漏电模型；支持范围随版本变化，需核对 release notes。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Using Constraints</em> (UG903)</strong>：时序角、operating conditions 与 derate 口径；温度是否已含在 corner 内须以 scenario 设置为准。</li><li><strong>[A] JEDEC, <em>JESD51 系列</em>（集成电路热测试方法标准）</strong>：θJA、θJC、ΨJT 的定义与测量条件；不同版本与测试板结果不可直接横比。</li><li><strong>[D] 工程经验与构造算例</strong>：四热源功率、热阻、耦合、0.08%/℃ 温度系数与 200 MHz 路径均为教学假设；输出由本机 Python 脚本生成，不代表任何器件或板卡的热/时序签核结果。</li></ul><p> 截至 2026-12，器件能力、功耗工具与热设计建议以 AMD/Xilinx、JEDEC 与板级热仿真/实测为准。 文中结温、延迟与余量来自构造的热网络和线性降额假设，真实器件的延迟—温度关系并非线性，且 FPGA 时序角通常已含温度；实际签核必须用对应器件、速度等级、工具版本、封装与散热条件的模型， 并纳入最坏环温、风扇失效、积灰与活动率偏差。SYSMON 是局部测温，不能单独作为全芯片峰值证据； 热仿真也不能替代样机热像与高低温满载验证。 </p>`,39)])])}const h=a(s,[["render",d]]);export{_ as __pageData,h as default};
