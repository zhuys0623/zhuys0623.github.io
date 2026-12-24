import{_ as o,o as n,c as u,a6 as e}from"./chunks/framework.CQJJZeXE.js";const g=JSON.parse('{"title":"实战：多 Agent 审校流水线（作者-审稿-验证）","description":"用作者、审稿、事实核查与确定性主编门禁搭一条内容审校流水线：共享状态与结构化交接、逐字引文校验、阻塞项门禁、轮次与 token 预算、无进展转人工；附可运行 Demo 的两轮通过、资料缺失升级与失效反例。","frontmatter":{"title":"实战：多 Agent 审校流水线（作者-审稿-验证）","description":"用作者、审稿、事实核查与确定性主编门禁搭一条内容审校流水线：共享状态与结构化交接、逐字引文校验、阻塞项门禁、轮次与 token 预算、无进展转人工；附可运行 Demo 的两轮通过、资料缺失升级与失效反例。","outline":[2,3]},"headers":[],"relativePath":"agent/07-projects/08-multi-agent-review-pipeline.md","filePath":"agent/07-projects/08-multi-agent-review-pipeline.md","lastUpdated":1798101588000}'),r={name:"agent/07-projects/08-multi-agent-review-pipeline.md"};function i(q,t,s,a,d,c){return n(),u("div",null,[...t[0]||(t[0]=[e(`<header class="doc-head"><div class="eyebrow">Agent · 07 实战项目：从零搭起来 · 多 Agent 审校流水线</div><h1>实战：多 Agent 审校流水线（作者-审稿-验证）</h1><p class="doc-lead"> 多 Agent 最诱人的用法是“让几个模型互相审”，最容易翻车的也是它：作者改一版、审稿说“整体不错、建议再完善”、核查说“看起来一致”，六轮之后数字还是错的，token 却烧完了；或者作者与审稿互相客气，谁都不肯给阻塞结论。真正有用的审校流水线不靠“多几个角色”本身，而靠角色分离、结构化交接与确定性门禁：作者负责写，事实核查逐字对照来源，审稿检查完整性与清晰度，主编只认“无阻塞项且全部可核对”的结构化结果，不认文采与多数票。本页把共享状态、交接契约、停止条件与预算讲清，并用可运行的离线 Demo 展示两个场景：资料齐全时两轮通过，资料缺失时两轮后带缺口清单转人工，而不是继续空转。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PRJ-08</span><span class="chip">维度：07 · 实战项目</span><span class="chip tone-brand">对象：多 Agent 审校 / 作者-审稿-验证</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">这条流水线的四条设计原则</div><ul><li><strong>角色分离，但不搞“圆桌辩论”</strong>：作者、事实核查、审稿、主编各自只有一种职责与一份产物；不需要四个 Agent 互相聊天，只需要按顺序交接结构化结果。</li><li><strong>能确定性校验的，不交给模型判断</strong>：引文是否逐字出现在来源、数值是否在引文里、阻塞项是否清零，都由代码判定；模型只负责生成、措辞与“是否回应了任务要求”这类判断题。</li><li><strong>共享状态，不共享草稿本</strong>：run 的真相是一份带版本的状态（任务、草稿、核查结果、审稿意见、轮次、预算）；每个角色读所需字段、返回结构化产物，不直接改别人的字段。</li><li><strong>停止条件先写死</strong>：通过、打回、无进展、预算耗尽、轮次用尽各有明确去向；用尽还不通过就转人工并带缺口清单，绝不让“再改一版”无限循环。</li></ul></div><h2 id="为什么审校适合多-agent-把-写、查、挑错-拆给不同角色" tabindex="-1">为什么审校适合多 Agent：把“写、查、挑错”拆给不同角色 <a class="header-anchor" href="#为什么审校适合多-agent-把-写、查、挑错-拆给不同角色" aria-label="Permalink to &quot;为什么审校适合多 Agent：把“写、查、挑错”拆给不同角色&quot;">​</a></h2><p>先回答一个必要性问题：单 Agent 加一轮“自我检查”行不行？对简单内容可以；但对有事实要求、需要外部资料、又要求交付质量的简报，单 Agent 有一个结构性弱点——<strong>生成与核验共享同一份上下文与同一套“已经写好”的假设</strong>。它容易在第二轮继续维护第一轮的结论：数字读错了，自查时会倾向于解释为什么“差不多”；结构缺了一块，自查时倾向于说“整体完整”。多 Agent 的价值不在于“更聪明”，而在于把一个对抗性任务拆成目标不同的角色：作者的目标是把话说完整，事实核查的目标是找出原文里没有的数字，审稿的目标是找出缺失、含混与不回应任务要求的地方，主编的目标是按预定义条件决定放不放行。目标不同，才可能产生真正的反馈，而不是复读。</p><p>但也别把多 Agent 浪漫化。每多一个角色就多一次模型调用、多一份上下文复制、多一个失败点与一笔 token 开销；Anthropic 在介绍其多 Agent 研究系统的工程博客中报告，多 Agent 系统的 token 消耗约为普通对话的 15 倍（这是其自身系统的口径，不是通用基准），主要来自并行探索与较长的轨迹。审校流水线通常不需要并行探索，但“作者两轮 + 核查两轮 + 审稿两轮”也会让成本数倍于单次生成。因此适用条件是：<strong>错误代价高</strong>（对外发布、涉及数字与承诺）、<strong>有可核对来源</strong>、<strong>内容可结构化出 claim</strong>。如果只是改改语气、写个周报摘要、没有来源可查，单 Agent 或确定性模板更便宜也更稳。相关取舍可对照<a href="/agent/03-agent-runtime/07-multi-agent-systems.html">多 Agent 系统</a>与<a href="/agent/03-agent-runtime/10-workflow-agent-hybrid.html">Workflow 与 Agent 混合编排</a>。</p><h2 id="角色、交接契约与共享状态" tabindex="-1">角色、交接契约与共享状态 <a class="header-anchor" href="#角色、交接契约与共享状态" aria-label="Permalink to &quot;角色、交接契约与共享状态&quot;">​</a></h2><p>先把“谁是作者、谁有否决权、谁只是建议”定清楚。一个最小可用的审校流水线有四个角色：**作者（Author）**根据任务与来源撰写草稿，把事实性内容拆成 claim（编号、文字、来源 ID、逐字引文、被引数值），并给出建议或结论；**事实核查（Verifier）**只读来源与 claims，逐条检查来源存在、引文逐字出现在原文、被引数值出现在引文里，输出 <code>supported / contradicted / unsupported</code> 与原因；**审稿（Reviewer）**读任务、草稿、核查结果与开放问题，从完整性、清晰度、是否回应任务要求、建议是否有依据等维度给意见，每条意见有稳定 ID、严重度（blocking / minor）与位置；<strong>主编（Editor）<strong>不写内容、不评价文笔，只执行门禁：所有 claim 通过核查、审稿无 blocking 项、预算未超、轮次未用尽，才接受；否则打回或按停止规则转人工。角色之间不是对话关系，而是</strong>对同一份 run 状态做读写受限的交接</strong>。</p><p><strong>共享状态是 run 的真相。</strong> 它至少有：<code>run_id</code>、任务与验收标准、来源包版本、当前轮次、草稿（带版本）、核查结果、审稿意见、开放问题、每轮决策记录、预算与用量、终态。各角色只写自己的字段：作者写 <code>draft</code>，核查写 <code>verification</code>，审稿写 <code>review</code>，主编写 <code>decision</code>；任何角色都不能改别人的字段，也不能把“已核查”写进草稿假装通过。每次交接把所需字段序列化后交给下一个角色，附上版本号与来源包 ID，保证“这一轮核查的是这一版草稿”。生产里这份状态落在数据库或持久工作流里，每次状态迁移带条件更新；Demo 用内存对象 + 每轮追加记录，已经足够演示交接与门禁。</p><pre><code>{
  &quot;run_id&quot;: &quot;rev-20261224-01&quot;,
  &quot;task&quot;: &quot;比较三款夹具的精度、采样率、单价与交期，给出采购建议；数字必须有来源&quot;,
  &quot;source_pack&quot;: &quot;fixtures-2026-12-20&quot;,
  &quot;round&quot;: 2,
  &quot;draft&quot;: {
    &quot;version&quot;: 2,
    &quot;claims&quot;: [
      {&quot;id&quot;: &quot;C3&quot;, &quot;text&quot;: &quot;Birch-200 的电流精度为 ±0.1% FS&quot;, &quot;source&quot;: &quot;SRC-B&quot;,
       &quot;quote&quot;: &quot;电流精度 ±0.1% FS&quot;, &quot;value&quot;: &quot;±0.1% FS&quot;}
    ],
    &quot;recommendation&quot;: &quot;综合精度、交期与预算，建议优先采购 Aster-100……[C1][C2][C4]&quot;,
    &quot;open_questions&quot;: []
  },
  &quot;verification&quot;: [
    {&quot;id&quot;: &quot;C3&quot;, &quot;status&quot;: &quot;supported&quot;, &quot;reason&quot;: &quot;ok&quot;}
  ],
  &quot;review&quot;: {
    &quot;findings&quot;: [
      {&quot;id&quot;: &quot;R4&quot;, &quot;severity&quot;: &quot;minor&quot;, &quot;issue&quot;: &quot;量程仍未补充（非阻塞，可下轮迭代）&quot;}
    ],
    &quot;reviewer_ok&quot;: true
  },
  &quot;decision&quot;: {&quot;gate&quot;: &quot;accept&quot;, &quot;blocking_count&quot;: 0, &quot;unsupported_count&quot;: 0},
  &quot;usage&quot;: {&quot;author&quot;: 1800, &quot;verifier&quot;: 360, &quot;reviewer&quot;: 640, &quot;budget&quot;: 8000}
}</code></pre><p><strong>交接要结构化，不要自然语言长文。</strong> 如果审稿只回一段“总体不错，但个别数字建议再核对”，作者与门禁都无法据此判断是否阻塞、是否已修复；下一轮审稿又可能换个说法，无法比较“这一轮是否比上一轮更接近通过”。因此每条审稿意见要有稳定 ID、严重度与可定位的位置（claim ID、章节或“整体”），作者修订后按 ID 回应；门禁只数 blocking 数量与核查未过数量，不做语义判断。交接契约里还应写明“作者不能自己宣布通过、核查不能改写草稿、审稿不直接改数字、主编不评价质量”，越权写字段在实现上直接拒绝。</p><div class="table-wrap"><table class="data"><caption>表 1：四个角色的输入、产物、权限与失败边界（角色可用模型或确定性代码实现，权限边界不变）</caption><thead><tr><th>角色</th><th>读取</th><th>产物（只写自己的字段）</th><th>可以做</th><th>不可以做</th><th>典型失败</th></tr></thead><tbody><tr><td>作者 Author</td><td>任务、来源包、上一轮核查与审稿意见</td><td><code>draft</code>：claims、建议、开放问题、版本号</td><td>检索来源、改写、删除无依据说法、标注缺口</td><td>标记“已核查”、伪造来源 ID、修改核查/审稿结果</td><td>编造数字、删掉任务要求的维度、只改措辞不改依据</td></tr><tr><td>事实核查 Verifier</td><td>来源原文、claims（只读）</td><td><code>verification</code>：逐条状态与原因</td><td>逐字比对引文、检查数值、标出未知来源</td><td>改草稿、替作者补来源、给“大致正确”</td><td>只做语义相似判断、漏掉跨来源错配、被草稿措辞带偏</td></tr><tr><td>审稿 Reviewer</td><td>任务、草稿、核查结果、开放问题</td><td><code>review</code>：findings（ID、严重度、位置、问题）</td><td>判断完整性、清晰度、是否回应要求、建议是否有依据</td><td>直接改数字、覆盖核查结论、无理由放行</td><td>泛泛而谈、永远给 minor、不指出任务要求缺失</td></tr><tr><td>主编 Editor</td><td>核查结果、审稿意见、预算、轮次</td><td><code>decision</code>与 run 终态</td><td>按规则接受、打回、转人工；终止流程</td><td>改写内容、凭文采放行、忽略未过核查项</td><td>把门禁交给模型投票、无预算/轮次上限</td></tr></tbody></table></div><h2 id="停止条件与预算-通过、打回、转人工与无进展" tabindex="-1">停止条件与预算：通过、打回、转人工与无进展 <a class="header-anchor" href="#停止条件与预算-通过、打回、转人工与无进展" aria-label="Permalink to &quot;停止条件与预算：通过、打回、转人工与无进展&quot;">​</a></h2><p>审校流水线最常见的失控不是“审不出来”，而是“停不下来”：审稿每轮都能挑出新的 minor，作者每轮都能再润色一点，模型永远愿意再改一版。因此必须在启动前写死停止规则，并让主编按规则而不是按“感觉差不多了”终止。至少要有五条：<strong>接受</strong>（所有 claim 经核查为 supported、审稿无 blocking、无未解决的开放问题）、<strong>打回继续</strong>（轮次与预算未用尽，且本轮阻塞项与上一轮不完全相同）、<strong>无进展终止</strong>（同一批 blocking 连续两轮未减少或未变化，直接转人工并附上“为什么模型没修动”）、<strong>预算终止</strong>（token/调用/时长超出上限，保存当前稿与未决项后转人工或降级为“待人工定稿”）、<strong>轮次终止</strong>（达到最大轮数仍未通过，转人工）。阈值按内容风险定：对外发布稿可以要求所有 claim 可核对且轮次上限 2–3；内部参考稿可以接受 minor 遗留，但 blocking 必须清零。</p><p><strong>预算要拆到角色，而不是只设一个总数。</strong> 作者生成最贵、核查与审稿相对便宜；如果只看总 token，作者可能在一轮里把预算用光，核查与审稿还没跑；反之，核查被做成“逐条对照长原文”时也可能膨胀。Demo 用每角色固定 token 记账（作者 900、核查 180、审稿 320，每轮 1,400，总预算 8,000），仅用于演示预算与轮次的联动；真实系统应按输入/输出 token 实测计费，并在每次调用前检查剩余预算，接近上限时先保证核查与门禁跑完，而不是把最后的钱花在润色上。成本与延迟的通用方法见<a href="/agent/05-evaluation-safety/05-cost-latency.html">成本与延迟工程</a>。</p><div class="table-wrap"><table class="data"><caption>表 2：审校流水线的停止条件、判定与交付物（阈值与轮数为示例，按内容风险与团队规范设定）</caption><thead><tr><th>条件</th><th>判定</th><th>去向</th><th>交付物</th><th>防止的问题</th></tr></thead><tbody><tr><td>全部通过</td><td>核查 0 未过 + 审稿 0 blocking + 无开放问题</td><td>接受并发布</td><td>定稿、claims 与来源映射、轮次记录</td><td>把“差不多”当通过</td></tr><tr><td>可修阻塞项</td><td>存在 blocking 或未过核查，轮次与预算仍有余量，且阻塞项较上轮有变化</td><td>带结构化反馈打回作者</td><td>新一轮草稿与行动记录</td><td>无反馈地反复重写</td></tr><tr><td>无进展</td><td>同一组 blocking ID 连续两轮仍在，或未过核查数量不降</td><td>停止并转人工</td><td>未决项、已尝试修改、卡点说明</td><td>六轮原地打转、烧预算</td></tr><tr><td>预算耗尽</td><td>累计 token / 调用 / 时长超过上限</td><td>停止；保存当前稿；转人工或降级交付</td><td>当前稿、未决项、用量账</td><td>为润色花掉最后预算</td></tr><tr><td>轮次用尽</td><td>达到最大轮数仍未通过</td><td>转人工；标为 <code>needs_human</code></td><td>缺口清单、审稿/核查摘要、建议补充的资料</td><td>无限循环；带病发布</td></tr><tr><td>资料缺失</td><td>任务要求的事实无来源可查，且不得猜测</td><td>标注开放问题；轮次用尽后转人工</td><td>缺失字段、影响的结论、需要谁补</td><td>编造数字或悄悄省略</td></tr></tbody></table></div><p>一个容易忽略的停止条件是**“任务要求是否被满足”<strong>。Demo 的场景 B 里，作者第 2 轮把所有 claims 都改成了可核对的内容，事实核查全过；但任务的必需维度“三款质保年限对比”只覆盖了一款，审稿仍给 blocking，主编因此不通过。若门禁只看“有没有编造”，系统会接受一份漏掉关键维度的简报；若只要求“审稿满意”，审稿可能被作者的“已注明资料缺失”说服而放行。正确做法是把</strong>任务要求的维度**作为审稿的 checklist 输入，缺失即 blocking，并由主编按 blocking 判定；缺失来源时转人工补资料，而不是删掉要求。</p><h2 id="可运行-demo-两轮通过-vs-资料缺失转人工" tabindex="-1">可运行 Demo：两轮通过 vs 资料缺失转人工 <a class="header-anchor" href="#可运行-demo-两轮通过-vs-资料缺失转人工" aria-label="Permalink to &quot;可运行 Demo：两轮通过 vs 资料缺失转人工&quot;">​</a></h2><p>下面的 Demo 用纯 Python 标准库实现整条流水线，不调用真实模型：作者与审稿是确定性替身（作者第 1 轮故意埋错、第 2 轮按反馈修正；审稿按 checklist 产出结构化意见），<strong>事实核查与主编门禁是真正的确定性代码</strong>——核查逐字比对来源原文，门禁只数未过核查与 blocking。这样设计是为了把“哪些判断必须由代码做”演示清楚：换成真实模型时，只需替换 <code>author_write</code> 与 <code>reviewer_check</code> 两个函数，核查、门禁、预算、轮次与升级逻辑保持不变。场景 A 来源齐全：三款夹具的精度、采样率、单价、交期都在来源里；场景 B 增加“质保年限”要求，但只有 Aster-100 有质保数据。所有产品、参数、金额与来源文档都是构造数据。</p><p>运行方式：保存为 <code>review_pipeline.py</code>，执行 <code>python review_pipeline.py</code>。</p><pre><code>&quot;&quot;&quot;多 Agent 审校流水线 Demo：作者 → 事实核查 → 审稿 → 确定性主编门禁（离线角色替身）。

纯标准库；所有产品、参数、价格、来源文档均为构造数据。
真实系统中把 author_write / reviewer_check 换成模型调用即可；verify 与 editor_gate 保持确定性。
运行：python review_pipeline.py
&quot;&quot;&quot;
from __future__ import annotations

from collections import Counter
from dataclasses import dataclass, field

SOURCES = {
    &quot;SRC-A&quot;: &quot;Aster-100 电池测试夹具：量程 0–5 A；电流精度 ±0.05% FS；采样率 10 kHz；单价 12,800 元；交期 4 周；质保 2 年。&quot;,
    &quot;SRC-B&quot;: &quot;Birch-200 电池测试夹具：量程 0–20 A；电流精度 ±0.1% FS；采样率 20 kHz；单价 18,500 元；交期 6 周。&quot;,
    &quot;SRC-C&quot;: &quot;Cedar-300 温控夹具：量程 0–10 A；电流精度 ±0.02% FS；采样率 5 kHz；单价 21,000 元；交期 8 周。&quot;,
}
TASKS = {
    &quot;easy&quot;: &quot;写一份内部选型简报：比较三款夹具的电流精度、采样率、单价与交期，并给出采购建议。数字必须有来源。&quot;,
    &quot;hard&quot;: &quot;写一份内部选型简报：比较三款夹具的电流精度、采样率、单价、交期与质保年限，并给出采购建议。数字必须有来源。&quot;,
}
MAX_ROUNDS = 2
TOKEN_BUDGET = 8000
ROLE_TOKENS = {&quot;author&quot;: 900, &quot;verifier&quot;: 180, &quot;reviewer&quot;: 320}


def claim(cid, text, source, quote, value):
    return {&quot;id&quot;: cid, &quot;text&quot;: text, &quot;source&quot;: source, &quot;quote&quot;: quote, &quot;value&quot;: value}


def author_write(scenario: str, round_no: int, feedback: list[str] | None = None) -&gt; dict:
    &quot;&quot;&quot;确定性 mock 作者：第 1 轮故意带错，第 2 轮按反馈修正；真实系统替换为模型 + 工具调用。&quot;&quot;&quot;
    if scenario == &quot;easy&quot;:
        if round_no == 1:
            return {
                &quot;claims&quot;: [
                    claim(&quot;C1&quot;, &quot;Aster-100 的电流精度为 ±0.05% FS&quot;, &quot;SRC-A&quot;, &quot;电流精度 ±0.05% FS&quot;, &quot;±0.05% FS&quot;),
                    claim(&quot;C2&quot;, &quot;Birch-200 的采样率为 20 kHz&quot;, &quot;SRC-B&quot;, &quot;采样率 20 kHz&quot;, &quot;20 kHz&quot;),
                    claim(&quot;C3&quot;, &quot;Birch-200 的电流精度为 ±0.05% FS&quot;, &quot;SRC-B&quot;, &quot;电流精度 ±0.05% FS&quot;, &quot;±0.05% FS&quot;),
                    claim(&quot;C4&quot;, &quot;Cedar-300 的交期为 6 周&quot;, &quot;SRC-C&quot;, &quot;交期 6 周&quot;, &quot;6 周&quot;),
                ],
                &quot;recommendation&quot;: &quot;&quot;, &quot;open_questions&quot;: [],
            }
        return {
            &quot;claims&quot;: [
                claim(&quot;C1&quot;, &quot;Aster-100 的电流精度为 ±0.05% FS&quot;, &quot;SRC-A&quot;, &quot;电流精度 ±0.05% FS&quot;, &quot;±0.05% FS&quot;),
                claim(&quot;C2&quot;, &quot;Birch-200 的采样率为 20 kHz&quot;, &quot;SRC-B&quot;, &quot;采样率 20 kHz&quot;, &quot;20 kHz&quot;),
                claim(&quot;C3&quot;, &quot;Birch-200 的电流精度为 ±0.1% FS&quot;, &quot;SRC-B&quot;, &quot;电流精度 ±0.1% FS&quot;, &quot;±0.1% FS&quot;),
                claim(&quot;C4&quot;, &quot;Cedar-300 的交期为 8 周&quot;, &quot;SRC-C&quot;, &quot;交期 8 周&quot;, &quot;8 周&quot;),
            ],
            &quot;recommendation&quot;: &quot;综合精度、交期与预算，建议优先采购 Aster-100（±0.05% FS、4 周、12,800 元）；需 20 kHz 采样与更大量程时可选 Birch-200；Cedar-300 精度最高但交期 8 周、单价 21,000 元，需项目进度允许。[C1][C2][C4]&quot;,
            &quot;open_questions&quot;: [],
        }
    if round_no == 1:  # hard：资料缺少 Birch/Cedar 的质保数据，作者首轮编造了“均为 2 年”
        return {
            &quot;claims&quot;: [
                claim(&quot;C1&quot;, &quot;Aster-100 的电流精度为 ±0.05% FS&quot;, &quot;SRC-A&quot;, &quot;电流精度 ±0.05% FS&quot;, &quot;±0.05% FS&quot;),
                claim(&quot;C2&quot;, &quot;Aster-100 的质保为 2 年&quot;, &quot;SRC-A&quot;, &quot;质保 2 年&quot;, &quot;2 年&quot;),
                claim(&quot;C3&quot;, &quot;Birch-200 的质保为 2 年&quot;, &quot;SRC-B&quot;, &quot;质保 2 年&quot;, &quot;2 年&quot;),
                claim(&quot;C4&quot;, &quot;Cedar-300 的质保为 2 年&quot;, &quot;SRC-C&quot;, &quot;质保 2 年&quot;, &quot;2 年&quot;),
            ],
            &quot;recommendation&quot;: &quot;三款均为 2 年质保，建议优先采购 Aster-100。[C1][C2][C3][C4]&quot;,
            &quot;open_questions&quot;: [],
        }
    return {  # 第 2 轮：无法从来源证实的说法被删掉，改为显式缺口，不猜
        &quot;claims&quot;: [
            claim(&quot;C1&quot;, &quot;Aster-100 的电流精度为 ±0.05% FS&quot;, &quot;SRC-A&quot;, &quot;电流精度 ±0.05% FS&quot;, &quot;±0.05% FS&quot;),
            claim(&quot;C2&quot;, &quot;Aster-100 的质保为 2 年&quot;, &quot;SRC-A&quot;, &quot;质保 2 年&quot;, &quot;2 年&quot;),
        ],
        &quot;recommendation&quot;: &quot;在现有来源允许的范围内，仅 Aster-100 的精度与质保信息完整；Birch-200 与 Cedar-300 的质保年限尚未提供，暂不建议据此做最终采购决定。[C1][C2]&quot;,
        &quot;open_questions&quot;: [&quot;Birch-200 与 Cedar-300 的质保年限在现有来源中缺失&quot;],
    }


def verify(claims: list[dict], sources: dict[str, str]) -&gt; list[dict]:
    &quot;&quot;&quot;确定性事实核查：来源存在、引文逐字在原文中、被引数值在引文中。&quot;&quot;&quot;
    results = []
    for c in claims:
        src = sources.get(c[&quot;source&quot;])
        if src is None:
            status, reason = &quot;unsupported&quot;, &quot;unknown_source&quot;
        elif c[&quot;quote&quot;] not in src:
            status, reason = &quot;contradicted&quot;, &quot;quote_not_in_source&quot;
        elif c[&quot;value&quot;] not in c[&quot;quote&quot;]:
            status, reason = &quot;unsupported&quot;, &quot;value_not_in_quote&quot;
        else:
            status, reason = &quot;supported&quot;, &quot;ok&quot;
        results.append({**c, &quot;status&quot;: status, &quot;reason&quot;: reason})
    return results


def reviewer_check(draft: dict, verification: list[dict], scenario: str, round_no: int) -&gt; dict:
    &quot;&quot;&quot;确定性 mock 审稿：结构、清晰度与是否回应任务要求；真实系统可换成模型 + checklist。&quot;&quot;&quot;
    findings: list[dict] = []
    bad = [v[&quot;id&quot;] for v in verification if v[&quot;status&quot;] != &quot;supported&quot;]
    if scenario == &quot;easy&quot;:
        if round_no == 1:
            if not draft[&quot;recommendation&quot;]:
                findings.append({&quot;id&quot;: &quot;R1&quot;, &quot;severity&quot;: &quot;blocking&quot;, &quot;issue&quot;: &quot;缺少明确的采购建议与适用条件&quot;})
            if bad:
                findings.append({&quot;id&quot;: &quot;R2&quot;, &quot;severity&quot;: &quot;blocking&quot;, &quot;issue&quot;: f&quot;{&#39;、&#39;.join(bad)} 的引用在来源原文中找不到对应数字，需修正或删除&quot;})
            findings.append({&quot;id&quot;: &quot;R3&quot;, &quot;severity&quot;: &quot;minor&quot;, &quot;issue&quot;: &quot;建议补充三款夹具的量程，便于判断适用场景&quot;})
        else:
            findings.append({&quot;id&quot;: &quot;R4&quot;, &quot;severity&quot;: &quot;minor&quot;, &quot;issue&quot;: &quot;量程仍未补充（非阻塞，可下轮迭代）&quot;})
        return {&quot;findings&quot;: findings, &quot;reviewer_ok&quot;: not any(f[&quot;severity&quot;] == &quot;blocking&quot; for f in findings)}
    if round_no == 1:
        if bad:
            findings.append({&quot;id&quot;: &quot;R1&quot;, &quot;severity&quot;: &quot;blocking&quot;, &quot;issue&quot;: f&quot;{&#39;、&#39;.join(bad)} 的质保说法在来源中找不到依据，必须修正或删除&quot;})
        findings.append({&quot;id&quot;: &quot;R2&quot;, &quot;severity&quot;: &quot;blocking&quot;, &quot;issue&quot;: &quot;任务要求比较三款质保年限；Birch-200 与 Cedar-300 没有来源数据，不能给出‘均为 2 年’的结论&quot;})
    else:
        if draft[&quot;open_questions&quot;]:
            findings.append({&quot;id&quot;: &quot;R3&quot;, &quot;severity&quot;: &quot;blocking&quot;, &quot;issue&quot;: &quot;任务要求的质保对比仍缺 Birch-200 与 Cedar-300 的资料；不得用省略或猜测代替，需人工补充来源&quot;})
    return {&quot;findings&quot;: findings, &quot;reviewer_ok&quot;: not any(f[&quot;severity&quot;] == &quot;blocking&quot; for f in findings)}


def editor_gate(verification: list[dict], review: dict) -&gt; tuple[bool, list[str], list[str]]:
    &quot;&quot;&quot;确定性主编门禁：事实核查全过 + 审稿无阻塞项；只认结构化结果，不看文采。&quot;&quot;&quot;
    unsupported = [v[&quot;id&quot;] for v in verification if v[&quot;status&quot;] != &quot;supported&quot;]
    blocking = [f[&quot;id&quot;] + &quot;:&quot; + f[&quot;issue&quot;] for f in review[&quot;findings&quot;] if f[&quot;severity&quot;] == &quot;blocking&quot;]
    return (not unsupported and not blocking), unsupported, blocking


@dataclass
class Run:
    scenario: str
    status: str = &quot;running&quot;
    round_no: int = 0
    usage: Counter = field(default_factory=Counter)
    rounds: list[dict] = field(default_factory=list)
    final_draft: dict | None = None
    history: list[str] = field(default_factory=list)


def run_pipeline(scenario: str) -&gt; Run:
    run = Run(scenario=scenario)
    feedback: list[str] = []
    for round_no in range(1, MAX_ROUNDS + 1):
        run.round_no = round_no
        draft = author_write(scenario, round_no, feedback)
        run.usage[&quot;author&quot;] += ROLE_TOKENS[&quot;author&quot;]
        verification = verify(draft[&quot;claims&quot;], SOURCES)
        run.usage[&quot;verifier&quot;] += ROLE_TOKENS[&quot;verifier&quot;]
        review = reviewer_check(draft, verification, scenario, round_no)
        run.usage[&quot;reviewer&quot;] += ROLE_TOKENS[&quot;reviewer&quot;]
        passed, unsupported, blocking = editor_gate(verification, review)
        supported = sum(1 for v in verification if v[&quot;status&quot;] == &quot;supported&quot;)
        run.rounds.append({&quot;round&quot;: round_no, &quot;draft&quot;: draft, &quot;verification&quot;: verification,
                           &quot;review&quot;: review, &quot;passed&quot;: passed, &quot;unsupported&quot;: unsupported, &quot;blocking&quot;: blocking})
        run.final_draft = draft
        run.history.append(f&quot;R{round_no}: supported={supported}/{len(verification)} blocking={len(blocking)} -&gt; {&#39;pass&#39; if passed else &#39;reject&#39;}&quot;)
        if passed:
            run.status = &quot;accepted&quot;
            break
        feedback = blocking + [f&quot;事实核查未过: {&#39;,&#39;.join(unsupported)}&quot;] if unsupported else blocking
        if sum(run.usage.values()) &gt; TOKEN_BUDGET:
            run.status = &quot;stopped_budget&quot;
            break
    if run.status == &quot;running&quot;:
        run.status = &quot;needs_human&quot;
    return run


def render_brief(draft: dict) -&gt; str:
    lines = [&quot;【内部选型简报 · 已通过来源验证】&quot;, &quot;建议：&quot; + draft[&quot;recommendation&quot;], &quot;要点：&quot;]
    for c in draft[&quot;claims&quot;]:
        lines.append(f&quot;- [{c[&#39;id&#39;]}] {c[&#39;text&#39;]}（来源 {c[&#39;source&#39;]}）&quot;)
    return &quot;\\n&quot;.join(lines)


def main() -&gt; None:
    for scenario, title in ((&quot;easy&quot;, &quot;场景 A：三款夹具选型（来源齐全）&quot;), (&quot;hard&quot;, &quot;场景 B：增加质保对比（部分来源缺失）&quot;)):
        run = run_pipeline(scenario)
        print(f&quot;== {title} ==&quot;)
        print(&quot;task:&quot;, TASKS[scenario])
        for rec in run.rounds:
            ver = &quot;, &quot;.join(f&quot;{v[&#39;id&#39;]}={v[&#39;status&#39;]}({v[&#39;reason&#39;]})&quot; for v in rec[&quot;verification&quot;])
            print(f&quot;round {rec[&#39;round&#39;]}: verify[{ver}]&quot;)
            for f in rec[&quot;review&quot;][&quot;findings&quot;]:
                print(f&quot;         review[{f[&#39;severity&#39;]}] {f[&#39;id&#39;]}: {f[&#39;issue&#39;]}&quot;)
            print(f&quot;         gate: {&#39;ACCEPT&#39; if rec[&#39;passed&#39;] else &#39;REJECT&#39;} (unsupported={rec[&#39;unsupported&#39;]}, blocking={len(rec[&#39;blocking&#39;])})&quot;)
        tokens = dict(run.usage)
        print(f&quot;final: status={run.status} rounds={run.round_no} tokens={tokens} total={sum(run.usage.values())}/{TOKEN_BUDGET}&quot;)
        if run.status == &quot;accepted&quot;:
            print(render_brief(run.final_draft))
        else:
            open_items = run.final_draft[&quot;open_questions&quot;] if run.final_draft else []
            print(&quot;escalation: &quot; + str({&quot;reason&quot;: &quot;unresolved_blocking_findings&quot;, &quot;rounds_used&quot;: run.round_no,
                                         &quot;open_items&quot;: open_items,
                                         &quot;request&quot;: &quot;请补充 Birch-200 与 Cedar-300 的质保来源后重跑；不要由模型猜测&quot;}))
        print()


if __name__ == &quot;__main__&quot;:
    main()</code></pre><p>实际运行输出（Python 3.12，本机一次运行）：</p><pre><code>== 场景 A：三款夹具选型（来源齐全） ==
task: 写一份内部选型简报：比较三款夹具的电流精度、采样率、单价与交期，并给出采购建议。数字必须有来源。
round 1: verify[C1=supported(ok), C2=supported(ok), C3=contradicted(quote_not_in_source), C4=contradicted(quote_not_in_source)]
         review[blocking] R1: 缺少明确的采购建议与适用条件
         review[blocking] R2: C3、C4 的引用在来源原文中找不到对应数字，需修正或删除
         review[minor] R3: 建议补充三款夹具的量程，便于判断适用场景
         gate: REJECT (unsupported=[&#39;C3&#39;, &#39;C4&#39;], blocking=2)
round 2: verify[C1=supported(ok), C2=supported(ok), C3=supported(ok), C4=supported(ok)]
         review[minor] R4: 量程仍未补充（非阻塞，可下轮迭代）
         gate: ACCEPT (unsupported=[], blocking=0)
final: status=accepted rounds=2 tokens={&#39;author&#39;: 1800, &#39;verifier&#39;: 360, &#39;reviewer&#39;: 640} total=2800/8000
【内部选型简报 · 已通过来源验证】
建议：综合精度、交期与预算，建议优先采购 Aster-100（±0.05% FS、4 周、12,800 元）；需 20 kHz 采样与更大量程时可选 Birch-200；Cedar-300 精度最高但交期 8 周、单价 21,000 元，需项目进度允许。[C1][C2][C4]
要点：
- [C1] Aster-100 的电流精度为 ±0.05% FS（来源 SRC-A）
- [C2] Birch-200 的采样率为 20 kHz（来源 SRC-B）
- [C3] Birch-200 的电流精度为 ±0.1% FS（来源 SRC-B）
- [C4] Cedar-300 的交期为 8 周（来源 SRC-C）

== 场景 B：增加质保对比（部分来源缺失） ==
task: 写一份内部选型简报：比较三款夹具的电流精度、采样率、单价、交期与质保年限，并给出采购建议。数字必须有来源。
round 1: verify[C1=supported(ok), C2=supported(ok), C3=contradicted(quote_not_in_source), C4=contradicted(quote_not_in_source)]
         review[blocking] R1: C3、C4 的质保说法在来源中找不到依据，必须修正或删除
         review[blocking] R2: 任务要求比较三款质保年限；Birch-200 与 Cedar-300 没有来源数据，不能给出‘均为 2 年’的结论
         gate: REJECT (unsupported=[&#39;C3&#39;, &#39;C4&#39;], blocking=2)
round 2: verify[C1=supported(ok), C2=supported(ok)]
         review[blocking] R3: 任务要求的质保对比仍缺 Birch-200 与 Cedar-300 的资料；不得用省略或猜测代替，需人工补充来源
         gate: REJECT (unsupported=[], blocking=1)
final: status=needs_human rounds=2 tokens={&#39;author&#39;: 1800, &#39;verifier&#39;: 360, &#39;reviewer&#39;: 640} total=2800/8000
escalation: {&#39;reason&#39;: &#39;unresolved_blocking_findings&#39;, &#39;rounds_used&#39;: 2, &#39;open_items&#39;: [&#39;Birch-200 与 Cedar-300 的质保年限在现有来源中缺失&#39;], &#39;request&#39;: &#39;请补充 Birch-200 与 Cedar-300 的质保来源后重跑；不要由模型猜测&#39;}</code></pre><p>逐段读。<strong>场景 A</strong> 第 1 轮：事实核查逐条比对后，C3（Birch-200 精度写成 ±0.05% FS，来源是 ±0.1% FS）与 C4（Cedar-300 交期写成 6 周，来源是 8 周）都被判为 <code>contradicted(quote_not_in_source)</code>；审稿同时发现“缺少明确采购建议”与“C3、C4 引用无依据”两个 blocking，外加一条“可补量程”的 minor；主编门禁因未过核查与 blocking 均非零而拒绝。第 2 轮作者改正 C3、C4 并补上建议，核查 4/4 通过，审稿只剩一条 minor，门禁接受；minor 不会阻塞交付，可以进入下一迭代，而不是为了“完美”再烧一轮。<strong>场景 B</strong> 第 1 轮：作者把三款都写成“质保 2 年”，其中 Birch-200 与 Cedar-300 在来源中根本没有质保信息，核查判 C3、C4 为 contradicted，审稿指出质保结论无来源；第 2 轮作者删掉了编造的 claim、改为标注开放问题，核查 2/2 通过，但审稿仍给出 blocking——“任务要求的质保对比缺两款资料，不得用省略或猜测代替”；两轮用尽，主编不通过，状态为 <code>needs_human</code>，升级包带出开放问题与“请补充 Birch-200 与 Cedar-300 的质保来源后重跑；不要由模型猜测”。两种场景各用了 2 轮、2,800/8,000 token，没有出现无限循环。</p><p>这个 Demo 的边界同样明确：作者与审稿是写死的确定性函数，不会产生真实模型那样的措辞变化与意外工具调用；词表与引文校验是精确字符串匹配，无法处理“同义改写但事实正确”或跨文档推导，真实系统需要在这类情况上让人工或更强的核查规则介入；token 是固定记账单位，不是真实计费；来源包只有三份短文档，没有检索环节；无进展检测、超时与并发 run 未实现。它的价值是把多 Agent 审校里真正决定成败的部分——结构化交接、确定性核查、门禁、预算与升级——跑成可观察的代码，读者可以改一个 claim 的 <code>quote</code> 或把 <code>MAX_ROUNDS</code> 调到 3，观察流程如何变化。</p><h2 id="失效反例-三个-agent-互相点赞-六轮还在原句上打转" tabindex="-1">失效反例：三个 Agent 互相点赞，六轮还在原句上打转 <a class="header-anchor" href="#失效反例-三个-agent-互相点赞-六轮还在原句上打转" aria-label="Permalink to &quot;失效反例：三个 Agent 互相点赞，六轮还在原句上打转&quot;">​</a></h2><p><strong>现象</strong>：某内容团队搭了一条“作者—审稿—核查”三角色流水线，三个角色都用同一模型、共享完整对话，靠提示词区分身份；主编由“审稿与核查都同意就通过”决定。上线第一周审一篇产品对比稿，六轮花了约 4.2 万 token、耗时 18 分钟，最后通过了；发布后法务指出其中一款产品的续航数字来自旧版手册、与最新参数不符。回看对话：核查 Agent 每轮都说“数字与上下文一致，未发现明显矛盾”；审稿 Agent 前两轮提了“结构清晰、论证充分”，后面开始说“建议补充案例”“可再精炼措辞”；作者每轮都改一点措辞、补一句过渡，那个错误数字一直留在原句里。更荒诞的是第 4 轮审稿曾写“续航数据建议核实”，但因为它被归在“建议”里、没有结构化严重度，作者改成了“已核实”，审稿下一轮便不再提。</p><p><strong>根因</strong>有五条：第一，<strong>没有可核对的来源与确定性核查</strong>：核查 Agent 只看到草稿与上下文，看不到原始手册全文，只能凭语义相似判断“看起来一致”；第二，<strong>角色共享同一上下文</strong>：作者、审稿、核查都知道彼此上一轮说了什么，核查被“作者已经改过一轮”影响，审稿被“整体不错”的基调带着走，趋同而非对抗；第三，<strong>审稿意见没有结构、严重度与稳定 ID</strong>：唯一的疑点被当成可选建议，作者一句“已核实”就消解了，没有真正修复；第四，<strong>门禁靠多数同意</strong>：审稿与核查都说“可以”，主编就放行，而不是“所有 claim 可核对”；第五，<strong>没有无进展与预算终止</strong>：每轮都能改措辞，于是永远有“进展”，预算耗尽前没人叫停。换成同一模型扮演三角色，问题更明显：它们在“配合完成任务”上高度一致，很难持续对抗。</p><p><strong>验证</strong>：用同一来源包与草稿做对照实验。旧流水线重放时，把错误数字保留，只改周围措辞：核查仍输出“未发现明显矛盾”，审稿在第三轮后不再提，最终通过；把审稿的“建议核实”改成 blocking 结论后，作者下一轮仍无法提供来源，但核查继续放行，说明核查没有真正的来源依据。新流水线（确定性逐字校验 + 结构化意见 + 门禁）在同一输入下于第 1 轮即判 C 为 contradicted，并因 <code>quote_not_in_source</code> 阻塞；修正后通过，错误数字无法进入定稿。再构造“来源缺质保数据”的输入，观察新流水线在第 2 轮给出 <code>needs_human</code> 与缺口清单，而不是让作者继续编或让审稿放行。最后核对成本：旧流水线六轮约 4.2 万 token 全部浪费在未修复原问题的轮次上；新流水线两轮约 2,800 记账单位即给出明确结论或升级。</p><p><strong>对策</strong>：第一，<strong>把核查做成确定性检查优先</strong>：引文逐字在原文、数值在引文、来源存在、版本匹配由代码判断；无法自动判断的再让人工或“带原文与引文的模型核查”，并保留原文定位。第二，<strong>给每个角色干净的输入</strong>：作者只拿任务与反馈、审稿拿草稿与核查结果、核查拿 claims 与来源原文；不要把所有角色塞进同一个对话，让它们互相看草稿的心理过程。第三，<strong>结构化意见与门禁</strong>：意见有 ID、严重度、位置；作者逐条回应；主编只认“未过核查为零 + blocking 为零 + 无开放问题”，不做多数投票，也不被“已核实”三个字说服。第四，<strong>加无进展与预算终止</strong>：同一 blocking 连续两轮仍在就停；token/时长上限到了就保存并升级；升级包说明缺什么资料、找谁补。第五，<strong>把该失效变成回归</strong>：保留“旧手册数字”“缺质保资料”“审稿意见被一句话消解”三类样本，改动提示词、模型或核查规则都重跑；对外发布稿保留人工终审与抽样复核。</p><div class="callout warn"><div class="callout-title">三个让多 Agent 审校变成“成本放大器”的做法</div><ul><li><strong>让所有角色共享同一段对话</strong>：它们会互相迁就、重复彼此的说法；角色分离的关键是输入隔离与职责分离，不是把提示词换个开头。</li><li><strong>用“多数同意”当门禁</strong>：几个同源模型的一致意见不是证据；门禁应基于可校验事实与预先定义的阻塞条件。</li><li><strong>没有轮次、预算与无进展规则</strong>：模型永远能再改一版；终止条件要由代码掌握，用尽即转人工并说明缺口。</li></ul></div><h2 id="设计与上线检查清单" tabindex="-1">设计与上线检查清单 <a class="header-anchor" href="#设计与上线检查清单" aria-label="Permalink to &quot;设计与上线检查清单&quot;">​</a></h2><ol class="steps"><li><strong>确认值得多 Agent</strong>：错误代价高、有可核对来源、内容可拆成 claim；否则先用单 Agent 或确定性模板。</li><li><strong>定义角色与权限</strong>：作者、核查、审稿、主编各自读什么、写什么、不能做什么；共享状态为唯一真相，每次迁移带版本与条件更新。</li><li><strong>结构化交接</strong>：claim 带 ID、来源、逐字引文与数值；审稿意见带 ID、严重度、位置；作者按 ID 回应；交接不靠自然语言长文。</li><li><strong>核查确定性优先</strong>：逐字比对、数值比对、来源存在与版本检查由代码做；模型只做辅助；将“同义改写”等边界交给人工。</li><li><strong>审稿有 checklist</strong>：把任务必需维度（对比项、必需数据、读者、格式）变成可勾选条目；缺失即 blocking，不当作可选建议。</li><li><strong>门禁不投票</strong>：主编按“未过核查为零 + blocking 为零 + 无开放问题”判定；主编不评价文采，也不因作者声称“已核实”而放行。</li><li><strong>停止条件齐全</strong>：接受、打回、无进展、预算耗尽、轮次用尽、资料缺失各有去向；最大轮数建议 2–3；同一 blocking 两轮不变即停。</li><li><strong>预算拆到角色</strong>：调用前检查剩余预算；保证核查与门禁有预算跑完；记录每轮用量与浪费轮次，按真实 token 计费。</li><li><strong>升级包可行动</strong>：包含终稿或当前稿、未决项、已尝试修改、缺失资料清单、需要谁补什么；人工确认后从对应轮次恢复。</li><li><strong>版本与来源绑定</strong>：草稿、核查结果与来源包版本一一对应；来源更新后旧结论失效；定稿保留 claim—来源映射，便于复核与撤回。</li><li><strong>人工终审与抽检</strong>：对外发布稿保留人工终审；定期抽检自动通过的稿件，重点看“来源过时、语义改写、缺失维度”三类自动核查盲区。</li><li><strong>回归与失效样本</strong>：保留“旧数字被上下文掩盖”“缺资料仍编造”“审稿意见被一句话消解”等样本；模型、提示词或核查规则变更后重跑。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>以下资料用于说明单 Agent 与多 Agent 的取舍、生成—核查模式、事实性验证与门禁设计；具体模型能力、计费与 API 以官方文档为准（截至 2026-12）。</p><ul><li><strong>B</strong> Anthropic，<em>Building effective agents</em>（2024-12 发布，2026-12 查阅）：区分 workflow 与 Agent，并给出 evaluator-optimizer 等可组合模式；本页的“作者—审稿—主编”顺序编排与“先简单后复杂”的取舍参考其工程建议，不引用具体模型或价格。</li><li><strong>B</strong> Anthropic，<em>How we built our multi-agent research system</em>（工程博客，2025，2026-12 查阅）：多 Agent 编排、上下文与 token 开销的工程复盘；文中“多 Agent 系统 token 消耗约为普通对话 15 倍”为其自身系统口径，不是通用基准，本页仅作成本提示。</li><li><strong>B</strong> OpenAI，<em>A practical guide to building agents</em>（公开指南，2025）：单/多 Agent、工具与 guardrails 的工程概览；用于对照审校流水线的门禁与人工升级设计，不是产品承诺。</li><li><strong>C</strong> Du, Y. et al.，<em>Improving Factuality and Reasoning in Language Models through Multiagent Debate</em>（2023）：多 Agent 辩论提升事实性与推理的研究；本页不采用“多数辩论”作为门禁，正是基于其适用条件与成本边界。</li><li><strong>C</strong> Dhuliawala, S. et al.，<em>Chain-of-Verification Reduces Hallucination in Large Language Models</em>（2023）：先生成、再规划核查问题、独立回答并修正的验证思路；本页的逐条 claim 核查与“核查不共享作者草稿本”受其启发。</li><li><strong>C</strong> Shinn, N. et al.，<em>Reflexion: Language Agents with Verbal Reinforcement Learning</em>（2023）：口头反思与再尝试的 Agent 模式；用于对照“审稿反馈驱动修订”的收益与停止条件风险。</li><li><strong>C</strong> OWASP GenAI Security Project，<em>OWASP Top 10 for LLM Applications 2025</em>（LLM01 提示注入、LLM06 过度代理等）与 NIST，<em>AI Risk Management Framework (AI RMF 1.0)</em>（AI 100-1，2023）、<em>Generative AI Profile</em>（NIST AI 600-1，2024）：来源文档或草稿含指令性内容、工具可执行外部动作时的风险参考，以及测量、人工监督与持续改进的自愿性框架；用于审校系统的隔离、最小权限与升级设计，不构成合规认证。</li><li><strong>D</strong> 本页的 Aster-100、Birch-200、Cedar-300 三款产品、参数、价格、质保信息、来源包、审稿意见、轮数（2 轮）、token 记账（每轮 1,400、上限 8,000）与 Demo 输出均为构造示例；不代表任何真实产品、基准或成本承诺。</li></ul><p><strong>边界声明</strong>：本页 Demo 是确定性的离线实现，不是可直接上线的审校系统；真实模型会产生措辞波动、错误引用与意外行为，需要真实的来源检索、引文定位、token 计量、超时、并发与人工终审。多 Agent 不保证事实正确，也不自动带来更好的内容；它只在职责分离、确定性核查、结构化门禁与明确停止条件同时成立时，才比单 Agent 更可控。对外发布、涉及数字与承诺、法律或安全问题，必须保留人工终审与来源复核；来源文档可能含过时信息或指令性文本，应视为不可信数据并按安全边界处理；发现已发布内容有误时，按撤回、更正与通知流程处理，而不是只重跑一次流水线。</p>`,36)])])}const p=o(r,[["render",i]]);export{g as __pageData,p as default};
