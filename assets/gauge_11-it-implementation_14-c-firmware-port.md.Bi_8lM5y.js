import{_ as a,o as e,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const h=JSON.parse('{"title":"参考实现（二）：C 固件分层、任务调度、持久化与定点化","description":"把 Python 参考核心落到 MCU：五层职责、C 数据结构与 API、1 s 任务与事件任务、Qmax/Ra 提交顺序、双表 flag/CRC/掉电恢复、Q15 定点与 64 位累计，以及可直接验证的定点化 Demo。","frontmatter":{"title":"参考实现（二）：C 固件分层、任务调度、持久化与定点化","description":"把 Python 参考核心落到 MCU：五层职责、C 数据结构与 API、1 s 任务与事件任务、Qmax/Ra 提交顺序、双表 flag/CRC/掉电恢复、Q15 定点与 64 位累计，以及可直接验证的定点化 Demo。","outline":[2,3]},"headers":[],"relativePath":"gauge/11-it-implementation/14-c-firmware-port.md","filePath":"gauge/11-it-implementation/14-c-firmware-port.md","lastUpdated":1798321525000}'),o={name:"gauge/11-it-implementation/14-c-firmware-port.md"};function c(r,t,i,s,_,l){return e(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">电量计 · 11 TI Impedance Track 算法实现</div><h1>参考实现（二）：C 固件分层与定点化</h1><p class="doc-lead"> 第 13 篇的 Python 核心能算对，但不代表能上 MCU：1 秒一次的电流积分会在何时舍入？Ra 双表写回时掉电怎么办？Qmax 更新要等哪个事件、在哪个上下文提交？哪些量用 Q15、哪些用 mAh 整数、哪些必须用 64 位中间量？这一篇给出一个可移植的 C 分层、数据结构、任务表与掉电提交协议，并用一段固定点 Demo 量化“每秒截断”与“余数累加”的差异。C 骨架是示意、未在本机编译；Python 固定点/CRC 实验已实际运行。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> IT-IMPL-C</span><span class="chip">维度：11 · TI IT 算法实现</span><span class="chip tone-brand">对象：BQ40Z50-R5 v5.05 · 嵌入式 C</span><span class="chip">来源等级：A/B/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="c-ico" aria-hidden="true">◆</div><div class="c-body"><span class="c-title">固件实现的三条底线</span><p><strong>① 算术可解释：</strong>每个状态量有固定单位、位宽与舍入规则，任一时刻可从日志重建 <code>DOD/Qmax/Ra</code>；<strong>② 更新可审计：</strong>Qmax/Ra 只有在门禁通过且持久化成功后，才对上层报告“已学习”；<strong>③ 掉电可恢复：</strong>写新表时旧表仍可用，CRC+验证通过后才切换活动标志。不要用“先擦旧值再写新值”的方式换 Ra 表——那是现场掉电后 Qmax/Ra 同时失效的常见来源。</p></div></div><h2 id="一、五层职责-不要把所有事都塞进-1-秒中断" tabindex="-1">一、五层职责：不要把所有事都塞进 1 秒中断 <a class="header-anchor" href="#一、五层职责-不要把所有事都塞进-1-秒中断" aria-label="Permalink to &quot;一、五层职责：不要把所有事都塞进 1 秒中断&quot;">​</a></h2><div class="table-wrap"><table class="data"><caption>表 1 · IT 固件五层与文件职责（来源：参考实现设计；R5 字段来自 SLUUCN4B 与 BCFGX）</caption><thead><tr><th>层</th><th>推荐文件</th><th>只做什么</th><th>不做什么</th></tr></thead><tbody><tr><td>HAL / 驱动</td><td><code>hal_adc.c</code>、<code>hal_i2c.c</code>、<code>hal_df.c</code></td><td>采样、AFE 寄存器、DF 读/写/校验原语</td><td>不解释 Qmax/Ra；不决定何时提交</td></tr><tr><td>化学表/配置</td><td><code>it_chem_r5.c</code>、<code>it_cfg_r5.c</code></td><td>OCVa/OCVb/Rb/Ra 常量、门限、默认值；编译期只读</td><td>不在运行时改表；不写状态</td></tr><tr><td>IT 核心</td><td><code>it_core.c</code>、<code>it_core.h</code></td><td>OCV↔DOD、Qmax 门禁、Ra 更新/RScale、电压仿真</td><td>不直接访问 Flash/寄存器；无阻塞写</td></tr><tr><td>状态与持久化</td><td><code>it_state.c</code>、<code>it_commit.c</code></td><td>RAM 状态、快照、双表/CRC、提交与恢复</td><td>不决定门禁；不在 ISR 里写 Flash</td></tr><tr><td>调度与协议</td><td><code>it_task.c</code>、<code>sbs_cmd.c</code></td><td>1 s tick、模式事件、Qmax/Ra 提交事件、SBS 读回</td><td>不重复实现公式</td></tr></tbody></table></div><p> 这种分层不是为了“好看”，而是为了把最难验证的部分隔离：<code>it_core.c</code> 是纯函数/小状态机，可脱离硬件跑单元测试；<code>it_commit.c</code> 是唯一写 DF 的地方，可单独做掉电注入；<code>it_task.c</code> 只负责把事件排进去。TI 的 R5 固件把这些都封装在芯片内部，我们无法看到源码；上面的文件划分是参考实现的设计，目标是把 R5 文档中可观察的行为映射到可控代码。 </p><h2 id="二、c-数据结构-单位先写进名字-再写进注释" tabindex="-1">二、C 数据结构：单位先写进名字，再写进注释 <a class="header-anchor" href="#二、c-数据结构-单位先写进名字-再写进注释" aria-label="Permalink to &quot;二、C 数据结构：单位先写进名字，再写进注释&quot;">​</a></h2><p> 13 篇的 Python 用 float 便于读数；固件里更推荐整数：<strong>Qmax/Ra 用 mAh/mΩ 整数；电流 mA；温度 0.1 K；DOD 用 Q15（0..32768）；电荷累计用 µAh 或带余数的分子。</strong>下面骨架中的 <code>it_state_t</code> 只保存算法会改写的状态；化学表、阈值表建议 <code>const</code> 放 Flash。C 代码在下方第五节给出，本表先列字段与单位。 </p><div class="table-wrap"><table class="data"><caption>表 2 · IT 状态量在 C 中的单位、范围与来源（来源：R5 TRM 17.14 / 17.15、BCFGX）</caption><thead><tr><th>C 字段</th><th>类型（示意）</th><th>单位 / 编码</th><th>默认 / 范围</th><th>注意</th></tr></thead><tbody><tr><td><code>qmax_mah</code></td><td><code>int32_t</code></td><td>mAh</td><td>4400；0..32767</td><td>Qmax Pack；四串 Qmax 另存 <code>qmax_cell_mah[4]</code></td></tr><tr><td><code>ra_mohm[4][15]</code></td><td><code>int32_t</code></td><td>mΩ @25 ℃</td><td>67…658（四串相同）</td><td>双表：活动/备用，由 flag 切换</td></tr><tr><td><code>dod0_q15</code></td><td><code>int32_t</code></td><td>Q15：0..32768</td><td>0=满电，32768=空</td><td>有效 OCV 锚点；学习后更新</td></tr><tr><td><code>dod_q15</code></td><td><code>int32_t</code></td><td>Q15</td><td>0..32768</td><td><code>DOD0 + Q/(Qmax)×Q15</code>，饱和</td></tr><tr><td><code>passed_uah</code></td><td><code>int64_t</code> 或 int32+余数</td><td>µAh</td><td>0..Qmax×1000</td><td>建议 64 位或 Q32 分子；每 1 s 累加</td></tr><tr><td><code>temp_01k</code></td><td><code>int16_t</code></td><td>0.1 K</td><td>2332..3932</td><td>2832=10.05 ℃；不是 0.1 ℃</td></tr><tr><td><code>update_status</code></td><td><code>uint8_t</code></td><td>R5 位域</td><td>0x00..0x0E</td><td>bit2 Enable；bit1:0 更新档；bit3 field 位</td></tr><tr><td><code>rscale_q12</code></td><td><code>int32_t</code></td><td>Q12（4096=1.0）</td><td>约 0.2..5.0</td><td>只在仿真/更新中临时使用，落盘前归一化</td></tr><tr><td><code>relax_s</code></td><td><code>uint32_t</code></td><td>s（饱和）</td><td>0..18000</td><td>RELAX 计时；进入/退出清零规则见第 10 篇</td></tr></tbody></table></div><h2 id="三、任务与事件-1-秒、100-秒、5-小时分别做什么" tabindex="-1">三、任务与事件：1 秒、100 秒、5 小时分别做什么 <a class="header-anchor" href="#三、任务与事件-1-秒、100-秒、5-小时分别做什么" aria-label="Permalink to &quot;三、任务与事件：1 秒、100 秒、5 小时分别做什么&quot;">​</a></h2><p> R5 TRM 把 IT 描述为“静置时取 OCV、放电时更新 Ra、电流积分推进 DOD”，但实现时若把所有逻辑都放在 1 s 定时器里，会有两个问题：Flash 写回阻塞、watchdog 超时；以及 <code>MaxSimulationIterations=30</code> 的电压仿真实在不适合在中断里做。推荐的调度是：<strong>1 s 只做积分与轻量状态机；仿真与 Qmax/Ra 提交放到事件上下文；Flash 提交再延后到安全窗口。</strong></p><div class="table-wrap"><table class="data"><caption>表 3 · 参考固件的任务/事件与周期（R5 默认参数见括号）</caption><thead><tr><th>触发</th><th>做什么</th><th>约束 / 依据</th></tr></thead><tbody><tr><td>每 1 s（tick）</td><td>电流积分到 <code>passed_uah</code>；更新 <code>dod_q15</code>；充放电/静置计时器；温度选择；模式切换条件</td><td>单位与余数；不做 Flash；电流阈值 100/50/10 mA、Relax 1 s/60 s</td></tr><tr><td>每 100 s（或 OCV 更新节拍）</td><td>RELAX 下检查 dV/dt；积累 OCV 候选；Fast OCV 窗口</td><td>TRM 6.4.2/6.4.3；<code>QmaxDetect.wake_up=100 s</code>、<code>MinRelaxTime=600 s</code>、<code>PrimeRelaxTime=500 s</code></td></tr><tr><td>RELAX 进入/退出</td><td>清/置 REST/VOK 等状态位；有效 OCV → 更新 DOD0；发起 Qmax 评估</td><td>OCVFR 48 h（<code>MinRelaxTimeAfterCharge=17280×10 s</code>）；<code>QmaxDetect.MaxTime=18000 s</code> 超时</td></tr><tr><td>放电中跨 Ra 网格</td><td>计算当前格点 Ra；满足进程/最小点数后更新 RAM 表与 RScale</td><td><code>MinResistancePoints=4</code>；<code>Ra Filter=800</code>；<code>Ra Max Delta=15%</code>；<code>MaxCurrentChange=10%</code></td></tr><tr><td>Qmax/Ra 接受</td><td>写持久化候选、CRC 校验、切换活动表/状态；更新 Update Status</td><td>禁止在 ISR 中写；<code>Qmax Delta=5%</code>、<code>Qmax Upper Bound=130%</code></td></tr><tr><td>每 5 h（RELAX）</td><td>若在 RELAX，重算 RM/FCC（<code>RelaxRemCapUpdateTime=18000 s</code>）</td><td>TRM 6.5 列出的更新条件之一</td></tr><tr><td>充放电起点/终点、温度变化 &gt;5 ℃</td><td>重跑仿真更新 FCC/RM；检查 Qmax/Ra 门禁</td><td>TRM 6.5；<code>TempDelta=50×0.1 K=5 K</code></td></tr></tbody></table></div><h2 id="四、关键路径-c-骨架" tabindex="-1">四、关键路径 C 骨架 <a class="header-anchor" href="#四、关键路径-c-骨架" aria-label="Permalink to &quot;四、关键路径 C 骨架&quot;">​</a></h2><p> 下面 C 骨架展示四件事：<strong>1 s 积分与 DOD</strong>、<strong>门禁优先的 Qmax 更新</strong>、<strong>Ra 双表提交</strong>、<strong>不浮点的 Q15 单位</strong>。它省略了中断入口、驱动实现与错误处理；<strong>未在本机编译</strong>（本环境无 C 编译器），因此只作为结构参考；具体位宽、编译器与 RTOS 原语需按项目替换。完整 Python 核心见第 13 篇，可与本骨架逐函数对应。 </p><pre><code>/* Illustrative C skeleton for BQ40Z50-R5 IT core (not TI source, not compiled here). */
#include &lt;stdint.h&gt;
#include &lt;stdbool.h&gt;

#define IT_GRID_POINTS 15
#define IT_CELLS 4
#define IT_Q15 32768
#define IT_QMAX_DELTA_PCT 5
#define IT_QMAX_UPPER_PCT 130
#define IT_FIRST_MIN_PCT 90
#define IT_NORMAL_MIN_PCT 37
#define IT_TEMP_MIN_01K 2832
#define IT_TEMP_MAX_01K 3132

typedef struct {
    int32_t qmax_mah;                  /* 4400 initial, per pack */
    int32_t qmax_cell_mah[IT_CELLS];   /* 4400 initial */
    int32_t ra_mohm[IT_CELLS][IT_GRID_POINTS]; /* 25 C, active bank */
    int32_t rscale_q12;                /* 4096 == 1.0 */
    int32_t dod0_q15;                  /* 0..32768, 0=full */
    int32_t dod_q15;                   /* current DOD, 0..32768 */
    int32_t passed_uah;                /* unsigned discharge charge */
    uint8_t update_status;             /* 0x04 enabled, 0x05 Qmax, 0x06 Qmax+Ra */
    uint8_t mode;                      /* 0 relax, 1 charge, 2 discharge */
    int32_t relax_s;
    int16_t temp_01k;
} it_state_t;

typedef struct {
    int32_t design_capacity_mah;
    int16_t term_voltage_mv;
    int16_t term_min_cell_mv;
    uint8_t load_mode;                 /* 0 constant current, 1 constant power */
    uint8_t load_select;               /* 0..7 */
} it_cfg_t;

typedef struct {
    int32_t q_mah;                     /* |charge| between two OCV anchors */
    int32_t dod0_q15;
    int32_t dod1_q15;
    int16_t temp_01k;
    bool flat_ocv;
} it_anchor_t;

/* 1-second tick: rational charge accumulator + DOD advance (no float). */
void it_tick_1s(it_state_t *s, int32_t current_ma, int32_t *rem_num)
{
    uint32_t num = (current_ma &lt; 0) ? (uint32_t)(-current_ma) * 1000u : 0u;
    uint32_t q_uah = num / 3600u;
    *rem_num += (int32_t)(num % 3600u);
    if (*rem_num &gt;= 3600) { q_uah += (uint32_t)(*rem_num / 3600); *rem_num %= 3600; }
    s-&gt;passed_uah += (int32_t)q_uah;
    if (s-&gt;qmax_mah &gt; 0) {
        /* DOD delta Q15 = passed_uah * Q15 / (qmax_mah * 1000) */
        int64_t den = (int64_t)s-&gt;qmax_mah * 1000;
        s-&gt;dod_q15 = s-&gt;dod0_q15 + (int32_t)((s-&gt;passed_uah * (int64_t)IT_Q15) / den);
        if (s-&gt;dod_q15 &gt; IT_Q15) s-&gt;dod_q15 = IT_Q15;
        if (s-&gt;dod_q15 &lt; 0) s-&gt;dod_q15 = 0;
    }
    if (s-&gt;mode == 2) s-&gt;relax_s = 0;
}

/* Gate-first Qmax update, mirroring the Python reference&#39;s order. */
bool it_try_qmax(const it_cfg_t *cfg, it_state_t *s, const it_anchor_t *a)
{
    if ((s-&gt;update_status &amp; 0x04u) == 0u) return false;
    if (a-&gt;temp_01k &lt; IT_TEMP_MIN_01K || a-&gt;temp_01k &gt; IT_TEMP_MAX_01K) return false;
    if (a-&gt;flat_ocv) return false;
    int32_t delta_q15 = (a-&gt;dod1_q15 &gt; a-&gt;dod0_q15) ? (a-&gt;dod1_q15 - a-&gt;dod0_q15) : (a-&gt;dod0_q15 - a-&gt;dod1_q15);
    int32_t change_pct = (a-&gt;q_mah * 100) / cfg-&gt;design_capacity_mah;
    bool first = (s-&gt;update_status &amp; 0x03u) == 0u;
    int32_t need = first ? IT_FIRST_MIN_PCT : IT_NORMAL_MIN_PCT;
    if (change_pct &lt; need || delta_q15 * 100 &lt; need * IT_Q15) return false;
    int32_t measured = (int32_t)((int64_t)a-&gt;q_mah * IT_Q15 / delta_q15);
    int32_t cap = (cfg-&gt;design_capacity_mah * IT_QMAX_DELTA_PCT) / 100;
    int32_t q = measured;
    if (q &gt; s-&gt;qmax_mah + cap) q = s-&gt;qmax_mah + cap;
    if (q &lt; s-&gt;qmax_mah - cap) q = s-&gt;qmax_mah - cap;
    int32_t upper = (cfg-&gt;design_capacity_mah * IT_QMAX_UPPER_PCT) / 100;
    if (q &gt; upper) q = upper;
    if (q &lt;= 0) return false;
    /* First update has no smoothing; subsequent updates would blend with Qmax Filter. */
    s-&gt;qmax_mah = q;
    s-&gt;update_status = (uint8_t)((s-&gt;update_status &amp; 0xF8u) | 0x05u);
    s-&gt;passed_uah = 0;
    return true;
}

/* Commit is an event, not a 1-s job: write new bank + CRC, verify, then flip flags. */
extern int df_write_ra_bank(uint8_t bank, const int32_t ra[IT_CELLS][IT_GRID_POINTS]);
extern int df_verify_ra_bank(uint8_t bank);
extern int df_set_ra_flags(uint8_t bank);
bool it_commit_ra(it_state_t *s, uint8_t new_bank)
{
    if (df_write_ra_bank(new_bank, s-&gt;ra_mohm) != 0) return false;
    if (df_verify_ra_bank(new_bank) != 0) return false;
    if (df_set_ra_flags(new_bank) != 0) return false;
    return true;
}
</code></pre><p> 最值得借鉴的是 <code>it_try_qmax()</code> 的顺序：<strong>先检查使能/温度/平坦区/Δ容量与 ΔDOD</strong>，再计算 <code>Qmax=ΔQ/ΔDOD</code>，再做 5% 限幅、130% 上界、&gt;0 检查；最后才写 <code>update_status</code>。在真实固件里还要补：Qmax 平滑、Fast Qmax 分支、Ra 更新后的 0x06 状态、以及写入失败时不要提前改状态。Qmax 的 <code>Update Status</code> 位（bit2 Enable、bits1:0 更新档、bit3 field）是“算法结果”和“持久化结果”的共同账本，切勿在写 Flash 之前就把 0x0E 报给上层。 </p><h2 id="五、定点化-为什么-1-秒截断会积累误差" tabindex="-1">五、定点化：为什么 1 秒截断会积累误差 <a class="header-anchor" href="#五、定点化-为什么-1-秒截断会积累误差" aria-label="Permalink to &quot;五、定点化：为什么 1 秒截断会积累误差&quot;">​</a></h2><p> R5 的 <code>Qinc=40×0.1%=4.0%</code> 是仿真步长，不是积分步长；电流积分通常按 1 s 或更快的采样。若每秒算 <code>q_uah += |I_mA| × 1000 / 3600</code> 并直接截断，2000 mA 时每秒只丢 0.555 µAh；一小时丢 2000 µAh，看起来很小，但在 <code>Qmax</code> 学习、低电流长时间静置及库仑计偏移误差累计时会并入 DOD。更稳妥的做法是用<strong>余数累加</strong>：把 <code>|I_mA|×1000</code> 作为分子、3600 为分母，每次把整数商加到 <code>q_uah</code>，余数保留到下一次；这样 1 小时误差为 0，DOD 的 Q15 量化误差在 Qmax 4400 mAh 下也只有约 0.001–0.002 个百分点。下面的 Python Demo 实测了这一点，并给出 CRC16 对状态记录的一比特翻转检测。 </p><p> 在 RAM 预算上也要提前算账：一块 <code>it_state_t</code> 若保存 4 串 × 15 点 Ra（<code>int32_t</code>）约 240 B，再加 Qmax、DOD、积分、计时、模式与平滑状态，通常不到 1 KB；若再存一套备用 Ra 表与日志缓存，约 2–4 KB。相比片上 SRAM 这不算大，但不能在中断里用大栈数组做 30 次仿真：把仿真工作区（最多 32 个点及临时变量）做成静态 <code>it_scratch_t</code>，并在任务入口处检查“上一轮是否未完成”。若 MCU 只有 8–16 KB RAM，优先保证状态与 Ra 双表，再压缩 OCV/Rb 表到 Flash 只读；不要在运行时复制整张 40 点 OCV 表到 RAM。 </p><pre><code>&quot;&quot;&quot;Fixed-point / persistence helper demo for the IT C-port article.&quot;&quot;&quot;
import struct

Q15 = 32768
QMAX_MAH = 4400
DOD0_Q15 = round(0.10 * Q15)
FULL_MAH = 4400


def integrate_acc(current_ma, seconds):
    &quot;&quot;&quot;1-s samples; exact rational accumulator in uAh (mA*s*1000/3600).&quot;&quot;&quot;
    q_uah = 0
    rem = 0
    for _ in range(seconds):
        num = abs(current_ma) * 1000  # mA*s -&gt; numerator of uAh/3600
        q_uah += num // 3600
        rem += num % 3600
        if rem &gt;= 3600:
            q_uah += rem // 3600
            rem %= 3600
    return q_uah


def integrate_trunc(current_ma, seconds):
    &quot;&quot;&quot;Naive per-second truncation: loses the fractional uAh each tick.&quot;&quot;&quot;
    q_uah = 0
    for _ in range(seconds):
        q_uah += (abs(current_ma) * 1000) // 3600
    return q_uah


def crc16_ccitt(data):
    crc = 0xFFFF
    for b in data:
        crc ^= b &lt;&lt; 8
        for _ in range(8):
            crc = ((crc &lt;&lt; 1) ^ 0x1021) &amp; 0xFFFF if crc &amp; 0x8000 else (crc &lt;&lt; 1) &amp; 0xFFFF
    return crc


print(&quot;== 1-s integration at 2000 mA (Qmax 4400 mAh, DOD0 10%) ==&quot;)
print(&quot;   t(s)   exact_mAh  acc_uAh  trunc_uAh  dod_exact%  dod_q15%  err_pp&quot;)
for s in (900, 1800, 2700, 3600):
    acc = integrate_acc(2000, s)
    tr = integrate_trunc(2000, s)
    exact = 2000 * s / 3600
    ex_dod = 0.10 + exact / FULL_MAH
    q_delta = (acc * Q15) // (FULL_MAH * 1000)
    q_dod = DOD0_Q15 + q_delta
    print(f&quot;  {s:5d} {exact:10.3f} {acc:9d} {tr:9d} {ex_dod*100:10.4f} {q_dod/Q15*100:9.4f} {(q_dod/Q15-ex_dod)*100:7.4f}&quot;)
print(&quot;  truncation error over 3600 s:&quot;, integrate_acc(2000, 3600)-integrate_trunc(2000, 3600), &quot;uAh&quot;)

print(&quot;\\n== CRC16-CCITT over a packed Ra/Qmax state record ==&quot;)
rec = struct.pack(&#39;&lt;HBBH15H&#39;, 4200, 0x06, 0x01, 0x0000, *([110, 71, 83, 110, 96, 77, 96, 86, 84, 82, 81, 92, 103, 123, 658]))
print(&quot;  record bytes:&quot;, len(rec), &quot;CRC=0x%04X&quot; % crc16_ccitt(rec))
bad = bytearray(rec); bad[4] ^= 0x01
print(&quot;  one bit flip -&gt; CRC=0x%04X&quot; % crc16_ccitt(bytes(bad)))
print(&quot;  CRC differs:&quot;, crc16_ccitt(rec) != crc16_ccitt(bytes(bad)))
</code></pre><p>实际运行输出：</p><pre><code>== 1-s integration at 2000 mA (Qmax 4400 mAh, DOD0 10%) ==
   t(s)   exact_mAh  acc_uAh  trunc_uAh  dod_exact%  dod_q15%  err_pp
    900    500.000    500000    499500    21.3636   21.3623 -0.0013
   1800   1000.000   1000000    999000    32.7273   32.7271 -0.0002
   2700   1500.000   1500000   1498500    44.0909   44.0887 -0.0022
   3600   2000.000   2000000   1998000    55.4545   55.4535 -0.0011
  truncation error over 3600 s: 2000 uAh

== CRC16-CCITT over a packed Ra/Qmax state record ==
  record bytes: 36 CRC=0x5741
  one bit flip -&gt; CRC=0x0E07
  CRC differs: True</code></pre><p> 输出中 <code>acc_uAh</code>（余数累加）在 3600 s 时恰好是 2,000,000 µAh；<code>trunc_uAh</code> 少 2000 µAh，即 0.045% 电量、约 0.05 个百分点 DOD（按 4400 mAh）。<code>dod_q15%</code> 与精确值的差在 −0.0022 到 −0.0002 个百分点之间，这是 Q15 量化与整数除法的正常误差；若改成“每个采样直接截断再累加”，误差会更大且随采样频率变化。C 实现建议将 <code>passed_uah</code> 保留为整数，DOD 显示时再换算；不要每一步把 DOD 量化后再反推电荷。 </p><h2 id="六、掉电安全-双表、crc-与提交顺序" tabindex="-1">六、掉电安全：双表、CRC 与提交顺序 <a class="header-anchor" href="#六、掉电安全-双表、crc-与提交顺序" aria-label="Permalink to &quot;六、掉电安全：双表、CRC 与提交顺序&quot;">​</a></h2><p> R5 的 Ra 双表通过 <code>R_a</code>/<code>xR_a</code> 两套表和 flag 交替写回，目的就是降低写入次数并保留旧表；本快照 block1 四个 flag 为 <code>0xFF55</code>，block2 为 <code>0xFFFF</code>。注意 TRM 明确“这些 flag 由固件更新，不建议手动修改”。参考固件的提交协议应模拟这个思想，不要照抄具体地址或直接操作 TI 的 flag： </p><ol class="steps"><li><strong>准备候选：</strong>把新的 Qmax/Ra/RScale/UpdateStatus 写到 RAM 候选区，先用同一个 CRC/签名算法算好校验值。</li><li><strong>写备用区：</strong>选当前非活动的 bank（或单独 journal slot），写入整块并回读；写失败/不匹配则保留旧表、放弃本次更新。</li><li><strong>验证：</strong>读回 CRC/字段范围（Qmax 0..32767、Ra 0..32767、Ra 非负）与 UpdateStatus 合法性。</li><li><strong>切换活动标志：</strong>在确认新块完整后，以小原子写/两步标记切换活动 bank；不要在旧表仍活动时改其内容。</li><li><strong>清理旧块：</strong>确认新表已活动且下一次读回正确后，才把旧块标为备用；如果掉电发生在切换前，旧表仍然可用。</li><li><strong>写入节流：</strong>R5 的 LTFlash 更新有 10 h 量级周期；IT 的 Qmax/Ra 也不应每 1 s 写。把“检测到变化 → 候选 → 安全窗口提交”做成事件，而不是在 tick 里写。</li></ol><p> CRC 只是错误检测，不是安全认证，也不能保证恶意篡改；它解决的是掉电写一半、位翻转与“新表/旧表拼在一起”的完整性问题。R5 的 <code>Integrity</code> 与 <code>StaticChemDFSignature</code> 是数据闪存校验和（见第 10 章），本参考的 CRC16-CCITT 是示意；量产应使用 TI 的校验/签名流程，并保留日志与版本号。对 <code>UpdateStatus</code> 的写入也必须跟随数据提交：先保证新 Qmax/Ra 已持久化，再置位“已更新”，否则掉电后上层会认为学过、实际表还是旧的。 </p><h2 id="七、编译期边界与安全" tabindex="-1">七、编译期边界与安全 <a class="header-anchor" href="#七、编译期边界与安全" aria-label="Permalink to &quot;七、编译期边界与安全&quot;">​</a></h2><ul><li><strong>不要 <code>malloc</code>。</strong>状态、表与临时仿真数组静态分配；最大仿真迭代 30 次，可预分配 32 个点。</li><li><strong>浮点不是禁忌。</strong>若 MCU 有 FPU（如 Cortex-M4F），参考计算可直接用 float，只要保证与验证工具的数值误差可接受；若用定点，必须像上表一样给每个量写单位与 Q 格式，且 <code>exp()</code> 用查表/多项式并在温度范围内校验。</li><li><strong>当前符号与电压方程。</strong>本参考使用 TI 电流口径（充电正、放电负）：<code>Vcell=OCV+I×R</code>；若你的 HAL 以放电为正，进入核心前统一取负，避免 Ra 残差与仿真符号同时错。</li><li><strong>温度选择。</strong>R5 <code>GaugingExt=0x005A</code> 的 TS 位按 R5 表解读为使用最低温度（与既有 R5 文章一致）；<code>TempMin/Max</code> 门禁使用 0.1 K 原始值，不混入 ℃。</li><li><strong>看门狗。</strong>单次 <code>simulate()</code> 最多 30 次、每次几个 exp/插值；若 1 s 任务中还要跑 4 串仿真，预算要实算；超过预算可把仿真放到低优先级任务/事件，不能拖垮 tick。</li><li><strong>不做未授权写入。</strong>量产固件不要改 <code>DesignResistance</code>、Ra flag、OCV 表与 <code>UpdateStatus</code> 的 field 位；这些属于产线代码/学习结果，需权限与流程。</li></ul><h2 id="八、python-与-c-的对账-移植前先逐项签收" tabindex="-1">八、Python 与 C 的对账：移植前先逐项签收 <a class="header-anchor" href="#八、python-与-c-的对账-移植前先逐项签收" aria-label="Permalink to &quot;八、Python 与 C 的对账：移植前先逐项签收&quot;">​</a></h2><p> 把第 13 篇的 Python 核心搬到 C，最常见的错误并不是“语法写错”，而是<strong>单位、舍入、符号或更新时机在某一层悄悄变了</strong>。建议在移植前做一张对账表：每个核心量都写清 Python 的表示、C 的表示、舍入规则、更新时机与测试向量。下表给出参考实现建议的对照；真正项目应把它固化成测试夹具，每换一次固件/化学表都跑一遍。 </p><div class="table-wrap"><table class="data"><caption>表 4 · Python 参考与 C 固件的逐项对账（来源：本参考设计；R5 字段单位见 TRM 17.14/17.15）</caption><thead><tr><th>量 / 函数</th><th>Python 参考</th><th>C 实现建议</th><th>常见偏差与测试向量</th></tr></thead><tbody><tr><td>OCV(DOD,T)</td><td>float，40 点线性插值</td><td>mV 整数或 Q8；OCVb 先换算成 mV/℃ 再乘 ΔT</td><td>用 0/25/45 ℃ × DOD 10/50/90% 的 9 个向量对比；误差 ≤1 mV</td></tr><tr><td>DOD 反查</td><td>float 反插值</td><td>Q15 或 Q24；插值后饱和到 0..32768</td><td>OCV 4000 mV@25 ℃ → DOD≈25.87%；傅里叶/端点外推要夹紧</td></tr><tr><td>电流积分</td><td>µAh 有理数/演示用 float</td><td>µAh + 3600 余数，或 Q32 分子</td><td>2000 mA 1 h 应得 2,000,000 µAh；对比每秒截断的 −2000 µAh</td></tr><tr><td>DOD 更新</td><td>DOD0 + ΔQ/Qmax</td><td><code>dod0_q15 + passed_uah×32768/(qmax_mah×1000)</code>，64 位中间量</td><td>用 Qmax 4400、2500 mAh，检查 Q15 误差与饱和</td></tr><tr><td>Ra 温度模型</td><td>float exp</td><td>expf 或查表/分段近似；R_b 用 2^-16 换算</td><td>Ra[4]=96：0 ℃→241.7、25 ℃→96、45 ℃→66.8 mΩ</td></tr><tr><td>Qmax 门禁</td><td>显式短路顺序</td><td>同顺序；先做整数门限再算 ΔDOD/容量百分比</td><td>1800 mAh 首轮拒、4000 mAh 首轮过、45 ℃ 拒；检查 UpdateStatus 不提前变</td></tr><tr><td>Ra 更新 / RScale</td><td>滤波 0.8、限幅 15%</td><td>Q12/Q16 或整数百分比；只向更高 DOD 传播</td><td>Ra[4] 96→110.4、scale 1.15；检查 Ra[5]/Ra[6] 与 Ra[0..3] 未改</td></tr><tr><td>电压仿真</td><td>float；Qinc 4%、30 次</td><td>mA/mV/mΩ 整数；插值求 DOD_fin</td><td>4S/25 ℃/-2A → RM 3960/FCC 4400；-4A → FCC 4326</td></tr><tr><td>温度</td><td>℃ float</td><td>0.1 K 整数；换算仅在输出/文档层</td><td>2832→10.05 ℃；3132→40.05 ℃</td></tr></tbody></table></div><p> 对账表之外，还要检查“何时写”和“谁有权写”。R5 的 <code>Update Status</code> 有两层含义：bits1:0 是 Qmax/Ra 学习档，bit2 是 Enable，bit3 是 field 标志；如果 C 代码在 Qmax 门禁通过后立刻把状态写成 0x06，却在稍后写 Flash 时失败，重启后会出现“状态说学过、值还是旧值”。正确顺序是：<strong>门禁通过 → 在 RAM 计算候选 → 写入备用区 → 校验 → 切换活动标志 → 最后更新 UpdateStatus/对外状态</strong>；失败时保持旧状态并记录原因。对 Ra 也一样：先写备用表，旧表继续服务，验证后再切活动块；不要先清 flag 或先擦旧块。 </p><p> 最后，用“版本与配置文件”把每次变化固化：在状态记录里保存 <code>chem_id</code>、表版本、<code>DesignCapacity</code>、<code>TermVoltage</code>、<code>UpdateStatus</code>、Ra/RScale 与 Qmax；启动时若化学表/版本与持久化状态不匹配，应拒绝继续学习并走迁移/重学流程，而不是拿旧 Qmax 配新 ChemID。现场若质疑“为什么这台机器更早没电”，先比对这组版本字段与第 15/16 篇的日志，再谈算法公式；这比直接重置 Qmax 安全得多。 </p><h2 id="九、上板第一周-先证明-状态机与读写-正确-再证明-精度" tabindex="-1">九、上板第一周：先证明“状态机与读写”正确，再证明“精度” <a class="header-anchor" href="#九、上板第一周-先证明-状态机与读写-正确-再证明-精度" aria-label="Permalink to &quot;九、上板第一周：先证明“状态机与读写”正确，再证明“精度”&quot;">​</a></h2><p> 很多团队一上板就盯 RSOC 误差，结果一周都在追一个根本原因：<code>UpdateStatus</code> 没使能、温度单位读错或 Ra 表没有真正写进 DF。建议把上板验证拆成四个门槛，按顺序过：第一，<strong>只读/身份</strong>——确认能读到 R5 的 ChemID、DesignCapacity、Qmax、Ra 默认表与 UpdateStatus 初值，和 BCFGX/第 10 章一致；第二，<strong>模式与积分</strong>——用恒流源或电子负载构造 &gt;100 mA 放电、&lt;100 mA 或 &lt;10 mA 静置，观察模式切换时间（Dsg Relax 1 s、Chg Relax 60 s）与 DOD 随 ∫I dt 的变化，先不启用任何学习；第三，<strong>单参数学习</strong>——先只让 Qmax 学（Ra 更新关闭或未触发），检查 UpdateStatus 0x04→0x05，再用 0x0E 目标检查 Ra 与 Qmax 联动；第四，<strong>再谈精度</strong>——在不同温度/倍率下比较 RM/RSOC/FCC，区分 Qmax 误差、Ra 温度模型误差和 TermVoltage 设定误差。 </p><p> 这四步对应不同的证据：模式看状态位与日志，积分看累计电荷与 DOD，学习看 UpdateStatus 与读回 Qmax/Ra，精度看负载曲线。把“精度问题最后查”落实为流程，能少走很多弯路。例如，若第一周读到 <code>UpdateStatus=0x00</code>，后面所有“学不会”的讨论都不成立——它表示 IT 未使能（bit2 Enable=0），应先通过 <code>Gauging()</code> MAC 命令或产线流程开 GAUGE_EN/写 Manufacturing Status（注意 R5 的 mfgstat 默认 0x0000，见第 10 章）。另外，第 13 篇的参考输出可作为已知答案：若 C 代码在相同输入下得不到相同的 OCV→DOD 或 Ra 温度结果，优先检查定点单位和符号；如果“精度”对不上但模式和积分都对，才是前面 02–11 篇的模型/参数问题。 </p><p> 最后，保留一个“恢复出厂/重新学习”的受控入口：只在产线或明确验证场景使用，并记录旧 Qmax/Ra 与原因；现场不要用“清 Qmax 再让用户跑一轮”掩盖根因。R5 的 <code>UpdateStatus</code> 与 Ra 双表有各自的学习阶段语义，随意清零会把“已学过的参数”变成未学习状态，随后出现 SOC 跳变或长时间不更新；第 16 篇会按现象拆解这些误区，第 17 篇给出放行清单。 </p><p> 最后提醒：C 骨架只是结构参考，真正的“移植完成”以可执行测试为准——同一组 OCV/Ra/Qmax 输入下，C 输出与第 13 篇参考核心在约定容差内一致，且边界拒绝路径同样成立。没有这条对账，代码即使能编译、能上板，也不能认为实现了本专题的参考模型。 </p><div class="callout warn"><div class="c-ico" aria-hidden="true">⚠</div><div class="c-body"><span class="c-title">这是参考固件设计，不是 TI 的可烧录固件</span><p>TI 的 BQ40Z50-R5 内部固件并不开放；本页 C 骨架是依据 TRM/SLUA450 的公开行为与 R5 默认值编写的工程参考，未在真实器件上验证，也未编译。把它移植到产品前，必须按第 17 篇做单元测试、HIL、学习循环与掉电注入；任何“Qmax/Ra 写入成功”的判定，都应与实际读回和产线工具的结果一致。</p></div></div><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/gauge/11-it-implementation/">TI Impedance Track 算法实现 · 章节导览</a></li><li><a href="/gauge/11-it-implementation/13-python-reference.html">参考实现（一）：Python 核心模块</a> · <a href="/gauge/11-it-implementation/15-learning-walkthrough.html">一次完整学习循环</a></li><li><a href="/gauge/11-it-implementation/08-ra-update-rscale.html">Ra 在线更新与 RScale</a> · <a href="/gauge/11-it-implementation/10-state-machine.html">CHARGE/DISCHARGE/RELAX 状态机</a></li><li><a href="/gauge/11-it-implementation/17-validation-acceptance.html">IT 实现验收：测试与量产放行</a></li><li><a href="/gauge/11-it-implementation/16-failure-diagnosis.html">IT 故障模式与定位路径</a> · <a href="/gauge/10-r5-data-structures/">第 10 章：R5 完整数据结构</a></li></ul></div><section class="sources"><h2>资料来源</h2><ol><li>Texas Instruments, <em>BQ40Z50-R5 Technical Reference Manual</em>, SLUUCN4B（2023-01，rev. 2024-12）：§6 Gauging、§17.14.10 IT Config、§17.15 RA Table、§17.14.8 State/Update Status。<a href="https://www.ti.com/lit/ug/sluucn4b/sluucn4b.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">A</span></li><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq2750x Family</em>, SLUA450A（2008，rev. 2022）：Qmax、Ra、FCC/RM 与温度模型；其中 Ra 0 ℃ 归一化、500 s 等旧数值不可直接移植到 R5。<a href="https://www.ti.com/lit/an/slua450/slua450.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">B</span></li><li>用户提供的 BQ40Z50-R5 配置快照：<code>zt_flash.bcfgx</code>、<code>zt_flash_priv.bcfgx</code>、<code>zt_ra_flash.bcfgx</code>、<code>zt_chem_flash.bcfgx</code>（v5.05 build 96，2024-11-19）；Ra flags 与默认值见第 10 章数据字典。<span class="badge">D</span></li></ol><p>边界：C 代码为参考骨架、未在本机编译，也未在 BQ40Z50-R5 或目标 MCU 上运行；定点 Demo 与 CRC 输出为 Python 实测。Flash 驱动、DF 签名、TI 保护/写电压条件与 RTOS 调度需按实际平台实现；本页不构成功能安全或量产认证依据。</p></section>`,41)])])}const u=a(o,[["render",c]]);export{h as __pageData,u as default};
