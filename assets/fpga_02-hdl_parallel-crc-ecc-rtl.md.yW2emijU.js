import{_ as e,o as a,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"并行 CRC 与 ECC 的可综合 RTL：LFSR、矩阵展开与吞吐账","description":"10G 线上一拍要处理 8 个字节，串行 LFSR 一拍只吞 1 位；把 CRC 展开成并行 XOR 矩阵，再把 SECDED ECC 放进 BRAM 字里，校验才追得上吞吐。本文用可运行的 Python 脚本生成 CRC-32C 8 字节并行矩阵并穷举 SECDED 单双错，给出位宽、时序与验收清单。","frontmatter":{"title":"并行 CRC 与 ECC 的可综合 RTL：LFSR、矩阵展开与吞吐账","description":"10G 线上一拍要处理 8 个字节，串行 LFSR 一拍只吞 1 位；把 CRC 展开成并行 XOR 矩阵，再把 SECDED ECC 放进 BRAM 字里，校验才追得上吞吐。本文用可运行的 Python 脚本生成 CRC-32C 8 字节并行矩阵并穷举 SECDED 单双错，给出位宽、时序与验收清单。","outline":[2,3]},"headers":[],"relativePath":"fpga/02-hdl/parallel-crc-ecc-rtl.md","filePath":"fpga/02-hdl/parallel-crc-ecc-rtl.md","lastUpdated":1798321525000}'),r={name:"fpga/02-hdl/parallel-crc-ecc-rtl.md"};function s(o,t,l,i,C,c){return a(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">FPGA · 02 HDL 与设计方法 · 校验与纠错编码</div><h1>并行 CRC 与 ECC 的可综合 RTL：LFSR、矩阵展开与吞吐账</h1><p class="doc-lead">报文校验和数据纠错都靠有限域上的线性运算，但“串行 LFSR”与“每拍 64 位”之间差着八倍吞吐和一棵 XOR 树的时序。CRC 要回答的是“每拍并行算多少位、XOR 深度几级”，ECC 要回答的是“一个字多存几位、能纠几位、检几位”。本文把 CRC-32C 从一位 LFSR 展开成 8 字节并行矩阵，用 Python 穷举验证，再把 SECDED 的单错纠正与双错检出算清楚，最后落到吞吐、流水与失效反例。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-HDL-CRC</span><span class="chip">维度：校验与纠错编码 RTL</span><span class="chip">适用：Xilinx 7 Series / UltraScale+ 与 Intel Cyclone / Arria / Stratix / Agilex 的报文校验与 BRAM ECC</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="一、工程现场-10g-线上每拍-64-位-串行-crc-一拍只吞-1-位" tabindex="-1">一、工程现场：10G 线上每拍 64 位，串行 CRC 一拍只吞 1 位 <a class="header-anchor" href="#一、工程现场-10g-线上每拍-64-位-串行-crc-一拍只吞-1-位" aria-label="Permalink to &quot;一、工程现场：10G 线上每拍 64 位，串行 CRC 一拍只吞 1 位&quot;">​</a></h2><p> 一个 10G 采集与转发流水线用 64 位 AXI4-Stream 在 156.25 MHz 下传输，每拍 8 个字节正好 10 Gbps。第一版设计在包尾用 1 位串行 CRC-32C LFSR 逐位累计，仿真能过，上板跑满流量时却持续反压：算完 1 个字节要 8 个时钟，8 个字节要 64 拍，校验逻辑成了吞吐瓶颈。把串行 LFSR 直接改成“一拍处理 8 位”后仍不够，而且组合逻辑路径变长，时序在 156.25 MHz 下余量很薄。 </p><p> CRC 本质上是 GF(2) 上的线性状态机：当前状态与输入位做异或、移位、按多项式条件反馈。线性意味着“并行算 W 位”可以写成“把 W 位的输入与当前状态各列对输出的贡献异或起来”，也就是一个确定的 XOR 矩阵。用 32+8W 个基向量逐列求出真值表，就能得到每个输出位的 XOR 表达式，且可以用脚本生成、用软件参考模型穷举验证。ECC 则是另一条线性编码路线：在 64 位数据上加 8 位校验，构成 (72,64) SECDED，用 8 位伴随式区分“无错、单错可纠、双错可检”。两条路线共享同一个工程问题：如何在吞吐、延迟、资源与可验证性之间取平衡。 </p><h2 id="二、从-lfsr-到并行矩阵-多算几位只是多几列异或" tabindex="-1">二、从 LFSR 到并行矩阵：多算几位只是多几列异或 <a class="header-anchor" href="#二、从-lfsr-到并行矩阵-多算几位只是多几列异或" aria-label="Permalink to &quot;二、从 LFSR 到并行矩阵：多算几位只是多几列异或&quot;">​</a></h2><p> CRC-32C 的反射多项式为 0x82F63B78（对应正常写法 0x1EDC6F41）。串行一位的更新是：取出状态最低位与输入位的异或作为反馈，状态右移一位，反馈为 1 时异或多项式。要一拍处理 W 个字节，可以先把 W 个字节逐位送入，得到一个 32 位的线性映射；因为映射是线性的，只需分别给“32 个状态位”和“8W 个数据位”各喂一个 1，其余为 0，跑一遍串行模型，就得到每一列的输出真值；把同一输出位为 1 的列收集起来，就是该输出位的 XOR 表达式。 </p><pre><code># 串行参考（反射 CRC-32C）：每拍 1 位
反馈 = state[0] ^ data_bit
state = (state &gt;&gt; 1) ^ (反馈 ? 32&#39;h82F63B78 : 32&#39;h0)

# 并行矩阵：next_state = T^W · state ^ B · data
# 对 32+8W 个基向量各跑一次串行模型，得到列向量 cols[j]
# 输出位 i 的表达式 = 所有满足 cols[j][i]==1 的输入位 j 的异或
next_state[i] = ^(state &amp; STATE_MASK[i]) ^ ^(data &amp; DATA_MASK[i])</code></pre><p> 展开后的成本可以用三项刻画：原始 XOR 项总数（每个输出位异或了多少个输入位）、单个输出位的最大项数，以及由它决定的平衡 XOR 树深度。下表来自本文 Demo 的实算：1 字节并行需要 300 个原始 XOR 项，8 字节并行增加到 1,502 项，平均每个输出位约 47 项，最大 59 项，平衡树深度为 6 级。这里说的是“未经公共子表达式共享”的原始项数；综合器会在 LUT 内做共享与重排，实际 LUT 数通常低于按原始项直算，但组合深度与吞吐的量级关系不变。 </p><div class="table-wrap"><table class="data"><caption>表 1 · CRC-32C 并行度与 XOR 成本（Demo 实算；吞吐按 156.25 MHz 计）</caption><thead><tr><th>并行度</th><th>输入位（状态 + 数据）</th><th>原始 XOR 项</th><th>平均每输出位</th><th>单输出位最大项</th><th>平衡树深度</th><th>吞吐 @156.25 MHz</th></tr></thead><tbody><tr><td>1 字节/拍</td><td>40</td><td>300</td><td>9.4</td><td>15</td><td>4</td><td>1.25 Gbps</td></tr><tr><td>2 字节/拍</td><td>48</td><td>560</td><td>17.5</td><td>22</td><td>5</td><td>2.5 Gbps</td></tr><tr><td>4 字节/拍</td><td>64</td><td>1,068</td><td>33.4</td><td>42</td><td>6</td><td>5 Gbps</td></tr><tr><td>8 字节/拍</td><td>96</td><td>1,502</td><td>46.9</td><td>59</td><td>6</td><td>10 Gbps</td></tr></tbody></table></div><p> 原始项数不是线性增长，而是随并行度上升逐渐摊薄——因为更多输入位被合并进同一批输出异或式中。8 字节并行的原始项只比 4 字节多约 41%，吞吐却翻倍；代价是输入位从 64 增到 96、最大项数从 42 增到 59。若 6 级 XOR 在目标器件上无法在 6.4 ns 周期内收敛，可以插入一级流水寄存器，把组合深度切半，代价是多 1 拍延迟与 32 个寄存器；对于包尾校验，几拍额外延迟通常可以靠 tlast 后寄存输出吸收，但不能破坏反压与包边界语义。 </p><h2 id="三、从-crc-到-ecc-secded-的-8-位校验与-纠一检二" tabindex="-1">三、从 CRC 到 ECC：SECDED 的 8 位校验与“纠一检二” <a class="header-anchor" href="#三、从-crc-到-ecc-secded-的-8-位校验与-纠一检二" aria-label="Permalink to &quot;三、从 CRC 到 ECC：SECDED 的 8 位校验与“纠一检二”&quot;">​</a></h2><p> CRC 擅长检测突发错误，却不能定位并纠正数据位；BRAM 里的缓存、FIFO 数据需要的是“单比特错自动纠正、双比特错明确检出”，这就是 SECDED（Single Error Correction, Double Error Detection）。对 64 位数据，典型构造是 (72,64)：把 64 个数据位放在 1 到 71 号位置中非 2 的幂的位置，空出的 7 个 2 的幂位置放汉明校验位，再加第 8 位总奇偶校验，使整个 72 位码字具有偶校验。读回时计算 8 位伴随式：全 0 表示无错；总奇偶为 1 且低 7 位指向某位置，表示该位单错，取反即可纠正；总奇偶为 0 而低 7 位非 0，说明发生了双错（不可纠正）。三位错可能落进另一个合法码字而被误纠，这是 SECDED 的理论边界。 </p><p> 在 FPGA 里用 ECC 要同时算存储与延迟两本账。每 64 位数据多存 8 位，存储开销 12.5%，编码效率 88.9%；若 BRAM 原生支持 ECC，通常会把校验位一并存进同一宽度的存储字，读延迟与纠错路径由硬核或 IP 决定；若用软逻辑实现，编码在写路径、译码在读路径，会各加若干级组合逻辑，需要按目标频率决定是否流水。更关键的是错误累积：单比特错若只在读出时纠正、不回写，错误仍留在存储单元中，下一次翻转落在同一字就升级为双错；因此要么在纠错后回写，要么用后台刷洗周期遍历整个存储区，并记录可纠正错误与不可纠正错误计数。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 报文校验与存储纠错方案的边界对比</caption><thead><tr><th>方案</th><th>数据位</th><th>校验位 / 开销</th><th>能纠正</th><th>能检出</th><th>典型用途</th></tr></thead><tbody><tr><td>奇偶校验</td><td>任意</td><td>1 位</td><td>不能</td><td>奇数位错</td><td>低成本总线、缓存提示</td></tr><tr><td>(72,64) SECDED</td><td>64</td><td>8 位，12.5%</td><td>任意单比特错</td><td>双比特错（不可纠正）</td><td>BRAM、FIFO、寄存器文件</td></tr><tr><td>CRC-32C</td><td>报文任意长</td><td>32 位</td><td>不能</td><td>突发错误与大量随机错误模式</td><td>以太网/存储/传输报文完整性</td></tr><tr><td>CRC + 重传</td><td>报文</td><td>32 位 + 协议开销</td><td>靠重传恢复</td><td>高概率检出</td><td>链路层、端到端传输校验</td></tr></tbody></table></div><div class="callout key"><div class="callout-title">CRC 管“包有没有坏”，ECC 管“这一位坏了能不能救”</div><p> CRC 是端到端或链路层的完整性校验，算的是整段报文的线性余数，通常不提供纠错位置；ECC 是按固定长度字做的纠错码，能定位并翻转单比特，但对任意长报文并不经济。二者不是替代关系：报文用 CRC 检出后重传，片内缓存用 ECC 就地纠正，才能各自发挥长处。 </p></div><h2 id="四、可运行-demo-矩阵展开、穷举校验与-secded-单双错" tabindex="-1">四、可运行 Demo：矩阵展开、穷举校验与 SECDED 单双错 <a class="header-anchor" href="#四、可运行-demo-矩阵展开、穷举校验与-secded-单双错" aria-label="Permalink to &quot;四、可运行 Demo：矩阵展开、穷举校验与 SECDED 单双错&quot;">​</a></h2><p> 下面的 Python 脚本只用标准库完成两件事。第一，对 CRC-32C 分别构建 1、2、4、8 字节并行的线性列向量，统计原始 XOR 项、最大项与平衡树深度，并用 8 字节并行矩阵对 20,512 组状态与数据向量与串行参考逐一对拍。第二，构造 (72,64) SECDED 编码器与译码器，穷举 72 个单比特翻转与全部 2,556 对双比特翻转，验证单错全部纠正、双错全部检出。 </p><pre><code># crc_ecc_demo.py —— 并行 CRC-32C 矩阵展开 + (72,64) SECDED 校验（纯标准库）
import random

POLY = 0x82F63B78  # CRC-32C 反射多项式

def crc_bitwise(state, byte):
    for i in range(8):
        fb = (state ^ (byte &gt;&gt; i)) &amp; 1
        state &gt;&gt;= 1
        if fb:
            state ^= POLY
    return state &amp; 0xFFFFFFFF

def build_parallel(width_bytes):
    &quot;&quot;&quot;对 32 位 state + width_bytes 个数据字节的线性映射逐列求真值表。&quot;&quot;&quot;
    def step(state, data):
        for b in range(width_bytes):
            state = crc_bitwise(state, (data &gt;&gt; (8 * b)) &amp; 0xFF)
        return state
    cols = []
    for j in range(32 + 8 * width_bytes):
        s = (1 &lt;&lt; j) if j &lt; 32 else 0
        d = (1 &lt;&lt; (j - 32)) if j &gt;= 32 else 0
        cols.append(step(s, d))
    masks = []
    for i in range(32):
        m = 0
        for j in range(32 + 8 * width_bytes):
            if (cols[j] &gt;&gt; i) &amp; 1:
                m |= 1 &lt;&lt; j
        masks.append(m)
    return cols, masks

def crc_parallel(state, data, width_bytes, cols):
    v = (state &amp; 0xFFFFFFFF) | ((data &amp; ((1 &lt;&lt; (8 * width_bytes)) - 1)) &lt;&lt; 32)
    out = 0
    while v:
        lsb = v &amp; -v
        out ^= cols[lsb.bit_length() - 1]
        v ^= lsb
    return out

def crc_ref(state, data, width_bytes):
    for b in range(width_bytes):
        state = crc_bitwise(state, (data &gt;&gt; (8 * b)) &amp; 0xFF)
    return state

print(&quot;== 1. CRC-32C 并行展开（反射多项式 0x82F63B78） ==&quot;)
print(&quot;并行度   输入位   原始 XOR 项   平均/输出位   最大项   平衡树深度&quot;)
for w in (1, 2, 4, 8):
    _, masks = build_parallel(w)
    terms = [m.bit_count() for m in masks]
    depth = (max(terms) - 1).bit_length()
    print(f&quot;{w:&gt;2} 字节  {32 + 8 * w:&gt;5}   {sum(terms):&gt;9}   {sum(terms) / 32:&gt;9.1f}   {max(terms):&gt;6}   {depth:&gt;8}&quot;)

cols8, _ = build_parallel(8)
random.seed(7)
cases = [(random.getrandbits(32), random.getrandbits(64)) for _ in range(20000)]
cases += [(0, b) for b in range(256)] + [(0xFFFFFFFF, b) for b in range(256)]
mism = sum(crc_parallel(s, d, 8, cols8) != crc_ref(s, d, 8) for s, d in cases)
print(f&quot;8 字节并行：{len(cases)} 组向量（32 位 state + 64 位数据）失配 {mism}&quot;)

# 2) (72,64) SECDED：7 位汉明 + 1 位总奇偶
DATA_POS = [p for p in range(1, 72) if p &amp; (p - 1)]  # 1..71 中非 2 的幂
assert len(DATA_POS) == 64

def ecc_encode(data):
    cw = 0
    syn = 0
    for d in range(64):
        if (data &gt;&gt; d) &amp; 1:
            pos = DATA_POS[d]
            cw |= 1 &lt;&lt; pos
            syn ^= pos
    for k in range(7):
        if (syn &gt;&gt; k) &amp; 1:
            cw |= 1 &lt;&lt; (1 &lt;&lt; k)
    if cw.bit_count() &amp; 1:
        cw |= 1  # bit 0 为总奇偶位
    return cw

def ecc_decode(cw):
    syn = 0
    for p in range(1, 72):
        if (cw &gt;&gt; p) &amp; 1:
            syn ^= p
    overall = cw.bit_count() &amp; 1
    if overall == 0 and syn == 0:
        return &quot;none&quot;, syn
    if overall == 1:
        if syn == 0:
            return &quot;corrected&quot;, 0
        return &quot;corrected&quot;, syn
    return &quot;uncorrectable&quot;, syn

random.seed(11)
single_ok = double_detect = 0
N = 72
for bit in range(N):
    data = random.getrandbits(64)
    cw = ecc_encode(data)
    corrupted = cw ^ (1 &lt;&lt; bit)
    kind, pos = ecc_decode(corrupted)
    if kind == &quot;corrected&quot; and (corrupted ^ (1 &lt;&lt; pos)) == cw:
        single_ok += 1
for a in range(N):
    for b in range(a + 1, N):
        data = random.getrandbits(64)
        cw = ecc_encode(data)
        kind, _ = ecc_decode(cw ^ (1 &lt;&lt; a) ^ (1 &lt;&lt; b))
        if kind == &quot;uncorrectable&quot;:
            double_detect += 1
print(&quot;== 2. SECDED (72,64)：7 位汉明 + 1 位总奇偶 ==&quot;)
print(f&quot;单比特翻转纠正 {single_ok}/72；双比特翻转检出 {double_detect}/{72*71//2}；编码效率 {64/72*100:.1f}%&quot;)</code></pre><p> 在本机用 Python 3 运行，输出如下： </p><pre><code>== 1. CRC-32C 并行展开（反射多项式 0x82F63B78） ==
并行度   输入位   原始 XOR 项   平均/输出位   最大项   平衡树深度
 1 字节     40         300         9.4       15          4
 2 字节     48         560        17.5       22          5
 4 字节     64        1068        33.4       42          6
 8 字节     96        1502        46.9       59          6
8 字节并行：20512 组向量（32 位 state + 64 位数据）失配 0
== 2. SECDED (72,64)：7 位汉明 + 1 位总奇偶 ==
单比特翻转纠正 72/72；双比特翻转检出 2556/2556；编码效率 88.9%</code></pre><p> 这组结果可以直接转成 RTL 架构决策。第一，8 字节并行矩阵的 1,502 个原始 XOR 项对应最大 59 项的 6 级 XOR 树；如果按每级 6 输入 LUT 估算，延迟大致在几纳秒量级，156.25 MHz 下有机会单拍收敛，但必须结合器件与布局实测，必要时插一级流水。第二，20,512 组向量零失配，说明“由基向量求列”的展开方法正确；实际 RTL 生成后仍要用同一脚本对拍位级参考，避免常量打错或位序反转。第三，SECDED 单错 72/72 全部纠正、双错 2,556/2,556 全部检出，验证了伴随式与总奇偶的组合逻辑；12.5% 的存储开销换来单错自愈与双错告警，是缓存与 FIFO 常见的性价比点。第四，8 字节并行矩阵只适合 64 位数据通路；若接口是 32 位或 128 位，应重新生成对应的 4 字节或 16 字节并行矩阵，而不是把 8 字节矩阵截断使用。 </p><h2 id="五、失效反例-crc-算对了包却错了-ecc-报了错却继续用" tabindex="-1">五、失效反例：CRC 算对了包却错了，ECC 报了错却继续用 <a class="header-anchor" href="#五、失效反例-crc-算对了包却错了-ecc-报了错却继续用" aria-label="Permalink to &quot;五、失效反例：CRC 算对了包却错了，ECC 报了错却继续用&quot;">​</a></h2><p><strong>反例一：CRC 约定不一致。</strong>发送端按 CRC-32C、初值 0xFFFFFFFF、输入输出反射、结果异或 0xFFFFFFFF 计算；接收端却按初值 0、不反射实现，或把 FCS 按大端字节序插入而硬件按小端比较。结果是数据完全正确、CRC 永远不过。更隐蔽的是把 CRC 放在包头而不是包尾、或把 tkeep 无效字节也计入，导致短包/非对齐包才出错。排查时把发送端与接收端用同一组固定向量对拍，逐项核对多项式、初值、反射、异或输出、字节序与覆盖范围，并在 RTL 与软件参考模型之间做随机对拍。 </p><p><strong>反例二：CRC 正确，但长度或包尾信息丢失。</strong>CRC 只能证明“收到的数据与发送端参与计算的数据一致”，不能证明“收全了”。某设计把 tlast 或 tkeep 丢了一拍，短包被拼进下一个包，CRC 在拼接后的数据上自然算错；若恰好是尾部的无效字节被当成有效数据，CRC 可能仍然通过。因此校验必须与 tkeep/tlast、包长字段、协议状态机一起检查；对短包和背靠背包，专门覆盖 tkeep 非全有效、单拍包与连续 tlast 场景。 </p><p><strong>反例三：ECC 开了，却把双错当单错纠或忽略不可纠正标志。</strong>某设计用低价简化译码器，只判断“伴随式非零”就按位置取反，没有区分总奇偶；双比特错被误当成单错“纠正”成另一个错字，数据静默损坏。另一些系统把不可纠正错误标志接到计数寄存器后便不再处理，DMA 仍把坏字送进协议栈。正确做法是把“单错纠正并计数、双错置不可纠正标志并触发中断或通道复位”作为两条独立路径验证，并对三错可能误纠的边界有明确系统级策略（如重传或隔离该块存储）。 </p><p><strong>反例四：ECC 校验位未初始化或未随写回更新。</strong>BRAM 上电后内容未定义，若只写数据不写校验位，第一次读就会随机报错；若读-改-写部分字节时只更新数据位而沿用旧校验位，后续读回必然伴随式非零。工程上要把“写数据必写校验、按字写回、上电初始化或先写后读、后台刷洗回写单错”做成不变量，并在仿真里从随机初值与部分写场景开始验证。 </p><h2 id="六、工程落地-从生成矩阵到上板验收" tabindex="-1">六、工程落地：从生成矩阵到上板验收 <a class="header-anchor" href="#六、工程落地-从生成矩阵到上板验收" aria-label="Permalink to &quot;六、工程落地：从生成矩阵到上板验收&quot;">​</a></h2><p> 校验与纠错逻辑的落地可以拆成“选约定—生成—对拍—约束时序—做故障注入”五步。选约定阶段，把多项式、初值、反射、异或输出、位序、字节序、覆盖字段与软件/协议文档逐项锁定；生成阶段，用脚本输出并行矩阵与 RTL 常量，避免手写几百个异或项；对拍阶段，用随机向量与边界向量对比串行参考；时序阶段，按 XOR 深度与目标频率决定是否插流水，并注意流水后要在包尾或反压处对齐有效信号；故障注入阶段，对 CRC 注入单比特与突发翻转确认必错，对 ECC 穷举或随机注入单错、双错、三错，核对纠正、告警与刷洗路径。跨模块集成时，AXI4-Stream 的 tlast/tkeep 语义见<a href="/fpga/02-hdl/axi-stream-packet-pipeline.html">AXI4-Stream 数据包流水线</a>；综合属性与资源推断见<a href="/fpga/02-hdl/synthesis-optimization.html">综合优化与资源推断</a>。 </p><ol class="steps"><li><b>锁定校验约定：</b>把多项式、初值、输入/输出反射、输出异或、位序、字节序、覆盖字段写成一页规范，软件与 RTL 共用。</li><li><b>脚本生成并行矩阵：</b>按数据宽度生成列向量与 XOR 掩码，输出可综合常量；变更宽度或多项式时重新生成，不手工修改。</li><li><b>与参考模型对拍：</b>用全 0、全 1、单比特、随机向量覆盖初值与边界，确认并行结果与串行/软件实现逐位一致。</li><li><b>按频率决定流水：</b>核对 XOR 深度与器件 LUT 延迟，必要时在矩阵中间插寄存器；流水后核对 tlast/tkeep 与反压对齐。</li><li><b>ECC 宽度与初始化：</b>确定按字编码、校验位存放、上电初始化与部分写策略；写路径永远同时更新数据与校验位。</li><li><b>错误路径验收：</b>单错必纠并计数，双错必报不可纠正；确认告警、屏蔽、通道复位或重传策略生效，坏数据不会进入下游。</li><li><b>刷洗与计数观测：</b>后台刷洗单错回写，CE/UE 计数不溢出，长时运行与故障注入下行为可复现。</li><li><b>形式或等价性复核：</b>对生成的并行矩阵与参考 LFSR 做等价性检查或大规模随机对拍，保留脚本、种子与报告。</li></ol><div class="table-wrap"><table class="data"><caption>表 3 · CRC/ECC 验收项与故障注入判据</caption><thead><tr><th>验收项</th><th>注入或测试方法</th><th>期望结果</th></tr></thead><tbody><tr><td>CRC 约定与位序</td><td>固定向量 + 随机向量，对比软件参考</td><td>所有向量逐位一致；短包、非对齐 tkeep、背靠背包均覆盖</td></tr><tr><td>CRC 检错能力</td><td>对报文翻转 1 位、连续突发 2–32 位</td><td>所有注入均被检出（在声明能力范围内）</td></tr><tr><td>ECC 单错纠正</td><td>遍历 72 个单比特位置或随机注入</td><td>全部纠正，CE 计数递增，数据与原始一致</td></tr><tr><td>ECC 双错检出</td><td>遍历 2,556 对双比特位置</td><td>全部报不可纠正，不误纠，不把坏数据交给下游</td></tr><tr><td>部分写与初始化</td><td>上电随机初值后读、按字节部分写</td><td>无随机报错；校验位始终与数据同步</td></tr></tbody></table></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] IEEE Std 802.3</strong>：以太网帧校验序列（FCS）使用的 CRC-32 约定与位序；注意 802.3 FCS 用的是 CRC-32（0x04C11DB7），不是本文示例的 CRC-32C。</li><li><strong>[A] AMD/Xilinx, <em>UltraScale Architecture Memory Resources User Guide</em> (UG573)</strong>：BRAM 的 ECC 支持、校验位存储与读/写行为；7 系列与 UltraScale+ 的具体能力不同，以对应手册为准。</li><li><strong>[B] P. Koopman, <em>Cyclic Redundancy Code (CRC) Polynomial Selection for Embedded Networks</em> (DSN 2004)</strong>：CRC 多项式选择、检错能力与常见约定差异的参考。</li><li><strong>[B] M. Y. Hsiao, <em>A Class of Optimal Minimum Odd-weight-column SEC-DED Codes</em> (IBM Journal of Research and Development, 1970)</strong>：SECDED 码构造与奇权列思想的经典来源。</li><li><strong>[C] W. W. Peterson, E. J. Weldon, <em>Error-Correcting Codes</em> (MIT Press, 2nd ed., 1972)</strong>：线性码、伴随式译码与检错纠错能力界的通用理论。</li><li><strong>[D] 示例与可运行算例</strong>：CRC-32C 并行矩阵与 (72,64) SECDED 为本机 Python 脚本生成并穷举验证的结果；尚未在目标 FPGA 上综合，XOR 深度与吞吐为按逻辑层数的估算，实际 LUT/FF 与最高频率需以实现报告为准。</li></ul><p> 本文给出的 8 字节并行矩阵与 SECDED 译码是“结构示例”，不是可直接替换厂商 ECC IP 的签核结果：实际 BRAM ECC 的码字构造、校验位位置、单错回写与双错上报方式由器件与 IP 决定，不能与本文的 (72,64) 位置编号混用。CRC 的并行宽度、流水级数与复位/初值处理也要按具体协议与数据通路重新生成和验证；文中吞吐按 156.25 MHz 理想周期估算，未计反压、包间气泡与流水延迟。上板前应以脚本对拍、lint、时序报告与故障注入结果共同作为证据。 </p>`,33)])])}const R=e(r,[["render",s]]);export{h as __pageData,R as default};
