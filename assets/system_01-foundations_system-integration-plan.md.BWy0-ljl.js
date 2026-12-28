import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"系统集成与联调：增量构建、接口冻结与集成就绪评审","description":"用依赖图排出集成波次，用接口版本冻结与契约测试提前拦截漂移，再用缺陷发现时间、返工成本与联调分诊表，说明为什么增量集成通常比大爆炸集成更快暴露接口问题。","frontmatter":{"title":"系统集成与联调：增量构建、接口冻结与集成就绪评审","description":"用依赖图排出集成波次，用接口版本冻结与契约测试提前拦截漂移，再用缺陷发现时间、返工成本与联调分诊表，说明为什么增量集成通常比大爆炸集成更快暴露接口问题。","outline":[2,3]},"headers":[],"relativePath":"system/01-foundations/system-integration-plan.md","filePath":"system/01-foundations/system-integration-plan.md","lastUpdated":1798321525000}'),u={name:"system/01-foundations/system-integration-plan.md"};function r(d,t,i,s,q,l){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">系统 · 01 系统工程基础 · 系统集成与联调</div><h1>系统集成与联调：增量构建、接口冻结与集成就绪评审</h1><p class="doc-lead">很多项目把“联调”安排在最后两周，像一场押上全部筹码的期末考：模块单测全绿，放在一起却上电不亮、枚举不到、偶发丢包。根因往往不是某个模块写错了，而是接口版本、时序假设与共享资源约束从来没有按依赖顺序被真正“对撞”过。本页把集成当作一项可计划、可排序、可验收的工程活动：先排依赖波次，再冻结接口版本，用最小可运行组合逐波验证，最后给出集成就绪评审的退出条件与联调分诊表。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-FND-INTEGRATION</span><span class="chip">维度：01 · 系统工程基础 / 集成计划、接口冻结与联调</span><span class="chip">对象：系统集成工程师、固件/硬件负责人、项目经理与测试负责人</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>集成顺序是一条工程决策，不是排期剩余</strong>：先集成谁、后集成谁，取决于依赖关系、接口风险与可观测性；按组织方便或“谁先写完”排序，等于把风险留到最后。</li><li><strong>接口冻结冻住的是“契约与版本”，不是“不再修改”</strong>：冻结后允许变更，但必须有变更单、影响分析与消费方回归；否则版本号相同也可能语义不同。</li><li><strong>联调要缩短“从故障现象到可证伪假设”的距离</strong>：电源、时钟、复位、链路状态、版本号与日志时间戳要能同时被观测；否则只能靠换板、猜模块、反复重启。</li></ul></div><h2 id="工程现场-第-20-周的大爆炸联调-9-天定位-23-个问题" tabindex="-1">工程现场：第 20 周的大爆炸联调，9 天定位 23 个问题 <a class="header-anchor" href="#工程现场-第-20-周的大爆炸联调-9-天定位-23-个问题" aria-label="Permalink to &quot;工程现场：第 20 周的大爆炸联调，9 天定位 23 个问题&quot;">​</a></h2><p>一款八路边缘 AI 网关包含 10 个模块：电源管理、时钟、DDR、启动固件、存储、网络、安全、传感器、控制逻辑与应用。各模块独立开发到第 20 周，团队才第一次把整机拼起来联调。计划两周完成，实际第 9 天仍有模块枚举失败。最终记录 23 个问题，其中 14 个是接口与时序问题：3 个是接口版本不一致（DDR 仍按 clk-v1.0 编码，时钟模块已升到 v1.1；网络按 boot-v2.2 解析，启动固件已到 v2.3；应用按 ctrl-v1.4 调用，控制模块只实现 v1.3），4 个是上电与复位释放顺序，3 个是共享 DDR 带宽在满负载下导致丢帧，其余是状态机/日志与测试环境问题。两次返工，节点推迟 6 周。</p><p>复盘时，团队把“问题数量”摊开看：真正需要单模块返工的不到三分之一，大多数缺陷存在于模块之间。更可惜的是，有三个版本不一致在集成前就能通过接口清单查出来；上电时序问题本可以在第 4 周只接“电源 + 时钟 + 启动”的最小组合时就暴露。大爆炸集成没有让问题变难，只是让问题集中出现、集中定位、集中返工。下一节先把集成、联调、验证的边界分清，再给出排序与冻结的具体做法。</p><h2 id="边界与角色-集成是-把接口对撞-联调是-让现象可证伪" tabindex="-1">边界与角色：集成是“把接口对撞”，联调是“让现象可证伪” <a class="header-anchor" href="#边界与角色-集成是-把接口对撞-联调是-让现象可证伪" aria-label="Permalink to &quot;边界与角色：集成是“把接口对撞”，联调是“让现象可证伪”&quot;">​</a></h2><p>在系统工程语境里，<strong>集成（integration）</strong> 是把已实现的系统元素按架构组装，并验证它们之间的接口与协同；ISO/IEC/IEEE 15288 将其列为技术过程之一。<strong>联调</strong>是集成中的调试活动：让组合在真实供电、时钟、负载与软件环境下跑起来，定位跨模块问题。<strong>验证（verification）</strong> 回答“做对了吗”；<strong>确认（validation）</strong> 回答“是否满足使用场景”。集成计划只对“组装顺序、接口冻结、组合验证、问题分诊”负责，不替代模块级验证。</p><p>大爆炸把风险推迟到不可逆时刻，增量则增加构建、回归与桩件；接口耦合度高、可观测性好的项目更适合增量波次。</p><div class="table-wrap"><table class="data"><caption>表 1 · 五种集成策略的适用边界（条件：模块数、接口耦合度与可测试性不同时结论会变化；大爆炸在接口很少、全部采用标准接口时才风险较低）</caption><thead><tr><th>策略</th><th>适用场景</th><th>主要风险</th><th>最早发现接口问题的时点</th><th>代价特征</th></tr></thead><tbody><tr><td>大爆炸（big-bang）</td><td>模块少、接口标准、单测覆盖高</td><td>问题集中爆发；定位像“多因一果”</td><td>所有模块完成后</td><td>前期省环境，后期返工风险高</td></tr><tr><td>自顶向下</td><td>架构稳定、上层骨架可先搭</td><td>底层未就绪，桩件与真实实现差异大</td><td>早期（骨架对撞）</td><td>桩件多，接口变更易反复</td></tr><tr><td>自底向上</td><td>底层驱动/电源时钟是风险源</td><td>后期才暴露系统级性能与状态问题</td><td>较晚（合上层时）</td><td>底层稳定，但应用集成晚</td></tr><tr><td>三明治</td><td>关键接口在中间层、上下都要早验证</td><td>中间层成瓶颈；计划复杂</td><td>早中期</td><td>需要更多并行构建与协调</td></tr><tr><td>增量波次</td><td>依赖清晰、接口可按波冻结</td><td>波次间回归与桩件管理成本</td><td>按波次，最早第一波</td><td>前置投入高，缺陷更早暴露</td></tr></tbody></table></div><h2 id="原理与模型-依赖波次、冻结窗口与缺陷发现时间" tabindex="-1">原理与模型：依赖波次、冻结窗口与缺陷发现时间 <a class="header-anchor" href="#原理与模型-依赖波次、冻结窗口与缺陷发现时间" aria-label="Permalink to &quot;原理与模型：依赖波次、冻结窗口与缺陷发现时间&quot;">​</a></h2><p>把模块与依赖画成有向无环图（DAG），每个模块的集成波次可定义为“所有前置模块都已进入构建的最小层”：没有依赖的为第 0 波，其余为依赖波次最大值加一。波次决定“能多早拼起来”，还要按接口风险、人员与测试台可用性微调。常见错误是把“交付日期早”当“集成优先级高”：接口风险低、被依赖少的模块早集成只会占用环境，不如把环境留给高风险组合。</p><p>接口冻结是第二个支点。冻结对象包括：接口名称与版本、信号/寄存器/字段定义、单位与字节序、复位默认值、时序与握手规则、错误码与失败语义、兼容窗口。冻结后：提供方不得静默升级，消费方不能只按“最新版”构建；任何变更都要走变更单，写明影响面、迁移方案与回归范围。版本号一致也不等于兼容，必须有契约测试：正常路径、边界值、非法输入、超时、复位、并发与背压。测试构建要记录“模块版本组合”，否则发现问题后无法复现。</p><pre><code>波次规则（DAG）:
  wave(m) = 0                              若 m 无前置
  wave(m) = 1 + max(wave(d)) for d in deps 否则
  build(k) = 已集成模块的版本组合；每个波次只新增本波模块
接口冻结记录:
  interface, provider, version, consumers[], frozen_at, change_window, owner
波次退出条件:
  所有新增接口通过契约测试；无开放 P1；上电/复位/错误路径跑通
  桩件清单与替换日期明确；日志/计数器能定位到模块与接口
  本波组合回归通过；下一波前置条件满足后才允许进入</code></pre><p>第三个支点是缺陷发现时间：越晚发现，返工越贵——要重跑更多回归、影响更多下游、挤占测试台。Demo 用“修复成本随发现周次线性上升”的极简模型，只用于排序与说明方向，不用于财务承诺。</p><h2 id="可运行-demo-波次计划、发现时间与接口版本核对" tabindex="-1">可运行 Demo：波次计划、发现时间与接口版本核对 <a class="header-anchor" href="#可运行-demo-波次计划、发现时间与接口版本核对" aria-label="Permalink to &quot;可运行 Demo：波次计划、发现时间与接口版本核对&quot;">​</a></h2><p>下面的脚本给出 10 个模块的依赖图、14 个接口缺陷的归属，以及接口提供/期望版本清单。它按 Kahn 层次算出 7 个波次（第 2 周到第 14 周），与第 20 周一次集成的成本对比，并列出冻结时的版本不一致。数据是构造算例，运行方式：<code>python integration_plan.py</code>。</p><pre><code># integration_plan.py -- integration waves, defect detection lag and interface-version check
MODULES = [&quot;PMIC&quot;, &quot;CLK&quot;, &quot;DDR&quot;, &quot;BOOT&quot;, &quot;STOR&quot;, &quot;NET&quot;, &quot;SEC&quot;, &quot;SENS&quot;, &quot;CTRL&quot;, &quot;APP&quot;]
DEPS = {
    &quot;PMIC&quot;: [], &quot;CLK&quot;: [&quot;PMIC&quot;], &quot;DDR&quot;: [&quot;PMIC&quot;, &quot;CLK&quot;], &quot;BOOT&quot;: [&quot;PMIC&quot;, &quot;CLK&quot;, &quot;DDR&quot;],
    &quot;STOR&quot;: [&quot;BOOT&quot;], &quot;NET&quot;: [&quot;BOOT&quot;, &quot;DDR&quot;], &quot;SEC&quot;: [&quot;BOOT&quot;], &quot;SENS&quot;: [&quot;BOOT&quot;, &quot;CLK&quot;],
    &quot;CTRL&quot;: [&quot;BOOT&quot;, &quot;SENS&quot;], &quot;APP&quot;: [&quot;CTRL&quot;, &quot;NET&quot;, &quot;STOR&quot;, &quot;SEC&quot;],
}
# integration defects attributed to the wave in which the consumer first joins the build
DEFECTS = {&quot;PMIC&quot;: 0, &quot;CLK&quot;: 1, &quot;DDR&quot;: 2, &quot;BOOT&quot;: 2, &quot;STOR&quot;: 1, &quot;NET&quot;: 2,
           &quot;SEC&quot;: 1, &quot;SENS&quot;: 1, &quot;CTRL&quot;: 1, &quot;APP&quot;: 3}
BIG_BANG_WEEK = 20

wave = {}
for m in MODULES:
    wave[m] = 0 if not DEPS[m] else 1 + max(wave[d] for d in DEPS[m])
start, step = 2, 2
week = {m: start + step * wave[m] for m in MODULES}

print(&quot;Incremental integration plan (wave 0 starts at week 2, one wave every 2 weeks)&quot;)
print(f&quot;{&#39;wave&#39;:&gt;4}{&#39;week&#39;:&gt;6}  modules&quot;)
for w in sorted(set(wave.values())):
    print(f&quot;{w:&gt;4}{start + step * w:&gt;6}  {&#39;, &#39;.join(m for m in MODULES if wave[m] == w)}&quot;)

total = sum(DEFECTS.values())
inc_w = sum(DEFECTS[m] * week[m] for m in MODULES) / total
bb_w = BIG_BANG_WEEK
fix = lambda w: 8000 + 1200 * w          # late fixes cost more
inc_cost = sum(DEFECTS[m] * fix(week[m]) for m in MODULES)
bb_cost = total * fix(BIG_BANG_WEEK)
print(f&quot;\\ndefects = {total}; mean detection week: incremental {inc_w:.2f}, big-bang {bb_w:.2f}&quot;)
print(f&quot;rework: incremental {inc_cost:,.0f} CNY, big-bang {bb_cost:,.0f} CNY, saving {bb_cost-inc_cost:,.0f} CNY&quot;)

# Interface freeze check: provided interface version vs version expected by consumers
PROVIDES = {&quot;PMIC&quot;: (&quot;pwr&quot;, &quot;1.2&quot;), &quot;CLK&quot;: (&quot;clk&quot;, &quot;1.1&quot;), &quot;DDR&quot;: (&quot;ddr&quot;, &quot;2.0&quot;),
            &quot;BOOT&quot;: (&quot;boot&quot;, &quot;2.3&quot;), &quot;STOR&quot;: (&quot;stor&quot;, &quot;1.5&quot;), &quot;NET&quot;: (&quot;net&quot;, &quot;1.4&quot;),
            &quot;SEC&quot;: (&quot;sec&quot;, &quot;1.1&quot;), &quot;SENS&quot;: (&quot;sens&quot;, &quot;1.0&quot;), &quot;CTRL&quot;: (&quot;ctrl&quot;, &quot;1.3&quot;)}
EXPECTS = {&quot;CLK&quot;: [(&quot;pwr&quot;, &quot;1.2&quot;)], &quot;DDR&quot;: [(&quot;clk&quot;, &quot;1.0&quot;)], &quot;BOOT&quot;: [(&quot;ddr&quot;, &quot;2.0&quot;)],
           &quot;STOR&quot;: [(&quot;boot&quot;, &quot;2.3&quot;)], &quot;NET&quot;: [(&quot;boot&quot;, &quot;2.2&quot;)], &quot;SEC&quot;: [(&quot;boot&quot;, &quot;2.3&quot;)],
           &quot;SENS&quot;: [(&quot;boot&quot;, &quot;2.3&quot;)], &quot;CTRL&quot;: [(&quot;sens&quot;, &quot;1.0&quot;)],
           &quot;APP&quot;: [(&quot;ctrl&quot;, &quot;1.4&quot;), (&quot;net&quot;, &quot;1.4&quot;), (&quot;stor&quot;, &quot;1.5&quot;), (&quot;sec&quot;, &quot;1.1&quot;)]}
mismatches = []
for consumer, wants in EXPECTS.items():
    for iface, ver in wants:
        for provider, (pif, pver) in PROVIDES.items():
            if pif == iface and pver != ver:
                mismatches.append(f&quot;{consumer} expects {iface}-v{ver}, provider {provider} is {iface}-v{pver}&quot;)
print(f&quot;\\ninterface version mismatches at freeze: {len(mismatches)}&quot;)
for x in mismatches:
    print(&quot;  &quot; + x)
print(&quot;note: equal version numbers still need contract tests for units, byte order and reset values.&quot;)</code></pre><p>实际输出如下：</p><pre><code>Incremental integration plan (wave 0 starts at week 2, one wave every 2 weeks)
wave  week  modules
   0     2  PMIC
   1     4  CLK
   2     6  DDR
   3     8  BOOT
   4    10  STOR, NET, SEC, SENS
   5    12  CTRL
   6    14  APP

defects = 14; mean detection week: incremental 9.71, big-bang 20.00
rework: incremental 275,200 CNY, big-bang 448,000 CNY, saving 172,800 CNY

interface version mismatches at freeze: 3
  DDR expects clk-v1.0, provider CLK is clk-v1.1
  NET expects boot-v2.2, provider BOOT is boot-v2.3
  APP expects ctrl-v1.4, provider CTRL is ctrl-v1.3
note: equal version numbers still need contract tests for units, byte order and reset values.</code></pre><p>输出先给出波次：电源（第 2 周）→ 时钟（第 4 周）→ DDR（第 6 周）→ 启动（第 8 周）→ 存储、网络、安全、传感器（第 10 周）→ 控制（第 12 周）→ 应用（第 14 周）。14 个缺陷按所属波次计权，平均发现周次 9.71；大爆炸第 20 周才全部发现。按“8,000 元 + 1,200 元 × 发现周次”估算，增量方案 275,200 元，大爆炸 448,000 元，差额 172,800 元。这只是“更早发现”的直接收益，还没算给上游留出的改版窗口。</p><p>版本核对显示：DDR 期望 clk-v1.0，提供方已是 v1.1；NET 期望 boot-v2.2，提供方是 v2.3；APP 期望 ctrl-v1.4，提供方只到 v1.3。三处应在“接口冻结评审”清零。脚本只比较版本号，发现不了“版本号相同但单位从 ms 改成 tick”“字节序反转”“字段 0/1 含义互换”这类语义漂移，必须由契约测试与样例报文补位。</p><p>可以改数据验证模型：删掉 APP 的依赖，波次提前到第 12 周；把某模块缺陷数从 1 提到 5，平均发现周次向该波次移动；把大爆炸周次从 20 改到 16，差额缩小。该脚本不做资源约束与并行测试台排程，实际计划应把测试台、样机与人员占用作为约束再加入。</p><h2 id="失效反例-版本号只改了一半-联调第-3-天仍在-重新上电试试" tabindex="-1">失效反例：版本号只改了一半，联调第 3 天仍在“重新上电试试” <a class="header-anchor" href="#失效反例-版本号只改了一半-联调第-3-天仍在-重新上电试试" aria-label="Permalink to &quot;失效反例：版本号只改了一半，联调第 3 天仍在“重新上电试试”&quot;">​</a></h2><p>案例里最贵的是“偶发”：同一块板子冷启动十次有两次网络枚举失败，热重启正常；换板失败率变成 1/10。团队换了三块板仍无解，第 6 天把启动日志、复位原因与电源轨时序对齐后才发现：网络模块在 DDR 初始化前拉起 PHY 供电；同时 boot 固件版本不同，网络等待超时从 50 ms 改成 80 ms，把窗口放大。表面是偶发网络问题，实际是上电时序、版本漂移与超时参数叠加。</p><p>这类问题难在缺少“同时刻、同口径”的观测。改进不是“多换几块板”，而是把可观测性作为集成入口条件：启动打印版本、复位原因进日志、关键信号上测试点、统一日志时基、保留首次故障现场；定位按“供电→时钟→复位→枚举→驱动→协议→应用”切分，并用二分删模块、桩件替换与错误注入制造可重复。</p><div class="table-wrap"><table class="data"><caption>表 2 · 联调常见现象的分诊顺序（条件：按“先供电后信号、先物理后协议、先单点后并发”的顺序排查；即使经验指向某模块，也要先用证据排除其上游）</caption><thead><tr><th>现象</th><th>优先验证的假设</th><th>最小验证动作</th><th>常见预防措施</th></tr></thead><tbody><tr><td>上电无响应</td><td>电源轨顺序、复位释放、启动模式 strap</td><td>测各电源轨与复位波形；读复位原因；核对 strap</td><td>上电时序测试脚本；关键测试点；电源状态机评审</td></tr><tr><td>枚举不到设备</td><td>参考时钟、PHY 复位、链路训练、地址/通道配置</td><td>查 refclk 是否起振；读 PHY 状态寄存器；换已知好模块</td><td>时钟/复位契约测试；最小时钟树先跑通再合外设</td></tr><tr><td>偶发丢包/CRC 错</td><td>时序裕量、参考时钟频偏、共享带宽或 EMI</td><td>误码计数、眼图/温度扫描、限速注入、换电源</td><td>裕量预算；压力与温度组合；计数器与 trace</td></tr><tr><td>参数/行为不一致</td><td>接口版本漂移、单位或字节序、默认值差异</td><td>对比期望/实际版本；抓样例报文；跑契约测试</td><td>版本冻结清单；契约测试；构建版本组合记录</td></tr><tr><td>高负载才失效</td><td>共享队列/仲裁/内存带宽/热降频</td><td>逐级加压；看队列深度、仲裁计数、温度与频率</td><td>QoS 预算；峰值场景；看门狗与降频日志</td></tr></tbody></table></div><h2 id="决策与放行-接口冻结窗口、集成就绪评审与退出条件" tabindex="-1">决策与放行：接口冻结窗口、集成就绪评审与退出条件 <a class="header-anchor" href="#决策与放行-接口冻结窗口、集成就绪评审与退出条件" aria-label="Permalink to &quot;决策与放行：接口冻结窗口、集成就绪评审与退出条件&quot;">​</a></h2><p>接口冻结不是一次性事件，而是带窗口的基线：冻结前允许大改，冻结后只接受变更单；变更单写清语义、兼容策略、受影响消费方、回归范围与迁移日期。消费方钉住确切版本，构建记录模块版本组合。冻结日期应早于集成高峰，否则测试只会“追着变更跑”。</p><p>集成就绪评审（Integration Readiness Review，可与 TRR 合并）检查“能不能开始拼”：接口基线与冻结记录、契约测试与样例、样机与仪器、桩件替换计划、版本可追溯、故障注入与回滚演练。每波结束也要退出：契约测试通过、回归通过、无开放 P1、观测可用、已知问题有规避与关闭日期。</p><div class="table-wrap"><table class="data"><caption>表 3 · 集成波次的入口/出口条件（条件：适用于软硬协同的整机或 SoC 系统；纯软件服务可裁剪电源/时钟项，但接口冻结与契约测试原则保留）</caption><thead><tr><th>时点</th><th>必须满足</th><th>证据</th><th>不满足时动作</th></tr></thead><tbody><tr><td>第 0 波前</td><td>依赖图、波次计划、接口冻结清单评审通过</td><td>计划基线、接口清单、责任人</td><td>重排波次；不得以“先做起来”绕过</td></tr><tr><td>每波入口</td><td>新增模块自测通过；桩件/真实件明确；测试台可用</td><td>自测报告、版本组合、环境点检</td><td>延后该波；先补最小可运行组合</td></tr><tr><td>每波出口</td><td>接口契约测试通过；组合回归通过；无开放 P1</td><td>契约测试记录、回归报告、缺陷清单</td><td>不进入下一波；先关闭或降级</td></tr><tr><td>集成完成</td><td>全接口覆盖；已知问题有规避；观测可用</td><td>接口覆盖矩阵、first-fault 日志、遗留风险</td><td>不进入系统验证/确认阶段</td></tr></tbody></table></div><div class="callout tip"><div class="callout-title">联调现场的三条纪律</div><p>第一，先写下“如果这个假设成立，应该看到什么”，再动手换件或重启；没有预期观测的试验不做。第二，任何“偶发”都必须先转成可计数的指标（多少次、什么条件、哪个计数器在涨），再谈复现。第三，修复后必须回答“为什么之前没有测到”，并补一条能挡住同类问题的集成或契约测试，而不是只补一个补丁。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>画出模块依赖图与接口清单，按波次排序；确认排序理由包含接口风险与可观测性，而不只是交付日期。</li><li>为每个波次写出入口/出口条件、测试台需求与桩件替换日期；波次之间保留回归时间。</li><li>建立接口冻结清单：名称、版本、单位/字节序、默认值、错误语义、时序、兼容窗口与责任人。</li><li>冻结后的变更走变更单，附影响分析、兼容策略、消费方回归与迁移日期；消费方钉住确切版本。</li><li>每个接口有契约测试：正常、边界、非法输入、超时、背压、复位与并发；构建记录模块版本组合。</li><li>最小可运行组合先行：电源→时钟→复位→启动→第一条业务通路；不要等所有模块都完成才开始集成。</li><li>把可观测性作为准入条件：统一日志时基、版本打印、复位原因、关键测试点、首错冻结机制。</li><li>联调按“供电→时钟→复位→枚举→协议→应用”分诊；每个假设配一个可证伪的观测，保留现场。</li><li>集成完成前核对接口覆盖矩阵、遗留风险与系统验证/确认阶段的准入条件，不把“能演示”当“可交付”。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜ISO/IEC/IEEE 15288:2023</strong> <em>Systems and software engineering — System life cycle processes</em>：集成、验证与确认等技术过程的通用框架；具体条款以官方发布文本为准。</li><li><strong>B｜INCOSE <em>Systems Engineering Handbook</em>（第 5 版，2023）</strong>：集成策略、集成计划与接口管理的工程实践。</li><li><strong>B｜NASA <em>Systems Engineering Handbook</em>（NASA/SP-2016-6105 Rev 2）</strong>：系统集成、技术评审与集成验证实践。</li><li><strong>B｜Blanchard, B.S. &amp; Fabrycky, W.J., <em>Systems Engineering and Analysis</em>（第 5 版，2011，Pearson）</strong>：系统集成、接口分析与生命周期成本的基础方法。</li><li><strong>C｜Boehm, B. &amp; Basili, V., “Software Defect Reduction Top 10 List”, <em>IEEE Computer</em>, 2001</strong>：缺陷发现阶段与修复成本的经典工程经验；本文的线性返工成本模型是其教学化改写，不是原文结论。</li><li><strong>D｜本文构造的 10 模块依赖图、14 个缺陷、第 2–14 周波次、第 20 周大爆炸、返工成本公式与三处接口版本不一致</strong>：均为教学算例，不对应任何真实产品、项目或供应商；真实项目应替换为自身依赖图、缺陷数据与测试台约束。</li></ul><p><strong>边界</strong>：截至 2026-12，相关标准与手册以官方最新发布为准；汽车、医疗、工业、数据中心等行业对集成阶段门、配置冻结与变更审批有不同强制要求，本文模板需按项目裁剪。Demo 使用有向无环图与无资源约束假设；真实计划还要处理循环依赖、测试台并行、人员负载与交付窗口。版本不一致清单是构造数据，只用于演示“冻结时核对版本”；版本号相同并不代表语义兼容，必须靠契约测试、样例报文与回归证据确认。</p>`,36)])])}const m=o(u,[["render",r]]);export{p as __pageData,m as default};
