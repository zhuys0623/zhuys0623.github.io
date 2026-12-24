import{_ as e,o,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"Python 仪器自动化 Demo：PyVISA、串口与日志回放","description":"用 Python + PyVISA 搭一套可运行的小型自动测试：发现仪器、SCPI 查询、超时重试、CSV/JSONL 落盘与离线回放；附模拟 DMM、本机真实输出，以及超时后缓冲区错位等失效边界。","frontmatter":{"title":"Python 仪器自动化 Demo：PyVISA、串口与日志回放","description":"用 Python + PyVISA 搭一套可运行的小型自动测试：发现仪器、SCPI 查询、超时重试、CSV/JSONL 落盘与离线回放；附模拟 DMM、本机真实输出，以及超时后缓冲区错位等失效边界。","outline":[2,3]},"headers":[],"relativePath":"host/06-python-mfc/python-instrument-demo.md","filePath":"host/06-python-mfc/python-instrument-demo.md","lastUpdated":1798101588000}'),r={name:"host/06-python-mfc/python-instrument-demo.md"};function s(a,t,c,i,u,l){return o(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">上位机 · 06 Python、MFC 与系统集成</div><h1>Python 仪器自动化 Demo：PyVISA、串口与日志回放</h1><p class="doc-lead">仪器自动化最难的不是把 <code>*IDN?</code> 读出来，而是让每一个读数都能回答“来自哪台仪器、何时采到、是否重试过、能不能离线复算”。一次超时后的盲目重试，可能让后面的读数整体错位；一份没有原始值和时间戳的 CSV，过两周就无法解释。本文用可运行的 PyVISA Demo 串起发现、查询、超时重试、落盘与回放，并把串口与真机接入的边界一并说清。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-PY-DEMO</span><span class="chip">维度：06 · Python 自动化与仪器接入</span><span class="chip tone-brand">基线：Windows · Python 3.12 · PyVISA 1.16 / pyvisa-py 0.8</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-数据-齐全-却对不上仪器日志" tabindex="-1">工程现场：数据“齐全”，却对不上仪器日志 <a class="header-anchor" href="#工程现场-数据-齐全-却对不上仪器日志" aria-label="Permalink to &quot;工程现场：数据“齐全”，却对不上仪器日志&quot;">​</a></h2><p>一个温漂测试需要连续采集 8 小时：程控电源供电，数字万用表（DMM，Digital Multimeter）每 2 秒读一次电压，脚本把值追加到 CSV（Comma-Separated Values，逗号分隔值）。第二天早上，脚本正常退出，CSV 里有 14,400 行，没有缺行。工程师拿去做最小二乘拟合，发现斜率与仪器屏幕上看到的漂移对不上；抽取几个时间点与仪器内部日志比对，读数整体提前了一位，还有 137 行是重复值。</p><p>复盘发现两个问题叠加。一是夜间一次超时触发了重试，代码在 <code>except</code> 里只打印了一句日志就继续，没有清掉会话缓冲区里的迟到响应，后续查询读到的是上一次请求的结果。二是落盘只写了时间和电压，没有写序号、重试次数、原始字符串与仪器身份，离线时无法判断哪一行是重试产生的。这类问题不会让脚本崩溃，平均值的偏差也可能很小，却足以让温漂系数、校准结论和测试报告失真。</p><p>仪器自动化的工程质量，体现在数据链路上而不是“能读到数”：资源发现与地址、会话与终止符、命令的语义与幂等性、超时后的清理、落盘字段、离线回放与对账。下面按这五段展开，最后给出一个能在本机直接运行的 PyVISA Demo，用模拟 DMM 复现一次超时重试，并验证回放结果与在线读数一致。</p><h2 id="直觉模型-一次测量是四层可校验的约定" tabindex="-1">直觉模型：一次测量是四层可校验的约定 <a class="header-anchor" href="#直觉模型-一次测量是四层可校验的约定" aria-label="Permalink to &quot;直觉模型：一次测量是四层可校验的约定&quot;">​</a></h2><p>把一次测量拆成四层：资源层回答“跟谁说话”，会话层回答“用什么 framing 与超时”，命令层回答“发了什么、预期什么响应”，数据层回答“这行读数是什么时候、在什么条件下采到的”。任何一层没有约定清楚，最后的数据就不可信。资源串写错会打开错误的设备；终止符不匹配会让 <code>query()</code> 一直等到超时；把非幂等的触发命令当查询随便重试，会让仪器多触发一次；落盘不写单位、量程与重试标记，离线分析就无法判断数据质量。</p><p>还应该区分“原始读数”和“加工结果”。原始读数至少包含仪器返回的字符串、解析后的数值、单位、采集时间、序号、重试次数与质量标记；加工结果包含滤波、单位换算、校准系数与统计值。回放时从原始读数重新计算，才能验证脚本升级、公式修复或滤波参数变化带来的影响。只存加工值，等于把当时脚本的所有假设都固化进 CSV，后续无法审计。</p><div class="table-wrap"><table class="data"><caption>表 1 · 仪器自动化的四层约定与失败证据（条件：单台仪器、单进程顺序采集；多仪器并行时还要加时钟对齐与并发锁）</caption><thead><tr><th>层</th><th>典型失败</th><th>应留下的证据</th><th>本文 Demo 的对应</th></tr></thead><tbody><tr><td>资源层</td><td>地址写错、打开到别的仪器、VISA 位数/后端不匹配</td><td>资源串、<code>*IDN?</code> 回应、后端类型</td><td>显式打开 <code>TCPIP0::127.0.0.1::端口::SOCKET</code>，打印 <code>IDN</code></td></tr><tr><td>会话层</td><td>终止符不对、超时太短、异常后缓冲残留</td><td>超时设置、重试记录、重连次数</td><td>250 ms 超时，超时后 close/reopen 再重试</td></tr><tr><td>命令层</td><td>查询与写混用、错误未检查、非幂等命令被重试</td><td>命令序列、<code>SYST:ERR?</code>、<code>*OPC?</code></td><td>配置、查询、<code>SYST:ERR?</code> 串行执行</td></tr><tr><td>数据层</td><td>缺少时间戳/序号/单位，无法回放与对账</td><td>CSV、元数据 JSON（JavaScript Object Notation）、哈希</td><td><code>ts/seq/volts/attempt</code> 与 <code>readings.meta.json</code></td></tr></tbody></table></div><h2 id="通信路径-visa、raw-socket-与串口怎么选" tabindex="-1">通信路径：VISA、raw socket 与串口怎么选 <a class="header-anchor" href="#通信路径-visa、raw-socket-与串口怎么选" aria-label="Permalink to &quot;通信路径：VISA、raw socket 与串口怎么选&quot;">​</a></h2><p>VISA（Virtual Instrument Software Architecture，虚拟仪器软件架构）为 GPIB（General Purpose Interface Bus，通用接口总线）、USB、串口、LAN（Local Area Network，局域网）等仪器提供统一资源串与读写接口；PyVISA 是 Python 侧的 VISA 绑定，可以调用厂商 VISA 实现（例如 National Instruments 的 NI-VISA），也可以走纯 Python 的 <code>pyvisa-py</code> 后端。厂商 VISA 覆盖的仪器与总线更全、发现机制更完整；<code>pyvisa-py</code> 安装轻、没有原生依赖，适合单元测试、CI 与 LAN 仪器，但对某些总线和发现能力的支持有限，具体以所用版本的后端文档为准。</p><p>资源串决定走哪条路。LAN 仪器常见 <code>TCPIP0::192.168.1.50::INSTR</code>（VXI-11 或 HiSLIP），SCPI raw socket 则是 <code>TCPIP0::192.168.1.50::5025::SOCKET</code>；串口仪器是 <code>ASRL3::INSTR</code>，需要设置波特率、终止符与超时。也可以在 <code>pyvisa-py</code> 下直接使用 <code>TCPIP0::127.0.0.1::端口::SOCKET</code>：它按字节流发命令、按终止符读响应，最适合模拟器与简单 SCPI 设备。注意 <code>SOCKET</code> 与 <code>INSTR</code> 的语义不同：前者是裸 TCP 流，后者依赖 VXI-11/HiSLIP 的发现与会话协议；把两者混用会出现“能连上但读不到”的现象。</p><p>本机 Demo 打开了 <code>pyvisa-py</code> 后端的 <code>ResourceManager(&quot;@py&quot;)</code>，执行 <code>list_resources()</code> 实际只返回了 <code>(&#39;ASRL1::INSTR&#39;,)</code>，没有列出我们临时监听在 127.0.0.1 上的模拟器——因为它不是 VXI-11 设备，<code>pyvisa-py</code> 的 TCPIP 发现也只扫描默认接口，缺少 psutil 等可选依赖时会给出提示。Demo 因此显式传入完整资源串来打开模拟器。这段经历本身是工程提醒：<strong>不要假设 <code>list_resources()</code> 会列出所有仪器</strong>，现场要同时支持配置地址、发现与人工录入，并把实际打开的资源串与 <code>*IDN?</code> 记录到本次运行元数据中。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常见仪器通信路径的选择条件（条件：Windows 上位机/测试脚本，仪器与主机在同一实验室网络或本机串口；具体支持以仪器手册与 VISA 后端文档为准）</caption><thead><tr><th>路径</th><th>资源串形态</th><th>适用条件</th><th>代价与边界</th></tr></thead><tbody><tr><td>厂商 VISA（GPIB/USB/LAN/串口）</td><td>由 <code>ResourceManager()</code> 发现</td><td>仪器型号多、总线杂、需要厂商认证与完整发现</td><td>需安装并匹配 VISA 版本的驱动；32/64 位与 Python 位数要一致</td></tr><tr><td><code>pyvisa-py</code> + TCPIP SOCKET</td><td><code>TCPIP0::host::5025::SOCKET</code></td><td>LAN 仪器提供 SCPI raw socket，或本地模拟器</td><td>纯 Python、易测试；发现能力弱，端口与终止符需查手册</td></tr><tr><td>VXI-11 / HiSLIP（<code>::INSTR</code>）</td><td><code>TCPIP0::host::INSTR</code></td><td>支持 VISA LAN 协议的仪器；需要更完整的会话语义</td><td>依赖后端实现；<code>pyvisa-py</code> 与厂商 VISA 的行为可能有差异</td></tr><tr><td>串口（VISA ASRL 或 pyserial）</td><td><code>ASRL3::INSTR</code> 或 <code>COM3</code></td><td>老仪器、Bootloader、简单单片机测试夹具</td><td>要处理波特率、终止符、流控、热插拔与共地噪声</td></tr><tr><td>原始 socket / 自写协议</td><td><code>host:port</code></td><td>非 SCPI 设备、厂商私有二进制协议</td><td>所有 framing、校验、重连、超时都要自己实现</td></tr></tbody></table></div><p>换到真机时，Demo 的采集逻辑基本不变，只改打开资源的方式：</p><pre><code>
import pyvisa

# 真实仪器：把资源串换成 VISA 后端发现到的地址；LAN 仪器常见 VXI-11/HiSLIP 的 ::INSTR
rm = pyvisa.ResourceManager()          # 使用厂商 VISA（如 NI-VISA）时会枚举出真实资源
inst = rm.open_resource(&quot;ASRL3::INSTR&quot;)  # 串口仪器，端口号按设备管理器/后端实际值
inst.baud_rate = 115200
inst.read_termination = &quot;\\n&quot;
inst.write_termination = &quot;\\n&quot;
inst.timeout = 500                     # ms；慢量程、自动量程要按手册留足

print(inst.query(&quot;*IDN?&quot;).strip())
inst.write(&quot;CONF:VOLT:DC&quot;)
print(inst.query(&quot;MEAS:VOLT:DC?&quot;).strip())
inst.close()

# 如果不用 VISA，pyserial 也能直接开串口；但要自己处理终止符、超时与重连
# import serial
# ser = serial.Serial(&quot;COM3&quot;, 115200, timeout=0.5)
# ser.write(b&quot;*IDN?\\n&quot;); print(ser.readline().decode(&quot;ascii&quot;, &quot;replace&quot;).strip())
</code></pre><h2 id="scpi-会话-握手、查询与超时重试" tabindex="-1">SCPI 会话：握手、查询与超时重试 <a class="header-anchor" href="#scpi-会话-握手、查询与超时重试" aria-label="Permalink to &quot;SCPI 会话：握手、查询与超时重试&quot;">​</a></h2><p>SCPI（Standard Commands for Programmable Instruments，可编程仪器标准命令）是一套命令语法与状态模型：<code>*IDN?</code> 查身份，<code>*RST</code> 复位，<code>CONF:VOLT:DC</code> 配置直流电压测量，<code>MEAS:VOLT:DC?</code> 触发并返回一次读数，<code>SYST:ERR?</code> 读取错误队列，<code>*OPC?</code> 查询操作是否完成。不同仪器对同一命令的支持程度、量程、积分时间与自动调零设置不同，必须查对应型号的手册；不要假设“SCPI 兼容”就等于所有命令可用。</p><p>会话层有三个容易忽略的细节。第一是终止符：<code>write_termination</code> 与 <code>read_termination</code> 要匹配仪器设置，常见是 <code>\\n</code>，也可能是 <code>\\r\\n</code> 或固定长度块。第二是超时：慢量程、自动量程切换、继电器动作和长积分时间都可能超过几百毫秒，超时值按最坏响应设置，而不是按空闲响应。第三是错误队列：每次配置或查询后读一次 <code>SYST:ERR?</code>，非零错误要落盘并终止测试，不能只看“有没有返回一个浮点数”。</p><p>对超时的处理决定数据是否正确。只读查询（如 <code>MEAS?</code>）可以有限次重试，但重试前必须让会话回到已知状态：关闭并重新打开资源，或清空输入缓冲并用 <code>*OPC?</code>/<code>*CLS</code> 重新同步。对于会改变仪器状态的命令（如触发、启动扫描、切换量程）不能盲目重试，否则可能多触发一次或让队列错位。Demo 采取的是最保守也最容易验证的做法：超时后关闭当前会话、重新打开、重试一次，并把该行的 <code>attempt</code> 记为 2；重试仍失败就终止本次采集而不是写入猜测值。</p><pre><code>
&gt; *IDN?
&lt; ACME,DMM-6500,SN-0001,1.4.2
&gt; CONF:VOLT:DC
&gt; MEAS:VOLT:DC?            # 第 1 次：模拟仪器延迟 0.8 s，主机 250 ms 超时
&lt; （无响应；主机关闭会话、重新打开、重试同一查询）
&gt; MEAS:VOLT:DC?
&lt; 12.0009
&gt; MEAS:VOLT:DC?
&lt; 12.0034
&gt; MEAS:VOLT:DC?
&lt; 12.0053
...
&gt; SYST:ERR?
&lt; 0,&quot;No error&quot;
</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · 常见异常的分类与处理（条件：单台 DMM、顺序采集；并发或多仪器时需额外的会话锁与统一时钟）</caption><thead><tr><th>异常</th><th>检测方式</th><th>建议动作</th><th>不应做什么</th></tr></thead><tbody><tr><td>读超时</td><td><code>VisaIOError</code> / 后端 TimeoutError</td><td>关闭会话、重开、重试一次；仍失败则终止</td><td>不清缓冲直接发下一条查询</td></tr><tr><td>仪器错误队列非零</td><td><code>SYST:ERR?</code> 返回非 <code>0</code></td><td>记录错误码与命令，停止采集并提示检查量程/设置</td><td>忽略错误继续写 CSV</td></tr><tr><td>返回不是数值</td><td>解析异常或科学计数法格式不符</td><td>记录原始字符串与 <code>attempt</code>，不进入统计</td><td>用 <code>float()</code> 失败后默认填 0</td></tr><tr><td>会话断开</td><td>读写报错、<code>*IDN?</code> 失败</td><td>重连并核对 <code>*IDN?</code> 是否仍是原仪器</td><td>不核对就继续，换了仪器也不知道</td></tr><tr><td>触发命令超时</td><td>超时发生在 <code>INIT</code>、<code>TRIG</code> 等状态命令</td><td>先读状态与错误队列，必要时复位</td><td>自动重试非幂等命令</td></tr></tbody></table></div><h2 id="可运行-demo-12-点采集、一次超时与离线回放" tabindex="-1">可运行 Demo：12 点采集、一次超时与离线回放 <a class="header-anchor" href="#可运行-demo-12-点采集、一次超时与离线回放" aria-label="Permalink to &quot;可运行 Demo：12 点采集、一次超时与离线回放&quot;">​</a></h2><p>Demo 只依赖 <code>pyvisa</code> 与 <code>pyvisa-py</code>，在本机启动一个监听 127.0.0.1 的 SCPI 模拟器（返回固定 <code>*IDN?</code>、按正弦加噪声生成约 12 V 的读数，并故意让第一次电压查询延迟 0.8 秒），客户端超时设为 250 毫秒。安装与运行方式：<code>python -m pip install pyvisa pyvisa-py</code>，保存为 <code>instrument_demo.py</code> 后执行 <code>python instrument_demo.py</code>；脚本会在同目录的 <code>out/</code> 下写 <code>readings.csv</code> 与 <code>readings.meta.json</code>。本机验证环境为 Python 3.12.14、PyVISA 1.16.2、pyvisa-py 0.8.1，2026-12-24。</p><pre><code>
import csv
import hashlib
import json
import math
import random
import socket
import statistics
import threading
import time
from datetime import datetime, timezone
from pathlib import Path

import pyvisa
from pyvisa.errors import VisaIOError

OUT = Path(__file__).resolve().parent / &quot;out&quot;
OUT.mkdir(exist_ok=True)
IDN = &quot;ACME,DMM-6500,SN-0001,1.4.2&quot;


class ScpiInstrument:
    &quot;&quot;&quot;Deterministic DMM simulator: 12.000 V +/- 6 mV plus noise.&quot;&quot;&quot;

    def __init__(self):
        self.sock = socket.socket()
        self.sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self.sock.bind((&quot;127.0.0.1&quot;, 0))
        self.sock.listen(4)
        self.port = self.sock.getsockname()[1]
        self.rng = random.Random(20261224)
        self.sample_no = 0
        self.drop_first = True
        self.query_count = 0
        self.connections = 0
        self.lock = threading.Lock()
        self.stop = False
        threading.Thread(target=self._serve, daemon=True).start()

    def _serve(self):
        while not self.stop:
            try:
                conn, _ = self.sock.accept()
            except OSError:
                break
            with self.lock:
                self.connections += 1
            threading.Thread(target=self._handle, args=(conn,), daemon=True).start()

    def _reading(self):
        value = 12.000 + 0.004 * math.sin(self.sample_no * 0.7) + self.rng.gauss(0, 0.0012)
        self.sample_no += 1
        return f&quot;{value:.4f}&quot;

    def _handle(self, conn):
        buf = b&quot;&quot;
        with conn:
            while True:
                data = conn.recv(4096)
                if not data:
                    break
                buf += data
                while b&quot;\\n&quot; in buf:
                    raw, buf = buf.split(b&quot;\\n&quot;, 1)
                    cmd = raw.decode(&quot;ascii&quot;, &quot;replace&quot;).strip()
                    if not cmd:
                        continue
                    with self.lock:
                        self.query_count += 1
                    reply = self._dispatch(cmd)
                    if reply is not None:
                        try:
                            conn.sendall((reply + &quot;\\n&quot;).encode(&quot;ascii&quot;))
                        except OSError:
                            return

    def _dispatch(self, cmd):
        if cmd == &quot;*IDN?&quot;:
            return IDN
        if cmd == &quot;MEAS:VOLT:DC?&quot;:
            if self.drop_first:
                self.drop_first = False
                time.sleep(0.8)
            return self._reading()
        if cmd == &quot;SYST:ERR?&quot;:
            return &#39;0,&quot;No error&quot;&#39;
        if cmd == &quot;*OPC?&quot;:
            return &quot;1&quot;
        if cmd in (&quot;CONF:VOLT:DC&quot;, &quot;*RST&quot;, &quot;TRIG:SOUR IMM&quot;):
            return None
        return &#39;-113,&quot;Undefined header&quot;&#39; if cmd.endswith(&quot;?&quot;) else None


def read_one(rm, address):
    inst = rm.open_resource(address, read_termination=&quot;\\n&quot;, write_termination=&quot;\\n&quot;, timeout=250)
    return inst


def capture(address):
    rm = pyvisa.ResourceManager(&quot;@py&quot;)
    print(&quot;resources(@py) =&quot;, rm.list_resources())
    inst = read_one(rm, address)
    try:
        print(&quot;IDN =&quot;, inst.query(&quot;*IDN?&quot;).strip())
        inst.write(&quot;CONF:VOLT:DC&quot;)
        rows, timeouts = [], 0
        for seq in range(12):
            for attempt in (1, 2):
                try:
                    text = inst.query(&quot;MEAS:VOLT:DC?&quot;).strip()
                    volts = float(text)
                    break
                except VisaIOError:
                    timeouts += 1
                    print(f&quot;timeout on sample {seq} attempt {attempt} -&gt; close, reopen, retry&quot;)
                    try:
                        inst.close()
                    except Exception:
                        pass
                    time.sleep(0.05)
                    inst = read_one(rm, address)
            rows.append({&quot;seq&quot;: seq, &quot;volts&quot;: volts, &quot;attempt&quot;: attempt})
            rows[-1][&quot;ts&quot;] = datetime.now(timezone.utc).isoformat(timespec=&quot;milliseconds&quot;)
        err = inst.query(&quot;SYST:ERR?&quot;).strip()
        print(&quot;SYST:ERR? =&quot;, err)
        return rows, timeouts, err
    finally:
        try:
            inst.close()
        except Exception:
            pass


def main():
    sim = ScpiInstrument()
    address = f&quot;TCPIP0::127.0.0.1::{sim.port}::SOCKET&quot;
    rows, timeouts, err = capture(address)

    csv_path = OUT / &quot;readings.csv&quot;
    with csv_path.open(&quot;w&quot;, newline=&quot;&quot;, encoding=&quot;utf-8&quot;) as fh:
        writer = csv.DictWriter(fh, fieldnames=[&quot;ts&quot;, &quot;seq&quot;, &quot;volts&quot;, &quot;attempt&quot;])
        writer.writeheader()
        for row in rows:
            writer.writerow(row)
    meta = {&quot;instrument&quot;: IDN, &quot;address&quot;: address, &quot;timeouts&quot;: timeouts, &quot;last_error&quot;: err,
            &quot;samples&quot;: len(rows), &quot;mode&quot;: &quot;simulated-instrument&quot;,
            &quot;csv_sha256&quot;: hashlib.sha256(csv_path.read_bytes()).hexdigest()}
    (OUT / &quot;readings.meta.json&quot;).write_text(json.dumps(meta, indent=2), &quot;utf-8&quot;)

    print(&quot;samples =&quot;, len(rows), &quot;timeouts =&quot;, timeouts, &quot;connections =&quot;, sim.connections)
    print(&quot;first/last =&quot;, {k: rows[0][k] for k in (&quot;seq&quot;, &quot;volts&quot;, &quot;attempt&quot;)},
          {k: rows[-1][k] for k in (&quot;seq&quot;, &quot;volts&quot;, &quot;attempt&quot;)})
    print(&quot;csv =&quot;, csv_path.relative_to(Path(__file__).resolve().parent))
    print(&quot;csv sha256[:16] =&quot;, meta[&quot;csv_sha256&quot;][:16])

    replay = list(csv.DictReader(csv_path.open(encoding=&quot;utf-8&quot;)))
    volts = [float(r[&quot;volts&quot;]) for r in replay]
    live = [r[&quot;volts&quot;] for r in rows]
    print(f&quot;replay n={len(volts)} mean={statistics.mean(volts):.4f} &quot;
          f&quot;min={min(volts):.4f} max={max(volts):.4f} stdev={statistics.stdev(volts):.4f}&quot;)
    print(&quot;replay == live:&quot;, [float(r[&quot;volts&quot;]) for r in replay] == live)
    sim.stop = True
    sim.sock.close()


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下。可以看到：<code>resources(@py)</code> 只列出串口资源；<code>*IDN?</code> 确认打开的是模拟 DMM；第 0 个样本第一次查询超时，关闭会话并重连后重试成功，<code>connections = 2</code>；随后 11 个样本一次成功；<code>SYST:ERR?</code> 为无错误；12 个样本写入 CSV，并用元数据记录仪器身份、地址、超时次数与 CSV 的 SHA-256；回放读回 12 个值，均值、最小值、最大值、标准差与在线读数一致，<code>replay == live: True</code>。</p><pre><code>
resources(@py) = (&#39;ASRL1::INSTR&#39;,)
IDN = ACME,DMM-6500,SN-0001,1.4.2
timeout on sample 0 attempt 1 -&gt; close, reopen, retry
SYST:ERR? = 0,&quot;No error&quot;
samples = 12 timeouts = 1 connections = 2
first/last = {&#39;seq&#39;: 0, &#39;volts&#39;: 12.0009, &#39;attempt&#39;: 2} {&#39;seq&#39;: 11, &#39;volts&#39;: 12.004, &#39;attempt&#39;: 1}
csv = out\\readings.csv
csv sha256[:16] = 2612596f8a924029
replay n=12 mean=12.0010 min=11.9945 max=12.0053 stdev=0.0032
replay == live: True
</code></pre><p>这里的输出全部来自构造的模拟仪器，不是实测电压；它证明的是采集、重试、落盘与回放链路。真机验证要额外核对三件事：把模拟器换成真地址后 <code>*IDN?</code> 是否匹配、超时阈值与量程/积分时间是否匹配、读数与前面板/校准证书是否在预期误差内。回放一致只能说明“文件与在线数据一致”，不能说明“测量准确”。</p><h2 id="数据落盘与离线回放-让每个读数可追溯" tabindex="-1">数据落盘与离线回放：让每个读数可追溯 <a class="header-anchor" href="#数据落盘与离线回放-让每个读数可追溯" aria-label="Permalink to &quot;数据落盘与离线回放：让每个读数可追溯&quot;">​</a></h2><p>CSV 的头是 <code>ts,seq,volts,attempt</code>，每行一个样本；<code>ts</code> 是 UTC（Coordinated Universal Time，协调世界时）时间戳，<code>seq</code> 从 0 递增，<code>volts</code> 是解析后的数值，<code>attempt</code> 记录该样本成功前尝试了几次。元数据 JSON 记录仪器 <code>*IDN?</code> 回应、资源串、超时次数、最后一次 <code>SYST:ERR?</code>、样本数、采集模式（<code>simulated-instrument</code>）以及 CSV 的 SHA-256。这样，拿到 CSV 的人不用问“这是哪台表、用什么地址、重试过几次”，也能验证文件没有被改过。</p><p>回放逻辑应当独立于采集逻辑：读 CSV、校验字段与哈希、重算统计值、与在线内存值比对。Demo 用标准库 <code>csv</code> 与 <code>statistics</code> 完成回放，输出 <code>n=12 mean=12.0010 min=11.9945 max=12.0053 stdev=0.0032</code>；这些数字是由模拟器的确定性随机种子与噪声生成的，可以在同版本 Python 下复现。真实项目的回放还要把校准系数、量程、NPLC（Number of Power Line Cycles，工频周期积分数）、自动调零、温度与仪器固件版本纳入元数据，否则“同样的 CSV”可能对应不同的测量条件。</p><p>落盘策略要面向失败：写入过程中掉电可能留下半行，回放脚本要能跳过或报告尾部损坏行；CSV 适合人工查看，但并发写入需要单写者或锁；高采样率下可以用 JSONL 或二进制追加，之后按月归档并生成校验清单。不要每采一个点都重写整个文件：Demo 为了简洁先收集在内存再一次写入，真实长时测试应按行 flush，并定期重算校验值。文件名里带上日期、工单与仪器编号，避免覆盖；原始数据与加工后数据分开存放。</p><div class="table-wrap"><table class="data"><caption>表 4 · 读数落盘字段的最小集合（条件：单仪器、单通道、电压测量；多通道/多仪器应加入通道号、仪器资源串与统一时间基准）</caption><thead><tr><th>字段</th><th>示例</th><th>必要性</th><th>说明与边界</th></tr></thead><tbody><tr><td><code>ts</code></td><td><code>2026-12-24T06:48:24.780+00:00</code></td><td>必需</td><td>UTC、毫秒或微秒；长时测试要保证时钟单调，回放时按序而非按时间差推断</td></tr><tr><td><code>seq</code></td><td><code>0..11</code></td><td>必需</td><td>唯一序，比时间戳更能暴露错位；多轮重试时同一 <code>seq</code> 只保留成功行</td></tr><tr><td><code>volts</code></td><td><code>12.0009</code></td><td>必需</td><td>解析后的数值；同时建议保留原始响应字符串以核对格式与溢出</td></tr><tr><td><code>attempt</code></td><td><code>1</code> 或 <code>2</code></td><td>必需</td><td>标记重试；统计与质量控制可按它分组</td></tr><tr><td>仪器身份</td><td><code>ACME,DMM-6500,SN-0001,1.4.2</code></td><td>必需</td><td>写入元数据或每行；换仪器、换固件后可追溯</td></tr><tr><td>测量条件</td><td>量程、NPLC、自动调零、温度</td><td>建议必需</td><td>没有条件，电压值的误差与不确定度无法解释</td></tr><tr><td>文件哈希</td><td>SHA-256 前 16 位/全量</td><td>建议必需</td><td>与原始数据一起归档；变更文件后需要重新记录</td></tr></tbody></table></div><h2 id="失效反例-超时后未清理缓冲-读数整体错位" tabindex="-1">失效反例：超时后未清理缓冲，读数整体错位 <a class="header-anchor" href="#失效反例-超时后未清理缓冲-读数整体错位" aria-label="Permalink to &quot;失效反例：超时后未清理缓冲，读数整体错位&quot;">​</a></h2><p><strong>现象</strong>：夜间一次 <code>MEAS:VOLT:DC?</code> 超时后，脚本在 <code>except</code> 里重试并继续；第二天 CSV 行数完整，但第 <code>k</code> 行之后的所有读数向前错了一位，个别读数还与上一轮重复。均值变化很小，标准差也正常，只有把原始值与仪器内部日志按时间对照才能发现。</p><p><strong>根因</strong>：仪器在主机超时后仍然把迟到的响应发了出来，主机的读缓冲里留着上一条响应；重试时发出的查询先读到了旧响应，于是“新命令拿到旧答案”。如果代码只判断“读到了一个浮点数”，这个错位会一直被当作正常数据。直接复用会话、只清空 Python 变量、或者缩短超时但不清缓冲，都会加重问题；后续的 <code>SYST:ERR?</code> 往往还是 <code>0,&quot;No error&quot;</code>，因为仪器本身没有报错。</p><p><strong>验证</strong>：构造可重复的故障注入——让模拟器只延迟第一次查询，比较“超时后直接重试”和“关闭会话后重试”两种实现：前者会在第 1 个样本读到上一次的迟到响应，后续整体偏移；后者 <code>connections</code> 增加、样本值与序号仍一一对应。现场可以另发一条 <code>*IDN?</code> 或 <code>*OPC?</code> 期望得到可辨识的响应，确认是否读到了旧数据。把超时次数与重连次数写入日志，能帮助事后定位。</p><p><strong>对策</strong>：超时后关闭并重开会话（如 Demo 所做），或按仪器手册执行清缓冲与同步（读空输入、<code>*CLS</code>、<code>*OPC?</code> 屏障）；重试次数设上限并对非幂等命令禁用自动重试；每行保留 <code>seq</code> 与 <code>attempt</code>，对 <code>attempt&gt;1</code> 的行做额外抽检；在报告里写明“超时重试发生次数”。如果仪器本身会把迟到响应排队，单靠 <code>read()</code> 清一次未必够，应以厂商手册给出的同步方法与真机故障注入测试为准。</p><div class="callout warn"><div class="callout-title">回放一致不等于测量正确</div><p>Demo 的 <code>replay == live: True</code> 只证明了“落盘的值与在线内存一致”。它不能证明仪器设置正确、量程合适、校准有效，也不能替代对迟到响应、量程溢出、共模干扰与接地环路的真机检查。把回放通过写成“测量已验证”是过度承诺。</p></div><h2 id="接真机前的检查清单" tabindex="-1">接真机前的检查清单 <a class="header-anchor" href="#接真机前的检查清单" aria-label="Permalink to &quot;接真机前的检查清单&quot;">​</a></h2><ol class="steps"><li><strong>仪器身份</strong>：打开后先读 <code>*IDN?</code>，与工单/资产编号比对；多台同型号仪器要用资源串或序列号区分。</li><li><strong>通信参数</strong>：资源串、波特率/端口、终止符、超时、流控与字符编码逐项核对；LAN 仪器确认使用的是 VXI-11/HiSLIP 还是 raw SOCKET。</li><li><strong>量程与安全</strong>：电压/电流量程、输入阻抗、隔离等级、探头与接线符合被测电路；远程控制前确认不会误触发高压或大电流输出。</li><li><strong>测量条件</strong>：NPLC、自动调零、自动量程、滤波与温度稳定时间写入元数据；慢速设置导致的超时要按最坏响应配置。</li><li><strong>错误队列</strong>：每次配置后检查 <code>SYST:ERR?</code>；任何非零错误都停止并记录，不生成看似正常的数值。</li><li><strong>故障注入</strong>：人为制造超时、断线、错误量程、非法响应与换仪器，确认重试/终止/落盘符合预期，不出错位数据。</li><li><strong>回放与对账</strong>：用独立脚本从原始 CSV 重算统计值，与在线结果和仪器日志各对一次；对 <code>attempt&gt;1</code> 的样本单独标注。</li><li><strong>归档</strong>：原始 CSV、元数据、脚本版本与 SHA-256 一起归档；日志与数据保留期、访问权限按项目质量要求确定。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/06-python-mfc/python-automation.html">Python 自动化与产线脚本</a>：SCPI、会话与自动化框架的整体方法。</li><li><a href="/host/05-engineering/production-tooling-demo.html">产线刷写与测试工装 Demo</a>：把仪器读数放进工位状态机与追溯链。</li><li><a href="/host/06-python-mfc/pyqt-pyside.html">PyQt 与 PySide 工程化</a>：把采集脚本做成可交付的桌面工具。</li><li><a href="/host/06-python-mfc/index.html">Python、MFC 与系统集成</a>：本页所在章节的阅读顺序。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>PyVISA, <em>PyVISA Documentation</em>（官方文档，A）：<code>ResourceManager</code>、<code>open_resource</code>、超时与资源串的使用方式。 <a href="https://pyvisa.readthedocs.io/" target="_blank" rel="noopener">pyvisa.readthedocs.io</a></li><li>pyvisa-py, <em>PyVISA-py Documentation</em>（官方文档，A）：纯 Python 后端支持的总线、TCPIP SOCKET 与发现能力限制。 <a href="https://pyvisa-py.readthedocs.io/" target="_blank" rel="noopener">pyvisa-py.readthedocs.io</a></li><li>pyserial, <em>pySerial Documentation</em>（官方文档，A）：串口打开、超时、读写与 <code>loop://</code> 等 URL 形式的说明。 <a href="https://pyserial.readthedocs.io/" target="_blank" rel="noopener">pyserial.readthedocs.io</a></li><li>SCPI Consortium, <em>SCPI-99: Standard Commands for Programmable Instruments</em>（标准规范，A）与 IEEE, <em>IEEE 488.2-1992</em>（标准规范，A）：命令语法、状态模型与通用命令的规范来源。</li><li>Keysight Technologies, <em>34460A/34461A Digital Multimeter User&#39;s Guide</em>（原厂手册，B）：直流电压测量、量程、积分时间、自动调零与错误队列的仪器侧约定。</li><li>National Instruments, <em>NI-VISA User Manual</em>（原厂手册，B）：资源发现、VISA 会话、超时与仪器通信方式。 <a href="https://www.ni.com/docs/" target="_blank" rel="noopener">ni.com</a></li><li>Python Software Foundation, <em>csv — CSV File Reading and Writing</em> 与 <em>json — JSON encoder and decoder</em> 文档（官方文档，A）：落盘与回放所用标准库行为。 <a href="https://docs.python.org/3/library/csv.html" target="_blank" rel="noopener">docs.python.org</a></li><li>工程经验与本次可复算 Demo（D）：温漂测试错位事故为匿名化项目复盘；Demo 的 12 个样本、1 次超时、2 次连接、均值 12.0010 V 等为本机 2026-12-24 对模拟 DMM 的实际运行输出，不是真实仪器测量或性能基准。</li></ol><p>截至 2026-12，上述文档与标准以各发布机构当前版本为准；不同仪器型号对 SCPI 命令、终止符、超时与状态模型的支持可能不同，接入前请查阅对应型号手册，并以官方文档为准。Demo 使用模拟器，不包含真实仪器的电气安全、校准与不确定度评估；涉及带电测量或高压输出时，必须遵守实验室安全规程与设备手册的限值。</p>`,46)])])}const q=e(r,[["render",s]]);export{m as __pageData,q as default};
