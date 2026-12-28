import{_ as e,o as a,c as r,a6 as n}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"仲裁器与 QoS 调度：固定优先级、轮询、信用与令牌桶的 RTL 账","description":"四路 DMA 抢一个 DDR 端口，固定优先级下低优先级遥测在过载时拿到 0% 带宽，轻载时最大等待也可能差十倍。本文用 24000 拍排队仿真对比固定优先级、轮询与加权轮询，讲清指针更新、授权锁存、信用与令牌桶的 RTL 要点，并给出可证明的最坏等待上界。","frontmatter":{"title":"仲裁器与 QoS 调度：固定优先级、轮询、信用与令牌桶的 RTL 账","description":"四路 DMA 抢一个 DDR 端口，固定优先级下低优先级遥测在过载时拿到 0% 带宽，轻载时最大等待也可能差十倍。本文用 24000 拍排队仿真对比固定优先级、轮询与加权轮询，讲清指针更新、授权锁存、信用与令牌桶的 RTL 要点，并给出可证明的最坏等待上界。","outline":[2,3]},"headers":[],"relativePath":"fpga/02-hdl/arbiter-qos-scheduling-rtl.md","filePath":"fpga/02-hdl/arbiter-qos-scheduling-rtl.md","lastUpdated":1798321525000}'),d={name:"fpga/02-hdl/arbiter-qos-scheduling-rtl.md"};function o(i,t,s,l,p,u){return a(),r("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">FPGA · 02 HDL 与设计方法 · 总线仲裁与 QoS</div><h1>仲裁器与 QoS 调度：固定优先级、轮询、信用与令牌桶的 RTL 账</h1><p class="doc-lead">只要有两个主设备共用一个从端口，就会遇到仲裁：谁先拿授权、一次拿多久、拿不到要等多少拍、过载时谁被牺牲。固定优先级写起来最短，却可能在轻载时就让低优先级多等几十拍、过载时直接饿死；轮询看似公平，但高到达率源会积压；加权轮询能配比带宽，却要求权重与到达率匹配。本文把组合路径、指针更新、授权锁存与 QoS 机制算成 RTL 账，并用可运行的 24000 拍仿真量化三种策略的份额与等待。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-HDL-ARB</span><span class="chip">维度：总线仲裁、QoS 与 RTL 微架构</span><span class="chip">适用：Xilinx 7 Series / UltraScale+ 与 Intel Cyclone / Arria / Stratix / Agilex 的共享存储、AXI 互连与多通道调度</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-4-路-dma-抢一个-ddr-端口-遥测通道-3-秒没拿到授权" tabindex="-1">一、工程现场：4 路 DMA 抢一个 DDR 端口，遥测通道 3 秒没拿到授权 <a class="header-anchor" href="#一、工程现场-4-路-dma-抢一个-ddr-端口-遥测通道-3-秒没拿到授权" aria-label="Permalink to &quot;一、工程现场：4 路 DMA 抢一个 DDR 端口，遥测通道 3 秒没拿到授权&quot;">​</a></h2><p> 一块多通道采集板把四路 DMA 接到同一个 DDR 控制器端口：通道 0 视频采集，通道 1 波形缓存，通道 2 日志回写，通道 3 每秒一次的心跳遥测。最初用固定优先级，通道号越小优先级越高。单路测试都正常；整机跑满后遥测丢包、上位机显示“设备离线”，抓 ILA 才发现通道 3 在过载时连续几秒拿不到授权，日志通道也被长期压低。 </p><p> 即使把总负载降到 0.87，固定优先级下最低优先级通道的最大等待仍有 97 拍，而轮询只有 9 拍。问题不只是“过载才饿死”；只要高优先级源突发密集，低优先级请求就会被推到队尾。仲裁器不是“能出 grant 就行”，它要回答四个问题：同拍授权给谁（互斥）、有请求是否一定有授权（工作守恒）、长期份额如何分配（公平）、最坏等待能否给出上界（可证明的 QoS）。 </p><h2 id="二、四类策略-固定优先级、轮询、加权轮询与信用-令牌桶" tabindex="-1">二、四类策略：固定优先级、轮询、加权轮询与信用/令牌桶 <a class="header-anchor" href="#二、四类策略-固定优先级、轮询、加权轮询与信用-令牌桶" aria-label="Permalink to &quot;二、四类策略：固定优先级、轮询、加权轮询与信用/令牌桶&quot;">​</a></h2><p> 固定优先级给每个源固定顺序：高优先级只要请求就优先授权。它延迟最低、实现最省，但低优先级最坏等待只受高优持续请求约束，过载时可能零份额。轮询（Round-Robin）维护指针，上次授权后从下一个源开始扫描，保证有请求的源一轮内被服务；长期份额接近“有请求源均分”，但过载且到达率不同时高到达率源会持续积压。 </p><p> 加权轮询（WRR）让每个源每轮获得与权重成比例的授权次数：4:2:1:1 时理想份额为 50%、25%、12.5%、12.5%，适合已知带宽比例的场景；但权重是目标比例而非最低保障，某路到达率高于份额时队列仍会积压。信用（credit）与令牌桶从另一侧入手：只有持有信用或令牌才能发起，按周期补充、按传送量消耗，从源头限制突发并给缓冲区一个可证明的界。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 常见仲裁与 QoS 策略对照</caption><thead><tr><th>策略</th><th>决策机制</th><th>公平性</th><th>最坏等待</th><th>过载行为</th><th>实现成本</th></tr></thead><tbody><tr><td>固定优先级</td><td>按固定顺序选最高优先级的非空请求</td><td>无，低优先级可饿死</td><td>无上界（高优持续请求）</td><td>低优先级份额趋近 0</td><td>最低，几级优先编码</td></tr><tr><td>轮询 RR</td><td>从指针后找首个非空请求，授权后指针后移</td><td>有请求源均分授权机会</td><td>单拍约 (N−1) 拍；含突发乘突发长度</td><td>高到达率源积压，份额近似均分</td><td>低，掩码 + 优先编码 + 指针</td></tr><tr><td>加权轮询 WRR</td><td>每源每轮 w<sub>i</sub> 次预算，用尽后移指针</td><td>按权重比例分配授权机会</td><td>约 Σ<sub>j≠i</sub> w<sub>j</sub> 拍（忽略突发与空跳）</td><td>超过权重份额的源积压</td><td>中，每源预算/信用计数</td></tr><tr><td>信用 / 令牌桶</td><td>持有信用/令牌才可发起；按周期补充、按量消耗</td><td>由参数显式定义上下界</td><td>由信用数 × 单次授权上限决定</td><td>过载被削峰在入口，队列有界</td><td>中高，逐源计数器与反压</td></tr></tbody></table></div><div class="callout key"><div class="callout-title">“公平”不等于“低延迟”，份额也不等于等待</div><p> 轮询在过载时能给每个有请求的源近似均等的授权份额，却挡不住高到达率源的队列越积越深；加权轮询能按比例分配带宽，却会让低权重源在轻载时也多等几十拍。选仲裁策略前先把目标写成两条独立指标：长期份额（公平）与最大/平均等待（延迟），再决定是否需要信用或反压兜底。 </p></div><h2 id="三、从组合-grant-到可综合-rtl-指针、锁存与流水" tabindex="-1">三、从组合 grant 到可综合 RTL：指针、锁存与流水 <a class="header-anchor" href="#三、从组合-grant-到可综合-rtl-指针、锁存与流水" aria-label="Permalink to &quot;三、从组合 grant 到可综合 RTL：指针、锁存与流水&quot;">​</a></h2><p> 轮询仲裁器的组合核心是“掩码 + 优先编码”：屏蔽指针及以下的请求，先在指针之上找最低位 1；若没有，再回绕到全部请求里找最低位 1。该结构可在一拍内完成，但优先级编码器延迟随源数增长，N 较大时要拆成树或分组两级仲裁。更关键的是授权状态机：grant 一旦发出，必须在握手完成前保持稳定；授权单位若是多拍突发，指针也应在突发最后一拍结束后再后移。 </p><p> 单拍授权时，grant 可作为组合输出，在 ready 有效同拍完成握手，指针在时钟沿更新；下游可能反压时，授权应锁存为寄存器输出，直到 valid 与 ready 同时为高才释放。多拍突发增加锁存器保存当前授权源与剩余拍数，新一轮仲裁只在突发结束或空闲时发生；加权轮询还要保存每源剩余预算，整轮无人可服务时统一重装。把组合仲裁接成“ready 决定 grant、grant 又决定 ready”的环路，是时序违例与协议违规的常见根源；加一级输出寄存器通常能切断环路，代价是多一拍延迟。 </p><pre><code>// 轮询（单拍授权）伪代码：先掩码、再回绕
masked = req AND (指针及以下位被屏蔽)        // 只保留指针之后（不含指针）的请求
grant  = 有(masked) ? 最低位1(masked) : 最低位1(req)
next_ptr = grant 的索引 + 1                  // 指针只在授权真正完成时更新

// 多拍突发与可综合约束
1) 授权一旦置起，在握手完成前不得改授或撤销
2) 指针、WRR 预算只在突发最后一拍或空闲仲裁时更新
3) 组合仲裁输出建议加寄存器，切断 ready → grant → ready 环路
4) grant 采用 one-hot 编码，便于断言“至多一个授权”</code></pre><h2 id="四、可运行-demo-24000-拍里三种策略的份额与等待" tabindex="-1">四、可运行 Demo：24000 拍里三种策略的份额与等待 <a class="header-anchor" href="#四、可运行-demo-24000-拍里三种策略的份额与等待" aria-label="Permalink to &quot;四、可运行 Demo：24000 拍里三种策略的份额与等待&quot;">​</a></h2><p> 下面的 Python 脚本用确定性伪随机到达流模拟 4 个源争用一个服务口：每拍各源按概率产生待服务单元，按策略选一个源服务，统计预热 4000 拍后的服务份额、最大等待与平均等待。场景 A 总负载 0.87，场景 B 为 1.15；策略含固定优先级、轮询与按 4:2:1:1 的加权轮询。脚本只依赖标准库，可改参数复算。 </p><pre><code># arbiter_qos_demo.py —— 固定优先级 / 轮询 / 加权轮询的排队仿真（确定性伪随机）
from collections import deque

SRC = 4
CYCLES = 24000
WARM = 4000

def lcg(seed):
    x = seed
    while True:
        x = (1103515245 * x + 12345) &amp; 0x7FFFFFFF
        yield (x &gt;&gt; 8) / float(1 &lt;&lt; 23)

def simulate(policy, weights, probs, seed=20261226):
    rng = lcg(seed)
    queues = [deque() for _ in range(SRC)]
    wait = [[] for _ in range(SRC)]
    served = [0] * SRC
    ptr = 0
    budget = list(weights)
    for t in range(CYCLES):
        for i in range(SRC):
            if next(rng) &lt; probs[i]:
                queues[i].append(t)
        if policy == &quot;fixed&quot;:
            order = range(SRC)
        elif policy == &quot;rr&quot;:
            order = [(ptr + k) % SRC for k in range(SRC)]
        else:
            order = [(ptr + k) % SRC for k in range(SRC)]
        pick = None
        if policy == &quot;wrr&quot;:
            # 从 ptr 起找第一个仍有预算且非空的队列；整轮无人可服务则重置预算
            for k in range(SRC):
                i = (ptr + k) % SRC
                if budget[i] &gt; 0 and queues[i]:
                    pick = i
                    break
            if pick is None and sum(budget) &lt; sum(weights):
                budget = list(weights)
                for k in range(SRC):
                    i = (ptr + k) % SRC
                    if queues[i]:
                        pick = i
                        break
        else:
            for i in order:
                if queues[i]:
                    pick = i
                    break
        if pick is not None:
            arrival = queues[pick].popleft()
            if t &gt;= WARM:
                wait[pick].append(t - arrival)
                served[pick] += 1
            if policy == &quot;rr&quot;:
                ptr = (pick + 1) % SRC
            elif policy == &quot;wrr&quot;:
                budget[pick] -= 1
                if budget[pick] == 0:
                    ptr = (pick + 1) % SRC
    total = max(1, sum(served))
    return served, wait, total

def report(title, probs):
    print(f&quot;== {title}：到达率 {probs}，总负载 {sum(probs):.2f} ==&quot;)
    for policy, weights, label in [(&quot;fixed&quot;, [1, 1, 1, 1], &quot;固定优先级&quot;),
                                   (&quot;rr&quot;, [1, 1, 1, 1], &quot;轮询 RR&quot;),
                                   (&quot;wrr&quot;, [4, 2, 1, 1], &quot;加权 WRR 4:2:1:1&quot;)]:
        served, wait, total = simulate(policy, weights, probs)
        shares = &quot; &quot;.join(f&quot;{s/total*100:4.1f}%&quot; for s in served)
        maxw = &quot; &quot;.join(f&quot;{max(w) if w else 0:5d}&quot; for w in wait)
        avgw = &quot; &quot;.join(f&quot;{(sum(w)/len(w)) if w else 0:5.1f}&quot; for w in wait)
        print(f&quot;{label:12s} 份额[{shares}] 最大等待(拍)[{maxw}] 平均等待[{avgw}]&quot;)

report(&quot;场景 A 轻载&quot;, [0.30, 0.25, 0.20, 0.12])
report(&quot;场景 B 过载&quot;, [0.45, 0.35, 0.22, 0.13])
print(&quot;说明：份额为 WARM 之后的服务次数占比；等待从到达拍算到被服务拍。&quot;)</code></pre><p> 在本机用 Python 3 运行，输出如下： </p><pre><code>== 场景 A 轻载：到达率 [0.3, 0.25, 0.2, 0.12]，总负载 0.87 ==
固定优先级        份额[34.6% 28.7% 23.0% 13.8%] 最大等待(拍)[    0     7    25    97] 平均等待[  0.0   0.7   2.8  10.2]
轮询 RR        份额[34.6% 28.6% 23.0% 13.8%] 最大等待(拍)[   34    33    22     9] 平均等待[  3.1   2.2   1.8   1.0]
加权 WRR 4:2:1:1 份额[34.6% 28.7% 23.0% 13.8%] 最大等待(拍)[    8    29    58    28] 平均等待[  0.4   1.9   5.4   2.4]
== 场景 B 过载：到达率 [0.45, 0.35, 0.22, 0.13]，总负载 1.15 ==
固定优先级        份额[45.2% 34.9% 19.9%  0.0%] 最大等待(拍)[    0    19  2401     0] 平均等待[  0.0   2.3 1305.1   0.0]
轮询 RR        份额[32.6% 32.6% 21.9% 12.9%] 最大等待(拍)[ 6707  1557    29    13] 平均等待[3919.6 909.9   4.4   2.1]
加权 WRR 4:2:1:1 份额[45.2% 28.0% 14.0% 12.8%] 最大等待(拍)[   38  4807  8596   143] 平均等待[  4.4 2787.1 5137.3  37.0]
说明：份额为 WARM 之后的服务次数占比；等待从到达拍算到被服务拍。</code></pre><p> 场景 A 的份额在各策略下几乎一致（约 34.6%、28.7%、23.0%、13.8%），因为总负载小于 1，差别全在等待上。固定优先级下源 3 最大等待 97 拍、平均 10.2 拍，轮询压到最大 9 拍、平均 1.0 拍；加权轮询轻载未触及配额，但低权重的源 2 最大等待 58 拍、源 3 为 28 拍。轻载下突发碰撞的排队延迟仍由优先级结构决定。 </p><p> 场景 B 把负载加到 1.15，差异立刻拉开。固定优先级下源 3 份额 0.0%、源 2 仅 19.9%，源 2 平均等待 1305 拍；轮询授权机会大致均分（32.6%、32.6%、21.9%、12.9%），但到达率 0.45 的源 0 持续积压，最大等待 6707 拍；加权轮询按 4:2:1:1 给出 45.2%、28.0%、14.0%、12.8% 的份额，但源 1（到达 0.35 大于份额 0.25）与源 2（到达 0.22 大于 0.125）仍在积压，最大等待 4807 与 8596 拍。按 200 MHz 折算，8596 拍约 43 微秒。任何策略都不能在过载时满足所有到达率：要么入口准入/反压，要么按实际到达率配权重。 </p><h2 id="五、把最坏等待变成可验证的上界-信用、令牌桶与组合策略" tabindex="-1">五、把最坏等待变成可验证的上界：信用、令牌桶与组合策略 <a class="header-anchor" href="#五、把最坏等待变成可验证的上界-信用、令牌桶与组合策略" aria-label="Permalink to &quot;五、把最坏等待变成可验证的上界：信用、令牌桶与组合策略&quot;">​</a></h2><p> 若系统需要“最坏等待不超过 X 拍”的硬指标，单靠 WRR 的空跳、突发与队列深度不够，通常要叠加信用或令牌桶。在单拍粒度、每轮每源最多 w<sub>i</sub> 次授权的 WRR 中，源 i 最坏要等其余源用完本轮预算，约 Σ<sub>j≠i</sub> w<sub>j</sub> 拍；若一次授权发送 B 拍突发，则再乘 B，并加上当前突发尾部。轮询单拍上界约 (N−1) 拍；信用机制让每源最多持有 C<sub>i</sub> 个未完成单元，入口无信用时拉低 ready，队列深度被限制在信用与在途数内，最坏等待由信用数 × 单次授权上限与轮询周期决定。 </p><p> 令牌桶控制长期速率与突发：桶以速率 r 补充令牌、容量 b，发送一个单元消耗一个令牌，空闲时最多攒 b 个。它常放在仲裁器之前做整形，或与 WRR 组合成“每类有保底权重、超额部分按令牌桶限速”。低延迟关键的握手或遥测流可用严格优先级或预留带宽保护，但须限制最大突发。工程上把“权重、信用、令牌桶速率与突发、单次授权长度、入口总容量”写在同一张 QoS 配置表里，并用断言或压力测试证明最坏等待不超界。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 按 QoS 目标选择机制与参数</caption><thead><tr><th>QoS 目标</th><th>推荐机制</th><th>关键参数</th><th>代价与前提</th></tr></thead><tbody><tr><td>低延迟流优先，其余可等</td><td>严格优先级 + 最大突发限制</td><td>突发上限、入口队列深度</td><td>其余流可能被压缩；需准入控制</td></tr><tr><td>多流按比例分享带宽</td><td>加权轮询 WRR</td><td>权重 w<sub>i</sub> 与单次授权长度</td><td>权重需匹配到达率；过载仍积压</td></tr><tr><td>有界队列、防压爆缓冲</td><td>信用 / 令牌桶 + 反压</td><td>信用 C<sub>i</sub>、速率 r、突发 b</td><td>入口需 ready/valid 或暂停；参数与缓冲匹配</td></tr><tr><td>最坏等待可证明</td><td>信用/轮询 + 固定授权长度 + 形式断言</td><td>Σw、B、C<sub>i</sub>、N</td><td>假设显式：不空跳、不丢授权、无组合环</td></tr></tbody></table></div><h2 id="六、失效反例-指针每拍更新、组合环、失信与权重错配" tabindex="-1">六、失效反例：指针每拍更新、组合环、失信与权重错配 <a class="header-anchor" href="#六、失效反例-指针每拍更新、组合环、失信与权重错配" aria-label="Permalink to &quot;六、失效反例：指针每拍更新、组合环、失信与权重错配&quot;">​</a></h2><p><strong>反例一：轮询指针每拍后移，而不是授权完成后再移。</strong>某设计在 always_ff 里无条件执行“指针加一”，不管是否授权、是否握手完成。下游反压时请求等了 3 拍，指针却转了三圈，恢复授权时轮到的源与预期错位；多拍突发中同一源还会被“轮空”。修正为指针只在“grant 且握手完成”的时钟沿更新，突发期间保持指针与授权源不变，并用断言检查授权序列。 </p><p><strong>反例二：组合 grant 与 ready 成环，靠降频“能跑”。</strong>从设备 ready 由 grant 组合产生，仲裁器又用 ready 参与 grant 选择，路径串成 ready→grant→ready 环；报告出现组合环告警，降到 80 MHz 才收敛，而协议要求 200 MHz 每拍完成握手。修正为仲裁输出寄存一拍，或把 ready 提前一拍独立计算；代价是多 1 拍延迟，但切断了环。协议上 VALID 一旦置起，握手前必须保持稳定，中途改授直接违规。 </p><p><strong>反例三：信用只扣不还，或授权了却没等到 ready。</strong>信用机制中，发起请求时扣信用，正常应在接收端接受该单元后归还；某设计在 grant 有效时就归还，反压期间同一份信用被重复使用，队列深度突破设计上界；另一设计在 grant 了但下游未 ready 时仍扣信用，恢复后吞吐上不去。正确做法是扣减与归还一一配对并覆盖取消与复位，用形式断言证明信用计数始终在 [0, C<sub>i</sub>] 内且完成后守恒。 </p><p><strong>反例四：权重照抄文档，不看实际到达率与读写切换。</strong>权重 4:2:1:1 在合成流量下需要 50% 带宽，但共享端口还要承受 DDR 读写切换、刷新与命令开销，实际可用于数据的有效带宽只有标称的 60%–70%；按标称带宽配权重后，所有源都在过载边缘。修正时先测出端口的可持续有效带宽，再按“有效带宽 × 目标比例”配权重与信用，并为刷新、换向与协议开销留 20% 以上余量；DDR 侧带宽账可对照<a href="/fpga/01-foundation/memory-interface-basics.html">外部存储接口基础</a>。 </p><h2 id="七、工程落地与验收" tabindex="-1">七、工程落地与验收 <a class="header-anchor" href="#七、工程落地与验收" aria-label="Permalink to &quot;七、工程落地与验收&quot;">​</a></h2><p> 仲裁器的验证应覆盖功能、协议、公平与最坏情况。随机流量下每个授权必须对应非空请求；授权在握手完成前保持稳定、突发中途不改授、复位后指针与信用回到确定值；用饱和流量、突发流量与反复反压扫描统计份额、最大等待与队列深度，并与表 2 上界核对。形式验证证明互斥、工作守恒、授权稳定与信用守恒；仿真与实测验证参数、空跳行为与延迟；综合后检查优先编码树或反馈环是否成为关键路径。AXI 互连的仲裁与 QoS 可对照<a href="/fpga/03-xilinx/ip-integrator-block-design.html">Vivado IP Integrator</a>与<a href="/fpga/02-hdl/axi-stream-packet-pipeline.html">AXI4-Stream 数据包流水线</a>。 </p><ol class="steps"><li><b>定流量模型与目标：</b>列出各源到达率、突发长度、最大授权长度、目标份额与最坏等待上限，区分轻载与过载。</li><li><b>选策略算上界：</b>按表 1、表 2 选型，写出 Σw、B、信用数、队列深度与带宽余量，确认过载降级策略。</li><li><b>写授权状态机：</b>明确空闲仲裁、突发锁定、握手完成、指针/预算更新条件；评估组合输出或寄存输出的延迟。</li><li><b>切断组合环并实现信用：</b>避免 ready 参与同拍 grant 再回馈 ready；信用扣减与归还一一配对，覆盖取消、复位与反压，无信用时入口 ready 拉低。</li><li><b>写断言并跑压力：</b>断言互斥（one-hot0）、授权必有请求、授权稳定、指针与预算更新、信用守恒；用轻载、过载、突发、背靠背、长反压与复位注入统计份额、等待与队列深度。</li><li><b>核对实现与时序：</b>综合后检查仲裁路径延迟、组合环或锁存器，确认在目标频率与最坏 PVT 下收敛。</li></ol><div class="table-wrap"><table class="data"><caption>表 3 · 仲裁器与 QoS 验收项</caption><thead><tr><th>验收项</th><th>检查方法</th><th>通过判据</th></tr></thead><tbody><tr><td>互斥与工作守恒</td><td>断言 + 随机流量</td><td>每拍至多一个授权；有请求且下游可接收时必有授权</td></tr><tr><td>握手与稳定性</td><td>反压注入 + 协议断言</td><td>授权握手前不变；VALID/ready 语义不被破坏</td></tr><tr><td>公平与份额</td><td>饱和流量 + 统计</td><td>RR 份额接近均分；WRR 份额与权重一致</td></tr><tr><td>最坏等待</td><td>突发扫描 + 上界公式</td><td>最大等待不超声明上界；过载进入约定降级</td></tr><tr><td>信用与实现</td><td>形式守恒 + 实现报告</td><td>计数在范围内且扣还配对；无组合环，时序收敛</td></tr></tbody></table></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] ARM, <em>AMBA AXI Protocol Specification</em> (ARM IHI 0022)</strong>：VALID/READY 握手、VALID 保持稳定、突发与多主互连规则；版本以所用规范为准。</li><li><strong>[A] AMD/Xilinx, <em>Vivado AXI Reference Guide</em> (UG1037)</strong>：AXI Interconnect 的仲裁、QoS、寄存器切片与带宽配置；不同 IP 版本实现不同。</li><li><strong>[B] W. J. Dally, B. Towles, <em>Principles and Practices of Interconnection Networks</em> (Morgan Kaufmann, 2004)</strong>：路由器仲裁、轮询/加权调度、信用流控与最坏延迟分析的系统参考。</li><li><strong>[C] J. L. Hennessy, D. A. Patterson, <em>Computer Architecture: A Quantitative Approach</em></strong>：公平性、QoS、排队与吞吐/延迟折中的通用视角；公式需按调度粒度推导。</li><li><strong>[D] 示例与可运行算例</strong>：Python 脚本用 24000 拍、4 个源、确定性伪随机到达、单元级服务模型模拟三种策略；未模拟 DDR 换向、刷新、多拍突发与真实 AXI 互连流水，输出不代表具体 IP 或板卡的实测性能。</li></ul><p> 本文的排队模型以“每拍服务一个单元、无服务开销、无空跳损失”为假设，最坏等待公式只给出数量级与近似上界；真实系统还有 DDR 读写切换、刷新、行缺失、寄存器切片、突发拆分与多级仲裁，延迟通常高于单元级仿真。权重、信用与令牌桶参数必须结合有效带宽、缓冲区深度、最大授权长度与到达率重新计算，并经压力测试、形式断言与上板实测确认；把仿真中的 0.0% 份额或 8596 拍等待直接当作某款 IP 的结论并不成立。 </p>`,36)])])}const b=e(d,[["render",o]]);export{h as __pageData,b as default};
