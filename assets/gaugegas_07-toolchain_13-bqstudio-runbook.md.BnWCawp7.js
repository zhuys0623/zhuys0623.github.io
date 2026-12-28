import{_ as o,o as a,c as e,a6 as i}from"./chunks/framework.CQJJZeXE.js";const b=JSON.parse('{"title":"bqStudio 实验运行手册：.bqz 匹配、Data Memory、日志与 Golden Image","description":"bqStudio 把 EV2400、.bqz 插件、Data Memory、日志与 Golden Image 串成一条实验链。本文讲清软件、适配器、插件与电量计固件的版本对齐，.gg.csv/.srec/.bq.fs/.df.fs 的边界，读写后复位与回读，并用可运行 Python 校验一次带缺口与越界行的日志。","frontmatter":{"title":"bqStudio 实验运行手册：.bqz 匹配、Data Memory、日志与 Golden Image","description":"bqStudio 把 EV2400、.bqz 插件、Data Memory、日志与 Golden Image 串成一条实验链。本文讲清软件、适配器、插件与电量计固件的版本对齐，.gg.csv/.srec/.bq.fs/.df.fs 的边界，读写后复位与回读，并用可运行 Python 校验一次带缺口与越界行的日志。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/07-toolchain/13-bqstudio-runbook.md","filePath":"gaugegas/07-toolchain/13-bqstudio-runbook.md","lastUpdated":1798321525000}'),s={name:"gaugegas/07-toolchain/13-bqstudio-runbook.md"};function d(n,t,r,l,u,c){return a(),e("div",null,[...t[0]||(t[0]=[i(`<header class="doc-head"><div class="eyebrow">GaugeGas · 07 工具链 · bqStudio 实验运行</div><h1>bqStudio 实验运行手册：.bqz 匹配、Data Memory、日志与 Golden Image</h1><p class="doc-lead">bqStudio 是电量计实验室里最常用的上位机，但它不是“接上就能读”的串口助手：界面由器件插件驱动，配置来自 Data Memory，导出又分 .gg.csv、.srec、.bq.fs 与 .df.fs 多种格式。本页把版本对齐、会话流程、文件出口与日志验收串起来，并附一段可复跑的 Python，用来判断一次实验日志能否作为证据。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-LAB-13</span><span class="chip">维度：工具链与实验室 · 上位机实验与导出</span><span class="chip">适用：AE / 测试 / 固件 / 产线</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p>在评估板上把电量计跑起来，通常只要十几分钟；把这次会话变成别人能复现、产线能复用、客户能追溯的结果，却要难得多。常见事故不是“点错了按钮”，而是版本没有对齐、改完参数没复位就读回、导出的镜像混进了板级校准值，或者日志里有采样缺口却仍被拿来算容量。bqStudio 能显示寄存器树和 Data Memory，但它不会替你记录“用哪个软件、哪个插件、哪版固件、哪块板、哪次会话”。</p><p>本页讨论 TI 的 Battery Management Studio（bqStudio）这一类上位机在电量计项目中的可复现用法。具体菜单名称、界面字段与导出选项随软件版本与器件插件变化，操作时以所安装版本、对应器件 TRM 与工具帮助为准。文中的 GG-G100、版本号、日志与失效案例均为构造示例（D 级），不代表任何真实器件的参数或 TI 工具的实际输出。</p><div class="callout key"><div class="callout-title">先给结论</div><p>bqStudio 是<strong>仪器面板</strong>，不是事实源。可复现的最小单元是“软件版本 + 适配器固件 + 器件插件（.bqz / .bcfgx）+ 电量计固件 + 板号 + 参数基线 + 原始日志 + 导出镜像”这一整包。先存基线，再做单变量修改；写完要复位并回读；导出前先确认镜像是否含固件、Data Memory 或板级校准；日志先验收，再计算容量与精度。</p></div><h2 id="bqstudio-在工具链里的位置" tabindex="-1">bqStudio 在工具链里的位置 <a class="header-anchor" href="#bqstudio-在工具链里的位置" aria-label="Permalink to &quot;bqStudio 在工具链里的位置&quot;">​</a></h2><p>TI 的 bqStudio 是电池管理芯片的通用上位机，配合 EV2400 或 EV2300 接口适配器连接评估板，支持电量计、充电器与电池监视器等器件的调试。它在 bqStudio 安装目录的 config 文件夹里扫描器件插件（常见扩展名 .bqz，部分安装或 SDK 中还会看到 .bcfgx 一类配置描述文件）；读到的器件型号与固件版本匹配到插件后，才加载对应的寄存器、Data Memory 与命令面板。.so 界面上的字段不是软件内置的，而是插件与器件描述共同决定的。</p><p>因此“换一个 bqStudio 版本”不只是换界面。不同版本的插件集合、默认显示项、导出模板、日志列名都可能变化；而 .bqz/.bcfgx 与芯片固件版本强相关。TI 社区中常见的 “Firmware version in bcfgx does not match firmware version of connected device” 报错，指向的就是插件/配置描述与所连器件固件不匹配，而不是某个数据位写错。正确做法是安装与器件固件匹配的 bqStudio/config 套件，而不是把别的安装目录里的插件文件复制过来碰运气。</p><p>bqStudio 也不替代脚本与文档。批量测试、参数审计、日志统计和产线回读校验应由可版本化的脚本完成；bqStudio 负责连接、可视检查、手工调试与导出。把 bqStudio 导出的文件交给 Python 或测试程序继续处理，是比“全在 GUI 里点”更可靠的边界。</p><h2 id="版本三角-软件、适配器、插件与固件必须对齐" tabindex="-1">版本三角：软件、适配器、插件与固件必须对齐 <a class="header-anchor" href="#版本三角-软件、适配器、插件与固件必须对齐" aria-label="Permalink to &quot;版本三角：软件、适配器、插件与固件必须对齐&quot;">​</a></h2><p>一次会话开始前，先把版本关系写下来。下面的表 1 是建议的核对点；其中“症状”用于反查，不代表唯一原因。实际字段名与菜单以所用版本为准。</p><div class="table-wrap"><table class="data"><caption>表 1 · bqStudio 会话的版本要素：对齐什么、去哪里核对、不对齐的典型症状（来源等级 B/C/D）</caption><thead><tr><th style="width:17%;">要素</th><th style="width:27%;">对齐对象</th><th style="width:25%;">核对位置</th><th>不对齐的典型症状</th></tr></thead><tbody><tr><td>bqStudio 软件</td><td>安装版本、config 目录来源、安装包完整性</td><td>About / 安装记录 / 文件哈希</td><td>界面字段缺失、导出列名或格式与旧流程不同</td></tr><tr><td>EV2400 适配器</td><td>适配器固件、USB 驱动与端口</td><td>适配器工具、bqStudio 连接状态</td><td>找不到器件、连接掉线、写操作偶发失败</td></tr><tr><td>.bqz / .bcfgx 插件</td><td>器件型号、固件版本与插件版本</td><td>config 目录、安装套件、错误提示</td><td>化学体系或参数写入被拒、字段不可见、提示版本不匹配</td></tr><tr><td>电量计固件与 die</td><td>固件版本、die revision、Errata 状态</td><td>ManufacturerAccess 版本命令、丝印/批次</td><td>命令语义不同、保护项解释错位、历史 Errata 未规避</td></tr><tr><td>主机与总线</td><td>I²C / SMBus 速率、上拉、PEC、线长</td><td>示波器/分析仪、主机寄存器</td><td>NACK、超时、块读取截断、偶发数据错误</td></tr></tbody></table></div><p>核对版本的最省事办法，是把它们作为会话记录的必填字段，而不是靠记忆。比如“我用的是最新版 bqStudio”并不能回答产线三个月后复现时用的是哪套插件；记录安装包版本、config 哈希与器件固件版本，才把一次 GUI 操作变成了可追溯输入。</p><h2 id="从连接到达标-一条可复现工作流" tabindex="-1">从连接到达标：一条可复现工作流 <a class="header-anchor" href="#从连接到达标-一条可复现工作流" aria-label="Permalink to &quot;从连接到达标：一条可复现工作流&quot;">​</a></h2><ol class="steps"><li><b>先登记，再上电。</b>写下板号、适配器编号、bqStudio 版本、插件来源、电量计固件与 die、环境温度与接线；这些字段进入会话记录。</li><li><b>连接并确认身份。</b>让 bqStudio 自动识别器件，核对型号、固件版本与实物丝印；识别错器件时先停下来查插件，而不是继续读参数。</li><li><b>保存基线。</b>在修改前导出 Data Memory 基线 .gg.csv，读一遍关键寄存器与状态位；给基线文件算 SHA-256 并存档，不要覆盖唯一副本。</li><li><b>按需解锁。</b>只有需要写 Data Memory、校准或读受保护信息时才 unseal；记录解锁时间与目的，量产件避免长期处于未封状态。</li><li><b>单变量修改、写入、复位、回读。</b>一次只改一个参数族；写入后执行器件要求的复位或下电上电，再读回同一字段；只信“回读值”，不信界面缓存。</li><li><b>校准与参数分离。</b>先验证配置参数，再做电流/电压/温度校准；记录校准条件、原始读数与写入值；不要用未校准的板去判断精度。</li><li><b>记录日志。</b>明确采样间隔、持续时长与温度；日志列名与单位写入会话记录；原始文件不编辑，分析脚本另存。</li><li><b>导出并验收 Golden Image。</b>确认导出的是指令闪存加 Data Memory、仅 Data Memory，还是 RAM 参数；在第二块板或新器件上回读验证后再入库。</li><li><b>封存与归档。</b>恢复 seal 状态，归档基线、修改差异、日志、回读截图或文本、镜像哈希与结论；导出文件只读保存。</li></ol><h2 id="文件出口-gg-csv、-srec、-bq-fs-与-bcfgx" tabindex="-1">文件出口：.gg.csv、.srec、.bq.fs 与 .bcfgx <a class="header-anchor" href="#文件出口-gg-csv、-srec、-bq-fs-与-bcfgx" aria-label="Permalink to &quot;文件出口：.gg.csv、.srec、.bq.fs 与 .bcfgx&quot;">​</a></h2><p>bqStudio 与相关工具能产生多种文件，最容易混用的是“参数文本”“完整镜像”与“指令流”三类。下面表 2 给出工程边界；实际格式支持取决于器件与软件版本，导出前要在对应版本上确认。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常见导出文件的定位：内容、用途、不能做什么与验收方式（来源等级 B/C/D；格式随器件与版本变化）</caption><thead><tr><th style="width:15%;">文件</th><th style="width:26%;">内容</th><th style="width:24%;">典型用途</th><th>不能当作 / 验收要点</th></tr></thead><tbody><tr><td>.bqz / .bcfgx</td><td>器件插件或配置描述文件，决定界面、地址与命令字段</td><td>让 bqStudio 识别与操作对应器件</td><td>不是用户参数；不能手工改字段或跨版本混用；核版本与哈希</td></tr><tr><td>.gg.csv</td><td>Data Memory 中用户可改参数的 CSV 文本</td><td>基线、评审、差异比较、参数审查</td><td>不是完整烧录镜像；不能替代校准与固件；核对单位、地址与写回结果</td></tr><tr><td>.srec</td><td>完整闪存镜像（固件与 Data Memory），Motorola S-record 文本</td><td>整体烧录、EVM 复原、Golden Image 存档</td><td>可能包含板级校准；核对记录长度、地址与校验和；量产前确认可移植性</td></tr><tr><td>.bq.fs / .df.fs</td><td>FlashStream 指令流：写（W）、比较（C）、延时（X）等命令；.bq.fs 可含固件与数据，.df.fs 仅数据</td><td>主机 MCU 或产线按流烧录</td><td>不是字段表；核对每行格式、单行数据上限与地址；执行前做试烧和回读</td></tr><tr><td>.gm.fs / .ot.fs</td><td>面向 ROM 型器件的 RAM 参数流 / OTP 配置流</td><td>匹配器件上的参数更新或 OTP 配置</td><td>不能用于不匹配的闪存型器件；确认掉电是否丢失与 OTP 写入次数</td></tr><tr><td>日志 .csv</td><td>主机按时间采样的电压、电流、温度、SOC 等</td><td>容量、精度、保护与学习过程分析</td><td>不是芯片内存快照；先验收间隔、缺口、单位与越界，再计算</td></tr></tbody></table></div><p>几个容易踩的细节：.gg.csv 在 GUI 中读出的值未必等于写进芯片的值，需回读确认；.srec 作为完整镜像可能包含 EVM 或某块板的校准系数，直接复制到量产板会把板级差异一起复制；.bq.fs 是给主机或烧录工具执行的指令流，不是给参数评审看的表格，解析时要明确每行地址字节、数据字节与延时语义。TI 的 FlashStream 文档说明每行是一条命令、最多 96 个数据字节；不同器件的 .bq.fs 与 .df.fs 还可能包含 ROM 模式切换与比较步骤。</p><h2 id="可运行-demo-一条带缺口与越界行的日志能否当证据" tabindex="-1">可运行 Demo：一条带缺口与越界行的日志能否当证据 <a class="header-anchor" href="#可运行-demo-一条带缺口与越界行的日志能否当证据" aria-label="Permalink to &quot;可运行 Demo：一条带缺口与越界行的日志能否当证据&quot;">​</a></h2><p>导 Golden Image 之前，先判断这次日志是否有效。下面脚本解析一份构造的 bqStudio 风格日志：12 行、5 分钟采样、设计容量 2.5 Ah；其中 1800 s 到 2400 s 有一个采样缺口，2700 s 行出现不合理电流与温度。脚本按范围规则标出越界行，只对“两端有效且间隔不超过 1.5 倍期望”的区间做梯形积分，再用 ΔSOC 换算容量进行交叉检查。</p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;bqStudio 日志验收：检查采样缺口与越界行，再估计容量证据是否可用。构造数据。&quot;&quot;&quot;
import csv, io, statistics, sys
sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
TEXT = &quot;&quot;&quot;# device=GG-G100-A1
# bqstudio=sim-1.0
# firmware=sim-1.2
# sample_interval_s=300
# design_capacity_Ah=2.5
elapsed_s,voltage_mV,current_mA,temp_C,soc_pct
0,3712,-1250,25.1,82.4
300,3706,-1250,25.1,78.2
600,3700,-1250,25.1,74.1
900,3694,-1250,25.1,69.9
1200,3688,-1250,25.1,65.7
1500,3682,-1250,25.1,61.6
1800,3676,-1250,25.1,57.4
2400,3663,-1250,25.1,49.1
2700,3657,9999,-40.0,44.9
3000,3651,-1250,25.1,40.8
3300,3645,-1250,25.1,36.6
3600,3639,-1250,25.1,32.4&quot;&quot;&quot;
meta, rows = {}, []
for line in TEXT.splitlines():
    if line.startswith(&quot;# &quot;):
        k, v = line[2:].split(&quot;=&quot;, 1)
        meta[k] = v
    elif not line.startswith(&quot;elapsed&quot;):
        r = next(csv.reader([line]))
        rows.append({&quot;t&quot;: int(r[0]), &quot;v&quot;: float(r[1]), &quot;i&quot;: float(r[2]), &quot;temp&quot;: float(r[3]), &quot;soc&quot;: float(r[4])})
expected = float(meta[&quot;sample_interval_s&quot;])
cap_design = float(meta[&quot;design_capacity_Ah&quot;])
def bad_fields(r):
    out = []
    if abs(r[&quot;i&quot;]) &gt; 5000:
        out.append(&quot;current_mA&quot;)
    if r[&quot;temp&quot;] &lt; -20 or r[&quot;temp&quot;] &gt; 60:
        out.append(&quot;temp_C&quot;)
    if not (2500 &lt;= r[&quot;v&quot;] &lt;= 4500):
        out.append(&quot;voltage_mV&quot;)
    if not (0 &lt;= r[&quot;soc&quot;] &lt;= 100):
        out.append(&quot;soc_pct&quot;)
    return out
for r in rows:
    r[&quot;bad&quot;] = bad_fields(r)
dts = [b[&quot;t&quot;] - a[&quot;t&quot;] for a, b in zip(rows, rows[1:])]
gaps = [(a[&quot;t&quot;], b[&quot;t&quot;]) for a, b in zip(rows, rows[1:]) if b[&quot;t&quot;] - a[&quot;t&quot;] &gt; 1.5 * expected]
bad_rows = [r for r in rows if r[&quot;bad&quot;]]
clean_s = 0
ah = 0.0
for a, b in zip(rows, rows[1:]):
    dt = b[&quot;t&quot;] - a[&quot;t&quot;]
    if not a[&quot;bad&quot;] and not b[&quot;bad&quot;] and dt &lt;= 1.5 * expected:
        clean_s += dt
        ah += -(a[&quot;i&quot;] + b[&quot;i&quot;]) / 2 * dt / 3600000
print(&quot;bqStudio 日志验收（构造数据）&quot;)
print(f&quot;设备={meta[&#39;device&#39;]} bqStudio={meta[&#39;bqstudio&#39;]} firmware={meta[&#39;firmware&#39;]}&quot;)
print(f&quot;行数={len(rows)} 时长={rows[-1][&#39;t&#39;] - rows[0][&#39;t&#39;]} s 期望间隔={expected:.0f} s&quot;)
print(f&quot;采样间隔 min={min(dts)} max={max(dts)} 缺口={len(gaps)} {gaps}&quot;)
print(f&quot;越界行={len(bad_rows)} &quot; + &quot;; &quot;.join(f&quot;t={r[&#39;t&#39;]}:{&#39;,&#39;.join(r[&#39;bad&#39;])}&quot; for r in bad_rows))
print(f&quot;有效区间={clean_s}/{rows[-1][&#39;t&#39;] - rows[0][&#39;t&#39;]} s ({clean_s / (rows[-1][&#39;t&#39;] - rows[0][&#39;t&#39;]) * 100:.1f}%)&quot;)
print(f&quot;净放电量(有效区间梯形积分)={ah:.3f} Ah&quot;)
soc_delta = rows[0][&quot;soc&quot;] - rows[-1][&quot;soc&quot;]
soc_ah = soc_delta / 100 * cap_design
print(f&quot;ΔSOC={soc_delta:.1f}% × 设计容量 {cap_design} Ah = {soc_ah:.3f} Ah；与积分差 {soc_ah - ah:.3f} Ah&quot;)
verdict = &quot;FAIL&quot; if gaps or bad_rows else &quot;PASS&quot;
print(f&quot;结论: {verdict} — 重采并补齐缺口后再作为容量/精度证据&quot;)</code></pre><p>运行输出如下（构造数据）：</p><pre><code>bqStudio 日志验收（构造数据）
设备=GG-G100-A1 bqStudio=sim-1.0 firmware=sim-1.2
行数=12 时长=3600 s 期望间隔=300 s
采样间隔 min=300 max=600 缺口=1 [(1800, 2400)]
越界行=1 t=2700:current_mA,temp_C
有效区间=2400/3600 s (66.7%)
净放电量(有效区间梯形积分)=0.833 Ah
ΔSOC=50.0% × 设计容量 2.5 Ah = 1.250 Ah；与积分差 0.417 Ah
结论: FAIL — 重采并补齐缺口后再作为容量/精度证据</code></pre><p>输出表明这次日志不能作为容量或精度证据：有效区间只占 66.7%，按有效区间积分得到 0.833 Ah，而 ΔSOC 换算给出 1.250 Ah，两者差 0.417 Ah；同时存在一个采样缺口与一个越界行。若直接拿 0.833 Ah 去设定 Qmax，SOC 会在末端明显偏低。正确动作是重采：确认电流通道、修复线缆或采样设置，并把缺口与异常行留在原始文件与记录里，而不是先删掉再算。</p><h2 id="实验记录-把一次-bqstudio-会话写成可复现文件" tabindex="-1">实验记录：把一次 bqStudio 会话写成可复现文件 <a class="header-anchor" href="#实验记录-把一次-bqstudio-会话写成可复现文件" aria-label="Permalink to &quot;实验记录：把一次 bqStudio 会话写成可复现文件&quot;">​</a></h2><p>建议每次会话产出一份 YAML 或 JSON 清单，与原始文件一起归档。示例字段如下（数值为构造）：</p><pre><code>run_id: 2026-12-26-01
operator: ae-01
board: GG-EVM-07 / SN 0007
bqstudio: sim-1.0
plugin: GG-G100-A1_fw_sim.bqz / sha256: 3f9c...
adapter: EV2400 / fw: demo
gauge: GG-G100-A1 / fw: sim-1.2 / die: A1
purpose: 25 C, 0.5 C discharge, capacity evidence
baseline: baseline.gg.csv / sha256: a12e...
changes: Design Capacity 2400 -&gt; 2500 mAh
log: run_2026-12-26.csv / interval 300 s
log_qa: FAIL / gap 1 / invalid rows 1
golden: not exported
decision: repeat test; do not use as capacity evidence</code></pre><p>清单的作用是让审阅者在一分钟内判断“这次结论能不能用”。如果 golden 已导出，还应追加：导出格式、文件哈希、所基于的基线、是否剔除板级校准、在第二块板上的回读结果。只要清单缺一项，就无法在客户投诉或批次异常时还原当时的芯片状态。</p><h2 id="失效反例-把-evm-的-golden-image-直接复制到量产" tabindex="-1">失效反例：把 EVM 的 Golden Image 直接复制到量产 <a class="header-anchor" href="#失效反例-把-evm-的-golden-image-直接复制到量产" aria-label="Permalink to &quot;失效反例：把 EVM 的 Golden Image 直接复制到量产&quot;">​</a></h2><p><strong>现象：</strong>某构造项目在 EVM 上完成参数调试与校准，导出 .srec 作为 Golden Image，交给代工厂批量烧录。首批 200 台中有十几台在静置时 SOC 缓慢偏移，拆机回读发现电流通道的失调与增益仍是该校准板的数值，而量产板的分流电阻批次与布局寄生不同。另一次，产线使用了旧版 plugin，出现 bcfgx 固件版本不匹配后，操作员从别的电脑直接复制 config 目录，虽能打开界面，但导出字段与研发版本不一致。<strong>根因：</strong>把“EVM 校准后的整体镜像”与“可直接复制的量产配置”混为一谈；没有区分板级校准与通用参数；没有记录 plugin 与固件版本，复现只靠 GUI 记忆。<strong>验证：</strong>对比 EVM 与量产板回读的 .gg.csv，发现校准字段不同；复核 config 目录哈希，确认产线 plugin 与研发不一致；在第二块板上重新校准并按清单回读后，静置漂移消失。<strong>对策：</strong>Golden Image 只保留通用参数与固件；板级校准在产线单独执行并记录；plugin、软件、固件版本与哈希进会话清单；产线首件做全字段回读与差异比对。案例为构造，但“镜像混入板级校准”“插件跨版本拷贝”在真实项目里很常见。</p><div class="callout warn"><div class="callout-title">四个不要</div><ul><li><strong>不要把 bqStudio 当事实源。</strong>参数与状态以芯片回读、TRM 与测试记录为准。</li><li><strong>不要跨版本复制 .bqz / .bcfgx。</strong>版本不匹配时先装匹配套件，不要靠“能打开”判断正确。</li><li><strong>不要写后直接导出。</strong>复位、回读、再导出；并在第二块板上验证。</li><li><strong>不要拿未验收的日志算容量。</strong>缺口、越界、时间戳异常或单位不对，都足以推翻结论。</li></ul></div><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>会话清单必填。</b>软件、插件、适配器、固件、die、板号、温度、日期与操作者，一次会话一行。</li><li><b>连接后核对身份。</b>型号、固件、die 与丝印一致；不匹配时先查插件与固件，而不是强读。</li><li><b>先存基线再改。</b>参数基线 .gg.csv、关键寄存器回读、哈希与只读副本；每次只改一个参数族。</li><li><b>写后复位并回读。</b>确认实际生效值；把写入值、回读值和差异写入记录。</li><li><b>校准与通用参数分开。</b>不要把一块板的校准系数带入量产镜像；产线单独校准并回读。</li><li><b>导出格式先确认。</b>.gg.csv 是参数文本，.srec 是完整镜像，.fs 是指令流，用途不能互换。</li><li><b>日志先验收再计算。</b>检查采样间隔、缺口、越界、单位与时间戳；保留原始文件与验收结论。</li><li><b>Golden Image 做双板验证。</b>在第二块板与新器件上回读；记录哈希、插件版本与是否可移植。</li></ol><div class="callout tip"><div class="callout-title">给 AE 与测试工程师的一句话</div><p>把“我这边读出来是对的”升级为“换一个人、换一台电脑、换一块板也能复现同一结论”，靠的不是记住点过什么，而是会话清单、原始日志、回读值与版本记录。</p></div><p>想进一步核对文件格式与协议：FlashStream 的解析与差异审计见<a href="/gaugegas/07-toolchain/14-config-file-diff.html">配置与闪存镜像的离线审计</a>；更多实验室数据见<a href="/gaugegas/07-toolchain/08-bench-lab.html">实验室 Lab</a>；量产烧录与追溯见<a href="/gaugegas/03-test/10-otp-provisioning-traceability.html">OTP 量产烧录与追溯</a>；寄存器与命令见<a href="/gaugegas/06-reference/03-registers.html">寄存器与命令速查</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页的 GG-G100、sim-1.0 / sim-1.2 版本、日志、参数、越界规则、容量数值与失效案例均为构造示例（D 级），不对应任何真实器件的参数、TI 工具版本或项目结果。bqStudio、EV2400 的界面、菜单、导出格式与支持的器件会随版本变化；插件文件（.bqz / .bcfgx）的内部结构并未作为可编辑配置格式公开，本页不建议逆向或手工修改。实际实验与量产须以对应版本软件、器件 TRM、Errata、工具帮助与 TI 官方说明为准。截至 2026-12 的公开资料如下。</p><ol><li>Texas Instruments, <em>Battery Management Studio (bqStudio)</em> 工具页与随附文档（bqStudio 的器件支持、EV2400/EV2300 连接、插件与导出功能；界面与版本以 TI 页面为准）。（来源等级 B；厂商工具文档）</li><li>Texas Instruments, <em>EV2400 Interface Adapter</em> 用户指南（适配器连接、固件与 USB 驱动说明；版本以现行文档为准）。（来源等级 B；厂商文档）</li><li>Texas Instruments, <em>bq27Z561 Technical Reference Manual</em>, SLUUBO7（命令、数据闪存与参数说明；用于理解 Data Memory 与写后生效条件）。（来源等级 B；器件文档）</li><li>Texas Instruments, <em>Updating the bq275xx Firmware at Production</em>, SLUA541A（bq.fs / df.fs FlashStream 格式、W / C / X 命令与烧录注意事项）。（来源等级 B；应用笔记）</li><li>Texas Instruments E2E, “FAQ: How do I interpret the lines in a bq.fs / df.fs file for use with my I2C or HDQ gauge?”（FlashStream 行格式的官方论坛说明；以帖子与随附文档为准）。（来源等级 C；厂商社区）</li><li>Texas Instruments E2E 与公开社区案例：bqStudio 插件版本与器件固件不匹配时报 “Firmware version in bcfgx does not match firmware version of connected device”（用于理解插件/固件版本对齐问题，具体案例与版本以原帖为准）。（来源等级 C；社区反馈）</li><li>本库 <a href="/gaugegas/07-toolchain/08-bench-lab.html">实验室 Lab：PyVISA、仪器与数据</a>、<a href="/gaugegas/07-toolchain/09-ae-lab.html">AE Lab：I²C 驱动、校准与客户复现</a>、<a href="/gaugegas/03-test/10-otp-provisioning-traceability.html">OTP 量产烧录与追溯</a> 与 <a href="/gaugegas/06-reference/03-registers.html">寄存器与命令速查</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,38)])])}const g=o(s,[["render",d]]);export{b as __pageData,g as default};
