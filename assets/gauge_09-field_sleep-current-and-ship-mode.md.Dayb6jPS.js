import{_ as e,o as a,c as o,a6 as d}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"休眠漏电、Ship Mode 与整机静态功耗排查","description":"从整机暗电流到电量计休眠模式逐层排查：讲清 Ship Mode、周期唤醒、电芯自放电与宿主漏电的测量方法和常见误区，给出 3000 mAh 设备的 90 天功耗预算、µA 级测量误差分析与可复算 Demo。","frontmatter":{"title":"休眠漏电、Ship Mode 与整机静态功耗排查","description":"从整机暗电流到电量计休眠模式逐层排查：讲清 Ship Mode、周期唤醒、电芯自放电与宿主漏电的测量方法和常见误区，给出 3000 mAh 设备的 90 天功耗预算、µA 级测量误差分析与可复算 Demo。","outline":[2,3]},"headers":[],"relativePath":"gauge/09-field/sleep-current-and-ship-mode.md","filePath":"gauge/09-field/sleep-current-and-ship-mode.md","lastUpdated":1798101588000}'),A={name:"gauge/09-field/sleep-current-and-ship-mode.md"};function n(s,t,r,i,h,u){return a(),o("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">电量计 · 09 现场与排障 · 休眠与静态功耗</div><h1>休眠漏电、Ship Mode 与整机静态功耗排查</h1><p class="doc-lead"> 产品标称“待机 90 天”，放了一个月就没电；翻开原理图，电量计手册写着睡眠 9 µA、关断 0.6 µA，怎么看都不像元凶。问题往往不在芯片本身，而在“µA 级预算、mA 级唤醒脉冲、上拉与分压的隐蔽支路”叠在一起，再被万用表 µA 档的负担电压与失调掩盖。本页从 Ship Mode 的语义讲到 90 天功耗预算、µA 级测量方法与上拉漏电反例，并给出一段可复算的 Python 账本。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FIELD-SLEEP</span><span class="chip">维度：现场与排障 · 低功耗</span><span class="chip">对象：1S 消费电子 / 可穿戴 / 手持设备</span><span class="chip">主题：Ship Mode / 休眠 / 静态功耗测量</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 低功耗排查最常见的开场是：“电量计睡眠电流只有 9 µA，为什么整机待机还是几百 µA？”接着工程师把万用表打到 µA 档，串在电池与主板之间，读数 0.0 µA 或 300 µA 乱跳，设备一唤醒还黑屏重启。这个场景里同时存在三个问题：预算没有先算清、测量方法选错、休眠支路没逐条断开。更隐蔽的是“出厂运输态”：电量计进入 Ship Mode 后关掉了内部 LDO，但主机侧 I²C 上拉仍然挂着 3.3 V，电流经上拉与 ESD 钳位二极管倒灌进电量计，实测从 0.6 µA 变成几百 µA。 </p><p> 本页面向做整机低功耗与电量计联调的硬件、固件与测试工程师，按“预算 → 测量 → 支路 → 状态机”的顺序展开；读完应能独立完成 90 天待机预算、µA 级实测与 Ship Mode 漏电定位。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 在 3000 mAh 设备上，90 天待机只允许约 69 µA 的平均电流，而 25 ℃ 下 1%/月的电芯自放电就等效约 41 µA。电量计睡眠 9 µA 并不是唯一的大头：一次 50 mA、20 ms、每 30 s 一次的唤醒脉冲平均就是 33 µA；一个常开的 100 kΩ/10 kΩ NTC 分压是 30 µA；一根 10 kΩ I²C 上拉在电量计断电时倒灌可达 270 µA。先算预算、再分轨实测、最后查状态与上拉，顺序不能反。 </p></div><h2 id="四种-漏电-先分开-自放电、电量计自耗、系统待机与休眠支路" tabindex="-1">四种“漏电”先分开：自放电、电量计自耗、系统待机与休眠支路 <a class="header-anchor" href="#四种-漏电-先分开-自放电、电量计自耗、系统待机与休眠支路" aria-label="Permalink to &quot;四种“漏电”先分开：自放电、电量计自耗、系统待机与休眠支路&quot;">​</a></h2><p> “电池放着自己没电”并不等于“有漏电”。第一类是<strong>电芯自放电</strong>，由电解液副反应、界面副反应与电子漏导决定，与 SOC、温度强相关，25 ℃ 下典型为每月 1%–3% 量级，高温与高 SOC 会显著加快；它无法靠改电路消除，只能通过降低存储温度、控制出货 SOC 来管理。第二类是<strong>电量计自身功耗</strong>，取决于 NORMAL、SLEEP、SHUTDOWN/SHIP 等模式，手册通常给出典型值并标注测试条件。第三类是<strong>系统待机电流</strong>，包括 MCU 深睡、LDO 静态、存储器、传感器与周期唤醒的平均开销。第四类是<strong>休眠支路漏电</strong>，包括上拉/分压常开、GPIO 倒灌、ESD 钳位、电容漏电与 PCB 污染。 </p><p> 这四类必须分开测，因为处理方式完全不同：自放电靠存储条件管理；电量计自耗靠模式与器件选型；系统待机靠电源树与占空比；休眠支路靠开关或上拉改接。下表给出量级与测量口径。注意电流会随电压、温度、SOC 与器件个体变化，表中的数字只用于建立量级感，具体项目以对应数据手册与你自己的实测为准。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 四类“漏电”的来源、量级与测量方式（条件：25 ℃ 附近；3000 mAh 级单节锂电；来源等级 A/D，量级为典型示意）</caption><thead><tr><th>来源</th><th>典型量级</th><th>随条件变化</th><th>推荐测量</th><th>常见误区</th></tr></thead><tbody><tr><td>电芯自放电</td><td>约 1%–3% 电量/月，等效 25–80 µA 量级（3000 mAh）</td><td>温度、SOC、循环历史、存储时间</td><td>长期静置称重式/库仑式对比；同批次对照样</td><td>把它算进电路漏电；只测一颗电芯代表批次</td></tr><tr><td>电量计自耗</td><td>NORMAL 数十 µA；SLEEP 约 9 µA；SHUTDOWN 约 0.6 µA（典型，条件见手册）</td><td>模式、测量电阻、负载阈值、温度</td><td>手册读数 + 分轨电流表；确认状态寄存器</td><td>把 SLEEP 当 SHUTDOWN；低载未达 SLEEP 门限</td></tr><tr><td>系统待机</td><td>MCU 深睡 2–10 µA；LDO 静态 1–5 µA；周期唤醒平均 10–400 µA</td><td>唤醒周期、占空比、外设供电域</td><td>高动态范围电流分析仪/源表；脉冲积分</td><td>只看静态电流，忽略毫秒级唤醒脉冲</td></tr><tr><td>休眠支路漏电</td><td>分压 10–30 µA；上拉倒灌 100–500 µA；漏电电阻 1–50 µA</td><td>供电轨是否关闭、引脚电平、湿度与污染</td><td>逐支路断开的差分测量；热像与红外辅助</td><td>只量总电流，不逐轨/逐支路二分定位</td></tr></tbody></table></div><p> 关于电量计自耗，TI bq27426 的数据手册给出了一个便于建立量级感的例子：NORMAL 模式典型 50 µA、SLEEP 模式典型 9 µA、主机命令进入的 SHUTDOWN 模式典型 0.6 µA；测试条件为 <code>T<sub>A</sub> = 30 ℃</code>、<code>V<sub>REGN</sub> = 3.6 V</code>（典型值），且部分低功耗参数注明“由设计保证、非量产测试”。ADI MAX17201 系列则给出活动约 18 µA、休眠约 9 µA 的典型量级（MAX172x5 为 25 µA / 12 µA），可见“µA 级”是这一类器件的共同水平，但各模式的定义与测试条件不同，不能直接横向比较，更不能拿 0.6 µA 去要求一个没有 SHUTDOWN 的模式。 </p><h2 id="ship-mode-不是普通关机-而是出厂运输态" tabindex="-1">Ship Mode：不是普通关机，而是出厂运输态 <a class="header-anchor" href="#ship-mode-不是普通关机-而是出厂运输态" aria-label="Permalink to &quot;Ship Mode：不是普通关机，而是出厂运输态&quot;">​</a></h2><p> 在电池包与便携设备里，Ship Mode（ship 模式）通常指为运输、仓储与货架期设计的深度低功耗态：电量计或电池保护芯片关闭内部 LDO 与部分检测电路，只保留极少数唤醒源，整机消耗降到亚 µA 到数 µA 量级。它解决的是“产品在仓库或物流途中放置数周至数月，不能被电量计与主机慢慢耗光”的问题，与用户长按关机是两件事。不同厂商实现不同：有的电池包侧电量计支持由主机通过 MAC 命令进入 SHIP/SHELF 模式，并可由充电器接入或 GPIO 电平唤醒；有的器件只有 SHUTDOWN，需要靠重新上电退出。设计时必须以具体器件的数据手册与 TRM 为准。 </p><p> Ship Mode 有三个常被忽略的语义。第一，<strong>退出条件</strong>：插入充电器、按下按键、拉低某个 GPIO 还是主机写寄存器，决定了产线与用户如何唤醒；如果唤醒后电量计没有重新初始化，主机可能读到错误 SOC。第二，<strong>学习值是否保留</strong>：很多电量计把 Q<sub>max</sub>、阻抗表与部分配置放在 RAM 中，依靠持续供电维持；进入 SHUTDOWN/SHIP 后掉电，再次上电会回到初始或默认值，需要重新学习。以 bq27426 为例，只要电量计持续供电，学习值在 NORMAL 与 SLEEP 模式间保持；电池被移除或强制进入 SHUTDOWN 时，学习值与已配置参数会丢失，上电后 <code>ITPOR</code> 置位提示算法重新初始化。第三，<strong>Ship Mode 只解决系统电流，不解决自放电</strong>：即便电量计与主机降到 1 µA，3000 mAh 电芯在 25 ℃ 下每月 1% 的自放电仍等效约 41 µA，是长期货架寿命的主要项。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 3000 mAh 设备 90 天待机预算（目标总损失 ≤5%；自放电按 25 ℃、1%/月假设；系统各电流为构造预算值）</caption><thead><tr><th>项目</th><th>电流 / 等效</th><th>90 天损失</th><th>说明</th></tr></thead><tbody><tr><td>电量计 SLEEP（bq27426 典型）</td><td>9.0 µA</td><td>19.4 mAh</td><td>TA = 30 ℃、V<sub>REGN</sub> = 3.6 V 典型值；量产分散需留裕量</td></tr><tr><td>MCU 深睡 + RTC</td><td>6.0 µA</td><td>13.0 mAh</td><td>保留唤醒源与 RTC 的预算</td></tr><tr><td>LDO 静态电流</td><td>3.0 µA</td><td>6.5 mAh</td><td>轻载效率不是关键，静态电流才是</td></tr><tr><td>分压 / 上拉常开</td><td>2.0 µA</td><td>4.3 mAh</td><td>假设已做低功耗改接；未改接时见后文反例</td></tr><tr><td>负载开关与 PCB 漏电</td><td>1.0 µA</td><td>2.2 mAh</td><td>含开关关断漏电与湿度相关漏电</td></tr><tr><td>系统合计</td><td>21.0 µA</td><td>45.4 mAh（1.5%）</td><td>连续待机 90 天</td></tr><tr><td>电芯自放电</td><td>约 41.1 µA 等效</td><td>90.0 mAh（3.0%）</td><td>25 ℃、1%/月的假设；高温/高 SOC 会更差</td></tr><tr><td>合计</td><td>—</td><td>135.4 mAh（4.5%）</td><td>距离 5% 目标只剩 0.5 个百分点，几乎无裕量</td></tr></tbody></table></div><p> 这张预算表有两个反直觉结论。第一，<strong>自放电比电量计大得多</strong>：把电量计从 9 µA 换成 3 µA，90 天只省 15.6 mAh（0.5%），而自放电一项就是 90 mAh；如果产品要放 12 个月，仅自放电就可能损失 12%，再低功耗的电路也救不回来。第二，<strong>周期唤醒可能比电量计还大</strong>：50 mA 持续 20 ms、每 30 s 一次，平均电流 <code>50 mA × 0.02 s / 30 s = 33.3 µA</code>，已经超过电量计 SLEEP 的 9 µA；如果主机每 10 s 醒来一次，平均就是 100 µA，90 天损失 216 mAh（7.2%），直接吃掉全部预算。 </p><pre><code>E_avg = Σ(I_i × t_i) / T_period                         （占空比平均）
90 天损失 = E_avg × 2160 h
允许平均电流 = 3000 mAh × 5% / 2160 h = 69.4 µA（尚未扣自放电）
自放电等效电流 = 3000 mAh × 1% / 730 h = 41.1 µA
周期唤醒：50 mA × 20 ms / 30 s = 33.3 µA → 90 天 72.0 mAh
          50 mA × 20 ms / 10 s = 100.0 µA → 90 天 216.0 mAh
Ship 模式：1.2 µA → 90 天 2.6 mAh（0.1%），但自放电仍是 90 mAh</code></pre><h2 id="测准-μa-与脉冲-工具选错-结论全错" tabindex="-1">测准 µA 与脉冲：工具选错，结论全错 <a class="header-anchor" href="#测准-μa-与脉冲-工具选错-结论全错" aria-label="Permalink to &quot;测准 µA 与脉冲：工具选错，结论全错&quot;">​</a></h2><p> 低功耗电流跨越 5–6 个数量级：休眠 0.6 µA、待机 20 µA、周期唤醒峰值 50–80 mA。任何单一量程的仪器都难以同时覆盖，而测量方法本身会改变被测电路。最常见的错误是把普通万用表打到 µA 档串在电池与主板之间：µA 档内部串联的分流电阻通常为数十到上千欧姆，设备一旦唤醒拉 50 mA，就会在表上产生几伏到几十伏的负担电压，轻则读数溢出，重则设备欠压复位、黑屏重启，数据完全不可用。 </p><p> 反过来，用低阻值分流器配示波器看脉冲很合适，却测不准 0.6 µA：10 Ω 分流器上 0.6 µA 只有 6 µV，远低于示波器噪声；若为了 µA 级把分流器加到 100 kΩ，50 mA 时又会产生几千伏压降。可行的组合是：<strong>µA 级静态</strong>用高输入阻抗表计、源表（SMU）或低功耗电流分析仪，并确认负担电压在休眠时远小于 50 mV；<strong>脉冲与峰值</strong>用低阻分流器配示波器；<strong>长期平均</strong>用库仑计记录仪或电池模拟器累计电荷。任何方法都要同时记录电压与温度，否则算出的电流不可比。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 低功耗电流测量方法对照（条件：0.6 µA–80 mA 动态范围、3.0–3.7 V 单节锂电；具体指标以仪器手册为准；来源等级 D）</caption><thead><tr><th>方法</th><th>优势</th><th>局限 / 风险</th><th>适用场景</th></tr></thead><tbody><tr><td>万用表 µA 档串联</td><td>简单、分辨率高（0.01–0.1 µA 量级）</td><td>负担电压高；唤醒脉冲会过载、掉电或复位；自动换挡瞬断</td><td>仅适合设备保持休眠的静态摸底</td></tr><tr><td>源表 / 电池模拟器（自动量程）</td><td>可覆盖 µA 到 mA，输出可编程，长期记录方便</td><td>量程切换瞬态；环路响应与输出电容影响脉冲；价格高</td><td>整机静态与平均电流、自动化测试</td></tr><tr><td>低阻分流器 + 示波器/采集卡</td><td>带宽高，能看 20 ms 唤醒脉冲与尖峰</td><td>µA 级分辨率不足；分流器与探头噪声、热电势；需手动积分平均</td><td>脉冲形态、峰值、占空比验证</td></tr><tr><td>高动态范围电流分析仪 / 库仑计</td><td>自动量程、直接给出平均与电量，适合长时间</td><td>设备成本；采样窗口与软件滤波要核对；接地与共模</td><td>90 天/30 天长期平均、脉冲占空比</td></tr><tr><td>分轨/分域测量</td><td>把电量计、MCU、LDO、上拉分开量，直接定位</td><td>改板或飞线引入寄生；地线压降影响读数</td><td>定位“谁在漏”的首选，先分轨再合总</td></tr></tbody></table></div><h2 id="可运行-demo-90-天预算、脉冲唤醒与上拉漏电" tabindex="-1">可运行 Demo：90 天预算、脉冲唤醒与上拉漏电 <a class="header-anchor" href="#可运行-demo-90-天预算、脉冲唤醒与上拉漏电" aria-label="Permalink to &quot;可运行 Demo：90 天预算、脉冲唤醒与上拉漏电&quot;">​</a></h2><p> 下面的脚本把本页的几笔账放在一起复算：3000 mAh 设备的 90 天预算、各工作模式的等效续航、周期唤醒的平均电流、µA 表测 0.6 µA 时的失调投影误差，以及休眠中常见上拉/分压支路的漏电。电量计 SLEEP 9 µA 取自 bq27426 的典型值（30 ℃、V<sub>REGN</sub> = 3.6 V）；其余整机电流、自放电 1%/月、上拉阻值等均为构造假设，请替换成你项目的实测值或器件规格。 </p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;整机静态功耗与 Ship Mode 排查算例（3000 mAh 电芯，所有电流为构造/典型量级假设）。&quot;&quot;&quot;
import math

Q_MAH = 3000.0
SELF_DISCHARGE_PCT_PER_MONTH = 1.0     # 25 ℃ 存放假设，实际随 SOC/温度变化
HOURS_PER_MONTH = 730.0
I_SELF_UA = Q_MAH * SELF_DISCHARGE_PCT_PER_MONTH / 100.0 / HOURS_PER_MONTH * 1000.0


def loss_mah(i_ua, days):
    return i_ua * 1e-3 * days * 24.0


def runtime_years(i_ua, limit_pct=0.0):
    &quot;&quot;&quot;只算系统电流（不含自放电）时，放掉 (100-limit)% 电量所需年数。&quot;&quot;&quot;
    usable_mah = Q_MAH * (100.0 - limit_pct) / 100.0
    return usable_mah / loss_mah(i_ua, 1) / 365.0

# 1) 90 天待机预算：3000 mAh 允许 5% = 150 mAh
print(&quot;== 1. 90 天待机预算（目标：总损失 ≤5%） ==&quot;)
allowed_mah = Q_MAH * 0.05
allowed_ua = allowed_mah / (90 * 24) * 1000
print(f&quot;允许平均电流 = {allowed_mah:.0f} mAh / 2160 h = {allowed_ua:.1f} µA（尚未扣自放电）&quot;)
budget = [(&quot;电量计 SLEEP（典型 9 µA @30 ℃）&quot;, 9.0), (&quot;MCU 深睡 + RTC&quot;, 6.0),
          (&quot;LDO 静态电流&quot;, 3.0), (&quot;分压/上拉常开&quot;, 2.0), (&quot;负载开关与 PCB 漏电&quot;, 1.0)]
total_ua = sum(v for _, v in budget)
for name, ua in budget:
    print(f&quot;  {name:&lt;30}{ua:&gt;6.1f} µA&quot;)
self_mah = Q_MAH * SELF_DISCHARGE_PCT_PER_MONTH / 100.0 * 3.0
sys_mah = loss_mah(total_ua, 90)
print(f&quot;系统合计 {total_ua:.1f} µA → 90 天 {sys_mah:.1f} mAh；自放电 {self_mah:.0f} mAh；&quot;
      f&quot;合计 {sys_mah+self_mah:.1f} mAh = {(sys_mah+self_mah)/Q_MAH*100:.1f}%（≥5% 则超标）&quot;)

# 2) 各模式等效电流与续航
print(&quot;\\n== 2. 工作模式等效电流与续航 ==&quot;)
modes = {&quot;Ship（关断）&quot;: 1.2, &quot;Sleep（待机）&quot;: total_ua, &quot;Idle（屏亮待机）&quot;: 2500.0, &quot;Active（满载）&quot;: 80000.0}
for name, ua in modes.items():
    yrs = runtime_years(ua)
    life = f&quot;{yrs:.1f} 年&quot; if yrs &gt;= 1 else f&quot;{yrs*365:.1f} 天&quot;
    eq = loss_mah(ua, 90)
    tail = f&quot;90 天等效 {eq:&gt;8.1f} mAh（{eq/Q_MAH*100:&gt;5.1f}%）&quot; if ua &lt; 1000 else &quot;连续运行会先放空，不按 90 天折算&quot;
    print(f&quot;  {name:&lt;16}{ua:&gt;10.1f} µA  仅系统电流放空约 {life:&gt;9}  {tail}&quot;)
print(f&quot;  自放电等效电流 ≈ {I_SELF_UA:.1f} µA（{SELF_DISCHARGE_PCT_PER_MONTH}%/月，未计入上表）&quot;)

# 3) 脉冲唤醒：平均电流由 duty 决定
print(&quot;\\n== 3. 周期唤醒对平均电流的贡献 ==&quot;)
for i_ma, t_ms, period_s in [(50.0, 20.0, 30.0), (50.0, 20.0, 10.0), (80.0, 5.0, 1.0)]:
    i_avg = i_ma * 1e3 * (t_ms * 1e-3) / period_s
    print(f&quot;  {i_ma:.0f} mA × {t_ms:.0f} ms / {period_s:.0f} s → 平均 {i_avg:.1f} µA，&quot;
          f&quot;90 天 {loss_mah(i_avg, 90):.1f} mAh；脉冲峰值/平均值 = {i_ma*1000/i_avg:.0f} 倍&quot;)

# 4) µA 表测 0.6 µA：失调与分辨率造成的投影误差
print(&quot;\\n== 4. 小电流测量误差（真值 0.60 µA） ==&quot;)
true_ua, offset_ua, noise_ua, res_ua = 0.60, 0.25, 0.04, 0.01
avg_reading = true_ua + offset_ua
true_year = loss_mah(true_ua, 365)
meas_year = loss_mah(avg_reading, 365)
print(f&quot;  真值 {true_ua:.2f} µA → 一年 {true_year:.2f} mAh；表读 {avg_reading:.2f} µA → 一年 {meas_year:.2f} mAh&quot;)
print(f&quot;  电流误差 {offset_ua/true_ua*100:.0f}%，年损失投影误差 {(meas_year/true_year-1)*100:.0f}%&quot;)
print(f&quot;  若末位 0.01 µA 且噪声 0.04 µA，0.60 与 0.64 µA 的差被噪声淹没，对应 {(0.04/true_ua)*100:.0f}% 误差&quot;)

# 5) 回流/上拉漏电的破坏量级
print(&quot;\\n== 5. 休眠中仍通电的支路 ==&quot;)
rails = [(&quot;I²C 上拉 10 kΩ 到 3.3 V，ESD 钳位 0.6 V（仅 SDA）&quot;, (3.3 - 0.6) / 10e3 * 1e6),
         (&quot;SDA + SCL 同时上拉&quot;, 2 * (3.3 - 0.6) / 10e3 * 1e6),
         (&quot;NTC 100 kΩ 上拉 3.3 V 到 10 kΩ NTC&quot;, 3.3 / 110e3 * 1e6),
         (&quot;ALERT 10 kΩ 上拉到 3.3 V 而电量计断电&quot;, (3.3 - 0.6) / 10e3 * 1e6)]
for name, ua in rails:
    print(f&quot;  {name:&lt;42}{ua:&gt;7.1f} µA → 90 天 {loss_mah(ua, 90):&gt;6.1f} mAh = {loss_mah(ua,90)/Q_MAH*100:&gt;5.1f}%&quot;)</code></pre><p> 运行 <code>python sleep_budget_demo.py</code>，输出如下。先看第 1 节“系统合计 21.0 µA、自放电 90 mAh、合计 4.5%”与第 3 节“一次 50 mA/20 ms/30 s 脉冲就是 33.3 µA”，再看第 5 节上拉漏电的量级。 </p><pre><code>== 1. 90 天待机预算（目标：总损失 ≤5%） ==
允许平均电流 = 150 mAh / 2160 h = 69.4 µA（尚未扣自放电）
  电量计 SLEEP（典型 9 µA @30 ℃）         9.0 µA
  MCU 深睡 + RTC                     6.0 µA
  LDO 静态电流                         3.0 µA
  分压/上拉常开                          2.0 µA
  负载开关与 PCB 漏电                     1.0 µA
系统合计 21.0 µA → 90 天 45.4 mAh；自放电 90 mAh；合计 135.4 mAh = 4.5%（≥5% 则超标）

== 2. 工作模式等效电流与续航 ==
  Ship（关断）               1.2 µA  仅系统电流放空约   285.4 年  90 天等效      2.6 mAh（  0.1%）
  Sleep（待机）             21.0 µA  仅系统电流放空约    16.3 年  90 天等效     45.4 mAh（  1.5%）
  Idle（屏亮待机）          2500.0 µA  仅系统电流放空约    50.0 天  连续运行会先放空，不按 90 天折算
  Active（满载）         80000.0 µA  仅系统电流放空约     1.6 天  连续运行会先放空，不按 90 天折算
  自放电等效电流 ≈ 41.1 µA（1.0%/月，未计入上表）

== 3. 周期唤醒对平均电流的贡献 ==
  50 mA × 20 ms / 30 s → 平均 33.3 µA，90 天 72.0 mAh；脉冲峰值/平均值 = 1500 倍
  50 mA × 20 ms / 10 s → 平均 100.0 µA，90 天 216.0 mAh；脉冲峰值/平均值 = 500 倍
  80 mA × 5 ms / 1 s → 平均 400.0 µA，90 天 864.0 mAh；脉冲峰值/平均值 = 200 倍

== 4. 小电流测量误差（真值 0.60 µA） ==
  真值 0.60 µA → 一年 5.26 mAh；表读 0.85 µA → 一年 7.45 mAh
  电流误差 42%，年损失投影误差 42%
  若末位 0.01 µA 且噪声 0.04 µA，0.60 与 0.64 µA 的差被噪声淹没，对应 7% 误差

== 5. 休眠中仍通电的支路 ==
  I²C 上拉 10 kΩ 到 3.3 V，ESD 钳位 0.6 V（仅 SDA）    270.0 µA → 90 天  583.2 mAh =  19.4%
  SDA + SCL 同时上拉                              540.0 µA → 90 天 1166.4 mAh =  38.9%
  NTC 100 kΩ 上拉 3.3 V 到 10 kΩ NTC              30.0 µA → 90 天   64.8 mAh =   2.2%
  ALERT 10 kΩ 上拉到 3.3 V 而电量计断电                270.0 µA → 90 天  583.2 mAh =  19.4%</code></pre><p> 把输出读成三句话。第一，<strong>预算的大头是自放电与唤醒脉冲</strong>：系统 21 µA 只占 90 天损失的三分之一，自放电 90 mAh 占三分之二；而主机每 10 s 唤醒一次 50 mA×20 ms，平均就是 100 µA，比整个系统待机还大。第二，<strong>测 0.6 µA 时，0.25 µA 的仪表失调就是 42% 的相对误差</strong>；按表读 0.85 µA 去投影年损失，会把 5.26 mAh 报成 7.45 mAh。对 0.6 µA 这一档必须做零点扣除、热稳定等待与多次平均，并确认负担电压没有把电路抬到“半唤醒”。第三，<strong>休眠支路可以轻易吃掉几十个百分点</strong>：单根 10 kΩ 上拉到 3.3 V、电量计断电经 ESD 钳位到 0.6 V，就有 270 µA（90 天 19.4%）；两根 I²C 线就是 540 µA（38.9%）。 </p><h2 id="失效反例-ship-mode-测得-540-μa-根因在主机侧上拉" tabindex="-1">失效反例：Ship Mode 测得 540 µA，根因在主机侧上拉 <a class="header-anchor" href="#失效反例-ship-mode-测得-540-μa-根因在主机侧上拉" aria-label="Permalink to &quot;失效反例：Ship Mode 测得 540 µA，根因在主机侧上拉&quot;">​</a></h2><p><strong>现象：</strong>某 3000 mAh 手持设备在出货前做 Ship Mode 静态测试，规格要求 ≤5 µA，实测整机 540 µA，电池在仓库放两周就掉到 85%。电量计本身在 SHUTDOWN 下仅 0.6 µA，MCU 已断电，LDO 已关闭，团队一开始怀疑 PCB 漏电与电芯自放电。<strong>根因：</strong>主机侧的 I²C 上拉电阻（SDA、SCL 各 10 kΩ）仍然接到常开的 3.3 V 辅助轨；电量计 LDO 关闭后，上拉电流经电量计引脚的 ESD 保护二极管流向其 VDD 网络，再通过内部电路与负载泄放。按钳位点约 0.6 V 估算，单线电流 <code>(3.3 − 0.6) / 10 kΩ = 270 µA</code>，两根线就是 540 µA，正好对上示数；同样的支路还包括 ALERT 上拉与常开的 NTC 分压（30 µA 量级）。<strong>验证：</strong>逐一断开/抬起上拉电阻，540 µA 应下降到 5 µA 以下；用示波器观察 SDA/SCL 在“断电”时是否被上拉抬高、电量计 VDD 是否被倒灌到 0.5 V 以上（说明发生了 back-powering）；同时测电量计 VDD 对地电压与电流方向确认路径。若怀疑 ESD 钳位，可对比“上拉改接电量计自身供电轨”前后的漏电。<strong>对策：</strong>① I²C/ALERT 上拉改接到与电量计同受控的电源轨，或由 GPIO/负载开关在休眠时切断上拉供电；② 主机关闭或用高阻态驱动接口，避免向未上电器件灌电流；③ 需要主机在电量计断电时仍通信的场景，加总线隔离器或电平转换器；④ NTC 分压改用 GPIO 供电或增大阻值（如 1 MΩ 级）并仅在采样时上电；⑤ 若这些支路无法关闭，则评估保持电量计在 SLEEP（9 µA）而非 Ship，用 9 µA 换取接口常在线。 </p><p> 测量侧还有一个高频失误：用万用表 µA 档串在电池回路测 Ship 电流，设备被唤醒的瞬间，50–80 mA 脉冲在 µA 档分流电阻上产生数伏压降，设备欠压复位，读数停在 0 或跳成过载。正确做法是把静态与脉冲测量分开：静态用 µA 档/SMU 自动量程，脉冲用低阻分流器加示波器，或直接用带自动量程的电流分析仪；µA 档期间避免任何唤醒事件。 </p><h2 id="状态机衔接-sleep、shutdown-与-ship-mode-不是同一件事" tabindex="-1">状态机衔接：SLEEP、SHUTDOWN 与 Ship Mode 不是同一件事 <a class="header-anchor" href="#状态机衔接-sleep、shutdown-与-ship-mode-不是同一件事" aria-label="Permalink to &quot;状态机衔接：SLEEP、SHUTDOWN 与 Ship Mode 不是同一件事&quot;">​</a></h2><p> 先把电量计自己的状态机理清，再谈整机。以 bq27426 为例：NORMAL 模式约 50 µA；检测电阻上的负载电流低于 SLEEP 门限（默认 10 mA 量级）时自动进入 SLEEP，关闭高频时钟、降低采样率，电流降到约 9 µA，负载回升则回到 NORMAL；SLEEP 期间只要持续供电，学习值保持。SHUTDOWN 由主机命令进入，LDO 与内部电源关闭，RAM 中的学习值丢失，重新上电后 <code>ITPOR</code> 置位，需要重新初始化与学习；它与电池包出货用的 Ship Mode 不一定同名同义，Ship/Shelf 的进入/退出与保持行为由具体器件定义。若整机待机电流本来就高于 SLEEP 门限（例如 12 mA 的主机未真正深睡），电量计会一直停在 NORMAL 的 50 µA，却常被误报成“休眠漏电 50 µA”。 </p><p> 因此排查时应先读状态而不是先量电流：电量计是否真的进入了 SLEEP/SHUTDOWN？主机是否真的深睡，还是被外设中断反复唤醒？充电器检测、按键、RTC 闹钟、通信超时，哪一个是睡眠杀手？若产品长期存放后第一次上电，电量计可能处于“未学习”状态：Q<sub>max</sub> 用默认值、阻抗表未拟合，SOC 初值只能靠 OCV 静置锚点或库仑积分慢慢收敛。此时主机若直接展示精确百分比，容易给用户“刚拆封 100%、用一会儿掉到 80%”的观感；建议通过 <code>ITPOR</code> 或等效标志识别“重新学习”阶段，把 MaxError 置高、UI 显示“电量校准中”，等完成一次有效锚定或充放学习后再收紧精度承诺。 </p><h2 id="休眠漏电排查顺序-从预算到支路-再到测量" tabindex="-1">休眠漏电排查顺序：从预算到支路，再到测量 <a class="header-anchor" href="#休眠漏电排查顺序-从预算到支路-再到测量" aria-label="Permalink to &quot;休眠漏电排查顺序：从预算到支路，再到测量&quot;">​</a></h2><p> 现场排查最忌“先换电量计”。一个可复用的顺序是：先确认场景与预算（待机、Ship、Shelf 各自允许多少 µA），再确认电量计与主机状态（是否真的进了对应模式），然后分轨量电流（电池总电流、电量计 VDD、MCU VDD、上拉/分压支路），最后才回头检查测量方法本身。每一步都用“计算值 vs 实测值”对照，差异超过 2 倍就说明有一只未识别的电流路径或测试配置有问题。 </p><ol class="steps"><li><b>写清待机定义与时长。</b>是 SLEEP 待机、SHIP 运输态还是用户关机？别把“待机 90 天”和“货架 12 个月”混用同一预算。</li><li><b>先算允许平均电流。</b>用 <code>Q × 允许损失% / 小时数</code> 得到总预算，扣除自放电等效电流后，再分给电量计、MCU、LDO、上拉与周期唤醒。</li><li><b>读状态寄存器，不猜。</b>确认电量计处于 NORMAL/SLEEP/SHUTDOWN/SHIP 哪种状态、负载是否低于 SLEEP 门限、主机有没有进入深睡；中断源与唤醒计数一并导出。</li><li><b>分轨、分支配电流。</b>依次断开工控上拉、NTC 分压、传感器供电与负载开关输出，看总电流台阶；每次只断开一个支路。</li><li><b>用对的工具测对量程。</b>静态 µA 用高阻表/SMU 并做零点扣除；脉冲用低阻分流器加示波器；长期平均用自动量程记录仪；先确认负担电压不越过设备最低工作电压。</li><li><b>覆盖温度并做 30 天真实老化。</b>25 ℃ 的 4.5% 不代表 45 ℃ 货架；用 3–5 台样机在目标温度下静置 30 天，比对开路电压、SOC 与容量预测，偏差大时先查测量与状态，再查电芯批次。</li></ol><div class="callout warn"><div class="callout-title">三个最花钱的误区</div><ul><li><strong>“手册写 0.6 µA，整机就该 0.6 µA。”</strong>手册是芯片在指定条件下的典型值，不含上拉、分压、倒灌、自放电与仪表负担；整机预算是系统账。</li><li><strong>“µA 档测出来就是休眠电流。”</strong>负担电压可能把设备从半休眠拉到复位；先确认电压没塌、状态没变，再相信读数。</li><li><strong>“Ship Mode 上了就万事大吉。”</strong>Ship Mode 只关芯片，不关上拉；一根接错电源域的上拉就能把 0.6 µA 变成 540 µA。</li></ul></div><p> 低功耗不是某一颗芯片的指标，而是“电源域划分 + 状态机 + 唤醒策略 + 测量方法”四件事的乘积。先把本页 Demo 的预算表换成你项目的真实电流，再按排查顺序走一遍，通常比反复换电量计更快找到那 500 µA。需要进一步理解电量计供电与上电流程，可读 <a href="/gauge/01-foundation/gauge-architecture.html">电量计架构与供电</a> 与 <a href="/gauge/09-field/bring-up.html">首板点亮与 bring-up</a>；主机侧低功耗模式与 Driver 行为见 <a href="/gauge/09-field/communication.html">通信与协议排障</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的整机预算、自放电 1%/月、MCU 深睡 6 µA、LDO 3 µA、上拉阻值与 ESD 钳位 0.6 V 等均为用于说明量级关系的构造假设（D 级），不是任何具体产品的实测数据；电量计电流与模式语义以对应器件的数据手册与 TRM 为准，且随测试条件（温度、电压、测量电阻、使能状态）变化。表中 bq27426 的 50 µA / 9 µA / 0.6 µA 为公开数据手册的典型值示例（TA = 30 ℃、V<sub>REGN</sub> = 3.6 V，部分参数由设计保证），不能外推到其他器件或其他温度；截至 2026-12 的公开资料如下，最新规格以原厂文档为准。 </p><ol><li>Texas Instruments, <em>bq27426 System-Side Impedance Track Fuel Gauge Datasheet</em>, SLUSC91F（NORMAL 约 50 µA、SLEEP 约 9 µA、SHUTDOWN 约 0.6 µA 的典型值与测试条件；低功耗模式与唤醒时序）。（来源等级 A）</li><li>Texas Instruments, <em>Quick-Start Guide for bq27426 Fuel Gauge</em>, 2017（SLEEP 门限、持续供电时学习值保持、SHUTDOWN 后 ITPOR 与学习值丢失的说明）。（来源等级 B）</li><li>Texas Instruments, <em>BQ27Z561-R2 Datasheet / Product Page</em>（部分低功耗电量计提供 SLEEP、DEEP SLEEP、HIBERNATE、OFF 与 Ship/Shelf 配置；具体模式与电流以对应数据手册为准）。（来源等级 A）</li><li>Analog Devices, <em>MAX17201 / MAX17205 ModelGauge m5 Fuel Gauge Datasheet</em>（活动约 18 µA、休眠约 9 µA 的典型量级示例；MAX172x5 为 25 µA / 12 µA，条件见手册）。（来源等级 A）</li><li>IEC 62133-2:2017, <em>Secondary cells and batteries containing alkaline or other non-acid electrolytes — Safety requirements for portable sealed secondary cells, and for batteries made from them, for use in portable applications — Part 2: Lithium systems</em>（便携式锂电池安全要求；与 Ship Mode 的运输/存储风险分层相关）。（来源等级 A；国际标准）</li><li>UN, <em>Recommendations on the Transport of Dangerous Goods — Manual of Tests and Criteria</em>, Section 38.3（锂金属与锂离子电池运输测试；运输安全与系统功耗是两件事）。（来源等级 A；国际标准/指南）</li><li>本库 <a href="/gauge/09-field/bring-up.html">首板点亮与 bring-up</a>、<a href="/gauge/09-field/communication.html">通信与协议排障</a>、<a href="/gauge/01-foundation/gauge-architecture.html">电量计架构与供电</a> 与 <a href="/gaugegas/01-chip-design/06-low-power.html">芯片低功耗设计</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,39)])])}const p=e(A,[["render",n]]);export{m as __pageData,p as default};
