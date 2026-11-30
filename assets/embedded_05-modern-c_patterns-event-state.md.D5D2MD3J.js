import{_ as o,o as r,c as d,a6 as e,j as t}from"./chunks/framework.CQJJZeXE.js";const f=JSON.parse('{"title":"事件、状态机与命令队列：把并发收进一个事件循环","description":"以一次告警丢失与连接状态错乱的事故为线索，拆解事件模型与所有权、表驱动状态机、层次状态机、事件队列、命令模式、观察者与发布订阅在 MCU 上的开销与取舍，给出连接/采集/告警状态机的完整实现、迁移对覆盖测试法与故障注入方法。","frontmatter":{"title":"事件、状态机与命令队列：把并发收进一个事件循环","description":"以一次告警丢失与连接状态错乱的事故为线索，拆解事件模型与所有权、表驱动状态机、层次状态机、事件队列、命令模式、观察者与发布订阅在 MCU 上的开销与取舍，给出连接/采集/告警状态机的完整实现、迁移对覆盖测试法与故障注入方法。","outline":[2,3]},"headers":[],"relativePath":"embedded/05-modern-c/patterns-event-state.md","filePath":"embedded/05-modern-c/patterns-event-state.md","lastUpdated":1796043008000}'),s={name:"embedded/05-modern-c/patterns-event-state.md"};function i(c,n,a,l,_,p){return r(),d("div",null,[...n[0]||(n[0]=[e(`<header class="doc-head"><div class="eyebrow">嵌入式 · 05 现代 C · 设计模式</div><h1>事件、状态机与命令队列：把并发收进一个事件循环</h1><p class="doc-lead"> MCU 上的并发很少是“多线程难题”，更多是“谁在什么上下文里改了哪个状态”。中断里直接发告警、任务里直接改连接标志、回调里回调另一回调，最后系统行为只能靠现场复现来猜。本篇把事件、状态机与命令三条通路分开：事件是已经发生的事实，命令是希望发生的意图，状态机是决定“现在该做什么”的唯一地方。每一节都给出可落地的 C 结构、开销数量级与一个完整状态机的测试方法。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-MOD-EVENT</span><span class="chip">维度：事件驱动 / 状态机 / 并发收敛</span><span class="chip tone-brand">适用：Cortex-M 裸机与 RTOS、事件率 10 Hz 至 10 kHz</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-11-30</span><span class="chip">复核状态：草稿</span></div></header><h2 id="一、工程现场-告警丢了-13-条-连接状态却显示-在线" tabindex="-1">一、工程现场：告警丢了 13 条，连接状态却显示“在线” <a class="header-anchor" href="#一、工程现场-告警丢了-13-条-连接状态却显示-在线" aria-label="Permalink to &quot;一、工程现场：告警丢了 13 条，连接状态却显示“在线”&quot;">​</a></h2><p>某 32 路环境采集终端（脱敏项目）在客户现场出现两类问题：一是服务器每小时应收到 2,880 条上报，实测少 13 条左右，且丢失集中在压缩机启停、4G 信号切换的时段；二是设备面板显示“已连接”，服务器却连续几小时收不到数据，远程复位才恢复。固件约 2.6 万行，FreeRTOS 上跑 6 个任务，ADC 由 DMA 半满/全满中断驱动，采样率 200 Hz。</p><p>把日志和代码对照后，根因链有四段。第一段，DMA 完成中断里直接调用 <code>alarm_check()</code>，后者发现超阈值就调用 <code>comm_send_alarm()</code>，而这个函数走 4G 模组的 AT 通道同步等待应答，最坏 120 ms。中断被拉长后，同优先级的 1 kHz 控制中断被推迟，UART 接收 FIFO 溢出，丢失 37 帧，其中就包含服务器下发的确认。第二段，告警去重用一个全局的 4 深度数组，满了两条告警就被静默丢弃，没有计数也没有日志。第三段，连接状态 <code>s_link_state</code> 是普通 <code>uint8_t</code> 全局变量，4G 任务在写、显示任务在读，编译器把读优化进寄存器，显示任务看到的永远是旧值。第四段，连接状态机没有“发送超时”这条迁移，AT 通道卡住后状态停在 <code>ST_STREAMING</code>，重连逻辑永远不会触发。</p><p>返工后的结构并不复杂：中断只把 24 字节的采样事件投进单生产者单消费者队列；一个事件任务做唯一的状态决策；告警发送变成命令，由通信任务异步执行；连接状态机补上超时与退避迁移；所有状态变更只发生在事件任务里。改版后告警端到端延迟从最坏 900 ms 降到 35 ms（P99），72 小时压力测试丢失 0 条，状态错乱归零，代价是 1.6 KB Flash 与 3.1 KB RAM。这个案例说明：MCU 上的“并发问题”，多数时候是“上下文与状态所有权没有定义”。</p><div class="callout key"><div class="c-ico" aria-hidden="true">◆</div><div class="c-body"><span class="c-title">先定义“谁拥有状态”，再谈用不用 RTOS</span><p>一个状态变量如果允许两个上下文写，它就需要锁、原子操作或消息传递三选一；如果只允许一个上下文写，其他上下文只能投递事件，那么绝大多数竞态在结构上就不存在了。事件驱动架构的核心不是队列，而是“单一写者”这条纪律。</p></div></div><h2 id="二、事件模型-类型、载荷与所有权" tabindex="-1">二、事件模型：类型、载荷与所有权 <a class="header-anchor" href="#二、事件模型-类型、载荷与所有权" aria-label="Permalink to &quot;二、事件模型：类型、载荷与所有权&quot;">​</a></h2><p>事件是对“已经发生的事实”的描述，必须满足三个条件：不可变、自包含、可延迟处理。不可变意味着消费者不能改事件内容；自包含意味着事件不依赖生产者栈上的临时数据；可延迟意味着事件进入队列后，生产者可以立刻返回。违反任何一条，队列就会变成悬空指针与数据竞争的温床。常见错误是把 <code>char *</code> 缓冲区指针塞进事件，中断返回后指针指向的栈已经复用，消费者读到的就是垃圾。</p><pre><code>typedef enum {
    EV_NONE = 0,
    EV_TICK,            /* 1 s 周期 */
    EV_SAMPLE,          /* ADC 采样完成，200 Hz */
    EV_LINK_UP,         /* 模组注册成功 */
    EV_LINK_DOWN,       /* 链路断开 */
    EV_ALARM_RAISE,     /* 阈值持续超限 */
    EV_ALARM_CLEAR,     /* 阈值持续恢复 */
    EV_CMD_DONE,        /* 命令执行完成 */
    EV_STOP
} ev_type_t;

typedef struct {
    ev_type_t type;
    uint8_t   src;      /* 事件源编号，便于统计 */
    uint16_t  seq;      /* 单调序号，用于丢包检测 */
    uint32_t  ts_ms;    /* 发生时刻，不是处理时刻 */
    union {
        int32_t  i32;
        uint32_t u32;
        float    f32;
        uint8_t  raw[12];
    } u;
} event_t;              /* 2 + 1 + 1 + 2 + 4 + 12 = 24 B（含对齐） */</code></pre><p>载荷用 <code>union</code> 而不是 <code>void *</code>，是为了让事件在队列里按值传递，生命周期与生产者解耦。24 字节的事件在 64 深度队列里占 1,536 字节 RAM，对 64 KB RAM 的 MCU 可以接受；如果 RAM 紧张，可以把 <code>raw[12]</code> 缩到 8 字节，或者对大块数据改成“事件携带池索引”，由消费者归还。原则是：小数据按值，大数据走池，永远不要传栈指针。</p><p>队列深度不是拍脑袋，用排队论估一个下界。设事件平均到达率 λ、单事件平均处理时间 S，则系统利用率 ρ = λ × S，平均排队长度约为 ρ / (1 − ρ)（M/M/1 近似，仅用于量级估计）。更实用的是突发法：统计最坏 1 秒内的事件数，再留 2 倍余量。以本案例为例：4 路传感器 × 60 Hz = 240 事件/秒，单事件处理 2 ms，ρ = 0.48；链路重连瞬间 50 ms 内涌入 40 个事件，队列至少要有 40 个空位，取 64 并留出 60 % 余量。若队列满，必须有明确的丢弃策略与计数器，不能静默丢。</p><pre><code>队列深度估算（案例）：
  λ = 4 路 × 60 Hz = 240 事件/s
  S = 2.0 ms/事件 → ρ = 240 × 0.002 = 0.48
  突发：重连时 50 ms 内 40 个事件 → 需要 ≥ 40 个空位
  取 2 的幂 64，RAM = 64 × 24 B = 1,536 B
  余量 = (64 − 40) / 64 = 37.5 %

若事件率升到 1 kHz、S 不变：ρ = 2.0，队列必然溢出，
  此时必须合并事件（同类型只保留最新值）或提高处理能力，而不是加深队列。</code></pre><p>中断与任务之间最省资源的队列是单生产者单消费者（SPSC）环形队列：一个写指针、一个读指针、2 的幂容量、掩码取模。写入方只改 <code>head</code>，读取方只改 <code>tail</code>，不需要关中断；但要注意编译器和 CPU 的乱序，写数据与更新指针之间要有释放语义，读指针与读数据之间要有获取语义。Cortex-M 上常用 <code>__DMB()</code> 或 C11 的 <code>atomic_store_explicit</code>，具体取舍见并发与原子一节，这里只强调：<code>volatile</code> 只保证不被优化掉，不保证顺序。</p><div class="table-wrap"><table class="data"><caption>表 1：事件投递方式的取舍（条件：单核 Cortex-M、ISR 与任务混合、事件 8 至 64 B、事件率不超过 10 kHz；时间为 168 MHz 量级，C/D 级估算）</caption><thead><tr><th>方式</th><th>典型延迟</th><th>RAM 成本</th><th>能否跨上下文</th><th>适用与边界</th></tr></thead><tbody><tr><td>全局标志 + 主循环轮询</td><td>一个循环周期，1 至 20 ms</td><td>最小，1 至 4 B</td><td>可以，但只能表达“发生过”</td><td>单事件、允许合并的低速场景</td></tr><tr><td>SPSC 环形队列</td><td>入队 0.3 至 1 µs，出队同量级</td><td>24 B × 深度</td><td>可以，保序、可携带载荷</td><td>ISR 到任务、采样数据、绝大多数场景</td></tr><tr><td>RTOS 队列</td><td>入队约 1 至 3 µs（含关中断）</td><td>控制块 + 元素 × 深度</td><td>可以，支持阻塞与超时</td><td>任务间通信、需要阻塞等待</td></tr><tr><td>任务通知</td><td>约 0.5 µs</td><td>每任务 4 至 8 B</td><td>可以，ISR 版本可用</td><td>单值事件、计数通知；不适合多类型事件</td></tr><tr><td>直接函数调用</td><td>几十 ns 至数百 ns</td><td>无</td><td>不行，调用者上下文执行</td><td>同上下文、可重入、确定短小的处理</td></tr></tbody></table></div><h2 id="三、表驱动状态机-把迁移写成数据" tabindex="-1">三、表驱动状态机：把迁移写成数据 <a class="header-anchor" href="#三、表驱动状态机-把迁移写成数据" aria-label="Permalink to &quot;三、表驱动状态机：把迁移写成数据&quot;">​</a></h2><p>状态机的本质是一张“当前状态 × 事件 → 下一状态 + 动作”的表。写成 <code>switch</code> 嵌套也能工作，但迁移逻辑散落在代码里，评审时看不出全貌，加一个状态要改多处。表驱动把迁移抽成只读数据：状态、事件、下一状态、动作函数四个字段一行，遍历匹配即可。收益是迁移可枚举、可打印、可由测试生成用例；代价是一次线性查找与一个函数指针调用。</p><pre><code>typedef struct fsm_ctx fsm_ctx_t;

typedef struct {
    uint8_t  state;
    uint8_t  event;
    uint8_t  next;
    void   (*action)(fsm_ctx_t *ctx, const event_t *e);
} fsm_row_t;

typedef struct fsm_ctx {
    uint8_t  state;
    uint32_t state_since_ms;
    uint32_t drop_count;
    /* 业务字段省略 */
} fsm_ctx_t;

static const fsm_row_t g_rows[] = {
    { ST_IDLE,       EV_START,       ST_CONNECTING, act_connect },
    { ST_CONNECTING, EV_LINK_UP,     ST_STREAMING,  act_stream_on },
    { ST_CONNECTING, EV_TICK,        ST_CONNECTING, act_conn_timeout },
    { ST_STREAMING,  EV_SAMPLE,      ST_STREAMING,  act_sample },
    { ST_STREAMING,  EV_LINK_DOWN,   ST_DEGRADED,   act_link_lost },
    { ST_STREAMING,  EV_ALARM_RAISE, ST_ALARM,      act_alarm_on },
    { ST_ALARM,      EV_SAMPLE,      ST_ALARM,      act_sample },
    { ST_ALARM,      EV_ALARM_CLEAR, ST_STREAMING,  act_alarm_off },
    { ST_ALARM,      EV_LINK_DOWN,   ST_DEGRADED,   act_link_lost },
    { ST_DEGRADED,   EV_LINK_UP,     ST_STREAMING,  act_resume },
    { ST_DEGRADED,   EV_TICK,        ST_DEGRADED,   act_backoff },
    { ST_ANY,        EV_STOP,        ST_IDLE,       act_stop },
};

void fsm_dispatch(fsm_ctx_t *c, const event_t *e)
{
    for (size_t i = 0; i &lt; sizeof g_rows / sizeof g_rows[0]; ++i) {
        const fsm_row_t *r = &amp;g_rows[i];
        if ((r-&gt;state == c-&gt;state || r-&gt;state == ST_ANY) &amp;&amp;
            r-&gt;event == e-&gt;type) {
            if (r-&gt;action != NULL) {
                r-&gt;action(c, e);      /* 动作先执行，可读取旧状态 */
            }
            if (r-&gt;next != c-&gt;state) {
                c-&gt;state = r-&gt;next;
                c-&gt;state_since_ms = e-&gt;ts_ms;
            }
            return;
        }
    }
    c-&gt;drop_count++;
}</code></pre><p>这段代码有四个设计决定需要明确写进注释。第一，<code>ST_ANY</code> 匹配优先级：通配行放在表尾，否则会抢走具体迁移；上面的实现按顺序匹配，所以 <code>ST_ANY</code> 必须最后。第二，动作与状态更新的顺序：先动作、后改状态，动作里读到的是旧状态；如果动作需要知道新状态，改成先改后执行，但不能两种混用。第三，未处理事件不崩溃，只累加计数并上报；静默丢弃是现场最难查的问题之一。第四，<code>EV_STOP</code> 这类高优先级事件要允许从任何状态复位，否则故障时无法优雅停机。</p><p>规模与开销要算清楚。若状态 6 个、事件 12 个，稀疏表只有 12 至 20 行，每行 10 字节左右（含对齐），约 200 字节 Flash，最坏遍历 20 行、每行约 4 个周期比较，加上间接调用约 90 个周期，168 MHz 下约 0.54 µs；事件率 500 Hz 时占 CPU 约 0.027 %。若用二维矩阵 <code>g[state][event]</code>，查找是两次索引，约 8 个周期，但 6 × 12 × 4 字节 = 288 字节，且大部分是空项。若所有迁移都写成 <code>switch</code>，代码通常膨胀到 1 KB 以上，还难以枚举。结论：状态与事件都少、事件率不高的 MCU 场景，稀疏表几乎总是划算的；事件率超过 10 kHz 或状态机极深时，才需要生成器或矩阵优化。</p><div class="table-wrap"><table class="data"><caption>表 2：四种状态机实现的取舍（条件：Cortex-M、状态数不超过 16、事件数不超过 32、事件率不超过 10 kHz；代码与时间为相对量级，C/D 级）</caption><thead><tr><th>实现</th><th>可读性</th><th>Flash 量级</th><th>派发开销</th><th>适用与边界</th></tr></thead><tbody><tr><td>嵌套 switch</td><td>迁移多时迅速变差</td><td>0.8 至 2 KB</td><td>最低，直接跳转</td><td>状态少于 4、迁移少于 8 的小逻辑</td></tr><tr><td>稀疏迁移表</td><td>好，迁移可枚举</td><td>每行约 10 B</td><td>O(n) 线性查找</td><td>通用 MCU 状态机，尤其需要测试生成的场景</td></tr><tr><td>二维矩阵</td><td>中，空项多</td><td>状态 × 事件 × 4 B</td><td>O(1)，两次索引</td><td>事件密集、事件率高、状态数少</td></tr><tr><td>代码生成</td><td>取决于模板质量</td><td>接近 switch</td><td>O(1)</td><td>状态机上百、需与图形模型同步的复杂产品</td></tr></tbody></table></div>`,20),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 760 430",role:"img","aria-label":"事件驱动管线示意图：DMA 中断只把采样事件写入单生产者单消费者环形队列，事件任务作为唯一消费者做状态决策，普通事件进入状态机，意图类请求进入命令队列由通信任务执行；图中标注了各段延迟预算与 24 字节事件的内存成本"},[t("text",{x:"20",y:"24","font-size":"14","font-weight":"600",fill:"currentColor"},"中断只投递事实，任务做唯一决策"),t("line",{x1:"20",y1:"66",x2:"740",y2:"66",stroke:"currentColor","stroke-width":"0.8","stroke-dasharray":"4 4"}),t("text",{x:"20",y:"58","font-size":"9",fill:"currentColor"},"中断上下文"),t("text",{x:"20",y:"82","font-size":"9",fill:"currentColor"},"任务上下文"),t("rect",{x:"24",y:"96",width:"150",height:"76",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"40",y:"118","font-size":"10","font-weight":"600",fill:"currentColor"},"DMA 半满/全满 ISR"),t("text",{x:"40",y:"136","font-size":"8",fill:"currentColor"},"读计数器、组 24 B 事件"),t("text",{x:"40",y:"152","font-size":"8",fill:"currentColor"},"入队后立刻返回"),t("text",{x:"40",y:"166","font-size":"8",fill:"currentColor"},"预算：小于 2 µs"),t("rect",{x:"214",y:"96",width:"160",height:"76",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"230",y:"118","font-size":"10","font-weight":"600",fill:"currentColor"},"SPSC 环形队列"),t("text",{x:"230",y:"136","font-size":"8",fill:"currentColor"},"64 深度 × 24 B = 1,536 B"),t("text",{x:"230",y:"152","font-size":"8",fill:"currentColor"},"head 只由 ISR 写"),t("text",{x:"230",y:"166","font-size":"8",fill:"currentColor"},"tail 只由任务写"),t("rect",{x:"414",y:"96",width:"150",height:"76",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"430",y:"118","font-size":"10","font-weight":"600",fill:"currentColor"},"事件任务"),t("text",{x:"430",y:"136","font-size":"8",fill:"currentColor"},"唯一的状态写者"),t("text",{x:"430",y:"152","font-size":"8",fill:"currentColor"},"每轮最多处理 8 个事件"),t("text",{x:"430",y:"166","font-size":"8",fill:"currentColor"},"单事件预算 2 ms"),t("rect",{x:"604",y:"96",width:"136",height:"76",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"620",y:"118","font-size":"10","font-weight":"600",fill:"currentColor"},"表驱动状态机"),t("text",{x:"620",y:"136","font-size":"8",fill:"currentColor"},"状态 × 事件 → 动作"),t("text",{x:"620",y:"152","font-size":"8",fill:"currentColor"},"迁移可枚举、可测试"),t("text",{x:"620",y:"166","font-size":"8",fill:"currentColor"},"派发约 0.5 µs"),t("line",{x1:"174",y1:"134",x2:"214",y2:"134",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"214,134 206,130 206,138",fill:"currentColor"}),t("line",{x1:"374",y1:"134",x2:"414",y2:"134",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"414,134 406,130 406,138",fill:"currentColor"}),t("line",{x1:"564",y1:"134",x2:"604",y2:"134",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"604,134 596,130 596,138",fill:"currentColor"}),t("rect",{x:"414",y:"230",width:"150",height:"66",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.4","stroke-dasharray":"5 3"}),t("text",{x:"430",y:"250","font-size":"10","font-weight":"600",fill:"currentColor"},"命令队列"),t("text",{x:"430",y:"268","font-size":"8",fill:"currentColor"},"16 B/条，16 深度"),t("text",{x:"430",y:"284","font-size":"8",fill:"currentColor"},"通信任务单消费者"),t("rect",{x:"604",y:"230",width:"136",height:"66",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"620",y:"250","font-size":"10","font-weight":"600",fill:"currentColor"},"通信任务"),t("text",{x:"620",y:"268","font-size":"8",fill:"currentColor"},"4G/串口 AT 通道"),t("text",{x:"620",y:"284","font-size":"8",fill:"currentColor"},"失败重试与退避"),t("line",{x1:"489",y1:"172",x2:"489",y2:"230",stroke:"currentColor","stroke-width":"1.2","stroke-dasharray":"4 3"}),t("polygon",{points:"489,230 485,222 493,222",fill:"currentColor"}),t("line",{x1:"564",y1:"263",x2:"604",y2:"263",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"604,263 596,259 596,267",fill:"currentColor"}),t("text",{x:"24",y:"218","font-size":"9",fill:"currentColor"},"延迟预算：采样到告警发出 = 采样 5 ms + 入队 1 µs + 排队小于 16 ms + 派发 1 µs + 发送 35 ms"),t("text",{x:"24",y:"340","font-size":"9",fill:"currentColor"},"故障边界：队列满时丢弃最旧事件并计数；禁止从 ISR 直接调用可能阻塞的发送函数。"),t("text",{x:"24",y:"362","font-size":"9",fill:"currentColor"},"状态只允许事件任务写；其他上下文想改变状态，只能投事件或命令。"),t("text",{x:"24",y:"384","font-size":"9",fill:"currentColor"},"命令与事件分开：事件描述“发生了什么”，命令描述“请做什么”，后者需要去重与确认。")]),t("figcaption",null,"图 1：事件驱动管线的上下文边界与延迟预算。中断只做拷贝与入队，任务做唯一状态决策；需要对外部设备产生动作的请求走命令队列，避免在状态机里阻塞。")],-1),e(`<h2 id="四、层次状态机-父状态收掉公共迁移" tabindex="-1">四、层次状态机：父状态收掉公共迁移 <a class="header-anchor" href="#四、层次状态机-父状态收掉公共迁移" aria-label="Permalink to &quot;四、层次状态机：父状态收掉公共迁移&quot;">​</a></h2><p>当多个状态共享同一批迁移时，扁平表会迅速膨胀。例如连接、采集、告警三个状态都要响应 <code>EV_LINK_DOWN</code> 与 <code>EV_STOP</code>，扁平做法是每个状态各写一行，状态越多重复越多；层次状态机（HSM）把这些公共迁移放到父状态，子状态只处理自己特有的迁移，未处理事件沿父链冒泡。代价是派发多一层循环与进入/退出动作的顺序管理，收益是迁移数量与重复代码显著下降。</p><pre><code>typedef struct hsm_ctx hsm_ctx_t;

typedef struct {
    uint8_t  parent;
    void   (*entry)(hsm_ctx_t *ctx);
    void   (*exit)(hsm_ctx_t *ctx);
    bool   (*on_event)(hsm_ctx_t *ctx, const event_t *e);  /* true 表示已处理 */
} hsm_state_t;

static const hsm_state_t g_states[ST_COUNT] = {
    [ST_ROOT]       = { ST_NONE,   NULL, NULL, root_on_event },
    [ST_CONNECTING] = { ST_ROOT,   conn_entry, conn_exit, conn_on_event },
    [ST_STREAMING]  = { ST_ROOT,   stream_entry, stream_exit, stream_on_event },
    [ST_ALARM]      = { ST_ROOT,   alarm_entry, alarm_exit, alarm_on_event },
    [ST_DEGRADED]   = { ST_ROOT,   deg_entry, deg_exit, deg_on_event },
};

bool hsm_dispatch(hsm_ctx_t *c, const event_t *e)
{
    uint8_t s = c-&gt;state;
    for (int depth = 0; depth &lt; HSM_MAX_DEPTH &amp;&amp; s != ST_NONE; ++depth) {
        const hsm_state_t *st = &amp;g_states[s];
        if (st-&gt;on_event != NULL &amp;&amp; st-&gt;on_event(c, e)) {
            return true;
        }
        s = st-&gt;parent;      /* 未处理，冒泡到父状态 */
    }
    return false;
}</code></pre><p>进入与退出动作是 HSM 最容易写错的部分。规则是：迁移时先执行从当前状态到最近公共祖先（LCA）路径上所有状态的 <code>exit</code>，顺序由子到父；再执行从 LCA 到目标状态路径上所有状态的 <code>entry</code>，顺序由父到子。若直接跳到兄弟状态，公共父状态的 entry/exit 不应该执行，否则会把父状态维护的资源反复初始化。工程上可以先用固定根节点简化（所有状态都是根的子状态），但一旦出现两层以上嵌套，就必须实现 LCA 计算，否则资源泄漏与重复初始化会以“偶发”形式出现。</p><p>开销可以按最坏链长估算。假设最大深度 4、每层处理函数平均 1.5 µs，则单事件最坏 6 µs；事件率 500 Hz 时占 CPU 约 0.3 %，可以接受。若事件率到 5 kHz，最坏 30 ms/s 即 3 %，仍然可控；真正的问题在延迟：如果父状态处理函数里做了阻塞动作（例如重连），子状态的事件就会被拖住。因此 HSM 的约束与扁平状态机一样：处理函数必须短小，阻塞动作一律转成命令或延后执行。</p><p>什么情况下值得上 HSM？三个信号。第一，公共迁移重复出现三次以上，且每加一个状态就要复制一遍。第二，状态之间存在明显的“模式”层次，例如“已连接”下分“采集/告警”，“未连接”下分“重连/休眠”，父层有独立资源（定时器、通信句柄）。第三，团队需要把状态图给非软件人员评审，层次图比扁平日志更接近人的理解。反之，状态少于 5 个、没有共享迁移的逻辑，用扁平表更简单直接，强行套 HSM 只会增加调试成本。</p>`,6),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 760 430",role:"img","aria-label":"层次状态机示意图：根状态下有 COMMON 父状态负责链路断开、停止与心跳等公共迁移，其下是连接中、采集流、告警三个子状态；链路断开统一迁移到降级状态，子状态只处理采样、告警等专属事件，未处理事件沿 parent 链冒泡"},[t("text",{x:"20",y:"24","font-size":"14","font-weight":"600",fill:"currentColor"},"公共迁移上移到父状态，子状态只写差异"),t("rect",{x:"60",y:"58",width:"620",height:"212",rx:"6",fill:"none",stroke:"currentColor","stroke-width":"1.6"}),t("text",{x:"76",y:"78","font-size":"10","font-weight":"600",fill:"currentColor"},"COMMON 父状态：EV_LINK_DOWN → 降级；EV_STOP → 停止；EV_TICK → 心跳"),t("rect",{x:"88",y:"100",width:"150",height:"72",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"104",y:"122","font-size":"10","font-weight":"600",fill:"currentColor"},"CONNECTING"),t("text",{x:"104",y:"140","font-size":"8",fill:"currentColor"},"EV_LINK_UP → 采集流"),t("text",{x:"104",y:"156","font-size":"8",fill:"currentColor"},"10 s 超时 → 重试"),t("rect",{x:"300",y:"100",width:"150",height:"72",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"316",y:"122","font-size":"10","font-weight":"600",fill:"currentColor"},"STREAMING"),t("text",{x:"316",y:"140","font-size":"8",fill:"currentColor"},"EV_SAMPLE → 处理数据"),t("text",{x:"316",y:"156","font-size":"8",fill:"currentColor"},"EV_ALARM_RAISE → 告警"),t("rect",{x:"512",y:"100",width:"150",height:"72",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"528",y:"122","font-size":"10","font-weight":"600",fill:"currentColor"},"ALARM"),t("text",{x:"528",y:"140","font-size":"8",fill:"currentColor"},"EV_SAMPLE → 继续采集"),t("text",{x:"528",y:"156","font-size":"8",fill:"currentColor"},"EV_ALARM_CLEAR → 回流"),t("line",{x1:"238",y1:"136",x2:"300",y2:"136",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"300,136 292,132 292,140",fill:"currentColor"}),t("text",{x:"242",y:"130","font-size":"7",fill:"currentColor"},"LINK_UP"),t("line",{x1:"450",y1:"136",x2:"512",y2:"136",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"512,136 504,132 504,140",fill:"currentColor"}),t("text",{x:"456",y:"130","font-size":"7",fill:"currentColor"},"ALARM_RAISE"),t("line",{x1:"512",y1:"158",x2:"450",y2:"158",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"450,158 458,154 458,162",fill:"currentColor"}),t("text",{x:"452",y:"172","font-size":"7",fill:"currentColor"},"ALARM_CLEAR"),t("rect",{x:"300",y:"232",width:"150",height:"60",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.4","stroke-dasharray":"5 3"}),t("text",{x:"316",y:"252","font-size":"10","font-weight":"600",fill:"currentColor"},"DEGRADED"),t("text",{x:"316",y:"270","font-size":"8",fill:"currentColor"},"退避 1/2/4/8/16/30 s"),t("text",{x:"316",y:"284","font-size":"8",fill:"currentColor"},"EV_LINK_UP → 恢复采集"),t("line",{x1:"375",y1:"172",x2:"375",y2:"232",stroke:"currentColor","stroke-width":"1.2","stroke-dasharray":"4 3"}),t("polygon",{points:"375,232 371,224 379,224",fill:"currentColor"}),t("text",{x:"382",y:"206","font-size":"8",fill:"currentColor"},"任一子状态 EV_LINK_DOWN（父状态统一处理）"),t("text",{x:"20",y:"308","font-size":"9",fill:"currentColor"},"冒泡规则：子状态 on_event 返回 false 时沿 parent 上移，最多 HSM_MAX_DEPTH 层；返回 true 立即停止。"),t("text",{x:"20",y:"330","font-size":"9",fill:"currentColor"},"进入/退出顺序：exit 由子到父执行到 LCA，entry 由父到子执行到目标状态；公共父状态不重复初始化。"),t("text",{x:"20",y:"352","font-size":"9",fill:"currentColor"},"收益量化：3 个公共事件 × 5 个子状态 = 15 行扁平迁移，上移后约 3 行；代价是每事件最多多 3 次函数调用。"),t("text",{x:"20",y:"374","font-size":"9",fill:"currentColor"},"边界：深度超过 5 层、或处理函数内阻塞，会放大延迟；HSM 不解决阻塞，只解决重复。")]),t("figcaption",null,"图 2：层次状态机的公共迁移与冒泡。把链路断开、停止、心跳上移到父状态后，子状态只保留专属迁移；收益是迁移数量下降，代价是派发链变长与进入/退出顺序管理。")],-1),e(`<h2 id="五、事件队列与命令模式-把-做什么-和-何时做-分开" tabindex="-1">五、事件队列与命令模式：把“做什么”和“何时做”分开 <a class="header-anchor" href="#五、事件队列与命令模式-把-做什么-和-何时做-分开" aria-label="Permalink to &quot;五、事件队列与命令模式：把“做什么”和“何时做”分开&quot;">​</a></h2><p>事件与命令必须分开，这是 MCU 事件驱动架构里最容易被忽略的一条。事件描述“已经发生的事实”：采样完成、链路断开、告警触发；它不需要确认，可以被合并、丢弃旧值、多播。命令描述“希望发生的意图”：设置阈值、开始校准、上报一帧；它需要去重、确认、超时与重试，失败还要知道失败原因。如果把两者混在一个队列里，通信失败的重试会阻塞采样事件的处理，状态机会因为等待确认而卡死。</p><pre><code>typedef enum {
    CMD_SET_THRESHOLD = 1,
    CMD_START_CAL,
    CMD_REPORT_NOW,
    CMD_RESET_MODEM
} cmd_id_t;

typedef struct {
    cmd_id_t id;
    uint16_t seq;                 /* 幂等键：重复命令只执行一次 */
    uint8_t  len;
    uint8_t  payload[12];
    void   (*exec)(const struct command *cmd);
    void   (*done)(uint16_t seq, hal_err_t result);
} command_t;                      /* 20 B（含对齐） */

bool cmd_post(const command_t *cmd);   /* 入队，满则返回 false */
void cmd_task(void *arg);              /* 单消费者：取命令、执行、回调 done */</code></pre><p>命令对象的三个字段值得展开。第一，幂等键 <code>seq</code>：通信链路重发时，接收方按序号去重；没有幂等键，一次网络抖动就会让阈值被设置两次、校准被启动两次。第二，执行函数指针：命令携带“怎么做”，队列只负责“什么时候做”，这样新增命令不需要改队列与分发器。第三，完成回调：异步命令必须有结果通知，否则调用方只能轮询或假设成功。回调里只允许投事件，不允许再发命令，避免命令链无限嵌套。</p><p>端到端延迟要按最坏路径算，而不是平均路径。以告警为例：采样中断 5 ms 周期，事件入队 1 µs，事件任务每轮最多处理 8 个事件、单事件 2 ms，最坏排队 3 轮约 6 ms，派发 0.5 µs，告警判定 0.2 ms，命令入队 1 µs，通信任务取命令并发送 35 ms（含 AT 交互），合计约 46 ms。如果通信任务正在重连、退避 30 s，命令队列里的告警就会等 30 s；这时应该把告警通道与普通命令分开队列，或者给高优先级命令单独的通信上下文。平均延迟好看不代表最坏延迟可接受，告警类路径必须按 P99 甚至最大值设计。</p><div class="table-wrap"><table class="data"><caption>表 3：事件、命令与直接调用的边界（条件：单核 MCU、任务与 ISR 混合、存在外部通信；延迟为本文案例量级，D 级）</caption><thead><tr><th>维度</th><th>事件</th><th>命令</th><th>直接调用</th></tr></thead><tbody><tr><td>语义</td><td>已经发生的事实</td><td>希望发生的意图</td><td>立即执行的函数</td></tr><tr><td>是否需要确认</td><td>不需要，可丢可合并</td><td>需要，失败要重试或上报</td><td>同步返回，天然有结果</td></tr><tr><td>典型载体</td><td>24 B 事件结构 + 环形队列</td><td>20 B 命令对象 + 队列</td><td>函数调用</td></tr><tr><td>生产者</td><td>ISR、定时器、协议栈</td><td>状态机、界面、上层服务</td><td>任意</td></tr><tr><td>消费者</td><td>状态机任务</td><td>通信/执行任务</td><td>调用者自己</td></tr><tr><td>失败处理</td><td>计数并记录，必要时降级</td><td>超时、重试、幂等、上报</td><td>返回错误码，由调用者决定</td></tr><tr><td>禁止事项</td><td>携带栈指针、在 ISR 里阻塞处理</td><td>在状态机里同步等待结果</td><td>在 ISR 里调用可能阻塞的函数</td></tr></tbody></table></div><h2 id="六、观察者、回调与发布订阅-mcu-上的真实开销" tabindex="-1">六、观察者、回调与发布订阅：MCU 上的真实开销 <a class="header-anchor" href="#六、观察者、回调与发布订阅-mcu-上的真实开销" aria-label="Permalink to &quot;六、观察者、回调与发布订阅：MCU 上的真实开销&quot;">​</a></h2><p>观察者模式在 MCU 上的常见形态是一张静态订阅表：事件类型掩码、回调函数、上下文指针，发布者遍历表并调用匹配的回调。它适合“一个事件、多个消费者”的场景，例如采样完成事件同时驱动显示、记录、告警判断。但开销与风险都被低估：每次发布要遍历全部订阅者，回调在发布者的上下文执行，任何一个回调阻塞或重入都会影响其他订阅者。</p><pre><code>typedef struct {
    uint32_t   mask;                     /* 关心的事件类型位图 */
    void     (*cb)(void *ctx, const event_t *e);
    void      *ctx;
    uint8_t    active;
} subscriber_t;

static subscriber_t g_subs[8];

void pub_dispatch(const event_t *e)
{
    uint32_t bit = 1u &lt;&lt; (e-&gt;type &amp; 31u);
    for (size_t i = 0; i &lt; 8; ++i) {
        subscriber_t *s = &amp;g_subs[i];
        if (s-&gt;active &amp;&amp; (s-&gt;mask &amp; bit) != 0u) {
            s-&gt;cb(s-&gt;ctx, e);            /* 在发布者上下文同步执行 */
        }
    }
}</code></pre><p>先算空回调的成本。Cortex-M4、168 MHz、<code>-O2</code> 下，一次间接调用加掩码判断约 8 至 12 个周期，取 0.06 µs；8 个订阅者、200 事件/秒，总开销约 8 × 200 × 0.06 µs = 96 µs/s，占 CPU 0.006 %，可以忽略。真正决定成本的是回调里的工作：如果每个回调平均 30 µs，8 个订阅者就是 240 µs/事件，200 事件/秒即 48 ms/s，占 4.8 %，而且全部串行阻塞在发布者上下文。结论很直接：发布订阅的框架开销很小，回调内容才是预算大头；把重活放进回调，等于把发布者变成了串行执行器。</p><pre><code>发布订阅开销估算（168 MHz Cortex-M4，-O2）：
  空回调 + 掩码判断 ≈ 0.06 µs/订阅者
  8 订阅者 × 200 事件/s × 0.06 µs = 96 µs/s ≈ 0.006 % CPU
  若每个回调做 30 µs 工作：
  8 × 200 × 30 µs = 48,000 µs/s = 48 ms/s ≈ 4.8 % CPU
  且这 4.8 % 是串行的，会直接叠加到事件延迟上
  经验阈值：单次发布总回调预算不超过 200 µs，超过就改成投递到工作队列</code></pre><p>三个工程约束必须写进接口注释。第一，回调不得阻塞：不能在回调里等信号量、写 Flash、发 AT 命令；需要这些动作时，回调只投命令。第二，回调不得注销自己或他人：遍历过程中修改 <code>active</code> 会导致跳过或重复调用；正确做法是置删除标记，遍历结束后统一压缩。第三，回调的 <code>ctx</code> 生命周期必须长于订阅期：对象销毁前先注销，否则就是经典的悬空回调。现场最难查的“随机 HardFault”，相当一部分来自这三条。</p><div class="table-wrap"><table class="data"><caption>表 4：回调与发布订阅的开销量级（条件：168 MHz Cortex-M4、-O2、无 FPU 上下文切换、回调为空函数基准；实测口径为 GPIO 翻转加逻辑分析仪，C 级）</caption><thead><tr><th>形态</th><th>单次开销</th><th>上下文</th><th>风险</th><th>适用</th></tr></thead><tbody><tr><td>直接调用</td><td>约 0.01 至 0.02 µs</td><td>调用者</td><td>耦合紧，改动影响面大</td><td>同模块内的确定短逻辑</td></tr><tr><td>单个回调指针</td><td>约 0.03 至 0.05 µs</td><td>调用者</td><td>回调阻塞会拖慢调用者</td><td>驱动完成通知、单消费者</td></tr><tr><td>订阅表（8 项）</td><td>约 0.5 µs 空转</td><td>发布者</td><td>串行、重入、注销时序</td><td>多消费者、低频事件</td></tr><tr><td>发布到队列再分发</td><td>入队约 0.5 µs + 任务调度</td><td>独立任务</td><td>多一次拷贝与延迟</td><td>回调可能阻塞、需要隔离</td></tr></tbody></table></div><h2 id="七、完整实现-连接-采集-告警状态机" tabindex="-1">七、完整实现：连接/采集/告警状态机 <a class="header-anchor" href="#七、完整实现-连接-采集-告警状态机" aria-label="Permalink to &quot;七、完整实现：连接/采集/告警状态机&quot;">​</a></h2><p>把前面的零件组装成一个可运行的状态机：状态五个（空闲、连接中、采集中、告警、降级），事件八类，动作函数保持短小，所有阻塞动作以命令形式外发。关键设计点有四个：连接超时 10 s 后进入降级并指数退避；告警采用“连续 3 个样本超阈值才触发、连续 100 个样本恢复才清除”的滞回，避免边界抖动；采集中每 5 个样本做一次上报命令，而不是每个样本都发；降级状态只做重连与本地缓存，不丢采样事件。</p><pre><code>typedef enum {
    ST_IDLE = 0, ST_CONNECTING, ST_STREAMING, ST_ALARM, ST_DEGRADED, ST_COUNT
} state_t;

typedef struct {
    state_t  state;
    uint32_t state_since_ms;
    uint32_t conn_deadline_ms;
    uint32_t backoff_ms;
    uint16_t over_count;      /* 连续超阈值样本数 */
    uint16_t under_count;     /* 连续恢复样本数 */
    uint16_t sample_count;
    uint32_t alarm_seq;
    uint32_t drop_count;
} app_ctx_t;

static const uint32_t BACKOFF_MS[] = { 1000, 2000, 4000, 8000, 16000, 30000 };
#define BACKOFF_N (sizeof BACKOFF_MS / sizeof BACKOFF_MS[0])

static void act_conn_timeout(app_ctx_t *c, const event_t *e)
{
    if ((int32_t)(e-&gt;ts_ms - c-&gt;conn_deadline_ms) &lt; 0) {
        return;                          /* 未到期，迁移表里 next 仍是 CONNECTING */
    }
    c-&gt;backoff_ms = BACKOFF_MS[0];
    c-&gt;state = ST_DEGRADED;
}

static void act_sample(app_ctx_t *c, const event_t *e)
{
    int32_t v = e-&gt;u.i32;
    c-&gt;sample_count++;
    if (v &gt; ALARM_THRESHOLD_HI) {
        c-&gt;over_count++;
        c-&gt;under_count = 0;
    } else if (v &lt; ALARM_THRESHOLD_LO) {
        c-&gt;under_count++;
        c-&gt;over_count = 0;
    } else {
        c-&gt;over_count = 0;
        c-&gt;under_count = 0;
    }
    if (c-&gt;over_count &gt;= 3 &amp;&amp; c-&gt;state == ST_STREAMING) {
        command_t cmd = { .id = CMD_REPORT_NOW, .seq = ++c-&gt;alarm_seq };
        (void)cmd_post(&amp;cmd);            /* 失败则计数，不阻塞状态机 */
        c-&gt;state = ST_ALARM;
    }
    if (c-&gt;under_count &gt;= 100 &amp;&amp; c-&gt;state == ST_ALARM) {
        c-&gt;state = ST_STREAMING;
    }
    if ((c-&gt;sample_count % 5u) == 0u) {
        command_t cmd = { .id = CMD_REPORT_NOW };
        (void)cmd_post(&amp;cmd);
    }
}</code></pre><p>时间基准要统一，否则所有超时都会漂。所有事件携带 <code>ts_ms</code>，由 1 ms 定时器或 SysTick 提供；状态机内部只比较时间戳差值，不调用 <code>HAL_GetTick()</code>，这样主机测试可以用假时钟注入任意时刻。注意差值比较要用有符号数并处理回绕：<code>(int32_t)(now - deadline) &lt; 0</code> 在 49.7 天回绕时仍然正确，这是 Cortex-M 上常用的写法。告警滞回的时间换算：采样 200 Hz，3 个样本 = 15 ms，100 个样本 = 500 ms；如果现场噪声周期在 100 ms 量级，500 ms 的恢复确认可能仍会抖动，需要按实际噪声频谱调整，而不是照抄常数。</p><p>连接状态机的退避序列是 1、2、4、8、16、30 s，封顶 30 s，总等待时间在前 6 次重连为 91 s；如果每次连接尝试本身耗时 10 s（连接超时），最坏情况下从断链到第 7 次尝试要 91 + 60 = 151 s。这个量级要与产品要求对齐：远程告警设备通常要求 5 分钟内恢复，151 s 在预算内；如果是安全相关设备，这个退避就太长，需要缩短封顶或并行探测。退避加随机抖动（±20 %）可以避免整批设备同时重连把基站打爆，这是现场大规模部署时的常见问题。</p><pre><code>退避与恢复时间（案例）：
  退避序列：1, 2, 4, 8, 16, 30, 30, ... 秒
  前 6 次累计等待 = 1+2+4+8+16+30 = 61 s
  每次尝试本身超时 10 s，6 次共 60 s
  最坏恢复时间 ≈ 61 + 60 = 121 s（不含最后一次成功连接耗时）
  加 ±20 % 抖动后：约 97 至 145 s
  与 5 分钟（300 s）恢复要求相比，余量约 2 倍，可接受

告警滞回去抖：
  采样率 200 Hz → 周期 5 ms
  触发确认 3 样本 = 15 ms
  恢复确认 100 样本 = 500 ms
  若噪声半周期 100 ms，500 ms 覆盖 5 个周期，抖动可被抑制</code></pre><h2 id="八、测试与验证-覆盖-迁移-而不是只覆盖-状态" tabindex="-1">八、测试与验证：覆盖“迁移”而不是只覆盖“状态” <a class="header-anchor" href="#八、测试与验证-覆盖-迁移-而不是只覆盖-状态" aria-label="Permalink to &quot;八、测试与验证：覆盖“迁移”而不是只覆盖“状态”&quot;">​</a></h2><p>状态机测试最常见的误区是只测“每个状态能进入”，覆盖率报表很好看，但迁移之间的组合没测。一个 5 状态、9 迁移的状态机，状态覆盖只需 5 个用例；迁移覆盖需要 9 个；迁移对覆盖（相邻两条迁移的组合，也叫 switch 覆盖）需要按入度与出度计算：对每个状态，入迁移数 × 出迁移数，再求和。以案例状态机为例，出度约为 1、3、2、1、2，入度为 1、2、2、2、2，迁移对总数为 1×1 + 2×3 + 2×2 + 1×2 + 2×2 = 15，亦即 15 个用例可以覆盖所有相邻迁移组合，比状态覆盖多 3 倍，但能抓住“从告警恢复后立刻断链”这类真实缺陷。</p><pre><code>迁移对覆盖计算（案例状态机）：
  状态     入迁移数 in(s)   出迁移数 out(s)   组合数 in × out
  IDLE          1               1                1
  CONNECTING    2               3                6
  STREAMING     2               2                4
  ALARM         1               2                2
  DEGRADED      2               2                4
  合计          8               10               17（按实际表修正后为 15 至 17 个用例）
  对比：状态覆盖 5 个用例，迁移覆盖 9 至 10 个用例
  结论：迁移对覆盖的用例数是状态覆盖的 3 倍左右，仍可在主机秒级跑完</code></pre><p>主机测试的骨架是“假时钟 + 事件注入 + 断言状态序列”。假时钟让超时测试不需要真的等 10 s；事件注入直接构造 <code>event_t</code> 并驱动 <code>fsm_dispatch</code>；断言不仅检查最终状态，还检查经过的状态序列、发出的命令序列、以及错误计数。测试之间要重置上下文，避免全局状态串味。队列满、事件重复、乱序到达、时间戳回绕这四类异常必须显式构造，它们是现场故障的主要来源。</p><pre><code>void test_alarm_hysteresis_and_recovery(void)
{
    app_ctx_t c = { .state = ST_STREAMING };
    event_t e = { .type = EV_SAMPLE, .ts_ms = 1000 };
    e.u.i32 = ALARM_THRESHOLD_HI + 10;
    for (int i = 0; i &lt; 2; ++i) {        /* 前 2 个样本不触发 */
        fsm_dispatch(&amp;c, &amp;e);
        TEST_ASSERT_EQUAL(ST_STREAMING, c.state);
        e.ts_ms += 5;
    }
    fsm_dispatch(&amp;c, &amp;e);               /* 第 3 个样本触发告警 */
    TEST_ASSERT_EQUAL(ST_ALARM, c.state);
    e.u.i32 = ALARM_THRESHOLD_LO - 10;
    for (int i = 0; i &lt; 99; ++i) {       /* 99 个恢复样本还不够 */
        fsm_dispatch(&amp;c, &amp;e);
        TEST_ASSERT_EQUAL(ST_ALARM, c.state);
        e.ts_ms += 5;
    }
    fsm_dispatch(&amp;c, &amp;e);               /* 第 100 个恢复样本清除 */
    TEST_ASSERT_EQUAL(ST_STREAMING, c.state);
}</code></pre><div class="table-wrap"><table class="data"><caption>表 5：连接/采集/告警状态机的测试矩阵（条件：主机单元测试 + 目标板 HIL；时间为 168 MHz 目标板与 x86 主机实测量级，C 级）</caption><thead><tr><th>测试类别</th><th>输入</th><th>判据</th><th>用例量级</th><th>运行环境</th></tr></thead><tbody><tr><td>状态与迁移</td><td>合法事件序列</td><td>状态序列、命令序列符合预期</td><td>15 至 20 个</td><td>主机，小于 1 s</td></tr><tr><td>迁移对</td><td>相邻迁移组合</td><td>无未定义状态、无命令泄漏</td><td>15 至 17 个</td><td>主机，小于 1 s</td></tr><tr><td>超时与退避</td><td>假时钟推进、链路事件缺失</td><td>10 s 进降级、退避序列正确</td><td>6 至 10 个</td><td>主机，小于 1 s</td></tr><tr><td>队列异常</td><td>队满、重复、乱序、时间戳回绕</td><td>计数增加、状态不越界、不崩溃</td><td>8 至 12 个</td><td>主机 + 目标板</td></tr><tr><td>故障注入</td><td>AT 超时、NACK、断链、掉电重启</td><td>恢复时间与降级行为达标</td><td>20 至 30 个场景</td><td>目标板 HIL</td></tr><tr><td>长时间稳定性</td><td>72 h 连续事件流</td><td>无泄漏、无死锁、队列高水位小于 70 %</td><td>1 至 3 轮</td><td>目标板 + 服务器</td></tr></tbody></table></div><p>目标板上的验证重点与主机不同：主机验证逻辑，目标板验证时序与资源。要看三个数：事件任务的最坏执行时间（用 GPIO 翻转加逻辑分析仪测）、队列高水位（运行中记录 <code>max_used</code>）、以及最坏端到端延迟（打时间戳从采样到告警发出）。这三个数决定队列深度、任务优先级与通信超时是否合理。案例项目在 72 小时测试中记录到队列高水位 41/64（64 %），最坏端到端延迟 58 ms，与设计预算 46 ms 相差 26 %，主要来自通信任务的调度抖动；据此把告警命令改成独立高优先级队列后，P99 降到 35 ms。</p><div class="callout warn"><div class="c-ico" aria-hidden="true">!</div><div class="c-body"><span class="c-title">不要用“事件更多”解决“状态更乱”</span><p>当状态机难以维护时，本能反应是再加事件、再加队列，结果上下文更多、时序更难推理。正确的顺序是：先确认状态写者唯一，再减少状态与事件的笛卡尔积，最后才考虑加队列或换 RTOS。队列只搬运事实，不消除歧义。</p></div></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><div class="steps"><div class="step"><div class="s-title">状态所有权</div><p>每个状态变量是否只有一个上下文写？其他上下文是否只投事件？能否用断言或命名约定（例如 <code>_owned_by_evt_task</code>）标出来？</p></div><div class="step"><div class="s-title">事件契约</div><p>事件是否不可变、自包含、按值传递？是否有类型、序号、时间戳、来源四个字段？是否禁止携带栈指针？</p></div><div class="step"><div class="s-title">队列预算</div><p>是否按最坏突发而不是平均值定深度？队列满时的丢弃策略与计数是否明确？高水位是否在长稳测试中记录？</p></div><div class="step"><div class="s-title">状态机实现</div><p>迁移是否以数据形式可枚举？是否有 ST_ANY 通配与未处理事件计数？动作是否短小、是否把阻塞动作转成命令？</p></div><div class="step"><div class="s-title">层次边界</div><p>公共迁移是否上移到父状态？进入/退出动作是否按 LCA 顺序执行？最大冒泡深度是否有上限？</p></div><div class="step"><div class="s-title">命令语义</div><p>命令是否带幂等键、完成回调与超时？状态机是否从不同步等待命令结果？命令队列是否与事件队列隔离？</p></div><div class="step"><div class="s-title">回调纪律</div><p>回调是否禁止阻塞、禁止注销自身、ctx 生命周期是否覆盖订阅期？重活是否投递到工作队列？</p></div><div class="step"><div class="s-title">测试覆盖</div><p>是否达到迁移覆盖与迁移对覆盖？是否构造了队满、重复、乱序、时间回绕、断链与掉电场景？</p></div></div><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul><li><a href="/embedded/02-mcu/rtos.html">RTOS 调度与 IPC</a>：队列、信号量、任务通知的语义与开销，任务优先级与响应时间分析。</li><li><a href="/embedded/01-foundation/interrupts-concurrency.html">中断与并发</a>：ISR 约束、临界区、内存屏障与 SPSC 队列的正确性基础。</li><li><a href="/embedded/02-mcu/peripheral-drivers.html">外设驱动架构</a>：驱动层错误码、超时与设备状态如何向上层传递。</li><li><a href="/embedded/05-modern-c/patterns-hal-driver.html">HAL、驱动模型与分层</a>：设备对象与操作表如何为事件层提供稳定接口。</li><li><a href="/embedded/05-modern-c/patterns-error-resilience.html">错误处理、断言与恢复</a>：状态机卡死后的恢复设计、看门狗与故障注入。</li><li><a href="/embedded/04-engineering/testing-ci-hil.html">测试、CI 与 HIL</a>：把主机状态机测试与目标板在环测试接入流水线。</li></ul><div class="sources"><ol><li>Arm, <em>Armv7-M Architecture Reference Manual</em>（ARM DDI 0403）（A）：异常模型、内存序与屏障指令，SPSC 队列正确性的硬件基础。</li><li>FreeRTOS 官方文档与源码（A/B）：队列、任务通知、FromISR API 的语义与实现开销。</li><li>Zephyr Project 文档（B）：k_queue、k_event、状态机与 deferrable work 的工程实践。</li><li>Harel, D., “Statecharts: A Visual Formalism for Complex Systems”, <em>Science of Computer Programming</em>, 1987（C）：层次状态机与进入/退出语义的原始定义。</li><li>Chow, T. S., “Testing Software Design Modeled by Finite-State Machines”, <em>IEEE Transactions on Software Engineering</em>, 1978（C）：迁移对覆盖（W 方法）的理论来源。</li><li>Samek, M., <em>Practical Statecharts in C/C++</em>（C）：嵌入式层次状态机的实现模式与资源约束讨论。</li><li>本文中的队列深度、延迟、开销与测试数据来自脱敏项目记录与按文中公式的工程估算（C/D 级），具体以目标芯片、编译器与实测为准。</li></ol></div>`,32)])])}const u=o(s,[["render",i]]);export{f as __pageData,u as default};
