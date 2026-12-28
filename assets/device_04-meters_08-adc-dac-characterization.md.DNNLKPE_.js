import{_ as n,o as e,c as d,a6 as s}from"./chunks/framework.CQJJZeXE.js";const N=JSON.parse('{"title":"精密 ADC/DAC 台架验收：INL/DNL、直方图、噪声与建立时间","description":"用精密源、DMM 与 SMU 验收 ADC/DAC：从静态传递函数、直方图法 DNL/INL、缺失码，到基准噪声、输入驱动、DAC 建立时间与 FFT 动态指标，附可运行 Python 算例与误判排查。","frontmatter":{"title":"精密 ADC/DAC 台架验收：INL/DNL、直方图、噪声与建立时间","description":"用精密源、DMM 与 SMU 验收 ADC/DAC：从静态传递函数、直方图法 DNL/INL、缺失码，到基准噪声、输入驱动、DAC 建立时间与 FFT 动态指标，附可运行 Python 算例与误判排查。","outline":[2,3]},"headers":[],"relativePath":"device/04-meters/08-adc-dac-characterization.md","filePath":"device/04-meters/08-adc-dac-characterization.md","lastUpdated":1798321525000}'),a={name:"device/04-meters/08-adc-dac-characterization.md"};function r(o,t,D,i,L,l){return e(),d("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">设备 · 04 万用表与精密测量 · ADC/DAC 验收</div><h1>精密 ADC/DAC 台架验收：INL/DNL、直方图、噪声与建立时间</h1><p class="doc-lead"> 一块 16 位 ADC 板，输入源用 6.5 位 DMM 读数是 5.000000 V，ADC 输出却在相邻几个码之间跳；把 DMM 的读数当成“真值”、把跳码当成“ADC 坏了”，是台架验收最常见的起点。ADC/DAC 的指标要分成静态（失调、增益、INL、DNL、缺码、单调性）与动态（噪声、SNR、THD、ENOB、建立时间、毛刺），激励、测量仪器、采样数与不确定度各不相同。本文用一套可复算的 12 位直方图与 16 位 DAC 预算，说明怎样用 DMM/SMU/精密源把台架搭对、把读数看对。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-METER-08</span><span class="chip">维度：04 · 万用表与精密测量</span><span class="chip tone-brand">对象：ADC / DAC / 精密源 / DMM / SMU</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住：分辨率、准确度、噪声是三个不同的数</div><p>12 位 ADC 在 5 V 满量程的 1 LSB 是 1.22 mV，16 位是 76.3 µV，20 位是 4.77 µV；而一台 6.5 位 DMM 在 10 V 量程、1 年准确度下，读数误差可达数百微伏。DMM 的“6.5 位”只说明它能显示 5.000000 V，不说明它能验证 16 位 ADC 的每一个码。验收前先算三笔账：DUT 的 1 LSB 是多少、激励源的噪声与稳定度是多少、测量仪器的准确度与分辨力折合几个 LSB。三笔账对不上，换再多仪器也测不出可信的 INL/DNL。</p></div><p> 构造场景：一块 16 位、5 V 满量程的 ADC 板，用 6.5 位 DMM 监测输入，DMM 读数稳定在 5.00000 V，ADC 码却在 65532–65535 间跳；工程师用 DMM 直流档测输出，判定“ADC 噪声太大”。把输入改由低噪声源经 RC 驱动、DMM 用 NPLC=10 平均后，码仍在最后 2 位跳；实测 ADC 的 1 LSB 是 76 µV，而 DMM 1 年准确度合到 16 位约 3 LSB，输入源噪声与基准噪声又各占若干 LSB。此时“跳 2 个码”是 16 位 ADC 在 5 V 量程下的正常噪声表现，不能据此判坏。真正要测的是噪声的 RMS 分布、DNL/INL、缺码与基准稳定度，而不是用 DMM 的末位去对 ADC 的码。 </p><p> 本页只讲精密 ADC/DAC 的台架验收与不确定度；DMM 本身的架构与分析见 <a href="/device/04-meters/01-dmm.html">数字万用表</a>，源表与低漏电见 <a href="/device/04-meters/04-smu.html">源表（SMU）</a>，测量不确定度的一般方法见 <a href="/device/01-foundations/05-measurement-uncertainty-report.html">从校准证书到测试报告</a>。文中 12 位/16 位数值为构造算例；具体器件指标以数据手册与 IEEE 标准现行版本为准。 </p><h2 id="要验收哪些指标-静态、动态与接口" tabindex="-1">要验收哪些指标：静态、动态与接口 <a class="header-anchor" href="#要验收哪些指标-静态、动态与接口" aria-label="Permalink to &quot;要验收哪些指标：静态、动态与接口&quot;">​</a></h2><p> ADC 的静态指标描述直流输入与输出码的映射：失调误差（零输入时的码偏差）、增益误差（传递函数斜率相对理想直线的偏差）、DNL（相邻码宽度与理想 1 LSB 之差）、INL（传递函数相对端点或最佳拟合直线的最大偏差）、缺码与单调性。DNL 小于 −1 LSB 意味着某个码永远不会出现，即缺码；DAC 则关心单调性、微分非线性与输出建立时间。静态指标通常在直流或慢斜坡下测量，可用精密源、DMM 与直方图法完成。动态指标描述交流性能：SNR、THD、SINAD、SFDR、ENOB，通常用满幅或接近满幅的正弦激励并做 FFT；它们对时钟抖动、孔径延迟、基准噪声与输入驱动更敏感。接口与驱动也不可忽略：ADC 的采样保持反冲（kickback）、输入 RC、共模与基准去耦会直接改变读数。 </p><div class="table-wrap"><table class="data"><caption>表 1 · ADC/DAC 验收指标、测试方法与常见误判（术语与测试方法参考 IEEE 1241/1658；具体定义与测试条件以现行标准与器件手册为准）</caption><thead><tr><th>指标</th><th>测什么</th><th>常用方法 / 仪器</th><th>常见误判</th></tr></thead><tbody><tr><td>失调 / 增益</td><td>零码、满码与斜率</td><td>精密源 + DMM/SMU；两点或全码拟合</td><td>源未稳定、输入偏置电流、参考电压漂移</td></tr><tr><td>DNL / INL / 缺码</td><td>码宽与传递函数线性度</td><td>线性斜坡或正弦直方图；伺服法；全码扫描</td><td>样本数不足；噪声把缺码填成小计数；INL 随机游走</td></tr><tr><td>噪声 / 有效位</td><td>RMS 噪声、峰峰值、ENOB</td><td>短接输入直方图；FFT；DMM 平均 vs RMS 表</td><td>用 DMM 平均值当 RMS；忽略基准与源噪声</td></tr><tr><td>SNR / THD / SFDR</td><td>交流动态</td><td>低失真正弦 + 相干采样 + 窗函数</td><td>非相干泄漏、削顶、时钟抖动、输入驱动失真</td></tr><tr><td>DAC 建立 / 毛刺</td><td>阶跃到 1/2 LSB 的时间</td><td>示波器/高速采集 + 低电容探头；代码阶跃</td><td>用 DMM 直流读数验建立时间；负载电容与探头负载未计</td></tr><tr><td>单调性 / 接口</td><td>DAC 是否反向；数字时序</td><td>全码扫描；逻辑分析仪看接口</td><td>只测几个码；忽略时钟边沿与数据保持</td></tr></tbody></table></div><p> 测试前必须写清条件：满量程范围、参考电压、采样率、输入频率与幅度、时钟来源、温度、DUT 的电源与地、DMM 的 NPLC 与量程、是否开启自动归零、输入 RC 与驱动运放。ADC 的 DNL/INL 对参考电压与输入缓冲很敏感；DAC 的建立时间对输出负载电容与探头电容很敏感。同一颗芯片，换一个参考源、换一个输入驱动，INL 图就可能变样；把“器件不好”与“台架变了”分开，靠的是在同一条件下做 A/B 对照与黄金器件（known-good）验证。 </p><h2 id="台架怎么搭-源、表、参考与接地" tabindex="-1">台架怎么搭：源、表、参考与接地 <a class="header-anchor" href="#台架怎么搭-源、表、参考与接地" aria-label="Permalink to &quot;台架怎么搭：源、表、参考与接地&quot;">​</a></h2><p> 精密源给 ADC 提供直流或慢斜坡输入，要求低噪声、低漂移、输出阻抗足够低，并在 DUT 端用 DMM 或 SMU 的远端感测确认实际电压。若源到 DUT 之间有 RC 或缓冲器，必须把缓冲器的失调、噪声与负载效应算进去；ADC 采样瞬间的反冲会被输入 RC 吸收，RC 太大会拖慢建立，太小则驱动运放振荡。DMM/SMU 作电压测量时，6.5 位表的输入阻抗在高量程通常是 10 MΩ，低量程可能有高阻模式；对高阻分压点，要确认表的输入负载与偏置电流。基准电压源（若外置）的噪声与温漂会直接乘进 ADC 的码值，应独立测量其低频噪声与 1/f 噪声，而不是只看初始精度。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 台架误差来源与折合到 16 位 ADC 的量级（构造算例：5 V 满量程、1 LSB=76.3 µV；DMM 1 年准确度按 0.0035% reading + 0.0005% range 估计）</caption><thead><tr><th>来源</th><th>算例量级</th><th>折合 16 位 LSB</th><th>控制</th></tr></thead><tbody><tr><td>DMM 准确度（5 V、10 V 量程）</td><td>175 µV + 50 µV ≈ 225 µV</td><td>约 2.95 LSB</td><td>7.5 位表；校验/短期比对；记录 1 年指标</td></tr><tr><td>DMM 噪声与 NPLC</td><td>数 µV 至数十 µV（视档位/平均）</td><td>0.1–0.5 LSB</td><td>NPLC=10/100；自动归零；Air/统计平均</td></tr><tr><td>源漂移与低频噪声</td><td>20 µV</td><td>0.26 LSB</td><td>低噪声源；预热；DUT 端远端感测；短时测量</td></tr><tr><td>基准噪声 / 温漂</td><td>10 µV–100 µV（视基准与带宽）</td><td>0.13–1.3 LSB</td><td>低噪声基准；去耦；恒温；测 1/f 噪声</td></tr><tr><td>合成（RSS 示例）</td><td>约 226 µV</td><td>约 2.96 LSB</td><td>不能声称“测到 1 LSB 精度”；需换更高位 DMM 或降低量程</td></tr></tbody></table></div><p> 这张表解释了为什么“6.5 位 DMM 验收 16 位 ADC”在 5 V 量程上并不够：把 DMM 1 年准确度、源、基准与噪声合起来，约 2.96 LSB，已经大于 1 LSB。若只是做 DNL/INL 的“看趋势”或 12 位 ADC 验收，这个台架可能够用；若要对 16 位 ADC 做 1 LSB 级线性度判定，应换 7.5 位 DMM 或使用比率/传递法，缩短量程、改善校准与环境，并把测量不确定度写进报告。注意 DMM 的分辨力（最后一位）与准确度不是一回事：表能显示 5.000000 V，不等于它的 1 年误差就是 1 µV。 </p><h2 id="直方图法-dnl、inl-与缺码怎么算" tabindex="-1">直方图法：DNL、INL 与缺码怎么算 <a class="header-anchor" href="#直方图法-dnl、inl-与缺码怎么算" aria-label="Permalink to &quot;直方图法：DNL、INL 与缺码怎么算&quot;">​</a></h2><p> 直方图法用已知分布的输入去“扫过”所有码，统计每个码出现的次数。线性斜坡（或近似均匀分布）下，若采样数为 <code>N</code>、码数为 <code>2^n</code>，理想每码计数 <code>N/2^n</code>；实际计数 <code>counts[k]</code> 相对平均值的偏差就近似 DNL：<code>DNL[k] ≈ counts[k] / (N/2^n) − 1</code>。INL 由 DNL 累加得到：<code>INL[k] = Σ DNL[i]</code>，通常再做端点拟合或最佳直线拟合。缺码表现为某些 <code>counts[k]=0</code>，对应 DNL ≈ −1 LSB。正弦直方图也可以做，但必须按理想正弦在每个码上的概率密度归一化，不能直接拿 counts 除以均值，否则两端码会显得“多”，DNL 曲线被严重扭曲。 </p><pre><code>线性斜坡直方图（N 个样本，n 位，M=2^n 个码）：
  avg = N / M
  DNL[k] ≈ counts[k] / avg − 1
  INL[k] = Σ(i=0..k) DNL[i]（端点或最佳直线拟合后给出）
  缺码：counts[k] = 0 → DNL[k] ≈ −1
正弦直方图：需要按理想正弦的码概率密度归一化，不能直接除以平均计数。
DAC 建立时间（一阶近似）：t_settle ≈ τ × ln(ΔV_step / V_error)
  16 位、5 V 满幅、2.5 V 阶跃、误差 1/2 LSB=38.1 µV：
  ln(2.5 / 38.1e−6) ≈ 11.09 → τ=20 ns 时约 222 ns，τ=100 ns 时约 1.11 µs
动态：SNR_ideal = 6.02n + 1.76 dB；ENOB = (SNR_measured − 1.76) / 6.02</code></pre><p> 直方图法的误差主要来自样本数与噪声。每个码的计数服从近似二项/泊松分布，若每码只有 200 个样本，计数相对标准差约 7%，DNL 的噪声本底就有 ±0.07 LSB；4096 个码的 DNL 噪声累加会形成随机游走，INL 的漂移可能达到数 LSB。要测 12 位 INL 到 0.1 LSB，需要每码数十万样本、总计数十亿级，或对 DNL 做平滑/拟合；实际台架还要考虑测量时间与输入源的稳定。若用伺服法逐码测跳变点，可以降低样本数，但每个码都要闭环调源，速度慢；直方图法适合快速看全局，两者可以交叉验证。 </p><p> 对 DAC，静态 DNL/INL 常通过逐码设置、用 DMM 测输出直流来算；这会受 DMM 的准确度限制。DAC 的建立时间不能用 DMM 的平均读数测：16 位、5 V 满幅的 1/2 LSB 只有 38.1 µV，一阶 τ=20 ns 时要 222 ns 才进入误差带，而 DMM 的 NPLC=1 积分时间约 20 ms（50 Hz 下），早已把阶跃平均掉。测建立时间要用宽带示波器或高速采集，加低电容探头，并尽量减小输出负载与探头电容；若 DAC 输出要驱动容性负载，建立时间会显著变长，需在实际负载下验收。 </p><h2 id="动态指标与-demo-12-位直方图、enob-与-16-位预算" tabindex="-1">动态指标与 Demo：12 位直方图、ENOB 与 16 位预算 <a class="header-anchor" href="#动态指标与-demo-12-位直方图、enob-与-16-位预算" aria-label="Permalink to &quot;动态指标与 Demo：12 位直方图、ENOB 与 16 位预算&quot;">​</a></h2><p> 动态验收要避免把“源差”算到 ADC 头上。用低失真正弦（或低失真 DAC）作激励，采样时钟与输入频率相干，FFT 加合适窗，检查基波幅度接近满幅但不削顶；SNR 的理想值是 <code>6.02n + 1.76 dB</code>（12 位约 74.0 dB，ENOB=12），实际噪声每增加 0.6 LSB rms，ENOB 会掉到约 10.8。时钟抖动、孔径延迟、输入驱动失真与参考噪声都会让 ENOB 下降；因此 ENOB 是系统级指标，不是 ADC 单独的数字。下面的脚本用 12 位全码直方图（每码 200 个样本）计算 DNL/INL/缺码，再算理想 SNR、附加噪声后的 ENOB、16 位 DAC 建立时间，以及 6.5 位 DMM 的准确度折合 LSB。 </p><pre><code>import math, random, bisect

print(&quot;[1] 5 V 满量程下，不同位数 ADC 的 1 LSB 与 6.5 位 DMM 分辨力&quot;)
for n in (12, 16, 20, 24):
    lsb_uv = 5.0 / (2 ** n) * 1e6
    print(f&quot;{n:2d} bit: LSB={lsb_uv:9.3f} uV; 10 uV 的 DMM 只能分辨 {10/lsb_uv:6.2f} LSB&quot;)

print(&quot;[2] 12 位 ADC 全码直方图：线性扫描 200 次/码&quot;)
N_BITS = 12
N = 1 &lt;&lt; N_BITS
widths = []
for k in range(N):
    w = 1.0 + 0.10 * math.sin(2 * math.pi * k / 200) + 0.006 * (k / N - 0.5)
    widths.append(w)
for k in (2048, 3000):
    widths[k] = 0.0
scale = N / sum(widths)
widths = [w * scale for w in widths]
edges = [-2.5]
for w in widths:
    edges.append(edges[-1] + 5.0 * w / N)

def histogram(samples, noise=0.0, seed=1):
    rng = random.Random(seed)
    counts = [0] * N
    for j in range(samples):
        x = -2.5 + 5.0 * (j + 0.5) / samples
        if noise:
            x += rng.gauss(0.0, noise)
        c = bisect.bisect_right(edges, x) - 1
        if 0 &lt;= c &lt; N:
            counts[c] += 1
    return counts

def metrics(counts):
    avg = sum(counts) / N
    dnl = [c / avg - 1 for c in counts]
    inl, acc = [], 0.0
    for d in dnl:
        acc += d
        inl.append(acc)
    return dnl, inl

counts = histogram(N * 200)
dnl, inl = metrics(counts)
true_dnl = [w - 1 for w in widths]
true_inl, acc = [], 0.0
for d in true_dnl:
    acc += d
    true_inl.append(acc)
missing = [k for k, c in enumerate(counts) if c == 0]
print(f&quot;  总样本 {sum(counts)}，平均 {sum(counts)/N:.1f}/码；实测缺码 {missing}（预设 2048、3000）&quot;)
print(f&quot;  DNL 实测 {min(dnl):+.3f}..{max(dnl):+.3f} LSB；真值 {min(true_dnl):+.3f}..{max(true_dnl):+.3f} LSB&quot;)
print(f&quot;  INL 实测 {min(inl):+.2f}..{max(inl):+.2f} LSB；真值 {min(true_inl):+.2f}..{max(true_inl):+.2f} LSB&quot;)
noisy = histogram(N * 200, noise=0.15 * 5.0 / N, seed=7)
dnl_n, inl_n = metrics(noisy)
print(f&quot;  加 0.15 LSB rms 噪声后（仍 200 次/码）: DNL {min(dnl_n):+.2f}..{max(dnl_n):+.2f}, &quot;
      f&quot;INL {min(inl_n):+.2f}..{max(inl_n):+.2f} LSB（随机游走变大）&quot;)

print(&quot;[3] 理想 SNR 与附加噪声对 ENOB 的影响（12 位、满幅正弦）&quot;)
for extra in (0.0, 0.6):
    q = 1 / math.sqrt(12)
    noise = math.sqrt(q * q + extra * extra)
    snr = 20 * math.log10((2 ** 12 / 2) / math.sqrt(2) / noise)
    enob = (snr - 1.76) / 6.02
    print(f&quot;  附加噪声 {extra:.1f} LSB rms: 总噪声 {noise:.3f} LSB rms, SNR={snr:.2f} dB, ENOB={enob:.2f} bit&quot;)

print(&quot;[4] 16 位 DAC 建立到 1/2 LSB 需要多少时间（5 V 满幅、2.5 V 阶跃）&quot;)
lsb = 5.0 / (2 ** 16)
for tau_ns in (20.0, 100.0):
    t_ns = tau_ns * math.log(2.5 / (0.5 * lsb))
    print(f&quot;  tau={tau_ns:.0f} ns: 需 {t_ns:.0f} ns（1/2 LSB={0.5*lsb*1e6:.1f} uV）&quot;)

print(&quot;[5] 6.5 位 DMM 的 1 年准确度能覆盖 16 位 ADC 的几个 LSB&quot;)
reading, rng_v = 5.0, 10.0
dmm_err_uv = (reading * 35e-6 + rng_v * 5e-6) * 1e6   # 0.0035% reading + 0.0005% range
noise_uv = 5.0
src_uv = 20.0
temp_uv = 10.0
rss_uv = math.sqrt(dmm_err_uv ** 2 + noise_uv ** 2 + src_uv ** 2 + temp_uv ** 2)
print(f&quot;  DMM 项 {dmm_err_uv:.0f} uV；合成 RSS {rss_uv:.0f} uV&quot;)
for n in (12, 16, 20):
    print(f&quot;  折合 {n:2d} 位 ADC: {rss_uv / (5.0 / 2 ** n * 1e6):.2f} LSB&quot;)
</code></pre><pre><code>[1] 5 V 满量程下，不同位数 ADC 的 1 LSB 与 6.5 位 DMM 分辨力
12 bit: LSB= 1220.703 uV; 10 uV 的 DMM 只能分辨   0.01 LSB
16 bit: LSB=   76.294 uV; 10 uV 的 DMM 只能分辨   0.13 LSB
20 bit: LSB=    4.768 uV; 10 uV 的 DMM 只能分辨   2.10 LSB
24 bit: LSB=    0.298 uV; 10 uV 的 DMM 只能分辨  33.55 LSB
[2] 12 位 ADC 全码直方图：线性扫描 200 次/码
  总样本 819200，平均 200.0/码；实测缺码 [2048, 3000]（预设 2048、3000）
  DNL 实测 -1.000..+0.105 LSB；真值 -1.000..+0.102 LSB
  INL 实测 -7.60..+5.96 LSB；真值 -7.60..+5.96 LSB
  加 0.15 LSB rms 噪声后（仍 200 次/码）: DNL -1.00..+0.19, INL -7.59..+5.92 LSB（随机游走变大）
[3] 理想 SNR 与附加噪声对 ENOB 的影响（12 位、满幅正弦）
  附加噪声 0.0 LSB rms: 总噪声 0.289 LSB rms, SNR=74.01 dB, ENOB=12.00 bit
  附加噪声 0.6 LSB rms: 总噪声 0.666 LSB rms, SNR=66.75 dB, ENOB=10.80 bit
[4] 16 位 DAC 建立到 1/2 LSB 需要多少时间（5 V 满幅、2.5 V 阶跃）
  tau=20 ns: 需 222 ns（1/2 LSB=38.1 uV）
  tau=100 ns: 需 1109 ns（1/2 LSB=38.1 uV）
[5] 6.5 位 DMM 的 1 年准确度能覆盖 16 位 ADC 的几个 LSB
  DMM 项 225 uV；合成 RSS 226 uV
  折合 12 位 ADC: 0.19 LSB
  折合 16 位 ADC: 2.96 LSB
  折合 20 位 ADC: 48.24 LSB</code></pre><p> 输出把几个量级对齐了。第一，5 V 满量程下，16 位 LSB 是 76.3 µV，6.5 位 DMM 在 10 V 量程的 10 µV 分辨力只能分辨 0.13 LSB；20 位 LSB 是 4.77 µV，DMM 已分辨不了；24 位 LSB 0.298 µV，需要平均或更高位仪器。第二，构造的 12 位 ADC 在码 2048、3000 缺码，直方图准确找回；DNL 实测 −1.000 到 +0.105 LSB，INL 约 −7.6 到 +6.0 LSB；加 0.15 LSB 噪声后 DNL 最大 +0.19，INL 变化很小，说明 200 次/码对该示例仍够用，但对更高位或更小 DNL 需增加样本。第三，12 位满幅正弦的理想 SNR 74.01 dB、ENOB 12.00；附加 0.6 LSB rms 噪声后 SNR 66.75 dB、ENOB 10.80。第四，16 位 DAC 的 1/2 LSB 建立时间在 τ=20 ns 时约 222 ns，τ=100 ns 时约 1.11 µs；DMM 的直流读数根本看不到这一段。第五，6.5 位 DMM 1 年准确度约 225 µV，合成 226 µV，对 16 位是 2.96 LSB，对 20 位是 48.2 LSB。 </p><h2 id="失效反例与验收清单" tabindex="-1">失效反例与验收清单 <a class="header-anchor" href="#失效反例与验收清单" aria-label="Permalink to &quot;失效反例与验收清单&quot;">​</a></h2><p><strong>反例 A：把 DMM 平均读数当 ADC 噪声。</strong>用 NPLC=1 的 DMM 读 16 位 ADC 输出，读数平稳，就判“ADC 噪声小”；换用直方图与短接输入测 RMS，发现最后 2–3 位在跳。<strong>反例 B：源与参考没算进预算。</strong>12 位 ADC 的 INL 曲线呈低频弓形，换一颗同型号 ADC 仍一样；检查发现参考源去耦不足、输入 RC 与驱动运放引入了失真。<strong>反例 C：用 DMM 测 DAC 建立时间。</strong>DAC 输出阶跃后 DMM 显示稳定，但用示波器看，输出在 1 µs 后才进入 1/2 LSB；负载电容与探头电容也会改变建立时间。修正：DMM 只用于直流/慢速准确度；动态、噪声与建立时间用示波器/高速采集；直方图与 FFT 要写清采样数、窗函数、输入幅度与频率。 </p><div class="callout warn"><div class="callout-title">边界：ADC/DAC 指标不能脱离测试条件与系统噪声</div><p>INL/DNL、SNR、ENOB 与建立时间都依赖满量程、参考电压、输入频率、采样率、温度、输入驱动与 PCB 布局；同一器件在不同台架上的结果可能差几个 LSB。IEEE 1241/1658 给出了术语与测试方法，但具体测试电路、样本数与判定阈值要按器件手册与应用场景确定。对 16 位以上 ADC/DAC，6.5 位 DMM 的 1 年准确度往往不足以做 1 LSB 级验收，必须升级仪器或采用传递/比率法，并把激励源、基准与夹具的误差纳入不确定度预算。</p></div><ol class="steps"><li><b>先算 LSB 与预算：</b>按满量程算 1 LSB；列出源、DMM/SMU、基准、噪声、温漂与夹具的误差，判断 6.5 位是否够用。</li><li><b>固定测试条件：</b>满量程、参考电压、输入频率/幅度、采样率、时钟、温度、供电与负载；台架变动后重新验证黄金器件。</li><li><b>搭对输入驱动：</b>源阻抗、RC、缓冲运放与 ADC 反冲要匹配；DAC 输出按实际负载电容与探头负载验收；DMM 远端感测到 DUT 引脚。</li><li><b>测静态：</b>线性斜坡/正弦直方图（或伺服法）求 DNL/INL/缺码；正弦法必须按码概率归一化；记录样本数与缺码条件。</li><li><b>测噪声与动态：</b>短接输入测 RMS/峰峰；相干采样 + 合适窗测 SNR/THD/ENOB；检查削顶、时钟抖动与驱动失真。</li><li><b>测 DAC 建立与单调性：</b>用示波器/高速采集测阶跃到 1/2 LSB；扫描全码检查单调性与毛刺；记录输出负载与探头电容。</li><li><b>做不确定度与判定：</b>把 DMM 准确度、源、基准、噪声合成 RSS；用保护带判定，不把“显示位数”当准确度；保留原始数据与直方图。</li><li><b>交叉验证：</b>黄金器件、第二台表/源、FFT 与直方图互证；异常先排查台架与条件，再判器件。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A（标准/规范原文、原厂数据手册与官方手册）、B（应用笔记/技术论文）、C（教材/综述）、D（工程经验）标注。截至 2026-12，IEEE 标准版本、器件手册与台架配置可能更新；文中 ADC/DAC 模型、DNL/INL、ENOB 与建立时间均为构造算例，不针对任何具体器件。实际验收请以器件数据手册、IEEE 1241/1658 现行版本与项目规范为准。 </p><ul><li><strong>（A 级）IEEE Std 1241-2010, IEEE Standard for Terminology and Test Methods for Analog-to-Digital Converters；IEEE Std 1658-2011, IEEE Standard for Terminology and Test Methods for Digital-to-Analog Converters</strong>：ADC/DAC 术语、静态与动态测试方法；具体条款与测试条件以现行标准为准。</li><li><strong>（B 级）Analog Devices, MT-003《Understand SINAD, ENOB, SNR, THD, THD+N, and SFDR so You Don&#39;t Be Fooled by the Noise Numbers》</strong>：动态指标的定义与换算；<strong>Walt Kester, Data Conversion Handbook, Newnes/ADI, 2005</strong>：数据转换器测试与直方图方法。</li><li><strong>（A 级）Texas Instruments、Analog Devices 等 ADC/DAC 数据手册</strong>：INL/DNL、噪声、基准输入、建立时间与测试电路；具体数值与条件以所选用器件手册为准。</li><li><strong>（B 级）Tektronix、Keysight 等精密测量与示波器应用笔记</strong>：低噪声测量、差分/单端探测、DAC 建立时间与 FFT 测试实践；以现行文档为准。</li><li><strong>（D 级）工程经验</strong>：5 V/12–20 位 LSB、6.5 位 DMM 误差、200 次/码直方图、0.6 LSB 噪声与 τ=20/100 ns 建立时间均为构造算例与量级建议，需按实际器件、台架与目标不确定度调整。</li></ul><p><strong>未验证边界：</strong>本页 Demo 的直方图使用理想线性扫描与人工宽度/缺码模型，未模拟 ADC 真实的热噪声、1/f 噪声、孔径抖动、参考建立与非线性；ENOB 只用量化噪声与白噪声估算，未做 FFT；DAC 建立时间为一阶模型，未含压摆率、毛刺、负载与探头电容。没有对具体 ADC/DAC 做实测或一致性验证；用于产品认证时需按器件手册、IEEE 标准与项目测试规范补充完整测试。 </p>`,30)])])}const M=n(a,[["render",r]]);export{N as __pageData,M as default};
