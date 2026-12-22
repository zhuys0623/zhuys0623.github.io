import{_ as d,o as a,c as s,a6 as n}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"算法 Lab：SOC 仿真、Ra/Qmax 与定点化","description":"电量计算法工程师的验证方法：用 Python 跑通库仑积分、OCV 锚定与 Ra/Qmax 学习，用 Q15 定点复算 SOC 迭代，附可运行的 it_sim.py 与 fixed_point.c，含算法对比、学习拒绝条件与常见错误排查。","frontmatter":{"title":"算法 Lab：SOC 仿真、Ra/Qmax 与定点化","description":"电量计算法工程师的验证方法：用 Python 跑通库仑积分、OCV 锚定与 Ra/Qmax 学习，用 Q15 定点复算 SOC 迭代，附可运行的 it_sim.py 与 fixed_point.c，含算法对比、学习拒绝条件与常见错误排查。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/07-toolchain/11-algo-lab.md","filePath":"gaugegas/07-toolchain/11-algo-lab.md","lastUpdated":1797933834000}'),e={name:"gaugegas/07-toolchain/11-algo-lab.md"};function o(i,t,l,c,r,h){return a(),s("div",null,[...t[0]||(t[0]=[n(`<div class="gg-doc"><header class="doc-head"><div class="eyebrow">GaugeGas · 07 工具·语言·Demo 实验室 · 算法 Lab：SOC 仿真、Ra/Qmax 与定点化</div><h1>算法 Lab：SOC 仿真、Ra/Qmax 与定点化</h1><p class="doc-lead"> 电量计算法工程师的工作对象不是电路，也不是寄存器，而是<strong>误差</strong>：电芯厂给一条 OCV-SOC 曲线，AFE 给采样精度，固件给运行周期，算法要把这几样拼成一个能在全温度、全工况下稳定输出的 SOC。 本页用两个本机可跑的 demo 走一遍这条链路：先用 Python 搭 IT 追踪仿真台架，看库仑漂移、OCV 锚定与 Ra/Qmax 学习如何互相校正；再把同一套逻辑写成 Q15 定点，量一量量化和溢出到底吃掉多少精度。 学完你应该能自己写一个「参数包回归脚本」，并且看懂输出表里每一个数字是怎么来的。 </p><div class="doc-meta"><span class="tag">07 · 工具·语言·Demo 实验室</span><span class="tag amber">岗位：算法工程师</span><span class="tag plain">前置：<a href="/gaugegas/07-toolchain/01-toolchain-map.html">工具链全景</a>、<a href="/gaugegas/05-application/04-ocv-soc.html">OCV 与 SOC</a></span><span class="tag plain">Demo：<a href="/gaugegas/demos/algo/it_sim.py">it_sim.py</a> · <a href="/gaugegas/demos/algo/fixed_point.c">fixed_point.c</a></span><span class="tag plain">来源：GaugeGas v1.2 · 工程整理</span></div></header><div class="callout key"><span class="callout-title">一句话结论</span> SOC 精度不是「算」出来的，是「验证」出来的：<strong>库仑积分决定小时级的短期行为，OCV 锚定决定天级的长期行为，Ra/Qmax 学习决定老化与温变后的长期行为</strong>。 三者缺一个，误差就会在某个特定工况下暴露；而验证的意义，就是在量产之前把这个「特定工况」找出来，并给出可复现的失败样本。 </div><div class="callout warn"><span class="callout-title">数值口径</span> 本页出现的曲线形状、门限、误差量级，一部分来自本机合成模型，一部分是公开工程实践中的典型值，用于建立直觉与做误差预算。 真实项目必须以电芯厂的标定数据、AFE 的 datasheet、固件对应版本的 TRM 与数据闪存参数为准；不要拿本页的具体数字直接当验收标准。 </div><h2 id="岗位画像-算法工程师每天在做什么" tabindex="-1">岗位画像：算法工程师每天在做什么 <a class="header-anchor" href="#岗位画像-算法工程师每天在做什么" aria-label="Permalink to &quot;岗位画像：算法工程师每天在做什么&quot;">​</a></h2><p> 电量计算法工程师（Algorithm Engineer）夹在电芯、AFE、固件与 AE 之间：电芯厂提供物理特性，AFE 提供可观测的电压电流温度，固件提供 CPU 周期与 Flash 空间， 而客户只关心一件事——<strong>屏幕上的百分比准不准</strong>。这个岗位的日常，就是把这四方约束翻译成一组可计算、可验证、可维护的参数与状态机。 </p><div class="deflist"><dt>上游输入</dt><dd>电芯厂的 OCV-SOC 标定表（多温度、充放电两个方向）、Ra(SOC, T) 内阻矩阵、Qmax 与老化数据；AFE 的采样噪声、增益/失调误差、采样周期；真实工况日志（放电曲线、静置窗口、充电策略）；上一版参数包与它的失败案例。</dd><dt>下游交付</dt><dd>参数包（OCV 表、Ra 表、Qmax 初值、学习门限、滤波系数、NVM 布局）；固件可移植的算法说明（定点格式、状态迁移、异常保护）；验证报告（RMSE、最大误差、P95、收敛时间、坏样本清单）；给 AE 的现场排查手册。</dd><dt>三个核心动作</dt><dd>建模——把电芯变成一组可计算的状态方程；验证——用日志与合成工况回放，量化每一种误差源的贡献；收敛调参——调整学习窗口、滤波系数与拒绝条件，并且每一轮都要有数字证明变好了还是变坏了。</dd><dt>一个常见的误解</dt><dd>外人以为算法工程师的工作是「把公式写进芯片」。实际上大部分时间在跟数据较劲：标定表里平台区的一个拐点、日志里一段只有 90 s 的静置、采样链路 1 mV 的偏置，都会让同一套算法在不同项目上差出几个百分点的 SOC。写代码只是最后一步。</dd></div><p> 这也是为什么这个岗位的第一工具往往不是 IDE，而是能快速读写 CSV、做统计、画不了图也能打印表格的脚本环境—— 因为<strong>算法问题最终都会变成数据问题</strong>，而数据问题需要可复现的实验台架。 </p><h2 id="工具栈、语言与文件格式" tabindex="-1">工具栈、语言与文件格式 <a class="header-anchor" href="#工具栈、语言与文件格式" aria-label="Permalink to &quot;工具栈、语言与文件格式&quot;">​</a></h2><p> 算法岗的工具链比设计岗「轻」，但对<strong>可复现性</strong>的要求更高：同一份数据、同一个种子、同一条命令，必须得到同一张表。 下面这张表按「日常使用频率」排序，典型值，以团队实际 license 与流程为准。 </p><div class="table-wrap"><table class="data"><thead><tr><th style="width:17%;">工具（厂商）</th><th style="width:26%;">用途</th><th style="width:11%;">开发语言</th><th style="width:16%;">文件格式</th><th style="width:16%;">替代或开源选项</th><th>使用门槛</th></tr></thead><tbody><tr><td>Python + numpy</td><td>仿真台架、误差统计、参数扫参</td><td>Python 3</td><td>.py、.csv、.npz</td><td>MATLAB（商用）、Octave（开源）</td><td>低，需懂向量化与浮点误差</td></tr><tr><td>pandas</td><td>工况日志清洗、时间对齐、分组统计</td><td>Python 3</td><td>.csv、.parquet</td><td>numpy 手写、Polars</td><td>低</td></tr><tr><td>C11 + gcc</td><td>固件算法原型、定点化对拍、位宽验证</td><td>C</td><td>.c、.h</td><td>clang、IAR、Keil</td><td>中，要会看反汇编与溢出</td></tr><tr><td>Make</td><td>最小可跑工程、CI 里的构建入口</td><td>Makefile</td><td>Makefile</td><td>CMake、Ninja</td><td>低</td></tr><tr><td>Jupyter</td><td>数据探索、临时分析、内部分享</td><td>Python</td><td>.ipynb</td><td>VS Code、Spyder</td><td>低</td></tr><tr><td>Git + LFS</td><td>参数包与数据集的版本管理</td><td>—</td><td>.git、指针文件</td><td>SVN、DVC</td><td>低</td></tr><tr><td>CI（GitLab CI 等）</td><td>每次提交跑回归仿真与定点对拍</td><td>YAML + Shell</td><td>.yml、.log</td><td>Jenkins、GitHub Actions</td><td>中，要设计门禁与缓存</td></tr><tr><td>电芯测试台（Arbin / BioLogic / Neware）</td><td>OCV 静置曲线、Ra 脉冲、循环老化数据采集</td><td>仪器软件 + 脚本</td><td>.csv、.xlsx</td><td>Python + PyVISA 自建</td><td>中，通道排期与夹具是瓶颈</td></tr><tr><td>厂商上位机（bqStudio 类）</td><td>参数包烧录、寄存器调试、学习日志导出</td><td>GUI + 脚本</td><td>.csv、.fs、.srec</td><td>自研 SMBus 脚本 + EVM</td><td>低，但依赖 EVM 与驱动</td></tr><tr><td>MATLAB / Simulink</td><td>电池模型、控制策略、客户侧联合仿真</td><td>MATLAB、C 生成</td><td>.m、.slx、.c</td><td>Octave（部分兼容）、Python</td><td>高，license 成本与模型维护</td></tr></tbody></table></div><p> 为什么这个岗位离不开 Python + numpy？因为算法验证是<strong>统计问题</strong>：一条 12 h 的日志有 4 万多个采样点，扫一次 Qmax 初值可能要跑 20 个种子， 还要把每种误差源单独打开、关掉做对照。解释型语言的迭代速度，比在嵌入式工程里改一个常量再烧片快两个数量级。 但 Python 只负责「找到答案」，C 才负责「证明答案在 MCU 上仍然成立」——两者之间用同一份 CSV 对拍，这是本页两个 demo 的分工。 </p><h2 id="一条最小工作流" tabindex="-1">一条最小工作流 <a class="header-anchor" href="#一条最小工作流" aria-label="Permalink to &quot;一条最小工作流&quot;">​</a></h2><p> 不管项目大小，算法验证都绕不开下面七步。每一步都写清楚输入、动作、输出和审核人，避免「跑了个仿真感觉还行」这种无法复现的结论。 </p><div class="flow"><div class="flow-step"><div class="st">取数与建账：把数据变成可追溯的资产</div><div class="sd">输入：电芯厂 OCV/Ra 标定表、项目工况日志、上一版参数包。动作：登记电芯批次、温度点、采样周期、数据来源与采集日期。输出：数据集目录 + 版本号。审核：硬件/AE 确认工况代表性。</div></div><div class="flow-step"><div class="st">清洗与对齐：先解决单位，再谈算法</div><div class="sd">输入：原始 CSV。动作：时间戳单调性检查、丢点插值、电流方向统一（放电为正）、A·s 与 mAh 的换算（除以 3.6）。输出：清洗后的日志与清洗报告。审核：脚本作者自审 + 交叉复核一条曲线。</div></div><div class="flow-step"><div class="st">建模：把电芯写成可计算的状态方程</div><div class="sd">输入：OCV 表、Ra 表、Qmax。动作：确定 OCV 插值方式（线性/分段）、Ra 查表维度、库仑积分步长与定点格式。输出：模型文件与参数 schema。审核：算法负责人。</div></div><div class="flow-step"><div class="st">立基线：先证明「朴素方法」有多差</div><div class="sd">输入：同一批测量样本。动作：跑纯库仑与纯 OCV 两个基线，记录 RMSE、最大误差、漂移速率。输出：基线表。审核：AE 确认量级与现场感受一致。</div></div><div class="flow-step"><div class="st">加学习器：每个学习量都要有拒绝条件</div><div class="sd">输入：基线 + 锚点检测。动作：实现 Qmax 双锚点学习、Ra 稳态压降学习，逐条加 dSOC 门限、斜率门限、间隔上限、合理性范围。输出：学习日志（每次更新/拒绝的原因）。审核：算法负责人 + 固件确认算力与存储。</div></div><div class="flow-step"><div class="st">出指标：误差要能解释，不是只有一个 RMSE</div><div class="sd">输入：全时段误差序列。动作：统计 RMSE、最大误差、P95、分循环收敛、参数收敛时间，并定位最大误差发生的工况。输出：验证报告初稿。审核：项目负责人。</div></div><div class="flow-step"><div class="st">定点化与冻结：把 Python 结论搬到 C</div><div class="sd">输入：通过的浮点算法。动作：Q15/Q16 定点化、位宽与溢出分析、与 float 逐点对拍、回归门禁。输出：参数包 + 定点版验证报告 + 冻结版本号。审核：固件、测试、AE 三方签核。</div></div></div><h2 id="五种-soc-算法放在同一张表里" tabindex="-1">五种 SOC 算法放在同一张表里 <a class="header-anchor" href="#五种-soc-算法放在同一张表里" aria-label="Permalink to &quot;五种 SOC 算法放在同一张表里&quot;">​</a></h2><p> 客户和 AE 最常问的是「你们为什么用 IT，不用 EKF」。这个问题没有绝对答案，只有约束下的取舍。 下面把五条主流路线放在一起，重点看<strong>依赖前提</strong>和<strong>失效场景</strong>，而不是只看精度数字。 </p><div class="table-wrap"><table class="data"><thead><tr><th style="width:11%;">方法</th><th style="width:27%;">原理一句话</th><th style="width:22%;">依赖前提</th><th style="width:19%;">典型精度（量级）</th><th>典型失效场景</th></tr></thead><tbody><tr><td><strong>纯库仑</strong></td><td>对电流积分，初始 SOC 由人工或首次满充确定</td><td>电流采样准确、初值可信、容量不衰减</td><td>短时 1~3%，长时 5% 以上</td><td>失调累积、休眠漏电、容量衰减后不修正</td></tr><tr><td><strong>纯 OCV</strong></td><td>静置后端电压≈OCV，反查曲线得到 SOC</td><td>足够长的静置、曲线在目标区间有斜率</td><td>3~5%，平台区可到 10% 以上</td><td>磷酸铁锂平台区、负载中、温度未补偿</td></tr><tr><td><strong>IT（阻抗追踪）</strong></td><td>库仑推进 + OCV 锚定纠偏 + Ra 还原负载压降 + 双锚点学 Qmax</td><td>有静置/负载激励、参数包经过标定、有学习拒绝条件</td><td>1~2%，标定好可优于 1%</td><td>长期无静置、异常老化、参数包与电芯不匹配</td></tr><tr><td><strong>EKF</strong></td><td>把 SOC 与极化电压作为状态，用模型与噪声统计做递推滤波</td><td>模型阶数与参数准确、噪声协方差可标定、初值不差太远</td><td>1~3%</td><td>模型失配、温度突变、初值错误导致收敛慢</td></tr><tr><td><strong>CEDV</strong></td><td>用电压、电流、温度做经验拟合，再对终止电压做补偿</td><td>大量同型号电芯数据、工况分布稳定</td><td>2~4%</td><td>换电芯批次、超出拟合温度/倍率范围</td></tr></tbody></table></div><p> 本页的两个 demo 只做 IT 路线，原因不是它「最好」，而是它把<strong>误差源暴露得最完整</strong>：库仑漂移、锚定权重、学习窗口、定点化， 每一个都能单独开关、单独量化。理解了 IT，再回头看 EKF 或 CEDV 的取舍会容易得多；CEDV 的细节见 <a href="/gaugegas/05-application/03-cedv.html">CEDV 电压补偿算法</a>。 </p><h2 id="demo-1-it-追踪仿真台架" tabindex="-1">Demo 1：IT 追踪仿真台架 <a class="header-anchor" href="#demo-1-it-追踪仿真台架" aria-label="Permalink to &quot;Demo 1：IT 追踪仿真台架&quot;">​</a></h2><p> 源码在 <a href="/gaugegas/demos/algo/it_sim.py">demos/algo/it_sim.py</a>，只依赖 Python 3 与 numpy，不需要 matplotlib，也没有网络访问。 它把「真值电池」和「算法」分开：真值侧用合成 OCV 曲线、Ra 曲线、滞回与噪声生成端电压；算法侧只看测量到的电压电流，用参数包（故意给错）做估计。 三个估计器——纯库仑、库仑 + OCV 锚定、完整 IT——吃同一批测量样本，因此误差可以直接横向比较。 </p><div class="code"><div class="code-head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>在仓库根运行（3 个循环、12 h 工况，约 2 s 跑完）</span><span class="lang">bash</span></div><pre><code>python demos/algo/it_sim.py --seed 1
<span class="c"># 可选：把逐分钟误差与 Qmax 学习记录落成 CSV，方便和固件日志对拍</span>
python demos/algo/it_sim.py --seed 1 --outdir out/</code></pre></div><p> 参数都集中在文件头部，换真实数据只需要改三处：<code>ocv_truth()</code> 换成实测 OCV-SOC 曲线、<code>ra_truth()</code> 换成实测 Ra 矩阵、 <code>CYCLE_PLAN</code> 换成客户工况日志。噪声常量（电压 σ、电流增益/失调、滞回）用来复现前端链路的量级，按 AFE datasheet 填即可。 </p><div class="code"><div class="code-head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>it_sim.py 核心循环（节选：单位换算、估计器推进与 Qmax 学习判据）</span><span class="lang">python</span></div><pre><code>        # 真值推进：A*s -&gt; mAh 用 /3.6，SOC 用 mAh/Qmax*100
        soc_true -= cur * DT / 3.6 / QMAX_TRUE * 100.0
        q_acc += i_meas * DT / 3.6

        # 三个估计器推进（库仑积分用测量电流）
        soc_cc -= i_meas * DT / 3.6 / QMAX_PACK * 100.0
        soc_ocv -= i_meas * DT / 3.6 / QMAX_PACK * 100.0
        soc_it -= i_meas * DT / 3.6 / qmax_it * 100.0
        soc_cc = min(100.0, max(0.0, soc_cc))
        soc_ocv = min(100.0, max(0.0, soc_ocv))
        soc_it = min(100.0, max(0.0, soc_it))

        # ……（静置判稳、锚定权重与其余拒绝分支见源码）

                # ---- Qmax 学习：两个可信锚点之间做电荷/容量比 ----
                if last_anchor is not None:
                    d_soc = soc_a - last_anchor[&quot;soc&quot;]
                    d_q = q_acc - last_anchor[&quot;q&quot;]
                    dt_a = (k - last_anchor[&quot;k&quot;]) * DT
                    if abs(d_soc) &lt; QMAX_MIN_DSOC:
                        rec[&quot;note&quot;] = &quot;拒绝: dSOC 不足&quot;
                    elif dt_a &gt; QMAX_MAX_DT:
                        rec[&quot;note&quot;] = &quot;拒绝: 锚点间隔过长&quot;
                    else:
                        raw = -d_q / d_soc * 100.0
                        rec[&quot;raw&quot;] = raw
                        if 0.75 * QMAX_PACK &lt;= raw &lt;= 1.25 * QMAX_PACK:
                            qmax_it += QMAX_ALPHA * (raw - qmax_it)
                            qmax_it = min(1.20 * QMAX_PACK, max(0.80 * QMAX_PACK, qmax_it))
                            rec[&quot;note&quot;] = &quot;接受&quot;</code></pre></div><div class="code"><div class="code-head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>实际输出（本机 Python 3.14.3 + numpy 2.4.1 运行，seed=1，未做任何删改）</span><span class="lang">text</span></div><pre><code>=== Demo 1：IT 追踪仿真（库仑积分 + OCV 锚定 + Ra/Qmax 学习） ===
电芯 1S / 3000mAh，dt=1.0s，3 个循环共 12.0h，seed=1
测量误差：电压 sigma=1.5mV；电流 +0.50% 增益、+1.2mA 失调；OCV 滞回 +/-1.0mV
参数包初值：Qmax 3150mAh（真值 3000，+5.0%），Ra 表 +10.0%

[1] OCV 表：线性插值误差 vs 网格密度（对照 1% 真值曲线）
SOC 区间    斜率(mV/%)    5%表误差(mV)    2.5%表误差(mV)  2mV 折合 SOC(%)
0-20        14.4          2.1             0.5             0.14
20-40       5.2           2.1             0.5             0.38
40-60       2.1           0.3             0.1             0.94
60-80       5.8           5.2             1.4             0.35
80-100      29.1          5.5             1.5             0.07

[2] SOC 误差抽样（每小时一行，误差 = 估计值 - 真值）
循环    时刻(h)   工况          真值(%)     纯库仑(%)     库仑+OCV(%)    完整IT(%)
1       1.00      静置          25.00       28.18         25.37          25.37
1       2.00      0.5C 充电     20.85       24.16         20.74          20.80
1       3.00      0.5C 充电     58.35       60.02         57.63          58.14
2       4.00      静置          99.61       99.48         99.34          99.55
2       5.00      静置          24.61       27.65         24.98          24.68
2       6.00      0.5C 充电     20.46       23.64         20.34          20.41
2       7.00      0.5C 充电     57.96       59.49         57.19          58.06
3       8.00      静置          99.61       99.32         99.33          99.69
3       9.00      静置          24.61       27.50         24.95          24.58
3       10.00     0.5C 充电     20.46       23.49         20.34          20.40
3       11.00     0.5C 充电     57.96       59.34         57.23          58.21

[3] 全时段误差（同一批测量样本，三个估计器同场对比）
估计器            RMSE(%SOC)    最大误差(%SOC)   P95(%SOC)
纯库仑            2.21          3.51             3.37
库仑+OCV 锚定     1.24          3.18             2.55
完整 IT           0.60          3.18             1.12
  分循环 RMSE（完整 IT）：C1 0.99 / C2 0.26 / C3 0.19

[4] Qmax 学习记录（|dSOC| &gt;= 30% 才允许更新，alpha=0.50）
循环    时刻(h)    |dSOC|(%)   |dQ|(mAh)   原始估计    滤波后      偏差(%)
1       0.98       75.1        2262        3012        3081        +2.69
1       3.89       57.6        1745        3029        3055        +1.84
2       4.98       75.2        2263        3009        3032        +1.06
2       7.90       58.1        1757        3025        3028        +0.95
3       8.98       75.2        2263        3007        3018        +0.60
3       11.90      58.0        1757        3028        3023        +0.77
  锚点总数 13，接受更新 6 次，拒绝 6 次
  拒绝原因：dSOC 不足 6 次

[5] Ra 学习（25C，按 SOC 分段，alpha=1/16；0-10% 段本工况未激励）
SOC 段      初值(mΩ)     真值(mΩ)     学后(mΩ)     偏差(%)     样本数
0-10        69.2         62.9         未激励       -           0
10-30       43.1         39.2         37.6         -4.0        442
30-50       40.0         36.3         36.4         +0.2        1275
50-70       40.2         36.6         36.7         +0.5        1313
70-90       41.9         38.1         36.2         -5.1        281
90-100      45.9         41.7         未激励       -           0
  Ra 平均绝对偏差：初值 10.0% -&gt; 学后 2.4%（陡坡区 1850 个样本被拒绝）
  负载压降投影残差 RMS：初值 6.8mV -&gt; 学后 3.8mV

[6] 收敛结论
  Qmax：3150 -&gt; 3023mAh（真值 3000，最终偏差 +0.77%）
  Qmax 进入 +/-1% 的时间：第 2 循环 / t=7.9h
  SOC 误差：纯库仑 RMSE 2.21% -&gt; 完整 IT 0.60%（降低 73%）</code></pre></div><h3 id="输出怎么读-先看误差-再看学习" tabindex="-1">输出怎么读：先看误差，再看学习 <a class="header-anchor" href="#输出怎么读-先看误差-再看学习" aria-label="Permalink to &quot;输出怎么读：先看误差，再看学习&quot;">​</a></h3><ul><li><strong>误差阶梯</strong>：纯库仑 RMSE 2.21%，加 OCV 锚定降到 1.24%，再加 Ra/Qmax 学习降到 0.60%。每一步降幅都对应一个物理机制，而不是调参调出来的。</li><li><strong>分循环收敛</strong>：完整 IT 的 C1/C2/C3 RMSE 是 0.99 / 0.26 / 0.19%，说明第一圈还在学 Qmax 与 Ra，第二圈起参数接近真值，误差进入稳态。</li><li><strong>Qmax 收敛</strong>：初值 3150 mAh（+5%），六次更新后 3023 mAh（+0.77%），第 2 个循环 t=7.9 h 进入 ±1%。注意原始估计在 3007~3029 之间，说明每次锚点都有约 ±0.5% 的观测噪声，滤波是必要的。</li><li><strong>Ra 学习</strong>：平台区分段平均绝对偏差从 10.0% 降到 2.4%；90-100% 段和 0-10% 段显示「未激励」是工况没有覆盖（不是漏写），陡坡区另有 1850 个样本被斜率门限主动拒绝。</li><li><strong>投影残差</strong>：Ra 更新后负载压降投影残差 RMS 从 6.8 mV 降到 3.8 mV，说明学到的不是「凑数的表」，而是真的能用来还原 OCV。</li></ul><p> 再看 OCV 表那一节：40-60% 平台区的斜率只有 2.1 mV/%，2 mV 的电压误差就折合 0.94% SOC；到 80-100% 陡区，同样 2 mV 只折合 0.07%。 这解释了为什么锚定权重要跟着斜率走：平台区必须「轻信」电压，否则一次噪声就能把 SOC 拽偏一个百分点。 </p><h3 id="学习窗口与拒绝条件" tabindex="-1">学习窗口与拒绝条件 <a class="header-anchor" href="#学习窗口与拒绝条件" aria-label="Permalink to &quot;学习窗口与拒绝条件&quot;">​</a></h3><p> 学习器是 SOC 算法里最容易「帮倒忙」的部分：给错条件，它会把噪声、滞回和工况缺口都学成物理规律。下表是 demo 中实际生效的窗口与拒绝条件，实车还要加上温度维度与老化门限。 </p><div class="table-wrap"><table class="data"><thead><tr><th style="width:13%;">学习量</th><th style="width:28%;">触发窗口</th><th style="width:22%;">更新方式</th><th style="width:22%;">拒绝条件</th><th>本 demo 结果</th></tr></thead><tbody><tr><td><strong>Qmax</strong></td><td>两次静置锚点之间；每次静置 ≥240 s，锚点间隔 ≤6 h，|dSOC| ≥30%</td><td>一阶滤波 α=0.50，结果钳在 [0.80, 1.25]×初值</td><td>dSOC 不足、间隔过长、raw 超出 [0.75, 1.25]×Qmax</td><td>3150→3023 mAh（+0.77%），拒 6 次</td></tr><tr><td><strong>Ra</strong></td><td>|I| &gt;0.6 A 且电流稳定 ≥30 s；只在 OCV 斜率 &lt;10 mV/% 的平台区</td><td>按 SOC 6 段、温度 3 点分别做 α=1/16 的滑动平均</td><td>斜率过大（陡坡区）、测量值超出 [0.5, 2]×表值</td><td>平均偏差 10.0%→2.4%，陡坡拒 1850 样本</td></tr><tr><td><strong>OCV 锚定</strong></td><td>静置 ≥240 s，取最近 120 点端电压平均反查 SOC</td><td>按斜率给权重 w=min(0.85, 0.45+0.10×slope)</td><td>静置不足不计锚点；斜率≈0 时权重降到下限，宁可不纠</td><td>锚点 13 个，平台区权重约 0.5~0.6</td></tr></tbody></table></div><h3 id="误差预算-每个误差源值多少-soc" tabindex="-1">误差预算：每个误差源值多少 SOC <a class="header-anchor" href="#误差预算-每个误差源值多少-soc" aria-label="Permalink to &quot;误差预算：每个误差源值多少 SOC&quot;">​</a></h3><p> 做算法方案时，先画误差预算表比先写代码更有用。下表把本 demo 中打开的误差源逐项折成 SOC，量级为典型值，真实项目需用实测链路参数替换。 </p><div class="table-wrap"><table class="data"><thead><tr><th style="width:20%;">误差源</th><th style="width:24%;">典型量级</th><th style="width:24%;">折合 SOC</th><th>在本 demo 中的表现</th></tr></thead><tbody><tr><td>电流通道增益</td><td>+0.5%</td><td>每 100% 电荷吞吐约 0.5% SOC</td><td>纯库仑估计单调偏高，靠 OCV 锚定拉回</td></tr><tr><td>电流通道失调</td><td>1.2 mA</td><td>12 h 累积约 0.5% SOC</td><td>长时间静置时误差缓慢累积，锚定后消除</td></tr><tr><td>电压噪声</td><td>σ = 1.5 mV</td><td>平台区约 0.7% SOC/次锚定</td><td>锚定权重 0.45~0.85 抑制跳变</td></tr><tr><td>充放电 OCV 滞回</td><td>±1.0 mV</td><td>平台区约 0.5% SOC</td><td>充放电锚点 SOC 存在系统性偏差，影响 Qmax 原始估计</td></tr><tr><td>OCV 表插值</td><td>2.5% 网格，最大 1.4 mV</td><td>平台区约 0.67% SOC</td><td>用 5% 网格时误差可达 5.2 mV，故加密到 2.5%</td></tr><tr><td>Qmax 初值偏差</td><td>+5%</td><td>满量程约 5% SOC</td><td>学习后收敛到 +0.77%</td></tr></tbody></table></div><h2 id="demo-2-q15-定点与-float-的差距" tabindex="-1">Demo 2：Q15 定点与 float 的差距 <a class="header-anchor" href="#demo-2-q15-定点与-float-的差距" aria-label="Permalink to &quot;Demo 2：Q15 定点与 float 的差距&quot;">​</a></h2><p> 算法在 PC 上跑通只是及格线。量产固件通常没有 FPU，或者为了功耗与成本不愿意用浮点，于是所有 SOC 迭代都要写成 Q15 定点： 1.0 用 32768 表示，1 LSB 约等于 0.00305% SOC。源码在 <a href="/gaugegas/demos/algo/fixed_point.c">demos/algo/fixed_point.c</a>，构建脚本是 <a href="/gaugegas/demos/algo/Makefile">demos/algo/Makefile</a>。 </p><div class="code"><div class="code-head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>编译并运行（MSYS2 gcc 15.2.0，Windows 下产物是 fixed_point.exe）</span><span class="lang">bash</span></div><pre><code>cd demos/algo &amp;&amp; make &amp;&amp; ./fixed_point</code></pre></div><p> 它用同一组电流样本（2.5 A 恒流放电 30 min，叠加 ±1 mA 抖动，固定种子 12345），分别用 double、float、Q15 截断、Q15 四舍五入、Q15 余数反馈五种方式做库仑积分； 再用同一张 5% 步长的 OCV 表，对比 float 插值与 Q15 定点插值的反查误差；最后演示两个在真实固件里出现过无数次的溢出坑。 </p><div class="code"><div class="code-head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>fixed_point.c 核心循环（节选：三种 Q15 更新方式）</span><span class="lang">c</span></div><pre><code>    for (int k = 0; k &lt; STEPS; k++) {
        int32_t i_ma = current_ma();
        int32_t num = i_ma * Q15_ONE * DT_S; /* 本步电荷折合 Q15 SOC */

        /* double 参考 */
        soc_d -= (double)i_ma * (double)DT_S / 3600.0 / (double)QMAX_MAH * 100.0;
        /* 单精度 float：同样公式，看小数的舍入是否可忽略 */
        soc_f -= (float)i_ma * (float)DT_S / 3600.0f / (float)QMAX_MAH * 100.0f;

        /* Q15 截断：num/den 的余数直接丢掉 */
        q_trunc -= num / den;
        /* Q15 四舍五入：加 den/2 再整除 */
        q_round -= (num + den / 2) / den;
        /* Q15 余数反馈：把丢掉的余数留到下一步 */
        fb_acc += num;
        q_fb -= fb_acc / den;
        fb_acc %= den;

        double tr = (double)q_trunc * 100.0 / Q15_ONE;
        double rd = (double)q_round * 100.0 / Q15_ONE;
        double fb = (double)q_fb * 100.0 / Q15_ONE;
        double e;
        e = tr - soc_d; if (e &lt; 0) e = -e; if (e &gt; max_tr) max_tr = e;
        e = rd - soc_d; if (e &lt; 0) e = -e; if (e &gt; max_rd) max_rd = e;
        e = fb - soc_d; if (e &lt; 0) e = -e; if (e &gt; max_fb) max_fb = e;
        e = (double)soc_f - soc_d; if (e &lt; 0) e = -e; if (e &gt; max_f) max_f = e;
    }</code></pre></div><div class="code"><div class="code-head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>实际输出（本机 gcc -std=c11 -O2 运行，未做任何删改）</span><span class="lang">text</span></div><pre><code>=== Demo 2：Q15 定点 vs float（SOC 迭代 / OCV 反查 / 溢出） ===
工况：2.5 A 恒流放电 1800 s，Qmax=3000 mAh，电流抖动 ±1 mA，seed=12345
初始 SOC 90.00%；Q15 的 1 LSB = 1/32768 = 0.00305% SOC

[1] 库仑积分 30 min 后的 SOC（同一组电流样本，四种实现）
实现           最终SOC(%) 误差(%SOC) 最大偏差(%SOC)
double 参考         48.3334      +0.0000         0.0000
float 单精度       48.3335      +0.0001         0.0006
Q15 截断            51.5472      +3.2139         3.2139
Q15 四舍五入      46.0541      -2.2793         2.2793
Q15 余数反馈      48.3337      +0.0004         0.0024

[2] OCV 反查：同一张 5% 表，float 插值 vs Q15 定点插值
电压(mV) float SOC(%) 定点 SOC(%)    差(%SOC)   差(LSB)
3300            17.7344      17.7338      -0.0006       -0.2
3450            41.6667      41.6656      -0.0010       -0.3
3550            72.6923      72.6929      +0.0006        0.2
3700            82.4790      82.4768      -0.0022       -0.7
3900            89.7297      89.7278      -0.0019       -0.6
4080            97.7439      97.7448      +0.0008        0.3
  全量程最大反查误差：0.0039% SOC（≈ 1.3 LSB，来自段内整除与四舍五入）

[3] 两个真实的溢出坑
  int16 存 100%×328 = 32800 -&gt; 实际得到 -32736（约 -99.8%），满电瞬间跳变
  Q15 相加 30000+30000 = -5536（16 位回绕），饱和处理后 = 32767
  结论：SOC 用 0..32767 的比例存，不用“百分比×328”；加法前先升到 int32 再饱和。</code></pre></div><h3 id="定点化的三条经验" tabindex="-1">定点化的三条经验 <a class="header-anchor" href="#定点化的三条经验" aria-label="Permalink to &quot;定点化的三条经验&quot;">​</a></h3><ul><li><strong>截断会系统性偏向一侧</strong>：每步丢掉一点余数，30 min 就积累出 +3.2% SOC 的偏差，而且方向和电流大小有关，换工况就换方向，靠标定补不回来。</li><li><strong>四舍五入不是万能药</strong>：它把偏差从 +3.2% 变成 -2.3%，只是换了方向；正确做法是余数反馈（把整除丢掉的余数留到下一次累加），本 demo 里误差 &lt;0.01% SOC，且与工况无关。</li><li><strong>溢出比精度更致命</strong>：int16 存「百分比 × 328」在 100% 时回绕成 -32736，表现是满电瞬间 SOC 跳到约 -100%；Q15 相加同理。所有可能接近满量程的量都要用 int32 中间量 + 饱和处理，并在 PC 上用随机激励扫边界。</li></ul><h2 id="从-demo-到量产脚本" tabindex="-1">从 demo 到量产脚本 <a class="header-anchor" href="#从-demo-到量产脚本" aria-label="Permalink to &quot;从 demo 到量产脚本&quot;">​</a></h2><p> demo 是单文件、常量写死、跑完看 stdout；量产脚本要多人协作、多项目复用、每次改动都可追溯。两者的差距主要在<strong>工程化</strong>，不在算法。 一个常见的目录组织如下（示意，不是唯一解）： </p><div class="code"><div class="code-head"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span>算法验证工程目录（示意）</span><span class="lang">bash</span></div><pre><code>tools/soc/
├── it_sim.py              # 仿真台架：模型 + 估计器 + 指标
├── fixed_point.c          # 定点对拍程序
├── data/
│   ├── ocv_25c.csv        # 电芯厂标定（含批次与日期）
│   ├── ra_matrix.csv      # SOC × 温度矩阵
│   └── cycle_2026w07.csv  # 客户工况日志
├── params/
│   └── param_pack_v3.json # 参数包：带版本号、CRC、适用电芯
└── reports/
    └── reg_2026w07.md     # 回归报告：指标 + 与基线 diff</code></pre></div><ul><li><strong>参数外置</strong>：曲线、门限、滤波系数全部进 JSON/YAML，带版本号和 CRC；代码里不出现魔法数字，改参数不改代码，评审时 diff 一目了然。</li><li><strong>数据集版本化</strong>：数据文件名里带电芯批次、温度、采集日期；大文件用 Git LFS 或对象存储，仓库只存指针与校验和。</li><li><strong>双实现对拍</strong>：Python 版与 C 定点版吃同一份 CSV，逐步比较 SOC 与中间量；误差超过 1 LSB 就 fail，防止「Python 改了、C 忘了改」。</li><li><strong>回归门禁</strong>：每次提交跑固定种子 1~20 与若干历史坏样本，输出 RMSE/max/P95 的 diff；指标退化超过阈值直接拒绝合并。</li><li><strong>报告归档</strong>：每次发版生成一页报告，写清参数包版本、数据版本、指标、与上版差异、未解决风险；AE 现场排查时先要这一页。</li><li><strong>失效预防</strong>：脚本最常见的死法不是逻辑错，而是数据换格式、列名改名、时区变化、单位从 mA 变 A；所有读入口都要做 schema 校验并给出可读报错。</li></ul><h2 id="常见错误与调试手段" tabindex="-1">常见错误与调试手段 <a class="header-anchor" href="#常见错误与调试手段" aria-label="Permalink to &quot;常见错误与调试手段&quot;">​</a></h2><p> 下面这些现象在算法验证里出现频率极高，几乎每个项目都会遇到其中几条。排查顺序建议从「单位与符号」开始，再看「窗口与权重」，最后才怀疑算法本身。 </p><div class="table-wrap"><table class="data"><thead><tr><th style="width:19%;">现象</th><th style="width:25%;">根因</th><th style="width:27%;">排查命令或工具</th><th>正确做法</th></tr></thead><tbody><tr><td>SOC 几乎不下降，或下降速度差 1000 倍</td><td>A·s 换算 mAh 时错用了 /3600（应为 /3.6），单位差 1000 倍</td><td>在积分处打印单步 ΔSOC；<code>python it_sim.py --seed 1</code> 对照真值曲线</td><td>统一「A、s、mAh」口径，写一个 <code>dq_mah()</code> 辅助函数并在评审中检查</td></tr><tr><td>平台区 SOC 跳变 1~2%</td><td>锚定权重过大，把电压噪声当成真实 OCV 变化</td><td>打印每次锚定的 <code>slope</code> 与权重 <code>w</code>；看斜率是否 &lt;3 mV/%</td><td>权重随斜率下降，平台区压到 0.45 左右；必要时增加静置平均点数</td></tr><tr><td>Qmax 越学越偏，单调变小或变大</td><td>两个锚点的 SOC 偏差同向，dSOC 被系统性高估/低估</td><td>把每对锚点的 dSOC、dQ、raw 估计打成表；检查充放电方向</td><td>要求 |dSOC| ≥ 30%、锚点间隔 ≤ 6 h，充放电成对学习，并设 [0.75, 1.25] 合理性范围</td></tr><tr><td>Ra 表末端（90-100%）学飞</td><td>陡坡区把 SOC 误差当成压降，1 mV 误差折合几 % SOC</td><td>打印学习样本的 <code>ocv_slope()</code>；统计被拒样本数</td><td>Ra 只在平台区学（斜率 &lt;10 mV/%），陡区只做插值不做更新</td></tr><tr><td>同一份日志两次结果不同</td><td>没固定随机种子，或多线程/并行导致顺序不定</td><td><code>grep -n &quot;default_rng&quot;</code>；比较两次输出文件 hash</td><td>固定 seed 并写进报告；输出落 CSV 后做 diff，而不是靠肉眼看 stdout</td></tr><tr><td>C 端 SOC 比 Python 系统性偏 2~3%</td><td>定点截断累积，或除法先除后乘损失精度</td><td>逐步对拍：把每步增量、累加器打成 CSV，与 Python 版逐点比</td><td>用余数反馈/四舍五入；中间量升到 int32；除法尽量合并为一次</td></tr><tr><td>满电瞬间 SOC 跳到 0，或负数</td><td>int16 存「百分比 × 328」溢出回绕</td><td>在满电点断点看变量值；<code>./fixed_point</code> 的溢出段可复现</td><td>SOC 用 0..32767 的 Q15 比例存，不用百分比缩放；加法做饱和</td></tr><tr><td>温变后误差翻倍</td><td>Ra 表或 OCV 表没有真正按温度标定，只做了线性外推</td><td>按温度分组统计 RMSE；看 -20/0/25/45 ℃ 是否都有标定数据</td><td>每个温度段独立标定；温度区间外做保守外推并降低学习权重</td></tr><tr><td>客户现场 SOC 卡在 99% 不降</td><td>满充判据只看电压，充电器未真正退出恒压，SOC 被反复锚回 100%</td><td>看充电曲线与满充标志位；对照 <code>--outdir</code> 的逐分钟误差</td><td>满充用「电压 + 最小电流 + 时间」多条件判定；锚定只在真正静置后进行</td></tr></tbody></table></div><div class="callout key"><span class="callout-title">AE 视角</span> AE 和算法工程师协作时，最重要的不是催进度，而是<strong>把现场信息变成可复现的样本</strong>。 该问的三件事：这批数据的电芯批次与温度点是什么？故障发生时有没有足够的静置窗口？客户的充电策略与采样周期是多少？ 该看的三份数据：参数包的 OCV/Ra 表（是否与电芯匹配）、学习日志（最近一次 Qmax/Ra 更新是什么时候、被拒了几次）、MaxError 标志（算法自己是否承认不准）。 不该做的三件事：不要替客户直接改学习门限、不要把未验证的参数包烧进量产、不要用「精度 1%」这种结论替代具体工况下的误差数字。 </div><h2 id="上手清单" tabindex="-1">上手清单 <a class="header-anchor" href="#上手清单" aria-label="Permalink to &quot;上手清单&quot;">​</a></h2><ul class="checklist"><li>在本机跑通 <code>python demos/algo/it_sim.py --seed 1</code>，确认输出与页面一致，理解三个估计器的误差阶梯。</li><li>把 <code>CYCLE_PLAN</code> 换成一段真实工况日志的摘要（静置→放电→充电），再跑一次，观察锚定次数与 Qmax 更新次数的变化。</li><li>把参数包 Qmax 初值从 3150 改成 2700（-10%），确认学习仍能收敛，并记录收敛时间。</li><li>跑 <code>cd demos/algo &amp;&amp; make &amp;&amp; ./fixed_point</code>，把三种 Q15 更新方式的误差抄进自己的笔记，解释为什么余数反馈最稳。</li><li>自己改一个溢出条件（例如把 Q15 系数放大到 40000），用 gcc 的 <code>-fsanitize=undefined</code> 跑一遍，看编译器报什么。</li><li>给仿真台架加一个「只开 OCV 锚定、不学 Qmax」的开关，验证误差阶梯中哪一段是 Qmax 学习贡献的。</li><li>用 <code>--outdir</code> 导出 CSV，用 pandas 算一遍 RMSE，确认与脚本输出一致，建立「自己会验算」的习惯。</li><li>读完 <a href="/gaugegas/demos/algo/README.txt">demos/algo/README.md</a>，按里面的「换成真实数据」四步，规划自己项目的标定数据清单。</li></ul><h2 id="专利与-fto-提示" tabindex="-1">专利与 FTO 提示 <a class="header-anchor" href="#专利与-fto-提示" aria-label="Permalink to &quot;专利与 FTO 提示&quot;">​</a></h2><div class="callout patent"><span class="callout-title">专利提示 · 必读</span> Impedance Track 是 Texas Instruments 的商标，其参数学习状态机、Ra/Qmax 更新策略、数据闪存参数组织方式在多个司法辖区有专利布局；CEDV 同样存在受保护实现。 本页只讲公开文献与工程实践中可见的<strong>物理原理与通用方法</strong>，不提供、也不建议复制任何竞品固件或参数表。 国产化替代项目应在立项阶段完成 <strong>FTO（Freedom-to-Operate）分析</strong>：区分「物理原理」（可自由使用）、「通用工程方法」（需评估）与「特定实现」（需规避或授权）。 稳妥做法是：自研算法结构与标定流程、独立设计学习判据与参数组织、保留完整研发记录，并在必要时寻求专业知识产权意见。参见 <a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a> 的专利段。 </div><h2 id="延伸阅读" tabindex="-1">延伸阅读 <a class="header-anchor" href="#延伸阅读" aria-label="Permalink to &quot;延伸阅读&quot;">​</a></h2><div class="grid grid-2"><div class="card"><div class="card-kicker">算法原理</div><h4><a href="/gaugegas/05-application/02-impedance-track.html">Impedance Track 阻抗追踪</a></h4><p>IT 的四个动作闭环、Ra/Qmax 更新条件、误差预算与定点实现要点，本页 demo 的理论背景。</p></div><div class="card"><div class="card-kicker">对照路线</div><h4><a href="/gaugegas/05-application/03-cedv.html">CEDV 电压补偿算法</a></h4><p>另一条主流路线的拟合思路、终止电压补偿与适用边界，适合和 IT 做选型对比。</p></div><div class="card"><div class="card-kicker">进阶话题</div><h4><a href="/gaugegas/05-application/06-advanced-soc.html">高级 SOC 估计</a></h4><p>EKF、自适应滤波与多模型融合，以及它们对模型精度和算力的额外要求。</p></div><div class="card"><div class="card-kicker">验证方法</div><h4><a href="/gaugegas/04-validation/03-gauge-validation.html">计量精度验证</a></h4><p>恒流/动态/温度矩阵测试、与竞品对拍、误差分布与最坏情况分析，把本页指标落成验收项。</p></div><div class="card"><div class="card-kicker">工具全景</div><h4><a href="/gaugegas/07-toolchain/01-toolchain-map.html">工具链全景</a></h4><p>12 个岗位 × S0~S9 的工具矩阵，看清算法岗在整条芯片流程里的位置与交接物。</p></div><div class="card"><div class="card-kicker">落地实现</div><h4><a href="/gaugegas/07-toolchain/10-fw-lab.html">固件 Lab</a></h4><p>把定点算法搬进 MCU：分层结构、NVM 参数与 CRC、低功耗状态机与单元测试。</p></div></div><div class="callout key"><span class="callout-title">记住三句话</span><strong>1）</strong> 先建基线再谈算法：不知道纯库仑有多差，就无法证明 IT 有多好； <strong>2）</strong> 每个学习量都必须有拒绝条件，否则噪声会被当成物理规律学进去； <strong>3）</strong> Python 找到答案，C 证明答案在 MCU 上仍成立，两者用同一份 CSV 对拍。 </div></div>`,1)])])}const g=d(e,[["render",o]]);export{m as __pageData,g as default};
