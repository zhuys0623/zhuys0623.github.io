import{_ as e,o as d,c as a,a6 as n}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"SerDes 物理层基础：PMA/PCS、编码、均衡与眼图","description":"从并串转换、8b/10b、64b/66b 到 CTLE/DFE 与眼图，建立收发器链路预算和板级调试的共同语言。文末用一个 10.3125 Gbit/s 的 Python 眼图模型，量化信道损耗、CTLE 均衡与 1-tap DFE 对眼高的各自贡献、适用边界与失效场景。","frontmatter":{"title":"SerDes 物理层基础：PMA/PCS、编码、均衡与眼图","description":"从并串转换、8b/10b、64b/66b 到 CTLE/DFE 与眼图，建立收发器链路预算和板级调试的共同语言。文末用一个 10.3125 Gbit/s 的 Python 眼图模型，量化信道损耗、CTLE 均衡与 1-tap DFE 对眼高的各自贡献、适用边界与失效场景。","outline":[2,3]},"headers":[],"relativePath":"fpga/01-foundation/serdes-phy-basics.md","filePath":"fpga/01-foundation/serdes-phy-basics.md","lastUpdated":1798101588000}'),r={name:"fpga/01-foundation/serdes-phy-basics.md"};function s(i,t,l,o,p,h){return d(),a("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">FPGA · 01 FOUNDATION · 高速串行链路</div><h1>SerDes 物理层基础：PMA/PCS、编码、均衡与眼图</h1><p class="doc-lead"> 高速链路不通时，最容易陷入“把协议 IP 换个版本再试”的循环：IBERT 显示误码，眼图看起来也开着，却不知道问题在编码、信道、均衡还是时钟恢复。SerDes 的调试语言必须从 UI、奈奎斯特频率、插损与均衡量建立起来：先分清 PMA 与 PCS 各管什么，再算编码开销和带宽，最后把发送摆幅、信道损耗、CTLE 与 DFE 折算成眼高和误码余量。本文用 10.3125 Gbit/s NRZ 链路做完整推导与可运行仿真，并给出板级 bring-up 的检查清单。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-FND-SERDES</span><span class="chip">章节：01 基础与器件结构</span><span class="chip">适用：Xilinx 7 Series GTX/GTH/GTY、UltraScale+ GTH/GTY 与 Intel Arria 10 / Stratix 10 / Agilex 收发器基础</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、链路不通时-先别看协议栈-从-ui-和眼图说起" tabindex="-1">一、链路不通时，先别看协议栈：从 UI 和眼图说起 <a class="header-anchor" href="#一、链路不通时-先别看协议栈-从-ui-和眼图说起" aria-label="Permalink to &quot;一、链路不通时，先别看协议栈：从 UI 和眼图说起&quot;">​</a></h2><p> 一条 10.3125 Gbit/s 的背板链路在实验室用短电缆跑 IBERT 一切正常，装进机箱、换上 1 m 背板后开始出现偶发 CRC 错，重传率在高温下上升。现场的第一反应通常是“换协议 IP 版本”“把时钟从 156.25 MHz 换成 161.1328125 MHz 试试”，或者“降低线速率”。但真正的问题往往在物理层账本里：发送端摆幅够不够、信道在奈奎斯特频率损耗了多少、CTLE 有没有开、DFE 抽头是否收敛、参考时钟相位噪声多大、连接器与过孔引入了多少反射与串扰。 </p><p> 理解这些问题的共同起点是单位间隔（UI，Unit Interval）。10.3125 Gbit/s NRZ 的 UI 是 <code>1 / 10.3125e9 ≈ 96.97 ps</code>，奈奎斯特频率是线速率的一半，即 5.156 GHz。发送端每 96.97 ps 送出一个符号，接收端要在眼图张开的窗口里决定它是 0 还是 1；任何让眼图在时间或幅度上变窄的因素，都会折算成误码率。眼图不是“好看不好看”的示波器截图，而是发送摆幅、信道损耗、均衡、噪声、抖动与串扰共同作用后的结果。 </p><div class="callout key"><div class="callout-title">调 SerDes 前先算三个数</div><p>第一，线速率对应的 UI 与奈奎斯特频率；第二，编码开销折算后的有效净荷；第三，信道在奈奎斯特频率的插入损耗与接收端可用的均衡量。三个数算完，才能判断该调发送预加重、开 CTLE/DFE、换连接器，还是换更低损耗的板材或降速。</p></div><h2 id="二、pma-与-pcs-模拟前端和数字编码的分工" tabindex="-1">二、PMA 与 PCS：模拟前端和数字编码的分工 <a class="header-anchor" href="#二、pma-与-pcs-模拟前端和数字编码的分工" aria-label="Permalink to &quot;二、PMA 与 PCS：模拟前端和数字编码的分工&quot;">​</a></h2><p> 收发器通常分成 PMA（Physical Medium Attachment，物理介质连接子层）与 PCS（Physical Coding Sublayer，物理编码子层）。PMA 处理电气与时钟：并串转换（serializer）、串并转换（deserializer）、发送驱动与摆幅、接收前端、连续时间线性均衡（CTLE）、判决反馈均衡（DFE）、时钟数据恢复（CDR）以及锁相环。PCS 处理数字编码与帧：8b/10b 或 64b/66b 编解码、加扰、同步头锁定、通道对齐、时钟补偿、gearbox，以及某些协议里的 RS-FEC。 </p><p> 分层的意义在于问题定位：如果 IBERT 在近端环回（TX 直接到 RX，或极短电缆）都过不了，先查参考时钟、复位、PLL 锁定、极性、lane 映射与收发器配置；如果环回正常，插上背板后才出错，问题在信道与均衡、连接器、串扰或 CDR 带宽；如果误码表现为整块数据丢失或通道绑定失败，则要查 PCS 的对齐、同步头锁定与多 lane 去偏斜。把“物理层眼图”和“PCS 块锁定”分开看，比盲目更换 IP 版本高效得多。 </p><div class="table-wrap"><table class="data"><caption>表 1：SerDes 各层的职责、可观测信号与常见问题（条件：典型 FPGA 高速收发器，具体原语与可观察手段以所用器件收发器手册为准）</caption><thead><tr><th>层次</th><th>主要功能</th><th>可观测信号/手段</th><th>常见问题</th></tr></thead><tbody><tr><td>PMA 发送</td><td>并串转换、驱动、摆幅与预加重</td><td>差分摆幅、IBERT 近端环回、TX 眼图</td><td>摆幅设置过小、预加重不合适、参考时钟未锁定、极性反接</td></tr><tr><td>PMA 接收</td><td>前端、CTLE/DFE、CDR、采样</td><td>眼图扫描、CDR 锁定、均衡自适应状态</td><td>CTLE 欠均衡或过均衡、DFE 不收敛、CDR 带宽不匹配</td></tr><tr><td>PCS 编码</td><td>8b/10b、64b/66b、128b/130b、加扰</td><td>PCS 状态、块锁定、编码错误计数</td><td>编码模式配置不匹配、同步头失锁、scrambler 未同步</td></tr><tr><td>PCS 对齐</td><td>字对齐、通道绑定、时钟补偿</td><td>通道去偏斜状态、FIFO 水位、对齐标志</td><td>通道间偏斜超限、弹性缓冲溢出/欠载、去偏斜未完成</td></tr><tr><td>协议/链路层</td><td>MAC、PCIe 数据链路、TLP/帧、FEC</td><td>CRC 错、重传、LTSSM 状态、FEC 纠正计数</td><td>把物理误码误判为协议 bug；FEC 掩盖了余量不足</td></tr></tbody></table></div><h2 id="三、编码与线路速率-8b-10b、64b-66b-与-128b-130b-的账" tabindex="-1">三、编码与线路速率：8b/10b、64b/66b 与 128b/130b 的账 <a class="header-anchor" href="#三、编码与线路速率-8b-10b、64b-66b-与-128b-130b-的账" aria-label="Permalink to &quot;三、编码与线路速率：8b/10b、64b/66b 与 128b/130b 的账&quot;">​</a></h2><p> 高速串行链路不能直接传任意原始比特流：需要保证足够的跳变供 CDR 提取时钟，维持直流平衡，并在接收端找到块边界。8b/10b 把 8 位数据映射成 10 位码字，保证游程与直流平衡，代价是 20% 的编码开销；64b/66b 用 2 位同步头加 64 位数据，再经加扰，开销降到 3.125%；PCIe Gen3 以后使用的 128b/130b 把 128 位数据加 2 位同步头，开销约 1.5625%。开销不是“协议效率”的小数点，它直接决定同样线速率下能拿到多少净荷带宽。 </p><p> 以 10.3125 Gbit/s 线速率为例：若用 8b/10b，有效净荷只有 <code>10.3125 × 8/10 = 8.25 Gbit/s</code>；若用 64b/66b，净荷为 <code>10.3125 × 64/66 = 10.0 Gbit/s</code>，正好对应 10GBASE-R 的 10 Gbit/s MAC 速率。PCIe 也类似：Gen3 每 lane 8 GT/s、128b/130b 编码，有效约 7.877 Gbit/s；Gen4 16 GT/s 约 15.75 Gbit/s；Gen5 32 GT/s 约 31.5 Gbit/s。把这些数字记住，比记住“PCIe 3.0 是 8G”更有用：算 DMA 带宽时用的是编码后的净荷，扣掉 TLP 开销后还会更低。 </p><pre><code>常见编码与净荷折算（R = 线速率/符号率，注意区分 Gbit/s 与 GB/s）：
  8b/10b  : 开销 20.00%；用于 PCIe Gen1/2、SATA、部分显示与早期 10G 接口
  64b/66b : 开销  3.03%；用于 10GBASE-R、25G/100G 以太网等
  128b/130b: 开销 1.54%；用于 PCIe Gen3/4/5
  例：10.3125 Gbit/s 线速率
      8b/10b  -&gt; 8.25 Gbit/s 净荷
      64b/66b -&gt; 10.00 Gbit/s 净荷
  例：PCIe Gen3 x8
      8 GT/s × 8 lane = 64 GT/s；×128/130 ≈ 63.0 Gbit/s ≈ 7.88 GB/s（编码后）
      再扣 TLP 头、DLLP、ACK/NAK 与流控，有效负载通常还要再打折
  例：25G 以太网
      25.78125 Gbit/s × 64/66 = 25.0 Gbit/s MAC 速率
  注意：PAM4 一个符号携带 2 bit，同样 baud 下比特率翻倍，但眼高只剩约 1/3，
        同 BER 下信噪比代价约 9.5 dB 量级，需要更强 FEC 与均衡。</code></pre><div class="table-wrap"><table class="data"><caption>表 2：常见线路编码的适用协议与工程边界（条件：截至 2026-12 的主流标准；具体编码、加扰、同步头与 FEC 组合以 IEEE 802.3、PCI-SIG 与所用 IP 手册为准）</caption><thead><tr><th>编码</th><th>开销</th><th>典型协议</th><th>同步/对齐方式</th><th>工程注意</th></tr></thead><tbody><tr><td>8b/10b</td><td>20.00%</td><td>PCIe Gen1/2、SATA、USB 3.x、部分显示接口</td><td>逗号（comma）字符与 running disparity</td><td>开销大；需正确配置 comma 检测与极性；老 IP 常见</td></tr><tr><td>64b/66b</td><td>3.03%</td><td>10GBASE-R、25G/100G 以太网等</td><td>2 位同步头（01/10）+ 加扰 + 块锁定状态机</td><td>同步头失锁会整块丢数；注意 gearbox 与时钟补偿</td></tr><tr><td>128b/130b</td><td>1.54%</td><td>PCIe Gen3/4/5 等</td><td>2 位同步头 + 加扰 + 块对齐</td><td>Gen3 以上链路训练与均衡更复杂，LTSSM 状态要看</td></tr><tr><td>PAM4（多电平）</td><td>按帧而定</td><td>高速以太网、部分 SerDes 互连</td><td>多眼、FEC 与更强 DSP 均衡</td><td>SNR 代价高；不能用 NRZ 的经验直接套</td></tr></tbody></table></div><h2 id="四、均衡与信道-ctle、dfe-与插入损耗预算" tabindex="-1">四、均衡与信道：CTLE、DFE 与插入损耗预算 <a class="header-anchor" href="#四、均衡与信道-ctle、dfe-与插入损耗预算" aria-label="Permalink to &quot;四、均衡与信道：CTLE、DFE 与插入损耗预算&quot;">​</a></h2><p> 信道不是理想导线。PCB 走线、过孔、连接器、封装与线缆都呈现低通特性：频率越高损耗越大，同时带来反射、串扰与群延时失真。工程上用 S 参数（S21 插入损耗、S11 回波损耗）描述信道，在奈奎斯特频率（NRZ 为线速率的一半）读出插损，是链路预算最常用的一阶指标。铜背板在 5 GHz 附近可能有 10–20 dB 以上的插损；超过 15–20 dB 后，单靠发送摆幅和接收灵敏度通常不够，需要均衡。 </p><p> CTLE（连续时间线性均衡）在模拟前端抬高高频分量、衰减低频，相当于一个高通或零极点补偿网络；DFE（判决反馈均衡）则用已经判决出的历史符号，按后光标系数加权后从当前采样中减去，专门消除由信道长尾造成的后光标 ISI。发送端还可以做预加重/去加重（pre-emphasis/de-emphasis），在发送时预先预失真。三者的分工不同：CTLE 压高频损耗但会抬高噪声，DFE 针对已判决符号的 ISI 且不放大高频噪声，预加重在发送端牺牲低频摆幅换高频摆幅。 </p><p> 均衡不是“开得越大越好”。CTLE 过强会放大高频噪声与串扰，也会改变眼图最佳采样相位；DFE 抽头数量有限，只能处理主光标之后有限个后光标，不能消除前光标 ISI（前光标需要 CTLE 或 TX 预加重配合）；自适应均衡在训练序列上收敛，业务数据模式变化时可能失配。工程上应把“信道奈奎斯特损耗、CTLE 高频提升、DFE 抽头数与残余 ISI、噪声与抖动”放在同一张链路预算表中，而不是只看示波器上眼图是否张开。 </p><div class="table-wrap"><table class="data"><caption>表 3：10.3125 Gbit/s 背板链路预算构造算例（条件：一阶 RC 信道 -3 dB 带宽 1.2 GHz，奈奎斯特 5.156 GHz，TX 800 mVpp 差分，CTLE 2 抽头、奈奎斯特提升 6.02 dB，1-tap DFE；数值来自本文仿真，仅用于方法演示）</caption><thead><tr><th>项目</th><th>数值</th><th>说明</th></tr></thead><tbody><tr><td>线速率 / UI</td><td>10.3125 Gbit/s / 96.97 ps</td><td>NRZ，奈奎斯特频率 5.156 GHz</td></tr><tr><td>发送差分摆幅</td><td>800 mVpp（±400 mV）</td><td>示意值；实际按标准与器件摆幅设置</td></tr><tr><td>信道奈奎斯特损耗</td><td>12.89 dB</td><td>一阶 RC 近似；真实背板需看 S21 曲线</td></tr><tr><td>CTLE 奈奎斯特提升</td><td>6.02 dB</td><td>2 抽头高通近似；同时放大高频噪声</td></tr><tr><td>未均衡眼高</td><td>32.7 mV（眼宽 6.2% UI）</td><td>1%/99% 分位；接近闭合，无时序余量</td></tr><tr><td>CTLE 后眼高</td><td>36.2 mV（眼宽 9.4% UI）</td><td>单独 CTLE 收益有限：信道长尾 ISI 仍存在</td></tr><tr><td>脉冲后光标</td><td>h1/h0 = 0.47，h2/h0 = 0.23</td><td>主光标 h0 = 209.7 mV；h1 约 98.7 mV</td></tr><tr><td>CTLE + 1-tap DFE 眼高</td><td>225.5 mV（眼宽 37.5% UI）</td><td>DFE 减去前一个符号的后光标；h2 残余仍在</td></tr><tr><td>输入等效噪声</td><td>6 mV RMS</td><td>模型假设；未含抖动、串扰与 CDR 相位噪声</td></tr></tbody></table></div><p> 这张表最容易误读的是“CTLE 只把眼高从 32.7 mV 提到 36.2 mV，似乎没用”。在这个模型里，信道 -3 dB 带宽只有 1.2 GHz，长尾后光标占比高（h1/h0=0.47），2 抽头 CTLE 只提供了 6 dB 的奈奎斯特提升，无法把信道逆平坦；真正把眼打开的是 1-tap DFE 对第一后光标的抵消。如果信道更差（例如 16 dB 以上），1-tap DFE 也不够，需要更多抽头、更强 CTLE 或更低损耗的走线。反过来，如果信道只有 6–8 dB 损耗，开很强的 CTLE 反而可能因噪声与过冲让眼图变差。均衡量与信道要匹配，而不是固定一套参数打天下。 </p><h2 id="五、可复算实例-10-3125-gbit-s-链路的眼图仿真" tabindex="-1">五、可复算实例：10.3125 Gbit/s 链路的眼图仿真 <a class="header-anchor" href="#五、可复算实例-10-3125-gbit-s-链路的眼图仿真" aria-label="Permalink to &quot;五、可复算实例：10.3125 Gbit/s 链路的眼图仿真&quot;">​</a></h2><p> 下面的 Python 脚本用 numpy 实现一个最小可复算的 NRZ 链路模型：随机比特序列上采样 32 倍、经过一阶 RC 信道、加入高斯噪声、用 2 抽头高通近似 CTLE，再用理想判决的 1-tap DFE 减去前一符号的后光标；随后扫描 32 个采样相位，取眼高最大的相位，输出 1%/99% 分位眼高与眼宽比例。脚本不依赖任何 EDA 或硬件，约数秒跑完，适合用来理解“损耗—均衡—眼图”的敏感度，但不能替代 IBIS-AMI、抖动/BER 或模板签核。 </p><pre><code>&quot;&quot;&quot;10.3125 Gbit/s NRZ 链路：编码开销、UI/奈奎斯特与 CTLE + 1-tap DFE 眼图示意。
numpy 实现：一阶 RC 信道 + 2 抽头 CTLE 近似 + 理想判决的 1-tap DFE。
这是链路预算教学模型，不是 IBIS/AMI 或厂商 SerDes 的签核仿真。&quot;&quot;&quot;
import numpy as np

RATE = 10.3125e9                    # 10GBASE-R 线速率（bit/s）
UI_NS = 1e9 / RATE                  # UI，纳秒
S = 32                              # 每 UI 采样点数
F_3DB_GHZ = 1.2                     # 信道 -3 dB 带宽（示意）
BOOST = 0.5                         # CTLE 高频提升参数 a：H(pi)=1+2a
LAUNCH_MVPP = 800.0                 # 差分发送摆幅（mVpp），幅度 ±400 mV
NOISE_MV = 6.0                      # 输入等效噪声 RMS（mV）
BITS = 1 &lt;&lt; 15                      # 32768 bit 伪随机序列

rng = np.random.default_rng(20261224)
bits = rng.integers(0, 2, BITS).astype(np.int8) * 2 - 1

print(&quot;== 1. 线速率与编码开销 ==&quot;)
for name, ovh, payload in [(&quot;8b/10b&quot;, 10/8, RATE * 8 / 10), (&quot;64b/66b&quot;, 66/64, RATE * 64 / 66)]:
    print(f&quot;{name:&lt;7}: 开销 {100*(1-1/ovh):5.2f}% ；10.3125 Gbit/s 线速率下净荷 {payload/1e9:.3f} Gbit/s&quot;)
print(f&quot;10.3125 Gbit/s NRZ: UI = {UI_NS*1000:.2f} ps, 奈奎斯特频率 = {RATE/2/1e9:.3f} GHz&quot;)

ts = UI_NS / S * 1e-9               # 秒/样本
fc = F_3DB_GHZ * 1e9
a_ch = np.exp(-2 * np.pi * fc * ts)
h_ch = (1 - a_ch) * a_ch ** np.arange(int(8 * S))   # 8 UI 冲激响应截断

tx = np.repeat(bits.astype(float), S) * (LAUNCH_MVPP / 2)
# full 卷积：索引 m 的采样主要对应 tx[m]，避免 &#39;same&#39; 的中心偏移
y_raw = np.convolve(tx, h_ch, mode=&quot;full&quot;)

# 2 抽头 CTLE：y[n] = (1+a)x[n] - a x[n-1]，DC 增益 1，奈奎斯特增益 1+2a
def ctle(x):
    return (1 + BOOST) * x - BOOST * np.roll(x, 1)

y_raw_n = y_raw + rng.normal(0, NOISE_MV, len(y_raw))   # 噪声在信道后、CTLE 前
y_ctle_n = ctle(y_raw_n)

# 单比特（1 UI 宽）脉冲响应：用于估计主光标与后光标 h1
pulse = np.zeros(S * 12)
pulse[S:S + S] = LAUNCH_MVPP / 2
p_raw = np.convolve(pulse, h_ch, mode=&quot;full&quot;)[:S * 12]
p_ctle = ctle(p_raw)


def best_eye(wave, h1=0.0):
    &quot;&quot;&quot;扫描采样相位，返回 (最佳眼高, 眼宽比例, 最佳相位)。&quot;&quot;&quot;
    best = (-1e9, 0.0, 0)
    for ph in range(S):
        idx = np.arange(S, (BITS - 2) * S, S) + ph   # 采样 k=1..BITS-3
        smp = wave[idx].copy()
        if h1:
            smp = smp - h1 * bits[0:len(smp)]   # 1-tap DFE：减去上一 bit 的后光标
        cur = bits[1:len(smp) + 1]
        hi, lo = smp[cur == 1], smp[cur == -1]
        h = np.percentile(hi, 1) - np.percentile(lo, 99)
        if h &gt; best[0]:
            width = 0
            for q in range(S):
                idxq = np.arange(S, (BITS - 2) * S, S) + q
                sq = wave[idxq].copy()
                if h1:
                    sq = sq - h1 * bits[0:len(sq)]
                cq = bits[1:len(sq) + 1]
                if np.percentile(sq[cq == 1], 1) - np.percentile(sq[cq == -1], 99) &gt; 0:
                    width += 1
            best = (h, width / S, ph)
    return best


print(&quot;\\n== 2. 三种接收条件（扫描 32 个采样相位，取眼高最大的相位） ==&quot;)
h_raw, w_raw, ph_raw = best_eye(y_raw_n)
print(f&quot;raw      : 眼高 {h_raw:7.1f} mV, 眼宽 {w_raw*100:5.1f}% UI, 最佳相位 {ph_raw:2d}/{S}&quot;)
h_ctle, w_ctle, ph_ctle = best_eye(y_ctle_n)
print(f&quot;CTLE     : 眼高 {h_ctle:7.1f} mV, 眼宽 {w_ctle*100:5.1f}% UI, 最佳相位 {ph_ctle:2d}/{S}&quot;)

# 用 CTLE 眼图最佳相位处的脉冲响应提取后光标（脉冲起点 S，采样点 = S + 相位）
h1_ctle = p_ctle[S + ph_ctle + S]      # p_ctle 幅度已是 400 mV，直接取后光标绝对幅度
h0_ctle = p_ctle[S + ph_ctle]
h2_ctle = p_ctle[S + ph_ctle + 2 * S]
h_dfe, w_dfe, ph_dfe = best_eye(y_ctle_n, h1=h1_ctle)
print(f&quot;CTLE+DFE : 眼高 {h_dfe:7.1f} mV, 眼宽 {w_dfe*100:5.1f}% UI, 最佳相位 {ph_dfe:2d}/{S}, h1={h1_ctle:.1f} mV&quot;)
print(f&quot;脉冲响应主光标 h0={h0_ctle:.1f} mV，后光标 h1/h0={h1_ctle/h0_ctle:.2f}，h2/h0={h2_ctle/h0_ctle:.2f}（h2 未被 1-tap DFE 消除）&quot;)

print(&quot;\\n== 3. 均衡前后的链路账（构造算例，dB 值仅示意） ==&quot;)
H_ch = 1 / np.sqrt(1 + (RATE / 2 / (F_3DB_GHZ * 1e9)) ** 2)
loss_nq = -20 * np.log10(abs(H_ch))
gain_ctle = 20 * np.log10(1 + 2 * BOOST)
print(f&quot;信道在奈奎斯特的损耗 = {loss_nq:.2f} dB；CTLE 在奈奎斯特的提升 = {gain_ctle:.2f} dB&quot;)
print(f&quot;发送差分摆幅 {LAUNCH_MVPP:.0f} mVpp；未均衡接收眼高 {h_raw:.1f} mV，&quot;
      f&quot;CTLE 后 {h_ctle:.1f} mV，CTLE+DFE 后 {h_dfe:.1f} mV&quot;)
print(&quot;结论：眼高为 1%/99% 分位差值，含噪声；CTLE 单独收益有限，1-tap DFE 才把眼打开；&quot;)
print(&quot;      仅用于比较相对改善，不能替代 IBIS-AMI、抖动/BER 与模板签核。&quot;)</code></pre><p> 运行环境：Python 3.10+ 与 numpy（2.x 均可），保存为 <code>serdes_demo.py</code> 后执行 <code>python serdes_demo.py</code>。实际输出如下： </p><pre><code>== 1. 线速率与编码开销 ==
8b/10b : 开销 20.00% ；10.3125 Gbit/s 线速率下净荷 8.250 Gbit/s
64b/66b: 开销  3.03% ；10.3125 Gbit/s 线速率下净荷 10.000 Gbit/s
10.3125 Gbit/s NRZ: UI = 96.97 ps, 奈奎斯特频率 = 5.156 GHz

== 2. 三种接收条件（扫描 32 个采样相位，取眼高最大的相位） ==
raw      : 眼高    32.7 mV, 眼宽   6.2% UI, 最佳相位 31/32
CTLE     : 眼高    36.2 mV, 眼宽   9.4% UI, 最佳相位 31/32
CTLE+DFE : 眼高   225.5 mV, 眼宽  37.5% UI, 最佳相位 31/32, h1=98.7 mV
脉冲响应主光标 h0=209.7 mV，后光标 h1/h0=0.47，h2/h0=0.23（h2 未被 1-tap DFE 消除）

== 3. 均衡前后的链路账（构造算例，dB 值仅示意） ==
信道在奈奎斯特的损耗 = 12.89 dB；CTLE 在奈奎斯特的提升 = 6.02 dB
发送差分摆幅 800 mVpp；未均衡接收眼高 32.7 mV，CTLE 后 36.2 mV，CTLE+DFE 后 225.5 mV
结论：眼高为 1%/99% 分位差值，含噪声；CTLE 单独收益有限，1-tap DFE 才把眼打开；
      仅用于比较相对改善，不能替代 IBIS-AMI、抖动/BER 与模板签核。</code></pre><p> 复现与改参建议：把 <code>F_3DB_GHZ</code> 从 1.2 改到 2.0，信道奈奎斯特损耗降到约 9.1 dB，未均衡眼图会明显变好；改到 0.8，损耗升到约 16.3 dB，1-tap DFE 也会吃力。把 <code>BOOST</code> 从 0.5 改到 1.0，CTLE 奈奎斯特提升增至 9.54 dB，但噪声同样被放大；把 <code>NOISE_MV</code> 从 6 改到 15，眼高会按比例收窄。读者可以把这些改动与实际 IBERT 眼图扫描、误码计数对照，建立对“哪个旋钮影响什么”的直觉。 </p><div class="callout note"><div class="callout-title">模型的边界</div><p>这个 Demo 用一阶 RC 近似信道、理想判决做 DFE、固定最佳相位，不含 CDR 抖动、串扰、反射、占空比失真、发送预加重与 FEC。它适合回答“CTLE 与 DFE 各自在做什么”“为什么信道差 1 dB 余量就没了”，不适合拿来给具体器件或背板签核。真实链路要用 IBIS-AMI 或实测 S 参数、抖动与 BER 外推，并以厂商 SerDes 手册的均衡范围为准。</p></div><h2 id="六、失效反例-短电缆眼图很漂亮-上背板就误码" tabindex="-1">六、失效反例：短电缆眼图很漂亮，上背板就误码 <a class="header-anchor" href="#六、失效反例-短电缆眼图很漂亮-上背板就误码" aria-label="Permalink to &quot;六、失效反例：短电缆眼图很漂亮，上背板就误码&quot;">​</a></h2><p> 某 10G 背板项目在实验室用 0.5 m 电缆和 PRBS7 码型测得眼图张开、IBERT 跑 10 分钟无误码，于是直接冻结了 CTLE 与 DFE 配置。小批量试产时装进 1 m 机箱背板，常温下能链，高温老化时约 1% 的板卡出现持续增长的重传与 CRC 错；重启或换一根短电缆又正常。现场抓到的眼图仍“看起来有开口”，但噪声容限很窄，误码计数随时间线性累积。 </p><p> 定位过程分三步。第一，做近端环回，所有板卡都通过，排除参考时钟与收发器本身；第二，比较短电缆与背板的 IBERT 眼图，发现背板在 5 GHz 附近多出约 4–5 dB 损耗，且连接器处有反射，导致后光标 h1 占比明显上升；第三，检查配置，发现量产固件里 CTLE 被设为最低档、DFE 只开了 1 个抽头，而实验室调试板用的是更高增益与更多抽头。根因不是“FPGA 不行”，而是把实验室短链路的均衡配置带进了量产，且没有按最坏信道做误码余量验证。 </p><p> 修复与验证：按背板 S 参数重新核算链路预算，将 CTLE 提到合适档位、增加 DFE 抽头或启用自适应均衡；把验证码型从 PRBS7 换成 PRBS31 或更长的 PRBS，测试时间按目标 BER 与统计置信度设计；在高温、低压、最差板卡/连接器组合下测误码与 FEC 纠正计数；对 PCS 同步头锁定与通道去偏斜做长时间监测。修复后同一批板卡在高温背板测试中未再复现。另一个容易被忽略的教训是“FEC 掩盖了余量不足”：如果只看 FEC 后误码为零，而不看 FEC 前的纠正计数，链路可能在临界点运行，温度和老化一变就溢出。 </p><div class="table-wrap"><table class="data"><caption>表 4：SerDes 常见现场问题的定位路径（条件：板级高速串行链路，器件与协议不同会改变细节；以下为按公开手册与工程经验归纳的排查顺序）</caption><thead><tr><th>现象</th><th>优先怀疑</th><th>验证手段</th><th>常见修复</th></tr></thead><tbody><tr><td>近端环回也大量误码</td><td>参考时钟、PLL、复位、极性、lane 映射</td><td>IBERT 近端环回、查 PLL 锁定与 TX/RX 极性</td><td>修正时钟配置/极性/复位顺序，核对引脚约束</td></tr><tr><td>短电缆正常，背板误码</td><td>信道损耗、反射、串扰、均衡档位</td><td>S 参数/插损评估、IBERT 眼图扫描、均衡配置核对</td><td>提 CTLE/DFE、换连接器或板材、缩短走线</td></tr><tr><td>高温或老化后误码升高</td><td>均衡余量不足、噪声与抖动上升、电源纹波</td><td>高低温环回、误码随时间统计、电源纹波测量</td><td>留 2× 以上均衡/噪声余量，改进电源与散热</td></tr><tr><td>误码成块出现或通道绑定失败</td><td>PCS 块锁定、通道去偏斜、时钟补偿 FIFO</td><td>PCS 状态与对齐状态、检查多 lane 偏斜与缓冲水位</td><td>重训、调整缓冲深度与去偏斜配置，核对参考时钟同源</td></tr><tr><td>FEC 后无错，但性能边缘</td><td>FEC 前误码已接近纠错上限</td><td>读 FEC 纠正符号计数、BER 外推、温度扫描</td><td>不能只看后 FEC BER；按最坏条件留余量或降速</td></tr><tr><td>换一批板卡或线缆后失效</td><td>连接器/线缆一致性、PCB 阻抗与介质差异</td><td>抽测 S 参数、时域反射、换件交叉验证</td><td>收紧来料与加工公差，验证最坏组合</td></tr></tbody></table></div><h2 id="七、板级与调试检查清单" tabindex="-1">七、板级与调试检查清单 <a class="header-anchor" href="#七、板级与调试检查清单" aria-label="Permalink to &quot;七、板级与调试检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先算 UI 与奈奎斯特</strong>：确认线速率、编码、PAM4/NRZ 与工作频点，不把 Gbit/s 直接等同 GB/s。</li><li><strong>核对参考时钟</strong>：频率、电平、抖动与相位噪声是否满足收发器手册；参考时钟要同源、走线受控。</li><li><strong>评估信道插损</strong>：拿到 S 参数或至少按板材/走线长度估算奈奎斯特处损耗，连同连接器与过孔一起算。</li><li><strong>匹配均衡档位</strong>：确认 CTLE、DFE、TX 预加重在量产固件中的配置与实验室调试板一致，避免“实验室能跑、量产没开”。</li><li><strong>做环回分层</strong>：近端/远端/外部环回逐级排除，区分 PMA、PCS 与协议层问题。</li><li><strong>用长码型与足够统计</strong>：PRBS7 只能做初筛；按协议与 BER 目标选择 PRBS31 或规范要求的码型与测试时长。</li><li><strong>看 FEC 前误码</strong>：记录纠正计数和不可纠错误，不要只看 FEC 后为零。</li><li><strong>覆盖 PVT 与最坏组合</strong>：高低温、电压拉偏、最长/最差背板、最差连接器与线缆都要跑到。</li><li><strong>检查 PCS 对齐与缓冲</strong>：多 lane 的通道绑定、去偏斜、时钟补偿 FIFO 水位在长时间运行中要稳定。</li><li><strong>把假设写进报告</strong>：信道模型、均衡档位、测试码型、温度与 BER 口径；仿真结果不能替代实测签核。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><div class="rel-links"><a href="/fpga/01-foundation/fpga-architecture.html">FPGA 架构：从 LUT 到可编程互连</a><a href="/fpga/01-foundation/fpga-selection-cost.html">FPGA 选型、容量与成本</a><a href="/fpga/01-foundation/io-logic-levels.html">IO 标准、源同步与电气边界</a><a href="/fpga/03-xilinx/transceivers-pcie.html">Xilinx 收发器与 PCIe</a><a href="/fpga/04-altera/transceivers.html">Altera 收发器与高速接口</a><a href="/fpga/02-hdl/cdc.html">跨时钟域（CDC）设计与验证</a><a href="/fpga/01-foundation/">返回 01 基础与器件结构</a></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文是截至 2026-12 的公开资料与工程方法整理。文中的 10.3125 Gbit/s 链路参数、12.89 dB 信道损耗、眼高与眼宽数值均来自 Python 教学模型，不对应任何具体芯片、背板或标准合规结论；真实链路签核需使用 IBIS-AMI、实测 S 参数、抖动与 BER 外推，并遵循所用器件与协议规范。均衡能力、可配置抽头数、CTLE 范围、PLL 与 CDR 参数因器件系列、速率与 IP 版本而异，必须以对应收发器手册与工具版本为准。 </p><div class="sources"><ol><li>IEEE 802.3（B）：以太网物理层、64b/66b、64b/66b 到 256b/257b 转码、RS-FEC 与 10GBASE-KR/25G/100G 相关条款；具体条款与 FEC 码型以所用标准版本为准。</li><li>PCI-SIG，《PCI Express Base Specification》3.0/4.0/5.0（B）：8/16/32 GT/s、128b/130b 编码、LTSSM 与均衡训练；用于速率与链路预算口径。</li><li>AMD/Xilinx，《7 Series FPGAs GTX/GTH/GTY Transceivers User Guide》UG476（A）：PMA/PCS、CTLE/DFE、参考时钟与眼图扫描；参数与支持范围以所用版本为准。</li><li>AMD/Xilinx，《UltraScale Architecture GTH Transceivers User Guide》UG576 与《UltraScale Architecture GTY Transceivers User Guide》UG578（A）：UltraScale 收发器架构、均衡与调试接口。</li><li>Intel/Altera，《Intel Arria 10 Transceiver PHY User Guide》及 Stratix 10 / Agilex 对应收发器手册（A/B，文档编号随版本变化）：Intel 侧 PMA/PCS、均衡与 PHY 配置；本文不引用未核实编号。</li><li>OIF CEI-11G/CEI-25G 等芯片间互连实施协议（B）：背板/芯片间链路损耗、均衡与误码目标；具体版本以 OIF 发布为准。</li><li>Clifford E. Cummings 等关于高速串行链路与 64b/66b 的公开工程论文与教材（C）：编码、块同步与眼图分析的一般方法。</li><li>本文构造算例与 Python 眼图模型（D）：用于演示编码开销、UI、损耗与均衡的相对关系，不构成链路签核或器件选型依据。</li></ol></div>`,39)])])}const E=e(r,[["render",s]]);export{c as __pageData,E as default};
