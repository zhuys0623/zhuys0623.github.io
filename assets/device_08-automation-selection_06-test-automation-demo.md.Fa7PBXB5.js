import{_ as o,o as e,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"自动测试系统 Demo：SCPI + Python 的电压扫描与报告","description":"用电源、DMM 与示波器做 0–20 V/0.5 V 步进扫描，讲清 SCPI 顺序、稳定判据、保护阈值、异常终止与报告字段；给出可运行的仿真仪器脚本、PyVISA 替换方式与失效反例。","frontmatter":{"title":"自动测试系统 Demo：SCPI + Python 的电压扫描与报告","description":"用电源、DMM 与示波器做 0–20 V/0.5 V 步进扫描，讲清 SCPI 顺序、稳定判据、保护阈值、异常终止与报告字段；给出可运行的仿真仪器脚本、PyVISA 替换方式与失效反例。","outline":[2,3]},"headers":[],"relativePath":"device/08-automation-selection/06-test-automation-demo.md","filePath":"device/08-automation-selection/06-test-automation-demo.md","lastUpdated":1798101588000}'),u={name:"device/08-automation-selection/06-test-automation-demo.md"};function d(s,t,i,a,l,c){return e(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">设备 · 08 自动化、选型与排障 · 自动测试系统</div><h1>自动测试系统 Demo：SCPI + Python 的电压扫描与报告</h1><p class="doc-lead"> 自动测试最常见的失败，不是脚本语法错了，而是“设定完立刻读数、读到旧值/未稳定值、保护还没设就打开输出、报告里找不到当时的条件和原始数据”。本页用一台 0–20 V 可调电源、一台六位半 DMM 和一台示波器，扫一台 5 V/2 A 降压模块的输入：0–20 V、0.5 V 步进，记录输入电压/电流、输出电压/纹波与效率，识别欠压启动、调节区与输入过压保护。Demo 用仿真仪器把完整流程跑通，再说明怎样换成 PyVISA 真仪器。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-AUTO-06</span><span class="chip">维度：08 · 自动化、选型与排障</span><span class="chip tone-brand">对象：电源 / DMM / 示波器 / SCPI / 扫描报告</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、现场-手动扫-41-个点-为什么第三次就乱了" tabindex="-1">一、现场：手动扫 41 个点，为什么第三次就乱了 <a class="header-anchor" href="#一、现场-手动扫-41-个点-为什么第三次就乱了" aria-label="Permalink to &quot;一、现场：手动扫 41 个点，为什么第三次就乱了&quot;">​</a></h2><p> 一块标称 9–18 V 输入、5 V/2 A 输出的降压模块要做输入特性验收。工程师手动操作：把电源从 0 V 调到 20 V，每 0.5 V 停一下，读 DMM 的输入电压/电流，抄下示波器的输出纹波；一共 41 个点。前几个点还算顺利，到 8.5 V 附近模块启动、电流跳变，工程师要同时看电源、DMM 和示波器，漏记了 8.0 V 的状态；之后又因为忘记等读数稳定，把 18.5 V 的电流抄到了 19.0 V 那一行。报告里只有一张手写表，没有仪器序列号、量程、稳定时间与保护设置。 </p><p> 这类测试非常适合自动化：仪器协议成熟、扫描路径固定、重复性要求高。但“把仪器连起来”不等于“自动测试系统”：还需要状态机（先设保护再开输出）、稳定判据（避免旧读数）、异常保护（过流/过压立即停）、可追溯报告（原始数据与条件）、以及换真仪器后的超时与错误处理。现有页面<a href="/device/08-automation-selection/01-scpi-pyvisa.html">SCPI、VISA 与 PyVISA 自动化</a>讲了协议与超时；本页用一个完整 Demo 把这些原则落到“扫一次 0–20 V 并生成报告”。 </p><h2 id="二、系统组成与顺序-仪器、dut、保护与状态机" tabindex="-1">二、系统组成与顺序：仪器、DUT、保护与状态机 <a class="header-anchor" href="#二、系统组成与顺序-仪器、dut、保护与状态机" aria-label="Permalink to &quot;二、系统组成与顺序：仪器、DUT、保护与状态机&quot;">​</a></h2><p> Demo 的硬件角色：可编程直流电源（Programmable Power Supply，PSU）给 DUT 输入供电，DMM 在 DUT 输入端子测电压与电流，示波器测输出平均电压与纹波；DUT 是 5 V/2 A 降压模块（约定 2.5 Ω 负载），输入从 0 扫到 20 V。电源的远端 sense 在 Demo 中未启用，线缆与接头用 0.05 Ω 等效；因此 DMM 读到的 DUT 端电压会比电源设定低数十 mV，这正好用来演示“设定值不等于 DUT 端值”。 </p><p> 顺序上，任何时候都先做安全配置再开输出：<code>*RST</code> → 设 OVP/OCP → 设初始电压/限流 → 检查 <code>*IDN?</code> 与错误队列 → 输出 ON → 逐点升压 → 稳定判据 → 测量 → 保护检查 → 记录/报告 → 输出 OFF。Demo 的状态机可以概括为：初始化（INIT）→ 配置保护（SAFE）→ 输出使能（RAMP）→ 等稳定（SETTLE）→ 采集（MEASURE）→ 检查（CHECK）→ 下一点或终止（NEXT/ABORT）→ 报告（REPORT）。把顺序写进代码而不是靠操作员记忆，是自动测试系统真正的价值。 </p><div class="table-wrap"><table class="data"><caption>表 1　Demo 的仪器、角色与 SCPI 示例（命令因厂商/型号而异；以下为示意，执行前查具体 SCPI 参考）</caption><thead><tr><th>仪器/角色</th><th>Demo 中的配置</th><th>SCPI 示例（示意）</th><th>记录的证据</th></tr></thead><tbody><tr><td>可编程电源（PSU）</td><td>0–20 V 扫描；限流 1.8 A；OVP 21 V；先保护后开输出</td><td><code>*RST</code>、<code>:SOUR:VOLT:PROT 21.0</code>、<code>:SOUR:CURR 1.8</code>、<code>:SOUR:VOLT 8.50</code>、<code>:OUTP ON</code></td><td>型号/序列号/固件、设定值、限流/OVP、输出状态、错误队列</td></tr><tr><td>数字万用表（DMM）</td><td>DCV 20 V 量程、DCI 2 A 量程（或自动量程）、NPLC 足够</td><td><code>:MEAS:VOLT:DC?</code>、<code>:MEAS:CURR:DC?</code>、<code>:SENS:VOLT:DC:NPLC</code></td><td>量程、NPLC、读数、稳定判据、读数时刻</td></tr><tr><td>示波器（Scope）</td><td>输出平均电压、纹波 Vpp；带宽限制/耦合按纹波要求</td><td><code>:MEAS:VAVG?</code>、<code>:MEAS:VPP?</code>、<code>:MEAS:VPP:SOUR</code> 等</td><td>通道、耦合、带宽、探头衰减、Vpp 与平均值</td></tr><tr><td>DUT 与负载</td><td>9–18 V 输入、5 V/2 A 输出模块；2.5 Ω 负载；线缆 0.05 Ω</td><td>—（DUT 不直接接 SCPI）</td><td>型号/序列号、负载、线缆、sense 方式、环境温度</td></tr><tr><td>测试脚本与报告</td><td>Python 3.10+；CSV/JSONL/文本报告；RUN_ID</td><td>—</td><td>脚本版本、步进/稳定参数、保护阈值、时间戳、文件校验</td></tr></tbody></table></div><div class="callout warn"><div class="callout-title">安全边界：20 V/1.35 A 是低压，但不等于“可以随便接”</div><p>Demo 的 20 V、约 1.4 A、约 27 W 属于低压小功率范围，仍应使用带限流与 OVP 的电源、保险丝、绝缘端子与正确的接地；示波器地夹不能接到浮地/高压节点，DMM 电流档不能并在电源两端。若把同一流程扩展到 60 V 以上、市电、电池组或大电容 DUT，必须改用隔离/差分探头、符合 CAT 等级的线缆与防护、限流/放电与联锁，并遵守高压实验室规程；本 Demo 不能直接套用。</p></div><h2 id="三、步进与稳定-别让读数来自上一个点" tabindex="-1">三、步进与稳定：别让读数来自上一个点 <a class="header-anchor" href="#三、步进与稳定-别让读数来自上一个点" aria-label="Permalink to &quot;三、步进与稳定：别让读数来自上一个点&quot;">​</a></h2><p> 扫描速度与稳定时间要一起设计。每点先写设定值，再等 DUT 输入/输出稳定，然后读 DMM 与示波器；不能用“写完立刻读”或固定 1 ms 延时。稳定判据建议用连续两次读数之差小于阈值（如 4 mV）而不是“DMM 读数等于设定值”：线损、sense 方式与 DUT 输入电流都会让 DUT 端电压偏离设定。Demo 中每点最多读 8 次、连续 2 次变化小于 4 mV 即认为稳定；若超过次数仍未稳定，应标记该点无效/重测，而不是把读数当结果。 </p><p> DMM 的量程与积分时间（NPLC）也影响速度与噪声：自动量程在 0–20 V 间切换会产生额外延迟与瞬时读数；NPLC 越大，工频抑制越好、读数越稳，但每点越慢。示波器的 Vpp 测量受带宽限制、耦合方式、探头与触发影响，纹波测量应固定带宽限制与耦合，并记录设置。对 41 个点、每点若干百 ms 的扫描，总时间可能从几十秒到几分钟；先做粗扫找拐点，再在 8.0–8.5 V 与 18.5–19.0 V 附近加密，是可重复且省时的做法。 </p><div class="table-wrap"><table class="data"><caption>表 2　扫描与测量参数示例（条件：本 Demo 的 0–20 V、5 V/2 A 模块；步长与稳定阈值按 DUT/仪器调整）</caption><thead><tr><th>参数</th><th>Demo 取值</th><th>为什么</th><th>换真仪器后如何确认</th></tr></thead><tbody><tr><td>扫描范围/步长</td><td>0–20 V，0.5 V，41 点</td><td>覆盖 UVLO、调节区与 OVP；拐点后加密</td><td>先粗扫 1 V，再在 8–9 V/18–19 V 加密到 0.1 V</td></tr><tr><td>电源限流/OVP</td><td>1.8 A / 21.0 V</td><td>高于最大输入电流但低于 DUT/线缆安全值</td><td>按 DUT 最大输入 + 余量；先确认电流探头/线缆载流</td></tr><tr><td>稳定判据</td><td>连续 2 次 DMM 电压变化小于 4 mV；最多 8 次</td><td>避免旧读数/量程切换未完成；容忍线损造成的偏差</td><td>记录 settle_reads 与读数时间；不稳定点标无效</td></tr><tr><td>DMM 量程/NPLC</td><td>20 V/2 A 附近；NPLC 足够（实际设为 1 或 10 视速度）</td><td>量程切换与工频干扰影响读数</td><td>固定量程、比较 NPLC 1 与 10 的差异</td></tr><tr><td>示波器测量</td><td>VAVG 与 VPP；输出通道、固定耦合/带宽</td><td>区分输出直流与纹波；避免自动设置漂移</td><td>记录通道、衰减、带宽限制；与 DMM/探头对照</td></tr><tr><td>异常检查</td><td>每点比较 I、V 与阈值；检查 PSU 错误队列</td><td>过流/过压/命令错误立即停</td><td>故意降低阈值或短路做故障注入验证</td></tr></tbody></table></div><p>把扫描时间算清楚，能避免两个极端：每点固定等 2 s、41 点要 82 s，效率低；每点只等 20 ms，又可能把未稳定的读数记下来。可先用粗扫（1 V 步进、较短稳定窗口）找 UVLO/OVP 与效率拐点，再在 8.0–9.0 V、18.0–19.5 V 加密到 0.1 V；对每个点记录实际读数次数与稳定时间，最后报告总耗时。若某点超过最大读数次数仍未稳定，应把它标为无效并单独重测，而不是把“最后一次读数”当结果。</p><pre><code>扫描顺序（伪代码，不依赖具体型号）：
  *RST; *CLS
  :SOUR:VOLT:PROT 21.0        # 先设 OVP
  :SOUR:CURR 1.8              # 先设限流
  :SOUR:VOLT 0.0
  :OUTP ON
  for target in 0.0, 0.5, ..., 20.0:
      :SOUR:VOLT target
      repeat 最多 8 次:
          读 DMM 电压
          若连续两次变化 &lt; 4 mV: break
      v = 最新 DMM 电压；i = DMM 电流；vout/vpp = 示波器
      若 i &gt; 1.6 A 或 v &gt; 20.6 V: ABORT（先关输出）
      若 :SYST:ERR? 非 0: ABORT
      记录 setpoint/v/i/vout/vpp/状态/时间
  :OUTP OFF
  生成 CSV/JSONL/报告；核对点数与终止原因</code></pre><h2 id="四、保护与异常-软件阈值不等于仪器保护" tabindex="-1">四、保护与异常：软件阈值不等于仪器保护 <a class="header-anchor" href="#四、保护与异常-软件阈值不等于仪器保护" aria-label="Permalink to &quot;四、保护与异常：软件阈值不等于仪器保护&quot;">​</a></h2><p> 保护要分层：电源自身的 OVP/OCP/限流是第一层，脚本的电压/电流/错误队列检查是第二层，DUT 的保险丝/保护器件与实验室急停是第三层。脚本不能替代硬件保护：软件轮询有延迟，通信超时/崩溃时电源可能仍保持输出；所以限流、OVP/OCP、保险丝与急停必须先在硬件上设好，脚本只做“发现异常后尽快关输出并记录”。Demo 中每点检查 <code>i &gt; 1.6 A</code>、<code>v &gt; 20.6 V</code> 与 PSU 错误队列；触发时置 <code>aborted</code>、写原因、<code>:OUTP OFF</code> 后退出。 </p><p> 异常还要区分“DUT 正常状态变化”与“故障”：8.5 V 附近电流从约 0.1 A 跳到 1.3 A、输出从 0 升到 5 V，是 UVLO 启动与带载，不是过流；19.0 V 输出掉回 0、输入电流降到 mA 级，是 DUT 的输入 OVP 动作，不应被当成“DUT 坏了”，但也要确认电流在保护阈值内。脚本应在报告中保留状态标签（off/startup/reg/ovp），再由工程师判断是否符合规格；不要在代码里把“没输出”直接判为失败。 </p><div class="table-wrap"><table class="data"><caption>表 3　保护分层与验证（条件：低压扫描 Demo；高压/大电流系统需额外隔离与联锁）</caption><thead><tr><th>层</th><th>保护/动作</th><th>响应时间</th><th>如何验证</th></tr></thead><tbody><tr><td>电源硬件</td><td>CC 限流、OVP、OCP/打嗝或关断</td><td>硬件级（依型号，ms 级及以下）</td><td>设定限流/OVP，接可调负载验证动作点</td></tr><tr><td>脚本软件</td><td>每点 I/V 阈值、错误队列、超时、点数上限</td><td>轮询周期（点与读数时间）</td><td>把 I_ABORT 降到 0.8 A 或模拟超时，看是否安全关机</td></tr><tr><td>DUT/夹具</td><td>保险丝、TVS、反接保护、限流电阻</td><td>器件级</td><td>反接/短路/过压测试（受控、限流）</td></tr><tr><td>实验室</td><td>急停、总电源开关、警示/隔离、人员监护</td><td>人工</td><td>演练；高风险测试双人</td></tr><tr><td>数据侧</td><td>原始 CSV/JSONL 留档、运行 ID、失败记录</td><td>落盘/报告</td><td>回放、核对点数、版本与仪器 IDN</td></tr></tbody></table></div><h2 id="五、可运行-demo-0–20-v-scpi-扫描、保护与报告" tabindex="-1">五、可运行 Demo：0–20 V SCPI 扫描、保护与报告 <a class="header-anchor" href="#五、可运行-demo-0–20-v-scpi-扫描、保护与报告" aria-label="Permalink to &quot;五、可运行 Demo：0–20 V SCPI 扫描、保护与报告&quot;">​</a></h2><p> 下面的脚本用纯标准库实现三台“仿真 SCPI 仪器”（<code>SimPSU</code>、<code>SimDMM</code>、<code>SimScope</code>）与一个 9–18 V 输入、5 V/2 A 输出的 DUT 模型；把 SCPI 命令换成真实仪器不是重写流程，而是替换仪器类（见后文 PyVISA 适配）。仿真 DUT 的 UVLO 约 7.6 V、输入 OVP 约 18.9 V，线缆 0.05 Ω，负载 2.5 Ω，测量加入确定性噪声；结果用于演示流程，<strong>不是任何模块的实测数据</strong>。运行命令：<code>python scan_demo.py</code>（Python 3.10+）。 </p><pre><code># scan_demo.py -- 0-20 V 扫描：SCPI + Python（仪器为仿真，流程可直接换 PyVISA）
import csv, json, math, random, time
from pathlib import Path

RUN_ID = &quot;DEMO-20261224-001&quot;
OUT = Path(&quot;scan_out&quot;)
STEP = 0.5
STOP = 20.0
R_CABLE = 0.05        # PSU 到 DUT 的回路电阻（Ω，示意）
R_LOAD = 2.5          # 5 V / 2 A 负载（Ω）
I_LIMIT = 1.8         # PSU 限流（A）
I_ABORT = 1.6         # 软件保护阈值（A）
V_ABORT = 20.6        # 软件过压阈值（V）

class DUTModel:
    &quot;&quot;&quot;9-18 V 输入、5 V/2 A 输出模块的简化模型；状态由实际 DUT 端电压决定。&quot;&quot;&quot;
    def current(self, v):
        if v &lt; 7.6:   return 0.0004
        if v &lt; 8.4:   return 0.08 + 0.35 * (v - 7.6) / 0.8
        if v &lt; 18.9:  return 10.0 / (0.88 * v) + 0.004
        return 0.0006
    def output(self, v):
        if v &lt; 7.6:   return 0.0, 0.0, &quot;off&quot;
        if v &lt; 8.4:
            frac = (v - 7.6) / 0.8
            return 5.0 * frac, 0.018, &quot;startup&quot;
        if v &lt; 18.9:
            return 5.0 + 0.0005 * (v - 12.0), 0.022 + 0.002 * (v - 12.0), &quot;reg&quot;
        return 0.0, 0.0, &quot;ovp&quot;

class SimPSU:
    def __init__(self):
        self.v_set, self.i_lim, self.ovp, self.on = 0.0, 2.0, 21.0, False
        self.err = &quot;0,\\&quot;No error\\&quot;&quot;
    def write(self, cmd):
        c = cmd.strip().upper()
        if c == &quot;*RST&quot;:
            self.v_set, self.i_lim, self.ovp, self.on = 0.0, 2.0, 21.0, False
        elif c.startswith(&quot;:SOUR:VOLT:PROT &quot;):
            self.ovp = float(c.split()[-1])
        elif c.startswith(&quot;:SOUR:VOLT &quot;):
            self.v_set = float(c.split()[-1])
        elif c.startswith(&quot;:SOUR:CURR &quot;):
            self.i_lim = float(c.split()[-1])
        elif c.startswith(&quot;:OUTP &quot;):
            self.on = c.endswith(&quot; ON&quot;)
        else:
            self.err = f&quot;-100,\\&quot;Unknown command {cmd}\\&quot;&quot;
    def query(self, cmd):
        c = cmd.strip().upper()
        if c == &quot;*IDN?&quot;: return &quot;SIM,PSU-48,SN001,1.0&quot;
        if c == &quot;:SOUR:VOLT?&quot;: return f&quot;{self.v_set:.3f}&quot;
        if c == &quot;:OUTP?&quot;: return &quot;1&quot; if self.on else &quot;0&quot;
        if c == &quot;:SYST:ERR?&quot;: return self.err
        return &quot;&quot;

class Bench:
    def __init__(self):
        self.psu = SimPSU()
        self.rng = random.Random(20261224)
        self.dut = DUTModel()
    def plant(self):
        if not self.psu.on:
            return dict(v_in=0.0, i_in=0.0, v_out=0.0, ripple=0.0, state=&quot;off&quot;)
        v = self.psu.v_set
        for _ in range(8):
            i = min(self.dut.current(v), self.psu.i_lim)
            v_new = max(0.0, self.psu.v_set - i * R_CABLE)
            if abs(v_new - v) &lt; 1e-9:
                v = v_new
                break
            v = v_new
        i = min(self.dut.current(v), self.psu.i_lim)
        vout, ripple, state = self.dut.output(v)
        return dict(v_in=v, i_in=i, v_out=vout, ripple=ripple, state=state)

class SimDMM:
    def __init__(self, bench): self.bench = bench
    def query(self, cmd):
        c = cmd.strip().upper()
        if c == &quot;*IDN?&quot;: return &quot;SIM,DMM-6.5,SN101,1.0&quot;
        p = self.bench.plant(); rng = self.bench.rng
        if c == &quot;:MEAS:VOLT:DC?&quot;:
            return f&quot;{max(0.0, p[&#39;v_in&#39;] + rng.gauss(0, 0.0008)):.4f}&quot;
        if c == &quot;:MEAS:CURR:DC?&quot;:
            return f&quot;{max(0.0, p[&#39;i_in&#39;] + rng.gauss(0, 0.0003 + 0.002 * p[&#39;i_in&#39;])):.4f}&quot;
        return &quot;&quot;

class SimScope:
    def __init__(self, bench): self.bench = bench
    def query(self, cmd):
        c = cmd.strip().upper()
        if c == &quot;*IDN?&quot;: return &quot;SIM,SCOPE-4CH,SN201,1.0&quot;
        p = self.bench.plant(); rng = self.bench.rng
        if c == &quot;:MEAS:VAVG?&quot;:
            return f&quot;{max(0.0, p[&#39;v_out&#39;] + rng.gauss(0, 0.0008)):.4f}&quot;
        if c == &quot;:MEAS:VPP?&quot;:
            v = p[&#39;ripple&#39;] + rng.gauss(0, 0.0012) if p[&#39;v_out&#39;] &gt; 0.5 else 0.0008
            return f&quot;{max(0.0, v):.4f}&quot;
        return &quot;&quot;

def classify(v, vout):
    if vout &gt;= 4.5: return &quot;reg&quot;
    if vout &gt; 0.5: return &quot;startup&quot;
    if v &gt;= 18.5: return &quot;ovp&quot;
    return &quot;off&quot;

def main():
    b = Bench(); psu, dmm, scope = b.psu, SimDMM(b), SimScope(b)
    psu.write(&quot;*RST&quot;)
    psu.write(&quot;:SOUR:VOLT:PROT 21.0&quot;)
    psu.write(&quot;:SOUR:CURR 1.8&quot;)
    psu.write(&quot;:OUTP ON&quot;)
    print(&quot;IDN:&quot;, psu.query(&quot;*IDN?&quot;), &quot;|&quot;, dmm.query(&quot;*IDN?&quot;), &quot;|&quot;, scope.query(&quot;*IDN?&quot;))
    rows, aborted, reason = [], False, &quot;&quot;
    target = 0.0
    for k in range(int(round(STOP / STEP)) + 1):
        target = round(k * STEP, 3)
        psu.write(f&quot;:SOUR:VOLT {target:.2f}&quot;)
        prev, stable, reads = None, 0, 0
        while reads &lt; 8:
            time.sleep(0.002)
            v = float(dmm.query(&quot;:MEAS:VOLT:DC?&quot;))
            reads += 1
            stable = stable + 1 if (prev is not None and abs(v - prev) &lt; 0.004) else 0
            prev = v
            if stable &gt;= 2:
                break
        v_dut = prev
        i_in = float(dmm.query(&quot;:MEAS:CURR:DC?&quot;))
        v_out = float(scope.query(&quot;:MEAS:VAVG?&quot;))
        ripple = float(scope.query(&quot;:MEAS:VPP?&quot;))
        state = classify(v_dut, v_out)
        p_in = v_dut * i_in
        p_out = (v_out * v_out / R_LOAD) if state == &quot;reg&quot; else 0.0
        eff = p_out / p_in if state == &quot;reg&quot; and p_in &gt; 0 else None
        row = dict(setpoint=target, v_dut=round(v_dut, 4), i_in=round(i_in, 4),
                   v_out=round(v_out, 4), ripple=round(ripple, 4), state=state,
                   p_in=round(p_in, 3), eff=round(eff, 4) if eff is not None else None,
                   settle_reads=reads)
        rows.append(row)
        if i_in &gt; I_ABORT or v_dut &gt; V_ABORT or not psu.query(&quot;:SYST:ERR?&quot;).startswith(&quot;0&quot;):
            aborted, reason = True, f&quot;保护触发 @ {target:.1f} V: I={i_in:.2f} A, V={v_dut:.2f} V&quot;
            break
    psu.write(&quot;:OUTP OFF&quot;)

    reg = [r for r in rows if r[&quot;state&quot;] == &quot;reg&quot;]
    ovp = [r for r in rows if r[&quot;state&quot;] == &quot;ovp&quot;]
    startup = [r for r in rows if r[&quot;state&quot;] == &quot;startup&quot;]
    first_reg = reg[0][&quot;setpoint&quot;] if reg else None
    last_reg = reg[-1][&quot;setpoint&quot;] if reg else None
    print(&quot;== 自动测试总结 ==&quot;)
    print(f&quot;run={RUN_ID}  points={len(rows)}  aborted={aborted}  {reason}&quot;)
    print(f&quot;启动区: {[r[&#39;setpoint&#39;] for r in startup]}；调节区: {first_reg}–{last_reg} V (n={len(reg)})&quot;)
    print(f&quot;Vout: {min(r[&#39;v_out&#39;] for r in reg):.3f}–{max(r[&#39;v_out&#39;] for r in reg):.3f} V；&quot;
          f&quot;效率: {min(r[&#39;eff&#39;] for r in reg)*100:.1f}–{max(r[&#39;eff&#39;] for r in reg)*100:.1f}%；&quot;
          f&quot;纹波最大: {max(r[&#39;ripple&#39;] for r in reg)*1000:.1f} mVpp&quot;)
    print(f&quot;OVP: 首个 = {ovp[0][&#39;setpoint&#39;] if ovp else None} V；最大 I_in: {max(r[&#39;i_in&#39;] for r in rows):.3f} A&quot;)

    OUT.mkdir(exist_ok=True)
    with open(OUT / &quot;scan.csv&quot;, &quot;w&quot;, newline=&quot;&quot;, encoding=&quot;utf-8&quot;) as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
    with open(OUT / &quot;scan.jsonl&quot;, &quot;w&quot;, encoding=&quot;utf-8&quot;) as f:
        for r in rows: f.write(json.dumps(r, ensure_ascii=False) + &quot;\\n&quot;)
    lines = [f&quot;RUN {RUN_ID}&quot;, f&quot;points={len(rows)} aborted={aborted} {reason}&quot;,
             f&quot;first_reg={first_reg} last_reg={last_reg} ovp_first={ovp[0][&#39;setpoint&#39;] if ovp else None}&quot;,
             &quot;set/V  Vdut/V  Iin/A  Vout/V  ripple/mV  Pout/W  eff/%  state&quot;]
    for r in rows:
        eff = f&quot;{r[&#39;eff&#39;]*100:5.1f}&quot; if r[&quot;eff&quot;] is not None else &quot;  -  &quot;
        pout = (r[&quot;v_out&quot;] ** 2 / R_LOAD) if r[&quot;state&quot;] == &quot;reg&quot; else 0.0
        lines.append(f&quot;{r[&#39;setpoint&#39;]:5.1f}  {r[&#39;v_dut&#39;]:6.3f}  {r[&#39;i_in&#39;]:5.3f}  {r[&#39;v_out&#39;]:5.3f}  &quot;
                     f&quot;{r[&#39;ripple&#39;]*1000:7.1f}   {pout:5.2f}  {eff}  {r[&#39;state&#39;]}&quot;)
    (OUT / &quot;report.txt&quot;).write_text(&quot;\\n&quot;.join(lines) + &quot;\\n&quot;, encoding=&quot;utf-8&quot;)
    print(&quot;files: scan_out/scan.csv, scan_out/scan.jsonl, scan_out/report.txt&quot;)

if __name__ == &quot;__main__&quot;:
    main()</code></pre><pre><code>预期输出（实际运行，2026-12 本机 Python 3.12；仿真仪器/DUT，不是实测）：
IDN: SIM,PSU-48,SN001,1.0 | SIM,DMM-6.5,SN101,1.0 | SIM,SCOPE-4CH,SN201,1.0
== 自动测试总结 ==
run=DEMO-20261224-001  points=41  aborted=False  
启动区: [8.0]；调节区: 8.5–18.5 V (n=21)
Vout: 4.998–5.003 V；效率: 87.2–88.2%；纹波最大: 33.3 mVpp
OVP: 首个 = 19.0 V；最大 I_in: 1.349 A
files: scan_out/scan.csv, scan_out/scan.jsonl, scan_out/report.txt

report.txt 摘录（第 1 行与末尾）：
RUN DEMO-20261224-001
points=41 aborted=False 
first_reg=8.5 last_reg=18.5 ovp_first=19.0
set/V  Vdut/V  Iin/A  Vout/V  ripple/mV  Pout/W  eff/%  state
 18.5  18.469  0.619  5.002     33.0   10.01   87.5  reg
 19.0  19.000  0.001  0.000      0.8    0.00    -    ovp
 20.0  20.002  0.001  0.001      0.8    0.00    -    ovp</code></pre><p> 读结果：DUT 在 7.6 V 附近脱离 UVLO、8.0 V 处于启动、8.5–18.5 V 进入调节区（21 个点，输出约 5.00 V，效率约 87%–88%，纹波峰峰值最大 33.3 mV）；19.0 V 起输入 OVP 动作，输出掉到 0。DMM 读到的 DUT 端电压比设定低约 30–50 mV（线缆 0.05 Ω 上的压降），这是为什么不能拿设定值直接当 DUT 电压。若要验证异常保护，把 <code>I_ABORT</code> 临时改为 0.8 A：扫描会在 8.5 V（输入电流约 1.35 A）触发 ABORT，输出被关闭并写入 <code>aborted=True</code>；改阈值是故障注入验证，不是正常配置。 </p><p>三个输出文件各有用途：<code>scan.csv</code> 方便用表格/脚本做曲线与统计，<code>scan.jsonl</code> 保留逐行 JSON 便于程序回放与差异比较，<code>report.txt</code> 给出现场可读的摘要与完整表。评审时先看行数是否为 41、aborted 是否为 False、调节区是否覆盖 8.5–18.5 V，再抽查 8.0/8.5/18.5/19.0 V 四个拐点；若行数不足、出现无效点或状态标签跳变，应先回查稳定判据与保护日志。报告中的 DUT 模型与仪器均为仿真，真正交付时应把仪器 IDN、校准到期日、操作员、环境温度与脚本版本补齐，原始数据不得被手工覆盖。</p><h2 id="六、换成真仪器-pyvisa-适配与超时" tabindex="-1">六、换成真仪器：PyVISA 适配与超时 <a class="header-anchor" href="#六、换成真仪器-pyvisa-适配与超时" aria-label="Permalink to &quot;六、换成真仪器：PyVISA 适配与超时&quot;">​</a></h2><p> 真仪器的命令树会不同，但流程不变。以 PyVISA 为例，把 <code>SimPSU</code> 换成“打开资源 + write/query”的包装：<code>psu = rm.open_resource(&quot;TCPIP0::192.168.1.50::inst0::INSTR&quot;)</code>，<code>psu.write(&quot;:SOUR:VOLT 8.50&quot;)</code>，<code>psu.query(&quot;:MEAS:VOLT?&quot;)</code>；DMM/示波器同理。为了复用上面的流程，可让包装类实现同名 <code>write/query</code>，并设置 <code>timeout</code>、终止符与读写延迟；在切换量程、输出 ON、设置 OVP/OCP 后，用 <code>*OPC?</code> 或状态寄存器确认动作完成，再开始读数。具体 SCPI 命令、终止符、是否支持 <code>:SYST:ERR?</code>、以及 <code>MEASure</code> 与 <code>READ?</code> 的差异，都要按仪器手册处理。 </p><p> 真实系统还要补三件事。第一，超时要按操作估算：DMM NPLC 10 的一次读数可能几十 ms，量程切换、自动调零、示波器平均都会增加；超时太短会频繁失败，太长则故障时反应慢。第二，错误处理：SCPI 语法或量程错误通常进错误队列而不是抛异常，<code>*OPC?</code> 只表示命令完成，不表示结果正确；要在关键步骤后读 <code>:SYST:ERR?</code> 并记录。第三，多线程/共享仪器：同一台仪器不能被两个线程同时 query，否则会串读；用锁或单线程调度，所有 query 配对读取，超时后重新同步（清空缓冲/重启会话）。 </p><pre><code>PyVISA 适配示意（命令/资源名以实际仪器为准）：
  import pyvisa
  rm = pyvisa.ResourceManager()
  psu = rm.open_resource(&quot;TCPIP0::192.168.1.50::inst0::INSTR&quot;)
  psu.timeout = 5000            # ms；按 NPLC/量程/操作设置
  psu.write_termination = &quot;\\n&quot;
  psu.read_termination = &quot;\\n&quot;
  print(psu.query(&quot;*IDN?&quot;))
  psu.write(&quot;*RST&quot;)
  psu.write(&quot;:SOUR:VOLT:PROT 21.0&quot;); psu.write(&quot;:SOUR:CURR 1.8&quot;)
  psu.query(&quot;*OPC?&quot;)            # 等命令完成（具体仪器支持情况需确认）
  psu.write(&quot;:SOUR:VOLT 8.50&quot;); psu.write(&quot;:OUTP ON&quot;)
  dmm = rm.open_resource(&quot;USB0::0x2A8D::0x1301::MY00000001::INSTR&quot;)
  dmm.timeout = 3000
  v = float(dmm.query(&quot;:MEAS:VOLT:DC?&quot;))
  # 把上面 SimPSU/SimDMM/SimScope 替换为包装类即可复用扫描循环与报告；
  # 注意：先设保护后开输出、读错误队列、每点稳定判据、异常关输出。</code></pre><div class="table-wrap"><table class="data"><caption>表 4　报告与原始数据字段（条件：自动化扫描；用于追溯与复算）</caption><thead><tr><th>类别</th><th>字段</th><th>作用</th></tr></thead><tbody><tr><td>运行身份</td><td>RUN_ID、开始/结束时间（UTC）、脚本/固件版本、操作员</td><td>把数据与版本、人员对齐</td></tr><tr><td>仪器</td><td>PSU/DMM/示波器型号、序列号、固件、校准到期日、量程/NPLC/带宽/衰减</td><td>判断结果是否在仪器能力与有效校准内</td></tr><tr><td>配置与保护</td><td>步进/范围、稳定阈值、I_LIMIT/OVP、I_ABORT/V_ABORT、线缆/sense、负载</td><td>复现同一扫描；解释保护动作</td></tr><tr><td>原始数据</td><td>每点 setpoint、v_dut、i_in、v_out、vpp、state、settle_reads、时间戳</td><td>重算效率、画曲线、查异常；不覆盖原始值</td></tr><tr><td>结果与异常</td><td>调节区范围、效率/Vout/纹波统计、OVP/UVLO 点、aborted/reason、无效点</td><td>支持结论与异常定位；保留失败记录</td></tr><tr><td>文件与校验</td><td>CSV/JSONL/报告路径、行数、校验和、生成命令</td><td>确认数据完整、防止传错版本</td></tr></tbody></table></div><h2 id="七、失效反例与检查清单" tabindex="-1">七、失效反例与检查清单 <a class="header-anchor" href="#七、失效反例与检查清单" aria-label="Permalink to &quot;七、失效反例与检查清单&quot;">​</a></h2><p><strong>失效反例：</strong><strong>现象：</strong>自动扫描 0–20 V，8.5 V 处读到 0.01 A、输出 0 V，看起来“DUT 没启动”，但手动用 DMM 量是 5 V 正常；重跑又正常。<strong>根因：</strong>不是 DUT，而是脚本在 <code>:SOUR:VOLT</code> 后立刻读，DMM 自动量程还在切换/积分未完成，读到了上一档或上一次的旧值；同时 8.5 V 前一点电流从 0.25 A 跳到 1.3 A，电源与 DUT 的输入电容需要建立时间。<strong>验证：</strong>打印每点 <code>settle_reads</code> 与读数时间戳；把稳定判据从“读一次”改为“连续两次变化小于 4 mV”；用固定量程/NPLC 10 复测；与手动 DMM 对照。<strong>对策：</strong>稳定判据、足够的读延迟、固定量程、记录 <code>settle_reads</code>、把未稳定点标为无效；在 8.0–8.5 V 加密扫描，避免把启动瞬间当成稳态。 </p><p> 另一个常见问题是“保护顺序”：先输出 ON 再设限流/OVP，或脚本异常退出时没有关输出。样例把 OVP/限流写在输出 ON 之前，并在 ABORT 与正常结束都执行 <code>:OUTP OFF</code>；真实系统应再加 <code>try/finally</code>、看门狗与急停。还有“把峰值/平均值当同一个数”“用错量程”“报告缺仪器信息”等问题，都会让自动测试看起来更快、实际更不可信。自动测试的价值是<strong>可重复、可追溯、异常可控</strong>，不是单纯省人工。 </p><ol class="steps"><li>先写清 DUT 的输入范围、最大电流、启动/保护点与负载；确定扫描范围/步长、每点稳定判据与总时间预算。</li><li>硬件保护先行：电源限流/OVP、保险丝、急停、正确的线缆与接地；示波器/探头地夹与隔离方式确认。</li><li>先配置、后开输出；输出 ON 前读 <code>*IDN?</code>/错误队列；关键步骤用 <code>*OPC?</code> 或状态确认。</li><li>每点用稳定判据（如连续两次变化小于阈值）而不是固定短延时；记录 settle_reads 与时间；不稳定点标无效或重测。</li><li>每点检查 I/V 与 PSU 错误队列；异常时关输出、记录原因、保留已采数据；不要静默跳过失败点。</li><li>报告包含仪器/固件/校准、保护设置、步进/稳定参数、原始数据、状态与异常；保存 CSV/JSONL 与脚本版本。</li><li>换真仪器后先做 IDN/单点/限流/OVP 冒烟测试，再跑全扫描；对超时、量程、NPLC、终止符、SCPI 命令差异逐项确认。</li><li>用故障注入（降低阈值、断线、超时）验证保护与恢复；高压/大电流/电池测试改用隔离与联锁并双人复核。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文的 DUT、仪器 IDN、读数、效率、纹波与 OVP/UVLO 点均为<strong>仿真模型与构造数据</strong>，脚本用于演示自动测试流程；不代表任何具体电源、DMM、示波器或模块的性能。实际 SCPI 命令、量程、NPLC、示波器测量与保护设置以仪器手册和 DUT 规格为准。Demo 仅覆盖 0–20 V 低压小功率；扩展到高压/市电/电池/大电容时，必须按适用安全标准与实验室规程重新设计隔离、接地、限流、放电与急停。 文中工程判断属 D 级经验，需结合本实验室复测与风险评审使用。</p><ol><li><strong>IEEE Std 488.2-1992</strong>：可编程仪器消息交换、通用命令、状态报告与错误报告的通用基础；<code>*IDN?</code>、<code>*OPC?</code>、<code>*RST</code> 等来源。等级：B。</li><li><strong>SCPI Consortium，SCPI-99（Standard Commands for Programmable Instruments）</strong>：SCPI 命令树、参数与状态模型；实际仪器可扩展或裁剪，命令以具体手册为准。等级：B。</li><li><strong>IVI Foundation，VISA Specification（现行版）</strong>：VISA 资源、会话、超时与读写终止符；PyVISA 的底层依据。等级：B。</li><li><strong>PyVISA 官方文档（现行版）</strong>：资源管理、读写/查询、超时、终止符与二进制传输；以官方最新文档为准。等级：B。</li><li><strong>Keysight E36300 Series Programmable DC Power Supply User&#39;s Guide</strong>：电源输出、限流/OVP、远端 sense、SCPI 命令与保护设置；具体型号/版本以所持手册为准。等级：A。</li><li><strong>Keysight 34460A/34461A/34465A/34470A Truevolt Digital Multimeter User&#39;s Guide</strong>：DCV/DCI 量程、NPLC、自动调零、读数与 SCPI 命令。等级：A。</li><li><strong>Keysight InfiniiVision 3000T/4000X Series Oscilloscope User&#39;s Guide</strong>：通道、耦合、带宽限制、自动测量与 SCPI；Vpp/VAVG 设置以型号手册为准。等级：A。</li><li><strong>IEC 61010-1（现行版），Safety requirements for electrical equipment for measurement, control, and laboratory use</strong>：测量/控制/实验室设备的安全要求；用于理解接地、隔离、污染等级与测量类别边界。等级：B。</li></ol><p> 相关页面：<a href="/device/08-automation-selection/01-scpi-pyvisa.html">SCPI、VISA 与 PyVISA 自动化</a> · <a href="/device/08-automation-selection/02-daq-datalogger.html">数据采集与记录仪</a> · <a href="/device/08-automation-selection/07-data-logging-analysis.html">测量数据记录与分析：时间戳、对齐与不确定度</a> · <a href="/device/08-automation-selection/08-lab-quality-safety.html">实验室质量与安全体系</a> · <a href="/device/08-automation-selection/">自动化、选型与排障（章节入口）</a>。截至 2026-12，本文为工程方法 Demo，不替代仪器手册、DUT 规格与实验室安全评审。 </p>`,38)])])}const f=o(u,[["render",d]]);export{q as __pageData,f as default};
