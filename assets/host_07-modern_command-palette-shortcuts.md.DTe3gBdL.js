import{_ as o,o as e,c as u,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"命令面板与快捷键系统：动作注册、作用域、冲突检测与可发现性","description":"从菜单、工具栏、快捷键各写一套导致状态错位与键位冲突切入，讲清命令作为唯一事实源、QKeySequence 规范化与作用域、改键冲突检测、命令面板检索排序与无鼠标可达，并给出可运行的命令注册与面板 Demo。","frontmatter":{"title":"命令面板与快捷键系统：动作注册、作用域、冲突检测与可发现性","description":"从菜单、工具栏、快捷键各写一套导致状态错位与键位冲突切入，讲清命令作为唯一事实源、QKeySequence 规范化与作用域、改键冲突检测、命令面板检索排序与无鼠标可达，并给出可运行的命令注册与面板 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/07-modern/command-palette-shortcuts.md","filePath":"host/07-modern/command-palette-shortcuts.md","lastUpdated":1798321525000}'),q={name:"host/07-modern/command-palette-shortcuts.md"};function d(r,t,c,i,a,l){return e(),u("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">上位机 · 07 现代架构与框架</div><h1>命令面板与快捷键系统：动作注册、作用域、冲突检测与可发现性</h1><p class="doc-lead">菜单里能导出、工具栏里能导出、快捷键却按出另一个功能，命令面板里还搜不到——这类错位通常不是某个按钮写错了，而是同一动作被实现了三遍。上位机快捷键多、上下文多、现场还不能用鼠标，必须把动作收拢成带稳定 ID 的命令，由菜单、工具栏、快捷键和面板共同投影，并在改键时挡住冲突。本文讲清命令模型、作用域、冲突规则与面板检索，并给出一个能跑的命令注册与解析 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MOD-COMMAND</span><span class="chip">维度：07 · 命令系统与键位交互</span><span class="chip tone-brand">基线：Qt 6.8 LTS · QAction/QKeySequence · 命令面板</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="工程现场-菜单、工具栏、快捷键各说各话" tabindex="-1">工程现场：菜单、工具栏、快捷键各说各话 <a class="header-anchor" href="#工程现场-菜单、工具栏、快捷键各说各话" aria-label="Permalink to &quot;工程现场：菜单、工具栏、快捷键各说各话&quot;">​</a></h2><p>某电池测试上位机有一个“导出趋势数据”功能。菜单项写 <code>Ctrl+E</code>，工具栏按钮只连了槽函数没挂快捷键，右键菜单里是第三个入口；命令面板上线后，列表里根本没有这个命令。更糟的是编辑页也用 <code>Ctrl+Enter</code> 提交记录，而全局的“确认当前告警”同样绑了 <code>Ctrl+Enter</code>：在编辑页按下时，有时确认了告警，有时插入了空行，取决于焦点落在哪里。客户现场要求改键，改键窗口允许把“全屏”也设成 <code>Ctrl+E</code>，确认后保存成功，于是趋势页按 <code>Ctrl+E</code> 弹出全屏，导出反而点不出来。操作员手册上的快捷键表还是上一版，没人知道该信哪个。</p><p>根因不是快捷键冲突算法，而是没有“命令”这个对象：每个入口各自持有文本、快捷键、启用条件和槽函数，天然会漂移。把动作收拢成命令后，问题变成一组可检查的规则：每命令有稳定 ID、唯一的启用条件、默认键位与用户覆盖；同一作用域的键位不得重复；命令面板从同一注册表生成，并显示可用性与快捷键。</p><h2 id="命令是唯一事实源-id、标题、作用域与启用条件" tabindex="-1">命令是唯一事实源：ID、标题、作用域与启用条件 <a class="header-anchor" href="#命令是唯一事实源-id、标题、作用域与启用条件" aria-label="Permalink to &quot;命令是唯一事实源：ID、标题、作用域与启用条件&quot;">​</a></h2><p>命令对象至少包含：稳定 ID（如 <code>trend.export</code>）、可本地化标题与分类、检索关键词、默认键位、作用域（全局、趋势页、编辑页）、启用条件与勾选状态、执行函数、是否锁定（如“打开命令面板”不可解绑）。ID 不随标题变化，日志、遥测、用户键位存储、自动化测试都引用 ID；标题是显示层，允许改文案。Widgets 中可以用 <code>QAction</code> 作为命令载体：同一个 <code>QAction</code> 同时放进菜单与工具栏，文本、图标、快捷键、启用状态自然一致；但不要把业务逻辑写进各处槽，应由命令注册表统一绑定执行函数。QML 中可用 <code>Action</code> 或自建注册表，关键仍是“一份定义、多处引用”。</p><p>启用条件必须只有一个来源，并在展示与执行两处都检查。比如“导出”在无数据时禁用，“连接设备”在已连接时禁用。菜单与工具栏自动置灰，命令面板显示原因（“设备已连接”），快捷键触发时也要先判断，不能出现按钮灰了、快捷键仍能执行的错位。勾选态同样来自命令，不要与按钮 <code>checkable</code> 各存一份。危险动作（删除、恢复出厂、写参数）执行前要确认或可撤销，不能通过快捷键绕过确认。</p><div class="table-wrap"><table class="data"><caption>表 1 · 同一命令的多个入口如何投影（条件：Widgets/QML 混合工程；所有入口只引用命令 ID，不各自实现逻辑）</caption><thead><tr><th>入口</th><th>绑定方式</th><th>风险点</th></tr></thead><tbody><tr><td>菜单</td><td>由命令生成 <code>QAction</code>；QML 菜单引用同一命令模型</td><td>菜单文案或启用条件复制一份，和工具栏不一致</td></tr><tr><td>工具栏</td><td><code>addAction</code> 同一 <code>QAction</code>；图标按钮设置可访问名称</td><td>工具栏自己写槽函数；按钮不显示禁用原因</td></tr><tr><td>快捷键</td><td><code>QAction::setShortcut</code> 或快捷键映射表，按作用域解析</td><td>多处注册同一键位；改键只改菜单不改快捷键</td></tr><tr><td>命令面板</td><td>从注册表检索、排序、显示快捷键与可用性</td><td>硬编码命令列表；绕过启用条件直接调用</td></tr><tr><td>右键菜单</td><td>按上下文过滤命令并复用执行入口</td><td>出现菜单里没有的隐藏动作，无法被搜索到</td></tr><tr><td>自动化/测试</td><td>通过命令 ID 调用与断言，不模拟坐标点击</td><td>测试只能靠找按钮文本，改文案就碎</td></tr></tbody></table></div><h2 id="快捷键系统-规范化、作用域与冲突规则" tabindex="-1">快捷键系统：规范化、作用域与冲突规则 <a class="header-anchor" href="#快捷键系统-规范化、作用域与冲突规则" aria-label="Permalink to &quot;快捷键系统：规范化、作用域与冲突规则&quot;">​</a></h2><p>键位比较前先规范化：统一大小写、修饰键顺序与别名（Control 与 Ctrl、Cmd 与 Meta），得到形如 <code>ctrl+shift+s</code> 的稳定键。Qt 的 <code>QKeySequence</code> 提供 <code>PortableText</code> 与 <code>NativeText</code>：前者适合存配置与跨平台比较，后者用于界面展示。跨平台习惯键用 <code>QKeySequence::StandardKey</code>，让 Qt 按平台选择 Ctrl 或 Cmd，而不是写死。自定义键位建议以字符串保存并在加载时校验、规范化；解析失败的条目回退默认并记日志，不要让整份键位表失效。</p><p>作用域决定按键何时生效。Qt 的快捷键上下文有 <code>ApplicationShortcut</code>（应用激活时全局）、<code>WindowShortcut</code>（窗口内）、<code>WidgetShortcut</code>（控件聚焦时）与 <code>WidgetWithChildrenShortcut</code>（控件及子控件聚焦时）。工控上位机常见做法是：应用级用 <code>global</code>（存盘、命令面板、全屏），页面级用 <code>trend</code>、<code>editor</code>，由当前页面激活对应分组；单键（如 M 添加标记）只在对应视图聚焦时生效。不要把全部快捷键设成 ApplicationShortcut：单键会与输入、表格编辑、对话框冲突。</p><p>冲突判定可以简化为：两个绑定使用同一规范化键位，且作用域重叠，就算冲突。全局与任何作用域都重叠；两个不同页面作用域彼此不重叠。同一键位可以分别绑在趋势页和编辑页，这是合法复用；但如果全局键位与页面键位相同，按键会因焦点不同而落到不同命令，必须报冲突或要求改写全局键位。除了静态冲突，还要处理“改键把别的命令顶掉”：改键对话框应即时检查并给出冲突对象、提出替换或另选；保存后重新校验整张表，不允许带冲突进入运行态。Qt 的 <code>QShortcut</code> 有 <code>activatedAmbiguously()</code> 信号，但生产中应把歧义当缺陷，在测试中断言无歧义，而不是依赖运行时“随便选一个”。</p><div class="table-wrap"><table class="data"><caption>表 2 · 快捷键作用域划分示例（条件：上位机含趋势页与编辑页；单键只在对应视图内生效）</caption><thead><tr><th>作用域</th><th>示例命令</th><th>键位</th><th>说明与风险</th></tr></thead><tbody><tr><td>global（应用级）</td><td>打开命令面板、全屏、设置</td><td>Ctrl+Shift+P、F11、Ctrl+,</td><td>全窗口可用；命令面板应锁定，避免用户把自己锁在外面</td></tr><tr><td>window（窗口级）</td><td>保存配置、刷新当前页</td><td>Ctrl+S、F5</td><td>对话框打开时是否生效要明确</td></tr><tr><td>trend（趋势页）</td><td>导出趋势、添加标记、重置缩放</td><td>Ctrl+E、M、Ctrl+0</td><td>M 仅在图表有焦点时生效；Ctrl+E 与编辑页可复用</td></tr><tr><td>editor（编辑页）</td><td>切换编辑面板、插入记录</td><td>Ctrl+E、Ctrl+Enter</td><td>Ctrl+Enter 与全局“确认告警”重叠即冲突，需要改键或收窄作用域</td></tr><tr><td>text input（文本输入）</td><td>不注册单键命令</td><td>—</td><td>单键只在输入框外生效；Enter/Esc 交给控件与对话框默认动作</td></tr></tbody></table></div><p>用户改键还需三条治理规则：一是可恢复，提供“恢复默认”“恢复单条”“全部重置”，并把用户键位按版本保存，程序升级新增命令时只补默认值、不覆盖已有改键；二是可发现，菜单、工具栏提示与命令面板都显示当前生效的键位，而不是默认键位；三是可迁移，改键文件带 schema 版本与平台信息，可导出给同型号工位复用，冲突条目在导入时逐条报告。改键界面本身必须纯键盘可用，否则键盘用户改不了自己的键位，这属于可访问性问题。</p><h2 id="命令面板-检索、排序、可用性与无鼠标可达" tabindex="-1">命令面板：检索、排序、可用性与无鼠标可达 <a class="header-anchor" href="#命令面板-检索、排序、可用性与无鼠标可达" aria-label="Permalink to &quot;命令面板：检索、排序、可用性与无鼠标可达&quot;">​</a></h2><p>命令面板是“可发现性”的兜底：用户记不住快捷键、菜单层级太深、工具栏按钮太多时，按 <code>Ctrl+Shift+P</code> 输入几个字就能找到动作。它应当是注册表的只读投影：按当前上下文过滤可用命令，按当前语言与关键词建索引，检索标题、分类、关键词与命令 ID。排序上，标题命中的权重高于关键词与 ID，标题前缀与完全匹配更高；再叠加最近使用（MRU）的小幅加权，让高频命令靠前，但不能让 MRU 压过精确匹配。空查询时展示最近使用与推荐命令；无结果时给明确提示而不是空白。</p><p>面板中的每一项要显示：标题、分类、当前键位、可用状态与禁用原因；选中可用项按 Enter 执行，不可用项显示原因但不执行，危险动作仍走确认。打开面板时保存并移走焦点到搜索框，Esc 关闭并把焦点还给原控件，方向键移动、Enter 执行，全程不依赖鼠标。面板本身也是命令（<code>palette.open</code>），应标记为锁定或至少提供恢复入口，避免用户把打开面板的快捷键改坏后无法再打开它；若允许改键，就要提供菜单入口与“恢复默认”双保险。搜索要支持当前界面语言：中文标题、英文关键词与命令 ID 都应能命中，否则切换语言后面板会突然“搜不到”。</p><p>几百条命令时，过滤排序仍可在几毫秒内完成；上千条再考虑异步或虚拟列表。面板不应直接调用槽函数，而应调用命令执行入口，由入口检查启用条件、记录最近使用、做权限校验与审计。审计日志记命令 ID、用户、时间、来源（菜单/快捷键/面板）与结果，排查“谁改了参数”时比截屏可靠。命令若打开模态对话框，执行后不要继续留在面板里抢焦点；需参数的命令进入二级输入或打开对应页面，不要把面板做成第二个表单系统。</p><h2 id="可运行-demo-命令注册、键位冲突、作用域解析与面板检索" tabindex="-1">可运行 Demo：命令注册、键位冲突、作用域解析与面板检索 <a class="header-anchor" href="#可运行-demo-命令注册、键位冲突、作用域解析与面板检索" aria-label="Permalink to &quot;可运行 Demo：命令注册、键位冲突、作用域解析与面板检索&quot;">​</a></h2><p>下面的 Demo 用纯 Python 标准库模拟 11 条命令、三种作用域（global/trend/editor）、默认键位与用户改键。它做四件事：规范化键位并检测重叠作用域上的冲突；按当前上下文解析按键，区分正常、歧义与因禁用被阻塞；模拟一次错误的改键（把全屏设为 <code>Ctrl+E</code>）与一次修复（把“确认告警”改成 <code>Ctrl+Shift+A</code>），并拒绝修改锁定命令；最后做命令面板的子串/子序列检索与 MRU 加权。它不调用 Qt，真实按键分发仍由 <code>QAction</code>/<code>QShortcut</code> 完成；Demo 的价值是把冲突规则与排序行为先固化成可测试逻辑。运行环境为 Python 3.12.14（2026-12-26），输出为实际运行结果。</p><pre><code>
&quot;&quot;&quot;Command registry, keymap conflicts, scope resolution and palette search.&quot;&quot;&quot;
import sys

MODS = [&quot;ctrl&quot;, &quot;alt&quot;, &quot;shift&quot;, &quot;meta&quot;]
ALIASES = {&quot;control&quot;: &quot;ctrl&quot;, &quot;win&quot;: &quot;meta&quot;, &quot;cmd&quot;: &quot;meta&quot;, &quot;command&quot;: &quot;meta&quot;, &quot;option&quot;: &quot;alt&quot;}

COMMANDS = [
    {&quot;id&quot;: &quot;palette.open&quot;, &quot;title&quot;: &quot;打开命令面板&quot;, &quot;cat&quot;: &quot;视图&quot;, &quot;key&quot;: &quot;Ctrl+Shift+P&quot;,
     &quot;scope&quot;: &quot;global&quot;, &quot;locked&quot;: True, &quot;kw&quot;: []},
    {&quot;id&quot;: &quot;app.connect&quot;, &quot;title&quot;: &quot;连接设备&quot;, &quot;cat&quot;: &quot;设备&quot;, &quot;key&quot;: &quot;Ctrl+Shift+C&quot;,
     &quot;scope&quot;: &quot;global&quot;, &quot;kw&quot;: [&quot;connect&quot;, &quot;device&quot;]},
    {&quot;id&quot;: &quot;app.disconnect&quot;, &quot;title&quot;: &quot;断开设备&quot;, &quot;cat&quot;: &quot;设备&quot;, &quot;key&quot;: &quot;Ctrl+Shift+D&quot;,
     &quot;scope&quot;: &quot;global&quot;, &quot;kw&quot;: [&quot;disconnect&quot;, &quot;device&quot;]},
    {&quot;id&quot;: &quot;alarm.ack&quot;, &quot;title&quot;: &quot;确认当前告警&quot;, &quot;cat&quot;: &quot;告警&quot;, &quot;key&quot;: &quot;Ctrl+Enter&quot;,
     &quot;scope&quot;: &quot;global&quot;, &quot;kw&quot;: [&quot;ack&quot;, &quot;alarm&quot;]},
    {&quot;id&quot;: &quot;trend.export&quot;, &quot;title&quot;: &quot;导出趋势数据&quot;, &quot;cat&quot;: &quot;趋势&quot;, &quot;key&quot;: &quot;Ctrl+E&quot;,
     &quot;scope&quot;: &quot;trend&quot;, &quot;kw&quot;: [&quot;export&quot;, &quot;csv&quot;]},
    {&quot;id&quot;: &quot;trend.reset&quot;, &quot;title&quot;: &quot;重置趋势缩放&quot;, &quot;cat&quot;: &quot;趋势&quot;, &quot;key&quot;: &quot;Ctrl+0&quot;,
     &quot;scope&quot;: &quot;trend&quot;, &quot;kw&quot;: [&quot;zoom&quot;, &quot;fit&quot;, &quot;reset&quot;]},
    {&quot;id&quot;: &quot;trend.marker&quot;, &quot;title&quot;: &quot;在光标处添加标记&quot;, &quot;cat&quot;: &quot;趋势&quot;, &quot;key&quot;: &quot;M&quot;,
     &quot;scope&quot;: &quot;trend&quot;, &quot;kw&quot;: [&quot;marker&quot;, &quot;mark&quot;]},
    {&quot;id&quot;: &quot;editor.toggle&quot;, &quot;title&quot;: &quot;切换编辑面板&quot;, &quot;cat&quot;: &quot;编辑&quot;, &quot;key&quot;: &quot;Ctrl+E&quot;,
     &quot;scope&quot;: &quot;editor&quot;, &quot;kw&quot;: [&quot;editor&quot;, &quot;panel&quot;]},
    {&quot;id&quot;: &quot;editor.insert&quot;, &quot;title&quot;: &quot;插入一行记录&quot;, &quot;cat&quot;: &quot;编辑&quot;, &quot;key&quot;: &quot;Ctrl+Enter&quot;,
     &quot;scope&quot;: &quot;editor&quot;, &quot;kw&quot;: [&quot;insert&quot;, &quot;row&quot;]},
    {&quot;id&quot;: &quot;view.fullscreen&quot;, &quot;title&quot;: &quot;切换全屏&quot;, &quot;cat&quot;: &quot;视图&quot;, &quot;key&quot;: &quot;F11&quot;,
     &quot;scope&quot;: &quot;global&quot;, &quot;kw&quot;: [&quot;fullscreen&quot;]},
    {&quot;id&quot;: &quot;settings.open&quot;, &quot;title&quot;: &quot;打开设置&quot;, &quot;cat&quot;: &quot;系统&quot;, &quot;key&quot;: &quot;Ctrl+,&quot;,
     &quot;scope&quot;: &quot;global&quot;, &quot;kw&quot;: [&quot;settings&quot;, &quot;preferences&quot;]},
]
BY_ID = {c[&quot;id&quot;]: c for c in COMMANDS}
RECENT = [&quot;app.connect&quot;, &quot;trend.export&quot;]
CONNECTED = True


def enabled(cmd):
    if cmd[&quot;id&quot;] == &quot;app.connect&quot;:
        return not CONNECTED, &quot;device already connected&quot; if CONNECTED else &quot;&quot;
    if cmd[&quot;id&quot;] == &quot;app.disconnect&quot;:
        return CONNECTED, &quot;&quot; if CONNECTED else &quot;no device connected&quot;
    return True, &quot;&quot;


def norm(chord):
    mods, key = set(), None
    for raw in chord.split(&quot;+&quot;):
        p = raw.strip().lower()
        if not p:
            continue
        p = ALIASES.get(p, p)
        if p in MODS:
            mods.add(p)
        else:
            key = p
    ordered = [m for m in MODS if m in mods]
    return &quot;+&quot;.join(ordered + ([key] if key else []))


def overlaps(a, b):
    return a == &quot;global&quot; or b == &quot;global&quot; or a == b


def bindings(user=None):
    out = {c[&quot;id&quot;]: c[&quot;key&quot;] for c in COMMANDS}
    for cid, chord in (user or {}).items():
        if cid not in BY_ID:
            print(f&quot;  [REJECTED] unknown command id: {cid}&quot;)
        elif BY_ID[cid].get(&quot;locked&quot;):
            print(f&quot;  [REJECTED] &#39;{cid}&#39; is locked; palette access must stay reachable&quot;)
        else:
            out[cid] = chord
    return out


def conflicts(bind):
    rows = []
    ids = list(bind)
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if norm(bind[a]) == norm(bind[b]) and overlaps(BY_ID[a][&quot;scope&quot;], BY_ID[b][&quot;scope&quot;]):
                rows.append((norm(bind[a]), a, b))
    return rows


def resolve(bind, chord, ctx):
    c = norm(chord)
    hits = [BY_ID[cid] for cid, ch in bind.items()
            if norm(ch) == c and BY_ID[cid][&quot;scope&quot;] in (ctx, &quot;global&quot;)]
    return [(h[&quot;id&quot;], enabled(h)) for h in hits]


def is_subseq(q, text):
    it = iter(text)
    return all(ch in it for ch in q)


def search(q, bind, limit=3):
    q = q.strip().lower()
    rows = []
    for cmd in COMMANDS:
        title = cmd[&quot;title&quot;].lower()
        hay = &quot; &quot;.join([cmd[&quot;title&quot;], cmd[&quot;cat&quot;], &quot; &quot;.join(cmd[&quot;kw&quot;]), cmd[&quot;id&quot;]]).lower()
        if q in title:
            score = 100
        elif q in hay:
            score = 60
        elif is_subseq(q, title) or any(is_subseq(q, k) for k in cmd[&quot;kw&quot;] + [cmd[&quot;id&quot;]]):
            score = 40
        else:
            continue
        score += 15 if cmd[&quot;id&quot;] in RECENT else 0
        score -= len(cmd[&quot;title&quot;]) // 6
        rows.append((score, cmd))
    rows.sort(key=lambda x: (-x[0], x[1][&quot;id&quot;]))
    return rows[:limit]


def show_resolution(bind, chord, ctx):
    states = resolve(bind, chord, ctx)
    tag = f&quot;{chord} @ {ctx}&quot;
    if not states:
        print(f&quot;  [NONE] {tag} -&gt; unbound&quot;)
    elif len(states) &gt; 1:
        print(f&quot;  [AMBIGUOUS] {tag} -&gt; &quot; + &quot; | &quot;.join(cid for cid, _ in states))
    else:
        cid, (ok, reason) = states[0]
        print(f&quot;  [{&#39;OK&#39; if ok else &#39;BLOCKED&#39;}] {tag} -&gt; {cid}&quot; + (&quot;&quot; if ok else f&quot; ({reason})&quot;))


def main():
    sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
    print(&quot;== Default keymap: conflicts ==&quot;)
    base = bindings()
    cs = conflicts(base)
    print(f&quot;  conflicts={len(cs)}&quot;)
    for chord, a, b in cs:
        print(f&quot;  [CONFLICT] {chord}: {a} ({BY_ID[a][&#39;scope&#39;]}) vs {b} ({BY_ID[b][&#39;scope&#39;]})&quot;)
    print(&quot;== Default keymap: resolution ==&quot;)
    for chord, ctx in [(&quot;Ctrl+E&quot;, &quot;trend&quot;), (&quot;Ctrl+E&quot;, &quot;editor&quot;), (&quot;Ctrl+Enter&quot;, &quot;editor&quot;),
                       (&quot;Ctrl+Shift+C&quot;, &quot;trend&quot;), (&quot;Ctrl+Shift+P&quot;, &quot;editor&quot;),
                       (&quot;Ctrl+,&quot;, &quot;trend&quot;), (&quot;F11&quot;, &quot;editor&quot;),
                       (&quot;Ctrl+Shift+P&quot;, &quot;trend&quot;)]:
        show_resolution(base, chord, ctx)
    print(&quot;== User override 1: view.fullscreen = Ctrl+E ==&quot;)
    bad = bindings({&quot;view.fullscreen&quot;: &quot;Ctrl+E&quot;})
    for chord, a, b in conflicts(bad):
        print(f&quot;  [CONFLICT] {chord}: {a} ({BY_ID[a][&#39;scope&#39;]}) vs {b} ({BY_ID[b][&#39;scope&#39;]})&quot;)
    show_resolution(bad, &quot;Ctrl+E&quot;, &quot;trend&quot;)
    print(&quot;== User override 2: alarm.ack = Ctrl+Shift+A, locked command ==&quot;)
    good = bindings({&quot;alarm.ack&quot;: &quot;Ctrl+Shift+A&quot;, &quot;palette.open&quot;: &quot;Ctrl+Alt+P&quot;})
    print(f&quot;  conflicts={len(conflicts(good))}&quot;)
    show_resolution(good, &quot;Ctrl+Enter&quot;, &quot;editor&quot;)
    show_resolution(good, &quot;Ctrl+Shift+P&quot;, &quot;editor&quot;)
    print(&quot;== Command palette search (top 3) ==&quot;)
    for q in [&quot;导出&quot;, &quot;conn&quot;, &quot;全屏&quot;, &quot;告警&quot;, &quot;mark&quot;, &quot;zz&quot;]:
        hits = search(q, base)
        if not hits:
            print(f&quot;  q=&#39;{q}&#39; -&gt; no match&quot;)
            continue
        parts = []
        for score, cmd in hits:
            ok, reason = enabled(cmd)
            suffix = &quot;&quot; if ok else f&quot; [disabled: {reason}]&quot;
            parts.append(f&quot;{cmd[&#39;id&#39;]}({score}){suffix}&quot;)
        print(f&quot;  q=&#39;{q}&#39; -&gt; &quot; + &quot; | &quot;.join(parts))


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下。默认键位有 1 个冲突：全局“确认当前告警”与编辑页“插入一行记录”共用 <code>Ctrl+Enter</code>，在编辑页解析为 <code>AMBIGUOUS</code>；<code>Ctrl+E</code> 在趋势页与编辑页分别解析到不同命令，合法；已连接时按 <code>Ctrl+Shift+C</code> 命中“连接设备”但被禁用条件挡住（<code>BLOCKED</code>）。把全屏改成 <code>Ctrl+E</code> 后新增两个冲突，趋势页按键变成歧义；把“确认告警”改成 <code>Ctrl+Shift+A</code> 后冲突归零，编辑页 <code>Ctrl+Enter</code> 正常插入记录；尝试改“打开命令面板”的键位被拒绝。面板检索中“导出”命中 <code>trend.export</code>，“conn”同时命中连接与断开，无匹配时明确显示无结果。</p><pre><code>
== Default keymap: conflicts ==
  conflicts=1
  [CONFLICT] ctrl+enter: alarm.ack (global) vs editor.insert (editor)
== Default keymap: resolution ==
  [OK] Ctrl+E @ trend -&gt; trend.export
  [OK] Ctrl+E @ editor -&gt; editor.toggle
  [AMBIGUOUS] Ctrl+Enter @ editor -&gt; alarm.ack | editor.insert
  [BLOCKED] Ctrl+Shift+C @ trend -&gt; app.connect (device already connected)
  [OK] Ctrl+Shift+P @ editor -&gt; palette.open
  [OK] Ctrl+, @ trend -&gt; settings.open
  [OK] F11 @ editor -&gt; view.fullscreen
  [OK] Ctrl+Shift+P @ trend -&gt; palette.open
== User override 1: view.fullscreen = Ctrl+E ==
  [CONFLICT] ctrl+enter: alarm.ack (global) vs editor.insert (editor)
  [CONFLICT] ctrl+e: trend.export (trend) vs view.fullscreen (global)
  [CONFLICT] ctrl+e: editor.toggle (editor) vs view.fullscreen (global)
  [AMBIGUOUS] Ctrl+E @ trend -&gt; trend.export | view.fullscreen
== User override 2: alarm.ack = Ctrl+Shift+A, locked command ==
  [REJECTED] &#39;palette.open&#39; is locked; palette access must stay reachable
  conflicts=0
  [OK] Ctrl+Enter @ editor -&gt; editor.insert
  [OK] Ctrl+Shift+P @ editor -&gt; palette.open
== Command palette search (top 3) ==
  q=&#39;导出&#39; -&gt; trend.export(114)
  q=&#39;conn&#39; -&gt; app.connect(75) [disabled: device already connected] | app.disconnect(60)
  q=&#39;全屏&#39; -&gt; view.fullscreen(100)
  q=&#39;告警&#39; -&gt; alarm.ack(99)
  q=&#39;mark&#39; -&gt; trend.marker(59)
  q=&#39;zz&#39; -&gt; no match
</code></pre><p>验证方式：把 <code>editor.insert</code> 的键改成 <code>Ctrl+Alt+Enter</code>，确认默认冲突清零；把 <code>trend.export</code> 的作用域改为 <code>global</code>，确认它与 <code>editor.toggle</code> 变成冲突；把 <code>CONNECTED</code> 设为 <code>False</code>，确认“连接设备”恢复可用而“断开设备”被阻塞；在用户覆盖中加入不存在的命令 ID，确认被拒绝。生产化时要把 <code>conflicts()</code> 接到启动自检与改键对话框的保存前校验，把 <code>resolve()</code> 的规则映射到 <code>QAction</code> 的作用域配置，并补充测试：每个作用域下每个已绑定键位都有唯一或明确的解析结果。</p><h2 id="验收清单与迁移路径" tabindex="-1">验收清单与迁移路径 <a class="header-anchor" href="#验收清单与迁移路径" aria-label="Permalink to &quot;验收清单与迁移路径&quot;">​</a></h2><p>从“各处各写一套”迁移，不必一次性重写界面。先盘点菜单、工具栏、快捷键与右键菜单，列出动作并去重，给每个动作起稳定 ID；再把执行逻辑收到命令注册表，让现有入口引用命令；随后接入快捷键映射表、改键界面与命令面板；最后删除旧槽函数与重复快捷键。迁移期最易出错的是“同一动作暂时有两个入口”：应让旧入口只调用新命令入口，而不是保留旧逻辑。上线后至少更新一版快捷键说明。</p><ol class="steps"><li><strong>盘点动作</strong>：列出菜单、工具栏、右键、快捷键里的全部动作，按执行逻辑去重，确定稳定命令 ID。</li><li><strong>定义命令元数据</strong>：标题、分类、关键词、默认键位、作用域、启用/勾选条件、是否锁定、危险等级。</li><li><strong>统一入口</strong>：各入口只调用命令执行入口，禁用与确认统一处理。</li><li><strong>建键位表</strong>：存 PortableText，展示 NativeText；平台习惯键用 StandardKey；启动时规范化并校验。</li><li><strong>冲突检测</strong>：保存前与启动时检查同键同域、全局与上下文重叠；列出冲突命令，禁止带冲突运行。</li><li><strong>改键与恢复</strong>：支持单条恢复、全部重置、导入导出、版本迁移；锁定面板入口并保留菜单兜底。</li><li><strong>面板检索</strong>：中文/英文/ID 可搜，标题命中优先，MRU 仅加权；显示键位、分类、禁用原因；无结果提示。</li><li><strong>全键盘验收</strong>：不开鼠标走主要流程；逐个作用域验证按键解析、弹窗焦点、文本输入不误触、改键冲突提示。</li></ol><div class="callout key"><div class="callout-title">命令系统的验收问句</div><p>同一个动作在菜单、工具栏、快捷键和面板里，是否指向同一个 ID、同一个启用条件、同一个快捷键？改键时能否立刻说出“它和谁冲突”？用户忘了快捷键时，能否不靠鼠标、三秒内搜到并执行？这三问答“是”，入口才不会随版本漂移；否则快捷键越多，现场越不敢用。</p></div><div class="callout note"><div class="callout-title">与命令执行、撤销重做的关系</div><p>本文讨论“命令如何被声明、绑定、发现与触发”，不展开命令对象如何支持撤销重做、异步取消与批量操作；那部分见<a href="/host/07-modern/event-driven-command.html">事件、命令与撤销重做</a>。实现上应把“命令元数据与分发”（本文）和“命令执行语义”（撤销栈、事务边界）分层：快捷键只负责找到命令，执行器负责保证可撤销、可审计。</p></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>Qt Group, <em>QKeySequence</em>（官方文档，A）：键序列表示、<code>PortableText</code>/<code>NativeText</code>、<code>StandardKey</code> 与平台习惯键。<a href="https://doc.qt.io/qt-6/qkeysequence.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QShortcut</em>（官方文档，A）：快捷键上下文、激活与 <code>activatedAmbiguously()</code> 歧义信号。<a href="https://doc.qt.io/qt-6/qshortcut.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QAction</em>（官方文档，A）：同一动作在菜单/工具栏中的复用、<code>setShortcutContext</code>、<code>changed</code> 与启用/勾选状态。<a href="https://doc.qt.io/qt-6/qaction.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>Shortcut QML Type</em>（官方文档，A）：QML 中快捷键的序列、上下文与激活行为，供 Qt Quick 界面参考。<a href="https://doc.qt.io/qt-6/qml-qtquick-shortcut.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Microsoft, <em>Visual Studio Code: User Interface – Command Palette</em>（官方文档，B）：命令面板的检索、最近使用与快捷键展示，作为交互模式参考，不代表唯一设计。<a href="https://code.visualstudio.com/docs/getstarted/userinterface" target="_blank" rel="noopener">code.visualstudio.com</a></li><li>本页 Demo 与项目现场复盘（工程经验，D）：命令表、作用域、冲突与检索评分为示例；输出为本机 2026-12-26 使用 Python 3.12.14 的实际运行结果；快捷键错位与改键事故为匿名化复盘。</li></ol><p><strong>边界：</strong>本文以 Qt 6.8 LTS 的 Widgets 为主、QML 为补充；Demo 是命令注册与解析模型，不调用 Qt，也不模拟 <code>QShortcutMap</code> 在焦点、模态窗口、输入法与国际键盘布局下的真实分发，按键最终行为需在目标平台实测。桌面环境对全局快捷键、Alt 菜单键与 IME 的抢占不同，跨平台需分别验证。搜索评分、MRU 加权与禁用策略为示例，需按命令规模与术语调整；本文未覆盖编辑器级可配置键位方案、按键宏、无障碍读屏与命令审计存储的具体实现。</p>`,32)])])}const h=o(q,[["render",d]]);export{p as __pageData,h as default};
