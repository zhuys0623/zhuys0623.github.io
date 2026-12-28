import{_ as a,o as e,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"IT 实现验收：单元测试、HIL、学习周期与量产放行清单","description":"给 Impedance Track 实现一套可执行的验收：30 条单元测试向量、边界与故障注入、台架学习循环、Ra 双表掉电恢复、Golden Image 与量产放行清单；附可运行测试脚本与实跑结果。","frontmatter":{"title":"IT 实现验收：单元测试、HIL、学习周期与量产放行清单","description":"给 Impedance Track 实现一套可执行的验收：30 条单元测试向量、边界与故障注入、台架学习循环、Ra 双表掉电恢复、Golden Image 与量产放行清单；附可运行测试脚本与实跑结果。","outline":[2,3]},"headers":[],"relativePath":"gauge/11-it-implementation/17-validation-acceptance.md","filePath":"gauge/11-it-implementation/17-validation-acceptance.md","lastUpdated":1798321525000}'),o={name:"gauge/11-it-implementation/17-validation-acceptance.md"};function r(s,t,i,l,c,u){return e(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">电量计 · 11 TI Impedance Track 算法实现</div><h1>IT 实现验收：单元测试、HIL、学习周期与量产放行</h1><p class="doc-lead"> 一套 IT 实现“能跑出 SOC”不等于可以交付。真正的验收要回答四个问题：<strong>单函数算得对吗？门禁在边界上对吗？</strong>（单元/边界测试）<strong>放到台架上，一套学习循环能走通且能解释吗？</strong>（HIL/台架）<strong>掉电、重启、量产拷贝后状态还一致吗？</strong>（持久化/产线）<strong>哪些结果可以放行、哪些必须退回？</strong>（放行清单）本页把第 13 篇的参考核心变成 30 条可运行测试向量，再给出 HIL 场景、故障注入、Golden Image 与量产放行标准。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> IT-IMPL-VALID</span><span class="chip">维度：11 · TI IT 算法实现</span><span class="chip tone-brand">对象：BQ40Z50-R5 v5.05 · 验证与量产</span><span class="chip">来源等级：A/B/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="c-ico" aria-hidden="true">◆</div><div class="c-body"><span class="c-title">验收的核心不是“误差小”，而是“可解释、可复现、可恢复”</span><p>电量计的 SOC 误差会随电芯、温度、负载和老化变化；用某一轮 SOC 误差作为唯一放行条件，早晚会在下一批电芯上翻车。更可靠的验收是三层证据：① 公开规则与默认表上的<strong>数值向量</strong>可复算；② 边界/拒绝路径可复现，知道为什么没学；③ 学习结果、状态位与 DF 读回一致，掉电后可恢复。SOC 精度是系统目标，但 IT 实现的验收先要把这些“确定性”钉住。</p></div></div><h2 id="一、验收分层-从函数到产线" tabindex="-1">一、验收分层：从函数到产线 <a class="header-anchor" href="#一、验收分层-从函数到产线" aria-label="Permalink to &quot;一、验收分层：从函数到产线&quot;">​</a></h2><div class="table-wrap"><table class="data"><caption>表 1 · IT 验收的五个层级（来源：参考验证设计；R5 字段与门限来自 TRM/BCFGX）</caption><thead><tr><th>层级</th><th>对象</th><th>通过标准</th><th>失败时的处理</th></tr></thead><tbody><tr><td>L0 编译/静态</td><td>C 类型、位宽、单位、无未定义行为、无动态内存</td><td>编译 0 warning（按项目等级）；边界检查、MISRA/静态分析通过</td><td>修类型/单位/溢出，不进台架</td></tr><tr><td>L1 单元测试</td><td>OCV 插值反查、Ra 温度、Qmax 门禁、Ra 更新、仿真、状态位</td><td>30 条向量全过；误差在约定容差内</td><td>用第 13 篇参考核心对账</td></tr><tr><td>L2 边界/拒绝</td><td>温度、FlatVolt、37/90%、5%/130%、Ra 15%、FLAG/使能</td><td>每条拒绝路径可触发、可读原因、不错误改状态</td><td>补门禁或修单位/位域</td></tr><tr><td>L3 台架/HIL</td><td>完整充放电、静置、温度、负载、学习循环</td><td>Qmax/Ra 学习事件、UpdateStatus、FCC/RM 与日志自洽</td><td>回放参考核心；按第 16 篇排障</td></tr><tr><td>L4 持久化/产线</td><td>DF 写入、CRC/签名、Ra 双表、掉电恢复、Golden Image</td><td>掉电 10 次仍可恢复；产线读回一致；版本可追溯</td><td>修提交顺序/校验/产线流程</td></tr></tbody></table></div><p> 注意 L0/L1 通过不代表 L3 通过：参考核心用的是 R5 默认表与 40 点均布 DOD 假设；真实电芯的 OCV 轴、温度模型、老化与负载会影响台架结果。反之，L3 的 SOC 误差也不能替代 L1——如果 OCV 反查或 Qmax 门禁算错，测出来的“误差”没有意义。验收报告应同时列出每一层的证据与未覆盖项。 </p><h2 id="二、l1-单元测试-30-条可运行向量" tabindex="-1">二、L1 单元测试：30 条可运行向量 <a class="header-anchor" href="#二、l1-单元测试-30-条可运行向量" aria-label="Permalink to &quot;二、L1 单元测试：30 条可运行向量&quot;">​</a></h2><p> 第 13 篇的参考核心可以直接作为 L1 的黄金参考：OCV 正反查、Ra 温度模型、Qmax 门禁、Ra 更新/RScale、电压仿真与状态位解码，共 30 条断言。测试使用 R5 默认值（例如 Ra[4]=96 mΩ、OCV 50%@25 ℃=3830.0 mV、4000 mV 反查≈25.87% DOD、4 A 时 DOD_end≈98.32%），容差按物理量设置（mV 0.2、mΩ 0.2、DOD 0.05pp 等）。这些不是 TL 正式规范，而是本项目参考实现的回归基线；换 ChemID/配置后应更新期望值并保留变更记录。 </p><pre><code>&quot;&quot;&quot;Acceptance test vectors for the R5 IT reference core (runnable, stdlib only).&quot;&quot;&quot;
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
import it_reference as it

passed = 0
failed = 0


def check(name, got, want, tol=0.0):
    global passed, failed
    ok = abs(got - want) &lt;= tol if isinstance(want, (int, float)) else got == want
    print((&quot;PASS&quot; if ok else &quot;FAIL&quot;), name, &quot;| got=&quot;, got, &quot;want=&quot;, want)
    passed += ok
    failed += (not ok)


# 1. OCV / inverse
check(&quot;OCV 50% @25 C (mV)&quot;, round(it.ocv_at(0.5, 25), 1), 3830.0, 0.2)
check(&quot;OCV 50% @0 C (mV)&quot;, round(it.ocv_at(0.5, 0), 2), 3826.96, 0.05)
check(&quot;OCV 50% @45 C (mV)&quot;, round(it.ocv_at(0.5, 45), 2), 3832.43, 0.05)
check(&quot;inverse 4000 mV @25 C DOD %&quot;, round(it.dod_from_ocv(4000, 25) * 100, 2), 25.87, 0.05)
check(&quot;inverse endpoints clamp&quot;, (it.dod_from_ocv(9999, 25), it.dod_from_ocv(0, 25)), (0.0, 1.0))

# 2. Ra temperature model
check(&quot;Ra[4] @25 C mOhm&quot;, round(it.ra_at(it.RA_GRID[4] / 100, 25), 1), 96.0, 0.1)
check(&quot;Ra[4] @0 C mOhm&quot;, round(it.ra_at(it.RA_GRID[4] / 100, 0), 1), 241.7, 0.1)
check(&quot;Ra[4] @45 C mOhm&quot;, round(it.ra_at(it.RA_GRID[4] / 100, 45), 1), 66.8, 0.1)
check(&quot;Ra[14] @0 C mOhm&quot;, round(it.ra_at(1.0, 0), 1), 2004.4, 0.2)
check(&quot;Ra[14] @45 C mOhm&quot;, round(it.ra_at(1.0, 45), 1), 381.1, 0.2)

# 3. Qmax gates
d0 = 0.05
d_bad = 0.05 + 1800 / 4100
d_ok = 0.05 + 4000 / 4200
check(&quot;first 1800 mAh rejected&quot;, it.try_qmax_update(d0, d_bad, 1800, 25, 0x04, old_qmax=4400).accepted, False)
r = it.try_qmax_update(d0, d_ok, 4000, 25, 0x04, old_qmax=4400)
check(&quot;first 4000 mAh accepted&quot;, r.accepted, True)
check(&quot;first measured Qmax&quot;, round(r.measured, 1), 4200.0, 0.2)
check(&quot;45 C rejected&quot;, it.try_qmax_update(d0, d_ok, 4000, 45, 0x04, old_qmax=4400).accepted, False)
check(&quot;flat OCV rejected&quot;, it.try_qmax_update(d0, 0.60, 4000, 25, 0x04, flat_ocv=True, old_qmax=4400).accepted, False)
check(&quot;disabled rejected&quot;, it.try_qmax_update(d0, d_ok, 4000, 25, 0x00, old_qmax=4400).accepted, False)

# 4. Ra update / RScale
st = it.ITState()
v = it.ocv_at(it.RA_GRID[4] / 100, 25) + (-2.0) * 120.0
r = it.apply_ra_update(st, 4, (v - it.ocv_at(it.RA_GRID[4] / 100, 25)) / (-2.0), 25)
check(&quot;Ra update accepted&quot;, r[&quot;ok&quot;], True)
check(&quot;Ra[4] filtered (mOhm)&quot;, round(st.ra0[4], 1), 110.4, 0.1)
check(&quot;RScale&quot;, round(r[&quot;scale&quot;], 3), 1.15, 0.001)
check(&quot;Ra[5] scaled&quot;, round(st.ra0[5], 2), 88.55, 0.01)
check(&quot;Ra[3] untouched&quot;, round(st.ra0[3], 1), 110.0, 0.1)

# 5. Voltage simulation
s = it.simulate(0.10, 25, -2.0)
check(&quot;2 A DOD_end %&quot;, round(s[&quot;dod_end&quot;] * 100, 2), 100.0, 0.05)
check(&quot;2 A RM mAh&quot;, round(s[&quot;rm&quot;], 1), 3960.0, 0.2)
s4 = it.simulate(0.10, 25, -4.0)
check(&quot;4 A DOD_end %&quot;, round(s4[&quot;dod_end&quot;] * 100, 2), 98.32, 0.05)
check(&quot;4 A FCC mAh&quot;, round(s4[&quot;fcc&quot;], 1), 4326.0, 0.5)

# 6. UpdateStatus bit meaning
def decode(v):
    upd = {0: &quot;none&quot;, 1: &quot;qmax&quot;, 2: &quot;qmax+ra&quot;, 3: &quot;rsvd&quot;}[v &amp; 3]
    return (bool(v &amp; 8), bool(v &amp; 4), upd)

check(&quot;0x04 decode&quot;, decode(0x04), (False, True, &quot;none&quot;))
check(&quot;0x06 decode&quot;, decode(0x06), (False, True, &quot;qmax+ra&quot;))
check(&quot;0x0E decode&quot;, decode(0x0E), (True, True, &quot;qmax+ra&quot;))
check(&quot;Gauging default field fast off&quot;, (0xD0FE &gt;&gt; 8) &amp; 1, 0)
check(&quot;Gauging field fast enabled&quot;, (0xD0FE | 0x0100) &amp; 0xFF00, 0xD100)

print(f&quot;\\nSUMMARY: {passed} passed, {failed} failed&quot;)
if failed:
    raise SystemExit(1)
</code></pre><p>实跑输出（2026-12-26，Python 3.12，Windows；命令：<code>python it_validation_demo.py</code>）：</p><pre><code>PASS OCV 50% @25 C (mV) | got= 3830.0 want= 3830.0
PASS OCV 50% @0 C (mV) | got= 3826.96 want= 3826.96
PASS OCV 50% @45 C (mV) | got= 3832.43 want= 3832.43
PASS inverse 4000 mV @25 C DOD % | got= 25.87 want= 25.87
PASS inverse endpoints clamp | got= (0.0, 1.0) want= (0.0, 1.0)
PASS Ra[4] @25 C mOhm | got= 96.0 want= 96.0
PASS Ra[4] @0 C mOhm | got= 241.7 want= 241.7
PASS Ra[4] @45 C mOhm | got= 66.8 want= 66.8
PASS Ra[14] @0 C mOhm | got= 2004.4 want= 2004.4
PASS Ra[14] @45 C mOhm | got= 381.1 want= 381.1
PASS first 1800 mAh rejected | got= False want= False
PASS first 4000 mAh accepted | got= True want= True
PASS first measured Qmax | got= 4200.0 want= 4200.0
PASS 45 C rejected | got= False want= False
PASS flat OCV rejected | got= False want= False
PASS disabled rejected | got= False want= False
PASS Ra update accepted | got= True want= True
PASS Ra[4] filtered (mOhm) | got= 110.4 want= 110.4
PASS RScale | got= 1.15 want= 1.15
PASS Ra[5] scaled | got= 88.55 want= 88.55
PASS Ra[3] untouched | got= 110 want= 110.0
PASS 2 A DOD_end % | got= 100.0 want= 100.0
PASS 2 A RM mAh | got= 3960.0 want= 3960.0
PASS 4 A DOD_end % | got= 98.32 want= 98.32
PASS 4 A FCC mAh | got= 4326.0 want= 4326.0
PASS 0x04 decode | got= (False, True, &#39;none&#39;) want= (False, True, &#39;none&#39;)
PASS 0x06 decode | got= (False, True, &#39;qmax+ra&#39;) want= (False, True, &#39;qmax+ra&#39;)
PASS 0x0E decode | got= (True, True, &#39;qmax+ra&#39;) want= (True, True, &#39;qmax+ra&#39;)
PASS Gauging default field fast off | got= 0 want= 0
PASS Gauging field fast enabled | got= 53504 want= 53504

SUMMARY: 30 passed, 0 failed</code></pre><p> 30 条全部通过说明参考核心在默认表上的算术与门禁自洽。它不能证明 TI 固件的内部实现相同，也不能证明真实电芯精度。接到项目时，应把期望值换成项目实际 BCFGX 的 OCV/Ra/Qmax 与项目定义的容差，并为以下边界补测试：温度正好 2832/3132（0.1 K）与 ±1、平坦区 3812/3760 mV 边界、ΔQ 为 Design×90%/37% 边界、Qmax 单次限幅 ±220 mAh、130% 上界、Ra 单次 15% 与 RScale 传播、5 h/48 h 计时器边界（用可控时钟而非真实等待）。 </p><h2 id="三、l2-边界与故障注入-验证-学不会-是对的" tabindex="-1">三、L2 边界与故障注入：验证“学不会”是对的 <a class="header-anchor" href="#三、l2-边界与故障注入-验证-学不会-是对的" aria-label="Permalink to &quot;三、L2 边界与故障注入：验证“学不会”是对的&quot;">​</a></h2><p> L2 不是测“能不能学”，而是测“门禁是否拒绝、拒绝是否安全”。每条拒绝路径都应满足三件事：<strong>拒绝原因明确、Qmax/Ra/UpdateStatus 不被错误修改、后续满足条件仍可学习</strong>。用第 16 篇的 12 类模式反过来做用例：把温度设在 10.05/40.05 ℃ 之外；OCV 落在 FlatVolt 内；首学只放 40%；ΔDOD 只有 20%；45 ℃ 尝试；默认 0xD0FE 下现场 Fast Qmax；Ra 只跨 3 个网格；Qmax 离群超过 ±220 mAh；Ra 更新时电流/电压不满足滤波；DF 写入后立即断电；Ra 双表写入一半掉电；UpdateStatus 写入前掉电。每一条都应留下“预期拒绝/保持”的断言，而不是只看最后 SOC。 </p><div class="table-wrap"><table class="data"><caption>表 2 · L2 故障注入用例与预期结果（参考测试设计；默认值来自 R5）</caption><thead><tr><th>注入</th><th>操作</th><th>预期</th><th>证据</th></tr></thead><tbody><tr><td>温度超窗</td><td>25→45 ℃；相同有效 OCV；重试 Qmax</td><td>拒绝，Qmax 不变，原因含 temperature</td><td>accepted=false；UpdateStatus 不变</td></tr><tr><td>平坦区 OCV</td><td>将锚点放到 60% DOD（OCV≈3790 mV）</td><td>拒绝，原因含 flat/OCVFR</td><td>OCV 在 3760–3812 mV；不走 Fast</td></tr><tr><td>首学不足 90%</td><td>放 1800 mAh（40.9% Design）</td><td>拒绝：delta capacity &lt; first gate 90%</td><td>UpdateStatus 仍 0x04；Qmax 4400</td></tr><tr><td>后续不足 37%</td><td>放 800 mAh（18.2% Design）</td><td>拒绝：delta capacity &lt; normal gate 37%</td><td>状态、Qmax 保持</td></tr><tr><td>默认 Fast 现场</td><td>Gauging=0xD0FE；RSOC&lt;10%；UpdateStatus=0x06</td><td>现场 Fast 不触发</td><td>bit8=0；无 0x0E</td></tr><tr><td>Ra 网格不足</td><td>只跨 3 个网格（&lt;MinResistancePoints=4）</td><td>不更新 Ra；Qmax 仍可独立评估</td><td>Ra 表不变；flags 不切</td></tr><tr><td>Qmax 离群</td><td>测得 3000 mAh（旧 4400）</td><td>按 5% Design=220 mAh 限幅到 4180</td><td>newQmax=4180；记录 measured/bounded</td></tr><tr><td>写入前断电</td><td>写新 Ra 块一半/切换 flag 前断电</td><td>旧表仍活动、可恢复；状态不显示已学</td><td>重启读回旧 Qmax/Ra；CRC/签名检查</td></tr><tr><td>更新状态顺序</td><td>先置 UpdateStatus，再写 DF，然后断电</td><td>应判为缺陷：状态与值不一致</td><td>重启读回不匹配，测试必须 FAIL</td></tr></tbody></table></div><h2 id="四、l3-台架-hil-学习循环与温度-负载矩阵" tabindex="-1">四、L3 台架/HIL：学习循环与温度/负载矩阵 <a class="header-anchor" href="#四、l3-台架-hil-学习循环与温度-负载矩阵" aria-label="Permalink to &quot;四、L3 台架/HIL：学习循环与温度/负载矩阵&quot;">​</a></h2><p> L3 的目标是验证“在受控的物理条件下，事件序列与状态变化符合第 15 篇的推演”。建议至少三段循环：<strong>产线首学</strong>（0x04→0x06）、<strong>现场常规学习</strong>（0x06 后 37% 窗口，双 OCV）、<strong>现场 Fast Qmax</strong>（若启用 bit8，0x06→0x0E）。每段都要记录：静置时长、OCV 有效性、dV/dt、温度、电流、累计电荷、DOD0/DOD、Qmax/Ra/RScale、UpdateStatus 与读回 DF。温度矩阵至少覆盖 15/25/35 ℃ 与一个超窗点（如 45 ℃）；负载矩阵覆盖低倍率（0.2C）与高倍率（1C），并用恒流/恒功率两种 LoadMode 检查 FCC/RM 的方向。 </p><p> 台架上最容易被忽略的是“静置”：TRM 的 OCV 条件不是“停一会儿”，而是 dV/dt 与时间、温度、平坦区共同决定的。首学循环中，两次 OCV 都要有效；如果第二次静置不够，DOD2 会被错误地读低/读高，进而让 Qmax 偏离。L3 报告里应写明“静置开始时间、结束时间、末段 dV/dt、温度、是否走 OCVFR 等待”，而不是仅写“已静置 2 小时”。Fast Qmax 的 L3 还要验证 <code>FAST_QMAX_FLD=1</code>、有前置 OCV、RSOC&lt;10%、温度/Δ容量/平坦区满足；只设置位而不跑到 10% 以下，是无效用例。 </p><div class="table-wrap"><table class="data"><caption>表 3 · L3 台架场景矩阵（最低建议；负载与温度需按产品规格扩展）</caption><thead><tr><th>场景</th><th>初始状态</th><th>关键动作</th><th>通过判据</th></tr></thead><tbody><tr><td>A 产线首学</td><td>0x04；Qmax=4400；25 ℃</td><td>静置→放电≥90% Design→静置→读 Qmax/Ra/Status</td><td>0x06；Qmax 在 ±220 mAh 内合理；Ra 至少 4 点；无越界</td></tr><tr><td>B 首学失败对照</td><td>0x04；25 ℃</td><td>只放 40% Design；静置取 OCV</td><td>拒绝且原因正确；状态/Qmax 不变；随后满循环仍可学</td></tr><tr><td>C 现场常规</td><td>0x06；25 ℃</td><td>双 OCV + ≥37% 容量变化；重算 Qmax/FCC</td><td>按门禁更新；Qmax/Ra/UpdateStatus 自洽；RSOC 方向正确</td></tr><tr><td>D 现场 Fast</td><td>0x06；FAST_QMAX_FLD=1；25 ℃</td><td>前置 OCV→放到 RSOC&lt;10%→评估</td><td>0x0E；Qmax 更新；无 OCV 条件时不误触发</td></tr><tr><td>E 温度矩阵</td><td>同上</td><td>15/25/35 ℃ 与 0/45 ℃ 超窗</td><td>超窗拒绝；窗内趋势合理；Ra 温度模型方向正确</td></tr><tr><td>F 负载/仿真</td><td>0x06；25 ℃</td><td>0.2C/1C 恒流与恒功率，读 RM/FCC/RSOC</td><td>FCC 随负载/温度方向合理；Qmax 不被当作 FCC 写回</td></tr><tr><td>G 掉电/读回</td><td>学习后、写入时</td><td>10 次随机掉电；重启读回</td><td>旧表或新表完整，不一新一旧；状态与值一致</td></tr></tbody></table></div><h2 id="五、l4-持久化与产线-golden-image-与追溯" tabindex="-1">五、L4 持久化与产线：Golden Image 与追溯 <a class="header-anchor" href="#五、l4-持久化与产线-golden-image-与追溯" aria-label="Permalink to &quot;五、L4 持久化与产线：Golden Image 与追溯&quot;">​</a></h2><p> 量产前要建立 Golden Image 与读回基线：ChemID、DesignCapacity、DesignVoltage、Qmax 初始值、Ra 默认表、Gauging/Gauging2/GaugingExt、QmaxUpdate/Resupdate 门限、Ra flags、TermVoltage/LoadSelect 等。每台产品至少记录：固件版本、BCFGX 版本、ChemID、Qmax/Ra 版本、UpdateStatus、已学习次数与日期、序列号；改一次配置就要有版本号，并要求重新做 L1–L3 的相关部分。Golden Image 不是“某台好机器的整片 DF 拷贝”：Qmax/Ra 是学习状态，应只带产线初值，不能把一台机器的老化结果复制到所有产品。 </p><p> 产线流程还要验证：<code>GAUGE_EN</code> 是否由产线正确置位；<code>FAST_QMAX_LRN</code> 是否按首学流程使用；DF 写入是否有足够的电压与时间预算；校准/温度/电流零点是否在容差内；测完是否回读 Qmax、Ra flags、UpdateStatus 而不是只测 SOC。建议在 MES 中保存产线基线（期望值范围）与实测值；若某台读到 0x00 或 <code>UpdateStatus</code> 的 Enable=0，应作为流程异常返修，不要进入客户现场。 </p><ol class="steps"><li><strong>冻结版本：</strong>固件、BCFGX、化学表、Golden Image 与测试脚本都写入放行记录；变更需 diff 与重新验证范围。</li><li><strong>跑 L0–L1：</strong>编译、静态检查、30 条单元向量；把结果与参考核心版本一并归档。</li><li><strong>跑 L2：</strong>温度/平坦区/容量/限幅/使能/Fast 的拒绝路径逐条通过，拒绝原因可读。</li><li><strong>跑 L3：</strong>至少 A–G 场景；记录原始日志、UpdateStatus、DF 读回与 Qmax/Ra 值。</li><li><strong>做 L4：</strong>10 次掉电注入、Golden Image 复制、产线读回一致；确认 Ra 双表与 CRC/签名无异常。</li><li><strong>签署放行：</strong>列出通过项、未覆盖项、风险与责任人；不把“SOC 误差小”当唯一放行条件。</li></ol><h2 id="六、放行清单-可直接改造成表格" tabindex="-1">六、放行清单（可直接改造成表格） <a class="header-anchor" href="#六、放行清单-可直接改造成表格" aria-label="Permalink to &quot;六、放行清单（可直接改造成表格）&quot;">​</a></h2><pre><code>[ ] 版本冻结：固件 / BCFGX / ChemID / Golden Image / 测试脚本版本号已记录
[ ] L1：30 条向量通过（或项目基线全过）；容差与变更记录齐全
[ ] L2：温度、FlatVolt、90%/37%、±5%/130%、Ra 15%、Fast FLD、写入顺序逐条验证
[ ] L3-A：产线首学 0x04 -&gt; 0x06；Qmax/Ra 读回与日志一致
[ ] L3-C：现场常规 37% 窗口；Qmax/FCC 方向正确
[ ] L3-D：Fast Qmax 0x06 -&gt; 0x0E（若启用）且默认 0xD0FE 不自触发
[ ] L3-E/F：温度 15/25/35 C 与超窗 45 C；0.2C/1C；RM/FCC 方向正确
[ ] L4：掉电注入 10 次；旧/新表完整，不混表；UpdateStatus 与值一致
[ ] L4：产线读回 ChemID/Design/Qmax/Ra/Gauging/UpdateStatus 全部一致
[ ] 边界声明：未覆盖项（热模型、LFP、TURBO、真实电芯精度）已列出并有人负责</code></pre><h2 id="七、精度验收-把-soc-误差拆成可归因的项" tabindex="-1">七、精度验收：把 SOC 误差拆成可归因的项 <a class="header-anchor" href="#七、精度验收-把-soc-误差拆成可归因的项" aria-label="Permalink to &quot;七、精度验收：把 SOC 误差拆成可归因的项&quot;">​</a></h2><p> 如果项目还要验收“电量计精度”，不要只报一个“最大 SOC 误差 3%”。SOC 是多个量的合成：OCV 表误差通过 DOD 反查进入 Qmax 和 DOD；Qmax 误差直接改变 DOD 推进；Ra/RScale 误差改变端电压仿真与 FCC；温度误差通过 R_b 与 OCVb 放大；电流失调通过积分进入 DOD；TermVoltage、LoadSelect、ReserveCap 改变 FCC/RM；最后还有平滑、EDV_CONV、SOH/TURBO 等边界功能。最有效的做法是把总误差拆成可单独注入的项：先在 25 ℃、低倍率、充分静置的基准条件下测“模型/表”误差，再逐步加温度、负载、老化与动态，观察哪一项开始显著。没有分项，任何“误差超标”都无法判断是 OCV 表、Qmax 学习、Ra 还是测试方法。 </p><div class="table-wrap"><table class="data"><caption>表 4 · 精度验收的误差分解与观测项（来源：参考验证设计；不是 TI 保证指标）</caption><thead><tr><th>误差源</th><th>怎么隔离</th><th>看什么</th><th>若显著，回到哪篇</th></tr></thead><tbody><tr><td>OCV 表 / DOD 轴</td><td>25 ℃、充分静置、低倍率，比较 OCV→DOD→Qmax</td><td>OCV 与反查 DOD 偏差、平台区敏感度</td><td>03、04；ChemID 与化学表</td></tr><tr><td>Qmax 学习</td><td>固定 Ra，只跑 Qmax 学习；比较新旧值与参考 ΔQ/ΔDOD</td><td>Qmax、ΔDOD、门禁 reason、UpdateStatus</td><td>06、15</td></tr><tr><td>Ra / 温度</td><td>0/25/45 ℃ 与不同倍率；固定 Qmax</td><td>端电压误差、FCC、RScale、Ra 表</td><td>07、08、11</td></tr><tr><td>电流积分 / 失调</td><td>零电流静置、低电流长时间、库仑计数对照</td><td>DOD 漂移、失调电流、累计电荷</td><td>05、14</td></tr><tr><td>仿真终止</td><td>改变 TermVoltage/LoadSelect/ReserveCap，测 RM/FCC</td><td>DOD_end、FCC、RSOC</td><td>09</td></tr><tr><td>平滑/边界功能</td><td>静置、充电末端、放电末端、TURBO、SOH</td><td>RSOC 跳变与恢复时间</td><td>11、12</td></tr></tbody></table></div><p> 指标建议同时报：平均误差、最大误差、误差分布的尾部（P95/P99）、充放电方向差异、温度/倍率分组，以及“从什么时候开始偏差变大”。不要只报均值：一个在平台区偶尔跳 5% 的电量计，均值可能很好，现场却会被投诉。还要区分 <strong>RM 误差</strong> 与 <strong>FCC 误差</strong>：前者决定当前剩余电量的准确性，后者决定“满电容量”和健康度；把两者混在一起会看不到 Qmax 与 Ra 的相反作用。最后，把每次精度测试的原始 OCV/电流/温度曲线、日志、BCFGX 版本和参考核心版本一并保存，后续才能做归因。 </p><h2 id="八、测试记录与评审-让一次验收可以被重复" tabindex="-1">八、测试记录与评审：让一次验收可以被重复 <a class="header-anchor" href="#八、测试记录与评审-让一次验收可以被重复" aria-label="Permalink to &quot;八、测试记录与评审：让一次验收可以被重复&quot;">​</a></h2><p> 一份可重复的验收记录应包含：测试对象（电芯型号、批次、串并、容量、内阻）、固件与 BCFGX 版本、ChemID、关键配置（Qmax、Design、Ra 初值、Gauging/Gauging2/GaugingExt、TermVoltage、LoadSelect）、台架设备与校准日期、环境温度、静置与充放电规程、原始日志路径、每条断言的通过与失败、失败时的拒绝原因与读回值、未覆盖项与风险。若发生失败，记录处理过程与根因，不要只写“重测通过”。同一测试在另一台机器上应能复现；不能复现时优先检查版本、表与连接，而不是改算法。 </p><p> 评审时建议把“已通过”与“未验证”分开：例如默认 0xD0FE 下的现场 Fast Qmax 未验证、真实热模型未验证、LFP 化学未验证、TURBO 未验证、Ra 高温长期漂移未验证。未验证并不等于失败，但必须列为风险并指定负责人。反过来，不要把参考核心的 30 条通过写成“TI 算法已验证”；它们只覆盖本专题默认表上的算术与门禁。签核表应能追溯“每条断言对应哪条公开规则/哪个默认值/哪次实跑”，这样在换 ChemID、换固件或客户质疑时，才能快速定位影响范围。 </p><p> 最后，保留一个“最小回归集”：OCV 正反查、Ra 温度、Qmax 门禁（首次/现场/温度/平坦区）、Ra 更新与 RScale、电压仿真、UpdateStatus/Gauging 位解码、掉电恢复。每次固件或表变更后先跑最小回归集，再决定是否扩到全台架；这比每次从零做一轮 SOC 循环更省时间，也更不容易漏掉“边界拒绝”这类不体现在正常 SOC 曲线上的回归。 </p><p> 最后强调，验收不是一次性动作：每次更换 ChemID、修改 Gauging 位、调整 Qmax/Ra 门限、换电芯批次或升级固件，都要至少重跑最小回归集与相关台架场景，并更新放行记录。把“通过/未验证/风险”分开写清楚，既保护交付质量，也避免把本专题的参考模型误当成 TI 的保证书。只有证据链完整、版本可追溯、失败可复现时，IT 实现才算真正通过验收。 </p><p> 验收报告可以很短，但不能缺证据：一条断言失败时，附上原始输入、期望值、实际值与版本；一条风险未验证时，写清影响范围、临时规避与下一步计划。这样下一轮接手的人不必重新猜“当时为什么这样判定”，也能在客户现场快速回答“这台机器的状态是哪一版、学过什么、为什么没学”。 </p><p> 放行表不要只签一个名字：建议同时写下证据存放路径、测试日期、台架编号、复测负责人与复核人签名栏，并在每次变更后重新签署，作为下一轮评审的输入，确保任何人拿到这页都能找到原始记录并重跑关键用例。 </p><div class="callout warn"><div class="c-ico" aria-hidden="true">⚠</div><div class="c-body"><span class="c-title">本页是参考验证设计，不是 TI 或项目签核</span><p>测试向量来自 R5 默认表与参考核心；未在真实 BQ40Z50-R5 器件或目标电芯上执行；C 代码未编译、未上板。TI 的内部 Fast Qmax、DOD0EW、热模型与 TURBO 细节未公开，不能用本页测试宣称“与 TI 固件逐位一致”。正式放行应由项目质量、硬件、固件与电池团队按各自规范签署；本页可作为测试设计与评审的起点。</p></div></div><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/gauge/11-it-implementation/">TI Impedance Track 算法实现 · 章节导览</a></li><li><a href="/gauge/11-it-implementation/13-python-reference.html">参考实现（一）：Python 核心模块</a> · <a href="/gauge/11-it-implementation/14-c-firmware-port.html">C 固件移植</a></li><li><a href="/gauge/11-it-implementation/15-learning-walkthrough.html">一次完整学习循环</a> · <a href="/gauge/11-it-implementation/16-failure-diagnosis.html">IT 故障模式与定位路径</a></li><li><a href="/gauge/11-it-implementation/09-voltage-simulation.html">电压仿真与 FCC/RM/RSOC</a> · <a href="/gauge/11-it-implementation/10-state-machine.html">CHARGE/DISCHARGE/RELAX 状态机</a></li><li><a href="/gauge/11-it-implementation/12-r5-config-map.html">BQ40Z50-R5 配置总表</a> · <a href="/gauge/10-r5-data-structures/">第 10 章：R5 完整数据结构</a></li></ul></div><section class="sources"><h2>资料来源</h2><ol><li>Texas Instruments, <em>BQ40Z50-R5 Technical Reference Manual</em>, SLUUCN4B：§6.4 QMax/Fast Qmax/Ra、§6.5 FCC/RM、§17.14.8.2 Update Status、§17.14.10 IT Config、§17.15 RA Table。<a href="https://www.ti.com/lit/ug/sluucn4b/sluucn4b.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">A</span></li><li>Texas Instruments, <em>Theory and Implementation of Impedance Track Battery Fuel-Gauging Algorithm in bq2750x Family</em>, SLUA450A：静置、Qmax/Ra 理论与 FCC/RM 仿真。<a href="https://www.ti.com/lit/an/slua450/slua450.pdf" target="_blank" rel="noopener">原厂 PDF</a><span class="badge">B</span></li><li>用户提供的 BQ40Z50-R5 BCFGX 快照（v5.05 build 96，2024-11-19）：默认表、门禁与状态位；<code>it_reference.py</code>/<code>it_validation_demo.py</code> 为本专题参考代码。<span class="badge">D</span></li></ol><p>边界：本页的测试向量与矩阵为参考验证设计，未在真实器件/电芯上执行；不替代项目或 TI 的正式验证、安规与量产签核。测试脚本与输出为本机实跑；C 代码未编译。</p></section>`,38)])])}const h=a(o,[["render",r]]);export{p as __pageData,h as default};
