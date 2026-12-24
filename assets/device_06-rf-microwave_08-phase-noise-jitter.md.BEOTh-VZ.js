import{_ as d,o as e,c as s,a6 as r}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"相位噪声与抖动：频谱法、时间间隔误差与时钟评估","description":"从 L(f) 定义、频谱仪/相噪仪测量到积分抖动、杂散与示波器 TIE，讲清同一时钟为何读出 0.47 ps 与 3.8 ps，并给出相位噪声积分与抖动预算的 Python Demo。","frontmatter":{"title":"相位噪声与抖动：频谱法、时间间隔误差与时钟评估","description":"从 L(f) 定义、频谱仪/相噪仪测量到积分抖动、杂散与示波器 TIE，讲清同一时钟为何读出 0.47 ps 与 3.8 ps，并给出相位噪声积分与抖动预算的 Python Demo。","outline":[2,3]},"headers":[],"relativePath":"device/06-rf-microwave/08-phase-noise-jitter.md","filePath":"device/06-rf-microwave/08-phase-noise-jitter.md","lastUpdated":1798101588000}'),a={name:"device/06-rf-microwave/08-phase-noise-jitter.md"};function n(o,t,i,p,l,c){return e(),s("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">设备 · 06 射频与微波测量 · 相位噪声与抖动</div><h1>相位噪声与抖动：频谱法、时间间隔误差与时钟评估</h1><p class="doc-lead"> 同一颗 100 MHz 时钟，相位噪声积分给出约 0.47 ps 的随机抖动，示波器测时间间隔误差（Time Interval Error，TIE）却读到 3.8 ps；这并不矛盾，因为两者测的带宽、噪声来源与参考方式都不同。相位噪声是频域的相位起伏，抖动是时域的边沿时间偏差；L(f) 积分的带宽、杂散、示波器垂直噪声、触发与孔径都会改变读数。本页先定义 L(f) 与积分公式，再比较频谱仪、相噪仪与示波器的口径，用可运行脚本把 L(f)、杂散与 TIE 预算算一遍。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-RF-08</span><span class="chip">维度：06 · 射频与微波测量</span><span class="chip tone-brand">对象：时钟 / 晶振 / PLL / 抖动与相位噪声</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、现场-0-47-ps-与-3-8-ps-哪一个才是真的" tabindex="-1">一、现场：0.47 ps 与 3.8 ps，哪一个才是真的？ <a class="header-anchor" href="#一、现场-0-47-ps-与-3-8-ps-哪一个才是真的" aria-label="Permalink to &quot;一、现场：0.47 ps 与 3.8 ps，哪一个才是真的？&quot;">​</a></h2><p> 一块数据采集板用 100 MHz 时钟驱动 ADC，时钟芯片手册标称 12 kHz–20 MHz 积分抖动约 0.5 ps RMS。工程师用示波器测时钟输出，TIE 直方图却给出 3.8 ps RMS，于是怀疑晶振或 PLL 有问题。换一台相位噪声分析仪测，12 kHz–20 MHz 积分确实约 0.47 ps；把积分下限放到 1 kHz、上限放到 100 MHz，积分值变为约 1.32 ps；把示波器的垂直噪声、触发抖动、采样孔径与一个 −60 dBc 的杂散计入后，TIE 预算正好能到 3.8 ps。 </p><p> 关键差异有三点。第一，<strong>积分带宽不同</strong>：相位噪声的积分区间必须写明，12 kHz–20 MHz 与 1 kHz–100 MHz 会差出数倍；近端 1/f³ 噪声在低偏移处尤其重要。第二，<strong>杂散</strong>：一个 −60 dBc、偏置 1 MHz 的单音杂散，换算成抖动约 2.25 ps，足以主导 RMS；如果积分时把它当噪声积分或漏掉，结果会完全不同。第三，<strong>示波器 TIE 包含仪器自身与测量链的噪声</strong>：2 mV 垂直噪声在 1 V/ns 边沿上就是 2 ps，再加上采样/孔径、触发与探头地线拾取，TIE 自然比“时钟自身的相噪积分”大。理解这些口径，才能判断到底是时钟差、测量差，还是两者都不是。 </p><div class="callout key"><div class="callout-title">先问三个问题，再看抖动数字</div><ul><li><strong>测的是什么量？</strong>相位噪声 L(f)、积分相位抖动、周期抖动、TIE、还是周期到周期抖动？它们的定义与带宽不同。</li><li><strong>积分/测量带宽是多少？</strong>下限决定近端 1/f³ 与漂移的贡献，上限决定宽带噪声与示波器噪声的贡献；不写带宽的“ps”没有可比性。</li><li><strong>包含杂散与仪器噪声吗？</strong>杂散（确定性抖动）要单独列；示波器 TIE 要扣除或标注垂直噪声、触发、孔径与探头的影响。</li></ul></div><h2 id="二、相位噪声-l-f-、物理来源与频谱形状" tabindex="-1">二、相位噪声：L(f)、物理来源与频谱形状 <a class="header-anchor" href="#二、相位噪声-l-f-、物理来源与频谱形状" aria-label="Permalink to &quot;二、相位噪声：L(f)、物理来源与频谱形状&quot;">​</a></h2><p> 相位噪声描述载波相位随时间的随机起伏。把信号写成 <code>v(t) = A cos(2πf<sub>0</sub>t + φ(t))</code>，其中 φ(t) 是随机相位（单位 rad）；相位噪声谱密度 <code>S<sub>φ</sub>(f)</code> 描述 φ 的功率谱，单边带相位噪声 <code>L(f)</code> 通常定义为 <code>L(f) = 10log10(S<sub>φ</sub>(f)/2)</code>，单位 dBc/Hz，其中 f 是偏离载波的频率（offset frequency）。<code>L(f)</code> 是“单边带、每 Hz 带宽内、相对于载波功率”的比值，因此也称为 SSB phase noise。不同标准与仪器对 <code>L(f)</code> 与 <code>S<sub>φ</sub></code> 的写法可能差 3 dB，报告必须写清定义；IEEE Std 1139 与 IEEE Std 2414 是常用术语与测量基础。 </p><p> 相位噪声谱形通常可分成几段：近端 <code>1/f³</code>（闪烁频率噪声、参考/振荡器近端）、<code>1/f²</code>（白频率噪声，振荡器/锁相环带内）、以及远端白相位噪声底（热噪声、缓冲/输出级）。锁相环（Phase-Locked Loop，PLL）会整形参考与压控振荡器（Voltage-Controlled Oscillator，VCO）的噪声：环路带宽内主要跟随参考，带宽外由 VCO 决定，带宽附近可能出现相位裕度引起的隆起。电源纹波、开关噪声、数字串扰、参考杂散与分频器杂散则表现为离散谱线（spurs）。做时钟评估时，要同时看近端（影响跟踪/漂移）、带内（影响 CDR/滤波器）与远端（影响信噪比/采样抖动）。 </p><div class="table-wrap"><table class="data"><caption>表 1　相位噪声的频偏区域、典型来源与测量关注点（条件：以 PLL 时钟为例；具体形状取决于参考、环路带宽与 VCO）</caption><thead><tr><th>频偏区域</th><th>常见斜率/形状</th><th>主要来源</th><th>对系统的影响</th></tr></thead><tbody><tr><td>近端（如 10 Hz–1 kHz）</td><td>约 1/f³ 或更陡；可能含参考杂散</td><td>参考/晶振闪烁噪声、电源低频漂移、温度</td><td>长期漂移、跟踪误差；某些标准不计入或单独计</td></tr><tr><td>带内（约 1 kHz–环路带宽）</td><td>1/f² 或平台</td><td>参考噪声、PLL 鉴相/电荷泵、分频器</td><td>积分抖动；CDR 跟踪；通信 EVM</td></tr><tr><td>环路带宽附近</td><td>可能隆起/陷波</td><td>环路相位裕度、VCO 与参考的噪声交接</td><td>抖动峰值；环路稳定性与锁定时间</td></tr><tr><td>带外远端（MHz 以上）</td><td>白相位噪声底；可能含杂散</td><td>VCO、输出缓冲、电源/地弹、串扰</td><td>宽带抖动；ADC/SerDes 采样噪声</td></tr><tr><td>离散杂散</td><td>窄谱线（−40 至 −80 dBc）</td><td>参考/电源开关频率、分频器、数字串扰</td><td>确定性抖动；可能主导 RMS；需单独列出</td></tr><tr><td>AM 噪声</td><td>幅度调制边带</td><td>电源、偏置、限幅器</td><td>与 PM 混叠；相噪仪需抑制 AM，频谱仪需区分</td></tr></tbody></table></div><p> 同一时钟的 <code>L(f)</code> 形状还受测量条件影响：载波功率、输出波形（正弦/方波/LVDS）、负载、电源、温度与输出端接都会改变噪声；缓冲器、分频器和电缆可能“加性”地引入噪声，也可能把近端噪声滤掉。数据手册若只给一条典型曲线，必须看它的载波频率、输出电平、供电、温度与积分带宽；不同厂商的“femtosecond”若带宽不同，不能直接比较。 </p><pre><code>相位噪声与抖动的基本关系（单边带 L(f) 约定；计算时注意单位）：
  L(f) = 10 log10(S_phi(f) / 2)          [dBc/Hz]
  S_phi(f) = 2 × 10^(L(f)/10)            [rad²/Hz]
  随机相位方差：σ_phi² = ∫ S_phi(f) df = 2 ∫ 10^(L(f)/10) df
  随机时间抖动：σ_t = σ_phi / (2π f0) = √(2 ∫ 10^(L(f)/10) df) / (2π f0)
  单杂散（幅度 L_spur dBc，偏置 fm）：
    σ_phi,spur = √(2 × 10^(L_spur/10))   [rad RMS]
    σ_t,spur   = σ_phi,spur / (2π f0)
  多个不相关分量：σ_total = √(Σ σ_i²)（确定性分量若相干则另算）
  相位误差 ↔ 时间误差（同一频率 f0）：
    Δt = Δφ / (2π f0)；例：100 MHz 下 1 ps = 0.628 mrad = 0.036°
  周期抖动 vs TIE：
    周期抖动：相邻周期的长度偏差；TIE：每个边沿相对理想参考边沿的累计偏差；
    TIE 对低频漂移更敏感，且依赖参考时钟（恢复时钟 vs 固定参考）。
  注意：
    - L(f) 曲线通常是对数频率上的分段直线；积分必须用线性频率步进或逐段解析；
    - 12 kHz–20 MHz 是常见的一档积分区间（如部分光通信标准），但不是唯一；
      时钟/ADC/SerDes 的适用带宽需按标准、器件与应用确定；
    - 杂散应按标准决定“计入积分”还是“单独列 DJ”，不要默认混在一起。</code></pre><h2 id="三、频谱仪法与相噪仪法-怎么读才不误判" tabindex="-1">三、频谱仪法与相噪仪法：怎么读才不误判 <a class="header-anchor" href="#三、频谱仪法与相噪仪法-怎么读才不误判" aria-label="Permalink to &quot;三、频谱仪法与相噪仪法：怎么读才不误判&quot;">​</a></h2><p> 用普通频谱分析仪测相位噪声，最直接的是在载波两侧读边带：对于偏置 f 处、用噪声标记（noise marker）归一化到 1 Hz 的读数，可近似为 <code>L(f)</code>。限制在于动态范围与仪器自身本振的相位噪声：越靠近载波，频谱仪内部 LO 的噪声越容易盖过被测信号；要测到 −140 dBc/Hz @ 10 kHz 之类的低电平，往往需要专用相噪分析仪或交叉相关（cross-correlation）技术。用频谱仪时还要注意 RBW 与 VBW、检波方式（对数/线性平均/RMS）、衰减与前置放大、扫频时间；对噪声不能简单用峰值标记，也不能用未归一化的读数当 dBc/Hz。 </p><p> 专用相位噪声分析仪通常把被测信号与低噪声参考/本振混频到中频，再用两路独立接收链路做交叉相关，以压低仪器自身噪声；有的用锁相环跟踪载波以测量近端，有的支持残差/加性（residual/additive）测量：把被测器件（如缓冲器、分频器、PLL）串在源与测量端之间，测其附加相位噪声。测量前要确认输入功率范围、直流偏置/隔直、频率范围、参考源噪声与互相关次数；测量后要检查：噪声底是否接近被测曲线、近端是否受参考/仪器限制、是否区分 AM 与 PM、是否含杂散、积分带宽与平滑设置是否合适。 </p><p> 如果只关心“抖动预算”，也可以用示波器直接测 TIE，或用频率计/相噪仪测 Allan 偏差（长期稳定度）。示波器 TIE 的优势是直观、能看到边沿与确定性抖动；劣势是垂直噪声、采样/孔径、触发与带宽会进入结果，且“理想边沿”的参考选择会改变低频分量。对同一时钟，应至少用两种方法交叉：相噪仪给出频域曲线与积分；示波器给出时域 TIE/周期抖动，并在相同带宽、相同负载、相同电源条件下比较。两者不一致时，先核对带宽、杂散、参考与仪器噪声，再下结论。 </p><div class="table-wrap"><table class="data"><caption>表 2　相位噪声/抖动测量方法比较（条件：时钟与频率源；具体仪器能力、频率范围与精度以型号手册为准）</caption><thead><tr><th>方法</th><th>测到什么</th><th>优势</th><th>限制/常见误判</th></tr></thead><tbody><tr><td>频谱仪 + 噪声标记</td><td>L(f) 曲线、杂散</td><td>通用、可看宽频偏与谐波/杂散</td><td>近端受 LO 相噪限制；RBW/检波/平均设置敏感；AM 混入</td></tr><tr><td>专用相噪分析仪</td><td>高动态范围 L(f)、积分抖动、残差噪声</td><td>交叉相关压低本底；可测近端/远端；自动积分</td><td>输入功率/参考源/互相关设置；需确认 AM 抑制与积分带宽</td></tr><tr><td>示波器 TIE</td><td>边沿相对理想参考的时间偏差、周期/周期到周期抖动</td><td>直观、可分离 DJ/RJ、可看瞬态与码型</td><td>垂直噪声→时间噪声；触发/孔径/探头；参考与带宽决定低频分量</td></tr><tr><td>频率计/时间间隔分析仪</td><td>频率稳定度、Allan 偏差、长期漂移</td><td>适合近端/长期稳定度与老化</td><td>不是相噪谱；时间尺度与积分带宽不同；受参考限制</td></tr><tr><td>相位噪声 + 频谱/示波器交叉</td><td>频域相噪与时域抖动相互验证</td><td>识别杂散、AM、参考与仪器噪声</td><td>条件未对齐时会“互相矛盾”；成本与时间</td></tr></tbody></table></div><h2 id="四、从-l-f-到抖动-积分带宽、杂散与-ber" tabindex="-1">四、从 L(f) 到抖动：积分带宽、杂散与 BER <a class="header-anchor" href="#四、从-l-f-到抖动-积分带宽、杂散与-ber" aria-label="Permalink to &quot;四、从 L(f) 到抖动：积分带宽、杂散与 BER&quot;">​</a></h2><p> 把 <code>L(f)</code> 积分成时间抖动时，积分区间是最大的变量。12 kHz–20 MHz 是常见的一档（例如部分光通信/SONET 规范使用），但 100 MHz 时钟、ADC 采样或 SerDes 参考可能需要更宽或不同的带宽；近端 1/f³ 与远端白噪声的相对贡献会随带宽改变。工程上应把“标准规定的积分带宽、系统实际跟踪带宽（如 CDR/PLL 的低频跟踪）与仪器带宽”三者分开写；如果标准要求 12 kHz–20 MHz，就按该区间算并与标准限值比较，不要拿 10 Hz–100 MHz 的积分值直接对比 12 kHz–20 MHz 的限值。 </p><p> 杂散的处理也因标准而异。对单音杂散，相位调制边带相对载波的功率为 <code>L<sub>spur</sub></code>（dBc）；对应的相位 RMS 为 <code>√(2×10<sup>L/10</sup>)</code> rad。一个 −60 dBc 的杂散对应约 1.41 mrad，在 100 MHz 载波上约 2.25 ps；−70 dBc 对应约 0.71 ps；−80 dBc 对应约 0.23 ps。很多系统的抖动预算里，随机抖动只有几百 fs，一个 −60 dBc 的电源/参考杂散就足以把总抖动推到 2 ps 以上。因此，测量时要同时看频谱上的杂散与积分结果，并说明标准是否把杂散计入积分抖动。 </p><p> 当随机抖动为高斯分布、确定性抖动由若干杂散/ISI 组成时，可用双 Dirac 模型近似：总抖动在给定误码率（Bit Error Rate，BER）下的外推为 <code>RJ × Q(BER) + DJ</code>，其中 <code>Q</code> 是高斯尾概率因子。不同 BER（如 1e−12 与 1e−15）会给出不同的外推值；把不同 BER 的“total jitter”直接比较毫无意义。对 ADC 采样时钟，还要看孔径抖动（aperture jitter）与输入压摆率；对 SerDes，CDR 的带宽会跟踪一部分低频相位噪声，因此“参考时钟的积分抖动”与“接收端看到的抖动”可能不同。 </p><div class="table-wrap"><table class="data"><caption>表 3　从 L(f) 到不同抖动指标的转换与适用条件（条件：单载波、无 AM、相位调制小信号近似）</caption><thead><tr><th>目标量</th><th>计算/关系</th><th>需明确的带宽/条件</th><th>常见误用</th></tr></thead><tbody><tr><td>RMS 相位抖动（rad）</td><td>√(2∫10<sup>L/10</sup>df)</td><td>积分上下限；是否含杂散</td><td>不写带宽；把 dBc/Hz 当 dBc</td></tr><tr><td>RMS 时间抖动（s）</td><td>σ<sub>φ</sub>/(2πf<sub>0</sub>)</td><td>载波频率 f<sub>0</sub>；L(f) 的参考面</td><td>不同 f<sub>0</sub> 的 ps 直接比较</td></tr><tr><td>单杂散抖动</td><td>√(2×10<sup>L_spur/10</sup>)/(2πf<sub>0</sub>)</td><td>杂散幅度与偏置；是否计入</td><td>把杂散忽略或当随机噪声</td></tr><tr><td>周期抖动</td><td>相邻周期长度偏差的 RMS</td><td>测量带宽；是否含低频漂移</td><td>与 TIE 混用；参考不同</td></tr><tr><td>TIE RMS</td><td>边沿时间 − 理想参考时间</td><td>参考源、带宽、记录长度、阈值</td><td>把仪器噪声当 DUT 抖动；长记录含漂移</td></tr><tr><td>BER 外推总抖动</td><td>RJ×Q(BER)+DJ（双 Dirac 近似）</td><td>BER、RJ 分布、DJ 成分、测量码型</td><td>不同 BER 直接比较；忽略 DJ 相关性</td></tr></tbody></table></div><h2 id="五、示波器-tie-垂直噪声如何变成-抖动" tabindex="-1">五、示波器 TIE：垂直噪声如何变成“抖动” <a class="header-anchor" href="#五、示波器-tie-垂直噪声如何变成-抖动" aria-label="Permalink to &quot;五、示波器 TIE：垂直噪声如何变成“抖动”&quot;">​</a></h2><p> 示波器测 TIE 时，先检测每个边沿跨越阈值的时刻，再与理想参考边沿比较（参考可能是恢复时钟、固定时钟或软件拟合）。垂直噪声 <code>V<sub>n</sub></code> 会通过边沿压摆率（slew rate）转化为时间误差：<code>σ<sub>t,vert</sub> ≈ V<sub>n</sub> / (dv/dt)</code>。在 1 V/ns 边沿上，2 mV RMS 的垂直噪声就是 2 ps；如果把探头地线拉长、带宽开得过大或使用长鳄鱼夹，拾取的噪声还会更大。采样/孔径、触发抖动、时基与 ADC 量化也会贡献；对 100 MHz 时钟，1 ps 只对应 0.036° 相位，看似很小，但在高速 ADC 采样或 10 Gbps 链路中就是关键量。 </p><p> 用 TIE 下结论前要固定：边沿速率/阈值（如 50%）、参考时钟、记录长度与积分带宽、是否周期按码型、是否扣除仪器本底（用“同频干净源”或直通校准）、探头/衰减/带宽、触发方式与噪声。长记录会包含低频漂移/温度漂移；恢复时钟会跟随一部分低频相位；固定参考则不会。若示波器本底 TIE 与 DUT 读数同量级（例如本底 2.5 ps、读数 3.5 ps），不能直接说“DUT 抖动 3.5 ps”，应做本底扣除或换低噪声测量链。 </p><pre><code>示波器 TIE 预算的示意分解（用于说明口径，不是仪器校准）：
  σ_t,vertical = V_n / slew
    例：V_n = 2 mV RMS，slew = 1 V/ns → 2 ps
  σ_t,aperture  ≈ 采样孔径/时钟不确定度（ps 量级）
  σ_t,trigger   ≈ 触发随机抖动（ps 量级；与外触发/边沿速率相关）
  σ_t,DUT,RJ    ≈ 由 L(f) 在指定带宽积分得到的随机抖动
  σ_t,spur      ≈ −60 dBc @ 1 MHz 在 100 MHz 上约 2.25 ps
  总 TIE ≈ √(Σσ²)（假设不相关、高斯/线性叠加）
  注意：
    - 杂散若相干/相关，不能简单平方和；需按时域波形/DJ 分解处理；
    - 本底测量应使用同频、低噪声源或直通，探头/带宽/触发保持一致；
    - 报告必须写“本底是否扣除、积分带宽、参考时钟、记录长度、阈值”；
    - 100 MHz 时 1 ps = 0.628 mrad = 0.036°；相位噪声积分与 TIE 不是同一指标。</code></pre><h2 id="六、可运行-demo-相位噪声积分、杂散与-tie-预算" tabindex="-1">六、可运行 Demo：相位噪声积分、杂散与 TIE 预算 <a class="header-anchor" href="#六、可运行-demo-相位噪声积分、杂散与-tie-预算" aria-label="Permalink to &quot;六、可运行 Demo：相位噪声积分、杂散与 TIE 预算&quot;">​</a></h2><p> 下面的脚本定义一条 100 MHz 载波的合成 <code>L(f)</code> 曲线（分段对数线性插值，<strong>不是任何器件的实测</strong>），用数值积分计算不同带宽下的 RMS 抖动，再计算 1 MHz 处 −60 dBc 单杂散的等效抖动，以及一个包含垂直噪声、孔径、触发、RJ 与杂散的示波器 TIE 预算。运行命令：<code>python phase_demo.py</code>（Python 3.10+，仅标准库）。结果能解释“0.47 ps 与 3.8 ps”为何可以同时成立，也可用来检查你自己的积分口径。 </p><pre><code># phase_demo.py -- 相位噪声积分到 RMS 抖动、杂散与 TIE 预算（纯标准库）
import math

F0 = 100e6  # 100 MHz 时钟
# 单边带相位噪声 L(f) 的构造谱（dBc/Hz，按 log f 线性插值；不是实测）
POINTS = [(10.0, -50.0), (100.0, -70.0), (1000.0, -95.0), (10000.0, -115.0),
          (100000.0, -133.0), (1e6, -147.0), (1e7, -155.0), (4e7, -158.0), (1e8, -160.0)]

def L_db(f):
    if f &lt;= POINTS[0][0]:
        return POINTS[0][1]
    for (f1, l1), (f2, l2) in zip(POINTS, POINTS[1:]):
        if f1 &lt;= f &lt;= f2:
            return l1 + (l2 - l1) * (math.log10(f) - math.log10(f1)) / (math.log10(f2) - math.log10(f1))
    return POINTS[-1][1]

def rms_jitter_fs(f_lo, f_hi, n=4000):
    &quot;&quot;&quot;sigma_t = sqrt(2 * integral L(f) df) / (2*pi*f0), return fs&quot;&quot;&quot;
    acc = 0.0
    prev_f = f_lo
    prev_y = 2.0 * 10 ** (L_db(f_lo) / 10.0)
    for k in range(1, n + 1):
        f = 10 ** (math.log10(f_lo) + (math.log10(f_hi) - math.log10(f_lo)) * k / n)
        y = 2.0 * 10 ** (L_db(f) / 10.0)
        acc += 0.5 * (prev_y + y) * (f - prev_f)
        prev_f, prev_y = f, y
    sigma_t = math.sqrt(acc) / (2 * math.pi * F0)
    return sigma_t * 1e15

for lo, hi in [(12e3, 20e6), (1e3, 100e6), (10.0, 100e6), (100e3, 100e6)]:
    print(f&quot;band {lo:10.0f} Hz - {hi/1e6:6.1f} MHz: RMS jitter = {rms_jitter_fs(lo, hi):7.2f} fs&quot;)

# 1 MHz 偏置处 -60 dBc 单杂散
L_spur_dbc = -60.0
phi_spur = math.sqrt(2.0 * 10 ** (L_spur_dbc / 10.0))
t_spur_fs = phi_spur / (2 * math.pi * F0) * 1e15
rj_12k = rms_jitter_fs(12e3, 20e6)
print(f&quot;\\nspur at 1 MHz, {L_spur_dbc:.0f} dBc: phi_rms={phi_spur*1e3:.3f} mrad, jitter={t_spur_fs:.2f} fs&quot;)
print(f&quot;RJ(12 kHz-20 MHz)={rj_12k:.2f} fs; with spur: {math.hypot(rj_12k, t_spur_fs):.2f} fs&quot;)

# 示波器 TIE 的简化噪声预算（与相噪积分口径不同）
Vn = 2e-3          # 垂直噪声 2 mV RMS（含探头/前端）
slew = 1.0e9       # 1 V/ns
t_vert = Vn / slew * 1e12          # ps
t_aperture = 1.0                    # ps（采样/孔径）
t_trigger = 1.5                     # ps（触发随机抖动，假设）
t_rj = rms_jitter_fs(1e3, 100e6) / 1000.0  # fs -&gt; ps
t_spur_ps = t_spur_fs / 1000.0
t_tie = math.sqrt(t_vert**2 + t_aperture**2 + t_trigger**2 + t_rj**2 + t_spur_ps**2)
print(&quot;\\nscope TIE budget (illustrative):&quot;)
print(f&quot;  vertical noise: {Vn*1e3:.1f} mV / {slew/1e9:.0f} V/ns = {t_vert:.2f} ps&quot;)
print(f&quot;  aperture={t_aperture:.2f} ps, trigger={t_trigger:.2f} ps, RJ(1 kHz-100 MHz)={t_rj:.2f} ps, spur={t_spur_ps:.2f} ps&quot;)
print(f&quot;  RSS TIE = {t_tie:.2f} ps&quot;)
print(f&quot;  phase-noise integral (12 kHz-20 MHz) = {rj_12k:.2f} fs; ratio to TIE = {t_tie*1000/rj_12k:.1f}x&quot;)
# 1 ps 在 100 MHz 对应多少相位（mrad / 度）
for ps in (1.0, 2.25):
    phi = 2 * math.pi * F0 * ps * 1e-12
    print(f&quot;  {ps:.2f} ps at 100 MHz = {phi*1e3:.3f} mrad = {math.degrees(phi):.3f} deg&quot;)</code></pre><pre><code>预期输出（实际运行，2026-12 本机 Python 3.12；构造谱，不是实测）：
band      12000 Hz -   20.0 MHz: RMS jitter =  471.58 fs
band       1000 Hz -  100.0 MHz: RMS jitter = 1321.92 fs
band         10 Hz -  100.0 MHz: RMS jitter = 22145.03 fs
band     100000 Hz -  100.0 MHz: RMS jitter =  370.31 fs

spur at 1 MHz, -60 dBc: phi_rms=1.414 mrad, jitter=2250.79 fs
RJ(12 kHz-20 MHz)=471.58 fs; with spur: 2299.66 fs

scope TIE budget (illustrative):
  vertical noise: 2.0 mV / 1 V/ns = 2.00 ps
  aperture=1.00 ps, trigger=1.50 ps, RJ(1 kHz-100 MHz)=1.32 ps, spur=2.25 ps
  RSS TIE = 3.75 ps
  phase-noise integral (12 kHz-20 MHz) = 471.58 fs; ratio to TIE = 8.0x
  1.00 ps at 100 MHz = 0.628 mrad = 0.036 deg
  2.25 ps at 100 MHz = 1.414 mrad = 0.081 deg</code></pre><p> 这组输出把差异说得很清楚：12 kHz–20 MHz 的随机积分是 471.6 fs；换到 1 kHz–100 MHz，近端 1/f³ 与远端噪声都计入，变成 1.32 ps；10 Hz–100 MHz 则达到 22.1 ps（含近端漂移型噪声）。−60 dBc 杂散单独就贡献 2.25 ps，叠加后 2.30 ps；示波器 TIE 在加入 2 ps 垂直噪声、1 ps 孔径、1.5 ps 触发后为 3.75 ps。它们不是互相打脸，而是不同的“抖动口径”。修改 <code>POINTS</code> 中的近端电平、<code>F0</code>、积分区间或 <code>Vn/slew</code>，即可复算不同场景。 </p><h2 id="七、时钟评估与失效反例" tabindex="-1">七、时钟评估与失效反例 <a class="header-anchor" href="#七、时钟评估与失效反例" aria-label="Permalink to &quot;七、时钟评估与失效反例&quot;">​</a></h2><p> 时钟评估要先定义系统真正关心的指标：ADC 采样看孔径抖动与远端宽带噪声；SerDes/光模块看指定带宽积分与 CDR 跟踪后的残余抖动；通信 EVM 看带内相位噪声与杂散；长期同步看近端 1/f³、漂移与温度。然后建立抖动预算：参考、PLL/VCO、时钟分配/缓冲、电源与地弹、串扰/杂散、测量本底分别列出，按不相关分量平方和或相干分量线性叠加，最后留出余量。下表是一个 100 MHz 时钟的示例预算（假设值），说明“−60 dBc 杂散会怎样主导”。 </p><div class="table-wrap"><table class="data"><caption>表 4　100 MHz 时钟抖动预算示例（RMS，假设值；积分带宽 12 kHz–20 MHz，杂散按单音另列；非实测）</caption><thead><tr><th>分量</th><th>数值</th><th>来源/说明</th><th>降低手段</th></tr></thead><tbody><tr><td>参考/晶振</td><td>100 fs</td><td>参考近端与远端噪声；以手册/实测为准</td><td>低噪声晶振/TCXO、电源滤波、远离振动/温度梯度</td></tr><tr><td>PLL 带内</td><td>300 fs</td><td>鉴相器/电荷泵/分频器；环路带宽与相位裕度</td><td>优化环路带宽、低噪声 LDO、参考去耦</td></tr><tr><td>VCO</td><td>200 fs</td><td>带外相噪</td><td>高 Q 谐振器、降低电源噪声、合理带宽</td></tr><tr><td>分配/缓冲</td><td>150 fs</td><td>扇出、电缆、连接器；加性噪声</td><td>低噪缓冲、差分、阻抗匹配、短路径</td></tr><tr><td>串扰杂散</td><td>−70 dBc @ 1 MHz ≈ 0.71 ps</td><td>电源开关/数字串扰；确定性抖动</td><td>展频/滤波/屏蔽/隔离；降低耦合</td></tr><tr><td>不相关分量 RSS</td><td>约 0.82 ps</td><td>√(0.10²+0.30²+0.20²+0.15²+0.71²) ps</td><td>若杂散升至 −60 dBc：RSS 约 2.29 ps，需优先处理</td></tr><tr><td>系统预算</td><td>1.00 ps</td><td>示例目标；以 ADC/SerDes 规格与标准为准</td><td>预留余量；按最差工况验证</td></tr></tbody></table></div><p><strong>失效反例：</strong><strong>现象：</strong>某数据采集板在常温下 ADC 性能正常，高低温循环后出现偶发误码；工程师查时钟芯片手册“0.5 ps”，认为时钟没问题，示波器 TIE 却读到 3.8 ps。<strong>根因：</strong>开关电源的 1 MHz 纹波耦合到时钟输出，形成约 −60 dBc 的杂散；同时示波器 TIE 测量用了长地线，2 mV 垂直噪声在 1 V/ns 边沿上贡献 2 ps，掩盖了真正的杂散来源；时钟自身随机相噪并非主因。<strong>验证：</strong>用相噪仪看 1 MHz 处有明确谱线；换成短地/差分探头复测 TIE；改低噪声 LDO 与去耦后再测，杂散下降 20 dB、TIE 本底随之下降；用不同积分带宽与参考交叉核对。<strong>对策：</strong>区分“时钟自身随机相噪”、“电源/串扰杂散”与“示波器测量噪声”，分别量化后再改；电源加滤波/去耦、时钟走线远离开关节点、固定积分带宽与探头接地，并在温度/电源/负载条件下复测。这个案例说明：TIE 数字大，不等于时钟芯片差；先找杂散与测量噪声，再谈换器件。 </p><p> 另一个常见误判是只用一条相噪曲线判断“整体抖动”。同样的曲线，积分带宽不同，结果可能差数倍；用“相位噪声 @100 kHz”单点比较，也无法覆盖近端 1/f³ 与远端噪声。正确做法是按应用带宽积分、单独列杂散、对示波器 TIE 做本底与垂直噪声评估，并在温度、电源、负载与输出模式下复测；对 PLL 还要看锁定时间、环路带宽与参考切换瞬态。时钟芯片的“fs”若未注明带宽、载波与条件，不能直接用于系统预算。 </p><h2 id="八、时钟与抖动检查清单" tabindex="-1">八、时钟与抖动检查清单 <a class="header-anchor" href="#八、时钟与抖动检查清单" aria-label="Permalink to &quot;八、时钟与抖动检查清单&quot;">​</a></h2><ol class="steps"><li>确定应用指标与积分带宽：ADC 孔径、SerDes 参考、通信带内、长期同步分别需要什么量；写清 12 kHz–20 MHz 还是其他区间。</li><li>确认 L(f) 定义与单位：SSB L(f)、S<sub>φ</sub>、dBc/Hz；相噪曲线的载波、输出电平、电源、温度与负载条件。</li><li>测量前检查仪器本底与近端限制：频谱仪 LO 相噪、相噪仪互相关/参考、输入功率与 AM 抑制；关键点用两种方法交叉。</li><li>分别记录随机相噪积分与离散杂散；按标准/系统决定是否计入；列出杂散频率、幅度与来源（电源、参考、串扰）。</li><li>示波器 TIE：固定阈值、边沿速率、参考时钟、记录长度与带宽；估算 V<sub>n</sub>/slew、孔径、触发本底，并做本底扣除/标注。</li><li>在最差电源、温度、负载、输出模式与时钟配置下复测；检查锁定/失锁、参考切换与 SSC（若适用）对抖动的影响。</li><li>抖动预算按不相关 RSS/相干线性叠加分别计算，给出余量；不要用单点相噪或不同带宽的 fs 直接比较。</li><li>测量与设计变更留档：探头/线缆/衰减、电源去耦、LDO/滤波、版图/地回流改动都要记录；高频测量注意 ESD 与输入功率保护。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文的 L(f) 曲线、−60 dBc 杂散、2 mV 垂直噪声、1 V/ns 边沿与 3.75 ps TIE 等均为<strong>合成模型与假设值</strong>，用于说明积分口径与误差量级；不代表任何时钟芯片、PLL、ADC 或示波器的实测性能。实际积分带宽、杂散计入方式、BER 与测试条件须按应用标准、器件手册与实验方案确定；测量时注意仪器输入功率与 ESD 防护。 文中工程判断属 D 级经验，需结合本实验室复测与风险评审使用。</p><ol><li><strong>IEEE Std 1139-2008，IEEE Standard Definitions of Physical Quantities for Fundamental Frequency and Time Metrology—Random Instabilities</strong>：相位噪声、频率稳定度与 Allan 偏差等量的定义与测量基础。等级：B。</li><li><strong>IEEE Std 2414-2020，IEEE Standard for Jitter and Phase Noise</strong>：抖动与相位噪声的术语、测量与表示方法；用于理解 TIE、周期抖动与相位噪声的关系。等级：B。</li><li><strong>IEEE Std 802.3（现行版）相关条款</strong>：以太网抖动/相位噪声预算与测量框架的示例；具体条款随版本更新。等级：B。</li><li><strong>ITU-T G.8262（现行版），Timing characteristics of synchronous equipment slave clock</strong>：同步时钟的抖动/漂移与带宽要求示例；用于理解“积分带宽决定指标”。等级：B。</li><li><strong>Keysight E5052B Signal Source Analyzer User&#39;s Guide</strong>：相噪/频率稳定度测量的输入、互相关、积分与显示设置；以所持版本为准。等级：A。</li><li><strong>Rohde &amp; Schwarz FSWP Phase Noise Analyzer User Manual</strong>：相噪分析仪的测量方法、交叉相关、残差/加性测量与积分设置；以厂商当前版本为准。等级：A。</li><li><strong>Rubiola, E.，2009，Phase Noise and Frequency Stability in Oscillators，Cambridge University Press</strong>：振荡器相位噪声、Leeson 模型与稳定度分析的教材。等级：C。</li><li><strong>Gardner, F. M.，2005，Phaselock Techniques，3rd ed.，Wiley</strong>：锁相环噪声传递、环路带宽与抖动分析的教材。等级：C。</li></ol><p> 相关页面：<a href="/device/06-rf-microwave/03-spectrum-analyzer.html">频谱分析仪：超外差、RBW 与动态范围</a> · <a href="/device/06-rf-microwave/05-frequency-counter.html">频率计与时间间隔测量</a> · <a href="/device/06-rf-microwave/06-antenna-ota-measurement.html">天线与 OTA 测量：暗室、增益、效率与 TRP/TIS</a> · <a href="/device/02-oscilloscope/06-trigger-acquisition.html">触发与采集</a> · <a href="/device/06-rf-microwave/">射频与微波测量（章节入口）</a>。截至 2026-12，以上为工程测量与预算方法，不替代器件手册、系统标准与实验室安全评审。 </p>`,41)])])}const u=d(a,[["render",n]]);export{h as __pageData,u as default};
