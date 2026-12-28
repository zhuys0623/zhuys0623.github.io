import{_ as a,o as e,c as n,a6 as C}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"ChemID 选型与失配评估：从 OCV 曲线匹配到 Ra 表与 Qmax 初始化的 Python Demo","description":"ChemID 不是电芯型号，而是电量计内部 OCV、Ra、Qmax 与温度模型的一组化学参数。本文讲 ChemID 的匹配依据、GPCCHEM 类工具的输入要求、失配时的误差形态，并用 Python Demo 比较候选 ChemID 的 OCV 拟合误差与低温/末端 SOC 偏移。","frontmatter":{"title":"ChemID 选型与失配评估：从 OCV 曲线匹配到 Ra 表与 Qmax 初始化的 Python Demo","description":"ChemID 不是电芯型号，而是电量计内部 OCV、Ra、Qmax 与温度模型的一组化学参数。本文讲 ChemID 的匹配依据、GPCCHEM 类工具的输入要求、失配时的误差形态，并用 Python Demo 比较候选 ChemID 的 OCV 拟合误差与低温/末端 SOC 偏移。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/05-application/13-chemid-matching.md","filePath":"gaugegas/05-application/13-chemid-matching.md","lastUpdated":1798321525000}'),o={name:"gaugegas/05-application/13-chemid-matching.md"};function m(i,t,r,d,h,s){return e(),n("div",null,[...t[0]||(t[0]=[C(`<header class="doc-head"><div class="eyebrow">GaugeGas · 05 应用与算法 · ChemID 选型与失配评估</div><h1>ChemID 选型与失配评估：从 OCV 曲线匹配到 Ra 表与 Qmax 初始化的 Python Demo</h1><p class="doc-lead"> 很多团队把 ChemID 当成“电芯型号”从下拉框里随手选一个，直到量产发现中段 SOC 总是偏几个百分点。ChemID 实际是一组化学参数：OCV 表、Ra 表、Qmax 初始化与温度修正都跟着它走。选错或匹配不准，Qmax 学得再勤也修不回来。本页讲 ChemID 的匹配依据、数据要求、失配误差形态，并用 Python Demo 比较四个候选的 OCV 误差与反向查表 SOC 偏差。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-APP-13</span><span class="chip">维度：应用与算法 · ChemID、OCV 匹配与参数初始化</span><span class="chip">对象：算法 / 电池包 / AE / 量产配置</span><span class="chip">主题：ChemID、OCV 失配、Ra 表、Qmax 初始化</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p> 在<a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>与<a href="/gaugegas/05-application/03-cedv.html">CEDV 补偿放电终止电压</a>中，我们讨论过 OCV、Ra 表与 Qmax 学习；在<a href="/gaugegas/05-application/04-ocv-soc.html">OCV-SOC 与查表建模</a>中，看过如何测一条自己的 OCV 曲线。本篇把视角放到量产配置：TI 的 Impedance Track 电量计用 ChemID 选择一组现成的化学参数，工程师要在“用数据库里的匹配项”与“做自定义 ChemID”之间取舍，并对失配误差负责。 </p><p> 本页面向算法、电池包、AE 与量产配置工程师。Demo 使用 4 条构造的 OCV 曲线与一个 5 Ah 的构造电芯，演示 RMSE、反向查表 SOC 误差与 Qmax 初始化偏差；它不是 TI GPCCHEM 工具的复刻，也不代表任何电芯或数据库的真实匹配结果。工具输入格式、评分方式与 ChemID 数据库以 TI 现行文档为准，必要时需按具体电量计型号核实。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> Demo 中候选 A 的 OCV RMSE 只有 1.7 mV，最大 SOC 误差 0.2 个百分点；候选 B 的 RMSE 10.1 mV，5% SOC 处误差 2.2 个百分点；候选 C 的平台右移 8% SOC，RMSE 39.4 mV，30% SOC 处误差 4.8 个百分点；候选 D 的 RMSE 29.9 mV，95% 处误差 4.3 个百分点。<strong>OCV RMSE 不能单独看</strong>：同样几十 mV，误差落在平台区还是陡峭区，SOC 偏差可以差出数倍。Qmax 初始值偏 4%（5.2 Ah 对 5.0 Ah），放 4 Ah 后就报 23.1% 而不是 20%，误差 3.1 个百分点。 </p></div><h2 id="chemid-是模型指纹-不是电芯型号" tabindex="-1">ChemID 是模型指纹，不是电芯型号 <a class="header-anchor" href="#chemid-是模型指纹-不是电芯型号" aria-label="Permalink to &quot;ChemID 是模型指纹，不是电芯型号&quot;">​</a></h2><p> 同一个“5 Ah 三元电芯”，不同正负极配方、电压窗口、温度特性、化成工艺，OCV 曲线与内阻曲线并不相同。ChemID 把一组与化学体系相关的模型参数打包：OCV-SOC 表、Ra 表（不同温度、SOC 与倍率下的阻抗）、Qmax 初始值、温度修正与电压范围等。电量计运行时的 OCV 锚定、Ra 补偿与 Qmax 学习都以这组参数为起点；选错 ChemID，等于用另一颗电芯的“性格”来解释当前电池的电压。 </p><p> ChemID 也不同于“电池规格书型号”。同一个电芯型号可能因电压范围或温度要求选不同 ChemID；同一 ChemID 也可能覆盖多个容量相近的同体系电芯。因此配置时要在三处保持一致：设计容量、终止电压与应用温度范围；否则即使 ChemID 相同，Qmax 初始化与 CEDV/IT 参数也可能与电芯不匹配。ChemID 的选择和 Qmax 学习是两件事：前者决定“起点与形状”，后者在循环中修正“容量大小”，两者都错时，症状会叠在一起。 </p><div class="table-wrap"><table class="data"><caption>表 1 · ChemID 携带的模型参数与失配症状（来源等级 B/C；具体字段按电量计型号与工具版本）</caption><thead><tr><th>模型项</th><th>失配时的表现</th><th>先查什么</th></tr></thead><tbody><tr><td>OCV-SOC 表</td><td>静置后 SOC 锚定偏差大，中段平台尤其明显</td><td>OCV 曲线、静置时间、充电/放电方向与滞回</td></tr><tr><td>Ra 表</td><td>脉冲或大倍率下 SOC 跳变，压降补偿不准</td><td>Ra 的温度/SOC/倍率覆盖，脉冲时长与极化</td></tr><tr><td>Qmax 初始化</td><td>首轮放电 SOC 线性偏，满充后校正但下次又偏</td><td>设计容量、ChemID 默认容量、Qmax 学习条件</td></tr><tr><td>温度修正</td><td>低温或高温 SOC 偏移，常温正常</td><td>温度表、NTC 位置、低温容量与内阻</td></tr><tr><td>电压范围 / 截止</td><td>末端 SOC 不到 0 或提前归零</td><td>充放电截止电压、CEDV 或 IT 的终止条件</td></tr></tbody></table></div><h2 id="匹配前先准备-数据、工况与样本" tabindex="-1">匹配前先准备：数据、工况与样本 <a class="header-anchor" href="#匹配前先准备-数据、工况与样本" aria-label="Permalink to &quot;匹配前先准备：数据、工况与样本&quot;">​</a></h2><p> ChemID 匹配不是“把规格书上的容量输进去”。以 TI 的 GPCCHEM 类流程为例，通常需要从电量计记录一组日志：电芯经过充分静置的 OCV 点、以及一段有代表性的放电（或充放电）曲线，包含时间、电压、电流、温度与累计容量；再用工具比对数据库并给出候选匹配。不同工具版本对采样间隔、静置时长、放电倍率、日志格式与数据量要求不同，提交前应逐项核对工具说明，而不是拿一段随手的循环日志。 </p><p> 样本与工况决定匹配的代表性。至少应覆盖多颗电芯、多个批次，并在应用会遇到的温度点重复；只在 25 ℃、0.2C 下匹配，可能错过低温 Ra 与高倍率极化差异。数据质量比数量重要：电压分辨率、电流零偏、温度传感器位置、静置是否真正稳定、充放电方向与滞回都会影响 OCV 形状。匹配前先画出“电压—SOC”“dOCV/dSOC”与“电压—时间”三张图，确认没有台阶、跳点、过放段与异常温升；坏数据喂进去，只会得到一个看起来很像的错 ChemID。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 匹配输入与数据检查清单（来源等级 B/C/D；具体格式与阈值按工具与产品定义）</caption><thead><tr><th>输入 / 检查</th><th>要求（示例）</th><th>常见错误</th></tr></thead><tbody><tr><td>静置 OCV 点</td><td>足够长的静置，电压变化趋稳；记录温度</td><td>刚充完就采样；把带载电压当 OCV</td></tr><tr><td>放电曲线</td><td>倍率覆盖常用/峰值工况，截止与规格一致</td><td>倍率过高；未放到底；电流零偏未校准</td></tr><tr><td>样本与批次</td><td>多颗、多批，覆盖应用温度</td><td>只测一颗“挑选过的”电芯</td></tr><tr><td>容量与设计值</td><td>与配置中的设计容量、终止电压一致</td><td>用标称容量代替实测；ChemID 容量不匹配</td></tr><tr><td>日志完整性</td><td>时间、电压、电流、温度、容量连续</td><td>缺段、丢点、时基错误、单位混用</td></tr><tr><td>充放电方向</td><td>分别处理充电与放电的滞回</td><td>把充放电 OCV 混成一条曲线</td></tr></tbody></table></div><h2 id="如何评估匹配-ocv-误差不等于-soc-误差" tabindex="-1">如何评估匹配：OCV 误差不等于 SOC 误差 <a class="header-anchor" href="#如何评估匹配-ocv-误差不等于-soc-误差" aria-label="Permalink to &quot;如何评估匹配：OCV 误差不等于 SOC 误差&quot;">​</a></h2><p> ChemID 的工具报告常给一个“匹配度”或 OCV 误差，但工程上要问的是：这个误差在反向查表后变成多少 SOC 误差？因为 <code>SOC = OCV<sup>−1</sup>(V)</code>，同样的电压偏差，在 <code>dOCV/dSOC</code> 大的区间只造成小 SOC 偏差，在平台区（斜率小）会被放大。Demo 中候选 C 的 RMSE 39.4 mV，在 30% SOC 处造成 4.8 个百分点误差；候选 B 的 RMSE 只有 10.1 mV，5% 处也有 2.2 个百分点误差。若只看平均 RMSE，很容易忽略平台、低端与末端的局部大误差。 </p><p> 评估至少要报四类指标：全区间 OCV RMSE、最大绝对 SOC 误差及其发生位置、低 SOC（如 5%/10%）与高 SOC（90%/95%）端点误差、以及各温度点/倍率下的误差。除此之外，还要把“容量类”与“阻抗类”失配分开验证：Qmax 初始化偏差在纯库仑计数下随放电线性放大；Ra 失配主要在脉冲与低温大倍率下出现；OCV 表失配在静置锚定后仍会留下偏差。三者症状不同，不能用“换 ChemID”一把抓。 </p><p> 匹配还要留出独立验证：用未参与匹配的电芯与工况，检查 20%/30%/50%/80% 静置点与 −10/25/45 ℃ 下的 SOC 误差；匹配集上的高吻合可能只是对这组曲线的过拟合。若候选之间的差异落在测量不确定度内，应优先选与设计容量、电压窗口、温度范围更一致、且经过更多现场验证的 ChemID。ChemID 也不是一劳永逸：高温老化后 OCV 平台可能漂移，应定期用返回样品复核匹配是否仍成立；需要更贴近真实电芯时，再评估自定义 ChemID 的测试成本、工具支持与后续维护。 </p><h2 id="可运行-demo-四个候选-chemid-的匹配与失配" tabindex="-1">可运行 Demo：四个候选 ChemID 的匹配与失配 <a class="header-anchor" href="#可运行-demo-四个候选-chemid-的匹配与失配" aria-label="Permalink to &quot;可运行 Demo：四个候选 ChemID 的匹配与失配&quot;">​</a></h2><p> 下面的脚本只依赖标准库：先定义一条“真实”OCV 曲线，再构造 4 条候选（接近、倾斜、平台右移、平台变陡），计算 OCV RMSE、把真实 OCV 反查到候选表得到的 SOC 误差，并展示 Qmax 初始值偏差在放 4 Ah 后的 SOC 偏差。它用数值反查模拟“用候选 ChemID 的 OCV 表解释真实电压”，不代表 GPCCHEM 的实际评分公式。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;ChemID 匹配 Demo（构造 OCV 曲线，非实测电芯）：
用 4 条候选 OCV 曲线与“真实”曲线比较：RMSE、把真实 OCV 反查到候选 SOC 表
得到的 SOC 误差，以及 Qmax 初始化偏差在纯库仑计数下的影响。
&quot;&quot;&quot;
import math


def sig(x):
    return 1.0 / (1.0 + math.exp(-x))


def ocv_true(s):
    return 3.00 + 0.85 * s + 0.25 * sig((s - 0.25) / 0.04) + 0.05 * sig((s - 0.78) / 0.05)


def ocv_a(s):
    return ocv_true(s) + 0.001 + 0.002 * math.sin(2 * math.pi * s)


def ocv_b(s):
    return ocv_true(s) + 0.020 - 0.030 * s


def ocv_c(s):
    return 3.00 + 0.85 * s + 0.25 * sig((s - 0.33) / 0.04) + 0.05 * sig((s - 0.78) / 0.05)


def ocv_d(s):
    return 3.00 + 0.88 * s + 0.20 * sig((s - 0.20) / 0.04) + 0.12 * sig((s - 0.80) / 0.05)


CANDS = [(&quot;A 平台与斜率接近&quot;, ocv_a), (&quot;B 整体倾斜 30 mV&quot;, ocv_b),
         (&quot;C 中段平台右移 8% SOC&quot;, ocv_c), (&quot;D 高 SOC 平台变陡&quot;, ocv_d)]


def invert(f, target):
    if target &lt;= f(0.0):
        return 0.0
    if target &gt;= f(1.0):
        return 1.0
    lo, hi = 0.0, 1.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if f(mid) &lt; target:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


points = [0.05, 0.10, 0.20, 0.30, 0.50, 0.70, 0.80, 0.90, 0.95]
grid = [i / 1000 for i in range(0, 1001)]
print(&quot;== 表 1 · 四条候选 OCV 曲线与真实曲线的匹配（构造 5 Ah 曲线，3.00~4.20 V） ==&quot;)
print(&quot;候选                     OCV RMSE(mV)   最大|SOC误差|(百分点)   50%处   10%处&quot;)
errs = {}
for label, f in CANDS:
    rmse = math.sqrt(sum((f(s) - ocv_true(s)) ** 2 for s in grid[::10]) / len(grid[::10])) * 1000
    es = [(s, (invert(f, ocv_true(s)) - s) * 100) for s in points]
    errs[label] = es
    worst = max(es, key=lambda x: abs(x[1]))
    e50 = dict(es)[0.5]
    e10 = dict(es)[0.1]
    print(f&quot;{label:&lt;22}{rmse:&gt;14.1f}{abs(worst[1]):&gt;22.1f}（@{worst[0] * 100:.0f}%）{e50:&gt;8.1f}{e10:&gt;8.1f}&quot;)

print(&quot;\\n== 表 2 · 候选 C（中段平台右移）在各 SOC 点反向查表得到的 SOC 误差（百分点） ==&quot;)
print(&quot;真实SOC(%)  &quot; + &quot; &quot;.join(f&quot;{s * 100:&gt;5.0f}&quot; for s in points))
print(&quot;SOC误差     &quot; + &quot; &quot;.join(f&quot;{e:&gt;+5.1f}&quot; for _, e in errs[&quot;C 中段平台右移 8% SOC&quot;]))
print(&quot;候选 C 的 OCV RMSE 为 39.4 mV，但平台区 dOCV/dSOC 小，反查后 SOC 误差被放大到近 5 个百分点。&quot;)

print(&quot;\\n== 表 3 · Qmax 初始化偏差（真实 5.0 Ah，已放 4.0 Ah，纯库仑计数） ==&quot;)
print(&quot;初始 Qmax(Ah)   报告 SOC(%)   真实 SOC(%)   SOC误差(百分点)&quot;)
for q in (4.80, 4.90, 5.00, 5.10, 5.20):
    rep = (1 - 4.0 / q) * 100
    print(f&quot;{q:&gt;13.2f}{rep:&gt;15.1f}{20.0:&gt;14.1f}{rep - 20.0:&gt;+17.1f}&quot;)
print(&quot;Qmax 初始化偏差会在一轮放电内线性放大；它需要靠满充/满放学习 Qmax 修正，不能靠反复换 ChemID 掩盖。&quot;)</code></pre><p> 保存为 <code>chemid_match.py</code> 后执行 <code>python chemid_match.py</code>，本机输出如下： </p><pre><code>== 表 1 · 四条候选 OCV 曲线与真实曲线的匹配（构造 5 Ah 曲线，3.00~4.20 V） ==
候选                     OCV RMSE(mV)   最大|SOC误差|(百分点)   50%处   10%处
A 平台与斜率接近                        1.7                   0.2（@10%）    -0.1    -0.2
B 整体倾斜 30 mV                    10.1                   2.2（@5%）    -0.6    -1.8
C 中段平台右移 8% SOC                 39.4                   4.8（@30%）     0.3     0.6
D 高 SOC 平台变陡                    29.9                   4.3（@95%）     3.9    -1.0

== 表 2 · 候选 C（中段平台右移）在各 SOC 点反向查表得到的 SOC 误差（百分点） ==
真实SOC(%)      5    10    20    30    50    70    80    90    95
SOC误差      +0.2  +0.6  +3.8  +4.8  +0.3  +0.0  +0.0  +0.0  +0.0
候选 C 的 OCV RMSE 为 39.4 mV，但平台区 dOCV/dSOC 小，反查后 SOC 误差被放大到近 5 个百分点。

== 表 3 · Qmax 初始化偏差（真实 5.0 Ah，已放 4.0 Ah，纯库仑计数） ==
初始 Qmax(Ah)   报告 SOC(%)   真实 SOC(%)   SOC误差(百分点)
         4.80           16.7          20.0             -3.3
         4.90           18.4          20.0             -1.6
         5.00           20.0          20.0             -0.0
         5.10           21.6          20.0             +1.6
         5.20           23.1          20.0             +3.1
Qmax 初始化偏差会在一轮放电内线性放大；它需要靠满充/满放学习 Qmax 修正，不能靠反复换 ChemID 掩盖。</code></pre><p><strong>先看表 1。</strong>候选 A 的 OCV RMSE 1.7 mV、最大 SOC 误差 0.2 个百分点，说明平台与斜率都接近；B 的 RMSE 10.1 mV，但 5% 处误差 2.2 个百分点，因为低端曲线整体倾斜；C 的平台右移 8% SOC，RMSE 39.4 mV，30% 处误差 4.8 个百分点；D 的高 SOC 平台变陡，RMSE 29.9 mV，95% 处误差 4.3 个百分点，50% 处也有 3.9 个百分点。可见“RMSE 小”不等于“各 SOC 点都准”，要结合最大误差与发生位置看。 </p><p><strong>表 2 把候选 C 的问题展开。</strong>真实 SOC 在 5%、10%、20%、30% 时，候选 C 反查出的 SOC 误差分别是 +0.2、+0.6、+3.8、+4.8 个百分点；到了 50% 反而只有 +0.3。原因是 C 的中段平台整体右移，在 20%～30% 这段斜率小、误差被放大；而在 50% 以上两条曲线重新靠拢。若验证只测 50% 与 80% 的静置点，很可能给 C 一个“通过”的结论，现场却在 20%～30% 出现明显偏差。 </p><p><strong>表 3 是另一类失配。</strong>Qmax 初始为 5.20 Ah（真实 5.0 Ah）时，放掉 4 Ah 后报告 23.1%、真实 20%，偏差 +3.1 个百分点；初始 4.80 Ah 时报告 16.7%，偏差 −3.3 个百分点。Qmax 会在后续满充/满放中学习修正，但首轮体验、低 SOC 保护与续航显示已经受影响；而 OCV 表错导致的偏差不会因为 Qmax 学习而消失。ChemID 选型与 Qmax 学习条件要一起验证，不能互相掩盖。 </p><h2 id="从匹配到量产-qmax-初始化、ra-表与再验证" tabindex="-1">从匹配到量产：Qmax 初始化、Ra 表与再验证 <a class="header-anchor" href="#从匹配到量产-qmax-初始化、ra-表与再验证" aria-label="Permalink to &quot;从匹配到量产：Qmax 初始化、Ra 表与再验证&quot;">​</a></h2><p> 匹配成功后，要确认“ChemID + 配置 + 电芯”三者一致：设计容量、终止电压、温度范围、充电策略、Qmax 初始值。首件验证至少包括：不同初始 SOC 下的静置锚定、完整充放电的 Qmax 学习、−10/25/45 ℃ 的 OCV 与 Ra 行为、以及脉冲负载下的 SOC 跳变。若发现首轮 SOC 线性偏，先查 Qmax 初始值与容量配置；若静置后仍偏，查 OCV 表；若只在脉冲时偏，查 Ra 表与温度补偿。 </p><p> 量产阶段要防止“换料不换 ChemID”：电芯换供应商、换配方、换电压窗口或换化成工艺后，必须重新采样 OCV、Ra 与容量，重新匹配或做自定义 ChemID，并走配置变更与再验证。自定义 ChemID 能更贴近真实电芯，但需要更完整的测试数据与工具支持，且升级维护成本更高；数据库 ChemID 省事，却可能因版本与电芯差异留下系统偏差。把 ChemID 编号、数据库版本、配置镜像、电芯批次与验证数据一起归档，才能在出现偏差时快速定位。 </p><h2 id="失配排查与失效反例" tabindex="-1">失配排查与失效反例 <a class="header-anchor" href="#失配排查与失效反例" aria-label="Permalink to &quot;失配排查与失效反例&quot;">​</a></h2><p><strong>现象：</strong>某 5 Ah 电池包量产后发现 SOC 在 25%～35% 区间偏高约 4 个百分点，静置后仍偏，Qmax 学习后容量显示正常；低温与大电流下问题不明显。<strong>根因：</strong>配置时按“同为 5 Ah 三元”选了 ChemID，但新电芯的中段平台比数据库曲线右移；OCV 反查在平台区把 30% 算成了约 35%。Qmax 学习只修正容量，不修正 OCV 形状；团队起初误以为算法参数问题，反复调 Qmax 与滤波，直到重新采集 OCV 曲线并比对候选才定位。 </p><p><strong>整改：</strong>重新采集多颗电芯的静置 OCV 与放电曲线，按工具流程重新匹配；若数据库无合适项，评估自定义 ChemID；在 20%/30%/50%/80% 的静置点增加回归验证；把 ChemID、数据库版本与电芯批次写入配置追溯；换料时触发再匹配。这个案例说明：ChemID 选型不是一次性配置动作，而是与电芯生命周期绑定的变更项。 </p><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先定义模型边界。</b>确认 ChemID 覆盖哪些参数（OCV、Ra、Qmax、温度、电压范围），与自家电量计型号和配置字段一一对应。</li><li><b>按工具要求采集数据。</b>足够静置的 OCV 点、代表性放电曲线、时间/电压/电流/温度/容量连续；多颗多批、覆盖应用温度。</li><li><b>检查数据质量再匹配。</b>画电压—SOC、dOCV/dSOC、电压—时间三张图；排除台阶、过放、异常温升、电流零偏与单位错误。</li><li><b>不只看 RMSE。</b>同时报告最大 SOC 误差及其位置、低/高端点误差、各温度与倍率下的误差；至少覆盖 20%/30%/50%/80% 静置点。</li><li><b>分开验证 OCV、Ra 与 Qmax。</b>静置锚定查 OCV 表，脉冲/低温查 Ra，首轮线性偏查 Qmax 初始化；不要让 Qmax 学习掩盖 OCV 失配。</li><li><b>换料即再验证。</b>电芯供应商、配方、电压窗口、化成工艺或容量变化后重新匹配/自定义 ChemID，并走配置变更与回归。</li><li><b>可追溯配置。</b>记录 ChemID 编号、数据库/工具版本、配置镜像、电芯批次与验证数据；失配时能回答“用了哪版参数”。</li></ol><div class="callout tip"><div class="callout-title">给配置工程师的一句话</div><p> 选 ChemID 时不要只问“容量对不对”，要问：OCV 平台位置、低端斜率、温度修正与 Ra 表是否都匹配？匹配报告里除了 RMSE，是否给过最大 SOC 误差和它发生的位置？ </p></div><p> 延伸阅读：<a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>、<a href="/gaugegas/05-application/03-cedv.html">CEDV 补偿放电终止电压</a>、<a href="/gaugegas/05-application/04-ocv-soc.html">OCV-SOC 与查表建模</a>、<a href="/gaugegas/04-validation/03-gauge-validation.html">计量算法验证</a>与<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 4 条 OCV 曲线、5 Ah 构造电芯、SOC 点、误差值与 Qmax 初始化场景均为构造算例（D 级），不代表任何电芯、ChemID 数据库或 TI 工具的真实结果；Demo 的反查与 RMSE 也不是 GPCCHEM 的评分定义。ChemID 名称、数据库版本、工具输入格式与匹配算法须以 TI 现行文档、工具说明及具体器件手册为准；OCV 测量与静置条件、温度范围与容量学习策略应按电芯规格确定。截至 2026-12 的公开资料如下。 </p><ol><li>Texas Instruments, <em>bq27Z561 1-Series Impedance Track Battery Fuel Gauge With Integrated Protector</em> 数据手册（ChemID、Qmax 初始化与电量计配置的具体字段以现行版本为准）。（来源等级 B；厂商文档）</li><li>Texas Instruments, <em>GPCCHEM: Chemistry ID Selection Tool</em> 及工具随附说明（ChemID 匹配的输入日志、输出报告与使用限制以 TI 现行工具页面与文档为准）。（来源等级 B；厂商工具文档）</li><li>Texas Instruments, Impedance Track 电量计算法公开应用文档（OCV 锚定、Ra 表与 Qmax 学习机制；具体文档编号与版本需在 ti.com 核实）。（来源等级 B；厂商文档）</li><li>Plett, G. L., <em>Battery Management Systems, Volume II: Equivalent-Circuit Methods</em>, Artech House, 2015（模型、参数辨识、OCV 与 SOC 估计的系统教材）。（来源等级 C）</li><li>IEC 61960-3:2017, <em>Secondary cells and batteries containing alkaline or other non-acid electrolytes — Secondary lithium cells and batteries for portable applications — Part 3: Prismatic and cylindrical lithium secondary cells and batteries made from them</em>（便携式锂电性能与容量测试的通用框架；版本以现行标准为准）。（来源等级 A；国际标准）</li><li>本库 <a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a>、<a href="/gaugegas/05-application/03-cedv.html">CEDV 补偿放电终止电压</a>、<a href="/gaugegas/05-application/04-ocv-soc.html">OCV-SOC 与查表建模</a>、<a href="/gaugegas/04-validation/03-gauge-validation.html">计量算法验证</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,37)])])}const O=a(o,[["render",m]]);export{c as __pageData,O as default};
