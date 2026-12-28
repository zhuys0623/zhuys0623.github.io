import{_ as e,o as t,c as d,a6 as c}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"MFC 消息映射与自定义控件：宏路由、消息反射与 DDX 边界","description":"从自定义列表控件的通知时灵时不灵切入，讲清 MFC 消息映射的展开与匹配、ON_NOTIFY 与反射的先后规则、ON_MESSAGE 与命令范围、DDX/DDV 边界，并给出可运行的路由模拟器。","frontmatter":{"title":"MFC 消息映射与自定义控件：宏路由、消息反射与 DDX 边界","description":"从自定义列表控件的通知时灵时不灵切入，讲清 MFC 消息映射的展开与匹配、ON_NOTIFY 与反射的先后规则、ON_MESSAGE 与命令范围、DDX/DDV 边界，并给出可运行的路由模拟器。","outline":[2,3]},"headers":[],"relativePath":"host/06-python-mfc/mfc-message-map-custom-control.md","filePath":"host/06-python-mfc/mfc-message-map-custom-control.md","lastUpdated":1798321525000}'),n={name:"host/06-python-mfc/mfc-message-map-custom-control.md"};function _(a,o,r,u,i,N){return t(),d("div",null,[...o[0]||(o[0]=[c(`<header class="doc-head"><div class="eyebrow">HOST · 06 · Python、MFC 与系统集成</div><h1>MFC 消息映射与自定义控件：宏路由、消息反射与 DDX 边界</h1><p class="doc-lead">MFC 的消息映射看似只是几行 <code>ON_BN_CLICKED</code>、<code>ON_NOTIFY</code> 宏，真正出问题时却很难查：同一 ID 写了两个处理函数、<code>ON_NOTIFY_REFLECT</code> 放错了类、子控件明明处理了通知父窗口又收到一次、<code>DDX_Control</code> 还没绑定就访问了控件变量。根因都藏在一个问题上——这条消息到底由谁、按什么顺序处理？本文把消息映射、消息反射与 DDX 的边界拆开，并给出一个可运行的 MFC 路由模拟器。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MFC-MSG</span><span class="chip">维度：06 · Python、MFC 与系统集成</span><span class="chip">适用：MFC 存量控件的消息路由与自定义控件</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>消息映射是编译期表，不是虚函数：</strong><code>BEGIN_MESSAGE_MAP</code> 里的每一项按顺序匹配消息、控件 ID 与通知码；重复项通常不报错，第一个匹配者生效。</li><li><strong>WM_NOTIFY 子控件优先，其他反射消息父窗口优先：</strong>子控件有 <code>ON_NOTIFY_REFLECT</code> 时，父窗口的 <code>ON_NOTIFY</code> 不会跑；而 <code>WM_CTLCOLOR</code>、<code>WM_DRAWITEM</code> 等若父窗口先处理，子控件的反射也不会跑。</li><li><strong>想让父子都处理，用 <code>_EX</code> 并返回 BOOL：</strong><code>ON_NOTIFY_REFLECT_EX</code> 返回 <code>FALSE</code> 才会把通知继续交给父窗口；普通 <code>ON_NOTIFY_REFLECT</code> 没有这条链路。</li><li><strong>DDX 只管“数据与控件绑定”，不替代校验：</strong><code>UpdateData(TRUE)</code> 才做控件到成员的交换与 DDV；失败后不要继续使用成员值，也不要在控件尚未绑定时访问它。</li></ul></div><h2 id="工程现场-通知-有时到、有时不到-的自定义列表" tabindex="-1">工程现场：通知“有时到、有时不到”的自定义列表 <a class="header-anchor" href="#工程现场-通知-有时到、有时不到-的自定义列表" aria-label="Permalink to &quot;工程现场：通知“有时到、有时不到”的自定义列表&quot;">​</a></h2><p>某称重上位机把原先的 <code>CListCtrl</code> 子类化成 <code>CWeightList</code>，想自己处理行选中与背景色。改造后出现三类怪现象：有时点一行，父对话框和列表都响应，弹两次确认框；有时只有父对话框响应，列表自己的选中高亮没了；给列表加的背景色只在刚打开时生效，点一下其他控件就变回白色。更糟的是，工程师在父对话框里同时写了 <code>ON_NOTIFY(LVN_ITEMCHANGED, ...)</code> 与 <code>ON_NOTIFY_REFLECT(LVN_ITEMCHANGED, ...)</code>，还复制了一份 <code>ON_BN_CLICKED</code> 的“备用处理函数”。代码能编译、多数时候能跑，只在特定操作顺序下出问题。</p><p>这些都不是“MFC 有 bug”。MFC 的消息映射是一张按顺序扫描的表；通知走哪条路，由消息类型、反射宏与父/子窗口的先后规则决定。要修这类问题，先得把规则说清，再用工具或静态检查把重复项、错位项找出来。下面从消息如何被匹配开始。</p><h2 id="消息映射-一张按顺序匹配的编译期表" tabindex="-1">消息映射：一张按顺序匹配的编译期表 <a class="header-anchor" href="#消息映射-一张按顺序匹配的编译期表" aria-label="Permalink to &quot;消息映射：一张按顺序匹配的编译期表&quot;">​</a></h2><p>在 MFC 中，每个派生自 <code>CCmdTarget</code> 的类用 <code>DECLARE_MESSAGE_MAP()</code> 声明映射，用 <code>BEGIN_MESSAGE_MAP(CWeightList, CListCtrl)</code> 与 <code>END_MESSAGE_MAP()</code> 定义表项。窗口过程 <code>AfxWndProc</code> 把消息交给 <code>OnWndMsg</code> 查表：先用消息号匹配，再根据项类型比较控件 ID、通知码或消息范围，命中后调用对应的成员函数。对于 <code>WM_COMMAND</code>、<code>WM_NOTIFY</code> 这类带路由语义的消息，MFC 还有命令路由与反射逻辑；找完本类没命中，会沿基类映射继续找，再进入 <code>DefWindowProc</code>。映射项的“顺序”有实际意义：同一 ID 写了两个 <code>ON_BN_CLICKED</code>，第一个命中后返回，后面的永远不会执行。</p><div class="table-wrap"><table class="data"><caption>表 1 · 常用消息映射宏：匹配对象、处理函数签名与常见误用（条件：MFC 4.x 至 VS 2022 工具集语义）</caption><thead><tr><th>宏</th><th>匹配的消息/条件</th><th>处理函数签名（示意）</th><th>常见误用</th></tr></thead><tbody><tr><td><code>ON_BN_CLICKED(id, fn)</code></td><td>WM_COMMAND + BN_CLICKED + 控件 ID</td><td><code>void fn()</code></td><td>与 <code>ON_COMMAND_RANGE</code> 重叠；重复写多条</td></tr><tr><td><code>ON_COMMAND(id, fn)</code></td><td>WM_COMMAND 菜单项/加速键命令</td><td><code>void fn(UINT nID)</code></td><td>拿来处理 BN_CLICKED；对按钮用 <code>ON_BN_CLICKED</code></td></tr><tr><td><code>ON_COMMAND_RANGE(lo, hi, fn)</code></td><td>WM_COMMAND 且 ID 在闭区间</td><td><code>void fn(UINT nID)</code></td><td>范围与单项重叠；顺序靠后导致范围不生效</td></tr><tr><td><code>ON_NOTIFY(code, id, fn)</code></td><td>WM_NOTIFY + 通知码 + 控件 ID</td><td><code>void fn(NMHDR* p, LRESULT* r)</code></td><td>把 <code>idFrom</code> 当通知码；忽略结构体转换</td></tr><tr><td><code>ON_NOTIFY_REFLECT(code, fn)</code></td><td>控件类收到反射的 WM_NOTIFY</td><td><code>void fn(NMHDR* p, LRESULT* r)</code></td><td>写进父对话框；需要父子都处理却没用 <code>_EX</code></td></tr><tr><td><code>ON_MESSAGE(msg, fn)</code></td><td>自定义/窗口消息号</td><td><code>LRESULT fn(WPARAM, LPARAM)</code></td><td>用 <code>&lt; WM_APP</code> 的系统保留区间；与 <code>_EX</code> 无关</td></tr><tr><td><code>ON_WM_CTLCOLOR()</code></td><td>WM_CTLCOLOR* 一组消息</td><td><code>HBRUSH OnCtlColor(CDC*, CWnd*, UINT)</code></td><td>与子控件的 <code>ON_WM_CTLCOLOR_REFLECT</code> 抢先后</td></tr><tr><td><code>ON_WM_DRAWITEM()</code></td><td>WM_DRAWITEM</td><td><code>void OnDrawItem(LPDRAWITEMSTRUCT)</code></td><td>自定义控件用 owner-draw 时忘了在控件类反射</td></tr></tbody></table></div><p>自定义消息建议用 <code>WM_APP + n</code>（或 <code>RegisterWindowMessage</code> 加 <code>ON_REGISTERED_MESSAGE</code>）。使用 <code>ON_MESSAGE</code> 时，处理函数返回 <code>LRESULT</code>，与 <code>ON_NOTIFY</code> 的 <code>void</code> 签名不同；签错会被 <code>static_cast</code> 掩盖，编译能过但在运行时栈上乱套。命令类消息还可能经过 <code>OnCmdMsg</code> 沿视图、文档、框架窗口、应用路由，而 <code>ON_BN_CLICKED</code> 是窗口消息路径，不要拿菜单命令的调试经验套按钮。对菜单和工具栏状态，用 <code>ON_UPDATE_COMMAND_UI</code> 配 <code>CCmdUI::Enable/SetCheck/SetText</code>，并在空闲时由框架调用；按钮控件的禁用直接 <code>EnableWindow</code> 更简单。</p><h2 id="消息反射-wm-notify-与其它通知不是同一条规则" tabindex="-1">消息反射：WM_NOTIFY 与其它通知不是同一条规则 <a class="header-anchor" href="#消息反射-wm-notify-与其它通知不是同一条规则" aria-label="Permalink to &quot;消息反射：WM_NOTIFY 与其它通知不是同一条规则&quot;">​</a></h2><p>消息反射是 MFC 4.0 引入的机制，让子控件类可以处理本来发给父窗口的通知，从而复用控件代码。Win32 控件通过 <code>WM_COMMAND</code> 发简单通知（如 <code>BN_CLICKED</code>），通过 <code>WM_NOTIFY</code> 发带 <code>NMHDR</code> 结构的通知（如 <code>LVN_ITEMCHANGED</code>、<code>NM_CUSTOMDRAW</code>）；另外 <code>WM_CTLCOLOR</code>、<code>WM_DRAWITEM</code>、<code>WM_MEASUREITEM</code> 等也会从父窗口“反射”回发送者。MFC 用带 <code>_REFLECT</code> 的宏在子控件映射里接住这些消息，规则因消息类型不同：</p><p><strong>WM_NOTIFY：子控件先被询问。</strong>TN062 明确说明，当 <code>WM_NOTIFY</code> 发出时，控件先获得处理机会；若子控件通过 <code>ON_NOTIFY_REFLECT</code> 处理了通知，父窗口的 <code>ON_NOTIFY</code> 不会被调用。只有子控件没有对应反射处理，或使用 <code>ON_NOTIFY_REFLECT_EX</code> 且处理函数返回 <code>FALSE</code> 时，父窗口才有机会接着处理。<strong>其它可反射消息：父窗口先处理。</strong>如果父窗口为 <code>WM_CTLCOLOR</code> 或 <code>WM_DRAWITEM</code> 等消息提供了处理函数，它会覆盖子控件的反射处理；除非父窗口的处理函数调用了基类实现，子控件的 <code>ON_WM_CTLCOLOR_REFLECT</code>、<code>ON_WM_DRAWITEM_REFLECT</code> 才不会执行。对 <code>WM_COMMAND</code> 通知（如 <code>ON_CONTROL_REFLECT(BN_CLICKED, ...)</code>）也一样：父窗口的 <code>ON_BN_CLICKED</code> 先命中，子控件反射只能捡父窗口没处理的。</p><div class="table-wrap"><table class="data"><caption>表 2 · 父子窗口处理顺序与宏选择（条件：父窗口类派生自 CWnd；MFC 消息反射开启）</caption><thead><tr><th>消息/场景</th><th>谁先处理</th><th>子控件宏</th><th>父窗口宏</th><th>父子都要处理</th></tr></thead><tbody><tr><td>WM_NOTIFY（LVN_*、NM_*）</td><td>子控件</td><td><code>ON_NOTIFY_REFLECT</code></td><td>子控件无反射时才调用 <code>ON_NOTIFY</code></td><td><code>ON_NOTIFY_REFLECT_EX</code> 返回 FALSE</td></tr><tr><td>WM_COMMAND 通知（BN_CLICKED）</td><td>父窗口</td><td><code>ON_CONTROL_REFLECT</code></td><td><code>ON_BN_CLICKED</code> / <code>ON_COMMAND</code></td><td><code>ON_CONTROL_REFLECT_EX</code> 返回 FALSE</td></tr><tr><td>WM_CTLCOLOR*</td><td>父窗口</td><td><code>ON_WM_CTLCOLOR_REFLECT</code></td><td><code>ON_WM_CTLCOLOR</code></td><td>父窗口处理函数调用基类</td></tr><tr><td>WM_DRAWITEM / WM_MEASUREITEM</td><td>父窗口</td><td><code>ON_WM_DRAWITEM_REFLECT</code></td><td><code>ON_WM_DRAWITEM</code></td><td>父窗口调用基类或改用自定义绘制</td></tr><tr><td>ON_NOTIFY_REFLECT 写在父类</td><td>不会命中</td><td>—</td><td>对子控件通知无效</td><td>移到子控件类</td></tr></tbody></table></div><p>基于这条规则，自定义控件的写法就清楚了：<code>CWeightList</code> 继承 <code>CListCtrl</code> 时，行选中逻辑放 <code>ON_NOTIFY_REFLECT(LVN_ITEMCHANGED, ...)</code>，背景色放 <code>ON_WM_CTLCOLOR_REFLECT()</code>；若同时需要在父对话框里改背景，则父窗口不要写 <code>ON_WM_CTLCOLOR</code>，或者父窗口必须调用 <code>CDialogEx::OnCtlColor</code> 并让子控件有机会处理。自定义绘制的列表项用 <code>NM_CUSTOMDRAW</code> 的 <code>ON_NOTIFY_REFLECT</code>，在 <code>CDDS_PREPAINT</code> 返回 <code>CDRF_NOTIFYITEMDRAW</code>，在 <code>CDDS_ITEMPREPAINT</code> 里设置颜色后返回 <code>CDRF_NEWFONT</code> 等；不要在 <code>OnPaint</code> 里绕过控件自己画，否则会出现闪烁、滚动残影与无障碍信息缺失。父窗口要观察通知又不想抢，就用 <code>ON_NOTIFY_REFLECT_EX</code> 的返回值控制是否继续，而不是在父窗口重复注册同一条 <code>ON_NOTIFY</code>。</p><h2 id="可运行-demo-解析消息映射并模拟路由" tabindex="-1">可运行 Demo：解析消息映射并模拟路由 <a class="header-anchor" href="#可运行-demo-解析消息映射并模拟路由" aria-label="Permalink to &quot;可运行 Demo：解析消息映射并模拟路由&quot;">​</a></h2><p>下面的 Python 解析父对话框与子控件的消息映射文本，识别命令、通知、反射、消息号、命令范围与 <code>ON_WM_*</code> 项，然后按 TN062 的顺序规则路由 10 个事件；同时做重复项、错位反射与“父窗口遮蔽子控件反射”的静态检查。它模拟的是 MFC 的路由语义，不替代在真实工程里用 Spy++ 与断点观察；但能作为代码评审前的快速检查器。</p><pre><code>import re

IDS = {&quot;IDC_BTN_TARE&quot;: 1001, &quot;IDC_BTN_ZERO&quot;: 1002, &quot;IDC_BTN_UNKNOWN&quot;: 1099,
       &quot;IDC_LIST_WEIGHS&quot;: 1201, &quot;IDC_MODE_1&quot;: 1101, &quot;IDC_MODE_2&quot;: 1102,
       &quot;IDC_MODE_3&quot;: 1103, &quot;IDC_MODE_4&quot;: 1104}

PARENT_MAP = &quot;&quot;&quot;\\
BEGIN_MESSAGE_MAP(CScaleDlg, CDialogEx)
    ON_BN_CLICKED(IDC_BTN_TARE, &amp;CScaleDlg::OnTare)
    ON_BN_CLICKED(IDC_BTN_ZERO, &amp;CScaleDlg::OnZero)
    ON_BN_CLICKED(IDC_BTN_ZERO, &amp;CScaleDlg::OnZeroBackup)
    ON_NOTIFY(NM_CUSTOMDRAW, IDC_LIST_WEIGHS, &amp;CScaleDlg::OnListCustomDraw)
    ON_NOTIFY(LVN_ITEMCHANGED, IDC_LIST_WEIGHS, &amp;CScaleDlg::OnParentItemChanged)
    ON_NOTIFY_REFLECT(LVN_ITEMCHANGED, &amp;CScaleDlg::OnItemChangedInDialog)
    ON_MESSAGE(WM_SAMPLE_READY, &amp;CScaleDlg::OnSampleReady)
    ON_COMMAND_RANGE(IDC_MODE_1, IDC_MODE_4, &amp;CScaleDlg::OnModeRange)
    ON_WM_CTLCOLOR()
    ON_WM_DRAWITEM()
END_MESSAGE_MAP()&quot;&quot;&quot;

CHILD_MAP = &quot;&quot;&quot;\\
BEGIN_MESSAGE_MAP(CWeightList, CListCtrl)
    ON_NOTIFY_REFLECT(LVN_ITEMCHANGED, &amp;CWeightList::OnItemChanged)
    ON_WM_CTLCOLOR_REFLECT()
END_MESSAGE_MAP()&quot;&quot;&quot;

def parse_map(text, owner):
    entries = []
    for raw in text.splitlines():
        line = raw.strip()
        if not line.startswith(&quot;ON_&quot;):
            continue
        if m := re.match(r&quot;ON_BN_CLICKED\\((\\w+),\\s*&amp;?(\\w+)::(\\w+)\\)&quot;, line):
            entries.append({&quot;kind&quot;: &quot;cmd&quot;, &quot;code&quot;: &quot;BN_CLICKED&quot;, &quot;id&quot;: IDS[m[1]],
                            &quot;idname&quot;: m[1], &quot;owner&quot;: owner,
                            &quot;handler&quot;: f&quot;{m[2]}::{m[3]}&quot;})
        elif m := re.match(r&quot;ON_NOTIFY\\((\\w+),\\s*(\\w+),\\s*&amp;?(\\w+)::(\\w+)\\)&quot;, line):
            entries.append({&quot;kind&quot;: &quot;notify&quot;, &quot;code&quot;: m[1], &quot;id&quot;: IDS[m[2]],
                            &quot;idname&quot;: m[2], &quot;owner&quot;: owner,
                            &quot;handler&quot;: f&quot;{m[3]}::{m[4]}&quot;})
        elif m := re.match(r&quot;ON_NOTIFY_REFLECT\\((\\w+),\\s*&amp;?(\\w+)::(\\w+)\\)&quot;, line):
            entries.append({&quot;kind&quot;: &quot;notify_reflect&quot;, &quot;code&quot;: m[1], &quot;owner&quot;: owner,
                            &quot;handler&quot;: f&quot;{m[2]}::{m[3]}&quot;})
        elif m := re.match(r&quot;ON_MESSAGE\\((\\w+),\\s*&amp;?(\\w+)::(\\w+)\\)&quot;, line):
            entries.append({&quot;kind&quot;: &quot;message&quot;, &quot;code&quot;: m[1], &quot;owner&quot;: owner,
                            &quot;handler&quot;: f&quot;{m[2]}::{m[3]}&quot;})
        elif m := re.match(r&quot;ON_COMMAND_RANGE\\((\\w+),\\s*(\\w+),\\s*&amp;?(\\w+)::(\\w+)\\)&quot;, line):
            entries.append({&quot;kind&quot;: &quot;cmd_range&quot;, &quot;lo&quot;: IDS[m[1]], &quot;hi&quot;: IDS[m[2]],
                            &quot;lo_name&quot;: m[1], &quot;hi_name&quot;: m[2], &quot;owner&quot;: owner,
                            &quot;handler&quot;: f&quot;{m[3]}::{m[4]}&quot;})
        elif line.startswith(&quot;ON_WM_CTLCOLOR_REFLECT&quot;):
            entries.append({&quot;kind&quot;: &quot;ctlcolor_reflect&quot;, &quot;owner&quot;: owner,
                            &quot;handler&quot;: f&quot;{owner}::CtlColor&quot;})
        elif line.startswith(&quot;ON_WM_CTLCOLOR&quot;):
            entries.append({&quot;kind&quot;: &quot;ctlcolor&quot;, &quot;owner&quot;: owner,
                            &quot;handler&quot;: f&quot;{owner}::OnCtlColor&quot;})
        elif line.startswith(&quot;ON_WM_DRAWITEM_REFLECT&quot;):
            entries.append({&quot;kind&quot;: &quot;drawitem_reflect&quot;, &quot;owner&quot;: owner,
                            &quot;handler&quot;: f&quot;{owner}::DrawItem&quot;})
        elif line.startswith(&quot;ON_WM_DRAWITEM&quot;):
            entries.append({&quot;kind&quot;: &quot;drawitem&quot;, &quot;owner&quot;: owner,
                            &quot;handler&quot;: f&quot;{owner}::OnDrawItem&quot;})
    return entries

parent = parse_map(PARENT_MAP, &quot;CScaleDlg&quot;)
child = parse_map(CHILD_MAP, &quot;CWeightList&quot;)
print(f&quot;map entries: CScaleDlg={len(parent)}, CWeightList={len(child)}&quot;)

print(&quot;Static checks:&quot;)
seen = {}
for e in parent:
    if e[&quot;kind&quot;] == &quot;cmd&quot;:
        key = (e[&quot;code&quot;], e[&quot;id&quot;])
        if key in seen:
            print(f&quot;  [WARN] duplicate ON_BN_CLICKED for {e[&#39;idname&#39;]}: &quot;
                  f&quot;{seen[key]} / {e[&#39;handler&#39;]} (first wins)&quot;)
        else:
            seen[key] = e[&quot;handler&quot;]
for e in parent:
    if e[&quot;kind&quot;] == &quot;notify_reflect&quot;:
        print(f&quot;  [WARN] ON_NOTIFY_REFLECT in CScaleDlg ({e[&#39;code&#39;]}) is unreachable for &quot;
              f&quot;WM_NOTIFY: reflection targets the child&quot;)
    if e[&quot;kind&quot;] == &quot;notify&quot;:
        if any(c[&quot;kind&quot;] == &quot;notify_reflect&quot; and c[&quot;code&quot;] == e[&quot;code&quot;] for c in child):
            print(f&quot;  [INFO] parent ON_NOTIFY({e[&#39;code&#39;]}, {e[&#39;idname&#39;]}) shadowed by &quot;
                  f&quot;CWeightList reflected handler&quot;)
    if e[&quot;kind&quot;] == &quot;ctlcolor&quot;:
        if any(c[&quot;kind&quot;] == &quot;ctlcolor_reflect&quot; for c in child):
            print(&quot;  [INFO] parent ON_WM_CTLCOLOR handles first; child&#39;s CtlColor will not run&quot;)

def route(msg, code=None, ident=None, hwnd=None):
    if msg == &quot;WM_COMMAND&quot;:
        if code == &quot;BN_CLICKED&quot;:
            for e in parent:
                if e[&quot;kind&quot;] == &quot;cmd&quot; and e[&quot;id&quot;] == ident:
                    return e[&quot;handler&quot;], &quot;ON_BN_CLICKED, parent-first&quot;
            for e in parent:
                if e[&quot;kind&quot;] == &quot;cmd_range&quot; and e[&quot;lo&quot;] &lt;= ident &lt;= e[&quot;hi&quot;]:
                    return e[&quot;handler&quot;], &quot;ON_COMMAND_RANGE %d..%d&quot; % (e[&quot;lo&quot;], e[&quot;hi&quot;])
            return None, &quot;no command entry; CWnd::OnCommand -&gt; DefWindowProc&quot;
    if msg == &quot;WM_NOTIFY&quot;:
        for e in child:  # WM_NOTIFY: reflected handler in child runs first
            if e[&quot;kind&quot;] == &quot;notify_reflect&quot; and e[&quot;code&quot;] == code:
                return e[&quot;handler&quot;], &quot;ON_NOTIFY_REFLECT, child-first&quot;
        for e in parent:
            if e[&quot;kind&quot;] == &quot;notify&quot; and e[&quot;code&quot;] == code and e[&quot;id&quot;] == ident:
                return e[&quot;handler&quot;], &quot;ON_NOTIFY, parent&quot;
        return None, &quot;no notify entry&quot;
    if msg == &quot;WM_SAMPLE_READY&quot;:
        for e in parent:
            if e[&quot;kind&quot;] == &quot;message&quot; and e[&quot;code&quot;] == &quot;WM_SAMPLE_READY&quot;:
                return e[&quot;handler&quot;], &quot;ON_MESSAGE&quot;
    if msg.startswith(&quot;WM_CTLCOLOR&quot;):
        for e in parent:
            if e[&quot;kind&quot;] == &quot;ctlcolor&quot;:
                return e[&quot;handler&quot;], &quot;ON_WM_CTLCOLOR, parent-first&quot;
        for e in child:
            if e[&quot;kind&quot;] == &quot;ctlcolor_reflect&quot;:
                return e[&quot;handler&quot;], &quot;ON_WM_CTLCOLOR_REFLECT&quot;
    if msg == &quot;WM_DRAWITEM&quot;:
        for e in parent:
            if e[&quot;kind&quot;] == &quot;drawitem&quot;:
                return e[&quot;handler&quot;], &quot;ON_WM_DRAWITEM&quot;
        for e in child:
            if e[&quot;kind&quot;] == &quot;drawitem_reflect&quot;:
                return e[&quot;handler&quot;], &quot;ON_WM_DRAWITEM_REFLECT&quot;
    return None, &quot;unhandled&quot;

EVENTS = [
    (&quot;WM_COMMAND&quot;, &quot;BN_CLICKED&quot;, 1001, None),
    (&quot;WM_COMMAND&quot;, &quot;BN_CLICKED&quot;, 1002, None),
    (&quot;WM_COMMAND&quot;, &quot;BN_CLICKED&quot;, 1103, None),
    (&quot;WM_COMMAND&quot;, &quot;BN_CLICKED&quot;, 1099, None),
    (&quot;WM_NOTIFY&quot;, &quot;NM_CUSTOMDRAW&quot;, 1201, &quot;CWeightList&quot;),
    (&quot;WM_NOTIFY&quot;, &quot;LVN_ITEMCHANGED&quot;, 1201, &quot;CWeightList&quot;),
    (&quot;WM_SAMPLE_READY&quot;, None, None, None),
    (&quot;WM_CTLCOLORSTATIC&quot;, None, None, &quot;CWeightList&quot;),
    (&quot;WM_DRAWITEM&quot;, None, 1201, &quot;CWeightList&quot;),
    (&quot;WM_NOTIFY&quot;, &quot;NM_CLICK&quot;, 1201, &quot;CWeightList&quot;),
]
print(&quot;Routing:&quot;)
for msg, code, ident, hwnd in EVENTS:
    handler, why = route(msg, code=code, ident=ident, hwnd=hwnd)
    label = f&quot;{msg}/{code}&quot; if code else msg
    if ident is not None:
        label += f&quot; id={ident}&quot;
    target = handler if handler else &quot;UNHANDLED&quot;
    print(f&quot;  {label} -&gt; {target} ({why})&quot;)
</code></pre><p><strong>运行：</strong>保存为 <code>msgmap_demo.py</code>，执行 <code>python msgmap_demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>map entries: CScaleDlg=10, CWeightList=2
Static checks:
  [WARN] duplicate ON_BN_CLICKED for IDC_BTN_ZERO: CScaleDlg::OnZero / CScaleDlg::OnZeroBackup (first wins)
  [INFO] parent ON_NOTIFY(LVN_ITEMCHANGED, IDC_LIST_WEIGHS) shadowed by CWeightList reflected handler
  [WARN] ON_NOTIFY_REFLECT in CScaleDlg (LVN_ITEMCHANGED) is unreachable for WM_NOTIFY: reflection targets the child
  [INFO] parent ON_WM_CTLCOLOR handles first; child&#39;s CtlColor will not run
Routing:
  WM_COMMAND/BN_CLICKED id=1001 -&gt; CScaleDlg::OnTare (ON_BN_CLICKED, parent-first)
  WM_COMMAND/BN_CLICKED id=1002 -&gt; CScaleDlg::OnZero (ON_BN_CLICKED, parent-first)
  WM_COMMAND/BN_CLICKED id=1103 -&gt; CScaleDlg::OnModeRange (ON_COMMAND_RANGE 1101..1104)
  WM_COMMAND/BN_CLICKED id=1099 -&gt; UNHANDLED (no command entry; CWnd::OnCommand -&gt; DefWindowProc)
  WM_NOTIFY/NM_CUSTOMDRAW id=1201 -&gt; CScaleDlg::OnListCustomDraw (ON_NOTIFY, parent)
  WM_NOTIFY/LVN_ITEMCHANGED id=1201 -&gt; CWeightList::OnItemChanged (ON_NOTIFY_REFLECT, child-first)
  WM_SAMPLE_READY -&gt; CScaleDlg::OnSampleReady (ON_MESSAGE)
  WM_CTLCOLORSTATIC -&gt; CScaleDlg::OnCtlColor (ON_WM_CTLCOLOR, parent-first)
  WM_DRAWITEM id=1201 -&gt; CScaleDlg::OnDrawItem (ON_WM_DRAWITEM)
  WM_NOTIFY/NM_CLICK id=1201 -&gt; UNHANDLED (no notify entry)
</code></pre><p><strong>怎么读：</strong>静态检查先抓出四件事：<code>IDC_BTN_ZERO</code> 有两条 <code>ON_BN_CLICKED</code>，第一条 <code>OnZero</code> 生效、备用函数永远不会被调用；父窗口的 <code>ON_NOTIFY(LVN_ITEMCHANGED)</code> 被子控件的反射遮蔽；父窗口里那条 <code>ON_NOTIFY_REFLECT</code> 对子控件通知不可达；父窗口的 <code>ON_WM_CTLCOLOR</code> 会拦住子控件的反射。路由部分验证规则：1103 命中命令范围；<code>NM_CUSTOMDRAW</code> 因列表没有反射处理而到父窗口；<code>LVN_ITEMCHANGED</code> 被子控件先接走；<code>WM_CTLCOLORSTATIC</code> 走父窗口；<code>NM_CLICK</code> 无人处理。<strong>验证与改动：</strong>把 <code>CHILD_MAP</code> 中的 <code>ON_NOTIFY_REFLECT(LVN_ITEMCHANGED, ...)</code> 删除，该事件会落到父窗口 <code>CScaleDlg::OnParentItemChanged</code>；把子控件的 <code>ON_WM_CTLCOLOR_REFLECT()</code> 保留、去掉父窗口的 <code>ON_WM_CTLCOLOR()</code>，背景色才会由 <code>CWeightList::CtlColor</code> 接管。真实修复时还要二选一：父窗口和子控件若都想看通知，改用 <code>ON_NOTIFY_REFLECT_EX</code> 明确返回 <code>FALSE</code>，而不是父子各写一条普通反射。</p><div class="table-wrap"><table class="data"><caption>表 3 · 症状到路由原因的排查对照（条件：MFC 对话框 + 自定义控件，结合 Spy++ 与断点）</caption><thead><tr><th>症状</th><th>优先怀疑的路由原因</th><th>检查点</th></tr></thead><tbody><tr><td>按钮点了没反应，或只执行一个动作</td><td>重复 <code>ON_BN_CLICKED</code>；被命令范围覆盖；资源 ID 不一致</td><td>列出同名宏与 ID；Spy++ 看 WM_COMMAND 的 wParam 与 lParam</td></tr><tr><td>子控件的通知处理不到</td><td>反射宏写在父类；父窗口与子反射冲突；需要双方处理却未用 <code>_EX</code></td><td>确认宏所在类；检查 <code>_EX</code> 返回值</td></tr><tr><td>背景色只生效一次，点别的控件就变白</td><td>父窗口 <code>ON_WM_CTLCOLOR</code> 截胡，或处理后未失效重绘</td><td>去掉父窗口处理或调用基类；检查 <code>Invalidate</code></td></tr><tr><td>自绘列表闪烁、滚动残影</td><td>在 <code>OnPaint</code> 直接绘制；未按 <code>NM_CUSTOMDRAW</code> 阶段返回</td><td>改用 <code>ON_NOTIFY_REFLECT(NM_CUSTOMDRAW)</code>，核对 <code>CDDS_*</code> 返回值</td></tr><tr><td>偶发崩溃或数据不更新</td><td>DDX 绑定时机不对；校验失败仍用成员；跨线程直接改控件</td><td>检查 <code>UpdateData(TRUE)</code> 返回值、控件变量初始化与线程投递</td></tr><tr><td>自定义消息不触发</td><td>用了系统保留消息号；处理函数签名不对；注册消息未用返回值</td><td>改用 <code>WM_APP + n</code> 或 <code>RegisterWindowMessage</code> 加 <code>ON_REGISTERED_MESSAGE</code></td></tr></tbody></table></div><p>排查时按“消息是否到达 → 到了哪个窗口 → 被哪条映射命中 → 处理函数做了什么”四步走，而不是先改代码。第一步用 Spy++ 或日志确认消息确实发出：<code>WM_COMMAND</code> 的 <code>wParam</code> 高位是通知码、低位是控件 ID，<code>lParam</code> 是控件句柄；<code>WM_NOTIFY</code> 的 <code>NMHDR</code> 含 <code>hwndFrom</code>、<code>idFrom</code>、<code>code</code>，能解释大部分“通知码与控件 ID 写反”的问题。第二步确认消息到父窗口还是子窗口：父窗口断点没命中，不一定是通知没发，可能是子控件反射先处理了。第三步对照映射顺序找第一条命中项，特别留意范围项与重复项。第四步才看处理函数：是否调用 <code>UpdateData</code>、是否在 UI 线程、是否设置 <code>*pResult</code> 并返回。修复后补交互回归：同一 ID 双击、父子同看一个通知、不同 DPI 下再点，这些路径静态检查捕不到。</p><p>还有一个容易忽略的边界：自定义 <code>WM_APP + n</code> 消息不会自动沿父链转发，发给哪个窗口就只由哪个窗口的消息映射处理；<code>ON_MESSAGE</code> 也不是广播。若列表控件要把“样本就绪”告诉对话框，应显式 <code>PostMessage</code> 给父窗口，或在父窗口消息映射里用 <code>ON_MESSAGE</code> 接收；<code>SendMessage</code> 同步等结果、<code>PostMessage</code> 只保证入队，两者在退出与重入时的语义不同。消息号必须定义在共享头文件里，禁止在多个 cpp 中各自写 <code>WM_APP + 1</code> 导致不同含义；用 <code>RegisterWindowMessage</code> 时则要比较返回的 UINT，并配合 <code>ON_REGISTERED_MESSAGE</code> 使用。</p><h2 id="ddx-ddv-边界-别让数据交换掩盖路由问题" tabindex="-1">DDX/DDV 边界：别让数据交换掩盖路由问题 <a class="header-anchor" href="#ddx-ddv-边界-别让数据交换掩盖路由问题" aria-label="Permalink to &quot;DDX/DDV 边界：别让数据交换掩盖路由问题&quot;">​</a></h2><p><code>DoDataExchange(CDataExchange* pDX)</code> 是对话框与控件变量之间的绑定层：<code>DDX_Control</code> 把控件子类化并绑定成员，<code>DDX_Text</code>、<code>DDX_Check</code>、<code>DDX_Radio</code> 等在 <code>UpdateData</code> 时交换数据，<code>DDV_MinMaxInt</code>、<code>DDV_MaxChars</code> 等做校验。方向不能记反：<code>UpdateData(FALSE)</code> 把成员值写进控件，<code>UpdateData(TRUE)</code> 从控件读回成员并执行校验；校验失败时 <code>UpdateData(TRUE)</code> 返回 <code>FALSE</code>，界面会提示并让焦点回到出错控件，此时成员值不可信，不要继续计算或提交。很多“偶发错误”的根源是把 <code>DDX_Control</code> 绑定的控件变量在绑定前访问，或在校验失败后仍然使用旧成员值。</p><p>DDX 与消息映射的边界也要分清：DDX 不会处理 <code>WM_NOTIFY</code>，也不决定父子谁先看到通知；反射问题应从映射项入手，而不是在 <code>OnOK</code> 里“再补一次”。<code>DDX_Control</code> 只能子类化一次，如果在资源模板里已把控件声明为 <code>CWeightList</code> 类，又在代码里手工 <code>SubclassDlgItem</code>，会造成重复子类化或断言；自定义控件的初始化（扩展样式、列头、字体）放 <code>PreSubclassWindow</code> 或 <code>OnInitDialog</code> 中合适的位置，并避免在 <code>OnSize</code> 里访问尚未绑定的成员。数据交换与校验都应在界面线程；跨线程刷新请投递到 UI 线程，不要直接改控件。</p><p>DDV 的失败路径也值得在评审时确认：<code>DDV_MinMaxInt</code> 等校验函数在值越界时调用 <code>CDataExchange::Fail</code>，把焦点切回控件并提示；<code>UpdateData(TRUE)</code> 返回 <code>FALSE</code>，而成员变量可能已被部分写入。因此“先校验全部数据，再一次性提交”比“边读边算”安全。自定义校验可以写 <code>DDV_</code> 函数，但不要在 <code>DoDataExchange</code> 里做耗时 IO、弹多个框或修改其他控件——它在初始化、更新和关闭时可能被多次调用，副作用会重复发生。若把业务校验放在 <code>OnOK</code>，要保证回车、按钮与 <code>EndDialog</code> 路径都走同一校验，不要忽略 <code>UpdateData(TRUE)</code> 的返回值。</p><div class="callout warn"><div class="callout-title">失效反例：父窗口的“兜底”<code>ON_NOTIFY</code> 把子控件反射全盖住</div><p><strong>现象：</strong>自定义列表子类里已经写了 <code>ON_NOTIFY_REFLECT(LVN_ITEMCHANGED)</code>，但父对话框又加了一条 <code>ON_NOTIFY(LVN_ITEMCHANGED)</code> 做“兜底”。结果子类里的选中高亮与同步逻辑时有时无，父窗口以为通知没发出。</p><p><strong>根因：</strong>WM_NOTIFY 的规则是子控件反射优先；父窗口的 <code>ON_NOTIFY</code> 根本不会执行，所谓“兜底”没有生效，调试时却在父窗口断点上浪费了时间。同时存在重复的 <code>ON_BN_CLICKED</code>，第一个处理函数返回后第二个永远不执行。</p><p><strong>整改：</strong>把通知处理收敛到子控件类；如确实需要父子都处理，使用 <code>ON_NOTIFY_REFLECT_EX</code> 并明确返回 <code>FALSE</code> 放行；删除重复映射并在评审中加静态检查；用 Spy++ 观察 <code>WM_NOTIFY</code> 的 <code>hwndFrom</code>、<code>idFrom</code>、<code>code</code>，而不是靠猜。</p></div><ol class="steps"><li><strong>先看映射表：</strong>列出每条消息的宏、ID、通知码、处理函数与所在类；标出重复项、重叠范围、父窗口的 <code>_REFLECT</code>。</li><li><strong>确定优先级：</strong>WM_NOTIFY 走子控件反射优先；WM_COMMAND 与 WM_CTLCOLOR/WM_DRAWITEM 等父窗口优先；需要双方处理时用 <code>_EX</code> 或调用基类。</li><li><strong>核对签名：</strong><code>ON_NOTIFY</code> 用 <code>NMHDR*</code> 与 <code>LRESULT*</code>，<code>ON_MESSAGE</code> 返回 <code>LRESULT</code>，<code>ON_COMMAND_RANGE</code> 带 <code>UINT nID</code>；通知码与控件 ID 不要写反。</li><li><strong>整理自定义控件：</strong>子类化一次；把通知与反射宏放控件类；用 <code>NM_CUSTOMDRAW</code> 而非绕过控件直接绘制；背景色注意父窗口是否截胡。</li><li><strong>理顺 DDX/DDV：</strong>确认绑定时机；先 <code>UpdateData(TRUE)</code> 再使用成员；校验失败不提交；控件初始化与布局不要依赖未绑定变量。</li><li><strong>用工具验证：</strong>Spy++ 看消息流；在可疑处理函数打断点并记录命中顺序；把静态检查接入评审，新增重复/错位映射必须修正。</li></ol><p>适用边界：本文基于 MFC 消息映射与消息反射的公开语义（TN061、TN062）与演示模型，不覆盖 ATL/WTL 的消息映射、CLR 托管窗口或 Qt 事件系统；不同 Visual Studio 工具集与 MFC 版本对个别消息的默认处理可能有差异，需在目标工程验证。Demo 是路由语义的解析与模拟，不是一次真实的 MFC 编译运行；真实控件还要处理 <code>NMHDR</code> 结构体转换、绘制阶段码与焦点状态等细节，不能只凭模拟器结论改代码。</p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/06-python-mfc/mfc-legacy.html">MFC / Win32 存量开发</a>：消息循环、窗口生命周期与长期维护。</li><li><a href="/host/06-python-mfc/mfc-high-dpi.html">MFC 高 DPI 与多显示器</a>：自定义控件的字体、位图与重排。</li><li><a href="/host/06-python-mfc/mfc-report-export.html">MFC 打印、报表与 Office 导出</a>：GDI 绘制与 COM 自动化边界。</li><li><a href="/host/06-python-mfc/">返回 Python、MFC 与系统集成</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Microsoft Learn, <em>TN061: ON_NOTIFY and WM_NOTIFY Messages</em>（MFC 技术说明，A）：<code>NMHDR</code> 结构、<code>ON_NOTIFY</code>/<code>ON_NOTIFY_RANGE</code>/<code>ON_NOTIFY_EX</code> 的语义与函数签名。<a href="https://learn.microsoft.com/en-us/cpp/mfc/tn061-on-notify-and-wm-notify-messages?view=msvc-170" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>TN062: Message Reflection for Windows Controls</em>（MFC 技术说明，A）：消息反射规则、WM_NOTIFY 子控件优先、<code>_REFLECT</code>/<code>_EX</code> 宏与处理函数原型。<a href="https://learn.microsoft.com/en-us/cpp/mfc/tn062-message-reflection-for-windows-controls?view=msvc-170" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>TN026: DDX and DDV Routines</em>（MFC 技术说明，A）：<code>DoDataExchange</code>、<code>DDX_*</code> 与 <code>DDV_*</code> 的调用时机与校验流程。<a href="https://learn.microsoft.com/en-us/cpp/mfc/tn026-ddx-and-ddv-routines?view=msvc-170" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>Message Maps (MFC)</em> 与 <em>CWnd Class</em>（官方参考，A）：<code>BEGIN_MESSAGE_MAP</code>、宏展开、命令路由与 <code>OnCmdMsg</code>。<a href="https://learn.microsoft.com/en-us/cpp/mfc/reference/message-maps-mfc?view=msvc-170" target="_blank" rel="noopener">learn.microsoft.com</a> · <a href="https://learn.microsoft.com/en-us/cpp/mfc/reference/cwnd-class?view=msvc-170" target="_blank" rel="noopener">CWnd</a></li><li>工程经验（D）：自定义列表的重复处理、父窗口兜底与反射错位来自 MFC 存量项目的合成场景；Demo 为 Python 路由模拟，在本机 CPython 3.12.14 实际运行，输出与正文一致；未用真实 MFC 工程编译验证，<code>NM_CUSTOMDRAW</code> 阶段与 <code>ON_NOTIFY_REFLECT_EX</code> 细节需以目标 MFC 版本和实际控件为准。</li></ol>`,33)])])}const O=e(n,[["render",_]]);export{q as __pageData,O as default};
