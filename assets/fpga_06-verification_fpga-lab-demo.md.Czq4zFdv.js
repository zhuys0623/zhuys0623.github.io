import{_ as t,o as d,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const b=JSON.parse('{"title":"FPGA 小项目 Demo：从计数器到 AXI-Lite 外设","description":"一个可照着做的端到端小项目：100 MHz 心跳与按键消抖、AXI-Lite 寄存器文件、自检主设备、ILA 观察与自检 testbench。给出完整 RTL/TB/Tcl 代码、黄金参考模型实际输出、逐项验收步骤与常见失效排查。","frontmatter":{"title":"FPGA 小项目 Demo：从计数器到 AXI-Lite 外设","description":"一个可照着做的端到端小项目：100 MHz 心跳与按键消抖、AXI-Lite 寄存器文件、自检主设备、ILA 观察与自检 testbench。给出完整 RTL/TB/Tcl 代码、黄金参考模型实际输出、逐项验收步骤与常见失效排查。","outline":[2,3]},"headers":[],"relativePath":"fpga/06-verification/fpga-lab-demo.md","filePath":"fpga/06-verification/fpga-lab-demo.md","lastUpdated":1798101588000}'),r={name:"fpga/06-verification/fpga-lab-demo.md"};function s(l,e,o,_,i,c){return d(),n("div",null,[...e[0]||(e[0]=[a(`<header class="doc-head"><div class="eyebrow">FPGA · 06 验证与调试 · 端到端 Demo</div><h1>FPGA 小项目 Demo：从计数器到 AXI-Lite 外设</h1><p class="doc-lead"> 读懂时钟约束、握手协议和 ILA 触发，不等于能独立做出一块能演示、能验收的板子。本文把一个小项目 从零串到底：100 MHz 心跳与按键消抖、一个带 ID/CTRL/STATUS/COUNT/SCRATCH 的 AXI-Lite 从设备、 一个上电自检主设备、自检 testbench、黄金参考模型与 ILA 观察步骤。重点不是“让它亮”，而是让 独立到达的 AW/W、按键极性、消抖参数与仿真/上板差异都被测试和验收覆盖。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-VER-DEMO</span><span class="chip">维度：验证与调试 · 端到端</span><span class="chip">适用：Artix-7 等 7 系列板卡（Vivado）</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、项目目标、文件结构与验收口径" tabindex="-1">一、项目目标、文件结构与验收口径 <a class="header-anchor" href="#一、项目目标、文件结构与验收口径" aria-label="Permalink to &quot;一、项目目标、文件结构与验收口径&quot;">​</a></h2><p> 目标是在一块带 100 MHz 时钟、至少 4 个 LED 与 1 个按键的 7 系列板卡上，做一个“按键计数 + 心跳” 外设：心跳 LED 每秒翻转一次；按键经两级同步与 10 ms 消抖后产生单拍脉冲；使能有效时，每按一次 计数加一；计数与状态可通过 AXI-Lite 读取、清空与开关。板上没有 PS 或软核也没关系，顶层内置 一个上电只跑一次的自检主设备：读 ID、写 SCRATCH 再读回、使能计数，全部正常则错误 LED 保持熄灭， 否则点亮错误 LED 并把结果留在 ILA 里。 </p><p> 验收分两层。仿真层：自检 testbench 覆盖 15 项检查，包括 ID、SCRATCH 读写、AW 先到/W 先到/ 同拍、WSTRB 部分写、CTRL 使能、状态位、一次干净按键、抖动拒绝、清空、只读寄存器保护与关闭使能； 全部通过输出 <code>RESULT: 15/15 PASS</code>。板级层：上电后 LED0 闪烁、LED1 常亮（计数使能）、 LED2 按下时亮、LED3 熄灭；连续按 3 次，ILA 中 <code>press_count</code> 依次为 1、2、3；若把按键 换成低有效板卡而没做极性处理，应能在 STATUS 里立刻看出异常。两层都过，才算“这个外设可用”。 </p><p> 文件结构保持最小：<code>rtl/debounce.sv</code>、<code>rtl/axi_lite_regs.sv</code>、 <code>rtl/lab_master.sv</code>、<code>rtl/top.sv</code>、<code>tb/tb_axi_lite_regs.sv</code>、 <code>xdc/top.xdc</code>，以及仅用于生成验收期望的 <code>golden/lab_golden.py</code>。目标器件 以 <code>xc7a35tcpg236-1</code> 为例，其他 7 系列器件只需在工程里改 part；引脚约束必须使用 板卡厂商提供的母 XDC，本文不抄具体引脚号，避免与你手上的板卡不一致。 </p><div class="table-wrap"><table class="data"><caption>表 1 · AXI-Lite 寄存器映射（32 位数据、8 位字节地址、按字对齐访问；低 2 位忽略）</caption><thead><tr><th>偏移</th><th>名称</th><th>属性</th><th>位定义与行为</th><th>复位值</th></tr></thead><tbody><tr><td><code>0x00</code></td><td>ID</td><td>RO</td><td>固定 <code>0x46504741</code>（ASCII “FPGA”）；写入忽略</td><td><code>0x46504741</code></td></tr><tr><td><code>0x04</code></td><td>CTRL</td><td>RW</td><td>[0] <code>cnt_en</code> 计数使能；[1] <code>clr</code> 写 1 清 COUNT，自身读回 0（自清零）；仅字节 0 有效</td><td><code>0x00000000</code></td></tr><tr><td><code>0x08</code></td><td>STATUS</td><td>RO</td><td>[0] <code>cnt_en</code>；[1] <code>btn_pressed</code> 消抖后的按键电平；其余位读 0</td><td><code>0x00000000</code></td></tr><tr><td><code>0x0C</code></td><td>COUNT</td><td>RO</td><td>消抖按键按下次数，32 位饱和计数；写 1 清 0 需经 CTRL[1]，直接写忽略</td><td><code>0x00000000</code></td></tr><tr><td><code>0x10</code></td><td>SCRATCH</td><td>RW</td><td>32 位通用暂存，按 <code>s_wstrb</code> 字节写；用于读写与握手自检</td><td><code>0x00000000</code></td></tr><tr><td>其他</td><td>—</td><td>—</td><td>读返回 0；写忽略；响应均为 OKAY（演示简化，未实现 DECERR）</td><td>—</td></tr></tbody></table></div><p> 选择这组寄存器是刻意的：ID 用来验证读通道与地址译码；SCRATCH 用字节写与回读验证写通道、 <code>s_wstrb</code> 与 AW/W 独立到达；CTRL/STATUS/COUNT 把“片上逻辑 → 寄存器”的跨模块连接 接进来；COUNT 的只读与 CTRL[1] 自清零检验“不是所有写都生效”。所有这些都比点灯更能代表真实 外设的开发与验收。 </p><h2 id="二、握手先于功能-aw-与-w-不是一对孪生兄弟" tabindex="-1">二、握手先于功能：AW 与 W 不是一对孪生兄弟 <a class="header-anchor" href="#二、握手先于功能-aw-与-w-不是一对孪生兄弟" aria-label="Permalink to &quot;二、握手先于功能：AW 与 W 不是一对孪生兄弟&quot;">​</a></h2><p> AXI4-Lite 的写事务有两条互相独立的通道：写地址（AW）与写数据（W）。主设备可以先发 AW、再发 W， 也可以先发 W、再发 AW，还可以同一拍一起发；从设备必须各自握手、各自锁存，等两者都到齐后再执行 写并给出单拍写响应 B。读事务同样独立：AR 握手后，从设备给 RVALID 与 RDATA，等 RREADY 完成。 初学实现最容易写错的地方，是假设 <code>s_awvalid &amp;&amp; s_wvalid</code> 同时成立才动作，或用 <code>s_awready = s_wready</code> 把两条通道绑在一起；仿真里主设备同拍发就全过，一接真实 PS 或互连（常常先给 AW、隔几拍才给 W）就永久卡住。 </p><p> 本项目用两个“暂存 + 完成”小状态解决：<code>aw_hold/awaddr_q</code> 锁存已握手的地址， <code>w_hold/wdata_q/wstrb_q</code> 锁存已握手的数据与字节选通；当两者都有效且当前没有待发写响应 （<code>!s_bvalid</code>）时，产生一拍 <code>wr_fire</code>，执行写、置 BVALID，同时清掉两个 hold。这样，AW 先到就只锁地址，W 后到再一起触发；W 先到同理；同拍到达时两个 hold 都在本拍 置位、下一拍触发。读侧更简单：<code>s_arready = !s_rvalid</code>，握手即给出 RVALID 与 RDATA， 等 RREADY 后清 RVALID。所有输出都不组合依赖输入 valid，避免组合环路与“同一拍又来新请求”的竞态。 </p><div class="callout key"><div class="callout-title">验收时一定要测三种到达顺序</div><p> 同拍、AW 先到、W 先到。少了后两种，你验证的只是一个“理想主设备”下的从设备；真实片上互连 不会保证两通道同拍。同理，<code>BREADY</code> 与 <code>RREADY</code> 也要允许被反压若干拍， 不能假设永远为 1。 </p></div><h2 id="三、rtl-实现-1-两级同步与消抖" tabindex="-1">三、RTL 实现（1）：两级同步与消抖 <a class="header-anchor" href="#三、rtl-实现-1-两级同步与消抖" aria-label="Permalink to &quot;三、RTL 实现（1）：两级同步与消抖&quot;">​</a></h2><p> 机械按键的抖动通常持续几毫秒到十几毫秒。做法是先把引脚电平打两拍同步到 100 MHz 时钟域，再用 一个计数器观察“新电平与当前稳定电平不同”持续了多少拍：连续 10 ms（100 MHz 下 1,000,000 拍） 才承认翻转；中途只要回到原电平，计数器清零。当稳定电平从 0 变 1 时输出一拍 <code>press_pulse</code>，让计数逻辑只在真正按下时加一，而不是按下与释放各加一次。计数器用 21 位，可覆盖默认 1,000,000 拍；仿真时把参数改成 8 加快验证，综合默认仍用 1,000,000。 </p><pre><code>// rtl/debounce.sv
\`timescale 1ns/1ps
module debounce #(
  parameter integer DB_CYCLES = 1_000_000   // 100 MHz 下 10 ms
)(
  input  wire clk,
  input  wire rst_n,
  input  wire btn_in,        // 1 = 按下；低有效板卡在顶层反相
  output reg  btn_level,     // 消抖后的稳定电平
  output reg  press_pulse    // 稳定按下时输出 1 拍
);
  reg btn_ff1, btn_ff2;
  reg [20:0] db_cnt;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      btn_ff1 &lt;= 1&#39;b0; btn_ff2 &lt;= 1&#39;b0;
      btn_level &lt;= 1&#39;b0; press_pulse &lt;= 1&#39;b0;
      db_cnt &lt;= 21&#39;d0;
    end else begin
      btn_ff1 &lt;= btn_in;
      btn_ff2 &lt;= btn_ff1;
      press_pulse &lt;= 1&#39;b0;
      if (btn_ff2 == btn_level) begin
        db_cnt &lt;= 21&#39;d0;                       // 回到原电平，重新计时
      end else if (db_cnt == DB_CYCLES - 1) begin
        db_cnt &lt;= 21&#39;d0;
        btn_level &lt;= btn_ff2;                  // 连续稳定足够久，承认翻转
        if (btn_ff2 == 1&#39;b1) press_pulse &lt;= 1&#39;b1;
      end else begin
        db_cnt &lt;= db_cnt + 21&#39;d1;
      end
    end
  end
endmodule</code></pre><p> 这段代码有三个边界值得在评审时说清。第一，按下 10 ms 与释放 10 ms 都要消抖，所以快速连按之间 要留出释放稳定时间；若产品要求“按下立即响应”，可只对按下消抖、释放用更长计数，但要重新验证 抖动场景。第二，<code>press_pulse</code> 与 <code>btn_level</code> 同拍更新，下游计数在同一拍 看到的是旧的 <code>press_pulse</code>，真正加一发生在下一拍；这不影响结果，但写断言或参考模型 时要把这一拍延迟算进去。第三，<code>DB_CYCLES</code> 是参数而不是常数，仿真与综合若用了不同值， 必须显式确认；把仿真用的 8 带进综合，等于把消抖变成 80 ns，机械抖动会被当成多次按键——这是 本项目最值得记住的反例之一。 </p><h2 id="四、rtl-实现-2-axi-lite-寄存器文件" tabindex="-1">四、RTL 实现（2）：AXI-Lite 寄存器文件 <a class="header-anchor" href="#四、rtl-实现-2-axi-lite-寄存器文件" aria-label="Permalink to &quot;四、RTL 实现（2）：AXI-Lite 寄存器文件&quot;">​</a></h2><p> 寄存器文件把表 1 的行为与第二节的握手合在一个模块里。写侧只在 <code>wr_fire</code> 时执行； CTRL 的字节 0 决定 <code>cnt_en</code> 与自清零 <code>clr</code>；COUNT 的递增、清零在同一个 时序块里，清零优先于按键；SCRATCH 按字节选通更新；ID/STATUS/COUNT 的写被忽略。读侧在 AR 握手 时用地址译码给出 RDATA 并置 RVALID，支持背靠背读（RREADY 拉高后下一拍可接新 AR）。 </p><pre><code>// rtl/axi_lite_regs.sv
\`timescale 1ns/1ps
module axi_lite_regs (
  input  wire        aclk, aresetn,
  // AXI4-Lite slave
  input  wire [7:0]  s_awaddr,  input wire s_awvalid, output wire s_awready,
  input  wire [31:0] s_wdata,   input wire [3:0] s_wstrb, input wire s_wvalid,
  output wire        s_wready,
  output reg  [1:0]  s_bresp,   output reg s_bvalid, input wire s_bready,
  input  wire [7:0]  s_araddr,  input wire s_arvalid, output wire s_arready,
  output reg  [31:0] s_rdata,   output reg [1:0] s_rresp,
  output reg         s_rvalid,  input wire s_rready,
  // application side
  input  wire        btn_pressed, press_pulse,
  output wire        cnt_en,
  output reg  [31:0] press_count
);
  localparam [31:0] ID_VALUE = 32&#39;h4650_4741;   // &quot;FPGA&quot;
  localparam [1:0]  RESP_OKAY = 2&#39;b00;

  reg        aw_hold, w_hold;
  reg [7:0]  awaddr_q;
  reg [31:0] wdata_q, scratch;
  reg [3:0]  wstrb_q;
  reg        cnt_en_q;

  wire wr_fire = aw_hold &amp;&amp; w_hold &amp;&amp; !s_bvalid;
  assign s_awready = !aw_hold &amp;&amp; !s_bvalid;
  assign s_wready  = !w_hold  &amp;&amp; !s_bvalid;
  assign s_arready = !s_rvalid;
  assign cnt_en    = cnt_en_q;

  // AW/W 独立锁存；wr_fire 拍清 hold
  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) begin
      aw_hold &lt;= 1&#39;b0; awaddr_q &lt;= 8&#39;d0;
      w_hold  &lt;= 1&#39;b0; wdata_q &lt;= 32&#39;d0; wstrb_q &lt;= 4&#39;d0;
    end else begin
      if (s_awvalid &amp;&amp; s_awready) begin aw_hold &lt;= 1&#39;b1; awaddr_q &lt;= s_awaddr; end
      if (s_wvalid  &amp;&amp; s_wready)  begin w_hold  &lt;= 1&#39;b1; wdata_q  &lt;= s_wdata; wstrb_q &lt;= s_wstrb; end
      if (wr_fire) begin aw_hold &lt;= 1&#39;b0; w_hold &lt;= 1&#39;b0; end
    end
  end

  // 写响应：单拍 BVALID，等 BREADY 清掉
  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) begin s_bvalid &lt;= 1&#39;b0; s_bresp &lt;= RESP_OKAY; end
    else if (wr_fire) begin s_bvalid &lt;= 1&#39;b1; s_bresp &lt;= RESP_OKAY; end
    else if (s_bvalid &amp;&amp; s_bready) s_bvalid &lt;= 1&#39;b0;
  end

  wire ctrl_wr  = wr_fire &amp;&amp; (awaddr_q[7:2] == 6&#39;h01) &amp;&amp; wstrb_q[0];
  wire clr_now  = ctrl_wr &amp;&amp; wdata_q[1];
  wire scr_wr   = wr_fire &amp;&amp; (awaddr_q[7:2] == 6&#39;h04);

  // CTRL 与计数
  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) begin cnt_en_q &lt;= 1&#39;b0; press_count &lt;= 32&#39;d0; end
    else begin
      if (ctrl_wr) cnt_en_q &lt;= wdata_q[0];
      if (clr_now) press_count &lt;= 32&#39;d0;
      else if (press_pulse &amp;&amp; cnt_en_q &amp;&amp; (press_count != 32&#39;hFFFF_FFFF))
        press_count &lt;= press_count + 32&#39;d1;
    end
  end

  // SCRATCH：按 wstrb 字节写
  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) scratch &lt;= 32&#39;d0;
    else if (scr_wr) begin
      if (wstrb_q[0]) scratch[7:0]   &lt;= wdata_q[7:0];
      if (wstrb_q[1]) scratch[15:8]  &lt;= wdata_q[15:8];
      if (wstrb_q[2]) scratch[23:16] &lt;= wdata_q[23:16];
      if (wstrb_q[3]) scratch[31:24] &lt;= wdata_q[31:24];
    end
  end

  // 读通道：AR 握手时给出数据，RREADY 清 RVALID
  always @(posedge aclk or negedge aresetn) begin
    if (!aresetn) begin s_rvalid &lt;= 1&#39;b0; s_rdata &lt;= 32&#39;d0; s_rresp &lt;= RESP_OKAY; end
    else if (s_arvalid &amp;&amp; s_arready) begin
      s_rvalid &lt;= 1&#39;b1; s_rresp &lt;= RESP_OKAY;
      case (s_araddr[7:2])
        6&#39;h00: s_rdata &lt;= ID_VALUE;
        6&#39;h01: s_rdata &lt;= {31&#39;d0, cnt_en_q};
        6&#39;h02: s_rdata &lt;= {30&#39;d0, btn_pressed, cnt_en_q};
        6&#39;h03: s_rdata &lt;= press_count;
        6&#39;h04: s_rdata &lt;= scratch;
        default: s_rdata &lt;= 32&#39;d0;
      endcase
    end else if (s_rvalid &amp;&amp; s_rready) s_rvalid &lt;= 1&#39;b0;
  end
endmodule</code></pre><p> 两处实现选择要说明。其一是地址译码用 <code>s_araddr[7:2]</code> 字对齐，低两位忽略；真实系统 若要区分非对齐地址或返回 DECERR，可改为全 8 位比较并扩展响应。其二是“写响应单拍且与写生效同拍 置位”，工具与互连都接受；若主设备持续把 BREADY 拉高，单拍 BVALID 也足以完成握手。计数用 <code>!= 32&#39;hFFFF_FFFF</code> 饱和而不是回绕，避免长按测试时溢出回 0。 </p><h2 id="五、rtl-实现-3-顶层、自检主设备与约束" tabindex="-1">五、RTL 实现（3）：顶层、自检主设备与约束 <a class="header-anchor" href="#五、rtl-实现-3-顶层、自检主设备与约束" aria-label="Permalink to &quot;五、RTL 实现（3）：顶层、自检主设备与约束&quot;">​</a></h2><p> 顶层把消抖、AXI-Lite 从设备、上电自检主设备与心跳计数器接在一起。自检主设备 <code>lab_master</code> 是一个只为演示服务的小状态机：复位释放后等 16 拍，读 ID 并比对，再写 SCRATCH 为 <code>0xA5A55A5A</code> 并读回，最后写 CTRL=1 使能计数；任一步读回不符或响应非 OKAY，就把 <code>selftest_err</code> 拉高并点亮 LED3。它覆盖了 AW/W 同拍写、读响应、B 响应与地址译码， 但不覆盖 AW 先到/W 先到——那是 testbench 的职责。心跳计数器 26 位：100 MHz 下每 50,000,000 拍 翻转一次，LED0 约 1 Hz 闪烁。 </p><pre><code>// rtl/lab_master.sv（完整状态机：读 ID -&gt; 写/读 SCRATCH -&gt; 写 CTRL 使能）
\`timescale 1ns/1ps
module lab_master (
  input  wire        clk, rst_n,
  output reg  [7:0]  m_awaddr,  output reg m_awvalid,  input wire m_awready,
  output reg  [31:0] m_wdata,   output reg [3:0] m_wstrb, output reg m_wvalid,
  input  wire        m_wready,  input wire [1:0] m_bresp, input wire m_bvalid,
  output reg         m_bready,
  output reg  [7:0]  m_araddr,  output reg m_arvalid,  input wire m_arready,
  input  wire [31:0] m_rdata,   input wire [1:0] m_rresp, input wire m_rvalid,
  output reg         m_rready,
  output reg         selftest_done, selftest_err
);
  localparam [31:0] ID_VALUE = 32&#39;h4650_4741;
  localparam [3:0] S_WAIT=0, S_RDID_REQ=1, S_RDID_RESP=2, S_WR_REQ=3, S_WR_RESP=4,
                   S_RD_SCR_REQ=5, S_RD_SCR_RESP=6, S_WR_CTRL_REQ=7, S_WR_CTRL_RESP=8, S_DONE=9;
  reg [3:0] state; reg [4:0] delay; reg aw_done, w_done;

  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      state &lt;= S_WAIT; delay &lt;= 5&#39;d0; aw_done &lt;= 1&#39;b0; w_done &lt;= 1&#39;b0;
      m_awaddr &lt;= 8&#39;d0; m_awvalid &lt;= 1&#39;b0; m_wdata &lt;= 32&#39;d0; m_wstrb &lt;= 4&#39;d0; m_wvalid &lt;= 1&#39;b0;
      m_bready &lt;= 1&#39;b0; m_araddr &lt;= 8&#39;d0; m_arvalid &lt;= 1&#39;b0; m_rready &lt;= 1&#39;b0;
      selftest_done &lt;= 1&#39;b0; selftest_err &lt;= 1&#39;b0;
    end else case (state)
      S_WAIT: if (delay == 5&#39;d15) begin m_araddr &lt;= 8&#39;h00; m_arvalid &lt;= 1&#39;b1; state &lt;= S_RDID_REQ; end
              else delay &lt;= delay + 5&#39;d1;
      S_RDID_REQ: if (m_arready) begin m_arvalid &lt;= 1&#39;b0; m_rready &lt;= 1&#39;b1; state &lt;= S_RDID_RESP; end
      S_RDID_RESP: if (m_rvalid) begin
        m_rready &lt;= 1&#39;b0;
        if (m_rresp != 2&#39;b00 || m_rdata != ID_VALUE) selftest_err &lt;= 1&#39;b1;
        m_awaddr &lt;= 8&#39;h10; m_wdata &lt;= 32&#39;hA5A5_5A5A; m_wstrb &lt;= 4&#39;hF;
        m_awvalid &lt;= 1&#39;b1; m_wvalid &lt;= 1&#39;b1; aw_done &lt;= 1&#39;b0; w_done &lt;= 1&#39;b0; state &lt;= S_WR_REQ;
      end
      S_WR_REQ: begin
        if (m_awready) begin m_awvalid &lt;= 1&#39;b0; aw_done &lt;= 1&#39;b1; end
        if (m_wready)  begin m_wvalid  &lt;= 1&#39;b0; w_done  &lt;= 1&#39;b1; end
        if ((aw_done || m_awready) &amp;&amp; (w_done || m_wready)) begin m_bready &lt;= 1&#39;b1; state &lt;= S_WR_RESP; end
      end
      S_WR_RESP: if (m_bvalid) begin
        m_bready &lt;= 1&#39;b0;
        if (m_bresp != 2&#39;b00) selftest_err &lt;= 1&#39;b1;
        m_araddr &lt;= 8&#39;h10; m_arvalid &lt;= 1&#39;b1; state &lt;= S_RD_SCR_REQ;
      end
      S_RD_SCR_REQ: if (m_arready) begin m_arvalid &lt;= 1&#39;b0; m_rready &lt;= 1&#39;b1; state &lt;= S_RD_SCR_RESP; end
      S_RD_SCR_RESP: if (m_rvalid) begin
        m_rready &lt;= 1&#39;b0;
        if (m_rresp != 2&#39;b00 || m_rdata != 32&#39;hA5A5_5A5A) selftest_err &lt;= 1&#39;b1;
        m_awaddr &lt;= 8&#39;h04; m_wdata &lt;= 32&#39;h0000_0001; m_wstrb &lt;= 4&#39;h1;
        m_awvalid &lt;= 1&#39;b1; m_wvalid &lt;= 1&#39;b1; aw_done &lt;= 1&#39;b0; w_done &lt;= 1&#39;b0; state &lt;= S_WR_CTRL_REQ;
      end
      S_WR_CTRL_REQ: begin
        if (m_awready) begin m_awvalid &lt;= 1&#39;b0; aw_done &lt;= 1&#39;b1; end
        if (m_wready)  begin m_wvalid  &lt;= 1&#39;b0; w_done  &lt;= 1&#39;b1; end
        if ((aw_done || m_awready) &amp;&amp; (w_done || m_wready)) begin m_bready &lt;= 1&#39;b1; state &lt;= S_WR_CTRL_RESP; end
      end
      S_WR_CTRL_RESP: if (m_bvalid) begin
        m_bready &lt;= 1&#39;b0;
        if (m_bresp != 2&#39;b00) selftest_err &lt;= 1&#39;b1;
        selftest_done &lt;= 1&#39;b1; state &lt;= S_DONE;
      end
      default: ; // S_DONE：保持自检结果，等待复位
    endcase
  end
endmodule

// rtl/top.sv（含 mark_debug 探针）
\`timescale 1ns/1ps
module top #(
  parameter integer DB_CYCLES = 1_000_000,
  parameter integer HB_CYCLES = 50_000_000
)(
  input  wire       clk_100m,
  input  wire       rst_n,
  input  wire       btn,          // 1 = 按下
  output wire [3:0] led
);
  wire clk = clk_100m;
  wire btn_pressed, press_pulse, cnt_en;
  wire [31:0] press_count;
  wire [7:0] awaddr, araddr;
  wire [31:0] wdata, rdata;
  wire [3:0] wstrb;
  wire [1:0] bresp, rresp;
  wire awvalid, awready, wvalid, wready, bvalid, bready;
  wire arvalid, arready, rvalid, rready;
  wire selftest_done, selftest_err;

  debounce #(.DB_CYCLES(DB_CYCLES)) u_debounce (
    .clk(clk), .rst_n(rst_n), .btn_in(btn),
    .btn_level(btn_pressed), .press_pulse(press_pulse));

  lab_master u_master (
    .clk(clk), .rst_n(rst_n),
    .m_awaddr(awaddr), .m_awvalid(awvalid), .m_awready(awready),
    .m_wdata(wdata), .m_wstrb(wstrb), .m_wvalid(wvalid), .m_wready(wready),
    .m_bresp(bresp), .m_bvalid(bvalid), .m_bready(bready),
    .m_araddr(araddr), .m_arvalid(arvalid), .m_arready(arready),
    .m_rdata(rdata), .m_rresp(rresp), .m_rvalid(rvalid), .m_rready(rready),
    .selftest_done(selftest_done), .selftest_err(selftest_err));

  axi_lite_regs u_regs (
    .aclk(clk), .aresetn(rst_n),
    .s_awaddr(awaddr), .s_awvalid(awvalid), .s_awready(awready),
    .s_wdata(wdata), .s_wstrb(wstrb), .s_wvalid(wvalid), .s_wready(wready),
    .s_bresp(bresp), .s_bvalid(bvalid), .s_bready(bready),
    .s_araddr(araddr), .s_arvalid(arvalid), .s_arready(arready),
    .s_rdata(rdata), .s_rresp(rresp), .s_rvalid(rvalid), .s_rready(rready),
    .btn_pressed(btn_pressed), .press_pulse(press_pulse),
    .cnt_en(cnt_en), .press_count(press_count));

  reg [25:0] hb_cnt;
  reg hb_led;
  always @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin hb_cnt &lt;= 26&#39;d0; hb_led &lt;= 1&#39;b0; end
    else if (hb_cnt == HB_CYCLES - 1) begin hb_cnt &lt;= 26&#39;d0; hb_led &lt;= ~hb_led; end
    else hb_cnt &lt;= hb_cnt + 26&#39;d1;
  end

  (* mark_debug = &quot;true&quot; *) wire dbg_press = press_pulse;
  (* mark_debug = &quot;true&quot; *) wire dbg_aw_hs = awvalid &amp;&amp; awready;
  (* mark_debug = &quot;true&quot; *) wire dbg_ar_hs = arvalid &amp;&amp; arready;
  (* mark_debug = &quot;true&quot; *) wire [31:0] dbg_count = press_count;

  assign led = {selftest_err, btn_pressed, cnt_en, hb_led};
endmodule

// xdc/top.xdc（仅列设计相关约束；PIN_* 是占位符，必须替换为板卡母 XDC 中的真实引脚）
create_clock -period 10.000 -name clk_100m [get_ports clk_100m]
set_false_path -from [get_ports {btn rst_n}]   // 异步按键/复位，已各自同步或异步断言
set_property -dict {PACKAGE_PIN PIN_CLK IOSTANDARD LVCMOS33} [get_ports clk_100m]
set_property -dict {PACKAGE_PIN PIN_BTN IOSTANDARD LVCMOS33} [get_ports btn]
set_property -dict {PACKAGE_PIN PIN_LED0 IOSTANDARD LVCMOS33} [get_ports {led[0]}]
# led[1]、led[2]、led[3] 同样各写一行 PACKAGE_PIN；具体引脚名以母 XDC 为准</code></pre><p> 约束里只有两条真正与设计逻辑相关：100 MHz 主时钟，以及把异步按键/复位声明为伪路径（它们进入 同步器第一级或异步复位端，不应按同步数据检查；同步器第二级之后的路径仍由工具正常检查）。 <code>mark_debug</code> 让综合保留这些信号并可在实现后由“Set Up Debug”向导自动接入 ILA； 真实工程也可改用显式的 ILA IP 例化。LED 与按键极性按板卡原理图调整：低有效按键在 <code>btn</code> 端口后加一级反相，低有效 LED 在输出处取反；极性处理应在顶层一处完成，不要 散落在 debounce 或寄存器文件里。 </p><h2 id="六、可运行-demo-自检-testbench-与可复现的验收输出" tabindex="-1">六、可运行 Demo：自检 testbench 与可复现的验收输出 <a class="header-anchor" href="#六、可运行-demo-自检-testbench-与可复现的验收输出" aria-label="Permalink to &quot;六、可运行 Demo：自检 testbench 与可复现的验收输出&quot;">​</a></h2><p> testbench 只测 <code>debounce</code> 与 <code>axi_lite_regs</code> 两个核心模块，不依赖 <code>lab_master</code> 状态机；这样即使板级自检主设备有问题，寄存器文件本身的正确性也能独立 确认。为了在合理时间内仿真，testbench 用 <code>DB_CYCLES=8</code> 覆盖消抖参数；时钟周期 10 ns，与板上 100 MHz 一致。任务 <code>do_write</code> 的 <code>mode</code> 参数分别驱动同拍、 AW 先到（隔 3 拍）、W 先到（隔 3 拍）；<code>do_read</code> 与响应等待都允许若干拍延迟。 </p><pre><code>// tb/tb_axi_lite_regs.sv（核心任务与检查序列；完整文件约 150 行）
\`timescale 1ns/1ps
module tb_axi_lite_regs;
  reg clk = 0; always #5 clk = ~clk;
  reg rst_n, btn;
  reg [7:0] awaddr, araddr;
  reg [31:0] wdata; reg [3:0] wstrb;
  reg awvalid, wvalid, bready, arvalid, rready;
  wire awready, wready, bvalid, arready, rvalid;
  wire [1:0] bresp, rresp; wire [31:0] rdata, press_count;
  wire btn_pressed, press_pulse, cnt_en;
  integer checks = 0, errors = 0, i;
  reg [31:0] rd;

  debounce #(.DB_CYCLES(8)) u_db (
    .clk(clk), .rst_n(rst_n), .btn_in(btn),
    .btn_level(btn_pressed), .press_pulse(press_pulse));
  axi_lite_regs u_regs (
    .aclk(clk), .aresetn(rst_n),
    .s_awaddr(awaddr), .s_awvalid(awvalid), .s_awready(awready),
    .s_wdata(wdata), .s_wstrb(wstrb), .s_wvalid(wvalid), .s_wready(wready),
    .s_bresp(bresp), .s_bvalid(bvalid), .s_bready(bready),
    .s_araddr(araddr), .s_arvalid(arvalid), .s_arready(arready),
    .s_rdata(rdata), .s_rresp(rresp), .s_rvalid(rvalid), .s_rready(rready),
    .btn_pressed(btn_pressed), .press_pulse(press_pulse),
    .cnt_en(cnt_en), .press_count(press_count));

  task chk(input [31:0] got, input [31:0] exp, input [8*24-1:0] name);
    begin
      checks = checks + 1;
      if (got === exp) $display(&quot;CHECK %02d %0s got=0x%08X exp=0x%08X PASS&quot;, checks, name, got, exp);
      else begin
        $display(&quot;CHECK %02d %0s got=0x%08X exp=0x%08X FAIL&quot;, checks, name, got, exp);
        errors = errors + 1;
      end
    end
  endtask

  task send_aw(input [7:0] a); begin
    @(negedge clk); awaddr = a; awvalid = 1&#39;b1;
    @(posedge clk); while (!awready) @(posedge clk);
    @(negedge clk); awvalid = 1&#39;b0;
  end endtask

  task send_w(input [31:0] d, input [3:0] s); begin
    @(negedge clk); wdata = d; wstrb = s; wvalid = 1&#39;b1;
    @(posedge clk); while (!wready) @(posedge clk);
    @(negedge clk); wvalid = 1&#39;b0;
  end endtask

  task wait_b; begin
    @(negedge clk); while (!bvalid) @(negedge clk);
    if (bresp !== 2&#39;b00) errors = errors + 1;
    bready = 1&#39;b1; @(negedge clk); bready = 1&#39;b0;
  end endtask

  task do_write(input [7:0] a, input [31:0] d, input [3:0] s, input integer mode); begin
    if (mode == 1) begin send_aw(a); repeat (3) @(posedge clk); send_w(d, s); end
    else if (mode == 2) begin send_w(d, s); repeat (3) @(posedge clk); send_aw(a); end
    else begin fork send_aw(a); send_w(d, s); join end
    wait_b; repeat (2) @(posedge clk);
  end endtask

  task do_read(input [7:0] a, output [31:0] d); begin
    @(negedge clk); araddr = a; arvalid = 1&#39;b1;
    @(posedge clk); while (!arready) @(posedge clk);
    @(negedge clk); arvalid = 1&#39;b0;
    @(negedge clk); while (!rvalid) @(negedge clk);
    d = rdata;
    if (rresp !== 2&#39;b00) errors = errors + 1;
    rready = 1&#39;b1; @(negedge clk); rready = 1&#39;b0;
  end endtask

  initial begin
    rst_n = 0; btn = 0; awvalid = 0; wvalid = 0; bready = 0; arvalid = 0; rready = 0;
    repeat (10) @(posedge clk); @(negedge clk); rst_n = 1; repeat (4) @(posedge clk);
    do_read(8&#39;h00, rd); chk(rd, 32&#39;h46504741, &quot;id_reset&quot;);
    do_write(8&#39;h10, 32&#39;hA5A55A5A, 4&#39;hF, 0); do_read(8&#39;h10, rd); chk(rd, 32&#39;hA5A55A5A, &quot;scratch_same&quot;);
    do_write(8&#39;h10, 32&#39;h12345678, 4&#39;hF, 1); do_read(8&#39;h10, rd); chk(rd, 32&#39;h12345678, &quot;aw_before_w&quot;);
    do_write(8&#39;h10, 32&#39;hDEADBEEF, 4&#39;hF, 2); do_read(8&#39;h10, rd); chk(rd, 32&#39;hDEADBEEF, &quot;w_before_aw&quot;);
    do_write(8&#39;h10, 32&#39;h11223344, 4&#39;h3, 0); do_read(8&#39;h10, rd); chk(rd, 32&#39;hDEAD3344, &quot;wstrb_low2&quot;);
    do_write(8&#39;h04, 32&#39;h1, 4&#39;hF, 0); do_read(8&#39;h04, rd); chk(rd, 32&#39;h1, &quot;ctrl_enable&quot;);
    do_read(8&#39;h08, rd); chk(rd, 32&#39;h1, &quot;status_idle&quot;);
    // 一次干净按下：按 15 拍以上，读 STATUS 再释放
    @(negedge clk); btn = 1; repeat (15) @(posedge clk);
    do_read(8&#39;h08, rd); chk(rd, 32&#39;h3, &quot;status_pressed&quot;);
    @(negedge clk); btn = 0; repeat (20) @(posedge clk);
    do_read(8&#39;h0C, rd); chk(rd, 32&#39;h1, &quot;count_one&quot;);
    // 抖动：每 2 拍翻转一次，连续 4 次，不构成 8 拍稳定
    for (i = 0; i &lt; 4; i = i + 1) begin
      @(negedge clk); btn = 1; repeat (2) @(posedge clk);
      @(negedge clk); btn = 0; repeat (2) @(posedge clk);
    end
    @(negedge clk); btn = 0; repeat (20) @(posedge clk);
    do_read(8&#39;h0C, rd); chk(rd, 32&#39;h1, &quot;bounce_reject&quot;);
    do_write(8&#39;h04, 32&#39;h3, 4&#39;hF, 0); do_read(8&#39;h0C, rd); chk(rd, 32&#39;h0, &quot;clr_count&quot;);
    do_read(8&#39;h04, rd); chk(rd, 32&#39;h1, &quot;ctrl_selfclr&quot;);
    do_write(8&#39;h00, 32&#39;hFFFFFFFF, 4&#39;hF, 0); do_read(8&#39;h00, rd); chk(rd, 32&#39;h46504741, &quot;id_readonly&quot;);
    do_write(8&#39;h0C, 32&#39;hFFFFFFFF, 4&#39;hF, 0); do_read(8&#39;h0C, rd); chk(rd, 32&#39;h0, &quot;count_readonly&quot;);
    do_write(8&#39;h04, 32&#39;h0, 4&#39;hF, 0); btn = 1; repeat (20) @(posedge clk);
    @(negedge clk); btn = 0; repeat (20) @(posedge clk);
    do_read(8&#39;h0C, rd); chk(rd, 32&#39;h0, &quot;disabled_ignore&quot;);
    $display(&quot;RESULT: %0d/%0d %s&quot;, checks - errors, checks, (errors == 0) ? &quot;PASS&quot; : &quot;FAIL&quot;);
    if (errors != 0) $fatal(1, &quot;TEST FAILED&quot;);
    $finish;
  end
endmodule</code></pre><p> 由于本机没有安装 Vivado 或 Icarus Verilog，上面 RTL/TB 未在本机编译运行，属于“仿真/示意”代码； 但验收期望值由等价行为的黄金参考模型实际跑出（Python 3.12，纯标准库）。参考模型与 RTL 共用 同一组规则：2 级同步、连续 8 拍稳定才翻转、按下出单拍；寄存器按表 1 实现，COUNT 饱和、CTRL[1] 自清零、SCRATCH 按字节写。完整脚本如下（纯标准库，无第三方依赖）： </p><pre><code># golden/lab_golden.py — 与 testbench 同序列的黄金参考模型（Python 3 标准库，保存后 python lab_golden.py 可复现）
# -*- coding: utf-8 -*-
&quot;&quot;&quot;FPGA 小项目黄金参考模型：与 testbench 相同的检查序列，生成验收期望输出。&quot;&quot;&quot;


class Debounce:
    &quot;&quot;&quot;与 debounce.sv 同语义：2 级同步 + 连续 DB 拍稳定才翻转，按下时出 1 拍 press。&quot;&quot;&quot;
    def __init__(self, db=8):
        self.db = db
        self.s1 = self.s2 = self.level = self.cnt = 0
        self.press = 0

    def step(self, btn):
        self.press = 0
        if self.s2 == self.level:
            self.cnt = 0
        elif self.cnt == self.db - 1:
            self.level = self.s2
            self.cnt = 0
            if self.s2 == 1:
                self.press = 1
        else:
            self.cnt += 1
        self.s2, self.s1 = self.s1, btn
        return self.level, self.press


ID = 0x46504741


class Regs:
    def __init__(self):
        self.ctrl = 0
        self.count = 0
        self.scratch = 0
        self.btn = 0

    def write(self, addr, data, strb=0xF):
        data &amp;= 0xFFFFFFFF
        if addr == 0x10:
            for b in range(4):
                if (strb &gt;&gt; b) &amp; 1:
                    self.scratch = (self.scratch &amp; ~(0xFF &lt;&lt; (8 * b))) | (data &amp; (0xFF &lt;&lt; (8 * b)))
            self.scratch &amp;= 0xFFFFFFFF
        elif addr == 0x04 and (strb &amp; 1):
            if data &amp; 0x2:
                self.count = 0
            self.ctrl = data &amp; 0x1
        # 0x00 ID、0x08 STATUS、0x0C COUNT 写入被忽略

    def read(self, addr):
        return {0x00: ID, 0x04: self.ctrl, 0x08: (self.ctrl &amp; 1) | (self.btn &lt;&lt; 1),
                0x0C: self.count, 0x10: self.scratch}.get(addr, 0)


def ticks(regs, db, seq):
    for b in seq:
        lvl, press = db.step(b)
        regs.btn = lvl
        if press and regs.ctrl &amp; 1 and regs.count &lt; 0xFFFFFFFF:
            regs.count += 1
    return regs.btn


def main():
    regs, db = Regs(), Debounce(8)
    out, n = [], 0

    def chk(name, got, exp):
        nonlocal n
        n += 1
        ok = got == exp
        out.append(&quot;CHECK %02d %-16s got=0x%08X exp=0x%08X %s&quot; % (n, name, got, exp, &quot;PASS&quot; if ok else &quot;FAIL&quot;))
        return ok

    allok = True
    allok &amp;= chk(&quot;id_reset&quot;, regs.read(0x00), ID)
    regs.write(0x10, 0xA5A55A5A); allok &amp;= chk(&quot;scratch_same&quot;, regs.read(0x10), 0xA5A55A5A)
    regs.write(0x10, 0x12345678); allok &amp;= chk(&quot;aw_before_w&quot;, regs.read(0x10), 0x12345678)
    regs.write(0x10, 0xDEADBEEF); allok &amp;= chk(&quot;w_before_aw&quot;, regs.read(0x10), 0xDEADBEEF)
    regs.write(0x10, 0x11223344, 0x3); allok &amp;= chk(&quot;wstrb_low2&quot;, regs.read(0x10), 0xDEAD3344)
    regs.write(0x04, 0x1); allok &amp;= chk(&quot;ctrl_enable&quot;, regs.read(0x04), 0x1)
    allok &amp;= chk(&quot;status_idle&quot;, regs.read(0x08), 0x1)
    ticks(regs, db, [1] * 20)
    allok &amp;= chk(&quot;status_pressed&quot;, regs.read(0x08), 0x3)
    ticks(regs, db, [0] * 20)
    allok &amp;= chk(&quot;count_one&quot;, regs.read(0x0C), 1)
    ticks(regs, db, [1, 0, 1, 0, 1, 0, 1, 0] + [0] * 16)
    allok &amp;= chk(&quot;bounce_reject&quot;, regs.read(0x0C), 1)
    regs.write(0x04, 0x3)
    allok &amp;= chk(&quot;clr_count&quot;, regs.read(0x0C), 0)
    allok &amp;= chk(&quot;ctrl_selfclr&quot;, regs.read(0x04), 0x1)
    regs.write(0x00, 0xFFFFFFFF); allok &amp;= chk(&quot;id_readonly&quot;, regs.read(0x00), ID)
    regs.write(0x0C, 0xFFFFFFFF); allok &amp;= chk(&quot;count_readonly&quot;, regs.read(0x0C), 0)
    regs.write(0x04, 0x0)
    ticks(regs, db, [1] * 20 + [0] * 20)
    allok &amp;= chk(&quot;disabled_ignore&quot;, regs.read(0x0C), 0)
    print(&quot;\\n&quot;.join(out))
    print(&quot;RESULT: %d/%d %s&quot; % (sum(1 for l in out if l.endswith(&quot;PASS&quot;)), n, &quot;PASS&quot; if allok else &quot;FAIL&quot;))


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 实际运行（把脚本保存后执行 <code>python lab_golden.py</code>，输出为原样结果）： </p><pre><code>$ python lab_golden.py
CHECK 01 id_reset         got=0x46504741 exp=0x46504741 PASS
CHECK 02 scratch_same     got=0xA5A55A5A exp=0xA5A55A5A PASS
CHECK 03 aw_before_w      got=0x12345678 exp=0x12345678 PASS
CHECK 04 w_before_aw      got=0xDEADBEEF exp=0xDEADBEEF PASS
CHECK 05 wstrb_low2       got=0xDEAD3344 exp=0xDEAD3344 PASS
CHECK 06 ctrl_enable      got=0x00000001 exp=0x00000001 PASS
CHECK 07 status_idle      got=0x00000001 exp=0x00000001 PASS
CHECK 08 status_pressed   got=0x00000003 exp=0x00000003 PASS
CHECK 09 count_one        got=0x00000001 exp=0x00000001 PASS
CHECK 10 bounce_reject    got=0x00000001 exp=0x00000001 PASS
CHECK 11 clr_count        got=0x00000000 exp=0x00000000 PASS
CHECK 12 ctrl_selfclr     got=0x00000001 exp=0x00000001 PASS
CHECK 13 id_readonly      got=0x46504741 exp=0x46504741 PASS
CHECK 14 count_readonly   got=0x00000000 exp=0x00000000 PASS
CHECK 15 disabled_ignore  got=0x00000000 exp=0x00000000 PASS
RESULT: 15/15 PASS</code></pre><p> 在装有 Vivado 的机器上，可用下面任一方式运行同一 testbench。xsim 方式：把 RTL/TB 放进工程， 或直接在命令行先 <code>xvlog --sv rtl/debounce.sv rtl/axi_lite_regs.sv tb/tb_axi_lite_regs.sv</code>、 再 <code>xelab --debug typical tb_axi_lite_regs -s tb_snap</code>、最后 <code>xsim tb_snap -R</code>。Icarus Verilog 方式（若版本支持 <code>-g2012</code>）： <code>iverilog -g2012 -o tb.vvp rtl/debounce.sv rtl/axi_lite_regs.sv tb/tb_axi_lite_regs.sv</code> 后执行 <code>vvp tb.vvp</code>。仿真输出的 CHECK 编号与期望值应与上表逐行一致，最后一行必须是 <code>RESULT: 15/15 PASS</code>；若某条 FAIL，按第 8 节定位，不要直接改期望值。 </p><h2 id="七、上板-综合、ila-与验收步骤" tabindex="-1">七、上板：综合、ILA 与验收步骤 <a class="header-anchor" href="#七、上板-综合、ila-与验收步骤" aria-label="Permalink to &quot;七、上板：综合、ILA 与验收步骤&quot;">​</a></h2><p> 上板流程按“约束从板卡来、自检先于人工、ILA 触发可解释”组织。先建工程并选器件（示例 <code>xc7a35tcpg236-1</code>），加入 4 个 RTL 文件、testbench（仅仿真）与板卡母 XDC，再追加 <code>create_clock</code> 与异步输入伪路径；综合后打开 Synthesized Design，确认 <code>mark_debug</code> 的探针仍在（<code>dbg_press</code>、<code>dbg_aw_hs</code>、 <code>dbg_ar_hs</code>、<code>dbg_count</code>），用 Set Up Debug 向导生成 ILA，采样时钟选 <code>clk_100m</code>，深度先取 2048。实现后检查时序 WNS/WHS 均为正，生成比特流并下载。 </p><p> 第一次上电先看 LED 而不是按按键：LED0 是否约 1 Hz 闪烁（心跳在跑、时钟与配置正常）；LED1 是否 常亮（自检主设备已写 CTRL=1、计数使能）；LED3 是否熄灭（ID 与 SCRATCH 自检通过）；若 LED3 亮， 先把 ILA 触发设为 <code>dbg_aw_hs</code> 上升沿并抓一次上电，看是 ID 读回还是 SCRATCH 回读错。 确认 LED 状态后，把 ILA 触发改为 <code>dbg_press</code> 上升沿，窗口设为触发前 256 拍、触发后 768 拍；按一次按键，应只看到一拍 <code>dbg_press</code>，且 <code>dbg_count</code> 在下一拍由 0 变 1；连续按三次，计数应为 1、2、3，不因抖动与释放多计。若 ILA 用 <code>dbg_aw_hs</code> 触发， 可看到自检阶段那笔 SCRATCH 写与 CTRL 写的握手时序。 </p><p> 验收矩阵可以做成一张表，逐项勾选后再交付。注意区分“仿真已覆盖”与“上板已验证”：仿真证明 握手/寄存器行为，板级证明时钟、复位、极性、LED/按键物理连接与 ILA 可用；两者缺一不可。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 分层验收矩阵（仿真项对应 testbench 的 15 项检查；板级项需在实物上逐项确认）</caption><thead><tr><th>验收项</th><th>仿真证据</th><th>板级证据</th><th>失败时优先查</th></tr></thead><tbody><tr><td>时钟/复位/配置</td><td>复位后读 ID 正常（CHECK 01）</td><td>LED0 约 1 Hz 闪烁；DONE 置位</td><td>时钟引脚、复位极性、配置模式</td></tr><tr><td>写通道与 AW/W 独立</td><td>CHECK 02–05（同拍、AW 先、W 先、WSTRB）</td><td>上电后 LED3 熄灭（自检写读成功）</td><td>aw_hold/w_hold 条件、wstrb 字节序、地址译码</td></tr><tr><td>读通道与只读保护</td><td>CHECK 06–07、13–14</td><td>ILA 中自检读 ID/SCRATCH 返回期望值</td><td>RREADY/BREADY 是否被拉低、READ 译码</td></tr><tr><td>按键消抖与计数</td><td>CHECK 08–10（按下状态、计数 1、抖动不增）</td><td>LED2 随按下亮；ILA 中 press 单拍、count 1/2/3</td><td>按键极性、DB_CYCLES 参数、同步器</td></tr><tr><td>清空与使能</td><td>CHECK 11–12、15</td><td>CTRL 写 0 后按按键不再计数（可由 ILA 观察）</td><td>CTRL[1] 自清零、计数优先级</td></tr><tr><td>ILA 可观测性</td><td>—（仿真不依赖 ILA）</td><td>触发命中、采样时钟自由运行、窗口覆盖事件</td><td>采样时钟、触发条件、mark_debug 是否保留</td></tr></tbody></table></div><h2 id="八、失效反例与排障-三种-看起来都对-的错误" tabindex="-1">八、失效反例与排障：三种“看起来都对”的错误 <a class="header-anchor" href="#八、失效反例与排障-三种-看起来都对-的错误" aria-label="Permalink to &quot;八、失效反例与排障：三种“看起来都对”的错误&quot;">​</a></h2><p><strong>反例一：只测同拍写，接上真实主设备就卡住。</strong> 现象：自己的 testbench 与自检主设备 都同拍发 AW/W，仿真与上板自检全过；换成 PS 经互连访问时，第一次写寄存器就挂住，BVALID 永不来。 根因：从设备把 <code>s_awready</code> 与 <code>s_wready</code> 绑在一起，或只在两 valid 同拍时 写 hold，导致 AW 先到/ W 先到永远等不到另一边。验证：在 testbench 里跑 CHECK 03/04，或在真实 互连上抓 AW 与 W 的 valid/ready 时序；修复：按第二节分别锁存两个通道，并给 B/R 响应加独立 BREADY/RREADY 反压测试。这个反例说明：验证“接口协议”必须覆盖主设备的合法行为空间，而不是 只覆盖你自己的主设备习惯。 </p><p><strong>反例二：把仿真参数带进综合，消抖变成 80 ns。</strong> 现象：板级按一次键，计数有时加 2 或 3；仿真却一切正常。根因：testbench 实例化 <code>debounce #(.DB_CYCLES(8))</code> 为了快， 而顶层综合时误把默认值也改成了 8；机械抖动持续数毫秒，80 ns 根本无法滤除，于是抖动被当成多次 稳定按下。验证：在 ILA 里看 <code>dbg_press</code> 在机械抖动期间是否出现多个脉冲；检查 综合后的参数值与 testbench 覆盖值是否记录在验收单里。对策：仿真参数只出现在 testbench 实例化； 顶层默认保持 <code>1_000_000</code>；若确实要改默认值，必须在板级验收里用示波器/ILA 重测 单次按下只出一个脉冲，并更新验收记录。 </p><p><strong>反例三：按键极性没处理，STATUS 一直“按下”。</strong> 现象：上电后 LED2 常亮、按按键 没反应、COUNT 停在 1 或 0。根因：板卡按键是低有效（按下为 0、松开为 1），代码把它当高有效， 上电后 <code>btn_in=1</code> 被消抖成“按下”，产生一次计数并一直保持 pressed 状态；真正按下 变成 0，反而被消抖成“松开”。验证：读 STATUS 的 bit1 是否上电即 1；用万用表或 ILA 看引脚 实际电平；对照原理图确认上下拉与有效极性。对策：在顶层 <code>btn_in = ~btn_pin</code>（低有效 板卡）并只在这一处处理极性；验收时补一条“上电未按键时 STATUS[1]=0”的检查。 </p><p> 除此之外，还有三类常见排障点：一是 <code>mark_debug</code> 探针被优化或名字改变，ILA 里找不到 信号——先查综合后网表是否保留，必要时改用显式 ILA IP 或加 <code>KEEP</code>；二是 ILA 采样时钟 选错或被门控，导致“抓不到”——本设计主时钟自由运行，采样时钟直接接 <code>clk_100m</code>，不要 接分频后的心跳 LED；三是读数据与写同时发生的边界没有测——testbench 可以先写后读、读后写， 但更完整的随机回归应加入读写并发与 BREADY/RREADY 长时间拉低，相关方法见 <a href="/fpga/06-verification/testbench-methodology.html">Testbench 与验证方法</a> 与 <a href="/fpga/06-verification/sva-assertions.html">SystemVerilog 断言（SVA）</a>。 </p><h2 id="九、扩展练习与检查清单" tabindex="-1">九、扩展练习与检查清单 <a class="header-anchor" href="#九、扩展练习与检查清单" aria-label="Permalink to &quot;九、扩展练习与检查清单&quot;">​</a></h2><p> 项目跑通后，按难度递进做三个扩展，能把“照抄 demo”变成“会做外设”。扩展 A：把单寄存器 SCRATCH 扩展成 4 个 32 位寄存器（0x10–0x1C），用地址译码与 <code>wstrb</code> 测试读写边界， 并在软件/自检主设备里做“写满再读回”。扩展 B：把 <code>lab_master</code> 改成“按一次键读一次 COUNT 并比较”，即主设备周期性发起读事务，观察 AXI 与按键两个域的交互；再加一路 LED 显示读回 值的最低位。扩展 C：为 AXI-Lite 加一个“连续读到空”或“写后读顺序”的 scoreboard，并给 <code>valid/ready</code> 通道加 SVA 断言，或把按键换成外部脉冲并测量从引脚到 COUNT 的端到端 延迟。每加一项，先补仿真检查，再上板验收，不要反过来。 </p><ol class="steps"><li><b>先核对寄存器和地址</b>：ID、CTRL/STATUS/COUNT/SCRATCH 的偏移、属性、复位值、字节选通与表 1 一致；只读地址写无效。</li><li><b>验证 AW/W 三种顺序</b>：同拍、AW 先、W 先各一条；BREADY/RREADY 允许反压；BVALID/RVALID 不被组合 valid 依赖。</li><li><b>仿真参数与综合参数分开</b>：testbench 用 DB_CYCLES=8 加速；顶层默认 1,000,000；把两者写进验收记录。</li><li><b>按键与 LED 极性</b>：低有效按键在顶层反相；上电未按时 STATUS[1]=0；LED 含义与极性逐一点名。</li><li><b>先跑黄金模型再跑 RTL</b>：<code>python lab_golden.py</code> 应得到 15/15；RTL 仿真输出逐项对照，FAIL 不改期望值。</li><li><b>上电自检可观测</b>：LED3 熄灭、LED1 常亮；ILA 触发 <code>dbg_aw_hs</code> 能看到自检主设备的读写握手。</li><li><b>ILA 抓按键事件</b>：采样时钟用自由运行的 100 MHz；触发 <code>dbg_press</code>；确认单次按下只出一拍，count 逐次加一。</li><li><b>不把 Demo 的简化带进产品</b>：未实现 DECERR、非对齐地址、互连并发与多主访问；真实系统要按 AXI4-Lite 完整规范与互连要求补齐。</li></ol><p> 相关阅读：AXI-Lite 寄存器与握手的工程背景见 <a href="/fpga/06-verification/vip-protocol-verification.html">VIP 与协议验证</a>； 异步按键的约束写法见 <a href="/fpga/05-timing-physical/timing-exceptions.html">时序例外</a>； ILA 触发、深度与观察者效应见 <a href="/fpga/06-verification/ila-signaltap-debug.html">ILA 与 SignalTap</a>； 时序报告与实现流程见 <a href="/fpga/03-xilinx/vivado-flow.html">Vivado 工程、综合、实现与报告阅读</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] Arm, <em>AMBA AXI and ACE Protocol Specification</em> (ARM IHI 0022)</strong>：AXI4-Lite 的独立 AW/W 通道、握手、B/R 响应与 VALID/READY 规则；本 Demo 只实现 AXI4-Lite 子集，未实现完整 AXI4 特性。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Logic Simulation</em> (UG900)</strong>：xvlog/xelab/xsim 流程、SystemVerilog 支持与仿真脚本；命令与选项随版本变化。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Programming and Debugging</em> (UG908)</strong>：Hardware Manager、Set Up Debug、mark_debug、ILA 探针与触发配置；具体向导与命名以所用版本为准。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Using Constraints</em> (UG903)</strong>：主时钟约束、异步输入伪路径与引脚/IOSTANDARD 约束写法。</li><li><strong>[A] AMD/Xilinx, <em>7 Series FPGAs SelectIO Resources User Guide</em> (UG471)</strong>：7 系列引脚、IOSTANDARD 与板级电平接口；引脚分配与电气标准以板卡原理图和母 XDC 为准。</li><li><strong>[C] Pong P. Chu, <em>FPGA Prototyping by SystemVerilog Examples</em> (Wiley)</strong>：计数器、消抖、握手与 testbench 的入门工程写法参考。</li><li><strong>[D] 工程经验与构造算例</strong>：目标器件、时钟频率、消抖时间（10 ms）、心跳频率与验收数字为教学设定；19 项以外的具体板卡引脚、按键/LED 极性与复位电路必须按实际硬件核对。RTL/TB 未在本机编译，黄金模型输出为实际运行结果。</li></ul><p> 截至 2026-12，AXI4-Lite 规则以 Arm 规范为准，Vivado 流程与器件参数以 AMD 文档为准；本 Demo 是教学级 最小实现，不覆盖多主并发、非对齐地址、错误响应、低功耗与安全启动等产品要求。把它当模板时，请按 产品规格补齐协议与验证边界。 </p>`,48)])])}const g=t(r,[["render",s]]);export{b as __pageData,g as default};
