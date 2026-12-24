import{_ as o,o as e,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"产线刷写与测试工装 Demo：状态机、日志与异常恢复","description":"用一个可运行的 Python 工位 Demo，串起扫码、夹具确认、分帧刷写、CRC 校验、功能测试与 MES 上报，演示断电断点续测、NACK 重试、重复上料拦截与失败追溯，并给出状态机、日志字段和破坏性测试清单。","frontmatter":{"title":"产线刷写与测试工装 Demo：状态机、日志与异常恢复","description":"用一个可运行的 Python 工位 Demo，串起扫码、夹具确认、分帧刷写、CRC 校验、功能测试与 MES 上报，演示断电断点续测、NACK 重试、重复上料拦截与失败追溯，并给出状态机、日志字段和破坏性测试清单。","outline":[2,3]},"headers":[],"relativePath":"host/05-engineering/production-tooling-demo.md","filePath":"host/05-engineering/production-tooling-demo.md","lastUpdated":1798101588000}'),u={name:"host/05-engineering/production-tooling-demo.md"};function a(r,t,s,c,q,l){return e(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">上位机 · 05 工程化、测试与交付</div><h1>产线刷写与测试工装 Demo：状态机、日志与异常恢复</h1><p class="doc-lead">产线工装最怕的不是报警，而是静默地少做一步：板子没刷完、校验没跑、测试没测，日志却写着 PASS。工位软件本质上是一台有持久状态、可恢复的事务机：每个检查点都要有设备确认或可复核的证据，断电后能从检查点续测，重复上料不重刷，失败也能追溯到料、夹具、固件与操作员。本文用一个可运行的 Python 工位 Demo 串起整套流程，并给出失效边界与破坏性测试清单。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-ENG-DEMO</span><span class="chip">维度：05 · 产线工装与追溯</span><span class="chip tone-brand">基线：Windows 工位 · Python 3.12 · 串口 Bootloader/MES 接口</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-一次断电-工位把-刷一半-的板子送进了包装" tabindex="-1">工程现场：一次断电，工位把“刷一半”的板子送进了包装 <a class="header-anchor" href="#工程现场-一次断电-工位把-刷一半-的板子送进了包装" aria-label="Permalink to &quot;工程现场：一次断电，工位把“刷一半”的板子送进了包装&quot;">​</a></h2><p>一条电池保护板（BMS，Battery Management System）产线在试产阶段，工位节拍约 8 秒，日产能约 1,500 块。上位机工位软件是 Python 写的：扫码、读夹具、通过串口给 Bootloader 分块刷写固件、读回 CRC（Cyclic Redundancy Check，循环冗余校验）、跑功能测试、最后把结果上报 MES（Manufacturing Execution System，制造执行系统）。试产第一天下午工位断电，重启后操作员把半成品放回夹具续测，界面显示“续测通过”。三天后质量团队抽检，发现其中一箱板子的固件版本与工单不符，个别板子甚至无法启动。</p><p>复盘时日志看起来“很完整”：有 <code>flash</code> 步骤，有 <code>verify</code> 步骤，也有 MES 的 PASS 记录。问题藏在写入顺序里：固件刷写到一半断电，而“刷写完成”这条日志在等待最后一个 ACK（确认应答）之前就写了；恢复逻辑看到 <code>flash</code> 已存在，就把刷写与校验都跳过，只跑了功能测试；测试项只检查供电电压与静态电流，没有读固件版本，也没有读回 CRC，于是半块板子顺利通过了工位。根因不是某个函数写错，而是把“我发出过命令”当成了“设备已经确认”，把日志里的步骤名当成了可恢复的检查点。</p><p>这个事故说明：产线工装不是“扫码—刷写—测试”三段脚本的堆叠，而是一台需要对“什么算完成”给出证据的状态机。下面先定义状态与检查点，再给出协议帧、日志字段与可运行 Demo；所有恢复与重试逻辑都围绕一条原则展开：只有设备确认并且已经落盘的事实，才允许作为下一步的起点。</p><h2 id="直觉模型-工位是-带日志的事务状态机" tabindex="-1">直觉模型：工位是“带日志的事务状态机” <a class="header-anchor" href="#直觉模型-工位是-带日志的事务状态机" aria-label="Permalink to &quot;直觉模型：工位是“带日志的事务状态机”&quot;">​</a></h2><p>把一块板子的工位流程想成一次数据库事务：扫码是开启事务，夹具确认、刷写、校验、测试是若干操作，MES 上报是提交。事务的关键不是“尽量把每一步都做完”，而是“任何时刻断电，重启后都能判断哪些动作已经真实发生、哪些需要重做”。状态机提供合法路径，日志提供持久证据，重试策略决定遇到瞬态故障时停在原地还是转人工。</p><p>工位状态机有八个主状态：<code>IDLE</code>（等待扫码）、<code>SCANNED</code>（条码有效且未被占用）、<code>FIXTURE</code>（夹具与工位匹配）、<code>FLASH</code>（分块刷写）、<code>VERIFY</code>（读回 CRC 与版本）、<code>TEST</code>（功能测试）、<code>UPLOAD</code>（上报 MES）、<code>CLOSED</code>（结果落盘、不可再改）。失败不一定是“回到 IDLE”：瞬态故障可以重试，重试耗尽进入 <code>FAIL</code> 并上报；MES 暂时不可用进入 <code>HOLD</code>，本地保留结果，恢复后补传；操作员可以执行“返修”把板子转入新的工单，但必须生成新的工单号与幂等键，不能复用原条码的 PASS 记录。</p><p>三条不变量比状态图本身更重要。第一，一个工位同一时刻只能有一块“打开”的板子；操作员扫下一块之前，上一块必须进入 <code>CLOSED</code>、<code>FAIL</code> 或 <code>HOLD</code>。第二，检查点只能由“设备确认 + 已持久化”的事实构成，超时、NACK、发送成功都不算。第三，续测时必须重新验证与安全相关的条件：固件哈希、设备当前 CRC、夹具编号、条码与工单；不能因为日志里写着 <code>flash</code> 就直接跳到测试。把这三条写进代码，比把状态图贴在墙上有效。</p><div class="table-wrap"><table class="data"><caption>表 1 · 工位状态、持久事件与失败出口（条件：单工位单板作业，日志落在本机持久存储；<code>FAIL</code>/<code>HOLD</code> 之后必须由操作员或 MES 显式关闭）</caption><thead><tr><th>状态</th><th>进入条件</th><th>成功时落盘的事件</th><th>成功去向</th><th>失败或超时出口</th></tr></thead><tbody><tr><td><code>IDLE</code></td><td>上电完成，无未关闭板子</td><td>无</td><td>扫码进入 <code>SCANNED</code></td><td>重复扫码直接返回原结果</td></tr><tr><td><code>SCANNED</code></td><td>条码格式合法且未关闭</td><td><code>identify</code></td><td><code>FIXTURE</code></td><td>条码非法 → 拒绝，不建日志</td></tr><tr><td><code>FIXTURE</code></td><td>夹具在位，型号与工单一致</td><td><code>fixture</code>（夹具编号）</td><td><code>FLASH</code></td><td>夹具不匹配 → 转人工，不进入刷写</td></tr><tr><td><code>FLASH</code></td><td>固件白名单通过，进入 Bootloader</td><td>每个块一条 <code>flash_ack</code>；全部确认后 <code>flash</code></td><td><code>VERIFY</code></td><td>NACK（否定应答）重试耗尽 → <code>FAIL</code>；断电留在原地</td></tr><tr><td><code>VERIFY</code></td><td>读回 CRC、版本与长度</td><td><code>verify</code>（CRC 与版本）</td><td><code>TEST</code></td><td>CRC 不符 → <code>FAIL</code>，不允许测试</td></tr><tr><td><code>TEST</code></td><td>按工单选测试项</td><td><code>test</code>（每项结果与原始值）</td><td><code>UPLOAD</code></td><td>任一项超限 → <code>FAIL</code>，仍上报 MES</td></tr><tr><td><code>UPLOAD</code></td><td>结果完整，生成幂等键</td><td><code>upload</code>（MES 回执）</td><td><code>CLOSED</code></td><td>503/超时 → 重试；耗尽 → <code>HOLD</code> 并补传</td></tr><tr><td><code>CLOSED</code></td><td>结果已持久化</td><td><code>closed</code>（PASS/FAIL/HOLD）</td><td>等待下一块</td><td>再扫码返回 <code>ALREADY_CLOSED</code></td></tr></tbody></table></div><h2 id="日志与追溯-只把-ack-之后的事实当检查点" tabindex="-1">日志与追溯：只把 ACK 之后的事实当检查点 <a class="header-anchor" href="#日志与追溯-只把-ack-之后的事实当检查点" aria-label="Permalink to &quot;日志与追溯：只把 ACK 之后的事实当检查点&quot;">​</a></h2><p>Demo 的持久化格式是每块板一个 JSON（JavaScript Object Notation）Lines 文件：一行一个事件，事件名在前，字段随事件变化。选择 JSONL 是因为它易于追加、易于人工排查、也容易被下游分析脚本读取；代价是跨行没有事务。生产实现可以用 SQLite 的 WAL（Write-Ahead Logging，预写日志）模式，或者 append 加 <code>fsync</code> 的 JSONL；无论哪种，都要能容忍断电造成的最后一行半截。Demo 为了可读性每次重写整个文件，这一点在末尾边界里会单独说明。</p><pre><code>
{&quot;event&quot;: &quot;step&quot;, &quot;step&quot;: &quot;identify&quot;, &quot;barcode&quot;: &quot;BMS-20261224-0002&quot;}
{&quot;event&quot;: &quot;step&quot;, &quot;step&quot;: &quot;fixture&quot;, &quot;fixture&quot;: &quot;FIX-07&quot;}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 0, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 1, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 2, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 3, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 4, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 5, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 6, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 7, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 8, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 9, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 10, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 11, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 12, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 13, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 14, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;flash_ack&quot;, &quot;seq&quot;: 15, &quot;frame_bytes&quot;: 74}
{&quot;event&quot;: &quot;step&quot;, &quot;step&quot;: &quot;flash&quot;}
{&quot;event&quot;: &quot;step&quot;, &quot;step&quot;: &quot;verify&quot;, &quot;crc&quot;: &quot;848473f0&quot;}
</code></pre><p>从日志能直接读出恢复决策需要的最小事实：哪些块已经被设备 ACK、夹具是哪一台、校验得到的 CRC 是多少、是否已经关闭。注意事件顺序：<code>flash_ack</code> 只有在收到设备 ACK 后才追加；<code>step=flash</code> 写在整个循环之后；<code>verify</code> 在 <code>flash</code> 之后单独执行；<code>closed</code> 最后写。恢复逻辑因此可以不用猜：“已 ACK 的块”从日志里读，“还缺哪些块”按序号补；校验永远重新做，除非日志里存在与当前固件哈希匹配的 <code>verify</code>，并且设备读回与之一致。</p><p>真实系统里，主机日志只记录了“主机收到了 ACK”，并不等于设备 Flash 里的内容一定正确：设备可能在掉电时把最后一个扇区写坏，也可能被换板。因此生产实现要加一步“设备侧事实”的读取：Bootloader 返回已接收的最大连续序号、读回固件 CRC、读回版本字符串；这些值与主机日志不一致时，以设备读回为准并重新刷写。Demo 的 <code>BootloaderSim</code> 用日志里的 ACK 序号重建已写入内容，是为了把关注点放在“检查点顺序”上；不要把这种简化当成设备事实。</p><div class="table-wrap"><table class="data"><caption>表 2 · 工位追溯字段与写入时机（条件：每条记录为单块板、单工位的一次作业；时间戳统一用 UTC，即协调世界时，界面按本地时区显示）</caption><thead><tr><th>字段</th><th>示例</th><th>写入时机</th><th>用途与要求</th></tr></thead><tbody><tr><td>条码 <code>barcode</code></td><td><code>BMS-20261224-0002</code></td><td>扫码确认后立即写</td><td>唯一键；格式含日期与序号，量产时建议加校验位防误扫</td></tr><tr><td>工单/料号 <code>wo</code></td><td><code>WO-261224-03</code></td><td>扫码或 MES 下发时</td><td>绑定固件版本与测试项，防止不同料号混用</td></tr><tr><td>工位与夹具</td><td><code>ST-07</code> / <code>FIX-07</code></td><td><code>fixture</code> 事件</td><td>定位夹具、工位与操作员；换夹具有记录</td></tr><tr><td>固件身份</td><td><code>v1.4.2</code> / SHA-256 前 16 位</td><td>进入刷写前</td><td>与白名单比对；保证刷的是批准版本</td></tr><tr><td>块序号与帧长</td><td><code>seq=7, frame_bytes=74</code></td><td>每次收到 ACK 后</td><td>支持断点续测；异常时可定位到未确认块</td></tr><tr><td>校验结果</td><td><code>crc=848473f0</code> 与版本读回</td><td><code>verify</code> 事件</td><td>与目标 CRC 和设备读回三方一致才继续</td></tr><tr><td>测试原始值</td><td><code>voltage=12.006</code></td><td>每个测试项结束</td><td>保留原始值而非只存 PASS/FAIL，支持复判</td></tr><tr><td>MES 回执与幂等键</td><td><code>MES-0002</code>、<code>idem=…</code></td><td><code>upload</code> 事件</td><td>重复上报不产生第二条记录；对账依据</td></tr></tbody></table></div><h2 id="刷写协议与数据-帧、crc-与固件白名单" tabindex="-1">刷写协议与数据：帧、CRC 与固件白名单 <a class="header-anchor" href="#刷写协议与数据-帧、crc-与固件白名单" aria-label="Permalink to &quot;刷写协议与数据：帧、CRC 与固件白名单&quot;">​</a></h2><p>Demo 使用一种类似 STM32 串口 Bootloader 的简化协议：帧头 <code>0xAA 0x55</code>、命令、序号、两字节长度、64 字节负载与四字节 CRC32。选择 64 字节负载是为了让“断电点”与“重试点”落在可观察的块边界上；真实固件通常按 Flash 页大小或协议最大包长分块，块大小要与擦除粒度、RAM 缓冲和重传代价一起定。长度字段、序号与 CRC 都使用大端，是为了在抓包与日志里直接按字节核对。</p><pre><code>
偏移   长度    字段      说明
0      2       MAGIC     0xAA 0x55，帧头
2      1       CMD       0x10=写数据块，0x11=读回校验，0x12=重启
3      1       SEQ       块序号 0..15；同一固件版本内单调递增
4      2       LEN       负载长度，大端；本 Demo 固定 64 字节
6      LEN     PAYLOAD   固件数据块
6+LEN  4       CRC32     覆盖 CMD..PAYLOAD，大端；zlib.crc32 计算

首帧（74 字节）：
aa 55 10 00 00 40 42 4d 53 2d 46 57 2d 31 2e 34 ... &lt;CRC32&gt;
</code></pre><p>CRC32 在这里只负责发现传输或存储过程中的偶发位错误，不是安全机制：攻击者可以改数据后重算 CRC，因此固件完整性与来源仍要由发布侧的签名或哈希白名单保证。工位在开始刷写前应先验证“固件文件 SHA-256 在工单允许列表内”，再把该哈希写入日志；如果固件文件在刷写过程中被替换，后续 CRC 也可能仍然正确，所以要么先复制到只读暂存目录，要么在刷写结束时再算一次哈希并比对。</p><p>序号从 0 开始单调递增，每块一个 ACK。超时与 NACK 的处理属于传输层：同一块最多重试三次，重试仍失败就停止并记录未完成的块号；不能跳过、不能“下次再补”。当一块的 ACK 丢失但设备其实已经写入时，重发同一块必须幂等：Bootloader 按序号覆盖同一区域，或先查询已接收的最大连续序号再决定从哪块继续。Demo 的模拟器用 <code>seq * CHUNK == len(staged)</code> 断言来防止乱序；真实协议要允许重复写同一块，否则“ACK 丢了”会变成永久失败。</p><h2 id="可运行-demo-可恢复的刷写与测试工位" tabindex="-1">可运行 Demo：可恢复的刷写与测试工位 <a class="header-anchor" href="#可运行-demo-可恢复的刷写与测试工位" aria-label="Permalink to &quot;可运行 Demo：可恢复的刷写与测试工位&quot;">​</a></h2><p>下面脚本只依赖 Python 标准库，包含四个角色：<code>BootloaderSim</code>（模拟设备：接收块、注入 NACK、注入断电、计算 CRC）、<code>Journal</code>（每板一个 JSONL 日志）、<code>MesClient</code>（带幂等键的上报模拟）和 <code>run_unit</code>（工位编排）。固件是 16 块、每块 64 字节的确定性数据，条码格式为 <code>BMS-20261224-NNNN</code>。运行命令为 <code>python station_demo.py</code>，脚本会在同目录的 <code>journal/</code> 下写日志；本文运行前已清空该目录。</p><pre><code>
import hashlib
import json
import re
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent / &quot;journal&quot;
MAGIC = b&quot;\\xAA\\x55&quot;
CHUNK = 64
IMAGE = (b&quot;BMS-FW-1.4.2-&quot; * 80)[: 16 * CHUNK]
IMAGE_SHA = hashlib.sha256(IMAGE).hexdigest()
TARGET_CRC = zlib.crc32(IMAGE) &amp; 0xFFFFFFFF
BARCODE_RE = re.compile(r&quot;^BMS-20261224-\\d{4}$&quot;)


class Nack(Exception):
    pass


class PowerLoss(Exception):
    pass


class MesUnavailable(Exception):
    pass


def encode_frame(seq, chunk):
    body = bytes([0x10, seq]) + len(chunk).to_bytes(2, &quot;big&quot;) + chunk
    crc = zlib.crc32(body) &amp; 0xFFFFFFFF
    return MAGIC + body + crc.to_bytes(4, &quot;big&quot;)


def decode_frame(frame):
    if frame[:2] != MAGIC:
        raise ValueError(&quot;bad magic&quot;)
    body, crc = frame[2:-4], int.from_bytes(frame[-4:], &quot;big&quot;)
    if zlib.crc32(body) &amp; 0xFFFFFFFF != crc:
        raise ValueError(&quot;bad crc&quot;)
    return body[1], body[2:4], body[4:]


class BootloaderSim:
    def __init__(self, acked=(), nack_seqs=(), power_loss_at=None):
        self.staged = bytearray()
        self.image = IMAGE
        self.nacked = set()
        self.nack_seqs = set(nack_seqs)
        self.power_loss_at = power_loss_at
        for seq in sorted(acked):
            self.staged += IMAGE[seq * CHUNK : (seq + 1) * CHUNK]

    def write(self, seq, chunk):
        if seq == self.power_loss_at:
            raise PowerLoss(f&quot;power lost before ack seq={seq}&quot;)
        if seq in self.nack_seqs and seq not in self.nacked:
            self.nacked.add(seq)
            raise Nack(f&quot;nack seq={seq}&quot;)
        assert seq * CHUNK == len(self.staged), &quot;out-of-order write&quot;
        self.staged += chunk
        return seq

    def crc(self):
        return zlib.crc32(self.staged) &amp; 0xFFFFFFFF


class Journal:
    def __init__(self, barcode):
        self.path = ROOT / f&quot;{barcode}.jsonl&quot;
        ROOT.mkdir(parents=True, exist_ok=True)
        self.events = []
        if self.path.exists():
            self.events = [json.loads(line) for line in self.path.read_text(&quot;utf-8&quot;).splitlines() if line]

    def append(self, event, **detail):
        self.events.append({&quot;event&quot;: event, **detail})
        self.path.write_text(&quot;&quot;.join(json.dumps(e, ensure_ascii=False) + &quot;\\n&quot; for e in self.events), &quot;utf-8&quot;)

    def find(self, event, **match):
        return [e for e in self.events if e[&quot;event&quot;] == event and all(e.get(k) == v for k, v in match.items())]


class MesClient:
    def __init__(self):
        self.records = {}
        self.calls = 0
        self.fail_once = set()

    def upload(self, barcode, result, idem_key, fail_first=False):
        self.calls += 1
        if fail_first and idem_key not in self.fail_once:
            self.fail_once.add(idem_key)
            raise MesUnavailable(&quot;HTTP 503&quot;)
        if idem_key in self.records:
            return {&quot;receipt&quot;: self.records[idem_key], &quot;duplicate&quot;: True}
        receipt = f&quot;MES-{len(self.records) + 1:04d}&quot;
        self.records[idem_key] = receipt
        return {&quot;receipt&quot;: receipt, &quot;duplicate&quot;: False}


def run_unit(barcode, faults=None, notes=None):
    faults, notes = faults or {}, notes if notes is not None else []
    if not BARCODE_RE.match(barcode):
        return {&quot;result&quot;: &quot;REJECT&quot;, &quot;code&quot;: &quot;BAD_BARCODE&quot;}
    journal = Journal(barcode)
    closed = journal.find(&quot;closed&quot;)
    if closed:
        return {&quot;result&quot;: &quot;ALREADY_CLOSED&quot;, &quot;code&quot;: closed[0][&quot;result&quot;], &quot;journal&quot;: journal}

    done = {e[&quot;step&quot;] for e in journal.find(&quot;step&quot;)}
    if &quot;identify&quot; not in done:
        journal.append(&quot;step&quot;, step=&quot;identify&quot;, barcode=barcode)

    if &quot;fixture&quot; not in done:
        journal.append(&quot;step&quot;, step=&quot;fixture&quot;, fixture=&quot;FIX-07&quot;)
    else:
        notes.append(&quot;resume: fixture skipped&quot;)

    acked = {e[&quot;seq&quot;] for e in journal.find(&quot;flash_ack&quot;)}
    boot = BootloaderSim(
        acked=acked,
        nack_seqs={2} if faults.get(&quot;nack&quot;) else set(),
        power_loss_at=faults.get(&quot;power_loss_at&quot;),
    )
    for seq in range(16):
        if seq in acked:
            continue
        chunk = IMAGE[seq * CHUNK : (seq + 1) * CHUNK]
        frame = encode_frame(seq, chunk)
        assert decode_frame(frame)[0] == seq
        for attempt in range(1, 4):
            try:
                boot.write(seq, chunk)
                break
            except PowerLoss as exc:
                notes.append(str(exc))
                return {&quot;result&quot;: &quot;POWER_LOSS&quot;, &quot;code&quot;: &quot;POWER_LOSS&quot;, &quot;journal&quot;: journal, &quot;acked&quot;: len(acked)}
            except Nack:
                notes.append(f&quot;flash NACK seq={seq} -&gt; retry {attempt}/3&quot;)
                if attempt == 3:
                    journal.append(&quot;closed&quot;, result=&quot;FAIL&quot;, code=&quot;FLASH_NACK&quot;)
                    return {&quot;result&quot;: &quot;FAIL&quot;, &quot;code&quot;: &quot;FLASH_NACK&quot;, &quot;journal&quot;: journal}
        journal.append(&quot;flash_ack&quot;, seq=seq, frame_bytes=len(frame))
    if &quot;flash&quot; not in done:
        journal.append(&quot;step&quot;, step=&quot;flash&quot;)

    if &quot;verify&quot; not in done:
        if boot.crc() != TARGET_CRC:
            journal.append(&quot;closed&quot;, result=&quot;FAIL&quot;, code=&quot;VERIFY_CRC&quot;)
            return {&quot;result&quot;: &quot;FAIL&quot;, &quot;code&quot;: &quot;VERIFY_CRC&quot;, &quot;journal&quot;: journal}
        journal.append(&quot;step&quot;, step=&quot;verify&quot;, crc=f&quot;{boot.crc():08x}&quot;)

    if &quot;test&quot; not in done:
        voltage = faults.get(&quot;voltage&quot;, 12.006)
        ok = 11.8 &lt;= voltage &lt;= 12.6
        journal.append(&quot;step&quot;, step=&quot;test&quot;, voltage=round(voltage, 3), ok=ok)
        if not ok:
            result = {&quot;result&quot;: &quot;FAIL&quot;, &quot;code&quot;: &quot;TEST_VOLTAGE_LOW&quot;, &quot;voltage&quot;: voltage}
    result = locals().get(&quot;result&quot;, {&quot;result&quot;: &quot;PASS&quot;})

    if &quot;upload&quot; not in done:
        idem = hashlib.sha256(f&quot;{barcode}:{IMAGE_SHA}&quot;.encode()).hexdigest()[:16]
        for attempt in range(1, 4):
            try:
                reply = MES.upload(barcode, result[&quot;result&quot;], idem, fail_first=faults.get(&quot;mes_503&quot;, False))
                break
            except MesUnavailable:
                notes.append(f&quot;MES 503 -&gt; retry {attempt}/3&quot;)
                if attempt == 3:
                    journal.append(&quot;closed&quot;, result=&quot;HOLD&quot;, code=&quot;MES_UNAVAILABLE&quot;)
                    return {&quot;result&quot;: &quot;HOLD&quot;, &quot;code&quot;: &quot;MES_UNAVAILABLE&quot;, &quot;journal&quot;: journal}
        journal.append(&quot;step&quot;, step=&quot;upload&quot;, receipt=reply[&quot;receipt&quot;], duplicate=reply[&quot;duplicate&quot;])

    journal.append(&quot;closed&quot;, result=result[&quot;result&quot;], code=result.get(&quot;code&quot;, &quot;OK&quot;))
    result.update({&quot;journal&quot;: journal, &quot;acked&quot;: len(acked)})
    return result


MES = MesClient()
if ROOT.exists():
    for old in ROOT.glob(&quot;*.jsonl&quot;):
        old.unlink()

# Unit 1: transient NACK and MES 503, each retried once
notes1 = []
r1 = run_unit(&quot;BMS-20261224-0001&quot;, {&quot;mes_503&quot;: True, &quot;nack&quot;: True}, notes1)
j1 = r1[&quot;journal&quot;]
print(&quot;== Unit 1: normal part + transient faults ==&quot;)
print(&quot;frame0 =&quot;, encode_frame(0, IMAGE[:CHUNK])[:16].hex(), f&quot;... len={len(encode_frame(0, IMAGE[:CHUNK]))}B&quot;)
print(&quot;notes  =&quot;, &quot;; &quot;.join(notes1))
print(&quot;steps  =&quot;, &quot; &gt; &quot;.join(e[&quot;step&quot;] for e in j1.events if e[&quot;event&quot;] == &quot;step&quot;))
u1 = j1.find(&quot;step&quot;, step=&quot;upload&quot;)[0]
print(f&quot;result = {r1[&#39;result&#39;]}  journal_events={len(j1.events)}  mes={u1[&#39;receipt&#39;]} duplicate={u1[&#39;duplicate&#39;]}&quot;)

# Unit 2: power loss mid-flash, resume from journal
notes2 = []
r2a = run_unit(&quot;BMS-20261224-0002&quot;, {&quot;power_loss_at&quot;: 7}, notes2)
acked_after_loss = len(r2a[&quot;journal&quot;].find(&quot;flash_ack&quot;))
print(&quot;== Unit 2: resume after power loss ==&quot;)
print(f&quot;run1   = {r2a[&#39;result&#39;]}  acked_before_power_loss={acked_after_loss}  closed={len(r2a[&#39;journal&#39;].find(&#39;closed&#39;))}&quot;)
r2b = run_unit(&quot;BMS-20261224-0002&quot;, {}, notes2)
u2 = r2b[&quot;journal&quot;].find(&quot;step&quot;, step=&quot;upload&quot;)[0]
print(&quot;run2   =&quot;, r2b[&quot;result&quot;], &quot;|&quot;, &quot;; &quot;.join(notes2))
print(f&quot;         flash_ack_total={len(r2b[&#39;journal&#39;].find(&#39;flash_ack&#39;))}  mes={u2[&#39;receipt&#39;]}  duplicate={u2[&#39;duplicate&#39;]}&quot;)

# Unit 3: functional test out of range -&gt; FAIL, still reported
r3 = run_unit(&quot;BMS-20261224-0003&quot;, {&quot;voltage&quot;: 11.42})
u3 = r3[&quot;journal&quot;].find(&quot;step&quot;, step=&quot;test&quot;)[0]
print(&quot;== Unit 3: functional test failure ==&quot;)
print(f&quot;result = {r3[&#39;result&#39;]}  code={r3.get(&#39;code&#39;)}  voltage={u3[&#39;voltage&#39;]}V  range=11.8..12.6V&quot;)

# Duplicate scan: closed barcode must not reflash or re-upload
r1b = run_unit(&quot;BMS-20261224-0001&quot;, {}, [])
print(&quot;== Duplicate scan ==&quot;)
print(f&quot;rescan = {r1b[&#39;result&#39;]}  code={r1b[&#39;code&#39;]}  MES_records={len(MES.records)}&quot;)
</code></pre><p>本机实际运行输出（Python 3.12.14，Windows x64，2026-12-24）如下。单元 1 同时注入一次块 2 的 NACK 与一次 MES 503，重试后 PASS，日志 23 条，MES 回执 MES-0001；单元 2 第一次运行在序号 7 的 ACK 前断电，日志有 7 条 <code>flash_ack</code>、没有 <code>closed</code>，第二次运行跳过夹具与 0..6 块，只补写 9 块，最终 PASS，MES 回执 MES-0002；单元 3 的测试电压 11.42 V 低于下限 11.8 V，判 FAIL 且仍上报 MES；重复扫描已关闭的单元 1 返回 <code>ALREADY_CLOSED</code>，MES 记录数保持 3 条，没有重复写入。</p><pre><code>
== Unit 1: normal part + transient faults ==
frame0 = aa5510000040424d532d46572d312e34 ... len=74B
notes  = flash NACK seq=2 -&gt; retry 1/3; MES 503 -&gt; retry 1/3
steps  = identify &gt; fixture &gt; flash &gt; verify &gt; test &gt; upload
result = PASS  journal_events=23  mes=MES-0001 duplicate=False
== Unit 2: resume after power loss ==
run1   = POWER_LOSS  acked_before_power_loss=7  closed=0
run2   = PASS | power lost before ack seq=7; resume: fixture skipped
         flash_ack_total=16  mes=MES-0002  duplicate=False
== Unit 3: functional test failure ==
result = FAIL  code=TEST_VOLTAGE_LOW  voltage=11.42V  range=11.8..12.6V
== Duplicate scan ==
rescan = ALREADY_CLOSED  code=PASS  MES_records=3
</code></pre><p>验证这个 Demo 时，建议按下面顺序做几组改动并观察日志，而不是只看最后一行 PASS。第一，把 <code>power_loss_at</code> 依次设为 0、7、15，确认每种断电点重启后补写的块号与 ACK 总数都是 16，且 <code>verify</code> 仍执行。第二，把 <code>nack</code> 注入改成连续三次 NACK，确认工位进入 <code>FAIL/FLASH_NACK</code> 且不再继续测试。第三，把测试电压改为 12.8 V，确认与 11.42 V 一样进入 FAIL，并且 MES 收到的是失败结果而不是被过滤掉。第四，手动截断日志最后一行再运行，确认恢复逻辑对半行有容错（Demo 没有实现半行容错，这一点应作为生产化的必改项）。</p><p>Demo 的边界要明确：没有真实串口与真实 Bootloader，没有真实 MES 网络，没有 fsync 与并发锁，也没有测试项的完整配置。它验证的是状态推进顺序、检查点语义、重试与幂等骨架；其中的 <code>time.sleep</code> 与等待都被省略，真实工位要按设备响应时间与节拍补上超时、退避与总预算。把 Demo 的“模拟通过”当成“产线可用”会复制本文开头的事故。</p><h2 id="断点续测、重试与幂等-哪些能自动恢复" tabindex="-1">断点续测、重试与幂等：哪些能自动恢复 <a class="header-anchor" href="#断点续测、重试与幂等-哪些能自动恢复" aria-label="Permalink to &quot;断点续测、重试与幂等：哪些能自动恢复&quot;">​</a></h2><p>恢复策略的关键是给每类异常指定“是否可重试、重试上限、检查点是什么、什么时候转人工”。NACK 与 ACK 超时是传输层瞬态故障，重试三次通常足够；重试仍失败说明链路、设备或固件有问题，应停在 <code>FAIL</code> 并让操作员检查。断电不是“错误结果”，它没有关闭记录，恢复时按 <code>flash_ack</code> 续测，并且要重新验证。MES 503 或超时是外部服务瞬态故障，重试后仍失败时进入 <code>HOLD</code>：本地产线与测试结果已经完成，不能因为 MES 不可用就把板子判成 FAIL 或让操作员反复重测。</p><p>幂等键要由“这次工单 + 这块板 + 这次作业”确定。Demo 用 <code>sha256(barcode + image_sha256)</code> 的前 16 位作为键；它保证同一块板、同一固件重复调用 MES 不会生成第二条记录。返修场景不能复用这个键：返修后的测试结果可能与上次不同，必须生成新的工单号或尝试序号，把新结果作为新记录提交，同时保留指向原记录的关系。设备读到旧版本时，版本号与哈希也要进入幂等键或校验条件，避免“返修重刷后仍然命中旧 PASS”。</p><div class="table-wrap"><table class="data"><caption>表 3 · 异常分类与恢复策略（条件：工位保留本地日志与结果；MES 具备按幂等键去重能力；重试次数与退避时间需按节拍调整）</caption><thead><tr><th>异常</th><th>检测信号</th><th>自动动作</th><th>检查点</th><th>何时转人工</th></tr></thead><tbody><tr><td>块写入 NACK / ACK 超时</td><td>设备回 NACK，或帧超时</td><td>同一块重试，最多 3 次</td><td>只有收到 ACK 才写 <code>flash_ack</code></td><td>3 次仍失败 → <code>FLASH_NACK</code>，停止测试</td></tr><tr><td>断电 / 进程被杀</td><td>重启后日志无 <code>closed</code></td><td>续测：跳过已确认块，重新校验</td><td>逐块 ACK + 设备读回</td><td>设备读回与日志不一致、夹具或工单变化时</td></tr><tr><td>固件 CRC 不符</td><td>读回 CRC 不等于目标 CRC</td><td>不允许测试；可整体重刷一次</td><td><code>verify</code> 事件</td><td>重刷仍不符 → 换板/查固件文件与存储</td></tr><tr><td>功能测试超限</td><td>电压/电流/通信等任一项超出工单限值</td><td>记录原始值，判 FAIL，继续上报</td><td>每项测试完成即写</td><td>直接 FAIL；返修走新工单</td></tr><tr><td>MES 503 / 超时</td><td>上报返回 5xx、超时或连接失败</td><td>退避重试 3 次；仍失败则 <code>HOLD</code> 并本地保留</td><td>记录完整结果与幂等键</td><td>超过等待窗口或连续多块 HOLD → 通知线长</td></tr><tr><td>重复扫码</td><td>条码对应日志已有 <code>closed</code></td><td>返回原结果，不重刷不重传</td><td>已有 <code>closed</code> 记录</td><td>操作员确认要返修 → 新工单 / 新条码流程</td></tr></tbody></table></div><p>重试要有总预算。单块三次重试、每块 200 ms 超时，最坏情况会让节拍多出约 1.8 秒；如果每块超时是 2 秒，最坏就会拖到 18 秒，后面的板子全部排队。把“单块超时 × 重试次数 × 块数”与整块板的总预算对比，超过预算就应转人工或让工位进入维护状态，而不是继续自动重试。MES 重试还需要退避与抖动，失败时进入 <code>HOLD</code> 并在后台补传；工位不能因为 MES 的频率限制而卡死。</p><h2 id="失效反例-先记-完成-再等-ack-断电让坏板漏检" tabindex="-1">失效反例：先记“完成”再等 ACK，断电让坏板漏检 <a class="header-anchor" href="#失效反例-先记-完成-再等-ack-断电让坏板漏检" aria-label="Permalink to &quot;失效反例：先记“完成”再等 ACK，断电让坏板漏检&quot;">​</a></h2><p><strong>现象</strong>：试产第一天下午工位断电，重启后操作员把半成品放回复测，界面显示通过并打印标签；三天后抽检发现固件版本与工单不符，部分板子无法启动。质量追溯显示这些板子的工位日志里有 <code>flash</code>、<code>verify</code>、<code>test</code> 与 MES PASS，但没有任何读回版本的记录。</p><p><strong>根因</strong>：固件刷写循环在发送完最后一块之前就追加了 <code>step=flash</code>，恢复逻辑把“存在 flash 步骤”当作“刷写完成”，进而跳过 <code>verify</code>；同时工位的功能测试没有覆盖版本与 CRC 读回，MES 也没有校验固件版本。表层原因是日志顺序错误，深层原因是检查点定义错误：发送过和 ACK 过没有被区分，主机日志和 Flash 内容也没有做一致性核对。</p><p><strong>验证</strong>：在实验台上把断电点设在最后一块 ACK 之前，确认重启后的日志出现 <code>flash_ack</code> 缺失但 <code>flash</code> 已写；再检查恢复代码是否进入 <code>verify</code>。用 Demo 复现时，把 <code>step=flash</code> 提前到循环之前，或者让恢复逻辑只根据步骤名跳过校验，就能看到测试阶段仍会运行并 PASS。最后对比设备读回的版本字符串与工单目标版本，确认故障板确实刷入了旧/不完整镜像。</p><p><strong>对策</strong>：把检查点粒度降到“块 ACK + 设备读回”；<code>flash</code> 与 <code>verify</code> 只在全部确认后写入；恢复时永远重新执行 CRC/版本校验，且校验必须用设备读回值；测试项增加版本白名单与 CRC 读回；MES 上报中携带固件版本与哈希，服务端做一致性校验；最后用“断电点矩阵”覆盖 0、中间块、最后一块与校验之后四个位置。修复后，同类断电无论发生在哪一步，重启都不会产生 PASS 记录，除非设备侧校验与测试都重新通过。</p><div class="callout key"><div class="callout-title">检查点准则</div><p>能被写进日志并用于恢复的，只能是“设备已经确认、主机已经落盘、并且可以复核”的事实。发送完成、超时未报错、界面显示成功都不算检查点。凡是恢复时会跳过的步骤，都要问一句：如果它在断电前其实没做完，最坏会发生什么？</p></div><h2 id="节拍、存储与上线前破坏性测试" tabindex="-1">节拍、存储与上线前破坏性测试 <a class="header-anchor" href="#节拍、存储与上线前破坏性测试" aria-label="Permalink to &quot;节拍、存储与上线前破坏性测试&quot;">​</a></h2><p>工位软件的运行预算要把最坏情况算进去，而不是只算顺利路径。下面是一个示例账本，假设扫描 80 ms、夹具读取 120 ms、擦除 250 ms、16 块写入各 18 ms（含 ACK 往返）、整片读回 60 ms、功能测试 900 ms、MES 上报 220 ms，加上界面与落盘 150 ms，顺利路径约 2.2 秒；按 8 秒节拍计算，利用率约 28%，余量用于重试、操作员取放与测试项波动。实际数字必须用本产线的设备实测定标，不能用这里的示例值做产能承诺。</p><div class="table-wrap"><table class="data"><caption>表 4 · 一个工位的节拍预算示例（条件：16 块固件、单块 64 字节、串口 115200 bit/s，功能测试 0.9 s；仅示意，需实测替换）</caption><thead><tr><th>阶段</th><th>示例耗时</th><th>波动与最坏情况</th><th>预算结论</th></tr></thead><tbody><tr><td>扫码与工单校验</td><td>80 ms</td><td>重扫 1 次 +80 ms</td><td>不超过 200 ms</td></tr><tr><td>夹具与型号确认</td><td>120 ms</td><td>夹具未就位需人工</td><td>失败不走自动重试</td></tr><tr><td>擦除 + 16 块写入</td><td>250 + 288 = 538 ms</td><td>每块 NACK 重试 3 次，单块超时 250 ms，最坏多出约 750 ms</td><td>刷写预算 1.3 s</td></tr><tr><td>读回校验 + 版本确认</td><td>60 ms</td><td>不一致需整体重刷一次</td><td>重刷计入异常预算，不挤占正常节拍</td></tr><tr><td>功能测试</td><td>900 ms</td><td>测试项增减、量测稳定时间</td><td>按工单配置，不允许跳过</td></tr><tr><td>MES 上报与落盘</td><td>370 ms</td><td>503 重试 3 次、退避后转 HOLD</td><td>HOLD 不阻塞下一块</td></tr></tbody></table></div><p>存储也要算账。按每天 1,500 块、每块约 30 条事件、每条 300 字节估算，日志约 13.5 MB/天；保留 180 天约 2.4 GB，加上 MES 补传队列与固件版本缓存，工位磁盘至少预留数 GB 余量。日志文件按天或按班次滚动，磁盘剩余空间低于阈值时在工位界面告警并停止接新单；不能让磁盘写满后还在继续生产却无法留痕。时间同步决定追溯的可信度：工位应使用 NTP（Network Time Protocol，网络时间协议）或产线统一时钟，记录 UTC 时间戳并在界面显示本地时间；掉电重启后先校时再开工。</p><p>上线前要做的不是“正常跑一遍”，而是破坏性测试。至少覆盖：在擦除后、每类块边界、最后一个 ACK 前、校验后、MES 上报后分别断电；让 Bootloader 返回 NACK、返回旧版本、返回错误 CRC；让 MES 返回 500、503、超时、重复回执；扫错条码、重复扫码、换夹具、换工单；把测试电压分别设在上下限两侧与边值；把磁盘写满、把系统时间往回调、把网络断开再恢复。每一项都要记录“工位停在哪、日志有什么、重启后是否自动恢复、是否可能漏测”。</p><h2 id="上线前破坏性测试清单" tabindex="-1">上线前破坏性测试清单 <a class="header-anchor" href="#上线前破坏性测试清单" aria-label="Permalink to &quot;上线前破坏性测试清单&quot;">​</a></h2><ol class="steps"><li><strong>断电点矩阵</strong>：擦除中、块 0、中间块、最后一块 ACK 前、校验后、MES 上报后各断电一次，确认不产生虚假 PASS。</li><li><strong>设备读回</strong>：恢复后读回的 CRC、版本、长度必须与目标一致；不一致时不得进入功能测试。</li><li><strong>重试耗尽</strong>：连续 NACK、连续超时、连续 MES 503 各跑一次，确认进入 <code>FAIL</code>/<code>HOLD</code> 并留下可读原因。</li><li><strong>幂等与返修</strong>：重复扫码、重复上报、返修重刷各跑一次，确认 MES 不产生重复记录且旧 PASS 不被复用。</li><li><strong>数据边界</strong>：条码非法、夹具不匹配、固件哈希不在白名单、barcode 日志半行截断，均按预期拒绝或恢复。</li><li><strong>存储与时钟</strong>：磁盘满、日志轮转、系统时间回拨、NTP 失联，确认告警可见且不丢关键证据。</li><li><strong>节拍最坏值</strong>：用超时与重试上限压测单板总耗时，确认不超过节拍与队列上限。</li><li><strong>权限与审计</strong>：操作员不能改固件白名单与测试限值；MES 凭据不落明文；关键参数变更留操作日志。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/05-engineering/testing.html">测试分层与 HIL</a>：把工位的测试项与替身放到分层测试体系中设计。</li><li><a href="/host/05-engineering/qt-installer-update.html">安装器、签名与自动更新</a>：固件与上位机发布侧的签名、清单与回滚。</li><li><a href="/host/06-python-mfc/system-integration.html">MES、SCADA 与系统集成</a>：补传、幂等与产线接口的更大背景。</li><li><a href="/host/05-engineering/index.html">工程化、测试与交付</a>：本页所在章节的阅读顺序。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>STMicroelectronics, <em>AN3155: USART protocol used in the STM32 bootloader</em>（原厂应用笔记，B）：串口 Bootloader 的指令、ACK/NACK 与块大小约定；本文协议帧为类比简化，不是 ST 协议实现。 <a href="https://www.st.com/resource/en/application_note/an3155-usart-protocol-used-in-the-stm32-bootloader-stmicroelectronics.pdf" target="_blank" rel="noopener">st.com</a></li><li>STMicroelectronics, <em>AN2606: STM32 microcontroller system memory boot mode</em>（原厂应用笔记，B）：系统存储区 Bootloader 的启动条件与支持的接口。 <a href="https://www.st.com/resource/en/application_note/an2606-stm32-microcontroller-system-memory-boot-mode-stmicroelectronics.pdf" target="_blank" rel="noopener">st.com</a></li><li>ISA, <em>ISA-95 / IEC 62264 Enterprise-Control System Integration</em> 系列标准（标准规范，A）：制造执行层与设备层之间的接口、活动模型与信息交换范围；具体条款以标准原文为准。</li><li>IATF, <em>IATF 16949:2016 Quality management system requirements</em>（标准规范，C）：汽车供应链的过程审核、可追溯性与不合格品控制要求；本文只借用“可追溯”与“不合格品隔离”的工程原则，不引用具体条款编号。</li><li>Python Software Foundation, <em>zlib — Compression compatible with gzip</em> 与 <em>json — JSON encoder and decoder</em> 文档（官方文档，A）：<code>zlib.crc32</code> 与 JSON 行的语义。 <a href="https://docs.python.org/3/library/zlib.html" target="_blank" rel="noopener">docs.python.org</a> · <a href="https://docs.python.org/3/library/json.html" target="_blank" rel="noopener">docs.python.org</a></li><li>IETF, <em>RFC 3339: Date and Time on the Internet: Timestamps</em>（标准规范，A）：追溯时间戳的格式与 UTC 表示。 <a href="https://www.rfc-editor.org/rfc/rfc3339" target="_blank" rel="noopener">rfc-editor.org</a></li><li>工程经验与本次可复算 Demo（D）：试产断电事故为匿名化项目复盘；节拍数字为构造示例，Demo 的 23 条事件、7 个已确认块、MES-0001/0002/0003、重复上料 MES 记录数 3 均为本机 2026-12-24 实际运行输出，不是产线实测或行业基准。</li></ol><p>截至 2026-12，上述规范与文档以各发布机构当前版本为准；设备 Bootloader 协议、MES 接口与测试限值必须以本产线的规格书、工单与设备手册为准，并以官方文档为准。本文的 Demo 是仿真与单元级验证，不构成真实产线的放行依据。</p>`,51)])])}const f=o(u,[["render",a]]);export{p as __pageData,f as default};
