import{_ as a,o as e,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const C=JSON.parse('{"title":"湿热、盐雾与 HAST 试验设备：温湿度、凝露与加速模型","description":"从露点与绝对湿度、凝露条件、湿热箱/HAST/盐雾箱的控制边界，到 Peck 加速模型与等效时间，讲清 85°C/85% 试验为何会误判，并给出可复算的温湿度 Demo。","frontmatter":{"title":"湿热、盐雾与 HAST 试验设备：温湿度、凝露与加速模型","description":"从露点与绝对湿度、凝露条件、湿热箱/HAST/盐雾箱的控制边界，到 Peck 加速模型与等效时间，讲清 85°C/85% 试验为何会误判，并给出可复算的温湿度 Demo。","outline":[2,3]},"headers":[],"relativePath":"device/07-environment-emc/06-humidity-salt-spray-hast.md","filePath":"device/07-environment-emc/06-humidity-salt-spray-hast.md","lastUpdated":1798101588000}'),s={name:"device/07-environment-emc/06-humidity-salt-spray-hast.md"};function r(i,t,o,h,p,c){return e(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">设备 · 07 环境与 EMC 试验 · 湿热与盐雾</div><h1>湿热、盐雾与 HAST 试验设备：温湿度、凝露与加速模型</h1><p class="doc-lead"> 85°C/85% RH 常被写成一道“通用门槛”，但箱内真正决定失效的，往往是样品表面温度与露点的关系、湿度传感器的位置与校准、偏压与污染，以及试验时间如何折算。同样标称 85/85，样品温度低 3 K 就可能凝露，85% 实际只有 70% 时加速因子又会差出数倍。本页先讲清温度、露点、绝对湿度与凝露，再比较湿热箱、HAST 与盐雾箱的能力边界，并用 Peck 模型与可运行脚本复算露点、压力与等效时间。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-ENV-06</span><span class="chip">维度：07 · 环境与 EMC 试验</span><span class="chip tone-brand">对象：湿热箱 / HAST / 盐雾箱 / 加速模型</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、现场-85°c-85-箱里也会-出汗" tabindex="-1">一、现场：85°C/85% 箱里也会“出汗” <a class="header-anchor" href="#一、现场-85°c-85-箱里也会-出汗" aria-label="Permalink to &quot;一、现场：85°C/85% 箱里也会“出汗”&quot;">​</a></h2><p> 一块户外通信模块做 85°C/85% RH、1000 h 的稳态湿热试验。箱体设定正常，湿度传感器读数也稳定在 85%；试验到 200 h 左右，部分样品的阻焊层下发白、漏电流升高，拆开后看到焊盘间有枝晶。工程师的第一反应是“85/85 本来就严苛”。但复测发现，箱内靠近出风口的样品表面只有 78°C 左右，而 85°C/85% 的露点约为 81°C：样品表面低于露点，水汽在表面凝结成液膜，试验从“高湿气”变成了“浸水 + 偏压”。 </p><p> 这类问题并不罕见。湿热试验的加速对象是水汽扩散、腐蚀、电化学迁移与绝缘劣化，而不是简单的“温度越高越好”。样品是否凝露、表面是否有液膜、偏压与污染是否存在、箱内温湿度是否均匀、传感器是否代表样品位置，都会改变失效机理与判据。把“箱体显示 85/85”当成“样品经历 85/85”，是湿热与 HAST 试验里最常见的误判来源。 </p><h2 id="二、湿度、露点与绝对湿度-为什么-85-85-比-40-90-严苛得多" tabindex="-1">二、湿度、露点与绝对湿度：为什么 85/85 比 40/90 严苛得多 <a class="header-anchor" href="#二、湿度、露点与绝对湿度-为什么-85-85-比-40-90-严苛得多" aria-label="Permalink to &quot;二、湿度、露点与绝对湿度：为什么 85/85 比 40/90 严苛得多&quot;">​</a></h2><p> 相对湿度（Relative Humidity，RH）是当前水蒸气分压与同温度饱和水蒸气压之比；它随温度变化很快，单看 RH 无法比较不同温度下的“含水量”。绝对湿度（单位体积的水蒸气质量，g/m³）或水蒸气分压才更接近“有多少水”。用 Magnus 公式可近似饱和水蒸气压 <code>p<sub>sat</sub>(T)</code> 与露点 <code>T<sub>d</sub></code>；露点是空气在水蒸气分压不变时冷却到饱和的温度，样品表面低于它就会凝露。 </p><p> 以 85°C/85% 为例：饱和水蒸气压约 58.8 kPa，水蒸气分压约 50.0 kPa，露点约 81.0°C，绝对湿度约 302 g/m³。40°C/90% 的绝对湿度约 46 g/m³，25°C/95% 约 22 g/m³；85/85 的含水量是 40/90 的约 6.6 倍，露点也从 38°C 抬到 81°C。这解释了为什么 85/85 对密封、材料和界面更苛刻：不仅温度高，水汽分压也高；同时也解释了为什么箱内温度稍低就可能凝露——样品表面只要低于 81°C，就会在水汽分压不变时达到饱和。 </p><pre><code>饱和水蒸气压、露点与绝对湿度（Magnus 近似；0–100 C 附近用于构造算例）：
  p_sat(T) = 0.61094 × exp(17.625 T / (T + 243.04))    [kPa, T 为 C]
  p_v = RH/100 × p_sat(T)                              [kPa]
  T_d = 243.04 × a / (17.625 - a)
        a = ln(RH/100) + 17.625 T / (T + 243.04)
  ρ_v = p_v × 10^6 / (461.5 × (T + 273.15))            [g/m3]
  例：
    85 C/85%：p_sat≈58.8 kPa，p_v≈50.0 kPa，T_d≈81.0 C，ρ_v≈302 g/m3
    40 C/90%：p_sat≈7.37 kPa，p_v≈6.64 kPa，T_d≈38.0 C，ρ_v≈45.9 g/m3
    25 C/95%：p_sat≈3.16 kPa，p_v≈3.00 kPa，T_d≈24.1 C，ρ_v≈21.8 g/m3
  结论：
    85/85 的绝对湿度约为 40/90 的 6.6 倍；其露点约 81 C；
    85 C 箱内若样品表面只有 78 C，会凝露（表面 &lt; 露点）；
    若表面 81 C，余量仅约 0.03 K，属于临界；应至少留 2–3 K 余量。
  注意：Magnus 式在 100 C 以上误差增大；HAST 的饱和蒸气压需用
         Antoine/蒸汽表或设备查表（见后文）。</code></pre><p> 凝露如何发生还取决于升降温速率、样品热容、风扇与出风口位置、样品是否通电、是否带金属散热器。降温阶段，箱内空气可能先降温，样品因热容大而表面较暖；升温/加湿阶段，样品表面可能滞后于空气而低于露点。样品若在试验中反复断电冷却、或开门后重新加湿，也容易出现凝露。应把样品表面热电偶与箱内温湿度传感器分开布置，记录表面温度；对关键样品，宁可在升温阶段先升温到露点以上再加湿，或按设备/标准规定的升降温曲线做。 </p><div class="callout warn"><div class="callout-title">“不凝露”是条件，不是设备标签</div><p>很多湿热箱标注“不凝露”，但那是针对特定升温/加湿程序与空箱状态。负载、样品热容、开门、风扇位置与样品表面温度都可能让局部低于露点。判断是否凝露，要看你这个样品在试验中的表面温度曲线与露点曲线，而不是箱体铭牌。</p></div><h2 id="三、试验类型-稳态湿热、循环湿热、thb、hast-与盐雾" tabindex="-1">三、试验类型：稳态湿热、循环湿热、THB、HAST 与盐雾 <a class="header-anchor" href="#三、试验类型-稳态湿热、循环湿热、thb、hast-与盐雾" aria-label="Permalink to &quot;三、试验类型：稳态湿热、循环湿热、THB、HAST 与盐雾&quot;">​</a></h2><p> 不同试验对应不同的失效机理与加速逻辑。稳态湿热（如 IEC 60068-2-78）在恒定温度与 RH 下保持较长时间，考察吸湿、绝缘下降、材料膨胀与腐蚀；循环湿热（如 IEC 60068-2-30，典型的 25°C/40°C 循环）通过升降温与高湿交替制造凝露与呼吸效应；复合循环（IEC 60068-2-38）进一步叠加温度循环。温度-湿度-偏压（Temperature Humidity Bias，THB，如 JESD22-A101）在 85°C/85% RH 下给器件加偏压，模拟长期工作；HAST（Highly Accelerated Temperature and Humidity Stress Test，JESD22-A110）则在 110–130°C、较高蒸气压下加速，时间短但应力高；无偏压 HAST（JESD22-A118）用于封装/材料的吸湿与界面评估；高压蒸煮（autoclave，JESD22-A102）用饱和蒸汽与压力加速。 </p><p> 盐雾试验属于另一种失效域：ISO 9227 的中性盐雾（NSS，35°C、5% NaCl、pH 6.5–7.2）、酸性盐雾（AASS，35°C、pH 3.1–3.3）与铜加速醋酸盐雾（CASS，50°C、pH 3.1–3.3）考察镀层、涂层、连接器与外壳的腐蚀，以及缝隙/划痕处的腐蚀蔓延。盐雾与湿热不是同一个加速模型：盐雾没有简单的“时间折算”，也不能直接推断户外寿命；它的价值在于筛选材料/镀层/防护设计的相对优劣与工艺缺陷，具体判据按产品规范。 </p><div class="table-wrap"><table class="data"><caption>表 1　常见湿热/盐雾试验类型与条件（条件：以现行标准、器件规范与产品试验大纲为准；本表为常见归纳）</caption><thead><tr><th>试验</th><th>常见条件</th><th>是否加偏压</th><th>主要目的/失效域</th><th>注意</th></tr></thead><tbody><tr><td>稳态湿热（IEC 60068-2-78）</td><td>如 40°C/93% RH、85°C/85% RH；时间按规范</td><td>可无偏压</td><td>吸湿、绝缘/材料劣化、腐蚀</td><td>凝露与样品表面温度；湿度均匀性</td></tr><tr><td>循环湿热（IEC 60068-2-30）</td><td>25°C/95% 与 40°C/95% 交替，12 h+12 h 等</td><td>可无偏压</td><td>呼吸效应、凝露、界面劣化</td><td>升降温速率与样品热滞后</td></tr><tr><td>THB（JESD22-A101）</td><td>85°C/85% RH，常见 1000 h</td><td>是</td><td>长期偏压下的腐蚀、迁移、漏电</td><td>偏压使电化学迁移加速；凝露风险更高</td></tr><tr><td>HAST（JESD22-A110）</td><td>110°C/85%、120°C/100%、130°C/85% RH；常见 96/264 h</td><td>是</td><td>短时间加速吸湿/腐蚀/迁移</td><td>压力容器；机理是否一致；水蒸气分压与总压</td></tr><tr><td>无偏压 HAST（JESD22-A118）</td><td>110°C/85%、130°C/85% 等</td><td>否</td><td>封装吸湿、分层、界面</td><td>无偏压时电化学机理不同</td></tr><tr><td>高压蒸煮（JESD22-A102）</td><td>约 121°C、100% RH、饱和蒸汽</td><td>可无</td><td>封装/材料抗湿、分层</td><td>压力与温度安全；与 HAST 条件不可混用</td></tr><tr><td>盐雾（ISO 9227）</td><td>NSS 35°C/5% NaCl/pH 6.5–7.2；AASS 35°C/pH 3.1–3.3；CASS 50°C/pH 3.1–3.3</td><td>否</td><td>镀层/涂层/连接器腐蚀与防护</td><td>无通用寿命折算；浓度、pH、沉降率与清洗方法</td></tr></tbody></table></div><h2 id="四、设备-湿热箱、hast-压力容器与盐雾箱" tabindex="-1">四、设备：湿热箱、HAST 压力容器与盐雾箱 <a class="header-anchor" href="#四、设备-湿热箱、hast-压力容器与盐雾箱" aria-label="Permalink to &quot;四、设备：湿热箱、HAST 压力容器与盐雾箱&quot;">​</a></h2><p> 湿热箱的核心是温度控制（加热/制冷/循环风）与湿度控制（蒸汽加湿/冷凝去湿/干湿球或电容式传感器），关键指标是温湿度均匀性、波动度、升降温/加湿速率、负载能力与凝露控制。箱内传感器通常装在回风/出风口附近，不等于样品表面；负载大、样品发热或吸湿时，局部温湿度会偏离设定。应该记录传感器位置、样品表面温度、负载与开门次数，并用独立温湿度记录仪交叉验证。水质（去离子水/蒸馏水）、加湿器结垢、排水与长期漂移也要纳入维护。 </p><p> HAST 设备是带压力与温度控制的高压容器：温度可到 110–130°C，RH 通过水蒸气分压与饱和蒸气压之比控制，压力随温度与 RH 上升（130°C/85% 时水蒸气分压约 2.25 atm，若腔内有空气总压更高）。设备需要压力安全阀、门联锁、超温/超压保护、冷却/泄压程序与校准的压力/温度/湿度传感器。HAST 样品通常要加偏压，需考虑高压/大电流引线、绝缘、凝露与干燥；开箱前必须降温、泄压、确认样品电容放电。HAST 的加速倍率高，但并不是所有失效机理都与 85/85 一致（见下节）。 </p><p> 盐雾箱通过压缩空气雾化盐水，维持箱内温度、盐雾沉降率与 pH；需要定期校准沉降率、盐浓度、pH 与温度，清洗喷嘴与箱体，避免盐结晶堵塞。NSS/AASS/CASS 的溶液与温度不同，CASS 还加氯化铜与乙酸；试验后要按标准清洗、干燥并在规定时间内检查。盐雾试验的“结果”依赖样品清洗、划痕制备、放置角度、盐雾沉降率与暴露时间；不同实验室的差异往往来自这些操作细节，而不是箱体本身。 </p><div class="table-wrap"><table class="data"><caption>表 2　三类设备的能力、控制量与常见边界（条件：常规研发/质量试验；HAST 与高压蒸煮须以设备许可与压力容器安全规程为准）</caption><thead><tr><th>设备</th><th>主要控制量</th><th>适合的试验</th><th>常见边界/误判</th></tr></thead><tbody><tr><td>湿热箱</td><td>干球温度、RH；升降温/加湿速率；均匀性</td><td>稳态/循环湿热、THB、凝露试验</td><td>箱内 RH 不等于样品表面；冷点凝露；负载与开门影响</td></tr><tr><td>HAST</td><td>温度、RH（水蒸气分压）、压力、偏压</td><td>加速吸湿、腐蚀、电化学迁移</td><td>机理转移；压力/安全；样品干燥与开箱；偏压引线</td></tr><tr><td>高压蒸煮</td><td>饱和蒸汽温度/压力</td><td>封装分层、材料吸湿</td><td>与 HAST 条件不同；压力安全；样品爆裂</td></tr><tr><td>盐雾箱</td><td>温度、盐浓度、pH、沉降率、雾化压力</td><td>镀层/涂层/连接器腐蚀与防护</td><td>无通用时间折算；沉降率/pH/清洗；只测外观会漏功能失效</td></tr><tr><td>辅助测量</td><td>表面热电偶、独立记录仪、露点仪、绝缘/漏电测试</td><td>判定凝露、实际应力与失效</td><td>只信箱体面板；不开箱测电性能；不记录校准与位置</td></tr></tbody></table></div><h2 id="五、加速模型-peck、arrhenius-与失效机理" tabindex="-1">五、加速模型：Peck、Arrhenius 与失效机理 <a class="header-anchor" href="#五、加速模型-peck、arrhenius-与失效机理" aria-label="Permalink to &quot;五、加速模型：Peck、Arrhenius 与失效机理&quot;">​</a></h2><p> 湿气加速常用 Peck 模型：<code>AF = (RH<sub>stress</sub>/RH<sub>use</sub>)<sup>−n</sup> × exp[(E<sub>a</sub>/k)(1/T<sub>use</sub> − 1/T<sub>stress</sub>)]</code>，其中温度用 K，<code>k = 8.617×10⁻⁵ eV/K</code>，<code>E<sub>a</sub></code> 是激活能（eV），<code>n</code> 是湿度指数。文献与工程中常见 <code>E<sub>a</sub></code> 约 0.7–0.9 eV、<code>n</code> 约 2.7–3.0（具体取决于材料/机理）；这两个参数不是通用常数，必须结合失效机理、产品数据与试验验证选择。HAST 还有电压加速项、压力/冷凝项与不同的水汽活度，Peck 式只适用于“湿度扩散/腐蚀”主导且机理不随应力改变的场合。 </p><p> 加速模型的边界比公式本身更重要。第一，机理一致：85/85 下是电化学迁移，130/85 下可能变成另一种腐蚀或封装分层；如果失效模式变了，外推的时间没有意义。第二，应力不能超过材料/封装的物理极限（玻璃化转变、焊球熔点、电解液沸腾、封装爆裂）；HAST 的温度/RH 可能导致与使用条件不同的吸湿饱和与压力效应。第三，样本量与统计：加速寿命外推需要多应力、多样本与失效分布（如 Weibull）支撑；用 3 个样品、96 h 无失效就宣称“10 年寿命”不成立。第四，温度循环与湿度循环的加速不同（如 Norris–Landzberg 类模型用于焊点疲劳），不能拿 Peck 式去折算温度循环。 </p><pre><code>Peck 湿度加速模型（仅用于机理一致时的量级估算）：
  AF = (RH_s / RH_u)^(-n) × exp[(Ea/k) × (1/T_u - 1/T_s)]
    RH_s, RH_u   应力/使用条件的相对湿度（%）
    T_s, T_u     应力/使用条件温度（K）
    Ea           激活能（eV，常见 0.7–0.9 量级，视材料/机理）
    n            湿度指数（常见 2.7–3.0 量级，视材料/机理）
    k            8.617e-5 eV/K
  例（Ea=0.8 eV, n=3.0，仅示意）：
    使用 85 C/85%，应力 130 C/85%：
      AF = (85/85)^(-3) × exp[(0.8/8.617e-5)(1/358.15 - 1/403.15)]
         ≈ 18.1
      96 h 应力 ≈ 1733 h 使用（约 72 天）；1000 h 使用 ≈ 55 h 应力
    使用 40 C/90%，应力 130 C/85%：
      AF ≈ 889；96 h 应力 ≈ 85,331 h 使用（约 9.7 年）
    使用 85/85，应力 110 C/85%：AF ≈ 5.4；120 C/100%：AF ≈ 6.2
  敏感性：
    Ea=0.7,n=2.7 → AF≈12.6；Ea=0.9,n=3.0 → AF≈25.9（96 h 分别约 1207/2489 h）
  结论：
    相同的 96 h HAST，按不同文献参数可差 2 倍；
    AF 不是标准规定的固定值，不能直接用于“寿命承诺”；
    必须在同一失效机理、相同失效判据、足够样本下验证。

  饱和蒸气压（HAST 压力参考）：
    110 C ≈ 143 kPa；120 C ≈ 198 kPa；130 C ≈ 269 kPa
    130 C/85% 的水蒸气分压 ≈ 0.85 × 269 ≈ 228 kPa（约 2.25 atm）
    若腔内有空气，总压还要高于水蒸气分压；具体以设备与规范为准。</code></pre><h2 id="六、可运行-demo-露点、hast-压力与加速时间" tabindex="-1">六、可运行 Demo：露点、HAST 压力与加速时间 <a class="header-anchor" href="#六、可运行-demo-露点、hast-压力与加速时间" aria-label="Permalink to &quot;六、可运行 Demo：露点、HAST 压力与加速时间&quot;">​</a></h2><p> 下面的脚本计算 85/85、40/90、25/95 与 85/70 的饱和蒸气压、露点与绝对湿度，判断 85/85 箱内 78°C、81°C、83°C 三种样品表面的凝露余量；用 Antoine 式估算 110–130°C 的饱和蒸气压与水蒸气分压；最后按 Peck 模型计算 HAST 相对 85/85 或 40/90 的加速因子与等效时间，并做参数敏感性。模型为<strong>构造算例</strong>，不能用于具体产品寿命承诺。运行命令：<code>python humidity_demo.py</code>（仅标准库）。 </p><pre><code># humidity_demo.py -- 露点、HAST 压力与 Peck 加速时间（纯标准库）
import math

RV = 461.5          # 水蒸气气体常数 J/(kg·K)
K_BOLTZ = 8.617e-5  # eV/K

def psat_kpa(t_c):
    &quot;&quot;&quot;饱和水蒸气压：&lt;100 C 用 Magnus；&gt;=100 C 用 Antoine（99-374 C 系数）。&quot;&quot;&quot;
    if t_c &lt; 100.0:
        return 0.61094 * math.exp(17.625 * t_c / (t_c + 243.04))
    # Antoine: log10(P_mmHg) = A - B/(T+C)，T 为 C；8.14019/1810.94/244.485
    mmhg = 10 ** (8.14019 - 1810.94 / (t_c + 244.485))
    return mmhg * 0.133322

def dew_point_c(t_c, rh_pct):
    a = math.log(rh_pct / 100.0) + 17.625 * t_c / (243.04 + t_c)
    return 243.04 * a / (17.625 - a)

def abs_humidity_g_m3(t_c, rh_pct):
    pv = psat_kpa(t_c) * rh_pct / 100.0          # kPa
    return pv * 1_000_000.0 / (RV * (t_c + 273.15))  # g/m3

for t, rh in [(85, 85), (40, 90), (25, 95), (85, 70)]:
    td = dew_point_c(t, rh)
    ah = abs_humidity_g_m3(t, rh)
    print(f&quot;T={t:2d} C, RH={rh:2d}%: psat={psat_kpa(t):6.2f} kPa, dew point={td:5.2f} C, abs.humidity={ah:6.1f} g/m3&quot;)

print(&quot;\\n凝露余量（85 C/85% 箱内，露点约 81.0 C）：&quot;)
td = dew_point_c(85, 85)
for ts in (78.0, 81.0, 83.0):
    m = ts - td
    if m &lt; 0:
        note = &quot;低于露点 -&gt; 会凝露&quot;
    elif m &lt; 1.0:
        note = &quot;余量 &lt;1 K -&gt; 临界，可能凝露&quot;
    else:
        note = &quot;高于露点 -&gt; 不凝露&quot;
    print(f&quot;  样品表面 {ts:5.1f} C: 余量 {m:+5.2f} K -&gt; {note}&quot;)

print(&quot;\\nHAST 压力（只算水蒸气分压；若腔内有空气，总压还要高于此值）：&quot;)
for t, rh in [(110, 85), (120, 100), (130, 85)]:
    ps = psat_kpa(t)
    pv = ps * rh / 100.0
    print(f&quot;  {t} C / {rh}% RH: psat={ps:6.1f} kPa, p_vapor={pv:6.1f} kPa (abs), 约 {pv/101.325:4.2f} atm 水蒸气分压&quot;)

def peck_af(t_use, rh_use, t_stress, rh_stress, ea_ev=0.8, n=3.0):
    # T 必须用 K；AF = (RH_s/RH_u)^(-n) * exp(Ea/k*(1/T_u - 1/T_s))
    t1 = t_use + 273.15
    t2 = t_stress + 273.15
    f_rh = (rh_stress / rh_use) ** (-n)
    f_t = math.exp(ea_ev / K_BOLTZ * (1.0/t1 - 1.0/t2))
    return f_rh * f_t

print(&quot;\\nPeck 加速因子（示例参数 Ea=0.8 eV, n=3.0；仅说明量级，不是标准规定）：&quot;)
for t_s, rh_s in [(130, 85), (120, 100), (110, 85)]:
    af = peck_af(85, 85, t_s, rh_s)
    print(f&quot;  85 C/85% 使用条件 vs {t_s} C/{rh_s}% 应力: AF={af:5.2f}; 96 h 应力 ≈ {96*af:7.0f} h 使用; 1000 h 使用 ≈ {1000/af:4.1f} h 应力&quot;)
af_40 = peck_af(40, 90, 130, 85)
print(f&quot;  40 C/90% 使用条件 vs 130 C/85% 应力: AF={af_40:6.1f}; 96 h 应力 ≈ {96*af_40:8.0f} h 使用 (约 {96*af_40/8760:.2f} 年)&quot;)

print(&quot;\\n参数敏感性（130 C/85% vs 85 C/85%，96 h 应力）：&quot;)
for ea, n in [(0.7, 2.7), (0.8, 3.0), (0.9, 3.0)]:
    af = peck_af(85, 85, 130, 85, ea_ev=ea, n=n)
    print(f&quot;  Ea={ea:.1f} eV, n={n:.1f}: AF={af:5.2f}, 96 h -&gt; {96*af:6.0f} h (约 {96*af/8760:.2f} 年)&quot;)

print(&quot;\\n盐雾条件（ISO 9227，示意；以最新版为准）：NSS 35 C/5% NaCl/pH 6.5-7.2；AASS 35 C/pH 3.1-3.3；CASS 50 C/pH 3.1-3.3&quot;)</code></pre><pre><code>预期输出（实际运行，2026-12 本机 Python 3.12；构造算例）：
T=85 C, RH=85%: psat= 58.80 kPa, dew point=80.97 C, abs.humidity= 302.4 g/m3
T=40 C, RH=90%: psat=  7.37 kPa, dew point=38.04 C, abs.humidity=  45.9 g/m3
T=25 C, RH=95%: psat=  3.16 kPa, dew point=24.14 C, abs.humidity=  21.8 g/m3
T=85 C, RH=70%: psat= 58.80 kPa, dew point=76.28 C, abs.humidity= 249.0 g/m3

凝露余量（85 C/85% 箱内，露点约 81.0 C）：
  样品表面  78.0 C: 余量 -2.97 K -&gt; 低于露点 -&gt; 会凝露
  样品表面  81.0 C: 余量 +0.03 K -&gt; 余量 &lt;1 K -&gt; 临界，可能凝露
  样品表面  83.0 C: 余量 +2.03 K -&gt; 高于露点 -&gt; 不凝露

HAST 压力（只算水蒸气分压；若腔内有空气，总压还要高于此值）：
  110 C / 85% RH: psat= 143.4 kPa, p_vapor= 121.9 kPa (abs), 约 1.20 atm 水蒸气分压
  120 C / 100% RH: psat= 198.0 kPa, p_vapor= 198.0 kPa (abs), 约 1.95 atm 水蒸气分压
  130 C / 85% RH: psat= 268.7 kPa, p_vapor= 228.4 kPa (abs), 约 2.25 atm 水蒸气分压

Peck 加速因子（示例参数 Ea=0.8 eV, n=3.0；仅说明量级，不是标准规定）：
  85 C/85% 使用条件 vs 130 C/85% 应力: AF=18.06; 96 h 应力 ≈    1733 h 使用; 1000 h 使用 ≈ 55.4 h 应力
  85 C/85% 使用条件 vs 120 C/100% 应力: AF= 6.17; 96 h 应力 ≈     593 h 使用; 1000 h 使用 ≈ 162.0 h 应力
  85 C/85% 使用条件 vs 110 C/85% 应力: AF= 5.43; 96 h 应力 ≈     521 h 使用; 1000 h 使用 ≈ 184.3 h 应力
  40 C/90% 使用条件 vs 130 C/85% 应力: AF= 888.9; 96 h 应力 ≈    85331 h 使用 (约 9.74 年)

参数敏感性（130 C/85% vs 85 C/85%，96 h 应力）：
  Ea=0.7 eV, n=2.7: AF=12.58, 96 h -&gt;   1207 h (约 0.14 年)
  Ea=0.8 eV, n=3.0: AF=18.06, 96 h -&gt;   1733 h (约 0.20 年)
  Ea=0.9 eV, n=3.0: AF=25.92, 96 h -&gt;   2489 h (约 0.28 年)

盐雾条件（ISO 9227，示意；以最新版为准）：NSS 35 C/5% NaCl/pH 6.5-7.2；AASS 35 C/pH 3.1-3.3；CASS 50 C/pH 3.1-3.3</code></pre><p> 读结果时注意三个边界。第一，85/85 箱内表面 81.0°C 时余量只有 0.03 K，实际测量中表面热电偶误差、±0.5 K 的均匀性就足以让结论翻转，因此工程上应留 2–3 K 余量，而不是卡在露点上。第二，HAST 的饱和蒸气压不是总压：130°C/85% 时水蒸气分压约 228 kPa（2.25 atm），若腔体内有空气，总压更高；设备压力表读数、安全阀设定与规范条件必须区分绝对/表压。第三，Peck 参数在 Ea=0.7–0.9 eV、n=2.7–3.0 范围内就让 96 h 的等效时间从 1207 h 变到 2489 h（约 2 倍）；因此 Demo 的数字只能作为量级检查，不能作为寿命结论。 </p><h2 id="七、失效反例-湿度读数正常-样品却-过测试" tabindex="-1">七、失效反例：湿度读数正常，样品却“过测试” <a class="header-anchor" href="#七、失效反例-湿度读数正常-样品却-过测试" aria-label="Permalink to &quot;七、失效反例：湿度读数正常，样品却“过测试”&quot;">​</a></h2><p><strong>现象：</strong>一批模块做 85/85、1000 h、带偏压的湿热试验，按计划在 500 h 中间读一次漏电流；漏电流普遍上升，部分样品在 700 h 失效。试验报告记录“箱体 85°C/85% 正常，试验有效”。但同一批样品在另一个实验室的 85/85（THB）1000 h 中没有失效。 </p><p><strong>根因：</strong>第一，样品在箱内的位置靠近出风口/门边，表面温度在加湿稳定阶段低于露点，出现局部凝露；偏压 + 凝露 + 助焊剂残留使电化学迁移加速，失效机理从“高湿气扩散”变成“液膜电化学”。第二，箱体湿度传感器在回风口，读数 85%，但样品附近实际 RH 因加热/负载与气流分布不同，可能更高或出现局部冷凝。第三，两个实验室的偏压、样品清洗、助焊剂残留与开箱后干燥/测试间隔不同，导致可重复性差。第四，报告只写了箱体设定，没有表面温度、露点余量、负载与偏压记录。 </p><p><strong>验证：</strong>在样品表面贴热电偶，按加湿/升温曲线记录表面温度与箱内露点；用独立温湿度记录仪放在样品附近；对比“样品放在出风口/门边”与“样品放在转架中央”的漏电流；检查是否为凝露导致（外观、枝晶、开箱后干燥复测）；与未加偏压/未凝露的对照样品比较；再在 HAST 或 85/85 无凝露条件下复测，看失效是否消失。若表面温度始终高于露点 2–3 K 仍失效，则更可能是偏压/污染/材料问题。 </p><p><strong>对策：</strong>试验大纲中明确样品表面温度与露点余量（如 ≥2–3 K）、升温/加湿顺序、负载与偏压、样品位置与清洗/干燥流程；用独立记录仪与表面热电偶监控；避免箱内冷点与风扇直吹；对需要偏压的样品，检查偏压引线绝缘与凝露短路风险；报告记录箱体曲线、样品表面温度、RH 传感器校准、试验前后电性能与失效分析。若目的是评估长期吸湿，HAST 可作为加速筛选，但必须先验证机理一致与失效判据一致。 </p><div class="table-wrap"><table class="data"><caption>表 3　湿度/盐雾相关失效机理、对应试验与判据（条件：电子组件/模块；具体判据按产品规范与失效分析）</caption><thead><tr><th>失效机理</th><th>典型表现</th><th>适用试验</th><th>关键读数量</th><th>加速边界</th></tr></thead><tbody><tr><td>吸湿/膨胀/分层</td><td>封装鼓包、界面分层、参数漂移</td><td>稳态湿热、无偏压 HAST、高压蒸煮</td><td>重量变化、超声扫描、绝缘/损耗</td><td>与回流焊/温度循环机理不同；HAST 可能过饱和</td></tr><tr><td>电化学迁移</td><td>焊盘间枝晶、漏电/短路</td><td>THB、偏压 HAST</td><td>漏电流、绝缘电阻、显微/EDS</td><td>需要偏压、污染与液膜；无偏压试验不适用</td></tr><tr><td>腐蚀（Ag/Cu/焊料）</td><td>变色、腐蚀产物、接触电阻升高</td><td>THB、HAST、盐雾</td><td>外观、接触电阻、截面/EDS</td><td>盐雾无通用时间折算；污染物/镀层相关</td></tr><tr><td>涂层/镀层起泡/锈蚀</td><td>起泡、锈点、划痕蔓延</td><td>盐雾（NSS/AASS/CASS）</td><td>外观评级、附着力、划痕扩展</td><td>不能直接外推户外寿命；需相关性试验</td></tr><tr><td>连接器/端子接触劣化</td><td>接触电阻升高、间歇开路</td><td>湿热、盐雾、温度循环</td><td>四线接触电阻、插拔力、外观</td><td>微动/振动与腐蚀耦合；单一试验不足</td></tr><tr><td>封装“爆米花”</td><td>分层/开裂（回流时）</td><td>MSL 吸湿 + 回流，不是 85/85</td><td>超声/截面、外观</td><td>与湿热加速不同；勿用 Peck 折算</td></tr></tbody></table></div><div class="callout warn"><div class="callout-title">HAST、高压蒸煮与盐雾的安全边界</div><p>HAST/蒸煮是带压高温容器：130°C/85% 时水蒸气分压已超过 2 atm；开箱、泄压、冷却前不得强行开门，须确认压力表归零、温度降至安全值并遵守设备联锁。盐雾箱的酸性盐雾（pH 3 左右）会刺激皮肤与眼睛，CASS 还含铜盐；操作要戴护目镜/手套、通风，试验后按规范清洗处置。带偏压样品可能同时存在高压、大电流与凝露，开箱前必须断电、放电、干燥并确认无残余电压。</p></div><h2 id="八、试验与检查清单" tabindex="-1">八、试验与检查清单 <a class="header-anchor" href="#八、试验与检查清单" aria-label="Permalink to &quot;八、试验与检查清单&quot;">​</a></h2><ol class="steps"><li>先确定目的与失效机理：是吸湿分层、电化学迁移、腐蚀还是涂层防护？据此选稳态/循环/THB/HAST/盐雾，不把 85/85 当万能。</li><li>在样品表面与箱内关键位置布热电偶/独立温湿度记录仪；计算露点与表面余量（建议 ≥2–3 K），确认升降温/加湿顺序不导致凝露。</li><li>记录箱体校准、RH 传感器位置、负载、偏压、样品位置、样品是否发热、开门次数、水质与加湿器维护。</li><li>偏压样品检查引线绝缘、限流、保险与开箱放电流程；先确认加湿/升温期间不会因凝露短路。</li><li>按产品规范设置持续时间与中间读数；记录失效时间、失效模式与试验条件，保留对照样品与失效分析（外观/截面/EDS）。</li><li>HAST/蒸煮：确认压力/温度/RH 设定、压力安全阀、门联锁、冷却泄压程序；区分水蒸气分压与总压、绝对压力与表压。</li><li>盐雾：核对 NSS/AASS/CASS 的盐浓度、pH、温度、沉降率；按标准清洗干燥与检查，记录放置角度、划痕与评级方法。</li><li>外推寿命前确认机理一致、样本量足够、加速模型适用与失效判据一致；报告同时给出极限条件与不确定度，不做无依据寿命承诺。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文的温湿度、露点、HAST 水蒸气分压与 Peck 等效时间均为<strong>构造算例</strong>，用于说明计算与试验逻辑；Peck 参数（Ea、n）随材料与失效机理变化，不能作为通用寿命常数。试验条件、判据与时长须以产品规范、JESD/IEC/ISO 现行标准与设备说明书为准；本文不构成寿命认证或安全评估。高压/高温容器与酸性盐雾存在人身风险，必须遵守实验室安全规程与设备联锁。 文中工程判断属 D 级经验，需结合本实验室复测与风险评审使用。</p><ol><li><strong>IEC 60068-2-78（现行版），Environmental testing — Part 2-78: Test Cab: Damp heat, steady state</strong>：稳态湿热试验的温度/湿度/时间与程序要求。等级：B。</li><li><strong>IEC 60068-2-30（现行版），Test Db: Damp heat, cyclic (12 h + 12 h cycle)</strong>：循环湿热试验条件与程序，用于理解凝露/呼吸效应。等级：B。</li><li><strong>JESD22-A110（现行版），Highly Accelerated Temperature and Humidity Stress Test (HAST)</strong>：带偏压 HAST 条件（110°C/85%、120°C/100%、130°C/85% 等）与程序；具体条件/时长以标准原文为准。等级：B。</li><li><strong>JESD22-A101（现行版），Steady State Temperature Humidity Bias Life Test</strong>：85°C/85% RH 带偏压 THB 的试验方法。等级：B。</li><li><strong>JESD22-A118（现行版），Accelerated Moisture Resistance — Unbiased HAST</strong>：无偏压 HAST 的吸湿/分层评估方法。等级：B。</li><li><strong>ISO 9227（现行版），Corrosion tests in artificial atmospheres — Salt spray tests</strong>：NSS/AASS/CASS 的溶液、pH、温度与试验方法。等级：B。</li><li><strong>Vaisala, Humidity Conversion Formulas（应用说明，现行版）</strong>：相对湿度、露点、绝对湿度与混合比换算公式；Magnus/Tetens 近似与适用范围参考。等级：B。</li><li><strong>Peck, D. S.，1986，“Comprehensive Model for Humidity Testing Correlation”，IEEE International Reliability Physics Symposium（IRPS）</strong>：湿度加速模型的经典文献；Ea、n 需按材料/机理取值，不能通用化。等级：C。</li></ol><p> 相关页面：<a href="/device/07-environment-emc/01-thermal-chamber.html">高低温箱：温度、均匀性与温变速率</a> · <a href="/device/07-environment-emc/02-vibration-shock.html">振动与冲击试验</a> · <a href="/device/07-environment-emc/04-insulation-hipot.html">绝缘与耐压测试</a> · <a href="/device/07-environment-emc/07-emc-receiver-antennas.html">EMC 接收机、天线与测试场地</a> · <a href="/device/07-environment-emc/">环境与 EMC 试验（章节入口）</a>。截至 2026-12，本文为工程试验方法说明，不替代标准原文、设备手册与实验室安全评审。 </p>`,41)])])}const u=a(s,[["render",r]]);export{C as __pageData,u as default};
