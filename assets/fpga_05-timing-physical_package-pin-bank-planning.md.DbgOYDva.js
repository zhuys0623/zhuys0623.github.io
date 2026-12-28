import{_ as o,o as n,c as u,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"封装、引脚与 I/O Bank 协同：从 Bank 电平到 PCB 逃逸的物理预算","description":"3.3 V 的 I2C 被放进 1.2 V 的 DDR Bank，原理图不报错，首板却不认；16 位总线与 8 颗 LED 又挤爆同一个 Bank 的电流预算。本文把电平域、时钟引脚、差分对、SSO 电流与 BGA 逃逸折成一张引脚审计表，并给出可运行脚本。","frontmatter":{"title":"封装、引脚与 I/O Bank 协同：从 Bank 电平到 PCB 逃逸的物理预算","description":"3.3 V 的 I2C 被放进 1.2 V 的 DDR Bank，原理图不报错，首板却不认；16 位总线与 8 颗 LED 又挤爆同一个 Bank 的电流预算。本文把电平域、时钟引脚、差分对、SSO 电流与 BGA 逃逸折成一张引脚审计表，并给出可运行脚本。","outline":[2,3]},"headers":[],"relativePath":"fpga/05-timing-physical/package-pin-bank-planning.md","filePath":"fpga/05-timing-physical/package-pin-bank-planning.md","lastUpdated":1798321525000}'),q={name:"fpga/05-timing-physical/package-pin-bank-planning.md"};function e(i,t,d,r,s,B){return n(),u("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">FPGA · 05 时序与物理 · 封装与引脚规划</div><h1>封装、引脚与 I/O Bank 协同：从 Bank 电平到 PCB 逃逸的物理预算</h1><p class="doc-lead"> 一块四通道采集板把 3.3 V 的 I2C 摆进 1.2 V 的 DDR Bank，又把 16 位 3.3 V 总线与 8 颗 LED 塞进 同一个 180 mA 预算的 Bank：原理图能画、工具能过，首板却 I2C 无应答、满载后 ADC 误码。引脚规划 不是填一张分配表，而是电平域、时钟引脚、差分对、电流回流与 PCB 逃逸的共同预算。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-TIM-PIN</span><span class="chip">维度：封装、引脚与 I/O Bank 物理协同</span><span class="chip">适用：FPGA 原理图/引脚规划、Bank 电压与 PCB 逃逸评审</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-引脚表-都连上了-首板却不认" tabindex="-1">一、工程现场：引脚表“都连上了”，首板却不认 <a class="header-anchor" href="#一、工程现场-引脚表-都连上了-首板却不认" aria-label="Permalink to &quot;一、工程现场：引脚表“都连上了”，首板却不认&quot;">​</a></h2><p> 某四通道采集板的 FPGA 需要接 1.2 V DDR4、1.8 V ADC 源同步接口、3.3 V SPI/I2C、16 位 3.3 V 并行 总线、8 颗状态 LED 与一路 PCIe 参考时钟。引脚分配在原理图阶段被当成“把网络名拖到球上”的体力活： I2C 被顺手放进 DDR 所在的 1.2 V Bank；16 位总线与 LED 都塞进 3.3 V 的 B0；ADC 时钟接到普通 IO； PCIe 100 MHz 参考时钟接到 B1 的普通引脚；一对 ADC 数据线的正负端被分到不相邻的两个球上。 </p><p> 首板现象很分散：I2C 扫描不到从设备，示波器看到 SCL 只有约 1.2 V 高电平；ADC 常温能采，满载与 高温时偶发坏点；PCIe 链路始终停在 Detect；某一 bit 的 ADC 数据抖动明显。工具里的约束都能写、 报告也能出，因为这些问题大多不是“约束语法”错，而是引脚所处的电源域、专用资源与回流路径 根本不成立。 </p><p> 更麻烦的是，这些问题会互相掩盖：I2C 不响应被当成从设备地址错，ADC 坏点被当成电源噪声，PCIe 不训练被当成均衡参数没调好。团队花了两周换从设备、加去耦、扫均衡，最后才发现引脚表本身就有 五处物理矛盾。首板返工把 I2C、ADC 时钟、差分对与 PCIe 参考时钟全部重新落位，并重新评估了 B0 的电流预算；改版后功能恢复，但已经错过了原定的样机节点。 </p><div class="callout warn"><div class="callout-title">原理图不检查 Bank 电平，工具也只检查你写下的规则</div><p> Bank 的 VCCO 只有一个值，同一 Bank 里所有输出标准的电平上限都受它约束；把 3.3 V 开漏 I2C 放进 1.2 V Bank，硬件上拉不上去，软件也不会报错。引脚规划必须在原理图定稿前做一次“物理可行性” 审计：电平、时钟专用引脚、差分对、GT 参考时钟、银行电流与封装逃逸六项逐条过，而不是等首板 调不出来再改板。 </p></div><h2 id="二、四本账-电平、时钟、封装与电流" tabindex="-1">二、四本账：电平、时钟、封装与电流 <a class="header-anchor" href="#二、四本账-电平、时钟、封装与电流" aria-label="Permalink to &quot;二、四本账：电平、时钟、封装与电流&quot;">​</a></h2><p> 引脚规划可以拆成四本账。第一本是电平账：每个 Bank 的 VCCO、参考电压 VREF、输入标准与上下拉 决定信号能不能正确识别；第二本是时钟与差分账：全局时钟输入、源同步时钟、GT 参考时钟与差分对 都只能落在特定引脚或 quad 上；第三本是封装账：BGA 球的位置、硬核列、GT quad、时钟区域与 PCB 逃逸层数，决定“引脚够不够、走线出不出得来”；第四本是电流与回流账：同一 Bank 同时翻转的输出 数量、驱动强度、地弹与去耦，决定满载时信号还能不能保持余量。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 引脚规划的四本账、责任人与失败症状（按原理图阶段应先查的顺序排列）</caption><thead><tr><th>账本</th><th>关键输入</th><th>典型失败</th><th>该找谁确认</th></tr></thead><tbody><tr><td>电平与电源域</td><td>VCCO、VREF、IO 标准、板级电源轨</td><td>I2C 拉不高、输入过压、Bank DRC 报错</td><td>原理图 + 器件引脚/SelectIO 手册</td></tr><tr><td>时钟与差分</td><td>时钟专用引脚、差分对、GT refclk、源同步关系</td><td>时钟进不了专用网络、差分对内偏斜、PCIe 不锁定</td><td>时钟资源、SelectIO 与收发器手册</td></tr><tr><td>封装与 PCB 逃逸</td><td>球位、quad、层叠、差分耦合、引脚交换规则</td><td>内圈扇不出、走线交叉、DQS 组被拆散</td><td>封装/PCB 设计指南与板厂叠层</td></tr><tr><td>电流与回流</td><td>驱动强度、同时翻转数、地引脚、去耦与 SSO</td><td>地弹、眼高收缩、ADC 误码、EMI 变差</td><td>IBIS/电源完整性仿真与实测</td></tr></tbody></table></div><h2 id="三、bank-兼容性-先看-vcco-再看-vref-与标准" tabindex="-1">三、Bank 兼容性：先看 VCCO，再看 VREF 与标准 <a class="header-anchor" href="#三、bank-兼容性-先看-vcco-再看-vref-与标准" aria-label="Permalink to &quot;三、Bank 兼容性：先看 VCCO，再看 VREF 与标准&quot;">​</a></h2><p> 每个 I/O Bank 由一路 VCCO 供电，支持哪些单端/差分标准、允许多大输入电压，都取决于 Bank 类型 （如 7 Series 的 HR/HP，UltraScale/UltraScale+ 的 HP/HD 等）与器件数据手册。原理图上最容易犯的 错误，是把“IO 标准名字一样”当成“可以任意摆”：LVCMOS33 需要 3.3 V 的 VCCO；LVDS 通常需要与 器件规定匹配的 1.8 V 或 2.5 V Bank；SSTL12/DDR4 需要 1.2 V 与 VREF。一个 Bank 只能有一个 VCCO， 所以 3.3 V 与 1.2 V 的外设绝不可能靠“写两套标准”共存。 </p><p> VREF 是第二道约束。SSTL、HSTL 等标准需要参考电压，VREF 引脚在同一 Bank 内共享；如果 Bank 里 还要混入大量单端信号，既要确认 VREF 的可用引脚，也要确认噪声与去耦不会把参考电平拉偏。开漏 接口（I2C、部分中断线）靠外部上拉到目标电压，如果 Bank 的 VCCO 是 1.2 V，而外部上拉到 3.3 V， 输入/输出结构会通过上拉或钳位路径承受不该有的电压，既可能不识别，也可能违反绝对最大额定值。 </p><p> 还要区分“能输出”与“能接收”。有些 IO 标准允许输入电压高于 VCCO 一定范围，有些则不允许； 混合电压系统里，3.3 V 器件送进 1.8 V Bank 的信号即使当前电平能被勉强识别，也会通过钳位二极管 向电源倒灌，长期可靠性与上电时序都成问题。稳妥做法是先按电源域把外设分组，再逐组确认 Bank 类型、VCCO、VREF、输入容限与上拉电压；跨域信号要么换 Bank，要么加电平转换，不要把“仿真读到 高电平”当作兼容证据。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常见接口的 Bank 电平需求与易错点（示例；具体支持范围以所用器件 SelectIO 手册与引脚表为准）</caption><thead><tr><th>接口</th><th>典型 Bank 条件</th><th>常见误用</th><th>检查动作</th></tr></thead><tbody><tr><td>3.3 V SPI/UART/LED</td><td>3.3 V VCCO 的 HR/HD 类 Bank</td><td>与 DDR 的 1.2 V 共用 Bank；输入过压</td><td>按 VCCO 分组；核对输入容限与上下拉</td></tr><tr><td>1.8 V LVDS 源同步</td><td>支持 LVDS 的 1.8 V Bank；时钟与数据同 Bank/邻近</td><td>时钟接普通 IO；差分对跨 Bank</td><td>查时钟专用引脚与差分对球位</td></tr><tr><td>DDR4/DDR3 接口</td><td>1.2 V/1.5 V Bank、VREF、DQS 组与字节通道规则</td><td>自行重排 DQS 字节组或拆散差分时钟</td><td>优先使用 IP/引脚规划器生成，不手改关键 ball</td></tr><tr><td>I2C/开漏 3.3 V</td><td>3.3 V VCCO；外部上拉到 3.3 V</td><td>放进 1.2 V Bank 或与 1.8 V 外设混用</td><td>核对上拉电压、输入结构与总线电容</td></tr><tr><td>PCIe/GT 参考时钟</td><td>GT quad 的专用 refclk 引脚，经 IBUFDS_GTE 类原语</td><td>接普通 HR/HP IO 或走错 quad</td><td>查收发器手册的 quad/refclk 球位与时钟拓扑</td></tr><tr><td>普通单端输出总线</td><td>同 Bank 同标准；按驱动强度累加电流</td><td>16 位全开、LED 同 Bank，忽略 SSO</td><td>按同时翻转比例做 Bank 电流预算</td></tr></tbody></table></div><h2 id="四、封装与-pcb-逃逸-引脚位置决定走线能否出来" tabindex="-1">四、封装与 PCB 逃逸：引脚位置决定走线能否出来 <a class="header-anchor" href="#四、封装与-pcb-逃逸-引脚位置决定走线能否出来" aria-label="Permalink to &quot;四、封装与 PCB 逃逸：引脚位置决定走线能否出来&quot;">​</a></h2><p> BGA 封装把引脚从“原理图节点”变成“PCB 上的球位”。外圈两排可以直接在顶层扇出，内圈必须打过孔 或穿到内层，逃逸层数与板层数、线宽/线距、过孔尺寸、球间距一起决定。pinout 不是逻辑问题：同一个 信号换一颗球，可能从“顶层直接出”变成“多两个过孔、多一段残桩”；一对差分信号被分开，或者 参考平面被分割，就会把眼图余量吃掉。早期选型时就要把“需要的接口数、差分对数、GT quad 数、 其余 IO 数”与封装的球数、硬核位置、可用 Bank 放在一张图上核对。 </p><p> 最高速的接口要先定：GT/PCIe 的 lane 属于哪个 quad、参考时钟从哪颗球进、能否与相邻 lane 共用 refclk；DDR 的 DQS 组、地址/命令与时钟必须按 IP 的规则落位；源同步 ADC 的随路时钟要在时钟专用 引脚上，数据对尽量与时钟同 Bank、同方向、长度匹配。剩余按钮、LED 与低速总线再填空。不同 Bank 的电源/地引脚数量、回流路径与去耦也要在 pinout 阶段留出，而不是最后“哪里有空塞哪里”。 </p><p> 引脚交换也有边界。为了逃逸而交换两根同组、同标准、同方向的总线引脚，通常只需同步更新约束； 但 DDR 的 DQS 字节组、差分对正负端、GT lane 极性与参考时钟、时钟专用引脚不能随意换。某项目 为绕开一个过孔交换了 DDR 字节组内的两根线，功能测试正常，校准余量却从 0.32 UI 掉到 0.18 UI， 高温下开始丢数据。最终按 IP 的字节组规则恢复落位，并把“允许交换”的白名单交给 Layout，而不是 让布线工程师凭经验改球。 </p><pre><code>Bank 输出电流预算（引脚规划阶段的启发式；非最终 SI 签核）：
  I_bank = Σ（输出引脚 drive_mA × 同时翻转比例）
  示例 B0：SPI 3×4 mA + LED 8×6 mA + 16 位总线 16×10 mA = 12 + 48 + 160 = 220 mA
  若预算 180 mA：220 mA 超 40 mA（122%）；即使按 70% 同时翻转，也有 154 mA，只剩 26 mA 余量
读法：直流累加只是上界，真正的地弹/眼高要看 IBIS、SSO 与回流；但连静态预算都超的 Bank 不应放行。</code></pre><h2 id="五、可运行-demo-引脚表与-bank-规则审计" tabindex="-1">五、可运行 Demo：引脚表与 Bank 规则审计 <a class="header-anchor" href="#五、可运行-demo-引脚表与-bank-规则审计" aria-label="Permalink to &quot;五、可运行 Demo：引脚表与 Bank 规则审计&quot;">​</a></h2><p> 下面的脚本用一份“教学器件画像”（5 个 Bank、各自 VCCO/电流预算/时钟引脚/GT refclk 引脚）审计 两版引脚表：Rev A 是首板问题清单，Rev B 是修正后的分配。规则覆盖 VCCO 与 IO 标准匹配、时钟 专用引脚、差分对同 Bank 且相邻、GT 参考时钟专用引脚、Bank 输出电流预算。脚本只依赖标准库， 换项目时替换 Bank 画像与端口表即可。 </p><pre><code># pin_bank_audit.py —— 引脚表 / I/O Bank 规则审计（教学用器件画像）
BANKS = {
    &quot;B0&quot;: {&quot;vcco&quot;: 3.3, &quot;budget_ma&quot;: 180.0, &quot;cc_pins&quot;: {&quot;P_B0_03&quot;, &quot;P_B0_04&quot;}},
    &quot;B1&quot;: {&quot;vcco&quot;: 1.8, &quot;budget_ma&quot;: 150.0, &quot;cc_pins&quot;: {&quot;P_B1_02&quot;, &quot;P_B1_03&quot;, &quot;P_B1_10&quot;, &quot;P_B1_11&quot;}},
    &quot;B2&quot;: {&quot;vcco&quot;: 1.2, &quot;budget_ma&quot;: 200.0, &quot;cc_pins&quot;: {&quot;P_B2_04&quot;, &quot;P_B2_05&quot;}},
    &quot;B3&quot;: {&quot;vcco&quot;: 1.8, &quot;budget_ma&quot;: None, &quot;gt_ref_pins&quot;: {&quot;GT_REF0&quot;, &quot;GT_REF1&quot;}},
    &quot;B4&quot;: {&quot;vcco&quot;: 3.3, &quot;budget_ma&quot;: 200.0, &quot;cc_pins&quot;: set()},
}
STD_VCCO = {&quot;LVCMOS33&quot;: 3.3, &quot;OD33&quot;: 3.3, &quot;LVCMOS18&quot;: 1.8, &quot;LVDS18&quot;: 1.8,
            &quot;SSTL12&quot;: 1.2, &quot;HCSL18&quot;: 1.8}
def P(name, bank, pin, std, direction=&quot;in&quot;, diff=False, clk=False,
      gtref=False, drive=0.0):
    return dict(name=name, bank=bank, pin=pin, std=std, direction=direction,
                diff=diff, clk=clk, gtref=gtref, drive=drive)
def rev_a():
    p = [
        P(&quot;sys_clk&quot;, &quot;B0&quot;, &quot;P_B0_03&quot;, &quot;LVCMOS33&quot;, &quot;in&quot;, clk=True),
        P(&quot;spi_clk&quot;, &quot;B0&quot;, &quot;P_B0_05&quot;, &quot;LVCMOS33&quot;, &quot;out&quot;, drive=4.0),
        P(&quot;spi_mosi&quot;, &quot;B0&quot;, &quot;P_B0_06&quot;, &quot;LVCMOS33&quot;, &quot;out&quot;, drive=4.0),
        P(&quot;spi_miso&quot;, &quot;B0&quot;, &quot;P_B0_07&quot;, &quot;LVCMOS33&quot;, &quot;in&quot;),
        P(&quot;spi_cs_n&quot;, &quot;B0&quot;, &quot;P_B0_08&quot;, &quot;LVCMOS33&quot;, &quot;out&quot;, drive=4.0),
        P(&quot;uart_tx&quot;, &quot;B1&quot;, &quot;P_B1_04&quot;, &quot;LVCMOS18&quot;, &quot;out&quot;, drive=4.0),
        P(&quot;uart_rx&quot;, &quot;B1&quot;, &quot;P_B1_05&quot;, &quot;LVCMOS18&quot;, &quot;in&quot;),
        P(&quot;adc_clk_p&quot;, &quot;B1&quot;, &quot;P_B1_08&quot;, &quot;LVDS18&quot;, &quot;in&quot;, diff=True, clk=True),
        P(&quot;adc_clk_n&quot;, &quot;B1&quot;, &quot;P_B1_09&quot;, &quot;LVDS18&quot;, &quot;in&quot;, diff=True),
        P(&quot;ddr_clk_p&quot;, &quot;B2&quot;, &quot;P_B2_04&quot;, &quot;SSTL12&quot;, &quot;in&quot;, diff=True, clk=True),
        P(&quot;ddr_clk_n&quot;, &quot;B2&quot;, &quot;P_B2_05&quot;, &quot;SSTL12&quot;, &quot;in&quot;, diff=True),
        P(&quot;i2c_scl&quot;, &quot;B2&quot;, &quot;P_B2_20&quot;, &quot;OD33&quot;, &quot;out&quot;, drive=3.0),
        P(&quot;i2c_sda&quot;, &quot;B2&quot;, &quot;P_B2_21&quot;, &quot;OD33&quot;, &quot;bidir&quot;, drive=3.0),
        P(&quot;pcie_refclk&quot;, &quot;B1&quot;, &quot;P_B1_06&quot;, &quot;HCSL18&quot;, &quot;in&quot;, gtref=True),
    ]
    for i in range(4):
        p.append(P(f&quot;adc_data{i}_p&quot;, &quot;B1&quot;, f&quot;P_B1_{12 + 2 * i:02d}&quot;, &quot;LVDS18&quot;, &quot;in&quot;, diff=True))
        p.append(P(f&quot;adc_data{i}_n&quot;, &quot;B1&quot;, f&quot;P_B1_{13 + 2 * i:02d}&quot;, &quot;LVDS18&quot;, &quot;in&quot;, diff=True))
    for x in p:                      # 仅 Rev A：pair2 的负端被挪到 20
        if x[&quot;name&quot;] == &quot;adc_data2_n&quot;:
            x[&quot;pin&quot;] = &quot;P_B1_20&quot;
    for i in range(8):
        p.append(P(f&quot;ddr_dq{i}&quot;, &quot;B2&quot;, f&quot;P_B2_{10 + i:02d}&quot;, &quot;SSTL12&quot;, &quot;bidir&quot;, drive=8.0))
        p.append(P(f&quot;led{i}&quot;, &quot;B0&quot;, f&quot;P_B0_{30 + i:02d}&quot;, &quot;LVCMOS33&quot;, &quot;out&quot;, drive=6.0))
    for i in range(16):
        p.append(P(f&quot;bus{i}&quot;, &quot;B0&quot;, f&quot;P_B0_{40 + i:02d}&quot;, &quot;LVCMOS33&quot;, &quot;out&quot;, drive=10.0))
    return p
def rev_b():
    p = rev_a()
    for x in p:
        if x[&quot;name&quot;] == &quot;adc_clk_p&quot;:
            x[&quot;pin&quot;] = &quot;P_B1_10&quot;
        elif x[&quot;name&quot;] == &quot;adc_clk_n&quot;:
            x[&quot;pin&quot;] = &quot;P_B1_11&quot;
        elif x[&quot;name&quot;] == &quot;adc_data2_n&quot;:
            x[&quot;pin&quot;] = &quot;P_B1_17&quot;
        elif x[&quot;name&quot;] in (&quot;i2c_scl&quot;, &quot;i2c_sda&quot;):
            x[&quot;bank&quot;] = &quot;B0&quot;
            x[&quot;pin&quot;] = &quot;P_B0_22&quot; if x[&quot;name&quot;] == &quot;i2c_scl&quot; else &quot;P_B0_23&quot;
        elif x[&quot;name&quot;] == &quot;pcie_refclk&quot;:
            x[&quot;bank&quot;] = &quot;B3&quot;
            x[&quot;pin&quot;] = &quot;GT_REF0&quot;
    for x in p:                        # 高 8 位总线移到 B4
        if x[&quot;name&quot;] in {f&quot;bus{i}&quot; for i in range(8, 16)}:
            x[&quot;bank&quot;] = &quot;B4&quot;
            x[&quot;pin&quot;] = f&quot;P_B4_{10 + int(x[&#39;name&#39;][3:]):02d}&quot;
    return p
def audit(ports):
    errors, warns = [], []
    # 1) IO 标准与所在 Bank 的 VCCO 兼容
    bad = [x for x in ports if abs(BANKS[x[&quot;bank&quot;]][&quot;vcco&quot;] - STD_VCCO[x[&quot;std&quot;]]) &gt; 1e-9]
    for bank in sorted({x[&quot;bank&quot;] for x in bad}):
        names = [x[&quot;name&quot;] for x in bad if x[&quot;bank&quot;] == bank]
        vcco = BANKS[bank][&quot;vcco&quot;]
        need = sorted({STD_VCCO[x[&quot;std&quot;]] for x in bad if x[&quot;bank&quot;] == bank})
        errors.append(f&quot;VCCO_IO: {bank} VCCO={vcco:.2f} V，{&#39;, &#39;.join(names)} 需要 {need[0]:.2f} V&quot;)
    # 2) 专用时钟输入引脚
    for x in ports:
        if x[&quot;clk&quot;] and x[&quot;pin&quot;] not in BANKS[x[&quot;bank&quot;]].get(&quot;cc_pins&quot;, set()):
            errors.append(f&quot;CLOCK_PIN: {x[&#39;name&#39;]} @ {x[&#39;pin&#39;]} 不在 {x[&#39;bank&#39;]} 的时钟引脚集合&quot;)
    # 3) 差分对同 Bank 且相邻（引脚号相差 1）
    diffs = {x[&quot;name&quot;][:-2]: x for x in ports if x[&quot;diff&quot;] and x[&quot;name&quot;].endswith(&quot;_p&quot;)}
    dn = {x[&quot;name&quot;][:-2]: x for x in ports if x[&quot;diff&quot;] and x[&quot;name&quot;].endswith(&quot;_n&quot;)}
    for stem in sorted(diffs):
        a, b = diffs[stem], dn.get(stem)
        ok = b is not None and a[&quot;bank&quot;] == b[&quot;bank&quot;] and abs(int(a[&quot;pin&quot;][-2:]) - int(b[&quot;pin&quot;][-2:])) == 1
        if not ok:
            errors.append(f&quot;DIFF_PAIR: {res_name(a)}/{res_name(b)} = {a[&#39;pin&#39;]}/{b[&#39;pin&#39;] if b else &#39;-&#39;} 不同 Bank 或不相邻&quot;)
    # 4) GT 参考时钟必须落在 GT Bank 的专用 pin
    for x in ports:
        if x[&quot;gtref&quot;] and x[&quot;pin&quot;] not in BANKS[x[&quot;bank&quot;]].get(&quot;gt_ref_pins&quot;, set()):
            errors.append(f&quot;GT_REFCLK: {x[&#39;name&#39;]} @ {x[&#39;pin&#39;]} 不在 GT bank 专用参考时钟引脚&quot;)
    # 5) Bank 输出电流预算（方向为 out/bidir，按 drive 求和）
    used = {}
    for x in ports:
        if x[&quot;direction&quot;] in (&quot;out&quot;, &quot;bidir&quot;):
            used[x[&quot;bank&quot;]] = used.get(x[&quot;bank&quot;], 0.0) + x[&quot;drive&quot;]
    for bank, ma in sorted(used.items()):
        budget = BANKS[bank][&quot;budget_ma&quot;]
        if budget is None:
            continue
        pct = ma / budget * 100
        if ma &gt; budget:
            errors.append(f&quot;BANK_CURRENT: {bank} {ma:.0f} mA &gt; {budget:.0f} mA（超 {ma - budget:.0f} mA，{pct:.0f}%）&quot;)
        elif pct &gt; 80:
            warns.append(f&quot;BANK_CURRENT: {bank} {ma:.0f} mA 达预算 {pct:.0f}%（&gt;80%）&quot;)
    return errors, warns, used
def res_name(x):
    return x[&quot;name&quot;] if x else &quot;MISSING&quot;
for label, ports in ((&quot;Rev A&quot;, rev_a()), (&quot;Rev B&quot;, rev_b())):
    errors, warns, used = audit(ports)
    print(f&quot;== {label} 引脚表审计 ==&quot;)
    for e in errors:
        print(&quot;  [ERROR]&quot;, e)
    for w in warns:
        print(&quot;  [WARN ]&quot;, w)
    cur = &quot;  &quot;.join(f&quot;{b} {used.get(b, 0):.0f}/{BANKS[b][&#39;budget_ma&#39;]:.0f} mA&quot;
                    for b in (&quot;B0&quot;, &quot;B1&quot;, &quot;B2&quot;, &quot;B4&quot;))
    print(&quot;  Bank 输出电流:&quot;, cur)
    print(f&quot;  结果: {&#39;FAIL&#39; if errors else &#39;PASS&#39;}（{len(errors)} errors, {len(warns)} warnings）&quot;)</code></pre><p>运行 <code>python pin_bank_audit.py</code>，本机实际输出如下：</p><pre><code>== Rev A 引脚表审计 ==
  [ERROR] VCCO_IO: B2 VCCO=1.20 V，i2c_scl, i2c_sda 需要 3.30 V
  [ERROR] CLOCK_PIN: adc_clk_p @ P_B1_08 不在 B1 的时钟引脚集合
  [ERROR] DIFF_PAIR: adc_data2_p/adc_data2_n = P_B1_16/P_B1_20 不同 Bank 或不相邻
  [ERROR] GT_REFCLK: pcie_refclk @ P_B1_06 不在 GT bank 专用参考时钟引脚
  [ERROR] BANK_CURRENT: B0 220 mA &gt; 180 mA（超 40 mA，122%）
  Bank 输出电流: B0 220/180 mA  B1 4/150 mA  B2 70/200 mA  B4 0/200 mA
  结果: FAIL（5 errors, 0 warnings）
== Rev B 引脚表审计 ==
  [WARN ] BANK_CURRENT: B0 146 mA 达预算 81%（&gt;80%）
  Bank 输出电流: B0 146/180 mA  B1 4/150 mA  B2 64/200 mA  B4 80/200 mA
  结果: PASS（0 errors, 1 warnings）</code></pre><p> 输出把四本账落到具体引脚。Rev A 有五类错误：I2C 在 1.2 V Bank 需要 3.3 V；ADC 时钟不在时钟 专用引脚；ADC 数据对 2 的正负端不相邻；PCIe 参考时钟不在 GT Bank 的专用引脚；B0 电流 220 mA 超 180 mA 预算 22%。Rev B 把 I2C 搬到 B0、ADC 时钟换到专用引脚、数据对 2 改回相邻球、PCIe 参考时钟落到 GT_REF0，并把总线高 8 位分到 B4：错误清零，B0 降到 146 mA（81%），仍建议留出 余量或降低驱动强度。注意这次审计不检查 PCB 逃逸与信号完整性，只回答“引脚分配在电气与专用 资源上是否自洽”。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 两版引脚表的关键差异与审计结果（条件：教学器件画像；电流单位为 mA）</caption><thead><tr><th>检查项</th><th>Rev A</th><th>Rev B</th><th>说明</th></tr></thead><tbody><tr><td>I2C 所在 Bank</td><td>B2，VCCO 1.2 V</td><td>B0，VCCO 3.3 V</td><td>开漏 3.3 V 必须与 3.3 V Bank 同域</td></tr><tr><td>ADC 时钟引脚</td><td>P_B1_08，非专用</td><td>P_B1_10，时钟专用</td><td>源同步时钟进入专用时钟网络</td></tr><tr><td>ADC 数据对 2</td><td>16 / 20，不相邻</td><td>16 / 17，相邻</td><td>差分对需同 Bank、相邻球位</td></tr><tr><td>PCIe 参考时钟</td><td>B1 普通 IO</td><td>B3 的 GT_REF0</td><td>GT refclk 只能走专用引脚与原语</td></tr><tr><td>B0 输出电流</td><td>220 mA（122%）</td><td>146 mA（81%）</td><td>总线高 8 位移到 B4，仍留余量</td></tr></tbody></table></div><div class="callout tip"><div class="callout-title">把引脚表变成可执行规则</div><p> 在原理图阶段就把引脚表导出为 CSV/电子表格，连同 Bank 画像跑一遍审计；任何“临时改一个脚”都 重跑。审计脚本要固定版本、随原理图一起提交。等到 PCB 画完再发现 Bank 电压不兼容，改一颗球 就可能连带改 DDR 字节组、差分对与叠层，代价是首板返工。 </p></div><h2 id="六、失效反例-能编译的引脚表-物理上不一定成立" tabindex="-1">六、失效反例：能编译的引脚表，物理上不一定成立 <a class="header-anchor" href="#六、失效反例-能编译的引脚表-物理上不一定成立" aria-label="Permalink to &quot;六、失效反例：能编译的引脚表，物理上不一定成立&quot;">​</a></h2><p><strong>反例一：混压与 VREF 污染。</strong>某板把 3.3 V 开漏中断与 1.8 V 的 LVDS 接收放进同一 Bank，软件靠 FPGA 内部上拉勉强读到高电平，却在高低温下时有时无；同时 LVDS 的共模与 VREF 被 3.3 V 域的开关噪声污染，眼高收缩。后来把中断搬到 3.3 V Bank、LVDS 单独成组，问题消失。教训是 Bank 分组要按“电源域 + 噪声域”而不是按“功能都叫 IO”。 </p><p><strong>反例二：占空比与 SSO。</strong>某 3.3 V Bank 同时驱动 16 位并行总线、8 颗 LED 与 SPI， 单看每个引脚都合规；总线从 0x00 翻到 0xFF 时地弹把相邻 ADC 的采样电平抬了几十毫伏，误码只在 特定数据码型出现。后来降低驱动强度、把 LED 移到另一 Bank、增加地回流与去耦，并在约束里把 总线输出延迟与驱动档位固定，误码消失。引脚规划要把“哪些输出会同时翻转”写进预算。 </p><p><strong>反例三：GT refclk 与差分对。</strong>PCIe 参考时钟被接到普通 IO，仿真功能正常，板子 却不训练；ADC 差分对的正负端被分到不相邻的两个球，一对内长度差 3 mm，眼图只在内侧张开。前者 必须走 GT quad 的专用 refclk 与时钟原语，后者要按差分对规则重排球位并在 PCB 上等长。这类错误 在功能仿真里完全看不到，必须靠引脚规则审计与版图复核提前拦住。 </p><p><strong>反例四：改完引脚忘了约束。</strong>某项目把时钟从普通 IO 换到专用引脚后，XDC 里的 <code>create_clock</code> 仍指着旧端口名，工具把新时钟当作未约束网络；系统能启动，但时序报告 只检查了旧时钟域，数据接口的建立余量从头到尾没人算过。修复是把引脚表作为唯一源头，生成引脚 约束与时钟约束，并在每次改脚后重跑 <code>check_timing</code> 与时钟报告。引脚审计只能保证 “球与 Bank 自洽”，约束同步才能保证“报告算的是真实引脚”。 </p><h2 id="七、检查清单-从原理图到-pcb-的引脚签核" tabindex="-1">七、检查清单：从原理图到 PCB 的引脚签核 <a class="header-anchor" href="#七、检查清单-从原理图到-pcb-的引脚签核" aria-label="Permalink to &quot;七、检查清单：从原理图到 PCB 的引脚签核&quot;">​</a></h2><ol class="steps"><li><b>先定高速与前排接口。</b>列出 GT/PCIe lane、DDR 字节组、源同步时钟与差分对，先占 quad 与专用球，再分配低速 IO。</li><li><b>按 VCCO 给 Bank 分组。</b>同一 Bank 只留一种 VCCO；核对 IO 标准、VREF、开漏上拉与输入容限，避免混压。</li><li><b>跑专用引脚规则。</b>时钟输入、GT refclk、差分对、DDR DQS 组逐项核对；不拿普通 IO 当时钟或 GT 参考时钟。</li><li><b>做电流预算。</b>按驱动强度与同时翻转比例累加每个 Bank 的输出电流，超 80% 预算就降驱、分组或换 Bank。</li><li><b>评估封装逃逸。</b>用 pinout 工具或板厂确认内圈扇出、层数、过孔、差分耦合与参考平面；预留测试点与去耦位置。</li><li><b>固定引脚并生成约束。</b>把最终引脚表导出为 XDC/PCB 网表；引脚交换只允许在同组、同标准、同规则内进行，并同步更新约束。</li><li><b>回标时序与 SI。</b>引脚位置变化会影响输入/输出延迟、SSO 与眼图；改脚后重跑 IO 约束、SI 仿真与上板眼图。</li><li><b>留证据。</b>归档 Bank 画像、引脚审计输出、修订号与例外理由；量产烧录前再核对一次 bank 电压与关键引脚。</li></ol><p> 引脚规划处在原理图、封装与 PCB 的交界处，越早做越便宜。相关阅读：IO 标准、端接与源同步预算见 <a href="/fpga/05-timing-physical/high-speed-io.html">高速 IO 与源同步接口</a>； 板级走线与余量见 <a href="/fpga/05-timing-physical/board-timing-budget.html">板级时序预算</a>； IO 电气基础见 <a href="/fpga/01-foundation/io-logic-levels.html">IO 标准、源同步接口与端接</a>； 硬核列与封装落位见 <a href="/fpga/05-timing-physical/floorplan-congestion.html">Floorplan、布局与拥塞</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>7 Series FPGAs SelectIO Resources User Guide</em> (UG471) 与 <em>UltraScale Architecture SelectIO Resources User Guide</em> (UG571)</strong>：Bank 类型、VCCO/VREF、IO 标准、时钟引脚与差分/源同步资源；支持范围随器件与速度等级变化。</li><li><strong>[A] AMD/Xilinx, <em>7 Series FPGAs Packaging and Pinout</em> (UG475) 与 <em>UltraScale Architecture Packaging and Pinout</em> (UG575)</strong>：球位、Bank 归属、专用引脚与封装选项；实际引脚以具体封装 pinout 文件为准。</li><li><strong>[A] AMD/Xilinx GT 收发器用户指南（UG476/UG576/UG578，按器件族选择）</strong>：GT quad、参考时钟专用引脚、IBUFDS_GTE 类时钟原语与 lane 映射规则。</li><li><strong>[A] AMD/Xilinx, <em>UltraScale Architecture PCB Design User Guide</em> (UG583) 与 <em>7 Series FPGAs PCB Design Guide</em> (UG483)</strong>：BGA 扇出、叠层、电源/地平面、去耦与高速 IO 布局建议。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Using Constraints</em> (UG903)</strong>：引脚分配、IO 标准、IO 延迟约束与 DRC；引脚交换后必须同步更新约束。</li><li><strong>[B] Intel/Altera 引脚规划器与对应器件 I/O、封装手册</strong>：Bank 电压、专用引脚与 pinout 的同类规则；具体行为与约束语法以所用 Quartus 版本为准。</li><li><strong>[D] 工程经验与构造算例</strong>：Bank 画像、端口表、电流值与两版审计结果均为教学构造，由本机 Python 脚本生成；不代表任何具体器件或板卡的引脚签核结论。</li></ul><p> 截至 2026-12，Bank 电压范围、时钟/GT 专用引脚与封装球位以 AMD/Xilinx、Intel/Altera 对应器件的 官方手册与 pinout 文件为准；本文的 Bank 画像与“180 mA 预算”等数字为教学假设，真实项目应按 输出标准、驱动档位、同时翻转比例与 IBIS/电源完整性结果重算。SSO 电流累加只是规划阶段的上界 启发式，不能替代地弹、回流与眼图仿真；引脚审计也不能验证 PCB 逃逸与 SI，二者需要版图与实测闭环。 </p>`,38)])])}const c=o(q,[["render",e]]);export{p as __pageData,c as default};
