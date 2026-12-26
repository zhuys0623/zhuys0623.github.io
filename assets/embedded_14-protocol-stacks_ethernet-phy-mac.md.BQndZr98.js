import{_ as n,o as e,c as o,a6 as i}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"以太网 PHY/MAC bring-up：RMII/RGMII、自动协商与链路诊断","description":"从 RMII/RGMII 接口时钟、MDIO 寄存器解码到自动协商结果确认，给出 PHY/MAC bring-up 顺序、RGMII 时序预算与“link up 却丢包”的证据链。","frontmatter":{"title":"以太网 PHY/MAC bring-up：RMII/RGMII、自动协商与链路诊断","description":"从 RMII/RGMII 接口时钟、MDIO 寄存器解码到自动协商结果确认，给出 PHY/MAC bring-up 顺序、RGMII 时序预算与“link up 却丢包”的证据链。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/ethernet-phy-mac.md","filePath":"embedded/14-protocol-stacks/ethernet-phy-mac.md","lastUpdated":1798165895000}'),r={name:"embedded/14-protocol-stacks/ethernet-phy-mac.md"};function a(d,t,s,l,M,u){return e(),o("div",null,[...t[0]||(t[0]=[i(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · 以太网 PHY/MAC</div><h1>以太网 PHY/MAC bring-up：RMII/RGMII、自动协商与链路诊断</h1><p class="doc-lead"> 网口 bring-up 最常见的误判，是把 PHY 的 link up 当成“链路已经可用”。PHY 只完成了物理层与自动协商， MAC 的接口模式、时钟、DMA 与软件初始化任何一环没接上，现象都可能还是 ping 不通。本文先拆开管理面、 数据面与时钟三条线，再用 MDIO 寄存器解码、RGMII 时序预算和一份可运行 Python 模型，把“先看哪、 怎么算、何时不能只信 link 灯”讲成可执行的顺序。系统层面的缓冲与连接设计见 <a href="/embedded/04-engineering/network-stack.html">网络栈总览</a>。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-ETH-01</span><span class="chip">14 · 协议栈与接口</span><span class="chip">对象：MAC/PHY、网口驱动与硬件 bring-up</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 一块新板子从“PHY 地址能读到”到“能稳定传 1 Gbit/s”，中间隔着四类互相独立的问题：电源与复位、 MAC 与 PHY 之间的接口信号、自动协商的结果、以及 MAC 的收发配置。很多人一上来就在驱动里改 <code>ethtool</code> 参数，或者换网线、换交换机，这等于在四个未知量里同时试错。bring-up 的效率 取决于能否把每一层变成可单独读出的观测值：PHY 寄存器、时钟存在与否、接口时序、MAC 错误计数器。 本文按这条证据链展开，先建立接口和寄存器的物理图像，再进入可执行 Demo 与失效反例。 </p><div class="callout key"><div class="callout-title">先记住一个分界</div><p> PHY 的 link up 只说明对端与 PHY 在介质上完成了物理层同步和（通常的）自动协商，不代表 MAC 已经按正确位宽、 正确速率、正确双工收到帧。只有当 <strong>MAC 侧接收计数随流量增长、错误计数不涨、本机 ARP 请求能到达对端</strong>时， 才可以把问题交回协议栈或应用层。 </p></div><h2 id="现象-link-灯亮了-mac-却什么都没收到" tabindex="-1">现象：link 灯亮了，MAC 却什么都没收到 <a class="header-anchor" href="#现象-link-灯亮了-mac-却什么都没收到" aria-label="Permalink to &quot;现象：link 灯亮了，MAC 却什么都没收到&quot;">​</a></h2><p> 典型现场是：更换 PHY 或改板后，调试串口打印“PHY link up / 1000 Mbps full duplex”，但主机 ping 不通； 抓包工具在主机侧看不到任何 ARP 请求，或者只看到很慢的重传。另一种情况是链路灯常亮，但 <code>ip -s link</code> 里的 RX 包数增长远低于对端发送数，同时 <code>ethtool -S</code> 的 CRC、对齐或溢出计数在涨。 这两类现象都不该直接归因于“网线差”或“交换机坏了”，因为它们分别对应数据面没有通、数据面通了但有损伤。 </p><p> 还有一类是“时好时坏”：冷启动正常，重启 PHY 后不通；或 100 Mbit/s 总是正常，强开 1 Gbit/s 就丢包。 这类间歇性问题多数与复位时序、strap 采样、时钟稳定或时序余量有关，单看软件日志很难定位。因此 bring-up 的第一步不是写驱动，而是建立一个最小可观测闭环：能读 PHY 寄存器、能测到接口时钟、能看到 MAC 计数器。 </p><h2 id="rmii-与-rgmii-先算清引脚、时钟和时序预算" tabindex="-1">RMII 与 RGMII：先算清引脚、时钟和时序预算 <a class="header-anchor" href="#rmii-与-rgmii-先算清引脚、时钟和时序预算" aria-label="Permalink to &quot;RMII 与 RGMII：先算清引脚、时钟和时序预算&quot;">​</a></h2><p> MAC 与 PHY 之间的介质无关接口决定了引脚数、参考时钟与时序难度。MII 用 4 位并行数据、每个方向都有独立时钟； RMII 把数据位宽压到 2 位，改用统一的 50 MHz 参考时钟，以引脚数换时序余量；RGMII 用 4 位数据在时钟双沿传输， 在 1 Gbit/s 时时钟为 125 MHz，因此引脚不多但对 skew 很敏感。三者没有“越新越好”的绝对排序，关键看 SoC 支持哪种接口、PHY 选型与 PCB 约束。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 三种 MAC-PHY 接口的约束对比（以 802.3 与主流 RGMII/RMII 实践为条件，具体引脚复用与电平以 SoC 手册为准）</caption><thead><tr><th>接口</th><th>数据通路与时钟</th><th>速率</th><th>典型信号规模</th><th>时序关注点</th><th>适用条件</th></tr></thead><tbody><tr><td>MII</td><td>每方向 4 位，TX_CLK / RX_CLK 各自随速率</td><td>10 / 100 Mbit/s</td><td>约 16–18 根</td><td>并行总线建立/保持；源同步时钟</td><td>引脚充足、低速、希望时序最简单</td></tr><tr><td>RMII</td><td>每方向 2 位，共用 50 MHz REF_CLK</td><td>10 / 100 Mbit/s</td><td>约 9–11 根</td><td>50 MHz 参考时钟的来源、精度与走线</td><td>MCU 百兆口、引脚受限；MAC 与 PHY 至少一侧提供参考时钟</td></tr><tr><td>RGMII</td><td>每方向 4 位 DDR，125 / 25 / 2.5 MHz</td><td>10 / 100 / 1000 Mbit/s</td><td>约 12–14 根</td><td>时钟与数据的 skew；内部延迟（ID）由谁开启</td><td>千兆口、SoC 原生 RGMII；需要布线与延时约束</td></tr></tbody></table></div><p> 先做一道带宽算术，判断“时钟是否存在、频率是否对”：MII 在 100 Mbit/s 下每周期 4 位、25 MHz；RMII 每周期 2 位、 50 MHz，两者乘积都是 100 Mbit/s；RGMII 在 1 Gbit/s 下每周期 4 位、双沿共 8 位、时钟 125 MHz，乘积 1 Gbit/s。 如果示波器量到 125 MHz 时钟而链路只协商到 100 Mbit/s，PHY 与 MAC 的 RGMII 速率切换配置很可能不一致； 如果 RMII 的 50 MHz 根本没起振，则 MAC 与 PHY 都不可能正确采样。 </p><pre><code>接口带宽的“位宽 × 时钟 × 边沿”核对：
MII   100 Mbit/s = 4 bit × 25 MHz × 1 edge
RMII  100 Mbit/s = 2 bit × 50 MHz × 1 edge
RGMII 1 Gbit/s  = 4 bit × 125 MHz × 2 edges (DDR)
      100 Mbit/s 请求的 RGMII 时钟为 25 MHz，10 Mbit/s 为 2.5 MHz

RGMII 1 Gbit/s 单个时钟周期 8 ns；双沿采样时每个采样点间隔 4 ns。
所有 PHY 输出延迟、PCB skew 与接收端 setup/hold 都必须放进这 4 ns 里。
所以“100 Mbit/s 正常、千兆丢包”在时序问题中并不矛盾：20 ns 的半周期有 5 倍余量。
</code></pre><p> 关键工程决策是 RGMII 的时钟延迟放在哪一侧。RGMII v2.0 之后，PHY 与 MAC 常提供内部延迟选项，可由 strap、 设备树属性或寄存器开启。规则不是“都开”或“都不开”，而是让整条链路恰好只有一处提供所需的时钟-数据相位， 再用示波器在 MAC 引脚验证。两端都开或两端都不开，都可能让 1 Gbit/s 采样点落在数据跳变附近；即使常温下能通， 也会在温度、电压或器件批次变化后表现为偶发 CRC 错。RMII 则相反，重点是参考时钟只能由一方提供、走线短且 端接正确，时钟与数据同一源同步，通常不需要像 RGMII 那样讨论 DDR 采样相位。 </p><h2 id="mdio-读什么-clause-22-的关键寄存器" tabindex="-1">MDIO 读什么：Clause 22 的关键寄存器 <a class="header-anchor" href="#mdio-读什么-clause-22-的关键寄存器" aria-label="Permalink to &quot;MDIO 读什么：Clause 22 的关键寄存器&quot;">​</a></h2><p> 管理面是 bring-up 的“仪表盘”。以太网 PHY 的 Clause 22 管理接口用 MDC/MDIO 两根线读写 16 位寄存器， MDC 频率先按 2.5 MHz 及以下调通，再按收发器和 PHY 手册允许的范围提高；PHY 地址由 strap 或硬件引脚决定， 同一总线上每个 PHY 地址必须唯一。读寄存器时先确认 PHY ID（寄存器 2、3）符合预期，再去解释链路状态， 否则可能读到的是总线上另一个器件或被悬空的错误值。需要注意，不同 PHY 的扩展寄存器、延迟控制和 EEE 寄存器各不相同，不能用一份“通用寄存器表”代替手册。 </p><div class="table-wrap"><table class="data"><caption>表 2 · Clause 22 中最常用的寄存器与判读条件（位定义以 IEEE 802.3 管理章节为准，扩展位以 PHY 数据手册为准）</caption><thead><tr><th>寄存器</th><th>关键位</th><th>读之前/读之后要确认什么</th><th>常见误读</th></tr></thead><tbody><tr><td>0 · BMCR</td><td>bit 15 软复位；bit 12 自动协商使能；bit 9 重启协商；bit 8 全双工；bit 13/6 速率选择</td><td>软复位是自清零位，写入后等其回 0；速率/双工位是否与当前模式相符</td><td>自动协商使能时把 BMCR 速率位当作协商结果；复位后立刻读寄存器</td></tr><tr><td>1 · BMSR</td><td>bit 2 link；bit 5 自动协商完成；bit 4 远端故障；bit 8 扩展状态</td><td>link 是低电平锁存语义，链路中断后第一位保持 0，直到被读取；常需连读两次</td><td>只看 link 位不看 AN 完成位；把一次旧值当作实时状态</td></tr><tr><td>4 / 5 · ANAR / ANLPAR</td><td>10/100 全双工与半双工能力；低 5 位选择器</td><td>只在双方都声明支持时才算共同能力；它不表达 1000BASE-T</td><td>用 ANAR/ANLPAR 推导千兆能力</td></tr><tr><td>9 · 1000BASE-T 控制</td><td>bit 9/8 本端千兆全双工/半双工声明；bit 12–10 主从配置</td><td>确认本端是否声明千兆；主从模式只在两端都千兆时相关</td><td>用本端声明代替对端能力</td></tr><tr><td>10 · 1000BASE-T 状态</td><td>bit 12/11 对端千兆能力；bit 10/9 本端能力；bit 8 主从结果；bit 14/13 接收机状态</td><td>联合寄存器 9 判断共同千兆能力；主从结果与接收机是否正常</td><td>对端千兆能力从 ANLPAR 读取；忽略接收机状态位</td></tr></tbody></table></div><p> 一个常见细节是：自动协商不仅交换 10/100 能力，还在 1000BASE-T 的链路建立阶段完成主从（master/slave）裁决。 两端都声明千兆时，一端成为 master、另一端成为 slave；PHY 在寄存器 10 中报告裁决结果与收发机状态。 如果只检查 BMSR 的 link 和 AN complete 就认为“千兆没问题”，很容易漏掉主从配置失败、对端并未真正声明千兆等情况。 实际代码里应把“协商出的速率/双工”当作四个来源交叉确认的结果：BMCR 反映当前模式，BMSR 反映链路与协商状态， ANAR/ANLPAR 给 10/100 能力，寄存器 9/10 给千兆能力与结果。 </p><div class="callout note"><div class="callout-title">先确认“读的是谁”</div><p> MDIO 读回 0xFFFF 或 0x0000 通常比“值看起来不对”更值得先查：PHY 地址错、MDIO 上拉/走线问题、PHY 未退出复位、 MAC 的 MDIO 分频器设置不合理，都会造成读失败。确认方法不是反复复位，而是扫描地址并读 PHY ID（寄存器 2/3）， 对照手册中的 OUI 与型号字段，同时让 MDC 时钟先降到 2.5 MHz 以下验证。 </p></div><h2 id="可运行-demo-解码-mdio-回读与估算-rgmii-裕量" tabindex="-1">可运行 Demo：解码 MDIO 回读与估算 RGMII 裕量 <a class="header-anchor" href="#可运行-demo-解码-mdio-回读与估算-rgmii-裕量" aria-label="Permalink to &quot;可运行 Demo：解码 MDIO 回读与估算 RGMII 裕量&quot;">​</a></h2><p> 下面是一段只用 Python 标准库的脚本，场景是：bring-up 助手拿到同一块板子的两组寄存器回读值（构造样本，不是某颗 PHY 的实测日志）， 需要自动回答三个问题：当前是否链路就绪、协商出的最高共同能力是什么、RGMII 在 1 Gbit/s 下的静态时序余量还有多少。 脚本不依赖真实硬件，直接运行即可复算；把寄存器字典改成你从 MDIO 读出的值，就得到自己的判读结果。 </p><pre><code>import sys

# (register address, 16-bit value) -- constructed sample, not a captured vendor log.
READS = {
    &quot;BMCR&quot;: (0x00, 0x1140), &quot;BMSR&quot;: (0x01, 0x792D),
    &quot;ANAR&quot;: (0x04, 0x01E1), &quot;ANLPAR&quot;: (0x05, 0x01A1),
    &quot;1000C&quot;: (0x09, 0x0200), &quot;1000S&quot;: (0x0A, 0x7500),
}
READS_100M = {
    &quot;BMCR&quot;: (0x00, 0x3100), &quot;BMSR&quot;: (0x01, 0x792D),
    &quot;ANAR&quot;: (0x04, 0x01E1), &quot;ANLPAR&quot;: (0x05, 0x01A1),
    &quot;1000C&quot;: (0x09, 0x0000), &quot;1000S&quot;: (0x0A, 0x0000),
}


def bit(value, n):
    return (value &gt;&gt; n) &amp; 1


def decode(name, regs):
    bmcr, bmsr = regs[&quot;BMCR&quot;][1], regs[&quot;BMSR&quot;][1]
    anar, anlpar = regs[&quot;ANAR&quot;][1], regs[&quot;ANLPAR&quot;][1]
    gctl, gsts = regs[&quot;1000C&quot;][1], regs[&quot;1000S&quot;][1]
    link, an_done, an_en = bit(bmsr, 2), bit(bmsr, 5), bit(bmcr, 12)
    pairs = [(&quot;100BASE-TX full&quot;, 8), (&quot;100BASE-TX half&quot;, 7),
             (&quot;10BASE-T full&quot;, 6), (&quot;10BASE-T half&quot;, 5)]
    common = [label for label, n in pairs if bit(anar, n) and bit(anlpar, n)]
    # 1000BASE-T: local advertisement is register 9; partner is register 10.
    if bit(gctl, 9) and bit(gsts, 12):
        common.insert(0, &quot;1000BASE-T full&quot;)
    if bit(gctl, 8) and bit(gsts, 11):
        common.insert(1, &quot;1000BASE-T half&quot;)

    if not an_en:
        speed = &quot;1000&quot; if bit(bmcr, 6) else (&quot;100&quot; if bit(bmcr, 13) else &quot;10&quot;)
        duplex = &quot;full&quot; if bit(bmcr, 8) else &quot;half&quot;
        result = &quot;FORCED %sBASE-T %s&quot; % (speed, duplex)
    elif not link or not an_done:
        result = &quot;WAIT (link=%d, an_done=%d)&quot; % (link, an_done)
    elif not common:
        result = &quot;NO COMMON ABILITY&quot;
    else:
        result = &quot;RESOLVED &quot; + common[0]
        if common[0].startswith(&quot;1000&quot;):
            result += &quot; / &quot; + (&quot;master&quot; if bit(gsts, 8) else &quot;slave&quot;)
            result += &quot; / local_rx_ok=%d remote_rx_ok=%d&quot; % (
                bit(gsts, 14), bit(gsts, 13))

    print(&quot;[%s]&quot; % name)
    print(&quot;  BMCR=0x%04X BMSR=0x%04X ANAR=0x%04X ANLPAR=0x%04X&quot;
          % (bmcr, bmsr, anar, anlpar))
    print(&quot;  1000C=0x%04X 1000S=0x%04X common=%s&quot;
          % (gctl, gsts, &quot;,&quot;.join(common) if common else &quot;none&quot;))
    print(&quot;  =&gt; &quot; + result)


def rgmii_margin(edge_ns, tco_min, tco_max, pcb_skew, setup, hold):
    usable = edge_ns - setup - hold
    uncertainty = (tco_max - tco_min) + 2 * pcb_skew
    return usable, uncertainty, usable - uncertainty


decode(&quot;sample A&quot;, READS)
decode(&quot;sample B&quot;, READS_100M)
u, unc, margin = rgmii_margin(4.0, 0.8, 2.0, 0.20, 0.8, 0.4)
print(&quot;RGMII 1G: usable=%.2f ns uncertainty=%.2f ns margin=%.2f ns&quot;
      % (u, unc, margin))
print(&quot;RGMII 100M same assumptions: margin=%.2f ns&quot;
      % rgmii_margin(20.0, 0.8, 2.0, 0.20, 0.8, 0.4)[2])
</code></pre><p> 运行方式：把代码保存为 <code>phy_check.py</code>，执行 <code>python phy_check.py</code>（Python 3.8 及以上， 无第三方依赖）。预期输出如下；这不是硬件实测，而是脚本对输入样本的计算结果： </p><pre><code>$ python phy_check.py
[sample A]
  BMCR=0x1140 BMSR=0x792D ANAR=0x01E1 ANLPAR=0x01A1
  1000C=0x0200 1000S=0x7500 common=1000BASE-T full,100BASE-TX full,100BASE-TX half,10BASE-T half
  =&gt; RESOLVED 1000BASE-T full / master / local_rx_ok=1 remote_rx_ok=1
[sample B]
  BMCR=0x3100 BMSR=0x792D ANAR=0x01E1 ANLPAR=0x01A1
  1000C=0x0000 1000S=0x0000 common=100BASE-TX full,100BASE-TX half,10BASE-T half
  =&gt; RESOLVED 100BASE-TX full
RGMII 1G: usable=2.80 ns uncertainty=1.60 ns margin=1.20 ns
RGMII 100M same assumptions: margin=17.20 ns
</code></pre><p> 第一条输出说明：双方都声明千兆全双工时，即使 10/100 能力也同时存在，也应选最高共同能力；主从结果与接收机状态 要一起看。第二条说明：把两端寄存器 9 的千兆声明清掉后，结果回落到 100BASE-TX 全双工，而不是“只要 BMSR 的 AN complete 为 1 就一定是千兆”。RGMII 部分则把 4 ns 采样间隔、PHY 输出偏差、PCB skew 与 MAC setup/hold 折成一个静态余量： 在 1 Gbit/s 只剩 1.2 ns，而在 100 Mbit/s 的 20 ns 半周期下有 17.2 ns，所以同一块板在百兆正常、千兆偶发丢包并不奇怪。 </p><p> 验证与边界：改 <code>ANLPAR</code> 为 <code>0x0041</code>、<code>1000S</code> 为 0，看脚本是否回落到 10 Mbit/s 半双工； 把 <code>BMSR</code> 的 bit 5 清零，看它是否停在 WAIT。脚本只覆盖 Clause 22 的公开语义，不处理 Clause 45 扩展寄存器、 厂商私有延迟控制、EEE 或 1000BASE-T 强制主从；时序算式是静态预算示意，不是 RGMII 合规验收，真正的验收以 PHY/MAC 手册、MAC 引脚示波器波形和板级仿真为准。生产代码读取完整 16 位寄存器后应先做地址与 PHY ID 校验，再进入这段判读。 </p><h2 id="自动协商-为什么不要用强制模式-先通再说" tabindex="-1">自动协商：为什么不要用强制模式“先通再说” <a class="header-anchor" href="#自动协商-为什么不要用强制模式-先通再说" aria-label="Permalink to &quot;自动协商：为什么不要用强制模式“先通再说”&quot;">​</a></h2><p> 自动协商的实质是双方各发一页能力，再取最高共同能力；对 10/100 而言主要是速率与半/全双工，对 1000BASE-T 而言还包含 主从裁决与更复杂的链路训练。只要一端开自动协商、另一端被强制为 100 Mbit/s 全双工，强制端就可能并行检测出 对端的能力并进入半双工；两端看似都“link up”，实际一边全双工、一边半双工，单向大流量时冲突与重传会显著上升。 这类问题在 ping 这种小包测试里往往看不出来，必须看双工结果与冲突/错误计数。 </p><p> 因此规则是：链路两端要么都自动协商，要么在确认 PHY 支持的前提下两端都显式强制且参数一致。对于 1000BASE-T， 通常不应强制，因为千兆 PHY 的链路建立依赖自动协商中的主从过程；要限制速率，应通过“只声明允许的能力”来做， 而不是把 AN 关闭。主从也应优先交给自动协商裁决；只有在两端都能确认、且调试工具链支持时，才考虑手动配置。 </p><ol class="steps"><li><strong>电源、复位与 strap</strong>：确认所有 PHY 电源域与 IO 电平上电完成，复位脉宽与释放时刻满足手册；读 strap 对应的 PHY 地址、接口模式、延迟与自动协商配置，写到测试记录里。</li><li><strong>时钟</strong>：RMII 确认 50 MHz 的来源与起振；RGMII 确认 125/25/2.5 MHz 随速率切换；用示波器量到 MAC 引脚而不是只看晶振。</li><li><strong>读 PHY ID</strong>：在较低 MDC 频率下扫描地址，确认 OUI 与型号字段和 BOM 一致，排除地址冲突与悬空。</li><li><strong>软复位与声明</strong>：写 BMCR 软复位并等其自清零，按产品目标只声明支持的 10/100/1000 能力；需要限制时改声明而不是关 AN。</li><li><strong>重启协商并等结果</strong>：清掉旧锁存，确认 BMSR 的 AN complete 与 link；读 BMCR、ANAR/ANLPAR、寄存器 9/10 交叉确认速率、双工与主从。</li><li><strong>配置 MAC 接口</strong>：让 MAC 的 RGMII/MII 模式、速率、双工与协商结果一致；确认 PHY 与 MAC 只有一处开启所需的 RGMII 延迟。</li><li><strong>初始化 DMA 与 netif</strong>：让接收描述符先挂好、再清中断、再使能收发；确认 MAC 计数器能随 ARP 请求增长。</li><li><strong>分层验证</strong>：先 ARP 请求/应答，再 ICMP，再 TCP；同时记录两端速率、双工与错误计数，最后才上 iperf 或业务流量。</li></ol><h2 id="失效反例-link-up-但-ping-丢包-根因在-rgmii-接收延迟" tabindex="-1">失效反例：link up 但 ping 丢包，根因在 RGMII 接收延迟 <a class="header-anchor" href="#失效反例-link-up-但-ping-丢包-根因在-rgmii-接收延迟" aria-label="Permalink to &quot;失效反例：link up 但 ping 丢包，根因在 RGMII 接收延迟&quot;">​</a></h2><p> 某网关板使用千兆 PHY 与 SoC 原生 RGMII，硬件 bring-up 后百兆模式稳定，强制千兆时链路灯正常、协商也显示 1000BASE-T full， 但 ping 丢包约 30%，大包吞吐更低。主机侧 <code>ethtool -S</code> 的 RX CRC 与对齐错误随流量上升，TX 侧无冲突计数， 对端交换机端口也有对应错误。网线、交换机端口和电源都已替换，问题不变。这个证据组合把范围缩到“帧在物理/接口层受损”， 而不是 TCP、ARP 或应用。 </p><p> 用示波器在 MAC 引脚的 RGMII RX_CLK 与 RXD/RX_CTL 上观察，发现接收时钟边沿几乎落在数据跳变窗口内，setup 余量不足。 继续查 strap 与 PHY 扩展寄存器，发现新硬件版本改了 PHY 默认的 RX 内部延迟，而设备树仍按旧默认值工作， 等于“PHY 没开延迟，MAC 也没开延迟”。百兆时半周期 20 ns，时序迟到一点仍能采到；千兆半周期只有 4 ns，于是大量采样错误。 把延迟改由 PHY 提供（并按新版本 strap 固定）后，CRC 错误归零，iperf 恢复；关闭延迟再复测可以重现，证明因果成立。 </p><pre><code>现场计数器示例（示意，未在本机执行；数值仅用于说明形态）：
$ ethtool -S eth0 | egrep &#39;rx_crc|rx_align|rx_frame|tx_collision|tx_carrier&#39;
     rx_crc_errors: 18432
     rx_align_errors: 5120
     rx_frame_errors: 2048
     tx_collision: 0
     tx_carrier: 0

判读：RX 侧 CRC/对齐错持续增长，TX 无冲突 → 优先查接口时序/信号完整性；
      若双工不匹配，通常还伴随冲突或晚冲突计数，且两端协商结果不一致。
</code></pre><p> 这类反例的修复不是“把网线换粗”或“再复位几次”，而是三件事：确认 PHY 的延迟配置在 strap、寄存器与设备树中一致； 确认 MAC 侧没有重复开启同类延迟；用示波器或板级仿真确认张开的时序余量，并在全温度范围、三种速率下复测。 若调整后仍偶发错误，再查参考时钟抖动、电源纹波、端接与地回流；仅凭 ping 正常无法证明千兆可以长期稳定， 至少要跑双向大包、短包与温箱条件，并盯住 PHY/MAC 的错误计数。 </p><h2 id="诊断路径-从-没-link-到-丢包-各看什么" tabindex="-1">诊断路径：从“没 link”到“丢包”各看什么 <a class="header-anchor" href="#诊断路径-从-没-link-到-丢包-各看什么" aria-label="Permalink to &quot;诊断路径：从“没 link”到“丢包”各看什么&quot;">​</a></h2><p> 把故障按“读不到 → 没 link → link 但协商不对 → 协商对但没流量 → 有流量但误码/丢包 → 误码无但应用慢”排成证据阶梯， 可以避免在同一层反复换件。下面这张表给出每一跳的最小证据与常见根因；表里的工具名是 Linux 与通用调试手段， MCU 裸机环境用寄存器打印、逻辑分析仪或示波器替代即可。 </p><div class="table-wrap"><table class="data"><caption>表 3 · PHY/MAC bring-up 的证据阶梯（先看本端数据面证据，再与对端和协议栈交叉；仅适用于物理层与 MAC 层定位）</caption><thead><tr><th>现象</th><th>先取证据</th><th>常见根因</th><th>下一步</th></tr></thead><tbody><tr><td>读不到 PHY ID</td><td>MDIO 扫描、MDC 波形、PHY 供电与复位</td><td>地址错、MDIO 上拉/走线、PHY 未退出复位、MDC 太快</td><td>降 MDC 频率、查 strap、量复位与电源时序</td></tr><tr><td>PHY 有 ID，但始终没 link</td><td>BMSR link/AN 位、对端端口状态、链路两端速率声明</td><td>接口时钟未起、差分对/变压器、对端强制模式不匹配、声明交集为空</td><td>量 RMII/RGMII 时钟与介质信号，统一两端 AN 设置</td></tr><tr><td>link up，但只协商到 100 Mbit/s</td><td>ANAR/ANLPAR、寄存器 9/10、对端端口配置</td><td>只声明了百兆、千兆被关闭、对端强制百兆、线缆类别不足</td><td>核对双方声明与线缆，检查 PHY 千兆控制位</td></tr><tr><td>link up，MAC 收包计数不涨</td><td>接口模式/位宽、MAC 速率双工、RGMII 延迟、DMA 使能</td><td>MAC 未按协商结果配置、延迟两侧都没开、接收描述符未挂、MAC 过滤把包丢了</td><td>量 MAC 引脚时序，查 MAC 配置寄存器与接收计数</td></tr><tr><td>有 ARP/ICMP 但大流量丢包</td><td>MAC/PHY 错误计数、FIFO 溢出、CRC/对齐错、对端错误计数</td><td>时序余量不足、FIFO 太小、中断/DMA 处理慢、双工不匹配</td><td>先看错误计数属于 TX 还是 RX，再定位到时序、缓冲或调度</td></tr><tr><td>ping 正常，吞吐上不去</td><td>速率/双工、协商能力、drop/overrun、CPU 与协议栈统计</td><td>协商在百兆、驱动缓冲不足、协议栈窗口、应用读取慢</td><td>确认真实链路速率后，转 <a href="/embedded/14-protocol-stacks/ethernet-dma-driver.html">DMA 驱动</a> 与协议栈章节</td></tr></tbody></table></div><p> 表中“link up，MAC 收包计数不涨”和“有 ARP 但大流量丢包”需要不同的下一步：前者优先看配置与接口时序， 后者优先看错误计数、DMA 与缓冲。不要因为 ping 通了，就把所有问题都交给 TCP；也不要因为大流量才丢， 就认定是交换机问题。把“本端 PHY 状态、本端 MAC 计数、对端计数、协议栈统计”四类证据放在同一时间轴上， 才能区分是物理损伤、配置错误、资源不足还是应用行为。 </p><div class="callout warn"><div class="callout-title">三个容易越界的判断</div><ul><li><strong>用百兆经验判断千兆</strong>：百兆正常不能证明 RGMII 时序合格，千兆把半周期压到 4 ns，很多“偶发”问题只在这里出现。</li><li><strong>把自动协商当开关</strong>：关闭 AN 不等于固定速率；双工不匹配、千兆主从缺失都可能制造“link 正常但不通”。</li><li><strong>只看 link 灯</strong>：灯通常由 PHY 驱动，反映物理层状态，不反映 MAC 的位宽、DMA、过滤或协议栈是否正常。</li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><div class="sources"><ol><li><b>A</b>：IEEE 802.3-2022（Ethernet）——Clause 22 管理接口、Clause 28 自动协商、1000BASE-T 相关条款；寄存器位定义与状态机语义以标准原文为准。</li><li><b>A</b>：RMII Specification（RMII Consortium，Revision 1.2）——RMII 信号、50 MHz 参考时钟与收发时序的原始规范。</li><li><b>A</b>：RGMII Specification（Version 2.0）——RGMII 双沿采样、内部延迟与信号定义；具体 PHY 是否支持、如何配置以器件手册为准。</li><li><b>A</b>：Microchip LAN8742A、TI DP83867IR、Realtek RTL8211F 等 PHY 数据手册——引脚、strap、寄存器、延迟与复位要求；本文不引用具体参数值，选型时按实际型号查表。</li><li><b>A</b>：目标 SoC 的参考手册与以太网控制器章节（如 STM32、NXP i.MX 系列的 Ethernet/RGMII 章节）——MAC 速率/双工配置、MDIO 时钟与 DMA 初始化顺序。</li><li><b>B</b>：Linux 内核 <code>Documentation/networking/</code> 中的 PHY 与以太网驱动文档、<code>drivers/net/phy/</code> 源码——PHY 库、设备树与 <code>ethtool</code> 的工程用法；版本差异需按所用内核核对。</li><li><b>C</b>：以太网与计算机网络的通用教材（如 Spurgeon《Ethernet: The Definitive Guide》、Kurose &amp; Ross《Computer Networking: A Top-Down Approach》）——自动协商、CSMA/CD 与双工不匹配的机理说明。</li><li><b>D</b>：本文失效反例来自常见工程现场的脱敏复盘，链路条件与计数器形态为真实问题类型；具体数值与 RGMII 时序预算为构造算例，不能当作器件合规值或量产验收依据。</li></ol></div><p> 边界说明：本文聚焦 PHY/MAC 接口 bring-up 与物理层可见证据，不展开 TCP、lwIP 或应用协议；系统级缓冲、连接与吞吐预算见 <a href="/embedded/04-engineering/network-stack.html">网络栈总览</a>，协议帧与错误模式的基础见 <a href="/embedded/04-engineering/communication-protocols.html">通信协议与错误模式</a>。截至 2026-12，接口标准与厂商寄存器 仍在演进，实际设计应以所用 PHY、SoC 与内核版本的官方文档为准；本文的 MDIO 样本与输出是脚本计算结果，不是某一型号的实测值。 </p>`,41)])])}const I=n(r,[["render",a]]);export{c as __pageData,I as default};
