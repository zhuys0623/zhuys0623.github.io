import{_ as e,o as a,c as l,a6 as r}from"./chunks/framework.CQJJZeXE.js";const f=JSON.parse('{"title":"时序数据压缩：Delta-of-Delta、XOR 与死区边界","description":"从 48 通道 50 Hz 逐点数据要留 90 天、磁盘却装不下来切入，讲清无损位级编码（时间戳 Delta-of-Delta、数值 XOR、前导/尾随零复用）与有损死区加心跳的误差边界，并给出可实跑的 Python 压缩与死区 Demo。","frontmatter":{"title":"时序数据压缩：Delta-of-Delta、XOR 与死区边界","description":"从 48 通道 50 Hz 逐点数据要留 90 天、磁盘却装不下来切入，讲清无损位级编码（时间戳 Delta-of-Delta、数值 XOR、前导/尾随零复用）与有损死区加心跳的误差边界，并给出可实跑的 Python 压缩与死区 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/04-data/time-series-compression.md","filePath":"host/04-data/time-series-compression.md","lastUpdated":1798321525000}'),o={name:"host/04-data/time-series-compression.md"};function s(n,t,i,d,p,c){return a(),l("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">HOST · 04 · 数据与持久化</div><h1>时序数据压缩：Delta-of-Delta、XOR 与死区边界</h1><p class="doc-lead">采集系统最容易做错的“省空间”有两类：一类是直接把采样点砍稀疏，事后连报警瞬间都还原不出；另一类是把死区当无损压缩，原始曲线被悄悄改写。真正的无损压缩应该让每一比特都能还原，死区则必须说清误差上界与心跳。本文以电池老化柜 48 通道、50 Hz、保留 90 天的存储账为背景，拆开 Gorilla 风格的时间戳 Delta-of-Delta 与数值 XOR 编码、前导零与尾随零复用，并用一个可运行的 Python Demo 验证 10 000 个点的精确往返和有损死区的误差。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-DATA-COMPRESS</span><span class="chip">维度：04 · 数据与持久化</span><span class="chip">对象：采集存储、历史归档、边缘网关</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>先分清无损与有损：</strong>无损压缩要求逐比特还原，适合归档与追溯；死区/降采样是有损的，误差上界、心跳与恢复语义必须写进设计，不能混在“原始数据”里。</li><li><strong>时序数据省在两个维度：</strong>时间戳大部分是等间隔的，Delta-of-Delta 让“零变化”只占 1 比特；数值变化缓慢时，前后两个 double 的 XOR 只有中间少数位不同，前导零与尾随零可复用。</li><li><strong>压缩率完全取决于数据：</strong>量化到 0.5°C 的温度与缓存计数器好压；白噪声、随机抖动、位模式频繁跳变的 double 不好压。必须拿真实数据测，并同时测解码 CPU。</li><li><strong>块是最小恢复单位：</strong>每块独立编码、带长度与校验，坏一块只丢一块；时间戳、版本、样本数写在块头；随机访问靠块索引，不是靠从头解码一整天的数据。</li></ul></div><h2 id="现场-要留-90-天逐点数据-磁盘先满了" tabindex="-1">现场：要留 90 天逐点数据，磁盘先满了 <a class="header-anchor" href="#现场-要留-90-天逐点数据-磁盘先满了" aria-label="Permalink to &quot;现场：要留 90 天逐点数据，磁盘先满了&quot;">​</a></h2><p>一台电池老化柜有 48 个温度/电压通道，按 50 Hz 采集，每个点存 8 字节时标加 8 字节 double 值。原始体积是 48 × 50 × 16 B = 38.4 kB/s，一天约 3.32 GB，90 天约 298 GB；工控机只有 256 GB 数据盘，还要留一半给数据库和 WAL。最初的方案是“存 7 天原始值，之后降到 1 Hz”，但质量部门要求事故复盘时能回看逐点曲线：一个持续 200 ms 的接触不良温升，1 Hz 采样可能完全看不到。另一个方案是接 960 GB 盘，采购周期长，旧机器也未必支持。</p><p>评估压缩时，团队先试了整块 gzip：原始数据按 1 分钟一块（约 230 万字节）压，实测体积约为原来的 18.8%，能省到约 56 GB / 90 天，但压缩与解压占 CPU，随机读某一秒要先解压整块；再试“只对慢变量开死区”，又担心把报警瞬间抹掉。于是把问题拆成两个独立决策：<strong>归档走无损位级压缩，实时上送与长期趋势可另开有损死区；两者各有自己的误差与审计口径</strong>。下面的算法与 Demo 就围绕这两个决策展开。</p><h2 id="两种压缩-无损编码与有损死区" tabindex="-1">两种压缩：无损编码与有损死区 <a class="header-anchor" href="#两种压缩-无损编码与有损死区" aria-label="Permalink to &quot;两种压缩：无损编码与有损死区&quot;">​</a></h2><p>无损压缩的目标是“解码后与输入逐比特一致”，适合原始归档、事故追溯、作为算法重放的输入。常见手段包括通用压缩（gzip、zstd、lz4）、列式压缩（把时标列与值列分开）、差分编码、游程编码、字典编码，以及 Gorilla 这类面向浮点时序的位级编码。它们不改数据，只改表示；代价是编码/解码 CPU、随机访问需要索引、坏块影响范围。有损压缩的目标是“用可控误差换点数或位数”，死区、降采样、拟合、量化都属于这一类；它能显著减少点数（Demo 中保留 2.3% 的点），但必须显式给出误差上界、心跳最大间隔与“报警在哪里判定”，不能把有损结果冒充原始数据。</p><div class="table-wrap"><table class="data"><caption>表 1 · 无损压缩与有损死区的边界（条件：工业采集归档；具体算法与压缩率须用现场数据实测）</caption><thead><tr><th>维度</th><th>无损位级压缩（Gorilla 等）</th><th>有损死区 + 心跳</th></tr></thead><tbody><tr><td>还原程度</td><td>逐比特一致，可取回原始 double 的位模式</td><td>按阈值与心跳保留点，其余用零阶保持重建</td></tr><tr><td>误差</td><td>0（编码无错时）</td><td>有上界，取决于阈值、数值分辨率与心跳</td></tr><tr><td>点数</td><td>不变</td><td>减少；平缓段可降到原始点数的百分之几</td></tr><tr><td>主要成本</td><td>编码/解码 CPU；块边界损失；随机访问索引</td><td>误差与趋势失真；报警判据可能被绕过</td></tr><tr><td>典型用途</td><td>原始归档、事故复盘、算法输入、审计</td><td>实时上送、趋势展示、带宽受限链路</td></tr><tr><td>不能替代</td><td>不能替代业务上“只存摘要”的决策；仍要留块校验与备份</td><td>不能替代原始归档；原始流上的报警判定不能被它取代</td></tr></tbody></table></div><h2 id="gorilla-风格编码-时间戳-delta-of-delta-与数值-xor" tabindex="-1">Gorilla 风格编码：时间戳 Delta-of-Delta 与数值 XOR <a class="header-anchor" href="#gorilla-风格编码-时间戳-delta-of-delta-与数值-xor" aria-label="Permalink to &quot;Gorilla 风格编码：时间戳 Delta-of-Delta 与数值 XOR&quot;">​</a></h2><p>先看时间戳。50 Hz 采样的时标大致是 20 ms 递增，秒级数据则是 1000 ms 左右；相邻间隔的差值（Delta）几乎恒定，于是再取一次差（Delta-of-Delta）大多是 0、±1 或很小的抖动。Gorilla 的做法是：首个时间戳存 64 位，第二个存 14 位 Delta，之后按 DoD 的大小用变长前缀编码——0 只写 1 位；[-63, 64] 写前缀 <code>10</code> 加 7 位；[-255, 256] 写 <code>110</code> 加 9 位；[-2047, 2048] 写 <code>1110</code> 加 12 位；更大则写 <code>1111</code> 加 32 位。规律越稳，这一列越接近“每个点不到 1 位”。如果时间戳来自不同采样率、乱序到达或频繁校时，DoD 会变大，压缩率随之下降；乱序数据应先按业务规则排序或分块，而不是硬压。</p><p>数值列用前后两个 IEEE 754 binary64 的异或。相同值异或为 0，只写 1 位；不为 0 时，XOR 的高位通常有大量前导零、低位也可能有尾随零，只保留中间的“有效位”。第一段使用“1 + 前导零个数（5 位）+ 有效长度减一（6 位）+ 有效位”，并把本次的前导/尾随零位置记下来；下一次如果新的前导零不少于上次、尾随零不少于上次，就只写控制位 <code>10</code> 加按旧窗口截出的有效位，复用上次的块位置。这个“复用窗口”是 Gorilla 在缓慢变化信号上省位的关键；如果信号每次跳变的位区间差别很大，就会频繁回到完整头，压缩率下降。</p><p>压缩率对数据分布极其敏感。温度量化到 0.5°C、缓慢正弦叠加偶发脉冲时，Demo 的 10 000 点从 160 000 B 降到 14 415 B，平均 11.53 bit/点（含时标与值，原始 128 bit/点），约 11.1 倍；同样数据用 gzip 默认级别是 30 060 B，Gorilla 体积约为 gzip 的 48%。把值换成逐点白噪声或未量化的高频小数，XOR 的低位几乎随机，压缩率会迅速恶化，甚至可能比 gzip 更差——这正是不能拿“论文里的 1.37 字节/点”直接套现场的原因。工程上至少要用一周真实数据跑三种方案：Gorilla、按列 zstd/gzip、原始不压缩；同时测每秒能解多少点、随机读一秒要解多少块。</p><h2 id="死区与心跳-有损压缩的误差边界" tabindex="-1">死区与心跳：有损压缩的误差边界 <a class="header-anchor" href="#死区与心跳-有损压缩的误差边界" aria-label="Permalink to &quot;死区与心跳：有损压缩的误差边界&quot;">​</a></h2><p>死区不是“把变化小的点扔掉”这么简单，它要回答三个问题：以谁为基准、误差能到多大、最久多久必须发一次。Demo 采用最朴素的 last-sent 规则：把当前值与此前最后一次发出的值比较，差值绝对值达到阈值就发；同时设最大心跳间隔，即使一直没达到阈值也定期发；重建端用零阶保持（保持上一个收到值）。在这个规则下，任意两个发送点之间的重建误差不会超过阈值，因为一旦差到阈值就触发发送；心跳则保证长时间无变化时仍有存活与新鲜度证据。代价是：阈值内的缓慢漂移会表现为阶梯，可能丢掉“缓慢累积的异常趋势”；心跳间隔内如果发生一次又回落的小尖峰，只要峰值没越阈值就不会被记录。</p><p>因此，死区的阈值必须与报警阈值、工艺公差、数据用途一起定。如果报警阈值为 ±0.3°C，而为了省数据把死区设成 0.6°C，那么一次 0.5°C 的偏移既不会触发死区发送，也可能在原始报警流之外被完全错过——Demo 的失效反例就来自这里。正确做法是：报警判定在原始采样流上完成，不依赖死区后的存储；归档走无损；死区只用于上送、趋势展示或低风险遥测，并把“阈值、心跳、重建方式、最大误差”写进元数据。若业务确实要压缩原始数据，应先做无损位级压缩，再考虑是否对某些渠道另发死区点。OPC UA 的 DataChangeFilter 用绝对/百分比 deadband 与触发条件定义了更完整的语义，但其实现细节与状态判定仍要以规范与设备端为准；本文 Demo 的 last-sent 规则只是教学模型。</p><pre><code>48 通道 × 50 Hz 的存储账（每点 16 B；按 Demo 实测比例外推，仅作量级）：
  原始：48 × 50 × 16 = 38.4 kB/s → 3.32 GB/天 → 90 天 ≈ 298 GB
  gzip 18.8%：7.2 kB/s → 0.62 GB/天 → 90 天 ≈ 56 GB（按 1 分钟块压缩解压）
  Gorilla 11.53 bit/点：2400 × 11.53 / 8 ≈ 3.46 kB/s → 0.30 GB/天 → 90 天 ≈ 27 GB
  死区 0.6 + 300 s 心跳，保留 2.3%：0.08 GB/天 → 90 天 ≈ 7 GB（有损，不可当原始归档）
  读写代价：随机读一秒要先定位并解码所在块；块越大，压缩越好、单次读取越慢
  设计取舍：块 4k–64k 点，块头放样本数、起始时标、版本与 CRC；按小时/日建块索引</code></pre><h2 id="可运行-demo-10-000-个点的无损往返与死区" tabindex="-1">可运行 Demo：10 000 个点的无损往返与死区 <a class="header-anchor" href="#可运行-demo-10-000-个点的无损往返与死区" aria-label="Permalink to &quot;可运行 Demo：10 000 个点的无损往返与死区&quot;">​</a></h2><p><strong>场景：</strong>生成 10 000 个 1 Hz 的量化温度点：基准 25°C、0.5°C 分辨率、缓慢正弦、通道偏移，以及每 997 点一次的 +5°C 尖峰；时标带 0–1 ms 抖动。用 Gorilla 风格位编码同时压缩时标与值，解码后逐比特比较；再对同一序列做 last-sent 死区（0.6）与 300 点心跳，统计保留点数与重建最大误差。<strong>输入：</strong>数据由固定公式生成，无随机数，输出可复现。<strong>运行环境：</strong>本机 Python 3.12（Windows），仅用标准库 <code>math</code>、<code>struct</code>、<code>gzip</code>。</p><pre><code># ts_compression_demo.py — Python 3.12 标准库，Gorilla 风格位级编码
import math, struct, gzip
class BitWriter:
    def __init__(self):
        self.buf, self.cur, self.n, self.total = bytearray(), 0, 0, 0
    def bit(self, b):
        self.cur = (self.cur &lt;&lt; 1) | (b &amp; 1); self.n += 1; self.total += 1
        if self.n == 8:
            self.buf.append(self.cur); self.cur, self.n = 0, 0
    def bits(self, v, k):
        for i in range(k - 1, -1, -1): self.bit((v &gt;&gt; i) &amp; 1)
    def finish(self):
        if self.n: self.buf.append(self.cur &lt;&lt; (8 - self.n))
        return bytes(self.buf)
class BitReader:
    def __init__(self, data): self.data, self.pos = data, 0
    def bit(self):
        b = (self.data[self.pos &gt;&gt; 3] &gt;&gt; (7 - (self.pos &amp; 7))) &amp; 1; self.pos += 1; return b
    def bits(self, k):
        v = 0
        for _ in range(k): v = (v &lt;&lt; 1) | self.bit()
        return v
def fbits(x): return struct.unpack(&quot;&gt;Q&quot;, struct.pack(&quot;&gt;d&quot;, x))[0]
def frombits(b): return struct.unpack(&quot;&gt;d&quot;, b.to_bytes(8, &quot;big&quot;))[0]
def encode(ts, vals):
    w = BitWriter(); n = len(ts)
    w.bits(n, 32)
    w.bits(ts[0], 64); d1 = ts[1] - ts[0]; w.bits(d1, 14); prev_d = d1
    for i in range(2, n):
        d = ts[i] - ts[i - 1]; dod = d - prev_d
        if dod == 0: w.bit(0)
        elif -63 &lt;= dod &lt;= 64: w.bits(2, 2); w.bits(dod + 63, 7)
        elif -255 &lt;= dod &lt;= 256: w.bits(6, 3); w.bits(dod + 255, 9)
        elif -2047 &lt;= dod &lt;= 2048: w.bits(14, 4); w.bits(dod + 2047, 12)
        else: w.bits(15, 4); w.bits(dod &amp; 0xFFFFFFFF, 32)
        prev_d = d
    prev = fbits(vals[0]); w.bits(prev, 64); have = False; pl = pt = 64
    for v in vals[1:]:
        cur = fbits(v); xor = cur ^ prev
        if xor == 0: w.bit(0)
        else:
            lead = min(64 - xor.bit_length(), 31)
            trail = (xor &amp; -xor).bit_length() - 1
            if have and lead &gt;= pl and trail &gt;= pt and pl + pt &lt; 64:
                w.bits(2, 2); w.bits((xor &gt;&gt; pt) &amp; ((1 &lt;&lt; (64 - pl - pt)) - 1), 64 - pl - pt)
            else:
                length = 64 - lead - trail
                w.bits(3, 2); w.bits(lead, 5); w.bits(length - 1, 6)
                w.bits((xor &gt;&gt; trail) &amp; ((1 &lt;&lt; length) - 1), length)
                pl, pt, have = lead, trail, True
        prev = cur
    return w.finish(), w.total
def decode(data):
    r = BitReader(data); n = r.bits(32)
    ts = [r.bits(64)]; d = r.bits(14); ts.append(ts[0] + d); prev_d = d
    for _ in range(2, n):
        if r.bit() == 0: dod = 0
        elif r.bit() == 0: dod = r.bits(7) - 63
        elif r.bit() == 0: dod = r.bits(9) - 255
        elif r.bit() == 0: dod = r.bits(12) - 2047
        else:
            u = r.bits(32); dod = u - (1 &lt;&lt; 32) if u &gt;= (1 &lt;&lt; 31) else u
        d += dod; ts.append(ts[-1] + d); prev_d = d
    prev = r.bits(64); vals = [frombits(prev)]; pl = pt = 64; have = False
    for _ in range(n - 1):
        if r.bit() == 0: cur = prev
        else:
            if r.bit() == 0: xor = r.bits(64 - pl - pt) &lt;&lt; pt
            else:
                pl = r.bits(5); length = r.bits(6) + 1; pt = 64 - pl - length
                xor = r.bits(length) &lt;&lt; pt; have = True
            cur = prev ^ xor
        vals.append(frombits(cur)); prev = cur
    return ts, vals
N = 10000
base = 1790000000000
jitter = (0, 1, -1, 0)
ts = [base + i * 1000 + jitter[i % 4] for i in range(N)]
vals = [round((25.0 + 0.5 * math.sin(i / 50) + 0.1 * (i % 7) + (5.0 if i % 997 == 0 else 0.0)) * 2) / 2 for i in range(N)]
raw = b&quot;&quot;.join(struct.pack(&quot;&lt;qd&quot;, t, v) for t, v in zip(ts, vals))
data, nbits = encode(ts, vals)
dts, dvals = decode(data)
ok = dts == ts and [fbits(v) for v in dvals] == [fbits(v) for v in vals]
gz = gzip.compress(raw, 6)
print(f&quot;points={N} raw={len(raw)} B gorilla={len(data)} B bits/sample={nbits / N:.2f} roundtrip={ok}&quot;)
print(f&quot;gzip(raw)={len(gz)} B gorilla/gzip={len(data) / len(gz):.2f} gzip/raw={len(gz) / len(raw):.2f}&quot;)
# 有损死区：变化 &lt; 0.6 且未到 300 s 心跳就不发
last_v, last_i = vals[0], 0
kept = [0]
for i in range(1, N):
    if abs(vals[i] - last_v) &gt;= 0.6 or i - last_i &gt;= 300:
        kept.append(i); last_v, last_i = vals[i], i
err = 0.0; j = 0; last = vals[0]
for i in range(N):
    if j + 1 &lt; len(kept) and kept[j + 1] &lt;= i: j += 1; last = vals[kept[j]]
    err = max(err, abs(vals[i] - last))
print(f&quot;deadband=0.6 heartbeat=300s kept={len(kept)}/{N} ({len(kept) / N:.1%}) max_error={err:.3f}&quot;)</code></pre><p>运行：保存为 <code>ts_compression_demo.py</code>，执行 <code>python ts_compression_demo.py</code>。本机实际输出如下：</p><pre><code>points=10000 raw=160000 B gorilla=14415 B bits/sample=11.53 roundtrip=True
gzip(raw)=30060 B gorilla/gzip=0.48 gzip/raw=0.19
deadband=0.6 heartbeat=300s kept=229/10000 (2.3%) max_error=0.500</code></pre><p><strong>怎么读：</strong>第一行给出无损结果：10 000 点、原始 160 000 B，编码后 14 415 B，平均 11.53 bit/点，<code>roundtrip=True</code> 表示时标与每个 double 的位模式都逐比特还原；第二行对比 gzip：30 060 B，Gorilla 是 gzip 的 0.48 倍；第三行是死区：阈值 0.6、心跳 300 个采样周期，保留 229 个点（2.3%），最大重建误差 0.500（因为数值本身以 0.5 为分辨率，误差落在 0.6 内）。注意死区的 229 个点是“事件/保留点”，并不是说原始温度只有 229 个有效值；两者用途不同，不能写进同一份“原始数据”口径。</p><div class="table-wrap"><table class="data"><caption>表 2 · 同一合成序列（10 000 点、0.5°C 量化、1 Hz）的四种表示（条件：本机 Python 3.12、gzip level 6；死区是独立的有损派生数据）</caption><thead><tr><th>表示</th><th>体积或点数</th><th>每点位数</th><th>最大误差</th><th>口径</th></tr></thead><tbody><tr><td>原始 16 B/点</td><td>160 000 B</td><td>128 bit</td><td>0</td><td>逐比特可还原</td></tr><tr><td>gzip(raw)</td><td>30 060 B（18.8%）</td><td>24.05 bit</td><td>0</td><td>逐比特可还原，需整块解压</td></tr><tr><td>Gorilla 风格位编码</td><td>14 415 B（9.0%）</td><td>11.53 bit</td><td>0</td><td>逐比特可还原，位级流</td></tr><tr><td>死区 0.6 + 300 s 心跳</td><td>229 个保留点（2.3%）</td><td>可变</td><td>0.500</td><td>有损派生，不能当原始归档</td></tr></tbody></table></div><p><strong>改动与验证：</strong>把 <code>vals</code> 的量化步长去掉（改成未量化小数），Gorilla 的 bits/sample 会明显上升，而 gzip 变化较小，可以直观看到“数据特征决定压缩率”；把死区阈值改成 0.1，保留点数会增多，因为 0.5 的台阶都会触发发送；把心跳从 300 改成 30，平缓段的保留点数增加；把尖峰注释放到 <code>vals</code> 中，观察无损结果不变而死区只在尖峰 ≥ 阈值时保留。把 <code>N</code> 改成 100 000，能观察第一段固定开销（块头、首时标、首值）被摊薄后的 bits/sample 变化。<strong>局限：</strong>Demo 未实现块索引、校验、乱序时标、多通道列式存储、并行编码与异常值修复；时间戳假定秒级且相邻增量落在 14 位范围内，超出范围需要块级回退或重同步；最后一行的 <code>kept</code> 是保留点计数，不是无损压缩率。</p><h2 id="失效反例与检查清单" tabindex="-1">失效反例与检查清单 <a class="header-anchor" href="#失效反例与检查清单" aria-label="Permalink to &quot;失效反例与检查清单&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：死区接在归档入口，报警前的原始点全被改写</div><p><strong>现象：</strong>为省磁盘，系统在采集入口启用 0.6°C 死区，并把结果直接当原始温度写入历史库。一次告警复盘时，工程师只能看到 20 秒一个的阶梯点；报警前的 0.5°C 缓慢爬升被合并掉，无法判断是传感器漂移还是真实升温。</p><p><strong>根因：</strong>把“上送/展示降频”的手段接到了“原始归档”路径；且报警阈值 0.3°C 小于死区 0.6°C，报警判定虽然基于实时流，但历史证据无法复现。心跳只保证“还活着”，不保证保留阈值内的趋势与尖峰。</p><p><strong>处置：</strong>原始归档只走无损压缩或原样存储；死区输出写入独立的“降采样/事件”表并标记为派生数据；报警判定永远在原始采样流上进行；元数据记录死区阈值、心跳与重建方式。若法规或审核要求逐点，禁止对原始路径使用死区。</p></div><ol class="steps"><li><strong>先定义口径：</strong>写清哪些数据必须逐比特可还原、哪些允许有损；分别标注来源、变换与误差上界，避免“派生数据”混进原始表。</li><li><strong>用真实数据测：</strong>取至少一周、覆盖工况切换与尖峰的数据，比较 Gorilla、列式 zstd/gzip 与不压缩；记录体积、编码/解码耗时、单块解压耗时与内存。</li><li><strong>块格式：</strong>块头含版本、通道、起始时标、样本数、编码方式、原始字节数与 CRC；块大小在压缩率与随机读延迟间折中；块之间独立，坏块可隔离。</li><li><strong>时间戳与值：</strong>明确单位、时区、单调性；处理乱序、重复与跳变；double 用位模式比较（NaN、-0.0）；跨块重置编码器状态；必要时按通道分列。</li><li><strong>死区边界：</strong>阈值小于报警阈值；心跳周期覆盖通信与业务的新鲜度要求；在原始流上判定报警；派生数据不参与审计取证。</li><li><strong>恢复与验证：</strong>每块独立校验；每秒可定位到一个块；抽样回读逐比特比较；模拟掉电、截断、位翻转、坏块，确认只丢受影响块并可告警。</li><li><strong>容量与保留：</strong>用压缩后体积重算 90 天/180 天磁盘水位，留出索引、WAL 与临时空间；不要用演示比例当承诺，按 P95 的真实压缩率估算。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/04-data/database.html">数据库与数据持久化</a>：分表、批量写入、WAL 与保留策略，压缩的上层存储。</li><li><a href="/host/04-data/file-logging.html">日志、数据文件与回放</a>：把压缩块、校验与回放校验放进同一套落盘预算。</li><li><a href="/host/02-ui/charts-visualization.html">实时曲线与数据可视化</a>：显示层的抽稀与 min/max 包络，不要和归档压缩混为一谈。</li><li><a href="/host/04-data/">返回数据、线程与性能</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Pelkonen T., Franklin S., Teller J. 等, <em>Gorilla: A Fast, Scalable, In-Memory Time Series Database</em>, PVLDB 8(12), 2015（A）：时间戳 Delta-of-Delta 的变长前缀、数值 XOR、前导/尾随零与复用窗口的原始设计。<a href="https://www.vldb.org/pvldb/vol8/p1816-teller.pdf" target="_blank" rel="noopener">vldb.org</a></li><li>OPC Foundation, <em>OPC 10000-4: Services — 7.22.2 DataChangeFilter</em>（A）：DataChangeFilter 的触发条件与 Absolute/Percent Deadband 语义，用于对照本文简化的 last-sent 死区。<a href="https://reference.opcfoundation.org/specs/OPC-10000-4/7.22.2" target="_blank" rel="noopener">reference.opcfoundation.org</a></li><li>ClickHouse, <em>CREATE TABLE — Column Compression Codecs（Gorilla、DoubleDelta 等）</em>（官方文档，B）：Gorilla 编解码器在列存中的用法与适用条件说明，可作工程落地参照。<a href="https://clickhouse.com/docs/en/sql-reference/statements/create/table" target="_blank" rel="noopener">clickhouse.com</a></li><li>Python Software Foundation, <em>struct — Interpret bytes as packed binary data</em>（Python 3.12 文档，B）：<code>&lt;q</code>、<code>&lt;d</code> 与网络字节序打包/解包，Demo 的二进制读写依据。<a href="https://docs.python.org/3/library/struct.html" target="_blank" rel="noopener">docs.python.org</a></li><li>工程实践（D）：48 通道 50 Hz、90 天保留与 256 GB 磁盘的容量冲突来自项目估算；Demo 的 11.53 bit/点与死区保留 2.3% 仅代表该合成数据集，不代表任何具体现场或产品。</li></ol><p>边界说明：本文聚焦无损位级压缩与 last-sent 死区的基本原理和误差边界，不展开 zstd/gzip 调参、列式格式（Parquet/ORC）、浮点量化与有损拟合、块索引的 B 树实现、数据修复与多副本；OPC UA DataChangeFilter 的 percent deadband、触发条件与队列交互也未在 Demo 中实现。Gorilla 原始论文针对内存 TSDB 设计，块格式、随机访问与崩溃一致性需自行补齐；压缩率与解码耗时高度依赖数据分布、语言与硬件，上线前必须用真实数据做基准并保留原始备份。Demo 值域非随机、无 NaN 与乱序；块头、CRC 与版本字段未实现。</p>`,31)])])}const h=e(o,[["render",s]]);export{f as __pageData,h as default};
