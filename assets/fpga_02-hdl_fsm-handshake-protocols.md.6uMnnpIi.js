import{_ as t,o as e,c as a,a6 as r}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"状态机与握手协议：valid/ready、反压与协议状态机","description":"反压不是加一个 ready 信号那么简单：组合环、死锁、丢拍和时序违例都藏在这里。本文从三段式状态机讲到 valid/ready 规则、2 槽 skid buffer、协议状态机与超时恢复，附可综合 RTL、testbench 与已实跑的 Python 逐拍模型。","frontmatter":{"title":"状态机与握手协议：valid/ready、反压与协议状态机","description":"反压不是加一个 ready 信号那么简单：组合环、死锁、丢拍和时序违例都藏在这里。本文从三段式状态机讲到 valid/ready 规则、2 槽 skid buffer、协议状态机与超时恢复，附可综合 RTL、testbench 与已实跑的 Python 逐拍模型。","outline":[2,3]},"headers":[],"relativePath":"fpga/02-hdl/fsm-handshake-protocols.md","filePath":"fpga/02-hdl/fsm-handshake-protocols.md","lastUpdated":1798101588000}'),i={name:"fpga/02-hdl/fsm-handshake-protocols.md"};function n(s,d,l,o,c,_){return e(),a("div",null,[...d[0]||(d[0]=[r(`<header class="doc-head"><div class="eyebrow">FPGA · 02 HDL · 握手与协议状态机</div><h1>状态机与握手协议：valid/ready、反压与协议状态机</h1><p class="doc-lead"> 数据通路上最常见的“偶尔丢一拍”，往往不是 FIFO 深度不够，而是 valid 与 ready 的协议约定被破坏：源端等 ready 才拉 valid、宿端用组合逻辑把 ready 一路串回上游、状态机在超时后直接回 IDLE 却忘了清请求。反压要同时满足吞吐、时序与可恢复性三个目标。本文把 valid/ready 的五条铁律、三段式状态机、2 槽 skid buffer 与带超时的协议状态机串起来，给出可综合 SystemVerilog、testbench 和已在 Python 中逐拍验证的模型，说明怎样避免死锁并把组合路径切断。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-HDL-FSM</span><span class="chip">章节：02 HDL 与设计方法</span><span class="chip">适用：FPGA 数据通路、AXI-Stream 风格接口与板内协议状态机；SystemVerilog 可综合子集</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、反压为什么总在-偶发丢一拍-里出事" tabindex="-1">一、反压为什么总在“偶发丢一拍”里出事 <a class="header-anchor" href="#一、反压为什么总在-偶发丢一拍-里出事" aria-label="Permalink to &quot;一、反压为什么总在“偶发丢一拍”里出事&quot;">​</a></h2><p> 一条采集流水线：前端 AXI-Stream 风格的采样数据以 250 MHz 进入，经过滤波与打包，再写到 DDR 侧 FIFO。仿真里一切正常；上板后长时间压测，偶尔出现一帧图像底部错位。抓 ILA 看到写 FIFO 的 valid 在反压期间没有保持，上游数据在 ready 拉低的那一拍仍被更新；再往回追，是上游模块用一个组合表达式 <code>s_ready = !full || m_ready</code> 把下游 ready 直接传回，而源端又把 <code>s_valid</code> 写成依赖 <code>s_ready</code>，于是一个长组合环加上错误握手语义，导致“valid 撤销时数据不稳定”。 </p><p> valid/ready 协议看似简单：valid 表示源端有数据，ready 表示宿端能接收，两者同时为高的一拍完成一次传输。但它的正确性依赖几条不对称的约定：valid 一旦拉高，在握手完成前不得撤销（除非复位）；valid 不得等待 ready 才拉高；ready 可以等待 valid，也可以由寄存器产生；传输只发生在时钟沿，组合路径不能跨模块自由穿行。任何一条被破坏，都可能表现为“仿真过、上板偶发错、换块板子又好了”。 </p><div class="callout key"><div class="callout-title">先记五条铁律</div><p>一，valid 不得依赖 ready；二，valid 拉高后在握手前保持，payload 同时保持稳定；三，ready 可以依赖 valid，但不要把 ready 组合长链穿过多个模块；四，一次传输 = valid &amp;&amp; ready 的时钟沿，且只有这一拍；五，时钟使能与复位只在时钟沿采样，不用组合逻辑门控握手信号。</p></div><h2 id="二、三段式状态机-把-输出寄存-写进结构" tabindex="-1">二、三段式状态机：把“输出寄存”写进结构 <a class="header-anchor" href="#二、三段式状态机-把-输出寄存-写进结构" aria-label="Permalink to &quot;二、三段式状态机：把“输出寄存”写进结构&quot;">​</a></h2><p> 可综合状态机推荐“三段式”：第一段用组合逻辑计算 next_state；第二段在时钟沿更新 state；第三段用组合逻辑或寄存器产生输出。更稳妥的做法是输出也寄存器化（Moore 风格），把输出与状态绑定，避免状态译码的毛刺传到下游握手信号。对时序要求高的接口，常把状态机的输出再打一拍，代价是延迟增加一个周期，收益是切断组合路径、便于约束与形式检查。 </p><p> 状态机的安全性同样要设计：所有可能的状态编码要覆盖，非法状态要有恢复路径（default 回 IDLE 并置错误标志，而不是停在未定义状态）；计数器要有上限，超时后进入明确的错误状态并清理握手信号；用 one-hot 还是二进制编码取决于状态数与时序，不要为了“看起来快”手动写一堆并行分支。综合器会按约束与编码风格优化，工程师要做的是让状态转移完整、输出清晰、复位确定，并让断言能检查这些性质。 </p><div class="table-wrap"><table class="data"><caption>表 1：valid/ready 的规则、违反后果与验证方式（条件：同步时钟域、单拍传输；适用于 AXI-Stream 风格与自定义流接口）</caption><thead><tr><th>规则</th><th>正确含义</th><th>违反后的典型现象</th><th>如何检查</th></tr></thead><tbody><tr><td>valid 不依赖 ready</td><td>源端有数据就拉高 valid，不看 ready</td><td>两端互等 → 死锁或吞吐为零</td><td>断言：valid 的置位条件不含 ready；形式检查</td></tr><tr><td>valid 保持与 payload 稳定</td><td>从拉高到握手（或复位）期间 valid 不撤、数据不变</td><td>反压时丢拍、重复拍或数据错位</td><td>断言：<code>$stable(valid) &amp;&amp; $stable(data) until ready</code></td></tr><tr><td>ready 可在任意拍变化</td><td>宿端可随时拉低/拉高；不得要求 ready 保持</td><td>若源端依赖 ready 变化，可能形成组合环</td><td>检查 ready 到 valid 的组合路径</td></tr><tr><td>传输仅发生在握手拍</td><td>valid &amp;&amp; ready 的时钟沿才计数/入队</td><td>计数多/少一次，FIFO 水位漂移</td><td>覆盖率：连续传输、背靠背、单拍脉冲</td></tr><tr><td>不跨模块组合长链</td><td>反压经过寄存或 skid buffer 再返回</td><td>时序违例、组合环、亚稳态风险</td><td>时序报告看 ready 路径；顶层接口加寄存器</td></tr><tr><td>复位确定且同步控制</td><td>复位后 valid=0，状态机 IDLE，计数清零</td><td>复位释放后误发一拍或卡死</td><td>复位仿真、随机复位释放测试</td></tr></tbody></table></div><h2 id="三、反压结构-从直连到-skid-buffer-与异步-fifo" tabindex="-1">三、反压结构：从直连到 skid buffer 与异步 FIFO <a class="header-anchor" href="#三、反压结构-从直连到-skid-buffer-与异步-fifo" aria-label="Permalink to &quot;三、反压结构：从直连到 skid buffer 与异步 FIFO&quot;">​</a></h2><p> 最直接的反压是把下游 ready 拉回上游，但组合路径会随着流水级数增长而变长，跨模块、跨时钟域时更不能这么干。常见折中是插一个 skid buffer（也叫 2 槽弹性缓冲）：主寄存器加一个备用寄存器，s_ready 只由备用寄存器是否占用决定，因此没有从 m_ready 到 s_ready 的组合路径；当 m_ready 拉低时，已在主寄存器的数据保持，来的下一拍暂存到 skid 槽；m_ready 恢复后，主槽被取走，skid 数据顶上来。代价是两拍存储与少量控制逻辑，换来的是反压路径被切断、满吞吐不丢拍。 </p><p> 如果上下游速率或时钟频率不匹配，2 槽 skid 只能吸收短时反压，长时背压会一路传回源端；如果源端不能被反压（比如 ADC 连续输出、无法暂停），则需要异步 FIFO 或足够深的弹性 FIFO 吸收速率差与突发，并配合满/空标志与背压策略。选择结构时要看三点：反压会持续多久、源端能否暂停、以及 ready 是否允许跨模块组合。对“源端可暂停、反压短、时序紧”的场景，skid buffer 是最常用解；对“源端不能停、速率不匹配”的场景，必须用 FIFO，不能用 skid 硬扛。 </p><div class="table-wrap"><table class="data"><caption>表 2：常见反压结构的吞吐、延迟与适用边界（条件：同步接口、数据位宽 W、无反压时每拍 1 拍数据；异步 FIFO 需另加跨域深度预算）</caption><thead><tr><th>结构</th><th>反压路径</th><th>吞吐</th><th>延迟/资源</th><th>适用</th><th>不适用</th></tr></thead><tbody><tr><td>直连（ready 组合传回）</td><td>m_ready 组合到 s_ready，可能跨多层</td><td>满吞吐</td><td>0 拍；0 额外寄存器</td><td>层次浅、模块内短路径</td><td>跨模块/跨时钟域；长流水；高扇出</td></tr><tr><td>单级寄存器（ready = !valid 或 !full）</td><td>寄存器输出，切断路径</td><td>反压恢复后有气泡，约 1/2 吞吐</td><td>1 拍；1 组寄存器</td><td>低速、非连续流</td><td>要求满吞吐的连续流</td></tr><tr><td>2 槽 skid buffer</td><td>s_ready 由 skid 占用寄存器产生</td><td>满吞吐（恢复时最多 1 拍输入气泡）</td><td>2 槽；约 2W+ 个 FF</td><td>可暂停的流、短时反压、模块边界</td><td>源端不可暂停、长时间背压</td></tr><tr><td>同步 FIFO（浅）</td><td>满标志寄存输出</td><td>满吞吐</td><td>深度可配；BRAM/LUTRAM</td><td>突发吸收、速率差</td><td>极低延迟闭环</td></tr><tr><td>异步 FIFO</td><td>格雷码指针跨域 + 满/空标志</td><td>受两端速率与深度限制</td><td>深度按突发与同步延迟算</td><td>跨时钟域数据流、源端不可停</td><td>低延迟强反馈环；深度预算不足</td></tr></tbody></table></div><h2 id="四、可运行-demo-2-槽-skid-buffer-的逐拍模型" tabindex="-1">四、可运行 Demo：2 槽 skid buffer 的逐拍模型 <a class="header-anchor" href="#四、可运行-demo-2-槽-skid-buffer-的逐拍模型" aria-label="Permalink to &quot;四、可运行 Demo：2 槽 skid buffer 的逐拍模型&quot;">​</a></h2><p> 下面脚本用 Python 对 2 槽 skid buffer 做逐拍建模：源端送 12 拍数据，valid 保持到握手；宿端按固定模式反压（周期性地拉低 ready）；模型在每个时钟沿先算 pop/push，再更新寄存器，并断言占用不超过 2、skid 满时 s_ready 必须为 0、输出顺序与输入一致。脚本同时演示“valid 等 ready、ready 等 valid”的死锁反例。这个 Python 模型与后面的 SystemVerilog RTL 逐拍等价；本机没有 iverilog/Vivado，RTL 与 testbench 未在本机运行，但模型输出可作为 RTL 仿真的预期波形。 </p><pre><code>&quot;&quot;&quot;valid/ready 双槽 skid buffer 的逐拍模型，以及两端互等的死锁反例。&quot;&quot;&quot;
N = 12
READY = [1, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]

def run_skid():
    main_d = skid_d = 0
    main_v = skid_v = False
    nxt = 0
    out, rows = [], []
    for cyc in range(len(READY)):
        s_v = nxt &lt; N
        start_skid_v = skid_v
        s_ready = not start_skid_v            # 只由寄存器状态决定，无 m_ready 组合路径
        m_ready = READY[cyc]
        pop = main_v and m_ready
        push = s_v and s_ready
        occ = int(main_v) + int(skid_v)
        rows.append((cyc, int(s_v), int(s_ready), nxt if s_v else None,
                     int(main_v), m_ready, main_d if main_v else None, occ))
        assert not (start_skid_v and s_ready)
        if pop:
            out.append(main_d)
        if pop:
            if skid_v:
                main_d, main_v = skid_d, True
                skid_v = False
            elif push:
                main_d, main_v = nxt, True
            else:
                main_v = False
        else:
            if push:
                if not main_v:
                    main_d, main_v = nxt, True
                else:
                    skid_d, skid_v = nxt, True
        if push:
            nxt += 1
        assert occ &lt;= 2
        if nxt == N and not main_v and not skid_v and cyc &gt; 5:
            break
    print(&quot;cyc | s_v s_rdy in | m_v m_rdy out | occ&quot;)
    for r in rows:
        print(f&quot;{r[0]:3d} |  {r[1]}    {r[2]}   {str(r[3]):&gt;2}  |  {r[4]}    {r[5]}   {str(r[6]):&gt;2} |  {r[7]}&quot;)
    ok = out == list(range(N))
    print(f&quot;接受 {nxt}/{N}，输出 {len(out)}/{N}，顺序正确={ok}，最大占用={max(r[7] for r in rows)}&quot;)
    assert ok and len(out) == N

def run_deadlock():
    &quot;&quot;&quot;反例：源端等 ready 才拉 valid，宿端等 valid 才拉 ready -&gt; 永不相交。&quot;&quot;&quot;
    s_valid = False
    for cyc in range(4):
        s_ready = False                       # 宿端尚未看到 valid，不拉 ready
        s_valid = True and s_ready            # 源端等 ready 才拉 valid（违反协议）
        print(f&quot;cycle {cyc}: s_valid={int(s_valid)} s_ready={int(s_ready)} m_valid=0 -&gt; 0 次传输&quot;)
    print(&quot;结论：valid 不得等待 ready 才能拉高，否则形成组合/协议死锁。&quot;)

print(&quot;== 1. skid buffer（2 槽，s_ready 寄存） ==&quot;)
run_skid()
print(&quot;\\n== 2. 反例：valid 等 ready、ready 等 valid ==&quot;)
run_deadlock()</code></pre><p> 运行 <code>python fsm_demo.py</code>（Python 3.10+，约 0.05 秒），实际输出： </p><pre><code>== 1. skid buffer（2 槽，s_ready 寄存） ==
cyc | s_v s_rdy in | m_v m_rdy out | occ
  0 |  1    1    0  |  0    1   None |  0
  1 |  1    1    1  |  1    1    0 |  1
  2 |  1    1    2  |  1    1    1 |  1
  3 |  1    1    3  |  1    0    2 |  1
  4 |  1    0    4  |  1    0    2 |  2
  5 |  1    0    4  |  1    0    2 |  2
  6 |  1    0    4  |  1    1    2 |  2
  7 |  1    1    4  |  1    0    3 |  1
  8 |  1    0    5  |  1    1    3 |  2
  9 |  1    1    5  |  1    1    4 |  1
 10 |  1    1    6  |  1    1    5 |  1
 11 |  1    1    7  |  1    1    6 |  1
 12 |  1    1    8  |  1    0    7 |  1
 13 |  1    0    9  |  1    0    7 |  2
 14 |  1    0    9  |  1    1    7 |  2
 15 |  1    1    9  |  1    1    8 |  1
 16 |  1    1   10  |  1    1    9 |  1
 17 |  1    1   11  |  1    1   10 |  1
 18 |  0    1   None  |  1    1   11 |  1
接受 12/12，输出 12/12，顺序正确=True，最大占用=2

== 2. 反例：valid 等 ready、ready 等 valid ==
cycle 0: s_valid=0 s_ready=0 m_valid=0 -&gt; 0 次传输
cycle 1: s_valid=0 s_ready=0 m_valid=0 -&gt; 0 次传输
cycle 2: s_valid=0 s_ready=0 m_valid=0 -&gt; 0 次传输
cycle 3: s_valid=0 s_ready=0 m_valid=0 -&gt; 0 次传输
结论：valid 不得等待 ready 才能拉高，否则形成组合/协议死锁。</code></pre><p> 读这张逐拍表要抓四个细节。第一，周期 3 下游 m_ready 拉低时 s_ready 仍为 1，输入 3 被接收并放入 skid（主槽的 2 保持）；从周期 4 起 skid 已满，s_ready 变为 0，输入 4 暂不被接收，周期 5 仍为 0：这正是“skid 满则不再收”的背压。第二，周期 6 下游恢复，主槽的 2 被取走，skid 的 3 顶到主槽；这一拍 s_ready 仍为 0（由周期 6 开始时的 skid_v=1 决定），输入 4 仍未被接收；周期 7 s_ready 回到 1，输入 4 才被接收并进入 skid。这就是“恢复时最多 1 拍输入气泡”，输出侧却没有断流。第三，周期 8–17 主槽与 skid 交替，最大占用始终不超过 2，输出顺序 0..11 完全正确。第四，死锁反例里两端都在等对方先动，传输数永远是 0；这不是某个细节写错，而是把“valid 不得依赖 ready”这条协议前提违反了。 </p><h2 id="五、可综合-rtl-2-槽-skid-buffer-与-testbench" tabindex="-1">五、可综合 RTL：2 槽 skid buffer 与 testbench <a class="header-anchor" href="#五、可综合-rtl-2-槽-skid-buffer-与-testbench" aria-label="Permalink to &quot;五、可综合 RTL：2 槽 skid buffer 与 testbench&quot;">​</a></h2><p> 下面的 SystemVerilog 模块与 Python 模型逐拍等价：主槽 <code>main_v/main_d</code>、备用槽 <code>skid_v/skid_d</code>；<code>s_ready = !skid_v</code> 只由寄存器输出，不经过 <code>m_ready</code>；<code>m_valid/m_data</code> 也由寄存器直接驱动。时钟沿上的逻辑按“先 pop 主槽、再把 skid 顶上或接收新数据、否则把新数据放进主槽或 skid”的顺序用非阻塞赋值完成，因此没有组合环。注意：<code>s_ready</code> 用 <code>!</code> 取反 skid 寄存器，不经过 <code>m_ready</code>；复位采用同步低有效，实际芯片中按复位策略决定是否改为异步置位同步释放。 </p><pre><code>module skid_buf #(parameter int W = 16) (
  input  logic         clk,
  input  logic         rst_n,       // 同步低有效，复位控制状态
  input  logic         s_valid,
  output logic         s_ready,
  input  logic [W-1:0] s_data,
  output logic         m_valid,
  input  logic         m_ready,
  output logic [W-1:0] m_data
);
  logic         main_v, skid_v;
  logic [W-1:0] main_d, skid_d;

  assign s_ready = !skid_v;          // 仅由寄存器驱动：无 m_ready -&gt; s_ready 组合路径
  assign m_valid = main_v;
  assign m_data  = main_d;

  always_ff @(posedge clk) begin
    if (!rst_n) begin
      main_v &lt;= 1&#39;b0;
      skid_v &lt;= 1&#39;b0;
    end else if (main_v &amp;&amp; m_ready) begin
      if (skid_v) begin              // 主槽被取走，skid 顶上
        main_v &lt;= 1&#39;b1; main_d &lt;= skid_d; skid_v &lt;= 1&#39;b0;
      end else if (s_valid &amp;&amp; s_ready) begin
        main_v &lt;= 1&#39;b1; main_d &lt;= s_data;
      end else begin
        main_v &lt;= 1&#39;b0;
      end
    end else if (s_valid &amp;&amp; s_ready) begin
      if (!main_v) begin
        main_v &lt;= 1&#39;b1; main_d &lt;= s_data;
      end else begin
        skid_v &lt;= 1&#39;b1; skid_d &lt;= s_data;
      end
    end
  end
endmodule</code></pre><p> 对应的 testbench 在每个时钟沿检查输出顺序，并让下游按固定模式反压；源端在时钟下降沿更新数据，握手发生在上升沿。需要说明：本机没有 SystemVerilog 仿真器，这段 RTL 与 testbench 未在本机执行；其行为已由上节的 Python 逐拍模型验证，testbench 打印的预期结果是 <code>PASS: accepted=12 delivered=12</code>。testbench 使用周期性反压（每 8 拍停 2 拍），Python 模型使用另一组更长反压序列，所以逐拍波形不必逐行相同，但两者都应以 12/12 无错通过；若要逐拍对照，可把 TB 的 <code>m_ready</code> 表达式替换为 Python 里的 <code>READY</code> 序列。在 Vivado xsim、Questa 或 iverilog（需支持 SystemVerilog）中运行时，若结果不符，优先检查 <code>s_ready</code> 是否被综合成 <code>m_ready</code> 的组合函数、以及 testbench 的采样沿是否对齐。 </p><pre><code>module tb_skid_buf;
  localparam int N = 12;
  logic clk = 1&#39;b0, rst_n = 1&#39;b0;
  logic s_valid = 1&#39;b0, m_ready;
  logic [7:0] s_data = &#39;0;
  logic s_ready, m_valid;
  logic [7:0] m_data;
  int cyc = 0, accepted = 0, delivered = 0, errors = 0;

  always #5 clk = ~clk;             // 100 MHz 仿真时钟，周期与模型逐拍对应
  skid_buf #(.W(8)) dut (.*);

  always_ff @(posedge clk) begin
    if (rst_n &amp;&amp; s_valid &amp;&amp; s_ready) accepted &lt;= accepted + 1;
    if (rst_n &amp;&amp; m_valid &amp;&amp; m_ready) begin
      if (m_data !== delivered[7:0]) begin
        $error(&quot;order error: got %0d expected %0d&quot;, m_data, delivered);
        errors &lt;= errors + 1;
      end
      delivered &lt;= delivered + 1;
    end
    cyc &lt;= cyc + 1;
  end

  assign m_ready = rst_n &amp;&amp; (cyc % 8 != 3) &amp;&amp; (cyc % 8 != 4);   // 周期性反压

  initial begin
    repeat (3) @(posedge clk);
    @(negedge clk); rst_n = 1&#39;b1;
    @(negedge clk); s_valid = 1&#39;b1; s_data = 8&#39;d0;
    for (int i = 0; i &lt; N; ) begin
      @(posedge clk);
      if (s_ready) begin
        i++;
        @(negedge clk);
        if (i &lt; N) s_data = i[7:0]; else s_valid = 1&#39;b0;
      end
    end
    wait (delivered == N);
    repeat (2) @(posedge clk);
    if (accepted == N &amp;&amp; delivered == N &amp;&amp; errors == 0)
      $display(&quot;PASS: accepted=%0d delivered=%0d&quot;, accepted, delivered);
    else
      $display(&quot;FAIL: accepted=%0d delivered=%0d errors=%0d&quot;, accepted, delivered, errors);
    $finish;
  end

  initial begin
    #5000;
    $fatal(1, &quot;TIMEOUT&quot;);
  end
endmodule</code></pre><h2 id="六、协议状态机-请求、应答、超时与恢复" tabindex="-1">六、协议状态机：请求、应答、超时与恢复 <a class="header-anchor" href="#六、协议状态机-请求、应答、超时与恢复" aria-label="Permalink to &quot;六、协议状态机：请求、应答、超时与恢复&quot;">​</a></h2><p> 流接口之外，板内还常有“请求—应答”型协议：FPGA 向外部 ADC/DAC、EEPROM、传感器或另一颗芯片发请求，等应答或超时后重试。这类协议状态机要把四件事写清：请求信号何时拉高、payload 保持到什么时候、等待应答的上限是多少、超时/错误后如何清理并回到 IDLE。一个常见错误是“超时后直接回 IDLE，但 req 还保持高”，下一次请求到来时对端看到 req 仍有效，误以为重复请求或直接不应答；另一个错误是收到 ack 的同一拍立刻撤 req，却没有考虑 ack 与 req 的互相依赖，形成组合环或丢应答。 </p><p> 推荐的结构是四相或两相握手：IDLE → 发起请求（拉高 req、锁存 payload、启动计时器）→ WAIT_ACK（同步 ack；若收到 ack，撤 req 并进入 WAIT_RELEASE 或 DONE；若计时器超时，置 err 并撤 req 后回 IDLE）→ DONE（输出完成脉冲并回 IDLE）。每个状态都要有明确的退出条件；超时计数用寄存器，不要用组合比较器直接驱动状态；错误标志要锁存到软件或上层明确清除，不能只亮一拍。对跨时钟域的 req/ack，必须经两级同步器并遵守 CDC 规则；协议状态机所在域只与同步后的信号交互。 </p><pre><code>协议状态机（示意，时钟域 A；req 与 ack 若跨域须先经 2FF 同步）：
  IDLE        : req=0, err=0, done=0
                start=1 -&gt; 锁存 payload, timer=0, req=1, state=WAIT_ACK
  WAIT_ACK    : req=1
                ack_sync=1          -&gt; req=0, done=1, state=WAIT_RELEASE
                timer==TMO &amp;&amp; !ack  -&gt; req=0, err=1, state=WAIT_RELEASE（或直接回 IDLE）
                else                -&gt; timer=timer+1
  WAIT_RELEASE: req=0
                ack_sync=0          -&gt; done=0, state=IDLE
                timer==TMO          -&gt; err=1, done=0, state=IDLE（对端未释放 ack）
  约束：TMO 覆盖对端最坏响应 + 同步延迟 + 安全余量；err 保持到软件写 1 清除；
        req、payload 在 WAIT_ACK 期间保持不变；ack 同步后只用于本域状态判断。
  死锁防线：源端发起请求不依赖 ack；宿端回 ack 不依赖 req 撤销；两边都只经同步器看对方。</code></pre><p> 协议状态机的验证不能只测“正常一次请求—应答”。至少覆盖：背靠背请求、应答晚到一拍、应答永远不来（超时）、应答在超时后姗姗来迟、复位落在 WAIT_ACK 中途、对端提前释放 ack、以及 payload 在等待期间被外部改写。用断言检查 <code>req</code> 在 WAIT_ACK 不撤销、<code>payload</code> 稳定、超时后 <code>req=0</code>、错误有一次清除机会；用覆盖率确认每个状态与每条转移都被走到。形式验证（SVA/属性检查）对这类小状态机很划算，可以把“死锁不存在、超时必达”作为可证明的性质。 </p><div class="table-wrap"><table class="data"><caption>表 3：请求—应答协议状态机的状态、转移与检查点（条件：单时钟域状态机，跨域信号已同步；TMO 按最坏响应与同步延迟设计）</caption><thead><tr><th>状态</th><th>输出</th><th>转移条件</th><th>下一状态</th><th>断言/检查点</th></tr></thead><tbody><tr><td>IDLE</td><td>req=0, done=0</td><td>start=1：锁存 payload、timer=0、req=1</td><td>WAIT_ACK</td><td>空闲时 req 必须为 0；payload 可更新</td></tr><tr><td>WAIT_ACK</td><td>req=1，payload 保持</td><td>ack_sync=1：撤 req、置 done</td><td>WAIT_RELEASE</td><td>req 不得在超时前撤销；payload 稳定</td></tr><tr><td>WAIT_ACK</td><td>req=1，timer 递增</td><td>timer==TMO 且无 ack：撤 req、置 err</td><td>IDLE 或 WAIT_RELEASE</td><td>超时后一拍内 req=0；err 保持到清除</td></tr><tr><td>WAIT_RELEASE</td><td>req=0, done=1</td><td>ack_sync=0：done=0</td><td>IDLE</td><td>对端释放前不得发下一次请求</td></tr><tr><td>WAIT_RELEASE</td><td>req=0, timer 递增</td><td>timer==TMO 且 ack 未释放：置 err、清 done</td><td>IDLE</td><td>防止对端 ack 挂死导致状态机卡住</td></tr><tr><td>任意</td><td>—</td><td>rst_n=0</td><td>IDLE</td><td>复位后 req=0、done=0、err=0、timer=0</td></tr></tbody></table></div><h2 id="七、失效反例-一个组合-ready-如何毁掉整条流水线" tabindex="-1">七、失效反例：一个组合 ready 如何毁掉整条流水线 <a class="header-anchor" href="#七、失效反例-一个组合-ready-如何毁掉整条流水线" aria-label="Permalink to &quot;七、失效反例：一个组合 ready 如何毁掉整条流水线&quot;">​</a></h2><p> 某 4K60 视频处理链路在仿真中通过，上板后偶发“每帧底部几行错位”。现象只在连续高负载时出现，降低输入帧率就消失。第一阶段误判为 FIFO 深度不足，把 FIFO 从 64 加深到 256，问题依旧；第二阶段用 ILA 抓写侧 ready 与 valid，发现写 FIFO 的 ready 由 <code>!full || m_ready</code> 组合产生，并一路穿过两个模块回到源端；而源端为了“等下游准备好再发”，把 <code>s_valid</code> 写成 <code>has_data &amp;&amp; s_ready</code>。在某种反压组合下，源端看到 s_ready 的瞬时高电平后拉高 valid，下一拍 ready 又因下游满而变低，valid 随即撤销，握手没有完成，但源端已把数据指针前移，造成丢拍和错位。 </p><p> 根因不是 FIFO 深度，而是协议约定被破坏：valid 依赖了 ready，且 ready 是组合长路径。修复分三步：第一，把源端改成“有数据就拉高 valid，并保持到握手”，同时 payload 在握手前保持稳定；第二，在模块边界插入 2 槽 skid buffer，让 <code>s_ready</code> 只由寄存器产生，切断 <code>m_ready → s_ready</code> 的组合路径；第三，在接口上增加断言：valid 拉高后在 ready 之前不得撤销、payload 稳定、每次握手只发生一拍；并在回归里加入随机反压与长包测试。改后同一块板在高负载下连续运行 48 小时未再复现，FIFO 深度也降回 64。 </p><p> 第二个反例来自协议状态机：某传感器配置接口在 ack 迟迟不来时超时回 IDLE，但 req 没有撤低；下一次配置请求到来时，传感器仍处于上一次请求的处理状态，直接忽略了新请求，表现为“上电偶发配置失败，必须重新上电”。修复是在超时分支强制撤 req、进入 WAIT_RELEASE 等 ack 释放（并加超时保护），同时把错误锁存供上层读取。这个案例同样是按公开协议与工程实践构造的演示，不指向具体器件。 </p><div class="table-wrap"><table class="data"><caption>表 4：握手与状态机的典型失效、定位与修复（条件：同步数字接口，跨时钟域场景另见 CDC 页面；按“仿真通过、上板偶发”的现场归纳）</caption><thead><tr><th>现象</th><th>可能根因</th><th>定位手段</th><th>修复/验证</th></tr></thead><tbody><tr><td>吞吐为零、两端都不动</td><td>valid 等 ready、ready 等 valid 的互等；组合环</td><td>看 valid/ready 依赖图；仿真中查看首次握手</td><td>valid 不依赖 ready；断开组合环；加断言</td></tr><tr><td>反压时丢一拍/重复拍</td><td>valid 或 payload 在握手前变化；指针提前更新</td><td>ILA 抓 valid/ready/data 与数据指针；断言</td><td>握手成功才更新指针；skid/FIFO 寄存反压</td></tr><tr><td>ready 路径时序违例</td><td>m_ready 组合穿过多级逻辑到 s_ready</td><td>时序报告看 ready 端点；检查组合环</td><td>边界加 skid buffer 或寄存 ready；重新约束</td></tr><tr><td>状态机卡在 WAIT_ACK</td><td>无超时、ack 丢失、对端未释放 ack</td><td>状态寄存器/ILA；协议分析仪</td><td>超时撤 req、等释放、错误锁存与重试</td></tr><tr><td>复位后误发一拍</td><td>复位释放未同步；valid 在复位期间被组合置位</td><td>复位释放波形；仿真随机释放</td><td>异步置位同步释放；valid 复位为 0；状态机默认回 IDLE</td></tr><tr><td>偶尔进入非法状态</td><td>状态编码未覆盖/无 default；跨时钟域采样</td><td>断言非法状态；CDC 检查</td><td>补 default 与恢复；跨域加同步器</td></tr></tbody></table></div><h2 id="八、检查清单与约束要点" tabindex="-1">八、检查清单与约束要点 <a class="header-anchor" href="#八、检查清单与约束要点" aria-label="Permalink to &quot;八、检查清单与约束要点&quot;">​</a></h2><ol class="steps"><li><strong>先画握手依赖图</strong>：valid 是否依赖 ready？ready 是否组合穿过多级模块？跨时钟域是否经过同步器？</li><li><strong>统一握手语义</strong>：所有模块使用同一套 valid/ready 规则；文档写明复位值、反压要求与 payload 保持条件。</li><li><strong>模块边界做寄存</strong>：反压路径经过 skid buffer 或 FIFO 标志寄存；不要把 ready 直接拉成跨模块组合链。</li><li><strong>指针只在握手拍更新</strong>：计数/地址/ FIFO 写使能都只由 <code>valid &amp;&amp; ready</code> 的时钟沿驱动。</li><li><strong>状态机完整</strong>：有 default、有超时上限、有错误锁存与清除路径；复位时清 req/done/err/timer。</li><li><strong>超时与重试有界</strong>：重试次数与退避上限明确；对端未释放握手信号时先等待释放，避免重复请求。</li><li><strong>断言覆盖协议</strong>：valid 保持、payload 稳定、单拍握手、非法状态、超时后 req=0、复位后状态。</li><li><strong>随机反压回归</strong>：随机化 ready 模式、背靠背请求、迟到/丢失 ack、复位中途插入；检查顺序与计数。</li><li><strong>约束与时序</strong>：如必须保留组合 ready，限制其范围并加时序约束；优先用寄存 ready 的结构从根上消除长路径。</li><li><strong>记录未跑仿真</strong>：本文 RTL/TB 未在本机运行，仅以 Python 逐拍模型验证；上板前务必在目标工具链里跑通 TB 与断言。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><div class="rel-links"><a href="/fpga/02-hdl/rtl-coding-pipelining.html">RTL 编码、流水线与 FSMD</a><a href="/fpga/02-hdl/cdc.html">跨时钟域（CDC）设计与验证</a><a href="/fpga/02-hdl/timing-constraints-sdc.html">时序约束与 SDC/XDC</a><a href="/fpga/02-hdl/simulation-verification.html">仿真、testbench 与功能验证</a><a href="/fpga/06-verification/">06 验证、调试与量产</a><a href="/fpga/02-hdl/">返回 02 HDL 与设计方法</a></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文是截至 2026-12 的公开资料与工程实践整理。valid/ready 规则、skid buffer 与协议状态机是按公开接口惯例与可综合语义构造的通用设计；SystemVerilog RTL 与 testbench 未在本机仿真运行（本机无仿真器），其逐拍行为由 Python 模型验证，预期输出为 <code>PASS: accepted=12 delivered=12</code>。实际项目的握手协议、超时上限、重试策略与约束须结合所用接口规范、器件手册与验证计划确定。文中 ILA 现场与失效案例为按公开工程经验构造的复合演示，不指向具体项目。 </p><div class="sources"><ol><li>IEEE 1800-2017 SystemVerilog 与 IEEE 1364-2005 Verilog（A/C）：always_ff/always_comb、非阻塞赋值、可综合子集与断言语义。</li><li>ARM，《AMBA AXI4-Stream Protocol Specification》（B；IHI 0051）：TVALID/TREADY 握手规则、反压与包边界；具体版本以 ARM 官方发布为准。</li><li>AMD/Xilinx，《Vivado Design Suite User Guide: Synthesis》UG901 与《UltraFast Design Methodology Guide》UG949（A/B）：可综合编码风格、时序收敛与接口寄存建议。</li><li>AMD/Xilinx，《Vivado Design Suite User Guide: Logic Simulation》UG900 与《Using Constraints》UG903（A/B）：testbench、断言与接口约束；具体命令以所用版本为准。</li><li>Intel/Altera，《Intel Quartus Prime Pro Edition User Guide: Design Recommendations》与《Design Optimization》（A/B，文档编号随版本变化）：状态机编码、流水线与反压结构建议。</li><li>Clifford E. Cummings 等关于 valid/ready 流水线与 skid buffer 的公开工程论文与技术文章（C）：弹性缓冲、全吞吐与反压切断的经典结构。</li><li>本文 Python 逐拍模型、RTL/TB、协议状态机表与失效案例（D）：均为按公开协议与工程方法构造的教学示例，不构成具体接口或项目的签核结论。</li></ol></div>`,42)])])}const m=t(i,[["render",n]]);export{p as __pageData,m as default};
