import{_ as a,o as d,c as e,a6 as o}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"AXI 协议检查 Demo：SVA 断言、边界用例与回归门禁","description":"以 AXI4-Lite 与 AXI4-Stream 的常见违例为线索，给出可复用的协议断言、能运行的事务检查器与边界用例矩阵；把“数据读回都对”升级为可自动判定的协议回归门禁。","frontmatter":{"title":"AXI 协议检查 Demo：SVA 断言、边界用例与回归门禁","description":"以 AXI4-Lite 与 AXI4-Stream 的常见违例为线索，给出可复用的协议断言、能运行的事务检查器与边界用例矩阵；把“数据读回都对”升级为可自动判定的协议回归门禁。","outline":[2,3]},"headers":[],"relativePath":"fpga/06-verification/axi-protocol-checker-demo.md","filePath":"fpga/06-verification/axi-protocol-checker-demo.md","lastUpdated":1798114082000}'),r={name:"fpga/06-verification/axi-protocol-checker-demo.md"};function i(c,t,n,l,A,s){return d(),e("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">FPGA · 06 验证与调试 · 协议检查</div><h1>AXI 协议检查 Demo：SVA 断言、边界用例与回归门禁</h1><p class="doc-lead"> “读回的数据都对”不代表接口合规：VALID 在反压时掉一拍、B 响应早于 W 数据、TVALID 依赖 TREADY，这些违例在宽容的测试平台里可能一路绿灯，换一个主设备或互联就挂死。本文把 AXI4-Lite 与 AXI4-Stream 的协议规则拆成可检查项，给出 SVA 断言、可运行的 Python 事务检查器与回归门禁，并说明如何用边界用例和变异测试验证“检查器本身有效”。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-VER-AXI</span><span class="chip">维度：协议验证与回归</span><span class="chip">适用：AXI4-Lite / AXI4-Stream 接口检查</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-读回数据全对-换主设备后写全丢了" tabindex="-1">工程现场：读回数据全对，换主设备后写全丢了 <a class="header-anchor" href="#工程现场-读回数据全对-换主设备后写全丢了" aria-label="Permalink to &quot;工程现场：读回数据全对，换主设备后写全丢了&quot;">​</a></h2><p> 一个 AXI4-Lite 从设备在项目内验证了一整轮：驱动发写请求、读回寄存器、比对数据，全部通过。验证平台的 SVA 只写了“BVALID 出现即采样 BRESP”，测试任务看到 <code>bvalid</code> 为高就读响应，没有等 <code>bvalid &amp;&amp; bready</code>。换到 SoC 平台接上互联后，主机报写超时，寄存器值时而更新、时而不更新。 </p><p> 抓总线波形后发现两处问题：从设备在 W 数据尚未握手时就拉高了 <code>BVALID</code>；而在 <code>BREADY = 0</code> 的下一拍，从设备又把 <code>BVALID</code> 撤了，改成再下一拍重新给。项目内平台因为“看到 BVALID 就采样”，根本没察觉；SoC 互联严格按 <code>BVALID &amp;&amp; BREADY</code> 判定，第一拍没握手、第二拍又没采样到，于是写响应丢失。数据比对测试全过，接口却是不合规的。 </p><div class="callout key"><div class="callout-title">协议检查与数据比对是两件事</div><p> 计分板回答“传过来的数据对不对”，协议检查回答“这部分数据是以合法时序和握手传过来的吗”。前者可以在数据全对的情况下漏掉所有握手违例；后者不检查数据语义。两者必须并行，且都要有明确的失败判定与回归门禁。 </p></div><h2 id="检查器放在哪一层-断言、监视器与计分板" tabindex="-1">检查器放在哪一层：断言、监视器与计分板 <a class="header-anchor" href="#检查器放在哪一层-断言、监视器与计分板" aria-label="Permalink to &quot;检查器放在哪一层：断言、监视器与计分板&quot;">​</a></h2><p> 一个完整的接口验证环境通常分三层：最底层是协议断言，逐拍检查 VALID/READY 稳定性与通道约束；中间是事务监视器，只在 <code>VALID &amp;&amp; READY</code> 握手拍采样，拼出完整读写事务，并检查响应顺序与数量；最上层是计分板，比对事务数据与期望。形式工具可以复用前两层的性质做证明，随机仿真则三层一起跑。只写其中一层，都会留下盲区。 </p><p> 本文的 Demo 用 Python 事务检查器覆盖 AXI4-Lite 与 AXI4-Stream 的典型稳定性与顺序规则；SVA 负责在仿真/形式工具里逐拍抓同类违例；计分板的数据比对可参考 <a href="/fpga/02-hdl/axi-stream-packet-pipeline.html">AXI4-Stream 数据包流水线</a> 中的实现。更深入的 SVA 采样语义、空真与覆盖见 <a href="/fpga/06-verification/sva-assertions.html">SystemVerilog 断言</a>；完整协议 VIP 的选型与使用见 <a href="/fpga/06-verification/vip-protocol-verification.html">VIP 与协议验证</a>。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 接口验证三层分工与能力边界</caption><thead><tr><th>层次</th><th>实现方式</th><th>能发现</th><th>发现不了</th><th>典型盲区</th></tr></thead><tbody><tr><td>协议断言</td><td>SVA / 并发断言，绑定到端口</td><td>VALID 掉落、载荷变化、顺序违例、非法响应</td><td>数据语义错误、跨事务计数</td><td>前件零命中；只写弱断言</td></tr><tr><td>事务监视器</td><td>C++/SV/Python 检查握手与计数器</td><td>响应多于请求、B/R 提前、读写计数不匹配</td><td>不一致的合法延迟、吞吐不足</td><td>只按 VALID 采样、不看 READY</td></tr><tr><td>计分板</td><td>参考模型 + 期望队列</td><td>数据错误、丢包、重复、乱序</td><td>握手违例与协议时序</td><td>只比数据总数，不比包边界</td></tr><tr><td>形式验证</td><td>assume/assert 或等价性检查</td><td>所有允许输入下的性质违例</td><td>未写的性质与规格外行为</td><td>假设过强、覆盖零命中</td></tr><tr><td>协议 VIP</td><td>厂商或开源 AXI VIP</td><td>完整规范范围的协议检查与压力</td><td>项目特有的语义约束</td><td>配置错误、只跑默认场景</td></tr></tbody></table></div><h2 id="axi4-lite-五个通道的稳定性与顺序规则" tabindex="-1">AXI4-Lite：五个通道的稳定性与顺序规则 <a class="header-anchor" href="#axi4-lite-五个通道的稳定性与顺序规则" aria-label="Permalink to &quot;AXI4-Lite：五个通道的稳定性与顺序规则&quot;">​</a></h2><p> AXI4-Lite 是 AXI4 的轻量映射子集，没有 ID、突发与乱序，只有 32 位地址/数据（可参数化）与五个通道：写地址 AW、写数据 W、写响应 B、读地址 AR、读数据 R。它没有 WLAST，每笔写由一次 AW 握手与一次 W 握手组成，且两者可以任意先后到达；从设备必须等 AW 与 W 都完成之后才能给出 B 响应。读方向由 AR 发起，R 只能在 AR 之后出现，且每次 AR 对应一次 R。 </p><p> 稳定性规则适用于所有通道：<code>VALID</code> 一旦拉高，在对应 <code>READY</code> 握手之前不得撤销，载荷（地址、数据、选通、响应）也不得变化。源端不得等 <code>READY</code> 再决定是否拉高 <code>VALID</code>；协议还要求接口上不存在 <code>VALID</code> 到 <code>READY</code> 的组合路径，工程上通常把地址/数据/响应寄存器化，避免组合环与长路径。复位期间所有 <code>VALID</code> 必须为低。 </p><div class="table-wrap"><table class="data"><caption>表 2 · AXI4-Lite 关键协议规则与检查方式（AMBA AXI 规范，以所用版本为准）</caption><thead><tr><th>通道 / 规则</th><th>要求</th><th>断言或检查方式</th><th>常见违例</th></tr></thead><tbody><tr><td>AW 稳定</td><td>AWVALID 拉高后保持到 AWREADY；AWADDR/AWPROT 稳定</td><td><code>awvalid &amp;&amp; !awready |=&gt; awvalid &amp;&amp; $stable(awaddr)</code></td><td>等不到 READY 就撤回；反压时改地址</td></tr><tr><td>W 稳定</td><td>WVALID 保持到 WREADY；WDATA/WSTRB 稳定</td><td><code>wvalid &amp;&amp; !wready |=&gt; wvalid &amp;&amp; $stable(wdata)</code></td><td>反压时改数据；无 WLAST 却按 AXI4 检查</td></tr><tr><td>B 稳定</td><td>BVALID 保持到 BREADY；BRESP 稳定</td><td><code>bvalid &amp;&amp; !bready |=&gt; bvalid &amp;&amp; $stable(bresp)</code></td><td>BREADY 低时撤 BVALID，重发一次</td></tr><tr><td>B 顺序</td><td>AW 与 W 都完成后才可给 B；每笔写一个 B</td><td>监视器计数 <code>aw_done</code>、<code>w_done</code>、<code>b_done</code></td><td>W 未握手就提前 B；B 多于写请求</td></tr><tr><td>AR 稳定</td><td>ARVALID 保持到 ARREADY；ARADDR/ARPROT 稳定</td><td><code>arvalid &amp;&amp; !arready |=&gt; arvalid &amp;&amp; $stable(araddr)</code></td><td>读地址在等待中变化</td></tr><tr><td>R 顺序与稳定</td><td>R 只在 AR 之后；RVALID/RDATA/RRESP 保持到 RREADY</td><td><code>rvalid &amp;&amp; !rready |=&gt; rvalid &amp;&amp; $stable(rdata)</code>；计数 AR/R</td><td>无 AR 先出 R；读响应多于请求</td></tr><tr><td>VALID 与复位</td><td>VALID 不依赖 READY；复位时 VALID=0</td><td>检查组合路径；复位后前几拍断言禁用</td><td>复位释放首拍出现幽灵 BVALID</td></tr></tbody></table></div><p> AXI4-Lite 的“轻量”只体现在没有突发与 ID，不意味着可以不守握手规则。工程中常见三种误判：把 AXI4 的 WLAST 套到 AXI4-Lite 上；把“看到 BVALID 就采样”当成握手；以及在从设备里用 <code>BREADY</code> 组合门控 <code>BVALID</code>。正确的采样点永远是 <code>VALID &amp;&amp; READY</code> 同时为高的那个时钟沿；测试平台与检查器都要按这个口径写。 </p><h2 id="axi4-stream-没有地址-只有-valid、ready-与包边界" tabindex="-1">AXI4-Stream：没有地址，只有 VALID、READY 与包边界 <a class="header-anchor" href="#axi4-stream-没有地址-只有-valid、ready-与包边界" aria-label="Permalink to &quot;AXI4-Stream：没有地址，只有 VALID、READY 与包边界&quot;">​</a></h2><p> AXI4-Stream 是单向点对点通道。源端拉高 <code>TVALID</code> 表示本拍有数据，接收端拉高 <code>TREADY</code> 表示可接收，两者同时为高才算一次传输；<code>TLAST</code> 标记包尾，<code>TKEEP</code> 标记有效字节，<code>TUSER</code> 可带边信息。源端不得等 <code>TREADY</code> 才决定是否拉高 <code>TVALID</code>；一旦 <code>TVALID</code> 拉高，在握手前不得撤销，且 <code>TDATA</code>、<code>TLAST</code>、<code>TKEEP</code>、<code>TUSER</code> 必须保持稳定。 </p><p> 接收端可以随时拉低 <code>TREADY</code> 反压，也可以在看到 <code>TVALID</code> 后再拉高 <code>TREADY</code>；后一种做法会形成组合路径，频率高时要评估时序。包边界完全由 <code>TLAST</code> 定义，空包通常不发送，单拍包的 <code>TLAST</code> 与第一拍同时有效。对窄包，<code>TKEEP</code> 必须准确反映尾拍有效字节，避免下游把旧数据当有效数据。 </p><div class="table-wrap"><table class="data"><caption>表 3 · AXI4-Stream 关键协议规则与常见违例</caption><thead><tr><th>规则</th><th>要求</th><th>检查方式</th><th>常见违例</th></tr></thead><tbody><tr><td>TVALID 保持</td><td>拉高后直到握手不得撤销</td><td><code>tvalid &amp;&amp; !tready |=&gt; tvalid</code></td><td>反压时撤回 valid，下游永远等不到</td></tr><tr><td>载荷稳定</td><td>TVALID 等待期间 TDATA/TLAST/TKEEP/TUSER 不变</td><td><code>tvalid &amp;&amp; !tready |=&gt; $stable(tdata) &amp;&amp; $stable(tlast)</code></td><td>反压时改数据；丢包尾</td></tr><tr><td>TVALID 不依赖 TREADY</td><td>源端不得等 READY 再决定拉高 VALID</td><td>结构检查/断言前件覆盖；看握手波形</td><td>用 <code>tready</code> 门控 <code>tvalid</code>，形成死锁</td></tr><tr><td>包尾与字节掩码</td><td>TLAST 只在最后一拍；TKEEP 按有效字节置位</td><td>按包计分板；检查尾拍 TKEEP</td><td>长包缺 tlast；短包尾部多带旧字节</td></tr><tr><td>背靠背</td><td>连续包之间不要求空拍，tlast 后可紧跟下一包首拍</td><td>覆盖连续 tlast 与下一包首拍</td><td>状态机把 tlast 后一拍当空闲，丢首拍</td></tr><tr><td>复位</td><td>复位时 TVALID=0；释放后可重新开始</td><td>复位后前几拍检查；断言 disable</td><td>复位时残余 valid 引发幽灵包</td></tr></tbody></table></div><h2 id="sva-断言-把逐拍稳定性写成可执行条款" tabindex="-1">SVA 断言：把逐拍稳定性写成可执行条款 <a class="header-anchor" href="#sva-断言-把逐拍稳定性写成可执行条款" aria-label="Permalink to &quot;SVA 断言：把逐拍稳定性写成可执行条款&quot;">​</a></h2><p> 稳定性规则在 SVA 里写起来直接，下面是一段可绑定到接口的示意（未在本机编译）。<code>|=&gt;</code> 表示下一拍检查，<code>$stable()</code> 检查与上一拍相同；<code>disable iff (!rst_n)</code> 避免复位期间误报；<code>cover</code> 用来确认反压场景真的发生过。事务顺序与响应计数涉及跨拍状态，交给 Python 检查器或 SV 监视器更清晰，不必硬塞进一条复杂 property。 </p><pre><code>// axi_props.sv —— AXI4-Lite / AXI4-Stream 稳定性断言（示意，未编译）
module axi_props (
  input logic clk, rst_n,
  input logic awvalid, awready, input logic [31:0] awaddr,
  input logic wvalid, wready, input logic [31:0] wdata,
  input logic bvalid, bready,
  input logic tvalid, tready, input logic [7:0] tdata, input logic tlast
);
  default clocking cb @(posedge clk); endclocking
  default disable iff (!rst_n);

  a_aw_hold: assert property (awvalid &amp;&amp; !awready |=&gt; awvalid &amp;&amp; $stable(awaddr));
  a_w_hold:  assert property (wvalid &amp;&amp; !wready  |=&gt; wvalid &amp;&amp; $stable(wdata));
  a_b_hold:  assert property (bvalid &amp;&amp; !bready  |=&gt; bvalid);
  a_t_hold:  assert property (tvalid &amp;&amp; !tready  |=&gt; tvalid &amp;&amp; $stable(tdata) &amp;&amp; $stable(tlast));

  c_b_stall: cover property (bvalid &amp;&amp; !bready);
  c_t_stall: cover property (tvalid &amp;&amp; !tready);
endmodule</code></pre><p> 这段断言只检查稳定性与反压覆盖，不检查“B 是否在 AW 与 W 之后”“响应数量是否匹配”。真实环境中需要把 B 顺序与计数写成带状态的检查器或监视器，并用 <code>cover</code> 确认每个前件都命中过。断言文件只加入仿真文件列表，不进入综合；绑定到接口时，注意信号名与层级在综合或门级网表里是否仍然存在。 </p><h2 id="可运行-demo-python-协议检查器与回归门禁" tabindex="-1">可运行 Demo：Python 协议检查器与回归门禁 <a class="header-anchor" href="#可运行-demo-python-协议检查器与回归门禁" aria-label="Permalink to &quot;可运行 Demo：Python 协议检查器与回归门禁&quot;">​</a></h2><p> 下面的脚本对四条逐拍轨迹做检查：AXI4-Lite 正常写读、AXI4-Lite 注入违例、AXI4-Stream 正常传输、AXI4-Stream 注入违例。检查器按 <code>VALID &amp;&amp; READY</code> 采样握手，检查反压期间的 VALID/载荷稳定性、B/R 的顺序与响应计数；全部用例通过才返回退出码 0。轨迹为教学构造，不是 RTL 实测；逻辑可直接接入仿真器导出的 CSV/JSON 波形。 </p><pre><code># axi_checker.py —— AXI4-Lite / AXI4-Stream 协议检查与回归门禁（构造样例，非 RTL 实测）
import sys

FIELDS = (&quot;awvalid&quot;, &quot;awready&quot;, &quot;awaddr&quot;, &quot;wvalid&quot;, &quot;wready&quot;, &quot;wdata&quot;, &quot;wstrb&quot;,
          &quot;bvalid&quot;, &quot;bready&quot;, &quot;bresp&quot;, &quot;arvalid&quot;, &quot;arready&quot;, &quot;araddr&quot;,
          &quot;rvalid&quot;, &quot;rready&quot;, &quot;rdata&quot;, &quot;rresp&quot;,
          &quot;tvalid&quot;, &quot;tready&quot;, &quot;tdata&quot;, &quot;tlast&quot;, &quot;tkeep&quot;)


def c(**kw):
    rec = {f: 0 for f in FIELDS}
    rec.update(kw)
    return rec


GOOD_LITE = [
    c(awvalid=1, awready=0, awaddr=0x1000),
    c(awvalid=1, awready=1, awaddr=0x1000, wvalid=1, wready=0, wdata=0xDEADBEEF, wstrb=0xF),
    c(wvalid=1, wready=1, wdata=0xDEADBEEF, wstrb=0xF),
    c(bvalid=1, bready=0, bresp=0),
    c(bvalid=1, bready=1, bresp=0),
    c(arvalid=1, arready=1, araddr=0x1000),
    c(rvalid=1, rready=0, rdata=0xDEADBEEF, rresp=0),
    c(rvalid=1, rready=1, rdata=0xDEADBEEF, rresp=0),
]
BAD_LITE = [
    c(awvalid=1, awready=0, awaddr=0x2000, wvalid=1, wready=1, wdata=0x1, wstrb=0xF),
    c(awvalid=0, awready=1, awaddr=0x2000),
    c(bvalid=1, bready=0, bresp=0),
    c(bvalid=0, bready=1, bresp=0),
]
GOOD_AXIS = [
    c(tvalid=1, tready=0, tdata=0x11, tkeep=0xF),
    c(tvalid=1, tready=1, tdata=0x11, tkeep=0xF),
    c(tvalid=1, tready=1, tdata=0x22, tkeep=0xF),
    c(tvalid=1, tready=0, tdata=0x33, tlast=1, tkeep=0xF),
    c(tvalid=1, tready=1, tdata=0x33, tlast=1, tkeep=0xF),
    c(),
]
BAD_AXIS = [
    c(tvalid=1, tready=0, tdata=0x11, tkeep=0xF),
    c(tvalid=1, tready=0, tdata=0x22, tkeep=0xF),
    c(tvalid=0, tready=0),
    c(tvalid=1, tready=1, tdata=0x22, tlast=1, tkeep=0xF),
    c(tvalid=1, tready=0, tdata=0x33, tkeep=0xF),
    c(tvalid=1, tready=1, tdata=0x34, tkeep=0xF),
]
LITE_CH = {
    &quot;AW&quot;: (&quot;awvalid&quot;, &quot;awready&quot;, (&quot;awaddr&quot;,)),
    &quot;W&quot;: (&quot;wvalid&quot;, &quot;wready&quot;, (&quot;wdata&quot;, &quot;wstrb&quot;)),
    &quot;B&quot;: (&quot;bvalid&quot;, &quot;bready&quot;, (&quot;bresp&quot;,)),
    &quot;AR&quot;: (&quot;arvalid&quot;, &quot;arready&quot;, (&quot;araddr&quot;,)),
    &quot;R&quot;: (&quot;rvalid&quot;, &quot;rready&quot;, (&quot;rdata&quot;, &quot;rresp&quot;)),
}


def check_lite(trace):
    errs, prev = [], None
    aw = w = b = ar = r = 0
    for cyc, s in enumerate(trace, 1):
        if prev is not None:
            for ch, (v, rd, fields) in LITE_CH.items():
                if prev[v] and not prev[rd]:
                    if not s[v]:
                        errs.append((cyc, f&quot;{ch}VALID dropped before handshake&quot;))
                    for f in fields:
                        if s[v] and s[f] != prev[f]:
                            errs.append((cyc, f&quot;{ch} {f} changed while stalled&quot;))
        if s[&quot;bvalid&quot;] and (aw &lt;= b or w &lt;= b):
            errs.append((cyc, &quot;BVALID before AW and W handshakes&quot;))
        if s[&quot;rvalid&quot;] and ar &lt;= r:
            errs.append((cyc, &quot;RVALID before AR handshake&quot;))
        aw += s[&quot;awvalid&quot;] and s[&quot;awready&quot;]
        w += s[&quot;wvalid&quot;] and s[&quot;wready&quot;]
        b += s[&quot;bvalid&quot;] and s[&quot;bready&quot;]
        ar += s[&quot;arvalid&quot;] and s[&quot;arready&quot;]
        r += s[&quot;rvalid&quot;] and s[&quot;rready&quot;]
        prev = s
    if not (aw == w == b):
        errs.append((len(trace), f&quot;write count mismatch AW={aw} W={w} B={b}&quot;))
    if ar != r:
        errs.append((len(trace), f&quot;read count mismatch AR={ar} R={r}&quot;))
    return errs


def check_axis(trace):
    errs, prev, beats = [], None, 0
    for cyc, s in enumerate(trace, 1):
        if prev is not None and prev[&quot;tvalid&quot;] and not prev[&quot;tready&quot;]:
            if not s[&quot;tvalid&quot;]:
                errs.append((cyc, &quot;TVALID dropped before handshake&quot;))
            else:
                for f in (&quot;tdata&quot;, &quot;tlast&quot;, &quot;tkeep&quot;):
                    if s[f] != prev[f]:
                        errs.append((cyc, f&quot;{f.upper()} changed while stalled&quot;))
        beats += s[&quot;tvalid&quot;] and s[&quot;tready&quot;]
        prev = s
    return errs


CASES = [
    (&quot;axi_lite_good&quot;, check_lite, GOOD_LITE),
    (&quot;axi_lite_bad&quot;, check_lite, BAD_LITE),
    (&quot;axis_good&quot;, check_axis, GOOD_AXIS),
    (&quot;axis_bad&quot;, check_axis, BAD_AXIS),
]
failed = 0
for name, fn, trace in CASES:
    errs = fn(trace)
    if errs:
        failed += 1
    print(f&quot;[{name}] errors={len(errs)} -&gt; {&#39;PASS&#39; if not errs else &#39;FAIL&#39;}&quot;)
    for cyc, msg in errs:
        print(f&quot;  cycle {cyc}: {msg}&quot;)
print(f&quot;gate: {len(CASES) - failed}/{len(CASES)} cases pass -&gt; &quot;
      f&quot;{&#39;PASS&#39; if failed == 0 else &#39;FAIL&#39;}&quot;)
sys.exit(1 if failed else 0)</code></pre><p> 用 <code>python axi_checker.py</code> 运行，本机实际输出如下（退出码为 1，表示门禁拒绝）： </p><pre><code>[axi_lite_good] errors=0 -&gt; PASS
[axi_lite_bad] errors=4 -&gt; FAIL
  cycle 2: AWVALID dropped before handshake
  cycle 3: BVALID before AW and W handshakes
  cycle 4: BVALID dropped before handshake
  cycle 4: write count mismatch AW=0 W=1 B=0
[axis_good] errors=0 -&gt; PASS
[axis_bad] errors=3 -&gt; FAIL
  cycle 2: TDATA changed while stalled
  cycle 3: TVALID dropped before handshake
  cycle 6: TDATA changed while stalled
gate: 2/4 cases pass -&gt; FAIL</code></pre><p> 注意 <code>axi_lite_bad</code> 的最后一条计数错误：它不是在某个单拍就能看出的，而是靠整段事务结束后 <code>AW=0、W=1、B=0</code> 的汇总才暴露。这体现了“逐拍断言 + 事务级计数”互补：单拍规则抓不到“少了一个响应”，计数规则抓不到“BVALID 在反压期掉拍”。把两者放进同一个检查器，门禁才完整。脚本返回非零退出码，CI 可直接据此阻断合并。 </p><h2 id="采样口径与假阳性-检查器最容易错的地方" tabindex="-1">采样口径与假阳性：检查器最容易错的地方 <a class="header-anchor" href="#采样口径与假阳性-检查器最容易错的地方" aria-label="Permalink to &quot;采样口径与假阳性：检查器最容易错的地方&quot;">​</a></h2><p> 协议检查器的误报往往来自采样时机。仿真波形里，<code>VALID</code>、<code>READY</code> 与载荷可能在同一个时钟沿由非阻塞赋值更新；若在沿前取值，会把“下一拍的值”当成本拍握手，或将组合 <code>READY</code> 的中间态误判为稳定。导出轨迹时应在时钟沿之后、所有 NBA 更新完成时采样，并记录采样沿序号；用波形工具导出 CSV 时，注意选择 post-edge 值，而不是沿前快照。 </p><p> 假阳性还有几类来源：测试激励本身违反协议（例如主设备自己撤销了 <code>AWVALID</code>），此时应先修激励；AXI4 与 AXI4-Lite 规则混用（把 WLAST 要求套到 Lite 上）；复位期间未初始化 <code>VALID</code> 被当成有效；跨时钟域时把两侧信号拼进同一轨迹。检查器报错后，先复核采样点、复位状态与测试激励，再判断是不是 DUT 的问题。跨时钟域握手通常由异步 FIFO 或桥接器处理，CDC 结构本身应交给专门的 CDC 检查或形式证明，协议检查器只在其同侧时钟域内工作。 </p><p> 错误响应也要进入检查范围。AXI4-Lite 的 <code>BRESP</code>/<code>RRESP</code> 在正常时应为 OKAY；访问越界或非法地址时可返回 SLVERR/DECERR。测试平台不仅要检查“响应出现”，还要检查响应码与预期一致，并对错误响应场景设置覆盖用例；否则一个永远返回 OKAY 的从设备也能通过所有“响应计数”检查，但软件看到的错误处理路径从未被验证。 </p><h2 id="边界用例与回归门禁-检查器也要被检查" tabindex="-1">边界用例与回归门禁：检查器也要被检查 <a class="header-anchor" href="#边界用例与回归门禁-检查器也要被检查" aria-label="Permalink to &quot;边界用例与回归门禁：检查器也要被检查&quot;">​</a></h2><p> 协议检查器最常见的失效方式不是漏掉规则，而是“用例从来没触发违例”。如果所有用例都顺利握手、从不反压、从不乱序，断言会全部空真通过。建议把边界用例固定成矩阵：W 先于 AW、AW 先于 W、BREADY 延迟多拍、RREADY 延迟多拍、背靠背写、背靠背包、反压期间改数据、B 提前、R 提前、尾拍 <code>TKEEP</code> 不全、复位打断。每个用例同时标注“期望门禁通过还是失败”，失败用例用来证明检查器能抓到问题。 </p><p> 更进一步可以做变异测试：在正确的轨迹里注入一处违例，要求检查器在预期的拍报出对应规则；如果没有报错，说明规则或采样点写错了。把“正确轨迹必须 PASS、注入轨迹必须 FAIL”一起纳入回归，可以防止有人为了通过而把检查器改弱。相关断言变异与空真问题见 <a href="/fpga/06-verification/sva-assertions.html">SystemVerilog 断言</a>；完整回归组织见 <a href="/fpga/02-hdl/simulation-verification.html">仿真与验证方法</a>。 </p><div class="table-wrap"><table class="data"><caption>表 4 · AXI 协议边界用例矩阵（每个用例都要有期望结果）</caption><thead><tr><th>用例</th><th>激励 / 注入</th><th>主要命中规则</th><th>期望判定</th></tr></thead><tbody><tr><td>W 先于 AW</td><td>先完成 W 握手再发 AW，B 等两者完成</td><td>B 顺序、AW/W 独立</td><td>合法，PASS</td></tr><tr><td>B 提前</td><td>W 未握手就拉高 BVALID</td><td>B 顺序</td><td>失败，报文规则与拍号</td></tr><tr><td>B 反压期撤销</td><td>BREADY=0 时 BVALID 掉一拍</td><td>B 稳定性</td><td>失败</td></tr><tr><td>读响应提前</td><td>没有 AR 握手就出现 RVALID</td><td>R 顺序</td><td>失败</td></tr><tr><td>响应多/少</td><td>两次 AR 只回一次 R；或回三次</td><td>AR/R 计数</td><td>失败</td></tr><tr><td>反压改数据</td><td>TVALID=1、TREADY=0 时改变 TDATA</td><td>TDATA 稳定</td><td>失败</td></tr><tr><td>反压撤 valid</td><td>TVALID 等待中掉低</td><td>TVALID 保持</td><td>失败</td></tr><tr><td>背靠背 / 单拍包</td><td>连续 tlast 与下一包首拍，单拍包</td><td>包边界与吞吐</td><td>合法，PASS</td></tr><tr><td>尾拍 TKEEP</td><td>尾拍部分字节有效，检查下游有效字节</td><td>TKEEP 语义与包长度</td><td>数据比对 + 协议检查</td></tr></tbody></table></div><h2 id="失效反例-bvalid-提前且掉拍-测试平台却-看到-成功" tabindex="-1">失效反例：BVALID 提前且掉拍，测试平台却“看到”成功 <a class="header-anchor" href="#失效反例-bvalid-提前且掉拍-测试平台却-看到-成功" aria-label="Permalink to &quot;失效反例：BVALID 提前且掉拍，测试平台却“看到”成功&quot;">​</a></h2><p><strong>现象：</strong>项目内 AXI4-Lite 写读测试全部通过，SoC 平台却报写超时，寄存器值偶发不更新。项目内测试平台采样 <code>BVALID</code> 即认为写完成，未检查 <code>BREADY</code> 握手。 </p><p><strong>根因：</strong>从设备在 W 握手前就拉高 <code>BVALID</code>；当 <code>BREADY = 0</code> 时下一拍撤销 <code>BVALID</code>，再下一拍重新拉高。项目内平台在第一次看到 <code>BVALID</code> 就读取了响应，因此“通过”；SoC 互联只在 <code>BVALID &amp;&amp; BREADY</code> 的时钟沿接收，第一次未握手、第二次采样时 BVALID 已撤销或该拍 BREADY 尚未对齐，响应被丢弃。 </p><p><strong>验证：</strong>把该次写事务的逐拍波形喂给 <code>axi_checker.py</code>，检查器在 BVALID 提前拍报 <code>BVALID before AW and W handshakes</code>，在撤销拍报 <code>BVALID dropped before handshake</code>，并在末尾报计数不匹配；把平台采样条件改成 <code>BVALID &amp;&amp; BREADY</code> 后，同一测试立即失败，问题从“偶发”变成“必现”。 </p><p><strong>对策：</strong>从设备按“AW 与 W 都握手后再给 B，BVALID 保持到 BREADY”重写写响应逻辑；验证平台所有采样点改为 <code>VALID &amp;&amp; READY</code>；把协议检查器加入每日回归并设为阻塞门禁；用 W 先于 AW、B 反压、B 提前三类用例做变异确认。类似的“按 VALID 采样”错误还常出现在 <code>RVALID</code> 与 <code>TVALID</code> 上，检查器与测试平台要统一口径。相关内容见 <a href="/fpga/06-verification/sva-assertions.html">SystemVerilog 断言</a> 与 <a href="/fpga/02-hdl/fsm-handshake-protocols.html">FSM 与握手协议</a>。 </p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><b>所有采样按握手：</b>测试平台、监视器、计分板统一在 <code>VALID &amp;&amp; READY</code> 时钟沿采样；不要见 VALID 就采。</li><li><b>稳定性断言成对：</b>VALID 保持与载荷稳定都要写；AXI4-Lite 不要误套 WLAST。</li><li><b>顺序与计数用状态：</b>B 在 AW/W 之后、R 在 AR 之后、响应数量匹配，用监视器计数而不是单拍断言。</li><li><b>覆盖反压与边界：</b>每个关键前件都有 cover 或对应用例；零命中的断言视为未验证。</li><li><b>用合法与非法用例双向验证：</b>合法用例必须 PASS；注入违例的用例必须在预期拍 FAIL。</li><li><b>门禁看退出码与规则计数：</b>出现任何协议错误即失败；按规则统计错误数以区分新增与历史。</li><li><b>排除假阳性：</b>复位期间禁用断言；检查测试激励本身是否违反协议；确认信号采样时钟域一致。</li><li><b>归档失败现场：</b>保存轨迹、种子、首个违例拍号与规则名，便于复现与定位。</li></ol><p> 相关阅读：协议断言与覆盖的语义见 <a href="/fpga/06-verification/sva-assertions.html">SystemVerilog 断言</a>；AXI4-Stream 计分板见 <a href="/fpga/02-hdl/axi-stream-packet-pipeline.html">AXI4-Stream 数据包流水线</a>；完整 VIP 与协议验证平台见 <a href="/fpga/06-verification/vip-protocol-verification.html">VIP 与协议验证</a>；形式验证见 <a href="/fpga/06-verification/formal-equivalence-check.html">形式验证与等价性检查</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] ARM, <em>AMBA AXI and ACE Protocol Specification</em> (IHI 0022)</strong>：AXI4 与 AXI4-Lite 通道、握手、顺序、响应与复位规则的权威来源；以 ARM 官方最新版本为准。</li><li><strong>[A] ARM, <em>AMBA 4 AXI4-Stream Protocol Specification</em> (IHI 0051)</strong>：TVALID/TREADY 握手、TLAST、TKEEP、TUSER 与包边界规则。</li><li><strong>[A] AMD/Xilinx, <em>AXI Verification IP (AXI VIP) Product Guide</em> 与 <em>AXI4-Lite / AXI4-Stream IP 文档</em></strong>：FPGA 侧 VIP 的协议检查能力、配置与使用方式；具体版本与功能以官方文档为准。</li><li><strong>[A] IEEE Std 1800, <em>SystemVerilog</em></strong>：并发断言、序列算子与采样语义；SVA 代码的含义以所用 LRM 与仿真器为准。</li><li><strong>[B] AMD/Xilinx, <em>Vivado Design Suite User Guide: Logic Simulation</em> (UG900) 与 <em>AXI4-Stream Data FIFO</em> 等 IP 手册</strong>：仿真与 AXI 接口 IP 的行为参考。</li><li><strong>[C] Andrew S. Tanenbaum / 数字系统接口教材，以及 AMBA 协议培训资料</strong>：VALID/READY 流控与总线握手的通用原理。</li><li><strong>[D] 工程经验与构造算例</strong>：开篇写响应丢失与失效反例为教学构造；Python 轨迹与检查器输出为本机实际运行结果；SVA 为示意、未编译；真实项目应结合完整协议规范与 VIP 检查结果。</li></ul><p> 截至 2026-12，AMBA AXI 规范的细节以 ARM 官方文档为准，FPGA 厂商 IP 与 VIP 的行为以对应版本产品指南为准；本文检查器只覆盖 AXI4-Lite 与 AXI4-Stream 的常见稳定性、顺序与计数规则，不覆盖 AXI4 完整突发、ID、独占访问、QoS 与低功耗接口等全部规范内容，不能替代协议 VIP 或形式证明。SVA 代码未在本机编译（本机无 EDA 仿真器），Python 检查器与门禁脚本已在本机运行。 </p>`,47)])])}const h=a(r,[["render",i]]);export{u as __pageData,h as default};
