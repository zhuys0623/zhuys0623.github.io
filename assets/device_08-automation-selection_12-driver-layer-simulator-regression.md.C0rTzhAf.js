import{_ as e,o,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"仪器驱动层与模拟器：多厂商兼容与自动化脚本的回归测试","description":"从仪器驱动层的职责边界讲起，拆解 SCPI 方言、身份校验、量程保护与错误恢复；用可运行 Demo 演示双厂商模拟传输、故障注入与签名回归，说明如何让台架脚本可替换、可测试、可回滚。","frontmatter":{"title":"仪器驱动层与模拟器：多厂商兼容与自动化脚本的回归测试","description":"从仪器驱动层的职责边界讲起，拆解 SCPI 方言、身份校验、量程保护与错误恢复；用可运行 Demo 演示双厂商模拟传输、故障注入与签名回归，说明如何让台架脚本可替换、可测试、可回滚。","outline":[2,3]},"headers":[],"relativePath":"device/08-automation-selection/12-driver-layer-simulator-regression.md","filePath":"device/08-automation-selection/12-driver-layer-simulator-regression.md","lastUpdated":1798321525000}'),a={name:"device/08-automation-selection/12-driver-layer-simulator-regression.md"};function s(d,t,i,u,c,l){return o(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">设备 · 08 自动化、选型与排障 · 驱动层与模拟器</div><h1>仪器驱动层与模拟器：多厂商兼容与自动化脚本的回归测试</h1><p class="doc-lead"> 同一套电源扫描脚本，换一台同功能、不同品牌的电源就要改十几处 SCPI；想在无真仪器的 CI 环境里回归，又只能把整个台架搬过来。问题不在 SCPI 本身，而在把协议字符串散落在业务脚本里。把“驱动层”和“模拟器”分开设计：驱动封装方言、量程、状态与错误，模拟器实现同一接口并注入故障；再用契约测试与签名回归验证行为，换设备才不必重写测试逻辑。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> DEV-AUTO-12</span><span class="chip">维度：08 · 自动化、选型与排障</span><span class="chip tone-brand">对象：仪器驱动 / SCPI 方言 / 模拟器 / 契约测试</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住：驱动层是“翻译与护栏”，不是“业务逻辑收纳袋”</div><p>驱动层把“设 10 V、读电压”这样的业务意图翻译成某厂商的 SCPI，并负责身份校验、量程保护、错误队列、超时重同步与安全关断；它不应包含“扫几个点、判什么合格”的测试策略。模拟器则实现同一驱动接口，用状态机和故障注入代替硬件，用于 CI 快跑、新人培训和异常路径验证。二者用同一套契约测试约束：换真仪器只有传输层变，换模拟器只有传输层变，业务脚本不动。</p></div><p><strong>现场场景（构造案例）。</strong> 团队做电源 0–20 V 扫描：起初用 A 品牌电源，命令是 <code>:SOUR:VOLT 5.000</code>、<code>:MEAS:VOLT?</code>；后来换 B 品牌，命令变成了 <code>VOLT 5.000</code>、<code>MEAS:VOLT?</code>，脚本里 17 处字符串要改。更糟的是，B 品牌的一次固件升级让回读值按 0.5 倍输出，扫描曲线看起来“很线性”，验收也过了；直到客户比对才发现增益错误。如果当时有驱动契约测试与模拟器，这类回归在 CI 里就会被抓住。 </p><p> 协议与超时基础见 <a href="/device/08-automation-selection/01-scpi-pyvisa.html">SCPI、VISA 与 PyVISA 自动化</a>，完整扫描 Demo 见 <a href="/device/08-automation-selection/06-test-automation-demo.html">自动测试系统 Demo</a>。本页把视角移到软件结构：如何让同一套测试代码适配不同仪器、如何用模拟器验证驱动自身。 </p><h2 id="一、驱动层该管什么-方言、能力、状态与错误" tabindex="-1">一、驱动层该管什么：方言、能力、状态与错误 <a class="header-anchor" href="#一、驱动层该管什么-方言、能力、状态与错误" aria-label="Permalink to &quot;一、驱动层该管什么：方言、能力、状态与错误&quot;">​</a></h2><p> 一个可维护的驱动层至少回答五个问题：<strong>身份</strong>（<code>*IDN?</code> 是否匹配预期厂商/型号/固件范围）、<strong>能力</strong>（最大电压/电流、是否有回读、是否支持 OVP、是否有远端 sense）、<strong>状态</strong>（复位后输出是否关闭、设定值能否回读、出错后如何恢复）、<strong>单位与量程</strong>（V/A/W/Ω、量程切换、超量程预检）、<strong>安全</strong>（急停/关断、超时后是否保持输出）。这些是“驱动合同”，与具体测试步骤无关；把它写进代码与测试，换型时只需新增或修改方言适配，不必重写扫描逻辑。 </p><p> 驱动的边界要克制。业务脚本负责扫多少点、等待多久、判据与报告；驱动只负责“安全地把意图变成仪器动作并读回结果”。如果把“稳定判据”“过流保护阈值”“结果合格判定”塞进驱动，换产品/换工艺就得改驱动，模拟器也会变成“第二个业务系统”。一个实用的分层是：<strong>测试序列 → 业务能力接口 → 仪器驱动 → 传输层（VISA/模拟器）</strong>；序列只依赖能力接口，驱动只依赖传输层。这样模拟器替换传输层即可，不需要动驱动与序列。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 自动化软件分层与职责边界（示例；团队可按规模合并或拆分）</caption><thead><tr><th>层</th><th>职责</th><th>不该放什么</th><th>回归方式</th></tr></thead><tbody><tr><td>测试序列/业务</td><td>扫描点、稳定判据、判据与报告、异常终止策略</td><td>SCPI 字符串、VISA 资源、厂商型号分支</td><td>对能力接口做集成测试</td></tr><tr><td>仪器驱动</td><td>身份/能力校验、方言翻译、量程保护、错误队列、超时重同步、安全关断</td><td>测试点表、合格判定、产品专属流程</td><td>契约测试 + 模拟故障注入</td></tr><tr><td>传输层</td><td>VISA 读写、资源打开、超时、终止符、二进制解码</td><td>仪器语义、量程换算</td><td>模拟器 / 回放数据</td></tr><tr><td>模拟器</td><td>按同一传输接口实现状态机、量程与故障注入</td><td>伪造真实仪器精度或认证结论</td><td>与真仪器做同一契约测试</td></tr></tbody></table></div><h2 id="二、scpi-方言与身份校验-别假设所有仪器都说-普通话" tabindex="-1">二、SCPI 方言与身份校验：别假设所有仪器都说“普通话” <a class="header-anchor" href="#二、scpi-方言与身份校验-别假设所有仪器都说-普通话" aria-label="Permalink to &quot;二、SCPI 方言与身份校验：别假设所有仪器都说“普通话”&quot;">​</a></h2><p> SCPI 是“标准化的命令树”，不是“完全相同的命令集”。不同厂商在短命令/长命令、冒号层级、参数格式、响应格式、错误查询（<code>:SYST:ERR?</code> 与 <code>SYST:ERR?</code>）、<code>*RST</code> 后的输出状态、量程与保护设置、是否支持回读等方面都有差异；同一型号不同固件也可能改变行为。好的做法是每个型号维护一份<strong>方言/能力清单</strong>（canonical 操作 → 命令模板、响应解析、有效量程、已知缺陷与固件限制），驱动加载时按 IDN 与配置选择方言，并在连接后回读关键设置确认状态。 </p><p> 身份校验要在最开始做：校验 IDN 的厂商/型号前缀与允许的固件范围，不匹配就立即失败，而不是“能读就继续”。这不只是洁癖：同一条 GPIB 地址可能被另一台仪器占用，VISA 资源也可能写错；在校验通过前就设压/开输出，风险很大。稳妥的初始化顺序是：<code>*IDN?</code> 校验 → <code>*RST</code> → 清状态/错误 → 设保护（OVP/OCP/限流）→ 设初始 0 V → 回读关键设定 → 再开输出。复位后不要假设输出一定关闭或一定打开，必须回读确认。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 常见 SCPI 方言差异与驱动处理方式（示例，具体命令以仪器编程手册为准）</caption><thead><tr><th>差异点</th><th>可能的表现</th><th>驱动层的处理</th></tr></thead><tbody><tr><td>命令路径</td><td><code>:SOUR:VOLT 5</code> 与 <code>VOLT 5</code>；短命令/长命令</td><td>方言模板映射；业务只传 canonical 操作与值</td></tr><tr><td>读取命令与格式</td><td><code>:MEAS:VOLT?</code> 或 <code>MEAS:VOLT?</code>；返回 <code>+5.0001E+00</code> 或带单位/状态字</td><td>统一解析成 float + 单位；异常格式立即报错而非静默取 0</td></tr><tr><td>错误查询</td><td><code>:SYST:ERR?</code> 与 <code>SYST:ERR?</code>；队列语义不同</td><td>每步关键操作后查询；非 0 即失败并记录命令上下文</td></tr><tr><td>量程与保护</td><td>能否设 OVP、最大 20 V 或 30 V、超量程是否报错或饱和</td><td>写前预检；能力清单声明；模拟器同样复现 RangeError</td></tr><tr><td>复位与输出状态</td><td><code>*RST</code> 后输出 ON/OFF 不一致；需要 <code>*CLS</code></td><td>初始化后回读；显式设 0 V 与 LIMIT；不依赖默认状态</td></tr><tr><td>固件/响应变更</td><td>新固件增益、量程、返回格式变化</td><td>IDN 校验固件范围；契约测试与签名对照</td></tr></tbody></table></div><h2 id="三、模拟器-同一接口下的状态机与故障注入" tabindex="-1">三、模拟器：同一接口下的状态机与故障注入 <a class="header-anchor" href="#三、模拟器-同一接口下的状态机与故障注入" aria-label="Permalink to &quot;三、模拟器：同一接口下的状态机与故障注入&quot;">​</a></h2><p> 模拟器不是“随便返回几个数”。要让它支撑回归测试，至少要满足三点：<strong>接口相同</strong>（实现与真传输层一样的 <code>write</code>/<code>query</code> 与同一驱动接口）、<strong>状态真实</strong>（设定值、输出状态、回读值、错误队列随命令变化；设定 10 V 后读回接近 10 V，关断后读回 0）与<strong>故障可控</strong>（超时、错误响应、超量程、错误 IDN、错误增益可按测试场景注入）。本页 Demo 的 <code>FakeTransport</code> 就是一个最小实现：内部维护 setpoint/output，按方言解析写命令，按 IDN 回应，并能在指定查询上触发超时。 </p><p> 模拟器有三种常见用法，边界不同。① <strong>鼠标/软件模拟</strong>（mock）：只验证接口调用与状态流，不追求数值真实，适合 CI 快跑；② <strong>数字孪生/行为模型</strong>：用 DUT 的传递函数、负载与噪声模型产生更接近真实的读数，用于算法预研；③ <strong>录制回放</strong>：把真实台架的响应与时间序列录下来重放，用于复现 bug。无论哪种，都要在报告与界面中明确标注“模拟数据，非实测”，并禁止在缺少真仪器时让 CI 静默切换成模拟模式而产生“已通过”的误判。 </p><pre><code>【驱动契约测试的最小集合（伪代码）】
connect:         IDN 不匹配 → IdnError，不发送任何设定/输出命令
range guard:     set_voltage(25 V) → RangeError，且不产生写操作
happy path:      0/5/10/15/20 V 扫描 → 回读与设定一致（在容差内）
fault recovery:  查询超时 N 次 → 重试/重同步后读数正确，或明确失败
safe state:      异常/断开后调用 safe_off → 0 V 且输出 OFF
dialect parity:  不同厂商方言、同一业务脚本 → 归一化结果与签名一致
regression:      注入增益/量程/格式错误 → 签名不匹配并阻止发布</code></pre><h2 id="四、可运行-demo-契约测试、故障注入与签名回归" tabindex="-1">四、可运行 Demo：契约测试、故障注入与签名回归 <a class="header-anchor" href="#四、可运行-demo-契约测试、故障注入与签名回归" aria-label="Permalink to &quot;四、可运行 Demo：契约测试、故障注入与签名回归&quot;">​</a></h2><p> 下面的 Python 脚本（标准库）实现一个最小电源驱动 <code>PsuDriver</code> 与两个厂商方言的 <code>FakeTransport</code>，运行同一套扫描契约：身份校验、0–20 V 扫描与归一化签名、连续两次查询超时后的重试、越界设定写前拦截、错误 IDN 拒绝，以及增益 0.5 倍的“坏固件”被签名回归抓住。它是<strong>构造演示</strong>：传输、仪器与数值均为模拟，不代表任何真实型号的精度或行为。 </p><pre><code># demo_driver.py — 驱动契约、双厂商方言与故障注入（纯标准库）
import hashlib
import json

class TransportError(Exception):
    pass

class RangeError(Exception):
    pass

class IdnError(Exception):
    pass

DIALECTS = {
    &quot;A&quot;: {&quot;set&quot;: &quot;:SOUR:VOLT {v:.3f}&quot;, &quot;get&quot;: &quot;:MEAS:VOLT?&quot;, &quot;err&quot;: &quot;:SYST:ERR?&quot;, &quot;off&quot;: &quot;:OUTP OFF&quot;},
    &quot;B&quot;: {&quot;set&quot;: &quot;VOLT {v:.3f}&quot;, &quot;get&quot;: &quot;MEAS:VOLT?&quot;, &quot;err&quot;: &quot;SYST:ERR?&quot;, &quot;off&quot;: &quot;OUTP OFF&quot;},
}

class FakeTransport:
    def __init__(self, dialect, idn, gain=1.0, offset=0.0):
        self.d = DIALECTS[dialect]
        self.idn = idn
        self.gain = gain
        self.offset = offset
        self.setpoint = 0.0
        self.output = 0.0
        self.log = []
        self.failures = {}

    def fail_next(self, op, match, times=1):
        key = (op, match)
        self.failures[key] = self.failures.get(key, 0) + times

    def _maybe_fail(self, op, cmd):
        for (o, m), n in list(self.failures.items()):
            if o == op and m in cmd and n &gt; 0:
                self.failures[(o, m)] = n - 1
                raise TransportError(f&quot;timeout during {op}: {cmd}&quot;)

    def write(self, cmd):
        self.log.append((&quot;W&quot;, cmd))
        self._maybe_fail(&quot;W&quot;, cmd)
        if cmd == &quot;*RST&quot;:
            self.setpoint = self.output = 0.0
        elif cmd.startswith(self.d[&quot;set&quot;].split(&quot; &quot;)[0]):
            v = float(cmd.split()[-1])
            self.setpoint = v
            self.output = v * self.gain + self.offset

    def query(self, cmd):
        self.log.append((&quot;Q&quot;, cmd))
        self._maybe_fail(&quot;Q&quot;, cmd)
        if cmd == &quot;*IDN?&quot;:
            return self.idn
        if cmd.startswith(self.d[&quot;get&quot;]):
            return f&quot;{self.output:.5f}&quot;
        if cmd == self.d[&quot;err&quot;]:
            return &quot;0,No error&quot;
        raise ValueError(&quot;unsupported query: &quot; + cmd)

class PsuDriver:
    def __init__(self, transport, expect_prefix):
        self.t = transport
        self.d = transport.d
        self.expect = expect_prefix

    def connect(self):
        idn = self.t.query(&quot;*IDN?&quot;)
        if not idn.startswith(self.expect):
            raise IdnError(&quot;unexpected IDN: &quot; + idn)
        self.t.write(&quot;*RST&quot;)
        self.t.write(self.d[&quot;set&quot;].format(v=0.0))
        return idn

    def set_voltage(self, v):
        if not (0.0 &lt;= v &lt;= 20.0):
            raise RangeError(f&quot;setpoint {v:.1f} V outside 0..20 V&quot;)
        self.t.write(self.d[&quot;set&quot;].format(v=v))

    def read_voltage(self):
        last = None
        for _ in range(3):
            try:
                return float(self.t.query(self.d[&quot;get&quot;]))
            except TransportError as exc:
                last = exc
                self.t.write(&quot;*CLS&quot;)  # 真实台架还需清缓冲/重建会话
        raise last

    def safe_off(self):
        self.t.write(self.d[&quot;set&quot;].format(v=0.0))
        self.t.write(self.d[&quot;off&quot;])

def sweep(driver):
    vals = []
    for v in (0.0, 5.0, 10.0, 15.0, 20.0):
        driver.set_voltage(v)
        x = round(driver.read_voltage(), 2)
        vals.append(0.0 if x == 0 else x)  # 避免 -0.0 影响签名
    driver.safe_off()
    return vals

def signature(vals):
    payload = json.dumps(vals, separators=(&quot;,&quot;, &quot;:&quot;))
    return hashlib.sha256(payload.encode()).hexdigest()[:12]

IDENTS = {&quot;A&quot;: &quot;VENDORA,PSU-100,SN0001,1.2.3&quot;, &quot;B&quot;: &quot;VENDORB,PSU-200,SN0002,3.4.5&quot;}
print(&quot;== 1. dialect + contract sweep ==&quot;)
for name in (&quot;A&quot;, &quot;B&quot;):
    tr = FakeTransport(name, IDENTS[name], offset=(0.0002 if name == &quot;A&quot; else -0.0001))
    drv = PsuDriver(tr, &quot;VENDOR&quot; + name)
    idn = drv.connect()
    vals = sweep(drv)
    nq = sum(1 for kind, _ in tr.log if kind == &quot;Q&quot;)
    print(f&quot;  vendor {name}: idn=&#39;{idn}&#39; readings={vals} sig={signature(vals)} queries={nq}&quot;)

print(&quot;== 2. fault injection: 2 timeouts on MEAS, retry should recover ==&quot;)
tr = FakeTransport(&quot;A&quot;, IDENTS[&quot;A&quot;], offset=0.0002)
tr.fail_next(&quot;Q&quot;, DIALECTS[&quot;A&quot;][&quot;get&quot;], 2)
drv = PsuDriver(tr, &quot;VENDORA&quot;)
drv.connect()
drv.set_voltage(10.0)
try:
    print(f&quot;  recovered reading={drv.read_voltage():.5f} V after 2 timeouts&quot;)
except TransportError as exc:
    print(&quot;  failed:&quot;, exc)

print(&quot;== 3. safety guard: out-of-range setpoint before any write ==&quot;)
n0 = len(tr.log)
try:
    drv.set_voltage(25.0)
except RangeError as exc:
    print(f&quot;  RangeError: {exc}; writes_after_guard_test={len(tr.log) - n0}&quot;)

print(&quot;== 4. wrong IDN is rejected at connect ==&quot;)
bad = PsuDriver(FakeTransport(&quot;B&quot;, &quot;ACME,DMM-9,SN9999,0.1&quot;), &quot;VENDORB&quot;)
try:
    bad.connect()
except IdnError as exc:
    print(&quot;  IdnError:&quot;, exc)

print(&quot;== 5. regression: a buggy gain (0.5x) is caught by the same contract ==&quot;)
trc = FakeTransport(&quot;A&quot;, IDENTS[&quot;A&quot;], gain=0.5)
drc = PsuDriver(trc, &quot;VENDORA&quot;)
drc.connect()
bad_vals = sweep(drc)
print(f&quot;  bad readings={bad_vals} sig={signature(bad_vals)}&quot;)
print(f&quot;  signature match with golden: {signature(bad_vals) == signature([0.0, 5.0, 10.0, 15.0, 20.0])}&quot;)</code></pre><p> 运行命令：<code>python demo_driver.py</code>。本机 Python 3.12 的实际输出如下。 </p><pre><code>== 1. dialect + contract sweep ==
  vendor A: idn=&#39;VENDORA,PSU-100,SN0001,1.2.3&#39; readings=[0.0, 5.0, 10.0, 15.0, 20.0] sig=1792afb4ce73 queries=6
  vendor B: idn=&#39;VENDORB,PSU-200,SN0002,3.4.5&#39; readings=[0.0, 5.0, 10.0, 15.0, 20.0] sig=1792afb4ce73 queries=6
== 2. fault injection: 2 timeouts on MEAS, retry should recover ==
  recovered reading=10.00020 V after 2 timeouts
== 3. safety guard: out-of-range setpoint before any write ==
  RangeError: setpoint 25.0 V outside 0..20 V; writes_after_guard_test=0
== 4. wrong IDN is rejected at connect ==
  IdnError: unexpected IDN: ACME,DMM-9,SN9999,0.1
== 5. regression: a buggy gain (0.5x) is caught by the same contract ==
  bad readings=[0.0, 2.5, 5.0, 7.5, 10.0] sig=146cd8eb534e
  signature match with golden: False</code></pre><p><strong>怎么读。</strong> ① 同一套扫描在 A、B 两种方言下得到同样的归一化读数与签名 <code>1792afb4ce73</code>，各 6 次查询（1 次 IDN + 5 次读数）；差异被留在方言层，业务脚本未改。② 对测量查询注入 2 次超时后，第 3 次重试读到 10.00020 V，说明重试路径生效；注意真实台架在超时后还要清缓冲/重建会话，不能只重发查询。③ 越界设定 25 V 在写之前被 <code>RangeError</code> 拦截，传输层写次数为 0；这是“先保护后开输出”的一部分，不能替代电源硬件 OVP/OCP。④ 错 IDN 在连接阶段被拒绝——同一地址可能插着另一台仪器，早失败比误设压安全。⑤ 0.5 倍增益的“坏固件”使读数变为 2.5/5.0/7.5/10.0，签名不匹配，回归测试阻止发布。 </p><p><strong>如何验证脚本。</strong> 把 B 的方言模板改成与 A 相同，观察“方言不同也能过”的假象消失；把重试次数从 3 改为 1，注入 2 次超时后应抛出 <code>TransportError</code>；把越界检查删掉，<code>writes_after_guard_test</code> 会变成 1（危险写已发生）；把 B 的 offset 改为 0.02，四舍五入后签名仍可能一致但原始值不同——提醒你容差与有效位设计要提前约定；把 golden 改为带容差的均值判断，坏增益 0.5 依然会被 2.5 V 的偏差抓住。 </p><h2 id="五、把模拟器接进流程-容差、签名与边界" tabindex="-1">五、把模拟器接进流程：容差、签名与边界 <a class="header-anchor" href="#五、把模拟器接进流程-容差、签名与边界" aria-label="Permalink to &quot;五、把模拟器接进流程：容差、签名与边界&quot;">​</a></h2><p> 签名回归适合<strong>确定性模拟器</strong>：同样的命令与种子应产生相同读数，所以可以用精确哈希；但真仪器有噪声、温漂与量程切换，不能要求“逐位一致”。对真仪器回归，应比较统计量（均值、极差、线性斜率）与物理容差，例如“每点回读与设定偏差不超过 ±1% + 2 mV”“五次重复的标准差小于 50 µV”，并把环境温度、预热时间、量程与 NPLC 写入记录。签名或 golden 要带元数据（型号、固件、方言、量程、种子、脚本版本），更新必须走评审并说明原因，不能为了“让 CI 变绿”直接改 golden。 </p><p> 模拟器的覆盖要包含异常路径：超时、错误 IDN、越界、错误格式、部分响应、错误队列非 0、断线重连与安全关断。CI 中应把“真仪器台架”和“模拟器通道”分开标记，模拟通过只能说明软件逻辑正确，不能说明台架测量合格；硬件在环的 CI 门禁、校准有效期与保护带判定见 <a href="/device/08-automation-selection/13-ci-bench-hardware-in-loop.html">CI 台架</a>。模拟器也要防“过度拟合”：只模拟自己写过的几种故障，会给人虚假的安全感；测试场景应来自真实事故、失效案例与台架日志的回放。 </p><p>驱动实例还要与仪器一对一。不要把同一个驱动对象共享给多个线程：即使传输层加锁，一次“写设定 + 读回读”的组合也可能被另一线程插入，造成读数与设定错配；正确做法是每台仪器一个所有者线程，其他任务通过队列提交请求，或在完整事务外加锁。模拟器同样要能检测重入与未关闭会话，在 CI 中暴露“测试之间状态未重置”的问题；每个用例开始前重新构造传输与驱动，结束前断言输出已关闭。只有把这些细小的状态约束写进契约测试，模拟器才真正可信。</p><div class="callout warn"><div class="callout-title">模拟通过 ≠ 测量可信：别让“绿色 CI”越过物理边界</div><p>模拟器验证的是软件逻辑、命令顺序与错误处理，它不知道真实仪器的增益误差、噪声、温漂、负载效应、量程切换与保护延迟。模拟全部通过，不能说明测量结果在不确定度内，也不能替代台架校准、期间核查、硬件安全联锁或认证测试；反过来，真实台架的一次偶发失败，也不能用“模拟通过”来结案。把模拟结果与真实测量结果在报告、看板与 CI 状态里明确分开标注，是使用模拟器的最低纪律。</p></div><h2 id="六、上线检查清单" tabindex="-1">六、上线检查清单 <a class="header-anchor" href="#六、上线检查清单" aria-label="Permalink to &quot;六、上线检查清单&quot;">​</a></h2><ol class="steps"><li><b>先定接口再写驱动：</b>列出业务需要的 canonical 操作（set/read/safe_off/error），明确单位、量程、超时与失败语义；业务脚本不出现厂商 SCPI。</li><li><b>维护方言与能力清单：</b>每个型号/固件记录命令模板、响应解析、量程、保护、复位状态与已知缺陷；新增型号先做冒烟与契约测试。</li><li><b>连接后校验身份与状态：</b><code>*IDN?</code> 校验厂商/型号/固件；<code>*RST</code> 后回读输出、设定与保护；不要假设默认值。</li><li><b>把保护写成护栏：</b>写前做量程/限流/OVP 预检；超时后重同步或重建会话；异常路径调用 <code>safe_off</code>；明确哪些写操作不可盲目重试。</li><li><b>实现状态化模拟器：</b>同一传输接口、可设 setpoint/输出/回读/错误队列；支持故障注入、确定性种子与状态重置；标注“模拟数据”。</li><li><b>写契约测试：</b>覆盖 happy path、范围拦截、错误 IDN、超时恢复、安全关断、方言一致性；把测试与驱动一起版本管理。</li><li><b>建立容差化回归：</b>模拟器可用精确签名；真仪器用物理容差与统计量；记录固件/环境/量程/NPLC，golden 变更需评审。</li><li><b>区分模拟与硬件结论：</b>CI 报告明确标注传播径与模拟通道；模拟通过不得替代台架校准、测量不确定度与安全验收；硬件失败不得静默切模拟。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 以下来源按 A/B/C/D 四级标注：A（标准/规范原文、原厂数据手册）、B（原厂应用指南/技术手册）、C（教材/手册）、D（工程经验）。截至 2026-12，各厂商 SCPI 命令集、固件行为、VISA/PyVISA 接口与驱动架构可能变化；具体命令、量程、保护与错误语义以仪器编程手册和实测为准。本页 Demo 由本机 Python 3.12 实际运行得到，<code>FakeTransport</code>、方言、增益与容差均为构造示例，不是任何仪器型号或产品测试结果；文中场景与失效反例为构造案例。 </p><ul><li><strong>（A 级）SCPI Consortium，SCPI Standard（现行版）</strong>：命令树、短命令/长命令、参数与响应格式、错误队列与状态模型；具体仪器实现可能裁剪或扩展。</li><li><strong>（A 级）主要仪器厂商的编程手册</strong>（Keysight、Rohde &amp; Schwarz、Keithley、Tektronix、Rigol 等相应型号）：命令树、量程、保护、<code>*IDN?</code>/<code>*RST</code>/<code>:SYST:ERR?</code> 行为；以对应型号/固件版本为准。</li><li><strong>（B 级）IVI Foundation，VISA Specification（VPP-4.3）与 IVI 驱动架构资料</strong>：会话、超时、错误处理与可替换驱动接口；<strong>PyVISA 文档</strong>：资源打开、读写、超时与异常。</li><li><strong>（C 级）软件测试与仪器驱动设计教材/手册</strong>：契约测试、测试替身（mock/fake/stub）、故障注入、golden/回归与持续集成；具体方法按团队工程实践。</li><li><strong>（D 级）工程经验</strong>：方言差异、IDN 错配、增益 0.5 倍固件、超时重试、模拟器与硬件结论混用等案例来自自动测试台架与驱动开发实践，需按具体产品与台架验证。</li></ul><p> 边界声明：本页的模拟器与 Demo 只用于验证软件结构、接口契约和故障路径，不证明任何真实仪器的测量准确性、安全性或认证符合性；模拟通过不能替代硬件校准、不确定度评估、EMC/安规测试与现场验证。涉及高压、大电流或电池台架时，安全关断必须由硬件联锁与独立保护实现，软件与模拟器不能替代。</p>`,34)])])}const q=e(a,[["render",s]]);export{p as __pageData,q as default};
