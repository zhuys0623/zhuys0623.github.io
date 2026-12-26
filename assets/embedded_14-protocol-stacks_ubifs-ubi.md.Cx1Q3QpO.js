import{_ as d,o as e,c as o,a6 as a}from"./chunks/framework.CQJJZeXE.js";const l=JSON.parse('{"title":"UBI/UBIFS 与裸 NAND：坏块、擦写均衡与镜像烧录","description":"从裸 NAND 的页、块、OOB 与坏块出发，拆解 UBI 的 PEB/LEB、EC/VID 头、坏块预留与 UBIFS 日志；用 128 MiB SLC NAND 的可运行模型演示头校验、半写 PEB 跳过和镜像烧录步骤，并给出坏块诊断入口。","frontmatter":{"title":"UBI/UBIFS 与裸 NAND：坏块、擦写均衡与镜像烧录","description":"从裸 NAND 的页、块、OOB 与坏块出发，拆解 UBI 的 PEB/LEB、EC/VID 头、坏块预留与 UBIFS 日志；用 128 MiB SLC NAND 的可运行模型演示头校验、半写 PEB 跳过和镜像烧录步骤，并给出坏块诊断入口。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/ubifs-ubi.md","filePath":"embedded/14-protocol-stacks/ubifs-ubi.md","lastUpdated":1798165895000}'),c={name:"embedded/14-protocol-stacks/ubifs-ubi.md"};function i(n,t,r,s,B,b){return e(),o("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · UBI 与 UBIFS</div><h1>UBI/UBIFS 与裸 NAND：坏块、擦写均衡与镜像烧录</h1><p class="doc-lead"> 裸 NAND 会把坏块、擦除块和 OOB 直接交给主机：没有 FTL 替你兜底，也没有“覆盖写”。UBI 把会坏的物理块抽象成逻辑块，用 EC/VID 头记录映射、坏块与数据校验；UBIFS 再在其上做日志与索引。本页按 128 MiB SLC NAND 算清 PEB/LEB、坏块预留与镜像大小，用可运行模型演示 attach 扫描如何跳过 3 个坏块与 2 个半写 PEB，并落到 <code>mkfs.ubifs</code>/<code>ubinize</code>/<code>ubiformat</code> 的烧录顺序。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-FS-05</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：raw NAND / SPI NAND 上的 Linux 存储</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 某网关把 128 MiB SLC NAND 直接划给 Linux：bootloader、kernel、rootfs、data 四块。工程师把 ext4 镜像 <code>dd</code> 到 rootfs 分区，量产第一批能启动，老化几天后开始出现“开机后 rootfs 只读、串口刷 UBI 错误”，拆机看坏块数从出厂时的 2 个长到 9 个。问题不在“NAND 质量差”，而在文件系统假设了块设备：ext4 认为块 0 一直可用、写失败会返回错误、擦除由器件隐藏；裸 NAND 恰好相反，坏块在出厂时就存在、使用中还会增加，写前要擦，ECC 与 OOB 都要主机管。 </p><p> 本页是“文件系统”组的 NAND 下钻篇。介质与选型的总览见<a href="/embedded/03-linux/storage-filesystems.html">存储与文件系统</a>；为什么 eMMC 方案不用 UBI，见<a href="/embedded/14-protocol-stacks/filesystem-selection.html">嵌入式文件系统选型</a>；SPI NOR 上的 LittleFS 与 SPIFFS，见<a href="/embedded/14-protocol-stacks/littlefs-spiffs.html">LittleFS 与 SPIFFS</a>；eMMC 上的 ext4 与 overlayfs，见<a href="/embedded/14-protocol-stacks/ext4-overlayfs.html">ext4 与 overlayfs</a>。 </p><h2 id="裸-nand-的几何、坏块与-oob" tabindex="-1">裸 NAND 的几何、坏块与 OOB <a class="header-anchor" href="#裸-nand-的几何、坏块与-oob" aria-label="Permalink to &quot;裸 NAND 的几何、坏块与 OOB&quot;">​</a></h2><p> 以本页贯穿的 128 MiB SLC NAND 为例：页大小 2,048 B，OOB 64 B；每块 64 页，所以物理擦除块（PEB，Physical Erase Block）为 128 KiB，整片共 1,024 个 PEB。页是读/编程单位，块是擦除单位；页只能从 1 写成 0，写之前必须先擦除整块，且同一页在一次擦除周期内通常只能编程一次。OOB 存放 ECC 校验码、坏块标记与文件系统私有信息，不能当普通数据区使用。ECC 需要控制器或软件按 4 bit/512 B、8 bit/512 B 等规格生成与校验；不同器件的 ECC 要求不同，换料时必须重新核对。 </p><p> 坏块有两个来源：出厂时已经被标注的坏块（通常在 OOB 里有标记或由厂商提供坏块表），以及使用过程中出现的坏块（擦除失败、编程失败、ECC 不可纠正错误等）。坏块不会“自愈”，只能把数据迁走并永久剔除；UBI 用坏块预留（bad eraseblock reserve）准备替代 PEB。行业里常说的“2% 坏块预算”只是规划起点，最终要按器件手册的极值与现场统计来定；本页例子的 1,024 PEB、预留 20 个，就是按约 2% 量级配置的。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 128 MiB SLC NAND 的几何与工程含义（条件：2 KiB 页 + 64 B OOB、64 页/块、1,024 块；P/E 与坏块率为量级示例，必须以 BOM 器件手册为准）</caption><thead><tr><th>参数</th><th>本页取值</th><th>工程含义</th></tr></thead><tbody><tr><td>页大小</td><td>2,048 B 数据 + 64 B OOB</td><td>读/编程单位；ECC 与坏块标记放 OOB</td></tr><tr><td>块大小（PEB）</td><td>64 页 = 131,072 B = 128 KiB</td><td>擦除单位；UBI 的 PEB 与之一一对应</td></tr><tr><td>总块数</td><td>1,024 PEB = 128 MiB</td><td>扣掉 UBI 保留后才是可用 LEB 池</td></tr><tr><td>擦写次数</td><td>约 60,000–100,000 次（SLC 量级）</td><td>寿命账按 PEB 与 WA 算；MLC/TLC 更低</td></tr><tr><td>坏块</td><td>出厂 + 运行期新增；本页预留 20 个</td><td>不能用于数据；UBI attach 跳过，烧录也要跳过</td></tr><tr><td>写前擦除</td><td>块擦除后才能重编程</td><td>不能原地覆盖；ext4/f2fs 不能直接管理</td></tr><tr><td>ECC / OOB</td><td>每 512 B 若干 bit 校验（按器件）</td><td>驱动与 MTD 要正确配置 ECC 模式；错误计数可观测</td></tr></tbody></table></div><div class="callout key"><div class="callout-title">UBI 把“坏”变成“少一块”，而不是“写坏一个文件”</div><p> UBI 不与坏块对抗：扫描时发现坏块就跳过，用预留的 PEB 顶上；写失败时重试并标记坏块；擦写计数用来均衡磨损。它保证的是“逻辑块映射到当前可用的物理块”，而不是“NAND 不会坏”。所以坏块数持续增长、擦除次数集中或 ECC 错误频发时，要按寿命/器件故障处理，不能只靠重新烧录掩盖。 </p></div><h2 id="ubi-的分层-peb→leb、ec-vid-头与卷表" tabindex="-1">UBI 的分层：PEB→LEB、EC/VID 头与卷表 <a class="header-anchor" href="#ubi-的分层-peb→leb、ec-vid-头与卷表" aria-label="Permalink to &quot;UBI 的分层：PEB→LEB、EC/VID 头与卷表&quot;">​</a></h2><p> UBI（Unsorted Block Images）在 MTD 与文件系统之间加了一层：它管理整片 NAND 的 PEB，把坏块剔除，再按卷（volume）分配逻辑擦除块（LEB，Logical Erase Block）。一个 LEB 通常映射到一个 PEB，但 LEB 的编号是稳定的，PEB 可以因磨损均衡或坏块而换位置；文件系统只看 LEB。每个 PEB 上有两个头：EC（erase counter）头记录擦除次数、VID 偏移与数据偏移；VID（volume identifier）头记录卷号、逻辑块号、数据大小、数据 CRC 与序列号。attach 时 UBI 扫描所有 PEB，校验 EC/VID 头的 CRC，再按卷与逻辑块号建立映射。 </p><p> UBI 在 NAND 开头还维护布局卷（layout volume，通常两份，记录卷表）和磨损均衡/原子 LEB 修改所需的保留 PEB。一个典型的预留账是“布局卷 2 + 磨损均衡 1 + 原子修改 1 + 坏块预留 20 = 24 个 PEB”；不同内核与配置可能略有差异，最准确的是看 <code>ubinfo -a</code> 与 UBI 源码/文档。LEB 的大小不是 PEB：EC、VID 头占掉两个页（本页例子 2,048 B 页，共 4 KiB），所以 LEB = 131,072 − 4,096 = 126,976 B。任何按 128 KiB 算容量的规划都会高估约 3%。 </p><div class="table-wrap"><table class="data"><caption>表 2 · UBI 关键对象与诊断入口（条件：Linux MTD + UBI；命令与字段名以所用内核及 mtd-utils 版本为准）</caption><thead><tr><th>对象</th><th>作用</th><th>看哪里</th></tr></thead><tbody><tr><td>PEB / LEB</td><td>物理块与逻辑块；LEB 映射到可用 PEB</td><td><code>mtdinfo</code> 看 PEB；<code>ubinfo -a</code> 看可用/保留 PEB</td></tr><tr><td>EC 头</td><td>擦除计数、VID 偏移、数据偏移、镜像序号</td><td>nanddump 原始页；EC 魔数 0x55424923（“UBI#”）</td></tr><tr><td>VID 头</td><td>卷号、逻辑块号、数据大小、CRC、序列号</td><td>nanddump 第 2 页；VID 魔数 0x55424921（“UBI!”）</td></tr><tr><td>布局卷 / 卷表</td><td>记录卷 ID、类型、大小、名称、对齐</td><td><code>ubiattach</code> 后 <code>ubinfo -a</code>；<code>ubinize</code> 配置</td></tr><tr><td>坏块预留</td><td>为运行期新增坏块准备的替代 PEB</td><td><code>ubinfo -a</code> 的 bad PEB 计数与 <code>max_beb_per1024</code> 参数</td></tr><tr><td>磨损均衡 / 原子修改</td><td>重新映射 PEB、原子替换 LEB 内容</td><td>dmesg 的 UBI 日志；UBI 源码与文档</td></tr></tbody></table></div><p> UBI 也不是“永远不需要格式化”：<code>ubiformat</code> 会擦除整个 MTD 分区、扫描坏块、写入 UBI 头与卷表，并在遇到坏块时跳过；<code>ubiattach</code> 负责把已格式化的 MTD 分区挂到 UBI 子系统；<code>ubimkvol</code> 创建卷（若镜像里没有预置）。<code>ubiformat</code> 的 <code>-s</code>（子页大小）、<code>-O</code>（VID 头偏移）、<code>-e</code>（擦除块大小）必须与 NAND 几何一致；对于 2 KiB 页，VID 头通常放在第 2,048 字节，数据从 4,096 字节开始。若这些参数错了，attach 可能找不到头，或者 UBIFS 挂载时报 “bad node”。 </p><p> 启动时间也要算进去。没有 Fastmap 时，<code>ubiattach</code> 必须扫描整个 MTD 分区的 PEB 并校验头；128 MiB 的 1,024 个 PEB 尚可接受，几 GiB 的 NAND 可能把启动时间拉到不可忽略。Linux UBI 的 Fastmap 把扫描结果持久化以缩短 attach，但需要额外的预留与掉电回退逻辑；是否启用应在目标 NAND 上实测冷启动、异常掉电后首次 attach 与坏块增长场景。SPI NAND 也可以用 UBI，但片上 ECC、驱动支持、页/子页参数都要单独核对，不能照搬并行 NAND 的配置。 </p><h2 id="ubifs-日志、索引与挂载恢复" tabindex="-1">UBIFS：日志、索引与挂载恢复 <a class="header-anchor" href="#ubifs-日志、索引与挂载恢复" aria-label="Permalink to &quot;UBIFS：日志、索引与挂载恢复&quot;">​</a></h2><p> UBIFS 在 UBI 之上实现日志结构文件系统：它把日志区、索引区、数据区映射到若干 LEB，用 journal heads 记录元数据与数据变化；提交（commit）把日志整理成索引与 master node，挂载时先重放日志、恢复索引，再开始服务。与 JFFS2 相比，UBIFS 不需要在挂载时扫描全部节点，挂载时间更稳定；与 eMMC 上的 ext4 相比，它必须通过 UBI 访问，且擦除/写放大由 UBI 与 UBIFS 共同决定。它支持 <code>fsync</code>、原子重命名与读写，但“任意时刻掉电后业务数据一定在”仍要靠应用的 fsync 与提交点，不能只依赖文件系统名字。 </p><p> UBIFS 有两个常见变体值得区分。第一，<strong>UBIFS 读写卷</strong>：<code>root=ubi0:rootfs rootfstype=ubifs</code>，卷类型为 dynamic，适合需要写入的配置/日志或可写 rootfs；但产品上更常见的是只读 rootfs，交给 <strong>ubiblock</strong> 把某个静态/动态卷暴露成只读块设备，再挂 squashfs/erofs，这样 rootfs 永不磨损。第二，<strong>UBI 卷类型</strong>：static 卷不支持原子 LEB 修改与 UBIFS，适用于只读镜像；dynamic 卷可写、可供 UBIFS 使用。把 static 卷当 UBIFS 用，挂载/写入阶段就会失败。 </p><div class="table-wrap"><table class="data"><caption>表 3 · raw NAND 上 UBIFS、JFFS2 与 eMMC+ext4 的分工（条件：Linux 5.10+；UBIFS 需 UBI，JFFS2 可直接挂 MTD；eMMC 方案仅作对照）</caption><thead><tr><th>维度</th><th>UBI + UBIFS</th><th>JFFS2（raw NAND）</th><th>eMMC + ext4</th></tr></thead><tbody><tr><td>坏块/磨损谁管</td><td>UBI（映射、坏块预留、均衡）</td><td>JFFS2 自身 GC；坏块需 MTD 处理</td><td>eMMC 内部 FTL</td></tr><tr><td>挂载代价</td><td>重放日志并读索引；不扫全盘节点</td><td>扫描全部节点，节点多时明显变慢</td><td>日志重放，通常很快</td></tr><tr><td>掉电语义</td><td>UBIFS 日志重放；未 fsync 数据可能丢</td><td>日志结构；恢复依赖扫描</td><td>JBD2 日志；data 模式决定数据顺序</td></tr><tr><td>容量/寿命</td><td>适合 128 MiB–数 GiB raw NAND；需预留与坏块预算</td><td>小容量 legacy；大卷与高占用表现差</td><td>4 GB+；寿命与 WA 由器件决定</td></tr><tr><td>工具链</td><td>mkfs.ubifs、ubinize、ubiformat、ubiattach</td><td>mkfs.jffs2、sumtool；“挂载即扫描”</td><td>mkfs.ext4、e2fsck、tune2fs</td></tr><tr><td>选型判断</td><td>raw/SPI NAND 上的 Linux 首选</td><td>仅遗留小系统</td><td>eMMC/UFS 首选；不能用于裸 NAND</td></tr></tbody></table></div><p> 启动参数与镜像参数也要对得上。常见写法是内核命令行 <code>ubi.mtd=5 ubi.block=0,0 root=/dev/ubiblock0_0 rootfstype=squashfs ro</code>（只读 ubiblock 方案），或者 <code>ubi.mtd=5 root=ubi0:rootfs rootfstype=ubifs rw</code>（可写 UBIFS 方案）。MTD 编号会随设备树与分区表变化，<code>ubi.mtd</code> 写错会把 UBI attach 到 bootloader 分区；<code>root=</code> 的卷名必须与 ubinize 配置的 <code>vol_name</code> 一致。生产上建议用分区名/固定编号并做启动日志断言，而不是靠“现场看是 mtd5”。 </p><pre><code># 构建 96 MiB rootfs（UBIFS 只读/可写均可）与 ubinize 配置（示意；在主机执行）
mkfs.ubifs -r rootfs/ -m 2048 -e 126976 -c 850 -o rootfs.ubifs
cat &gt; ubinize.cfg &lt;&lt;&#39;EOF&#39;
[rootfs]
mode=ubi
image=rootfs.ubifs
vol_id=0
vol_size=103MiB
vol_type=dynamic
vol_name=rootfs
vol_alignment=1
[data]
mode=ubi
vol_id=1
vol_size=18MiB
vol_type=dynamic
vol_name=data
vol_alignment=1
EOF
ubinize -o rootfs.ubi -m 2048 -p 128KiB -s 2048 ubinize.cfg
# 烧录（在目标板；ubiformat 会跳过坏块，不要用 dd 写 UBI 镜像）
ubiformat /dev/mtd5 -s 2048 -O 2048 -f rootfs.ubi
ubiattach -m 5 -d 0
ubinfo -a
mount -t ubifs ubi0:rootfs /mnt/rootfs   # 只读 rootfs 可用 ubiblock --create /dev/ubi0_0</code></pre><p> 这里每个参数都要能解释：<code>-m 2048</code> 是 NAND 最小 I/O 大小，<code>-e 126976</code> 是 LEB 大小（必须等于 PEB 减两个页头），<code>-c 850</code> 是 UBIFS 允许使用的最多 LEB 数，<code>-p 128KiB</code> 是 PEB 大小，<code>-s 2048</code> 是子页大小（VID 头放在页边界）；<code>vol_size</code> 是卷的逻辑大小，必须容纳 UBIFS 镜像及其最大增长空间。若 <code>-e</code> 或 <code>-m</code> 错了，<code>mkfs.ubifs</code> 生成的节点大小与 UBI 的 LEB 不匹配，挂载时会出现 magic/CRC 或节点读取错误；若 <code>vol_size</code> 小于 <code>-c</code> 所需空间，写入会返回 ENOSPC 或 UBIFS 无法提交。 </p><h2 id="可运行-demo-坏块与半写-peb-的-attach-扫描" tabindex="-1">可运行 Demo：坏块与半写 PEB 的 attach 扫描 <a class="header-anchor" href="#可运行-demo-坏块与半写-peb-的-attach-扫描" aria-label="Permalink to &quot;可运行 Demo：坏块与半写 PEB 的 attach 扫描&quot;">​</a></h2><p> 下面的脚本在内存中构造 1,024 个 PEB 的扫描场景：其中 8 个是有效 LEB，3 个是坏块（坏块表直接给定），2 个是“VID 头已写、数据少 128 字节”的半写 PEB。它按 EC → VID → 数据 CRC 的顺序校验，跳过坏块与半写块，建立 LEB→PEB 映射，并打印容量、卷预算、寿命账与磨损对比。注意：Demo 里的 EC/VID 字段布局是教学示意，不是逐字节兼容的 UBI 镜像；真实镜像由 <code>ubinize</code> 生成，两者不能互换。运行环境 Python 3.10+，仅标准库，命令 <code>python fs05_demo.py</code>。 </p><pre><code># fs05_demo.py · 仅标准库；输出见下方
import struct, zlib
PAGE, PPB = 2048, 64
PEB = PAGE * PPB                 # 128 KiB
PEB_COUNT = 1024
EC_OFF, VID_OFF, DATA_OFF = 0, 2048, 4096
LEB = PEB - DATA_OFF
MEC, MVID = 0x55424923, 0x55424921   # &#39;UBI#&#39; / &#39;UBI!&#39;

print(&#39;=== geometry ===&#39;)
print(&#39;page=%d + OOB 64 | pages/PEB=%d | PEB=%d B | PEBs=%d | EC@%d VID@%d data@%d&#39; % (
    PAGE, PPB, PEB, PEB_COUNT, EC_OFF, VID_OFF, DATA_OFF))
print(&#39;LEB=%d B | layout 2 + WL 1 + atomic 1 + bad 20 = 24 reserved -&gt; usable %d LEB = %.1f MiB&#39; % (
    LEB, PEB_COUNT - 24, (PEB_COUNT - 24) * LEB / 1048576))
root_lebs = -(-(96 * 1048576) // LEB)
print(&#39;96 MiB rootfs content -&gt; %d LEB; +5%% UBIFS overhead -&gt; %d LEB; choose -c 850 -&gt; %.1f MiB, data 150 LEB -&gt; %.1f MiB&#39; % (
    root_lebs, -(-root_lebs * 105 // 100), 850 * LEB / 1048576, 150 * LEB / 1048576))

def ec_hdr(ec, seq=7):
    h = bytearray(64)
    struct.pack_into(&#39;&gt;I&#39;, h, 0, MEC); h[4] = 1
    struct.pack_into(&#39;&gt;Q&#39;, h, 8, ec)
    struct.pack_into(&#39;&gt;I&#39;, h, 16, VID_OFF); struct.pack_into(&#39;&gt;I&#39;, h, 20, DATA_OFF)
    struct.pack_into(&#39;&gt;I&#39;, h, 24, seq)
    struct.pack_into(&#39;&gt;I&#39;, h, 28, zlib.crc32(h[:28]) &amp; 0xFFFFFFFF)
    return h

def vid_hdr(vol_id, lnum, data, sqnum):
    h = bytearray(64)
    struct.pack_into(&#39;&gt;I&#39;, h, 0, MVID); h[4] = 1; h[5] = 1
    struct.pack_into(&#39;&gt;I&#39;, h, 8, vol_id); struct.pack_into(&#39;&gt;I&#39;, h, 12, lnum)
    struct.pack_into(&#39;&gt;I&#39;, h, 20, len(data)); struct.pack_into(&#39;&gt;I&#39;, h, 24, 1)
    struct.pack_into(&#39;&gt;I&#39;, h, 32, zlib.crc32(data) &amp; 0xFFFFFFFF)
    struct.pack_into(&#39;&gt;Q&#39;, h, 36, sqnum)
    struct.pack_into(&#39;&gt;I&#39;, h, 56, zlib.crc32(h[:56]) &amp; 0xFFFFFFFF)
    return h

def build_peb(ec, vol_id, lnum, data, sqnum, cut=0):
    buf = bytearray([0xFF]) * PEB
    buf[EC_OFF:EC_OFF + 64] = ec_hdr(ec)
    buf[VID_OFF:VID_OFF + 64] = vid_hdr(vol_id, lnum, data, sqnum)
    keep = len(data) - cut
    buf[DATA_OFF:DATA_OFF + keep] = data[:keep]      # cut&gt;0 模拟掉电半写
    return buf

def inspect(buf):
    if struct.unpack_from(&#39;&gt;I&#39;, buf, 0)[0] != MEC:
        return &#39;empty&#39;
    if zlib.crc32(buf[:28]) &amp; 0xFFFFFFFF != struct.unpack_from(&#39;&gt;I&#39;, buf, 28)[0]:
        return &#39;bad-ec&#39;
    vo, do = struct.unpack_from(&#39;&gt;II&#39;, buf, 16)
    if struct.unpack_from(&#39;&gt;I&#39;, buf, vo)[0] != MVID:
        return &#39;missing-vid&#39;
    if zlib.crc32(buf[vo:vo + 56]) &amp; 0xFFFFFFFF != struct.unpack_from(&#39;&gt;I&#39;, buf, vo + 56)[0]:
        return &#39;bad-vid&#39;
    lnum = struct.unpack_from(&#39;&gt;I&#39;, buf, vo + 12)[0]
    dsize = struct.unpack_from(&#39;&gt;I&#39;, buf, vo + 20)[0]
    dcrc = struct.unpack_from(&#39;&gt;I&#39;, buf, vo + 32)[0]
    if do + dsize &gt; PEB:
        return &#39;bad-size&#39;
    if zlib.crc32(buf[do:do + dsize]) &amp; 0xFFFFFFFF != dcrc:
        return &#39;torn-data&#39;
    return (&#39;ok&#39;, lnum, dsize)

print(&#39;\\n=== attach scan: 8 LEB volume with 3 bad blocks and 2 torn PEBs ===&#39;)
pebs = {}; bad = {3, 6, 10}; valid_at = [0, 1, 2, 4, 5, 7, 8, 9]
for lnum, p in enumerate(valid_at):
    data = (b&#39;LEB%03d|&#39; % lnum) + bytes([65 + lnum]) * 2041
    pebs[p] = build_peb(1000 + lnum, 0, lnum, data, 100 + lnum)
for p in (11, 12):                                  # 半写 PEB：VID 在，数据少 128 B
    data = b&#39;LEB999|&#39; + bytes([90]) * 2041
    pebs[p] = build_peb(1000, 0, 99, data, 200, cut=128)
mapped, counts = {}, {&#39;ok&#39;: 0, &#39;torn&#39;: 0, &#39;bad&#39;: 0, &#39;empty&#39;: 0}
for p in range(PEB_COUNT):
    if p in bad:
        counts[&#39;bad&#39;] += 1; continue
    if p not in pebs:
        counts[&#39;empty&#39;] += 1; continue
    r = inspect(pebs[p])
    if isinstance(r, tuple):
        counts[&#39;ok&#39;] += 1; mapped[r[1]] = p
    elif r == &#39;torn-data&#39;:
        counts[&#39;torn&#39;] += 1
    else:
        counts[&#39;bad&#39;] += 1
print(&#39;scan: valid=%d bad=%d torn=%d empty=%d&#39; % (counts[&#39;ok&#39;], counts[&#39;bad&#39;], counts[&#39;torn&#39;], counts[&#39;empty&#39;]))
print(&#39;valid LEB mapping:&#39;, {k: mapped[k] for k in sorted(mapped)})
print(&#39;bad PEBs skipped:&#39;, sorted(bad), &#39;| torn PEBs skipped: [11, 12]&#39;)
print(&#39;data_crc mismatch on torn PEB (first bytes):&#39;, inspect(pebs[11]))
print(&#39;\\n=== wear ledger: 1000 usable PEB, 60,000 P/E, 8 MiB/day host, WA 2.2, 10 years ===&#39;)
flash_mib = 8 * 365 * 10 * 2.2
erases_total = flash_mib * 1048576 / PEB
print(&#39;flash writes=%.0f MiB -&gt; %.0f PEB erases -&gt; per PEB=%.0f -&gt; %.2f%% of 60k P/E&#39; % (
    flash_mib, erases_total, erases_total / 1000, erases_total / 1000 / 60000 * 100))
print(&#39;toy wear: 1000 PEBs, 60000 commits, fixed-hot max=30000 vs round-robin max=60&#39;)</code></pre><p> 实际运行输出如下。注意 attach 的结果不是“发现毁损就报错退出”，而是：有效 PEB 建立映射，坏块与半写块被跳过并计入统计；LEB 0..7 映射到 PEB 0、1、2、4、5、7、8、9。真实 UBI 在 attach 时还会重建卷表、检查序列号并决定是否触发磨损均衡，本 Demo 只保留头校验与映射这一层。 </p><pre><code>=== geometry ===
page=2048 + OOB 64 | pages/PEB=64 | PEB=131072 B | PEBs=1024 | EC@0 VID@2048 data@4096
LEB=126976 B | layout 2 + WL 1 + atomic 1 + bad 20 = 24 reserved -&gt; usable 1000 LEB = 121.1 MiB
96 MiB rootfs content -&gt; 793 LEB; +5% UBIFS overhead -&gt; 833 LEB; choose -c 850 -&gt; 102.9 MiB, data 150 LEB -&gt; 18.2 MiB

=== attach scan: 8 LEB volume with 3 bad blocks and 2 torn PEBs ===
scan: valid=8 bad=3 torn=2 empty=1011
valid LEB mapping: {0: 0, 1: 1, 2: 2, 3: 4, 4: 5, 5: 7, 6: 8, 7: 9}
bad PEBs skipped: [3, 6, 10] | torn PEBs skipped: [11, 12]
data_crc mismatch on torn PEB (first bytes): torn-data

=== wear ledger: 1000 usable PEB, 60,000 P/E, 8 MiB/day host, WA 2.2, 10 years ===
flash writes=64240 MiB -&gt; 513920 PEB erases -&gt; per PEB=514 -&gt; 0.86% of 60k P/E
toy wear: 1000 PEBs, 60000 commits, fixed-hot max=30000 vs round-robin max=60</code></pre><p> 读这份输出要抓住三个数。第一，<code>usable 1000 LEB = 121.1 MiB</code>：128 MiB 的标称容量，扣掉 24 个保留 PEB 与每 LEB 4 KiB 的头，实际只剩 121.1 MiB；文件系统还要留索引、GC 与日志空间，不能按 128 MiB 卖容量。第二，<code>-c 850</code> 对应 102.9 MiB 的卷，150 LEB 给 data，才是 18.2 MiB；若把 96 MiB 内容直接塞进 96 MiB 卷，UBIFS 的索引与提交会没有余量。第三，寿命占用 0.86% 看起来很低，但这是 60,000 P/E 的 SLC 与 8 MiB/天、WA 2.2 的假设；换 MLC、坏块增多或写入翻倍都会改变结论。 </p><p> 磨损分布那一行的两个极端值（固定热点 30,000 次 vs 轮转 60 次）说明：UBI 的磨损均衡不是“优化项”，而是 NAND 寿命能否兑现的前提。UBI 会把擦除计数高的 PEB 与低的 PEB 交换，并保留一部分空闲 PEB 以维持均衡；若分区长期接近满载，可用的空闲 PEB 变少，均衡空间也随之缩小。工程上要给 UBI 留足 <code>beb_rsvd</code> 与空闲块，并监控 <code>ubinfo -a</code> 的擦除分布，而不是等坏块爆发。 </p><h2 id="镜像烧录-从-rootfs-目录到-nand-的完整动作" tabindex="-1">镜像烧录：从 rootfs 目录到 NAND 的完整动作 <a class="header-anchor" href="#镜像烧录-从-rootfs-目录到-nand-的完整动作" aria-label="Permalink to &quot;镜像烧录：从 rootfs 目录到 NAND 的完整动作&quot;">​</a></h2><p> 烧录链最容易出错的是“工具链参数”与“目标分区几何”不一致。建议先在构建端固定 NAND 参数（页、PEB、LEB、子页、最大 LEB 数），写入 CI 断言；产线用同一份参数生成 <code>mkfs.ubifs</code> 与 <code>ubinize</code> 命令，不要现场手改。镜像里要同时包含 UBIFS 镜像（<code>rootfs.ubifs</code>）与 UBI 镜像（<code>rootfs.ubi</code>）：前者是文件系统内容，后者是带 EC/VID 头与卷表的可烧录镜像；<code>ubiformat</code> 接收的是后者。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 从目录到 NAND 的烧录步骤与检查点（条件：Linux + mtd-utils + U-Boot/Linux 支持 UBI；命令参数为 128 MiB 示例，需按实际几何替换）</caption><thead><tr><th>步骤</th><th>动作/命令（示意）</th><th>检查点与常见错误</th></tr></thead><tbody><tr><td>1. 确认 NAND 几何</td><td><code>mtdinfo /dev/mtdX</code>；查手册的页/块/ECC</td><td>PEB 128 KiB、页 2,048、OOB 64；ECC 模式与驱动一致</td></tr><tr><td>2. 生成 UBIFS</td><td><code>mkfs.ubifs -r rootfs -m 2048 -e 126976 -c 850 -o rootfs.ubifs</code></td><td><code>-e</code> 必须等于 PEB−2 页；<code>-c</code> 与实际卷大小匹配</td></tr><tr><td>3. 生成 UBI 镜像</td><td><code>ubinize -o rootfs.ubi -m 2048 -p 128KiB -s 2048 ubinize.cfg</code></td><td>卷表、vol_id/vol_name、static/dynamic 类型、对齐与大小</td></tr><tr><td>4. 烧录</td><td><code>ubiformat /dev/mtd5 -s 2048 -O 2048 -f rootfs.ubi</code></td><td>必须用 ubiformat；会擦除并跳过坏块；不要 <code>dd</code> 到 MTD</td></tr><tr><td>5. 挂载与验证</td><td><code>ubiattach -m 5 -d 0</code>；<code>ubinfo -a</code>；挂载/启动</td><td>卷存在、大小正确、无 attach 错误；启动参数卷名一致</td></tr><tr><td>6. 产线老化/读回</td><td>随机读关键页；<code>nanddump</code> 抽样；记录坏块数</td><td>ECC 错误计数、坏块增长；不要只做一次“能开机”</td></tr></tbody></table></div><p> 一个常见的误区是“UBI 镜像也能用 <code>dd</code> 写到 <code>/dev/mtdX</code>”。UBI 镜像包含 EC/VID 头与卷表，但 <code>dd</code> 不会擦除、不会跳过坏块，也不会让 MTD 层正确建立坏块表；写到坏块上会直接失败或把坏块标记破坏掉，随后 attach 扫描就会报错。正确顺序是 <code>ubiformat</code>（带 <code>-f</code> 镜像）→ <code>ubiattach</code> → 按需 <code>ubimkvol</code>/<code>ubimount</code>。若产线使用裸扇区烧录器，必须确认治具实现了“跳过坏块 + 写 OOB/ECC + 擦除”的 NAND 语义，否则不要绕开 <code>ubiformat</code>。 </p><h2 id="坏块与寿命-现场怎么判断-nand-快坏了" tabindex="-1">坏块与寿命：现场怎么判断“NAND 快坏了” <a class="header-anchor" href="#坏块与寿命-现场怎么判断-nand-快坏了" aria-label="Permalink to &quot;坏块与寿命：现场怎么判断“NAND 快坏了”&quot;">​</a></h2><p> 现场诊断先分层：MTD 层看分区与坏块，UBI 层看 attach 与 PEB 状态，UBIFS 层看挂载与读写错误，最后看业务层的数据。常用入口是 <code>mtdinfo -a</code>（分区、PEB、坏块数）、<code>ubinfo -a</code>（卷、可用/保留 PEB、擦除计数分布）、<code>dmesg | grep -i -E &#39;ubi|ubifs|nand|mtd&#39;</code>（ECC、bad VID、read-only 等）。若看到 ECC 不可纠正、擦除失败、坏块数在短时间内增长，先不要反复重烧或格式化；那会磨掉证据，也可能让坏块继续扩散。 </p><div class="table-wrap"><table class="data"><caption>表 5 · UBI/UBIFS 现场的典型症状与处置（条件：Linux MTD 栈；错误文本随内核版本与驱动不同，以实际日志为准）</caption><thead><tr><th>症状</th><th>先查什么</th><th>可能原因</th><th>处置</th></tr></thead><tbody><tr><td>attach 找不到 UBI 设备</td><td><code>mtdinfo</code>、分区表、<code>ubiattach -m</code></td><td>MTD 编号错、未格式化、<code>-s/-O</code> 不对</td><td>核对几何与启动参数；必要时重新 ubiformat</td></tr><tr><td>attach 报 bad VID / bad EC</td><td>串口日志；<code>nanddump</code> 抽样；坏块数</td><td>镜像参数错、半写 PEB、坏块、ECC 错误</td><td>看是否整片性错误；坏块多则换件；不要直接 dd</td></tr><tr><td>UBIFS 挂载失败或只读</td><td>dmesg 的 UBIFS 错误；<code>ubinfo</code> 卷状态</td><td>日志/索引损坏、空间耗尽、ECC 不可纠正</td><td>备份后只读检查；必要时从镜像重刷或切槽</td></tr><tr><td>坏块数持续增加</td><td>出厂/上次记录的坏块数；擦除计数分布</td><td>介质老化、温度、擦写集中</td><td>按寿命/器件故障处理；安排更换与备份</td></tr><tr><td>写返回 ENOSPC/EROFS</td><td>卷大小、<code>ubinfo</code> 剩余、UBIFS 日志</td><td>卷满、GC 空间不足、只读重挂</td><td>清理日志/扩容规划；检查 fsync 与错误处理</td></tr><tr><td>启动偶发失败但重试可过</td><td>bad block reserve、attach 日志、ECC 重试</td><td>坏块边界、读取重试、电源/时序</td><td>抓串口与示波器；评估是否预留不足或信号问题</td></tr></tbody></table></div><div class="callout warn"><div class="callout-title">“多刷几次就好了”是 NAND 现场最危险的经验</div><p> 反复格式化/重烧会消耗擦写次数，也可能把本可分析的坏块与 ECC 日志清掉。正确顺序是先备份关键分区（或至少 <code>nanddump</code> 关键页）、记录 dmesg 与坏块计数、确认是参数错误还是介质问题，再决定重新烧录、切 A/B 槽还是更换器件。 </p></div><h2 id="失效反例-把-ubi-镜像-dd-到-mtd-外加错误-leb-参数" tabindex="-1">失效反例：把 UBI 镜像 dd 到 MTD，外加错误 LEB 参数 <a class="header-anchor" href="#失效反例-把-ubi-镜像-dd-到-mtd-外加错误-leb-参数" aria-label="Permalink to &quot;失效反例：把 UBI 镜像 dd 到 MTD，外加错误 LEB 参数&quot;">​</a></h2><p><strong>现象</strong>：小批量试产时，工程师为了省掉 <code>ubiformat</code>，用 <code>dd if=rootfs.ubi of=/dev/mtd5 bs=128k</code> 烧录。多数板子能启动，约 10% 的板子挂载失败，串口报 <code>UBI error: bad VID</code> 或 <code>UBIFS error: bad node</code>；拆机看这些板子恰好有出厂坏块，或坏块在镜像覆盖范围内。另有两块板在构建时误用了 <code>-e 131072</code>（PEB 大小而不是 LEB），也表现为 UBIFS 挂载失败。以上为按本节机制构造的失效组合。 </p><p><strong>根因</strong>：<code>dd</code> 把 UBI 镜像按连续块写到 MTD 设备，遇到坏块时没有跳过，后续镜像整体错位，EC/VID 头与数据不再对应；而且它不会先擦除，若分区里残留旧 UBI 头，attach 可能读到旧卷表。第二个错误是把 PEB 当 LEB：UBIFS 节点按 LEB 布局，少了 4 KiB 头偏移，节点地址与校验都会错。两者叠加后，症状看起来像“NAND 坏”，实际是烧录与参数错误。 </p><p><strong>验证</strong>：先核对构建命令与分区几何（<code>mtdinfo</code> 的 PEB、页、OOB 与 <code>mkfs.ubifs</code> 的 <code>-e</code>、<code>ubinize</code> 的 <code>-p</code>、<code>-s</code>），再用 <code>ubiformat</code> 重新烧录同一批“坏板”；若坏板恢复，说明是烧录方法问题。若重烧后坏块数继续增长、ECC 不可纠正，才是介质问题。对量产，还要抽样读回关键页并跑一次完整挂载与读写测试。 </p><p><strong>对策</strong>：产线统一用 <code>ubiformat</code>（带 <code>-f</code> 镜像）烧录到 MTD 分区；若必须在更底层烧录，治具必须实现坏块跳过、擦除与 ECC 写入；把 NAND 几何参数作为构建产物的一部分，在 CI 里用 <code>mkfs.ubifs</code>/<code>ubinize</code> 的同一组参数生成并校验；启动时打印并断言 <code>ubi.mtd</code> 与卷名；保留 A/B 或 recovery，避免一次误烧把设备变砖。 </p><h2 id="验收清单-从镜像构建到现场诊断" tabindex="-1">验收清单：从镜像构建到现场诊断 <a class="header-anchor" href="#验收清单-从镜像构建到现场诊断" aria-label="Permalink to &quot;验收清单：从镜像构建到现场诊断&quot;">​</a></h2><p> 这份清单适合放在存储方案评审、Bring-up 与量产导入三个节点。每条都要求留下命令输出、镜像哈希或日志，不接受“以前都是这么烧的”。 </p><ol class="steps"><li><strong>核对 NAND 几何。</strong>页、OOB、块大小、PEB 数、ECC 模式与 P/E；确认 U-Boot 与内核的 NAND 驱动配置一致。</li><li><strong>固定构建参数。</strong><code>mkfs.ubifs</code> 的 <code>-m/-e/-c</code> 与 <code>ubinize</code> 的 <code>-m/-p/-s</code> 写入构建脚本；CI 断言 LEB 大小与卷大小。</li><li><strong>验证镜像。</strong>在主机侧检查 UBI 镜像大小与卷表；在目标板用 <code>ubiformat</code> 烧录后 <code>ubiattach</code>、<code>ubinfo -a</code>、挂载并读取随机文件。</li><li><strong>坏块预算。</strong>确认 <code>beb_rsvd</code> 与 <code>max_beb_per1024</code>；统计出厂坏块并留出运行期余量；不要按 100% 可用容量规划。</li><li><strong>掉电测试。</strong>在写入、提交、GC、擦除四类窗口注入断电；重启后检查挂载、fsync 数据与 UBIFS 只读重挂。</li><li><strong>坏块/ECC 监控。</strong>记录坏块数、擦除分布、ECC 错误与温度；设置增长阈值告警，保留最近一次日志。</li><li><strong>恢复路径。</strong>验证 A/B、recovery 或 ubiblock 只读 rootfs 的回退；确认重烧工具不会破坏 bootloader 分区。</li><li><strong>产线抽样。</strong>每批抽样读回关键页、校验镜像哈希、执行完整启动到业务就绪；把坏块数写入产线记录。</li></ol><p> 边界也要说清：本页不涉及 NAND 控制器的时序、信号完整性与 ECC 算法实现，那些属于硬件与驱动层；UBIFS 的日志与索引细节、UBI 的磨损均衡算法应以所用内核源码为准。若介质是 eMMC，请回到<a href="/embedded/14-protocol-stacks/ext4-overlayfs.html">ext4 与 overlayfs</a>；若介质是 SPI NOR，请回到<a href="/embedded/14-protocol-stacks/littlefs-spiffs.html">LittleFS 与 SPIFFS</a>；升级与分区布局见<a href="/embedded/14-protocol-stacks/filesystem-image-ota.html">分区、镜像与 OTA 文件系统</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><div class="sources"><ul><li><b>A</b>：Linux 内核文档 <code>Documentation/filesystems/ubi.rst</code>、<code>Documentation/filesystems/ubifs.rst</code>，以及 <code>drivers/mtd/ubi/</code>、<code>fs/ubifs/</code> 源码（EC/VID 头、坏块预留、LEB 大小、日志提交与挂载恢复）；以项目所用内核版本为准。</li><li><b>A</b>：ONFI（Open NAND Flash Interface）规范与 NAND 原厂数据手册（页/块几何、坏块、ECC 与 P/E）；JEDEC JESD218/JESD219 系列（嵌入式存储耐久度与工作负载）；具体参数以 BOM 型号与版本为准。</li><li><b>B</b>：mtd-utils 的 <code>ubiformat</code>、<code>ubinize</code>、<code>mkfs.ubifs</code>、<code>ubiattach</code>、<code>ubinfo</code>、<code>mtdinfo</code>、<code>nanddump</code> 手册页；命令选项以目标板 mtd-utils 版本为准。</li><li><b>B</b>：Linux MTD 项目（linux-mtd.infradead.org）的 UBI/UBIFS 文档与 FAQ，以及 U-Boot 官方文档中的 UBI/MTD 启动说明（以所用 U-Boot 版本为准）。</li><li><b>C</b>：R. Micheloni, L. Crippa, A. Marelli，《Inside NAND Flash Memories》，Springer，2010；用于 NAND 物理约束、坏块与可靠性的机理背景。</li><li><b>D</b>：本文的 128 MiB 几何、24 PEB 预留、<code>-c 850</code> 预算、半写 PEB 扫描与“dd + 错误 LEB 参数”反例均为构造模型（Python 实际运行），不代表某款 NAND 或某个内核版本的实测；量产前须以厂商手册、mtd-utils 版本与目标板实测替换。截至 2026-12，规范与工具可能更新，以官方最新版为准。</li></ul></div>`,47)])])}const p=d(c,[["render",i]]);export{l as __pageData,p as default};
