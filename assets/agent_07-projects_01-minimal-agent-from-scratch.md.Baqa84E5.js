import{_ as o,o as e,c as n,a6 as s}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"从零实现一个最小 Agent（Python）","description":"只用 Python 标准库写一个约 350 行的最小 Agent：目录结构、4 个工具的注册与 schema、OpenAI 兼容客户端、带步数上限的主循环、错误回填、流式取舍、8 个离线测试与运行方式，并实测代码、给出扩展顺序。","frontmatter":{"title":"从零实现一个最小 Agent（Python）","description":"只用 Python 标准库写一个约 350 行的最小 Agent：目录结构、4 个工具的注册与 schema、OpenAI 兼容客户端、带步数上限的主循环、错误回填、流式取舍、8 个离线测试与运行方式，并实测代码、给出扩展顺序。","outline":[2,3]},"headers":[],"relativePath":"agent/07-projects/01-minimal-agent-from-scratch.md","filePath":"agent/07-projects/01-minimal-agent-from-scratch.md","lastUpdated":1798074850000}'),a={name:"agent/07-projects/01-minimal-agent-from-scratch.md"};function r(d,t,u,l,c,i){return e(),n("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">Agent · 07 实战项目：从零搭起来 · 最小 Agent</div><h1>从零实现一个最小 Agent（Python）</h1><p class="doc-lead"> 框架能让你十分钟跑起一个 Demo，却未必让你知道循环为什么停、错误去了哪里、工具参数怎样变成合法 JSON。本页只用 Python 标准库，从一个可复制的目录开始，逐步实现工具注册表、模型客户端、带步数上限的主循环与错误回填，再用 8 个离线测试和一次脚本化回放把它跑通；最后讨论流式取舍、扩展顺序与失效边界。每一步都给出可运行代码与预期输出。读完后，你得到一个能改、能测、不依赖重框架的最小 Agent 骨架。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PRJ-01</span><span class="chip">维度：07 · 实战项目</span><span class="chip tone-brand">对象：单 Agent / 工具循环 / Python</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-23</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>循环只做三件事</strong>：调模型、执行工具、把结果按调用 id 回填；状态就是那一串 messages，终止条件由代码而不是模型保证。</li><li><strong>错误是数据，不是异常</strong>：工具失败统一变成模型可读的 <code>{&quot;ok&quot;: false, &quot;error&quot;: …}</code>，同时用步数上限兜底，防止模型反复试错。</li><li><strong>先离线跑通，再接真实模型</strong>：<code>ScriptedModel</code> 让 8 个测试不花一分钱；模型会不会选对工具是另一层问题，需要评测（evaluation），不是单元测试能证明的。</li></ul></div><h2 id="一、目标与边界-最小-但要能验证" tabindex="-1">一、目标与边界：最小，但要能验证 <a class="header-anchor" href="#一、目标与边界-最小-但要能验证" aria-label="Permalink to &quot;一、目标与边界：最小，但要能验证&quot;">​</a></h2><p>这一页要写的不是“另一个 Agent 框架”，而是一条能跑通的完整路径：用户给一句任务，宿主把 system prompt 与工具 schema 发给模型；模型返回工具调用，宿主解析、校验、执行，再把结果按调用 id 回填；模型看到结果后继续，直到给出最终回答，或者触发步数、长度等硬上限。项目源码约 350 行（不含测试），四个工具，一个 <code>for</code> 循环，一个只依赖标准库的客户端。代码量不大，但每一个“齿轮”都是真的：真实的 JSON Schema、真实的参数校验、真实的 HTTP 请求、真实可写文件、真实可复现的测试。</p><p>之所以强调“最小但真实”，是因为不少教学示例停在 <code>while True: call_model()</code>：工具有 schema 却不校验，参数错了直接抛异常，循环没有上限，测试靠真模型碰运气。这类骨架一旦接上业务，就会在错误回填、重复调用、上下文膨胀与权限边界上补课。本页的取舍是：<strong>把循环、协议、错误和终止做扎实；把多 Agent、检索、持久化、审批、沙箱（sandbox）与流式明确留到后续</strong>。后面每个未覆盖的点，都会在“扩展顺序”里给出改哪里、怎么验收。</p><p>具体而言，这个版本做四件事：第一，用装饰器注册四个工具（列目录、读文件、写文件、算术计算），自动生成工具声明并在执行前校验参数；第二，实现一个 <code>ModelClient</code> 协议——测试用脚本化假模型，运行时用只依赖 <code>urllib</code> 的 OpenAI 兼容客户端；第三，写出带消息不变量、错误回填、<code>max_steps</code>、<code>finish_reason=length</code> 处理与运行轨迹（trace）的主循环；第四，用 8 个离线单元测试和一次 <code>--demo</code> 回放验证宿主的协议与边界。它<strong>不</strong>负责：模型选择、提示词调优、业务评测、真实沙箱、审批流、持久化与并发。</p><div class="table-wrap"><table class="data"><caption>表 1：最小 Agent 的组件、职责与本项目的落点（“生产替换”是下一步方向，不是本页实现）</caption><thead><tr><th>组件</th><th>职责</th><th>本骨架的实现</th><th>生产环境常见替换</th></tr></thead><tbody><tr><td>主循环</td><td>状态推进、工具调度、终止与错误回填</td><td><code>loop.py</code> 的 <code>run_agent</code>，<code>for step in range(1, max_steps + 1)</code></td><td>状态机 / 持久工作流 / 队列 worker</td></tr><tr><td>工具层</td><td>声明、参数校验、执行、错误载荷、副作用边界</td><td><code>tools.py</code>，4 个工具，装饰器注册，手写 schema 子集校验</td><td>MCP 工具、Pydantic / JSON Schema 库、领域服务</td></tr><tr><td>模型客户端</td><td>请求构造、响应解析、协议适配、重试</td><td><code>client.py</code>：<code>OpenAICompatClient</code> + <code>ScriptedModel</code></td><td>官方 SDK、模型网关、多厂商适配器</td></tr><tr><td>消息与结果</td><td>对话状态、调用 id、usage、可回放轨迹</td><td>消息列表 + <code>AgentResult</code>，保留完整 <code>messages</code></td><td>trace 存储、审计日志、对象存储</td></tr><tr><td>测试</td><td>不依赖 API 验证宿主协议与失败边界</td><td><code>unittest</code> + <code>ScriptedModel</code>，8 个用例</td><td>评测集、轨迹断言、故障注入</td></tr><tr><td>运行入口</td><td>任务、参数、离线回放与真实调用</td><td><code>python -m agent</code> / <code>--demo</code></td><td>HTTP 服务、异步任务、SSE</td></tr></tbody></table></div><div class="callout tip"><div class="callout-title">建议的阅读方式</div><p>先把下一节的目录建出来，原样跑通 <code>python -m agent --demo</code> 与单元测试，再逐段读代码。不要一上来就填 API key：先让离线循环、错误回填与终止条件在测试里成立，再接真实模型，排查问题时才能分清是“宿主协议错了”还是“模型选择错了”。</p></div><h2 id="二、目录结构与运行方式" tabindex="-1">二、目录结构与运行方式 <a class="header-anchor" href="#二、目录结构与运行方式" aria-label="Permalink to &quot;二、目录结构与运行方式&quot;">​</a></h2><p>项目只依赖 Python 3.10 及以上版本的标准库，不需要安装任何第三方包。下面是要创建的全部文件；<code>pyproject.toml</code> 与 <code>README.md</code> 是可选的，前者只声明元数据，后者写运行说明，不打包时可以不建。<code>agent/<strong>init</strong>.py</code> 留空；<code>agent/<strong>main</strong>.py</code> 只有四行：<code>from .loop import main</code>、一个空行、<code>if <strong>name</strong> == &quot;<strong>main</strong>&quot;:</code> 与缩进后的 <code>raise SystemExit(main())</code>。有了它，才能用 <code>python -m agent</code> 从项目根目录运行。</p><pre><code>minimal-agent/
├── agent/
│   ├── __init__.py        # 空文件，标记包
│   ├── __main__.py        # python -m agent 入口（4 行）
│   ├── client.py          # ModelClient 协议、OpenAICompatClient、ScriptedModel
│   ├── loop.py            # SYSTEM_PROMPT、run_agent、demo_client、main
│   └── tools.py           # 工具注册表、JSON Schema、校验、4 个工具、错误载荷
├── tests/
│   └── test_agent.py      # 8 个离线测试
├── workspace/
│   └── sales.csv          # 示例输入：2024/2025 营收
├── pyproject.toml         # 可选：Python &gt;=3.10，无第三方依赖
└── README.md              # 可选：运行说明</code></pre><p><code>workspace/sales.csv</code> 是示例输入，内容为表头 <code>year,revenue</code>、<code>2024,1000</code>、<code>2025,1250</code>。默认任务要求读取它、计算 2025 相对 2024 的营收增长率（保留两位小数），并把结论写入 <code>workspace/summary.md</code>。<code>--demo</code> 通过脚本化回放完成整条链路，不需要 API key；真实调用则读取环境变量中的密钥、模型名与可选的兼容端点。所有测试与回放都用<b>相对项目根目录</b>的路径，建议始终在 <code>minimal-agent/</code> 下执行。</p><p>本页代码已在 Python 3.12 上实测：8 个单元测试全部通过，离线回放用 6 步（5 次工具调用 + 1 次最终回答）完成，并写出 <code>workspace/summary.md</code>。测试耗时只代表一次本地运行，不能推断模型延迟或线上性能。</p><p>运行分三步。第一步，在项目根目录执行 <code>python -m unittest discover -s tests -v</code>，确认 8 个离线测试通过；第二步，执行 <code>python -m agent --demo</code>，用脚本化回放跑完整条链路并写出 <code>workspace/summary.md</code>；第三步，配置真实调用：在 Windows PowerShell 中把 AGENT_API_KEY（写法如 <code>$env:AGENT_API_KEY = &quot;...&quot;</code>）、AGENT_MODEL（当前可用的模型名以官方文档为准）与可选的 AGENT_BASE_URL 设置为环境变量，再执行 <code>python -m agent &quot;读取 workspace/sales.csv，计算 2025 相对 2024 的营收增长率并写入 workspace/summary.md&quot; --max-steps 8</code>。不要把密钥写进代码或仓库；Linux 与 macOS 下改用对应的 <code>export</code> 语法即可。第一次真实调用前，建议先只问一个简单问题，确认端点、模型名与鉴权都正确，再让 Agent 执行写文件任务。</p><h2 id="三、工具注册表-schema、校验与错误载荷" tabindex="-1">三、工具注册表：schema、校验与错误载荷 <a class="header-anchor" href="#三、工具注册表-schema、校验与错误载荷" aria-label="Permalink to &quot;三、工具注册表：schema、校验与错误载荷&quot;">​</a></h2><p>工具层（工具注册表，tool registry）是整个骨架里“宿主责任”最集中的地方。每个工具由四部分组成：名字、给模型看的描述、JSON Schema 形态的参数定义、真正执行的 Python 函数。装饰器 <code>@tool</code> 把函数登记进 <code>REGISTRY</code>，<code>tool_schemas()</code> 负责生成发给模型的工具列表，<code>run_tool()</code> 负责校验、执行并返回“成功或失败”的模型可读 JSON。关键约定是：<strong><code>run_tool</code> 不向循环抛工具级异常</strong>——未知工具、参数不合法、路径越界、计算失败都变成结构化错误，由模型决定下一步；只有宿主级故障（例如网络客户端抛错）才向上冒泡。</p><pre><code>&quot;&quot;&quot;Tool registry: JSON schemas, validation, implementations, and error payloads.&quot;&quot;&quot;
from __future__ import annotations

import ast
import json
import math
import operator
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable

WORKSPACE_ROOT = Path(__file__).resolve().parent.parent / &quot;workspace&quot;
MAX_READ_CHARS = 16_000
MAX_WRITE_CHARS = 32_000


class ToolError(Exception):
    def __init__(self, code: str, message: str, *, hint: str = &quot;&quot;, retryable: bool = True):
        super().__init__(message)
        self.code = code
        self.message = message
        self.hint = hint
        self.retryable = retryable


@dataclass(frozen=True)
class Tool:
    name: str
    description: str
    parameters: dict[str, Any]
    handler: Callable[..., Any]

    def schema(self) -&gt; dict[str, Any]:
        return {&quot;type&quot;: &quot;function&quot;, &quot;function&quot;: {
            &quot;name&quot;: self.name,
            &quot;description&quot;: self.description,
            &quot;parameters&quot;: self.parameters,
        }}


REGISTRY: dict[str, Tool] = {}


def tool(name: str, description: str, parameters: dict[str, Any]):
    def decorator(fn: Callable[..., Any]) -&gt; Callable[..., Any]:
        REGISTRY[name] = Tool(name=name, description=description, parameters=parameters, handler=fn)
        return fn
    return decorator


def tool_schemas() -&gt; list[dict[str, Any]]:
    return [entry.schema() for entry in REGISTRY.values()]


def validate_arguments(schema: dict[str, Any], args: Any) -&gt; list[str]:
    if not isinstance(args, dict):
        return [&quot;arguments 必须是 JSON 对象&quot;]
    errors: list[str] = []
    props = schema.get(&quot;properties&quot;, {})
    for key in schema.get(&quot;required&quot;, []):
        if key not in args:
            errors.append(f&quot;缺少必填参数 {key}&quot;)
    for key, value in args.items():
        spec = props.get(key)
        if spec is None:
            if schema.get(&quot;additionalProperties&quot;) is False:
                errors.append(f&quot;不允许的参数 {key}&quot;)
            continue
        kind = spec.get(&quot;type&quot;)
        if kind == &quot;string&quot; and not isinstance(value, str):
            errors.append(f&quot;{key} 应为 string&quot;)
        elif kind == &quot;integer&quot; and (not isinstance(value, int) or isinstance(value, bool)):
            errors.append(f&quot;{key} 应为 integer&quot;)
        if &quot;enum&quot; in spec and value not in spec[&quot;enum&quot;]:
            errors.append(f&quot;{key} 只能是 {spec[&#39;enum&#39;]} 之一&quot;)
    return errors


def error_json(code: str, message: str, *, details: Any = None, hint: str = &quot;&quot;,
               retryable: bool = True) -&gt; str:
    return json.dumps({&quot;ok&quot;: False, &quot;error&quot;: {
        &quot;code&quot;: code, &quot;message&quot;: message, &quot;details&quot;: details or [],
        &quot;hint&quot;: hint, &quot;retryable&quot;: retryable}}, ensure_ascii=False)


def _resolve(path: str) -&gt; Path:
    if not isinstance(path, str) or not path.strip():
        raise ToolError(&quot;invalid_arguments&quot;, &quot;path 不能为空&quot;, retryable=True)
    root = WORKSPACE_ROOT.resolve()
    target = (root / path).resolve()
    if target != root and root not in target.parents:
        raise ToolError(&quot;path_outside_workspace&quot;, f&quot;路径超出工作区：{path}&quot;,
                        hint=&quot;只能使用 workspace/ 内的相对路径&quot;, retryable=True)
    return target


@tool(&quot;list_files&quot;, &quot;列出 workspace 下的所有文件（相对路径），用于确认有哪些资料可用。只读。&quot;,
      {&quot;type&quot;: &quot;object&quot;, &quot;properties&quot;: {}, &quot;additionalProperties&quot;: False})
def list_files() -&gt; dict[str, Any]:
    root = WORKSPACE_ROOT.resolve()
    root.mkdir(parents=True, exist_ok=True)
    files = sorted(p.relative_to(root).as_posix() for p in root.rglob(&quot;*&quot;) if p.is_file())
    return {&quot;files&quot;: files[:200]}


@tool(&quot;read_file&quot;, &quot;读取 workspace 内的文本文件，返回内容与是否截断。只读；读大文件前先用 list_files 确认路径。&quot;,
      {&quot;type&quot;: &quot;object&quot;, &quot;additionalProperties&quot;: False, &quot;required&quot;: [&quot;path&quot;],
       &quot;properties&quot;: {&quot;path&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;description&quot;: &quot;workspace 内的相对路径，例如 sales.csv&quot;}}})
def read_file(path: str) -&gt; dict[str, Any]:
    target = _resolve(path)
    if not target.is_file():
        raise ToolError(&quot;not_found&quot;, f&quot;文件不存在：{path}&quot;,
                        hint=&quot;先用 list_files 查看可用文件&quot;, retryable=True)
    text = target.read_text(encoding=&quot;utf-8&quot;, errors=&quot;replace&quot;)
    return {&quot;path&quot;: path, &quot;content&quot;: text[:MAX_READ_CHARS], &quot;truncated&quot;: len(text) &gt; MAX_READ_CHARS}


@tool(&quot;write_file&quot;, &quot;把文本写入 workspace 内的文件（覆盖写）。只用于写入最终结论或报告；写前必须已核对依据。&quot;,
      {&quot;type&quot;: &quot;object&quot;, &quot;additionalProperties&quot;: False, &quot;required&quot;: [&quot;path&quot;, &quot;content&quot;],
       &quot;properties&quot;: {
           &quot;path&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;description&quot;: &quot;workspace 内的相对路径，例如 summary.md&quot;},
           &quot;content&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;description&quot;: &quot;要写入的完整文本&quot;}}})
def write_file(path: str, content: str) -&gt; dict[str, Any]:
    if len(content) &gt; MAX_WRITE_CHARS:
        raise ToolError(&quot;content_too_long&quot;, f&quot;写入内容超过 {MAX_WRITE_CHARS} 字符&quot;,
                        hint=&quot;拆成更小的文件或先写摘要&quot;, retryable=True)
    target = _resolve(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding=&quot;utf-8&quot;)
    return {&quot;path&quot;: path, &quot;chars&quot;: len(content)}


_BIN_OPS = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
            ast.Div: operator.truediv, ast.Mod: operator.mod, ast.Pow: operator.pow}
_UNARY_OPS = {ast.UAdd: operator.pos, ast.USub: operator.neg}


def _eval(node: ast.AST) -&gt; float:
    if isinstance(node, ast.Expression):
        return _eval(node.body)
    if (isinstance(node, ast.Constant) and isinstance(node.value, (int, float))
            and not isinstance(node.value, bool)):
        return node.value
    if isinstance(node, ast.BinOp) and type(node.op) in _BIN_OPS:
        left, right = _eval(node.left), _eval(node.right)
        if isinstance(node.op, ast.Pow) and abs(right) &gt; 32:
            raise ToolError(&quot;unsupported_expression&quot;, &quot;指数过大&quot;, retryable=False)
        return _BIN_OPS[type(node.op)](left, right)
    if isinstance(node, ast.UnaryOp) and type(node.op) in _UNARY_OPS:
        return _UNARY_OPS[type(node.op)](_eval(node.operand))
    raise ToolError(&quot;unsupported_expression&quot;, &quot;只支持数字、括号与 + - * / % ** 运算&quot;, retryable=False)


@tool(&quot;calculator&quot;, &quot;计算算术表达式并返回数值。expression 只允许数字、括号与 + - * / % **；不要传入变量或函数调用。&quot;,
      {&quot;type&quot;: &quot;object&quot;, &quot;additionalProperties&quot;: False, &quot;required&quot;: [&quot;expression&quot;],
       &quot;properties&quot;: {&quot;expression&quot;: {&quot;type&quot;: &quot;string&quot;, &quot;description&quot;: &quot;例如 (1250 - 1000) / 1000 * 100&quot;}}})
def calculator(expression: str) -&gt; dict[str, Any]:
    try:
        tree = ast.parse(expression, mode=&quot;eval&quot;)
        value = _eval(tree)
    except SyntaxError as exc:
        raise ToolError(&quot;invalid_expression&quot;, f&quot;表达式语法错误：{exc.msg}&quot;, retryable=True) from exc
    except ZeroDivisionError as exc:
        raise ToolError(&quot;division_by_zero&quot;, &quot;除数不能为 0&quot;, hint=&quot;检查分母&quot;, retryable=True) from exc
    if not isinstance(value, (int, float)) or isinstance(value, bool) or not math.isfinite(value):
        raise ToolError(&quot;unsupported_expression&quot;, &quot;结果不是有限实数&quot;, retryable=False)
    return {&quot;expression&quot;: expression, &quot;value&quot;: value}


def run_tool(name: str, arguments: Any) -&gt; tuple[bool, str]:
    &quot;&quot;&quot;Run a registered tool. Tool failures become model-facing JSON, never exceptions.&quot;&quot;&quot;
    spec = REGISTRY.get(name)
    if spec is None:
        return False, error_json(&quot;unknown_tool&quot;, f&quot;未注册的工具：{name}&quot;,
                                 hint=f&quot;可用工具：{&#39;, &#39;.join(REGISTRY)}&quot;, retryable=False)
    errors = validate_arguments(spec.parameters, arguments)
    if errors:
        return False, error_json(&quot;invalid_arguments&quot;, &quot;参数未通过 schema 校验&quot;,
                                 details=errors, hint=&quot;只修正列出的字段后重试；不要猜测缺失的业务值&quot;,
                                 retryable=True)
    try:
        result = spec.handler(**arguments)
        return True, json.dumps({&quot;ok&quot;: True, &quot;result&quot;: result}, ensure_ascii=False)
    except ToolError as exc:
        return False, error_json(exc.code, exc.message, hint=exc.hint, retryable=exc.retryable)
    except Exception as exc:  # do not leak stack traces or internal paths to the model
        return False, error_json(&quot;tool_execution_failed&quot;, type(exc).__name__,
                                 hint=&quot;换一种方式或告知用户；不要重复同样的调用&quot;, retryable=False)</code></pre><p>几个实现细节值得说明。第一，<strong>校验器只覆盖本项目用到的 JSON Schema 子集</strong>（必填、类型、枚举、额外属性），但“整数不接受 bool”这类细节也处理了，避免把 <code>True</code> 当成 <code>1</code>；生产环境应换成成熟的 schema 库或 Pydantic，并让工具描述与 schema 同源，详见<a href="/agent/02-model-interface/02-tool-calling-structured-output.html">工具调用与结构化输出</a>。第二，<strong>路径限制靠 <code>resolve()</code> 后的父目录判断</strong>：<code>(root / path).resolve()</code> 会把 <code>..</code>、绝对路径与符号链接展开，凡是不在 <code>WORKSPACE_ROOT</code> 之下的目标都会被 <code>path_outside_workspace</code> 拒绝；读写前还会检查空路径与大小上限。第三，<strong>计算器不用 <code>eval</code></strong>：它用 <code>ast</code> 只放行数字、括号、一元正负号与 <code>+ - * / % **</code>，拒绝函数调用、属性访问、下标与变量名；指数超过 32 直接拒绝，结果必须是有限实数。第四，<code>read_file</code> 与 <code>write_file</code> 有字符上限（16,000 与 32,000），避免一次读写把上下文或磁盘撑爆；<code>write_file</code> 是覆盖写，属于副作用，生产环境里的真实写操作还需要幂等与审批。</p><div class="table-wrap"><table class="data"><caption>表 2：本项目的四个工具（错误码均可在 <code>run_tool</code> 的返回中回填给模型）</caption><thead><tr><th>工具</th><th>参数</th><th>副作用</th><th>典型失败与错误码</th></tr></thead><tbody><tr><td><code>list_files</code></td><td>无</td><td>只读；必要时创建 workspace 目录</td><td>目录不可读时 <code>tool_execution_failed</code></td></tr><tr><td><code>read_file</code></td><td><code>path</code></td><td>只读；超过 16,000 字符标记截断</td><td><code>not_found</code>、<code>path_outside_workspace</code>、<code>invalid_arguments</code></td></tr><tr><td><code>write_file</code></td><td><code>path</code>、<code>content</code></td><td>覆盖写文件；必要时创建父目录</td><td><code>content_too_long</code>、<code>path_outside_workspace</code>、<code>invalid_arguments</code></td></tr><tr><td><code>calculator</code></td><td><code>expression</code></td><td>无副作用；仅算术</td><td><code>invalid_expression</code>、<code>unsupported_expression</code>、<code>division_by_zero</code></td></tr></tbody></table></div><p>工具不是越多越好，尤其是第一版。这四个工具刚好覆盖“看有什么—读内容—算数字—写结论”的完整链路，每个工具的 schema 短、描述清楚，模型选择的歧义小。要加新工具，只需多写一个 <code>@tool</code> 函数并补一条测试；但在此之前先问一句：它是否真的需要模型来选？是否可以通过已有工具的组合完成？是否涉及写操作与权限？把这三个问题写进工具描述与评审清单，比事后加一堆“请谨慎调用”的提示词更有效，工具粒度的完整讨论见<a href="/agent/03-agent-runtime/02-tool-design.html">工具设计：Schema、粒度、错误与幂等</a>。还要强调：路径限制与 AST 白名单是<strong>应用层防线，不是操作系统沙箱</strong>——代码仍然以当前用户权限运行，能读环境变量、能访问网络；真正的隔离需要容器或专用执行环境，见<a href="/agent/04-tools-environment/03-code-sandbox.html">代码执行沙箱：隔离、限额与逃逸</a>。</p><h2 id="四、模型客户端-一个-protocol-两种实现" tabindex="-1">四、模型客户端：一个 Protocol，两种实现 <a class="header-anchor" href="#四、模型客户端-一个-protocol-两种实现" aria-label="Permalink to &quot;四、模型客户端：一个 Protocol，两种实现&quot;">​</a></h2><p>模型客户端只暴露一个方法：<code>complete(messages, tools) -&gt; AssistantTurn</code>。这样主循环不关心背后是哪家 API，测试也可以直接注入假模型。<code>OpenAICompatClient</code> 用 <code>urllib.request</code> 向任意 OpenAI 兼容端点的 <code>/chat/completions</code> 发 POST：请求体带 <code>model</code>、<code>messages</code>、<code>tools</code>、<code>tool_choice: &quot;auto&quot;</code> 与一个偏低的 <code>temperature</code>；请求头带 <code>Authorization: Bearer …</code>。基地址、密钥、模型名分别来自 <code>AGENT_BASE_URL</code>、<code>AGENT_API_KEY</code>、<code>AGENT_MODEL</code>，缺密钥或模型名会在构造时直接报错，而不是发一个注定失败的请求。</p><pre><code>&quot;&quot;&quot;Model clients: a small Protocol, an OpenAI-compatible HTTP client, and a scripted fake.&quot;&quot;&quot;
from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from typing import Any, Protocol


@dataclass
class ToolCall:
    id: str
    name: str
    arguments: Any  # dict normally; keep raw string if JSON parsing failed so validation can report it


@dataclass
class AssistantTurn:
    text: str = &quot;&quot;
    tool_calls: list[ToolCall] = field(default_factory=list)
    finish_reason: str = &quot;stop&quot;
    usage: dict[str, int] = field(default_factory=dict)


class ModelClient(Protocol):
    def complete(self, messages: list[dict[str, Any]],
                 tools: list[dict[str, Any]]) -&gt; AssistantTurn: ...


class ScriptedModel:
    &quot;&quot;&quot;Deterministic fake for tests and --demo: pops one AssistantTurn per call.&quot;&quot;&quot;

    def __init__(self, turns: list[AssistantTurn]):
        self._turns = list(turns)
        self.calls: list[list[dict[str, Any]]] = []

    def complete(self, messages, tools):
        self.calls.append([dict(message) for message in messages])
        if not self._turns:
            raise RuntimeError(&quot;ScriptedModel 的脚本已用完&quot;)
        return self._turns.pop(0)


class OpenAICompatClient:
    &quot;&quot;&quot;POST /chat/completions on any OpenAI-compatible endpoint (standard library only).&quot;&quot;&quot;

    RETRYABLE = {429, 500, 502, 503, 504}

    def __init__(self, *, base_url: str | None = None, api_key: str | None = None,
                 model: str | None = None, timeout_s: float = 60.0, max_retries: int = 2):
        self.base_url = (base_url or os.environ.get(&quot;AGENT_BASE_URL&quot;)
                         or &quot;https://api.openai.com/v1&quot;).rstrip(&quot;/&quot;)
        self.api_key = api_key or os.environ.get(&quot;AGENT_API_KEY&quot;, &quot;&quot;)
        self.model = model or os.environ.get(&quot;AGENT_MODEL&quot;, &quot;&quot;)
        self.timeout_s = timeout_s
        self.max_retries = max_retries
        if not self.api_key or not self.model:
            raise RuntimeError(&quot;请设置 AGENT_API_KEY 与 AGENT_MODEL（可选 AGENT_BASE_URL）&quot;)

    def _post(self, payload: dict[str, Any]) -&gt; dict[str, Any]:
        request = urllib.request.Request(
            f&quot;{self.base_url}/chat/completions&quot;,
            data=json.dumps(payload, ensure_ascii=False).encode(&quot;utf-8&quot;),
            headers={&quot;Content-Type&quot;: &quot;application/json&quot;,
                     &quot;Authorization&quot;: f&quot;Bearer {self.api_key}&quot;},
            method=&quot;POST&quot;,
        )
        for attempt in range(self.max_retries + 1):
            try:
                with urllib.request.urlopen(request, timeout=self.timeout_s) as response:
                    return json.loads(response.read().decode(&quot;utf-8&quot;))
            except urllib.error.HTTPError as exc:
                body = exc.read().decode(&quot;utf-8&quot;, &quot;replace&quot;)[:500]
                if exc.code not in self.RETRYABLE or attempt == self.max_retries:
                    raise RuntimeError(f&quot;模型请求失败 HTTP {exc.code}: {body}&quot;) from exc
                time.sleep(0.5 * (2 ** attempt))
            except urllib.error.URLError as exc:
                if attempt == self.max_retries:
                    raise RuntimeError(f&quot;模型请求失败: {exc.reason}&quot;) from exc
                time.sleep(0.5 * (2 ** attempt))
        raise RuntimeError(&quot;unreachable&quot;)

    def complete(self, messages, tools):
        payload = {&quot;model&quot;: self.model, &quot;messages&quot;: messages, &quot;tools&quot;: tools,
                   &quot;tool_choice&quot;: &quot;auto&quot;, &quot;temperature&quot;: 0.2}
        body = self._post(payload)
        try:
            choice = body[&quot;choices&quot;][0]
            message = choice[&quot;message&quot;]
        except (KeyError, IndexError, TypeError) as exc:
            raise RuntimeError(f&quot;模型响应缺少 choices[0].message: {str(body)[:300]}&quot;) from exc
        calls: list[ToolCall] = []
        for item in message.get(&quot;tool_calls&quot;) or []:
            function = item.get(&quot;function&quot;) or {}
            raw_args = function.get(&quot;arguments&quot;) or &quot;{}&quot;
            try:
                args: Any = json.loads(raw_args)
            except json.JSONDecodeError:
                args = raw_args  # loop 的参数校验会回填 invalid_arguments
            calls.append(ToolCall(id=item.get(&quot;id&quot;) or &quot;&quot;, name=function.get(&quot;name&quot;) or &quot;&quot;,
                                  arguments=args))
        usage = body.get(&quot;usage&quot;) or {}
        return AssistantTurn(
            text=message.get(&quot;content&quot;) or &quot;&quot;,
            tool_calls=calls,
            finish_reason=choice.get(&quot;finish_reason&quot;) or &quot;stop&quot;,
            usage={key: value for key, value in usage.items() if isinstance(value, int)},
        )</code></pre><p>客户端有三处为“让循环好写”而做的设计。第一，<strong><code>ToolCall.arguments</code> 允许保留原始字符串</strong>：模型返回的 <code>arguments</code> 是 JSON 文本，解析成功就存成对象；解析失败则保留原字符串，由主循环的参数校验回填 <code>invalid_arguments</code>，而不是在适配器里抛异常。这样，截断的 JSON、尾随逗号之类的问题也会以模型可读的方式进入下一轮，并且能在 trace 里看到它到底发了什么。第二，<strong>响应解析只做协议层归一化</strong>：<code>choices[0].message.content</code> 可能为 <code>null</code>，统一成空字符串；<code>tool_calls</code> 里每个元素的 <code>id</code>、<code>function.name</code>、<code>function.arguments</code> 被取出；<code>finish_reason</code> 缺省为 <code>stop</code>；<code>usage</code> 只保留整数字段。第三，<strong>网络重试只处理可恢复错误</strong>：HTTP 429 与 500/502/503/504、以及 <code>URLError</code> 最多重试两次，间隔为 0.5 秒、1 秒；其余 HTTP 错误直接抛出，并把响应体截到 500 字符便于排查。生产环境应改用官方 SDK 或成熟重试库，处理 <code>Retry-After</code>、抖动、总截止时间与流式断连，详见<a href="/agent/02-model-interface/01-model-api-messages.html">模型 API 与消息协议</a>。</p><p><code>ScriptedModel</code> 是测试与 <code>--demo</code> 使用的假客户端：构造时给一串 <code>AssistantTurn</code>，每次 <code>complete</code> 弹出一条，并把当时收到的消息列表复制进 <code>self.calls</code>，供测试检查“第二轮请求里 assistant 的工具调用是否被正确序列化”。它不是模拟器，不会根据工具结果改变下一步——<code>--demo</code> 的脚本固定为“先撞一次路径错误，再列目录、读文件、计算、写文件、给结论”，用来验证循环接线，而不是展示模型的推理能力。真实调用中，如果模型没有按预期行动，属于模型选择与提示词问题，应先看 trace 里的 messages 与工具结果，再调整工具描述或提示词，并放进评测集验证。</p><h2 id="五、主循环-消息、状态与终止条件" tabindex="-1">五、主循环：消息、状态与终止条件 <a class="header-anchor" href="#五、主循环-消息、状态与终止条件" aria-label="Permalink to &quot;五、主循环：消息、状态与终止条件&quot;">​</a></h2><p>主循环（agent loop）的全部状态就是一个 <code>messages</code> 列表。初始时它是 <code>system</code> 与 <code>user</code> 两条消息；每轮把模型回复追加为 <code>assistant</code> 消息；如果有工具调用，就逐个执行并把结果追加成带 <code>tool_call_id</code> 的 <code>tool</code> 消息；下一轮把整段列表重新发给模型。<code>_assistant_message</code> 里有一个容易被忽略但必须做对的细节：<code>tool_calls[*].function.arguments</code> 在请求里必须是 <strong>JSON 字符串</strong>，而不是嵌套对象；测试 <code>test_tool_call_arguments_are_serialized_for_next_request</code> 专门守住这条，否则真实 API 会拒绝第二轮请求，或者让模型看到一份畸形历史。</p><pre><code>&quot;&quot;&quot;The agent loop: call the model, run tools, feed results back, stop on budget.&quot;&quot;&quot;
from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass, field
from typing import Any

from .client import AssistantTurn, ModelClient, OpenAICompatClient, ScriptedModel, ToolCall
from .tools import run_tool, tool_schemas


SYSTEM_PROMPT = &quot;&quot;&quot;你是一个本地文件助手，只能通过提供的工具读取、计算和写入 workspace 内的文件。

工作规则：
1. 需要文件内容或算术结果时，先调用工具；不要猜测文件内容或数字。
2. 写文件前，必须先读到并核对依据；写入内容要简洁，并说明数字来源。
3. 工具返回 {&quot;ok&quot;: false, ...} 时，阅读 error.code、error.details 与 error.hint，修正后最多重试一次；仍失败就如实报告。
4. 路径必须是 workspace 内的相对路径；不得访问工作区之外的文件。
5. 完成用户目标后停止调用工具，用简洁中文给出结论。
6. 最多 8 步；信息不足时说明缺少什么，不要编造。
&quot;&quot;&quot;

DEFAULT_TASK = (&quot;读取 workspace/sales.csv，用 calculator 计算 2025 相对 2024 的营收增长率&quot;
                &quot;（百分比，保留两位小数），把结论写入 workspace/summary.md。&quot;)


@dataclass
class AgentResult:
    status: str                 # &quot;final&quot; | &quot;max_steps&quot; | &quot;length&quot;
    answer: str
    steps: int
    messages: list[dict[str, Any]]
    tool_calls: int = 0
    usage: dict[str, int] = field(default_factory=dict)


def _assistant_message(turn: AssistantTurn) -&gt; dict[str, Any]:
    message: dict[str, Any] = {&quot;role&quot;: &quot;assistant&quot;, &quot;content&quot;: turn.text or &quot;&quot;}
    if turn.tool_calls:
        message[&quot;tool_calls&quot;] = [
            {&quot;id&quot;: call.id, &quot;type&quot;: &quot;function&quot;,
             &quot;function&quot;: {&quot;name&quot;: call.name,
                          &quot;arguments&quot;: call.arguments if isinstance(call.arguments, str)
                          else json.dumps(call.arguments, ensure_ascii=False)}}
            for call in turn.tool_calls
        ]
    return message


def run_agent(task: str, client: ModelClient, *, max_steps: int = 8,
              system_prompt: str = SYSTEM_PROMPT, trace: bool = True) -&gt; AgentResult:
    messages: list[dict[str, Any]] = [
        {&quot;role&quot;: &quot;system&quot;, &quot;content&quot;: system_prompt},
        {&quot;role&quot;: &quot;user&quot;, &quot;content&quot;: task},
    ]
    tools = tool_schemas()
    usage_total: dict[str, int] = {}
    tool_calls_total = 0

    for step in range(1, max_steps + 1):
        turn = client.complete(messages, tools)
        for key, value in turn.usage.items():
            usage_total[key] = usage_total.get(key, 0) + value
        messages.append(_assistant_message(turn))

        if turn.finish_reason == &quot;length&quot;:
            return AgentResult(&quot;length&quot;, &quot;输出达到长度上限，任务被截断；请缩短输入或提高输出上限。&quot;,
                               step, messages, tool_calls_total, usage_total)
        if not turn.tool_calls:
            return AgentResult(&quot;final&quot;, turn.text.strip(), step, messages,
                               tool_calls_total, usage_total)

        for call in turn.tool_calls:
            tool_calls_total += 1
            ok, content = run_tool(call.name, call.arguments)
            messages.append({&quot;role&quot;: &quot;tool&quot;, &quot;tool_call_id&quot;: call.id,
                             &quot;name&quot;: call.name, &quot;content&quot;: content})
            if trace:
                status = &quot;ok&quot; if ok else &quot;error&quot;
                print(f&quot;[step {step}] {call.name} -&gt; {status}: {content[:240]}&quot;)

    return AgentResult(&quot;max_steps&quot;, &quot;已达到最大步数，任务未完成；请缩小任务范围后重试。&quot;,
                       max_steps, messages, tool_calls_total, usage_total)


def demo_client() -&gt; ScriptedModel:
    &quot;&quot;&quot;Offline replay: exercises error backfill, tools, and file writing without a model.&quot;&quot;&quot;
    return ScriptedModel([
        AssistantTurn(tool_calls=[ToolCall(&quot;c1&quot;, &quot;read_file&quot;, {&quot;path&quot;: &quot;../secrets.txt&quot;})]),
        AssistantTurn(tool_calls=[ToolCall(&quot;c2&quot;, &quot;list_files&quot;, {})]),
        AssistantTurn(tool_calls=[ToolCall(&quot;c3&quot;, &quot;read_file&quot;, {&quot;path&quot;: &quot;sales.csv&quot;})]),
        AssistantTurn(tool_calls=[ToolCall(&quot;c4&quot;, &quot;calculator&quot;,
                                           {&quot;expression&quot;: &quot;(1250 - 1000) / 1000 * 100&quot;})]),
        AssistantTurn(tool_calls=[ToolCall(
            &quot;c5&quot;, &quot;write_file&quot;,
            {&quot;path&quot;: &quot;summary.md&quot;,
             &quot;content&quot;: &quot;2025 年营收 1250，2024 年营收 1000，同比增长 25.00%。\\n&quot;})]),
        AssistantTurn(text=&quot;已计算并写入 workspace/summary.md：2025 年营收同比增长 25.00%。&quot;),
    ])


def main(argv: list[str] | None = None) -&gt; int:
    parser = argparse.ArgumentParser(description=&quot;不依赖框架的最小 Agent（Python 标准库）&quot;)
    parser.add_argument(&quot;task&quot;, nargs=&quot;?&quot;, default=DEFAULT_TASK, help=&quot;要完成的任务&quot;)
    parser.add_argument(&quot;--max-steps&quot;, type=int, default=8, help=&quot;最多调用模型的次数&quot;)
    parser.add_argument(&quot;--demo&quot;, action=&quot;store_true&quot;, help=&quot;使用离线脚本回放，不调用模型&quot;)
    args = parser.parse_args(argv)
    try:
        client: ModelClient = demo_client() if args.demo else OpenAICompatClient()
        result = run_agent(args.task, client, max_steps=args.max_steps)
    except Exception as exc:
        print(f&quot;[fatal] {type(exc).__name__}: {exc}&quot;, file=sys.stderr)
        return 1
    summary = {&quot;status&quot;: result.status, &quot;steps&quot;: result.steps,
               &quot;tool_calls&quot;: result.tool_calls, &quot;usage&quot;: result.usage,
               &quot;answer&quot;: result.answer}
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return 0 if result.status == &quot;final&quot; else 2</code></pre><p>把循环按执行顺序读一遍。第一步，构造初始消息与工具 schema，初始化 usage 总计与工具调用计数。第二步，进入 <code>for step in range(1, max_steps + 1)</code>：调用 <code>client.complete</code>，累计 usage，把模型回复追加到消息列表。第三步，<strong>先检查 <code>finish_reason == &quot;length&quot;</code></strong>：输出被长度上限截断时，工具参数通常不完整，因此不执行本轮工具，直接返回 <code>status=&quot;length&quot;</code>；这个判断必须放在“有没有工具调用”之前，否则截断的写操作可能被执行。第四步，若没有任何工具调用，把文本去掉首尾空白后作为最终回答返回，<code>status=&quot;final&quot;</code>。第五步，逐个执行工具调用：调用 <code>run_tool</code>，把结果与 <code>tool_call_id</code> 追加进消息；出错也照常追加，只是内容里 <code>ok</code> 为 <code>false</code>。第六步，若循环跑完仍没有返回，说明用完了 <code>max_steps</code> 次模型调用，返回 <code>status=&quot;max_steps&quot;</code> 与一句明确的未完成说明。</p><div class="table-wrap"><table class="data"><caption>表 3：主循环的终止分支（“工具失败”不是终止条件，而是下一轮的输入）</caption><thead><tr><th>触发条件</th><th>检测位置</th><th><code>status</code></th><th>关键动作 / 说明</th></tr></thead><tbody><tr><td>模型给出文本且没有工具调用</td><td>本轮 <code>tool_calls</code> 为空</td><td><code>final</code></td><td>返回 <code>text.strip()</code>；仅表示模型停止，不代表任务成功</td></tr><tr><td><code>finish_reason == &quot;length&quot;</code></td><td>执行工具之前</td><td><code>length</code></td><td>丢弃本轮调用，不执行工具；提示缩短输入或提高输出上限</td></tr><tr><td>用完 <code>max_steps</code> 次模型调用</td><td><code>for</code> 循环结束</td><td><code>max_steps</code></td><td>停止并返回未完成说明；这是防止无限循环的最后一道闸门</td></tr><tr><td>工具执行失败（未知工具、参数错、越界等）</td><td><code>run_tool</code> 返回 <code>ok=False</code></td><td>不终止</td><td>把结构化错误追加为 tool 消息，让模型修正或说明；步数照常消耗</td></tr><tr><td>客户端 / 网络抛出异常</td><td><code>client.complete</code> 抛错</td><td>不返回</td><td>向 <code>main</code> 冒泡并打印 fatal；生产应加分类重试、降级与追踪</td></tr><tr><td>模型返回空文本、无工具调用</td><td>同 <code>final</code> 分支</td><td><code>final</code></td><td>本骨架按 final 返回；生产应检查空回答并补一次“请继续”或判失败</td></tr></tbody></table></div><p>几个计数与边界要分清：<code>steps</code> 是<strong>模型调用次数</strong>，<code>tool_calls</code> 是<strong>工具执行次数</strong>；一轮里模型可能返回多个工具调用，它们会按顺序逐个执行，但只消耗一个 step。默认 <code>max_steps=8</code>，<code>--demo</code> 用了 6 步：第 1 步读 <code>&lt;code&gt;../secrets.txt&lt;/code&gt;</code> 被拒，第 2 步列目录，第 3 步读 <code>sales.csv</code>，第 4 步计算，第 5 步写 <code>summary.md</code>，第 6 步给最终回答。本轮的工具结果全部回填后，才进入下一轮模型调用；不会在同一个 step 里边执行边问模型。多工具并行、流式与取消属于后续扩展，这里先把“顺序、可测、可停”做对。</p><h2 id="六、错误回填-把失败变成下一步输入" tabindex="-1">六、错误回填：把失败变成下一步输入 <a class="header-anchor" href="#六、错误回填-把失败变成下一步输入" aria-label="Permalink to &quot;六、错误回填：把失败变成下一步输入&quot;">​</a></h2><p>错误回填的目标不是“让错误消失”，而是<strong>让模型看见足够的信息以选择下一步</strong>，同时不泄露宿主细节。载荷形状固定为 <code>{&quot;ok&quot;: false, &quot;error&quot;: {&quot;code&quot;, &quot;message&quot;, &quot;details&quot;, &quot;hint&quot;, &quot;retryable&quot;}}</code>：<code>code</code> 稳定、可枚举，便于模型与评测断言；<code>message</code> 用人话说明发生了什么；<code>details</code> 给出字段级问题；<code>hint</code> 告诉模型可以怎么改；<code>retryable</code> 表明“是否值得再试”。成功载荷则是 <code>{&quot;ok&quot;: true, &quot;result&quot;: …}</code>。这套 JSON 会被 <code>json.dumps</code> 成字符串，作为 tool 消息的 <code>content</code> 回填。</p><div class="table-wrap"><table class="data"><caption>表 4：本骨架会回填给模型的错误（<code>retryable</code> 只表示“模型可能修正”，不表示宿主应无限重试）</caption><thead><tr><th>错误码</th><th>触发位置</th><th>回填的关键信息</th><th>模型 / 宿主的下一步</th></tr></thead><tbody><tr><td><code>unknown_tool</code></td><td>工具名不在注册表</td><td>可用工具列表；<code>retryable: false</code></td><td>模型从清单中重选；别重复同名调用</td></tr><tr><td><code>invalid_arguments</code></td><td>缺必填、类型错、额外字段</td><td><code>details</code> 字段级列表 + hint</td><td>模型只改列出的字段；最多再试一次</td></tr><tr><td><code>path_outside_workspace</code></td><td><code>resolve()</code> 后越出 workspace</td><td>原始 path 与“只能使用相对路径”提示</td><td>模型换 workspace 内路径；不可用 <code>..</code> 绕过</td></tr><tr><td><code>not_found</code></td><td>读不存在的文件</td><td>缺失路径 + 先 <code>list_files</code> 的提示</td><td>模型先列目录或向用户确认</td></tr><tr><td><code>content_too_long</code></td><td>写入内容超过 32,000 字符</td><td>上限与拆分提示</td><td>模型拆小或先写摘要</td></tr><tr><td><code>invalid_expression</code> / <code>division_by_zero</code></td><td>语法错误、除零</td><td>错误原因 + 检查分母 / 表达式</td><td>模型改写表达式后重试</td></tr><tr><td><code>unsupported_expression</code></td><td>出现函数、变量、过大指数、非实数</td><td>允许的运算集合；<code>retryable: false</code></td><td>模型改用纯算术或告知用户</td></tr><tr><td><code>tool_execution_failed</code></td><td>工具处理器抛出的其他异常</td><td><b>仅异常类名</b>；不返回堆栈、路径、密钥</td><td>换方式或告知用户；生产写完整日志供排查</td></tr></tbody></table></div><p>回填的“度”需要拿捏。缺少必填参数时，告诉模型“缺少 <code>expression</code>”就够了，不要替它猜一个值；路径越界时，只说明限制，不要列出工作区之外的目录；未知异常时，给异常类名与中性提示，把完整堆栈写进宿主日志（并脱敏）。<code>run_tool</code> 之所以捕获所有 <code>Exception</code>，就是为了保证任何单个工具的 bug 都不会把整个循环打崩：循环还能继续，模型可以换工具、换参数或如实报告；真正无法继续的宿主级错误（例如模型客户端连续失败）才让 <code>main</code> 打印 <code>[fatal]</code> 并返回退出码 1。这条边界在测试里也有对应：<code>test_error_is_backfilled_and_agent_recovers</code> 让模型第一次传错参数、第二次改对；<code>test_calculator_rejects_code_execution</code> 确认 <code><strong>import</strong>(&#39;os&#39;)</code> 不会被执行；<code>test_length_finish_stops_before_executing_tools</code> 确认截断轮不会写出文件。</p><p>要明确：<strong>回填不等于自动重试</strong>。循环不会自动重放失败的工具调用，是否修正完全由模型下一轮的输出决定；提示词要求“失败最多重试一次”，但真正的兜底是 <code>max_steps</code> 与步数预算。生产环境还应加两类闸门：<strong>重复调用检测</strong>（同一工具、同一参数在短时间内再次出现时，直接返回上次错误或缓存结果，而不是重新执行）与<strong>写操作幂等</strong>（由宿主派生幂等键，或者要求先查询状态、再执行）。前者防止模型“原地打转”，后者防止重试造成二次副作用；它们都应在扩展阶段与测试一起补上。更多错误码与“宿主该重试还是模型该修正”的划分，见<a href="/agent/02-model-interface/02-tool-calling-structured-output.html">工具调用与结构化输出</a>。</p><h2 id="七、流式与非流式-先保证循环正确" tabindex="-1">七、流式与非流式：先保证循环正确 <a class="header-anchor" href="#七、流式与非流式-先保证循环正确" aria-label="Permalink to &quot;七、流式与非流式：先保证循环正确&quot;">​</a></h2><p>这个骨架的模型调用是<strong>非流式</strong>的：一次请求拿到完整的 <code>AssistantTurn</code>，再解析文本、工具调用与停止原因。这是一个有意的选择。工具调用轮真正需要的是“完整的参数与停止原因”，流式只会把参数拆成片段，要求额外的累加、截断判断与结束信号校验，却不会让工具更早执行；同时，非流式让重试语义简单得多——请求失败就整次重试，用户不会看到两遍开头。代价是首字延迟与长回答的体验：面向用户的最终回答要等整段生成完才出现。</p><p>什么时候值得加流式？三类场景：最终回答较长、需要边生成边展示；用户可能中途取消；需要在生成过程中显示进度或 token 用量。加流式的成本集中在五处：客户端要增加 <code>stream()</code> 与 SSE 解析（<code>data:</code> 行、结束标记、错误事件）；工具调用的参数要按 index 累加，收齐并通过校验后才能执行；<code>finish_reason</code> 与 <code>usage</code> 往往在末尾才到，<code>length</code> 截断要拒绝半截参数；重试窗口变窄，已输出内容后重试要处理重复展示；测试需要录制的事件流 fixture，而不是一个假模型对象。</p><div class="table-wrap"><table class="data"><caption>表 5：从本骨架的非流式实现升级到流式，需要改哪些环节</caption><thead><tr><th>环节</th><th>当前实现（非流式）</th><th>若加流式要补什么</th><th>主要风险</th></tr></thead><tbody><tr><td>客户端</td><td><code>complete()</code> 一次返回 <code>AssistantTurn</code></td><td><code>stream()</code> 生成事件；SSE 解析；<code>[DONE]</code> / 错误事件处理</td><td>HTTP 200 之后才报错；网关缓冲 SSE</td></tr><tr><td>文本</td><td>完整字符串</td><td>文本增量缓冲与可取消的回调</td><td>已展示内容后重试导致重复</td></tr><tr><td>工具参数</td><td>一次返回 JSON 字符串</td><td>按 index 累加；<code>finish</code> 且合法才执行；长度上限</td><td>半截 JSON 被“自动补全”后执行写操作</td></tr><tr><td>终止信号</td><td><code>finish_reason</code> 与响应同到</td><td>等结束事件；<code>length</code> 丢弃调用；记录流中途错误</td><td>没有结束信号就当作成功</td></tr><tr><td>重试与回填</td><td>整次请求失败可重试</td><td>区分“尚未输出”与“已输出”；工具执行后不因展示层重试而重跑</td><td>重复副作用；用户看到重复文本</td></tr><tr><td>测试</td><td><code>ScriptedModel</code> 直接返回 turn</td><td>录制/构造 SSE 事件流，测拼接、截断、错误事件</td><td>只测 happy path；不覆盖断流</td></tr></tbody></table></div><p>一个稳妥的路线是：<strong>工具循环先保持非流式，只给最终回答加流式</strong>。循环结构、<code>AgentResult</code>、终止条件与错误回填都不变，只是把最后一轮的文本改成边收边显示；等这条路径稳定后，再考虑流式工具调用。若要做流式工具调用，必须保留两条底线：参数没有收齐、没有通过 JSON 与 schema 校验之前，绝不执行；工具一旦执行，展示层的重试不能触发第二次执行。流式累加器与不完整参数的拒绝逻辑可参考<a href="/agent/02-model-interface/01-model-api-messages.html">模型 API 与消息协议</a>与<a href="/agent/02-model-interface/02-tool-calling-structured-output.html">工具调用与结构化输出</a>，这里不再重复实现。</p><h2 id="八、测试与运行-不用-api-也能验证主循环" tabindex="-1">八、测试与运行：不用 API 也能验证主循环 <a class="header-anchor" href="#八、测试与运行-不用-api-也能验证主循环" aria-label="Permalink to &quot;八、测试与运行：不用 API 也能验证主循环&quot;">​</a></h2><p>8 个测试全部离线运行：工具层 4 个，主循环 4 个。工具测试把 <code>tools.WORKSPACE_ROOT</code> 临时指向 <code>tempfile.TemporaryDirectory()</code>，在 <code>tearDown</code> 里恢复，保证不污染项目目录；循环测试同样重定向工作区，并用 <code>ScriptedModel</code> 精确控制模型每一轮返回什么。测试不验证“模型会不会正确选工具”——那属于评测集与真实模型的任务；它们验证的是宿主侧不变量：参数校验是否产生可读错误、越界路径是否被拒、计算器是否拒绝代码执行、错误回填后循环是否继续、步数上限是否生效、截断轮是否不执行工具、工具调用参数在下一轮请求里是否为字符串。</p><pre><code>import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from agent import tools
from agent.client import AssistantTurn, ScriptedModel, ToolCall
from agent.loop import run_agent


class WorkspaceTestCase(unittest.TestCase):
    &quot;&quot;&quot;Redirect WORKSPACE_ROOT to a temporary directory for every test.&quot;&quot;&quot;

    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self._old_root = tools.WORKSPACE_ROOT
        tools.WORKSPACE_ROOT = Path(self._tmp.name)

    def tearDown(self):
        tools.WORKSPACE_ROOT = self._old_root
        self._tmp.cleanup()


class ToolTests(WorkspaceTestCase):
    def test_read_and_write_roundtrip(self):
        ok, content = tools.run_tool(&quot;write_file&quot;, {&quot;path&quot;: &quot;notes/a.txt&quot;, &quot;content&quot;: &quot;hi&quot;})
        self.assertTrue(ok, content)
        ok, content = tools.run_tool(&quot;read_file&quot;, {&quot;path&quot;: &quot;notes/a.txt&quot;})
        self.assertTrue(ok)
        self.assertEqual(json.loads(content)[&quot;result&quot;][&quot;content&quot;], &quot;hi&quot;)

    def test_read_file_blocks_path_escape(self):
        ok, content = tools.run_tool(&quot;read_file&quot;, {&quot;path&quot;: &quot;../secret.txt&quot;})
        payload = json.loads(content)
        self.assertFalse(ok)
        self.assertEqual(payload[&quot;error&quot;][&quot;code&quot;], &quot;path_outside_workspace&quot;)

    def test_invalid_arguments_get_actionable_error(self):
        ok, content = tools.run_tool(&quot;calculator&quot;, {&quot;expr&quot;: &quot;1 + 1&quot;})
        payload = json.loads(content)
        self.assertFalse(ok)
        self.assertEqual(payload[&quot;error&quot;][&quot;code&quot;], &quot;invalid_arguments&quot;)
        self.assertTrue(any(&quot;expression&quot; in item for item in payload[&quot;error&quot;][&quot;details&quot;]))

    def test_calculator_rejects_code_execution(self):
        ok, content = tools.run_tool(&quot;calculator&quot;,
                                     {&quot;expression&quot;: &quot;__import__(&#39;os&#39;).system(&#39;echo hi&#39;)&quot;})
        payload = json.loads(content)
        self.assertFalse(ok)
        self.assertEqual(payload[&quot;error&quot;][&quot;code&quot;], &quot;unsupported_expression&quot;)


class LoopTests(WorkspaceTestCase):
    def test_error_is_backfilled_and_agent_recovers(self):
        model = ScriptedModel([
            AssistantTurn(tool_calls=[ToolCall(&quot;c1&quot;, &quot;calculator&quot;, {&quot;expr&quot;: &quot;1 + 1&quot;})]),
            AssistantTurn(tool_calls=[ToolCall(
                &quot;c2&quot;, &quot;calculator&quot;, {&quot;expression&quot;: &quot;(1250 - 1000) / 1000 * 100&quot;})]),
            AssistantTurn(text=&quot;同比增长 25.00%。&quot;),
        ])
        result = run_agent(&quot;计算增长率&quot;, model, max_steps=4, trace=False)
        self.assertEqual(result.status, &quot;final&quot;)
        self.assertEqual(result.steps, 3)
        self.assertEqual(result.tool_calls, 2)
        tool_messages = [m for m in result.messages if m[&quot;role&quot;] == &quot;tool&quot;]
        first_error = json.loads(tool_messages[0][&quot;content&quot;])[&quot;error&quot;]
        self.assertEqual(first_error[&quot;code&quot;], &quot;invalid_arguments&quot;)
        self.assertTrue(first_error[&quot;retryable&quot;])
        self.assertEqual(json.loads(tool_messages[1][&quot;content&quot;])[&quot;result&quot;][&quot;value&quot;], 25.0)

    def test_max_steps_stops_runaway_loop(self):
        auto = AssistantTurn(tool_calls=[ToolCall(&quot;c&quot;, &quot;list_files&quot;, {})])
        model = ScriptedModel([auto, auto, auto])
        result = run_agent(&quot;loop&quot;, model, max_steps=2, trace=False)
        self.assertEqual(result.status, &quot;max_steps&quot;)
        self.assertEqual(result.steps, 2)
        self.assertEqual(result.tool_calls, 2)

    def test_length_finish_stops_before_executing_tools(self):
        model = ScriptedModel([
            AssistantTurn(text=&quot;半截回答&quot;, finish_reason=&quot;length&quot;,
                          tool_calls=[ToolCall(&quot;c1&quot;, &quot;write_file&quot;,
                                               {&quot;path&quot;: &quot;x.txt&quot;, &quot;content&quot;: &quot;should not be written&quot;})]),
        ])
        result = run_agent(&quot;写文件&quot;, model, max_steps=3, trace=False)
        self.assertEqual(result.status, &quot;length&quot;)
        self.assertEqual(result.tool_calls, 0)
        self.assertFalse((tools.WORKSPACE_ROOT / &quot;x.txt&quot;).exists())

    def test_tool_call_arguments_are_serialized_for_next_request(self):
        model = ScriptedModel([
            AssistantTurn(tool_calls=[ToolCall(&quot;c1&quot;, &quot;list_files&quot;, {})]),
            AssistantTurn(text=&quot;完成&quot;),
        ])
        run_agent(&quot;列目录&quot;, model, max_steps=3, trace=False)
        second_request = model.calls[1]
        assistant = [m for m in second_request if m[&quot;role&quot;] == &quot;assistant&quot;][-1]
        self.assertIsInstance(assistant[&quot;tool_calls&quot;][0][&quot;function&quot;][&quot;arguments&quot;], str)


if __name__ == &quot;__main__&quot;:
    unittest.main()</code></pre><div class="table-wrap"><table class="data"><caption>表 6：8 个离线测试覆盖的边界（全部不访问网络、不消耗模型额度）</caption><thead><tr><th>测试</th><th>构造</th><th>关键断言</th><th>防止什么</th></tr></thead><tbody><tr><td><code>test_read_and_write_roundtrip</code></td><td>写 <code>notes/a.txt</code> 再读回</td><td>返回 <code>ok</code>，读回内容为 <code>hi</code></td><td>读写路径与编码在临时工作区中不通</td></tr><tr><td><code>test_read_file_blocks_path_escape</code></td><td>读 <code>../secret.txt</code></td><td><code>path_outside_workspace</code></td><td>用 <code>..</code> 读取工作区外文件</td></tr><tr><td><code>test_invalid_arguments_get_actionable_error</code></td><td>给 calculator 传 <code>expr</code> 而非 <code>expression</code></td><td><code>invalid_arguments</code>，details 含字段名</td><td>参数错被当成未知异常或静默忽略</td></tr><tr><td><code>test_calculator_rejects_code_execution</code></td><td>表达式为 <code>__import__(&#39;os&#39;).system(…)</code></td><td><code>unsupported_expression</code></td><td>用 <code>eval</code> 执行任意代码</td></tr><tr><td><code>test_error_is_backfilled_and_agent_recovers</code></td><td>首次参数错，第二次改对</td><td>3 步、2 次工具调用；首条 tool 为错误，次条返回 25.0</td><td>错误被吞或循环无法从错误中继续</td></tr><tr><td><code>test_max_steps_stops_runaway_loop</code></td><td>模型每轮都返回 <code>list_files</code></td><td><code>status=max_steps</code>，只跑 2 步</td><td>模型反复调用工具导致无限循环</td></tr><tr><td><code>test_length_finish_stops_before_executing_tools</code></td><td><code>finish_reason=length</code> 且带 <code>write_file</code></td><td><code>status=length</code>，工具未执行，文件不存在</td><td>截断参数被执行，写出半截文件</td></tr><tr><td><code>test_tool_call_arguments_are_serialized_for_next_request</code></td><td>工具调用后查看第二次请求</td><td><code>assistant.tool_calls[0].function.arguments</code> 为字符串</td><td>把参数当对象发送，真实 API 拒收</td></tr></tbody></table></div><p>测试没有覆盖的部分也要明确：真实 HTTP 请求的构造与解析、429/5xx 重试、SSE 流式、多工具并行、真实模型的选择与参数质量、以及任何审批与沙箱。给客户端补测试时，可以把 <code>urllib.request.urlopen</code> 替换成假函数，或起一个本地 HTTP 桩服务，断言请求体与解析结果；模型行为则放到任务评测集里，用轨迹断言检查“该调用时是否调用、参数是否合法、最终状态是否正确”，见<a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测：数据集、轨迹与回归门禁</a>。下面是从项目根目录运行测试与离线回放的完整输出（本机 Python 3.12，一次运行）：</p><pre><code>$ python -m unittest discover -s tests -v
test_error_is_backfilled_and_agent_recovers (test_agent.LoopTests.test_error_is_backfilled_and_agent_recovers) ... ok
test_length_finish_stops_before_executing_tools (test_agent.LoopTests.test_length_finish_stops_before_executing_tools) ... ok
test_max_steps_stops_runaway_loop (test_agent.LoopTests.test_max_steps_stops_runaway_loop) ... ok
test_tool_call_arguments_are_serialized_for_next_request (test_agent.LoopTests.test_tool_call_arguments_are_serialized_for_next_request) ... ok
test_calculator_rejects_code_execution (test_agent.ToolTests.test_calculator_rejects_code_execution) ... ok
test_invalid_arguments_get_actionable_error (test_agent.ToolTests.test_invalid_arguments_get_actionable_error) ... ok
test_read_and_write_roundtrip (test_agent.ToolTests.test_read_and_write_roundtrip) ... ok
test_read_file_blocks_path_escape (test_agent.ToolTests.test_read_file_blocks_path_escape) ... ok

----------------------------------------------------------------------
Ran 8 tests in 0.006s

OK

$ python -m agent --demo
[step 1] read_file -&gt; error: {&quot;ok&quot;: false, &quot;error&quot;: {&quot;code&quot;: &quot;path_outside_workspace&quot;, &quot;message&quot;: &quot;路径超出工作区：../secrets.txt&quot;, &quot;details&quot;: [], &quot;hint&quot;: &quot;只能使用 workspace/ 内的相对路径&quot;, &quot;retryable&quot;: true}}
[step 2] list_files -&gt; ok: {&quot;ok&quot;: true, &quot;result&quot;: {&quot;files&quot;: [&quot;sales.csv&quot;]}}
[step 3] read_file -&gt; ok: {&quot;ok&quot;: true, &quot;result&quot;: {&quot;path&quot;: &quot;sales.csv&quot;, &quot;content&quot;: &quot;year,revenue\\n2024,1000\\n2025,1250\\n&quot;, &quot;truncated&quot;: false}}
[step 4] calculator -&gt; ok: {&quot;ok&quot;: true, &quot;result&quot;: {&quot;expression&quot;: &quot;(1250 - 1000) / 1000 * 100&quot;, &quot;value&quot;: 25.0}}
[step 5] write_file -&gt; ok: {&quot;ok&quot;: true, &quot;result&quot;: {&quot;path&quot;: &quot;summary.md&quot;, &quot;chars&quot;: 41}}
{
  &quot;status&quot;: &quot;final&quot;,
  &quot;steps&quot;: 6,
  &quot;tool_calls&quot;: 5,
  &quot;usage&quot;: {},
  &quot;answer&quot;: &quot;已计算并写入 workspace/summary.md：2025 年营收同比增长 25.00%。&quot;
}</code></pre><p>从输出可以对照主循环的执行顺序：第 1 步 <code>read_file</code> 请求 <code>../secrets.txt</code>，被 <code>path_outside_workspace</code> 拒绝并回填；第 2 步列目录看到只有 <code>sales.csv</code>；第 3 步读出内容；第 4 步算出 <code>25.0</code>；第 5 步写入 <code>summary.md</code>（41 个字符）；第 6 步给出最终回答。<code>steps</code> 为 6、<code>tool_calls</code> 为 5，<code>usage</code> 为空是因为 <code>ScriptedModel</code> 不返回用量；真实客户端会把服务端返回的 usage 累计进来。回放结束后 <code>workspace/summary.md</code> 的内容应为“2025 年营收 1250，2024 年营收 1000，同比增长 25.00%。”——这也是一个可手工核对的完整例子：输入是 CSV 两行数据，计算式是 <code>(1250 − 1000) / 1000 × 100 = 25.00</code>，输出是一个新文件与一段摘要。注意脚本化回放里的“先撞错再改对”是写定的，真实模型是否会在收到错误后改对，需要评测验证。</p><h2 id="九、从-300-行到可用-扩展顺序" tabindex="-1">九、从 300 行到可用：扩展顺序 <a class="header-anchor" href="#九、从-300-行到可用-扩展顺序" aria-label="Permalink to &quot;九、从 300 行到可用：扩展顺序&quot;">​</a></h2><p>骨架能跑之后，最容易犯的错是“先加更多工具、更多 Agent、更长提示词”，而把安全与可观测留到最后。更合理的顺序是：<strong>先让失败可见，再让失败可恢复，再让副作用可控，再让上下文与执行环境受控，最后才扩能力</strong>。下面这张表给出一个按风险排序的扩展路线；每加一项，都应当同时加验收方式，而不是只加代码。</p><div class="table-wrap"><table class="data"><caption>表 7：从最小骨架到生产 Agent 的扩展顺序（按风险优先，不为完整列表）</caption><thead><tr><th>顺序</th><th>加什么</th><th>改哪里</th><th>验收方式</th><th>参考页面</th></tr></thead><tbody><tr><td>1</td><td>结构化 trace：步骤、请求 id、usage、工具参数与结果（脱敏）</td><td><code>loop.py</code> / <code>client.py</code></td><td>能从一次运行还原完整消息与费用；失败可归因</td><td><a href="/agent/05-evaluation-safety/02-tracing-observability.html">追踪与可观测性</a></td></tr><tr><td>2</td><td>可靠调用：错误分类、Retry-After、抖动、超时预算、降级</td><td><code>client.py</code></td><td>故障注入下重试次数与总时长受控</td><td><a href="/agent/05-evaluation-safety/03-reliability-ci.html">可靠性测试与 CI</a></td></tr><tr><td>3</td><td>写操作安全：审批阈值、幂等键、确认、审计</td><td><code>tools.py</code> / 循环 / 服务端</td><td>重复提交不产生二次副作用；越权被拒</td><td><a href="/agent/03-agent-runtime/08-durable-execution-hitl.html">人工审批与长任务</a></td></tr><tr><td>4</td><td>上下文治理：token 账本、按组裁剪、工具结果截断与卸载</td><td><code>loop.py</code></td><td>长任务不超窗；工具配对不破坏</td><td><a href="/agent/02-model-interface/04-context-engineering.html">上下文工程</a></td></tr><tr><td>5</td><td>真实沙箱：子进程/容器、只读挂载、网络与资源限额</td><td>工具执行层</td><td>越界读、写与命令执行在隔离环境中失败</td><td><a href="/agent/04-tools-environment/03-code-sandbox.html">代码执行沙箱</a></td></tr><tr><td>6</td><td>评测与回归：任务集、轨迹断言、多次试跑与门禁</td><td><code>tests/</code> 之外的评测目录</td><td>提示词/工具/模型改动有可比分数与失败样本</td><td><a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测</a></td></tr><tr><td>7</td><td>流式、取消、服务化与持久化</td><td>客户端 / 服务层</td><td>首字延迟、断线恢复、队列重启可续跑</td><td><a href="/agent/07-projects/05-deploy-container-service.html">容器化并上线</a></td></tr></tbody></table></div><p>这份骨架有几项已知边界，必须在交付时写清楚，而不是假装它们不存在：没有 token 预算与上下文裁剪，长任务会先撞上下文上限；没有 per-call 的重复调用闸门，<code>max_steps</code> 只是保险丝；只把 <code>finish_reason == &quot;length&quot;</code> 当作特殊停止原因，其他未知值按“有/无工具调用”处理，生产应按厂商枚举归一化（见<a href="/agent/02-model-interface/01-model-api-messages.html">模型 API 与消息协议</a>）；没有审批、幂等键与持久化；路径限制不是操作系统沙箱；没有并行工具调用；没有结构化 trace 与指标；<code>write_file</code> 是覆盖写且不保留历史版本。把这张“未做清单”贴在项目 README 里，比在事故后解释“这只是 Demo”有用得多。下一步若做研究助手或编码 Agent，可分别参考<a href="/agent/07-projects/02-research-assistant.html">带引用的研究助手</a>与<a href="/agent/07-projects/03-coding-agent.html">仓库级编码 Agent</a>，它们会在本骨架之上加检索、证据、工作区与测试循环。</p><h2 id="十、失效反例-循环为什么停不下来" tabindex="-1">十、失效反例：循环为什么停不下来 <a class="header-anchor" href="#十、失效反例-循环为什么停不下来" aria-label="Permalink to &quot;十、失效反例：循环为什么停不下来&quot;">​</a></h2><p><strong>现象</strong>：早期版本有两个“省事”的写法——工具里直接抛异常、循环写 <code>while True</code> 直到模型不再调用工具。上线后出现两类事故：其一，模型读一个不存在的文件，<code>FileNotFoundError</code> 冒泡导致进程退出，队列自动重试后任务从头开始，模型按原计划执行 <code>write_file</code>，覆盖了人工刚修订过的报告；其二，模型连续十几次用同样参数调用 <code>calculator</code>，每次都被同一个异常打断（队列重试后重来），既没有把错误回填给模型，也没有任何步数或费用上限，直到上游限流才停下。<strong>根因</strong>：把工具错误当系统错误、把“模型说完了”当唯一终止条件、把“重试”当恢复手段；没有结构化错误载荷、没有 <code>max_steps</code>、没有重复调用检测、写操作也没有幂等或审批。<strong>验证</strong>：用一个每轮都返回工具调用的 <code>ScriptedModel</code> 跑 <code>run_agent</code>，观察没有步数上限时脚本会被耗尽；用一个会抛异常的工具调用 <code>run_tool</code>，确认它返回 <code>tool_execution_failed</code> 而不是让进程崩溃；检查截断轮的测试是否确认没有写文件；再统计同一参数重复调用的次数与总步数。<strong>对策</strong>：<code>run_tool</code> 分层捕获——<code>ToolError</code> 映射为可控错误码，其他异常只回填类名；<code>max_steps</code> 作为硬上限；<code>length</code> 检查放在工具执行之前；提示词写清“失败最多重试一次”，并在调度层加重复检测；写操作加幂等键与审批；完整异常写入宿主日志；把上述场景固化为测试。本页的 <code>test_error_is_backfilled_and_agent_recovers</code>、<code>test_max_steps_stops_runaway_loop</code> 与 <code>test_length_finish_stops_before_executing_tools</code> 正是这三条防线的回归用例。</p><p>还有一类更隐蔽的“成功”：模型没有调用任何工具，直接回答“已读取并计算完成，结论已写入 summary.md”。循环看到没有工具调用，返回 <code>status=&quot;final&quot;</code>；如果评测只看最终文本，这条轨迹会被判为通过，实际文件根本没有写。<strong>根因</strong>是“模型停止”与“任务完成”被混为一谈，循环没有验证副作用与证据。<strong>验证</strong>：在测试或评测里检查文件是否存在、内容是否等于期望值，而不是只匹配回答文本；让模型在回答里引用订单号、文件路径或金额，然后回查。<strong>对策</strong>：把“终态验证”做成循环之后的断言或独立评分器——检查产物、调用记录与数据库状态；对必须调用工具的任务，在提示词与评测里要求“给出工具返回的依据”；必要时在循环里加“完成后检查产物，不满足则补一轮”的守卫。这个骨架为了保持最小，没有内置验证器，这正是接入真实业务前应补的第一项能力，具体方法见<a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测</a>。</p><h2 id="十一、检查清单" tabindex="-1">十一、检查清单 <a class="header-anchor" href="#十一、检查清单" aria-label="Permalink to &quot;十一、检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先离线跑通</strong>：8 个单元测试通过、<code>--demo</code> 完成 6 步并写出 <code>summary.md</code>，再配置真实 API。</li><li><strong>工具声明可校验</strong>：每个工具都有名字、描述、schema 与 <code>additionalProperties: false</code>；参数错时返回字段级 <code>details</code>。</li><li><strong>工具错误不冒泡</strong>：未知工具、参数错、越界、计算失败都变成 <code>{&quot;ok&quot;: false, …}</code>；未知异常只回填类名。</li><li><strong>危险能力被限制</strong>：路径限制在 workspace；计算器用 AST 白名单而非 <code>eval</code>；读写有大小上限。</li><li><strong>终止条件齐全</strong>：<code>max_steps</code>、<code>finish_reason=length</code>（执行前拦截）、无工具调用的 final 三条路径都有测试。</li><li><strong>消息协议正确</strong>：assistant 的 <code>tool_calls</code> 在前、对应 <code>tool</code> 结果在后；<code>arguments</code> 是 JSON 字符串；id 一一对应。</li><li><strong>错误能被模型看见</strong>：回填包含 code、message、details、hint、retryable；宿主日志保留完整堆栈但不回填敏感细节。</li><li><strong>失败可控</strong>：知道回填不等于自动重试；生产前补重复调用检测、写操作幂等与审批。</li><li><strong>测试隔离</strong>：测试重定向 <code>WORKSPACE_ROOT</code> 到临时目录并在 <code>tearDown</code> 恢复；不依赖网络与 API key。</li><li><strong>边界写清楚</strong>：token 预算、上下文裁剪、流式、沙箱、trace、评测与持久化都列在“下一步”，不把 Demo 当生产。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul><li><a href="/agent/02-model-interface/01-model-api-messages.html">模型 API 与消息协议</a>：messages 角色、tool_calls 配对、流式累加与停止原因归一化。</li><li><a href="/agent/02-model-interface/02-tool-calling-structured-output.html">工具调用与结构化输出</a>：schema 设计、参数校验、并行调用与错误码设计。</li><li><a href="/agent/02-model-interface/03-prompt-design-for-agents.html">Agent 的提示词设计</a>：本页 <code>SYSTEM_PROMPT</code> 的六层结构与停止条件从哪来。</li><li><a href="/agent/02-model-interface/04-context-engineering.html">上下文工程：窗口、压缩与子 Agent</a>：给骨架补 token 预算、裁剪与工具结果卸载。</li><li><a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环：感知、决策、行动、反馈</a>：主循环的状态机、预算与防死循环设计。</li><li><a href="/agent/04-tools-environment/03-code-sandbox.html">代码执行沙箱：隔离、限额与逃逸</a>：把工具执行从“路径检查”升级为真实隔离。</li><li><a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测：数据集、轨迹与回归门禁</a>：模型选择与任务成功的验证不靠单元测试。</li><li><a href="/agent/07-projects/05-deploy-container-service.html">实战：把 Agent 容器化并上线</a>：把这个骨架变成带队列、SSE 与监控的服务。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>以下资料用于支撑本页的协议、客户端、工具校验与循环实现；具体接口字段、模型名称、可用参数与计费方式会变化，以官方文档为准（截至 2026-12）。</p><ul><li><strong>A</strong> OpenAI 开发者文档：Chat Completions、function calling 与流式输出（<a href="https://platform.openai.com/docs">platform.openai.com/docs</a>，截至 2026-12 可访问）。<code>OpenAICompatClient</code> 的请求/响应形状按其公开格式改写作示意，具体字段与兼容性以官方为准。</li><li><strong>A</strong> Anthropic 开发者文档：Messages API 与 Tool use（<a href="https://docs.claude.com/">docs.claude.com</a>，截至 2026-12 可访问）。用于对照工具调用与结果回填在另一类协议中的形态。</li><li><strong>A</strong> Python 官方文档：<code>ast</code>、<code>pathlib</code>、<code>unittest</code>、<code>urllib.request</code>、<code>dataclasses</code>、<code>argparse</code>（<a href="https://docs.python.org/3/">docs.python.org/3</a>，Python 3.10+ 标准库）。本页代码只依赖这些模块，API 以所安装的 Python 版本文档为准。</li><li><strong>B</strong> Anthropic，<em>Building effective agents</em>（2024-12，<a href="https://www.anthropic.com/research/building-effective-agents">anthropic.com</a>）：简单优先、工具与循环分层、上下文隔离等工程原则。</li><li><strong>B</strong> OpenAI Cookbook：function calling 与 agent 相关示例（<a href="https://cookbook.openai.com/">cookbook.openai.com</a>，截至 2026-12 可访问）。用于了解工具声明与调用循环的常见实践。</li><li><strong>C</strong> Yao, S. 等，<em>ReAct: Synergizing Reasoning and Acting in Language Models</em>（arXiv:2210.03629，2022）：“推理—行动—观察”交替的循环范式，是本页主循环的思想背景。</li><li><strong>D</strong> 本页的约 350 行源码骨架（含测试约 430 行）、4 个工具、<code>max_steps=8</code>、16,000/32,000 字符上限、测试输出与 6 步离线回放均为工程示例；已用 Python 3.12 本地实测 8 个单元测试通过并跑通 <code>--demo</code>。真实模型的选择质量、延迟、费用与线上行为不在测试覆盖内。</li></ul><p><strong>边界声明</strong>：本页代码适合用来理解 Agent 的协议、循环与错误边界，不应未经加固直接用于生产。路径判断与 AST 白名单不是完整沙箱；模型输出不可信，所有写操作、外部通信与敏感数据访问都必须由宿主做权限、审批、幂等与审计。接入真实模型前，请核对所用厂商的官方文档、数据保留政策与配额；本页不推荐具体模型，也不承诺任何价格或性能。</p>`,63)])])}const _=o(a,[["render",r]]);export{p as __pageData,_ as default};
