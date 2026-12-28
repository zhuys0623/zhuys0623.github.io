import{_ as a,o,c as e,a6 as s}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"配置与闪存镜像的离线审计：.gg.csv、FlashStream .fs 与 SREC 解析","description":"bqStudio 导出的 .gg.csv、.bq.fs/.df.fs 与 .srec 是三种不同文本载体。本文讲清字段表、FlashStream 指令流与 S-record 的语法边界，给出可运行 Python 做参数差异分级、W/C/X 指令统计与 SREC 校验，并讨论截断镜像与单位错位两类失效反例。","frontmatter":{"title":"配置与闪存镜像的离线审计：.gg.csv、FlashStream .fs 与 SREC 解析","description":"bqStudio 导出的 .gg.csv、.bq.fs/.df.fs 与 .srec 是三种不同文本载体。本文讲清字段表、FlashStream 指令流与 S-record 的语法边界，给出可运行 Python 做参数差异分级、W/C/X 指令统计与 SREC 校验，并讨论截断镜像与单位错位两类失效反例。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/07-toolchain/14-config-file-diff.md","filePath":"gaugegas/07-toolchain/14-config-file-diff.md","lastUpdated":1798321525000}'),n={name:"gaugegas/07-toolchain/14-config-file-diff.md"};function r(i,t,l,d,u,c){return o(),e("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">GaugeGas · 07 工具链 · 配置与镜像离线审计</div><h1>配置与闪存镜像的离线审计：.gg.csv、FlashStream .fs 与 SREC 解析</h1><p class="doc-lead">bqStudio 能导出参数表、FlashStream 指令流与完整闪存镜像，但文件名相近、内容结构完全不同。把 .gg.csv 当作烧录镜像、把 .fs 当作参数表、或者只做文本逐行对比，都可能放过真正的风险。本页拆清三种载体的语法与审计对象，并用可运行 Python 做字段差异分级、指令统计与 SREC 校验。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-LAB-14</span><span class="chip">维度：工具链与实验室 · 配置与镜像审计</span><span class="chip">适用：AE / 固件 / 测试 / 产线 / 质量</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p>在 bqStudio 界面里改一个设计容量、导出一次 Golden Image，看起来只是一次点击；但评审与产线真正拿到的是文本文件。文件里一个字段写错、一个区块被截断、一个单位从 mV 变成 V，都可能让烧录后的保护阈值或 SOC 计算偏离预期。界面能显示“写成功”，不代表导出的文件与预期一致；只有可复算的离线审计，才能把“看起来对”变成“校验过”。</p><p>本页不重复 bqStudio 的会话流程，而是聚焦导出文件本身：哪些文件是字段表，哪些是指令流，哪些是完整镜像；每种文件该检查什么；怎样把差异分成需要签字的风险等级。文中的 .gg.csv 字段、FlashStream 指令、SREC 记录与失效案例均为构造示例（D 级），格式细节以 TI 对应器件文档、软件版本与工具说明为准。</p><div class="callout key"><div class="callout-title">先给结论</div><p>离线审计要先认<strong>载体的语义</strong>：.gg.csv 是“字段到值”的参数视图，适合逐字段 diff；.bq.fs/.df.fs 是“按地址与延时执行的写入指令”，要检查语法、命令数、数据字节与地址序列是否完整；.srec 是完整闪存记录，要检查长度、地址、校验和与是否混入板级校准。只比文本、只看开头、只信导出成功，是三种最常见的漏检。</p></div><h2 id="为什么离线审计不能省" tabindex="-1">为什么离线审计不能省 <a class="header-anchor" href="#为什么离线审计不能省" aria-label="Permalink to &quot;为什么离线审计不能省&quot;">​</a></h2><p>配置与镜像在项目里有三种生命周期：研发改动、评审放行、产线烧录。三者使用的工具不同，但都应基于同一份可审计文件。研发改完参数，若只截图或口头说明，评审者无法确认具体改的是哪个字段；产线拿到的镜像若没有哈希与清单，出问题时无法判断是程序错、配置错还是校准错；客户审核时若拿不出差异依据，只能重做验证。</p><p>离线审计的另一个价值是<strong>跨工具链</strong>。.gg.csv 可以被文本比较工具、Python 和参数评审表处理；.fs 与 .srec 会被主机 MCU、产线烧录器或编程器执行。只要把解析和校验放在独立脚本里，就能脱离 bqStudio 版本的界面变化，形成稳定门禁；反过来，若只能靠 GUI 逐项目检，几十个字段与上千行指令根本查不完。</p><h2 id="三种文本载体-字段、指令与镜像" tabindex="-1">三种文本载体：字段、指令与镜像 <a class="header-anchor" href="#三种文本载体-字段、指令与镜像" aria-label="Permalink to &quot;三种文本载体：字段、指令与镜像&quot;">​</a></h2><p><strong>.gg.csv</strong> 通常由参数类、子类、名称、地址、类型、值与单位组成，是 Data Memory 的可读视图；它适合回答“哪个参数从多少变成了多少”，但不包含指令闪存与完整的烧录步骤，也不自动等于芯片实际生效状态。<strong>.bq.fs / .df.fs</strong> 是 FlashStream：TI 的格式说明指出，每行是一条命令与最多 96 个数据字节；常见命令包括 W（写）、C（比较）与 X（延时毫秒）。它可以是固件加数据（如 .bq.fs）或仅数据（如 .df.fs），执行时由主机或烧录器按行发出 I²C/HDQ 操作。<strong>.srec</strong> 是 Motorola S-record 文本，用 S1/S2/S3 等记录携带地址与数据，适合完整闪存镜像的传输与校验，但用普通文本 diff 很难看清字段含义。</p><p>此外，bqStudio 安装目录中的 <strong>.bqz / .bcfgx</strong> 是器件插件与配置描述，用于让软件识别器件并加载界面，不是用户参数表。它们的版本必须与器件和固件匹配，不能当成可编辑配置源，也不应手工修改；审计对象应是导出物与运行时版本记录，而不是插件文件本身。</p><div class="table-wrap"><table class="data"><caption>表 1 · 载体与审计对象：能回答什么、要检查什么、不要误用成什么（来源等级 B/C/D）</caption><thead><tr><th style="width:17%;">载体</th><th style="width:28%;">语义</th><th style="width:27%;">离线检查重点</th><th>不能冒充</th></tr></thead><tbody><tr><td>.gg.csv</td><td>Data Memory 字段与值</td><td>字段名、地址、类型、单位、旧值与新值、风险等级</td><td>完整烧录镜像、实际生效值</td></tr><tr><td>.bq.fs / .df.fs</td><td>FlashStream 指令流</td><td>W / C / X 语法、地址、带长、指令总数、结束条件</td><td>参数表、可读配置差异</td></tr><tr><td>.srec</td><td>Motorola S-record 闪存镜像</td><td>记录类型、地址、字节数、校验和、总长度、板级校准</td><td>逐字段可读的参数清单</td></tr><tr><td>.bqz / .bcfgx</td><td>bqStudio 器件插件与配置描述</td><td>版本、来源、哈希；与器件固件匹配</td><td>用户可编辑配置、审计对象</td></tr><tr><td>日志 .csv</td><td>主机采样的时间序列</td><td>采样间隔、缺口、越界、单位与时间戳</td><td>芯片内存快照、容量证据本身</td></tr></tbody></table></div><h2 id="差异不是文本-diff-先分级再签字" tabindex="-1">差异不是文本 diff：先分级再签字 <a class="header-anchor" href="#差异不是文本-diff-先分级再签字" aria-label="Permalink to &quot;差异不是文本 diff：先分级再签字&quot;">​</a></h2><p>把两个 .gg.csv 做文本 diff，只能看到“哪一行变了”。工程评审要回答的是“这个字段变了意味着什么”。建议按影响面把字段分为高风险与中风险：容量、Qmax、化学配置、保护阈值与延时、充电温度开关、通信地址、校准系数等，通常属于高风险；显示项、日志开关、无保护含义的偏好项属于中风险。高风险变更必须给出原因、验证证据与批准人；中风险变更可以合并签批。分级规则写入团队约定，不能由提交者临时判断。</p><div class="table-wrap"><table class="data"><caption>表 2 · 差异分级与放行要求：示例规则，用于把字段变化转成评审动作（来源等级 D）</caption><thead><tr><th style="width:18%;">字段类别</th><th style="width:25%;">典型字段</th><th style="width:27%;">不验证的风险</th><th>放行证据</th></tr></thead><tbody><tr><td>容量与算法</td><td>Design Capacity、Initial Qmax、化学 ID、OCV 相关参数</td><td>SOC 偏移、学习时间变长、末端跳变</td><td>容量/精度测试日志、学习循环、双板回读</td></tr><tr><td>保护</td><td>CUV / OUV / OCD / SCD 阈值、延时、恢复条件</td><td>误触发或漏保护；安全测试失效</td><td>阈值扫描、脉冲负载与滥用测试记录</td></tr><tr><td>充电与温度</td><td>JEITA 分区、低温充电开关、终止电流</td><td>低温充电风险、充电不终止或误停</td><td>温箱充电矩阵、充电器联调记录</td></tr><tr><td>通信与身份</td><td>I²C 地址、PEC 开关、认证相关字段</td><td>主机失联、多机冲突、认证失败</td><td>总线抓包、主机联调、认证流程回归</td></tr><tr><td>无关显示项</td><td>LED、标签、无关日志开关</td><td>功能影响小，但可能干扰诊断</td><td>评审签批、基础功能回归</td></tr></tbody></table></div><h2 id="镜像不是数据表-srec-与-flashstream-的完整性检查" tabindex="-1">镜像不是数据表：SREC 与 FlashStream 的完整性检查 <a class="header-anchor" href="#镜像不是数据表-srec-与-flashstream-的完整性检查" aria-label="Permalink to &quot;镜像不是数据表：SREC 与 FlashStream 的完整性检查&quot;">​</a></h2><p>SREC 以记录为单位：每条以 S 开头，依次是记录类型、字节数、地址、数据与校验和。S0 常作文件头，S1、S2、S3 分别携带 16 / 24 / 32 位地址的数据，S5、S6 用于记录计数，S7、S8、S9 标记结束；校验和满足“字节数 + 各地址字节 + 数据字节 + 校验和”的低 8 位为 0xFF。审计至少要查每条记录校验和、记录类型与地址宽度是否合法、地址是否落在目标闪存范围、记录是否重叠、数据总字节数与结束地址是否与基准一致。文件大小正确、前几条记录正确，都发现不了尾部被截断或中间记录丢失。</p><p>FlashStream 则以“操作”为单位：W 写、C 读回比较、X 延时。每条 W / C 行自带设备地址与数据，每行最多 96 个数据字节；X 行给出等待毫秒数。审计时应把命令数、写数据字节、比较字节、地址集合、延时合计与末行全部对齐基准，而不是只验证语法能通过。.bq.fs 还常含解锁、模式切换、比较回读等前置步骤，顺序本身就是语义；同一组写命令换个顺序，可能写不进去或读到旧值。离线审计能证明文件与指令序列符合预期，却不能证明设备侧的时序、NACK 与重试；烧录后的回读验证不能省。</p><h2 id="可运行-demo-字段差异、flashstream-与-srec-一次跑通" tabindex="-1">可运行 Demo：字段差异、FlashStream 与 SREC 一次跑通 <a class="header-anchor" href="#可运行-demo-字段差异、flashstream-与-srec-一次跑通" aria-label="Permalink to &quot;可运行 Demo：字段差异、FlashStream 与 SREC 一次跑通&quot;">​</a></h2><p>下面的脚本构造两份 .gg.csv（改动 5 个字段）、一份 7 行 FlashStream 与一条 S1 记录。它先按字段计算百分比差异并按类别分级，再解析 W / C / X 指令、统计写入与比较字节数、计算规范化哈希，最后验证 SREC 记录字节数、地址与校验和。输出中的字段、指令与哈希值都来自脚本实际运行。</p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;离线配置审计：.gg.csv 字段差异、FlashStream 指令解析与 SREC 校验（构造样本）。&quot;&quot;&quot;
import csv, hashlib, io, sys
sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
GG_BASE = &quot;&quot;&quot;class,subclass,name,address,type,value,unit
Gas Gauging,IT Cfg,Design Capacity,0x000A,I2,2500,mAh
Gas Gauging,IT Cfg,Design Voltage,0x000B,I2,3700,mV
Gas Gauging,IT Cfg,Initial Qmax,0x000C,I2,2500,mAh
Gas Gauging,IT Cfg,Cycle Count,0x000D,U2,0,cycles
Protections,CUV,CUV Threshold,0x0010,I2,2500,mV
Protections,CUV,CUV Delay,0x0011,U1,4,s
Protections,OCD,OCD Threshold,0x0012,I2,6000,mA
Protections,OCD,OCD Delay,0x0013,U1,10,ms
Charge,JEITA,Low Temp Charge,0x0020,U1,1,flag
Settings,Configuration,I2C Address,0x0030,U1,0x0B,addr&quot;&quot;&quot;
GG_CUR = GG_BASE.replace(&quot;Design Capacity,0x000A,I2,2500&quot;, &quot;Design Capacity,0x000A,I2,2400&quot;)
GG_CUR = GG_CUR.replace(&quot;Initial Qmax,0x000C,I2,2500&quot;, &quot;Initial Qmax,0x000C,I2,2400&quot;)
GG_CUR = GG_CUR.replace(&quot;CUV,CUV Threshold,0x0010,I2,2500&quot;, &quot;CUV,CUV Threshold,0x0010,I2,2400&quot;)
GG_CUR = GG_CUR.replace(&quot;OCD,OCD Delay,0x0013,U1,10&quot;, &quot;OCD,OCD Delay,0x0013,U1,20&quot;)
GG_CUR = GG_CUR.replace(&quot;Low Temp Charge,0x0020,U1,1&quot;, &quot;Low Temp Charge,0x0020,U1,0&quot;)
def load(text):
    return {(r[&quot;class&quot;], r[&quot;subclass&quot;], r[&quot;name&quot;]): r for r in csv.DictReader(io.StringIO(text))}
def risk(row):
    return &quot;高&quot; if row[&quot;class&quot;] in (&quot;Protections&quot;, &quot;Charge&quot;) or row[&quot;name&quot;] in (&quot;Design Capacity&quot;, &quot;Initial Qmax&quot;) else &quot;中&quot;
base, cur = load(GG_BASE), load(GG_CUR)
print(&quot;== .gg.csv 字段差异 ==&quot;)
changed = 0
for key, b in base.items():
    c = cur[key]
    if b[&quot;value&quot;].lower() != c[&quot;value&quot;].lower():
        changed += 1
        try:
            bv, cv = int(b[&quot;value&quot;], 0), int(c[&quot;value&quot;], 0)
            if c[&quot;unit&quot;] == &quot;flag&quot;:
                delta = f&quot;{bv} -&gt; {cv} {c[&#39;unit&#39;]} (开关变化)&quot;
            else:
                pct = f&quot;({(cv - bv) / bv * 100:+.1f}%)&quot; if bv else &quot;&quot;
                delta = f&quot;{bv} -&gt; {cv} {c[&#39;unit&#39;]} {pct}&quot;
        except ValueError:
            delta = f&quot;{b[&#39;value&#39;]} -&gt; {c[&#39;value&#39;]} {c[&#39;unit&#39;]} (值变化)&quot;
        print(f&quot;[{risk(c)}] {key[2]}: {delta}&quot;)
print(f&quot;共 {changed} 项变化（高 {sum(1 for k, b in base.items() if b[&#39;value&#39;].lower() != cur[k][&#39;value&#39;].lower() and risk(cur[k]) == &#39;高&#39;)} / 中 0）；未变化 {len(base) - changed} 项&quot;)
FS = &quot;&quot;&quot;# GG-G100 golden image (constructed sample)
W: AA 00 14 04
W: AA 00 72 36
W: AA 00 FF FF
X: 1000
W: 16 00 04 00 00 00 83 DE
X: 200
C: 16 66 00&quot;&quot;&quot;
def parse_fs(text):
    ops, canon = [], []
    for raw in text.splitlines():
        s = raw.strip()
        if not s or s.startswith(&quot;#&quot;):
            continue
        if s.startswith(&quot;X:&quot;):
            ms = int(s[2:].strip())
            ops.append((&quot;X&quot;, &quot;-&quot;, [], ms))
            canon.append(f&quot;X|{ms}&quot;)
            continue
        op = s[0]
        if op not in (&quot;W&quot;, &quot;C&quot;) or s[1:3] != &quot;: &quot;:
            raise ValueError(f&quot;unsupported line: {raw}&quot;)
        parts = s[3:].split()
        addr, data = parts[0], parts[1:]
        if len(addr) != 2 or any(len(x) != 2 for x in data):
            raise ValueError(f&quot;bad hex width: {raw}&quot;)
        if not 1 &lt;= len(data) &lt;= 96:
            raise ValueError(f&quot;data length out of range: {raw}&quot;)
        for token in [addr] + data:
            int(token, 16)
        ops.append((op, addr.upper(), data, None))
        canon.append(f&quot;{op}|{addr.upper()}|{&#39;&#39;.join(data).upper()}&quot;)
    return ops, canon
ops, canon = parse_fs(FS)
cnt = {k: sum(1 for o in ops if o[0] == k) for k in (&quot;W&quot;, &quot;C&quot;, &quot;X&quot;)}
print(&quot;== FlashStream 解析 ==&quot;)
print(f&quot;指令 {len(ops)} 条：W={cnt[&#39;W&#39;]} C={cnt[&#39;C&#39;]} X={cnt[&#39;X&#39;]}；写数据 {sum(len(o[2]) for o in ops if o[0] == &#39;W&#39;)} B，比较数据 {sum(len(o[2]) for o in ops if o[0] == &#39;C&#39;)} B，延时 {sum(o[3] for o in ops if o[0] == &#39;X&#39;)} ms&quot;)
addrs = {}
for op, addr, data, ms in ops:
    if op != &quot;X&quot;:
        addrs.setdefault(addr, {&quot;W&quot;: 0, &quot;C&quot;: 0})[op] += 1
print(&quot;地址分布：&quot; + &quot;；&quot;.join(f&quot;{a} 写 {v[&#39;W&#39;]} 次、比较 {v[&#39;C&#39;]} 次&quot; for a, v in addrs.items()))
print(f&quot;单行最大数据 {max(len(o[2]) for o in ops if o[0] != &#39;X&#39;)} B（上限 96 B）&quot;)
print(&quot;SHA-256(规范化)前 16 位：&quot; + hashlib.sha256(&quot;\\\\n&quot;.join(canon).encode()).hexdigest()[:16])
data = bytes([0x00, 0x14, 0x04, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF])
cnt_b = len(data) + 3
sum_b = cnt_b + sum(data)
ck = (~sum_b) &amp; 0xFF
line = f&quot;S1{cnt_b:02X}{0:04X}{data.hex().upper()}{ck:02X}&quot;
buf = bytes.fromhex(line[4:-2])
ok = (sum(buf) + int(line[2:4], 16) + int(line[-2:], 16)) &amp; 0xFF == 0xFF
print(&quot;== SREC 校验 ==&quot;)
print(line)
print(f&quot;字节数={cnt_b} 地址=0x0000 校验={&#39;OK&#39; if ok else &#39;BAD&#39;}&quot;)</code></pre><p>本机 Python 3.12 的运行输出：</p><pre><code>== .gg.csv 字段差异 ==
[高] Design Capacity: 2500 -&gt; 2400 mAh (-4.0%)
[高] Initial Qmax: 2500 -&gt; 2400 mAh (-4.0%)
[高] CUV Threshold: 2500 -&gt; 2400 mV (-4.0%)
[高] OCD Delay: 10 -&gt; 20 ms (+100.0%)
[高] Low Temp Charge: 1 -&gt; 0 flag (开关变化)
共 5 项变化（高 5 / 中 0）；未变化 5 项
== FlashStream 解析 ==
指令 7 条：W=4 C=1 X=2；写数据 16 B，比较数据 2 B，延时 1200 ms
地址分布：AA 写 3 次、比较 0 次；16 写 1 次、比较 1 次
单行最大数据 7 B（上限 96 B）
SHA-256(规范化)前 16 位：aa7268140ab516a4
== SREC 校验 ==
S10B0000001404FFFFFFFFFFE1
字节数=11 地址=0x0000 校验=OK</code></pre><p>读输出时注意三点。第一，5 个变化全部判为高风险：设计容量与 Initial Qmax 各降 4.0%，CUV 阈值降 4.0%，OCD 延时翻倍，低温充电开关从 1 变 0。这些不是格式问题，而是需要安全与算法负责人共同确认的行为变化；仅看“5 项变化”不足以放行。第二，FlashStream 是 7 条指令、写数据 16 B、延时合计 1200 ms；审计要看命令数与数据字节是否与生成器或基准一致，不能只看文件是否打开。第三，SREC 的校验和验证通过，但完整镜像还应核对记录条数、起始与结束地址、总字节数以及是否含板级校准。</p><h2 id="从离线审计到放行-三份产物与三道门" tabindex="-1">从离线审计到放行：三份产物与三道门 <a class="header-anchor" href="#从离线审计到放行-三份产物与三道门" aria-label="Permalink to &quot;从离线审计到放行：三份产物与三道门&quot;">​</a></h2><p>一次完整的离线审计应留下三份产物。其一是<strong>基线清单</strong>：.gg.csv 基线、.fs/.srec 镜像、SHA-256、解析后的指令/记录统计、对应料号与固件版本。其二是<strong>差异报告</strong>：每个变化字段的旧值、新值、单位、百分比、风险等级、变更原因、验证证据与批准人；高风险字段逐项签字，中风险可合并。其三是<strong>回读报告</strong>：烧录后用同一路径读回的 .gg.csv 或关键字段清单、设备序列号、操作站与时间，以及与基线的逐字段对比结果。</p><p>对应三道门禁。提交门：文件能通过解析、命令/记录计数与哈希和基准一致，才进入评审；评审门：高风险字段都有理由与验证证据，保护、容量、充电与通信变更由对应负责人签字，才进入烧录；烧录门：回读值与预期一致、批次记录完整，才允许放行。三份产物与三道门要能追溯到同一个人工单，否则审计只是事后补的文档。没有解析记录的文件不应进入评审，没有高风险签字的差异不应进入烧录，没有回读通过的批次不应放行。</p><h2 id="失效反例-只比文本开头-截断的镜像把保护阈值留在了默认值" tabindex="-1">失效反例：只比文本开头，截断的镜像把保护阈值留在了默认值 <a class="header-anchor" href="#失效反例-只比文本开头-截断的镜像把保护阈值留在了默认值" aria-label="Permalink to &quot;失效反例：只比文本开头，截断的镜像把保护阈值留在了默认值&quot;">​</a></h2><p><strong>现象：</strong>某构造项目把 .bq.fs 从研发机复制到产线工具机，网络中断重传后只复制了完成标记，文件实际少了尾部 1,800 多字节。产线脚本只检查“文件存在、前 20 行与基准一致、bqStudio 能打开”，便继续烧录。烧录后保护阈值区没有被覆盖，若干块板仍使用芯片出厂默认值；直到低温与过流验证时才发现动作点不一致。<strong>根因：</strong>把 FlashStream 当普通文本复制，没有解析指令总数、结束条件与地址覆盖；没有对烧录后的关键字段做回读比对；评审也只关注 .gg.csv 的字段变化，没有把镜像完整性纳入放行。<strong>验证：</strong>对比基准与产线文件的 W / X 指令数、数据字节数与末行地址，确认尾部区块缺失；回读保护阈值与基准不同，复现误动作。<strong>对策：</strong>对 .fs/.srec 在传输与入库时校验 SHA-256 与解析后的指令/记录计数；烧录后按白名单回读关键字段；对镜像里的保护、容量与温度参数做独立于 .gg.csv 的差异审阅。第二个常见反例是单位错位：评审表把 2400 mV 写成 2400 V 或把 4 s 写成 4 ms，若只看数字不看单位，就会在文本 diff 中漏过。案例均为构造。</p><div class="callout warn"><div class="callout-title">审计的四个不要</div><ul><li><strong>不要用文本 diff 代替语义 diff。</strong>字段、单位、地址与分级必须一起看；FlashStream 更要按语法解析。</li><li><strong>不要只检查文件开头。</strong>截断、尾部区块缺失与记录计数不符，是看似“能打开”的镜像最常见的问题。</li><li><strong>不要把 .gg.csv 直接当烧录镜像。</strong>它没有完整指令与固件，也不证明芯片已生效。</li><li><strong>不要在未回读前宣布完成。</strong>导出文件、烧录结果与芯片回读三者要一致，且有哈希与批准记录。</li></ul></div><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先定基线。</b>每个产品/版本保存唯一 .gg.csv 基线、镜像与哈希；命名带料号、固件、日期与版本，不覆盖历史。</li><li><b>字段级比较并分级。</b>按容量、保护、充电、通信、显示项分类；高风险字段要附验证证据与批准人。</li><li><b>单位与类型显式化。</b>比较时解析数值与单位；不要只比字符串，注意 0x0B、十进制与布尔开关的写法。</li><li><b>解析 FlashStream。</b>核对 W / C / X 命令数、地址、数据字节上限（每行最多 96 数据字节）、延时与结束覆盖。</li><li><b>校验 SREC。</b>逐条检查记录长度、地址、数据与校验和；核对总字节数与是否含板级校准。</li><li><b>传输与入库做哈希。</b>复制后重新计算 SHA-256；把解析后的统计量与基准并排记录，别只留文件大小。</li><li><b>烧录后回读。</b>按关键字段白名单回读并对比基线；失败即停，保留原始镜像与设备日志。</li><li><b>把审计接进评审。</b>高风险变更未批准、解析失败、哈希不一致或回读失败时，不得放行；记录复核人。</li></ol><div class="callout tip"><div class="callout-title">给 AE 与产线工程师的一句话</div><p>“文件能打开”只是开始。真正能挡住批量事故的是三件事：解析后的结构与基准一致、哈希能证明没被截断、回读能证明芯片里真的是这份配置。</p></div><p>相关阅读：bqStudio 会话与导出流程见<a href="/gaugegas/07-toolchain/13-bqstudio-runbook.html">bqStudio 实验运行手册</a>；FlashStream 格式与生产烧录见<a href="/gaugegas/03-test/10-otp-provisioning-traceability.html">OTP 量产烧录与追溯</a>；参数含义见<a href="/gaugegas/06-reference/03-registers.html">寄存器与命令速查</a>；多语言 Demo 回归可参考<a href="/gaugegas/07-toolchain/12-regression-harness.html">多语言 Demo 回归框架</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页的 .gg.csv、FlashStream 指令、SREC 记录、哈希值、差异项与截断案例均为构造示例（D 级），不对应任何真实器件的字段地址、镜像或产线事故。.gg.csv 的列顺序、字段集合、.fs 的命令语法与 .srec 的记录类型会随器件、固件与导出工具变化；实际审计必须按对应版本 TRM、工具说明与镜像规范执行。本页不提供可直接烧录的镜像，也不建议手工编辑 .bqz / .bcfgx。截至 2026-12 的公开资料如下。</p><ol><li>Texas Instruments, <em>FlashStream File Format</em>（TI 电量计 FlashStream 说明；每行一条命令、最多 96 个数据字节、I²C/HDQ 命令差异）。（来源等级 B；厂商技术文档）</li><li>Texas Instruments, <em>Updating the bq275xx Firmware at Production</em>, SLUA541A（.bqfs / .dffs 的 FlashStream 格式、W / C / X 命令与生产烧录建议）。（来源等级 B；应用笔记）</li><li>Texas Instruments, <em>bq27Z561 Technical Reference Manual</em>, SLUUBO7（数据闪存参数、地址与含义；用于理解 .gg.csv 字段与生效条件）。（来源等级 B；器件文档）</li><li>Texas Instruments E2E, “FAQ: How do I interpret the lines in a bq.fs / df.fs file for use with my I2C or HDQ gauge?”（FlashStream 指令行与 W / C / X 的解释；以原帖与附件为准）。（来源等级 C；厂商社区）</li><li>Texas Instruments, <em>bqStudio</em> 及 <em>bq27Z561 / bq40Z50</em> 相关配置文档（导出格式与 Golden Image 生成流程；界面与选项以现行软件为准）。（来源等级 B；厂商文档）</li><li>GNU Binutils, <em>objcopy — Output Target srec</em>（Motorola S-record 输出格式说明；用于理解 S1/S2/S3 记录、地址与校验和）。（来源等级 B；工具文档）</li><li>本库 <a href="/gaugegas/07-toolchain/13-bqstudio-runbook.html">bqStudio 实验运行手册</a>、<a href="/gaugegas/03-test/10-otp-provisioning-traceability.html">OTP 量产烧录与追溯</a>、<a href="/gaugegas/06-reference/03-registers.html">寄存器与命令速查</a>、<a href="/gaugegas/07-toolchain/12-regression-harness.html">多语言 Demo 回归框架</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,36)])])}const h=a(n,[["render",r]]);export{g as __pageData,h as default};
