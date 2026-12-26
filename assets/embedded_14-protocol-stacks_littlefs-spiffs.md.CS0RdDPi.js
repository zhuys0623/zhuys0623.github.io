import{_ as e,o as d,c as r,a6 as o}from"./chunks/framework.CQJJZeXE.js";const b=JSON.parse('{"title":"LittleFS 与 SPIFFS：NOR Flash 上的掉电安全与磨损均衡","description":"在 SPI NOR 上拆解 LittleFS 元数据对、CRC 与 CTZ 跳表，对比 SPIFFS 的页映射和 GC；用可运行的掉电断点扫描、写放大与磨损模型，说明配置参数、GC 抖动与验收方法。","frontmatter":{"title":"LittleFS 与 SPIFFS：NOR Flash 上的掉电安全与磨损均衡","description":"在 SPI NOR 上拆解 LittleFS 元数据对、CRC 与 CTZ 跳表，对比 SPIFFS 的页映射和 GC；用可运行的掉电断点扫描、写放大与磨损模型，说明配置参数、GC 抖动与验收方法。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/littlefs-spiffs.md","filePath":"embedded/14-protocol-stacks/littlefs-spiffs.md","lastUpdated":1798165895000}'),a={name:"embedded/14-protocol-stacks/littlefs-spiffs.md"};function n(i,t,l,c,s,p){return d(),r("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · LittleFS 与 SPIFFS</div><h1>LittleFS 与 SPIFFS：NOR Flash 上的掉电安全与磨损均衡</h1><p class="doc-lead"> SPI NOR 只能把 1 写成 0，写入前还要整块擦除；在 4 MiB 的空间里，元数据、日志和配置会反复撞上同一个擦除块。LittleFS 与 SPIFFS 都在这个约束上做了磨损均衡，但一个用“元数据对 + 写时复制”，一个用“固定页 + 垃圾回收”。本页把两者的结构拆开，用 47 字节提交的 48 个断点、写放大公式与擦除次数模型，回答“掉电后回到哪一版、为什么 80% 占用是红线、参数该怎么配”。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-FS-03</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：SPI NOR / MCU 配置与日志</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 设想一台在线监测终端：2 MiB SPI NOR 上有一个配置分区，记录采样周期、上报地址和最近 200 条日志；MCU 每秒可能追加日志，参数修改不定时发生，现场供电随时可能断。工程师选了 LittleFS，掉电后设备确实还能挂载，但偶尔出现“配置回到上一次可用的旧值”或者“刚写的一条日志不见了”。这不是 bug：这正是写时复制文件系统承诺的行为。问题在于业务是否接受这个“上一版”，以及工程师有没有把磨损余量、GC 与参数配置算清楚。 </p><p> 本篇是“文件系统”组的下钻篇。如何按介质和掉电语义选型，见<a href="/embedded/14-protocol-stacks/filesystem-selection.html">嵌入式文件系统选型</a>；FAT 与 exFAT 的簇链与 fsck，见<a href="/embedded/14-protocol-stacks/fat-exfat.html">FAT/exFAT 实战</a>；eMMC 上的 ext4、overlayfs 与掉电一致性，分别见<a href="/embedded/14-protocol-stacks/ext4-overlayfs.html">ext4 与 overlayfs</a>和<a href="/embedded/14-protocol-stacks/filesystem-powerfail.html">文件系统掉电一致性</a>。本页专注于 NOR 上的 LittleFS v2 与 SPIFFS。 </p><h2 id="nor-的物理约束与代价" tabindex="-1">NOR 的物理约束与代价 <a class="header-anchor" href="#nor-的物理约束与代价" aria-label="Permalink to &quot;NOR 的物理约束与代价&quot;">​</a></h2><p> SPI NOR 按页编程、按块擦除，典型配置是 256 B 编程页、4 KiB 擦除块（具体以器件手册为准）。NOR 的位只能从 1 写成 0，想写回 1 必须先整块擦除；而擦除是按 4 KiB 做的，哪怕只改一个字节，也要读出整块、改内存副本、擦除整块、再写回。这决定了两个事实：第一，没有磨损均衡的朴素改写会反复擦同一个块；第二，掉电可能发生在“块已擦除、数据尚未写完”的窗口里，块里既有旧内容也有新内容，甚至全是 0xFF。 </p><p> 写放大（WA）在 NOR 上不只是“寿命问题”，还是“延迟问题”。擦除一个 4 KiB 块通常需要几十到几百毫秒，编程一页是毫秒级；当你写入新日志时恰好触发整块回收，这一次写入的延迟会被拉长两个数量级。设备如果在这段时间被复位或掉电，旧的、还没提交的内容就决定了启动后能看到什么。对日志与配置这种小写入负载，真正要计算的是“每个主机字节触发多少擦写”和“最坏一次写入要等多久”。 </p><div class="table-wrap"><table class="data"><caption>表 1 · SPI NOR 的关键约束与工程后果（条件：常见 4 KiB 扇区、256 B 页的 SPI NOR；容量与寿命为典型量级，必须用具体器件手册替换）</caption><thead><tr><th>约束</th><th>典型量级</th><th>对文件系统的影响</th><th>设计动作</th></tr></thead><tbody><tr><td>编程单位</td><td>256 B 页；位只能 1→0</td><td>不能原地覆盖；需要读-改-写或写时复制</td><td>读写按页对齐；配置块纳入写时复制</td></tr><tr><td>擦除单位</td><td>4 KiB 块；擦除较慢</td><td>粒度过粗；小改写触发大块回收与延迟尖峰</td><td>预留空闲块；避免高频同步小写；必要时合并写入</td></tr><tr><td>擦写寿命</td><td>约 10 万次 P/E（工业级可能更高或更低）</td><td>热块先耗尽；元数据区最容易成为热点</td><td>磨损均衡、限频、监控擦除次数/写失败</td></tr><tr><td>无 FTL</td><td>坏块、ECC 不由器件代管</td><td>坏块与写失败需要文件系统/驱动处理</td><td>选 LittleFS 或带坏块处理的层；启动时校验镜像</td></tr><tr><td>保持力</td><td>常温 20 年级标语；高温/高湿会下降</td><td>长期不写也可能读出错</td><td>关键配置双份+CRC；定期重写或刷新</td></tr><tr><td>无日志语义</td><td>原厂不提供“事务”</td><td>掉电后状态由文件系统决定</td><td>用元数据对/COW；业务层接受“回到上一提交点”</td></tr></tbody></table></div><div class="callout key"><div class="callout-title">NOR 上的核心问题不是“写不写得进去”，而是“掉电后还能不能读、读到哪一版”</div><p> NOR 可以在任意位置保留旧数据直到被擦除，这恰好适合写时复制：只要在擦新块之前，旧块仍然是完整的，掉电后就能退回去。LittleFS 的元数据对就是把这个性质工程化；SPIFFS 则依赖页状态位与 GC 恢复。二者都要求驱动与配置正确——错误的页大小、未对齐的读写、或把旧块先擦掉，都会让这套设计失效。 </p></div><h2 id="spiffs-的页映射与-gc-固定页的代价" tabindex="-1">SPIFFS 的页映射与 GC：固定页的代价 <a class="header-anchor" href="#spiffs-的页映射与-gc-固定页的代价" aria-label="Permalink to &quot;SPIFFS 的页映射与 GC：固定页的代价&quot;">​</a></h2><p> SPIFFS 把闪存划成固定大小的页（常见 256 B），若干页组成块（常见 4 KiB 或 64 KiB）。每页自带页头，记录对象 ID、页序号和状态（已用、已删、已分配等）；一个文件由若干分布在任意块里的页组成。它没有目录结构，文件名即对象名，元数据与应用数据共用页池；查找文件时需要遍历页索引，挂载时也要扫描全盘。为了让写入可以持续进行，SPIFFS 会做垃圾回收（GC）：找出有效页最少的块，把其中的有效页搬到其他空闲页，再擦除这个块。 </p><p> SPIFFS 的问题不在“不能做掉电恢复”，而在两处结构性代价。第一是空间利用率与 GC 行为：官方移植文档（如 ESP-IDF 的 SPIFFS 章节）明确提醒，SPIFFS 只能稳定使用约 75% 的分区容量；空间不足时 GC 会多次扫描整个文件系统，写操作可能耗时数秒，而且同一次写入的耗时不可预测。第二是维护状态：上游项目长期不活跃，ESP-IDF 等平台已逐步把新项目引向 LittleFS。已经在用 SPIFFS 的固件要做的是“评估迁移与预留空间”，不是在新设计里继续选它。LittleFS 的元数据对与目录结构则更接近现代文件系统，也更容易解释“提交到哪一版”。 </p><div class="table-wrap"><table class="data"><caption>表 2 · SPIFFS 与 LittleFS v2 的结构对比（条件：SPI NOR、页 256 B、块 4 KiB 的常见配置；细节以所用版本的源码与文档为准）</caption><thead><tr><th>维度</th><th>SPIFFS</th><th>LittleFS v2</th></tr></thead><tbody><tr><td>分配单位</td><td>固定页；文件页可分散在任意块</td><td>按块分配；文件数据通过 CTZ 跳表组织</td></tr><tr><td>元数据更新</td><td>页头状态位 + 对象索引；依赖 GC 与恢复扫描</td><td>元数据对：两个块交替写新版本，CRC 与版本号校验</td></tr><tr><td>目录/改名</td><td>无目录；对象名扁平</td><td>有目录；rename 走元数据提交</td></tr><tr><td>GC 行为</td><td>空间不足时扫描并搬有效页；高占用下耗时可达秒级</td><td>按需回收块；可在配置中约束提前量，GC 触发受空闲块影响</td></tr><tr><td>空间利用率</td><td>官方文档提示约 75% 稳定使用上限</td><td>需要预留空闲块与元数据开销；建议长期保持 15%–20% 空闲</td></tr><tr><td>RAM 占用</td><td>页缓存、对象查找与 GC 缓冲</td><td>读/编程/缓存大小、lookahead 位图；可裁剪</td></tr><tr><td>维护状态</td><td>上游长期不活跃，平台逐步迁移</td><td>持续维护的官方实现，文档与工具链齐全</td></tr><tr><td>适用</td><td>维护既有 SPIFFS 代码</td><td>新设计的 NOR 配置、日志、小文件</td></tr></tbody></table></div><h2 id="littlefs-的元数据对、ctz-跳表与磨损均衡" tabindex="-1">LittleFS 的元数据对、CTZ 跳表与磨损均衡 <a class="header-anchor" href="#littlefs-的元数据对、ctz-跳表与磨损均衡" aria-label="Permalink to &quot;LittleFS 的元数据对、CTZ 跳表与磨损均衡&quot;">​</a></h2><p> LittleFS 的原子性来自“元数据对”（metadata pair）：任何需要原子更新的元数据存一对块，两个块都带版本号与校验和；每次更新写到另一个块，写完且校验通过后才成为新状态，旧块在下一轮被擦除前一直保留。掉电发生在写新块的过程中时，新块校验失败，挂载时选择校验通过且版本号更高的那个块，于是回到上一版。整个过程不需要日志，也不要求“提交记录”一次性写完——只要旧块没有被提前擦除。元数据对里还带着目录项、文件属性与内联的小文件数据。 </p><p> 文件数据用 CTZ 跳表（count trailing zeros skip list）组织：第 i 个数据块除了指向前一块，还指向“往前 2^ctz(i) 块”的位置，也就是 i−1、i−2、i−4……第 i 块有 ctz(i)+1 个指针。这样顺序追加时每次只需写一个新块，随机读取时最多走 O(log n) 跳；每个块写到新位置而不是原地覆盖，和元数据对一样是写时复制的。所有块由分配器轮转使用，<code>LFS_BLOCK_CYCLES</code> 控制元数据块在换出前的擦除周期阈值，使热点元数据不会永远固定在两个块上。 </p><pre><code>CTZ 跳表的指针数量（第 i 块；i=0 为文件头，无前驱）
  i        0    1    2    3    4    5    6    7    8    9   10   11   12   13   14   15   16
  ctz(i)   -    0    1    0    2    0    1    0    3    0    1    0    2    0    1    0    4
  指针数   0    1    2    1    3    1    2    1    4    1    2    1    3    1    2    1    5
  读取第 16 块：16 -&gt; 8 -&gt; 4 -&gt; 0，共 3 次跳转；顺序追加只写新块与索引。

元数据提交示意（教学模型；真实 littlefs 用 tag 与 CRC，布局不同）
  record = &#39;LF&#39; | rev:u32 | len:u16 | payload | crc32(&#39;LF&#39;..payload)
  块 A 存 rev=1（完整），块 B 全 0xFF
  提交 rev=2：擦 B -&gt; 从第 0 字节起写 record -&gt; 若写满且 CRC 通过，B 生效
  掉电：B 的任意前缀都 CRC 不通过 -&gt; 挂载时仍选 A（rev=1）</code></pre><p> LittleFS 的配置直接决定成败。块大小、页编程大小、读缓存、lookahead 位图与块数要匹配 NOR 的实际参数；<code>LFS_BLOCK_CYCLES</code> 建议从 500 量级起步（具体看提交频率与芯片寿命），设成 −1 会关闭磨损均衡，设得过大则元数据长期压在同一对块上。不要照抄别人的 <code>lfs_config</code>：同一份配置在不同容量、不同页大小、不同编译器对齐下都可能出问题，尤其是 <code>prog_size</code>、<code>read_size</code>、<code>cache_size</code> 与 <code>lookahead</code> 对齐。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 4 MiB NOR（1024 个 4 KiB 块）上的 LittleFS 配置示例（以所用版本 lfs.h 与 littlefs 文档为准；参数不是通用最优值）</caption><thead><tr><th>参数</th><th>示例值</th><th>作用与注意</th></tr></thead><tbody><tr><td>block_size</td><td>4096</td><td>等于 NOR 擦除扇区；不能大于可擦除块</td></tr><tr><td>block_count</td><td>1024</td><td>4 MiB ÷ 4 KiB；实际分区要扣除 bootloader/其他区</td></tr><tr><td>read_size / prog_size</td><td>256 / 256</td><td>与 NOR 页一致；过大会浪费缓存，过小会降低吞吐</td></tr><tr><td>cache_size</td><td>256 或 512</td><td>至少容纳一次页编程；与 prog_size 对齐</td></tr><tr><td>lookahead</td><td>16 B（覆盖 128 块）</td><td>分配器预读位图；太小会增加扫描，太大占 RAM</td></tr><tr><td>block_cycles</td><td>500（建议区间量级）</td><td>元数据块换出阈值；−1 关闭磨损均衡，0 在新版本中会被断言拒绝</td></tr><tr><td>disk_version</td><td>2.1（对应 v2）</td><td>与工具链、固件升级前的磁盘版本兼容性要一起验证</td></tr></tbody></table></div><h2 id="可运行-demo-47-字节提交的-48-个断点" tabindex="-1">可运行 Demo：47 字节提交的 48 个断点 <a class="header-anchor" href="#可运行-demo-47-字节提交的-48-个断点" aria-label="Permalink to &quot;可运行 Demo：47 字节提交的 48 个断点&quot;">​</a></h2><p> 下面的脚本用 Python 标准库模拟 NOR 的“只能 1→0、按页擦除”，实现一个极简的元数据对：每条记录带 2 字节魔数、4 字节版本号、2 字节长度、负载与 4 字节 CRC32；每次提交先擦除备用块再写新记录。它用 47 字节的记录扫过 0 到 47 字节的每一个写断点，检验挂载时是否只能看到“上一版”或“完整新版”，再看“先擦旧块”的反例、GC 写放大公式与磨损分布。运行环境 Python 3.10+，命令 <code>python fs03_demo.py</code>。 </p><pre><code># fs03_demo.py · 仅标准库；输出见下方
import zlib, struct, random
BLOCK = 4096

def encode(rev, payload):
    hdr = b&#39;LF&#39; + struct.pack(&#39;&lt;IH&#39;, rev, len(payload)) + payload
    return hdr + struct.pack(&#39;&lt;I&#39;, zlib.crc32(hdr) &amp; 0xFFFFFFFF)

def decode(block):
    d = bytes(block)
    if d[:2] != b&#39;LF&#39;:
        return None
    rev, ln = struct.unpack_from(&#39;&lt;IH&#39;, d, 2)
    if ln &gt; BLOCK - 12:
        return None
    if zlib.crc32(d[:8 + ln]) &amp; 0xFFFFFFFF != struct.unpack_from(&#39;&lt;I&#39;, d, 8 + ln)[0]:
        return None
    return rev, d[8:8 + ln]

def program_prefix(block, rec, k):
    # NOR 只能 1 -&gt; 0；模拟写到第 k 个字节时掉电
    for i in range(min(k, len(rec))):
        assert (block[i] &amp; rec[i]) == rec[i], &#39;bit 0-&gt;1 forbidden&#39;
        block[i] &amp;= rec[i]

def recover(b0, b1):
    cands = []
    for i, b in enumerate((b0, b1)):
        r = decode(b)
        if r:
            cands.append((r[0], r[1], i))
    return max(cands) if cands else None

new_state = b&#39;{&quot;files&quot;:[&quot;a.txt&quot;,&quot;b.txt&quot;],&quot;rev&quot;:2}&#39;
r1, r2 = encode(1, b&#39;{&quot;files&quot;:[&quot;a.txt&quot;],&quot;rev&quot;:1}&#39;), encode(2, new_state)
b0 = bytearray(b&#39;\\xFF&#39; * BLOCK); program_prefix(b0, r1, len(r1))
L = len(r2)
res = []
for k in range(L + 1):
    b1 = bytearray(b&#39;\\xFF&#39; * BLOCK); program_prefix(b1, r2, k)
    got = recover(b0, b1); res.append(got[0] if got else None)
print(&#39;metadata pair: record_len=%d, torn k=0..%d -&gt; old=%d new=%d invalid=%d&#39; % (
    L, L - 1, res[:L].count(1), res[:L].count(2), res[:L].count(None)))
print(&#39;complete k=%d -&gt; rev=%d, payload=%s&#39; % (L, res[L], new_state.decode()))

# 反例：先擦旧块再写新块
b0e = bytearray(b&#39;\\xFF&#39; * BLOCK); b1t = bytearray(b&#39;\\xFF&#39; * BLOCK); program_prefix(b1t, r2, L - 7)
print(&#39;counterexample erase-old-first: recover =&#39;, recover(b0e, b1t))

# 随机 2000 次提交，每次随机断点；检验只会回到 old 或 new
rng = random.Random(7); cur = 1; lost = bad = 0
cur_rec = encode(cur, b&#39;{&quot;v&quot;:%d}&#39; % cur)
active = bytearray(b&#39;\\xFF&#39; * BLOCK); program_prefix(active, cur_rec, len(cur_rec))
for _ in range(2000):
    nxt = cur + 1; nrec = encode(nxt, b&#39;{&quot;v&quot;:%d}&#39; % nxt)
    other = bytearray(b&#39;\\xFF&#39; * BLOCK); k = rng.randrange(len(nrec) + 1)
    program_prefix(other, nrec, k)
    got = recover(active, other)
    if got is None:
        lost += 1
    elif got[0] == cur:
        pass
    elif got[0] == nxt:
        cur = nxt; active = other
    else:
        bad += 1
print(&#39;random 2000 commits: lost=%d bad=%d final_rev=%d&#39; % (lost, bad, cur))

# 解析式：随机回收下 GC 写放大，及 10% 预留对有效利用率的影响
print(&#39;GC write amplification (random victim):&#39;)
for u in (0.50, 0.80, 0.90):
    print(&#39;  util=%.2f  WA=1/(1-u)=%.1f&#39; % (u, 1 / (1 - u)))
for data in (0.70, 0.80):
    u = data / 0.90
    print(&#39;  data=%.0f%% of user space, reserve 10%% -&gt; u_eff=%.3f, WA=%.1f&#39; % (data * 100, u, 1 / (1 - u)))

# 磨损分布玩具模型：20000 次提交，每次擦除一个块（4 MiB NOR = 1024 个 4 KiB 块）
def wear(n, commits, policy):
    ec = [0] * n
    for i in range(commits):
        b = (i % 2) if policy == &#39;hot2&#39; else (i % n)
        ec[b] += 1
    return max(ec), min(ec)
for pol in (&#39;hot2&#39;, &#39;round&#39;):
    mx, mn = wear(1024, 20000, pol)
    print(&#39;wear policy=%-5s max_erase=%d min_erase=%d&#39; % (pol, mx, mn))</code></pre><p> 实际运行输出如下。注意 47 字节记录在 0–46 的每个断点都只能恢复出版本 1，只有 47 字节全部写完才看到版本 2；2000 次随机断点里没有一次出现“无法恢复”或“恢复出第三版”。<code>erase-old-first</code> 的反例则直接返回 None——如果实现先擦除旧块再写新块，掉电后两个块都不完整，挂载就没有可用的元数据。 </p><pre><code>metadata pair: record_len=47, torn k=0..46 -&gt; old=47 new=0 invalid=0
complete k=47 -&gt; rev=2, payload={&quot;files&quot;:[&quot;a.txt&quot;,&quot;b.txt&quot;],&quot;rev&quot;:2}
counterexample erase-old-first: recover = None
random 2000 commits: lost=0 bad=0 final_rev=114
GC write amplification (random victim):
  util=0.50  WA=1/(1-u)=2.0
  util=0.80  WA=1/(1-u)=5.0
  util=0.90  WA=1/(1-u)=10.0
  data=70% of user space, reserve 10% -&gt; u_eff=0.778, WA=4.5
  data=80% of user space, reserve 10% -&gt; u_eff=0.889, WA=9.0
wear policy=hot2  max_erase=10000 min_erase=0
wear policy=round max_erase=20 min_erase=19</code></pre><p> 这份输出还暴露了两个容易被误读的地方。第一，<code>torn k=0..46 -&gt; old=47</code> 说明“坏块”不一定要修复：旧块仍是完整版本，挂载时忽略新块即可；但下一次提交必须擦除这个坏块再重写，所以挂载后首次写入可能多一次擦除。第二，<code>random 2000 commits ... final_rev=114</code> 中，掉电的提交没有推进版本号，下一次提交仍从当前有效版本前进一步，不会留下“版本号空洞”；如果实现允许版本号跳过，CRC 通过但内容不完整，旧块又已擦除，就会丢失。别把“重试提交”写成“把同一份记录再写一遍旧块”：NOR 的 1→0 特性要求先擦除，否则 CRC 永远算不对。 </p><h2 id="写放大、gc-与磨损账-80-占用为什么是红线" tabindex="-1">写放大、GC 与磨损账：80% 占用为什么是红线 <a class="header-anchor" href="#写放大、gc-与磨损账-80-占用为什么是红线" aria-label="Permalink to &quot;写放大、GC 与磨损账：80% 占用为什么是红线&quot;">​</a></h2><p> 对日志结构/写时复制的闪存文件系统，随机覆盖的稳态写放大可以近似为 <code>WA ≈ 1 / (1 − u)</code>，其中 u 是介质中有效数据占比（含预留空间修正）。u 越高，GC 需要搬移的活页越多：u=0.5 时每写入 1 字节约搬 1 字节，u=0.8 时搬 4 字节，u=0.9 时搬 9 字节。再留 10% 预留（例如 4 MiB 的 1024 块中空出 102 块），当用户数据占满 80% 时，实际有效利用率达到 0.889，WA 接近 9。也就是说，看似“还有 20% 空闲”，GC 已经开始把写寿命和延迟吃掉了。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 利用率、写放大与预留的构造算例（条件：随机覆盖、随机选择回收块、无热冷分离；仅用于量级判断，实际值受分配策略与负载影响）</caption><thead><tr><th>用户数据 / 可用容量</th><th>无预留时 u</th><th>WA = 1/(1−u)</th><th>说明</th></tr></thead><tbody><tr><td>50%</td><td>0.50</td><td>2.0</td><td>仍有充足空闲块，GC 少见</td></tr><tr><td>70%</td><td>0.70</td><td>3.3</td><td>可接受；SPIFFS 文档建议的稳定区间附近</td></tr><tr><td>80%</td><td>0.80</td><td>5.0</td><td>GC 频繁，写延迟与写放大明显</td></tr><tr><td>90%</td><td>0.90</td><td>10.0</td><td>接近写满，容易进入 GC 抖动</td></tr><tr><td>80% 且留 10% 预留</td><td>0.889</td><td>约 9.0</td><td>“留了余量”不等于“GC 轻松”</td></tr></tbody></table></div><p> 磨损账要按“块”而不是“总字节”来算。4 MiB NOR、4 KiB 块、10 万次 P/E 的标称总擦写量是 4 MiB × 100,000 ≈ 390.6 GiB（按闪存写入计）。如果每天写入 1 MiB 主机数据、WA 取 3，8 年下来是 8.8 GiB 左右，只占 2.2%——这是<a href="/embedded/14-protocol-stacks/filesystem-selection.html">选型篇</a>里的 S1。但若元数据始终落在固定的两个块上（例如把 <code>LFS_BLOCK_CYCLES</code> 关闭），每天 500 次配置提交就意味着每块每天约 250 次擦除，10 万次只够约 400 天。下面的玩具模型把这一点推到极端：20,000 次提交只擦两个块时，最大擦除次数是 10,000；全盘轮转时只有 20。 </p><pre><code>磨损账（4 MiB NOR = 1024 个 4 KiB 块，每次提交擦 1 块，共 20,000 次）
  固定两块的“元数据对”：每块 10,000 次擦除
    按 10 万次 P/E：寿命消耗 10%；按 1 万次 P/E 的低耐久器件：直接写穿
  全盘轮转分配：每块约 20 次擦除（max 20，min 19）
  实际 LittleFS：元数据对按 block_cycles 换出，数据块按分配器轮转，
    既不是固定两块，也不是理想轮转；必须用 lfs 的块遍历/统计与台架实测核对。
  若 WA 从 3 涨到 9（80% 占用 + 10% 预留）：
    同样 8 年写入的“闪存写入量”变为 3 倍，寿命余量也按 1/3 缩水。</code></pre><p> 这解释了为什么“掉电安全”只是 LittleFS 的一半故事。另一半是“持续可写”：分区不要长期跑在 85% 以上；日志要限长并轮转；配置类写入要合并；不要用同步小写去冲 GC。SPIFFS 文档把稳定使用率说成约 75%，LittleFS 虽然更高效，也建议把 15%–20% 的空闲当作长期基线，而不是等到写入失败才清理。GC 还带来延迟：一次 4 KiB 擦除的几十到几百毫秒，对 1 kHz 的控制环就是灾难；所以高优先级任务不要直接触发文件写入，把日志与持久化放到低优先级任务或独立缓冲区。 </p><h2 id="失效反例-先擦旧块再写新块-掉电后两块都不可用" tabindex="-1">失效反例：先擦旧块再写新块，掉电后两块都不可用 <a class="header-anchor" href="#失效反例-先擦旧块再写新块-掉电后两块都不可用" aria-label="Permalink to &quot;失效反例：先擦旧块再写新块，掉电后两块都不可用&quot;">​</a></h2><p><strong>现象</strong>：某设备的 2 MiB NOR 配置区在实验室连续 500 次随机掉电中，出现约 2% 的“启动后配置全丢、只能回出厂值”。拆出镜像看，两个 4 KiB 元数据块里都没有能通过 CRC 的记录：一块全 0xFF，另一块写了一半。业务代码说“我们每次写完都做 CRC”，但问题发生在双块之间，而不是 CRC 本身。 </p><p><strong>根因</strong>：实现把“双元数据块”写成了“先擦旧块，再写新块”，或者虽写了新块，但擦旧块的时机在新块提交之前。只要掉电落在“旧块已擦除、新块未写完”的窗口，两个块就同时没有完整版本。另一种常见写错是把记录写成定长并“覆盖更新”：NOR 上覆盖会把 1 写成 0，最后 CRC 永远不对，只能在下次挂载时丢弃。只要不按“旧块保持有效，直到新块完整提交”的顺序执行，双块就只是两份会同时损坏的副本。 </p><p><strong>验证</strong>：按写入的字节偏移逐一断电（例如用可控电源或调试器触发复位），每次上电后跑挂载与 CRC 校验，统计“回到旧版 / 完整新版 / 两者皆无”。也检查首次挂载后的第一次写入是否会因为上次留了半写块而多一次擦除；在 GC 或元数据换出时同样注入一次。对 SPIFFS，要额外测高占用下的 GC：填到 85%、90%、95%，再压重复覆盖写入，记录单次写入最大耗时与失败次数。 </p><p><strong>对策</strong>：如果要自己实现双块存储，严格按“擦除备用块 → 写新记录 → 校验 → 更新内存中的当前块号”的顺序，并让旧块在验证完成前一直保留；挂载时扫描两块，选择通过校验且版本号更高者。更稳妥的做法是直接用 LittleFS，不要自己重造元数据对；如果必须自己写，至少覆盖“掉电在擦除、写入、校验每一点”的测试。对已使用 SPIFFS 的产品，优先迁移到 LittleFS，或在 ≤75% 占用与受控写入频率下运行并接受 GC 长延迟，别把 SPIFFS 当作“实时可写”的存储。 </p><div class="callout warn"><div class="callout-title">掉电测试不能只测“还能开机”</div><p> 设备能启动、能挂载 LittleFS，并不代表配置是最近的、日志没有丢。验收必须检查“业务状态”：配置版本号是否单调、回退是否符合预期、上一次已同步的日志是否仍在、GC 后可用块数是否回到基线。对于“掉电后必须回到旧版且旧版可用”的承诺，还要明确业务允许丢失的时间窗口，再与文件系统的提交点对齐。 </p></div><h2 id="验收清单-在-nor-上验证掉电安全" tabindex="-1">验收清单：在 NOR 上验证掉电安全 <a class="header-anchor" href="#验收清单-在-nor-上验证掉电安全" aria-label="Permalink to &quot;验收清单：在 NOR 上验证掉电安全&quot;">​</a></h2><p> 下面清单按“镜像 → 写入路径 → GC/磨损 → 恢复”排列，适用于 MCU 裸机 + LittleFS、RTOS 与 Linux MTD 上的 LittleFS。每项都应留下日志或串口输出，不能只在评审会上口头确认。 </p><ol class="steps"><li><strong>确认 NOR 参数与分区。</strong>查手册核对页大小、擦除块、P/E、容量；分区偏移与大小按块对齐；bootloader 不写配置区。</li><li><strong>核对 LittleFS 配置。</strong><code>block_size</code> 等于擦除块；<code>read_size</code>、<code>prog_size</code>、<code>cache_size</code> 与页大小匹配；<code>block_count</code> 与分区容量一致；不要把 <code>block_cycles</code> 设成 −1 或超大值。</li><li><strong>验证挂载与版本。</strong>写入配置版本 N 并同步；断电重启后读回版本 N 或 N−1（按需求），且 CRC 通过；版本号不会跳号或倒退到更旧版本。</li><li><strong>逐字节掉电扫描。</strong>对一次记录提交的每个写偏移注入掉电；每次恢复后应只能看到旧版或完整新版，且首次写入仍能成功。</li><li><strong>随机提交压测。</strong>在业务频率下做数千次随机断电（写日志、改配置、GC 中）；统计恢复失败、数据版本与日志条数。</li><li><strong>GC 与高占用。</strong>填充至 70%、80%、85%、90%，重复覆盖写入并测最坏延迟、失败次数与可用块；确认日志轮转后占用能回落。</li><li><strong>磨损分布。</strong>用块遍历或统计接口记录各块擦除次数（或读取器件的擦除计数）；确认没有少数块远高于其余块，<code>block_cycles</code> 生效。</li><li><strong>恢复与升级。</strong>验证坏块、写失败、断电后镜像损坏时的恢复路径；升级前备份配置；升级后能挂载旧磁盘版本或完成格式迁移。</li></ol><p> 最后给一个判断边界：LittleFS 适合“单设备、小容量、配置与日志、允许回退到上一提交点”的场景；它不提供跨文件事务，也不解决业务层“配置 + 日志 + 标志位必须一起生效”的需求。后者要在应用层用版本号、双副本或事务日志组合；而如果介质换成 eMMC 或 raw NAND，选型与结构都要换——见<a href="/embedded/14-protocol-stacks/ext4-overlayfs.html">ext4 与 overlayfs</a>及<a href="/embedded/14-protocol-stacks/ubifs-ubi.html">UBI/UBIFS</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><div class="sources"><ul><li><b>A</b>：JEDEC JESD216《Serial Flash Discoverable Parameters》与器件原厂 SPI NOR 数据手册（串行 NOR 的页编程、扇区擦除、P/E 次数、数据保持力与写保护定义）；具体型号的 4 KiB 扇区、256 B 页与 10 万次擦写为常见量级示例，量产以 BOM 型号手册为准。</li><li><b>A</b>：Linux 内核 MTD 子系统源码与文档（<code>drivers/mtd/spi-nor/</code>、<code>drivers/mtd/</code> 的擦除/编程接口及 <code>Documentation/driver-api/</code> 中的 MTD/NAND 相关文档，以所用内核版本为准）；用于说明 NOR 擦除/编程与坏块语义。</li><li><b>B</b>：littlefs 官方仓库的 <code>DESIGN.md</code>、<code>SPEC.md</code> 与 <code>lfs.h</code>：元数据对、CRC、CTZ 跳表、分配器与 <code>block_cycles</code>（500 为建议值；−1 关闭，0 在新版中会被断言拒绝）。</li><li><b>B</b>：SPIFFS 上游仓库的 <code>README.md</code> 与设计文档（页头、对象索引、GC、无目录，以及上游长期不活跃的现状）；用于现有项目维护与迁移判断。</li><li><b>B</b>：Espressif ESP-IDF 编程指南的 “SPIFFS 文件系统” 章节：SPIFFS 约 75% 的稳定使用上限、空间不足时 GC 多次扫描导致写入耗时数秒、<code>SPIFFS_GC_MAX_RUNS</code> 的语义。</li><li><b>C</b>：Rosenblum &amp; Ousterhout，“The Design and Implementation of a Log-Structured File System”，ACM Transactions on Computer Systems，1992；用于日志结构文件系统的清理与写放大分析。本文的 <code>WA = 1/(1−u)</code> 为简化模型，不是 LittleFS 的精确实现。</li><li><b>D</b>：本文的 47 字节记录、48 个断点、2000 次随机提交、磨损分布与“先擦旧块”反例均为构造模型（Python 实际运行），不代表某款 NOR 或某个 LittleFS 版本的实测；量产前需在目标闪存与文件系统版本上重跑。截至 2026-12，LittleFS/SPIFFS 与内核文档可能更新，以官方最新版为准。</li></ul></div>`,42)])])}const u=e(a,[["render",n]]);export{b as __pageData,u as default};
