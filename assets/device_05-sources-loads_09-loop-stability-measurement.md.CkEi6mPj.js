import{_ as d,o as n,c as e,a6 as s}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"电源环路稳定性测量：网络分析仪、注入电阻与相位裕度","description":"从注入点、注入变压器与 Middlebrook 条件讲起，说明 R_inj、扫频幅度与最差工况如何改变 Bode 读数，给出 T(s) 到穿越频率、相位裕度的 Python 复算 Demo 与失效边界。","frontmatter":{"title":"电源环路稳定性测量：网络分析仪、注入电阻与相位裕度","description":"从注入点、注入变压器与 Middlebrook 条件讲起，说明 R_inj、扫频幅度与最差工况如何改变 Bode 读数，给出 T(s) 到穿越频率、相位裕度的 Python 复算 Demo 与失效边界。","outline":[2,3]},"headers":[],"relativePath":"device/05-sources-loads/09-loop-stability-measurement.md","filePath":"device/05-sources-loads/09-loop-stability-measurement.md","lastUpdated":1798101588000}'),o={name:"device/05-sources-loads/09-loop-stability-measurement.md"};function a(r,t,i,p,l,c){return n(),e("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">设备 · 05 信号源、电源与负载 · 环路稳定性测量</div><h1>电源环路稳定性测量：网络分析仪、注入电阻与相位裕度</h1><p class="doc-lead"> 用网络分析仪测开关电源环路，屏幕上一条 Bode 曲线看似客观，实际上注入点、注入电阻、注入幅度、探头接地与测试工况都会改写读数。同一台 5 V/6 A 降压器，用 10 kΩ 和 100 Ω 的注入电阻可以测出相差十几度的相位裕度；只测空载常温，又可能把真正的风险漏掉。本页按“测什么—怎么注入—怎么扫—怎么判”的顺序，讲清 T(s)、相位裕度与最差工况的关系，并给出可复算的模型与失效反例。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-SRC-09</span><span class="chip">维度：05 · 信号源、电源与负载</span><span class="chip tone-brand">对象：开关电源 / 环路分析 / 注入夹具</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、现场-同一台-5-v-6-a-降压器-pm-是-45°-还是-62°" tabindex="-1">一、现场：同一台 5 V/6 A 降压器，PM 是 45° 还是 62°？ <a class="header-anchor" href="#一、现场-同一台-5-v-6-a-降压器-pm-是-45°-还是-62°" aria-label="Permalink to &quot;一、现场：同一台 5 V/6 A 降压器，PM 是 45° 还是 62°？&quot;">​</a></h2><p> 一台 24 V 输入、5 V/6 A 输出的电压模式同步降压器，工程师 A 在空载、常温下用网络分析仪测环路，读得穿越频率约 10 kHz、相位裕度（Phase Margin，PM）约 60°；工程师 B 在另一套夹具上复测，读得穿越频率约 6 kHz、PM 约 45°。两人都用了同一台分析仪、同一块板、同一组负载，结论却完全相反：A 认为环路健康，B 认为需要加重补偿。最后核对发现，A 的注入电阻是 100 Ω，B 的注入电阻是 10 kΩ；而且两人都只测了空载与常温。 </p><p> 这个差异不是仪器坏了。注入电阻串在反馈环路里，它既产生被测的注入电压，也改变了环路原有的阻抗关系；10 kΩ 相对于反馈节点的输入阻抗已不能忽略，相当于在误差放大器输入端串入一个不小的电阻，测到的环路增益与相位自然偏离真实值。更关键的是，即使测得准，空载与常温也只是整个工作空间的一个点：输入电压、负载、温度、输出电容容差与工作模式（连续/断续导通）都会改变穿越频率和相位裕度。本页先建立 T(s) 与注入测量的关系，再讨论 R_inj、扫频设置、最差工况与验证方法。 </p><div class="callout key"><div class="callout-title">先记住三条</div><ul><li><strong>测的是环路增益 T(s)，不是“开环增益”</strong>：注入点要串在反馈路径上，读数来自 R<sub>inj</sub> 两侧电压之比；注入点不同，测到的对象不同。</li><li><strong>R<sub>inj</sub> 是夹具的一部分</strong>：它必须远小于注入点的等效阻抗；否则会把 PM、穿越频率一起改掉，还可能引入额外极点。</li><li><strong>PM 不是放行证书</strong>：要覆盖输入、负载、温度、电容与模式的最差组合，并用负载阶跃/输出阻抗做时域交叉验证。</li></ul></div><h2 id="二、环路增益与注入点-先把-测什么-说清" tabindex="-1">二、环路增益与注入点：先把“测什么”说清 <a class="header-anchor" href="#二、环路增益与注入点-先把-测什么-说清" aria-label="Permalink to &quot;二、环路增益与注入点：先把“测什么”说清&quot;">​</a></h2><p> 对负反馈系统，环路增益（loop gain）<code>T(s)</code> 是信号绕环路一圈的传递函数：从误差放大器输入出发，经补偿器、功率级、输出 LC 与负载，再经反馈分压回到误差放大器输入。<code>T(s)</code> 的幅值与相位决定闭环稳定性与动态响应；穿越频率（<code>|T| = 0 dB</code> 的频率）大致对应闭环带宽，相位裕度 <code>PM = 180° + ∠T(jω<sub>c</sub>)</code> 衡量穿越频率处离振荡还有多少相位余量，增益裕度（Gain Margin，GM）则是相位达到 −180° 时 <code>|T|</code> 距 0 dB 的余量。 </p><p> 测量时需要在反馈路径上把环路“断开”，但不能真的拔掉反馈（那样电源会失控），而是在断点串入一个小电阻 <code>R<sub>inj</sub></code>，用注入变压器把扫频信号加到电阻两端，再用两个通道测电阻两侧的电压。设 A 点为误差放大器输入侧、B 点为反馈分压器输出侧，则在小信号线性条件下 <code>T(s) = V<sub>B</sub>(s) / V<sub>A</sub>(s)</code>：反馈信号从 B 经放大器与功率级放大后回到 A，A 与 B 的比值就是环路增益。若你的夹具把 A、B 反过来，读数会变成 <code>1/T</code>，Bode 形似但含义不同；低频时 <code>|T|</code> 应远大于 0 dB，若补偿器含积分器，低频相位应接近 −90°；若低频读到的是一条 0 dB 附近的平线，先检查方向、极性与通道设置。 </p><pre><code>环路测量连接（示意，电压注入法）：
                    R_inj（小电阻，如 10–100 Ω）
  反馈分压器输出 B ──/\\/\\/──┬── A 误差放大器输入（FB 引脚）
                             │
        注入变压器次级的交流信号加在 R_inj 两端
        CH1 测 A 点（放大器输入侧）   CH2 测 B 点（反馈源侧）
        T(s) = V_B / V_A
  注入变压器初级 ← 网络分析仪源输出（50 Ω）
  注意：分析仪输入可能是 50 Ω，也可能是 1 MΩ（视型号/选件）；
        用隔离注入变压器与合适探头，避免把仪器地接到开关节点。
环路指标：
  |T(jωc)| = 1（0 dB）→ ωc 为穿越频率
  PM = 180° + ∠T(jωc)
  相位到达 −180° 的频率处：GM = −|T|(dB)
  一阶近似：闭环输出阻抗 Z_out,CL ≈ Z_out,OL / (1 + T)
  低频 |T| 大 → 闭环输出阻抗低；穿越附近 |T| 下降 → 输出阻抗上升
定义检查：
  若低频 |T| 很大、相位接近 −90°（含积分补偿器）→ 常见；
  若低频 |T| 很小、相位接近 0° → 可能测反或以 1/T 显示；
  若相位从 +90° 附近开始 → 先查极性/通道，而不是先改补偿。</code></pre><p> 注入点要选在“环路最容易断开、且注入电阻远小于节点阻抗”的位置。电压模式控制常在反馈分压器上端与输出之间、或分压器输出与 FB 引脚之间注入；电流模式控制在电流采样/COMP 附近注入时，需要注意补偿网络与采样电阻的阻抗量级。无论哪种拓扑，注入点前后两侧的等效阻抗都要在扫频范围内远大于 <code>R<sub>inj</sub></code>，否则 <code>R<sub>inj</sub></code> 会改变环路。另一点是直流工作点：注入变压器不能传递直流，反馈路径的直流通路必须仍然闭合；若在反馈分压器中间串入电阻，要确认分压比与直流输出没有因此改变。 </p><div class="table-wrap"><table class="data"><caption>表 1　环路测量中的量、定义与常见误读（条件：小信号、线性、负反馈；大信号/保护跳变不适用）</caption><thead><tr><th>量</th><th>定义/关系</th><th>工程含义</th><th>常见误读</th></tr></thead><tbody><tr><td>环路增益 T(s)</td><td>反馈信号绕环一周的传递函数；由注入点两侧电压比得到</td><td>决定闭环带宽、输出阻抗与稳定裕度</td><td>把“开环增益”或某一级的增益当 T(s)</td></tr><tr><td>穿越频率 f<sub>c</sub></td><td>|T(jω)| = 0 dB（|T| = 1）处的频率</td><td>近似闭环带宽；影响负载瞬态响应速度</td><td>把补偿器零点/极点频率当穿越频率；只看仿真不看实测</td></tr><tr><td>相位裕度 PM</td><td>180° + ∠T(jω<sub>c</sub>)</td><td>离振荡的相位余量；影响过冲、振铃与建立时间</td><td>不同注入电阻/幅度/工况下的 PM 直接比较</td></tr><tr><td>增益裕度 GM</td><td>∠T = −180° 处 −|T|(dB)</td><td>高相位滞后时的幅值余量；条件稳定系统需另看 Nyquist</td><td>只看 PM 不看 GM；忽略多穿越/条件稳定</td></tr><tr><td>闭环输出阻抗</td><td>Z<sub>out,CL</sub> ≈ Z<sub>out,OL</sub>/(1+T)</td><td>负载阶跃时的电压跌落与恢复</td><td>把开环输出阻抗当闭环输出阻抗</td></tr><tr><td>负载瞬态</td><td>负载阶跃下的时域电压过冲/跌落与恢复</td><td>最终验证环路在大信号下是否可用</td><td>用 Bode 的 PM 直接替代；忽略电流限幅与占空比饱和</td></tr></tbody></table></div><h2 id="三、注入电阻与-middlebrook-条件-夹具本身会改变环路" tabindex="-1">三、注入电阻与 Middlebrook 条件：夹具本身会改变环路 <a class="header-anchor" href="#三、注入电阻与-middlebrook-条件-夹具本身会改变环路" aria-label="Permalink to &quot;三、注入电阻与 Middlebrook 条件：夹具本身会改变环路&quot;">​</a></h2><p> 经典的分析把注入网络看作“理想断点”，但真实注入电阻 <code>R<sub>inj</sub></code> 是串在环路里的。Middlebrook 对电压注入给出条件：注入电阻（或注入网络的等效阻抗）要远小于注入点两侧的阻抗；若做不到，就必须测出两侧阻抗并对环路增益做修正，或者改用电流注入/双注入法。工程上常见的折中是 <code>R<sub>inj</sub></code> 取 10–100 Ω，既足够小（相对反馈节点常在 kΩ 量级的输入阻抗），又能让接收端有可测的信号；但当反馈网络本身阻抗较低、或误差放大器输入阻抗不高时，这个范围要重新核算。 </p><p> 从信号流看，串入 <code>R<sub>inj</sub></code> 后，误差放大器实际得到的反馈信号被分压，环路增益会乘上一个类似 <code>Z<sub>in</sub>/(Z<sub>in</sub> + R<sub>inj</sub>)</code> 的因子；若 <code>Z<sub>in</sub></code> 还含输入电容，则可能附加一个极点。结果通常是：增益曲线整体下移、穿越频率降低，相位也会因极点和穿越点移动而变化。相位裕度可能变大也可能变小，取决于原环路的相位斜率与极点分布，不能简单说“R<sub>inj</sub> 大一点就会更保守”。因此，测试记录必须写明 <code>R<sub>inj</sub></code>、注入变压器变比、探头/输入阻抗与注入幅度；比较两台板子或两次改版时，这些条件要一致。 </p><pre><code>R_inj 对环路的影响（一阶近似）：
  设注入点放大器输入阻抗 Z_in(f) = R_in || (1/(j2πf C_in))，R_in = 10 kΩ，C_in = 10 pF
  未加注入电阻：T_true(f)
  串入 R_inj 后：T_meas(f) ≈ T_true(f) × Z_in(f) / [Z_in(f) + R_inj]
  例：f = 10 kHz，C_in = 10 pF → 1/(2πfC) ≈ 1.59 MΩ
      Z_in ≈ 10 kΩ
      R_inj = 100 Ω  → 分压因子 ≈ 0.990 → 增益偏低约 0.09 dB
      R_inj = 2 kΩ   → 分压因子 ≈ 0.833 → 增益偏低约 1.6 dB
      R_inj = 10 kΩ  → 分压因子 ≈ 0.500 → 增益偏低约 6.0 dB
  后果：
    增益曲线整体下移 → 0 dB 穿越点移到较低频；
    相位裕度随穿越点与附加极点变化，可能被高估或低估；
    若误把“测到的 PM 偏低”当成环路本身不足，可能过度补偿、拖慢瞬态。
  判据：
    R_inj 应远小于注入点两侧在扫频范围内的阻抗；
    若接近或超过，必须用 Middlebrook 修正或改用电流注入；
    测量中至少换一档 R_inj（如 100 Ω 与 1 kΩ）复测，观察结果是否收敛。</code></pre><p> 注入电阻太小也不行：信号幅度下降，噪声、分析仪本底、探头地环路与开关纹波会淹没读数。解决方式不是无限增大 <code>R<sub>inj</sub></code>，而是提高注入幅度（在不引起非线性前），增加平均/中频带宽，改善接地与屏蔽，或使用注入变压器与低噪声前置放大器。若观察到 100 Ω 与 1 kΩ 下 Bode 曲线在误差范围内重合，说明测量在线性且负载效应可接受；若两条曲线明显分开，应先解决夹具问题，再讨论补偿。 </p><div class="table-wrap"><table class="data"><caption>表 2　注入夹具与测试条件对读数的影响（条件：电压模式/电流模式环路；具体注入点以拓扑为准）</caption><thead><tr><th>因素</th><th>设置不当的表现</th><th>可能原因</th><th>检查/处理</th></tr></thead><tbody><tr><td>R<sub>inj</sub> 过大</td><td>ST 整体下移、f<sub>c</sub> 偏低、PM 变化不定</td><td>相对注入点阻抗不可忽略；附加极点；分压</td><td>换 10–100 Ω 或更小；比较不同 R<sub>inj</sub> 的收敛性</td></tr><tr><td>R<sub>inj</sub> 过小</td><td>曲线毛刺、低频漂、相位噪声大</td><td>信噪比不足；噪声与开关纹波</td><td>增大注入幅度（先验证线性）；窄 IFBW/平均；屏蔽与短地</td></tr><tr><td>注入点/方向错</td><td>低频增益很小或相位从 +90° 起</td><td>注入点不在反馈环内；通道反接/探头极性反</td><td>核对低频 |T| 与相位；交换 CH1/CH2 验证倒数关系</td></tr><tr><td>注入幅度过大</td><td>增益压缩、相位偏移、谐波出现</td><td>误差放大器/占空比大信号限幅；非线性</td><td>输出注入 10–30 mV（通常 &lt;1% V<sub>out</sub>）；降幅复测看是否变化</td></tr><tr><td>接地/屏蔽不良</td><td>曲线抖动、尖峰、相位不连续</td><td>探头地环路；共模电流；开关噪声耦合</td><td>隔离注入变压器；短接地弹簧；差分/高阻探头；远离开关节点</td></tr><tr><td>分析仪输入阻抗不匹配</td><td>幅度偏差、读数随探头变化</td><td>50 Ω 输入直接并到高阻节点；衰减器/探头未校准</td><td>确认输入阻抗与衰减比；必要时用 1 MΩ 输入或高阻有源探头</td></tr><tr><td>注入变压器饱和/直流</td><td>低频段畸变、读数不稳</td><td>直流偏置或过大信号使磁芯饱和</td><td>核对变压器直流阻断与额定伏秒；低频注入信号水平；选合适变比</td></tr></tbody></table></div><div class="callout warn"><div class="callout-title">安全：不要把分析仪的地接到开关电源的“热”节点</div><p>大多数网络分析仪/示波器的外壳与输入屏蔽接地。若被测电源是离线式或非隔离拓扑，探头地夹到开关节点/高压侧会造成短路、损坏设备甚至触电。使用隔离注入变压器、符合电压等级的差分或隔离探头，并遵循设备的 CAT 等级与浮地测量规程；带电测量前确认回路、接地与紧急断电方式。</p></div><h2 id="四、扫频设置与线性验证-幅度、带宽、平均" tabindex="-1">四、扫频设置与线性验证：幅度、带宽、平均 <a class="header-anchor" href="#四、扫频设置与线性验证-幅度、带宽、平均" aria-label="Permalink to &quot;四、扫频设置与线性验证：幅度、带宽、平均&quot;">​</a></h2><p> 扫频范围至少覆盖穿越频率的 1/10 到 10 倍，并延伸到相位到 −180° 的频率以观察增益裕度；例如穿越在 10 kHz，通常扫 100 Hz–1 MHz。频率点密度在平坦段可每十倍频 10–20 点，在 LC 谐振、零点/极点附近应加密；若只用 10 点/十倍频，窄谐振可能被跳过，看起来“通过”。中频带宽（IFBW）与平均次数决定噪声与扫描时间：窄 IFBW 更干净但更慢，适合低频与高 Q 区域；宽 IFBW 快，但可能测得不稳。扫频速度还要保证分析仪接收机响应跟上，否则会出现幅度/相位滞后。 </p><p> 注入幅度是另一个关键。通常取输出纹波的量级或输出电压的 1% 以下，例如 5 V 输出注入 10–30 mV 峰峰值；实际要兼顾线性与信噪比。验证方法很简单：用 10 mV、20 mV 两个幅度各扫一遍，若 Bode 曲线重合、相位差在几度内，且输出上没有出现明显新增谐波，则认为在线性区；若曲线随幅度改变，说明已进入非线性（误差放大器限幅、占空比饱和、保护动作），此时读数不能用于稳定性判定。对开关电源，开关频率与注入信号会同时出现在输出上，必要时同步或选择避开开关频率的扫频点；不要在 0 dB 穿越附近被开关纹波“带偏”。 </p><pre><code>环路扫频设置清单（示意；具体以分析仪型号与软件为准）：
  频率范围：100 Hz – 1 MHz（覆盖 10 kHz 穿越 ±1 decade 以上）
  扫频方式：对数扫频（log sweep）
  点密度：10–20 点/decade；LC 谐振/相位陡变区加密
  IFBW：50–200 Hz 起步；噪声大时减小，时间敏感时增大
  平均：3–10 次；或轨迹平均/平滑（记录平滑设置）
  源功率/注入幅度：输出端 10–30 mVpp（&lt;1% Vout）起步
  接收通道：CH1=放大器输入侧 A，CH2=反馈源侧 B；或按仪器定义
  参考/校准：先做直通/探头去嵌（夹具的幅度/相位误差要扣除）
  线性验证：10 mV 与 20 mV 两档复测，曲线应重合
  线性/条件记录：输入电压、负载、温度、输出电容、R_inj、变压器变比、
                探头型号、地线长度、分析仪输入阻抗
  时域交叉：负载阶跃（如 10%–90%）与输出阻抗测量，与 Bode 对照
  安全：隔离、限压/限流、急停；不把地夹到带电高压节点</code></pre><h2 id="五、pm-gm-之外-最差工况与负载阶跃" tabindex="-1">五、PM/GM 之外：最差工况与负载阶跃 <a class="header-anchor" href="#五、pm-gm-之外-最差工况与负载阶跃" aria-label="Permalink to &quot;五、PM/GM 之外：最差工况与负载阶跃&quot;">​</a></h2><p> 工程上常把 <code>PM ≥ 45°–60°</code>、<code>GM ≥ 6–10 dB</code> 作为起点，但这不是放行阈值，而是需要结合拓扑、控制方式与负载特性判断的经验范围。电流模式控制还要看次谐波振荡与斜坡补偿；输入电压、负载电流、输出电容（及其 ESR）与工作模式（连续导通 CCM / 断续导通 DCM）都会改变小信号模型；温度影响电容、电感、电流检测与补偿网络；老化与容差会让最差样机偏离典型样机。只看 25°C、空载、标称输入的 PM，等于只检查了一个角点半。 </p><p> 更稳妥的做法是把<strong>最差工况矩阵</strong>与<strong>时域验证</strong>结合起来：在输入电压下限/上限、负载 10%/50%/100%、温度下限/上限、输出电容最小/最大（并考虑 ESR 与直流偏压降额）下测 Bode；对每个组合做负载阶跃，测最大过冲/跌落、振铃频率与恢复时间；再测闭环输出阻抗，确认在 DUT 的电流阶跃频谱内不出现异常峰。若某个组合的 Bode 看起来不错但阶跃明显振铃，应先检查大信号限幅、保护与测量设置，而不是只盯 PM。 </p><div class="table-wrap"><table class="data"><caption>表 3　最差工况矩阵与验收证据（条件：开关电源小信号环路；具体取值按规格、器件容差与应用需求）</caption><thead><tr><th>维度</th><th>建议覆盖</th><th>对环路的影响</th><th>应保存的证据</th></tr></thead><tbody><tr><td>输入电压</td><td>最低、标称、最高（含启动/掉电边界）</td><td>增益、占空比、工作模式与斜率补偿余量改变</td><td>每个电压的 Bode + 负载阶跃</td></tr><tr><td>负载电流</td><td>轻载/10%、50%、满载；CCM/DCM 边界</td><td>功率级极点/零点、ESR 零点、阻尼变化</td><td>阶跃过冲/跌落、振铃频率、恢复时间</td></tr><tr><td>温度</td><td>最低、25°C、最高（按产品规格）</td><td>电容 ESR/容值、电感、补偿网络与检测环路漂移</td><td>高低温 Bode、关键点温度记录</td></tr><tr><td>输出电容</td><td>最小/最大容值、ESR 上下限、直流偏压/老化</td><td>LC 谐振、ESR 零点、相位裕度</td><td>电容实测值/ESR；最差组合复测</td></tr><tr><td>工作模式</td><td>CCM/DCM、跳脉冲/省电/展频（若适用）</td><td>模型与采样率改变；展频可能干扰扫频</td><td>模式设置、开关频率、扫频同步方式</td></tr><tr><td>瞬态/大信号</td><td>负载阶跃、启动、限流、短路恢复</td><td>占空比饱和、保护动作、软启动与环路饱和</td><td>V/I 波形、示波器长存储、保护状态</td></tr></tbody></table></div><h2 id="六、可运行-demo-t-s-、相位裕度与-r-inj-偏差" tabindex="-1">六、可运行 Demo：T(s)、相位裕度与 R_inj 偏差 <a class="header-anchor" href="#六、可运行-demo-t-s-、相位裕度与-r-inj-偏差" aria-label="Permalink to &quot;六、可运行 Demo：T(s)、相位裕度与 R_inj 偏差&quot;">​</a></h2><p> 下面的脚本用一个含积分器、两个补偿零点、两个补偿极点与 LC 二阶功率级的 <code>T(s)</code> 模型，计算真实环路的穿越频率、相位裕度与增益裕度，再模拟反馈节点输入阻抗（10 kΩ 并联 10 pF）在不同 <code>R<sub>inj</sub></code> 下的测量偏差。模型参数是用于演示的<strong>合成模型</strong>，不对应任何具体电源；输出说明了“R<sub>inj</sub> 会改变测得的 PM 与穿越频率”这一点，实际数值必须以实测为准。运行命令：<code>python loop_demo.py</code>（Python 3.10+，仅标准库）。 </p><pre><code># loop_demo.py -- 环路稳定性：T(s)、穿越频率、相位裕度与注入电阻误差
import cmath, math

def T_of(f, K, params):
    s = 1j * 2 * math.pi * f
    wz1, wz2 = 2*math.pi*params[&#39;fz1&#39;], 2*math.pi*params[&#39;fz2&#39;]
    wp1, wp2 = 2*math.pi*params[&#39;fp1&#39;], 2*math.pi*params[&#39;fp2&#39;]
    w0, wesr, wpp = 2*math.pi*params[&#39;f0&#39;], 2*math.pi*params[&#39;fesr&#39;], 2*math.pi*params[&#39;fpp&#39;]
    comp = K * (1+s/wz1) * (1+s/wz2) / (s * (1+s/wp1) * (1+s/wp2))
    plant = (1+s/wesr) / ((1 + s/(params[&#39;Q&#39;]*w0) + (s/w0)**2) * (1+s/wpp))
    return comp * plant

def analyze(freqs, Ts):
    mags = [20*math.log10(abs(t)) for t in Ts]
    phs = [math.degrees(cmath.phase(t)) for t in Ts]
    for i in range(1, len(phs)):
        while phs[i] - phs[i-1] &gt; 180: phs[i] -= 360
        while phs[i] - phs[i-1] &lt; -180: phs[i] += 360
    fc = None
    for i in range(len(freqs)-1):
        if mags[i] &gt;= 0 and mags[i+1] &lt; 0:
            t = mags[i] / (mags[i] - mags[i+1])
            fc = 10 ** (math.log10(freqs[i]) + t*(math.log10(freqs[i+1])-math.log10(freqs[i])))
            break
    if fc is None: return None
    i = 0
    while i &lt; len(freqs)-1 and freqs[i+1] &lt; fc: i += 1
    t = (math.log10(fc)-math.log10(freqs[i])) / (math.log10(freqs[i+1])-math.log10(freqs[i]))
    phc = phs[i] + t*(phs[i+1]-phs[i])
    pm = 180 + phc
    gm = None; f180 = None
    for j in range(len(freqs)-1):
        if freqs[j] &gt;= fc and phs[j] &gt;= -180 and phs[j+1] &lt; -180:
            t2 = (phs[j]+180)/(phs[j]-phs[j+1])
            f180 = 10 ** (math.log10(freqs[j]) + t2*(math.log10(freqs[j+1])-math.log10(freqs[j])))
            gm = -mags[j] - t2*(mags[j+1]-mags[j])
            break
    return fc, pm, f180, gm

def inpz(f, r=10000.0, c=10e-12):
    return 1.0 / (1.0/r + 1j*2*math.pi*f*c)

params = dict(fz1=2500, fz2=5000, fp1=18000, fp2=250000,
              f0=2000, Q=1.6, fesr=12000, fpp=150000)
probe = [10**(3 + 4*k/400) for k in range(401)]       # 1 kHz - 100 kHz
K0 = 1000.0
raw = [abs(T_of(f, K0, params)) for f in probe]
idx = min(range(len(probe)), key=lambda i: abs(probe[i]-10000.0))
K = K0 / raw[idx]                                      # 令 10 kHz 附近 |T| ≈ 1

freqs = [10**(-1 + 7*k/600) for k in range(601)]       # 0.1 Hz - 1 MHz
Ts = [T_of(f, K, params) for f in freqs]
fc, pm, f180, gm = analyze(freqs, Ts)
print(f&quot;设计模型: fz1={params[&#39;fz1&#39;]} Hz, fz2={params[&#39;fz2&#39;]} Hz, &quot;
      f&quot;fp1={params[&#39;fp1&#39;]} Hz, fp2={params[&#39;fp2&#39;]} Hz&quot;)
print(f&quot;          LC f0={params[&#39;f0&#39;]} Hz, Q={params[&#39;Q&#39;]}, ESR zero={params[&#39;fesr&#39;]} Hz, &quot;
      f&quot;high pole={params[&#39;fpp&#39;]} Hz, K={K:.3g}&quot;)
print(f&quot;真实环路: fc={fc:.0f} Hz, PM={pm:.1f} deg, &quot;
      f&quot;f180={f180 if f180 is None else round(f180)} Hz, GM={gm if gm is None else round(gm,1)} dB&quot;)
print(&quot;\\n注入电阻 R_inj 对测量的影响（假设反馈输入阻抗 10 kOhm || 10 pF）:&quot;)
for r in (100.0, 1000.0, 2000.0, 5000.0, 10000.0):
    Tms = [T_of(f, K, params) * inpz(f) / (inpz(f) + r) for f in freqs]
    fc_m, pm_m, f180_m, gm_m = analyze(freqs, Tms)
    print(f&quot;  R_inj={r:7.0f} Ohm: fc={fc_m:7.0f} Hz, PM={pm_m:5.1f} deg, &quot;
          f&quot;GM={gm_m if gm_m is None else round(gm_m,1)} dB, &quot;
          f&quot;增益估计偏低 {20*math.log10(abs(inpz(fc_m)/(inpz(fc_m)+r))):.1f} dB&quot;)
print(&quot;\\n注入幅度过大导致非线性（定性提示，未在 T(s) 模型中仿真）:&quot;)
print(&quot;  若 5 V 输出注入 50 mV，误差放大器/占空比可能限幅，大信号增益下降；&quot;)
print(&quot;  建议 10–30 mV（&lt;1% Vout），并用两档幅度复测确认曲线重合。&quot;)</code></pre><pre><code>预期输出（实际运行结果，2026-12 于本机 Python 3.12，仅标准库）：
设计模型: fz1=2500 Hz, fz2=5000 Hz, fp1=18000 Hz, fp2=250000 Hz
          LC f0=2000 Hz, Q=1.6, ESR zero=12000 Hz, high pole=150000 Hz, K=1.45e+05
真实环路: fc=10001 Hz, PM=61.5 deg, f180=193355 Hz, GM=31.1 dB

注入电阻 R_inj 对测量的影响（假设反馈输入阻抗 10 kOhm || 10 pF）:
  R_inj=    100 Ohm: fc=   9915 Hz, PM= 61.2 deg, GM=31.2 dB, 增益估计偏低 -0.1 dB
  R_inj=   1000 Ohm: fc=   9227 Hz, PM= 59.2 deg, GM=31.8 dB, 增益估计偏低 -0.8 dB
  R_inj=   2000 Ohm: fc=   8602 Hz, PM= 57.1 deg, GM=32.4 dB, 增益估计偏低 -1.6 dB
  R_inj=   5000 Ohm: fc=   7287 Hz, PM= 51.8 deg, GM=34.0 dB, 增益估计偏低 -3.5 dB
  R_inj=  10000 Ohm: fc=   6036 Hz, PM= 45.3 deg, GM=36.1 dB, 增益估计偏低 -6.0 dB

注入幅度过大导致非线性（定性提示，未在 T(s) 模型中仿真）:
  若 5 V 输出注入 50 mV，误差放大器/占空比可能限幅，大信号增益下降；
  建议 10–30 mV（&lt;1% Vout），并用两档幅度复测确认曲线重合。</code></pre><p> 读这个结果要注意三点。第一，真实模型 PM 为 61.5°，但 10 kΩ 注入时读到 45.3°、穿越频率从 10 kHz 掉到 6 kHz；如果工程师据此“加重补偿”，会修一个并不存在的病，甚至把瞬态拖慢。第二，R<sub>inj</sub> 增大的影响并非单调“更保守”：这里 PM 变小，换个相位斜率也可能变大，所以唯一可靠的做法是让 <code>R<sub>inj</sub></code> 足够小并做多档复测。第三，这个模型没有开关纹波、死区、采样保持、斜率补偿与大信号限幅；它只用来理解一阶关系和检查计算流程，不能替代实测。 </p><h2 id="七、失效反例-10-kω-注入电阻-空载测试" tabindex="-1">七、失效反例：10 kΩ 注入电阻 + 空载测试 <a class="header-anchor" href="#七、失效反例-10-kω-注入电阻-空载测试" aria-label="Permalink to &quot;七、失效反例：10 kΩ 注入电阻 + 空载测试&quot;">​</a></h2><p><strong>现象：</strong>B 工程师用 10 kΩ 注入电阻、空载、25°C 测得 PM 45.3°，判断“环路不稳定”，在补偿网络上加了一个大电容，把空载 PM 抬到 65°；但样机在满载、最低输入电压、−20°C 下做 10%–90% 负载阶跃时出现持续振铃，启动也变慢。 </p><p><strong>根因：</strong>第一，10 kΩ 相对反馈节点输入阻抗已不可忽略，测量结果本身就是被夹具改过的（本页模型显示 PM 被压低约 16°、穿越频率被拉低约 40%）。第二，只测空载与常温，没有覆盖最差工况；大电容补偿改变了穿越频率与相位，在满载、低温、低输入时把裕度吃掉。第三，注入幅度与接地未记录，无法排除非线性与共模干扰。 </p><p><strong>验证：</strong>用 100 Ω、1 kΩ、10 kΩ 三种 R<sub>inj</sub> 分别扫频，确认是否收敛；用 10 mV、20 mV 两档幅度复测线性；核对分析仪输入阻抗、探头衰减与地线；在输入最低/最高、负载 10%/100%、−20°C/25°C/最高温下测 Bode；对每个组合做负载阶跃，记录过冲、振铃频率与恢复时间；把实测输出阻抗与 <code>Z<sub>out,OL</sub>/(1+T)</code> 对照。 </p><p><strong>对策：</strong>把 R<sub>inj</sub> 降到 10–100 Ω（在信噪比允许范围）并记录；注入幅度取输出 1% 以下；使用隔离注入变压器、短地线、差分/高阻探头；固定夹具与探头位置；将补偿设计按最差工况矩阵重新校核，并以负载阶跃为准；在测试报告中写明所有设置与最差工况结果。若必须在高阻抗节点使用较大 R<sub>inj</sub>，应按 Middlebrook 方法做阻抗修正，而不是直接把读数当真实 T(s)。 </p><h2 id="八、检查清单" tabindex="-1">八、检查清单 <a class="header-anchor" href="#八、检查清单" aria-label="Permalink to &quot;八、检查清单&quot;">​</a></h2><ol class="steps"><li>确认拓扑与注入点：注入电阻串在反馈环内，直流反馈仍闭合；记录 A/B 点与通道接法。</li><li>核对低频 |T| 与相位起点；若像 1/T 或反相，先查方向、极性与仪器定义，再改补偿。</li><li>按注入点阻抗选 R<sub>inj</sub>（常用 10–100 Ω，必要时更小），至少用两档复测并确认结果收敛。</li><li>注入幅度从 10–30 mV 起，做两档幅度线性验证；检查输出谐波与保护状态，避免大信号非线性。</li><li>扫频覆盖穿越 ±1 decade 以上，相位到 −180°；LC 谐振与相位陡变区加密，记录 IFBW、平均与去嵌。</li><li>在输入、负载、温度、输出电容容差与工作模式的最差组合下复测 Bode，并用负载阶跃/输出阻抗交叉验证。</li><li>报告包含 R<sub>inj</sub>、变压器/探头、注入幅度、仪器与夹具、工况、原始数据与 PM/GM/穿越频率，不只写“稳定”。</li><li>带电测量遵守隔离、限压、限流与急停规程；不把分析仪地接到高压/开关节点。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文的 T(s) 参数、输入阻抗 10 kΩ ∥ 10 pF、PM 与穿越频率等均为<strong>合成模型与构造算例</strong>，用来演示定义、量级与夹具影响；不代表任何具体电源的环路实测，也不构成稳定性认证。真实电源受开关非线性、采样、保护、器件容差与布局影响，必须按最差工况实测验证。环路测量涉及带电开关节点与浮地探头，安全边界以设备手册、实验室规程与适用电气安全标准为准。 </p><ol><li><strong>Keysight E5061B Network Analyzer User&#39;s Guide</strong>：网络分析仪的增益-相位/阻抗测量、输入阻抗、校准与探头连接；具体选件与命令以所持版本为准。等级：A。</li><li><strong>OMICRON Lab Bode 100 User Manual</strong>：专用环路分析仪的注入变压器、探头、扫频设置与环路测量应用；以当前版本为准。等级：A。</li><li><strong>Middlebrook, R. D.，1975，“Measurement of loop gain in feedback systems”，International Journal of Electronics, 38(4), 485–512</strong>：电压/电流注入与阻抗条件的经典论述，用于理解注入电阻对测量的影响。等级：C。</li><li><strong>Texas Instruments, Application Report SLVA662，“Demystifying Type II and Type III Compensators Using Op-Amp and OTA for DC/DC Converters”，2014</strong>：Type II/III 补偿的零极点与 Bode 设计方法。等级：B。</li><li><strong>Texas Instruments, Application Report SNVA364（AN-1889），“How to Measure the Loop Transfer Function of Power Supplies”</strong>：电源环路测量网络、注入方式与测量注意事项；以 TI 当前发布版本为准。等级：B。</li><li><strong>Erickson, R. W. and Maksimović, D.，2020，Fundamentals of Power Electronics，3rd ed.，Springer</strong>：小信号建模、环路增益、补偿与稳定性判据的教材推导。等级：C。</li><li><strong>Ridley, R. B.，1990，“A New Small-Signal Model for Current-Mode Control”，PhD dissertation，Virginia Tech</strong>：电流模式控制的小信号模型与斜坡补偿；用于理解峰值电流模式的环路差异。等级：C。</li><li><strong>工程经验（D 级）</strong>：注入点选择、夹具影响、最差工况与负载阶跃的验证做法来自实验室常见问题；具体数值须按样机复测，不能当作通用规律。等级：D。</li></ol><p> 相关页面：<a href="/device/05-sources-loads/03-dc-power-supply.html">直流稳压电源：模式、误差与瞬态</a> · <a href="/device/06-rf-microwave/01-vna-principles.html">矢量网络分析仪：原理与测量</a> · <a href="/device/06-rf-microwave/02-vna-calibration-measurement.html">VNA 校准与测量</a> · <a href="/device/02-oscilloscope/08-power-integrity-probing.html">电源完整性探测</a> · <a href="/device/05-sources-loads/">信号源、电源与负载（章节入口）</a>。截至 2026-12，以上为工程测量方法，不替代样机验证与安全评审。 </p>`,42)])])}const u=d(o,[["render",a]]);export{m as __pageData,u as default};
