import{_ as e,o as n,c as a,a6 as o}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"低功耗行为验证：时钟门控、唤醒与电源状态机的时序检查","description":"功耗报告说休眠电流达标，现场却偶发唤醒后丢包：低功耗 bug 多数不是省得不够，而是进入/退出顺序、门控使能、保持与复位释放差了一拍。本文把功耗状态机、门控、保持与唤醒触点写成可检查契约，并给出可运行的顺序检查 Demo。","frontmatter":{"title":"低功耗行为验证：时钟门控、唤醒与电源状态机的时序检查","description":"功耗报告说休眠电流达标，现场却偶发唤醒后丢包：低功耗 bug 多数不是省得不够，而是进入/退出顺序、门控使能、保持与复位释放差了一拍。本文把功耗状态机、门控、保持与唤醒触点写成可检查契约，并给出可运行的顺序检查 Demo。","outline":[2,3]},"headers":[],"relativePath":"fpga/06-verification/low-power-behavior-verification.md","filePath":"fpga/06-verification/low-power-behavior-verification.md","lastUpdated":1798321525000}'),i={name:"fpga/06-verification/low-power-behavior-verification.md"};function d(l,t,c,r,s,p){return n(),a("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">FPGA · 06 验证与调试 · 低功耗行为验证</div><h1>低功耗行为验证：时钟门控、唤醒与电源状态机的时序检查</h1><p class="doc-lead"> 一块电池供电的采集节点休眠电流做到 50 µA，实验室轮流测试都通过；现场却在唤醒后偶发丢包、 配置回到默认值。根因不是“功耗没省够”，而是功耗控制器在仍有在途事务时直接停钟、唤醒时 时钟还没稳定就释放复位、保持寄存器没有真正保住配置。低功耗验证要检查的，是进入与退出 的每一步顺序，而不是只看功耗数字。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-VER-LPWR</span><span class="chip">维度：低功耗行为与电源状态机验证</span><span class="chip">适用：时钟门控、休眠/唤醒、保持与 DVFS 序列的 RTL 与板级验证</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-休眠电流达标-唤醒后却丢包" tabindex="-1">一、工程现场：休眠电流达标，唤醒后却丢包 <a class="header-anchor" href="#一、工程现场-休眠电流达标-唤醒后却丢包" aria-label="Permalink to &quot;一、工程现场：休眠电流达标，唤醒后却丢包&quot;">​</a></h2><p> 某采集节点在空闲 100 ms 后进入休眠：关掉主处理域时钟、保存配置、降低采样前端供电，唤醒后 恢复时钟与配置再开流。功耗实测符合预算，但现场偶发“唤醒后第 3 包丢失”“阈值配置回到默认” “复位释放后状态机不启动”。日志显示休眠请求到来时仍有一笔数据在流水线里，功耗控制器却立即 拉低了时钟使能；唤醒时控制器的 <code>ready</code> 与时钟使能同拍拉高，保持寄存器在门控期间 被清掉，部分配置没有恢复。 </p><p> 这些问题在“测休眠电流”“测唤醒时间”的测试里都看不到：电流确实降了，唤醒也很快，但事务 被截断、配置没保住。它们属于行为正确性，必须用状态机顺序、握手、保持与复位释放检查来验证。 低功耗验证的范围因此要同时覆盖：什么时候可以停钟、停钟前要等什么、停钟期间什么必须保持、 恢复时先开什么后放什么、最迟多久必须可用。 </p><div class="callout warn"><div class="callout-title">省电动作本身也是功能状态迁移</div><p> 门控时钟、关闭电源域、降频降压、冻结寄存器，每一个动作都会改变设计的可观察行为。它们不是 “在功能性之外顺手加的低功耗开关”，而是会与握手、复位、时钟、中断交互的状态迁移。若验证 计划只写“休眠电流 ≤ 50 µA、唤醒 ≤ 10 ms”，就会漏掉在途事务、保持值与恢复顺序。 </p></div><h2 id="二、低功耗契约-状态、门控、保持、复位、唤醒" tabindex="-1">二、低功耗契约：状态、门控、保持、复位、唤醒 <a class="header-anchor" href="#二、低功耗契约-状态、门控、保持、复位、唤醒" aria-label="Permalink to &quot;二、低功耗契约：状态、门控、保持、复位、唤醒&quot;">​</a></h2><p> 一份可验证的低功耗契约至少有五条。第一，状态定义：RUN、QUIESCE（排空）、GATED（停钟）、 SLEEP（深睡）、WAKE_WAIT（等时钟稳定）、RESTORE（恢复配置）等状态各自在什么条件进入、输出 是什么。第二，门控条件：只有排空完成（无在途事务、FIFO 空或握手 ack）才能关时钟；关钟前 要确保不再有新的请求进入。第三，保持与隔离：休眠期间哪些配置/状态必须保持，哪些信号在 电源关闭前要隔离，避免倒灌或误触发。第四，复位策略：门控或断电会丢失时钟/状态，唤醒后要 等时钟稳定若干拍再释放复位，并重新初始化必要寄存器。第五，唤醒与延迟：哪些事件能唤醒、 唤醒后最迟多少周期进入可用状态、是否需要恢复现场。 </p><p> 对 FPGA 可编程逻辑而言，常见的是时钟门控（BUFGCE、区域时钟使能或综合出的 ICG）与局部 复位，而不是整片断电；SoC FPGA 的 PS 侧则可能涉及电源域、PMU 与保留内存。无论哪种，验证 契约都要落成可观察的信号：<code>clk_en</code>、<code>quiesce_ack</code>、<code>retention</code>、 <code>reset_n</code>、<code>ready</code>、<code>inflight</code>，以及进入/退出时的状态机状态。 这些信号是断言与覆盖率能够挂钩的对象。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 典型功耗状态、允许动作与违约风险（按进入顺序）</caption><thead><tr><th>状态/动作</th><th>进入条件</th><th>必须保持或等待</th><th>典型违约</th></tr></thead><tbody><tr><td>RUN → QUIESCE</td><td>收到 sleep_req，停止接收新请求</td><td>在途事务完成；向上游反压</td><td>直接停钟，截断在途数据</td></tr><tr><td>QUIESCE → GATED</td><td>inflight=0 且排空 ack</td><td>门控使能同步到时钟域，避免毛刺</td><td>只等空标志，不等写回完成</td></tr><tr><td>GATED → SLEEP</td><td>时钟已稳定关断若干拍</td><td>配置/状态保持；隔离输出</td><td>保持丢失；输出误触发下游</td></tr><tr><td>SLEEP → WAKE_WAIT</td><td>wake_req 或中断</td><td>先恢复时钟，等 PLL/时钟稳定</td><td>同拍开钟并释放复位</td></tr><tr><td>WAKE_WAIT → RUN</td><td>时钟稳定 N 拍、配置恢复完成</td><td>复位按域同步释放；必要时重新初始化</td><td>复位释放太早；配置未恢复</td></tr></tbody></table></div><h2 id="三、验证什么-五类断言与三类覆盖" tabindex="-1">三、验证什么：五类断言与三类覆盖 <a class="header-anchor" href="#三、验证什么-五类断言与三类覆盖" aria-label="Permalink to &quot;三、验证什么：五类断言与三类覆盖&quot;">​</a></h2><p> 断言要覆盖五类性质。第一类是互斥/顺序：“停钟前必须 inflight=0”“ready 之前必须 reset_n 且时钟 稳定 ≥ N 拍”“retention 必须覆盖整个 GATED/SLEEP 区间”。第二类是有界活性：“发出 sleep_req 后， 若不再有新事务，应在 M 周期内进入 GATED”“wake_req 后最迟 K 周期 ready”。第三类是保持：唤醒后 配置、阈值、队列指针等与休眠前一致。第四类是守恒：接受的事务数等于完成数加丢弃数（丢弃应为 0）； 中断/唤醒事件不丢不重。第五类是安全：休眠期间输出处于隔离态、驱动不会误动作。 </p><p> 覆盖要回答“有没有真的走到这些边界”：状态机每个状态与每条迁移是否到达；门控时 inflight 为 0/1/满； 唤醒源是定时器、外部中断还是总线请求；在途事务数量为 1、2、满；唤醒与门控同拍、提前/延后到达； 保持寄存器被写过的所有模式；复位释放前时钟稳定拍数为 0、1、N。没有这些覆盖，断言可能只在 “全程空闲”的简单场景里通过。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 低功耗行为的关键断言/覆盖点与对应失效</caption><thead><tr><th>性质</th><th>示例断言/覆盖</th><th>能抓到的失效</th></tr></thead><tbody><tr><td>门控前静默</td><td><code>clk_en</code> 下降沿 → 前一拍 <code>inflight==0</code></td><td>截断在途事务、丢包</td></tr><tr><td>复位释放顺序</td><td><code>reset_n</code> 上升前 <code>clk_en</code> 已连续为高 ≥ 2 拍</td><td>唤醒后状态机跑飞、配置未恢复</td></tr><tr><td>保持</td><td>wake 后所有 retention 字段等于 sleep 前快照</td><td>配置回默认、阈值丢失</td></tr><tr><td>唤醒有界</td><td><code>wake_req |-&gt; ##[1:K] ready</code>（需公平性假设）</td><td>唤醒卡死、超时</td></tr><tr><td>事务守恒</td><td><code>accepted == completed + dropped</code></td><td>门控时丢数据未被计数</td></tr><tr><td>覆盖</td><td>各状态/迁移、inflight=0/1/满、多唤醒源、同拍竞争</td><td>只在空闲路径跑过</td></tr></tbody></table></div><h2 id="四、可运行-demo-门控、保持与复位释放的顺序检查" tabindex="-1">四、可运行 Demo：门控、保持与复位释放的顺序检查 <a class="header-anchor" href="#四、可运行-demo-门控、保持与复位释放的顺序检查" aria-label="Permalink to &quot;四、可运行 Demo：门控、保持与复位释放的顺序检查&quot;">​</a></h2><p> 下面的脚本用 45 个周期模拟一个四笔事务的处理域：第 2、4、6、8 周期各到达一笔、每笔耗时 3 拍； 第 5 周期请求休眠、第 30 周期唤醒。缺陷控制器在请求当拍就停钟；修正控制器先排空、再停钟、 保持配置，唤醒后等时钟稳定 2 拍才释放复位。检查器用五条断言（A1–A5）判断顺序、保持、延迟、 守恒与复位释放。 </p><pre><code># lowpower_check.py —— 功耗控制器、时钟门控、保持与唤醒的顺序检查（教学）
START = [2, 4, 6, 8]      # 4 笔事务的到达周期；每笔需要 3 个时钟周期
SLEEP_REQ, WAKE_REQ = 5, 30
COOL_DOWN = 2             # 时钟稳定后至少等 2 拍再释放复位
WAKE_LIMIT = 8
def simulate(buggy):
    state, clk_en, reset_n, retention = &quot;RUN&quot;, 1, 1, 0
    gate_cycle = None
    ready_cycle, wake_cycle = None, None
    active, accepted, completed, dropped = [], 0, 0, 0
    events, violations, clk_high_run = [], [], 0
    gate_inflight = None
    for cyc in range(0, 45):
        inflight = len(active)
        old_clk, old_rst = clk_en, reset_n
        # ---- 控制器状态机（在时钟沿前根据当前状态与 inflight 决策） ----
        if not buggy:
            if state == &quot;RUN&quot; and cyc == SLEEP_REQ:
                state = &quot;QUIESCE&quot;
            elif state == &quot;QUIESCE&quot; and inflight == 0:
                clk_en, reset_n, retention = 0, 0, 1
                state, gate_cycle = &quot;GATED&quot;, cyc
            elif state == &quot;GATED&quot; and cyc - gate_cycle &gt;= 2:
                state = &quot;SLEEP&quot;
            elif state == &quot;SLEEP&quot; and cyc == WAKE_REQ:
                clk_en, state, wake_cycle = 1, &quot;WAIT_CLK&quot;, cyc
            elif state == &quot;WAIT_CLK&quot;:
                if cyc - wake_cycle &gt;= COOL_DOWN:
                    reset_n, ready_cycle, state = 1, cyc, &quot;RUN&quot;
        else:
            if state == &quot;RUN&quot; and cyc == SLEEP_REQ:
                clk_en, reset_n, retention = 0, 0, 0
                state, gate_cycle, gate_inflight = &quot;SLEEP&quot;, cyc, inflight
            elif state == &quot;SLEEP&quot; and cyc == WAKE_REQ:
                clk_en, reset_n, ready_cycle, state = 1, 1, cyc, &quot;RUN&quot;
        # ---- 被控对象：时钟只在 clk_en=1 时推进事务 ----
        if old_clk == 1 and clk_en == 0:
            if gate_inflight is None:
                gate_inflight = inflight
            events.append(f&quot;gate@{cyc}(inflight={inflight})&quot;)
            if inflight &gt; 0:                       # A1：带在途事务停钟
                dropped += inflight
                active.clear()
                violations.append(&quot;A1 在 inflight&gt;0 时门控时钟&quot;)
        if old_rst == 0 and reset_n == 1:
            events.append(f&quot;reset_release@{cyc}(clk_high={clk_high_run})&quot;)
            if clk_high_run &lt; COOL_DOWN:           # A2：时钟未稳就释放复位
                violations.append(f&quot;A2 复位释放前时钟仅稳定 {clk_high_run} 拍&quot;)
        if clk_en:
            clk_high_run += 1
            if cyc in START:
                active.append(3)
                accepted += 1
            for left in range(len(active)):
                active[left] -= 1
            done = sum(1 for v in active if v &lt;= 0)
            if done:
                completed += done
                active = [v for v in active if v &gt; 0]
        else:
            clk_high_run = 0
        if ready_cycle is not None and cyc == ready_cycle:
            events.append(f&quot;ready@{cyc}&quot;)
            break
    config = 0x5A if retention else 0x00
    if config != 0x5A:                             # A3：保持/配置丢失
        violations.append(f&quot;A3 唤醒后配置/保持值=0x{config:02X}，期望 0x5A&quot;)
    latency = None if ready_cycle is None else ready_cycle - WAKE_REQ
    if latency is None or latency &gt; WAKE_LIMIT:    # A4：唤醒延迟超限
        violations.append(f&quot;A4 唤醒延迟 {latency} &gt; {WAKE_LIMIT}&quot;)
    if accepted != completed + dropped:            # A5：事务守恒
        violations.append(f&quot;A5 accepted={accepted} != completed+dropped={completed + dropped}&quot;)
    print(f&quot;== {&#39;缺陷控制器&#39; if buggy else &#39;修正控制器&#39;} ==&quot;)
    print(&quot;  事件: &quot; + &quot; -&gt; &quot;.join(events))
    print(f&quot;  在途: 接受 {accepted}，完成 {completed}，丢弃 {dropped}；唤醒延迟 {latency} 周期；保持值 0x{config:02X}&quot;)
    for k in (&quot;A1&quot;, &quot;A2&quot;, &quot;A3&quot;, &quot;A4&quot;, &quot;A5&quot;):
        hit = [v for v in violations if v.startswith(k)]
        print(f&quot;  {k}: {&#39;FAIL - &#39; + hit[0] if hit else &#39;PASS&#39;}&quot;)
    print(f&quot;  结论: {&#39;FAIL&#39; if violations else &#39;PASS&#39;}（{len(violations)} 条断言失败）&quot;)
    print(&quot;-&quot; * 62)
simulate(True)
simulate(False)</code></pre><p>运行 <code>python lowpower_check.py</code>，本机实际输出如下：</p><pre><code>== 缺陷控制器 ==
  事件: gate@5(inflight=1) -&gt; reset_release@30(clk_high=0) -&gt; ready@30
  在途: 接受 2，完成 1，丢弃 1；唤醒延迟 0 周期；保持值 0x00
  A1: FAIL - A1 在 inflight&gt;0 时门控时钟
  A2: FAIL - A2 复位释放前时钟仅稳定 0 拍
  A3: FAIL - A3 唤醒后配置/保持值=0x00，期望 0x5A
  A4: PASS
  A5: PASS
  结论: FAIL（3 条断言失败）
--------------------------------------------------------------
== 修正控制器 ==
  事件: gate@11(inflight=0) -&gt; reset_release@32(clk_high=2) -&gt; ready@32
  在途: 接受 4，完成 4，丢弃 0；唤醒延迟 2 周期；保持值 0x5A
  A1: PASS
  A2: PASS
  A3: PASS
  A4: PASS
  A5: PASS
  结论: PASS（0 条断言失败）
--------------------------------------------------------------</code></pre><p> 缺陷控制器在 cycle 5 停钟时仍有 1 笔在途事务，直接丢弃 1 笔；唤醒时在 cycle 30 同时释放复位， 时钟稳定 0 拍，配置保持值变成 <code>0x00</code>，A1、A2、A3 全部失败，但唤醒延迟 0 周期、事务 守恒 A5 仍通过——说明只测“唤醒快不快”和“账平不平”会漏掉真正的问题。修正控制器在 cycle 11 等排空后才停钟（<code>inflight=0</code>），cycle 32 在时钟稳定 2 拍后释放复位，4 笔事务全部 完成、配置保持 <code>0x5A</code>、唤醒延迟 2 周期，五条断言全部通过。 </p><div class="callout key"><div class="callout-title">用“可观察顺序”写断言</div><p> 低功耗断言不要写成“最终会进入休眠”这类模糊目标，而要落在可观察信号上：停钟前一拍 inflight 为 0、复位上升前时钟已连续为高 N 拍、保持字段在休眠前后相等、doorbell 与唤醒事件的先后。 这些信号在 RTL 仿真、门级仿真与 ILA 触发里都能对应，才能把仿真结论带到板级。 </p></div><h2 id="五、平台与工具-从-rtl-断言到-upf-与板级测量" tabindex="-1">五、平台与工具：从 RTL 断言到 UPF 与板级测量 <a class="header-anchor" href="#五、平台与工具-从-rtl-断言到-upf-与板级测量" aria-label="Permalink to &quot;五、平台与工具：从 RTL 断言到 UPF 与板级测量&quot;">​</a></h2><p> 在 ASIC/SoC FPGA 的电源域验证里，IEEE 1801（UPF）或 CPF 可描述电源域、开关、隔离、保持与 电平转换，并让仿真器在掉电/上电时检查隔离与保持行为；Power-aware simulation 适合发现 “断电后仍被驱动”“保持单元未使能”等问题。但 FPGA 可编程逻辑常用的是时钟门控与局部复位， 而不是真正的电源关断；此时 UPF 模型未必覆盖 BUFGCE 的使能时序、MMCM 锁定与时钟稳定， 仍需 RTL 断言、门级仿真与板级测量配合。 </p><p> 板级验证要测三本账：休眠电流与各轨电压、进入/退出时间、以及唤醒后的功能正确性。电流用 高精度源表或电流探头，注意量程与采样率要覆盖瞬态；唤醒时间用 GPIO 打点、ILA 或示波器测 从 wake 事件到 ready 的延迟；功能则在反复休眠/唤醒循环下检查丢包、配置与错误计数。高温、 低压与电池末期电压下要重复，因为 PLL 锁定时间与保持单元裕量会随 PVT 变化。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 低功耗验证手段的能力与盲区（FPGA 可编程逻辑与 SoC 电源域）</caption><thead><tr><th>手段</th><th>能验证什么</th><th>盲区</th><th>使用建议</th></tr></thead><tbody><tr><td>RTL 断言/cover</td><td>状态迁移、门控条件、复位顺序、保持、延迟</td><td>门级毛刺、真实时钟稳定时间</td><td>每个低功耗模块必备，进回归</td></tr><tr><td>门级仿真</td><td>门控毛刺、复位释放、保持单元实现</td><td>异步唤醒与真实电源瞬态</td><td>关键模式与门控路径抽样</td></tr><tr><td>UPF/CPF 电源感知仿真</td><td>隔离、保持、电平转换、掉电顺序</td><td>FPGA 原语与时钟树行为需对应模型</td><td>SoC/ASIC 电源域；FPGA 门控配合使用</td></tr><tr><td>ILA/逻辑分析仪</td><td>真实唤醒延迟、握手与在途计数</td><td>采样时钟被门控会停采；观察者效应</td><td>采样时钟用常开时钟，触发设时间窗</td></tr><tr><td>源表/示波器</td><td>休眠电流、瞬态、上电浪涌、时序</td><td>看不见内部状态，需外部打点</td><td>与固件日志、GPIO 打点同时间轴</td></tr></tbody></table></div><h2 id="六、失效反例-低功耗验证最容易漏的四处" tabindex="-1">六、失效反例：低功耗验证最容易漏的四处 <a class="header-anchor" href="#六、失效反例-低功耗验证最容易漏的四处" aria-label="Permalink to &quot;六、失效反例：低功耗验证最容易漏的四处&quot;">​</a></h2><p><strong>反例一：门控与 ILA 采样同源。</strong>为观察休眠后的状态，ILA 采样时钟直接取自被门控的 时钟；进入休眠后 ILA 也停了，看起来像“设计卡死”。修复是给 ILA 用常开的调试时钟或从不被门控 的时钟域采样，并确认跨域触发与存储深度；调试核本身也要做低功耗行为检查。 </p><p><strong>反例二：唤醒事件被同步器吃掉。</strong>外部中断是窄脉冲，休眠时主时钟关闭，唤醒逻辑 若用被门控的时钟做同步，脉冲会丢；或同步器复位期间把事件清掉。修复是唤醒路径使用常开时钟/ 异步置位结构，并在唤醒后由状态寄存器保留事件直到软件清除；验证要覆盖脉冲宽度、到达时刻与 连续多个事件。 </p><p><strong>反例三：唤醒后没有恢复配置。</strong>硬件在门控时没有真正保存配置，或恢复顺序晚于 数据通路开流；软件以为“寄存器还在”，实际已回默认。修复是明确 retention 清单、保存/恢复 时序与校验，必要时在唤醒后重写配置并读回；验证要比较休眠前快照与唤醒后状态。 </p><p><strong>反例四：DVFS 降频后没有重跑时序。</strong>系统在低功耗模式下降压降频，时序报告仍按 标称频率与电压签核；切回高频或电压拉偏时建立余量不足。修复是把每个电压/频率点作为独立 scenario 跑时序与接口校准，并验证切换序列（先降频还是先降压、锁定指示、切换期间的复位/停流）， 不能只测“待机电流”。 </p><h2 id="七、检查清单-低功耗签核要交的证据" tabindex="-1">七、检查清单：低功耗签核要交的证据 <a class="header-anchor" href="#七、检查清单-低功耗签核要交的证据" aria-label="Permalink to &quot;七、检查清单：低功耗签核要交的证据&quot;">​</a></h2><ol class="steps"><li><b>画状态图。</b>列出每个功耗状态、进入/退出条件、输出与保持内容；标清与握手、复位、中断的交互。</li><li><b>列断言。</b>门控前静默、复位释放顺序、保持值、唤醒有界、事务守恒、隔离状态逐条写成可执行检查。</li><li><b>做覆盖。</b>状态/迁移、inflight=0/1/满、多个唤醒源、同拍竞争、复位释放前时钟稳定拍数 0/1/N。</li><li><b>注入边界。</b>在途事务时请求休眠、门控与唤醒同拍、连续唤醒、唤醒源丢失、保持寄存器写入后休眠。</li><li><b>门级与工具。</b>对门控路径做门级检查，确认无毛刺；SoC 电源域用 UPF/CPF 检查隔离与保持。</li><li><b>板级测量。</b>电流、唤醒延迟、功能三本账同时间轴记录；覆盖高低温、低压与电池末期。</li><li><b>DVFS 多角。</b>每个电压/频率点独立跑时序、接口校准与切换序列；确认锁定与重配置顺序。</li><li><b>归档证据。</b>状态图、断言/覆盖报告、门级结果、板级波形与电流数据、PVT 条件一起存档。</li></ol><p> 低功耗不是“把电流压下去”这么简单，它是一组必须按顺序执行、可被观察和验证的状态迁移。 相关阅读：时钟门控与 ICG 见 <a href="/fpga/02-hdl/clock-gating-low-power.html">时钟使能、门控与低功耗 RTL</a>； DVFS 与模式账见 <a href="/fpga/01-foundation/fpga-low-power-modes-dvfs.html">FPGA 低功耗模式与电源管理</a>； 功耗与电源噪声见 <a href="/fpga/05-timing-physical/power-integrity.html">功耗完整性与电源噪声</a>； ILA 观察者效应见 <a href="/fpga/06-verification/ila-signaltap-debug.html">ILA / SignalTap 片上调试</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] IEEE Std 1801（UPF, Unified Power Format）现行版本</strong>：电源域、电源开关、隔离、保持与电平转换的建模语义；具体仿真支持以工具版本为准。</li><li><strong>[A] AMD/Xilinx, <em>UltraScale Architecture Clocking Resources User Guide</em> (UG572)</strong>：BUFGCE 等带使能时钟缓冲、使能/恢复时序与门控约束；原语行为以手册为准。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Power Analysis and Optimization</em> (UG907)</strong>：时钟门控、活动率与功耗估算；门控收益与代价的评估口径。</li><li><strong>[A] AMD/Xilinx, <em>Zynq UltraScale+ Device Technical Reference Manual</em> (UG1085)</strong>：FPD/LPD 电源域、PMU、保留与低功耗模式；PS 侧电源行为与 PL 时钟门控不同。</li><li><strong>[B] Intel/Altera, <em>Agilex 7 Power Management User Guide</em> 与相关器件手册</strong>：SDM、SmartVID、根时钟/扇区门控与上下电顺序；不同器件代际能力不同。</li><li><strong>[B] 主流 EDA 的 UPF/低功耗仿真与形式检查文档（Synopsys、Cadence、Siemens EDA）</strong>：隔离/保持检查、电源感知仿真与静态低功耗规则；具体覆盖以工具版本为准。</li><li><strong>[D] 工程经验与构造算例</strong>：4 笔事务、休眠/唤醒周期、五项断言与缺陷控制器输出均为教学构造，由本机 Python 脚本生成；不代表任何器件或项目的低功耗签核结果。</li></ul><p> 截至 2026-12，时钟门控原语、电源域能力与 UPF 支持以 AMD/Xilinx、Intel/Altera、IEEE 与所用 EDA 工具版本为准。本文的顺序模型只覆盖同步时钟门控、局部保持与复位释放，不含真实电源掉电瞬态、 电平转换、模拟唤醒与多电压域交叉；真实项目须结合 RTL 断言、门级仿真、电源感知仿真与板级 电流/时序测量。断言通过也不代表功耗达标，功耗与功能必须分别有证据。 </p>`,35)])])}const A=e(i,[["render",d]]);export{u as __pageData,A as default};
