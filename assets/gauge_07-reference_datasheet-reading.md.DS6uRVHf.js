import{_ as o,o as d,c as a,a6 as e}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"电量计数据手册关键参数解读：精度、功耗与寄存器","description":"把数据手册里的精度、温度系数、静态电流、采样范围、寄存器默认值与量产条件拆开读，用可复算算例说明典型值为何不能当保证值、典型功耗为何不能算货架寿命，并演示寄存器字段解码与保留位陷阱。","frontmatter":{"title":"电量计数据手册关键参数解读：精度、功耗与寄存器","description":"把数据手册里的精度、温度系数、静态电流、采样范围、寄存器默认值与量产条件拆开读，用可复算算例说明典型值为何不能当保证值、典型功耗为何不能算货架寿命，并演示寄存器字段解码与保留位陷阱。","outline":[2,3]},"headers":[],"relativePath":"gauge/07-reference/datasheet-reading.md","filePath":"gauge/07-reference/datasheet-reading.md","lastUpdated":1798114082000}'),n={name:"gauge/07-reference/datasheet-reading.md"};function r(s,t,i,p,u,l){return d(),a("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">电量计 · 07 参考资料 · 数据手册解读</div><h1>电量计数据手册关键参数解读：精度、功耗与寄存器</h1><p class="doc-lead"> 数据手册里最贵的几个字常常不是数字，而是条件与限定词：<code>Typ</code>、<code>Max</code>、<code>TA = 25 ℃</code>、<code>after calibration</code>、<code>reserved</code>。把“典型精度 ±1%”当成“全温全电流保证 ±1%”，把“典型静态电流 45 µA”当成“货架一年只掉 13% 电量”，或者把寄存器写进去就以为生效、读回默认值就以为没问题，都会让量产和现场出现“手册没错、设计却错”的偏差。本页按精度、功耗、寄存器三块拆开读，并用一段可复算的 Python 示例把典型值/最大值换算成误差预算、货架寿命与寄存器字段。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> REF-DS</span><span class="chip">章节：07 参考资料 · 数据手册解读</span><span class="chip">对象：1S–4S 电量计 / 选型、固件与量产</span><span class="chip">方法：参数条件拆解 + 可复算算例</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “手册写 SOC 精度 ±1%，为什么我们的整机一周就偏了 5%？”这个问题通常有三个答案：手册的 ±1% 是在特定温度、特定电流、特定校准状态与特定测试工况下测的；你的系统里还有电流增益误差、偏置、温度漂移、自放电与 OCV 表误差；而你把 <code>Typ</code> 当成了 <code>Max</code>，把“标称”当成了“保证”。读手册的目标不是背参数，而是把每个数还原成它的测试条件、统计口径与适用边界，再换算到自己产品的工况里。 </p><p> 本页用一个<strong>虚构的示例电量计</strong>演示读法：其中的精度、温漂、静态电流、寄存器字段都是为讲清方法而构造的，不对应任何厂商型号，也不能引用为任何器件的规格。真实选型时，请以对应型号当前版本的数据手册、勘误表、技术参考手册与应用笔记为准；本页末尾列出了可以查阅的真实文档类别与出处。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 数据手册的参数要带着“<strong>限定词</strong>”读：<code>Typ</code> 是典型值，不是保证值；<code>Max</code> 是规格边界，但通常也只对列出的测试条件成立；<code>after calibration</code> 与 <code>uncalibrated</code> 是两套完全不同的误差；<code>IQ</code> 要分清工作、休眠、Ship Mode 与测试条件；寄存器要分清默认值、有效位、保留位、写保护与“读回是否等于生效”。系统误差预算一律先用 Max 口径，Typ 只能用于估算或对比；把 Typ 当保证值，是选型与量产最常见、也最昂贵的误读。 </p></div><h2 id="手册第一页不是-选型表-先分清四种值" tabindex="-1">手册第一页不是“选型表”：先分清四种值 <a class="header-anchor" href="#手册第一页不是-选型表-先分清四种值" aria-label="Permalink to &quot;手册第一页不是“选型表”：先分清四种值&quot;">​</a></h2><p> 打开一份电量计数据手册，最先要看的不是“Features”里的几个大数字，而是 Absolute Maximum Ratings、Recommended Operating Conditions、Electrical Characteristics 与 Typical Characteristics 这几块的分工。<strong>绝对最大额定值</strong>是器件不被永久损坏的边界，不是可以长期工作的条件；<strong>推荐工作条件</strong>是保证功能与规格的电压、温度、电流范围；<strong>电气特性表</strong>里的 Min/Typ/Max 才是设计依据；<strong>典型特性曲线</strong>（Typical Characteristics）只代表某几颗样品的趋势，不能用来做最坏情况预算。 </p><p> 同一个参数可能在多个表里出现，含义不同。例如“精度”在 Features 里写 ±1%，在 Electrical Characteristics 里可能是“SOC 估算误差，25 ℃、0.2C、校准后”；在 Typical Characteristics 里可能是“不同温度下的误差曲线”；在应用笔记里又可能是“某工况下的典型表现”。读的时候要把每一处都还原成：测什么、在什么温度/电压/电流/校准状态下测、样本量多少、是 Typ 还是 Max、是否含测试系统误差。缺一项，这个数就不能直接搬到你的误差预算里。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 数据手册中四类“值”的用途与误用（条件：通用电量计数据手册；具体表格名称与限定词以实际文档为准）</caption><thead><tr><th>类型</th><th>典型位置</th><th>能否用于最坏情况预算</th><th>常见误用</th><th>正确用法</th></tr></thead><tbody><tr><td>绝对最大额定值</td><td>Absolute Maximum Ratings</td><td>不能，仅作损坏边界</td><td>把最大电压/温度当推荐工作条件</td><td>设计留降额；与推荐工作条件分开看</td></tr><tr><td>推荐工作条件</td><td>Recommended Operating Conditions</td><td>用于确定范围，不是误差值</td><td>只看 Typ 列，忽略 Min/Max</td><td>确认产品工况落在范围内；越界需做专项验证</td></tr><tr><td>电气特性 Min/Typ/Max</td><td>Electrical Characteristics</td><td>Max 可用于预算；Typ 仅估算</td><td>用 Typ 算保证值；忽略测试条件</td><td>按 Max 做最坏预算；Typ 作对比/典型功耗估算</td></tr><tr><td>典型特性曲线</td><td>Typical Characteristics</td><td>不能单独作为保证</td><td>把一条曲线当全批次规律</td><td>用于理解趋势、设计余量；用实测/特征化数据补边界</td></tr></tbody></table></div><h2 id="精度与温漂-把百分数还原成工况与误差预算" tabindex="-1">精度与温漂：把百分数还原成工况与误差预算 <a class="header-anchor" href="#精度与温漂-把百分数还原成工况与误差预算" aria-label="Permalink to &quot;精度与温漂：把百分数还原成工况与误差预算&quot;">​</a></h2><p> 电量计的“精度”很少是一个单一指标。以 SOC 误差为例，它至少受电流通道（增益误差、偏置、温漂、量化）、电压通道（增益/偏置/温漂）、容量与库仑效率、OCV 表、温度测量、算法与锚点策略影响。数据手册很可能只给出“SOC 估算误差”这个结果值，而把电流通道的增益/偏置/温漂放在另一张表里；这些子项不是简单相加就等于 SOC 误差，但系统误差预算必须把它们拆开。Demo 的示例手册给出：电流增益误差 Typ 0.5%、Max 1.5%；增益温漂 Typ 100 ppm/℃、Max 300 ppm/℃；输入偏置 Typ 10 µA、Max 50 µA；电压误差 Typ 2 mV、Max 5 mV；SOC 误差 Typ 1.0%、Max 2.0%。这些数只有在各自条件下才成立。 </p><p> 把百分数换算成系统误差，要乘上“它作用的电量”。电流增益误差作用在吞吐电量上：7 天吞吐 0.5 Q/天 × 7 天 = 3.5 Q，则 1.5% 的增益误差在最坏情况下对应 5.25% 的 SOC 误差；增益温漂按满量程与温差乘：300 ppm/℃ 即 0.03%/℃，40 ℃ 温差带来 1.2% 的满量程漂移，在 3.5 Q 吞吐下贡献约 4.2%。偏置按时间积分：50 µA × 168 h = 8.4 mAh，对 3000 mAh 是 0.28%。自放电按 2%/月 × 7/30 约 0.47%。把这些线性相加得到最坏和 10.20%；按独立随机假设做平方和（RSS）得到 6.75%。两者都不是“保证值”：最坏和假设各项同向取极值，RSS 假设各项独立、零均值、分布已知；真实系统还取决于是否校准、温度曲线、电流方向与样本分布。 </p><pre><code>读数前的四个问题：
1) 这个数是 Typ、Min 还是 Max？有没有“保证由测试/特征化”的说明？
2) 测试条件是什么：温度、Vbat、电流范围、校准状态、采样率、负载？
3) 它作用在哪一段电量/时间上：吞吐 Q、静置时间、货架时间、温度区间？
4) 系统里还有哪些项没有写进这个数：自放电、OCV 表、保护电路、测试系统？

换算示例：
电流增益误差 × 吞吐 Q：1.5% × (0.5 Q/天 × 7 天) = 5.25%
增益温漂 × 温差 × 吞吐 Q：300 ppm/℃ = 0.03%/℃；0.03%/℃ × 40 ℃ × 3.5 Q = 4.20%
偏置 × 时间：50 µA × 168 h = 8.4 mAh；8.4 / 3000 = 0.28%
自放电：2%/月 × 7/30 月 = 0.47%
最坏和 = 5.25 + 4.20 + 0.28 + 0.47 = 10.20%
RSS = sqrt(5.25² + 4.20² + 0.28² + 0.47²) = 6.75%

注意：手册的 SOC 误差 Max 2.0% 与上面的 10.20% 不是同一口径；
直接比较会得出“手册虚标”或“系统没问题”的错误结论。</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 示例手册参数与系统含义（虚构示例，仅用于演示读法；不对应任何真实型号，数值不可引用为器件规格）</caption><thead><tr><th>参数</th><th>示例 Typ</th><th>示例 Max</th><th>测试条件 / 注意点</th><th>系统里怎么用</th></tr></thead><tbody><tr><td>电流增益误差</td><td>0.5%</td><td>1.5%</td><td>25 ℃、校准后、额定电流范围内</td><td>乘吞吐电量；未校准/温漂另计</td></tr><tr><td>增益温漂</td><td>100 ppm/℃</td><td>300 ppm/℃</td><td>相对 25 ℃；需看曲线是否线性</td><td>乘温差与吞吐；宽温产品必须计</td></tr><tr><td>输入偏置</td><td>10 µA</td><td>50 µA</td><td>特定 Vbat/温度；含或不含校准</td><td>乘静置/锚点间隔时间；方向与符号要确认</td></tr><tr><td>电压测量误差</td><td>2 mV</td><td>5 mV</td><td>特定 Vbat 范围与校准状态</td><td>除以 OCV 斜率换成 SOC；平台区放大</td></tr><tr><td>SOC 估算误差</td><td>1.0%</td><td>2.0%</td><td>特定温度、倍率、校准与测试工况</td><td>不能直接与“7 天漂移”相加或比较</td></tr><tr><td>工作静态电流 IQ</td><td>45 µA</td><td>60 µA</td><td>空载、I²C 空闲、特定采样率/温度</td><td>乘货架时间；评估电池自耗电</td></tr><tr><td>Ship Mode 电流</td><td>0.5 µA</td><td>1.5 µA</td><td>进入条件、唤醒方式、引脚状态</td><td>乘运输/仓储时间；与自放电一起算</td></tr></tbody></table></div><p> 电压误差更依赖“它落在 OCV 曲线的哪一段”。示例手册电压误差 Max 5 mV：在 LFP 平台斜率约 1 mV/% 时折合约 5 个百分点的 SOC；在 NMC 过渡区约 4 mV/% 时约 1.25 个百分点；在 NMC 中段约 8 mV/% 时约 0.62 个百分点。所以同一颗电量计，在 LFP 上“电压法/混合算法”对电压精度的要求远高于 NMC；手册里的 SOC 误差若没有说明化学体系与工况，就不能直接拿来比较。选型时要问：这个 ±2% 是在什么电池、什么温度、什么倍率、校准前还是校准后、是否含测试系统误差？ </p><h2 id="功耗-静态电流、休眠、ship-mode-与货架寿命" tabindex="-1">功耗：静态电流、休眠、Ship Mode 与货架寿命 <a class="header-anchor" href="#功耗-静态电流、休眠、ship-mode-与货架寿命" aria-label="Permalink to &quot;功耗：静态电流、休眠、Ship Mode 与货架寿命&quot;">​</a></h2><p> 静态电流（Quiescent Current，IQ）是电量计自身消耗的电流，通常分工作、休眠、Ship Mode（运输/仓储模式）几种状态。读这个参数要抓住三件事：<strong>测试条件</strong>（Vbat、温度、I²C 是否空闲、ADC 采样率、是否开启电压/温度测量）、<strong>Typ/Max 口径</strong>（Max 通常明显高于 Typ）、<strong>时间尺度</strong>（微安 × 小时 × 电池容量 = SOC 损失）。示例手册给出工作 IQ Typ 45 µA / Max 60 µA、Ship Mode Typ 0.5 µA / Max 1.5 µA；对 3000 mAh 电池，工作状态一年分别消耗约 394 mAh（13.14%）与 526 mAh（17.52%）；Ship Mode 一年约 4.38 mAh（0.15%）与 13.14 mAh（0.44%）。 </p><p> 这组数说明两件事。第一，若产品要在仓库或运输中存放数月，必须进 Ship Mode 或更低功耗状态，否则电量计自身就能吃掉十几到二十个百分点；第二，Typ 与 Max 的差距会把货架估算低估约三分之一（17.52 / 13.14 ≈ 1.33），再加上自放电、保护电路漏电、电芯个体差异，实际库存 SOC 分布会更宽。货架寿命预算还要加上电芯自放电（示例 2%/月 × 12 个月 = 24%）与保护板/主机漏电，并考虑运输法规对荷电状态的限制；仓储与运输 SOC 策略应与电量计 Ship Mode、唤醒方式、首次上电校准一起设计。 </p><p> “低功耗”不是看一个 IQ 数字就够。需要确认：进入/退出 Ship Mode 的条件与时间、唤醒源（按键、充电插入、总线命令）、休眠时是否仍响应 I²C、电池电压低时是否自动进入；这些行为决定整机待机与仓储策略，也决定电量计在长期存放后能否被正确唤醒和重新校准。测试时要在实际 Vbat、温度与总线状态下测，不能只抄手册的典型值。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 功耗状态与年自耗电估算（条件：1S 3000 mAh、一年按 8760 h、不含自放电与保护板/主机漏电；示例 IQ 为虚构值）</caption><thead><tr><th>状态</th><th>示例 Typ / Max</th><th>年耗电量 Typ / Max</th><th>占 3000 mAh 比例</th><th>工程含义</th></tr></thead><tbody><tr><td>工作（空载、I²C 空闲）</td><td>45 / 60 µA</td><td>394.2 / 525.6 mAh</td><td>13.14% / 17.52%</td><td>不能长期存放；工作时长受自耗电影响</td></tr><tr><td>Ship Mode</td><td>0.5 / 1.5 µA</td><td>4.38 / 13.14 mAh</td><td>0.15% / 0.44%</td><td>仓储/运输必进；需评估进入/唤醒条件</td></tr><tr><td>电芯自放电（示例 2%/月）</td><td>—</td><td>约 720 mAh（12 个月线性近似）</td><td>约 24%</td><td>与电量计 IQ 叠加；高温会加速</td></tr><tr><td>保护板/主机漏电</td><td>按整机实测</td><td>按 µA 级累加</td><td>按实测</td><td>整机货架寿命必须一起算，不能只看芯片</td></tr></tbody></table></div><h2 id="寄存器-默认值、保留位、写保护与-读回不等于生效" tabindex="-1">寄存器：默认值、保留位、写保护与“读回不等于生效” <a class="header-anchor" href="#寄存器-默认值、保留位、写保护与-读回不等于生效" aria-label="Permalink to &quot;寄存器：默认值、保留位、写保护与“读回不等于生效”&quot;">​</a></h2><p> 读寄存器表时，先分清“地址/位域/复位值/读写属性/保留位/写保护”。复位值（Reset Value）是上电或软复位后的值，不等于你写入后的值；有些配置在 RAM 中，掉电丢失，需要重新写入；有些在 NVM/OTP 中，需要解锁、写入、校验甚至重新上电才生效；有些是影子寄存器（shadow RAM），读取返回的是当前生效值，写入的是待提交值，需要 commit 命令。只写不读回、或读回了就认为生效，是常见的固件与产线问题。 </p><p> 保留位（Reserved）通常要求写 0、读回值不确定，不能拿来做自定义标志；如果读回非零，可能是配置脚本或位域定义错、器件版本不匹配、或写入了错误的值。多位字段要注意字节序、位序（MSB/LSB）与读写宽度；跨字节读取要注意地址自增与锁存机制，避免读到“新旧混合”的值。带校验/CRC 的配置块要校验；带密钥/解锁序列的寄存器要在正确顺序下写；产线写入后要读回比对，必要时重新上电再读一次。 </p><p> 下面用示例 16 位 <code>CFG</code> 寄存器演示解码：<code>[15:14] MODE</code>、<code>[13:12] TEMP_SRC</code>、<code>[11:8] SAMPLE_AVG</code>、<code>[7:4] FAULT_MASK</code>、<code>[3:0] UPDATE_RATE</code>。手册默认值 0x92F0 解码为：MODE=normal、TEMP_SRC=external NTC、SAMPLE_AVG=4x、FAULT_MASK=OVP/UVP/OCP/OTD 全开、UPDATE_RATE=1x。某返回件读回 0x9B6A：MODE 与 TEMP_SRC 正常，但 SAMPLE_AVG=11、UPDATE_RATE=10 都是保留值，FAULT_MASK 只开了 UVP 与 OCP，OVP 与 OTD 被屏蔽。这样的配置会让过压/过温保护失效，同时采样平均与更新率处于未定义状态；根因可能是配置脚本位域错位、旧版本固件写入、或寄存器被意外改写。验证时要对比默认值/金样镜像、逐字段解码、在台架上单独置位/清位确认读写行为，并读回确认。 </p><pre><code>示例 CFG 寄存器位域（虚构，仅演示读法）：
[15:14] MODE       00=shutdown, 01=ship, 10=normal, 11=reserved
[13:12] TEMP_SRC   00=internal, 01=external NTC, 10=host, 11=reserved
[11:8]  SAMPLE_AVG 0=1x, 1=2x, 2=4x, 3=8x, 4=16x，其余保留
[7:4]   FAULT_MASK bit3=OTD, bit2=OCP, bit1=UVP, bit0=OVP
[3:0]   UPDATE_RATE 0=1x, 1=2x, 2=4x, 3=8x，其余保留

读法：value = (reg &gt;&gt; shift) &amp; ((1 &lt;&lt; width) − 1)
默认 0x92F0 → 0b1001_0010_1111_0000
  正常/外部 NTC/4x/全保护/1x
返回件 0x9B6A → 0b1001_1011_0110_1010
  保留字段非零 + 保护屏蔽 → 不能当作“正常配置”</code></pre><h2 id="可复算实例-把示例手册拆成误差预算、功耗与寄存器解码" tabindex="-1">可复算实例：把示例手册拆成误差预算、功耗与寄存器解码 <a class="header-anchor" href="#可复算实例-把示例手册拆成误差预算、功耗与寄存器解码" aria-label="Permalink to &quot;可复算实例：把示例手册拆成误差预算、功耗与寄存器解码&quot;">​</a></h2><p> 下面的脚本只依赖 Python 标准库，保存为 <code>datasheet_read_demo.py</code> 后运行 <code>python datasheet_read_demo.py</code> 即可复现。它用虚构的示例参数完成四件事：①按 7 天锚点间隔计算未校准典型值、未校准最大值、仅 25 ℃ 校准后三种口径的 SOC 漂移预算（最坏和与 RSS）；②把工作与 Ship Mode 的 Typ/Max 静态电流换算成年自耗电与 SOC 占比；③把 ±5 mV 电压误差按 LFP/NMC 不同斜率折算成 SOC 误差；④解码示例 CFG 寄存器的默认值与返回件读回值，标出保留字段与被屏蔽的保护位。再次强调：示例参数是虚构的，不能当作任何真实器件的数据；把 <code>SPEC</code> 换成你正在评估的器件参数即可复用计算框架。 </p><pre><code># 说明：以下数值是为演示“怎么读手册”构造的示例，不对应任何具体型号。
SPEC = {
    &quot;vbat_range&quot;: (2.5, 5.5),          # V
    &quot;current_range&quot;: (-5.0, 5.0),       # A
    &quot;gain_err_pct&quot;: {&quot;typ&quot;: 0.5, &quot;max&quot;: 1.5},
    &quot;gain_tempco_ppm&quot;: {&quot;typ&quot;: 100, &quot;max&quot;: 300},
    &quot;offset_ua&quot;: {&quot;typ&quot;: 10, &quot;max&quot;: 50},
    &quot;voltage_err_mv&quot;: {&quot;typ&quot;: 2, &quot;max&quot;: 5},
    &quot;iq_ua&quot;: {&quot;normal&quot;: (45, 60), &quot;ship&quot;: (0.5, 1.5)},
    &quot;soc_err_pct&quot;: {&quot;typ&quot;: 1.0, &quot;max&quot;: 2.0},
}

Q_MAH = 3000.0
DAYS = 7.0
THROUGHPUT_Q_PER_DAY = 0.5
SELF_DISCHARGE_PCT_PER_MONTH = 2.0
TEMP_DELTA_C = 40.0
CAL_GAIN_RESIDUAL_MAX_PCT = 0.2

print(&quot;1) 7 天锚点间隔的 SOC 漂移预算（1S 3000 mAh，0.5 Q/天，自放电 2%/月，标称/最大两列）&quot;)
for label, gain, off, tempco in (
    (&quot;未校准：典型值&quot;, SPEC[&quot;gain_err_pct&quot;][&quot;typ&quot;], SPEC[&quot;offset_ua&quot;][&quot;typ&quot;], SPEC[&quot;gain_tempco_ppm&quot;][&quot;typ&quot;]),
    (&quot;未校准：最大值&quot;, SPEC[&quot;gain_err_pct&quot;][&quot;max&quot;], SPEC[&quot;offset_ua&quot;][&quot;max&quot;], SPEC[&quot;gain_tempco_ppm&quot;][&quot;max&quot;]),
    (&quot;校准后：仅 25℃ 校准&quot;, CAL_GAIN_RESIDUAL_MAX_PCT, SPEC[&quot;offset_ua&quot;][&quot;max&quot;], SPEC[&quot;gain_tempco_ppm&quot;][&quot;max&quot;]),
):
    gain_soc = gain * THROUGHPUT_Q_PER_DAY * DAYS
    temp_soc = (tempco * 1e-4) * TEMP_DELTA_C * THROUGHPUT_Q_PER_DAY * DAYS   # 温漂按满量程计，再乘以吞吐
    off_soc = off * 1e-6 * DAYS * 24.0 * 1000.0 / Q_MAH * 100.0
    self_soc = SELF_DISCHARGE_PCT_PER_MONTH * DAYS / 30.0
    rss = (gain_soc ** 2 + temp_soc ** 2 + off_soc ** 2 + self_soc ** 2) ** 0.5
    wc = gain_soc + temp_soc + off_soc + self_soc
    print(f&quot;  {label:14s} 增益 {gain_soc:5.2f}% | 温漂 {temp_soc:4.2f}% | 偏置 {off_soc:4.2f}% | 自放电 {self_soc:4.2f}% &quot;
          f&quot;→ 最坏和 {wc:5.2f}% / RSS {rss:5.2f}%&quot;)

print()
print(&quot;2) 电量计自身耗电对货架/运输 SOC 的影响（3000 mAh，按 1 年 = 8760 h 计，不含自放电）&quot;)
for mode in (&quot;normal&quot;, &quot;ship&quot;):
    typ, mx = SPEC[&quot;iq_ua&quot;][mode]
    for label, ua in ((&quot;typ&quot;, typ), (&quot;max&quot;, mx)):
        mah = ua * 1e-6 * 8760.0 * 1000.0
        pct = mah / Q_MAH * 100.0
        print(f&quot;  {mode:6s} {label}: {ua:5.1f} µA → {mah:8.2f} mAh/年 → {pct:6.2f}% SOC/年&quot;)

print()
print(&quot;3) 电压误差折算 SOC 误差（±5 mV max；按 δSOC ≈ δV / slope）&quot;)
for slope, name in ((1.0, &quot;LFP 平台 1 mV/%&quot;), (4.0, &quot;NMC 过渡区 4 mV/%&quot;), (8.0, &quot;NMC 中段 8 mV/%&quot;)):
    print(f&quot;  {name:20s}: 5 mV → {5.0/slope:5.2f} 个百分点&quot;)

print()
print(&quot;4) 示例 16 位 CFG 寄存器解码（虚构字段，仅演示读法）&quot;)
FIELDS = [
    (&quot;[15:14] MODE&quot;, 14, 2, {0: &quot;shutdown&quot;, 1: &quot;ship&quot;, 2: &quot;normal&quot;, 3: &quot;reserved&quot;}),
    (&quot;[13:12] TEMP_SRC&quot;, 12, 2, {0: &quot;internal&quot;, 1: &quot;external NTC&quot;, 2: &quot;host&quot;, 3: &quot;reserved&quot;}),
    (&quot;[11:8] SAMPLE_AVG&quot;, 8, 4, {0: &quot;1x&quot;, 1: &quot;2x&quot;, 2: &quot;4x&quot;, 3: &quot;8x&quot;, 4: &quot;16x&quot;}),
    (&quot;[7:4] FAULT_MASK&quot;, 4, 4, None),
    (&quot;[3:0] UPDATE_RATE&quot;, 0, 4, {0: &quot;1x&quot;, 1: &quot;2x&quot;, 2: &quot;4x&quot;, 3: &quot;8x&quot;}),
]
for reg, label in ((0x92F0, &quot;手册默认值&quot;), (0x9B6A, &quot;某返回件读回&quot;)):
    print(f&quot;  {label}: 0x{reg:04X}&quot;)
    for name, shift, width, table in FIELDS:
        val = (reg &gt;&gt; shift) &amp; ((1 &lt;&lt; width) - 1)
        if table is None:
            bits = &quot;&quot;.join(str((val &gt;&gt; b) &amp; 1) for b in (3, 2, 1, 0))
            names = [n for b, n in ((0, &quot;OVP&quot;), (1, &quot;UVP&quot;), (2, &quot;OCP&quot;), (3, &quot;OTD&quot;)) if (val &gt;&gt; b) &amp; 1]
            txt = f&quot;0b{bits} → {&#39;, &#39;.join(names) if names else &#39;全部屏蔽&#39;}&quot;
        elif val in table:
            txt = table[val]
        else:
            txt = f&quot;{val}（保留值，需查勘误/配置）&quot;
        print(f&quot;    {name:20s} = {val:2d}  {txt}&quot;)
</code></pre><p> 输出给出了几个很有代表性的对比。7 天锚点间隔下：未校准用典型值算出的最坏和 3.67%、RSS 2.29%；改用最大值后最坏和升到 10.20%、RSS 6.75%；只做 25 ℃ 校准（假设增益残差 0.2%）后，最坏和 5.65%、RSS 4.29%。校准只消掉了 25 ℃ 的增益误差，300 ppm/℃ 的温漂在 40 ℃ 温差下仍贡献 4.2%；想把 7 天漂移压到 1% 级，必须做全温补偿或全温校准，而不是只做常温两点校准。注意，手册示例的 SOC 误差 Max 是 2.0%，而这里未校准最大口径的 RSS 已达 6.75%——这不是说手册“虚标”，而是两者口径不同：手册的 2% 很可能对应校准后、特定温度与倍率的测试工况，而我们的预算把未校准增益、温漂、偏置、自放电都算进去了。读手册时必须先把“这个数在什么条件下成立”问清楚，再把系统余项补进预算。 </p><pre><code>1) 7 天锚点间隔的 SOC 漂移预算（1S 3000 mAh，0.5 Q/天，自放电 2%/月，标称/最大两列）
  未校准：典型值        增益  1.75% | 温漂 1.40% | 偏置 0.06% | 自放电 0.47% → 最坏和  3.67% / RSS  2.29%
  未校准：最大值        增益  5.25% | 温漂 4.20% | 偏置 0.28% | 自放电 0.47% → 最坏和 10.20% / RSS  6.75%
  校准后：仅 25℃ 校准   增益  0.70% | 温漂 4.20% | 偏置 0.28% | 自放电 0.47% → 最坏和  5.65% / RSS  4.29%

2) 电量计自身耗电对货架/运输 SOC 的影响（3000 mAh，按 1 年 = 8760 h 计，不含自放电）
  normal typ:  45.0 µA →   394.20 mAh/年 →  13.14% SOC/年
  normal max:  60.0 µA →   525.60 mAh/年 →  17.52% SOC/年
  ship   typ:   0.5 µA →     4.38 mAh/年 →   0.15% SOC/年
  ship   max:   1.5 µA →    13.14 mAh/年 →   0.44% SOC/年

3) 电压误差折算 SOC 误差（±5 mV max；按 δSOC ≈ δV / slope）
  LFP 平台 1 mV/%       : 5 mV →  5.00 个百分点
  NMC 过渡区 4 mV/%      : 5 mV →  1.25 个百分点
  NMC 中段 8 mV/%       : 5 mV →  0.62 个百分点

4) 示例 16 位 CFG 寄存器解码（虚构字段，仅演示读法）
  手册默认值: 0x92F0
    [15:14] MODE         =  2  normal
    [13:12] TEMP_SRC     =  1  external NTC
    [11:8] SAMPLE_AVG    =  2  4x
    [7:4] FAULT_MASK     = 15  0b1111 → OVP, UVP, OCP, OTD
    [3:0] UPDATE_RATE    =  0  1x
  某返回件读回: 0x9B6A
    [15:14] MODE         =  2  normal
    [13:12] TEMP_SRC     =  1  external NTC
    [11:8] SAMPLE_AVG    = 11  11（保留值，需查勘误/配置）
    [7:4] FAULT_MASK     =  6  0b0110 → UVP, OCP
    [3:0] UPDATE_RATE    = 10  10（保留值，需查勘误/配置）
</code></pre><div class="table-wrap"><table class="data"><caption>表 4 · 7 天锚点间隔的 SOC 漂移预算（条件：1S 3000 mAh、0.5 Q/天、自放电 2%/月、温差 40 ℃；示例手册为虚构值；数值为脚本实跑）</caption><thead><tr><th>口径</th><th>增益误差贡献</th><th>温漂贡献</th><th>偏置贡献</th><th>自放电贡献</th><th>最坏和</th><th>RSS</th></tr></thead><tbody><tr><td>未校准：典型值</td><td>1.75%</td><td>1.40%</td><td>0.06%</td><td>0.47%</td><td>3.67%</td><td>2.29%</td></tr><tr><td>未校准：最大值</td><td>5.25%</td><td>4.20%</td><td>0.28%</td><td>0.47%</td><td>10.20%</td><td>6.75%</td></tr><tr><td>校准后：仅 25 ℃ 校准</td><td>0.70%</td><td>4.20%</td><td>0.28%</td><td>0.47%</td><td>5.65%</td><td>4.29%</td></tr></tbody></table></div><div class="table-wrap"><table class="data"><caption>表 5 · 静态电流与货架寿命、电压误差与寄存器解码（条件：3000 mAh、8760 h/年、示例 IQ 为虚构值；电压斜率 1/4/8 mV/%；CFG 为虚构 16 位寄存器）</caption><thead><tr><th>项目</th><th>Typ / 默认</th><th>Max / 返回件</th><th>换算结果</th><th>读法</th></tr></thead><tbody><tr><td>工作 IQ</td><td>45 µA</td><td>60 µA</td><td>13.14% / 17.52% SOC 每年</td><td>Typ 低估约 1/3；长存必须 Ship Mode</td></tr><tr><td>Ship Mode IQ</td><td>0.5 µA</td><td>1.5 µA</td><td>0.15% / 0.44% SOC 每年</td><td>仍需叠加自放电与保护板漏电</td></tr><tr><td>电压误差 5 mV（LFP 1 mV/%）</td><td>—</td><td>±5 mV</td><td>约 5.00 个百分点</td><td>平台区对电压误差极敏感</td></tr><tr><td>电压误差 5 mV（NMC 4 / 8 mV/%）</td><td>—</td><td>±5 mV</td><td>约 1.25 / 0.62 个百分点</td><td>同一误差在不同斜率下差数倍</td></tr><tr><td>CFG 默认值</td><td>0x92F0</td><td>—</td><td>normal / NTC / 4x / 全保护 / 1x</td><td>上电复位值与金样镜像基线</td></tr><tr><td>CFG 返回件读回</td><td>—</td><td>0x9B6A</td><td>SAMPLE_AVG=11、UPDATE_RATE=10 保留；FAULT_MASK 仅 UVP/OCP</td><td>保留字段非零、保护被屏蔽，需追查写入链</td></tr></tbody></table></div><p> 寄存器这一组对照说明“读回值”本身也要会读：0x9B6A 并不是一个“看起来正常”的数，它有两个保留字段非零，并且把 OVP/OTD 从保护掩码里拿掉了。若不逐位解码，只看到“MODE=normal、TEMP_SRC=外部 NTC”就放行，等于把过压/过温保护失效和未定义行为留在产品里。工程上建议：配置写入后按字段读回比对，保留位必须为 0（或手册要求的值），保护掩码不得少于安全基线，关键配置在复位后再读一次；产线与售后都保留配置快照与固件版本，便于定位是哪一版脚本写错。 </p><h2 id="失效反例-把-typ-当保证值-低温下-7-天偏了-7-8-个百分点" tabindex="-1">失效反例：把 Typ 当保证值，低温下 7 天偏了 7.8 个百分点 <a class="header-anchor" href="#失效反例-把-typ-当保证值-低温下-7-天偏了-7-8-个百分点" aria-label="Permalink to &quot;失效反例：把 Typ 当保证值，低温下 7 天偏了 7.8 个百分点&quot;">​</a></h2><p><strong>现象：</strong>某 1S 3000 mAh 产品常温精度尚可，但低温或高倍率使用一周后，SOC 显示比库仑真值高约 6–8 个百分点；客户抱怨“电量越用越虚”。研发复盘时发现，立项时只按手册 Features 的“SOC 误差 ±1%”与 IQ 典型值 45 µA 做了估算，没有把电流增益 Max、温漂、偏置与自放电逐项列进预算；产线只做了常温两点校准，没有做全温增益/偏置校准；固件也没有启用 Ship Mode 之外的低功耗策略。 </p><p><strong>根因：</strong>三个“典型值依赖”叠加。第一，把电流增益 Typ 0.5% 当成保证值，实际批次按 Max 1.5% 算，7 天 3.5 Q 吞吐就贡献 5.25% 的漂移；第二，忽略 300 ppm/℃ 的增益温漂，40 ℃ 温差再叠加 4.2%；第三，把手册的 SOC 误差 Max 2%（特定校准/温度/工况）与本系统的未校准 7 天漂移直接比较，误以为“有余量”。加上偏置与自放电，最坏和达到 10.20%，RSS 6.75%，现场 6–8 个百分点落在两者之间，量级吻合。 </p><p><strong>验证：</strong>①用示例脚本把 Typ/Max 两列分别代入误差预算，确认 Max 口径下的漂移量级；②在高低温箱里对同一颗件做全温增益/偏置标定，把增益温漂从“手册曲线”换成实测；③检查产线校准记录，确认是否只校准了 25 ℃、是否包含偏置；④读回配置寄存器，确认采样平均、温补与保护掩码没有被错误改写（如 0x9B6A 这类保留字段非零）；⑤对比库仑真值，确认偏差方向与增益/偏置符号一致。 </p><p><strong>对策：</strong>误差预算一律先用 Max 口径，Typ 仅作典型表现/功耗估算；把温漂与偏置纳入全温校准或温度补偿；明确手册 SOC 误差的测试条件，不把它当系统漂移保证；按产品工况设置校准点、锚点间隔与 guard band；配置寄存器写入后按字段读回、保留位检查、复位复读；把本页清单纳入选型评审与量产放行检查。 </p><div class="callout warn"><div class="callout-title">手册“不保证”的写法也要会读</div><p> 有些参数只给 Typ、没有 Min/Max，或标注“由设计/特征化保证，不在出厂测试中逐颗验证”。这不等于它不可信，但意味着你的最坏情况预算不能把它当硬边界；需要用特征化数据、应用笔记、抽测或降额设计来补。看到“Typ only”就当保证值，是把风险从供应商转移到了自己的产品上。 </p></div><h2 id="读手册的检查清单" tabindex="-1">读手册的检查清单 <a class="header-anchor" href="#读手册的检查清单" aria-label="Permalink to &quot;读手册的检查清单&quot;">​</a></h2><ol class="steps"><li><strong>确认版本与勘误：</strong>记录数据手册、技术参考手册、勘误表与应用的文档编号、版本/日期；先读 Errata 与“Known Issues”，再看参数。</li><li><strong>分清四类值：</strong>绝对最大、推荐工作、电气特性 Min/Typ/Max、典型曲线；预算用 Max，Typ 仅作估算；注明哪些是“由设计/特征化保证”。</li><li><strong>抄下每个数的条件：</strong>温度、Vbat、电流范围、校准状态、采样率、负载/总线状态；没有条件的数不要直接入预算。</li><li><strong>换算成系统量：</strong>增益误差 × 吞吐电量、偏置 × 时间、温漂（ppm 级按满量程折算）× 温差 × 吞吐、电压误差 ÷ OCV 斜率、IQ × 货架时间；分别给最坏和与 RSS，并写清假设。</li><li><strong>核对口径差异：</strong>手的 SOC 精度是校准前还是校准后？含不含测试系统误差？与你系统的 7 天/30 天漂移不是同一件事，不能直接比大小。</li><li><strong>功耗分状态：</strong>工作、休眠、Ship Mode 的 IQ 与进入/唤醒条件；Typ 与 Max 都算；加上自放电与保护板/主机漏电，再评估货架与运输。</li><li><strong>寄存器按字段读：</strong>复位值、读写属性、保留位、写保护/解锁、RAM/NVM、影子寄存器与 commit；写入后读回并复位复读，保留位与保护掩码逐项检查。</li><li><strong>用实测闭环：</strong>选型/首样阶段做全温、全电流、校准前后对比；把手册值、实测值与系统预算放在一张表里，差异写明原因。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · TI 电量计数据手册、技术参考手册与勘误（bq27z561、bq34z100-G1、bq27441-G1、bq40z50-R2 等，ti.com 当前版本）：</strong>电气特性、寄存器、校准与量产条件的真实出处；本页未引用其具体数值，示例为虚构。</li><li><strong>A 级 · ADI/Maxim 与 ST 电量计数据手册（MAX17201、MAX17330、STC3115 等，analog.com / st.com 当前版本）：</strong>ModelGauge/电量计算法、寄存器与功耗参数的对照参考；具体参数以各厂商文档为准。</li><li><strong>A 级 · NXP <em>I²C-bus specification and user manual</em>（UM10204，Rev. 7.0，2021）与 SMBus Specification：</strong>总线时序、电气条件与寄存器访问的接口背景；具体限值以规范与器件手册为准。</li><li><strong>A 级 · IEC 61960-3:2017：</strong>便携式锂二次电芯/电池的容量与测试条件；用于理解容量、倍率与 SOC 测试的工况口径，具体条款以最新版本为准。</li><li><strong>A/B 级 · IEC 62133-2:2017（含 AMD1:2021）：</strong>便携式锂电池安全要求；用于理解保护阈值、运输/使用边界与安全相关寄存器配置的重要性。</li><li><strong>B 级 · JEDEC JESD22-A104（Temperature Cycling）与 JESD22-A114（HBM）：</strong>温度循环与静电放电试验方法；用于理解温漂、老化与 ESD 对参数边界的影响，不替代器件特征化。</li><li><strong>B 级 · UN <em>Manual of Tests and Criteria</em>，Part III，Sub-section 38.3；IATA Dangerous Goods Regulations：</strong>锂电池运输试验与航空运输要求；用于货架/运输 SOC 策略与 Ship Mode 设计的背景，具体以承运商与最新法规为准。</li><li><strong>D 级 · 本页示例与算例：</strong>精度、温漂、偏置、IQ、CFG 寄存器位域、默认值 0x92F0 与返回件 0x9B6A 均为虚构构造，不对应任何厂商型号；3.67%、10.20%、5.65%、13.14%、17.52%、保留字段非零等为脚本计算结果，仅用于演示读法与换算方法。</li></ol><p> 边界：本页聚焦如何读电量计数据手册中的精度、功耗与寄存器参数，不替代具体器件的数据手册、技术参考手册、勘误与应用笔记；也不展开电池包保护、认证与完整系统安全设计。与 OCV 表采集和验证的关系见<a href="/gauge/01-foundation/ocv-curve-fitting-demo.html">《OCV 曲线采集与拟合 Demo》</a>；与静态电流/货架功耗的现场排查见<a href="/gauge/09-field/sleep-current-and-ship-mode.html">《休眠漏电、Ship Mode 与整机静态功耗排查》</a>；与产线校准、CPK 的关系见<a href="/gauge/06-validation/production-cpk-yield.html">《产线校准数据与 CPK》</a>；与日志/寄存器回放工具见<a href="/gauge/08-toolbox/gauge-log-analyzer.html">《电量计日志解析与寄存器回放》</a>。 </p><p> 本页核对截至 2026-12；TI、ADI/Maxim、ST 等厂商的数据手册、勘误与参考手册会持续更新，IEC/JEDEC/UN/IATA 文档也可能换版，具体参数、寄存器定义、测试条件与运输要求以官方最新文档为准。示例脚本仅依赖 Python 3 标准库，已在编写环境实跑；用于真实选型前，请以目标器件的手册数据替换 <code>SPEC</code> 与寄存器定义并复算。 </p>`,44)])])}const q=o(n,[["render",r]]);export{c as __pageData,q as default};
