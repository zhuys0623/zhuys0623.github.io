import{_ as d,o as r,c as a,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"EMI 预兼容测量：LISN、近场探头与频谱仪设置","description":"从 LISN 修正、近场探头定位到 RBW/检波器/驻留设置，说明自建 EMI 预扫为何会误判，并给出 CISPR 32 限值余量、底噪与 LISN 修正的 Python Demo 和认证差距的边界。","frontmatter":{"title":"EMI 预兼容测量：LISN、近场探头与频谱仪设置","description":"从 LISN 修正、近场探头定位到 RBW/检波器/驻留设置，说明自建 EMI 预扫为何会误判，并给出 CISPR 32 限值余量、底噪与 LISN 修正的 Python Demo 和认证差距的边界。","outline":[2,3]},"headers":[],"relativePath":"device/06-rf-microwave/07-emi-precompliance.md","filePath":"device/06-rf-microwave/07-emi-precompliance.md","lastUpdated":1798101588000}'),e={name:"device/06-rf-microwave/07-emi-precompliance.md"};function o(l,t,i,B,s,c){return r(),a("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">设备 · 06 射频与微波测量 · EMI 预兼容</div><h1>EMI 预兼容测量：LISN、近场探头与频谱仪设置</h1><p class="doc-lead"> 研发实验室里用一台频谱仪、一个 LISN 和几只近场探头做 EMI 预扫，是产品早期最划算的投入；但“预扫通过、认证失败 8 dB”也几乎同样常见。问题通常不在频谱仪不够贵，而在 LISN 修正因子、EUT 线缆布置、RBW/检波器/驻留、近场探头无法换算场强，以及预扫只覆盖了“好工况”。本页把传导与辐射预扫拆成可检查的步骤，用可运行的修正/余量脚本说明读数如何变成判定，并给出认证与预兼容之间的差距边界。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-RF-07</span><span class="chip">维度：06 · 射频与微波测量</span><span class="chip tone-brand">对象：EMI 预扫 / LISN / 近场探头 / 频谱仪</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、现场-预扫-余量充足-认证在-45-mhz-超-8-db" tabindex="-1">一、现场：预扫“余量充足”，认证在 45 MHz 超 8 dB <a class="header-anchor" href="#一、现场-预扫-余量充足-认证在-45-mhz-超-8-db" aria-label="Permalink to &quot;一、现场：预扫“余量充足”，认证在 45 MHz 超 8 dB&quot;">​</a></h2><p> 一台 24 V/100 W 开关电源适配器在研发实验室做 EMI 预扫：传导用 LISN 加频谱仪，峰值检波、10 kHz RBW；辐射用近场探头贴着 PCB 扫了一遍，30–230 MHz 没看到明显热点。工程师判断“可以送认证”。结果认证实验室在 30–230 MHz 测得辐射发射超 Class B 限值约 8 dB，传导在 250 kHz 附近也刚好越限。样机本身没有改版，差异来自测试布置与测量方法：预扫时 EUT 只接了短输出线、1 A 负载，认证时按最不利工况接了 1.8 m 输出线、满载并带锂电池；近场探头只扫了 PCB，没有扫输出线；RBW、检波器与驻留也远比正式测试宽松。 </p><p> 这不是说预扫没有价值。预扫的任务是<strong>更早发现风险、比较改版、定位噪声源</strong>，而不是给出认证结论。要做对，至少要回答三件事：测到的是不是“最终会辐射/传导出去”的量；修正因子与测量设置是否足以支撑比较；EUT 配置与工况是否覆盖了最不利情况。下面按传导、辐射、设置、判据依次展开，并用一个可运行脚本把“读数—修正—限值—余量”串起来。 </p><h2 id="二、预兼容与认证-差的不只是仪器" tabindex="-1">二、预兼容与认证：差的不只是仪器 <a class="header-anchor" href="#二、预兼容与认证-差的不只是仪器" aria-label="Permalink to &quot;二、预兼容与认证：差的不只是仪器&quot;">​</a></h2><p> 正式 EMI 认证通常在认可实验室的屏蔽室/暗室中进行，使用符合 CISPR 16-1-1 的 EMI 接收机（或带 EMI 选件的频谱仪）、经校准的 LISN/天线、符合 CISPR 16-1-4 的场地与标准化的 EUT 布置，并按产品类别标准（CISPR 32、CISPR 11、CISPR 25、CISPR 14 等）确定限值、检波器、带宽、驻留时间、测量距离与试验配置。预兼容没有这些约束，自由度更大，但也因此容易“自定义出一个通过的测试”。 </p><p> 最常见的偏差来源可归为四类。第一类是<strong>EUT 配置</strong>：线缆长度/走向、辅助设备、负载、电池、外壳、接地、工作模式、信道、转速/功率档位。第二类是<strong>测量设置</strong>：RBW、检波器（峰值/准峰值/平均值/RMS-平均）、驻留时间、扫频速度、衰减与前置放大、扫描跨度与点数。第三类是<strong>修正因子</strong>：LISN 因子、天线因子、线缆/接头损耗、衰减器、前置放大器、场地 NSA/反射。第四类是<strong>环境与本底</strong>：广播/无线信号、开关电源、照明、其他设备、地环路。任何一类没对齐，预扫与认证都可能差出好几个 dB。 </p><div class="table-wrap"><table class="data"><caption>表 1　预兼容测量与正式认证的差异点（条件：通用电子设备；具体项目按 CISPR 32 等产品标准与认可实验室方案）</caption><thead><tr><th>维度</th><th>预兼容（研发实验室）</th><th>正式认证</th><th>对结果的影响</th></tr></thead><tbody><tr><td>场地</td><td>普通屏蔽室/安静实验室；近场探头；桌面 LISN</td><td>符合要求的 OATS/SAC/暗室；场地验证（NSA 等）</td><td>反射、环境与场地衰减直接影响辐射读数</td></tr><tr><td>接收设备</td><td>频谱仪、峰值/平均值；带宽可调但未必符合 CISPR</td><td>CISPR 16-1-1 接收机/EMI 选件；QP/AV/RMS-平均</td><td>检波器与时间常数不同，脉冲/宽带骚扰读数不同</td></tr><tr><td>换能器</td><td>LISN、近场探头、简易天线；修正可能不完整</td><td>校准 LISN、天线/电流探头；修正因子可追溯</td><td>漏 LISN 因子、AF、线缆损耗直接造成系统偏差</td></tr><tr><td>EUT 配置</td><td>典型/方便接线的配置</td><td>标准规定的最不利布置：线缆长度/走向、负载、电池、模式</td><td>线缆共模辐射与负载相关传导发射可能差数 dB 至十几 dB</td></tr><tr><td>测量时间</td><td>快速扫、峰值、1 ms/点</td><td>按标准驻留与 QP 时间常数</td><td>扫太快导致滤波器未建立、读数偏低；峰值与 QP 不可混用</td></tr><tr><td>样品与判定</td><td>单台、单次、留数 dB 余量</td><td>样机数量、重复性、不确定度、判定规则</td><td>预扫“通过”不等于认证通过；应留 6–10 dB 余量</td></tr></tbody></table></div><div class="callout key"><div class="callout-title">预扫的目标是“不漏风险”，不是“拿到一张通过截图”</div><p>把预扫当成风险筛查：用最不利的配置、用接近正式测试的带宽/检波器/驻留、把 LISN/AF/线缆修正加全、在关键点用不同 RBW 与衰减交叉验证，并给认证留出足够余量。凡是可能影响 3 dB 以上的条件，都应该写成清单并在报告中记录。</p></div><h2 id="三、传导发射-lisn、布置与修正因子" tabindex="-1">三、传导发射：LISN、布置与修正因子 <a class="header-anchor" href="#三、传导发射-lisn、布置与修正因子" aria-label="Permalink to &quot;三、传导发射：LISN、布置与修正因子&quot;">​</a></h2><p> 传导发射测量在 150 kHz–30 MHz 用线路阻抗稳定网络（Line Impedance Stabilization Network，LISN）给 EUT 提供一个规定的射频阻抗（CISPR 16-1-2 的 V 型网络，典型 50 Ω/50 µH），同时阻止电网侧的射频噪声进入测量、把 EUT 的骚扰电压耦合到接收机。LISN 的“修正因子”（LISN factor）描述分压/耦合比随频率的变化；接收机读数必须加上 LISN 因子与测量线缆损耗，才是折算到 EUT 端口的骚扰电压。漏掉这一步，读数可能系统性偏低或偏高，在 0.15–0.5 MHz 段尤其不能忽略。 </p><p> 布置同样重要：桌面上 EUT 与 LISN 的高度、与垂直参考平面的距离、电源线与信号线的长度/走向、EUT 是否接地、LISN 的接地与屏蔽、未使用端口的端接、辅助设备与负载的摆放，都会改变共模与差模电流路径。预扫若把 EUT 放在离地很近或线缆盘成一团的位置，可能让某个频点的读数比正式测试低很多；反过来，线缆绕成环路也可能凭空造出谐振峰。建议按 CISPR 16-2-1 的桌面上 EUT 布置做，并至少对比两种线缆走向与长度，确认最差情况。 </p><pre><code>传导发射修正链（50 Ω 系统，单相 LISN；电压单位 dBµV）：
  V_corr = V_rx + LISN_factor + cable_loss + attenuator - preamp_gain
  其中：
    V_rx             接收机读数（dBµV），对应设定的 RBW/检波器/驻留
    LISN_factor      LISN 修正因子（dB，随频率变化；由校准/手册给出）
    cable_loss       接收机到 LISN/测试点的线缆+接头损耗（dB）
    attenuator       外接衰减器（dB，若有）
    preamp_gain      前置放大器增益（dB，若有；放在 LISN 之后需注意线性）
  注意：
    - 若接收机已内置 LISN 修正/天线因子功能，确认没有重复加；
    - 不同检波器（峰值/QP/平均值）读数不能混用；正式判定按标准；
    - 本底（EUT 断电）应显著低于限值；不能随意“减掉”本底得到通过；
    - 若读数接近仪器本底，应减小衰减/加前置放大并确认线性，而不是直接采信。
  例：V_rx = 61.0 dBµV，LISN_factor = 0.5 dB，cable_loss = 0.3 dB
      V_corr = 61.8 dBµV；在 0.25 MHz 处限值约 61.76 dBµV → 略超限。</code></pre><p> 传导限值要按产品类别与适用标准查。以 CISPR 32 Class B（多媒体设备，150 kHz–30 MHz）为例，准峰值（Quasi-Peak，QP）限值在 0.15–0.5 MHz 从 66 dBµV 线性降到 56 dBµV，0.5–5 MHz 为 56 dBµV，5–30 MHz 为 60 dBµV；平均值（Average，AV）限值在对应频段低 10 dB。辐射 Class B 在 10 m 处的 QP 限值为 30–230 MHz 的 30 dBµV/m 与 230–1000 MHz 的 37 dBµV/m；3 m 测试时标准另给限值（不是简单按距离换算）。以上是常用记忆值，交付判定时必须以最新版 CISPR 32 与认可实验室的测试方案为准。 </p><div class="table-wrap"><table class="data"><caption>表 2　CISPR 32 Class B 常用限值（记忆用；150 kHz–1 GHz，10 m 辐射；正式判定以最新版标准为准）</caption><thead><tr><th>频率范围</th><th>传导 QP 限值</th><th>传导平均值限值</th><th>10 m 辐射 QP 限值</th><th>备注</th></tr></thead><tbody><tr><td>0.15–0.5 MHz</td><td>66→56 dBµV（随对数频率线性下降）</td><td>56→46 dBµV</td><td>—</td><td>LISN 因子与 QP 驻留最影响读数</td></tr><tr><td>0.5–5 MHz</td><td>56 dBµV</td><td>46 dBµV</td><td>—</td><td>开关电源基频/低次谐波常见区</td></tr><tr><td>5–30 MHz</td><td>60 dBµV</td><td>50 dBµV</td><td>—</td><td>线缆共模电流与近场耦合</td></tr><tr><td>30–230 MHz</td><td>—</td><td>—</td><td>30 dBµV/m</td><td>双锥/混合天线；高度 1–4 m 扫描</td></tr><tr><td>230–1000 MHz</td><td>—</td><td>—</td><td>37 dBµV/m</td><td>对数周期/双脊喇叭；极化与转台</td></tr><tr><td>1 GHz 以上</td><td>—</td><td>—</td><td>按标准另定</td><td>峰值/平均值、距离与测量方法不同</td></tr></tbody></table></div><h2 id="四、辐射发射-近场探头只能找源-不能给出限值余量" tabindex="-1">四、辐射发射：近场探头只能找源，不能给出限值余量 <a class="header-anchor" href="#四、辐射发射-近场探头只能找源-不能给出限值余量" aria-label="Permalink to &quot;四、辐射发射：近场探头只能找源，不能给出限值余量&quot;">​</a></h2><p> 近场探头（H 场小环、E 场短棒）测得的是探头所在位置的局部场，幅度强烈依赖探头朝向、距离、屏蔽与负载；它没有经过像天线因子那样的现场校准，也没有远场条件，因此不能把探头读数直接换算成 dBµV/m，更不能直接与 CISPR 限值比较。它的正确用法是<strong>相对比较</strong>：同一位置、同一朝向、同一 RBW，比较改版前后、不同滤波/屏蔽措施、不同时钟/开关频率下的热点变化；再配合电流探头找线缆上的共模电流、用近场扫描找 PCB 上的源与耦合路径。 </p><p> 预扫辐射时，真正接近认证的量是远场电场或等效 EIRP。远场测量需要天线因子（Antenna Factor，AF）、线缆损耗、前置放大/衰减、场地与距离。对 50 Ω 系统，<code>E(dBµV/m) = V_rx(dBµV) + AF(dB/m) + cable_loss(dB) − preamp_gain(dB)</code>（若 AF 已含失配修正，按校准数据使用）。例如接收机读数 24 dBµV、AF 18 dB/m、线缆 3 dB、前置放大 20 dB，则 <code>E = 24 + 18 + 3 − 20 = 25 dBµV/m</code>；对 30 dBµV/m 的限值只有 5 dB 余量。把 EUT 放在 0.8 m 高桌上、天线在 1–4 m 高度扫描、转台 0–360°、水平/垂直两种极化，取最不利值；测试前先测环境（EUT 断电）并确认本底不掩盖读数。 </p><pre><code>辐射发射修正与远场（示意）：
  E_dBuV/m = V_rx_dBuV + AF_dB/m + cable_loss_dB - preamp_gain_dB
  例：V_rx = 24.0 dBµV，AF = 18.0 dB/m，cable = 3.0 dB，preamp = 20 dB
      E = 25.0 dBµV/m；30–230 MHz Class B（10 m）限值 30.0 dBµV/m
      余量 = 5.0 dB → 预扫应标为“余量不足”，而非“通过”
  天线因子/AF 的使用：
    - AF 由校准给出，随频率变化；不同天线（双锥/对数周期/喇叭）不同；
    - AF 的有效性依赖参考阻抗、天线高度、地面反射与极化；
    - 不要把近场探头读数 + 某个“估算 AF”当远场结果；
    - 3 m 与 10 m 的路径损耗差约 10.5 dB，但标准限值不是简单按此换算。
  距离与场地：
    - 3 m/10 m 远场；OATS 需环境噪声低；SAC 需场地验证；
    - 天线高度扫描、转台、双极化、EUT 线缆与姿态都要覆盖；
    - 本底（EUT 断电）与 EUT 上电读数都要记录。</code></pre><div class="table-wrap"><table class="data"><caption>表 3　近场探头、电流探头与远场天线的用途边界（条件：EMI 诊断与预扫；不替代认可实验室的合规测量）</caption><thead><tr><th>工具</th><th>测到的量</th><th>能回答的问题</th><th>不能回答/注意</th></tr></thead><tbody><tr><td>H 场小环近场探头</td><td>局部磁场（相对值）</td><td>哪个器件/走线/环路在辐射；改屏蔽/改布局前后对比</td><td>不能直接换算 dBµV/m；探头负载效应；位置重复性差</td></tr><tr><td>E 场短棒近场探头</td><td>局部电场（相对值）</td><td>高 dv/dt 节点、散热器/电缆电场耦合</td><td>对地线与手部电容敏感；校准困难</td></tr><tr><td>电流探头</td><td>线缆共模/差模电流</td><td>哪根线缆成为天线；共模电流随负载/线缆长度变化</td><td>需校准、选频段；不能直接替代辐射场测量</td></tr><tr><td>双锥/对数周期/喇叭 + 接收机</td><td>远场电场（带 AF 修正）</td><td>限值余量；极化/高度/转台最不利值</td><td>受场地反射、环境、天线因子与线缆修正影响</td></tr><tr><td>LISN + 接收机</td><td>传导骚扰电压（带 LISN 修正）</td><td>电源端传导发射；差模/共模滤波效果</td><td>布置、接地与 LISN 因子；不能代表辐射</td></tr></tbody></table></div><h2 id="五、频谱仪-接收机设置-rbw、检波、衰减与驻留" tabindex="-1">五、频谱仪/接收机设置：RBW、检波、衰减与驻留 <a class="header-anchor" href="#五、频谱仪-接收机设置-rbw、检波、衰减与驻留" aria-label="Permalink to &quot;五、频谱仪/接收机设置：RBW、检波、衰减与驻留&quot;">​</a></h2><p> 在 9 kHz–1 GHz 的 EMI 预扫中，RBW 通常按 CISPR 16-1-1 的频段选择：150 kHz–30 MHz 用 9 kHz，30 MHz–1 GHz 用 120 kHz，1 GHz 以上用 1 MHz（9–150 kHz 用 200 Hz）。RBW 越窄，底噪越低：<code>DANL ≈ −174 + NF + 10log10(RBW)</code>（dBm/Hz 形式的近似，50 Ω）；9 kHz 与 120 kHz 相差约 11.3 dB。窄 RBW 能看见小信号，但扫描时间更长，滤波器建立更慢；用很窄的 RBW 得到的低读数，不能拿去和用宽 RBW 规定的限值直接比较。若要在频谱仪上做 CISPR 预扫，应使用 9 kHz/120 kHz 等规定带宽，并确认所选检波器与仪器是否支持 EMI 选件/QP。 </p><p> 检波器更是“同名不同量”：对稳定的连续波，峰值、QP、平均值读数接近；对脉冲/宽带骚扰，QP 与平均值可能明显低于峰值，且取决于重复频率与检波器时间常数。预扫常图快用峰值；这通常偏保守（峰值 ≥ QP），但如果扫得过快、滤波器未建立、或只测了单次扫描，反而可能低估。反过来，用平均值检波扫脉冲骚扰也可能把“看起来超标”的峰值问题漏掉。建议关键频点用<strong>两种检波器 + 两种 RBW</strong>交叉看，至少确认峰值、QP 与平均值的排序与标准要求一致。 </p><p> 衰减与前置放大要兼顾线性与灵敏度。0 dB 衰减加 20 dB 前置放大可能让强广播信号/强开关基波进入混频器压缩，产生虚假谐波；10 dB 或 20 dB 衰减能改善线性，但底噪上升。验证方法是换一档衰减（如 10 dB/20 dB）复测：若读数变化在 1 dB 内，说明未压缩；若低衰减时出现“新峰”或读数异常，先怀疑过载。扫频速度与驻留也要给足：中频滤波器有建立时间，QP 检波器有充放电时间常数；快速扫频会导致幅度偏低、峰值偏移。正式测试的驻留按标准与仪器设置；预扫想留余量，至少应接近正式测试的量级，并在关键点复测。 </p><div class="table-wrap"><table class="data"><caption>表 4　EMI 预扫常用设置与验证（条件：CISPR 32 类设备；具体带宽/检波器/驻留按标准与接收机能力）</caption><thead><tr><th>频段</th><th>RBW（CISPR）</th><th>检波器</th><th>预扫建议</th><th>验证/风险</th></tr></thead><tbody><tr><td>150 kHz–30 MHz</td><td>9 kHz</td><td>QP / 平均值（终测）；峰值（预扫）</td><td>LISN 修正 + 线缆；关键点 QP 复测；留 6–10 dB 余量</td><td>扫太快/FM 广播/开关基波过载；LISN 因子漏加</td></tr><tr><td>30–230 MHz</td><td>120 kHz</td><td>QP / 峰值；平均值（如适用）</td><td>双锥/混合天线；1–4 m 高度、双极化、转台</td><td>环境 FM/TV 广播；近场探头不能替代</td></tr><tr><td>230–1000 MHz</td><td>120 kHz</td><td>QP / 峰值 / 平均值</td><td>对数周期/双脊喇叭；检查谐波与时钟</td><td>天线 AF、线缆、场地反射；前放压缩</td></tr><tr><td>1–6 GHz（如适用）</td><td>1 MHz</td><td>峰值 / 平均值（按标准）</td><td>喇叭天线；近场/远场；关注高速时钟与无线共存</td><td>标准限值与测量方法不同；本底与噪声</td></tr><tr><td>通用</td><td>—</td><td>—</td><td>两档衰减、两档 RBW、EUT 开/关对比</td><td>压缩、扫描过快、QP 时间常数、未校线缆</td></tr></tbody></table></div><div class="callout warn"><div class="callout-title">近场探头看到“没有峰”，不等于辐射不超标</div><p>近场探头只覆盖它靠近的那一小块区域；整数米长的输出线、电源线、通信线可以把几十 MHz 的共模电流高效辐射出去，而 PCB 近场看起来干干净净。排查辐射时，必须同时扫线缆与整机，并用电流探头确认共模电流；只看板子会漏掉最常见的“线缆天线”。</p></div><h2 id="六、可运行-demo-修正后读数、限值余量与底噪" tabindex="-1">六、可运行 Demo：修正后读数、限值余量与底噪 <a class="header-anchor" href="#六、可运行-demo-修正后读数、限值余量与底噪" aria-label="Permalink to &quot;六、可运行 Demo：修正后读数、限值余量与底噪&quot;">​</a></h2><p> 下面的脚本把一组 150 kHz–30 MHz 的接收机读数（dBµV）加上 LISN 因子与线缆损耗，按 CISPR 32 Class B 的 QP 限值计算余量，并标出“通过/余量不足/超限”；同时估算 9 kHz 与 120 kHz RBW 下的底噪，说明为什么“漏修正”会把超限点看成通过。限值按常用 Class B 数值写入，<strong>仅用于演示计算流程</strong>；正式判定必须以最新版标准、接收机/天线校准数据与认可实验室方案为准。运行命令：<code>python emi_demo.py</code>。 </p><pre><code># emi_demo.py -- EMI 预兼容：LISN/线缆修正、CISPR 32 Class B 限值与底噪
import math

def conducted_limit(f_mhz):
    &quot;&quot;&quot;CISPR 32 Class B 传导 QP 限值（dBuV），150 kHz-30 MHz。&quot;&quot;&quot;
    if 0.15 &lt;= f_mhz &lt;= 0.5:
        return 66.0 - 10.0 * math.log10(f_mhz / 0.15) / math.log10(0.5 / 0.15)
    if 0.5 &lt; f_mhz &lt;= 5.0:
        return 56.0
    if 5.0 &lt; f_mhz &lt;= 30.0:
        return 60.0
    raise ValueError(&quot;out of range&quot;)

# 接收机读数（已用 9 kHz RBW、QP 检波、1 s 驻留；未加 LISN 修正）
rows = [
    # f/MHz, V_rx/dBuV, LISN factor/dB, cable loss/dB
    (0.16, 52.0, 0.4, 0.3),
    (0.25, 61.0, 0.5, 0.3),
    (0.30, 59.0, 0.5, 0.3),
    (0.62, 49.0, 0.4, 0.2),
    (1.20, 47.5, 0.3, 0.2),
    (4.80, 45.0, 0.2, 0.2),
    (8.00, 48.0, 0.3, 0.3),
    (15.0, 40.0, 0.5, 0.5),
    (25.0, 49.0, 0.8, 0.6),
]

def verdict(margin):
    if margin &lt; 0: return &quot;FAIL&quot;
    if margin &lt; 6: return &quot;MARGIN&quot;
    return &quot;PASS&quot;

print(&quot;传导 QP 扫描：CISPR 32 Class B（10 m 设备类；限值需按最新版核对）&quot;)
print(&quot;f/MHz   V_rx   LISN  cable  V_corr  limit  margin  verdict&quot;)
for f, vr, lf, cl in rows:
    vc = vr + lf + cl
    lim = conducted_limit(f)
    m = lim - vc
    print(f&quot;{f:6.2f}  {vr:5.1f}  {lf:4.1f}  {cl:4.1f}   {vc:6.2f}  {lim:6.2f}  {m:+6.2f}  {verdict(m)}&quot;)

bad = [r for r in rows if conducted_limit(r[0]) - (r[1] + r[2] + r[3]) &lt; 0]
if bad:
    f, vr, lf, cl = bad[0]
    vc = vr + lf + cl
    lim = conducted_limit(f)
    print(f&quot;\\n最差点 f={f:.2f} MHz: 修正后 {vc:.2f} dBuV, 限值 {lim:.2f} dBuV, 余量 {lim-vc:+.2f} dB&quot;)
    wrong = &quot;PASS&quot; if lim - vr &gt;= 6 else (&quot;MARGIN&quot; if lim - vr &gt;= 0 else &quot;FAIL&quot;)
    print(f&quot;  若漏加 LISN+线缆修正（{lf+cl:.1f} dB）: 读数为 {vr:.1f} dBuV，&quot;
          f&quot;会误判为 {wrong}（余量 {lim-vr:+.2f} dB）&quot;)
    print(&quot;  处理：查 LISN 修正因子/校准、线缆/衰减器、EUT 布置；QP 与平均检波分开看，&quot;)
    print(&quot;        以相同布置复测；建议预扫预留 &gt;=6 dB 余量，关键点全班次验证。&quot;)

print(&quot;\\n底噪估算（DANL = -174 + NF + 10log10(RBW)，50 Ohm，dBm -&gt; dBuV 加 107）：&quot;)
for rbw, label in [(9000, &quot;9 kHz (传导)&quot;), (120000, &quot;120 kHz (30-1000 MHz)&quot;)]:
    p = -174.0 + 10.0 + 10.0 * math.log10(rbw)
    print(f&quot;  RBW={label:26s}: NF=10 dB -&gt; {p:7.2f} dBm = {p+107:6.2f} dBuV；加 20 dB 前置放大 -&gt; {p-20+107:6.2f} dBuV&quot;)
print(&quot;  辐射：AF=18 dB/m、cable=3 dB 时，120 kHz/NF=10 dB 的等效场强底噪约 &quot;
      f&quot;{-113.21+107+18+3:.1f} dBuV/m（无前放）；前放 20 dB 后约 {-133.21+107+18+3:.1f} dBuV/m。&quot;)
print(&quot;  含义：RBW 从 120 kHz 降到 9 kHz，底噪降低约 11.3 dB；不要用窄 RBW 的读数直接对比宽 RBW 限值。&quot;)</code></pre><pre><code>预期输出（实际运行，2026-12 本机 Python 3.12）：
传导 QP 扫描：CISPR 32 Class B（10 m 设备类；限值需按最新版核对）
f/MHz   V_rx   LISN  cable  V_corr  limit  margin  verdict
  0.16   52.0   0.4   0.3    52.70   65.46  +12.76  PASS
  0.25   61.0   0.5   0.3    61.80   61.76   -0.04  FAIL
  0.30   59.0   0.5   0.3    59.80   60.24   +0.44  MARGIN
  0.62   49.0   0.4   0.2    49.60   56.00   +6.40  PASS
  1.20   47.5   0.3   0.2    48.00   56.00   +8.00  PASS
  4.80   45.0   0.2   0.2    45.40   56.00  +10.60  PASS
  8.00   48.0   0.3   0.3    48.60   60.00  +11.40  PASS
 15.00   40.0   0.5   0.5    41.00   60.00  +19.00  PASS
 25.00   49.0   0.8   0.6    50.40   60.00   +9.60  PASS

最差点 f=0.25 MHz: 修正后 61.80 dBuV, 限值 61.76 dBuV, 余量 -0.04 dB
  若漏加 LISN+线缆修正（0.8 dB）: 读数为 61.0 dBuV，会误判为 MARGIN（余量 +0.76 dB）
  处理：查 LISN 修正因子/校准、线缆/衰减器、EUT 布置；QP 与平均检波分开看，
        以相同布置复测；建议预扫预留 &gt;=6 dB 余量，关键点全班次验证。

底噪估算（DANL = -174 + NF + 10log10(RBW)，50 Ohm，dBm -&gt; dBuV 加 107）：
  RBW=9 kHz (传导)                : NF=10 dB -&gt; -124.46 dBm = -17.46 dBuV；加 20 dB 前置放大 -&gt; -37.46 dBuV
  RBW=120 kHz (30-1000 MHz)     : NF=10 dB -&gt; -113.21 dBm =  -6.21 dBuV；加 20 dB 前置放大 -&gt; -26.21 dBuV
  辐射：AF=18 dB/m、cable=3 dB 时，120 kHz/NF=10 dB 的等效场强底噪约 14.8 dBuV/m（无前放）；前放 20 dB 后约 -5.2 dBuV/m。
  含义：RBW 从 120 kHz 降到 9 kHz，底噪降低约 11.3 dB；不要用窄 RBW 的读数直接对比宽 RBW 限值。</code></pre><p> 结果说明三点。第一，0.25 MHz 处修正后只超限 0.04 dB，属于“测量不确定度内”的边缘点，但由于漏加 0.8 dB 修正会被看成余量 +0.76 dB，足以改变判断；所以预扫必须把 LISN 因子与线缆损耗加全，并在边缘点用不同校准/布置复测。第二，0.30 MHz 余量只有 0.44 dB，应标为风险点而不是“通过”。第三，9 kHz 与 120 kHz RBW 的底噪相差 11.3 dB；若用 9 kHz 测到的读数去对比 120 kHz 的限值，或用极窄 RBW 得到很低的读数，都会产生误导。 </p><h2 id="七、失效反例-pcb-近场干净-整机辐射超-8-db" tabindex="-1">七、失效反例：PCB 近场干净，整机辐射超 8 dB <a class="header-anchor" href="#七、失效反例-pcb-近场干净-整机辐射超-8-db" aria-label="Permalink to &quot;七、失效反例：PCB 近场干净，整机辐射超 8 dB&quot;">​</a></h2><p><strong>现象：</strong>24 V/100 W 适配器在预扫时，近场探头贴板扫描 30–230 MHz 未见明显热点；传导按峰值检波也“通过”。认证时辐射在 40–100 MHz 多个频点超 Class B 约 8 dB，传导在 0.25 MHz 附近越限。预扫与认证使用同一台样机。 </p><p><strong>根因：</strong>辐射主要来自 1.8 m 输出线与输入线缆上的共模电流，而不是 PCB 局部场。预扫只扫了 PCB，未扫线缆；线缆长度/走向与认证布置不同，共模电流的辐射效率随线缆长度与频率变化。传导侧：预扫用峰值 + 快速扫描，读数偏低；同时漏加 LISN 因子与线缆损耗，使 0.25 MHz 的边缘点被看成有 0.76 dB 余量。EUT 配置也未覆盖满载与长线。 </p><p><strong>验证：</strong>在输出线与输入线上夹电流探头，比较 40–100 MHz 的共模电流；改变线缆长度/走向/盘绕方式，看辐射峰是否移动；EUT 断电测环境；用 LISN + 9 kHz RBW + QP + 足够驻留复测 0.25 MHz；加 LISN 因子、线缆损耗与衰减修正；对比 PCB 近场与线缆电流，确认主导路径。若加共模扼流圈/缩短线缆后辐射明显下降，即可确认。 </p><p><strong>对策：</strong>预扫阶段就把线缆纳入扫描（近场探头沿整根线移动 + 电流探头量化共模电流）；按最不利线长、负载、外壳与电池状态测试；传导修正因子与检波器/驻留按正式方法设置；给认证留 6–10 dB 余量；设计上从共模电流源头处理（减小开关节点 dv/dt、Y 电容/共模电感、屏蔽与接地、滤波器布局与输入/输出线隔离），再复测。仅靠“板子近场干净”不能推断整机辐射合格。 </p><h2 id="八、预扫检查清单" tabindex="-1">八、预扫检查清单 <a class="header-anchor" href="#八、预扫检查清单" aria-label="Permalink to &quot;八、预扫检查清单&quot;">​</a></h2><ol class="steps"><li>先写清适用标准、设备类别、限值、检波器、RBW、测试距离与 EUT 配置；预扫按最不利配置布置。</li><li>传导：LISN 接地/布置/线缆按标准；记录 LISN 因子、线缆/衰减/前放；确认没有重复修正。</li><li>接收机/频谱仪：9 kHz/120 kHz 等规定 RBW；QP 驻留足够；衰减/前放做线性验证；关键点换档复测。</li><li>辐射：用远场天线 + AF + 线缆修正；高度 1–4 m、双极化、转台、EUT 姿态；先测环境本底。</li><li>近场探头只做相对定位，不直接换算场强；同时扫 PCB、线缆与连接器，并用电计探头确认共模电流。</li><li>对比 EUT 开/关、改版前后、不同线缆长度/走向与负载；记录所有条件，边缘点（余量 6 dB 内）必须复测。</li><li>报告写“余量、最差配置、设置与不确定度”，不写“预扫通过=认证通过”；正式判定交认可实验室。</li><li>安全：LISN 与 EUT 接市电，注意触电、接地、漏保与急停；屏蔽室/暗室发射时遵守门联锁与 RF 暴露限值。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文的接收机读数、LISN 因子、线缆损耗与限值余量均为<strong>构造算例</strong>，用于演示修正链与判定逻辑；CISPR 32 限值以常用 Class B 数值写入，正式判定须以最新版标准、认可实验室方案、校准数据与测量不确定度为准。预兼容测量不能替代认证；不同产品类别（工业、汽车、医疗、多媒体）适用标准与限值不同，汽车电子还应参考 CISPR 25 等专项标准。文中工程判断属 D 级经验，需结合本实验室复测与风险评审使用。</p><ol><li><strong>CISPR 32（现行版），Multimedia equipment for multimedia applications — Emission requirements</strong>：多媒体设备发射限值、测量布置与检波器要求；具体类别/距离/频段以标准原文为准。等级：B。</li><li><strong>CISPR 16-1-1（现行版）</strong>：测量接收机、检波器、RBW 与时间常数的规范；EMI 接收机设置与预扫带宽的技术基础。等级：B。</li><li><strong>CISPR 16-1-2（现行版）</strong>：传导骚扰测量的耦合装置（LISN、电流探头等）规范；LISN 因子与阻抗定义。等级：B。</li><li><strong>CISPR 16-1-4（现行版）</strong>：天线与测试场地；天线因子、NSA 与场地验证的基础。等级：B。</li><li><strong>CISPR 16-2-1（现行版）</strong>：传导骚扰测量方法；LISN 布置、EUT 线缆与测量程序。等级：B。</li><li><strong>CISPR 16-2-3（现行版）</strong>：辐射骚扰测量方法；3 m/10 m、天线高度、极化与转台扫描。等级：B。</li><li><strong>ANSI C63.4（现行版）</strong>：低压电气/电子设备的美国 EMI 测量方法；桌面上 EUT 布置与场地实践。等级：B。</li><li><strong>Rohde &amp; Schwarz ESR EMI Test Receiver User Manual</strong>：EMI 接收机操作、检波器、RBW、LISN 修正与预扫功能；具体命令以所持版本为准。等级：A。</li></ol><p> 相关页面：<a href="/device/06-rf-microwave/03-spectrum-analyzer.html">频谱分析仪：超外差、RBW 与动态范围</a> · <a href="/device/06-rf-microwave/04-rf-power-cables.html">射频功率、线缆与连接器</a> · <a href="/device/06-rf-microwave/08-phase-noise-jitter.html">相位噪声与抖动：频谱法、TIE 与时钟评估</a> · <a href="/device/07-environment-emc/07-emc-receiver-antennas.html">EMC 接收机、天线与测试场地</a> · <a href="/device/06-rf-microwave/">射频与微波测量（章节入口）</a>。截至 2026-12，本文为研发预扫方法，不构成合规测试结论。 </p>`,42)])])}const I=d(e,[["render",o]]);export{p as __pageData,I as default};
