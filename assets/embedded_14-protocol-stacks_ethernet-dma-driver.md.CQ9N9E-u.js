import{_ as t,o as a,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const _=JSON.parse('{"title":"以太网 DMA 驱动：描述符环、Cache 一致性与中断合并","description":"拆开以太网 MAC 的 TX/RX 描述符环、OWN 位与回收，讲清 Cache clean/invalidate、内存屏障和 NAPI 中断合并，并用可运行模型复算 ring 容量与丢包。","frontmatter":{"title":"以太网 DMA 驱动：描述符环、Cache 一致性与中断合并","description":"拆开以太网 MAC 的 TX/RX 描述符环、OWN 位与回收，讲清 Cache clean/invalidate、内存屏障和 NAPI 中断合并，并用可运行模型复算 ring 容量与丢包。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/ethernet-dma-driver.md","filePath":"embedded/14-protocol-stacks/ethernet-dma-driver.md","lastUpdated":1798165895000}'),i={name:"embedded/14-protocol-stacks/ethernet-dma-driver.md"};function d(o,e,l,s,c,p){return a(),n("div",null,[...e[0]||(e[0]=[r(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · 以太网 DMA 驱动</div><h1>以太网 DMA 驱动：描述符环、Cache 一致性与中断合并</h1><p class="doc-lead"> 网卡驱动真正难的地方，是 CPU 与 DMA 同时改同一块内存时的所有权：描述符什么时候交给硬件、什么时候能拿回来， Cache 里读到的是不是旧值，一个中断到底该处理多少包。链路和 PHY 已经通了，驱动仍可能在满线小包下丢包、 在打开合并后延迟飙升、或偶发“描述符明明完成却没人回收”。本文从 ring 状态机与 Cache 行出发， 用可运行模型算清 ring 容量，再给出中断合并、NAPI 与验收方法。物理层前置见 <a href="/embedded/14-protocol-stacks/ethernet-phy-mac.html">PHY/MAC bring-up</a>。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-ETH-02</span><span class="chip">14 · 协议栈与接口</span><span class="chip">对象：以太网 MAC 驱动、DMA 与中断路径</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 一块千兆网卡在 ping 通之后，真正决定体验的是满线时的行为：64 字节小包以每秒 148.8 万包的速率到来， 而驱动每次中断若只能处理 64 个包，中断与调度稍有迟疑，RX ring 就满；若为了降 CPU 把合并窗口拉长， 同样的 ring 又会被瞬间填满。更隐蔽的是 Cache：DMA 已经写完帧，CPU 读描述符看到的却还是缓存里的旧状态， 于是“包在内存里，驱动却不知道”。这三件事——ring 容量、Cache 维护、中断与轮询——必须一起设计。 系统层面的 pbuf/sk_buff 与连接预算见 <a href="/embedded/04-engineering/network-stack.html">网络栈总览</a>， 本文只下钻到 MAC DMA 驱动这一层。 </p><div class="callout key"><div class="callout-title">一条 Ownership 规则</div><p> 描述符与缓冲只要交给 DMA，CPU 就不能读写其内容，直到硬件把所有权交回；每次所有权切换前后都要有正确的 <strong>写屏障、读屏障与 Cache 维护</strong>。驱动的绝大多数“偶发”问题，最后都能归到某条路径上有人提前碰了 DMA 拥有的内存，或忘了把 CPU 写的内容刷到内存。 </p></div><h2 id="描述符环-cpu-与-dma-的共同状态机" tabindex="-1">描述符环：CPU 与 DMA 的共同状态机 <a class="header-anchor" href="#描述符环-cpu-与-dma-的共同状态机" aria-label="Permalink to &quot;描述符环：CPU 与 DMA 的共同状态机&quot;">​</a></h2><p> RX 方向，CPU 先分配空缓冲、写好描述符并把所有权交给 MAC，MAC 收到帧后直接 DMA 写入缓冲、更新状态位并把所有权交回； 驱动在中断或轮询中回收完成描述符，把缓冲交给协议栈，然后立刻补上新的空描述符。TX 方向反过来：CPU 填好数据与描述符， 交给 MAC 发送，MAC 在发送完成后把状态写回并归还描述符，驱动据此释放缓冲和唤醒发送队列。每个描述符在任一时刻只能属于 一方，这就是 ownership 的全部含义。 </p><p> 环形数组里通常用两个指针：CPU 维护的尾指针（下一个可填/可收的位置）与硬件维护的头指针，或者硬件回写的生产者/消费者索引。 “空”与“满”必须能区分：常见做法是保留一个空槽，让 <code>head == tail</code> 只表示空；如果用“填到等于尾”来判满，或回收时 用 <code>&gt;=</code> 多走一格，就会在 ring 绕回时随机错位。TX ring 满时驱动应停止上层发送队列；RX ring 空时没有可写回的空缓冲， MAC 只能丢帧并计数——<strong>RX 的“满”是丢包，TX 的“满”是背压</strong>，两者的处置完全不同。 </p><p> 描述符环本身也是 DMA 共享内存。它通常很小（64–1024 项），却会被硬件每包读取与回写，所以比数据缓冲更敏感： 既要保证 Cache 可见性，又要保证 CPU 与硬件看到的指针推进顺序一致。Linux 驱动里使用 <code>dma_alloc_coherent()</code> 或 <code>dma_map_single()</code> 配合 <code>dma_wmb()</code>/<code>dma_rmb()</code>，而不是对普通 <code>kmalloc</code> 内存 直接写指针；“用了 DMA API”与“真正用了正确的 DMA API”仍有差别，分配方向、同步范围和释放路径都要一致。 </p><h2 id="描述符里到底有什么-own-位与分段语义" tabindex="-1">描述符里到底有什么：OWN 位与分段语义 <a class="header-anchor" href="#描述符里到底有什么-own-位与分段语义" aria-label="Permalink to &quot;描述符里到底有什么：OWN 位与分段语义&quot;">​</a></h2><p> 不同 MAC 的描述符布局差异很大：STM32 的 DMA 描述符、NXP ENET 的 legacy/enhanced 描述符、TI CPSW 的 CPPI 描述符在字段顺序、 位含义与对齐要求上都不一样，位偏移必须来自所用 SoC 参考手册或官方头文件，不能跨芯片照抄。但它们要表达的信息是共通的： 缓冲地址、本段长度、所有权位、帧起止标记、错误状态、校验和或时间戳等卸载结果。下面用“功能字段”说明，而不是给出某个厂商的 逐位定义；表里的“写错后的现象”是定位方向，不是硬件保证。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 以太网 DMA 描述符的功能字段与常见错误（布局、对齐、位定义以具体 MAC 手册为准；适用于 TX/RX 通用概念）</caption><thead><tr><th>字段/标志</th><th>作用</th><th>写错或漏掉的典型现象</th><th>核对方式</th></tr></thead><tbody><tr><td>缓冲地址</td><td>DMA 读/写帧数据的物理地址</td><td>写虚拟地址、未做 IOMMU/映射、地址不对齐 → 个包正常、大包或高地址时错</td><td>对照 DMA 映射返回值与手册对齐要求</td></tr><tr><td>长度 / 多段</td><td>单描述符长度；一帧跨多个描述符时需首/尾标志</td><td>整帧被截断、短包被拼成巨帧、接收缓冲溢出</td><td>抓包看帧长；对照 MAC 的 buffer 大小与 BD 长度</td></tr><tr><td>OWN / 归属位</td><td>标识描述符当前属于 CPU 还是 DMA</td><td>CPU 提前改正在 DMA 使用的描述符，或忘了交所有权 → 丢包、重复包、卡死</td><td>导出 ring 与硬件索引，在停流时对照</td></tr><tr><td>首/尾与完成标志</td><td>标记帧边界；标识 DMA 已回写</td><td>帧起点错位、只回收半个帧、TX 队列不回收</td><td>看状态位是否按序出现，勿把“有中断”等同于“已完成”</td></tr><tr><td>错误状态</td><td>CRC、对齐、FIFO 溢出、长度错、描述符不可用</td><td>上层只看到丢包，错误被静默忽略</td><td>把状态位映射到驱动计数，并打印变化速率</td></tr><tr><td>卸载结果</td><td>校验和、VLAN、时间戳、汇聚信息</td><td>开启 offload 而协议栈重复校验/插入 VLAN，出现“校验和正确但被丢”</td><td>打印 flags；对照协议栈配置与抓包字段</td></tr></tbody></table></div><p> 一个常见的性能陷阱是“一帧一个描述符、一帧一次中断、一帧一次回收”。功能上没问题，但在千兆小包下，每次中断加调度的 固定开销就会成为上限。反过来，多段描述符也不能随意堆叠：如果首/尾标志与长度不一致，硬件可能把两个包当成一个巨帧， 或把一个包拆成两半交给协议栈。开启 scatter-gather 后要让驱动明确“一个帧的边界在哪里”，并把校验和失败、分段错误等 状态准确反馈给上层。 </p><p> 容量上先做一道算术。以太网帧的线路占用量要把前导码、帧间隔与 FCS 算进去：最小帧 64 字节（含 FCS）加上 8 字节前导码/SFD 和 12 字节帧间隔，共 84 字节，在 1 Gbit/s 下每秒约 148.8 万包，平均每 0.672 µs 来到一个；256 字节载荷的帧线路占用约 294 字节，每秒约 42.5 万包。ring 的项数并不直接等于吞吐，它决定的是“在 CPU 来不及回收的这段时间里，能吸收多少包”。 </p><pre><code>线速包间隔与 ring 排空时间（以太网，含 8 B 前导码/SFD 与 12 B 帧间隔；1 Gbit/s）：
64 B 帧（含 4 B FCS）：线路上 64 + 8 + 12 = 84 B = 672 bit
  pps = 1e9 / 672 = 1,488,095 包/秒；间隔 0.672 us
  64 项 ring 被填满只需 64 × 0.672 = 43.0 us
256 B 载荷：8 + 12 + 14 + 4 + 256 = 294 B = 2,352 bit
  pps = 425,170 包/秒；间隔 2.352 us；64 项 = 150.5 us
1500 B 载荷：8 + 12 + 14 + 4 + 1500 = 1,538 B = 12,304 bit
  pps = 81,274 包/秒；间隔 12.3 us；64 项 = 788 us

结论：同样的 64 项 ring，小包下只有 43 us 的缓冲，大包下有 788 us。
      “千兆跑大包没问题”不能证明 ring 和中断合并配置正确。
</code></pre><h2 id="cache-一致性-clean、invalidate-与共享缓存行" tabindex="-1">Cache 一致性：clean、invalidate 与共享缓存行 <a class="header-anchor" href="#cache-一致性-clean、invalidate-与共享缓存行" aria-label="Permalink to &quot;Cache 一致性：clean、invalidate 与共享缓存行&quot;">​</a></h2><p> 如果 SoC 的 DMA 不监听 CPU Cache（非一致性平台），CPU 写的数据可能还在 Cache 里，DMA 读到的内存是旧值；DMA 写的帧在内存里， CPU 读到的却可能是 Cache 中的旧行。于是 TX 要“先 clean 再交所有权”，RX 要“先收完、再 invalidate、再读数据”。 方向不同，维护动作也不同：clean 是把 Cache 中的脏数据写回内存，invalidate 是把 Cache 行标记为无效以便下次从内存重新读； 把 clean 与 invalidate 用反，轻则多一次拷贝，重则在共享行上把相邻数据丢掉。 </p><p> 共享 Cache 行是比“忘刷 Cache”更隐蔽的问题。假设 D-Cache 行 64 字节，驱动把一块 60 字节的 RX 缓冲与一个计数器变量放在同一行； DMA 收帧后 CPU 对这行做 invalidate，再读计数器时就会把 CPU 刚写入但尚未回写的东西一并丢掉。正确做法是让 DMA 缓冲按 Cache 行 对齐并留出 padding，或把描述符与缓冲放在非 Cacheable/一致性内存中；使用 Linux DMA API 时，映射范围必须覆盖整个 Cache 行， 且 unmapped 之后 CPU 才能访问。MBED/裸机平台则要查 MPU/Cache 配置，或在映射时把 DMA 区域设为 non-cacheable。 </p><pre><code>Cache 行与帧边界的算术（D-Cache 行 64 B，条件示例）：
  60 B 的最小帧：若缓冲起始地址未按 64 B 对齐，就会跨 2 个 Cache 行
  1518 B 的帧：通常跨 24–25 个 Cache 行
  若逐帧对每个行执行 clean/invalidate，1 Gbit/s 大包约 8.1 万帧/秒 × 24 行 ≈ 195 万行/秒
  这说明维护本身有成本：能按整块 ring 批量处理、或用一致性内存的，不要把 Cache 维护做成逐帧逐行的负担

  另外：RX 缓冲若与驱动变量共享一个 Cache 行，invalidate 该行会丢掉 CPU 对该变量的修改。
  方案：DMA 缓冲按行对齐并填充；描述符环放 dma_alloc_coherent / 非 Cacheable 内存；映射范围覆盖整行。
</code></pre><p> 内存屏障与 Cache 维护是两件事。RX 回收时，硬件先把帧写进内存、再更新描述符的完成位；CPU 需要保证“先看到完成位，再读帧数据”， 所以状态检查前用读屏障（如 <code>dma_rmb()</code>），而不是只靠 <code>volatile</code>。TX 方向，CPU 先写描述符内容与长度，最后写 OWN 并 敲 doorbell，中间必须有写屏障（如 <code>dma_wmb()</code>），否则编译器和弱内存序 CPU 都可能让 doorbell 先于内容到达硬件。 对 ARM 平台还要理解 shareability 与 barrier 的范围；具体选型依据 Arm 架构参考手册与所用内核的 DMA API 实现，而不是在代码里 到处插入全量屏障。 </p><pre><code>/* 伪代码：TX 填充与回收的所有权顺序；DMA API 以 Linux 为例 */
desc-&gt;buf   = dma_map_single(dev, skb-&gt;data, len, DMA_TO_DEVICE);
desc-&gt;len   = len;
desc-&gt;flags = TX_FIRST | TX_LAST;      /* 一帧跨多个描述符时用 FD/LS */
dma_wmb();                             /* 先写好描述符内容，再交所有权 */
WRITE_ONCE(desc-&gt;own, DMA_OWN);
writel(tx_tail, &amp;dma-&gt;tx_tail);        /* doorbell 必须排在 own 之后 */

/* NAPI poll 中回收已完成描述符 */
if (READ_ONCE(desc-&gt;own) == CPU_OWN) {
    dma_rmb();
    dma_unmap_single(dev, desc-&gt;buf, desc-&gt;len, DMA_TO_DEVICE);
    /* 这里才能读取状态、释放 skb、把描述符还给发送队列 */
}</code></pre><h2 id="中断合并与-napi-用延迟换中断次数" tabindex="-1">中断合并与 NAPI：用延迟换中断次数 <a class="header-anchor" href="#中断合并与-napi-用延迟换中断次数" aria-label="Permalink to &quot;中断合并与 NAPI：用延迟换中断次数&quot;">​</a></h2><p> 在 1 Gbit/s 小包下，如果每个包一次中断，就是每秒约 149 万次中断；即使每次中断只有 1 µs 的固定成本，也足以把 CPU 吃光。 中断合并（interrupt coalescing）把“收到 N 个包”或“经过 T 时间”作为一次中断的条件，减少中断次数；NAPI 则进一步把一次中断 变成一批轮询，用预算控制每次处理多少包。二者解决的问题不同：合并在硬件/控制器侧减少打扰，NAPI 在软件侧保证一次进入后 能批处理，同时不把某个连接饿死。参数要围绕 ring 容量一起定，而不是照抄别人的默认值。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 中断合并与轮询策略的取舍（延迟与 CPU 数值是量级判断，需以目标平台实测；默认值随控制器与内核而变）</caption><thead><tr><th>策略</th><th>机制</th><th>收益</th><th>代价/适用边界</th></tr></thead><tbody><tr><td>每包中断</td><td>每收一帧触发一次硬中断</td><td>实现最简单，单包延迟最低</td><td>高 pps 下中断风暴；只适合极低流量控制通道</td></tr><tr><td>计数合并</td><td>累计 N 帧或再等 T 后才中断；低流量靠定时器兜底</td><td>中断次数与 CPU 占用显著下降</td><td>轻载时延迟受定时器限制；N 过大需要更深 ring</td></tr><tr><td>定时合并</td><td>自首帧起经过 T 触发一次中断</td><td>延迟上界可预期，适合周期性流量</td><td>T 期间到达的包全压在 ring；T×pps 必须小于 ring 余量</td></tr><tr><td>NAPI 批量轮询</td><td>硬中断只做调度，poll 按预算收包；TX 完成也在此回收</td><td>摊薄中断/调度成本，TX/RX 资源有界</td><td>预算过大增加单连接延迟；预算太小会频繁重调度；需避免长期饿死</td></tr><tr><td>忙轮询 / 专用核</td><td>持续 poll，不经中断</td><td>低抖动、低延迟</td><td>消耗 CPU 核、功耗高；不适合电池或一般 MCU</td></tr></tbody></table></div><p> NAPI 的典型路径是：硬中断里屏蔽该设备中断并 <code>napi_schedule()</code>，软中断上下文用预算（Linux 中 NAPI poll 的常见权重是 64， 可按需调整）批量收包，预算用完后重新调度，处理完再重新开中断。TX 完成回收、错误恢复也放进同一个 poll，而不是在中断里释放 skb 或唤醒阻塞路径。对 MCU 上的 lwIP，类似的做法是中断只置标志或发信号，由高优先级网络线程调用 <code>ethernetif_input()</code>； 不要在 ISR 里直接跑 <code>tcpip_input()</code> 或做阻塞分配。中断合并与这种“ISR 只通知”的分工是配套的：合并减少通知次数， 线程化处理避免长时间关中断。 </p><p> 一个容易忽略的约束是：合并窗口里的包全部要留在 RX ring 中。设线速到达率为 λ、合并触发的最坏时间为 T_trigger、 中断响应与调度延迟为 T_lat，则“到第一个包开始被消费之前”至少需要 <code>ceil(λ × (T_trigger + T_lat))</code> 项 ring 余量。 如果开始消费后的服务速率还低于 λ，任何有限 ring 最终都会满，这时应减少合并、提高处理能力或降压，而不是继续加大 ring。 下面用可运行模型验证这条估算：在 1 Gbit/s、256 B 载荷、每包处理 1 µs 的条件下，改变 ring 与合并参数，观察丢包与等待时间。 </p><h2 id="可运行-demo-64-项-rx-ring-在不同合并参数下的丢包" tabindex="-1">可运行 Demo：64 项 RX ring 在不同合并参数下的丢包 <a class="header-anchor" href="#可运行-demo-64-项-rx-ring-在不同合并参数下的丢包" aria-label="Permalink to &quot;可运行 Demo：64 项 RX ring 在不同合并参数下的丢包&quot;">​</a></h2><p> 场景：一颗千兆 MAC 以固定速率收到 256 B 载荷帧（线路占用 294 B），RX ring 初始 64 项，CPU 每包服务 1 µs， 硬件支持“收满 N 包”或“距首包超过 T µs”触发中断，中断进入与轮询启动有固定延迟。脚本按 0.05 µs 离散步长模拟 20 ms， 记录到达数、丢包、ring 峰值、中断次数、poll 次数与平均排队等待时间。这是教学模型，不是任何芯片的性能数据。 </p><pre><code>&quot;&quot;&quot;EMB-ETH-02 Demo: RX descriptor ring + interrupt coalescing model.
1 Gbit/s, 256-byte payload frames, discrete-time simulation at 0.05 us.
Run: python demo2_dma.py  (standard library only; illustrative model, not silicon)
&quot;&quot;&quot;
from collections import deque
import math

LINK_BPS = 1_000_000_000
# 8 preamble + 12 IFG + 14 Ethernet header + 4 FCS + 256 payload
FRAME_BITS = (8 + 12 + 14 + 4 + 256) * 8
INTERVAL_US = FRAME_BITS / LINK_BPS * 1_000_000.0   # 2.352 us
SERVICE_US = 1.0                                    # CPU cost per RX packet
SIM_US = 20_000.0
DT = 0.05


def simulate(ring_cap, coal_pkts, coal_us, irq_lat_us, budget=64):
    ring = deque()
    t = 0.0
    next_arr = 0.0
    arrived = drops = irqs = polls = 0
    max_ring = 0
    wait_sum = 0.0
    drained = 0

    coal_count = 0
    coal_first = None
    irq_pending = False
    irq_assert = 0.0
    service_active = False
    budget_left = 0
    next_service = 0.0

    while t &lt; SIM_US:
        while next_arr &lt;= t and next_arr &lt; SIM_US:
            arrived += 1
            if len(ring) &lt; ring_cap:
                ring.append(next_arr)
                max_ring = max(max_ring, len(ring))
            else:
                drops += 1
            coal_count += 1
            if coal_first is None:
                coal_first = next_arr
            if (not irq_pending
                    and (coal_count &gt;= coal_pkts
                         or (coal_us and t - coal_first &gt;= coal_us))):
                irq_pending = True
                irqs += 1
                irq_assert = t
            next_arr += INTERVAL_US

        if (coal_first is not None and not irq_pending and coal_us
                and t - coal_first &gt;= coal_us):
            irq_pending = True
            irqs += 1
            irq_assert = t

        if irq_pending and not service_active and t &gt;= irq_assert + irq_lat_us:
            irq_pending = False
            service_active = True
            budget_left = budget
            polls += 1
            next_service = t
            coal_count = 0
            coal_first = None

        if service_active and t &gt;= next_service:
            if ring:
                ts = ring.popleft()
                wait_sum += t - ts
                drained += 1
                budget_left -= 1
                next_service = t + SERVICE_US
            if budget_left == 0 and ring:
                budget_left = budget
                polls += 1
            if not ring and budget_left &gt; 0:
                service_active = False
            elif not ring:
                service_active = False
        t += DT

    mean_wait = wait_sum / drained if drained else 0.0
    return dict(cap=ring_cap, coal=coal_pkts, coal_us=coal_us, lat=irq_lat_us,
                arrived=arrived, drops=drops, max_ring=max_ring,
                irqs=irqs, polls=polls, mean_wait=mean_wait)


CASES = [
    (&quot;A immediate-IRQ&quot;, 64, 1, 0, 4),
    (&quot;B count 32/lat 20&quot;, 64, 32, 100, 20),
    (&quot;C count 64/lat 80&quot;, 64, 64, 200, 80),
    (&quot;D same as C, 2x ring&quot;, 128, 64, 200, 80),
]

print(&quot;frames/s = %.0f, interval = %.3f us, service = %.1f us&quot;
      % (1_000_000 / INTERVAL_US, INTERVAL_US, SERVICE_US))
print(&quot;%-22s %7s %7s %6s %7s %8s %7s %8s&quot;
      % (&quot;case&quot;, &quot;arrive&quot;, &quot;drops&quot;, &quot;maxR&quot;, &quot;IRQs&quot;, &quot;polls&quot;, &quot;avgWait&quot;, &quot;reserve&quot;))
for name, cap, cp, cu, lat in CASES:
    r = simulate(cap, cp, cu, lat)
    rate = 1_000_000 / INTERVAL_US
    trigger_us = min(cp * INTERVAL_US, cu if cu else 1e9)
    reserve = math.ceil(rate * (trigger_us + lat) / 1e6)
    print(&quot;%-22s %7d %7d %6d %7d %8d %6.1fus %8d&quot;
          % (name, r[&quot;arrived&quot;], r[&quot;drops&quot;], r[&quot;max_ring&quot;], r[&quot;irqs&quot;],
             r[&quot;polls&quot;], r[&quot;mean_wait&quot;], reserve))
print(&quot;reserve = ceil(rate * (trigger_us + irq_latency_us));&quot;)
print(&quot;trigger_us = min(coal_pkts * interval, coal_us) -- the ring must&quot;)
print(&quot;absorb arrivals until the first packet is drained, plus service margin.&quot;)
</code></pre><p> 运行：把代码保存为 <code>dma_ring_model.py</code>，执行 <code>python dma_ring_model.py</code>（Python 3.8+，仅标准库）。 实际输出如下，同一份脚本可复现： </p><pre><code>\uFEFFframes/s = 425170, interval = 2.352 us, service = 1.0 us
case                    arrive   drops   maxR    IRQs    polls avgWait  reserve
A immediate-IRQ           8504       0      2    4252     4251    2.5us        3
B count 32/lat 20         8504       0     40     212      213   27.9us       41
C count 64/lat 80         8504      34     64      87      172   66.5us       99
D same as C, 2x ring      8504       0     98      87      172   67.2us       99
reserve = ceil(rate * (trigger_us + irq_latency_us));
trigger_us = min(coal_pkts * interval, coal_us) -- the ring must
absorb arrivals until the first packet is drained, plus service margin.
</code></pre><p> 逐行读：A 方案每包中断、4 µs 响应，ring 峰值只有 2，没有丢包，但 20 ms 内产生了 4252 次中断，平均排队仅 2.5 µs； B 方案按 32 包合并、最长 100 µs、响应 20 µs，中断降到 212 次，ring 峰值 40，仍小于 64，平均等待升到 27.9 µs； C 方案按 64 包合并、响应 80 µs，估算至少需要 99 项，64 项 ring 只装了 64 个就满，丢了 34 个，平均等待 66.5 µs； D 只把 ring 加倍到 128 项，同样参数下不丢包，峰值 98，略接近估算的 99。这里没有“免费的午餐”：中断从 4252 降到 87， 代价是平均排队从 2.5 µs 升到 67 µs 左右。低延迟控制回路应选择小合并窗口并验证最坏中断延迟；吞吐型业务可以用更深 ring 换中断开销，但要接受排队延迟。 </p><p> 验证与边界：把 <code>CASES</code> 中的 <code>coal_pkts</code> 改大、或把 <code>irq_lat_us</code> 改到 200，观察 C 的丢包数量如何变化； 把 <code>ring_cap</code> 改为 256，观察估算的 reserve 不变而丢包消失。模型忽略 DMA 突发、描述符补回收的延迟、Cache 维护成本、 TX 路径、NAPI 预算耗尽后的重调度细节以及真实中断控制器开销；它验证的是“ring ≥ λ×(触发+响应)”这条容量逻辑与合并/延迟的 取舍，不是用来证明某颗 MAC 的吞吐上限。实际调参后必须用满线小包、混合包长与注入调度延迟的方式复测。 </p><h2 id="失效反例-完成位-看不见-根因是-cache-里的旧描述符" tabindex="-1">失效反例：完成位“看不见”，根因是 Cache 里的旧描述符 <a class="header-anchor" href="#失效反例-完成位-看不见-根因是-cache-里的旧描述符" aria-label="Permalink to &quot;失效反例：完成位“看不见”，根因是 Cache 里的旧描述符&quot;">​</a></h2><p> 一个 Cortex-M7 平台用普通可缓存 SRAM 放 RX/TX 描述符，驱动初始化后一切正常；运行一段时间后出现“收包停滞但 MAC 统计仍在涨”， 或 TX 偶发超时。中断计数在增长，驱动却在描述符里看不到完成位。用调试器直接看内存时状态是对的，从 CPU 代码里读却是旧的； 把描述符环改到非 Cacheable 区或对状态字做 invalidate 后问题消失——根因是 CPU 读到了 Cache 中的旧描述符，而 DMA 已经把新状态写回内存。 另一类是相反方向：CPU 写好描述符内容并置 OWN，但没有写屏障就敲 doorbell；编译器重排或总线缓冲导致硬件先看到所有权、后看到 buffer 地址， 于是发出随机数据或长度错误的帧。 </p><pre><code>现场日志示意（已脱敏，非某型号实测；仅说明计数形态）：
[  412.913] eth0: rx tail=0x1f hw_head=0x1f busy=0 irq=8461
[  412.914] eth0: rx_no_buffer=1024 rx_dropped=1024 rx_missed_errors=1024
[  480.220] eth0: tx timeout queue=0 tx_done=0 tx_irq=24401
[  480.221] eth0: tx desc[7].status(raw)=0x00000000; after cache invalidate=0x8000000f
判读：中断在涨、硬件仍收包但驱动分配不到空描述符 → 先查回收与 refill 路径；
      TX 的完成位只有在 invalidate 后才出现 → 先查描述符的 Cache 属性与维护点。
</code></pre><p> 排查顺序是：先停流量，导出硬件索引与驱动 tail，确认“CPU 看到的完成数”与“硬件写入的完成数”是否相差明显； 若差，优先用一致性内存做对照实验（不是直接把生产代码全改成 non-cacheable），再检查描述符环是否与数据缓冲共享 Cache 行、 是否只对数据缓冲做了 invalidate 而漏了状态字。对于“CPU 提前看到完成位”的反例，则要查屏障位置与 doorbell 的写入顺序， 必要时用逻辑分析仪观察总线写事务。修复后要在流量压力与注入中断延迟、CPU 抢占的条件下回归，并保留 ring 水位、refill 失败、 TX 超时与 Cache 错误计数作为长期观测项。 </p><p> 另一个常在 ring 绕回时出现的反例是“回收多走一格”：驱动以 <code>tail &gt;= head</code> 判断有没有完成项，绕回后把尚未完成的描述符当已完成回收， 表现为隔一段时间出现随机丢包、重复包或 TX 卡死。正确做法是用独立的 count 或保留一个空槽定义空/满，并让生产者、消费者索引只按模 ring 大小推进。 这类问题只读代码很难发现，需要在 ring 刚好绕回时打印 head/tail 并抓一份描述符快照，或写一个针对性的单元测试。 </p><h2 id="验收清单-怎样证明-dma-驱动在正常与异常下都对" tabindex="-1">验收清单：怎样证明 DMA 驱动在正常与异常下都对 <a class="header-anchor" href="#验收清单-怎样证明-dma-驱动在正常与异常下都对" aria-label="Permalink to &quot;验收清单：怎样证明 DMA 驱动在正常与异常下都对&quot;">​</a></h2><ol class="steps"><li><strong>映射属性</strong>：描述符环与数据缓冲的 DMA 映射方向、长度、Cache 属性正确；所有非一致性访问都经过 DMA API 或显式维护，映射范围覆盖整条 Cache 行。</li><li><strong>初始化顺序</strong>：先填满 RX 描述符并交所有权，再使能 MAC 接收与中断；TX 队列在 ring 为空时即可用，doorbell 在所有描述符写完后才敲。</li><li><strong>ring 边界</strong>：空/满判定与绕回正确；保留槽、索引更新、回收批量均有单元测试；在恰好从最后一项回到第 0 项时不断点验证。</li><li><strong>容量核算</strong>：按最大 pps、最长中断/调度延迟与合并窗口计算 RX ring 最低水位；按突发与 TX 完成延迟计算 TX ring；结果写进设计记录。</li><li><strong>满线压力</strong>：64 B、256 B、1500 B 与混合包长双向打流，记录丢包、pps、CPU、中断次数、ring 峰值和平均/最坏排队延迟。</li><li><strong>延迟注入</strong>：在测试中人为关中断、拉高优先级任务或延长临界区 100–500 µs，观察 ring 是否溢出、恢复后是否丢包；把最坏情况与计算对照。</li><li><strong>Cache 验证</strong>：分别用一致性内存与非一致性内存配置运行，比较完成计数与数据正确性；打开 D-Cache 与关闭 D-Cache 各做一轮。</li><li><strong>异常路径</strong>：RX 分配失败、TX 超时、链路闪断、描述符错误状态、协议栈反压都要能回收资源且不泄漏；refill 失败计数必须有告警。</li><li><strong>长时间回归</strong>：至少包含环回绕、持续 24 小时流与反复链路抖动；用计数器变化速率而不是单点快照判断是否泄漏或悬挂。</li><li><strong>可观测性</strong>：ring 水位、中断/轮询次数、每类错误、TX 回收延迟能被采集；出现异常时能导出描述符快照与硬件索引。</li></ol><div class="callout warn"><div class="callout-title">三个不要</div><ul><li>不要在未做 Cache 维护的普通可缓存内存上放 DMA 缓冲与描述符；仅靠 <code>volatile</code> 解决不了 Cache 旧值和乱序。</li><li>不要在硬中断里做长循环、阻塞分配或释放协议栈对象；ISR 只负责确认与调度，批量处理放到 poll/线程。</li><li>不要把“ring 加大”当作“CPU 跟不上”的解药：ring 只能吸收有界停顿；服务速率低于到达速率时，任何 ring 最终都会满。</li></ul></div><p> 最后把定位方法收成一句话：先看所有权与完成计数，再看 Cache 与屏障，最后才看中断合并与 ring 大小。若硬件完成数与驱动回收数一致， 丢包只发生在 ring 满的时候，就先量化“多长的停顿导致满”，再决定加 ring、降合并还是提升处理能力；若完成数本身不一致， 则无论 ring 多大都不解决问题的根因。需要把 PHY、MAC、协议栈与抓包证据放到一条链上时，见 <a href="/embedded/14-protocol-stacks/network-debug-tools.html">网络抓包与诊断</a>；上层缓冲的配合见 <a href="/embedded/14-protocol-stacks/lwip-stack.html">lwIP 协议栈</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><div class="sources"><ol><li><b>A</b>：IEEE 802.3-2022（Ethernet）——帧格式、前导码/SFD、最小帧与帧间隔；本文的线速 pps 与 ring 排空时间按标准字段计算。</li><li><b>A</b>：Arm Architecture Reference Manual for A-profile architecture——弱内存序、共享性与屏障语义；具体屏障操作以所用内核/编译器的 DMA 抽象为准。</li><li><b>A</b>：STMicroelectronics STM32 系列参考手册以太网（ETH）章节、NXP i.MX 系列参考手册 ENET 章节、TI AM335x 技术参考手册 CPSW 章节——DMA 描述符、缓冲对齐、中断与统计计数器的具体定义；不同型号不可混用位定义。</li><li><b>B</b>：Linux 内核文档 <code>Documentation/core-api/dma-api.rst</code>、<code>Documentation/networking/napi.rst</code>——DMA 映射方向、一致性内存、NAPI 调度与预算的官方说明；接口细节随内核版本变化。</li><li><b>B</b>：Linux 内核 <code>drivers/net/ethernet/</code> 下开源驱动（如 STMMAC、FEC、e1000e 等）的 ring 管理、NAPI poll 与 TX 回收实现——真实工程写法参考，不是可直接移植的规格。</li><li><b>C</b>：Corbet、Rubini、Kroah-Hartman《Linux Device Drivers》（第 3 版）中 DMA、并发与内存屏障章节；以及计算机体系结构教材中 Cache 与 DMA 一致性的通用论述。</li><li><b>D</b>：本文失效反例来自嵌入式现场的脱敏复盘：描述符置于可缓存 SRAM、TX doorbell 早于内容可见、回收索引绕回多走一格；日志数值为构造示意，仅保留问题形态。</li><li><b>D</b>：ring 容量估算与中断合并/延迟结论来自本文模型（1 Gbit/s、256 B 载荷、每包 1 µs 服务），属于条件化算例；实际阈值必须在目标板上用满线流量与延迟注入重新测量。</li></ol></div><p> 边界：本文只讨论以太网 MAC 的 DMA 描述符、Cache 与中断路径，不展开 PHY 模拟部分与 TCP 重传；前者见 <a href="/embedded/14-protocol-stacks/ethernet-phy-mac.html">PHY/MAC bring-up</a>，后者见 <a href="/embedded/14-protocol-stacks/tcpip-internals.html">TCP/IP 在嵌入式的真实边界</a>。各芯片的描述符格式、对齐、Cache 属性与 中断合并寄存器差异很大，截至 2026-12 的实践也需以所用 SoC 手册、内核版本与板级实测为准；文中寄存器/描述符位定义未绑定任何具体型号， 模型输出不能替代数据手册与实测。 </p>`,43)])])}const h=t(i,[["render",d]]);export{_ as __pageData,h as default};
