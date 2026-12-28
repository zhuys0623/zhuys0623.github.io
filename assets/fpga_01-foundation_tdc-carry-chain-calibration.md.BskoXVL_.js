import{_ as n,o as a,c as i,a6 as s}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"FPGA 时间数字转换（TDC）：进位链延迟线、bin 宽度与温度漂移校准","description":"同一路 20 ns 回波，从 25 摄氏度到 65 摄氏度读数偏了 1.9 ns，测距约差 28 cm。本文拆开进位链 TDC 的抽头延迟、bin 宽度、DNL/INL 与温度漂移，给出可运行的校准误差模型，并说明平均、查表与双链补偿各自能解决什么。","frontmatter":{"title":"FPGA 时间数字转换（TDC）：进位链延迟线、bin 宽度与温度漂移校准","description":"同一路 20 ns 回波，从 25 摄氏度到 65 摄氏度读数偏了 1.9 ns，测距约差 28 cm。本文拆开进位链 TDC 的抽头延迟、bin 宽度、DNL/INL 与温度漂移，给出可运行的校准误差模型，并说明平均、查表与双链补偿各自能解决什么。","outline":[2,3]},"headers":[],"relativePath":"fpga/01-foundation/tdc-carry-chain-calibration.md","filePath":"fpga/01-foundation/tdc-carry-chain-calibration.md","lastUpdated":1798321525000}'),d={name:"fpga/01-foundation/tdc-carry-chain-calibration.md"};function r(e,t,o,p,l,b){return a(),i("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">FPGA · 01 FPGA 基础与器件结构 · 精密时间测量</div><h1>FPGA 时间数字转换（TDC）：进位链延迟线、bin 宽度与温度漂移校准</h1><p class="doc-lead">激光雷达、粒子探测与精密仪器常把进位链当“皮秒尺”用，但这条尺的刻度并不均匀，还会随温度、电压与布局漂移。同一路 20 ns 回波，常温校准后测得很准，装进高温机箱却偏了 1.9 ns，换算成测距差了约 28 cm。本文从 CARRY4 的抽头延迟讲到温度计码、DNL/INL 与 bin 宽度，说明单点校准为什么不够，并给出可运行的误差模型与温度补偿、验收清单。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-FND-TDC</span><span class="chip">维度：精密时间测量与器件结构</span><span class="chip">适用：Xilinx 7 Series / UltraScale+ 与 Intel Cyclone / Arria / Stratix 的进位链 TDC 设计</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-常温标定很准-高温测距偏了-28-cm" tabindex="-1">一、工程现场：常温标定很准，高温测距偏了 28 cm <a class="header-anchor" href="#一、工程现场-常温标定很准-高温测距偏了-28-cm" aria-label="Permalink to &quot;一、工程现场：常温标定很准，高温测距偏了 28 cm&quot;">​</a></h2><p> 一台脉冲飞行时间测距样机，用 FPGA 进位链做 20 ns 量级的时间间隔测量。25 摄氏度下用标准延迟线标定后，单次测量的 RMS 误差约 4 ps，折算测距误差不到 1 mm，指标漂亮。装进高温机箱做整机测试，65 摄氏度下同一路回波稳定读出 18.10 ns，比 20 ns 少了 1.90 ns；按光速往返折算，测距结果偏了约 28.5 cm，而且偏差随温度缓慢变化，不是随机噪声。 </p><p> 根因不在时钟抖动，而在“尺子变长了”：进位链每一级的延迟随温度上升而增大，bin 宽度整体展宽约 10.5%（按 +0.25%/摄氏度、温升 40 摄氏度估算）。同样 20 ns 的真实间隔，跨过的抽头数变少，若仍按常温标定的“每级 12 ps”换算，读数自然偏小。要解决它，先得明白进位链为什么能当时钟尺、刻度为什么不均匀，以及哪些误差可以被平均掉、哪些必须靠校准与温度补偿处理。 </p><h2 id="二、进位链为什么能当尺-抽头延迟线、温度计码与编码" tabindex="-1">二、进位链为什么能当尺：抽头延迟线、温度计码与编码 <a class="header-anchor" href="#二、进位链为什么能当尺-抽头延迟线、温度计码与编码" aria-label="Permalink to &quot;二、进位链为什么能当尺：抽头延迟线、温度计码与编码&quot;">​</a></h2><p> 在 SRAM 型 FPGA 的 CLB 切片内，进位链本为快速加法器设计，由专用走线把相邻 CARRY 单元串起来，级间延迟只有几十皮秒甚至更小，远小于普通布线的延迟。TDC 利用的正是这条专用链：把待测脉冲送入链首，沿途每个抽头接一个采样触发器，在参考时钟沿统一采样，得到一串“0…011…1”的温度计码；1 的个数表示脉冲在采样前走了多少级，从而把时间量化成“第几个抽头”。 </p><p> 由于抽头延迟只有十几皮秒，一条链通常覆盖几百皮秒到一两纳秒，20 ns 的间隔要靠“粗计数 + 细测量”拼接：粗计数器用系统时钟数整周期，细 TDC 测不足一周期的余量；或用多链、Wave Union 等结构扩展量程。采样触发器与进位链的物理位置、走线长度、输入信号到达各抽头的偏斜，都会改变每级实际延迟，因此 bin 宽度天然不均匀，而且换一个布局、换一颗器件就会变。7 系列 CARRY4 每个切片含 4 级进位，具体延迟与器件、速度等级和电压温度有关，不能拿一份旧报告的数字套到新板子上。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 进位链 TDC 的典型指标与影响因素（数量级为工程经验，具体以实测为准）</caption><thead><tr><th>指标</th><th>典型数量级</th><th>本例设置</th><th>主要影响因素</th></tr></thead><tbody><tr><td>单抽头延迟（bin 宽度）</td><td>约 10–30 ps</td><td>标称 12 ps</td><td>器件工艺、速度等级、电压、温度、抽头在链中的位置</td></tr><tr><td>单链满量程</td><td>数百 ps 至约 2 ns</td><td>128 抽头 ≈ 1.55 ns</td><td>抽头数量受切片与布线约束；更大量程靠粗计数或级联</td></tr><tr><td>量化 RMS 误差</td><td>bin 宽度 / √12</td><td>3.63 ps</td><td>理想均匀量化下的下限；实际受 DNL/INL 与噪声影响</td></tr><tr><td>DNL / INL</td><td>数 ps 至数十 ps</td><td>最大 6.55 / 22.24 ps</td><td>抽头延迟不均、布局、输入到达偏斜、时钟网络</td></tr><tr><td>温度漂移</td><td>约 0.1%–0.5%/摄氏度</td><td>+0.25%/摄氏度（假设）</td><td>载流子迁移率随温度变化；标称表若固定则产生比例误差</td></tr></tbody></table></div><h2 id="三、从码到时间-bin-宽度、dnl-inl-与误差预算" tabindex="-1">三、从码到时间：bin 宽度、DNL/INL 与误差预算 <a class="header-anchor" href="#三、从码到时间-bin-宽度、dnl-inl-与误差预算" aria-label="Permalink to &quot;三、从码到时间：bin 宽度、DNL/INL 与误差预算&quot;">​</a></h2><p> 把第 i 个抽头的实际宽度记为 w<sub>i</sub>，标称宽度记为 w<sub>0</sub>，则微分非线性 DNL<sub>i</sub> = (w<sub>i</sub> − w<sub>0</sub>)/w<sub>0</sub>，积分非线性 INL<sub>i</sub> 是各 bin 中心相对理想位置的累计偏差。若真实命中时刻在 [0, 满量程) 内均匀分布，单次测量的量化误差近似均匀分布，理想 RMS 为 sqrt(mean(w<sub>i</sub><sup>2</sup>/12))；未校准时还会叠加 INL 造成的系统性偏移，所以实测 RMSE 往往远大于 w<sub>0</sub>/√12。逐 bin 校准后，剩余误差回到量化误差、测量抖动与参考时钟抖动之和；DNL/INL 本身并不会因为多测几次平均而消失，必须靠校准或更好的布局与抽头结构减小。 </p><pre><code># TDC 误差的三个基本口径
理想量化 RMS   = sqrt( mean(w_i² / 12) )           ≈ w_0 / √12（均匀 bin）
未校准读数     = (code + 0.5) × w_0                （忽略 INL 时误差上界约 INL + w_i/2）
逐 bin 校准    = cum[i] + w_i/2，cum[i] = Σ w_j    （需实测每级宽度，或由码密度反推）
温度漂移       = bin 宽度 × (1 + α)^ΔT              （α 为每摄氏度相对漂移，需实测）</code></pre><p> 校准通常有两种来源。一是码密度法：给 TDC 灌与参考时钟不相关的随机脉冲，统计每个码出现的次数，出现多的码对应更宽的 bin；样本量要足以让统计起伏小于目标误差。二是可编程延迟线或斜坡法：用步进延迟的参考沿扫描 TDC 输入，直接测出每个 bin 的边界。无论哪种方法，都需要在目标温度点与电压条件下采集数据，或建立“温度—bin 宽度”模型在运行时插值。若只在室温做一次标定，就把 LUT 烧进配置，高温下必然出现比例误差。 </p><div class="table-wrap"><table class="data"><caption>表 2 · TDC 误差来源、表现与处理手段</caption><thead><tr><th>误差源</th><th>机制</th><th>典型表现</th><th>处理手段</th></tr></thead><tbody><tr><td>量化误差</td><td>时间落在某个 bin 内，只取 bin 中心</td><td>随机、与 bin 宽度成正比</td><td>细化 bin、多链拼接、多次测量平均</td></tr><tr><td>DNL</td><td>相邻抽头延迟不一致，码宽不均</td><td>固定码字出现概率异常</td><td>逐 bin 校准 LUT；优化布局与抽头选择</td></tr><tr><td>INL</td><td>累计码宽偏离理想直线</td><td>大间隔测量出现系统性偏差</td><td>逐 bin 校准；分段线性或查表修正</td></tr><tr><td>温度 / 电压漂移</td><td>载流子迁移率与供电变化使整条链变慢或变快</td><td>读数随温度近似线性漂移</td><td>测温补偿、双链参考、温度分档 LUT</td></tr><tr><td>参考时钟抖动</td><td>采样沿本身有抖动，粗计数与细测量不同步</td><td>与输入无相关性的随机误差</td><td>低抖动时钟、时钟树约束、相关双采样</td></tr><tr><td>亚稳态与跨域</td><td>命中靠近采样沿，触发器进入亚稳态</td><td>码字跳变或偶发大误差</td><td>同步器、气泡消除、温度计码转二进制容错</td></tr></tbody></table></div><div class="callout key"><div class="callout-title">分辨率和精度不是同一个数</div><p> bin 宽度 12 ps 只说明最小刻度；单次测量的不确定度还要叠加 DNL/INL、参考时钟抖动与亚稳态。对 TDC 提指标时，应分别写清单次 RMS、最大误差、校准后残差与 N 次平均后的 RMS，并注明平均带来的延迟与吞吐代价；只写“分辨率 12 ps”无法验收。 </p></div><h2 id="四、可运行-demo-128-抽头模型的校准与温漂账" tabindex="-1">四、可运行 Demo：128 抽头模型的校准与温漂账 <a class="header-anchor" href="#四、可运行-demo-128-抽头模型的校准与温漂账" aria-label="Permalink to &quot;四、可运行 Demo：128 抽头模型的校准与温漂账&quot;">​</a></h2><p> 下面的 Python 脚本构造一条 128 抽头、标称 12 ps 的合成进位链，人为加入约 ±0.5 LSB 的 DNL 与 22 ps 量级的 INL，然后做三件事：比较未校准与逐 bin 校准后的单次测量误差；验证 64 次平均把随机误差压到约 1/8；按 +0.25%/摄氏度估算 +10、+20、+40 摄氏度时 20 ns 间隔的读数偏差，以及温度系数只标到 5% 时残留多少误差。它不是对某颗器件的实测，而是把表 1、表 2 的关系变成可复算的数字。 </p><pre><code># tdc_bin_calibration.py —— 进位链 TDC 的 bin 非均匀性、校准与温度漂移（合成模型）
import math
import random

random.seed(20261226)
N = 128
NOMINAL = 12.0  # ps，标称 bin 宽度
# 合成 DNL：相邻抽头延迟不均，约 ±0.5 LSB
dnl = [0.35 * math.sin(i * 0.61) + 0.18 * math.cos(i * 1.73) + 0.06 * math.sin(i * 0.19)
       for i in range(N)]
width = [NOMINAL * (1.0 + d) for d in dnl]
cum = []
s = 0.0
for w in width:
    cum.append(s)
    s += w
full_span = s

def bin_of(t):
    lo, hi = 0, N - 1
    while lo &lt; hi:
        mid = (lo + hi + 1) // 2
        if cum[mid] &lt;= t:
            lo = mid
        else:
            hi = mid - 1
    return lo

def measure(t):
    b = bin_of(t)
    uncal = (b + 0.5) * NOMINAL
    cal = cum[b] + width[b] / 2.0
    return b, uncal, cal

# 1) 非均匀性指标
dnl_ps = [width[i] - NOMINAL for i in range(N)]
inl_ps = [cum[i] + width[i] / 2.0 - (i + 0.5) * NOMINAL for i in range(N)]
max_dnl = max(abs(x) for x in dnl_ps)
max_inl = max(abs(x) for x in inl_ps)
rms_q = math.sqrt(sum(w * w / 12.0 for w in width) / N)
print(f&quot;== 1. 128 抽头进位链：标称 {NOMINAL:.0f} ps，满量程 {full_span:.1f} ps ==&quot;)
print(f&quot;最大 |DNL| = {max_dnl:.2f} ps；最大 |INL| = {max_inl:.2f} ps；量化 RMS 理论值 = {rms_q:.2f} ps&quot;)

# 2) 单次测量误差：未校准 vs 逐 bin 校准
M = 200000
eu2 = ec2 = 0.0
mu = mc = 0.0
for _ in range(M):
    t = random.random() * full_span
    _, uncal, cal = measure(t)
    eu = uncal - t
    ec = cal - t
    eu2 += eu * eu
    ec2 += ec * ec
    mu = max(mu, abs(eu))
    mc = max(mc, abs(ec))
print(f&quot;== 2. {M} 次随机命中：单次误差 ==&quot;)
print(f&quot;未校准（code x 标称）：RMSE {math.sqrt(eu2/M):.2f} ps，最大 {mu:.2f} ps&quot;)
print(f&quot;逐 bin 校准后      ：RMSE {math.sqrt(ec2/M):.2f} ps，最大 {mc:.2f} ps&quot;)

# 3) 多次测量平均（同 bin 内独立抖动，取 64 次平均）
avg_err = []
for _ in range(20000):
    b = random.randrange(N)
    acc = 0.0
    for _ in range(64):
        t = cum[b] + random.random() * width[b]
        acc += (cum[b] + width[b] / 2.0) - t
    avg_err.append(acc / 64.0)
rms_avg = math.sqrt(sum(e * e for e in avg_err) / len(avg_err))
print(f&quot;== 3. 64 次平均：单 bin RMSE {rms_q:.2f} ps -&gt; {rms_avg:.2f} ps（理想 /8 = {rms_q/8:.2f} ps） ==&quot;)

# 4) 温度漂移：bin 宽度按 +0.25%/C 漂移，标称表不更新
alpha = 0.0025
for dt in (10, 20, 40):
    k = (1.0 + alpha) ** dt
    t_true = 20000.0  # ps = 20 ns
    raw_read = t_true / k
    err_ns = (raw_read - t_true) / 1000.0
    print(f&quot;温升 +{dt:2d}C: bin 展宽 {(k-1)*100:.2f}%, 20 ns 间隔未校准读数 {raw_read/1000:.2f} ns, 误差 {err_ns:+.2f} ns&quot;)
# 若温度系数补偿只标到 5% 的漂移误差
resid_ns = 20.0 * ((1.0 + alpha) ** 40 - 1.0) * 0.05
print(f&quot;补偿系数残差 5%（+40C）：20 ns 间隔残差约 {resid_ns*1000:.0f} ps&quot;)</code></pre><p> 在本机用 Python 3 运行，输出如下： </p><pre><code>== 1. 128 抽头进位链：标称 12 ps，满量程 1551.1 ps ==
最大 |DNL| = 6.55 ps；最大 |INL| = 22.24 ps；量化 RMS 理论值 = 3.63 ps
== 2. 200000 次随机命中：单次误差 ==
未校准（code x 标称）：RMSE 13.32 ps，最大 29.64 ps
逐 bin 校准后      ：RMSE 3.88 ps，最大 9.20 ps
== 3. 64 次平均：单 bin RMSE 3.63 ps -&gt; 0.45 ps（理想 /8 = 0.45 ps） ==
温升 +10C: bin 展宽 2.53%, 20 ns 间隔未校准读数 19.51 ns, 误差 -0.49 ns
温升 +20C: bin 展宽 5.12%, 20 ns 间隔未校准读数 19.03 ns, 误差 -0.97 ns
温升 +40C: bin 展宽 10.50%, 20 ns 间隔未校准读数 18.10 ns, 误差 -1.90 ns
补偿系数残差 5%（+40C）：20 ns 间隔残差约 105 ps</code></pre><p> 这组输出给出四个直接可用的判断。第一，即使标称 bin 只有 12 ps，DNL 让最大码宽偏差达到 6.55 ps，INL 累计到 22.24 ps；未校准直接按“码 × 标称宽度”换算，RMSE 是 13.32 ps、最大误差 29.64 ps，远高于 3.63 ps 的理论量化下限。第二，逐 bin 校准后 RMSE 降到 3.88 ps、最大 9.20 ps，已经接近量化极限，说明校准表主要治的是 DNL/INL 这类系统性误差。第三，64 次平均把 RMS 从 3.63 ps 降到 0.45 ps（理论 /8），但它只压随机分量；若不校准，13 ps 量级的 INL 仍然存在，靠平均救不回来。第四，温升 40 摄氏度时未补偿的 20 ns 读数只有 18.10 ns，偏差 −1.90 ns；即便按温度系数补偿、但系数只标到 5% 的漂移，仍残留约 105 ps，相当于 1.6 cm 的测距误差，对毫米级系统仍不够。 </p><h2 id="五、失效反例-常温校准、只做平均、链尾溢出" tabindex="-1">五、失效反例：常温校准、只做平均、链尾溢出 <a class="header-anchor" href="#五、失效反例-常温校准、只做平均、链尾溢出" aria-label="Permalink to &quot;五、失效反例：常温校准、只做平均、链尾溢出&quot;">​</a></h2><p><strong>反例一：只做常温校准，高温下比例失准。</strong>前文测距样机把 25 摄氏度码密度统计得到的逐 bin LUT 固化在配置里，没有温度补偿。高温下 bin 宽度整体展宽，每个码对应的真实时间都变长，读数按同一比例偏小；这种误差对短间隔和长间隔成比例，容易被误判为“参考时钟偏快”。正确做法是把温度系数或分档 LUT 做进运行时校准，或至少在整机温升范围内用标准延迟线复测并给出残差。 </p><p><strong>反例二：用“多测几次平均”掩盖 INL。</strong>某设计发现单次误差大，就固定做 64 次平均，结果重复性看起来很好（RMS 低于 1 ps），但与标准时间间隔比对仍有十几皮秒的系统偏差，不同板子之间偏差方向还不一样。原因是每家布局的 bin 宽度不同，未校准的 INL 是确定性偏差，平均只能压随机噪声；批量生产若不做逐板校准，至少要在设计上保证布局一致并留出厂校准环节。 </p><p><strong>反例三：量程边界与编码毛刺。</strong>温度计码在命中靠近采样沿时可能产生气泡（中间夹 0 或 1），简单优先级编码器会把气泡后的 1 全部计入，产生跳变；此外，细链只覆盖 1.55 ns，若粗计数与细链拼接时借位处理错误，跨越粗计数边界会差一个整周期。规避方式是温度计码转二进制前做气泡容错、对粗/细拼接做边界一致性检查，并在验证中专门扫过粗计数翻转点与满量程边界。 </p><p><strong>反例四：把 bin 宽度当测量精度报给客户。</strong>产品规格写“分辨率 12 ps”，验收却按测距误差 ±1 mm 要求；单次 RMS 3.6 ps 只折合往返测距约 0.5 mm，再叠加 DNL/INL、温漂与平均延迟，高温下就超差。修正后把规格拆成“单次 RMS、校准后最大误差、温升范围内的漂移与平均次数”，并在整机层面用标准延迟线复核。 </p><h2 id="六、工程落地-校准、补偿与验收" tabindex="-1">六、工程落地：校准、补偿与验收 <a class="header-anchor" href="#六、工程落地-校准、补偿与验收" aria-label="Permalink to &quot;六、工程落地：校准、补偿与验收&quot;">​</a></h2><p> 一个可交付的 TDC 不只是“进位链 + 采样触发器”，而是一套可校准、可观测、可验收的测量子系统。布局上，把进位链与采样触发器约束在相邻切片并固定相对位置，避免综合器随意打散；量程上，明确细链范围、粗计数位宽与溢出标志；校准上，预留码密度统计或延迟扫描接口，以及存储逐 bin LUT 的 BRAM；运行时，用片上温度传感器或外部测温做分档补偿，并把原始码、校准后时间与溢出标志一起送入后级，便于定位。若系统对温漂极敏感，可用两条同构链做比例测量或参考链监测，用参考链的漂移反推测量链的漂移。 </p><ol class="steps"><li><b>先测出真实 bin 宽度分布：</b>用随机脉冲码密度法或步进延迟扫描，在目标温度、电压下采集足够样本，记录每个码的计数与边界。</li><li><b>生成并存储校准表：</b>计算逐 bin 边界或中心、DNL/INL；把校准表放 BRAM，上电加载或由主控写入，并保留版本号与校验。</li><li><b>做温度与电压分档：</b>至少覆盖整机工作温区的高、中、低三点与电压拉偏；若用线性系数补偿，测出系数并评估残差。</li><li><b>处理气泡与跨域：</b>温度计码转二进制前做气泡过滤；命中信号与采样时钟之间的同步、复位与亚稳态路径按 CDC 方法处理。</li><li><b>验证粗细分段与边界：</b>扫描靠近粗计数翻转点、细链满量程与溢出点的间隔，确认无跳变、无回绕错误。</li><li><b>分别报告单次与平均指标：</b>给出单次测量的 RMS、最大值、DNL/INL，以及多次平均后的 RMS，并写明平均次数与对应延迟。</li><li><b>做长时温漂与批量一致性：</b>整机升温过程中连续测标准间隔，记录读数漂移；多板抽测校准残差，确认不需要逐板返修。</li></ol><div class="table-wrap"><table class="data"><caption>表 3 · TDC 验收项与建议观测口径（门槛按项目精度要求设定）</caption><thead><tr><th>验收项</th><th>测试方法</th><th>观测或判据</th></tr></thead><tbody><tr><td>逐 bin 校准有效性</td><td>随机命中统计码密度并生成 LUT</td><td>校准后 RMSE 接近 bin/√12 量级，DNL/INL 被显著压低</td></tr><tr><td>温漂残差</td><td>温箱从低温到高温扫描标准间隔</td><td>读数随温度平滑变化不超过指标；补偿后残差与系数误差估算一致</td></tr><tr><td>平均与精度</td><td>固定间隔重复测 1、16、64 次平均</td><td>RMS 按约 1/√N 下降并趋于平台；平台由 INL 或抖动决定</td></tr><tr><td>边界与溢出</td><td>扫描粗计数翻转点、细链满量程与超量程</td><td>无跳变、无错位；溢出有明确标志且后级可识别</td></tr><tr><td>长时稳定性</td><td>恒温下连续运行数小时</td><td>均值漂移与 RMS 在预算内，无累计码字偏移</td></tr></tbody></table></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>7 Series FPGAs Configurable Logic Block User Guide</em> (UG474)</strong>：CARRY4 进位链结构、抽头与切片资源；具体器件延迟以数据手册与实测为准。</li><li><strong>[A] AMD/Xilinx, <em>7 Series FPGAs Data Sheet: DC and AC Switching Characteristics</em> (DS181)</strong>：器件时序随速度等级、电压与温度变化的官方口径，用于理解 bin 宽度漂移的来源。</li><li><strong>[B] J. Wu 等, <em>The 10-ps Multitime Measurements Averaging TDC Implemented in an FPGA</em> (IEEE Transactions on Nuclear Science, 2011)</strong>：FPGA 进位链 TDC 的多次平均、码密度校准与约 10 ps RMS 实验结果的公开参考。</li><li><strong>[B] J. Y. Won, J. S. Lee, <em>Time-to-digital converter using a tuned-delay line evaluated in 28-, 40-, and 45-nm FPGAs</em></strong>：抽头延迟线 bin 宽度均匀性、线性度与多代 FPGA 对比的研究参考。</li><li><strong>[C] S. Henzler, <em>Time-to-Digital Converters</em> (Springer, 2010)</strong>：TDC 量化、DNL/INL、平均与校准的通用理论。</li><li><strong>[D] 示例与可运行模型</strong>：128 抽头、12 ps 标称、合成 DNL 与 +0.25%/摄氏度温漂均为教学假设；文中的 RMSE、INL、温漂数值由脚本按该模型算出，不代表任何具体器件或已实测板卡。</li></ul><p> 本文的模型忽略了参考时钟抖动谱、采样触发器亚稳态的统计尾部、粗计数跨域误差与多链拼接的固定偏置，也没有给出任何器件保证的 bin 宽度指标——实际上 bin 宽度与 DNL 对布局、温度和电压高度敏感，必须逐设计实测。把 TDC 用于产品前，应在目标板、目标温区与供电条件下完成码密度或延迟扫描校准，并对整机测距/测时误差做端到端验收；文中的补偿系数与残差只用于说明方法，不能替代实测数据。 </p>`,32)])])}const h=n(d,[["render",r]]);export{m as __pageData,h as default};
