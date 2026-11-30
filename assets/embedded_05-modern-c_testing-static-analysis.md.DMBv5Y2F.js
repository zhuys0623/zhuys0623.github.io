import{_ as d,o as a,c as n,a6 as t,j as e}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"单元测试、静态分析与 HIL：把嵌入式 C 的缺陷挡在出厂之前","description":"在 PC 上编译并测试嵌入式 C 的完整架构：双目标构建与可测性设计、HAL fake 的四种接缝与错误注入、Unity/CMock/Ceedling 与 CMake/CTest 的分工、ASan/UBSan 的用法与开销、clang-tidy/cppcheck/MISRA 工具的误报治理、覆盖率门禁与 HIL 冒烟测试，附一条可落地的 CI 流水线与一个“mock 没覆盖中断路径”导致的现场漏测案例。","frontmatter":{"title":"单元测试、静态分析与 HIL：把嵌入式 C 的缺陷挡在出厂之前","description":"在 PC 上编译并测试嵌入式 C 的完整架构：双目标构建与可测性设计、HAL fake 的四种接缝与错误注入、Unity/CMock/Ceedling 与 CMake/CTest 的分工、ASan/UBSan 的用法与开销、clang-tidy/cppcheck/MISRA 工具的误报治理、覆盖率门禁与 HIL 冒烟测试，附一条可落地的 CI 流水线与一个“mock 没覆盖中断路径”导致的现场漏测案例。","outline":[2,3]},"headers":[],"relativePath":"embedded/05-modern-c/testing-static-analysis.md","filePath":"embedded/05-modern-c/testing-static-analysis.md","lastUpdated":1796043008000}'),r={name:"embedded/05-modern-c/testing-static-analysis.md"};function o(c,i,s,l,h,f){return a(),n("div",null,[...i[0]||(i[0]=[t(`<header class="doc-head"><div class="eyebrow">嵌入式 · 05 现代 C 与工具链 · 测试与静态分析</div><h1>单元测试、静态分析与 HIL：把嵌入式 C 的缺陷挡在出厂之前</h1><p class="doc-lead"> 嵌入式软件的测试难点不在于“写不出断言”，而在于运行环境：目标板贵、烧写慢、故障难复现、 中断与并发无法在单步调试下观察。可行的路径是把业务逻辑从硬件访问里剥出来，在 PC 上编译、 在 PC 上跑单元测试与 sanitizer，再用静态分析把编译器看不见的规则违规找出来，最后用 HIL 守住“只能在真实时序下验证”的那一小部分。本页给出的是一条能落地的分层流水线， 以及一个“单元测试全绿、现场仍然失效”的真实案例，说明为什么覆盖率与 mock 数量不等于安全。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-TEST</span><span class="chip">维度：测试 / 静态分析 / CI</span><span class="chip tone-brand">适用：ARM Cortex-M + GCC/Clang</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-11-30</span></div></header><h2 id="一、工程现场-312-个单元测试全绿-现场-2-1-设备保护不动作" tabindex="-1">一、工程现场：312 个单元测试全绿，现场 2.1% 设备保护不动作 <a class="header-anchor" href="#一、工程现场-312-个单元测试全绿-现场-2-1-设备保护不动作" aria-label="Permalink to &quot;一、工程现场：312 个单元测试全绿，现场 2.1% 设备保护不动作&quot;">​</a></h2><p> 某 48 V 无刷电机控制器用 Cortex-M4F，主频 80 MHz，固件包含 PID 调速、过流保护、堵转检测与 Modbus 通信。团队建立了相当规范的 PC 侧测试：312 个 Unity 单元测试、行覆盖率 87.4%、 每个 PR 必须通过，静态分析零告警。按内部标准，这已经是“质量很好”的项目。 </p><p> 发布三个月后，现场开始出现小概率故障：约 2.1% 的设备（1,850 台里 39 台）在重载冲击时 驱动管过热烧毁，而按设计，过流保护应在 2 ms 内关断 PWM。拆机复现发现一个共同点—— 故障设备的故障记录里，过流事件计数是 0，也就是说保护逻辑从未看到过这次过流。 示波器抓到过流比较器确实翻转了，MCU 的 ADC 中断也确实进了，问题只能出在“中断把标志置位” 到“主循环读取标志”之间。 </p><p> 代码很快定位到 RMW（读-改-写）竞态。保护标志是一个 16 位位图，中断里置位、主循环里 “读取、处理、清零”： </p><pre><code>/* 中断上下文（ADC 转换完成，20 kHz 触发） */
void ADC_IRQHandler(void)
{
    uint16_t raw = adc_read_raw();
    motor_on_sample(raw);            /* 内部做保护判断 */
    fault_flags |= FAULT_OVERCURRENT; /* 非原子读-改-写 */
    ADC_STATUS = ADC_FLAG_EOC;
}

/* 主循环上下文（每 5 ms 执行一次） */
void protection_task(void)
{
    uint16_t flags = fault_flags;     /* ① 读 */
    if (flags &amp; FAULT_OVERCURRENT) {
        pwm_shutdown();               /* ② 处理 */
    }
    fault_flags &amp;= ~flags;            /* ③ 写回，清掉读到的位 */
}</code></pre><p> 竞态窗口在 ① 与 ③ 之间：如果中断恰好在 ① 之后、③ 之前把 <code>FAULT_OVERCURRENT</code> 置位，③ 会用 ① 读到的旧值把它覆盖掉，保护动作不会发生。 更糟的是 ③ 的写法是“清掉读到过的位”，等价于丢弃窗口内的所有新事件，而不是只清自己处理过的位。 这个 bug 在 PC 单元测试里永远不会触发：测试里 ISR 是被直接调用的普通函数， 测试里 <code>protection_task</code> 与 <code>ADC_IRQHandler</code> 在同一线程里顺序执行， 不存在“插入”这回事。 </p><pre><code>竞态窗口的概率估算（条件：Cortex-M4F 80 MHz，ADC 中断 20 kHz，主循环每 5 ms 清一次标志）

  ① 到 ③ 之间的机器码：ldrh / tst / b / strh 约 6 个周期（下限）
  窗口时间 = 6 / 80,000,000 s = 75 ns
  主循环清标志频率 = 1 / 5 ms = 200 次/秒
  每秒“危险时间”占比 = 200 × 75 ns = 15 µs / 1 s = 1.5e-5
  → 单次过流事件恰好落在窗口内的概率 ≈ 0.0015%

  按每台每天 10 次过流事件、出货 1,850 台、运行 90 天：
    期望失效数 ≈ 1,850 × 90 × 10 × 1.5e-5 ≈ 25 台
  实测 39 台（2.1%），同数量级；差异来自中断响应延迟与 Flash 等待周期把窗口拉长

  对比：把 ③ 改成“只清已处理的位”（fault_flags &amp;= ~FAULT_OVERCURRENT; 仍是 RMW），
        或进临界区/用 LDREX-STREX，窗口从 75 ns 变为 0 → 期望失效数 0

  成本对比：一条 0.3 s 的竞态单元测试 vs 39 台返工 26 工时 + 停线 3 天 + 安全自检文档重做</code></pre><div class="callout danger"><div class="c-ico" aria-hidden="true">✕</div><div class="c-body"><span class="c-title">mock 验证的是“接口约定”，不是“时序语义”</span><p> 单元测试把 ISR 当普通函数调用，等价于声明“中断不会在任意时刻抢占”。这恰恰是中断的定义， 所以凡是依赖“谁先谁后”的缺陷，单元测试结构性地看不见。能覆盖它的只有三类手段： 在 PC 上用线程 + 原子操作模拟抢占（能测出部分问题）、用形式化/模型检查验证临界区、 以及在 HIL 上做中断风暴与负载冲击。测试架构必须明确写出“哪一类缺陷归哪一层”， 否则覆盖率越高，越容易产生虚假的安全感。 </p></div></div><h2 id="二、为什么要在-pc-上测嵌入式-c-双目标构建与可测性设计" tabindex="-1">二、为什么要在 PC 上测嵌入式 C：双目标构建与可测性设计 <a class="header-anchor" href="#二、为什么要在-pc-上测嵌入式-c-双目标构建与可测性设计" aria-label="Permalink to &quot;二、为什么要在 PC 上测嵌入式 C：双目标构建与可测性设计&quot;">​</a></h2><p> PC 侧测试的价值不在“能测”，而在“快且可复现”：一次单元测试 9 ms，一次烧写加台架验证 5–15 min， 一次现场返工以小时计。缺陷发现得越晚，修复成本按量级上升，业界常引用的经验比例是 1 : 10 : 100 : 1,000（单元、集成、系统、现场），这不是精确定律，但量级判断是可靠的： 本案例里一条 0.3 s 的竞态测试，对应的是 26 工时返工与 3 天停线。 </p><p> 实现 PC 测试的前提是“同一份业务代码能编译两次”：一次给主机（x86-64、clang 或 gcc）， 一次给目标（arm-none-eabi-gcc）。两次编译共享 <code>src/</code> 与 <code>include/</code>， 差异只发生在最底层的硬件访问——主机侧链接 <code>fake_hal.c</code>，目标侧链接真实 HAL、 启动文件与链接脚本。这个约束要求业务代码遵守一条纪律：<b>不直接访问寄存器，不做内联汇编， 不依赖目标特有的字长与对齐</b>，所有硬件交互经 <code>hal_*</code> 接口。 </p>`,12),e("div",{class:"figure"},[e("svg",{viewBox:"0 0 760 380",role:"img","aria-label":"双目标构建示意：同一份业务代码与 HAL 接口分别链接主机侧 fake HAL 与测试框架、以及目标侧真实 HAL 与启动文件，两条链路共享源码但产出不同"},[e("defs",null,[e("marker",{id:"dt-arrow",markerWidth:"10",markerHeight:"10",refX:"8",refY:"3",orient:"auto",markerUnits:"strokeWidth"},[e("path",{d:"M0,0 L0,6 L9,3 z",fill:"#0f766e"})])]),e("text",{x:"380",y:"24","text-anchor":"middle","font-size":"14","font-weight":"700",fill:"#0f172a"},"双目标构建：一份业务代码，两条链接链"),e("rect",{x:"286",y:"44",width:"188",height:"56",rx:"8",fill:"#e0f2fe",stroke:"#0284c7"}),e("text",{x:"380",y:"66","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#075985"},"src/ + include/"),e("text",{x:"380",y:"86","text-anchor":"middle","font-size":"11",fill:"#075985"},"业务逻辑 + hal.h 接口声明"),e("rect",{x:"30",y:"136",width:"300",height:"60",rx:"8",fill:"#f8fafc",stroke:"#94a3b8"}),e("text",{x:"180",y:"158","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#334155"},"主机目标（x86-64）"),e("text",{x:"180",y:"178","text-anchor":"middle","font-size":"11",fill:"#334155"},"clang -O1 -g --coverage -fsanitize=…"),e("rect",{x:"30",y:"220",width:"300",height:"60",rx:"8",fill:"#dcfce7",stroke:"#16a34a"}),e("text",{x:"180",y:"242","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#14532d"},"fake_hal.c + Unity + sanitizer"),e("text",{x:"180",y:"262","text-anchor":"middle","font-size":"11",fill:"#14532d"},"确定性、可注入错误、秒级反馈"),e("rect",{x:"30",y:"304",width:"300",height:"48",rx:"8",fill:"#f1f5f9",stroke:"#94a3b8"}),e("text",{x:"180",y:"326","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#0f172a"},"ctest → 覆盖率报告"),e("text",{x:"180",y:"344","text-anchor":"middle","font-size":"11",fill:"#475569"},"每次提交执行，闸门在 CI"),e("rect",{x:"430",y:"136",width:"300",height:"60",rx:"8",fill:"#f8fafc",stroke:"#94a3b8"}),e("text",{x:"580",y:"158","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#334155"},"目标目标（Cortex-M）"),e("text",{x:"580",y:"178","text-anchor":"middle","font-size":"11",fill:"#334155"},"arm-none-eabi-gcc -O2 -flto …"),e("rect",{x:"430",y:"220",width:"300",height:"60",rx:"8",fill:"#fef3c7",stroke:"#d97706"}),e("text",{x:"580",y:"242","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#92400e"},"真实 HAL + startup + 链接脚本"),e("text",{x:"580",y:"262","text-anchor":"middle","font-size":"11",fill:"#92400e"},"向量表、时钟、DMA、Flash 等待"),e("rect",{x:"430",y:"304",width:"300",height:"48",rx:"8",fill:"#f1f5f9",stroke:"#94a3b8"}),e("text",{x:"580",y:"326","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#0f172a"},"HIL / 台架 → 时序与硬件合同"),e("text",{x:"580",y:"344","text-anchor":"middle","font-size":"11",fill:"#475569"},"分钟级，每晚与发布前执行"),e("path",{d:"M330,100 L330,118 L180,118 L180,132",fill:"none",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#dt-arrow)"}),e("path",{d:"M430,100 L430,118 L580,118 L580,132",fill:"none",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#dt-arrow)"}),e("path",{d:"M180,196 L180,216",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#dt-arrow)"}),e("path",{d:"M580,196 L580,216",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#dt-arrow)"}),e("path",{d:"M180,280 L180,300",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#dt-arrow)"}),e("path",{d:"M580,280 L580,300",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#dt-arrow)"}),e("text",{x:"380",y:"150","text-anchor":"middle","font-size":"10",fill:"#64748b"},"编译期分叉"),e("text",{x:"380",y:"372","text-anchor":"middle","font-size":"11",fill:"#64748b"},"纪律：业务代码不碰寄存器、不写内联汇编；所有硬件访问经 hal.h")]),e("figcaption",null,"图 1：双目标构建。左侧链路把“硬件”替换成可编程的 fake，换来确定性与速度；右侧链路保留真实的启动、链接与时序，用来验证“只能在芯片上验证”的合同。两条链路共享同一份业务代码，因此单元测试发现的缺陷对固件有效——前提是代码遵守“不碰寄存器”的纪律。")],-1),t(`<p> 可测性设计要在写第一行业务代码时决定，事后补的代价很高。几条具体规则： 把“采样 → 判断 → 动作”拆成纯函数（输入是数值，输出是决策）；状态机显式化， 不用散落在各处的 <code>if</code> 标志；时间不直接读 <code>SysTick</code>，而是通过 <code>hal_now_ms()</code> 注入；中断里只做“取数、置标志、清中断源”，任何判断与写执行器 都放到任务上下文。最后一条既是实时性要求，也是可测性要求——它把“中断路径”压缩到可以建模的几行。 </p><h2 id="三、hal-是唯一接缝-fake-的四种实现与错误注入" tabindex="-1">三、HAL 是唯一接缝：fake 的四种实现与错误注入 <a class="header-anchor" href="#三、hal-是唯一接缝-fake-的四种实现与错误注入" aria-label="Permalink to &quot;三、HAL 是唯一接缝：fake 的四种实现与错误注入&quot;">​</a></h2><p> “fake”与“mock”常被混用，工程上最好区分清楚：<b>fake</b> 是一个能工作的简化实现 （例如把 ADC 读值换成数组查表），<b>mock</b> 是带调用期望与顺序校验的替身 （例如断言“先调用 <code>pwm_shutdown</code> 再调用 <code>can_send</code>”）。 两者都需要接缝（seam），也就是“能在不修改业务代码的前提下替换实现”的位置。 C 语言没有虚函数，接缝只有四种做法。 </p><div class="table-wrap"><table class="data"><caption>表 1：HAL fake 的四种接缝方式对比（条件：C99 业务代码、host 与 target 双构建、GCC/Clang 工具链）</caption><thead><tr><th>接缝方式</th><th>实现方式</th><th>优点</th><th>局限</th><th>适用场景</th></tr></thead><tbody><tr><td>编译期选择源文件</td><td>主机目标链接 <code>fake_hal.c</code>，目标链接 <code>hal_stm32.c</code></td><td>零侵入、零运行时开销</td><td>同一测试可执行文件只能有一份实现</td><td>首选，绝大多数项目够用</td></tr><tr><td>链接期符号包裹</td><td><code>-Wl,--wrap=hal_adc_read</code> 配合 <code>__wrap_hal_adc_read</code></td><td>可替换库函数或第三方 .o 里的调用</td><td>依赖 GNU ld / lld；跨静态库边界时可能失效</td><td>替换不可改源码的驱动</td></tr><tr><td>函数指针表</td><td><code>struct hal_ops</code> 在初始化时注入</td><td>运行时切换、可多实例、便于故障注入</td><td>多一层间接调用；初始化顺序有依赖</td><td>需要按测试用例切换行为</td></tr><tr><td>条件编译宏</td><td><code>#ifdef UNIT_TEST</code> 直接内联替身</td><td>最简单直接</td><td>污染业务代码，易产生“测试专用分支”</td><td>只用于无其他办法的极少数点</td></tr></tbody></table></div><p> fake 的质量决定测试的有效性。一个只返回固定值的 fake 只能验证“顺利路径”， 真正抓 bug 的是<b>错误注入</b>：让 <code>hal_i2c_read</code> 返回 NACK、让 <code>hal_adc_read</code> 返回超量程值、让 <code>hal_now_ms</code> 在某个时刻跳变或回绕、 让队列在恰好满/空时返回失败。把这些做成 fake 的可配置状态，测试用例里一行就能布置场景： </p><pre><code>/* 测试专用的 fake 状态：可配置返回值、调用计数、注入错误 */
static uint16_t fake_adc_value;
static int      fake_i2c_fail_after;   /* -1 表示不失败 */

uint16_t hal_adc_read(uint8_t ch)      /* 与 hal.h 声明一致 */
{
    (void)ch;
    return fake_adc_value;
}

int hal_i2c_write(uint8_t addr, const uint8_t *buf, size_t len)
{
    (void)addr; (void)buf; (void)len;
    if (fake_i2c_fail_after == 0) {
        return HAL_ERR_NACK;           /* 注入总线错误 */
    }
    if (fake_i2c_fail_after &gt; 0) {
        fake_i2c_fail_after--;
    }
    return HAL_OK;
}

/* 用例里布置场景：第 3 次写之后开始 NACK */
void test_sensor_init_retries_on_nack(void)
{
    fake_i2c_fail_after = 3;
    TEST_ASSERT_EQUAL(HAL_ERR_NACK, sensor_init());
    TEST_ASSERT_EQUAL_UINT32(4u, sensor_init_attempts());
}</code></pre><p> 这里有个常被忽略的细节：fake 必须与真实 HAL 的<b>接口契约</b>一致，包括返回值范围、 是否阻塞、调用频率、副作用。fake 里“永远成功、立即返回”的实现会掩盖真实路径上的超时、 重试与忙等，测试通过而现场挂死。解决办法是把契约写成文档 + 在 fake 里用断言检查 （例如“<code>hal_i2c_write</code> 不得在中断上下文调用”），并让 fake 的行为尽量接近数据手册。 </p><h2 id="四、框架与构建-unity、cmock、ceedling-与-cmake-ctest-的分工" tabindex="-1">四、框架与构建：Unity、CMock、Ceedling 与 CMake/CTest 的分工 <a class="header-anchor" href="#四、框架与构建-unity、cmock、ceedling-与-cmake-ctest-的分工" aria-label="Permalink to &quot;四、框架与构建：Unity、CMock、Ceedling 与 CMake/CTest 的分工&quot;">​</a></h2><p> 这四者经常被当成竞品，其实是不同层的工具。<b>Unity</b> 是断言与测试运行器（单文件、 无动态内存、适合裸机与主机）；<b>CMock</b> 根据头文件生成 mock，自动记录调用参数与顺序； <b>Ceedling</b> 是 Ruby 的构建封装，把 Unity + CMock + rake 组装成“一条命令跑全部测试”； <b>CMake/CTest</b> 是构建系统与测试调度器，本身不提供断言，但负责编译、并行执行、 聚合结果与集成到 CI。选型建议：用 CMake 管构建与调度，用 Unity 做断言， 需要严格调用期望时加 CMock；Ceedling 适合希望“开箱即用”的中小项目，代价是引入 Ruby 运行时。 </p><div class="table-wrap"><table class="data"><caption>表 2：常用 C 单元测试框架的定位与约束（条件：纯 C 业务代码、主机 x86-64 Linux、CI 无动态库与图形环境）</caption><thead><tr><th>框架</th><th>提供什么</th><th>依赖</th><th>优点</th><th>不适用的情况</th></tr></thead><tbody><tr><td>Unity</td><td>断言、测试注册、运行器、失败定位</td><td>无（3 个 .c/.h 文件）</td><td>极轻、可读性好、裸机也能用</td><td>需要自动生成 mock 时</td></tr><tr><td>CMock</td><td>由头文件生成 mock，校验参数与调用顺序</td><td>Ruby（生成期）</td><td>把“接口约定”变成可执行断言</td><td>接口巨大、桩过多导致维护成本高</td></tr><tr><td>Ceedling</td><td>构建 + Unity + CMock + rake 任务</td><td>Ruby、rake</td><td>一条命令端到端，约定优于配置</td><td>已有自有构建系统、不想引入 Ruby</td></tr><tr><td>CMocka</td><td>断言、mock、内存检查、线程支持</td><td>CMake、glibc</td><td>支持 malloc/free 校验，适合排查泄漏</td><td>要求严格 C89/无堆的目标代码</td></tr><tr><td>GoogleTest</td><td>C++ 断言与 mock 框架</td><td>C++ 编译器，可关异常/RTTI</td><td>生态成熟、报告丰富</td><td>纯 C 工程、需要与裸机 C 代码完全同构</td></tr></tbody></table></div><p> CMake/CTest 的最小闭环很短：把业务代码编成静态库，测试可执行文件链接这个库与 fake， 再用 <code>add_test</code> 注册。注意测试可执行文件要继承 <code>-Wall -Wextra -Werror</code> 与覆盖率/消毒器选项，否则“测试通过”可能只是编译器没报错。 </p><pre><code>cmake_minimum_required(VERSION 3.20)
project(fw_core C)

enable_testing()

# 业务代码：不包含任何寄存器访问
add_library(fw_core STATIC
    src/pid.c
    src/protection.c
    src/modbus.c)
target_include_directories(fw_core PUBLIC include)
target_compile_options(fw_core PRIVATE -Wall -Wextra -Werror -Wconversion)

# 主机侧测试目标：fake HAL + Unity
add_executable(test_protection
    tests/test_protection.c
    tests/fake_hal.c
    third_party/unity/src/unity.c)
target_link_libraries(test_protection PRIVATE fw_core)
target_include_directories(test_protection PRIVATE third_party/unity/src)
add_test(NAME protection COMMAND test_protection)

# 覆盖率构建：单独 target，不要和发布构建混用
option(ENABLE_COVERAGE &quot;Enable gcov coverage&quot; OFF)
if(ENABLE_COVERAGE)
    target_compile_options(fw_core PRIVATE --coverage -O0 -g)
    target_link_options(test_protection PRIVATE --coverage)
endif()</code></pre><pre><code>$ cmake -S . -B build/host -DENABLE_COVERAGE=ON -DCMAKE_BUILD_TYPE=Debug
$ cmake --build build/host -j8
$ ctest --test-dir build/host --output-on-failure
Test project build/host
    Start  1: protection
1/312 Test  1: protection ....................   Passed    0.009 sec
...
100% tests passed, 0 tests failed out of 312
Total Test time (real) =   3.42 sec</code></pre><p> 注意测试耗时：312 个用例总墙钟 3.42 s，平均 11 ms。这个量级意味着单元测试可以“每次提交都跑”， 这是它相对 HIL 的核心优势；一旦某个用例开始 sleep 或重试，反馈时间会迅速劣化， 应该在测试框架里禁用真实 <code>sleep</code>，时间推进只通过 fake 的 tick 注入。 </p><h2 id="五、sanitizer-把未定义行为变成可复现的失败" tabindex="-1">五、sanitizer：把未定义行为变成可复现的失败 <a class="header-anchor" href="#五、sanitizer-把未定义行为变成可复现的失败" aria-label="Permalink to &quot;五、sanitizer：把未定义行为变成可复现的失败&quot;">​</a></h2><p> 在 PC 上编译嵌入式业务代码的最大红利不是断言，而是 <b>sanitizer</b>。ASan 能抓越界、 使用已释放内存、栈溢出；UBSan 能抓有符号溢出、移位越界、非对齐访问、空指针解引用、 除零、有问题的指针转换。这些行为在单片机上往往表现为“偶尔算错”或“HardFault 地址莫名其妙”， 在 PC 上则是一条带文件名与行号的确定错误。用法很直接：主机目标加 <code>-fsanitize=address,undefined</code>，推荐配 <code>-O1 -g</code> 与 <code>-fno-sanitize-recover=all</code>（遇到就退出，别让 CI 静默通过）。 </p><pre><code># 主机目标：ASan + UBSan，-O1 而不是 -O0（部分 UB 只在优化后才暴露）
clang -std=c11 -O1 -g -fno-omit-frame-pointer \\
      -fsanitize=address,undefined -fno-sanitize-recover=all \\
      -Iinclude src/pid.c tests/test_pid.c tests/fake_hal.c \\
      -o build/test_pid_san

# 典型 UBSan 输出（示意，行号随代码而变）
src/modbus.c:184:23: runtime error: signed integer overflow:
    2147483647 + 1 cannot be represented in type &#39;int&#39;
SUMMARY: UndefinedBehaviorSanitizer: undefined-behavior src/modbus.c:184:23

# 只跑 UBSan（开销小，适合放进每次 PR）
clang -fsanitize=undefined -fno-sanitize-recover=all ...

# 关掉某个不想现在修的检查（要写理由与到期日，见第六节）
clang -fsanitize=undefined -fno-sanitize=alignment ...</code></pre><p> 开销要算清楚，才能决定放在流水线的哪一段。ASan 的典型开销是内存 2–3 倍、速度 1.5–2 倍； UBSan 通常在 20% 以内。按本工程 312 个用例、平均 9 ms 计算：普通构建约 2.8 s， ASan+UBSan 构建约 5.6 s，构建本身 60 s。这点成本远低于一次现场返工， 所以“sanitizer 只在夜间跑”是浪费——完全可以每次 PR 都跑。唯一的限制是 sanitizer 需要 主机 libc 与运行时，裸机目标上跑不了；要在目标侧验证 UB，得借助仿真器（QEMU/Renode） 或把相关逻辑搬到主机侧测试。 </p><p> 两个容易踩的坑：第一，<b>TSan 与 fake 的中断模型冲突</b>。如果把 ISR 模拟成线程， TSan 会把 fake 里没有 happens-before 的共享访问报成数据竞争，而真实硬件上中断与主循环的 顺序由 NVIC 保证——需要显式加原子操作或注释说明，否则会得到大量误报。第二， <b>sanitizer 与优化等级的关系</b>：<code>-O0</code> 下有些 UB（例如只读寄存器被缓存） 不会暴露，<code>-O2</code> 下才出现，所以发布配置的 bug 常常要在 <code>-O1</code> 或 <code>-O2</code> 的 sanitizer 构建里才复现。建议矩阵：<code>-O0</code>（调试）、 <code>-O1</code>（sanitizer）、<code>-O2/-Os</code>（发布）各跑一遍单元测试。 </p><h2 id="六、静态分析-先降噪-再谈门禁" tabindex="-1">六、静态分析：先降噪，再谈门禁 <a class="header-anchor" href="#六、静态分析-先降噪-再谈门禁" aria-label="Permalink to &quot;六、静态分析：先降噪，再谈门禁&quot;">​</a></h2><p> 静态分析工具分三类，能力与成本差别很大。第一类是<b>编译器警告</b>（<code>-Wall -Wextra</code>、 <code>-Wconversion</code>、<code>-Wshadow</code>、<code>-Wundef</code>），零成本，必须全开并 <code>-Werror</code>；第二类是<b>通用静态分析器</b>（clang-tidy、clang static analyzer、 cppcheck），能查空指针、资源泄漏、可疑位运算、未初始化变量；第三类是<b>规则检查器</b> （MISRA C:2012、CERT C 相关的商业工具），把编码规范变成可检查的规则，代价是误报与噪声。 </p><p> clang-tidy 的用法依赖编译数据库：先让 CMake 生成 <code>compile_commands.json</code>， 再对变更文件跑检查。关键是把检查集收窄到“团队真的会修”的规则，否则第一次扫描就会淹没在 几万条告警里，最后所有人学会忽略它。 </p><pre><code># 生成编译数据库（CMake 支持）
cmake -S . -B build/host -DCMAKE_EXPORT_COMPILE_COMMANDS=ON

# 只检查本次改动的文件，输出到文件再聚合
clang-tidy -p build/host --quiet \\
    --checks=&#39;-*,bugprone-*,cert-*,clang-analyzer-*,-cert-err58-cpp&#39; \\
    src/protection.c 2&gt;&amp;1 | tee tidy.log

# CI 中只对 diff 报错（新代码零告警，存量逐步清）
git diff --name-only origin/main...HEAD -- &#39;*.c&#39; &#39;*.h&#39; | \\
    xargs -r clang-tidy -p build/host --warnings-as-errors=&#39;bugprone-*&#39;</code></pre><pre><code># cppcheck：无编译数据库也能跑，适合快速兜底
cppcheck --enable=warning,performance,portability \\
         --inconclusive --std=c11 --platform=unix64 \\
         --suppressions-list=.cppcheck-suppress \\
         -I include src/ 2&gt; cppcheck.log

# 抑制必须带理由与到期日（示例：单条抑制，格式随版本略有差异）
# 说明：该寄存器地址由链接脚本分配，工具无法看到定义
hal_register_access(0x40004000u);  /* cppcheck-suppress [check-id] */</code></pre><div class="table-wrap"><table class="data"><caption>表 3：静态分析工具的能力与工程代价（条件：80–200 kLOC C 代码、C11、CI 8 核、首次引入）</caption><thead><tr><th>工具 / 类别</th><th>主要能力</th><th>噪声与误报</th><th>CI 时长量级</th><th>落地要点</th></tr></thead><tbody><tr><td>编译器警告</td><td>类型转换、隐式声明、未使用、格式串</td><td>低（配置得当）</td><td>与构建同价</td><td>全开 + <code>-Werror</code>，一次修完</td></tr><tr><td>clang-tidy</td><td>bugprone、cert、静态分析器、现代化建议</td><td>中；取决于检查集</td><td>每 10 kLOC 数十秒</td><td>只对 diff 强制，全量跑成报表</td></tr><tr><td>cppcheck</td><td>未初始化、越界、资源、可移植性</td><td>中高，需 <code>--inconclusive</code> 取舍</td><td>每 10 kLOC 数秒</td><td>平台与宏要配准，否则整类误报</td></tr><tr><td>MISRA 规则检查</td><td>编码规范（类型、指针、控制流、注释）</td><td>高；需项目级偏离清单</td><td>分钟级</td><td>先定“强制/建议”子集，偏离必须评审</td></tr><tr><td>商业深度分析</td><td>跨函数数据流、并发、资源生命周期</td><td>低到中，但需要建模</td><td>分钟到小时</td><td>夜间全量，缺陷进缺陷库闭环</td></tr></tbody></table></div><p> 误报治理是静态分析能否活下来的关键。实践中有三条规则。第一，<b>基线冻结</b>：引入工具时把存量 告警全部记账，之后只要求“新增代码零告警”，存量按模块逐步清理；第二，<b>分类而不是清空</b>： 每条告警归为真阳性（修）、假阳性（抑制并记录原因与到期日）、可接受风险（评审后豁免）， 三类的数量都要能查到；第三，<b>抑制必须可审计</b>：<code>NOLINT</code> 与 suppress 注释要带理由， 定期（例如每季度）过一遍到期条目，避免“永久豁免”变成事实上的关掉检查。 </p><pre><code>静态分析引入第一周的真实分布（条件：160 kLOC，clang-tidy + cppcheck + MISRA 子集）

  首次扫描告警总数            11,860
  分类为真阳性                    344   (2.9%)
  分类为假阳性                  9,180  (77.4%)
  分类为可接受风险（有评审）     2,336  (19.7%)
  修复真阳性                      318
  带理由与到期日豁免                26
  → 之后门禁切换为 diff 扫描：每个 PR 平均 120 条新增告警，其中真阳性约 6 条
  → 结论：全量告警数不是质量指标，真阳性修复率与抑制审计才是</code></pre><h2 id="七、覆盖率-数字背后的分布" tabindex="-1">七、覆盖率：数字背后的分布 <a class="header-anchor" href="#七、覆盖率-数字背后的分布" aria-label="Permalink to &quot;七、覆盖率：数字背后的分布&quot;">​</a></h2><p> 覆盖率是最容易被当成 KPI 的指标，也是最容易造假的指标。它至少有三个维度： <b>行覆盖</b>（执行到的源码行占比）、<b>分支覆盖</b>（每个判断的真假两支是否都走到）、 <b>条件覆盖 / MC/DC</b>（复合条件里每个子条件是否独立影响结果）。安全相关标准 （例如航空领域的 DO-178C 高等级）会要求 MC/DC，普通工业固件至少应做到分支覆盖。 </p><pre><code>覆盖率算术（条件：本工程 12,480 行可执行代码，gcovr 统计）

  行覆盖 87.4% → 已覆盖 10,908 行，未覆盖 1,572 行
  这 1,572 行的分布：
    错误处理与恢复路径        约 41%   （NACK、超时、校验失败、状态机非法迁移）
    诊断与日志               约 27%
    硬件初始化分支           约 19%   （不同板型、时钟源、外设配置）
    其它（防御性断言等）     约 13%

  经验：错误处理路径的缺陷密度通常是正常路径的 3–5 倍，
        因为它们在开发中几乎不被执行，也最容易被“顺手改坏”。
  → 门禁建议：新增代码行覆盖 ≥ 80%，分支覆盖 ≥ 70%，
             保护/安全相关模块 100% 分支覆盖，且必须有故障注入用例</code></pre><p> 覆盖率构建必须是独立的编译配置（<code>-O0 -g --coverage</code>），不能与发布构建混用： 优化会改变行号映射与内联，<code>gcov</code> 报告会漂移，甚至出现“某行从未执行”的假象。 用 <code>gcovr</code> 或 <code>lcov</code> 聚合后，除了总百分比，还要看<b>未覆盖清单</b>—— 上面这 1,572 行才是下一步该补测试的地方，而不是再给已覆盖的代码加断言。 </p><pre><code># 生成覆盖率报告并按门禁失败
gcovr -r . --txt --txt-summary build/host
gcovr -r . --html-details build/coverage/index.html
gcovr -r . --fail-under-line 80 --fail-under-branch 70

# 只统计业务代码，排除第三方与测试替身
gcovr -r . --filter &#39;src/&#39; --exclude &#39;tests/&#39; --fail-under-line 80</code></pre><h2 id="八、hil-门禁-把测不了的部分关进笼子" tabindex="-1">八、HIL 门禁：把测不了的部分关进笼子 <a class="header-anchor" href="#八、hil-门禁-把测不了的部分关进笼子" aria-label="Permalink to &quot;八、HIL 门禁：把测不了的部分关进笼子&quot;">​</a></h2><p> 单元测试与 sanitizer 都建立在“硬件可被 fake”这个假设上，而中断延迟、Flash 等待周期、 DMA 与 Cache 的一致性、电源跌落时的复位行为、看门狗窗口——这些只能在真实芯片上验证。 HIL（Hardware-in-the-Loop）的价值不是“再测一遍功能”，而是把这类<b>时序与硬件合同</b> 做成自动化脚本，在每次发布前执行固定的一组冒烟项。 </p><p> 一个务实的 HIL 冒烟集包含六类：上电自检与版本读取；通信链路（UART/CAN/Modbus）在错误注入下的 恢复；关键保护动作的响应时间（用示波器或逻辑分析仪测，不看日志）；掉电与复位注入后的状态恢复； 中断风暴与高负载下不死机；以及固件升级（OTA/Bootloader）成功与回滚。每项都要有明确的 通过判据（例如“过流到 PWM 关断 ≤ 2 ms”），而不是“看起来正常”。 </p><pre><code>HIL 时间预算（条件：单台目标板 + 可编程负载 + 串口/CAN 自动化，夜间无人值守）

  冒烟集（6 类，18 个用例）        单轮 8 min
  每晚 6 轮（不同温度点/负载曲线） 48 min
  发布候选额外跑 3 轮极限工况      24 min
  单元测试（每次提交）             3.4 s
  sanitizer 单元测试               7 s + 构建 60 s
  静态分析（diff）                 90 s
  → 单次 PR 反馈 ≈ 4 min；发布前完整门禁 ≈ 1.5 h（大部分可并行）

  失败处理：HIL 失败一律阻断发布，不允许“重跑一次看看”——
           偶发失败本身就是时序缺陷的信号，必须归档波形与串口日志</code></pre><div class="callout warn"><div class="c-ico" aria-hidden="true">!</div><div class="c-body"><span class="c-title">HIL 不能替代 PC 测试，PC 测试也不能替代 HIL</span><p> 把 HIL 当成“最后一道人工检查”是浪费设备；把它当成“主要测试手段”则是浪费工程师时间。 正确的分工是：能在 PC 上确定性复现的，全部放 PC（逻辑、边界、错误处理、UB）； 必须依赖真实时序与电气环境的，放 HIL 且只放最小必要集（保护响应、掉电、通信恢复、升级）。 本页开头的竞态案例正好落在两者之间：PC 侧可以用“线程模拟中断 + 原子检查”抓到部分问题， 但最终确认必须在 HIL 上做中断风暴与负载冲击。 </p></div></div><h2 id="九、一条可落地的-ci-流水线" tabindex="-1">九、一条可落地的 CI 流水线 <a class="header-anchor" href="#九、一条可落地的-ci-流水线" aria-label="Permalink to &quot;九、一条可落地的 CI 流水线&quot;">​</a></h2><p> 流水线的目标是“把最便宜的检查放在最前面，让失败尽量早、尽量便宜地暴露”，而不是把所有工具 串成一条长链。下面这条流水线在 8 核 CI 机器上单次 PR 反馈约 4 min，发布候选约 1.5 h。 </p>`,39),e("div",{class:"figure"},[e("svg",{viewBox:"0 0 760 300",role:"img","aria-label":"CI 流水线六个阶段：提交前检查、双目标构建、单元测试与覆盖率、sanitizer 与静态分析、HIL 冒烟、发布归档，任一阶段失败即阻断合并或发布"},[e("defs",null,[e("marker",{id:"ci-arrow",markerWidth:"10",markerHeight:"10",refX:"8",refY:"3",orient:"auto",markerUnits:"strokeWidth"},[e("path",{d:"M0,0 L0,6 L9,3 z",fill:"#0284c7"})]),e("marker",{id:"ci-fail",markerWidth:"10",markerHeight:"10",refX:"8",refY:"3",orient:"auto",markerUnits:"strokeWidth"},[e("path",{d:"M0,0 L0,6 L9,3 z",fill:"#dc2626"})])]),e("text",{x:"380",y:"24","text-anchor":"middle","font-size":"14","font-weight":"700",fill:"#0f172a"},"CI 流水线：便宜的门禁在前，贵重的门禁在后"),e("rect",{x:"20",y:"56",width:"108",height:"72",rx:"8",fill:"#e0f2fe",stroke:"#0284c7"}),e("text",{x:"74",y:"80","text-anchor":"middle","font-size":"11","font-weight":"700",fill:"#075985"},"提交前"),e("text",{x:"74",y:"98","text-anchor":"middle","font-size":"10",fill:"#075985"},"格式化 + 编译"),e("text",{x:"74",y:"114","text-anchor":"middle","font-size":"10",fill:"#075985"},"30 s"),e("rect",{x:"144",y:"56",width:"108",height:"72",rx:"8",fill:"#e0f2fe",stroke:"#0284c7"}),e("text",{x:"198",y:"80","text-anchor":"middle","font-size":"11","font-weight":"700",fill:"#075985"},"双目标构建"),e("text",{x:"198",y:"98","text-anchor":"middle","font-size":"10",fill:"#075985"},"host + target"),e("text",{x:"198",y:"114","text-anchor":"middle","font-size":"10",fill:"#075985"},"90 s"),e("rect",{x:"268",y:"56",width:"108",height:"72",rx:"8",fill:"#dcfce7",stroke:"#16a34a"}),e("text",{x:"322",y:"80","text-anchor":"middle","font-size":"11","font-weight":"700",fill:"#14532d"},"单元 + 覆盖率"),e("text",{x:"322",y:"98","text-anchor":"middle","font-size":"10",fill:"#14532d"},"312 用例"),e("text",{x:"322",y:"114","text-anchor":"middle","font-size":"10",fill:"#14532d"},"3.4 s + 报告"),e("rect",{x:"392",y:"56",width:"108",height:"72",rx:"8",fill:"#dcfce7",stroke:"#16a34a"}),e("text",{x:"446",y:"80","text-anchor":"middle","font-size":"11","font-weight":"700",fill:"#14532d"},"sanitizer"),e("text",{x:"446",y:"98","text-anchor":"middle","font-size":"10",fill:"#14532d"},"ASan + UBSan"),e("text",{x:"446",y:"114","text-anchor":"middle","font-size":"10",fill:"#14532d"},"7 s + 构建"),e("rect",{x:"516",y:"56",width:"108",height:"72",rx:"8",fill:"#fef3c7",stroke:"#d97706"}),e("text",{x:"570",y:"80","text-anchor":"middle","font-size":"11","font-weight":"700",fill:"#92400e"},"静态分析"),e("text",{x:"570",y:"98","text-anchor":"middle","font-size":"10",fill:"#92400e"},"diff 强制"),e("text",{x:"570",y:"114","text-anchor":"middle","font-size":"10",fill:"#92400e"},"90 s"),e("rect",{x:"640",y:"56",width:"100",height:"72",rx:"8",fill:"#fee2e2",stroke:"#dc2626"}),e("text",{x:"690",y:"80","text-anchor":"middle","font-size":"11","font-weight":"700",fill:"#7f1d1d"},"HIL 冒烟"),e("text",{x:"690",y:"98","text-anchor":"middle","font-size":"10",fill:"#7f1d1d"},"18 用例"),e("text",{x:"690",y:"114","text-anchor":"middle","font-size":"10",fill:"#7f1d1d"},"8 min"),e("path",{d:"M128,92 L140,92",stroke:"#0284c7","stroke-width":"2","marker-end":"url(#ci-arrow)"}),e("path",{d:"M252,92 L264,92",stroke:"#0284c7","stroke-width":"2","marker-end":"url(#ci-arrow)"}),e("path",{d:"M376,92 L388,92",stroke:"#0284c7","stroke-width":"2","marker-end":"url(#ci-arrow)"}),e("path",{d:"M500,92 L512,92",stroke:"#0284c7","stroke-width":"2","marker-end":"url(#ci-arrow)"}),e("path",{d:"M624,92 L636,92",stroke:"#0284c7","stroke-width":"2","marker-end":"url(#ci-arrow)"}),e("rect",{x:"268",y:"168",width:"232",height:"52",rx:"8",fill:"#fef2f2",stroke:"#dc2626"}),e("text",{x:"384",y:"190","text-anchor":"middle","font-size":"11","font-weight":"700",fill:"#7f1d1d"},"任一门禁失败 → 阻断合并"),e("text",{x:"384",y:"208","text-anchor":"middle","font-size":"10",fill:"#7f1d1d"},"产物：JUnit XML、覆盖率 HTML、tidy 报告"),e("path",{d:"M322,128 L322,164",stroke:"#dc2626","stroke-width":"2","stroke-dasharray":"5 4","marker-end":"url(#ci-fail)"}),e("rect",{x:"532",y:"168",width:"208",height:"52",rx:"8",fill:"#f1f5f9",stroke:"#94a3b8"}),e("text",{x:"636",y:"190","text-anchor":"middle","font-size":"11","font-weight":"700",fill:"#0f172a"},"发布归档"),e("text",{x:"636",y:"208","text-anchor":"middle","font-size":"10",fill:"#475569"},"elf/map/hex + 符号 + size 对比"),e("path",{d:"M690,128 L690,164",stroke:"#0284c7","stroke-width":"2","stroke-dasharray":"5 4","marker-end":"url(#ci-arrow)"}),e("text",{x:"380",y:"252","text-anchor":"middle","font-size":"11",fill:"#475569"},"单次 PR 反馈 ≈ 4 min（并行后）；发布候选完整门禁 ≈ 1.5 h"),e("text",{x:"380",y:"274","text-anchor":"middle","font-size":"11",fill:"#475569"},"关键原则：门禁阈值写进脚本，不靠人记住；失败必须留下可复现的日志与波形")]),e("figcaption",null,"图 2：CI 流水线。前四段完全在主机上跑，秒到分钟级；HIL 冒烟只在发布候选与夜间执行；发布归档必须保存 ELF、map、HEX、符号文件与 size 对比，作为下一次“体积/时序回归”的基线。")],-1),t(`<pre><code># GitLab CI 片段（GitHub Actions 结构类似，只是语法不同）
stages: [build, unit, sanitize, static, hil, release]

variables:
  GIT_SUBMODULE_STRATEGY: recursive

host-build:
  stage: build
  script:
    - cmake -S . -B build/host -DCMAKE_BUILD_TYPE=Debug
          -DCMAKE_EXPORT_COMPILE_COMMANDS=ON -DENABLE_COVERAGE=ON
    - cmake --build build/host -j&quot;$(nproc)&quot;
  artifacts:
    paths: [build/host/compile_commands.json]

unit:
  stage: unit
  needs: [host-build]
  script:
    - cmake --build build/host -j&quot;$(nproc)&quot;
    - ctest --test-dir build/host --output-on-failure
    - gcovr -r . --xml coverage.xml --fail-under-line 80 --fail-under-branch 70
  coverage: &#39;/TOTAL.*\\s+([0-9.]+)%/&#39;
  artifacts:
    reports: { junit: build/host/junit.xml, coverage_report: { coverage_format: cobertura, path: coverage.xml } }

sanitize:
  stage: sanitize
  needs: [host-build]
  script:
    - cmake -S . -B build/san -DCMAKE_C_FLAGS=&quot;-O1 -g -fsanitize=address,undefined -fno-sanitize-recover=all&quot;
    - cmake --build build/san -j&quot;$(nproc)&quot;
    - ctest --test-dir build/san --output-on-failure

static:
  stage: static
  needs: [host-build]
  script:
    - BASE=&quot;\${CI_MERGE_REQUEST_DIFF_BASE_SHA:-origin/main}&quot;
    - git fetch --no-tags origin main
    - git diff --name-only &quot;$BASE&quot;...HEAD -- &#39;*.c&#39; &#39;*.h&#39;
        | xargs -r clang-tidy -p build/host --warnings-as-errors=&#39;bugprone-*&#39;
    - cppcheck --enable=warning,performance,portability --error-exitcode=1
        --suppressions-list=.cppcheck-suppress -I include src/

hil-smoke:
  stage: hil
  rules: [{ if: &#39;$CI_COMMIT_TAG || $CI_MERGE_REQUEST_LABELS =~ /release-candidate/&#39; }]
  script:
    - python3 hil/run_smoke.py --port /dev/ttyUSB0 --timeout 600 --report hil/report.xml
  artifacts:
    when: always
    paths: [hil/report.xml, hil/waveforms/]

release-archive:
  stage: release
  rules: [{ if: &#39;$CI_COMMIT_TAG&#39; }]
  needs:
    - job: unit
    - job: sanitize
    - job: static
    - job: hil-smoke
      optional: true
  script:
    - arm-none-eabi-size build/target/app.elf | tee release/size.txt
    - cp build/target/app.elf build/target/app.map build/target/app.hex release/</code></pre><p> 这条流水线有两个设计取舍值得说明。第一，<b>HIL 不是每次 PR 都跑</b>：单轮 8 min 且需要独占硬件， 放进每次提交会让反馈时间不可接受；用标签或发布候选触发，并把“必须跑过 HIL”写成发布检查项。 第二，<b>静态分析只对 diff 强制</b>：全量扫描留作夜间报表，避免历史欠账把新代码也堵死； 但“新增告警为零”必须是硬门禁，否则存量永远清不完。 </p><h2 id="十、检查清单" tabindex="-1">十、检查清单 <a class="header-anchor" href="#十、检查清单" aria-label="Permalink to &quot;十、检查清单&quot;">​</a></h2><div class="steps"><div class="step"><div class="s-title">业务代码零寄存器</div><p>业务逻辑不包含寄存器地址、内联汇编与目标特有字长假设；所有硬件访问经 <code>hal.h</code>，这条纪律由代码评审与 grep 规则共同保证。</p></div><div class="step"><div class="s-title">双目标构建可用</div><p><code>cmake -S . -B build/host</code> 与目标交叉编译都能一条命令完成；主机目标不依赖任何目标专有头文件。</p></div><div class="step"><div class="s-title">fake 有错误注入</div><p>fake 支持 NACK、超时、超量程、时间回绕、队列满/空等异常；接口契约（返回值、阻塞性、调用上下文）写成文档并在 fake 中断言。</p></div><div class="step"><div class="s-title">单元测试秒级</div><p>全套用例 5 s 内跑完；禁用真实 sleep 与网络访问；时间推进只通过 fake 注入。</p></div><div class="step"><div class="s-title">sanitizer 每次 PR</div><p>ASan + UBSan 构建进流水线，<code>-fno-sanitize-recover=all</code>；至少覆盖 <code>-O1</code> 与发布优化等级两个配置。</p></div><div class="step"><div class="s-title">中断路径有专门测试</div><p>对“ISR 与任务共享数据”的每一处，检查临界区/原子操作覆盖；用线程模拟抢占补充竞态用例，不能只测顺序调用。</p></div><div class="step"><div class="s-title">静态分析基线冻结</div><p>引入时把存量告警记账；门禁只要求新增代码零告警；抑制条目带理由与到期日并定期审计。</p></div><div class="step"><div class="s-title">覆盖率看未覆盖清单</div><p>门禁要求新增代码行覆盖 ≥ 80%、分支 ≥ 70%；每季度评审未覆盖清单，优先补错误处理与保护路径。</p></div><div class="step"><div class="s-title">HIL 冒烟有通过判据</div><p>保护响应时间用示波器/逻辑分析仪测，不看日志；掉电、复位、中断风暴、OTA 回滚各有对应用例。</p></div><div class="step"><div class="s-title">发布归档可回溯</div><p>每次发布保存 ELF、map、HEX、符号文件、size 对比与测试报告；现场故障能用同版本符号解析。</p></div></div><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/embedded/05-modern-c/build-linker-startup.html">编译、链接、启动与 map 文件</a>：ELF、链接脚本、启动拷贝与 map 读法，发布归档要保存的产物都在这里。</li><li><a href="/embedded/05-modern-c/optimization-lto-size.html">优化、LTO 与代码体积</a>：sanitizer 与优化等级的配合、优化引入的 bug 及其二分定位。</li><li><a href="/embedded/01-foundation/interrupts-concurrency.html">中断与并发</a>：<code>volatile</code>、屏障、临界区与 ISR 共享数据的正确写法，是本文竞态案例的背景知识。</li><li><a href="/embedded/01-foundation/embedded-c.html">嵌入式 C 的真实陷阱</a>：未定义行为、整型提升与严格别名，UBSan 报出的问题大多源于此。</li><li><a href="/embedded/04-engineering/testing-ci-hil.html">测试、CI 与 HIL</a>：组织级的测试策略、硬件在环平台与发布门禁流程。</li><li><a href="/embedded/02-mcu/peripheral-drivers.html">外设驱动</a>：驱动层如何设计接口，才能被 fake 替换而不泄漏硬件细节。</li></ul><div class="sources"><ol><li>ISO/IEC 9899:2018（A）：C17 标准，未定义行为与整型转换条款；sanitizer 与静态分析报出的多数问题都对应标准中的“未定义”或“实现定义”。</li><li>Clang 文档（A）：AddressSanitizer、UndefinedBehaviorSanitizer、ThreadSanitizer 的检查项、运行时选项与开销；<code>-fno-sanitize-recover</code> 的语义。</li><li>CMake / CTest 官方文档（A）：<code>enable_testing</code>、<code>add_test</code>、<code>CMAKE_EXPORT_COMPILE_COMMANDS</code>、<code>ctest --output-on-failure</code> 与 JUnit 输出。</li><li>ThrowTheSwitch 项目文档（A/B）：Unity 断言与运行器、CMock 生成规则、Ceedling 的构建组织方式；具体行为随版本变化，以所用版本 README 为准。</li><li>GCC / Binutils 与 gcov、lcov、gcovr 文档（A/B）：<code>--coverage</code>、<code>-fprofile-arcs</code>、分支覆盖统计与 HTML 报告生成。</li><li>MISRA C:2012 与静态分析工具厂商文档（B）：规则分类、偏离流程与工具支持的规则子集；不同工具覆盖范围不同，采购前需做规则差距评估。</li><li>工程实测（C/D）：312 个用例 3.42 s、覆盖率 87.4%（12,480 行）、静态分析 11,860 条告警中 2.9% 真阳性、竞态失效 39/1,850 台与概率模型，均为项目实测与估算，工具与配置变化后需重测。</li></ol></div>`,7)])])}const m=d(r,[["render",o]]);export{u as __pageData,m as default};
