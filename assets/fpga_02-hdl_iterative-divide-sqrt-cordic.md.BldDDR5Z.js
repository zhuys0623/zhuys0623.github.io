import{_ as a,o as d,c as n,a6 as e}from"./chunks/framework.CQJJZeXE.js";const C=JSON.parse('{"title":"除法、开方与 CORDIC：迭代运算的位宽、延迟与资源账","description":"在 RTL 里直接写除号与开方，综合器可能生成一条十几纳秒的组合路径。本文对比恢复余数除法、逐位开方与 CORDIC 的共同骨架，算清 Q 格式、增益、剩余角与舍入误差，给出可运行的定点模型、架构选择表与失效反例。","frontmatter":{"title":"除法、开方与 CORDIC：迭代运算的位宽、延迟与资源账","description":"在 RTL 里直接写除号与开方，综合器可能生成一条十几纳秒的组合路径。本文对比恢复余数除法、逐位开方与 CORDIC 的共同骨架，算清 Q 格式、增益、剩余角与舍入误差，给出可运行的定点模型、架构选择表与失效反例。","outline":[2,3]},"headers":[],"relativePath":"fpga/02-hdl/iterative-divide-sqrt-cordic.md","filePath":"fpga/02-hdl/iterative-divide-sqrt-cordic.md","lastUpdated":1798321525000}'),r={name:"fpga/02-hdl/iterative-divide-sqrt-cordic.md"};function i(s,t,o,l,p,h){return d(),n("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">FPGA · 02 HDL 与设计方法 · 迭代算术与 CORDIC</div><h1>除法、开方与 CORDIC：迭代运算的位宽、延迟与资源账</h1><p class="doc-lead">传感器线性化要除法，幅值计算要开方，坐标变换与混频要 sin/cos 与 atan2。把这些运算直接写成除号、开方或三角函数，综合器要么调用大块组合逻辑，要么推断出面积与时序都难控的结构。迭代算术把它们统一成“每拍一位、移位加/减、有限次收敛”的硬件骨架：面积小、延迟可预算、位宽可证明。本文讲清三者的共性、Q 格式与误差来源，并用可运行脚本量出各自的定点误差。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-HDL-ARITH</span><span class="chip">维度：迭代算术、定点位宽与 CORDIC</span><span class="chip">适用：Xilinx 7 Series / UltraScale+ 与 Intel Cyclone / Arria / Stratix / Agilex 的 DSP 与逻辑实现</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-一条-看起来没问题-的除法-43-ns-才出结果" tabindex="-1">一、工程现场：一条“看起来没问题”的除法，43 ns 才出结果 <a class="header-anchor" href="#一、工程现场-一条-看起来没问题-的除法-43-ns-才出结果" aria-label="Permalink to &quot;一、工程现场：一条“看起来没问题”的除法，43 ns 才出结果&quot;">​</a></h2><p> 一个传感器线性化模块要把 16 位采样值做比例换算，再对和值做一次开方，输出 Q16.16 结果。工程师直接写了“分子除以分母”和“平方根”两行运算，仿真与 Python 参考一致，功能测试全绿。上板实现时，100 MHz 时序报告出现一条 43 ns 的组合路径：综合器把 32 位除法展开成大规模组合逻辑，再与开方串联，寄存器之间的逻辑级数远超一个周期。 </p><p> 除法与开方在硬件里没有廉价的单周期组合实现。FPGA 的 DSP 硬核擅长乘加，不直接提供除法器或开方器；用 LUT 组合逻辑实现，面积随位宽迅速膨胀、延迟随位宽增长。可行路线有两条：把运算拆成多拍迭代，用一套移位加/减电路分时完成；或用 DSP 做倒数近似、Newton-Raphson 或多项式逼近。两条路都要求先回答：要多少位精度、允许多少拍延迟、多久出一次结果、资源预算是多少。 </p><h2 id="二、三种迭代算术的共同骨架-一次一位-移位加-减" tabindex="-1">二、三种迭代算术的共同骨架：一次一位，移位加/减 <a class="header-anchor" href="#二、三种迭代算术的共同骨架-一次一位-移位加-减" aria-label="Permalink to &quot;二、三种迭代算术的共同骨架：一次一位，移位加/减&quot;">​</a></h2><p> 恢复余数除法是教科书算法：余数初值为被除数，每拍把余数左移一位并与除数比较，够减则减去除数并把商当前位记 1，否则记 0；重复与商位宽相同的次数得到商与余数。非恢复余数法把“试减”改成“加或减”，根据前一步余数符号决定下一步操作，最后再修正余数。逐位开方与除法同构：把被开方数按两位一组送入，每拍试根并更新余数，迭代 N 次得到 N 位根，硬件只需移位、比较与加减。CORDIC 旋转模式把目标角分解成一系列 atan(2<sup>-i</sup>) 的旋转：每拍按剩余角符号决定方向，用移位加减更新 x、y、z，迭代 N 次后剩余角小于 atan(2<sup>-(N-1)</sup>)。 </p><p> 三者都能写成“空闲—初始化—迭代 N 次—输出”的状态机。迭代结构面积小、组合路径短，代价是延迟 N 拍、吞吐约每 N 拍一次结果；把 N 级展开并插流水寄存器，就能每拍出结果，面积与寄存器数随 N 增长。选型的关键是分清“延迟敏感”与“吞吐敏感”：单次测量、慢速校准适合迭代；连续采样流适合展开流水或 DSP 近似。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 三种迭代算术的收敛方式与成本结构（以 16 位结果为例）</caption><thead><tr><th>运算</th><th>每拍动作</th><th>迭代次数</th><th>迭代延迟</th><th>主要资源</th><th>关键点</th></tr></thead><tbody><tr><td>恢复余数除法</td><td>余数左移、试减、置商位</td><td>16 次</td><td>约 16–20 拍</td><td>余数/除数寄存器、加减与比较</td><td>输入范围、除零、商位宽</td></tr><tr><td>逐位开方</td><td>两位一组送入、试根、更新余数</td><td>16 次</td><td>约 16–20 拍</td><td>根/余数寄存器、加减与比较</td><td>被开方数位宽、舍入</td></tr><tr><td>CORDIC 旋转</td><td>按符号移位加减 x、y、z</td><td>16 次</td><td>约 16–20 拍</td><td>3 个寄存器、3 个加减、16 项角度表</td><td>增益补偿、角度范围、内部位宽</td></tr><tr><td>CORDIC 向量</td><td>按 y 符号旋转使 y 趋近 0</td><td>16 次</td><td>约 16–20 拍</td><td>同上，另需幅度补偿</td><td>atan2 象限、零向量、溢出</td></tr></tbody></table></div><div class="callout key"><div class="callout-title">先问“多久出一次结果”，再选迭代还是流水</div><p> 迭代结构的面积与位宽近似线性，延迟是迭代拍数；展开流水的面积与寄存器约为 N 倍，吞吐可到每拍一个。若系统每毫秒才算一次校准，迭代是最省的选择；若是 100 MSPS 连续采样流，别在迭代状态机上硬撑，先用 DSP 近似或展开流水把吞吐做够，再用位精确模型核对误差。 </p></div><h2 id="三、位宽与误差-q-格式、cordic-增益与剩余角" tabindex="-1">三、位宽与误差：Q 格式、CORDIC 增益与剩余角 <a class="header-anchor" href="#三、位宽与误差-q-格式、cordic-增益与剩余角" aria-label="Permalink to &quot;三、位宽与误差：Q 格式、CORDIC 增益与剩余角&quot;">​</a></h2><p> 定点设计先定格式。Q16.16 用 1 位符号、15 位整数、16 位小数，范围约 ±32768、步长 1.526×10<sup>-5</sup>；Q1.15 用 1 位符号、15 位小数，范围约 ±1、步长 3.05×10<sup>-5</sup>。除法商若小于 1，16 次迭代恰好得到 16 位小数；若商可能大于 1，就要增加整数位或先归一化。逐位开方时，结果有 N 位小数就需要被开方数有约 2N 位小数，否则低位直接丢失，所以开方前常先把输入左移对齐。 </p><p> CORDIC 的旋转会使向量长度乘以增益 K = ∏ sqrt(1 + 2<sup>-2i</sup>)，i 从 0 到 N−1 时 K 趋向约 1.64676；因此初始 x 要预乘 1/K ≈ 0.60725，或在输出端除以 K。不补偿时 sin/cos 幅度会稳定大 64.7%，在闭环或混频中表现为增益错误或溢出。误差还分算法误差与实现误差：前者来自有限次迭代与角度表分辨率，后者来自内部截断、右移丢低位与输出量化。16 次迭代剩余角约 3×10<sup>-5</sup> rad，与 Q1.15 的 1 LSB 同量级；若内部只用 Q1.15 运算，每拍右移截断的累计误差会让输出达到几个到十几个 LSB，内部加宽到 Q1.20、输出再量化才能压回 1–2 LSB。 </p><pre><code># 定点误差的三个来源（以 16 位结果为例）
量化步长       Q16.16: 1 LSB = 2^-16 = 1.526e-5；Q1.15: 1 LSB = 2^-15 = 3.05e-5
CORDIC 增益    K = ∏ sqrt(1 + 2^-2i) → 1.646760；需预乘 K^-1 ≈ 0.607253 或在输出端除 K
CORDIC 剩余角  |θ_res| ≤ atan(2^-(N-1))；N=16 时约 1.75e-3 度 ≈ 3.05e-5 rad
迭代截断       每拍右移截断会累积偏差；内部保留 4~6 位保护位可显著降低输出误差</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 迭代算术的误差来源与处理</caption><thead><tr><th>误差源</th><th>影响方式</th><th>典型量级或表现</th><th>处理手段</th></tr></thead><tbody><tr><td>输出量化</td><td>结果量化到 Q 格式 LSB</td><td>Q16.16 约 1.5e-5；Q1.15 约 3.1e-5</td><td>按精度选格式；输出舍入</td></tr><tr><td>迭代截断</td><td>右移丢低位，逐拍累积</td><td>内部位宽不足时数个 LSB 偏差</td><td>内部留 4–6 位保护位，最后量化</td></tr><tr><td>CORDIC 增益</td><td>未补偿时幅度乘 K</td><td>幅度偏大 64.7%，混频增益错</td><td>预乘 1/K 或输出端除 K；满幅校验</td></tr><tr><td>剩余角与角度表</td><td>有限迭代无法消尽角度</td><td>N=16 时约 3e-5 rad，约 1 LSB</td><td>增加迭代或加宽角度表</td></tr><tr><td>输入范围与象限</td><td>CORDIC 收敛范围约 ±99.9°</td><td>超出范围时结果错误或发散</td><td>象限折叠或粗旋转后再迭代</td></tr><tr><td>除零与溢出</td><td>除数近 0 或商超范围</td><td>回绕、饱和或错误商</td><td>输入检查、饱和、守卫位、错误标志</td></tr></tbody></table></div><h2 id="四、可运行-demo-三种定点模型的实测误差" tabindex="-1">四、可运行 Demo：三种定点模型的实测误差 <a class="header-anchor" href="#四、可运行-demo-三种定点模型的实测误差" aria-label="Permalink to &quot;四、可运行 Demo：三种定点模型的实测误差&quot;">​</a></h2><p> 下面的 Python 脚本实现三件事：Q16.16 恢复余数除法，5000 组随机数对照浮点真值；Q16.16 逐位开方，5000 组随机数对照 math.sqrt；CORDIC 旋转模式，内部 Q1.20、16 次迭代、输出量化到 Q1.15，在 0 到 90 度逐度对照 math.sin/cos。它只用标准库，输出就是文中引用的误差数字；数字来自脚本里的位宽与迭代设置，不代表某颗器件的实测精度。 </p><pre><code># iterative_arith_demo.py —— 迭代除法、逐位开方与 CORDIC 的定点误差（纯标准库）
import math
import random

random.seed(26)

# 1) Q16.16 恢复余数除法：16 个迭代周期产生 16 位小数商（a &lt; b）
def div_q16(a_fixed, b_fixed, frac=16):
    rem = a_fixed
    q = 0
    for i in range(frac):
        rem &lt;&lt;= 1
        if rem &gt;= b_fixed:
            rem -= b_fixed
            q |= 1 &lt;&lt; (frac - 1 - i)
    return q

max_div = 0.0
for _ in range(5000):
    a = random.uniform(1.0, 100.0)
    b = random.uniform(100.0, 1000.0)
    ai, bi = round(a * 65536), round(b * 65536)
    est = div_q16(ai, bi) / 65536.0
    max_div = max(max_div, abs(est - ai / bi))
print(&quot;== 1. Q16.16 恢复余数除法（16 次移位/减法，输入 a&lt;b） ==&quot;)
print(f&quot;5000 组随机数：最大绝对误差 {max_div:.3e} = {max_div*65536:.2f} LSB（1 LSB = {1/65536:.3e}）&quot;)

# 2) 逐位开方：对 32 位被开方数逐对取位（16 次迭代）
def isqrt_bitwise(n):
    res = 0
    bit = 1 &lt;&lt; ((n.bit_length() - 1) &amp; ~1)
    while bit:
        if n &gt;= res + bit:
            n -= res + bit
            res = (res &gt;&gt; 1) + bit
        else:
            res &gt;&gt;= 1
        bit &gt;&gt;= 2
    return res

max_sq = 0.0
for _ in range(5000):
    x = random.uniform(0.25, 100.0)
    x_q = round(x * 65536.0)
    r_q = isqrt_bitwise(x_q &lt;&lt; 16)
    max_sq = max(max_sq, abs(r_q / 65536.0 - math.sqrt(x)))
print(&quot;== 2. Q16.16 逐位开方（16 次成对取位） ==&quot;)
print(f&quot;5000 组随机数：最大绝对误差 {max_sq:.3e} = {max_sq*65536:.2f} LSB&quot;)

# 3) CORDIC 旋转模式：内部 Q1.20，迭代 16 次，输出量化到 Q1.15
ITERS = 16
FRAC = 20
SCALE = 1 &lt;&lt; FRAC
ATAN = [round(math.atan(2.0 ** -i) * SCALE) for i in range(ITERS)]
K = 1.0
for i in range(ITERS):
    K *= math.sqrt(1.0 + 2.0 ** (-2 * i))
K_INV = round(0.6072529350088813 * SCALE)
max_sin = max_cos = 0.0
for deg in range(0, 91):
    theta = math.radians(deg)
    z = round(theta * SCALE)
    x, y = K_INV, 0
    for i in range(ITERS):
        if z &gt;= 0:
            x, y = x - (y &gt;&gt; i), y + (x &gt;&gt; i)
            z -= ATAN[i]
        else:
            x, y = x + (y &gt;&gt; i), y - (x &gt;&gt; i)
            z += ATAN[i]
    sin_q15 = round(y / (SCALE / 32768)) / 32768.0
    cos_q15 = round(x / (SCALE / 32768)) / 32768.0
    max_sin = max(max_sin, abs(sin_q15 - math.sin(theta)))
    max_cos = max(max_cos, abs(cos_q15 - math.cos(theta)))
print(f&quot;== 3. CORDIC 16 次迭代：内部 Q1.20，增益 K={K:.6f}，K 的倒数={K_INV}，角度表 {ITERS} 项 ==&quot;)
print(f&quot;0~90 度逐度测试（输出 Q1.15）：max |sin 误差| = {max_sin:.2e}，max |cos 误差| = {max_cos:.2e}&quot;)
print(f&quot;剩余角度上界 atan(2^-15) = {math.degrees(math.atan(2**-15)):.2e} 度；Q1.15 的 1 LSB = {1/32768:.2e}&quot;)</code></pre><p> 在本机用 Python 3 运行，输出如下： </p><pre><code>== 1. Q16.16 恢复余数除法（16 次移位/减法，输入 a&lt;b） ==
5000 组随机数：最大绝对误差 1.526e-05 = 1.00 LSB（1 LSB = 1.526e-05）
== 2. Q16.16 逐位开方（16 次成对取位） ==
5000 组随机数：最大绝对误差 1.864e-05 = 1.22 LSB
== 3. CORDIC 16 次迭代：内部 Q1.20，增益 K=1.646760，K 的倒数=636751，角度表 16 项 ==
0~90 度逐度测试（输出 Q1.15）：max |sin 误差| = 4.31e-05，max |cos 误差| = 4.31e-05
剩余角度上界 atan(2^-15) = 1.75e-03 度；Q1.15 的 1 LSB = 3.05e-05</code></pre><p> 三个数字对应三种结论。第一，恢复余数除法最大误差 1.526×10<sup>-5</sup>，正好 1 个 Q16.16 LSB，说明“商小于 1、范围受控”时误差只由输出量化决定；若商可能大于 1 或除数很小，必须加整数位、归一化或饱和。第二，逐位开方最大误差 1.864×10<sup>-5</sup>，约 1.22 LSB，略高于 1 LSB 是因为输入先量化再开方，输入量化误差被开方传播；提高精度应加宽输入。第三，CORDIC 用内部 Q1.20、输出 Q1.15 时 sin/cos 最大误差都是 4.31×10<sup>-5</sup>，约 1.4 LSB，与“剩余角 3×10<sup>-5</sup> rad 加输出量化 3×10<sup>-5</sup>”的预算一致；内部只用 Q1.15 误差会明显变大。16 次迭代只需 16 次加减与移位、16 项角度表，面积主要是 3 个寄存器与 3 个加减器。 </p><h2 id="五、架构选择-迭代、展开流水与-dsp-近似" tabindex="-1">五、架构选择：迭代、展开流水与 DSP 近似 <a class="header-anchor" href="#五、架构选择-迭代、展开流水与-dsp-近似" aria-label="Permalink to &quot;五、架构选择：迭代、展开流水与 DSP 近似&quot;">​</a></h2><p> 同样是 16 位结果，迭代结构 16 拍才出一个数；若系统采样率是 100 MSPS，迭代除法根本追不上。此时有三条路线。第一条是展开成 N 级流水：每级做一次移位加减、级间插寄存器，吞吐变成每拍一个结果，延迟仍是 N 拍，寄存器与面积约 N 倍。第二条是提高基数：radix-4 除法每拍产生 2 位商，迭代次数减半但每级逻辑更复杂。第三条是用 DSP 做乘加近似：除法用“倒数近似 × 被除数”，开方用“rsqrt 近似 + Newton 迭代”，CORDIC 也可用多项式或查表加乘法替代；吞吐高、延迟低，代价是精度分析更依赖定点仿真且占用 DSP。 </p><p> 选择顺序是：先看吞吐与延迟是否允许迭代；允许则优先迭代以省资源并简化验证；要求每拍连续出数再考虑展开流水或 DSP 近似。对 CORDIC，还要看是否只需固定角度（可退化为常量乘）或少量离散角（查表更省）；对除法，除数固定或变化很慢时可先求倒数再乘；对开方，输入范围窄时查表加线性插值或分段多项式可能比逐位迭代更划算。AMD 的 Divider Generator 与 CORDIC IP 提供迭代/流水、基数、位宽与延迟配置，可作为自研与 IP 取舍的对照，但须先核对版本与接口时序。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 按需求选择迭代算术架构</caption><thead><tr><th>需求</th><th>推荐架构</th><th>吞吐/延迟</th><th>关键约束</th></tr></thead><tbody><tr><td>单次测量、慢速校准、偶发运算</td><td>状态机迭代（恢复余数/逐位开方/CORDIC）</td><td>约 16–20 拍一次</td><td>输入范围、除零、饱和、舍入</td></tr><tr><td>连续采样流、每拍要一个结果</td><td>展开插流水，或 DSP 倒数/rsqrt 近似</td><td>每拍一个，延迟 N 拍</td><td>N 倍寄存器、流水对齐、定点仿真</td></tr><tr><td>宽位宽（超过 32 位）或高精度</td><td>高位宽迭代或分段/查表辅助</td><td>迭代次数随位宽增长</td><td>内部保护位、误差传播、面积</td></tr><tr><td>固定角度/离散角 sin、cos</td><td>查表或常量乘，而非通用 CORDIC</td><td>1–2 拍</td><td>相位量化、幅度与对称性</td></tr><tr><td>角度覆盖全圆或跨象限</td><td>象限折叠/粗旋转后再迭代</td><td>增加预处理拍数</td><td>±99.9° 收敛范围、象限与符号</td></tr></tbody></table></div><h2 id="六、失效反例-少等一拍、漏乘增益、越界角度与带压换数" tabindex="-1">六、失效反例：少等一拍、漏乘增益、越界角度与带压换数 <a class="header-anchor" href="#六、失效反例-少等一拍、漏乘增益、越界角度与带压换数" aria-label="Permalink to &quot;六、失效反例：少等一拍、漏乘增益、越界角度与带压换数&quot;">​</a></h2><p><strong>反例一：状态机早一拍拉高 done。</strong>迭代除法在 16 次移位减法后还需更新余数、做舍入或饱和，设计者把 done 绑定在计数器等于 15 的当拍，上游同拍采样到的是第 15 次迭代前的旧商，低位差 1–2 位；接入连续数据流后误差随输入变化。正确做法是最后一拍更新寄存器后再拉高 done，或用 valid/ready 把“结果有效”与“迭代完成”对齐，并对边界输入与背靠背请求逐拍比对。 </p><p><strong>反例二：CORDIC 忘记补偿增益。</strong>旋转模式直接以 x=1、y=0 起步，输出 sin/cos 被放大约 1.647 倍；波形形状看似正确，接入 AGC 或混频后增益环路把幅度压回去，却把噪声与失真一起放大，满幅输入时还会溢出回绕。修正为预乘 1/K 或输出端除 K，并用满幅 sin/cos 与 45 度等关键角核对幅度误差；向量模式求幅值同样要乘 K 校验。 </p><p><strong>反例三：角度超出收敛范围或象限处理错。</strong>CORDIC 旋转模式只在约 ±99.9° 内收敛；直接送入 180° 或负 120°，剩余角无法消去，输出完全错误。工程上先用象限折叠把角度映射到第一象限或 ±45° 邻域，记录象限与符号，迭代后再还原；向量模式求 atan2 要单独处理 x 符号、零向量与坐标轴。验证应覆盖 0、90、180、270 度附近、负角与接近零的向量。 </p><p><strong>反例四：迭代中途换输入、反压时状态被覆盖。</strong>上游在 busy 期间更新操作数，或把 ready 直接接到输入有效，导致下一组数据覆盖正在迭代的寄存器；连续流时结果对错交替。正确做法是给输入加锁存或握手：忙时 ready 拉低，操作数只在启动拍采样；复位要能中止迭代并把状态机与计数清零；下游反压时要保存结果寄存器，不能因为输出未取走就启动下一次计算。 </p><h2 id="七、工程落地与验收" tabindex="-1">七、工程落地与验收 <a class="header-anchor" href="#七、工程落地与验收" aria-label="Permalink to &quot;七、工程落地与验收&quot;">​</a></h2><p> 迭代算术的验证核心是“位精确参考模型、边界用例、吞吐/延迟协议”三件事。先用 Python 或 C 写一份与 RTL 位宽、舍入、截断、饱和完全一致的定点参考模型，对随机向量与边界向量逐位比对；再覆盖除零、最小/最大输入、接近 1 的商、开方输入 0 与满量程、CORDIC 的象限边界与零向量；最后用带反压的随机激励验证 valid/ready 协议、延迟拍数与结果不丢不重。综合后读报告确认没有意外推断出乘法器或大组合除法，并核对关键路径是否落在预算内。若使用 IP，则把 IP 的延迟配置、位宽与参考模型对齐，别用默认配置直接替换自研模块。 </p><ol class="steps"><li><b>先定格式与范围：</b>明确输入/输出的 Q 格式、整数位与保护位、饱和或回绕，以及除零与超范围行为。</li><li><b>写位精确参考模型：</b>使用与 RTL 相同的移位、截断与舍入规则，不用浮点结果直接当期望值。</li><li><b>画状态机与拍数表：</b>列出 IDLE、INIT、ITER、DONE 各拍的寄存器更新与输出有效时刻。</li><li><b>处理范围与象限：</b>除法做归一化或饱和，开方做输入对齐，CORDIC 做象限折叠与增益补偿，向量模式处理零向量。</li><li><b>加输入握手与输出保持：</b>busy 时锁住操作数，输出未取走时不启动下一次计算；复位可中止并清状态。</li><li><b>随机与边界对拍：</b>覆盖全 0、全 1、最小/最大、除零、象限轴与背靠背请求，统计最大误差与失配数。</li><li><b>核对综合报告：</b>检查是否意外生成组合除法/开方、乘法器或锁存器；确认 DSP/FF/LUT 与关键路径符合预算。</li><li><b>上板或门级复测：</b>用已知向量在目标频率下测吞吐、延迟与误差，确认反压和复位行为与仿真一致。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] J. E. Volder, <em>The CORDIC Trigonometric Computing Technique</em> (IRE Transactions on Electronic Computers, EC-8(3), 1959)</strong>：CORDIC 旋转与向量模式的原始论文，增益与收敛范围的推导来源。</li><li><strong>[A] AMD/Xilinx, <em>Divider Generator LogiCORE IP Product Guide</em> (PG151)</strong>：Radix-2 非恢复余数除法、高基数预缩放除法、延迟与吞吐配置；具体接口与延迟以所用 IP 版本为准。</li><li><strong>[A] AMD/Xilinx, <em>CORDIC v5.0 Data Sheet</em> (DS858) 与 CORDIC IP 文档</strong>：旋转/向量/双曲/开方模式、粗旋转、幅度补偿、迭代次数与输出舍入选项。</li><li><strong>[B] B. Parhami, <em>Computer Arithmetic: Algorithms and Hardware Designs</em> (2nd ed., Oxford University Press, 2010)</strong>：恢复/非恢复除法、逐位开方与迭代算术的通用教材参考。</li><li><strong>[C] 定点 DSP 与数值分析教材/应用笔记</strong>：Q 格式、舍入与截断误差、条件数与迭代收敛分析；具体误差界需按所选字长与算法推导。</li><li><strong>[D] 示例与可运行算例</strong>：除法/开方与 CORDIC 误差由本机 Python 脚本实跑得出；未在目标 FPGA 上综合，实际资源、频率与位宽取舍需以综合报告与实测为准。</li></ul><p> 本文的误差数字只对应脚本中的字长、迭代次数与测试范围，不能直接外推为任意位宽或任意角度的精度保证；CORDIC 在双曲模式、开方模式或高精度模式下还需要额外的收敛证明与重复迭代处理，本文未展开。除法/开方的迭代次数与输出位宽、内部保护位的关系也需按具体 Q 格式重新推导。上板前应以位精确模型对拍、综合报告核对与目标频率下的脚本文档为证据；若使用 AMD/Intel 现成 IP，则以其版本对应的延迟、接口与精度配置为准。 </p>`,35)])])}const m=a(r,[["render",i]]);export{C as __pageData,m as default};
