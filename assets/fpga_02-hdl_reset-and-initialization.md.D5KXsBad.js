import{_ as e,o as d,c as s,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"复位与初始化：异步复位同步释放、上电顺序与 X 态","description":"复位不是一根线上的玄学：同步/异步复位、复位域、上电顺序、释放时序与 X 态传播都会决定系统是否可靠启动。本文用启动预算脚本与逐拍模型讲清异步置位同步释放，附可综合 SV、testbench 与 X 态检查清单。","frontmatter":{"title":"复位与初始化：异步复位同步释放、上电顺序与 X 态","description":"复位不是一根线上的玄学：同步/异步复位、复位域、上电顺序、释放时序与 X 态传播都会决定系统是否可靠启动。本文用启动预算脚本与逐拍模型讲清异步置位同步释放，附可综合 SV、testbench 与 X 态检查清单。","outline":[2,3]},"headers":[],"relativePath":"fpga/02-hdl/reset-and-initialization.md","filePath":"fpga/02-hdl/reset-and-initialization.md","lastUpdated":1798101588000}'),a={name:"fpga/02-hdl/reset-and-initialization.md"};function r(o,t,i,l,c,_){return d(),s("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">FPGA · 02 HDL · 复位与初始化</div><h1>复位与初始化：异步复位同步释放、上电顺序与 X 态</h1><p class="doc-lead"> 板子偶发起不来、DSP 偶发进非法状态、仿真里一片 X 而上板“又能跑”，这些现象常被归为“复位没弄好”。复位真正的难点在三个边界：异步复位的撤离时刻是否与时钟对齐、复位释放是否等到电源/时钟/配置/外设都就绪、以及控制状态与数据通路的初始化责任是否分清。本文从同步与异步的取舍讲到两级复位同步器，用启动预算与逐拍模型算清“什么时候才能释放”，再讨论复位域、扇出、X 态与仿真/硬件差异，最后给出可综合 RTL、testbench 与检查清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-HDL-RST</span><span class="chip">章节：02 HDL 与设计方法</span><span class="chip">适用：Xilinx 与 Intel FPGA 的同步/异步复位策略、上电顺序与复位验证</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、复位问题不是-按一下就好-四个真实边界" tabindex="-1">一、复位问题不是“按一下就好”：四个真实边界 <a class="header-anchor" href="#一、复位问题不是-按一下就好-四个真实边界" aria-label="Permalink to &quot;一、复位问题不是“按一下就好”：四个真实边界&quot;">​</a></h2><p> 复位在 RTL 里往往只是一行 <code>if (!rst_n)</code>，但它在板级至少有四个边界。第一是电源：核电压、I/O 电压与辅助电源的上电顺序和斜坡，决定 FPGA 与外部器件何时进入确定状态；第二是时钟：PLL/MMCM 未锁定、参考时钟未稳定时，复位即使释放也没有可用的同步沿；第三是配置：FPGA 从上电到比特流加载完成、用户逻辑真正开始运行，可能经过几十到几百毫秒，这段时间用户引脚通常是高阻或不确定的；第四是复位释放：异步复位如果恰好在时钟沿附近撤除，不同触发器可能在不同拍退出复位，状态机、计数器和握手就可能“差一拍”。 </p><p> 这四个边界叠在一起，就会出现“实验室正常、低温偶发”“仿真通过、上板偶发”的问题。复位设计首先要明确每个域的复位源与释放条件，再决定同步还是异步、是否需要复位同步器、哪些寄存器必须复位、哪些数据通路不必复位。一个常见的坏习惯是把所有寄存器都接同一个全局异步复位：扇出上万，时序难收敛；释放不同步，状态乱；数据通路也复位，BRAM 推断被破坏（见综合优化一文）。正确做法是“控制状态明确复位、数据通路按有效标志初始化、复位逐域同步并分级分发”。 </p><div class="callout key"><div class="callout-title">复位三问</div><p>一，这个寄存器不复位会怎样？控制/状态/握手/计数器必须复位；纯数据寄存器可用 valid 标志或写前初始化，避免无谓的复位扇出。二，复位的释放时刻是否与时钟对齐？异步置位、同步释放是标准答案。三，释放之前，电源、时钟、配置与外设都就绪了吗？用预算表把“最早安全释放时刻”算出来，而不是凭经验等几毫秒。</p></div><h2 id="二、同步还是异步-复位的取舍与复位域" tabindex="-1">二、同步还是异步：复位的取舍与复位域 <a class="header-anchor" href="#二、同步还是异步-复位的取舍与复位域" aria-label="Permalink to &quot;二、同步还是异步：复位的取舍与复位域&quot;">​</a></h2><p> 同步复位只在时钟沿采样，复位信号必须是时钟域内的信号；好处是不依赖异步路径，便于静态时序分析与形式验证，缺点是复位生效也需要时钟，且组合逻辑在复位路径上可能被优化或影响时序。异步复位一旦有效立即置位，不需要时钟，适合上电初期、时钟未稳定的场景；缺点是释放时刻不受时钟控制，存在恢复/移除时间（recovery/removal）违例风险，且复位路径上的毛刺可能被当成复位。FPGA 的触发器通常支持异步置位/复位；Xilinx 还提供全局置位/复位资源与异步复位同步释放的推荐写法。 </p><p> 现实中最常用的组合是“异步置位、同步释放”：复位源有效时异步把内部复位拉低；撤除时先经两级触发器同步到目的时钟域，再作为该域的同步复位（或异步复位端）释放。这样既能在时钟未起振时把系统置于确定状态，又保证释放沿与时钟对齐。注意两点：一是每个时钟域各自做释放同步，不要让一个域的输出直接驱动另一个域的复位；二是两级同步器的两级之间不要插组合逻辑，并加 <code>ASYNC_REG</code> 属性或等价约束，避免被工具优化或拆散布局。 </p><div class="table-wrap"><table class="data"><caption>表 1：同步复位、异步复位与异步置位同步释放的取舍（条件：FPGA 内部逻辑、单时钟域、低有效复位；时钟未起振阶段需独立处理）</caption><thead><tr><th>方式</th><th>生效时刻</th><th>释放时刻</th><th>优点</th><th>风险/限制</th><th>适用</th></tr></thead><tbody><tr><td>同步复位</td><td>时钟沿采样到复位有效后下一拍</td><td>与时钟对齐</td><td>时序清晰、易验证；与同步设计一致</td><td>无时钟时不生效；复位信号需满足建立/保持；复位路径可能进组合逻辑</td><td>时钟已稳定运行的模块、状态机、计数器</td></tr><tr><td>异步复位</td><td>复位沿立即生效</td><td>异步撤除，可能在任何时刻</td><td>时钟未起也有效；逻辑简单</td><td>释放可能违例，各触发器不同拍退出；毛刺误触发；扇出大</td><td>上电初始、POR 源、PLL 未锁定前的安全态；不宜直接驱动全片</td></tr><tr><td>异步置位、同步释放</td><td>异步立即置位</td><td>经两级同步后对齐释放</td><td>兼顾上电安全与释放确定性</td><td>释放延迟 2 拍；需逐域实例化；两级需同域同步与布局约束</td><td>各时钟域内部复位、PLL 输出域、状态机与外设</td></tr><tr><td>上电复位（POR）</td><td>电源低于阈值时有效</td><td>电源稳定并延时后释放</td><td>不依赖外部引脚；保证上电初态</td><td>阈值与迟滞、电源斜坡、毛刺；不同器件差异大</td><td>电源管理、FPGA 配置启动、板级监控</td></tr><tr><td>全局复位（GSR）</td><td>配置完成/上电时生效</td><td>配置完成并释放 GSR 后</td><td>配置后触发器回到 INIT 值</td><td>不是功能复位；不能替代逐域复位；仿真与硬件行为可能不同</td><td>FPGA 配置初始化；仅作初始状态来源，不当作业务复位</td></tr></tbody></table></div><p> 复位域是另一个常被忽视的概念：同一模块里如果有两个时钟域，各自应有独立的复位同步器；异步 FIFO、跨域握手与配置寄存器要明确每个域看到的是“本域复位”还是“对端复位”。域间协议必须假设对方的复位可能更晚结束：发送端复位后先进入 IDLE，等待对端就绪（或通过握手/状态位确认），而不是假定“全局复位一撤，双方同时开始”。对需要独立复位的功能块（例如某个通道、某个接口），最好用“软复位”请求 + 本域同步器，避免用异步引脚直接复位大量逻辑。 </p><h2 id="三、异步置位、同步释放-两级同步器与复位树" tabindex="-1">三、异步置位、同步释放：两级同步器与复位树 <a class="header-anchor" href="#三、异步置位、同步释放-两级同步器与复位树" aria-label="Permalink to &quot;三、异步置位、同步释放：两级同步器与复位树&quot;">​</a></h2><p> 两级复位同步器的结构很简单：两个（或更多）级触发器串接，异步复位端接复位源，数据端接固定电平；复位源有效时两级异步清零，撤除后第一级在时钟沿采到 1，第二级再晚一拍采到 1，于是输出复位在第二个时钟沿对称释放。输出的低有效复位可以直接驱动本域触发器的异步复位端（释放已同步），也可以作为同步复位使用。关键是：两级必须在同一时钟域、物理邻近、中间无组合逻辑；工具要识别它们为同步器，且复位树的分发要平衡。 </p><p> 当复位扇出很大时，单点输出驱动上万个触发器的异步复位端会造成巨大的扇出与布线延迟，释放沿到达不同区域的时间不同，产生“复位偏斜”。工程上按区域或按模块拆分复位同步器：每个业务域、每个 Pblock 或每个接口一个，输出只驱动本域；必要时再加复位缓冲树并约束偏斜。复位网络还要注意恢复/移除时间：异步复位释放相对于时钟沿要满足 recovery/removal，工具会按异步复位路径分析；不要为避免违例把整条复位路径 <code>set_false_path</code> 掉，那只是把问题藏起来。若确实要做异步复位域，应按器件手册与 STA 方法确认 recovery/removal 覆盖。 </p><pre><code>两级复位同步器（SystemVerilog 可综合，低有效；异步置位、同步释放）：
module rst_sync #(parameter int STAGES = 2) (
  input  logic clk,
  input  logic arst_n,        // 异步复位源（低有效），可来自 POR/外部引脚
  output logic rst_sync_n     // 本域复位：异步置位、同步释放
);
  (* ASYNC_REG = &quot;TRUE&quot; *) logic [STAGES-1:0] sync_ff;
  always_ff @(posedge clk or negedge arst_n) begin
    if (!arst_n) sync_ff &lt;= &#39;0;
    else         sync_ff &lt;= {sync_ff[STAGES-2:0], 1&#39;b1};
  end
  assign rst_sync_n = sync_ff[STAGES-1];
endmodule
// 说明：每个时钟域各实例化一个；两级之间无组合逻辑；输出只驱动本域复位。
// 复位源撤除后需 2 个时钟沿，rst_sync_n 才变高；业务逻辑最早在再下一拍退出复位。</code></pre><p> 复位释放之后，业务逻辑还需要一个“初始化/预热”阶段：PLL 锁定后才允许使用时钟；DDR 控制器校准完成后才能访问；高速收发器完成复位与均衡后再发数据；外部 ADC/DAC 的复位与配置时序也要满足。把这些条件串成“复位释放矩阵”，就能避免把“复位已撤”误当成“系统已就绪”。下面的实例把电源、PLL、配置与释放放在同一张时间线上计算。 </p><h2 id="四、可运行实例-上电与复位释放预算" tabindex="-1">四、可运行实例：上电与复位释放预算 <a class="header-anchor" href="#四、可运行实例-上电与复位释放预算" aria-label="Permalink to &quot;四、可运行实例：上电与复位释放预算&quot;">​</a></h2><p> 下面的脚本把典型上电链路写成可复算的预算：4 MiB 镜像用 QSPI x4@104 MHz 加载需 86.96 ms，配置完成后至少等 10 ms 才释放用户复位，释放后初始化 20 ms；同时 PLL 锁定后至少等 0.5 ms、ADC 的 1.8 V 有效后复位至少保持 10 ms。脚本计算各项约束对应的最早释放时刻，取最大值作为安全释放点，并演示“按 POR+10 ms 就释放”的反例；最后用逐拍模型展示两级同步器的释放过程，以及无同步时两个触发器可能差一拍退出复位。 </p><pre><code>&quot;&quot;&quot;上电复位释放预算与异步复位同步释放的逐拍模型（示意）。&quot;&quot;&quot;
print(&quot;== 1. 启动与复位释放预算（示意：4 MiB 镜像，x4@104 MHz，配置 86.96 ms） ==&quot;)
POR, CFG, REL_DLY, INIT = 5.0, 86.96, 10.0, 20.0
PLL_LOCK, PLL_MARGIN = 7.2, 0.5
ADC_1V8, ADC_HOLD = 3.0, 10.0
cfg_done = POR + CFG
req_pll = PLL_LOCK + PLL_MARGIN
req_adc = ADC_1V8 + ADC_HOLD
req_cfg = cfg_done + REL_DLY
release = max(req_pll, req_adc, req_cfg)
ready = release + INIT
print(f&quot;1.8 V 有效 t={ADC_1V8:.2f} ms；PLL 锁定 t={PLL_LOCK:.2f} ms；配置完成 t={cfg_done:.2f} ms&quot;)
print(f&quot;约束: PLL 锁定后 &gt;= {PLL_MARGIN} ms -&gt; release &gt;= {req_pll:.2f} ms&quot;)
print(f&quot;      ADC 复位低 &gt;= {ADC_HOLD} ms  -&gt; release &gt;= {req_adc:.2f} ms&quot;)
print(f&quot;      配置完成后 &gt;= {REL_DLY} ms   -&gt; release &gt;= {req_cfg:.2f} ms&quot;)
print(f&quot;最早安全 release = max({req_pll:.2f}, {req_adc:.2f}, {req_cfg:.2f}) = {release:.2f} ms；系统就绪 = {ready:.2f} ms (需求 &lt;= 300 ms: {&#39;PASS&#39; if ready &lt;= 300 else &#39;FAIL&#39;})&quot;)
naive = POR + REL_DLY
print(f&quot;反例：若按 POR + {REL_DLY} ms 在 t={naive:.2f} ms 释放复位 -&gt; 距配置完成 {naive-cfg_done:+.2f} ms，&quot;
      f&quot;{&#39;FAIL：用户逻辑在配置完成前退出复位&#39; if naive &lt; cfg_done else &#39;PASS&#39;}&quot;)

print(&quot;\\n== 2. 两级复位同步器（异步置位、同步释放）逐拍模型 ==&quot;)
stages = [0, 0]
for cyc in range(0, 5):
    rst_sampled = 0 if cyc == 0 else 1   # 第 0 拍边沿仍采到低；之后采到高
    if rst_sampled == 0:
        stages = [0, 0]
    else:
        stages = [1, stages[0]]          # 第 1 级采 1，第 2 级拿第 1 级上一拍
    print(f&quot;cycle {cyc}: rst_n(边沿采样)={rst_sampled} -&gt; stage0={stages[0]} stage1={stages[1]}  rst_sync={stages[1]}&quot;)
print(&quot;说明：rst_n 在第 0 拍后释放；两级同步器到第 2 拍才把 rst_sync 拉高，逻辑最早在第 3 拍动作。&quot;)

print(&quot;\\n== 3. 反例：无同步直接释放，两个触发器复位路径延迟不同 ==&quot;)
for cyc in range(0, 3):
    a = 1 if cyc &gt;= 1 else 0
    b = 1 if cyc &gt;= 2 else 0
    print(f&quot;cycle {cyc}: FF_A reset_removed={a}, FF_B reset_removed={b} -&gt; 两触发器差 {b-a} 拍&quot;)
print(&quot;风险：状态机/握手在释放拍看到不同复位状态，可能进入非法状态或丢一次握手；必须逐域用两级同步器。&quot;)</code></pre><p> 保存为 <code>reset_demo.py</code> 后执行 <code>python reset_demo.py</code>（Python 3.10+，约 0.05 秒），实际输出： </p><pre><code>== 1. 启动与复位释放预算（示意：4 MiB 镜像，x4@104 MHz，配置 86.96 ms） ==
1.8 V 有效 t=3.00 ms；PLL 锁定 t=7.20 ms；配置完成 t=91.96 ms
约束: PLL 锁定后 &gt;= 0.5 ms -&gt; release &gt;= 7.70 ms
      ADC 复位低 &gt;= 10.0 ms  -&gt; release &gt;= 13.00 ms
      配置完成后 &gt;= 10.0 ms   -&gt; release &gt;= 101.96 ms
最早安全 release = max(7.70, 13.00, 101.96) = 101.96 ms；系统就绪 = 121.96 ms (需求 &lt;= 300 ms: PASS)
反例：若按 POR + 10.0 ms 在 t=15.00 ms 释放复位 -&gt; 距配置完成 -76.96 ms，FAIL：用户逻辑在配置完成前退出复位

== 2. 两级复位同步器（异步置位、同步释放）逐拍模型 ==
cycle 0: rst_n(边沿采样)=0 -&gt; stage0=0 stage1=0  rst_sync=0
cycle 1: rst_n(边沿采样)=1 -&gt; stage0=1 stage1=0  rst_sync=0
cycle 2: rst_n(边沿采样)=1 -&gt; stage0=1 stage1=1  rst_sync=1
cycle 3: rst_n(边沿采样)=1 -&gt; stage0=1 stage1=1  rst_sync=1
cycle 4: rst_n(边沿采样)=1 -&gt; stage0=1 stage1=1  rst_sync=1
说明：rst_n 在第 0 拍后释放；两级同步器到第 2 拍才把 rst_sync 拉高，逻辑最早在第 3 拍动作。

== 3. 反例：无同步直接释放，两个触发器复位路径延迟不同 ==
cycle 0: FF_A reset_removed=0, FF_B reset_removed=0 -&gt; 两触发器差 0 拍
cycle 1: FF_A reset_removed=1, FF_B reset_removed=0 -&gt; 两触发器差 -1 拍
cycle 2: FF_A reset_removed=1, FF_B reset_removed=1 -&gt; 两触发器差 0 拍
风险：状态机/握手在释放拍看到不同复位状态，可能进入非法状态或丢一次握手；必须逐域用两级同步器。</code></pre><p> 结论分两层。第一，复位释放时间不是“POR 之后等几毫秒”能拍脑袋定的：在 x4@104 MHz 的配置链路下，最早安全释放是 101.96 ms，由“配置完成 + 10 ms”决定；如果按 POR+10 ms 在 15 ms 释放，用户逻辑会比配置完成早 76.96 ms 退出复位，此时 FPGA 用户 I/O 还没准备好，ADC/DAC 的 SPI 配置会被忽略。第二，两级同步器确实把释放沿对齐到第 2 拍，并且逻辑要到第 3 拍才动作；没有同步时，两个触发器的复位撤除相差一拍，状态机和握手就可能看到不同的初态。注意同步器只解决“释放对齐”，不解决“是否该释放”；后者要靠电源、PLL、配置与外设的预算。 </p><div class="table-wrap"><table class="data"><caption>表 2：上电与释放约束的对账（条件：与 Demo 相同；4 MiB 镜像 x4@104 MHz，POR 5 ms，配置 86.96 ms，配置后 10 ms 释放，初始化 20 ms；时间均自 t=0 上电起算）</caption><thead><tr><th>约束</th><th>依据</th><th>要求的最早释放时刻</th><th>备注</th></tr></thead><tbody><tr><td>PLL 已锁定并稳定</td><td>PLL 在 7.2 ms 锁定，之后至少等 0.5 ms</td><td>7.70 ms</td><td>时钟稳定前释放复位无意义</td></tr><tr><td>ADC 复位低宽</td><td>1.8 V 在 3 ms 有效，复位至少保持 10 ms</td><td>13.00 ms</td><td>外设要求；必须在预算中列明</td></tr><tr><td>FPGA 配置完成</td><td>POR 5 ms + 镜像加载 86.96 ms = 91.96 ms，再等 10 ms</td><td>101.96 ms</td><td>最早的 15 ms 释放会提前 76.96 ms</td></tr><tr><td>用户初始化</td><td>释放后 20 ms 完成外设配置与自检</td><td>系统就绪 121.96 ms</td><td>需求 ≤ 300 ms，余量 178.04 ms</td></tr><tr><td>复位同步延迟</td><td>两级同步器 2 拍（按 100 MHz 为 20 ns）</td><td>相对主预算可忽略</td><td>但域间释放先后需在协议中约定</td></tr></tbody></table></div><h2 id="五、x-态-仿真里的未知量如何传播" tabindex="-1">五、X 态：仿真里的未知量如何传播 <a class="header-anchor" href="#五、x-态-仿真里的未知量如何传播" aria-label="Permalink to &quot;五、X 态：仿真里的未知量如何传播&quot;">​</a></h2><p> X 态是仿真语义，不是真实电路里的第三种电平。它来自未初始化的寄存器、未驱动的线网、多个驱动源冲突、数组越界/非法索引、组合环、门级仿真中的时序违例，以及某些仿真模型在复位前的输出。X 的危险在于它会传播：一个未初始化的状态寄存器进入 case，所有分支可能同时被评估，输出变成 X；X 再进入 FIFO 指针或握手，仿真里整个通路“瘫痪”，而实际硬件因为 FPGA 的全局置位（GSR）把触发器初始化到 INIT 值（默认 0）可能“看起来正常”。这种仿真与硬件的差异最容易误导人：仿真报 X，工程师随手加个复位；或者仿真没测出来，上板却在一个上电瞬态里翻车。 </p><p> 处理 X 态的原则是“控制状态显式初始化、数据通路按有效标志初始化、仿真主动暴露而不是掩盖”。控制状态机、计数器、握手 valid、FIFO 指针、配置寄存器必须有确定复位值；数据通路寄存器可以不复位以节省复位扇出与资源，但必须保证在 valid 有效前不会被下游消费，仿真中可用 <code>rand</code> 或随机初值验证“未初始化数据不会泄漏到输出”。在 testbench 里，复位后检查 <code>$isunknown</code>；门级仿真带 SDF 反标，能发现异步复位/时钟沿附近的时序 X；断言 <code>!$isunknown(state)</code>、<code>!$isunknown(fifo_ptr)</code> 可在回归中自动抓出未初始化的问题。 </p><p> 另外要区分“复位”和“初始化”。FPGA 配置后 GSR 会把触发器置为 INIT 值，很多设计因此“没写复位也能跑”，但这只保证上电初值，不保证运行中进入确定状态；热复位、软复位、部分重构或异常恢复仍需要显式复位路径。BRAM/URAM 内容在配置后是未定义的，仿真中通常显示 X，不能依赖上电清零；需要用有效标志或先写后读。若为了消除仿真 X 给整个存储阵列加复位，综合器无法推断 BRAM，会退化成触发器（见综合优化一文），这是“为了仿真好看而付出真实资源”的典型错误。 </p><pre><code>复位同步器 + 下游状态机的仿真检查片段（SystemVerilog testbench，示意；本机未运行）：
  module tb_rst_sync;
    logic clk = 1&#39;b0, arst_n = 1&#39;b0;
    logic rst_sync_n;
    logic [1:0] state;
    always #5 clk = ~clk;                  // 100 MHz
    rst_sync dut (.clk, .arst_n, .rst_sync_n);
    always_ff @(posedge clk or negedge rst_sync_n)
      if (!rst_sync_n) state &lt;= 2&#39;d0;
      else             state &lt;= (state == 2&#39;d0) ? 2&#39;d1 : state;
    initial begin
      #12 arst_n = 1&#39;b1;                  // 在时钟沿之间异步释放
      @(posedge rst_sync_n);
      @(posedge clk); #1;
      if ($isunknown(rst_sync_n) || $isunknown(state))
        $fatal(1, &quot;X detected after reset release&quot;);
      if (state != 2&#39;d1)
        $fatal(1, &quot;state did not leave IDLE: %0d&quot;, state);
      $display(&quot;PASS: rst_sync_n=%0b state=%0d&quot;, rst_sync_n, state);
      $finish;
    end
  endmodule
  预期输出：PASS: rst_sync_n=1 state=1
  说明：两级同步器释放后，状态机在下一个时钟沿从 IDLE 进入下一状态；
        若去掉复位同步器，需用随机相位释放 + $isunknown 断言复现潜在的 X/非法状态。</code></pre><div class="table-wrap"><table class="data"><caption>表 3：X 态常见来源、对仿真/硬件的影响与处理（条件：RTL 仿真与门级仿真；FPGA 上电后 GSR 会将触发器置为 INIT 值，默认 0）</caption><thead><tr><th>来源</th><th>典型表现</th><th>硬件是否一定这样</th><th>处理方式</th></tr></thead><tbody><tr><td>控制寄存器未复位</td><td>复位释放后状态机/输出为 X，仿真卡死</td><td>否，GSR 可能置 0，但不可依赖</td><td>控制/状态/握手/计数器显式复位，TBs 检查 $isunknown</td></tr><tr><td>数据通路未初始化</td><td>valid 前的数据为 X，被下游误用</td><td>数据不确定但未必 X</td><td>用 valid 门控消费；TBs 用随机初值与断言检查未泄漏</td></tr><tr><td>BRAM/URAM 内容未写先读</td><td>仿真读出 X</td><td>内容未定义，不能依赖清零</td><td>有效标志/先写后读/上电清零流程；不要给阵列加复位</td></tr><tr><td>多驱动或未驱动线网</td><td>X 或编译告警</td><td>综合可能报错或任意连接</td><td>单驱动、默认赋值、lint 与综合警告清零</td></tr><tr><td>组合环/非法索引</td><td>振荡、X 传播</td><td>时序/功能不可预期</td><td>检查组合环；索引用合法范围并加断言/默认分支</td></tr><tr><td>异步复位释放违例</td><td>门级仿真 X；各触发器不同拍退出</td><td>可能进入亚稳态/非法态</td><td>异步置位同步释放；recovery/removal 与复位偏斜检查</td></tr></tbody></table></div><h2 id="六、失效反例-配置没完成就释放、复位路径异步撤除" tabindex="-1">六、失效反例：配置没完成就释放、复位路径异步撤除 <a class="header-anchor" href="#六、失效反例-配置没完成就释放、复位路径异步撤除" aria-label="Permalink to &quot;六、失效反例：配置没完成就释放、复位路径异步撤除&quot;">​</a></h2><p> 某采集板把用户复位设计成“POR 结束后延时 10 ms 释放”，但 FPGA 镜像是 4 MiB、QSPI x1@50 MHz，实际配置完成要 684 ms。上电后用户逻辑在 15 ms 就退出复位，开始向 ADC 写配置；此时 FPGA 的配置还没完成、用户 I/O 处于高阻或无效状态，ADC 的 SPI 配置被完全忽略；等 FPGA 配置完成，用户逻辑已经跑过“初始化完成”状态，误以为 ADC 已配置，后续采到错误数据。更麻烦的是，部分板卡在低温下 QSPI 启动更慢，表现成“有时正常、有时不工作”，返修时在实验室又一切正常。 </p><p> 第二个问题是复位网络：复位从外部引脚异步进入后，直接扇出到 4 个时钟域和 1.2 万个触发器，既没有逐域同步，也没有按区域拆分。逻辑分析仪抓到复位释放沿到达不同区域的时间相差几纳秒，某些状态机在两个域之间的握手信号上出现了“一个域已退出复位、另一个还在复位”的窗口，导致偶发丢握手；高温老化时个别板卡进入非法状态。修复包括：在启动预算里把配置完成时间算进去，将复位释放放在“配置完成 + 10 ms”，并按最大镜像/最慢启动时间留余量；每个时钟域实例化一个两级复位同步器，按区域拆分复位树并加 <code>ASYNC_REG</code>；对软复位采用“请求 + 本域同步”的方式；最后用随机相位释放与配置未完成就释放的反例做回归。 </p><p> 第三个现象与 X 有关：某设计在仿真中从未复位某个 FIFO 指针，仿真一直 X，工程师在 testbench 里给数组加了 <code>initial</code> 清零让仿真通过；上板后大部分板子正常，但每次软复位后偶发 FIFO 空满判断错乱。根因是“仿真初始化”与“硬件初始化”不是一回事：initial 只影响仿真与配置初值，并不能保证运行中复位；FIFO 指针必须在复位时清零。修复是给指针加复位、数据区不加复位，并用 <code>!$isunknown</code> 断言替代 testbench 的临时清零。这个案例是按公开工程经验构造的演示，不指向具体项目。 </p><div class="table-wrap"><table class="data"><caption>表 4：复位与初始化失效的定位路径（条件：FPGA 板级系统，含外部 ADC/DAC 与多时钟域；“偶发/低温/软复位后”类问题优先查本表）</caption><thead><tr><th>现象</th><th>可能根因</th><th>验证手段</th><th>修复</th></tr></thead><tbody><tr><td>上电偶发起不来，重上电又正常</td><td>复位释放早于配置完成/PLL 锁定/外设就绪</td><td>测 DONE 与用户复位、PLL 锁定、配置时间；对照启动预算</td><td>按“配置完成 + 余量”释放；看门狗覆盖最慢启动；加回退</td></tr><tr><td>低温/高温偶发非法状态</td><td>异步复位释放未同步、复位偏斜、恢复/移除违例</td><td>随机相位释放仿真；门级仿真；STA 看 recovery/removal</td><td>逐域两级同步器；复位树平衡；按区域拆分；避免 false_path</td></tr><tr><td>软复位后偶发两次握手/丢拍</td><td>复位只清部分状态；对端未同步复位；握手在复位中途</td><td>复位中途注入；协议断言；检查各域复位释放顺序</td><td>状态机/指针显式复位；复位后回 IDLE 并等对端就绪</td></tr><tr><td>仿真 X、上板“正常”</td><td>未初始化控制寄存器；GSR 默认 0 掩盖问题</td><td>检查仿真 X 来源；门级仿真；随机初值</td><td>控制状态显式复位；不要依赖 GSR；用 $isunknown 断言</td></tr><tr><td>给 RAM 加复位后资源暴涨</td><td>存储阵列无法推断 BRAM/LUTRAM，退化为 FF</td><td>综合报告看 BRAM 推断与 FF 数量</td><td>阵列不加复位；用 valid/写前清零；指针复位</td></tr><tr><td>复位扇出大、时序不收敛</td><td>全局异步复位驱动上万 FF；控制集过多</td><td>高扇出报告、复位路径时序</td><td>分域/分区复位；减少控制集；数据通路不复位</td></tr></tbody></table></div><h2 id="七、检查清单" tabindex="-1">七、检查清单 <a class="header-anchor" href="#七、检查清单" aria-label="Permalink to &quot;七、检查清单&quot;">​</a></h2><ol class="steps"><li><strong>列出所有复位源与域</strong>：POR、外部复位、软复位、PLL 失锁、配置完成；每个时钟域一个同步器。</li><li><strong>画上电时间线</strong>：电源轨、参考时钟、PLL 锁定、配置完成、外设复位低宽、用户初始化；算出最早安全释放时刻。</li><li><strong>异步置位同步释放</strong>：两级同步器同域、相邻、无组合逻辑；加 ASYNC_REG 或等价约束；释放后再等约定拍数。</li><li><strong>复位树与扇出</strong>：按区域/模块拆分，控制复位与数据通路分开；高扇出网络有报告与时序检查。</li><li><strong>复位域间协议</strong>：假设对方复位更晚结束；用 IDLE/就绪握手同步启动，不假定全局同时。</li><li><strong>明确哪些寄存器复位</strong>：控制/状态/握手/计数器/指针必须复位；数据寄存器由 valid 或写前初始化保护。</li><li><strong>X 态检查</strong>：测试平台在复位后检查 $isunknown；门级仿真覆盖异步释放与时钟丢失；关注 GSR 造成的仿真/硬件差异。</li><li><strong>存储与初始化</strong>：BRAM/URAM 不依赖上电清零；用有效标志或先写后读；不给阵列加复位循环。</li><li><strong>软复位与恢复</strong>：软复位清哪些状态、外设如何复位、重配置后是否重新初始化；逐项可验证。</li><li><strong>把预算与反例写进评审</strong>：配置未完成就释放、随机相位释放、软复位中途、高温/低温启动都要测，留波形与记录。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><div class="rel-links"><a href="/fpga/02-hdl/cdc.html">跨时钟域（CDC）设计与验证</a><a href="/fpga/01-foundation/fpga-configuration-boot.html">FPGA 配置、比特流与启动</a><a href="/fpga/02-hdl/fsm-handshake-protocols.html">状态机与握手协议</a><a href="/fpga/02-hdl/synthesis-optimization.html">综合优化与资源推断</a><a href="/fpga/05-timing-physical/sta-basics.html">STA 基础</a><a href="/fpga/02-hdl/">返回 02 HDL 与设计方法</a></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文是截至 2026-12 的公开资料与工程方法整理。4 MiB 镜像、86.96 ms 配置时间、各约束时刻与结温之外的时序数值均为教学构造算例，不对应具体板卡或器件；实际上电顺序、POR 阈值、配置时间与恢复/移除时间须以电源管理芯片手册、FPGA 配置手册与板级实测为准。两级复位同步器与 RTL/TB 为通用示意，本机无仿真器未运行；其逐拍行为由 Python 模型验证，预期输出为 <code>PASS: rst_sync_n=1 state=1</code>。失效案例为按公开工程经验构造的复合演示。 </p><div class="sources"><ol><li>AMD/Xilinx，《7 Series FPGAs Configuration User Guide》UG470 与《UltraScale Architecture Configuration User Guide》UG570（A）：上电、配置完成、DONE/INIT_B 行为与用户逻辑启动时序；具体以所用器件与版本为准。</li><li>AMD/Xilinx，《UltraFast Design Methodology Guide for FPGAs and SoCs》UG949（B）：复位策略、高扇出控制信号、同步器与时序收敛建议。</li><li>AMD/Xilinx，《Vivado Design Suite User Guide: Synthesis》UG901（A）：复位推断、ASYNC_REG 属性与 RAM 推断规则；具体属性与综合行为以版本为准。</li><li>Intel/Altera，《Intel Quartus Prime Pro Edition User Guide: Design Recommendations》与《Timing Analyzer》（A/B，文档编号随版本变化）：复位同步、恢复/移除时间与高扇出处理。</li><li>Clifford E. Cummings 等关于异步复位同步释放与复位树设计的公开工程论文（C）：两级同步器、复位偏斜与复位域划分的经典做法。</li><li>IEEE 1800-2017 SystemVerilog（A/C）：$isunknown、always_ff、非阻塞赋值与仿真语义；门级仿真与 SDF 反标方法参见所用仿真器文档。</li><li>本文 Python 预算/逐拍模型、SV 片段与失效案例（D）：按公开手册与工程方法构造的教学演示，不构成具体项目或器件的签核依据。</li></ol></div>`,40)])])}const m=e(a,[["render",r]]);export{p as __pageData,m as default};
