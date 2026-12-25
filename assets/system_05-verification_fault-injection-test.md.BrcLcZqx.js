import{_ as o,o as n,c as a,a6 as e}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"故障注入与异常验证：掉电、比特翻转与错误注入 Demo","description":"把故障注入设计成可重复试验：用可运行的状态模型对 A/B 槽配置更新逐个写入点注入掉电、撕裂写与比特翻转，复算正确实现的 7/7 安全恢复与缺陷实现的 2/7 数据损坏。","frontmatter":{"title":"故障注入与异常验证：掉电、比特翻转与错误注入 Demo","description":"把故障注入设计成可重复试验：用可运行的状态模型对 A/B 槽配置更新逐个写入点注入掉电、撕裂写与比特翻转，复算正确实现的 7/7 安全恢复与缺陷实现的 2/7 数据损坏。","outline":[2,3]},"headers":[],"relativePath":"system/05-verification/fault-injection-test.md","filePath":"system/05-verification/fault-injection-test.md","lastUpdated":1798114082000}'),d={name:"system/05-verification/fault-injection-test.md"};function r(i,t,s,l,c,p){return n(),a("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">系统 · 05 验证、确认与量产 · 故障注入与异常验证</div><h1>故障注入与异常验证：掉电、比特翻转与错误注入 Demo</h1><p class="doc-lead"> 同样一套 A/B 槽配置更新流程，在实验室“跑一遍成功”不等于在现场“任意时刻掉电都能恢复”。一个团队把 commit 标记写在 payload 之前、启动时又不校验 CRC，结果 7 个掉电/撕裂写注入点里有 2 个让设备带着半截 payload 启动；另一个团队把 commit 写在最后、启动校验 CRC，7 个注入点全部回到旧版或新版的有效状态。故障注入的价值，就是把“应该能恢复”变成“在哪个时刻、断什么、看到什么、多久恢复”的可重复证据。本页用一个可运行的状态模型复算这两种实现，并给出掉电、总线错误、位翻转与错误上报的试验矩阵。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-VER-FI</span><span class="chip">维度：05 验证、确认与量产 / 故障注入与异常验证</span><span class="chip">对象：固件更新、配置存储、启动恢复、安全状态与可靠性验证</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>故障注入的目标不是“把系统搞坏”，而是验证四件事</strong>：故障能否被检测、系统能否保持/进入安全状态、能否恢复到已知好状态、恢复过程是否留下可追溯的证据与时间记录。</li><li><strong>掉电注入要落在“写操作的每个原子步”上</strong>：只测“写完再断电”永远测不出撕裂写；正确做法是把更新流程拆成可枚举的步骤，在每个步骤执行前、执行中（部分写入）与执行后各注入一次，覆盖掉电窗口。</li><li><strong>恢复逻辑必须有“提交点”和“校验”两道闸</strong>：commit 必须在全部数据与校验写入之后；启动必须校验长度、CRC 与版本，选出最高有效版本；只有“最后一个有效提交”才能被启动，半成品永远不能被当作候选。</li></ul></div><h2 id="工程现场-一次掉电-为什么有的设备变砖、有的能回滚" tabindex="-1">工程现场：一次掉电，为什么有的设备变砖、有的能回滚 <a class="header-anchor" href="#工程现场-一次掉电-为什么有的设备变砖、有的能回滚" aria-label="Permalink to &quot;工程现场：一次掉电，为什么有的设备变砖、有的能回滚&quot;">​</a></h2><p>某工业网关的配置分区采用 A/B 双槽：A 槽存当前有效配置 v1，B 槽用于更新 v2。更新流程是：擦除 B → 写版本/长度头 → 写 payload 前半 → 写 payload 后半 → 写 CRC → 写 commit magic → 重启。启动时扫描两个槽，校验 commit、长度与 CRC，选择版本号最高的有效槽；如果都不有效，进入安全模式（SAFE），用最小默认配置维持通信并上报故障。</p><p>实验室里“升级—重启—成功”跑了几十次都没问题。可现场反馈：升级过程中遇到雷击/市电闪断，少数设备重启后配置异常（输出参数变成 0 或乱码），还有几台直接进入安全模式，需要返厂重刷。质量团队先怀疑是 flash 质量问题，换了批次仍有；又怀疑电源掉电检测电路慢，改了 BOM 也没根除。真正的问题在更新流程与启动逻辑的配合：commit 的位置、CRC 的校验范围、启动时候选槽的选择，以及“半截数据”在什么条件下会被当成有效。</p><p>把更新流程拆成 6 个可枚举的步骤，对每一步注入“执行前已完成、执行中撕裂（只写入一半）、执行后完成”三类场景，结果很快清楚：正确实现（commit 最后写、启动CRC 校验）下，所有掉电/撕裂写注入点都能回到 v1 或 v2 的有效状态；而现场早期版本的缺陷实现（commit 提前写、启动不校验 CRC）在 payload 写入期间掉电时，会把半截 payload 当有效配置启动，7 个注入点里有 2 个数据损坏。后面又加了比特翻转与双槽同时损坏的注入，验证了 CRC 回退与安全模式路径；这才是“异常验证”的完整范围。</p><h2 id="概念边界-故障注入、异常验证与可恢复性" tabindex="-1">概念边界：故障注入、异常验证与可恢复性 <a class="header-anchor" href="#概念边界-故障注入、异常验证与可恢复性" aria-label="Permalink to &quot;概念边界：故障注入、异常验证与可恢复性&quot;">​</a></h2><p><strong>故障注入（Fault Injection）</strong> 是人为在系统、硬件、软件或环境里引入故障，观察系统响应是否满足预期。按手段分，硬件故障注入包括电源跌落/掉电、时钟抖动/停振、引脚注入、电压/温度拉偏、激光/粒子束（实验室级）等；软件故障注入包括异常返回值、错误码、超时、内存/文件损坏、配置脏数据等；接口级包括总线错误、CRC 错误、丢包、乱序、重复、延迟注入等。<strong>异常验证</strong>比故障注入更宽：它验证系统在异常输入、异常时序、异常状态与异常恢复路径下的行为，既包括“注入故障”，也包括“模拟用户/环境错误”和“验证错误上报”。</p><p>故障注入常与 FMEA/FTA 一起用：FMEA 找失效模式，FTA 找组合路径，故障注入验证“我们以为有效的安全机制在真实时序下是否有效”。它不等于<strong>故障仿真</strong>（Fault Simulation，在 EDA 里对门级网表注入固定型故障来评估测试向量覆盖率），也不等于<strong>物理可靠性试验</strong>（温度循环、振动、HALT 等只是加速失效，不直接验证恢复逻辑）。故障注入的产出应该是可复现的“注入用例—观测结果—判据—证据”记录，而不是一句“做过掉电测试”。</p><p>对可恢复性，至少要定义五个指标。第一，<strong>检测覆盖</strong>：注入的故障里，有多少被系统检测到并上报（或进入可观测状态）？第二，<strong>恢复成功率</strong>：检测到之后，有多少次恢复到已知好状态（旧版本或新版本）？第三，<strong>恢复时间</strong>：从故障发生到恢复正常功能/安全状态的时间；对工业控制，可能要求小于一个控制周期或小于 watchdog 超时。第四，<strong>数据完整性</strong>：恢复后的配置/数据是否与某个已提交版本逐字节一致，是否出现“新旧混合”或静默损坏。第五，<strong>安全状态可达性</strong>：当无法恢复时，系统是否进入预定义安全状态（SAFE），是否仍能上报、是否可被维护工具修复。任何一个指标只测单次成功都不够，要按注入点、样本量与时间窗口统计。</p><div class="table-wrap"><table class="data"><caption>表 1 · 常见故障类型、注入方式与验证目标（条件：以嵌入式控制器/网关的配置与固件更新为对象；具体注入设备、电压/时序精度与安全等级要求以项目验证计划为准）</caption><thead><tr><th>故障类型</th><th>注入方式</th><th>期望检测</th><th>期望恢复/安全状态</th><th>常见盲区</th></tr></thead><tbody><tr><td>掉电/复位</td><td>可编程电源在指定时刻切断；看门狗复位；复位引脚注入</td><td>启动自检发现未完成/无效槽；日志记录复位原因</td><td>回到最后一个有效提交；或进入 SAFE</td><td>只测“写完后再断电”；忽略掉电检测延迟与电源保持时间</td></tr><tr><td>撕裂写</td><td>在 flash 写/擦除过程中切断电源；或在模型里只写入部分字节</td><td>CRC/长度/魔数校验失败</td><td>不采用半成品；回退到旧版本</td><td>commit 提前写；CRC 只覆盖部分数据；长度字段被改后越界读</td></tr><tr><td>比特翻转/软错误</td><td>调试器/故障注入器翻转 RAM/寄存器/flash 位；或走软错误模拟</td><td>ECC/CRC/看门狗/非法指令</td><td>纠错、重读、回退或 SAFE；上报</td><td>只保护 flash 不保护 RAM/寄存器；只测单 bit 不测多 bit 与地址错误</td></tr><tr><td>总线/通信错误</td><td>错误应答、CRC 错、丢包、乱序、超时、总线挂死</td><td>协议层校验、超时、重试计数</td><td>重试；超限后降级/隔离/安全状态</td><td>只注入单次错误；不测持续错误、风暴与恢复后的重同步</td></tr><tr><td>配置/数据损坏</td><td>写入非法值、截断、重复键、越界索引、错误版本</td><td>Schema/范围/CRC/版本检查</td><td>拒绝加载、回退默认或上一版；上报</td><td>只测“缺文件”，不测“字段级脏数据”与部分写入</td></tr><tr><td>软件异常</td><td>异常返回值、空指针/除零、任务卡死、看门狗超时</td><td>看门狗、异常处理、心跳丢失</td><td>复位/重启；关键任务由独立监控接管</td><td>只测功能路径，不测错误路径；看门狗被低优先级任务饿死</td></tr><tr><td>升级包错误</td><td>签名错、版本错、回滚计数超限、镜像截断、依赖缺失</td><td>签名/版本/依赖校验</td><td>拒绝升级；保持当前版本；记录原因</td><td>只测正确包；忽略降级攻击与“版本相同但内容不同”</td></tr></tbody></table></div><h2 id="状态机与存储模型-a-b-槽、commit-与-crc" tabindex="-1">状态机与存储模型：A/B 槽、commit 与 CRC <a class="header-anchor" href="#状态机与存储模型-a-b-槽、commit-与-crc" aria-label="Permalink to &quot;状态机与存储模型：A/B 槽、commit 与 CRC&quot;">​</a></h2><p>把配置更新抽象成状态机：系统有两个槽 A、B，每个槽包含版本号、长度、payload、CRC 与 commit magic。<strong>有效槽</strong> 必须同时满足：commit magic 正确、长度等于预期、CRC 校验通过、版本号不是擦除值。<strong>提交点</strong> 是 commit magic 写入完成的瞬间；在此之前，无论 payload 写了多少，槽都不是有效候选。<strong>启动选择</strong> 是扫描所有有效槽，取版本号最高者；若没有有效槽，进入安全模式。</p><p>这个模型的正确性依赖三个不变量。第一，<strong>旧槽始终有效</strong>：在 B 槽更新并提交之前，A 槽不被擦除或改写；这样任意时刻掉电，至少有一个有效槽可用。第二，<strong>commit 最后写</strong>：只有 header、payload、CRC 全部写完并落盘（考虑 flash 写缓冲/缓存）之后，才写 commit magic；如果 commit 与数据在同一个 flash 页/字里，要确认写入的原子性，必要时把 commit 单独放一页或使用独立状态位。第三，<strong>启动只信校验后的完整记录</strong>：不因为版本号高就选它，也不因为 commit 存在就跳过 CRC；CRC 要覆盖 header、长度与 payload，长度字段本身也要做范围检查，防止损坏的长度导致越界。</p><p>一个常见的错误变体是“commit 提前写、启动不校验 CRC”：为了“减少启动时间”或“简化流程”，把 commit 放在 header 后面、payload 之前，启动看到 commit 与版本号就直接选新槽。这样在 payload 写完之前掉电，B 槽会带着一半 0xFF 的 payload 被当成有效配置；如果 payload 是校准系数、电机参数或保护阈值，后果不只是“变砖”，而是带着错误参数运行。另一个错误变体是“CRC 只覆盖一半 payload”或“CRC 存在但启动不检查返回值”，本质上与不校验相同。</p><pre><code>A/B 槽记录布局（示意，字节偏移）：
  0        版本号 (1 B)
  1        长度   (1 B，须等于预期 payload 长度)
  2..17    payload (16 B)
  18..19   CRC  (2 B，覆盖 0..17)
  20..21   commit magic (2 B，最后写入)

不变量：
  I1  更新期间 A 槽保持有效；B 槽只有在 commit 完成后才可能有效
  I2  commit 写入前，B 槽一定不满足“有效槽”判据
  I3  有效槽判据 = commit 正确 AND 长度正确 AND CRC 正确 AND 版本 != 擦除值
  I4  启动选择 = 有效槽中版本最高者；无有效槽 -&gt; SAFE 模式
  I5  任意掉电点，至少有一个槽满足有效判据（除非介质本身损坏或双槽均被破坏）

注入点枚举（每个写步骤）：
  before_i  : 前 i 步已完成，第 i 步尚未开始
  torn_i    : 第 i 步只写入一部分（撕裂写）
  after_i   : 第 i 步完成
  至少覆盖 torn_0..torn_{n-1} 与 after_all；再叠加位翻转与双槽损坏</code></pre><h2 id="可运行-demo-a-b-槽掉电、撕裂写与比特翻转注入" tabindex="-1">可运行 Demo：A/B 槽掉电、撕裂写与比特翻转注入 <a class="header-anchor" href="#可运行-demo-a-b-槽掉电、撕裂写与比特翻转注入" aria-label="Permalink to &quot;可运行 Demo：A/B 槽掉电、撕裂写与比特翻转注入&quot;">​</a></h2><p>下面的脚本用 Python 字节数组模拟两个 24 字节的槽，按 6 个写入步骤执行更新；<code>inject(point, torn=True)</code> 在第 point 步只写入数据的一半，然后直接运行启动恢复。脚本同时实现一个“缺陷版本”（commit 提前写、启动不校验 CRC）做对照，并在最后注入 4 种位翻转/损坏。运行环境为 Python 3（标准库），保存为 <code>fault_inject.py</code> 后执行 <code>python fault_inject.py</code>。CRC 使用 <code>zlib.crc32</code> 的低 16 位，仅作教学；真实项目应使用与安全等级匹配的校验（如 CRC-32/CRC-64、带长度与地址的校验、ECC/冗余）并评估漏检概率。</p><pre><code># fault_inject.py -- A/B 槽配置更新：掉电与撕裂写注入、CRC 校验与恢复（可运行状态模型）
import zlib

SLOT_LEN = 24
MAGIC = bytes([0xA5, 0x5A])
PAYLOAD_LEN = 16
P1 = bytes(range(0x10, 0x20))
P2 = bytes(range(0x40, 0x50))


def crc16(data: bytes) -&gt; bytes:
    return (zlib.crc32(data) &amp; 0xFFFF).to_bytes(2, &quot;little&quot;)  # 取 CRC32 低 16 位，仅作教学校验


def make_record(ver: int, payload: bytes) -&gt; bytes:
    rec = bytearray([0xFF] * SLOT_LEN)
    rec[0] = ver
    rec[1] = PAYLOAD_LEN
    rec[2:2 + PAYLOAD_LEN] = payload
    rec[18:20] = crc16(bytes(rec[0:18]))
    rec[20:22] = MAGIC
    return bytes(rec)


def erase() -&gt; bytearray:
    return bytearray([0xFF] * SLOT_LEN)


# 更新步骤：每步是 (名称, 起始偏移, 要写入的字节)。最后一步才写 commit magic。
def update_steps(ver: int, payload: bytes):
    rec = make_record(ver, payload)
    return [
        (&quot;擦除 B 槽&quot;, None, None),
        (&quot;写版本/长度头&quot;, 0, rec[0:2]),
        (&quot;写 payload 前 8 B&quot;, 2, rec[2:10]),
        (&quot;写 payload 后 8 B&quot;, 10, rec[10:18]),
        (&quot;写 CRC&quot;, 18, rec[18:20]),
        (&quot;写 commit magic&quot;, 20, rec[20:22]),
    ]


def boot(slots, check_crc=True):
    valid = []
    for name, data in slots.items():
        d = bytes(data)
        if d[0] == 0xFF or d[20:22] != MAGIC:
            continue
        length = d[1]
        if length != PAYLOAD_LEN:
            continue
        if check_crc:
            if crc16(d[0:18]) != d[18:20]:
                continue
        valid.append((d[0], name, d[2:2 + length]))
    if not valid:
        return &quot;SAFE&quot;, None, None
    valid.sort(reverse=True)
    return valid[0][0], valid[0][1], valid[0][2]


def initial():
    a = bytearray(make_record(1, P1))
    return {&quot;A&quot;: a, &quot;B&quot;: erase()}


def inject(point: int, ver=2, payload=P2, buggy=False, torn=True):
    &quot;&quot;&quot;point=0..5：在第 point 步（0 起）执行期间掉电；point=6 表示全部完成。&quot;&quot;&quot;
    slots = initial()
    steps = update_steps(ver, payload)
    if buggy:
        # 缺陷版本：commit 标记在第 1 步就写入，且启动不校验 CRC
        steps[1] = (&quot;写版本/长度头+commit&quot;, 0, bytes([ver, PAYLOAD_LEN]))
        steps.insert(2, (&quot;提前写 commit magic&quot;, 20, MAGIC))
        steps = [s for s in steps if s[0] != &quot;写 commit magic&quot;]
    for i, (name, off, data) in enumerate(steps):
        if i &lt; point:
            if off is None:
                slots[&quot;B&quot;] = erase()
            else:
                slots[&quot;B&quot;][off:off + len(data)] = data
        elif i == point and torn:
            if off is None:
                slots[&quot;B&quot;] = erase()
            else:
                half = data[: max(1, len(data) // 2)]
                slots[&quot;B&quot;][off:off + len(half)] = half
            break
    return slots


print(&quot;一、正确实现：6 个写入步骤逐个注入撕裂写（每步只写一半），随后启动恢复&quot;)
print(f&quot;{&#39;注入点&#39;:&lt;20}{&#39;启动结果&#39;:&lt;24}{&#39;版本&#39;:&lt;6}{&#39;数据完整&#39;:&lt;8}&quot;)
for point in range(7):
    slots = inject(point)
    ver, slot, payload = boot(slots)
    ok = &quot;是&quot; if payload in (P1, P2) else &quot;否&quot;
    label = &quot;全部完成后&quot; if point == 6 else update_steps(2, P2)[point][0]
    expect_ok = payload == P2 if point == 6 else payload == P1
    print(f&quot;{label:&lt;20}{str(slot):&lt;24}{str(ver):&lt;6}{ok:&lt;8}{&#39;正确&#39; if expect_ok and ok == &#39;是&#39; else &#39;异常&#39;}&quot;)

print(&quot;\\n二、缺陷实现：commit 提前写、启动不校验 CRC，逐个注入撕裂写&quot;)
print(f&quot;{&#39;注入点&#39;:&lt;20}{&#39;启动结果&#39;:&lt;24}{&#39;版本&#39;:&lt;6}{&#39;数据完整&#39;:&lt;8}&quot;)
bad = 0
for point in range(7):
    slots = inject(point, buggy=True)
    ver, slot, payload = boot(slots, check_crc=False)
    ok = &quot;是&quot; if payload in (P1, P2) else &quot;否&quot;
    if ok == &quot;否&quot;:
        bad += 1
    label = &quot;全部完成后&quot; if point == 6 else &quot;写入过程中&quot;
    print(f&quot;{label:&lt;20}{str(slot):&lt;24}{str(ver):&lt;6}{ok:&lt;8}&quot;)
print(f&quot;  数据损坏的注入点：{bad}/7（缺陷版本无法判定 B 是否写完）&quot;)

print(&quot;\\n三、比特翻转与损坏：更新完成后，对 flash 数据做位翻转，再启动&quot;)
for desc, mutate in (
    (&quot;翻转 B 的 payload 1 bit&quot;, lambda s: s[&quot;B&quot;].__setitem__(5, s[&quot;B&quot;][5] ^ 0x01)),
    (&quot;翻转 B 的 CRC 1 bit&quot;, lambda s: s[&quot;B&quot;].__setitem__(18, s[&quot;B&quot;][18] ^ 0x01)),
    (&quot;擦掉 B 的 commit magic&quot;, lambda s: s[&quot;B&quot;].__setitem__(20, 0xFF)),
    (&quot;同时翻转 A、B 的 payload&quot;, lambda s: (s[&quot;A&quot;].__setitem__(5, s[&quot;A&quot;][5] ^ 0x10),
                                            s[&quot;B&quot;].__setitem__(5, s[&quot;B&quot;][5] ^ 0x10))),
):
    slots = inject(6)
    mutate(slots)
    ver, slot, payload = boot(slots)
    state = &quot;旧版 v1&quot; if payload == P1 else (&quot;新版 v2&quot; if payload == P2 else &quot;安全模式&quot;)
    print(f&quot;  {desc:&lt;24} -&gt; {slot} v{ver}，{state}&quot;)

print(&quot;\\n四、更新频率放大：单次更新期间发生 0.01% 位翻转风险时，一年的累计概率（独立简化假设）&quot;)
p_flip = 1e-4
for per_day in (1, 10, 100):
    p_year = 1 - (1 - p_flip) ** (per_day * 365)
    print(f&quot;  每天更新 {per_day:&gt;3} 次: 至少一次翻转的年概率 = {p_year*100:.2f}%（未计 CRC 漏检；仅说明为何要 CRC+回滚）&quot;)</code></pre><p>运行脚本，实际输出如下（Python 3.12）：</p><pre><code>一、正确实现：6 个写入步骤逐个注入撕裂写（每步只写一半），随后启动恢复
注入点                 启动结果                    版本    数据完整    
擦除 B 槽              A                       1     是       正确
写版本/长度头             A                       1     是       正确
写 payload 前 8 B     A                       1     是       正确
写 payload 后 8 B     A                       1     是       正确
写 CRC               A                       1     是       正确
写 commit magic      A                       1     是       正确
全部完成后               B                       2     是       正确

二、缺陷实现：commit 提前写、启动不校验 CRC，逐个注入撕裂写
注入点                 启动结果                    版本    数据完整    
写入过程中               A                       1     是       
写入过程中               A                       1     是       
写入过程中               A                       1     是       
写入过程中               B                       2     否       
写入过程中               B                       2     否       
写入过程中               B                       2     是       
全部完成后               B                       2     是       
  数据损坏的注入点：2/7（缺陷版本无法判定 B 是否写完）

三、比特翻转与损坏：更新完成后，对 flash 数据做位翻转，再启动
  翻转 B 的 payload 1 bit     -&gt; A v1，旧版 v1
  翻转 B 的 CRC 1 bit         -&gt; A v1，旧版 v1
  擦掉 B 的 commit magic      -&gt; A v1，旧版 v1
  同时翻转 A、B 的 payload       -&gt; None vSAFE，安全模式

四、更新频率放大：单次更新期间发生 0.01% 位翻转风险时，一年的累计概率（独立简化假设）
  每天更新   1 次: 至少一次翻转的年概率 = 3.58%（未计 CRC 漏检；仅说明为何要 CRC+回滚）
  每天更新  10 次: 至少一次翻转的年概率 = 30.58%（未计 CRC 漏检；仅说明为何要 CRC+回滚）
  每天更新 100 次: 至少一次翻转的年概率 = 97.40%（未计 CRC 漏检；仅说明为何要 CRC+回滚）</code></pre><p>结果怎么读？第一段：正确实现在 7 个注入点（6 个步骤的撕裂写 + 全部完成）都得到有效配置——写数据阶段一律回退 v1，全部完成后启动 v2；没有任何一个注入点让 B 槽的半成品被当成有效。注意这里连“擦除 B 槽”期间掉电也安全：A 槽没有被碰，B 槽是擦除态，启动选中 A。第二段：缺陷实现在“写 payload 前 8 B”“写 payload 后 8 B”两个撕裂点选中了 B，payload 不完整却以版本 2 启动；其余注入点因为 commit 还没写或 payload 恰好完整而侥幸返回 A 或 B。第三段：B 槽的 payload、CRC 或 commit 任一处损坏，CRC/魔数校验都能让启动回退到 A；但 A、B 同时被翻转时，两个槽都无效，系统进入 SAFE——这不是“恢复成功”，而是“安全状态可达”，属于最后一道防线；如果业务不能接受进入 SAFE，就需要额外冗余（三槽、备份区、外部存储、可恢复的默认配置）与明确的维护流程。第四段：单次更新 0.01% 的翻转风险看似很小，每天更新 100 次时一年至少一次的概率约 97.4%；这说明高频更新场景必须把校验、回滚与重试做扎实，而不能用“概率低”安慰自己（该计算为独立简化假设，仅用于量级示意，未计 CRC 漏检）。</p><h2 id="失效反例-commit-提前写-启动不校验-crc-2-7-注入点数据损坏" tabindex="-1">失效反例：commit 提前写 + 启动不校验 CRC，2/7 注入点数据损坏 <a class="header-anchor" href="#失效反例-commit-提前写-启动不校验-crc-2-7-注入点数据损坏" aria-label="Permalink to &quot;失效反例：commit 提前写 + 启动不校验 CRC，2/7 注入点数据损坏&quot;">​</a></h2><p><strong>现象</strong>：现场升级遇到市电闪断，约 1% 的设备重启后输出参数异常；日志显示“配置版本 2 已加载”，但实际输出电流/电压设定变成 0 或极大值；另有少量设备进入 SAFE，需要返厂。实验室按“升级完成后断电”重复 500 次均未复现，按“升级中断电”则偶发。</p><p><strong>根因</strong>：第一，commit magic 与版本号在 payload 写入前就被写入，启动逻辑只检查 commit 与版本号是否有效，不校验 payload 完整性；payload 写到一半掉电时，B 槽被当成有效的 v2，半截数据被加载。第二，CRC 虽在流程里“算了”，但启动路径没有把 CRC 失败当作无效条件（或只校验了 header 的 CRC，没覆盖 payload）；这相当于没有校验。第三，更新流程没有“回读校验”与“提交后确认”：写完 commit 后没有回读 B 槽并比对 CRC，也没有在启动成功后写“启动确认”标记，导致半成品与成品无法区分。第四，测试用例只覆盖“成功”与“完成后断电”，没有按写入步骤枚举撕裂写；实验室电源开关的时序精度也不足以稳定命中某些写入窗口，于是“500 次不复现”被误判为没问题。第五，缺少故障注入的观测：没有记录复位原因、启动候选槽、CRC 结果与版本选择，现场只能看到“版本 2 已加载”。</p><p><strong>验证</strong>：第一，用状态模型枚举 6 个写入步骤的撕裂写与全部完成，执行 <code>fault_inject.py</code>：正确实现 7/7 有效；缺陷实现 2/7 数据损坏，与现场“版本 2 已加载但参数异常”吻合。第二，在样机上用可编程电源在 flash 写期间随机切断，叠加调试器记录写入地址/阶段，统计每个阶段的掉电结果；用调试器翻转配置区位，验证 CRC 回退。第三，对缺陷实现做“启动后回读校验”：启动加载后立即重新计算 CRC 并与存储值比对，发现不一致的样本；统计不一致率与写入阶段的关系。第四，检查 flash 写缓冲/缓存与掉电检测：确认从“检测到掉电”到“停止写入”的保持时间足够，commit 写入是否可能被缓存延迟；必要时在同一页写入后加刷写/屏障，或把 commit 放到独立页并读回确认。</p><p><strong>对策</strong>：第一，<strong>提交点后移</strong>：payload、长度、CRC 全部写完并回读确认后，最后写 commit；commit 单独占页或独立状态位，避免与数据共享擦写页导致“写 commit 时把数据一起擦掉”。第二，<strong>启动强校验</strong>：有效槽 = commit 正确 + 长度在范围内 + CRC 覆盖全部 payload + 版本合法；任何一项失败都跳过该槽，而不是“跳过 CRC”。第三，<strong>旧槽保护</strong>：更新期间不擦写 A 槽；确认 B 槽提交成功并重启验证通过后，再把旧槽标记为可回收/可擦除；回收动作本身也要能掉电恢复，不能因为擦 A 槽时掉电导致两个槽都无效。第四，<strong>启动确认与回滚</strong>：新版本首次启动成功后写“启动确认”或递增启动计数；如果连续若干次启动失败/看门狗复位，自动回滚到旧槽并锁定更新，避免“启动—崩溃—再启动”死循环。第五，<strong>测试左移</strong>：把注入点枚举、位翻转、双槽损坏、版本错误、签名错误、降级攻击都纳入自动化回归；每次更新流程或启动逻辑变更后重跑；样机试验与模型验证互为补充。第六，<strong>可观测</strong>：记录复位原因、启动时每个槽的校验结果、选中槽与版本、回滚次数、CRC 错误计数；现场日志能回答“为什么选了 B 而不是 A”。</p><h2 id="把故障注入做成可重复试验-注入点、通过判据与统计" tabindex="-1">把故障注入做成可重复试验：注入点、通过判据与统计 <a class="header-anchor" href="#把故障注入做成可重复试验-注入点、通过判据与统计" aria-label="Permalink to &quot;把故障注入做成可重复试验：注入点、通过判据与统计&quot;">​</a></h2><p>故障注入最容易做成“表演”：找一台样机、拉一次电、重启成功，就写“通过”。可重复的试验要先设计矩阵，再定义判据与样本量，最后保留证据。矩阵至少包含四个维度：<strong>故障类型</strong>（掉电、撕裂写、位翻转、总线错误、配置损坏、软件异常、升级包错误）× <strong>注入位置</strong>（写入步骤、内存地址、寄存器、协议阶段、任务/函数）× <strong>注入时刻/相位</strong>（相对于周期、窗口、状态机状态）× <strong>持续时间/次数</strong>（单次、连续、风暴、随机间隔）。对每个组合，明确期望的检测、恢复路径、恢复时间、数据完整性与安全状态。</p><div class="table-wrap"><table class="data"><caption>表 2 · 故障注入试验矩阵与通过判据（条件：以配置/固件更新与启动恢复为例；具体样本量、置信度与恢复时间上限按产品安全目标与验证计划确定）</caption><thead><tr><th>注入项</th><th>注入位置/时刻</th><th>期望检测</th><th>期望结果</th><th>通过判据（示例）</th><th>证据</th></tr></thead><tbody><tr><td>掉电/撕裂写</td><td>6 个更新步骤的 before/torn/after，每点 ≥ N 次</td><td>启动发现无效槽/校验失败</td><td>回到旧版或新版有效配置</td><td>100% 有效；无半成品被选中；无静默数据损坏</td><td>每次注入的槽内容、校验结果、选中版本、启动日志</td></tr><tr><td>位翻转</td><td>header/payload/CRC/commit/OTA 状态位，单 bit 与多 bit</td><td>CRC/ECC/魔数/签名</td><td>回退、纠错或 SAFE；上报</td><td>检测率 100%（对定义的可检测位）；误判/漏检为 0；SAFE 可观测</td><td>故障注入器记录、检测计数、恢复时间、日志</td></tr><tr><td>双槽/全分区损坏</td><td>同时破坏 A、B 的 payload 或擦除两槽</td><td>无有效槽</td><td>进入 SAFE；保持通信与上报；可维护</td><td>SAFE 在约定时间内可达；无复位循环；恢复/重刷流程可执行</td><td>串口/维护口日志、电源电流、恢复操作记录</td></tr><tr><td>总线/通信错误</td><td>CRC 错、丢包、乱序、重复、超时、持续风暴</td><td>协议校验/超时/重试</td><td>重试、隔离、降级；恢复后重同步</td><td>错误计数准确；重试上限后进入定义状态；恢复后无残留错误</td><td>总线分析仪/协议日志、重试计数、恢复时间</td></tr><tr><td>升级包错误</td><td>签名错、版本回退、截断、依赖缺失、版本相同内容不同</td><td>签名/版本/依赖/哈希校验</td><td>拒绝升级并保持当前版本；上报原因</td><td>错误包 0 接受；当前版本保持有效；原因码正确</td><td>升级日志、拒绝原因码、版本查询</td></tr><tr><td>软件/任务异常</td><td>任务卡死、看门狗超时、异常返回码、栈溢出</td><td>看门狗/心跳/异常处理</td><td>复位或切换安全任务；记录原因</td><td>在截止期内进入安全状态；复位原因可读；不反复重启</td><td>复位原因寄存器、看门狗日志、任务跟踪</td></tr></tbody></table></div><p>试验统计要回答三个问题。第一，<strong>样本量够不够</strong>：如果只做 3 次掉电注入，没有观察到失败，只能说明“这 3 次没坏”，不能证明“失效率为零”；对于“零失效”验证，可以用二项分布/置信上限估算需要多少次，例如 95% 置信度下验证失效率低于 1%，零失效需要约 299 次（n ≥ ln(0.05)/ln(0.99)）；若关注的是“特定写入窗口被命中”，还要按步骤分层抽样，确保每个步骤都有足够注入次数。第二，<strong>注入是否真的命中</strong>：断电的时刻必须能被观测（电源电流、flash 写使能、调试跟踪），否则“注入了但没命中”会被误记为通过；模型验证能证明逻辑，但样机试验必须确认时序命中。第三，<strong>结果是“恢复”还是“安全状态”</strong>：两者不能混为一谈。对安全相关系统，进入 SAFE 可能是可接受的结果，但要验证 SAFE 确实安全、可观测、可维护；如果产品要求“升级失败仍保持运行”，则 SAFE 不算通过，需要额外冗余与回滚路径。</p><p>故障注入还要防止“测试专用旁路”与“为了通过测试而降低安全要求”。例如，为了通过双槽损坏测试，在启动逻辑里加“如果两槽都坏就用默认配置启动”——如果默认配置可能让执行器动作，这比 SAFE 更危险；又如，为缩短恢复时间而跳过 CRC，反而放大了数据损坏风险。正确做法是把安全目标（失效安全/失效运行）、允许的降级状态、恢复时间与数据完整性写进验证计划，再设计注入判据；任何“为了让测试通过”的改动都要走变更评审与回归（见 <a href="/system/01-foundations/interface-contracts.html">接口与契约</a> 与 <a href="/system/05-verification/verification-plan.html">验证计划</a>）。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>确认注入目标：列明故障类型（掉电、撕裂写、位翻转、总线、配置、软件、升级包）与对应的 FMEA/FTA 条目；每个注入项都有期望检测、恢复/安全状态与时间上限。</li><li>确认写入原子性：更新流程是否拆成可枚举步骤；commit 是否最后写；长度、CRC、版本、魔数是否覆盖全部关键数据；是否有回读确认与写屏障。</li><li>确认注入点覆盖：每个写步骤的 before/torn/after 是否都注入；是否覆盖更新确认、启动选择、回滚、旧槽回收等后续状态；双槽同时损坏是否覆盖。</li><li>确认样机时序命中：断电时刻是否被电源/写使能/跟踪观测；flash 写缓冲、掉电检测延迟与保持时间是否留足；是否做了随机时刻与最坏时刻两类注入。</li><li>确认恢复结果：恢复后配置是否逐字节等于某个已提交版本；是否出现新旧混合、截断或静默损坏；恢复时间是否满足要求。</li><li>确认安全状态：无有效槽时是否进入 SAFE；SAFE 是否无复位循环、可通信、可维护；业务是否能接受 SAFE 作为最终状态。</li><li>确认错误上报：复位原因、槽校验结果、选中版本、回滚次数、CRC 错误计数是否可读并进入日志；日志本身是否能承受掉电与刷写。</li><li>确认样本量与统计：每个注入点多少次；零失效结论是否有置信度支撑；是否按步骤/批次分层；失败样本是否保留并做根因分析。</li><li>确认回归与变更：更新流程、启动逻辑、flash 驱动、电源/时钟、Hypervisor/OS 变更后是否重跑注入矩阵；新增故障类型是否纳入。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜JEDEC JESD89 系列（如 JESD89A，版本以 JEDEC 官方发布为准）</strong>：半导体器件软错误（α 粒子/宇宙射线导致位翻转）的测量与报告方法；用于理解位翻转/软错误背景，本文的位翻转注入为模型级演示，不代表具体器件的软错误率。</li><li><strong>A｜JEDEC JESD22-A117（版本以 JEDEC 官方发布为准）</strong>：非易失性存储器的擦写耐久与数据保持应力试验；用于理解 flash 擦写/保持与老化边界，本文未引用具体试验条件或寿命数字。</li><li><strong>B｜NIST SP 800-193 <em>Platform Firmware Resiliency Guidelines</em>（2018，版本以 NIST 官方发布为准）</strong>：平台固件的保护、检测与恢复（Protection、Detection、Recovery）框架；本文的“旧槽保护、强校验、可恢复性、启动确认”思路与该框架一致，具体实现与认证要求以适用文档为准。</li><li><strong>B｜MCU/SoC 原厂参考手册与应用笔记（具体型号、版本以厂商官网为准）</strong>：flash 编程/擦除、写缓冲、ECC、复位原因、看门狗与选项字节等行为；本文的写入步骤、掉电时序与恢复行为为抽象模型，实际芯片的原子性、保持时间与错误行为须查原厂文档并做样机试验。</li><li><strong>C｜NIST SP 800-193 之外的固件/存储可靠性公开资料与故障注入综述（以官方或出版方发布为准）</strong>：固件更新、A/B 分区、回滚与故障注入的通用工程方法；本文未引用具体论文题名或实验数据。</li><li><strong>D｜本文状态模型与工程经验</strong>：A/B 槽 24 字节记录、6 个写入步骤、7 个注入点、2/7 数据损坏、位翻转结果与“每天 1/10/100 次更新”的年度概率均为构造算例，用于演示方法；不代表任何真实产品、flash 器件或现场失效率。实际验证以项目样机试验、故障注入记录、失效分析报告与安全评审为准。</li></ul><p>以上来源检索与核对截至 2026-12；标准版本、器件行为、固件更新框架与安全要求都会更新，实际设计、故障注入试验与认证请以官方最新文档、目标硬件实测与适用标准的最新发布为准。</p>`,37)])])}const C=o(d,[["render",r]]);export{u as __pageData,C as default};
