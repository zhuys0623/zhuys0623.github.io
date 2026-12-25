import{_ as e,o as d,c as o,a6 as a}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"FPGA 板级自动化测试：JTAG、UART 与 Python 仪器联动 Demo","description":"用 Python 串起 JTAG 下载、UART 命令、电源与测量仪表，演示一块 FPGA 板卡从烧录到自动验收的闭环；含可离线运行的 Mock 状态机、PyVISA/pyserial 适配骨架与重试失效反例。","frontmatter":{"title":"FPGA 板级自动化测试：JTAG、UART 与 Python 仪器联动 Demo","description":"用 Python 串起 JTAG 下载、UART 命令、电源与测量仪表，演示一块 FPGA 板卡从烧录到自动验收的闭环；含可离线运行的 Mock 状态机、PyVISA/pyserial 适配骨架与重试失效反例。","outline":[2,3]},"headers":[],"relativePath":"fpga/06-verification/fpga-board-automation.md","filePath":"fpga/06-verification/fpga-board-automation.md","lastUpdated":1798114082000}'),r={name:"fpga/06-verification/fpga-board-automation.md"};function n(s,t,u,i,l,c){return d(),o("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">FPGA · 06 验证与调试 · 板级自动化</div><h1>FPGA 板级自动化测试：JTAG、UART 与 Python 仪器联动 Demo</h1><p class="doc-lead"> 板级验收不能靠“能起来就行”。一块 FPGA 板卡要从上电、读 IDCODE、烧录比特流、跑 UART 自检，到测电源轨与静态电流，每一步都有通过条件和失败处理；手工点一遍容易漏，自动化跑一遍又可能被重试掩盖坏板。本文用 Python 把 JTAG、UART、电源与测量仪表串成状态机，并给出可离线运行的 Mock Demo 与真机适配骨架。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-VER-BOARD</span><span class="chip">维度：板级验证与产线自动化</span><span class="chip">适用：FPGA 单板 bring-up、小批量验收与产线复测</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-手工验收十二步-坏板从-重试一下-漏过去" tabindex="-1">工程现场：手工验收十二步，坏板从“重试一下”漏过去 <a class="header-anchor" href="#工程现场-手工验收十二步-坏板从-重试一下-漏过去" aria-label="Permalink to &quot;工程现场：手工验收十二步，坏板从“重试一下”漏过去&quot;">​</a></h2><p> 一个新 FPGA 板卡项目每次 bring-up 都要按一张纸走十二步：接电源、看电流、接 JTAG 读 IDCODE、烧 bitstream、开串口看版本、发自检命令、测 3.3 V 与 1.8 V、测静态电流、跑环回、看指示灯……工程师每次手动敲命令、抄读数，遇到 UART 没响应就断电重来一次，通常第二次好了就算“通过”。 </p><p> 小批量 200 块板交付后，现场返回了 6 块“上电偶发不启动”。拆机发现其中 3 块是电源纹波偏大导致上电复位不稳，2 块是 UART 在低温下丢首字节，1 块是 bitstream 与板卡版本不匹配。回看验收记录，只有“PASS”两个字，既没有每次重试次数，也没有电源轨与电流读数。手工验收最大的问题不是慢，而是没有留下可判定、可统计、可复现的证据。 </p><div class="callout key"><div class="callout-title">自动化的第一产出不是 PASS，而是可追溯的证据</div><p> 板级自动化要回答：这块板的序列号、测试时间、固件与 bitstream 版本、每一步的读数与判定、失败发生在哪一步、重试了几次、失败后是否安全断电。没有这些字段，自动化只是把手工流程搬进了脚本，无法支撑良率统计与失效分析。 </p></div><h2 id="自动化测什么-对象、接口与测量链路" tabindex="-1">自动化测什么：对象、接口与测量链路 <a class="header-anchor" href="#自动化测什么-对象、接口与测量链路" aria-label="Permalink to &quot;自动化测什么：对象、接口与测量链路&quot;">​</a></h2><p> 板级自动化通常涉及五类对象：被测板（DUT）与治具、JTAG 调试链路、UART 等通信接口、可编程电源/电子负载，以及示波器、万用表、功率分析仪等测量仪器。每类对象的控制方式不同：JTAG 经由工具链（如 Vivado/xsdb、OpenOCD 或调试器 SDK）执行，UART 通常由 pyserial 打开串口，电源与示波器多走 VISA/SCPI，测量数据则可能来自仪器查询、串口回读或采集卡。 </p><p> 自动化不等于“所有仪器都上编程控制”。对低频、只需人工确认的检查（例如指示灯、拨码开关外观），可以保留人工步骤，但要把结果录入同一份报告；对安全相关动作（上电限流、急停、放电），必须由硬件保护兜底，软件超时与重试不能替代保险丝、限流与隔离。自动化脚本应尽量少依赖“界面点击”，把可编程的步骤数据化，才能做回归与统计。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 板级自动化对象、接口与风险（以 12 V 低压数字板为例）</caption><thead><tr><th>对象</th><th>常用接口 / 库</th><th>自动化动作</th><th>主要风险</th></tr></thead><tbody><tr><td>被测板 DUT 与治具</td><td>夹具、探针、串口/网口/排线</td><td>序列号绑定、上电、复位、功能激励</td><td>接触不良、探针短路、通道接错</td></tr><tr><td>JTAG 链路</td><td>Vivado/xsdb、OpenOCD、调试器 SDK</td><td>读 IDCODE、烧录 bitstream、回读状态</td><td>探头未识别、时钟过长、目标电压不匹配</td></tr><tr><td>UART / 控制口</td><td>pyserial、USB-UART 桥</td><td>发命令、读响应、看启动日志</td><td>波特率、地线、驱动、首字节丢失</td></tr><tr><td>可编程电源 / 负载</td><td>VISA + SCPI（PyVISA 等）</td><td>限流上电、电压回读、断电</td><td>过流、极性接反、限流设置过晚</td></tr><tr><td>示波器 / 万用表</td><td>VISA + SCPI，或采集卡 USB</td><td>测电源轨、纹波、电流、时序</td><td>探头接地、量程、采样率、触发条件</td></tr><tr><td>DUT 固件与 bitstream</td><td>构建产物、版本寄存器</td><td>烧录指定版本、读回版本号与哈希</td><td>版本不匹配、旧产物、未签名镜像</td></tr></tbody></table></div><h2 id="测试序列-先安全条件-再身份-再烧录-再功能与测量" tabindex="-1">测试序列：先安全条件，再身份，再烧录，再功能与测量 <a class="header-anchor" href="#测试序列-先安全条件-再身份-再烧录-再功能与测量" aria-label="Permalink to &quot;测试序列：先安全条件，再身份，再烧录，再功能与测量&quot;">​</a></h2><p> 测试步骤的顺序应先建立安全条件，再确认身份，再执行会改变状态的烧录，最后做功能与模拟量测量。典型顺序是：在限流条件下上电 → 读电压轨是否在窗口内 → 读 IDCODE 确认链路与器件 → 烧录 bitstream 并确认 DONE → UART 握手与版本确认 → 固件自检与环回 → 测电源轨与静态电流 → 生成报告并安全断电。任何一步失败都应该记录证据并停止后续会改变状态的步骤。 </p><p> 通过条件要写成可比较的数值或精确字符串，而不是“看起来正常”。例如 12 V 输入允许 11.4–12.6 V，3.3 V 输出允许 ±5%，静态电流上限 0.80 A，IDCODE 与器件一致，UART <code>PING</code> 返回 <code>PONG</code>，<code>SELFTEST</code> 返回 <code>PASS</code>。阈值来自设计规格与实测基线，不能随意写在脚本里；每次修改阈值要有记录，并评估是否会把真实坏板放行或把好板误杀。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 板级验收步骤、通过条件与失败处理（示例阈值，按项目规格替换）</caption><thead><tr><th>步骤</th><th>动作</th><th>通过条件</th><th>失败后动作</th><th>证据</th></tr></thead><tbody><tr><td>上电</td><td>先设 1.5 A 限流，再开 12 V</td><td>输入 11.4–12.6 V，无过流</td><td>断电，标记电源故障，人工复测</td><td>电压、限流状态、时间</td></tr><tr><td>身份确认</td><td>JTAG 读 IDCODE</td><td>与目标器件一致</td><td>检查探头、供电与链，停止烧录</td><td>IDCODE、工具日志</td></tr><tr><td>烧录</td><td>下载指定 bitstream，确认 DONE</td><td>烧录成功且 DONE 拉高</td><td>断电，重试一次并记录尝试次数</td><td>bitstream 哈希、日志</td></tr><tr><td>UART 握手</td><td>发 <code>PING</code>，读版本</td><td>返回 <code>PONG</code>，版本正确</td><td>记录尝试次数；超过门限判失败</td><td>请求/响应、尝试次数</td></tr><tr><td>功能自检</td><td>发 <code>SELFTEST</code> 或跑环回</td><td>返回 <code>PASS</code> 或误码为 0</td><td>记录失败码，判坏板</td><td>响应、误码计数</td></tr><tr><td>电源轨</td><td>万用表/示波器测 3.3 V、1.8 V</td><td>各自在 ±5% 窗口内</td><td>记录读数，判电源或负载故障</td><td>读数、量程、时间</td></tr><tr><td>静态电流</td><td>空载稳定后回读电流</td><td>不超过 0.80 A</td><td>立即断电，查短路或配置</td><td>电流值、温度条件</td></tr><tr><td>收尾</td><td>断电、释放资源、写报告</td><td>报告字段完整，序列号已绑定</td><td>标记“结果未归档”</td><td>JSON、日志、时间戳</td></tr></tbody></table></div><h2 id="可运行-demo-mock-后端的板级验收状态机" tabindex="-1">可运行 Demo：Mock 后端的板级验收状态机 <a class="header-anchor" href="#可运行-demo-mock-后端的板级验收状态机" aria-label="Permalink to &quot;可运行 Demo：Mock 后端的板级验收状态机&quot;">​</a></h2><p> 下面的 Python 脚本用一个可离线运行的 Mock 后端模拟电源、JTAG、UART 与测量，完整走一遍上电 → IDCODE → 烧录 → UART 自检 → 电源轨 → 静态电流的状态机，并对三块“板”分别注入 UART 无响应与过流故障。脚本定义清晰的 <code>Fault</code> 步骤名与失败明细，任何失败都会短路后续步骤，并在 <code>finally</code> 中执行断电。Mock 输出已在 Python 3 下实际运行；真实仪器适配见下一节，尚未在本机执行。 </p><pre><code># board_at.py —— 板级自动化验收状态机（Mock 后端离线运行；真实仪器后端未在本机执行）
import sys

EXPECT_IDCODE = 0x0362D093
BITFILE = &quot;top.bit&quot;


class Fault(Exception):
    def __init__(self, step, detail):
        self.step = step
        self.detail = detail
        super().__init__(f&quot;{step}: {detail}&quot;)


class MockBackend:
    &quot;&quot;&quot;离线 Mock：模拟电源、JTAG、UART 与测量；faults 用于注入故障。&quot;&quot;&quot;
    def __init__(self, faults=()):
        self.faults = set(faults)
        self.uart_attempts = 0

    def power_on(self):
        return 12.0

    def power_off(self):
        return None

    def read_idcode(self):
        return 0xDEADBEEF if &quot;idcode&quot; in self.faults else EXPECT_IDCODE

    def program(self, bitfile):
        if &quot;program&quot; in self.faults:
            raise Fault(&quot;program&quot;, &quot;DONE did not assert&quot;)
        return True

    def uart_cmd(self, cmd):
        self.uart_attempts += 1
        if &quot;uart&quot; in self.faults:
            raise TimeoutError(f&quot;no reply to {cmd}&quot;)
        return {&quot;PING&quot;: &quot;PONG&quot;, &quot;VERSION?&quot;: &quot;fw=1.2.3&quot;, &quot;SELFTEST&quot;: &quot;PASS&quot;}[cmd]

    def measure_rail_3v3(self):
        return 3.31

    def measure_idle_current(self):
        return 0.92 if &quot;overcurrent&quot; in self.faults else 0.41


def run_case(name, backend):
    done = []

    def step(label, fn):
        v = fn()
        done.append(label)
        return v

    try:
        v = step(&quot;power_on&quot;, backend.power_on)
        if abs(v - 12.0) &gt; 0.6:
            raise Fault(&quot;power_on&quot;, f&quot;rail {v:.2f} V out of 11.4-12.6 V&quot;)
        idc = step(&quot;idcode&quot;, backend.read_idcode)
        if idc != EXPECT_IDCODE:
            raise Fault(&quot;idcode&quot;, f&quot;0x{idc:08X} != 0x{EXPECT_IDCODE:08X}&quot;)
        step(&quot;program&quot;, lambda: backend.program(BITFILE))
        reply = None
        for _ in range(3):
            try:
                reply = backend.uart_cmd(&quot;PING&quot;)
                break
            except TimeoutError:
                continue
        if reply is None:
            raise Fault(&quot;uart_ping&quot;, &quot;timeout after 3 attempts&quot;)
        done.append(&quot;uart_ping&quot;)
        if reply != &quot;PONG&quot;:
            raise Fault(&quot;uart_ping&quot;, f&quot;reply {reply!r}&quot;)
        ver = backend.uart_cmd(&quot;VERSION?&quot;)
        if not ver.startswith(&quot;fw=&quot;):
            raise Fault(&quot;uart_version&quot;, f&quot;reply {ver!r}&quot;)
        done.append(&quot;uart_version&quot;)
        if backend.uart_cmd(&quot;SELFTEST&quot;) != &quot;PASS&quot;:
            raise Fault(&quot;uart_selftest&quot;, &quot;SELFTEST did not return PASS&quot;)
        done.append(&quot;uart_selftest&quot;)
        rail = backend.measure_rail_3v3()
        if abs(rail - 3.3) &gt; 0.165:
            raise Fault(&quot;rail_3v3&quot;, f&quot;{rail:.2f} V outside 3.135-3.465 V&quot;)
        done.append(&quot;rail_3v3&quot;)
        cur = backend.measure_idle_current()
        if cur &gt; 0.80:
            raise Fault(&quot;idle_current&quot;, f&quot;current {cur:.2f} A &gt; limit 0.80 A&quot;)
        done.append(&quot;idle_current&quot;)
        return {&quot;name&quot;: name, &quot;pass&quot;: True, &quot;steps&quot;: done, &quot;current&quot;: cur,
                &quot;rail&quot;: rail, &quot;uart_attempts&quot;: backend.uart_attempts}
    except Fault as e:
        return {&quot;name&quot;: name, &quot;pass&quot;: False, &quot;at&quot;: e.step, &quot;detail&quot;: e.detail,
                &quot;steps&quot;: done, &quot;uart_attempts&quot;: backend.uart_attempts}
    finally:
        backend.power_off()


CASES = [
    (&quot;board_A&quot;, MockBackend()),
    (&quot;board_B&quot;, MockBackend(faults={&quot;uart&quot;})),
    (&quot;board_C&quot;, MockBackend(faults={&quot;overcurrent&quot;})),
]
results = [run_case(name, backend) for name, backend in CASES]
for r in results:
    if r[&quot;pass&quot;]:
        print(f&quot;[{r[&#39;name&#39;]}] PASS steps={len(r[&#39;steps&#39;])} &quot;
              f&quot;rail={r[&#39;rail&#39;]:.2f} V current={r[&#39;current&#39;]:.2f} A&quot;)
    else:
        print(f&quot;[{r[&#39;name&#39;]}] FAIL at {r[&#39;at&#39;]}: {r[&#39;detail&#39;]} &quot;
              f&quot;(done={len(r[&#39;steps&#39;])}, uart_attempts={r[&#39;uart_attempts&#39;]})&quot;)
passed = sum(r[&quot;pass&quot;] for r in results)
print(f&quot;gate: {passed}/{len(results)} boards pass -&gt; &quot;
      f&quot;{&#39;PASS&#39; if passed == len(results) else &#39;FAIL&#39;}&quot;)
sys.exit(0 if passed == len(results) else 1)</code></pre><p> 用 <code>python board_at.py</code> 运行，本机实际输出如下（退出码为 1）： </p><pre><code>[board_A] PASS steps=8 rail=3.31 V current=0.41 A
[board_B] FAIL at uart_ping: timeout after 3 attempts (done=3, uart_attempts=3)
[board_C] FAIL at idle_current: current 0.92 A &gt; limit 0.80 A (done=7, uart_attempts=3)
gate: 1/3 boards pass -&gt; FAIL</code></pre><p> 这段输出体现了几个设计要点。失败被定位到具体步骤名（<code>uart_ping</code>、<code>idle_current</code>），而不只是“板子坏了”；<code>done</code> 与尝试次数被记录，方便区分“烧录前就失败”与“功能后失败”；过流在测量点被拦下，而不是等到更晚的步骤；<code>finally</code> 保证异常路径也会断电。实用版本还要把结果写成 JSON、附上序列号与时间戳，并对每次 UART 尝试与仪器读数单独记录。 </p><h2 id="真机适配-pyserial、pyvisa-与-jtag-工具" tabindex="-1">真机适配：pyserial、PyVISA 与 JTAG 工具 <a class="header-anchor" href="#真机适配-pyserial、pyvisa-与-jtag-工具" aria-label="Permalink to &quot;真机适配：pyserial、PyVISA 与 JTAG 工具&quot;">​</a></h2><p> 把 Mock 换成真实设备时，建议把每种接口封成薄适配层，让测试序列只依赖 <code>power_on</code>、<code>read_idcode</code>、<code>program</code>、<code>uart_cmd</code>、<code>measure_rail_3v3</code>、<code>measure_idle_current</code> 这样的语义方法。这样 Mock 与真机走同一套状态机，异常注入测试也能在离线环境复用。下面是一个适配层骨架（示意，未在本机执行）；SCPI 命令与资源地址必须按实际仪器手册替换。 </p><pre><code># bench_adapters.py —— 串口 / 电源 / 示波器适配骨架（示意，未在本机执行）
import time
import serial
import pyvisa


class Bench:
    def __init__(self, uart_port=&quot;COM7&quot;,
                 psu_res=&quot;USB0::0x0000::0x0000::SN0001::INSTR&quot;,
                 scope_res=&quot;USB0::0x0000::0x0000::SN0002::INSTR&quot;):
        self.ser = serial.Serial(uart_port, 115200, timeout=0.2)
        self.rm = pyvisa.ResourceManager(&quot;@py&quot;)
        self.psu = self.rm.open_resource(psu_res)
        self.scope = self.rm.open_resource(scope_res)

    def power_on(self):
        self.psu.write(&quot;VOLT 12.0&quot;)
        self.psu.write(&quot;CURR 1.50&quot;)       # 先限流，再上电
        self.psu.write(&quot;OUTP ON&quot;)
        time.sleep(0.3)
        return float(self.psu.query(&quot;MEAS:VOLT?&quot;))

    def power_off(self):
        self.psu.write(&quot;OUTP OFF&quot;)
        self.ser.close()
        self.psu.close()
        self.scope.close()

    def uart_cmd(self, cmd, timeout=1.0):
        self.ser.reset_input_buffer()
        self.ser.write((cmd + &quot;\\n&quot;).encode())
        self.ser.timeout = timeout
        line = self.ser.readline().decode(errors=&quot;replace&quot;).strip()
        if not line:
            raise TimeoutError(cmd)
        return line

    def measure_idle_current(self):
        # 也可改用分流器 + 示波器/万用表；此处以电源回读为例
        return float(self.psu.query(&quot;MEAS:CURR?&quot;))</code></pre><p> JTAG 侧通常有两种做法：调用工具链批处理脚本（例如 xsdb 脚本或 Vivado batch）完成 <code>connect</code>、读 <code>IDCODE</code>、下载 bitstream 并检查 DONE；或使用调试器厂商的 SDK/CLI。无论哪种，都要把工具输出解析成明确结果，而不是只看进程退出码；下载耗时与超时要设置上限，失败后先断电再重试。串口侧要处理 USB-UART 的驱动与端口名变化、读超时、残余缓冲和首字节丢失；仪器侧要处理资源地址、量程、触发、SCPI 超时与读数稳定时间。 </p><p> 安全边界要写在代码里，而不是只写在文档里：上电前先设限流与电压，确认极性；上电失败或过流立即断电；测试结束与异常路径都要执行 <code>power_off</code>；对可能带电插拔的接口使用保护与接地；涉及更高电压、大电流或浮地测量的板卡，必须按相应安全规范与隔离要求执行，本文仅覆盖 12 V 低压数字板示例。软件重试不能替代保险丝、限流与急停，自动化测试台也必须保留人工断电手段。 </p><h2 id="失效反例-重试三次才回-ping-的板子被放行" tabindex="-1">失效反例：重试三次才回 PING 的板子被放行 <a class="header-anchor" href="#失效反例-重试三次才回-ping-的板子被放行" aria-label="Permalink to &quot;失效反例：重试三次才回 PING 的板子被放行&quot;">​</a></h2><p><strong>现象：</strong>自动测试上线后直通率很高，200 块板只有 2 块报失败。三个月后现场返回 6 块 UART 偶发无响应，回看测试日志发现其中 4 块在 <code>PING</code> 阶段重试了 2–3 次才通过，但报告里只写了 PASS，没有重试次数；重试逻辑位于测试序列内部，失败尝试没有进入结果。 </p><p><strong>根因：</strong>脚本对 UART 握手做了最多 3 次重试，本意是容忍 USB-UART 驱动的偶发抖动；但它没有区分“通信链路瞬态”和“DUT 响应不稳定”，也没有记录尝试次数。更严重的是，重试成功被当作正常通过，导致一段可能只在低温或老化后才稳定的 DUT 被放行。现场返回件复测时，在 0 ℃ 下 <code>PING</code> 需要 2–3 次才能成功，与日志吻合。 </p><p><strong>验证：</strong>把测试日志按 UART 尝试次数分组，对比现场返回件与正常件的分布，发现返回件集中在“非首次成功”组；关闭重试或设为 1 次后重新抽测，返回件稳定复现失败。再把低温箱测试与上电循环加入，确认是 DUT 侧 UART 初始化时序问题，而不是测试线缆。 </p><p><strong>对策：</strong>区分重试类别：仪器/线缆的已知瞬态可按配置重试，但必须记录尝试次数与原因；功能类检查（PING、SELFTEST、版本）默认不重试或重试为 0；任何发生重试的板子单独标记并进入复测或隔离。门禁上增加“重试率”与“首次尝试通过率”，报告 JSON 中保留每次尝试的时间戳与原始响应。修复固件上电时序后，重试率从 3% 降到 0.2%，并对残余重试板做 100% 复测。相关统计口径与样本量见 <a href="/fpga/06-verification/production-reliability-security.html">量产可靠性与安全</a>。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 板级自动化质量指标与门禁建议</caption><thead><tr><th>指标</th><th>定义</th><th>用途</th><th>门禁建议</th></tr></thead><tbody><tr><td>首次尝试通过率</td><td>无任何重试即通过的板数 / 总板数</td><td>发现隐性不稳与测试链路问题</td><td>低于基线即调查；发布前设下限</td></tr><tr><td>重试率 / 重试次数分布</td><td>发生重试的步骤与板数占比</td><td>区分链路瞬态与 DUT 不稳定</td><td>功能步骤重试需标记并复测</td></tr><tr><td>测试项失败分布</td><td>各步骤失败数 / 总数</td><td>定位治具、固件或电源问题</td><td>按步骤设告警；连续失败停线</td></tr><tr><td>测量值漂移</td><td>电源轨、电流、纹波相对基线的偏移</td><td>发现批次性器件或治具退化</td><td>超控制限复测；趋势告警</td></tr><tr><td>测试时长</td><td>单板从上传到断电的总时间</td><td>产能与节拍评估</td><td>与节拍对比，异常长测调查</td></tr><tr><td>报告完整性</td><td>序列号、版本、哈希、读数、时间戳齐全</td><td>追溯与失效分析</td><td>缺字段即失败，不允许归档</td></tr></tbody></table></div><div class="table-wrap"><table class="data"><caption>表 4 · 重试分类与处理原则</caption><thead><tr><th>类别</th><th>典型现象</th><th>是否重试</th><th>记录要求</th><th>后续动作</th></tr></thead><tbody><tr><td>安全 / 保护类</td><td>过流、电压越限、短路</td><td>否，立即断电</td><td>故障码、读数、时间</td><td>隔离板卡并检查治具</td></tr><tr><td>仪器 / 线缆瞬态</td><td>VISA 超时、串口句柄断开</td><td>可按配置有限重试</td><td>原因、次数、时间戳</td><td>统计链路稳定性</td></tr><tr><td>功能检查</td><td>PING、SELFTEST、版本不符</td><td>默认否；重试需标记</td><td>每次尝试与响应</td><td>重试板复测或隔离</td></tr><tr><td>烧录 / 配置</td><td>DONE 未拉高、IDCODE 不符</td><td>只重试一次并记录</td><td>bitstream 哈希、日志</td><td>连续失败停线查治具</td></tr><tr><td>环境 / 夹具</td><td>接触电阻大、温漂</td><td>按规程重测</td><td>温度、夹具编号</td><td>维护夹具与校准</td></tr><tr><td>软件 / 配置错误</td><td>波特率、SCPI 地址、量程错</td><td>不重试，修脚本</td><td>命令与返回</td><td>修复后重跑全批</td></tr></tbody></table></div><h2 id="多工位与序列号-从单板验收走向产线" tabindex="-1">多工位与序列号：从单板验收走向产线 <a class="header-anchor" href="#多工位与序列号-从单板验收走向产线" aria-label="Permalink to &quot;多工位与序列号：从单板验收走向产线&quot;">​</a></h2><p> 单板脚本跑通后，下一步是放到多工位测试台上并行运行。每个工位必须是独立进程或独立状态机，拥有自己的仪器资源、串口句柄与报告文件；工位号写进报告，仪器地址从工位配置文件读取，避免两个工位抢同一台电源。测试前先扫描条码或读取序列号，把序列号、测试程序版本、治具编号与时间戳绑定到报告，失败板与重试板放到单独料盒，防止混料。 </p><p> 复测规则也要提前定义：因治具接触或线缆导致的失败允许复测一次并记录原因；同一个测试项连续失败不允许无限重试；过流、短路等安全类失败直接隔离，禁止上电复测。测试程序与阈值变更后，应保留上一版报告作为对照，并对变更当班的首件做人工复核。这样，板级自动化才能从“单块板能跑”升级为可统计、可追溯、可交付的产线工具。 </p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><b>先设保护再上电：</b>限流、电压、极性确认；异常路径与结束时自动断电，人工急停可用。</li><li><b>步骤有明确通过条件：</b>电压窗口、电流上限、IDCODE、版本字符串、响应码全部写成可比较值。</li><li><b>先身份后烧录：</b>IDCODE 与器件版本匹配再下载；bitstream 带哈希与目标版本校验。</li><li><b>采样按握手：</b>UART 以完整响应行为准，超时、无响应、错误码分别归类。</li><li><b>重试要分类并计数：</b>记录尝试次数与原因；功能检查默认不重试；重试通过板单独标记复测。</li><li><b>结果可追溯：</b>报告含序列号、时间、固件/bitstream 哈希、每步读数与判定、失败步骤。</li><li><b>Mock 与真机共用状态机：</b>离线注入故障验证脚本，真机适配只替换薄接口层。</li><li><b>统计与复测闭环：</b>监控首次通过率、重试率、测量漂移与测试时长；连续失败停线并维护治具。</li></ol><p> 相关阅读：板级 Bring-up 与配置顺序见 <a href="/fpga/06-verification/board-bringup-config.html">板级 Bring-up 与配置</a>；JTAG 在线调试见 <a href="/fpga/06-verification/jtag-debug-live.html">JTAG 实时调试</a>；芯片测试与量产可靠性见 <a href="/fpga/06-verification/production-reliability-security.html">量产可靠性与安全</a>；启动镜像与冷启动差异见 <a href="/fpga/03-xilinx/zynq-mpsoc-boot-chain.html">Zynq UltraScale+ 启动链实战</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Programming and Debugging</em> (UG908)</strong>：JTAG 下载、DONE 状态、IDCODE 与硬件管理器的官方说明；命令与工具行为以所用版本为准。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite Tcl Command Reference Guide</em> (UG835) 与 <em>Vitis 相关开发文档</em></strong>：xsdb/Vivado batch 在自动化中调用 JTAG 的说明；具体脚本接口以版本为准。</li><li><strong>[B] PyVISA 官方文档（<em>PyVISA Documentation</em>）</strong>：<code>ResourceManager</code>、资源字符串、查询与超时 API；后端与驱动安装差异较大。</li><li><strong>[B] pyserial 官方文档（<em>pySerial Documentation</em>）</strong>：串口打开、超时、读写与流控 API。</li><li><strong>[B] 仪器厂商编程手册（如示波器/电源的 SCPI Programming Guide）</strong>：<code>MEAS:VOLT?</code>、<code>MEAS:CURR?</code>、<code>OUTP</code> 等命令需按具体型号核对。</li><li><strong>[C] 测试与测量通用教材（如 Agilent/Keysight <em>Test System Development</em> 培训资料、JTAG/IEEE 1149.1 标准文本）</strong>：自动测试系统结构、边界扫描与测量误差基础。</li><li><strong>[D] 工程经验与构造算例</strong>：开篇 200 块板与 6 块返回件、重试放行为教学构造；Mock 输出为本机实际运行结果；串口/仪器适配骨架与 JTAG 命令未在本机执行（本机无仪器与工具链），实际地址、SCPI 命令与阈值须按现场设备与规格替换。</li></ul><p> 截至 2026-12，Vivado/xsdb、PyVISA、pyserial 与各仪器 SCPI 指令集均随版本和型号变化，本文命令与资源字符串为占位示例，须以官方文档和仪器手册核对。文中阈值（12 V ±5%、3.3 V ±5%、0.80 A 等）为构造示例，不代表任何具体板卡规格；真实测试须依据设计规格、安规与环境条件确定。Mock 脚本已在 Python 3 下实际运行；真机适配部分未在本机执行。 </p>`,40)])])}const f=e(r,[["render",n]]);export{q as __pageData,f as default};
