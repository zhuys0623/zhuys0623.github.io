import{_ as o,o as e,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"多语言 Demo 回归框架：一键运行、输出校验与报告","description":"把知识库与工程文档里的 Demo 当作可执行合同：用 Python 标准库搭一个清单驱动的多语言回归框架，完成发现、子进程超时、stdout 规范化、golden 对比、unified diff、JSON/Markdown 报告与退出码，并实际演示 Python 与 Node 两个示例从失败到通过的全过程，讨论 --update 的风险与 CI 门禁。","frontmatter":{"title":"多语言 Demo 回归框架：一键运行、输出校验与报告","description":"把知识库与工程文档里的 Demo 当作可执行合同：用 Python 标准库搭一个清单驱动的多语言回归框架，完成发现、子进程超时、stdout 规范化、golden 对比、unified diff、JSON/Markdown 报告与退出码，并实际演示 Python 与 Node 两个示例从失败到通过的全过程，讨论 --update 的风险与 CI 门禁。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/07-toolchain/12-regression-harness.md","filePath":"gaugegas/07-toolchain/12-regression-harness.md","lastUpdated":1798114082000}'),u={name:"gaugegas/07-toolchain/12-regression-harness.md"};function r(a,t,s,c,i,l){return e(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">GaugeGas · 07 工具链、语言与 Demo 实验室 · Demo 回归</div><h1>多语言 Demo 回归框架：一键运行、输出校验与报告</h1><p class="doc-lead"> 当文档与工程仓库里的 Demo 超过几十个，它们通常会以三种方式坏掉：依赖升级导致输出变了，别人改了代码却没改预期，或者示例本来只在作者机器上能跑。靠人工逐个复跑不现实，靠“看起来差不多”的肉眼 diff 更危险。本页给出一个只用 Python 标准库的多语言 Demo 回归框架：清单驱动、子进程超时、输出规范化、golden 对比、unified diff、JSON/Markdown 报告与退出码；并实际运行 Python 与 Node 两个示例，展示一次“旧 golden 失败—审阅更新—通过”的完整闭环。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-LAB-12</span><span class="chip">维度：工具链与实验室 · Demo 回归与自动化</span><span class="chip">对象：文档 Demo / 工程示例 / 多语言脚本 / CI 门禁</span><span class="chip">主题：golden 测试、输出规范化、报告与退出码</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><p> 在<a href="/gaugegas/07-toolchain/11-algo-lab.html">算法 Lab</a>与<a href="/gaugegas/05-application/10-soc-algorithm-demo.html">SOC 算法对比 Demo</a>这类文章里，我们把 Python 模型、输出与结论并列呈现；读者会复制代码、改参数、期望得到同样的量级结果。问题在于：文档会更新、Python/Node 版本会升级、示例脚本会互相复制粘贴；如果没有回归，错误可能在几个月后以“示例跑出来和文中输出不一样”的形式暴露，而那时已经没人记得哪边是对的。把每个 Demo 的预期输出存成 golden 文件、每次改动后自动重跑并对比，是最低成本的防腐化手段。 </p><p> 本页面向技术作者、工具链工程师、测试/验证工程师与要维护示例仓库的团队。Demo 使用 Python 标准库，不需要第三方包；在 Windows + Python 3.12 + Node 24 的实际环境中运行并记录了输出。读者可以把目录结构与脚本改造成自己的“文档即代码”回归门禁。 </p><div class="callout key"><div class="callout-title">先给结论</div><p> Demo 回归的本质是把“可执行示例”当作<strong>带契约的测试用例</strong>：清单声明命令与预期输出，运行器负责超时、捕获、规范化、比较与报告，退出码作为 CI 门禁。规范化只应抹平平台差异（CRLF、行尾空白、末尾空行），不能用来掩盖数值、顺序或语义差异。golden 文件是契约，不是缓存；<code>--update</code> 只能在人工审阅 diff 后于本地使用，绝不能在 CI 里自动刷新。 </p></div><h2 id="为什么-demo-也要做回归" tabindex="-1">为什么 Demo 也要做回归 <a class="header-anchor" href="#为什么-demo-也要做回归" aria-label="Permalink to &quot;为什么 Demo 也要做回归&quot;">​</a></h2><p> 文档里的 Demo 与产品代码有一个共同点：它们都会随着时间与依赖变化而“腐化”。第一种腐化是<strong>环境腐化</strong>：Python 3 小版本升级改变了格式化、依赖库 API 或默认编码，示例在作者机器上正常，在读者或 CI 上失败。第二种是<strong>契约腐化</strong>：有人修正了示例中的公式或参数，却没有同步文中的预期输出；或者有人只改了预期输出让流水线变绿，却没有意识到结果已经错了。第三种是<strong>语义腐化</strong>：代码能跑、输出稳定，但模型假设、单位或边界已经与正文描述不符，这种最隐蔽，也最需要人工评审配合。 </p><p> 回归框架能高效覆盖前两类中的大部分：只要 demo 能确定性地产生 stdout，并且预期输出被版本控制，任何变化都会被 diff 暴露出来；它不能替代对人的要求——diff 必须有人看、golden 必须有人审、变更说明必须写清“为什么输出变了”。因此流程设计上要把“自动运行”与“人工审阅”分开：运行器负责一致性与超时，评审人负责判断新输出是否仍然正确。 </p><div class="table-wrap"><table class="data"><caption>表 1 · 示例质量检查的层级：各层查什么、用什么、失败怎么处置（来源等级 C/D；工具可按团队栈替换）</caption><thead><tr><th>层级</th><th>查什么</th><th>典型手段</th><th>失败时的动作</th></tr></thead><tbody><tr><td>语法 / 类型</td><td>能否解析、明显类型错误</td><td>Python <code>py_compile</code>、Node <code>--check</code>、lint</td><td>阻断提交；修代码或依赖声明</td></tr><tr><td>确定性</td><td>多次运行/不同时间与顺序下输出是否一致</td><td>固定随机种子、固定 locale 与排序、连续跑两次比对</td><td>消除随机源；若确需随机，输出统计区间而非原始随机数</td></tr><tr><td>Demo golden 回归</td><td>stdout 是否与已审阅的预期一致；是否超时/崩溃</td><td>本页框架 + 版本控制中的 expected 文件</td><td>看 diff；确认是代码错、预期过期还是环境变化</td></tr><tr><td>语义 / 边界断言</td><td>关键数值是否满足物理/数学约束（如能量守恒、范围、单位）</td><td>Demo 内部断言或独立参考计算</td><td>不是靠 golden 放行；修正模型或参数</td></tr><tr><td>集成 / 端到端</td><td>多个 Demo 或文档构建、链接检查是否协同正常</td><td>构建流水线、链接检查、跨语言调用</td><td>定位依赖顺序与环境，不看单点输出</td></tr></tbody></table></div><h2 id="框架设计-清单、执行、规范化、对比、报告" tabindex="-1">框架设计：清单、执行、规范化、对比、报告 <a class="header-anchor" href="#框架设计-清单、执行、规范化、对比、报告" aria-label="Permalink to &quot;框架设计：清单、执行、规范化、对比、报告&quot;">​</a></h2><p> 框架由五段构成。第一段是<strong>清单</strong>（manifest）：每个用例声明唯一 id、语言、标签、命令数组、预期文件路径与超时时间。命令用数组而不是字符串，避免 shell 引号与转义差异；<code>{python}</code> 与 <code>{node}</code> 占位符在运行时解析为当前解释器路径，保证“用哪个 Python 跑”由运行环境决定。第二段是<strong>执行</strong>：以清单所在目录为工作目录，子进程捕获 stdout 与 stderr，超时则终止并标记 <code>TIMEOUT</code>；非零退出码标记 <code>ERROR</code>，不拿错误输出与 golden 比较。第三段是<strong>规范化</strong>：只做换行符统一、行尾空白去除与末尾空行处理，保留数值、大小写、顺序与缩进。第四段是<strong>对比</strong>：命中则 <code>PASS</code>，否则生成 unified diff 并标记 <code>FAIL</code>；缺 golden 文件标记 <code>NO_EXPECTED</code>。第五段是<strong>报告与退出码</strong>：写 <code>report.json</code> 与 <code>report.md</code>，全部通过返回 0，否则返回 1，供 CI 直接作为门禁。 </p><p> 清单中显式列出 <code>lang</code> 与 <code>tags</code> 不是为了运行器自己用（运行只看 <code>cmd</code>），而是为了筛选与统计：按语言子集运行、按主题选择冒烟集、在报告里看哪类 Demo 最常漂移。超时值要给足但不过大：数值计算类 Demo 可能跑几秒，防止死循环或等待输入导致 CI 卡死是必要的；超时失败与输出不匹配的处置不同，前者先查死循环/等待输入/环境依赖，后者先看 diff。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 运行器状态机：每种状态的含义、典型原因与处置（来源等级 D；可扩展 SKIP 等状态）</caption><thead><tr><th>状态</th><th>含义</th><th>典型原因</th><th>是否计入未通过</th><th>处置</th></tr></thead><tbody><tr><td><code>PASS</code></td><td>退出码 0 且规范化 stdout 与 golden 完全一致</td><td>—</td><td>否</td><td>记录耗时与报告</td></tr><tr><td><code>FAIL</code></td><td>退出码 0 但 stdout 与 golden 不一致</td><td>代码/输出改了、golden 过期、环境差异</td><td>是</td><td>看 diff，判断哪边对，再改代码或审阅更新 golden</td></tr><tr><td><code>ERROR</code></td><td>子进程非零退出或无法启动</td><td>语法错、缺依赖、路径错、断言失败</td><td>是</td><td>读 stderr 与退出码；修复后重跑</td></tr><tr><td><code>TIMEOUT</code></td><td>超过用例超时时间</td><td>死循环、等待输入、网络阻塞、性能退化</td><td>是</td><td>先查阻塞与循环；再评估超时是否过紧</td></tr><tr><td><code>NO_EXPECTED</code></td><td>缺少 golden 文件</td><td>新增用例未生成预期、路径写错</td><td>是</td><td>本地运行 <code>--update</code> 生成并人工审阅后提交</td></tr><tr><td><code>UPDATED</code></td><td><code>--update</code> 模式下重写 golden</td><td>人工审阅后刷新预期</td><td>仅在 update 模式视为成功；CI 禁用</td><td>查看 git diff 与报告，随代码变更一起提交并说明原因</td></tr></tbody></table></div><h2 id="可运行-demo-一键跑通-python-与-node-两个示例" tabindex="-1">可运行 Demo：一键跑通 Python 与 Node 两个示例 <a class="header-anchor" href="#可运行-demo-一键跑通-python-与-node-两个示例" aria-label="Permalink to &quot;可运行 Demo：一键跑通 Python 与 Node 两个示例&quot;">​</a></h2><p> 目录结构如下：<code>run_demos.py</code>、<code>manifest.json</code>、<code>demos/</code> 下放示例脚本、<code>expected/</code> 下放 golden 输出，运行后生成 <code>report.json</code> 与 <code>report.md</code>。示例用例之一是 Python 的分段线性 OCV 查表：把 3.700 V、3.840 V、3.900 V、4.000 V 换算为 SOC；另一个是 Node.js 的 CRC-16/CCITT-FALSE 对 5 字节命令帧计算校验值。两个 Demo 都只依赖各自语言的基本能力，输出确定、无随机数、无网络。 </p><pre><code>{
  &quot;version&quot;: 1,
  &quot;cases&quot;: [
    {
      &quot;id&quot;: &quot;ocv-interp&quot;,
      &quot;lang&quot;: &quot;python&quot;,
      &quot;tags&quot;: [&quot;algo&quot;, &quot;gaugegas&quot;],
      &quot;cmd&quot;: [&quot;{python}&quot;, &quot;demos/ocv_demo.py&quot;],
      &quot;expect&quot;: &quot;expected/ocv-interp.txt&quot;,
      &quot;timeout&quot;: 10
    },
    {
      &quot;id&quot;: &quot;crc16-frame&quot;,
      &quot;lang&quot;: &quot;node&quot;,
      &quot;tags&quot;: [&quot;protocol&quot;, &quot;gaugegas&quot;],
      &quot;cmd&quot;: [&quot;{node}&quot;, &quot;demos/crc_demo.js&quot;],
      &quot;expect&quot;: &quot;expected/crc16-frame.txt&quot;,
      &quot;timeout&quot;: 10
    }
  ]
}</code></pre><p>Python 示例（<code>demos/ocv_demo.py</code>）：</p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;OCV 查表 Demo：分段线性插值，把静置端电压换算成 SOC。&quot;&quot;&quot;
TABLE = [(3.00, 0), (3.55, 10), (3.67, 20), (3.71, 30), (3.74, 40), (3.79, 50),
         (3.84, 60), (3.90, 70), (3.96, 80), (4.06, 90), (4.20, 100)]


def soc_from_ocv(v):
    if v &lt;= TABLE[0][0]:
        return 0.0
    for (v0, s0), (v1, s1) in zip(TABLE, TABLE[1:]):
        if v0 &lt;= v &lt;= v1:
            return s0 + (s1 - s0) * (v - v0) / (v1 - v0)
    return 100.0


print(&quot;OCV-&gt;SOC (linear interpolation, 25 C)&quot;)
for voltage in (3.700, 3.840, 3.900, 4.000):
    print(f&quot;{voltage:.3f} V -&gt; {soc_from_ocv(voltage):5.1f} %&quot;)</code></pre><p>Node.js 示例（<code>demos/crc_demo.js</code>）：</p><pre><code>// CRC-16/CCITT-FALSE（poly 0x1021, init 0xFFFF）对一帧 5 字节写入命令做校验。
function crc16(bytes) {
  let crc = 0xFFFF;
  for (const b of bytes) {
    crc ^= b &lt;&lt; 8;
    for (let i = 0; i &lt; 8; i++) {
      crc = crc &amp; 0x8000 ? ((crc &lt;&lt; 1) ^ 0x1021) &amp; 0xFFFF : (crc &lt;&lt; 1) &amp; 0xFFFF;
    }
  }
  return crc;
}
const frame = [0x47, 0x47, 0x01, 0x00, 0x2A];
console.log(&quot;frame = &quot; + frame.map((b) =&gt; b.toString(16).padStart(2, &quot;0&quot;)).join(&quot; &quot;));
console.log(&quot;CRC-16/CCITT-FALSE = 0x&quot; + crc16(frame).toString(16).toUpperCase().padStart(4, &quot;0&quot;));
if (crc16(frame) !== 0xEA19) process.exit(1);</code></pre><p> 运行器本体如下（<code>run_demos.py</code>），只依赖 Python 标准库：<code>argparse</code>、<code>difflib</code>、<code>json</code>、<code>shutil</code>、<code>subprocess</code>、<code>sys</code>、<code>time</code>、<code>pathlib</code>。它解析命令占位符、以项目根为 cwd 执行、捕获输出、做规范化与 golden 对比，最后写 JSON 与 Markdown 报告并返回退出码。 </p><pre><code>#!/usr/bin/env python3
# -*- coding: utf-8 -*-
&quot;&quot;&quot;多语言 Demo 回归框架（标准库实现）：
发现 manifest → 运行命令 → 规范化 stdout → 对比 golden → 输出 diff 与报告 → 以退出码表示成败。&quot;&quot;&quot;
import argparse
import difflib
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def normalize(text):
    &quot;&quot;&quot;只抹平跨平台差异：CRLF→LF、行尾空白、末尾空行；不改数字与正文。&quot;&quot;&quot;
    lines = text.replace(&quot;\\r\\n&quot;, &quot;\\n&quot;).replace(&quot;\\r&quot;, &quot;\\n&quot;).split(&quot;\\n&quot;)
    return &quot;\\n&quot;.join(line.rstrip() for line in lines).rstrip(&quot;\\n&quot;)


def resolve(cmd):
    table = {&quot;{python}&quot;: sys.executable, &quot;{node}&quot;: shutil.which(&quot;node&quot;) or &quot;node&quot;}
    return [table.get(part, part) for part in cmd]


def run_case(case, update):
    cmd = resolve(case[&quot;cmd&quot;])
    started = time.perf_counter()
    try:
        proc = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True,
                              encoding=&quot;utf-8&quot;, errors=&quot;replace&quot;, timeout=case.get(&quot;timeout&quot;, 15))
        stdout, stderr, code = proc.stdout or &quot;&quot;, proc.stderr or &quot;&quot;, proc.returncode
    except subprocess.TimeoutExpired:
        return {&quot;id&quot;: case[&quot;id&quot;], &quot;status&quot;: &quot;TIMEOUT&quot;, &quot;sec&quot;: round(time.perf_counter() - started, 2),
                &quot;diff&quot;: &quot;&quot;, &quot;stderr&quot;: f&quot;超过 {case.get(&#39;timeout&#39;, 15)} s&quot;}
    except FileNotFoundError as exc:
        return {&quot;id&quot;: case[&quot;id&quot;], &quot;status&quot;: &quot;ERROR&quot;, &quot;sec&quot;: 0.0, &quot;diff&quot;: &quot;&quot;, &quot;stderr&quot;: str(exc)}
    sec = round(time.perf_counter() - started, 2)
    expect_path = ROOT / case[&quot;expect&quot;]
    actual = normalize(stdout)
    if code != 0:
        return {&quot;id&quot;: case[&quot;id&quot;], &quot;status&quot;: &quot;ERROR&quot;, &quot;sec&quot;: sec, &quot;diff&quot;: &quot;&quot;, &quot;stderr&quot;: stderr.strip()}
    if update:
        expect_path.parent.mkdir(parents=True, exist_ok=True)
        expect_path.write_text(stdout, encoding=&quot;utf-8&quot;)
        return {&quot;id&quot;: case[&quot;id&quot;], &quot;status&quot;: &quot;UPDATED&quot;, &quot;sec&quot;: sec, &quot;diff&quot;: &quot;&quot;, &quot;stderr&quot;: &quot;&quot;}
    if not expect_path.exists():
        return {&quot;id&quot;: case[&quot;id&quot;], &quot;status&quot;: &quot;NO_EXPECTED&quot;, &quot;sec&quot;: sec, &quot;diff&quot;: &quot;&quot;, &quot;stderr&quot;: &quot;缺少 golden 文件&quot;}
    expected = normalize(expect_path.read_text(encoding=&quot;utf-8&quot;))
    if actual == expected:
        return {&quot;id&quot;: case[&quot;id&quot;], &quot;status&quot;: &quot;PASS&quot;, &quot;sec&quot;: sec, &quot;diff&quot;: &quot;&quot;, &quot;stderr&quot;: &quot;&quot;}
    diff = &quot;\\n&quot;.join(difflib.unified_diff(expected.split(&quot;\\n&quot;), actual.split(&quot;\\n&quot;),
                                          fromfile=&quot;expected/&quot; + case[&quot;id&quot;], tofile=&quot;actual/&quot; + case[&quot;id&quot;], lineterm=&quot;&quot;))
    return {&quot;id&quot;: case[&quot;id&quot;], &quot;status&quot;: &quot;FAIL&quot;, &quot;sec&quot;: sec, &quot;diff&quot;: diff, &quot;stderr&quot;: stderr.strip()}


def main():
    parser = argparse.ArgumentParser(description=&quot;多语言 Demo 回归&quot;)
    parser.add_argument(&quot;--update&quot;, action=&quot;store_true&quot;, help=&quot;用本次 stdout 重写 golden（只能在人工审阅后使用）&quot;)
    parser.add_argument(&quot;--only&quot;, default=&quot;&quot;, help=&quot;只跑 id 包含该子串的用例&quot;)
    parser.add_argument(&quot;--manifest&quot;, default=&quot;manifest.json&quot;)
    args = parser.parse_args()
    manifest = json.loads((ROOT / args.manifest).read_text(encoding=&quot;utf-8&quot;))
    cases = [c for c in manifest[&quot;cases&quot;] if args.only in c[&quot;id&quot;]]
    results = [run_case(c, args.update) for c in cases]
    for r in results:
        print(f&quot;[{r[&#39;status&#39;]:&lt;10}] {r[&#39;id&#39;]:&lt;18} {r[&#39;sec&#39;]:&gt;5.2f}s&quot;)
        if r[&quot;diff&quot;]:
            print(&quot;\\n&quot;.join(&quot;    &quot; + line for line in r[&quot;diff&quot;].split(&quot;\\n&quot;)[:12]))
        if r[&quot;stderr&quot;]:
            print(&quot;    stderr: &quot; + r[&quot;stderr&quot;].split(&quot;\\n&quot;)[0][:160])
    passed = sum(1 for r in results if r[&quot;status&quot;] in (&quot;PASS&quot;, &quot;UPDATED&quot;))
    report = {&quot;updated&quot;: args.update, &quot;total&quot;: len(results), &quot;passed&quot;: passed,
              &quot;failed&quot;: len(results) - passed, &quot;cases&quot;: results}
    (ROOT / &quot;report.json&quot;).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding=&quot;utf-8&quot;)
    lines = [&quot;# Demo 回归报告&quot;, &quot;&quot;, f&quot;- 用例 {len(results)}，通过 {passed}，未通过 {len(results) - passed}&quot;,
             f&quot;- 更新 golden：{&#39;是&#39; if args.update else &#39;否&#39;}&quot;, &quot;&quot;, &quot;| 用例 | 状态 | 耗时(s) |&quot;, &quot;|---|---|---|&quot;]
    lines += [f&quot;| {r[&#39;id&#39;]} | {r[&#39;status&#39;]} | {r[&#39;sec&#39;]:.2f} |&quot; for r in results]
    (ROOT / &quot;report.md&quot;).write_text(&quot;\\n&quot;.join(lines) + &quot;\\n&quot;, encoding=&quot;utf-8&quot;)
    print(f&quot;总结：{len(results)} 个用例，通过 {passed}，未通过 {len(results) - passed}；报告已写入 report.json / report.md&quot;)
    return 0 if passed == len(results) else 1


if __name__ == &quot;__main__&quot;:
    sys.exit(main())</code></pre><p> 第一次使用先跑 <code>python run_demos.py --update</code> 生成 golden，人工审阅 <code>expected/</code> 下的内容后再提交。随后正常回归执行 <code>python run_demos.py</code>；可用 <code>--only crc</code> 只跑 id 含 <code>crc</code> 的用例。为了演示失败路径，我们先把 <code>expected/ocv-interp.txt</code> 的最后一行删掉（模拟“示例输出多了一行但 golden 没更新”），再运行正常回归，终端输出与退出码如下： </p><pre><code>[FAIL      ] ocv-interp          0.02s
    --- expected/ocv-interp
    +++ actual/ocv-interp
    @@ -2,3 +2,4 @@
     3.700 V -&gt;  27.5 %
     3.840 V -&gt;  60.0 %
     3.900 V -&gt;  70.0 %
    +4.000 V -&gt;  84.0 %
[PASS      ] crc16-frame         0.03s
总结：2 个用例，通过 1，未通过 1；报告已写入 report.json / report.md</code></pre><p> 失败时退出码为 1（在 PowerShell 中可用 <code>$LASTEXITCODE</code> 或 <code>echo $?</code> 查看）。diff 清楚显示 actual 比 expected 多了一行 <code>4.000 V -&gt; 84.0 %</code>；另一个用例 <code>crc16-frame</code> 仍为 PASS。人看到 diff 后要判断：是示例新增了输出点、确实应该更新预期，还是示例改错了导致多输出？确认前者后，执行 <code>python run_demos.py --update</code> 重写 golden，再跑正常回归，输出与退出码如下： </p><pre><code>[PASS      ] ocv-interp          0.02s
[PASS      ] crc16-frame         0.03s
总结：2 个用例，通过 2，未通过 0；报告已写入 report.json / report.md</code></pre><p> 通过后退出码为 0，<code>report.json</code> 中记录每个用例的状态、耗时与 diff（失败时），<code>report.md</code> 给出简洁的汇总表。这样一份产物可以直接作为 PR 的附件或 CI artifact 归档。注意这个 Demo 中 <code>--update</code> 发生在人工确认 diff 之后；如果直接把 <code>--update</code> 接到 CI 里，任何回归都会被“自动修好”，门禁就形同虚设。 </p><h2 id="输出校验的边界-规范化到什么程度" tabindex="-1">输出校验的边界：规范化到什么程度 <a class="header-anchor" href="#输出校验的边界-规范化到什么程度" aria-label="Permalink to &quot;输出校验的边界：规范化到什么程度&quot;">​</a></h2><p> 跨平台输出差异主要来自换行符、行尾空白、末尾空行与编码。Windows 默认 CRLF，Linux/macOS 是 LF；有些模板引擎或打印会在行尾留空格；不同 shell 对最后一行是否带换行处理不同。Demo 的 <code>normalize()</code> 只做三件事：把 CRLF/CR 统一成 LF，去掉每行行尾的空格与制表符，去掉末尾多余空行。这样同一份代码在 Windows、Linux、macOS 上得到相同的规范化文本，而不改变任何数值、大小写、顺序或中间缩进。 </p><p> 不该被“规范化”掉的东西要特别警惕。第一是<strong>数值差异</strong>：如果输出用 Python 的浮点默认格式，不同版本或不同平台可能在小数位上有差异；正确做法是在 Demo 里显式格式化（例如固定 3 位小数）或在输出中给出容差范围内的统计量，而不是在比较器里写“差不多就行”。第二是<strong>顺序差异</strong>：字典/集合遍历顺序、并行任务完成顺序、时间戳、随机数未固定种子，都会让输出不稳定；应固定排序与随机种子，或让 Demo 只输出排序后的结果与汇总。第三是<strong>编码与 locale</strong>：Windows 控制台默认代码页可能是 GBK，子进程捕获时若按 UTF-8 解码会乱码；在 Windows 上建议设置 <code>PYTHONUTF8=1</code>（或在命令中加 <code>-X utf8</code>），运行器统一以 UTF-8 捕获，必要时在 Demo 开头重配置 stdout 编码。Node 默认输出 UTF-8，一般无此问题，但跨语言打印数字格式仍需统一。 </p><p> 还有一类是“环境泄漏”：Demo 依赖当前目录、环境变量、系统时间、时区、主机名或本机安装路径。运行器以清单所在目录为 cwd，能消除相对路径的一部分差异，但 Demo 本身仍应避免读取时间/主机名等不确定输入；如果确实需要日期（例如计算“距最后订购日还有多少天”），应把参考日期作为参数或常量注入，而不是用“今天”。在报告中记录环境（Python/Node 版本、OS、locale）也有助于解释失败。 </p><div class="table-wrap"><table class="data"><caption>表 3 · 常见输出差异：哪些该规范化、哪些必须从源头消除（来源等级 C/D）</caption><thead><tr><th>差异类型</th><th>例子</th><th>是否在规范化中抹平</th><th>正确处理</th></tr></thead><tbody><tr><td>换行符 / 行尾空白 / 末尾空行</td><td>CRLF 与 LF；行尾空格；文件末尾有无换行</td><td>是</td><td>运行器统一规范化；golden 文件也按统一格式保存</td></tr><tr><td>浮点小数位/舍入</td><td>0.30000000000000004 vs 0.30；四舍五入策略差异</td><td>否</td><td>Demo 内显式格式化或输出区间；比较器保持精确</td></tr><tr><td>遍历顺序 / 并行完成顺序</td><td>集合输出顺序变化、异步日志交错</td><td>否</td><td>固定排序、串行输出或比较前在 Demo 内排序；不要靠 diff 容忍</td></tr><tr><td>时间戳 / 随机数 / 主机名</td><td>运行时间、随机生成的电芯数据、绝对路径</td><td>否（或仅允许稳定占位符）</td><td>固定种子/参考时间/相对路径；必须输出路径时用占位符或 cwd 相对路径</td></tr><tr><td>编码 / locale</td><td>Windows 控制台中文乱码、千分位逗号、小数点逗号</td><td>否</td><td>统一 UTF-8、固定 locale（如 C/POSIX）或显式格式化数字</td></tr><tr><td>语义错误 / 逻辑变化</td><td>算法公式改变、单位错、边界少一行</td><td>否</td><td>看 diff、审阅代码与独立断言；必要时更新 golden 并写原因</td></tr></tbody></table></div><h2 id="从个人脚本到-ci-门禁" tabindex="-1">从个人脚本到 CI 门禁 <a class="header-anchor" href="#从个人脚本到-ci-门禁" aria-label="Permalink to &quot;从个人脚本到 CI 门禁&quot;">​</a></h2><p> 把脚本接入 CI 时，建议遵循四条规则。第一，<strong>CI 只读运行，不带 <code>--update</code></strong>：失败就红，更新 golden 只能由人在本地或专门的工作流里完成并提交。第二，<strong>固定运行环境</strong>：明确 Python/Node 版本矩阵（例如 Python 3.10~3.13、Node 当前 LTS），用锁文件或镜像固定依赖；不同版本的差异如果影响输出，应当显式格式化或分版本给出预期，而不是靠“只在某台机器上跑”。第三，<strong>归档产物</strong>：上传 <code>report.json</code>、<code>report.md</code> 与失败 diff，PR 评审时直接看；对 flaky 用例先隔离并记录根因，不要用重跑掩盖。第四，<strong>把超时与资源限制当门禁的一部分</strong>：单个 Demo 超时、内存暴涨或产生大量输出都会拖慢流水线；运行器应限制输出规模与超时，CI 层再加作业级超时。 </p><p> 一个最小 CI 配置示意如下（以通用 YAML 风格为例；具体平台语法按实际 CI 工具调整）。核心是两步：<code>python run_demos.py</code> 与归档报告；不执行 <code>--update</code>。若使用 GitHub Actions、GitLab CI 或 Jenkins，均可直接调用同一命令，并把退出码作为步骤成败。 </p><pre><code># 示意：通用 CI 步骤（不同平台语法不同，逻辑相同）
setup:
  - checkout repository
  - install Python 3.12 and Node.js 24 (pin versions / cache deps)
  - set PYTHONUTF8=1
run:
  - python tools/demo-regression/run_demos.py    # 示意路径，换成仓库中的实际目录
  - exit code 0 → pass; non-zero → fail
archive:
  - report.json
  - report.md
  - diffs printed to CI log
forbidden:
  - python tools/demo-regression/run_demos.py --update   # 禁止在 CI 中自动刷新 golden</code></pre><p> 关于 <code>--update</code> 的工作流，可以再严格一些：更新 golden 的提交必须单独成 commit 或至少在 PR 描述中逐项说明“哪个输出变了、为什么变、是否复核了数值量级”；评审人看 <code>git diff expected/</code>，而不是只看 CI 变绿。对涉及物理/数值模型的 Demo，可再加一层独立断言，例如能量守恒、范围约束、与解析解在容差内一致；golden 只能证明“输出与上次一致”，不能证明“输出仍然正确”。 </p><h2 id="失效反例-expected-被-update-一把覆盖-错误输出进了-golden" tabindex="-1">失效反例：expected 被 --update 一把覆盖，错误输出进了 golden <a class="header-anchor" href="#失效反例-expected-被-update-一把覆盖-错误输出进了-golden" aria-label="Permalink to &quot;失效反例：expected 被 --update 一把覆盖，错误输出进了 golden&quot;">​</a></h2><p><strong>现象：</strong>某团队把 Demo 回归接入 CI 后，为了“减少红灯”，在 CI 脚本里加了 <code>python run_demos.py --update</code> 再提交生成的 golden。几个月内流水线一直绿；直到读者反馈某篇示例的 OCV 查表输出与正文表格对不上，复查才发现某次依赖/代码修改把插值区间边界算错，输出整体偏移，但 <code>--update</code> 自动把错误输出写成了新的 golden，后续所有回归都以错误为基准。<strong>根因：</strong>golden 被当成缓存而不是契约；CI 自动刷新预期，人工审阅缺位；Demo 内部没有独立断言或参考计算；正文输出与 golden 分别维护，没有交叉核对。<strong>验证：</strong>查看 <code>git log</code> 与 <code>expected/</code> 的 diff，定位到输出变化的提交；用解析解或独立脚本复算关键点，确认新输出偏离；对照文章正文与 golden 文件，发现两处不一致。<strong>对策：</strong>CI 禁用 <code>--update</code>；golden 更新必须人工审阅 diff 并在 PR 中说明；关键 Demo 增加独立断言（如插值端点、单调性、能量守恒、单位检查）；报告同时归档 actual 与 diff；正文中的数值尽量由 golden 自动注入或由同一脚本生成，避免手抄漂移。 </p><p> 另一个常见但较轻的反例是“规范化过度”：为了让跨平台通过，有人把比较器改成忽略所有空白与大小写，结果示例中一处表头错位或单位大小写错误（mV 与 MV）被悄悄放过。规范化的边界应当写进运行器注释与评审清单：只抹平台差异，不做语义宽容；任何“为了让测试通过”的宽松规则，都要先问它会不会也放过真正的错误。 </p><div class="callout warn"><div class="callout-title">四个不要</div><ul><li><strong>不要在 CI 里 <code>--update</code>。</strong>自动刷新 golden 等于取消门禁；更新必须在人工审阅 diff 后进行。</li><li><strong>不要用“看起来差不多”的比较器。</strong>数值容差要显式定义并小到能抓住真实错误；顺序、大小写与单位不能随便忽略。</li><li><strong>不要把 golden 当正确性证明。</strong>它只证明与上次一致；独立断言、解析解与人工评审才能发现“一直错”。</li><li><strong>不要让 Demo 依赖今天、本机、随机。</strong>固定参考时间、种子、排序、编码与版本，否则回归会变成 flaky 噪声。</li></ul></div><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先列清单，再写运行器。</b>每个 Demo 有唯一 id、语言、命令数组、预期文件、超时与标签；先保证能列出“应该测什么”，再谈自动发现。</li><li><b>把 Demo 做成确定性程序。</b>固定随机种子、参考时间、排序、locale 与编码；输出用显式格式，避免路径/时间/主机名进入 stdout。</li><li><b>运行器只做四件事：跑、捕获、规范化、比较。</b>超时与异常单独计入 ERROR/TIMEOUT；diff 用 unified 格式，报告写 JSON + Markdown。</li><li><b>用退出码做门禁。</b>全通过返回 0，否则返回 1；CI 归档报告与 diff，失败可定位到具体用例与行。</li><li><b>golden 更新走人工审阅。</b><code>--update</code> 仅本地/专用流程；diff 与原因写进 PR；正文数值与 golden 尽量同源生成。</li><li><b>给关键 Demo 加独立断言。</b>范围、单调性、守恒、端点、单位与量级检查优先于“输出没变”；对数值模型尤其重要。</li><li><b>管理环境与版本矩阵。</b>固定 Python/Node 版本与依赖；Windows 设置 UTF-8；超时与输出上限纳入配置；flaky 用例隔离而非重跑遮盖。</li><li><b>把回归当长期维护。</b>定期检查未覆盖的 Demo、耗时最长与最常漂移的用例；每月抽查 golden 是否仍与正文、标准或参考数据一致。</li></ol><div class="callout tip"><div class="callout-title">给文档与工具链团队的一句话</div><p> 读者复制一段代码，期待的是文中那个结果；golden 回归就是替读者先跑一遍。让它成为门禁、让 diff 被人看见、让 <code>--update</code> 回到人的手里，示例仓库才不会在半年后变成“能看不能跑”的考古现场。 </p></div><p> 想让 Demo 本身更有工程含量，可对照<a href="/gaugegas/07-toolchain/11-algo-lab.html">算法 Lab：SOC 仿真、Ra/Qmax 与定点化</a>与<a href="/gaugegas/05-application/10-soc-algorithm-demo.html">SOC 算法对比 Demo</a>；测试侧的数据分析脚本见<a href="/gaugegas/07-toolchain/07-ate-lab.html">测试 Lab：ATE 程序与数据分析</a>；本页的校验思路也可用于<a href="/gaugegas/04-validation/07-ate-system-correlation.html">ATE 与系统级电量计相关性</a>中配对数据与判据的自动化复核。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本页的 <code>run_demos.py</code>、<code>manifest.json</code>、两个示例脚本、golden 内容、失败与通过输出、耗时与失效案例均为在本机实际运行或构造的演示（D 级），用于展示方法，不代表任何公司或产品的正式测试框架、覆盖率或质量保证结论。实际回归框架的目录结构、CI 平台语法、依赖管理与报告格式应按团队工具链调整；golden 测试与持续集成的实践可参考下列文献与官方文档，截至 2026-12 的公开情况如下，具体以原文与最新版工具文档为准。 </p><ol><li>Humble, J. &amp; Farley, D., <em>Continuous Delivery: Reliable Software Releases through Build, Test, and Deployment Automation</em>, Addison-Wesley, 2010（构建、测试自动化、部署流水线与可重复验证的经典著作）。（来源等级 C）</li><li>Meszaros, G., <em>xUnit Test Patterns: Refactoring Test Code</em>, Addison-Wesley, 2007（测试夹具、断言、golden/characterization test 与测试坏味道的实践参考）。（来源等级 C）</li><li>Fowler, M., “Test Pyramid,” martinfowler.com（测试分层与自动化比例的公开实践文章；以网站最新版为准）。（来源等级 C）</li><li>Python Software Foundation, <em>Python 3 Documentation: subprocess, pathlib, sys, difflib, argparse</em>（本页运行器使用的标准库模块；版本以 Python 官方文档为准）。（来源等级 A；官方文档）</li><li>OpenJS Foundation, <em>Node.js Documentation: Buffer, console, process</em>（Node 示例使用的 API；版本以 Node.js 官方文档为准）。（来源等级 A；官方文档）</li><li>GitHub, <em>GitHub Actions Documentation — Workflow syntax, artifacts, caching</em>（CI 工作流、产物归档与缓存的官方文档；以平台最新文档为准）。（来源等级 B；官方文档）</li><li>本库 <a href="/gaugegas/07-toolchain/11-algo-lab.html">算法 Lab：SOC 仿真、Ra/Qmax 与定点化</a>、<a href="/gaugegas/07-toolchain/07-ate-lab.html">测试 Lab：ATE 程序与数据分析</a>、<a href="/gaugegas/05-application/10-soc-algorithm-demo.html">SOC 算法对比 Demo</a> 与 <a href="/gaugegas/04-validation/07-ate-system-correlation.html">ATE 与系统级电量计相关性</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,47)])])}const f=o(u,[["render",r]]);export{p as __pageData,f as default};
