import{_ as o,o as e,c as a,a6 as d}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"软硬协同验证：寄存器、驱动与 DMA 的联合仿真","description":"RTL 仿真里寄存器读写全对，驱动一跑却卡在轮询；DMA 能把数据搬完，软件却读回旧状态。本文把 MMIO、描述符环、doorbell、缓存一致性与中断写成软硬件契约，讲清联合验证的形态与覆盖点，并给出可运行的驱动—DMA 协同仿真 Demo。","frontmatter":{"title":"软硬协同验证：寄存器、驱动与 DMA 的联合仿真","description":"RTL 仿真里寄存器读写全对，驱动一跑却卡在轮询；DMA 能把数据搬完，软件却读回旧状态。本文把 MMIO、描述符环、doorbell、缓存一致性与中断写成软硬件契约，讲清联合验证的形态与覆盖点，并给出可运行的驱动—DMA 协同仿真 Demo。","outline":[2,3]},"headers":[],"relativePath":"fpga/06-verification/hw-sw-co-verification.md","filePath":"fpga/06-verification/hw-sw-co-verification.md","lastUpdated":1798321525000}'),l={name:"fpga/06-verification/hw-sw-co-verification.md"};function n(i,t,s,r,u,q){return e(),a("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">FPGA · 06 验证与调试 · 软硬协同验证</div><h1>软硬协同验证：寄存器、驱动与 DMA 的联合仿真</h1><p class="doc-lead"> 同一块 Zynq/SoC FPGA 板卡，RTL testbench 里所有寄存器读写都正确，DMA 单独仿真也能搬完 1024 B；真机上一跑驱动，第一包就卡在轮询超时，或者数据明明搬完、软件却报告“描述符未完成”。 这类问题很少落在纯 RTL 或纯软件的边界内：它是 MMIO 语义、描述符所有权、doorbell 顺序与缓存 一致性共同构成的软硬件契约没有被联合验证。本文用可运行的驱动—DMA 环仿真，把这份契约逐条拆开。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-VER-COSIM</span><span class="chip">维度：软硬协同验证与 DMA 环</span><span class="chip">适用：SoC FPGA 驱动、DMA 引擎、寄存器接口与固件联合验证</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-rtl-全绿-驱动第一包就超时" tabindex="-1">一、工程现场：RTL 全绿，驱动第一包就超时 <a class="header-anchor" href="#一、工程现场-rtl-全绿-驱动第一包就超时" aria-label="Permalink to &quot;一、工程现场：RTL 全绿，驱动第一包就超时&quot;">​</a></h2><p> 某 SoC FPGA 采集项目把 DMA 引擎交给 RTL 团队验证：testbench 用前门寄存器写入 4 个描述符， 等待 <code>DONE</code> 置位，再核对目的缓冲区数据，全部通过。驱动团队拿到同一版本后，第一包 就卡在轮询：软件按“填描述符 → 置 OWN → 内存屏障 → 写 doorbell → 轮询 STATUS”的顺序操作， 硬件却处理了 0 个描述符，<code>IRQ=0</code>，轮询 60 次后超时。 </p><p> 排查发现驱动少了缓存 flush：描述符在 CPU 写回式缓存里，<code>OWN=1</code> 没有落到 DDR，DMA 从内存读到的仍是 0。第二个问题更隐蔽：修好 flush 后 DMA 能搬完 1024 B，但驱动在完成后直接读 描述符状态，缓存里还是旧值，于是软件误判“硬件没完成”。第三个潜在问题是中断：如果驱动清 <code>IRQ</code> 的时机与硬件置位竞争，可能丢中断或重复进中断。这三个问题在纯 RTL 仿真里都 不存在，因为 testbench 没有 CPU 缓存，也没有驱动与硬件并发访问内存的先后。 </p><div class="callout warn"><div class="callout-title">“RTL 过了”不等于“软硬件一起能跑”</div><p> RTL testbench 往往通过前门寄存器或直接层次访问完成配置，没有缓存、没有内存屏障、没有编译器 重排，也没有驱动轮询的时序。软硬协同验证要同时回答：硬件在什么时刻看到哪份内存、软件在 什么时刻看到哪份状态、doorbell 与完成通知的先后如何约定。缺了这三问，RTL 与驱动各自正确， 合起来仍可能死锁。 </p></div><h2 id="二、软硬边界的四类契约" tabindex="-1">二、软硬边界的四类契约 <a class="header-anchor" href="#二、软硬边界的四类契约" aria-label="Permalink to &quot;二、软硬边界的四类契约&quot;">​</a></h2><p> 第一类是 MMIO 访问语义。控制、状态、中断、doorbell 等寄存器要写清读写属性：哪些是 RW，哪些 是 W1C（写 1 清零），哪些是 RO 且由硬件更新，哪些读写有副作用（读清中断、写触发启动）。 驱动应按 volatile 访问、按位操作，不能把状态寄存器当普通内存做“读改回写”。第二类是描述符 所有权与环：描述符的 OWN 位由谁置 1、谁清 0，head/tail 指针如何推进，环满/环空如何判断， 软件提前复用未完成描述符会怎样。第三类是顺序与通知：填描述符、置 OWN、写 doorbell 之间必须 有内存屏障；硬件完成数据写入后，再置 DONE/中断；软件清中断与硬件置位之间的竞争要约定。 </p><p> 第四类是缓存一致性与地址映射。CPU 缓存的描述符行、DMA 写入的数据区、非缓存 MMIO 寄存器属于 三种不同路径。驱动如果只 flush 描述符、不 invalidate 完成状态，或只对数据区做 cache flush 却漏了描述符，就会在特定核心、特定负载下偶发失败。是否支持硬件一致性、DMA 是否经过 cache、 地址是否需要 IOMMU/SMMU 映射，都要在契约里写明，并对应到仿真模型里的“缓存”和“屏障”开关。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 软硬协同的四类契约、典型失配与联合验证检查点</caption><thead><tr><th>契约</th><th>必须写清的内容</th><th>典型失配</th><th>联合验证检查点</th></tr></thead><tbody><tr><td>MMIO 语义</td><td>RW/W1C/RO/WO、读清/写清副作用、保留位</td><td>把状态当普通内存读改写；W1C 写成全清</td><td>前门访问序列 + 镜像预测 </td></tr><tr><td>描述符所有权</td><td>OWN 置位/清除者、head/tail 推进、环满条件</td><td>硬件看到 OWN=0 跳过；软件提前复用</td><td>描述符状态机与环回绕覆盖</td></tr><tr><td>顺序与通知</td><td>doorbell 前后的屏障、完成写与中断先后</td><td>doorbell 先于 OWN 可见；丢中断/重复中断</td><td>并发时序注入、doorbell/IRQ 竞态</td></tr><tr><td>缓存与地址</td><td>哪些区需 flush/invalidate、是否一致性、映射</td><td>只 flush 数据不 flush 描述符</td><td>缓存模型开关、屏障与失效序列</td></tr></tbody></table></div><h2 id="三、联合验证的三种形态-从指令级到板级" tabindex="-1">三、联合验证的三种形态：从指令级到板级 <a class="header-anchor" href="#三、联合验证的三种形态-从指令级到板级" aria-label="Permalink to &quot;三、联合验证的三种形态：从指令级到板级&quot;">​</a></h2><p> 第一类是 RTL + 固件联合仿真：把驱动代码编译成可在仿真器里跑的 C/C++，通过 DPI-C、Verilator 的 C++ testbench 或厂商的 Zynq 仿真模型访问 DUT 的 AXI 寄存器与内存。优点是可见性最好，能看到 每次寄存器读写的周期；代价是 CPU/缓存/外设模型需要搭建，运行速度慢，适合驱动启动、DMA 环与 中断路径的定向验证。第二类是指令集仿真器（ISS）或 QEMU 与 RTL 混合：CPU 与外设由 ISS/QEMU 跑，DMA 或关键 IP 用 RTL 协同仿真，适合软件栈较大、需要跑驱动框架/Linux 的场景；难点是 地址映射、缓存模型与的时间同步。第三类是在 FPGA 原型或真实板卡上跑驱动，速度最快，适合 压力、长稳与真实外设联调，但可见性依赖 ILA、trace 与日志，问题复现受环境与时序影响。 </p><p> 三种形态不是互斥的。合理分层是：在 RTL + 固件联合仿真里做寄存器访问、DMA 环、doorbell 与 中断的定向测试；在原型/板卡上做驱动框架、并发与长稳；把仿真中发现的问题固化成回归用例， 保证每次 RTL 或驱动改动后能快速重放。若只能选一种，优先做“RTL + 最小驱动”的联合仿真： 它最擅长抓“顺序、缓存、所有权”这类边界，而不是等板卡上靠日志猜。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 联合验证三种形态的取舍（速度、可见性与适用阶段）</caption><thead><tr><th>形态</th><th>速度</th><th>可见性</th><th>最适合</th><th>主要代价</th></tr></thead><tbody><tr><td>RTL + 固件（DPI/Verilator）</td><td>低到中</td><td>寄存器/周期级，高</td><td>启动、DMA 环、中断、缓存顺序</td><td>CPU/缓存模型要搭，运行慢</td></tr><tr><td>ISS/QEMU + RTL 混合</td><td>中</td><td>软件栈可见，硬件边界复杂</td><td>较大驱动框架、Linux 启动</td><td>地址映射与时间同步难</td></tr><tr><td>FPGA 原型 / 真实板卡</td><td>高</td><td>需 ILA/trace，受环境影响</td><td>长稳、真实外设、驱动框架</td><td>问题复现难，观察者效应</td></tr></tbody></table></div><h2 id="四、可运行-demo-驱动—dma-环的周期级联合仿真" tabindex="-1">四、可运行 Demo：驱动—DMA 环的周期级联合仿真 <a class="header-anchor" href="#四、可运行-demo-驱动—dma-环的周期级联合仿真" aria-label="Permalink to &quot;四、可运行 Demo：驱动—DMA 环的周期级联合仿真&quot;">​</a></h2><p> 下面的脚本用纯 Python 建一个周期级模型：CPU 有写回式缓存，DMA 只读 DDR；描述符环 4 项， 每项 256 B；硬件每 4 周期处理一个描述符，完成后清 OWN、写 status 并置 DONE/IRQ；驱动按 “填描述符 → OWN=1 → 写 doorbell → 轮询 STATUS → 读回 status”执行。三种模式分别复现： A 忘记 flush；B flush 了但完成后忘记 invalidate；C 正确执行 flush + 屏障 + invalidate。 </p><pre><code># cosim_dma.py —— 驱动 / DMA 环 / 一致性的联合仿真（教学模型）
RING, DESC_CYCLES, POLL_INTERVAL, POLL_LIMIT = 4, 4, 2, 60
def make_desc():
    return [{&quot;own&quot;: 0, &quot;addr&quot;: 0x2000 + i * 256, &quot;length&quot;: 256, &quot;status&quot;: 0} for i in range(RING)]
def run(mode):
    ddr = make_desc()
    cache = [dict(d) for d in ddr]            # CPU 写回式数据缓存（描述符行）
    regs = {&quot;CTRL&quot;: 0, &quot;STATUS&quot;: 0, &quot;IRQ&quot;: 0, &quot;DOORBELL&quot;: 0}
    state = {&quot;tick&quot;: 0, &quot;head&quot;: 0, &quot;busy&quot;: 0, &quot;done_tick&quot;: None, &quot;polls&quot;: 0,
             &quot;bytes_moved&quot;: 0, &quot;stalled&quot;: False, &quot;irq&quot;: 0}
    filled = {&quot;v&quot;: False}
    dma_start = {&quot;t&quot;: 10 if mode == &quot;A&quot; else 11}
    result = {}
    def finish(tag):
        reads = [d[&quot;status&quot;] for d in cache]
        result.update(tag=tag, reads=reads, head=state[&quot;head&quot;], irq=state[&quot;irq&quot;],
                      bytes_moved=state[&quot;bytes_moved&quot;])
    for t in range(0, 160):
        state[&quot;tick&quot;] = t
        # ---- 驱动：初始化 4 个描述符（写进缓存，尚未落 DDR） ----
        if t == 2:
            for i in range(RING):
                cache[i].update(own=1, addr=0x2000 + i * 256, length=256, status=0)
            filled[&quot;v&quot;] = True
        # ---- 驱动：flush / 屏障 / 写 doorbell ----
        if mode in (&quot;B&quot;, &quot;C&quot;) and t == 9:
            ddr = [dict(d) for d in cache]          # flush：缓存写回 DDR
        if t == dma_start[&quot;t&quot;]:
            regs[&quot;DOORBELL&quot;] = RING                 # 内存屏障之后的 MMIO 写
            dma_start[&quot;seen&quot;] = t
        # ---- 硬件：看到 doorbell 后处理描述符 ----
        if t &gt; dma_start[&quot;t&quot;] and not state[&quot;stalled&quot;]:
            if state[&quot;busy&quot;] == 0 and state[&quot;head&quot;] &lt; regs[&quot;DOORBELL&quot;]:
                if ddr[state[&quot;head&quot;]][&quot;own&quot;] == 1:
                    state[&quot;busy&quot;] = DESC_CYCLES
                else:
                    state[&quot;stalled&quot;] = True         # own=0：硬件认为没有待处理描述符
            if state[&quot;busy&quot;] &gt; 0:
                state[&quot;busy&quot;] -= 1
                if state[&quot;busy&quot;] == 0:
                    ddr[state[&quot;head&quot;]][&quot;own&quot;] = 0
                    ddr[state[&quot;head&quot;]][&quot;status&quot;] = 1
                    state[&quot;bytes_moved&quot;] += ddr[state[&quot;head&quot;]][&quot;length&quot;]
                    state[&quot;head&quot;] += 1
                    if state[&quot;head&quot;] == regs[&quot;DOORBELL&quot;]:
                        regs[&quot;STATUS&quot;] = 2          # bit1 DONE
                        state[&quot;irq&quot;] = 1
                        state[&quot;done_tick&quot;] = t
        # ---- 驱动：轮询 STATUS（MMIO，不经缓存） ----
        if t &gt;= dma_start[&quot;t&quot;] + POLL_INTERVAL and t % POLL_INTERVAL == 0:
            state[&quot;polls&quot;] += 1
            if regs[&quot;STATUS&quot;] &amp; 2 and state[&quot;done_tick&quot;] is not None:
                if result:
                    continue
                if mode == &quot;C&quot;:
                    cache = [dict(d) for d in ddr]   # invalidate：丢弃旧缓存行
                finish(&quot;done&quot;)
                break
            if state[&quot;polls&quot;] &gt;= POLL_LIMIT:
                result.update(tag=&quot;timeout&quot;, reads=[], head=state[&quot;head&quot;],
                              irq=state[&quot;irq&quot;], bytes_moved=0)
                break
    print(f&quot;== 模式 {mode} ==&quot;)
    if result[&quot;tag&quot;] == &quot;timeout&quot;:
        print(f&quot;  驱动在 cycle {t} 超时：轮询 {state[&#39;polls&#39;]} 次未看到 DONE；&quot;
              f&quot;硬件处理 {state[&#39;head&#39;]} 个描述符，搬运 {result[&#39;bytes_moved&#39;]} B，IRQ={state[&#39;irq&#39;]}&quot;)
        print(&quot;  结论: FAIL（DMA 未启动：缓存中的 OWN=1 没有落到 DDR）&quot; if mode == &quot;A&quot;
              else &quot;  结论: FAIL（描述符未被处理）&quot;)
    else:
        expect = [1] * RING
        ok = result[&quot;reads&quot;] == expect
        print(f&quot;  硬件处理 {result[&#39;head&#39;]} 个描述符，搬运 {result[&#39;bytes_moved&#39;]} B，&quot;
              f&quot;DONE@{state[&#39;done_tick&#39;]}，驱动看到 DONE@cycle {t}（doorbell@{dma_start[&#39;seen&#39;]}，延迟 {t - dma_start[&#39;seen&#39;]} 周期）&quot;)
        print(f&quot;  驱动读回 descriptor.status = {result[&#39;reads&#39;]}，期望 {expect} -&gt; {&#39;一致&#39; if ok else &#39;不一致&#39;}&quot;)
        print(&quot;  结论: PASS&quot; if ok else &quot;  结论: FAIL（DMA 已完成，但驱动缓存里的完成状态是旧值）&quot;)
    print(&quot;-&quot; * 58)
for m in (&quot;A&quot;, &quot;B&quot;, &quot;C&quot;):
    run(m)</code></pre><p>运行 <code>python cosim_dma.py</code>，本机实际输出如下：</p><pre><code>== 模式 A ==
  驱动在 cycle 130 超时：轮询 60 次未看到 DONE；硬件处理 0 个描述符，搬运 0 B，IRQ=0
  结论: FAIL（DMA 未启动：缓存中的 OWN=1 没有落到 DDR）
----------------------------------------------------------
== 模式 B ==
  硬件处理 4 个描述符，搬运 1024 B，DONE@27，驱动看到 DONE@cycle 28（doorbell@11，延迟 17 周期）
  驱动读回 descriptor.status = [0, 0, 0, 0]，期望 [1, 1, 1, 1] -&gt; 不一致
  结论: FAIL（DMA 已完成，但驱动缓存里的完成状态是旧值）
----------------------------------------------------------
== 模式 C ==
  硬件处理 4 个描述符，搬运 1024 B，DONE@27，驱动看到 DONE@cycle 28（doorbell@11，延迟 17 周期）
  驱动读回 descriptor.status = [1, 1, 1, 1]，期望 [1, 1, 1, 1] -&gt; 一致
  结论: PASS
----------------------------------------------------------</code></pre><p> 输出把三个问题排成一条时间线。模式 A：驱动在 cycle 2 填好 4 个描述符，doorbell 在 cycle 10 写入，硬件从 DDR 读到 <code>OWN=0</code>，一个也不处理；驱动轮询 60 次、到 cycle 130 超时， <code>IRQ</code> 始终为 0。原因不是硬件逻辑错，而是“OWN=1”只存在于缓存。模式 B：flush 后 硬件正常处理 4 个描述符、搬运 1024 B，DMA 在 cycle 27 置 DONE，驱动在 cycle 28 看到 （doorbell 到 DONE 延迟 17 周期）；但驱动读回的状态是旧的 <code>[0,0,0,0]</code>。模式 C 在 读回前 invalidate，状态变为 <code>[1,1,1,1]</code>，通过。注意 B 与 C 的硬件行为完全一样， 差别只在软件是否刷新缓存——这正是纯 RTL 仿真看不到的。 </p><div class="callout key"><div class="callout-title">联合仿真要能同时改“硬件”和“软件”的时序</div><p> Demo 里把 flush、doorbell、轮询与 DMA 处理放在同一条周期线上，才能复现“顺序错一拍”的故障。 真实项目可在 RTL + 固件联合仿真里注入三类扰动：在 doorbell 前删掉屏障、在完成前提前读状态、 把轮询间隔改成 1 周期或拉长到 1 ms。每种扰动都应能对应到一条覆盖点或断言，而不是靠板上 偶发复现。 </p></div><h2 id="五、覆盖点与检查器-验证契约而不是只验数据" tabindex="-1">五、覆盖点与检查器：验证契约而不是只验数据 <a class="header-anchor" href="#五、覆盖点与检查器-验证契约而不是只验数据" aria-label="Permalink to &quot;五、覆盖点与检查器：验证契约而不是只验数据&quot;">​</a></h2><p> 软硬协同的覆盖点要覆盖“访问序列”，而不只是“数据正确”。建议至少包括：每种寄存器属性的 读/写/保留位写入；DMA 环从空到满、跨回绕、描述符长度为 0 或非对齐的边界；doorbell 与开始 处理、完成中断之间的时序窗口；描述符 OWN 被硬件清除后软件再次写入；中断屏蔽/清除与 IRQ 置位的竞争；错误描述符（非法地址、长度为 0）时的错误状态与恢复；缓存 flush/invalidate 缺失 时的负向测试。检查器除了比对数据，还要比对 head/tail、OWN、STATUS、IRQ 与字节数。 </p><p> 对中断与轮询，断言要写成可观察的顺序而不是“最终会完成”。例如：“写入 doorbell 后，若描述符 合法，硬件应在 N 周期内开始处理，并在全部完成后置 DONE”；“清除 IRQ 后，若同一周期硬件又置位， 软件不得丢失新的完成事件”；“驱动不得在硬件清 OWN 之前复用同一描述符”。这些断言在 RTL + 固件联合仿真里能直接绑定到寄存器与内存信号，在板卡上则只能靠日志与计数器近似验证。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 联合验证覆盖点、期望结果与对应检查手段</caption><thead><tr><th>场景</th><th>期望</th><th>检查手段</th></tr></thead><tbody><tr><td>重置后首次启动</td><td>OWN/STATUS/IRQ 清零；不处理陈旧描述符</td><td>寄存器镜像 + DMA 计数</td></tr><tr><td>环满/回绕</td><td>tail/head 正确回绕，不覆盖未完成项</td><td>描述符模型 + 环索引断言</td></tr><tr><td>缺 flush / 缺 invalidate</td><td>可复现超时或旧状态（负向用例）</td><td>缓存开关 + 超时/状态检查</td></tr><tr><td>doorbell 与中断竞争</td><td>不丢完成、不重复处理</td><td>IRQ 置位/清除序列断言</td></tr><tr><td>非法描述符</td><td>置错误位、不越界写、可恢复</td><td>边界地址访问 + 错误状态</td></tr></tbody></table></div><p> 中断与轮询的混合也值得单独覆盖。很多驱动同时开中断与定时轮询：中断处理里回收完成、轮询路径 里检查超时；若两者同时看到同一个完成位，可能重复回收同一个描述符。联合仿真应把中断服务、 轮询线程与 DMA 完成放在同一时间线上，检查“一个完成只被回收一次”“清中断不会清掉尚未处理的 新完成”“超时路径不会与中断路径并发释放同一缓冲区”。这类竞态在单线程或只用寄存器轮询的 测试里很难出现。 </p><h2 id="六、失效反例-联合验证最容易漏的三处" tabindex="-1">六、失效反例：联合验证最容易漏的三处 <a class="header-anchor" href="#六、失效反例-联合验证最容易漏的三处" aria-label="Permalink to &quot;六、失效反例：联合验证最容易漏的三处&quot;">​</a></h2><p><strong>反例一：只测前门寄存器。</strong>RTL testbench 通过 AXI-Lite 写入描述符地址与长度， 再通过后门直接检查 DMA 状态，看起来很完整；但真实驱动要自己分配缓冲区、做地址转换、维护环 指针。这些软件动作从未进入仿真，导致“地址映射错、环回绕错、缓冲区对齐错”只能在板子上暴露。 修复是把最小驱动（初始化、填环、敲门铃、轮询、回收）放进联合仿真，而不是只用寄存器序列。 </p><p><strong>反例二：假设处理器缓存是透明的。</strong>某团队在仿真里把内存看成一致性的，测试全过； 真机上 Cortex-A 的写回缓存让描述符 OWN 没落到 DDR，DMA 空转。修复是在模型里显式区分 cache 与 DDR，并让驱动调用 flush/invalidate；同时把这一约束写进驱动接口文档，避免换核或换 OS 后 再次踩坑。若平台支持硬件一致性或 non-cacheable 映射，也要在模型里对应建模，不能默认它存在。 </p><p><strong>反例三：只看最终数据，不看完成顺序。</strong>某 DMA 先写数据、后清 OWN，但两个写 请求在内存系统里可能乱序；驱动看到 status=1 就立刻读数据，偶尔读到半旧半新。RTL 功能仿真 因为顺序固定而通过，板卡上高负载才复现。修复是硬件在清 OWN 之前确保数据写已提交，或在 descriptor 中显式记录完成边界；联合仿真要加乱序/延迟注入，验证驱动的“先看到完成、再读数据” 顺序假设是否成立。 </p><h2 id="七、检查清单-把软硬件契约写进回归" tabindex="-1">七、检查清单：把软硬件契约写进回归 <a class="header-anchor" href="#七、检查清单-把软硬件契约写进回归" aria-label="Permalink to &quot;七、检查清单：把软硬件契约写进回归&quot;">​</a></h2><ol class="steps"><li><b>写契约表。</b>逐寄存器列读写属性、副作用与保留位；逐描述符列 OWN/状态/长度的所有权与推进规则。</li><li><b>定内存模型。</b>明确 cache、DDR、MMIO、屏障与地址映射；在联合仿真里显式建模，不用“默认一致”。</li><li><b>带最小驱动。</b>把初始化、填环、doorbell、轮询、中断处理与回收都放进仿真，不只测寄存器。</li><li><b>注入顺序扰动。</b>删屏障、提前读状态、延迟完成、并发中断，验证驱动与硬件都能从异常中恢复。</li><li><b>覆盖环边界。</b>空/满/回绕、长度为 0、非对齐、非法地址、连续背靠背提交；检查 head/tail 与字节数。</li><li><b>绑定断言。</b>doorbell 到开始的延迟上界、完成前不得复用描述符、IRQ 不丢不重、错误位在限定周期内可见。</li><li><b>分层回归。</b>联合仿真跑定向与边界；原型/板卡跑并发与长稳；失败用例带 seed、驱动版本与寄存器 dump 归档。</li><li><b>版本对齐。</b>RTL、驱动、设备树/地址映射、固件镜像与仿真模型同版本冻结；任一变化触发联合回归。</li></ol><p> 软硬协同验证的对象不是某一段代码，而是两边共同遵守的契约。相关阅读：PS-PL 边界与 AXI 时钟复位见 <a href="/fpga/03-xilinx/zynq-ps-pl.html">Zynq PS-PL 边界</a>；SoC FPGA 的桥与共享 SDRAM 见 <a href="/fpga/04-altera/soc-fpga-hps.html">SoC FPGA 与 HPS</a>；CI 回归与失败归档见 <a href="/fpga/06-verification/fpga-simulation-ci.html">FPGA 仿真与回归 CI</a>； 小项目寄存器外设见 <a href="/fpga/06-verification/fpga-lab-demo.html">FPGA 小项目 Demo</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>AXI DMA v7.1 LogiCORE IP Product Guide</em> (PG021)</strong>：Scatter-Gather 描述符、OWN/完成状态、doorbell 与中断机制；寄存器与环语义以所用 IP 版本为准。</li><li><strong>[A] ARM, <em>AMBA AXI and ACE Protocol Specification</em></strong>：AXI4/AXI4-Lite 的读写通道、响应与顺序规则；用于理解 MMIO 与 DMA 访问的边界。</li><li><strong>[A] AMD/Xilinx, <em>Zynq UltraScale+ Device Technical Reference Manual</em> (UG1085) 与 <em>Zynq-7000 TRM</em> (UG585)</strong>：PS 缓存、一致性、DMA 与外设地址映射；不同器件与配置的缓存一致性能力不同。</li><li><strong>[B] Linux 内核文档, <em>Dynamic DMA mapping Guide</em>（DMA-API-HOWTO）与 <em>DMA-API</em></strong>：DMA 缓冲区所有权、映射、屏障与同步规则；驱动实现须结合具体内核版本与平台。</li><li><strong>[B] Verilator, <em>Verilator User&#39;s Guide</em>（C++ testbench、DPI 与仿真接口）</strong>：RTL 与 C/C++ 驱动联合仿真的接入方式；能力与限制以所用版本为准。</li><li><strong>[A] IEEE Std 1800, <em>SystemVerilog</em>（DPI-C 接口）</strong>：仿真器调用 C/C++ 与返回的标准接口；用于固件/驱动与 RTL 联合仿真。</li><li><strong>[D] 工程经验与构造算例</strong>：4 描述符、256 B、缓存/flush/invalidate 与三种模式的输出均为教学构造，由本机 Python 脚本生成；不代表具体 IP 或驱动的实际时序与签核结果。</li></ul><p> 截至 2026-12，AXI DMA 的寄存器与描述符语义、PS 缓存一致性与 DMA 映射规则以 AMD/Xilinx、ARM 与 对应内核文档为准；不同器件（是否硬件一致性、是否经过 SMMU）、不同 OS 与不同 DMA IP 的约定 差别很大。本文的周期级模型只覆盖“写回缓存 + 单核 + 4 描述符环”的最小情形，未建模乱序访问、 多核竞争、IOMMU、中断控制器与真实内存延迟；真实项目应以 RTL + 固件联合仿真、板级压力测试与 寄存器/内存 trace 共同作为证据。 </p>`,35)])])}const p=o(l,[["render",n]]);export{h as __pageData,p as default};
