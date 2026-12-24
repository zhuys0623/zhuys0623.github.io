import{_ as a,o,c as n,a6 as e}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"OTP/NVM、Trim 与校准数据管理","description":"从失调与失配出发，讲清电量计芯片为何需要修调、两点校准如何求增益与偏置、OTP 只能单向编程的物理边界、双副本加 CRC 的读回策略与故障注入验证，并给出可复算的 Python 修调账本。","frontmatter":{"title":"OTP/NVM、Trim 与校准数据管理","description":"从失调与失配出发，讲清电量计芯片为何需要修调、两点校准如何求增益与偏置、OTP 只能单向编程的物理边界、双副本加 CRC 的读回策略与故障注入验证，并给出可复算的 Python 修调账本。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/01-chip-design/11-nvm-trim-calibration.md","filePath":"gaugegas/01-chip-design/11-nvm-trim-calibration.md","lastUpdated":1798101588000}'),r={name:"gaugegas/01-chip-design/11-nvm-trim-calibration.md"};function d(i,t,p,m,s,_){return o(),n("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">GaugeGas · 01 芯片设计 · OTP/NVM 与修调</div><h1>OTP/NVM、Trim 与校准数据管理</h1><p class="doc-lead"> 一颗电量计芯片的 ADC、基准、振荡器与温度传感器，出厂时都带着工艺失配：电压通道可能偏 0.8%，电流通道失调 4 mA，振荡器偏 2%。这些偏差不修调，SOC 会从第一秒起就带着系统误差，而且每颗芯片都不一样。本页从失配与误差预算出发，讲清两点校准怎么求 trim、OTP 为什么只能把 1 写成 0、双副本加 CRC 如何扛住位翻转与版本冲突，并用可运行 Demo 复算修调残差与故障注入结果。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-CD-11</span><span class="chip">维度：芯片设计 · 非易失存储与修调</span><span class="chip">对象：电量计 AFE / 数字校准 / 量产测试</span><span class="chip">主题：OTP、Trim、CRC、量产校准数据</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 很多团队把电量计算法的误差归因于“算法不够聪明”，却忽略了一颗芯片在离开晶圆厂之前就写进模拟域的偏差：电流采样运放的输入失调、基准源的初始精度、分压电阻的失配、RC 振荡器的频率漂移、NTC 偏置电流的误差。对电量计而言，最要命的是<strong>电流通道</strong>：失调 4 mA 看着不大，积分一天就是 96 mAh；对 5000 mAh 电芯是 1.9% SOC，对 3000 mAh 就是 3.2%。而 1% 的电流增益误差，在 1C 放电 1 h 后就是 1% SOC 的偏差。修调就是把这些模拟偏差在出厂时用数字系数抵消掉，并把系数安全地存进 OTP/NVM，让每一颗芯片上电时都能恢复自己的校准值。 </p><p> 本页沿着“误差来源 → 两点校准与量化 → OTP 编程物理 → 存储与校验策略 → 可运行 Demo → 失效反例 → 量产衔接”的顺序展开。它面向负责电量计 AFE、数字校准、量产测试与固件初始化的工程师；测试端的修调流程可对照 <a href="/gaugegas/03-test/05-trim-calibration.html">测试与校准流程</a>，本页更关注芯片侧“修调字怎么设计、存在哪里、坏了怎么办”。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 修调数据不是“写进去就完事”的配置，而是一份带版本、校验与冗余的校准记录。电压通道至少两点校准（修增益与偏置），电流通道至少两点（零点与 5 A 量级点），温度与振荡器各至少一点；量化步长要压到残差远小于系统误差预算。OTP 只能把 1 变成 0，不能反向改写，所以每次改版应预留独立页或冗余副本；上电必须“读回 → CRC → 一致性判定 → 失败回退默认值并报警”，绝不能静默使用未校验的 trim。 </p></div><h2 id="误差从哪里来-失调、失配与-一天一算-的账" tabindex="-1">误差从哪里来：失调、失配与“一天一算”的账 <a class="header-anchor" href="#误差从哪里来-失调、失配与-一天一算-的账" aria-label="Permalink to &quot;误差从哪里来：失调、失配与“一天一算”的账&quot;">​</a></h2><p> 模拟前端的初始误差主要来自两类：随机失配（mismatch）与系统偏差。MOS 对管的阈值电压与跨导失配随面积增大而减小，Pelgrom 等人在 1989 年给出的失配模型说明，失调电压的标准差与器件面积的平方根成反比；这解释了为什么低失调放大器要占面积，也解释了为什么量产芯片仍需要逐颗修调。系统偏差则包括分压电阻的比值误差、基准源的初始精度、NTC 偏置电流与 ADC 参考的偏差，它们可以通过设计或两点校准降低，但同样需要在成品测试时逐颗测量。 </p><p> 把误差换算成 SOC 更有说服力。电压通道的增益误差 <code>a</code> 与偏置 <code>b</code> 在 3.9 V 处产生 <code>a·3.9 + b − 3.9</code> 的偏差；若 <code>a = 0.8%</code>、<code>b = 12 mV</code>，未修调就是 43.2 mV。对 NMC（中段斜率约 5 mV/%），这相当于 8.6% SOC；对 LFP 平台（约 1 mV/%），直接超过 40%。电流通道 4.1 mA 的零点偏差在 24 h 内积分 98.4 mAh；增益误差 1.5% 在 5 A 放电下是 79 mA。振荡器若偏 2%，库仑计的时间积分同样偏 2%，与电流增益误差叠加。温度通道偏 2 ℃，按 −0.4 mV/℃ 的 OCV 系数会再引入约 0.8 mV 的电压误差；对 LFP 平台就是 0.8% SOC。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 电量计典型误差源与修调前后的量级（构造算例：1S 5000 mAh NMC，25 ℃，电压 3.9 V 处；来源等级 D）</caption><thead><tr><th>误差源</th><th>未修调示例</th><th>对计量的影响</th><th>修调方式</th><th>修调后残差示例</th></tr></thead><tbody><tr><td>电压通道增益</td><td>+0.8%</td><td>3.9 V 处 +31.2 mV；NMC 约 6.2% SOC</td><td>两点校准求增益修调字（ppm）</td><td>≤50 ppm 量级，3.9 V 处 &lt;0.2 mV</td></tr><tr><td>电压通道偏置</td><td>+12 mV</td><td>全电压范围平移；NMC 约 2.4% SOC</td><td>两点校准求偏置修调字（mV）</td><td>0.25 mV 量化残差，约 0.05% SOC</td></tr><tr><td>电流通道增益</td><td>+1.5%</td><td>1C 放电 1 h 偏 1.5% SOC；大电流更明显</td><td>大电流点校准（ppm）</td><td>≤50 ppm 量级</td></tr><tr><td>电流通道失调</td><td>+4.1 mA</td><td>24 h 积分 98.4 mAh → 1.97% SOC/天（5000 mAh）</td><td>零电流点校准（0.25 mA 步进）</td><td>0.1 mA → 2.4 mAh/天，0.048% SOC/天</td></tr><tr><td>振荡器频率</td><td>+2%</td><td>库仑积分时间同比例偏 2%；1 h 满放偏 2% SOC</td><td>频率/周期修调（ppm，常温一点，必要时两点）</td><td>≤200 ppm 量级</td></tr><tr><td>温度通道 / NTC 偏置</td><td>+2 ℃</td><td>OCV 温补残差约 0.8 mV；LFP 平台约 0.8% SOC</td><td>温度点比对 + 偏置/增益修调</td><td>≤0.5 ℃ 量级</td></tr></tbody></table></div><p> 表 1 的关键不是具体数字，而是“修调残差必须显著小于系统误差预算”。若产品要求 SOC 误差 ≤2%，NMC 中段电压预算约 10 mV 量级，那么电压通道修调残差应在 0.5 mV 以内，电流失调残差应在 0.2 mA 以内；只把偏置修到 5 mV 或剩下 1 mA 失调，后面再好的算法也补不回来。另一个结论是修调要分优先级：电流零点与增益、电压增益与偏置是必做项；振荡器频率与温度偏置是“做了更稳”的项；而分压比、基准温漂这类随温度变化的误差，单点修调修不掉，需要靠温度点校准或算法补偿。 </p><h2 id="两点校准-从原始读数到修调字" tabindex="-1">两点校准：从原始读数到修调字 <a class="header-anchor" href="#两点校准-从原始读数到修调字" aria-label="Permalink to &quot;两点校准：从原始读数到修调字&quot;">​</a></h2><p> 最常用的是线性模型两点校准。以电压通道为例，设修调后的校准值为 <code>V<sub>cal</sub> = (V<sub>raw</sub> + V<sub>off_trim</sub>) · (1 + g<sub>v</sub>·10<sup>−6</sup>)</code>，其中原始读数 <code>V<sub>raw</sub> = a·V<sub>true</sub> + b</code>。在 3.000 V 与 4.200 V 两点测得原始值，即可解出理想修调量：<code>g<sub>v</sub> = (1/a − 1)·10<sup>6</sup></code>、<code>V<sub>off_trim</sub> = −b/a</code>。实际写入 OTP 的是量化后的整数：若增益步进 100 ppm、偏置步进 0.5 mV，就把理想值按步进取整。电流通道同理，零点在 0 A 测，增益在 5 A 或 ±5 A 两点测；温度通道通常用两个恒温点或一个恒温点加参考表。 </p><p> 两点校准只能修线性误差，修不了非线性与温漂。若电压通道在 3.0–4.2 V 的中间点偏离直线超过 0.5 mV，就要考虑三点分段或二阶项；若电流通道在大电流下因分流器自热或放大器的有限开环增益出现弯曲，则要限制修调点或增加分段。工程上常见的折中是：电压用 3.0 V 与 4.2 V 两点，电流用 0 A 与 5 A 两点，温度用 0 ℃ 与 45 ℃ 两点；每点取 16–64 次平均并做异常剔除。下面这段公式把“选点—解方程—量化—算残差”串起来，便于在测试程序里直接实现。 </p><pre><code>已知：V_raw(V) = a·V + b；在 V1、V2 两点测得 raw1、raw2
a = (raw2 − raw1) / (V2 − V1)；b = raw1 − a·V1
g_v   = round(((1/a − 1)×10^6) / step_gain) × step_gain     [ppm]
V_off = round((−b/a) / step_off) × step_off                  [mV]
V_cal = (V_raw_mV + V_off) × (1 + g_v×10^−6)                 [mV]

电流：I_raw(A) = a_i·I + b_i；零点 I=0 测 b_i，5 A 点求 a_i
     g_i = round(((1/a_i − 1)×10^6)/step_gain) × step_gain
     I_off = round((−b_i/a_i)/step_off) × step_off
残差 = V_cal(V) − V（在你关心的 SOC 区间逐点检查）</code></pre><p> 量化会留下残差：若增益步进 100 ppm，理想值 −7936 ppm 会被写成 −7900 ppm，剩约 36 ppm 的增益误差，在 3.9 V 处约 0.14 mV；偏置步进 0.5 mV，理想 −11.9 mV 写成 −12.0 mV，残差 0.1 mV。这个量级对 NMC 只是 0.05% SOC，可接受；但若把增益步进放到 0.1%（1000 ppm），残差就放大到 1.4 mV，对 LFP 平台就是 1.4% SOC——这就是为什么 LFP 应用对修调步进和参考精度的要求比 NMC 更苛刻。 </p><h2 id="otp-的物理边界-只能-1→0-不能擦除重写" tabindex="-1">OTP 的物理边界：只能 1→0，不能擦除重写 <a class="header-anchor" href="#otp-的物理边界-只能-1→0-不能擦除重写" aria-label="Permalink to &quot;OTP 的物理边界：只能 1→0，不能擦除重写&quot;">​</a></h2><p> OTP（One-Time Programmable，一次性可编程）存储单元通常由熔丝、反熔丝或多晶硅浮栅等结构构成，编程过程是不可逆的：某个 bit 只能从擦除态（常为 1）改写为编程态（常为 0），想从 0 回到 1 只能换一颗芯片或换一页。EEPROM/Flash 类 NVM 可以擦除重写，但有擦写寿命与数据保持期约束；对电量计的 trim 与出厂配置，很多器件选择 OTP 或“多次可编程但写保护”的方案，以换取更低的面积、更简单的工艺与更好的抗篡改性。无论哪一种，量产阶段都必须建立“空白检查 → 编程 → 读回校验 → 上锁”的闭环。 </p><p> “只能 1→0”带来的直接后果是：<strong>同一地址的覆盖写会静默失败</strong>。假设首发写入偏置码 <code>0x1F40</code>，返修时想把它改成 <code>0x1F50</code>（需要把 bit4 从 0 写成 1），如果仍然把新码按位与到原 word 上，结果还是 <code>0x1F40</code>；如果只写不读回，测试程序会以为更新成功。工程对策有两种：一是为每个可修正字段预留独立页/独立 word，并记录版本号，上电按版本选最新有效页；二是采用纠错码或差分编码，把“不可逆”转成可检测的失效，而不是无声的错误值。若确需多次修订，OTP 并不适合作为唯一载体，应在架构上引入 EEPROM/Flash 或外部 NVM。 </p><p> 另外要注意“编程能量与读回裕量”。OTP 的编程电压、脉冲宽度与温度会影响写入后的读回稳定性；量产测试通常在编程后做两次独立读回（常温与高温，或不同电源电压）并逐 word 比较，再做 CRC。数据保持与耐久性则分别由 JEDEC 的 JESD22-A117 与 JESD47 等可靠性应力方法覆盖；具体寿命指标与试验条件以器件规格与认证计划为准，不能从一次工程批的读回结果推断十年保持。 </p><pre><code>OTP 覆盖写示意（16 位偏置 DAC 修调字，1 LSB = 0.5 mV）：
擦除态 word = 0xFFFF
首次编程 code1 = 0x1F40 → word = 0xFFFF &amp; 0x1F40 = 0x1F40   ✓
追加写   code2 = 0x1F50 → word = 0x1F40 &amp; 0x1F50 = 0x1F40   ✗（bit4 无法 0→1）
只读回不比对：会误以为已更新为 0x1F50；实际仍是 0x1F40，差 16 LSB = 8 mV
正确做法：每次写后读回比对 + CRC；改版用新页/新 word，并记录版本号</code></pre><h2 id="存储与校验策略-双副本、crc-与故障回退" tabindex="-1">存储与校验策略：双副本、CRC 与故障回退 <a class="header-anchor" href="#存储与校验策略-双副本、crc-与故障回退" aria-label="Permalink to &quot;存储与校验策略：双副本、CRC 与故障回退&quot;">​</a></h2><p> trim 数据量很小（二十字节量级），但错一位就可能把 SOC 推偏几个百分点，所以“存储完整性”比“存储容量”重要得多。一个可落地的方案是：每条记录包含魔数、版本、器件/批次标识、各修调字段、保留字与 CRC-16；在 NVM 中存两份独立副本（不同页或不同地址段）；上电读取时分别校验 CRC，并按“两份都有效且一致 → 使用；仅一份有效 → 使用有效副本；两份都无效或内容冲突 → 回退到安全默认值、置故障标志并上报主机”。若器件支持 ECC 或奇偶校验，可在 RAM 影子寄存器层面再做一次单比特纠错与周期巡检。 </p><p> 为什么不用“只存一份 + CRC”？单份一旦发生不可纠正的位翻转，整条记录就作废；双副本在单点失效时仍可用，代价只是二十字节与一次 CRC。也不建议“逐字多数投票”：它无法处理“两份都有效但版本不同”，更不能防止系统性写错（如旧批次镜像烧进新批次）。更稳的是“版本 + CRC + 启动一致性判定”，冲突时宁可回退默认值并报警。CRC-16/CCITT-FALSE（多项式 0x1021、初值 0xFFFF）对几十字节足够；更强可用 CRC-32 或带密钥的 MAC，但需评估启动时间与安全需求。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 修调记录字段设计示例（记录 20 字节：18 字节 payload + 2 字节 CRC；值为 Demo 构造数据；来源等级 D）</caption><thead><tr><th>字段</th><th>宽度</th><th>示例值</th><th>单位 / 含义</th><th>校验与失败处理</th></tr></thead><tbody><tr><td>magic</td><td>2 B</td><td>0x4747</td><td>记录有效标识</td><td>不等于魔数 → 视为空/无效</td></tr><tr><td>version</td><td>1 B</td><td>2</td><td>记录版本；用于双副本冲突判定</td><td>版本不一致 → 取较新且 CRC 有效者；无法判定则回退</td></tr><tr><td>v_gain_ppm</td><td>2 B（有符号）</td><td>−7900</td><td>电压增益修调，ppm，100 ppm/step</td><td>超范围 → 拒绝并回退</td></tr><tr><td>v_off_0p1mv</td><td>2 B（有符号）</td><td>−120</td><td>电压偏置修调，0.1 mV/LSB</td><td>超范围 → 拒绝并回退</td></tr><tr><td>i_gain_ppm</td><td>2 B（有符号）</td><td>−14800</td><td>电流增益修调，ppm，100 ppm/step</td><td>超范围 → 拒绝并回退</td></tr><tr><td>i_off_0p1ma</td><td>2 B（有符号）</td><td>−40</td><td>电流偏置修调，0.1 mA/LSB</td><td>超范围 → 拒绝并回退</td></tr><tr><td>t_off_0p1c</td><td>1 B（有符号）</td><td>−3</td><td>温度偏置修调，0.1 ℃/LSB</td><td>超范围 → 拒绝并回退</td></tr><tr><td>osc_ppm</td><td>2 B（有符号）</td><td>+250</td><td>振荡器频率修调，ppm</td><td>超范围 → 拒绝并回退</td></tr><tr><td>reserved</td><td>4 B</td><td>0</td><td>对齐、批次标记或后续扩展</td><td>上电忽略；不作功能依据</td></tr><tr><td>crc16</td><td>2 B</td><td>0x0434</td><td>CRC-16/CCITT-FALSE，覆盖前 18 字节</td><td>不匹配 → 该副本无效</td></tr></tbody></table></div><h2 id="可运行-demo-修调残差、双副本-crc-与故障注入" tabindex="-1">可运行 Demo：修调残差、双副本 CRC 与故障注入 <a class="header-anchor" href="#可运行-demo-修调残差、双副本-crc-与故障注入" aria-label="Permalink to &quot;可运行 Demo：修调残差、双副本 CRC 与故障注入&quot;">​</a></h2><p> 下面的 Python 脚本把本页的方法串成一条可执行链：先对电压/电流通道做两点校准，按量化步进求修调字并算残差；再把修调字与 CRC 打成 20 字节镜像，模拟双副本读回与四类故障注入；最后演示没有 CRC 时单 bit 翻转的影响，以及 OTP 追加写为何静默失败。它只依赖标准库，所有数值都是构造算例，用于量级与流程演示，不代表任何具体芯片的规格或实测。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;OTP/NVM 修调与校准数据管理 Demo：两点校准、量化残差、双副本+CRC 与故障注入。&quot;&quot;&quot;
import struct

# ---------- 1) 电压/电流通道：修调前后的残差 ----------
V_RAW_A, V_RAW_B = 1.008, 0.012          # Vraw = 1.008·Vtrue + 12 mV
I_RAW_A, I_RAW_B = 1.015, 0.0041         # Iraw = 1.015·Itrue + 4.1 mA
V_GAIN_STEP, V_OFF_STEP = 100, 0.5       # 100 ppm/step；0.5 mV/step（单位 mV）
I_GAIN_STEP, I_OFF_STEP = 100, 0.25      # 100 ppm/step；0.25 mA/step

v_gain_trim = round((1 / V_RAW_A - 1) * 1e6 / V_GAIN_STEP) * V_GAIN_STEP
v_off_trim = round(-V_RAW_B * 1000 / V_OFF_STEP) * V_OFF_STEP

def vcal(v_true, use_off=True, use_gain=True):
    raw_mv = (V_RAW_A * v_true + V_RAW_B) * 1000.0
    off = v_off_trim if use_off else 0.0
    g = v_gain_trim if use_gain else 0
    return (raw_mv + off) * (1 + g * 1e-6) / 1000.0

print(&quot;== 1. 电压通道两点校准（3.000 V 与 4.200 V 两点求增益/偏置） ==&quot;)
print(f&quot;修调系数：增益 {v_gain_trim} ppm（步进 {V_GAIN_STEP} ppm），偏置 {v_off_trim:+.1f} mV（步进 {V_OFF_STEP} mV）&quot;)
print(f&quot;{&#39;真实电压/V&#39;:&gt;10}{&#39;未修调误差/mV&#39;:&gt;14}{&#39;仅增益/mV&#39;:&gt;11}{&#39;两点量化修调/mV&#39;:&gt;16}&quot;)
for v in (3.0, 3.6, 3.9, 4.2):
    e0 = (V_RAW_A * v + V_RAW_B - v) * 1000
    e1 = (vcal(v, use_off=False) - v) * 1000
    e2 = (vcal(v) - v) * 1000
    print(f&quot;{v:&gt;10.1f}{e0:&gt;14.1f}{e1:&gt;11.1f}{e2:&gt;16.2f}&quot;)

i_gain_trim = round((1 / I_RAW_A - 1) * 1e6 / I_GAIN_STEP) * I_GAIN_STEP
i_off_trim = round(-I_RAW_B * 1000 / I_OFF_STEP) * I_OFF_STEP
print(f&quot;\\n电流通道修调：增益 {i_gain_trim} ppm，偏置 {i_off_trim:+.2f} mA&quot;)
for i_true in (1.0, 5.0):
    raw_mA = (I_RAW_A * i_true + I_RAW_B) * 1000
    ical = (raw_mA + i_off_trim) * (1 + i_gain_trim * 1e-6)
    print(f&quot;  I={i_true:.1f} A：未修调误差 {raw_mA - i_true*1000:+.1f} mA，修调后 {ical - i_true*1000:+.3f} mA&quot;)
q_mah = 5000
off_res = 0.1   # 电流偏置量化残差，mA（构造值）
print(f&quot;  偏置残差 {off_res:.1f} mA 积分 24 h = {off_res*24:.1f} mAh = {off_res*24/q_mah*100:.3f}% SOC/天&quot;)

# ---------- 2) 双副本 + CRC-16/CCITT-FALSE ----------
def crc16(data):
    crc = 0xFFFF
    for b in data:
        crc ^= b &lt;&lt; 8
        for _ in range(8):
            crc = ((crc &lt;&lt; 1) ^ 0x1021) &amp; 0xFFFF if crc &amp; 0x8000 else (crc &lt;&lt; 1) &amp; 0xFFFF
    return crc

FIELDS = [(&quot;magic&quot;, &quot;&gt;H&quot;, 0x4747), (&quot;ver&quot;, &quot;&gt;B&quot;, 2), (&quot;v_gain_ppm&quot;, &quot;&gt;h&quot;, v_gain_trim),
          (&quot;v_off_0p1mv&quot;, &quot;&gt;h&quot;, int(v_off_trim * 10)), (&quot;i_gain_ppm&quot;, &quot;&gt;h&quot;, i_gain_trim),
          (&quot;i_off_0p1ma&quot;, &quot;&gt;h&quot;, int(i_off_trim * 10)), (&quot;t_off_0p1c&quot;, &quot;&gt;b&quot;, -3),
          (&quot;osc_ppm&quot;, &quot;&gt;h&quot;, 250), (&quot;reserved&quot;, &quot;&gt;I&quot;, 0)]
def pack_record(fields):
    payload = b&quot;&quot;.join(struct.pack(f[1], f[2]) for f in fields)
    return payload + struct.pack(&quot;&gt;H&quot;, crc16(payload))

def unpack(payload):
    vals, pos = {}, 0
    for name, fmt, _ in FIELDS:
        sz = struct.calcsize(fmt)
        vals[name] = struct.unpack(fmt, payload[pos:pos + sz])[0]
        pos += sz
    return vals

IMAGE = pack_record(FIELDS)           # 20 字节：18 字节 payload + 2 字节 CRC
copy_a, copy_b = bytearray(IMAGE), bytearray(IMAGE)
print(f&quot;\\n== 2. NVM 镜像（{len(IMAGE)} 字节，payload + CRC-16/CCITT-FALSE） ==&quot;)
print(&quot;  hex:&quot;, IMAGE.hex(&quot; &quot;))
print(f&quot;  CRC = 0x{crc16(IMAGE[:-2]):04X}；字段：{unpack(bytes(IMAGE[:-2]))}&quot;)

def read_copy(buf):
    payload, crc = bytes(buf[:-2]), struct.unpack(&quot;&gt;H&quot;, bytes(buf[-2:]))[0]
    if len(buf) != len(IMAGE) or crc16(payload) != crc:
        return None
    return payload

def read_nvm(a, b, golden):
    pa, pb = read_copy(a), read_copy(b)
    if pa is not None and pb is not None:
        if pa == pb:
            return unpack(pa), &quot;OK&quot;
        return unpack(golden), &quot;MISMATCH→默认值&quot;
    if pa is not None:
        return unpack(pa), &quot;B 无效，取 A&quot;
    if pb is not None:
        return unpack(pb), &quot;A 无效，取 B&quot;
    return unpack(golden), &quot;双副本失效→默认修调&quot;

GOLDEN = pack_record([(f[0], f[1], FIELDS[i][2] if f[0] != &quot;v_gain_ppm&quot; else 0) for i, f in enumerate(FIELDS)])
OLD_FIELDS = [(f[0], f[1], FIELDS[i][2] if f[0] != &quot;v_gain_ppm&quot; else 0) for i, f in enumerate(FIELDS)]
OLD_VALID = pack_record(OLD_FIELDS)

def at_offset(trim_ppm, v=3.9):
    &quot;&quot;&quot;给定增益修调字时，3.9 V 处的校准后电压误差（mV）；偏置修调保持不变。&quot;&quot;&quot;
    raw_mv = (V_RAW_A * v + V_RAW_B) * 1000.0
    return (raw_mv + v_off_trim) * (1 + trim_ppm * 1e-6) - v * 1000.0

cases = []
ca = bytearray(copy_a); ca[8] ^= 0x01
cases.append((&quot;A 副本 i_gain 字节 1 bit 翻转&quot;, ca, copy_b))
ca = bytearray(copy_a); ca[8] ^= 0x01; cb = bytearray(copy_b); cb[10] ^= 0x80
cases.append((&quot;A、B 各 1 bit 翻转&quot;, ca, cb))
ca = bytearray(copy_a); ca[19] ^= 0x01
cases.append((&quot;A 的 CRC 字节翻转&quot;, ca, copy_b))
cases.append((&quot;A 为旧版有效镜像、B 为新版（版本冲突）&quot;, bytearray(OLD_VALID), copy_b))
print(&quot;\\n故障注入与读回结果：&quot;)
for name, a, b in cases:
    trim, status = read_nvm(a, b, GOLDEN)
    print(f&quot;  {name:&lt;28} → {status:&lt;14} v_gain_ppm={trim[&#39;v_gain_ppm&#39;]:&gt;6}&quot;)

# ---------- 3) 没有 CRC 时一个 bit 能造成多大误差 ----------
print(&quot;\\n== 3. 若没有校验：单 bit 翻转的影响 ==&quot;)
good = unpack(bytes(IMAGE[:-2]))[&quot;v_gain_ppm&quot;]
for bit in (0, 8, 12):
    bad = (v_gain_trim ^ (1 &lt;&lt; bit))
    print(f&quot;  翻第 {bit:&gt;2} bit：v_gain_ppm {v_gain_trim} → {bad}，3.9 V 处残差约 {at_offset(bad):+.0f} mV&quot;
          f&quot;（NMC 5 mV/% 下 ≈ {at_offset(bad)/5:+.1f}% SOC）&quot;)

# ---------- 4) OTP 只能 1→0：覆盖写为什么静默失败 ----------
print(&quot;\\n== 4. OTP 覆盖写：1→0 可编程，0→1 不可逆 ==&quot;)
print(&quot;  示意：16 位偏置 DAC 修调字，1 LSB = 0.5 mV；首次写入 0x1F40，返修想把码加大到 0x1F50（+8 mV）&quot;)
word = 0xFFFF
code1, code2 = 0x1F40, 0x1F50
word &amp;= code1
print(f&quot;  首次编程 0x{code1:04X} → 回读 0x{word:04X}，{&#39;一致&#39; if word == code1 else &#39;不一致&#39;}&quot;)
word &amp;= code2
print(f&quot;  追加写 0x{code2:04X}（需把 bit4 从 0 改 1）→ 回读 0x{word:04X}，校验{&#39;通过&#39; if word==code2 else &#39;失败&#39;}&quot;)
print(f&quot;  期望 0x{code2:04X} 实际 0x{word:04X}：差 {code2-word} LSB = {(code2-word)*0.5:.1f} mV；只回读不比对会当成‘已更新’&quot;)</code></pre><p> 保存为 <code>nvm_trim_demo.py</code> 后运行 <code>python nvm_trim_demo.py</code>。输出先给修调前后残差，再给镜像与 CRC、故障注入结果，最后给无校验的 bit 翻转与 OTP 覆盖写对比。 </p><pre><code>== 1. 电压通道两点校准（3.000 V 与 4.200 V 两点求增益/偏置） ==
修调系数：增益 -7900 ppm（步进 100 ppm），偏置 -12.0 mV（步进 0.5 mV）
    真实电压/V      未修调误差/mV     仅增益/mV       两点量化修调/mV
       3.0          36.0       12.0            0.11
       3.6          40.8       12.0            0.13
       3.9          43.2       12.0            0.14
       4.2          45.6       12.1            0.15

电流通道修调：增益 -14800 ppm，偏置 -4.00 mA
  I=1.0 A：未修调误差 +19.1 mA，修调后 +0.077 mA
  I=5.0 A：未修调误差 +79.1 mA，修调后 -0.011 mA
  偏置残差 0.1 mA 积分 24 h = 2.4 mAh = 0.048% SOC/天

== 2. NVM 镜像（20 字节，payload + CRC-16/CCITT-FALSE） ==
  hex: 47 47 02 e1 24 ff 88 c6 30 ff d8 fd 00 fa 00 00 00 00 04 34
  CRC = 0x0434；字段：{&#39;magic&#39;: 18247, &#39;ver&#39;: 2, &#39;v_gain_ppm&#39;: -7900, &#39;v_off_0p1mv&#39;: -120, &#39;i_gain_ppm&#39;: -14800, &#39;i_off_0p1ma&#39;: -40, &#39;t_off_0p1c&#39;: -3, &#39;osc_ppm&#39;: 250, &#39;reserved&#39;: 0}

故障注入与读回结果：
  A 副本 i_gain 字节 1 bit 翻转      → A 无效，取 B       v_gain_ppm= -7900
  A、B 各 1 bit 翻转               → 双副本失效→默认修调     v_gain_ppm=     0
  A 的 CRC 字节翻转                 → A 无效，取 B       v_gain_ppm= -7900
  A 为旧版有效镜像、B 为新版（版本冲突）        → MISMATCH→默认值   v_gain_ppm=     0

== 3. 若没有校验：单 bit 翻转的影响 ==
  翻第  0 bit：v_gain_ppm -7900 → -7899，3.9 V 处残差约 +0 mV（NMC 5 mV/% 下 ≈ +0.0% SOC）
  翻第  8 bit：v_gain_ppm -7900 → -8156，3.9 V 处残差约 -1 mV（NMC 5 mV/% 下 ≈ -0.2% SOC）
  翻第 12 bit：v_gain_ppm -7900 → -3804，3.9 V 处残差约 +16 mV（NMC 5 mV/% 下 ≈ +3.2% SOC）

== 4. OTP 覆盖写：1→0 可编程，0→1 不可逆 ==
  示意：16 位偏置 DAC 修调字，1 LSB = 0.5 mV；首次写入 0x1F40，返修想把码加大到 0x1F50（+8 mV）
  首次编程 0x1F40 → 回读 0x1F40，一致
  追加写 0x1F50（需把 bit4 从 0 改 1）→ 回读 0x1F40，校验失败
  期望 0x1F50 实际 0x1F40：差 16 LSB = 8.0 mV；只回读不比对会当成‘已更新’</code></pre><p> 逐段读输出。第一段：未修调时 3.9 V 处误差 +43.2 mV；只修增益仍剩 +12.0 mV（偏置没修）；两点量化修调后残差 0.14 mV，落在 0.5 mV 预算内。电流通道修调后，1 A 点残差 +0.077 mA、5 A 点 −0.011 mA；偏置量化残差 0.1 mA 对应 0.048% SOC/天（5000 mAh），若产品目标是 30 天漂移 ≤2%，这一项可接受，但仍需叠加温度漂移与电流增益误差。第二段：镜像为 20 字节，CRC 为 0x0434；字段值可以直接对照表 2。第三段：A 副本 payload 位翻转、A 的 CRC 位翻转都只让 A 失效，读回取 B；A/B 各翻 1 bit 则双副本失效，回退默认修调（v_gain_ppm = 0，即完全未修调）；“A 为旧版有效镜像、B 为新版有效镜像”时两者 CRC 都过但内容冲突，策略是回退默认值并报警，而不是随便选一个。 </p><p> 第四段最值得注意：没有 CRC 时，翻第 12 bit 会让电压增益修调从 −7900 ppm 变成 −3804 ppm，3.9 V 处残差约 +16 mV，在 NMC（5 mV/%）上就是约 3.2% SOC 的系统偏差；而这种偏差在常温精度测试里可能被误当成“电芯个体差异”或“算法误差”。第五段：OTP 首次写入 0x1F40 成功；追加写 0x1F50 时 bit4 无法从 0 变 1，读回仍是 0x1F40，与期望差 16 LSB 即 8 mV。若只回读不比对，会以为修调已更新，实际偏置少补了 8 mV——在 LFP 平台上就是约 8% SOC。 </p><h2 id="失效反例-单副本、只写不校验-整批-soc-偏-3" tabindex="-1">失效反例：单副本、只写不校验，整批 SOC 偏 3% <a class="header-anchor" href="#失效反例-单副本、只写不校验-整批-soc-偏-3" aria-label="Permalink to &quot;失效反例：单副本、只写不校验，整批 SOC 偏 3%&quot;">​</a></h2><p><strong>现象：</strong>某批 20 台样机在 25 ℃、50% SOC 附近做精度抽检，SOC 普遍比参考高约 3%（NMC，5 mV/%），方向一致；电芯 OCV 与算法版本正常，电流通道也未见异常。<strong>根因：</strong>产线为赶交期，把 A 批 trim 镜像直接复制到 B 批，未做逐颗两点校准；B 批分压网络与基准偏置不同，使电压通道在 3.9 V 处整体偏低约 15 mV，而 CRC 仍然有效——记录本身“完整无缺”，只是与当前芯片不匹配。另一条同源风险是 OTP 单副本在存储/焊接应力后发生 1 bit 翻转：按 Demo 第 12 bit 示例，残差可达 16 mV 量级、约 3.2% SOC，单副本无 CRC 时完全无法发现。<strong>验证：</strong>读回 20 台 OTP 镜像，计算 CRC 并与产线 trim 日志的序列号、批次对照；对偏差最大的 3 台重做两点校准，确认修调字与 OTP 记录不符；再对空白片写入同一镜像，确认“复制镜像”本身不报错，说明问题在流程而非存储。<strong>对策：</strong>① trim 必须逐颗产线校准写入，禁止跨批次搬运；② 双副本 + CRC-16 + 启动读回校验，不一致时回退默认值并上报；③ 编程后做两次读回并记录；④ 记录带批次、日期、工位与版本，可追溯到单颗；⑤ 位翻转率异常时抽查焊接与回流曲线，并评估 ECC/巡检与数据保持试验（JESD22-A117E、JESD47）。 </p><p> 这个反例也说明“CRC 通过”不等于“修调正确”：CRC 只能证明记录在存储与传输中未损坏，不能证明记录与这颗芯片匹配。数据管理因此要同时覆盖<strong>完整性</strong>（CRC/冗余）、<strong>正确性</strong>（逐颗校准、测试点与量程）与<strong>可追溯性</strong>（版本、批次、工位、时间）。三者缺一，量产后都可能以“系统性偏移”的形式出现在现场。 </p><h2 id="与量产测试、上电自检的衔接" tabindex="-1">与量产测试、上电自检的衔接 <a class="header-anchor" href="#与量产测试、上电自检的衔接" aria-label="Permalink to &quot;与量产测试、上电自检的衔接&quot;">​</a></h2><p> 修调不是测试工位的孤立步骤，而是贯穿 CP、FT、固件与售后的数据链。CP 阶段主要做晶圆级参数测试与必要的修调（如带隙基准、振荡器粗调），FT 阶段做封装后两点校准与最终修调，并把最终镜像烧入 OTP/NVM；固件上电时按固定顺序读取记录、校验并装载到 RAM 影子寄存器；售后或现场若读到 CRC 失败，主机诊断应能区分“未编程”“校验失败”“版本冲突”“字段越界”四类原因，而不是笼统报“电量计异常”。 </p><ol class="steps"><li><b>先定残差预算，再定步进。</b>从 SOC 目标反推电压/电流允许残差（如电压 ≤0.5 mV、电流失调 ≤0.2 mA），据此选 ADC 位数、修调步进与测试平均次数；不要先定 16 位寄存器再倒推。</li><li><b>逐颗两点校准并保存原始读数。</b>记录两个校准点的 raw 值、温度、测试时间与工位；计算增益/偏置后按步进量化，写入前检查字段范围。</li><li><b>编程前做空白检查，编程后做读回比对。</b>确认目标 OTP 页仍为擦除态；写入后至少两次独立读回逐字节/逐 word 比对，再算 CRC。</li><li><b>存储用双副本 + 版本 + CRC，并定义冲突策略。</b>两份都有效且一致才使用；单份有效用有效者；双失效或冲突回退默认值、置故障标志；版本号与批次可追溯。</li><li><b>上电自检必须“可观测”。</b>把记录状态映射为主机可读的诊断字：未编程、CRC 失败、版本冲突、字段越界、已回退默认值；UI 或日志中体现，而不是静默运行。</li><li><b>把“写入后保持”与变更管理纳入可靠性验证。</b>按 JESD22-A117E/JESD47 评估数据保持与耐久性；高温存储、温度循环与回流后抽检 OTP 读回与 CRC。改版修调格式、步进或布局时升级版本号并保留旧版解析；每次变更都跑一遍故障注入用例。</li></ol><div class="callout warn"><div class="callout-title">修调数据管理的四个“不要”</div><ul><li><strong>不要把“CRC 通过”当成“校准正确”。</strong>CRC 证明记录没坏，不证明它属于这颗芯片；逐颗校准与追溯不能省。</li><li><strong>不要只写一份、只写不读回。</strong>位翻转与覆盖写失败都可能在“写入成功”的假象下进入量产；双副本 + 读回比对是最低配置。</li><li><strong>不要把 OTP 当 EEPROM 用。</strong>1→0 不可逆，反复“更新 trim”会静默保留旧值；需可修订就换介质或设计独立页/版本机制。</li><li><strong>不要在失败时静默使用默认值。</strong>回退默认修调可以保持设备运行，但必须置位标志、上报主机并限制 SOC 精度承诺，不能让用户以为一切正常。</li></ul></div><p> 修调与校准数据是“算法精度”的地基：地基偏 0.8%，后面的 OCV 锚点、库仑积分与 IT 学习都只能在这个偏移上工作。想评估修调残差对最终 SOC 的影响，可结合 <a href="/gaugegas/05-application/10-soc-algorithm-demo.html">SOC 算法对比 Demo</a> 与 <a href="/gauge/01-foundation/sensing-and-error.html">采样与误差预算</a> 一起看；测试端的修调流程、量产良率与失效分析，分别见 <a href="/gaugegas/03-test/05-trim-calibration.html">测试与校准流程</a>、<a href="/gaugegas/03-test/07-yield-data.html">良率数据分析</a> 与 <a href="/gaugegas/04-validation/05-failure-analysis.html">失效分析</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的修调量（增益 +0.8%、偏置 +12 mV、电流增益 +1.5%、失调 +4.1 mA 等）、步进（100 ppm、0.5 mV 等）与 OTP 镜像字段均为构造算例（D 级），用于说明校准与数据管理方法，不是任何具体芯片的规格、出厂值或实测结果。实际器件的修调字段、位宽、步进、编程时序、OTP/NVM 类型与可靠性指标必须以对应数据手册、TRM 与可靠性报告为准；OTP 覆盖写、CRC 校验与双副本策略需结合器件实际存储结构与访问权限实现。截至 2026-12 的公开资料如下，具体以原厂最新文档与 JEDEC/IEC 标准原文为准。 </p><ol><li>Texas Instruments, <em>bq27220 Calibration Guide</em>, SLUA771（OTP profiles、校准流程与 OTP 编程工具链的工程说明）。（来源等级 B）</li><li>Analog Devices, <em>MAX17320 Battery Pack Implementation Guide</em>（出厂修调电压/电流/温度精度与可选电流失调校准流程）。（来源等级 B）</li><li>Pelgrom, M. J. M., Duinmaijer, A. C. J., Welbers, A. P. G., “Matching Properties of MOS Transistors,” <em>IEEE Journal of Solid-State Circuits</em>, 24(5), 1433–1439, 1989（MOS 失配与修调必要性）。（来源等级 C）</li><li>Razavi, B., <em>Design of Analog CMOS Integrated Circuits</em>, 2nd ed., McGraw-Hill, 2017（失调、失配与修调电路基础）。（来源等级 C）</li><li>JEDEC, <em>JESD22-A117E — Electrically Erasable Programmable ROM (EEPROM) Program/Erase Endurance and Data Retention Test</em>, 2018（非易失存储耐久与数据保持试验方法）。（来源等级 A；JEDEC 标准）</li><li>JEDEC, <em>JESD47 — Stress-Test-Driven Qualification of Integrated Circuits</em>（集成电路可靠性应力认证框架；具体版本以 JEDEC 最新发布为准）。（来源等级 A；JEDEC 标准）</li><li>Koopman, P., Chakravarty, T., “Cyclic Redundancy Code (CRC) Polynomial Selection for Embedded Networks,” <em>International Conference on Dependable Systems and Networks (DSN)</em>, 2004；以及 Koopman 的 CRC 多项式资源页（CRC-16/CCITT 等多项式的工程选型参考）。（来源等级 C；公开技术资料）</li><li>本库 <a href="/gaugegas/03-test/05-trim-calibration.html">测试与校准流程</a>、<a href="/gaugegas/03-test/07-yield-data.html">良率数据分析</a>、<a href="/gaugegas/04-validation/05-failure-analysis.html">失效分析</a> 与 <a href="/gaugegas/05-application/10-soc-algorithm-demo.html">SOC 算法对比 Demo</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,41)])])}const l=a(r,[["render",d]]);export{u as __pageData,l as default};
