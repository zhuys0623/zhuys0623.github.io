import{_ as d,o,c as a,a6 as e}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"产线误报与不良排查：I²C、校准与学习失败的现场路径","description":"按“先通信、再读数、再校准、最后学习”的顺序拆解产线误报，给出每站的可复现动作、判定阈值与停线原则，并用 Python 分诊 Demo 复跑七台工位记录，避免一上来就换芯片或退电芯。","frontmatter":{"title":"产线误报与不良排查：I²C、校准与学习失败的现场路径","description":"按“先通信、再读数、再校准、最后学习”的顺序拆解产线误报，给出每站的可复现动作、判定阈值与停线原则，并用 Python 分诊 Demo 复跑七台工位记录，避免一上来就换芯片或退电芯。","outline":[2,3]},"headers":[],"relativePath":"gauge/09-field/production-line-troubleshooting.md","filePath":"gauge/09-field/production-line-troubleshooting.md","lastUpdated":1798114082000}'),n={name:"gauge/09-field/production-line-troubleshooting.md"};function r(u,t,s,i,l,q){return o(),a("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">电量计 · 09 实战与排障 · 产线误报排查</div><h1>产线误报与不良排查：I²C、校准与学习失败的现场路径</h1><p class="doc-lead"> 产线最贵的不是坏品，而是“把好品判成坏品”的误报：通信偶发 NACK，操作员就连换三颗芯片；夹具接触电阻升高导致校准残差超限，整批产品被扣下重工；学习失败被当成电芯不良，退了几百颗电芯，最后发现只是工位静置时间被节拍压缩到 60 秒。排查顺序比经验更重要：先确认通信稳、再确认读数对、再校准、最后才看学习；前一站没过，后一站的所有结论都不可信。本页把四站检查拆成可执行动作、判定阈值与停线原则，并用一段可运行的 Python 分诊 Demo 把七台工位记录按顺序过闸，输出每台的第一失败站与处置。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FIELD-LINE</span><span class="chip">章节：09 实战与排障 · 产线与现场</span><span class="chip">对象：1S–4S 电量计 / 产线测试与维修工位</span><span class="chip">方法：四站顺序过闸 + Python 分诊 Demo</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “学习失败，退电芯”“校准超差，换电量计”“I²C 偶发失败，换主机”——这些处置在产线每天发生，但其中相当一部分并不是器件问题，而是测试系统或工艺条件的问题。产线节拍快、变量多：探针会氧化、夹具会污染、源表会漂、操作员会换班、前道焊接与清洗会变、固件与配置会升级。如果排查顺序是“先换件”，这些变量就会被当成偶然，问题重复发生；如果顺序是“先查测试系统，再查产品”，大多数误报能在十分钟内定位。 </p><p> 本页的顺序是：<strong>第一站通信</strong>（能不能稳定读到）→ <strong>第二站读数</strong>（读到的电压/电流/温度对不对）→ <strong>第三站校准</strong>（已知量加进去，残差是否在预算内）→ <strong>第四站学习</strong>（OCV 静置、温度、容量/Qmax 条件是否满足）。前一站不过，后一站不做；每一站都要有“复现动作 + 判定阈值 + 证据留存 + 停线/隔离原则”。Demo 用七台构造的工位记录展示分诊逻辑，数据与阈值均为示例，不对应任何真实产线或型号。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 产线误报的第一原则是<strong>先证明测试系统可信，再判产品</strong>；第二原则是<strong>按依赖顺序排查，不跳站</strong>：通信不稳时读到的电压/电流没有意义，读数不对时校准只会把错误写进芯片，校准超限时学习失败往往是结果而不是原因。第三原则是<strong>每站都能用对照复现</strong>：换夹具、换工位、换参考源、延长静置、重跑一次，看现象是否随测试条件移动。最后才是换件；换件也要留下“换前/换后复测”记录，否则无法区分真失效与误报。 </p></div><h2 id="误报-vs-不良-先把-测试系统在报警-与-产品真有问题-分开" tabindex="-1">误报 vs 不良：先把“测试系统在报警”与“产品真有问题”分开 <a class="header-anchor" href="#误报-vs-不良-先把-测试系统在报警-与-产品真有问题-分开" aria-label="Permalink to &quot;误报 vs 不良：先把“测试系统在报警”与“产品真有问题”分开&quot;">​</a></h2><p> 产线“不良”可以粗分为三类：真实的产品不良（设计、器件、焊接、电芯等导致功能/性能不达标）、测试系统误报（夹具、源表、程序、阈值、环境导致合格品被判不合格）、以及灰色地带（边界产品、测量不确定度、校准漂移导致结论随工位变化）。三者处置完全不同：真实不良要找设计/物料根因；误报要修夹具/程序/阈值；灰色地带要校准测量系统、明确 guard band 与判定规则。 </p><p> 误报的代价常被低估：换件与重工工时、好芯片/好电芯的损耗、交期延误、以及“狼来了”之后操作员对报警的麻木。更隐蔽的代价是误判被写进校准参数：读数不对时做校准，会把错误系数烧进芯片，产品看似“校准通过”，到整机才暴露。因此分诊的目标不是“尽快判一个坏”，而是“用最小代价确定问题属于哪一层”，并在不确定时隔离而不是放行或报废。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 三类“不良”的判别与处置原则（条件：电量计产测工位；具体阈值按产品规格与工位能力确定）</caption><thead><tr><th>类别</th><th>典型表现</th><th>判别方法</th><th>处置</th><th>常见误区</th></tr></thead><tbody><tr><td>真实产品不良</td><td>读数偏差在更换夹具/工位/参考源后仍复现；或电气参数超规格</td><td>同件多工位复测、对照样、失效分析、批次抽检</td><td>隔离、返修/退料、根因分析、回归验证</td><td>只看一台工位就下结论；换件不复测</td></tr><tr><td>测试系统误报</td><td>同件换夹具/工位合格；探针接触电阻/漏电/源表漂移有异常</td><td>参考件自检、夹具接触/漏电/合规检查、GR&amp;R、日志与波形</td><td>修夹具、清洁/换探针、校准源表、修正程序/阈值</td><td>把误报当器件失效，批量换件/退料</td></tr><tr><td>灰色地带</td><td>结论随工位/时间变化，测量值接近判定限</td><td>重复性/再现性、不确定度、guard band、趋势分析</td><td>收紧测量系统、调整判定限/保护带、隔离复测</td><td>用一次测量硬判；随意放宽阈值</td></tr></tbody></table></div><h2 id="第一站-通信——先确认-能稳定读到" tabindex="-1">第一站：通信——先确认“能稳定读到” <a class="header-anchor" href="#第一站-通信——先确认-能稳定读到" aria-label="Permalink to &quot;第一站：通信——先确认“能稳定读到”&quot;">​</a></h2><p> 通信是所有后续动作的地基。I²C/SMBus 的 NACK、时钟拉伸、读回错位、数据陈旧，会让 SOC、电压、电流看起来“跳变”或“不变”，但这些都不是电量计算法的真实输出。第一站要回答：在当前工位、当前线束、当前负载下，连续 N 次读写是否稳定？读回的寄存器是否来自预期地址、长度与字段？错误计数与重试是否可接受？ </p><p> 现场可执行的动作：①看 ACK/NACK 统计与重试次数，不只看最终是否读通；②用示波器或逻辑分析仪看 SDA/SCL 上升时间、低电平、时钟拉伸、地弹；③核对上拉电阻、总线电容、探针接触电阻与地回流；④确认主机没有把缓存值当新值上报；⑤读回已知的只读 ID/版本寄存器，确认地址与字节序正确。判定阈值要按产品定义，例如“连续 1000 次事务 ACK 率 ≥99.9%、无连续 NACK、读回 ID 一致”；低于阈值先停在校准之前。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 第一站（通信）与第二站（读数）的现场检查（条件：400 kHz I²C/SMBus、产线线束 10–50 cm；阈值示例，按产品调整）</caption><thead><tr><th>站</th><th>检查项</th><th>可复现动作</th><th>示例判据</th><th>异常时先做什么</th></tr></thead><tbody><tr><td>通信</td><td>ACK/NACK 与重试</td><td>连续 1000 次读 ID/状态，记录 NACK、重试、超时</td><td>ACK 率 ≥99.9%；无连续 NACK</td><td>查探针/上拉/地弹/线束；不要先校准</td></tr><tr><td>通信</td><td>边沿与电平</td><td>示波器/逻辑分析仪看最差工位、最长线束</td><td>上升时间留 20%–30% 余量；低电平合规</td><td>调上拉/串阻/缩短引线；复核总线电容</td></tr><tr><td>通信</td><td>读回一致性</td><td>读 ID/版本/配置，与金样/默认值对比；连续读两次</td><td>地址、字节序、字段一致；无陈旧值</td><td>查地址/字节序/驱动缓存/重试逻辑</td></tr><tr><td>读数</td><td>电压/电流零点与增益</td><td>接零电流/已知电压，比较 DUT 与参考 DMM/源表</td><td>电压差 ≤20 mV、电流差 ≤50 mA（示例）</td><td>查采样前端、开尔文、量程、校准常数</td></tr><tr><td>读数</td><td>温度与 NTC</td><td>恒温槽/热电偶对比；查 NTC 分压与 ADC 配置</td><td>与参考差在规格内；无开路/短路</td><td>查 NTC 贴装、分压电阻、温度表配置</td></tr><tr><td>读数</td><td>寄存器配置</td><td>读回 CFG，逐字段解码；与金样镜像比对</td><td>保留位为 0；保护掩码不少于安全基线</td><td>查配置脚本/位域/写入顺序；重新写入并复位复读</td></tr></tbody></table></div><h2 id="第二站-读数——寄存器读到了-不代表量对了" tabindex="-1">第二站：读数——寄存器读到了，不代表量对了 <a class="header-anchor" href="#第二站-读数——寄存器读到了-不代表量对了" aria-label="Permalink to &quot;第二站：读数——寄存器读到了，不代表量对了&quot;">​</a></h2><p> 通信稳定后，第二站检查“物理量对不对”。电量计读到的电压、电流、温度要换算回物理量，与参考表/源表对比；同时确认量程、缩放、零点与校准常数没有被写错。典型误报是：电流零点偏移 100 mA、电压采样走线未开尔文导致带载时偏低、NTC 分压配置错导致温度读数偏几十度；这些都会让校准/学习失败，但根因在采样链路或配置，不在算法或电芯。 </p><p> 现场动作：在已知状态（零电流、已知电压、恒温）下读回原始寄存器与物理量，和参考仪器比对；做一次小电流/大电流两点检查看增益与线性；检查检流电阻的 Kelvin 取样与地回流；核对量程/缩放/符号约定（充电为正还是放电为正），以及校准常数是否被前一道工序或旧程序写错。此站不通过时，不要进入校准——否则校准会把采样误差固化成校准系数。 </p><h2 id="第三站-校准——残差超限先换夹具还是换芯片" tabindex="-1">第三站：校准——残差超限先换夹具还是换芯片 <a class="header-anchor" href="#第三站-校准——残差超限先换夹具还是换芯片" aria-label="Permalink to &quot;第三站：校准——残差超限先换夹具还是换芯片&quot;">​</a></h2><p> 校准站把已知电流/电压/参考电阻加到 DUT 上，比较 DUT 读数与真值，计算残差与校准系数。残差超限时，先问三个问题：①同一颗 DUT 换另一台夹具/工位是否合格？②标准件/参考电阻在原夹具上是否合格？③参考源与量具是否在有效期内？Demo 里的 L2602 就是典型：原工位残差 0.52%，换夹具复测 0.04%，DUT 本身没问题，问题在夹具；L2607 则是原工位 0.48%、换夹具 0.46% 都超限，才指向 DUT/参考源/校准算法。 </p><p> 这里最容易被“总残差”骗到：2 线接法里接触电阻让读数偏大、漏电让读数偏小，两者可以抵消出“合格”；换 4 线或单独测漏电才暴露。因此校准站要有分开的自检项（接触电阻、漏电、合规电压、参考阻值），不能只看最终残差；校准前先过夹具自检，校准后按板/按夹具留存残差分布。超出控制限时，隔离该夹具当班产品并追溯，而不是只把当前这颗判不良。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 校准残差超限的快速判别矩阵（条件：校准站有标准件与备用夹具；数字为示例阈值 0.20%，按产品调整）</caption><thead><tr><th>原工位残差</th><th>换夹具/工位复测</th><th>原夹具标准件自检</th><th>更可能的方向</th><th>处置</th></tr></thead><tbody><tr><td>超限</td><td>合格</td><td>超限</td><td>原夹具/校准源问题（误报）</td><td>清洁/换探针、查漏电与合规；暂扣该夹具当班产品</td></tr><tr><td>超限</td><td>超限</td><td>合格</td><td>DUT 校准系数/寄存器/采样链路或参考源</td><td>换参考源复核；查 DUT 采样与配置；小批隔离</td></tr><tr><td>超限</td><td>超限</td><td>超限</td><td>参考源/标准件/环境系统性偏差</td><td>停线校准源表与标准件；追溯当班全部产品</td></tr><tr><td>合格</td><td>超限</td><td>超限</td><td>备用夹具或换线过程引入</td><td>先信原工位？不，先查备用夹具与换线操作；复测确认</td></tr></tbody></table></div><h2 id="第四站-学习——失败不等于电芯坏" tabindex="-1">第四站：学习——失败不等于电芯坏 <a class="header-anchor" href="#第四站-学习——失败不等于电芯坏" aria-label="Permalink to &quot;第四站：学习——失败不等于电芯坏&quot;">​</a></h2><p> 学习（容量/Qmax、OCV 锚点或阻抗跟踪初始化）依赖条件，不只是电芯本身：需要足够的静置让 OCV 稳定、温度在允许范围、电流零点/增益已校准、化学 ID 与设计容量配置正确、充放电窗口足够、Qmax 学习范围合理。任一条件不满足，学习就可能失败并在 ERR 状态位里留下线索。现场常见“ERR=OCV unstable”实际是静置时间不足或温度未稳；“ERR=Qmax out of range”可能是设计容量/化学 ID 配置错、电芯容量与配置不匹配，也可能是电芯真的老化。 </p><p> 因此第四站只在通信、读数、校准三站都通过后做。先读回 ERR/状态与学习前的最小静置时间、温度、电流、电压；若静置不足或温度未稳，延长静置/等电芯到温后重跑，不要先退电芯；若 Qmax 超范围，先核对化学 ID、设计容量、学习窗口与实际容量，再决定改配置或退料；若反复失败且前三站均正常，才进入 DUT/电芯的对照分析（金样电芯/金样电量计交叉）。学习失败的数据也要留存：它是后续 RMA 与批次追溯的重要证据。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 学习失败的错误位、常见原因与现场动作（条件：示例 ERR 位定义；实际以器件手册为准）</caption><thead><tr><th>ERR / 状态</th><th>可能原因</th><th>先查什么</th><th>现场动作</th><th>不要做什么</th></tr></thead><tbody><tr><td>OCV unstable</td><td>静置不足、温度未稳、负载未断、OCV 表/平台区</td><td>学习前静置时长、电流是否为零、温度与斜率</td><td>延长静置/等温后重跑；核对 OCV 表与配置</td><td>不要直接判电芯坏或换芯片</td></tr><tr><td>Qmax out of range</td><td>化学 ID/设计容量/Qmax 配置错；电芯容量偏差；学习窗口不足</td><td>化学 ID、设计容量、学习起止 SOC、实际容量</td><td>核对配置；金样电芯对照；必要时退电芯</td><td>不要盲目改大/改小容量阈值</td></tr><tr><td>I²C timeout / 通信错误</td><td>夹具/上拉/地弹/时钟拉伸；与学习无关的总线问题</td><td>ACK 率、波形、探针与地回流</td><td>先修通信，再重跑学习</td><td>不要在通信不稳时反复学习</td></tr><tr><td>Config CRC</td><td>配置写入不完整/位域错/版本不匹配</td><td>配置读回、版本、保留位、写入顺序</td><td>重写并复位复读；修正脚本</td><td>不要带着错误配置继续校准/学习</td></tr><tr><td>无明确 ERR 位、状态停在 learning</td><td>学习窗口未走完、充放电中断、超时设置</td><td>学习时长、电流/电压轨迹、超时配置</td><td>看日志与工况，延长窗口或恢复中断</td><td>不要反复重启学习</td></tr></tbody></table></div><h2 id="可运行-demo-七台工位记录的阶段化分诊" tabindex="-1">可运行 Demo：七台工位记录的阶段化分诊 <a class="header-anchor" href="#可运行-demo-七台工位记录的阶段化分诊" aria-label="Permalink to &quot;可运行 Demo：七台工位记录的阶段化分诊&quot;">​</a></h2><p> 下面的脚本只依赖 Python 标准库，保存为 <code>line_triage_demo.py</code> 后运行 <code>python line_triage_demo.py</code> 即可复现。它把四站检查写成一个顺序过闸函数：输入每台工位的 ACK 率、回读是否正常、电量计与参考表的电压/电流读数、校准残差与换夹具复测残差、学习前静置时间与学习状态、ERR 文本；按“通信 → 读数 → 校准 → 学习”顺序返回第一失败站、证据与动作。七台记录是构造案例，阈值（ACK≥99%、电压差≤20 mV、电流差≤50 mA、校准残差≤0.20%、静置≥300 s）为演示值，不对应任何真实产线或产品。 </p><p> 这个脚本的用途不是替工程师做决定，而是把“先查什么、依据是什么、下一步做什么”固化下来：现场人员按输出顺序执行，避免跳站；质量工程师可以把规则与阈值改成产品版本并做回归；RMA 可以把分诊结果作为返回件分析的第一层证据。若记录本身不完整（例如没有复测残差、没有静置时间），脚本会把它当作未通过处理，提示补测。 </p><pre><code># 产线误报排查 Demo：按“通信 → 读数 → 校准 → 学习”顺序过闸
# 数据为构造的工位记录，不对应任何真实产线；阈值需按产品规格与工位能力调整。

LIMITS = {
    &quot;ack_min&quot;: 99.0, &quot;vdiff_max_v&quot;: 0.020, &quot;idiff_max_a&quot;: 0.050,
    &quot;cal_max_pct&quot;: 0.20, &quot;rest_min_s&quot;: 300,
}

units = [
    dict(sn=&quot;L2601&quot;, ack=100.0, readback=True, vg=3.901, vd=3.900, ig=-0.500, id_=-0.498,
         cal=0.03, recheck=0.02, rest=600, learn=&quot;passed&quot;, err=&quot;-&quot;),
    dict(sn=&quot;L2602&quot;, ack=100.0, readback=True, vg=3.900, vd=3.899, ig=-0.502, id_=-0.500,
         cal=0.52, recheck=0.04, rest=600, learn=&quot;failed&quot;, err=&quot;OCV unstable&quot;),
    dict(sn=&quot;L2603&quot;, ack=86.0, readback=False, vg=3.900, vd=3.898, ig=-0.501, id_=-0.500,
         cal=None, recheck=None, rest=0, learn=&quot;not_run&quot;, err=&quot;I2C timeout&quot;),
    dict(sn=&quot;L2604&quot;, ack=100.0, readback=True, vg=0.820, vd=3.900, ig=-0.500, id_=-0.500,
         cal=0.04, recheck=0.03, rest=600, learn=&quot;not_run&quot;, err=&quot;-&quot;),
    dict(sn=&quot;L2605&quot;, ack=100.0, readback=True, vg=3.899, vd=3.900, ig=-0.502, id_=-0.500,
         cal=0.05, recheck=0.04, rest=60, learn=&quot;failed&quot;, err=&quot;OCV unstable&quot;),
    dict(sn=&quot;L2606&quot;, ack=100.0, readback=True, vg=3.901, vd=3.900, ig=-0.498, id_=-0.500,
         cal=0.06, recheck=0.05, rest=600, learn=&quot;failed&quot;, err=&quot;Qmax out of range&quot;),
    dict(sn=&quot;L2607&quot;, ack=100.0, readback=True, vg=3.900, vd=3.900, ig=-0.500, id_=-0.500,
         cal=0.48, recheck=0.46, rest=600, learn=&quot;not_run&quot;, err=&quot;-&quot;),
]


def fmt(v, spec):
    return &quot;-&quot; if v is None else format(v, spec)


def triage(u):
    if u[&quot;ack&quot;] &lt; LIMITS[&quot;ack_min&quot;] or not u[&quot;readback&quot;]:
        return 1, &quot;通信未过&quot;, f&quot;ACK {u[&#39;ack&#39;]:.1f}%（阈值≥{LIMITS[&#39;ack_min&#39;]:.0f}%）、回读{&#39;正常&#39; if u[&#39;readback&#39;] else &#39;失败&#39;}；ERR={u[&#39;err&#39;]}&quot;, \\
               &quot;先查探针/上拉/地弹与时钟拉伸；通信不稳时不要继续校准或学习，更不要换芯片&quot;
    if abs(u[&quot;vg&quot;] - u[&quot;vd&quot;]) &gt; LIMITS[&quot;vdiff_max_v&quot;] or abs(u[&quot;ig&quot;] - u[&quot;id_&quot;]) &gt; LIMITS[&quot;idiff_max_a&quot;]:
        return 2, &quot;读数未过&quot;, f&quot;电压差 {abs(u[&#39;vg&#39;]-u[&#39;vd&#39;])*1000:.0f} mV、电流差 {abs(u[&#39;ig&#39;]-u[&#39;id_&#39;])*1000:.0f} mA；应查采样前端/开尔文/寄存器&quot;, \\
               &quot;查采样线、检流电阻开尔文点、ADC 配置与量程；先修读数再谈校准&quot;
    if u[&quot;cal&quot;] is None or u[&quot;cal&quot;] &gt; LIMITS[&quot;cal_max_pct&quot;]:
        if u[&quot;recheck&quot;] is not None and u[&quot;recheck&quot;] &lt;= LIMITS[&quot;cal_max_pct&quot;]:
            return 3, &quot;校准未过（夹具）&quot;, f&quot;原工位残差 {u[&#39;cal&#39;]}% 超 {LIMITS[&#39;cal_max_pct&#39;]}%，换夹具复测 {u[&#39;recheck&#39;]}% 合格&quot;, \\
                   &quot;查原夹具接触电阻/漏电/合规电压；清洁或换探针后复测，暂扣该工位已校产品&quot;
        return 3, &quot;校准未过（非夹具）&quot;, f&quot;原工位残差 {u[&#39;cal&#39;]}%、换夹具 {u[&#39;recheck&#39;]}% 均超限&quot;, \\
               &quot;查参考源、校准算法/寄存器与产品一致性；先不要大批量返修&quot;
    if u[&quot;learn&quot;] != &quot;passed&quot;:
        if u[&quot;rest&quot;] &lt; LIMITS[&quot;rest_min_s&quot;] and &quot;OCV&quot; in u[&quot;err&quot;]:
            return 4, &quot;学习未过（静置条件）&quot;, f&quot;学习失败 ERR={u[&#39;err&#39;]}，静置仅 {u[&#39;rest&#39;]} s（要求≥{LIMITS[&#39;rest_min_s&#39;]} s）&quot;, \\
                   &quot;延长静置/等电芯到温后重跑学习；不要先判电芯坏或换芯片&quot;
        if &quot;Qmax&quot; in u[&quot;err&quot;]:
            return 4, &quot;学习未过（容量/配置）&quot;, f&quot;学习失败 ERR={u[&#39;err&#39;]}；容量/化学 ID/Qmax 配置或电芯容量需核对&quot;, \\
                   &quot;核对化学 ID、设计容量/Qmax 配置与电芯实际容量；再决定改配置或退电芯&quot;
        return 4, &quot;学习未过（其他）&quot;, f&quot;学习失败 ERR={u[&#39;err&#39;]}；静置 {u[&#39;rest&#39;]} s&quot;, \\
               &quot;按 ERR 位与学习前工况继续定位；保留日志，不要直接换芯片&quot;
    return 0, &quot;PASS&quot;, &quot;通信、读数、校准、学习四项均通过&quot;, &quot;放行&quot;


rows = [(u, triage(u)) for u in units]
print(&quot;产线误报排查（先通信、再读数、再校准、最后学习；构造数据）&quot;)
print(&quot;SN      ACK%   回读  Vg/V    Vd/V    Ig/A    Id/A   校准%  复测%  静置/s 学习/ERR            阶段  结论与动作&quot;)
for u, (stage, verdict, evidence, action) in rows:
    print(f&quot;{u[&#39;sn&#39;]:6s} {u[&#39;ack&#39;]:6.1f}  {&#39;OK&#39; if u[&#39;readback&#39;] else &#39;FAIL&#39;:4s}  {u[&#39;vg&#39;]:5.3f}  {u[&#39;vd&#39;]:5.3f}  &quot;
          f&quot;{u[&#39;ig&#39;]:+6.3f}  {u[&#39;id_&#39;]:+6.3f}  {fmt(u[&#39;cal&#39;], &#39;.2f&#39;):&gt;5s}  {fmt(u[&#39;recheck&#39;], &#39;.2f&#39;):&gt;5s}  {u[&#39;rest&#39;]:5d}  &quot;
          f&quot;{u[&#39;learn&#39;]:8s}/{u[&#39;err&#39;]:&lt;16s} {stage if stage else &#39;PASS&#39;:&gt;4}  {verdict}&quot;)

print()
print(&quot;逐台证据与处置：&quot;)
for u, (stage, verdict, evidence, action) in rows:
    print(f&quot;[{u[&#39;sn&#39;]}] 阶段 {stage if stage else &#39;PASS&#39;} · {verdict}&quot;)
    print(f&quot;  证据：{evidence}&quot;)
    print(f&quot;  动作：{action}&quot;)

by_stage = {}
for u, (stage, verdict, _, _) in rows:
    by_stage[stage] = by_stage.get(stage, 0) + 1
print()
print(&quot;汇总：&quot; + &quot;；&quot;.join(f&quot;阶段{k} {v} 台&quot; if k else f&quot;PASS {v} 台&quot; for k, v in sorted(by_stage.items())))
</code></pre><p> 输出按站统计：L2601 四项全过，放行；L2603 ACK 仅 86%、回读失败且 ERR 为 I²C timeout，停在第一站通信，不能继续校准；L2604 电压读数 0.820 V 而参考表 3.900 V，差 3080 mV，停在第二站读数，应查采样前端/开尔文/配置；L2602 校准残差 0.52%，换夹具复测 0.04%，停在第三站且判定为夹具问题；L2607 原工位 0.48%、换夹具 0.46% 均超限，指向非夹具；L2605 学习失败且静置只有 60 s、ERR 为 OCV unstable，停在第四站的“静置条件”；L2606 学习失败 ERR 为 Qmax out of range，停在第四站的“容量/配置”。七台中只有一台放行，另外六台没有一台需要“先换芯片”。 </p><pre><code>产线误报排查（先通信、再读数、再校准、最后学习；构造数据）
SN      ACK%   回读  Vg/V    Vd/V    Ig/A    Id/A   校准%  复测%  静置/s 学习/ERR            阶段  结论与动作
L2601   100.0  OK    3.901  3.900  -0.500  -0.498   0.03   0.02    600  passed  /-                PASS  PASS
L2602   100.0  OK    3.900  3.899  -0.502  -0.500   0.52   0.04    600  failed  /OCV unstable        3  校准未过（夹具）
L2603    86.0  FAIL  3.900  3.898  -0.501  -0.500      -      -      0  not_run /I2C timeout         1  通信未过
L2604   100.0  OK    0.820  3.900  -0.500  -0.500   0.04   0.03    600  not_run /-                   2  读数未过
L2605   100.0  OK    3.899  3.900  -0.502  -0.500   0.05   0.04     60  failed  /OCV unstable        4  学习未过（静置条件）
L2606   100.0  OK    3.901  3.900  -0.498  -0.500   0.06   0.05    600  failed  /Qmax out of range    4  学习未过（容量/配置）
L2607   100.0  OK    3.900  3.900  -0.500  -0.500   0.48   0.46    600  not_run /-                   3  校准未过（非夹具）

逐台证据与处置：
[L2601] 阶段 PASS · PASS
  证据：通信、读数、校准、学习四项均通过
  动作：放行
[L2602] 阶段 3 · 校准未过（夹具）
  证据：原工位残差 0.52% 超 0.2%，换夹具复测 0.04% 合格
  动作：查原夹具接触电阻/漏电/合规电压；清洁或换探针后复测，暂扣该工位已校产品
[L2603] 阶段 1 · 通信未过
  证据：ACK 86.0%（阈值≥99%）、回读失败；ERR=I2C timeout
  动作：先查探针/上拉/地弹与时钟拉伸；通信不稳时不要继续校准或学习，更不要换芯片
[L2604] 阶段 2 · 读数未过
  证据：电压差 3080 mV、电流差 0 mA；应查采样前端/开尔文/寄存器
  动作：查采样线、检流电阻开尔文点、ADC 配置与量程；先修读数再谈校准
[L2605] 阶段 4 · 学习未过（静置条件）
  证据：学习失败 ERR=OCV unstable，静置仅 60 s（要求≥300 s）
  动作：延长静置/等电芯到温后重跑学习；不要先判电芯坏或换芯片
[L2606] 阶段 4 · 学习未过（容量/配置）
  证据：学习失败 ERR=Qmax out of range；容量/化学 ID/Qmax 配置或电芯容量需核对
  动作：核对化学 ID、设计容量/Qmax 配置与电芯实际容量；再决定改配置或退电芯
[L2607] 阶段 3 · 校准未过（非夹具）
  证据：原工位残差 0.48%、换夹具 0.46% 均超限
  动作：查参考源、校准算法/寄存器与产品一致性；先不要大批量返修

汇总：PASS 1 台；阶段1 1 台；阶段2 1 台；阶段3 2 台；阶段4 2 台
</code></pre><div class="table-wrap"><table class="data"><caption>表 5 · Demo 七台工位记录的分诊结果（条件：构造记录；阈值 ACK≥99%、电压差≤20 mV、电流差≤50 mA、校准残差≤0.20%、静置≥300 s；数值为脚本实跑）</caption><thead><tr><th>SN</th><th>关键异常证据</th><th>第一失败站</th><th>判定</th><th>现场动作</th></tr></thead><tbody><tr><td>L2601</td><td>四项均在阈值内</td><td>—</td><td>PASS</td><td>放行</td></tr><tr><td>L2602</td><td>原工位 0.52%，换夹具 0.04%</td><td>3 校准</td><td>夹具问题（误报）</td><td>查原夹具接触电阻/漏电/合规；暂扣当班产品</td></tr><tr><td>L2603</td><td>ACK 86%，回读失败，I2C timeout</td><td>1 通信</td><td>通信未过</td><td>查探针/上拉/地弹；不要校准或学习</td></tr><tr><td>L2604</td><td>Vg 0.820 V vs Vd 3.900 V</td><td>2 读数</td><td>读数未过</td><td>查采样前端/开尔文/ADC 配置/量程</td></tr><tr><td>L2605</td><td>静置 60 s &lt; 300 s，OCV unstable</td><td>4 学习</td><td>静置条件不足</td><td>延长静置/等温后重跑；不要退电芯</td></tr><tr><td>L2606</td><td>Qmax out of range</td><td>4 学习</td><td>容量/配置待核</td><td>核对化学 ID/设计容量/Qmax；再决定配置或退料</td></tr><tr><td>L2607</td><td>0.48% / 0.46% 均超限</td><td>3 校准</td><td>非夹具，需查 DUT/参考源</td><td>换参考源复核；小批隔离；不要大批返修</td></tr></tbody></table></div><p> 注意 L2602 还有一个“学习 failed / OCV unstable”的记录，但分诊停在校准站，没有进入学习判断。这不是忽略学习，而是顺序原则：校准残差 0.52% 意味着读数/写入链路本身可能有偏差，此时学习失败很可能是结果；先把夹具与校准修好，再重跑学习，才能判断它是否真的失败。反过来，如果先看学习失败就退电芯，就会把夹具问题误判成电芯问题。 </p><h2 id="失效反例-学习失败退了两百颗电芯-根因是工位静置只有-60-秒" tabindex="-1">失效反例：学习失败退了两百颗电芯，根因是工位静置只有 60 秒 <a class="header-anchor" href="#失效反例-学习失败退了两百颗电芯-根因是工位静置只有-60-秒" aria-label="Permalink to &quot;失效反例：学习失败退了两百颗电芯，根因是工位静置只有 60 秒&quot;">​</a></h2><p><strong>现象：</strong>某产线更换测试夹具后，学习工位连续出现“学习失败 / OCV unstable”，比例从 2% 升到 35%；工艺与质量按“电芯不良”处理，退回两百多颗电芯，并让供应商分析。供应商测容量、内阻、自放电都正常。进一步查工位记录：换夹具后节拍从每台 8 分钟压到 5 分钟，学习前静置从 300 s 降到 60 s；新夹具的测试座接触电阻也偏高，但通信与读数在阈值边缘，未被拦下。 </p><p><strong>根因：</strong>两层叠加。第一，学习前静置不足：60 s 时 OCV 仍处于弛豫中，学习算法判定 OCV unstable；第二，新夹具接触电阻偏高导致采样/通信处于边界，使读出数据质量下降，学习更容易失败。电芯本身合格。把静置恢复 300 s、清洁/更换探针后，同一批“退回电芯”重测通过，误退率归零。 </p><p><strong>验证：</strong>①按工位/夹具/节拍分层统计学习失败率，确认换夹具与节拍压缩后开始上升；②读回 ERR 位与静置时间，确认 OCV unstable 与 60 s 静置相关；③取被退电芯在参考台上做容量/DCIR/自放电，结果正常；④在同一工位把静置延长到 300 s 复测，观察失败率下降；⑤检查新夹具接触电阻与 I²C 边沿，确认边界条件。这样就把“电芯不良”排除，定位到工艺与夹具。 </p><p><strong>对策：</strong>学习工位的静置/等温时间写进工艺参数并做防呆（不满足时间不能启动学习）；节拍变更必须走验证，不得直接压缩关键静置；夹具更换后先跑标准件与 GR&amp;R，确认通信/读数/校准在阈值内；学习失败先看 ERR 与工况，按“通信→读数→校准→学习”顺序分诊，不把学习失败直接退电芯；对已误退物料做复测与回流，修正供应商索赔与质量统计。 </p><div class="callout warn"><div class="callout-title">节拍是工艺参数，不是越快越好</div><p> 静置、等温、上电稳定、校准后冷却都是“看不见的工序”。把时间压掉，短期看产能上去了，长期会以误报、误退、客诉的形式回来。任何节拍变更都要重新验证 OCV 稳定性、学习成功率与校准残差分布；否则你测的不是产品，而是“赶时间的产品”。 </p></div><h2 id="现场排查的检查清单" tabindex="-1">现场排查的检查清单 <a class="header-anchor" href="#现场排查的检查清单" aria-label="Permalink to &quot;现场排查的检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先停手：</strong>确认当前件是否已换过、是否重刷过、是否清理过日志；先保存原始记录与工位号/夹具号/班次，再动手。</li><li><strong>第一站通信：</strong>统计 ACK/NACK/重试，读 ID/版本两次，看波形（上升时间、低电平、时钟拉伸、地弹）；不通过不进入下一站。</li><li><strong>第二站读数：</strong>在零电流/已知电压/恒温下与参考 DMM/源表比对；查开尔文、量程、缩放、符号、NTC 与寄存器配置；不通过不校准。</li><li><strong>第三站校准：</strong>先做夹具自检（接触、漏电、合规、参考件）；残差超限时换夹具/工位复测，区分夹具、DUT、参考源；按夹具隔离当班产品。</li><li><strong>第四站学习：</strong>读 ERR/状态，核对静置时间、温度、电流零点、化学 ID、设计容量/Qmax 窗口；静置/温度不足先重跑，不先退电芯。</li><li><strong>对照复现：</strong>同件多工位、金样电量计/电芯、标准件替换；确认故障跟着谁走，再决定换件或修测试系统。</li><li><strong>处理与留痕：</strong>误报修夹具/程序/节拍；真不良隔离返修/退料；灰色地带按不确定度与保护带处置；记录换前/换后复测与批次范围。</li><li><strong>回写与防再发：</strong>把本次根因加入分诊规则、夹具点检、节拍防呆与培训；跟踪同类误报率与误退率是否下降。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · 器件数据手册与技术参考手册：</strong>TI bq27z561、bq34z100-G1、bq40z50-R2，ADI/Maxim MAX17201，ST STC3115 等电量计的寄存器、ERR/状态位、学习条件与电气参数以对应厂商当前文档为准；本页 ERR 位定义与阈值含示例，不可直接套用。</li><li><strong>A 级 · NXP <em>I²C-bus specification and user manual</em>（UM10204，Rev. 7.0，2021）与 SMBus Specification：</strong>I²C/SMBus 时序、ACK/NACK、上拉与总线电容约束的规范依据；具体限值以规范与器件手册为准。</li><li><strong>A/B 级 · TI 电量计评估与量产工具文档（bqStudio、量产工具链说明，ti.com 当前版本）：</strong>学习流程、状态位、日志导出与产线校准的工程背景；具体命令与寄存器以文档为准。</li><li><strong>A 级 · IEC 61960-3:2017：</strong>便携式锂二次电芯/电池容量与测试条件；用于理解容量、倍率与学习窗口，具体条款以最新版本为准。</li><li><strong>B 级 · AIAG <em>Measurement Systems Analysis (MSA)</em> 第 4 版（2010）与 <em>Statistical Process Control (SPC)</em> 第 2 版（2005）：</strong>测量系统重复性/再现性、控制图与过程能力的方法；用于区分误报、灰色地带与真实过程变化。</li><li><strong>B 级 · IPC-A-610 与 J-STD-001、ANSI/ESD S20.20-2021：</strong>焊接/返修可接受性与 ESD 控制；用于夹具维护、返修与操作防护的现场要求。</li><li><strong>D 级 · 本页 Demo 与案例：</strong>L2601–L2607 的工位记录、阈值、七台分诊结果与“退两百颗电芯”的案例叙述均为构造/场景化，不对应任何真实产线、客户或批次；实际排查须以原始日志、波形、标准件与对照样为准。</li></ol><p> 边界：本页聚焦产线误报与不良的四站排查顺序，不展开完整 MES、SPC 控制图规则、夹具机械设计与供应商索赔流程；夹具自检的 2 线/4 线、漏电与合规细节见<a href="/gauge/05-design/production-test-interface.html">《产测接口与测试夹具》</a>；CPK 与测试系统分析见<a href="/gauge/06-validation/production-cpk-yield.html">《产线校准数据与 CPK》</a>；日志解析工具见<a href="/gauge/08-toolbox/gauge-log-analyzer.html">《电量计日志解析与寄存器回放》</a>；场景化根因分类与 RMA 闭环见<a href="/gauge/06-validation/field-rma-validation.html">《现场返回件复现与失效验证》</a>与<a href="/gauge/09-field/rma-log-evidence-loop.html">《现场日志采集与 RMA 闭环》</a>。 </p><p> 本页核对截至 2026-12；器件手册、I²C/SMBus 规范、AIAG/IPC/ESD 文档均可能换版，具体位定义、阈值、学习条件与工艺参数以官方最新文档与产品规范为准。Demo 仅依赖 Python 3 标准库，已在编写环境实跑；用于实际产线前，请替换为真实工位记录与经批准的阈值。 </p>`,43)])])}const g=d(n,[["render",r]]);export{h as __pageData,g as default};
