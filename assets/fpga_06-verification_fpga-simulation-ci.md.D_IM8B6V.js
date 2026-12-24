import{_ as e,o,c as n,a6 as s}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"FPGA 仿真与回归 CI：Vivado/Questa 自动化","description":"本地仿真全过，CI 上却偶发失败、重试后变绿，是种子、共享 work 目录与超时门禁一起制造的假象。本文把 xsim/Questa 批处理、编译顺序、并行回归、覆盖率合并、失败归档与门禁写成一条可复现的流水线，并给出可运行的回归编排 Demo 与耗时预算。","frontmatter":{"title":"FPGA 仿真与回归 CI：Vivado/Questa 自动化","description":"本地仿真全过，CI 上却偶发失败、重试后变绿，是种子、共享 work 目录与超时门禁一起制造的假象。本文把 xsim/Questa 批处理、编译顺序、并行回归、覆盖率合并、失败归档与门禁写成一条可复现的流水线，并给出可运行的回归编排 Demo 与耗时预算。","outline":[2,3]},"headers":[],"relativePath":"fpga/06-verification/fpga-simulation-ci.md","filePath":"fpga/06-verification/fpga-simulation-ci.md","lastUpdated":1798101588000}'),r={name:"fpga/06-verification/fpga-simulation-ci.md"};function a(d,t,i,u,p,l){return o(),n("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">FPGA · 06 验证与调试 · 仿真与 CI</div><h1>FPGA 仿真与回归 CI：Vivado/Questa 自动化</h1><p class="doc-lead"> 把仿真搬到 CI 上，难点不是“装一个仿真器”，而是让每次运行都可比、可复现、可追责：编译顺序不能靠 通配符碰运气，随机种子必须固定并归档，并行任务不能共享同一个 work 目录，重试只能用于基建故障， 覆盖率门禁要能指出“少了哪一块”。本文从一次“CI 失败、重试通过、现场复发”的事故讲起，拆解 xsim/Questa 批处理、回归编排、耗时预算与门禁设计，并跑通一个回归编排 Demo。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> FPGA-VER-CI</span><span class="chip">维度：验证与调试</span><span class="chip">适用：Vivado xsim / Questa / Verilator 回归流水线</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="一、工程现场-失败用例重跑就过-三周后在现场复发" tabindex="-1">一、工程现场：失败用例重跑就过，三周后在现场复发 <a class="header-anchor" href="#一、工程现场-失败用例重跑就过-三周后在现场复发" aria-label="Permalink to &quot;一、工程现场：失败用例重跑就过，三周后在现场复发&quot;">​</a></h2><p> 某采集处理项目在 CI 上每晚跑 1,800 条 SystemVerilog 用例。某个周一早上，报告显示 3 条用例失败； 工程师按惯例重跑，结果全部通过，于是给流水线加了“失败自动重试一次”，并在周会上说“机器偶发抖动”。 三周后客户现场出现反压丢包，复现条件正是当时那 3 条用例里的“连续反压 + 错误响应注入”组合。 团队回头查 CI 记录，发现失败日志早已被后续重试覆盖，失败时的 seed、编译产物和波形都没留下来。 </p><p> 根因有三层。第一层是环境：多个并行 job 共用同一个仿真编译目录，某个 job 的增量编译产物在另一个 job 运行时被替换，导致“有时加载到旧快照”的随机失败；第二层是流程：随机种子由仿真器随机生成且 未打印，失败后重跑换了种子，真实缺陷自然难复现；第三层是策略：对所有失败统一重试一次，把 基础设施抖动与 DUT 真实缺陷混在一起，真正的失败被“重试通过”吞掉。现场问题并不是新 bug，而是 被 CI 的“绿灯”掩盖了三个星期。 </p><p> 修复从“可复现”而不是“更稳的机器”开始：每个 job 使用独立编译目录或预编译快照；每条用例固定 种子并写入日志；重试只针对明确的基建错误（许可证排队超时、节点失联、磁盘满），且重试前后都保留 原始日志；所有失败用例自动归档 seed、日志、波形与提交号。改造后同一 seed 在干净环境重跑，那条 失败用例稳定复现，问题当天定位到 DUT 的握手冻结条件。 </p><div class="callout warn"><div class="callout-title">重试是基建策略，不是验证策略</div><p> 如果一条用例失败的原因可能是 DUT 或 testbench，自动重试通过不能算通过。只有“环境/基础设施错误” 才允许重试；而且原始失败必须保留并计数。签核报告应分别统计 first-pass 通过率与最终通过率， 两者差距大本身就是信号。 </p></div><h2 id="二、流水线分层-每次提交跑什么-每晚跑什么" tabindex="-1">二、流水线分层：每次提交跑什么，每晚跑什么 <a class="header-anchor" href="#二、流水线分层-每次提交跑什么-每晚跑什么" aria-label="Permalink to &quot;二、流水线分层：每次提交跑什么，每晚跑什么&quot;">​</a></h2><p> CI 的目标不是把最大的回归塞进每个 PR，而是让不同反馈环各司其职：提交级跑语法、lint、编译与 小规模定向回归；合并级跑受影响模块的随机回归与覆盖率增量；夜间跑全量随机、多 seed、门级或 后仿、压力与长稳。分层能让大多数问题在 10–20 分钟内暴露，同时把数小时的完整回归留给夜间。 每层都应该有明确的输入、输出与失败动作，而不是“跑完看日志”。 </p><div class="table-wrap"><table class="data"><caption>表 1 · FPGA 仿真 CI 的分层、典型耗时与门禁（耗时按中等规模设计估算，仅作预算参考）</caption><thead><tr><th>阶段</th><th>做什么</th><th>典型耗时</th><th>失败动作</th></tr></thead><tbody><tr><td>静态检查</td><td>RTL lint、SDC/XDC 语法、文件清单与 include 路径检查</td><td>1–3 分钟</td><td>阻断，不给仿真资源</td></tr><tr><td>编译与展开</td><td>库映射、包与接口编译、xelab/elaborate、IP 仿真库复用</td><td>3–10 分钟（可缓存）</td><td>阻断；缓存未命中先查文件列表</td></tr><tr><td>提交级 smoke</td><td>定向用例、接口断言、关键寄存器/协议路径</td><td>5–20 分钟</td><td>阻断合并</td></tr><tr><td>合并级回归</td><td>受影响模块随机用例 + 覆盖率增量</td><td>20–60 分钟</td><td>阻断合并或要求豁免评审</td></tr><tr><td>夜间全量</td><td>全模块、多 seed、压力/错误注入、覆盖率合并、长稳</td><td>2–8 小时</td><td>阻断发布 tag；失败必归档</td></tr><tr><td>后仿/门级（按需）</td><td>综合/实现后网表 + SDF 反标、时序检查</td><td>数小时</td><td>阻断签核；不与 RTL 回归混报</td></tr></tbody></table></div><p> 耗时预算可以先按公式估：<code>T_night ≈ T_compile + ceil(N / P) × t_test / η</code>，其中 N 为用例数、 P 为并行 worker 数、t_test 为单用例平均仿真时间、η 为并行效率（含许可证排队与 I/O 争用，经验取 0.75–0.9）。例如 1,800 条用例、每条 40 s、16 个 worker、η=0.85：<code>1800 × 40 / 16 / 0.85 ≈ 5,294 s ≈ 88 分钟</code>，再加编译与覆盖率合并约 10 分钟；若每晚跑 3 个 seed，约 4.5 小时。要压缩时间， 优先做“按失败历史排序、缩短单测时间、提高并行效率”，而不是减少 seed 到只剩一个。 </p><h2 id="三、批处理骨架-xsim-与-questa-怎样被脚本驱动" tabindex="-1">三、批处理骨架：xsim 与 Questa 怎样被脚本驱动 <a class="header-anchor" href="#三、批处理骨架-xsim-与-questa-怎样被脚本驱动" aria-label="Permalink to &quot;三、批处理骨架：xsim 与 Questa 怎样被脚本驱动&quot;">​</a></h2><p> Vivado xsim 的批处理由 <code>xvlog</code>（编译）、<code>xelab</code>（展开）、<code>xsim</code> （运行）三步组成；Questa 对应 <code>vlib/vmap</code>、<code>vlog</code>、<code>vsim -c</code>。 两步的共同要点是：文件顺序显式化、包与接口先于使用者、IP 仿真库提前编译并缓存、运行结果与失败 通过退出码和日志标记双重判定。不要在 CI 里依赖 GUI 的“默认 top”或隐式文件通配；换一台机器，顺序 就可能变。 </p><pre><code># Vivado xsim 批处理骨架（CI 中在独立工作目录执行；文件顺序来自清单）
xvlog --sv -f rtl.f -f tb.f -i ./inc -work work
xelab --debug typical -s tb_top_snap tb_top -L unisims_ver -L xpm -L work
xsim tb_top_snap -R -testplusarg SEED=20261224 -log sim_20261224.log -wdb wave_20261224.wdb
rc=$?
grep -q &quot;RESULT: PASS&quot; sim_20261224.log || rc=1
exit $rc

# Questa/ModelSim 批处理骨架（-c 批处理，do 脚本控制 run 与退出）
# vlib work
# vmap work work
# vlog -sv -f rtl.f -f tb.f
# vsim -c -voptargs=+acc tb_top -do &quot;run -all; quit -f&quot; -l sim.log
# 注意：不同版本对 -testplusarg、SVA 与覆盖率选项语法不同，以所用版本命令参考为准</code></pre><p> 这里有两个容易踩的细节。第一，<code>xsim -R</code> 的退出码不一定等于用例通过：有的 testbench 用 <code>$display(&quot;FAIL&quot;)</code> 但不设 <code>$fatal</code>，仿真仍以 0 退出。工程上应约定统一 的终态标记与 <code>$fatal</code> 语义，并由 CI 脚本同时检查退出码与日志中的 <code>RESULT</code> 行；二者不一致要报错，而不是放行。第二，波形文件只对失败或抽样用例保存，全部保存会迅速吃满 磁盘并拖慢 I/O；但失败用例的 wave、seed、日志、版本必须完整归档。 </p><p> 编译缓存要区分“可复用”和“不可复用”。第三方库、IP 仿真库与不变的验证组件可以预编译并做哈希 校验；DUT RTL、testbench 与约束一变就必须重编译。缓存键至少包含：RTL/TB 文件哈希、文件列表、 编译选项、仿真器版本、IP 版本。缓存命中但结果异常时，先怀疑缓存污染，用干净目录重跑一次对照。 并行 job 之间不要共享可写的 work 目录；要么每个 job 独立编译，要么只读共享一份带版本号的编译 快照，并确保快照在 job 期间不可变。 </p><h2 id="四、可运行-demo-并行回归、失败归档、覆盖率合并与门禁" tabindex="-1">四、可运行 Demo：并行回归、失败归档、覆盖率合并与门禁 <a class="header-anchor" href="#四、可运行-demo-并行回归、失败归档、覆盖率合并与门禁" aria-label="Permalink to &quot;四、可运行 Demo：并行回归、失败归档、覆盖率合并与门禁&quot;">​</a></h2><p> 没有 EDA 许可证也能先验证“编排与门禁逻辑”。下面这套 Demo 由两个 Python 文件组成： <code>ci_sim.py</code> 是一个带真实缺陷的小型同步 FIFO 行为模型（模拟被测设计）， <code>ci_regress.py</code> 是回归编排器——它并行启动 24 个用例、设置超时、基建错误重试、保存 失败日志、合并覆盖率并按双门禁判定。真实 CI 中把编排器里的 <code>SIM_CMD</code> 换成 xsim/ Questa 批处理命令即可；被仿真的对象换成你的 DUT 与 testbench。本机实际运行的是 Python 行为 模型与编排器，耗时数字不具备 EDA 代表性，但门禁与归档路径是真实执行的。 </p><pre><code># ci_sim.py — 被测 FIFO 行为模型（真实 CI 中由 DUT 与 testbench 取代）
# -*- coding: utf-8 -*-
&quot;&quot;&quot;小型同步 FIFO 行为模型：作为回归流水线里的“被仿真对象”（真实 CI 中由 xsim/Questa 承担）。&quot;&quot;&quot;
import argparse
import random
import sys
from collections import deque

DEPTH = 8


def run(seed, test, fix):
    mem = [0] * DEPTH
    wr = rd = count = 0
    model = deque()
    got, exp = [], []
    cov = set()
    errors = 0
    rnd = random.Random(seed * 7919 + 17)

    def do_push(v):
        nonlocal wr, count, errors
        if count &gt;= DEPTH:
            errors += 1
            return
        mem[wr] = v
        wr = (wr + 1) % DEPTH
        count += 1
        model.append(v)
        if wr == 0:
            cov.add(&quot;wrap&quot;)
        if count == DEPTH:
            cov.add(&quot;full&quot;)

    def do_pop():
        nonlocal rd, count, errors
        if count == 0:
            errors += 1
            exp.append(None)
            got.append(None)
            return
        v = mem[rd]
        rd = (rd + 1) % DEPTH
        count -= 1
        got.append(v)
        exp.append(model.popleft())
        if count == 0:
            cov.add(&quot;empty&quot;)

    if test == &quot;corner&quot;:
        # 先填满，再在满状态下做 4 次同时读写，随后排空
        for v in range(DEPTH):
            do_push(v)
        for i in range(4):
            v = 100 + i
            if count &gt;= DEPTH:
                cov.add(&quot;both_at_full&quot;)
                if fix:
                    do_pop()
                    do_push(v)
                else:
                    # 缺陷：满状态下只写不读，写指针追上读指针
                    mem[wr] = v
                    wr = (wr + 1) % DEPTH
                    count += 1
                    model.append(v)
            else:
                do_pop()
                do_push(v)
        while count &gt; 0:
            do_pop()
        while model:
            exp.append(model.popleft())
            got.append(None)
    else:
        for _ in range(96):
            r = rnd.random()
            if count == 0:
                op = &quot;push&quot;
            elif count == DEPTH:
                op = &quot;pop&quot; if r &lt; 0.8 else &quot;both&quot;
            elif r &lt; 0.45:
                op = &quot;push&quot;
            elif r &lt; 0.9:
                op = &quot;pop&quot;
            else:
                op = &quot;both&quot;
            if op == &quot;push&quot;:
                do_push(rnd.randrange(256))
            elif op == &quot;pop&quot;:
                do_pop()
            else:
                v = rnd.randrange(256)
                if count &gt;= DEPTH:
                    cov.add(&quot;both_at_full&quot;)
                do_pop()
                do_push(v)
        while count &gt; 0:
            do_pop()
        while model:
            exp.append(model.popleft())
            got.append(None)

    for a, b in zip(got, exp):
        if a != b:
            errors += 1
    status = &quot;PASS&quot; if errors == 0 else &quot;FAIL&quot;
    print(&quot;RESULT: %s errors=%d&quot; % (status, errors))
    print(&quot;COV: %s&quot; % &quot;,&quot;.join(sorted(cov)))
    print(&quot;SEED: %d TEST: %s&quot; % (seed, test))
    return 0 if errors == 0 else 1


if __name__ == &quot;__main__&quot;:
    ap = argparse.ArgumentParser()
    ap.add_argument(&quot;--seed&quot;, type=int, required=True)
    ap.add_argument(&quot;--test&quot;, choices=[&quot;random&quot;, &quot;corner&quot;], required=True)
    ap.add_argument(&quot;--fix&quot;, action=&quot;store_true&quot;)
    a = ap.parse_args()
    sys.exit(run(a.seed, a.test, a.fix))</code></pre><p> 编排器 <code>ci_regress.py</code> 负责并行启动、超时与基建重试、逐用例日志归档、覆盖率合并和双门禁： </p><pre><code># ci_regress.py — 并行回归编排与门禁（Python 3 标准库；python ci_regress.py 可复现）
# -*- coding: utf-8 -*-
&quot;&quot;&quot;回归编排 Demo：并行跑用例、超时与基建重试、日志归档、覆盖率合并、门禁。
真实 CI 中把 SIM_CMD 换成 xsim/Questa 批处理命令即可；这里调用行为模型 ci_sim.py。&quot;&quot;&quot;
import concurrent.futures
import os
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

SIM = Path(__file__).with_name(&quot;ci_sim.py&quot;)
TESTS = [(&quot;random&quot;, s) for s in range(1, 17)] + [(&quot;corner&quot;, s) for s in range(101, 109)]
ALL_COV = {&quot;full&quot;, &quot;empty&quot;, &quot;both_at_full&quot;, &quot;wrap&quot;}
WORKERS = 4
TIMEOUT_S = 20
GATE_PASS = 1.00
GATE_COV = 0.90


def run_one(args):
    test, seed, fix, art = args
    env = dict(os.environ, FIFO_FIX=&quot;1&quot; if fix else &quot;0&quot;)
    s = time.time()
    for attempt in range(2):
        try:
            p = subprocess.run([sys.executable, str(SIM), &quot;--test&quot;, test, &quot;--seed&quot;, str(seed)] +
                               ([&quot;--fix&quot;] if fix else []), capture_output=True, text=True,
                               timeout=TIMEOUT_S, env=env)
        except subprocess.TimeoutExpired:
            if attempt == 0:
                continue
            return dict(test=test, seed=seed, status=&quot;TIMEOUT&quot;, cov=set(), rc=124, dt=time.time() - s)
        if p.returncode in (0, 1):
            break
        if attempt == 0:
            continue
        return dict(test=test, seed=seed, status=&quot;INFRA&quot;, cov=set(), rc=p.returncode, dt=time.time() - s)
    out = p.stdout
    status = &quot;PASS&quot; if &quot;RESULT: PASS&quot; in out else &quot;FAIL&quot;
    m = re.search(r&quot;COV: ([^\\n]*)&quot;, out)
    cov = set(x for x in (m.group(1).split(&quot;,&quot;) if m else []) if x)
    log = art / (&quot;%s_seed%d.log&quot; % (test, seed))
    log.write_text(out + &quot;\\n--- stderr ---\\n&quot; + p.stderr, encoding=&quot;utf-8&quot;)
    return dict(test=test, seed=seed, status=status, cov=cov, rc=p.returncode, dt=time.time() - s)


def campaign(label, fix):
    art = Path(tempfile.mkdtemp(prefix=&quot;ci-artifacts-&quot;))
    t0 = time.time()
    jobs = [(t, s, fix, art) for t, s in TESTS]
    with concurrent.futures.ThreadPoolExecutor(max_workers=WORKERS) as ex:
        results = list(ex.map(run_one, jobs))
    merged = set().union(*(r[&quot;cov&quot;] for r in results))
    passed = sum(1 for r in results if r[&quot;status&quot;] == &quot;PASS&quot;)
    rate = passed / len(results)
    cov_ratio = len(merged &amp; ALL_COV) / len(ALL_COV)
    fails = [r for r in results if r[&quot;status&quot;] != &quot;PASS&quot;]
    print(&quot;== %s（workers=%d, %d 用例）==&quot; % (label, WORKERS, len(TESTS)))
    for r in fails:
        print(&quot;  FAIL %-6s seed=%-4d  (%s)&quot; % (r[&quot;test&quot;], r[&quot;seed&quot;], r[&quot;status&quot;]))
    print(&quot;  pass=%d/%d (%.1f%%)  coverage=%d/%d (%.0f%%)  missing=%s&quot; % (
        passed, len(results), rate * 100, len(merged &amp; ALL_COV), len(ALL_COV),
        cov_ratio * 100, sorted(ALL_COV - merged) or &quot;none&quot;))
    print(&quot;  耗时 %.2f s；门禁 pass&gt;=%.0f%% 且 coverage&gt;=%.0f%% =&gt; %s&quot; % (
        time.time() - t0, GATE_PASS * 100, GATE_COV * 100,
        &quot;PASS&quot; if (rate &gt;= GATE_PASS and cov_ratio &gt;= GATE_COV) else &quot;FAIL&quot;))
    if fails:
        print(&quot;  失败日志：%s（%d 个文件）&quot; % (art, len(list(art.glob(&#39;*.log&#39;)))))
    return rate, cov_ratio


campaign(&quot;第 1 轮：现状（缺陷未修）&quot;, fix=False)
print()
campaign(&quot;第 2 轮：修复后&quot;, fix=True)</code></pre><p> 实际运行（本机 Python 3.12；第一轮故意保留 FIFO 在“满状态下同时读写”的缺陷，第二轮修复后重跑）： </p><pre><code>$ python ci_regress.py
== 第 1 轮：现状（缺陷未修）（workers=4, 24 用例）==
  FAIL corner seed=101   (FAIL)
  FAIL corner seed=102   (FAIL)
  FAIL corner seed=103   (FAIL)
  FAIL corner seed=104   (FAIL)
  FAIL corner seed=105   (FAIL)
  FAIL corner seed=106   (FAIL)
  FAIL corner seed=107   (FAIL)
  FAIL corner seed=108   (FAIL)
  pass=16/24 (66.7%)  coverage=4/4 (100%)  missing=none
  耗时 0.22 s；门禁 pass&gt;=100% 且 coverage&gt;=90% =&gt; FAIL
  失败日志：C:\\Users\\ADMINI~1\\AppData\\Local\\Temp\\ci-artifacts-ike9lmpi（24 个文件）

== 第 2 轮：修复后（workers=4, 24 用例）==
  pass=24/24 (100.0%)  coverage=4/4 (100%)  missing=none
  耗时 0.21 s；门禁 pass&gt;=100% 且 coverage&gt;=90% =&gt; PASS</code></pre><p> 输出把三件事展示得很清楚。第一，8 条 corner 用例稳定失败、16 条 random 用例通过，编排器只对 非 0/1 的基建错误重试，DUT 失败不会被“重试通过”吞掉；失败用例的 seed 与日志保留在独立目录。 第二，第一轮覆盖率已经是 4/4（100%），但通过率只有 66.7%，双门禁仍然 FAIL——这正说明覆盖率 不能单独作为放行依据。第三，修复后两轮同 seed 对照，通过率与覆盖率同时达标才 PASS；若只修 DUT 不重跑同一组 seed，就无法证明修复有效。 </p><div class="callout tip"><div class="callout-title">把 Demo 迁到真实仿真器的改法</div><p> 保留编排器的并行、超时、日志归档、覆盖率合并与门禁逻辑，只替换两处：<code>SIM</code> 指向封装 xsim/Questa 批处理的脚本；解析器改为读取仿真器日志里的 <code>RESULT:</code> 行与覆盖率数据库 （如 xsim 的覆盖率报告、Questa 的 <code>.ucdb</code> 合并结果）。先在 3–5 条用例上验证失败注入、 超时与日志采集，再扩大到全量，避免编排器本身出 bug 污染回归结论。 </p></div><h2 id="五、回归设计-种子、分片、失败分类与覆盖门禁" tabindex="-1">五、回归设计：种子、分片、失败分类与覆盖门禁 <a class="header-anchor" href="#五、回归设计-种子、分片、失败分类与覆盖门禁" aria-label="Permalink to &quot;五、回归设计：种子、分片、失败分类与覆盖门禁&quot;">​</a></h2><p> 随机回归的可复现性取决于“种子 + 测试名 + 版本 + 配置”四元组。每条用例的 seed 应固定写在 manifest 或由流水线序号推导，并在日志第一行打印；夜间全量可以轮换 seed 池，但失败复现必须能用同一 seed 在干净目录重现。只写“随机”而不记 seed，等于把失败交给运气。并行分片时按测试时长或历史失败率 均衡，不要简单按文件名哈希，否则某一片可能总是拖尾。 </p><p> 失败分类至少分三类：DUT 缺陷、testbench/参考模型缺陷、基础设施错误。前两类都不允许自动重试； 基础设施错误（节点失联、许可证超时、磁盘满、编译缓存损坏）可重试但必须保留首次日志。CI 看板 应分别统计 first-pass 通过率、重试后通过率与基础设施失败率；如果“重试后通过率”持续偏高，先查 环境而不是庆祝稳定。每条失败自动打包：seed、日志、波形、RTL/TB 提交哈希、仿真器版本、覆盖率 快照，尽量让复现者一条命令重建环境。 </p><p> 覆盖率门禁要避免两个极端：只看一个总数字，或把每个覆盖点当硬门禁导致团队互相豁免。建议分成 三层：代码覆盖率（行/条件/分支）作为趋势与缺口定位；功能覆盖率与断言覆盖（含 cover property） 作为关键场景门禁，要求新增功能对应的覆盖点达到阈值；断言非空真与失败清零作为安全门禁。合并 覆盖率时必须使用同一版本的全部用例结果，并保留“未合并”“合并后”两份报告；若合并后数值异常 升高，先查是否重复计数或旧数据库混入。 </p><div class="table-wrap"><table class="data"><caption>表 2 · 建议的回归门禁与处置（阈值示例，团队按项目风险与成熟度调整）</caption><thead><tr><th>指标</th><th>示例阈值</th><th>未达标处置</th><th>备注</th></tr></thead><tbody><tr><td>first-pass 通过率</td><td>合并级 100%，夜间 ≥ 99.5% 且失败全部有归因</td><td>阻断合入/发布；逐条归类</td><td>不与重试后通过率混用</td></tr><tr><td>关键功能覆盖点</td><td>100% 命中（新增功能 100%，存量 ≥ 95%）</td><td>补激励或补 cover；不得删点</td><td>新增功能覆盖率单独追踪</td></tr><tr><td>断言空真/未命中</td><td>关键断言前件命中 &gt; 0，cover 命中 &gt; 0</td><td>补反压/错误/边界场景</td><td>空真通过不算验证</td></tr><tr><td>单用例超时</td><td>不超过历史 P95 的 3 倍</td><td>先查是否死锁或无限等待；禁止默认无限时</td><td>超时算失败并保留波形</td></tr><tr><td>覆盖率回退</td><td>合并后不得低于基线 1 个百分点</td><td>定位被删除的用例/豁免</td><td>基线随版本更新</td></tr></tbody></table></div><h2 id="六、失效反例复盘-共享目录、随机种子与重试如何合谋" tabindex="-1">六、失效反例复盘：共享目录、随机种子与重试如何合谋 <a class="header-anchor" href="#六、失效反例复盘-共享目录、随机种子与重试如何合谋" aria-label="Permalink to &quot;六、失效反例复盘：共享目录、随机种子与重试如何合谋&quot;">​</a></h2><p> 回到开篇的事故，把四段写全。现象：CI 夜间 3 条失败，手动重跑通过，之后三周现场复发。根因： 一是并行 job 共用可写编译目录，失败具有环境相关性；二是 seed 随机且未打印，重跑不能复现； 三是对所有失败重试并只保留最终结果，真实 DUT 缺陷被吞。验证：固定 seed、独立目录重跑，失败 稳定复现；把三条用例的失败拍与 RTL 波形对齐，定位到反压与错误响应叠加时握手状态机提前释放； 环境侧的随机失败另在独立目录复跑 20 次，零失败，确认是目录竞争。对策：每 job 隔离编译目录或 只读快照；改动文件列表/参数即失效缓存；seed 固定并归档；重试仅限白名单基建错误；门禁区分 first-pass 与最终通过率；失败产物自动保存。 </p><p> 另一个常见反例是“固定一个 seed 跑三年”。为避免随机不可复现，团队把所有用例都固定成 seed=1， 每晚 3,000 条用例全部通过、覆盖率稳定；但实际上每晚跑的是同一组激励，新的边界条件从未被覆盖。 正确做法是“失败可复现、日常有轮换”：夜间全量使用 seed 池并按日期/提交号轮换，报告记录每轮 seed 范围；失败时把当轮 seed 固化进回归集。还有一种陷阱是“只加用例不删”：回归时间线性膨胀， 团队被迫降低并行或砍掉长稳，最终又回到只跑 smoke。应定期归档低价值用例、按失败历史与变更 影响做测试选择，让时间花在更可能出错的区域。 </p><p> 门级仿真需要单独一层，不要与 RTL 回归混在同一通过率里。门级网表没有 RTL 的层次与信号名， SVA 绑定、force/deposit、初始化与 X 态传播都不同；综合/实现后的时序检查、反标与 notifier 行为 也需要单独配置。把门级失败放进 RTL 回归的同一统计，会掩盖两类问题的不同机理；建议单独流水线、 单独产物与单独签核结论，相关验证方法见 <a href="/fpga/06-verification/testbench-methodology.html">Testbench 与验证方法</a>。 </p><h2 id="七、成本、许可与平台差异" tabindex="-1">七、成本、许可与平台差异 <a class="header-anchor" href="#七、成本、许可与平台差异" aria-label="Permalink to &quot;七、成本、许可与平台差异&quot;">​</a></h2><p> EDA 许可证是 CI 并行度的硬约束：xsim 通常随 Vivado 安装，适合已有 Vivado 许可的团队；Questa/ Xcelium 的并行仿真常受浮动许可或 token 数量限制，编排器应把许可证等待单独计时并设超时，不要把 等待时间算进“仿真慢”。容器化可以固定工具版本与系统库，但要注意许可证服务器地址、MAC 地址绑定 与主机名策略；不要把许可证文件或密钥写进仓库。Verilator 适合做快速 lint 与部分回归，但对 SVA、 X 态与 SystemVerilog 特性的支持与商用仿真器不同，不能默认互换同一套用例与断言。相关工具边界 见 <a href="/fpga/06-verification/sva-assertions.html">SystemVerilog 断言（SVA）</a>。 </p><p> 平台命令与报告格式差异同样会影响编排器：Vivado 的仿真日志、覆盖率数据库（如 <code>.vdb</code>） 与 Questa 的 <code>.ucdb</code> 合并方式不同，解析器应做成可插拔的适配层；不要在 YAML 里硬编码 某一版本的命令行参数。升级工具版本时要单独跑一轮“基线回归”，比较通过率、覆盖率与耗时，确认 变化来自工具本身还是代码。真正可复用的资产是清单、种子、门禁与产物规范，而不是某个版本的命令。 </p><h2 id="八、检查清单" tabindex="-1">八、检查清单 <a class="header-anchor" href="#八、检查清单" aria-label="Permalink to &quot;八、检查清单&quot;">​</a></h2><ol class="steps"><li><b>文件和顺序可复现</b>：编译清单显式列出包、接口、RTL、TB 与 include；禁止依赖通配符顺序。</li><li><b>失败可复现</b>：每条用例记录 seed、测试名、提交哈希、仿真器版本与配置；同 seed 在干净目录能重跑。</li><li><b>目录隔离</b>：并行 job 不共享可写 work 目录；共享缓存只读、带哈希、在运行期间不可变。</li><li><b>双重判定</b>：退出码与日志 <code>RESULT</code> 标记一致才通过；超时按失败处理并保留证据。</li><li><b>重试白名单</b>：仅基建错误可重试，保留首次日志；统计 first-pass 与重试后通过率。</li><li><b>分层回归</b>：提交级 smoke、合并级受影响模块、夜间全量与门级分开跑、分开统计。</li><li><b>覆盖率可解释</b>：功能/断言覆盖率设门禁；合并前后报告都保留；禁止用删覆盖点或加豁免过门禁。</li><li><b>失败归档</b>：自动保存 seed、日志、波形、覆盖率与版本；归档保留期覆盖至少一个发布周期。</li></ol><p> 相关阅读：断言如何写进回归与空真门禁见 <a href="/fpga/06-verification/sva-assertions.html">SystemVerilog 断言（SVA）</a>； 验证分层与参考模型见 <a href="/fpga/06-verification/testbench-methodology.html">Testbench 与验证方法</a>； 仿真器之外，板上调试与在线观测见 <a href="/fpga/06-verification/jtag-debug-live.html">JTAG 与在线调试</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Logic Simulation</em> (UG900)</strong>：xsim 的 xvlog/xelab/xsim 流程、库映射、SVA 支持、覆盖率与波形选项；命令名与选项随版本变化。</li><li><strong>[A] AMD/Xilinx, <em>Vivado Design Suite User Guide: Using Tcl Scripting</em> (UG894)</strong> 与 <em>Tcl Command Reference Guide</em> (UG835)：批处理 Tcl、运行仿真与退出码处理参考。</li><li><strong>[A] Siemens EDA, <em>Questa User&#39;s Manual / Command Reference</em></strong>（或所用版本对应文档）：<code>vsim -c</code>、do 脚本、覆盖率 <code>.ucdb</code> 合并与退出控制；具体语法以所用版本为准。</li><li><strong>[A] Verilator, <em>Verilator User&#39;s Guide</em> 官方文档</strong>：C++/SystemVerilog 仿真流程、语言与 SVA 支持范围、性能与限制。</li><li><strong>[B] Accellera, <em>Universal Verification Methodology (UVM) User Guide / Class Reference</em>（UVM 1.2）</strong>：回归中 sequence、test 与覆盖率收集的组织方式。</li><li><strong>[C] Jez Humble, David Farley, <em>Continuous Delivery: Reliable Software Releases through Build, Test, and Deployment Automation</em> (Addison-Wesley, 2010)</strong>：构建流水线、可重复性与部署门禁的工程原则。</li><li><strong>[D] 工程经验与构造算例</strong>：开篇事故、用例数、耗时与门禁阈值为教学构造，用于演示编排、归档与门禁逻辑；Demo 中的 Python 行为模型与耗时不能代表真实 EDA 仿真性能，实际项目需以所用工具与机器实测为准。</li></ul><p> 截至 2026-12，xsim、Questa、Verilator 的命令与选项、SVA 与覆盖率支持范围以各自官方文档为准； 不同版本、操作系统与许可证模式下行为可能变化。本文示例流程需按团队工具链适配，不构成特定 许可证或平台的兼容性承诺。 </p>`,42)])])}const q=e(r,[["render",a]]);export{m as __pageData,q as default};
