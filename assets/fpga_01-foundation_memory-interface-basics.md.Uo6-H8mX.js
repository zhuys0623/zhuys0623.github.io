import{_ as d,o as a,c as n,a6 as D}from"./chunks/framework.CQJJZeXE.js";const C=JSON.parse(`{"title":"外部存储接口基础：DDR、QDR 与 LPDDR 的带宽和时序","description":"DDR 标称带宽只是起点：刷新、行缺失、读写切换与控制器队列深度会把 25.6 GB/s 有效带宽打折。本文拆开 DDR4、LPDDR4X 与 QDR-II+ 的带宽和时序账，并附可运行的 DDR4 命令检查器与 Little's law 并发算例。","frontmatter":{"title":"外部存储接口基础：DDR、QDR 与 LPDDR 的带宽和时序","description":"DDR 标称带宽只是起点：刷新、行缺失、读写切换与控制器队列深度会把 25.6 GB/s 有效带宽打折。本文拆开 DDR4、LPDDR4X 与 QDR-II+ 的带宽和时序账，并附可运行的 DDR4 命令检查器与 Little's law 并发算例。","outline":[2,3]},"headers":[],"relativePath":"fpga/01-foundation/memory-interface-basics.md","filePath":"fpga/01-foundation/memory-interface-basics.md","lastUpdated":1798101588000}`),e={name:"fpga/01-foundation/memory-interface-basics.md"};function o(s,t,r,R,l,i){return a(),n("div",null,[...t[0]||(t[0]=[D(`<header class="doc-head"><div class="eyebrow">FPGA · 01 FOUNDATION · 外部存储接口</div><h1>外部存储接口基础：DDR、QDR 与 LPDDR 的带宽和时序</h1><p class="doc-lead"> 一块采集卡按 DDR4-3200 的 25.6 GB/s 峰值做预算，理论上有三倍余量，实测却在高负载下偶发 FIFO 溢出：数据不是“带宽不够”，而是刷新、行缺失、读写切换和有限在途请求把有效带宽吃掉了。外部存储接口要同时看三本账——阵列与命令时序、控制器调度效率、FPGA 侧接口与校准。本文从 DDR4、LPDDR4X 与 QDR-II+ 的差异讲起，用可运行的带宽账与 DDR4 命令检查器把 25.6 GB/s 如何变成 8–18 GB/s 讲清楚，并给出选型与验证清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-FND-MEM</span><span class="chip">章节：01 基础与器件结构</span><span class="chip">适用：Xilinx 7 Series / UltraScale+ MIG 与 Intel EMIF 外部存储接口；DDR4/LPDDR4X/QDR-II+ 基础</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、ddr-带宽为什么-标称-25-6-实测-12-先把三本账分开" tabindex="-1">一、DDR 带宽为什么“标称 25.6，实测 12”：先把三本账分开 <a class="header-anchor" href="#一、ddr-带宽为什么-标称-25-6-实测-12-先把三本账分开" aria-label="Permalink to &quot;一、DDR 带宽为什么“标称 25.6，实测 12”：先把三本账分开&quot;">​</a></h2><p> DDR4-3200、64 位数据总线的峰值带宽是 <code>3200 MT/s × 8 B = 25.6 GB/s</code>。这个数字只在“每个时钟都传数据、没有刷新、没有换行、没有读写切换”时成立。实际控制器要发激活（ACT）、读（RD）、写（WR）、预充电（PRE）与刷新（REF）命令，数据总线在行缺失与刷新期间会空转；如果控制器同时在途的请求太少，或者访问步长把每个 64 B 请求都打散到不同行，有效带宽会掉到峰值的一半以下。 </p><p> 因此“存储够不够”要从三本账分开算。第一本是阵列账：刷新开销、行缺失的 tRCD/tRP/tRC、读写切换、tCCD 与 bank 冲突；第二本是控制器账：请求队列深度、调度策略、AXI 突发长度、地址映射与 bank 交织；第三本是 FPGA 接口账：MIG/EMIF 校准、DQS 与 DQ 时序、bank 电压、参考时钟与 PCB 走线。很多项目只在第一本账里用峰值乘系数，忽略了第二、第三本，最后把“控制器效率低”误判成“DDR 颗粒不行”或“带宽不够”。 </p><div class="callout key"><div class="callout-title">先算有效带宽，再谈颗粒选型</div><p>把峰值带宽乘以“刷新、换行、读写切换、协议与 ECC”后的效率，得到可持续带宽；再按应用的读写比例、突发长度与访问模式核对。对顺序流（视频帧缓存、采集写盘）效率通常较高；对随机 64 B 访问，行命中率与在途请求数才是决定因素。不要用峰值 25.6 GB/s 直接与需求做比较。</p></div><h2 id="二、存储阵列到接口-行缓冲、刷新与命令时序" tabindex="-1">二、存储阵列到接口：行缓冲、刷新与命令时序 <a class="header-anchor" href="#二、存储阵列到接口-行缓冲、刷新与命令时序" aria-label="Permalink to &quot;二、存储阵列到接口：行缓冲、刷新与命令时序&quot;">​</a></h2><p> DDR SDRAM 的核心是“行缓冲”：每个 bank 有一行被激活到感应放大器中，随后对该行的读写是行命中（row hit），延迟只有 CAS 延迟加突发传输；访问另一行要先预充电再激活（row miss），多出 tRP 与 tRCD。一个 64 位 DDR4-3200 器件的页大小常见为 1 KB（不同位宽与组织不同），即 128 个 64 位数据。顺序访问时，一旦行打开，后续 128 个数据都能命中；随机地址若每次跳到不同行，每个 64 B 请求都要付出一次 ACT/PRE，带宽与延迟同时恶化。 </p><p> 刷新是硬开销。DDR4 要求周期性的刷新命令，8 Gb 器件的 tRFC 典型值在 350 ns 量级，tREFI 为 7.8 µs 量级，仅刷新一项就占约 <code>350 / 7800 ≈ 4.5%</code> 的时间，而且 tRFC 期间该 rank 不能响应访问。多个 rank 可以部分掩盖刷新，但会增加负载与切换成本。再加上读写总线切换（tWTR/tRTW）、同 bank 组与不同 bank 组的列到列间隔（tCCD_L 与 tCCD_S）、以及激活窗口限制（tFAW/tRRD），这些参数共同决定了“命令能不能排满数据总线”。 </p><pre><code>DDR4-3200 64-bit 的带宽扣减（示意，参数取代表性教学值）：
  峰值 = 3200 MT/s × 8 B = 25.6 GB/s
  刷新 = tRFC / tREFI = 350 ns / 7800 ns = 4.49%
  → 扣刷新后上限 24.45 GB/s
  行命中读：CL + BL8 = 13.75 + 2.5 = 16.25 ns
  行缺失读：tRCD + CL + BL8 = 13.75 + 13.75 + 2.5 = 30.0 ns
  Little&#39;s law：在途字节 ≥ 带宽 × 延迟
    25.6 GB/s × 30 ns = 768 B ≈ 12 个 64 B 请求
  若控制器只能维持 4 个 64 B 在途：
    4 × 64 B / 30 ns = 8.53 GB/s（峰值的 33%）
  若可维持 8 个：17.07 GB/s（67%）；16 个：受总线限制回到 25.6 GB/s</code></pre><p> 上面的 Little&#39;s law 算式解释了一个常见现象：颗粒与 PCB 都没问题，但 IP 配置的 Outstanding 深度太小、AXI 读通道没有发够请求，带宽就是上不去。反过来，如果访问模式让行缺失率居高，即使把在途请求加到 16 个，数据总线也会在 ACT/PRE 与刷新期间空转。设计时要同时看“请求并发度”和“行命中率”，而不是只调一个参数。 </p><div class="table-wrap"><table class="data"><caption>表 1：从峰值带宽到有效带宽的五类扣减（条件：64 位 DDR4-3200、单 rank 顺序/随机混合访问；系数为工程数量级，具体以控制器 IP 仿真、厂商效率报告与实测为准）</caption><thead><tr><th>扣减项</th><th>来源</th><th>顺序流典型影响</th><th>随机 64 B 典型影响</th><th>工程动作</th></tr></thead><tbody><tr><td>刷新</td><td>tRFC 占 tREFI 的时间，期间 rank 不响应</td><td>约 4%–5%</td><td>约 4%–5%</td><td>多 rank 交织可部分掩盖；预留余量，不要按 100% 排产</td></tr><tr><td>行缺失</td><td>tRCD + tRP + ACT/PRE 命令占用</td><td>低（长突发行命中）</td><td>高，可达 30%–50%</td><td>地址映射做 bank 交织、提高突发长度、把顺序访问合并成 256 B 以上</td></tr><tr><td>读写切换</td><td>tWTR/tRTW 与总线方向翻转</td><td>中（按帧读写切换少）</td><td>高（细粒度读写交替）</td><td>读写分组批处理；大 FIFO 吸收，避免每几个 beat 切换</td></tr><tr><td>列命令与 bank 冲突</td><td>tCCD_L/tCCD_S、tRRD、tFAW</td><td>低到中</td><td>中到高</td><td>利用不同 bank group 交替；避免同一 bank 连续列访问</td></tr><tr><td>控制器与接口</td><td>队列深度、仲裁、AXI 突发、ECC、校准与刷新调度</td><td>5%–20%</td><td>10%–30%</td><td>读 MIG/EMIF 效率与 ILA 计数；确认 Outstanding 与突发配置</td></tr></tbody></table></div><h2 id="三、ddr、qdr-与-lpddr-的定位-带宽、延迟与功耗" tabindex="-1">三、DDR、QDR 与 LPDDR 的定位：带宽、延迟与功耗 <a class="header-anchor" href="#三、ddr、qdr-与-lpddr-的定位-带宽、延迟与功耗" aria-label="Permalink to &quot;三、DDR、QDR 与 LPDDR 的定位：带宽、延迟与功耗&quot;">​</a></h2><p> 三类存储常被混在一起比较，但它们的适用边界不同。DDR4/DDR5 是容量与成本平衡的主力，靠多 bank、突发与高带宽服务大容量缓存；QDR-II+ 是低延迟、 Deterministic 的 SRAM，读写端口分离、每次访问的延迟固定，适合查找表、交换缓存与需要可预测延迟的流水线；LPDDR4X/LPDDR5 以低功耗与小尺寸见长，常用于移动、边缘与空间受限设备，但封装、布线、刷新与温度管理有额外约束。带宽单位也要统一：DDR 的 MT/s 乘以位宽再除以 8；QDR 要把读、写两个独立 DDR 端口都算进去，同时注意“聚合带宽”不等于单向带宽。 </p><div class="table-wrap"><table class="data"><caption>表 2：DDR4、DDR5、LPDDR4X、LPDDR5 与 QDR-II+ 的带宽与适用边界（条件：典型 64 位 DDR/LPDDR 与 36 位 QDR-II+；数值为理论峰值，实际有效带宽受刷新、协议、控制器与 PCB 影响）</caption><thead><tr><th>类型</th><th>典型速率/位宽</th><th>理论峰值带宽</th><th>延迟与访问特征</th><th>典型使用</th><th>主要约束</th></tr></thead><tbody><tr><td>DDR4-3200</td><td>3200 MT/s × 64 bit</td><td>25.6 GB/s</td><td>行缓冲、突发；行缺失延迟 30 ns 量级</td><td>采集缓存、视频帧存、通用大容量缓存</td><td>刷新、行缺失、读写切换；PCB 走线与端接</td></tr><tr><td>DDR4-2400</td><td>2400 MT/s × 64 bit</td><td>19.2 GB/s</td><td>同上，频率更低</td><td>成本敏感的中等带宽系统</td><td>有效带宽更低；不要用 3200 的经验值套</td></tr><tr><td>DDR5-4800</td><td>4800 MT/s × 64 bit</td><td>38.4 GB/s</td><td>双 32 位子通道、刷新与电源管理更复杂</td><td>新一代高带宽缓存、服务器/加速卡</td><td>电源、训练/校准、控制器 IP 与成本；平台支持决定可用性</td></tr><tr><td>LPDDR4X-4266</td><td>4266 MT/s × 64 bit</td><td>34.13 GB/s</td><td>低电压、低功耗；刷新与温度管理敏感</td><td>移动、边缘计算、空间/功耗受限</td><td>封装与供电、刷新策略、低功耗状态切换</td></tr><tr><td>LPDDR5-6400</td><td>6400 MT/s × 64 bit</td><td>51.2 GB/s</td><td>更高带宽、低电压、动态频率</td><td>高性能边缘、车载与移动平台</td><td>平台与控制器支持、电源完整性与热</td></tr><tr><td>QDR-II+ x36</td><td>36 bit，550 MHz，读/写各 DDR</td><td>79.2 Gbit/s 聚合 ≈ 9.9 GB/s</td><td>低且确定的访问延迟；读写端口独立</td><td>查找表、队列/包缓存、低延迟流水线</td><td>容量小、成本高、引脚多；只适合小容量高速缓存</td></tr></tbody></table></div><p> 注意表中的“LPDDR4X-4266 64 位 34.13 GB/s”与“DDR4-3200 25.6 GB/s”不是同一功耗与成本档位：LPDDR 的 I/O 电压更低、封装更小，适合功耗敏感场景，但可选的 FPGA 接口、控制器 IP 与 PCB 工艺不如 DDR4 通用；QDR-II+ 的 9.9 GB/s 看起来远小于 DDR，但它是 SRAM 的确定性低延迟，对“每个周期都必须立刻返回”的查找场景，DDR 的行缺失与刷新抖动反而不可接受。选型要按应用而非标称带宽排序。 </p><h2 id="四、可运行-demo-带宽账、little-s-law-与-ddr4-命令检查器" tabindex="-1">四、可运行 Demo：带宽账、Little&#39;s law 与 DDR4 命令检查器 <a class="header-anchor" href="#四、可运行-demo-带宽账、little-s-law-与-ddr4-命令检查器" aria-label="Permalink to &quot;四、可运行 Demo：带宽账、Little&#39;s law 与 DDR4 命令检查器&quot;">​</a></h2><p> 下面的脚本只用 Python 标准库，做三件事：计算 DDR4-3200、LPDDR4X-4266 与 QDR-II+ 的理论峰值带宽；按代表性 DDR4-3200 时序算刷新开销、行命中/缺失延迟与不同在途请求数下的带宽；最后用一个简化的命令级时序检查器，验证一段合法命令序列与一段故意违规的序列。时序参数是教学用代表性值，不是任何颗粒的签核规格；真实设计应以 JEDEC 标准与所选颗粒数据手册、控制器 IP 的时序配置为准。 </p><pre><code>&quot;&quot;&quot;外部存储接口：带宽账、DDR4 延迟/并发与命令级时序检查（示意）。&quot;&quot;&quot;
from math import ceil

print(&quot;== 1. 峰值带宽（理论值，不含刷新/换行/协议开销） ==&quot;)
ddr4 = 3200e6 * 8 / 1e9                       # DDR4-3200, 64-bit
lp4 = 4266e6 * 8 / 1e9                        # LPDDR4X-4266, 64-bit
qdr = 36 * 2 * 550e6 * 2 / 1e9               # QDR-II+ x36, 550 MHz, 读/写各 DDR
print(f&quot;DDR4-3200 x64     : 3200 MT/s x 8 B = {ddr4:.2f} GB/s&quot;)
print(f&quot;LPDDR4X-4266 x64  : 4266 MT/s x 8 B = {lp4:.2f} GB/s&quot;)
print(f&quot;QDR-II+ x36 @550M : 36 bit x 2(DDR) x 550 MHz x 2(读写各一) = {qdr*1e9/1e9:.1f} Gbit/s = {qdr/8:.2f} GB/s&quot;)

print(&quot;\\n== 2. DDR4-3200 时序与刷新（教学参数：CL=22, tRCD=22, tRP=22, tRAS=52, tRFC=350 ns, tREFI=7.8 us） ==&quot;)
tCK = 0.625                                   # ns
CL, tRCD, tRP, tRAS = 22 * tCK, 22 * tCK, 22 * tCK, 52 * tCK
tRFC, tREFI = 350.0, 7800.0
row_hit_lat = CL + 4 * tCK                    # 首个数据到 + BL8 共 4 tCK
row_miss_lat = tRCD + CL + 4 * tCK
print(f&quot;tCK={tCK} ns, CL={CL:.2f} ns, tRCD={tRCD:.2f} ns, tRP={tRP:.2f} ns, tRAS={tRAS:.2f} ns&quot;)
print(f&quot;刷新开销 = tRFC/tREFI = {tRFC/tREFI:.2%} -&gt; 理论上限 {ddr4*(1-tRFC/tREFI):.2f} GB/s&quot;)
print(f&quot;行命中读延迟(首个数据~BL8结束) ≈ {row_hit_lat:.2f} ns；行缺失 ≈ {row_miss_lat:.2f} ns&quot;)
bwp = ddr4 * row_miss_lat
print(f&quot;行缺失 Little&#39;s law：25.6 GB/s x {row_miss_lat:.2f} ns = {bwp:.1f} B ≈ {ceil(bwp/64)} 个 64 B 请求在途&quot;)
for q in (4, 8, 16):
    bw = min(q * 64 / row_miss_lat, ddr4)      # B/ns = GB/s
    print(f&quot;  若控制器只能维持 {q:2d} 个 64 B 在途：{bw:.2f} GB/s（峰值 {bw/ddr4:.0%}）&quot;)

print(&quot;\\n== 3. 命令级时序检查（单位 tCK；tRCD=22, tRAS=52, tRP=22, tRC=74, tRFC=560, tCCD_L=8, tCCD_S=4） ==&quot;)
LIM = {&quot;ACT-&gt;RD&quot;: 22, &quot;ACT-&gt;PRE&quot;: 52, &quot;PRE-&gt;ACT&quot;: 22, &quot;ACT-&gt;ACT&quot;: 74,
       &quot;REF-&gt;任何&quot;: 560, &quot;tCCD_L&quot;: 8, &quot;tCCD_S&quot;: 4}
GROUP = {0: 0, 1: 0, 2: 1, 3: 1}             # 4 个 bank 分 2 组（示意）

def check(seq):
    &quot;&quot;&quot;seq: [(cycle, cmd, bank)]；返回违规列表。简化检查器，不含全部 JEDEC 规则。&quot;&quot;&quot;
    errs, last_act, last_pre, last_rd = [], {}, {}, None
    last_ref = -10**9
    for cyc, cmd, bank in seq:
        if cmd == &quot;ACT&quot;:
            if cyc - last_ref &lt; LIM[&quot;REF-&gt;任何&quot;]:
                errs.append(f&quot;t={cyc}: ACT bank{bank} 距 REF 仅 {cyc-last_ref} tCK &lt; {LIM[&#39;REF-&gt;任何&#39;]} (tRFC)&quot;)
            if bank in last_pre and cyc - last_pre[bank] &lt; LIM[&quot;PRE-&gt;ACT&quot;]:
                errs.append(f&quot;t={cyc}: ACT bank{bank} 距 PRE 仅 {cyc-last_pre[bank]} tCK &lt; {LIM[&#39;PRE-&gt;ACT&#39;]} (tRP)&quot;)
            if bank in last_act and cyc - last_act[bank] &lt; LIM[&quot;ACT-&gt;ACT&quot;]:
                errs.append(f&quot;t={cyc}: ACT bank{bank} 距上次 ACT 仅 {cyc-last_act[bank]} tCK &lt; {LIM[&#39;ACT-&gt;ACT&#39;]} (tRC)&quot;)
            last_act[bank] = cyc
        elif cmd == &quot;RD&quot;:
            if bank not in last_act:
                errs.append(f&quot;t={cyc}: RD bank{bank} 之前没有 ACT&quot;)
            elif cyc - last_act[bank] &lt; LIM[&quot;ACT-&gt;RD&quot;]:
                errs.append(f&quot;t={cyc}: RD bank{bank} 距 ACT 仅 {cyc-last_act[bank]} tCK &lt; {LIM[&#39;ACT-&gt;RD&#39;]} (tRCD)&quot;)
            if last_rd is not None:
                pb, pc = last_rd
                lim = LIM[&quot;tCCD_L&quot;] if GROUP[pb] == GROUP[bank] else LIM[&quot;tCCD_S&quot;]
                if cyc - pc &lt; lim:
                    errs.append(f&quot;t={cyc}: RD bank{bank} 距上次 RD(bank{pb}) 仅 {cyc-pc} tCK &lt; {lim} (tCCD)&quot;)
            last_rd = (bank, cyc)
        elif cmd == &quot;PRE&quot;:
            if bank not in last_act:
                errs.append(f&quot;t={cyc}: PRE bank{bank} 之前没有 ACT&quot;)
            elif cyc - last_act[bank] &lt; LIM[&quot;ACT-&gt;PRE&quot;]:
                errs.append(f&quot;t={cyc}: PRE bank{bank} 距 ACT 仅 {cyc-last_act[bank]} tCK &lt; {LIM[&#39;ACT-&gt;PRE&#39;]} (tRAS)&quot;)
            last_pre[bank] = cyc
        elif cmd == &quot;REF&quot;:
            last_ref = cyc
    return errs

good = [(0, &quot;ACT&quot;, 0), (22, &quot;RD&quot;, 0), (30, &quot;RD&quot;, 0), (52, &quot;PRE&quot;, 0), (74, &quot;ACT&quot;, 0),
        (96, &quot;RD&quot;, 0), (104, &quot;RD&quot;, 0), (130, &quot;PRE&quot;, 0), (600, &quot;REF&quot;, 0),
        (1160, &quot;ACT&quot;, 2), (1182, &quot;RD&quot;, 2)]
bad = [(0, &quot;ACT&quot;, 0), (18, &quot;RD&quot;, 0), (50, &quot;PRE&quot;, 0), (70, &quot;ACT&quot;, 0),
       (100, &quot;REF&quot;, 0), (400, &quot;ACT&quot;, 1), (500, &quot;RD&quot;, 1), (502, &quot;RD&quot;, 2)]
for tag, seq in [(&quot;合法序列&quot;, good), (&quot;含违规序列&quot;, bad)]:
    errs = check(seq)
    print(f&quot;{tag}: {len(errs)} 处违规&quot;)
    for e in errs:
        print(&quot;  -&quot;, e)</code></pre><p> 保存为 <code>memory_demo.py</code> 后执行 <code>python memory_demo.py</code>（Python 3.10+，约 0.05 秒）。实际输出： </p><pre><code>== 1. 峰值带宽（理论值，不含刷新/换行/协议开销） ==
DDR4-3200 x64     : 3200 MT/s x 8 B = 25.60 GB/s
LPDDR4X-4266 x64  : 4266 MT/s x 8 B = 34.13 GB/s
QDR-II+ x36 @550M : 36 bit x 2(DDR) x 550 MHz x 2(读写各一) = 79.2 Gbit/s = 9.90 GB/s

== 2. DDR4-3200 时序与刷新（教学参数：CL=22, tRCD=22, tRP=22, tRAS=52, tRFC=350 ns, tREFI=7.8 us） ==
tCK=0.625 ns, CL=13.75 ns, tRCD=13.75 ns, tRP=13.75 ns, tRAS=32.50 ns
刷新开销 = tRFC/tREFI = 4.49% -&gt; 理论上限 24.45 GB/s
行命中读延迟(首个数据~BL8结束) ≈ 16.25 ns；行缺失 ≈ 30.00 ns
行缺失 Little&#39;s law：25.6 GB/s x 30.00 ns = 768.0 B ≈ 12 个 64 B 请求在途
  若控制器只能维持  4 个 64 B 在途：8.53 GB/s（峰值 33%）
  若控制器只能维持  8 个 64 B 在途：17.07 GB/s（峰值 67%）
  若控制器只能维持 16 个 64 B 在途：25.60 GB/s（峰值 100%）

== 3. 命令级时序检查（单位 tCK；tRCD=22, tRAS=52, tRP=22, tRC=74, tRFC=560, tCCD_L=8, tCCD_S=4） ==
合法序列: 0 处违规
含违规序列: 7 处违规
  - t=18: RD bank0 距 ACT 仅 18 tCK &lt; 22 (tRCD)
  - t=50: PRE bank0 距 ACT 仅 50 tCK &lt; 52 (tRAS)
  - t=70: ACT bank0 距 PRE 仅 20 tCK &lt; 22 (tRP)
  - t=70: ACT bank0 距上次 ACT 仅 70 tCK &lt; 74 (tRC)
  - t=400: ACT bank1 距 REF 仅 300 tCK &lt; 560 (tRFC)
  - t=502: RD bank2 之前没有 ACT
  - t=502: RD bank2 距上次 RD(bank1) 仅 2 tCK &lt; 4 (tCCD)</code></pre><p> 输出里有三个可以直接用在评审上的结论。第一，刷新本身只吃掉约 4.5%，但在途请求不足 4 个时带宽只有 8.53 GB/s（峰值 33%）——这时再加颗粒或换更快的速率都救不了，必须提高队列深度、AXI 突发或在控制器侧做读写合并。第二，命令级检查器发现违规序列里 7 处问题：tRCD 少 4 tCK、tRAS 少 2 tCK、tRP 少 2 tCK、tRC 少 4 tCK、REF 后 300 tCK 就 ACT（需 560）、对未激活 bank 发 RD、以及不同 bank 组 RD 间隔只有 2 tCK（需 4）。这些正是“RTL 仿真看不出、上板偶发丢数”的一类时序错误的来源。第三，合法序列说明：只要按 tRCD、tRAS、tRP、tRC、tRFC 与 tCCD 约束排命令，简单的单 bank 序列也能完全无违规。 </p><p> 这个检查器只覆盖了最基本的显式时序，不含 tFAW、tRRD、tWR、tWTR、tRTW、ZQ 校准与温度补偿等完整规则，不能替代厂商内存控制器或验证 IP 的协议检查；它的价值在于把“为什么这个命令序列在仿真里能跑、逻辑分析仪上却报错”讲成可复算的规则。真实项目中，FPGA 侧的 MIG/EMIF 会负责这些时序与校准，工程师要做的是确认 IP 配置、地址映射与接口约束正确，并在系统级留足带宽余量。 </p><h2 id="五、fpga-侧-ip、校准与接口约束" tabindex="-1">五、FPGA 侧：IP、校准与接口约束 <a class="header-anchor" href="#五、fpga-侧-ip、校准与接口约束" aria-label="Permalink to &quot;五、FPGA 侧：IP、校准与接口约束&quot;">​</a></h2><p> Xilinx 7 Series 用 MIG（Memory Interface Generator）生成 DDR3/DDR4/LPDDR2 等控制器与 PHY，UltraScale/UltraScale+ 使用对应架构的 MIG 或 DDR4/LPDDR4 IP；Intel 平台用 EMIF（External Memory Interface）IP。无论哪家，IP 生成器会把引脚分配、DQS 组、参考电压、端接、校准与时钟结构封装成约束与示例工程。常见错误是“自己改引脚约束”或“自己重写输入输出延迟”，破坏了 IP 生成的 DQS 与时钟关系；正确做法是把自定义逻辑放在 AXI 用户侧，物理接口与校准时序交给 IP 与生成约束，最多在 IP 选项中调整位宽、速率、bank 交织与刷新策略。 </p><p> 接口时序上，DDR4 的 DQ 与 DQS 是源同步双向信号，读方向由 DDR 颗粒发 DQS 与数据、FPGA 侧用 IDELAY/IDELAYCTRL 做训练与相位对齐；写方向由 FPGA 发 DQS 与数据。约束需覆盖输入/输出延迟、DQS 与 DQ 的 skew、参考时钟与系统时钟关系；这些应由 IP 的 XDC/SDC 模板提供，而不是手写一个 <code>set_input_delay</code> 了事。下面是一段示意约束，展示 DDR4 源同步接口通常要约束哪些项，实际数值以 IP 生成模板与 PCB 走线延迟为准。 </p><pre><code># 示意 SDC/XDC：DDR4 接口（运行前需替换为实际时钟名、引脚与延迟值）
create_clock -name ddr4_ref_clk -period 0.625 [get_ports sys_clk_p]   # 1.6 GHz 参考，tCK=0.625 ns
# MIG/EMIF 会生成实际的 PHY 时钟、DQS 与内部生成时钟，不应手工重复命名；
# 下面仅示意“接口延迟与异步组”的口径：
set_input_delay  -clock [get_clocks ddr4_dqs] -max 0.35 [get_ports ddr4_dq[*]]
set_input_delay  -clock [get_clocks ddr4_dqs] -min 0.05 [get_ports ddr4_dq[*]]
set_output_delay -clock [get_clocks ddr4_dqs] -max 0.30 [get_ports ddr4_dq[*]]
set_output_delay -clock [get_clocks ddr4_dqs] -min 0.05 [get_ports ddr4_dq[*]]
# 参考时钟与用户时钟的关系由 IP 定义；涉及跨时钟域的 AXI 用户侧按 CDC 规则处理
# 数值仅为示意，不代表任何速率等级或 PCB 的签核值</code></pre><div class="table-wrap"><table class="data"><caption>表 3：DDR4 接口在 FPGA 侧的检查项与常见失效（条件：MIG/EMIF 生成控制器 + 用户 AXI 逻辑；不同 IP 版本选项名略有差异）</caption><thead><tr><th>检查项</th><th>正确做法</th><th>常见错误</th><th>可观测信号</th></tr></thead><tbody><tr><td>引脚与 bank 分配</td><td>按 IP 的 DQS 组与 byte lane 分配，DQ/DQS 同组，参考电压/端接正确</td><td>手工打乱 DQ 与 DQS；bank 电压与端接不匹配</td><td>IP 生成校验、校准状态、读回数据</td></tr><tr><td>校准与训练</td><td>上电后等待校准完成；监控校准状态与错误计数</td><td>复位释放或开始 AXI 访问早于校准完成</td><td>MIG/EMIF 校准状态、错误寄存器、ILA</td></tr><tr><td>时钟与复位</td><td>使用 IP 要求的参考时钟频率与 jitter；按顺序复位</td><td>参考时钟频偏、复位顺序错误、user reset 未接</td><td>PLL/MMCM 锁定、user_reset、校准完成信号</td></tr><tr><td>AXI 突发与队列</td><td>长突发、合理 Outstanding、读写分离；地址映射利于行命中</td><td>每 64 B 一个小请求；队列深度太小；读写碎混</td><td>AXI 性能计数器、实际吞吐、FIFO 水位</td></tr><tr><td>刷新与温度</td><td>按温度范围设置刷新率；高温增加刷新；留带宽余量</td><td>用常温典型刷新率跑高温长期负载</td><td>刷新计时、温度传感器、长时间误码</td></tr><tr><td>约束合法性</td><td>使用 IP 生成的 XDC/SDC；仅追加必要的用户侧约束</td><td>覆盖或删掉 IP 生成的 DQS/输入延迟约束</td><td>check_timing、未约束端点、时序报告</td></tr></tbody></table></div><h2 id="六、失效反例-mig-校准通过-高负载仍溢出" tabindex="-1">六、失效反例：MIG 校准通过，高负载仍溢出 <a class="header-anchor" href="#六、失效反例-mig-校准通过-高负载仍溢出" aria-label="Permalink to &quot;六、失效反例：MIG 校准通过，高负载仍溢出&quot;">​</a></h2><p> 某 8 通道、250 MSPS、16 位采集卡用 DDR4-2400、64 位做连续缓存：原始数据 4 GB/s，主机回读约 1 GB/s，理论需求 5 GB/s，而 DDR4-2400 峰值 19.2 GB/s，按 70% 效率也有 13.4 GB/s，账面余量接近 3 倍。问题出在集成后：采集数据按 64 B 小突发写入，且每个通道的写地址交错落到不同行，行缺失率很高；同时主机回读与写入交替穿插，读写切换频繁。实际有效带宽只有约 6–7 GB/s，FIFO 在长时间高负载下偶发溢出，表现为每隔几秒丢一小段采样。MIG 校准是通过的，IBERT 与 DDR 眼图也没有报错。 </p><p> 定位分三层。第一层看 DDR 侧：用 ILA 抓 AXI 读/写地址与突发长度，发现大量 64 B 单次突发、地址跨行频繁；第二层看控制器效率：对比 AXI 请求速率与实际数据吞吐，算出有效带宽约 6.5 GB/s，低于按 70% 估算的 13.4 GB/s；第三层看时序：把地址映射改成按通道分块连续、加大突发到 256 B、把回读与写入错峰并增加 FIFO，带宽升到约 11 GB/s，溢出消失。根因是三本账里只算了峰值与颗粒参数，没有为访问模式和控制器的实际调度效率留够余量。 </p><p> 第二个反例来自命令时序：某自定义 DDR 控制器在仿真里功能正确，但偶尔出现读回数据错位；用上面的命令检查器对照实测抓到的命令序列，发现读命令在 ACT 后仅 18 tCK 就发出（tRCD 需 22），并且刷新后 300 tCK 就重新 ACT（tRFC 需 560）。这些违规在门级仿真里未覆盖、在常温下只表现为极低概率的错位，直到高温才暴露。修复是把命令生成改为带显式计时器的状态机，并把时序参数做成与温度/速率相关的配置；之后用命令检查器对随机激励做了 10 万条序列回归，零违规上线。这个案例是按公开时序构造的演示，不指向特定厂商 IP。 </p><div class="table-wrap"><table class="data"><caption>表 4：外部存储接口常见失效与定位路径（条件：FPGA + 外部 DDR/LPDDR/QDR；按“校准/链路正常但系统异常”的场景归纳）</caption><thead><tr><th>现象</th><th>可能根因</th><th>验证手段</th><th>对策</th></tr></thead><tbody><tr><td>校准失败或不稳定</td><td>参考时钟、复位、DQS 组分配、Bank 电压、端接、PCB 走线</td><td>校准状态、参考时钟波形、MIG/EMIF 报告、check_timing</td><td>按 IP 模板重分配引脚与约束；检查电源与 PCB；重做校准顺序</td></tr><tr><td>低负载正常，高负载丢数</td><td>有效带宽不足：行缺失、队列浅、突发短、读写交替</td><td>AXI 性能计数、ILA 抓突发长度与地址、FIFO 水位</td><td>长突发、连续地址、增加 Outstanding、读写分离与深 FIFO</td></tr><tr><td>读回数据偶发错位/错字节</td><td>tRCD/tRFC/tCCD 等命令时序违规或 DQS 对齐</td><td>命令级检查器、ILA 抓命令、不同温度复现</td><td>修正时序状态机与参数；必要时降低速率；用 IP 的 PHY</td></tr><tr><td>高温下误码或校准失败</td><td>刷新率不足、时序随温度漂移、供电噪声</td><td>温箱 + 误码/重传计数、电源纹波、刷新配置</td><td>提高刷新率与余量、优化电源与散热、重新校准</td></tr><tr><td>换颗粒或批次后不兼容</td><td>时序参数、页大小、组织、ODT/驱动配置不同</td><td>读回 ID、对比数据手册、交叉换件</td><td>把颗粒参数纳入配置与验证矩阵；不要硬编码一条时序</td></tr><tr><td>QDR 读写混用丢包</td><td>把聚合带宽当成单向带宽；端口仲裁与字节序</td><td>分离读写计数、核对端口定义与时序</td><td>分别按读、写端口预算；验证仲裁与顺序</td></tr></tbody></table></div><h2 id="七、检查清单与决策表" tabindex="-1">七、检查清单与决策表 <a class="header-anchor" href="#七、检查清单与决策表" aria-label="Permalink to &quot;七、检查清单与决策表&quot;">​</a></h2><ol class="steps"><li><strong>先定访问模式</strong>：顺序流、随机 64 B、读写比例与突发长度；按最坏模式算，而不是按平均值。</li><li><strong>把带宽扣减列全</strong>：刷新、行缺失、读写切换、tCCD、控制器开销与 ECC；每项写清来源与假设。</li><li><strong>核对 Little&#39;s law</strong>：按延迟与目标带宽算在途字节与请求数，确认控制器 Outstanding 与 AXI 并发够。</li><li><strong>地址映射做 bank 交织</strong>：让连续访问分布到不同 bank/bank group；同时保留足够长的页内突发提高行命中。</li><li><strong>选型看有效带宽而非峰值</strong>：DDR4/DDR5、LPDDR4X/5 与 QDR-II+ 的功耗、容量、延迟与平台支持一起比较。</li><li><strong>IP 与约束交给生成器</strong>：用 MIG/EMIF 生成引脚、PHY 与约束；只改必要选项，不手工破坏 DQS 关系。</li><li><strong>校验命令时序</strong>：用检查器或验证 IP 覆盖 tRCD、tRAS、tRP、tRC、tRFC、tCCD 与读写切换；随机序列回归。</li><li><strong>覆盖 PVT 与最坏颗粒</strong>：高温高负载、不同批次、最长走线与最差供电下长时间跑；记录重传与误码。</li><li><strong>留可观测性</strong>：ILA/AXI 性能计数、校准状态、刷新与 FIFO 水位要能在现场读出。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><div class="rel-links"><a href="/fpga/01-foundation/fpga-architecture.html">FPGA 架构：从 LUT 到可编程互连</a><a href="/fpga/01-foundation/fpga-selection-cost.html">FPGA 选型、容量与成本</a><a href="/fpga/01-foundation/serdes-phy-basics.html">SerDes 物理层基础</a><a href="/fpga/03-xilinx/mig-ddr.html">Xilinx MIG 与 DDR 接口</a><a href="/fpga/04-altera/external-memory.html">Altera 外部存储接口</a><a href="/fpga/01-foundation/">返回 01 基础与器件结构</a></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文是截至 2026-12 的公开资料与工程方法整理。DDR4-3200 的 25.6 GB/s、刷新 4.49%、行延迟与 Little&#39;s law 数值均为按代表性参数构造的教学算例，不对应具体颗粒、板卡或 IP 的签核结论；实际时序参数、刷新周期、页大小、ODT/驱动与控制器效率必须以 JEDEC 标准、颗粒数据手册和 MIG/EMIF 版本为准。QDR-II+ 的聚合带宽计算按“读写各一个 DDR 端口”的常见组织估算，具体器件端口结构以厂商数据手册为准。 </p><div class="sources"><ol><li>JEDEC JESD79-4《DDR4 SDRAM Standard》（B）：DDR4 命令、时序参数（tRCD/tRP/tRAS/tRC/tRFC/tREFI/tCCD 等）与刷新机制；具体速度等级与参数以标准版本与颗粒数据手册为准。</li><li>JEDEC JESD79-5《DDR5 SDRAM Standard》与 JESD209-5《LPDDR5 Standard》、JESD209-4《LPDDR4 Standard》（B）：DDR5/LPDDR 系列带宽、刷新、低功耗与训练相关定义；本文仅引用公开概念与带宽换算。</li><li>AMD/Xilinx，《7 Series FPGAs Memory Interface Solutions》UG586（B）：MIG 架构、校准、DQS/DQ 分配与用户接口；具体 IP 选项与约束以所用版本为准。</li><li>AMD/Xilinx，《UltraScale Architecture Memory Resources User Guide》UG573 与《Zynq UltraScale+ Device Technical Reference Manual》相关存储章节（A/B）：BRAM/URAM 与存储接口资源；不把某一封装的参数外推到全系列。</li><li>Intel/Altera，《External Memory Interface Handbook》与 EMIF IP 用户指南（A/B，文档编号随版本变化）：DDR4/LPDDR 控制器、校准与接口约束；本文不引用未核实编号。</li><li>Infineon/Cypress 等 QDR-II+ SRAM 数据手册（A）：读写端口定义、速率与聚合带宽；具体型号与最高频率以所选器件手册为准。</li><li>本文构造算例与 Python 检查器（D）：带宽账、Little&#39;s law、命令序列与失效案例均为教学演示，不构成存储选型或时序签核依据。</li></ol></div>`,39)])])}const u=d(e,[["render",o]]);export{C as __pageData,u as default};
