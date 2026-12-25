import{_ as o,o as e,c as n,a6 as u}from"./chunks/framework.CQJJZeXE.js";const l=JSON.parse('{"title":"现场日志采集与 RMA 闭环：从现象到可复现证据","description":"设计现场日志、环形缓冲、故障触发与证据包，让返回件能在实验室复现；给出可运行 Python Demo：保留事件前后快照、计算 CRC、校验证据完整性，并把结论回流到设计、测试与客户端处理。","frontmatter":{"title":"现场日志采集与 RMA 闭环：从现象到可复现证据","description":"设计现场日志、环形缓冲、故障触发与证据包，让返回件能在实验室复现；给出可运行 Python Demo：保留事件前后快照、计算 CRC、校验证据完整性，并把结论回流到设计、测试与客户端处理。","outline":[2,3]},"headers":[],"relativePath":"gauge/09-field/rma-log-evidence-loop.md","filePath":"gauge/09-field/rma-log-evidence-loop.md","lastUpdated":1798114082000}'),d={name:"gauge/09-field/rma-log-evidence-loop.md"};function r(q,t,s,p,a,i){return e(),n("div",null,[...t[0]||(t[0]=[u(`<header class="doc-head"><div class="eyebrow">电量计 · 09 实战与排障 · 现场日志与 RMA 闭环</div><h1>现场日志采集与 RMA 闭环：从现象到可复现证据</h1><p class="doc-lead"> 返回件到了实验室却复现不了，是 RMA 里最耗时的困境：现场说“低温下 SOC 从 40% 跳水到 5%”，返回件只在常温测了一遍，日志只剩重启后的几行，固件与配置版本也说不清，最后只能写“未发现故障”。问题往往不在实验室能力，而在现场日志从设计上就没打算让机器被复现。本页讲现场日志该采什么、什么时候触发、怎样把事件前后的快照封成可校验的证据包，再用一段可运行的 Python 复现环形缓冲、事件捕获、CRC 校验与三类证据包判读。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FIELD-RMA</span><span class="chip">章节：09 实战与排障 · 现场日志与 RMA</span><span class="chip">对象：1S–4S 电量计 / 整机固件、售后与质量</span><span class="chip">方法：环形缓冲 + 事件快照 + CRC 证据包 + Demo</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> “现场到底发生了什么”通常有三个断点：第一，主机只轮询当前 SOC，不存历史，异常发生时没有前后数据；第二，设备重启或掉电后，RAM 里的日志被清零或覆盖，真正的前兆丢失；第三，日志里没有固件版本、配置版本、事件码与校验，实验室拿到的是“一段孤立的数值”，既不知道当时的负载和温度，也无法判断日志是否完整。于是返回件只能在常温、恒流、默认配置下复测，当然复现不了低温脉冲或特定配置下的问题。 </p><p> 解决方法不是“把日志量开到最大”，而是设计一套<strong>面向复现的证据采集</strong>：平时用环形缓冲保留最近一段时间的采样；异常触发时，把触发前、触发时、触发后的窗口连同固件/配置版本、事件码、计数器一起冻结成证据包；用 CRC 或 HMAC 保证包未被截断或改动；支持通过主机读回、离线导出或诊断工具取出。实验室拿到证据包后，能按同一电流、温度、配置与初始 SOC 重放或复现；RMA 再把结论回流到设计、测试、产线与客户端处理。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> 现场日志的目标不是“记录一切”，而是<strong>让一个具体异常在实验室可复现、可校验、可追溯</strong>。至少要有：统一的采样时间基准、事件前足够长的环形缓冲、触发后快照、固件/配置/序列号与事件码、包级校验。证据不完整时，RMA 应明确写“证据不足/待补采”，而不是用常温复测的“未复现”代替结论。现场多存几十千字节，实验室可能少猜几天。 </p></div><h2 id="现场日志不是-多打几行-它要在返回件上能复现" tabindex="-1">现场日志不是“多打几行”：它要在返回件上能复现 <a class="header-anchor" href="#现场日志不是-多打几行-它要在返回件上能复现" aria-label="Permalink to &quot;现场日志不是“多打几行”：它要在返回件上能复现&quot;">​</a></h2><p> 实验室要复现一个现场问题，至少需要知道五件事：设备身份（SN、硬件版本、电量计型号/批次）、软件身份（固件版本、配置版本/哈希、校准日期）、工况（电流、电压、温度、SOC/SOH 的时间线）、事件（触发规则、事件码、保护状态、复位/唤醒记录）、以及数据的完整边界（从何时到何时、是否丢帧、校验是否通过）。缺任何一项，复现就会变成“试着猜”：不知道当时是否在充电、温度多少、是否刚做完 OCV 锚定，也不知道日志是不是重启后的残片。 </p><p> 因此现场日志要分层设计。第一层是<strong>周期性采样</strong>：以固定周期记录 SOC、SOH、电压、电流、温度、状态/标志、累计电量与故障计数；采样率按诊断需求定，不必追求示波器级，但保护事件与脉冲需要更高分辨率时，可对关键通道加高频环形缓冲。第二层是<strong>事件触发</strong>：UVP/OVP/OCP/OTP、SOC 跳变、学习失败、I²C NACK 突发、看门狗复位、充电器插拔等，各自定义触发与去抖。第三层是<strong>快照与封包</strong>：触发时冻结前窗与后窗，附带身份、配置与校验。第四层是<strong>传输与留存</strong>：主机定期读取事件包，或售后通过诊断口导出；存储不足时按事件优先级覆盖，而不是抹掉全部。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 现场证据包的最小字段与用途（条件：电量计 + 主机或独立诊断口；字段可按存储与隐私要求裁剪，但身份/版本/时间/前后快照/校验不可少）</caption><thead><tr><th>字段</th><th>回答的问题</th><th>建议形式</th><th>缺失的后果</th></tr></thead><tbody><tr><td>schema / 包版本</td><td>这是哪一版格式</td><td>如 gauge-evidence/1</td><td>解析器无法判断字段含义，旧包被误读</td></tr><tr><td>SN / 硬件/器件批次</td><td>是哪台设备、哪批物料</td><td>字符串/编码；可脱敏映射</td><td>无法做批次追溯与对照</td></tr><tr><td>固件 / 配置版本或哈希</td><td>当时跑的是什么软件与参数</td><td>版本号 + 配置哈希</td><td>回放环境不一致，复现失败或假复现</td></tr><tr><td>时间基准 / RTC 状态</td><td>事件何时发生、采样是否连续</td><td>单调计数 + 可选 UTC；记录 RTC 是否有效</td><td>时序错位，无法与整机/充电器日志对齐</td></tr><tr><td>触发规则 / 事件码</td><td>为什么抓这一包</td><td>规则 ID + 阈值 + 事件码</td><td>不知道异常类型，误把正常保护当故障</td></tr><tr><td>pre / event / post 采样</td><td>异常前后发生了什么</td><td>定长数组，含 t、SOC、V、I、T、flags</td><td>只有异常瞬间，无法判断前因后果</td></tr><tr><td>配置/计数器/复位原因</td><td>是否刚复位、是否刚改配置</td><td>关键寄存器快照、boot/reset 计数</td><td>把复位后的默认值当现场配置</td></tr><tr><td>CRC / HMAC</td><td>包是否完整、是否被改动</td><td>包级 CRC32；安全场景可 HMAC</td><td>截断/篡改/传输错误被当证据</td></tr></tbody></table></div><h2 id="故障码与触发-从-持续写日志-到-事件前后快照" tabindex="-1">故障码与触发：从“持续写日志”到“事件前后快照” <a class="header-anchor" href="#故障码与触发-从-持续写日志-到-事件前后快照" aria-label="Permalink to &quot;故障码与触发：从“持续写日志”到“事件前后快照”&quot;">​</a></h2><p> 持续把所有数据写入非易失存储，既慢又伤寿命；只写异常瞬间，又缺前因后果。折中方案是<strong>环形缓冲 + 事件快照</strong>：RAM 中维护一个固定长度环形缓冲，周期性写入采样；异常触发时，把“最近 N 个采样 + 触发点 + 之后 M 个采样”冻结，写入事件区或等待主机读取。关键参数是前窗长度、后窗长度、采样率与事件数量；它们由“异常需要多长的前兆”和存储预算共同决定。 </p><p> 以每秒 1 个采样、每采样 8 个字段、每字段 4 字节为例，单采样约 32 字节；前窗 120 s 约 3.84 kB，后窗 30 s 约 0.96 kB，单事件约 4.8 kB，10 个事件约 48 kB，外加头部与配置快照，几十到几百 kB 级即可覆盖多数场景。若保护事件需要 10 ms 级分辨率，则只对电压/电流做高频环形缓冲，事件触发时再抽取到证据包，而不要把所有通道都按 10 ms 长期存储。触发要有去抖与冷却：例如 UVP 连续 2–3 拍低于阈值才触发，触发后 10 s 内不重复抓同一事件，避免一次跌落写满所有事件槽。 </p><pre><code>环形缓冲与证据包容量估算（示例，不是硬性要求）：
每采样字节数 ≈ 字段数 × 每字段字节数
  例：t(2B)+SOC(2B)+V(2B)+I(2B)+T(1B)+flags(1B) ≈ 10–32 B
单事件 ≈ (PRE_N + 1 + POST_N) × 每采样字节数 + 头/配置/CRC
  例：PRE_N=120 s、POST_N=30 s、1 Hz、32 B/s → 约 4.8 kB
事件区 ≈ 事件数 × 单事件 + 预留坏块/磨损
  例：10 事件 × 4.8 kB + 余量 ≈ 60–100 kB

触发去抖示例（伪代码）：
if V &lt; UVP_TH and I &gt; 1 A:
    if below_count &gt;= 2 and now - last_event_t &gt; 10 s:
        freeze(pre=PRE_N, post=POST_N, code=UVP)
    below_count += 1
else:
    below_count = 0

时间基准：
t = 单调计数（ms）+ boot_id；UTC 仅作可选显示，RTC 无效时不要伪造时间。</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 电量计现场常见事件、触发条件与快照窗口（条件：1S–4S 消费类/便携设备；窗口与阈值按产品与存储预算调整）</caption><thead><tr><th>事件</th><th>示例触发</th><th>建议前窗 / 后窗</th><th>要一起保存的内容</th><th>实验室复现动作</th></tr></thead><tbody><tr><td>UVP / 欠压保护</td><td>V 低于阈值且 I 超过门槛，连续 2 拍</td><td>≥120 s / ≥30 s</td><td>静置电压、脉冲电流、温度、保护标志、阈值配置</td><td>按同一温度与电流脉冲加载电池，测 DCIR 与端电压</td></tr><tr><td>SOC 跳变</td><td>相邻采样 ΔSOC 超阈值，且 I/V 无对应突变</td><td>≥120 s / ≥30 s</td><td>SOC、V、I、OCV 锚点标志、配置版本、读回对齐信息</td><td>用相同日志输入回放算法；核对 OCV 表与锚点</td></tr><tr><td>学习失败</td><td>LEARN=failed 或 ERR 置位</td><td>≥学习前全部静置 / ≥30 s</td><td>静置时长、末段斜率、温度、Qmax、化学 ID、ERR</td><td>按静置/温度条件重跑学习；金样电芯对照</td></tr><tr><td>通信异常</td><td>NACK 连续计数/超时；读回长度异常</td><td>≥30 s / ≥10 s</td><td>NACK 计数、重试次数、读回原始值/陈旧标志、总线错误码</td><td>逻辑分析仪抓同上拉/线束/工况的波形</td></tr><tr><td>复位 / 看门狗</td><td>boot 计数增加、复位原因变化</td><td>尽量保留复位前缓冲 / 复位后 30 s</td><td>复位原因、boot 计数、复位前 SOC/电流/温度、配置是否重载</td><td>查复位源与掉电时序；核对重载后的配置</td></tr></tbody></table></div><h2 id="证据包-让返回件在实验室-可复现、可校验、可追溯" tabindex="-1">证据包：让返回件在实验室“可复现、可校验、可追溯” <a class="header-anchor" href="#证据包-让返回件在实验室-可复现、可校验、可追溯" aria-label="Permalink to &quot;证据包：让返回件在实验室“可复现、可校验、可追溯”&quot;">​</a></h2><p> 证据包不是“把日志打成 zip”，而是有版本、有边界、可校验的结构化数据。一个实用格式是 JSON（或等价的紧凑二进制/TLV）：头部包含 schema、SN、硬件/器件批次、固件与配置版本、触发规则/事件码、时间基准与 boot 计数、采样统计；主体包含 <code>pre[]</code>、<code>event</code>、<code>post[]</code>；尾部包含配置快照、计数器与 <code>crc32</code>（安全场景可升级为 HMAC/签名）。CRC 只能发现传输错误或意外截断，不能防有意篡改；如果 RMA 结论涉及责任/索赔，应使用带密钥的 HMAC 或安全启动链，并在设备端保护密钥。 </p><p> 包的时间基准要能自洽：<code>t</code> 是设备单调计数，<code>boot_id</code> 标识本次启动，<code>utc</code> 只作参考；如果 RTC 无效或曾掉电，要明确标注，而不是伪造一个绝对时间。主机收到包后先校验 schema、CRC、字段长度与时间单调性，再入库；校验失败的包要保留原样并标记“不完整/损坏”，不能静默修复后再当证据。存储上采用事件区 + 环形覆盖 + 坏块管理；关键事件（安全相关、反复出现）可优先保留或提升到更高等级存储。 </p><pre><code>证据包结构（示意，E-001 节选）：
{
  &quot;schema&quot;: &quot;gauge-evidence/1&quot;,
  &quot;sn&quot;: &quot;SN-A173&quot;, &quot;fw&quot;: &quot;1.4.2&quot;, &quot;config&quot;: &quot;cfg-2026-11-08&quot;,
  &quot;trigger&quot;: {&quot;code&quot;: &quot;UVP&quot;, &quot;rule&quot;: &quot;V&lt;2.90V &amp;&amp; I&gt;1.0A&quot;, &quot;t&quot;: 23},
  &quot;boot_id&quot;: 7, &quot;t_unit&quot;: &quot;s&quot;, &quot;utc&quot;: null,
  &quot;pre&quot;: [ {&quot;t&quot;:21,&quot;soc&quot;:41.95,&quot;v&quot;:2.94,&quot;i&quot;:5.0,&quot;temp&quot;:-5.0}, ... ],
  &quot;event&quot;: {&quot;t&quot;:23,&quot;soc&quot;:41.93,&quot;v&quot;:2.88,&quot;i&quot;:5.0,&quot;temp&quot;:-5.0},
  &quot;post&quot;: [ {&quot;t&quot;:24,&quot;soc&quot;:41.93,&quot;v&quot;:3.05,&quot;i&quot;:0.0,&quot;temp&quot;:-5.0}, ... ],
  &quot;crc32&quot;: &quot;d0db3ccb&quot;
}

校验顺序：schema/必填字段 → 长度与时间单调 → CRC → 业务一致性（触发码与采样是否匹配）。</code></pre><h2 id="可运行-demo-环形缓冲、事件快照与证据包校验" tabindex="-1">可运行 Demo：环形缓冲、事件快照与证据包校验 <a class="header-anchor" href="#可运行-demo-环形缓冲、事件快照与证据包校验" aria-label="Permalink to &quot;可运行 Demo：环形缓冲、事件快照与证据包校验&quot;">​</a></h2><p> 下面的脚本只依赖 Python 标准库，保存为 <code>field_evidence_demo.py</code> 后运行 <code>python field_evidence_demo.py</code> 即可复现。它实现一个 8 点前窗 + 事件点 + 3 点后窗的环形缓冲，模拟两条现场轨迹并生成证据包：E-001 是 −5 ℃、5 A 脉冲下端电压从静置 3.26 V 跌到 2.88 V 触发 UVP；E-002 是电流 0.5 A、电压基本不变时 SOC 从 39.98% 跳到 28.40% 触发 SOC_JUMP；E-003 模拟旧固件/异常上传：缺 config、前窗只剩 2 点，并且被手工改过数据却未更新 CRC。脚本随后校验三个包，对完整包给出证据摘要与实验室复现建议，对不完整包明确拒收。 </p><p> 为了便于阅读，Demo 用秒级采样、8 点前窗和 3 点后窗，小于实际部署建议的 120 s/30 s；真实产品应按表 2 的窗口与存储预算配置。电流符号约定为“正=放电”，因此 SOC 的电流积分期望为负；事件触发规则、字段与阈值都可在代码顶部调整。数据均为构造，不对应任何真实设备或现场。 </p><pre><code>import copy
import json
import zlib

SCHEMA = &quot;gauge-evidence/1&quot;
PRE_N = 8
POST_N = 3
Q_AH = 5.0
UVP_V = 2.90


def canon(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(&quot;,&quot;, &quot;:&quot;))


def seal(pkg):
    pkg = {k: v for k, v in pkg.items() if k != &quot;crc32&quot;}
    pkg[&quot;crc32&quot;] = format(zlib.crc32(canon(pkg).encode(&quot;utf-8&quot;)) &amp; 0xFFFFFFFF, &quot;08x&quot;)
    return pkg


def sample(t, soc, v, i, temp):
    return {&quot;t&quot;: t, &quot;soc&quot;: round(soc, 2), &quot;v&quot;: round(v, 3), &quot;i&quot;: round(i, 3), &quot;temp&quot;: round(temp, 1)}


def capture(sn, fw, cfg, samples, trigger):
    &quot;&quot;&quot;环形缓冲：触发时保留触发前最近 PRE_N 点、触发点、触发后 POST_N 点。&quot;&quot;&quot;
    ring = []
    for idx, s in enumerate(samples):
        code = trigger(s, samples[max(0, idx - 1):idx + 1])
        if code:
            pre = list(ring[-PRE_N:])
            post = samples[idx + 1: idx + 1 + POST_N]
            pkg = seal({
                &quot;schema&quot;: SCHEMA, &quot;sn&quot;: sn, &quot;fw&quot;: fw, &quot;config&quot;: cfg,
                &quot;trigger&quot;: {&quot;code&quot;: code, &quot;t&quot;: s[&quot;t&quot;]},
                &quot;pre&quot;: pre, &quot;event&quot;: s, &quot;post&quot;: post,
            })
            return pkg
        ring.append(s)
        if len(ring) &gt; PRE_N:
            ring.pop(0)
    return None


def uvp_trigger(s, pair=None):
    return &quot;UVP&quot; if (s[&quot;v&quot;] &lt; UVP_V and s[&quot;i&quot;] &gt; 1.0) else None


def soc_jump_trigger(s, pair=None):
    if pair and len(pair) == 2 and abs(s[&quot;soc&quot;] - pair[0][&quot;soc&quot;]) &gt; 5.0:
        return &quot;SOC_JUMP&quot; if (abs(s[&quot;i&quot;]) &lt; 2.0 and abs(s[&quot;v&quot;] - pair[0][&quot;v&quot;]) &lt; 0.05) else None
    return None


# ---- 现场数据（构造） ----
samples_uvp = []
for t in range(0, 15):
    samples_uvp.append(sample(t, 42.0 - 0.001 * t, 3.30 - 0.001 * t, 0.0, -5.0))
for t in range(15, 20):
    samples_uvp.append(sample(t, 41.99 - 0.004 * t, 3.18 - 0.008 * (t - 15), 2.5, -5.0))
samples_uvp.append(sample(20, 41.96, 3.26, 0.0, -5.0))
samples_uvp += [sample(21, 41.95, 2.94, 5.0, -5.0), sample(22, 41.94, 2.90, 5.0, -5.0),
                sample(23, 41.93, 2.88, 5.0, -5.0), sample(24, 41.93, 3.05, 0.0, -5.0),
                sample(25, 41.93, 3.18, 0.0, -5.0), sample(26, 41.93, 3.24, 0.0, -5.0)]

samples_jump = []
for t in range(0, 15):
    samples_jump.append(sample(t, 40.0, 3.75, 0.0, 25.0))
for t in range(15, 23):
    samples_jump.append(sample(t, 39.99 - 0.002 * (t - 15), 3.74 - 0.002 * (t - 15), 0.5, 25.0))
samples_jump += [sample(23, 28.40, 3.72, 0.5, 25.0), sample(24, 28.39, 3.72, 0.5, 25.0),
                 sample(25, 28.38, 3.72, 0.5, 25.0), sample(26, 28.37, 3.72, 0.5, 25.0)]

pkg_uvp = capture(&quot;SN-A173&quot;, &quot;1.4.2&quot;, &quot;cfg-2026-11-08&quot;, samples_uvp, uvp_trigger)
pkg_jump = capture(&quot;SN-B208&quot;, &quot;1.4.2&quot;, &quot;cfg-2026-11-08&quot;, samples_jump, soc_jump_trigger)

# 旧固件/异常上传的坏样本：pre 只剩 2 点、缺 config，并手工改过数据未更新 CRC
pkg_bad = copy.deepcopy(pkg_uvp)
pkg_bad[&quot;sn&quot;] = &quot;SN-A199&quot;
pkg_bad[&quot;fw&quot;] = &quot;1.1.0&quot;
pkg_bad[&quot;config&quot;] = None
pkg_bad[&quot;pre&quot;] = pkg_bad[&quot;pre&quot;][-2:]
pkg_bad[&quot;pre&quot;][0][&quot;soc&quot;] = 40.0   # 未更新 CRC 的篡改


def verify(pkg):
    problems = []
    required = [&quot;schema&quot;, &quot;sn&quot;, &quot;fw&quot;, &quot;config&quot;, &quot;trigger&quot;, &quot;pre&quot;, &quot;event&quot;, &quot;post&quot;, &quot;crc32&quot;]
    missing = [k for k in required if pkg.get(k) in (None, &quot;&quot;, [])]
    if missing:
        problems.append(&quot;缺字段:&quot; + &quot;,&quot;.join(missing))
    if len(pkg.get(&quot;pre&quot;, [])) &lt; PRE_N:
        problems.append(f&quot;pre={len(pkg.get(&#39;pre&#39;, []))}&lt;{PRE_N}&quot;)
    if len(pkg.get(&quot;post&quot;, [])) &lt; 2:
        problems.append(f&quot;post={len(pkg.get(&#39;post&#39;, []))} 不足&quot;)
    body = {k: v for k, v in pkg.items() if k != &quot;crc32&quot;}
    crc = format(zlib.crc32(canon(body).encode(&quot;utf-8&quot;)) &amp; 0xFFFFFFFF, &quot;08x&quot;)
    if pkg.get(&quot;crc32&quot;) != crc:
        problems.append(f&quot;CRC 不匹配（包内 {pkg.get(&#39;crc32&#39;)}，实算 {crc}）&quot;)
    times = [s[&quot;t&quot;] for s in pkg.get(&quot;pre&quot;, []) + [pkg.get(&quot;event&quot;, {})] + pkg.get(&quot;post&quot;, []) if s]
    if times != sorted(times) or len(set(times)) != len(times):
        problems.append(&quot;时间戳不单调/重复&quot;)
    return problems


def diagnose(pkg):
    pre, ev, post = pkg[&quot;pre&quot;], pkg[&quot;event&quot;], pkg[&quot;post&quot;]
    if pkg[&quot;trigger&quot;][&quot;code&quot;] == &quot;UVP&quot;:
        rest = [s for s in pre if abs(s[&quot;i&quot;]) &lt; 0.1][-1]
        dv = rest[&quot;v&quot;] - ev[&quot;v&quot;]
        r_mohm = dv / ev[&quot;i&quot;] * 1000.0
        soc_delta = ev[&quot;soc&quot;] - pre[-1][&quot;soc&quot;]
        return (f&quot;静置 {rest[&#39;v&#39;]:.2f} V → 事件 {ev[&#39;v&#39;]:.2f} V @ {ev[&#39;i&#39;]:.2f} A，ΔV={dv*1000:.0f} mV，&quot;
                f&quot;估算 R≈{r_mohm:.0f} mΩ；T={ev[&#39;temp&#39;]} ℃；SOC={pre[-1][&#39;soc&#39;]:.2f}→{ev[&#39;soc&#39;]:.2f}（Δ={soc_delta:+.2f}%）&quot;,
                &quot;先复现 -5 ℃、5 A 脉冲；测电芯 DCIR/低温压降，核对 UVP 阈值与低温保护策略；暂不判电量计失效&quot;)
    if pkg[&quot;trigger&quot;][&quot;code&quot;] == &quot;SOC_JUMP&quot;:
        delta = ev[&quot;soc&quot;] - pre[-1][&quot;soc&quot;]
        dt = ev[&quot;t&quot;] - pre[-1][&quot;t&quot;]
        expected = -ev[&quot;i&quot;] * dt / 3600.0 / Q_AH * 100.0
        return (f&quot;SOC {pre[-1][&#39;soc&#39;]:.2f}→{ev[&#39;soc&#39;]:.2f}（Δ={delta:+.2f}%），同期 I={ev[&#39;i&#39;]:.2f} A、&quot;
                f&quot;V 变化 {ev[&#39;v&#39;]-pre[-1][&#39;v&#39;]:+.3f} V；{dt} s 电流积分应约 {expected:+.3f}%&quot;,
                &quot;复现同一电流/温度/配置；核对 OCV 锚点、配置版本、SOC 更新与读回对齐；暂不判电芯&quot;)
    return (&quot;未分类&quot;, &quot;人工复核&quot;)


packages = [(&quot;E-001&quot;, pkg_uvp), (&quot;E-002&quot;, pkg_jump), (&quot;E-003&quot;, pkg_bad)]
print(&quot;生成现场证据包：&quot;)
for eid, p in packages:
    print(f&quot;  {eid}: sn={p[&#39;sn&#39;]} fw={p[&#39;fw&#39;]} trigger={p[&#39;trigger&#39;][&#39;code&#39;]} pre={len(p[&#39;pre&#39;])} post={len(p[&#39;post&#39;])} &quot;
          f&quot;crc={p[&#39;crc32&#39;]}&quot;)
print()
print(&quot;校验与判读：&quot;)
for eid, p in packages:
    probs = verify(p)
    if probs:
        print(f&quot;[{eid}] 拒收/不完整：{&#39;；&#39;.join(probs)}&quot;)
        print(&quot;     处置：不纳入 RMA 根因证据；补采原始日志、固件/配置与完整前后快照，或按旧固件格式重新导出。&quot;)
        continue
    evid, action = diagnose(p)
    print(f&quot;[{eid}] 完整；触发 {p[&#39;trigger&#39;][&#39;code&#39;]} @ t={p[&#39;trigger&#39;][&#39;t&#39;]} s&quot;)
    print(f&quot;     证据：{evid}&quot;)
    print(f&quot;     建议：{action}&quot;)

print()
print(&quot;E-001 证据包字段（节选）：&quot;)
ex = {k: pkg_uvp[k] for k in (&quot;schema&quot;, &quot;sn&quot;, &quot;fw&quot;, &quot;config&quot;, &quot;trigger&quot;)}
ex[&quot;pre_tail&quot;] = pkg_uvp[&quot;pre&quot;][-2:]
ex[&quot;event&quot;] = pkg_uvp[&quot;event&quot;]
ex[&quot;crc32&quot;] = pkg_uvp[&quot;crc32&quot;]
print(json.dumps(ex, ensure_ascii=False, indent=1))
</code></pre><p> 输出先给出三个证据包的摘要：E-001 与 E-002 的前后窗各 8/3 点、CRC 正常；E-003 的 CRC 仍复制自 E-001、但内容已被裁剪和修改，因此校验必然失败。校验与判读部分，E-001 的完整包给出“静置 3.26 V → 事件 2.88 V @ 5.00 A，ΔV=380 mV，估算 R≈76 mΩ；T=−5.0 ℃；SOC 41.94→41.93（Δ=−0.01%）”，这说明事件是真实的低温柔性压降/保护动作，SOC 没有异常跳变；实验室应先复现 −5 ℃、5 A 脉冲并测电芯 DCIR，核对 UVP 阈值与低温保护策略，而不是先判电量计失效。 </p><p> E-002 的完整包给出“SOC 39.98→28.40（Δ=−11.58%），同期 I=0.50 A、V 变化 −0.006 V；1 s 电流积分应约 −0.003%”。电流积分与实测 SOC 差约 11.6 个百分点，且电压几乎没动，说明更可能是 SOC 更新/OCV 锚点/读回对齐问题，而不是电芯容量或负载压降；实验室可用同一电流/温度/配置回放，核对 OCV 表、配置版本与读回字节。E-003 则被拒收：缺 config、pre=2&lt;8、CRC 不匹配，不能纳入 RMA 根因证据；应补采或按旧固件格式重新导出。 </p><pre><code>生成现场证据包：
  E-001: sn=SN-A173 fw=1.4.2 trigger=UVP pre=8 post=3 crc=d0db3ccb
  E-002: sn=SN-B208 fw=1.4.2 trigger=SOC_JUMP pre=8 post=3 crc=fa4cbd5a
  E-003: sn=SN-A199 fw=1.1.0 trigger=UVP pre=2 post=3 crc=d0db3ccb

校验与判读：
[E-001] 完整；触发 UVP @ t=23 s
     证据：静置 3.26 V → 事件 2.88 V @ 5.00 A，ΔV=380 mV，估算 R≈76 mΩ；T=-5.0 ℃；SOC=41.94→41.93（Δ=-0.01%）
     建议：先复现 -5 ℃、5 A 脉冲；测电芯 DCIR/低温压降，核对 UVP 阈值与低温保护策略；暂不判电量计失效
[E-002] 完整；触发 SOC_JUMP @ t=23 s
     证据：SOC 39.98→28.40（Δ=-11.58%），同期 I=0.50 A、V 变化 -0.006 V；1 s 电流积分应约 -0.003%
     建议：复现同一电流/温度/配置；核对 OCV 锚点、配置版本、SOC 更新与读回对齐；暂不判电芯
[E-003] 拒收/不完整：缺字段:config；pre=2&lt;8；CRC 不匹配（包内 d0db3ccb，实算 d0252769）
     处置：不纳入 RMA 根因证据；补采原始日志、固件/配置与完整前后快照，或按旧固件格式重新导出。

E-001 证据包字段（节选）：
{
 &quot;schema&quot;: &quot;gauge-evidence/1&quot;,
 &quot;sn&quot;: &quot;SN-A173&quot;,
 &quot;fw&quot;: &quot;1.4.2&quot;,
 &quot;config&quot;: &quot;cfg-2026-11-08&quot;,
 &quot;trigger&quot;: {
  &quot;code&quot;: &quot;UVP&quot;,
  &quot;t&quot;: 23
 },
 &quot;pre_tail&quot;: [
  {
   &quot;t&quot;: 21,
   &quot;soc&quot;: 41.95,
   &quot;v&quot;: 2.94,
   &quot;i&quot;: 5.0,
   &quot;temp&quot;: -5.0
  },
  {
   &quot;t&quot;: 22,
   &quot;soc&quot;: 41.94,
   &quot;v&quot;: 2.9,
   &quot;i&quot;: 5.0,
   &quot;temp&quot;: -5.0
  }
 ],
 &quot;event&quot;: {
  &quot;t&quot;: 23,
  &quot;soc&quot;: 41.93,
  &quot;v&quot;: 2.88,
  &quot;i&quot;: 5.0,
  &quot;temp&quot;: -5.0
 },
 &quot;crc32&quot;: &quot;d0db3ccb&quot;
}
</code></pre><div class="table-wrap"><table class="data"><caption>表 3 · Demo 三个证据包的校验与判读（条件：构造轨迹、8 点前窗/3 点后窗、秒级采样；电流正=放电；数值为脚本实跑）</caption><thead><tr><th>证据包</th><th>触发</th><th>包状态</th><th>关键证据</th><th>判读与下一步</th></tr></thead><tbody><tr><td>E-001</td><td>UVP @ t=23 s</td><td>完整（pre=8, post=3, CRC 通过）</td><td>静置 3.26 V → 2.88 V @ 5 A，ΔV=380 mV，估算 R≈76 mΩ；T=−5 ℃；ΔSOC=−0.01%</td><td>低温柔性压降触发保护；复现 −5 ℃/5 A，测 DCIR 与 UVP 阈值</td></tr><tr><td>E-002</td><td>SOC_JUMP @ t=23 s</td><td>完整（pre=8, post=3, CRC 通过）</td><td>ΔSOC=−11.58%，I=0.5 A、ΔV=−6 mV；积分期望 −0.003%</td><td>SOC 更新/锚点/读回对齐；回放日志并核对 OCV 与配置</td></tr><tr><td>E-003</td><td>UVP（旧固件 1.1.0）</td><td>拒收：缺 config、pre=2&lt;8、CRC 不匹配</td><td>包内 CRC d0db3ccb，实算 d0252769</td><td>不纳入根因证据；补采/重导，检查旧固件是否无快照能力</td></tr></tbody></table></div><p> E-001 的 R≈76 mΩ 只是用“事件前最后一个静置点电压 − 事件点电压”除以事件电流的粗估，不是标准 DCIR 测量：脉冲宽度、极化、线束压降、保护阈值与采样时刻都会影响它。它的价值在于给出量级与复现方向，而不是替代台架 DCIR。E-002 的“−0.003%”同样基于 Demo 的 5 Ah 容量与 1 s 间隔；实际要按 Qmax、采样周期与电流方向重新计算。把粗估写成“证据线索”、把台架写成“结论”，是证据链的基本纪律。 </p><h2 id="失效反例-没有现场快照-返回件在实验室-无法复现" tabindex="-1">失效反例：没有现场快照，返回件在实验室“无法复现” <a class="header-anchor" href="#失效反例-没有现场快照-返回件在实验室-无法复现" aria-label="Permalink to &quot;失效反例：没有现场快照，返回件在实验室“无法复现”&quot;">​</a></h2><p><strong>现象：</strong>某低温地区客诉“电量从 40% 突然掉到 5% 关机”；返回件在实验室 25 ℃ 下充放电、通信、校准、学习全部正常，日志只有重启后的 5 行，写着 SOC=5%、电压 2.9 V、温度 25 ℃；固件与配置版本记录不全。RMA 结论写“未发现故障”，但同一地区下一批继续出现相同客诉。 </p><p><strong>根因：</strong>现场设备只在 RAM 中保留最近少量日志，且没有事件触发快照；低温放电时保护先动作、整机随后复位，重启后 RAM 日志被清零，只剩下“复位后的结果”。同时，低温 OCV 表未分层、电芯低温 DCIR 偏高，SOC 在脉冲下被拉低并触发 UVP，但实验室没有 −5 ℃/5 A 的复现条件，也没看到事件前的静置电压与脉冲电流，无法判断是电芯、电量计还是保护阈值。 </p><p><strong>验证：</strong>①在实验室用 −5 ℃、5 A 脉冲复现，若出现同样端电压跌落与 UVP，说明现象真实；②补采现场证据包，确认事件前 SOC 稳定、电压在脉冲下跌到阈值；③核对电芯低温 DCIR 与 OCV 表温度分层；④检查日志存储是否被复位清零、是否有事件触发与 CRC。若证据不足，结论应写“证据不足、无法复现”，而不是“无故障”。 </p><p><strong>对策：</strong>现场固件增加事件触发与前后窗快照（覆盖 UVP/OVP/OCP/OTP、SOC 跳变、复位、学习失败、通信异常）；快照写非易失事件区并在重启后保留；证据包携带固件/配置版本、SN、事件码、时间基准、CRC；主机定期读取或售后导出；RMA 流程增加“证据完整性门禁”，不完整的包先补采/重导；实验室内置低温/脉冲复现能力。改完后用同一批返回件复测，确认能复现并定位，而不是再次 NTF。 </p><div class="callout warn"><div class="callout-title">RAM 里的日志，遇到复位就不算证据</div><p> 现场异常常常伴随复位、掉电或整机保护；如果日志只在 RAM、复位即清，或者后窗还没写就被断电，真正有价值的前兆就丢了。事件快照要写到非易失存储或由主机及时取走，并在包中记录 boot 计数与复位原因，否则实验室看到的只是“事故后的现场”。 </p></div><h2 id="从证据到闭环-rma、设计、测试与客户" tabindex="-1">从证据到闭环：RMA、设计、测试与客户 <a class="header-anchor" href="#从证据到闭环-rma、设计、测试与客户" aria-label="Permalink to &quot;从证据到闭环：RMA、设计、测试与客户&quot;">​</a></h2><p> 证据包只是起点。闭环要把“这个包说明了什么”依次传到三个地方：<strong>实验室复现</strong>（按证据包的工况、配置、初始 SOC 与电流/温度曲线重放或上架复现）、<strong>设计与测试</strong>（把根因对应的工况加入回归、低温/动态测试矩阵与产线抽检；若为算法/OCV 表问题，更新表与参数并做回归；若为保护阈值/电芯问题，评估整机策略与供应商）、<strong>客户端处理</strong>（维修/换件/软件升级/使用建议，以及同批次是否需预防性处置）。没有回到设计与测试的结论，只能算“处理了一台”，不能算闭环。 </p><p> RMA 结论建议分级：A 类“可复现 + 根因明确 + 措施验证”，B 类“可复现 + 根因候选 + 待验证”，C 类“证据不足/未复现，需补采”，D 类“客户使用/外部因素”。对 C 类，要写明缺什么证据、由谁补、何时复核；对 B 类，要写清验证计划与隔离范围。每类结论都应对应证据包编号、原始日志/波形、对照样与实验记录，保证半年后复核者能拿到同一份证据。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 从证据包到闭环的交付与验收（条件：消费类/便携设备 RMA；汽车/医疗等按对应体系加严）</caption><thead><tr><th>环节</th><th>输入</th><th>交付物</th><th>验收要点</th><th>常见断点</th></tr></thead><tbody><tr><td>现场采集</td><td>触发规则、环形缓冲、身份/版本</td><td>证据包（含 pre/event/post、CRC）</td><td>字段齐全、CRC 通过、时间单调、窗口覆盖前兆</td><td>复位清零、版本缺失、只有瞬间值、无校验</td></tr><tr><td>实验室复现</td><td>证据包、对照样与台架</td><td>复现记录、波形/日志、对照结果</td><td>按同工况可重复；换对照件现象移动</td><td>只做常温；未记录初始 SOC/配置；工况与现场不一致</td></tr><tr><td>根因与验证</td><td>复现数据、失效分析</td><td>根因报告、证据等级、影响范围</td><td>对照互换 + 机制解释；能说清为何发生</td><td>把“未复现”写“无故障”；把相关性当因果</td></tr><tr><td>设计/测试回流</td><td>根因报告</td><td>OCV/参数/保护策略/夹具/测试用例更新</td><td>回归覆盖新工况；旧版本可追踪</td><td>只修一台；不更新测试矩阵与产线抽检</td></tr><tr><td>客户端与批次</td><td>影响范围、库存/在途</td><td>维修/换件/升级方案、批次处置</td><td>同批次抽检；措施有验证；复发率跟踪</td><td>只回复客户“已处理”；不追溯批次</td></tr></tbody></table></div><h2 id="上线前检查清单" tabindex="-1">上线前检查清单 <a class="header-anchor" href="#上线前检查清单" aria-label="Permalink to &quot;上线前检查清单&quot;">​</a></h2><ol class="steps"><li><strong>定义证据字段：</strong>SN、硬件/器件批次、固件与配置版本/哈希、时间基准、boot/复位计数、事件码、pre/event/post 采样、CRC/HMAC；字段含义与版本写入文档。</li><li><strong>按异常设计窗口：</strong>UVP/OVP/OCP/OTP、SOC 跳变、学习失败、通信异常、复位各有前窗/后窗与采样率；用实际前兆时长验证，而不是拍脑袋。</li><li><strong>环形缓冲与非易失事件区：</strong>RAM 环形缓冲 + 触发冻结写 NVM；复位不丢关键事件；覆盖策略按优先级，坏块与容量上报。</li><li><strong>去抖与冷却：</strong>保护事件连续多拍确认、事件间冷却，避免一次跌落写满事件区；触发阈值与配置版本一起进包。</li><li><strong>包校验与版本：</strong>CRC 必填；高价值/安全场景用 HMAC/签名；解析器拒收校验失败或字段缺失的包，保留原始包与校验结果。</li><li><strong>主机读取与导出：</strong>明确由谁读、何时读、读失败怎么补；售后可通过诊断口导出；传输前压缩/分片要可重组并校验。</li><li><strong>实验室复现能力：</strong>按表 2 的工况配置温箱、电子负载、源表与对照样；复现记录写明初始 SOC、配置、温度、电流曲线与结果。</li><li><strong>RMA 证据门禁与回流：</strong>不完整包写“待补采”；根因分级；措施回流设计/测试/产线并做回归；跟踪同类复发率与 NTF 率。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="steps"><li><strong>A 级 · 电量计数据手册、技术参考手册与勘误：</strong>TI bq27z561、bq34z100-G1、bq40z50-R2，ADI/Maxim MAX17201，ST STC3115 等器件的状态/错误位、寄存器与保护行为以厂商当前文档为准；本页事件码与字段为示例，不对应具体型号。</li><li><strong>A 级 · NXP <em>I²C-bus specification and user manual</em>（UM10204，Rev. 7.0，2021）与 SMBus Specification：</strong>I²C/SMBus 事务、NACK、超时与总线异常的规范背景；用于设计通信异常触发与日志字段。</li><li><strong>B 级 · TI 电量计评估与日志工具文档（bqStudio 等，ti.com 当前版本）：</strong>寄存器快照、日志导出与事件记录的工程参考；具体字段与格式以工具文档为准。</li><li><strong>B 级 · JEDEC JESD22-A104（Temperature Cycling）与 JESD22-A108（Temperature, Bias, and Operating Life）：</strong>温度与寿命试验方法；用于设计低温/温度循环复现与证据覆盖，不替代产品级验证。</li><li><strong>A 级 · IEC 62133-2:2017（含 AMD1:2021）：</strong>便携式锂电池安全要求；用于理解温度/保护事件、异常电芯隔离与安全处置的边界。</li><li><strong>A 级 · UN <em>Manual of Tests and Criteria</em>，Part III，Sub-section 38.3（UN 38.3）与 IATA Dangerous Goods Regulations：</strong>锂电池运输试验与航空运输要求；返回件（尤其异常/损坏电芯）的运输与处置须遵循承运商与法规要求。</li><li><strong>B 级 · ISO 9001:2015（不合格输出与纠正措施）与 IATF 16949:2016（汽车行业，适用时）：</strong>不合格处置、根因分析与纠正措施的质量体系框架；具体条款以标准与认证范围为准。</li><li><strong>D 级 · 本页 Demo 与案例：</strong>E-001/E-002/E-003 的轨迹、8 点前窗/3 点后窗、容量 5 Ah、CRC 值、R≈76 mΩ、ΔSOC=−11.58% 等均为构造与脚本输出；“低温客诉/未发现故障”为场景化叙述，不对应任何真实客户或批次。实际 RMA 须以现场证据、台架复现与对照样为准。</li></ol><p> 边界：本页聚焦现场日志与证据包设计、证据校验及 RMA 闭环，不展开完整云平台、远程诊断协议、日志加密体系与失效分析实验操作；日志解析器实现与异常规则见<a href="/gauge/08-toolbox/gauge-log-analyzer.html">《电量计日志解析与寄存器回放》</a>；返回件到实验室后的对照矩阵与四类根因判定见<a href="/gauge/06-validation/field-rma-validation.html">《现场返回件复现与失效验证》</a>；产线误报的四站排查见<a href="/gauge/09-field/production-line-troubleshooting.html">《产线误报与不良排查》</a>；休眠/运输功耗与 Ship Mode 见<a href="/gauge/09-field/sleep-current-and-ship-mode.html">《休眠漏电、Ship Mode 与整机静态功耗排查》</a>。 </p><p> 本页核对截至 2026-12；器件手册、I²C/SMBus 规范、JEDEC/IEC/UN 与运输法规都可能换版，具体字段定义、试验条件、运输要求与质量体系条款以官方最新文档为准。Demo 仅依赖 Python 3 标准库，已在编写环境实跑；用于实际固件前，请按存储、功耗、实时性与安全要求重新设计缓冲大小、触发阈值、校验方式与导出流程。 </p>`,42)])])}const g=o(d,[["render",r]]);export{l as __pageData,g as default};
