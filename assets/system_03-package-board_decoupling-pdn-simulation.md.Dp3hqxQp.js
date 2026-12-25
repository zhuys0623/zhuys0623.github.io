import{_ as n,o,c as a,a6 as e}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"去耦与 PDN 仿真实战：目标阻抗、MLCC 组合与实测","description":"把电源目标阻抗拆成频段、MLCC 的 RLC 并联与反谐振，用可运行扫频脚本复算 4×22 µF 加 8×100 nF 后 10 MHz 阻抗反而升高的原因，并给出 VNA 实测与老化验证方法。","frontmatter":{"title":"去耦与 PDN 仿真实战：目标阻抗、MLCC 组合与实测","description":"把电源目标阻抗拆成频段、MLCC 的 RLC 并联与反谐振，用可运行扫频脚本复算 4×22 µF 加 8×100 nF 后 10 MHz 阻抗反而升高的原因，并给出 VNA 实测与老化验证方法。","outline":[2,3]},"headers":[],"relativePath":"system/03-package-board/decoupling-pdn-simulation.md","filePath":"system/03-package-board/decoupling-pdn-simulation.md","lastUpdated":1798114082000}'),u={name:"system/03-package-board/decoupling-pdn-simulation.md"};function r(d,t,i,l,s,p){return o(),a("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">系统 · 03 封装、板级与互连 · 去耦与 PDN 仿真实战</div><h1>去耦与 PDN 仿真实战：目标阻抗、MLCC 组合与实测</h1><p class="doc-lead"> 1.0 V 核心轨允许 5% 跌落、负载阶跃 5 A，目标阻抗只有 10 mΩ；工程师在 4 颗 22 µF 之外又并了 8 颗 100 nF，直觉上“电容更多、阻抗更低”，可扫频结果却是 10 MHz 处阻抗从 12.8 mΩ 升到 30.7 mΩ，11.5 MHz 附近出现 52 mΩ 的反谐振峰。去耦不是把电容堆上去就完事，而是目标阻抗、频段分工、安装电感与阻尼共同决定的网络问题。本页从这张“越并越差”的频响出发，用可运行脚本复算 MLCC 组合，再讲清 VNA 实测、老化与批量一致性怎样验证。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-PKG-PDN</span><span class="chip">维度：03 封装、板级与互连 / PDN、去耦与电源完整性</span><span class="chip">对象：板级电源完整性、硬件与封装协同设计、样机验证</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>目标阻抗是“频段 + 条件”的函数</strong>：Z_target = 允许纹波 / 阶跃电流，只在 VRM 环路带宽之外、封装/片上去耦接管之前的那段频段有意义；拿一个数覆盖 1 kHz 到 1 GHz，必然对不上。</li><li><strong>不同容值并联会产生反谐振</strong>：当大容值组呈感性、小容值组呈容性、两者导纳虚部抵消时，阻抗出现峰值；峰值由回路 ESR 与安装电感决定，可能比不加小电容时更高。</li><li><strong>安装电感决定高频上限，仿真必须和实测对齐</strong>：封装、过孔、平面扩散与焊盘共同构成 ESL；不校准这些寄生参数，频域仿真只是“好看的曲线”，到了样机 10 MHz 以上就会失真。</li></ul></div><h2 id="工程现场-多并了-8-颗-100-nf-10-mhz-反而更差" tabindex="-1">工程现场：多并了 8 颗 100 nF，10 MHz 反而更差 <a class="header-anchor" href="#工程现场-多并了-8-颗-100-nf-10-mhz-反而更差" aria-label="Permalink to &quot;工程现场：多并了 8 颗 100 nF，10 MHz 反而更差&quot;">​</a></h2><p>一个 1.0 V 核心轨的 PDN 评审。负载阶跃 5 A、允许 5% 电压跌落（50 mV），按最简单的口径算出目标阻抗 Z_target = 50 mV / 5 A = 10 mΩ，要求板级去耦在 0.3 MHz 到 20 MHz 内保持低于该值。初版在芯片电源引脚附近放了 4 颗 22 µF（单颗 ESR 5 mΩ、安装加本体 ESL 0.7 nH），低频段 0.3 MHz 处 5.78 mΩ，1 MHz 处 1.35 mΩ，看起来还行；但 10 MHz 处 12.76 mΩ、20 MHz 处 25.70 mΩ，高频段不达标。</p><p>硬件工程师的直觉是“高频不行就并小电容”，于是在旁边又加了 8 颗 100 nF（单颗 ESR 15 mΩ、ESL 0.5 nH）。按理想电容并联，容量更大、ESL 更小，应该更好；可重新扫频后，10 MHz 处阻抗从 12.76 mΩ 升到 30.67 mΩ，11.5 MHz 附近还冒出一个 52.0 mΩ 的峰。小电容在 20 MHz 处确实把阻抗从 25.70 mΩ 压到 2.83 mΩ，但在 10 MHz 到 15 MHz 这段，反而比不加时更差。这就是典型的反谐振：22 µF 组在高频呈感性，100 nF 组在谐振点附近呈容性，两者并联形成并联谐振，导纳虚部相互抵消，阻抗由回路损耗（ESR 与 ESR 折算到并联后的等效电阻）限制，峰值被抬高。</p><p>更值得警惕的是，问题并非“100 nF 不能加”，而是<strong>容值组合、数量与封装寄生没有一起算</strong>。把 22 µF 从 4 颗加到 8 颗、12 颗、16 颗，反谐振峰的位置与高度都会变化；把 100 nF 从 8 颗加到 16 颗，峰移到更低频、幅度也不一样。只有把每种电容的 C、ESR、ESL 与数量放进同一个节点导纳模型里扫描，才能知道你的组合在目标频段内是“补峰”还是“造峰”。</p><h2 id="概念边界-目标阻抗、去耦频段与-pdn-的分工" tabindex="-1">概念边界：目标阻抗、去耦频段与 PDN 的分工 <a class="header-anchor" href="#概念边界-目标阻抗、去耦频段与-pdn-的分工" aria-label="Permalink to &quot;概念边界：目标阻抗、去耦频段与 PDN 的分工&quot;">​</a></h2><p><strong>电源分配网络（Power Distribution Network，PDN）</strong> 是从稳压模块（VRM）输出、经过 PCB 平面/走线、过孔、封装基板、凸点，一直到芯片电源焊盘与片上电容的完整供电路径。它的任务是在负载电流快速变化时，把芯片引脚处的电压波动控制在允许范围内。频域看，PDN 的阻抗 Z(f) 与负载电流频谱 I(f) 的乘积近似给出电压噪声；时域看，负载阶跃时电荷要先由近端电容供给，再逐级由板级电容、VRM 补充。</p><p><strong>目标阻抗</strong>的常用定义是 Z_target = ΔV_allowed / ΔI_step。这个定义有几个隐含条件，必须在评审里写明。第一，ΔV_allowed 是“总允许纹波”还是“留给 PDN 的纹波预算”？如果电源还要分给 DC 精度、负载调整率、纹波与高频噪声，PDN 只能拿其中一部分。第二，ΔI_step 的上升时间与幅度是多少？阶跃越快，其频谱越宽，落到 PDN 高频段的能量越多；只有幅度没有边沿的“5 A 阶跃”无法判断高频风险。第三，目标阻抗只在 VRM 环路带宽之外成立：低于 VRM 带宽时，环路会主动调节，负载低频电流由 VRM 供给；高于某个频率后，封装与片上电容成为主要供给者，板级 PDN 不再是唯一责任方。第四，目标阻抗是“上限”不是“设计值”，实际还要留出电容容差、直流偏压降额、温度与老化余量。</p><p>工程上常把去耦分成四段，各段的责任与主要器件不同。表 1 给出一个便于评审的分段模板；分界频率不是标准规定，而是随 VRM 环路带宽、封装与芯片设计变化的工程约定，必须在项目里写清并验证。</p><div class="table-wrap"><table class="data"><caption>表 1 · PDN 频段分工与验证方式（条件：分界频率为工程约定，随 VRM 环路带宽、封装与芯片设计变化；实际以项目 PDN 规格与厂商数据为准）</caption><thead><tr><th>频段（示意）</th><th>主要供电器件</th><th>设计关注点</th><th>验证方式</th><th>常见误区</th></tr></thead><tbody><tr><td>DC~数百 kHz</td><td>VRM 环路、输入/输出大容量电容</td><td>环路稳定性、负载调整率、大容量电容 ESR 与寿命</td><td>负载阶跃、VRM 环路测试、纹波测量</td><td>把 PDN 目标阻抗套到 VRM 环路带宽以内</td></tr><tr><td>数百 kHz~数 MHz</td><td>板级大容量 MLCC/聚合物电容</td><td>容量、ESR、并联数量、平面扩散电感</td><td>VNA 低阻抗扫描、阶跃响应</td><td>只算容量，不算 ESR 与安装电感</td></tr><tr><td>数 MHz~数十 MHz</td><td>小容值 MLCC、封装基板电容</td><td>反谐振峰、安装电感、不同容值组之间的阻尼</td><td>2-port 分流测量、样机频响对比仿真</td><td>“多并小电容”制造新的反谐振峰</td></tr><tr><td>数十 MHz 以上</td><td>封装电容、片上电容、片上去耦</td><td>封装/芯片级 PDN、片上去耦面积与漏电</td><td>片上去耦仿真、封装+板联合仿真、样机噪声测量</td><td>要求板级电容在 100 MHz 仍满足 10 mΩ</td></tr></tbody></table></div><h2 id="模型-电容的-rlc、并联与反谐振" tabindex="-1">模型：电容的 RLC、并联与反谐振 <a class="header-anchor" href="#模型-电容的-rlc、并联与反谐振" aria-label="Permalink to &quot;模型：电容的 RLC、并联与反谐振&quot;">​</a></h2><p>把每颗 MLCC 近似成串联 RLC：ESR（等效串联电阻）、ESL（等效串联电感，含封装本体、焊盘、过孔与局部平面扩散）、C（容值）。在频率 f 下，单颗阻抗为 Z_i(f) = ESR + j(2πf·ESL − 1/(2πf·C))；N 颗同型号并联，近似为 Z_i/N（假设布局对称、互耦可忽略）。多组不同容值并联时，总导纳 Y(f) = Σ N_g / Z_g(f)，总阻抗 Z(f) = 1/Y(f)，再在外部串联平面扩散电感 L_plane（集总近似）与过孔/平面电阻。</p><p>反谐振的物理图像可以这样理解：低频时，大容值电容组主导，呈容性；过了它的自谐振频率后，大容值组呈感性。小容值电容组的自谐振频率更高，在某个频段仍呈容性。当频率升到某一处，大容值组的感抗与小容值组的容抗大小接近、导纳虚部相互抵消，两个组就像并联 LC 谐振回路，总导纳的实部很小，阻抗出现峰值。峰值大约由两组回路的损耗（ESR 与寄生电阻）决定；如果 ESR 很低、安装电感又小，峰值会又高又窄，正好落在负载电流频谱的敏感频段时，就会表现为电压振铃或纹波超标。</p><p>用数学条件描述：若大容值组在反谐振频点近似为感抗 jωL_b，小容值组近似为容抗 1/(jωC_s)，则反谐振角频率近似满足 ω² ≈ 1/(L_b·C_s)，即 f_anti ≈ 1/(2π√(L_b·C_s))。这个近似成立的前提是小容值组在 f_anti 处仍呈容性，也就是 f_anti 低于小容值组自身的自谐振频率 f_SRF,s = 1/(2π√(L_s·C_s))，等价于 L_b &gt; L_s（大容值组的等效电感大于小容值组的等效电感）。当大容值组并了很多颗、等效电感已经很小，而小容值组数量不多、等效电感较大时，f_anti 会落到小容值组的自谐振频率之上，此时小容值组也已经呈感性，反谐振条件被破坏；这就是“并多少、怎么并”会改变峰位置与幅度的原因。</p><pre><code>核心公式（单位：H、F、Ω；f 用 Hz）：
  单颗电容      Z_i(f) = ESR + j(2*pi*f*ESL - 1/(2*pi*f*C))
  N 颗同型号    Z_group(f) = Z_i(f) / N
  多组并联      Y(f) = sum_g N_g / Z_g(f)
                Z_board(f) = 1/Y(f) + j*2*pi*f*L_plane
  目标阻抗      Z_target = dV_allowed / dI_step
  反谐振估算    f_anti ≈ 1/(2*pi*sqrt(L_bulk * C_small))
                成立前提：f_anti &lt; f_SRF,small = 1/(2*pi*sqrt(L_small * C_small))
  判据          在负责频段内，max |Z_board(f)| &lt;= Z_target（并留老化/容差余量）</code></pre><h2 id="可运行-demo-mlcc-组合的频域扫描与反谐振" tabindex="-1">可运行 Demo：MLCC 组合的频域扫描与反谐振 <a class="header-anchor" href="#可运行-demo-mlcc-组合的频域扫描与反谐振" aria-label="Permalink to &quot;可运行 Demo：MLCC 组合的频域扫描与反谐振&quot;">​</a></h2><p>下面的脚本只用 Python 标准库，扫描 0.3 MHz 到 20 MHz 的板级阻抗，比较 7 种电容组合，并给出反谐振解析估算、加小电容前后的同频点对照、老化后的变化，以及“布局饱和”的示意。运行环境为 Python 3，保存为 <code>pdn_demo.py</code> 后执行 <code>python pdn_demo.py</code>。所有电容参数（22 µF/5 mΩ/0.7 nH、100 nF/15 mΩ/0.5 nH）与平面电感 30 pH 都是教学假设，不是任何实际器件的实测曲线；真实项目必须用厂商 SPICE/阻抗曲线与实测寄生参数替换。</p><pre><code># pdn_demo.py -- 目标阻抗、MLCC 组合与反谐振的频域算例（构造参数，非器件实测）
import math

# 1.0 V 轨、允许 5% 跌落（50 mV）、阶跃 5 A -&gt; 目标阻抗 10 mOhm；板级负责 0.3~20 MHz
V, ripple, I_step = 1.0, 0.05, 5.0
Z_target = V * ripple / I_step
L_plane = 0.03e-9  # 平面扩散电感集总近似，假设值
print(f&quot;目标阻抗 Z_target = {V} V * {ripple*100:.0f}% / {I_step} A = {Z_target*1000:.1f} mOhm&quot;)
print(&quot;板级负责频段 0.3~20 MHz：更低由 VRM 环路，更高由封装/片上去耦接管（工程假设）&quot;)

# 单颗参数：C 容值、ESR、ESL（安装+本体）；全部为教学假设，真实设计须查器件曲线
CAP = {&quot;22uF&quot;: dict(C=22e-6, esr=5e-3, esl=0.70e-9),
       &quot;100nF&quot;: dict(C=100e-9, esr=15e-3, esl=0.50e-9)}


def z_bank(f, key, n):
    g = CAP[key]
    w = 2 * math.pi * f
    return (g[&quot;esr&quot;] + 1j * (w * g[&quot;esl&quot;] - 1 / (w * g[&quot;C&quot;]))) / n


def z_total(f, config, plane=True):
    y = 0j
    for key, n in config.items():
        y += 1 / z_bank(f, key, n)
    z = 1 / y
    if plane:
        z += 1j * 2 * math.pi * f * L_plane
    return abs(z)


def scan(config, fmin=3e5, fmax=2e7, points=4000, plane=True):
    best = (0.0, 0.0)
    for i in range(points):
        f = fmin * (fmax / fmin) ** (i / (points - 1))
        z = z_total(f, config, plane)
        if z &gt; best[1]:
            best = (f, z)
    return best


configs = {
    &quot;A  4x22uF&quot;: {&quot;22uF&quot;: 4},
    &quot;B  4x22uF+8x100nF&quot;: {&quot;22uF&quot;: 4, &quot;100nF&quot;: 8},
    &quot;C  8x22uF+8x100nF&quot;: {&quot;22uF&quot;: 8, &quot;100nF&quot;: 8},
    &quot;D  4x22uF+16x100nF&quot;: {&quot;22uF&quot;: 4, &quot;100nF&quot;: 16},
    &quot;E  12x22uF+8x100nF&quot;: {&quot;22uF&quot;: 12, &quot;100nF&quot;: 8},
    &quot;F  16x22uF+8x100nF&quot;: {&quot;22uF&quot;: 16, &quot;100nF&quot;: 8},
    &quot;G  16x22uF only&quot;: {&quot;22uF&quot;: 16},
}
freqs = [3e5, 1e6, 3e6, 1e7, 2e7]
head = &quot;配置&quot;.ljust(22) + &quot;&quot;.join(f&quot;{f/1e6:&gt;8.1f}M&quot; for f in freqs) + &quot;   峰值 mOhm @ MHz   判定&quot;
print(&quot;\\n&quot; + head)
for label, cfg in configs.items():
    vals = &quot;&quot;.join(f&quot;{z_total(f, cfg)*1000:&gt;9.2f}&quot; for f in freqs)
    f_pk, z_pk = scan(cfg)
    ok = &quot;达标&quot; if z_pk &lt;= Z_target * 1.0001 else &quot;超标&quot;
    print(f&quot;{label:&lt;22}{vals}   {z_pk*1000:6.2f} @ {f_pk/1e6:5.2f}   {ok}&quot;)

# 反谐振解析：B 组里 22uF 组呈感性、100nF 组呈容性时导纳虚部抵消
Lb = CAP[&quot;22uF&quot;][&quot;esl&quot;] / 4
Cs = CAP[&quot;100nF&quot;][&quot;C&quot;] * 8
f_anti = 1 / (2 * math.pi * math.sqrt(Lb * Cs))
print(&quot;\\nB 组反谐振解析估算：&quot;)
print(f&quot;  L(22uF 组) = {Lb*1e12:.1f} pH, C(100nF 组) = {Cs*1e6:.2f} uF -&gt; f_anti = {f_anti/1e6:.2f} MHz&quot;)
print(f&quot;  100nF 组自谐振 f_SRF = {1/(2*math.pi*math.sqrt(CAP[&#39;100nF&#39;][&#39;esl&#39;]*CAP[&#39;100nF&#39;][&#39;C&#39;]))/1e6:.2f} MHz&quot;)
print(&quot;  只有 f_anti 低于 f_SRF 时，100nF 组才呈容性并可能与 22uF 组形成并联谐振&quot;)

# 同一频点：B 组 vs A 组（只差 8 颗 100nF）
print(&quot;\\n同一频点对照：加 8 颗 100nF 是改善还是恶化？&quot;)
for f in (3e6, 1e7, f_anti, 1.5e7, 2e7):
    za = z_total(f, configs[&quot;A  4x22uF&quot;]) * 1000
    zb = z_total(f, configs[&quot;B  4x22uF+8x100nF&quot;]) * 1000
    print(f&quot;  {f/1e6:5.2f} MHz: A {za:6.2f} -&gt; B {zb:6.2f} mOhm  &quot;
          f&quot;({&#39;变差 +&#39; if zb &gt; za else &#39;改善 -&#39;}{abs(zb-za):.2f})&quot;)

# 老化与偏压：22uF 容值 -20%、ESR x2，100nF 不变
old = dict(CAP[&quot;22uF&quot;])
CAP[&quot;22uF&quot;] = dict(C=22e-6 * 0.8, esr=5e-3 * 2, esl=0.70e-9)
print(&quot;\\n老化后（22uF 容值 -20%、ESR x2）：&quot;)
for label in (&quot;B  4x22uF+8x100nF&quot;, &quot;G  16x22uF only&quot;):
    f_pk, z_pk = scan(configs[label])
    print(f&quot;  {label:&lt;22} 峰值 {z_pk*1000:6.2f} mOhm @ {f_pk/1e6:5.2f} MHz&quot;)
CAP[&quot;22uF&quot;] = old

# 布局饱和：100 MHz 下 ESL 不按 1/N 下降（有效值地板 0.20 nH），仅用 22uF
print(&quot;\\n布局耦合导致 ESL 不按 1/N 下降（仅 22uF，100 MHz |Z|，ESL 有效值地板 0.20 nH）&quot;)
for n in (4, 8, 16, 32):
    esr = 5e-3 / n
    ideal = abs(esr + 1j * (2 * math.pi * 1e8 * (0.70e-9 / n) + 2 * math.pi * 1e8 * L_plane)) * 1000
    l_eff = max(0.70e-9 / n, 0.20e-9)
    floor = abs(esr + 1j * (2 * math.pi * 1e8 * l_eff + 2 * math.pi * 1e8 * L_plane)) * 1000
    print(f&quot;  {n:&gt;2} 颗: 理想并联 {ideal:6.2f} mOhm -&gt; 含地板 {floor:6.2f} mOhm&quot;)</code></pre><p>运行脚本，实际输出如下（Python 3.12）：</p><pre><code>目标阻抗 Z_target = 1.0 V * 5% / 5.0 A = 10.0 mOhm
板级负责频段 0.3~20 MHz：更低由 VRM 环路，更高由封装/片上去耦接管（工程假设）

配置                         0.3M     1.0M     3.0M    10.0M    20.0M   峰值 mOhm @ MHz   判定
A  4x22uF                  5.78     1.35     3.49    12.76    25.70    25.70 @ 20.00   超标
B  4x22uF+8x100nF          5.73     1.35     3.61    30.67     2.83    52.00 @ 11.50   超标
C  8x22uF+8x100nF          2.85     0.64     2.04     9.91     3.27    27.12 @ 14.29   超标
D  4x22uF+16x100nF         5.68     1.34     3.74    23.00     2.91    42.03 @  8.78   超标
E  12x22uF+8x100nF         1.88     0.42     1.53     6.50     3.82    17.73 @ 15.77   超标
F  16x22uF+8x100nF         1.40     0.31     1.29     5.12     4.44    13.23 @ 16.68   超标
G  16x22uF only            1.40     0.31     1.28     4.60     9.25     9.25 @ 20.00   达标

B 组反谐振解析估算：
  L(22uF 组) = 175.0 pH, C(100nF 组) = 0.80 uF -&gt; f_anti = 13.45 MHz
  100nF 组自谐振 f_SRF = 22.51 MHz
  只有 f_anti 低于 f_SRF 时，100nF 组才呈容性并可能与 22uF 组形成并联谐振

同一频点对照：加 8 颗 100nF 是改善还是恶化？
   3.00 MHz: A   3.49 -&gt; B   3.61 mOhm  (变差 +0.12)
  10.00 MHz: A  12.76 -&gt; B  30.67 mOhm  (变差 +17.91)
  13.45 MHz: A  17.24 -&gt; B  21.72 mOhm  (变差 +4.48)
  15.00 MHz: A  19.24 -&gt; B  10.73 mOhm  (改善 -8.51)
  20.00 MHz: A  25.70 -&gt; B   2.83 mOhm  (改善 -22.87)

老化后（22uF 容值 -20%、ESR x2）：
  B  4x22uF+8x100nF      峰值  37.57 mOhm @ 11.42 MHz
  G  16x22uF only        峰值   9.26 mOhm @ 20.00 MHz

布局耦合导致 ESL 不按 1/N 下降（仅 22uF，100 MHz |Z|，ESL 有效值地板 0.20 nH）
   4 颗: 理想并联 128.81 mOhm -&gt; 含地板 144.52 mOhm
   8 颗: 理想并联  73.83 mOhm -&gt; 含地板 144.51 mOhm
  16 颗: 理想并联  46.34 mOhm -&gt; 含地板 144.51 mOhm
  32 颗: 理想并联  32.59 mOhm -&gt; 含地板 144.51 mOhm</code></pre><p>这组输出该怎样读？第一，A 组在 0.3 MHz 到 1 MHz 的低频段已经达标，失败发生在 10 MHz 以上；这是大容值 MLCC 的 ESL 主导区，靠继续加 22 µF 也能改善（E、F 组），但 F 组 16 颗 22 µF 加 8 颗 100 nF 仍在 16.68 MHz 有 13.23 mΩ 的反谐振峰；反而 G 组只用 16 颗 22 µF，虽然 20 MHz 处 9.25 mΩ 已经贴近 10 mΩ 上限，却在整段内没有超标峰。这说明**“少一种容值”有时比“多并几种”更容易达标**，当然代价是高频段余量很薄、对 ESL 更敏感。第二，B 组在 10 MHz 处比 A 组差 17.91 mΩ，是“加小电容反而更差”的直接证据；但在 15 MHz 与 20 MHz，B 组明显优于 A 组。反谐振峰不是“小电容没用”，而是把阻抗峰从高频推到了中频，必须结合负载电流频谱判断它是否落在敏感区。第三，解析估算 13.45 MHz 与扫描峰 11.50 MHz 有约 15% 的偏差，原因是解析式只考虑两组的主电抗，忽略了 100 nF 组自身的电感、ESR 与平面电感，以及两组导纳实部对峰位的牵引；这也提醒仿真不能只靠手算公式，必须做全频段扫描。</p><h2 id="失效反例-多并-8-颗-100-nf-10-mhz-阻抗翻倍" tabindex="-1">失效反例：多并 8 颗 100 nF，10 MHz 阻抗翻倍 <a class="header-anchor" href="#失效反例-多并-8-颗-100-nf-10-mhz-阻抗翻倍" aria-label="Permalink to &quot;失效反例：多并 8 颗 100 nF，10 MHz 阻抗翻倍&quot;">​</a></h2><p><strong>现象</strong>：某 1.0 V 核心轨在样机负载阶跃测试中出现 10 MHz 附近的电压振铃，示波器上峰峰值比仿真预期高；硬件团队以为是“电容不够”，又在电源引脚附近并了 8 颗 100 nF，结果振铃更大。重新用 VNA 测量板级 PDN，发现 11.5 MHz 附近阻抗峰从约 20 mΩ 升到约 50 mΩ，与本文脚本的 B 组结果同量级；而把 8 颗 100 nF 移到别处、只用 16 颗 22 µF 后，10 MHz 附近的振铃明显下降，但 20 MHz 处余量变薄。</p><p><strong>根因</strong>：第一，容值组合形成了反谐振：4 颗 22 µF 的等效电感 175 pH 较大，8 颗 100 nF 的等效电感 62.5 pH 较小，两者在 11~13 MHz 形成并联谐振；100 nF 组的 ESR 只有 1.875 mΩ（8 颗并联），回路阻尼低，峰值被抬高。第二，把“电容越多越好”当成单调规律，没有按频段看阻抗；小电容在 20 MHz 确实把阻抗压到 2.83 mΩ，但在 10 MHz 把阻抗推高到 30.67 mΩ。第三，布局上把 100 nF 放在 22 µF 的外侧，走线与过孔让实际 ESL 高于模型；这既降低了小电容的高频效果，也可能让反谐振峰移到更低频、更靠近负载频谱。第四，没有在目标频段内做“峰检测”，只看了几个离散频点或只看低频容量，漏掉了峰。</p><p><strong>验证</strong>：第一，用 VNA 的 2-port 分流（shunt-through）法测板级 PDN，校准到探针/同轴端面，测点尽量靠近芯片电源引脚，分别记录 0.3 MHz 到 20 MHz 的 |Z|；第二，用负载阶跃在时域看振铃频率与衰减，反推 PDN 的峰位置与阻尼；第三，把实测曲线与仿真曲线叠在一起，逐段校准 ESR/ESL/平面电感，直到 20 MHz 以内误差可控；第四，做温度与老化条件下的复核，因为 ESR 与容值随温度/直流偏压/老化变化，峰值频率与高度都会漂移。</p><p><strong>对策</strong>：第一，先按频段定位失败点：是低频容量不足、ESR 太高，还是中高频反谐振；不要一上来就加小电容。第二，减少容值种类、控制容值跨度：如果 22 µF 已经能在 20 MHz 内达标，就不必为了“看起来更全”再并一组 100 nF；若确实需要小电容压高频，就要同步增加大容值组或降低其等效电感，使反谐振峰落到目标频段之外，或用低 ESR 组提供阻尼。第三，降低安装电感：缩短电容到芯片的路径、多打过孔、把电容放在芯片背面或电源层附近、使用低 ESL 封装；如果用 16 颗 22 µF 仍不够，就要考虑封装内去耦或片上电容，而不是无限堆板级电容。第四，仿真与实测闭环：把模型里的 ESL、ESR、平面电感当作“待校准参数”，用 VNA 实测反标；每次电容组合变更都重跑全频段扫描并检查峰值，而不是只检查单一频点。</p><h2 id="实测与仿真怎么对上-vna、阶跃与老化边界" tabindex="-1">实测与仿真怎么对上：VNA、阶跃与老化边界 <a class="header-anchor" href="#实测与仿真怎么对上-vna、阶跃与老化边界" aria-label="Permalink to &quot;实测与仿真怎么对上：VNA、阶跃与老化边界&quot;">​</a></h2><p>PDN 仿真要落地，必须回答“实测怎么测、测到哪、和仿真怎么比”。低频段可以用负载阶跃与纹波测量，看时域电压跌落与恢复；中高频段通常用 VNA 测 PDN 阻抗。低阻抗测量对校准与夹具很敏感：常用的 2-port 分流法把被测 PDN 作为串联支路接在两个端口之间，测 S21 后换算阻抗；1-port 分流法把端口短路到地测反射；无论哪种，都要做开路/短路/负载校准或端口延伸，并把测试电缆、探针与过孔的寄生扣掉。测点应靠近芯片电源引脚或封装焊盘，否则测到的是“板级某处”而不是芯片看到的 PDN。</p><div class="table-wrap"><table class="data"><caption>表 2 · PDN 验证项、方法与判定边界（条件：适用于板级/封装级 PDN 的样机与批量抽检；具体仪器精度、校准与测试频段以项目 PDN 规格和实验室能力为准）</caption><thead><tr><th>验证项</th><th>方法</th><th>关键设置</th><th>通过判据（示例）</th><th>边界/风险</th></tr></thead><tbody><tr><td>频域阻抗</td><td>VNA 2-port shunt-through 或 1-port shunt</td><td>校准到探针端面；测点靠近芯片电源引脚；扫 0.3~20 MHz（或项目频段）</td><td>全频段 |Z| ≤ Z_target，且峰不落在负载敏感频段</td><td>夹具/过孔寄生未去嵌会高估或低估；测点不对会漏峰</td></tr><tr><td>时域阶跃</td><td>电子负载/板载负载阶跃，示波器测芯片引脚电压</td><td>设定阶跃幅度与上升时间（如 5 A、规定斜率）；带宽足够；抑制探头地线环路</td><td>跌落不超过允许值，振铃可接受，恢复时间满足规格</td><td>只测单点阶跃不能覆盖全频段；探头接地影响高频测量</td></tr><tr><td>老化/偏压</td><td>高温偏压、直流偏压降额、1000 h 老化后复测</td><td>记录容值、ESR、ESL 变化；在目标温度下测</td><td>老化后仍满足 Z_target（含余量），无新增峰</td><td>只测新样品会低估老化后峰值；直流偏压降低实际容值</td></tr><tr><td>批量一致性</td><td>不同批次/不同供应商 MLCC 抽测；板材与叠层抽检</td><td>同测点、同夹具；统计 ESR/容值分布</td><td>批次间峰位与峰值在容差内；无异常批次</td><td>不同厂商同容值 MLCC 的 ESR/ESL 差异可能很大</td></tr><tr><td>温度/直流偏压扫描</td><td>温箱 + 偏压源 + VNA/阶跃</td><td>覆盖工作温度与最大直流偏压</td><td>高温/高压偏置下仍满足判据</td><td>只按 25 ℃ 标称值设计，忽略容量降额与 ESR 变化</td></tr></tbody></table></div><p>仿真与实测的对比，不要追求“曲线完全重合”，而要抓住三个量：<strong>峰的位置、峰的高度、以及低频段斜率</strong>。峰位对 ESL 与容值敏感，峰高对 ESR 与阻尼敏感，低频斜率主要对容值敏感。把这三个量对齐，模型才有预测能力；如果只对齐某一频点，换个电容组合就可能出错。另一个常被忽略的边界是直流偏压与温度：高容值 MLCC 在额定直流偏压下有效容值可能明显下降，ESR 也随温度变化；老化后容值下降、ESR 上升，本文脚本里把 22 µF 容值 −20%、ESR ×2 后，B 组峰值从 52.00 mΩ 降到 37.57 mΩ（峰位 11.42 MHz），峰高反而下降是因为 ESR 增大提供了阻尼；但低频段阻抗会上升，原先达标的 A 组、G 组在老化后低频余量会变薄。所以不能只看“峰值下降”就认为老化更安全，要看全频段是否仍满足目标。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>确认目标阻抗的口径：允许纹波是否已扣除 DC 精度、负载调整率、纹波与噪声预算；阶跃幅度、上升时间与重复频率是否写清。</li><li>确认负责频段：VRM 环路带宽、板级负责频段、封装/片上接管频段是否分段定义，并与芯片/封装团队对齐。</li><li>确认电容模型：每颗电容的 C、ESR、ESL 来源（厂商曲线/SPICE/实测）；安装电感、过孔与平面扩散电感是否计入。</li><li>确认容值组合：是否扫描了全频段并检测反谐振峰；峰位是否落在负载电流频谱的敏感区；是否比较了“少一种容值”的方案。</li><li>确认布局：电容到芯片引脚的路径长度、过孔数量与位置、电源/地平面叠层、回流路径；是否存在“外侧小电容”导致 ESL 偏大。</li><li>确认老化与偏压：容值直流降额、温度系数、ESR 老化、1000 h 后复测；是否留出批量容差与供应商差异余量。</li><li>确认实测方法：VNA 校准/去嵌、测点位置、探头接地；阶跃负载的上升时间与测量带宽；仿真与实测是否按峰位/峰高/低频斜率对齐。</li><li>确认批量一致性：不同批次 MLCC、板材与叠层的抽测；异常批次是否触发供应商质量与变更管理流程。</li><li>确认与系统验证衔接：PDN 实测是否进入样机验证报告；电源噪声/纹波是否在整机负载与温度条件下复核；变更后是否重跑验证。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜MLCC 与聚合物电容原厂数据手册、阻抗曲线与 SPICE 模型（具体型号与版本以厂商官网为准）</strong>：C、ESR、ESL 的标称值、直流偏压降额、温度特性与老化数据；本文的 22 µF/5 mΩ/0.7 nH 与 100 nF/15 mΩ/0.5 nH 是教学假设，不代表任何具体器件。</li><li><strong>B｜电源完整性/PDN 设计应用笔记与 VRM 厂商设计指南（具体文档、版本以厂商官网为准）</strong>：目标阻抗、去耦频段划分、VRM 环路带宽与板级去耦的工程做法；本文的分段与 0.3~20 MHz 负责频段是教学设定，实际以项目 PDN 规格为准。</li><li><strong>B｜VNA 低阻抗测量（2-port shunt-through、1-port shunt）应用笔记（以仪器厂商官网发布为准）</strong>：低阻抗 PDN 测量的校准、去嵌、夹具与测点选择；本文只给方法框架，不引用具体仪器型号或精度指标。</li><li><strong>C｜信号与电源完整性公开教材及技术综述（版本以出版社/官方发布为准）</strong>：电容 RLC 模型、并联谐振/反谐振、平面扩散电感与去耦网络分析；本文公式为通用电路推导。</li><li><strong>D｜本文算例与工程经验</strong>：《1.0 V 轨、5 A 阶跃、10 mΩ 目标、7 组 MLCC 组合》均为构造算例，用来演示方法；老化参数、布局饱和的 0.20 nH 地板、峰位偏差与“多并 8 颗 100 nF”的现场现象属于教学设定/经验描述，不代表任何具体产品实测结果。实际工程结论以项目 VNA/阶跃实测、器件曲线与实验室校准为准。</li></ul><p>以上来源检索与核对截至 2026-12；器件参数、厂商工具与测量方法会更新，实际设计、仿真与验收请以原厂最新数据手册、项目 PDN 规格及实验室校准/测试记录为准。</p>`,36)])])}const q=n(u,[["render",r]]);export{m as __pageData,q as default};
