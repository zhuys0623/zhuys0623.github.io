import{_ as e,o as n,c as a,a6 as s}from"./chunks/framework.CQJJZeXE.js";const A=JSON.parse('{"title":"HALT、HASS 与可靠性增长：步进应力、失效闭环与加速边界","description":"从 HALT 步进应力的量级与停机判据讲起，拆解温度、温循与随机振动的加速模型和 HASS 筛选窗口；用可运行 Demo 复算 Arrhenius 因子、Miner 累积损伤与零失效样本量，并给出失效闭环、安全边界与常见误判。","frontmatter":{"title":"HALT、HASS 与可靠性增长：步进应力、失效闭环与加速边界","description":"从 HALT 步进应力的量级与停机判据讲起，拆解温度、温循与随机振动的加速模型和 HASS 筛选窗口；用可运行 Demo 复算 Arrhenius 因子、Miner 累积损伤与零失效样本量，并给出失效闭环、安全边界与常见误判。","outline":[2,3]},"headers":[],"relativePath":"device/07-environment-emc/09-halt-hass-reliability-growth.md","filePath":"device/07-environment-emc/09-halt-hass-reliability-growth.md","lastUpdated":1798321525000}'),r={name:"device/07-environment-emc/09-halt-hass-reliability-growth.md"};function d(i,t,o,l,c,h){return n(),a("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">设备 · 07 环境、EMC 与可靠性 · HALT 与可靠性增长</div><h1>HALT、HASS 与可靠性增长：步进应力、失效闭环与加速边界</h1><p class="doc-lead"> 产品通过了高低温与振动鉴定试验，却在客户现场第三个月批量失效；把温度再升高 20 °C、振动再加大一档，问题两小时就复现。HALT 的价值不是再“过一遍标准”，而是在受控的步进应力下把设计与工艺的弱点提前逼出来，再决定 HASS 筛什么、筛多强。本页把步进剖面、加速模型、累积损伤、失效闭环与安全边界放进同一套算例里。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-ENV-09</span><span class="chip">维度：07 · 环境、EMC 与可靠性</span><span class="chip tone-brand">对象：HALT / HASS / 加速模型 / 失效闭环</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住：HALT 是“找极限”，不是“过标准”；HASS 是“筛缺陷”，不是“保寿命”</div><p>HALT 用远高于规格的步进应力暴露设计、器件与工艺弱点，输出<strong>工作极限、破坏极限与失效模式</strong>，没有“通过/不通过”；HASS 把 HALT 信息转成生产端短时筛选，激发早期缺陷而不损伤正常品。把 HALT 当可靠性鉴定、把 HALT 应力直接搬进量产，是最常见的两类误用。</p></div><p><strong>现场场景（构造案例）。</strong> 一块工业网关通过了 −40 至 +85 °C 温循、正弦振动与 85/85 湿热，现场三个月后却集中出现“低温启动失败、通信瞬断”。HALT 箱里 −50 °C 仍工作，−55 °C 间歇丢包，−60 °C 失联；随机振动 15 Grms 时连接器附近焊点开裂；温振同时施加时，8 Grms 不足就复现。修复后团队用 HALT 极限反推 HASS，把 2 小时老化改为 20 分钟筛选。 </p><p> 环境试验设备与应力模型见 <a href="/device/07-environment-emc/01-thermal-chamber.html">高低温箱与热冲击设备</a>、<a href="/device/07-environment-emc/02-vibration-shock.html">振动台与机械冲击</a>、<a href="/device/07-environment-emc/06-humidity-salt-spray-hast.html">湿热、盐雾与 HAST</a>；HALT/HASS 不替代产品标准规定的型式试验。 </p><h2 id="一、halt、hass-与鉴定-可靠性验证的关系" tabindex="-1">一、HALT、HASS 与鉴定/可靠性验证的关系 <a class="header-anchor" href="#一、halt、hass-与鉴定-可靠性验证的关系" aria-label="Permalink to &quot;一、HALT、HASS 与鉴定/可靠性验证的关系&quot;">​</a></h2><p> 四类试验目的不同：<strong>鉴定/定型试验</strong>回答“是否满足标准或规格”，应力与判据由标准规定；<strong>HALT</strong> 回答“在哪个应力点失效、最弱环节是什么”，步进到工作/破坏极限，没有合格判据；<strong>HASS</strong> 回答“产线怎样快速筛掉早期缺陷”，剖面来自 HALT 余量；<strong>可靠性验证/ALT</strong> 回答“在给定置信度下寿命或可靠度是否达标”，核心是样本量与统计推断。四者混用，就会产生“HALT 过了所以可靠”“HASS 筛了所以不用做寿命验证”的误解。 </p><p> 三个极限要分清：<strong>规格极限</strong>是产品标称范围；<strong>工作极限</strong>是步进后仍保持规定功能的上限；<strong>破坏极限</strong>是发生永久损伤、无法恢复的应力点。HALT 用工作极限与破坏极限之间的区间量度设计裕量；HASS 应力通常取在工作极限附近或略低，并需经“筛选证明”确认不伤害正常品。不要用破坏极限直接做量产筛选，那等于让每台产品都经历一次潜在损伤。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 鉴定、HALT、HASS 与可靠性验证的定位对比（目的与输出不同，不能相互替代）</caption><thead><tr><th>项目</th><th>回答的问题</th><th>应力方式</th><th>样本/判据</th><th>主要输出</th></tr></thead><tbody><tr><td>鉴定/定型试验</td><td>是否符合产品标准或规格</td><td>标准规定等级、时序与布置</td><td>按规定样本与通过判据</td><td>合规证据、报告/证书</td></tr><tr><td>HALT</td><td>工作/破坏极限与主导失效模式</td><td>步进温度、快速温变、随机振动与综合应力，直至失效或安全限</td><td>少量工程样机（常见 3–5 台）；无通过/不通过</td><td>工作极限、破坏极限、弱点清单</td></tr><tr><td>HASS</td><td>产线能否快速筛出早夭与工艺缺陷</td><td>基于 HALT 的短时温循/振动/综合剖面</td><td>100% 产品或按批抽筛；筛后功能判据</td><td>筛选剖面、筛除率、误筛评估</td></tr><tr><td>可靠性验证/ALT</td><td>寿命或可靠度是否达标</td><td>正常或温和加速应力</td><td>按统计设计确定样本与失效数</td><td>寿命估计、AF、置信区间、MTBF</td></tr></tbody></table></div><h2 id="二、步进应力剖面-从低温、高温到温振综合" tabindex="-1">二、步进应力剖面：从低温、高温到温振综合 <a class="header-anchor" href="#二、步进应力剖面-从低温、高温到温振综合" aria-label="Permalink to &quot;二、步进应力剖面：从低温、高温到温振综合&quot;">​</a></h2><p> 典型 HALT 剖面按“低温步进 → 高温步进 → 快速温变 → 随机振动 → 综合应力”推进：从 20–25 °C 起步，温度每 10 °C 一档、每档驻留 5–10 min；快速温变用 20–60 °C/min 的斜率在低温与高温间往返；振动从 5 Grms 起、每档增加 5–10 Grms，频率范围常见 10–2000 Hz，每档 5–10 min；最后温度与振动同时施加。以上是<strong>典型量级</strong>，不是标准规定，须结合箱体能力、夹具传递特性、样品热容、测点布置与安全边界设定。 </p><p> 监测要先于应力：关键电源轨、时钟、通信、复位、电流与温度应连续记录，并设自动判据（功能丢失、误码、复位、参数越限）。只靠人眼看屏幕，短暂通信中断或复位很容易漏掉；若“失效”只定义成“不开机”，焊点裂纹与间歇丢包会被推到更严酷的应力才暴露。失效记录要含<strong>应力值、驻留时间、施加轴、夹具与温度测点</strong>；温度以样品关键位置热电偶为准，而非箱体显示值。振动还要看夹具共振与局部放大——控制点读数不等于板级真实响应。 </p><div class="table-wrap"><table class="data"><caption>表 2 · HALT 典型阶段与参数量级（示例，非标准强制值；实际按设备、夹具、样品与安全边界调整）</caption><thead><tr><th>阶段</th><th>典型起点与步长</th><th>驻留/变化率</th><th>主要暴露的弱点</th></tr></thead><tbody><tr><td>低温步进</td><td>20 °C 起，每步 10 °C 向下</td><td>每档 5–10 min 稳定后测</td><td>晶振起振、电容 ESR、液晶/触摸、电池、焊点应力</td></tr><tr><td>高温步进</td><td>60 °C 起，每步 10 °C 向上</td><td>每档 5–10 min；稳定后测</td><td>漏电、时序裕量、塑封/PCB、光器件漂移</td></tr><tr><td>快速温变</td><td>低温与高温极限间往返，20–60 °C/min</td><td>每循环 5–15 min 驻留，常见 10–20 循环</td><td>CTE 失配、焊点/引线疲劳、分层、密封失效</td></tr><tr><td>随机振动</td><td>5 Grms 起，每档 5–10 Grms；10–2000 Hz</td><td>每档 5–10 min，三轴或按夹具能力</td><td>连接器、焊点、大质量器件、线束磨损、PCB 共振</td></tr><tr><td>综合应力</td><td>低于各自极限的温循叠加随机振动</td><td>按计划设定循环与驻留</td><td>温振耦合下的接触失效、焊点裂纹、密封松动</td></tr></tbody></table></div><p> 每阶段在“功能首次失效且可复现”时停；继续上档到破坏极限须负责人批准。安全上，HALT 可能把样品推到起火、爆裂、泄漏或结构失效，也可能让振动台、夹具或温箱超限。含锂电池、高压电容、压力容器、激光或可燃材料的产品须单独评估，限制能量与温度，配备防火、防爆、急停与人员隔离；振动夹具要按最大加速度核验，液氮机型要防窒息并保证通风。 </p><h2 id="三、加速模型-arrhenius、coffin-manson-与逆幂律" tabindex="-1">三、加速模型：Arrhenius、Coffin-Manson 与逆幂律 <a class="header-anchor" href="#三、加速模型-arrhenius、coffin-manson-与逆幂律" aria-label="Permalink to &quot;三、加速模型：Arrhenius、Coffin-Manson 与逆幂律&quot;">​</a></h2><p> HALT 找极限，加速寿命试验（ALT）用高应力数据推断低应力寿命，两者都用加速模型，但前者不能直接给出寿命。常用三族：<strong>Arrhenius</strong> 描述热激活失效（离子迁移、腐蚀、绝缘老化），<strong>Coffin-Manson</strong> 描述温差循环疲劳（焊点、引线、CTE 失配），<strong>逆幂律</strong> 描述振动/机械应力驱动疲劳。它们都假设“加速前后同一失效机理”；一旦高应力改变机理（超过 Tg、进入塑性或另一种失效），外推即失效。 </p><pre><code>【三族常用加速模型（一阶近似）】
Arrhenius:        AF = exp[ (Ea / k) · (1/T_use − 1/T_stress) ]
                  Ea 为激活能（eV），k = 8.617×10^-5 eV/K，T 为绝对温度 K
Coffin-Manson:    AF = (ΔT_stress / ΔT_use)^m
                  ΔT 为循环温差；m 常取 2–3（按焊料/封装与失效模式标定）
逆幂律:           AF = (S_stress / S_use)^n
                  S 可取加速度 Grms；n 常取 3–6 或更高（按谱与结构标定）
Norris-Landzberg: 在 Coffin-Manson 上加入频率与最高温度项，用于焊点热疲劳
Miner 累积损伤:   D = Σ (n_i / N_f,i)；多级应力可先用 AF 折算
零失效样本量:     n = ln(1 − C) / ln(R)；C 为置信度，R 为可靠度</code></pre><p> 以 25 °C 为基准、Ea=0.7 eV：85/105/125 °C 的 AF 约为 96/319/937，125 °C 下 1000 h 等效现场约 107 年。<strong>Ea 的误差会被指数放大</strong>：同是 125 °C，Ea=0.5 eV 时 AF 为 132.7，Ea=0.9 eV 时为 6621.5，相差 50 倍。只做两个温度点，只能反算一个“有效 Ea”，无法验证线性；借用文献 Ea 必须用失效分析确认机理，并给出敏感性区间。 </p><p> Coffin-Manson 说明温差的幂次效应：以 ΔT=20 K 为使用条件，ΔT=60 K、m=2.5 时 AF≈15.6，ΔT=80 K 时 AF≈32.0；m 取 2.0 或 3.0，同一 80 K 的 AF 会在 16 到 64 之间变化。逆幂律更敏感：n=4 时，10 Grms 相对 1 Grms 的 AF 为 10,000，20 Grms 为 160,000；但“Grms 相同、频谱不同”可能造成完全不同的损伤，所以随机振动必须同时给出 PSD、频段与容差。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 三类加速模型的适用对象、关键假设与常见误用（参数为工程常见量级，需按材料、结构与失效分析标定）</caption><thead><tr><th>模型</th><th>应力变量</th><th>典型失效</th><th>关键假设</th><th>常见误用</th></tr></thead><tbody><tr><td>Arrhenius</td><td>绝对温度</td><td>离子迁移、腐蚀、绝缘老化</td><td>单一热激活机理、Ea 不随温度变化</td><td>用文献 Ea 不做机理确认；把超材料极限点纳入拟合</td></tr><tr><td>Coffin-Manson</td><td>循环温差 ΔT</td><td>焊点/引线热疲劳</td><td>塑性应变主导、循环形状相似</td><td>忽略最高温度、驻留与频率；温循与热冲击混用</td></tr><tr><td>Norris-Landzberg</td><td>ΔT、频率、最高温度</td><td>焊点热疲劳（含频率/温度效应）</td><td>焊点本构与失效模式不变</td><td>用通用系数不做校准；加速后进入不同疲劳机制</td></tr><tr><td>逆幂律</td><td>振动加速度/应力幅</td><td>振动疲劳、结构磨损</td><td>应力谱形状不变、损伤可累加</td><td>只报 Grms 不报谱形；单轴代替三轴/综合</td></tr></tbody></table></div><h2 id="四、累积损伤与-hass-窗口-miner-相加与筛选强度" tabindex="-1">四、累积损伤与 HASS 窗口：Miner 相加与筛选强度 <a class="header-anchor" href="#四、累积损伤与-hass-窗口-miner-相加与筛选强度" aria-label="Permalink to &quot;四、累积损伤与 HASS 窗口：Miner 相加与筛选强度&quot;">​</a></h2><p> HALT 各阶段施加不同量级，样品可能已累积损伤。可用 Palmgren-Miner 线性累积损伤做一阶估算：各级应力用 AF 折算成现场等效循环，或把循环数除以该应力下的疲劳寿命，损伤相加。Demo 假设 20 K 温循寿命 N<sub>f</sub>=10,000 次、m=2.5：先在 ΔT=60 K 做 200 次（N<sub>f</sub>≈641.5，损伤 0.312），再在 ΔT=80 K 做 50 次（N<sub>f</sub>≈312.5，损伤 0.160），累计 D≈0.472，即用掉约 47% 的假设寿命；等效现场约 4718 次循环，按每天 1 次约 12.9 年。若在 80 K 再加 100 次，累计损伤就超过 1，后续阶段很可能“意外”失效。 </p><p> 这也解释了 HALT 末段“怎么加一点就坏”：可能不是新机理，而是前面累积损伤的结果。记录每阶段循环数、驻留、失效时刻与功能状态，才能区分“新失效”与“累积到寿”。Miner 线性假设并不精确，但在规划与复盘中比“感觉还能再打一档”可靠；关键产品应结合失效物理与实测退化数据校准。 </p><p> HASS 不是“把破坏极限缩短时间”，而是在 HALT 的工作极限与破坏极限之间，选一个既高于现场与工艺波动、又低于会损伤正常品的窗口。常用“筛选强度大于可激发强度”来表述：应力要能在短时间内激发潜在缺陷，又不能引入新损伤或消耗过多寿命。HASS 剖面通常短（分钟到几十分钟）、循环少、带连续功能监测，还要通过“筛选证明”——用已知良好产品跑多轮 HASS，确认参数与功能不退化。对存在老化机理的产品，筛选本身消耗寿命，必须算清累积损伤。 </p><p> 样本量要与目标匹配。零失效条件下 n = ln(1−C)/ln(R)：C=90%、R=95% 约需 45 台；C=95%、R=95% 约 59 台；R=99% 约 230–299 台。3–5 台 HALT 样机不能证明高可靠度或批间一致性。 </p><h2 id="五、可运行-demo-加速因子、累积损伤与样本量" tabindex="-1">五、可运行 Demo：加速因子、累积损伤与样本量 <a class="header-anchor" href="#五、可运行-demo-加速因子、累积损伤与样本量" aria-label="Permalink to &quot;五、可运行 Demo：加速因子、累积损伤与样本量&quot;">​</a></h2><p> 下面的 Python 脚本（标准库）复算本页的 Arrhenius 因子与 Ea 敏感性、Coffin-Manson 因子、逆幂律因子、Miner 累积损伤与零失效样本量。它是<strong>构造算例</strong>：Ea、m、n、N<sub>f</sub> 与应力水平均为示例假设，不对应任何具体产品或标准；实际须用失效分析、材料数据与试验数据替换，并做敏感性分析。 </p><pre><code># demo_halt.py — HALT 加速因子、累积损伤与零失效样本量（构造算例，标准库）
import math

K_B = 8.617333262e-5  # Boltzmann constant, eV/K
USE_T = 25.0          # 现场使用温度，摄氏度

def arrhenius_af(ea_ev, t_use_c, t_stress_c):
    return math.exp(ea_ev / K_B * (1.0 / (t_use_c + 273.15) - 1.0 / (t_stress_c + 273.15)))

def cm_af(dt_stress, dt_use, m):
    return (dt_stress / dt_use) ** m

def power_af(s_stress, s_use, n):
    return (s_stress / s_use) ** n

print(&quot;== 1. Arrhenius: Ea=0.7 eV, use=25 C ==&quot;)
for t in (85.0, 105.0, 125.0):
    af = arrhenius_af(0.7, USE_T, t)
    print(f&quot;  stress {t:5.0f} C -&gt; AF={af:8.1f}, 1000 h test ~ {af * 1000 / 8760:6.1f} field-years&quot;)
print(&quot;== 2. Ea sensitivity at 125 C ==&quot;)
for ea in (0.5, 0.7, 0.9):
    print(f&quot;  Ea={ea:.1f} eV -&gt; AF={arrhenius_af(ea, USE_T, 125.0):9.1f}&quot;)
print(&quot;== 3. Coffin-Manson: use dT=20 K ==&quot;)
for dt in (40.0, 60.0, 80.0):
    print(&quot;  dT=%3.0f K -&gt; AF(m=2.0)=%6.1f  AF(m=2.5)=%6.1f  AF(m=3.0)=%6.1f&quot; % (
        dt, cm_af(dt, 20, 2.0), cm_af(dt, 20, 2.5), cm_af(dt, 20, 3.0)))
print(&quot;== 4. Inverse power law: use 1.0 Grms, n=4 ==&quot;)
for g in (5.0, 10.0, 20.0):
    print(f&quot;  stress {g:4.0f} Grms -&gt; AF={power_af(g, 1.0, 4.0):9.0f}&quot;)
print(&quot;== 5. Cumulative damage (Miner): Nf(20 K)=10000 cycles, m=2.5 ==&quot;)
nf0 = 10000.0
steps = [(200, 60.0), (50, 80.0)]
damage = 0.0
eq_cycles = 0.0
for cycles, dt in steps:
    nf = nf0 / (dt / 20.0) ** 2.5
    d = cycles / nf
    damage += d
    eq_cycles += cycles * (dt / 20.0) ** 2.5
    print(f&quot;  {cycles:4d} cycles @ dT={dt:3.0f} K: Nf={nf:7.1f}, damage={d:.3f}&quot;)
print(f&quot;  total damage D={damage:.3f} -&gt; {damage * 100:.1f}% of assumed life; equivalent field cycles={eq_cycles:.0f}&quot;)
print(f&quot;  at 1 cycle/day: {eq_cycles / 365.0:.1f} field-years&quot;)
print(&quot;== 6. Zero-failure sample size: n = ln(1-C)/ln(R) ==&quot;)
for conf in (0.90, 0.95):
    for rel in (0.90, 0.95, 0.99):
        n = math.log(1.0 - conf) / math.log(rel)
        print(f&quot;  confidence={conf * 100:.0f}%  reliability={rel * 100:.0f}%  -&gt; n={math.ceil(n):3d}&quot;)</code></pre><p> 运行命令：<code>python demo_halt.py</code>。本机 Python 3.12 的实际输出如下；浮点末位可能因版本略有差异，结论不变。 </p><pre><code>== 1. Arrhenius: Ea=0.7 eV, use=25 C ==
  stress    85 C -&gt; AF=    96.0, 1000 h test ~   11.0 field-years
  stress   105 C -&gt; AF=   318.6, 1000 h test ~   36.4 field-years
  stress   125 C -&gt; AF=   937.3, 1000 h test ~  107.0 field-years
== 2. Ea sensitivity at 125 C ==
  Ea=0.5 eV -&gt; AF=    132.7
  Ea=0.7 eV -&gt; AF=    937.3
  Ea=0.9 eV -&gt; AF=   6621.5
== 3. Coffin-Manson: use dT=20 K ==
  dT= 40 K -&gt; AF(m=2.0)=   4.0  AF(m=2.5)=   5.7  AF(m=3.0)=   8.0
  dT= 60 K -&gt; AF(m=2.0)=   9.0  AF(m=2.5)=  15.6  AF(m=3.0)=  27.0
  dT= 80 K -&gt; AF(m=2.0)=  16.0  AF(m=2.5)=  32.0  AF(m=3.0)=  64.0
== 4. Inverse power law: use 1.0 Grms, n=4 ==
  stress    5 Grms -&gt; AF=      625
  stress   10 Grms -&gt; AF=    10000
  stress   20 Grms -&gt; AF=   160000
== 5. Cumulative damage (Miner): Nf(20 K)=10000 cycles, m=2.5 ==
   200 cycles @ dT= 60 K: Nf=  641.5, damage=0.312
    50 cycles @ dT= 80 K: Nf=  312.5, damage=0.160
  total damage D=0.472 -&gt; 47.2% of assumed life; equivalent field cycles=4718
  at 1 cycle/day: 12.9 field-years
== 6. Zero-failure sample size: n = ln(1-C)/ln(R) ==
  confidence=90%  reliability=90%  -&gt; n= 22
  confidence=90%  reliability=95%  -&gt; n= 45
  confidence=90%  reliability=99%  -&gt; n=230
  confidence=95%  reliability=90%  -&gt; n= 29
  confidence=95%  reliability=95%  -&gt; n= 59
  confidence=95%  reliability=99%  -&gt; n=299</code></pre><p><strong>怎么读。</strong> ① 85/105/125 °C 的 AF 为 96/319/937，1000 h 折合 11.0/36.4/107.0 个“25 °C 年”，只是模型输出。② Ea 从 0.5 变到 0.9 eV，125 °C 的 AF 从 132.7 变到 6621.5，报告须给出 Ea 的来源、机理与区间。③ 80 K 下 m=2.0/2.5/3.0 的 AF 为 16/32/64，m 取错会高估约一倍。④ 逆幂律 20 Grms 的 AF 达 160,000，前提是谱形与夹具不变。⑤ Miner 示例累计损伤 0.472、等效现场 4718 次循环（约 12.9 年）。⑥ 3–5 台 HALT 样机不能支撑 95%/99% 的置信声明。 </p><p><strong>如何验证。</strong> 把 Ea 从 0.7 改为 0.5，125 °C 的 AF 应降到约 133；把 m 改为 2.0 或 3.0，80 K 的 AF 应变为 16 或 64；把 n 从 4 改为 3，20 Grms 的 AF 从 160,000 降到 8000；把 N<sub>f</sub>(20 K) 改为 5,000，Miner 损伤翻倍至约 0.94；把置信度从 90% 改为 95%，样本量从 45 增到 59。脚本只做算术，不能替代对失效物理、样本代表性与试验记录的审查。 </p><h2 id="六、失效闭环-从-复现了-到-改对了" tabindex="-1">六、失效闭环：从“复现了”到“改对了” <a class="header-anchor" href="#六、失效闭环-从-复现了-到-改对了" aria-label="Permalink to &quot;六、失效闭环：从“复现了”到“改对了”&quot;">​</a></h2><p> HALT 的价值在失效闭环。可执行流程是：<strong>发现 → 定位 → 失效分析 → 根因 → 纠正 → 回归 → 固化</strong>。发现时保存失效应力曲线、功能日志、供电电流与温度测点；定位时用分段电源、边界扫描、X 光、红外、示波器/逻辑分析仪判断层级；失效分析要做开封、切片、染色渗透、SEM/EDS，区分焊点疲劳、键合线断裂、电容退化、连接器微动磨损或固件状态机；根因要能解释“为什么 HALT 下发生、为什么现场以该模式出现”；纠正优先改设计、材料与工艺，再考虑降额或软件恢复。 </p><p> 回归不能只做“改完能开机”。要回到同一剖面确认原失效点消失，再继续上档寻找新的工作/破坏极限；同步回归鉴定、EMC、安规与热/振动/密封性能。HALT 报告应给出每个失效模式的应力范围、复现性与纠正状态；纠正已回归、HASS 通过筛选证明、监测与判据确定后，才可进入量产筛选。若筛除率异常升高，先查来料、工艺或筛选应力，而不是简单“再筛一轮”。 </p><h2 id="七、上线检查清单" tabindex="-1">七、上线检查清单 <a class="header-anchor" href="#七、上线检查清单" aria-label="Permalink to &quot;七、上线检查清单&quot;">​</a></h2><ol class="steps"><li><b>目标、边界与监测：</b>写清 HALT 是找设计极限还是工艺弱点、样品批次/版本、失效定义与安全上限；关键电源轨、时钟、通信、复位、电流与温度连续记录，并设自动判据。</li><li><b>校准应力链并按阶段步进：</b>核对箱温与样品热电偶、振动控制点与样品响应、夹具共振；低温、高温、快速温变、随机振动、综合应力逐级施加，每档记录应力、驻留与循环数。</li><li><b>区分工作极限与破坏极限：</b>在功能首次失效/超限处记录工作极限；继续上档至永久失效或安全限时需负责人批准并做好防护。</li><li><b>做失效分析与根因：</b>保存失效波形与现场；用 X 光/切片/SEM 确认机理；不要用“加个器件/调阈值”掩盖根因，建立失效模式清单。</li><li><b>回归与再上档：</b>修改后用同剖面复测，确认原失效消失并继续寻找新极限；同步回归鉴定、EMC、安规与热/振动/密封性能。</li><li><b>设计 HASS：</b>从工作/破坏极限之间选窗口，做筛选证明；确定时长/循环、监测、通过判据与误筛处理；算清筛选消耗的寿命。</li><li><b>把加速模型用对：</b>确认失效机理与模型匹配；标定 Ea/m/n；给出敏感性分析；避免只做两个温度点就外推长寿命。</li><li><b>固化到体系：</b>把极限、失效模式、筛选窗口与复评触发条件（设计变更、供应商/工艺变更、维修后）写入设计规范、PFMEA 与量产 SOP。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 四级标注：A（标准/规范原文、原厂数据手册）、B（原厂应用指南/行业手册）、C（教材/专著）、D（工程经验）。截至 2026-12，相关标准与厂商手册的版本、参数可能更新；具体剖面、极限判定、筛选证明与安全边界必须按设备能力、产品标准、实验室规程与风险评估确定。本页 Demo 由本机 Python 3.12 实际运行得到；Ea、m、n、N<sub>f</sub> 与应力均为示例假设，不是产品结论，场景与反例为构造案例。 </p><ul><li><strong>（A 级）IEC 62506:2013</strong>，<em>Methods for product accelerated testing</em>：加速试验的模型选择、应力类型、试验设计与数据解释框架；以现行版本为准。</li><li><strong>（A 级）MIL-STD-810H</strong>，<em>Environmental Engineering Considerations and Laboratory Tests</em>：温度（Method 501/502）、振动（Method 514）、冲击（Method 516）等环境试验方法；注意它是鉴定/试验方法，不是 HALT 标准。</li><li><strong>（B 级）HALT/HASS 设备与服务商资料</strong>（Qualmark、Thermotron、ESPEC、WEISS、CSZ 等）：步进温变、六自由度振动、液氮制冷与综合应力设备的典型能力、HASS 剖面与筛选证明；以设备手册为准。</li><li><strong>（C 级）Gregg K. Hobbs</strong>，<em>Accelerated Reliability Engineering: HALT and HASS</em>（Wiley, 2000）；<strong>Wayne B. Nelson</strong>，<em>Accelerated Testing: Statistical Models, Test Plans, and Data Analyses</em>（Wiley）；以及可靠性工程/失效物理教材中的 Arrhenius、Coffin-Manson、Norris-Landzberg、逆幂律、Miner 与零失效样本量。</li><li><strong>（D 级）工程经验</strong>：温振综合应力、夹具传递率、HASS 误筛、累积损伤、整改回归等案例来自环境可靠性实验室与产品开发实践，需按具体产品与安全规程验证。</li></ul><p> 边界声明：HALT 可能造成样品永久损坏、起火、泄漏或人员伤害，HASS 可能消耗正常品寿命；本页仅用于理解方法与计算量级，不构成操作许可、认证结论、寿命承诺或安全评估。涉及锂电池、高压、压力、辐射、激光或可燃材料时，必须按专项风险评估与实验室规程执行。 </p>`,40)])])}const f=e(r,[["render",d]]);export{A as __pageData,f as default};
