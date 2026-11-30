import{_ as r,o as i,c,a6 as e,j as t,a as d}from"./chunks/framework.CQJJZeXE.js";const f=JSON.parse('{"title":"中断、volatile、原子与内存序：把“读不到标志”变成可证明的同步","description":"用一个中断置标志、主循环永远读不到的现场案例，讲清 volatile 的真实语义、编译器屏障与 CPU 屏障、C11 原子与内存序、ISR 共享变量、无锁环形队列、临界区、优先级反转与可重入性。","frontmatter":{"title":"中断、volatile、原子与内存序：把“读不到标志”变成可证明的同步","description":"用一个中断置标志、主循环永远读不到的现场案例，讲清 volatile 的真实语义、编译器屏障与 CPU 屏障、C11 原子与内存序、ISR 共享变量、无锁环形队列、临界区、优先级反转与可重入性。","outline":[2,3]},"headers":[],"relativePath":"embedded/05-modern-c/concurrency-atomics.md","filePath":"embedded/05-modern-c/concurrency-atomics.md","lastUpdated":1796043008000}'),n={name:"embedded/05-modern-c/concurrency-atomics.md"};function l(a,o,s,_,h,u){return i(),c("div",null,[...o[0]||(o[0]=[e(`<header class="doc-head"><div class="eyebrow">嵌入式 · 05 现代 C · 并发与同步</div><h1>中断、volatile、原子与内存序：把“读不到标志”变成可证明的同步</h1><p class="doc-lead"> 中断与主循环之间的同步是固件里最容易“看起来对、跑起来错”的地方：编译器会缓存变量，CPU 会重排访问， 外设会异步改写内存，而这三件事各自需要不同的工具。本页从一个“中断里置了标志、主循环永远读不到”的 真实调试过程出发，依次拆开 volatile 的真实语义、编译器屏障与 CPU 屏障、C11 原子与内存序、 ISR 共享变量模式、无锁环形队列、临界区代价、优先级反转与可重入性，最后给出可执行的验证清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-CONC</span><span class="chip">维度：内存模型 / ISR 同步 / 实时性</span><span class="chip tone-brand">适用：Cortex-M0+/M3/M4/M7/M33</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-11-30</span></div></header><h2 id="一、工程现场-中断里置了标志-主循环永远读不到" tabindex="-1">一、工程现场：中断里置了标志，主循环永远读不到 <a class="header-anchor" href="#一、工程现场-中断里置了标志-主循环永远读不到" aria-label="Permalink to &quot;一、工程现场：中断里置了标志，主循环永远读不到&quot;">​</a></h2><p> 一块 Cortex-M4、168 MHz 的采集板，通过 SPI DMA 每 100 µs 接收一帧传感器数据。固件在 <code>-O2</code> 下交付后，约 3 % 的板卡在第一次上电时停在启动后的第一帧：主循环卡在等待标志的空循环里， 而同一块板复位后往往又能正常跑完自检。产线用“断电—上电三次”作为通过判据，问题因此漏到了现场。 </p><pre><code>/* 现场代码：中断置位，主循环等待 */
static uint8_t spi_done;              /* 中断里置位，主循环轮询 */
static uint16_t frame[2];

void SPI1_IRQHandler(void)            /* DMA 传输完成中断 */
{
    DMA1-&gt;IFCR = DMA_IFCR_CTCIF2;     /* 清传输完成标志 */
    spi_done = 1;
}

int main(void)
{
    board_init();
    for (;;) {
        spi_done = 0;
        dma_start(frame, 2);
        while (!spi_done)
            ;                         /* 等中断置位 */
        publish(frame);
    }
}</code></pre><p> 第一轮排查按经验走了两条路，都排除了。先怀疑中断根本没进：在 ISR 里翻转一个空闲 GPIO， 用逻辑分析仪看到 100 µs 一次的窄脉冲稳定出现，说明 DMA 完成中断确实在触发。再怀疑 NVIC 配置： 读 <code>NVIC-&gt;ISER</code> 与 <code>PRIMASK</code>，中断使能、全局中断打开，优先级也在预期范围。 两条最可能的假设都被证据否掉，只能去看 CPU 到底在做什么。 </p><p> 接上调试器暂停，PC 停在 <code>while (!spi_done)</code> 对应的空循环里；按地址读内存， <code>spi_done</code> 的值是 1。内存说“完成了”，CPU 却在等——这说明代码根本没有再读内存。 反汇编确认了这一点：循环体只剩一条 <code>cbz</code> 跳回自身，<code>spi_done</code> 的加载被提到了循环外， 只执行了一次。根因是 <code>spi_done</code> 没有 <code>volatile</code>，编译器看不到任何能在循环内改变它的 副作用，于是把读取当成了循环不变量。 </p><p> 这个 bug 还有一个“加打印就自愈”的迷惑现象：在循环里加一句 <code>printf</code>，编译产物里出现了一次外部函数调用， 编译器必须假设该函数可能访问任何全局对象，于是每次都重新加载 <code>spi_done</code>，故障消失。 同样地，Debug 构建（<code>-O0</code>）每次都从内存取值，也不复现。所谓 heisenbug，多数时候不是玄学， 而是代码生成被调试手段改变了。 </p>`,7),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 720 300",role:"img","aria-label":"缺失 volatile 时的执行时序：CPU 在进入循环前把标志读入寄存器，随后中断置位内存中的标志，但循环只判断寄存器旧值，永远读不到新值"},[t("text",{x:"20",y:"24","font-size":"13","font-weight":"600",fill:"currentColor"},"内存已经变成 1，寄存器里还是 0：循环判断的是寄存器"),t("rect",{x:"20",y:"44",width:"680",height:"70",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"32",y:"64","font-size":"10",fill:"currentColor"},"主循环"),t("rect",{x:"120",y:"52",width:"120",height:"26",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"180",y:"69","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"ldrb r3,[flag]"),t("rect",{x:"260",y:"52",width:"150",height:"26",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"335",y:"69","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"cbz r3, 自身"),t("text",{x:"430",y:"69","font-size":"9.5",fill:"currentColor"},"← 只加载一次，之后不再访问内存"),t("rect",{x:"20",y:"128",width:"680",height:"70",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"32",y:"148","font-size":"10",fill:"currentColor"},"中断"),t("rect",{x:"260",y:"136",width:"120",height:"26",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"320",y:"153","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"flag = 1（内存）"),t("text",{x:"400",y:"153","font-size":"9.5",fill:"currentColor"},"中断发生在加载之后，内存被改写，但 r3 不受影响"),t("rect",{x:"20",y:"212",width:"680",height:"62",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"32",y:"232","font-size":"10",fill:"currentColor"},"结果"),t("text",{x:"120",y:"232","font-size":"10",fill:"currentColor"},"内存 flag = 1，寄存器 r3 = 0，循环永远跳回自身 → 看门狗复位或永久挂起"),t("text",{x:"120",y:"252","font-size":"10",fill:"currentColor"},"修复：标志加 volatile（每次访问都发生）；更严谨的做法是 C11 原子 + release/acquire，并处理“清标志”丢事件窗口"),t("text",{x:"20",y:"292","font-size":"10",fill:"currentColor"},"关键区分：编译器把内存访问提出循环（本图），与 CPU 重排/缓存不一致（后面几节），是两个不同层面的问题。")]),t("figcaption",null,[d("图 1：缺少 "),t("code",null,"volatile"),d(" 时，编译器把标志读取当作循环不变量提到循环外。中断照常触发、内存照常被改，但循环只判断寄存器里的旧值，因此永远等不到。这类问题只与优化等级和代码生成有关，与硬件是否正常无关。")])],-1),e(`<p> 把标志加上 <code>volatile</code> 后挂起消失，但真正的返工从这里才开始：评审时发现“清标志”的窗口会丢事件。 主循环在 <code>spi_done = 0</code> 之后、进入等待之前如果中断到来，ISR 把标志置 1，而主循环下一轮开头又把它清 0， 这一帧就永久丢失了。正确做法不是继续修补布尔标志，而是把它换成只增不减的事件计数：ISR 用原子加法递增， 主循环记住已处理序号，读取当前序号并处理所有欠账，这样既不会丢唤醒，也不需要“清标志”这个动作。 </p><pre><code>/* 用事件计数替代布尔标志：不丢唤醒，也不需要清标志 */
static _Atomic(uint32_t) frame_count;

void SPI1_IRQHandler(void)
{
    DMA1-&gt;IFCR = DMA_IFCR_CTCIF2;
    atomic_fetch_add_explicit(&amp;frame_count, 1u, memory_order_release);
}

int main(void)
{
    uint32_t seen = 0;
    board_init();
    for (;;) {
        uint32_t now = atomic_load_explicit(&amp;frame_count, memory_order_acquire);
        while (seen != now) {
            publish(frame);          /* 简化：真实实现要处理缓冲复用 */
            ++seen;
        }
    }
}</code></pre><p> 这个案例的账单是：三天定位，一次现场升级 400 台，以及一次因为改错 NVIC 优先级而引入的新故障。 它留下的教训不是“记得加 volatile”，而是“编译器和 CPU 是两个不同的重排者，各自需要各自的约束”。 下面几节分别处理这两层，以及它们管不到的地方。 </p><div class="callout danger"><div class="c-title">三种“看起来像同步”的写法</div><p>用普通全局变量做 ISR 与主循环的握手；用 <code>volatile</code> 保护多字段结构体；在 ISR 里自旋等待主循环释放的锁。前两种在单核、特定优化等级下“通常能跑”，第三种会直接死锁：ISR 抢占主循环后自旋，主循环永远没有机会释放锁，只能等看门狗复位。</p></div><h2 id="二、volatile-的真实语义-它保证-每次访问都发生-仅此而已" tabindex="-1">二、volatile 的真实语义：它保证“每次访问都发生”，仅此而已 <a class="header-anchor" href="#二、volatile-的真实语义-它保证-每次访问都发生-仅此而已" aria-label="Permalink to &quot;二、volatile 的真实语义：它保证“每次访问都发生”，仅此而已&quot;">​</a></h2><p><code>volatile</code> 告诉编译器：这个对象可能被程序之外的力量改变，因此每次访问都必须生成真实的内存访问， 不能缓存进寄存器、不能删除、不能把两次访问合并成一次。C 标准设计它的初衷是内存映射 I/O 和信号处理， 不是多线程或中断同步。标准只规定“对 volatile 对象的访问按顺序发生”，没有规定它与普通对象访问之间的顺序， 更没有规定原子性。把这三句话记住，能避开大多数误用。 </p><p> 第一，<code>volatile</code> 不提供原子性。一个 64 位计数器分两次 32 位写入，读者可能读到新旧各半的值； 一个两字段结构体先写 <code>id</code> 再写 <code>value</code>，读者可能读到新 id 配旧 value。 第二，<code>volatile</code> 不建立同步关系。生产者写数据、再写 volatile 标志，编译器有权把普通数据的写 挪到标志之后（标准只要求 volatile 访问之间有序，不要求 volatile 与普通访问之间有序），于是读者看到标志为 1 时数据可能还没写完。第三，<code>volatile</code> 不挡 CPU。即使编译器老老实实按顺序生成指令， 带写缓冲或乱序执行的内核仍可能让其他观察者先看到标志、后看到数据。 </p><pre><code>/* 反例 1：volatile 结构体不是原子的 */
typedef struct { uint16_t id; uint16_t value; } sample_t;
volatile sample_t g_sample;          /* ISR 写，主循环读 */
/* 主循环可能读到新 id + 旧 value，两个字段不在同一时刻取样 */

/* 反例 2：volatile 上的 |= 仍是读-改-写三步 */
#define REG_CTRL (*(volatile uint32_t *)0x40020000u)
void isr_enable_bit3(void) { REG_CTRL |= (1u &lt;&lt; 3); }
/* 若主循环同时清 bit3，两者可能互相覆盖：丢失更新不是 volatile 能解决的 */

/* 反例 3：volatile 标志不保证普通数据先可见 */
uint32_t payload[8];
volatile uint32_t ready;
void producer(void)
{
    for (int i = 0; i &lt; 8; ++i) payload[i] = (uint32_t)i;
    ready = 1;                       /* 编译器可把 payload 的写挪到这条之后 */
}</code></pre><p> 那 <code>volatile</code> 到底该用在哪？答案很明确：内存映射寄存器、被 DMA 或硬件异步改写的缓冲、 以及“只读一次”的特殊地址。对 ISR 共享的普通变量，它是历史上形成的习惯用法，在单核、无 cache、 优化行为保守的组合里往往可行，但语言层面没有 happens-before 保证；既然 C11 已经提供了原子类型， 新代码就应该用原子表达同步意图，用 <code>volatile</code> 表达“这个地址每次都要真的访问”。 </p><div class="table-wrap"><table class="data"><caption>表 1：volatile、原子与额外屏障的适用边界（条件：单核 Cortex-M0+/M3/M4/M7，GCC/Clang 与 CMSIS 运行时；多核或带 D-cache 的型号需额外做缓存维护）</caption><thead><tr><th>场景</th><th>只用 volatile 够吗</th><th>真正需要的东西</th><th>说明</th></tr></thead><tbody><tr><td>读写 MMIO 寄存器</td><td>访问本身够</td><td><code>volatile</code> 指针，必要时加 DMB</td><td>防止编译器合并/删除访问；读改写要小心，硬件可能要求特定序列</td></tr><tr><td>ISR 置单字节标志，主循环轮询</td><td>单核通常可行</td><td>更严谨：C11 原子 + acquire/release</td><td>volatile 没有 happens-before；标志与数据之间需要发布语义</td></tr><tr><td>64 位计数/时间戳共享</td><td>不够</td><td>原子类型、seqlock 或关中断取样</td><td>两次 32 位访问之间可能被中断，读到撕裂值</td></tr><tr><td>多字段结构体快照</td><td>不够</td><td>双缓冲 + 原子索引，或 seqlock</td><td>逐字段读取无法保证一致；临界区要覆盖整个拷贝</td></tr><tr><td>ISR/主循环共同计数</td><td>不够</td><td>原子读改写（fetch_add）</td><td><code>++</code> 是读-改-写，双方同时执行会丢更新</td></tr><tr><td>与 DMA 共享缓冲</td><td>不够</td><td>DMB/DSB，带 cache 时还要 clean/invalidate</td><td>DMA 是总线上另一个观察者；相关性只在屏障与缓存维护之后成立</td></tr></tbody></table></div><h2 id="三、编译器屏障与-cpu-屏障-挡住两个不同的重排者" tabindex="-1">三、编译器屏障与 CPU 屏障：挡住两个不同的重排者 <a class="header-anchor" href="#三、编译器屏障与-cpu-屏障-挡住两个不同的重排者" aria-label="Permalink to &quot;三、编译器屏障与 CPU 屏障：挡住两个不同的重排者&quot;">​</a></h2><p> 编译器重排发生在生成指令之前：它可以把循环内的读取提出去、把相邻的写合并、把无副作用的计算挪到分支外。 CPU 重排发生在执行阶段：写缓冲让存储延迟可见，乱序内核让后续加载先完成，缓存让不同观察者看到不同版本。 <code>volatile</code> 只部分约束第一类（且只对 volatile 访问本身），完全不约束第二类。 </p><p> 编译器屏障的标准写法是“空内联汇编 + memory 破坏描述”，它告诉编译器“这里有一个会读写任意内存的副作用”， 于是屏障前后的内存访问不能跨越它重排。C11 提供了可移植版本：<code>atomic_signal_fence</code>。 它在语义上只约束编译器，不生成任何 CPU 指令，正好对应“信号处理函数与主程序在同一核上”的场景； 把它用在 ISR 与主循环之间，是工程上可接受的编译器屏障，但要清楚它不提供原子性，也不管 CPU 顺序。 </p><pre><code>#define COMPILER_BARRIER()  __asm__ __volatile__(&quot;&quot; ::: &quot;memory&quot;)

static inline void compiler_only_barrier(void)
{
    atomic_signal_fence(memory_order_seq_cst);   /* 可移植，无 CPU 指令 */
}

static inline void cpu_shared_barrier(void)
{
    __DMB();                                     /* CMSIS：数据内存屏障 */
}</code></pre><p> CPU 屏障由三条 ARM 指令承担，语义不能混用。<code>DMB</code> 是顺序屏障：它保证屏障之前的内存访问 对系统中的观察者先于屏障之后的访问可见，用于发布共享数据、交接 DMA 描述符，代价较小。 <code>DSB</code> 是完成屏障：它等待之前的所有内存访问真正完成，用于改 MPU/向量表/缓存后需要“确定生效”的场合， 以及复位前确保写入落地。<code>ISB</code> 是取指屏障：它清空流水线，让之后的指令按新状态取指， 用于写 <code>SCB-&gt;VTOR</code>、改 MPU 配置、开中断之后。 </p><pre><code>typedef struct { uint32_t src, dst, ctrl; } dma_desc_t;
static dma_desc_t desc;

void dma_start(const void *src, void *dst, uint32_t n)
{
    desc.src  = (uint32_t)src;
    desc.dst  = (uint32_t)dst;
    desc.ctrl = n | DMA_CTRL_EN;
    __DMB();                          /* 描述符写完，再让 DMA 看到链首地址 */
    DMA1_Channel2-&gt;CMAR = (uint32_t)&amp;desc;
    DMA1_Channel2-&gt;CCR |= DMA_CCR_EN;  /* 使能后 DMA 立即开始读描述符 */
}</code></pre><p> 这段代码里 <code>__DMB()</code> 不是装饰：没有它，编译器或写缓冲可能让 <code>CCR</code> 的使能写先于 <code>desc</code> 的三个字段到达总线，DMA 读到的就是旧描述符。类似的顺序要求还包括：修改向量表后要 <code>DSB</code> 再 <code>ISB</code>；关中断后要确认挂起的写完成；在带 D-cache 的 M7 上，DMA 缓冲在交给 DMA 前要 clean，取回后要 invalidate——这些都不是 <code>volatile</code> 能替代的。 </p><div class="table-wrap"><table class="data"><caption>表 2：四类屏障的作用范围与典型用途（条件：Cortex-M3/M4/M7 与 CMSIS 5.x；Cortex-M0/M0+ 无 DMB/DSB/ISB 之外的弱顺序问题，但外设与 DMA 的顺序要求相同）</caption><thead><tr><th>手段</th><th>挡住什么</th><th>典型实现</th><th>使用场合</th></tr></thead><tbody><tr><td>编译器屏障</td><td>编译器重排、缓存变量读取</td><td><code>asm volatile(&quot;&quot; ::: &quot;memory&quot;)</code>、<code>atomic_signal_fence</code></td><td>循环内轮询标志、ISR 与主循环共享的临界边界的编译器侧</td></tr><tr><td>DMB</td><td>内存访问的可见顺序</td><td><code>__DMB()</code>、<code>dmb ish</code></td><td>发布缓冲区、写 DMA 描述符、release/acquire 的底层实现</td></tr><tr><td>DSB</td><td>等待访问真正完成</td><td><code>__DSB()</code>、<code>dsb sy</code></td><td>改 MPU/缓存/VTOR 后、复位前、切换栈之前</td></tr><tr><td>ISB</td><td>流水线中已取指令</td><td><code>__ISB()</code>、<code>isb sy</code></td><td>写控制寄存器后需要立即生效的场合</td></tr></tbody></table></div><p> 屏障的代价要算进实时预算。以 168 MHz、20 kHz 电流环为例，每个周期只有 <code>168 000 000 / 20 000 = 8 400</code> 个时钟周期；一次 DMB 通常几个到十几个周期， 一次 DSB 可能几十个周期，如果每个周期做四次屏障，按每次 10 周期算是 40 周期，占 0.48 %， 可以接受；但如果在 100 kHz 的采样中断里每次都做 DSB，占比就升到 2.4 % 左右， 再加上 flash 等待周期和中断进出开销，控制环的余量会被吃掉。屏障要放在“语义要求的位置”， 而不是每行都放一个求安心。 </p><h2 id="四、c11-原子与内存序-用六种顺序表达-谁先谁后" tabindex="-1">四、C11 原子与内存序：用六种顺序表达“谁先谁后” <a class="header-anchor" href="#四、c11-原子与内存序-用六种顺序表达-谁先谁后" aria-label="Permalink to &quot;四、C11 原子与内存序：用六种顺序表达“谁先谁后”&quot;">​</a></h2><p> C11 在 <code>stdatomic.h</code> 中定义了原子类型与内存序。原子操作保证不可分割；内存序保证可观察的先后。 关键概念是 happens-before：如果写操作 A happens-before 读操作 B，且 B 读到了 A 写的值（或更晚的值）， 那么 A 之前的所有写对 B 之后的读都可见。release 存储与 acquire 加载配对，就是这个关系的标准建立方式。 没有建立 happens-before 的并发访问构成数据竞争，行为未定义——这是“volatile 不是同步”的语言级理由。 </p><pre><code>#include &lt;stdatomic.h&gt;

static _Atomic(uint32_t) ready;
static uint32_t payload[8];

void producer(void)                  /* 例如主循环准备数据 */
{
    for (int i = 0; i &lt; 8; ++i)
        payload[i] = (uint32_t)i;
    /* release：之前的普通写不会跑到这条存储之后 */
    atomic_store_explicit(&amp;ready, 1u, memory_order_release);
}

void consumer(void)                  /* 例如另一个执行流或 DMA 回调 */
{
    /* acquire：之后的普通读不会跑到这条加载之前 */
    while (atomic_load_explicit(&amp;ready, memory_order_relaxed) == 0u) { }
    uint32_t v = payload[3];         /* 保证看到 3，而不是旧值 */
    (void)v;
}</code></pre><p> 六种顺序可以按“约束强度”记：<code>relaxed</code> 只保证原子性，不建立顺序，适合统计计数； <code>acquire</code> 用于加载，后续读写不能上移；<code>release</code> 用于存储，之前读写不能下移； <code>acq_rel</code> 用于读改写，两者兼有；<code>seq_cst</code> 在全部原子操作上再建立一个全局总序， 是默认值，也是最贵的。<code>memory_order_consume</code> 在实践中极少使用，多数实现把它当作 acquire， 不要用它做精细优化。 </p><p> 在 ARM 上，这些顺序不是免费的。Cortex-M3/M4 没有专门的 acquire/release 指令，编译器通常用 <code>DMB</code> 配合普通加载/存储实现：release 存储前插一条 <code>dmb ish</code>， acquire 加载后插一条 <code>dmb ish</code>；Cortex-M23/M33（ARMv8-M）有 <code>LDAR</code>/<code>STLR</code>， 可以生成更轻的指令。用 <code>-S</code> 或反汇编确认实际产物，是评审原子代码的必要步骤： 如果看到意外的 <code>__atomic_*</code> 库调用，说明该类型在本目标上不是无锁的，中断上下文里就不能用。 </p><pre><code>/* 原子操作的开销量级（Cortex-M4，168 MHz，无竞争） */
fetch_add   ≈ 20–40 周期（LDREX/STREX 重试循环）
acquire/release 各 ≈ 1 次 DMB ≈ 5–15 周期
seq_cst 额外再 ≈ 1 次 DMB
100 kHz 调用 fetch_add，按 30 周期算：30 / 168 = 0.18 µs → 占 1.8 % CPU
若类型非无锁，改为库函数调用，开销可能翻数倍且不可重入</code></pre><p> 原子在 ISR 里的使用有两条硬规则。第一，只能用无锁类型：<code>atomic_is_lock_free</code> 为假、 或 <code>ATOMIC_INT_LOCK_FREE</code> 不是 2 的目标上，<code>_Atomic uint64_t</code> 之类会调用库函数， 中断里调用可能死锁或产生不可接受延迟。第二，ISR 里绝不能自旋等锁：主循环持锁时被中断， ISR 在锁上自旋，主循环永远无法继续，系统只能等看门狗。ISR 需要共享数据时，用无锁的单写者模式、 原子读改写，或者“关中断 + 极短临界区”，而不是把 RTOS 的互斥量带进中断。 </p>`,26),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 720 300",role:"img","aria-label":"release 与 acquire 配对建立 happens-before：生产者把数据写入缓冲后以 release 存储发布标志，消费者以 acquire 加载读到标志后，之前写入的数据保证可见"},[t("text",{x:"20",y:"24","font-size":"13","font-weight":"600",fill:"currentColor"},"release 发布、acquire 订阅：中间由 happens-before 连接"),t("text",{x:"20",y:"52","font-size":"10.5",fill:"currentColor"},"生产者（主循环或任务）"),t("rect",{x:"20",y:"62",width:"180",height:"26",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"110",y:"79","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"payload[0..7] = 数据"),t("rect",{x:"20",y:"96",width:"180",height:"26",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"110",y:"113","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"store(ready, 1, release)"),t("text",{x:"20",y:"146","font-size":"9.5",fill:"currentColor"},"之前的普通写不允许跑到 release 之后"),t("text",{x:"20",y:"176","font-size":"10.5",fill:"currentColor"},"消费者（另一次中断或另一执行流）"),t("rect",{x:"440",y:"62",width:"240",height:"26",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"560",y:"79","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"v = payload[3] → 3"),t("rect",{x:"440",y:"96",width:"240",height:"26",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"560",y:"113","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"load(ready, acquire) == 1"),t("text",{x:"440",y:"146","font-size":"9.5",fill:"currentColor"},"之后的普通读不允许跑到 acquire 之前"),t("path",{d:"M200 109 C 300 109, 340 109, 440 109",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"250",y:"98","font-size":"9",fill:"currentColor"},"happens-before"),t("text",{x:"20",y:"220","font-size":"10.5",fill:"currentColor"},"落地到 ARMv7-M：release 编译为 dmb 后接普通 str；acquire 编译为普通 ldr 后接 dmb；"),t("text",{x:"20",y:"240","font-size":"10.5",fill:"currentColor"},"ARMv8-M 用 STLR / LDAR 直接表达。relaxed 只保原子性，绝不用于发布数据。"),t("text",{x:"20",y:"268","font-size":"10.5",fill:"currentColor"},"用错顺序的典型症状：标志读到了，数据仍是旧值——只在特定优化/时序下复现，比裸 volatile 更难查。")]),t("figcaption",null,"图 2：内存序把“数据写完了吗”这个问题从“看起来像”变成可证明的关系。release 存储之前的写、acquire 加载之后的读，都不能跨越屏障；两边的原子操作通过 happens-before 配对。只在标志上加 volatile 而不建立这层关系，读者仍可能看到旧数据。")],-1),e(`<h2 id="五、isr-与主循环共享变量-五种模式-先选模式再写代码" tabindex="-1">五、ISR 与主循环共享变量：五种模式，先选模式再写代码 <a class="header-anchor" href="#五、isr-与主循环共享变量-五种模式-先选模式再写代码" aria-label="Permalink to &quot;五、ISR 与主循环共享变量：五种模式，先选模式再写代码&quot;">​</a></h2><p> 几乎所有 ISR 与主循环的交互都能归入五种模式，选对模式比逐行加约束更重要。 </p><p><strong>单写者布尔事件。</strong>ISR 只置位、主循环只清除，且“丢一次事件也无所谓”时才成立， 比如“按键按下过”这类可合并事件。若要“每次都必须处理”，换成事件计数。 <strong>事件计数。</strong>ISR 用 <code>atomic_fetch_add</code> 递增，主循环比较已处理序号， 适合帧到达、DMA 完成、定时 tick 这类不可合并的事件，代码见第一节。 <strong>单生产者单消费者环形队列。</strong>ISR 只写、主循环只读（或反之），队列容量固定， 天然适合字节流与消息流，下面单独展开。 <strong>双缓冲快照。</strong>ISR 写后台缓冲，写完后原子交换索引；主循环取前台缓冲慢慢用。 适合“一整块状态必须一致”的场景，比如姿态数据、控制参数组。 <strong>seqlock。</strong>读者循环读取序号、拷贝数据、再读序号，若序号变化或为奇数就重试； 适合读多写少且读者可以重试的 64 位时间戳、统计快照。写者必须独占，不能有多个写者。 </p><div class="table-wrap"><table class="data"><caption>表 3：ISR 与主循环共享数据的五种模式（条件：单核 Cortex-M，ISR 与主循环共享 RAM；多核或带 D-cache 的型号需追加缓存一致性与跨核屏障）</caption><thead><tr><th>模式</th><th>写者 / 读者</th><th>需要的同步</th><th>不适用的情况</th></tr></thead><tbody><tr><td>布尔事件标志</td><td>ISR 置位，主循环清除</td><td>volatile 或原子存储；丢失可接受</td><td>事件不可合并、必须逐次处理</td></tr><tr><td>事件计数</td><td>ISR 递增，主循环比较</td><td>原子 fetch_add + acquire 读</td><td>计数会回绕且主循环落后超过一个周期</td></tr><tr><td>SPSC 环形队列</td><td>单生产者、单消费者</td><td>head/tail 的 release/acquire</td><td>多生产者、多消费者，或需要阻塞等待</td></tr><tr><td>双缓冲快照</td><td>ISR 写后台，主循环读前台</td><td>原子索引发布（release/acquire）</td><td>写者更新频率高于读者处理速度</td></tr><tr><td>seqlock</td><td>单写者、多读者可重试</td><td>序号 + 屏障；读者重试</td><td>读者不能重试（如硬实时中断里）</td></tr></tbody></table></div><p> 环形队列是固件里性价比最高的并发结构：容量固定、无动态分配、单写者单读者时几乎不需要锁。 实现要点有三个：索引用无符号整数单调递增，回绕由无符号算术天然处理；容量取 2 的幂， 用掩码取模；生产者在写入数据后用 release 发布 <code>head</code>，消费者用 acquire 读取 <code>head</code>， 保证“看到新 head 时数据一定已写完”。 </p><pre><code>#include &lt;stdatomic.h&gt;
#include &lt;stdbool.h&gt;
#include &lt;stdint.h&gt;

#define QCAP 64u                                  /* 必须是 2 的幂 */
_Static_assert((QCAP &amp; (QCAP - 1u)) == 0u, &quot;QCAP must be a power of two&quot;);

typedef struct {
    _Atomic(uint32_t) head;                       /* 只由生产者写 */
    _Atomic(uint32_t) tail;                       /* 只由消费者写 */
    uint8_t buf[QCAP];
} spsc_t;

static spsc_t q;

bool q_push(uint8_t v)                            /* 生产者：ISR 或主循环，二者只能有一个 */
{
    uint32_t h = atomic_load_explicit(&amp;q.head, memory_order_relaxed);
    uint32_t t = atomic_load_explicit(&amp;q.tail, memory_order_relaxed);
    if ((uint32_t)(h - t) &gt;= QCAP)
        return false;                             /* 满：由调用者决定丢弃或背压 */
    q.buf[h &amp; (QCAP - 1u)] = v;
    atomic_store_explicit(&amp;q.head, h + 1u, memory_order_release);  /* 先写数据，再发布 */
    return true;
}

bool q_pop(uint8_t *v)                            /* 消费者：只能有一个 */
{
    uint32_t t = atomic_load_explicit(&amp;q.tail, memory_order_relaxed);
    uint32_t h = atomic_load_explicit(&amp;q.head, memory_order_acquire);  /* 看到 head 即看到数据 */
    if (h == t)
        return false;                             /* 空 */
    *v = q.buf[t &amp; (QCAP - 1u)];
    atomic_store_explicit(&amp;q.tail, t + 1u, memory_order_release);  /* 释放槽位给生产者 */
    return true;
}</code></pre><p> 这段代码的正确性依赖几个不显眼的条件。容量必须是 2 的幂，否则掩码取模不成立； <code>head</code> 与 <code>tail</code> 必须是无符号类型，回绕才有定义，若用有符号 int， 长时间运行后的溢出是未定义行为；生产者和消费者必须各自唯一，两个 ISR 同时 push 会破坏 “单写者”前提；满/空判断用的是“单调递增索引之差”，因此 4 GB 字节流量之后索引回绕也不会误判， 只要容量小于 2³¹。 </p><p> 吞吐量可以按最坏情况估算。假设 UART 以 1 Mbps、8N1 接收，有效载荷约 100 KB/s； 若每个字节入队一次，每次 <code>q_push</code> 约 20 个周期（两次加载、一次存储、一次 release 存储）， 在 168 MHz 上是 <code>100 000 × 20 / 168 000 000 ≈ 1.19 %</code> 的 CPU； 若改成 4 字节一批入队，调用次数降到四分之一，开销可以忽略。反过来，如果队列满时在 ISR 里自旋等待消费者， 一旦消费者被更高优先级中断长时间阻塞，系统就会卡死——满时正确的动作是丢弃并计数， 或让生产者落到备份缓冲，绝不能在中断里等。 </p>`,8),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 720 290",role:"img","aria-label":"单生产者单消费者环形队列：容量 8 的缓冲区、head 与 tail 索引单调递增、掩码取模定位元素，满与空由索引差判断"},[t("text",{x:"20",y:"24","font-size":"13","font-weight":"600",fill:"currentColor"},"环形队列：索引只增不减，掩码定位，差值判满空"),t("text",{x:"20",y:"56","font-size":"10.5",fill:"currentColor"},"缓冲 8 槽：head = 11 → 下一个写入位置 11 & 7 = 3"),t("rect",{x:"20",y:"70",width:"70",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"55",y:"95","font-size":"10","text-anchor":"middle",fill:"currentColor"},"已读"),t("rect",{x:"90",y:"70",width:"70",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"125",y:"95","font-size":"10","text-anchor":"middle",fill:"currentColor"},"已读"),t("rect",{x:"160",y:"70",width:"70",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"195",y:"95","font-size":"10","text-anchor":"middle",fill:"currentColor"},"已读"),t("rect",{x:"230",y:"70",width:"70",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"4 3"}),t("text",{x:"265",y:"95","font-size":"10","text-anchor":"middle",fill:"currentColor"},"写入中"),t("rect",{x:"300",y:"70",width:"70",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"335",y:"95","font-size":"10","text-anchor":"middle",fill:"currentColor"},"待读"),t("rect",{x:"370",y:"70",width:"70",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"405",y:"95","font-size":"10","text-anchor":"middle",fill:"currentColor"},"待读"),t("rect",{x:"440",y:"70",width:"70",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"475",y:"95","font-size":"10","text-anchor":"middle",fill:"currentColor"},"待读"),t("rect",{x:"510",y:"70",width:"70",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"545",y:"95","font-size":"10","text-anchor":"middle",fill:"currentColor"},"空"),t("text",{x:"20",y:"132","font-size":"9.5",fill:"currentColor"},"tail = 8"),t("text",{x:"230",y:"132","font-size":"9.5",fill:"currentColor"},"head = 11"),t("text",{x:"300",y:"160","font-size":"10.5",fill:"currentColor"},"head 指向下一个写入位置，tail 指向下一个读取位置；生产者只写 head，消费者只写 tail。"),t("text",{x:"300",y:"184","font-size":"10.5",fill:"currentColor"},"满：head − tail ≥ 8；空：head == tail；回绕由无符号减法处理。"),t("line",{x1:"55",y1:"70",x2:"55",y2:"52",stroke:"currentColor","stroke-width":"1.2"}),t("line",{x1:"300",y1:"70",x2:"300",y2:"52",stroke:"currentColor","stroke-width":"1.2"}),t("line",{x1:"55",y1:"52",x2:"545",y2:"52",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"230",y:"46","font-size":"9.5",fill:"currentColor"},"容量 8 的槽位在逻辑上首尾相接"),t("text",{x:"20",y:"228","font-size":"10.5",fill:"currentColor"},"发布顺序：写 buf[h & 7] → release 存 head → 消费者 acquire 读 head → 读 buf[t & 7]。"),t("text",{x:"20",y:"252","font-size":"10.5",fill:"currentColor"},"禁止：多个生产者共享同一队列、ISR 满时自旋等待、用有符号索引做回绕。")]),t("figcaption",null,"图 3：环形队列把“有界缓冲 + 单写者”变成无需关中断的并发结构。head/tail 单调递增，掩码定位槽位，差值判满空；release/acquire 负责把“数据已写完”这件事可靠地传给另一端。")],-1),e(`<h2 id="六、临界区-关中断不是免费的-也不是越短越好" tabindex="-1">六、临界区：关中断不是免费的，也不是越短越好 <a class="header-anchor" href="#六、临界区-关中断不是免费的-也不是越短越好" aria-label="Permalink to &quot;六、临界区：关中断不是免费的，也不是越短越好&quot;">​</a></h2><p> 当共享数据无法用无锁模式表达时，临界区是最后的工具。裸机上的临界区通常通过 PRIMASK 关全局中断， 或用 BASEPRI 只屏蔽不高于某优先级的中断。前者的问题是延迟不可控：所有中断都要等临界区结束； 后者更精细，让高优先级中断（如电机保护的 PWM 故障）仍能及时响应，是实时系统更好的选择。 </p><pre><code>/* 方式 1：PRIMASK，保留原状态以支持嵌套 */
static inline uint32_t critical_enter(void)
{
    uint32_t primask = __get_PRIMASK();
    __disable_irq();
    return primask;
}

static inline void critical_exit(uint32_t primask)
{
    __set_PRIMASK(primask);          /* 原来开着才开，嵌套时不会提前打开 */
}

/* 方式 2：BASEPRI，只屏蔽优先级不高于阈值的中断，高优先级中断照常响应 */
static inline uint32_t critical_enter_baseline(uint32_t level)
{
    uint32_t basepri = __get_BASEPRI();
    __set_BASEPRI_MAX(level);        /* 只提高阈值，不降低 */
    return basepri;
}

static inline void critical_exit_baseline(uint32_t basepri)
{
    __set_BASEPRI(basepri);
}</code></pre><p> 两种写法都保存原状态并在退出时恢复，而不是“进入时关、退出时开”。后者在嵌套临界区里会提前打开中断： 外层还没处理完，内层退出就把中断打开了，共享数据重新暴露在竞态下。这类 bug 在单层调用时完全不出现， 一旦有人在临界区里调用了另一个也进临界区的函数就会触发，属于典型的“组合后才失效”。 </p><p> 临界区的长度要按最坏中断延迟来算。以 168 MHz、20 kHz 电流环为例，一个控制周期是 <code>8 400</code> 个周期；如果临界区长 150 个周期（约 0.9 µs），它占周期的 <code>150 / 8 400 ≈ 1.8 %</code>，对 20 kHz 的 ADC 中断来说，最坏多等 0.9 µs， 相对 50 µs 的采样周期可以接受。但如果临界区里做 <code>memcpy</code> 拷贝 256 字节， 按每字节 4 周期算就是 1 024 周期、约 6.1 µs，最坏延迟超过周期的 12 %， 高优先级中断的响应会被明显推迟。所以临界区里只做“必要的共享变量更新”， 拷贝大块数据要挪到临界区外，用双缓冲或快照。 </p><div class="table-wrap"><table class="data"><caption>表 4：关中断、BASEPRI 与无锁模式的选择（条件：Cortex-M3/M4，中断优先级分组固定，实时控制环 20 kHz；M0/M0+ 无 BASEPRI，只能用 PRIMASK）</caption><thead><tr><th>机制</th><th>屏蔽范围</th><th>最坏延迟</th><th>适用条件</th></tr></thead><tbody><tr><td>PRIMASK 关全局中断</td><td>除 NMI/HardFault 外全部</td><td>临界区长度 + 中断进入开销</td><td>极短更新（几个变量），或初始化阶段</td></tr><tr><td>BASEPRI 阈值屏蔽</td><td>优先级不高于阈值的中断</td><td>只影响低优先级中断</td><td>需要保护共享数据但保留高优先级实时中断</td></tr><tr><td>原子操作</td><td>不屏蔽中断</td><td>单条指令或几次重试</td><td>单变量计数/标志，且类型无锁</td></tr><tr><td>SPSC 队列 / 双缓冲</td><td>不屏蔽中断</td><td>固定几次内存访问</td><td>单写者单读者、数据块交接</td></tr></tbody></table></div><p> 临界区里还有三条禁令：不调用 <code>malloc</code>/<code>free</code>，不调用 <code>printf</code> 等带锁的库函数， 不做可能阻塞或耗时的外设等待。这三类调用在中断关闭期间可能引发死锁或看门狗复位， 且它们的时间不可预测，会直接破坏“临界区长度可计算”这个前提。 </p><h2 id="七、优先级反转、重入与可重入函数-并发问题的另一半" tabindex="-1">七、优先级反转、重入与可重入函数：并发问题的另一半 <a class="header-anchor" href="#七、优先级反转、重入与可重入函数-并发问题的另一半" aria-label="Permalink to &quot;七、优先级反转、重入与可重入函数：并发问题的另一半&quot;">​</a></h2><p> 优先级反转是 RTOS 里最经典的实时性故障：低优先级任务持有互斥量，高优先级任务等待它， 而一个中等优先级任务抢占了低优先级任务，导致高优先级任务被无限期推迟。 在裸机上它有一个更糟的变体：主循环持有某个标志表示的“锁”，ISR 抢占后在标志上自旋—— ISR 不返回，主循环无法继续，锁永远不会释放，系统直接死锁，只能靠看门狗复位。 前者用优先级继承协议把等待时间压到“持锁的最长临界区”，后者只能用“ISR 里绝不自旋”来避免。 </p><p> 用一个具体数字说明后果：高优先级控制任务周期 1 ms、每次必须在 1 ms 内完成； 低优先级任务持锁 800 µs；中等优先级任务一次运行 5 ms。若没有优先级继承，高优先级任务等锁期间 被中等任务抢占，等待时间可能超过 5 ms，连续错过五个周期，控制环直接失稳。 有优先级继承时，低优先级任务临时继承高优先级，中等任务无法抢占，等待被限定在 800 µs 以内—— 仍然吃掉 80 % 的周期预算，所以真正的修法是缩小持锁范围，而不是只依赖继承。 </p><p> 重入是另一个维度。可重入函数要求：不使用静态或全局的可变状态、不返回指向静态缓冲的指针、 不调用不可重入的函数、不依赖调用之间的隐藏上下文。ISR 与主循环共享的任何函数都必须是可重入的， 或者用临界区保护。教科书级的反例是 <code>strtok</code>（内部静态指针）和 <code>itoa</code> （很多实现返回静态缓冲），以及 newlib 的 <code>printf</code>：它依赖每进程的 reent 结构与内部锁， ISR 打断正在 <code>printf</code> 的主循环后再调用 <code>printf</code>，可能死锁或破坏输出状态。 </p><pre><code>/* 不可重入：返回静态缓冲，ISR 与主循环同时调用会互相覆盖 */
char *fmt_status(int code)
{
    static char buf[16];
    (void)snprintf(buf, sizeof buf, &quot;E%02d&quot;, code);
    return buf;
}

/* 可重入：缓冲由调用者提供，函数内无静态状态 */
void fmt_status_r(int code, char *buf, size_t n)
{
    (void)snprintf(buf, n, &quot;E%02d&quot;, code);
}

/* 更稳妥：状态机与格式化分离，ISR 只记录数值，主循环负责格式化输出 */
static _Atomic(uint32_t) last_error;
void isr_record_error(int code) { atomic_store_explicit(&amp;last_error, (uint32_t)code, memory_order_relaxed); }</code></pre><div class="table-wrap"><table class="data"><caption>表 5：常见库函数的可重入性与 ISR 可用性（条件：newlib 与 GCC ARM 工具链默认配置；其他 C 库的锁实现不同，需单独确认）</caption><thead><tr><th>函数/接口</th><th>可重入</th><th>ISR 中可用</th><th>替代做法</th></tr></thead><tbody><tr><td><code>strtok</code></td><td>否（内部静态指针）</td><td>否</td><td><code>strtok_r</code> 或手写扫描</td></tr><tr><td><code>itoa</code> 类实现</td><td>常见实现不可重入</td><td>否</td><td>调用者提供缓冲，或 ISR 只存数值</td></tr><tr><td><code>printf</code>/<code>sprintf</code></td><td>依赖内部锁与 reent 结构</td><td>否</td><td>环形日志 + 主循环输出；或专用无锁格式化</td></tr><tr><td><code>malloc</code>/<code>free</code></td><td>否</td><td>否</td><td>静态池、块分配器，初始化阶段一次性分配</td></tr><tr><td><code>memcpy</code>/<code>memset</code></td><td>是</td><td>是</td><td>无状态，但注意长度与对齐，耗时可控</td></tr><tr><td><code>sinf</code>/<code>sqrtf</code></td><td>通常可重入</td><td>是（注意 errno）</td><td>固定点数或查表，避开浮点库异常路径</td></tr></tbody></table></div><p> 还有一类“可重入但不可并发”的接口：CMSIS-RTOS 的互斥量、<code>HAL_Delay</code>、依赖 SysTick 的阻塞函数。 它们在 ISR 里调用会挂起当前上下文或等待一个只能由线程推进的条件，结果不是死锁就是未定义。 评审 ISR 调用图时，除了看 <code>volatile</code>，更要看这条调用链上有没有任何“会等”的函数。 </p><h2 id="八、验证与度量-怎么证明-这里没有竞态" tabindex="-1">八、验证与度量：怎么证明“这里没有竞态” <a class="header-anchor" href="#八、验证与度量-怎么证明-这里没有竞态" aria-label="Permalink to &quot;八、验证与度量：怎么证明“这里没有竞态”&quot;">​</a></h2><p> 并发缺陷的难点在于“测试通过”几乎不提供信息：它只在特定交错下出现，而交错由中断时序、优化等级、 编译器版本共同决定。可操作的验证手段有四层。第一层是静态证据：ISR 调用图、共享变量清单、 每个共享变量的写者数量、每个访问点的内存序，做成一张表逐项评审。第二层是编译产物：反汇编检查 关键循环里是否真的重新加载了标志，原子操作是否生成了预期指令，有没有意外的库调用。 第三层是运行期度量：用 DWT 周期计数器测临界区长度，用 GPIO 翻转配合逻辑分析仪测中断延迟与抖动， 用事件计数核对“ISR 触发次数 = 主循环处理次数 + 明确丢弃数”。第四层是压力与注入：在主机侧用 <code>-fsanitize=thread</code> 跑算法模型（它能识别 C11 原子并报告普通数据竞争）， 在目标侧人为提高中断频率、拉长临界区、注入随机延迟，把窗口放大后再观察。 </p><p> 度量的意义在于把“感觉很短”变成数字。比如临界区长度可以用 <code>DWT-&gt;CYCCNT</code> 在进入和退出时各读一次，差值就是周期数；中断延迟可以用 “ISR 入口翻转 GPIO”与“触发源边沿”在逻辑分析仪上的时间差来测。要注意测量本身会改变时序： GPIO 翻转和计数器读取都有开销，测出的值应理解为上界，而不是精确值。发布前至少要做一次 <code>-O0</code> 与 <code>-O2</code> 的对照，以及“加打印/不加打印”的对照，确认没有代码生成敏感的路径。 </p><div class="callout tip"><div class="c-title">评审时问三个问题</div><p>这个变量有几个写者？写者之间靠什么建立顺序？读者拿到值的时候，值依赖的其他数据是否也已经可见？三个问题里任何一个答不上来，就说明这段同步还没有被证明，只是还没出错。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><div class="steps"><ol><li><strong>列出共享变量清单。</strong>每个 ISR 与主循环共享的变量标注写者、读者、同步方式、最坏访问频率；没有标注的视为未评审。</li><li><strong>标志用原子或模式化写法。</strong>需要逐次处理的事件用事件计数，不用布尔标志；布尔标志只用于可合并事件，且注明“丢失可接受”。</li><li><strong>检查编译产物。</strong>轮询循环反汇编确认每次迭代都重新加载；原子操作确认无 <code>__atomic_*</code> 库调用；关键路径确认 DMB/LDAR 位置正确。</li><li><strong>区分编译器屏障与 CPU 屏障。</strong>只挡编译器用 <code>atomic_signal_fence</code>；共享数据发布、DMA 描述符交接用 DMB；改 MPU/VTOR/cache 后用 DSB+ISB。</li><li><strong>ISR 不自旋、不阻塞、不分配。</strong>检查 ISR 调用图里没有互斥量、<code>HAL_Delay</code>、<code>malloc</code>、<code>printf</code>；队列满时丢弃并计数。</li><li><strong>临界区保存并恢复状态。</strong>用 PRIMASK/BASEPRI 的保存-恢复写法而不是无条件开中断；临界区长度用周期计数器量过，写进实时预算。</li><li><strong>测量而不是估计。</strong>中断延迟、临界区长度、ISR 执行时间都有实测数字；<code>-O0</code> 与 <code>-O2</code> 行为一致。</li><li><strong>压力与注入。</strong>提高中断频率、注入随机延迟、跑长稳测试；事件计数核对无静默丢失；异常路径有看门狗与故障记录。</li></ol></div><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><div class="rel-links"><a href="/embedded/05-modern-c/modern-c-language.html">现代嵌入式 C：标准边界、_Atomic、对齐与未定义行为</a><a href="/embedded/05-modern-c/memory-stack-heap.html">内存、栈与堆：中断栈溢出、栈预算与静态池</a><a href="/embedded/01-foundation/interrupts-concurrency.html">中断与并发基础：NVIC、延迟计算与临界区</a><a href="/embedded/01-foundation/embedded-c.html">嵌入式 C 基础：volatile 边界与 MMIO 读改写</a><a href="/embedded/05-modern-c/index.html">05 现代 C 与工程化 · 板块首页</a></div><div class="sources"><ol><li>ISO/IEC 9899:2011 与 9899:2018 中关于 <code>volatile</code> 限定符、程序执行顺序与 <code>stdatomic.h</code> 原子操作及内存序的公开条款（A）。</li><li>Arm《Armv7-M Architecture Reference Manual》与 ARMv8-M 架构手册中 DMB/DSB/ISB、独占访问与内存类型的说明（A）。</li><li>GCC 与 Clang 官方文档中 <code>__atomic</code> 内建、<code>stdatomic.h</code> 实现与 <code>-fsanitize=thread</code> 的说明（A）。</li><li>CMSIS-Core 文档中 <code>__DMB</code>/<code>__DSB</code>/<code>__ISB</code>、PRIMASK/BASEPRI 访问函数与 Cortex-M 异常模型说明（B）。</li><li>newlib 与 GNU Arm 工具链文档中 reent 结构、<code>printf</code> 锁与 <code>strtok_r</code> 的说明；以及 DWT 周期计数器用于实时度量的应用笔记（B）。</li><li>本文第一节的挂起故障、清标志丢事件与 64 位撕裂读案例，以及第七节的优先级反转数字，来自脱敏项目记录与现场统计（D）；量级测量在 Cortex-M4 168 MHz 开发板上用 DWT 完成（C）。</li></ol></div>`,23)])])}const m=r(n,[["render",l]]);export{f as __pageData,m as default};
