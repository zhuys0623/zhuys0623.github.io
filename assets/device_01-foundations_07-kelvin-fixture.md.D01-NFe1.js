import{_ as e,o as n,c as d,a6 as a}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"测试夹具与 Kelvin 连接：接触电阻、四线测量与材料","description":"从接触电阻、热电势与引线压降出发，讲清四线开尔文测量的适用边界、夹具材料与探针选择，并用可运行 Python 复算 1 mΩ 分流器为何会被两线表读成 411 mΩ。","frontmatter":{"title":"测试夹具与 Kelvin 连接：接触电阻、四线测量与材料","description":"从接触电阻、热电势与引线压降出发，讲清四线开尔文测量的适用边界、夹具材料与探针选择，并用可运行 Python 复算 1 mΩ 分流器为何会被两线表读成 411 mΩ。","outline":[2,3]},"headers":[],"relativePath":"device/01-foundations/07-kelvin-fixture.md","filePath":"device/01-foundations/07-kelvin-fixture.md","lastUpdated":1798114082000}'),o={name:"device/01-foundations/07-kelvin-fixture.md"};function r(s,t,m,i,c,l){return n(),d("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">设备 · 01 测量基础 · 四线测量与夹具</div><h1>测试夹具与 Kelvin 连接：接触电阻、四线测量与材料</h1><p class="doc-lead"> 用两线万用表测 1 mΩ 分流器，读数 411 mΩ；改成四线、加 100 mA 激励，读数仍有 1.2 mΩ，反向电流后才回到 1.0 mΩ。这里没有坏表，只有引线、接触电阻和 20 µV 热电势。本文把“四线到底拿掉了什么、还剩什么”讲透，再讨论探针、镀层、压力与热电势，并用可运行 Demo 和失效反例说明夹具为什么是低阻测量的一部分。夹具不是附件，而是测量系统的一段。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-MEAS-07</span><span class="chip">维度：01 · 测量基础</span><span class="chip tone-brand">对象：分流器 / 电芯内阻 / 四线夹具 / 探针</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住：四线只解决“引线压降”，不解决“接触电势”</div><p>四线开尔文（Kelvin）把电流回路与电压测量回路分开，电压表几乎不取电流，因此 force 线与 force 端的接触电阻不再进入读数。它<strong>仍然</strong>包含：sense 接触点之后到被测电阻之间的导体、sense 回路自身的热电势、电压表的失调与噪声、被测件的自热。更常见的错误是：四线夹夹在了走线两端，把走线电阻一起量了进去；或者两线表用 REL 归零，以为“归零就等于四线”。低阻测量里，测量对象往往只有几十毫欧，夹具与接法比仪器位数更决定结果。</p></div><p><strong>现场场景（构造案例）。</strong> 一块 10 A 电源板在分流器上取电流信号，分流器标称 1 mΩ。品质工程师用手持两线 DMM 在分流器两端量，显示 0.411 Ω，判断“分流器开路”。换台式 6½ 位表两线测，仍是 0.410 Ω；改成四线，读数变成 0.0012 Ω（1.2 mΩ），于是认为“1.2 mΩ 在 1% 允差内，合格”。但把四线夹具反过来夹、通 100 mA 电流并做正反向平均后，读数变成 1.000 mΩ；再关掉电流，电压表上仍有 20 µV。这个 0.2 mΩ 的差值不是仪器分辨率问题，而是热电势。类似地，同一颗 14 mΩ 电芯，二线夹具读 49 mΩ 的案例见 <a href="/device/04-meters/05-battery-ir-measurement.html">电池内阻测量</a>；本文把夹具这一侧单独拆开。 </p><p> 低阻测量有一个反直觉的结论：<strong>仪器读数位数再多，也救不了接法错误</strong>。1 mΩ 上通过 100 mA 只有 100 µV，而一根铜—镍接点在 1 °C 温差下就能产生 10–20 µV；两个鳄鱼夹的接触电阻轻松到 10–50 mΩ。要把 1 mΩ 测到 1% 以内，需要同时处理四线、激励电流大小、热电势、接触稳定性与自热。下面先给模型，再给夹具与 Demo。 </p><h2 id="四线开尔文到底拿掉了什么" tabindex="-1">四线开尔文到底拿掉了什么 <a class="header-anchor" href="#四线开尔文到底拿掉了什么" aria-label="Permalink to &quot;四线开尔文到底拿掉了什么&quot;">​</a></h2><p> 四线测量的基本结构是：恒流源经两根 force 线把电流 I 推过被测电阻 R_DUT；另外两根 sense 线从 R_DUT 的两端取电压，接到输入阻抗很高的电压表。若电压表输入阻抗为 R_in，sense 回路电流约为 V/R_in；对 1 mΩ、1 A 的 1 mV 信号、10 MΩ 输入，sense 电流只有 0.1 nA，在 sense 线 0.2 Ω 上只产生 0.02 nV，可忽略。因此读数几乎等于 I·R_DUT 加上 sense 回路内部的失调与热电势。 </p><pre><code>【两线 / 四线的等效模型】
两线（同一对端子既走电流又取电压）：
  R_read = R_DUT + 2·R_lead + 2·R_contact + R_source_transient + ...
  V_read = I·R_read + E_th + V_offset + v_noise

四线（force 与 sense 分离）：
  电流路径： I → R_lead_F + R_contact_F + R_DUT + R_contact_F + R_lead_F → 回到源
  电压路径： V_read ≈ I·R_DUT + E_th,sense + V_offset + v_noise
  误差项：   R_lead_S、R_contact_S 上的压降 / R_in → 可忽略；
             但 sense 接触点之后到 R_DUT 之间的导体仍被量入。

实际仪器（四线欧姆档）：
  R_indicated = (V_+ − V_−) / I = R_DUT + R_trace_between_taps + R_contact_at_tap
  例：1 mΩ 分流器，四线夹在趾部而非电压取样点，夹点到取样点 4 mm、铜箔 4 mΩ/cm →
      多出约 1.6 mΩ，读数 2.6 mΩ（约 +160%）。</code></pre><p> 所以“四线”的正确说法是“把 force 与 sense 的接点分开，并让 sense 接点尽量靠近被测电阻的电压定义面”。对于四端子分流器，器件本身有专门的 voltage tap，必须夹/焊在那两个焊盘上；对于两端子电阻，sense 与 force 要在电阻本体的焊端根部汇合，而不是在连接器、走线或夹具的另一端。若被测件是电池电芯，电压取样应落在极柱根部或专用 sampling tab，而不是接在充放电夹具的电缆侧。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 两线、四线、四端对与“伪四线”的对比（以 1 mΩ DUT、单根引线 0.20 Ω、单点接触 5 mΩ 的构造算例说明；四端对通常用于 LCR 夹具）</caption><thead><tr><th>接法</th><th>读数包含</th><th>1 mΩ 算例读数</th><th>能消除</th><th>不能消除 / 常见误用</th></tr></thead><tbody><tr><td>两线</td><td>DUT + 两根引线 + 两个接触电阻</td><td>411 mΩ</td><td>无</td><td>引线、接触；REL 归零只能消掉当时的一部分</td></tr><tr><td>两线 + REL 归零</td><td>归零时的引线与接触被减去</td><td>约 1 mΩ + 漂移</td><td>固定引线电阻</td><td>接触电阻随压力/氧化漂移、铜引线 0.39%/°C 温漂、热电势</td></tr><tr><td>四线（sense 在 DUT 根部）</td><td>DUT + sense 接点内导体 + 热电势 + 失调</td><td>约 1.0 mΩ（未反向时 1.2 mΩ）</td><td>force 引线与 force 接触压降</td><td>热电势、sense 接点之后到 DUT 的导体、自热、噪声</td></tr><tr><td>四线（sense 在连接器端）</td><td>额外的走线/焊点电阻</td><td>依走线，可能 2–10 mΩ</td><td>仅消除夹具引线</td><td>把走线电阻当作 DUT；需把接点前移</td></tr><tr><td>四端对 / 四线 LCR 夹具</td><td>高频下受残感和杂散电容影响</td><td>见 LCR 夹具页</td><td>引线残阻、部分残感</td><td>开路/短路/负载补偿与频率条件，详见 <a href="/device/04-meters/07-lcr-fixture-compensation.html">LCR 夹具补偿</a></td></tr></tbody></table></div><h2 id="接触电阻-压力、镀层、污染与寿命" tabindex="-1">接触电阻：压力、镀层、污染与寿命 <a class="header-anchor" href="#接触电阻-压力、镀层、污染与寿命" aria-label="Permalink to &quot;接触电阻：压力、镀层、污染与寿命&quot;">​</a></h2><p> 两个金属表面在宏观上“压在一起”，微观上只有少量微凸点真正接触。电流线在接触点附近收缩，产生收缩电阻（constriction resistance）；表面氧化层、吸附水膜、助焊剂残留和灰尘还会形成膜电阻。对洁净的弹性接触，常用 Holm 模型估算：接触半径 <code>a = sqrt(F / (π·H))</code>，单个接触的收缩电阻 <code>R_c ≈ ρ / (2a)</code>，其中 F 为法向力、H 为较软材料的硬度、ρ 为电阻率。这个模型忽略了膜层与实际粗糙度，但足以解释“为什么压力、硬度和镀层会改变几毫欧”的量级。 </p><pre><code>【Holm 收缩电阻的量级估算（示意）】
a = sqrt(F / (π·H))          F: 单个接触点的法向力 (N)
R_c ≈ ρ / (2a)               ρ: 接触材料电阻率 (Ω·m)，金约 2.4e−8，铜约 1.7e−8，锡约 1.1e−7

例 1：F = 0.5 N，H = 0.3 GPa（软金镀层），a ≈ 23.0 µm，R_c ≈ 0.52 mΩ/点。
       两线测量四个接触点串联（force/sense 各两个）→ 约 2.1 mΩ，已是 1 mΩ DUT 的 2 倍。
例 2：F = 0.5 N，H = 1.0 GPa（硬镍/硬金），a ≈ 12.6 µm，R_c ≈ 0.95 mΩ/点。
       接触点越多、力越小，串联接触电阻越大；四线只让 force 的接触压降不进入读数，
       sense 接触本身在电压表高阻回路中，电流极小，其压降可忽略，但膜层与热电势仍在。

失效边界：H 与 ρ 随材料/镀层/温度变化；氧化膜、污染、微动磨损、焊锡蠕变不服从 Holm 模型；
          实际夹具应通过“短路条 / 已知电阻 / 循环寿命”实测，而不是只靠算。</code></pre><p> 经验上，干净的金镀层弹簧探针在额定压力下接触电阻通常在几毫欧到几十毫欧；锡镀层、焊锡或鳄鱼夹更容易因氧化、助焊剂和微动而升到几十到几百毫欧，且会随插拔次数漂移。硬金（掺钴/镍）比软金耐磨、适合高循环寿命；镍底层可阻挡铜扩散，但镍本身接触电阻与热电势需评估；银的导电好但易硫化；铍铜弹簧力保持好，但表面处理决定实际表现。对于产线夹具，还要考虑探针行程、针尖形状（尖头穿透氧化层、爪形/冠形多触点并联）、法向力一致性与污染。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常见接触界面与接触电阻量级（经验范围，受压力、表面状态、镀层厚度、循环次数与测量电流影响；不得当作任何具体连接器的保证值）</caption><thead><tr><th>接触界面 / 状态</th><th>单个接触的典型量级</th><th>主要影响因素</th><th>适用与注意</th></tr></thead><tbody><tr><td>干净硬金 pogo 针 + 镀金焊盘</td><td>约 1–20 mΩ</td><td>针尖形状、压力、循环次数、焊盘洁净度</td><td>产线 ICT/FCT 常用；需定义清洁周期与针压</td></tr><tr><td>软金 pogo + 镀锡焊盘</td><td>约 5–50 mΩ</td><td>锡氧化、助焊剂残留、压力</td><td>第一次扎能破膜，多次后孔壁污染会上升</td></tr><tr><td>镀锡端子 / 排针</td><td>约 10–100 mΩ</td><td>氧化、微动、插拔次数</td><td>不适合作为 1 mΩ 级四线接点；需定期清洁/更换</td></tr><tr><td>鳄鱼夹 / 鳄鱼夹夹导线</td><td>约 20–500 mΩ，且不稳定</td><td>夹持面积、镀层、线径、氧化</td><td>只适合教学或 &gt;1 Ω 粗测；低阻测量不要用</td></tr><tr><td>氧化/污染/有助焊剂残留的探针</td><td>数百 mΩ 至数 Ω</td><td>膜电阻、油污、灰尘</td><td>常见于长期未清洁的夹具；会出现“换表也测不准”</td></tr><tr><td>螺丝压接端子 / 电池极柱</td><td>约 5–50 mΩ（压接良好时）</td><td>扭矩、面积、氧化、镀层</td><td>四线取样应靠极柱根部或专用 sampling tab；不要夹在充放电电缆侧</td></tr></tbody></table></div><p> 接触电阻不是常数。它随探针压力增大而减小，随氧化、污染和微动磨损而增大；弹簧在高温下会松弛，探针在焊盘上反复扎会产生凹坑和金属转移，助焊剂残留会吸潮并腐蚀。一个常见设计是“每次测试前用已知 1 Ω 或 10 Ω 标准电阻做夹具自检”，用读数漂移而不是时间表来判断是否该清洁或换针。对于 1 mΩ 级分流器，2 mΩ 的接触变化就是 200% 误差；因此夹具自检必须覆盖“零位/短路条 + 已知低阻 + 重复性”三项，而不是只测一次高阻标准。 </p><h2 id="热电势-低阻测量里最容易被忽略的-μv-级误差" tabindex="-1">热电势：低阻测量里最容易被忽略的 µV 级误差 <a class="header-anchor" href="#热电势-低阻测量里最容易被忽略的-μv-级误差" aria-label="Permalink to &quot;热电势：低阻测量里最容易被忽略的 µV 级误差&quot;">​</a></h2><p> 不同金属接触处存在接触电位差，且其值随温度变化，形成与塞贝克效应同源的热电势。热电偶就是利用这一点；在低阻测量中，它却是噪声：当夹具的两个接点处于不同温度（手靠近、风扇吹、电流加热、空调直吹、不同材料引线），回路中会出现 µV 到几十 µV 的直流偏置。100 mA 下 1 mΩ 的信号只有 100 µV，20 µV 的热电势就是 20% 误差；10 mA 下更是 200%。 </p><p><strong>测试方法。</strong> 第一步，关掉激励电流，读电压表：如果读数不是零，而是 15–30 µV，看到的就是回路热电势与仪表失调之和。第二步，通正向电流读 V+，再反向电流读 V−；若热电势在两次读数间不变，则 <code>(V+ − V−)/2 = I·R</code> 可以把它抵消。第三步，若温度仍在漂移，反向法会留下残差：例如两次读数间热电势变了 2 µV，残差约 1 µV。第四步，用交流激励（如 1 kHz）和锁相/同步检测可避开直流热电势，但要注意引线电感、杂散电容与被测件的频率响应，这属于 LCR 的范畴。 </p><pre><code>【热电势与激励电流的取舍】
读数： V+ = +I·R + E_th + V_off + v_n
      V− = −I·R + E_th + V_off − v_n
反向平均： (V+ − V−)/2 = I·R        （假设 E_th 在两次测量间不变）
未反向误差： (E_th + V_off)/(I·R)

例：R = 1 mΩ，E_th = 20 µV
  I = 10 mA  → 信号 10 µV，未反向读数 3.0 mΩ（+200%）；反向平均 1.0 mΩ
  I = 100 mA → 信号 100 µV，未反向读数 1.2 mΩ（+20%）；反向平均 1.0 mΩ
  I = 1 A    → 信号 1 mV，未反向读数 1.02 mΩ（+2%）；反向平均 1.0 mΩ
自热：P = I²·R；1 mΩ 上 1 A → 1 mW；10 A → 100 mW；100 A → 10 W
      若 DUT 温升 ΔT，则 ΔR ≈ R·α·ΔT（α 为电阻温度系数，按材料/器件手册）。
噪声/分辨力：1 µV / 100 mA = 0.01 mΩ；1 µV / 10 mA = 0.1 mΩ。
注意：电流增大会增加自热和电感效应，不能无限加；脉冲测量需定义脉宽/占空比与热修正。</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · 1 mΩ 分流器在 100 mA 激励下的误差源分解（构造算例；E_th = 20 µV、单根引线 0.2 Ω、单点接触 5 mΩ、电压噪声 1 µV）</caption><thead><tr><th>误差/贡献项</th><th>数值</th><th>折算到电阻</th><th>是否被四线消除</th><th>是否被反向平均消除</th></tr></thead><tbody><tr><td>DUT 本身</td><td>1 mΩ × 100 mA = 100 µV</td><td>1.000 mΩ</td><td>—（被测对象）</td><td>—</td></tr><tr><td>force 引线与接触（两线）</td><td>2×0.20 Ω + 2×5 mΩ → 410 mV</td><td>410 mΩ</td><td>是（四线）</td><td>否</td></tr><tr><td>sense 引线与接触</td><td>电压表几乎无电流</td><td>≈0</td><td>—（四线设计）</td><td>—</td></tr><tr><td>热电势</td><td>约 20 µV</td><td>0.20 mΩ</td><td>否</td><td>是（恒定部分）</td></tr><tr><td>电压噪声/分辨力</td><td>1 µV</td><td>0.010 mΩ</td><td>否</td><td>部分（平均可降）</td></tr><tr><td>仪表失调</td><td>典型 1–5 µV</td><td>0.01–0.05 mΩ</td><td>否</td><td>是（若稳定）</td></tr><tr><td>DUT 自热</td><td>100 mA、1 mΩ → 10 µW</td><td>温升决定</td><td>否</td><td>否（需限流/脉冲）</td></tr></tbody></table></div><h2 id="可运行-demo-1-mω-分流器的两线-四线、正反向与接触电阻" tabindex="-1">可运行 Demo：1 mΩ 分流器的两线/四线、正反向与接触电阻 <a class="header-anchor" href="#可运行-demo-1-mω-分流器的两线-四线、正反向与接触电阻" aria-label="Permalink to &quot;可运行 Demo：1 mΩ 分流器的两线/四线、正反向与接触电阻&quot;">​</a></h2><p> 下面的 Python 脚本只用标准库，建立一个 1 mΩ 分流器模型：单根引线 0.20 Ω、单点接触 5 mΩ、电压表输入 10 MΩ、热电势 20 µV、电压噪声 1 µV。它分别计算 10 mA / 100 mA / 1 A 下的两线、四线、正向、反向平均读数，并用 Holm 模型估算软金与硬镍探针的接触电阻。它是<strong>计算演示</strong>，不是某台仪器的实测值；目的是让你在选激励电流和夹具材料前，先看清各项量级。 </p><pre><code># demo_kelvin.py — 两线/四线、接触电阻与热电势，纯标准库可运行
import math

R_DUT = 0.001                # 1 mΩ 分流器
R_LEAD = 0.20                # 单根引线 200 mΩ
R_CONTACT = 0.005            # 单个接触点 5 mΩ（氧化/污染时可能大得多）
R_METER = 10e6               # DMM 输入 10 MΩ
E_TH = 20e-6                 # 回路热电势 20 µV（约 1 °C 的 Cu–CuNi 接点）
NOISE = 1e-6                 # 电压噪声/分辨力 1 µV

def read(current, four_wire=False):
    if four_wire:
        r_total = R_DUT          # sense 线几乎无电流，引线与接触压降可忽略
    else:
        r_total = R_DUT + 2 * R_LEAD + 2 * R_CONTACT
    return current * r_total + E_TH

for i_a in (0.010, 0.100, 1.000):
    v2p = read(+i_a)
    v2n = read(-i_a)
    v4p = read(+i_a, four_wire=True)
    v4n = read(-i_a, four_wire=True)
    r2 = v2p / i_a
    r4 = v4p / i_a
    r4_rev = (v4p - v4n) / (2 * i_a)
    r2_rev = (v2p - v2n) / (2 * i_a)
    print(f&quot;I={i_a*1e3:6.1f} mA | 2W={r2*1e3:8.3f} mΩ, 4W={r4*1e3:8.3f} mΩ | &quot;
          f&quot;2W-rev={r2_rev*1e3:8.3f} mΩ, 4W-rev={r4_rev*1e3:8.3f} mΩ&quot;)
    print(f&quot;          V4+={v4p*1e6:8.2f} uV, V4-={v4n*1e6:8.2f} uV, &quot;
          f&quot;noise/I={NOISE/i_a*1e3:.3f} mΩ&quot;)

# 热电势单独测量：电流为零时，电压表读数就是 EMF（假设无其他失调）
print(f&quot;zero-current 4W offset = {E_TH*1e6:.1f} uV -&gt; {E_TH/0.1*1e3:.2f} mΩ apparent @ 0.1 A&quot;)

# Holm 收缩电阻估算：Rc ≈ ρ/(2a), a = sqrt(F/(π·H))
def holm(force_n, hardness_pa, rho=2.4e-8):
    a = math.sqrt(force_n / (math.pi * hardness_pa))
    return a, rho / (2 * a)

for name, h in ((&quot;soft gold 0.3 GPa&quot;, 0.3e9), (&quot;hard Ni 1.0 GPa&quot;, 1.0e9)):
    a, rc = holm(0.5, h)
    print(f&quot;Holm {name}: a={a*1e6:.1f} um, Rc={rc*1e3:.3f} mΩ/contact, &quot;
          f&quot;4 contacts in 2W={4*rc*1e3:.3f} mΩ&quot;)

# 自热：DUT 上的功耗
for i_a in (0.1, 1.0):
    print(f&quot;self-heat DUT @ {i_a} A: P={i_a*i_a*R_DUT*1e3:.3f} mW&quot;)</code></pre><p> 运行命令：<code>python demo_kelvin.py</code>。Python 3.12 实际输出如下；换成你自己的分流器与夹具时，只需替换 <code>R_DUT</code>、<code>R_LEAD</code>、<code>R_CONTACT</code>、<code>E_TH</code> 与激励电流。 </p><pre><code>I=  10.0 mA | 2W= 413.000 mΩ, 4W=   3.000 mΩ | 2W-rev= 411.000 mΩ, 4W-rev=   1.000 mΩ
          V4+=   30.00 uV, V4-=   10.00 uV, noise/I=0.100 mΩ
I= 100.0 mA | 2W= 411.200 mΩ, 4W=   1.200 mΩ | 2W-rev= 411.000 mΩ, 4W-rev=   1.000 mΩ
          V4+=  120.00 uV, V4-=  -80.00 uV, noise/I=0.010 mΩ
I=1000.0 mA | 2W= 411.020 mΩ, 4W=   1.020 mΩ | 2W-rev= 411.000 mΩ, 4W-rev=   1.000 mΩ
          V4+= 1020.00 uV, V4-= -980.00 uV, noise/I=0.001 mΩ
zero-current 4W offset = 20.0 uV -&gt; 0.20 mΩ apparent @ 0.1 A
Holm soft gold 0.3 GPa: a=23.0 um, Rc=0.521 mΩ/contact, 4 contacts in 2W=2.084 mΩ
Holm hard Ni 1.0 GPa: a=12.6 um, Rc=0.951 mΩ/contact, 4 contacts in 2W=3.805 mΩ
self-heat DUT @ 0.1 A: P=0.010 mW
self-heat DUT @ 1.0 A: P=1.000 mW</code></pre><p><strong>如何验证。</strong> ① 把 <code>E_TH</code> 改为 0，四线正向读数应回到 1.000 mΩ；再把 <code>R_CONTACT</code> 改为 0，两线读数应变成 401 mΩ（只剩 2×0.20 Ω 引线），说明四线消掉的是引线与接触的串联压降。② 把电流改成 10 mA，四线反向平均仍是 1.000 mΩ，但噪声项变成 0.100 mΩ，说明电流太小会让分辨力与热电势占主导。③ 反向平均后 <code>2W-rev</code> 仍是 411 mΩ，说明反向只消热电势、不消引线；这是区分“接法问题”和“热电势问题”的关键实验。④ 改变 <code>t</code>（温度）或给 <code>E_TH</code> 加漂移，可以观察两次读数间热电势变化留下的残差。 </p><div class="callout note"><div class="callout-title">Demo 与真实四线表的差别</div><p>真实四线欧姆档内部会切换电流方向、做偏移补偿、自动选量程，并在读数中扣除仪表内部失调；不同表在“低阻档”的激励电流、最大允许 sense 电阻、开路电压与稳定时间上都不同。上面的脚本把仪表理想化，只保留 DUT、引线、接触与热电势，用来解释各项的相对大小；不要把输出当成某型号 DMM 的校准结果。真实验收必须接入实际夹具，用短路条、已知 1 Ω/10 Ω 电阻与反向电流实验确认。</p></div><h2 id="夹具设计-从探针到四线端子" tabindex="-1">夹具设计：从探针到四线端子 <a class="header-anchor" href="#夹具设计-从探针到四线端子" aria-label="Permalink to &quot;夹具设计：从探针到四线端子&quot;">​</a></h2><p> 夹具设计的第一原则是“先定义被测电阻的边界，再决定接点位置”。如果被测对象是 PCB 上的四端子分流器，接点就在器件的 voltage tap；如果是电池电芯，接点应在极柱根部；如果是线束端子，接点应在端子压接区与导线之间，而不是在插头外壳。接点一旦选错，后面再好的四线表也只能把错误量得更准。 </p><p> 第二原则是“force 与 sense 分开，且 sense 不受力/不发热”。常见做法包括：四线开尔文夹（两片独立簧片，各自接触 DUT）、双针 pogo（一针走电流、一针取电压）、四线测试座、以及带 separate sense pin 的电池测试座。要注意：两根针都压在同一焊盘上时，若焊盘/接触面本身有电阻，sense 仍会量到“force 接触点到 sense 接触点之间”的焊盘电阻；对于 1 mΩ 级 DUT，更好的做法是 sense 针直接落在专用电压焊盘上，或使用器件自带的开尔文端子。 </p><p> 第三原则是“热设计”。低阻测量的信号是 µV 级，热电势与温度漂移是主要敌人。夹具应尽量让 force 与 sense 接点处于同一温度：避免一只手捏着夹具测量、避免风扇直吹、避免大电流长时间通电后立刻读数；选用低热电势材料（铜、碲铜、金镀层；尽量避免铜—镍/铜—康铜等大热电势组合，除非有意做热电偶）；sense 线用同材质、等长、双绞或屏蔽，避免形成热电势回路；被测件与夹具可用导热块均温。若必须用大电流测极低阻，可使用短脉冲并记录脉宽、占空比与热修正。 </p><p> 第四原则是“夹具自检”。低阻夹具至少做三项检查：① 短路条（0 Ω 或铜排）测残余，四线系统应回到接近 0 的稳定值，若残余 1 mΩ 且随压力变化，说明探针/接触有问题；② 已知标准电阻（如 1 Ω、10 Ω、100 Ω）验证比例与量程；③ 重复夹持 10–30 次看读数分布，并对比清洁前后的变化。对于产线，还应做“夹具健康度”趋势：接触电阻均值、标准差、超限次数；把清洁/换针从“坏了再修”变成“按趋势维护”。 </p><p> 夹具的机械寿命同样属于测量系统。pogo 针的弹簧力会随循环衰减，针尖会磨损或堵塞，镀金层会被焊料污染；四线夹的簧片会变形，导致 force 与 sense 接触不同步；接线端子会氧化、松动。产线高节拍下，建议给探针定义压缩行程（例如额定行程的 2/3）、防过压结构、可更换针座与清洁周期；对电池这类软表面，还要限制探针压力与接触面积，避免压伤极柱或引入接触电阻变化。更多关于产测夹具的供电、通信与隔离，可参考 <a href="/device/08-automation-selection/06-test-automation-demo.html">自动测试台架 Demo</a> 与 <a href="/device/08-automation-selection/05-lab-workflow-safety.html">实验室流程与安全</a>。 </p><h2 id="失效反例-四线夹在了连接器上" tabindex="-1">失效反例：四线夹在了连接器上 <a class="header-anchor" href="#失效反例-四线夹在了连接器上" aria-label="Permalink to &quot;失效反例：四线夹在了连接器上&quot;">​</a></h2><p><strong>现象：</strong> 一块 10 A 电源板的分流器（1 mΩ，四端子）在产线上用四线夹具测试，读数集中在 2.4–2.8 mΩ，超出 1.2 mΩ 上限，整批被判不良；但把同一块板拿到实验室，用四线夹直接夹在分流器本体上，读数 1.02 mΩ。差异固定存在，且与板子批次无关。 </p><p><strong>根因：</strong> 产线夹具为了省事，把 force 与 sense 都压在连接器端子上；从连接器到分流器电压取样点之间还有约 12 mm 的铜箔走线、焊盘与过孔，等效约 1.5 mΩ。四线表本身没有错，它忠实量了“sense 接点之间的总电阻”，只是这个区间包含了不该测的走线。换句话说，夹具的参考面在连接器，而 DUT 的参考面在分流器，两者不是同一个面。 </p><p><strong>验证：</strong> 在夹具 sense 线的两个接点之间，用另一支四线表加短接片，或直接用毫欧表在板子上量“连接器焊盘—分流器取样点”的电阻；同时把实验室读数与产线读数相减，差值约 1.4–1.7 mΩ，与走线长度、铜厚和过孔数量一致。更简单的验证是：用一只 4 端子 1 Ω 标准电阻直接夹在夹具上，读数应接近 1 Ω；若标准电阻正常、只有板上分流器偏大，基本可排除仪表与接触问题，锁定走线区间。 </p><p><strong>对策：</strong> ① 把夹具 sense 针移到分流器的 voltage tap 焊盘，force 仍留在连接器或主电流端，使 sense 参考面与 DUT 定义面一致；若结构不允许，改用针床直接接触分流器焊盘；② 在 DFM 阶段把分流器尽量靠近连接器，或在 voltage tap 上留测试点，避免“可测性”在量产时才暴露；③ 在夹具验收里加一项“参考面验证”：用四线表测标准电阻与板级 0 Ω 短接，确认夹具读数 = DUT + 预期走线，而不是直接把夹具读数当 DUT；④ 若无法前移接点，明确在测试规格里扣除“夹具+走线”的固定偏移，但这个偏移会随温度、焊点与批次漂移，一般不推荐作为 1 mΩ 级方案。 </p><p> 另一个常见失效是“两线表 REL 归零后读数看起来正常”。<strong>现象</strong>：某产线用两线表，先把表笔短接 REL 归零，再测 1 mΩ，读数 1.2 mΩ，全部合格；但替换不同批次的表笔后读数变成 100 mΩ 以上。<strong>根因</strong>：REL 只消除归零瞬间的引线与接触电阻，表笔换批、压力变化、氧化、温度变化、热电势都重新出现。<strong>验证</strong>：在归零后压紧/松开表笔、换一个角度、换一只表笔、通反向电流，观察读数变化；再与四线测量对照。<strong>对策</strong>：1 mΩ 级不使用两线 REL 作为验收手段；若必须两线，需固定接线与压力、定期复零，并把“变化量”纳入不确定度，而不是只看单次读数。 </p><div class="callout warn"><div class="callout-title">安全边界：大电流激励与电池夹具</div><p>低阻测量常需要 1 A 甚至更高的激励电流。测前确认 DUT 的额定功率与温升、线缆与探针的载流能力、夹具接点的电流密度，避免探针熔化、焊盘起皮或分流器自热漂移；测量电池电芯内阻时，严禁短路电芯，必须使用带限流、保险丝与反接保护的专用夹具，并遵守电池测试的防爆/防火/通风要求。拆装带有储能电容或电池的 DUT 前先断电、放电；大电流回路的地线与探头地不得与市电地冲突。高压/大电流设备应由具备资质的人员按实验室安全规程操作。</p></div><h2 id="验收清单-低阻夹具上线前的核对项" tabindex="-1">验收清单：低阻夹具上线前的核对项 <a class="header-anchor" href="#验收清单-低阻夹具上线前的核对项" aria-label="Permalink to &quot;验收清单：低阻夹具上线前的核对项&quot;">​</a></h2><ol class="steps"><li><b>定义 DUT 边界：</b>明确被测的是器件本体、焊点、线束端子还是整个回路；在图上标出电压定义面与 force/sense 接点。</li><li><b>接法：</b>1 mΩ 级优先四线；确认 sense 接点落在 DUT 根部或专用 tap，而不是连接器、走线末端或夹具壳体。</li><li><b>接触系统：</b>记录探针型号、针尖、镀层、额定压力、压缩行程与实测接触电阻；避免鳄鱼夹、氧化锡端子作为最终测量接点。</li><li><b>激励电流：</b>按 <code>I·R</code> 与 <code>I²R</code> 同时核算信噪比与自热；用 10 mA / 100 mA / 1 A 三档检查读数是否一致、是否随电流/时间漂移。</li><li><b>热电势检查：</b>关电流读零位；记录 20–30 µV 量级偏置；做正反向平均；在夹具附近加热/吹风，看读数是否变化。</li><li><b>参考电阻验证：</b>用已知 1 Ω、10 Ω 与 0 Ω 短路条检查比例与残余；确认标准电阻的四线接法与夹具兼容。</li><li><b>重复性与寿命：</b>同一 DUT 重复夹持 10–30 次；做清洁前后对比；记录探针/夹具的循环次数并纳入维护。</li><li><b>边界与不确定度：</b>把 DUT 允差、夹具残余、热电势、噪声、自热与重复性写入不确定度预算；临界值按保护带复测。</li><li><b>安全与防护：</b>确认激励源限流、保险丝、反接/短路保护；大电流回路与电池夹具按安全规程接地、隔离、防误触。</li><li><b>追溯与版本：</b>夹具图纸、探针批次、清洁周期、校准记录与软件版本可追溯；换针/换线后必须复核。</li></ol><p> 低阻测量的一般误差理论见 <a href="/device/01-foundations/02-accuracy-uncertainty-calibration.html">准确度、不确定度与校准溯源</a>，测量报告如何给出结果与不确定度见 <a href="/device/01-foundations/05-measurement-uncertainty-report.html">测量不确定度与报告</a>；与之互补的温度测量与热电势来源见 <a href="/device/01-foundations/06-thermocouple-rtd.html">热电偶、热电阻与冷端补偿</a>。当夹具进入 LCR 频段、需要补偿残感与杂散电容时，转读 <a href="/device/04-meters/07-lcr-fixture-compensation.html">LCR 表夹具补偿与阻抗测量</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 四级标注：A（标准/规范原文、原厂数据手册）、B（原厂应用笔记/设计指南）、C（教材/手册）、D（工程经验）。截至 2026-12，具体 DMM 的四线欧姆档规格、激励电流、输入阻抗与热电势指标，以及探针/连接器的接触电阻与寿命，须以对应数据手册与实测为准。本页 Demo 输出由本机 Python 3.12 实际运行得到，属于计算演示，不是仪器实测；Holm 估算只用于解释量级。文中的“现场场景”和“失效反例”为构造案例，不对应具体客户或产品。 </p><ul><li><strong>（A 级）IEC 61010-1 / IEC 61010-2-030</strong>：测量设备的安全要求与测试/测量电路额定值；涉及市电、电池与大电流夹具的安全边界以此类标准及实验室规程为准。</li><li><strong>（A 级）主要 DMM 厂商（Keysight、Fluke、Keithley、Rohde &amp; Schwarz 等）的台式/手持万用表数据手册与编程手册</strong>：四线欧姆档的激励电流、最大 sense 电阻、输入阻抗、热电势/偏移指标与测量速度；具体数值以对应型号与版本为准。</li><li><strong>（B 级）Keithley（Tektronix）Low Level Measurements Handbook</strong> 及低阻测量应用笔记：热电势、接触电阻、四线测量、电流反转与 guard 的工程方法；本页的热电势/接触电阻框架参考此类资料。</li><li><strong>（B 级）Keysight、Fluke 等原厂低电阻测量/电池内阻测量应用文章</strong>：四线夹具、开尔文连接、脉冲电流与热电势处理。</li><li><strong>（C 级）R. Holm</strong>，<em>Electric Contacts: Theory and Application</em>（Springer）：收缩电阻、膜电阻与接触力学模型，是接触电阻估算的经典来源；本页公式为简化量级估算。</li><li><strong>（C 级）精密测量与电子测量教材</strong>：四线开尔文、电流反转、仪表输入阻抗与噪声基础。</li><li><strong>（D 级）工程经验</strong>：探针/镀层/清洁周期、夹具参考面、重复性验收与失效案例来自实验室和产线实践，需按具体产品、节拍与质量体系验证。</li></ul>`,46)])])}const _=e(o,[["render",r]]);export{h as __pageData,_ as default};
