import{_ as e,o,c as r,a6 as s}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"从零开发一个 MCP Server","description":"用一个资产台账服务走完 MCP Server 的开发闭环：工具与资源建模、Python SDK v2 代码骨架、stdio 运行、幂等写入、内存测试、错误分层、宿主接入与发布。","frontmatter":{"title":"从零开发一个 MCP Server","description":"用一个资产台账服务走完 MCP Server 的开发闭环：工具与资源建模、Python SDK v2 代码骨架、stdio 运行、幂等写入、内存测试、错误分层、宿主接入与发布。","outline":[2,3]},"headers":[],"relativePath":"agent/04-tools-environment/02-build-mcp-server.md","filePath":"agent/04-tools-environment/02-build-mcp-server.md","lastUpdated":1798074850000}'),n={name:"agent/04-tools-environment/02-build-mcp-server.md"};function d(a,t,c,i,u,l){return o(),r("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">Agent · 04 工具与执行环境 · 开发 MCP Server</div><h1>从零开发一个 MCP Server</h1><p class="doc-lead"> 读完协议再看示例，很容易写出“能列出工具、偶尔能调用”的演示服务；一到真实宿主里，却又遇到模型传错参数、写操作被重试两次、错误被吞成普通文本、换一个 SDK 版本 import 就失败。本页用一个内部 IT 资产台账服务为例，从“哪些能力值得暴露”讲到工具契约、数据层幂等、Python SDK v2 骨架、内存测试、错误与日志、宿主配置及发布；代码可运行、可改造，重点不是堆功能，而是让每次调用可校验、可重试、可审计。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-TOOL-02</span><span class="chip">维度：04 · 工具与执行环境</span><span class="chip tone-brand">对象：Python MCP Server · 示例项目</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-23</span></div></header><div class="callout key"><div class="callout-title">本页的六个交付物</div><ul><li><strong>三个工具、一个资源、一个提示词</strong>：分别对应模型查询、模型写入、应用读政策和用户选模板，不混用原语。</li><li><strong>Python SDK v2 骨架</strong>：<code>MCPServer</code>、类型提示生成 Schema、<code>@mcp.tool()</code>、<code>mcp.run()</code> 与 <code>uv</code> 打包；不依赖已过时的 FastMCP 导入路径。</li><li><strong>幂等写入</strong>：唯一 <code>idempotency_key</code>、事务内校验库存与扣减，重试不重复预留。</li><li><strong>可运行测试</strong>：内存 <code>Client</code> 覆盖正常、重试、库存不足与只读查询，不占端口、不起子进程。</li><li><strong>错误与观测</strong>：模型可恢复的 <code>ToolError</code>、协议级 <code>MCPError</code>、意外异常三者分流，日志与审计留在服务端。</li><li><strong>接入与发布</strong>：stdio 宿主配置、HTTP 调试、语义化版本与发布检查，避免把调试服务直接暴露到公网。</li></ul></div><h2 id="一、先定边界-什么值得做成工具" tabindex="-1">一、先定边界：什么值得做成工具 <a class="header-anchor" href="#一、先定边界-什么值得做成工具" aria-label="Permalink to &quot;一、先定边界：什么值得做成工具&quot;">​</a></h2><p>示例系统是一个内部 IT 资产台账：几类网络设备存在不同仓库，员工可以查询可借用量并预留。它足够小，却包含真实 Server 必须面对的三类动作：<strong>模型决定调用</strong>的只读查询、<strong>模型决定但不能立即执行</strong>的写入，以及<strong>应用或用户决定何时使用</strong>的政策文档和复核模板。</p><p>先做删减，而不是把后台管理接口逐个搬上来。后台有 20 多个 CRUD 接口，但本轮只暴露两个工具：<code>search_assets</code> 与 <code>reserve_asset</code>。理由如下：模型需要先看到有哪些资产、可用量多少，再做预留；单独的“按 ID 查详情”在本例的返回字段里已经覆盖；“修改资产名称”“删除资产”“批量导入”这类动作风险高、需要审批流和审计，不应由模型顺手调用；“列出所有仓库”可以作为未来分页工具，但不该把数据库全表一次性回灌。<strong>每个工具都应回答一个模型能理解的问题，而不是复刻一个 HTTP 路由。</strong></p><p>资源与提示词的判断也用同一把尺。<code>asset://policy/reservation</code> 是相对稳定的预留政策，由宿主决定是否放进上下文或让应用读取，适合做成 resource；<code>review_reservations</code> 是主管在界面上主动选择的复核模板，带一个站点参数，适合做成 prompt。如果把政策文档做成工具，模型可能在不需要时也调用；如果把复核模板塞成系统提示词，用户就失去了选择与版本控制。</p><div class="table-wrap"><table class="data"><caption>表 1 · 示例 Server 的需求拆分：原语选择、接口形态与拒绝的反模式</caption><thead><tr><th>需求</th><th>暴露为</th><th>签名 / URI 与返回</th><th>为什么</th><th>不采用的做法</th></tr></thead><tbody><tr><td>按名称或 SKU 查库存</td><td>tool（只读）</td><td><code>search_assets(keyword, status=None, limit=20)</code> 返回总数与最多 50 条摘要</td><td>模型按用户意图决定关键词；只读，可安全重试；返回有界</td><td>把整张 <code>assets</code> 表或全部字段暴露成无参工具</td></tr><tr><td>为员工预留设备</td><td>tool（写入、幂等）</td><td><code>reserve_asset(asset_id, requester, idempotency_key, quantity=1)</code></td><td>副作用明确；以业务意图键去重；库存校验与扣减在服务端完成</td><td>把“先查再改”拆成两个可被并发穿插的接口；在描述里写“请不要重复调用”</td></tr><tr><td>预留与审批政策</td><td>resource</td><td><code>asset://policy/reservation</code>，<code>text/markdown</code></td><td>相对稳定、由应用决定何时加载；可缓存、可版本化</td><td>把政策做成工具让模型自行“查一下”；或把整份政策硬编码进每个提示词</td></tr><tr><td>站点预留复核模板</td><td>prompt</td><td><code>review_reservations(site)</code> 返回一条用户消息</td><td>由用户显式选择并填参数；模板内容由 Server 维护</td><td>把模板当权限控制；或在模板中声称“可自动修改记录”</td></tr><tr><td>删除、改价、批量导入</td><td>本轮不暴露</td><td>由后台人工流程处理</td><td>高风险动作缺少完整审批与补偿设计时不交给模型</td><td>先把接口全暴露，再靠提示词约束</td></tr></tbody></table></div><h2 id="二、工具契约-描述、约束与写入语义" tabindex="-1">二、工具契约：描述、约束与写入语义 <a class="header-anchor" href="#二、工具契约-描述、约束与写入语义" aria-label="Permalink to &quot;二、工具契约：描述、约束与写入语义&quot;">​</a></h2><p>工具契约有三层，缺一层都会在真实使用中出问题。第一层是<strong>名称与描述</strong>，模型只看到这些文字和类型提示；第二层是<strong>输入 Schema</strong>，SDK 在函数执行前拒绝不合格参数；第三层是<strong>函数实现里的业务校验</strong>，它处理 Schema 表达不了的事情，例如“资产已退役”“库存不足”。三层各司其职：不能用描述代替校验，也不能指望模型读懂“quantity 不要超过可用量”就永远不越界。</p><p><code>search_assets</code> 的描述要告诉模型三件事：它查什么（名称或 SKU 子串）、返回什么（总数与含 <code>asset_id</code>、<code>available_qty</code>、<code>site</code> 的摘要）、结果不够时怎么办（收窄关键词或状态；上限 50 条）。参数层面，<code>keyword</code> 限制 1–64 字符，<code>limit</code> 限制 1–50，<code>status</code> 用 <code>Literal</code> 限定为两种状态；对这些约束的违反会由 SDK 在调用函数前转成模型可读的参数错误。<code>reserve_asset</code> 的 <code>asset_id</code> 用 <code>^AST-[0-9]{4}$</code> 约束，<code>quantity</code> 限制 1–10，<code>idempotency_key</code> 限制 8–64 字符，<code>requester</code> 不强制模型猜测，要求调用前从用户处获得。</p><p><strong>写入语义要由 Server 保证，而不是由模型保证。</strong> <code>reserve_asset</code> 同时做两件事：检查并扣减库存、记录预留。这两步必须在同一个事务里；否则两个并发请求都可能读到“还有 1 台”然后各扣一次。幂等也必须在 Server 侧实现：客户端为一次业务意图生成一个 <code>idempotency_key</code>，网络超时或宿主自动重试时复用同一个键；Server 以唯一约束保证该键只对应一条预留，重复请求返回原结果而不是再扣库存。这里的“同键不同参”需要特别处理：示例代码为简洁起见只按 key 命中返回原记录；生产实现应同时保存请求参数的规范化哈希，若同一 key 携带不同参数，应返回冲突错误而不是悄悄返回旧结果。</p><p>工具注解（annotations）只影响宿主交互，不构成保护。<code>search_assets</code> 标注 <code>read_only_hint=True, open_world_hint=False</code>，<code>reserve_asset</code> 标注 <code>read_only_hint=False, destructive_hint=False, idempotent_hint=True, open_world_hint=False</code>。宿主可以据此决定是否弹确认，但恶意客户端或配置错误的宿主可能完全忽略它们；因此预留前确认是 Host 的职责，库存、状态与幂等是 Server 的职责，二者不能互相替代。</p><h2 id="三、工程骨架-python-sdk-v2-与最小依赖" tabindex="-1">三、工程骨架：Python SDK v2 与最小依赖 <a class="header-anchor" href="#三、工程骨架-python-sdk-v2-与最小依赖" aria-label="Permalink to &quot;三、工程骨架：Python SDK v2 与最小依赖&quot;">​</a></h2><p>截至 2026-12，官方 Python SDK 的稳定主线是 2.x：<code>pip install &quot;mcp[cli]&quot;</code> 会安装 2.x；它实现了 2026-07-28 修订，并同时服务 2025-11-25 及更早的旧客户端。v2 相比 v1 有几个会让旧教程直接报错的改动：高层服务类由 <code>FastMCP</code> 更名为 <code>MCPServer</code>（导入路径 <code>from mcp.server import MCPServer</code>）；传输参数（<code>host</code>、<code>port</code>、<code>streamable_http_path</code> 等）从构造函数移到 <code>mcp.run(...)</code>；异常基类改为 <code>MCPError</code>，而“给模型看的工具错误”是 <code>ToolError</code>；结果的 Python 属性改为 snake_case（如 <code>is_error</code>、<code>structured_content</code>）。如果项目仍依赖 v1，应显式锁定 <code>mcp&amp;lt;2</code> 并暂时沿用 v1 文档；新项目建议直接按 v2 写，避免“照抄旧教程，导入即失败”。</p><p>下面的项目结构把“协议注册”“数据访问”“测试”分开。依赖只有官方 SDK 与测试工具；SQLite 为标准库，示例无需数据库服务。生产环境可将 SQLite 换成组织已有的数据库或 API，但工具层、校验与错误语义保持不变。</p><pre><code>asset-ledger-mcp/
├── pyproject.toml
├── src/asset_ledger/
│   ├── __init__.py
│   ├── db.py
│   └── server.py
└── tests/test_server.py
# pyproject.toml（版本下限按正文说明；实际发布前以所用 SDK 文档为准）
[project]
name = &quot;asset-ledger-mcp&quot;
version = &quot;0.3.0&quot;
description = &quot;Internal IT asset ledger exposed as an MCP server.&quot;
requires-python = &quot;&gt;=3.11&quot;
dependencies = [&quot;mcp[cli]&gt;=2,&lt;3&quot;]
[project.scripts]
asset-ledger-mcp = &quot;asset_ledger.server:main&quot;
[build-system]
requires = [&quot;hatchling&quot;]
build-backend = &quot;hatchling.build&quot;
[tool.hatch.build.targets.wheel]
packages = [&quot;src/asset_ledger&quot;]</code></pre><p><code>pyproject.toml</code> 之外还需要 <code>src/asset_ledger/__init__.py</code>（可以是空文件）。入口点 <code>asset-ledger-mcp</code> 指向 <code>main</code>，宿主因此可以用同一条命令启动 stdio 或 HTTP 模式；用模块方式 <code>python -m asset_ledger.server</code> 启动时也走同一个 <code>main</code>。注意 <code>mcp[cli]</code> 提供 Inspector 与 <code>mcp dev</code>，生产镜像可以只装 <code>mcp</code> 以减少攻击面；但开发和验收阶段建议保留 CLI，方便用 MCP Inspector 作为“真实宿主”观察生成的 Schema 和工具结果。</p><h2 id="四、数据层-约束、事务与幂等" tabindex="-1">四、数据层：约束、事务与幂等 <a class="header-anchor" href="#四、数据层-约束、事务与幂等" aria-label="Permalink to &quot;四、数据层：约束、事务与幂等&quot;">​</a></h2><p>示例数据库只有两张表：<code>assets</code> 保存资产与可用量，<code>reservations</code> 保存预留记录。约束不只写在 Python 里：可用量非负、数量为正、状态限定为两种值、预留的幂等键唯一，全部在 SQLite 的 <code>CHECK</code>、<code>UNIQUE</code> 与外键中再声明一次。这样即使将来有第二个写入入口，数据库仍守住不变量。</p><pre><code># src/asset_ledger/db.py
from __future__ import annotations
import sqlite3
SCHEMA = &quot;&quot;&quot;
CREATE TABLE IF NOT EXISTS assets (
    asset_id      TEXT PRIMARY KEY,
    sku           TEXT NOT NULL,
    name          TEXT NOT NULL,
    status        TEXT NOT NULL CHECK (status IN (&#39;in_stock&#39;, &#39;retired&#39;)),
    available_qty INTEGER NOT NULL CHECK (available_qty &gt;= 0),
    site          TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS reservations (
    reservation_id  TEXT PRIMARY KEY,
    asset_id        TEXT NOT NULL REFERENCES assets(asset_id),
    quantity        INTEGER NOT NULL CHECK (quantity &gt; 0),
    requester       TEXT NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    created_at      TEXT NOT NULL
);
&quot;&quot;&quot;
SEED = [
    (&quot;AST-0001&quot;, &quot;GW-100&quot;, &quot;Edge gateway GW-100&quot;, &quot;in_stock&quot;, 6, &quot;华东&quot;),
    (&quot;AST-0002&quot;, &quot;GW-200&quot;, &quot;Edge gateway GW-200&quot;, &quot;in_stock&quot;, 2, &quot;华北&quot;),
    (&quot;AST-0003&quot;, &quot;SW-24P&quot;, &quot;24-port switch&quot;, &quot;in_stock&quot;, 12, &quot;华东&quot;),
    (&quot;AST-0004&quot;, &quot;GW-100&quot;, &quot;Edge gateway GW-100&quot;, &quot;retired&quot;, 0, &quot;华南&quot;),
]
def init_db(path: str) -&gt; None:
    con = sqlite3.connect(path)
    try:
        con.executescript(SCHEMA)
        con.executemany(
            &quot;INSERT OR IGNORE INTO assets(asset_id, sku, name, status, available_qty, site) &quot;
            &quot;VALUES (?, ?, ?, ?, ?, ?)&quot;,
            SEED,
        )
        con.commit()
    finally:
        con.close()
if __name__ == &quot;__main__&quot;:
    init_db(&quot;assets.db&quot;)</code></pre><p>写入路径的关键在 <code>server.py</code> 里的 <code>reserve_asset</code>。它先用 <code>BEGIN IMMEDIATE</code> 取得写事务锁，再依次做三件事：按 <code>idempotency_key</code> 查已有预留，若已存在则回滚并直接返回 <code>reused: true</code>；读取资产状态与可用量并做业务判断；在事务内插入预留并扣减库存，最后提交。业务失败（资产不存在、已退役、库存不足）抛 <code>ToolError</code>，携带模型可以据此调整请求的说明；其他未预期异常回滚后原样抛出，由 SDK 转成脱敏的工具错误并在服务端记录 traceback。</p><div class="callout warn"><div class="callout-title">幂等键的两个前提</div><p>第一，<strong>键由业务意图决定，不由单次 HTTP 尝试决定</strong>：宿主或 Agent 循环在同一业务动作重试时应复用同一个键；一次新的预留必须生成新键。第二，<strong>同键必须代表同参</strong>：上例为保持骨架短小，只按键返回旧记录；生产实现要保存请求参数哈希，键相同但参数不同应返回冲突（对应 HTTP 语义可视为 409，工具侧用可读错误），否则用户改数量重试会拿到旧结果却以为已更新。</p></div><h2 id="五、注册工具、资源与提示词" tabindex="-1">五、注册工具、资源与提示词 <a class="header-anchor" href="#五、注册工具、资源与提示词" aria-label="Permalink to &quot;五、注册工具、资源与提示词&quot;">​</a></h2><p>SDK 的高层注册把三件事绑在一起：函数签名生成 <code>inputSchema</code>，返回类型注解生成 <code>outputSchema</code>，docstring 成为 <code>description</code>。因此这个文件里的类型提示与描述是<strong>面向模型的契约</strong>，不是普通注释：<code>Annotated[..., Field(...)]</code> 里的 <code>min_length</code>、<code>ge</code>、<code>le</code>、<code>pattern</code>、<code>description</code> 会进入 Schema；返回 <code>dict[str, object]</code> 时 SDK 不额外包一层 <code>result</code>，<code>structuredContent</code> 就是该字典本身；返回标量或列表时则会包成 <code>{&quot;result&quot;: ...}</code>。把返回类型写成笼统的 <code>dict</code> 或没写类型注解的类，可能让 <code>outputSchema</code> 缺失或在运行时才暴露问题。</p><p><code>@mcp.tool()</code>、<code>@mcp.resource(uri, mime_type=...)</code>、<code>@mcp.prompt(title=...)</code> 都支持直接同步函数；SDK 会把同步工具放到工作线程执行，避免阻塞事件循环，I/O 密集的工具也可以声明为 <code>async def</code>。资源与提示词的函数体只在被读取或渲染时运行，<code>resources/list</code>、<code>prompts/list</code> 不会触发它们。</p><pre><code># src/asset_ledger/server.py
from __future__ import annotations
import os
import sqlite3
from datetime import datetime, timezone
from typing import Annotated, Literal
from pydantic import Field
from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import ToolAnnotations
mcp = MCPServer(
    &quot;asset-ledger&quot;,
    instructions=(
        &quot;Internal IT asset ledger. Call search_assets before reserve_asset. &quot;
        &quot;A reservation is a write: ask the user to confirm requester and quantity, &quot;
        &quot;and reuse the same idempotency_key when retrying.&quot;
    ),
)
def _db_path() -&gt; str:
    return os.environ.get(&quot;ASSET_DB_PATH&quot;, &quot;assets.db&quot;)
def _rows(sql: str, params: tuple[object, ...] = ()) -&gt; list[dict[str, object]]:
    con = sqlite3.connect(_db_path(), timeout=5)
    con.row_factory = sqlite3.Row
    try:
        return [dict(row) for row in con.execute(sql, params).fetchall()]
    finally:
        con.close()
@mcp.tool(
    title=&quot;Search assets&quot;,
    annotations=ToolAnnotations(read_only_hint=True, open_world_hint=False),
)
def search_assets(
    keyword: Annotated[str, Field(min_length=1, max_length=64, description=&quot;Name or SKU substring, e.g. GW-100.&quot;)],
    status: Literal[&quot;in_stock&quot;, &quot;retired&quot;] | None = None,
    limit: Annotated[int, Field(ge=1, le=50, description=&quot;Page size, 1-50.&quot;)] = 20,
) -&gt; dict[str, object]:
    &quot;&quot;&quot;Find IT assets in the internal ledger by name or SKU.
    Returns the total match count and a page of assets with asset_id, sku, name,
    status, available_qty and site. Pass an asset_id to reserve_asset. Results are
    capped at 50 rows; narrow the keyword or status filter if total is larger.
    &quot;&quot;&quot;
    where = &quot;(name LIKE ? OR sku LIKE ?)&quot;
    params: list[object] = [f&quot;%{keyword}%&quot;, f&quot;%{keyword}%&quot;]
    if status is not None:
        where += &quot; AND status = ?&quot;
        params.append(status)
    items = _rows(
        f&quot;SELECT asset_id, sku, name, status, available_qty, site FROM assets &quot;
        f&quot;WHERE {where} ORDER BY asset_id LIMIT ?&quot;,
        (*params, limit),
    )
    total = _rows(f&quot;SELECT COUNT(*) AS n FROM assets WHERE {where}&quot;, tuple(params))[0][&quot;n&quot;]
    return {&quot;total&quot;: total, &quot;returned&quot;: len(items), &quot;items&quot;: items}
@mcp.tool(
    title=&quot;Reserve asset&quot;,
    annotations=ToolAnnotations(
        read_only_hint=False,
        destructive_hint=False,
        idempotent_hint=True,
        open_world_hint=False,
    ),
)
def reserve_asset(
    asset_id: Annotated[str, Field(pattern=r&quot;^AST-[0-9]{4}$&quot;, description=&quot;Asset ID returned by search_assets.&quot;)],
    requester: Annotated[str, Field(min_length=2, max_length=40, description=&quot;Full name shown on the reservation.&quot;)],
    idempotency_key: Annotated[str, Field(min_length=8, max_length=64, description=&quot;Client-generated key; reuse it when retrying the same reservation.&quot;)],
    quantity: Annotated[int, Field(ge=1, le=10, description=&quot;Units to reserve, 1-10.&quot;)] = 1,
) -&gt; dict[str, object]:
    &quot;&quot;&quot;Reserve in-stock units of one asset for a named requester.
    Writes a reservation and decrements available stock. Idempotent per
    idempotency_key: retrying the same reservation returns reused=true and does
    not decrement stock again. Raises a tool error if the asset is unknown,
    retired, or has too few units so the model can adjust the request.
    &quot;&quot;&quot;
    con = sqlite3.connect(_db_path(), timeout=5)
    con.row_factory = sqlite3.Row
    try:
        con.execute(&quot;BEGIN IMMEDIATE&quot;)
        prior = con.execute(
            &quot;SELECT reservation_id, asset_id, quantity, requester &quot;
            &quot;FROM reservations WHERE idempotency_key = ?&quot;,
            (idempotency_key,),
        ).fetchone()
        if prior is not None:
            con.rollback()
            return {&quot;reused&quot;: True, **dict(prior)}
        asset = con.execute(
            &quot;SELECT status, available_qty FROM assets WHERE asset_id = ?&quot;, (asset_id,)
        ).fetchone()
        if asset is None:
            raise ToolError(f&quot;Unknown asset_id {asset_id}. Call search_assets first.&quot;)
        if asset[&quot;status&quot;] != &quot;in_stock&quot;:
            raise ToolError(f&quot;Asset {asset_id} is {asset[&#39;status&#39;]} and cannot be reserved.&quot;)
        if asset[&quot;available_qty&quot;] &lt; quantity:
            raise ToolError(
                f&quot;Only {asset[&#39;available_qty&#39;]} unit(s) of {asset_id} are available; &quot;
                &quot;lower quantity or choose another asset.&quot;
            )
        reservation_id = f&quot;RSV-{idempotency_key[:8].upper()}&quot;
        con.execute(
            &quot;INSERT INTO reservations(reservation_id, asset_id, quantity, requester, &quot;
            &quot;idempotency_key, created_at) VALUES (?, ?, ?, ?, ?, ?)&quot;,
            (
                reservation_id,
                asset_id,
                quantity,
                requester,
                idempotency_key,
                datetime.now(timezone.utc).isoformat(timespec=&quot;seconds&quot;),
            ),
        )
        con.execute(
            &quot;UPDATE assets SET available_qty = available_qty - ? WHERE asset_id = ?&quot;,
            (quantity, asset_id),
        )
        con.commit()
        return {
            &quot;reused&quot;: False,
            &quot;reservation_id&quot;: reservation_id,
            &quot;asset_id&quot;: asset_id,
            &quot;quantity&quot;: quantity,
            &quot;requester&quot;: requester,
        }
    except Exception:
        con.rollback()
        raise
    finally:
        con.close()
@mcp.resource(&quot;asset://policy/reservation&quot;, mime_type=&quot;text/markdown&quot;)
def reservation_policy() -&gt; str:
    &quot;&quot;&quot;The reservation and approval policy for the IT asset ledger.&quot;&quot;&quot;
    return (
        &quot;# Reservation policy\\n\\n&quot;
        &quot;- Reserve only in-stock assets and only after requester and quantity are confirmed.\\n&quot;
        &quot;- A reservation holds stock for 24 hours; reuse the same idempotency_key on retry.\\n&quot;
        &quot;- Retired assets cannot be reserved; escalate to IT procurement instead.\\n&quot;
    )
@mcp.prompt(title=&quot;Reservation review&quot;)
def review_reservations(site: str) -&gt; str:
    &quot;&quot;&quot;Review reservations at one site for stale holds and missing requesters.&quot;&quot;&quot;
    return (
        f&quot;Review all reservations at site {site}. Report reservation ID, asset ID, &quot;
        &quot;quantity, requester and age for each. Flag holds older than 24 hours and &quot;
        &quot;records without a named requester. Do not modify reservations; return a table.&quot;
    )
def main() -&gt; None:
    if os.environ.get(&quot;MCP_TRANSPORT&quot;) == &quot;streamable-http&quot;:
        mcp.run(transport=&quot;streamable-http&quot;, host=&quot;127.0.0.1&quot;, port=3001)
    else:
        mcp.run()  # 默认 stdio
if __name__ == &quot;__main__&quot;:
    main()</code></pre><p>这段代码刻意没有把认证与业务审批塞进工具函数：它假设宿主只把令牌授予合适的调用者，且宿主在写入前完成用户确认；工具函数自己守住“有库存、状态可用、幂等扣减”。若服务要直接对多租户开放，需要在此之上增加按调用者身份的行级授权（例如只允许预留本部门站点资产）、速率限制与审计。MCP 的 HTTP 授权框架负责“谁可以访问这个 Server”，不负责“这个用户能不能预留这台设备”，后者仍要在实现中做。</p><h2 id="六、测试-内存-client、负例与-stdio-冒烟" tabindex="-1">六、测试：内存 Client、负例与 stdio 冒烟 <a class="header-anchor" href="#六、测试-内存-client、负例与-stdio-冒烟" aria-label="Permalink to &quot;六、测试：内存 Client、负例与 stdio 冒烟&quot;">​</a></h2><p>SDK v2 的 <code>Client</code> 除了连接 URL 或启动 stdio 子进程，还可以直接接收服务端对象做内存内测试，类似 FastAPI 的 <code>TestClient</code>。它默认按“时代中立”的方式先探测现代协议，必要时回退；没有端口、没有子进程，测试速度快，也能让错误与返回结构对齐真实客户端。下面四个断言覆盖了核心路径：只读查询能找到正确资产、首次预留扣减库存、同键重试不重复扣减、库存不足时返回模型可读的错误。</p><pre><code># tests/test_server.py
import pytest
from mcp import Client
from asset_ledger import db
from asset_ledger.server import mcp
@pytest.fixture
def anyio_backend():
    return &quot;asyncio&quot;
@pytest.fixture
def database(tmp_path, monkeypatch):
    path = tmp_path / &quot;assets.db&quot;
    db.init_db(str(path))
    monkeypatch.setenv(&quot;ASSET_DB_PATH&quot;, str(path))
    return path
@pytest.mark.anyio
async def test_search_reserve_and_idempotent_retry(database):
    async with Client(mcp) as client:
        found = await client.call_tool(
            &quot;search_assets&quot;, {&quot;keyword&quot;: &quot;GW-100&quot;, &quot;status&quot;: &quot;in_stock&quot;}
        )
        assert found.is_error is False
        assert found.structured_content[&quot;total&quot;] == 1
        asset_id = found.structured_content[&quot;items&quot;][0][&quot;asset_id&quot;]
        args = {
            &quot;asset_id&quot;: asset_id,
            &quot;requester&quot;: &quot;Li Wei&quot;,
            &quot;idempotency_key&quot;: &quot;ops-2026-1201-01&quot;,
            &quot;quantity&quot;: 2,
        }
        first = await client.call_tool(&quot;reserve_asset&quot;, args)
        assert first.is_error is False
        assert first.structured_content[&quot;reused&quot;] is False
        retry = await client.call_tool(&quot;reserve_asset&quot;, args)
        assert retry.is_error is False
        assert retry.structured_content[&quot;reused&quot;] is True
        assert retry.structured_content[&quot;reservation_id&quot;] == first.structured_content[&quot;reservation_id&quot;]
        still = await client.call_tool(
            &quot;search_assets&quot;, {&quot;keyword&quot;: &quot;GW-100&quot;, &quot;status&quot;: &quot;in_stock&quot;}
        )
        assert still.structured_content[&quot;items&quot;][0][&quot;available_qty&quot;] == 4
        too_many = await client.call_tool(
            &quot;reserve_asset&quot;,
            {
                &quot;asset_id&quot;: asset_id,
                &quot;requester&quot;: &quot;Li Wei&quot;,
                &quot;idempotency_key&quot;: &quot;ops-2026-1201-02&quot;,
                &quot;quantity&quot;: 5,
            },
        )
        assert too_many.is_error is True
        assert &quot;Only 4 unit(s)&quot; in too_many.content[0].text</code></pre><p>测试环境用 <code>tmp_path</code> 与 <code>monkeypatch.setenv</code> 隔离数据库，避免测试污染默认 <code>assets.db</code>。<code>pytest</code> 通过 anyio 运行异步用例；<code>mcp</code> 依赖自带 anyio，开发依赖只需额外安装 <code>pytest</code>。若团队偏好显式快照，可在锁定版本后用 <code>inline-snapshot</code> 对完整结果做断言，但不要对连接级元数据（例如 <code>_meta</code> 中的 <code>serverInfo</code> 或时间戳）做脆弱的整对象相等比较；内存 Client 的默认元数据行为也可能随 SDK 版本变化。</p><div class="table-wrap"><table class="data"><caption>表 2 · 测试层次与应断言的内容</caption><thead><tr><th>层次</th><th>验证什么</th><th>本例中的用例</th><th>失败时说明什么</th></tr></thead><tbody><tr><td>工具单测/内存集成</td><td>Schema 生成、正常返回、副作用、幂等、业务错误</td><td>上面的 <code>test_search_reserve_and_idempotent_retry</code></td><td>注册、校验或事务逻辑出错；先在此定位，不要直接上真宿主</td></tr><tr><td>参数约束负例</td><td>非法 <code>asset_id</code>、超限 <code>quantity</code>、缺失必填项</td><td>传 <code>quantity=99</code> 或 <code>asset_id=&quot;abc&quot;</code>，应得 <code>is_error=True</code> 且函数未执行</td><td>Schema 未生成或类型注解不正确；模型重试也无法修复，需要改契约</td></tr><tr><td>stdio 启动冒烟</td><td>子进程能启动、stdout 无杂讯、<code>server/discover</code> 与 <code>tools/list</code> 正常应答</td><td>用 <code>mcp dev</code> 或真实宿主配置连接，查看 Inspector 的 Tools 列表</td><td>入口点、环境变量、日志写错通道或打包路径有问题</td></tr><tr><td>HTTP 安全冒烟</td><td>无效 <code>Origin</code> 被拒绝；协议版本头与请求体不一致被拒绝；未授权请求被拒绝</td><td>在集成环境发带错误 <code>Origin</code>、错误 <code>MCP-Protocol-Version</code> 的 POST</td><td>部署或网关配置遗漏；不要把本地无鉴权调试端口暴露到公网</td></tr><tr><td>验收/模型在环</td><td>模型能否正确选择工具、处理 <code>ToolError</code> 并完成多步任务</td><td>“为李伟预留 2 台华东的 GW-100” 端到端任务与拒绝/取消分支</td><td>描述不清、返回信息不足或宿主审批流程问题，不是单测能替代的</td></tr></tbody></table></div><p>stdio 冒烟测试的现实做法是让真实宿主启动服务器再通过 MCP Inspector 观察：开发期运行 <code>uv run mcp dev src/asset_ledger/server.py</code>，Inspector 会像宿主一样拉起子进程、通过 stdio 交换 JSON-RPC，并展示自动生成的参数表单。注意 <code>mcp dev</code> 依赖 Node.js 的 <code>npx</code>；在没有 Node 的 CI 环境里，可以用内存测试覆盖业务逻辑，再用 SDK 的 <code>Client</code> 连接 <code>StdioServerParameters</code> 启动子进程做协议冒烟。不要把调试用的 <code>print</code> 留在工具函数里：SDK 会尽量把服务期写入 stdout 的输出转往 stderr，但启动早期和子进程产生的 stdout 仍可能污染协议通道，日志统一交给 <code>logging</code>。</p><h2 id="七、错误、日志与可观测性" tabindex="-1">七、错误、日志与可观测性 <a class="header-anchor" href="#七、错误、日志与可观测性" aria-label="Permalink to &quot;七、错误、日志与可观测性&quot;">​</a></h2><p>SDK v2 对异常做了三类分流，选错类别会直接影响模型能否自我纠正。第一种是参数 Schema 校验失败：SDK 在函数执行前拒绝，模型收到 <code>is_error=True</code> 的错误说明，可以改参数重试。第二种是工具执行失败：函数显式抛 <code>ToolError</code>，结果是 <code>is_error=True</code>，内容带回给模型；这类错误应由模型看到并有机会恢复。第三种是协议级错误：抛 <code>MCPError</code>，整个请求以 JSON-RPC 错误返回，模型看不到结果，通常用于客户端缺能力、请求本身不合法等“模型再聪明也修不了”的情况。其他未捕获异常会被 SDK 当作崩溃：模型只看到 <code>Error executing tool &amp;lt;name&amp;gt;</code>，完整 traceback 记到服务端日志。最危险的做法是 <code>except Exception</code> 后返回一段普通字符串——它会让模型以为调用成功。</p><div class="table-wrap"><table class="data"><caption>表 3 · 错误类型、抛出方式与可见性</caption><thead><tr><th>场景</th><th>产生方式</th><th>线上形状</th><th>模型看到什么</th><th>服务端记录</th></tr></thead><tbody><tr><td>参数不合法</td><td>Schema 校验（Field 约束、缺必填项）</td><td><code>is_error=True</code> 的工具结果</td><td>具体字段与规则，可据此改参数</td><td>一般无需告警；统计校验失败率</td></tr><tr><td>业务执行失败</td><td>函数抛 <code>ToolError</code></td><td><code>is_error=True</code> 的工具结果</td><td>例如“仅剩 4 台”；模型可降低数量或换资产</td><td>INFO 日志，无 traceback</td></tr><tr><td>请求本身应被拒绝</td><td>函数抛 <code>MCPError</code></td><td>JSON-RPC <code>error</code>，无 <code>result</code></td><td>看不到；由宿主处理</td><td>按协议错误记录并关联请求</td></tr><tr><td>代码缺陷/依赖故障</td><td>其他异常（数据库断开、KeyError 等）</td><td><code>is_error=True</code>，但文案脱敏</td><td>只知工具执行失败，不含内部细节</td><td>ERROR 日志含完整 traceback；用于告警</td></tr></tbody></table></div><p>日志与审计要分开。运行日志写给排障者，用 <code>logging</code> 输出到 stderr，记录请求 id、工具名、参数摘要（脱敏、截断）、耗时、结果状态与异常堆栈；审计写给合规与业务，记录调用主体、审批记录、业务对象 id、参数哈希与结果摘要，写入只追加、可检索的存储。不要把访问令牌、<code>idempotency_key</code> 之外的敏感参数或完整结果行打进普通日志；不要把服务端堆栈放进给模型的错误文本。SDK v2 文档说明内置了 OpenTelemetry 中间件，每个请求会产生服务端 span，配置导出器后可接入已有追踪系统；协议还在 <code>_meta</code> 中保留 W3C Trace Context 键（<code>traceparent</code>、<code>tracestate</code>、<code>baggage</code>）用于跨客户端与服务器传播。上线前应验证脱敏规则，而不是默认“trace 会自动安全”。</p><h2 id="八、运行、宿主接入与发布" tabindex="-1">八、运行、宿主接入与发布 <a class="header-anchor" href="#八、运行、宿主接入与发布" aria-label="Permalink to &quot;八、运行、宿主接入与发布&quot;">​</a></h2><p>开发期有两种启动方式。stdio 模式下，宿主负责启动子进程并通过标准流通信，手动运行时它会安静地等待 stdin，因此日常调试更推荐 Inspector；Streamable HTTP 模式适合本机调试或部署到受控网关之后，应只绑定 <code>127.0.0.1</code> 并配合 TLS、鉴权与 <code>Origin</code> 校验。下例的宿主配置展示了“命令 + 参数 + 环境变量”这一通用形态；不同宿主的字段名与安装方式不同，例如部分宿主通过 <code>mcp install</code> 写入 Claude Desktop 配置，其他宿主使用自己的配置文件或界面，具体以宿主文档为准。配置中绝对不要写入真实令牌，使用宿主的密钥引用或操作系统凭据库。</p><pre><code>{
  &quot;mcpServers&quot;: {
    &quot;asset-ledger&quot;: {
      &quot;command&quot;: &quot;uv&quot;,
      &quot;args&quot;: [&quot;--directory&quot;, &quot;/opt/asset-ledger-mcp&quot;, &quot;run&quot;, &quot;asset-ledger-mcp&quot;],
      &quot;env&quot;: {
        &quot;ASSET_DB_PATH&quot;: &quot;/var/lib/asset-ledger/assets.db&quot;
      }
    }
  }
}</code></pre><pre><code># 开发环境（Python 3.11+；以下为 Unix shell 示意，Windows 用等价命令）
uv venv
uv pip install -e .
uv pip install pytest
# 初始化演示库；服务默认走 stdio，由宿主启动
python -m asset_ledger.db
uv run mcp dev src/asset_ledger/server.py
# 本机 Streamable HTTP 调试（仅绑定 127.0.0.1；对外必须加鉴权与 TLS）
MCP_TRANSPORT=streamable-http uv run asset-ledger-mcp
# 测试与构建
pytest -q
uv build                 # 生成 dist/*.whl 与 dist/*.tar.gz
uv publish               # 默认发往 PyPI；私有索引的 URL 与凭据以 uv/索引文档为准</code></pre><p>发布前把“能跑”提升为“可被依赖”。版本号遵循语义化版本：新增工具、增加可选参数、放宽输入约束通常是兼容变更；删除或重命名工具、把可选参数改为必填、收紧 Schema、改变返回字段或默认行为属于破坏性变更，需要主版本升级、迁移说明与至少一个版本的弃用期。发布物应包含锁定 SDK 主版本、可复现构建、<code>CHANGELOG</code> 与工具清单；使用容器分发时，对基础镜像与依赖清单做漏洞扫描并固定摘要，不要用可变标签。发布到组织私有索引后，在干净环境中按宿主配置的真实启动命令做一次冒烟，确认不依赖你本机 shell 的环境变量、当前目录或未提交的数据库文件。若要把服务做成远程多租户 HTTP 服务，还需要按<a href="/agent/04-tools-environment/01-mcp-protocol.html">上一页</a>的授权与传输要求实现鉴权、限流、审计与部署，而不是把本地端口直接映射出去。</p><h2 id="九、失效反例-一次超时重试如何变成两笔预留" tabindex="-1">九、失效反例：一次超时重试如何变成两笔预留 <a class="header-anchor" href="#九、失效反例-一次超时重试如何变成两笔预留" aria-label="Permalink to &quot;九、失效反例：一次超时重试如何变成两笔预留&quot;">​</a></h2><p><strong>现象。</strong> 用户要求为李伟预留 2 台华东的 GW-100。首次调用 <code>reserve_asset</code> 在服务端已经提交事务，但响应在网络层超时；宿主按通用重试策略重新调用了同一个工具。结果库存从 6 变成 2 而不是 4，预留表里出现两条相同申请人的记录，用户界面上也显示两块占位。更糟的是，另一笔超额请求返回的是普通文本“库存不足，请减少数量”，<code>is_error</code> 为 <code>false</code>，模型把这条文本当成成功结果汇报给用户，既没有降量重试，也没有提示未预留成功。</p><p><strong>根因。</strong> 两处设计缺口叠加。第一，工具调用被当作“最多一次”，但宿主与模型都在“至少一次”的重试假设下运行；服务端没有幂等键，每次重试都再次插入并扣减。第二，把业务失败写成了普通成功文本，模型无法区分“执行成功”和“执行失败”。这两个问题都不会在单次手工调用中出现，却会在网络抖动、宿主重试或模型自我纠正时稳定复现。</p><p><strong>验证。</strong> 在测试环境重复发送同一业务请求（同一数量、同一申请人），用相同或不同的 <code>idempotency_key</code> 各测一次：不同键时预留表出现两行、可用量减少 4；相同键时第二行被唯一约束挡住并返回旧记录、可用量只减少 2。再把库存设为小于请求量，观察旧实现的返回是 <code>is_error=false</code> 的普通文本，新实现是 <code>is_error=true</code> 且含“仅剩 4 台”的说明。日志里还能看到首次请求已在服务端提交、但客户端记录为超时的分叉，这解释了重复的来源。</p><p><strong>对策。</strong> 宿主为每个业务意图生成 <code>idempotency_key</code>，同一动作重试时复用；服务端以唯一约束、单事务结算和“同键同参”检查保证幂等；所有可恢复的业务失败使用 <code>ToolError</code>，并让错误文本包含可用于下一步的参数信息；为参数校验失败、业务失败、意外异常分别建立指标与告警。测试必须覆盖重复调用、并发调用（或至少数据库层的并发写测试）、库存边界与“同键不同参”的冲突，而不是只测一次成功路径。</p><h2 id="十、检查清单" tabindex="-1">十、检查清单 <a class="header-anchor" href="#十、检查清单" aria-label="Permalink to &quot;十、检查清单&quot;">​</a></h2><ol class="steps"><li><strong>工具做减法</strong>：只暴露模型完成任务所需的少量工具；高风险管理接口不随手暴露；每个工具只回答一类问题。</li><li><strong>描述可执行</strong>：说明输入是什么、返回什么、何时该用与何时不该用；不写“请保证不传错”这类无法执行的要求。</li><li><strong>约束进 Schema</strong>：长度、范围、枚举、格式写进类型与 <code>Field</code>；返回类型明确，确保生成 <code>outputSchema</code>。</li><li><strong>业务校验在函数内</strong>：状态、库存、所有权、幂等冲突不能只靠描述；失败时不给未提交的脏状态。</li><li><strong>写入可重试</strong>：幂等键唯一、同键同参、事务内完成校验与扣减；宿主重试复用键，新意图生成新键。</li><li><strong>错误分流正确</strong>：模型能改的参数与业务错误用 <code>ToolError</code>；请求级错误用 <code>MCPError</code>；未预期异常交给 SDK 脱敏并记日志。</li><li><strong>通道干净</strong>：stdout 只走协议消息，日志走 stderr/Otel；退出跟随 stdin EOF；取消有明确处理和测试。</li><li><strong>数据隔离</strong>：测试用临时库；生产数据库账号最小权限；环境变量与密钥不写进仓库和工具描述。</li><li><strong>测试分层</strong>：内存 Client 覆盖正常、负例、幂等与边界；Inspector 验证 Schema 与 stdio；HTTP 层测试 Origin、版本头与鉴权。</li><li><strong>审计与脱敏</strong>：记录调用主体、工具名、参数摘要、结果摘要、审批与耗时；日志和 trace 不泄露令牌与敏感行。</li><li><strong>宿主接入显式</strong>：命令、参数、环境与工作目录固定；宿主写入前确认；服务端的只读/破坏性提示如实标注但不是权限。</li><li><strong>发布可回滚</strong>：语义化版本、SDK 主版本锁定、变更日志、干净环境冒烟、镜像摘要固定；破坏性变更提前公告。</li></ol><h2 id="相关阅读" tabindex="-1">相关阅读 <a class="header-anchor" href="#相关阅读" aria-label="Permalink to &quot;相关阅读&quot;">​</a></h2><ul><li>协议本身、2026-07-28 修订与授权要求见<a href="/agent/04-tools-environment/01-mcp-protocol.html">MCP 协议：工具、资源与提示</a>；工具粒度与错误文案的一般原则见<a href="/agent/03-agent-runtime/02-tool-design.html">工具设计：Schema、粒度、错误与幂等</a>。</li><li>工具拿到代码后在哪里执行、如何限额，见<a href="/agent/04-tools-environment/03-code-sandbox.html">代码执行沙箱：隔离、限额与逃逸</a>；对外部署的鉴权与多租户见<a href="/agent/06-production/02-auth-multitenancy-permissions.html">鉴权、多租户与权限模型</a>。</li><li>把服务封装为容器并上线，见<a href="/agent/07-projects/05-deploy-container-service.html">实战：把 Agent 容器化并上线</a>；一次运行的完整调用链追踪见<a href="/agent/05-evaluation-safety/02-tracing-observability.html">追踪与可观测性：把一次运行摊开</a>。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页按截至 2026-12 的公开资料整理，示例使用 Python SDK v2 的高层 API 与 SQLite 标准库。SDK 的装饰器签名、导入路径、返回值包装与默认行为可能随次版本变化；示例的资产、库存、预留与价格均为虚构演示数据，不是任何真实系统或计费标准的反映。</p><ul><li>（A 级）Model Context Protocol 官方规范，2026-07-28 修订（modelcontextprotocol.io/specification/2026-07-28）：Tools、Resources、Prompts、Transports（stdio、Streamable HTTP）、Authorization、Versioning 与 Changelog。用于工具定义、结果形状、错误分流、幂等与协议版本约束；字段以官方 schema 为准。</li><li>（A 级）MCP Python SDK v2 官方文档（py.sdk.modelcontextprotocol.io/v2/）：What&#39;s new in v2、Tools、Structured Output、Resources、Prompts、Handling Errors、Testing、Running your server。用于 <code>MCPServer</code>、<code>ToolError</code>/<code>MCPError</code>、内存 <code>Client</code>、<code>mcp.run()</code> 与打包配置；具体 API 以所装版本为准。</li><li>（A 级）MCP TypeScript SDK v2 文档（ts.sdk.modelcontextprotocol.io/v2/）与 MCP 官方 Python SDK 仓库发布说明（github.com/modelcontextprotocol/python-sdk/releases）。用于核对 v2 稳定主线、v1 维护线与协议版本对应关系；不涉及本页示例的具体实现细节。</li><li>（A 级）SQLite 官方文档：Transactions、CREATE TABLE、Foreign Keys 与外键约束说明（sqlite.org/lang_transaction.html、sqlite.org/foreignkeys.html）。用于事务锁、<code>BEGIN IMMEDIATE</code>、唯一约束与幂等表的语义；锁行为以所用 SQLite 版本文档为准。</li><li>（B 级）Anthropic，Introducing the Model Context Protocol（2024-11-25 公告）与 MCP 官方 Security Best Practices。作为工具边界、用户同意与“描述/结果不可信”的工程参考；不替代具体规范条款。</li><li>（C 级）OWASP，Top 10 for LLM Applications 2025（LLM01 Prompt Injection、LLM06 Excessive Agency）与 OWASP Cheat Sheet Series 中 SQL Injection Prevention、Input Validation 相关条目。用于输入校验与最小权限的交叉检查。</li><li>（A 级）uv 官方文档（docs.astral.sh/uv/）：项目、构建与发布（<code>uv build</code>、<code>uv publish</code>）。用于开发与发布命令；选项、环境变量与私有索引配置以当前文档为准。</li><li>（D 级）本页的资产台账领域模型、工具数量、库存数值、重试场景、测试矩阵与发布清单，均为工程示意与假设；token、费用不在本页给出估算，实际限额与成本需按部署和模型计费重新计算。</li></ul><p><strong>边界声明</strong>：本页示例面向本地或可信内网的开发与教学，没有内置网络鉴权、TLS、全局限流与完整多租户隔离，不应原样暴露到公网。生产部署必须结合所处环境的身份体系、密钥管理、审计留存与合规要求，对写入类工具实施确认、额度与回滚设计；涉及真实库存、采购或财务的决策，应由业务系统与人工审批兜底，不能仅凭模型判断。</p>`,55)])])}const m=e(n,[["render",d]]);export{p as __pageData,m as default};
