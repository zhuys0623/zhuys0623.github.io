import{_ as o,o as e,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const F=JSON.parse('{"title":"Zynq UltraScale+ MPSoC 启动链实战：FSBL、ATF、U-Boot 与 PL 加载","description":"沿着 BootROM → FSBL → PMUFW → ATF → U-Boot → Linux 的链逐段讲镜像、分区、PL 比特流加载与启动失败定位；附可运行的启动日志分诊与 QSPI 加载时间算例。","frontmatter":{"title":"Zynq UltraScale+ MPSoC 启动链实战：FSBL、ATF、U-Boot 与 PL 加载","description":"沿着 BootROM → FSBL → PMUFW → ATF → U-Boot → Linux 的链逐段讲镜像、分区、PL 比特流加载与启动失败定位；附可运行的启动日志分诊与 QSPI 加载时间算例。","outline":[2,3]},"headers":[],"relativePath":"fpga/03-xilinx/zynq-mpsoc-boot-chain.md","filePath":"fpga/03-xilinx/zynq-mpsoc-boot-chain.md","lastUpdated":1798114082000}'),a={name:"fpga/03-xilinx/zynq-mpsoc-boot-chain.md"};function i(r,t,s,l,B,u){return e(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">FPGA · 03 Xilinx · Zynq UltraScale+</div><h1>Zynq UltraScale+ MPSoC 启动链实战：FSBL、ATF、U-Boot 与 PL 加载</h1><p class="doc-lead"> Zynq UltraScale+ 的启动链比看起来长：BootROM 只认镜像结构，FSBL 负责 DDR、PMUFW、ATF、U-Boot 与 PL，ATF 再把世界交给 U-Boot 和 Linux；任何一段的分区属性或异常级别写错，都可能只留下 FSBL 几行打印。本文按启动阶段拆镜像与 BIF 配置，给出能照着用的 bootgen 命令、日志分诊 Demo 与失败定位顺序。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-XLN-BOOT</span><span class="chip">维度：启动、镜像与板级调试</span><span class="chip">适用：Zynq UltraScale+ MPSoC（A53 / PL）</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-jtag-能跑-qspi-冷启动停在-fsbl-最后一行" tabindex="-1">工程现场：JTAG 能跑，QSPI 冷启动停在 FSBL 最后一行 <a class="header-anchor" href="#工程现场-jtag-能跑-qspi-冷启动停在-fsbl-最后一行" aria-label="Permalink to &quot;工程现场：JTAG 能跑，QSPI 冷启动停在 FSBL 最后一行&quot;">​</a></h2><p> 一块 Zynq UltraScale+ 板卡在 JTAG 下用 Vitis 下载 FSBL、ATF、U-Boot 与 bitstream，串口一路走到 Linux 登录提示，于是团队认为“启动链已经通了”。烧写 BOOT.BIN 到 QSPI 后，冷启动只打印 FSBL 版本与 <code>Handoff to ATF</code>，随后再无输出。反复重启偶尔能进 U-Boot，但换回旧版小 bitstream 又稳定。 </p><p> “JTAG 能跑”验证的是调试器手工加载镜像的能力，不是 BootROM 读启动介质、FSBL 解析分区、ATF 接管异常级别、U-Boot 装载内核这条链。JTAG 绕过了启动介质容量、镜像分区属性、安全启动验签与启动时序；这些恰恰是量产板最常出问题的地方。定位启动故障，首先要做的是把“卡在哪一阶段”说准，而不是先怀疑内核或驱动。 </p><div class="callout key"><div class="callout-title">启动链是一份逐段交接的合同</div><p> 每个阶段只对“上一阶段交过来的镜像与状态”负责：BootROM 信任 boot header 与分区表；FSBL 按 BIF 把镜像放到目标位置并配置 DDR；ATF 依赖 PMUFW 与正确的 EL3 入口；U-Boot 依赖 ATF 交出的异常级别与内存视图。任何一段的镜像缺失或属性错误，症状通常都延迟到下一段才出现。 </p></div><h2 id="启动链的六个阶段-谁加载谁、失败时看什么" tabindex="-1">启动链的六个阶段：谁加载谁、失败时看什么 <a class="header-anchor" href="#启动链的六个阶段-谁加载谁、失败时看什么" aria-label="Permalink to &quot;启动链的六个阶段：谁加载谁、失败时看什么&quot;">​</a></h2><p> Zynq UltraScale+ 的典型启动顺序是 BootROM → FSBL → PMUFW / ATF → U-Boot → Linux，PL 比特流通常由 FSBL 在交接前配置，也可以改由 U-Boot 或 Linux 在运行时加载。PMUFW 运行在平台管理单元（PMU）上，负责电源、时钟与复位管理；ATF 的 BL31 运行在 A53 的 EL3，提供 PSCI 与安全监控；U-Boot 与 Linux 依次运行在较低异常级别。 </p><p> 串口日志是分诊的第一手证据，但要注意 BootROM 本身通常不向 PS 串口打印。实际日志往往从 FSBL 的第一行开始；为了在 Demo 里表达“启动模式”，示例脚本把启动模式引脚整理成一行 BootROM 标记，并不代表真实串口输出。真正的 BootROM 失败往往表现为“连 FSBL 第一行都没有”，这时应查启动模式引脚、启动介质、boot header 与熔丝/安全启动状态，而不是盯着内核。 </p><div class="table-wrap"><table class="data"><caption>表 1 · Zynq UltraScale+ 启动阶段与失败信号（适用：QSPI/SD/eMMC 冷启动）</caption><thead><tr><th>阶段</th><th>运行位置</th><th>主要职责</th><th>典型镜像</th><th>失败信号</th></tr></thead><tbody><tr><td>BootROM</td><td>片上 ROM</td><td>读启动模式、解析 boot header、加载并校验 FSBL</td><td>BOOT.BIN 中的 FSBL 分区</td><td>无任何串口输出；启动模式或镜像格式不对</td></tr><tr><td>FSBL</td><td>A53，EL3</td><td>初始化 DDR/时钟，加载 PMUFW、ATF、U-Boot、PL，交接</td><td><code>zynqmp_fsbl.elf</code></td><td>打印到一半停止；某分区加载失败</td></tr><tr><td>PMUFW</td><td>PMU</td><td>电源域、时钟、复位与启动状态管理</td><td><code>pmufw.elf</code></td><td>ATF 或 U-Boot 在电源/时钟初始化处停住</td></tr><tr><td>ATF（BL31）</td><td>A53，EL3</td><td>PSCI 服务、安全监控、异常级别切换</td><td><code>bl31.elf</code></td><td>BL31 版本行后无输出；U-Boot 不出现</td></tr><tr><td>U-Boot</td><td>A53，EL2</td><td>加载内核、设备树、rootfs，传递 bootargs</td><td><code>u-boot.elf</code></td><td>停在 U-Boot 提示符或找不到镜像</td></tr><tr><td>Linux</td><td>A53，EL1</td><td>内核启动、挂载 rootfs、拉起用户空间</td><td><code>Image</code>、DTB、rootfs</td><td>VFS 挂载失败、Kernel panic</td></tr><tr><td>PL 配置</td><td>PL</td><td>加载比特流并启动可编程逻辑</td><td><code>*.bit</code>（经 bootgen 打包）</td><td>FSBL/U-Boot 报 bitstream 加载失败，或 PL 无响应</td></tr></tbody></table></div><h2 id="boot-bin-与-bif-镜像不是把-elf-压进一个文件" tabindex="-1">BOOT.BIN 与 BIF：镜像不是把 ELF 压进一个文件 <a class="header-anchor" href="#boot-bin-与-bif-镜像不是把-elf-压进一个文件" aria-label="Permalink to &quot;BOOT.BIN 与 BIF：镜像不是把 ELF 压进一个文件&quot;">​</a></h2><p> ZynqMP 的 BOOT.BIN 由 bootgen 按 BIF（Boot Image Format）描述文件生成：每个输入镜像对应一个分区，分区属性告诉加载者“这个 ELF 放到哪个 CPU、以什么异常级别执行、是否是 PL 比特流”。这些属性不是注释，而是 boot header 与分区头的一部分；BootROM 和 FSBL 依赖它们决定加载地址、入口与安全属性。BIF 写错，镜像再对也跑不起来。 </p><p> 一个典型的 ZynqMP BIF 如下（属性名称与写法以所用 Vitis/Bootgen 版本的文档为准）。FSBL 必须作为 bootloader 分区排在最前；PMUFW 的目标是 PMU；ATF 标 EL3 且带 trustzone；U-Boot 标 EL2；bitstream 走 <code>destination_device=pl</code>。若启用了安全启动，还需要加入认证与加密参数，并保证密钥材料与熔丝配置一致。 </p><pre><code>// boot.bif —— Zynq UltraScale+ 典型分区描述（示意，属性以所用 Bootgen 版本为准）
the_ROM_image:
{
  [fsbl_config] a53_x64
  [bootloader, destination_cpu = a53-0] zynqmp_fsbl.elf
  [destination_cpu = pmu] pmufw.elf
  [destination_cpu = a53-0, exception_level = el-3, trustzone] bl31.elf
  [destination_cpu = a53-0, exception_level = el-2] u-boot.elf
  [destination_device = pl] system.bit
}</code></pre><pre><code># 生成 BOOT.BIN（示意；-w on 允许覆盖已有输出）
bootgen -arch zynqmp -image boot.bif -o BOOT.BIN -w on

# 安全启动时还需在 BIF 中加入认证/加密参数并配置密钥；
# 具体属性与密钥格式以所用版本 Bootgen 文档和 -help 为准。</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · BIF /分区属性与常见配置错误</caption><thead><tr><th>属性或分区</th><th>典型写法</th><th>作用</th><th>常见错误与后果</th></tr></thead><tbody><tr><td>FSBL / bootloader</td><td><code>[bootloader, destination_cpu = a53-0]</code></td><td>声明首个由 BootROM 加载的镜像</td><td>镜像顺序错、cpu 写错；BootROM 不认或加载到错误核</td></tr><tr><td>PMUFW</td><td><code>[destination_cpu = pmu]</code></td><td>把 PMU 固件放进 PMU 分区</td><td>漏写或放错；ATF/U-Boot 在电源管理调用处停住</td></tr><tr><td>ATF（BL31）</td><td><code>exception_level = el-3, trustzone</code></td><td>在 EL3 建立安全监控与 PSCI</td><td>漏 <code>trustzone</code> 或错标 EL2；交接后无输出或异常</td></tr><tr><td>U-Boot</td><td><code>exception_level = el-2</code></td><td>作为 BL33 在 EL2 运行</td><td>标成 EL3 与 ATF 冲突；入口级别错导致挂死</td></tr><tr><td>PL 比特流</td><td><code>[destination_device = pl]</code></td><td>由 FSBL 配置 PL</td><td>漏标被当 CPU 镜像；bit 与器件/封装不匹配；分区越界</td></tr><tr><td>认证参数</td><td><code>[auth_params]</code> 等</td><td>安全启动验签</td><td>密钥/PPK 与熔丝不一致；旧签名镜像换 key 后无法启动</td></tr><tr><td>偏移 / 对齐</td><td>由 Bootgen 生成，可按需指定</td><td>决定分区在镜像中的位置</td><td>手改偏移导致覆盖；启动介质分区起点与镜像不一致</td></tr></tbody></table></div><h2 id="pl-比特流加载-fsbl-打包-还是运行时加载" tabindex="-1">PL 比特流加载：FSBL 打包，还是运行时加载 <a class="header-anchor" href="#pl-比特流加载-fsbl-打包-还是运行时加载" aria-label="Permalink to &quot;PL 比特流加载：FSBL 打包，还是运行时加载&quot;">​</a></h2><p> 把 bitstream 放进 BOOT.BIN 的好处是上电即配置，系统启动完成时 PL 已经在工作；代价是 BOOT.BIN 变大、启动变慢，且 QSPI 启动分区必须能容纳 FSBL、PMUFW、ATF、U-Boot 与 bitstream 的总和。对需要频繁升级 PL 的产品，把 bitstream 从 BOOT.BIN 拿出来，由 U-Boot 或 Linux 在运行时加载更灵活；这时要确认 PS 侧驱动在配置完成前不访问 PL 寄存器，并处理配置过程中 PL 复位带来的状态丢失。 </p><p> FSBL 加载 PL 时，若启用安全启动，bitstream 也需要认证，密钥与加密方式要和 Bootgen 选项匹配。PL 配置失败的常见原因有三类：bit 文件与器件封装不匹配、QSPI 分区容量或偏移不对导致读不完整、认证/加密配置不一致。它们都可能在 FSBL 日志里只表现为一句“bitstream load failed”，所以需要结合分区表、读回校验与 Bootgen 日志一起判断。 </p><div class="table-wrap"><table class="data"><caption>表 3 · PL 比特流的四种加载方式对比</caption><thead><tr><th>方式</th><th>时机</th><th>实现要点</th><th>适用场景</th><th>注意</th></tr></thead><tbody><tr><td>FSBL 随 BOOT.BIN 加载</td><td>冷启动、交接前</td><td>BIF 中 <code>[destination_device = pl]</code></td><td>上电即需 PL 功能的系统</td><td>BOOT.BIN 变大；安全启动需同时处理 bit 认证</td></tr><tr><td>U-Boot 加载</td><td>U-Boot 阶段</td><td>从存储读 bit 或 bin，再配置 PL</td><td>需要按版本切换 PL 功能</td><td>PS 侧驱动需等配置完成；升级流程要原子化</td></tr><tr><td>Linux 运行时加载</td><td>内核与用户空间</td><td>通过 FPGA manager / configfs 与设备树 overlay</td><td>运行时重配、多镜像切换</td><td>重配会复位 PL；驱动与时钟要重新初始化</td></tr><tr><td>JTAG 下载</td><td>调试任意时刻</td><td>工具直接下载 bitstream</td><td>Bring-up 与单模块验证</td><td>不持久、不经过启动链，不能替代冷启动验证</td></tr></tbody></table></div><h2 id="启动介质与镜像边界-qspi、sd-与-emmc-的差别" tabindex="-1">启动介质与镜像边界：QSPI、SD 与 eMMC 的差别 <a class="header-anchor" href="#启动介质与镜像边界-qspi、sd-与-emmc-的差别" aria-label="Permalink to &quot;启动介质与镜像边界：QSPI、SD 与 eMMC 的差别&quot;">​</a></h2><p> 启动模式由板上的模式引脚与启动模式寄存器决定，BootROM 在复位时采样后选择从哪个介质读取镜像。QSPI 启动通常把 BOOT.BIN 放在 flash 起始处；SD 与 eMMC 启动则从 boot 分区或文件系统读取，部分方案还需要在 eMMC 的 boot1/boot2 分区预留镜像。具体偏移与分区布局必须查 UG1085、板级参考设计和实际烧写脚本，不能凭经验套用别家的地址。 </p><p> 容量与升级策略要在项目早期定下来。QSPI 常见容量为 4 MiB、8 MiB、16 MiB，扣除 FSBL、PMUFW、ATF、U-Boot、bitstream 与安全启动签名开销后所剩不多；若采用 A/B 双镜像升级，可用空间还要再减半。一个常见错误是先用小 bitstream 跑通启动，等到功能增加、bitstream 变大后才想起分区不够，此时改分区表会牵动 bootloader、升级工具与产线烧写脚本，代价远高于早期预留。 </p><div class="table-wrap"><table class="data"><caption>表 4 · Zynq UltraScale+ 常见启动介质与镜像策略对比</caption><thead><tr><th>介质</th><th>镜像通常放哪</th><th>优点</th><th>限制</th><th>验证要点</th></tr></thead><tbody><tr><td>QSPI flash</td><td>flash 起始区域的启动分区</td><td>贴板可靠、无需插卡、启动时间可控</td><td>容量有限；升级与回退需分区规划</td><td>读回哈希、分区容量、冷启动次数</td></tr><tr><td>SD 卡</td><td>boot 分区或 FAT 文件系统</td><td>换镜像方便，适合开发与小批量</td><td>卡座与卡兼容性、触点振动、寿命</td><td>不同品牌容量卡、插拔与上电顺序</td></tr><tr><td>eMMC</td><td>boot1/boot2 或用户区 boot 分区</td><td>容量大、可双备份、适合量产</td><td>分区与烧写流程复杂；磨损与寿命评估</td><td>熔丝/分区配置、掉电升级恢复</td></tr><tr><td>JTAG</td><td>调试器直接下载到 OCM/DDR</td><td>最快迭代、绕过介质</td><td>不持久、不验证 BootROM/FSBL 读取路径</td><td>仅作为 bring-up，不替代冷启动验收</td></tr></tbody></table></div><p> 安全启动会进一步收紧边界：启用认证后，任何修改过的 FSBL、ATF、U-Boot、bitstream 或内核都要重新签名，密钥与熔丝配置必须一致；开发阶段常用的未签名镜像不能直接用于量产板。安全启动的失败往往没有明显错误日志，只能通过 BootROM 错误状态、烧写工具与验签日志定位。建议保留一条可恢复的 JTAG 或 QSPI 恢复路径，并为密钥、签名脚本与镜像哈希建立版本台账，避免“旧板换新 key 起不来”这类批量事故。 </p><h2 id="可运行-demo-启动日志分诊与-qspi-加载时间估算" tabindex="-1">可运行 Demo：启动日志分诊与 QSPI 加载时间估算 <a class="header-anchor" href="#可运行-demo-启动日志分诊与-qspi-加载时间估算" aria-label="Permalink to &quot;可运行 Demo：启动日志分诊与 QSPI 加载时间估算&quot;">​</a></h2><p> 启动失败时，第一反应常常是“抓全量日志再逐行读”。下面这个 Python 脚本把这件事变成一个可重复的分诊：按阶段标记扫描日志，报告走完的阶段、缺失阶段、PL 状态与第一条错误，再按失败位置给出下一批检查项；后半段用 QSPI 线速率估算 FSBL 与 bitstream 的理论加载时间，判断启动等待是否落在合理量级。脚本为构造演示，日志不是真实板卡抓取，阶段匹配规则需按 SDK 版本与自己的打印调整。 </p><pre><code># boot_triage.py —— ZynqMP 启动日志分诊 + QSPI 加载时间估算（构造示例）
import re

STAGES = [
    (&quot;BootROM&quot;, r&quot;BootROM|Boot mode&quot;),
    (&quot;FSBL&quot;, r&quot;Xilinx Zynq MP First Stage Boot Loader&quot;),
    (&quot;PMUFW&quot;, r&quot;PMUFW (loaded|ready)&quot;),
    (&quot;ATF&quot;, r&quot;BL31&quot;),
    (&quot;U-Boot&quot;, r&quot;U-Boot 20&quot;),
    (&quot;Linux&quot;, r&quot;Booting Linux&quot;),
]
PL_OK = r&quot;PL bitstream done|PL configuration done&quot;

LOG_OK = &quot;&quot;&quot;
[0.000] BootROM: Boot mode QSPI32
[0.018] FSBL: Xilinx Zynq MP First Stage Boot Loader
[0.110] FSBL: PMUFW loaded
[0.121] FSBL: ATF loaded
[0.240] FSBL: U-Boot loaded
[0.242] FSBL: PL bitstream load start (0x400000 bytes)
[0.410] FSBL: PL bitstream done
[0.412] FSBL: Handoff to ATF
[0.430] ATF: BL31: v2.6
[0.900] U-Boot 2022.01
[2.100] Booting Linux on physical CPU 0x0
&quot;&quot;&quot;

LOG_PL_FAIL = &quot;&quot;&quot;
[0.000] BootROM: Boot mode QSPI32
[0.018] FSBL: Xilinx Zynq MP First Stage Boot Loader
[0.110] FSBL: PMUFW loaded
[0.121] FSBL: ATF loaded
[0.240] FSBL: U-Boot loaded
[0.242] FSBL: PL bitstream load start (0x400000 bytes)
[0.243] FSBL ERROR: PL bitstream load failed (status 0x0000000C)
[0.243] FSBL: Handoff aborted
&quot;&quot;&quot;

LOG_ROOTFS_FAIL = &quot;&quot;&quot;
[0.000] BootROM: Boot mode SD1
[0.018] FSBL: Xilinx Zynq MP First Stage Boot Loader
[0.110] FSBL: PMUFW loaded
[0.121] FSBL: ATF loaded
[0.240] FSBL: U-Boot loaded
[0.430] ATF: BL31: v2.6
[0.900] U-Boot 2022.01
[2.100] Booting Linux on physical CPU 0x0
[3.100] VFS: Cannot open root device &quot;mmcblk0p2&quot; or unknown-block(0,0)
[3.100] Kernel panic - not syncing: VFS: Unable to mount root fs
&quot;&quot;&quot;

ADVICE = {
    &quot;PL&quot;: [&quot;核对 BIF 是否带 [destination_device=pl] 且 bit 文件与器件封装匹配&quot;,
           &quot;确认 BOOT.BIN 所在 QSPI 分区容量足够，bitstream 与 FSBL 合计不越界&quot;,
           &quot;若启用认证/加密，先确认 PL 镜像的密钥与 bootgen 选项一致&quot;],
    &quot;ATF&quot;: [&quot;核对 BIF 中 ATF 的 destination_cpu 与 exception_level=el-3、trustzone&quot;,
            &quot;确认 PMUFW 已随 FSBL 加载；PMU 未就绪时 ATF 会停住&quot;,
            &quot;抓 FSBL 的 Handoff 地址与 ELF 入口，确认两者一致&quot;],
    &quot;Linux&quot;: [&quot;确认 root= 与 mmcblk 分区号、initramfs 是否存在&quot;,
              &quot;检查 U-Boot bootargs 与设备树中的存储控制器节点&quot;,
              &quot;先用 JTAG 加载同一内核与 rootfs，比较是否能启动&quot;],
}


def triage(name, log):
    found = [s for s, pat in STAGES if re.search(pat, log)]
    missing = [s for s, _ in STAGES if s not in found]
    pl = &quot;OK&quot; if re.search(PL_OK, log) else (&quot;FAIL&quot; if &quot;PL bitstream&quot; in log else &quot;SKIP&quot;)
    errs = [ln.strip() for ln in log.splitlines()
            if re.search(r&quot;ERROR|FAIL|panic|Cannot open&quot;, ln, re.I)]
    if not errs and not missing:
        return f&quot;[case={name}] stages={&#39;&gt;&#39;.join(found)} | PL={pl} | verdict=BOOT_OK&quot;
    if any(&quot;bitstream&quot; in e.lower() for e in errs):
        where = &quot;PL&quot;
    elif any(&quot;VFS&quot; in e or &quot;root&quot; in e.lower() for e in errs):
        where = &quot;Linux&quot;
    elif &quot;ATF&quot; in missing:
        where = &quot;ATF&quot;
    else:
        where = found[-1] if found else &quot;BootROM&quot;
    out = [f&quot;[case={name}] stages={&#39;&gt;&#39;.join(found) or &#39;-&#39;} | PL={pl} | &quot;
           f&quot;missing={&#39;,&#39;.join(missing) or &#39;-&#39;} | verdict=FAIL@{where}&quot;]
    for e in errs[:1]:
        out.append(&quot;  first error: &quot; + e)
    for item in ADVICE.get(where, [&quot;按启动阶段顺序检查镜像与分区&quot;]):
        out.append(&quot;  next: &quot; + item)
    return &quot;\\n&quot;.join(out)


print(triage(&quot;ok&quot;, LOG_OK))
print(triage(&quot;pl_fail&quot;, LOG_PL_FAIL))
print(triage(&quot;rootfs_fail&quot;, LOG_ROOTFS_FAIL))

print(&quot;\\n-- QSPI 加载时间估算（假设 50 MHz SCLK；不含命令/寻址/DDR 初始化开销）--&quot;)
for lanes in (1, 4):
    for label, nbytes in ((&quot;FSBL 256 KiB&quot;, 256 * 1024), (&quot;bit 4 MiB&quot;, 4 * 1024 * 1024)):
        ms = nbytes * 8 / (50e6 * lanes) * 1000
        print(f&quot;QSPI x{lanes}: {label} -&gt; {ms:.1f} ms&quot;)</code></pre><p> 用 <code>python boot_triage.py</code> 运行，本机实际输出如下： </p><pre><code>[case=ok] stages=BootROM&gt;FSBL&gt;PMUFW&gt;ATF&gt;U-Boot&gt;Linux | PL=OK | verdict=BOOT_OK
[case=pl_fail] stages=BootROM&gt;FSBL&gt;PMUFW | PL=FAIL | missing=ATF,U-Boot,Linux | verdict=FAIL@PL
  first error: [0.243] FSBL ERROR: PL bitstream load failed (status 0x0000000C)
  next: 核对 BIF 是否带 [destination_device=pl] 且 bit 文件与器件封装匹配
  next: 确认 BOOT.BIN 所在 QSPI 分区容量足够，bitstream 与 FSBL 合计不越界
  next: 若启用认证/加密，先确认 PL 镜像的密钥与 bootgen 选项一致
[case=rootfs_fail] stages=BootROM&gt;FSBL&gt;PMUFW&gt;ATF&gt;U-Boot&gt;Linux | PL=SKIP | missing=- | verdict=FAIL@Linux
  first error: [3.100] VFS: Cannot open root device &quot;mmcblk0p2&quot; or unknown-block(0,0)
  next: 确认 root= 与 mmcblk 分区号、initramfs 是否存在
  next: 检查 U-Boot bootargs 与设备树中的存储控制器节点
  next: 先用 JTAG 加载同一内核与 rootfs，比较是否能启动

-- QSPI 加载时间估算（假设 50 MHz SCLK；不含命令/寻址/DDR 初始化开销）--
QSPI x1: FSBL 256 KiB -&gt; 41.9 ms
QSPI x1: bit 4 MiB -&gt; 671.1 ms
QSPI x4: FSBL 256 KiB -&gt; 10.5 ms
QSPI x4: bit 4 MiB -&gt; 167.8 ms</code></pre><p> 对分诊结果要保留一点怀疑：<code>pl_fail</code> 里 FSBL 已经打印 <code>ATF loaded</code> 与 <code>U-Boot loaded</code>，说明“镜像已读入内存”，但这不等于 ATF 与 U-Boot 已经被正确执行。因此脚本把 <code>missing=ATF,U-Boot,Linux</code> 与 <code>verdict=FAIL@PL</code> 同时列出，前者是“还没跑到的阶段”，后者是基于第一条错误的初步定位。若日志里完全没有错误行却停在半路，最可能的情况是某阶段无输出地挂住，此时应结合 JTAG 读 PC、查 PMU 状态与 DDR 初始化结果。 </p><div class="callout tip"><div class="callout-title">时间预算怎么用</div><p> 在 50 MHz、x4 模式下，4 MiB bitstream 理论加载约 167.8 ms，加上 FSBL 约 10.5 ms，启动到 ATF 在数百毫秒量级属正常；若串口在 FSBL 前停十秒以上，先怀疑启动介质与读回，而不是内核。实际 QSPI 时钟、命令开销、DDR 初始化与安全验签都会增加时间，表中数字只用于量级判断。 </p></div><p> 接到真实板卡时，把串口以 115200 8N1 采集到文件，最好带主机时间戳；脚本只依赖文本标记，换 SDK 版本后要先核对 FSBL/ATF 的打印关键词。若某些阶段没有日志（例如 PMUFW 静默启动），不能把“没有打印”当作“没有运行”：应把该阶段从缺失判定中移除，改用 JTAG 读寄存器、PMU 状态或外设响应来证明。分诊脚本的定位只是缩小范围，不能替代对镜像与分区的逐项核对。 </p><p> 同样的方法也适用于升级与回退测试：准备“旧版可启动镜像、新版镜像、故意缺 PMUFW 的镜像”三组 BOOT.BIN，分别冷启动并保存日志，确认分诊脚本能把它们分到不同位置；再对每次升级做掉电注入，确认回退镜像仍能启动。这样启动链的验证就从“某次碰巧起来了”变成一组可重复、有预期输出的实验。 </p><h2 id="失效反例-换大-bitstream-后冷启动失败-jtag-却一切正常" tabindex="-1">失效反例：换大 bitstream 后冷启动失败，JTAG 却一切正常 <a class="header-anchor" href="#失效反例-换大-bitstream-后冷启动失败-jtag-却一切正常" aria-label="Permalink to &quot;失效反例：换大 bitstream 后冷启动失败，JTAG 却一切正常&quot;">​</a></h2><p><strong>现象：</strong>旧版 bitstream 约 2.5 MiB，QSPI 冷启动正常；换成 3.8 MiB 的新 bitstream 后，冷启动停在 FSBL 的 <code>PL bitstream load failed</code>，偶尔能走到 ATF。JTAG 下载同样的 FSBL、ATF、U-Boot 与新 bitstream 则完全正常。 </p><p><strong>根因：</strong>QSPI 中划给启动镜像的区域只有 4 MiB。FSBL、PMUFW、ATF、U-Boot 合计约 1.4 MiB，加上 3.8 MiB bitstream 后总大小约 5.2 MiB，超出分区上限；Bootgen 可以生成超过 4 MiB 的 BOOT.BIN，但烧写时超出部分被截断或覆盖，FSBL 读到的 bitstream 不完整。JTAG 不经过 QSPI 分区，所有镜像由调试器直接写入 DDR/OCM，所以表现正常。 </p><p><strong>验证：</strong>把 BOOT.BIN 的生成大小与分区表对照；从 QSPI 读回启动区域，计算哈希与本地 BOOT.BIN 对比；在 FSBL 日志里核对 <code>PL bitstream load start</code> 之后是否读满预期长度；再看 Bootgen 生成日志中的分区偏移与总长度。三项证据同时指向“镜像越界/被截断”。 </p><p><strong>对策：</strong>扩大启动分区，或把 bitstream 移出 BOOT.BIN、改由 U-Boot/Linux 从 eMMC 加载；在构建脚本里加入“BOOT.BIN 大小 + 分区上限”的自动检查，超限即构建失败；维护一张启动介质分区表，标注每个分区的偏移、大小与用途。还要把“JTAG 下载通过”与“QSPI/SD 冷启动通过”列为两条独立验收项，任何只做了 JTAG 的版本不允许进入试产。板级自动验收与上电测试流程见 <a href="/fpga/06-verification/fpga-board-automation.html">FPGA 板级自动化测试</a>，启动镜像的约束与多镜像方案见 <a href="/fpga/01-foundation/fpga-configuration-boot.html">FPGA 配置与启动</a>。 </p><h2 id="启动失败定位顺序" tabindex="-1">启动失败定位顺序 <a class="header-anchor" href="#启动失败定位顺序" aria-label="Permalink to &quot;启动失败定位顺序&quot;">​</a></h2><ol class="steps"><li><b>先看有没有 FSBL 第一行：</b>没有就查启动模式引脚、启动介质、BOOT.BIN 是否烧在正确偏移、boot header 是否有效、安全启动熔丝状态。</li><li><b>有 FSBL 再定位最后一行：</b>在 <code>PL bitstream load</code> 前停，查分区容量与 bit 文件；在 <code>Handoff to ATF</code> 后停，查 ATF 入口、异常级别与 PMUFW。</li><li><b>核对 BIF 与分区属性：</b>FSBL 分区在前，PMUFW 指向 PMU，ATF 标 EL3 且 trustzone，U-Boot 标 EL2，bitstream 标 PL。</li><li><b>算 BOOT.BIN 总大小与分区上限：</b>FSBL、PMUFW、ATF、U-Boot、bitstream 及对齐开销相加，留出升级余量；超限就不要烧。</li><li><b>读回校验：</b>从 QSPI/SD 读回启动区域，与 BOOT.BIN 做哈希对比；不一致说明烧写或分区问题，不要继续调软件。</li><li><b>用 JTAG 分区段验证：</b>分别停在 FSBL、ATF、U-Boot，读 PC 与关键寄存器，确认是哪个镜像没有执行；不要一次加载全部。</li><li><b>检查安全启动：</b>认证/加密镜像是否用对应密钥签名；换 key、换 bitstream 后是否重新签名；熔丝与 BIF 是否一致。</li><li><b>准备回退镜像：</b>保留上一版可启动 BOOT.BIN 与分区表，升级失败时可恢复；记录每次变更的版本与哈希。</li></ol><p> 相关阅读：Zynq PS/PL 协同与地址映射见 <a href="/fpga/03-xilinx/zynq-ps-pl.html">Zynq PS 与 PL 协同</a>；Vivado 流程与镜像生成见 <a href="/fpga/03-xilinx/vivado-flow.html">Vivado 流程</a>；PL 配置与板级启动细节见 <a href="/fpga/06-verification/board-bringup-config.html">板级 Bring-up 与配置</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>Zynq UltraScale+ Device Technical Reference Manual</em> (UG1085)</strong>：启动流程、BootROM、FSBL、PMUFW 与配置机制的权威说明；以所用版本为准。</li><li><strong>[A] AMD/Xilinx, <em>Zynq UltraScale+ MPSoC Software Developer Guide</em> (UG1137)</strong>：启动镜像、BIF、Bootgen 与 FSBL 构建流程；分区属性以对应 Vitis 版本文档为准。</li><li><strong>[A] AMD/Xilinx, <em>Vitis Unified Software Platform Documentation: Bootgen User Guide</em> (UG1283)</strong>：Boot Image Format、认证与加密选项、bootgen 命令行用法。</li><li><strong>[A] Arm, <em>Trusted Firmware-A (TF-A) Documentation</em> 与 AMD/Xilinx 的 TF-A 移植说明</strong>：BL31/EL3 启动、PSCI 与交接流程；版本与配置以所用分支为准。</li><li><strong>[A] AMD/Xilinx, <em>Zynq UltraScale+ MPSoC: Embedded Design Tutorial</em> (UG1209) 与 <em>Vitis 平台构建文档</em></strong>：FSBL、PMUFW、ATF、U-Boot 的生成与镜像打包操作。</li><li><strong>[B] U-Boot 官方文档（<em>U-Boot Documentation</em>）</strong>：<code>bootargs</code>、<code>root=</code>、设备树与 U-Boot 阶段加载流程；具体命令以版本为准。</li><li><strong>[C] 工程经验与构造算例</strong>：开篇与反例中的启动日志、分区大小、QSPI 时间均为教学构造；时间数值按 50 MHz、x1/x4 线速率由脚本估算，不含命令/DDR/验签开销，不代表任何具体板卡实测。</li></ul><p> 截至 2026-12，Zynq UltraScale+ 的启动细节、Bootgen 属性与安全启动选项随 Vivado/Vitis 版本和器件系列变化；本文的 BIF 示例、日志匹配规则与分区数字均为构造，须以 AMD 官方文档、所用版本 Bootgen 的 <code>-help</code> 及板卡原理图/分区表复核。文中 Python 分诊脚本与 QSPI 估算已在本机运行；BIF 与 Bootgen 命令未在本机执行（本机无 Vitis 工具链）。 </p>`,44)])])}const L=o(a,[["render",i]]);export{F as __pageData,L as default};
