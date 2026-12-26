import{_ as e,o,c as d,a6 as c}from"./chunks/framework.CQJJZeXE.js";const T=JSON.parse('{"title":"FAT/exFAT 实战：簇链、长文件名、缓存与 fsck","description":"拆开 FAT32 的 BPB、FAT 表、目录项与 VFAT 长文件名校验，对照 exFAT 的位图与目录项集合；用内存镜像 Demo 复现丢失簇与大小/簇链不一致，讲清缓存、fsync、簇大小和 fsck 时机。","frontmatter":{"title":"FAT/exFAT 实战：簇链、长文件名、缓存与 fsck","description":"拆开 FAT32 的 BPB、FAT 表、目录项与 VFAT 长文件名校验，对照 exFAT 的位图与目录项集合；用内存镜像 Demo 复现丢失簇与大小/簇链不一致，讲清缓存、fsync、簇大小和 fsck 时机。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/fat-exfat.md","filePath":"embedded/14-protocol-stacks/fat-exfat.md","lastUpdated":1798165895000}'),s={name:"embedded/14-protocol-stacks/fat-exfat.md"};function n(i,t,a,r,l,f){return o(),d("div",null,[...t[0]||(t[0]=[c(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · FAT 与 exFAT</div><h1>FAT/exFAT 实战：簇链、长文件名、缓存与 fsck</h1><p class="doc-lead"> FAT 是嵌入式世界里最“通用”的文件系统：bootloader 认它、Windows 认它、相机和工控机也认它。但 FAT 的通用性来自一套极其精简的分配结构，不是来自可靠性。本页从 BPB、FAT 表与目录项讲到 VFAT 长文件名校验，再对照 exFAT 的位图与目录项集合；用一段可运行的 Python 在内存里造 FAT32 镜像，复现两类掉电现场，最后把缓存、fsync、簇大小与 fsck 时机讲成可验收的动作。介质与文件系统总览见<a href="/embedded/03-linux/storage-filesystems.html">存储与文件系统</a>，选型门槛见<a href="/embedded/14-protocol-stacks/filesystem-selection.html">嵌入式文件系统选型</a>。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-FS-02</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：SD/U 盘、bootloader 与交换介质</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 工程现场最常见的求助是：“设备写 SD 卡，客户直接拔卡，文件变成 0 字节或者整个目录打不开。” 另一类是：“我们的 FAT 分区在 PC 上一切正常，但 bootloader 只认 8.3 文件名，带长文件名的固件文件读不到。” 这两个问题都不需要把 FAT 当黑盒：前者要追缓存与元数据提交顺序，后者要懂 VFAT 的短名、长名与目录项布局。本页只讲 FAT12/16/32 与 exFAT 的通用机制，不涉及 NTFS 或日志型文件系统。 </p><div class="callout key"><div class="callout-title">一句话定位</div><p> FAT32 适合“可重建或可重传、需要 PC 互操作”的数据；它没有日志、没有磨损均衡、单文件上限 4 GiB−1 B、没有权限与符号链接。exFAT 解决了 4 GiB 上限与超大卷的分配效率问题，但同样没有可依赖的日志。把 FAT/exFAT 用在可写配置或系统盘上，必须用“写完即 sync/卸载 + 版本副本 + 启动 fsck”来兜底，而不是假设文件系统会替你保住数据。 </p></div><h2 id="先把-fat-当成-分配表-而不是文件系统" tabindex="-1">先把 FAT 当成“分配表”，而不是文件系统 <a class="header-anchor" href="#先把-fat-当成-分配表-而不是文件系统" aria-label="Permalink to &quot;先把 FAT 当成“分配表”，而不是文件系统&quot;">​</a></h2><p> FAT（File Allocation Table）的本体就是一张数组：每个簇（cluster）对应一个表项，表项的值是“下一个簇号”或结束标记。文件的目录项里存着起始簇号和文件长度，沿着 FAT 表一跳一跳就能把簇串起来。目录也是普通的簇，里面放着 32 字节的目录项；所以“文件”与“目录”在分配层面没有本质区别，只是目录项带目录属性位。没有 inode、没有日志、没有空闲块位图：空闲簇就是 FAT 表项为 0 的簇。 </p><p> 这个设计带来两个直接后果。第一，分配与删除只需要改 FAT 表项和目录项，结构非常简单，MCU 和 bootloader 都能实现。第二，簇链、目录项与文件大小分散在三处，任何一次写入都可能分多次落盘；掉电时停在哪一步，就决定恢复后是“文件丢失”“文件截断”还是“出现 lost clusters”。fsck 能修掉大部分元数据矛盾，但修不回被覆盖的数据，也不保证得到丢失前的最新版本。理解这一点，后面的簇链、长文件名与缓存讨论才有意义。 </p><p> 还要区分 FAT12、FAT16 与 FAT32。它们共享引导扇区、目录项与 LFN 规则，区别在 FAT 表项宽度与根目录位置：FAT12/16 的根目录是固定区域，FAT32 的根目录是普通簇链；FAT32 用 28 位簇号，官方规范的簇数下限是 65,525。低于这个簇数还能“格式化出来”的卷，严格说不是 FAT32。Bootloader 是否支持 FAT32、是否支持长文件名、是否支持 exFAT，往往比 Linux 驱动是否支持更值得先确认。 </p><h2 id="bpb、fat-与目录项-一次寻址的完整路径" tabindex="-1">BPB、FAT 与目录项：一次寻址的完整路径 <a class="header-anchor" href="#bpb、fat-与目录项-一次寻址的完整路径" aria-label="Permalink to &quot;BPB、FAT 与目录项：一次寻址的完整路径&quot;">​</a></h2><p> FAT32 的第一站是引导扇区（VBR）里的 BPB（BIOS Parameter Block）。读取流程通常是：从分区起始偏移读 0 号扇区，校验 0x55AA 签名与 FAT32 特征（<code>FATSz16 == 0</code>、<code>RootEntCnt == 0</code>、<code>FATSz32 &gt; 0</code>），用 <code>ReservedSecCnt</code>、<code>NumFATs</code>、<code>FATSz32</code> 算出第一个 FAT 与数据区的扇区号，再按 <code>SecPerClus</code> 把簇号换算成字节偏移。任何一步算错，表现都是“读到了目录项，但文件内容是乱码”，而不是一个清晰的错误。 </p><p> 下面的算式对应本页 Demo 的 64 MiB 镜像。数据区起始扇区 = 保留扇区 + 2 份 FAT 的长度；簇数 = (总扇区 − 数据区起始扇区) ÷ 每簇扇区数。FAT 自身占用的扇区数要至少放得下“簇数 + 2”个 4 字节表项；如果只按“看起来够”分配，格式化工具或驱动可能拒绝挂载。 </p><pre><code>64 MiB FAT32 镜像的布局（与 Demo 一致）
  每扇区 512 B，每簇 1 扇区，总扇区 = 131,072
  ReservedSecCnt = 32，NumFATs = 2，FATSz32 = 1,024
  第一个 FAT 扇区 = 32；第二个 FAT 扇区 = 32 + 1,024 = 1,056
  数据区起始扇区 = 32 + 2 × 1,024 = 2,080（字节偏移 1,064,960）
  数据区簇数 = 131,072 − 2,080 = 128,992（&gt;= 65,525，满足 FAT32）
  FAT 所需表项 = 128,992 + 2 = 128,994
  FAT 所需字节 = 128,994 × 4 = 515,976 B；每扇区 512 B -&gt; 1,008 扇区
  实际分配 1,024 扇区/份，余量 16 扇区/份
  FAT 两份合计 = 2,048 扇区 = 1 MiB；保留区 32 扇区 = 16 KiB
  单个簇 = 512 B；一个 3,000 B 文件需要 ceil(3,000 / 512) = 6 个簇</code></pre><p> 目录项是 32 字节定长结构，短文件名占 11 字节（8.3，空格补齐）、属性 1 字节、起始簇高/低 16 位、文件长度 32 位，剩余是时间与保留字段。VFAT 长文件名不是另一套目录，而是把“长名”拆成 13 个 UTF-16 字符一条的 LFN 目录项放在短目录项前面，每条带序号、结束标志与校验和；校验和由短文件名的 11 字节算出。资源管理器里看到的 <code>device_config.json</code>，实际可能是两条 LFN 加一条 8.3 短项（<code>DEVICE~1JSO</code>），这样老驱动只读短项也能找到文件。Demo 里把第一条 LFN 的校验和字节改掉一个 bit，fsck 就会报“LFN checksum mismatch”。 </p><div class="table-wrap"><table class="data"><caption>表 1 · FAT32 关键结构与常见读错方式（条件：512 B 扇区、目录项 32 B；不同工具对校验的严格程度不同）</caption><thead><tr><th>结构</th><th>作用</th><th>本页 Demo 取值</th><th>读错/写错时的现象</th></tr></thead><tbody><tr><td>BPB（0 号扇区）</td><td>给出每扇区字节数、每簇扇区数、FAT 份数与长度、根簇号</td><td>512 B/扇区，1 扇区/簇，2 份 FAT，每份 1,024 扇区，根簇 2</td><td>偏移算错成乱码；<code>FATSz16</code> 非 0 会被当成 FAT12/16</td></tr><tr><td>FAT 表</td><td>每个簇的下一个簇号；0 为空闲，0x0FFFFFFF 为结束</td><td>簇 3 → 4、根簇 2 → EOC，其余为 0</td><td>链断、环、跨链；大小与链长不一致</td></tr><tr><td>目录项（32 B）</td><td>短名、属性、起始簇、文件大小、时间戳</td><td>README 与 device_config.json 两个文件</td><td>大小字段与簇链不一致；文件名乱码</td></tr><tr><td>LFN 目录项</td><td>把长文件名拆成 13 字符/条，带序号与校验和</td><td>device_config.json 用 2 条 LFN + 1 条短项</td><td>只显示 8.3 短名；校验和错时目录项可能被忽略</td></tr><tr><td>FSInfo 扇区</td><td>缓存空闲簇数、下一个空闲簇号（提示性）</td><td>扇区 1，备份扇区 7</td><td>数值过期只是性能/提示问题，驱动以 FAT 扫描为准</td></tr></tbody></table></div><h2 id="可运行-demo-在内存里造-fat32-并注入掉电" tabindex="-1">可运行 Demo：在内存里造 FAT32 并注入掉电 <a class="header-anchor" href="#可运行-demo-在内存里造-fat32-并注入掉电" aria-label="Permalink to &quot;可运行 Demo：在内存里造 FAT32 并注入掉电&quot;">​</a></h2><p> 下面的脚本不调用 <code>mkfs</code>、不挂载，也不需要 root：它在内存里生成 64 MiB 的 FAT32 镜像，写引导扇区、两份 FAT、FSInfo、短目录项、LFN 与数据簇，再用自己写的 fsck 扫描。随后注入三种现场：A）数据和 FAT 已写、目录项没写，产生 lost clusters；B）目录项已写、FAT 没写，文件大小 3,000 B 但链只有 1 个簇；C）长文件名校验和被破坏。运行环境 Python 3.10+、仅标准库，命令 <code>python fs02_demo.py</code>；64 MiB 内存约需 0.1 s。 </p><pre><code># fs02_demo.py · 仅标准库；完整脚本约 110 行
import math, struct
SECTOR, TOTAL, RESERVED, NFATS = 512, 131072, 32, 2
SPC, FAT_SECTORS = 1, 1024
DATA_START = RESERVED + NFATS * FAT_SECTORS
CB = SECTOR * SPC
CLUSTERS = (TOTAL - DATA_START) // SPC
off = lambda c: (DATA_START + (c - 2) * SPC) * SECTOR
fget = lambda img, c: struct.unpack_from(&#39;&lt;I&#39;, img, RESERVED * SECTOR + c * 4)[0] &amp; 0x0FFFFFFF

def fset(img, c, v):
    for f in range(NFATS):
        struct.pack_into(&#39;&lt;I&#39;, img, (RESERVED + f * FAT_SECTORS) * SECTOR + c * 4, v &amp; 0x0FFFFFFF)

def alloc(img, n, commit=True):
    free, c = [], 3
    while len(free) &lt; n:
        if fget(img, c) == 0:
            free.append(c)
        c += 1
    if commit:
        for i, cl in enumerate(free):
            fset(img, cl, free[i + 1] if i + 1 &lt; n else 0x0FFFFFFF)
    return free

def make_bpb(img):
    bs = bytearray(SECTOR)
    bs[0:3] = b&#39;\\xEB\\x58\\x90&#39;; bs[3:11] = b&#39;MSWIN4.1&#39;
    struct.pack_into(&#39;&lt;HHB&#39;, bs, 11, SECTOR, RESERVED, NFATS)
    bs[21] = 0xF8
    struct.pack_into(&#39;&lt;H&#39;, bs, 24, 63); struct.pack_into(&#39;&lt;H&#39;, bs, 26, 255)
    struct.pack_into(&#39;&lt;I&#39;, bs, 32, TOTAL); struct.pack_into(&#39;&lt;I&#39;, bs, 36, FAT_SECTORS)
    struct.pack_into(&#39;&lt;I&#39;, bs, 44, 2); struct.pack_into(&#39;&lt;H&#39;, bs, 48, 1); struct.pack_into(&#39;&lt;H&#39;, bs, 50, 6)
    bs[64] = 0x80; bs[66] = 0x29; bs[71:82] = b&#39;EMBEDFS    &#39;; bs[82:90] = b&#39;FAT32   &#39;; bs[90:92] = b&#39;\\x55\\xAA&#39;
    img[0:SECTOR] = bs; img[6 * SECTOR:7 * SECTOR] = bs
    fsi = bytearray(SECTOR)
    struct.pack_into(&#39;&lt;I&#39;, fsi, 0, 0x41615252); struct.pack_into(&#39;&lt;I&#39;, fsi, 484, 0x61417272)
    struct.pack_into(&#39;&lt;I&#39;, fsi, 488, CLUSTERS - 1); struct.pack_into(&#39;&lt;I&#39;, fsi, 492, 3)
    struct.pack_into(&#39;&lt;I&#39;, fsi, 508, 0xAA550000)
    img[SECTOR:2 * SECTOR] = fsi; img[7 * SECTOR:8 * SECTOR] = fsi
    fset(img, 0, 0x0FFFFFF8); fset(img, 1, 0x0FFFFFFF); fset(img, 2, 0x0FFFFFFF)

def lfn_csum(s11):
    s = 0
    for b in s11:
        s = (((s &amp; 1) &lt;&lt; 7) + (s &gt;&gt; 1) + b) &amp; 0xFF
    return s

def lfn(name, s11):
    raw = name.encode(&#39;utf-16-le&#39;)
    ch = [raw[i:i + 2] for i in range(0, len(raw), 2)]
    n = math.ceil((len(ch) + 1) / 13)
    ch += [b&#39;\\x00\\x00&#39;] + [b&#39;\\xFF\\xFF&#39;] * (n * 13 - len(ch) - 1)
    out = []
    for o in range(n, 0, -1):
        e = bytearray(32); e[0] = o | (0x40 if o == n else 0)
        part = ch[(o - 1) * 13:o * 13]
        e[1:11] = b&#39;&#39;.join(part[0:5]); e[11] = 0x0F; e[13] = lfn_csum(s11)
        e[14:26] = b&#39;&#39;.join(part[5:11]); e[28:32] = b&#39;&#39;.join(part[11:13])
        out.append(bytes(e))
    return out

def short(s11, cl, size):
    e = bytearray(32); e[0:11] = s11; e[11] = 0x20
    struct.pack_into(&#39;&lt;HH&#39;, e, 14, 0x5400, 0); struct.pack_into(&#39;&lt;H&#39;, e, 16, 0xCD39)
    struct.pack_into(&#39;&lt;H&#39;, e, 18, 0xCD39); struct.pack_into(&#39;&lt;H&#39;, e, 26, cl &amp; 0xFFFF)
    struct.pack_into(&#39;&lt;I&#39;, e, 28, size)
    return bytes(e)

def root(img):
    return bytes(img[off(2):off(2) + CB])

def add(img, name, s11, data, commit_fat=True, commit_dir=True):
    cl = alloc(img, max(1, math.ceil(len(data) / CB)), commit=commit_fat)
    for i, c in enumerate(cl):
        chunk = data[i * CB:(i + 1) * CB]
        img[off(c):off(c) + len(chunk)] = chunk
    if commit_dir:
        cur = bytearray(root(img)); pos = 0
        while pos &lt; len(cur) and cur[pos] != 0:
            pos += 32
        blob = b&#39;&#39;.join((lfn(name, s11) if name else []) + [short(s11, cl[0], len(data))])
        cur[pos:pos + len(blob)] = blob
        img[off(2):off(2) + CB] = cur
    return cl

def fsck(img):
    used = {c for c in range(3, CLUSTERS + 2) if fget(img, c)}
    files, errs, reach = [], [], {2}
    raw = root(img); lf = []
    for i in range(0, CB, 32):
        e = raw[i:i + 32]
        if e[0] == 0: break
        if e[0] == 0xE5: lf = []; continue
        if e[11] == 0x0F: lf.append(e); continue
        s11 = bytes(e[0:11]); cl = struct.unpack_from(&#39;&lt;H&#39;, e, 26)[0]; size = struct.unpack_from(&#39;&lt;I&#39;, e, 28)[0]
        if lf and any(x[13] != lfn_csum(s11) for x in lf): errs.append(&#39;LFN checksum mismatch&#39;)
        chain, c = [], cl
        while 2 &lt;= c &lt; 0x0FFFFFF8: chain.append(c); c = fget(img, c)
        if c != 0x0FFFFFFF: errs.append(&#39;chain does not end in EOC&#39;)
        reach.update(chain)
        if len(chain) != math.ceil(size / CB):
            errs.append(&#39;%s size %d needs %d clusters, chain has %d&#39; % (s11.decode().strip(), size, math.ceil(size / CB), len(chain)))
        files.append((s11.decode().strip(), size, chain))
        lf = []
    return files, sorted(used - reach), errs

def report(tag, img):
    f, lost, errs = fsck(img)
    print(&#39;[%s] files=%d lost=%d errors=%d&#39; % (tag, len(f), len(lost), len(errs)))
    for n, s, ch in f: print(&#39;  file %-18s size=%-5d chain=%s&#39; % (n, s, ch))
    for e in errs: print(&#39;  fsck:&#39;, e)
    if lost: print(&#39;  fsck: lost clusters =&#39;, lost)

img = bytearray(TOTAL * SECTOR); make_bpb(img)
add(img, None, b&#39;README  TXT&#39;, b&#39;EMB-FS-02 demo\\n&#39;)
add(img, &#39;device_config.json&#39;, b&#39;DEVICE~1JSO&#39;, b&#39;{&quot;interval_ms&quot;:1000,&quot;upload&quot;:true}\\n&#39;)
report(&#39;CLEAN&#39;, img)
print(&#39;data_start_sector=%d clusters=%d cluster_bytes=%d lfn_csum=0x%02X&#39; % (DATA_START, CLUSTERS, CB, lfn_csum(b&#39;DEVICE~1JSO&#39;)))
a = bytearray(img); cl = alloc(a, 6); a[off(cl[0]):off(cl[0]) + 3000] = b&#39;X&#39; * 3000
report(&#39;CRASH-A FAT written, dir entry missing&#39;, a)
b = bytearray(img); cl = alloc(b, 6, commit=False); b[off(cl[0]):off(cl[0]) + 3000] = b&#39;X&#39; * 3000
cur = bytearray(root(b)); pos = 0
while cur[pos] != 0: pos += 32
blob = b&#39;&#39;.join(lfn(&#39;sensor_log.bin&#39;, b&#39;SENSOR~1BIN&#39;) + [short(b&#39;SENSOR~1BIN&#39;, cl[0], 3000)])
cur[pos:pos + len(blob)] = blob; b[off(2):off(2) + CB] = cur
report(&#39;CRASH-B dir entry written, FAT missing&#39;, b)
c = bytearray(img); c[off(2) + 32 + 13] ^= 0x5A
report(&#39;CRASH-C LFN checksum corrupt&#39;, c)</code></pre><p> 实际输出（Windows 11、Python 3.12；Linux 一致）。脚本由 <code>report()</code> 打印各现场结果，并输出布局参数与 LFN 校验和：<code>fsck</code> 的 6 个簇、校验和 0xD7 与上文的布局算式都能对上。若在 Windows 控制台运行，先设 <code>PYTHONIOENCODING=utf-8</code>，否则中文可能显示为乱码。 </p><pre><code>[CLEAN] files=2 lost=0 errors=0
  file README  TXT        size=15    chain=[3]
  file DEVICE~1JSO        size=35    chain=[4]
data_start_sector=2080 clusters=128992 cluster_bytes=512 lfn_csum=0xD7
[CRASH-A FAT written, dir entry missing] files=2 lost=6 errors=0
  file README  TXT        size=15    chain=[3]
  file DEVICE~1JSO        size=35    chain=[4]
  fsck: lost clusters = [5, 6, 7, 8, 9, 10]
[CRASH-B dir entry written, FAT missing] files=3 lost=0 errors=2
  file README  TXT        size=15    chain=[3]
  file DEVICE~1JSO        size=35    chain=[4]
  file SENSOR~1BIN        size=3000  chain=[5]
  fsck: chain does not end in EOC
  fsck: SENSOR~1BIN size 3000 needs 6 clusters, chain has 1
[CRASH-C LFN checksum corrupt] files=2 lost=0 errors=1
  file README  TXT        size=15    chain=[3]
  file DEVICE~1JSO        size=35    chain=[4]
  fsck: LFN checksum mismatch</code></pre><p> 这三种结果对应现场不同的“卡坏了”。CRASH-A 是“文件还没出现，但空间被吃掉了”，lost clusters 可以被 fsck 回收；如果新分配的簇随后又被目录项引用，可能覆盖别的数据。CRASH-B 最危险：目录项已经对外可见，大小是 3,000 B，但 FAT 里起始簇仍是空闲，文件一读就断，fsck 只能把大小截到 0 或 1 个簇，原始内容救不回来。CRASH-C 不破坏数据，但会让长文件名失效或让严格的 fsck 报错。理解这三类现场，就知道为什么“写完立刻拔卡”最终表现为随机丢最近一个文件，而不是每次都坏同一处。 </p><h2 id="长文件名与-exfat-名字和分配方式的两次升级" tabindex="-1">长文件名与 exFAT：名字和分配方式的两次升级 <a class="header-anchor" href="#长文件名与-exfat-名字和分配方式的两次升级" aria-label="Permalink to &quot;长文件名与 exFAT：名字和分配方式的两次升级&quot;">​</a></h2><p> VFAT 的长文件名（LFN）是向后兼容的折中：每个目录项仍要有一个 11 字节的 8.3 短名，长名拆成最多 20 条 LFN（255 个 UTF-16 码元）。短名由系统按规则生成，带数字后缀；LFN 的顺序是最高序号在前、最低序号带 0x40 结束标志，并且每条都带同一校验和。这个校验和只覆盖短名，不覆盖文件数据；它解决的是“LFN 与短项配错对”的问题，不是文件内容的完整性。工具链上，<code>mkfs.vfat</code> 生成的卷可能默认启用 LFN，但 bootloader 与老式工控机可能只读短名，因此给固件文件起名时，8.3 短名与长名最好都能对应到同一个逻辑文件。 </p><p> exFAT 不是“FAT32 加大文件”，它换了分配与目录结构。exFAT 用分配位图（allocation bitmap）代替 FAT 表来记录簇的空闲/占用，文件名用一组目录项（文件项、流扩展项、文件名项）描述，支持 Unicode 大小写折叠表；文件长度字段是 64 位，因此不受 4 GiB 限制，卷容量也远大于 FAT32。没有 FAT 表逐簇项链，连续文件可以用 <code>NoFatChain</code> 标记直接按簇号顺序读，这既减少了元数据，也减少了小文件在 FAT 表里的随机访问。 </p><div class="table-wrap"><table class="data"><caption>表 2 · FAT32 与 exFAT 的结构差异及工程影响（条件：常见 Windows/Linux 实现；具体行为以文件系统规范与驱动版本为准）</caption><thead><tr><th>维度</th><th>FAT32</th><th>exFAT</th><th>工程影响</th></tr></thead><tbody><tr><td>簇分配记录</td><td>FAT 表，每个簇 4 B 链表项</td><td>分配位图，每簇 1 bit；辅以流扩展项的连续标记</td><td>exFAT 元数据开销小；FAT32 在大卷/小簇时 FAT 很大</td></tr><tr><td>目录结构</td><td>32 B 目录项 + 8.3 短名 + 可选 LFN</td><td>目录项集合（文件、流扩展、文件名等）</td><td>手写解析器不能复用 FAT32 目录项代码</td></tr><tr><td>文件名</td><td>短名 8.3 + LFN 最长 255 UTF-16 码元</td><td>最长 255 UTF-16 码元，保留大小写</td><td>非 ASCII、长名、大小写敏感都要实测</td></tr><tr><td>单文件上限</td><td>4 GiB − 1 B（32 位长度字段）</td><td>64 位长度字段，规范层面不受 4 GiB 限制</td><td>4.2 GiB 视频只有 exFAT 能放；FAT32 必须切片</td></tr><tr><td>日志/掉电原子性</td><td>无日志，多步元数据更新</td><td>无通用日志；依赖驱动写序与 fsck</td><td>都不能当作“掉电安全”的配置存储</td></tr><tr><td>fsck 工具</td><td><code>fsck.vfat</code>（dosfstools）、Windows <code>chkdsk</code></td><td><code>fsck.exfat</code>（exfatprogs）、Windows <code>chkdsk</code></td><td>产线/现场工具要预置，不要假设客户机器上有</td></tr><tr><td>兼容性</td><td>极广，bootloader、相机、工控机普遍支持</td><td>较新系统广泛支持；老 bootloader/车机可能不认</td><td>系统启动介质优先 FAT32 或 ext4，导出区才用 exFAT</td></tr></tbody></table></div><h2 id="缓存与-fsync-数据到底落到了哪一层" tabindex="-1">缓存与 fsync：数据到底落到了哪一层 <a class="header-anchor" href="#缓存与-fsync-数据到底落到了哪一层" aria-label="Permalink to &quot;缓存与 fsync：数据到底落到了哪一层&quot;">​</a></h2><p> “写完了”在不同上下文里指不同的层：<code>fwrite</code> 返回只代表拷进了 libc 的用户态缓冲区；<code>fflush</code> 才调用 <code>write()</code> 把数据交给内核页缓存；返回后数据可能仍在内存里，要等回写线程或 <code>fsync</code> 把它交给设备；设备侧还有 SD 卡控制器的易失缓存，必须依靠 flush 命令落到 NAND。任何一层没有完成，掉电都可能丢掉这段数据。FAT 的目录项与 FAT 表本身也在页缓存里，并且它们和文件数据不是一次性原子提交的，所以“把文件内容 fsync 了”并不等于“目录项能看到文件”。 </p><p> Linux 下可用的原语要分清：<code>fsync(fd)</code> 刷新文件数据与必要元数据到设备；<code>fdatasync(fd)</code> 不保证非必要元数据（如 mtime），对文件内容更轻；<code>sync()</code> 刷全系统，太重；<code>syncfs(fd)</code> 刷一个文件系统；<code>umount</code> 会同步并刷超级块；<code>open(..., O_SYNC)</code> 让每次写都等到落盘，吞吐会显著下降。C 标准库的 <code>fflush</code> 与 <code>fsync</code> 不能混为一谈。对 FAT32，Linux 的 <code>fsync</code> 会走 vfat 的写回路径，但多步更新仍无事务保护；对 exFAT，Linux 5.7 之后的原生驱动与旧版第三方驱动行为不同，产线必须固定内核版本回归。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 一次日志写入经过的缓存层与掉电后果（条件：Linux 页缓存 + SD 卡；卡内缓存行为依器件而定）</caption><thead><tr><th>层</th><th>保存什么</th><th>何时向下写</th><th>掉电后最坏结果</th></tr></thead><tbody><tr><td>libc 缓冲 / 应用内存</td><td>尚未 <code>write()</code> 的数据</td><td><code>fflush</code>、缓冲区满、<code>fclose</code></td><td>最近一段日志根本没进入内核</td></tr><tr><td>内核页缓存</td><td>已 <code>write()</code> 的脏页、目录项、FAT/位图页</td><td>回写线程、<code>fsync</code>、<code>sync</code>、卸载</td><td>最近几秒写入丢失；大小与簇链可能不一致</td></tr><tr><td>FAT/目录元数据</td><td>目录项大小、起始簇、FAT 链、空闲位图</td><td>与数据页分开写回</td><td>lost clusters；文件可见但截断；目录项孤儿</td></tr><tr><td>SD 卡控制器缓存</td><td>已接收但未写入 NAND 的数据</td><td>flush 命令或内部策略</td><td>文件系统以为落盘，整段写入消失</td></tr><tr><td>NAND Flash</td><td>最终数据与 FTL 映射</td><td>器件内部</td><td>掉电时映射表损坏或半写页；需 ECC/FTL 恢复</td></tr></tbody></table></div><p> 所以“安全弹出”不是形式主义：它让系统完成 <code>sync</code>、卸载文件系统并通知设备刷缓存。嵌入式设备上，导出日志的推荐顺序是：写完文件 → 关闭文件（已 <code>fsync</code>）→ 用 gen 计数或双副本写索引 → <code>sync()</code> 或分别 <code>fsync</code> 文件与目录 → 最后才发“可移除”提示。对 FAT32，建议至少保证“每次导出会话结束后整卷 sync + 卸载”，不要依赖单次 <code>fsync</code> 的原子性；对 exFAT 同理。若产品要求“任意时刻拔卡也不丢配置”，应该把配置放在 LittleFS/UBIFS 或双副本带 CRC 的专用格式里，而不是期待 FAT 的 <code>fsync</code>。 </p><div class="callout warn"><div class="callout-title">fsck 是恢复工具，不是保证</div><p><code>fsck.vfat</code> 的默认行为可能是交互式修复，产线脚本必须用 <code>-n</code>（只检查）先判定，再决定是否 <code>-a</code> 自动修复，且要保留修复前的镜像副本。fsck 可能“截断文件到簇链长度”或“回收 lost clusters”，这两类动作都会丢数据，只是让文件系统重新自洽。更不要在没有备份的现场盘上执行自动修复；先 dd 整盘或至少备份 FAT 与根目录，再修。 </p></div><h2 id="碎片、簇大小与容量-三笔可复算的账" tabindex="-1">碎片、簇大小与容量：三笔可复算的账 <a class="header-anchor" href="#碎片、簇大小与容量-三笔可复算的账" aria-label="Permalink to &quot;碎片、簇大小与容量：三笔可复算的账&quot;">​</a></h2><p> 第一笔是 FAT 表自身的大小。FAT32 每个簇要 4 B 表项，簇越小、FAT 越大，且要有两份；64 GB 卷用 4 KiB 簇时，簇数 16,777,216，单份 FAT 就要 64 MiB、两份 128 MiB。exFAT 用分配位图，同样 64 GB 卷 4 KiB 簇只占 2 MiB（每簇 1 bit），这是 exFAT 在大容量卷上真正的优势。簇大一些会减少元数据，但每个小文件也会按整簇占用空间。这笔账没有“最优解”，只有按文件尺寸分布求最优。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 64 GB 卷不同簇大小的构造算例（64 GiB = 68,719,476,736 B；文件数按 10,000 个、每个 4 KiB 内容计；不含目录项开销。FAT32 规范常用最大簇为 32 KiB，128 KiB 行只作 exFAT 对比）</caption><thead><tr><th>簇大小</th><th>簇数</th><th>FAT32 两份 FAT</th><th>exFAT 分配位图</th><th>10,000 个 4 KiB 文件占用</th></tr></thead><tbody><tr><td>4 KiB</td><td>16,777,216</td><td>128 MiB</td><td>2 MiB</td><td>39.1 MiB（理想值）</td></tr><tr><td>32 KiB</td><td>2,097,152</td><td>16 MiB</td><td>256 KiB</td><td>312.5 MiB（8×）</td></tr><tr><td>128 KiB</td><td>524,288</td><td>4 MiB</td><td>64 KiB</td><td>1,250 MiB（32×）</td></tr></tbody></table></div><p> 第二笔是“小文件放大”。文件内容的簇占用按 <code>ceil(文件长度 / 簇大小) × 簇大小</code> 计算；4 KiB 内容在 128 KiB 簇里占 128 KiB，10,000 个就是 1.25 GiB。相机、行车记录仪和导出区常见的“视频 + 缩略图/配置”混合文件场景，最容易在 exFAT 默认 128 KiB 簇上吃到这笔亏。若工具允许，格式化时指定 32 KiB 或 64 KiB 簇，并确认 bootloader/驱动与目标主机都接受；或者把大量小文件打包成 tar/zip，再写到 exFAT。 </p><p> 第三笔是容量上限与兼容性。FAT32 单文件 4 GiB−1 B；簇数下限 65,525、上限约 2.68 亿；Windows 的格式化界面把 FAT32 卷限制在 32 GB，而 Linux 的 <code>mkfs.vfat</code> 可以按规范生成更大的 FAT32，产线不要假设“32 GB 以上 FAT32 一定不被支持”，应以实际驱动与工具的测试为准。SDXC 卡默认 exFAT，部分旧相机/车机只能读 FAT32，因此“换卡”有时比“换文件系统”更省事。把这几条写进 BOM 与导出工具的需求，比事后追数据有效得多。 </p><h2 id="失效反例-fflush-不等于落盘-拔出后文件变-0-字节" tabindex="-1">失效反例：fflush 不等于落盘，拔出后文件变 0 字节 <a class="header-anchor" href="#失效反例-fflush-不等于落盘-拔出后文件变-0-字节" aria-label="Permalink to &quot;失效反例：fflush 不等于落盘，拔出后文件变 0 字节&quot;">​</a></h2><p> 某温湿度记录仪每 10 s 向 SD 卡追加一条日志，固件用 FatFs 的 <code>f_write</code> 后调用 <code>f_sync</code>，以为已经落盘；用户看到屏幕提示“可以拔卡”就直接拔。现场返回的卡里，最近的日志文件在 PC 上显示为 0 字节，<code>fsck.vfat</code> 提示文件大小与簇链不一致并回收了若干簇，前一天的日志正常。把每次写入拆开看，问题不在“写没写”，而在“写入顺序和你以为的不一样”。 </p><p><strong>根因</strong>：FAT 的追加写需要更新三个位置——数据的簇、FAT 里新簇的链、目录项里的文件大小与末尾簇。驱动可能先写目录项，再写 FAT；也可能 FAT 已更新但目录项仍是旧大小。若目录项的大小字段早于 FAT 链落盘，掉电后文件就表现为“大小对、簇链断”或“链在、大小是 0”。<code>f_sync</code> 只保证“该文件已写回设备”，并不让多步元数据变成原子事务；很多卡还会有易失写缓存，真正落盘要等 flush 完成。拔卡时还可能有最后一段数据在卡内缓存，插回 PC 后就是截断或 0 字节。 </p><p><strong>验证</strong>：用可控电源在每次日志追加的随机偏移处断电（或直接对写函数注入故障），重新上电后检查三类指标：文件大小与内容长度是否一致、簇链是否完整、<code>fsck.vfat -n</code> 是否报错；同时记录每次写入是否经历了 <code>fsync</code> 与 <code>sync</code>。如果每次断电都有一小段日志丢失但旧日志完好，说明元数据顺序基本正确；如果出现 0 字节文件或 lost clusters，就说明目录项/FAT 的提交顺序未被保护。 </p><p><strong>对策</strong>：把日志改成“分段文件 + 代际号”：先写 <code>log_000123.tmp</code> 并 <code>fsync</code>，再写一个小的索引文件（两份副本 + CRC）指向已完成段；打开时取校验通过的最高代际。导出/换卡前先调用 <code>sync()</code> 并卸载文件系统，再给“可拔卡”提示；对日志这类可丢最近一段的数据，接受“最多丢当前段”。如果要求“任何时刻断电都不丢”或者频繁小写入，换用 LittleFS 或带日志的文件系统，而不是继续加 <code>f_sync</code> 调用次数。 </p><h2 id="验收清单-拿到一张-fat-exfat-卡先做什么" tabindex="-1">验收清单：拿到一张 FAT/exFAT 卡先做什么 <a class="header-anchor" href="#验收清单-拿到一张-fat-exfat-卡先做什么" aria-label="Permalink to &quot;验收清单：拿到一张 FAT/exFAT 卡先做什么&quot;">​</a></h2><p> 下面这份清单适用于 bootloader 读卡、Linux 挂载与 PC 导出三种路径。建议在板级 bring-up、产线治具和客户交付前各做一次；涉及格式化与修复的命令都先备份镜像。 </p><ol class="steps"><li><strong>先认布局。</strong>用 <code>file -s</code>、<code>blkid</code>、<code>fdisk -l</code> 或 <code>dumpexfat -v</code> 确认是 FAT12/16/32 还是 exFAT、卷起始偏移、簇大小、总簇数；不要把 MBR 里的分区偏移当成文件系统起点。</li><li><strong>验证 BPB 自洽。</strong>用 <code>fsck.vfat -n</code> 或 <code>fsck.exfat -n</code> 只读检查，保存输出；确认 boot sector 与备份一致（FAT32 的 6 号扇区），FAT 两份一致。</li><li><strong>核对 4 GiB 与簇数边界。</strong>测试 4 GiB−1 B、4 GiB、4.2 GiB 三个文件；确认超过 FAT32 上限时工具明确失败而不是截断；确认卷簇数达到 FAT32 下限。</li><li><strong>长文件名与短名都测。</strong>用 8.3 短名、60 字符长名、中文/日文文件名、大小写混合各建文件；让 bootloader 与 PC 分别读取，确认不依赖某个特定实现。</li><li><strong>测掉电与拔卡。</strong>在写入中途、sync 后、卸载后三个时刻断电；重新挂载并校验内容哈希；记录 <code>fsck</code> 结果与 lost clusters 数。分别测“突然拔卡”和“sync 后拔卡”。</li><li><strong>测缓存刷新链路。</strong>确认文件系统 <code>fsync</code> 后确实下发 flush（可用 <code>blktrace</code>/<code>strace</code> 观察或查驱动）；读卡器/卡座是否支持断开通知；写保护开关是否可靠。</li><li><strong>准备恢复工具。</strong>产线与现场要带 <code>fsck.vfat</code>/<code>fsck.exfat</code> 以及镜像备份工具（dd 或专用 dump）；修复前先备份，修复脚本不可交互。</li><li><strong>确认导出数据完整性。</strong>导出完成后在 PC 端比对文件数、字节数与 SHA-256；不要只看“文件在不在”；遇到 0 字节或乱码，先查簇链与 fsck 再重试。</li></ol><p> 最后，FAT/exFAT 的验收目标不是“永远不坏”，而是“坏了能发现、能恢复、能定位到哪一层”。如果你需要一个在写入过程中掉电后仍能回到上一次完整状态的配置盘，请转用<a href="/embedded/14-protocol-stacks/littlefs-spiffs.html">LittleFS</a> 或<a href="/embedded/14-protocol-stacks/ubifs-ubi.html">UBI/UBIFS</a>；如果要在 eMMC 上做日志与数据库，请转用<a href="/embedded/14-protocol-stacks/ext4-overlayfs.html">ext4 与 overlayfs</a>；关于 fsync 与崩溃注入的完整方法，见<a href="/embedded/14-protocol-stacks/filesystem-powerfail.html">文件系统掉电一致性</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><div class="sources"><ul><li><b>A</b>：Microsoft，《FAT32 File System Specification》Version 1.03（2000-12-06）与《exFAT File System Specification》Version 1.00（2019）；BPB 字段、FAT 表项、LFN 校验和、exFAT 分配位图与目录项集合以规范为准。</li><li><b>A</b>：Linux 内核 <code>Documentation/filesystems/vfat.rst</code> 与 <code>fs/fat/</code>、<code>fs/exfat/</code> 源码（挂载选项、fsync/写回路径、LFN 与大小写处理）；不同内核版本的驱动差异需以项目所用版本核对。</li><li><b>A</b>：SD Association，《SD Physical Layer Simplified Specification》（SD 卡命令、flush、写保护与电压/时序）；具体卡的行为还取决于卡内控制器与固件。</li><li><b>B</b>：dosfstools 的 <code>fsck.vfat(8)</code>、<code>mkfs.vfat(8)</code> 与 <code>mtools</code> 文档；exfatprogs 的 <code>fsck.exfat(8)</code>、<code>dumpexfat(8)</code>；Linux <code>fsync(2)</code>、<code>fdatasync(2)</code>、<code>sync(2)</code>、<code>umount(8)</code> 手册页。</li><li><b>B</b>：Microsoft Learn，“Default cluster size for NTFS, FAT, and exFAT”；其中 exFAT 在 32 GB 以上卷的默认簇为 128 KiB，Windows 的 FAT32 格式化界面限制为 32 GB；不同工具与版本可能不同。</li><li><b>C</b>：Pillai et al., “All File Systems Are Not Created Equal: On the Complexity of Crafting Crash-Consistent Applications”, OSDI 2014；用于说明 fsync、rename 与掉电窗口的通用关系，不针对 FAT 的某个驱动。</li><li><b>D</b>：本文的 64 MiB 镜像、CRASH-A/B/C 与温湿度记录仪反例均为构造算例，用于演示 FAT 元数据顺序问题；不代表任何具体设备的实测结果。簇大小与 FAT/位图字节数按规范公式计算，量产前须用目标卷实测。截至 2026-12，规范、内核与工具可能更新，以官方文档与实际版本为准。</li></ul></div>`,45)])])}const A=e(s,[["render",n]]);export{T as __pageData,A as default};
