import{_ as n,o as e,c as d,a6 as s}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"USB 物理层与 EMC/ESD：差分、VBUS、眼图与地","description":"从 USB 2.0 差分阻抗、共模与回流路径、480 Mbit/s 眼图与抖动预算，到 VBUS 热插拔浪涌、ESD 能量与布局电感，解释枚举不稳定、偶发掉线与辐射超标的物理根因，并给出可复算的预算模型与测试清单。","frontmatter":{"title":"USB 物理层与 EMC/ESD：差分、VBUS、眼图与地","description":"从 USB 2.0 差分阻抗、共模与回流路径、480 Mbit/s 眼图与抖动预算，到 VBUS 热插拔浪涌、ESD 能量与布局电感，解释枚举不稳定、偶发掉线与辐射超标的物理根因，并给出可复算的预算模型与测试清单。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/usb-phy-emc.md","filePath":"embedded/14-protocol-stacks/usb-phy-emc.md","lastUpdated":1798165895000}'),o={name:"embedded/14-protocol-stacks/usb-phy-emc.md"};function a(r,t,i,l,S,c){return e(),d("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · USB PHY / EMC / ESD</div><h1>USB 物理层与 EMC/ESD：差分、VBUS、眼图与地</h1><p class="doc-lead"> 协议层已经抓包确认“主机发了请求、设备也回了描述符”，设备却仍在另一台电脑上枚举失败，或者运行几小时后偶发掉线、辐射测试超限——这类问题要回到物理层：90 Ω 差分、共模与回流路径、2.083 ns 的位周期、热插拔时的 VBUS 浪涌、连接器上的 ESD 与地弹。本页把眼图/抖动预算、VBUS 浪涌、ESD 能量与布局电感做成可复算的工程模型，并给出从测量到整改的证据链，帮助你区分“协议 bug”与“物理层余量不足”。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-USB-08</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：USB 接口硬件 / PCB Layout / EMC 与 ESD 整改</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> USB 的“物理层”并不是一根线：高速 USB 2.0 用一对差分线同时传数据与时钟，速率 480 Mbit/s，位周期只有 2.083 ns；全速 12 Mbit/s、低速 1.5 Mbit/s 的边沿和抗扰要求又不同。VBUS 也不是理想 5 V：热插拔要给电容充电、线缆和连接器有电阻与电感、主机端口限流、ESD 器件动作时还会产生地弹。很多“枚举时好时坏”“换个 Hub 就好”“打静电后掉线”的根因，都是这些模拟量没有留够余量，而不是描述符或类驱动写错。 </p><p> 前七篇从枚举、CDC、MSC、HID、DFU、Host/Hub 到 Type-C/PD 讲的是协议与角色；<a href="/embedded/04-engineering/communication-protocols.html">《通信协议工程》</a>从系统角度看过电气/时序/协议三层，<a href="/hardware/09-interfaces/usb.html">硬件模块的 USB 接口页</a>与<a href="/hardware/09-interfaces/interface-protection-design.html">接口保护设计</a>分别讲连接器与防护器件选型。本页补上 USB 专用的物理层预算与证据链：先算差分与眼图，再算 VBUS/ESD，最后用测试清单把“协议已通但仍不稳”的问题定位到布局、器件或线缆。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 物理层问题首先表现为<strong>余量</strong>，不是“能不能通”。480 Mbit/s 的 HS 眼图只有 2.083 ns 的位周期，TX 抖动、PCB 阻抗、连接器、线缆、串扰与接收阈值要逐项分预算；差分对必须按 90 Ω 目标控阻抗、控长度差、给回流路径。VBUS 热插拔要按电容与回路电阻算峰值电流，靠软启动/限流与就近去耦；ESD 要在连接器处用低电容 TVS 与短回路把电流泄放，10 nH 的回流电感在 30 A/1 ns 下就是 300 V 地弹。先做预算，再用 TDR、差分探头、眼图与 ESD 枪验证，而不是先换线。 </p></div><h2 id="先分区-协议已通-为什么仍会偶发掉线" tabindex="-1">先分区：协议已通，为什么仍会偶发掉线 <a class="header-anchor" href="#先分区-协议已通-为什么仍会偶发掉线" aria-label="Permalink to &quot;先分区：协议已通，为什么仍会偶发掉线&quot;">​</a></h2><p> “能枚举、能传数据”只说明在实验条件下的协议交互成功，不代表物理层有足够余量。USB 协议本身有 CRC、重传、错误计数与复位恢复，掩盖了早期误码：实验室常温、短线、好电源下，眼图可能刚好够开；到了现场长线、高温、强共模干扰、电源纹波大的环境，误码率上升，重试与断开就表现为“偶发掉线”“枚举时好时坏”“高速设备退到全速”。协议层日志只会告诉你“设备断开/复位”，不会告诉你眼图闭合或 VBUS 跌落。 </p><p> 物理层排查要分清四类：<strong>信号完整性</strong>（差分阻抗、长度差、插损、回流、串扰、眼图）、<strong>电源完整性</strong>（VBUS 压降、热插拔浪涌、去耦、地弹）、<strong>ESD/EMI</strong>（连接器放电、共模辐射、屏蔽与地）、<strong>连接器与线缆</strong>（接触电阻、插拔寿命、线缆质量与 E-Marker）。不同类型对应不同仪器：TDR/差分探头看信号，示波器看 VBUS 与眼图，ESD 枪与近场探头看抗扰与辐射，协议分析仪看抓包。先用“换线/换口/换主机”把故障域缩小，再用测量确认，不要直接改描述符或加延时。 </p><div class="table-wrap"><table class="data"><caption>表 1 · USB 2.0 三种速度的物理层量级（条件：USB 2.0；边沿与带宽为工程示例，具体合规限值以 USB-IF 测试规范为准）</caption><thead><tr><th>速度</th><th>速率</th><th>位周期 / UI</th><th>差分阻抗目标</th><th>边沿 / 带宽量级</th><th>主要物理风险</th></tr></thead><tbody><tr><td>低速 LS</td><td>1.5 Mbit/s</td><td>666.7 ns</td><td>约 90 Ω 差分</td><td>边沿慢，数十 ns 级；低频抗扰与 ESD 为主</td><td>上拉/ESD、长线共模、VBUS 跌落</td></tr><tr><td>全速 FS</td><td>12 Mbit/s</td><td>83.33 ns</td><td>约 90 Ω 差分</td><td>边沿数 ns–数十 ns 级</td><td>终端/上拉、共模、线缆与连接器、ESD</td></tr><tr><td>高速 HS</td><td>480 Mbit/s</td><td>2.083 ns</td><td>约 90 Ω 差分（容差按规范/测试）</td><td>示例 300–500 ps -&gt; 约 0.7–1.2 GHz</td><td>阻抗连续性、长度差、插损、串扰、回流、抖动</td></tr><tr><td>Type-C / PD</td><td>数据另计；PD BMC 在 CC</td><td>—</td><td>CC 为单端控制线</td><td>BMC 速率远低于 HS 数据</td><td>CC 端接/走线、VBUS 开关与浪涌、ESD</td></tr></tbody></table></div><h2 id="差分对与回流-90-ω-不是-画两根等长线-就够" tabindex="-1">差分对与回流：90 Ω 不是“画两根等长线”就够 <a class="header-anchor" href="#差分对与回流-90-ω-不是-画两根等长线-就够" aria-label="Permalink to &quot;差分对与回流：90 Ω 不是“画两根等长线”就够&quot;">​</a></h2><p> USB 2.0 高速数据走 D+/D− 差分对，目标差分阻抗约 90 Ω；差分阻抗由线宽、间距、到参考平面的介质厚度、介电常数、铜厚与阻焊共同决定。差分对的两根线要尽量等长、等距、对称，参考平面连续；换层时成对打孔并在附近放回流地孔，避免单根跨分割。差分信号的回流主要沿相邻参考平面流动，若参考平面被切槽、跨分割或连接器处地回流断开，阻抗会突变、共模电流增大，辐射与眼图都会变差。很多人只做“D+/D− 等长”，却让它们跨了电源/地的分割，结果等长没有意义：回流绕远路，边沿与共模先坏。 </p><p> 另外，D+/D− 不是孤立的：VBUS 的电流突变、ESD 泄放、连接器壳体的共模电流都会通过地/电源耦合到差分对。保护器件应靠近连接器、TVS 的地端就近接机壳/地，避免长引线把 ESD 电流引入板内；差分对上的串联电阻、共模电感与低电容 TVS 要在带内保持足够带宽，器件电容会直接吃掉 HS 眼图。布局上还要避免把差分对与 VBUS、开关电源电感、晶振、时钟线并行长走，必要时用地线/地层隔离；连接器下方与外壳地要按整机 EMC 策略处理，不能用一根细长线把信号地与外壳地“随便连一下”。 </p><pre><code>传播延迟与长度差（工程估算，FR4 微带 εeff≈4.2，v≈c/√εeff≈1.46e8 m/s）：
  约 6.8 ps/mm；10 cm 走线 ≈ 680 ps
  D+/D− 长度差 5 mm ≈ 34 ps ≈ 1.6% UI（HS 2.083 ns）——长度差要尽量小于这一量级
  1 m 线缆延迟 ≈ 5 ns 量级（约 0.65c）；2 m ≈ 10 ns
  高速差分对：优先同层同参考、成对换层、全程 90 Ω 目标、避免跨分割

微带近似（仅用于前期估算，量产需场求解器 + TDR 验证）：
  Z0 ≈ 87 / sqrt(εr + 1.41) * ln(5.98h / (0.8w + t))
  Zdiff ≈ 2*Z0 * (1 - 0.48*exp(-0.96s/h))
  例：h=0.10 mm，εr=4.2，t=35 µm，w=0.15 mm，s=0.15 mm -&gt; Z0≈49.6 Ω，Zdiff≈87.9 Ω
  同一叠层下 w 变到 0.18 mm -&gt; Zdiff≈78.5 Ω；w 变到 0.12 mm -&gt; Zdiff≈98.9 Ω
  结论：线宽/间距公差与叠层厚度公差会直接把 90 Ω 拉偏 10% 以上，必须按工艺角验证</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 差分对与回流的设计检查项（条件：USB 2.0 HS/FS PCB；具体层叠、线宽与间距以板厂工艺和 TDR 为准）</caption><thead><tr><th>项目</th><th>目标 / 做法</th><th>常见错误</th><th>验证手段</th><th>失败信号</th></tr></thead><tbody><tr><td>差分阻抗</td><td>按叠层设计 90 Ω 目标，控线宽/间距/介质厚</td><td>只按一版蚀刻补偿；忽略阻焊/铜厚；跨层未重算</td><td>TDR、阻抗测试条、场求解器</td><td>眼图闭合、回波、辐射超标</td></tr><tr><td>参考与回流</td><td>全程连续参考平面；成对换层、就近回流地孔</td><td>差分对跨分割/开槽；单根换层；地平面碎</td><td>叠层/PCB 检查、近场探头、TDR</td><td>共模噪声、偶发误码、辐射尖峰</td></tr><tr><td>长度与偏斜</td><td>D+/D− 等长、等距；控制 intra-pair skew</td><td>只做等长不等距；绕蛇形导致阻抗突变</td><td>EDA 规则、TDR、差分探头</td><td>眼图交叉点偏移、抖动增大</td></tr><tr><td>连接器/ESD 区</td><td>TVS 贴连接器、短回流；成对走线到连接器</td><td>TVS 长引线；差分跨 TVS 焊盘不对称；保护器件电容过大</td><td>ESD 测试、眼图对比、TDR</td><td>打静电后误码；HS 掉速/枚举失败</td></tr><tr><td>串扰与隔离</td><td>远离 VBUS 开关、电感、时钟；包地/地层隔离</td><td>与电源/开关节点长距离并行；参考面被切</td><td>近场探头、串扰仿真、眼图</td><td>与负载/开关频率相关的误码</td></tr></tbody></table></div><h2 id="眼图与抖动预算-2-083-ns-里还要留余量" tabindex="-1">眼图与抖动预算：2.083 ns 里还要留余量 <a class="header-anchor" href="#眼图与抖动预算-2-083-ns-里还要留余量" aria-label="Permalink to &quot;眼图与抖动预算：2.083 ns 里还要留余量&quot;">​</a></h2><p> 眼图是把许多位叠加后看到的“眼睛”：眼宽对应可采样时间窗，眼高对应可判决电压窗；USB-IF 合规测试用眼图模板与抖动指标判断发射端/接收端/线缆是否满足要求。对板级设计，能做的是在前期把抖动与损耗分项预算：发送端抖动与占空比失真、PCB 阻抗不连续与损耗、连接器、线缆、共模/串扰、接收端阈值与均衡、电源噪声引起的抖动等。表 3 是一个 HS 2 m 线缆的示例分配，总额 1.15 ns（55.2% UI），留给眼图模板的余量约 0.933 ns（44.8% UI）；换 4 m 线缆或布局变差，余量会快速掉到 28%/16%。这些数字是工程预算示例，不是 USB-IF 限值或合规判据。 </p><p> 边沿速率同样要算：经验关系 <code>f_3dB ≈ 0.35 / t_r</code>。若 10–90% 上升时间约 500 ps，则需要的带宽约 700 MHz；若 300 ps，则约 1.17 GHz。连接器、线缆、ESD 器件与封装的实际带宽若不足，边沿被拉慢、码间干扰（ISI）增大，眼图在长连线下闭合。HS 测试还要关注共模、差分对内偏斜、对间偏斜与回波损耗；很多“换线就好”的问题，本质是线缆的插损/回波与设备端 ESD 电容叠加，把本来就不大的眼图余量吃掉了。 </p><pre><code>高速眼图/抖动预算（示例；1 UI = 1/480 Mbit/s = 2.083 ns）：
项目                        2 m 线缆预算    4 m 线缆 + 差布局
TX jitter + DCD                 0.20 ns         0.20 ns
PCB 阻抗/不连续                0.15 ns         0.30 ns
连接器                          0.10 ns         0.10 ns
线缆                            0.35 ns         0.70 ns
RX 阈值/均衡                    0.20 ns         0.20 ns
串扰 + 电源噪声（SSN）          0.15 ns         0.25 ns
合计                            1.15 ns         1.75 ns
占 UI                            55.2%           84.0%
剩余眼图余量                    0.933 ns        0.333 ns（44.8% / 16.0% UI）
结论：4 m 线缆 + 差布局已把余量吃到大半；需控制线缆、连接器与板级阻抗，或降低对长线的依赖

注意：眼图/抖动预算只是前期分配；合规判定以 USB-IF 测试规范、测试夹具与实测眼图/抖动为准。
上升时间与带宽：f_3dB ≈ 0.35 / t_r（t_r=500 ps -&gt; 约 0.70 GHz；t_r=300 ps -&gt; 约 1.17 GHz）</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · 高速眼图/抖动示例预算及恶化因素（条件：USB 2.0 HS、480 Mbit/s、UI=2.083 ns；数值为构造分配，不是规范限值）</caption><thead><tr><th>项目</th><th>2 m 线缆示例</th><th>4 m + 差布局示例</th><th>主要来源</th><th>改善方向</th></tr></thead><tbody><tr><td>发送端抖动 + 占空比失真</td><td>0.20 ns</td><td>0.20 ns</td><td>PHY、时钟、预加重/摆幅配置</td><td>按眼图调 PHY、保证时钟质量、参考设计</td></tr><tr><td>PCB 阻抗不连续</td><td>0.15 ns</td><td>0.30 ns</td><td>线宽/间距公差、过孔、连接器焊盘</td><td>控阻抗、少过孔、成对换层、优化焊盘</td></tr><tr><td>连接器</td><td>0.10 ns</td><td>0.10 ns</td><td>接触电阻、寄生电容/电感</td><td>选低寄生连接器、缩短裸露 stub</td></tr><tr><td>线缆</td><td>0.35 ns</td><td>0.70 ns</td><td>插损、回波、长度</td><td>短而合格的线缆；必要时降低线长/换合规线</td></tr><tr><td>接收端阈值/均衡</td><td>0.20 ns</td><td>0.20 ns</td><td>PHY 灵敏度、均衡设置</td><td>按厂商表格设置、验证不同线缆</td></tr><tr><td>串扰 + 电源噪声（SSN）</td><td>0.15 ns</td><td>0.25 ns</td><td>并行走线、地弹、去耦不足</td><td>隔离走线、连续地、VBUS 去耦与软启动</td></tr><tr><td>合计 / 余量</td><td>1.15 ns / 0.933 ns</td><td>1.75 ns / 0.333 ns</td><td>—</td><td>先算预算，再决定线长与结构</td></tr></tbody></table></div><h2 id="vbus-与热插拔-电容、浪涌、压降与限流" tabindex="-1">VBUS 与热插拔：电容、浪涌、压降与限流 <a class="header-anchor" href="#vbus-与热插拔-电容、浪涌、压降与限流" aria-label="Permalink to &quot;VBUS 与热插拔：电容、浪涌、压降与限流&quot;">​</a></h2><p> 热插拔时，设备侧 VBUS 上的大电容在插上瞬间近似短路，电流由 <code>V/R</code> 决定、持续时间由 <code>R×C</code> 决定。以 10 µF、回路电阻 0.2 Ω、5 V 为例，无软启动时峰值电流 25 A、时间常数 2 µs；如果主机端口只允许 500 mA，VBUS 会被拉塌，甚至触发过流保护。现实中的回路电阻还包括线缆、连接器、磁珠、TVS 与 PCB 走线，峰值会低一些，但几十安培的瞬时电流仍足以让地弹、引起复位或让 USB PHY 失锁。解决办法不是“换更粗的线”，而是设备侧加软启动/限流、控制热插拔电容、主机侧提供足够的 VBUS 储能与限流，并让插拔时序满足规范。 </p><p> VBUS 压降同样要算：线缆与连接器电阻按 0.2–0.5 Ω 量级估，负载 2 A 时就是 0.4–1 V 压降；Type-C 的 3 A/5 A 或 PD 9 V/15 V/20 V 更高电压下，电流与线缆损耗的关系更明显。设备端如果只看“空载 5 V”就认为供电正常，带载时可能已经低于 UVLO 或 PHY 的工作下限。去耦要靠近负载与 USB 口，热插拔电容要满足端口的浪涌/放电要求；如果使用 Type-C，VBUS 开关、CC 检测与放电时序也要满足规范（见第 7 篇）。另外，VBUS 的开关节点与地回流会通过共模耦合到 D+/D−，布局上要让 VBUS 大电流回路与差分对分开。 </p><pre><code>热插拔浪涌（示例：C=10 µF，V=5 V，回路 R=0.2 Ω，无软启动）：
  τ = R*C = 2.0 µs
  I_peak = V/R = 25 A
  Q = C*V = 50 µC
  E = 0.5*C*V² = 125 µJ
  若主机/设备把输入电流限制在 0.5 A：充满时间 C*V/I = 100 µs；1.5 A -&gt; 33 µs；3 A -&gt; 17 µs
  “限流 0.5 A”不是把峰值削到 0.5 A 就结束，还要保证限流环路稳定、输入不振荡、负载能启动

VBUS 压降粗算：
  V_load ≈ 5 V - I_load * (R_cable + R_connector + R_layout)
  例：I=2 A，R_total=0.35 Ω -&gt; 压降 0.7 V，VBUS≈4.3 V
  例：Type-C 3 A，R_total=0.3 Ω -&gt; 压降 0.9 V；若 PD 9 V/2 A，压降 0.6 V，相对占比更小
  检查：空载/满载/热插拔瞬间的 VBUS，及热插拔后输入限流与 UVLO 是否反复触发</code></pre><div class="table-wrap"><table class="data"><caption>表 4 · VBUS 与热插拔的工程约束（条件：USB 2.0 5 V / Type-C 默认或 PD；具体电容上限、限流与放电要求以规范及主机端口设计为准）</caption><thead><tr><th>项目</th><th>示例 / 量级</th><th>风险</th><th>设计动作</th></tr></thead><tbody><tr><td>设备输入电容</td><td>示例 10 µF；热插拔电容越大峰值越高</td><td>VBUS 塌陷、主机过流、连接器电弧</td><td>按规范控制热插拔电容；软启动/限流；必要时串联电阻/热插拔控制器</td></tr><tr><td>回路电阻</td><td>线缆+连接器+布局，约 0.2–0.5 Ω 量级</td><td>带载压降、UVLO、PHY 复位</td><td>测满载 VBUS 与瞬态；按最坏线缆/温度留余量</td></tr><tr><td>主机端口限流</td><td>USB 2.0 标准 500 mA；Type-C 可 1.5/3 A；PD 更高功率</td><td>过流保护、端口断开</td><td>设备端限流/软启动；按 CC/PD 合同取流，不能超合同</td></tr><tr><td>去耦与地回流</td><td>VBUS 大电流回路面积、过孔与地平面</td><td>地弹、共模辐射、PHY 抖动</td><td>就近去耦、短而宽的 VBUS/地回流、远离差分对</td></tr><tr><td>Type-C VBUS 开关</td><td>Source 检测后开 VBUS；拔出/错误时放电</td><td>带电器件、VBUS 残压、CC 误判</td><td>按 Type-C 规范做检测/放电/限流；热插拔浪涌受控</td></tr></tbody></table></div><h2 id="esd-与共模-能量、电感与-地-的选择" tabindex="-1">ESD 与共模：能量、电感与“地”的选择 <a class="header-anchor" href="#esd-与共模-能量、电感与-地-的选择" aria-label="Permalink to &quot;ESD 与共模：能量、电感与“地”的选择&quot;">​</a></h2><p> USB 连接器是外部可插拔界面，ESD 是最直接的威胁。IEC 61000-4-2 以接触/空气放电定义抗扰等级；以接触 8 kV 为例，放电网络取 150 pF、330 Ω，典型峰值电流约 30 A、上升时间约 0.7–1 ns，储能约 4.8 mJ（HBM 2 kV/100 pF 只有 0.2 mJ，两者不能互相替代）。器件损坏往往不是“电压高到击穿”这么简单：TVS 钳位后残余电压、ESD 电流流经地平面产生的瞬态压降、回流电感带来的额外尖峰，都可能让 USB PHY 复位、锁死或使保护器件劣化。若 TVS 离连接器 2 cm、回流走线细长，10 nH 量级的电感在 30 A/1 ns 下就是 300 V 的额外压降；这就是为什么“选了 TVS”仍然可能过不了 ESD。 </p><p> EMC 则更多是共模问题：USB 线缆的屏蔽层、地线、机壳与信号地之间的电位差会驱动共模电流；差分对的不平衡（长度差、焊盘不对称、共模电感饱和）会把差模转成共模，通过线缆辐射出去。整改通常从三条路走：源（降低开关边沿/共模噪声、VBUS 去耦与回流）、路径（共模电感、磁珠、屏蔽层与机壳的合理连接、连接器处的低阻抗回流）、受害（线缆/结构布局、滤波与屏蔽）。屏蔽层“接哪一地”没有万能答案，要与整机 EMC 策略、隔离耐压、ESD 路径一起定；不能一端接信号地、另一端浮空，也不能让 ESD 电流穿过敏感数字区。共模电感要选到差模截止频率以外、共模阻抗在关注频段足够，否则会吃眼图或拉低共模抑制。 </p><pre><code>ESD 能量与回流电感（量级估算）：
  IEC 61000-4-2 接触 8 kV：C=150 pF，V=8 kV
    E = 0.5*C*V² = 0.5*150e-12*8e3² = 4.80 mJ
    HBM 2 kV / 100 pF：E = 0.5*100e-12*2e3² = 0.20 mJ（仅作对比）
  典型 8 kV 接触放电：峰值约 30 A，上升时间约 0.7-1 ns
    ΔV_L = L * di/dt：L=10 nH、di/dt=30 A/1 ns -&gt; 300 V
    L=5 nH -&gt; 150 V；L=20 nH -&gt; 600 V（实际波形与回路以标准/实测为准）
  =&gt; TVS 要靠近连接器、地端短而低感；差分保护器件选低电容；不要让 ESD 电流穿过 MCU 下方/长回流

共模与屏蔽（定性）：
  共模电流来源：线缆/地电位差、差分不平衡、VBUS 开关共模、屏蔽层接地不当
  抑制：共模电感、共模电容（注意漏电流/耐压）、屏蔽层低阻抗接机壳、控制边沿与回流面积
  验证：ESD 枪（接触/空气）、近场探头/频谱、USB-IF 眼图、误码/掉线统计、不同线缆/主机对照</code></pre><div class="table-wrap"><table class="data"><caption>表 5 · ESD/EMC 典型失效模式、路径与整改（条件：外部可插拔 USB 端口；具体等级、测试与器件以产品标准与器件手册为准）</caption><thead><tr><th>现象</th><th>可能耦合路径</th><th>验证</th><th>整改方向</th></tr></thead><tbody><tr><td>打静电后枚举失败/偶发掉线</td><td>连接器 ESD 经长 TVS 引线/地弹进入 PHY；PHY 复位或保护器件劣化</td><td>IEC 61000-4-2 接触/空气放电；VBUS/D+/D− 波形；换 TVS 对比</td><td>TVS 贴连接器、短回流、低电容；差分串联电阻/共模电感；PHY 复位与重枚举验证</td></tr><tr><td>辐射超标，频点随数据/负载变化</td><td>差分不平衡、共模电感饱和、VBUS 开关共模、屏蔽层接地不当</td><td>近场探头、频谱、USB 线缆共模电流探头</td><td>改善差分对称与回流；共模电感/磁珠；屏蔽层接机壳；VBUS 滤波</td></tr><tr><td>HS 设备偶发掉到 FS 或读不到</td><td>HS 眼图闭合、D+/D− 阻抗不连续、ESD 电容过大、长线插损</td><td>TDR、差分探头眼图、不同线缆/长度对比、USB-IF 测试</td><td>控 90 Ω、去 stub/过孔、减器件电容、换短/合规线缆</td></tr><tr><td>插拔瞬间主机重启/设备不启动</td><td>VBUS 浪涌/压降、地弹、连接器接触抖动、软启动缺失</td><td>VBUS 电流探头与电压波形、插拔循环、不同端口</td><td>软启动/限流、去耦、热插拔电容控制、连接器与线缆选型</td></tr><tr><td>多设备/长线时误码随温度升高</td><td>时序余量、器件参数漂移、线缆损耗、共模噪声</td><td>高低温箱、误码/掉线统计、眼图温漂</td><td>留时序/眼图余量、降速/换线、改善散热与供电</td></tr></tbody></table></div><h2 id="可复算算例-眼图预算、阻抗敏感度、vbus-浪涌与-esd-能量" tabindex="-1">可复算算例：眼图预算、阻抗敏感度、VBUS 浪涌与 ESD 能量 <a class="header-anchor" href="#可复算算例-眼图预算、阻抗敏感度、vbus-浪涌与-esd-能量" aria-label="Permalink to &quot;可复算算例：眼图预算、阻抗敏感度、VBUS 浪涌与 ESD 能量&quot;">​</a></h2><p> 下面这段 Python 把本页的关键量做成可复算模型：① 计算 LS/FS/HS 的位周期与边沿带宽；② 给出 HS 眼图/抖动的三组示例预算；③ 用微带近似公式算 90 Ω 差分对在线宽/间距变化下的敏感度；④ 算 10 µF 热插拔电容的峰值电流、能量与不同限流下的充电时间；⑤ 算 IEC 61000-4-2 8 kV 接触放电的储能、不同回路电感下的地弹电压，并对比 HBM 2 kV。它是前期预算工具，不是场求解器或合规判据；所有数值均标注为示例/量级，量产前需 TDR、场求解、差分探头眼图与 ESD 实测确认。 </p><pre><code>#!/usr/bin/env python3
&quot;&quot;&quot;USB 2.0 PHY / EMC budget calculator. Stdlib only; illustrative models, not sign-off.&quot;&quot;&quot;
import math


def ns(sec):
    return sec * 1e9


def trace(er, h, w, t, s):
    &quot;&quot;&quot;Approximate single-ended microstrip Z0 and weakly-coupled differential impedance.&quot;&quot;&quot;
    z = 87.0 / math.sqrt(er + 1.41) * math.log(5.98 * h / (0.8 * w + t))
    zd = 2.0 * z * (1.0 - 0.48 * math.exp(-0.96 * s / h))
    return z, zd


def main():
    print(&quot;=== 1. Unit interval and edge-rate bandwidth ===&quot;)
    for name, rate in [(&quot;LS&quot;, 1.5e6), (&quot;FS&quot;, 12e6), (&quot;HS&quot;, 480e6)]:
        ui = 1.0 / rate
        print(&quot;  %-2s %7.1f Mbit/s  UI=%8.3f ns&quot; % (name, rate / 1e6, ns(ui)))
    for tr_ps in (500, 300):
        print(&quot;  rise time %d ps -&gt; 3 dB bandwidth ~0.35/tr = %.2f GHz&quot; % (tr_ps, 0.35 / (tr_ps * 1e-12) / 1e9))

    ui_hs = ns(1.0 / 480e6)
    print(&quot;\\n=== 2. Illustrative HS jitter/eye budget (UI=%.3f ns; NOT a USB-IF limit) ===&quot; % ui_hs)
    base = [(&quot;TX jitter + DCD&quot;, 0.20), (&quot;PCB impedance / mismatch&quot;, 0.15), (&quot;connector&quot;, 0.10),
            (&quot;2 m cable&quot;, 0.35), (&quot;RX threshold / equalization&quot;, 0.20), (&quot;crosstalk + SSN&quot;, 0.15)]
    scenarios = [(&quot;nominal 2 m cable&quot;, base),
                 (&quot;4 m cable&quot;, [(k, 0.70 if k == &quot;2 m cable&quot; else v) for k, v in base]),
                 (&quot;4 m cable + poor layout&quot;, [(k, 0.70 if k == &quot;2 m cable&quot; else (0.30 if k == &quot;PCB impedance / mismatch&quot; else (0.25 if k == &quot;crosstalk + SSN&quot; else v))) for k, v in base])]
    for label, items in scenarios:
        total = sum(v for _, v in items)
        margin = ui_hs - total
        print(&quot;  %-24s budget=%5.3f ns (%4.1f%% UI)  margin=%6.3f ns (%4.1f%% UI)&quot; % (
            label, total, total / ui_hs * 100, margin, margin / ui_hs * 100))
        if label == &quot;nominal 2 m cable&quot;:
            print(&quot;    items: &quot; + &quot;, &quot;.join(&quot;%s %.2f&quot; % (k, v) for k, v in items))

    print(&quot;\\n=== 3. Differential impedance sensitivity (approx. microstrip, h=0.10 mm, er=4.2, t=35 um, s=0.15 mm) ===&quot;)
    for label, w, s in [(&quot;nominal w=0.150&quot;, 0.150, 0.15), (&quot;narrow w=0.120&quot;, 0.120, 0.15),
                        (&quot;wide w=0.180&quot;, 0.180, 0.15), (&quot;close s=0.100&quot;, 0.150, 0.10),
                        (&quot;wide s=0.200&quot;, 0.150, 0.20)]:
        z, zd = trace(4.2, 0.10, w, 0.035, s)
        print(&quot;  %-20s single-ended=%5.1f ohm, Zdiff~%5.1f ohm&quot; % (label, z, zd))

    print(&quot;\\n=== 4. VBUS hot-plug inrush (C=10 uF, V=5 V, loop R=0.2 ohm, no soft-start) ===&quot;)
    c, v, r = 10e-6, 5.0, 0.2
    print(&quot;  tau=R*C=%.1f us, I_peak=V/R=%.1f A, Q=C*V=%.0f uC, E=0.5*C*V^2=%.1f uJ&quot; % (
        r * c * 1e6, v / r, c * v * 1e6, 0.5 * c * v * v * 1e6))
    for limit in (0.5, 1.5, 3.0):
        print(&quot;  soft-start/current-limit %.1f A -&gt; charge time C*V/I = %.0f us&quot; % (limit, c * v / limit * 1e6))

    print(&quot;\\n=== 5. ESD energy and layout inductance (illustrative IEC 61000-4-2 contact 8 kV) ===&quot;)
    c_esd, v_esd = 150e-12, 8000.0
    print(&quot;  stored energy 0.5*C*V^2 = %.2f mJ (C=150 pF, V=8 kV)&quot; % (0.5 * c_esd * v_esd ** 2 * 1e3))
    for l_nh in (5, 10, 20):
        # typical 8 kV contact peak current ~30 A, rise time ~1 ns
        print(&quot;  L=%2d nH, di/dt=30 A/1 ns -&gt; L*di/dt = %4.0f V across the return path&quot; % (l_nh, l_nh * 1e-9 * 30 / 1e-9))
    print(&quot;  HBM 2 kV / 100 pF -&gt; 0.5*C*V^2 = %.2f mJ (compare: 8 kV contact 150 pF = 4.80 mJ)&quot; % (0.5 * 100e-12 * 2000 ** 2 * 1e3))
    print(&quot;\\nAll values are order-of-magnitude engineering models; confirm with field solver, TDR, PDN/ESD simulation and compliance tests.&quot;)


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 保存为 <code>usb_phy_budget.py</code> 后运行 <code>python usb_phy_budget.py</code>。本机实跑输出如下（Python 3.12）。要点：HS 的 UI 2.083 ns；示例预算在 2 m 线缆下余量 0.933 ns（44.8% UI），4 m 线缆 + 差布局只剩 0.333 ns（16% UI）；微带示例下标称 87.9 Ω，线宽 0.12/0.18 mm 时变为 98.9/78.5 Ω，间距 0.10 mm 时 81.0 Ω；10 µF/0.2 Ω 热插拔峰值 25 A、储能 125 µJ，0.5 A 限流需 100 µs 充满；8 kV 接触放电储能 4.80 mJ，10 nH 回路在 30 A/1 ns 下产生 300 V 地弹。任何一项偏离设计假设，都应在 TDR/示波器/ESD 测试中验证，而不是只凭公式下结论。 </p><pre><code>=== 1. Unit interval and edge-rate bandwidth ===
  LS     1.5 Mbit/s  UI= 666.667 ns
  FS    12.0 Mbit/s  UI=  83.333 ns
  HS   480.0 Mbit/s  UI=   2.083 ns
  rise time 500 ps -&gt; 3 dB bandwidth ~0.35/tr = 0.70 GHz
  rise time 300 ps -&gt; 3 dB bandwidth ~0.35/tr = 1.17 GHz

=== 2. Illustrative HS jitter/eye budget (UI=2.083 ns; NOT a USB-IF limit) ===
  nominal 2 m cable        budget=1.150 ns (55.2% UI)  margin= 0.933 ns (44.8% UI)
    items: TX jitter + DCD 0.20, PCB impedance / mismatch 0.15, connector 0.10, 2 m cable 0.35, RX threshold / equalization 0.20, crosstalk + SSN 0.15
  4 m cable                budget=1.500 ns (72.0% UI)  margin= 0.583 ns (28.0% UI)
  4 m cable + poor layout  budget=1.750 ns (84.0% UI)  margin= 0.333 ns (16.0% UI)

=== 3. Differential impedance sensitivity (approx. microstrip, h=0.10 mm, er=4.2, t=35 um, s=0.15 mm) ===
  nominal w=0.150      single-ended= 49.6 ohm, Zdiff~ 87.9 ohm
  narrow w=0.120       single-ended= 55.8 ohm, Zdiff~ 98.9 ohm
  wide w=0.180         single-ended= 44.3 ohm, Zdiff~ 78.5 ohm
  close s=0.100        single-ended= 49.6 ohm, Zdiff~ 81.0 ohm
  wide s=0.200         single-ended= 49.6 ohm, Zdiff~ 92.2 ohm

=== 4. VBUS hot-plug inrush (C=10 uF, V=5 V, loop R=0.2 ohm, no soft-start) ===
  tau=R*C=2.0 us, I_peak=V/R=25.0 A, Q=C*V=50 uC, E=0.5*C*V^2=125.0 uJ
  soft-start/current-limit 0.5 A -&gt; charge time C*V/I = 100 us
  soft-start/current-limit 1.5 A -&gt; charge time C*V/I = 33 us
  soft-start/current-limit 3.0 A -&gt; charge time C*V/I = 17 us

=== 5. ESD energy and layout inductance (illustrative IEC 61000-4-2 contact 8 kV) ===
  stored energy 0.5*C*V^2 = 4.80 mJ (C=150 pF, V=8 kV)
  L= 5 nH, di/dt=30 A/1 ns -&gt; L*di/dt =  150 V across the return path
  L=10 nH, di/dt=30 A/1 ns -&gt; L*di/dt =  300 V across the return path
  L=20 nH, di/dt=30 A/1 ns -&gt; L*di/dt =  600 V across the return path
  HBM 2 kV / 100 pF -&gt; 0.5*C*V^2 = 0.20 mJ (compare: 8 kV contact 150 pF = 4.80 mJ)

All values are order-of-magnitude engineering models; confirm with field solver, TDR, PDN/ESD simulation and compliance tests.</code></pre><p> 你可以改参数做敏感性分析：把线缆项从 0.35 ns 改到 0.70 ns，看眼图余量如何从 44.8% 掉到 28%；把 PCB 项与串扰项调大，观察最坏情况；把热插拔电容从 10 µF 改到 22 µF，峰值与储能同步上升；把回路电感从 10 nH 改到 2 nH，地弹从 300 V 降到 60 V；把 w 与 s 改到板厂工艺角，检查阻抗是否仍在目标窗口。真实设计还要把这些预算映射到叠层、连接器、TVS 与线缆选型，并留出工艺、温度、寿命与批次余量。 </p><h2 id="失效反例-打静电后-枚举时好时坏-换线无效" tabindex="-1">失效反例：打静电后“枚举时好时坏”，换线无效 <a class="header-anchor" href="#失效反例-打静电后-枚举时好时坏-换线无效" aria-label="Permalink to &quot;失效反例：打静电后“枚举时好时坏”，换线无效&quot;">​</a></h2><p><strong>现象：</strong>一台带 USB 调试口的控制器在 EMC 预测试后出现异常：上电后有时能枚举成 HS 设备，有时只出现“未知设备”或完全没有设备；换线、换电脑、换 Hub 偶尔能恢复，但概率不稳定。进一步观察，打 ESD 枪时设备会立即掉线并重启，重启后 USB 有时能恢复、有时不能；实验室常温静态测试却一直正常。 </p><p><strong>根因：</strong>连接器到 TVS 的走线约 2 cm、地端用一根细长线回到数字地，ESD 电流在 10–20 nH 的回路上产生数百伏地弹，USB PHY 被复位或进入异常状态；同时 TVS 的结电容与长 stub 让 HS 差分眼图在边际上闭合，设备只能在部分主机/线缆下枚举。打静电后 TVS 可能已轻微劣化，漏电/电容变化进一步缩小余量。换线之所以“有时好”，是因为线缆的插损、屏蔽与地阻抗改变了共模路径与眼图余量，并没有解决板级 ESD 回路与 TVS 布局。 </p><p><strong>验证：</strong>按 IEC 61000-4-2 在连接器处做接触/空气放电，同时监测 VBUS、D+/D− 与 PHY 复位；用近场探头或电流探头看 ESD 电流路径；用 TDR/差分探头对比整改前后的阻抗与眼图；换 TVS 位置/型号做 A/B 对比；在不同主机、线缆与温度下重复枚举与误码统计。若“打静电后设备可枚举但高速掉全速”，重点查 D+/D− 的 ESD 电容、stub 与 TVS 钳位/漏电；若“直接掉线重启”，重点查地弹与 VBUS 跌落。 </p><p><strong>对策：</strong>把 TVS 移到连接器焊盘旁，地端用短而宽的走线/多过孔接机壳/地，避免 ESD 电流穿过 PHY 与数字区；选低电容、低钳位、适合 HS 的 ESD 阵列；差分走线成对、少 stub、保 90 Ω；VBUS 加去耦与软启动/限流；屏蔽层与机壳按整机策略低阻抗连接；保留 PHY 复位与枚举重试/日志，整机做 ESD、眼图、热插拔与高低温回归。整改后不能只测“打静电不重启”，还要用 TDR/眼图确认没有牺牲 HS 余量，并复测枚举成功率与长时间误码。 </p><div class="callout warn"><div class="callout-title">“协议能通”不等于“物理层合格”</div><p> USB 有 CRC、重试与复位恢复，早期误码会被协议掩盖成偶发掉线。眼图、抖动、VBUS 与 ESD 是独立的验收域：协议测试通过，物理层仍可能只有几毫米的余量。产品评审至少要有 TDR/阻抗、差分眼图、VBUS 热插拔波形、IEC 61000-4-2 ESD 与辐射预测试记录；只换线、只加延时、只降速，是把问题推迟到现场。 </p></div><h2 id="layout、测试与验收清单" tabindex="-1">Layout、测试与验收清单 <a class="header-anchor" href="#layout、测试与验收清单" aria-label="Permalink to &quot;Layout、测试与验收清单&quot;">​</a></h2><ol class="steps"><li><strong>叠层与阻抗：</strong>按板厂工艺设计 90 Ω 差分叠层，线宽/间距/介质厚/铜厚/阻焊纳入阻抗计算；留测试条或测试点，量产做 TDR/阻抗抽检；换层/连接器焊盘处补偿。</li><li><strong>差分走线：</strong>D+/D− 同层同参考、等长等距、少过孔；成对换层并就近回流地孔；避免跨分割、长 stub、蛇形过度；与 VBUS/开关节点/时钟保持隔离。</li><li><strong>连接器与保护：</strong>TVS 紧贴连接器、地回路短而低感、器件低电容；共模电感/磁珠按频段选型；连接器壳体/屏蔽与机壳地按 EMC 策略处理；保护器件后留差分测试点。</li><li><strong>VBUS 与热插拔：</strong>按设备电容、线缆/连接器电阻与主机限流算浪涌/压降；软启动或限流；VBUS 去耦靠近负载；Type-C 的检测/放电/限流时序符合规范。</li><li><strong>发射端/链路眼图：</strong>按接口规范配置 PHY（摆幅、预加重、均衡等），对短/长线缆、不同连接器与温度做眼图/抖动/误码验证；不以“某一根线能通”为通过。</li><li><strong>ESD：</strong>按 IEC 61000-4-2 与产品等级做接触/空气放电；连接器、VBUS、D+/D−、外壳与地都覆盖；判据包括不损坏、不锁死、可自动恢复/重枚举；记录打后漏电与眼图变化。</li><li><strong>EMC/辐射：</strong>近场扫描、共模电流探头与整机辐射预测试；定位频点与负载/数据模式的相关性；共模电感、屏蔽、回流与滤波逐项验证，避免“加磁环碰运气”。</li><li><strong>枚举与协议回归：</strong>物理层整改后复跑枚举、HS/FS 速率、描述符读取、吞吐与长时间误码统计；保留 USB 抓包与 dmesg/主机日志，确认没有把问题转移到协议层。</li><li><strong>最坏条件：</strong>高温/低温、低压/满载、最长/最差线缆、多设备、热插拔循环、ESD 后与老化后复测；记录余量而不是只记“通过/失败”。</li><li><strong>文档与变更：</strong>记录叠层、线宽/间距、TVS/共模器件型号与位置、线缆规格、实测眼图/TDR/ESD 报告；任何 Layout 或器件变更都要重新评估阻抗、电容与 ESD 回路。</li></ol><p> 物理层整改的顺序是“先算余量、再测波形、后改布局”，不要反过来：先换线、先加电容、先把速率降下来，可能让测试“过”了，但把真正的根因留在了板上。把 TDR、眼图、VBUS 波形、ESD 与协议抓包放在同一份测试记录里，才能解释“为什么这块板在实验室能通、在现场会掉”。协议与角色相关的设计分别见第 1–7 篇；硬件侧的接口保护与 PCB 规则见<a href="/hardware/09-interfaces/usb.html">《USB 接口》</a>与<a href="/hardware/09-interfaces/interface-protection-design.html">《接口保护设计》</a>；系统方法见<a href="/embedded/04-engineering/communication-protocols.html">《通信协议工程》</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Specification, Revision 2.0</em>（2000）：</strong>第 5 章电源与 VBUS、第 7 章电气与信号（差分阻抗、眼图、抖动、共模、ESD 相关要求）、第 8 章协议与包时序；本文速率、UI、阻抗目标与物理层测试边界以此为准。</li><li><strong>A 级 · USB Implementers Forum，<em>USB 2.0 Compliance Test Specification</em> 与 USB Command Verifier（USB CV）相关电气/互操作测试文档：</strong>HS/FS 眼图、抖动、回波、枚举与互操作测试方法；具体测试项、夹具、限值与版本以 USB-IF 官网当前发布为准。</li><li><strong>A 级 · IEC 61000-4-2:2008，<em>Electromagnetic compatibility (EMC) — Part 4-2: Testing and measurement techniques — Electrostatic discharge immunity test</em>：</strong>接触/空气放电试验、放电网络与电流波形；本文 150 pF/330 Ω、8 kV 与约 30 A 峰值仅作典型量级说明，具体等级与判据以标准原文和产品要求为准。</li><li><strong>B 级 · Intel，<em>High Speed USB Platform Design Guidelines</em>（应用笔记，以 Intel 官网当前版本为准）：</strong>高速 USB 差分走线、阻抗、长度匹配、连接器与眼图设计建议；用于工程实践参考，不替代 USB 2.0 规范与 USB-IF 合规测试。</li><li><strong>B 级 · USB Implementers Forum，<em>USB Type-C Cable and Connector Specification</em>：</strong>Type-C 连接器引脚、CC 走线、VBUS/VCONN 与可插拔接口的电气要求；本文仅引用与物理层/ESD 相关的边界，CC/PD 协议见第 7 篇。</li><li><strong>C 级 · Howard Johnson 与 Martin Graham，<em>High-Speed Digital Design: A Handbook of Black Magic</em>（Prentice Hall，1993）：</strong>传输线、回流、地弹、串扰与连接器寄生的经典工程解释；用于理解 2.083 ns 位周期与布局电感，不替代器件/板级仿真与合规测试。</li><li><strong>C 级 · Henry W. Ott，<em>Electromagnetic Compatibility Engineering</em>（Wiley，2009）：</strong>共模/差模、屏蔽、接地与 EMC 整改的系统方法；用于 EMC 路径分析，不替代 IEC 标准与整机测试。</li><li><strong>D 级 · 本页计算模型：</strong>眼图/抖动预算、微带阻抗近似、VBUS 浪涌、ESD 能量与地弹均为构造/量级估算，不对应具体芯片、连接器、线缆或产品；实际阻抗、插损、ESD 钳位与 EMC 结果必须用场求解、TDR、眼图、示波器、ESD 枪与整机测试实测。</li></ol><p> 边界：本页聚焦 USB 2.0 物理层的差分/眼图、VBUS/热插拔与 ESD/EMC 预算及整改方法，不展开 USB 3.x SuperSpeed 的数 Gbit/s 通道损耗/均衡、USB4/Thunderbolt 的链路训练与重定时、光/隔离 USB 方案，以及具体 PHY/TVS/共模器件的型号选型与合规报告。协议层枚举与类驱动见第 1–7 篇；Type-C/PD 的 CC 检测与受电策略见第 7 篇；硬件接口保护与连接器选型见硬件模块相关页面。 </p><p> 本页核对截至 2026-12；USB 2.0 规范与 IEC 61000-4-2 文本相对稳定，但 USB-IF 合规测试工具/限值、Type-C 规范版本、器件参数与 EMC 标准会更新，具体以官方最新文档、器件手册与目标市场认证要求为准。本文算例已在编写环境实际运行；硬件设计请把叠层/TDR/眼图/ESD/热插拔的实测数据与失效记录一起归档，以便区分“协议问题”“线缆/连接器问题”“VBUS 问题”与“布局/ESD 问题”。 </p>`,47)])])}const p=n(o,[["render",a]]);export{m as __pageData,p as default};
