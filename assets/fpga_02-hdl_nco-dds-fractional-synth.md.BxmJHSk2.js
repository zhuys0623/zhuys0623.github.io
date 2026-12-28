import{_ as d,o as n,c as a,a6 as i}from"./chunks/framework.CQJJZeXE.js";const F=JSON.parse('{"title":"NCO/DDS 与小数分频：相位累加器、查找表与 SFDR 账","description":"7.83 MHz 载波旁冒出 −63 dBc 杂散，调大查找表与加抖动各能改善多少？本文用 8192 点相干 FFT 实跑四种 NCO 实现，量化相位截断、幅度量化、相位抖动与线性插值对 SFDR、SINAD 与 ENOB 的影响，并给出频率字位宽、镜像滤波与验收清单。","frontmatter":{"title":"NCO/DDS 与小数分频：相位累加器、查找表与 SFDR 账","description":"7.83 MHz 载波旁冒出 −63 dBc 杂散，调大查找表与加抖动各能改善多少？本文用 8192 点相干 FFT 实跑四种 NCO 实现，量化相位截断、幅度量化、相位抖动与线性插值对 SFDR、SINAD 与 ENOB 的影响，并给出频率字位宽、镜像滤波与验收清单。","outline":[2,3]},"headers":[],"relativePath":"fpga/02-hdl/nco-dds-fractional-synth.md","filePath":"fpga/02-hdl/nco-dds-fractional-synth.md","lastUpdated":1798321525000}'),e={name:"fpga/02-hdl/nco-dds-fractional-synth.md"};function l(o,t,r,s,D,c){return n(),a("div",null,[...t[0]||(t[0]=[i(`<header class="doc-head"><div class="eyebrow">FPGA · 02 HDL 与设计方法 · 频率合成与波形</div><h1>NCO/DDS 与小数分频：相位累加器、查找表与 SFDR 账</h1><p class="doc-lead">NCO 和 DDS 的框图只有“相位累加器加查找表”两件事，频谱仪上却会看到一堆杂散：相位截断把低位丢掉，幅度量化给正弦加台阶，抖动把杂散摊成噪声底，线性插值又用乘法换精度。很多团队只盯着 SFDR 一个数，结果抖动后 SFDR 涨了、邻道却更差。本文用一篇可复现的相干 FFT 把 SFDR、SINAD 与 ENOB 一起算清，并给出频率字位宽、镜像滤波与验收清单。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-HDL-NCO</span><span class="chip">维度：NCO/DDS、杂散与频率合成</span><span class="chip">适用：Xilinx 7 Series / UltraScale+ 与 Intel Cyclone / Arria / Stratix / Agilex 的 DDS/NCO 与小数分频实现</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-7-83-mhz-载波旁多出-−63-dbc-杂散" tabindex="-1">一、工程现场：7.83 MHz 载波旁多出 −63 dBc 杂散 <a class="header-anchor" href="#一、工程现场-7-83-mhz-载波旁多出-−63-dbc-杂散" aria-label="Permalink to &quot;一、工程现场：7.83 MHz 载波旁多出 −63 dBc 杂散&quot;">​</a></h2><p> 一块中频采集板用 125 MHz 参考时钟驱动 FPGA 内的 NCO，产生 7.83 MHz 本振，后面接 DAC 做发射链路。频谱仪上主载波很干净，但两侧对称位置出现一组约 −63 dBc 的杂散，落在接收机邻道内，导致邻道抑制指标不过。团队先把 10 位 DAC 换成 12 位、又在电源上加滤波，杂散几乎不动；后来把 NCO 的查找表地址从 10 位扩到 12 位，杂散一下降到 −71 dBc 以下，才确认问题出在相位截断，而不是模拟前端。 </p><p> NCO 的相位累加器每次把频率字加到相位上，高位地址查正弦表；32 位相位累加器若只取高 10 位作为表地址，就等于把低 22 位相位直接截断。对于某些频率字，被截掉的低位会呈现短周期重复，截断误差随之周期化，在频谱上形成离散杂散而不是白噪声。查找表大小、表项幅度位宽、是否加抖动、是否做插值，都会同时改变 SFDR（最大杂散相对载波）与 SINAD（信号相对全部噪声加失真），只看其中一个指标做决策，很容易把问题从“杂散超”换成“噪声底超”。 </p><h2 id="二、相位累加器与频率字-分辨率、相干采样与-nco-dds-边界" tabindex="-1">二、相位累加器与频率字：分辨率、相干采样与 NCO/DDS 边界 <a class="header-anchor" href="#二、相位累加器与频率字-分辨率、相干采样与-nco-dds-边界" aria-label="Permalink to &quot;二、相位累加器与频率字：分辨率、相干采样与 NCO/DDS 边界&quot;">​</a></h2><p> N 位相位累加器的频率字为 FTW，输出频率 f<sub>out</sub> = FTW × f<sub>clk</sub> / 2<sup>N</sup>，最小步进即频率分辨率 f<sub>clk</sub> / 2<sup>N</sup>。125 MHz 时钟配 32 位累加器时，分辨率约 0.0291 Hz，10 MHz 处的频率量化误差上限不到 0.015 Hz（约 1.46 ppb）；若为了省资源只用 16 位累加器，分辨率变成约 1907 Hz，10 MHz 最近频点会偏出 229 Hz。可见“位宽够不够”首先取决于频率精度要求，其次才看杂散。 </p><p> 做频谱验证时还要区分相干采样与非相干采样。DDS 输出是周期序列，若采样点数 N 与信号周期不成整数比，即使 NCO 本身无杂散，FFT 泄漏也会在载波周围造出“假杂散”；相干采样的条件是让 FTW 对应的每 N 点恰好走整数个周期，或使用合适的窗函数并接受主瓣展宽。NCO 与 DDS 的边界也需说清：NCO 通常指数字相位累加加波形查表（或计算）生成数字样本；DDS 是“NCO + DAC + 重构滤波”的完整合成器。本文 Demo 只测数字样本的频谱，不能替代对 DAC 镜像、模拟滤波与相位噪声的测量。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 示例 NCO 的关键参数与 Demo 配置</caption><thead><tr><th>参数</th><th>取值或公式</th><th>含义与影响</th></tr></thead><tbody><tr><td>相位累加器位宽 N</td><td>32 位</td><td>频率分辨率 f<sub>clk</sub>/2<sup>32</sup> ≈ 0.0291 Hz @125 MHz</td></tr><tr><td>参考时钟 f<sub>clk</sub></td><td>125 MHz</td><td>决定输出频段与镜像位置</td></tr><tr><td>相干频点</td><td>bin 513 / 8192 点</td><td>f<sub>out</sub> = 513×125 MHz/8192 = 7.827759 MHz</td></tr><tr><td>频率字 FTW</td><td>513×2<sup>19</sup> = 268,959,744</td><td>每拍相位增量；低位全 0，便于相干采样</td></tr><tr><td>查找表地址位宽</td><td>10 位（1024 项）或 12 位（4096 项）</td><td>地址位宽越大，相位截断误差越小</td></tr><tr><td>查找表幅度位宽</td><td>10 位或 12 位有符号</td><td>影响幅度量化噪声与谐波失真</td></tr><tr><td>频谱点数</td><td>8192 点，矩形窗</td><td>相干采样下无泄漏，可直接比较杂散与噪声</td></tr></tbody></table></div><h2 id="三、杂散从哪来-相位截断、幅度量化、插值与抖动" tabindex="-1">三、杂散从哪来：相位截断、幅度量化、插值与抖动 <a class="header-anchor" href="#三、杂散从哪来-相位截断、幅度量化、插值与抖动" aria-label="Permalink to &quot;三、杂散从哪来：相位截断、幅度量化、插值与抖动&quot;">​</a></h2><p> 相位截断是最常见的杂散源。累加器低位的相位信息被直接丢掉，查表得到的值相当于理想正弦在“被量化过的相位”上的采样；当频率字含有较大的 2 的幂因子时，截断误差呈现短周期重复，杂散会集中在载波附近若干固定偏移处。把表地址从 10 位加到 12 位，相当于把截断误差缩小 4 倍，理想情况下 SFDR 约改善 12 dB，这与本文 Demo 从 63.0 dBc 到 71.3 dBc 的实测一致。继续加表代价是存储与查找功耗；此时可以改用线性插值：只存较粗的表，用相邻两点的斜率在低位相位上做一阶修正，把截断误差从“零阶台阶”压成“二阶小量”，代价是一个乘法器或移位加。 </p><p> 幅度量化则来自查找表表项的有限位数：10 位有符号幅度只有约 1,023 个电平，理想均匀量化信噪比约 6.02×10+1.76 ≈ 62 dB，但实际 SINAD 还叠加了相位截断造成的失真与噪声，所以 Demo 中 10 位幅度、10 位相位的 SINAD 只有 54.4 dB。抖动（dither）是另一条路：在截断前给相位加伪随机数，把周期化的截断误差打散成白噪声。它能把最大杂散显著压低，但总噪声功率上升，SINAD 往往变差；因此抖动适合“杂散指标卡死、噪底尚有裕量”的接收机本振，而不适合“邻道噪声已临界”的发射链路。表 2 把 Demo 四种配置的 SFDR、SINAD、ENOB 并列，便于看清“杂散—噪声”之间的交换。 </p><pre><code># NCO 杂散与噪声的三个口径（Demo 为数字样本频谱，不含 DAC 与模拟）
SFDR  = 20 log10( 基波幅度 / 最大非基波杂散幅度 )        （单位 dBc）
SINAD = 20 log10( 基波 RMS / 其余所有噪声与失真 RMS )     （单位 dB）
ENOB  = (SINAD - 1.76) / 6.02                            （单位 bit）
相位抖动：抬 SFDR（杂散摊入噪底），通常降低 SINAD；
线性插值：抬 SFDR 与 SINAD，代价是乘法/移位资源与流水延迟。</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 四种 NCO 实现的数字频谱对照（Demo 实算：8192 点相干 FFT，bin 513）</caption><thead><tr><th>实现</th><th>相位/幅度位宽</th><th>SFDR</th><th>SINAD</th><th>ENOB</th><th>资源与适用</th></tr></thead><tbody><tr><td>10 位表，无抖动</td><td>10 位 / 10 位</td><td>63.0 dBc</td><td>54.4 dB</td><td>8.7 bit</td><td>资源最省；杂散与噪底都一般，适合低成本控制或粗略本振</td></tr><tr><td>12 位表，无抖动</td><td>12 位 / 12 位</td><td>71.3 dBc</td><td>67.3 dB</td><td>10.9 bit</td><td>多 4 倍表项；精度与资源折中较好</td></tr><tr><td>10 位表 + 相位抖动</td><td>10 位 / 10 位 + 22 位抖动</td><td>80.4 dBc</td><td>51.7 dB</td><td>8.3 bit</td><td>杂散降 17.4 dB、SINAD 降 2.7 dB；噪底有余量时用</td></tr><tr><td>10 位表 + 线性插值</td><td>10 位表 / 10 位幅度</td><td>74.0 dBc</td><td>59.6 dB</td><td>9.6 bit</td><td>需 1 个乘法/移位加与流水；适合既怕杂散又怕噪底</td></tr><tr><td>10 位表 + 线性插值</td><td>10 位表 / 12 位幅度</td><td>88.6 dBc</td><td>71.6 dB</td><td>11.6 bit</td><td>幅度位宽也加上来后接近 12 位系统；适合高精度发射</td></tr></tbody></table></div><div class="callout key"><div class="callout-title">SFDR 与 SINAD 要一起看</div><p> SFDR 只回答“最大杂散有多高”，SINAD/ENOB 回答“信号相对全部噪声与失真有多干净”。抖动会把杂散摊成噪底：SFDR 变好、SINAD 变差；插值与加宽幅度则可能同时改善两者。验收指标里若只写 SFDR，供应商可以用抖动轻松达标，却在邻道或灵敏度上留下代价。 </p></div><h2 id="四、可运行-demo-8192-点相干-fft-的四种-nco-实现" tabindex="-1">四、可运行 Demo：8192 点相干 FFT 的四种 NCO 实现 <a class="header-anchor" href="#四、可运行-demo-8192-点相干-fft-的四种-nco-实现" aria-label="Permalink to &quot;四、可运行 Demo：8192 点相干 FFT 的四种 NCO 实现&quot;">​</a></h2><p> 下面的 Python 脚本只用标准库实现一个 32 位相位累加器、10/12 位查找表与 8192 点基 2 FFT。频率字取 FTW = 513×2<sup>19</sup>，保证 8192 点恰好采 513 个整周期，矩形窗下无泄漏；分别计算“10 位表无抖动、12 位表无抖动、10 位表加 22 位相位抖动、10 位表加线性插值”等实现的 SFDR、SINAD 与 ENOB。脚本中的 xorshift 抖动覆盖被丢掉的 22 位低位；线性插值用 8 位小数相位作为斜率权重。 </p><pre><code># nco_sfdr_demo.py —— 相位累加器 + 查找表 NCO 的 SFDR/SINAD（纯标准库 FFT）
import math

N = 8192
F_CLK = 125e6
BIN = 513                      # 相干采样：f_out = 513 * 125 MHz / 8192
FTW = BIN * (1 &lt;&lt; 19)          # 32 位相位累加器的频率字
PHASE_BITS = 32

def fft(a):
    n = len(a)
    j = 0
    for i in range(1, n):
        bit = n &gt;&gt; 1
        while j &amp; bit:
            j ^= bit
            bit &gt;&gt;= 1
        j ^= bit
        if i &lt; j:
            a[i], a[j] = a[j], a[i]
    length = 2
    while length &lt;= n:
        ang = -2.0 * math.pi / length
        wlen = complex(math.cos(ang), math.sin(ang))
        for i in range(0, n, length):
            w = 1.0 + 0j
            for k in range(i, i + length // 2):
                u = a[k]
                v = a[k + length // 2] * w
                a[k] = u + v
                a[k + length // 2] = u - v
                w *= wlen
        length &lt;&lt;= 1
    return a

def metrics(samples):
    X = fft([complex(v, 0.0) for v in samples])
    mag2 = [abs(v) ** 2 for v in X]
    signal = 2.0 * mag2[BIN]
    total = 2.0 * sum(mag2[1:N // 2]) + mag2[N // 2]
    spur = max(mag2[b] for b in range(3, N // 2) if b != BIN)
    sfdr = 10 * math.log10(signal / max(spur, 1e-30))
    sinad = 10 * math.log10(signal / max(total - signal, 1e-30))
    return sfdr, sinad, (sinad - 1.76) / 6.02

def run(lut_bits, amp_bits, mode):
    lut_n = 1 &lt;&lt; lut_bits
    amp = (1 &lt;&lt; (amp_bits - 1)) - 1
    lut = [round(amp * math.sin(2 * math.pi * i / lut_n)) for i in range(lut_n)]
    phase = 0
    rng = 0xACE1BEEF
    out = []
    for _ in range(N):
        if mode == &quot;dither&quot;:
            # xorshift32 生成 22 位均匀抖动，覆盖 10 位 LUT 地址被截掉的 22 位低位
            rng ^= (rng &lt;&lt; 13) &amp; 0xFFFFFFFF
            rng ^= rng &gt;&gt; 17
            rng ^= (rng &lt;&lt; 5) &amp; 0xFFFFFFFF
            p = (phase + (rng &amp; 0x3FFFFF)) &amp; 0xFFFFFFFF
        else:
            p = phase
        idx = p &gt;&gt; (PHASE_BITS - lut_bits)
        if mode == &quot;interp&quot;:
            nxt = (idx + 1) &amp; (lut_n - 1)
            frac = (p &gt;&gt; (PHASE_BITS - lut_bits - 8)) &amp; 0xFF
            val = lut[idx] + ((lut[nxt] - lut[idx]) * frac &gt;&gt; 8)
        else:
            val = lut[idx]
        out.append(val)
        phase = (phase + FTW) &amp; 0xFFFFFFFF
    return out

print(f&quot;== 1. 32 位相位累加器：f_clk={F_CLK/1e6:.0f} MHz，FTW={FTW}，f_out={BIN*F_CLK/N/1e6:.6f} MHz ==&quot;)
print(f&quot;频率分辨率 = f_clk/2^32 = {F_CLK/2**32:.4f} Hz；10 MHz 处频率量化误差上限 = ±{F_CLK/2**32/2/10e6*1e9:.2f} ppb&quot;)
print(&quot;== 2. 相干采样 FFT（8192 点），不同查表实现 ==&quot;)
cases = [
    (10, 10, &quot;plain&quot;, &quot;10 位相位 / 10 位幅度&quot;),
    (12, 12, &quot;plain&quot;, &quot;12 位相位 / 12 位幅度&quot;),
    (10, 10, &quot;dither&quot;, &quot;10 位表 + 22 位相位抖动&quot;),
    (10, 10, &quot;interp&quot;, &quot;10 位表 + 线性插值（10 位幅度）&quot;),
    (10, 12, &quot;interp&quot;, &quot;10 位表 + 线性插值（12 位幅度）&quot;),
]
for lut_bits, amp_bits, mode, label in cases:
    sfdr, sinad, enob = metrics(run(lut_bits, amp_bits, mode))
    print(f&quot;{label:30s}: SFDR {sfdr:6.1f} dBc, SINAD {sinad:5.1f} dB, ENOB {enob:4.1f} bit&quot;)</code></pre><p> 在本机用 Python 3 运行，输出如下： </p><pre><code>== 1. 32 位相位累加器：f_clk=125 MHz，FTW=268959744，f_out=7.827759 MHz ==
频率分辨率 = f_clk/2^32 = 0.0291 Hz；10 MHz 处频率量化误差上限 = ±1.46 ppb
== 2. 相干采样 FFT（8192 点），不同查表实现 ==
10 位相位 / 10 位幅度               : SFDR   63.0 dBc, SINAD  54.4 dB, ENOB  8.7 bit
12 位相位 / 12 位幅度               : SFDR   71.3 dBc, SINAD  67.3 dB, ENOB 10.9 bit
10 位表 + 22 位相位抖动              : SFDR   80.4 dBc, SINAD  51.7 dB, ENOB  8.3 bit
10 位表 + 线性插值（10 位幅度）          : SFDR   74.0 dBc, SINAD  59.6 dB, ENOB  9.6 bit
10 位表 + 线性插值（12 位幅度）          : SFDR   88.6 dBc, SINAD  71.6 dB, ENOB 11.6 bit</code></pre><p> 结果与第三节的机理一一对应。第一，10 位表的 SFDR 63.0 dBc、SINAD 54.4 dB，相当于 8.7 位有效位；把相位与幅度都扩到 12 位，SFDR 提到 71.3 dBc、SINAD 提到 67.3 dB、ENOB 10.9 位，约合每加 1 位地址提升 4 dB SFDR，略低于理论 6 dB，因为幅度量化与剩余谐波同时起作用。第二，加 22 位相位抖动后，SFDR 从 63.0 跳到 80.4 dBc（改善 17.4 dB），但 SINAD 从 54.4 降到 51.7 dB、ENOB 从 8.7 降到 8.3 位——抖动确实把离散杂散摊进了噪底。第三，10 位表加线性插值、保持 10 位幅度时，SFDR 74.0 dBc、SINAD 59.6 dB、ENOB 9.6 位，比单纯抖动更均衡；再把幅度也加到 12 位，SFDR 达 88.6 dBc、SINAD 71.6 dB、ENOB 11.6 位，说明高精度 NCO 需要相位与幅度两条路径一起加宽。第四，频率字为 268,959,744 时输出正好是 7.827759 MHz；若要 10 MHz，则 32 位 FTW 取 343,597,384，实际频点误差约 0.009 Hz，换成 16 位频率字误差会放大到约 +229 Hz。 </p><h2 id="五、从-nco-到发射链路-dac-镜像、滤波与小数分频" tabindex="-1">五、从 NCO 到发射链路：DAC 镜像、滤波与小数分频 <a class="header-anchor" href="#五、从-nco-到发射链路-dac-镜像、滤波与小数分频" aria-label="Permalink to &quot;五、从 NCO 到发射链路：DAC 镜像、滤波与小数分频&quot;">​</a></h2><p> 数字样本频谱只是第一关。DAC 零阶保持会在采样率整数倍处产生镜像：f<sub>clk</sub> − f<sub>out</sub>、f<sub>clk</sub> + f<sub>out</sub> 等分量若落在目标频带内，必须靠 DAC 后的重构滤波器压下去；DAC 本身的积分非线性、毛刺与时钟抖动还会在模拟域引入新的杂散与相噪，因此“数字 SFDR 88 dBc”不等于“模拟输出 88 dBc”。发射链路还要关注相位连续：切换频率字或调制相位时，若直接改写累加器初值会造成相位跳变与频谱展宽；正确做法是在相位累加器上做连续相位调制，或在无毛刺时刻更新频率字。 </p><p> 当系统需要极细的频率步进、快速跳频或保持相位连续时，NCO/DDS 的优势明显；若只需要一个固定高频时钟且对相噪与杂散要求严苛，小数分频 PLL（fractional-N）往往是更合适的方案：它在环路内用分数分频比合成频率，输出频率高、带外杂散可由环路滤波抑制，但频率切换速度、相位连续性与分数杂散设计是另一套问题。工程上常见的组合是“PLL 提供低相噪采样/参考时钟，NCO 做数字下变频或细步进本振，DAC 或混频器完成上变频”；做时钟分频时也可用相位累加器实现小数分频，但要清楚它的输出抖动与占空比特征，相关内容可对照<a href="/fpga/01-foundation/clocking-pll-mmcm.html">时钟网络、PLL/MMCM 与抖动</a>。 </p><div class="table-wrap"><table class="data"><caption>表 3 · NCO/DDS 在不同系统中的指标侧重与配置建议</caption><thead><tr><th>用途</th><th>首要指标</th><th>建议配置</th><th>要额外验证</th></tr></thead><tbody><tr><td>接收机数字下变频（DDC）本振</td><td>SFDR、相位噪声、频率精度</td><td>32 位累加器；根据邻道要求选 12 位表或插值；抖动仅在噪底有余量时用</td><td>邻道泄漏、阻塞信号下的杂散、频率切换相位连续性</td></tr><tr><td>发射链路中频/本振</td><td>SINAD/ENOB、DAC 镜像、带外噪声</td><td>相位与幅度同时加宽；线性插值或 Taylor 修正；固定频点可查表</td><td>DAC 镜像与重构滤波、模拟 SFDR、相噪与 EVM/ACLR</td></tr><tr><td>低成本控制/激励源</td><td>资源、频率步进、实现简单</td><td>24–32 位累加器；10 位表；无抖动；必要时查表压缩</td><td>频率误差、幅度平坦度、温度漂移</td></tr><tr><td>高精度仪器源</td><td>全频段 SFDR、幅度精度、相位噪声</td><td>32 位以上累加器；12–14 位表 + 插值/Taylor；校准系数</td><td>全频段扫描、幅度/相位校准、温漂与老化</td></tr></tbody></table></div><h2 id="六、失效反例-频率字位宽不够、抖动后邻道超、镜像没滤掉" tabindex="-1">六、失效反例：频率字位宽不够、抖动后邻道超、镜像没滤掉 <a class="header-anchor" href="#六、失效反例-频率字位宽不够、抖动后邻道超、镜像没滤掉" aria-label="Permalink to &quot;六、失效反例：频率字位宽不够、抖动后邻道超、镜像没滤掉&quot;">​</a></h2><p><strong>反例一：频率字位宽不足导致载波偏频。</strong>某设计沿用旧工程的 16 位频率字，125 MHz 时钟下分辨率约 1907 Hz；目标 10 MHz 最近频点为 10,000,228.9 Hz，偏差 +228.9 Hz。对窄带接收机这已经超出捕获范围，对扫频源则造成频率步进与标称不符。改为 20 位后偏差降到 −9.5 Hz，24 位为 −2.1 Hz，32 位仅 +0.009 Hz。频率字位宽必须由“目标频点精度 + 参考时钟频偏 + 温度漂移”共同决定，不能只看 NCO 的 SFDR。 </p><p><strong>反例二：为了压杂散加抖动，邻道噪声反而超标。</strong>某发射机中频 NCO 的 SFDR 只有 63 dBc，团队加了相位抖动后 SFDR 升到 80 dBc，但邻道功率比（ACLR）反而恶化：抖动把杂散能量摊进了整个噪声底，SINAD 降了约 2.7 dB，带内与邻道噪底一起抬高。对发射链路，带外噪声与邻道泄漏往往比单点杂散更关键；最终改为线性插值并把幅度提到 12 位，SFDR 与 SINAD 同时改善，才通过指标。 </p><p><strong>反例三：只测数字频谱，没看 DAC 镜像与采样率。</strong>某设计在 125 MHz 采样下产生 40 MHz 中频，数字 SFDR 很好，但模拟端在 125−40 = 85 MHz 处出现强镜像，而重构滤波器截止频率设得太高，镜像落进后级混频器通带，表现为带内杂散。修正时要么提高采样率把镜像推远，要么降低滤波器截止并提高阶数，同时核算 DAC 的零阶保持滚降。另有一类“假杂散”来自 FFT 非相干采样：未加窗且频点不在整数 bin，泄漏被误判为 DDS 杂散；验证时应固定相干频点或使用窗函数并区分泄漏与真实杂散。 </p><h2 id="七、工程落地与验收" tabindex="-1">七、工程落地与验收 <a class="header-anchor" href="#七、工程落地与验收" aria-label="Permalink to &quot;七、工程落地与验收&quot;">​</a></h2><p> 一个可交付的 NCO/DDS 方案，应从指标反推位宽与结构。先定频率精度与步进，决定累加器位宽；再定杂散与噪声指标，决定查找表地址/幅度位宽、是否插值或抖动；最后算资源与流水延迟，确认在目标时钟下能收敛。验证时，数字域用相干 FFT 测 SFDR、SINAD、ENOB 与频率精度；模拟域用频谱仪测镜像、相噪、幅度平坦度与邻道泄漏；系统域测切换时间、相位连续性与温漂。调频或跳频应用还要覆盖“频率字更新时刻”的相位行为与最坏频点的杂散，而不是只测一个中间频点。 </p><ol class="steps"><li><b>先定频率与步进：</b>由输出频率范围、频率误差上限与参考时钟算出最小累加器位宽，确认 FTW 不被截断或量化过粗。</li><li><b>再定杂散与噪声目标：</b>分别写清 SFDR 与 SINAD/ENOB/邻道指标；明确发射链路是否用抖动，避免用 SFDR 单一指标验收。</li><li><b>选查找表方案：</b>按指标评估 10/12 位表、线性插值或 Taylor 修正；核算表项存储、乘法/移位资源与流水延迟。</li><li><b>做相干 FFT 仿真：</b>选整数 bin 频点与合适点数，分别统计 SFDR、SINAD、ENOB；同时检查 FTW 实际频点与相位连续性。</li><li><b>设计 DAC 与重构滤波：</b>计算镜像频点，选采样率与滤波器截止/阶数；评估 DAC 分辨率、更新率、毛刺与时钟抖动。</li><li><b>做跳频与相位更新验证：</b>覆盖频率字更新、相位重置、扫频边界与最坏频点，确认无相位跳变、无溢出与异常杂散。</li><li><b>模拟域实测：</b>用频谱仪测输出杂散、相噪、幅度平坦度与邻道；把数字模型与实测差异记录为 DAC/滤波器/时钟贡献。</li><li><b>留校准与版本记录：</b>保存 FTW 表、抖动/插值配置、DAC 与滤波器参数、测试条件与原始频谱，便于复现与换代核对。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>DDS Compiler LogiCORE IP Product Guide</em> (PG141)</strong>：相位累加器、查找表、相位抖动、Taylor 修正与输出位宽配置的产品级说明；具体版本的功能与延迟以所用 IP 为准。</li><li><strong>[A] Analog Devices, <em>A Technical Tutorial on Digital Signal Synthesis</em></strong>：DDS/NCO 原理、相位截断杂散、SFDR/SNR 口径与 DAC 镜像的经典教程。</li><li><strong>[A] IEEE Std 1057 / IEEE Std 1241</strong>：波形记录仪与模数转换器的术语、动态指标与测试方法参考；SFDR、SINAD、ENOB 的测量定义以标准文本为准。</li><li><strong>[B] R. G. Lyons, <em>Understanding Digital Signal Processing</em> (Pearson, 3rd ed., 2010)</strong>：相干采样、窗函数、FFT 泄漏与数字频率合成的工程解释。</li><li><strong>[C] 频率合成与锁相环教材/应用笔记</strong>：小数分频 PLL、相位噪声与杂散折中的通用理论；具体环路与器件特性需按芯片手册评估。</li><li><strong>[D] 示例与可运行算例</strong>：Demo 采用 125 MHz、8192 点、bin 513、10/12 位查找表、xorshift 抖动等明确假设；SFDR/SINAD/ENOB 为数字样本频谱的实跑结果，不包含 DAC、模拟滤波与时钟抖动，不能直接当作硬件实测指标。</li></ul><p> 本文的数字频谱结果只针对表 1 的频点、位宽与 FFT 设置，换频率字、点数、窗函数或实现结构都会改变具体数值；抖动序列长度与 FFT 点数也会影响噪底与杂散的统计稳定性。DAC 的镜像、保持滚降、毛刺与时钟相噪，以及重构滤波器的实际带外抑制，必须用模拟测试或器件模型补充。小数分频 PLL 的环路带宽、分数杂散与锁定时间也应结合具体芯片与应用笔记评估；本文的“小数分频”只作为与 NCO 的定位对照，不构成任何环路参数设计。 </p>`,34)])])}const u=d(e,[["render",l]]);export{F as __pageData,u as default};
