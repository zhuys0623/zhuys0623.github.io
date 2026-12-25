import{_ as e,o,c as d,a6 as a}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"Quartus Tcl 自动化：工程生成、编译与报告归档 Demo","description":"用 Quartus Tcl 把工程创建、约束导入、全编译、报告归档串成可复现流水线；附可运行的 Python 编译摘要门禁 Demo、失败反例与 CI 检查清单。","frontmatter":{"title":"Quartus Tcl 自动化：工程生成、编译与报告归档 Demo","description":"用 Quartus Tcl 把工程创建、约束导入、全编译、报告归档串成可复现流水线；附可运行的 Python 编译摘要门禁 Demo、失败反例与 CI 检查清单。","outline":[2,3]},"headers":[],"relativePath":"fpga/04-altera/quartus-tcl-automation.md","filePath":"fpga/04-altera/quartus-tcl-automation.md","lastUpdated":1798114082000}'),s={name:"fpga/04-altera/quartus-tcl-automation.md"};function r(n,t,c,i,u,l){return o(),d("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">FPGA · 04 Altera · Quartus 自动化</div><h1>Quartus Tcl 自动化：工程生成、编译与报告归档 Demo</h1><p class="doc-lead"> Quartus GUI 里点出来的工程，换一台机器就可能少一个约束文件；每次发布靠人手工复制报告，版本与结果很快对不上号。Quartus Tcl 的价值不是“少点几下”，而是把工程定义、编译步骤、报告归档变成可评审、可重跑的代码。本文从工程生成讲到报告归档，并用一个可运行的 Python 门禁 Demo，把 fitter 与静态时序摘要变成明确的通过或失败。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-ALT-TCL</span><span class="chip">维度：构建自动化与报告</span><span class="chip">适用：Quartus Prime 工程与 CI</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-同样的源码-换台机器就编不过" tabindex="-1">工程现场：同样的源码，换台机器就编不过 <a class="header-anchor" href="#工程现场-同样的源码-换台机器就编不过" aria-label="Permalink to &quot;工程现场：同样的源码，换台机器就编不过&quot;">​</a></h2><p> 一个团队把 Quartus 工程目录拷给同事，编译却报“找不到约束文件”；再一看，原来 SDC 与引脚约束是在首次编译后由 GUI 写进 <code>.qsf</code> 的，而这份 <code>.qsf</code> 没有进版本库，文件列表里还混着别人本地生成的目录。更常见的情况是发布经理每次手动跑完编译，把 <code>fit.summary</code> 与 <code>sta.summary</code> 另存为“最终版(2).pdf”，两周后就分不清哪份对应哪次提交。 </p><p> 这些问题的根因不是“忘了备份”，而是工程定义与编译结果没有纳入同一套可复现流程。Quartus Tcl 可以覆盖从建工程到归档的大部分动作；把它接进 CI，需要的不只是脚本能跑，还要能回答三个问题：这次编译用的到底是哪份源文件与约束？编译是真的成功，还是只是退出码为 0？报告与二进制是不是同一轮产物？ </p><div class="callout key"><div class="callout-title">自动化的目标：让“编译结果”可追溯、可重跑、可拒绝</div><p> 成熟的自动化应当做到：工程由脚本从受控配置生成；文件列表与约束显式列出；全编译在干净目录中执行；报告按版本与时间归档；门禁依据报告内容而不是退出码做判定。做到这四点，换机器、换人、隔三个月复现同一次发布才有意义。 </p></div><h2 id="quartus-tcl-能做什么、不能做什么" tabindex="-1">Quartus Tcl 能做什么、不能做什么 <a class="header-anchor" href="#quartus-tcl-能做什么、不能做什么" aria-label="Permalink to &quot;Quartus Tcl 能做什么、不能做什么&quot;">​</a></h2><p> Quartus 提供两组 Tcl 包：<code>::quartus::project</code> 负责工程、修订（revision）与赋值，<code>::quartus::flow</code> 负责调用各编译阶段；命令行 <code>quartus_sh</code> 执行 Tcl，<code>quartus_sta</code>、<code>quartus_asm</code> 等可单独运行某一阶段。它们适合做“生成工程 → 全编译 → 收集报告 → 归档”，但不负责替代时序分析、CDC 检查与功能验证。脚本只能保证流程一致，不能保证设计正确。 </p><p> 另一个边界是“唯一事实源”。工程定义要么以受控的 Tcl/JSON 配置为源、每次重新生成 <code>.qsf</code>，要么把 <code>.qsf</code> 本身作为源、用 Tcl 只做编译与归档；两者不能同时手改。实践中推荐前一种用于新项目：文件列表、器件、SDC、输出目录都在配置里，<code>.qsf</code> 视为生成物；老项目改造时先冻结当前 <code>.qsf</code> 入库，再逐步迁移，避免“脚本生成的”和“工程师手改的”打架。 </p><div class="table-wrap"><table class="data"><caption>表 1 · Quartus 自动化动作与常见坑（命令名以所用 Quartus 版本为准）</caption><thead><tr><th>动作</th><th>Tcl / CLI 入口</th><th>推荐用法</th><th>常见坑</th></tr></thead><tbody><tr><td>新建 / 打开工程</td><td><code>project_new</code>、<code>project_open</code>、<code>project_exists</code></td><td>按 revision 明确打开；全新 CI 环境从空工程开始</td><td>复用旧 <code>.qsf</code> 或旧输出目录，结果与当前配置不一致</td></tr><tr><td>全局赋值</td><td><code>set_global_assignment</code></td><td>器件、顶层、文件列表、SDC、输出目录全部显式设置</td><td>在 GUI 里补了一项，脚本里没写，换机器就丢</td></tr><tr><td>文件与 IP</td><td><code>VERILOG_FILE</code>、<code>SYSTEMVERILOG_FILE</code>、<code>QIP_FILE</code> 等</td><td>用显式列表或受控清单，避免无界 <code>glob</code></td><td>漏掉 <code>.qip</code> 或自动生成的 IP 文件</td></tr><tr><td>约束</td><td><code>SDC_FILE</code>，或 <code>set_instance_assignment</code></td><td>SDC 入库并记录版本；引脚约束集中管理</td><td>SDC 路径依赖当前工作目录；多个 SDC 顺序不定</td></tr><tr><td>全编译</td><td><code>execute_module -tool map/fit/sta/asm</code> 或 <code>quartus_sh --flow compile</code></td><td>按阶段执行，失败即停止；记录每阶段耗时</td><td>只看退出码，不看时序是否满足</td></tr><tr><td>报告归档</td><td><code>file mkdir</code>、<code>file copy</code>、Tcl <code>clock</code> 时间戳</td><td>按 revision 与时间归档摘要、报告、<code>.qsf</code> 快照</td><td>覆盖旧报告；新旧报告混在同一目录</td></tr><tr><td>编程文件</td><td><code>quartus_asm</code>、<code>quartus_pfg</code></td><td>由同一轮编译生成，记录哈希</td><td>报告与烧写文件不是同一轮产物</td></tr><tr><td>修订管理</td><td><code>-revision</code>、<code>set_current_revision</code></td><td>每个产品/配置一个 revision，脚本显式传入</td><td>默认 revision 与脚本假设不一致</td></tr></tbody></table></div><h2 id="工程生成与全编译脚本" tabindex="-1">工程生成与全编译脚本 <a class="header-anchor" href="#工程生成与全编译脚本" aria-label="Permalink to &quot;工程生成与全编译脚本&quot;">​</a></h2><p> 下面的 <code>build.tcl</code> 是一个可改造的最小骨架：从环境变量取顶层名与修订名，创建或打开工程，显式写入器件、文件、约束与输出目录，按 map → fit → sta → asm 执行编译，最后把 <code>out/</code> 下所有摘要复制到按修订与时间戳命名的归档目录。脚本未在本机执行（本机无 Quartus 工具链），命令行格式与赋值名以所用版本为准。 </p><pre><code># scripts/build.tcl —— Quartus 工程生成、全编译与报告归档（示意，未在 Quartus 中执行）
package require ::quartus::project
package require ::quartus::flow

set top  [expr {[info exists ::env(QT_TOP)] ? $::env(QT_TOP) : &quot;top_uart_led&quot;}]
set rev  [expr {[info exists ::env(QT_REV)] ? $::env(QT_REV) : &quot;REV_A&quot;}]
set root [file normalize [file dirname [info script]]/..]
cd $root

if {[project_exists $top]} {
  project_open $top -revision $rev
} else {
  project_new $top -revision $rev -overwrite
}

# 唯一事实源：器件、顶层、文件列表、约束、输出目录都写在这里
set_global_assignment -name FAMILY &quot;Cyclone 10 GX&quot;
set_global_assignment -name DEVICE 10CX220YF780E5G
set_global_assignment -name TOP_LEVEL_ENTITY $top
set_global_assignment -name VERILOG_FILE rtl/$top.v
set_global_assignment -name SDC_FILE constr/$top.sdc
set_global_assignment -name PROJECT_OUTPUT_DIRECTORY out
set_global_assignment -name NUM_PARALLEL_PROCESSORS ALL

load_package flow
execute_module -tool map
execute_module -tool fit
execute_module -tool sta
execute_module -tool asm
project_close

# 归档：修订 + 时间戳，避免新旧报告混在一起
set stamp [clock format [clock seconds] -format &quot;%Y%m%d-%H%M%S&quot;]
set arch &quot;reports/$rev-$stamp&quot;
file mkdir $arch
foreach f [glob -nocomplain out/*.summary] {
  file copy -force $f $arch/
}
puts &quot;ARCHIVE=$arch&quot;</code></pre><p> 这段脚本有几个刻意的选择。第一，器件与文件列表全部显式写出，避免“某个文件在别的机器上有、这里没有”；实际项目可以把文件列表放到独立的 <code>files.tcl</code> 或 JSON 清单里，由脚本读入。第二，分阶段执行而非一步全编译，便于在 fit 失败时立即停止，也便于记录每阶段耗时。第三，归档目录带时间戳，CI 可以把它上传为产物，用于对比不同提交的资源与时序变化；若需要“每次提交固定路径”，可以在 CI 层另建指向最新归档的链接或索引文件。 </p><p> 在 CI 里调用通常只有一行：<code>quartus_sh -t scripts/build.tcl</code>，并设置 <code>QT_TOP</code>、<code>QT_REV</code> 环境变量。注意 Quartus 的许可、器件库与版本必须与开发机一致或明确记录；不同版本的同一器件资源报告与 Fmax 可能不同，比较不同版本的结果时要注明版本，不能只看数字。引脚的 <code>set_location_assignment</code> 与 IO 标准建议放在独立的 <code>.tcl</code> 或 <code>.qsf</code> 片段中由脚本 <code>source</code>，与板卡版本绑定，换板时整体替换而不是逐条改。 </p><p> Tcl 还有几个容易踩的细节：Windows 路径里的反斜杠是转义符，建议统一用正斜杠或 <code>file join</code>；带空格的路径必须用列表或花括号包裹，否则 <code>exec</code> 会把一个参数拆成两个；环境变量不存在时 <code>$::env(QT_TOP)</code> 会直接抛错，脚本里用 <code>info exists</code> 兜底。把 <code>ARCHIVE=</code> 这样的标记行写到标准输出，CI 用正则提取归档目录，比让流水线猜路径更可靠。若构建机并发跑多个修订，输出目录、归档目录与临时目录必须完全隔离，不能共用 <code>out/</code>。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 工程定义项的来源与验证方式</caption><thead><tr><th>工程定义项</th><th>建议来源</th><th>是否入库</th><th>验证方式</th></tr></thead><tbody><tr><td>器件、封装、速度等级</td><td>脚本显式赋值或 BOM 配置</td><td>是</td><td>与原理图/BOM 核对；归档 <code>.qsf</code> 快照</td></tr><tr><td>顶层实体与文件列表</td><td>受控清单或显式赋值</td><td>是</td><td>构建前检查文件存在；禁用无界 <code>glob</code></td></tr><tr><td>SDC 时序约束</td><td><code>constr/*.sdc</code></td><td>是</td><td>约束版本入报告；与设计时钟表核对</td></tr><tr><td>引脚与 IO 标准</td><td>板级约束片段</td><td>是</td><td>与板卡版本绑定；查未约束引脚</td></tr><tr><td>IP / QIP 与生成文件</td><td>受控生成脚本或版本库</td><td>是（或可重现生成）</td><td>干净环境重跑生成步骤；检查 <code>.qip</code> 存在</td></tr><tr><td>编译选项与优化</td><td>脚本显式赋值</td><td>是</td><td>归档 <code>.qsf</code> 与编译日志</td></tr><tr><td>输出与归档路径</td><td>脚本按修订/时间生成</td><td>否（生成物）</td><td>归档目录可追溯；不覆盖历史结果</td></tr></tbody></table></div><h2 id="报告归档-编译完只是拿到一堆文件" tabindex="-1">报告归档：编译完只是拿到一堆文件 <a class="header-anchor" href="#报告归档-编译完只是拿到一堆文件" aria-label="Permalink to &quot;报告归档：编译完只是拿到一堆文件&quot;">​</a></h2><p> Quartus 全编译后，<code>out/</code> 里会留下各阶段的摘要与报告：fitter 摘要给出资源占用与引脚利用率，静态时序摘要给出 setup/hold 最差裕量与“时序要求是否满足”，map 摘要给出综合后的逻辑规模，assembly 阶段生成编程文件。不同版本的摘要字段名可能略有差异，因此解析脚本应对关键数字做宽松匹配，并在字段缺失时明确报错，而不是悄悄当成 0 通过。 </p><p> 归档时建议保存四类东西：摘要文件（<code>*.summary</code>）、关键报告（<code>*.rpt</code>）、工程快照（<code>.qsf</code> 与 SDC 副本）、以及一份机器可读的清单（修订、时间、工具版本、文件哈希）。只归档 PDF 或截图会失去可解析性；只归档摘要又缺少定位关键路径的细节。报告文件往往很大，可以只保留门禁相关的摘要与最差路径报告，其余按需压缩留存。 </p><p> 还有两个解析细节：报告里的百分比是工具按器件总量算的，跨器件比较时应看绝对值与利用率而非只看百分数；状态行在不同版本之间可能存在大小写、连字符或措辞差异，门禁应匹配关键字并保留原始行，而不是对整行做完全相等判断。归档保留周期可以分级：发布版本永久保留，日常构建保留 30–90 天，趋势数据长期保存；清理旧构建前确认发布清单与追溯记录不再引用它们。 </p><div class="table-wrap"><table class="data"><caption>表 3 · Quartus 编译产物与归档建议（字段名以所用版本为准）</caption><thead><tr><th>文件或阶段</th><th>主要信息</th><th>门禁用途</th><th>归档建议</th></tr></thead><tbody><tr><td><code>*.fit.summary</code></td><td>Fitter 状态、ALM/寄存器/引脚/存储/DSP 用量</td><td>资源阈值与编译状态</td><td>必须，按修订与时间归档</td></tr><tr><td><code>*.sta.summary</code></td><td>setup/hold 最差裕量、时序要求是否满足</td><td>时序门禁</td><td>必须，含最差路径报告</td></tr><tr><td><code>*.map.summary</code></td><td>综合后逻辑与存储器估算</td><td>规模变化趋势</td><td>建议归档</td></tr><tr><td><code>*.sta.rpt</code></td><td>逐路径延迟与时钟域分析</td><td>失败定位</td><td>失败时保留；成功时抽样留存</td></tr><tr><td><code>*.qsf</code> 与 SDC</td><td>本次编译实际使用的工程定义</td><td>可追溯性</td><td>必须快照，与报告同目录</td></tr><tr><td>编程文件与哈希</td><td>sof/pof 等烧写文件</td><td>发布与烧写一致性</td><td>按发布版本归档哈希</td></tr></tbody></table></div><h2 id="归档清单与发布-报告要能回答-这是哪一次编译" tabindex="-1">归档清单与发布：报告要能回答“这是哪一次编译” <a class="header-anchor" href="#归档清单与发布-报告要能回答-这是哪一次编译" aria-label="Permalink to &quot;归档清单与发布：报告要能回答“这是哪一次编译”&quot;">​</a></h2><p> 归档目录里除了报告，还应该有一份 manifest：修订名、顶层、工具版本、编译起止时间、源文件与 SDC 的哈希、报告文件的哈希、门禁结论。CI 上传整个目录作为构建产物，发布说明引用 manifest 的标识，而不是“最新版”或“最终版”。这样当现场日志指向某个版本时，可以回到对应的约束、源码与报告，确认当时的资源、时序与引脚配置。 </p><p> 失败的编译同样要归档。很多团队只保存成功结果，导致失败时的时序路径、资源溢出和综合警告全部丢失，下次遇到同样问题只能重跑。建议归档目录不区分成功失败，只按修订与时间命名，manifest 中记录 <code>gate=PASS/FAIL</code> 与失败原因；长期保留趋势数据（ALM 利用率、最差 setup 裕量、寄存器数、编译时长），用每晚构建的 JSON 汇总成曲线，资源或时序开始恶化时能提前警觉，而不是等到发布前一周才发现。 </p><p> 发布时还要把报告与烧写文件绑定：编程文件的哈希、板卡版本、BOM 变更与测试记录应能互相索引。若使用多个 revision（例如调试版与量产版），归档命名必须带 revision，解析脚本也要把 revision 写进结果，避免把调试版的时序数字当成量产版。发布前的最后一步，是从归档目录而不是开发机工作区读取报告与编程文件，确保交付物可被独立复现。 </p><h2 id="可运行-demo-解析-fitter-与-sta-摘要做门禁" tabindex="-1">可运行 Demo：解析 fitter 与 STA 摘要做门禁 <a class="header-anchor" href="#可运行-demo-解析-fitter-与-sta-摘要做门禁" aria-label="Permalink to &quot;可运行 Demo：解析 fitter 与 STA 摘要做门禁&quot;">​</a></h2><p> Quartus 全编译只要流程走完，退出码通常就是 0；时序不满足并不自动等于“编译失败”。因此 CI 必须解析报告。下面的 Python 脚本读取 fitter 与静态时序摘要中的关键字段，按阈值判定：fitter 必须成功、ALM 利用率不超过 75%、引脚不超过 80%、setup 裕量不低于 0.5 ns、hold 裕量不低于 0 ns，且时序要求不得为“未满足”。两组样例分别为构造的通过版本与失败版本，脚本已在本机实际运行；样例数值不是任何真实工程结果。 </p><pre><code># qa_gate.py —— Quartus 编译摘要解析与门禁（Python 3，无第三方依赖）
import re

FIT_A = &quot;&quot;&quot;Fitter Status : Successful - Fri Dec 18 10:22:14 2026
Family : Cyclone 10 GX
Device : 10CX220YF780E5G
Top-level entity name : top_uart_led
Total ALMs : 8,400 / 110,000 ( 8 % )
Total registers : 10,200
Total pins : 42 / 312 ( 13 % )
Total memory bits : 57,344 / 13,000,000 ( 0 % )
Total DSP blocks : 2 / 1,120 ( 0 % )
&quot;&quot;&quot;
FIT_B = &quot;&quot;&quot;Fitter Status : Successful - Fri Dec 18 14:05:02 2026
Family : Cyclone 10 GX
Device : 10CX220YF780E5G
Top-level entity name : top_uart_led
Total ALMs : 91,300 / 110,000 ( 83 % )
Total registers : 96,500
Total pins : 42 / 312 ( 13 % )
Total memory bits : 420,000 / 13,000,000 ( 3 % )
Total DSP blocks : 12 / 1,120 ( 1 % )
&quot;&quot;&quot;
STA_A = &quot;&quot;&quot;Timing Requirements were met
Worst-case setup slack : 1.842
Worst-case hold slack : 0.213
&quot;&quot;&quot;
STA_B = &quot;&quot;&quot;Timing Requirements were not met
Worst-case setup slack : -0.312
Worst-case hold slack : 0.041
&quot;&quot;&quot;
ALM_MAX, PIN_MAX, SETUP_MIN, HOLD_MIN = 75.0, 80.0, 0.5, 0.0


def pair(text, label):
    m = re.search(rf&quot;^{label}\\s*:\\s*([\\d,]+)\\s*/\\s*([\\d,]+)&quot;, text, re.M)
    return (int(m.group(1).replace(&quot;,&quot;, &quot;&quot;)), int(m.group(2).replace(&quot;,&quot;, &quot;&quot;))) if m else (0, 0)


def single(text, label):
    m = re.search(rf&quot;^{label}\\s*:\\s*([\\d,]+)&quot;, text, re.M)
    return int(m.group(1).replace(&quot;,&quot;, &quot;&quot;)) if m else 0


def slack(text, kind):
    m = re.search(rf&quot;^Worst-case {kind} slack\\s*:\\s*(-?[\\d.]+)&quot;, text, re.M)
    return float(m.group(1)) if m else None


def gate(fit_text, sta_text):
    alm_u, alm_t = pair(fit_text, &quot;Total ALMs&quot;)
    pin_u, pin_t = pair(fit_text, &quot;Total pins&quot;)
    alm_pct = 100.0 * alm_u / alm_t if alm_t else 0.0
    pin_pct = 100.0 * pin_u / pin_t if pin_t else 0.0
    setup = slack(sta_text, &quot;setup&quot;)
    hold = slack(sta_text, &quot;hold&quot;)
    reasons = []
    if &quot;Fitter Status : Successful&quot; not in fit_text:
        reasons.append(&quot;fitter not successful&quot;)
    if alm_pct &gt; ALM_MAX:
        reasons.append(f&quot;ALM {alm_pct:.1f}% &gt; {ALM_MAX:.1f}%&quot;)
    if pin_pct &gt; PIN_MAX:
        reasons.append(f&quot;pin {pin_pct:.1f}% &gt; {PIN_MAX:.1f}%&quot;)
    if setup is None or setup &lt; SETUP_MIN:
        reasons.append(f&quot;setup slack {setup} ns &lt; {SETUP_MIN} ns&quot;)
    if hold is None or hold &lt; HOLD_MIN:
        reasons.append(f&quot;hold slack {hold} ns &lt; {HOLD_MIN} ns&quot;)
    if &quot;Timing Requirements were not met&quot; in sta_text:
        reasons.append(&quot;timing requirements not met&quot;)
    return {
        &quot;alm_pct&quot;: alm_pct, &quot;regs&quot;: single(fit_text, &quot;Total registers&quot;),
        &quot;pin_pct&quot;: pin_pct, &quot;setup&quot;: setup, &quot;hold&quot;: hold, &quot;reasons&quot;: reasons,
    }


for name, fit_text, sta_text in [(&quot;A&quot;, FIT_A, STA_A), (&quot;B&quot;, FIT_B, STA_B)]:
    r = gate(fit_text, sta_text)
    verdict = &quot;PASS&quot; if not r[&quot;reasons&quot;] else &quot;FAIL&quot;
    print(f&quot;[rev {name}] fit={&#39;OK&#39; if &#39;Successful&#39; in fit_text else &#39;ERR&#39;} &quot;
          f&quot;| ALM {r[&#39;alm_pct&#39;]:.1f}% | regs {r[&#39;regs&#39;]} | pin {r[&#39;pin_pct&#39;]:.1f}% &quot;
          f&quot;| setup {r[&#39;setup&#39;]:.3f} ns | hold {r[&#39;hold&#39;]:.3f} ns | gate={verdict}&quot;)
    for reason in r[&quot;reasons&quot;]:
        print(&quot;  -&quot;, reason)</code></pre><p> 用 <code>python qa_gate.py</code> 运行，本机实际输出如下： </p><pre><code>[rev A] fit=OK | ALM 7.6% | regs 10200 | pin 13.5% | setup 1.842 ns | hold 0.213 ns | gate=PASS
[rev B] fit=OK | ALM 83.0% | regs 96500 | pin 13.5% | setup -0.312 ns | hold 0.041 ns | gate=FAIL
  - ALM 83.0% &gt; 75.0%
  - setup slack -0.312 ns &lt; 0.5 ns
  - timing requirements not met</code></pre><p> 接到真实工程时，要做三处改造。第一，用实际摘要里的字段名核对正则，不同 Quartus 版本可能写“Total ALMs”或“ALMs needed”，字段缺失时应直接失败并打印缺失项，而不是回退成 0。第二，把“成功”判定扩展为 fitter 状态、时序要求、用户指定的质量阈值三者同时满足；资源阈值应按器件与项目阶段分别设定，例如 bring-up 阶段允许 70%，量产收敛阶段收紧到 85% 并观察趋势。第三，归档报告与 JSON 结果，保留修订、时间戳与工具版本；只打印 PASS/FAIL 而不留证据，无法支持后续复盘。 </p><h2 id="失效反例-编译退出码为-0-ci-放行了一块不收敛的板" tabindex="-1">失效反例：编译退出码为 0，CI 放行了一块不收敛的板 <a class="header-anchor" href="#失效反例-编译退出码为-0-ci-放行了一块不收敛的板" aria-label="Permalink to &quot;失效反例：编译退出码为 0，CI 放行了一块不收敛的板&quot;">​</a></h2><p><strong>现象：</strong>改完 RTL 后 CI 显示绿色，<code>quartus_sh</code> 退出码为 0，团队照常出包。上板后高低温下偶发采样错误，回头翻报告才发现 <code>Timing Requirements were not met</code>，setup 最差裕量 -0.312 ns；同一目录里还留着上一轮的旧 <code>.summary</code>，发布时间戳与报告时间对不上。 </p><p><strong>根因：</strong>CI 只检查了命令行退出码，把“编译流程执行完毕”当成“时序满足”。Quartus 的 fitter 与 STA 会在报告里给出违例，但流程本身仍可能返回成功；再加上编译前没有清理 <code>out/</code>，某些阶段失败时旧摘要仍在，解析脚本读到的是上一轮结果。最终“退出码 0 + 旧报告”共同制造了虚假绿。 </p><p><strong>验证：</strong>把归档目录里的 <code>sta.summary</code> 与本次编译时间戳对照，确认报告不是本轮生成；再直接解析摘要，得到“时序未满足”与负裕量。把旧 <code>out/</code> 删除后重跑，同一提交再次报出相同违例，说明是设计问题而非偶然。修复 RTL 并重跑后，新的摘要显示 setup 裕量转正，CI 门禁才转为 PASS。 </p><p><strong>对策：</strong>每次编译前清理或新建输出目录；归档前校验摘要的生成时间与编译开始时间一致；门禁解析报告内容而非只看退出码；设置正的 setup 裕量下限作为发布门槛；把 <code>.qsf</code>、SDC 与摘要放在同一归档中，保证“报告—约束—源码”对应同一版本。相关时序收敛方法见 <a href="/fpga/04-altera/quartus-timing-sdc.html">Quartus 时序约束与 SDC</a> 与 <a href="/fpga/05-timing-physical/timing-closure.html">时序收敛</a>；Vivado 侧的报告分析见 <a href="/fpga/05-timing-physical/vivado-timing-report-automation.html">Vivado 时序报告自动分析</a>；资源与拥塞问题见 <a href="/fpga/05-timing-physical/drc-utilization-cleanup.html">DRC、利用率与布线清理</a>。 </p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><b>工程定义有唯一来源：</b>器件、文件、SDC、引脚与输出目录由脚本或受控配置生成，避免 GUI 手改与脚本并存。</li><li><b>文件列表显式受控：</b>禁止无界 <code>glob</code>；构建前检查每个源文件与 <code>.qip</code> 是否存在。</li><li><b>干净目录编译：</b>每次 CI 删除或新建 <code>out/</code>，避免旧产物导致“假通过”。</li><li><b>按阶段执行并记录：</b>map、fit、sta、asm 分开执行，失败立即停止，记录各阶段耗时与日志。</li><li><b>解析报告而非只看退出码：</b>检查 fitter 状态、时序要求、setup/hold 裕量与资源阈值。</li><li><b>报告与版本绑定：</b>归档摘要、关键报告、<code>.qsf</code> 快照、SDC 副本与工具版本，命名含修订与时间。</li><li><b>固定工具与器件库版本：</b>不同版本的资源与时序数字不可直接横比；升级需单独验证。</li><li><b>保留失败证据：</b>违例时保存最差路径报告与命令日志，避免只留一句“CI failed”。</li></ol><p> 相关阅读：Quartus 全流程概念见 <a href="/fpga/04-altera/quartus-flow.html">Quartus 流程</a>；仿真与回归自动化见 <a href="/fpga/02-hdl/verilator-lint-ci.html">Verilator Lint 与 CI</a> 与 <a href="/fpga/06-verification/fpga-simulation-ci.html">FPGA 仿真 CI</a>；板级验收见 <a href="/fpga/06-verification/fpga-board-automation.html">FPGA 板级自动化测试</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] Intel/Altera, <em>Quartus Prime User Guide: Scripting</em> 与 <em>Quartus Prime Command-Line and Tcl API Help</em></strong>：<code>project_new</code>、<code>set_global_assignment</code>、<code>execute_module</code>、<code>quartus_sh</code> 的官方语义；具体命令与选项以所用版本为准。</li><li><strong>[A] Intel/Altera, <em>Quartus Prime User Guide: Timing Analyzer</em>（及 <em>Quartus Prime Standard Edition User Guide</em>）</strong>：setup/hold 裕量、时序要求满足判定与 <code>.sta.summary</code> 报告字段的含义。</li><li><strong>[A] Intel/Altera, <em>Quartus Prime User Guide: Fitter / Area Optimization</em> 与器件手册</strong>：ALM、寄存器、引脚、存储与 DSP 资源报告的定义。</li><li><strong>[B] Intel/Altera, <em>Quartus Prime Version Comparison</em> 与官方 Tcl 脚本示例（如 Quartus Prime Help 中的 Tcl 示例）</strong>：不同版本与 Edition 的命令、可用赋值与报告格式差异。</li><li><strong>[B] Intel/Altera, <em>AN 系列应用笔记与参考设计</em>（引脚约束、SDC 与编译流程）</strong>：工程约束与板级绑定的实践参考；具体编号以官方站点为准。</li><li><strong>[C] Tcl 语言与 Tcl/Tk 官方文档</strong>：<code>clock</code>、<code>file copy</code>、<code>glob</code> 等基础命令的语义。</li><li><strong>[D] 工程经验与构造算例</strong>：开篇“换机器丢约束”与失效反例为教学构造；Demo 的 fitter/sta 摘要数值为构造样例，Python 输出为本机实际运行结果，不代表任何具体器件或工程实测。</li></ul><p> 截至 2026-12，Quartus 的 Tcl 命令、赋值名、报告字段与许可要求随版本和 Edition 变化；本文 <code>build.tcl</code> 与命令未在本机执行（本机无 Quartus 工具链），上机前请以对应版本官方文档、Tcl 帮助与 <code>quartus_sh --help</code> 核对。Python 门禁脚本已在本机运行，样例数值仅用于演示判定逻辑；真实阈值应结合项目时序预算与器件余量设定。 </p>`,42)])])}const q=e(s,[["render",r]]);export{m as __pageData,q as default};
