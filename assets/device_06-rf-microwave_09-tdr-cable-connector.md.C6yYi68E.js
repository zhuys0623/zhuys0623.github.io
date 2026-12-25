import{_ as n,o as e,c as r,a6 as d}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"TDR 与线缆/连接器测试：阻抗不连续、故障定位与 S 参数","description":"从反射系数、往返时间与上升时间讲起，算清 TDR 的空间分辨率与表观阻抗，用可运行 Python 从 S11 合成 TDR 定位 40 Ω 压扁段、1.5 pF 连接器与 60 Ω 压接段，并与 VNA 互相校验。","frontmatter":{"title":"TDR 与线缆/连接器测试：阻抗不连续、故障定位与 S 参数","description":"从反射系数、往返时间与上升时间讲起，算清 TDR 的空间分辨率与表观阻抗，用可运行 Python 从 S11 合成 TDR 定位 40 Ω 压扁段、1.5 pF 连接器与 60 Ω 压接段，并与 VNA 互相校验。","outline":[2,3]},"headers":[],"relativePath":"device/06-rf-microwave/09-tdr-cable-connector.md","filePath":"device/06-rf-microwave/09-tdr-cable-connector.md","lastUpdated":1798114082000}'),a={name:"device/06-rf-microwave/09-tdr-cable-connector.md"};function o(m,t,s,i,p,l){return e(),r("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">设备 · 06 射频与微波 · TDR 与时域测试</div><h1>TDR 与线缆/连接器测试：阻抗不连续、故障定位与 S 参数</h1><p class="doc-lead"> 一条 1.2 m 的射频线缆，VNA 在 1 GHz 的回波损耗是 10 dB，看起来还能用；但 2 GHz 的 TDR 只在 0.8 m 处看到一个 38.6 Ω 的“小坑”，切到 8 GHz 才看清那是一个 1.5 pF 的连接器并联缺陷。TDR 的强项是定位，弱项是“看到的不一定是局部真实阻抗”；VNA 的强项是频域定量，弱项是不会直接告诉你故障在多远处。本文把两者接起来。先算清往返时间、带宽与波速，再决定切哪里、用什么仪器确认。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-RF-09</span><span class="chip">维度：06 · 射频与微波</span><span class="chip tone-brand">对象：TDR / TDT / 线缆与连接器 / VNA 时域</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住：TDR 看的是“反射系数随时间”，不是“局部电阻”</div><p>TDR（Time-Domain Reflectometry，时域反射）向线缆发射一个快速阶跃，测反射波随时间的变化；距离由往返时间 <code>d = v·t/2</code> 换算，表观阻抗由 <code>Z = Z0·(1+ρ)/(1−ρ)</code> 得到。ρ 是反射系数，<code>ρ = (Z_L − Z0)/(Z_L + Z0)</code>。因此：容性并联缺陷表现为先降后回的“坑”，感性串联缺陷表现为“尖峰”，一段 40 Ω 的线表现为一段 40 Ω 的平台；而带宽不足时，窄坑会被抹平成一个“看起来像 40 Ω 的段”。定位之前先算清往返时间、波速与上升时间，否则切错位置比切不到更浪费。</p></div><p><strong>现场场景（构造案例）。</strong> 一台 1.2 m 的射频线束（两端连接器、中间一段同轴电缆）在 1 GHz 的插损与回波损耗都“尚可”，但装到设备上后，1.8 GHz 附近出现驻波恶化偶发。工程师先做 VNA，看到 1 GHz 回波损耗约 10 dB，找不到明显频点；再做 TDR。2 GHz 带宽下，TDR 在 0.50–0.56 m 读到约 40 Ω 的平台，在 0.80 m 读到 38.6 Ω 的“小坑”，在 1.00–1.06 m 读到约 59.4 Ω 的平台。他们按“0.80 m 处一段 38 Ω”去切开线缆，在 0.78–0.82 m 找不到异常；把带宽提高到 8 GHz 复测，0.80 m 处变成一个深达 20.3 Ω 的尖坑——那是一个连接器针脚对屏蔽层的 1.5 pF 并联缺陷。缺陷确实在 0.80 m，但 2 GHz 的上升时间（约 175 ps）把它的窄脉冲抹平了；0.50 m 的 40 Ω 段则是另一处压扁，1.00 m 的 60 Ω 段是压接不良。三个问题都定位到了，但若只看“回波损耗 10 dB”或只看 2 GHz TDR 的幅值，很容易把缺陷类型与位置搞错。 </p><p> TDR 与 VNA 是同一件事的两个视角：TDR 在时域直接看反射，直观、定位快，但受上升时间、波速与多次反射影响；VNA 在频域测 S 参数，幅度与相位定量准确、可做校准与时间门控，但需要变换或额外分析才能变成“故障在 0.8 m”。线缆损耗、连接器与焊接质量的基础见 <a href="/device/06-rf-microwave/04-rf-power-cables.html">射频线缆与连接器</a>；VNA 校准与参考面见 <a href="/device/06-rf-microwave/02-vna-calibration-measurement.html">VNA 校准与测量</a>；发射/接收系统与驻波的关系见 <a href="/device/06-rf-microwave/03-spectrum-analyzer.html">频谱分析仪</a>。 </p><h2 id="tdr-的物理-反射系数、往返时间与表观阻抗" tabindex="-1">TDR 的物理：反射系数、往返时间与表观阻抗 <a class="header-anchor" href="#tdr-的物理-反射系数、往返时间与表观阻抗" aria-label="Permalink to &quot;TDR 的物理：反射系数、往返时间与表观阻抗&quot;">​</a></h2><p> 当一个幅度为 V<sub>inc</sub> 的阶跃沿特性阻抗为 Z0 的线缆传播，遇到阻抗为 Z_L 的不连续点时，一部分能量继续传播，一部分反射回来。反射系数 ρ = (Z_L − Z0)/(Z_L + Z0)，反射波幅度为 ρ·V<sub>inc</sub>；开路时 ρ = +1，短路时 ρ = −1，匹配时 ρ = 0。TDR 端口把入射与反射叠加成端电压，再按“入射减反射”的关系反推出表观反射系数与表观阻抗。对理想、单次反射的阶跃，表观阻抗 Z<sub>app</sub> = Z0·(1+ρ)/(1−ρ)。 </p><pre><code>【TDR 的基本关系】
反射系数： ρ = (Z_L − Z0) / (Z_L + Z0)
反射波：   V_ref(t) = ρ · V_inc(t − t_d)
端电压：   V_port(t) = V_inc(t) + V_ref(t) = V_inc(t)·[1 + ρ(t)]      （单次反射）
表观阻抗： Z_app(t) = Z0 · [1 + ρ(t)] / [1 − ρ(t)]
  注意：这是“把当前反射系数代入无限长均匀线公式”得到的表观值；
        多次反射、损耗与有限上升时间会让它偏离真实的局部阻抗。

距离（往返）： t = 2d / v → d = v·t / 2
波速：         v = c / sqrt(εr_eff)       c ≈ 2.998e8 m/s
  实心 PTFE：εr≈2.1 → v≈0.69c ≈ 207 mm/ns；实心 PE：εr≈2.25 → v≈0.667c ≈ 200 mm/ns
  发泡介质：εr≈1.4–1.6 → v≈0.79–0.85c；PVC 等：εr≈3–4 → v≈0.5–0.58c（以线缆数据手册为准）

例（本页 Demo）：v = 2.0e8 m/s
  0.50 m 缺陷 → 往返 5.00 ns；0.80 m → 8.00 ns；1.00 m → 10.00 ns
  1.20 m 线缆末端 → 12.00 ns
若误用“单程时间 d = v·t”，同样的 t 会算成 2 倍距离；若 εr_eff 估错 10%，距离也错约 5%。</code></pre><p> “表观阻抗”四个字很重要。TDR 显示的 38.6 Ω 不是“局部电阻 38.6 Ω”，而是“当前时刻反射系数换算出来的等效阻抗”：一个 1.5 pF 的并联电容在高频下近似短路，会先产生负反射；随着电容充电，反射回到 0，因此 TDR 上是一个“坑”而不是一段持续的低阻抗。一段真实的 40 Ω 传输线则会在整个长度上持续产生负反射，TDR 上是一段平台。两者在低带宽下都可能被抹成“38 Ω 左右”，这正是现场容易误判的原因。判断类型要看形状、持续时间与带宽变化：带宽升高时，窄坑会变深、变窄；真实阻抗段的平台宽度由长度决定，不会随带宽消失。 </p><p> 另外要区分 TDR 与 TDT（Time-Domain Transmission，时域传输）：TDR 从同一端发与收，看反射，适合定位不连续与开路/短路；TDT 在另一端接收，看传输延迟与损耗。线缆的插入损耗、群延迟与色散通常结合 VNA 的 S21 或 TDT 评估；TDR 只能告诉你“反射发生在哪里、反射多强”，不能单独给出整条线的插损。对本页 1.2 m 线缆，如果只关心驻波与连接器，TDR 足够；如果要把 1.8 GHz 的插损恶化归因到介质损耗还是连接器，需要 VNA 的 S21 与材质/长度信息。 </p><h2 id="上升时间与空间分辨率-带宽决定能看多小" tabindex="-1">上升时间与空间分辨率：带宽决定能看多小 <a class="header-anchor" href="#上升时间与空间分辨率-带宽决定能看多小" aria-label="Permalink to &quot;上升时间与空间分辨率：带宽决定能看多小&quot;">​</a></h2><p> 任何 TDR 阶跃都有有限上升时间 t<sub>r</sub>；它把空间上相距很近的反射“卷积”成一个模糊的脉冲。若 TDR 系统的带宽为 BW，常用一阶近似 t<sub>r</sub> ≈ 0.35/BW（10–90% 上升时间；实际取决于滤波器形状与阶跃源）。TDR 的距离分辨率通常写为 Δz ≈ v·t<sub>r</sub>/2；对 v = 2e8 m/s，1 GHz 带宽对应约 350 ps 上升时间、约 35 mm 分辨率；8 GHz 对应约 44 ps、约 4.4 mm。要把 1.5 pF 的并联电容（其反射脉冲的时间尺度约 Z0·C/2 = 37.5 ps）看清，2 GHz 的 175 ps 上升时间显然不够，8 GHz 才接近。 </p><div class="table-wrap"><table class="data"><caption>表 1 · TDR 带宽、上升时间与空间分辨率（按 t<sub>r</sub> ≈ 0.35/BW、Δz ≈ v·t<sub>r</sub>/2、v = 2e8 m/s 估算；实际分辨率与波形形状、窗口/滤波、损耗与信噪比有关）</caption><thead><tr><th>TDR 带宽</th><th>近似上升时间</th><th>距离分辨率 Δz</th><th>可分辨的典型缺陷</th><th>注意事项</th></tr></thead><tbody><tr><td>1 GHz</td><td>约 350 ps</td><td>约 35 mm</td><td>粗略看断线、开路、大段阻抗异常</td><td>连接器/焊点级缺陷被抹平；只能定位到厘米级</td></tr><tr><td>2 GHz</td><td>约 175 ps</td><td>约 17.5 mm</td><td>60 mm 的压扁段、明显压接不良</td><td>1.5 pF 级并联缺陷显示成“浅坑”，易误判为小阻抗段</td></tr><tr><td>4 GHz</td><td>约 88 ps</td><td>约 8.8 mm</td><td>小连接器、过孔、短的阻抗段</td><td>需更短的测试引线与良好校准；损耗影响上升沿</td></tr><tr><td>8 GHz</td><td>约 44 ps</td><td>约 4.4 mm</td><td>1–2 pF 连接器/焊盘、小段压伤</td><td>线缆越长损耗越大；launch 与参考面必须校准；夹具影响显著</td></tr><tr><td>18 GHz+</td><td>约 19 ps</td><td>约 1.9 mm</td><td>芯片封装/高速连接器级不连续</td><td>对测试夹具、校准件、连接器扭矩与清洁度要求很高</td></tr></tbody></table></div><p> 分辨率不是越高越好。高带宽意味着更短的上升时间、更丰富的线缆数据，也意味着 TDR 对测试引线、连接器、弯折与夹具更敏感；如果线缆本身有 1.2 m，高频损耗会消耗掉一部分上升时间，远端缺陷的边沿会变缓，分辨率并非全线段一致。实际工作中先问“我要定位到多近、分辨多大的缺陷”，再选带宽：定位到 2 cm、找压扁段，2 GHz 常够；要区分 1 pF 级连接器缺陷，至少 6–8 GHz，且要用校准过的 launch 与参考面。 </p><h2 id="常见不连续的-tdr-指纹" tabindex="-1">常见不连续的 TDR 指纹 <a class="header-anchor" href="#常见不连续的-tdr-指纹" aria-label="Permalink to &quot;常见不连续的 TDR 指纹&quot;">​</a></h2><p> TDR 的形状比单个数字更有信息量：真实阻抗段是“平台”，并联电容是“先下后上的坑”，串联电感是“先上后下的尖峰”，开路/短路是“长平台/下限”，损耗与受潮则表现为沿线的缓慢下垂与回波变缓。但要注意，有限带宽与多次反射会改变形状：一个并联电容在低带宽下可能看起来像一段低阻抗；开路末端的多重反射会在前面叠加“假的”台阶。判断时要结合“换带宽复测、换端接复测（开路 vs 匹配负载）、VNA 时域门控”三种手段。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常见线缆/连接器缺陷的 TDR 指纹与判断边界（以 50 Ω 系统、阶跃 TDR 为例；实际形状取决于缺陷位置、带宽、长度与多次反射）</caption><thead><tr><th>缺陷 / 不连续</th><th>反射系数符号</th><th>TDR 形状</th><th>解释</th><th>如何区分 / 验证</th></tr></thead><tbody><tr><td>开路（断线、连接器未插紧）</td><td>ρ → +1</td><td>向上阶跃到很高阻抗（常到显示上限）</td><td>末端或断点之后无电流；多次反射叠加</td><td>换匹配负载复测；断点位置随“末端开路”消失；时域门控</td></tr><tr><td>短路（针脚碰屏蔽/压伤）</td><td>ρ → −1</td><td>向下阶跃到接近 0 Ω</td><td>阻抗突然极低</td><td>查是否持续到末端；VNA 的 S11 相位；断开 DUT 分段测</td></tr><tr><td>并联电容（连接器、焊盘、过孔）</td><td>短暂负反射后回 0</td><td>窄“坑”，带宽越高越深越窄</td><td>电容在高频近似短路，随后充电</td><td>换带宽看坑深；估 C ≈ Δt/(Z0) 量级；VNA 时域门控</td></tr><tr><td>串联电感（细线、长针、接地弹片）</td><td>短暂正反射后回 0</td><td>窄“尖峰”</td><td>电流突变受阻，随后建立</td><td>换带宽看峰高；检查连接器/焊接；TDT 延迟</td></tr><tr><td>一段低/高阻抗线（压扁、压接、切伤）</td><td>持续负/正</td><td>一段平台，宽度对应长度</td><td>Z_L 在一段长度内偏离 50 Ω</td><td>平台宽度不随带宽明显变化；换算阻抗与长度；切开确认</td></tr><tr><td>受潮/污染/介质变化</td><td>缓慢变化 + 损耗</td><td>沿线缓慢下垂、回波变缓、远端上升沿变差</td><td>分布损耗增大、有效介电常数变化</td><td>VNA 插损/相位随频率；烘干前后对比；时域门控</td></tr><tr><td>周期性/分布式不连续（编织、扭绞）</td><td>周期性小反射</td><td>等间隔小峰/纹波</td><td>结构本身或批次缺陷</td><td>FFT 看周期；与线缆结构参数比对；VNA 驻波周期</td></tr></tbody></table></div><p> 上表只给“典型指纹”。真实线缆上，一个连接器往往同时含并联电容与串联电感，TDR 形状会是“坑 + 尖峰”的组合；多个缺陷的反射会相互叠加，远端缺陷的多次反射还会回到近端，形成不在真实位置的“回波”。因此 TDR 的定位结果应与 VNA 的时域变换、时域门控、以及物理检查相互校验；对于 1.2 m 这样较短的线，末端开路时 12 ns 的回波只会在 12、24 ns… 重复出现，容易与真实缺陷混淆，建议在远端接匹配负载测“单向”的反射，或对末端加时域门。 </p><h2 id="tdr-与-vna-时域定位、频域定量与相互校验" tabindex="-1">TDR 与 VNA：时域定位、频域定量与相互校验 <a class="header-anchor" href="#tdr-与-vna-时域定位、频域定量与相互校验" aria-label="Permalink to &quot;TDR 与 VNA：时域定位、频域定量与相互校验&quot;">​</a></h2><p> VNA（Vector Network Analyzer，矢量网络分析仪）在频域测 S11、S21 的幅度与相位；对 S11 做逆傅里叶变换（IFFT）可得到时域反射响应，再乘窗、做门控，就能在时域里“去掉”夹具或末端反射，只看感兴趣区段。VNA 的优势是校准后定量准确、可同时看插损、回波与相位，并能用时间门控把连接器/夹具从 DUT 中分离；局限是需要校准、参考面定义清楚，频域带宽与窗函数会决定时域分辨率，且时域变换不是“自动定位”，仍需波速与传播模型。 </p><p> TDR 的优势是直观：一台 TDR/采样示波器接上线就能看到“哪里不对”，不需要先做完整 S 参数校准；但 TDR 的幅度精度受 launch、阶跃源与采样头影响，对“局部真实阻抗”的还原需要知道多次反射与损耗。实践中常见组合是：用 TDR 快速定位与筛选，用 VNA 在目标频段确认回波/插损并做时域门控；或者反过来，用 VNA 扫频发现 1.8 GHz 的异常，再用 TDR 把异常点落到 0.80 m 的连接器上。两种结果若在“位置/阻抗量级”上不一致，先查波速、端口参考面、校准与端接条件，再怀疑被测件。 </p><div class="table-wrap"><table class="data"><caption>表 3 · TDR/TDT 与 VNA（含时域变换）的对比（用于选择测试手段与交叉校验；具体能力取决于仪器带宽、校准件与软件）</caption><thead><tr><th>维度</th><th>TDR / TDT（采样示波器或 TDR 模块）</th><th>VNA（含时域变换/门控）</th></tr></thead><tbody><tr><td>测量量</td><td>时域反射/传输波形，换算成 ρ(t)、Z_app(t)、延迟</td><td>S11/S21 等 S 参数（幅度+相位），可变换为时域响应</td></tr><tr><td>强项</td><td>快速定位断点、短路、阻抗段；直观；单端即可</td><td>频域定量、插损/回波/相位；校准后精度高；时域门控可去夹具</td></tr><tr><td>弱项</td><td>幅度与“真实局部 Z”需模型；多次反射叠加；带宽/上升时间限制</td><td>需要校准确认参考面；时域变换与窗函数会引入伪影；成本与操作复杂度高</td></tr><tr><td>分辨率</td><td>由上升时间/带宽决定；Δz ≈ v·t_r/2</td><td>由频率跨度与窗函数决定，时域分辨率与可用带宽同量级</td></tr><tr><td>典型用途</td><td>线束故障定位、连接器/压接排查、开路/短路快速判断</td><td>目标频段回波/插损验收、连接器/夹具去嵌、S 参数建模</td></tr><tr><td>共同前提</td><td>已知或假设波速 v；参考面清楚；端接条件明确（开路/匹配）</td><td>校准到参考面；确定带宽、窗函数、门控范围；避免把真实缺陷门掉</td></tr></tbody></table></div><h2 id="可运行-demo-从-s11-合成-tdr-定位三处缺陷" tabindex="-1">可运行 Demo：从 S11 合成 TDR，定位三处缺陷 <a class="header-anchor" href="#可运行-demo-从-s11-合成-tdr-定位三处缺陷" aria-label="Permalink to &quot;可运行 Demo：从 S11 合成 TDR，定位三处缺陷&quot;">​</a></h2><p> 下面的 Python 脚本（需要 numpy；本机 Python 3.12 + numpy 2.3 实测）用频域 ABCD 级联模型构造一条 1.2 m 线缆：0–0.50 m 为 50 Ω，0.50–0.56 m 压扁成 40 Ω，0.80 m 处并联 1.5 pF（连接器缺陷），1.00–1.06 m 压接成 60 Ω，远端接 50 Ω 匹配负载。它先算 S11(f)，再分别用 2 GHz 与 8 GHz 带宽的升余弦窗做 IFFT，累加得到反射阶跃 ρ(t)，换算表观阻抗 Z_app(z)。这是<strong>频域合成演示</strong>，不是实测；用它可以在没有 TDR 的情况下复算“带宽—分辨率—缺陷形状”的关系。 </p><pre><code># demo_tdr.py — 从 S11 合成 TDR：线缆中的 40 Ω/60 Ω 段与 1.5 pF 连接器
import numpy as np

V = 2.0e8                       # 单向传播速度 2e8 m/s（εr_eff ≈ 2.25）
Z0 = 50.0
N = 8192
DF = 2.5e6
f = np.arange(N // 2 + 1) * DF
w = 2 * np.pi * f

def tl(z0, length, v=V):        # 无损传输线 ABCD
    g = 1j * w / v
    ch, sh = np.cosh(g * length), np.sinh(g * length)
    return ch, z0 * sh, sh / z0, ch

def shunt_c(c):                 # 并联电容 ABCD
    return np.ones_like(w), np.zeros_like(w), 1j * w * c, np.ones_like(w)

def cascade(parts):             # 级联：M = M1 @ M2 @ ...
    A = np.ones_like(w); B = np.zeros_like(w)
    C = np.zeros_like(w); D = np.ones_like(w)
    for a, b, c, d in parts:
        A, B, C, D = A * a + B * c, A * b + B * d, C * a + D * c, C * b + D * d
    return A, B, C, D

parts = [
    tl(50, 0.50),             # 0.00–0.50 m 正常 50 Ω
    tl(40, 0.06),             # 0.50–0.56 m 压扁 → 40 Ω
    tl(50, 0.24),             # 0.56–0.80 m
    shunt_c(1.5e-12),         # 0.80 m 连接器处 1.5 pF 并联缺陷
    tl(50, 0.20),             # 0.80–1.00 m
    tl(60, 0.06),             # 1.00–1.06 m 压接不良 → 60 Ω
    tl(50, 0.14),             # 1.06–1.20 m
]
A, B, C, D = cascade(parts)
ZL = 50.0
Zin = (A * ZL + B) / (C * ZL + D)
S11 = (Zin - Z0) / (Zin + Z0)

t = np.arange(N) * (1.0 / (N * DF))
z = V * t / 2.0
dt = t[1] - t[0]

for fc in (2.0e9, 8.0e9):
    W = np.ones_like(f)
    lo = 0.8 * fc
    m = (f &gt; lo) &amp; (f &lt; fc)
    W[m] = 0.5 * (1 + np.cos(np.pi * (f[m] - lo) / (fc - lo)))
    W[f &gt;= fc] = 0
    h = np.fft.irfft(S11 * W, n=N)
    rho = np.cumsum(h)   # 离散 IFFT 的 h 已含 1/N 因子，累加即阶跃响应
    zapp = Z0 * (1 + rho) / (1 - rho)
    m02 = (z &gt; 0.52) &amp; (z &lt; 0.56)
    m08 = (z &gt; 0.74) &amp; (z &lt; 0.86)
    m10 = (z &gt; 1.01) &amp; (z &lt; 1.05)
    print(f&quot;BW={fc/1e9:.0f} GHz: rise~{0.35/fc*1e12:.0f} ps, &quot;
          f&quot;res~{V*0.35/(2*fc)*1e3:.1f} mm&quot;)
    print(f&quot;  0.50-0.56 m: mean Z={zapp[m02].mean():.1f} ohm&quot;)
    i = np.where(m08)[0][np.argmin(zapp[m08])]
    print(f&quot;  dip near 0.80 m: Zmin={zapp[i]:.1f} ohm at z={z[i]*1e3:.1f} mm&quot;)
    print(f&quot;  1.00-1.06 m: mean Z={zapp[m10].mean():.1f} ohm, &quot;
          f&quot;max={zapp[m10].max():.1f} at z={z[m10][np.argmax(zapp[m10])]*1e3:.1f} mm&quot;)
    rl = -20 * np.log10(abs(S11[np.argmin(abs(f - 1e9))]))
    print(f&quot;  return loss @1 GHz: {rl:.1f} dB&quot;)
    for zt in (0.40, 0.52, 0.80, 1.03):
        ii = np.argmin(abs(z - zt))
        print(f&quot;    z={z[ii]*1e3:6.1f} mm rho={rho[ii]:+.4f} Z={zapp[ii]:6.1f} ohm&quot;)

# 假设波速用错（0.66c vs 实际 2.0e8 m/s）的定位偏差
v_wrong = 0.66 * 3e8
for ztrue in (0.50, 0.80, 1.00):
    print(f&quot;true z={ztrue:.2f} m -&gt; if assume v={v_wrong:.2e}: &quot;
          f&quot;{ztrue * V / v_wrong:.3f} m&quot;)</code></pre><p> 运行命令：<code>python demo_tdr.py</code>（需 <code>pip install numpy</code>）。本机实际输出如下；由于脚本用理想无损线、无 launch 与噪声，数值比真实 TDR 干净，但“带宽越高、坑越深越窄”的趋势与位置换算与实测一致。 </p><pre><code>BW=2 GHz: rise~175 ps, res~17.5 mm
  0.50-0.56 m: mean Z=40.7 ohm
  dip near 0.80 m: Zmin=38.6 ohm at z=800.8 mm
  1.00-1.06 m: mean Z=59.4 ohm, max=60.8 at z=1035.2 mm
  return loss @1 GHz: 10.0 dB
    z= 400.4 mm rho=+0.0009 Z=  50.1 ohm
    z= 517.6 mm rho=-0.1194 Z=  39.3 ohm
    z= 800.8 mm rho=-0.1289 Z=  38.6 ohm
    z=1030.3 mm rho=+0.0960 Z=  60.6 ohm
BW=8 GHz: rise~44 ps, res~4.4 mm
  0.50-0.56 m: mean Z=40.3 ohm
  dip near 0.80 m: Zmin=20.3 ohm at z=800.8 mm
  1.00-1.06 m: mean Z=59.5 ohm, max=61.5 at z=1049.8 mm
  return loss @1 GHz: 10.0 dB
    z= 400.4 mm rho=+0.0000 Z=  50.0 ohm
    z= 517.6 mm rho=-0.1139 Z=  39.8 ohm
    z= 800.8 mm rho=-0.4229 Z=  20.3 ohm
    z=1030.3 mm rho=+0.0927 Z=  60.2 ohm
true z=0.50 m -&gt; if assume v=1.98e+08: 0.505 m
true z=0.80 m -&gt; if assume v=1.98e+08: 0.808 m
true z=1.00 m -&gt; if assume v=1.98e+08: 1.010 m</code></pre><p><strong>怎么读这组结果。</strong> ① 2 GHz 下，0.50–0.56 m 的平台读 40.7 Ω，1.00–1.06 m 的平台读 59.4 Ω，位置与长度基本正确；但 0.80 m 处的 1.5 pF 只显示为 38.6 Ω 的浅坑，很容易被误当成“另一段 40 Ω”。② 8 GHz 下，同一处坑变成 20.3 Ω 的深坑，平台段仍分别读 40.3 Ω 与 59.5 Ω；说明位置没有变，变的是对窄脉冲的分辨能力。③ 1 GHz 的回波损耗只有 10.0 dB（|S11| ≈ 0.316），单看这个数很难判断是三处缺陷叠加；TDR 把空间信息展开了。④ 若把波速估成 0.66c（1.98e8 m/s），0.80 m 会显示为 0.808 m、1.00 m 显示为 1.010 m——误差约 1%，这是 1% 波速误差带来的；若 εr_eff 估错 10%，误差约 5%。 </p><p><strong>如何验证。</strong> 把 0.80 m 的 <code>shunt_c(1.5e-12)</code> 改成 0，8 GHz 的深坑应消失，2 GHz 的 38.6 Ω 也会回到接近 50 Ω；把 40 Ω 段长度从 0.06 改 0.03 m，2 GHz 下的平台应明显变窄、变浅，而 8 GHz 仍能分辨——这是“分辨率”的直接实验。把 <code>fc</code> 从 8 GHz 降到 1 GHz，看两个平台是否被抹平；把 <code>V</code> 改为 2.2e8，所有位置按比例移动（0.80 → 0.88 m，如果仍按 2e8 换算则会显示 0.88 m？注意：脚本用同一 V 做正反换算，改变 V 会改变波速与显示位置的关系，需同时改“假设波速”）。最后，将 <code>ZL</code> 改为开路的 1e6 Ω 或短路的 0 Ω，观察末端反射与多次反射。 </p><div class="callout note"><div class="callout-title">Demo 的边界：理想无损线，不是实测 TDR</div><p>本 Demo 没有线缆损耗、色散、launch、连接器实际 R/L/C 分布、TDR 噪声、采样头带宽与多次反射建模；远端接的是 50 Ω 匹配负载，所以没有末端回波。真实 TDR 的 TDR 阻抗刻度还受阶跃源、端口阻抗与校准影响。它适合验证“距离—波速—上升时间—缺陷形状”的关系，不能替代对实际线缆的测试；真实测量应先校准/归一化，并用 VNA 的 S 参数与插损做交叉验证。</p></div><h2 id="失效反例-2-ghz-下-38-ω-的一段-其实是一颗-1-5-pf-的连接器" tabindex="-1">失效反例：2 GHz 下“38 Ω 的一段”，其实是一颗 1.5 pF 的连接器 <a class="header-anchor" href="#失效反例-2-ghz-下-38-ω-的一段-其实是一颗-1-5-pf-的连接器" aria-label="Permalink to &quot;失效反例：2 GHz 下“38 Ω 的一段”，其实是一颗 1.5 pF 的连接器&quot;">​</a></h2><p><strong>现象：</strong> 1.2 m 射频线束在 1.8 GHz 附近驻波偶发恶化；2 GHz TDR 在 0.80 m 处读到 38.6 Ω 的浅坑，0.50–0.56 m 也有 40 Ω 平台。工程师按“0.80 m 处的 38 Ω 压扁”切开 0.78–0.82 m，未发现压伤；更换一段同轴线后，0.80 m 的坑仍在，0.50 m 的平台消失了一部分。再看回波损耗：1 GHz 为 10 dB，2 GHz 附近降到约 7 dB。 </p><p><strong>根因：</strong> 0.80 m 处并不是一段 38 Ω 的线，而是连接器针脚对屏蔽层的 1.5 pF 并联电容；在 2 GHz 下它产生的反射脉冲宽度（约 Z0·C/2 ≈ 37.5 ps）远小于 TDR 的上升时间（约 175 ps），被卷积成一个浅坑。38.6 Ω 这个表观值只说明“该处反射系数约 −0.13”，不等于局部电阻；用 8 GHz TDR 复测，同一个位置读到 20.3 Ω 的深坑，且坑的宽度没有随带宽增加而变成平台，从而确认是容性缺陷。0.50 m 的 40 Ω 平台在 2 GHz 与 8 GHz 下都保持约 6 cm 宽，才是真正的压扁段。 </p><p><strong>验证：</strong> ① 换带宽（2 GHz → 8 GHz）复测：窄坑变深、变窄，平台基本不变；② 换端接（远端开路 vs 50 Ω 匹配）：排除末端多次反射；③ 用 VNA 做时域变换并按位置门控，只看 0.75–0.85 m，看 S11 的实部/虚部与等效串联电容；④ 检查连接器扭矩、针脚、焊点与压接；⑤ 把线缆弯折/固定后复测，若坑的位置与深度随机械应力变化，说明是接触/压接问题而非介质压伤。 </p><p><strong>对策：</strong> ① 先按“带宽/分辨率”和“波速”换算出“能分辨多宽、位置误差多大”，再决定切哪里；② 不要把 2 GHz 的浅坑直接解释成局部阻抗值；形状与带宽响应比单个读数更可靠；③ 对连接器缺陷用 6–8 GHz 以上 TDR 或 VNA 时域门控确认，必要时在 0.80 m 附近做 X 射线/切开/替换验证；④ 把参考面、端接条件、波速（εr_eff）、带宽、窗口与校准写入记录；⑤ 对 1.2 m 线束，末端接匹配负载再测，避免 12 ns 末端回波与中间缺陷叠加；⑥ 若用 VNA，确认校准到 launch 参考面、时域窗与门控没有把真实缺陷一起“门掉”。 </p><p> 另一个典型错误是“忘记往返”。<strong>现象：</strong> TDR 在 8 ns 看到缺陷，工程师按 2e8 m/s 直接算成 1.6 m，但线缆只有 1.2 m；<strong>根因：</strong> 用了单程距离公式 d = v·t，而 t 是往返时间；<strong>验证：</strong> 已知线长的开路末端应在 t = 2L/v 处出现，若按 d = v·t 算会得到 2L；用已知长度线缆校准波速即可；<strong>对策：</strong> 统一使用 d = v·t/2；在测试记录里写清“往返时间/单程距离”的定义，并用已知长度线缆或开路末端验证波速。若已知线长与实际读数相差 5%，优先检查 εr_eff 或线缆结构，而不是直接修改缺陷位置。 </p><div class="callout warn"><div class="callout-title">安全边界：被测线缆可能带电、带信号与带静电</div><p>TDR/VNA 的测试信号通常很小，但被测线缆可能连接到工作中的射频功放、天线、电源或带储能的设备；测量前必须断电、放电并确认无射频功率，避免把仪器端口暴露在发射功率下。不要对带电的电缆做 TDR；对可能带静电或雷击浪涌的线缆先接地放电。测试时注意连接器扭矩与插拔方向，避免损坏精密连接器；TDR 采样头与 VNA 端口有最大输入功率与直流耐压限制。高频/大功率系统（如基站、雷达、电台）的测量应按现场射频安全规程执行，必要时使用隔离/衰减器并确认端口额定值。</p></div><h2 id="验收与排查清单" tabindex="-1">验收与排查清单 <a class="header-anchor" href="#验收与排查清单" aria-label="Permalink to &quot;验收与排查清单&quot;">​</a></h2><ol class="steps"><li><b>确认被测对象：</b>线缆类型、特性阻抗、长度、介质与 εr_eff、两端连接器型号与扭矩要求；是单端还是差分（50 Ω 还是 100 Ω）；远端是开路、短路还是匹配。</li><li><b>选带宽：</b>按目标缺陷尺寸与定位精度估算上升时间与 Δz；2 GHz 看厘米级压扁/断线，8 GHz 看 pF 级连接器，18 GHz 看封装级；不要用低带宽判断小缺陷。</li><li><b>校准与参考面：</b>用已知短路/开路/匹配或校准件做归一化；确认 launch 与参考面；VNA 做完整校准并定义端口延伸；记录校准时间与温度。</li><li><b>端接条件：</b>远端接匹配负载以避免末端多次反射；若必须开路，先算出 2L/v 的末端回波，别把末端回波当缺陷；用换端接法验证。</li><li><b>波速与距离换算：</b>用 d = v·t/2；用已知长度线缆或开路末端验证 v；记录 εr_eff 的来源与误差；对差分线注意模式与有效介电常数。</li><li><b>看形状而非单点：</b>平台/窄坑/尖峰/缓降；换带宽复测，看“坑变深变窄”还是“平台不变”；换端接复测，排除多次反射。</li><li><b>VNA 交叉验证：</b>在目标频段看 S11/S21、回波损耗与插损；做时域变换与门控，只保留目标区段；确认门控没有把真实缺陷门掉；对比 TDR 的位置与阻抗量级。</li><li><b>物理核查：</b>检查连接器扭矩、针脚、焊点、压接、弯折、挤压与受潮；改动后复测，确认缺陷位置/形状与物理处理对应。</li><li><b>记录与复算：</b>保存原始 TDR/VNA 数据、校准、窗口/门控、参考面、波速、端接与测试日期；用脚本复算位置与分辨率；报告里写“表观阻抗/位置误差/不确定度”。</li><li><b>安全与保护：</b>确认线缆无带电/射频功率、无储能；测试端口在额定功率与耐压内；精密连接器用扭矩扳手；静电与浪涌防护按现场规程执行。</li></ol><p> 线缆、连接器与射频功率基础见 <a href="/device/06-rf-microwave/04-rf-power-cables.html">射频功率与线缆</a>；VNA 校准、SOLT/TRL 与参考面延伸见 <a href="/device/06-rf-microwave/02-vna-calibration-measurement.html">VNA 校准与测量</a>；如果被测对象是天线或整机 OTA，见 <a href="/device/06-rf-microwave/06-antenna-ota-measurement.html">天线与 OTA 测量</a>。线缆与连接器的机械装配、扭矩与镀层问题，也常与 <a href="/device/06-rf-microwave/04-rf-power-cables.html">射频线缆与连接器</a> 中的检查项重叠。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 四级标注：A（标准/规范原文、原厂数据手册）、B（原厂应用笔记/设计指南）、C（教材/手册）、D（工程经验）。截至 2026-12，TDR/VNA 的带宽、上升时间、校准方式、时间门控与分辨率会随仪器、探头与软件版本变化；线缆的 εr_eff、损耗与结构参数以厂商数据手册为准。本页 Demo 输出由本机 Python 3.12 + numpy 2.3 实际运行得到，使用理想无损线与构造参数，不是任何具体线缆或仪器的实测；文中的现场场景与失效反例为构造案例。 </p><ul><li><strong>（A 级）Keysight、Tektronix、Rohde &amp; Schwarz、Anritsu 等厂商的 TDR/采样示波器、VNA 数据手册与用户手册</strong>：带宽、上升时间、时域变换、时间门控、校准件与端口输入限制；具体以型号与版本为准。</li><li><strong>（A 级）IEC 61156 系列</strong>（数字通信用多芯及对称对/四芯电缆）与 <strong>IEC 61935-1</strong>（平衡通信布线测试）等线缆/布线标准，以及线缆厂商数据手册：特性阻抗、传播速度、衰减、回波损耗与测试条件；适用性按项目与标准版本确认。</li><li><strong>（B 级）Keysight</strong>，<em>Time Domain Analysis Using a Network Analyzer</em>（应用笔记）及 <strong>Tektronix</strong> 的 TDR 测量基础/应用文章：S 参数到时域变换、窗函数、时间门控、TDR 与 VNA 的差异。</li><li><strong>（B 级）Rohde &amp; Schwarz、Anritsu、Teledyne LeCroy 等厂商的 TDR/时域分析应用笔记</strong>：线缆与连接器故障定位、差分 TDR、校准与夹具去嵌。</li><li><strong>（C 级）E. Bogatin</strong>，<em>Signal and Power Integrity – Simplified</em>（Prentice Hall）；<strong>H. Johnson &amp; M. Graham</strong>，<em>High-Speed Digital Design</em>（Prentice Hall）；<strong>S. H. Hall &amp; H. L. Heck</strong>，<em>Advanced Signal Integrity for High-Speed Digital Designs</em>（Wiley）：传输线反射、TDR/TDT、带宽与上升时间、互连建模。</li><li><strong>（D 级）工程经验</strong>：2 GHz 与 8 GHz 对 1.5 pF 连接器缺陷的判读差异、往返时间/波速错误、端接与多次反射、时域门控误用等案例来自射频线缆测试实践，需按具体线缆、仪器与现场条件验证。</li></ul>`,42)])])}const D=n(a,[["render",o]]);export{h as __pageData,D as default};
