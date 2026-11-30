import{_ as o,o as r,c as n,a6 as e,j as t}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"内存、栈与堆：栈帧、中断嵌套、溢出检测与静态池","description":"用一个中断栈溢出踩坏堆的现场案例，讲清 Cortex-M 的栈帧与异常压栈、栈大小的定量估算、canary/MPU/watermark/MSPLIM 检测、堆碎片与静态池、链接期 SRAM 预算、启动时 .data/.bss 初始化，以及对齐、泄漏与越界。","frontmatter":{"title":"内存、栈与堆：栈帧、中断嵌套、溢出检测与静态池","description":"用一个中断栈溢出踩坏堆的现场案例，讲清 Cortex-M 的栈帧与异常压栈、栈大小的定量估算、canary/MPU/watermark/MSPLIM 检测、堆碎片与静态池、链接期 SRAM 预算、启动时 .data/.bss 初始化，以及对齐、泄漏与越界。","outline":[2,3]},"headers":[],"relativePath":"embedded/05-modern-c/memory-stack-heap.md","filePath":"embedded/05-modern-c/memory-stack-heap.md","lastUpdated":1796043008000}'),a={name:"embedded/05-modern-c/memory-stack-heap.md"};function c(i,d,l,s,h,_){return r(),n("div",null,[...d[0]||(d[0]=[e(`<header class="doc-head"><div class="eyebrow">嵌入式 · 05 现代 C · 运行时内存</div><h1>内存、栈与堆：栈帧、中断嵌套、溢出检测与静态池</h1><p class="doc-lead"> 链接脚本能告诉你内存被分成了几段，但真正决定系统会不会随机崩溃的，是运行期每一层栈帧用了多少字节、 中断嵌套压了几次现场、堆上的空闲块碎成了什么形状。本页从一个“中断栈溢出踩坏堆”的现场案例出发， 给出栈大小的定量估算方法、四种溢出检测手段、堆碎片与静态池的取舍、链接期预算表、启动时的段初始化， 以及对齐、泄漏与越界的工程防护。链接与加载的基本概念不在这里重复，见内存布局专页。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-MEM</span><span class="chip">维度：栈预算 / 堆管理 / 启动与对齐</span><span class="chip tone-brand">适用：Cortex-M0+/M3/M4/M7/M33</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-11-30</span></div></header><h2 id="一、工程现场-中断栈溢出踩坏堆-表现为-变量自己变了" tabindex="-1">一、工程现场：中断栈溢出踩坏堆，表现为“变量自己变了” <a class="header-anchor" href="#一、工程现场-中断栈溢出踩坏堆-表现为-变量自己变了" aria-label="Permalink to &quot;一、工程现场：中断栈溢出踩坏堆，表现为“变量自己变了”&quot;">​</a></h2><p> 某工业网关使用 STM32F405（168 MHz、192 KB SRAM，工程只用其中 64 KB 连续区域），裸机加一个简单调度器。 交付两个月后，现场约 1 % 的设备在连续运行三天左右复位一次，故障记录里 PC 停在 <code>free()</code> 内部， 同时有一个全局 RSSI 值偶尔变成 0。实验室常温老化一周都不复现，只有接入某类长报文、并且链路误码率较高时才出现。 </p><p> 崩溃转储提供的第一条线索是 HardFault 状态：<code>CFSR</code> 显示精确数据访问错误，出错地址落在堆区， 调用栈里是“解析完一帧后释放临时缓冲”的路径。团队先按常规思路审了所有 <code>malloc</code>/<code>free</code>： 没有重复释放，没有释放栈上地址，分配大小也没有越界。堆块头部的魔数检查发现某个在用块的头被改写过， 但没有任何代码写到那个位置——这说明破坏者不是堆本身，而是别的内存区域越界过来。 </p><p> 真正把方向定下来的是栈涂色。启动时把主栈区域全部写成 <code>0xCD</code> 模式，运行一段时间后从栈底向高地址扫描， 统计还有多少字节保持原样，就能反推出最深用到哪里。实验室正常路径下只用了 780 字节，看起来 2 KB 的主栈很宽裕； 但把误码注入打开、让每帧都走错误处理路径后，最深一次用了 2 568 字节——比预留的 2 048 字节多出 520 字节， 正好压进紧挨着栈底下方、正在使用的堆块头部。 </p><pre><code>/* 栈最坏路径的构成（单位：字节，Cortex-M4F 开启 FPU） */
主循环调用链                        620
SPI 中断：异常帧 104 + 调用链 1 460 = 1 564
  （错误路径里调用 snprintf 格式化诊断信息，占了大头）
嵌套 TIM2 中断：异常帧 104 + 调用链 280 = 384
最坏合计 = 620 + 1 564 + 384 = 2 568
预留 2 048 → 越界 520，压在堆块头上
按 25 % 余量：2 568 × 1.25 = 3 210 → 应取 4 096 字节</code></pre><p> 根因有三层。第一层是 <code>snprintf</code> 被放进了中断错误路径，newlib 的格式化内部会用到较大的栈帧和 额外的库调用；第二层是中断嵌套没有做最坏情况分析，SPI 中断可以被更高优先级的 TIM2 抢占， 每个嵌套层都要重新压一次异常帧；第三层是栈和堆在链接脚本里紧邻，栈向下溢出时没有任何保护， 第一次越界就直接改写了堆的管理数据，故障点与根因相隔很远。 </p><p> 修复分四步：把诊断格式化移到主循环，中断只记录错误码与时间戳；把主栈从 2 KB 提到 4 KB， 并在链接脚本里于栈底留出不可访问的 MPU 保护区；在 CI 里打开 <code>-fstack-usage</code> 并设置 <code>-Wstack-usage=512</code>，让超预算的函数在编译期暴露；最后把堆从 6 KB 缩到 4 KB， 把长期存在的缓冲改成静态池，腾出空间给栈。代价是 60 台设备返厂升级、三周排查，以及一份新增的 栈用量基线报告。 </p><div class="callout danger"><div class="c-title">栈溢出为什么常常先踩堆</div><p>多数链接脚本把栈放在 RAM 顶端、向下生长，堆紧随其后向上生长。栈溢出第一脚就踩在堆的低地址端，也就是块头与空闲链表指针所在的位置。于是现象是“堆操作崩溃”或“某个全局变量变了”，而真正的问题在几百字节之外的栈上。</p></div>`,9),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 720 320",role:"img","aria-label":"栈向下生长越过预留边界进入堆区：2 KB 主栈实际使用 2568 字节，多出的 520 字节覆盖了堆块头部，导致后续 free 崩溃"},[t("text",{x:"20",y:"24","font-size":"13","font-weight":"600",fill:"currentColor"},"栈向下长、堆向上长：越界 520 字节正好落在块头上"),t("rect",{x:"120",y:"40",width:"360",height:"44",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"300",y:"60","font-size":"10","text-anchor":"middle",fill:"currentColor"},"RAM 顶端（_estack）"),t("text",{x:"300",y:"76","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"栈指针从这里开始，向下生长"),t("rect",{x:"120",y:"84",width:"360",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"4 3"}),t("text",{x:"300",y:"109","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"正常主链最深 780 B（实验室）"),t("rect",{x:"120",y:"124",width:"360",height:"46",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"300",y:"145","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"2 048 B 预留线（栈底 / MPU 保护区应在此）"),t("text",{x:"300",y:"161","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"实际最深 2 568 B：越界 520 B"),t("rect",{x:"120",y:"178",width:"360",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.6"}),t("text",{x:"300",y:"196","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"堆块头（8 B）+ 负载：被越界写覆盖"),t("text",{x:"300",y:"212","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"≈ 向下 520 B 的位置"),t("rect",{x:"120",y:"226",width:"360",height:"40",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"300",y:"245","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},"堆向上生长：空闲链表指针、魔数、大小"),t("rect",{x:"120",y:"274",width:"360",height:"34",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"300",y:"295","font-size":"9.5","text-anchor":"middle",fill:"currentColor"},".bss / .data：RSSI 等全局变量也在这条扫射线上"),t("text",{x:"500",y:"60","font-size":"9.5",fill:"currentColor"},"只要越界 1 字节，块头就坏；"),t("text",{x:"500",y:"78","font-size":"9.5",fill:"currentColor"},"下一次 malloc/free 才发现，"),t("text",{x:"500",y:"96","font-size":"9.5",fill:"currentColor"},"但根因在中断错误路径。"),t("text",{x:"500",y:"124","font-size":"9.5",fill:"currentColor"},"防护：栈底留 32 B"),t("text",{x:"500",y:"142","font-size":"9.5",fill:"currentColor"},"MPU 不可访问区，"),t("text",{x:"500",y:"160","font-size":"9.5",fill:"currentColor"},"越界当场 MemManage，"),t("text",{x:"500",y:"178","font-size":"9.5",fill:"currentColor"},"而不是等堆崩。")]),t("figcaption",null,"图 1：栈与堆在 RAM 中相向生长，栈溢出会先破坏堆的元数据。若栈底没有保护区，故障现象会出现在很久之后的堆操作上；把保护区放在栈底，越界会在发生时立即触发 MemManage 异常。")],-1),e(`<h2 id="二、栈帧与中断嵌套-每一层到底吃掉多少字节" tabindex="-1">二、栈帧与中断嵌套：每一层到底吃掉多少字节 <a class="header-anchor" href="#二、栈帧与中断嵌套-每一层到底吃掉多少字节" aria-label="Permalink to &quot;二、栈帧与中断嵌套：每一层到底吃掉多少字节&quot;">​</a></h2><p> 在 Cortex-M 上，栈用量由三部分叠加：普通函数调用链的栈帧、异常进入时硬件压入的现场、以及被中断打断的 嵌套层级。AAPCS32 规定公共接口处栈指针保持 8 字节对齐，编译器会据此插入填充；每个函数的栈帧包含 保存的寄存器、局部变量、对齐填充，以及为调用更深函数预留的参数字。这些都是可以在编译产物里量出来的， 不需要凭经验猜。 </p><p> 异常进入时，硬件会压入一个基本栈帧：<code>R0–R3</code>、<code>R12</code>、<code>LR</code>、 <code>PC</code>、<code>xPSR</code>，共 8 个字、32 字节。如果 FPU 处于活动状态并且使能了浮点上下文， 还会追加 18 个字（<code>S0–S15</code>、<code>FPSCR</code> 与保留字），合计 26 个字、104 字节。 中断嵌套时，每被抢占一层就多压一个这样的帧；但“背靠背中断”（一个 ISR 返回后立刻进入另一个中断） 采用尾链复用同一个帧，不会重复压栈，做最坏预算时不要把它和嵌套重复计算。 </p><div class="table-wrap"><table class="data"><caption>表 1：Cortex-M 栈用量组成部分（条件：Cortex-M3/M4/M4F，AAPCS32，GCC -O2；是否压 FP 帧取决于 FPCCR 配置与实际是否使用浮点）</caption><thead><tr><th>组成部分</th><th>典型大小</th><th>触发条件</th><th>备注</th></tr></thead><tbody><tr><td>异常基本帧</td><td>32 B（8 字）</td><td>任何中断/异常进入</td><td>R0–R3、R12、LR、PC、xPSR</td></tr><tr><td>FP 扩展帧</td><td>+72 B（18 字）</td><td>FPU 活动且中断期间使用浮点</td><td>合计 104 B；未使用浮点时可关闭以省栈</td></tr><tr><td>ISR 调用链</td><td>几十到上千 B</td><td>ISR 及其调用函数的局部变量与保存寄存器</td><td>格式化输出、浮点运算、协议解析是大户</td></tr><tr><td>主循环调用链</td><td>几百 B</td><td>主循环当前调用深度</td><td>被中断时整条链都还在栈上</td></tr><tr><td>嵌套层</td><td>每层 +32 或 +104 B</td><td>高优先级中断抢占低优先级 ISR</td><td>层数等于可嵌套的优先级级数</td></tr><tr><td>对齐填充</td><td>0–7 B</td><td>SP 需保持 8 字节对齐</td><td>预算时按每个帧向上取整到 8</td></tr></tbody></table></div><pre><code>/* 最坏栈用量估算公式（按优先级从低到高叠加） */
S_total = align8(S_main)
        + Σ over preemption levels i { align8(frame_i) + align8(S_isr_i) }
frame_i = 32 B（无 FP）或 104 B（有 FP）
规划值  = ceil(S_total × 1.25, 8)      /* 25 % 余量 + 8 字节对齐 */

/* 代入现场数字 */
S_main = 620
level1 = align8(104) + align8(1 460) = 1 564
level2 = align8(104) + align8(280)   = 384
S_total = 620 + 1 564 + 384 = 2 568 B
规划值  = ceil(2 568 × 1.25, 8) = 3 210 → 分配 4 KB</code></pre><p> 公式里有两个容易漏掉的点。第一，<code>S_main</code> 不是“主函数用了多少”，而是“中断发生时正在执行的那条 最深调用链用了多少”，所以要按所有可能被中断打断的位置取最坏值，包括库函数内部——编译器对库函数的栈用量 往往不透明，只能实测或查文档。第二，嵌套层级不是“中断优先级个数”，而是“实际可能同时挂起并抢占的层数”， 由 NVIC 优先级配置和中断触发频率共同决定；把所有优先级都按可嵌套算，会得到一个安全但过于保守的数字， 按实测最坏嵌套层数算，才既安全又不浪费。 </p><p> 还有一个隐蔽的叠加项：<code>printf</code>/<code>snprintf</code> 这类库函数内部可能调用 <code>malloc</code> 或者使用较大的临时缓冲，它们本身的栈帧不可预测，而且在不同 C 库版本之间差异很大。工程规则应该是 “中断里不调用格式化输出”，把格式化留给主循环或一个专门的日志任务，这样栈预算才能收敛到一个可计算的值。 </p><h2 id="三、栈大小的定量估算-三种证据-互相校验" tabindex="-1">三、栈大小的定量估算：三种证据，互相校验 <a class="header-anchor" href="#三、栈大小的定量估算-三种证据-互相校验" aria-label="Permalink to &quot;三、栈大小的定量估算：三种证据，互相校验&quot;">​</a></h2><p> 只靠一种方法定栈大小，要么过于保守浪费 RAM，要么过于乐观留下隐患。可行的做法是三种证据交叉验证： 编译期静态分析给出每条调用链的栈用量上界，运行期涂色测量给出实际峰值，异常保护给出“确实越界过”的硬证据。 三者一致，预算才算成立。 </p><p> 静态分析最直接的工具是 GCC 的 <code>-fstack-usage</code>，它会为每个函数生成一条记录（文件、行、函数名、 栈字节数、是否动态），配合 <code>-fcallgraph-info</code> 还能导出调用图。用脚本把调用图上的栈用量沿最坏路径 求和，就得到每条链的上界。它的局限是遇到函数指针、递归、可变长数组或内联汇编时会给出“动态”标记， 这些位置必须人工落实。另一个实用选项是 <code>-Wstack-usage=N</code>，超过阈值的函数直接告警，适合放进 CI 做回归门禁。 </p><pre><code># 生成 .su 文件并汇总最坏路径
arm-none-eabi-gcc -std=gnu17 -mcpu=cortex-m4 -mthumb -O2 \\
    -fstack-usage -fcallgraph-info=su -c src/protocol.c -o build/protocol.o
# protocol.su 每行形如：
# src/protocol.c:214:6:decode_frame   180    static
awk -F&#39;\\t&#39; &#39;{ if ($2+0 &gt; max) { max=$2+0; line=$1 } } END { print max, line }&#39; build/*.su</code></pre><p> 运行期测量用“涂色法”：启动时把整块栈区域写成固定模式，程序跑完一段典型业务后，从栈底向高地址扫描， 数出还有多少字节没被改写，就能反推峰值。涂色法的前提是模式值不会被程序正常写成， <code>0xCD</code>、<code>0xA5</code> 这类值是常用选择；测量要在最坏业务路径上做，包括错误处理、 通信重传、诊断命令，不能只跑正常流程。它给出的是“观察到的最坏值”，不是数学上界，所以结果仍要乘余量。 </p><pre><code>#define STACK_PAINT  0xCDCDCDCDu

extern uint32_t _sstack[];        /* 链接脚本给出的栈底符号 */
extern uint32_t _estack[];        /* 栈顶（初始 MSP） */

void stack_paint(void)            /* 在 main 开头、任何深调用之前调用 */
{
    for (uint32_t *p = _sstack; p &lt; (uint32_t *)__get_MSP(); ++p)
        *p = STACK_PAINT;
}

uint32_t stack_peak_bytes(void)   /* 扫描未被改写的涂色区域 */
{
    uint32_t *base = _sstack;
    uint32_t  words = (uint32_t)((uintptr_t)_estack - (uintptr_t)_sstack) / 4u;
    uint32_t  untouched = 0;
    while (untouched &lt; words &amp;&amp; base[untouched] == STACK_PAINT)
        ++untouched;
    return (words - untouched) * 4u;   /* 峰值上界，偏保守（含对齐空洞） */
}</code></pre><p> 第三种证据来自异常保护：如果栈底配置了 MPU 不可访问区，或者芯片支持 MSPLIM，那么任何一次越界都会当场 触发异常，并在故障状态寄存器里留下“栈极限”相关的标志。这条证据比前两种都硬，因为它不依赖“跑到了最坏路径”， 而是由硬件在越界发生的瞬间记录。缺点是它只在越界时提供信息，正常情况下仍然需要前两种方法给出预算。 </p><div class="table-wrap"><table class="data"><caption>表 2：栈用量估算与检测手段的取舍（条件：裸机或 RTOS 的 Cortex-M 工程，GCC/Clang 工具链；商业静态分析工具按项目授权另计）</caption><thead><tr><th>手段</th><th>能回答的问题</th><th>成本</th><th>局限</th></tr></thead><tbody><tr><td><code>-fstack-usage</code> + 调用图</td><td>每条调用链的静态上界</td><td>低，可进 CI</td><td>函数指针、递归、库函数标为动态，需人工落实</td></tr><tr><td>栈涂色 + 峰值扫描</td><td>实际业务路径的峰值</td><td>低，需专门跑最坏场景</td><td>只覆盖跑过的路径；涂色本身略增启动时间</td></tr><tr><td>MPU 栈底保护区</td><td>是否发生过越界</td><td>中，需配置 MPU 与故障处理</td><td>保护区最小 32 B，越界后系统通常只能复位</td></tr><tr><td>MSPLIM/PSPLIM</td><td>是否越过硬件栈极限</td><td>低，ARMv8-M 原生支持</td><td>仅部分内核；越界后同样需故障处理</td></tr><tr><td>商业静态分析</td><td>形式化的栈上界</td><td>高，需建模与授权</td><td>对间接调用仍需人工提供目标集合</td></tr></tbody></table></div><h2 id="四、栈溢出检测-canary、mpu、watermark-各管一段" tabindex="-1">四、栈溢出检测：canary、MPU、watermark 各管一段 <a class="header-anchor" href="#四、栈溢出检测-canary、mpu、watermark-各管一段" aria-label="Permalink to &quot;四、栈溢出检测：canary、MPU、watermark 各管一段&quot;">​</a></h2><p> 三种检测手段并不是互相替代，而是分别覆盖“事后统计”“越界瞬间”“运行期持续监控”三个时间点。 水印（watermark）是事后统计：跑完再看峰值，用于定预算和回归对比，不能防止越界。 canary 是周期性检查：在栈底放魔数，主循环或 SysTick 里定期核对，发现被改写就进入安全状态并记录， 它只能发现“已经越界”，且如果越界写入的值恰好等于魔数就会漏报。 MPU 保护区是即时拦截：把栈底下方 32 字节配置为不可访问，越界访问当场触发 MemManage， 代价是保护区最小 32 字节、且需要 MPU 支持。 </p><pre><code>#define STACK_CANARY  0xDEADBEEFu

extern uint32_t _sstack[];                 /* 栈底，canary 放在最低一个字 */

void stack_canary_init(void)
{
    _sstack[0] = STACK_CANARY;            /* 启动时写入，之后不应再被修改 */
}

bool stack_canary_ok(void)
{
    return _sstack[0] == STACK_CANARY;    /* 周期性调用；为假说明栈已越界 */
}

/* MPU 保护区：栈底下方 32 B 设为不可访问（简化示意） */
void stack_guard_init(void)
{
    MPU-&gt;RNR  = 0;
    MPU-&gt;RBAR = (uint32_t)&amp;_sstack[0] &amp; ~0x1Fu;
    MPU-&gt;RASR = MPU_RASR_ENABLE_Msk | (4u &lt;&lt; MPU_RASR_SIZE_Pos)   /* 2^(4+1) = 32 B */
              | (0u &lt;&lt; MPU_RASR_AP_Pos);                         /* AP=0：不可访问 */
    MPU-&gt;CTRL = MPU_CTRL_ENABLE_Msk | MPU_CTRL_PRIVDEFENA_Msk;
    __DSB();
    __ISB();
}</code></pre><p> 在 ARMv8-M（Cortex-M23/M33）上还有更轻的方案：硬件栈极限寄存器。设置 <code>MSPLIM</code> 后，任何低于极限的 栈访问都会触发异常，不需要 MPU 区域规划，也不占用额外的 32 字节保护区。它和 MPU 可以同时使用： MSPLIM 管“栈指针越界”，MPU 管“越过栈指针的数组写穿”，两者覆盖的失效模式不同。 </p><pre><code>/* ARMv8-M：硬件栈极限（CMSIS 提供 __set_MSPLIM/__get_MSPLIM） */
static void stack_limit_init(void)
{
    __set_MSPLIM((uint32_t)&amp;_sstack[0]);   /* 低于此地址的栈访问触发异常 */
}</code></pre><p> 故障处理里要把证据留下来。Cortex-M 的异常帧已经压在栈上，故障处理函数可以从中取出出错时的 PC、LR 与 xPSR，结合 <code>CFSR</code>、<code>MMFAR</code>、<code>BFAR</code> 判断是取指、数据访问还是压栈失败。 如果栈指针本身已经不可信，硬故障处理函数要切换到一段独立的应急栈再记录，否则记录过程会再次触发故障。 这些信息是区分“栈溢出”“空指针”“外设访问越界”的关键，比一句“HardFault”有用得多。 </p><div class="callout warn"><div class="c-title">canary 通过不等于栈安全</div><p>canary 只能发现“写到了栈底第一个字”。如果越界只发生了一瞬间、又被后续深调用覆盖回来，或者写穿的位置跳过了 canary（例如大数组直接跨过它），检查就会漏报。把 canary、MPU 保护区和涂色测量三者组合使用，才能同时拿到“有没有越界”“什么时候越界”“最深到哪”三类信息。</p></div><h2 id="五、堆碎片与静态池-把不确定性从运行期挪到链接期" tabindex="-1">五、堆碎片与静态池：把不确定性从运行期挪到链接期 <a class="header-anchor" href="#五、堆碎片与静态池-把不确定性从运行期挪到链接期" aria-label="Permalink to &quot;五、堆碎片与静态池：把不确定性从运行期挪到链接期&quot;">​</a></h2><p> 堆的问题不是“分配慢”，而是“行为不可预测”。标准 <code>malloc</code> 的分配时间取决于空闲链表的形状， 碎片程度取决于历史分配序列，最坏情况下总空闲量足够却没有一个连续块可用。嵌入式系统通常没有虚拟内存， 碎片无法通过整理消除，只能靠设计避免。 </p><p> 看一个具体的碎片例子：6 KB 堆，块头 8 字节，负载 100 字节，按 8 字节对齐后每块实际占 112 字节。 先分配 12 块（1 344 字节），再释放其中 6 块，空闲总量是 672 字节，但它们分散在 6 个 112 字节的块里； 此时申请 480 字节会失败——空闲总量是请求量的 1.4 倍，最大连续块却只有 112 字节。这类失败在实验室很难 复现，因为实验室的分配序列往往比现场简单。 </p><pre><code>/* 碎片算例 */
堆大小            6 072 B（含对齐）
每块占用          align8(8 + 100) = 112 B
分配 12 块        12 × 112 = 1 344 B
释放其中 6 块     空闲 6 × 112 = 672 B，分 6 段
申请 480 B       失败：最大连续块 112 B
空闲/请求         672 / 480 = 1.4 倍，仍然失败
结论：碎片问题不能用“空闲总量”判断，只能看“最大连续块”</code></pre><p> 静态池把这个问题从运行期挪到链接期：块大小固定、块数量固定、分配与释放都是 O(1) 的链表操作， 最坏时间可计算，永远不会产生碎片。代价是内部浪费（请求 60 字节也占 64 字节）和容量上限， 但这两个代价都可以在链接期精确核算，比“堆还有多少余量”这种模糊问题好回答得多。协议栈、网络缓冲、 日志队列这类对象大小固定的场景，几乎都应该用静态池而不是堆。 </p><pre><code>#include &lt;stdint.h&gt;
#include &lt;stdbool.h&gt;

#define POOL_BLOCK 64u
#define POOL_COUNT 32u

typedef union block {
    union block *next;              /* 空闲时串成链表 */
    uint64_t     align;             /* 保证 8 字节对齐 */
    uint8_t      bytes[POOL_BLOCK];
} block_t;

_Static_assert(sizeof(block_t) == POOL_BLOCK, &quot;block size mismatch&quot;);

static block_t pool[POOL_COUNT];
static block_t *free_list;

void pool_init(void)
{
    for (unsigned i = 0; i + 1u &lt; POOL_COUNT; ++i)
        pool[i].next = &amp;pool[i + 1u];
    pool[POOL_COUNT - 1u].next = NULL;
    free_list = &amp;pool[0];
}

void *pool_alloc(void)              /* 单核：调用点用临界区或保证不被 ISR 并发调用 */
{
    block_t *b = free_list;
    if (b != NULL)
        free_list = b-&gt;next;
    return b;
}

void pool_free(void *p)
{
    block_t *b = (block_t *)p;
    b-&gt;next = free_list;
    free_list = b;
}</code></pre><p> 池的容量要给“最坏并发”而不是平均值：如果协议栈允许 8 个连接、每个连接同时挂 3 个待发缓冲，池至少要 24 块， 再留 25 % 余量取 32 块。池耗尽的处理必须显式：返回 NULL、丢帧并计数，或走背压让生产者暂停； 最忌讳的是“池空时回退到 malloc”，这等于把碎片问题又请了回来，而且让最坏路径多了一次不可预测的分配。 </p><div class="table-wrap"><table class="data"><caption>表 3：堆与静态池的工程取舍（条件：单核 Cortex-M、无 MMU、长期运行不重启的固件；RTOS 场景下还需考虑任务间并发与优先级）</caption><thead><tr><th>维度</th><th>通用堆 malloc/free</th><th>固定大小静态池</th><th>选择建议</th></tr></thead><tbody><tr><td>碎片</td><td>存在，不可整理</td><td>无外部碎片，有内部浪费</td><td>对象大小固定时用池</td></tr><tr><td>最坏分配时间</td><td>取决于链表形状，不可界定</td><td>O(1)，几个周期</td><td>实时路径用池</td></tr><tr><td>容量</td><td>共享，灵活</td><td>固定，可能耗尽</td><td>给最坏并发 + 25 % 余量</td></tr><tr><td>ISR 可用性</td><td>默认不可重入，不可用</td><td>配合临界区可用</td><td>ISR 里尽量避免分配</td></tr><tr><td>可分析性</td><td>需记录分配历史</td><td>链接期即可核算</td><td>安全相关模块一律用池</td></tr></tbody></table></div>`,30),t("div",{class:"figure"},[t("svg",{viewBox:"0 0 720 300",role:"img","aria-label":"同样空闲总量下堆块碎片化导致大请求失败，而固定大小静态池没有外部碎片"},[t("text",{x:"20",y:"24","font-size":"13","font-weight":"600",fill:"currentColor"},"空闲总量相同，可用性不同：碎片 vs 池"),t("text",{x:"20",y:"54","font-size":"10.5",fill:"currentColor"},"堆：12 块中释放 6 块，空闲 672 B 分散，申请 480 B 失败"),t("rect",{x:"20",y:"66",width:"84",height:"34",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"62",y:"87","font-size":"9","text-anchor":"middle",fill:"currentColor"},"用"),t("rect",{x:"104",y:"66",width:"84",height:"34",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"3 3"}),t("text",{x:"146",y:"87","font-size":"9","text-anchor":"middle",fill:"currentColor"},"空 112"),t("rect",{x:"188",y:"66",width:"84",height:"34",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"230",y:"87","font-size":"9","text-anchor":"middle",fill:"currentColor"},"用"),t("rect",{x:"272",y:"66",width:"84",height:"34",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"3 3"}),t("text",{x:"314",y:"87","font-size":"9","text-anchor":"middle",fill:"currentColor"},"空 112"),t("rect",{x:"356",y:"66",width:"84",height:"34",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"398",y:"87","font-size":"9","text-anchor":"middle",fill:"currentColor"},"用"),t("rect",{x:"440",y:"66",width:"84",height:"34",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"3 3"}),t("text",{x:"482",y:"87","font-size":"9","text-anchor":"middle",fill:"currentColor"},"空 112"),t("text",{x:"540",y:"80","font-size":"9.5",fill:"currentColor"},"请求 480 B："),t("text",{x:"540",y:"96","font-size":"9.5",fill:"currentColor"},"没有 4 个连续空块"),t("text",{x:"20",y:"128","font-size":"10.5",fill:"currentColor"},"静态池：32 块 × 64 B，空闲块串成链表，任意时刻可分配"),t("rect",{x:"20",y:"140",width:"42",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"41",y:"159","font-size":"8.5","text-anchor":"middle",fill:"currentColor"},"用"),t("rect",{x:"62",y:"140",width:"42",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"83",y:"159","font-size":"8.5","text-anchor":"middle",fill:"currentColor"},"用"),t("rect",{x:"104",y:"140",width:"42",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1"}),t("text",{x:"125",y:"159","font-size":"8.5","text-anchor":"middle",fill:"currentColor"},"用"),t("rect",{x:"146",y:"140",width:"42",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"3 3"}),t("text",{x:"167",y:"159","font-size":"8.5","text-anchor":"middle",fill:"currentColor"},"空"),t("rect",{x:"188",y:"140",width:"42",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"3 3"}),t("text",{x:"209",y:"159","font-size":"8.5","text-anchor":"middle",fill:"currentColor"},"空"),t("rect",{x:"230",y:"140",width:"42",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"3 3"}),t("text",{x:"251",y:"159","font-size":"8.5","text-anchor":"middle",fill:"currentColor"},"空"),t("rect",{x:"272",y:"140",width:"42",height:"30",fill:"none",stroke:"currentColor","stroke-width":"1.1","stroke-dasharray":"3 3"}),t("text",{x:"293",y:"159","font-size":"8.5","text-anchor":"middle",fill:"currentColor"},"空"),t("text",{x:"340",y:"159","font-size":"9.5",fill:"currentColor"},"空闲块通过 next 指针串联，分配与释放都是 O(1)，无外部碎片"),t("text",{x:"20",y:"204","font-size":"10.5",fill:"currentColor"},"代价：内部浪费（申请 60 B 也占 64 B）、容量上限固定、池空时行为必须显式设计。"),t("text",{x:"20",y:"228","font-size":"10.5",fill:"currentColor"},"适合：协议缓冲、日志记录、网络 pbuf、事件节点——对象大小固定且生命周期可控的场景。"),t("text",{x:"20",y:"252","font-size":"10.5",fill:"currentColor"},"不适合：大小差异极大、生命周期长的通用对象；这类需求应重新划分对象类型，而不是回到 malloc。"),t("text",{x:"20",y:"282","font-size":"10.5",fill:"currentColor"},"关键指标不是“空闲多少字节”，而是“最坏情况下还能否满足一次最大请求”。")]),t("figcaption",null,"图 2：碎片让“空闲总量”失去意义。固定大小池用一点内部浪费换来了确定的最坏分配时间与零外部碎片；池耗尽必须作为显式错误处理，而不是回退到堆。")],-1),e(`<h2 id="六、链接期内存规划-先分预算-再写链接脚本" tabindex="-1">六、链接期内存规划：先分预算，再写链接脚本 <a class="header-anchor" href="#六、链接期内存规划-先分预算-再写链接脚本" aria-label="Permalink to &quot;六、链接期内存规划：先分预算，再写链接脚本&quot;">​</a></h2><p> 链接脚本不是“把段放进去”的容器，而是一份内存预算表。做法是先按功能列出 RAM 与 Flash 的占用项， 给每一项一个数字和依据，再让链接脚本体现这些边界。栈和堆不要用“剩余空间”自动填充， 那是把预算问题推迟到运行期；正确做法是给栈一个固定保留区，堆一个固定上限，其余作为显式余量。 </p><div class="table-wrap"><table class="data"><caption>表 4：64 KB 连续 SRAM 的预算示例（条件：STM32F405 工程，修复后的栈与堆规模；余量按不低于 20 % 控制，且 DMA 缓冲额外对齐）</caption><thead><tr><th>区域</th><th>大小</th><th>依据</th><th>保护手段</th></tr></thead><tbody><tr><td><code>.data</code> + <code>.bss</code></td><td>24.0 KB</td><td>map 文件统计，含协议状态与查找表</td><td>CI 尺寸门禁，超过阈值失败</td></tr><tr><td>主栈 MSP</td><td>4.0 KB</td><td>最坏路径 2 568 B × 1.25，向上取整</td><td>栈底 32 B MPU 保护区 + canary</td></tr><tr><td>堆（仅初始化阶段）</td><td>4.0 KB</td><td>启动时一次性分配，之后不再使用</td><td>启动完成后锁死，计数器归零告警</td></tr><tr><td>任务/回调栈</td><td>2.5 KB</td><td>两个 1 KB + 一个 512 B，各自留余量</td><td>每任务水印 + 栈底魔数</td></tr><tr><td>DMA 与通信缓冲</td><td>8.0 KB</td><td>SPI 双缓冲、UART 环、ADC 缓冲</td><td>32 字节对齐，链接脚本 ALIGN</td></tr><tr><td>余量</td><td>21.5 KB</td><td>不低于总量 20 %，用于后续功能</td><td>作为独立段显式保留，不自动并给堆</td></tr></tbody></table></div><pre><code>/* 链接脚本片段：栈与堆显式划定边界（STM32Cube 风格的简化写法） */
_estack = ORIGIN(RAM) + LENGTH(RAM);              /* 栈顶，供向量表第 0 项使用 */

.stack (ORIGIN(RAM) + LENGTH(RAM) - _stack_size) (NOLOAD) :
{
    . = ALIGN(8);
    _sstack = .;                                  /* 栈底符号，给 canary/MPU 用 */
    . = . + _stack_size;
} &gt; RAM

/* 堆不使用“一直长到栈”的写法，而是显式给定上限 */
.heap (NOLOAD) :
{
    . = ALIGN(8);
    _sheap = .;
    . = . + _heap_size;
    _eheap = .;
} &gt; RAM
ASSERT(_eheap &lt; _sstack - 32, &quot;heap and stack collide&quot;)</code></pre><p> 这样一来，栈溢出、堆增长、余量消耗都会以一个明确的地址关系体现出来，链接器甚至可以用 <code>ASSERT</code> 在构建时检查“堆顶与栈底是否重叠”。再配合 map 文件里各段的大小变化，就能在每次提交时看到内存预算的漂移。 如果使用 RTOS，主栈（MSP）只服务异常处理，任务各自使用 PSP 栈，每个任务的栈要单独按它的最深调用链估算， 不能共用同一个平均值；栈底同样建议加保护，因为任务栈溢出往往先破坏相邻任务的控制块。 </p><p> DMA 缓冲的对齐要在链接期解决，而不是运行期再调整。带 D-cache 的 M7 上，DMA 缓冲必须按 cache line（常见 32 字节） 对齐，否则一次 clean/invalidate 会波及相邻数据；链接脚本里用 <code>ALIGN(32)</code> 给一段专用区域， C 代码里再用 <code>_Alignas(32)</code> 双重保证，比“malloc 出来碰运气”可靠得多。对齐会引入填充， 这段填充也要算进预算，不能假设“申请 1 000 字节就占 1 000 字节”。 </p><h2 id="七、启动时-data-与-bss-几十微秒的初始化-决定了-全局变量是不是零" tabindex="-1">七、启动时 .data 与 .bss：几十微秒的初始化，决定了“全局变量是不是零” <a class="header-anchor" href="#七、启动时-data-与-bss-几十微秒的初始化-决定了-全局变量是不是零" aria-label="Permalink to &quot;七、启动时 .data 与 .bss：几十微秒的初始化，决定了“全局变量是不是零”&quot;">​</a></h2><p> 复位后硬件从向量表第 0 项取出初始栈指针装入 MSP，从第 1 项取出 Reset_Handler 地址开始执行。 此时 <code>.data</code> 还在 Flash 的加载地址（LMA）上，<code>.bss</code> 的内容是 RAM 上电后的随机值， 两者都需要在进入 <code>main</code> 之前由启动代码处理：把 <code>.data</code> 从 Flash 拷到 RAM 的运行地址（VMA）， 把 <code>.bss</code> 全部清零。顺序不能颠倒，也不能漏掉任何一段，否则“初始化为 0 的全局变量”就是一个假前提。 </p><pre><code>extern uint32_t _sidata[], _sdata[], _edata[];   /* .data 的 LMA 与 VMA 边界 */
extern uint32_t _sbss[], _ebss[];               /* .bss 边界 */
extern void _init(void);

void Reset_Handler(void)
{
    SystemInit();                                /* 时钟、FPU、看门狗等，尽早完成 */
    for (uint32_t *src = _sidata, *dst = _sdata; dst &lt; _edata; )
        *dst++ = *src++;                         /* .data：Flash → RAM */
    for (uint32_t *p = _sbss; p &lt; _ebss; )
        *p++ = 0u;                               /* .bss：清零，不包含 .noinit */
    __libc_init_array();                         /* C++ 构造与 constructor 属性函数 */
    main();
    for (;;) { }                                 /* main 不应返回 */
}</code></pre><p> 这段初始化的耗时可以直接算出来，对启动时间敏感的产品（例如要求 100 ms 内出第一帧）必须算。 假设 <code>.data</code> 6 KB、<code>.bss</code> 18 KB：拷贝按每个字 4 个周期（含 Flash 等待）， <code>1 536 × 4 = 6 144</code> 周期；清零按每个字 2 个周期，<code>4 608 × 2 = 9 216</code> 周期； 合计约 15 360 周期，在 168 MHz 下是 <code>15 360 / 168 000 000 ≈ 91.4 µs</code>。 如果 Flash 等待周期按两倍计，约 0.18 ms。对毫秒级启动目标可以忽略，但对“复位后 50 µs 内必须输出安全电平” 的电机控制场景，这就是必须提前处理的约束——安全输出要在拷贝之前完成，而不是等 <code>main</code>。 </p><p> 初始化还有几个容易出错的细节。<code>.noinit</code> 段用于保存复位后仍需保留的故障记录，它不能被清零， 所以要放在 <code>_ebss</code> 之外，并在 C 代码里用 <code>__attribute__((section(&quot;.noinit&quot;)))</code> 声明； 未初始化的全局变量在 C 里属于暂定定义，传统上落在 <code>.bss</code>，但 GCC 10 起默认 <code>-fno-common</code>，多个翻译单元重复定义会直接链接失败，这其实是好事，能提前发现重复定义； 构造函数（<code>__attribute__((constructor))</code>）在 <code>__libc_init_array</code> 里执行， 依赖外设已初始化的代码不要放进去，因为此时 <code>main</code> 里的板级初始化还没跑。 </p><div class="table-wrap"><table class="data"><caption>表 5：启动阶段的段初始化顺序与责任方（条件：GCC/Clang + newlib + 厂商启动文件，复位后到 main 之前；C++ 构造依赖 __libc_init_array）</caption><thead><tr><th>阶段</th><th>处理内容</th><th>责任方</th><th>常见错误</th></tr></thead><tbody><tr><td>复位入口</td><td>向量表取 MSP 与 PC</td><td>硬件 + 向量表</td><td>向量表偏移未设置，跑飞到默认地址</td></tr><tr><td>SystemInit</td><td>时钟、FPU、电源、看门狗</td><td>厂商/板级代码</td><td>看门狗过早喂狗或过晚启动</td></tr><tr><td><code>.data</code> 拷贝</td><td>Flash LMA → RAM VMA</td><td>启动文件/链接脚本</td><td>LMA 与 VMA 写反，或漏掉自定义段</td></tr><tr><td><code>.bss</code> 清零</td><td>全部清零，不含 <code>.noinit</code></td><td>启动文件</td><td><code>.noinit</code> 被一起清零，故障记录丢失</td></tr><tr><td><code>__libc_init_array</code></td><td>构造函数、C++ 全局对象</td><td>newlib/工具链</td><td>构造里访问未初始化外设</td></tr><tr><td><code>main</code></td><td>板级初始化、创建任务、主循环</td><td>应用代码</td><td>栈保护未在最早时机安装</td></tr></tbody></table></div><h2 id="八、对齐、padding-与泄漏、越界-运行期的隐形开销" tabindex="-1">八、对齐、padding 与泄漏、越界：运行期的隐形开销 <a class="header-anchor" href="#八、对齐、padding-与泄漏、越界-运行期的隐形开销" aria-label="Permalink to &quot;八、对齐、padding 与泄漏、越界：运行期的隐形开销&quot;">​</a></h2><p> 对齐规则本身不复杂：每个类型的地址必须是其对齐值的整数倍；结构体的对齐值等于成员中最大的对齐值， 大小向上取整到对齐值的整数倍；数组元素之间不插入额外填充，但每个元素内部可能有尾部填充。 Cortex-M 上 64 位整数与 <code>double</code> 通常要求 8 字节对齐，32 位类型要求 4 字节。 这些规则听着琐碎，乘上数量级就是真金白银。 </p><pre><code>/* 成员顺序决定填充：同样的字段，12 字节 vs 8 字节 */
struct a { uint8_t flag; uint32_t ts; uint16_t len; };
/* 1 + 3 填充 + 4 + 2 + 2 尾部填充 = 12 B */

struct b { uint32_t ts; uint16_t len; uint8_t flag; };
/* 4 + 2 + 1 + 1 尾部填充 = 8 B */

/* 4 096 条记录的数组 */
struct a 数组：4 096 × 12 = 49 152 B
struct b 数组：4 096 ×  8 = 32 768 B
差额：16 384 B，占 64 KB SRAM 的 25 %，相当于省下一整块通信缓冲</code></pre><p> 对齐的另一面是“强制打包”的代价。<code>__attribute__((packed))</code> 能消掉填充，但会让成员落在非对齐地址： Cortex-M0/M0+ 上访问非对齐的 32 位数据直接 HardFault，M3/M4 上多数单次访问可以完成但多周期、 且取地址后再解引用属于未定义行为；编译器生成的 <code>memcpy</code> 式逐字节访问会让代码变大变慢。 正确做法是协议解析用“字节数组 + 移位拼装”，而不是让结构体直接映射报文；确实要用 packed 类型时， 只读、不做指针转换、先用 <code>memcpy</code> 搬到对齐的局部变量再访问。 </p><div class="table-wrap"><table class="data"><caption>表 6：常见对齐要求与不满足时的后果（条件：Cortex-M0+/M3/M4/M7 与 AAPCS32；具体类型的对齐值以实现为准，可在编译期用 _Alignof 核对）</caption><thead><tr><th>对象</th><th>要求</th><th>不满足的后果</th><th>常见来源</th></tr></thead><tbody><tr><td><code>uint64_t</code>/<code>double</code></td><td>8 字节</td><td>M0/M0+ 上访问异常；其他核多周期或库调用</td><td>结构体成员顺序不当、packed 结构体</td></tr><tr><td>栈指针</td><td>公共接口处 8 字节</td><td>调用约定被破坏，浮点/64 位访问异常</td><td>汇编桩函数、异常处理里手工改 SP</td></tr><tr><td>DMA / cache 缓冲</td><td>通常 32 字节（cache line）</td><td>clean/invalidate 波及相邻数据，DMA 读写错位</td><td>malloc 分配、链接脚本未 ALIGN</td></tr><tr><td><code>malloc</code> 返回指针</td><td><code>max_align_t</code>（常见 8）</td><td>不能假设更高对齐；块头大小设计不当会破坏负载对齐</td><td>自定义分配器、块头 4 字节</td></tr><tr><td>结构体数组元素</td><td>按结构体对齐值取整</td><td>元素间出现尾部填充，数组比“字段和 × 数量”大</td><td>漏算 padding 导致缓冲越界</td></tr></tbody></table></div><p> 泄漏与越界在裸机上没有操作系统兜底，只能靠设计约束和少量运行期哨兵。泄漏的根因通常是“分配后所有失败路径 都记得释放”这个假设不成立：错误分支提前返回、状态机切换丢指针、缓冲被覆盖导致原指针丢失。 可行的防护有三条：给每个分配记录所有者 ID 与序号，周期性核对“分配数 − 释放数”并与高水位比较； 在块头与块尾放魔数，释放时校验，越界写会破坏尾部魔数；上线前用“启动后禁止堆分配”的编译开关跑一遍完整业务， 把漏掉的分配路径暴露出来。主机侧则用 AddressSanitizer 与 Valgrind 跑同一套协议测试， 虽然不能覆盖目标编译器的行为，但能抓住绝大多数逻辑错误。 </p><p> 越界的另一半来自“长度字段不可信”。协议解析如果直接按报文里的长度做 <code>memcpy</code>， 一个错误的长度就能写穿接收缓冲。正确顺序是：先检查长度上限、再检查缓冲区剩余空间、最后才拷贝； 拷贝函数本身也要用带边界参数的版本。把这条规则做成一个统一的 <code>copy_checked()</code> 封装， 比在每个解析函数里重复三次判断更不容易漏。 </p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><div class="steps"><ol><li><strong>最坏栈路径有数字。</strong>用 <code>-fstack-usage</code> 加调用图求出主链与各中断链的字节数，叠加异常帧与嵌套层，乘 1.25 余量后取 8 字节整数倍；结果写进链接脚本与评审记录。</li><li><strong>中断里不做重活。</strong>ISR 不做格式化输出、不调用 <code>malloc</code>、不做浮点大运算；诊断信息延迟到主循环处理，栈预算才能收敛。</li><li><strong>栈底有硬保护。</strong>至少配置 canary 周期检查，条件允许时加 32 字节 MPU 保护区或 MSPLIM；故障处理函数记录 CFSR/MMFAR 与异常帧。</li><li><strong>用水印验证最坏场景。</strong>在错误注入、重传、诊断命令等最坏业务下测峰值，而不是只跑正常流程；峰值与静态上界对照。</li><li><strong>堆有上限且可核算。</strong>堆容量固定、不与栈相邻、启动后尽量不再分配；长期对象改用固定大小静态池，池耗尽行为显式定义。</li><li><strong>链接脚本守住边界。</strong>栈与堆显式划段，用 <code>ASSERT</code> 检查不重叠；DMA 缓冲按 32 字节对齐并计入预算；map 文件纳入 CI 尺寸门禁。</li><li><strong>启动顺序正确。</strong><code>.data</code> 拷贝、<code>.bss</code> 清零、<code>.noinit</code> 保留、构造函数执行顺序都被测试覆盖；启动耗时算过并满足产品要求。</li><li><strong>对齐与越界有测试。</strong>结构体大小用 <code>_Static_assert</code> 锁定；协议解析先验长度再拷贝；主机侧 ASan/Valgrind 跑同一套用例。</li></ol></div><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><div class="rel-links"><a href="/embedded/01-foundation/memory-layout.html">内存布局：VMA/LMA、启动拷贝、链接脚本与 map 文件</a><a href="/embedded/05-modern-c/modern-c-language.html">现代嵌入式 C：对齐、柔性数组、未定义行为与静态断言</a><a href="/embedded/05-modern-c/concurrency-atomics.html">中断、volatile、原子与内存序：共享变量的同步</a><a href="/embedded/01-foundation/embedded-c.html">嵌入式 C 基础：对齐、位域与栈最坏预算</a><a href="/embedded/05-modern-c/index.html">05 现代 C 与工程化 · 板块首页</a></div><div class="sources"><ol><li>Arm《Procedure Call Standard for the Arm Architecture》（AAPCS32）与《Armv7-M Architecture Reference Manual》：栈对齐、异常压栈帧、MPU 与异常模型（A）。</li><li>Arm ARMv8-M 架构手册中 MSPLIM/PSPLIM 栈极限寄存器与 MemManage 故障的说明（A）。</li><li>ISO/IEC 9899:2018 中对象对齐、结构体填充与 <code>_Alignof</code>/<code>_Alignas</code> 的公开条款（A）。</li><li>GCC 官方手册中 <code>-fstack-usage</code>、<code>-Wstack-usage</code>、<code>-fcallgraph-info</code> 与 <code>-fno-common</code> 的说明（B）。</li><li>CMSIS-Core 文档中 MSP/PSP 访问函数、MPU 配置与异常帧结构；newlib 文档中 <code>malloc</code> 实现与 reent 结构说明（B）。</li><li>本文第一节的栈溢出与堆破坏案例、第五节的碎片算例与第六节的 SRAM 预算来自脱敏项目档案（D）；栈峰值、启动耗时在 STM32F405 开发板上用涂色法与 DWT 实测（C）。</li></ol></div>`,24)])])}const f=o(a,[["render",c]]);export{u as __pageData,f as default};
