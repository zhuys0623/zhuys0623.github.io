import{_ as c,o as a,c as n,a6 as d,j as e,a as t}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"从 .c 到 .bin：编译、链接、启动与 map 文件","description":"把 .c 到 .bin/.hex 的每一步拆开：预处理、编译、汇编、链接各产出什么，ELF 的 section、符号与重定位怎么读，链接脚本 MEMORY/SECTIONS 的四条硬约束，启动文件与向量表如何完成 .data 拷贝和 .bss 清零，__attribute__((section)) 与 --gc-sections 的边界，以及 map 文件逐段读法和常见链接错误。","frontmatter":{"title":"从 .c 到 .bin：编译、链接、启动与 map 文件","description":"把 .c 到 .bin/.hex 的每一步拆开：预处理、编译、汇编、链接各产出什么，ELF 的 section、符号与重定位怎么读，链接脚本 MEMORY/SECTIONS 的四条硬约束，启动文件与向量表如何完成 .data 拷贝和 .bss 清零，__attribute__((section)) 与 --gc-sections 的边界，以及 map 文件逐段读法和常见链接错误。","outline":[2,3]},"headers":[],"relativePath":"embedded/05-modern-c/build-linker-startup.md","filePath":"embedded/05-modern-c/build-linker-startup.md","lastUpdated":1796043008000}'),i={name:"embedded/05-modern-c/build-linker-startup.md"};function s(r,o,l,p,f,h){return a(),n("div",null,[...o[0]||(o[0]=[d(`<header class="doc-head"><div class="eyebrow">嵌入式 · 05 现代 C 与工具链 · 编译链路</div><h1>从 .c 到 .bin：编译、链接、启动与 map 文件</h1><p class="doc-lead"> 一个固件从源码到烧录文件要经过预处理、编译、汇编、链接、格式转换五道工序，每道工序都会丢信息、换单位、 改变地址语义。线上事故最常见的形态不是“C 写错了”，而是“链接脚本把向量表放错了位置”“启动文件漏了 <code>KEEP</code>”“<code>--gc-sections</code> 把只在向量表里出现的代码收走了”。本页按流水线顺序拆开每一环， 给出 ELF section、符号、重定位、链接脚本、启动代码、map 文件的读法，并用一个 Cortex-M7 工程把 <code>.text/.data/.bss/heap/stack</code> 的地址、大小和启动拷贝过程算成可核对的数字。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-TOOL</span><span class="chip">维度：编译 / 链接 / 启动</span><span class="chip tone-brand">适用：ARM Cortex-M + GCC/Clang</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-11-30</span></div></header><h2 id="一、工程现场-一次-体积变小-1-8-kb-的批量变砖" tabindex="-1">一、工程现场：一次“体积变小 1.8 KB”的批量变砖 <a class="header-anchor" href="#一、工程现场-一次-体积变小-1-8-kb-的批量变砖" aria-label="Permalink to &quot;一、工程现场：一次“体积变小 1.8 KB”的批量变砖&quot;">​</a></h2><p> 某 4G 工业网关的应用固件跑在 Cortex-M7 上，Flash 分成 Bootloader（128 KB）、应用 A 区（768 KB）、 应用 B 区（768 KB）与参数区。A 版量产固件稳定运行两年，B 版为了给新功能腾空间，重写了 Release 用的链接脚本， 把向量表从“厂商模板里的第一段”挪到了 <code>.text</code> 之后，并顺手打开了 <code>-ffunction-sections -fdata-sections -Wl,--gc-sections</code>。链接通过，<code>size</code> 显示 固件镜像从 412,672 B 降到 410,830 B，小了 1,842 B（0.45%），评审认为“改动可控”。 </p><p> Debug 配置仍然沿用厂商链接脚本，台架上的样机全部烧 Debug 固件验证，OTA 流程、串口、Modbus 都正常。 B 版发布当晚，500 台设备在凌晨批量 OTA：412 台下载校验成功后重启变砖，只剩 88 台因现场 4G 信号差、 下载失败而留在 A 版，反而“逃过一劫”。变砖设备上电后连 Bootloader 都进不去，只能返厂拆壳重烧， 单台 15 分钟，返工合计 103 工时，产线停线两天。 </p><p> 把 B 版固件拉回实验室，第一件事不是看业务代码，而是看链接产物： </p><pre><code>arm-none-eabi-objdump -h app_B.elf | head -20

Idx Name          Size      VMA       LMA       File off  Algn
  0 .text         00055b58  08020000  08020000  00010000  2**2
                  CONTENTS, ALLOC, LOAD, READONLY, CODE
  1 .rodata       0000d2e8  08075b58  08075b58  00065b58  2**2
  2 .isr_vector   000001c0  08083000  08083000  00073000  2**2
                  CONTENTS, ALLOC, LOAD, READONLY, DATA
</code></pre><p> 向量表被放到了 <code>0x08083000</code>，也就是应用区里 <code>.text</code> 与 <code>.rodata</code> 之后。 Bootloader 跳转时会从应用基址 <code>0x08020000</code> 读初始 MSP、从 <code>0x08020004</code> 读复位入口； 现在这两个位置分别是 <code>.text</code> 的第一条指令和第二条指令，读出来的“栈顶”是一个非法地址， 第一次压栈就进 HardFault。更隐蔽的是：即使把顺序改对，脚本里写的仍然是 <code>*(.isr_vector)</code> 而没有 <code>KEEP</code>，一旦开启 <code>--gc-sections</code>， 整张向量表因为“没有任何代码引用它”而被当作垃圾回收——两个错误叠加，恰好都躲过了只编译不烧测的 CI。 </p><div class="callout danger"><div class="c-ico" aria-hidden="true">✕</div><div class="c-body"><span class="c-title">教训不是“别动链接脚本”，而是“链接产物要有可执行的断言”</span><p> 链接器默认只保证“能连上”，不保证“连出来的东西能启动”。凡是启动相关的不变量——向量表在区首、 向量表被保留、<code>.data</code> 的 LMA 落在 Flash、<code>_estack</code> 在 RAM 顶端——都应该写成 <code>ASSERT</code>、审计脚本或 HIL 冒烟测试，而不是依赖评审时的肉眼检查。本页后面的每一节， 目的都是把这些不变量变成可验证的命令与数字。 </p></div></div><h2 id="二、四步流水线-每个产物都要能被检查" tabindex="-1">二、四步流水线：每个产物都要能被检查 <a class="header-anchor" href="#二、四步流水线-每个产物都要能被检查" aria-label="Permalink to &quot;二、四步流水线：每个产物都要能被检查&quot;">​</a></h2><p><code>gcc</code> 是一个驱动程序，背后依次调用 <code>cc1</code>（C 前端）、<code>as</code>（汇编器）、 <code>collect2/ld</code>（链接器）。理解这条链的意义在于：每一步的产物都有自己的“可检查项”， 把问题拦在越早的环节，定位成本越低。下面以 <code>arm-none-eabi-gcc</code> 为例，把五道工序拆开写。 </p><pre><code># 1. 预处理：展开宏、头文件、条件编译，产出纯 C 文本
arm-none-eabi-gcc -E -P -I inc -mcpu=cortex-m7 -mthumb app.c -o app.i

# 2. 编译：C 文本 → 汇编（含优化、内联、指令选择）
arm-none-eabi-gcc -S -O2 -mcpu=cortex-m7 -mthumb -mfpu=fpv5-d16 \\
    -mfloat-abi=hard -ffunction-sections -fdata-sections app.c -o app.s

# 3. 汇编：汇编 → 可重定位目标文件（ELF32，含符号表与重定位表）
arm-none-eabi-gcc -c -O2 -mcpu=cortex-m7 -mthumb app.s -o app.o

# 4. 链接：多个 .o + 库 + 链接脚本 → 可执行 ELF（地址已确定）
arm-none-eabi-gcc -T app.ld -Wl,-Map=app.map -Wl,--gc-sections \\
    -Wl,--print-memory-usage -Wl,--cref \\
    app.o uart.o modbus.o -lc -lnosys -o app.elf

# 5. 格式转换：ELF → 裸二进制 / Intel HEX
arm-none-eabi-objcopy -O binary --gap-fill 0xFF app.elf app.bin
arm-none-eabi-objcopy -O ihex app.elf app.hex
arm-none-eabi-size -A app.elf        # 分段体积
arm-none-eabi-nm -n app.elf | tail   # 关键符号地址</code></pre><p> 几个容易忽略的细节。第一，<code>-E</code> 的输出不能直接编译回去，它带有行号标记； 加 <code>-P</code> 才是可读的纯文本，适合排查“宏展开后为什么调用的是另一个函数”。 第二，<code>-S</code> 产物是文本汇编，是检查“编译器到底生成了什么”的最短路径， 比反汇编可读，也比读 C 更容易发现优化问题。第三，<code>gcc -c</code> 生成的 <code>.o</code> 是 <code>ET_REL</code> 类型的 ELF，所有外部符号地址都还是 0，重定位表记录了“哪里需要回填、回填成谁”。 第四，链接后的 <code>.elf</code> 是 <code>ET_EXEC</code>，地址已经全部确定， 重定位表通常已被消费掉——这也是为什么 <code>objcopy</code> 转 <code>.bin</code> 时不需要再处理重定位。 第五，<code>.bin</code> 只包含“要写进存储器”的字节，没有地址、没有符号、没有对齐信息， 一旦烧错偏移就永久跑飞；<code>.hex</code> 自带地址记录，容错性更好，但体积更大。 </p>`,12),e("div",{class:"figure"},[e("svg",{viewBox:"0 0 760 330",role:"img","aria-label":"编译流水线：C 源文件经预处理、编译、汇编、链接、格式转换，依次产出 .i、.s、.o、.elf、.bin 与 .hex，每一步都有对应的检查工具"},[e("defs",null,[e("marker",{id:"flow-arrow",markerWidth:"10",markerHeight:"10",refX:"8",refY:"3",orient:"auto",markerUnits:"strokeWidth"},[e("path",{d:"M0,0 L0,6 L9,3 z",fill:"#0f766e"})])]),e("text",{x:"380",y:"26","text-anchor":"middle","font-size":"14","font-weight":"700",fill:"#0f172a"},"源码到固件：五道工序与每一步的证据"),e("rect",{x:"18",y:"60",width:"96",height:"58",rx:"8",fill:"#e0f2fe",stroke:"#0284c7"}),e("text",{x:"66",y:"84","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#075985"},"app.c"),e("text",{x:"66",y:"102","text-anchor":"middle","font-size":"11",fill:"#075985"},"+ 头文件"),e("rect",{x:"150",y:"60",width:"104",height:"58",rx:"8",fill:"#f8fafc",stroke:"#64748b"}),e("text",{x:"202",y:"82","text-anchor":"middle","font-size":"12","font-weight":"600",fill:"#0f172a"},"预处理 cc1 -E"),e("text",{x:"202",y:"100","text-anchor":"middle","font-size":"11",fill:"#475569"},"宏 / #include"),e("rect",{x:"290",y:"60",width:"104",height:"58",rx:"8",fill:"#f8fafc",stroke:"#64748b"}),e("text",{x:"342",y:"82","text-anchor":"middle","font-size":"12","font-weight":"600",fill:"#0f172a"},"编译 cc1 -S"),e("text",{x:"342",y:"100","text-anchor":"middle","font-size":"11",fill:"#475569"},"优化 / 指令选择"),e("rect",{x:"430",y:"60",width:"104",height:"58",rx:"8",fill:"#f8fafc",stroke:"#64748b"}),e("text",{x:"482",y:"82","text-anchor":"middle","font-size":"12","font-weight":"600",fill:"#0f172a"},"汇编 as"),e("text",{x:"482",y:"100","text-anchor":"middle","font-size":"11",fill:"#475569"},"生成 .o + 重定位"),e("rect",{x:"570",y:"60",width:"104",height:"58",rx:"8",fill:"#fef3c7",stroke:"#d97706"}),e("text",{x:"622",y:"82","text-anchor":"middle","font-size":"12","font-weight":"600",fill:"#92400e"},"链接 ld"),e("text",{x:"622",y:"100","text-anchor":"middle","font-size":"11",fill:"#92400e"},"地址落定 + map"),e("rect",{x:"246",y:"188",width:"118",height:"56",rx:"8",fill:"#dcfce7",stroke:"#16a34a"}),e("text",{x:"305",y:"210","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#14532d"},"app.elf"),e("text",{x:"305",y:"228","text-anchor":"middle","font-size":"11",fill:"#14532d"},"ET_EXEC，分段"),e("rect",{x:"430",y:"188",width:"104",height:"56",rx:"8",fill:"#ede9fe",stroke:"#7c3aed"}),e("text",{x:"482",y:"210","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#4c1d95"},"app.bin"),e("text",{x:"482",y:"228","text-anchor":"middle","font-size":"11",fill:"#4c1d95"},"裸字节，无地址"),e("rect",{x:"570",y:"188",width:"104",height:"56",rx:"8",fill:"#ede9fe",stroke:"#7c3aed"}),e("text",{x:"622",y:"210","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#4c1d95"},"app.hex"),e("text",{x:"622",y:"228","text-anchor":"middle","font-size":"11",fill:"#4c1d95"},"ASCII + 地址记录"),e("path",{d:"M114,89 L146,89",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#flow-arrow)"}),e("path",{d:"M254,89 L286,89",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#flow-arrow)"}),e("path",{d:"M394,89 L426,89",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#flow-arrow)"}),e("path",{d:"M534,89 L566,89",stroke:"#0f766e","stroke-width":"2","marker-end":"url(#flow-arrow)"}),e("path",{d:"M622,118 L622,150 L320,150 L305,184",fill:"none",stroke:"#d97706","stroke-width":"2","marker-end":"url(#flow-arrow)"}),e("path",{d:"M364,216 L426,216",stroke:"#7c3aed","stroke-width":"2","marker-end":"url(#flow-arrow)"}),e("path",{d:"M534,216 L566,216",stroke:"#7c3aed","stroke-width":"2","marker-end":"url(#flow-arrow)"}),e("text",{x:"66",y:"146","text-anchor":"middle","font-size":"11",fill:"#475569"},"证据：头文件搜索"),e("text",{x:"66",y:"162","text-anchor":"middle","font-size":"11",fill:"#475569"},"路径与宏值"),e("text",{x:"202",y:"146","text-anchor":"middle","font-size":"11",fill:"#475569"},"证据：.i / .s"),e("text",{x:"202",y:"162","text-anchor":"middle","font-size":"11",fill:"#475569"},"看展开与指令"),e("text",{x:"342",y:"146","text-anchor":"middle","font-size":"11",fill:"#475569"},"证据：objdump -d"),e("text",{x:"342",y:"162","text-anchor":"middle","font-size":"11",fill:"#475569"},"看指令选择"),e("text",{x:"482",y:"146","text-anchor":"middle","font-size":"11",fill:"#475569"},"证据：readelf -r"),e("text",{x:"482",y:"162","text-anchor":"middle","font-size":"11",fill:"#475569"},"看重定位类型"),e("text",{x:"622",y:"146","text-anchor":"middle","font-size":"11",fill:"#475569"},"证据：map + size"),e("text",{x:"622",y:"162","text-anchor":"middle","font-size":"11",fill:"#475569"},"看地址与余量"),e("text",{x:"305",y:"270","text-anchor":"middle","font-size":"11",fill:"#475569"},"边界：只保留 LOAD 段"),e("text",{x:"305",y:"286","text-anchor":"middle","font-size":"11",fill:"#475569"},".symtab/.debug 不进 .bin"),e("text",{x:"540",y:"270","text-anchor":"middle","font-size":"11",fill:"#475569"},"边界：LMA 拼接"),e("text",{x:"540",y:"286","text-anchor":"middle","font-size":"11",fill:"#475569"},"段间空洞需 --gap-fill"),e("text",{x:"380",y:"316","text-anchor":"middle","font-size":"11",fill:"#64748b"},"任一步的产物都能单独检查，问题越早拦截越便宜")]),e("figcaption",null,"图 1：流水线本身不复杂，复杂的是每一步都在“换表示”：.c 到 .i 换的是宏，.i 到 .s 换的是抽象层级，.s 到 .o 换的是地址状态，.o 到 .elf 换的是可执行性，.elf 到 .bin 丢掉了地址与符号。事故往往发生在最后两次“换表示”上，因为前三次的产物仍可读、可 diff，而后两次的产物几乎是黑盒——所以要把 map、size、readelf 当成发布产物的一部分归档。")],-1),d(`<p> 体积换算也是发布评审的固定项。Intel HEX 是 ASCII 编码，每条记录 16 B 数据，字符开销是固定的： 冒号 1 字符、长度 2、地址 4、类型 2、数据 32、校验 2、CRLF 2，合计 45 字符。 一条记录承载 16 B 数据，所以体积放大约 45/16 ≈ 2.81 倍。 </p><pre><code>已知（B 版应用固件，ARM Cortex-M7 工程）：
  .bin 大小           412,672 B
  每条 HEX 记录数据    16 B
  每条记录字符数       1 + 2 + 4 + 2 + 32 + 2 + 2 = 45
  记录数              ceil(412672 / 16) = 25,792
  .hex 估算           25,792 × 45 = 1,160,640 B
  放大倍数            1,160,640 / 412,672 ≈ 2.81×

若段间存在未使用的 Flash 空洞（如 .data 前留 512 B 参数区）：
  objcopy -O binary 默认把空洞填 0x00 或截断/拼接，具体行为随 binutils 版本与
  --gap-fill 参数而变；不显式指定时，.bin 大小可能比 ROM 实际占用更大或更小。
  发布脚本应固定 --gap-fill 值，并把 .bin 大小与 map 的 ROM 合计做差值断言。</code></pre><p> 这里的结论不是“HEX 更差”，而是两种格式服务的对象不同：<code>.bin</code> 给产线烧录器和 OTA 差分包， 要求与 Flash 布局严格一致；<code>.hex</code> 给需要自带地址、允许空洞的下载器与调试器。 同一份 <code>.elf</code> 可以同时产出两者，但发布清单里必须写清楚“烧哪个、从哪个地址开始、长度多少”。 </p><h2 id="三、elf-解剖-section、符号与重定位" tabindex="-1">三、ELF 解剖：section、符号与重定位 <a class="header-anchor" href="#三、elf-解剖-section、符号与重定位" aria-label="Permalink to &quot;三、ELF 解剖：section、符号与重定位&quot;">​</a></h2><p> ELF 文件的结构可以概括为一句话：一个文件头指向若干 program header（运行时怎么加载）和若干 section header（链接时怎么组织），再配符号表与字符串表。嵌入式工程师日常只关心三类信息： 某个字节最终落在哪个 section、这个 section 的地址与大小、以及符号表能不能把地址翻译回名字。 先看一个真实的 <code>readelf -S</code> 片段（省略了调试段与元数据段）。 </p><pre><code>$ arm-none-eabi-readelf -S app.elf

  [Nr] Name          Type      Addr      Off     Size    ES Flg Lk Inf Al
  [ 0]               NULL      00000000  000000  000000  00      0   0  0
  [ 1] .isr_vector   PROGBITS  08020000  010000  0001c0  00   A  0   0  4
  [ 2] .text         PROGBITS  080201c0  0101c0  055b58  00  AX  0   0  4
  [ 3] .rodata       PROGBITS  08075d18  065d18  00d2e8  00   A  0   0  4
  [ 4] .data         PROGBITS  20000000  073000  001c00  00  WA  0   0  4
  [ 5] .bss          NOBITS    20001c00  074c00  01a400  00  WA  0   0  4
  [ 6] .heap         NOBITS    2001c000  074c00  008000  00  WA  0   0  4
  [ 7] .ARM.attributes ARM_ATTRIBUTES 00000000 074c00 000034 00  0   0  1
  [ 8] .comment      PROGBITS  00000000  074c34  00001f  01  MS  0   0  1
  [ 9] .symtab       SYMTAB    00000000  074c54  001b30  10     10 138  4
  [10] .strtab       STRTAB    00000000  076784  000a21  00      0   0  1
  [11] .shstrtab     STRTAB    00000000  0771a5  0000b6  00      0   0  1
</code></pre><p> 这段输出至少有四个值得注意的点。第一，<code>.isr_vector</code> 的 Type 是 <code>PROGBITS</code>， 有实际内容，必须写进 Flash；<code>.bss</code> 与 <code>.heap</code> 是 <code>NOBITS</code>， 在文件里不占空间，只记录地址和大小——这就是“二进制比 ELF 小很多”的原因之一。 第二，<code>.data</code> 的 <code>Addr</code> 是 <code>0x20000000</code>（运行地址）， 它的文件偏移 <code>0x73000</code> 对应 Flash 里的初值副本；<code>readelf -S</code> 不显示加载地址， 要看 LMA 必须用 <code>objdump -h</code>，这是新手最常踩的“明明在 RAM 却从 Flash 拷”的困惑来源。 第三，<code>Flg</code> 列里的 <code>A</code> 表示分配内存、<code>X</code> 表示可执行、<code>W</code> 表示可写； <code>.isr_vector</code> 只有 <code>A</code> 没有 <code>W</code>，说明它在只读存储器里， 任何“给中断向量表赋值”的代码都会在运行时写 Flash 而触发 fault。第四，<code>Al</code> 是段对齐， <code>.data</code> 与 <code>.bss</code> 的 VMA 都按 4 字节对齐，这对 32 位 ARM 的访问是硬要求。 </p><div class="table-wrap"><table class="data"><caption>表 1：关键 section 的内容、运行时位置与可丢弃性（条件：ELF32 ARM、GNU ld 链接的裸机固件）</caption><thead><tr><th>section</th><th>内容</th><th>运行时位置</th><th>是否进 .bin</th><th>常见错误</th></tr></thead><tbody><tr><td><code>.isr_vector</code></td><td>初始 MSP + 异常/中断入口地址表</td><td>Flash 区首（VTOR 指向处）</td><td>是</td><td>未 KEEP 被回收；未放到区首；未按 128 B 对齐</td></tr><tr><td><code>.text</code></td><td>指令，含内联后的库函数</td><td>Flash</td><td>是</td><td>只读却试图改写；函数过大导致跳转超范围</td></tr><tr><td><code>.rodata</code></td><td>字符串常量、const 表、跳转表</td><td>Flash</td><td>是</td><td>用非 const 指针写入触发总线 fault</td></tr><tr><td><code>.data</code></td><td>有初值的可写全局/静态变量</td><td>RAM（初值副本在 Flash）</td><td>仅初值副本</td><td>链接脚本漏 <code>AT&gt;</code>；启动未拷贝</td></tr><tr><td><code>.bss</code></td><td>初值为 0 的可写全局/静态变量</td><td>RAM</td><td>否</td><td>启动未清零；被 <code>.noinit</code> 误覆盖</td></tr><tr><td><code>.noinit</code></td><td>跨复位保留的数据</td><td>RAM</td><td>否</td><td>当成普通变量初始化，复位后值被清掉</td></tr><tr><td><code>.ARM.attributes</code></td><td>ABI、FPU、架构属性</td><td>不加载</td><td>否</td><td>混用硬浮点/软浮点目标文件时链接告警</td></tr><tr><td><code>.debug_*</code></td><td>调试信息（DWARF）</td><td>不加载</td><td>否</td><td>误以为会占 Flash，发布时忘记 strip</td></tr></tbody></table></div><p> 符号表决定“地址能不能翻译回名字”。<code>nm</code> 的字母含义需要背下来： <code>T/t</code> 是代码段全局/局部符号，<code>D/d</code> 是已初始化数据，<code>B/b</code> 是 bss， <code>R/r</code> 是只读数据，<code>A</code> 是绝对地址（链接脚本里直接赋值的符号多半是它）， <code>W/w</code> 是弱符号。排查启动问题时，<code>nm -n</code> 按地址排序后看这几个符号最有效： </p><pre><code>$ arm-none-eabi-nm -n app.elf | grep -E &quot;_sidata|_sdata|_edata|_sbss|_ebss|_estack|Reset_Handler| main&quot;

080201c0 T Reset_Handler
080206a4 T main
08083000 A _sidata          /* .data 初值在 Flash 的起始地址 */
20000000 D _sdata           /* .data 在 RAM 的起始地址 */
20001c00 D _edata           /* .data 在 RAM 的结束地址（不含） */
20001c00 B _sbss            /* .bss 起始，紧接 .data */
2001c000 B _ebss            /* .bss 结束 */
20040000 A _estack          /* 栈顶，等于 RAM 区域末地址 */
</code></pre><p> 这七个符号是启动代码与链接脚本之间的“接口契约”。拷贝循环的长度是 <code>_edata - _sdata</code>，源地址是 <code>_sidata</code>，清零循环的长度是 <code>_ebss - _sbss</code>，栈顶是 <code>_estack</code>。任何一个符号缺失或语义错位， 表现都不是“链接失败”，而是“变量初值随机”“清零清过头把栈清了”“栈顶差 4 字节导致第一次压栈越界”。 契约没被编译器检查，只能靠 <code>ASSERT</code> 和启动后的自检。 </p><p> 重定位是 <code>.o</code> 阶段最核心的信息。编译器在生成一条 <code>bl uart_write</code> 时并不知道 <code>uart_write</code> 最终在哪，于是把指令的目标字段填 0，并在 <code>.rel.text</code> 里记一笔 “偏移 0x12 处是 <code>R_ARM_THM_CALL</code>，符号是 <code>uart_write</code>”。 链接器把所有 <code>.o</code> 摆好位置后，回填这些字段。用 <code>readelf -r</code> 可以直接看到这笔账： </p><pre><code>$ arm-none-eabi-readelf -r app.o | head -12

Relocation section &#39;.rel.text.main&#39; at offset 0x1a4 contains 7 entries:
 Offset     Info    Type            Sym.Value  Sym. Name
00000012  00000500 R_ARM_THM_CALL    00000000   uart_write
0000001a  00000600 R_ARM_THM_CALL    00000000   modbus_poll
00000022  00000700 R_ARM_ABS32       00000000   g_cfg
0000002a  00000800 R_ARM_MOVW_ABS_NC 00000000   g_tick
0000002e  00000800 R_ARM_MOVT_ABS    00000000   g_tick

# 链接完成后，.rel.text 已被消费掉，可执行文件里通常只剩动态重定位段
$ arm-none-eabi-readelf -r app.elf | head -5
There are no relocations in this file.
</code></pre><p> 重定位类型与指令编码范围直接相关，超出范围时链接会报 <code>relocation truncated to fit</code>。Cortex-M 上需要记住三个范围： Thumb-2 的 <code>BL</code> 是 ±16 MB（<code>R_ARM_THM_CALL</code>）； Thumb-2 条件分支 <code>B&lt;cond&gt;</code> 是 ±1 MB； 加载字面量的 <code>LDR</code>（<code>ldr r0, =const</code> 展开后的形式）只有 ±4 KB， 所以汇编器会周期性插入字面量池（literal pool），函数太大或常量太多时会出现 “literal pool 超出范围”的汇编错误。这些限制在把代码搬到大容量 Flash、或者把函数拆到不同 执行域（如 ITCM 与外部 XIP Flash）时最容易触发，需要靠链接脚本的 <code>--long-calls</code> （工具链选项，部分版本支持）或 veneer 解决，代价是每个远调用多 8–12 字节。 </p><p> 重定位表本身也占空间。<code>arm-none-eabi</code> 的 ELF32 使用 <code>REL</code> 格式， 每个条目 8 字节（<code>r_offset</code> 4 字节 + <code>r_info</code> 4 字节）。 一个包含 300 次外部调用的编译单元，<code>.rel.text</code> 就接近 2.4 KB——这些字节只存在于 <code>.o</code> 和未 strip 的 ELF 中，不会进 <code>.bin</code>，但在大型工程里会让链接阶段的内存占用 和链接时间明显上升，这也是 <code>-ffunction-sections</code> 会增加中间文件体积的原因之一。 </p><h2 id="四、链接脚本-memory、sections-与四条硬约束" tabindex="-1">四、链接脚本：MEMORY、SECTIONS 与四条硬约束 <a class="header-anchor" href="#四、链接脚本-memory、sections-与四条硬约束" aria-label="Permalink to &quot;四、链接脚本：MEMORY、SECTIONS 与四条硬约束&quot;">​</a></h2><p> 链接脚本回答两个问题：存储器有哪些区域、每个输入 section 放到哪个输出 section 的哪个地址。 GNU ld 的语法看似自由，真正不能错的只有四条硬约束。下面是一个应用位于 <code>0x08020000</code> 的完整示例，随后逐条解释。 </p><pre><code>ENTRY(Reset_Handler)

MEMORY
{
  FLASH (rx)  : ORIGIN = 0x08020000, LENGTH = 768K
  RAM   (rwx) : ORIGIN = 0x20000000, LENGTH = 256K
}

/* 栈顶 = RAM 末地址。注意必须是“末地址 + 1”，且 8 字节对齐 */
_estack = ORIGIN(RAM) + LENGTH(RAM);

SECTIONS
{
  .isr_vector :
  {
    . = ALIGN(4);
    KEEP(*(.isr_vector))
    . = ALIGN(4);
  } &gt; FLASH

  .text :
  {
    . = ALIGN(4);
    *(.text .text.*)
    *(.rodata .rodata.*)
    *(.glue_7) *(.glue_7t)          /* ARM/Thumb 互调用胶水，Cortex-M 可省 */
    . = ALIGN(8);
  } &gt; FLASH

  .data :
  {
    . = ALIGN(8);
    _sdata = .;
    *(.data .data.*)
    . = ALIGN(8);
    _edata = .;
  } &gt; RAM AT&gt; FLASH

  _sidata = LOADADDR(.data);

  .bss (NOLOAD) :
  {
    . = ALIGN(8);
    _sbss = .;
    *(.bss .bss.*)
    *(COMMON)
    . = ALIGN(8);
    _ebss = .;
  } &gt; RAM

  .heap (NOLOAD) :
  {
    . = ALIGN(8);
    _heap_start = .;
    . += 32K;
    _heap_end = .;
  } &gt; RAM

  ASSERT(ADDR(.isr_vector) == ORIGIN(FLASH), &quot;vector table must sit at app base&quot;)
  ASSERT(_ebss &lt;= _estack, &quot;static RAM overflows&quot;)
  ASSERT((_estack &amp; 0x7) == 0, &quot;_estack must be 8-byte aligned&quot;)
}</code></pre><p><b>第一条约束：向量表必须在应用区首地址，且被 <code>KEEP</code> 保留。</b> Cortex-M 复位时从 <code>0x00000000</code> 取初始 MSP 与复位入口，这个地址通常由芯片的 boot 配置映射到主 Flash 起始；应用被 Bootloader 跳转时，Bootloader 会把 VTOR 设到应用基址。 两件事都必须成立：向量表在基址，且链接器没有把它当垃圾。VTOR 的低 7 位保留， 因此向量表基址至少 128 字节对齐，实际工程里按 128、256 或 512 字节对齐都可以， 但要保证 <code>ORIGIN</code> 本身就满足对齐——如果应用区起点是 <code>0x08020800</code> 这种非 2 的幂地址，就需要在脚本里显式 <code>ALIGN</code> 并让 Bootloader 知道真实向量表地址。 </p><p><b>第二条约束：<code>.data</code> 必须写 <code>AT&gt;</code>。</b><code>&gt; RAM</code> 只指定运行地址，<code>AT&gt; FLASH</code> 才指定加载地址； 两者都用 <code>LOADADDR</code> 与 <code>ADDR</code> 区分。<code>_sidata</code> 必须定义为 <code>LOADADDR(.data)</code>，不能写成 <code>ADDR(.data)</code>，否则启动代码会从 RAM 里 读“初值”，读到的可能是随机数据。链接完成后，<code>objdump -h</code> 的 LMA 列若落在 <code>0x20000000</code> 附近，就说明 <code>AT&gt;</code> 写错了。 </p><p><b>第三条约束：边界符号必须成对且相邻。</b><code>_sdata/_edata</code>、<code>_sbss/_ebss</code> 必须夹在各自 section 的边界上， 并且做对齐时注意“对齐发生在赋值之前还是之后”。示例中 <code>_edata</code> 在 <code>ALIGN(8)</code> 之后，保证 <code>.bss</code> 起点也是 8 字节对齐； 如果把 <code>. = ALIGN(8)</code> 写在 <code>_edata = .</code> 之前， <code>.data</code> 的实际结束位置就会与符号不一致，拷贝循环会多拷或少拷几个字节。 </p><p><b>第四条约束：<code>_estack</code> 必须精确等于 RAM 末地址，并且 8 字节对齐。</b> 少 1 字节，第一次压栈就越界；多 4 字节，栈顶落在未映射区域，上电即 fault。 AAPCS 要求公共接口处 SP 8 字节对齐，硬件异常压栈也要求 8 字节对齐（出错时置 <code>STKALIGN</code>），所以 <code>_estack</code> 至少 8 字节对齐， 通常直接取 RAM 末地址（RAM 大小是 2 的幂，天然满足）。 </p><p> 对齐带来的空洞是链接脚本里最容易被忽略的空间成本。每个输出 section 都按自己的 <code>ALIGN</code> 向上取整，段数越多、对齐越大，浪费越多。估算方法很直接： </p><pre><code>对齐空洞估算（条件：N 个连续输出段，各自按 a 字节对齐，内容长度随机）

  单段平均浪费 ≈ a/2 字节
  总浪费       ≈ N × a/2

本例（FLASH 内 4 段，按 8 字节对齐）：
  4 × 8/2 = 16 B，可忽略

反例（把 50 个配置块各自做成 32 字节对齐的独立段）：
  50 × 32/2 = 800 B
  若每段实际只有 12 B 内容，仅对齐就浪费 800 B，
  相当于 66 个配置块的有效载荷——这就是“段不是越细越好”。</code></pre><p> 还有一个常被混淆的概念：<code>COMMON</code>。GCC 默认 <code>-fcommon</code> 关闭后， 未初始化的全局变量进 <code>.bss</code>；开启 <code>-fcommon</code> 时，多个编译单元里的 同名 tentative definition 会进 <code>COMMON</code> 段，由链接器合并。现代工程一般显式 <code>-fno-common</code>，把重复定义变成链接错误而不是静默合并——这与“multiple definition” 报错是同一件事的两面。 </p><h2 id="五、启动文件与向量表-复位后的前十万个周期" tabindex="-1">五、启动文件与向量表：复位后的前十万个周期 <a class="header-anchor" href="#五、启动文件与向量表-复位后的前十万个周期" aria-label="Permalink to &quot;五、启动文件与向量表：复位后的前十万个周期&quot;">​</a></h2><p> 复位发生时 CPU 还没有“C 语言环境”：栈指针未设置、<code>.data</code> 未拷贝、 <code>.bss</code> 未清零、FPU 未使能、时钟还在内部 RC。启动文件就是把这台机器从 “能取指”带到“能跑 <code>main</code>”的最小引导程序。向量表是它的入口数据： </p><pre><code>  .section  .isr_vector,&quot;a&quot;,%progbits
  .type     g_pfnVectors, %object
g_pfnVectors:
  .word  _estack                 /* 初始 MSP */
  .word  Reset_Handler           /* 复位入口 */
  .word  NMI_Handler
  .word  HardFault_Handler
  .word  MemManage_Handler
  .word  BusFault_Handler
  .word  UsageFault_Handler
  .word  0                       /* 保留 */
  .word  0
  .word  0
  .word  0
  .word  SVC_Handler
  .word  DebugMon_Handler
  .word  0
  .word  PendSV_Handler
  .word  SysTick_Handler
  /* 之后是外设中断，数量由芯片决定；本工程 96 个，故整表 112 项 */
  .word  WWDG_IRQHandler
  .word  PVD_IRQHandler
  ...
  .size  g_pfnVectors, .-g_pfnVectors</code></pre><p> 112 项 × 4 字节 = 448 字节 = <code>0x1C0</code>，与前一节 <code>readelf</code> 里的 <code>.isr_vector</code> 大小一致。这张表的每一项都是一个 32 位地址，链接器通过 <code>R_ARM_ABS32</code> 重定位把符号地址填进去——这正是“向量表被 KEEP 后，里面的中断处理函数 就不会被 <code>--gc-sections</code> 回收”的机制：表项本身就是对处理函数的引用。 反过来说，如果整张表被回收，表内的所有引用也一起消失，那些只在表里出现一次的 <code>xxx_IRQHandler</code> 就会连坐被删。 </p><p> 复位入口通常是一段 30–40 条指令的汇编，顺序不能随意调换。下面是典型的 GCC 风格启动代码， 也是理解启动时间的关键： </p><pre><code>Reset_Handler:
  ldr   sp, =_estack           /* 1. 设栈顶，此后才能调用函数 */
  ldr   r0, =_sdata            /* 2. 拷贝 .data：Flash → RAM */
  ldr   r1, =_edata
  ldr   r2, =_sidata
CopyLoop:
  cmp   r0, r1
  bcs   CopyDone
  ldr   r3, [r2], #4
  str   r3, [r0], #4
  b     CopyLoop
CopyDone:
  ldr   r0, =_sbss             /* 3. 清零 .bss */
  ldr   r1, =_ebss
  movs  r3, #0
ZeroLoop:
  cmp   r0, r1
  bcs   ZeroDone
  str   r3, [r0], #4
  b     ZeroLoop
ZeroDone:
  bl    SystemInit             /* 4. 时钟、Flash 等待周期、FPU */
  bl    __libc_init_array      /* 5. C++ 构造器与 init_array */
  bl    main                   /* 6. 进应用 */
  b     .                      /* 7. main 不应返回；返回则原地锁死 */</code></pre><p> 为什么拷贝和清零放在 <code>SystemInit</code> 之前？因为很多厂商模板继承自早期代码， 而复位后默认跑在内部 RC（常见 16 MHz 量级），此时完成拷贝最“安全”——不依赖 PLL 锁定、 不依赖 Flash 等待周期配置。代价是慢。把这段顺序换成“先 <code>SystemInit</code> 再拷贝”， 在高性能器件上能把启动时间压缩两个数量级，但也引入“PLL 未锁定就读 Flash”的风险， 必须确认 <code>SystemInit</code> 内部的等待周期设置与搬运代码所在区域（Flash 还是 RAM）匹配。 </p>`,32),e("div",{class:"figure"},[e("svg",{viewBox:"0 0 760 380",role:"img","aria-label":"Cortex-M7 工程的内存布局：Flash 内向量表、代码、只读数据与 .data 初值副本，SRAM 内 .data 运行副本、.bss、堆与向下生长的栈，箭头表示启动拷贝与清零"},[e("defs",null,[e("marker",{id:"boot-arrow",markerWidth:"10",markerHeight:"10",refX:"8",refY:"3",orient:"auto",markerUnits:"strokeWidth"},[e("path",{d:"M0,0 L0,6 L9,3 z",fill:"#b45309"})])]),e("text",{x:"380",y:"24","text-anchor":"middle","font-size":"14","font-weight":"700",fill:"#0f172a"},"应用固件内存布局（Cortex-M7，应用区 768 KB / RAM 256 KB）"),e("rect",{x:"30",y:"52",width:"300",height:"286",rx:"8",fill:"#f8fafc",stroke:"#94a3b8"}),e("text",{x:"180",y:"44","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#334155"},"FLASH 0x08020000（LMA）"),e("rect",{x:"46",y:"66",width:"268",height:"34",fill:"#e2e8f0",stroke:"#64748b"}),e("text",{x:"180",y:"88","text-anchor":"middle","font-size":"12",fill:"#0f172a"},".isr_vector 0x1C0"),e("rect",{x:"46",y:"104",width:"268",height:"58",fill:"#e2e8f0",stroke:"#64748b"}),e("text",{x:"180",y:"126","text-anchor":"middle","font-size":"12",fill:"#0f172a"},".text 0x55B58"),e("text",{x:"180",y:"146","text-anchor":"middle","font-size":"11",fill:"#475569"},"Reset_Handler / main / 库函数"),e("rect",{x:"46",y:"166",width:"268",height:"42",fill:"#e2e8f0",stroke:"#64748b"}),e("text",{x:"180",y:"184","text-anchor":"middle","font-size":"12",fill:"#0f172a"},".rodata 0xD2E8"),e("text",{x:"180",y:"200","text-anchor":"middle","font-size":"11",fill:"#475569"},"字符串、const 表"),e("rect",{x:"46",y:"212",width:"268",height:"52",fill:"#fef3c7",stroke:"#d97706","stroke-width":"2"}),e("text",{x:"180",y:"232","text-anchor":"middle","font-size":"12","font-weight":"600",fill:"#92400e"},".data 初值副本 0x1C00"),e("text",{x:"180",y:"250","text-anchor":"middle","font-size":"11",fill:"#92400e"},"_sidata = 0x08083000"),e("rect",{x:"46",y:"270",width:"268",height:"24",fill:"#f1f5f9",stroke:"#94a3b8","stroke-dasharray":"4 3"}),e("text",{x:"180",y:"286","text-anchor":"middle","font-size":"11",fill:"#475569"},"Flash 余量 0x4E400（约 313 KB）"),e("text",{x:"180",y:"318","text-anchor":"middle","font-size":"11",fill:"#0f172a"},"Flash 已用 0x64C00 = 412,672 B（52.5%）"),e("rect",{x:"446",y:"52",width:"290",height:"286",rx:"8",fill:"#f8fafc",stroke:"#94a3b8"}),e("text",{x:"591",y:"44","text-anchor":"middle","font-size":"12","font-weight":"700",fill:"#334155"},"SRAM 0x20000000（VMA）"),e("rect",{x:"462",y:"66",width:"258",height:"38",fill:"#fef3c7",stroke:"#d97706","stroke-width":"2"}),e("text",{x:"591",y:"90","text-anchor":"middle","font-size":"12",fill:"#92400e"},".data 运行副本 0x1C00"),e("rect",{x:"462",y:"108",width:"258",height:"58",fill:"#dcfce7",stroke:"#16a34a"}),e("text",{x:"591",y:"130","text-anchor":"middle","font-size":"12",fill:"#14532d"},".bss 0x1A400（107,520 B）"),e("text",{x:"591",y:"150","text-anchor":"middle","font-size":"11",fill:"#14532d"},"启动时整体写 0"),e("rect",{x:"462",y:"170",width:"258",height:"34",fill:"#e0f2fe",stroke:"#0284c7"}),e("text",{x:"591",y:"192","text-anchor":"middle","font-size":"12",fill:"#075985"},"heap 32 KB（向上）"),e("rect",{x:"462",y:"208",width:"258",height:"26",fill:"#f1f5f9",stroke:"#94a3b8","stroke-dasharray":"4 3"}),e("text",{x:"591",y:"226","text-anchor":"middle","font-size":"11",fill:"#475569"},"空闲 0x18000（98,304 B）"),e("rect",{x:"462",y:"238",width:"258",height:"46",fill:"#ede9fe",stroke:"#7c3aed"}),e("text",{x:"591",y:"257","text-anchor":"middle","font-size":"12",fill:"#4c1d95"},"stack 16 KB（向下）"),e("text",{x:"591",y:"275","text-anchor":"middle","font-size":"11",fill:"#4c1d95"},"_estack = 0x20040000"),e("text",{x:"591",y:"318","text-anchor":"middle","font-size":"11",fill:"#0f172a"},"静态占用 0x1C000，堆栈后余量 37.5%"),e("path",{d:"M316,238 C370,238 400,100 458,86",fill:"none",stroke:"#b45309","stroke-width":"2","stroke-dasharray":"6 4","marker-end":"url(#boot-arrow)"}),e("text",{x:"372",y:"140","text-anchor":"middle","font-size":"12","font-weight":"600",fill:"#b45309"},"拷贝 .data"),e("text",{x:"372",y:"158","text-anchor":"middle","font-size":"11",fill:"#b45309"},"1,792 个字"),e("path",{d:"M462,150 L432,150",fill:"none",stroke:"#16a34a","stroke-width":"2","marker-end":"url(#boot-arrow)"}),e("text",{x:"372",y:"184","text-anchor":"middle","font-size":"11",fill:"#166534"},"清零 .bss"),e("text",{x:"372",y:"200","text-anchor":"middle","font-size":"11",fill:"#166534"},"26,880 个字"),e("text",{x:"380",y:"362","text-anchor":"middle","font-size":"11",fill:"#64748b"},".data 有两份地址（LMA 在 Flash、VMA 在 RAM），.bss 没有初值副本，栈与堆共享中间的空闲区")]),e("figcaption",null,[t("图 2：同一份已初始化数据在固件里有“两个地址”。Flash 里的是初值副本（LMA），RAM 里的才是程序读写的那一份（VMA）；启动代码按 "),e("code",null,"_sidata → _sdata"),t(" 拷贝、按 "),e("code",null,"_sbss → _ebss"),t(" 清零，之后 "),e("code",null,"main"),t(" 才能看到正确的全局变量。栈从 "),e("code",null,"_estack"),t(" 向下生长，堆向上生长，两者之间的空闲区就是“运行时余量”，也是栈溢出最先踩到堆或 .bss 的原因。")])],-1),d(`<p> 把启动拷贝算成时间，才能判断“为什么上电到串口打印要等 10 毫秒”。下面的估算假设复位后 跑在 16 MHz 内部 RC，Flash 为 2 个等待周期，<code>.data</code> 拷贝循环每字约 12 个周期 （取指、读 Flash、写 SRAM、比较跳转），<code>.bss</code> 清零循环每字约 6 个周期。 </p><pre><code>已知（本工程）：
  .data 大小 0x1C00 = 7,168 B = 1,792 字
  .bss  大小 0x1A400 = 107,520 B = 26,880 字
  复位时钟 16 MHz（HSI），Flash 2 wait states

启动时间（先拷贝后切时钟）：
  t_data = 1,792 × 12 / 16e6 = 21,504 / 16e6 = 1.34 ms
  t_bss  = 26,880 × 6 / 16e6 = 161,280 / 16e6 = 10.08 ms
  t_boot ≈ 1.34 + 10.08 = 11.42 ms

若改为先 SystemInit（480 MHz，ART/cache 命中后等效 4 周期/字）：
  t_data = 1,792 × 4 / 480e6 = 14.9 µs
  t_bss  = 26,880 × 2 / 480e6 = 112 µs
  t_boot ≈ 0.13 ms

差值：11.42 ms / 0.13 ms ≈ 88 倍
  这 11 ms 在“上电 50 ms 内必须响应总线命令”的产品里就是致命延迟。</code></pre><p> 顺序不是唯一变量。若 <code>.bss</code> 放在带 ECC 的 SRAM，逐字写会触发读-改-写， 周期数还要乘 2–3；若编译器把清零循环向量化（例如用 <code>STRD</code> 一次写两个字）， 时间又会下降。发布前用 GPIO 翻转 + 示波器实测 <code>main</code> 入口时间， 比纯估算可靠；估算的价值在于判断量级与定位瓶颈（本例中 88% 的时间花在清零 107 KB 的 <code>.bss</code> 上，优先砍大数组比优化拷贝循环有效得多）。 </p><div class="table-wrap"><table class="data"><caption>表 2：启动文件的必做步骤与漏做后的现场症状（条件：Cortex-M + GCC 启动文件，FPU 可选）</caption><thead><tr><th>步骤</th><th>做什么</th><th>漏做/做错的症状</th><th>验证方法</th></tr></thead><tbody><tr><td>设 MSP</td><td><code>ldr sp, =_estack</code></td><td>首次压栈写非法地址，HardFault 且栈帧不可读</td><td>复位后立刻读 SP，应在 RAM 区间顶端</td></tr><tr><td>拷贝 .data</td><td>长度 <code>_edata - _sdata</code>，源 <code>_sidata</code></td><td>全局变量初值随机；有初值的结构体指针为空或乱值</td><td>启动后比对某已知初值；检查 <code>_sidata</code> 的 LMA</td></tr><tr><td>清零 .bss</td><td>长度 <code>_ebss - _sbss</code></td><td>未初始化变量带着上电残值；状态机初态错乱</td><td>复位前写花 SRAM，复位后应全 0</td></tr><tr><td>使能 FPU</td><td>写 CPACR 的 CP10/CP11</td><td>第一条浮点指令 UsageFault（NOCP）</td><td>反汇编确认浮点指令位置；读 CPACR 回值</td></tr><tr><td>设 VTOR</td><td>Bootloader 跳转前写 SCB-&gt;VTOR</td><td>中断跳到旧向量表或 0 地址，随机 HardFault</td><td>读 SCB-&gt;VTOR，应等于应用基址</td></tr><tr><td>配置时钟与等待周期</td><td><code>SystemInit</code>：PLL、Flash latency</td><td>超频访问 Flash 读错指令；外设波特率全错</td><td>读 RCC 寄存器与 Flash ACR；示波器测 MCO</td></tr><tr><td>调用 init_array</td><td><code>__libc_init_array</code></td><td>C++ 全局对象未构造；<code>__attribute__((constructor))</code> 不执行</td><td>在构造器里翻转 GPIO，看是否在 main 前发生</td></tr><tr><td>main 不返回</td><td>末尾 <code>b .</code> 或进 <code>_exit</code></td><td>main 返回后跳到随机地址，表现为跑飞</td><td>反汇编看 main 调用点之后是否有死循环</td></tr></tbody></table></div><h2 id="六、-attribute-section-与-gc-sections" tabindex="-1">六、<code>__attribute__((section))</code> 与 <code>--gc-sections</code> <a class="header-anchor" href="#六、-attribute-section-与-gc-sections" aria-label="Permalink to &quot;六、\`__attribute__((section))\` 与 \`--gc-sections\`&quot;">​</a></h2><p><code>__attribute__((section(&quot;name&quot;)))</code> 让编译器把变量或函数放进指定段， 链接脚本再用 <code>KEEP</code> 或普通通配符把它摆到目标地址。它在嵌入式里有四类正当用途： 把 DMA 缓冲放到特定 RAM 区并按 cache line 对齐、把标定数据放到独立 Flash 扇区、 把高频函数放进 ITCM、把跨复位保留的数据放进 <code>.noinit</code>。 写法与配套的链接脚本必须成对出现，否则轻则段被丢弃，重则写 Flash 触发 fault。 </p><pre><code>/* 1. DMA 接收缓冲：必须 32 字节对齐（Cortex-M7 的 cache line） */
__attribute__((section(&quot;.dma_rx&quot;), aligned(32)))
static uint8_t rx_buf[1024];

/* 2. 标定表：只读、必须保留、单独占一个 Flash 扇区 */
__attribute__((used, section(&quot;.calib&quot;)))
const calib_t g_calib = { .gain = 1024, .offset = -7 };

/* 3. 跨复位保留：不初始化、不进入 .bss 清零范围 */
__attribute__((section(&quot;.noinit&quot;)))
static boot_reason_t g_last_boot;

/* 对应链接脚本片段 */
  .dma_rx (NOLOAD) : { KEEP(*(.dma_rx)) . = ALIGN(32); } &gt; RAM
  .calib           : { KEEP(*(.calib))   . = ALIGN(4);  } &gt; FLASH
  .noinit (NOLOAD) : { KEEP(*(.noinit))  }               &gt; RAM</code></pre><p> 三个坑必须提前说清楚。第一，<code>aligned(32)</code> 只保证编译器生成的符号按 32 字节对齐， 但链接脚本里这个输出段本身也要对齐，否则段的起始地址可能不满足要求——要用 <code>. = ALIGN(32)</code> 或给输出段加对齐。第二，放进 <code>&gt; FLASH</code> 的段是只读的， 运行期用普通指针写它会触发总线 fault；需要运行的写缓冲只能放 RAM。第三， <code>__attribute__((used))</code> 只阻止“编译器级”删除（未引用变量被优化掉）， 挡不住“链接器级”的 <code>--gc-sections</code>，后者要靠 <code>KEEP</code> 或 <code>__attribute__((retain))</code>（GCC 11 起支持，需配合 <code>-ffunction-sections/-fdata-sections</code>）。 </p><p><code>--gc-sections</code> 的机制是“可达性分析”：以入口符号、<code>KEEP</code> 段、 <code>-u</code> 强制引入的符号为根，沿着重定位引用做图遍历，未被访问到的 section 全部丢弃。 它与 <code>-ffunction-sections -fdata-sections</code> 配合才有效——没有这两个选项时， 一个 <code>.o</code> 的所有函数挤在同一个 <code>.text</code> 里，链接器无法只丢其中一个。 打开后可以加 <code>-Wl,--print-gc-sections</code> 看清单： </p><pre><code>$ arm-none-eabi-gcc ... -Wl,--gc-sections -Wl,--print-gc-sections -o app.elf
ld: Removing unused section &#39;.text.uart_debug_dump&#39; in file &#39;uart.o&#39;
ld: Removing unused section &#39;.text.modbus_raw_trace&#39; in file &#39;modbus.o&#39;
ld: Removing unused section &#39;.rodata.diag_strings&#39; in file &#39;diag.o&#39;
...
# 统计
$ arm-none-eabi-gcc ... -Wl,--gc-sections -Wl,--print-gc-sections -o app.elf 2&gt;&amp;1 \\
    | grep -c &quot;Removing unused section&quot;
37
# 相对未开启时：412,672 B → 410,830 B，节省 1,842 B（0.45%）</code></pre><p> 收益不大是常态：只有“整段完全不可达”才省得下来，而真正的大头（库函数、协议栈） 往往被至少一条路径引用。但风险不对称：<code>--gc-sections</code> 删错一个只在向量表里 出现的处理函数，代价是现场变砖。所以启用它的同时必须做三件事： 向量表与标定表写 <code>KEEP</code>；发布流程检查 map 的 <code>Discarded input sections</code> 里没有 <code>.isr_vector</code> 与关键 ISR； 用 HIL 冒烟测试触发每一个外设中断，确认没有“静默变成默认处理函数”的中断。 </p><div class="callout warn"><div class="c-ico" aria-hidden="true">!</div><div class="c-body"><span class="c-title">弱符号 + gc-sections 的组合最危险</span><p> 厂商库常把中断处理函数声明为 <code>__attribute__((weak))</code> 的空实现， 用户在自己的文件里定义同名强符号覆盖它。如果用户定义的处理函数只被向量表引用， 而向量表又因为某种原因没被保留，链接器会把用户的强符号也一起丢掉， 最终跑的是弱符号的空实现——中断照常进，但什么都不做，表现为外设“不工作但不报错”。 排查时看 map 里该符号的地址是否落在默认处理函数上，比读代码快。 </p></div></div><h2 id="七、map-文件逐段读法" tabindex="-1">七、map 文件逐段读法 <a class="header-anchor" href="#七、map-文件逐段读法" aria-label="Permalink to &quot;七、map 文件逐段读法&quot;">​</a></h2><p><code>-Wl,-Map=app.map</code> 生成的 map 是一份“链接决策日志”，信息量远大于 <code>size</code>。 它由若干段组成：Memory Configuration（区域定义）、Linker script and memory map（每个输出段与 成员 section 的地址）、Discarded input sections（被 gc 丢弃的）、Archive member included （从库里拉了哪些成员、为什么）、Allocating common symbols、Cross Reference Table（符号引用关系）。 读 map 不需要通读，按下面这个顺序看五个数字即可定位大多数问题。 </p><pre><code>Memory Configuration

Name             Origin             Length             Attributes
FLASH            0x08020000         0x000c0000         xr
RAM              0x20000000         0x00040000         xrw
*default*        0x00000000         0xffffffff

Linker script and memory map

.isr_vector     0x08020000      0x1c0
 *(.isr_vector)
 .isr_vector    0x08020000      0x1c0     startup.o

.text           0x080201c0     0x55b58
 *(.text .text.*)
 .text          0x080201c0      0x1a4     main.o
 .text.uart_write 0x08030f20     0x7c     uart.o
 .text.printf    0x0804a1c8     0x9e0    libc_nano.a(lib_a-printf.o)
 ...
 . = ALIGN(8)
                0x08075d18                . = ALIGN (8)

.rodata         0x08075d18     0xd2e8
 *(.rodata .rodata.*)
 .rodata.str1.1 0x08075d18     0x2f1    main.o

.data           0x20000000     0x1c00 load address 0x08083000
 . = ALIGN (8)
                0x20000000                _sdata = .
 *(.data .data.*)
 .data          0x20000000      0x128    main.o
 .data.g_cfg    0x20000128      0x40     cfg.o
                0x20001c00                _edata = .

.bss            0x20001c00     0x1a400
                0x20001c00                _sbss = .
 *(.bss .bss.*)
 .bss           0x20001c00      0x1f0    main.o
                0x2001c000                _ebss = .

.heap           0x2001c000     0x8000
 *(.heap)
                0x2001c000                _heap_start = .
                0x20024000                _heap_end = .
</code></pre><p> 第一看 Memory Configuration 的 Origin/Length 是否与芯片实际容量一致——脚本写 1 MB、 芯片只有 512 KB，链接不会报错，跑起来才发现后半段访问 fault。第二看 <code>.data</code> 行的 <code>load address</code>：它必须落在 FLASH 区间；若落在 <code>0x2000xxxx</code>， 说明 <code>AT&gt;</code> 漏了。第三看 <code>_estack</code> 与 <code>_ebss</code>/<code>_heap_end</code> 的差值，这就是运行时余量。第四看各段之间的对齐空洞（<code>. = ALIGN(8)</code> 之后地址跳了多少）， 段多时能解释“size 显示不大但区域溢出”。第五看 <code>Archive member included</code>， 一次 <code>printf</code> 可能拉进浮点格式化、locale、malloc 等一大串成员， 这是“只加了一行日志，固件大了 30 KB”的常见原因，量级随 newlib 版本与是否启用浮点支持而变， 以实际 map 为准。 </p><div class="table-wrap"><table class="data"><caption>表 3：map 文件条目、含义与异常信号（条件：GNU ld 2.3x/2.4x 的 -Map 输出格式）</caption><thead><tr><th>条目</th><th>含义</th><th>正常值</th><th>异常信号</th></tr></thead><tbody><tr><td>Memory Configuration</td><td>链接脚本声明的区域</td><td>Origin/Length 与芯片手册一致</td><td>容量写大、漏写 <code>!rx</code> 属性</td></tr><tr><td>load address</td><td>该段的 LMA</td><td><code>.data</code> 的 LMA 在 FLASH 内</td><td>LMA 落在 RAM &gt; <code>AT&gt;</code> 写错</td></tr><tr><td>ALIGN 行</td><td>段间对齐填充</td><td>每处 0–31 字节</td><td>出现 4 KB 级空洞，段属性/对齐配置异常</td></tr><tr><td>Discarded input sections</td><td>被 gc 丢弃的段</td><td>调试打印、诊断字符串</td><td>出现 <code>.isr_vector</code>、<code>.calib</code>、ISR 名</td></tr><tr><td>Archive member included</td><td>从静态库拉入的成员</td><td>必要的 libc 成员</td><td>单个 <code>printf</code> 拉入数十 KB</td></tr><tr><td>Cross Reference Table</td><td>谁引用了谁</td><td>引用关系符合预期</td><td>某模块被意外整包引用（如日志宏）</td></tr><tr><td>符号地址</td><td><code>_sdata/_ebss/_estack</code> 等</td><td>成对、相邻、区间正确</td><td>符号为 0 或相差 4 字节以内</td></tr></tbody></table></div><p> map 与 <code>size</code> 的关系要理清：<code>size</code> 的 <code>text</code> 列通常等于 <code>.isr_vector + .text + .rodata</code>（可执行与只读分配段之和），<code>data</code> 列是 <code>.data</code>，<code>bss</code> 列是 <code>.bss</code>。Flash 占用是 <code>text + data</code>（<code>.data</code> 的初值副本也要烧进 Flash）， RAM 静态占用是 <code>data + bss</code>。本例： </p><pre><code>Flash 占用 = 0x1C0 + 0x55B58 + 0xD2E8 + 0x1C00 = 0x64C00 = 412,672 B
  区域容量 768 KiB = 786,432 B
  使用率 412,672 / 786,432 = 52.5%（余量 373,760 B）

RAM 静态占用 = .data 0x1C00 + .bss 0x1A400 = 0x1C000 = 114,688 B
  区域容量 256 KiB = 262,144 B
  静态使用率 43.75%；加 heap 32 KB、stack 16 KB 后 62.5%
  运行时余量 = 0x2003C000 - 0x20024000 = 0x18000 = 98,304 B（37.5%）

判定：Flash 余量充足；RAM 静态占用偏高，且 .bss 占 107,520 B，
      优先审查大数组与协议缓冲，而不是继续加日志。</code></pre><h2 id="八、常见链接错误与排查顺序" tabindex="-1">八、常见链接错误与排查顺序 <a class="header-anchor" href="#八、常见链接错误与排查顺序" aria-label="Permalink to &quot;八、常见链接错误与排查顺序&quot;">​</a></h2><p> 链接阶段的报错文本大多很具体，难的是“链接成功但跑不起来”。下表把两类问题放在一起， 按“报错/现象 → 根因 → 定位命令 → 修法”排列，顺序基本就是排查顺序： 先看链接器说了什么，再看 map 里的地址，最后才怀疑 C 代码。 </p><div class="table-wrap"><table class="data"><caption>表 4：常见链接错误、启动失败现象与排查路径（条件：arm-none-eabi-gcc + GNU ld，Cortex-M 裸机）</caption><thead><tr><th>报错 / 现象</th><th>典型根因</th><th>定位命令</th><th>修法</th></tr></thead><tbody><tr><td><code>undefined reference to &#39;SystemInit&#39;</code></td><td>启动文件引用了未加入工程的符号；链接顺序把启动对象放在库之后</td><td><code>nm</code> 查符号是否存在；看链接命令行顺序</td><td>补实现或补 <code>-u</code>；把 <code>.o</code> 放在库之前</td></tr><tr><td><code>multiple definition of &#39;g_tick&#39;</code></td><td>头文件里定义变量；<code>-fno-common</code> 下两个编译单元重复定义</td><td>在头文件搜变量定义；<code>nm</code> 看两个 <code>.o</code> 都有 <code>D g_tick</code></td><td>头文件只放 <code>extern</code>，定义放一个 <code>.c</code></td></tr><tr><td><code>region &#39;FLASH&#39; overflowed by 1840 bytes</code></td><td>代码/常量超出分区；对齐空洞或库成员被拉入</td><td>看 map 的总量与最大增长段；<code>--print-memory-usage</code></td><td>裁剪库、开 <code>-Os</code>/LTO、调整分区或换型号</td></tr><tr><td><code>relocation truncated to fit: R_ARM_THM_CALL</code></td><td>调用距离超过 ±16 MB；代码被拆到相距很远的执行域</td><td><code>readelf -S</code> 看两个段的地址差</td><td>缩短距离、改链接布局、用 veneer/长调用</td></tr><tr><td>链接通过但上电即 HardFault</td><td>向量表不在区首、未被 KEEP、或起始 MSP 非法</td><td><code>objdump -h</code> 看 <code>.isr_vector</code> 的 VMA；<code>nm</code> 看 <code>_estack</code></td><td>修脚本顺序、加 <code>KEEP</code>、加 <code>ASSERT</code></td></tr><tr><td>链接通过但全局变量初值随机</td><td><code>.data</code> 的 LMA 错、启动未拷贝、<code>_sidata</code> 定义成 <code>ADDR</code></td><td><code>objdump -h</code> 看 LMA；反汇编 <code>Reset_Handler</code></td><td>补 <code>AT&gt;</code>；<code>_sidata = LOADADDR(.data)</code></td></tr><tr><td>某外设中断进默认处理函数</td><td>ISR 被 gc 回收；弱符号空实现遮蔽了强符号</td><td>map 的 Discarded 段；<code>nm</code> 看符号地址是否等于 <code>Default_Handler</code></td><td>向量表 <code>KEEP</code>；显式引用 ISR；检查链接顺序</td></tr><tr><td><code>.bin</code> 烧进去跑飞，<code>.hex</code> 正常</td><td>烧录偏移错；段间空洞未填；<code>.bin</code> 起点不是向量表</td><td>比对 <code>.bin</code> 大小与 <code>size</code>；<code>xxd</code> 看前 8 字节是否为 SP/入口</td><td>固定烧录基址；显式 <code>--gap-fill</code>；发布产物带地址清单</td></tr></tbody></table></div><p> 排查启动类问题时，顺序建议固定为“三看一测”：看 <code>objdump -h</code> 的 VMA/LMA、 看 map 的段首地址与 <code>load address</code>、看 <code>nm</code> 的边界符号， 最后用调试器读复位后的 MSP、VTOR 与前 8 个向量字。前三个是静态证据，最后一个是运行时证据， 两者对不上时优先相信运行时——静态链接正确但启动代码写错的情况非常常见。 </p><h2 id="九、检查清单" tabindex="-1">九、检查清单 <a class="header-anchor" href="#九、检查清单" aria-label="Permalink to &quot;九、检查清单&quot;">​</a></h2><div class="steps"><div class="step"><div class="s-title">每一级产物都留证据</div><p>发布包同时归档 <code>.elf</code>、<code>.map</code>、<code>.bin</code> 与 <code>size -A</code> 输出；没有 map 的固件不进入量产流程。</p></div><div class="step"><div class="s-title">向量表三条断言</div><p>链接脚本里断言 <code>ADDR(.isr_vector) == ORIGIN(FLASH)</code>；段用 <code>KEEP</code>；基址按 128 字节以上对齐，并与 Bootloader 的 VTOR 设置一致。</p></div><div class="step"><div class="s-title">.data 的 LMA 在 Flash</div><p><code>objdump -h</code> 检查 <code>.data</code> 的 LMA 落在 Flash 区间；<code>_sidata = LOADADDR(.data)</code>，不是 <code>ADDR</code>。</p></div><div class="step"><div class="s-title">边界符号成对且对齐</div><p><code>_sdata/_edata</code>、<code>_sbss/_ebss</code> 夹住各自段；<code>_estack</code> 等于 RAM 末地址且 8 字节对齐；启动循环长度由符号相减得到。</p></div><div class="step"><div class="s-title">启动顺序有依据</div><p>明确拷贝/清零与 <code>SystemInit</code> 的先后，并写进注释：先切时钟快但依赖等待周期配置，先拷贝慢但更保守。</p></div><div class="step"><div class="s-title">启动时间实测</div><p>用 GPIO 翻转测复位到 <code>main</code> 的时间；若超过产品响应预算，先查 <code>.bss</code> 大小与清零循环。</p></div><div class="step"><div class="s-title">gc-sections 有保留清单</div><p>向量表、标定表、noinit、仅供外部引用的符号全部 <code>KEEP</code>；每次发布检查 Discarded 段中没有 ISR 与初始化表。</p></div><div class="step"><div class="s-title">Debug 与 Release 同一脚本</div><p>只允许优化等级与调试信息不同；链接脚本分叉是“台架正常、量产变砖”的经典成因。</p></div><div class="step"><div class="s-title">专段变量有对齐与位置约束</div><p><code>__attribute__((section))</code> 的变量同时检查链接脚本对齐、NOLOAD 属性与读写属性（Flash 段不可写）。</p></div><div class="step"><div class="s-title">链接错误不靠猜</div><p>遇到 overflow 先看 map 的增长段；遇到 truncated relocation 先看两段地址差；遇到启动失败先读 MSP/VTOR。</p></div></div><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/embedded/01-foundation/memory-layout.html">存储布局与链接脚本</a>：VMA/LMA 的直觉模型、栈预算、MPU 与 SRAM 规划的完整推导。</li><li><a href="/embedded/02-mcu/startup-bootloader.html">启动与 Bootloader</a>：Flash 分区、VTOR 重定位、A/B 升级与启动失败的恢复策略。</li><li><a href="/embedded/05-modern-c/optimization-lto-size.html">优化、LTO 与代码体积</a>：本页的链接脚本与 gc-sections 如何与优化等级、LTO 配合，以及优化引入的时序 bug。</li><li><a href="/embedded/05-modern-c/testing-static-analysis.html">单元测试、静态分析与 HIL</a>：把“向量表在区首”这类不变量写进 CI 与 HIL 门禁。</li><li><a href="/embedded/01-foundation/embedded-c.html">嵌入式 C 的真实陷阱</a>：<code>volatile</code>、对齐与未定义行为如何与链接布局互相影响。</li><li><a href="/hardware/08-embedded/debug-production.html">量产调试与诊断</a>：崩溃日志、复位原因与现场取证工具链。</li></ul><div class="sources"><ol><li>Arm（A）：《Armv7-M Architecture Reference Manual》异常模型、向量表与 VTOR 章节；MSP 初始值、异常压栈对齐与优先级位宽以所用内核版本为准。</li><li>GNU Binutils（A）：ld 手册中 MEMORY、SECTIONS、AT、LOADADDR、KEEP、ASSERT、PROVIDE 的语义；<code>-Map</code>、<code>--print-gc-sections</code>、<code>--print-memory-usage</code> 的行为。</li><li>GCC（A）：<code>-ffunction-sections</code>、<code>-fdata-sections</code>、<code>section</code>/<code>used</code>/<code>aligned</code>/<code>retain</code> 属性，以及 <code>-Wl,--gc-sections</code> 的配合要求；选项语义随 GCC 版本略有差异。</li><li>ELF 规范（A）：System V ABI 与 ELF32 目标文件格式，section、符号表、REL 重定位条目的定义。</li><li>CMSIS-Core 与芯片厂商启动模板（B）：向量表命名、启动文件常见结构与 SystemInit 约定；不同厂商顺序不同，需以工程实际模板为准。</li><li>工程实测（C/D）：文中 412,672 B 固件、<code>0x64C00</code> Flash 占用、启动 11.4 ms 与 0.13 ms、HEX 体积 2.81 倍均为某 Cortex-M7 项目实测与估算，测试条件已写明，换芯片/工具链版本后需重测。</li></ol></div>`,28)])])}const _=c(i,[["render",s]]);export{m as __pageData,_ as default};
