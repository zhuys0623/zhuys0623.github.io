import{_ as e,o as d,c as a,a6 as o}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"AXI4-Stream 数据包流水线：tlast、反压与 Python 计分板 Demo","description":"从 tlast、tkeep 与 ready/valid 反压出发，拆解 AXI4-Stream 组包拆包与两级弹性流水线；用可运行的 Python 计分板复现“tlast 被 ready 门控”导致的合包，并给出覆盖矩阵与签核清单。","frontmatter":{"title":"AXI4-Stream 数据包流水线：tlast、反压与 Python 计分板 Demo","description":"从 tlast、tkeep 与 ready/valid 反压出发，拆解 AXI4-Stream 组包拆包与两级弹性流水线；用可运行的 Python 计分板复现“tlast 被 ready 门控”导致的合包，并给出覆盖矩阵与签核清单。","outline":[2,3]},"headers":[],"relativePath":"fpga/02-hdl/axi-stream-packet-pipeline.md","filePath":"fpga/02-hdl/axi-stream-packet-pipeline.md","lastUpdated":1798114082000}'),s={name:"fpga/02-hdl/axi-stream-packet-pipeline.md"};function l(r,t,c,n,i,p){return d(),a("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">FPGA · 02 HDL 与设计方法 · 流式接口</div><h1>AXI4-Stream 数据包流水线：tlast、反压与 Python 计分板 Demo</h1><p class="doc-lead"> AXI4-Stream 没有地址，也没有“事务结束”的天然边界，包在哪里结束全靠 tlast 一拍一拍带出来。反压一来，数据可以停、valid 不能掉、tlast 更不能丢；一个把 tlast 用 m_ready 门控的笔误，会让 DMA 把两包当成一包，而仿真可能仍然全绿。本文从协议边界讲到两级弹性流水与组包规则，并用 Python 计分板把这类故障复现成可检查的失败输出。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-HDL-STREAM</span><span class="chip">维度：RTL 设计与接口协议</span><span class="chip">适用：AXI4-Stream 组包/拆包、DMA 前级流水</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-一包变两包-只在反压时出现" tabindex="-1">工程现场：一包变两包，只在反压时出现 <a class="header-anchor" href="#工程现场-一包变两包-只在反压时出现" aria-label="Permalink to &quot;工程现场：一包变两包，只在反压时出现&quot;">​</a></h2><p> 一个八通道采集板的前级把每通道采样打包成 32 位字，经 AXI4-Stream 送到 DMA，包长分别是 4 拍、1 拍、3 拍。实验室里连续灌流正常，试产时偶发 DMA 描述符提前结束，上位机收到的是一段长度 8 拍的“长包”。抓 ILA 后看到的关键事实是：输入三包、tlast 出现三次，输出端 tlast 只出现两次，后两包被粘在了一起。 </p><p> 问题代码只写了一行：<code>last_q &lt;= s_last &amp;&amp; m_ready;</code>。作者本意是“下游没准备好时先不要更新寄存器”，于是顺手把整个 <code>last</code> 也门控了；<code>data</code> 却照常写入。数据一拍不丢、valid 也没有违反协议，只有包尾在反压期间被悄悄清掉。普通的“每拍 valid 拉高、ready 恒高”的测试根本触发不到，因为只有 tlast 恰好在 <code>m_ready = 0</code> 时被接收，故障才会出现。 </p><div class="callout warn"><div class="callout-title">流式接口的“数据正确”包含包边界</div><p> 对 AXI4-Stream 而言，<code>tdata</code> 相等不代表事务相等。接收方依赖 <code>tlast</code> 划分包、依赖 <code>tkeep</code> 判断有效字节；丢一个 tlast、错一个 tkeep，DMA 就会写出长度错误或尾部带脏数据的缓冲区。验收必须把包边界当作和数据同等重要的比对项。 </p></div><h2 id="协议边界-valid、ready、tlast、tkeep-各管什么" tabindex="-1">协议边界：valid、ready、tlast、tkeep 各管什么 <a class="header-anchor" href="#协议边界-valid、ready、tlast、tkeep-各管什么" aria-label="Permalink to &quot;协议边界：valid、ready、tlast、tkeep 各管什么&quot;">​</a></h2><p> AXI4-Stream 是一组单向、点对点、无地址的握手信号。发送方拉高 <code>tvalid</code> 表示本拍有数据；接收方拉高 <code>tready</code> 表示能接收；只有两者同时为高，这一拍才算传输成功。协议规定发送方在 <code>tvalid</code> 拉高后不得撤销，直到握手完成；在这期间 <code>tdata</code>、<code>tlast</code>、<code>tkeep</code> 必须保持不变。接收方可以随时拉低 <code>tready</code>，这就是反压。 </p><p><code>tlast</code> 标记包的最后一拍，<code>tkeep</code> 按字节标记哪些 lane 有效，<code>tuser</code> 可携带自定义边信息。空包通常不发送；单拍包就是 <code>tlast = 1</code> 的那一拍本身。接收方必须在握手完成的那一拍采样这些信号，不能看 <code>tvalid</code> 一拉高就提前抓取，也不能把 <code>tvalid</code> 当成“一定传输成功”。 </p><div class="table-wrap"><table class="data"><caption>表 1 · AXI4-Stream 关键信号与握手约束（适用：32 位数据宽度的流式通道）</caption><thead><tr><th>信号</th><th>含义</th><th>协议规则</th><th>常见错法</th></tr></thead><tbody><tr><td><code>tvalid</code></td><td>本拍数据有效</td><td>拉高后保持到 <code>tready</code> 握手；不得依赖 <code>tready</code> 组合产生</td><td>用 <code>tready</code> 门控 <code>tvalid</code>，形成组合环</td></tr><tr><td><code>tready</code></td><td>接收方本拍可接收</td><td>可随时拉低；不可组合依赖 <code>tvalid</code>（否则易成环）</td><td>拿 <code>tvalid</code> 做 <code>tready</code> 的组合条件</td></tr><tr><td><code>tdata</code></td><td>数据载荷</td><td>握手完成前保持稳定</td><td>反压时仍更新寄存器，下一拍混合新旧值</td></tr><tr><td><code>tlast</code></td><td>包尾标记</td><td>与数据同拍保持；只在包最后一拍为 1</td><td>用 <code>m_ready</code> 或内部计数门控，导致丢包尾</td></tr><tr><td><code>tkeep</code></td><td>字节有效掩码</td><td>与 <code>tdata</code> 同拍稳定；低位连续有效</td><td>窄包尾部不更新 <code>tkeep</code>，多收旧字节</td></tr><tr><td><code>tuser</code></td><td>可选边信息</td><td>与数据同拍稳定；语义由双方约定</td><td>把边信息放在无效拍上被误采</td></tr></tbody></table></div><p> 与 AXI4 内存映射接口相比，AXI4-Stream 没有 <code>aw</code>/<code>ar</code> 地址通道与响应通道，只有一个方向的握手。它更适合点对点的数据流：采集、滤波、DMA 前级、网络包处理。代价是“事务边界”完全由两边约定：谁在什么时候产生 <code>tlast</code>，<code>tkeep</code> 在尾拍怎么表示，<code>tuser</code> 是否随每拍携带，这些都必须写进接口文档，不能靠默认。 </p><h2 id="两级弹性流水-反压如何向后传、又不掉拍" tabindex="-1">两级弹性流水：反压如何向后传、又不掉拍 <a class="header-anchor" href="#两级弹性流水-反压如何向后传、又不掉拍" aria-label="Permalink to &quot;两级弹性流水：反压如何向后传、又不掉拍&quot;">​</a></h2><p> 最直接的流水线是单级寄存器切片：输入握手后数据进入寄存器，下游不看时 <code>s_ready</code> 就拉低。它面积小、延迟一拍，但无法在同一拍既输出旧数据又接收新数据，吞吐只有反压解除后的一拍一数据。更高吞吐的做法是两级弹性切片（也可理解为深度为 2 的 skid buffer）：第二级满且下游不接收时，第一级仍可接收一拍“库存”，从而把 <code>s_ready</code> 拉低的时间推后一拍。 </p><p> 设计要点只有三句：<code>s2_ready = !s2_valid || m_ready</code>，<code>s1_ready = !s1_valid || s2_ready</code>，<code>s_ready = s1_ready</code>。其中 <code>m_ready</code> 到 <code>s_ready</code> 存在组合路径，频率高时需要用 skid buffer 把 ready 也寄存一拍；但无论用哪种结构，<code>tlast</code> 都必须和数据、<code>tkeep</code> 一起存进同一级寄存器，绝不能被 ready 单独门控。下面这段 RTL 是两级切片的示意实现，未在本机编译，语义已在后面的 Python 模型中等价复现。 </p><pre><code>// stream_slice2.sv —— 两级弹性寄存器切片（示意，未编译）
// 仅展示数据与 tlast；实际工程应把 tkeep/tuser 一并随路寄存
module stream_slice2 (
  input  logic        clk, rst_n,
  input  logic        s_valid, output logic s_ready,
  input  logic [31:0] s_data,  input  logic s_last,
  output logic        m_valid, input  logic m_ready,
  output logic [31:0] m_data,  output logic m_last
);
  logic        s1_valid, s2_valid;
  logic [31:0] s1_data,  s2_data;
  logic        s1_last,  s2_last;

  wire s2_ready = !s2_valid || m_ready;   // 下游消费或本拍为空
  wire s1_ready = !s1_valid || s2_ready;  // 本拍可接收新数据
  assign s_ready = s1_ready;
  assign m_valid = s2_valid;
  assign m_data  = s2_data;
  assign m_last  = s2_last;               // tlast 随数据走，不经过 ready

  always_ff @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      s1_valid &lt;= 1&#39;b0; s2_valid &lt;= 1&#39;b0;
      s1_data  &lt;= &#39;0;   s2_data  &lt;= &#39;0;
      s1_last  &lt;= 1&#39;b0; s2_last  &lt;= 1&#39;b0;
    end else begin
      if (s2_ready) begin
        s2_valid &lt;= s1_valid;
        if (s1_valid) begin s2_data &lt;= s1_data; s2_last &lt;= s1_last; end
      end
      if (s1_ready) begin
        s1_valid &lt;= s_valid;
        if (s_valid) begin s1_data &lt;= s_data; s1_last &lt;= s_last; end
      end
    end
  end
endmodule</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 常见流式缓冲结构对比（假设 100 MHz、32 位数据、下游可持续接收）</caption><thead><tr><th>结构</th><th>延迟</th><th>稳态吞吐</th><th>组合路径</th><th>适用场景</th></tr></thead><tbody><tr><td>直连（无寄存）</td><td>0 拍</td><td>1 beat/cycle</td><td>ready 组合穿透</td><td>仅同层、相邻逻辑；不适合跨模块</td></tr><tr><td>单级寄存器切片</td><td>1 拍</td><td>1 beat/cycle（有停顿）</td><td>ready 组合穿透</td><td>打断数据路径，面积敏感</td></tr><tr><td>两级弹性切片</td><td>2 拍</td><td>1 beat/cycle</td><td>ready 组合穿透</td><td>需要吞吐与抗反压，最常用</td></tr><tr><td>skid buffer（寄存 ready）</td><td>2 拍</td><td>1 beat/cycle</td><td>ready 也寄存，无穿透</td><td>高频路径、跨时钟域前级</td></tr><tr><td>异步 FIFO</td><td>2–3 拍</td><td>1 beat/cycle</td><td>格雷码指针</td><td>跨时钟域、深度大于 4</td></tr><tr><td> Store-and-forward FIFO</td><td>整包延迟</td><td>受包长与反压限制</td><td>无</td><td>需要按包校验或整包调度</td></tr></tbody></table></div><p> 吞吐不能只看“1 beat/cycle”的峰值。若下游 ready 的占空比是 60%，100 MHz、32 位数据通路的上限就是 100M × 4 B × 0.6 = 240 MB/s，而不是 400 MB/s；再叠加包间空拍与首包延迟，有效带宽还会下降。做 DMA 带宽预算时，应按“包长、包间间隔、ready 占空比”三项一起算，不要用峰值乘一个拍脑袋的 80% 系数。 </p><h2 id="实现代价与频率边界-两级切片何时还不够" tabindex="-1">实现代价与频率边界：两级切片何时还不够 <a class="header-anchor" href="#实现代价与频率边界-两级切片何时还不够" aria-label="Permalink to &quot;实现代价与频率边界：两级切片何时还不够&quot;">​</a></h2><p> 在 FPGA 上，两级切片本身只占少量触发器：以 32 位数据、4 位 <code>tkeep</code>、<code>tlast</code> 与 1 位 <code>tuser</code> 为例，一级约 38 bit，两级约 76 bit，多数器件能被放进一个 slice。真正的风险在 ready 的组合路径：<code>m_ready</code> 要穿过两级 ready 逻辑回到 <code>s_ready</code>，再驱动上游的 valid 或状态机；如果上游把 <code>s_ready</code> 用于控制一个宽计数器的使能，或跨 SLR 布线的 fanout 很大，这条路径可能比数据路径更早违例。此时不要继续加流水级来“修”，而应换成寄存 ready 的 skid buffer，或者把反压判断在更上一层收口。 </p><p> 另一个边界是工具与 IP 的行为。AXI DMA 的接收通道以 <code>tlast</code> 结束描述符，短包尾拍的有效字节由 <code>tkeep</code> 决定；如果包长超过描述符的 buffer 长度，DMA 会按配置截断或报错，这与 RTL 无关，必须在前级限长。对需要“整包校验后再转发”的场景，两级切片的延迟远不够，必须用 store-and-forward FIFO 并显式接受整包延迟；否则上游看到的 ready 会在校验完成前释放。把结构、延迟与反压语义写清楚，比在测试里追着偶发合包跑更省时间。 </p><h2 id="组包与拆包-tlast-由谁产生、何时可信" tabindex="-1">组包与拆包：tlast 由谁产生、何时可信 <a class="header-anchor" href="#组包与拆包-tlast-由谁产生、何时可信" aria-label="Permalink to &quot;组包与拆包：tlast 由谁产生、何时可信&quot;">​</a></h2><p> 组包器面向“短事务”：上游给若干拍带 <code>tlast</code> 的数据，组包器在每个包的最后一拍之后可插入包头、长度或校验。若只是转发，最安全的策略是“包尾随路”：把 <code>tlast</code> 当作与 <code>tdata</code> 同级的寄存器信号，任何流水级只做延迟，不重新计算；只有需要修改包长时，才由显式计数器重新生成。 </p><p> 需要重算 <code>tlast</code> 的典型场景是拼接与切片：把多个小包合并，或在固定 64 字节边界切开。此时必须同时维护“输入 tlast”“已收字节数”“剩余空间”三个状态，并规定优先级：输入结束与缓冲满同拍时，先结束当前输出包还是先切分，必须在接口文档里写死，否则仿真与实现各写各的。切片时还要同步生成 <code>tkeep</code>，尾拍只在有效字节位置置 1。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 组包/拆包器的边界规则（适用：32 位总线、按 tlast 定界的流式通道）</caption><thead><tr><th>场景</th><th><code>tlast</code> 规则</th><th><code>tkeep</code> 规则</th><th>必须覆盖的边界</th></tr></thead><tbody><tr><td>透明转发（每拍一一对应）</td><td>原样随路延迟，不重算</td><td>原样随路；随宽度变化时重映射</td><td>反压 1 拍 / 多拍；包间空拍</td></tr><tr><td>短包拼接（凑满 N 拍）</td><td>凑满时置 1；输入 tlast 提前则按输入结束</td><td>凑满时全 1；尾拍按剩余字节</td><td>输入结束与凑满同拍；单拍包</td></tr><tr><td>长包切片（每 N 拍切）</td><td>每 N 拍置 1，最后一片继承输入 tlast</td><td>最后一片按有效字节置位</td><td>恰好整除；输入短于 N；输入 tlast 与切分同拍</td></tr><tr><td>插入包头/校验</td><td>只在最终校验拍置 1</td><td>头/校验拍全 1 或按约定</td><td>下游反压发生在头拍、尾拍</td></tr><tr><td>错误包处理</td><td>仍按原边界结束；错误通过 tuser 标记</td><td>不改变有效字节约定</td><td>错误包后紧跟合法包，状态是否复位</td></tr></tbody></table></div><h2 id="可运行-demo-python-计分板复现-tlast-门控故障" tabindex="-1">可运行 Demo：Python 计分板复现 tlast 门控故障 <a class="header-anchor" href="#可运行-demo-python-计分板复现-tlast-门控故障" aria-label="Permalink to &quot;可运行 Demo：Python 计分板复现 tlast 门控故障&quot;">​</a></h2><p> 下面用一个可运行的两级弹性流水模型复现前面的试产故障。模型与 RTL 同构：两级寄存器、组合 ready、确定性反压序列；激励是三包共 8 拍，包间插 1 拍空拍。计分板独立于模型，只接收“输入握手拍到的事”和“输出握手拍到的事”，按 <code>tlast</code> 拆包后逐包比对。运行环境为 Python 3，无第三方依赖；这是行为级构造仿真，不是 RTL 仿真或硬件实测。 </p><pre><code># axi_stream_scoreboard.py —— Python 3，无第三方依赖（构造仿真，非 RTL 实测）
PACKETS = [
    [0x11, 0x22, 0x33, 0x44],
    [0x55],
    [0x66, 0x77, 0x88],
]
# 下游 ready 的确定性周期序列：0 表示反压；发完一包源端插 1 拍空拍
SINK_READY = [1, 0, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1]


class Elastic2:
    &quot;&quot;&quot;两级寄存器切片；bug 参数用于注入故障。&quot;&quot;&quot;
    def __init__(self, bug=None):
        self.s1 = None          # (data, last)
        self.s2 = None
        self.bug = bug

    def busy(self):
        return self.s1 is not None or self.s2 is not None

    def step(self, s_valid, s_data, s_last, m_ready):
        m_valid = self.s2 is not None
        m_data, m_last = self.s2 if m_valid else (0, False)
        s2_ready = (not m_valid) or m_ready
        s_ready = (self.s1 is None) or s2_ready
        acc_in = s_valid and s_ready
        acc_out = m_valid and m_ready
        last_eff = s_last
        if self.bug == &quot;tlast_gate&quot; and not m_ready:
            last_eff = False     # 故障：把 tlast 用下游 ready 门控
        if s2_ready:
            self.s2 = self.s1
        if s_ready:
            self.s1 = (s_data, last_eff) if acc_in else None
        return m_valid, m_data, m_last, s_ready, acc_in, acc_out


def run(bug=None, max_cycles=200):
    pipe = Elastic2(bug)
    src = [(d, i == len(p) - 1) for p in PACKETS for i, d in enumerate(p)]
    idx, cycle, idle = 0, 0, 0
    tx_in, tx_out = [], []
    while (idx &lt; len(src) or pipe.busy()) and cycle &lt; max_cycles:
        valid = idx &lt; len(src) and idle == 0
        data, last = src[idx] if valid else (0, False)
        ready = SINK_READY[cycle % len(SINK_READY)]
        _, m_data, m_last, _, acc_in, acc_out = pipe.step(valid, data, last, ready)
        if acc_in:
            tx_in.append((data, last))
            idx += 1
            if last:
                idle = 1        # 包间 1 拍空拍，模拟突发源
        elif idle &gt; 0:
            idle -= 1
        if acc_out:
            tx_out.append((m_data, m_last))
        cycle += 1
    return tx_in, tx_out, cycle


def split_packets(beats):
    pkts, cur = [], []
    for data, last in beats:
        cur.append(data)
        if last:
            pkts.append(cur)
            cur = []
    return pkts, cur        # cur 非空表示末尾缺 tlast


def scoreboard(expected, observed):
    got, tail = split_packets(observed)
    errors = []
    if tail:
        errors.append(f&quot;末尾 {len(tail)} 拍没有 tlast&quot;)
    if len(got) != len(expected):
        errors.append(f&quot;包数不符: 期望 {len(expected)}，收到 {len(got)}&quot;)
    for i, (exp, act) in enumerate(zip(expected, got)):
        if exp != act:
            errors.append(f&quot;包 {i} 不符: 期望 {exp}，收到 {act}&quot;)
    return errors, got


for bug in (None, &quot;tlast_gate&quot;):
    tx_in, tx_out, cycles = run(bug)
    errors, got = scoreboard(PACKETS, tx_out)
    print(f&quot;[bug={bug or &#39;none&#39;}] cycles={cycles} in_beats={len(tx_in)} &quot;
          f&quot;out_beats={len(tx_out)} packets={len(got)} &quot;
          f&quot;status={&#39;PASS&#39; if not errors else &#39;FAIL&#39;}&quot;)
    for e in errors:
        print(&quot;  -&quot;, e)
    print(&quot;  observed packets:&quot;, [[hex(x) for x in p] for p in got])</code></pre><p> 用 <code>python axi_stream_scoreboard.py</code> 运行，本机实际输出如下： </p><pre><code>[bug=none] cycles=16 in_beats=8 out_beats=8 packets=3 status=PASS
  observed packets: [[&#39;0x11&#39;, &#39;0x22&#39;, &#39;0x33&#39;, &#39;0x44&#39;], [&#39;0x55&#39;], [&#39;0x66&#39;, &#39;0x77&#39;, &#39;0x88&#39;]]
[bug=tlast_gate] cycles=16 in_beats=8 out_beats=8 packets=2 status=FAIL
  - 包数不符: 期望 3，收到 2
  - 包 1 不符: 期望 [85]，收到 [85, 102, 119, 136]
  observed packets: [[&#39;0x11&#39;, &#39;0x22&#39;, &#39;0x33&#39;, &#39;0x44&#39;], [&#39;0x55&#39;, &#39;0x66&#39;, &#39;0x77&#39;, &#39;0x88&#39;]]</code></pre><p> 输出里最值得注意的一点是：故障运行中 <code>in_beats = out_beats = 8</code>，数据一个没少，周期数也一样，只有包数和边界错了。如果测试平台只统计“收了多少拍、数据是否都出现”，或者只把流拼成扁平列表比对，这个缺陷完全藏得住；计分板必须按 <code>tlast</code> 拆包，才能看到“第 2 包被并进了第 3 包”。另外，触发条件是包间有空拍使第一级为空、且单拍包的 tlast 在下游 ready 为低时被接收；源端若背靠背发送，故障反而不出现，这就是“实验室全绿、现场偶发”的原因。 </p><div class="callout tip"><div class="callout-title">把故障注入变成回归用例</div><p> 与其等现场出错，不如在回归里保留一个 <code>bug=tlast_gate</code> 的“变异 DUT”，要求计分板必须报 FAIL；再对照正确 DUT 必须 PASS。这样一旦有人把计分板改坏成“只比数据不比边界”，回归会立刻暴露。类似的变异还有丢 tkeep、反压时改 tdata、包间空拍不更新 tlast。 </p></div><h2 id="复位与错误传播-别让旧包尾粘上新包" tabindex="-1">复位与错误传播：别让旧包尾粘上新包 <a class="header-anchor" href="#复位与错误传播-别让旧包尾粘上新包" aria-label="Permalink to &quot;复位与错误传播：别让旧包尾粘上新包&quot;">​</a></h2><p> 验收还应覆盖包中途复位。复位断言后，每一级的 valid 必须清空，不能让旧包剩余数据与复位释放后的新包拼在一起；若系统允许丢包，也要按包整包丢弃，而不是留下一个半更新的 <code>tlast</code> 或 <code>tkeep</code>。对于定义 <code>tuser</code> 错误标记的接口，错误包仍应按原有包边界结束，下游根据标志丢弃整包；若错误标志改变了边界，后续包永远无法重新对齐，这比丢一包更难排查。 </p><p> 多通道汇聚时，还要明确通道标识由哪个字段携带以及是否随包保持。常见做法是在每拍 <code>tuser</code> 中放通道号，并在汇聚点按通道缓存整包或至少缓存到包尾；如果只在首拍带通道号、后续拍依靠轮询顺序推断，任何一次反压都会让通道错位。把通道、包边界与错误标志三者一起写进接口约定，再设计计分板的比对字段，才能避免“数据都对、归属错了”的隐性故障。 </p><h2 id="失效反例与覆盖矩阵-为什么常规测试抓不到" tabindex="-1">失效反例与覆盖矩阵：为什么常规测试抓不到 <a class="header-anchor" href="#失效反例与覆盖矩阵-为什么常规测试抓不到" aria-label="Permalink to &quot;失效反例与覆盖矩阵：为什么常规测试抓不到&quot;">​</a></h2><p><strong>现象：</strong>同一版 RTL，背靠背连续包测试 100% 通过，加入“包间 1 拍空拍 + 周期反压”后，DMA 偶发收到合包。测试日志只打印了吞吐与字节总数，未打印包数。 </p><p><strong>根因：</strong>接收端 tlast 在 <code>m_ready = 0</code> 且第一级为空时被接受，随即被 <code>m_ready</code> 门控清零。背靠背激励下第一级始终不空，tlast 拍总在下游 ready 为高时被接收，故障路径从未激活。验证团队只写了长度与数据比对，未按包比对。 </p><p><strong>验证：</strong>固定反压序列与包间空拍，逐拍打印 <code>s_valid/s_ready/m_valid/m_ready/m_last</code>，在 tlast 被接收而 <code>m_ready = 0</code> 的拍观察到 <code>last_eff</code> 变为 0；计分板同时报出包数 3→2。再把 tlast 改为随数据寄存后，同样的反压与空拍下三包完整透传。 </p><p><strong>对策：</strong>把“反压 × 包长 × 包间空拍”做成组合覆盖，不要只测峰值吞吐。表 4 给出最小覆盖矩阵；每个用例都要用按包拆分的计分板判定，并附带最大停顿拍数与首包延迟，便于定位是吞吐问题还是边界问题。协议层的 SVA 断言与回归门禁见 <a href="/fpga/06-verification/axi-protocol-checker-demo.html">AXI 协议检查 Demo</a>，分层 testbench 的组织方式见 <a href="/fpga/06-verification/testbench-methodology.html">Testbench 与验证方法</a>。 </p><div class="table-wrap"><table class="data"><caption>表 4 · AXI4-Stream 流水线的最小组件覆盖矩阵（适用：包长 1–8 拍、单通道）</caption><thead><tr><th>用例</th><th>激励条件</th><th>主要命中</th><th>期望判定</th></tr></thead><tbody><tr><td>背靠背长包</td><td>连续 8 拍包、无间隔、ready 恒高</td><td>吞吐与基本透传</td><td>每包 8 拍、包数一致</td></tr><tr><td>单拍包</td><td>每包 1 拍、连续 4 包</td><td>tlast 与首拍重合</td><td>不合并、不丢包</td></tr><tr><td>包间空拍 + 反压</td><td>包间 1–2 拍空拍，ready 周期性拉低</td><td>第一级为空时 tlast 被接收</td><td>边界完整、无合包</td></tr><tr><td>长停顿</td><td>ready 连续低 8 拍后恢复</td><td>两级满、valid 保持、稳定保持</td><td>数据与 tlast 均不丢</td></tr><tr><td>尾拍反压</td><td>tlast 拍恰逢 ready 拉低 1–3 拍</td><td>tlast 稳定与保持</td><td>包尾只在握手拍出现一次</td></tr><tr><td>随机反压</td><td>固定种子、ready 占空比 30%–70%</td><td>综合压力与覆盖率</td><td>包数、内容、吞吐全部核对</td></tr></tbody></table></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><b>定义包语义：</b>包最大/最小长度、空包是否允许、<code>tkeep</code> 尾拍规则、<code>tuser</code> 每拍是否有效，写进接口文档。</li><li><b>tlast 随路寄存：</b>任何流水级里 <code>tlast</code> 与 <code>tdata</code>、<code>tkeep</code> 同进同出，禁止被 <code>m_ready</code> 或内部计数单独门控。</li><li><b>检查组合环与长路径：</b>确认 <code>tready</code> 不组合依赖 <code>tvalid</code>；高频时用 skid buffer 或寄存 ready。</li><li><b>计分板按包比对：</b>输出侧按 <code>tlast</code> 拆包，比对包数、每包字节、尾拍 <code>tkeep</code>；不要只比字节总数。</li><li><b>覆盖反压 × 包长 × 空拍：</b>至少包含单拍包、尾拍反压、包间空拍与长停顿四类组合。</li><li><b>做变异测试：</b>故意丢 tlast、改 tkeep、反压时改 data，确认计分板与断言能在预期拍报错。</li><li><b>检查复位与边界：</b>在包中途复位、复位释放首拍、单拍包紧跟复位等场景下确认状态机回到空闲。</li><li><b>记录吞吐口径：</b>分开报告峰值、含包间空拍与含反压的有效带宽，附 ready 占空比与包长分布。</li></ol><p> 相关阅读：握手与状态机基础见 <a href="/fpga/02-hdl/fsm-handshake-protocols.html">FSM 与握手协议</a>；固定延迟与流水线切分见 <a href="/fpga/02-hdl/rtl-coding-pipelining.html">RTL 编码与流水线</a>；仿真器与回归流程见 <a href="/fpga/02-hdl/simulation-verification.html">仿真与验证方法</a> 及 <a href="/fpga/06-verification/fpga-simulation-ci.html">FPGA 仿真 CI</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] ARM, <em>AMBA 4 AXI4-Stream Protocol Specification</em> (IHI 0051)</strong>：<code>tvalid</code>/<code>tready</code> 握手、<code>tlast</code>、<code>tkeep</code>、<code>tuser</code> 的权威定义与传输规则；以 ARM 官方最新版本为准。</li><li><strong>[A] ARM, <em>AMBA AXI and ACE Protocol Specification</em> (IHI 0022)</strong>：AXI4 内存映射通道与 Stream 的差异、协议依赖与握手原则。</li><li><strong>[A] AMD/Xilinx, <em>AXI4-Stream 相关 IP 文档与 Vivado 设计指南</em>（如 AXI4-Stream Data FIFO、AXI DMA 产品指南）</strong>：流水线 IP 的接口行为与 <code>tlast</code> 处理说明；具体端口与参数以所用版本为准。</li><li><strong>[B] AMD/Xilinx, <em>UltraFast Design Methodology Guide for FPGAs and SoCs</em> (UG949)</strong>：流水线切分、skid buffer 与跨模块接口时序的方法学参考。</li><li><strong>[C] William J. Dally, John W. Poulton, <em>Digital Systems Engineering</em>；Dally 与 Harting 关于流控与弹性缓冲的论文</strong>：valid/ready 流控、skid buffer 与吞吐延迟的基本理论。</li><li><strong>[D] 工程经验与构造算例</strong>：开篇试产合包事故与三包 8 拍激励为教学构造；Python 计分板输出由本机实际运行得到，RTL 为同构示意、未编译；真实项目需以所用仿真器与 IP 版本复核。</li></ul><p> 截至 2026-12，AXI4-Stream 协议细节以 ARM 官方规范为准，FPGA 侧 IP 的接口选项以 AMD/Xilinx 对应版本的产品指南为准；不同数据宽度、<code>tkeep</code> 映射与 <code>tuser</code> 约定会改变边界用例。本文 RTL 未在本机编译（本机无 EDA 仿真器），其行为由 Python 行为模型等价演示；上机前请用目标仿真器与综合工具做语法、时序和协议检查。 </p>`,45)])])}const u=e(s,[["render",l]]);export{h as __pageData,u as default};
