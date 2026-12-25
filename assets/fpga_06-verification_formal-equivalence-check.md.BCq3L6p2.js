import{_ as e,o as n,c as r,a6 as o}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"形式验证与等价性检查：从属性证明到 RTL 改动复核","description":"区分模型检查、等价性检查与仿真：讲清 assume/assert/cover、有界证明与全可达证明、miter 与比较点，并用可运行的显式状态模型找出一条 8 拍反例。","frontmatter":{"title":"形式验证与等价性检查：从属性证明到 RTL 改动复核","description":"区分模型检查、等价性检查与仿真：讲清 assume/assert/cover、有界证明与全可达证明、miter 与比较点，并用可运行的显式状态模型找出一条 8 拍反例。","outline":[2,3]},"headers":[],"relativePath":"fpga/06-verification/formal-equivalence-check.md","filePath":"fpga/06-verification/formal-equivalence-check.md","lastUpdated":1798114082000}'),a={name:"fpga/06-verification/formal-equivalence-check.md"};function d(c,t,i,s,l,p){return n(),r("div",null,[...t[0]||(t[0]=[o(`<header class="doc-head"><div class="eyebrow">FPGA · 06 验证与调试 · 形式验证</div><h1>形式验证与等价性检查：从属性证明到 RTL 改动复核</h1><p class="doc-lead"> “改了计数器的一行逻辑，跑了 7 拍仿真都一致，应该等价吧？”形式验证的意义，正是把这种“应该”变成“对所有输入成立”或“给出反例”。但它不是万能按钮：假设过强会让证明空转，有界检查通过不等于全称成立，等价性检查也要求复位、比较点与延迟口径一致。本文从属性证明讲到 RTL 小改动的 miter 复核，并用可运行的状态模型复现一个第 8 拍才出现的反例。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-VER-FORMAL</span><span class="chip">维度：形式验证与等价性</span><span class="chip">适用：RTL 属性检查、RTL-to-RTL / RTL-to-netlist 复核</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-计数器-优化-后-前-7-拍仿真全对" tabindex="-1">工程现场：计数器“优化”后，前 7 拍仿真全对 <a class="header-anchor" href="#工程现场-计数器-优化-后-前-7-拍仿真全对" aria-label="Permalink to &quot;工程现场：计数器“优化”后，前 7 拍仿真全对&quot;">​</a></h2><p> 一个 3 位饱和计数器用于统计突发长度：<code>en</code> 有效时递增到 7 后保持，<code>clr</code> 有效时清零。为了“简化逻辑”，工程师把 <code>en &amp;&amp; cnt != 7</code> 的判断去掉，改成直接加一并让 3 位自然回绕。随机仿真跑了 500 次，每次只跑 7 拍，输出一直一致，评审认为“改动等价”，改动进了下一版。 </p><p> 问题出现在一次连续 8 拍的突发里：计数器满值后继续使能，原设计保持 7，新设计回绕到 0，后级统计少算了一整个满量程。这条路径没有任何随机性，只取决于“恰好从 0 连续使能 8 次”这一输入序列；仿真的长度与随机种子共同决定了它永远不会被看到。等价性检查与形式属性证明要解决的，正是“测试没碰到的合法行为”。 </p><div class="callout key"><div class="callout-title">形式验证回答的是“所有允许的输入”</div><p> 仿真验证“我跑过的那些输入”，形式验证在给定假设下验证“所有输入序列”或“两个版本的所有行为一致”。代价是必须明确建模：复位初态、输入约束、比较点与延迟口径。假设写错或漏写，形式结果同样会误导；它只是把“没测到”的风险从随机覆盖换成了建模风险。 </p></div><h2 id="三种手段-仿真、属性验证与等价性检查" tabindex="-1">三种手段：仿真、属性验证与等价性检查 <a class="header-anchor" href="#三种手段-仿真、属性验证与等价性检查" aria-label="Permalink to &quot;三种手段：仿真、属性验证与等价性检查&quot;">​</a></h2><p> 属性验证（property checking，常与模型检查并称）只有一个设计，问题是“它是否永远不违反某条性质”；等价性检查（equivalence checking）有两个设计，问题是“在所有输入下，两者的对应输出/状态是否一致”。前者适合安全不变量、握手规则、仲裁互斥、FIFO 不溢出；后者适合 RTL 重构、综合后网表对照、局部优化复核。两者都不能替代功能仿真，因为“性质写对了”与“规格写全了”是两回事。 </p><p> 在 FPGA 流程里，属性验证还可以借助仿真器断言与形式工具共同完成；等价性检查常见于综合后网表与 RTL 的对照、手工优化前后对照，以及 ECO（工程变更）影响范围确认。注意形式工具通常工作在两态或受控 X 语义下，异步复位释放的时序竞争、上电初值、跨时钟域亚稳态并不在其证明范围内；这些仍需四态仿真、CDC 工具与硅后验证。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 仿真、属性验证与等价性检查的分工</caption><thead><tr><th>手段</th><th>对象</th><th>回答的问题</th><th>典型能力</th><th>主要局限</th></tr></thead><tbody><tr><td>动态仿真</td><td>一套设计 + 激励</td><td>这些输入下行为是否正确</td><td>端到端功能、协议、时序延迟近似</td><td>覆盖有限；长序列与稀有组合易漏</td></tr><tr><td>属性验证（模型检查）</td><td>一套设计 + 假设 + 性质</td><td>所有允许输入下性质是否恒成立</td><td>安全不变量、互斥、握手协议、活性有界形式</td><td>需要环境假设；状态空间爆炸；只覆盖所写性质</td></tr><tr><td>等价性检查</td><td>参考设计 + 实现设计</td><td>两者行为是否一致</td><td>RTL 重构、网表对照、ECO 复核</td><td>要求比较点与初态匹配；不验证规格本身</td></tr><tr><td>形式覆盖 / 反例</td><td>性质与假设</td><td>前件能否发生、反例多长</td><td>发现空真、定位最短反例</td><td>覆盖点也需要设计与证明</td></tr></tbody></table></div><h2 id="属性证明的构件-assume、assert、cover-与反例" tabindex="-1">属性证明的构件：assume、assert、cover 与反例 <a class="header-anchor" href="#属性证明的构件-assume、assert、cover-与反例" aria-label="Permalink to &quot;属性证明的构件：assume、assert、cover 与反例&quot;">​</a></h2><p> 一条形式性质通常由三部分组成：环境假设（<code>assume</code>）限定输入与初始状态；断言（<code>assert</code>）描述必须恒成立的性质；覆盖（<code>cover</code>）确认前件真的能发生。最典型的事故是前件永远不成立：若把输入约束写成 <code>assume(!en)</code>，那么任何关于使能的断言都会被“空真”通过；工具报告全绿，实际一条也没验证到。检查 cover 命中与反例是否存在，和检查 assert 通过同样重要。 </p><p> 假设必须来自规格，而不是为了让证明通过而临时加。比如“复位释放后至少保持 3 拍 <code>en = 0</code>”若确为接口约定，应写进规格与测试平台；若只是为了让证明收敛，就是自欺欺人。另一个常见边界是有界证明（bounded model checking，BMC）：工具只检查深度 <em>k</em> 以内是否存在违例，通过不代表 <em>k+1</em> 拍也不会出错；只有完成归纳证明或全可达闭包，才能得出“恒成立”。在有限状态的小设计上，显式遍历全部可达状态可以给出完整证明；工程大规模设计则依赖工具的归纳、抽象与切分能力。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 形式验证常见措辞与真实含义</caption><thead><tr><th>报告或说法</th><th>真实含义</th><th>能否签核</th><th>要补什么</th></tr></thead><tbody><tr><td>“assert 全部通过”</td><td>在给定假设下未发现违例</td><td>视性质覆盖范围而定</td><td>核对假设、覆盖与未证明性质清单</td></tr><tr><td>“bounded proof passed (depth k)”</td><td>深度 k 内无反例</td><td>不能直接当全称结论</td><td>补归纳证明或增加深度并解释边界</td></tr><tr><td>“unreachable / vacuous”</td><td>前件未发生或被假设排除</td><td>不算验证通过</td><td>检查覆盖与假设是否过强</td></tr><tr><td>“inconclusive / unknown”</td><td>工具在资源限制内未得出证明或反例</td><td>不能</td><td>拆小性质、加约束、改抽象或换策略</td></tr><tr><td>“equivalent”</td><td>在比较点、初态与延迟口径下一致</td><td>可作改动复核证据</td><td>确认比较点覆盖、复位与黑盒设置</td></tr><tr><td>“counterexample found”</td><td>存在一段合法输入使性质失败或两版不一致</td><td>先判是真缺陷还是假设问题</td><td>回放波形、核对规格与约束</td></tr></tbody></table></div><h2 id="等价性检查-miter、比较点与复位口径" tabindex="-1">等价性检查：miter、比较点与复位口径 <a class="header-anchor" href="#等价性检查-miter、比较点与复位口径" aria-label="Permalink to &quot;等价性检查：miter、比较点与复位口径&quot;">​</a></h2><p> 等价性检查的基本构造是 miter：把参考设计与实现设计放在同一组输入下，逐拍比较对应输出与比较点。若某个输入序列让两者不一致，miter 的断言失败并给出反例；若工具能证明永远不一致不可达，则两者在该口径下等价。实际工具会先做工匹配与比较点识别，再证明；对状态机改写、寄存器重定时、常量传播等常见优化，比较点可能不是原始端口，而是匹配后的寄存器与输出。 </p><p> RTL 小改动复核时，最容易忽略的是“口径”：参考设计用哪个版本、复位初态是否相同、输入约束是否一致、比较点是端口还是内部寄存器。重定时会把输出延迟一拍，如果直接比较同一拍的输出，等价性当然失败；这时要么把两版放在同一延迟口径下（例如只比较重定时边界之外的寄存器），要么使用支持寄存器重定时匹配的等价性工具并明确映射。状态编码改变（如 one-hot 改二进制）也需要工具做状态映射，否则 miter 会在第一拍就报不一致。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 等价性检查的关键设置与常见错误</caption><thead><tr><th>设置项</th><th>作用</th><th>常见错误</th><th>建议</th></tr></thead><tbody><tr><td>参考版本 / 实现版本</td><td>确定比较的两个设计</td><td>参考版本选错或混入未提交改动</td><td>冻结 golden 的版本与哈希，变更单独评审</td></tr><tr><td>复位与初态</td><td>规定比较起点</td><td>一版无复位、另一版有复位；初值不同</td><td>显式建模复位，或从复位后第一拍开始比较</td></tr><tr><td>输入假设</td><td>限制合法输入空间</td><td>直接沿用仿真约束，含非法组合</td><td>从接口规格提炼 assume，并做覆盖检查</td></tr><tr><td>比较点</td><td>决定比较哪些输出/寄存器</td><td>漏掉关键状态，或包含被优化掉的节点</td><td>列出比较点清单；说明哪些内部节点不比较</td></tr><tr><td>状态编码</td><td>决定 FSM 状态是否可匹配</td><td>one-hot 与二进制直接逐位比较</td><td>用状态映射，或只比较外部可观测行为</td></tr><tr><td>延迟 / 重定时</td><td>对齐两版的时序口径</td><td>重定时后仍按原拍比较</td><td>对齐延迟边界，或使用支持重定时映射的工具</td></tr><tr><td>存储器 / 黑盒</td><td>处理 BRAM、DSP、IP 等宏</td><td>黑盒两侧不一致，或未初始化存储被误比</td><td>用相同宏模型、相同初值；列出黑盒清单</td></tr></tbody></table></div><p> 等价性可以通过的典型改动包括：布尔代数化简、常量传播、公共子表达式合并、不影响可观测行为的寄存器复制、保持延迟的重新编码（在工具支持范围内）。不适合直接做等价性检查的包括：新增功能、协议或寄存器映射变化、延迟改变却没有匹配点、模拟电路与异步接口。对于跨时钟域或依赖上电初值的结构，形式等价通常不建模亚稳态与上电时序，不能把“equivalent”读成“硬件一定正确”。 </p><h2 id="sva-与-miter-工具里长什么样" tabindex="-1">SVA 与 miter：工具里长什么样 <a class="header-anchor" href="#sva-与-miter-工具里长什么样" aria-label="Permalink to &quot;SVA 与 miter：工具里长什么样&quot;">​</a></h2><p> 下面是一个性质与一个 miter 的 SystemVerilog 示意（未在本机编译）。性质 <code>p_sat_sticky</code> 表达“计数到 7 后继续使能且不清零，下一拍仍为 7”；覆盖 <code>c_sat_reach</code> 用来确认该场景真的能发生，避免前件永不命中的空真。miter 则把参考与实现并排实例化，把状态不一致直接写成断言；真实工具会在此基础上做状态匹配与证明。 </p><pre><code>// prop_sat.sv —— 饱和保持性质（示意，未编译）
module prop_sat (
  input logic clk, rst_n, en, clr,
  input logic [2:0] cnt
);
  default clocking cb @(posedge clk); endclocking
  default disable iff (!rst_n);
  property p_sat_sticky;
    (cnt == 3&#39;d7 &amp;&amp; en &amp;&amp; !clr) |=&gt; (cnt == 3&#39;d7);
  endproperty
  a_sat_sticky: assert property (p_sat_sticky);
  c_sat_reach:  cover  property (cnt == 3&#39;d7 &amp;&amp; en &amp;&amp; !clr);
endmodule</code></pre><pre><code>// miter.sv —— 参考与实现并排比较（示意，未编译）
module miter (
  input logic clk, rst_n, en, clr,
  output logic mismatch
);
  logic [2:0] cnt_ref, cnt_opt;
  counter_ref u_ref (.clk(clk), .rst_n(rst_n), .en(en), .clr(clr), .cnt(cnt_ref));
  counter_opt u_opt (.clk(clk), .rst_n(rst_n), .en(en), .clr(clr), .cnt(cnt_opt));
  assign mismatch = (cnt_ref != cnt_opt);
  a_equiv: assert property (@(posedge clk) disable iff (!rst_n)
                             cnt_ref == cnt_opt);
endmodule</code></pre><p> 上面的性质只写了“饱和后保持”，没有写“计数从 0 开始不断使能一定到 7”这类活性；活性在无限时间上需要公平性假设或带界形式。miter 把两版状态直接对比，只有当两版状态编码相同且初态一致时才有意义；如果两版编码不同，需要先定义映射函数，否则断言会在复位后就失败。工具里的 <code>assume</code>、<code>cover</code> 与证明策略比这两段示意复杂得多，但“假设—性质—覆盖—反例”的骨架一致。 </p><h2 id="可运行实例-显式状态模型上的有界检查、可达性证明与-miter" tabindex="-1">可运行实例：显式状态模型上的有界检查、可达性证明与 miter <a class="header-anchor" href="#可运行实例-显式状态模型上的有界检查、可达性证明与-miter" aria-label="Permalink to &quot;可运行实例：显式状态模型上的有界检查、可达性证明与 miter&quot;">​</a></h2><p> 为了把“有界通过不是证明”和“等价性反例”看明白，下面用 Python 写一个 3 位计数器的显式状态模型：参考实现饱和保持，所谓优化实现自然回绕。脚本分别做有界检查（深度 7 与 8）、可达闭包证明与 miter BFS；构造的输入空间只有 <code>en</code>、<code>clr</code> 两位，状态 8 个，足以穷尽。它不是工业形式工具，但完整复现了反例最短长度与证明结论；输出为本机实际运行。 </p><pre><code># formal_demo.py —— 显式状态模型：有界检查、可达性证明与等价 miter（构造示例）
from collections import deque


def next_ref(cnt, en, clr):
    &quot;&quot;&quot;原始：3 位饱和计数器，7 之后保持。&quot;&quot;&quot;
    if clr:
        return 0
    if en and cnt != 7:
        return cnt + 1
    return cnt


def next_opt(cnt, en, clr):
    &quot;&quot;&quot;“优化”：去掉饱和判断，3 位自然回绕。&quot;&quot;&quot;
    if clr:
        return 0
    if en:
        return (cnt + 1) &amp; 7
    return cnt


def violation(s, en, clr, nxt):
    &quot;&quot;&quot;性质：饱和后若继续使能且不清零，下一拍仍应为 7。&quot;&quot;&quot;
    return s == 7 and en == 1 and clr == 0 and nxt != 7


def bmc(nxt, depth):
    &quot;&quot;&quot;有界检查：检查深度 1..depth 内是否可达性质违例。&quot;&quot;&quot;
    cur = {0}
    for d in range(1, depth + 1):
        following = set()
        for s in cur:
            for en in (0, 1):
                for clr in (0, 1):
                    t = nxt(s, en, clr)
                    if violation(s, en, clr, t):
                        return d
                    following.add(t)
        cur = following
    return None


def prove(nxt):
    &quot;&quot;&quot;全可达闭包：有限状态空间下的穷尽证明，同时返回可达状态集合。&quot;&quot;&quot;
    seen, stack = {0}, [0]
    while stack:
        s = stack.pop()
        for en in (0, 1):
            for clr in (0, 1):
                t = nxt(s, en, clr)
                if violation(s, en, clr, t):
                    return False, sorted(seen), (s, en, clr)
                if t not in seen:
                    seen.add(t)
                    stack.append(t)
    return True, sorted(seen), None


def equiv_cex(a_nxt, b_nxt):
    &quot;&quot;&quot;miter：BFS 乘积自动机，返回最短区分输入序列（(en, clr) 列表）。&quot;&quot;&quot;
    start = (0, 0)
    parent = {start: None}
    q = deque([start])
    while q:
        a, b = q.popleft()
        if a != b:
            trace, cur = [], (a, b)
            while parent[cur] is not None:
                prev, inp = parent[cur]
                trace.append(inp)
                cur = prev
            return list(reversed(trace))
        for en in (0, 1):
            for clr in (0, 1):
                ns = (a_nxt(a, en, clr), b_nxt(b, en, clr))
                if ns not in parent:
                    parent[ns] = ((a, b), (en, clr))
                    q.append(ns)
    return None


for name, fn in ((&quot;ref&quot;, next_ref), (&quot;opt&quot;, next_opt)):
    print(f&quot;[{name}] BMC depth 7 -&gt;&quot;, bmc(fn, 7), &quot;| depth 8 -&gt;&quot;, bmc(fn, 8))
    ok, reach, cex = prove(fn)
    print(f&quot;[{name}] prove={ok} reachable={reach} cex={cex}&quot;)

trace = equiv_cex(next_ref, next_opt)
print(&quot;equiv cex length:&quot;, len(trace), &quot;inputs:&quot;, trace)</code></pre><p> 用 <code>python formal_demo.py</code> 运行，本机实际输出如下： </p><pre><code>[ref] BMC depth 7 -&gt; None | depth 8 -&gt; None
[ref] prove=True reachable=[0, 1, 2, 3, 4, 5, 6, 7] cex=None
[opt] BMC depth 7 -&gt; None | depth 8 -&gt; 8
[opt] prove=False reachable=[0, 1, 2, 3, 4, 5, 6, 7] cex=(7, 1, 0)
equiv cex length: 8 inputs: [(1, 0), (1, 0), (1, 0), (1, 0), (1, 0), (1, 0), (1, 0), (1, 0)]</code></pre><p> 输出把三件事说清了。第一，<code>ref</code> 在 BMC 深度 7 与 8 都没有违例，全可达闭包证明为真，可达状态是 0–7；它满足饱和保持。第二，<code>opt</code> 在 BMC 深度 7 也通过，但深度 8 出现违例，反例起点是 <code>(7, 1, 0)</code>，即从 7 继续使能、不清零；这解释了“前 7 拍仿真全对”为什么不能证明等价。第三，miter 给出的最短区分序列是 8 个连续的 <code>(en=1, clr=0)</code>，与直觉一致；如果只跑 7 拍，miter 也照样找不到这个差异。 </p><div class="callout tip"><div class="callout-title">让“覆盖”进入签核标准</div><p> 形式结果要同时报告：证明/未证明的性质列表、每个 assume 的来源、每个 cover 的命中情况、反例（若有）及深度。对只做了有界检查的性质，必须标明深度；对未被证明的性质，不能算通过。把“覆盖未命中”“inconclusive”与“假设变更”列为评审项，比只贴一张全绿的截图有用得多。 </p></div><h2 id="复核流程-从-rtl-小改动到可追溯结论" tabindex="-1">复核流程：从 RTL 小改动到可追溯结论 <a class="header-anchor" href="#复核流程-从-rtl-小改动到可追溯结论" aria-label="Permalink to &quot;复核流程：从 RTL 小改动到可追溯结论&quot;">​</a></h2><p> 等价性复核不是把两个目录丢给工具。建议流程是：冻结参考版本与提交哈希；明确改动范围与动机；列出比较点与黑盒清单；建立输入假设并核对它们与规格、测试平台一致；先跑有界或快速检查，查看是否有明显反例；再跑完整证明；对反例逐条回放，判断是实现缺陷、参考缺陷还是假设/口径问题；最后归档报告、约束、工具版本与比较点说明。 </p><p> 如果改动只是等价性可覆盖的优化（如布尔化简、公共子表达式、寄存器复制），目标是“证明等价”；如果改动引入了新功能或延迟变化，等价性检查只能覆盖未变化的部分，应把新增行为交给属性验证或仿真。等价性证明通过也只说明“在当前比较点和假设下一致”，不说明规格正确；因此它适合作为改动复核的一环，而不是功能签核的唯一证据。 </p><ol class="steps"><li><b>冻结参考版本：</b>记录 golden 的提交哈希与文件清单，参考目录只读，不与实现改动混在一起。</li><li><b>写清改动意图：</b>区分“等价重构”“新增功能”“延迟变化”“约束变化”，决定用等价性还是属性验证。</li><li><b>列出比较点与黑盒：</b>输出、关键状态寄存器、IP/BRAM 黑盒清单；说明哪些内部节点被排除及原因。</li><li><b>统一复位与初态：</b>确认两版复位结构一致，或从复位后第一拍且已知状态开始比较。</li><li><b>核对输入假设：</b>假设来源可追溯、与规格一致；用 cover 检查关键前件确实能发生。</li><li><b>先短深度再全证明：</b>快速检查抓早期反例；随后要求 unbounded proof，或明确记录有界深度与理由。</li><li><b>回放反例：</b>确认是真缺陷还是假设/口径问题；若是真缺陷，回到 RTL 或参考设计修复后重跑。</li><li><b>归档证据：</b>报告、assume/assert/cover 列表、比较点、工具版本与日期，与 RTL 变更一起评审。</li></ol><h2 id="失效反例-深度-7-全绿-第-8-拍出错" tabindex="-1">失效反例：深度 7 全绿，第 8 拍出错 <a class="header-anchor" href="#失效反例-深度-7-全绿-第-8-拍出错" aria-label="Permalink to &quot;失效反例：深度 7 全绿，第 8 拍出错&quot;">​</a></h2><p><strong>现象：</strong>团队把参考实现与“优化”实现交给形式工具，BMC 深度设为 7，miter 与性质断言全部通过，于是签核。量产后在一次连续满量程突发中统计少算了一个满量程，复测发现只要从 0 连续使能 8 拍就会出现差异。 </p><p><strong>根因：</strong>把有界检查的深度 7 当成了全称证明，且没有覆盖“计数到 7 后继续使能”的场景；<code>opt</code> 的差异恰好发生在第 8 拍。另一个隐含问题是输入假设沿用了仿真时的约束，把 <code>en</code> 连续有效限制在 6 拍以内，即使把深度加到 8 也照样通过。两种错误叠加，使“形式通过”与“覆盖”都失去了意义。 </p><p><strong>验证：</strong>去掉过强的输入约束，查看 cover 命中；用全可达证明或等价性工具的全证明模式重跑，miter 报出 8 拍反例，与 Python 显式模型一致。把 <code>en</code> 连续使能的长度加到 8 后，动态仿真也能复现；此时确认是设计缺陷而非工具误报。 </p><p><strong>对策：</strong>给每类性质设定证明目标（unbounded 或明确的深度与理由）；要求覆盖点能命中，尤其是深状态与边界；输入假设从规格来，任何为收敛而加的假设都要评审；把反例回放与修复纳入回归。相关方法见 <a href="/fpga/06-verification/sva-assertions.html">SystemVerilog 断言</a>、 <a href="/fpga/06-verification/uvm-formal.html">UVM 与形式验证</a> 以及 <a href="/fpga/02-hdl/simulation-verification.html">仿真与验证方法</a>。 </p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><b>明确要证什么：</b>性质验证还是等价性检查；先写清对象、输入空间与成功标准。</li><li><b>假设有出处：</b>每个 <code>assume</code> 对应规格条目或接口约定；不写只为让工具收敛的约束。</li><li><b>检查空真与覆盖：</b>关键前件必须有 cover 且命中；零命中或 unreachable 视同未验证。</li><li><b>区分有界与全称：</b>BMC 通过必须注明深度；要签核则给出归纳证明或全可达闭包。</li><li><b>比较点完整：</b>列出比较的输出与状态；说明黑盒与未比较节点；状态编码不同时先定义映射。</li><li><b>对齐复位与延迟：</b>确认初态一致；重定时改动要按延迟口径比较，不能直接同拍对比。</li><li><b>反例先判真伪：</b>回放到波形与 RTL，区分实现缺陷、参考缺陷、假设过强与建模错误。</li><li><b>证据可追溯：</b>归档假设、性质、覆盖、反例、比较点与工具版本；与 RTL 改动一起评审。</li></ol><p> 相关阅读：断言语言与采样语义见 <a href="/fpga/06-verification/sva-assertions.html">SystemVerilog 断言</a>；验证平台与回归见 <a href="/fpga/06-verification/testbench-methodology.html">Testbench 与验证方法</a>；形式工具与 UVM 流程见 <a href="/fpga/06-verification/uvm-formal.html">UVM 与形式验证</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] IEEE Std 1800, <em>SystemVerilog</em>（断言、序列、<code>assume</code>/<code>assert</code>/<code>cover</code> 语义）</strong>：属性语言与覆盖的权威定义；以所采用 LRM 版本为准。</li><li><strong>[A] Synopsys, <em>Formality User Guide</em>；Cadence, <em>Conformal Logic Equivalence Checker User Guide</em></strong>：miter、比较点、状态映射与等价性检查流程的厂商文档；命令与功能以所用版本为准。</li><li><strong>[A] Siemens EDA, <em>Questa Formal User Guide</em>；Cadence, <em>JasperGold User Guide</em></strong>：属性验证、assume/assert/cover、有界与无界证明的官方说明。</li><li><strong>[B] Yosys / SymbiYosys 官方文档（<em>Yosys Manual</em>、<em>SymbiYosys Documentation</em>）</strong>：开源形式流程、<code>equiv_*</code> 等价性检查与 SVA/形式前端的使用方式。</li><li><strong>[C] Edmund M. Clarke、Orna Grumberg、Doron Peled, <em>Model Checking</em>（MIT Press）</strong>：模型检查、可达性、反例与抽象的基本理论。</li><li><strong>[C] K. L. McMillan, <em>Symbolic Model Checking</em>；以及时序等价性检查相关教材章节</strong>：符号模型检查与等价性验证的理论背景。</li><li><strong>[B] AMD/Xilinx, <em>Vivado Design Suite User Guide: Logic Simulation</em> (UG900) 与综合后仿真说明</strong>：仿真与形式验证的分工、门级与 X 语义的边界参考。</li><li><strong>[D] 工程经验与构造算例</strong>：开篇与失效反例为教学构造；Python 显式状态模型为教学用穷尽检查，输出为本机实际运行结果；SVA 与 miter 为示意、未编译；真实项目需以商用形式工具的语义、版本与建模约束为准。</li></ul><p> 截至 2026-12，形式工具的命令、支持的语言子集与证明能力随版本和许可证变化；本文提到的 Synopsys、Cadence、Siemens EDA 产品与开源 Yosys 流程仅作类别参考，具体能力以各自官方文档为准。文中 SVA 与 miter 未在本机编译（本机无 EDA 工具），Python 模型只覆盖 3 位计数器的构造空间；真实设计的等价性与属性证明必须结合工具报告、假设清单与覆盖结果判断，不能以本文算例代替。 </p>`,45)])])}const h=e(a,[["render",d]]);export{m as __pageData,h as default};
