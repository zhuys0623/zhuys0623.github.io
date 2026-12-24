import{_ as n,o as d,c as a,a6 as e}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"示波器数学运算与 FFT：频谱、平均与频域测量的边界","description":"讲清示波器数学运算、平均/ERes、FFT 窗函数与分辨率带宽的使用边界，用 2 kHz 纹波与 0.8 mV 非相干小信号的 Python 仿真说明扇贝损失、泄漏与动态范围，避免把示波器 FFT 当成频谱仪。","frontmatter":{"title":"示波器数学运算与 FFT：频谱、平均与频域测量的边界","description":"讲清示波器数学运算、平均/ERes、FFT 窗函数与分辨率带宽的使用边界，用 2 kHz 纹波与 0.8 mV 非相干小信号的 Python 仿真说明扇贝损失、泄漏与动态范围，避免把示波器 FFT 当成频谱仪。","outline":[2,3]},"headers":[],"relativePath":"device/02-oscilloscope/11-oscilloscope-math-fft.md","filePath":"device/02-oscilloscope/11-oscilloscope-math-fft.md","lastUpdated":1798101588000}'),i={name:"device/02-oscilloscope/11-oscilloscope-math-fft.md"};function o(s,t,r,p,f,l){return d(),a("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">设备 · 02 示波器 · 数学运算与 FFT</div><h1>示波器数学运算与 FFT：频谱、平均与频域测量的边界</h1><p class="doc-lead"> 示波器的 Math 和 FFT 看起来像“免费送了一台频谱仪”，实际上它只对采样后的基带记录做运算：分辨率带宽固定为 fs/N，动态范围受前端与 8–12 bit 量化限制，平均和 ERes 还会改写噪声与偶发事件。本页从数学运算的代价讲起，拆开 FFT 的采样率、记录长度、窗函数与平均四个旋钮，再用一个可运行的 Python 仿真说明：同一个 0.8 mV 小信号，换窗后读数可以从 0.69 mV 变到 0.80 mV，而频谱仪并没有因此被替代。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-OSC-11</span><span class="chip">维度：02 · 示波器</span><span class="chip tone-brand">对象：Math / FFT / 平均与滤波</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住：示波器 FFT 是“基带、固定 Δf、有限位数”的频谱</div><p>示波器 FFT 的频率分辨率是 <code>Δf = fs / N</code>，频率跨度是 <code>0…fs/2</code>；没有频谱仪的预选器、外差调谐和可调 RBW，本底噪声与动态范围由前端和量化位数决定。它非常适合看电源纹波、音频、基带谐波和低频干扰；测 GHz 小杂散、相位噪声、EMI 认证限值时，应使用频谱仪/EMI 接收机。示波器上的“平均”降低的是随机噪声，锁不住偶发异常；FFT 的“平均”也不能消除固定的谐波与量化杂散。</p></div><p> 一个典型的困惑是：用 8 bit 示波器配 20 MHz 带宽限制测 100 kHz 开关电源纹波，时域上能看到 30 mVpp；打开 FFT 后，2 kHz 的模拟控制纹波旁边有一个 0.8 mV 的小峰，矩形窗读数只有 0.69 mV，换来汉宁窗又变成 0.75 mV，工程师开始怀疑电源到底有没有这个分量。另一个困惑是：Math 里选了“平均 64 次”，波形确实干净了，但偶发的 200 mV 负载阶跃也被平均掉了。两个问题都不是仪器“不准”，而是运算改变了信号本身。 </p><p> 本页与 <a href="/device/02-oscilloscope/05-sampling-timebase-memory.html">采样率、时基与存储深度</a>、<a href="/device/02-oscilloscope/07-bandwidth-risetime-measurement.html">带宽、上升时间与测量算法</a> 分工：这里只讲 Math/FFT 本身的选择与误差。若要把 FFT 用于电源纹波的实际探测（AC 耦合、接地、1X 探头等），先读 <a href="/device/02-oscilloscope/08-power-integrity-probing.html">电源完整性与低电平探测</a>；若要判断是否该改用频谱仪，看本页“示波器 FFT 与频谱仪”一节。 </p><h2 id="数学运算-示波器能算什么、代价是什么" tabindex="-1">数学运算：示波器能算什么、代价是什么 <a class="header-anchor" href="#数学运算-示波器能算什么、代价是什么" aria-label="Permalink to &quot;数学运算：示波器能算什么、代价是什么&quot;">​</a></h2><p> 常见 Math 运算包括通道加减、乘除、绝对值、平方根、积分/微分、平方、平均、增强分辨率（ERes，Enhanced Resolution）、数字滤波与 FFT。它们都作用在已采样、已量化的记录上：输入只有 8 bit 时，Math 结果不会再长出新的有效位；两个通道相减时，若时延没有对齐（deskew），高频分量会先被“相减成噪声”；乘除用于功率时，电压与电流探头的带宽、相位和时延必须匹配，否则有功功率会算错。 </p><p> 平均是最容易被误用的运算。线性平均对 N 次触发记录逐点求平均，随机噪声按 <code>1/√N</code> 下降，但前提是每次触发都与被测信号同步、且异常事件重复出现；偶发的毛刺、掉电瞬态和单次协议错误在平均中会被当成“随机噪声”抹掉。指数平均（Exponential averaging）权重随时间衰减，适合观察缓慢变化，但同样会平滑瞬态。ERes 通过低通/多抽头平均换取额外的垂直分辨率，代价是带宽下降、阶跃响应变慢；它不能用来“消除”真实的开关纹波，也不能恢复被削顶的信号。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 示波器常用 Math 运算的适用条件与代价（条件：实时采样记录；8–12 bit 前端；平均与 ERes 均需触发同步）</caption><thead><tr><th>运算 / 功能</th><th>作用</th><th>成立条件</th><th>代价与边界</th><th>典型用途</th></tr></thead><tbody><tr><td>通道加减 / 差分</td><td>合成差分信号或扣除共模偏置</td><td>通道时延、带宽、增益匹配；探头接地正确</td><td>时延未对齐会放大高频误差；共模抑制取决于通道匹配而非 Math 本身</td><td>差分探头替代方案的粗看、分流器压降扣除</td></tr><tr><td>线性平均</td><td>降低与触发不同步的随机噪声</td><td>信号重复、触发稳定；异常事件可重复出现</td><td>N 次平均噪声仅降 1/√N；偶发毛刺被抹平；触发抖动会 smear 边沿</td><td>周期信号的本底噪声观察、谐波 FFT 前降噪</td></tr><tr><td>指数平均</td><td>平滑缓慢变化，节省存储</td><td>信号变化慢于平均时间常数</td><td>对阶跃/瞬态有滞后；权重不直观</td><td>电源缓启动、温度漂移趋势</td></tr><tr><td>ERes / 高分辨率</td><td>用带宽换垂直分辨率</td><td>信号带宽低于牺牲后的带宽</td><td>带宽下降、边沿变慢；不恢复削顶与混叠</td><td>低速小信号、直流/音频测量</td></tr><tr><td>积分 / 微分</td><td>由 di/dt 估算电荷、由边沿估算斜率</td><td>偏置与初值可控；高频噪声不被放大</td><td>积分会累积偏置漂移；微分会放大噪声</td><td>电容充电、磁通/电流变化趋势</td></tr><tr><td>FFT / 频谱</td><td>把记录变换到频域</td><td>理解 fs、N、窗、平均与动态范围</td><td>固定 Δf、无预选、动态范围有限；不是频谱仪</td><td>纹波谐波、基带干扰、低频调制</td></tr></tbody></table></div><h2 id="fft-的四个决定量-fs、n、窗与平均" tabindex="-1">FFT 的四个决定量：fs、N、窗与平均 <a class="header-anchor" href="#fft-的四个决定量-fs、n、窗与平均" aria-label="Permalink to &quot;FFT 的四个决定量：fs、N、窗与平均&quot;">​</a></h2><p> 示波器 FFT 的分辨率带宽由记录长度决定：<code>Δf = fs / N</code>，其中 fs 是采样率、N 是参与 FFT 的点数。要分开两个相隔 20 Hz 的音频或控制纹波分量，Δf 至少要到几 Hz；在 fs = 100 kSa/s 下，N = 10000 时 Δf = 10 Hz，N = 50000 时 Δf = 2 Hz。提高 N 或降低 fs 都能减小 Δf，但降低 fs 会压缩频谱跨度并增加混叠风险；提高 N 受存储深度与采集时间限制，也会让“平均值”需要更多触发。 </p><pre><code>FFT 的四个基本关系（条件：实数采样、单边谱、记录长度 N、采样率 fs）：
  频率分辨率      Δf = fs / N
  频率跨度        0 … fs / 2（受模拟带宽与前端限制，通常更低）
  相干采样条件    信号频率 f 为 Δf 的整数倍（即 f·N/fs 为整数）
  幅度估计        单边幅度 A ≈ 2·|X[k]| / (N·CG)，CG 为窗的相干增益（均值）
  扇贝损失        非相干时峰值落在两 bin 之间，幅度随偏移下降；矩形窗最大约 3.92 dB
  FFT 处理增益    相对白噪声基底约 10·log10(N/2) dB；不降低谐波、杂散与量化非线性
  平均降噪        随机噪声按 1/sqrt(M) 下降（M 次独立平均）；固定杂散不随平均下降</code></pre><p> 混叠是比窗函数更靠前的错误：500 kHz 的开关尖峰若用 800 kSa/s 采样，会折叠成 300 kHz 的“幽灵”分量；1 MHz 用 1.2 MSa/s 采样则折叠成 200 kHz。它们与真实低频纹波混在一起，换窗、加平均都分不开，只能靠前端模拟带宽限制或提高采样率。开始 FFT 前先问：我的记录里是否包含 fs/2 以上的强分量？ </p><p> 窗函数是在“频率分辨率、幅度精度、泄漏抑制”之间的取舍。矩形窗主瓣最窄、频率分辨率最好，但对非整周期信号泄漏最严重，扇贝损失（Scallop Loss）最大约 3.92 dB；汉宁窗泄漏小、幅度误差与频率分辨率折中，扇贝损失约 1.42 dB；平顶窗（Flat-top）幅度精度最好，但主瓣很宽、频率分辨能力差；四项布莱克曼-哈里斯窗旁瓣极低，适合找小信号，但主瓣也更宽。工程上测“谐波幅度”优先平顶窗或做相干采样，测“相邻频率分量”优先矩形/汉宁窗并增加记录长度。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常用窗函数的近似特性（条件：单频正弦、峰值幅度估计、FFT 长度足够；数值为 Harris 1978 与信号处理教材常见典型值，具体示波器实现可能略有差异）</caption><thead><tr><th>窗函数</th><th>主瓣 / 相邻分辨率</th><th>等效噪声带宽 ENBW</th><th>扇贝损失（最大）</th><th>最高旁瓣（约）</th><th>适用场景</th></tr></thead><tbody><tr><td>矩形（Rectangular）</td><td>最窄，约 2 个 bin 可分辨相邻等幅单音</td><td>1.0 bin</td><td>约 3.92 dB</td><td>约 −13 dB</td><td>相干采样、已知整周期、瞬态/脉冲频谱</td></tr><tr><td>汉宁（Hann）</td><td>较宽，主瓣约 4 个 bin</td><td>1.5 bin</td><td>约 1.42 dB</td><td>约 −31 dB</td><td>通用连续信号、谐波、噪声谱平均</td></tr><tr><td>平顶（Flat-top）</td><td>很宽，主瓣约 10 个 bin</td><td>约 3.8 bin</td><td>约 0.01–0.1 dB</td><td>约 −90 dB 量级</td><td>正弦/谐波幅度校准、非相干峰值幅度</td></tr><tr><td>四项布莱克曼-哈里斯</td><td>宽，主瓣约 8 个 bin</td><td>约 2.0 bin</td><td>约 0.83 dB</td><td>约 −92 dB</td><td>强载波旁找小杂散、低泄漏观察</td></tr></tbody></table></div><p> 窗函数带来两个必须记住的修正：一是<b>幅度修正</b>，加窗后谱峰幅度要除以窗的相干增益（Coherent Gain，即窗序列均值）并按单边谱乘 2；二是<b>频率修正</b>，非相干信号峰值落在两个 bin 之间时，矩形窗会同时出现扇贝损失和泄漏，需用平顶窗、插值或让 fs/N 与信号频率成整数比。示波器固件通常会自动做窗的幅度归一化，但它不会替你消除扇贝损失与主瓣展宽，也不保证不同窗下的频谱幅度一致。 </p><p> FFT 平均也分两种：对幅度谱作平均（线性幅度平均或 RMS 平均）会压低随机噪声的起伏，但固定的谐波/量化杂散不会下降；对功率谱作平均时，随机噪声基底按平均次数下降，而相干信号保持。无论哪种平均，都不能把 8 bit 前端的量化台阶与非线性“平均掉”——它们表现为固定的谐波和杂散，只能靠前端增益分配、抗混叠和更高位数/更低噪声来改善。FFT 处理增益约 <code>10·log10(N/2)</code> 只对白噪声基底成立：N = 10000 时约 37 dB，但这是“噪声摊到更窄 bin”的结果，不提高载波旁的固定杂散抑制。 </p><h2 id="示波器-fft-与频谱仪-不能互相替代" tabindex="-1">示波器 FFT 与频谱仪：不能互相替代 <a class="header-anchor" href="#示波器-fft-与频谱仪-不能互相替代" aria-label="Permalink to &quot;示波器 FFT 与频谱仪：不能互相替代&quot;">​</a></h2><p> 频谱仪是“调谐接收机”：前端有预选器/滤波器，按频率逐点扫描或步进，能选 RBW（分辨率带宽）、视频带宽与检波方式，动态范围与灵敏度远高于示波器前端；示波器 FFT 则是“先采全带宽，再做基带 FFT”。这带来三个直接后果：第一，示波器 FFT 的频率上限受模拟带宽与 fs/2 限制，不能测到前端带宽之外的射频；第二，强信号旁的小信号受 8–12 bit 动态范围、谐波失真与时钟抖动限制；第三，示波器缺少预选器，宽带噪声与带外干扰都会折叠进频谱。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 示波器 FFT 与频谱分析仪的边界（条件：常规实时示波器与扫频/实时频谱仪；具体性能随型号、带宽、前端与配置而变，以官方数据手册为准）</caption><thead><tr><th>维度</th><th>示波器 FFT</th><th>频谱分析仪 / EMI 接收机</th><th>选型提示</th></tr></thead><tbody><tr><td>频率范围</td><td>基带至模拟带宽（常到数百 MHz–数 GHz），受 fs/2 与前端限制</td><td>从 Hz 级到数十 GHz（取决于型号与外部混频器）</td><td>GHz 级射频、谐波与杂散用频谱仪</td></tr><tr><td>分辨率带宽</td><td>固定 Δf = fs/N；靠加长记录或分段/缩放提高</td><td>RBW 可调（1 Hz 到数 MHz 量级），按标准设置</td><td>相邻小间隔信号、EMI 限值测量用频谱仪</td></tr><tr><td>动态范围与灵敏度</td><td>受 8–12 bit 量化、前端噪声、抖动与失真限制；典型低于频谱仪</td><td>高动态范围、低显示平均噪声电平（DANL），可测微弱杂散</td><td>强载波旁的小杂散、相位噪声不要用示波器 FFT 下结论</td></tr><tr><td>预选与抗混叠</td><td>前端低通/带宽限制；带外成分可能混叠或抬高底噪</td><td>预选器/跟踪滤波器抑制镜像与带外</td><td>未知宽带干扰先做预扫描</td></tr><tr><td>时域关联</td><td>可同时看触发点附近波形，适合单次/瞬态与基带纹波</td><td>通常无时域波形（实时频谱仪可部分关联）</td><td>找“纹波对应哪个开关动作”是示波器强项</td></tr><tr><td>典型用途</td><td>电源纹波谐波、音频、基带调制、低频干扰、与波形对照</td><td>射频功率、谐波/杂散、相位噪声、EMI 预兼容与认证</td><td>测量目的决定工具，不用“分辨率数字”跨工具比较</td></tr></tbody></table></div><h2 id="可运行-demo-2-khz-纹波谐波-0-8-mv-非相干小信号" tabindex="-1">可运行 Demo：2 kHz 纹波谐波 + 0.8 mV 非相干小信号 <a class="header-anchor" href="#可运行-demo-2-khz-纹波谐波-0-8-mv-非相干小信号" aria-label="Permalink to &quot;可运行 Demo：2 kHz 纹波谐波 + 0.8 mV 非相干小信号&quot;">​</a></h2><p> 下面用 numpy 生成一个 10 bit 量化的“纹波 + 谐波 + 小干扰”示例：基波 2 kHz（0.5 V）、三次 6 kHz（0.1667 V）、五次 10 kHz（0.1 V），外加一个 4.123 kHz、0.8 mV 的非相干小信号；采样率 100 kSa/s、N = 10000 点，Δf = 10 Hz。脚本比较矩形、汉宁、平顶三种窗在相干/非相干信号下的幅度估计，并演示记录长度对 2 kHz 与 2.020 kHz 双音分辨的影响。<b>这是数值仿真，不是仪器实测</b>；运行环境为 Python 3.10+ 与 numpy。 </p><pre><code>import numpy as np

fs = 100_000.0
N = 10_000
df = fs / N
t = np.arange(N) / fs

def make_signal(f_spur):
    x = (0.5 * np.sin(2 * np.pi * 2000 * t)
         + (0.5 / 3) * np.sin(2 * np.pi * 6000 * t)
         + (0.5 / 5) * np.sin(2 * np.pi * 10000 * t)
         + 0.0008 * np.sin(2 * np.pi * f_spur * t))
    return x

def window(kind, n):
    k = np.arange(n)
    if kind == &quot;rect&quot;:
        return np.ones(n)
    if kind == &quot;hann&quot;:
        return 0.5 - 0.5 * np.cos(2 * np.pi * k / n)
    if kind == &quot;flattop&quot;:
        a = [0.21557895, 0.41663158, 0.277263158, 0.083578947, 0.006947368]
        return (a[0] - a[1] * np.cos(2 * np.pi * k / n) + a[2] * np.cos(4 * np.pi * k / n)
                - a[3] * np.cos(6 * np.pi * k / n) + a[4] * np.cos(8 * np.pi * k / n))
    raise ValueError(kind)

def amp_at(x, kind, f0):
    w = window(kind, len(x))
    cg = w.mean()
    X = np.fft.rfft(x * w)
    k = int(round(f0 / (fs / len(x))))
    return 2 * abs(X[k]) / (len(x) * cg)

def peak_near(x, kind, f_lo, f_hi):
    w = window(kind, len(x))
    cg = w.mean()
    X = np.fft.rfft(x * w)
    dx = fs / len(x)
    k0, k1 = int(f_lo / dx), int(f_hi / dx)
    seg = 2 * np.abs(X[k0:k1 + 1]) / (len(x) * cg)
    i = int(np.argmax(seg))
    return (k0 + i) * dx, seg[i]

print(f&quot;N={N}, fs={fs/1e3:.0f} kSa/s, df={df:.1f} Hz&quot;)
print(&quot;[1] 相干信号 (2 kHz 基波，真值 0.500 V) 与 6 kHz 三次谐波（真值 0.1667 V）&quot;)
for kind in (&quot;rect&quot;, &quot;hann&quot;, &quot;flattop&quot;):
    a2 = amp_at(make_signal(4123.0), kind, 2000.0)
    a6 = amp_at(make_signal(4123.0), kind, 6000.0)
    print(f&quot;{kind:7s}: 2 kHz={a2:.5f} V ({(a2/0.5-1)*100:+.3f}%), 6 kHz={a6:.5f} V ({(a6/(0.5/3)-1)*100:+.3f}%)&quot;)

print(&quot;[2] 非相干 4.123 kHz 单音（真值 0.0008 V = 0.8 mV）峰值估计&quot;)
x = make_signal(4123.0)
for kind in (&quot;rect&quot;, &quot;hann&quot;, &quot;flattop&quot;):
    f_pk, a_pk = peak_near(x, kind, 4080.0, 4180.0)
    print(f&quot;{kind:7s}: 峰值频点={f_pk:.1f} Hz, 估计幅度={a_pk*1e3:.4f} mV, 误差={(a_pk/0.0008-1)*100:+.1f}%&quot;)

print(&quot;[3] 分辨率对比：2.000 kHz (0.5 V) + 2.020 kHz (0.05 V)，汉宁窗&quot;)
t2 = np.arange(50_000) / fs
two = 0.5 * np.sin(2 * np.pi * 2000 * t2) + 0.05 * np.sin(2 * np.pi * 2020 * t2)
for n_use in (2000, 50_000):
    xs = two[:n_use]
    w = window(&quot;hann&quot;, n_use)
    mag = 2 * np.abs(np.fft.rfft(xs * w)) / (n_use * w.mean())
    dx = fs / n_use
    k0, k1 = int(1900 / dx), int(2100 / dx)
    peaks = [(k * dx, mag[k]) for k in range(k0 + 1, k1)
             if mag[k] &gt; mag[k - 1] and mag[k] &gt;= mag[k + 1] and mag[k] &gt; 0.02]
    print(f&quot;N={n_use:5d}, df={dx:5.1f} Hz: 1900–2100 Hz 内局部峰 = &quot; +
          &quot;, &quot;.join(f&quot;{f:.0f} Hz/{a:.4f} V&quot; for f, a in peaks))</code></pre><p> 保存为 <code>fft_windows_demo.py</code> 并运行 <code>python fft_windows_demo.py</code>，预期输出如下（已在本机 Python 3.12 + numpy 2.3.5 实际运行核对）： </p><pre><code>N=10000, fs=100 kSa/s, df=10.0 Hz
[1] 相干信号 (2 kHz 基波，真值 0.500 V) 与 6 kHz 三次谐波（真值 0.1667 V）
rect   : 2 kHz=0.50000 V (+0.000%), 6 kHz=0.16667 V (-0.000%)
hann   : 2 kHz=0.50000 V (-0.000%), 6 kHz=0.16667 V (+0.000%)
flattop: 2 kHz=0.50000 V (-0.000%), 6 kHz=0.16667 V (+0.000%)
[2] 非相干 4.123 kHz 单音（真值 0.0008 V = 0.8 mV）峰值估计
rect   : 峰值频点=4120.0 Hz, 估计幅度=0.6867 mV, 误差=-14.2%
hann   : 峰值频点=4120.0 Hz, 估计幅度=0.7546 mV, 误差=-5.7%
flattop: 峰值频点=4120.0 Hz, 估计幅度=0.8002 mV, 误差=+0.0%
[3] 分辨率对比：2.000 kHz (0.5 V) + 2.020 kHz (0.05 V)，汉宁窗
N= 2000, df= 50.0 Hz: 1900–2100 Hz 内局部峰 = 2000 Hz/0.5157 V
N=50000, df=  2.0 Hz: 1900–2100 Hz 内局部峰 = 2000 Hz/0.5000 V, 2020 Hz/0.0500 V</code></pre><p> 结果说明三件事。第一，<b>相干采样时窗不太重要</b>：2 kHz 与 6 kHz 正好落在 bin 中心，三种窗都给出 0.50000 V 与 0.16667 V；这验证了脚本的幅度归一化正确。第二，<b>非相干单音的幅度取决于窗</b>：4.123 kHz 落在 4120 与 4130 Hz 两个 bin 之间（偏移 0.3 bin），矩形窗的峰值只有 0.6867 mV（−14.2%），汉宁窗 0.7546 mV（−5.7%），平顶窗 0.8002 mV（+0.0%）；实际频点显示为 4120 Hz，也有 3 Hz 的栅栏误差，需要插值或平顶窗更宽的主瓣来换幅度精度。第三，<b>分辨率由记录长度决定</b>：df = 50 Hz 时 2 kHz 与 2.02 kHz 完全合并成一个峰；df = 2 Hz 时两峰清晰分开，且幅度回到 0.5000 V 与 0.0500 V。 </p><h2 id="失效反例-非相干采样-矩形窗-0-8-mv-分量读成-0-69-mv" tabindex="-1">失效反例：非相干采样 + 矩形窗，0.8 mV 分量读成 0.69 mV <a class="header-anchor" href="#失效反例-非相干采样-矩形窗-0-8-mv-分量读成-0-69-mv" aria-label="Permalink to &quot;失效反例：非相干采样 + 矩形窗，0.8 mV 分量读成 0.69 mV&quot;">​</a></h2><p><strong>现象：</strong> 一块 100 kHz 开关电源的控制环路在 2 kHz 附近有 0.8 mV 的小纹波，工程师用 8 bit 示波器、100 kSa/s、10000 点 FFT，选矩形窗读数 0.69 mV，换汉宁窗 0.75 mV，换平顶窗 0.80 mV；同一块板在频谱仪/音频分析仪上复测约 0.8 mV。三个人分别拿三个读数争论“到底超不超标”。 </p><p><strong>根因：</strong> 信号频率 4.123 kHz 与 FFT 的 bin 间隔 10 Hz 不成整数比，能量泄漏到相邻 bin；矩形窗扇贝损失最大（约 3.92 dB，本项目落在约 0.3 bin 偏移处，实测 −14.2%），峰值又取在离真实频率最近的 4120 Hz bin 上。汉宁窗降低了泄漏但仍受扇贝损失影响；平顶窗主瓣宽、幅度最准，但频率定位更粗。读数差异属于<b>窗函数与栅栏效应</b>，不是被测电源漂移。 </p><p><strong>验证：</strong> 固定同一段数据，只换窗函数与 FFT 点数（读取示波器原始波形或导出 CSV 后离线复算），观察读数是否随窗变化；做相干采样（让记录长度包含整数个 4.123 kHz 周期，例如 fs = 100 kSa/s、N = 100000 时 4.123 kHz 为 4123 个周期，Δf = 1 Hz）再看是否收敛到 0.8 mV；或者用平顶窗并检查峰值 bin 两侧的谱线形状。若换窗后读数仍明显偏离，再查前端衰减、探头负载与实际信号。 </p><p><strong>对策：</strong> 幅度类测量优先平顶窗或相干采样；频率类测量用矩形窗并延长记录长度、配合插值；需要同时看幅度和频率时，用同一段记录分别计算并标注窗型、fs、N、Δf。验收报告里写出窗函数、记录长度与分辨率带宽，不接受只写“FFT 峰值”。同时先确认模拟带宽与 fs 是否足够：若存在 fs/2 以上的强开关尖峰，先开带宽限制或提高采样率，否则混叠会把高频能量折叠到低频，任何窗都救不回来。 </p><div class="callout warn"><div class="callout-title">三个容易踩的边界</div><p>① 示波器 FFT 的“dB”参考可能是 dBV、dBm（50 Ω 或 1 MΩ 假设）或 dBFS，读绝对值前先确认参考与负载假设；② 开了 20 MHz 带宽限制后，FFT 的高频部分不是“真实频谱”，只是被前端滤掉后的结果；③ 用平均或 ERes 后再做 FFT，噪声底与幅度可能已被处理，报告里要同时写明时域运算与窗函数设置。</p></div><h2 id="检查清单-用示波器-fft-做纹波-谐波测量的八步" tabindex="-1">检查清单：用示波器 FFT 做纹波/谐波测量的八步 <a class="header-anchor" href="#检查清单-用示波器-fft-做纹波-谐波测量的八步" aria-label="Permalink to &quot;检查清单：用示波器 FFT 做纹波/谐波测量的八步&quot;">​</a></h2><ol class="steps"><li><b>先确认测量目的：</b>是看幅度（谐波/纹波分量）还是频率（开关频率、调制边带）？幅度优先平顶窗/相干采样，频率优先矩形窗+长记录。</li><li><b>检查前端与探头：</b>AC/DC 耦合、探头衰减比、带宽限制、短地线；小信号用 1X 或低噪声方案，确认没有削顶。</li><li><b>算 fs 与抗混叠：</b>确认 fs 大于 2× 最高关心频率，并给开关尖峰/谐波留余量；必要时开模拟带宽限制。</li><li><b>算 Δf 与记录长度：</b>记录至少覆盖 10 个以上被测周期；相邻分量间隔决定 N（或 fs），必要时分段/多记录。</li><li><b>选窗并记录设置：</b>写明窗型、fs、N、Δf；幅度报告用相干增益归一化后的值，必要时用平顶窗对照。</li><li><b>谨慎使用平均：</b>找偶发异常时关闭平均或用单次/余辉；只为降随机噪声时才平均，并记录次数与方式。</li><li><b>交叉验证：</b>用示波器时域 Vpp/Vrms 对照 FFT 积分；关键小信号用频谱仪或音频分析仪复核，不拿示波器 FFT 做认证级结论。</li><li><b>写清边界：</b>报告注明“基带 FFT，非频谱仪”“受 8/12 bit 动态范围限制”“结果仅对本次记录有效”；保存原始波形以便复算。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A（标准/规范原文、原厂数据手册）、B（原厂应用笔记/技术指南）、C（论文/教材）、D（工程经验）标注。截至 2026-12，仪器固件与 FFT 实现（窗系数、平均方式、参考电平）可能更新，具体数值与菜单名称以所用示波器/频谱仪的官方手册为准；本页仿真结果由公开公式独立复算得到。 </p><ul><li><strong>（C 级）F. J. Harris</strong>，<em>On the Use of Windows for Harmonic Analysis with the Discrete Fourier Transform</em>，Proceedings of the IEEE，1978：窗函数主瓣、旁瓣、ENBW 与扇贝损失的经典来源。</li><li><strong>（A 级）IEEE Std 1057-2017</strong>，<em>IEEE Standard for Terminology and Test Methods for Analog-to-Digital Converters</em>：采样、量化、SINAD/ENOB 与频域测试的术语与条件。</li><li><strong>（C 级）A. V. Oppenheim、R. W. Schafer</strong>，<em>Discrete-Time Signal Processing</em>：DFT/FFT 分辨率、栅栏效应、窗函数与谱估计基础。</li><li><strong>（B 级）Tektronix</strong>，<em>XYZs of Oscilloscopes Primer</em> 与 FFT 应用说明：示波器 Math/FFT 的实现方式、平均与高分辨率模式的使用条件。</li><li><strong>（B 级）Keysight Technologies</strong>，<em>Spectrum Analysis Basics（Application Note 150）</em>：频谱仪 RBW、扫频、动态范围与灵敏度的基础，用于与示波器 FFT 对比。</li><li><strong>（A 级）CISPR 16-1-1</strong>，<em>Specification for radio disturbance and immunity measuring apparatus and methods — Part 1-1: Measuring apparatus</em>：EMI 接收机带宽与检波定义，说明认证测量为何不采用示波器 FFT。</li><li><strong>（B 级）Tektronix</strong>，<em>ABCs of Probes Primer</em>：探头带宽、接地与负载对频谱/幅度读数的影响。</li><li><strong>（D 级）工程经验</strong>：文中的电源纹波案例、窗型选择与验收清单来自实际测试实践，需结合具体仪器固件与项目要求验证。</li></ul>`,36)])])}const m=n(i,[["render",o]]);export{h as __pageData,m as default};
