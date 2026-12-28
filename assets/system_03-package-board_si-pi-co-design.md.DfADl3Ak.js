import{_ as n,o as e,c as r,a6 as o}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"SI/PI 协同：同步开关噪声、回流耦合与封装—板联合预算","description":"从 16 路输出同时翻转的现场争议出发，把地弹、电源跌落、参考平面回流耦合与 SI 噪声放进同一张预算；用可运行脚本复算 4/8/16/32 路 SSO 的联合噪声、增加地球与电源球的收益边界，以及跨分割回流把最坏噪声推到 428.5 mV 的反例。","frontmatter":{"title":"SI/PI 协同：同步开关噪声、回流耦合与封装—板联合预算","description":"从 16 路输出同时翻转的现场争议出发，把地弹、电源跌落、参考平面回流耦合与 SI 噪声放进同一张预算；用可运行脚本复算 4/8/16/32 路 SSO 的联合噪声、增加地球与电源球的收益边界，以及跨分割回流把最坏噪声推到 428.5 mV 的反例。","outline":[2,3]},"headers":[],"relativePath":"system/03-package-board/si-pi-co-design.md","filePath":"system/03-package-board/si-pi-co-design.md","lastUpdated":1798321525000}'),a={name:"system/03-package-board/si-pi-co-design.md"};function s(d,t,i,p,l,S){return e(),r("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">系统 · 03 封装、板级与互连 · SI/PI 协同</div><h1>SI/PI 协同：同步开关噪声、回流耦合与封装—板联合预算</h1><p class="doc-lead"> 一颗 1.8 V 并行接口有 16 路输出同时翻转，接收端眼高 160 mV、掩模 60 mV，留给所有噪声的预算只有 100 mV。SI 团队按安静电源测得 ISI、串扰与抖动合计 44 mV，判定“眼图还开”；PI 团队按静态负载测得电源噪声约 30 mV，判定“纹波合格”。两份报告拼起来，最坏叠加却达到 126.9 mV；只增加地球的方案仍有 107.7 mV；一旦回流跨过平面分割，同样 16 路 SSO 会把噪声推到 428.5 mV。本页把这种“各自合格、合起来失效”拆成同步开关噪声、地弹、电源跌落与回流耦合，用脚本复算联合预算，再落到封装—板协同、验证与验收。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-PKG-SIPI</span><span class="chip">维度：03 封装、板级与互连 / SI 与 PI 协同、SSN</span><span class="chip">对象：并行与串行接口、封装与单板协同设计、样机验证</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>SSN 是共享回路问题</strong>：多路输出同时切换时，电流共用封装球、电源平面与地平面；地弹、电源塌陷和受害线回流耦合来自同一批寄生电感，必须放进同一张等效电路。</li><li><strong>SI 与 PI 要“同条件、同相位”合并</strong>：安静电源下的眼图加上静态负载下的纹波，不能代表最坏情况；确定性 SSO 相关性强，用平方和开方（RSS）合并会低估风险。</li><li><strong>回流完整性优先于堆球</strong>：球数只降低封装段电感；跨分割把 0.05 nH 的平面电感抬到 0.50 nH 时，任何“多打几颗球”都补不回来。</li></ul></div><h2 id="工程现场-16-路输出同时翻转-si-与-pi-各自-合格" tabindex="-1">工程现场：16 路输出同时翻转，SI 与 PI 各自“合格” <a class="header-anchor" href="#工程现场-16-路输出同时翻转-si-与-pi-各自-合格" aria-label="Permalink to &quot;工程现场：16 路输出同时翻转，SI 与 PI 各自“合格”&quot;">​</a></h2><p>一块工业控制板的并行接口以 1.8 V I/O 供电，16 路数据输出经连接器到背板。接收端实测眼高 160 mV、接收掩模 60 mV，留给信道与供电噪声的总预算为 100 mV。SI 工程师在干净电源下用单比特图样测出：码间干扰约 16 mV、相邻线串扰约 18 mV、抖动折算约 10 mV，合计 44 mV，判“余量 56 mV”；PI 工程师用电子负载做低频阶跃、用网络分析仪测电源阻抗，认为纹波与瞬态跌落约 30 mV，也判“合格”。</p><p>整机在高温、全总线并发写时开始偶发误码。复测发现，所谓“电源噪声 30 mV”是静态或低频结果，没有覆盖 16 路同一时刻翻转的高频电流；“眼图余量”则是电源安静、受害线单独受激的结果。封装只有 4 颗地球、8 颗电源球，板级地平面在连接器附近还被电源分割槽切开。把 SSO 电流、球电感、平面电感与回流互耦放进同一模型后，最坏叠加为 126.9 mV，超过预算；跨分割时为 428.5 mV。问题不在哪张报告造假，而在两张报告回答的不是同一个问题。要解决它，必须把 SI 与 PI 的边界重新画到“共享回流”这一层。</p><h2 id="边界与概念-si、pi、ssn-在同一张图上" tabindex="-1">边界与概念：SI、PI、SSN 在同一张图上 <a class="header-anchor" href="#边界与概念-si、pi、ssn-在同一张图上" aria-label="Permalink to &quot;边界与概念：SI、PI、SSN 在同一张图上&quot;">​</a></h2><p><strong>信号完整性（SI）</strong> 关心信号从发送端到接收端的幅度与时间质量：插损、回损、串扰、抖动与眼图。<strong>电源完整性（PI）</strong> 关心从稳压模块经 PCB 平面、封装基板到芯片电源焊盘的供电质量：目标阻抗、瞬态跌落与纹波。传统分工里，SI 把电源与地当理想参考，PI 把负载电流当低频激励；但 I/O 翻转电流同时是信号电流与电源电流，它经过的封装球、平面和过孔也是 SI 回流的必经之路，两者在几百 MHz 到数 GHz 重叠。</p><p><strong>同步开关噪声（SSN）</strong> 是多个输出同时切换时，瞬态电流在封装与板级寄生电感上产生的电压波动，包括地弹（ground bounce）、电源塌陷（supply droop）与回流耦合。高频回流沿信号线正下方阻抗最小的路径返回；参考平面一旦不连续，回流被迫绕行，环路面积与电感急剧增大。本页只讨论“封装 + 板级互连”，低频 VRM 与去耦组合见 <a href="/system/03-package-board/power-delivery.html">PDN 与电源完整性</a> 与 <a href="/system/03-package-board/decoupling-pdn-simulation.html">去耦与 PDN 仿真实战</a>，串行信道预算见 <a href="/system/03-package-board/signal-integrity.html">高速信号完整性</a>。</p><div class="table-wrap"><table class="data"><caption>表 1 · SI、PI 与 SSN/回流协同的分工与重叠（条件：以封装—板级互连为对象；频段为经验量级，以接口速率、封装与叠层为准）</caption><thead><tr><th>维度</th><th>SI</th><th>PI</th><th>SSN / 回流协同</th></tr></thead><tbody><tr><td>主要对象</td><td>受害线眼图、时序与串扰</td><td>电源轨阻抗、纹波与瞬态跌落</td><td>多路并发时的地弹、电源塌陷与参考平面噪声</td></tr><tr><td>典型频段</td><td>数百 MHz 到数 GHz</td><td>kHz 到数百 MHz</td><td>数百 MHz 到数 GHz（球、平面与过孔电感主导）</td></tr><tr><td>常用手段</td><td>S 参数、IBIS-AMI、眼图与 BER</td><td>VNA 阻抗扫描、负载阶跃、PDN 仿真</td><td>封装 + 板联合仿真、SSO 图样扫描、片上电压监测</td></tr><tr><td>常见盲区</td><td>电源安静、单线激励</td><td>静态或低频负载</td><td>用 RSS 合并相关噪声；只数球、不看回流平面</td></tr></tbody></table></div><h2 id="机理-把-di-dt-变成地弹、跌落与回流噪声" tabindex="-1">机理：把 dI/dt 变成地弹、跌落与回流噪声 <a class="header-anchor" href="#机理-把-di-dt-变成地弹、跌落与回流噪声" aria-label="Permalink to &quot;机理：把 dI/dt 变成地弹、跌落与回流噪声&quot;">​</a></h2><p>设每路输出在边沿 t_r 内切换 ΔI_pin，总电流斜率 N·ΔI_pin/t_r。地路径由 n_gnd 颗球并联（每颗 L_g_ball）再串地平面扩散电感 L_g_plane，则地弹 V_gnd = (L_g_ball / n_gnd + L_g_plane) · N · S；电源同理；受害线还看到共享回流互感 M_ret 带来的附加噪声 V_ret = (L_g_plane + M_ret) · N · S。三者相加才是供电与参考侧对噪声预算的占用。</p><p>这套式子说明三件事。第一，<strong>地弹与电源跌落都与并发路数 N 成正比、与边沿时间成反比</strong>：8 路加倍到 16 路是加倍，边沿从 250 ps 放慢到 400 ps 则降为 0.625 倍，后者常比多打几颗球更有效。第二，<strong>并联球数只对第一项有效，平面项是地板</strong>：L_g_plane = 0.05 nH 时，即使地球无限多，16 路、250 ps 下地弹也不低于 12.8 mV。第三，<strong>回流耦合由平面连续性决定</strong>：平面电感 0.05→0.50 nH 时，地弹、电源跌落与回流耦合同时放大。</p><p>250 ps 边沿的拐点频率约 0.35 / t_r ≈ 1.4 GHz，此时 VRM 环路“看不见”这个瞬态，板级大电容也因安装电感呈感性；真正供给的是封装内去耦、片上电容以及封装球与平面的低阻抗回路。因此“把 VRM 输出电容从 470 µF 加到 1,000 µF”对 SSO 往往无效：它改善低频段，而 SSO 的痛点在高频回流。</p><pre><code>SSO 一阶模型（全部为教学假设，需用仿真/实测替代）：
  S = dI_pin / t_r                       单路电流斜率（A/s）
  V_gnd = (L_g_ball / n_gnd + L_g_plane) * N * S
  V_pwr = (L_p_ball / n_pwr + L_p_plane) * N * S
  V_ret = (L_g_plane + M_ret) * N * S   受害线看到的回流/参考噪声
  PI_total = V_gnd + V_pwr + V_ret
  联合最坏噪声 = SI_base + PI_total      SI_base = ISI + crosstalk + jitter
  预算：SI_base + PI_total 必须小于 眼高 - 接收掩模
  注意：RSS = sqrt(SI_base^2 + PI_total^2) 只在噪声不相关时才有统计意义</code></pre><h2 id="可运行-demo-4–32-路-sso-的联合预算与缓解方案" tabindex="-1">可运行 Demo：4–32 路 SSO 的联合预算与缓解方案 <a class="header-anchor" href="#可运行-demo-4–32-路-sso-的联合预算与缓解方案" aria-label="Permalink to &quot;可运行 Demo：4–32 路 SSO 的联合预算与缓解方案&quot;">​</a></h2><p>脚本只用 Python 标准库。场景取每路切换电流 4 mA、边沿 250 ps、4 颗地球（0.40 nH/颗）、8 颗电源球（0.35 nH/颗）、地/电源平面各 0.05 nH、回流互耦 30 pH；SI 侧固定为 ISI 16 mV、串扰 18 mV、抖动 10 mV；眼高 160 mV、掩模 60 mV，预算 100 mV。这些数都是教学假设，不是某颗器件的实测值。保存为 <code>si_pi_demo.py</code> 后执行 <code>python si_pi_demo.py</code>。</p><pre><code># si_pi_demo.py -- SSO, return-path coupling and a combined SI/PI noise budget
# Teaching model: linear worst-case budget, not a substitute for package/board co-simulation.

I_PIN = 4.0e-3          # A per switching output (assumption)
EDGE = 250e-12           # s, 10-90% edge (assumption)
L_G_BALL = 0.40e-9       # H per package ground ball
L_P_BALL = 0.35e-9       # H per package power ball
L_G_PLANE = 0.05e-9      # H, ground plane spreading (healthy reference)
L_P_PLANE = 0.05e-9      # H, power plane spreading
M_RET = 30e-12           # H, shared-return mutual coupling into victim
SI_BASE = 16.0 + 18.0 + 10.0   # ISI + crosstalk + jitter, mV
EYE_HEIGHT = 160.0       # mV at receiver
MASK = 60.0              # mV receiver mask
BUDGET = EYE_HEIGHT - MASK


def sso(n, n_gnd=4, n_pwr=8, edge=EDGE, lgp=L_G_PLANE, lpp=L_P_PLANE):
    &quot;&quot;&quot;Return ground bounce, supply droop, victim return noise and total, in mV.&quot;&quot;&quot;
    slope = n * (I_PIN / edge)                  # A/s, total switched current slope
    l_g = L_G_BALL / n_gnd + lgp
    l_p = L_P_BALL / n_pwr + lpp
    v_g = l_g * slope * 1000.0
    v_p = l_p * slope * 1000.0
    v_r = (lgp + M_RET) * slope * 1000.0
    return v_g, v_p, v_r, v_g + v_p + v_r


def rss(pi):
    return (SI_BASE ** 2 + pi ** 2) ** 0.5


print(f&quot;Victim noise budget = eye height {EYE_HEIGHT:.0f} mV - mask {MASK:.0f} mV = {BUDGET:.0f} mV&quot;)
print(f&quot;SI-only terms (ISI 16 + crosstalk 18 + jitter 10) = {SI_BASE:.0f} mV; PI terms are added separately&quot;)
print(&quot;Baseline: 4 ground balls, 8 power balls, edge 250 ps; healthy planes 0.05 nH&quot;)
print(&quot;\\nN_SSO  ground  power  return   PI_total  worst_sum  RSS   worst-case  RSS-check&quot;)
for n in (4, 8, 16, 32):
    vg, vp, vr, pi = sso(n)
    w = SI_BASE + pi
    r = rss(pi)
    print(f&quot;{n:5d} {vg:7.1f} {vp:6.1f} {vr:7.1f} {pi:9.1f} {w:10.1f} {r:6.1f}   &quot;
          f&quot;{&#39;FAIL&#39; if w &gt; BUDGET else &#39;PASS&#39;:9s}  {&#39;FAIL&#39; if r &gt; BUDGET else &#39;PASS&#39;}&quot;)

print(&quot;\\nMitigation at N=16 (all figures are total PI noise in mV):&quot;)
cases = [
    (&quot;baseline&quot;, dict(n=16)),
    (&quot;16 ground balls&quot;, dict(n=16, n_gnd=16)),
    (&quot;16 ground + 16 power&quot;, dict(n=16, n_gnd=16, n_pwr=16)),
    (&quot;split into 2 groups of 8&quot;, dict(n=8, n_gnd=16, n_pwr=16)),
    (&quot;slow edge to 400 ps&quot;, dict(n=16, n_gnd=16, n_pwr=16, edge=400e-12)),
]
for name, kw in cases:
    vg, vp, vr, pi = sso(**kw)
    w = SI_BASE + pi
    print(f&quot;  {name:26s} gnd {vg:6.1f}  pwr {vp:6.1f}  ret {vr:6.1f}  PI {pi:7.1f}  worst {w:7.1f}  {&#39;FAIL&#39; if w &gt; BUDGET else &#39;PASS&#39;}&quot;)

print(&quot;\\nCounterexample: return path crosses a plane slot (plane inductance 0.05 -&gt; 0.50 nH)&quot;)
vg, vp, vr, pi = sso(16, lgp=0.50e-9, lpp=0.50e-9)
print(f&quot;  ground {vg:.1f}  power {vp:.1f}  return {vr:.1f}  PI {pi:.1f}  worst {SI_BASE + pi:.1f} mV  FAIL&quot;)

print(&quot;\\nNote: RSS is shown only to expose its optimism under deterministic, correlated SSO;&quot;)
print(&quot;sign-off should use a worst-case sum or a co-simulation that preserves phase/correlation.&quot;)</code></pre><p>运行脚本，实际输出如下（Python 3.12）：</p><pre><code>Victim noise budget = eye height 160 mV - mask 60 mV = 100 mV
SI-only terms (ISI 16 + crosstalk 18 + jitter 10) = 44 mV; PI terms are added separately
Baseline: 4 ground balls, 8 power balls, edge 250 ps; healthy planes 0.05 nH

N_SSO  ground  power  return   PI_total  worst_sum  RSS   worst-case  RSS-check
    4     9.6    6.0     5.1      20.7       64.7   48.6   PASS       PASS
    8    19.2   12.0    10.2      41.4       85.4   60.4   PASS       PASS
   16    38.4   24.0    20.5      82.9      126.9   93.8   FAIL       PASS
   32    76.8   48.0    41.0     165.8      209.8  171.5   FAIL       FAIL

Mitigation at N=16 (all figures are total PI noise in mV):
  baseline                   gnd   38.4  pwr   24.0  ret   20.5  PI    82.9  worst   126.9  FAIL
  16 ground balls            gnd   19.2  pwr   24.0  ret   20.5  PI    63.7  worst   107.7  FAIL
  16 ground + 16 power       gnd   19.2  pwr   18.4  ret   20.5  PI    58.1  worst   102.1  FAIL
  split into 2 groups of 8   gnd    9.6  pwr    9.2  ret   10.2  PI    29.0  worst    73.0  PASS
  slow edge to 400 ps        gnd   12.0  pwr   11.5  ret   12.8  PI    36.3  worst    80.3  PASS

Counterexample: return path crosses a plane slot (plane inductance 0.05 -&gt; 0.50 nH)
  ground 153.6  power 139.2  return 135.7  PI 428.5  worst 472.5 mV  FAIL

Note: RSS is shown only to expose its optimism under deterministic, correlated SSO;
sign-off should use a worst-case sum or a co-simulation that preserves phase/correlation.</code></pre><p>输出要逐行读。N=8 时联合最坏噪声 85.4 mV，仍低于 100 mV；N=16 变成 126.9 mV，超出 26.9 mV。N=16 的 RSS 只有 93.8 mV，看似通过，但 SSO 是同一时钟沿触发、同向叠加的确定性噪声，SI 与 PI 项并非独立随机变量，RSS 的抵消假设不成立；N=32 时连 RSS 也到 171.5 mV。缓解方案中，地球 4→16、电源球 8→16 后最坏噪声仍有 102.1 mV；原因正是平面地板仍在。把 16 路分成两组、每组 8 路错相翻转，最坏噪声降到 73.0 mV；边沿放慢到 400 ps 则降到 80.3 mV。跨分割反例中，平面电感 0.50 nH 时总 PI 噪声为 428.5 mV，不加 SI 项也已远超预算。</p><p>Demo 的边界很明确：只用集总电感做一阶估算，没有建模封装内去耦、片上电容、传输线延迟、电流波形形状、球间互感矩阵与温度漂移；把 N 路视为完全同步、同向，是上界而不是统计典型值。真实签核应使用带 S 参数的封装 + 板联合仿真，并用芯片内部电压监测或专用测试结构复核。</p><h2 id="封装—板协同-球数、平面与边沿率怎么排优先级" tabindex="-1">封装—板协同：球数、平面与边沿率怎么排优先级 <a class="header-anchor" href="#封装—板协同-球数、平面与边沿率怎么排优先级" aria-label="Permalink to &quot;封装—板协同：球数、平面与边沿率怎么排优先级&quot;">​</a></h2><p>算例给出的排序原则是：<strong>先保回流路径，再降等效电流斜率，最后才堆球数</strong>。回流路径是乘法项：平面分割、参考层缺失、过孔反焊盘连片、连接器地针不足，都会同时抬高地弹、电源跌落与回流耦合。可执行动作：并口下方保留完整地参考；换层处就近放回流地过孔；避免在并口下方走分割槽；连接器地针与信号针均匀交错；必须跨分割时布置缝合电容，但它只提供交流通路，不能替代完整参考平面。</p><p>其次是降斜率。分组错相翻转、降低驱动强度、增大串联端接、限制并发路数，都直接压低 N·S。分组需协议或控制器支持，如 16 位分两组错开半个时钟沿，会改变时序与图样，必须和建立/保持预算一起评审。放慢边沿消耗时序余量；眼图裕量不够时，优先分组而不是放慢边沿。</p><p>第三是增加地球与电源球，但要接受平面地板与成本约束：信号球改地球会减少可用信号；增加球数会抬高封装尺寸与基板成本，也受 bump 排布限制。算例中 4→16 颗地球只把地弹从 38.4 mV 降到 19.2 mV，8→16 颗电源球把跌落从 24.0 mV 降到 18.4 mV，两者合计仍不够。表 2 把几种方案放在一起比较。</p><div class="table-wrap"><table class="data"><caption>表 2 · N=16、250 ps 边沿下各缓解方案的结果对比（条件：本文一阶模型，4 mA/路，球电感 0.40/0.35 nH，平面 0.05 nH；代价与边界见正文，实际收益以联合仿真与实测为准）</caption><thead><tr><th>方案</th><th>地弹 / 电源跌落 / 回流噪声（mV）</th><th>PI 合计（mV）</th><th>联合最坏（mV）</th><th>判定</th></tr></thead><tbody><tr><td>基线：4 地、8 电源球</td><td>38.4 / 24.0 / 20.5</td><td>82.9</td><td>126.9</td><td>不合格</td></tr><tr><td>16 颗地球</td><td>19.2 / 24.0 / 20.5</td><td>63.7</td><td>107.7</td><td>不合格</td></tr><tr><td>16 地 + 16 电源球</td><td>19.2 / 18.4 / 20.5</td><td>58.1</td><td>102.1</td><td>不合格</td></tr><tr><td>分两组，各 8 路错相</td><td>9.6 / 9.2 / 10.2</td><td>29.0</td><td>73.0</td><td>合格</td></tr><tr><td>边沿放慢到 400 ps</td><td>12.0 / 11.5 / 12.8</td><td>36.3</td><td>80.3</td><td>合格</td></tr><tr><td>跨分割，平面 0.50 nH</td><td>153.6 / 139.2 / 135.7</td><td>428.5</td><td>472.5</td><td>严重不合格</td></tr></tbody></table></div><p>封装与板的分工要早期写清：封装团队控制球数、球位、球电感、基板平面与封装内去耦；板级团队控制平面完整性、过孔与反焊盘、连接器地针、电容安装电感与分区。双方对同一份 SSO 场景负责：最坏并发图样、边沿与驱动设置、温度与电压 corners；只要有一边仍用“理想参考”假设，联合预算就永远是两张皮。</p><h2 id="失效反例-跨分割、静默测试与-rss-的乐观" tabindex="-1">失效反例：跨分割、静默测试与 RSS 的乐观 <a class="header-anchor" href="#失效反例-跨分割、静默测试与-rss-的乐观" aria-label="Permalink to &quot;失效反例：跨分割、静默测试与 RSS 的乐观&quot;">​</a></h2><p><strong>回流跨分割</strong>。某板并口连接器附近为隔离另一路电源，把地平面切出约 8 mm 的槽。单板功能测试因翻转少、电源安静而通过；整机并发写盘时误码率上升。近场扫描发现槽边地噪声明显；铜桥缝合并在连接器地针处补地过孔后恢复。按模型，平面电感 0.05→0.50 nH 让 16 路 SSO 的 PI 噪声从 82.9 mV 升到 428.5 mV，与“加球无效”的现场直觉一致。教训是：电源隔离不能牺牲高速参考；确需分区时，应在跨越处留回流桥并纳入联合仿真。</p><p><strong>静默测试</strong>。SI 用单线 PRBS、电源干净；PI 用直流或低频负载，测到约 30 mV 纹波；产线用慢速图样，全通过。现场满屏刷新、所有数据线同时翻转，加上高温下驱动内阻变化，误码出现。测试矩阵里没有一项覆盖“16 路并发 + 高温 + 最差电源”。修复要补 SSO 并发图样：按最大同时开关数逐步加压，记录内部电压监测与误码计数，直到复现或证明余量。</p><p><strong>RSS 看起来过了</strong>。有些团队按平方和开方合并 SI 与 PI，理由是“各项独立”；但地弹、电源跌落与回流噪声同源、同向，串扰也与图样相关。N=16 时 RSS 为 93.8 mV 看似达标，最坏叠加却为 126.9 mV。确定性、同源、同向的项应先按最坏相加；只有经统计刻画、确认独立且不相关的随机项才用 RSS，并把假设写入评审记录。若坚持统计方法，应换成保留相位与相关性的瞬态联合仿真。</p><h2 id="验证与验收-联合仿真、实测和压测如何对齐" tabindex="-1">验证与验收：联合仿真、实测和压测如何对齐 <a class="header-anchor" href="#验证与验收-联合仿真、实测和压测如何对齐" aria-label="Permalink to &quot;验证与验收：联合仿真、实测和压测如何对齐&quot;">​</a></h2><p>验证要对准同一个最坏场景，分四层。纸面预算明确眼高、掩模、SI 各项、切换电流与边沿、球数与电感、平面电感、并发路数，先算最坏叠加。封装 + 板联合仿真用 S 参数加 IBIS 或晶体管级 IO，叠加 PDN 阻抗与 SSO 图样做瞬态仿真，覆盖最坏并发、温度/电压 corner 与平面分割处。样机实测用差分探头或同轴分流器测电源轨与地噪声，用片内电压监测或眼图扫描看实际眼高；SI 与 PI 要在同一块板、同一图样、同一温度下测。系统压测覆盖满并发、满带宽、高低温循环与长稳误码；SSO 常是温度与图样相关的偶发误码，样本与时长不足很难暴露。</p><p>实测有几个细节会把结论带偏。测地弹时，普通探头地鳄鱼夹会引入几 nH 到十几 nH 附加电感，示波器上的“地弹”可能主要是探头自己的；应使用接地弹簧、差分探头或片内监测结构并去嵌。测 PDN 时，测点要靠近芯片电源球，而不是稳压器输出。温度会改变封装与 IO 驱动内阻、平面电阻与电容，常温通过不等于高温通过，验收必须覆盖高低温。</p><p>退出条件：最坏叠加小于预算且未用 RSS 掩盖相关性；联合仿真覆盖目标图样与 corners；实测与仿真偏差可解释；系统压测在目标 BER 下无异常。缺失项作为残余风险交接给验证与量产团队。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>冻结最坏并发图样：哪些输出同时翻转、最多几路、边沿与驱动强度、速率与重复频率，写入接口规格。</li><li>分配噪声预算：眼高、接收掩模、SI 各项、SSN 各项各占多少，剩余裕量与温度/批次余量是否足够。</li><li>核对封装球：地球与电源球数量、位置、球电感、并联方式与回流路径；与封装团队使用同一版球图与模型。</li><li>核对平面与回流：信号下方参考是否完整，是否有跨分割、反焊盘连片、连接器地针不足、换层地过孔缺失。</li><li>确认 SI/PI 同条件同图样合并：确定性相关项按最坏相加；若用 RSS，逐项列出独立性依据并接受评审挑战。</li><li>确认缓解顺序：先修回流平面，再分组或降斜率，最后才堆球；时序、协议、成本与封装约束均已评估。</li><li>做联合仿真与样机实测：模型版本可追溯，探头与夹具寄生可解释，测点靠近芯片，同板同图样同温度并做相关性校准。</li><li>做系统压测与回归：最大并发、满带宽、高低温循环与长稳误码统计；改板、换料、换封装后重跑预算与压测。</li><li>把残余风险写进接口与封装规格：哪些场景未覆盖、哪些参数未实测、哪些缓解依赖软件配置，交接给验证与量产。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜JEDEC 接口规范（JESD79-4 系列 DDR4、JESD209-4 系列 LPDDR4）</strong>：接收端眼图掩模、交直流电平与信号质量要求；具体参数与测试条件需按采用版本与器件手册核对，本文不引用具体条款号。</li><li><strong>A｜IBIS 规范与 IBIS-AMI（IBIS Open Forum，7.x 系列）</strong>：IO 缓冲器行为模型、封装/板级互连建模与 SerDes 信道仿真接口；模型版本、质量与 corner 选择需按项目流程管理。</li><li><strong>B｜Intel/Altera AN 958《Board Design Guidelines》中 Simultaneous Switching Noise Guidelines 一节</strong>：SSN 主要发生在器件封装、板级布局可通过回流与平面连续性缓解的工程观点；具体建议以原厂最新文档与适用器件为准。</li><li><strong>B｜Eric Bogatin, <em>Signal and Power Integrity – Simplified</em>, 3rd ed., Prentice Hall, 2018</strong>：回流路径、地弹、PDN 阻抗与 SI/PI 协同的通用教材推导；本文公式为集总一阶简化。</li><li><strong>C｜Howard Johnson &amp; Martin Graham, <em>High-Speed Digital Design: A Handbook of Black Magic</em>, Prentice Hall, 1993</strong>：高速数字设计中回流、串扰与地弹的经典工程解释；案例年代较早，需结合现代封装评估。</li><li><strong>D｜本文 Demo 与算例</strong>：1.8 V I/O、4 mA/路、250 ps 边沿、0.40/0.35 nH 球电感、0.05/0.50 nH 平面电感、30 pH 互耦、眼高 160 mV、掩模 60 mV 与 SI 44 mV 均为教学假设；输出由随文脚本生成，用于演示联合预算与缓解顺序，不代表任何具体芯片、封装或单板实测。</li></ul><p>以上来源检索与核对截至 2026-12；标准版本、原厂文档、IBIS 模型与封装参数会更新。实际设计、仿真与验收请以器件与封装原厂最新数据手册、项目 SI/PI 规格、联合仿真模型及实验室实测记录为准；本文未覆盖芯片内部电源开关与封装内去耦的详细建模，也未给出 PCB 板材与叠层的完整设计，这些需另按项目资料核实。</p>`,40)])])}const I=n(a,[["render",s]]);export{g as __pageData,I as default};
