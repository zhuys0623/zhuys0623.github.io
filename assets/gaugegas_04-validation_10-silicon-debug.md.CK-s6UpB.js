import{_ as a,o as e,c as i,a6 as o}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"硅后 Silicon Debug：可观测性、症状定位与配置回归","description":"硅后遇到只在特定条件下出现的异常，如何区分硅片缺陷、配置错误与固件问题？本文给出可观测性清单、配置基线比对、ABBA 交换与扫描调试方法，并用可运行贝叶斯 Demo 演示下一步测什么、何时转失效分析。","frontmatter":{"title":"硅后 Silicon Debug：可观测性、症状定位与配置回归","description":"硅后遇到只在特定条件下出现的异常，如何区分硅片缺陷、配置错误与固件问题？本文给出可观测性清单、配置基线比对、ABBA 交换与扫描调试方法，并用可运行贝叶斯 Demo 演示下一步测什么、何时转失效分析。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/04-validation/10-silicon-debug.md","filePath":"gaugegas/04-validation/10-silicon-debug.md","lastUpdated":1798321525000}'),n={name:"gaugegas/04-validation/10-silicon-debug.md"};function d(r,t,s,l,u,p){return e(),i("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">GaugeGas · 04 验证与确认 · Silicon Debug</div><h1>硅后 Silicon Debug：可观测性、症状定位与配置回归</h1><p class="doc-lead"> 首硅点亮之后，真正耗时间的往往不是“完全没反应”，而是“大部分时候正常、某个温度或某块板子上偶发异常”。直接交给失效分析，可能拆了半天发现只是配置位没加载；只靠经验猜，又容易在板级、固件与硅片之间来回换件。本页给出一套 Silicon Debug 方法：先固定变量，再补可观测性，用后验概率选下一步测试，最后决定 workaround、改版还是转 FA。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-VAL-10</span><span class="chip">维度：验证与确认 · 硅后调试与可观测性</span><span class="chip">对象：硅后验证 / AE / 固件 / 系统工程师</span><span class="chip">主题：配置基线、ABBA 交换、贝叶斯定位与回归</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 在<a href="/gaugegas/04-validation/01-bringup.html">硅后 Bring-up</a>中，我们解决“能不能活”；在<a href="/gaugegas/04-validation/05-failure-analysis.html">失效分析</a>中，解决“坏在哪里”。Silicon Debug 介于两者：现象已经出现，但根因可能落在配置、板级、固件、测试夹具或硅片本身。与 FA 不同，debug 阶段样品通常仍可通信、可复现；目标是用最小代价定位到足以决定下一步的层级，而不是马上开封。 </p><p> 本页面向硅后验证、AE、固件与系统工程师。Demo 用 5 个假设、6 项测试和一组构造概率，演示按“单位成本信息增益”排序的排障过程；先验、似然与结果均为构造，不代表任何真实器件的故障率。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> Debug 的第一步不是换芯片，而是确认“测的是不是同一个状态”：配置镜像与校验和、温度、供电、固件版本、夹具。Demo 中先做成本为 1 的 NVM 回读，再换线、重烧固件，三项通过后再做温压扫描，后验从 35% 升到 81% 指向硅片参数边缘，累计成本 7 个相对单位；直接换芯片成本为 6，却不足以把假设收敛到可行动的程度。 </p></div><h2 id="三种-坏-不要混-bring-up、debug-与-fa" tabindex="-1">三种“坏”不要混：Bring-up、Debug 与 FA <a class="header-anchor" href="#三种-坏-不要混-bring-up、debug-与-fa" aria-label="Permalink to &quot;三种“坏”不要混：Bring-up、Debug 与 FA&quot;">​</a></h2><p> Bring-up 关注电源、时钟、通信是否建立；Debug 关注已建立的功能为何偏离规格；FA 关注物理失效点与机理。分类决定证据标准：Debug 的交付是“可复现条件 + 已排除层级 + workaround 与再验证”；FA 的交付是“失效点 + 机理 + 根因”。把配置问题送 FA，或把间歇性硅片边际当软件 bug 关掉，都是常见错配。一个可操作的判断是：如果现象会随配置、温度、固件、板卡或夹具改变而稳定移动，它首先属于 Debug；只有在排除这些变量后仍指向器件内部、且需要物理证据时，才转入 FA。 </p><p> 对电量计，还有一层特殊性：读数错误可能来自电芯、采样链、温度通道或算法状态，而不一定是数字逻辑。Debug 时要把“读数不对”拆成电压、电流、温度、通信与算法状态五条线分别核对；不要用一个“SOC 偏了”结论去反推所有层级。 </p><h2 id="先固定变量-黄金板、配置基线与-abba" tabindex="-1">先固定变量：黄金板、配置基线与 ABBA <a class="header-anchor" href="#先固定变量-黄金板、配置基线与-abba" aria-label="Permalink to &quot;先固定变量：黄金板、配置基线与 ABBA&quot;">​</a></h2><p> 先建立可复现基线：一块经过验证的黄金板与一颗黄金芯片，已知良品固件、已知配置镜像、已知校准值；每次实验记录配置哈希、固件版本、温度、供电、负载、夹具编号与测试脚本版本。ABBA 交换是收缩范围的常用手法：A 为可疑品、B 为良品，顺序做 A→B→B→A，分别交换芯片、板卡、夹具与固件；一次只改一个变量，观察现象跟着谁走。现象跟着芯片走，才把假设收缩到硅片；跟着板或夹具走，就回到系统。 </p><p> 测量要先于猜测。先确认地线、探头衰减与带宽、差分接法与上电时序，再看通信波形与电源电流；不要用长地线探头测 μV 级误差，也不要在未限流的板子上反复热插拔。一个典型案例是先怀疑 ADC 偏差，最后发现示波器探头地夹在了大电流回路；这类“测量链故障”应被列为独立假设，而不是默认仪器可信。 </p><h2 id="可观测性-配置、测试总线与扫描" tabindex="-1">可观测性：配置、测试总线与扫描 <a class="header-anchor" href="#可观测性-配置、测试总线与扫描" aria-label="Permalink to &quot;可观测性：配置、测试总线与扫描&quot;">​</a></h2><p> 硅后调试最值钱的是“能看见内部状态”。配置与校准镜像要支持回读和校验和；模拟测试 mux 应能把基准、ADC 输入、偏置电流与内部节点切到外部引脚；数字域要能读出状态机、计数器、错误标志与中断；IEEE 1149.1 与 IEEE 1687 提供边界扫描与片上仪器访问；固件遥测与日志负责把运行状态落盘。若设计阶段没留观测点，硅后只能做黑盒推断，成本成倍增加；下一版规格应把 debug mux、状态快照与错误计数写进 DFx 需求。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 硅后可观测性来源：能看到什么、何时失灵（来源等级 B/C；具体寄存器与测试项按器件手册）</caption><thead><tr><th>来源</th><th>能看到什么</th><th>盲区 / 限制</th></tr></thead><tbody><tr><td>配置 / NVM 回读</td><td>镜像、校验和、trim、序列号绑定、校准状态</td><td>只能证明“写对了”；写对仍可能被错误加载</td></tr><tr><td>模拟测试 mux</td><td>基准、ADC 输入、内部偏置与电流源</td><td>观测点有限；切换本身引入负载与串扰</td></tr><tr><td>数字状态 / 寄存器</td><td>状态机、错误标志、计数器、中断</td><td>只读快照可能错过瞬态；需轮询或触发捕获</td></tr><tr><td>通信总线</td><td>时序、NACK、PEC、时钟拉伸、上电握手</td><td>探头负载与地弹会改变波形；协议正确不代表数据合理</td></tr><tr><td>电源电流</td><td>上电浪涌、休眠漏电、异常模块耗电</td><td>分辨率与采样率有限；需同步触发定位时间点</td></tr><tr><td>扫描 / IJTAG</td><td>扫描链、边界寄存器、片上仪器</td><td>需要测试访问权限；板级信号完整性可能限制速率</td></tr></tbody></table></div><h2 id="用后验决定下一步测什么" tabindex="-1">用后验决定下一步测什么 <a class="header-anchor" href="#用后验决定下一步测什么" aria-label="Permalink to &quot;用后验决定下一步测什么&quot;">​</a></h2><p> 把候选假设写全：配置未加载、板级焊接/连接器、固件时序、硅片参数边缘、测量/夹具。每个假设给先验，每项测试估“在该假设下不通过的概率”与相对成本，再按信息增益除以成本排序。似然可以粗（三档即可），但不要写成 0 或 1 的确定性；先验来自历史案例与当前症状，做完一项测试就用贝叶斯更新，已做过的测试不重复。停止条件可以设为最大后验达到 0.8，或下一项测试成本超出当前预算。 </p><p> 成本不只有工时，还包括是否破坏样品、是否消耗唯一可疑品、是否让后续 FA 失去证据。换芯片、换台架通常是昂贵动作，应在低成本测试收敛后做；如果低成本测试已把后验推到某层，继续换件反而会污染现场。 </p><div class="table-wrap"><table class="data"><caption>表 2 · Demo 使用的似然：P(测试不通过 | 假设)，行是测试、列是假设（构造数据，非实测）</caption><thead><tr><th>测试（成本）</th><th>配置未加载</th><th>板级连接</th><th>固件/时序</th><th>硅片边缘</th><th>测量/夹具</th></tr></thead><tbody><tr><td>T1 回读 NVM（1）</td><td>0.95</td><td>0.05</td><td>0.05</td><td>0.05</td><td>0.05</td></tr><tr><td>T2 换线束（1）</td><td>0.10</td><td>0.70</td><td>0.05</td><td>0.05</td><td>0.40</td></tr><tr><td>T3 重烧固件（2）</td><td>0.20</td><td>0.10</td><td>0.90</td><td>0.05</td><td>0.05</td></tr><tr><td>T4 换芯片（6）</td><td>0.45</td><td>0.85</td><td>0.15</td><td>0.10</td><td>0.60</td></tr><tr><td>T5 温压扫描（3）</td><td>0.25</td><td>0.65</td><td>0.20</td><td>0.80</td><td>0.10</td></tr><tr><td>T6 换台架（4）</td><td>0.25</td><td>0.35</td><td>0.10</td><td>0.55</td><td>0.05</td></tr></tbody></table></div><h2 id="可运行-demo-后验更新与最佳下一测试" tabindex="-1">可运行 Demo：后验更新与最佳下一测试 <a class="header-anchor" href="#可运行-demo-后验更新与最佳下一测试" aria-label="Permalink to &quot;可运行 Demo：后验更新与最佳下一测试&quot;">​</a></h2><p> 下面代码只依赖标准库：计算熵、信息增益、按“IG/成本”选测试、按构造结果更新后验，并打印每一步的五维后验。真实根因设为“硅片参数边缘”，各测试取该假设下最可能的结果；因此它演示的是方法，不是对任何失效的先验判断。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;硅后 Silicon Debug 症状定位 Demo（构造概率，非实测）：
5 个候选假设、6 项可用测试；每项测试给出 P(测试不通过 | 假设) 与相对成本。
按“单位成本信息增益”贪心选择下一项测试，用构造的测试结果更新后验，
直到最大后验 &gt;= 0.80。真实根因（构造）设为“硅片参数边缘”。
&quot;&quot;&quot;
import math

H = [&quot;配置/校准未加载&quot;, &quot;板级焊接/连接器&quot;, &quot;固件/时序&quot;, &quot;硅片参数边缘&quot;, &quot;测量/夹具&quot;]
PRIOR = [0.15, 0.20, 0.15, 0.30, 0.20]
# 构造的真实根因是“硅片参数边缘”（索引 3）；各测试结果取其最可能观测。
OUTCOMES = {&quot;T1&quot;: False, &quot;T2&quot;: False, &quot;T3&quot;: False, &quot;T4&quot;: False, &quot;T5&quot;: True, &quot;T6&quot;: False}
# fail[i] = P(测试不通过 | 假设 i)
TESTS = {
    &quot;T1 回读 NVM/校准校验和&quot;: (1, [0.95, 0.05, 0.05, 0.05, 0.05]),
    &quot;T2 换线束/重新插接&quot;: (1, [0.10, 0.70, 0.05, 0.05, 0.40]),
    &quot;T3 重烧已知良品固件&quot;: (2, [0.20, 0.10, 0.90, 0.05, 0.05]),
    &quot;T4 换芯片到良品板&quot;: (6, [0.45, 0.85, 0.15, 0.10, 0.60]),
    &quot;T5 温压扫描复测&quot;: (3, [0.25, 0.65, 0.20, 0.80, 0.10]),
    &quot;T6 换整台参考台架&quot;: (4, [0.25, 0.35, 0.10, 0.55, 0.05]),
}


def norm(v):
    s = sum(v)
    return [x / s for x in v]


def entropy(p):
    return -sum(x * math.log2(x) for x in p if x &gt; 0)


def posterior(prior, test, observed_fail):
    c, fail = TESTS[test]
    like = fail if observed_fail else [1 - x for x in fail]
    return norm([p * l for p, l in zip(prior, like)])


def expected_ig(prior, test):
    c, fail = TESTS[test]
    pf = sum(p * f for p, f in zip(prior, fail))
    post_f = posterior(prior, test, True)
    post_p = posterior(prior, test, False)
    return entropy(prior) - (pf * entropy(post_f) + (1 - pf) * entropy(post_p))


post = list(PRIOR)
print(&quot;== 表 1 · 初始后验下的测试排序（信息增益单位 bit；成本为相对值） ==&quot;)
print(f&quot;{&#39;测试&#39;:&lt;24}{&#39;成本&#39;:&gt;4}{&#39;P(不通过)&#39;:&gt;10}{&#39;信息增益&#39;:&gt;10}{&#39;IG/成本&#39;:&gt;9}&quot;)
for test in TESTS:
    ig = expected_ig(post, test)
    print(f&quot;{test:&lt;24}{TESTS[test][0]:&gt;4}{sum(p * f for p, f in zip(post, TESTS[test][1])):&gt;10.2f}{ig:&gt;10.2f}{ig / TESTS[test][0]:&gt;9.2f}&quot;)

print(&quot;\\n== 表 2 · 按“单位成本信息增益”依次测试并更新后验（已做过的测试不再重复） ==&quot;)
print(&quot;步  测试                      结果    成本   P(H1) P(H2) P(H3) P(H4) P(H5)   最大后验&quot;)
used = set()
for step in range(1, 6):
    ranked = sorted((t for t in TESTS if t not in used), key=lambda t: -expected_ig(post, t) / TESTS[t][0])
    test = ranked[0]
    used.add(test)
    c, fail = TESTS[test]
    observed_fail = OUTCOMES[test.split()[0]]
    post = posterior(post, test, observed_fail)
    print(f&quot;{step:&lt;3}{test:&lt;26}{&#39;不通过&#39; if observed_fail else &#39;通过&#39;:&lt;6}{c:&gt;4}  &quot;
          + &quot; &quot;.join(f&quot;{p:.2f}&quot; for p in post) + f&quot;   {max(post):.2f}&quot;)
    if max(post) &gt;= 0.80:
        break

best = max(range(5), key=lambda i: post[i])
print(f&quot;\\n后验最高：{H[best]}（{post[best] * 100:.0f}%）。&quot;)
print(&quot;建议：暂停换芯片与换台架等破坏性/高成本动作，先用温压扫描数据复现边界，&quot;)
print(&quot;      同时保留原芯片与完整配置快照，按 04/05 的 FA 流程交接；若温压边界不可复现，再回到板级假设。&quot;)</code></pre><p> 保存为 <code>silicon_debug.py</code> 后执行 <code>python silicon_debug.py</code>，本机输出如下： </p><pre><code>== 表 1 · 初始后验下的测试排序（信息增益单位 bit；成本为相对值） ==
测试                        成本    P(不通过)      信息增益    IG/成本
T1 回读 NVM/校准校验和            1      0.18      0.40     0.40
T2 换线束/重新插接                1      0.26      0.25     0.25
T3 重烧已知良品固件                2      0.21      0.33     0.16
T4 换芯片到良品板                 6      0.41      0.28     0.05
T5 温压扫描复测                  3      0.46      0.27     0.09
T6 换整台参考台架                 4      0.30      0.14     0.04

== 表 2 · 按“单位成本信息增益”依次测试并更新后验（已做过的测试不再重复） ==
步  测试                      结果    成本   P(H1) P(H2) P(H3) P(H4) P(H5)   最大后验
1  T1 回读 NVM/校准校验和           通过       1  0.01 0.23 0.17 0.35 0.23   0.35
2  T2 换线束/重新插接               通过       1  0.01 0.10 0.23 0.46 0.20   0.46
3  T3 重烧已知良品固件               通过       2  0.01 0.12 0.03 0.59 0.25   0.59
4  T5 温压扫描复测                 不通过      3  0.01 0.13 0.01 0.81 0.04   0.81

后验最高：硅片参数边缘（81%）。
建议：暂停换芯片与换台架等破坏性/高成本动作，先用温压扫描数据复现边界，
      同时保留原芯片与完整配置快照，按 04/05 的 FA 流程交接；若温压边界不可复现，再回到板级假设。</code></pre><p><strong>先看排序。</strong>初始后验下，T1 回读 NVM 的信息增益 0.40 bit、成本 1，单位成本最高；T5 温压扫描虽然 IG 0.27、能直接区分硅片边缘，但成本 3，单位成本只有 0.09；T4 换芯片 IG 0.28、成本 6，单位成本仅 0.05。若只按信息增益选，T1 仍排第一；若按“最坏情况最快”，则可能先做 T5——但温压扫描不通过并不能排除板级与测量，先做它会让后续假设更分散。 </p><p><strong>再看更新。</strong>T1、T2、T3 依次通过后，后验变为 0.01 / 0.12 / 0.03 / 0.59 / 0.25，硅片边缘已升到 59%；T5 不通过后进一步升到 81%，超过 0.80 的停止条件。全过程成本 1+1+2+3=7，而一次换芯片就要 6；更重要的是，T1–T3 的通过直接排除了配置、连接与固件，为后续 FA 保留了“原芯片、原配置、原温度曲线”的完整证据。若 T5 反而通过，后验会转向测量/夹具，下一步应换台架而不是拆芯片。 </p><p> 这个 Demo 的边界要写清：似然是人为构造的，真实项目的“测试通过/不通过”往往不是二值，可能需要连续测量与阈值；先验依赖历史数据，样本少时要保留多个高后验假设，不要过早停止。实践中把“测试结果”替换成温度曲线、电流波形或寄存器快照，信息增益仍可近似用于排序；若无法给出可信似然，退回到“先便宜、先非破坏、先能排除一整层”的决策规则。 </p><h2 id="失效反例与闭环-把-trim-未加载误判为硅缺陷" tabindex="-1">失效反例与闭环：把 trim 未加载误判为硅缺陷 <a class="header-anchor" href="#失效反例与闭环-把-trim-未加载误判为硅缺陷" aria-label="Permalink to &quot;失效反例与闭环：把 trim 未加载误判为硅缺陷&quot;">​</a></h2><p><strong>现象：</strong>某批电池包在低温下电压读数偏低约 15 mV，常温正常，主机偶发报欠压。团队先怀疑芯片基准温漂，换了两颗芯片仍复现，准备开硅片 FA。直觉上“低温才出现”很像硅片边际，但回读 NVM 后发现该批产线烧录顺序异常：校准数据校验失败后继续烧了配置，设备仍能通信但 trim 保持默认值。<strong>根因：</strong>烧录流程缺少读回校验与失败拦截；低温只是让默认 trim 的误差更明显。若直接送 FA，很可能得到“无异常”的结论并浪费数周。 </p><p> 修复分三层：产线增加烧录后回读与校验和比对，失败即拦截；固件上电检查校准有效标志，无效时进入安全状态并上报；验证侧把“校准未加载”加入低温矩阵回归，确认读数偏差可被提前发现。对同类问题的 debug，应在换芯片前完成“配置镜像是否与金样一致”的检查，并把配置哈希写入测试记录；这不是增加流程负担，而是把最便宜、最能排除一整层的测试放在最前面。 </p><p> Debug 关闭时要留下可复用资产：现象与复现条件、假设列表与排除证据、根因分类、workaround 的适用边界（温度、电压、固件、批次）、是否触发 Errata/ECO、以及加入回归集的测试项。Workaround 必须验证不会掩盖其他问题；若根因属于规格边际，应把新边界写回 datasheet 的适用条件与 guardband，并反馈到下一版 DFx 设计。只有把这些写清，下一位工程师才不必从头再猜。 </p><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先分类。</b>确认是 Bring-up、Debug 还是 FA；不同阶段交付不同，不要在没建立可复现条件前就开封。</li><li><b>建立黄金基线。</b>准备已知良品板/芯片/固件/配置；记录配置哈希、固件版本、温度、供电、负载与夹具编号。</li><li><b>用 ABBA 收缩范围。</b>一次只换一个变量，分别交换芯片、板、夹具与固件；现象跟谁走，假设就向谁收。</li><li><b>先验证测量链。</b>检查地线、探头、差分接法与上电时序；把“仪器/夹具”列为独立假设。</li><li><b>补齐可观测性。</b>回读配置与校验和、测试 mux、状态/错误寄存器、通信波形、电流剖面；下一版把 DFx 写进规格。</li><li><b>按后验与成本选测试。</b>先非破坏、先低成本、先能排除整层；保留多个高后验假设，不要过早停止。</li><li><b>把结论写成闭环。</b>记录假设、证据、根因边界、workaround 与回归项；需要时转 FA、Errata、ECO 或规格修订。</li></ol><div class="callout tip"><div class="callout-title">给 Debug 负责人的一句话</div><p> 当有人说“低温才出问题，肯定是硅片”时，先问：配置镜像和校验和看过了吗、换过几块板与几根线、换芯片时现象是跟着芯片还是跟着板走？三个问题能把一半的“硅片问题”挡在 FA 门外。 </p></div><p> 延伸阅读：<a href="/gaugegas/04-validation/01-bringup.html">硅后 Bring-up 与验证体系</a>、<a href="/gaugegas/04-validation/05-failure-analysis.html">失效分析与 Debug</a>、<a href="/gaugegas/04-validation/04-system-compat.html">系统与兼容性验证</a>与<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>；模拟/数字可测性设计见<a href="/gaugegas/01-chip-design/08-dft.html">DFT</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 5 个假设、6 项测试、先验、似然、成本与后验数值均为构造算例（D 级），不代表任何实际器件、批次或故障统计；T1–T6 的命名与 0.8 停止阈值为教学设定。真实排障中的故障树、测试成本与测量方法须按器件手册、测试规范与企业流程确定；贝叶斯方法的先验与似然必须由本团队数据校准，不能直接照搬。截至 2026-12 的公开资料如下。 </p><ol><li>IEEE 1149.1-2013, <em>IEEE Standard for Test Access Port and Boundary-Scan Architecture</em>（边界扫描与测试访问端口；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>IEEE 1687-2014, <em>IEEE Standard for Access and Control of Instrumentation Embedded within a Semiconductor Device</em>（片上仪器访问与 IJTAG；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>Abramovici, M., Breuer, M. A. &amp; Friedman, A. D., <em>Digital Systems Testing and Testable Design</em>, IEEE Press, 1990（可测性设计、故障模型与测试方法经典教材）。（来源等级 C）</li><li>Bushnell, M. L. &amp; Agrawal, V. D., <em>Essentials of Electronic Testing for Digital, Memory and Mixed-Signal VLSI Circuits</em>, Springer, 2000（混合信号测试、故障诊断与可观测性教材）。（来源等级 C）</li><li>Texas Instruments, <em>bq27Z561 1-Series Impedance Track Battery Fuel Gauge With Integrated Protector</em> 数据手册（寄存器、通信与配置回读的具体实现以现行版本为准）。（来源等级 B；厂商文档）</li><li>Jaynes, E. T., <em>Probability Theory: The Logic of Science</em>, Cambridge University Press, 2003（贝叶斯更新与信息论的经典教材；具体决策规则需结合工程成本）。（来源等级 C）</li><li>本库 <a href="/gaugegas/04-validation/01-bringup.html">硅后 Bring-up 与验证体系</a>、<a href="/gaugegas/04-validation/05-failure-analysis.html">失效分析与 Debug</a>、<a href="/gaugegas/04-validation/04-system-compat.html">系统与兼容性验证</a>、<a href="/gaugegas/01-chip-design/08-dft.html">可测性设计 DFT</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,36)])])}const h=a(n,[["render",d]]);export{c as __pageData,h as default};
