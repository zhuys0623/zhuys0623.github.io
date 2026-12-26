import{_ as e,o,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const f=JSON.parse('{"title":"USB DFU 与固件升级：状态机、清单与防变砖","description":"拆解 USB DFU 1.1 的 Runtime/DFU 模式、alt setting、控制传输与 11 个状态，说明 DFU 后缀与镜像签名的边界，并用可运行的 Python 状态机复现分块升级、抗回滚与断电恢复。","frontmatter":{"title":"USB DFU 与固件升级：状态机、清单与防变砖","description":"拆解 USB DFU 1.1 的 Runtime/DFU 模式、alt setting、控制传输与 11 个状态，说明 DFU 后缀与镜像签名的边界，并用可运行的 Python 状态机复现分块升级、抗回滚与断电恢复。","outline":[2,3]},"headers":[],"relativePath":"embedded/14-protocol-stacks/usb-dfu-bootloader.md","filePath":"embedded/14-protocol-stacks/usb-dfu-bootloader.md","lastUpdated":1798165895000}'),a={name:"embedded/14-protocol-stacks/usb-dfu-bootloader.md"};function s(l,t,r,i,u,c){return o(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">嵌入式 · 14 协议栈与接口 · USB DFU</div><h1>USB DFU 与固件升级：状态机、清单与防变砖</h1><p class="doc-lead"> 固件升级做“能下载、能重启”并不难，难的是在拔线、断电、旧版本降级、签名被篡改、升级脚本重复点击时仍然能回到一个可启动、可解释的状态。USB DFU 1.1 只规定模式切换、控制请求与状态机，不替你决定镜像怎么写、旧版本留不留、签名谁来验；真正防变砖的是 ROM 中的下载路径、A/B 槽、提交标记与看门狗回滚的组合。本页把 DFU 的接口、状态、请求与后缀逐项拆开，并用一段 Python 复现升级、抗回滚、断电恢复和“manifest 失败后旧槽仍可启动”。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> EMB-USB-05</span><span class="chip">维度：14 · 协议栈与接口</span><span class="chip">对象：USB bootloader / 固件升级工具 / 产线与 OTA 验收</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-25</span></div></header><p> 很多团队第一次做 USB DFU，是把“串口 IAP”那套搬过来：主机发文件、设备收完、跳转新固件。真正量产后才发现，问题集中在协议之外：升级到 60% 被拔线，重启后设备只停在 DFU 模式；旧版本有漏洞想禁降级，结果售后工具也被挡住；镜像被误改一个字节，设备仍然“升级成功”但启动后死机；主机重试时发现设备停在 <code>dfuERROR</code>，脚本却只会反复下载。DFU 规范给了标准的状态机与状态码，但防变砖必须在“升级流程 + 镜像格式 + 启动选择”三层自己补齐。 </p><p><a href="/embedded/14-protocol-stacks/usb-2-stack-overview.html">《USB 2.0 协议栈全景》</a>已经讲过控制传输与描述符树，<a href="/embedded/14-protocol-stacks/usb-hid.html">《USB HID》</a>与<a href="/embedded/14-protocol-stacks/usb-msc.html">《USB Mass Storage》</a>分别展示了报告与 BOT 状态机；DFU 的特殊之处在于它复用 EP0 控制传输完成全部升级动作，并围绕“模式切换—下载—manifest—复位”组织状态。本文不讨论具体 MCU 的 Flash 编程算法，而把 DFU 状态机、文件后缀、镜像校验与恢复策略讲成可验证的流程。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> DFU 只负责“把镜像块可靠地交给设备，并约定何时 manifest”；<strong>它不保证镜像可信、不保证掉电不砖、也不提供断点续传</strong>。防变砖依赖三件事：① bootloader 位于 DFU 无法覆盖的区域，且始终能重新进入 DFU；② 新镜像先写入暂存/备用槽，完整校验并 manifest 成功后才切换启动标志；③ 旧镜像在新镜像通过启动自检前不被擦除，且签名与抗回滚策略由 bootloader 用受保护的公钥/版本计数执行。DFU 后缀里的 CRC 只防传输/文件误码，不能替代签名。 </p></div><h2 id="runtime-与-dfu-模式-同一接口的两个-alt-setting" tabindex="-1">Runtime 与 DFU 模式：同一接口的两个 alt setting <a class="header-anchor" href="#runtime-与-dfu-模式-同一接口的两个-alt-setting" aria-label="Permalink to &quot;Runtime 与 DFU 模式：同一接口的两个 alt setting&quot;">​</a></h2><p> DFU 设备的接口类代码是 0xFE（Application Specific），子类 0x01，协议区分两种模式：Runtime 模式协议 0x01，DFU 模式协议 0x02。典型实现是同一个接口的两个 alternate setting：alt 0 为 Runtime（应用正常运行时暴露），alt 1 为 DFU 模式（bootloader 运行时暴露）；也有厂商用两个独立接口。Runtime 模式下设备的应用可以正常工作，DFU 接口通常只用来接收 <code>DFU_DETACH</code>，请求主机把设备切到 DFU 模式；DFU 模式下设备不再运行应用，只处理下载/上传/状态请求。切换后设备一般会重新枚举，主机需要重新打开设备句柄。 </p><p> DFU 接口后必须跟 9 字节的 DFU 功能描述符（类型 0x21）：<code>bmAttributes</code> 用四个位声明能力——bit0 <code>bitCanDnload</code>（可下载）、bit1 <code>bitCanUpload</code>（可上传）、bit2 <code>bitManifestationTolerant</code>（manifest 后仍可通信/容忍主机状态查询）、bit3 <code>bitWillDetach</code>（收到 detach 后自行断开重枚举）；<code>wDetachTimeOut</code> 是主机等待设备脱离的时间（ms）；<code>wTransferSize</code> 是单次 DNLOAD/UPLOAD 的最大字节数；<code>bcdDFUVersion</code> 在 DFU 1.1 中为 0x0110。主机工具会按 <code>wTransferSize</code> 决定每块大小，而不是按自己的默认值硬发，因此这个字段必须与设备 EP0 的实际缓冲能力一致。 </p><pre><code>本页 Demo 的 DFU 描述符（构造样本）：
Runtime alt 0: 09 04 00 00 00 FE 01 01 00     class=0xFE, sub=0x01, proto=0x01, 0 个非零端点
DFU 功能:       09 21 0B E8 03 00 01 10 01     bmAttributes=0x0B (CanDnload|CanUpload|WillDetach)
                                               wDetachTimeOut=0x03E8=1000 ms, wTransferSize=0x0100=256 B
                                               bcdDFUVersion=0x0110
DFU 模式 alt 1: 09 04 00 01 00 FE 01 02 00     alt=1, proto=0x02, 0 个非零端点

bmAttributes 位：bit0 CanDnload，bit1 CanUpload，bit2 ManifestationTolerant，bit3 WillDetach
所有升级请求都走 EP0 控制传输；DFU 接口通常不声明额外端点（与 HID/MSC 不同）。</code></pre><div class="table-wrap"><table class="data"><caption>表 1 · DFU Runtime 与 DFU 模式的职责差异（条件：DFU 1.1，单接口双 alt setting 或独立接口；复合设备另行分配接口号）</caption><thead><tr><th>项目</th><th>Runtime 模式（alt 0）</th><th>DFU 模式（alt 1）</th><th>设计约束</th></tr></thead><tbody><tr><td>接口协议</td><td>0xFE / 0x01 / 0x01</td><td>0xFE / 0x01 / 0x02</td><td>主机按协议号识别；切换后重新枚举再打开</td></tr><tr><td>允许的 DFU 请求</td><td>主要是 DFU_DETACH（进入 DFU）</td><td>DNLOAD、UPLOAD、GETSTATUS、CLRSTATUS、GETSTATE、ABORT</td><td>Runtime 下其它请求通常 STALL；DFU 模式下重复 detach 无意义</td></tr><tr><td>应用状态</td><td>正常运行；升级接口可被应用占用</td><td>应用不运行；bootloader 独占 Flash 写入</td><td>DFU 模式必须有独立栈、时钟与 USB 初始化，不依赖应用代码</td></tr><tr><td>模式切换</td><td>收到 DFU_DETACH，等待 <code>wDetachTimeOut</code></td><td>manifest 完成或出错后复位/重枚举</td><td><code>WillDetach=1</code> 时设备自行重枚举；为 0 时主机需在超时内发 USB reset</td></tr><tr><td>失败后的落点</td><td>应用崩溃可进入 DFU（看门狗/按键）</td><td>出错进入 dfuERROR，等 CLRSTATUS；或复位后回应用</td><td>bootloader 必须始终可被重新触发，不能只靠应用主动跳转</td></tr></tbody></table></div><h2 id="控制请求与状态机-11-个状态-ep0-上的升级协议" tabindex="-1">控制请求与状态机：11 个状态，EP0 上的升级协议 <a class="header-anchor" href="#控制请求与状态机-11-个状态-ep0-上的升级协议" aria-label="Permalink to &quot;控制请求与状态机：11 个状态，EP0 上的升级协议&quot;">​</a></h2><p> DFU 的全部请求都通过 EP0 控制传输。主机在 Runtime 发 <code>DFU_DETACH</code>（bmRequestType 0x21，wValue 为超时 ms），设备重枚举进入 DFU 模式后，先读状态确认 <code>dfuIDLE</code>，然后开始 <code>DFU_DNLOAD</code>：每条 DNLOAD 把一块数据发到设备，wValue 是块号（从 0 递增），wLength 是数据长度；设备收到后不立即回“成功”，而是由主机发 <code>DFU_GETSTATUS</code> 轮询，返回 6 字节状态：1 字节 bStatus、3 字节 bwPollTimeout（ms）、1 字节 bState、1 字节 iString。如果设备还在写 Flash，会返回 <code>dfuDNBUSY</code> 与轮询时间，主机必须等够时间再查；处理完返回 <code>dfuDNLOAD-IDLE</code>，主机才能发下一块。最后主机发一条 <code>wLength=0</code> 的 DNLOAD 结束下载，设备进入 <code>dfuMANIFEST-SYNC</code>，主机继续轮询直到 manifest 完成并复位回应用。 </p><p> 这里有两个容易写错的点。第一，<code>DFU_GETSTATUS</code> 不是“立刻回成功”，而是状态机的一部分；如果主机不按 <code>bwPollTimeout</code> 等待，而是猛发 GETSTATUS 或直接发下一块 DNLOAD，设备可能回 NAK/STALL，或把忙碌误判成失败。第二，下载结束必须用零长度 DNLOAD 明确宣告，设备不能靠“收到少于 wTransferSize 的短包”自动判断结束——这与 UPLOAD 不同；UPLOAD 由设备用短包/零长度结束，DNLOAD 由主机用零长度请求结束。把两者混在一起，会出现最后一包已收到、设备却不 manifest，主机以为卡死的情况。 </p><pre><code>DFU 请求（全部 wIndex=接口号）：
DFU_DETACH    0x00  21 00 [timeout ms] ii 00 00   仅在 Runtime；设备重枚举进入 DFU 模式
DFU_DNLOAD    0x01  21 01 [block]      ii [len]   OUT；首块块号为 0；wLength=0 表示下载结束
DFU_UPLOAD    0x02  A1 02 [block]      ii [len]   IN；设备返回块数据，短包/0 长度表示结束
DFU_GETSTATUS 0x03  A1 03 00 00        ii 06 00   返回 6 B：bStatus, bwPollTimeout[3], bState, iString
DFU_CLRSTATUS 0x04  21 04 00 00        ii 00 00   从 dfuERROR 清到 dfuIDLE
DFU_GETSTATE  0x05  A1 05 00 00        ii 01 00   返回 1 B 状态
DFU_ABORT     0x06  21 06 00 00        ii 00 00   终止下载/上传，回到 dfuIDLE

状态值（DFU 1.1）：appIDLE=0, appDETACH=1, dfuIDLE=2, dfuDNLOAD-SYNC=3, dfuDNBUSY=4,
dfuDNLOAD-IDLE=5, dfuMANIFEST-SYNC=6, dfuMANIFEST=7, dfuMANIFEST-WAIT-RESET=8,
dfuUPLOAD-IDLE=9, dfuERROR=10

一次成功下载的典型时序：
HOST: DFU_DETACH -&gt; (重枚举) -&gt; DFU_GETSTATUS(state=dfuIDLE)
HOST: DFU_DNLOAD(block 0, data) -&gt; DEV: dfuDNLOAD-SYNC
HOST: DFU_GETSTATUS -&gt; DEV: bState=dfuDNBUSY, bwPollTimeout=10 ms
HOST: (wait 10 ms) -&gt; DFU_GETSTATUS -&gt; bState=dfuDNLOAD-IDLE
... 重复到最后一包 ...
HOST: DFU_DNLOAD(block N, wLength=0) -&gt; DEV: dfuMANIFEST-SYNC
HOST: DFU_GETSTATUS -&gt; DEV: bState=dfuMANIFEST / OK -&gt; 复位 -&gt; appIDLE</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · DFU 状态与主机动作（条件：DFU 1.1；具体设备可能在 DNBUSY 与 MANIFEST 阶段停留更久）</caption><thead><tr><th>状态</th><th>值</th><th>含义</th><th>主机应做什么</th><th>设备应做什么</th></tr></thead><tbody><tr><td>appIDLE</td><td>0</td><td>应用运行，Runtime 接口可接收 DETACH</td><td>需要升级时发 DFU_DETACH</td><td>准备脱离应用并重新枚举</td></tr><tr><td>appDETACH</td><td>1</td><td>应用正在脱离</td><td>等待设备重枚举/复位</td><td>在超时内完成脱离开关</td></tr><tr><td>dfuIDLE</td><td>2</td><td>DFU 模式空闲，等待下载/上传</td><td>发 DNLOAD/UPLOAD 或 GETSTATUS</td><td>清空会话，可接收 block 0</td></tr><tr><td>dfuDNLOAD-SYNC</td><td>3</td><td>已收块，等待主机查询状态</td><td>发 GETSTATUS</td><td>准备返回 DNBUSY 或 DNLOAD-IDLE</td></tr><tr><td>dfuDNBUSY</td><td>4</td><td>正在写 Flash/擦除</td><td>按 bwPollTimeout 等待后 GETSTATUS</td><td>写入完成转 DNLOAD-IDLE；失败转 dfuERROR</td></tr><tr><td>dfuDNLOAD-IDLE</td><td>5</td><td>块处理完成，可接下一块</td><td>发下一块 DNLOAD；或零长度结束</td><td>更新块号，继续接收或进入 MANIFEST-SYNC</td></tr><tr><td>dfuMANIFEST-SYNC</td><td>6</td><td>收到结束请求，等待查询</td><td>GETSTATUS，准备等待/复位</td><td>校验镜像、提交映射/槽位</td></tr><tr><td>dfuMANIFEST</td><td>7</td><td>正在 manifest</td><td>按 poll timeout 继续查</td><td>完成提交；成功回 OK，失败转 dfuERROR</td></tr><tr><td>dfuMANIFEST-WAIT-RESET</td><td>8</td><td>manifest 完成，等待主机复位</td><td>发 USB reset 或等待重枚举</td><td>复位后回应用</td></tr><tr><td>dfuUPLOAD-IDLE</td><td>9</td><td>上传空闲，可接下一块</td><td>发 UPLOAD 或零长度结束</td><td>返回块数据；末块短包/零长度</td></tr><tr><td>dfuERROR</td><td>10</td><td>出错了，等待清错</td><td>GETSTATUS 读原因，再发 CLRSTATUS</td><td>保持错误码与状态，直到 CLRSTATUS</td></tr></tbody></table></div><h2 id="状态码与错误恢复-读得懂-bstatus-才知道下一步" tabindex="-1">状态码与错误恢复：读得懂 bStatus，才知道下一步 <a class="header-anchor" href="#状态码与错误恢复-读得懂-bstatus-才知道下一步" aria-label="Permalink to &quot;状态码与错误恢复：读得懂 bStatus，才知道下一步&quot;">​</a></h2><p><code>DFU_GETSTATUS</code> 返回的 <code>bStatus</code> 是主机判断“为什么失败”的主要依据。0x00 表示成功；0x01–0x0B 分别是目标、文件、写、擦除、查空、编程、校验、地址、未完成、固件、厂商等错误；0x0C 表示 USB 复位、0x0D 表示上电复位，二者通常是“状态查询期间设备复位”的提示，不等于镜像坏；0x0E 未知错误、0x0F STALLEDPKT 表示设备因非法请求而 stall 了控制管道。设备一旦进入 <code>dfuERROR</code>，必须等主机发 <code>DFU_CLRSTATUS</code> 才回到 <code>dfuIDLE</code>；主机如果只重试 DNLOAD 不先清错，通常会继续被 STALL，表现为“工具卡住/无响应”。 </p><p> 恢复顺序建议固定为：<code>GETSTATUS</code> 读 bStatus、bState、poll timeout → 若为 <code>dfuERROR</code>，记录错误码并 <code>CLRSTATUS</code> → 重新从 block 0 开始（DFU 1.1 没有断点续传）→ 若设备已复位回 Runtime，重新 <code>DETACH</code>。对 <code>errVERIFY/errPROG</code> 这类可能由瞬态掉电、Flash 忙引起的错误，可做有限次数重试并从头开始；对 <code>errFIRMWARE/errVENDOR</code>（签名、版本策略）不要无脑重试，应该把“镜像不可信/不允许”上报给用户或服务端。对主机脚本而言，区分“可重试传输错误”和“不可重试策略拒绝”比单纯重连重要得多。 </p><pre><code>DFU bStatus 一览（DFU 1.1）：
0x00 OK                  0x08 errADDRESS       0x0C errUSBR（状态查询时发生 USB 复位）
0x01 errTARGET           0x09 errNOTDONE      0x0D errPOR（上电复位）
0x02 errFILE             0x0A errFIRMWARE     0x0E errUNKNOWN
0x03 errWRITE            0x0B errVENDOR       0x0F errSTALLEDPKT（非法请求导致 STALL）
0x04 errERASE
0x05 errCHECK_ERASED     典型处理：
0x06 errPROG             传输类：GETSTATUS -&gt; CLRSTATUS -&gt; 从 block 0 重试（限次）
0x07 errVERIFY           策略类（FIRMWARE/VENDOR）：停止重试，保留旧镜像并上报告警</code></pre><h2 id="清单、签名与防变砖-dfu-后缀只是第一道门" tabindex="-1">清单、签名与防变砖：DFU 后缀只是第一道门 <a class="header-anchor" href="#清单、签名与防变砖-dfu-后缀只是第一道门" aria-label="Permalink to &quot;清单、签名与防变砖：DFU 后缀只是第一道门&quot;">​</a></h2><p> DFU 1.1 在附录里定义了 16 字节文件后缀，附在固件末尾：<code>bcdDevice</code>（镜像/设备版本，2 B）、<code>idProduct</code>（2 B）、<code>idVendor</code>（2 B）、<code>bcdDFU</code>（2 B，DFU 1.1 为 0x0110）、<code>ucDfuSignature</code>（3 B，ASCII “UFD”）、<code>bLength</code>（1 B，固定 16）、<code>dwCRC</code>（4 B）。CRC 覆盖“整个文件除去最后 4 字节 dwCRC”的部分：反射 CRC-32、多项式 0xEDB88320、初值 0xFFFFFFFF、末尾不做异或——它等于标准 CRC-32 的按位取反，用 Python 写就是 <code>~zlib.crc32(data) &amp; 0xFFFFFFFF</code>。主机工具（如 <code>dfu-util</code>）在下载前会校验后缀与 VID/PID/版本；后缀缺失或 CRC 不符时，工具应拒绝下载或至少告警。 </p><p> 必须把后缀的定位说清楚：<strong>它防的是文件传输/存储过程中的意外损坏，不是恶意篡改</strong>。攻击者改了镜像后可以重算 CRC，所以生产 bootloader 必须验证密码学签名：镜像头里带版本、长度、镜像哈希与签名字段，bootloader 用烧在 OTP/ROM 或受保护区的公钥验签；版本对抗回滚也不能只看镜像里的 version 字段（可被改），而要结合单调计数器/OTP 版本或安全启动链。Demo 用共享密钥 HMAC 模拟“签名”仅为了在一个标准库脚本里演示验签失败路径，真实产品应使用 ECDSA/RSA/Ed25519 或厂商安全方案，并把公钥、算法与密钥轮换纳入量产与售后流程。 </p><p> 真正防变砖还要解决“写到一半”的问题。DFU 1.1 没有断点续传，也没有规定 A/B 槽；如果 bootloader 在收到零长度 DNLOAD 前就把新镜像写进唯一的应用区，掉电时旧应用已被擦、新应用又没写完，设备就只剩 bootloader。此时只要 bootloader 本身完好且能进入 DFU，仍然可以重刷，不能算永久变砖；但如果升级流程还会擦写 bootloader、或者设备在应用无效时不再进入 DFU，那就真的失去恢复路径。稳妥做法是：bootloader 独立且不可被本次 DFU 覆盖；新镜像先进入 staging/备用槽；只有完整校验（长度、CRC、签名、版本策略）通过后才写“可启动”标记；启动时若新槽自检/看门狗失败，回退旧槽；同时保留按键或上电时序强制进入 DFU 的硬件路径。 </p><pre><code>DFU 文件后缀（16 字节，位于文件末尾；字段以小端存储）：
偏移  长度  字段              示例
0     2     bcdDevice         03 01           (镜像版本 0x0103)
2     2     idProduct         01 00           (PID 0x0001)
4     2     idVendor          09 12           (VID 0x1209)
6     2     bcdDFU            10 01           (DFU 1.1 = 0x0110)
8     3     ucDfuSignature    55 46 44        (&quot;UFD&quot;)
11    1     bLength           10              (16)
12    4     dwCRC             D3 AC 02 A3     (示例值；覆盖此前全部字节)

CRC 计算：~zlib.crc32(file_bytes_without_last_4) &amp; 0xFFFFFFFF
注意：后缀是“文件级”约定；主机工具一般在下载前校验并剥离后缀。
不同 bootloader 对“设备是否接收后缀”的处理不同，需按工具实测；本页 Demo 剥离后缀，
设备镜像头自带 CRC/HMAC/版本，manifest 时再验一次。</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · 防变砖设计的四层措施与失效边界（条件：MCU/SoC 内置 Flash 或外置 Flash；具体实现随芯片安全能力）</caption><thead><tr><th>层次</th><th>措施</th><th>挡住的风险</th><th>仍然挡不住 / 注意事项</th></tr></thead><tbody><tr><td>下载路径</td><td>ROM/独立 bootloader + 按键/看门狗强制进 DFU；应用区之外保留升级栈</td><td>应用损坏后无法升级；升级中复位后失联</td><td>bootloader 自身被擦/被破坏；Flash 读保护/启动配置被误改；需硬件恢复点</td></tr><tr><td>镜像校验</td><td>长度、CRC、签名（公钥在受保护存储）、版本策略在 manifest 前完成</td><td>损坏镜像、错误型号、恶意镜像、降级到漏洞版本</td><td>签名私钥泄漏；公钥可被替换；只验 CRC 不验签等于没防篡改</td></tr><tr><td>槽位与提交</td><td>staging/备用槽、原子提交标记、A/B 槽；只有验证通过才切换启动槽</td><td>写到一半掉电、manifest 中断、新镜像启动失败</td><td>单槽擦除旧镜像；提交标记本身写坏；两个槽都无效时仍要能进 DFU</td></tr><tr><td>启动回滚</td><td>看门狗 + 启动尝试计数；新槽连续失败回退旧槽；版本计数不可回退</td><td>新镜像能下载但运行即崩、启动后被看门狗复位</td><td>旧槽被擦；回滚与抗回滚冲突；计数器/标志写入不具备原子性</td></tr></tbody></table></div><h2 id="可运行-demo-dfu-状态机、抗回滚与断电恢复" tabindex="-1">可运行 Demo：DFU 状态机、抗回滚与断电恢复 <a class="header-anchor" href="#可运行-demo-dfu-状态机、抗回滚与断电恢复" aria-label="Permalink to &quot;可运行 Demo：DFU 状态机、抗回滚与断电恢复&quot;">​</a></h2><p> 下面这段 Python 用标准库实现了 DFU 1.1 的 11 状态模型与主机流程：设备上电运行 0x0102，主机发 <code>DFU_DETACH</code> 进入 dfuIDLE，按 <code>wTransferSize=256</code> 把镜像分块 DNLOAD，每块后用 GETSTATUS 轮询（首块故意返回 DNBUSY 与 10 ms 轮询时间），最后用零长度 DNLOAD 触发 manifest；设备校验镜像头的 magic、长度、CRC、HMAC 与最低版本 0x0102，成功后切到 0x0103 并保留旧槽。随后脚本尝试上传带合法文件 CRC 的 0x0101 降级包，设备在 manifest 时以 <code>errFIRMWARE</code> 拒绝，主机 CLRSTATUS 后旧版本仍是 0x0103；最后模拟升级 0x0104 时只发两块就断电，bootloader 选择仍有效的 0x0103，暂存区丢弃，主机必须从 block 0 重来。Demo 的镜像头、HMAC 密钥、槽位与 DFU 后缀均为构造模型，不对应任何真实产品；代码只依赖 Python 3 标准库。 </p><pre><code>#!/usr/bin/env python3
&quot;&quot;&quot;DFU 1.1 state-machine model: runtime/DFU, DNLOAD, GETSTATUS, manifest, suffix.
Stdlib only. Bootloader, image header and shared-key MAC are constructed models.
&quot;&quot;&quot;
import hashlib
import hmac
import struct
import zlib

APP_IDLE, APP_DETACH, DFU_IDLE, DNLOAD_SYNC, DNBUSY, DNLOAD_IDLE = 0, 1, 2, 3, 4, 5
MANIFEST_SYNC, MANIFEST, MANIFEST_WAIT_RESET, UPLOAD_IDLE, DFU_ERROR = 6, 7, 8, 9, 10
STATE_NAME = {0: &quot;appIDLE&quot;, 1: &quot;appDETACH&quot;, 2: &quot;dfuIDLE&quot;, 3: &quot;dfuDNLOAD-SYNC&quot;, 4: &quot;dfuDNBUSY&quot;,
              5: &quot;dfuDNLOAD-IDLE&quot;, 6: &quot;dfuMANIFEST-SYNC&quot;, 7: &quot;dfuMANIFEST&quot;,
              8: &quot;dfuMANIFEST-WAIT-RESET&quot;, 9: &quot;dfuUPLOAD-IDLE&quot;, 10: &quot;dfuERROR&quot;}
ERR_VERIFY, ERR_FIRMWARE, ERR_VENDOR = 0x07, 0x0A, 0x0B
VID, PID = 0x1209, 0x0001
MIN_VERSION, INITIAL_VERSION = 0x0102, 0x0102
KEY = b&quot;demo-key-not-for-production&quot;
TRANSFER_SIZE = 256
HEADER = struct.Struct(&quot;&lt;4sHII16s&quot;)      # magic, version, payload len, crc32, mac16


def build_image(version, payload):
    mac = hmac.new(KEY, payload, hashlib.sha256).digest()[:16]
    return HEADER.pack(b&quot;KBFW&quot;, version, len(payload), zlib.crc32(payload) &amp; 0xFFFFFFFF, mac) + payload


def dfu_suffix(image, version=0x0103):
    prefix = struct.pack(&quot;&lt;HHHH3sB&quot;, version, PID, VID, 0x0110, b&quot;UFD&quot;, 16)
    crc = (~zlib.crc32(image + prefix)) &amp; 0xFFFFFFFF      # DFU CRC: reflected, no final XOR
    return prefix + struct.pack(&quot;&lt;I&quot;, crc)


def parse_dfu_file(blob):
    suffix = blob[-16:]
    ver, pid, vid, dfu, sig, blen, crc = struct.unpack(&quot;&lt;HHHH3sBI&quot;, suffix)
    computed = (~zlib.crc32(blob[:-4])) &amp; 0xFFFFFFFF
    ok = (sig == b&quot;UFD&quot; and blen == 16 and dfu == 0x0110 and crc == computed)
    return image_of(blob), {&quot;version&quot;: ver, &quot;vid&quot;: vid, &quot;pid&quot;: pid, &quot;bcdDFU&quot;: dfu,
                            &quot;signature&quot;: sig.decode(), &quot;length&quot;: blen,
                            &quot;crc&quot;: crc, &quot;crc_calc&quot;: computed, &quot;ok&quot;: ok}


def image_of(blob):
    return blob[:-16]


class DfuDevice:
    def __init__(self):
        self.state = APP_IDLE
        self.active_version = INITIAL_VERSION
        self.prev_version = None
        self.staging = bytearray()
        self.expected_block = 0
        self.slow_once = True
        self.err_code = 0
        self.last_reason = &quot;&quot;
        self.staging_slot = &quot;B&quot;

    def detach(self, timeout_ms):
        if self.state == APP_IDLE:
            self.state = DFU_IDLE
            self.staging.clear()
            self.expected_block = 0
            self.slow_once = True
            return True
        return False

    def dnload(self, block, data):
        if self.state not in (DFU_IDLE, DNLOAD_IDLE):
            return False
        if block != self.expected_block:
            self.state = DFU_ERROR
            self.err_code = ERR_VERIFY
            self.last_reason = &quot;unexpected block %d (expected %d)&quot; % (block, self.expected_block)
            return False
        if len(data) &gt; TRANSFER_SIZE:
            self.state = DFU_ERROR
            self.err_code = ERR_VERIFY
            self.last_reason = &quot;block larger than wTransferSize&quot;
            return False
        if data:
            self.staging += data
            self.expected_block += 1
            self.state = DNLOAD_SYNC
        else:
            self.state = MANIFEST_SYNC
        return True

    def get_status(self):
        status, poll = 0, 0
        if self.state == DNLOAD_SYNC:
            if self.slow_once:
                self.slow_once = False
                self.state = DNBUSY
                poll = 10
            else:
                self.state = DNLOAD_IDLE
        elif self.state == DNBUSY:
            self.state = DNLOAD_IDLE
            poll = 10
        elif self.state == MANIFEST_SYNC:
            ok, reason = self.verify_and_manifest()
            self.last_reason = reason
            if ok:
                self.state = MANIFEST
            else:
                self.state = DFU_ERROR
                status = self.err_code
        elif self.state == DFU_ERROR:
            status = self.err_code
        raw = bytes([status]) + poll.to_bytes(3, &quot;little&quot;) + bytes([self.state, 0])
        return raw

    def verify_and_manifest(self):
        data = bytes(self.staging)
        if len(data) &lt; HEADER.size:
            self.err_code = ERR_VERIFY
            return False, &quot;image shorter than header&quot;
        magic, version, length, crc, mac = HEADER.unpack_from(data, 0)
        payload = data[HEADER.size:]
        if magic != b&quot;KBFW&quot;:
            self.err_code = ERR_FIRMWARE
            return False, &quot;bad magic&quot;
        if length != len(payload):
            self.err_code = ERR_VERIFY
            return False, &quot;length field %d != payload %d&quot; % (length, len(payload))
        calc = zlib.crc32(payload) &amp; 0xFFFFFFFF
        if calc != crc:
            self.err_code = ERR_VERIFY
            return False, &quot;payload CRC mismatch&quot;
        expect = hmac.new(KEY, payload, hashlib.sha256).digest()[:16]
        if not hmac.compare_digest(expect, mac):
            self.err_code = ERR_VENDOR
            return False, &quot;signature/MAC mismatch&quot;
        if version &lt; MIN_VERSION:
            self.err_code = ERR_FIRMWARE
            return False, &quot;version 0x%04X &lt; min 0x%04X (anti-rollback)&quot; % (version, MIN_VERSION)
        self.prev_version = self.active_version
        self.active_version = version
        self.slow_once = True
        return True, &quot;magic=KBFW version=0x%04X crc=OK mac=OK min=0x%04X&quot; % (version, MIN_VERSION)

    def clrstatus(self):
        if self.state == DFU_ERROR:
            self.state = DFU_IDLE
            self.staging.clear()
            self.expected_block = 0
            self.last_reason = &quot;&quot;
            return True
        return False

    def complete_manifest(self):
        &quot;&quot;&quot;Host waits for re-enumeration: bootloader boots the newly manifested slot.&quot;&quot;&quot;
        if self.state == MANIFEST:
            self.state = APP_IDLE
            self.staging.clear()
            self.expected_block = 0
            return True
        return False

    def power_loss(self):
        self.staging.clear()
        self.expected_block = 0
        self.state = APP_IDLE if self.active_version &gt;= MIN_VERSION else DFU_IDLE
        return self.state


class DfuHost:
    def __init__(self, dev):
        self.dev = dev

    def get_status(self):
        raw = self.dev.get_status()
        status, poll = raw[0], int.from_bytes(raw[1:4], &quot;little&quot;)
        return {&quot;status&quot;: status, &quot;poll&quot;: poll, &quot;state&quot;: raw[4]}

    def download(self, image, label):
        blocks = [image[i:i + TRANSFER_SIZE] for i in range(0, len(image), TRANSFER_SIZE)]
        print(&quot;-- %s: image %d B -&gt; %d blocks --&quot; % (label, len(image), len(blocks)))
        for i, b in enumerate(blocks):
            if not self.dev.dnload(i, b):
                print(&quot;  block %d: DNLOAD rejected (state=%s)&quot; % (i, STATE_NAME[self.dev.state]))
                return self.get_status()
            st = self.get_status()
            if st[&quot;state&quot;] == DNBUSY:
                print(&quot;  block %d (%3d B): GETSTATUS -&gt; DNBUSY, bwPollTimeout=%d ms&quot; % (i, len(b), st[&quot;poll&quot;]))
                st = self.get_status()
            print(&quot;  block %d (%3d B): GETSTATUS -&gt; %s&quot; % (i, len(b), STATE_NAME[st[&quot;state&quot;]]))
        if not self.dev.dnload(len(blocks), b&quot;&quot;):
            print(&quot;  zero-length DNLOAD rejected (state=%s)&quot; % STATE_NAME[self.dev.state])
            return self.get_status()
        st = self.get_status()
        if st[&quot;state&quot;] == MANIFEST_SYNC:
            st = self.get_status()
        print(&quot;  zero-length DNLOAD -&gt; %s, bStatus=0x%02X&quot; % (STATE_NAME[st[&quot;state&quot;]], st[&quot;status&quot;]))
        if self.dev.last_reason:
            print(&quot;  manifest: %s&quot; % self.dev.last_reason)
        return st


def main():
    dev = DfuDevice()
    host = DfuHost(dev)
    print(&quot;=== DFU model: active app 0x%04X, wTransferSize=%d, runtime -&gt; DFU ===&quot; % (
        dev.active_version, TRANSFER_SIZE))
    dev.detach(1000)
    print(&quot;host: DFU_DETACH (timeout 1000 ms) -&gt; re-enumerated in DFU mode, state=%s&quot; % STATE_NAME[dev.state])

    payload = bytes((i * 13 + 7) &amp; 0xFF for i in range(1200))
    image = build_image(0x0103, payload)
    suffix = dfu_suffix(image, 0x0103)
    blob = image + suffix
    img, meta = parse_dfu_file(blob)
    print(&quot;\\n=== host checks DFU file (image %d B + suffix 16 B) ===&quot; % len(image))
    print(&quot;  suffix: sig=%s len=%d bcdDFU=0x%04X VID:PID=%04X:%04X bcdDevice=0x%04X&quot; % (
        meta[&quot;signature&quot;], meta[&quot;length&quot;], meta[&quot;bcdDFU&quot;], meta[&quot;vid&quot;], meta[&quot;pid&quot;], meta[&quot;version&quot;]))
    print(&quot;  dwCRC=0x%08X calc=0x%08X -&gt; %s; host strips suffix before download&quot; % (
        meta[&quot;crc&quot;], meta[&quot;crc_calc&quot;], &quot;OK&quot; if meta[&quot;ok&quot;] else &quot;BAD&quot;))
    st = host.download(img, &quot;upgrade 0x0102 -&gt; 0x0103&quot;)
    if st[&quot;state&quot;] == MANIFEST:
        dev.complete_manifest()
        print(&quot;  re-enumerated: %s active=0x%04X prev=0x%04X (old slot kept for rollback)&quot; % (
            STATE_NAME[dev.state], dev.active_version, dev.prev_version))

    print(&quot;\\n=== downgrade attempt: 0x0101 with valid file CRC ===&quot;)
    image2 = build_image(0x0101, payload)
    img2, meta2 = parse_dfu_file(image2 + dfu_suffix(image2, 0x0101))
    print(&quot;  file CRC check=%s; sending image %d B&quot; % (&quot;OK&quot; if meta2[&quot;ok&quot;] else &quot;BAD&quot;, len(img2)))
    dev.detach(1000)
    print(&quot;  host: DFU_DETACH again -&gt; %s&quot; % STATE_NAME[dev.state])
    st2 = host.download(img2, &quot;downgrade 0x0103 -&gt; 0x0101&quot;)
    if st2[&quot;state&quot;] == DFU_ERROR:
        print(&quot;  host: DFU_CLRSTATUS -&gt; %s; active remains 0x%04X&quot; % (
            STATE_NAME[DFU_IDLE if dev.clrstatus() else dev.state], dev.active_version))

    print(&quot;\\n=== power loss after 2 blocks of 0x0104 ===&quot;)
    image3 = build_image(0x0104, payload)
    img3, meta3 = parse_dfu_file(image3 + dfu_suffix(image3, 0x0104))
    print(&quot;  file CRC check=%s; state=%s; sending blocks 0..1 then cut power&quot; % (
        &quot;OK&quot; if meta3[&quot;ok&quot;] else &quot;BAD&quot;, STATE_NAME[dev.state]))
    if dev.state == APP_IDLE:
        dev.detach(1000)
    for i in range(2):
        dev.dnload(i, img3[i * TRANSFER_SIZE:(i + 1) * TRANSFER_SIZE])
        host.get_status()
    state = dev.power_loss()
    print(&quot;  bootloader: %s active=0x%04X; staging discarded, no resume (restart from block 0)&quot; % (
        STATE_NAME[state], dev.active_version))


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p> 保存为 <code>dfu_state_demo.py</code> 后运行 <code>python dfu_state_demo.py</code>。本机实跑输出如下（Python 3.12）。要点：① 16 字节 DFU 后缀的 <code>dwCRC</code> 与脚本重新计算一致，主机剥离后缀后发送 1230 字节镜像，共 5 块；② 首块 GETSTATUS 返回 DNBUSY（poll 10 ms），再查才进入 DNLOAD-IDLE，后续块直接完成；③ 零长度 DNLOAD 后经过 MANIFEST-SYNC 到 MANIFEST，manifest 打印 magic、版本、CRC、MAC 校验通过，重枚举后 active 从 0x0102 变为 0x0103、旧槽保留；④ 0x0101 降级包在 manifest 被 <code>0x0A errFIRMWARE</code> 拒绝，CLRSTATUS 后仍为 0x0103；⑤ 0x0104 只发两块就断电，重启后仍为 0x0103，无断点续传。 </p><pre><code>=== DFU model: active app 0x0102, wTransferSize=256, runtime -&gt; DFU ===
host: DFU_DETACH (timeout 1000 ms) -&gt; re-enumerated in DFU mode, state=dfuIDLE

=== host checks DFU file (image 1230 B + suffix 16 B) ===
  suffix: sig=UFD len=16 bcdDFU=0x0110 VID:PID=1209:0001 bcdDevice=0x0103
  dwCRC=0xA302ACD3 calc=0xA302ACD3 -&gt; OK; host strips suffix before download
-- upgrade 0x0102 -&gt; 0x0103: image 1230 B -&gt; 5 blocks --
  block 0 (256 B): GETSTATUS -&gt; DNBUSY, bwPollTimeout=10 ms
  block 0 (256 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  block 1 (256 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  block 2 (256 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  block 3 (256 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  block 4 (206 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  zero-length DNLOAD -&gt; dfuMANIFEST, bStatus=0x00
  manifest: magic=KBFW version=0x0103 crc=OK mac=OK min=0x0102
  re-enumerated: appIDLE active=0x0103 prev=0x0102 (old slot kept for rollback)

=== downgrade attempt: 0x0101 with valid file CRC ===
  file CRC check=OK; sending image 1230 B
  host: DFU_DETACH again -&gt; dfuIDLE
-- downgrade 0x0103 -&gt; 0x0101: image 1230 B -&gt; 5 blocks --
  block 0 (256 B): GETSTATUS -&gt; DNBUSY, bwPollTimeout=10 ms
  block 0 (256 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  block 1 (256 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  block 2 (256 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  block 3 (256 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  block 4 (206 B): GETSTATUS -&gt; dfuDNLOAD-IDLE
  zero-length DNLOAD -&gt; dfuERROR, bStatus=0x0A
  manifest: version 0x0101 &lt; min 0x0102 (anti-rollback)
  host: DFU_CLRSTATUS -&gt; dfuIDLE; active remains 0x0103

=== power loss after 2 blocks of 0x0104 ===
  file CRC check=OK; state=dfuIDLE; sending blocks 0..1 then cut power
  bootloader: appIDLE active=0x0103; staging discarded, no resume (restart from block 0)</code></pre><p> 这段 Demo 的验证重点是把“成功路径”与“失败路径”放在同一条状态机上。改 <code>wTransferSize</code> 为 512、每块数据相应变化，检查 DNBUSY 与块号累计是否仍正确；把镜像 payload 改一个字节但不改头里的 CRC，观察 manifest 应返回 <code>errVERIFY</code>；把签名改坏，观察 <code>errVENDOR</code>；把最低版本改成 0x0102 以上，观察降级拒绝仍生效。还可以在两个块之间插 <code>power_loss()</code>，验证旧版本仍可启动且重启后必须从 block 0 重来。真实 bootloader 还要把这些状态写入日志、在 manifest 期间处理看门狗、对 Flash 编程失败做重试与坏块处理，并把“新镜像启动自检失败回滚”纳入测试。 </p><h2 id="失效反例-升级中断后-设备-还能进-dfu-却再也起不来" tabindex="-1">失效反例：升级中断后，设备“还能进 DFU”却再也起不来 <a class="header-anchor" href="#失效反例-升级中断后-设备-还能进-dfu-却再也起不来" aria-label="Permalink to &quot;失效反例：升级中断后，设备“还能进 DFU”却再也起不来&quot;">​</a></h2><p><strong>现象：</strong>一台带 USB 升级口的控制器在客户现场升级到 60% 时被断电。重新上电后设备能枚举为 DFU 设备，<code>dfu-util -l</code> 也能看到；但售后人员用工具重刷，进度走到 manifest 就报 <code>Error during download get_status</code>，状态读回 <code>dfuERROR</code>，反复重试都一样，设备再也不能启动应用。客户认为“升级把设备刷砖了”。 </p><p><strong>根因：</strong>通常是两层问题叠加。第一，bootloader 只有单应用槽，下载开始就把旧应用擦除并直接写新镜像；断电后应用区既不完整也没有旧版本，启动校验失败后只能停在 DFU 模式。第二，bootloader 的 manifest 把目标槽标记为“有效”前先写了一个提交标记，但该标记在旧镜像被擦后就不可恢复；或者 bootloader 在上一次失败后停在 <code>dfuERROR</code>，而售后脚本没有先发 <code>CLRSTATUS</code>，只是一遍遍重发 DNLOAD，于是每次都被 STALL/拒绝，看起来像“再也刷不进去”。如果产品还把 bootloader 也放在同一个升级区，或升级过程中擦掉了启动配置（选项字节/分区表），那才是真正的不可恢复变砖。 </p><p><strong>验证：</strong>①在 0%、30%、60%、manifest 各时刻断电，重新上电记录 <code>dfu-util -l</code>、<code>-D</code> 的完整日志与状态值；②读回 bootloader 的启动选择标志与两个槽的首尾哈希，确认旧槽是否在下载开始就被擦；③检查失败后状态是否停在 <code>dfuERROR</code>，先发 <code>CLRSTATUS</code> 再重试是否恢复；④用 JTAG/SWD 读启动日志，确认看门狗与回滚是否触发。若“无法恢复”只在 bootloader 版本更新后出现，重点核对升级脚本是否错误地擦写了 bootloader 区域或选项字节。 </p><p><strong>对策：</strong>把“下载”和“提交”彻底分开：新镜像写入 staging/备用槽，旧槽保持可启动；manifest 只做校验 + 原子切换启动标志；任何时刻断电，bootloader 都能选择旧槽。单槽产品至少要做到“写新镜像前不擦旧镜像”，可借助外部 Flash 或压缩后的备份，但这通常不如 A/B 可靠。bootloader 自身通过独立通道/双 bootloader 更新，不要用会擦除自己的同一路径；保留硬件强制 DFU（按键、测试点、上电时序）与看门狗恢复。主机工具在失败后先读状态：<code>dfuERROR</code> → <code>CLRSTATUS</code> → 从 block 0 重试；<code>errFIRMWARE/errVENDOR</code> → 不要重试，转人工/上报。最后用“断电矩阵 + 启动自检 + 回滚”的验收，而不是一次顺利升级。 </p><div class="callout warn"><div class="callout-title">DFU 后缀 CRC 不是签名</div><p> DFU 后缀的 CRC 只能发现传输/存储中的偶然错误；任何人都能改镜像后重算 CRC。若产品需要防篡改、防降级、防未授权固件，必须在 bootloader 里用受保护公钥验证镜像签名，并配合版本计数/安全启动。把“dfu-util 校验通过”当成“固件可信”，是把完整性问题当成了安全问题。另：DFU 1.1 不提供断点续传，任何中断后都从头开始；主机重试策略要按这一点设计。 </p></div><h2 id="测试与验收清单" tabindex="-1">测试与验收清单 <a class="header-anchor" href="#测试与验收清单" aria-label="Permalink to &quot;测试与验收清单&quot;">​</a></h2><ol class="steps"><li><strong>描述符与能力位：</strong>Runtime/DFU 两种协议的接口描述符正确；DFU 功能描述符 9 字节、<code>wTransferSize</code> 与 EP0 缓冲匹配、<code>bcdDFUVersion=0x0110</code>；<code>bmAttributes</code> 声明与实际实现一致。</li><li><strong>模式切换：</strong><code>DFU_DETACH</code> 能进入 DFU 模式；<code>WillDetach=1</code> 时自行重枚举，为 0 时主机在 <code>wDetachTimeOut</code> 内发复位；应用崩溃/按键/看门狗都能强制进 DFU。</li><li><strong>请求与状态机：</strong>块号从 0 递增；DNLOAD 数据长度不超过 <code>wTransferSize</code>；零长度 DNLOAD 结束；GETSTATUS 正确返回 bStatus、bwPollTimeout、bState；主机按 poll timeout 轮询；UPLOAD 以短包/零长度结束。</li><li><strong>错误恢复：</strong>非法请求、写保护、Flash 忙、校验失败分别返回合理 bStatus；设备进 dfuERROR 后能被 CLRSTATUS 清除；主机区分可重试（WRITE/PROG/VERIFY 瞬态）与策略拒绝（FIRMWARE/VENDOR）。</li><li><strong>文件级校验：</strong>正确生成/解析 16 字节后缀（VID/PID/版本/UFD/长度/CRC）；CRC 计算覆盖除末 4 字节外的全部内容；主机工具在 CRC/VID/PID 不符时拒绝；明确“后缀 CRC 不等于签名”。</li><li><strong>镜像签名与抗回滚：</strong>bootloader 用受保护公钥验签；版本/单调计数策略在 manifest 前检查；错误密钥、被改镜像、低于最低版本、重复版本都有明确拒绝码；密钥轮换与恢复路径有预案。</li><li><strong>槽位与原子提交：</strong>新镜像写 staging/备用槽；旧槽在新镜像启动自检通过前不擦；提交标记与启动选择有掉电原子性；两槽都无效时仍能进入 DFU。</li><li><strong>断电矩阵：</strong>在每块、零长度 DNLOAD、manifest、提交标记、首次启动、看门狗回滚等时刻分别断电；重启后检查启动版本、旧版本可回退性、文件哈希与日志。</li><li><strong>主机工具链：</strong><code>dfu-util</code>/厂商工具能列出设备、下载、上传（若支持）、失败重试；Windows 驱动绑定（WinUSB 等）、Linux udev 权限与 macOS 可用性分别验证。</li><li><strong>量产与售后：</strong>产线烧录、开发者升级、售后应急恢复三条路径分别演练；记录镜像版本、签名、槽位状态与升级日志；确保“升级失败”不会阻断下一次重刷。</li></ol><p> 升级协议的复杂度不在“发数据”，而在“失败之后还能不能回来”。把 DFU 状态机、DFU 后缀、镜像签名与 A/B 槽拆成四个可独立测试的层次，出现问题时就能定位：是请求/状态机错、是文件被改、是版本策略拒绝，还是槽位提交/回滚没做好。若升级镜像本身来自文件系统或外部存储，先按<a href="/embedded/14-protocol-stacks/usb-msc.html">《USB Mass Storage》</a>确认块级写入与 flush 语义；主机枚举与控制传输基础见<a href="/embedded/14-protocol-stacks/usb-2-stack-overview.html">《USB 2.0 协议栈全景》</a>；读到“从磁盘拿固件再升级”的完整链路，可对照<a href="/embedded/03-linux/linux-ota-security.html">《Linux OTA 与安全》</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Device Firmware Upgrade Specification, Revision 1.1</em>（2004）：</strong>Runtime/DFU 模式、接口类 0xFE、DFU 功能描述符、7 条类请求、11 个状态、bStatus 错误码、DFU 文件后缀（附录）与 CRC 定义；本文协议字段、状态值与后缀格式以此为准。</li><li><strong>A 级 · USB Implementers Forum，<em>Universal Serial Bus Specification, Revision 2.0</em>（2000）：</strong>控制传输三阶段、接口/端点描述符、USB 复位与重枚举、<code>wTransferSize</code> 所依赖的 EP0 包长与流控；用于解释 DETACH 后重枚举与复位恢复。</li><li><strong>B 级 · dfu-util 项目文档与源码（<code>dfu_file.c</code> 等，dfu-util 0.11）：</strong>DFU 文件后缀解析、dwCRC 计算（初值 0xFFFFFFFF、无最终异或）、主机轮询与下载流程；具体版本行为以所用 dfu-util 发布为准。</li><li><strong>B 级 · Texas Instruments，<em>Stellaris Application Update Using the USB DFU Class</em>（应用报告 SPMA003A，2011；2013 修订）：</strong>DFU 功能描述符、DNLOAD/GETSTATUS 流程与 Flash 编程状态机的工程示例；用于交叉核对状态跃迁与轮询实现，不替代 DFU 1.1 规范。</li><li><strong>B 级 · MCUboot 项目文档（mcuboot.com，当前版本）：</strong>镜像头、TLV、A/B 槽交换、启动尝试计数与抗回滚策略；用于“槽位与回滚”工程设计的参考，具体配置以所用 MCUboot 版本为准。</li><li><strong>C 级 · Jan Axelson，<em>USB Complete: The Developer&#39;s Guide</em>（Lakeview Research）：</strong>USB 设备固件、控制传输与升级流程的工程化说明；用于入门与交叉核对，不替代 DFU 1.1 与芯片安全手册。</li><li><strong>D 级 · 本页 Demo 与案例：</strong>11 状态模型、1230 字节镜像、16 字节后缀、HMAC 模拟签名、A/B 槽与断电场景均为构造仿真；<code>dwCRC</code> 示例值只对应 Demo 构造文件。真实产品的签名算法、OTP 版本计数、Flash 擦写时间、回滚策略与故障率必须用目标硬件与安全方案实测，不能由本页 Demo 推出。</li></ol><p> 边界：本页聚焦 USB DFU 1.1 的 Runtime/DFU 模式、控制请求、状态机、文件后缀与防变砖架构，不展开 DFU 的替代方案（如 WebUSB、UVC/UAC 自定义升级、BLE OTA、UART IAP）、DfuSe 等厂商扩展格式的地址/元素含义，也不给出具体 MCU 的 Flash 驱动与安全启动实现细节。镜像签名与安全启动的具体算法、密钥管理与认证要求，应以芯片安全手册、产品安全规范与目标认证标准为准。 </p><p> 本页核对截至 2026-12；DFU 1.1 规范文本稳定，但 dfu-util、MCUboot、芯片 bootloader 与操作系统驱动会更新，具体行为以官方最新版本与目标系统实测为准。Demo 仅依赖 Python 3 标准库，已在编写环境实际运行；接入真实设备时，请保留 DFU 文件与镜像头 dump、GETSTATUS 日志、USB 抓包与断电测试记录，以便区分“传输失败”“策略拒绝”与“启动回滚失败”。 </p>`,43)])])}const F=e(a,[["render",s]]);export{f as __pageData,F as default};
