import{_ as o,o as e,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"Agent 架构模式：从工作流到自治循环","description":"以控制权与状态位置为坐标，比较固定工作流、路由、并行、编排者-工作者、单 Agent 循环、反思验证与多 Agent，给出选型矩阵、成本算例、混合代码骨架与退回工作流的判据。","frontmatter":{"title":"Agent 架构模式：从工作流到自治循环","description":"以控制权与状态位置为坐标，比较固定工作流、路由、并行、编排者-工作者、单 Agent 循环、反思验证与多 Agent，给出选型矩阵、成本算例、混合代码骨架与退回工作流的判据。","outline":[2,3]},"headers":[],"relativePath":"agent/01-foundations/03-architecture-patterns.md","filePath":"agent/01-foundations/03-architecture-patterns.md","lastUpdated":1798074850000}'),u={name:"agent/01-foundations/03-architecture-patterns.md"};function d(r,t,s,q,i,l){return e(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">Agent · 01 Agent 基础 · 架构模式</div><h1>Agent 架构模式：从工作流到自治循环</h1><p class="doc-lead"> 同样是“让模型帮忙处理工单”，可以是三步固定的提示链，可以是一个带工具的单 Agent 循环，也可以是主管加三个专家的多 Agent 团队。它们的差别不在“先进程度”，而在三件事：谁决定下一步、状态存在哪里、失败与成本由谁兜底。选错架构，往往不是效果差一点，而是把本可确定执行的流程变成了不可预测的支出。本页沿“工作流—单 Agent—反思—多 Agent”的谱系逐层拆解，给出选择矩阵、混合形态的代码骨架、1000 张工单的完整成本算例，以及何时应当果断退回确定性工作流。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-FND-03</span><span class="chip">维度：01 · Agent 基础</span><span class="chip tone-brand">对象：workflow / 单 Agent / 多 Agent / 混合编排</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-23</span></div></header><h2 id="一、两个坐标-控制权在哪-状态在哪" tabindex="-1">一、两个坐标：控制权在哪，状态在哪 <a class="header-anchor" href="#一、两个坐标-控制权在哪-状态在哪" aria-label="Permalink to &quot;一、两个坐标：控制权在哪，状态在哪&quot;">​</a></h2><p> 讨论架构时，最容易陷入“Agent 更智能、工作流更死板”的二分法。更有效的做法是画出两个坐标。横轴是<strong>控制权</strong>：下一步做什么，是由代码里的分支决定，还是由模型根据当前观察选择；纵轴是<strong>状态位置</strong>：任务进度、预算、待办与中间产物，是放在编排引擎的显式变量里，还是放在模型上下文里，抑或落在共享数据库或文件系统中。任何真实系统都可以在这两个坐标上找到位置。 </p><p> 把控制权交给模型，换来的是对长尾与未知分支的适应性：需求评审时列不完的情况，模型可以在运行时决定先查哪张表、再问谁、要不要重试。代价是路径、成本与失败模式都不再由代码完全决定。把控制权留在代码里，换来的是确定性、可审计与容易测试；代价是分支写不全时需要人接管，或者频繁改代码。两者不是道德选择，而是<strong>把任务中的哪一部分不确定性，放到系统的哪一层</strong>。 </p><div class="callout key"><div class="callout-title">架构选型先问三句：路径能枚举吗？状态跨进程吗？错了谁兜底？</div><p>路径能枚举、且每一步都稳定，就用固定工作流；只有“下一步查什么取决于刚拿到的结果”且分支多到写不完时，才值得把控制权交给模型循环。状态需要跨请求、跨天保留，就必须外置并检查点化；错误代价高、不可逆，就必须在关键节点保留人工审批或规则校验。答案不同，架构就不同。</p></div><p> 后文会反复引用三个判断量：<strong>例外率</strong>（有多大比例的任务走不进预设路径）、<strong>单任务价值</strong>（值不值得为它多花模型调用与延迟）、<strong>错误代价</strong>（错了能不能撤回、由谁承担）。这三者共同决定架构，而不是模型榜单。定义层面的“控制权归属”见 <a href="/agent/01-foundations/01-what-is-an-agent.html">Agent 是什么：定义、边界与能力环</a>，本节直接进入架构比较。 </p><h2 id="二、谱系总览-从固定工作流到多-agent" tabindex="-1">二、谱系总览：从固定工作流到多 Agent <a class="header-anchor" href="#二、谱系总览-从固定工作流到多-agent" aria-label="Permalink to &quot;二、谱系总览：从固定工作流到多 Agent&quot;">​</a></h2><p> 把所有形态按控制权从“完全在代码”到“高度分散在多个模型”排开，可以得到一条谱系。谱系左端是提示链与规则工作流：模型只负责某些节点里的理解或生成，流程怎么走由代码决定。中间是编排者—工作者与单 Agent 工具循环：模型开始决定拆哪些子任务、下一步调哪个工具。右端是反思循环、主管型多 Agent 与群聊辩论：多个模型实例各自决策，再通过消息或共享状态协作。 </p><pre><code>控制权：代码决定 ◄──────────────────────────────────────────────► 模型决定

  固定工作流        路由 / 并行        编排者—工作者        单 Agent 工具循环        反思 / 评估者-优化者        多 Agent（主管 / 群聊）
  Prompt chain      Routing            Orchestrator-       ReAct / Plan-Execute     Reflection / Verifier       Supervisor / Handoff /
  + 规则节点         + 多分支            Workers（模型拆分）   + 预算与终止条件          + 外部检验信号              Debate / Hierarchical
  ─────────────     ─────────────      ─────────────        ─────────────            ─────────────              ─────────────
  确定性最高          按类分流            动态拆解              动态选工具                在循环内自我修正            多实例协作
  成本最可预测        分支可测            拆分质量依赖模型       适应性最强                正确性依赖验证信号          成本与协调复杂度最高

  状态：流程变量 / 图状态 ──► 编排层状态 ──► Agent 轨迹（上下文 + 外置 todo/检查点）──► 共享存储或消息摘要
  共同点：都要有边界（权限、预算、超时、审批、kill switch）；越往右，边界与可观测越重要</code></pre><p> 这张谱系不是“升级路线”。大多数生产系统的最优解在左半部分或中间：把高频、确定、可枚举的路径固化，把少量例外交给有界循环。表 1 把常见形态放在同一张表里比较，后面几节再逐类展开。 </p><div class="table-wrap"><table class="data"><caption>表 1：Agent 架构谱系对照（条件：以工具调用与任务执行为主的系统；成本可预测性按“每任务模型调用次数的方差”理解）</caption><thead><tr><th>形态</th><th>控制权归属</th><th>状态位置</th><th>成本与延迟可预测性</th><th>主要失效模式</th><th>较适合的场景</th></tr></thead><tbody><tr><td>固定工作流（链式/路由/并行）</td><td>代码与图结构；模型只在节点内做理解或生成</td><td>流程变量、节点输出、检查点</td><td>高：调用次数固定、路径可枚举</td><td>未覆盖分支卡死；分类错误把请求送进错分支</td><td>审批、对账、内容流水线、工单分拣</td></tr><tr><td>编排者—工作者（workflow 版）</td><td>代码固定“先拆、再并行、再汇总”的拓扑，拆分内容由模型决定</td><td>编排层保存子任务列表与各工作者输出</td><td>中：子任务数量可变但拓扑固定</td><td>拆分遗漏或重复；汇总丢失细节；子任务成本超预期</td><td>资料调研、多文件处理、批量核查</td></tr><tr><td>单 Agent 工具循环</td><td>模型根据观察动态选工具、决定继续或结束</td><td>上下文轨迹 + 外置 todo/检查点/记忆</td><td>低到中：调用次数取决于任务路径</td><td>死循环、重复调用、上下文膨胀、越权写入</td><td>排障、检索研究、编码修复、跨系统异常处理</td></tr><tr><td>计划—执行（Plan-Execute）</td><td>模型先产出显式计划，再按步执行，必要时重规划</td><td>计划是独立产物，可持久化、可审阅、可恢复</td><td>中：计划成本前置，执行步数可见</td><td>计划质量差且不重规划；环境变化后仍照旧计划执行</td><td>长任务、多步骤可分解但顺序不完全固定的任务</td></tr><tr><td>反思 / 评估者—优化者</td><td>生成者与评估者（同模型或不同模型）交替，循环到达标或上限</td><td>草稿版本、评分与问题清单、迭代计数</td><td>中：迭代次数有上限时可控</td><td>无新信息的自我肯定；来回振荡；评估者被表面格式迷惑</td><td>有明确验收标准（测试、schema、清单）的产物优化</td></tr><tr><td>主管型多 Agent</td><td>主管模型分派任务给专家，专家各自调用工具并回报</td><td>主管维护任务与摘要；专家有隔离上下文，共享存储需显式设计</td><td>低：模型调用次数与交接轮数难预估</td><td>重复劳动、信息在交接中丢失、成本成倍、责任边界模糊</td><td>子任务需要不同工具/权限/上下文隔离，且可并行</td></tr><tr><td>群聊 / 辩论 / 层级多 Agent</td><td>多个 Agent 自主发言、质疑与投票，或按层级上报</td><td>共享消息流或层级汇总，难以一致收敛</td><td>很低：轮数与 token 易失控</td><td>无法收敛、互相强化错误、成本爆炸、无法审计</td><td>开放探索、红队评审等低风险离线任务；慎用于生产写操作</td></tr></tbody></table></div><h2 id="三、工作流家族-五种确定性编排" tabindex="-1">三、工作流家族：五种确定性编排 <a class="header-anchor" href="#三、工作流家族-五种确定性编排" aria-label="Permalink to &quot;三、工作流家族：五种确定性编排&quot;">​</a></h2><p> 工作流（workflow）的本质是：<strong>把任务拆成预定义的步骤与分支，由代码决定走过哪些节点，模型只在节点内部处理需要语义能力的部分</strong>。OpenAI 的实践指南与 Anthropic 的《Building Effective Agents》都把工作流与 Agent 区分开：前者用预定义代码路径编排模型与工具，后者让模型自行决定流程与工具使用。下面五种是最常用、也最值得先尝试的形态。 </p><div class="table-wrap"><table class="data"><caption>表 2：五种常见工作流模式（条件：确定性编排为主；模型节点建议配结构化输出与校验）</caption><thead><tr><th>模式</th><th>机制</th><th>成立条件</th><th>失效边界</th><th>工程要点</th></tr></thead><tbody><tr><td>提示链（prompt chaining）</td><td>任务拆成固定顺序的子步骤，上一步输出经检验后作为下一步输入</td><td>子步骤顺序明确；每步可单独验收；中间有可检查的产物</td><td>某步错误沿链放大；步骤间强耦合时无法拆开</td><td>每步设 schema 与校验；保存中间产物；给整链设总预算</td></tr><tr><td>路由（routing）</td><td>先分类输入，再送进针对该类优化的专门分支或提示</td><td>类别边界相对清晰；不同类别确实需要不同处理</td><td>分类置信度低或出现新类别时错分；类别过多导致维护困难</td><td>低置信度转人工或进兜底分支；记录分类依据；定期复核混淆矩阵</td></tr><tr><td>并行化（parallelization）</td><td>分片并行处理独立子任务，或对同一任务多次采样后投票/汇总</td><td>子任务相互独立；或需要多视角降低单次判断方差</td><td>分片结果冲突；合并逻辑复杂；成本与并发按倍数增长</td><td>明确合并规则；设置部分失败时的降级；控制并发与限流</td></tr><tr><td>编排者—工作者（orchestrator-workers）</td><td>由模型动态决定拆出哪些子任务，工作者执行后由汇总节点合并</td><td>子任务数量与内容无法预先枚举，但拆分与汇合结构固定</td><td>拆分遗漏关键子任务；重复劳动；汇总时丢细节或产生幻觉</td><td>给拆分结果设 schema 与上限；子任务结果带引用；保留未采纳项</td></tr><tr><td>评估者—优化者（evaluator-optimizer）</td><td>生成者产出候选，评估者按明确标准给出问题清单，循环改进</td><td>存在清晰、可操作的验收标准；迭代能带来实质改进</td><td>标准模糊时自评失真；无新信息地反复改写；振荡不收敛</td><td>设最大迭代次数与改进阈值；评估依据要外部化（测试、清单、引用）</td></tr></tbody></table></div><p> 这五种模式可以组合。一个典型的内容审核流水线可以是：路由把投稿分成“常规/敏感/新主题”三类；常规走提示链做格式与事实检查；敏感类并行调用规则引擎与模型审核后汇总；新主题交给编排者—工作者拆成若干核查子任务；最后由评估者—优化者按检查清单改写。整个主干仍是确定性图：节点顺序、失败重试、人工兜底都可测试，只有局部节点的内容由模型生成。 </p><p> 工作流最大的优势是<strong>可测试</strong>：每个节点可以单独造样例验证，整条链路可以做回放与回归。最大的风险是<strong>分支爆炸与隐性耦合</strong>：为了覆盖长尾，分支越加越多，最后变成一个没人敢改的决策树；或者某个节点的输出悄悄变了格式，下游用容错解析“糊”过去，错误在几层之后才爆发。控制手段是给节点间契约加 schema 校验、给每条分支加可观测的标签、给每个节点留降级路径，并限定模型节点只做它擅长的事。节点的接口设计与编排框架选型，分别见 <a href="/agent/02-model-interface/02-tool-calling-structured-output.html">工具调用与结构化输出</a> 与 <a href="/agent/03-agent-runtime/06-orchestration-frameworks.html">自研还是框架：编排与 SDK 选型</a>。 </p><h2 id="四、单-agent-工具循环-把控制权交给模型" tabindex="-1">四、单 Agent 工具循环：把控制权交给模型 <a class="header-anchor" href="#四、单-agent-工具循环-把控制权交给模型" aria-label="Permalink to &quot;四、单 Agent 工具循环：把控制权交给模型&quot;">​</a></h2><p> 当任务路径无法预先枚举，就需要单 Agent 工具循环：模型接收目标、工具说明与历史观察，决定下一步调用哪个工具、传什么参数，拿到结果后再次决策，直到给出最终答复、请求人工或触及预算。它不是“更复杂的工作流”，而是控制权的一次转移——从“代码选择节点”变成“模型选择动作”。这一转移带来适应性，也带来三个必须由运行时兜底的问题：循环会不会停、工具会不会越权、状态会不会丢。 </p><p> 实现风格上有两条常见路线。<strong>ReAct 式</strong>（Reason + Act）：模型在每一步交替产出推理与动作，观察结果立刻回灌，下一步再据此调整；优点是反应灵活、实现简单，适合排障、检索、探索型任务；缺点是每步都要一次模型调用，历史迅速膨胀，且模型可能在局部打转。<strong>计划—执行式</strong>（Plan-and-Execute）：先让模型产出显式计划（步骤列表或 todo），执行器逐步执行，完成一步再检查是否要重规划；优点是计划可审阅、可持久化、可在中断后恢复，执行阶段可用更便宜的模型或确定性工具；缺点是计划可能一开始就错，环境变化后若不重规划会“按错计划勤奋执行”。实践里常用混合形态：先列 todo，再在每个 todo 内做小的 ReAct 循环，并在触发条件满足时重规划。 </p><pre><code>单 Agent 工具循环（带显式状态与预算的骨架，示意）：
  state = {
    goal, todo[], history[], budget{steps, tokens, cost, deadline},
    permissions{tools[], approvals[]}, checkpoint_id, status
  }
  if task is complex and policy allows: state.todo = plan(goal)      # 可选：先规划

  while state.status == &quot;running&quot;:
      if budget.exhausted():          state.status = &quot;stopped_budget&quot;;   break
      if deadline.passed():           state.status = &quot;timed_out&quot;;        break
      if loop_or_repeat_detected():   state.status = &quot;stuck&quot;;            break
      decision = model.decide(goal, todo, recent_observations, tool_specs)
      match decision.kind:
          &quot;tool&quot;:     check_permission(decision); result = execute(decision)
                      state.history.append(decision, result);
                      state.budget.charge(decision, result); save_checkpoint()
          &quot;replan&quot;:   state.todo = plan(goal, new_evidence); continue
          &quot;final&quot;:    state.status = &quot;done&quot;; state.answer = decision.text;  break
          &quot;escalate&quot;: state.status = &quot;needs_human&quot;; state.handoff = ...;     break

  终止条件缺一不可：正常完成、步数/调用上限、墙钟超时、连续失败上限、预算耗尽、人工取消</code></pre><p> 单 Agent 循环的工程重心不在“提示词多聪明”，而在边界与恢复：每一步的工具结果是否截断与脱敏、写操作是否幂等、循环是否检测到原地打转、上下文是否在变长后压缩、检查点是否能在进程重启后恢复。这些细节分别见 <a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环</a>、<a href="/agent/03-agent-runtime/03-state-memory.html">Agent 状态与记忆系统</a> 与 <a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">长任务、持久执行与人工审批</a>。何时从工作流升级到单 Agent：当“例外率”持续高于可维护的范围，且例外任务本身需要根据中间结果决定下一步时，用一个有界循环兜底通常比继续堆分支更划算。 </p><h2 id="五、反思、验证与多-agent-把额外调用算进账" tabindex="-1">五、反思、验证与多 Agent：把额外调用算进账 <a class="header-anchor" href="#五、反思、验证与多-agent-把额外调用算进账" aria-label="Permalink to &quot;五、反思、验证与多 Agent：把额外调用算进账&quot;">​</a></h2><p><strong>反思（reflection）</strong>指让模型检查自己的输出并改进：可以是同一模型自我批评，也可以是独立的批评者模型，或者评估者—优化者式循环。它什么时候有用？当“再看一遍”能引入<strong>新信息或新约束</strong>时：运行测试得到失败用例、用 schema 校验发现字段缺失、检索到原文后发现引用不一致、按检查清单逐项核对、换一个不同视角的模型指出漏洞。它什么时候只是烧 token？当同一模型在同一份上下文里反复表态、没有外部信号、评估标准本身含糊时——模型倾向于维护自己先前的说法，或为了显得“改进了”而做无关润色。操作上应把反思绑定到可验证信号：没有新证据就不进入下一轮；设最大迭代次数与“无改进即停”；把评估结果写成结构化问题清单而不是“再优化一下”。相关方法见 <a href="/agent/03-agent-runtime/04-planning-reflection.html">规划、反思与验证</a>。 </p><p><strong>多 Agent</strong>是谱系最右端的形态：多个具备独立提示、工具或权限的模型实例，通过主管分派、交接（handoff）、共享状态或群聊协作。它真正能带来收益的条件通常有三类：其一，<strong>上下文隔离</strong>——子任务会产生大量中间材料，放进单一上下文会挤爆或互相干扰，让子 Agent 各自在独立窗口里工作、只回传摘要更干净；其二，<strong>权限与工具隔离</strong>——研究 Agent 只读、编码 Agent 可写沙箱、发布 Agent 需要审批，用不同实例承载不同权限；其三，<strong>可并行的独立子任务</strong>——多个子任务互不依赖，并行能缩短墙钟时间。如果只是为了“让答案更好”，单 Agent 加一个验证器往往更便宜、更可调试。 </p><div class="table-wrap"><table class="data"><caption>表 3：多 Agent 常见拓扑（条件：按协作方式分类；成本均按模型调用与交接摘要的额外开销理解）</caption><thead><tr><th>拓扑</th><th>协作机制</th><th>状态与上下文</th><th>可能收益</th><th>主要风险</th><th>适用条件</th></tr></thead><tbody><tr><td>主管—专家（supervisor）</td><td>主管拆任务、分派给专家、汇总结果并决定下一步</td><td>主管持有全局摘要；专家各自隔离上下文</td><td>上下文隔离；专家提示与工具更聚焦；可并行</td><td>主管成为瓶颈与单点误判；交接丢信息；调用次数翻倍</td><td>任务可分成若干专业子问题，且子任务输出可压缩为摘要</td></tr><tr><td>交接（handoff）</td><td>当前 Agent 判断应由另一个 Agent 接手，转移会话控制权</td><td>交接时传递摘要与必要上下文；控制权单线转移</td><td>路由清晰；每段对话由最合适的角色处理</td><td>来回踢皮球；交接摘要失真；用户重复描述</td><td>客服分线、售前转售后等职责边界清晰的场景</td></tr><tr><td>层级（hierarchical）</td><td>多层主管逐级拆分与汇总</td><td>各层摘要逐级上传；下层细节不下传</td><td>可扩展到大任务；职责分层</td><td>层层摘要丢信息；延迟叠加；定位问题困难</td><td>超长任务、组织分工本身分层且可独立验收</td></tr><tr><td>流水线（pipeline of agents）</td><td>固定顺序的多个角色，每人负责一道工序并产出结构化产物</td><td>产物在阶段间传递，接近工作流</td><td>职责清楚；每段可单独评测；可替换某一角色模型</td><td>错误级联；阶段间契约不稳定</td><td>内容生产、审查与改写等可分阶段验收的任务</td></tr><tr><td>群聊 / 辩论（group chat / debate）</td><td>多个 Agent 自由发言、相互质疑或投票，由主持人收敛</td><td>共享消息流，轮数与长度难控</td><td>多视角暴露问题；适合红队与开放探索</td><td>不收敛、成本失控、相互强化错误、责任难追溯</td><td>离线评审、方案对比等低风险场景；不建议直接驱动生产写操作</td></tr></tbody></table></div><p> 多 Agent 的成本不是线性增加。单 Agent 每次调用把同一份系统提示与工具 schema 重发一遍；多 Agent 则为每个专家重复系统提示、各自积累历史，还要加上主管的分派、汇总与交接摘要。假设单 Agent 一次任务 6 次调用、累计输入 24,000 token；一个“主管 5 次调用 + 3 个专家各 3 次调用”的方案就是 14 次调用、累计输入约 24,000–36,000 token，输出也从约 700 token 涨到 2,000–3,000 token；如果主管还要多轮追问，调用次数与输入会继续攀升。更麻烦的是协调失败：一项针对多 Agent 系统失败模式的实证研究把它们归为规格与系统设计、Agent 间对齐、任务验证与终止等大类，说明“多请几个模型”并不自动带来更可靠的系统。除非上下文隔离或权限隔离是刚需，否则先尝试单 Agent 加验证器。 </p><h2 id="六、完整例子-1000-张工单-三种架构的账怎么算" tabindex="-1">六、完整例子：1000 张工单，三种架构的账怎么算 <a class="header-anchor" href="#六、完整例子-1000-张工单-三种架构的账怎么算" aria-label="Permalink to &quot;六、完整例子：1000 张工单，三种架构的账怎么算&quot;">​</a></h2><p> 下面把架构选择做成可复算的单位经济。假设某客服系统每天 1,000 张工单：700 张标准退款单（金额小、在售后期内、无争议），200 张政策咨询单（需要检索政策后答复），100 张异常单（超期、金额大或存在争议）。人工接管一张工单的完全成本按 6 元估算（含工时与分摊，仅为示意假设）。三种架构如下： </p><ul><li><strong>方案 A · 纯工作流</strong>：标准单走规则自动退款；政策单走“检索 + 生成”的两步工作流；异常单全部转人工，不调用模型。</li><li><strong>方案 B · 混合</strong>：700 张标准单与 200 张政策单同方案 A；100 张异常单先交给有界单 Agent（6 次模型调用、只读工具与建单工具，不能直接退款），能查清的自动处理，查不清的转人工。</li><li><strong>方案 C · 全量多 Agent</strong>：所有工单都进“主管 + 3 个专家”的流程，主管负责分派与汇总，专家负责订单查询、政策核查与方案撰写；平均每单主管 5 次调用、三个专家各 3 次调用。</li></ul><pre><code># runnable: python
# ticket_arch_cost.py —— 三种架构的日成本估算（全部为示意假设，不是报价）

PRICE = {&quot;compact&quot;: (0.5, 2.0), &quot;balanced&quot;: (2.0, 8.0)}   # (输入, 输出) 元/百万 token
HUMAN_COST = 6.0      # 元/张：人工接管一张工单的估算完全成本
DAILY = 1000

def call_cost(profile, tin, tout):
    pin, pout = PRICE[profile]
    return (tin * pin + tout * pout) / 1e6

# 单张标准单：1 次 compact 分类，输入 1000 / 输出 80
std = call_cost(&quot;compact&quot;, 1000, 80)
# 单张政策单：2 次 balanced 调用，每次输入 2500 / 输出 150
policy = 2 * call_cost(&quot;balanced&quot;, 2500, 150)
# 单张异常单交给有界 Agent：6 次 balanced 调用，合计输入 12000 / 输出 700
agent_exc = call_cost(&quot;balanced&quot;, 12000, 700)
# 单张全量多 Agent：主管 5 次（每次 1200/150）+ 3 个专家各 3 次（每次 2000/250）
multi = 5 * call_cost(&quot;balanced&quot;, 1200, 150) + 9 * call_cost(&quot;balanced&quot;, 2000, 250)

scenarios = {
    &quot;A 纯工作流&quot;:      {&quot;model&quot;: 700 * std + 200 * policy,              &quot;escalated&quot;: 120, &quot;calls&quot;: 700 + 400},
    &quot;B 混合&quot;:          {&quot;model&quot;: 700 * std + 200 * policy + 100 * agent_exc, &quot;escalated&quot;: 60, &quot;calls&quot;: 700 + 400 + 600},
    &quot;C 全量多 Agent&quot;:  {&quot;model&quot;: DAILY * multi,                          &quot;escalated&quot;: 70, &quot;calls&quot;: DAILY * 14},
}

for name, s in scenarios.items():
    human = s[&quot;escalated&quot;] * HUMAN_COST
    total = s[&quot;model&quot;] + human
    print(f&quot;{name}: 模型 {s[&#39;model&#39;]:.2f} + 人工 {human:.2f} = {total:.2f} 元/日; &quot;
          f&quot;模型调用 {s[&#39;calls&#39;]} 次&quot;)

# 预期输出：
# A 纯工作流: 模型 2.94 + 人工 720.00 = 722.94 元/日; 模型调用 1100 次
# B 混合: 模型 5.90 + 人工 360.00 = 365.90 元/日; 模型调用 1700 次
# C 全量多 Agent: 模型 72.00 + 人工 420.00 = 492.00 元/日; 模型调用 14000 次</code></pre><p> 表中的“升级人工”与“自动解决率”来自假设：方案 A 假设政策单自动解决 180/200，异常单 100 张全部转人工，因此 120 张人工；方案 B 假设异常单中 Agent 解决 60 张、40 张转人工，加上政策单的 20 张，共 60 张人工；方案 C 假设全流程自动解决 930/1000，70 张转人工。这些比例必须用试点数据替换，但算法可直接复用。 </p><div class="table-wrap"><table class="data"><caption>表 4：1000 张工单/日的三种架构日成本与延迟对比（条件：按本节假设的 token、单价、人工成本与自动解决率；数字仅作方法演示）</caption><thead><tr><th>方案</th><th>模型调用/日</th><th>模型费用（元/日）</th><th>转人工（张/日）</th><th>人工费用（元/日）</th><th>合计（元/日）</th><th>典型时效</th></tr></thead><tbody><tr><td>A 纯工作流</td><td>1,100</td><td>2.94</td><td>120</td><td>720.00</td><td>722.94</td><td>标准/政策单秒级；异常单转人工</td></tr><tr><td>B 混合（推荐形态）</td><td>1,700</td><td>5.90</td><td>60</td><td>360.00</td><td>365.90</td><td>标准/政策单秒级；例外单约 25–35 秒</td></tr><tr><td>C 全量多 Agent</td><td>14,000</td><td>72.00</td><td>70</td><td>420.00</td><td>492.00</td><td>全部工单约 15–40 秒</td></tr></tbody></table></div><p> 三个结论值得记住。第一，<strong>方案 B 用每天约 3 元的增量模型费，换回了约 360 元的人工成本</strong>（相对方案 A），这是混合架构最典型的收益结构：把模型花在例外上，而不是花在所有事情上。第二，<strong>方案 C 的模型调用是 B 的 8.2 倍、模型费用的 12.2 倍</strong>，但按本算例假设，C 的自动解决数为 930/1000，还略低于 B 的 940/1000（转人工 70 张也多于 B 的 60 张），合计成本反而更高，且所有工单都要等主管与专家协作；如果多 Agent 能把自动解决率显著提高、或异常单占比远高于本算例，结论才可能改变——必须用自己的数据重算。第三，<strong>人工成本与错误成本常常是隐藏的大头</strong>：若只比较模型费用，方案 A 看起来最便宜（2.94 元），但总成本是 B 的近两倍。若再计入方案 A 因错误分类导致的赔付或投诉，差距会更大。 </p><p> 还要提醒：本算例把方案 C 的“自动解决率”设得并不高，并非断言多 Agent 没有价值，而是强调<strong>多 Agent 的收益必须可度量地超过其协调成本</strong>。在合适的场景（例如研究型任务、需要并行探索多个方向、或需要严格权限隔离的发布流程），多 Agent 可以显著提升覆盖度与并行度；在规则清楚、时效敏感、成本敏感的工单分诊里，它通常不是最优起点。多 Agent 的协议、上下文交接与失败模式详见 <a href="/agent/03-agent-runtime/07-multi-agent-systems.html">多 Agent 系统：协作、交接与成本</a>。 </p><h2 id="七、代码骨架-路由到工作流-例外交给有界循环" tabindex="-1">七、代码骨架：路由到工作流，例外交给有界循环 <a class="header-anchor" href="#七、代码骨架-路由到工作流-例外交给有界循环" aria-label="Permalink to &quot;七、代码骨架：路由到工作流，例外交给有界循环&quot;">​</a></h2><p> 把方案 B 落成一个可以运行的最小骨架，结构非常朴素：先用确定性规则做路由，命中标准单或政策单就走固定工作流，只有规则识别不了的例外才进入带白名单与预算的单 Agent 循环。注意这里的“模型决策”仍用脚本化策略代替，便于直接运行与观察控制流；真实系统中，<code>classify</code> 可以是规则与模型的组合，<code>scripted_model</code> 可替换为真实 LLM 调用。 </p><pre><code># runnable: python
# hybrid_router.py —— 固定工作流优先，例外交给有界循环（示意；用脚本化策略代替 LLM）
import json

def classify(ticket):
    &quot;&quot;&quot;规则优先；真实系统中可加入低置信度分类模型，并记录判定依据。&quot;&quot;&quot;
    if (ticket[&quot;category&quot;] == &quot;refund&quot; and ticket[&quot;amount&quot;] &lt;= 200
            and ticket[&quot;days&quot;] &lt;= 7 and not ticket[&quot;disputed&quot;]):
        return &quot;auto_refund&quot;
    if ticket[&quot;category&quot;] == &quot;policy&quot;:
        return &quot;policy_lookup&quot;
    return &quot;agent_exception&quot;

def run_workflow(route, ticket):
    &quot;&quot;&quot;确定性分支：模型调用次数固定、路径可测。&quot;&quot;&quot;
    if route == &quot;auto_refund&quot;:
        return {&quot;route&quot;: route, &quot;model_calls&quot;: 0, &quot;result&quot;: f&quot;自动退款 {ticket[&#39;amount&#39;]} 元&quot;}
    return {&quot;route&quot;: route, &quot;model_calls&quot;: 1, &quot;result&quot;: &quot;已检索政策并生成答复&quot;}

ORDERS = {&quot;O-9001&quot;: {&quot;paid&quot;: 12800, &quot;days&quot;: 21, &quot;disputed&quot;: True, &quot;within_policy&quot;: False}}
ALLOWED_TOOLS = {&quot;get_order&quot;, &quot;escalate&quot;}

def get_order(args):
    return ORDERS.get(args[&quot;order_id&quot;], {&quot;error&quot;: &quot;order_not_found&quot;})

def escalate(args):
    return {&quot;ticket&quot;: &quot;H-7001&quot;, &quot;reason&quot;: args[&quot;reason&quot;], &quot;status&quot;: &quot;pending_human&quot;}

TOOLS = {&quot;get_order&quot;: get_order, &quot;escalate&quot;: escalate}

def scripted_model(state):
    &quot;&quot;&quot;真实系统中替换为 LLM：看 state 与工具 schema 决定下一步。&quot;&quot;&quot;
    done = {h[&quot;tool&quot;] for h in state[&quot;history&quot;] if h[&quot;ok&quot;]}
    if &quot;get_order&quot; not in done:
        return {&quot;tool&quot;: &quot;get_order&quot;, &quot;args&quot;: {&quot;order_id&quot;: state[&quot;ticket&quot;][&quot;order_id&quot;]}}
    if &quot;escalate&quot; not in done:
        order = state[&quot;history&quot;][0][&quot;result&quot;]
        reason = f&quot;订单 {state[&#39;ticket&#39;][&#39;order_id&#39;]} 已 {order[&#39;days&#39;]} 天且有争议，需人工复核&quot;
        return {&quot;tool&quot;: &quot;escalate&quot;, &quot;args&quot;: {&quot;reason&quot;: reason}}
    return {&quot;final&quot;: &quot;已转人工复核，未自动退款&quot;}

def run_agent(ticket, max_steps=6, max_model_calls=4):
    state = {&quot;ticket&quot;: ticket, &quot;history&quot;: [], &quot;model_calls&quot;: 0, &quot;status&quot;: &quot;running&quot;}
    for _ in range(max_steps):
        if state[&quot;model_calls&quot;] &gt;= max_model_calls:
            state[&quot;status&quot;] = &quot;stopped_budget&quot;
            break
        action = scripted_model(state)
        state[&quot;model_calls&quot;] += 1
        if &quot;final&quot; in action:
            state[&quot;status&quot;] = &quot;done&quot;
            state[&quot;answer&quot;] = action[&quot;final&quot;]
            break
        name = action[&quot;tool&quot;]
        if name not in ALLOWED_TOOLS:                 # 白名单：例外单也不能直接退款
            state[&quot;history&quot;].append({&quot;tool&quot;: name, &quot;ok&quot;: False, &quot;error&quot;: &quot;not_allowed&quot;})
            continue
        result = TOOLS[name](action[&quot;args&quot;])
        state[&quot;history&quot;].append({&quot;tool&quot;: name, &quot;ok&quot;: &quot;error&quot; not in result, &quot;result&quot;: result})
    else:
        state[&quot;status&quot;] = &quot;stopped_max_steps&quot;
    return state

tickets = [
    {&quot;id&quot;: &quot;T-1&quot;, &quot;category&quot;: &quot;refund&quot;, &quot;amount&quot;: 120, &quot;days&quot;: 3, &quot;disputed&quot;: False},
    {&quot;id&quot;: &quot;T-2&quot;, &quot;category&quot;: &quot;policy&quot;, &quot;amount&quot;: 0, &quot;days&quot;: 0, &quot;disputed&quot;: False},
    {&quot;id&quot;: &quot;T-3&quot;, &quot;category&quot;: &quot;refund&quot;, &quot;amount&quot;: 12800, &quot;days&quot;: 21, &quot;disputed&quot;: True, &quot;order_id&quot;: &quot;O-9001&quot;},
]
for t in tickets:
    route = classify(t)
    if route == &quot;agent_exception&quot;:
        out = run_agent(t)
        summary = {&quot;route&quot;: route, &quot;model_calls&quot;: out[&quot;model_calls&quot;],
                   &quot;status&quot;: out[&quot;status&quot;], &quot;answer&quot;: out.get(&quot;answer&quot;)}
    else:
        summary = run_workflow(route, t)
    print(json.dumps({&quot;id&quot;: t[&quot;id&quot;], **summary}, ensure_ascii=False))

# 预期输出：
# {&quot;id&quot;: &quot;T-1&quot;, &quot;route&quot;: &quot;auto_refund&quot;, &quot;model_calls&quot;: 0, &quot;result&quot;: &quot;自动退款 120 元&quot;}
# {&quot;id&quot;: &quot;T-2&quot;, &quot;route&quot;: &quot;policy_lookup&quot;, &quot;model_calls&quot;: 1, &quot;result&quot;: &quot;已检索政策并生成答复&quot;}
# {&quot;id&quot;: &quot;T-3&quot;, &quot;route&quot;: &quot;agent_exception&quot;, &quot;model_calls&quot;: 3, &quot;status&quot;: &quot;done&quot;, &quot;answer&quot;: &quot;已转人工复核，未自动退款&quot;}</code></pre><p> 这段骨架展示了混合架构最重要的三个边界：<strong>路由是确定性的</strong>（规则可单测、可解释，低置信度可加兜底）；<strong>简单路径不经过模型循环</strong>（省成本、省延迟、结果稳定）；<strong>例外路径有硬预算与工具白名单</strong>（即使模型想直接退款也调不到退款工具，只能建单升级）。真实落地时，还可以把 <code>classify</code> 升级为“规则 + 小模型分类”，把 <code>run_workflow</code> 换成编排引擎里的图，把 <code>run_agent</code> 的工具结果写入 trace 与检查点；骨架本身不变。框架与自研的取舍见 <a href="/agent/03-agent-runtime/06-orchestration-frameworks.html">自研还是框架</a>。 </p><h2 id="八、失效反例-把确定性审批做成四个-agent-的辩论" tabindex="-1">八、失效反例：把确定性审批做成四个 Agent 的辩论 <a class="header-anchor" href="#八、失效反例-把确定性审批做成四个-agent-的辩论" aria-label="Permalink to &quot;八、失效反例：把确定性审批做成四个 Agent 的辩论&quot;">​</a></h2><p><strong>现象。</strong>某公司把差旅报销审批改造成多 Agent 系统：政策检索 Agent、金额核算 Agent、合规审查 Agent 与审批官 Agent 围着一张报销单讨论，审批官根据讨论给出“通过/驳回/转人工”。上线后出现三个问题：同一张单据在两周内被处理两次，一次“通过”一次“转人工”；P95 处理时延约 3 分钟，是原来的数十倍；一张住宿费超标 50% 的单据被“辩论”成“可报销”，理由是政策检索 Agent 找到了一份两年前的旧版标准。财务不敢用，最终又退回人工复核，项目被叫停。 </p><p><strong>根因。</strong>第一，<strong>把可枚举规则交给了概率系统</strong>：差旅标准、超标阈值、审批权限都是确定性的，本应由规则引擎在毫秒内判定；让多个模型“讨论”只会引入方差。第二，<strong>缺少单一事实源</strong>：政策检索 Agent 使用的索引里混入了旧版文档，没有生效日期过滤，其他 Agent 无法判断它引用的条款是否现行有效；上下文各自为政，越讨论越难对齐。第三，<strong>没有外部验证信号</strong>：四个 Agent 的“一致同意”不是验收标准，既没有用规则引擎回算金额，也没有要求引用现行条款，辩论只是把同一类错误放大。第四，<strong>没有终止与留痕</strong>：审批官可以无限要求补充材料，轮数没有上限；最终结论里没有保留各 Agent 的反对意见与依据，出了问题无法追责。第五，<strong>没有基线对比</strong>：项目上线前没有拿历史单据与旧规则引擎回放比较，因此没发现“通过/转人工”不一致与旧政策引用。 </p><p><strong>验证。</strong>取 100 张历史报销单，分别跑旧规则引擎与多 Agent 流程，比较三件事：审批结论是否一致、每单模型调用次数与费用、每单端到端时延；再对不一致的单据逐张回放 trace，查看引用条款的版本与生效日期。若不一致集中在“超标但被通过”，且引用的是失效政策，就可以确认问题出在流程定位与事实源，而不是模型“辩论得不够充分”。同时用确定性规则直接回算金额，可作为独立裁判。 </p><p><strong>对策。</strong>审批主干退回确定性工作流：金额与标准由规则引擎计算，超标即进入人工审批；模型只做两件辅助工作——从票据里抽取结构化字段（并给出原文位置供核对），以及为超标项生成一份“差异说明”供审批人阅读。政策检索必须带生效日期与版本过滤，并强制引用来源。若确实需要多 Agent，应限于离线、低风险、可并行的任务（如多份合同的风险点初筛），且每个 Agent 的产出要能被规则或人工独立验证。反思与评审也要绑定外部标准（规则回算、清单、引用），而不是让模型互相投票。相关做法见 <a href="/agent/03-agent-runtime/05-rag-knowledge.html">Agent 的 RAG 与知识库</a> 与 <a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测</a>。 </p><div class="callout warn"><div class="callout-title">多 Agent 不是“多个大脑更聪明”，而是多个会犯错的系统在互相协调</div><p>每增加一个 Agent，就多一份系统提示重发、一段历史、一份交接摘要、一个需要对齐的上下文和一处可能失真的结论。只有当上下文隔离、权限隔离或并行独立子任务带来可度量的收益，且能用评测证明时，多 Agent 才值得；审批、对账、权限判定这类规则清晰的任务，应优先关进确定性代码里。</p></div><h2 id="九、架构选型检查清单" tabindex="-1">九、架构选型检查清单 <a class="header-anchor" href="#九、架构选型检查清单" aria-label="Permalink to &quot;九、架构选型检查清单&quot;">​</a></h2><ol class="steps"><li><strong>路径能否枚举</strong>：把正常路径与已知异常写成流程图或状态机；如果 80% 以上的分支能在需求阶段写清，优先固定工作流，例外另行标注。</li><li><strong>控制权与状态是否画出来</strong>：逐节点标注“谁做下一步决定”和“状态存在哪里”；任何“模型决定 + 状态只在某个进程内存里”的组合都要有检查点与恢复方案。</li><li><strong>例外率与单任务价值是否估算过</strong>：用历史数据估算走不进预设路径的比例、每张工单价值或人工成本；用本文的成本模型粗算三种方案的日成本，再决定投入。</li><li><strong>是否先跑了规则或人工基线</strong>：没有基线的“智能提升”无法证明；至少用回放对比成功率、成本、时延与错误类型。</li><li><strong>工作流节点契约是否稳定</strong>：模型节点之间用 schema 传递数据并校验；为每个节点定义失败时的重试、降级与人工兜底，避免错误在链路中静默传播。</li><li><strong>单 Agent 的边界是否齐全</strong>：工具白名单、读写分级、审批阈值、步数与调用上限、墙钟超时、连续失败上限、token/费用预算、kill switch 是否都在运行时实现，而非只写在提示词里。</li><li><strong>反思是否引入新信息</strong>：每一轮改进是否有测试、校验器、检索证据、清单或不同视角的输入；没有新信息时，是否设了“无改进即停”的上限。</li><li><strong>多 Agent 的理由是否成立</strong>：若理由是“上下文太满”“权限必须隔离”“子任务可并行”，请量化收益；若只是“想让答案更准”，先试单 Agent 加验证器或评估者—优化者。</li><li><strong>多 Agent 的协调是否有单一事实源</strong>：共享哪些状态、交接传什么摘要、由谁做最终决定、冲突如何收敛、失败如何终止；共享存储与服务发现是否有版本与权限控制。</li><li><strong>能否退回与灰度</strong>：新架构是否可通过开关回退到旧工作流；是否支持影子流量对比；出现异常时能否只关掉自治路径而保留确定性主干。</li></ol><p> 最后用一句话收束本页：<strong>架构的优劣不由“自治程度”衡量，而由“在给定错误代价与成本约束下，用最少的不确定性完成任务”衡量。</strong>大多数团队的最优起点是确定性工作流；当例外足够多、足够难、且价值足以覆盖模型费用与人工兜底时，把例外交给一个有边界的循环；只有在上下文隔离、权限隔离或并行收益明确时，才考虑多 Agent。具体落地步骤与上线门槛见 <a href="/agent/06-production/05-mvp-roadmap.html">从 0 到 1：Agent 项目落地路线</a>，模式与反模式的速查清单见 <a href="/agent/08-reference/01-patterns-antipatterns.html">Agent 设计模式与反模式手册</a>。 </p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p> 本文是截至 2026-12 的公开资料与工程实践整理。架构模式的命名在不同厂商、框架与论文中不完全统一，本文使用“提示链、路由、并行化、编排者—工作者、评估者—优化者、单 Agent 循环、主管型多 Agent”等通用叫法，重点在控制权与状态位置，而非名称本身。工单算例中的 token、单价、人工成本、自动解决率、时延均为示意假设，不是任何厂商的报价或产品性能；实际决策必须用自有数据重算并做小流量验证。框架能力、SDK 接口与具体产品形态以各自最新官方文档为准。 </p><div class="sources"><ol><li>Anthropic，<em>Building Effective Agents</em>（B）：区分 workflow 与 agent，总结提示链、路由、并行化、编排者—工作者、评估者—优化者等工作流模式，以及何时不该用 Agent。本文表 2 的划分参考其框架并结合工程实践改写。</li><li>OpenAI，<em>A Practical Guide to Building Agents</em>（B）：单 Agent 与多 Agent 的构建原则、工具设计、防护栏与人工介入；用于单 Agent 边界与主管型多 Agent 的讨论。</li><li>LangGraph Documentation：以图方式编排工作流、持久化状态、人工在环与检查点的官方文档（A，截至 2026-12 的公开版本；API 以官方为准）。</li><li>OpenAI Agents SDK Documentation：Agent、handoff、guardrail、session 等原语的官方说明（A，截至 2026-12 的公开版本；API 以官方为准）。</li><li>Yao 等，<em>ReAct: Synergizing Reasoning and Acting in Language Models</em>（C）：推理与行动交替的经典范式，本文单 Agent 循环的学术来源之一。</li><li>Shinn 等，<em>Reflexion: Language Agents with Verbal Reinforcement Learning</em>（C）与 Madaan 等，<em>Self-Refine: Iterative Refinement with Self-Feedback</em>（C）：反思与迭代改进的代表性研究，用于说明自我反馈的收益条件与局限。</li><li>Wu 等，<em>AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation</em>（C）：多 Agent 对话编排的代表性工作；Cemri 等，<em>Why Do Multi-Agent LLM Systems Fail?</em>（C）：多 Agent 失败模式的实证分类，用于本文多 Agent 风险与反例分析。</li><li>工程经验与示意数据（D）：1000 张工单的成本模型、价格与人工成本假设、混合路由代码骨架均为按文中条件构造的演示，用于说明架构取舍与复算方法，不构成对具体业务的建议。</li></ol></div>`,50)])])}const h=o(u,[["render",d]]);export{c as __pageData,h as default};
