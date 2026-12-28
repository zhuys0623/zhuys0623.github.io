import{_ as s,o as n,c as e,a6 as a}from"./chunks/framework.CQJJZeXE.js";const R=JSON.parse('{"title":"电容漏电、介质吸收与自放电：绝缘电阻、吸收电流与恢复电压","description":"电容不只有容值和 ESR：漏电流、绝缘电阻、介质吸收与自放电决定保持、积分与采样精度。本文给出三电流模型、测试电压与读数时间、恢复电压法，以及可运行 Python 吸收/自放电 Demo。","frontmatter":{"title":"电容漏电、介质吸收与自放电：绝缘电阻、吸收电流与恢复电压","description":"电容不只有容值和 ESR：漏电流、绝缘电阻、介质吸收与自放电决定保持、积分与采样精度。本文给出三电流模型、测试电压与读数时间、恢复电压法，以及可运行 Python 吸收/自放电 Demo。","outline":[2,3]},"headers":[],"relativePath":"device/04-meters/10-capacitor-leakage-dielectric-absorption.md","filePath":"device/04-meters/10-capacitor-leakage-dielectric-absorption.md","lastUpdated":1798321525000}'),i={name:"device/04-meters/10-capacitor-leakage-dielectric-absorption.md"};function d(r,t,o,l,c,p){return n(),e("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">设备 · 04 万用表与精密测量 · 电容漏电与介质吸收</div><h1>电容漏电、介质吸收与自放电：绝缘电阻、吸收电流与恢复电压</h1><p class="doc-lead"> 一颗 100 µF 电容放电 1 s 后，端子电压已经接近 0，过一会儿又“回来”到 100 多 mV；一个采样保持电容用 LCR 表测容值和 ESR 都很好，保持 10 s 却掉了几十毫伏；一颗 1 µF 薄膜电容用 DMM 测漏电，60 s 换算出的绝缘电阻只有标称值的 0.5%。这些都不是容值或 ESR 的问题，而是漏电流、介质吸收与自放电。本文把电容里的三种电流分开，讲清测试电压与读数时间、恢复电压与自放电的测法，以及为什么 DMM 的 10 MΩ 输入经常把高阻读数“吃掉”。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-METER-10</span><span class="chip">维度：04 · 万用表与精密测量</span><span class="chip tone-brand">对象：电解/薄膜/陶瓷电容 / 采样保持 / 积分器</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住：漏电、吸收、自放电是三种不同的“时间电流”</div><p>漏电流近似由绝缘电阻决定（I<sub>leak</sub>≈V/R<sub>ins</sub>），在恒压下达稳态；吸收电流来自介质极化，随时间按多指数衰减，可能比漏电流大几个数量级，却会在长时间后消失；自放电是电容在开路时被漏电与吸收慢慢放掉电压，时间常数约 R<sub>ins</sub>·C。LCR 表的小信号测试主要看容值、ESR、D/Q，不等于直流漏电或介质吸收；DMM 的 10 MΩ 输入又会给高阻电容并联一条放电通路。测之前先问“我要的是漏电、绝缘电阻、保持能力还是恢复电压”，再决定测试电压、时间与仪器。</p></div><p> 构造案例：工程师用 100 µF/16 V 铝电解做掉电保持，LCR 测得容值 98 µF、ESR 正常，就认为可以保持 1 s；实际断电后 60 s，电压已从 10 V 掉到 7.4 V。另一块板用 1 µF 薄膜电容做采样保持，LCR 读数完美，示波器上保持 1 s 掉了几十毫伏；用静电计测量发现，明明漏电只有 0.1 nA，加压 60 s 时的电流却有 18 nA，换算出的“绝缘电阻”只有 540 MΩ，而 10 min 后才回到近百 GΩ。前者是漏电与自放电，后者是吸收电流尚未衰减完；把它们混在一起，会选错电容，也会在测试中得出互相矛盾的结论。 </p><p> 电容的直流行为通常用“主电容 + 绝缘电阻 + 吸收支路”等效：主电容 C 决定容值；R<sub>ins</sub> 与 C 并联，决定漏电与自放电时间常数；介质吸收用若干串联 R-C 支路并联在主电容两端近似，每个支路有自己的时间常数。ESR 与 ESL 描述高频与纹波行为，和直流漏电不是一回事。本文不重复 LCR 表的阻抗测量（见 <a href="/device/04-meters/03-lcr-impedance.html">LCR 表与阻抗分析仪</a>），而是聚焦漏电、吸收与自放电这三个决定“保持/积分/长时稳定”的参数。 </p><h2 id="三种电流-漏电、吸收与自放电" tabindex="-1">三种电流：漏电、吸收与自放电 <a class="header-anchor" href="#三种电流-漏电、吸收与自放电" aria-label="Permalink to &quot;三种电流：漏电、吸收与自放电&quot;">​</a></h2><p> 给电容加一个恒压 V 时，电流随时间变化：最初是主电容的充电电流，很快按时间常数衰减；随后是吸收电流，按介质极化/空间电荷的多个时间常数衰减，可能持续数秒到数十分钟；最后趋于恒定的漏电流 <code>V/R_ins</code>。对一颗低漏电薄膜电容，吸收电流在 60 s 时可能仍比漏电流大两个数量级；对一颗铝电解，漏电流本身就较大，吸收电流只占一部分，但断开后介质吸收释放的电荷仍会让电压回升。自放电则是把电容开路：主电容通过 R_ins 与吸收支路慢慢放电，端电压按 <code>exp(−t/(R_ins·C))</code> 量级下降；实际还受吸收支路与外部漏电影响。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 电容的漏电、吸收、自放电与 ESR 的区别（量级为常见范围示意，具体取决于介质、容值、电压、温度与老化）</caption><thead><tr><th>参数 / 现象</th><th>物理来源</th><th>时间尺度</th><th>对电路的影响</th><th>典型测试</th></tr></thead><tbody><tr><td>直流漏电流 / 绝缘电阻</td><td>介质体积电导、缺陷、表面污染</td><td>稳态；数分钟</td><td>保持掉压、积分漂移、功耗</td><td>I=V/R；静电计/SMU 在指定电压与时间测 I</td></tr><tr><td>介质吸收（DA / soakage）</td><td>介质极化、空间电荷弛豫</td><td>秒到数十分钟；多指数</td><td>放电后电压回升；采样保持误差；积分器回弹</td><td>充电—放电—开路恢复电压；多指数拟合；看 DA%</td></tr><tr><td>自放电</td><td>R<sub>ins</sub> 与吸收支路对主电容放电</td><td>R<sub>ins</sub>·C 量级；分钟到天</td><td>掉电保持时间、RTC/备份电源寿命</td><td>充电后开路，高阻电压表/静电计记录 V(t)</td></tr><tr><td>ESR / ESL</td><td>电极、电解液、引线阻抗</td><td>高频小信号</td><td>纹波、瞬态压降、稳定性</td><td>LCR 表/阻抗分析仪（AC 小信号）</td></tr><tr><td>介质损耗（D/tanδ）</td><td>介质极化滞后</td><td>AC 频率相关</td><td>发热、谐振回路 Q、AC 漏电</td><td>LCR 表 D/Q、频率扫描</td></tr></tbody></table></div><p> 不同介质的“性格”差别很大：铝电解容量大、ESR 较高，漏电流按数据手册常见形式随 C·V 增大（不少系列规定额定电压 2 min 后 I<sub>leak</sub> ≤ 0.01CV 或 3 µA，取大者，具体以该系列手册为准），介质吸收明显；钽电解漏电较小但过压/浪涌敏感；薄膜电容（如 PP/PS）绝缘电阻高、DA 低，适合保持与积分；高介电常数陶瓷（X7R 等）容量密度高，但电压系数、温度系数、DA 与微音效应都更显著，C0G/NP0 则低损耗、低吸收但容量小。选型时不能只看“容值 + ESR”，对采样保持、积分器、长时保持与高压滤波，必须把漏电、DA、自放电与电压系数一起纳入。 </p><p> 自放电的估算很直接：<code>τ_self ≈ R_ins × C</code>，端电压按 <code>V(t)=V0·exp(−t/τ_self)</code>。但这句话有两个前提：吸收支路已基本稳定，且外部测量仪器不构成额外负载。若用 10 MΩ 输入 DMM 去测一颗 1 µF 薄膜电容，τ 会从 100 GΩ×1 µF=100,000 s 掉到 10 MΩ×1 µF=10 s；60 s 后表上只有 0.025 V，并不是电容自放电快，而是 DMM 把它放掉了。要用高输入阻抗的静电计/高阻表，或先把电容充电、断开，再在固定时刻用已知高阻负载估算。 </p><h2 id="测试电压、读数时间与恢复电压" tabindex="-1">测试电压、读数时间与恢复电压 <a class="header-anchor" href="#测试电压、读数时间与恢复电压" aria-label="Permalink to &quot;测试电压、读数时间与恢复电压&quot;">​</a></h2><p> 直流测试条件必须写清：测试电压（≤额定电压，且与使用工况可比）、加压时间（如 60 s、120 s、10 min）、温度与湿度、测试前是否清洁干燥、是否带 guard、是否预热。以铝电解为例，数据手册的漏电流通常在额定电压、规定时间（常见 2 min 或 5 min）下规定；薄膜/陶瓷电容的绝缘电阻通常在 60 s 读数，且测试电压与 C 值有关（大容量电容的测试电压可能较低）。IEC 60384-1 是固定电容器的通用规范，规定了术语、试验与测量条件；具体到铝电解（IEC 60384-4 等分规范）或具体系列，测试电压、时间与限值需查对应手册。把 60 s 的读数、2 min 的限值、5 min 的测试混着比较，结论不可信。 </p><p> 恢复电压（recovery voltage / dielectric absorption）的常见工程方法是：在规定电压下充电足够时间（如 1 min 或更久），用低阻放电路径短时放电（如 1 s 或 10 s），然后开路；用高输入阻抗静电计在放电结束后 1 min 等规定时刻测端子电压，或用多指数模型看恢复曲线。恢复电压与充电电压的比值可作为 DA% 的粗略指标，但读数依赖放电电阻/时间、开路后的测量时刻、温度、充电时间与测量仪器负载；不同标准/厂家的“DA”测试条件不一定一致，不能直接横向比较。恢复电压不是“漏电”，而是吸收支路把电荷还给了主电容；它也不能用 DMM 的 10 MΩ 去测，否则负载会把恢复电压拉低。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 电容直流参数测试的仪器与常见陷阱（电压、时间与限值以具体器件手册和适用标准为准）</caption><thead><tr><th>要测什么</th><th>推荐设置</th><th>常见陷阱</th></tr></thead><tbody><tr><td>漏电流 / 绝缘电阻</td><td>指定直流电压；静电计/SMU 测电流；记录加压时间、温度、湿度；guard 表面泄漏</td><td>过早读数（吸收电流未衰减）；DMM 的 10 MΩ 负载；表面污染；超过额定电压</td></tr><tr><td>自放电 / 保持能力</td><td>充电到规定电压；断开；高阻静电计记录 V(t)；或做 R<sub>ins</sub>·C 估算</td><td>用低阻表测量；温度/湿度变化；介质吸收造成“回升”；未等主电容充满</td></tr><tr><td>介质吸收 / 恢复电压</td><td>充电—低阻放电—开路；高阻表在固定时刻读；记录放电时间</td><td>读数时刻不固定；表的内阻改变恢复；充电时间不足；把恢复当漏电</td></tr><tr><td>ESR / 容值 / D·Q</td><td>LCR 表在指定频率/偏置/AC 幅度下测；四端/补偿</td><td>把 ESR 当直流漏电；测试频率/偏置不对；未做开路短路补偿</td></tr></tbody></table></div><p> 另外一个常被忽视的变量是温度与老化。铝电解的漏电流随温度升高而增大，低温下 ESR 上升；薄膜电容的绝缘电阻随温度升高而下降；陶瓷的容量随温度与直流偏置变化。DA 与漏电又有历史依赖：刚充过电的电容，吸收支路还没稳定；刚经过高温/高湿的电容，表面泄漏更大。测试前应在规定环境中放置足够时间，记录温度、湿度与测试前的充电历史；做对比时尽量同温同湿同电压，并用同一台仪器、同一时间窗。 </p><h2 id="可运行-demo-自放电、吸收与恢复电压" tabindex="-1">可运行 Demo：自放电、吸收与恢复电压 <a class="header-anchor" href="#可运行-demo-自放电、吸收与恢复电压" aria-label="Permalink to &quot;可运行 Demo：自放电、吸收与恢复电压&quot;">​</a></h2><p> 下面的 Python 脚本只用标准库，计算：铝电解与薄膜电容在开路与并联 10 MΩ DMM 下的自放电；1 µF 薄膜电容在吸收电流叠加下的表观绝缘电阻随时间变化；以及 100 µF 电解的充电—放电—开路恢复电压曲线。<strong>参数为构造算例</strong>，用于展示数量级与测试方法，不代表任何具体型号或批次；铝电解的漏电流限值、测试时间与 DA 范围以所选系列手册为准。运行环境为 Python 3.10+。 </p><pre><code>import math

print(&quot;[1] 自放电与测量负载：10 V 充电后的电压保持&quot;)
def decay(v, r, c, t):
    return v * math.exp(-t / (r * c))
cases = [(&quot;电解 100 uF / 2 MΩ&quot;, 100e-6, 2e6),
         (&quot;薄膜 1 uF / 100 GΩ&quot;, 1e-6, 100e9)]
for name, c, r in cases:
    tau = r * c
    v60, v3600 = decay(10, r, c, 60), decay(10, r, c, 3600)
    r_par = 1 / (1 / r + 1 / 10e6)
    v60_dmm = decay(10, r_par, c, 60)
    print(f&quot;  {name}: tau={tau:.1f} s; 开路 60 s={v60:.3f} V, 1 h={v3600:.3f} V; &quot;
          f&quot;并 10 MΩ 表后 tau={r_par*c:.1f} s, 60 s={v60_dmm:.3f} V&quot;)

print(&quot;[2] 吸收电流被当成漏电：1 uF 薄膜，R_ins=100 GΩ，10 V 加压&quot;)
V, C, Rins = 10.0, 1e-6, 100e9
i1, tau1, i2, tau2 = 0.5e-6, 2.0, 0.05e-6, 60.0
i_leak = V / Rins
for t in (15, 60, 120, 600):
    i = i_leak + i1 * math.exp(-t / tau1) + i2 * math.exp(-t / tau2)
    print(f&quot;  t={t:3d} s: I={i*1e9:7.2f} nA, R_app={V/i/1e6:8.1f} MΩ; &quot;
          f&quot;漏电分量 {i_leak*1e9:.2f} nA&quot;)
print(f&quot;  真绝缘电阻 {Rins/1e9:.0f} GΩ（漏电 {i_leak*1e9:.2f} nA）；60 s 读数只有真值的 {V/(i_leak + i1*math.exp(-30) + i2*math.exp(-1))/Rins*100:.1f}%&quot;)

print(&quot;[3] 吸收恢复电压：100 uF 电解（R_ins=2 MΩ，吸收支路 20 uF/20 MΩ 与 2 uF/20 MΩ）&quot;)
C0, Rins, Rdis = 100e-6, 2e6, 100.0
C1, R1, C2, R2 = 20e-6, 20e6, 2e-6, 20e6
V0 = 10.0
# 恒压充电 60 s 后各支路电压
v1 = V0 * (1 - math.exp(-60 / (R1 * C1)))
v2 = V0 * (1 - math.exp(-60 / (R2 * C2)))
# 放电 1 s（主电容经 100 Ω 短路）
dt, t = 0.0005, 0.0
v0 = V0
while t &lt; 1.0:
    dv0 = (-(v0 / Rdis) + (v1 - v0) / R1 + (v2 - v0) / R2 - v0 / Rins) / C0
    dv1 = -(v1 - v0) / (R1 * C1)
    dv2 = -(v2 - v0) / (R2 * C2)
    v0 += dv0 * dt
    v1 += dv1 * dt
    v2 += dv2 * dt
    t += dt
print(f&quot;  放电 1 s 后: V0={v0*1e3:.1f} mV, V1={v1:.3f} V, V2={v2:.3f} V&quot;)
# 开路恢复 60 s
dt = 0.01
t = 0.0
marks = {1.0, 10.0, 60.0}
recovered = []
while t &lt; 60.0:
    dv0 = ((v1 - v0) / R1 + (v2 - v0) / R2 - v0 / Rins) / C0
    dv1 = -(v1 - v0) / (R1 * C1)
    dv2 = -(v2 - v0) / (R2 * C2)
    v0 += dv0 * dt
    v1 += dv1 * dt
    v2 += dv2 * dt
    t += dt
    if round(t, 2) in marks:
        recovered.append((t, v0))
for t, vv in recovered:
    print(f&quot;  开路 {t:4.0f} s: 恢复电压 {vv*1e3:6.1f} mV（约为充电电压的 {vv/V0*100:.2f}%）&quot;)
</code></pre><pre><code>[1] 自放电与测量负载：10 V 充电后的电压保持
  电解 100 uF / 2 MΩ: tau=200.0 s; 开路 60 s=7.408 V, 1 h=0.000 V; 并 10 MΩ 表后 tau=166.7 s, 60 s=6.977 V
  薄膜 1 uF / 100 GΩ: tau=100000.0 s; 开路 60 s=9.994 V, 1 h=9.646 V; 并 10 MΩ 表后 tau=10.0 s, 60 s=0.025 V
[2] 吸收电流被当成漏电：1 uF 薄膜，R_ins=100 GΩ，10 V 加压
  t= 15 s: I=  39.32 nA, R_app=   254.3 MΩ; 漏电分量 0.10 nA
  t= 60 s: I=  18.49 nA, R_app=   540.7 MΩ; 漏电分量 0.10 nA
  t=120 s: I=   6.87 nA, R_app=  1456.3 MΩ; 漏电分量 0.10 nA
  t=600 s: I=   0.10 nA, R_app= 97780.4 MΩ; 漏电分量 0.10 nA
  真绝缘电阻 100 GΩ（漏电 0.10 nA）；60 s 读数只有真值的 0.5%
[3] 吸收恢复电压：100 uF 电解（R_ins=2 MΩ，吸收支路 20 uF/20 MΩ 与 2 uF/20 MΩ）
  放电 1 s 后: V0=0.0 mV, V1=1.390 V, V2=7.579 V
  开路    1 s: 恢复电压    4.5 mV（约为充电电压的 0.04%）
  开路   10 s: 恢复电压   39.2 mV（约为充电电压的 0.39%）
  开路   60 s: 恢复电压  128.1 mV（约为充电电压的 1.28%）</code></pre><p> 输出说明三件事。第一，同样是 10 V 充电，100 µF 电解（R<sub>ins</sub>=2 MΩ）12 h 内放空、60 s 只剩 7.4 V；1 µF 薄膜（R<sub>ins</sub>=100 GΩ）1 h 还有 9.65 V，但一接 10 MΩ 的 DMM，时间常数变成 10 s，60 s 只有 0.025 V。第二，1 µF 薄膜在 60 s 时电流仍有 18.49 nA，换算 R<sub>app</sub>=540.7 MΩ，而真实漏电只有 0.10 nA、真 R<sub>ins</sub>=100 GΩ；直到 600 s 才回到 97.8 GΩ——吸收电流不衰减完，测到的“绝缘电阻”没有意义。第三，100 µF 电解放电 1 s 后端电压近似为 0，但开路后 1 s/10 s/60 s 分别回升到 4.5/39.2/128.1 mV，60 s 时约为充电电压的 1.28%；这正是介质吸收的恢复电压，不能当作漏电或“电容没放干净”。 </p><h2 id="失效反例与选型验收清单" tabindex="-1">失效反例与选型验收清单 <a class="header-anchor" href="#失效反例与选型验收清单" aria-label="Permalink to &quot;失效反例与选型验收清单&quot;">​</a></h2><p><strong>反例 A：用 DMM 判高阻电容的保持能力。</strong>1 µF 薄膜电容充到 10 V 后用 DMM 测，60 s 只剩 0.025 V，误判“自放电太大”；改用静电计后 1 h 仍有 9.65 V。<strong>反例 B：把 60 s 电流当漏电。</strong>1 µF 薄膜 60 s 读到 540 MΩ，低于某“10 GΩ”要求，判不合格；实际上 600 s 后为 97.8 GΩ，60 s 的电流大部分是吸收。<strong>反例 C：只看 LCR 的 ESR。</strong>100 µF 电解的 ESR 正常，但 60 s 掉到 7.4 V；掉电保持时间由漏电/自放电决定，不是 ESR。<strong>反例 D：放电后直接用手碰。</strong>介质吸收会让已放电的高压电容电压回升，必须持续放电或确认残压。修正：按应用定义测试（漏电/IR、自放电、恢复电压）；用高阻静电计；固定测试电压、时间和温度；记录测试历史；高压电容放电后短接并等待，再验零。 </p><div class="callout warn"><div class="callout-title">安全与边界：放电后的电容可能“自己回来”</div><p>高压电容（尤其是电解、薄膜与高压陶瓷）在放电后可能因介质吸收而重新出现可观电压；不要以为短接一下就永久安全。测试前确认额定电压与极性（电解反压会损坏或爆裂），测试中限流、限压、防爆，测试后按规程放电并复验。恢复电压与 DA% 依赖充电/放电时间、读数时刻、温度与仪器负载，不同标准/厂家条件不同，不能直接横向比较；漏电流限值与 IR 指标也随系列、容值、电压与温度变化，须以具体数据手册及 IEC 60384 系列现行版本为准。</p></div><ol class="steps"><li><b>明确应用参数：</b>是要低漏电（保持/积分）、低 DA（采样保持）、低 ESR（纹波）还是长寿命？不同目标选不同介质与系列。</li><li><b>定义测试条件：</b>测试电压、加压/读数时间、温度、湿度、清洁/干燥状态、是否带 guard、测试前充电历史；写入报告。</li><li><b>选对仪器：</b>高阻/漏电用静电计或 SMU（低电流档）；恢复电压用高输入阻抗表；不要用 10 MΩ DMM 测高阻保持；LCR 只测 AC 参数。</li><li><b>分开三种电流：</b>用多时点 I(t) 或 R(t) 区分吸收与漏电；用恢复电压法看 DA；用开路 V(t) 看自放电；至少两个时间点，避免单点误判。</li><li><b>读恢复电压：</b>固定充电时间、放电电阻/时间与读数时刻；记录放电后曲线；理解恢复会随 R<sub>ins</sub> 负载衰减。</li><li><b>核对数据手册：</b>漏电流限值、测试电压/时间、IR、DA、纹波电流与温度系数；不同系列/批次做趋势与对比，留样品与历史记录。</li><li><b>做安全放电：</b>按额定电压与极性操作；限流充电；放电并验零；高压/大容量电容保持短接与警示，防止吸收回升。</li><li><b>交叉验证：</b>用已知标准电容/高阻核对仪器与夹具；比较 LCR 的 C/ESR/D 与直流漏电/DA 的不同结论，不混用。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A（标准/规范原文、原厂数据手册与官方手册）、B（应用笔记/技术论文）、C（教材/综述）、D（工程经验）标注。截至 2026-12，IEC 60384 系列版本、各系列漏电流限值、测试时间与温度条件可能更新；文中自放电、吸收电流、恢复电压与 DA% 均为构造算例，不针对任何具体型号。实际测试与选型请以所选电容数据手册、IEC 标准现行版本与项目规范为准。 </p><ul><li><strong>（A 级）IEC 60384-1（现行版）, Fixed capacitors for use in electronic equipment — Part 1: Generic specification</strong>：固定电容器的术语、试验与测量条件；<strong>IEC 60384-4</strong>（铝电解电容器分规范）等分规范给出相应测试要求；具体条款以现行版本为准。</li><li><strong>（B 级）Cornell Dubilier《Aluminum Electrolytic Capacitor Application Guide》与 Panasonic、Nichicon 等铝电解技术手册</strong>：漏电流、纹波、寿命、自放电与使用边界；常见漏电流表达式与测试时间（如额定电压 2 min 后 0.01CV 或 3 µA）按具体系列手册。</li><li><strong>（B 级）Robert A. Pease, “Understand capacitor soakage to optimize analog systems”, EDN, 1982</strong>：介质吸收（soakage）对采样保持/积分器的影响与工程测试；<strong>Keithley《Low Level Measurements Handbook》（现行版）</strong>：高阻、低电流、guard 与静电计测量。</li><li><strong>（C 级）Henry W. Ott, Electromagnetic Compatibility Engineering, Wiley, 2009</strong>：电容去耦、介质与高频行为的工程背景（与直流漏电/DA 区分）；具体材料参数以厂家数据为准。</li><li><strong>（D 级）工程经验</strong>：电解 100 µF/2 MΩ 与薄膜 1 µF/100 GΩ、吸收电流 0.5/0.05 µA、60 s 18.49 nA、恢复 128 mV/1.28% 等均为构造算例与量级建议，需按具体介质、温度、历史与测试条件实测。</li></ul><p><strong>未验证边界：</strong>本页 Demo 采用线性 R-C 吸收支路与常值 R<sub>ins</sub>，未模拟介质非线性、电压系数、温度/湿度依赖、老化、自愈与电化学效应；恢复电压只算到 60 s，未做标准化的充电—放电—恢复流程验证；没有对具体电容做过漏电、DA 或寿命试验。LCR 小信号 ESR/D 不能推断直流漏电或保持能力；对采样保持与积分器，应在实际工作电压、温度与时间窗口下实测，并考虑 PCB 漏电、运放偏置与保护环。 </p>`,27)])])}const v=s(i,[["render",d]]);export{R as __pageData,v as default};
