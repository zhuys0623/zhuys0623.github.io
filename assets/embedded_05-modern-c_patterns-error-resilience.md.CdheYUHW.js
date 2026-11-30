import{_ as n,o as d,c as o,a6 as e,j as t}from"./chunks/framework.CQJJZeXE.js";const f=JSON.parse('{"title":"错误处理、断言与恢复：让故障停在可诊断的边界内","description":"以通信超时后状态机卡死六小时的现场事故为线索，讲清错误码分类与跨层传播、断言与编译期检查、panic 与安全状态、分层看门狗与喂狗策略、故障注入、结构化日志与崩溃现场保留，以及带超时和升级梯级的恢复状态机设计。","frontmatter":{"title":"错误处理、断言与恢复：让故障停在可诊断的边界内","description":"以通信超时后状态机卡死六小时的现场事故为线索，讲清错误码分类与跨层传播、断言与编译期检查、panic 与安全状态、分层看门狗与喂狗策略、故障注入、结构化日志与崩溃现场保留，以及带超时和升级梯级的恢复状态机设计。","outline":[2,3]},"headers":[],"relativePath":"embedded/05-modern-c/patterns-error-resilience.md","filePath":"embedded/05-modern-c/patterns-error-resilience.md","lastUpdated":1796043008000}'),i={name:"embedded/05-modern-c/patterns-error-resilience.md"};function l(s,r,a,c,_,u){return d(),o("div",null,[...r[0]||(r[0]=[e(`<header class="doc-head"><div class="eyebrow">嵌入式 · 05 现代 C · 可靠性设计</div><h1>错误处理、断言与恢复：让故障停在可诊断的边界内</h1><p class="doc-lead"> 嵌入式系统不可能没有错误，只能要求错误“可被识别、可被记录、可被恢复”。本篇从一次通信超时导致状态机永久卡死的事故出发，讨论错误码如何设计才不会被吞掉、断言与编译期检查如何把缺陷前移、panic 之后应该留下什么、看门狗如何分层才既能救命又不误杀、故障注入如何主动验证恢复路径，最后给出一个带超时、退避与升级梯级的恢复状态机。所有结论都落到 Cortex-M + GCC/Clang 的可用代码与可测数字上。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-MOD-ERR</span><span class="chip">维度：错误模型 / 断言 / 看门狗 / 恢复</span><span class="chip tone-brand">适用：Cortex-M 裸机与 RTOS、需长期无人值守的设备</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-11-30</span><span class="chip">复核状态：草稿</span></div></header><h2 id="一、工程现场-通信超时后-状态机卡死了六小时" tabindex="-1">一、工程现场：通信超时后，状态机卡死了六小时 <a class="header-anchor" href="#一、工程现场-通信超时后-状态机卡死了六小时" aria-label="Permalink to &quot;一、工程现场：通信超时后，状态机卡死了六小时&quot;">​</a></h2><p>某 4G 数据网关（脱敏项目）在现场部署约 200 台，负责采集 8 路 Modbus RTU 从站并通过 4G 上报。故障发生在夜间基站切换时段：服务器显示最后一条数据是 02:14，之后该设备再无上报；现场面板的链路指示灯仍为“在线”，因为灯由另一个任务按全局标志点亮。售后次日上门复位后恢复。同批设备在一个月内出现 14 台次同类问题，其中 3 台需要上门，直接差旅与人工成本约 4 万元，更麻烦的是无法解释“为什么灯是绿的、数据却停了”。</p><p>把固件翻出来，根因是四层问题叠加。第一层，<code>at_send()</code> 等待模组应答时传入的超时参数是 0，函数内部把 0 解释为“无限等待”，于是通信任务永久阻塞在串口读循环里。第二层，通信任务持有一把互斥量，状态灯任务和上报任务都要拿这把锁，两个任务随之挂起；但看门狗由一个 1 ms 定时器中断无条件喂，系统因此永远不会复位。第三层，恢复状态机的 <code>ST_WAIT_ACK</code> 状态只等待 <code>EV_ACK</code> 事件，既没有超时迁移，也没有重试计数；事件永远不来，状态就永远停在原地。第四层，故障现场没有留下任何持久记录，RAM 日志环形缓冲区在复位后清零，售后只能看到“重启就好了”。</p><p>把“卡死”拆开看，它不是一个 bug，而是四个缺失：缺少超时、缺少喂狗条件、缺少恢复升级、缺少现场保留。修复方案对应四件事：所有阻塞等待必须有上界；看门狗只能由“确认各任务健康”的监控任务喂；恢复状态机每一级都有截止时间与升级动作；故障原因与关键寄存器写入备份域并在下次启动时上报。修复后 90 天统计：同类失联从 14 台次降到 0，单次故障平均恢复时间（MTTR）从 6 小时降到 38 秒（含重启与重连），误复位率 0.2 次/台·月，代价是 2.1 KB Flash、512 B RAM 与约 1 周开发。这个案例贯穿本篇：可靠性不是加一个看门狗，而是让每一层都“知道自己在等什么、等多久、等不到怎么办”。</p><div class="callout danger"><div class="c-ico" aria-hidden="true">✕</div><div class="c-body"><span class="c-title">无条件喂狗等于没有看门狗</span><p>在定时器中断或空闲钩子里无条件喂狗，只能检测“CPU 完全没有执行”这一种故障；任务阻塞、互斥量死锁、状态机空转都会被判为健康。喂狗必须是一个需要证据的动作：所有关键任务在各自截止时间内交过“我还活着且工作正常”的证明，监控任务才允许喂一次。</p></div></div><h2 id="二、错误码-可分类、可传播、不可静默" tabindex="-1">二、错误码：可分类、可传播、不可静默 <a class="header-anchor" href="#二、错误码-可分类、可传播、不可静默" aria-label="Permalink to &quot;二、错误码：可分类、可传播、不可静默&quot;">​</a></h2><p>错误码设计的第一个决定是“用全局枚举还是分层枚举”。全局枚举（<code>ERR_OK</code>、<code>ERR_TIMEOUT</code>、<code>ERR_IO</code> …）简单、日志可读，但无法表达来源；分层枚举（<code>HAL_ERR_*</code>、<code>DRV_ERR_*</code>、<code>APP_ERR_*</code>）来源清晰，却要求每层做映射，映射写错就会丢失信息。工程上更稳的做法是“全局错误种类 + 结构化上下文”：返回值只表达种类，具体是谁、在哪个操作、什么参数失败，通过输出参数或事件携带的结构体传递。这样调用方既能用 <code>switch</code> 处理，又能把上下文写进日志。</p><pre><code>typedef enum {
    ERR_OK = 0,
    ERR_INVAL,        /* 参数非法，调用方 bug */
    ERR_TIMEOUT,      /* 有时限的操作超时，可重试 */
    ERR_BUSY,         /* 资源忙，稍后重试 */
    ERR_IO,           /* 总线/外设错误，可能需要重初始化 */
    ERR_REMOTE,       /* 对端返回错误，语义由协议定义 */
    ERR_NOMEM,        /* 缓冲区或池耗尽 */
    ERR_STATE,        /* 当前状态不允许该操作 */
    ERR_CORRUPT,      /* 数据校验失败，不可信 */
    ERR_UNSUPPORTED,  /* 配置或硬件不支持 */
    ERR_INTERNAL      /* 不应发生的内部错误，配合断言 */
} err_t;

typedef struct {
    err_t    code;
    uint8_t  module;    /* 模块编号，见注册表 */
    uint16_t line;      /* 断言/错误产生行，发布版可裁剪 */
    uint32_t ts_ms;     /* 出错时刻 */
    int32_t  detail;    /* 总线错误码、HAL 返回值等 */
} err_ctx_t;

/* 关键 API 强制检查返回值，忽略即编译告警 */
err_t sensor_read(uint8_t ch, int32_t *out)
    __attribute__((warn_unused_result));</code></pre><p>错误码的使用有三条纪律。第一，错误不能被静默吞掉：每个 <code>if (ret != ERR_OK)</code> 分支要么处理、要么上报、要么显式转换为更适合上层的错误，禁止空分支与 <code>(void)ret</code> 了事；如果确实要忽略，必须写注释说明理由并计数。第二，跨层必须映射而不是强转：HAL 的 <code>HAL_TIMEOUT</code> 映射为 <code>ERR_TIMEOUT</code>，HAL 的 <code>HAL_ERROR</code> 映射为 <code>ERR_IO</code>，映射函数集中在一处，测试可以逐条覆盖。第三，重试策略属于调用方而不是底层：底层只回答“这次失败了、原因是什么”，是否重试、重试几次、间隔多久，由知道业务语义的上层决定。底层自作主张重试，会让上层的超时预算彻底失真。</p><p>还要区分“可重试”与“不可重试”。超时、忙、对端暂时错误通常可重试；参数非法、状态不允许、数据损坏通常不可重试，重试只会浪费时间和日志。一个实用做法是在错误种类上附加属性表：是否可重试、是否要记录、是否要升级恢复级别、是否影响安全状态，四个布尔量一张表，恢复状态机直接查表决策，而不是在每个 <code>switch</code> 里重复判断。</p><div class="table-wrap"><table class="data"><caption>表 1：错误种类的属性与处理责任（条件：三层架构、每层只处理自己能改变结果的动作；时间为 168 MHz Cortex-M 量级估算，D 级）</caption><thead><tr><th>错误种类</th><th>典型来源</th><th>可重试</th><th>应记录</th><th>恢复动作</th></tr></thead><tbody><tr><td>ERR_INVAL</td><td>调用方参数越界、空指针</td><td>否</td><td>是，含调用点</td><td>断言；发布版拒绝执行并上报内部错误</td></tr><tr><td>ERR_TIMEOUT</td><td>总线无应答、AT 无回复</td><td>是，有限次</td><td>是，计数与耗时</td><td>重试 → 重初始化 → 复位外设</td></tr><tr><td>ERR_BUSY</td><td>资源被占用、队列满</td><td>是，退避</td><td>高频时采样记录</td><td>退避后重试；持续则降级</td></tr><tr><td>ERR_IO</td><td>NACK、CRC 错、帧错误</td><td>是，先重初始化</td><td>是，含总线状态</td><td>复位总线/外设，必要时硬复位对端</td></tr><tr><td>ERR_REMOTE</td><td>对端明确拒绝</td><td>视协议</td><td>是，含响应码</td><td>按协议重发或上报，不盲目重试</td></tr><tr><td>ERR_NOMEM</td><td>池耗尽、队列满</td><td>是，需先释放</td><td>是，含高水位</td><td>丢弃低优先级请求，触发流控</td></tr><tr><td>ERR_STATE</td><td>状态机收到非法事件</td><td>否</td><td>是</td><td>丢弃事件并计数；持续则进入恢复</td></tr><tr><td>ERR_CORRUPT</td><td>Flash/通信数据校验失败</td><td>视来源</td><td>是，含地址与校验值</td><td>回退到备份区/重同步，禁止使用坏数据</td></tr><tr><td>ERR_UNSUPPORTED</td><td>配置与硬件不匹配</td><td>否</td><td>是</td><td>进入配置错误安全状态，禁止启动执行器</td></tr><tr><td>ERR_INTERNAL</td><td>断言失败、不该到达的分支</td><td>否</td><td>是，保留现场</td><td>panic → 安全输出 → 记录 → 复位</td></tr></tbody></table></div><h2 id="三、断言与编译期检查-把缺陷前移到编译与启动" tabindex="-1">三、断言与编译期检查：把缺陷前移到编译与启动 <a class="header-anchor" href="#三、断言与编译期检查-把缺陷前移到编译与启动" aria-label="Permalink to &quot;三、断言与编译期检查：把缺陷前移到编译与启动&quot;">​</a></h2><p>断言处理的是“程序自身违反了不变量”，不是外部输入错误。外部数据无论多离谱都要校验并返回错误码；内部不变量（指针非空、索引在界内、状态与资源一致、枚举在范围内）被破坏时，说明代码有 bug，继续执行的后果不可预测。因此断言失败的正确反应是“立刻停下并保留现场”，而不是“打印一行继续跑”。发布版是否保留断言是一个产品决策：安全相关设备应保留并在失败时进入安全状态；消费类设备可以裁剪以减少代码体积，但至少要保留状态机不变量与内存边界两类。</p><pre><code>#include &lt;stddef.h&gt;
#include &lt;stdint.h&gt;

/* C11 编译期断言：无条件生效，不占运行时开销 */
_Static_assert(sizeof(event_t) == 24,
               &quot;event_t 大小变化会破坏队列布局与日志协议，必须同步修改&quot;);
_Static_assert(offsetof(device_t, ops) == 0,
               &quot;ops 必须是首成员：C 结构体与汇编启动代码都依赖该偏移&quot;);
_Static_assert((QUEUE_DEPTH &amp; (QUEUE_DEPTH - 1u)) == 0u,
               &quot;队列深度必须是 2 的幂，掩码取模才成立&quot;);
_Static_assert(sizeof(hal_regs_t) == 0x40,
               &quot;寄存器块大小与手册不一致，检查预留字段&quot;);
_Static_assert(ERR_INTERNAL &lt; 0x100,
               &quot;错误码要能放进 1 字节日志字段&quot;);

/* 运行时断言：发布版可配置为记录后停机 */
#define ASSERT(cond)                                                       \\
    do {                                                                   \\
        if (!(cond)) {                                                     \\
            panic_record(FAULT_ASSERT, __LINE__, __func__);                \\
        }                                                                  \\
    } while (0)</code></pre><p>编译期断言能抓住的缺陷比想象中多：结构体大小与协议/日志格式不一致、寄存器结构体漏字段、枚举底层类型溢出、缓冲对齐不满足 DMA 要求、配置宏之间互相矛盾（例如队列深度不是 2 的幂、采样率与定时器分频不匹配）、错误码数量超过日志字段宽度。这些缺陷如果留到运行时，往往表现为“偶发数据错位”或“指针跳到奇怪地址”，排查成本是编译期报错的百倍。把团队踩过的坑逐条变成 <code>_Static_assert</code>，是成本最低的防回归手段。</p><p>运行时断言的使用位置也有讲究。适合断言的地方：驱动内部状态与句柄一致性、索引与长度关系、链表/环形队列的指针关系、DMA 描述符对齐、互斥量持有状态、状态机迁移表的合法性。不适合断言的地方：通信对端返回的数据、 Flash 中读出的配置、用户输入、传感器量程——这些是外部世界，必须用错误码处理。一个常见反模式是 <code>ASSERT(ptr != NULL)</code> 保护外部传入的指针：如果调用方真传了空指针，设备应该拒绝服务并上报，而不是停机；断言在这里既不能修复问题，又让小概率输入错误升级为整机不可用。</p><div class="table-wrap"><table class="data"><caption>表 2：断言、错误码、panic 与复位的适用边界（条件：单一固件、发布版保留最小断言集；代码与时间开销为量级估算，C/D 级）</caption><thead><tr><th>机制</th><th>触发原因</th><th>发布版</th><th>代价</th><th>正确反应</th></tr></thead><tbody><tr><td><code>_Static_assert</code></td><td>类型、大小、偏移、配置矛盾</td><td>始终保留</td><td>零运行时开销</td><td>编译失败，修代码</td></tr><tr><td>运行时断言</td><td>内部不变量被破坏</td><td>保留关键子集</td><td>每个断言 2 至 6 字节代码，判断约 2 周期</td><td>记录现场 → 安全输出 → 复位</td></tr><tr><td>错误码</td><td>外部世界不配合、资源暂不可用</td><td>必须保留</td><td>返回值传递，约 1 至 2 周期</td><td>调用方按策略重试、降级或上报</td></tr><tr><td>panic</td><td>无法继续保证正确性</td><td>保留</td><td>数百字节代码 + 持久化一次写</td><td>停机前保存现场与安全状态，等待复位</td></tr><tr><td>直接复位</td><td>恢复成本高于诊断价值</td><td>保留</td><td>最小</td><td>仅在无安全风险且故障可自愈时使用</td></tr></tbody></table></div><h2 id="四、panic-停机前必须做完的四件事" tabindex="-1">四、panic：停机前必须做完的四件事 <a class="header-anchor" href="#四、panic-停机前必须做完的四件事" aria-label="Permalink to &quot;四、panic：停机前必须做完的四件事&quot;">​</a></h2><p>panic 是“程序承认自己无法继续正确运行”。它不是一个错误码，也不该被上层捕获后继续跑。一个合格的 panic 路径要在极短时间内完成四件事：冻结调度、记录现场、把输出置于安全状态、等待复位。顺序不能颠倒——先记录再断电，现场才不会丢；先安全输出再等待，执行器才不会带着危险状态悬停几分钟。代码要短、不调用 <code>printf</code>、不动态分配、不依赖可能已经损坏的堆与文件系统。</p><pre><code>typedef enum { FAULT_ASSERT = 1, FAULT_HARDFAULT, FAULT_STACK, FAULT_WDG, FAULT_CLOCK } fault_id_t;

typedef struct {
    fault_id_t id;
    uint16_t   line;
    uint32_t   pc;
    uint32_t   lr;
    uint32_t   cfsr;
    uint32_t   hfsr;
    uint32_t   reset_cause;    /* RCC_CSR 快照 */
    uint32_t   boot_count;
} fault_rec_t;

static fault_rec_t g_fault;    /* 放 .noinit 或备份 SRAM */

void panic_record(fault_id_t id, uint16_t line, const char *func)
{
    (void)func;
    __disable_irq();                       /* 冻结中断与调度 */
    g_fault.id   = id;
    g_fault.line = line;
    g_fault.pc   = (uint32_t)__builtin_return_address(0);
    g_fault.reset_cause = read_reset_cause();
    fault_log_commit(&amp;g_fault);            /* 写备份 SRAM 或带校验的 Flash 页 */
    safe_outputs_off();                    /* 继电器断开、PWM 关闭、阀门回安全位 */
    for (;;) {
        __WFI();                           /* 不自行复位：让看门狗复位以保留 RCC 复位原因 */
    }
}</code></pre><p>几个容易做错的细节。第一，panic 里不要用普通断言递归：断言宏本身调用 panic，panic 内部再断言就可能无限递归，所以 panic 内部只用“保证不会失败的操作”，写失败就放弃并继续下一步。第二，<code>__disable_irq()</code> 之后独立看门狗仍在跑，这是设计上的救命通道；如果 panic 发生前刚喂过狗，最长要等一个完整看门狗周期才复位，这个时间要可接受（通常 1 至 4 秒）。第三，安全输出要在记录之后、等待之前完成，否则复位瞬间输出可能停在危险状态；但安全输出本身不能依赖可能已损坏的外设驱动，最好直接操作寄存器或使用最小化函数。第四，panic 记录要带复位原因与启动计数，否则“偶发 HardFault”永远无法定位。</p><p>安全状态必须按产品定义，而不是笼统地“关掉一切”。对电机控制，安全状态可能是“封锁 PWM、断开使能、允许惯性停车”，而不是立刻短路制动；对阀门，安全状态是“回到设计规定的位置”，有些工艺要求关闭，有些要求保持；对通信设备，安全状态是“停止发射、保持接收”。这些定义要写进需求文档并由硬件、工艺、软件三方评审。软件能做的是提供可验证的 <code>safe_outputs_off()</code>，并在上电自检与看门狗复位后都走同一条安全状态进入路径，确保“正常停机”和“故障停机”到达同一个可测状态。</p><h2 id="五、看门狗分层-硬件兜底-软件定条件" tabindex="-1">五、看门狗分层：硬件兜底，软件定条件 <a class="header-anchor" href="#五、看门狗分层-硬件兜底-软件定条件" aria-label="Permalink to &quot;五、看门狗分层：硬件兜底，软件定条件&quot;">​</a></h2><p>看门狗的本质是“在一段时间内没有收到健康证据就复位”。单层看门狗只有两种结局：要么条件太松，卡死也不复位；要么条件太紧，正常负载波动就误复位。可靠设备的常见做法是四层：独立看门狗（IWDG）提供不可关闭的硬件兜底；窗口看门狗（WWDG）检测“喂得太早”的跑飞；任务级软件看门狗检测“某个任务卡住”；外部看门狗芯片检测“MCU 整体失效或时钟异常”。四层不是越多越好，按产品安全等级裁剪，但至少要有独立看门狗 + 任务级检查。</p><pre><code>/* 任务级看门狗：每个关键任务在截止时间内签到，监控任务汇总后才喂硬件狗 */
typedef struct {
    const char *name;
    uint32_t    deadline_ms;
    volatile uint32_t last_checkin_ms;
} task_wd_t;

static task_wd_t g_wd[] = {
    { &quot;sensor&quot;, 200u, 0u },
    { &quot;comm&quot;,   500u, 0u },
    { &quot;ctrl&quot;,   100u, 0u },
};
static volatile uint32_t g_missed_mask;

void wd_checkin(size_t idx) { g_wd[idx].last_checkin_ms = now_ms(); }

void wd_monitor_task(void *arg)
{
    (void)arg;
    for (;;) {
        uint32_t now = now_ms();
        uint32_t missed = 0u;
        for (size_t i = 0; i &lt; sizeof g_wd / sizeof g_wd[0]; ++i) {
            if ((uint32_t)(now - g_wd[i].last_checkin_ms) &gt; g_wd[i].deadline_ms) {
                missed |= (1u &lt;&lt; i);
            }
        }
        g_missed_mask = missed;
        if (missed == 0u) {
            iwdg_feed();          /* 只有全部任务健康才喂狗 */
        }
        vTaskDelay(pdMS_TO_TICKS(100));   /* 监控周期 100 ms */
    }
}</code></pre><p>超时时间要用公式算，不能抄例程。独立看门狗的超时由预分频与重装载值决定：<code>T = 4 × 2^PR × (RL + 1) / f_LSI</code>。以 LSI 标称 32 kHz、PR = 4（即 64 分频）、RL = 1249 为例，<code>T = 4 × 64 × 1250 / 32,000 = 2.5 s</code>。真正的坑在 LSI 精度：内部低速时钟随温度与批次漂移，手册给出的范围可能相差几十个百分点，因此必须用数据手册的最小 LSI 频率算“最短超时”，保证最短超时仍大于最坏喂狗间隔；用最大频率算“最长超时”，确认故障检测延迟可接受。若按 ±30 % 粗略估计，2.5 s 会变成 1.75 至 3.25 s，喂狗周期就要按 1.75 s 反推，而不是按标称 2.5 s。</p><pre><code>独立看门狗超时计算（Cortex-M，LSI 32 kHz 标称）：
  T = 4 × 2^PR × (RL + 1) / f_LSI
  PR = 4 → 4 × 16 = 64；RL = 1249 → 1250
  T = 64 × 1250 / 32,000 = 80,000 / 32,000 = 2.5 s
  LSI ±30 %：T 范围约 1.75 s 至 3.25 s（按最坏方向校核）
  监控任务周期 100 ms，任务截止 300 ms：
  最坏检测延迟 = 300 ms + 100 ms + 1.75 s ≈ 2.15 s（到硬件复位）
  若要求 1 s 内复位，需 PR 与 RL 重新取值，例如 RL = 624：
  T = 64 × 625 / 32,000 = 1.25 s（标称），最坏约 0.88 s</code></pre><p>窗口看门狗的价值常被忽略。如果程序跑飞进入一个快速循环，反复执行喂狗语句，独立看门狗不会复位；窗口看门狗要求喂狗发生在“窗口内”，喂早了直接复位，正好覆盖这类故障。窗口看门狗由 APB 时钟驱动，通常还要在窗口内递减计数器，配置比独立看门狗复杂，适合安全等级较高或主频较高的产品。外部看门狗芯片则用于 MCU 内部时钟、复位逻辑都可能失效的场合，由 MCU 周期性翻转一个 GPIO 或通过 SPI 发心跳；它的成本是 BOM 与一个额外引脚，收益是“MCU 彻底死掉也能被复位”。</p><div class="table-wrap"><table class="data"><caption>表 3：看门狗分层与喂狗条件（条件：Cortex-M 带独立看门狗，RTOS 任务数不超过 16；复位来源以 RCC 复位标志为准，C/D 级）</caption><thead><tr><th>层</th><th>典型实现</th><th>检测目标</th><th>喂狗/触发条件</th><th>复位延迟</th></tr></thead><tbody><tr><td>任务级</td><td>签到计数 + 监控任务</td><td>单个任务卡死、死锁、长阻塞</td><td>所有任务在各自截止时间内签到</td><td>截止 + 监控周期，约百毫秒级</td></tr><tr><td>硬件独立狗</td><td>IWDG，LSI 驱动</td><td>CPU 停转、调度器失效、中断风暴</td><td>监控任务在窗口内喂一次</td><td>0.9 至 3 s（受 LSI 漂移）</td></tr><tr><td>窗口狗</td><td>WWDG，APB 时钟</td><td>跑飞进入快速喂狗循环</td><td>只允许在窗口后段喂</td><td>数十毫秒至数百毫秒</td></tr><tr><td>外部狗</td><td>独立芯片 + GPIO/SPI 心跳</td><td>MCU 内部时钟/复位失效</td><td>心跳边沿在规定窗口内出现</td><td>芯片设定，通常 100 ms 至 2 s</td></tr></tbody></table></div>`,30),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 760 430",role:"img","aria-label":"看门狗分层与喂狗条件示意图：传感器、通信、控制三个任务各自在截止时间内签到，监控任务汇总后驱动与门，只有全部健康才允许喂独立看门狗；窗口看门狗负责检测过早喂狗，外部看门狗芯片作为最后兜底，右侧标注复位延迟与 LSI 漂移下的时间预算"},[t("text",{x:"20",y:"24","font-size":"14","font-weight":"600",fill:"currentColor"},"喂狗是结论，不是周期动作"),t("rect",{x:"30",y:"52",width:"130",height:"56",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"46",y:"74","font-size":"10","font-weight":"600",fill:"currentColor"},"sensor 任务"),t("text",{x:"46",y:"92","font-size":"8",fill:"currentColor"},"截止 200 ms 内签到"),t("rect",{x:"30",y:"128",width:"130",height:"56",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"46",y:"150","font-size":"10","font-weight":"600",fill:"currentColor"},"comm 任务"),t("text",{x:"46",y:"168","font-size":"8",fill:"currentColor"},"截止 500 ms 内签到"),t("rect",{x:"30",y:"204",width:"130",height:"56",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"46",y:"226","font-size":"10","font-weight":"600",fill:"currentColor"},"ctrl 任务"),t("text",{x:"46",y:"244","font-size":"8",fill:"currentColor"},"截止 100 ms 内签到"),t("line",{x1:"160",y1:"80",x2:"232",y2:"150",stroke:"currentColor","stroke-width":"1.1"}),t("line",{x1:"160",y1:"156",x2:"232",y2:"156",stroke:"currentColor","stroke-width":"1.1"}),t("line",{x1:"160",y1:"232",x2:"232",y2:"162",stroke:"currentColor","stroke-width":"1.1"}),t("polygon",{points:"232,150 224,146 226,154",fill:"currentColor"}),t("polygon",{points:"232,156 224,152 224,160",fill:"currentColor"}),t("polygon",{points:"232,162 224,158 224,166",fill:"currentColor"}),t("rect",{x:"232",y:"126",width:"80",height:"60",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"244",y:"148","font-size":"10","font-weight":"600",fill:"currentColor"},"与门"),t("text",{x:"244",y:"166","font-size":"8",fill:"currentColor"},"全部签到才为 1"),t("line",{x1:"312",y1:"156",x2:"360",y2:"156",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"360,156 352,152 352,160",fill:"currentColor"}),t("rect",{x:"360",y:"126",width:"140",height:"60",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.4"}),t("text",{x:"376",y:"148","font-size":"10","font-weight":"600",fill:"currentColor"},"监控任务"),t("text",{x:"376",y:"164","font-size":"8",fill:"currentColor"},"每 100 ms 汇总、喂一次"),t("line",{x1:"500",y1:"156",x2:"548",y2:"156",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"548,156 540,152 540,160",fill:"currentColor"}),t("rect",{x:"548",y:"126",width:"120",height:"60",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.5"}),t("text",{x:"564",y:"148","font-size":"10","font-weight":"600",fill:"currentColor"},"IWDG"),t("text",{x:"564",y:"164","font-size":"8",fill:"currentColor"},"2.5 s 标称"),t("line",{x1:"668",y1:"156",x2:"716",y2:"156",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"716,156 708,152 708,160",fill:"currentColor"}),t("text",{x:"700",y:"146","font-size":"9",fill:"currentColor"},"复位"),t("rect",{x:"548",y:"212",width:"120",height:"56",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.2","stroke-dasharray":"4 3"}),t("text",{x:"560",y:"232","font-size":"9","font-weight":"600",fill:"currentColor"},"WWDG"),t("text",{x:"560",y:"248","font-size":"8",fill:"currentColor"},"喂早了也复位"),t("rect",{x:"548",y:"286",width:"120",height:"56",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.2","stroke-dasharray":"4 3"}),t("text",{x:"560",y:"306","font-size":"9","font-weight":"600",fill:"currentColor"},"外部看门狗"),t("text",{x:"560",y:"322","font-size":"8",fill:"currentColor"},"GPIO/SPI 心跳"),t("text",{x:"20",y:"300","font-size":"9",fill:"currentColor"},"时间预算：任务截止 300 ms + 监控周期 100 ms + IWDG 最短 1.75 s ≈ 2.15 s 完成复位。"),t("text",{x:"20",y:"322","font-size":"9",fill:"currentColor"},"LSI 漂移：标称 2.5 s 在 ±30 % 下为 1.75 至 3.25 s，必须按最短超时校核喂狗间隔。"),t("text",{x:"20",y:"344","font-size":"9",fill:"currentColor"},"禁止：在定时器中断、空闲钩子里无条件喂狗；那只能检测 CPU 完全不执行。"),t("text",{x:"20",y:"366","font-size":"9",fill:"currentColor"},"复位后第一件事：读复位原因、累加启动计数、把上次故障记录上报，再进入正常初始化。")]),t("figcaption",null,"图 1：任务级签到、与门汇总、硬件看门狗与外部兜底的分层关系。喂狗条件必须来自“所有关键任务在截止时间内健康”这一证据，而不是某个固定周期的无条件动作。")],-1),e(`<h2 id="六、故障注入-主动证明恢复路径存在" tabindex="-1">六、故障注入：主动证明恢复路径存在 <a class="header-anchor" href="#六、故障注入-主动证明恢复路径存在" aria-label="Permalink to &quot;六、故障注入：主动证明恢复路径存在&quot;">​</a></h2><p>错误处理代码最大的问题是“平时不执行”，于是没人知道它是否可用。故障注入的价值在于把恢复路径变成日常测试：在编译期、链接期或运行期人为制造错误，验证系统确实按设计重试、降级、复位、恢复。注入手段按侵入性排序：编译期宏替换 HAL 返回值（无额外代码，但需要重编译）、链接期 <code>--wrap</code> 替换函数（可分模块注入）、运行期错误注入表（按键序列或调试命令触发，最接近现场）、硬件注入（断线、短路、掉电、总线干扰，最真实但成本高）。</p><pre><code>/* 运行期故障注入：按调用序号在指定调用点返回错误，不改变正常路径代码结构 */
typedef struct {
    uint16_t call_index;   /* 第几次调用触发，0 表示每次都触发 */
    uint16_t skip_count;   /* 前 skip_count 次正常，用于测试重试成功路径 */
    err_t    inject_code;
    uint8_t  enabled;
} fault_inject_t;

static fault_inject_t g_inject[INJECT_SLOTS];

err_t hal_i2c_write_injectable(uint8_t addr, const uint8_t *buf, size_t len)
{
    for (size_t i = 0; i &lt; INJECT_SLOTS; ++i) {
        fault_inject_t *f = &amp;g_inject[i];
        if (f-&gt;enabled &amp;&amp; f-&gt;inject_code != ERR_OK) {
            if (f-&gt;skip_count &gt; 0u) { f-&gt;skip_count--; }
            else { return f-&gt;inject_code; }
        }
    }
    return hal_i2c_write(addr, buf, len);   /* 正常路径 */
}</code></pre><p>注入用例要覆盖四类边界：单次瞬时错误（验证重试一次成功）、连续错误到重试上限（验证降级与上报）、错误发生在状态迁移中间（验证状态一致性与资源释放）、以及复位/掉电发生在写持久化数据时（验证数据完整性）。最后一类最容易被忽略：故障日志本身写 Flash 时掉电，若没有双区或校验，下次启动可能读到半条记录，甚至把配置区写坏。工程做法是故障记录使用独立扇区、写前擦除、写后校验，并在记录头放序列号与 CRC，启动时丢弃不完整记录而不是信任它。</p><div class="table-wrap"><table class="data"><caption>表 4：故障注入手段的侵入性与真实性（条件：固件可重编译、具备调试接口或 HIL 台架；成本为工程经验量级，D 级）</caption><thead><tr><th>手段</th><th>注入点</th><th>真实性</th><th>成本</th><th>适用场景</th></tr></thead><tbody><tr><td>编译期宏</td><td>HAL 返回值、超时参数</td><td>低，仅逻辑路径</td><td>最低，改宏重编译</td><td>主机单元测试、错误分支覆盖</td></tr><tr><td>链接期 wrap</td><td>指定函数符号</td><td>中，保留真实调用结构</td><td>低，构建脚本配置</td><td>驱动层错误传播验证</td></tr><tr><td>运行期注入表</td><td>可注入包装函数</td><td>中高，可在整机运行中触发</td><td>中，需预留注入钩子</td><td>恢复状态机、重试策略验证</td></tr><tr><td>硬件断线/短路</td><td>总线、传感器、电源</td><td>高</td><td>中高，需夹具或人工</td><td>总线恢复、看门狗、掉电保护</td></tr><tr><td>电源与时钟扰动</td><td>供电、晶振、复位脚</td><td>最高</td><td>高，需可编程电源与台架</td><td>安全等级验证、量产抽检</td></tr><tr><td>HIL 台架</td><td>外围设备与网络</td><td>高，可自动重复</td><td>高，需台架与脚本</td><td>回归测试、长稳测试、量产筛选</td></tr></tbody></table></div><h2 id="七、日志与可观测性-现场没有日志就没有真相" tabindex="-1">七、日志与可观测性：现场没有日志就没有真相 <a class="header-anchor" href="#七、日志与可观测性-现场没有日志就没有真相" aria-label="Permalink to &quot;七、日志与可观测性：现场没有日志就没有真相&quot;">​</a></h2><p>嵌入式日志的第一原则是“不能因为写日志而改变系统时序”。串口同步打印在 115200 bps 下每字节约 87 µs，一条 80 字符的日志要 7 ms，放在中断或控制循环里足以造成丢帧与超时。正确做法是分级：高频事件写二进制环形缓冲区，空闲时批量输出；低频关键事件（复位原因、故障记录、配置变更）直接写持久区；调试期用 SWO/RTT 输出，发布版关闭或只保留错误级。日志级别在编译期裁剪，避免格式字符串占用 Flash。</p><pre><code>typedef struct {
    uint16_t id;        /* 事件编号，对应离线字典 */
    uint16_t arg;       /* 参数：错误码、状态、计数低 16 位 */
    uint32_t ts_ms;     /* 单调时间戳 */
} log_rec_t;            /* 8 B，定长，便于环形缓冲区与离线解析 */

#define LOG_RING_N 2048u
static log_rec_t g_log_ring[LOG_RING_N];
static volatile uint32_t g_log_head, g_log_tail, g_log_lost;

void log_push(uint16_t id, uint16_t arg)
{
    uint32_t h = g_log_head;
    uint32_t next = (h + 1u) % LOG_RING_N;
    if (next == (g_log_tail % LOG_RING_N)) {   /* 满：丢最旧并计数 */
        g_log_tail++;
        g_log_lost++;
    }
    g_log_ring[h] = (log_rec_t){ .id = id, .arg = arg, .ts_ms = now_ms() };
    g_log_head = next;
}</code></pre><p>带宽要提前算。假设日志记录 8 字节、输出通道 921600 bps（约 92,160 字节/秒），理论吞吐约 11,500 条/秒；但实际串口输出有中断与 DMA 开销，按 50 % 效率取 5,700 条/秒。环形缓冲区 2,048 条，在满速写入下只能缓冲 0.36 秒；如果正常日志率是 50 条/秒，缓冲可覆盖 41 秒，足够等到空闲输出。这两个数量级决定了“日志该不该在故障时全开”：全开时缓冲区很快溢出，必须配合“只保留最近 N 条 + 丢弃计数”的策略，而不是无限打印。</p><pre><code>日志带宽与缓冲（案例）：
  记录 8 B，UART 921600 bps → 92,160 B/s → 11,520 条/s（理论）
  按 50 % 效率 ≈ 5,760 条/s
  环形缓冲 2,048 条：满速写入可缓冲 2048 / 5760 ≈ 0.36 s
  正常 50 条/s：可缓冲 2048 / 50 ≈ 41 s
  故障全开 500 条/s：可缓冲 2048 / 500 ≈ 4.1 s
  结论：故障日志必须落持久区，不能只依赖 RAM 环形缓冲

崩溃现场字段（Cortex-M）：
  CFSR(0xE000ED28)、HFSR(0xE000ED2C)、MMFAR(0xE000ED34)、BFAR(0xE000ED38)
  栈帧：R0-R3、R12、LR、PC、xPSR 共 8 字 = 32 B
  离线解析：arm-none-eabi-addr2line -e app.elf -f -C 0x08004A2C</code></pre><p>可观测性不止日志。至少还要采集五类指标：复位原因与启动次数（判断是否反复重启）、每个错误码的累计计数（判断主要故障模式）、任务栈高水位与 CPU 占用（判断资源是否接近极限）、队列与缓冲的高水位（判断容量是否足够）、以及通信层的重传统计（判断链路质量）。这些指标应该能被一条调试命令一次性导出，并以固定格式上报到服务器；否则现场只能靠“让它再坏一次”来定位。复位原因读取要注意：<code>RCC_CSR</code> 的复位标志是粘滞的，启动后要先读、记录、再清除，否则下次启动就分不清是新故障还是旧标志。</p><div class="callout tip"><div class="c-ico" aria-hidden="true">i</div><div class="c-body"><span class="c-title">日志要能回答三个问题</span><p>一条好的故障日志应该回答：发生了什么（事件编号与参数）、当时系统在做什么（状态、当前命令、最近一次成功操作）、以及此前几十毫秒发生了什么（前后记录）。只打印“error”而不带状态与时间戳的日志，在现场等于没有。</p></div></div><h2 id="八、恢复状态机-每一级都有截止时间与升级动作" tabindex="-1">八、恢复状态机：每一级都有截止时间与升级动作 <a class="header-anchor" href="#八、恢复状态机-每一级都有截止时间与升级动作" aria-label="Permalink to &quot;八、恢复状态机：每一级都有截止时间与升级动作&quot;">​</a></h2><p>恢复不是一句“重试三次”，而是一个独立的状态机：它要知道当前故障等级、已经尝试过什么、下一次尝试的时间、以及什么时候放弃当前手段升级到更重的手段。案例中的卡死，本质是恢复逻辑被写成了“等事件”，而不是“带截止时间的等待”。正确的恢复状态机每一级都有三个字段：动作、超时、升级目标。超时到了还没恢复，就无条件升级，绝不允许无限等待。</p><pre><code>typedef enum {
    REC_L0_RETRY = 0,     /* 原样重试 */
    REC_L1_REINIT,        /* 重初始化总线/外设 */
    REC_L2_PEER_RESET,    /* 复位对端（模组、传感器） */
    REC_L3_SYS_RESET,     /* 系统复位，走正常启动流程 */
    REC_L4_SAFE_LATCH,    /* 进入安全状态并锁存，等待人工处理 */
    REC_LEVELS
} rec_level_t;

typedef struct {
    rec_level_t level;
    uint32_t    attempts;
    uint32_t    deadline_ms;
    uint32_t    last_err_ms;
    err_t       last_err;
} rec_ctx_t;

static const uint32_t REC_BACKOFF_MS[REC_LEVELS] = { 200u, 500u, 1000u, 2000u, 4000u };
static const uint32_t REC_TIMEOUT_MS[REC_LEVELS]  = { 2000u, 3000u, 10000u, 30000u, 0u };

static void rec_apply(rec_level_t level);

void rec_on_error(rec_ctx_t *r, err_t e, uint32_t now)
{
    if (e == ERR_OK) {                       /* 恢复成功，回落到 L0 */
        r-&gt;level = REC_L0_RETRY;
        r-&gt;attempts = 0u;
        return;
    }
    r-&gt;last_err = e;
    r-&gt;last_err_ms = now;
    r-&gt;attempts++;
    if (r-&gt;attempts &gt;= 3u) {                 /* 同一级连续 3 次失败才升级 */
        r-&gt;attempts = 0u;
        if (r-&gt;level &lt; REC_L4_SAFE_LATCH) {
            r-&gt;level++;
            rec_apply(r-&gt;level);
        }
    }
    r-&gt;deadline_ms = now + REC_BACKOFF_MS[r-&gt;level];
}

void rec_tick(rec_ctx_t *r, uint32_t now)
{
    if (r-&gt;level == REC_L4_SAFE_LATCH) {
        return;                              /* 锁存后只能人工复位 */
    }
    if (REC_TIMEOUT_MS[r-&gt;level] != 0u &amp;&amp;
        (uint32_t)(now - r-&gt;last_err_ms) &gt; REC_TIMEOUT_MS[r-&gt;level]) {
        r-&gt;attempts = 0u;
        r-&gt;level++;
        rec_apply(r-&gt;level);
    }
}</code></pre><p>分级恢复的关键是“代价递增、风险递减”。L0 重试最便宜，但只能解决瞬时错误；L1 重初始化总线能解决外设状态机错乱，但会中断正在进行的传输；L2 硬复位对端能解决模组/传感器固件挂死，但要等对端重启完成；L3 系统复位会丢失 RAM 现场，是最后手段；L4 安全锁存适用于继续运行可能造成人身或设备危险的场合，宁可停机等人工。每一级都要评估“执行这一级期间设备处于什么状态、能否接受”：例如在燃烧控制设备上，L3 复位前必须先关闭燃气阀，不能指望复位后的初始化来完成。</p><pre><code>恢复时间预算（案例，从检测到故障开始）：
  L0：3 次重试 × 200 ms 退避 ≈ 0.6 s，加上每次操作超时 2 s → 最坏约 6.6 s
  L1：总线重初始化约 50 ms，重试 1 次操作 2 s → 约 2.1 s
  L2：模组断电重启 8 s + 注网 3 s → 约 11 s
  L3：系统复位 + 启动 180 ms + 重连 2 s → 约 2.2 s
  若 L3 生效，最坏恢复时间 ≈ 6.6 + 2.1 + 11 + 2.2 ≈ 21.9 s
  实测 P95 恢复 38 s（含服务器会话重建），与预算同量级
  
重试成功率（几何分布，单次成功 p）：
  P(3 次内成功) = 1 − (1 − p)^3
  p = 0.65 → 1 − 0.35^3 = 95.7 %；期望尝试次数 = 1/p ≈ 1.54
  p = 0.3  → 1 − 0.7^3 = 65.7 %，说明低成功率场景必须靠升级而不是多试</code></pre><p>恢复状态机还要与业务状态机解耦。业务状态机关心“设备现在能做什么”，恢复状态机关心“故障处理到了哪一步”；两者通过事件交互：恢复状态机升级到 L1 时向业务状态机投递“资源暂不可用”，恢复成功时投递“资源已恢复”，业务状态机据此进入降级或恢复正常。把恢复逻辑塞进业务状态机的迁移表，会让状态数爆炸，而且恢复过程本身的状态无法被单独测试。分开之后，恢复状态机可以脱离业务单独做故障注入测试，业务状态机也能在没有故障的情况下独立验证。</p><div class="table-wrap"><table class="data"><caption>表 5：恢复等级、动作与恢复时间目标（条件：4G 网关案例、链路故障为主、无安全锁存需求；RTO 为实测与预算的混合值，C/D 级）</caption><thead><tr><th>等级</th><th>动作</th><th>触发条件</th><th>预算 RTO</th><th>风险与边界</th></tr></thead><tbody><tr><td>L0 重试</td><td>原样重发，指数退避</td><td>单次超时、忙、瞬时 CRC 错</td><td>小于 1 s</td><td>对端持续错误时无效果，必须限次</td></tr><tr><td>L1 重初始化</td><td>复位总线/外设状态机</td><td>连续 3 次超时、总线错误</td><td>约 0.1 至 2 s</td><td>会中断在途传输，需上层可重入</td></tr><tr><td>L2 对端复位</td><td>断电/复位脚重启模组或传感器</td><td>重初始化后仍无响应</td><td>5 至 15 s</td><td>对端启动期间不可用，业务需降级</td></tr><tr><td>L3 系统复位</td><td>NVIC_SystemReset，走完整启动</td><td>恢复超时、内部不变量破坏</td><td>1 至 3 s + 重连</td><td>丢失 RAM 现场，必须先落盘故障记录</td></tr><tr><td>L4 安全锁存</td><td>输出安全状态，禁止自动恢复</td><td>安全相关故障、反复复位</td><td>不自动恢复</td><td>需人工确认；必须保证停机状态安全</td></tr></tbody></table></div>`,19),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 760 440",role:"img","aria-label":"恢复等级升级路径与时序预算示意图：从 L0 原样重试、L1 重初始化总线、L2 复位对端、L3 系统复位到 L4 安全锁存，每一级由连续失败或超时触发升级；下方条形图给出 L3 生效时的最坏恢复时间组成，L0 约 6.6 秒、L1 约 2.1 秒、L2 约 11 秒、L3 约 2.2 秒，合计约 21.9 秒"},[t("text",{x:"20",y:"24","font-size":"14","font-weight":"600",fill:"currentColor"},"恢复等级：代价递增，风险递减"),t("rect",{x:"30",y:"58",width:"128",height:"92",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"44",y:"80","font-size":"10","font-weight":"600",fill:"currentColor"},"L0 原样重试"),t("text",{x:"44",y:"98","font-size":"8",fill:"currentColor"},"超时、忙、瞬时错"),t("text",{x:"44",y:"114","font-size":"8",fill:"currentColor"},"指数退避，最多 3 次"),t("text",{x:"44",y:"132","font-size":"8",fill:"currentColor"},"预算：小于 1 s"),t("rect",{x:"178",y:"58",width:"128",height:"92",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"192",y:"80","font-size":"10","font-weight":"600",fill:"currentColor"},"L1 重初始化"),t("text",{x:"192",y:"98","font-size":"8",fill:"currentColor"},"连续 3 次失败"),t("text",{x:"192",y:"114","font-size":"8",fill:"currentColor"},"复位总线/外设状态机"),t("text",{x:"192",y:"132","font-size":"8",fill:"currentColor"},"预算：0.1 至 2 s"),t("rect",{x:"326",y:"58",width:"128",height:"92",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"340",y:"80","font-size":"10","font-weight":"600",fill:"currentColor"},"L2 对端复位"),t("text",{x:"340",y:"98","font-size":"8",fill:"currentColor"},"重初始化后仍无响应"),t("text",{x:"340",y:"114","font-size":"8",fill:"currentColor"},"断电/复位脚重启模组"),t("text",{x:"340",y:"132","font-size":"8",fill:"currentColor"},"预算：5 至 15 s"),t("rect",{x:"474",y:"58",width:"128",height:"92",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3"}),t("text",{x:"488",y:"80","font-size":"10","font-weight":"600",fill:"currentColor"},"L3 系统复位"),t("text",{x:"488",y:"98","font-size":"8",fill:"currentColor"},"恢复超时、不变量破坏"),t("text",{x:"488",y:"114","font-size":"8",fill:"currentColor"},"先落盘记录，再复位"),t("text",{x:"488",y:"132","font-size":"8",fill:"currentColor"},"预算：1 至 3 s + 重连"),t("rect",{x:"622",y:"58",width:"108",height:"92",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.3","stroke-dasharray":"5 3"}),t("text",{x:"634",y:"80","font-size":"10","font-weight":"600",fill:"currentColor"},"L4 安全锁存"),t("text",{x:"634",y:"98","font-size":"8",fill:"currentColor"},"安全相关或反复复位"),t("text",{x:"634",y:"114","font-size":"8",fill:"currentColor"},"禁止自动恢复"),t("text",{x:"634",y:"132","font-size":"8",fill:"currentColor"},"等待人工确认"),t("line",{x1:"158",y1:"104",x2:"178",y2:"104",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"178,104 170,100 170,108",fill:"currentColor"}),t("line",{x1:"306",y1:"104",x2:"326",y2:"104",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"326,104 318,100 318,108",fill:"currentColor"}),t("line",{x1:"454",y1:"104",x2:"474",y2:"104",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"474,104 466,100 466,108",fill:"currentColor"}),t("line",{x1:"602",y1:"104",x2:"622",y2:"104",stroke:"currentColor","stroke-width":"1.2"}),t("polygon",{points:"622,104 614,100 614,108",fill:"currentColor"}),t("line",{x1:"366",y1:"150",x2:"366",y2:"178",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"4 3"}),t("polygon",{points:"366,178 362,170 370,170",fill:"currentColor"}),t("rect",{x:"236",y:"178",width:"260",height:"46",rx:"4",fill:"none",stroke:"currentColor","stroke-width":"1.2"}),t("text",{x:"250",y:"198","font-size":"9","font-weight":"600",fill:"currentColor"},"恢复成功：向业务状态机投递 EV_RESOURCE_OK"),t("text",{x:"250",y:"214","font-size":"8",fill:"currentColor"},"业务状态机决定回到正常还是保持降级"),t("text",{x:"20",y:"256","font-size":"9",fill:"currentColor"},"升级条件：同一级连续 3 次失败，或该级截止时间到期；不允许无限等待事件。"),t("text",{x:"20",y:"274","font-size":"9",fill:"currentColor"},"L3 之前必须完成故障记录落盘与安全输出；L4 进入前必须确认停机状态对工艺安全。"),t("text",{x:"20",y:"306","font-size":"10","font-weight":"600",fill:"currentColor"},"最坏恢复时间预算：约 21.9 s（L0 至 L3 全部走完）"),t("rect",{x:"60",y:"322",width:"176",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("rect",{x:"236",y:"322",width:"56",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("rect",{x:"292",y:"322",width:"293",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("rect",{x:"585",y:"322",width:"59",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("rect",{x:"644",y:"322",width:"56",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"3 2"}),t("text",{x:"96",y:"342","font-size":"9",fill:"currentColor"},"L0 6.6 s"),t("text",{x:"240",y:"342","font-size":"8",fill:"currentColor"},"L1 2.1"),t("text",{x:"390",y:"342","font-size":"9",fill:"currentColor"},"L2 11 s"),t("text",{x:"592",y:"342","font-size":"8",fill:"currentColor"},"L3 2.2"),t("text",{x:"648",y:"342","font-size":"7",fill:"currentColor"},"会话 2.1"),t("text",{x:"60",y:"316","font-size":"8",fill:"currentColor"},"0"),t("text",{x:"686",y:"316","font-size":"8",fill:"currentColor"},"24 s"),t("text",{x:"20",y:"384","font-size":"9",fill:"currentColor"},"重试成功率：单次成功 p = 0.65 时，3 次内成功 95.7 %；p = 0.3 时只有 65.7 %，低成功率必须靠升级。"),t("text",{x:"20",y:"404","font-size":"9",fill:"currentColor"},"实测 P95 恢复 38 s（含服务器端会话重建），与预算同量级；差距主要来自通信任务调度抖动。"),t("text",{x:"20",y:"424","font-size":"9",fill:"currentColor"},"L4 分支不计入自动恢复时间：它要求人工确认，且进入前已完成安全输出与故障记录。")]),t("figcaption",null,"图 2：恢复等级的升级路径与最坏恢复时间组成。每一级都有明确的触发条件、动作与预算；升级只由“连续失败次数”与“截止时间”两个可测条件驱动，避免案例中“等一个永远不来的事件”式的卡死。")],-1),e(`<h2 id="九、复盘与度量-把一次故障变成一条规则" tabindex="-1">九、复盘与度量：把一次故障变成一条规则 <a class="header-anchor" href="#九、复盘与度量-把一次故障变成一条规则" aria-label="Permalink to &quot;九、复盘与度量：把一次故障变成一条规则&quot;">​</a></h2><p>故障修完不等于结束。案例项目在复盘时把四个缺失分别转成了可检查的规则：所有阻塞等待必须有超时参数，且超时值写入接口注释并由静态检查扫描零值；看门狗喂狗函数只允许在监控任务中调用，其他文件引用即编译失败（用链接脚本或宏改名实现）；恢复状态机的每个状态必须有截止时间字段，缺失则代码评审不通过；每次复位必须留下故障记录，启动时上报并在服务器侧聚合。这四条规则后来阻止了三次同类问题进入发布版本。</p><p>度量指标要能反映“可靠性是否在变好”，而不是只统计“这次修了什么”。建议跟踪五个数：现场故障率（台次/百台·月）、平均恢复时间 MTTR、误复位率（次/台·月）、逃逸缺陷数（测试未发现而现场发现的）、以及故障注入用例对恢复路径的覆盖率。案例项目修复前后 90 天的对比是：失联 14 台次/月降到 0，MTTR 6 小时降到 38 秒，误复位 0.2 次/台·月，恢复路径注入用例从 6 个增加到 47 个，覆盖 L0 至 L4 全部升级分支。这些数字比“已修复”三个字更能说明问题。</p><pre><code>可靠性指标（案例，修复前后各 90 天）：
  现场故障率：14 台次/月（约 200 台）→ 0 台次/月
  MTTR：约 6 h（含上门）→ 38 s（自动恢复，P95）
  误复位率：0.2 次/台·月 → 0.2 次/台·月（保持，说明没有靠频繁复位换稳定）
  恢复路径注入用例：6 → 47，覆盖 L0 至 L4
  可用度：MTTR 38 s、故障 1 次/月 → 停机占比 38 / 2,592,000 ≈ 0.0015 %
  若 MTTR 仍为 6 h：21600 / 2,592,000 ≈ 0.83 %，差三个数量级</code></pre><div class="callout warn"><div class="c-ico" aria-hidden="true">!</div><div class="c-body"><span class="c-title">不要用“自动复位”掩盖设计缺陷</span><p>看门狗和自动恢复是兜底，不是主要手段。如果统计发现设备频繁复位，正确动作是查根因、修超时与死锁，而不是缩短看门狗周期或增加复位次数。复位率上升往往意味着新版本引入了阻塞或内存问题，它是信号，不是噪音。</p></div></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><div class="steps"><div class="step"><div class="s-title">超时全覆盖</div><p>每个阻塞等待（总线、AT、信号量、队列、Flash 操作）是否都有明确超时？超时为 0 或无限等待的调用能否被静态检查或代码评审拦截？</p></div><div class="step"><div class="s-title">错误码纪律</div><p>关键 API 是否标注 <code>warn_unused_result</code>？是否存在空 <code>if</code> 分支或 <code>(void)ret</code> 忽略错误？跨层是否做了映射而不是强转？</p></div><div class="step"><div class="s-title">编译期检查</div><p>结构体大小、寄存器偏移、队列深度、错误码宽度、对齐要求是否都有 <code>_Static_assert</code>？关键不变量是否有运行时断言？</p></div><div class="step"><div class="s-title">panic 与安全状态</div><p>panic 是否先记录现场再安全输出？是否不调用 printf/malloc？复位后能否读回复位原因与启动计数？安全状态是否经过硬件与工艺评审？</p></div><div class="step"><div class="s-title">看门狗条件</div><p>是否存在无条件喂狗？喂狗是否依赖所有关键任务签到？超时是否用 LSI 最小频率校核？复位后是否统计复位原因并上报？</p></div><div class="step"><div class="s-title">恢复状态机</div><p>每一级是否有截止时间与升级目标？连续失败是否升级而不是无限重试？L3/L4 之前是否完成数据保存与安全输出？恢复状态机是否可脱离业务单独测试？</p></div><div class="step"><div class="s-title">故障注入</div><p>是否覆盖单次瞬时错误、连续到上限、迁移中间出错、写持久区掉电四类边界？恢复路径覆盖率是否统计？</p></div><div class="step"><div class="s-title">日志与现场</div><p>日志是否非阻塞、定长、带时间戳与状态？故障记录是否持久化且带 CRC？崩溃时 CFSR/HFSR/MMFAR/BFAR 与栈帧是否保留？能否离线用 addr2line 还原行号？</p></div></div><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul><li><a href="/embedded/02-mcu/peripheral-drivers.html">外设驱动架构</a>：驱动层错误分类、超时预算与总线恢复的具体实现。</li><li><a href="/embedded/02-mcu/rtos.html">RTOS 调度与 IPC</a>：互斥量、优先级继承、任务栈与死锁排查。</li><li><a href="/embedded/01-foundation/interrupts-concurrency.html">中断与并发</a>：中断延迟、临界区、内存序，以及 HardFault 相关背景。</li><li><a href="/embedded/05-modern-c/patterns-hal-driver.html">HAL、驱动模型与分层</a>：错误码在 HAL、设备模型与业务层之间的边界。</li><li><a href="/embedded/05-modern-c/patterns-event-state.html">事件、状态机与命令队列</a>：恢复状态机与业务状态机的解耦、事件队列与超时。</li><li><a href="/embedded/05-modern-c/common-pitfalls.html">嵌入式常见 20 类问题</a>：HardFault、栈溢出、看门狗误复位与 I2C 锁死的定位手册。</li><li><a href="/embedded/04-engineering/testing-ci-hil.html">测试、CI 与 HIL</a>：把故障注入与恢复测试接入流水线。</li></ul><div class="sources"><ol><li>Arm, <em>Armv7-M Architecture Reference Manual</em>（ARM DDI 0403）（A）：HardFault、CFSR/HFSR/MMFAR/BFAR 与异常返回栈帧的定义。</li><li>STMicroelectronics, STM32 各系列参考手册中独立看门狗（IWDG）、窗口看门狗（WWDG）与复位和时钟控制（RCC）章节（A）：超时公式、LSI 特性与复位标志。</li><li>IEC 61508（功能安全）与 ISO 26262（道路车辆功能安全）相关部分（A）：安全状态、诊断覆盖率、故障响应时间的目标与术语。</li><li>MISRA C:2012（A）：错误处理、断言使用与未定义行为的编码约束。</li><li>FreeRTOS 官方文档与源码（B）：任务看门狗、阻塞超时与死锁检测实践。</li><li>Yiu, J., <em>The Definitive Guide to Arm Cortex-M3 and Cortex-M4 Processors</em>（C）：异常处理、栈帧与故障分析章节。</li><li>本文案例数据（失联台次、MTTR、注入用例数、Flash/RAM 开销）来自脱敏项目记录与文中公式估算，标注为 C/D 级，具体以目标芯片、LSI 实测与产品定义为准。</li></ol></div>`,10)])])}const p=n(i,[["render",l]]);export{f as __pageData,p as default};
