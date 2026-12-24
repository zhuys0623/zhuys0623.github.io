import{_ as e,o as a,c as n,a6 as s}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"SOC 报告与主机交互：平滑、满充满放与状态机","description":"讲清 SOC 从内部估计到主机读数之间的滤波、跳变、满充满放学习与状态机设计：对比原始输出、EMA 与斜坡限幅加端点锁存，用可运行仿真实例与失效复盘给出可复算的调参方法与验证清单。","frontmatter":{"title":"SOC 报告与主机交互：平滑、满充满放与状态机","description":"讲清 SOC 从内部估计到主机读数之间的滤波、跳变、满充满放学习与状态机设计：对比原始输出、EMA 与斜坡限幅加端点锁存，用可运行仿真实例与失效复盘给出可复算的调参方法与验证清单。","outline":[2,3]},"headers":[],"relativePath":"gauge/02-algorithms/soc-reporting.md","filePath":"gauge/02-algorithms/soc-reporting.md","lastUpdated":1798101588000}'),r={name:"gauge/02-algorithms/soc-reporting.md"};function o(d,t,i,l,p,u){return a(),n("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">电量计 · 02 算法与策略 · SOC 报告层</div><h1>SOC 报告与主机交互：平滑、满充满放与状态机</h1><p class="doc-lead"> 电量计内部算出 1% 的误差，到了屏幕上可能变成“99% 卡住两分半”“100% 刚拔线就掉 97%”“静置一会儿又跳回 60%”。用户感知的不是估计精度，而是报告层的稳定性与自洽性。本页把内部估计、显示滤波与主机状态分开，比较三条平滑路线的代价，用可运行仿真实例与失效复盘说明满充满放为什么必须由事件状态机收尾，并给出与主机交互的验收清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> ALG-REPORT</span><span class="chip">维度：算法与策略 · 报告层</span><span class="chip">对象：1S 消费电子 / 可穿戴 / 手持机</span><span class="chip">接口：SBS 1.1 / I²C / SOC 中断</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “SOC 精度 ±2%”写在规格书里，用户却截图投诉：“充电器显示已充满，手机还停在 98% 两分钟”“拔掉充电器电量瞬间从 100% 变 97%”“放着不动电量从 64% 跳到 58% 又跳回来”。这些抱怨里，有些是内部估计误差，更多是<strong>报告层与主机各自为政</strong>：电量计把内部估计原样输出，主机按自己的规则取整、缓存、做电量条，充电 IC 又有一套满充标志。三个系统各说各话，屏幕上就出现了物理上不存在的“电量跳变”。 </p><p> 本页不重复 OCV 或库仑计的原理，而是补上从内部估计到主机读数之间的最后一段工程：哪些量该平滑、平滑会引入什么滞后、满充满放为什么不能靠滤波“自然收敛”、状态机如何处理静置重锚与充放电切换，以及主机侧应如何轮询和显示。读完后你应当能为一颗 1S 电量计写出可验收的报告策略，并用本页 Demo 复算它的最大步长与端点响应。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 内部估计与显示 SOC 要分开：内部估计保留连续值和置信度，显示值负责稳定与事件语义。平滑不能解决满充与放空——这两个端点必须由“满充/放空事件 + 锁存 + 退锁滞回”处理；普通区间用死区加斜坡限幅即可，α 越小越稳但滞后越大。只做 EMA 的产品，通常会在满充后卡在 98%–99%，在放空后迟迟不到 0%。 </p></div><h2 id="三层职责-内部估计、显示策略与主机语义" tabindex="-1">三层职责：内部估计、显示策略与主机语义 <a class="header-anchor" href="#三层职责-内部估计、显示策略与主机语义" aria-label="Permalink to &quot;三层职责：内部估计、显示策略与主机语义&quot;">​</a></h2><p> 先拆开三件常被混为一谈的事。第一层是<strong>内部估计</strong>：由 OCV 锚点、库仑积分或 IT 类算法给出的 SOC、SOH、可用容量与置信度；它的目标是“尽量接近真值”，允许连续变化，也允许在重锚时修正几百分点。第二层是<strong>报告策略</strong>：把内部估计映射成屏幕上的整数百分比、电量条与状态标志，要求单次跳变有界、充放电单调、满充满放语义正确。第三层是<strong>主机交互</strong>：主机在什么时机读、读哪几个寄存器、如何缓存、低电怎么处理、关机阈值与显示 0% 如何对齐。 </p><p> 三层各有各的验收指标。内部估计看误差分布与重锚后的收敛；报告策略看最大步长、端点响应时间与误跳变次数；主机交互看读数一致性、状态切换时延、低电关机是否提前提示。把三层混在一起调，常见结果是“为了平滑牺牲满充判定，为了满充判定把滤波关掉，最后两头都不达标”。下表给出三层各自的输入、输出与典型验收口径。 </p><div class="table-wrap"><table class="data"><caption>表 1 · SOC 从内部估计到屏幕的三层职责（条件：1S 锂电、1 Hz 级上报、主机轮询或中断唤醒；来源等级 D 的工程归纳）</caption><thead><tr><th>层次</th><th>输入</th><th>输出</th><th>主要指标</th><th>典型错误</th></tr></thead><tbody><tr><td>内部估计</td><td>电压、电流、温度、OCV 表、Q<sub>max</sub>、历史状态</td><td>连续 SOC、SOH、MaxError、置信度</td><td>误差分布、重锚后收敛时间、静置锚点偏差</td><td>把内部分量直接暴露给 UI；重锚跳变被当成真实耗电</td></tr><tr><td>报告策略</td><td>内部 SOC、充放电标志、满充/放空事件、故障标志</td><td>显示 SOC（整数或 0.5%）、状态、更新节奏</td><td>最大步长、端点响应、单调性、误跳变次数</td><td>只做 EMA 不做端点状态机；低频轮询丢事件</td></tr><tr><td>主机交互</td><td>显示 SOC、充电状态、低电阈值、关机电压</td><td>电量条、百分比、低电提示、关机决策</td><td>读取一致性、显示/关机对齐、重启保持</td><td>SOC 与充电标志分两次读导致矛盾；0% 时仍继续放电</td></tr></tbody></table></div><p> 接口层面还要对齐术语。SBS（Smart Battery System，智能电池系统）在 <em>Smart Battery Data Specification</em> 1.1 中定义了 <code>RelativeStateOfCharge()</code>（0x0D）、<code>AbsoluteStateOfCharge()</code>（0x0E）、<code>MaxError()</code>（0x0C）与 <code>BatteryStatus()</code>（0x16）等对象，并以 <code>FULLY_CHARGED</code>、<code>DISCHARGING</code>、<code>INITIALIZED</code> 等标志表达状态。很多“跳变”争议，最后发现是主机只读了 SOC 而没读状态标志：充电器已置满充，主机还在按放电曲线做趋势修正；或者电池还没初始化完，主机就把 0% 当成了真实空电。报告层要输出的不只是一个数，而是“数 + 语义 + 置信度”。 </p><h2 id="平滑的三条路线-ema、死区与斜坡限幅" tabindex="-1">平滑的三条路线：EMA、死区与斜坡限幅 <a class="header-anchor" href="#平滑的三条路线-ema、死区与斜坡限幅" aria-label="Permalink to &quot;平滑的三条路线：EMA、死区与斜坡限幅&quot;">​</a></h2><p> 平滑的本质是用“响应速度”换“稳定性”。最常用的一阶低通（EMA）写成 <code>y[k] = y[k−1] + α·(x[k] − y[k−1])</code>，时间常数约 <code>τ = Δt/α</code>；α 越小越平滑，但对斜坡输入的稳态滞后约 <code>R·τ</code>（R 是 SOC 变化速率，% / s），对阶跃的 95% 响应时间约 <code>3τ</code>。若电量计以 1 Hz 更新、α = 0.01，τ = 100 s，95% 响应要 300 s；在充电末期，用户看到的就是“充电器满了，显示还在 98% 慢慢爬”。 </p><p> 第二条路线是<strong>死区 + 斜坡限幅</strong>：显示值只朝内部估计移动，单步变化不超过 <code>Δmax</code>（例如 0.25%/s），且差值落在死区（例如 ±1%）内时不动。它不引入一阶滞后，而是把一次大跳变摊成一段匀速斜坡；跳变 4% 用 16 s 走完，肉眼看到的是数字连续滚动，而不是瞬间跳。代价是重锚修正会“迟到”十几秒，并且死区会带来约 ±1% 的稳态偏差。第三条是<strong>中值或限幅滤波</strong>：先剔除单点离群，再交给 EMA 或斜坡；它适合抑制采样毛刺，但无法处理持续数秒的重锚阶跃。 </p><pre><code>EMA：      y[k] = y[k−1] + α · (x[k] − y[k−1])
           时间常数 τ = Δt / α；95% 响应 ≈ 3τ
           斜坡输入稳态滞后 ≈ R · τ = R · Δt / α
斜坡限幅： step = clamp(x[k] − y[k−1], −Δmax, +Δmax)
           y[k] = y[k−1] + step（若 |x[k] − y[k−1]| &lt; deadband 则 step = 0）
端点事件： 满充/放空标志 → 直接置 100% / 0% 并锁存，不经过斜坡</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 三类平滑策略的适用条件与代价（条件：1 Hz 上报、显示分辨率 1%、内部重锚跳变 3%–6%；来源等级 D）</caption><thead><tr><th>策略</th><th>典型参数</th><th>重锚跳变表现</th><th>快充/快放滞后</th><th>端点表现</th><th>适用与不建议</th></tr></thead><tbody><tr><td>原始输出</td><td>无</td><td>1 s 内跳 3%–6%，与真实耗电不可区分</td><td>无</td><td>满充 100%、放空 0% 立即到位</td><td>仅用于调试日志；不建议直接给 UI</td></tr><tr><td>一阶 EMA</td><td>α = 0.01–0.05（τ = 20–100 s）</td><td>单步小，但重锚后拖尾 1–5 min</td><td>滞后 R·τ，快充时可达 1%–2%</td><td>满充后卡 98%–99%；放空后 0% 迟到 2–3 min</td><td>适合慢变、无端点事件的内部平滑；单独使用不建议</td></tr><tr><td>死区 + 斜坡限幅</td><td>死区 ±0.5%–1%；Δmax 0.1%–0.25%/s</td><td>跳变被摊成 10–30 s 匀速斜坡</td><td>无稳态滞后，仅死区偏差</td><td>必须配端点锁存；否则满充需等斜坡走完</td><td>适合作为报告层主策略；需处理临界抖动</td></tr><tr><td>中值/限幅 + 斜坡</td><td>3–5 点中值；再按上两行</td><td>剔除单点毛刺，不改变阶跃总量</td><td>窗口带来 2–5 s 延迟</td><td>依赖端点状态机</td><td>适合采样噪声大的低端 ADC；成本低</td></tr></tbody></table></div><p> 表 2 没有“最好”的一行，只有适用条件。消费电子 UI 通常能接受 10–30 s 的斜坡；电动工具或备电设备可能要求“拔充电器立即反映负载”，此时要缩短斜坡时间或采用双速率：中段慢、接近端点或检测到拔充时快。另一个容易忽略的输入是 SOC 的变化速率本身：在 2C 放电时，SOC 每秒掉 0.02% 左右（5000 mAh、10 A），1% 的显示分辨率本身就意味着每 50 s 才该跳一格；若 UI 每秒重绘并把内部 0.1% 的变化取整，噪声会让数字在两格之间来回闪。 </p><h2 id="满充满放-为什么必须由事件与锁存收尾" tabindex="-1">满充满放：为什么必须由事件与锁存收尾 <a class="header-anchor" href="#满充满放-为什么必须由事件与锁存收尾" aria-label="Permalink to &quot;满充满放：为什么必须由事件与锁存收尾&quot;">​</a></h2><p> 满充与放空是仅有的两个“物理端点”，它们的语义不是“内部估计刚好到 100% 或 0%”，而是“充电终止条件成立”或“放空条件成立”。以满充为例：恒流转恒压后，端电压到达上限但电流仍在下降；若此时用带载电压查表，极化压降会把它压低几到几十毫伏，显示 SOC 反而向 99% 回落。实际工程中，满充事件应综合充电器状态、截止电流、温度与电压窗口，置位后显示直接锁到 100%，并保持一段时间或保持到“放电开始且真实 SOC 掉出滞回带”才解除。 </p><p> 放空同理。很多产品把“显示 0%”与“欠压关机”对齐，但电量计的 SOC 估计在末端往往仍有误差，若等内部 SOC 自然走到 0，关机可能提前或滞后。更稳的做法是：欠压/放空事件成立时置显示 0% 并锁存，同时主机按预留电量（例如 3%–5%）执行优雅关机；不要试图用平滑滤波把 2% 慢慢“放到 0”。反过来说，如果用户一插充电器就让显示从 0% 跳回 5%，必须由充电事件解除锁存，而不是让斜坡去追一个还没校准的初值。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 报告层状态机（条件：1S 锂电、SBS 标志或等效内部标志可用、采样周期 1 s；来源等级 D）</caption><thead><tr><th>状态</th><th>进入条件</th><th>显示动作</th><th>退出条件</th></tr></thead><tbody><tr><td>INIT 初始化</td><td>上电复位或电池首次接入</td><td>若 OCV 静置有效，取查表 SOC 并标记“估计中”；否则显示上次保存值</td><td>首帧有效 SOC 就绪，且电流方向已判定</td></tr><tr><td>DISCHARGE 放电</td><td>放电电流持续超过阈值（如 50 mA、3 s）</td><td>死区 + 斜坡跟随内部估计；重锚修正同样走斜坡</td><td>电流反向持续 N s，或满充/放空事件置位</td></tr><tr><td>CHARGE 充电</td><td>充电电流持续超过阈值，且未满充</td><td>斜坡跟随；允许小步回落但禁止因重锚向下跳</td><td>电流低于阈值且未满充，或满充事件置位</td></tr><tr><td>FULL_LATCH 满充锁存</td><td>充电终止标志 / 截止电流成立（SBS 的 FULLY_CHARGED 或内部等效事件）</td><td>显示 100% 并保持；内部 SOC 仍可继续维护或校准</td><td>放电已持续且内部 SOC 低于滞回阈值（如 96%）并保持 N s</td></tr><tr><td>EMPTY_LATCH 放空锁存</td><td>欠压/放空事件成立（CEDV 判据、UVLO 或主机低电关机阈值）</td><td>显示 0%，停止平滑修正；主机进入优雅关机流程</td><td>检测到有效充电电流且内部 SOC 回到阈值（如 5%）以上</td></tr><tr><td>HOLD 故障保持</td><td>通信丢失、NTC 故障、过温或校验失败</td><td>保持最后有效显示值并置故障标志，不制造跳变</td><td>故障清除且重新获得有效静置或充电事件</td></tr></tbody></table></div><p> 把表 3 落到固件，只需要一个函数和几个计数器。下面这段 Python 骨架刻意省略了硬件寄存器与告警上报，只保留“事件优先于滤波”的关键路径：先判满充/放空事件，再处理锁存退出，最后才做死区与斜坡。生产代码还应加入去抖计数、故障状态与主机可读的诊断字；状态机本身不应改写内部估计，只改写显示值。 </p><pre><code>def report_soc(raw, prev, flags, dt):
    # flags: full_event, empty_event, charging, discharging, fault
    if flags.fault:
        return prev, &quot;HOLD&quot;
    if flags.full_event:
        return 100.0, &quot;FULL_LATCH&quot;          # 事件直接置位，不经过斜坡
    if flags.empty_event:
        return 0.0, &quot;EMPTY_LATCH&quot;           # 与主机低电关机对齐
    if state == &quot;FULL_LATCH&quot;:
        if raw &lt; 96.0 and discharging:      # 退锁滞回，建议再叠 30 s 去抖
            state = &quot;DISCHARGE&quot;
        else:
            return 100.0, state
    if state == &quot;EMPTY_LATCH&quot;:
        if charging and raw &gt; 5.0:
            state = &quot;CHARGE&quot;
        else:
            return 0.0, state
    target = raw
    if abs(target - prev) &lt;= 0.5:           # 死区
        return prev, state
    delta = max(-0.25 * dt, min(0.25 * dt, target - prev))
    return prev + delta, state              # 每秒最多 0.25%</code></pre><h2 id="可运行-demo-原始跳变、ema-与斜坡限幅加端点状态机" tabindex="-1">可运行 Demo：原始跳变、EMA 与斜坡限幅加端点状态机 <a class="header-anchor" href="#可运行-demo-原始跳变、ema-与斜坡限幅加端点状态机" aria-label="Permalink to &quot;可运行 Demo：原始跳变、EMA 与斜坡限幅加端点状态机&quot;">​</a></h2><p> 场景是一颗 1S 5000 mAh 设备的 9000 s 工况：先放电到 44%，再充电到 100%，恒压保持 10 min 后拔充放电，直到放空并保持。内部估计在 t = 900 s 发生一次 +5% 的静置重锚、在 t = 4200 s 发生一次 −4% 的充电重锚，平时叠有约 ±0.4% 的确定性“噪声”；满充事件在 t = 4600 s 置位，放空事件在 t = 8533 s 置位。代码比较三种报告策略：原始输出、EMA（α = 0.01）与“死区 ±1% + 斜坡 0.25%/s + 满/空锁存”。所有数值均为构造算例，目的不是模拟某颗芯片，而是把“跳变、滞后、端点”三件事放在同一时间轴上。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;SOC 报告层对比：原始估计 / 一阶 EMA / 斜坡限幅+端点状态机。&quot;&quot;&quot;
import math

DT = 1.0
DUR = 9000
T_FULL = 4600          # 满充标志置位时刻（此时真值到 100%）
T_EMPTY = 8533         # 放空标志置位时刻
ANCHORS = ((900, 5.0), (4200, -4.0))   # (时刻, 重锚后 raw 跳变量)
LATCH_EXIT = 96.0      # 满充锁存退出阈值：raw 低于它并处于放电才解除


def clamp(x, lo=0.0, hi=100.0):
    return max(lo, min(hi, x))


def truth_soc(t):
    if t &lt; 1800:
        return 80.0 - 0.02 * t                 # 放电 0.02 %/s
    if t &lt; 4600:
        return 44.0 + 0.02 * (t - 1800)        # 充电到 100%
    if t &lt; 5200:
        return 100.0                           # CV/满充保持 10 min
    return clamp(100.0 - 0.03 * (t - 5200))    # 放电到 0 后再保持


def raw_soc(t):
    &quot;&quot;&quot;电量计内部估计：真值 + 慢漂移 + 重锚跳变 + 测量噪声。&quot;&quot;&quot;
    bias = 0.0
    if t &lt; 900:
        bias = -5.0                            # 积分漂移，重锚前偏低
    elif t &lt; 3000:
        bias = 0.0
    elif t &lt; 4200:
        bias = 4.0 * (t - 3000) / 1200.0       # 充电期间估计逐渐偏大
    elif t &lt; 6000:
        bias = 0.0
    elif t &lt; 7000:
        bias = 3.0 * (t - 6000) / 1000.0
    noise = 0.25 * math.sin(t / 3.1) + 0.15 * math.sin(t / 0.7)
    return clamp(truth_soc(t) + bias + noise)


def lcg_noise(t):
    x = (1103515245 * (t + 12345) + 12345) &amp; 0x7FFFFFFF
    return (x / 0x7FFFFFFF - 0.5) * 0.4


raw = [clamp(raw_soc(t) + lcg_noise(t)) for t in range(DUR + 1)]
truth = [truth_soc(t) for t in range(DUR + 1)]


def ema_series(alpha):
    y = raw[0]
    out = [y]
    for t in range(1, DUR + 1):
        y += alpha * (raw[t] - y)
        out.append(y)
    return out


def proposed():
    &quot;&quot;&quot;零点 1% 死区 + 0.25%/s 斜坡限幅 + 满/空锁存。&quot;&quot;&quot;
    out = [raw[0]]
    full_latch = False
    empty_latch = False
    for t in range(1, DUR + 1):
        x = raw[t]
        prev = out[-1]
        target = prev
        if t == T_FULL:
            full_latch, empty_latch = True, False     # 满充事件：立即置 100
        if t == T_EMPTY:
            empty_latch, full_latch = True, False     # 放空事件：立即置 0
        if full_latch:
            if t &gt; T_FULL + 30 and x &lt; LATCH_EXIT:
                full_latch = False
            y = 100.0
        elif empty_latch:
            if x &gt; 5.0:
                empty_latch = False
            y = 0.0
        else:
            if abs(x - prev) &gt; 1.0:
                target = x                           # 超出 1% 死区才跟
            step = clamp(target - prev, -0.25, 0.25)  # 每秒最多变 0.25%
            y = clamp(prev + step)
        out.append(y)
    return out


def step_stats(series, skip=()):
    steps = [abs(series[i] - series[i - 1]) for i in range(1, len(series)) if i not in skip]
    steps_sorted = sorted(steps)
    p999 = steps_sorted[int(0.999 * (len(steps_sorted) - 1))]
    return max(steps), p999


def first_time(series, cond, start):
    for t in range(start, DUR + 1):
        if cond(series[t]):
            return t - start
    return None


def rms(series):
    return math.sqrt(sum((series[t] - truth[t]) ** 2 for t in range(DUR + 1)) / (DUR + 1))


ema = ema_series(0.01)
prop = proposed()
series = {&quot;raw&quot;: raw, &quot;EMA(α=0.01)&quot;: ema, &quot;PROPOSED&quot;: prop}

print(f&quot;仿真 {DUR} s；满充标志 t={T_FULL} s，放空标志 t={T_EMPTY} s；重锚事件 {ANCHORS}&quot;)
print(f&quot;{&#39;算法&#39;:&lt;13}{&#39;最大步长&#39;:&gt;9}{&#39;P99.9步长&#39;:&gt;10}{&#39;RMS误差&#39;:&gt;9}{&#39;满充→99.5%&#39;:&gt;12}{&#39;放空→0.5%&#39;:&gt;11}&quot;)
for name, s in series.items():
    skip = (T_FULL, T_EMPTY) if name == &quot;PROPOSED&quot; else ()
    mx, p999 = step_stats(s, skip)
    f_lag = first_time(s, lambda v: v &gt;= 99.5, T_FULL)
    e_lag = first_time(s, lambda v: v &lt;= 0.5, T_EMPTY)
    print(f&quot;{name:&lt;13}{mx:&gt;9.2f}{p999:&gt;10.2f}{rms(s):&gt;9.2f}{str(f_lag)+&#39; s&#39;:&gt;12}{str(e_lag)+&#39; s&#39;:&gt;11}&quot;)
print(&quot;PROPOSED 在满充/放空事件上的瞬时跳变：&quot;,
      f&quot;{abs(prop[T_FULL]-prop[T_FULL-1]):.2f}% / {abs(prop[T_EMPTY]-prop[T_EMPTY-1]):.2f}%&quot;)

print(&quot;\\n关键时点显示值（标注项为期望行为）：&quot;)
print(f&quot;{&#39;时刻/事件&#39;:&lt;22}{&#39;真值&#39;:&gt;7}{&#39;raw&#39;:&gt;8}{&#39;EMA&#39;:&gt;8}{&#39;PROPOSED&#39;:&gt;10}&quot;)
checks = [(0, &quot;初始（raw 偏低 5%）&quot;), (900, &quot;第 1 次重锚后 1 s&quot;), (960, &quot;重锚后 60 s&quot;),
          (4200, &quot;第 2 次重锚后 1 s&quot;), (4600, &quot;满充标志置位&quot;), (4900, &quot;满充后 300 s&quot;),
          (5201, &quot;拔充/放电开始&quot;), (5300, &quot;放电 100 s&quot;), (8533, &quot;放空标志置位&quot;), (8700, &quot;放空后 167 s&quot;)]
for t, label in checks:
    print(f&quot;{label+&#39; t=&#39;+str(t):&lt;22}{truth[t]:&gt;7.1f}{raw[t]:&gt;8.2f}{ema[t]:&gt;8.2f}{prop[t]:&gt;10.2f}&quot;)</code></pre><p> 运行 <code>python reporting_demo.py</code>，输出如下。观察时先看“最大步长 / P99.9 步长 / RMS 误差 / 满充→99.5% / 放空→0.5%”五列，再看关键时点表：正是在满充、拔充后 100 s 与放空三个时刻，三种策略的差别最大。 </p><pre><code>仿真 9000 s；满充标志 t=4600 s，放空标志 t=8533 s；重锚事件 ((900, 5.0), (4200, -4.0))
算法                最大步长   P99.9步长    RMS误差    满充→99.5%    放空→0.5%
raw               4.62      0.50     1.90         0 s        0 s
EMA(α=0.01)       0.06      0.06     2.56       155 s      201 s
PROPOSED          0.25      0.25     1.82         0 s        0 s
PROPOSED 在满充/放空事件上的瞬时跳变： 0.94% / 1.00%

关键时点显示值（标注项为期望行为）：
时刻/事件                      真值     raw     EMA  PROPOSED
初始（raw 偏低 5%） t=0        80.0   75.06   75.06     75.06
第 1 次重锚后 1 s t=900       62.0   61.99   59.03     57.81
重锚后 60 s t=960           60.8   61.38   60.08     61.31
第 2 次重锚后 1 s t=4200      92.0   91.91   93.65     95.06
满充标志置位 t=4600           100.0   99.97   98.08    100.00
满充后 300 s t=4900        100.0  100.00   99.80    100.00
拔充/放电开始 t=5201          100.0   99.89   99.87    100.00
放电 100 s t=5300          97.0   97.03   98.83    100.00
放空标志置位 t=8533             0.0    0.21    2.98      0.00
放空后 167 s t=8700          0.0    0.00    0.65      0.00</code></pre><p> 逐项读这张输出。原始输出最大单步 4.62%，正是 t = 900 s 的 +5% 重锚跳变在 1 s 内完成；P99.9 步长 0.50% 说明平时噪声也会让整数显示每秒变动；它的优点是满充/放空零延迟。EMA（α = 0.01）把最大步长压到 0.06%，但满充标志置位时显示只有 98.08%，要 155 s 才到 99.5%，300 s 时仍停在 99.80%——这就是“充电器满了，手机还显示 98%”的来源；放空后也要 201 s 才到 0.5%。而且拔充后 100 s，真值已到 97.0%，EMA 还显示 98.83%，比原始值滞后约 1.8%。 </p><p> 斜坡 + 锁存的 PROPOSED 在普通区间把最大步长压到 0.25%，满充/放空事件直接到位；代价是重锚修正要走一小段斜坡：t = 900 s 后 1 s 显示 57.81%（raw 61.99%），约 17 s 后才追上；t = 4200 s 后 1 s 显示 95.06%（raw 91.91%），同样约 13 s 追上。另一个代价是满充锁存：拔充后前 133 s 仍显示 100%（t = 5300 s 时真值 97.0%）；这是为了消除“100% 立刻掉 97%”而故意保留的滞回。它的全程 RMS 1.82% 只比原始输出 1.90% 略好，说明平滑的主要收益不是降低 RMS，而是把用户可见的跳变变成可控斜坡——用 RMS 单独评估报告层会得出错误结论。 </p><h2 id="失效反例-满充卡-99-、放空迟到三分钟" tabindex="-1">失效反例：满充卡 99%、放空迟到三分钟 <a class="header-anchor" href="#失效反例-满充卡-99-、放空迟到三分钟" aria-label="Permalink to &quot;失效反例：满充卡 99%、放空迟到三分钟&quot;">​</a></h2><p><strong>现象：</strong>某可穿戴产品在实验室用“EMA α = 0.01”作为报告层，充电座绿灯亮起时 App 仍显示 98%，约 2.5 min 后才到 99%，期间用户反复插拔充电线；低电关机时，壳体已停止工作，App 最后一条记录显示 3%。<strong>根因：</strong>报告层没有区分“内部估计”与“端点事件”，把满充与放空都交给了滤波自然收敛。按 Demo 的同一组参数：满充事件置位时内部已达 99.97%，EMA 输出仅 98.08%，到 99.5% 需 155 s；放空事件置位时内部 0.21%，EMA 仍为 2.98%，到 0.5% 需 201 s。更糟的是，主机把“SOC 低于 3%”作为关机提示，结果在显示 3% 时实际已经 0%，提示与关机同时发生，用户没有任何缓冲。 </p><p><strong>验证：</strong>把现场日志按 1 Hz 重放到同一段代码，标出满充事件、拔充时刻与放空事件，分别统计“事件→显示 99.5%/0.5% 的时延”“拔充后 60 s/100 s 的显示值”“两次重锚的单步跳变”。重放结果与 Demo 同一量级：EMA 在满充与放空分别滞后 155 s 与 201 s；原始输出在重锚时单步 4.62%，且拔充后 100 s 显示 97.03%，与真值一致但跳变明显。<strong>对策：</strong>① 满充与放空改由事件直接置位并锁存，退锁加 96%/5% 滞回与 30 s 去抖；② 普通区间用死区 ±0.5%–1% 加 0.1–0.25%/s 斜坡；③ 主机把低电提示提前到 10%–15%，关机阈值与显示 0% 分开定义；④ App 侧在满充锁存期间不再按内部估计向下取整显示；⑤ 回归用例必须包含本 Demo 这类“重锚 + 满充 + 放空”组合，而不仅是恒流放电精度。 </p><p><strong>边界：</strong>锁存不是越久越好。把满充退锁阈值设到 99%，拔充后只要噪声让 raw 低于 99% 就会提前解锁，又回到“100% 立刻掉”；把阈值压到 90%，则会出现“从 100% 直接跳到 90%”的观感。一般取 2%–4% 的滞回带，并叠加放电量或时间去抖；具体数值要用真实负载与用户可接受度去调，而不是照抄一个常数。 </p><h2 id="主机交互-中断、一致性与低电对齐" tabindex="-1">主机交互：中断、一致性与低电对齐 <a class="header-anchor" href="#主机交互-中断、一致性与低电对齐" aria-label="Permalink to &quot;主机交互：中断、一致性与低电对齐&quot;">​</a></h2><p> 主机侧最常见的问题不是滤波算法，而是<strong>读取时机与读取顺序</strong>。SBS 的 SOC、电流、电压与状态是不同对象；若主机先读 SOC 再读状态，中间隔了几十毫秒，恰逢满充或拔充事件，就会得到“SOC 100% 但 DISCHARGING 置位”的矛盾组合，UI 显示充电图标与放电百分比同时出现。正确做法是尽量一次突发事件后连续读取“状态 + SOC + 电流”，以状态字作为同一帧的版本标记；或者在电量计支持时使用 SOC 变化中断（如 bq27426 的可配置 SOC 中断与 GPOUT 开漏输出），主机在中断后读取，减少无意义轮询与竞态。 </p><p> 轮询频率也要与显示和内部更新节奏匹配。内部 SOC 可能 1 Hz 甚至更快更新，但屏幕以 1% 分辨率显示、每秒重绘一次并无必要；把上层刷新降到 0.5–1 Hz，并在 UI 侧做“同一整数不重绘”，比把滤波 α 调得很小更有效。反过来，如果主机每 10 s 才读一次，那么任何 1 s 级的重锚斜坡都看不到，用户看到的就是 10 s 一次的跳跃；此时要么提高轮询频率，要么在电量计内部完成斜坡并缓存显示值，保证主机每次读到的都是已平滑的值。 </p><p> 低电与关机必须与显示策略对齐。建议把电量区间分成三段：正常区（15%–100%）按表 2 策略平滑；预警区（5%–15%）允许更快响应、优先显示真实下降趋势；关机区（0%–5%）由主机预留电量接管，显示 0% 可与“准备关机”同时出现，但不应在显示 5% 时突然断电。若产品支持长期待机，报告层还要处理“保存 SOC 跨重启”：上电时若 OCV 静置有效，应以查表值校正保存值；若带载上电，先显示保存值并将 MaxError 置高，待第一次有效锚点后再解除“估计中”标记。 </p><ol class="steps"><li><b>先定义事件，再调滤波。</b>把满充、放空、重锚、充电插入、拔充、故障六类事件写进接口；每个事件都要规定显示动作与是否锁存，不要用“α 调小一点”代替状态机。</li><li><b>锁定显示语义。</b>显示 100% 只能在满充锁存期间出现；显示 0% 必须与放空/欠压事件一致；中段允许斜坡，但单步不超过用户可感知阈值（通常 0.2–0.5%/s）。</li><li><b>定义退锁滞回与去抖。</b>满充退锁用 raw 低于 96% 且放电持续 ≥30 s；放空解除用充电电流有效且 raw 回到 5% 以上；所有阈值写成可配置参数并记录版本。</li><li><b>让主机读到一致的一帧。</b>状态、SOC、电流、温度同一批次读取；以状态字作为有效性标记；中断驱动优先于固定高频轮询。</li><li><b>把重锚信息透传为“诊断”而非“跳变”。</b>记录内部 raw 与显示值的差、最近一次锚点类型与时间；用户界面平滑，但日志必须保留原始值，便于现场追因。</li><li><b>用五类工况验收。</b>正常充放、满充保持、拔充瞬间、放空关机、静置重锚；每类至少各跑 3 次，统计最大步长、端点时延、单调性与主机显示截图。</li></ol><div class="callout tip"><div class="callout-title">调参顺序的实用建议</div><p> 先把状态机与端点事件做对（哪怕中段先不平滑），再调死区与斜坡，最后才比较 EMA 的时间常数。原因是端点体验由事件决定，而中段稳定性只是观感；顺序反了，就会用越来越小的 α 去掩盖满充/放空没处理的问题，最后把整个报告层拖成慢半拍。对低端 MCU，死区 + 斜坡只需要一个比较和一次加减，比 EMA 的乘法还便宜。 </p></div><p> 报告层做稳之后，SOC 的精度问题才真正回到算法层：重锚为什么跳 5%、满充判定为什么晚 2 min，应分别到 <a href="/gauge/02-algorithms/ocv-soc.html">OCV 查表与电压相关法</a>、<a href="/gauge/02-algorithms/impedance-track.html">Impedance Track 阻抗追踪</a> 与 <a href="/gauge/06-validation/accuracy-test.html">精度测试与验收</a> 里找根因；与主机通信和寄存器读取的事务细节见 <a href="/gauge/09-field/communication.html">通信与协议排障</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的仿真参数（α = 0.01、死区 ±1%、斜坡 0.25%/s、满充退锁 96%）是为了让对比可复算而设定的构造值，不是任何芯片的出厂默认或推荐规格；真实产品应按电芯、UI 刷新率、主机轮询方式与本页 Demo 的复算结果自行定参。SBS 的对象编号与状态标志以 <em>Smart Battery Data Specification</em> 最新版本为准；不同厂商的寄存器映射、满充判定条件与 SOC 中断行为不同，落到具体器件时必须核对数据手册与 TRM。截至 2026-12 的公开资料如下，具体实现以各原厂最新文档为准。 </p><ol><li>Smart Battery System Implementers Forum, <em>Smart Battery Data Specification</em>, Revision 1.1, 1998（RelativeStateOfCharge、MaxError、BatteryStatus 与满充/放电标志语义）。（来源等级 C；规范文本）</li><li>Texas Instruments, <em>bq27426 System-Side Impedance Track Fuel Gauge Datasheet</em>, SLUSC91F（可配置 SOC 中断、GPOUT、SLEEP/SHUTDOWN 模式与供电条件）。（来源等级 A）</li><li>Texas Instruments, <em>BQ40Z50-R5 Technical Reference Manual</em>, SLUUCN4B（电量计状态机、静置与满充/放空相关标志的工程语义）。（来源等级 A）</li><li>Texas Instruments, <em>Quick-Start Guide for bq27426 Fuel Gauge</em>, 2017（电量计上电初始化、SOC 中断与主机读取流程；公开编号与 PDF 链接以 TI 官网为准）。（来源等级 B）</li><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq2750x Family</em>, SLUA450（内部 SOC 估计与锚定行为，供理解报告层输入）。（来源等级 B）</li><li>本库 <a href="/gauge/02-algorithms/ocv-soc.html">OCV 查表与电压相关法</a>、<a href="/gauge/02-algorithms/coulomb-counting.html">库仑计数法</a>、<a href="/gauge/09-field/communication.html">通信与协议排障</a> 与 <a href="/gauge/06-validation/accuracy-test.html">精度测试与验收</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,42)])])}const m=e(r,[["render",o]]);export{h as __pageData,m as default};
