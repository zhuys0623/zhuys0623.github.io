import{_ as e,o,c as s,a6 as a}from"./chunks/framework.CQJJZeXE.js";const T=JSON.parse('{"title":"USB Mass Storage：BOT、SCSI 与把 Flash 做成 U 盘","description":"讲清 USB Mass Storage 的 BOT 事务、CBW/CSW、SCSI 命令子集与 LUN 映射，说明把 Flash 暴露为 U 盘时的写缓存、掉电一致性、写保护与容量边界，并给出可运行的 BOT/SCSI 状态机 Demo。","frontmatter":{"title":"USB Mass Storage：BOT、SCSI 与把 Flash 做成 U 盘","description":"讲清 USB Mass Storage 的 BOT 事务、CBW/CSW、SCSI 命令子集与 LUN 映射，说明把 Flash 暴露为 U 盘时的写缓存、掉电一致性、写保护与容量边界，并给出可运行的 BOT/SCSI 状态机 Demo。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/usb-msc.md","filePath":"embedded/14-protocol-stacks/usb-msc.md","lastUpdated":1798165895000}'),d={name:"embedded/14-protocol-stacks/usb-msc.md"};function n(r,t,c,l,S,u){return o(),s("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · Mass Storage</div><h1>USB Mass Storage：BOT、SCSI 与把 Flash 做成 U 盘</h1><p class="doc-lead"> “把 Flash 做成 U 盘”听起来只需要在读命令时返回数据、写命令时写进 Flash，但主机看到的不是原始存储，而是一台 SCSI 磁盘：每条命令由 31 字节 CBW 送入，数据在批量端点上搬运，13 字节 CSW 收尾；掉电时最先丢的往往不是数据包，而是缓存与 Flash 映射的提交顺序。本页从 BOT 事务与 SCSI 命令子集讲到缓存、写保护与容量边界，并用一段 Python 复现 CBW/CSW、UNIT ATTENTION、phase error 恢复和“写成功但未 flush”的断电丢数。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-USB-03</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：USB 存储设备固件 / Flash 映射 / 主机存储栈</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 一个常见的误解是：USB 存储就是“把块设备通过 USB 线延长”。其实主机侧看到的是一块 SCSI 磁盘（Linux 下为 <code>/dev/sdX</code>，Windows 下为“磁盘驱动器”），USB 只负责把 SCSI 命令块与数据可靠搬运；文件系统由主机挂载，簇链、目录项和日志都在主机侧生成。设备固件要做的是：正确接收并执行 SCSI 命令，把逻辑块映射到 Flash，处理错误与复位，最后在掉电时尽量保证块级数据不被写坏。主机文件系统损坏与设备块损坏是两回事，但现场表现常常混在一起：拔盘后文件打不开，既可能是主机没 flush，也可能是设备提前回了“写成功”。 </p><p> 第 1 篇已经讲过描述符、端点与控制传输，第 2 篇说明了批量端点与字节流；本页聚焦存储类：BOT（Bulk-Only Transport）的三段事务、CBW/CSW 的字段与错误码、SCSI 命令子集、LUN 与容量、写缓存与掉电语义。文件系统层面的簇链、FAT 表与 fsck 请对照<a href="/embedded/03-linux/storage-filesystems.html">《存储与文件系统》</a>和<a href="/embedded/14-protocol-stacks/usb-2-stack-overview.html">《USB 2.0 协议栈全景》</a>。若你的产品用 eMMC 并内置 FTL，设备侧仍要实现 BOT/SCSI，只是“扇区到物理页”的映射由 eMMC 内部完成；若直接用裸 NAND，映射与坏块管理必须由固件承担。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> USB Mass Storage 不是文件系统协议，而是“用 USB 批量端点搬运 SCSI 命令与块数据”。<strong>CBW 声明方向、长度与 CDB，CSW 回报残差与状态</strong>；设备一次只处理一条命令。真正决定现场可靠性的是三件事：<strong>错误状态机是否完整</strong>（UNIT ATTENTION、CHECK CONDITION、phase error、reset recovery），<strong>写缓存是否诚实</strong>（<code>SYNCHRONIZE CACHE</code> 必须等到非易失介质提交完成再回 CSW），<strong>Flash 映射是否掉电安全</strong>（擦除块映射、FTL/日志与坏块管理）。容量、写保护与 removable 位属于同一套契约，不能只实现“能读能写”。 </p></div><h2 id="三层模型-bot-搬运、scsi-命令与-flash-介质" tabindex="-1">三层模型：BOT 搬运、SCSI 命令与 Flash 介质 <a class="header-anchor" href="#三层模型-bot-搬运、scsi-命令与-flash-介质" aria-label="Permalink to &quot;三层模型：BOT 搬运、SCSI 命令与 Flash 介质&quot;">​</a></h2><p> USB Mass Storage 类在接口层的标准组合是：<code>bInterfaceClass=0x08</code>（Mass Storage）、<code>bInterfaceSubClass=0x06</code>（SCSI transparent command set）、<code>bInterfaceProtocol=0x50</code>（Bulk-Only Transport）。配置里通常只有一个接口、两个批量端点（一个 IN、一个 OUT），没有中断端点；主机通过这两个端点完成所有 CBW、数据与 CSW。BOT 的设计目标很简单：不定义复杂的 USB 事务，把命令与数据都当成批量数据搬运，靠 CBW/CSW 划界。 </p><p> 在 BOT 之上跑的是 SCSI 命令集。主机在枚举后会先发 <code>INQUIRY</code> 了解设备类型与可移动属性，用 <code>READ CAPACITY(10)</code> 获取最后一个 LBA 与块长，用 <code>TEST UNIT READY</code> 判断设备是否就绪，用 <code>REQUEST SENSE</code> 取错误细节；随后文件系统与磁盘层会发 <code>READ(10)</code>、<code>WRITE(10)</code>、<code>SYNCHRONIZE CACHE(10)</code>、<code>PREVENT ALLOW MEDIUM REMOVAL</code>、<code>START STOP UNIT</code> 等命令。设备不必实现 SCSI 全集，但必须正确处理“探测—读写—刷新—弹出”这条链上的命令，并对不支持的 opcode 回 <code>CHECK CONDITION</code> + <code>ILLEGAL REQUEST</code>，而不是沉默或返回任意数据。 </p><p> 最底层才是 Flash 介质。SCSI 的 LBA 是 512 字节逻辑块，而 NOR/NAND 的擦除块通常是 4 KB 到数 MB；一次 512 字节写往往需要读改写整个擦除块。裸 NAND 还带坏块、ECC、磨损与掉电时的 program disturb。如果设备把这些细节全暴露给“直接读写 LBA”的实现，文件系统一次目录更新就可能触发跨块搬迁；掉电落在擦除或编程中间时，损坏范围可能超出主机刚写的那 512 字节。BOT/SCSI 层要正确，Flash 层必须提供原子块更新或日志式映射，两者缺一不可。 </p><div class="table-wrap"><table class="data"><caption>表 1 · USB Mass Storage 的三层职责与典型失败（条件：单接口 BOT/SCSI 设备，块长 512 B；UAS 或多 LUN 设备另论）</caption><thead><tr><th>层次</th><th>主机侧</th><th>设备侧</th><th>典型失败现象</th><th>证据位置</th></tr></thead><tbody><tr><td>USB 传输层</td><td>批量 OUT 发 CBW、批量 IN/OUT 传数据、批量 IN 收 CSW</td><td>按 BOT 状态机接收/发送；处理 STALL、短包与复位</td><td>枚举成功但读写挂起；CSW 标签错乱</td><td>USB 抓包、<code>dmesg</code>、主机存储错误日志</td></tr><tr><td>SCSI 命令层</td><td>发起 INQUIRY/READ/WRITE/SYNCHRONIZE CACHE 等 CDB</td><td>解析 CDB、返回数据/状态、维护 sense 与 UNIT ATTENTION</td><td>CHECK CONDITION 未被处理；主机重试风暴；容量识别错误</td><td>SCSI 日志、<code>usbmon</code>、主机 <code>dmesg</code></td></tr><tr><td>逻辑块与 Flash 层</td><td>按 LBA 读写 512 B 块，要求写后读一致</td><td>缓存、映射、擦写、坏块、掉电原子性</td><td>拔盘后文件损坏；扇区读出旧数据；越写越慢</td><td>Flash 逻辑分析、文件哈希、fsck、掉电测试</td></tr></tbody></table></div><h2 id="cbw-与-csw-31-字节命令块和-13-字节完成块" tabindex="-1">CBW 与 CSW：31 字节命令块和 13 字节完成块 <a class="header-anchor" href="#cbw-与-csw-31-字节命令块和-13-字节完成块" aria-label="Permalink to &quot;CBW 与 CSW：31 字节命令块和 13 字节完成块&quot;">​</a></h2><p> CBW（Command Block Wrapper）固定 31 字节，由主机通过批量 OUT 发出：<code>dCBWSignature</code> 为 0x43425355（字节序 55 53 42 43，ASCII “USBC”）；<code>dCBWTag</code> 由主机递增或随机选择，设备必须在 CSW 中原样回传；<code>dCBWDataTransferLength</code> 声明本次命令数据阶段将传输多少字节；<code>bmCBWFlags</code> 的 bit 7 表示数据方向（1 为设备到主机 IN，0 为主机到设备 OUT）；<code>bCBWLUN</code> 指定逻辑单元号；<code>bCBWCBLength</code> 为 CDB 的有效长度（1–16）；最后 16 字节是 SCSI CDB。设备先校验签名、LUN 与长度，再按 CDB 类型接收或发送数据。 </p><p> CSW（Command Status Wrapper）固定 13 字节，由设备通过批量 IN 返回：<code>dCSWSignature</code> 为 0x53425355（字节序 55 53 42 53，ASCII “USBS”）；<code>dCSWTag</code> 必须等于对应 CBW 的 tag；<code>dCSWDataResidue</code> 是主机声明长度与实际传输长度之差；<code>bCSWStatus</code> 为 0x00 成功、0x01 命令失败（CHECK CONDITION）、0x02 phase error。BOT 规范要求 CBW 与 CSW 各自作为一次完整的批量传输发送，不能把 CBW 拆成两包，也不能在数据阶段没结束前先发 CSW；数据残差让主机发现短读/短写，而不是盲目相信命令“成功”。 </p><pre><code>CBW（31 字节，主机 -&gt; 设备，批量 OUT）：
偏移  长度  字段                    示例（READ(10) LBA=2, 2 blocks, 1024 B）
0     4     dCBWSignature           55 53 42 43      (&quot;USBC&quot;)
4     4     dCBWTag                 01 00 00 00      (tag=1)
8     4     dCBWDataTransferLength  00 04 00 00      (0x400 = 1024)
12    1     bmCBWFlags              80               (bit7=1: IN)
13    1     bCBWLUN                 00
14    1     bCBWCBLength            0A               (CDB 10 字节)
15    16    CBWCB                  28 00 00 00 00 02 00 00 00 02 00 ...
CSW（13 字节，设备 -&gt; 主机，批量 IN）：
0     4     dCSWSignature           55 53 42 53      (&quot;USBS&quot;)
4     4     dCSWTag                 01 00 00 00      (与 CBW 相同)
8     4     dCSWDataResidue         00 00 00 00      (无残差)
12    1     bCSWStatus              00               (0x00=PASS, 0x01=FAILED, 0x02=PHASE ERROR)

BOT 类请求（发往接口，wIndex=接口号）：
Bulk-Only Mass Storage Reset  21 FF 00 00 00 00 00 00    bRequest=0xFF, 无数据
Get Max LUN                   A1 FE 00 00 00 00 01 00    返回 1 字节，最大 LUN 索引（单 LUN 通常为 0）</code></pre><p> CBW 的 tag 是主机用来把 CSW 与命令配对的关键。如果设备在错误路径上回了旧 tag、或者在 phase error 之后没有清空状态就继续收下一条 CBW，主机就会把旧 CSW 当成新命令的完成，出现“命令错位”或读写超时。BOT 没有原生的命令队列，主机一次只允许一条未完成命令；tag 的作用正是复位恢复时区分“旧命令的迟到 CSW”和“新命令的 CSW”。设备固件最好把“当前命令上下文”完整保存在一个结构里，收到复位请求或新 CBW 时明确作废旧上下文。 </p><h2 id="scsi-命令子集-探测、读写、刷新与弹出" tabindex="-1">SCSI 命令子集：探测、读写、刷新与弹出 <a class="header-anchor" href="#scsi-命令子集-探测、读写、刷新与弹出" aria-label="Permalink to &quot;SCSI 命令子集：探测、读写、刷新与弹出&quot;">​</a></h2><p> 主机对一块 USB 磁盘的探测顺序通常是：<code>INQUIRY</code> → <code>TEST UNIT READY</code> → <code>REQUEST SENSE</code>（如需要）→ <code>READ CAPACITY(10)</code> → <code>MODE SENSE(6)</code> → 读分区表/文件系统。此后才进入块读写。设备不需要实现所有 SCSI 命令，但若某个探测命令缺失，主机可能把它判为“无介质”或“未就绪”；若 <code>READ CAPACITY(10)</code> 的最后一个 LBA 算错，主机可能把整盘容量少算或多算一个扇区，分区表或文件系统就会报“超出设备边界”。 </p><p><code>INQUIRY</code> 的标准 36 字节响应里，byte 0 的外设类型 0x00 表示直接访问块设备；byte 1 的 bit 7 是 removable（可移动介质）；byte 2 是 SCSI 版本；byte 4 是 additional length（标准 36 字节时为 31）；bytes 8–15、16–31、32–35 分别是 vendor、product、revision，通常用空格补齐。很多主机工具用 removable 位决定“这是 U 盘还是固定盘”，Windows 的可移动磁盘策略、Linux 的 <code>sd</code> 行为都可能随之变化，产品要按真实定位设置，不要为了“看起来像硬盘”随意清零。 </p><p><code>READ CAPACITY(10)</code> 返回 8 字节：前 4 字节是最后一个可寻址 LBA（大端），后 4 字节是块长（大端，通常 512）。容量不是直接返回字节数，主机用 <code>(last_lba + 1) × block_length</code> 计算总容量；这里最容易出现 off-by-one：设备有 64 个扇区时应返回 <code>last_lba=63</code>，返回 64 会让主机认为有 65 个扇区，或让分区工具多写一个扇区后撞到 ILLEGAL REQUEST。大于 2 TiB 的介质需要 <code>READ CAPACITY(16)</code> 或更完整的 SBC 支持；本文 64 扇区的 Demo 只用 10 字节版本。 </p><p><code>READ(10)</code> 与 <code>WRITE(10)</code> 的 CDB 都是 10 字节：byte 0 是 opcode（0x28/0x2A），byte 1 是标志位，bytes 2–5 是 4 字节大端 LBA，byte 6 是 group number，bytes 7–8 是 2 字节大端传输块数，byte 9 是 control。主机可以一次传多个连续块；设备必须按 CBW 声明的 <code>dCBWDataTransferLength</code> 与 CDB 的块数一致地收发数据。<code>SYNCHRONIZE CACHE(10)</code>（0x35）没有数据阶段，设备必须等写缓存全部提交非易失介质后再回 CSW PASS；这是“安全删除硬件”能否真正成立的协议基础。 </p><pre><code>常用 CDB（十六进制；LBA 与块数均为大端）：
TEST UNIT READY (0x00, 6 B):        00 00 00 00 00 00
REQUEST SENSE  (0x03, 6 B):        03 00 00 00 12 00          （18 字节固定格式响应）
INQUIRY        (0x12, 6 B):        12 00 00 00 24 00          （36 字节标准响应）
READ CAPACITY  (0x25, 10 B):       25 00 00 00 00 00 00 00 00 00
READ(10)       (0x28, 10 B):       28 00 | LBA[4] | 00 | N[2] | 00    （N 为块数）
WRITE(10)      (0x2A, 10 B):       2A 00 | LBA[4] | 00 | N[2] | 00
SYNCHRONIZE CACHE(10) (0x35):      35 00 00 00 00 00 00 00 00 00
PREVENT ALLOW MEDIUM REMOVAL (0x1E): 1E 00 00 00 00 00          （cdb[4] bit0=prevent）

示例：READ(10) LBA=2, N=2 -&gt; 28 00 00 00 00 02 00 00 00 02 00
      最后一个 LBA 为 63 的 64 扇区盘，容量 = 64 * 512 = 32768 B</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · U 盘最小 SCSI 命令集与失败语义（条件：SCSI 透明命令集 + BOT；只列常见必做命令，厂商扩展另计）</caption><thead><tr><th>命令</th><th>Opcode</th><th>CDB / 数据阶段</th><th>典型响应</th><th>设备必须处理的失败</th></tr></thead><tbody><tr><td>TEST UNIT READY</td><td>0x00</td><td>6 B；无数据</td><td>PASS，或 CHECK CONDITION（含 UNIT ATTENTION/NOT READY）</td><td>上电/复位/介质变化后的首条命令要报告 UNIT ATTENTION；未初始化完回 NOT READY</td></tr><tr><td>REQUEST SENSE</td><td>0x03</td><td>6 B；IN 18 B</td><td>18 字节固定格式 sense</td><td>sense key、ASC/ASCQ 要对应上一条失败原因；取走后清理或更新</td></tr><tr><td>INQUIRY</td><td>0x12</td><td>6 B；IN 36 B</td><td>设备类型、removable、vendor/product/revision</td><td>不要返回全零；长度与 EVPD/CMDDT 处理正确；不支持可选页时明确报错</td></tr><tr><td>READ CAPACITY(10)</td><td>0x25</td><td>10 B；IN 8 B</td><td>last LBA + 块长（512）</td><td>容量为 0 或介质未就绪时按规范回报；避免 LBA 溢出与 off-by-one</td></tr><tr><td>READ(10)</td><td>0x28</td><td>10 B；IN 数据</td><td>数据 + CSW；残差为 0 或实际差</td><td>LBA 越界 → ILLEGAL REQUEST/0x21；块数为 0 或超长；数据长度与 CBW 不一致</td></tr><tr><td>WRITE(10)</td><td>0x2A</td><td>10 B；OUT 数据</td><td>CSW；写入成功/失败</td><td>写保护 → DATA PROTECT；介质错 → MEDIUM ERROR；掉电前不得谎报已持久化</td></tr><tr><td>SYNCHRONIZE CACHE(10)</td><td>0x35</td><td>10 B；无数据</td><td>CSW，等缓存落盘后回 PASS</td><td>写缓存必须在此真正提交；提交失败要回 CHECK CONDITION 并保留错误证据</td></tr><tr><td>PREVENT ALLOW</td><td>0x1E</td><td>6 B；无数据</td><td>PASS；记录 prevent 标志</td><td>主机可阻止弹出；收到 START STOP UNIT 时按状态处理</td></tr></tbody></table></div><h2 id="状态机与错误恢复-unit-attention、check-condition-与-phase-error" tabindex="-1">状态机与错误恢复：UNIT ATTENTION、CHECK CONDITION 与 phase error <a class="header-anchor" href="#状态机与错误恢复-unit-attention、check-condition-与-phase-error" aria-label="Permalink to &quot;状态机与错误恢复：UNIT ATTENTION、CHECK CONDITION 与 phase error&quot;">​</a></h2><p> BOT 的正常事务是“CBW → 数据阶段（可选）→ CSW”。设备侧状态机至少要有 <code>Idle</code>、<code>DataOut</code>、<code>DataIn</code>、<code>Status</code> 与 <code>ResetRecovery</code> 几个状态。收到 CBW 后校验签名、LUN、CDB 长度与数据方向，转入对应的数据阶段；数据传输完成（或命令本身无数据）后发送 CSW 并回到 Idle。主机在收到 CSW 后才会发下一条 CBW；如果设备在没有完成数据阶段时提前发 CSW，主机会判为协议错误，随后用复位恢复。 </p><p> 错误分三类。第一类是 SCSI 层的“命令失败”：设备发 CSW 状态 0x01，主机再发 <code>REQUEST SENSE</code> 获取原因；常见 sense 包括 UNIT ATTENTION（0x06，ASC 0x29/0x00 上电或复位；0x28/0x00 介质变化）、NOT READY（0x02，ASC 0x04/0x01 正在初始化，或 0x3A/0x00 无介质）、ILLEGAL REQUEST（0x05，ASC 0x21/0x00 LBA 越界，0x24/0x00 CDB 字段非法，0x20/0x00 不支持的 opcode）、DATA PROTECT（0x07，ASC 0x27/0x00 写保护）、MEDIUM ERROR（0x03）等。第二类是 BOT 层的 phase error：CSW 状态 0x02，通常表示数据方向/长度与 CBW 不符、数据阶段没完成或主机收到意外短包；主机必须执行 reset recovery：发 <code>Bulk-Only Mass Storage Reset</code>（0xFF），清除批量 IN/OUT 端点的 halt（CLEAR_FEATURE ENDPOINT_HALT），然后重试命令或重新读取 CSW。第三类是 USB 层复位/断连：设备应回到默认状态，重新枚举后可能再次报告 UNIT ATTENTION。 </p><p> UNIT ATTENTION 是复位后“第一次访问”的正常路径，不是故障。我们的 Demo 在每次 <code>power_cycle()</code> 后都把 <code>ua</code> 置位，主机第一次 <code>TEST UNIT READY</code> 会得到 CHECK CONDITION，读取 sense 看到 0x06/0x29/0x00，再重试一次即通过。真实固件如果忘了这一行为，主机可能在复位后把设备当成“就绪”并直接读写，遇到未初始化的映射表或缓存就会出随机错误；如果每次命令都报 UNIT ATTENTION 又会导致主机无限重试。正确做法是：在介质/复位状态变化的“第一次有效命令”报告一次，之后清除，直到下一次复位或介质变化。 </p><div class="table-wrap"><table class="data"><caption>表 3 · BOT/SCSI 典型错误、sense 编码与主机恢复动作（条件：SCSI 固定格式 sense，BOT 传输；错误处理策略随主机栈略有差异）</caption><thead><tr><th>现象</th><th>CSW / sense 关键值</th><th>含义</th><th>主机通常做什么</th><th>设备侧正确动作</th></tr></thead><tbody><tr><td>上电/复位后首条命令失败</td><td>CSW 0x01；sense key 0x06，ASC 0x29/0x00</td><td>UNIT ATTENTION（power-on/reset）</td><td>REQUEST SENSE，重试原命令</td><td>只报一次；初始化完成后再允许读写</td></tr><tr><td>读/写 LBA 超出范围</td><td>CSW 0x01；key 0x05，ASC 0x21/0x00</td><td>ILLEGAL REQUEST，LBA out of range</td><td>记录错误，可能裁剪分区或报 I/O 错</td><td>不读写任何块；残差填入未传字节数</td></tr><tr><td>写保护开启时写</td><td>CSW 0x01；key 0x07，ASC 0x27/0x00</td><td>DATA PROTECT，写保护</td><td>主机可能将设备设为只读/报错</td><td>拒绝所有写/擦除，读保持可用；MODE SENSE 的 WP 位一致</td></tr><tr><td>数据方向与 CBW 不符</td><td>CSW 0x02</td><td>BOT phase error</td><td>Bulk-Only Reset + clear halt IN/OUT，再重试</td><td>不发送错误长度的数据；清空命令上下文，准备复位恢复</td></tr><tr><td>设备未就绪/正在初始化</td><td>CSW 0x01；key 0x02，ASC 0x04/0x01</td><td>NOT READY，becoming ready</td><td>等待后重试</td><td>避免长时间无响应；可用 REQUEST SENSE 区分“忙”与“坏”</td></tr><tr><td>介质读取/编程失败</td><td>CSW 0x01；key 0x03，ASC 可依实现细化</td><td>MEDIUM ERROR</td><td>重试、报 I/O 错误或触发重新分配</td><td>启用备用块/重试后仍失败再上报；保留原始错误计数</td></tr></tbody></table></div><h2 id="从-512-字节到-flash-缓存、写顺序与掉电窗口" tabindex="-1">从 512 字节到 Flash：缓存、写顺序与掉电窗口 <a class="header-anchor" href="#从-512-字节到-flash-缓存、写顺序与掉电窗口" aria-label="Permalink to &quot;从 512 字节到 Flash：缓存、写顺序与掉电窗口&quot;">​</a></h2><p> 主机对磁盘的“写成功”语义是：数据已经被设备接收；真正是否落到非易失介质，取决于设备是否有写缓存以及主机是否发了 flush。常见的实现有三种。写穿（write-through）模式下，每个 <code>WRITE(10)</code> 在返回 CSW 前就把所有块提交到 Flash，掉电时最多丢失尚未完成的最后一笔，延迟与写放大较大；写回（write-back）模式先把数据放进 RAM 缓存，后续读可直接命中，<code>SYNCHRONIZE CACHE(10)</code> 时再统一提交，吞吐好但掉电会丢缓存里的数据；带超级电容/电池的写回可以缩小窗口，但成本、寿命与安全合规要单独评估。无论选哪种，都不能在提交完成前对 <code>SYNCHRONIZE CACHE</code> 回 PASS。 </p><p> 文件系统在上层还会加剧问题。主机先把文件数据写到若干数据扇区，再更新 FAT 表、目录项或位图；这些写请求之间没有“事务”保证。设备缓存可能只落盘了目录项而没落盘数据，或者两者顺序相反；如果设备和主机在任意时刻掉电，主机挂载时可能看到“目录项指向的数据还没写”或“FAT 链与目录项不一致”。这不是设备增加一个“写缓存”就能解决的，而是块级顺序、flush 语义和文件系统自身的一致性设计共同决定的。对于可移动 U 盘，主机通常依赖“安全弹出/卸载”来先 flush 文件系统与设备缓存；用户直接拔线时，任何缓存都可能丢数据。 </p><pre><code>一次“保存文件”的主机侧写入顺序（简化，FAT 类文件系统示例）：
1) 写文件数据扇区（WRITE(10) 多块）
2) 更新目录项（WRITE(10) 1 块）
3) 更新 FAT 表 / 位图（WRITE(10)）
4) 文件系统 sync / 卸载，触发设备 SYNCHRONIZE CACHE(10)
5) 安全弹出后，用户拔线

掉电窗口：
- 若设备写回缓存在步骤 4 前丢电：步骤 1–3 的数据都可能在 RAM 中丢失 → 主机看到旧内容或零
- 若设备对步骤 4 的 SYNCHRONIZE CACHE 提前回 PASS：主机以为已落盘，拔线后仍可能丢
- 若 Flash 擦除/编程在步骤 4 之后仍处于 busy：设备回 PASS 前未等完成，掉电也会丢
- 若映射更新不是原子：掉电后可能“新数据块未提交、旧块已被擦”，表现为坏块或旧数据
可观测验收：在 1–4 之间各注入断电，重启后检查 fsck 结果、文件哈希与 LBA 底层内容</code></pre><p> 裸 Flash 的映射还有两个工程细节。第一是“擦除块大于逻辑块”：若一次只改 512 字节却要擦 64 KB 块，必须先把整块读进 RAM、修改、再擦写；这期间该块上其它逻辑扇区也会经历“旧数据—擦除—新数据”的窗口。若使用日志式块映射（如把逻辑块写到新的物理页、最后提交映射表），则可以在映射提交前保留旧版本，掉电后回退到一个一致快照；代价是写放大、GC 与映射表日志。第二是坏块与磨损：NAND 出厂坏块与运行期坏块要分别标记；重试、ECC 纠正次数、擦写次数要计入健康度；超过阈值后把设备置为只读或降级，不要把错误静默返回成零数据。 </p><p> 写保护与 removable 也要在协议层一致。写保护打开时，设备应让 <code>MODE SENSE(6)</code> 的 mode parameter header 中 WP 位置 1，主机据此把块设备标为只读；同时所有写命令返回 DATA PROTECT（key 0x07，ASC 0x27/0x00），<code>SYNCHRONIZE CACHE</code> 可以成功（没有脏数据），读命令保持正常。removable 位则影响主机是否发弹出/Start Stop Unit、是否允许“安全删除”；如果产品是不可拆卸的板载 Flash，应把 removable 置 0 并在产品说明里写清，不要一边宣称“内置盘”一边让它显示成可移动 U 盘，导致主机缓存策略与用户预期不一致。容量边界同样如此：主机可能用 <code>READ CAPACITY(10)</code> 探测到的最后 LBA 来写分区表，越界必须明确报错，不能回绕到 0 号扇区。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 写缓存策略、掉电窗口与工程取舍（条件：512 B 逻辑块、FAT/exFAT 等主机文件系统；未计超级电容方案）</caption><thead><tr><th>策略</th><th>WRITE 返回时机</th><th>SYNCHRONIZE CACHE</th><th>掉电可能丢什么</th><th>适合场景与代价</th></tr></thead><tbody><tr><td>写穿 write-through</td><td>数据提交 Flash 后回 CSW</td><td>通常立即 PASS（已无脏缓存）</td><td>最后一笔未完成的写</td><td>数据安全优先；写延迟高、写放大、寿命压力大</td></tr><tr><td>写回 write-back</td><td>写入 RAM 缓存即回 CSW</td><td>必须等全部脏块提交后再 PASS</td><td>缓存中的脏数据；若 flush 不诚实则更多</td><td>吞吐优先；需明确“未安全弹出可能丢数据”的产品边界</td></tr><tr><td>写回 + 掉电保护</td><td>写入带后备电源的缓存即回 CSW</td><td>等待提交，或由后备电源完成</td><td>后备电源耗尽后的未提交数据</td><td>工业/车载；需评估电容寿命、温度与充电时间</td></tr><tr><td>日志式映射 + 写回</td><td>写入新物理块并提交映射日志后回 CSW</td><td>刷日志与映射，回收旧块</td><td>未提交的日志尾部</td><td>兼顾原子性与吞吐；写放大、GC 抖动与映射恢复复杂</td></tr></tbody></table></div><h2 id="可运行-demo-bot-scsi-状态机、异常恢复与掉电缓存" tabindex="-1">可运行 Demo：BOT/SCSI 状态机、异常恢复与掉电缓存 <a class="header-anchor" href="#可运行-demo-bot-scsi-状态机、异常恢复与掉电缓存" aria-label="Permalink to &quot;可运行 Demo：BOT/SCSI 状态机、异常恢复与掉电缓存&quot;">​</a></h2><p> 下面的 Python 用一个 64 扇区 × 512 字节的 RAM 设备模拟 BOT/SCSI 目标：支持 <code>TEST UNIT READY</code>、<code>REQUEST SENSE</code>、<code>INQUIRY</code>、<code>READ CAPACITY(10)</code>、<code>READ(10)</code>、<code>WRITE(10)</code>、<code>SYNCHRONIZE CACHE(10)</code>；内部有写回缓存、上电 UNIT ATTENTION 与 phase error 复位恢复。脚本依次验证：上电后首条 TUR 报 UNIT ATTENTION、重试通过；写入 2 个扇区再读回；越界 LBA 返回 ILLEGAL REQUEST；把 READ 的 CBW 方向位写反触发 phase error，经 Bulk-Only Reset 恢复后重试成功；最后对比“写后直接断电”和“写后 SYNCHRONIZE CACHE 再断电”的结果。所有数据是构造样本，不对应任何真实闪存器件；代码只用 Python 3 标准库。 </p><pre><code>#!/usr/bin/env python3
&quot;&quot;&quot;USB Mass Storage BOT + SCSI model: CBW/CSW, sense, phase error, power loss.
Stdlib only. A constructed RAM &quot;flash&quot; device, not a real product.
&quot;&quot;&quot;
import struct

CBW_SIG, CSW_SIG = 0x43425355, 0x53425355
OP = {&quot;TUR&quot;: 0x00, &quot;REQUEST_SENSE&quot;: 0x03, &quot;INQUIRY&quot;: 0x12, &quot;READ_CAPACITY&quot;: 0x25,
      &quot;READ10&quot;: 0x28, &quot;WRITE10&quot;: 0x2A, &quot;SYNCH_CACHE&quot;: 0x35, &quot;PREVENT&quot;: 0x1E}


def sense_data(key, asc, ascq):
    buf = bytearray(18)
    buf[0] = 0x70            # current error, fixed format
    buf[2] = key
    buf[7] = 10              # additional sense length
    buf[12], buf[13] = asc, ascq
    return bytes(buf)


SENSE_NAMES = {0x00: &quot;NO_SENSE&quot;, 0x02: &quot;NOT_READY&quot;, 0x03: &quot;MEDIUM_ERROR&quot;,
               0x05: &quot;ILLEGAL_REQUEST&quot;, 0x06: &quot;UNIT_ATTENTION&quot;, 0x07: &quot;DATA_PROTECT&quot;,
               0x0B: &quot;ABORTED_COMMAND&quot;}


class BotDevice:
    def __init__(self, sectors=64):
        self.sectors = sectors
        self.flash = [bytearray(512) for _ in range(sectors)]
        self.cache = {}                 # write-back cache, lost on power cycle
        self.ua = True                  # unit attention after power-on
        self.last_sense = sense_data(0x00, 0x00, 0x00)
        self.needs_reset = False
        self.prevent_removal = False

    def power_cycle(self):
        self.cache.clear()
        self.ua = True
        self.needs_reset = False

    def bulk_only_reset(self):
        self.needs_reset = False

    def _read_sector(self, lba):
        if lba in self.cache:
            return bytes(self.cache[lba])
        return bytes(self.flash[lba])

    def _csw(self, tag, residue, status):
        return struct.pack(&quot;&lt;IIIB&quot;, CSW_SIG, tag, residue, status)

    def _cond(self, key, asc, ascq, datalen):
        self.last_sense = sense_data(key, asc, ascq)
        return {&quot;data&quot;: b&quot;&quot;, &quot;status&quot;: 1, &quot;residue&quot;: datalen, &quot;state&quot;: &quot;STATUS/CHECK_CONDITION&quot;}

    def bot(self, cbw, data_out=b&quot;&quot;):
        if len(cbw) != 31 or struct.unpack_from(&quot;&lt;I&quot;, cbw, 0)[0] != CBW_SIG:
            return b&quot;&quot;, self._csw(0, 0, 2), &quot;invalid CBW (phase error)&quot;
        tag, datalen, flags, lun, cblen = struct.unpack_from(&quot;&lt;IIBBB&quot;, cbw, 4)
        cdb = cbw[15:15 + cblen]
        if self.needs_reset:
            return b&quot;&quot;, self._csw(tag, datalen, 2), &quot;reset recovery required&quot;
        op = cdb[0]
        in_dir = bool(flags &amp; 0x80)
        # Direction check for the two data-bearing commands; a mismatch is a BOT phase error.
        if op == OP[&quot;READ10&quot;] and not in_dir:
            self.needs_reset = True
            return b&quot;&quot;, self._csw(tag, datalen, 2), &quot;phase error: READ(10) needs IN flag&quot;
        if op == OP[&quot;WRITE10&quot;] and in_dir:
            self.needs_reset = True
            return b&quot;&quot;, self._csw(tag, datalen, 2), &quot;phase error: WRITE(10) needs OUT flag&quot;

        # UNIT ATTENTION is reported once, and not on INQUIRY / REQUEST SENSE.
        if self.ua and op not in (OP[&quot;INQUIRY&quot;], OP[&quot;REQUEST_SENSE&quot;]):
            self.ua = False
            self.last_sense = sense_data(0x06, 0x29, 0x00)   # power-on/reset UNIT ATTENTION
            return b&quot;&quot;, self._csw(tag, datalen, 1), &quot;CHECK_CONDITION: UNIT ATTENTION&quot;

        if op == OP[&quot;TUR&quot;]:
            return b&quot;&quot;, self._csw(tag, 0, 0), &quot;PASS&quot;
        if op == OP[&quot;REQUEST_SENSE&quot;]:
            return self.last_sense, self._csw(tag, 0, 0), &quot;PASS&quot;
        if op == OP[&quot;INQUIRY&quot;]:
            inq = bytearray(36)
            inq[0] = 0x00              # direct-access block device
            inq[1] = 0x80              # removable
            inq[2] = 0x04              # SCSI-2 version
            inq[3] = 0x02              # response data format
            inq[4] = 31                # additional length
            inq[8:16] = b&quot;KBLABS  &quot;
            inq[16:32] = b&quot;USB DISK DEMO   &quot;
            inq[32:36] = b&quot;1.00&quot;
            return bytes(inq), self._csw(tag, 0, 0), &quot;PASS&quot;
        if op == OP[&quot;READ_CAPACITY&quot;]:
            return struct.pack(&quot;&gt;II&quot;, self.sectors - 1, 512), self._csw(tag, 0, 0), &quot;PASS&quot;
        if op == OP[&quot;READ10&quot;]:
            lba, blocks = struct.unpack_from(&quot;&gt;I&quot;, cdb, 2)[0], struct.unpack_from(&quot;&gt;H&quot;, cdb, 7)[0]
            if blocks == 0 or lba + blocks &gt; self.sectors:
                self.last_sense = sense_data(0x05, 0x21, 0x00)   # LBA out of range
                return b&quot;&quot;, self._csw(tag, datalen, 1), &quot;CHECK_CONDITION&quot;
            data = b&quot;&quot;.join(self._read_sector(lba + i) for i in range(blocks))
            return data, self._csw(tag, datalen - len(data), 0), &quot;PASS&quot;
        if op == OP[&quot;WRITE10&quot;]:
            lba, blocks = struct.unpack_from(&quot;&gt;I&quot;, cdb, 2)[0], struct.unpack_from(&quot;&gt;H&quot;, cdb, 7)[0]
            if blocks == 0 or lba + blocks &gt; self.sectors:
                self.last_sense = sense_data(0x05, 0x21, 0x00)
                return b&quot;&quot;, self._csw(tag, datalen, 1), &quot;CHECK_CONDITION&quot;
            if len(data_out) != blocks * 512:
                self.last_sense = sense_data(0x05, 0x24, 0x00)   # invalid field in CDB
                return b&quot;&quot;, self._csw(tag, datalen, 1), &quot;CHECK_CONDITION&quot;
            for i in range(blocks):
                self.cache[lba + i] = bytes(data_out[i * 512:(i + 1) * 512])
            return b&quot;&quot;, self._csw(tag, 0, 0), &quot;PASS&quot;
        if op == OP[&quot;SYNCH_CACHE&quot;]:
            for lba, data in self.cache.items():
                self.flash[lba] = bytearray(data)
            self.cache.clear()
            return b&quot;&quot;, self._csw(tag, 0, 0), &quot;PASS&quot;
        if op == OP[&quot;PREVENT&quot;]:
            self.prevent_removal = bool(cdb[4] &amp; 1)
            return b&quot;&quot;, self._csw(tag, 0, 0), &quot;PASS&quot;
        self.last_sense = sense_data(0x05, 0x20, 0x00)   # invalid command operation code
        return b&quot;&quot;, self._csw(tag, datalen, 1), &quot;CHECK_CONDITION: unsupported opcode&quot;


class BotHost:
    def __init__(self, dev):
        self.dev = dev
        self.tag = 0

    def xfer(self, name, cdb, data_out=b&quot;&quot;, in_len=0, flags=None, auto_sense=True):
        self.tag += 1
        if flags is None:
            flags = 0x80 if in_len else 0x00
        datalen = in_len if in_len else len(data_out)
        cbw = (struct.pack(&quot;&lt;IIIBBB&quot;, CBW_SIG, self.tag, datalen, flags, 0, len(cdb))
               + cdb.ljust(16, b&quot;\\x00&quot;))
        data, csw, info = self.dev.bot(cbw, data_out)
        sig, tag, residue, status = struct.unpack_from(&quot;&lt;IIIB&quot;, csw, 0)
        code = {0: &quot;PASS&quot;, 1: &quot;CHECK_CONDITION&quot;, 2: &quot;PHASE_ERROR&quot;}[status]
        print(&quot;  %-29s tag=%d dir=%s len=%-4d -&gt; CSW tag=%d %-16s residue=%d  [%s]&quot; % (
            name, self.tag, &quot;IN&quot; if flags &amp; 0x80 else &quot;OUT&quot;, datalen, tag, code, residue, info))
        sense = None
        if status == 1 and auto_sense:
            s, c, _ = self.dev.bot((struct.pack(&quot;&lt;IIIBBB&quot;, CBW_SIG, self.tag + 1, 18, 0x80, 0, 6)
                                   + bytes([0x03, 0, 0, 0, 18, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])), b&quot;&quot;)
            self.tag += 1
            sense = (s[2], s[12], s[13])
            print(&quot;      SENSE key=0x%02X %-15s asc=0x%02X/0x%02X&quot; % (
                sense[0], SENSE_NAMES.get(sense[0], &quot;?&quot;), sense[1], sense[2]))
        if status == 2 and auto_sense:
            self.tag += 0  # reset below uses class request 0xFF, not a CBW
            print(&quot;      host: Bulk-Only Mass Storage Reset (class 0xFF) + clear halt IN/OUT&quot;)
            self.dev.bulk_only_reset()
        return data, status, sense

    def reset_recovery(self):
        print(&quot;      host: Bulk-Only Mass Storage Reset (class 0xFF) + clear halt IN/OUT&quot;)
        self.dev.bulk_only_reset()


def cdb_read10(lba, blocks, flags=0):
    return bytes([0x28, flags]) + struct.pack(&quot;&gt;I&quot;, lba) + b&quot;\\x00&quot; + struct.pack(&quot;&gt;H&quot;, blocks) + b&quot;\\x00&quot;


def cdb_write10(lba, blocks):
    return bytes([0x2A, 0]) + struct.pack(&quot;&gt;I&quot;, lba) + b&quot;\\x00&quot; + struct.pack(&quot;&gt;H&quot;, blocks) + b&quot;\\x00&quot;


def cdb_nodata(op):
    return bytes([op]) + bytes(9 if op in (0x35, 0x1E) else 5)


def main():
    dev = BotDevice(64)
    host = BotHost(dev)
    print(&quot;=== BOT/SCSI model: 64 sectors x 512 B, write-back cache, constructed device ===&quot;)
    print(&quot;-- power-on: first TEST UNIT READY reports UNIT ATTENTION --&quot;)
    host.xfer(&quot;TEST UNIT READY&quot;, cdb_nodata(OP[&quot;TUR&quot;]))
    host.xfer(&quot;TEST UNIT READY (retry)&quot;, cdb_nodata(OP[&quot;TUR&quot;]))
    inq, st, _ = host.xfer(&quot;INQUIRY&quot;, bytes([0x12, 0, 0, 0, 36, 0]), in_len=36)
    print(&quot;      vendor=%r product=%r rev=%r removable=%d&quot; % (
        inq[8:16].decode().strip(), inq[16:32].decode().strip(), inq[32:36].decode(), (inq[1] &gt;&gt; 7) &amp; 1))
    cap, _, _ = host.xfer(&quot;READ CAPACITY(10)&quot;, bytes([0x25, 0, 0, 0, 0, 0, 0, 0, 0, 0]), in_len=8)
    last, bs = struct.unpack(&quot;&gt;II&quot;, cap)
    print(&quot;      last_lba=%d block=%d bytes=%d&quot; % (last, bs, (last + 1) * bs))

    print(&quot;-- normal write/read (write-back cache) --&quot;)
    payload = bytes((i * 7 + 3) &amp; 0xFF for i in range(1024))
    host.xfer(&quot;WRITE(10) LBA=2 blocks=2&quot;, cdb_write10(2, 2), data_out=payload)
    data, _, _ = host.xfer(&quot;READ(10)  LBA=2 blocks=2&quot;, cdb_read10(2, 2), in_len=1024)
    print(&quot;      read %d B, first8=%s, payload_match=%s&quot; % (len(data), data[:8].hex(&quot; &quot;), data == payload))

    print(&quot;-- out-of-range LBA --&quot;)
    host.xfer(&quot;READ(10)  LBA=64 blocks=1&quot;, cdb_read10(64, 1), in_len=512)

    print(&quot;-- wrong direction flag: BOT phase error and reset recovery --&quot;)
    host.xfer(&quot;READ(10)  LBA=2 flags=OUT&quot;, cdb_read10(2, 2), in_len=1024, flags=0x00)
    data2, st2, _ = host.xfer(&quot;READ(10)  LBA=2 retry&quot;, cdb_read10(2, 2), in_len=1024)
    print(&quot;      retry status=%d, payload_match=%s&quot; % (st2, data2 == payload))

    print(&quot;-- power loss: write without SYNCHRONIZE CACHE, then power cycle --&quot;)
    marker = b&quot;PERSIST-&quot; + bytes([5]) * 504
    host.xfer(&quot;WRITE(10) LBA=5 blocks=1&quot;, cdb_write10(5, 1), data_out=marker)
    print(&quot;      cache dirty LBA=5; power_cycle() -&gt; cache dropped&quot;)
    dev.power_cycle()
    host.xfer(&quot;TEST UNIT READY after reset&quot;, cdb_nodata(OP[&quot;TUR&quot;]))
    host.xfer(&quot;TEST UNIT READY after reset&quot;, cdb_nodata(OP[&quot;TUR&quot;]))
    data3, _, _ = host.xfer(&quot;READ(10)  LBA=5 blocks=1&quot;, cdb_read10(5, 1), in_len=512)
    print(&quot;      first8=%s (lost=%s)&quot; % (data3[:8].hex(&quot; &quot;), data3[:8] != marker[:8]))

    print(&quot;-- power loss: write + SYNCHRONIZE CACHE(10), then power cycle --&quot;)
    host.xfer(&quot;WRITE(10) LBA=5 blocks=1&quot;, cdb_write10(5, 1), data_out=marker)
    host.xfer(&quot;SYNCHRONIZE CACHE(10)&quot;, cdb_nodata(OP[&quot;SYNCH_CACHE&quot;]))
    print(&quot;      power_cycle() after flush&quot;)
    dev.power_cycle()
    host.xfer(&quot;TEST UNIT READY after reset&quot;, cdb_nodata(OP[&quot;TUR&quot;]))
    host.xfer(&quot;TEST UNIT READY after reset&quot;, cdb_nodata(OP[&quot;TUR&quot;]))
    data4, _, _ = host.xfer(&quot;READ(10)  LBA=5 blocks=1&quot;, cdb_read10(5, 1), in_len=512)
    print(&quot;      first8=%s (persisted=%s)&quot; % (data4[:8].hex(&quot; &quot;), data4[:8] == marker[:8]))


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 保存为 <code>usb_bot_demo.py</code> 后运行 <code>python usb_bot_demo.py</code>。本机实跑输出如下（Python 3.12）。关键点：<code>READ(10) LBA=64</code> 在 64 扇区设备上返回 CHECK CONDITION，sense 为 0x05/0x21/0x00（LBA 越界）；方向位写反的 READ 得到 <code>PHASE_ERROR</code>，主机打印 Bulk-Only Reset 后重试成功；第一次“写 LBA=5 后直接断电”读回全零（缓存丢失），第二次“写 + SYNCHRONIZE CACHE 后断电”读回 <code>PERSIST-</code> 开头的数据（已提交）。这正好对应表 4 的写回策略边界。 </p><pre><code>=== BOT/SCSI model: 64 sectors x 512 B, write-back cache, constructed device ===
-- power-on: first TEST UNIT READY reports UNIT ATTENTION --
  TEST UNIT READY               tag=1 dir=OUT len=0    -&gt; CSW tag=1 CHECK_CONDITION  residue=0  [CHECK_CONDITION: UNIT ATTENTION]
      SENSE key=0x06 UNIT_ATTENTION  asc=0x29/0x00
  TEST UNIT READY (retry)       tag=3 dir=OUT len=0    -&gt; CSW tag=3 PASS             residue=0  [PASS]
  INQUIRY                       tag=4 dir=IN len=36   -&gt; CSW tag=4 PASS             residue=0  [PASS]
      vendor=&#39;KBLABS&#39; product=&#39;USB DISK DEMO&#39; rev=&#39;1.00&#39; removable=1
  READ CAPACITY(10)             tag=5 dir=IN len=8    -&gt; CSW tag=5 PASS             residue=0  [PASS]
      last_lba=63 block=512 bytes=32768
-- normal write/read (write-back cache) --
  WRITE(10) LBA=2 blocks=2      tag=6 dir=OUT len=1024 -&gt; CSW tag=6 PASS             residue=0  [PASS]
  READ(10)  LBA=2 blocks=2      tag=7 dir=IN len=1024 -&gt; CSW tag=7 PASS             residue=0  [PASS]
      read 1024 B, first8=03 0a 11 18 1f 26 2d 34, payload_match=True
-- out-of-range LBA --
  READ(10)  LBA=64 blocks=1     tag=8 dir=IN len=512  -&gt; CSW tag=8 CHECK_CONDITION  residue=512  [CHECK_CONDITION]
      SENSE key=0x05 ILLEGAL_REQUEST asc=0x21/0x00
-- wrong direction flag: BOT phase error and reset recovery --
  READ(10)  LBA=2 flags=OUT     tag=10 dir=OUT len=1024 -&gt; CSW tag=10 PHASE_ERROR      residue=1024  [phase error: READ(10) needs IN flag]
      host: Bulk-Only Mass Storage Reset (class 0xFF) + clear halt IN/OUT
  READ(10)  LBA=2 retry         tag=11 dir=IN len=1024 -&gt; CSW tag=11 PASS             residue=0  [PASS]
      retry status=0, payload_match=True
-- power loss: write without SYNCHRONIZE CACHE, then power cycle --
  WRITE(10) LBA=5 blocks=1      tag=12 dir=OUT len=512  -&gt; CSW tag=12 PASS             residue=0  [PASS]
      cache dirty LBA=5; power_cycle() -&gt; cache dropped
  TEST UNIT READY after reset   tag=13 dir=OUT len=0    -&gt; CSW tag=13 CHECK_CONDITION  residue=0  [CHECK_CONDITION: UNIT ATTENTION]
      SENSE key=0x06 UNIT_ATTENTION  asc=0x29/0x00
  TEST UNIT READY after reset   tag=15 dir=OUT len=0    -&gt; CSW tag=15 PASS             residue=0  [PASS]
  READ(10)  LBA=5 blocks=1      tag=16 dir=IN len=512  -&gt; CSW tag=16 PASS             residue=0  [PASS]
      first8=00 00 00 00 00 00 00 00 (lost=True)
-- power loss: write + SYNCHRONIZE CACHE(10), then power cycle --
  WRITE(10) LBA=5 blocks=1      tag=17 dir=OUT len=512  -&gt; CSW tag=17 PASS             residue=0  [PASS]
  SYNCHRONIZE CACHE(10)         tag=18 dir=OUT len=0    -&gt; CSW tag=18 PASS             residue=0  [PASS]
      power_cycle() after flush
  TEST UNIT READY after reset   tag=19 dir=OUT len=0    -&gt; CSW tag=19 CHECK_CONDITION  residue=0  [CHECK_CONDITION: UNIT ATTENTION]
      SENSE key=0x06 UNIT_ATTENTION  asc=0x29/0x00
  TEST UNIT READY after reset   tag=21 dir=OUT len=0    -&gt; CSW tag=21 PASS             residue=0  [PASS]
  READ(10)  LBA=5 blocks=1      tag=22 dir=IN len=512  -&gt; CSW tag=22 PASS             residue=0  [PASS]
      first8=50 45 52 53 49 53 54 2d (persisted=True)</code></pre><p> 你可以改这段脚本做更多回归：把 <code>BotDevice(64)</code> 改成 65 扇区，检查 <code>last_lba</code> 是否变成 64、越界判断是否仍正确；在 <code>WRITE(10)</code> 返回前不更新缓存，观察读回旧值；把 phase error 后的复位去掉，观察后续 CBW 是否持续失败；把 <code>SYNCHRONIZE CACHE</code> 的实现改为只清缓存不写 <code>flash</code>，验证掉电测试能抓住“假 flush”。这些故障注入与“掉电测试”一起，才能把“安全删除后不丢数据”从口号变成可复现的结论。注意 Demo 只模拟块级缓存语义，真实文件系统损坏还要叠加主机页缓存、FAT/exFAT 元数据更新顺序与 Flash FTL 行为。 </p><h2 id="失效反例-扇区写成功-拔盘后文件却变成零或坏链" tabindex="-1">失效反例：扇区写成功，拔盘后文件却变成零或坏链 <a class="header-anchor" href="#失效反例-扇区写成功-拔盘后文件却变成零或坏链" aria-label="Permalink to &quot;失效反例：扇区写成功，拔盘后文件却变成零或坏链&quot;">​</a></h2><p><strong>现象：</strong>一块基于 NOR Flash 的 U 盘样机，在 Windows 上“安全删除硬件”后拔下，重新插到另一台机器，文件大小和目录项都在，打开却是全零；偶尔文件系统扫描报交叉链接或簇链错误。实验室复现时，只要写大文件后 1 秒内拔盘，失败率明显升高；等 10 秒再拔则基本正常。固件日志显示每个 <code>WRITE(10)</code> 都回了 PASS，<code>SYNCHRONIZE CACHE</code> 也回了 PASS。 </p><p><strong>根因：</strong>设备把数据放进 32 KB 写回缓存，<code>WRITE(10)</code> 只写入缓存就回 PASS；<code>SYNCHRONIZE CACHE(10)</code> 的实现只是把缓存内容交给 Flash 写任务，随后立即回 CSW PASS，没有等待 NOR 的编程完成，更没有处理“擦除块写入需要先擦后写”的顺序。主机看到 flush 成功，认为可以安全弹出；用户拔电时，最后一笔目录项已写入缓存但数据扇区仍在编程，掉电后目录项存在、数据块为空或损坏。另一个叠加因素是映射表在擦除旧块后、更新新映射前被掉电打断，导致部分逻辑扇区回退到空白。Windows 的“快速删除”策略下主机缓存较小，但设备缓存与 Flash busy 仍然存在，所以“等 10 秒”只是让写任务碰巧跑完，而不是协议保证。 </p><p><strong>验证：</strong>①在 <code>SYNCHRONIZE CACHE</code> 的 CSW 返回时刻打时间戳，同时用逻辑分析仪测 Flash 的 program busy 引脚/状态寄存器，确认 CSW 是否早于编程完成；②在写文件后 100 ms、500 ms、1 s 分别断电，重启后做 <code>fsck</code>、文件哈希与底层 LBA 读回，统计失败窗口；③抓 USB 包确认主机确实发了 <code>SYNCHRONIZE CACHE</code>，以及设备返回的 CSW 状态；④临时把设备改为写穿模式，若问题消失，则确认是缓存/flush 语义问题而非主机文件系统本身。 </p><p><strong>对策：</strong>让 <code>SYNCHRONIZE CACHE(10)</code> 等到所有脏数据与映射日志都提交完成后再回 PASS；如果等待时间超过主机超时，应回 CHECK CONDITION 并保留恢复机制，而不是提前放行；对擦除块采用“先写新页、提交映射、再回收旧块”的日志式顺序，避免原地擦除；掉电测试要覆盖擦除中、编程中、映射提交中三种时刻，不能只测“写完再拔”。如果产品定位是“安全优先”，直接采用写穿或小缓存 + 严格 flush 更省心；如果追求吞吐，则必须把“写回缓存可能丢失最近写入”写进规格，并让 <code>SYNCHRONIZE CACHE</code> 与主机弹出流程形成闭环。 </p><div class="callout warn"><div class="callout-title">“安全删除硬件”不是设备的免责声明</div><p> 主机在安全弹出时会 flush 文件系统并下发 <code>SYNCHRONIZE CACHE</code>，但这只有在设备<strong>如实等待持久化</strong>的前提下才有意义。设备提前回 PASS，等于让主机把“已落盘”写进日志；用户看到“可以安全移除”后拔电，丢失的是设备缓存与 Flash 编程中的数据。把 flush 做诚实，再谈写缓存与吞吐。 </p></div><h2 id="设计、测试与验收清单" tabindex="-1">设计、测试与验收清单 <a class="header-anchor" href="#设计、测试与验收清单" aria-label="Permalink to &quot;设计、测试与验收清单&quot;">​</a></h2><ol class="steps"><li><strong>接口与端点：</strong>接口类 0x08、子类 0x06、协议 0x50；恰好一个批量 IN 与一个批量 OUT，全速 64 B / 高速 512 B；确认主机侧绑定为 USB 存储驱动。</li><li><strong>CBW 校验：</strong>检查签名 0x43425355、tag、LUN、方向位、<code>bCBWCBLength</code> 1–16；不合法的 CBW 按协议返回 phase error 或 STALL，并准备复位恢复。</li><li><strong>CSW 语义：</strong>tag 原样回传；<code>dCSWDataResidue</code> 等于声明长度减实际传输；状态只用 0x00/0x01/0x02；数据阶段完成前不发 CSW。</li><li><strong>探测命令：</strong>实现 INQUIRY、TEST UNIT READY、REQUEST SENSE、READ CAPACITY(10)；removable 与写保护属性要与产品定位、MODE SENSE 一致。</li><li><strong>读写与边界：</strong>READ(10)/WRITE(10) 的 LBA 与块数字节序正确；越界回 ILLEGAL REQUEST/0x21；容量计算 <code>(last_lba+1) × 512</code> 无溢出、无 off-by-one。</li><li><strong>错误状态：</strong>上电/复位/介质变化只报一次 UNIT ATTENTION；非法 CDB、LBA 越界、写保护、介质错误分别给出正确 sense key 与 ASC/ASCQ；phase error 能通过 Bulk-Only Reset 恢复。</li><li><strong>缓存诚实：</strong>写回缓存模式下，SYNCHRONIZE CACHE 等 Flash 编程/映射提交完成后才回 PASS；记录最坏 flush 时间与超时策略；掉电测试覆盖每笔写入。</li><li><strong>Flash 映射：</strong>擦除块大于逻辑块时说明读改写与日志提交顺序；映射表更新具备掉电原子性；坏块、磨损、ECC 纠正计数可观测，超阈值只读降级。</li><li><strong>写保护与弹出：</strong>开启写保护后写命令回 DATA PROTECT、MODE SENSE WP 置位；支持 PREVENT ALLOW/START STOP UNIT 的产品要验证主机弹出流程；不支持的命令明确报错。</li><li><strong>跨主机回归：</strong>Linux（<code>fsck</code>、<code>badblocks</code>、<code>dd</code>、<code>sync</code>）、Windows（格式化、复制大文件、安全删除、检查磁盘）分别验证；记录 USB 抓包、dmesg 与文件哈希。</li></ol><p> 验收的底线不是“在实验室复制 1 GB 成功”，而是“在每一个可能断电的位置，重启后都回到一个可解释的状态”。BOT 协议层、SCSI 错误层与 Flash 映射层各自的证据要分开保存：USB 抓包证明 CBW/CSW 与 flush 时序，sense 日志证明错误分类，掉电测试矩阵证明缓存与映射的提交顺序。这样出现现场投诉时，才能判断是主机文件系统的问题、设备 flush 的问题，还是 Flash 物理层的问题。需要继续读文件系统与掉电一致性的工程方法，见<a href="/embedded/03-linux/storage-filesystems.html">《存储与文件系统》</a>与<a href="/embedded/14-protocol-stacks/usb-2-stack-overview.html">《USB 2.0 协议栈全景》</a>；若设备同时暴露多个功能，见第 6 篇 Host/OTG 与 Hub 的复合设备枚举。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Mass Storage Class Bulk-Only Transport, Revision 1.0</em>：</strong>CBW/CSW 格式、tag、残差、状态码、Bulk-Only Mass Storage Reset 与 Get Max LUN、phase error 复位恢复流程。本文 BOT 字段与类请求以此为准。</li><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Mass Storage Class Specification Overview</em>（以 USB-IF 当前版本为准）：</strong>Mass Storage 类代码 0x08、SCSI 透明命令集子类 0x06、BOT 协议 0x50，以及各类传输的适用边界。</li><li><strong>A 级 · INCITS T10，<em>SCSI Primary Commands (SPC)</em> 与 <em>SCSI Block Commands (SBC)</em>：</strong>INQUIRY、REQUEST SENSE、READ CAPACITY(10)、READ(10)、WRITE(10)、SYNCHRONIZE CACHE(10) 等命令与 sense 编码；具体修订版与位定义以 T10 当前发布文档为准。</li><li><strong>B 级 · Linux 内核，<code>drivers/usb/storage/</code>（usb-storage、transport、protocol）与 <code>drivers/scsi/sd.c</code>：</strong>Linux 主机侧 BOT 实现、异常设备 quirk 与 SCSI 磁盘探测；用于对照主机在错误/复位时的实际行为。内核版本会演化，以目标内核源码为准。</li><li><strong>B 级 · USB-IF 存储类合规测试与 USB Command Verifier：</strong>主机协议一致性测试的工程入口；具体测试项、版本与适用设备类别以 USB-IF 官网当前资料为准。</li><li><strong>C 级 · Jan Axelson，<em>USB Mass Storage: Designing and Programming Devices and Embedded Hosts</em>（Lakeview Research）：</strong>USB 存储设备固件、BOT 与 SCSI 命令处理的工程化讲解；用于实践层面交叉核对，不替代 BOT/SCSI 规范。</li><li><strong>D 级 · 本页 Demo 与掉电案例：</strong>64 扇区 RAM 设备、写回缓存、UNIT ATTENTION/phase error 注入与输出均为构造仿真；断电场景为工程复盘式构造，不对应任何具体 Flash 器件或产品。实际擦写时间、坏块率、写放大与文件系统损坏模式必须用目标硬件与失效注入实测。</li></ol><p> 边界：本页聚焦单接口、单 LUN 的 BOT + SCSI 透明命令集与块级缓存/掉电语义，不展开 UAS（USB Attached SCSI）命令队列与流式传输、多 LUN 分区、SCSI 安全擦除（Sanitize）、硬件加密与光盘/磁带等其它 Mass Storage 子类。文件系统簇链、FAT/exFAT 元数据与 fsck 的细节见<a href="/embedded/03-linux/storage-filesystems.html">《存储与文件系统》</a>；USB 枚举、描述符与端点基础见<a href="/embedded/14-protocol-stacks/usb-2-stack-overview.html">《USB 2.0 协议栈全景》</a>。 </p><p> 本页核对截至 2026-12；BOT 1.0 与 SCSI 命令集文本长期可用，但 T10 修订、USB-IF 测试工具与主机驱动会更新，具体位定义、sense 码与主机重试策略以官方最新文档和实测为准。Demo 仅依赖 Python 3 标准库，已在编写环境实际运行；接入真实 Flash 时请保留掉电测试矩阵、USB 抓包与 Flash 侧时序证据，以便定位“主机已 flush 但设备未提交”一类争议。 </p>`,52)])])}const i=e(d,[["render",n]]);export{T as __pageData,i as default};
