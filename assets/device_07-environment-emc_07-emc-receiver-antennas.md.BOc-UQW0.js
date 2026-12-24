import{_ as d,o as a,c as e,a6 as n}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"EMC 接收机、天线与测试场地：从底噪到检波","description":"从 EMI 接收机的预选、RBW、QP/AV 时间常数与底噪，讲到天线因子、3 m/10 m 场地与 NSA，解释两家实验室为何差 6 dB，并给出读数修正与不确定度的可复算实例。","frontmatter":{"title":"EMC 接收机、天线与测试场地：从底噪到检波","description":"从 EMI 接收机的预选、RBW、QP/AV 时间常数与底噪，讲到天线因子、3 m/10 m 场地与 NSA，解释两家实验室为何差 6 dB，并给出读数修正与不确定度的可复算实例。","outline":[2,3]},"headers":[],"relativePath":"device/07-environment-emc/07-emc-receiver-antennas.md","filePath":"device/07-environment-emc/07-emc-receiver-antennas.md","lastUpdated":1798101588000}'),r={name:"device/07-environment-emc/07-emc-receiver-antennas.md"};function o(B,t,i,m,s,l){return a(),e("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">设备 · 07 环境与 EMC 试验 · EMC 接收与场地</div><h1>EMC 接收机、天线与测试场地：从底噪到检波</h1><p class="doc-lead"> 两台实验室测同一台样机，一台报 32 dBµV/m、另一台报 38 dBµV/m，差的 6 dB 并不一定是谁的仪器坏了：天线因子、线缆/前置放大、检波器与驻留、测试距离、场地反射与不确定度都可能各贡献一点。EMC 接收机不是“带宽更窄的频谱仪”，天线因子也不只是加一个数。本页从接收机链路、RBW 与 QP/AV 检波讲起，再落到天线因子、NSA 场地与不确定度判定，给出可复算的修正实例与常见误判。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-ENV-07</span><span class="chip">维度：07 · 环境与 EMC 试验</span><span class="chip tone-brand">对象：EMI 接收机 / 天线因子 / OATS·SAC / 不确定度</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、现场-同一台样机-两家实验室差-6-5-db" tabindex="-1">一、现场：同一台样机，两家实验室差 6.5 dB <a class="header-anchor" href="#一、现场-同一台样机-两家实验室差-6-5-db" aria-label="Permalink to &quot;一、现场：同一台样机，两家实验室差 6.5 dB&quot;">​</a></h2><p> 一台 100 MHz 时钟的工业控制器做 CISPR 32 Class B 辐射发射测试。实验室 A 的报告是 32 dBµV/m，实验室 B 是 38.5 dBµV/m；B 的结果超 30 dBµV/m 限值 8.5 dB，A 却显示还有余量。双方交换原始数据后发现：A 用了频谱仪加双锥天线，读数 24 dBµV，按 8 dB/m 的天线因子估算，漏了线缆与前放修正；B 用 EMI 接收机，120 kHz RBW、QP 检波、按校准 AF 与线缆修正后为 38.5 dBµV/m。除此之外，A 的测试距离/高度扫描、转台角度、环境本底与 EUT 线缆布置也与 B 不同。 </p><p> 这 6.5 dB 不是单一错误，而是“修正链 + 检波/驻留 + 场地 + 布置”的叠加。要判断谁更接近真实值，必须把每个环节拆开：接收机读数是否经过校准、AF/线缆/前放是否加对方向、RBW 与检波器是否满足标准、距离与限值是否匹配、场地 NSA 与环境是否合格、不确定度是否报告。下面从接收机内部链路开始，逐层说明“读数”是怎么变成“场强”的。 </p><div class="callout key"><div class="callout-title">EMC 接收机的四个关键词</div><ul><li><strong>预选与线性</strong>：预选器/衰减/前放决定能不能在强信号旁看清弱信号，0 dB 衰减加前放可能让混频器压缩。</li><li><strong>RBW 与检波</strong>：200 Hz / 9 kHz / 120 kHz / 1 MHz 是 CISPR 的规定带宽；峰值、QP、平均值、RMS-平均对脉冲/宽带信号的响应不同。</li><li><strong>时间常数与驻留</strong>：QP 检波有充放电时间常数，扫太快或驻留不足会低估；终测与预扫的驻留不是一回事。</li><li><strong>换能器修正</strong>：从接收机端口到“EUT 处的场强/骚扰电压”，要加天线因子、LISN 因子、线缆与衰减，并正确扣除前放增益。</li></ul></div><h2 id="二、emi-接收机链路-预选、混频、rbw-与检波" tabindex="-1">二、EMI 接收机链路：预选、混频、RBW 与检波 <a class="header-anchor" href="#二、emi-接收机链路-预选、混频、rbw-与检波" aria-label="Permalink to &quot;二、EMI 接收机链路：预选、混频、RBW 与检波&quot;">​</a></h2><p> 一台符合 CISPR 16-1-1 的 EMI 接收机，可以理解为“带预选器、CISPR 带宽、CISPR 检波器与时间常数”的超外差接收机：输入先经过瞬态限幅/保护、高通或带通预选，再经衰减器、前置放大、混频到中频；中频滤波器提供 200 Hz、9 kHz、120 kHz 或 1 MHz 的 RBW，随后是包络检波与视频滤波，最后送峰值、准峰值（Quasi-Peak，QP）、平均值（Average，AV）或 RMS-平均检波器。预选器抑制带外强信号，防止混频器/中频过载；衰减与前置放大在灵敏度与线性之间折中；中频带宽决定底噪与脉冲响应。 </p><p> “频谱仪 + EMI 选件”与专用接收机的差别，主要不在显示，而在预选、CISPR 带宽/时间常数、检波器与测量时间控制。用普通频谱仪做预扫时，若没有 9 kHz/120 kHz 的 CISPR 带宽、QP 检波与足够的驻留，读数只能作为相对参考；即使有 EMI 选件，也要确认预选器/衰减设置、扫描时间与检波器是否与标准一致。对脉冲骚扰，QP 读数一般低于峰值，但取决于脉冲重复频率、幅度与检波器充放电时间常数；对连续波，峰值、QP、平均值在稳态下接近。把不同检波器的读数混用，是预扫与认证差距的常见来源。 </p><div class="table-wrap"><table class="data"><caption>表 1　CISPR 频段、RBW 与 QP 检波时间常数（常用值；条件：CISPR 16-1-1 现行版，具体以标准原文与接收机实现为准）</caption><thead><tr><th>频段</th><th>典型 RBW</th><th>QP 充电时间常数</th><th>QP 放电时间常数</th><th>适用测量</th></tr></thead><tbody><tr><td>9–150 kHz（Band A）</td><td>200 Hz</td><td>45 ms</td><td>500 ms</td><td>低频传导/工频附近骚扰</td></tr><tr><td>150 kHz–30 MHz（Band B）</td><td>9 kHz</td><td>1 ms</td><td>160 ms</td><td>传导发射（LISN/电流探头）</td></tr><tr><td>30 MHz–1 GHz（Band C）</td><td>120 kHz</td><td>1 ms</td><td>550 ms</td><td>辐射发射（双锥/对数周期/混合天线）</td></tr><tr><td>1–18 GHz（Band D）</td><td>1 MHz</td><td>1 ms</td><td>550 ms</td><td>高频辐射（喇叭天线；限值另定）</td></tr><tr><td>峰值检波</td><td>同上</td><td>—</td><td>—</td><td>预扫/快速定位；可能高于 QP/AV</td></tr><tr><td>平均值/RMS-平均</td><td>同上</td><td colspan="2">按标准/仪器（如 CISPR-AV、RMS-AV）</td><td>部分标准的平均值限值/评估</td></tr></tbody></table></div><p> 底噪决定“能不能看到”。自由空间/室温热噪声密度约 −174 dBm/Hz，接收机噪声系数 <code>NF</code> 与 RBW 决定显示平均噪声电平（Displayed Average Noise Level，DANL）：<code>DANL ≈ −174 + NF + 10log<sub>10</sub>(RBW)</code>（dBm；50 Ω）。9 kHz 与 120 kHz 的底噪差约 11.3 dB；加 20 dB 前放会降低系统等效输入噪声约 20 dB（但受限于前放/接收机线性与过载）。在 120 kHz、NF 10 dB 时，DANL 约 −113.2 dBm，即约 −6.2 dBµV（50 Ω 下 0 dBm = 107 dBµV）；若 AF 为 12 dB/m、线缆 2 dB，等效场强底噪约 7.8 dBµV/m。若待测信号只有 12 dBµV/m，距离底噪只有约 4 dB，测量不确定度会明显增大，需加前放、降低损耗或换更安静的环境。 </p><div class="table-wrap"><table class="data"><caption>表 2　四种检波器的响应与使用（条件：稳态/脉冲/宽带骚扰；具体以适用标准与接收机实现为准）</caption><thead><tr><th>检波器</th><th>典型响应</th><th>适用场景</th><th>容易出错的地方</th></tr></thead><tbody><tr><td>峰值（Peak）</td><td>对包络峰值快速响应；脉冲读数偏高</td><td>预扫、快速定位、部分峰值限值</td><td>与 QP/AV 限值混用；扫太快低估峰值</td></tr><tr><td>准峰值（QP）</td><td>充放电时间常数模拟人耳/干扰主观效应；介于峰值与平均值之间</td><td>CISPR 传导/辐射的 QP 判定</td><td>驻留/扫速不足；与峰值读数直接比；不同频段时间常数不同</td></tr><tr><td>平均值（AV）</td><td>对包络平均；脉冲/宽带读数低</td><td>部分标准的平均值限值或评估</td><td>与峰值/QP 混用；未确认标准是否要求 AV</td></tr><tr><td>RMS-平均</td><td>按真有效值/平均功率响应</td><td>部分标准/现代接收机的 RMS-AV 评估</td><td>与 CISPR-AV 口径不同；比较前确认定义</td></tr></tbody></table></div><h2 id="三、天线与天线因子-把电压变成场强" tabindex="-1">三、天线与天线因子：把电压变成场强 <a class="header-anchor" href="#三、天线与天线因子-把电压变成场强" aria-label="Permalink to &quot;三、天线与天线因子：把电压变成场强&quot;">​</a></h2><p> 接收机端口测到的是电压（dBµV），限值却是电场强度（dBµV/m）；两者之间由天线因子（Antenna Factor，AF）连接。对 50 Ω 系统、远场、规定极化，近似有 <code>E(dBµV/m) = V<sub>rx</sub>(dBµV) + AF(dB/m) + cable_loss(dB) − preamp_gain(dB)</code>；若接有外置衰减器，要加衰减；若用 LISN/电流探头，则改用 LISN 因子或电流探头传输阻抗。AF 的定义与参考阻抗、距离、高度、地面反射、极化与天线类型有关，必须使用与本测试配置匹配的校准数据。 </p><p> 不同频段用不同天线：150 kHz–30 MHz 常用环形/棒状天线测磁场/电场；30–300 MHz 用双锥天线；200/300 MHz–1 GHz 用对数周期天线；宽频测试常用双锥-对数周期混合天线；1 GHz 以上用喇叭/双脊喇叭。天线的高度扫描（典型 1–4 m）、极化（水平/垂直）、转台角度与 EUT 姿态都会改变读数；测试时要取最不利值并记录。天线因子不确定度、线缆/接头、天线与接收机之间的失配、以及天线附近的支架/塔架反射，都是预算项。 </p><pre><code>天线因子修正链（50 Ω，远场，单极化；dB 域）：
  E_dBuV/m = V_rx_dBuV + AF_dB/m + cable_loss_dB + attenuator_dB - preamp_gain_dB
  例（100 MHz，无前放）：
    V_rx = 24.0 dBuV，AF = 12.0 dB/m，cable = 2.0 dB
    E = 24.0 + 12.0 + 2.0 = 38.0 dBuV/m
    CISPR 32 Class B（10 m，30–230 MHz）限值 30 dBuV/m → 超 8.0 dB
  若漏加 AF+cable（14 dB）：
    只看 24 dBuV → 相对 30 dBuV/m 会误判为“余量 +6 dB”
  若加 20 dB 前放（同一场强下 V_rx 变为 44 dBuV）：
    E = 44.0 + 12.0 + 2.0 - 20.0 = 38.0 dBuV/m
    忘减前放会算成 58 dBuV/m，虚高 20 dB
  常见错误：
    - 把 dBuV 当 dBuV/m；把 AF 方向加反（应加 AF，不是减 AF）；
    - 前放增益应减、衰减器应加；漏掉线缆/接头损耗；
    - AF 用错天线/极化/高度/距离；校正因子重复加（接收机已设）；
    - 3 m 与 10 m 限值混用；用自由空间公式替代场地/NSA 校核。
  底噪（50 Ω）：
    DANL ≈ -174 + NF + 10log10(RBW)   [dBm]
    0 dBm = 107 dBuV；9 kHz/NF=10 dB → -124.5 dBm = -17.5 dBuV；
    120 kHz/NF=10 dB → -113.2 dBm = -6.2 dBuV；
    加 20 dB 前放后分别降至约 -37.5/-26.2 dBuV（但要注意线性）。</code></pre><p> 距离与限值必须成套使用。自由空间路径损耗在 3 m 与 10 m 之间相差约 10.46 dB（以 100 MHz 为例：3 m 约 22.0 dB、10 m 约 32.5 dB），但标准给出的 3 m 与 10 m 限值通常相差 10 dB（例如 Class B 10 m 为 30 dBµV/m，3 m 为 40 dBµV/m），并不是把自由空间差值直接搬过去。原因是有限距离下的地面反射、近场与标准规定的测量布置不同。测试报告要写明距离、限值来源与天线高度扫描范围；把 3 m 的读数直接与 10 m 的限值比较，会得到完全错误的余量。 </p><div class="table-wrap"><table class="data"><caption>表 3　辐射发射常用天线与频段（条件：CISPR 32 类设备；汽车电子等应用可能使用不同天线与频段）</caption><thead><tr><th>天线</th><th>典型频段</th><th>主要用途</th><th>使用注意</th></tr></thead><tbody><tr><td>环天线/棒天线</td><td>9 kHz–30 MHz</td><td>低频磁场/电场发射与抗扰度</td><td>近场/人体影响；平衡-不平衡转换；距离与高度</td></tr><tr><td>双锥天线</td><td>30–300 MHz</td><td>低频段辐射发射，宽波束</td><td>尺寸/高度；地面反射；极化；支架散射</td></tr><tr><td>对数周期天线</td><td>200 MHz–1 GHz（或 300–1000 MHz）</td><td>中高频辐射发射，方向性较强</td><td>相位中心随频率移动；对准主瓣；线缆</td></tr><tr><td>混合/双锥-对数周期</td><td>30 MHz–1 GHz 或更宽</td><td>一次扫频覆盖宽频段</td><td>频段交叠处的 AF 校准；方向性过渡</td></tr><tr><td>喇叭/双脊喇叭</td><td>1 GHz 以上</td><td>高频辐射、峰值/平均限值</td><td>AF、波束宽度、距离、线缆损耗与失配</td></tr><tr><td>电流探头</td><td>150 kHz–30 MHz（或更宽）</td><td>线缆共模电流、诊断与 CISPR 25 类测量</td><td>传输阻抗校准；不能直接当远场场强</td></tr></tbody></table></div><h2 id="四、测试场地-oats、sac、fac、tem-gtem-与混响室" tabindex="-1">四、测试场地：OATS、SAC、FAC、TEM/GTEM 与混响室 <a class="header-anchor" href="#四、测试场地-oats、sac、fac、tem-gtem-与混响室" aria-label="Permalink to &quot;四、测试场地：OATS、SAC、FAC、TEM/GTEM 与混响室&quot;">​</a></h2><p> 辐射发射的“场地”决定了反射与环境：开阔试验场（Open Area Test Site，OATS）以金属地面为反射面，要求在 3 m 或 10 m 距离上满足归一化场地衰减（Normalized Site Attenuation，NSA）要求；半电波暗室（Semi-Anechoic Chamber，SAC）在 OATS 的基础上加吸波材料，保留金属地面反射；全电波暗室（Fully Anechoic Chamber，FAC）地面也铺吸波材料，模拟自由空间，常用于天线/EMC 抗扰度或特定标准；TEM/GTEM 小室用传输线场做小型 EUT 的辐射/抗扰度预扫；混响室用高 Q 腔体与搅拌器产生统计均匀场，适合效率/总辐射功率/抗扰度统计测量。不同场地的频率范围、静区、不确定度与适用标准不同，不能用“都在屏蔽室里”就互相替代。 </p><p> 场地是否合格，核心证据是 NSA 或场地验证与背景噪声。NSA 测量用已知天线在参考场地/被测场地上比较传输响应，检查地面反射、吸波材料与几何布置是否符合要求；同时要确认环境本底（广播、开关电源、照明、Wi-Fi/蜂窝）低于限值足够多。EUT 的桌高（常见 0.8 m；落地设备 0.1 m 量级，按标准）、天线距 EUT 的距离（3/10 m）、天线高度扫描 1–4 m、转台 0–360°、双极化、线缆走向与 EUT 负载，都要按标准布置。吸波材料的低频性能、地面平整度、转台与支架的散射都会影响 30–300 MHz 的结果。 </p><div class="table-wrap"><table class="data"><caption>表 4　常见 EMC 测试场地与适用边界（条件：辐射发射/抗扰度与诊断；具体标准适用性以产品类别与认可要求为准）</caption><thead><tr><th>场地</th><th>反射/场特性</th><th>适合</th><th>限制</th></tr></thead><tbody><tr><td>OATS 开阔场</td><td>金属地面反射 + 自由空间</td><td>标准辐射发射（3/10 m）；场地验证成熟</td><td>环境噪声、天气、频率占用；需 NSA 验证</td></tr><tr><td>SAC 半电波暗室</td><td>吸波 + 金属地面反射</td><td>标准辐射发射；3/10 m；常用认证场地</td><td>低频吸波性能、静区/NSA、成本；地面反射控制</td></tr><tr><td>FAC 全电波暗室</td><td>近似自由空间</td><td>天线测量、抗扰度、部分高频测试</td><td>与 OATS/SAC 的限值/程序不完全互换；低频困难</td></tr><tr><td>TEM/GTEM 小室</td><td>横电磁波/场分布受腔体限制</td><td>小型 EUT 预扫、抗扰度、研发诊断</td><td>频率上限受高阶模/尺寸限制；不能直接替代标准场地；相关性需验证</td></tr><tr><td>混响室</td><td>统计均匀、多模场</td><td>效率/TRP、抗扰度统计测量</td><td>低频模式数、搅拌/负载相关；不是所有发射标准的默认场地</td></tr><tr><td>屏蔽室（无吸波）</td><td>强反射、谐振</td><td>传导发射/抗扰度、初步诊断</td><td>辐射读数受反射/谐振影响大，不用于辐射合规判定</td></tr></tbody></table></div><div class="callout warn"><div class="callout-title">SAC 的地面不是“自由空间地面”</div><p>SAC 保留金属地面，测试结果包含地面反射；FAC 则铺满吸波材料。两者的天线高度扫描、限值与 NSA 要求不同，不能把 SAC 的读数套到 FAC/OATS 的限值，也不能用自由空间路径损耗公式替代 NSA 验证。距离从 3 m 换到 10 m 时，限值、场地反射与近场条件都要一起变。</p></div><h2 id="五、不确定度与判定-为什么差-6-db-不奇怪" tabindex="-1">五、不确定度与判定：为什么差 6 dB 不奇怪 <a class="header-anchor" href="#五、不确定度与判定-为什么差-6-db-不奇怪" aria-label="Permalink to &quot;五、不确定度与判定：为什么差 6 dB 不奇怪&quot;">​</a></h2><p> EMC 辐射测量的不确定度通常比传导大：天线因子与校准、线缆/接头、接收机线性与底噪、场地 NSA/反射、环境本底、EUT 定位/极化/线缆布置、转台与高度扫描的重复性、操作员与样品差异，都会贡献。按 GUM 的合成方法，若各分量不相关，合成标准不确定度 <code>u<sub>c</sub> = √(Σu<sub>i</sub>²)</code>，扩展不确定度 <code>U = k·u<sub>c</sub></code>（通常 k=2，约 95% 包含概率）。下表与脚本给出一个示例：即使各分量不大，合成后的 U 也可能达到 5 dB 量级。 </p><p> 有了不确定度，判定就不能只看“读数是否大于限值”。按 ILAC-G8 等判定规则，可以设保护带（guard band）：当读数 <code>E + U</code> 仍低于限值时，可以判定合格；当 <code>E − U</code> 仍高于限值时，可以判定不合格；两者之间属于“不确定/风险共担”区域，需要复测、改善测量不确定度或与相关方约定判定规则。把 32 dBµV/m（U=5.4 dB）与 30 dBµV/m 限值直接比较，会漏掉不确定度；把 38 dBµV/m 判定为不合格，则相对稳健（下界 32.6 &gt; 30）。 </p><pre><code>不确定度与判定（示例，不是认可实验室标定）：
  u_c = √(Σ u_i²)；U = 2 u_c（k=2，约 95%）
  分量（标准不确定度，dB）：
    接收机幅度/线性 0.5；AF 1.0；线缆 0.3；
    场地/NSA/反射 2.0；环境本底 1.0；EUT 定位/极化 1.0
  u_c = √(0.25+1.00+0.09+4.00+1.00+1.00) = 2.71 dB
  U = 2 × 2.71 = 5.42 dB
  例：E = 38.0 dBuV/m → 报告 38.0 ± 5.4 dBuV/m（k=2）
    相对限值 30 dBuV/m：下界 32.6 &gt; 30 → 可判定不合格（示例规则）
  若 E = 33.0 dBuV/m：
    下界 27.6 &lt; 30，上界 38.4 &gt; 30 → 落入保护带，不能直接判合格/不合格
  判定规则应在测试前约定（简单接受、保护带、风险共担等）；
  报告须给出测量值、不确定度、限值、距离、场地与判定方法。</code></pre><h2 id="六、可复算实例-读数、af、底噪与不确定度" tabindex="-1">六、可复算实例：读数、AF、底噪与不确定度 <a class="header-anchor" href="#六、可复算实例-读数、af、底噪与不确定度" aria-label="Permalink to &quot;六、可复算实例：读数、AF、底噪与不确定度&quot;">​</a></h2><p> 下面的脚本把 100 MHz 的一次辐射读数（24 dBµV）按 AF 与线缆修正为 38 dBµV/m，与 CISPR 32 Class B 的 30 dBµV/m 限值比较；同时演示漏加 AF/线缆、20 dB 前放忘减、9 kHz/120 kHz 底噪与不确定度合成。所有数值是<strong>构造算例</strong>，AF、限值与分量均为示例；实际必须以校准数据、适用标准与实验室程序为准。运行命令：<code>python receiver_demo.py</code>（仅标准库）。 </p><pre><code># receiver_demo.py -- EMC 接收机读数、天线因子修正、底噪与不确定度示例
import math

# ---- 1) 100 MHz 辐射读数修正 ----
V_rx = 24.0      # dBuV（接收机读数；无前置放大）
AF = 12.0        # dB/m（天线因子）
cable = 2.0      # dB
preamp = 0.0     # dB
E = V_rx + AF + cable - preamp
limit = 30.0     # CISPR 32 Class B 10 m, 30-230 MHz QP
print(f&quot;E = {V_rx} + {AF} + {cable} - {preamp} = {E:.1f} dBuV/m; limit={limit:.0f}; margin={limit-E:+.1f} dB&quot;)
print(f&quot;若漏加 AF+cable（{AF+cable:.0f} dB），只看 {V_rx:.0f} dBuV，会误判为余量 {limit-V_rx:+.1f} dB&quot;)

# 前置放大情形：同样的场强，接收机读数会高 20 dB
V_rx_amp = E - AF - cable + 20.0
E_amp = V_rx_amp + AF + cable - 20.0
print(f&quot;若有 20 dB 前放：V_rx={V_rx_amp:.1f} dBuV -&gt; E={E_amp:.1f} dBuV/m；&quot;
      f&quot;忘减前放会算成 {V_rx_amp+AF+cable:.1f} dBuV/m（虚高 20 dB）&quot;)

# ---- 2) 底噪与限值余量 ----
def danl_dbm(rbw_hz, nf_db=10.0):
    return -174.0 + nf_db + 10.0 * math.log10(rbw_hz)

for rbw, label in [(9000, &quot;9 kHz&quot;), (120000, &quot;120 kHz&quot;)]:
    p = danl_dbm(rbw)
    v = p + 107.0
    print(f&quot;RBW={label:7s}: DANL={p:7.2f} dBm = {v:6.2f} dBuV; 加 20 dB 前放 = {v-20:6.2f} dBuV&quot;)

# 120 kHz 时，若 E=38 dBuV/m，底噪（无前放）场强约多少
noise_v = danl_dbm(120000) + 107.0
noise_E = noise_v + AF + cable
print(f&quot;120 kHz/NF=10 dB 时，底噪折算场强约 {noise_E:.1f} dBuV/m；信号比它高 {E-noise_E:.1f} dB&quot;)

# ---- 3) 不确定度预算（示例，不是实验室认可值） ----
budget = [
    (&quot;接收机幅度/线性&quot;, 0.5, &quot;B&quot;),
    (&quot;天线因子 AF&quot;, 1.0, &quot;B&quot;),
    (&quot;线缆/接头&quot;, 0.3, &quot;B&quot;),
    (&quot;场地/NSA/反射&quot;, 2.0, &quot;B&quot;),
    (&quot;环境本底&quot;, 1.0, &quot;A/B&quot;),
    (&quot;EUT 定位/极化&quot;, 1.0, &quot;A/B&quot;),
]
rss = math.sqrt(sum(u*u for _, u, _ in budget))
U = 2.0 * rss
print(&quot;\\n不确定度示例（标准不确定度, dB）：&quot;)
for name, u, typ in budget:
    print(f&quot;  {name:16s} {u:4.1f} ({typ})&quot;)
print(f&quot;  RSS={rss:.2f} dB; k=2 -&gt; U={U:.2f} dB&quot;)
print(f&quot;  报告值 E={E:.1f} ± {U:.1f} dBuV/m；相对限值 {limit:.0f} dBuV/m，&quot;
      f&quot;下界 {E-U:.1f} {&#39;仍超限&#39; if E-U &gt; limit else &#39;跨限值，不能直接判合格/不合格&#39;}&quot;)
print(f&quot;  3 m 与 10 m 自由空间路径损耗差: {20*math.log10(10/3):.2f} dB；标准 3 m 限值通常另给，不是简单换算&quot;)</code></pre><pre><code>预期输出（实际运行，2026-12 本机 Python 3.12；构造算例）：
E = 24.0 + 12.0 + 2.0 - 0.0 = 38.0 dBuV/m; limit=30; margin=-8.0 dB
若漏加 AF+cable（14 dB），只看 24 dBuV，会误判为余量 +6.0 dB
若有 20 dB 前放：V_rx=44.0 dBuV -&gt; E=38.0 dBuV/m；忘减前放会算成 58.0 dBuV/m（虚高 20 dB）
RBW=9 kHz  : DANL=-124.46 dBm = -17.46 dBuV; 加 20 dB 前放 = -37.46 dBuV
RBW=120 kHz: DANL=-113.21 dBm =  -6.21 dBuV; 加 20 dB 前放 = -26.21 dBuV
120 kHz/NF=10 dB 时，底噪折算场强约 7.8 dBuV/m；信号比它高 30.2 dB

不确定度示例（标准不确定度, dB）：
  接收机幅度/线性          0.5 (B)
  天线因子 AF           1.0 (B)
  线缆/接头             0.3 (B)
  场地/NSA/反射         2.0 (B)
  环境本底              1.0 (A/B)
  EUT 定位/极化         1.0 (A/B)
  RSS=2.71 dB; k=2 -&gt; U=5.42 dB
  报告值 E=38.0 ± 5.4 dBuV/m；相对限值 30 dBuV/m，下界 32.6 仍超限
  3 m 与 10 m 自由空间路径损耗差: 10.46 dB；标准 3 m 限值通常另给，不是简单换算</code></pre><p> 这个实例与现场那 6.5 dB 的差异可以对上：漏加 AF+线缆是 14 dB 的系统偏差，但同时 A 用了更低的天线因子估值（8 而不是 12 dB/m）与更高读数（24 dBµV 对 23.5 dBµV 左右）等，误差部分抵消；再加上场地/检波/布置差异，最终表现为 6.5 dB。关键不是“谁的数对”，而是双方都把修正链、场地与不确定度写全，才能判断差异是否在预期范围内。 </p><h2 id="七、失效反例-漏加-af-扫太快-预扫-通过-认证超-8-db" tabindex="-1">七、失效反例：漏加 AF + 扫太快，预扫“通过”认证超 8 dB <a class="header-anchor" href="#七、失效反例-漏加-af-扫太快-预扫-通过-认证超-8-db" aria-label="Permalink to &quot;七、失效反例：漏加 AF + 扫太快，预扫“通过”认证超 8 dB&quot;">​</a></h2><p><strong>现象：</strong>研发预扫在 30–230 MHz 读 24 dBµV，工程师直接与 30 dBµV/m 限值比较，认为余量 6 dB；认证用 EMI 接收机、120 kHz RBW、QP 检波、1 s 级驻留，测得约 38.5 dBµV/m，超限 8.5 dB。 </p><p><strong>根因：</strong>第一，漏加天线因子 12 dB/m 与线缆 2 dB，读数被低估 14 dB；这是主因。第二，预扫用频谱仪快速扫描、峰值检波、驻留不足，中频滤波器未完全建立，脉冲/窄带骚扰的读数进一步偏低。第三，预扫的 EUT 线缆长度、转台角度与天线高度没有覆盖认证的最不利布置；现场环境（FM 广播等）在预扫时可能让工程师把某些频点当成“环境噪声”忽略。第四，天线因子用了裸天线的标称值，而不是实际高度/极化/线缆校准数据。 </p><p><strong>验证：</strong>在同一暗室/场地用 EMI 接收机复测，分别记录接收机读数、AF、线缆、前放/衰减；用 9 kHz/120 kHz 规定带宽与 QP 检波，做足够驻留；用两档扫速与两档衰减复测，确认读数稳定；记录 EUT 线缆、转台角度、天线高度/极化与 EUT 工作模式；检查环境本底（EUT 断电）与 AF 校准证书的有效频率/极化。若加 AF 后读数与认证一致、扫速放慢后读数上升，则确认。 </p><p><strong>对策：</strong>预扫也建立“修正链”：LISN 因子/AF/线缆/衰减/前放全部入表，由脚本或表格统一计算；用 CISPR 带宽与 QP 检波（或与认证一致的 EMI 选件）；关键点驻留足够，至少用两档扫速/衰减交叉；记录最不利 EUT 布置与天线高度/极化；给认证留 6–10 dB 余量（低于 30 dBµV/m 的预扫目标应是约 20–24 dBµV/m）。若没有 EMI 接收机，可用频谱仪 + 合适带宽 + 峰值 + 足够驻留做筛查，但必须声明“峰值/未校准”的局限，并把 AF/线缆修正加全。 </p><div class="table-wrap"><table class="data"><caption>表 5　读数修正与判定常见错误速查（条件：辐射发射预扫/认证；按适用标准调整）</caption><thead><tr><th>错误</th><th>表现</th><th>影响量级</th><th>修正</th></tr></thead><tbody><tr><td>dBµV 直接对 dBµV/m 限值</td><td>漏加 AF/线缆，预扫“通过”</td><td>数 dB 至十几 dB（AF 随频率/天线变化）</td><td>先加 AF + 线缆 + 衰减 − 前放，再与限值比</td></tr><tr><td>前放增益漏减/衰减漏加</td><td>读数整体偏高/偏低</td><td>等于前放/衰减值</td><td>核对接收机读数是否已含内置前放，外部链路逐项入表</td></tr><tr><td>3 m 读数对 10 m 限值</td><td>余量判定错误</td><td>约 10 dB 量级</td><td>距离、限值、天线高度、场地成套使用</td></tr><tr><td>扫速/驻留不足</td><td>窄带/脉冲读数偏低，频率偏移</td><td>数 dB</td><td>降低扫速、加长驻留、用两档扫速复测</td></tr><tr><td>检波器混用</td><td>峰值/QP/AV 读数互比</td><td>脉冲骚扰可差数 dB 以上</td><td>按标准选检波器；关键点同时看峰值与 QP</td></tr><tr><td>场地/本底未验证</td><td>反射峰/环境峰被当作 EUT</td><td>数 dB 至不可判定</td><td>NSA/场地验证、EUT 断电本底、复测</td></tr><tr><td>不确定度未报告</td><td>边缘点被判“合格/不合格”</td><td>U 可达 5 dB 量级</td><td>按 GUM/ILAC-G8 报告 U 与判定规则</td></tr></tbody></table></div><h2 id="八、检查清单" tabindex="-1">八、检查清单 <a class="header-anchor" href="#八、检查清单" aria-label="Permalink to &quot;八、检查清单&quot;">​</a></h2><ol class="steps"><li>先确认适用标准、设备类别、频段、限值、测量距离与检波器；3 m/10 m 限值不可混用。</li><li>接收机：预选/衰减/前放设置与线性；RBW 按 CISPR；QP/AV 时间常数与驻留满足标准；记录扫速、驻留与检波器。</li><li>换能器：天线/电流探头型号、AF/传输阻抗、校准有效期、极化/高度/距离；线缆/接头/衰减/前放逐项入表。</li><li>修正方向：AF 加、线缆加、衰减加、前放减；确认接收机是否已内置修正，避免重复。</li><li>场地：NSA/场地验证在有效期内；EUT 断电本底；EUT 布置、线缆长度/走向、转速/负载/模式覆盖最不利。</li><li>测量：天线 1–4 m 高度、双极化、转台 0–360°、最不利 EUT 姿态；保存原始频谱/数据截图与设置。</li><li>不确定度：按 GUM 合成、报告 U 与 k；按约定判定规则处理保护带；边缘点复测或改进测量链。</li><li>安全：接收机输入限幅/衰减防过载；天线塔/转台/暗室门联锁；发射时不得进入；EUT 市电与电池防护。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文的 24 dBµV、AF 12 dB/m、U=5.4 dB 与 38 dBµV/m 等均为<strong>构造算例</strong>，用于说明修正链与判定逻辑；不代表任何具体实验室、天线或设备。实际 AF、LISN 因子、NSA、限值、检波器与不确定度须以校准证书、适用标准、认可实验室程序与现行法规为准；本文不构成合规判定或认证结论。 文中工程判断属 D 级经验，需结合本实验室复测与风险评审使用。</p><ol><li><strong>CISPR 16-1-1（现行版）</strong>：EMI 测量接收机、CISPR 带宽、QP/AV/RMS-平均检波器与时间常数；具体数值以标准原文为准。等级：B。</li><li><strong>CISPR 16-1-4（现行版）</strong>：天线与测试场地；天线因子、NSA 与场地验证的方法基础。等级：B。</li><li><strong>CISPR 16-2-3（现行版）</strong>：辐射骚扰测量方法；3 m/10 m、天线高度扫描、极化、转台与 EUT 布置。等级：B。</li><li><strong>CISPR 16-4-2（现行版）</strong>：EMC 测量不确定度；不确定度分量与报告方法。等级：B。</li><li><strong>CISPR 32（现行版）</strong>：多媒体设备发射要求；Class B 传导/辐射限值与测量配置。等级：B。</li><li><strong>ANSI C63.4（现行版）</strong>：低压电子/电气设备的美国 EMI 测量方法；场地、天线与 EUT 布置实践。等级：B。</li><li><strong>MIL-STD-461G</strong>：军用电子设备电磁发射与敏感度要求；辐射发射测量与天线/场地配置的参考（适用对象与频段不同）。等级：B。</li><li><strong>ILAC-G8:2019，Guidelines on Decision Rules and Statements of Conformity</strong>：合格判定中的保护带、风险共担与报告方式；用于理解“读数+不确定度”的判定逻辑。等级：B。</li></ol><p> 相关页面：<a href="/device/06-rf-microwave/03-spectrum-analyzer.html">频谱分析仪：超外差、RBW 与动态范围</a> · <a href="/device/06-rf-microwave/07-emi-precompliance.html">EMI 预兼容测量：LISN、近场探头与频谱仪设置</a> · <a href="/device/07-environment-emc/03-emc-esd-equipment.html">EMC 与 ESD 试验设备</a> · <a href="/device/06-rf-microwave/04-rf-power-cables.html">射频功率、线缆与连接器</a> · <a href="/device/07-environment-emc/">环境与 EMC 试验（章节入口）</a>。截至 2026-12，本文为工程测量方法说明，不替代认可实验室的 EMC 测试、认证与安全评审。 </p>`,43)])])}const p=d(r,[["render",o]]);export{u as __pageData,p as default};
