import{_ as t,o,c as d,a6 as r}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"示波器自动化 Demo：SCPI 采集、波形保存与批量测量","description":"用 Python + SCPI 的模拟传输层完整跑通一次 12 V 电源纹波采集：配置通道与触发、设置记录点数、读 preamble 与波形、换算物理量、统计纹波并生成报告，附错误重试、削顶检测、失效反例和真实仪器的接入方法。","frontmatter":{"title":"示波器自动化 Demo：SCPI 采集、波形保存与批量测量","description":"用 Python + SCPI 的模拟传输层完整跑通一次 12 V 电源纹波采集：配置通道与触发、设置记录点数、读 preamble 与波形、换算物理量、统计纹波并生成报告，附错误重试、削顶检测、失效反例和真实仪器的接入方法。","outline":[2,3]},"headers":[],"relativePath":"device/02-oscilloscope/13-scope-automation-demo.md","filePath":"device/02-oscilloscope/13-scope-automation-demo.md","lastUpdated":1798101588000}'),n={name:"device/02-oscilloscope/13-scope-automation-demo.md"};function s(i,e,a,c,p,l){return o(),d("div",null,[...e[0]||(e[0]=[r(`<header class="doc-head"><div class="eyebrow">设备 · 02 示波器 · 自动化 Demo</div><h1>示波器自动化 Demo：SCPI 采集、波形保存与批量测量</h1><p class="doc-lead"> 把示波器接进自动测试，最容易犯的错不是 SCPI 拼错，而是“命令都返回了，读数却不可信”：默认 1000 点记录把 100 kHz 纹波混叠成 20 mVpp 并判合格，超时后重试把旧波形当新波形，二进制数据按 ASCII 解析出一堆零。本页先给出可离线运行的模拟传输层 Demo，完整走通配置、触发、取 preamble、读波形、换算、统计与报告；再讲真实仪器的接入差异、超时重试、削顶检测和安全边界。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-OSC-13</span><span class="chip">维度：02 · 示波器</span><span class="chip tone-brand">对象：SCPI / PyVISA / 纹波自动测试</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住：自动化 = 状态可确认 + 数据可换算 + 失败可恢复</div><p>SCPI 命令发出去只代表“写入了”，不代表“配置生效”“已触发”“数据是本次的”。可靠脚本要在关键节点查询状态（<code>*OPC?</code>、触发状态、<code>:SYSTem:ERRor?</code>），读取并校验 preamble（点数、采样率、档位、偏置），把原始数据按正确编码与换算公式还原成物理量，检测削顶/溢出，再对超时与错误队列做有限重试。离线模拟传输层能让你在没有仪器时验证这些逻辑；真实硬件接入时只需替换传输层并核对命令树。</p></div><p> 产线上测 12 V 电源模块的输出纹波，人工方式是每块板接好探头、按单次、截图、目测 Vpp 并登记。自动化第一版脚本这样写：打开资源、发几条配置、<code>:SINGLE</code>、等 1 秒、<code>:WAV:DATA?</code>、按 ASCII 解析、算最大值减最小值。结果整批产品都显示约 20 mVpp、全部 PASS；但研发用示波器手动测同一块板是 168 mVpp，超过 150 mVpp 的限值。问题出在脚本没有设置记录点数：示波器默认 1000 点，10 ms 的记录窗里采样率只剩 100 kSa/s，100 kHz 纹波每周期只有 1 个采样点，整周期采样变成近似直流；1 MHz 分量也被混叠到直流，剩下的只有噪声与量化台阶。 </p><p> 这个案例说明：自动化测试的核心不是“把命令发出去”，而是“证明这次读数有效”。下面先讲 SCPI 与 VISA 链路，再讲一次纹波采集的命令顺序、preamble 换算和异常处理，然后给出可直接运行的模拟 Demo 与真实仪器接入方式。SCPI 语法基础与 PyVISA 安装见 <a href="/device/08-automation-selection/01-scpi-pyvisa.html">SCPI 与 PyVISA 自动化基础</a>；探头与接地对纹波的影响见 <a href="/device/02-oscilloscope/08-power-integrity-probing.html">电源完整性与低电平探测</a>；测量不确定度与报告口径见 <a href="/device/01-foundations/05-measurement-uncertainty-report.html">测量不确定度实战</a>。 </p><h2 id="自动化链路-从-pc-到示波器" tabindex="-1">自动化链路：从 PC 到示波器 <a class="header-anchor" href="#自动化链路-从-pc-到示波器" aria-label="Permalink to &quot;自动化链路：从 PC 到示波器&quot;">​</a></h2><p> 典型链路由 PC 上的测试脚本、VISA 库（Virtual Instrument Software Architecture）、物理总线（USB-TMC、LXI/以太网、GPIB 或串口）和示波器组成。Python 常用 PyVISA 访问 VISA 资源，资源字符串形如 <code>USB0::0x2A8D::0x1768::MY12345678::INSTR</code> 或 <code>TCPIP0::192.168.1.50::INSTR</code>，具体格式由仪器接口与 VISA 实现决定。先 <code>list_resources()</code> 找到资源，再 <code>open_resource()</code> 打开；查询 <code>*IDN?</code> 确认型号与固件，之后才发具体命令。 </p><p> SCPI（Standard Commands for Programmable Instruments）采用树状命令与“写命令 + 查询”的模式，例如 <code>:CHANnel1:SCALe 0.05</code> 设置垂直档位，<code>:CHANnel1:SCALe?</code> 回读。不同厂商/系列的记录长度、波形前言与数据读取命令差异很大：是德（Keysight）InfiniiVision 系列常见 <code>:ACQuire:POINts</code>、<code>:WAVeform:PREamble?</code>、<code>:WAVeform:DATA?</code>；泰克（Tektronix）部分系列使用 <code>:HORizontal:RECOrdlength</code>、<code>:WFMPRE?</code>、<code>:CURVE?</code> 或新版 <code>:WAVeform</code> 命令树。写脚本前必须查对应型号的 Programmer Manual，不能把一套命令当成跨品牌通用。 </p><p> 通信层还要注意：每条命令的终止符（通常 <code>\\n</code>）、超时（<code>timeout</code>，单位 ms）、读写终止符、二进制块头（<code>#</code> + 长度位数 + 长度 + 数据）、字节序与数据宽度。默认超时太短会在长记录读取时误报超时；太长会让真故障卡死整条产线。建议按操作设置超时（配置 1–2 s，读取 5–15 s），并记录每次失败的原始错误。 </p><h2 id="一次纹波采集的-scpi-顺序" tabindex="-1">一次纹波采集的 SCPI 顺序 <a class="header-anchor" href="#一次纹波采集的-scpi-顺序" aria-label="Permalink to &quot;一次纹波采集的 SCPI 顺序&quot;">​</a></h2><p> 测 12 V 电源轨上 100 kHz 开关纹波，目标限值 150 mVpp，探头用 1X（或按实际衰减比设置），AC 耦合隔掉 12 V 直流，开启 20 MHz 带宽限制以降低高频噪声（若要看高频尖峰则不能开）。记录窗取 10 ms（覆盖 1000 个 100 kHz 周期），采样率 10 MSa/s，因此需要 100,000 点；8 bit 垂直档位 50 mV/div，偏置 0，触发源为通道 1、边沿、电平 0 V（AC 耦合后的纹波过零附近）。命令顺序与每一步的验证点如下。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 纹波自动采集的命令顺序与验证点（命令为 Keysight/是德风格示意；Tektronix 等系列的命令树、preamble 与数据块格式不同，以对应型号编程手册为准）</caption><thead><tr><th>步骤</th><th>命令示例</th><th>作用</th><th>验证 / 陷阱</th></tr></thead><tbody><tr><td>连接与识别</td><td><code>*IDN?</code>、<code>*RST</code>、<code>*CLS</code></td><td>确认型号、复位、清状态</td><td>核对固件与资源；复位后所有设置回到默认，包括点数</td></tr><tr><td>通道配置</td><td><code>:CHANnel1:COUPling AC</code>、<code>:CHANnel1:BWLimit 20M</code>、<code>:CHANnel1:SCALe 0.05</code>、<code>:CHANnel1:OFFSet 0</code></td><td>耦合、带宽限制、垂直档位与偏置</td><td>回读档位；确认探头衰减比与通道设置一致；AC 耦合有隔直电容耐压与建立时间</td></tr><tr><td>记录设置</td><td><code>:ACQuire:POINts 100000</code>、<code>:ACQuire:SRATe 10e6</code>（或时基/记录长度命令）</td><td>设置采样率与点数</td><td><b>必须显式设置点数</b>；确认 <code>points / record_time = fs_eff</code> 满足采样要求</td></tr><tr><td>触发配置</td><td><code>:TRIGger:EDGE:SOURce CHANnel1</code>、<code>:TRIGger:EDGE:LEVel 0</code>、<code>:TRIGger:EDGE:SLOPe POSitive</code></td><td>边沿触发源、电平、斜率</td><td>确认触发模式不是 AUTO 导致未触发也返回旧波形；可用 <code>:TRIGger:STATus?</code> 检查</td></tr><tr><td>单次采集</td><td><code>:SINGle</code>、<code>*OPC?</code>、<code>:TRIGger:STATus?</code></td><td>启动单次并等待完成</td><td><code>*OPC?</code> 返回 1 只说明操作完成，不保证触发；需检查状态为 SAVE/STOP 且触发过</td></tr><tr><td>读波形前言</td><td><code>:WAVeform:PREamble?</code>（泰克为 <code>:WFMPRE?</code> 等）</td><td>取格式、点数、采样率、档位、偏置、编码</td><td>核对返回点数与请求一致；核对编码/字节序；不要用上一次的 preamble</td></tr><tr><td>读波形数据</td><td><code>:WAVeform:DATA?</code></td><td>读原始采样点</td><td>区分 ASCII / 二进制（RIBinary、RPBinary 等）；二进制按块头长度读取；超时重试后要确认数据属于本次采集</td></tr><tr><td>查错误队列</td><td><code>:SYSTem:ERRor?</code>（循环读到 0）</td><td>确认无非法参数、命令冲突</td><td>SCPI 错误常常不抛出异常，只在错误队列里；不能只看有没有 Python 异常</td></tr></tbody></table></div><p> 真实仪器的“读波形”往往是二进制块而非文本，且数据编码与字节序由 preamble 或格式命令决定。以 8 bit 为例，原始码值 0–255 对应垂直方向 256 级；若满屏 8 格、每格 25 级，则 1 格 = 档位电压，换算到电压还要减去偏置并加回零点。不同厂商的公式写法不同：常见形式是 <code>V = (raw − YOFF) × YMULT + YZERO</code>（泰克风格）或 <code>V = (raw − YREF) × YINCrement + YORIGin</code>（是德风格），其中 <code>YMULT</code> 可能是 V/LSB，也可能含探头衰减。务必用已知直流或校准方波验证一次换算，而不是只凭公式。 </p><div class="callout note"><div class="callout-title">preamble 三件事：点数、采样率、换算系数</div><p>点数决定原始数组长度；采样率决定时间轴（<code>dt = 1/fs</code>）；换算系数（档位、偏置、零点、探头比）决定纵轴。三者中任何一个与配置意图不一致，Vpp/频率/能量结果就不可信。建议脚本把 preamble 原样保存到报告里，便于事后复算；不要只保存“Vpp=168.0 mV”一个数。</p></div><h2 id="可运行-demo-模拟-scpi-采集-12-v-电源纹波" tabindex="-1">可运行 Demo：模拟 SCPI 采集 12 V 电源纹波 <a class="header-anchor" href="#可运行-demo-模拟-scpi-采集-12-v-电源纹波" aria-label="Permalink to &quot;可运行 Demo：模拟 SCPI 采集 12 V 电源纹波&quot;">​</a></h2><p> 下面这段 Python 用纯标准库实现一个“教学用最小 SCPI 仿真器”：它按真实流程接收配置命令，生成带 100 kHz 纹波（60 mV 峰值）、1 MHz 分量（15 mV 峰值）、3 mV 高斯噪声的 12 V 电源轨信号，并做 8 bit 量化（50 mV/div、25 级/格、0–255 码值）。首次 <code>:WAV:DATA?</code> 会故意抛一次超时，用来演示“超时 → 清状态 → 重试”。脚本先以默认 1000 点采集（复现失效反例），再显式设 100,000 点采集，输出统计并把结果写入 <code>ripple_report.json</code>。<b>这是软件仿真，不是实测</b>；运行环境为 Python 3.10+，不依赖 numpy 或 PyVISA。 </p><pre><code>&quot;&quot;&quot;示波器纹波自动采集 Demo：SCPI 子集 + 模拟传输层（无需真实仪器即可运行）。&quot;&quot;&quot;
import json
import math
import random


class SimScopeTransport:
    &quot;&quot;&quot;教学用最小 SCPI 仿真器：仅实现本 Demo 用到的命令子集，非任何厂商真实语法全集。&quot;&quot;&quot;
    def __init__(self, fs=10e6, record_s=10e-3, scale_v=0.05, ripple_mv=60.0):
        self.fs = fs
        self.record_s = record_s
        self.scale_v = scale_v
        self.offset_v = 0.0
        self.points = 1000          # 上电/复位后的默认值：故意留下的坑
        self.triggered = False
        self.fail_next_data = True  # 模拟一次 :WAV:DATA? 超时
        self.ripple_mv = ripple_mv
        self.rng = random.Random(20261224)

    def _write(self, cmd):
        c = cmd.strip().upper()
        if c.startswith(&quot;:CHAN1:SCAL &quot;):
            self.scale_v = float(cmd.split()[-1])
        elif c.startswith(&quot;:CHAN1:OFFS &quot;):
            self.offset_v = float(cmd.split()[-1])
        elif c.startswith(&quot;:ACQ:POIN &quot;):
            self.points = int(float(cmd.split()[-1]))
        elif c == &quot;:SINGLE&quot;:
            self.triggered = True
        elif c in (&quot;:RST&quot;, &quot;:CLS&quot;):
            self.points = 1000

    def _waveform(self):
        if self.fail_next_data:
            self.fail_next_data = False
            raise TimeoutError(&quot;:WAV:DATA? 超时（仿真）&quot;)
        fs_eff = min(self.fs, self.points / self.record_s)
        n = self.points
        dt = 1.0 / fs_eff
        vals = []
        for i in range(n):
            t = i * dt
            v = (self.ripple_mv * 1e-3 * math.sin(2 * math.pi * 100e3 * t)
                 + 15e-3 * math.sin(2 * math.pi * 1e6 * t + 0.7)
                 + self.rng.gauss(0, 3e-3) - self.offset_v)
            code = int(round(v / self.scale_v * 25)) + 128
            vals.append(max(0, min(255, code)))
        return vals

    def write(self, cmd):
        self._write(cmd)

    def query(self, cmd):
        c = cmd.strip().upper()
        if c == &quot;*IDN?&quot;:
            return &quot;SIM,SCOPE-8BIT,0,1.0&quot;
        if c == &quot;:CHAN1:SCAL?&quot;:
            return f&quot;{self.scale_v:.6g}&quot;
        if c == &quot;:ACQ:POIN?&quot;:
            return str(self.points)
        if c == &quot;:WAV:PRE?&quot;:
            fs_eff = min(self.fs, self.points / self.record_s)
            return f&quot;8,{self.points},{fs_eff:.6g},{self.scale_v:.6g},{self.offset_v:.6g}&quot;
        if c == &quot;:WAV:DATA?&quot;:
            return self._waveform()
        if c == &quot;:TRIG:STAT?&quot;:
            return &quot;SAVE&quot; if self.triggered else &quot;WAIT&quot;
        if c == &quot;*OPC?&quot;:
            return &quot;1&quot;
        raise ValueError(f&quot;未实现命令: {cmd}&quot;)


def scpi_query(inst, cmd, retries=3):
    for attempt in range(1, retries + 1):
        try:
            return inst.query(cmd)
        except TimeoutError:
            inst.write(&quot;*CLS&quot;)
            if attempt == retries:
                raise


def capture_ripple(inst, points=100_000):
    inst.write(&quot;*RST&quot;)
    inst.write(&quot;*CLS&quot;)
    inst.write(&quot;:CHAN1:COUP AC&quot;)
    inst.write(&quot;:CHAN1:BWLimit 20M&quot;)
    inst.write(&quot;:CHAN1:SCAL 0.05&quot;)
    inst.write(&quot;:CHAN1:OFFS 0.0&quot;)
    inst.write(f&quot;:ACQ:POIN {points}&quot;)
    inst.write(&quot;:ACQ:SRAT 10e6&quot;)
    inst.write(&quot;:TRIG:EDGE:SOUR CHAN1&quot;)
    inst.write(&quot;:TRIG:EDGE:LEV 0.0&quot;)
    inst.write(&quot;:SINGLE&quot;)
    assert scpi_query(inst, &quot;*OPC?&quot;) == &quot;1&quot;
    assert scpi_query(inst, &quot;:TRIG:STAT?&quot;) == &quot;SAVE&quot;
    pre = scpi_query(inst, &quot;:WAV:PRE?&quot;).split(&quot;,&quot;)
    bits, npts, fs, scale, off = int(pre[0]), int(pre[1]), float(pre[2]), float(pre[3]), float(pre[4])
    raw = scpi_query(inst, &quot;:WAV:DATA?&quot;)
    assert len(raw) == npts, &quot;点数与 preamble 不一致&quot;
    clipped = sum(1 for c in raw if c in (0, 255))
    codes_per_div = 25.0
    volts = [(c - 128) / codes_per_div * scale - off for c in raw]
    mean_v = sum(volts) / len(volts)
    ac = [v - mean_v for v in volts]
    vpp = max(volts) - min(volts)
    vrms = math.sqrt(sum(v * v for v in ac) / len(ac))
    return {&quot;bits&quot;: bits, &quot;n&quot;: npts, &quot;fs_sa_s&quot;: fs, &quot;scale_v_div&quot;: scale,
            &quot;clipped&quot;: clipped, &quot;vpp_mv&quot;: vpp * 1e3, &quot;vrms_ac_mv&quot;: vrms * 1e3,
            &quot;mean_mv&quot;: mean_v * 1e3, &quot;crest&quot;: (vpp / 2) / (vrms * math.sqrt(2)) if vrms else 0}


def run(points, label):
    inst = SimScopeTransport()
    r = capture_ripple(inst, points=points)
    ok = r[&quot;vpp_mv&quot;] &lt;= 150.0 and r[&quot;clipped&quot;] == 0
    print(f&quot;[{label}] points={r[&#39;n&#39;]}, fs_eff={r[&#39;fs_sa_s&#39;]/1e3:.0f} kSa/s, clipped={r[&#39;clipped&#39;]}, &quot;
          f&quot;Vpp={r[&#39;vpp_mv&#39;]:.1f} mV, Vrms_AC={r[&#39;vrms_ac_mv&#39;]:.1f} mV, mean={r[&#39;mean_mv&#39;]:+.2f} mV, &quot;
          f&quot;判定={&#39;PASS&#39; if ok else &#39;FAIL/需复核&#39;}&quot;)
    return r


if __name__ == &quot;__main__&quot;:
    bad = run(1000, &quot;默认点数 1000：坑&quot;)
    good = run(100_000, &quot;显式设 100000 点&quot;)
    with open(&quot;ripple_report.json&quot;, &quot;w&quot;, encoding=&quot;utf-8&quot;) as f:
        json.dump({&quot;bad_capture&quot;: bad, &quot;good_capture&quot;: good, &quot;limit_vpp_mv&quot;: 150.0}, f, ensure_ascii=False, indent=2)
    print(&quot;已写出 ripple_report.json；SCPI 超时重试 1 次后成功&quot;)</code></pre><p> 保存为 <code>scope_ripple_demo.py</code> 并运行 <code>python scope_ripple_demo.py</code>，预期输出如下（已在本机 Python 3.12 实际运行核对；随机种子固定，结果可复现）： </p><pre><code>[默认点数 1000：坑] points=1000, fs_eff=100 kSa/s, clipped=0, Vpp=20.0 mV, Vrms_AC=3.0 mV, mean=+9.56 mV, 判定=PASS
[显式设 100000 点] points=100000, fs_eff=10000 kSa/s, clipped=0, Vpp=168.0 mV, Vrms_AC=43.8 mV, mean=+0.01 mV, 判定=FAIL/需复核
已写出 ripple_report.json；SCPI 超时重试 1 次后成功</code></pre><p> 这段输出本身就是失效反例：默认 1000 点时，<code>fs_eff = min(fs, points / record_s) = 100 kSa/s</code>，100 kHz 纹波每周期恰好 1 个采样点，整周期采样被折叠成直流；1 MHz 分量在 100 kSa/s 下也被混叠到直流，表现为均值偏 +9.56 mV。于是 Vpp 只剩噪声的 20 mV，错误地 PASS。把点数设为 100,000 后，fs_eff 回到 10 MSa/s，Vpp = 168.0 mV、Vrms_AC = 43.8 mV、均值约 0，落入 FAIL/需复核，与设计波形（60 mV 峰值 + 15 mV 峰值 + 3 mV 噪声）一致：理论 Vpp 约 120 + 30 + 6σ ≈ 168 mV。 </p><p> 接到真实仪器时，不需要重写采集逻辑，只替换传输层：让适配器实现 <code>write()</code> 与 <code>query()</code>，内部用 PyVISA 发命令并处理二进制块即可。下面的骨架需要真实示波器与 PyVISA，<b>未在本机运行</b>，仅示意接入方式；命令与数据格式以所用型号编程手册为准： </p><pre><code>import pyvisa

class VisaScopeTransport:
    def __init__(self, resource):
        rm = pyvisa.ResourceManager()
        self.inst = rm.open_resource(resource)
        self.inst.timeout = 8000          # ms，按读取长度调整
        self.inst.write_termination = &quot;\\n&quot;
        self.inst.read_termination = &quot;\\n&quot;

    def write(self, cmd):
        self.inst.write(cmd)

    def query(self, cmd):
        return self.inst.query(cmd).strip()

# 用法：transport = VisaScopeTransport(&quot;USB0::0x2A8D::0x1768::MY12345678::INSTR&quot;)
# 真实仪器上还需把 :WAVeform:DATA? 的二进制块按 preamble 解析，
# 并以上述 scpi_query() 重试、错误队列检查与削顶检测包住。</code></pre><h2 id="读数怎么变成物理量-编码、点数与削顶" tabindex="-1">读数怎么变成物理量：编码、点数与削顶 <a class="header-anchor" href="#读数怎么变成物理量-编码、点数与削顶" aria-label="Permalink to &quot;读数怎么变成物理量：编码、点数与削顶&quot;">​</a></h2><p> 仿真里数据是 Python 整数列表，换到真实仪器就多出四层：<b>编码</b>（ASCII、RIBinary、RPBinary 等）、<b>字节序</b>（大端/小端）、<b>数据宽度</b>（1 字节、2 字节）、<b>块头</b>（IEEE 488.2 二进制块）。以 RIBinary 为例，数据以 <code>#</code> 开头，后跟一位表示长度位数的数字、若干位块长度和原始字节；接收方必须先按块头读出准确字节数，再按 preamble 里的字节数与格式解包，不能把整个响应直接 <code>split()</code> 或按文本解析。读完后检查：点数与 preamble 一致、时间轴范围与记录长度一致、码值是否触碰 0/255（削顶）、AC 耦合下均值是否接近 0。 </p><p> 削顶（Clipping）是自动化里最危险的静默错误：波形超出垂直范围后会被削成满码，Vpp 读数被“压”在某个值上，看起来稳定却完全错误。检测方法是检查原始码是否出现边界值（8 bit 的 0/255，或持续大面积贴近边界）；发现削顶应增大垂直档位并重采，或标记“未测到真实 Vpp”，不能直接判合格。类似地，AC 耦合隔直电容需要建立时间，切换后立即采集可能看到指数漂移；触发未发生、探头未接、通道关闭时都可能返回零波形或旧数据，应结合 <code>:TRIGger:STATus?</code>、均值、纹波频率与信号合理性做交叉检查。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 示波器自动采集的异常现象、检测与处理（条件：SCPI + VISA 自动测试；具体状态寄存器与命令名以型号编程手册为准）</caption><thead><tr><th>异常</th><th>典型现象</th><th>检测手段</th><th>处理</th></tr></thead><tbody><tr><td>记录点数不足</td><td>高频纹波“消失”或被混叠成低频；Vpp 偏小</td><td>核对 preamble 点数、fs_eff 与信号最高频率；检查 points/record_time</td><td>显式设置点数与采样率；fs ≥ 5–10× 纹波频率；记录覆盖 ≥10 个周期</td></tr><tr><td>读取超时</td><td>VISA 抛 Timeout，或返回空串/半截数据</td><td>设置合理超时；读长度与 preamble 对照；记录重试次数</td><td>清状态后有限重试（≤3 次）；重试仍失败则报错并保存现场，不能沿用旧波形</td></tr><tr><td>未触发 / AUTO 模式</td><td>返回的是上一次或自由运行的波形，触发位置漂移</td><td><code>*OPC?</code> 后查 <code>:TRIGger:STATus?</code>；检查触发源/电平/斜率</td><td>用单次/NORMal 模式；先用 <code>:SINGle</code> 再查状态；无触发时明确失败</td></tr><tr><td>削顶/溢出</td><td>Vpp 稳定在某个“上限”附近；波形顶部变平</td><td>检查原始码 0/255 或边界占比；比较不同档位读数</td><td>增大垂直档位重采；报告标注未削顶；不能把削顶读数用于判定</td></tr><tr><td>编码/字节序错误</td><td>读数乱跳、巨大数、Vpp 达几伏；解析出 NaN/字符串</td><td>核对 preamble 编码与字节数；用已知直流验证换算</td><td>按块头读二进制；确认大端/小端与数据宽度；保存原始块以便复现</td></tr><tr><td>档位/探头比不一致</td><td>读数整体差 10 倍或 2 倍</td><td>回读通道档位与探头设置；用已知源核对</td><td>在脚本中显式设置并回读；换算时只应用一次探头比</td></tr><tr><td>地线/探头拾取</td><td>纹波 Vpp 随接地方式变化；高频毛刺大</td><td>短地线/接地弹簧对比；带宽限制开关对比；测探头短路本底</td><td>缩短地线、用接地弹簧/同轴；明确测量带宽并记录</td></tr><tr><td>命令参数非法</td><td>无 Python 异常，但档位/点数未生效</td><td>循环读 <code>:SYSTem:ERRor?</code>；回读配置值</td><td>检查参数范围/单位/前缀；把回读值写入日志；非法即失败</td></tr></tbody></table></div><h2 id="失效反例-默认-1000-点把-100-khz-纹波-采没了" tabindex="-1">失效反例：默认 1000 点把 100 kHz 纹波“采没了” <a class="header-anchor" href="#失效反例-默认-1000-点把-100-khz-纹波-采没了" aria-label="Permalink to &quot;失效反例：默认 1000 点把 100 kHz 纹波“采没了”&quot;">​</a></h2><p><strong>现象：</strong> 自动化脚本连续测 200 块 12 V 电源板，全部显示 Vpp ≈ 20 mV、PASS（限值 150 mVpp）；研发抽检同一批板，手工测到 168 mVpp，复测发现脚本记录点数停在 1000 点，且 <code>:SINGLE</code> 之后没有检查触发状态与采样率。 </p><p><strong>根因：</strong> 记录时间窗是 10 ms，采样率被设置成 10 MSa/s，但点数只有 1000，仪器实际以 100 kSa/s 采样（或内部抽取）；100 kHz 纹波每周期正好一个点，相位固定在接近过零处，整周期采样退化为直流，1 MHz 分量也被混叠到直流。脚本只看 Vpp，不知道 fs_eff 已经变了；同时错误队列没有检查，点数设置“没报错”掩盖了配置与记录窗的不匹配。 </p><p><strong>验证：</strong> 把 preamble 中的点数、采样率打印出来（真实仪器上回读 <code>:ACQuire:POINts?</code> 或等效命令）；用同一块板对比 1000 点与 100000 点的 Vpp；用已知频率的纹波源或信号发生器验证“采样率 ≥ 5–10× 信号频率、记录 ≥ 10 个周期”的条件；再检查触发状态与削顶计数。若 1000 点下 Vpp 随触发相位变化，也说明采样不足导致结果不稳定。 </p><p><strong>对策：</strong> 采集前显式设置点数与采样率，并在读取后把 <code>points / record_time</code> 与实际 fs 写入报告；把“fs_eff ≥ 10× 最高关心频率”和“记录 ≥ 10 个周期”作为前置断言；对 Vpp、Vrms、均值、削顶数、触发状态做交叉校验；批量测试中每块板都重新配置与回读，不能依赖上一块板留下的状态。对 100 kHz 纹波，10 MSa/s 给出每周期 100 点、10 ms 覆盖 1000 个周期，足够稳定；若还要看 1 MHz 分量，10 MSa/s 仍是其 10 倍，满足要求。 </p><div class="callout warn"><div class="callout-title">安全边界：自动化不能代替接线检查</div><p>AC 耦合挡的隔直电容有耐压与建立时间限制，测 12 V 电源轨前确认探头与通道额定电压；示波器通道地通常接保护地，禁止把地夹接到浮地或市电电位节点。50 Ω 输入端有功率限制，不能直接并入 12 V 电源轨。批量测试应有急停/断电与异常停机逻辑；脚本中不要把 <code>*RST</code>、探头切换、通道开关与高压激励放在无人值守的循环里。涉及市电、高压或大电流的测试，必须由具备资质的人员按实验室安全规程执行。</p></div><h2 id="检查清单-上线自动测试前的九项核对" tabindex="-1">检查清单：上线自动测试前的九项核对 <a class="header-anchor" href="#检查清单-上线自动测试前的九项核对" aria-label="Permalink to &quot;检查清单：上线自动测试前的九项核对&quot;">​</a></h2><ol class="steps"><li><b>资源与身份：</b>列出资源、核对 <code>*IDN?</code> 型号/固件，确认资源字符串不会连到别的仪器；设置合理超时与终止符。</li><li><b>复位与配置：</b><code>*RST</code>/<code>*CLS</code> 后逐项设置通道、耦合、带宽限制、档位、偏置、探头比；每项回读确认。</li><li><b>记录与采样：</b>显式设置点数与采样率，算出 fs_eff 与记录时长；断言 fs_eff ≥ 5–10× 最高关心频率、记录覆盖 ≥10 个周期。</li><li><b>触发与采集：</b>选对触发源/电平/斜率，使用单次或普通模式；<code>*OPC?</code> 后检查触发状态，无触发即失败。</li><li><b>数据读取：</b>按 preamble 的点数、编码、字节序与块头解析；校验点数与时间轴；保存原始数据与 preamble。</li><li><b>物理量与异常：</b>用已知直流/校准信号验证纵轴换算；检查削顶、均值异常、Vpp 漂移与错误队列。</li><li><b>超时与重试：</b>限定重试次数并记录每次错误；重试后重新确认触发与数据新鲜度；失败时保存现场而不是沿用旧数据。</li><li><b>判定与报告：</b>把限值、判定规则、U（如适用）、原始数据与设置写入报告；临界值按约定复测；不要在脚本里硬编码 PASS。</li><li><b>收尾与安全：</b>循环结束恢复仪器状态、关闭资源；确认探头/接地/量程安全；批量测试有急停与异常停机路径。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A（标准/规范原文、原厂编程手册/数据手册）、B（原厂应用笔记/工具文档）、C（教材/论文）、D（工程经验）标注。截至 2026-12，各厂商 SCPI 命令树、波形 preamble 与二进制格式会随型号和固件变化；本页命令示例仅作流程示意，真实项目请以所用示波器的 Programmer Manual、VISA 实现文档与实验室安全规程为准。Demo 输出由本机 Python 3.12 实际运行得到，属于软件仿真，不代表任何具体仪器的性能。 </p><ul><li><strong>（A 级）IEEE Std 488.2-1992</strong>，<em>IEEE Standard Codes, Formats, Protocols, and Common Commands</em>：SCPI 依赖的通用命令、状态报告、二进制块与错误队列基础。</li><li><strong>（A 级）SCPI Consortium</strong>，<em>SCPI-99: Standard Commands for Programmable Instruments</em>：SCPI 语法、树状命令与查询约定。</li><li><strong>（A 级）Keysight Technologies</strong>，InfiniiVision 系列示波器 Programmer&#39;s Guide：<code>:WAVeform:PREamble?</code>、<code>:WAVeform:DATA?</code>、<code>:ACQuire:POINts</code> 等命令与数据格式（示例风格参考，具体型号以对应版本为准）。</li><li><strong>（A 级）Tektronix</strong>，MSO/DPO 系列示波器 Programmer Manual：<code>:WFMPRE?</code>、<code>:CURVE?</code>、记录长度与波形格式命令（具体系列命令树不同，以对应手册为准）。</li><li><strong>（B 级）PyVISA 官方文档</strong>：<code>ResourceManager</code>、资源发现、超时设置与二进制数据读取示例。</li><li><strong>（B 级）Tektronix</strong>，<em>ABCs of Probes Primer</em>：纹波测量中探头衰减、接地电感、带宽限制对读数的影响。</li><li><strong>（C 级）D. A. Bell</strong>，<em>Electronic Instrumentation and Measurements</em> 等电子测量教材：可编程仪器、自动测试系统与测量误差基础。</li><li><strong>（D 级）工程经验</strong>：文中的自动测试链路、重试策略、异常表与检查清单来自产线/实验室实践，需按项目风险、仪器能力与质量体系调整。</li></ul>`,36)])])}const f=t(n,[["render",s]]);export{m as __pageData,f as default};
