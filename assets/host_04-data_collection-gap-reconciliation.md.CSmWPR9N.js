import{_ as e,o,c as n,a6 as s}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"采集完整性对账：缺口检测、补采与逐桶闭合","description":"从在线率 99.9% 却整段缺数据切入，讲清期望帧、实际入库、缺口、重复、CRC 拒收、计划停机与补采的口径，序号与 epoch 的缺口检测、幂等回填与逐设备逐小时闭合，并给出可实跑的 Python/SQLite 对账 Demo。","frontmatter":{"title":"采集完整性对账：缺口检测、补采与逐桶闭合","description":"从在线率 99.9% 却整段缺数据切入，讲清期望帧、实际入库、缺口、重复、CRC 拒收、计划停机与补采的口径，序号与 epoch 的缺口检测、幂等回填与逐设备逐小时闭合，并给出可实跑的 Python/SQLite 对账 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/04-data/collection-gap-reconciliation.md","filePath":"host/04-data/collection-gap-reconciliation.md","lastUpdated":1798321525000}'),d={name:"host/04-data/collection-gap-reconciliation.md"};function a(r,t,i,l,u,q){return o(),n("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">HOST · 04 · 数据与持久化</div><h1>采集完整性对账：缺口检测、补采与逐桶闭合</h1><p class="doc-lead">“设备在线率 99.9%”不等于“数据完整率 99.9%”。链路闪断、CRC 拒收、存储失败、设备重启、计划停机与补采重传，都会让采集量对不上；只看最后一帧是否到达，会把整段缺口藏起来。完整性的正确问法是：这段时间应到多少帧、实际唯一入库多少帧、还缺哪些、为什么缺、补回多少。本文用 4 台设备、1 小时、每台 1 Hz 的 14 100 帧，拆开缺口分类与闭合恒等式，并用可运行的 Python/SQLite Demo 把缺口、补采、重复与残差逐项对平。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-DATA-GAP</span><span class="chip">维度：04 · 数据与持久化</span><span class="chip">对象：采集服务、边缘网关、数据平台对账</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>完整性对账的是帧，不是“在线率”：</strong>在线率回答连接是否保持，完整率回答应到帧与实到唯一帧的差；设备一直“在线”也可能有整段没收到，在线率不会暴露它。</li><li><strong>缺口不是只有一种：</strong>计划停机、链路缺口、CRC 拒收、存储失败、重复、乱序与补采要分开计；否则不是虚报缺失，就是把重复当有效数据。</li><li><strong>序号要靠 epoch 才能读懂：</strong>设备重启后序号可能归零，必须带启动会话或 epoch；没有序号的设备只能靠时间桶与期望调度，且要容忍时钟偏差与抖动。</li><li><strong>闭合才有验收价值：</strong>期望 = 唯一入库 + 残差缺口 + 计划停机；补采前后都要能报出这个恒等式。残差为 0 或低于阈值才算平账，不能用“差不多”糊过去。</li></ul></div><h2 id="现场-在线率-99-9-月度审计却缺了-0-4" tabindex="-1">现场：在线率 99.9%，月度审计却缺了 0.4% <a class="header-anchor" href="#现场-在线率-99-9-月度审计却缺了-0-4" aria-label="Permalink to &quot;现场：在线率 99.9%，月度审计却缺了 0.4%&quot;">​</a></h2><p>某场站 4 台网关、每台 1 Hz 上送，SCADA 显示在线率 99.9%，值班人员看曲线“大体都在”。月度审计把应到帧与入库唯一帧对比，才查出 0.4% 缺口：某台设备凌晨断链 10 分钟的整段空白、CRC 错误被丢弃、补传重复又被计入。此前的统计把计划停机 5 分钟也算缺失，告警响了半个月；另一次把重启后序号归零当成“缺了 2 400 帧”，又误报一次。</p><p>根因是没有统一的采集台账：系统只记录“最新一帧时间”与连接状态，入库表用自增主键而不是设备序号，重复帧照单全收，CRC 错误直接丢且不计数；补采走另一条脚本，补回多少、重了多少、还缺哪些，没有表能回答。审计要的是<strong>可复核的闭合</strong>：从期望帧出发，逐设备、逐时间桶，把唯一入库、重复、拒收、计划停机、补采与残差一一对上。</p><h2 id="完整性的口径-期望、唯一入库与残差" tabindex="-1">完整性的口径：期望、唯一入库与残差 <a class="header-anchor" href="#完整性的口径-期望、唯一入库与残差" aria-label="Permalink to &quot;完整性的口径：期望、唯一入库与残差&quot;">​</a></h2><p>先把计量单位定清楚：一帧是设备按周期发出的一条完整记录，可能含多个通道；一帧丢了，32 个通道一起缺，不要按通道重复计缺口。每个设备、每小时桶定义四个基础量：<strong>期望帧数</strong>（按采集计划与计划停机日历，不含计划停机）、<strong>唯一入库帧数</strong>（去重、校验通过、带来源）、<strong>残差缺口</strong>（期望中仍找不到的帧）、<strong>计划停机</strong>（明确不纳入期望的时段）。另外单列重复帧、CRC/解析拒收、乱序迟到、补采新增与补采重复。它们不能混在一个“异常数”里：重复不用补、拒收要重传、计划停机不告警、残差才是要追的。</p><div class="table-wrap"><table class="data"><caption>表 1 · 采集帧的分类与对账位置（条件：设备按帧上报；帧内多通道不重复计；补采带来源标识）</caption><thead><tr><th>类别</th><th>计入期望</th><th>计入唯一入库</th><th>计入残差</th><th>证据与处置</th></tr></thead><tbody><tr><td>正常到达并入库</td><td>是</td><td>是</td><td>否</td><td>唯一键 (设备, epoch, seq)；实时接收日志</td></tr><tr><td>计划停机</td><td>否</td><td>否</td><td>否</td><td>计划单、生效时间窗；必须由人工审批并版本化</td></tr><tr><td>链路缺口 / 设备离线</td><td>是</td><td>否</td><td>若未补回则是</td><td>序号断档、心跳丢失、接收时间空洞；触发补采</td></tr><tr><td>CRC / 解析拒收</td><td>是</td><td>否（还原成功才入）</td><td>未补回则是</td><td>错误计数与原始字节摘要；请求重传或设备回读</td></tr><tr><td>重复回传 / 补采命中已有</td><td>—</td><td>否</td><td>否</td><td>唯一键判重计数；不重复计有效，不抵缺失</td></tr><tr><td>乱序 / 迟到但有效</td><td>是</td><td>是</td><td>否</td><td>带接收时间与来源；按事件时间归桶，迟到标记供审计</td></tr><tr><td>补采成功</td><td>—</td><td>是（新增才计）</td><td>否</td><td>source=backfill、批次号；与实时入库同强唯一键</td></tr><tr><td>补采失败 / 超保留期</td><td>是</td><td>否</td><td>是</td><td>残差清单与原因；超期进入不可恢复并升级告警</td></tr></tbody></table></div><p>最容易扯皮的是“期望帧数”。有设备序号时，期望应与序号布局对齐；没有序号时，只能按采集周期与计划停机推算：1 Hz、一小时 3 600 帧，扣掉已审批计划停机 300 帧，期望就是 3 300。时钟偏差、网络抖动与重连会造成边界模糊，所以按小时聚合、允许最后秒级迟到，不要按“每秒恰好一帧”做脆弱判定。计划停机必须进入日历并带审批记录：没有审批的“计划”不能平账，否则把缺口写成检修就能让残差为零。</p><h2 id="缺口检测-序号、epoch-与时间桶" tabindex="-1">缺口检测：序号、epoch 与时间桶 <a class="header-anchor" href="#缺口检测-序号、epoch-与时间桶" aria-label="Permalink to &quot;缺口检测：序号、epoch 与时间桶&quot;">​</a></h2><p>有应用层序号时，缺口检测最可靠：按 (设备, epoch, seq) 建立唯一键，把期望序号集合与实际集合相减，得到缺失区间；再把区间按连续性合并，输出如 1001–1012、2980–2999。关键在于 epoch：设备重启、程序重刷、网关切换会话都可能让序号从 1 重新开始；若唯一键只有 (设备, seq)，新启动的序号与历史重复会被判重，旧 seq 的尾部则被误判为缺失。epoch 可以来自设备上电计数器、启动会话 ID、网关分配的会话号，或至少是“首次观测到的启动时刻 + 单调时钟区间”。没有 epoch 时，更稳妥的是每次重连创建新 epoch，并在设备侧配合持久化 boot ID；不能只靠 seq 大小推断回绕。</p><p>没有可用序号的设备只能按时间桶加期望调度：以采样周期为基准生成每小时期望桶，用接收时间或设备时标统计实到，允许抖动与集中补传，把“缺一秒”与“缺一分钟”区分开。设备时钟跳变会让事件时间重复或空洞，这时要同时保留接收时间、应用序号与设备时标，先按事件时间归桶，再把异常时标单列，不能直接把时标空洞当缺口。缺口应带范围、持续时长、影响通道数与首末观测时间，而不是一个百分比。</p><h2 id="补采与幂等回填-把缺口追回来-但不重复" tabindex="-1">补采与幂等回填：把缺口追回来，但不重复 <a class="header-anchor" href="#补采与幂等回填-把缺口追回来-但不重复" aria-label="Permalink to &quot;补采与幂等回填：把缺口追回来，但不重复&quot;">​</a></h2><p>补采来源通常有三类：设备本地环形缓存或历史读回、边缘网关的断网缓存、上游平台的重传。流程要写成可重入的任务：按设备与时间范围向来源请求缺失帧，逐帧校验后按唯一键 <code>INSERT OR IGNORE</code>（或等值 UPSERT）写入，新增计入补采成功，命中已有计入补采重复；最后重新计算残差并落一条补采批次记录（批次号、请求范围、扫描数、新增数、重复数、失败数、仍缺范围、耗时）。补采不能覆盖实时有效值，除非业务明确这是一次“更正”并留下原因；同值重传与不同值更正要走不同入口，不能把覆盖当成补数。</p><p>补采有边界。第一是时间：允许迟到窗口、来源缓存深度与原始保留期要互相覆盖；超过保留期或缓存已滚出的帧，只能失败并留在残差里。第二是带宽：断链 10 分钟的回补量可能远大于实时流，应限速、分批，优先补报警通道与连续大缺口。第三是幂等：任务可能重试、并发或被人工重跑，唯一键与批次日志必须保证“重跑不增数”。补采后要有独立对账，不能只信任务返回的“成功 580 条”。</p><h2 id="逐桶闭合-把-差不多-变成可验收的恒等式" tabindex="-1">逐桶闭合：把“差不多”变成可验收的恒等式 <a class="header-anchor" href="#逐桶闭合-把-差不多-变成可验收的恒等式" aria-label="Permalink to &quot;逐桶闭合：把“差不多”变成可验收的恒等式&quot;">​</a></h2><p>生产上建议按 (设备, 小时) 建对账桶，每桶保存期望、唯一入库、残差、重复、拒收、计划停机、补采新增与补采重复，并保留缺口区间列表与样例证据。闭合恒等式是：<code>期望 = 唯一入库 + 残差</code>（已扣除计划停机）；等价地，<code>唯一入库 = 实时有效唯一 + 补采新增</code>。重复帧、拒收后重传、乱序与迟到都不改变这个等式：重复不计入唯一入库；拒收帧若补回才计一次；计划停机从期望中扣除。Demo 里四台设备的合计正是：期望 14 100 = 入库 14 068 + 残差 32；其中实时有效唯一 13 488，补采新增 580，合计 14 068。</p><div class="table-wrap"><table class="data"><caption>表 2 · 对账科目与 Demo 数值（条件：4 台设备、1 小时、1 Hz；计划停机与补采按上文口径；每桶即一台设备×一小时）</caption><thead><tr><th>科目</th><th>定义</th><th>A / B / C / D</th><th>合计</th></tr></thead><tbody><tr><td>期望帧</td><td>计划应到，扣计划停机</td><td>3600 / 3300 / 3600 / 3600</td><td>14 100</td></tr><tr><td>唯一入库</td><td>去重、校验通过后的有效帧</td><td>3588 / 3300 / 3600 / 3580</td><td>14 068</td></tr><tr><td>残差缺口</td><td>期望中仍缺的帧</td><td>12 / 0 / 0 / 20</td><td>32</td></tr><tr><td>重复</td><td>唯一键命中的回传/回补</td><td>3 / 0 / 0 / 10</td><td>13</td></tr><tr><td>CRC 拒收</td><td>校验失败，未入库；后续重传成功另计</td><td>1 / 0 / 0 / 0</td><td>1</td></tr><tr><td>补采新增</td><td>回填成功且原来缺失的帧</td><td>0 / 0 / 0 / 580</td><td>580</td></tr><tr><td>计划停机</td><td>不计入期望的已审批时段</td><td>0 / 300 / 0 / 0</td><td>300</td></tr><tr><td>epoch 数</td><td>设备启动/会话切换次数</td><td>1 / 1 / 2 / 1</td><td>5</td></tr></tbody></table></div><p>这张表直接给出告警与验收：残差大于 0 就列范围并判断能否补；补采后仍残差则标“不可恢复/待人工”；重复与拒收单独看；计划停机不告警。没有拆分时，“缺 332 帧”其实包含 A 的 12 帧、B 的计划停机 300 帧、D 的 20 帧；拆分并补采后应为 32 帧，B 的 300 帧根本不该告警。对外可只报完整率 = 唯一入库 / 期望，内部必须能下钻到设备、小时、缺口区间与来源。<a href="/host/06-python-mfc/system-integration.html">MES、SCADA 与产线集成</a> 的业务记录对账回答“产品过没过站”，本页回答“传感器帧有没有到齐”，不能互相替代。</p><h2 id="可运行-demo-4-台设备、14-100-帧的闭合对账" tabindex="-1">可运行 Demo：4 台设备、14 100 帧的闭合对账 <a class="header-anchor" href="#可运行-demo-4-台设备、14-100-帧的闭合对账" aria-label="Permalink to &quot;可运行 Demo：4 台设备、14 100 帧的闭合对账&quot;">​</a></h2><p><strong>场景：</strong>SQLite 内存库，4 台设备各 1 小时、1 Hz。A 缺 seq 1001–1012、一次 CRC 错后重传、3 次重复、2 帧乱序；B 计划停机 1800–2099；C 在 t=1200 重启，epoch 1→2、seq 重新计数；D 非计划断链 600 帧，设备缓存回补 590 帧（10 帧已存在），仍缺 20 帧。脚本逐帧入库，按 (设备, epoch, seq) 求期望与实际的差，输出逐设备表、残差区间、闭合校验与“只按序号缺口算”的对照。<strong>输入：</strong>故障与补采为显式注入，数值由固定公式生成。<strong>运行环境：</strong>本机 Python 3.12（Windows），仅用标准库 <code>sqlite3</code>。</p><pre><code># gap_reconcile_demo.py — Python 3.12 标准库 + SQLite（内存库）
import sqlite3
from collections import defaultdict
conn = sqlite3.connect(&quot;:memory:&quot;)
conn.execute(&quot;&quot;&quot;CREATE TABLE frames (dev TEXT, epoch INTEGER, seq INTEGER, ts INTEGER, val REAL,
                source TEXT, PRIMARY KEY (dev, epoch, seq))&quot;&quot;&quot;)
stat = defaultdict(lambda: defaultdict(int))
max_ts = {}
def ingest(dev, epoch, seq, ts, val, source=&quot;live&quot;, crc_ok=True):
    if not crc_ok:
        stat[dev][&quot;rejected&quot;] += 1
        return False
    cur = conn.execute(&quot;INSERT OR IGNORE INTO frames VALUES (?,?,?,?,?,?)&quot;, (dev, epoch, seq, ts, val, source))
    if cur.rowcount == 0:
        stat[dev][&quot;dup&quot;] += 1
        return False
    if source == &quot;backfill&quot;:
        stat[dev][&quot;backfilled&quot;] += 1
    elif ts &lt; max_ts.get(dev, ts) - 5:
        stat[dev][&quot;late&quot;] += 1
    max_ts[dev] = max(max_ts.get(dev, ts), ts)
    return True
def val(dev, seq):
    return round(20 + (ord(dev) - 65) * 3 + 2 * ((seq * 13) % 17) / 17.0, 3)
# A：1 Hz 3600 帧；seq 1001-1012 丢失；seq 2000 一次 CRC 错后重传；3 次重复；700/701 乱序
stash = []
for seq in range(1, 3601):
    if 1001 &lt;= seq &lt;= 1012:
        continue
    if seq in (700, 701):
        stash.append(seq); continue
    if seq == 2000:
        ingest(&quot;A&quot;, 1, seq, seq - 1, val(&quot;A&quot;, seq), crc_ok=False)
    ingest(&quot;A&quot;, 1, seq, seq - 1, val(&quot;A&quot;, seq))
    if seq in (150, 900, 2500):
        ingest(&quot;A&quot;, 1, seq, seq - 1, val(&quot;A&quot;, seq))
    if seq == 820:
        for s in stash:
            ingest(&quot;A&quot;, 1, s, s - 1, val(&quot;A&quot;, s))
# B：seq 1800-2099 是计划停机，不算缺失；其余 3300 帧正常
for seq in range(1, 3601):
    if 1800 &lt;= seq &lt;= 2099:
        continue
    ingest(&quot;B&quot;, 1, seq, seq - 1, val(&quot;B&quot;, seq))
# C：t=1200 重启，epoch 变化且 seq 从 1 重新开始；两段共 3600 帧
for seq in range(1, 1201):
    ingest(&quot;C&quot;, 1, seq, seq - 1, val(&quot;C&quot;, seq))
for seq in range(1, 2401):
    ingest(&quot;C&quot;, 2, seq, 1199 + seq, val(&quot;C&quot;, seq))
# D：t=2400-2999 非计划断链 600 帧；设备缓存回补 2390-2979 共 590 帧（10 帧已存在），余 20 帧未补回
for seq in list(range(1, 2400)) + list(range(3000, 3601)):
    ingest(&quot;D&quot;, 1, seq, seq - 1, val(&quot;D&quot;, seq))
for seq in range(2390, 2980):
    ingest(&quot;D&quot;, 1, seq, seq - 1, val(&quot;D&quot;, seq), source=&quot;backfill&quot;)
conn.commit()
def ranges(seqs):
    seqs = sorted(seqs); out = []
    for s in seqs:
        if out and s == out[-1][1] + 1:
            out[-1][1] = s
        else:
            out.append([s, s])
    return &quot;, &quot;.join(f&quot;{a}-{b}&quot; if a != b else str(a) for a, b in out)
expected = {
    &quot;A&quot;: {(&quot;A&quot;, 1, s) for s in range(1, 3601)},
    &quot;B&quot;: {(&quot;B&quot;, 1, s) for s in range(1, 3601) if not 1800 &lt;= s &lt;= 2099},
    &quot;C&quot;: {(&quot;C&quot;, 1, s) for s in range(1, 1201)} | {(&quot;C&quot;, 2, s) for s in range(1, 2401)},
    &quot;D&quot;: {(&quot;D&quot;, 1, s) for s in range(1, 3601)},
}
stored = {(d, e, s) for d, e, s in conn.execute(&quot;SELECT dev, epoch, seq FROM frames&quot;)}
print(&quot;dev  expected stored missing dup crc_bad backfilled late epochs planned&quot;)
tot = defaultdict(int)
for dev in &quot;ABCD&quot;:
    exp = expected[dev]
    miss = exp - stored
    got = {k for k in stored if k[0] == dev}
    epochs = len({e for _, e, _ in exp})
    planned = 300 if dev == &quot;B&quot; else 0
    row = [len(exp), len(got), len(miss), stat[dev][&quot;dup&quot;], stat[dev][&quot;rejected&quot;],
           stat[dev][&quot;backfilled&quot;], stat[dev][&quot;late&quot;], epochs, planned]
    for k, v in zip([&quot;exp&quot;, &quot;stored&quot;, &quot;miss&quot;, &quot;dup&quot;, &quot;rej&quot;, &quot;back&quot;, &quot;late&quot;, &quot;epochs&quot;, &quot;planned&quot;], row):
        tot[k] += v
    print(f&quot;{dev}    &quot; + &quot; &quot;.join(f&quot;{v:&gt;8}&quot; for v in row))
print(f&quot;ALL  &quot; + &quot; &quot;.join(f&quot;{tot[k]:&gt;8}&quot; for k in [&quot;exp&quot;, &quot;stored&quot;, &quot;miss&quot;, &quot;dup&quot;, &quot;rej&quot;, &quot;back&quot;, &quot;late&quot;, &quot;epochs&quot;, &quot;planned&quot;]))
print(f&quot;closure: expected={tot[&#39;exp&#39;]} = stored={tot[&#39;stored&#39;]} + residual_missing={tot[&#39;miss&#39;]} -&gt; {tot[&#39;exp&#39;] == tot[&#39;stored&#39;] + tot[&#39;miss&#39;]}&quot;)
print(&quot;residual A:&quot;, ranges({s for d, e, s in expected[&#39;A&#39;] - stored}), &quot;| residual D:&quot;, ranges({s for d, e, s in expected[&#39;D&#39;] - stored}))
print(&quot;planned B (not missing):&quot;, ranges({s for d, e, s in {(&quot;B&quot;, 1, s) for s in range(1800, 2100)}}))
naive_before = tot[&quot;miss&quot;] + tot[&quot;back&quot;] + tot[&quot;planned&quot;]
print(f&quot;naive seq-gap before backfill={naive_before}; after backfill={naive_before - tot[&#39;back&#39;]}; after planned exclusion={tot[&#39;miss&#39;]}&quot;)</code></pre><p>运行：保存为 <code>gap_reconcile_demo.py</code>，执行 <code>python gap_reconcile_demo.py</code>。本机实际输出如下：</p><pre><code>dev  expected stored missing dup crc_bad backfilled late epochs planned
A        3600     3588       12        3        1        0        2        1        0
B        3300     3300        0        0        0        0        0        1      300
C        3600     3600        0        0        0        0        0        2        0
D        3600     3580       20       10        0      580        0        1        0
ALL     14100    14068       32       13        1      580        2        5      300
closure: expected=14100 = stored=14068 + residual_missing=32 -&gt; True
residual A: 1001-1012 | residual D: 2980-2999
planned B (not missing): 1800-2099
naive seq-gap before backfill=912; after backfill=332; after planned exclusion=32</code></pre><p><strong>怎么读：</strong>A 期望 3 600、入库 3 588、缺 12、重复 3、拒收 1、乱序 2；B 期望 3 300、入库 3 300、缺 0，计划 300 帧单列；C 有两个 epoch、入库 3 600，没有把重启 seq 归零误判成缺口；D 入库 3 580、补采 580、重复 10、残差 20。合计闭合：期望 14 100 = 入库 14 068 + 残差 32，<code>closure...True</code>。残差为 A 的 1001–1012 与 D 的 2980–2999；B 的 1800–2099 是计划停机。最后一行：只按序号断档算，补采前 912 帧（含 D 的 600 与 B 的 300），补采后 332，扣掉计划停机后才剩真实残差 32。</p><p><strong>改动与验证：</strong>把 D 的补采范围扩到 2390–2999，残差降到 12（只剩 A）；补回 A 的 1001–1012，闭合仍成立且残差为 0；B 的计划停机若未审批，期望应变为 3 600 并新增 300 帧残差，不能直接消失；把 C 的 epoch 去掉只用 seq，唯一键冲突，第二段 seq 1–1200 被判重复，期望集合无法对齐；<code>INSERT OR IGNORE</code> 改普通 INSERT 会因 13 个重复抛错；去掉 CRC 重传，A 的残差多 1。<strong>局限：</strong>Demo 用内存库、单线程、单小时；未实现缓存协议、限速回补、并发锁、多通道拆分、跨小时桶、时钟偏差与序号回绕；期望集合与计划停机由脚本给出，真实系统应由采集计划和审批流程生成。</p><h2 id="失效反例与检查清单" tabindex="-1">失效反例与检查清单 <a class="header-anchor" href="#失效反例与检查清单" aria-label="Permalink to &quot;失效反例与检查清单&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：在线率 99.9%，整段 10 分钟缺口无人发现</div><p><strong>现象：</strong>监控只看连接状态与“最近一帧时间”，设备一直显示在线；月度审计才发现 D 在 02:00–02:10 的 600 帧全缺，补采只找回 580 帧，20 帧永久丢失。</p><p><strong>根因：</strong>完整性的度量是“期望帧 vs 唯一入库”，不是连接时间；缺少序号缺口检测、按桶对账与残差清单，补采也没有幂等与来源记录。连接正常但数据不进来（应用层丢弃、CRC 错、存储失败）时，在线率不会下降。</p><p><strong>处置：</strong>按 (设备, 小时) 建完整率桶，用序号+epoch 检测缺口区间；残差、重复、拒收、计划停机分开统计；补采幂等并留批次；残差超阈值或连续缺口立即告警。用整段断链、CRC 错、重启归零、计划停机四类注入验证每帧去向可解释。</p></div><ol class="steps"><li><strong>统一帧口径：</strong>帧与通道关系、采样周期、重复定义、计划停机规则；多通道一帧只计一次，通道级缺口作下钻维度。</li><li><strong>唯一键与 epoch：</strong>(设备, epoch, seq) 作主键；epoch 来自启动会话、上电计数或网关会话；处理回绕、重启与时钟跳变。</li><li><strong>期望来源：</strong>采集计划 + 已审批计划停机日历；无序号的设备用时标桶与期望调度，并允许抖动与补传。</li><li><strong>逐帧分类：</strong>正常、重复、CRC 拒收、迟到、补采新增、补采重复分别计数；错误帧留摘要与重试记录。</li><li><strong>补采任务：</strong>请求缺失范围、限速、校验、幂等写入、批次日志与残差重算；超期或无来源的帧进不可恢复清单。</li><li><strong>闭合与告警：</strong>每桶验证 期望 = 唯一入库 + 残差；残差、重复率、拒收率、补采成功率、最长连续缺口进监控。</li><li><strong>异常演练：</strong>断链 1/10 分钟、CRC 错、补采重跑、补采越界、重启换 epoch、时钟回拨、计划停机与临时检修混用；逐项核对桶闭合。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/06-python-mfc/system-integration.html">MES、SCADA 与产线集成</a>：业务记录（应过站/去重/缺失）的对账口径，与本页的帧级对账互补。</li><li><a href="/host/04-data/database.html">数据库与数据持久化</a>：唯一键、UPSERT、分表与 WAL，承载帧表与对账桶。</li><li><a href="/host/04-data/downsampling-rollups.html">历史数据降采样：时间桶、水位线与迟到回填</a>：同一套“先到先算、迟到重算”的思想在聚合层的应用。</li><li><a href="/host/03-communication/opc-ua-client.html">OPC UA 客户端：会话、订阅与断线重建</a>：序列号缺口与重传在协议层的来源。</li><li><a href="/host/04-data/">返回数据、线程与性能</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>OPC Foundation, <em>OPC 10000-4: Services</em>（Part 4，A）：NotificationMessage 序列号、Republish 与重传队列、队列溢出语义，是“缺口—重传—仍不可得”机制的上游来源。<a href="https://reference.opcfoundation.org/specs/OPC-10000-4/" target="_blank" rel="noopener">reference.opcfoundation.org/specs/OPC-10000-4</a></li><li>OASIS, <em>MQTT Version 5.0 (OASIS Standard)</em>（A）：QoS 0/1/2、会话过期、消息过期与会话恢复语义，用于对照设备上报链路的可达性与重复边界。<a href="https://docs.oasis-open.org/mqtt/mqtt/v5.0/mqtt-v5.0.html" target="_blank" rel="noopener">docs.oasis-open.org</a></li><li>IETF, <em>RFC 5905: Network Time Protocol Version 4</em>（A）：时钟同步与偏差模型；设备时标与服务器时标的差异是缺口/重复误判的常见诱因。<a href="https://www.rfc-editor.org/rfc/rfc5905" target="_blank" rel="noopener">rfc-editor.org/rfc/rfc5905</a></li><li>SQLite, <em>UPSERT</em>（A）：<code>INSERT … ON CONFLICT DO UPDATE</code> 与唯一键冲突语义，Demo 幂等入库与补采去重的依据。<a href="https://www.sqlite.org/lang_upsert.html" target="_blank" rel="noopener">sqlite.org/lang_upsert.html</a></li><li>工程实践（D）：在线率 99.9% 而整段缺失、计划停机污染告警、重启序号归零误报来自项目复盘；Demo 的设备、故障与补采场景为构造算例，数值不代表任何现场规模。</li></ol><p>边界说明：本文聚焦采集帧的完整性对账、缺口检测与补采闭合，不展开网络抓包取证、设备缓存协议、分布式补采调度、多通道逐点拆分、跨小时桶与跨月账期、序号回绕的全部边界、存储层静默损坏与逻辑删除，也不替代业务流程的对账。计划停机必须来自可审计的审批记录，设备时钟需与统一时源校核；Demo 使用单线程内存 SQLite、单小时与构造数据，未测并发写入、索引开销、持久化与大规模回填。</p>`,33)])])}const h=e(d,[["render",a]]);export{p as __pageData,h as default};
