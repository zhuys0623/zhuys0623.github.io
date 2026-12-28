import{_ as a,o as e,c as r,a6 as o}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"OTP 量产烧录与追溯：配置镜像、唯一 ID 与数据闭环","description":"OTP 里不只有 Trim 码，还有配置镜像、唯一 ID、密钥与 CRC。本文讲清量产烧录的数据布局、序列化与追溯、回读校验与锁定、烧录节拍，并给出可运行的 128 B OTP 镜像 Demo：CRC-32 回读、UID 解析与位失效估算。","frontmatter":{"title":"OTP 量产烧录与追溯：配置镜像、唯一 ID 与数据闭环","description":"OTP 里不只有 Trim 码，还有配置镜像、唯一 ID、密钥与 CRC。本文讲清量产烧录的数据布局、序列化与追溯、回读校验与锁定、烧录节拍，并给出可运行的 128 B OTP 镜像 Demo：CRC-32 回读、UID 解析与位失效估算。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/03-test/10-otp-provisioning-traceability.md","filePath":"gaugegas/03-test/10-otp-provisioning-traceability.md","lastUpdated":1798321525000}'),i={name:"gaugegas/03-test/10-otp-provisioning-traceability.md"};function n(s,t,d,l,C,x){return e(),r("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">GaugeGas · 03 测试与量产 · OTP 量产烧录与追溯</div><h1>OTP 量产烧录与追溯：配置镜像、唯一 ID 与数据闭环</h1><p class="doc-lead"> Trim 只解决“调什么”，量产烧录还要回答“写什么、怎么写、写完怎么证明、以后怎么追”。一颗电量计的 OTP 里不只有校准码，还有配置镜像、唯一 ID、密钥与校验码；烧录站、回读校验、锁定与数据上传构成完整数据链。本页讲清 OTP 镜像布局、序列化与追溯、CRC 边界、烧录节拍与失效反例，并用 Python 模型构造一份 128 B 镜像。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-TEST-10</span><span class="chip">维度：测试与量产 · OTP 烧录、配置与追溯</span><span class="chip">适用：测试 / 固件 / 产品 / 质量 / IT</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 很多人把 OTP 烧录理解成“把 Trim 码写进去”，但量产线上真正出问题的，往往不是校准码算错，而是<strong>写错配置、写重 ID、写完没校验、或者校验过了却查不到是哪颗</strong>。OTP 要同时承载校准、配置、身份与安全：Trim 码决定精度，配置镜像决定化学体系、容量、保护阈值与通信行为，唯一 ID 把芯片与晶圆坐标、测试数据、出货批次连起来，密钥与锁定位则决定数据能否被改写或读出。 </p><p> 本页与<a href="/gaugegas/01-chip-design/11-nvm-trim-calibration.html">NVM 与 Trim 校准设计</a>、<a href="/gaugegas/03-test/05-trim-calibration.html">Trim、校准与表征</a>、<a href="/gaugegas/03-test/03-ft.html">FT 成品测试</a>、<a href="/gaugegas/06-reference/03-registers.html">寄存器与 OTP 映射</a>配合阅读。Trim 算法与残差在 05 篇展开，本页聚焦“量产烧录站与数据闭环”。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> OTP 镜像要像固件一样做版本、分段、CRC 与回读：CRC-32 能检出单 bit 翻转，但只检出、不纠错，且必须覆盖所有会被读取的字段；未覆盖的 SPARE 出错的不会报警。唯一 ID 应包含 lot/wafer/x/y/序列号/版本，并由中央发号避免多站点撞号。构造 Demo 的 128 B 镜像含 Trim、配置、12 B UID 与 CRC-32；单 bit 编程失效率 1e-5、置 1 位 258 个时，整颗至少一位失败约 0.26%。 </p></div><h2 id="otp-不只是-trim-量产烧录写进去的五类数据" tabindex="-1">OTP 不只是 Trim：量产烧录写进去的五类数据 <a class="header-anchor" href="#otp-不只是-trim-量产烧录写进去的五类数据" aria-label="Permalink to &quot;OTP 不只是 Trim：量产烧录写进去的五类数据&quot;">​</a></h2><p> 一份可用的 OTP 镜像至少包含五类数据。<strong>校准数据</strong>（Trim 码与元数据）由 CP/FT 测量算出，决定电流、电压、温度与振荡器精度；<strong>配置镜像</strong>决定芯片在客户系统里的行为，如化学体系、Qmax、保护阈值、I²C 地址与功能开关；<strong>唯一 ID</strong>用于追溯与防伪；<strong>密钥/凭证</strong>用于认证或加密，通常由 KMS 注入而非测试程序硬编码；<strong>校验与版本</strong>让烧录站、固件和售后判断数据是否完整、是否对得上版本。此外还应有保留位，为字段扩展留空间。 </p><p> 这些数据的责任方不同：Trim 由测试程序生成，配置由产品/固件发布，UID 由生产系统分配，密钥由安全团队管理，CRC 由镜像构建工具生成。把它们混在一个二进制 blob 里、没有分段与版本号，任何变更都无法追溯，烧录站也无法判断“这份镜像是不是当前版本”。因此镜像必须像软件一样有格式版本、字段偏移、构建工具、校验与发布记录。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 128 B OTP 镜像布局示例（构造；偏移为字节对齐，实际字段与极性以芯片/产品规格为准）</caption><thead><tr><th>偏移</th><th>字节</th><th>字段</th><th>写什么 / 谁生成</th><th>常见坑</th></tr></thead><tbody><tr><td>0x00</td><td>1</td><td>FORMAT</td><td>镜像格式版本（产品/固件发布）</td><td>旧固件不认新格式；升级无兼容策略</td></tr><tr><td>0x01-0x18</td><td>24</td><td>TRIM</td><td>12 通道 × 16 bit 校准码（测试生成）</td><td>通道顺序/字节序错；Trim 未加载</td></tr><tr><td>0x19-0x1C</td><td>4</td><td>CAL_META</td><td>校准温度、版本、点数、保留（测试）</td><td>温度口径不一致；版本不随码更新</td></tr><tr><td>0x1D-0x3C</td><td>32</td><td>CONFIG</td><td>化学体系、Qmax、保护阈值、I²C 等（产品）</td><td>配置版本混批；阈值与客户 BOM 不符</td></tr><tr><td>0x3D-0x48</td><td>12</td><td>UID</td><td>lot/wafer/x/y/serial/rev（生产系统）</td><td>多站点撞号；坐标未与 CP 数据关联</td></tr><tr><td>0x49-0x58</td><td>16</td><td>KEY</td><td>测试/认证密钥（KMS 注入）</td><td>硬编码在测试程序；日志泄露</td></tr><tr><td>0x59-0x5C</td><td>4</td><td>CRC32</td><td>覆盖 0x00-0x58，小端（构建工具）</td><td>覆盖范围漏字段；字节序不一致</td></tr><tr><td>0x5D-0x7F</td><td>35</td><td>SPARE</td><td>保留，须为 0x00</td><td>未纳入 CRC；后续启用未升版本</td></tr></tbody></table></div><h2 id="唯一-id、序列化与追溯-从-lot-wafer-x-y-到客户退货" tabindex="-1">唯一 ID、序列化与追溯：从 lot/wafer/x/y 到客户退货 <a class="header-anchor" href="#唯一-id、序列化与追溯-从-lot-wafer-x-y-到客户退货" aria-label="Permalink to &quot;唯一 ID、序列化与追溯：从 lot/wafer/x/y 到客户退货&quot;">​</a></h2><p> 唯一 ID 是 OTP 数据链的锚点。它把芯片与晶圆坐标、WAT/CP 数据、FT 的 Trim/测量结果、封装批次、烧录站、烧录时间与出货单据串起来。没有 UID，客户退货时只能看到“某批某型号”，无法回溯到具体晶圆、位置、测试程序与配置版本；有 UID，才能在几十分钟内回答“这颗当时在哪个机台、哪版限值、哪版配置、同片还有多少颗”。IATF 16949 的标识与追溯条款、欧盟电池法规的电池护照要求，都在推动单颗级追溯成为基本项。 </p><p> UID 的结构要在<strong>容量、可读性与分配方式</strong>之间平衡。构造示例是 12 B（96 bit）：16 bit lot、8 bit wafer、8 bit x、8 bit y、24 bit serial、8 bit rev 与 24 bit 保留，可覆盖 65,536 个 lot、每 lot 256 片、每片 256×256 个坐标，并给出 1,600 万级序列空间。多个烧录站点不能各自用本地计数器从 0 开始，否则会撞号；应由中央序列号服务按范围发放，或在 UID 中纳入站点号与时间片，并保证日志可查。 </p><p> UID 还要“可读且可验”：出库/客户端读到的 ID 应与烧录记录、包装标签、编带二维码一致；若 UID 存在 OTP 中但不可通过通信接口读出，追溯价值会大打折扣。对需要防伪的场景，UID 往往与密钥派生、签名或挑战应答绑定；这属于安全设计，与普通产品追溯分开管理，也不应把密钥写进测试日志或数据仓库。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 单颗追溯的数据字段与用途（示例；实际保留期限与系统边界按质量体系与客户协议确定）</caption><thead><tr><th>数据项</th><th>来源</th><th>典型关联键</th><th>用途</th></tr></thead><tbody><tr><td>UID（lot/wafer/x/y/serial）</td><td>OTP 烧录站 / 中央发号</td><td>UID</td><td>单颗身份、防重、客户退货定位</td></tr><tr><td>WAT / PCM</td><td>晶圆厂 / Fab 数据</td><td>lot + wafer</td><td>工艺漂移、批次异常溯源</td></tr><tr><td>CP / FT 原始数据</td><td>测试机 STDF</td><td>wafer + x/y / UID</td><td>参数分布、bin、测试程序版本</td></tr><tr><td>Trim / 配置镜像</td><td>测试程序 / 产品发布</td><td>UID + 版本</td><td>精度、行为与客户 BOM 对应</td></tr><tr><td>烧录站与时间</td><td>烧录站日志</td><td>UID + station</td><td>编程窗口、异常追踪、返工判断</td></tr><tr><td>封装 / 编带 / 出货</td><td>OSAT / ERP / WMS</td><td>UID + 批次</td><td>客户批次追溯、召回范围界定</td></tr><tr><td>可靠性 / ORT</td><td>可靠性与质量系统</td><td>lot + UID 抽样</td><td>失效机理归因与批次风险评估</td></tr></tbody></table></div><h2 id="回读校验、锁定与失败处置-crc-能抓什么、抓不到什么" tabindex="-1">回读校验、锁定与失败处置：CRC 能抓什么、抓不到什么 <a class="header-anchor" href="#回读校验、锁定与失败处置-crc-能抓什么、抓不到什么" aria-label="Permalink to &quot;回读校验、锁定与失败处置：CRC 能抓什么、抓不到什么&quot;">​</a></h2><p> OTP 只能写一次（或有限次），写完不能“重试一遍”。因此烧录流程必须包含：<strong>写入 → 两次独立回读 → CRC/一致性比较 → 锁定 → 记录</strong>。回读要覆盖全部有效字段，且最好在两个电源电压或两个温度点各读一次；CRC 可以检出单 bit、多 bit 与突发错误，但不纠错——发现错误只能判废或启用冗余页/ECC。若留了 SPARE 区且 CRC 没有覆盖它，SPARE 中的位翻转不会报错；未来启用 SPARE 字段时，必须升级格式版本并把该字段纳入 CRC。 </p><p> 编程失败的处理要提前定义：单 bit 编程失效率、页级校验失败、整颗重试策略（若有冗余页）、以及失败 bin 与报废流程。若 OTP 支持冗余行/ECC，要明确“可纠正”与“不可纠正”的边界，并保留纠错计数用于监控；若没有冗余，任何一位失败都意味着整颗报废。还要注意锁定位（lock bit）与读保护：写入未锁定可能被客户固件误写或二次烧录；锁定时机太早则无法修复误写的配置。锁定策略要与固件上电流程、产线返修策略一起评审。 </p><p> 烧录节拍也是成本的一部分：128 B 镜像按 32 B 分 4 页，每页编程 6 ms + 校验 3 ms，再加终读 2 ms，共 38 ms；相对 FT 单颗 3.0 秒约占 1.3%。烧录放在 FT 程序里会拉长节拍；单独设烧录站则增加上下料、发号与数据上传成本。更关键的是，烧录站与 FT/CP 数据必须按 UID 对齐，否则会出现“OTP 有数据、测试数据找不到”的断链。 </p><h2 id="可运行-demo-128-b-otp-镜像、crc-回读与-uid-解析" tabindex="-1">可运行 Demo：128 B OTP 镜像、CRC 回读与 UID 解析 <a class="header-anchor" href="#可运行-demo-128-b-otp-镜像、crc-回读与-uid-解析" aria-label="Permalink to &quot;可运行 Demo：128 B OTP 镜像、CRC 回读与 UID 解析&quot;">​</a></h2><p> 下面的 Python 构造一份 128 B 的 OTP 镜像：写入 FORMAT、12 通道 Trim、校准元数据、32 B 配置、12 B UID、16 B 测试密钥与 CRC-32；打印字段布局与 16 进制镜像，验证正常回读、CONFIG 翻 1 bit 与 SPARE 翻 1 bit 两种异常，解析 UID，并估算烧录时间与位失效率。CRC 用标准库 zlib 的 CRC-32；字段值为构造示例。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;OTP 量产镜像、CRC-32 回读、UID 解析与烧录时间（构造算例）。
128 B 镜像；字段按字节对齐。只演示数据组织与校验，不规定 OTP 的物理极性。&quot;&quot;&quot;
import zlib
SIZE = 128
img = bytearray(SIZE)
# 0x00 FORMAT
img[0] = 0x03
# 0x01-0x18 TRIM：12 个通道的 16 bit 码（构造）
trims = [0x11C2, 0x0F3A, 0x1A05, 0x0D77, 0x1234, 0x0ABC,
         0x1988, 0x0E21, 0x1555, 0x0B0B, 0x1C01, 0x0FF0]
for k, v in enumerate(trims):
    img[1 + 2 * k] = (v &gt;&gt; 8) &amp; 0xFF
    img[1 + 2 * k + 1] = v &amp; 0xFF
# 0x19-0x1C CAL_META：校准温度 25℃、版本 1、点数 2、保留
img[25:29] = bytes([25, 0x01, 0x02, 0x00])
# 0x1D-0x3C CONFIG：32 B 配置镜像（构造）
cfg = [0x12, 0x02, 0x0B, 0xB8, 0x0E, 0x10, 0x0D, 0xAC,
       0x0F, 0xA0, 0x0C, 0xE4, 0x0F, 0x3C, 0x0B, 0xB8,
       0x00, 0x5A, 0x01, 0x2C, 0x00, 0x64, 0x00, 0xC8,
       0x00, 0x32, 0x00, 0x3C, 0x00, 0x28, 0x00, 0x01]
img[29:61] = bytes(cfg)
# 0x3D-0x48 UID：lot(2) wafer(1) x(1) y(1) serial(3) rev(1) rsv(3)
lot, wafer, x, y, serial, rev = 0x2A1C, 17, 134, 87, 12345, 3
uid = lot.to_bytes(2, &quot;big&quot;) + bytes([wafer, x, y]) + serial.to_bytes(3, &quot;big&quot;) + bytes([rev, 0, 0, 0])
img[61:73] = uid
# 0x49-0x58 KEY：16 B 测试密钥（构造）
img[73:89] = bytes(range(0xA0, 0xB0))
# 0x59-0x5C CRC-32（覆盖 0x00-0x58），小端
crc = zlib.crc32(bytes(img[0:89])) &amp; 0xFFFFFFFF
img[89:93] = crc.to_bytes(4, &quot;little&quot;)
# 0x5D-0x7F SPARE：35 B，保持 0x00
FIELDS = [
    (&quot;0x00&quot;, 1, &quot;FORMAT&quot;, &quot;镜像格式版本 0x03&quot;),
    (&quot;0x01-0x18&quot;, 24, &quot;TRIM&quot;, &quot;12 通道 x 16 bit 校准码&quot;),
    (&quot;0x19-0x1C&quot;, 4, &quot;CAL_META&quot;, &quot;温度/版本/点数/保留&quot;),
    (&quot;0x1D-0x3C&quot;, 32, &quot;CONFIG&quot;, &quot;化学体系、Qmax、保护阈值、I2C 等&quot;),
    (&quot;0x3D-0x48&quot;, 12, &quot;UID&quot;, &quot;lot/wafer/x/y/serial/rev&quot;),
    (&quot;0x49-0x58&quot;, 16, &quot;KEY&quot;, &quot;测试密钥（生产走 KMS 注入）&quot;),
    (&quot;0x59-0x5C&quot;, 4, &quot;CRC32&quot;, &quot;覆盖 0x00-0x58，小端&quot;),
    (&quot;0x5D-0x7F&quot;, 35, &quot;SPARE&quot;, &quot;保留，须为 0x00&quot;),
]
print(&quot;== 表 1 · OTP 镜像布局（128 B，字节对齐）==&quot;)
print(f&quot;{&#39;偏移&#39;:&lt;11}{&#39;字节&#39;:&gt;4}  {&#39;字段&#39;:&lt;9}说明&quot;)
for off, n, name, desc in FIELDS:
    print(f&quot;{off:&lt;11}{n:&gt;4}  {name:&lt;9}{desc}&quot;)
print(&quot;== 表 2 · 128 B 镜像 Hex Dump（含 CRC32）==&quot;)
for base in range(0, SIZE, 16):
    row = &quot; &quot;.join(f&quot;{img[i]:02X}&quot; for i in range(base, base + 16))
    print(f&quot;{base:04X}: {row}&quot;)
# 回读校验：正常、翻转 CONFIG 1 bit、翻转 SPARE 1 bit
def check(buf):
    stored = int.from_bytes(buf[89:93], &quot;little&quot;)
    calc = zlib.crc32(bytes(buf[0:89])) &amp; 0xFFFFFFFF
    return stored, calc, stored == calc
print(&quot;== 表 3 · 回读校验：CRC 能抓什么、抓不到什么 ==&quot;)
s, c, ok = check(img)
print(f&quot;原始镜像：stored=0x{s:08X} calc=0x{c:08X} =&gt; {&#39;PASS&#39; if ok else &#39;FAIL&#39;}&quot;)
bad = bytearray(img)
bad[34] ^= 0x08                          # CONFIG 第 6 字节 bit3 翻转
s2, c2, ok2 = check(bad)
print(f&quot;CONFIG 字节 0x22 翻转 1 bit：stored=0x{s2:08X} calc=0x{c2:08X} =&gt; {&#39;PASS&#39; if ok2 else &#39;FAIL&#39;}&quot;)
sp = bytearray(img)
sp[100] ^= 0x01                          # SPARE 区翻转，不在 CRC 覆盖范围
s3, c3, ok3 = check(sp)
print(f&quot;SPARE 字节 0x64 翻转 1 bit：stored=0x{s3:08X} calc=0x{c3:08X} =&gt; {&#39;PASS&#39; if ok3 else &#39;FAIL&#39;}&quot;
      f&quot;  （{&#39;CRC 未覆盖 SPARE，不报错&#39; if ok3 else &#39;报错&#39;}）&quot;)
# UID 解析
u = bytes(img[61:73])
print(&quot;== 表 4 · UID 解析（0x3D-0x48）==&quot;)
print(f&quot;lot=0x{u[0:2].hex().upper()} ({int.from_bytes(u[0:2],&#39;big&#39;)})  wafer={u[2]}  x={u[3]}  y={u[4]}  &quot;
      f&quot;serial={int.from_bytes(u[5:8],&#39;big&#39;)}  rev={u[8]}&quot;)
print(&quot;容量：16 bit lot × 8 bit wafer × 8 bit x × 8 bit y × 24 bit serial，&quot;
      &quot;可覆盖 65,536 个 lot、每 lot 256 片、每片 256×256 个坐标。&quot;)
# 烧录时间：4 页 × (编程 6 ms + 校验 3 ms) + 终读 2 ms
pages = SIZE // 32
t_prog = pages * (6 + 3) + 2
print(&quot;== 表 5 · 烧录时间与位失效估算 ==&quot;)
print(f&quot;页数 {pages} × (编程 6 ms + 校验 3 ms) + 终读 2 ms = {t_prog} ms；&quot;
      f&quot;若 FT 单颗 3.0 s，占 {t_prog/3000*100:.1f}%。&quot;)
ones = sum(bin(b).count(&quot;1&quot;) for b in img)
pbit = 1e-5
p_any = 1 - (1 - pbit) ** ones
print(f&quot;镜像中 1 的位数 = {ones}；单 bit 编程失效率 {pbit:.0e} 时，整颗至少一位失败概率 = {p_any*100:.2f}%。&quot;)
print(&quot;所以：编程后必须回读+CRC；CRC 只检出不纠错，想降报废率要靠冗余页/ECC 与更高的编程良率。&quot;)</code></pre><p> 保存为 <code>otp_image.py</code> 后执行 <code>python otp_image.py</code>。本机输出如下： </p><pre><code>== 表 1 · OTP 镜像布局（128 B，字节对齐）==
偏移           字节  字段       说明
0x00          1  FORMAT   镜像格式版本 0x03
0x01-0x18    24  TRIM     12 通道 x 16 bit 校准码
0x19-0x1C     4  CAL_META 温度/版本/点数/保留
0x1D-0x3C    32  CONFIG   化学体系、Qmax、保护阈值、I2C 等
0x3D-0x48    12  UID      lot/wafer/x/y/serial/rev
0x49-0x58    16  KEY      测试密钥（生产走 KMS 注入）
0x59-0x5C     4  CRC32    覆盖 0x00-0x58，小端
0x5D-0x7F    35  SPARE    保留，须为 0x00
== 表 2 · 128 B 镜像 Hex Dump（含 CRC32）==
0000: 03 11 C2 0F 3A 1A 05 0D 77 12 34 0A BC 19 88 0E
0010: 21 15 55 0B 0B 1C 01 0F F0 19 01 02 00 12 02 0B
0020: B8 0E 10 0D AC 0F A0 0C E4 0F 3C 0B B8 00 5A 01
0030: 2C 00 64 00 C8 00 32 00 3C 00 28 00 01 2A 1C 11
0040: 86 57 00 30 39 03 00 00 00 A0 A1 A2 A3 A4 A5 A6
0050: A7 A8 A9 AA AB AC AD AE AF 93 E5 96 2D 00 00 00
0060: 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
0070: 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
== 表 3 · 回读校验：CRC 能抓什么、抓不到什么 ==
原始镜像：stored=0x2D96E593 calc=0x2D96E593 =&gt; PASS
CONFIG 字节 0x22 翻转 1 bit：stored=0x2D96E593 calc=0xE6FA7B52 =&gt; FAIL
SPARE 字节 0x64 翻转 1 bit：stored=0x2D96E593 calc=0x2D96E593 =&gt; PASS  （CRC 未覆盖 SPARE，不报错）
== 表 4 · UID 解析（0x3D-0x48）==
lot=0x2A1C (10780)  wafer=17  x=134  y=87  serial=12345  rev=3
容量：16 bit lot × 8 bit wafer × 8 bit x × 8 bit y × 24 bit serial，可覆盖 65,536 个 lot、每 lot 256 片、每片 256×256 个坐标。
== 表 5 · 烧录时间与位失效估算 ==
页数 4 × (编程 6 ms + 校验 3 ms) + 终读 2 ms = 38 ms；若 FT 单颗 3.0 s，占 1.3%。
镜像中 1 的位数 = 258；单 bit 编程失效率 1e-05 时，整颗至少一位失败概率 = 0.26%。
所以：编程后必须回读+CRC；CRC 只检出不纠错，想降报废率要靠冗余页/ECC 与更高的编程良率。</code></pre><p> 先看表 1 与 hex dump：镜像从 0x00 的 FORMAT 到 0x5C 的 CRC32 恰好占 93 字节，剩余 35 字节 SPARE 全为 0x00。任意字段的偏移、字节序或宽度改变，都要升 FORMAT 版本并同步构建工具、测试程序与固件；否则“读出来的数据看起来有值、含义却已错位”。 </p><p> 表 3 是核心：CONFIG 字节 0x22 翻转 1 bit，CRC 从 0x2D96E593 变为 0xE6FA7B52，回读直接 FAIL；SPARE 字节 0x64 翻转 1 bit，CRC 不变、回读 PASS——因为 CRC 只覆盖 0x00-0x58。这个对比说明：CRC 必须覆盖所有会被读取的有效字段；CRC 只检出不纠错，发现错误只能报废或启用冗余/ECC。工程上还建议两次独立回读（不同电压或温度），并对关键字段做范围合理性检查，防止“CRC 通过但内容错误”。 </p><p> 表 4 的 UID 解析给出 lot=0x2A1C、wafer=17、x=134、y=87、serial=12345、rev=3。表 5 给出烧录时间与位失效：38 ms 相对 FT 3.0 s 占 1.3%；镜像中 258 个 1 bit，单 bit 失效率 1e-5 时整颗至少一位失败约 0.26%。这个量不算大，但若没有回读校验，它会以“偶发参数错”形式流到客户。降低报废率要靠冗余页、ECC 与更高编程良率，并监控失败率趋势。 </p><h2 id="失效反例-旧配置镜像混批-整批-soc-偏高" tabindex="-1">失效反例：旧配置镜像混批，整批 SOC 偏高 <a class="header-anchor" href="#失效反例-旧配置镜像混批-整批-soc-偏高" aria-label="Permalink to &quot;失效反例：旧配置镜像混批，整批 SOC 偏高&quot;">​</a></h2><p><strong>现象：</strong>某批次电量计出货后，客户反馈部分电池包 SOC 显示偏高约 3%~4%，放电到低端却突然掉到 0%。硬件、Trim 与电压/电流校准都正常，失效集中在某一周烧录的批次。质量团队按 UID 拉出该批烧录记录，发现烧录站使用了旧版 CONFIG 镜像：化学体系与 Qmax 来自上一代电芯，CRC 却完全正确——镜像构建工具把旧配置与对应 CRC 一起打包了。<strong>根因：</strong>配置镜像没有与产品版本/客户 BOM 绑定，操作员回退到旧镜像后，新批次没有再校验配置版本；测试程序只检查 CRC 与固件握手，未核对“配置版本是否与客户料号一致”。<strong>验证：</strong>按 UID 抽取该周批次读回 CONFIG，确认参数与旧版一致；对比新旧 Qmax/化学体系，复现 SOC 偏高。<strong>对策：</strong>把配置版本、哈希与允许的客户 BOM 写入烧录站校验；镜像由发布系统签名/发版，操作员不可手工选择旧文件；烧录记录上传 UID → 配置版本 → 料号；在 FT 或 SLT 中增加配置合理性检查；混批时按 UID 精确圈定召回范围。案例为构造，但“CRC 正确、内容却错版本”的失效非常典型。 </p><div class="callout warn"><div class="callout-title">四个常见误区</div><ul><li><strong>“CRC 过了，数据就对了。”</strong>CRC 只证明数据完整，不证明内容正确；旧版本配置、错误参数或算错的值同样能算出正确 CRC。</li><li><strong>“UID 只是编号，随便发号就行。”</strong>多站点本地计数器会撞号；UID 必须中央分配、可查重，并与 CP/FT/出货数据关联。</li><li><strong>“OTP 写一次就能出货，不用回读。”</strong>编程失败、位翻转、加载失败都可能发生；写入后必须两次回读与 CRC 校验，再锁定。</li><li><strong>“配置和固件是两回事，不用对齐。”</strong>配置版本、固件版本、客户 BOM 与测试限值必须成套发布；错配会让同一颗芯片在不同客户处表现不同。</li></ul></div><h2 id="量产烧录站与数据闭环清单" tabindex="-1">量产烧录站与数据闭环清单 <a class="header-anchor" href="#量产烧录站与数据闭环清单" aria-label="Permalink to &quot;量产烧录站与数据闭环清单&quot;">​</a></h2><ol class="steps"><li><b>统一镜像格式与版本。</b>定义字段偏移、字节序、格式版本、CRC 覆盖范围与 SPARE 规则；构建工具、测试程序与固件引用同一份格式文档。</li><li><b>配置镜像走发布流程。</b>配置由产品/固件发布并签名，烧录站只能加载“料号—配置版本—哈希”白名单中的镜像；禁止现场手工回退旧文件。</li><li><b>建立 UID 发号服务。</b>中央分配 lot/wafer/x/y/serial，保证多站点不撞号；记录发放范围、已用与作废，可查重与回收。</li><li><b>烧录流程写死。</b>按页编程、两次回读、CRC/一致性比较、锁定、日志上传；失败按 bin 分流并保留原始读数与镜像哈希。</li><li><b>把配置、固件与 Trim 绑定。</b>UID 记录中同时保存配置版本、固件版本、Trim 版本与烧录站；FT/SLT 复核配置合理性。</li><li><b>管理密钥与锁定。</b>密钥由 KMS 注入，不进入测试日志；锁定时机与固件上电流程一起评审，防止误写或二次烧录。</li><li><b>打通追溯与召回。</b>UID 可关联 WAT/CP/FT、封装、编带与出货记录；客户退货能反查到晶圆位置与批次范围；统计编程/回读/CRC 失败与 UID 重复报警。</li></ol><div class="callout tip"><div class="callout-title">给量产与质量负责人的一句话</div><p> OTP 是芯片里最短、也最不可逆的一段代码：写完就不能回头。把镜像当固件发布、把 UID 当身份证发号、把回读与 CRC 当出厂门禁，再把数据按 UID 串起来；这四件事做好，量产烧录才是一套可追溯的体系，而不是一次“按一下烧录”的手工动作。 </p></div><p> Trim 算法与 NVM 架构见<a href="/gaugegas/01-chip-design/11-nvm-trim-calibration.html">NVM 与 Trim 校准设计</a>；校准流程见<a href="/gaugegas/03-test/05-trim-calibration.html">Trim、校准与表征</a>；FT 的程序与限值见<a href="/gaugegas/03-test/03-ft.html">FT 成品测试</a>；寄存器与 OTP 映射见<a href="/gaugegas/06-reference/03-registers.html">寄存器与 OTP 映射</a>；版本追溯与 PCN 见<a href="/gaugegas/06-reference/06-errata-pcn.html">勘误表、PCN 与版本追溯</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 128 B 镜像布局、字段值、Trim 码、配置内容、UID 示例、CRC 值、烧录时间（38 ms）与位失效（258 个 1、1e-5 → 0.26%）及旧配置混批案例均为构造算例（D 级），仅演示镜像组织、校验与追溯，不代表任何芯片、OTP IP、测试机或产线的真实映射、时序与失效数据。OTP 的物理极性、编程电压/时间、页大小、冗余与 ECC、锁定机制、密钥注入方式与可读性须以芯片规格、NVM IP 文档、测试程序与安全设计为准；IATF 16949 与欧盟电池法规的追溯/电池护照要求应按现行文本与客户协议核实。 </p><ol><li>JEDEC JESD22-A117, <em>Electrically Erasable Programmable ROM (EEPROM) Program/Erase Endurance and Data Retention Stress Test</em>（OTP/EEPROM 类非易失存储的耐久与数据保持试验；现行版本以 JEDEC 为准）。（来源等级 A）</li><li>JEDEC JESD47, <em>Stress-Test-Driven Qualification of Integrated Circuits</em>（NVM 可靠性鉴定与样本量的框架）。（来源等级 A）</li><li>AIAG, <em>Production Part Approval Process (PPAP)</em> 与 IATF 16949:2016（含 8.5.2 标识与可追溯性要求；具体条款以现行标准为准）。（来源等级 A/B）</li><li>Regulation (EU) 2023/1542 of the European Parliament and of the Council of 12 July 2023 concerning batteries and waste batteries（电池护照与可追溯要求的法规背景；具体适用与时间以法规原文为准）。（来源等级 A）</li><li>JEDEC JEP122, <em>Failure Mechanisms and Models for Semiconductor Devices</em>（非易失存储与器件失效机理的参考）。（来源等级 A）</li><li>本库<a href="/gaugegas/01-chip-design/11-nvm-trim-calibration.html">NVM 与 Trim 校准设计</a>、<a href="/gaugegas/03-test/05-trim-calibration.html">Trim、校准与表征</a>、<a href="/gaugegas/03-test/03-ft.html">FT 成品测试</a>、<a href="/gaugegas/06-reference/03-registers.html">寄存器与 OTP 映射</a>、<a href="/gaugegas/06-reference/06-errata-pcn.html">勘误表、PCN 与版本追溯</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,35)])])}const b=a(i,[["render",n]]);export{c as __pageData,b as default};
