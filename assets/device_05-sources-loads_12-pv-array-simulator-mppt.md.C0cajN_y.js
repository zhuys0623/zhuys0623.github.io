import{_ as t,o as e,c as a,a6 as n}from"./chunks/framework.CQJJZeXE.js";const l=JSON.parse('{"title":"光伏阵列模拟器与 MPPT 效率：I-V 曲线、阴影与动态包络","description":"解释光伏阵列模拟器如何按单二极管模型输出 I-V/P-V 曲线，如何测静态与动态 MPPT 效率、阴影下的多峰与跟踪损失，并用可运行 Demo 复算 238 W 组件的效率与 34.8% 的遮挡损失。","frontmatter":{"title":"光伏阵列模拟器与 MPPT 效率：I-V 曲线、阴影与动态包络","description":"解释光伏阵列模拟器如何按单二极管模型输出 I-V/P-V 曲线，如何测静态与动态 MPPT 效率、阴影下的多峰与跟踪损失，并用可运行 Demo 复算 238 W 组件的效率与 34.8% 的遮挡损失。","outline":[2,3]},"headers":[],"relativePath":"device/05-sources-loads/12-pv-array-simulator-mppt.md","filePath":"device/05-sources-loads/12-pv-array-simulator-mppt.md","lastUpdated":1798321525000}'),o={name:"device/05-sources-loads/12-pv-array-simulator-mppt.md"};function p(d,s,i,r,u,P){return e(),a("div",null,[...s[0]||(s[0]=[n(`<header class="doc-head"><div class="eyebrow">设备 · 05 电源与负载 · 光伏阵列模拟与 MPPT</div><h1>光伏阵列模拟器与 MPPT 效率：I-V 曲线、阴影与动态包络</h1><p class="doc-lead"> 光伏阵列模拟器不是“可调直流电源”，而是按光照与温度输出非线性 I-V 曲线、模拟组件串联与旁路二极管的可编程源。本文区分静态 MPPT 效率、动态 MPPT 效率与整机效率，说明 EN 50530 式斜坡、阴影多峰与测量链误差，并用 Demo 复算 238 W 组件的 96.82% 动态效率与 34.8% 遮挡损失。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-SRC-12</span><span class="chip">维度：05 · 信号源、电源与负载</span><span class="chip tone-brand">对象：光伏阵列模拟器 / 组串逆变器 / MPPT 测试</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住：阵列模拟器输出的是“曲线”，不是“电压”</div><p>光伏组件的电压随电流剧烈变化：短路电压为零，开路电流为零，最大功率点只在拐弯处的一小段。MPPT 会不断扰动工作点、扫描曲线；模拟器必须在扰动与快速辐照度变化下都保持正确的 I-V 关系，否则测到的“效率”只是模拟器的动态特性。衡量 MPPT 的是积分功率比，且必须说明辐照度曲线、温度、采样与阴影条件。</p></div><p><strong>现场场景（构造案例）。</strong>一台 5 kW 组串逆变器用 10 块 238 W 组件串联：STC 下开路约 370 V、最大功率点约 291 V / 8.2 A。实验室用光伏阵列模拟器在 1000 W/m² 恒定光照下测得 MPPT 效率 99.8%，报告写“MPPT 优秀”；客户用 EN 50530 式斜坡一测，动态效率只有 96.8%。再模拟一片云遮住一个子串，最大功率从 238 W 掉到 155 W，P-V 曲线上还出现 85 W 的局部峰；逆变器若从 80% 开路电压附近启动，就可能停在局部峰。静态好、动态差、阴影下追不到全局峰，是三类不同问题。 </p><p> 本文与 <a href="/device/05-sources-loads/05-power-analyzer.html">功率分析仪与效率测量</a> 的功率积分、<a href="/device/05-sources-loads/08-programmable-load-application.html">电子负载实战</a> 的 I-V 扫描互补；并网问题见 <a href="/device/05-sources-loads/07-ac-power-source-grid.html">交流电源与电网模拟器</a>，更多选题见 <a href="/device/05-sources-loads/">本章导览</a>。 </p><h2 id="一、阵列模型-单二极管方程与温度、光照的平移" tabindex="-1">一、阵列模型：单二极管方程与温度、光照的平移 <a class="header-anchor" href="#一、阵列模型-单二极管方程与温度、光照的平移" aria-label="Permalink to &quot;一、阵列模型：单二极管方程与温度、光照的平移&quot;">​</a></h2><p> 工程上最常用的组件模型是单二极管五参数模型：I<sub>ph</sub> 为光生电流，I<sub>0</sub> 为反向饱和电流，n 为理想因子，R<sub>s</sub> 为串联电阻，R<sub>sh</sub> 为并联电阻，N<sub>s</sub> 为串联电池数，V<sub>t</sub> = kT/q 为热电压。给定电压 V，电流 I 由隐式方程决定；辐照度 G 主要按比例改变 I<sub>ph</sub>，温度则改变 V<sub>t</sub>、I<sub>0</sub> 与开路电压。组件在 STC（1000 W/m²、25 °C、AM1.5G）下的 I<sub>sc</sub>、V<sub>oc</sub>、V<sub>mp</sub>、I<sub>mp</sub> 与温度系数是曲线的锚点；模拟器可按五参数模型输出，也可把查表曲线按 G、T 缩放。要核对的是“整条曲线”而不是四个数。 </p><pre><code>【单二极管模型与几个常用关系】
  I = I_ph − I_0 [exp((V + I·R_s)/(n·N_s·V_t)) − 1] − (V + I·R_s)/R_sh
  I_ph ≈ (G/G_STC) · [I_sc,STC + α_Isc (T − 25 °C)]
  V_oc ≈ V_oc,STC · [1 + β_Voc (T − 25 °C)] + n·N_s·V_t · ln(G/G_STC)
  P = V·I；  FF = P_max / (V_oc · I_sc)
  MPPT 效率：η_MPPT = ∫ P_dc(t) dt / ∫ P_MPP(t) dt × 100%
  整机效率：η_total = η_conv × η_MPPT（DC-DC/DC-AC 变换效率 × 跟踪效率）
  例：β_Voc = −0.30%/°C，25 °C 下 V_oc = 36.97 V → −10 °C 时约 40.85 V/块</code></pre><p> 温度对电压的影响常被低估。β<sub>Voc</sub> 约 −0.3%/°C 时，从 25 °C 降到 −10 °C，单块开路电压上升约 10.5%；10 块串联就从 370 V 升到约 408 V，模拟器按 25 °C 的 400 V 量程设置就会在开路附近削顶。并联时要注意 I<sub>sc</sub> 与电流容量、线缆压降与保险丝；组件串并联数与失配要写成配置表。模拟器还要复现旁路二极管与多子串结构；只输出平滑 I-V 的模拟器，遇到局部阴影会给出比真实组件更易跟踪的曲线。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 光伏阵列模拟器的关键指标与测试影响（具体数值以型号手册为准）</caption><thead><tr><th>指标</th><th>含义</th><th>本测试设定</th><th>对 MPPT 测试的影响</th></tr></thead><tbody><tr><td>I<sub>sc</sub> / V<sub>oc</sub> / V<sub>mp</sub> / I<sub>mp</sub></td><td>STC 曲线锚点</td><td>8.89 A / 36.97 V / 29.1 V / 8.20 A（单块）</td><td>设定偏差直接改变 P<sub>MPP</sub>，使效率比失真</td></tr><tr><td>曲线模型与分辨率</td><td>五参数模型、查表点数、温度系数</td><td>60 电池单二极管；3 子串旁路</td><td>点少或模型简化的曲线拐点不准，MPPT 可能被“假峰”误导</td></tr><tr><td>输出电容与带宽</td><td>输出端等效电容、电流环响应</td><td>期望扫描速度 10–20 V/ms 量级</td><td>电容过大或环路过慢，MPPT 扰动下曲线“拖尾”，效率偏低</td></tr><tr><td>电压/电流/功率上限</td><td>可输出范围与最大功率</td><td>每串 10 块约 2.38 kW；低温 V<sub>oc</sub> 约 408 V</td><td>低温开路削顶、并联扩容不足，测试点被截断</td></tr><tr><td>动态响应与编程</td><td>辐照度斜坡、阶跃、曲线切换</td><td>1000→300 W/m²，8 s 斜坡；反向上坡 2 s</td><td>模拟器自身的辐照度响应慢于设定，会把“源慢”算成“MPPT 慢”</td></tr><tr><td>远端 sense 与保护</td><td>DUT 端电压反馈、OVP/OCP/反接</td><td>sense 接逆变器 DC 输入端子</td><td>线损未补偿时，DUT 端电压低于显示值，效率与工作点同时偏</td></tr></tbody></table></div><h2 id="二、三种效率口径-静态、动态与整机" tabindex="-1">二、三种效率口径：静态、动态与整机 <a class="header-anchor" href="#二、三种效率口径-静态、动态与整机" aria-label="Permalink to &quot;二、三种效率口径：静态、动态与整机&quot;">​</a></h2><p><strong>静态 MPPT 效率</strong>是在固定辐照度与温度下，用一段时间内的积分功率比衡量逆变器对 P<sub>MPP</sub> 的逼近；它反映扰动步长、采样噪声与稳态振荡，通常能到 99% 以上。<strong>动态 MPPT 效率</strong>让辐照度按斜坡或阶跃变化，比较同一时间窗的 DC 输出能量与理论最大功率能量，考核跟踪带宽与扫描策略；EN 50530 式测试用 0.1–100%/s 量级的斜坡，具体档位以标准版本为准。<strong>整机效率</strong>还要乘变换效率并计入辅助电源与轻载损耗；混写 MPPT 与整机效率，会让 95% 的系统看起来像 99%。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 三种效率口径的测量对象与易混淆点</caption><thead><tr><th>口径</th><th>定义 / 条件</th><th>主要暴露的问题</th><th>典型误判</th></tr></thead><tbody><tr><td>静态 MPPT 效率</td><td>固定 G、T；稳定后 ∫P<sub>dc</sub>dt / ∫P<sub>MPP</sub>dt</td><td>扰动步长、稳态振荡、采样与控制噪声</td><td>只测 1000 W/m² 一个点，忽略 5%–20% 弱光</td></tr><tr><td>动态 MPPT 效率</td><td>G 按斜坡/阶跃变化；同一时间窗内积分比较</td><td>跟踪带宽、扫描策略、辐照度变化时的滞后</td><td>用恒定光下的 99.8% 代替全工况；斜坡由模拟器或电源自行生成却未验证</td></tr><tr><td>整机效率</td><td>AC 输出能量 / DC 输入能量（或含辅助电源）</td><td>变换损耗、MPPT 损耗、辅助电源、轻重载</td><td>把 DC 侧 MPPT 效率当整机效率；只测额定功率一点</td></tr></tbody></table></div><p> 测量链首先要“能量同步”：DC 电压、电流用功率分析仪或高采样率采集，采样间隔远小于斜坡时间，积分窗与辐照度曲线严格对齐；模拟器设定值或辐照计与 DC 数据时间戳统一。若用模拟器自带功率读数做分子，要确认它是输出端实测值及其带宽与延迟；更稳妥的是外置功率分析仪接逆变器 DC 端子。电压采样点应靠近逆变器输入并启用远端 sense；线缆 0.2 Ω、8 A 时有 1.6 V 压降与约 13 W 损失，不补偿会让整机效率少 1–2 个百分点。 </p><p> 动态测试还要先验证“激励”本身：模拟器设 1000→300 W/m²、8 s 斜坡，实际输出是否也按此斜率变化？可在 MPP 附近做小信号阶跃，观察响应；检查斜率切换、阶跃与曲线更新时有无过冲、滞后或限流。若模拟器带宽不足，动态效率会同时包含“源跟不上”和“MPPT 跟不上”，需通过更换源或降低斜率分离。环境温度、组件温度系数与光谱条件也要记录。 </p><h2 id="三、局部阴影-旁路二极管、多峰与-卡在局部峰" tabindex="-1">三、局部阴影：旁路二极管、多峰与“卡在局部峰” <a class="header-anchor" href="#三、局部阴影-旁路二极管、多峰与-卡在局部峰" aria-label="Permalink to &quot;三、局部阴影：旁路二极管、多峰与“卡在局部峰”&quot;">​</a></h2><p> 实际组件通常分 3 个子串，每个子串并联旁路二极管。一片云只遮住一个子串时，被遮子串的光生电流不足以支撑整串电流，旁路二极管导通，把它从电路中“绕过去”；同一串里便出现两种电流能力，P-V 曲线不再单峰。以辐照度 [1000, 1000, 300] W/m² 为例：低电流区 3 个子串都工作，小峰约 85 W；电流升到被遮子串的短路电流后它被旁路，两个正常子串继续输出，形成约 155 W 的全局峰。两峰之间有一段负斜率区，扰动观察法（P&amp;O）若从 32 V 附近起步，可能停在小峰上。Demo C 部分算出的两个局部最大点正是 32.52 V / 85.1 W 与 18.73 V / 155.4 W。 </p><p> 对模拟器与逆变器测试来说有三件事。第一，模拟器的曲线要能配置子串数、每子串辐照度、旁路二极管压降与串联电阻；只给单峰曲线的“简化阴影测试”会高估 MPPT 能力。第二，用例要覆盖不同遮挡比例与位置，并记录全局 MPP 与局部 MPP 的电压、功率差。第三，逆变器启动/重启电压、全局扫描间隔与范围要与遮挡场景匹配。很多逆变器启动时把工作点拉到 0.8 V<sub>oc</sub> 附近，恰好落在高电压局部峰；若全局扫描只在启动做一次、之后按局部 P&amp;O，遮挡变化后就会长期停在 85 W。验收应观察“启动 → 进入全局峰”的时间与成功率，以及解遮后的恢复。 </p><p> 遮挡损失还常被误算成“组件效率下降”。本页模型中无遮挡时单块最大 238.5 W；一个子串降到 300 W/m² 后，全局最大 155.4 W，损失 34.8%。若只看被遮面积会以为损失只有 20% 左右，但被遮子串在旁路后仍损失整段电压，正常子串也偏离原来的 MPP。实际还要叠加组件失配、温度、线缆与逆变器限压；因此阴影测试应直接测多峰曲线的全局 MPP 并积分比较，而不是拿单点功率乘面积系数。 </p><h2 id="四、可运行-demo-238-w-组件、动态-mppt-与遮挡双峰" tabindex="-1">四、可运行 Demo：238 W 组件、动态 MPPT 与遮挡双峰 <a class="header-anchor" href="#四、可运行-demo-238-w-组件、动态-mppt-与遮挡双峰" aria-label="Permalink to &quot;四、可运行 Demo：238 W 组件、动态 MPPT 与遮挡双峰&quot;">​</a></h2><p> 下面的 Python 脚本（仅用标准库）用单二极管模型复现一块 60 电池组件：A 部分在 1000、500、300 W/m² 下扫描 I-V 与 P-V，给出 I<sub>sc</sub>、V<sub>oc</sub>、P<sub>max</sub>、V<sub>mp</sub>、I<sub>mp</sub> 与填充因子；B 部分用扰动观察法（步长 0.4 V、5 ms 一步）跟踪 16 s 的辐照度曲线（1000 恒定 2 s → 8 s 降到 300 → 2 s 保持 → 2 s 升回 1000 → 2 s 保持），分别给出恒光静态与整段动态的积分 MPPT 效率；C 部分把组件拆成 3 个子串、辐照度 [1000,1000,300]，用旁路二极管电压 −0.7 V 计算整串 I-V，列出所有局部 MPP 与全局 MPP。模型参数（I<sub>ph</sub>=8.9 A、I<sub>0</sub>=1.8×10⁻⁸ A、R<sub>s</sub>=0.35 Ω、R<sub>sh</sub>=250 Ω、n=1.2）是构造算例，不对应具体组件。 </p><pre><code># demo_pv_mppt.py -- PV array model, P&amp;O MPPT efficiency and partial shading
import math
NS, N, KTQ = 60, 1.2, 0.02569
A = N * NS * KTQ
IPH, I0, RS, RSH = 8.9, 1.8e-8, 0.35, 250.0
def module_i(v, G):
    iph = IPH * G / 1000.0
    i = iph
    for _ in range(50):
        e = math.exp(min((v + i * RS) / A, 50.0))
        f = i - iph + I0 * (e - 1.0) + (v + i * RS) / RSH
        df = 1.0 + I0 * RS / A * e + RS / RSH
        i -= f / df
    return max(i, 0.0)
def sweep(G, v0=0.0, v1=38.0, n=381):
    best = (-1.0, 0.0, 0.0)
    for k in range(n):
        v = v0 + (v1 - v0) * k / (n - 1)
        i = module_i(v, G)
        p = v * i
        if p &gt; best[0]:
            best = (p, v, i)
    return best
def mpp_power(G):
    return sweep(G, 24.0, 36.0, 121)[0]
def pno_track(G_seq, dt, v0, step=0.4):
    v, p_prev, sign = v0, 0.0, 1.0
    p_dc = p_mpp = 0.0
    for k, G in enumerate(G_seq):
        p = v * module_i(v, G)
        if k &gt; 0 and p &lt; p_prev:
            sign = -sign
        p_prev = p
        p_dc += p * dt / 3600.0
        p_mpp += mpp_power(G) * dt / 3600.0
        v += sign * step
    return v, p_dc, p_mpp
print(&quot;== A. single-diode module (60 cells) at 25 C ==&quot;)
for G in (1000, 500, 300):
    pmax, vmp, imp = sweep(G)
    isc = module_i(0.0, G)
    lo, hi = 0.0, 45.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if module_i(mid, G) &gt; 0.05:
            lo = mid
        else:
            hi = mid
    voc = (lo + hi) / 2
    print(f&quot;G={G:4d} W/m2: Isc={isc:.3f} A, Voc={voc:.2f} V, &quot;
          f&quot;Pmax={pmax:.2f} W, Vmp={vmp:.1f} V, Imp={imp:.3f} A, &quot;
          f&quot;FF={pmax/(voc*isc)*100:.1f}%&quot;)
print(&quot;== B. P&amp;O tracking: 2 s at 1000, 8 s ramp to 300, 2 s at 300, 2 s ramp to 1000, 2 s at 1000 ==&quot;)
dt = 0.05
gs = []
for k in range(321):
    t = k * dt
    if t &lt; 2.0:
        g = 1000.0
    elif t &lt; 10.0:
        g = 1000.0 - 700.0 * (t - 2.0) / 8.0
    elif t &lt; 12.0:
        g = 300.0
    elif t &lt; 14.0:
        g = 300.0 + 700.0 * (t - 12.0) / 2.0
    else:
        g = 1000.0
    gs.append(g)
v_end, p_dc_static, p_mpp_static = pno_track(gs[:40], dt, 30.0)
print(f&quot;static 1000 W/m2 (2 s): eta_MPPT={p_dc_static/p_mpp_static*100:.2f}%&quot;)
v_end, p_dc, p_mpp = pno_track(gs, dt, 30.0)
print(f&quot;dynamic profile (16 s): eta_MPPT={p_dc/p_mpp*100:.2f}% (Pdc={p_dc:.2f} Wh, Pmpp={p_mpp:.2f} Wh)&quot;)
print(&quot;== C. partial shading: 3 substrings at G=[1000,1000,300] W/m2 ==&quot;)
GSUB = [1000.0, 1000.0, 300.0]
def sub_v(i, G):
    iph = IPH * G / 1000.0
    if i &gt;= iph:
        return -0.7
    a_sub = N * (NS / 3) * KTQ
    return a_sub * math.log((iph - i + I0) / I0) - i * RS / 3
points = []
for k in range(400):
    i = 8.85 * k / 399
    v = sum(sub_v(i, g) for g in GSUB)
    points.append((i, v, v * i))
peaks = []
for k in range(1, len(points) - 1):
    if points[k][2] &gt; points[k - 1][2] and points[k][2] &gt;= points[k + 1][2] and points[k][2] &gt; 2.0:
        peaks.append(points[k])
for i, v, p in peaks:
    print(f&quot;local MPP: V={v:.2f} V, I={i:.2f} A, P={p:.1f} W&quot;)
best = max(points, key=lambda x: x[2])
print(f&quot;global MPP: V={best[1]:.2f} V, I={best[0]:.2f} A, P={best[2]:.1f} W; &quot;
      f&quot;unshaded Pmax={sweep(1000)[0]:.1f} W -&gt; loss={100*(1-best[2]/sweep(1000)[0]):.1f}%&quot;)</code></pre><p> 运行命令：<code>python demo_pv_mppt.py</code>。Python 3.12 实际输出如下。 </p><pre><code>== A. single-diode module (60 cells) at 25 C ==
G=1000 W/m2: Isc=8.888 A, Voc=36.97 V, Pmax=238.48 W, Vmp=29.1 V, Imp=8.195 A, FF=72.6%
G= 500 W/m2: Isc=4.444 A, Voc=35.65 V, Pmax=118.26 W, Vmp=29.1 V, Imp=4.064 A, FF=74.7%
G= 300 W/m2: Isc=2.666 A, Voc=34.65 V, Pmax=68.78 W, Vmp=28.7 V, Imp=2.397 A, FF=74.5%
== B. P&amp;O tracking: 2 s at 1000, 8 s ramp to 300, 2 s at 300, 2 s ramp to 1000, 2 s at 1000 ==
static 1000 W/m2 (2 s): eta_MPPT=99.83%
dynamic profile (16 s): eta_MPPT=96.82% (Pdc=0.71 Wh, Pmpp=0.74 Wh)
== C. partial shading: 3 substrings at G=[1000,1000,300] W/m2 ==
local MPP: V=32.52 V, I=2.62 A, P=85.1 W
local MPP: V=18.73 V, I=8.30 A, P=155.4 W
global MPP: V=18.73 V, I=8.30 A, P=155.4 W; unshaded Pmax=238.5 W -&gt; loss=34.8%</code></pre><p> A 部分给出 1000 W/m² 下 I<sub>sc</sub>=8.888 A、V<sub>oc</sub>=36.97 V、P<sub>max</sub>=238.48 W、V<sub>mp</sub>=29.1 V、I<sub>mp</sub>=8.195 A、FF=72.6%；300 W/m² 时 P<sub>max</sub> 降到 68.78 W，V<sub>mp</sub> 仅从 29.1 V 移到 28.7 V，说明弱光下电压变化小、电流近似按 G 缩小。B 部分恒光静态效率 99.83%，而包含 8 s 下坡与 2 s 上坡的整段动态效率为 96.82%（P<sub>dc</sub>=0.71 Wh、P<sub>mpp</sub>=0.74 Wh）；差距来自斜坡期的跟踪滞后与扰动振荡，不能拿 99.83% 代表全工况。C 部分两个局部峰分别为 32.52 V / 85.1 W 与 18.73 V / 155.4 W，后者是全局峰；相对无遮挡 238.5 W，损失 34.8%。 </p><p><strong>怎么验证模型。</strong>把步长从 0.4 V 改为 0.1 V，静态效率应更接近 100%，动态效率也会提高；把 8 s 下坡改为 1 s，动态效率应明显下降（跟踪跟不上）；把 C 部分的 <code>GSUB</code> 改为 [1000, 1000, 1000]，应只剩一个峰且损失为 0%。真实台架应以组件数据手册的 I<sub>sc</sub>、V<sub>oc</sub>、V<sub>mp</sub>、I<sub>mp</sub> 与温度系数校准模型，再核对模拟器输出的扫描曲线。 </p><h2 id="五、失效反例-静态-99-8-掩盖了什么" tabindex="-1">五、失效反例：静态 99.8% 掩盖了什么 <a class="header-anchor" href="#五、失效反例-静态-99-8-掩盖了什么" aria-label="Permalink to &quot;五、失效反例：静态 99.8% 掩盖了什么&quot;">​</a></h2><p><strong>反例 A：只测静态，把 99.8% 写进报告。</strong>实验室恒光 1000 W/m² 下 MPPT 效率 99.8%，客户现场多云天气发电量偏低。根因是报告未包含 EN 50530 式动态斜坡：8 s 下坡与 2 s 上坡的动态效率只有 96.82%，真实辐照度还会阶跃、快速下降后反弹。排查时把辐照度曲线、测试时长、采样与积分方法一起复算，并用不同斜坡速率重复。对策：同时报告静态与动态 MPPT 效率；记录模拟器实际辐照度响应；把整机效率与 MPPT 效率分开列。 </p><p><strong>反例 B：低温开路电压超出模拟器电压上限。</strong>25 °C 下测试正常；−10 °C 复测时 MPPT 在 400 V 附近“卡住”。根因：V<sub>oc</sub> 温度系数约 −0.30%/°C，10 块串联从 25 °C 的 370 V 升到约 408 V；模拟器按 400 V 设置或逆变器输入限压，开路附近被削顶。排查：按最低温度核算 V<sub>oc</sub>、V<sub>mp</sub>，与模拟器电压上限、逆变器最大输入电压比较。对策：按最低温度留 10%–15% 电压裕量，设置低温工况与开路/MPP 边界。 </p><p><strong>反例 C：线损与采样点错位，效率凭空少 1–2 个点。</strong>模拟器显示 291 V / 8.2 A，逆变器端电压只有 289 V；用模拟器端电压算 DC 功率，整机效率偏低。根因是 8 A 电流经 0.2–0.3 Ω 线缆产生约 1.6–2.4 V 压降与 13–20 W 损耗；远端 sense 未接或只接在一端。排查：在逆变器 DC 端子直接测电压并比较模拟器显示值；检查 sense 线是否接在 DUT 端。对策：启用远端 sense，把采样点放到逆变器输入端子；线径按最大电流核算；功率分析仪与模拟器读数交叉核对。 </p><p><strong>反例 D：阴影下只测到局部峰。</strong>模拟一片云遮住一个子串，逆变器输出约 85 W，而用电子负载扫描同一模拟曲线可找到 155 W 的全局峰。根因是启动/重启工作点落在高电压局部峰，P&amp;O 只在局部移动；模拟器若未配置子串旁路，也给不出第二个峰。对策：模拟器启用 3 子串与旁路模型；在遮挡工况下验证启动成功率、全局峰到达时间与解遮恢复。 </p><div class="callout warn"><div class="callout-title">安全与边界：直流高压、电容储能与反灌</div><p>组串电压可达数百伏；模拟器输出电容、逆变器母线电容与线缆电感会在关断、反接或光照阶跃时储能，断电后要按规程放电、验电，使用额定电压的探头与绝缘工具。模拟器的电压/电流/功率上限、反接与短路保护、逆变器最大输入电压必须逐项核对。不要用普通直流电源直接模拟 I-V 曲线：其环路、输出电容与限流行为与阵列不同，测出的“MPPT 效率”不能代表现场。</p></div><h2 id="六、验收清单-阵列模拟器与-mppt-测试" tabindex="-1">六、验收清单：阵列模拟器与 MPPT 测试 <a class="header-anchor" href="#六、验收清单-阵列模拟器与-mppt-测试" aria-label="Permalink to &quot;六、验收清单：阵列模拟器与 MPPT 测试&quot;">​</a></h2><ol class="steps"><li><b>写清阵列配置：</b>组件数、串并联、单块 STC 参数、温度系数、旁路二极管与子串划分；按现场最低/最高温度核算 V<sub>oc</sub>、V<sub>mp</sub>、I<sub>sc</sub>，与模拟器及逆变器电压上限比较。</li><li><b>验证曲线与动态能力：</b>用电子负载或逆变器扫描 I-V/P-V，与模型/手册对比 I<sub>sc</sub>、V<sub>oc</sub>、P<sub>max</sub>、V<sub>mp</sub>、I<sub>mp</sub>、FF；再验证模拟器对辐照度斜坡/阶跃的实际响应（上升时间、过冲、滞后）。</li><li><b>布置测量链：</b>功率分析仪或高采样采集接逆变器 DC 端子；电压 sense 到 DUT 端；电流方向与线损核对；采样间隔、积分窗与辐照度时间戳对齐。</li><li><b>测静态 MPPT：</b>至少覆盖 1000、500、300 W/m²；每点稳定后积分足够时长；记录 P<sub>dc</sub>、P<sub>MPP</sub>、温度与工作点振荡。</li><li><b>测动态 MPPT：</b>按 EN 50530 思路设置多档斜坡与停留；记录每段 ∫P<sub>dc</sub>dt / ∫P<sub>MPP</sub>dt；区分“源响应慢”与“MPPT 慢”。</li><li><b>测阴影与全局峰：</b>配置 3 子串与旁路，覆盖单串遮挡、不同遮挡比例；画完整 P-V，标出局部峰与全局峰；记录启动/扫描/恢复时间。</li><li><b>算整机与加权效率：</b>DC/AC 两侧同步测功率，计算 η<sub>conv</sub>、η<sub>MPPT</sub> 与整机效率；说明加权点、温度与电压条件；不要把 MPPT 效率当整机效率。</li><li><b>留档与复算：</b>保存阵列模型、模拟器配置、辐照度曲线、原始 V/I 数据、环境条件、积分脚本与结果；换组件、换模拟器或改遮挡配置后重测。</li></ol><p> 阵列模型与效率基础见 <a href="/device/05-sources-loads/05-power-analyzer.html">功率分析仪与效率测量</a>；DC 源与负载的环路见 <a href="/device/05-sources-loads/03-dc-power-supply.html">直流稳压电源</a> 与 <a href="/device/05-sources-loads/04-electronic-load.html">电子负载</a>；并网与交流侧测试见 <a href="/device/05-sources-loads/07-ac-power-source-grid.html">交流电源与电网模拟器</a>；更多选题见 <a href="/device/05-sources-loads/">本章导览</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 来源按 A/B/C/D 四级标注：A 为数据手册/标准原文，B 为原厂应用笔记或技术报告，C 为教材/手册，D 为工程经验。截至 2026-12，光伏阵列模拟器的曲线模型、动态能力、旁路配置与保护限值因型号而异；本页的 238 W 组件参数、MPPT 效率与遮挡损失是构造算例，不对应任何具体组件或逆变器。EN 50530 的斜坡档位与效率定义随版本不同，测试前须核对标准版本与客户规范。Demo 输出由本机 Python 3.12 实际运行得到；现场场景与失效反例为构造案例。 </p><ul><li><strong>（A 级）EN 50530:2010+A1:2013《Overall efficiency of grid connected photovoltaic inverters》：</strong>静态与动态 MPPT 效率的定义、辐照度斜坡/停留、加权与整机效率；具体测试序列与版本差异按标准原文确认。</li><li><strong>（A 级）IEC 61683:1999《Photovoltaic systems — Power conditioners — Procedure for measuring efficiency》与 IEC 60904-1《Photovoltaic devices — Part 1: Measurement of photovoltaic current-voltage characteristics》：</strong>效率测量流程与 I-V 特性测量；版本与适用范围按标准原文确认。</li><li><strong>（A 级）光伏阵列模拟器数据手册/用户手册：</strong>Keysight E4360A、Chroma 62000H-S 等系列的 I-V 曲线设置、输出电容与带宽、辐照度斜坡、子串/旁路配置、sense 与保护；以具体型号与固件为准。</li><li><strong>（B 级）Sandia National Laboratories，D. King、W. Boyson、J. Kratochvil，<em>Sandia PV Array Performance Model</em>（SAND2004-3535）：</strong>单二极管/经验模型、温度与辐照度修正、I-V 曲线参数提取；用于本页建模方法的背景。</li><li><strong>（C 级）Antonio Luque、Steven Hegedus（eds.），<em>Handbook of Photovoltaic Science and Engineering</em>（2nd ed., Wiley）：</strong>光伏电池/组件物理、旁路与失配、MPPT 原理。</li><li><strong>（D 级）工程经验：</strong>静态 99.8% 掩盖动态、低温开路削顶、线损与 sense 错位、阴影局部峰停留在实验室与现场复现中反复出现，需按具体组件、逆变器与模拟器复核。</li></ul>`,37)])])}const b=t(o,[["render",p]]);export{l as __pageData,b as default};
