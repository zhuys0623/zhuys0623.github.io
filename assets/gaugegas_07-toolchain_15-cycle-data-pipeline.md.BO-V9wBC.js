import{_ as o,o as e,c as r,a6 as a}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"循环数据分析与可视化：从台架 CSV 到容量、库仑效率与直流内阻","description":"循环数据不是画一条折线就算分析。本文用一台 2.5 Ah 构造电芯的 10 个循环，讲清字段校验、重复行去重、998 mΩ 接触电阻异常剔除、放电容量/库仑效率/DCIR 的定义与算法，并用可运行 Python 输出指标、线性斜率与 ASCII 趋势图。","frontmatter":{"title":"循环数据分析与可视化：从台架 CSV 到容量、库仑效率与直流内阻","description":"循环数据不是画一条折线就算分析。本文用一台 2.5 Ah 构造电芯的 10 个循环，讲清字段校验、重复行去重、998 mΩ 接触电阻异常剔除、放电容量/库仑效率/DCIR 的定义与算法，并用可运行 Python 输出指标、线性斜率与 ASCII 趋势图。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/07-toolchain/15-cycle-data-pipeline.md","filePath":"gaugegas/07-toolchain/15-cycle-data-pipeline.md","lastUpdated":1798321525000}'),n={name:"gaugegas/07-toolchain/15-cycle-data-pipeline.md"};function i(s,t,l,d,c,u){return e(),r("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">GaugeGas · 07 工具链 · 循环数据管道</div><h1>循环数据分析与可视化：从台架 CSV 到容量、库仑效率与直流内阻</h1><p class="doc-lead">老化实验的原始数据通常是一堆按时间采样的 CSV：电流、电压、温度、容量与循环编号混在一起。把它交给折线图之前，先要回答一串更基础的问题：单位对不对、有没有重复行、有没有接触电阻造成的越界值、容量用哪段电流积分、DCIR 在什么条件下测。本页用可复跑的 Python 把一台构造电芯的 10 个循环从原始 CSV 走到摘要指标与趋势图，并划清“能描述”与“不能外推”的边界。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-LAB-15</span><span class="chip">维度：工具链与实验室 · 循环数据、清洗与可视化</span><span class="chip">适用：算法 / 测试 / 实验室 / 质量</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p>一个常见的误读是：循环数据只要看“容量掉了多少”和“内阻涨了多少”。实际上，同一份原始数据换一种清洗方式、换一个 DCIR 脉冲时长、或者把静置段算进放电容量，就能得到明显不同的结论。更危险的是，用 10 个循环拟合出的直线去许愿“还能用 500 个循环”。本页不讨论 SOH 模型与寿命预测，而是把数据管道这一段做扎实：从原始 CSV 到可信的循环指标，再到不误导人的图。</p><p>文中的电芯、循环数、容量、DCIR 与异常行均为构造示例（D 级），不对应任何真实电芯、测试台或厂商数据；DCIR 的定义与测试条件必须由项目、电芯规格与客户要求确定，并与数据采集方案保持一致。与老化建模相关的预测方法可见<a href="/gaugegas/05-application/11-soh-life-prediction.html">SOH 寿命预测</a>，本页只处理“数据是否可信、指标怎么算”。</p><div class="callout key"><div class="callout-title">先给结论</div><p>循环数据管道分四步：<strong>校验</strong>（字段、单位、顺序、范围）、<strong>清洗</strong>（重复、越界、缺失，保留原始行与原因）、<strong>计算</strong>（容量、CE、DCIR、保持率）、<strong>呈现</strong>（图、表、脚注条件）。清洗不能静默删除，DCIR 不能换条件比较，趋势不能越过数据区间外推。图的意义是暴露问题，不是把问题抹平。</p></div><h2 id="为什么循环数据先清洗再画图" tabindex="-1">为什么循环数据先清洗再画图 <a class="header-anchor" href="#为什么循环数据先清洗再画图" aria-label="Permalink to &quot;为什么循环数据先清洗再画图&quot;">​</a></h2><p>台架数据常见三类脏点。第一类是<strong>重复</strong>：采集脚本重连、任务重试或导出合并，都会让同一循环出现两行；如果直接按行平均，重复的循环权重被放大。第二类是<strong>越界</strong>：测试夹具接触电阻、线缆松动、量程切换失败，会让单次 DCIR 从几十毫欧跳到几百甚至上千毫欧；这不是电芯老化，而是测量异常。第三类是<strong>缺口</strong>：温箱开门、通信掉线或采样跳过，导致时间序列缺段；若还用梯形积分跨过缺口，容量会被错误计入或被忽略。</p><p>清洗的原则是“<strong>可追溯</strong>”。每一行被删除或改写的记录都要写清原因、原始值、处理方式与处理人；能保留原始值就不要覆盖原文件。异常值可以先标记，再决定用于哪些指标：例如某循环的 DCIR 越界，不应进入内阻均值与斜率，但该循环的容量若仍符合范围，可以保留在容量序列中。把“整行删除”当默认动作，会损失可用信息；把异常留给平均值，则会污染全部结论。</p><h2 id="一列数据要经过哪些检查" tabindex="-1">一列数据要经过哪些检查 <a class="header-anchor" href="#一列数据要经过哪些检查" aria-label="Permalink to &quot;一列数据要经过哪些检查&quot;">​</a></h2><p>建议把检查分成“结构”与“数值”两层。结构层确认列名、单位、循环编号唯一且单调、采样时间可解析；数值层确认容量、电压、温度、DCIR 落在物理与设备量程内，并检查 CE 是否出现大于 100% 这类反常识结果。下面的表 1 是本页 Demo 采用的最小规则集。</p><div class="table-wrap"><table class="data"><caption>表 1 · 循环数据的清洗规则：检查什么、异常怎么处理、Demo 中的结果（来源等级 D；规则按项目调整）</caption><thead><tr><th style="width:16%;">检查</th><th style="width:28%;">规则示例</th><th style="width:28%;">处理</th><th>Demo 结果</th></tr></thead><tbody><tr><td>结构</td><td>必需列齐全；cycle 为整数且唯一；容量与 DCIR 可解析</td><td>缺列或不可解析则停止；重复 cycle 保留首行并登记</td><td>删除重复 cycle 6 一行</td></tr><tr><td>容量范围</td><td>0 至 10 Ah；必须大于 0</td><td>标记越界；不参与统计</td><td>全部在范围内</td></tr><tr><td>DCIR 范围</td><td>0 至 500 mΩ；或按基线中位数设稳健门限</td><td>越界字段置空并记录；不进入均值与斜率</td><td>cycle 8 的 998 mΩ 被剔除</td></tr><tr><td>温度与电压</td><td>−20 至 60 ℃；电压在电芯规格范围内</td><td>超范围则检查传感器与工况，必要时剔除整循环</td><td>25.0 至 25.6 ℃，正常</td></tr><tr><td>一致性</td><td>库仑效率应接近 100%；出现大于 100% 先检查充放电分段</td><td>不直接删除；回溯原始电流与截断条件</td><td>CE 97.40% 至 99.13%</td></tr></tbody></table></div><p>范围门限不要拍脑袋。0 至 500 mΩ 只是本页构造数据的合理量级；真实项目应从同批电芯、同夹具与同温度的历史分布确定门限，并优先采用中位数与 MAD 这类稳健统计，而不是均值加减标准差。更稳妥的做法是同时保留“物理越界”和“统计离群”两种标记：前者直接置空，后者交由工程师结合原始波形判断。</p><h2 id="指标定义-容量、库仑效率与直流内阻" tabindex="-1">指标定义：容量、库仑效率与直流内阻 <a class="header-anchor" href="#指标定义-容量、库仑效率与直流内阻" aria-label="Permalink to &quot;指标定义：容量、库仑效率与直流内阻&quot;">​</a></h2><p>三个最常用的循环指标各有口径。<strong>放电容量</strong>通常由放电段电流对时间积分得到，也可由测试仪直接给出；关键在截断电压、倍率、温度与静置是否一致，以及是否把静置段或充电段误算进去。<strong>库仑效率</strong>是同一循环放电容量与充电容量之比；在锂电中常接近 100%，但会随倍率、温度与老化变化，它反映的是可逆电荷的损失，不等同于能量效率。<strong>直流内阻 DCIR</strong> 用脉冲前后的电压差除以电流阶跃得到；结果强烈依赖脉冲时长、SOC、温度、静置时间与采样率，因此必须把测试条件写进指标名。</p><div class="table-wrap"><table class="data"><caption>表 2 · 指标定义与使用边界：Demo 中的数值来自后文脚本（来源等级 C/D）</caption><thead><tr><th style="width:17%;">指标</th><th style="width:30%;">定义 / 计算</th><th style="width:25%;">用途</th><th>注意</th></tr></thead><tbody><tr><td>放电容量 Qdis</td><td>放电段电流积分；Demo 读取每循环放电 Ah</td><td>容量保持率、衰减斜率</td><td>倍率、温度、截止电压必须一致</td></tr><tr><td>库仑效率 CE</td><td>Qdis / Qcharge × 100%</td><td>检查充放电分段与可逆损失</td><td>不是能量效率；异常先查分段与截断</td></tr><tr><td>直流内阻 DCIR</td><td>规定脉冲时长内的 ΔV / ΔI；Demo 为每循环一个数值</td><td>内阻增长、趋势与异常发现</td><td>脉冲、SOC、温度、静置条件必须固定</td></tr><tr><td>容量保持率</td><td>第 n 循环 Qdis / 第 1 循环 Qdis × 100%</td><td>同批对比、老化描述</td><td>不是寿命承诺；不能跨条件比较</td></tr><tr><td>线性斜率</td><td>最小二乘拟合 Qdis 或 DCIR 对 cycle 的斜率</td><td>描述数据区间内的变化速率</td><td>不做 EOL 外推；需更多循环与模型</td></tr></tbody></table></div><h2 id="可运行-demo-去重、剔除越界、算指标与趋势" tabindex="-1">可运行 Demo：去重、剔除越界、算指标与趋势 <a class="header-anchor" href="#可运行-demo-去重、剔除越界、算指标与趋势" aria-label="Permalink to &quot;可运行 Demo：去重、剔除越界、算指标与趋势&quot;">​</a></h2><p>下面脚本读取 11 行构造 CSV：其中 cycle 6 重复一次，cycle 8 的 DCIR 为 998 mΩ（模拟接触电阻异常）。脚本去重、标记越界、仅从 DCIR 统计中剔除异常，再计算容量保持率、CE、DCIR 变化率、最小二乘斜率，并输出逐循环表与容量相对值条形图。全部只用 Python 标准库。</p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;循环数据管道：去重、越界剔除、容量/库仑效率/DCIR 与线性斜率。构造数据。&quot;&quot;&quot;
import csv, io, statistics, sys
sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
TEXT = &quot;&quot;&quot;cycle,charge_Ah,discharge_Ah,dcir_mohm,min_V,max_V,temp_C
1,2.520,2.498,58.0,3.00,4.20,25.0
2,2.512,2.489,59.5,3.00,4.20,25.1
3,2.505,2.480,61.0,3.00,4.20,25.2
4,2.500,2.466,62.8,3.00,4.20,25.2
5,2.494,2.455,64.1,3.00,4.20,25.3
6,2.487,2.443,66.0,3.00,4.20,25.4
6,2.487,2.443,66.0,3.00,4.20,25.4
7,2.480,2.431,67.4,3.00,4.20,25.4
8,2.473,2.419,998.0,3.00,4.20,25.5
9,2.467,2.408,70.6,3.00,4.20,25.6
10,2.461,2.397,72.4,3.00,4.20,25.6&quot;&quot;&quot;
raw = list(csv.DictReader(io.StringIO(TEXT)))
rows, seen, dups, oob = [], set(), 0, []
for r in raw:
    c = int(r[&quot;cycle&quot;])
    if c in seen:
        dups += 1
        continue
    seen.add(c)
    row = {&quot;cycle&quot;: c, &quot;charge&quot;: float(r[&quot;charge_Ah&quot;]), &quot;discharge&quot;: float(r[&quot;discharge_Ah&quot;]), &quot;dcir&quot;: float(r[&quot;dcir_mohm&quot;]), &quot;temp&quot;: float(r[&quot;temp_C&quot;])}
    if not (0 &lt; row[&quot;discharge&quot;] &lt; 10 and 0 &lt; row[&quot;dcir&quot;] &lt; 500 and -20 &lt;= row[&quot;temp&quot;] &lt;= 60):
        oob.append(row)
        row[&quot;dcir&quot;] = None if not (0 &lt; row[&quot;dcir&quot;] &lt; 500) else row[&quot;dcir&quot;]
    else:
        row[&quot;dcir&quot;] = row[&quot;dcir&quot;] if 0 &lt; row[&quot;dcir&quot;] &lt; 500 else None
    rows.append(row)
for r in rows:
    r[&quot;ce&quot;] = r[&quot;discharge&quot;] / r[&quot;charge&quot;] * 100
def slope(xs, ys):
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    cov = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    var = sum((x - mx) ** 2 for x in xs)
    return cov / var
xs = [r[&quot;cycle&quot;] for r in rows]
q_slope = slope(xs, [r[&quot;discharge&quot;] * 1000 for r in rows])
d_rows = [r for r in rows if r[&quot;dcir&quot;] is not None]
d_slope = slope([r[&quot;cycle&quot;] for r in d_rows], [r[&quot;dcir&quot;] for r in d_rows])
q0, q1 = rows[0][&quot;discharge&quot;], rows[-1][&quot;discharge&quot;]
d0, d1 = d_rows[0][&quot;dcir&quot;], d_rows[-1][&quot;dcir&quot;]
print(&quot;== 循环数据管道（构造电芯，设计容量 2.5 Ah）==&quot;)
print(f&quot;读入 {len(raw)} 行；删除重复 cycle={sorted(c for c in seen if sum(1 for r in raw if int(r[&#39;cycle&#39;]) == c) &gt; 1)[0]} 共 {dups} 行；越界 {len(oob)} 行（cycle={&#39;,&#39;.join(str(r[&#39;cycle&#39;]) for r in oob)} 的 DCIR 剔除）&quot;)
print(f&quot;保留 {len(rows)} 个循环；DCIR 有效 {len(d_rows)} 个&quot;)
print(&quot;== 循环摘要 ==&quot;)
print(f&quot;放电容量 {q0 * 1000:.0f} -&gt; {q1 * 1000:.0f} mAh（保留 {q1 / q0 * 100:.2f}%）；斜率 {q_slope:+.1f} mAh/cycle&quot;)
print(f&quot;充电容量 {rows[0][&#39;charge&#39;] * 1000:.0f} -&gt; {rows[-1][&#39;charge&#39;] * 1000:.0f} mAh；CE 均值 {statistics.mean(r[&#39;ce&#39;] for r in rows):.2f}%（首 {rows[0][&#39;ce&#39;]:.2f}%，末 {rows[-1][&#39;ce&#39;]:.2f}%）&quot;)
print(f&quot;DCIR {d0:.1f} -&gt; {d1:.1f} mΩ（{((d1 - d0) / d0) * 100:+.1f}%）；斜率 {d_slope:+.2f} mΩ/cycle&quot;)
print(&quot;== 逐循环 ==&quot;)
print(&quot;cycle  Qdis/mAh  CE/%    DCIR/mΩ&quot;)
for r in rows:
    d = f&quot;{r[&#39;dcir&#39;]:6.1f}&quot; if r[&quot;dcir&quot;] is not None else &quot;   -- &quot;
    print(f&quot;{r[&#39;cycle&#39;]:&gt;4}   {r[&#39;discharge&#39;] * 1000:7.0f}  {r[&#39;ce&#39;]:6.2f}  {d}&quot;)
print(&quot;== 放电容量相对值（cycle 1 = 100%）==&quot;)
for r in rows:
    pct = r[&quot;discharge&quot;] / q0 * 100
    bar = &quot;#&quot; * round(pct / 5)
    print(f&quot;{r[&#39;cycle&#39;]:&gt;3} {pct:6.2f}% {bar}&quot;)</code></pre><p>本机 Python 3.12 的输出（保留原样）：</p><pre><code>== 循环数据管道（构造电芯，设计容量 2.5 Ah）==
读入 11 行；删除重复 cycle=6 共 1 行；越界 1 行（cycle=8 的 DCIR 剔除）
保留 10 个循环；DCIR 有效 9 个
== 循环摘要 ==
放电容量 2498 -&gt; 2397 mAh（保留 95.96%）；斜率 -11.5 mAh/cycle
充电容量 2520 -&gt; 2461 mAh；CE 均值 98.34%（首 99.13%，末 97.40%）
DCIR 58.0 -&gt; 72.4 mΩ（+24.8%）；斜率 +1.60 mΩ/cycle
== 逐循环 ==
cycle  Qdis/mAh  CE/%    DCIR/mΩ
   1      2498   99.13    58.0
   2      2489   99.08    59.5
   3      2480   99.00    61.0
   4      2466   98.64    62.8
   5      2455   98.44    64.1
   6      2443   98.23    66.0
   7      2431   98.02    67.4
   8      2419   97.82     -- 
   9      2408   97.61    70.6
  10      2397   97.40    72.4
== 放电容量相对值（cycle 1 = 100%）==
  1 100.00% ####################
  2  99.64% ####################
  3  99.28% ####################
  4  98.72% ####################
  5  98.28% ####################
  6  97.80% ####################
  7  97.32% ###################
  8  96.84% ###################
  9  96.40% ###################
 10  95.96% ###################</code></pre><h2 id="读图-10-个循环能说明什么、不能说明什么" tabindex="-1">读图：10 个循环能说明什么、不能说明什么 <a class="header-anchor" href="#读图-10-个循环能说明什么、不能说明什么" aria-label="Permalink to &quot;读图：10 个循环能说明什么、不能说明什么&quot;">​</a></h2><p>另外，库仑效率与能量效率不是一回事：前者是 Ah 之比，后者是 Wh 之比，会受电压平台影响；报告写“效率 98%”时必须注明是哪种。DCIR 若由 ΔV/ΔI 得到，还要确认脉冲前静置与采样时刻，避免把极化与欧姆压降混在一起；同一循环内多次脉冲也应取相同 SOC 点，否则趋势会被测试点漂移污染。</p><p>输出给出的描述是：放电容量从 2498 mAh 降到 2397 mAh，保留 95.96%，线性斜率 −11.5 mAh/cycle；库仑效率均值 98.34%，从 99.13% 降到 97.40%；DCIR 从 58.0 mΩ 升到 72.4 mΩ，增加 24.8%，斜率 +1.60 mΩ/cycle。这里能说的是“在这 10 个循环、这一测试条件下，容量在下降、内阻在上升、库仑效率在下降”。不能说的是“电芯寿命还有多少循环”。把容量斜率硬外推到 80% 保持率，会得到约 44 个循环的荒谬结论——这只是直线拟合的产物，不是电化学规律。</p><p>还要留意异常剔除带来的口径变化：cycle 8 的容量仍保留在容量序列中，但其 DCIR 不参与内阻统计；因此内阻斜率只代表 9 个有效点。报告里要写明“DCIR 有效点 9 个、剔除 cycle 8（998 mΩ）”而不是只给一个漂亮斜率。同样，CE 均值 98.34% 是否正常，要对照电芯规格与同类实验，而不是拿一个通用阈值判断。图的价值在于让读者看到容量条形逐格缩短、DCIR 表格里出现“--”，知道数据的边界。</p><h2 id="jupyter-与可复现报告-探索和门禁分开" tabindex="-1">Jupyter 与可复现报告：探索和门禁分开 <a class="header-anchor" href="#jupyter-与可复现报告-探索和门禁分开" aria-label="Permalink to &quot;Jupyter 与可复现报告：探索和门禁分开&quot;">​</a></h2><p>Jupyter 很适合做探索：把原始 CSV 读入、画图、临时改门限、对比两批电芯；但 notebook 的隐藏状态也容易制造不可复现的结论——先跑了哪格、覆盖了哪个变量、用的是旧数据还是新数据，读者很难判断。较稳妥的分工是：<strong>探索在 notebook，门禁在脚本</strong>。notebook 只调用仓库里已版本化的函数；脚本负责读取原始文件、清洗、计算、输出 JSON/CSV 报告与退出码；两者共用同一套指标函数，避免“图里的数和报告里的数不一样”。</p><p>可复现报告至少记录：原始文件名与 SHA-256、清洗前后的行数、剔除记录及原因、指标定义与脉冲条件、软件与依赖版本、运行时间；如果使用 notebook，还需固定随机种子、把参数集中在首格、在导出前重启内核并按顺序执行。可视化方面，本页用不依赖第三方库的 ASCII 条形图保证任何环境可复跑；在安装了绘图库的 Jupyter 里，可以用同一份清洗后的数据绘制容量、CE、DCIR 三张小图，但图上应标注测试条件与有效点数，避免把 9 个 DCIR 点画成 10 个。本页未在本机启动 Jupyter；Demo 以脚本方式实际运行。</p><h2 id="失效反例-一个接触电阻异常-把-dcir-均值放大到-2-4-倍" tabindex="-1">失效反例：一个接触电阻异常，把 DCIR 均值放大到 2.4 倍 <a class="header-anchor" href="#失效反例-一个接触电阻异常-把-dcir-均值放大到-2-4-倍" aria-label="Permalink to &quot;失效反例：一个接触电阻异常，把 DCIR 均值放大到 2.4 倍&quot;">​</a></h2><p><strong>现象：</strong>某构造项目直接对 10 个循环的 DCIR 求平均，得到 158.1 mΩ，比基线 58 mΩ 高了近两倍；若把重复的 cycle 6 也计入 11 行，均值变成 149.7 mΩ。团队据此判断电芯老化异常，准备把充电倍率下调一档。复查原始日志发现，cycle 8 的 998 mΩ 只出现在一次脉冲中，同循环的静置电压与温度正常，夹具触点有氧化痕迹；剔除该点后均值为 64.6 mΩ，趋势与容量衰减一致。<strong>根因：</strong>没有范围检查与异常标记，直接拿全量数据求均值；重复行没有去重；报告也没写 DCIR 的有效点数。<strong>验证：</strong>对比清洗前后均值与逐循环表，重复脉冲的电流/电压波形，定位接触电阻；清洁夹具后重测，cycle 8 回到约 68 mΩ。<strong>对策：</strong>原始数据只追加不改写；清洗规则与剔除清单进报告；DCIR 以逐循环表和稳健统计为主，均值只作辅助；异常值先查夹具与量程，再判断电芯。案例为构造，但“把接触电阻当老化”是循环测试里最常见的误判之一。</p><div class="callout warn"><div class="callout-title">四个不要</div><ul><li><strong>不要静默删行。</strong>任何删除、置空与改值都要记录原因；原始 CSV 只读保存。</li><li><strong>不要混条件比较 DCIR。</strong>脉冲时长、SOC、温度或静置不同，数值不可直接放在同一张图。</li><li><strong>不要用 10 个循环外推寿命。</strong>线性趋势只能描述当前区间，EOL 预测需要模型、更多数据与验证。</li><li><strong>不要让图代替数据表。</strong>图要配有效点数、清洗记录与测试条件，否则会给人过度肯定的印象。</li></ul></div><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先定字段与单位表。</b>循环号、充/放电容量、DCIR、温度、电压与截断条件；单位与采样率写进数据字典。</li><li><b>原始文件只读。</b>每次导入记录文件名、哈希、行数与导出时间；清洗结果另存，保留行级追溯。</li><li><b>先结构后数值。</b>去重、排序、范围与一致性检查分步执行；异常先标记，再决定用于哪些指标。</li><li><b>指标带条件。</b>放电容量与 CE 写清倍率/温度/截止电压；DCIR 写清脉冲时长、SOC、静置时间与采样率。</li><li><b>用稳健统计与逐点表。</b>均值、中位数、MAD 与逐循环表并列；报告有效点数与剔除清单。</li><li><b>趋势只描述区间。</b>报告拟合斜率时同时写出循环范围；不做 EOL 外推，预测交给独立模型与验证。</li><li><b>探索与门禁分开。</b>notebook 调用版本化函数；脚本生成 JSON/CSV 报告与退出码；两者共用同一套清洗和指标。</li><li><b>复核异常根因。</b>DCIR 或容量跳变先查夹具、线缆、量程、温度与采样；确认是测量问题再修正数据。</li></ol><div class="callout tip"><div class="callout-title">给算法与测试工程师的一句话</div><p>循环数据里最有价值的往往不是那条趋势线，而是被剔除的点和被标注的缺口；把它们讲清楚，后面的 SOH 模型才不会建立在幻觉上。</p></div><p>继续深入：老化特征与寿命预测见<a href="/gaugegas/05-application/11-soh-life-prediction.html">SOH 寿命预测</a>；数据如何进报告见<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a>；算法仿真见<a href="/gaugegas/07-toolchain/11-algo-lab.html">算法 Lab</a>；Demo 回归见<a href="/gaugegas/07-toolchain/12-regression-harness.html">多语言 Demo 回归框架</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页的 2.5 Ah 电芯、10 个循环、容量、CE、DCIR、998 mΩ 异常、均值与斜率均为构造示例（D 级），不代表任何真实电芯的老化行为或测试标准。DCIR 的脉冲时长、SOC、温度与计算窗口没有唯一通用定义，必须按电芯规格、客户要求与测试方案确定；本页的容量与 CE 算法只演示数据管道，不构成寿命预测或规格判定。截至 2026-12 的公开资料如下。</p><ol><li>IEC, <em>IEC 61960-3:2017 — Secondary cells and batteries containing alkaline or other non-acid electrolytes — Secondary lithium cells and batteries for portable applications — Part 3: Prismatic and cylindrical lithium secondary cells and batteries made from them</em>（便携锂电性能与标称相关；容量与循环的测试条件以标准原文为准）。（来源等级 A；国际标准）</li><li>Plett, G. L., <em>Battery Management Systems, Volume II: Equivalent-Circuit Methods</em>, Artech House, 2015（等效电路、内阻与老化建模的工程参考；用于理解 DCIR 的条件依赖）。（来源等级 C；专业著作）</li><li>NIST/SEMATECH, <em>e-Handbook of Statistical Methods</em>（异常值、稳健统计与回归诊断的公开参考；具体方法以章节为准）。（来源等级 B；政府技术手册）</li><li>NASA Ames Prognostics Center of Excellence, <em>Li-ion Battery Data Set</em>（公开的锂电循环老化数据集；用于对照循环数据组织方式，具体数据与条款以 NASA 页面为准）。（来源等级 B；公开数据集）</li><li>Python Software Foundation, <em>Python 3 Documentation: csv, statistics, io</em>（本页 Demo 使用的标准库；版本以 Python 官方文档为准）。（来源等级 A；官方文档）</li><li>Project Jupyter, <em>Jupyter Documentation</em>（notebook 使用、执行与导出；关于可复现执行的实践以现行文档与工具为准）。（来源等级 B；开源项目文档）</li><li>Texas Instruments, <em>Impedance Track 电量计算法相关应用报告与器件 TRM</em>（用于理解电量计侧 Ra、Qmax 与内阻参数的含义；具体器件以现行文档为准）。（来源等级 B；厂商文档）</li><li>本库 <a href="/gaugegas/05-application/11-soh-life-prediction.html">SOH 寿命预测</a>、<a href="/gaugegas/07-toolchain/11-algo-lab.html">算法 Lab：SOC 仿真、Ra/Qmax 与定点化</a>、<a href="/gaugegas/04-validation/06-data-report.html">数据管理与验证报告</a> 与 <a href="/gaugegas/07-toolchain/12-regression-harness.html">多语言 Demo 回归框架</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,36)])])}const q=o(n,[["render",i]]);export{p as __pageData,q as default};
