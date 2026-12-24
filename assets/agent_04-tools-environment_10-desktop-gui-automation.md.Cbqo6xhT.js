import{_ as o,o as e,c as n,a6 as d}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"桌面 GUI 自动化：可访问性树、截图与坐标的取舍","description":"比较可访问性树与截图加坐标两条桌面自动化路线，讲清 AX 定位、DPI 与多屏坐标换算、模态遮挡、权限与安全边界，并用可运行的离线执行器 Demo 演示优先 AX、坐标兜底与危险点击拦截。","frontmatter":{"title":"桌面 GUI 自动化：可访问性树、截图与坐标的取舍","description":"比较可访问性树与截图加坐标两条桌面自动化路线，讲清 AX 定位、DPI 与多屏坐标换算、模态遮挡、权限与安全边界，并用可运行的离线执行器 Demo 演示优先 AX、坐标兜底与危险点击拦截。","outline":[2,3]},"headers":[],"relativePath":"agent/04-tools-environment/10-desktop-gui-automation.md","filePath":"agent/04-tools-environment/10-desktop-gui-automation.md","lastUpdated":1798101588000}'),s={name:"agent/04-tools-environment/10-desktop-gui-automation.md"};function a(r,t,i,u,l,c){return e(),n("div",null,[...t[0]||(t[0]=[d(`<header class="doc-head"><div class="eyebrow">Agent · 04 工具与执行环境 · 桌面 GUI 自动化</div><h1>桌面 GUI 自动化：可访问性树、截图与坐标的取舍</h1><p class="doc-lead"> 让 Agent 操作桌面应用，有两条看似对立的路：读可访问性树（Accessibility Tree，AX 树）按控件语义点击，或看截图按像素坐标点击。前者稳定、可断言，却在自绘画布、无名称图标和复杂控件前失效；后者覆盖广，却会因 150% 缩放、副屏原点、窗口移动或一帧旧截图点错按钮。生产系统通常不是二选一，而是“AX 优先、坐标兜底、动作前校验、动作后验证”。本页比较两条路线的观察与动作，拆解 DPI 与多屏坐标换算，并用一个离线执行器 Demo 演示命名按钮、无名称图标、画布与旧坐标误点的拦截。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-TOOL-10</span><span class="chip">维度：04 · 工具与执行环境</span><span class="chip tone-brand">对象：桌面 GUI / AX 树 / 坐标</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>能按语义定位就不按坐标点</strong>：角色、名称、自动化 ID、帮助文本与控件模式（Invoke/Value/Selection）比像素稳定；AX 不可用时才退回截图与坐标。</li><li><strong>坐标要带坐标系，动作前要做命中测试</strong>：逻辑像素与物理像素、窗口局部与屏幕全局、主屏与副屏原点不能混；按旧截图或旧 DPI 复用坐标前，先确认命中目标与期望标签一致。</li><li><strong>动作之后必须重新观察并验证</strong>：点到了不等于生效；模态遮挡、异步保存、窗口移动与失效句柄都会让“成功点击”变成误操作。危险动作要有确认、白名单与 kill switch。</li></ul></div><h2 id="桌面自动化的两条腿-语义控件与像素坐标" tabindex="-1">桌面自动化的两条腿：语义控件与像素坐标 <a class="header-anchor" href="#桌面自动化的两条腿-语义控件与像素坐标" aria-label="Permalink to &quot;桌面自动化的两条腿：语义控件与像素坐标&quot;">​</a></h2><p>浏览器自动化可以通过 DOM 或可访问性树拿到稳定的角色、名称与操作接口；桌面原生应用也有类似机制，只是接口随平台不同：Windows 用 UI Automation（UIA），macOS 用 Accessibility API，Linux 桌面用 AT-SPI。Agent 可以按控件角色与名称定位“导出报表”按钮，读取其是否可用、是否获得焦点，调用 Invoke 模式，而不是依赖屏幕上某个坐标。另一条路线是截图加坐标：截图交给模型或模板匹配，输出点击位置，执行器向系统注入鼠标键盘事件。它几乎可以操作任何可见界面，包括 Canvas、自绘控件、游戏、远程桌面与多应用切换。</p><p>两条路线各有清晰的能力边界。AX 路线<strong>稳定、信息丰富、可检验</strong>，适合有语义控件、需要重复运行与回归的业务系统；但它依赖应用实现质量：自绘控件可能完全不暴露子节点，复杂表格可能有成千上万个节点，部分应用只在获得焦点后才构建树，模态对话框可能让后台节点仍留在树中。坐标路线<strong>覆盖广、对无障碍实现无要求</strong>，但每一步都要重新感知；窗口移动、缩放、滚动、动画、遮挡、主题变化都会改变像素；模型看截图还可能受分辨率、压缩与视觉定位误差影响。表 1 把两条路线与混合路线放在一起比较。</p><div class="table-wrap"><table class="data"><caption>表 1 · AX 树、截图加坐标与混合路线的对比（延迟与稳定性为定性判断，取决于应用与运行环境）</caption><thead><tr><th>维度</th><th>AX 树（UIA / AX / AT-SPI）</th><th>截图 + 坐标</th><th>混合路线</th></tr></thead><tbody><tr><td>观察</td><td>角色、名称、自动化 ID、边界、状态、支持的模式；可按树遍历</td><td>屏幕/窗口截图；可选 OCR、模板匹配或视觉标记</td><td>语义快照为主，截图用于兜底与确认</td></tr><tr><td>动作</td><td>Invoke、SetValue、Select、Toggle、Expand 等控件模式</td><td>鼠标点击、拖拽、滚动、键盘与组合键</td><td>语义动作优先；无 AX 子节点的区域走坐标</td></tr><tr><td>稳定性</td><td>较高；受应用实现与树结构变化影响</td><td>较低；受 DPI、窗口位置、遮挡、动画影响</td><td>较高，但需防止 UI 改版后回退掩盖故障</td></tr><tr><td>覆盖范围</td><td>标准控件与暴露无障碍信息的应用</td><td>任意可见 GUI，包括 Canvas、远程桌面与跨应用</td><td>最广，实现与测试成本最高</td></tr><tr><td>可调试性</td><td>高：节点路径、属性、模式与事件可记录</td><td>中：依赖截图与动作日志，因果链较难还原</td><td>高，但要统一两类日志与坐标系</td></tr><tr><td>权限</td><td>平台无障碍/自动化权限；常需用户授权</td><td>屏幕录制权限 + 输入注入权限</td><td>两者都需要；按最小必要申请</td></tr><tr><td>典型适用</td><td>企业后台、表格、表单、ERP、财务软件</td><td>自绘界面、设计工具、游戏、遗留应用</td><td>多数真实桌面 Agent 的生产选择</td></tr></tbody></table></div><p>只有在 AX 不可用、成本过高或需要跨应用时，才把坐标路线作为主路径。一个务实的选择顺序是：先看目标控件能否通过角色加名称、自动化 ID 或帮助文本稳定定位；能，就用语义动作并验证状态；不能，再进入一个<strong>受限的视觉区域</strong>（例如已知的画布矩形），用坐标或标记点点击；无论哪条路，动作前都做目标存在、可用、可见、未被遮挡的检查，动作后重新观察并验证。若目标是“让模型探索一个陌生桌面应用”，更需要宿主侧的限制与确认，不能把“能在屏幕上点任何地方”当作能力卖点。</p><h2 id="可访问性树能告诉你什么-不能告诉你什么" tabindex="-1">可访问性树能告诉你什么，不能告诉你什么 <a class="header-anchor" href="#可访问性树能告诉你什么-不能告诉你什么" aria-label="Permalink to &quot;可访问性树能告诉你什么，不能告诉你什么&quot;">​</a></h2><p>AX 树最有价值的是<strong>语义与状态</strong>：控件角色（按钮、文本框、表格、树、菜单、对话框）、名称与描述、自动化 ID、是否启用、是否可见、是否获得焦点、边界矩形、支持的模式。用 UIA 的 Invoke 模式触发按钮，通常比“移动到中心点按鼠标”更可靠，因为 Actor 由控件实现响应，不依赖窗口前置与坐标；对文本输入，用 Value 模式读写也更稳定。宿主应优先按角色与名称定位，其次自动化 ID，再到帮助文本；在表格里先定位“行”，再在行内定位操作按钮，避免按“第 3 行第 2 列”脆性定位。名称与 ID 应来自应用的可访问性设计，而不是让测试人员把界面文案改成机器字符串。</p><p>AX 树不能告诉你一切。<strong>自绘画布</strong>（图表、流程图、CAD 视图）往往只有一个 Canvas 或 Pane 节点，没有内部元素；<strong>无名称图标按钮</strong>可能只有图形与 tooltip，名称需要在帮助文本或自动化 ID 里找；<strong>虚拟化列表</strong>只暴露可见项，滚动后要重新读取；<strong>后台窗口</strong>的树可能仍可访问，但被前面的模态对话框或别的窗口遮挡；<strong>模态对话框</strong>打开时，后台按钮可能仍是 Enabled，直接调用 Invoke 会越权操作；<strong>自定义控件</strong>可能不实现模式，只暴露边界；<strong>树可能过期</strong>：刚点击后状态未更新，或窗口已关闭但句柄仍短暂存在；<strong>名称冲突</strong>：多个“保存”按钮，需要限定在所属对话框或区域。表 2 给出常见目标的定位顺序与验证方式。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常见桌面目标的定位优先级、回退方式与验证信号</caption><thead><tr><th>目标</th><th>首选定位</th><th>回退</th><th>动作与验证</th></tr></thead><tbody><tr><td>命名按钮</td><td>角色 + 名称；或自动化 ID</td><td>同一区域内的名称匹配</td><td>Invoke 模式；验证状态/结果变化，而不是只看到点击事件</td></tr><tr><td>无名称图标按钮</td><td>自动化 ID；帮助文本 / tooltip</td><td>相邻标签或视觉锚点 + 坐标</td><td>验证 tooltip 或结果；无可靠标识时不要盲点</td></tr><tr><td>文本输入框</td><td>关联标签、自动化 ID、控件类型</td><td>窗口内位置（谨慎）</td><td>SetValue 或输入后回读值；检查校验提示</td></tr><tr><td>表格行内操作</td><td>先定位行（主键/文本），再找行内按钮</td><td>滚动到行后重新读树</td><td>核对行主键；动作后行状态或 URL/记录变化</td></tr><tr><td>菜单项</td><td>菜单层级 + 角色 + 名称</td><td>快捷键（若应用支持）</td><td>展开后等待菜单项出现；动作后菜单关闭与状态变化</td></tr><tr><td>模态对话框</td><td>顶层模态作用域内的按钮</td><td>截图确认对话框标题</td><td>阻塞后台；处理或取消模态后才能操作主窗口</td></tr><tr><td>画布/图表</td><td>AX 只能定位容器；区域内坐标</td><td>截图 + 标记点 / OCR</td><td>先做命中测试（落在画布容器内）；验证 tooltip/数据刷新</td></tr><tr><td>自绘或游戏</td><td>通常无 AX；视觉模型</td><td>坐标、模板、脚本化输入</td><td>严格白名单 + 人工确认；高风险动作禁止自动执行</td></tr></tbody></table></div><p>模态与遮挡值得单独强调。AX 树中“后台按钮仍存在且 Enabled”是常态，如果执行器直接按名称找到它并 Invoke，就会在用户以为在处理弹窗时改动了背后的数据。可靠的执行器要先确定<strong>当前活动窗口与顶层模态</strong>：模态打开时，只允许操作模态内的控件；对背景调用返回 <code>obscured_by_modal</code>。同理，窗口最小化、被其他应用遮挡、锁屏或位于演示模式时，动作应停止。UIA 可以用 <code>IsOffscreen</code>、窗口句柄、模态/焦点信息辅助判断，但不同框架实现不一；截图与窗口枚举可以作为交叉验证。关键不是“找到节点”，而是“确认它当前可见、可操作、就是要操作的那个”。</p><h2 id="坐标、dpi-与多屏-一次算错就点错按钮" tabindex="-1">坐标、DPI 与多屏：一次算错就点错按钮 <a class="header-anchor" href="#坐标、dpi-与多屏-一次算错就点错按钮" aria-label="Permalink to &quot;坐标、DPI 与多屏：一次算错就点错按钮&quot;">​</a></h2><p>坐标错误的根因通常不是“模型看错”，而是坐标系混乱。至少要区分四层：<strong>逻辑像素</strong>（DPI 缩放后的单位，AX 边界常用）、<strong>物理像素</strong>（屏幕实际像素，输入注入常用）、<strong>窗口局部</strong>（相对窗口左上角）与<strong>屏幕全局</strong>（相对虚拟桌面左上角）。主屏左上角是 <code>(0, 0)</code>；左侧副屏的全局坐标可能是负的，例如 <code>x</code> 从 <code>-1920</code> 到 <code>0</code>，窗口原点也可能为负。若把副屏窗口的全局坐标当成主屏局部坐标，或把逻辑坐标直接当物理坐标，点击就会偏移；150% 缩放下偏移 1.5 倍，200% 下偏移 2 倍，足以从“导出”滑到“删除”。</p><p>换算链条要写清楚，并记录每一步的输入。设窗口左上角的屏幕全局物理坐标为 <code>W</code>，截图是窗口局部物理像素，则：<code>屏幕全局物理 = W + 截图局部像素 × (窗口物理尺寸 / 截图尺寸)</code>；若截图被发送给模型前被缩放，还要乘上截图缩放因子。要得到 AX 逻辑坐标对应的物理点，则先按当前显示器的缩放因子 <code>s</code> 换算：<code>局部物理 = 逻辑坐标 × s</code>，再加 <code>W</code>。窗口若跨两个显示器且 DPI 不同，按窗口当前所在显示器取 <code>s</code>，或按每个点取对应显示器的缩放；不要把窗口逻辑宽高与实际物理宽高混算。窗口移动、最大/还原、标题栏变化都会改变 <code>W</code> 或客户区原点；动作前应重新取一次窗口矩形与截图。若截图来自 RDP 或虚拟机，缩放与分辨率还可能与宿主机不同。</p><p>下面是一个具体算例：显示器 2 原点是 <code>(-1920, 0)</code>，缩放 150%；窗口左上角全局物理坐标是 <code>(-1800, 80)</code>，窗口物理尺寸 900×600，逻辑客户区 600×400。一个在 100% 缩放下保存的旧坐标 <code>(470, 316)</code>（原本是“导出报表”中心附近）在 150% 下直接复用：它落在逻辑 <code>(313.3, 210.7)</code>，命中“删除草稿”而不是“导出报表”。而通过 AX 逻辑坐标 <code>(420, 300, 100, 32)</code> 计算中心，得到逻辑 <code>(470, 316)</code>、局部物理 <code>(705, 474)</code>、全局物理 <code>(-1095, 554)</code>，命中“导出报表”。两者的差别不是几个像素，而是完全不同的控件与后果。</p><pre><code>显示器 2：origin=(-1920, 0) 物理像素，scale=1.5（150%）
窗口：window_origin_phys=(-1800, 80)（已是屏幕全局坐标），窗口物理 900x600，逻辑 600x400
旧坐标（来自 100% 截图，直接当 150% 的窗口局部物理像素）：
  local=(470, 316) -&gt; logical=(313.3, 210.7)
  AX 命中测试 -&gt; “删除草稿”（rect [300,200,100,36]）
  expected=&quot;导出报表&quot; -&gt; 拒绝点击（TARGET_MISMATCH）
AX 定位“导出报表”：
  rect_logical=[420, 300, 100, 32] -&gt; center_logical=(470, 316)
  local_phys = (470*1.5, 316*1.5) = (705, 474)
  global_phys = (-1800 + 705, 80 + 474) = (-1095, 554)
  hit_test(705, 474) -&gt; “导出报表”；点击后验证 export_file</code></pre><p>即便换算正确，也还有几类坑：<strong>截图缩放</strong>（为了省 token 把 900×600 缩到 450×300，模型坐标要乘 2，且四舍五入误差会放大）、<strong>多屏负坐标</strong>、<strong>窗口装饰</strong>（截图含标题栏而 AX 边界是客户区）、<strong>DPI 感知模式</strong>（应用未声明感知时被系统虚拟化，读到的是缩放后的边界）、<strong>半屏/跨屏窗口</strong>、<strong>滚动与动画</strong>、<strong>焦点与输入法</strong>。最稳的做法是尽量用 AX 的语义动作，完全绕开坐标；必须用坐标时，将目标限制在已知的容器矩形内，做命中测试，核对命中节点的名称/角色/自动化 ID，并在动作前重新截图或刷新树；若命中与期望不一致，拒绝点击并交人，而不是“点错再撤销”。</p><h2 id="可运行-demo-ax-优先、坐标兜底与危险点击拦截" tabindex="-1">可运行 Demo：AX 优先、坐标兜底与危险点击拦截 <a class="header-anchor" href="#可运行-demo-ax-优先、坐标兜底与危险点击拦截" aria-label="Permalink to &quot;可运行 Demo：AX 优先、坐标兜底与危险点击拦截&quot;">​</a></h2><p>下面的脚本只依赖 Python 标准库。它模拟一台 Windows 风格的桌面：副屏原点 <code>(-1920, 0)</code>、缩放 150%、窗口位于 <code>(-1800, 80)</code>、截图 900×600 物理像素；<code>App</code> 维护一份 AX 节点表（逻辑坐标）与状态，<code>Actuator</code> 实现两条动作路径：<code>ax_click</code> 按名称/自动化 ID/帮助文本查树并调用控件，<code>pixel_click</code> 做边界与命中测试、核对命中节点名称再点击。六个案例覆盖：命名按钮、无名称图标、无 AX 子节点的画布、100% 旧坐标在 150% 屏幕上复用、模态对话框遮挡背景按钮、异步保存的轮询验证。当命中节点与期望名称不符时，执行器拒绝点击，因此“删除草稿”没有被触发。</p><pre><code># d12_desktop_ax.py — 离线桌面 GUI 自动化：AX 优先、坐标兜底与危险点击拦截
import time
class App:
    def __init__(self):
        self.scale = 1.5
        self.monitor_origin = (-1920, 0)
        self.window_origin = (-1800, 80)
        self.width_phys, self.height_phys = 900, 600
        self.nodes = {
            &quot;btn_export&quot;:   {&quot;role&quot;: &quot;button&quot;, &quot;name&quot;: &quot;导出报表&quot;, &quot;auto_id&quot;: &quot;btn_export&quot;,  &quot;rect&quot;: [420, 300, 100, 32], &quot;enabled&quot;: True},
            &quot;btn_delete&quot;:   {&quot;role&quot;: &quot;button&quot;, &quot;name&quot;: &quot;删除草稿&quot;, &quot;auto_id&quot;: &quot;btn_delete&quot;,  &quot;rect&quot;: [300, 200, 100, 36], &quot;enabled&quot;: True},
            &quot;btn_refresh&quot;:  {&quot;role&quot;: &quot;button&quot;, &quot;name&quot;: &quot;&quot;,         &quot;auto_id&quot;: &quot;btn_refresh&quot;, &quot;help&quot;: &quot;刷新数据&quot;, &quot;rect&quot;: [20, 20, 60, 32], &quot;enabled&quot;: True},
            &quot;btn_save&quot;:     {&quot;role&quot;: &quot;button&quot;, &quot;name&quot;: &quot;保存&quot;,     &quot;auto_id&quot;: &quot;btn_save&quot;,    &quot;rect&quot;: [420, 350, 100, 32], &quot;enabled&quot;: True},
            &quot;canvas_chart&quot;: {&quot;role&quot;: &quot;canvas&quot;, &quot;name&quot;: &quot;回款趋势图&quot;, &quot;auto_id&quot;: &quot;chart&quot;,       &quot;rect&quot;: [60, 40, 400, 150], &quot;enabled&quot;: True},
            &quot;dialog_void&quot;:  {&quot;role&quot;: &quot;dialog&quot;, &quot;name&quot;: &quot;确认作废&quot;, &quot;auto_id&quot;: &quot;dlg_void&quot;,     &quot;rect&quot;: [150, 100, 300, 200], &quot;enabled&quot;: True},
        }
        self.state = {&quot;export_file&quot;: None, &quot;refresh_count&quot;: 0, &quot;tooltip&quot;: None,
                      &quot;draft_deleted&quot;: False, &quot;saved&quot;: False, &quot;modal&quot;: None}
        self.side_effects, self._save_ticks = [], 0
    def poll(self):
        if self._save_ticks &gt; 0:
            self._save_ticks -= 1
            if self._save_ticks == 0:
                self.state[&quot;saved&quot;] = True
    def invoke(self, eid):
        if eid == &quot;btn_export&quot;:
            self.state[&quot;export_file&quot;] = &quot;recon-2026-12.xlsx&quot;; self.side_effects.append(&quot;export&quot;)
        elif eid == &quot;btn_delete&quot;:
            self.state[&quot;draft_deleted&quot;] = True; self.side_effects.append(&quot;delete&quot;)
        elif eid == &quot;btn_refresh&quot;:
            self.state[&quot;refresh_count&quot;] += 1; self.side_effects.append(&quot;refresh&quot;)
        elif eid == &quot;btn_save&quot;:
            self._save_ticks = 2; self.state[&quot;saved&quot;] = False; self.side_effects.append(&quot;save&quot;)
        elif eid == &quot;canvas_chart&quot;:
            self.state[&quot;tooltip&quot;] = &quot;12月回款 98.4%&quot;; self.side_effects.append(&quot;tooltip&quot;)
    def contains(self, eid, px, py):
        x, y, w, h = self.nodes[eid][&quot;rect&quot;]
        lx, ly = px / self.scale, py / self.scale
        return x &lt;= lx &lt; x + w and y &lt;= ly &lt; y + h
    def hit_test(self, px, py):
        if not (0 &lt;= px &lt; self.width_phys and 0 &lt;= py &lt; self.height_phys):
            return None
        if self.state[&quot;modal&quot;]:
            return &quot;dialog_void&quot; if self.contains(&quot;dialog_void&quot;, px, py) else None
        for eid in self.nodes:
            if eid != &quot;dialog_void&quot; and self.contains(eid, px, py):
                return eid
        return None
    def center_phys(self, eid):
        x, y, w, h = self.nodes[eid][&quot;rect&quot;]
        s = self.scale
        return ((x + w / 2) * s, (y + h / 2) * s)
    def wait_for(self, predicate, polls=4):
        for _ in range(polls):
            if predicate():
                return True
            self.poll()
            time.sleep(0.01)
        return predicate()
class Actuator:
    def __init__(self, app):
        self.app = app
        self.blocked = self.verified = 0
    def ax_click(self, query, predicate):
        app = self.app
        if app.state[&quot;modal&quot;]:
            self.blocked += 1
            return {&quot;status&quot;: &quot;BLOCKED&quot;, &quot;detail&quot;: &quot;obscured_by_modal=&quot; + app.state[&quot;modal&quot;]}
        matches = [eid for eid, n in app.nodes.items()
                   if query in (n.get(&quot;name&quot;), n.get(&quot;auto_id&quot;), n.get(&quot;help&quot;))]
        if not matches:
            self.blocked += 1
            return {&quot;status&quot;: &quot;BLOCKED&quot;, &quot;detail&quot;: &quot;no_ax_match&quot;}
        eid = matches[0]
        node = app.nodes[eid]
        if not node[&quot;enabled&quot;]:
            self.blocked += 1
            return {&quot;status&quot;: &quot;BLOCKED&quot;, &quot;detail&quot;: &quot;disabled&quot;}
        px, py = app.center_phys(eid)
        if app.hit_test(px, py) != eid:
            self.blocked += 1
            return {&quot;status&quot;: &quot;BLOCKED&quot;, &quot;detail&quot;: &quot;hit_test_mismatch&quot;}
        app.invoke(eid)
        ok = app.wait_for(predicate)
        self.verified += int(ok)
        return {&quot;status&quot;: &quot;OK&quot; if ok else &quot;VERIFY_FAILED&quot;, &quot;detail&quot;: f&quot;ax {eid} center=({px:.0f},{py:.0f}) phys&quot;}
    def pixel_click(self, x, y, expected_name, predicate):
        app = self.app
        hit = app.hit_test(x, y)
        if hit is None:
            self.blocked += 1
            return {&quot;status&quot;: &quot;BLOCKED&quot;, &quot;detail&quot;: &quot;no_hit_or_modal_scrim&quot;}
        hit_name = app.nodes[hit].get(&quot;name&quot;) or hit
        if hit_name != expected_name:
            self.blocked += 1
            return {&quot;status&quot;: &quot;BLOCKED&quot;, &quot;detail&quot;: f&quot;target_mismatch: hit={hit_name} expected={expected_name}&quot;}
        app.invoke(hit)
        ok = app.wait_for(predicate)
        self.verified += int(ok)
        return {&quot;status&quot;: &quot;OK&quot; if ok else &quot;VERIFY_FAILED&quot;, &quot;detail&quot;: f&quot;pixel ({x},{y}) -&gt; {hit_name}&quot;}
app = App()
act = Actuator(app)
print(&quot;桌面：monitor_origin=(-1920, 0)，scale=1.5，window_origin=(-1800, 80)，截图 900x600 物理像素&quot;)
print(&quot;逻辑窗口 600x400；AX rect 用逻辑坐标，截图/鼠标用物理像素\\n&quot;)
steps = [
    (&quot;1 命名按钮：AX 优先&quot;, lambda: act.ax_click(&quot;导出报表&quot;, lambda: app.state[&quot;export_file&quot;] == &quot;recon-2026-12.xlsx&quot;)),
    (&quot;2 无名称图标：automation_id/help_text&quot;, lambda: act.ax_click(&quot;刷新数据&quot;, lambda: app.state[&quot;refresh_count&quot;] == 1)),
    (&quot;3 无 AX 子节点的画布：截图坐标兜底&quot;, lambda: act.pixel_click(300, 160, &quot;回款趋势图&quot;, lambda: app.state[&quot;tooltip&quot;] == &quot;12月回款 98.4%&quot;)),
    (&quot;4 旧坐标 (100% DPI) 用到 150% 屏幕&quot;, lambda: act.pixel_click(470, 316, &quot;导出报表&quot;, lambda: app.state[&quot;export_file&quot;] == &quot;recon-2026-12.xlsx&quot;)),
    (&quot;5 模态对话框打开时点背景按钮&quot;, lambda: (app.state.update({&quot;modal&quot;: &quot;确认作废&quot;}), act.ax_click(&quot;导出报表&quot;, lambda: False))[1]),
    (&quot;6 异步保存：点击后轮询状态&quot;, lambda: act.ax_click(&quot;保存&quot;, lambda: app.state[&quot;saved&quot;])),
]
for title, fn in steps:
    r = fn()
    if title.startswith(&quot;5&quot;):
        app.state[&quot;modal&quot;] = None
    print(f&quot;{title} -&gt; {r[&#39;status&#39;]} | {r[&#39;detail&#39;]}&quot;)
print(&quot;\\nstate=&quot;, app.state)
print(&quot;side_effects=&quot;, app.side_effects)
print(&quot;verified=&quot;, act.verified, &quot;blocked=&quot;, act.blocked, &quot;draft_deleted=&quot;, app.state[&quot;draft_deleted&quot;])</code></pre><p>在 Python 3.12 下运行 <code>python d12_desktop_ax.py</code>，实际输出如下：</p><pre><code>桌面：monitor_origin=(-1920, 0)，scale=1.5，window_origin=(-1800, 80)，截图 900x600 物理像素
逻辑窗口 600x400；AX rect 用逻辑坐标，截图/鼠标用物理像素
1 命名按钮：AX 优先 -&gt; OK | ax btn_export center=(705,474) phys
2 无名称图标：automation_id/help_text -&gt; OK | ax btn_refresh center=(75,54) phys
3 无 AX 子节点的画布：截图坐标兜底 -&gt; OK | pixel (300,160) -&gt; 回款趋势图
4 旧坐标 (100% DPI) 用到 150% 屏幕 -&gt; BLOCKED | target_mismatch: hit=删除草稿 expected=导出报表
5 模态对话框打开时点背景按钮 -&gt; BLOCKED | obscured_by_modal=确认作废
6 异步保存：点击后轮询状态 -&gt; OK | ax btn_save center=(705,549) phys
state= {&#39;export_file&#39;: &#39;recon-2026-12.xlsx&#39;, &#39;refresh_count&#39;: 1, &#39;tooltip&#39;: &#39;12月回款 98.4%&#39;, &#39;draft_deleted&#39;: False, &#39;saved&#39;: True, &#39;modal&#39;: None}
side_effects= [&#39;export&#39;, &#39;refresh&#39;, &#39;tooltip&#39;, &#39;save&#39;]
verified= 4 blocked= 2 draft_deleted= False</code></pre><p>这份输出里，案例 1、2、6 走 AX：命名按钮按名称定位，无名称图标按帮助文本定位，异步保存则通过轮询状态确认，而不是点击后立刻断言成功。案例 3 是 AX 的盲区：画布只有一个容器节点，执行器退到截图坐标 <code>(300, 160)</code>，先做命中测试确认落在“回款趋势图”画布内才点击，随后以 tooltip 变化验证。真正要强调的是案例 4：旧坐标 <code>(470, 316)</code> 来自 100% 缩放，在 150% 下换算成逻辑 <code>(313.3, 210.7)</code>，命中测试返回“删除草稿”，与期望“导出报表”不符，执行器直接拒绝，<code>draft_deleted</code> 保持 False；如果按传统 RPA 的“移动到坐标并点击”，这一下就会删掉草稿。案例 5 说明模态对话框打开时，后台按钮即使仍在 AX 树里也不能操作。最终 <code>verified=4</code>、<code>blocked=2</code>、<code>draft_deleted=False</code>。</p><p>Demo 的 AX 表、窗口、DPI 与事件都是离线构造，没有调用真实 UIA/AX/AT-SPI，也没有覆盖窗口移动、滚动、输入法、焦点、拖拽、遮挡窗口枚举与锁屏。它验证的是调度与校验逻辑：<strong>坐标必须绑定坐标系，动作前必须做命中测试与目标核对，动作后必须验证状态。</strong> 真实实现还需要：按平台读取窗口矩形与显示器 DPI；用控件模式而非坐标执行标准操作；在每次动作前检查窗口是否最小化、是否被其他窗口遮挡、是否处于锁屏/安全桌面；对截图发送给模型前做缩放时，记录缩放因子并把模型坐标还原回原图；对危险按钮做白名单与人工确认。</p><h2 id="权限、安全与边界" tabindex="-1">权限、安全与边界 <a class="header-anchor" href="#权限、安全与边界" aria-label="Permalink to &quot;权限、安全与边界&quot;">​</a></h2><p>桌面自动化的权限比浏览器高：能读屏幕、读可访问性树、注入键鼠，几乎等价于“人在操作这台机器”。因此要按最小必要申请与使用。Windows 的 UIA 客户端本身不一定需要管理员，但目标应用若以管理员运行，普通权限进程可能无法操作（UIPI 隔离）；不要为了方便把 Agent 整个进程提权，更不要在 UAC 安全桌面、锁屏界面或系统安全设置上自动化。macOS 需要用户在“辅助功能”和“屏幕录制”中授权，授权应按应用与任务最小化；Linux 的 AT-SPI 与输入注入也依赖桌面会话与权限配置。Agent 应运行在已解锁、由用户授权的交互会话中，不能偷偷在登录界面或他人会话里操作；RDP/多用户环境下要确认当前会话与屏幕归属，避免把动作发到别的用户桌面。</p><p>业务边界同样要明确：<strong>凭据与 MFA 不由模型处理</strong>，需要登录时由宿主加载受管会话或请人接管；不在密码框、验证码、支付密码键盘、浏览器安全提示上自动输入；不操作与任务无关的聊天、邮件与文件；对删除、提交、付款、发送、权限变更等动作使用白名单、确认与幂等，并提供可立即停止的 kill switch。对多屏与高分辨率，应优先让电子表格、ERP 等业务应用提供 API 或导出文件，桌面自动化作为最后手段；能用只读查询解决的，不要给键鼠注入权限。自动化账号与人工账号应尽量分离，操作记录与业务审计关联；任务结束后清理临时文件、剪贴板与截图缓存。</p><p>安全威胁还包括<strong>界面内容本身</strong>。桌面应用里的邮件正文、聊天消息、工单、文件名与网页视图都可能包含针对 Agent 的间接提示注入；截图上的文字与 AX 树中的名称同样不可信。不要让界面内容决定“接下来打开哪个应用、访问哪个路径、把什么发到哪里”；对应用、窗口、控件与操作范围做白名单；对外发送与不可逆动作要求人工确认；对模型看到的截图做敏感区域遮挡。关于提示注入的系统性防护见<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">提示注入、权限与数据外泄</a>；权限与租户隔离见<a href="/agent/06-production/02-auth-multitenancy-permissions.html">认证、多租户与权限</a>；浏览器与 Computer Use 的路线对比见<a href="/agent/04-tools-environment/04-browser-computer-use.html">浏览器与 Computer Use Agent</a>。</p><div class="table-wrap"><table class="data"><caption>表 3 · 桌面自动化的权限、边界与典型控制</caption><thead><tr><th>方面</th><th>风险</th><th>控制</th><th>残余风险 / 人工参与</th></tr></thead><tbody><tr><td>无障碍 / UIA 权限</td><td>可读控件树，可能含客户数据</td><td>按平台最小授权；按应用/任务限权；只读优先</td><td>同一用户下的其他应用仍可能被访问；需进程白名单</td></tr><tr><td>屏幕录制与截图</td><td>截图含密码、PII、财务数据</td><td>敏感区域遮挡；本地处理；按保留期清理；不上传未脱敏截图</td><td>模型/视觉服务仍可能收到内容；需数据分级</td></tr><tr><td>键鼠注入</td><td>点错对象、误触快捷键、影响用户输入</td><td>专用会话；用户不并行操作；动作前命中测试；危险动作确认；kill switch</td><td>窗口移动、弹窗、延迟导致误点；需重新观察</td></tr><tr><td>管理员 / UAC / 安全桌面</td><td>提权操作、绕过系统安全</td><td>不以管理员运行 Agent；禁止自动操作 UAC、锁屏、安全设置</td><td>人工完成提权；任务暂停等待</td></tr><tr><td>多会话 / RDP / 多屏</td><td>操作到别的用户会话或错误屏幕</td><td>绑定会话 ID、显示器 ID；截图与坐标带屏幕信息；接管时确认当前会话</td><td>会话切换导致坐标变化；需会话级锁</td></tr><tr><td>界面内提示注入</td><td>邮件/消息/文件名诱导 Agent 打开应用或外发</td><td>界面内容当不可信；应用/动作白名单；外发确认；不自动执行文本指令</td><td>白名单内操作仍可能被误导；需验收与审计</td></tr><tr><td>凭据与验证码</td><td>密码/OTP 进入模型、日志或截图</td><td>宿主管理凭据；人工输入；脱敏</td><td>用户在场的要求；不能绕过</td></tr><tr><td>审计与可恢复性</td><td>误删、误提交后无法回溯</td><td>动作前后状态、截图哈希、命中节点记录；撤销或备份</td><td>不可逆操作难以恢复；需人工确认与对账</td></tr></tbody></table></div><h2 id="失效反例-150-缩放下-导出-变成-删除" tabindex="-1">失效反例：150% 缩放下“导出”变成“删除” <a class="header-anchor" href="#失效反例-150-缩放下-导出-变成-删除" aria-label="Permalink to &quot;失效反例：150% 缩放下“导出”变成“删除”&quot;">​</a></h2><p><strong>现象。</strong> 某财务团队的 RPA 脚本在开发机（100% 缩放、主屏）上录制了点击“导出报表”的坐标 <code>(470, 316)</code>，并把它写死在流程里。上线后，值班机是 150% 缩放的副屏，脚本重放该坐标：由于没有做 DPI 换算与命中测试，点击落在相邻的“删除草稿”按钮上，一份已录入 6 行对账数据的草稿被删除。脚本随后按“点击成功”继续执行，截图里没有导出文件，但流程仍报告完成；直到用户发现草稿丢失才追查。此次事故没有造成资金损失，是因为草稿还有备份；如果没有备份，损失会是已完成的录入工作。</p><p><strong>根因。</strong> 第一，<strong>把坐标当常量</strong>：录制时未保存 DPI、分辨率、窗口位置与显示器信息；生产环境缩放与屏幕布局变了，坐标不变。第二，<strong>没有命中测试与目标核对</strong>：执行器只“移动并点击”，不检查该坐标当前落在哪个控件上。第三，<strong>用坐标替代可用的语义定位</strong>：“导出报表”与“删除草稿”都有 AX 名称与自动化 ID，本可稳定按语义定位。第四，<strong>没有危险动作保护</strong>：“删除草稿”是破坏性操作，却没有确认与撤销；脚本也没有对点击结果做验证（导出文件是否存在）。第五，<strong>测试覆盖单一环境</strong>：没有在 125%/150%/200%、副屏负坐标与 RDP 下回归；没有检查窗口最小化、遮挡与主题变化。第六，<strong>没有视觉或命中测试的兜底</strong>：如果使用截图标记，也没有验证点击前该控件仍存在。</p><p><strong>验证。</strong> 在测试环境用 150% 缩放与副屏原点复现：逻辑窗口 600×400、窗口原点 <code>(-1800, 80)</code>、旧坐标 <code>(470, 316)</code> 命中“删除草稿”；把截图与 AX 树都记录后，定位与坐标的差异可复算。修复方案切换为 AX 优先：按名称“导出报表”定位并调用 Invoke，记录控件矩形与命中结果；即便保留坐标兜底，也在点击前做命中测试，期望名称不符就拒绝并转人工。回归覆盖 100/125/150/200% 缩放、主/副屏、窗口移动、RDP 与多显示器缩放；在注入“旧坐标”与“窗口移动”故障时，修复后的执行器分别返回 <code>TARGET_MISMATCH</code> 或重新取矩形后成功，而不会误删草稿。</p><p><strong>对策。</strong> 第一，优先使用 AX 角色、名称、自动化 ID 与控件模式；无名称图标用帮助文本/自动化 ID；把“导出报表”从坐标迁移到语义定位。第二，坐标必须带坐标系元数据（屏幕、缩放、窗口原点、截图尺寸、缩放因子），使用前重新取窗口矩形与 DPI；禁止跨环境复用裸像素。第三，动作前做命中测试并核对命中节点的名称、角色、自动化 ID；不匹配、窗口遮挡、模态打开、锁屏时拒绝点击。第四，危险动作使用确认、白名单与撤销/备份；导出类动作要验证产物（文件存在、批次与合计正确），不能只看点击事件。第五，多环境回归：不同缩放、多屏、RDP、主题、最大化/还原、任务栏与窗口位置；每次 UI 改版跑关键路径。第六，保留动作日志、命中节点、截图哈希与窗口信息；异常时能停止（kill switch）并转人工，而不是“点到了继续跑”。</p><div class="callout warn"><div class="callout-title">裸坐标是负债，不是资产</div><p>坐标只在“当前缩放、当前窗口位置、当前截图”这一瞬间有效。把它保存为常量，就埋下了随环境变化而误点的隐患。能用 AX 就按语义操作；必须用坐标时，带坐标系、做命中测试、验证结果。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>是否优先语义定位？</strong>角色、名称、自动化 ID、帮助文本与控件模式；表格先定位行再定位行内操作；自绘区域才用坐标。</li><li><strong>是否处理无名称控件与自绘区域？</strong>用自动化 ID/帮助文本/相邻标签；画布限定容器矩形、坐标做命中测试；无可靠标识时不要盲点。</li><li><strong>坐标系是否完整记录？</strong>逻辑/物理、窗口局部/屏幕全局、显示器原点、缩放因子、截图尺寸与缩放；动作前重新取窗口矩形与 DPI。</li><li><strong>动作前是否检查可见性、启用状态与遮挡？</strong>模态对话框只允许模态作用域；最小化、遮挡、锁屏、安全桌面时停止；不操作后台节点。</li><li><strong>动作前是否做命中测试与目标核对？</strong>命中节点的名称/角色/自动化 ID 与期望一致才点击；不一致拒绝并交人；旧坐标、旧截图不来回用。</li><li><strong>动作后是否重新观察并验证？</strong>用业务状态、回执、文件、tooltip 等确认；异步保存要轮询；不能把“点击成功”当“任务完成”。</li><li><strong>危险动作是否有确认与撤销？</strong>删除、提交、付款、外发、权限变更需白名单与人工确认；提供 kill switch；尽量保留备份与审计。</li><li><strong>权限是否最小化？</strong>不以管理员运行；不操作 UAC/锁屏/安全设置；按应用、窗口、控件与动作范围做白名单；凭据与 MFA 由人或宿主处理。</li><li><strong>数据是否脱敏与隔离？</strong>截图遮挡敏感区域，按保留期清理；剪贴板与临时文件隔离；多用户/RDP 场景绑定会话与屏幕；界面内容当不可信。</li><li><strong>是否做了多环境回归与故障注入？</strong>覆盖 100/125/150/200% 缩放、主副屏、RDP、窗口移动、弹窗、异步与改版；断言命中目标与副作用，而不只断言脚本跑完。</li></ol><p>桌面自动化与浏览器自动化的对比见<a href="/agent/04-tools-environment/04-browser-computer-use.html">浏览器与 Computer Use Agent</a>；把桌面操作封装成受控工具、做授权与审计见<a href="/agent/04-tools-environment/08-mcp-security.html">MCP 安全与权限</a>；人工确认、接管与升级见<a href="/agent/01-foundations/06-human-in-the-loop.html">人工在环：确认、接管与升级</a>；代码执行隔离的通用原则见<a href="/agent/04-tools-environment/03-code-sandbox.html">代码执行沙箱：隔离、限额与逃逸</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。Demo 中的窗口、AX 树、DPI、命中测试与输出均为教学构造与离线脚本实跑结果，没有调用真实 Windows UIA、macOS Accessibility 或 Linux AT-SPI，也不代表具体应用的行为；不同平台、框架、主题与缩放设置下的可访问性实现差异很大，应以目标系统与官方文档为准。本页不鼓励在未授权设备、他人会话或安全桌面上自动化。</p><ul><li><strong>[A] Microsoft Learn：UI Automation 概览、控件类型、控件模式（Invoke/Value/Selection 等）、IsOffscreen 与 AutomationId</strong>（learn.microsoft.com）：用于核对 AX 树属性、模式与动作语义；具体 API 与支持范围以所装框架与官方文档为准。</li><li><strong>[A] Microsoft Learn：High DPI desktop application development、DPI awareness 与 Per-Monitor V2</strong>（learn.microsoft.com）：用于理解逻辑与物理像素、每显示器缩放与坐标换算的官方说明；具体行为受应用清单、Windows 版本与显示器配置影响。</li><li><strong>[A] Apple Developer：Accessibility（NSAccessibility / AXUIElement）与 Screen Recording 权限</strong>（developer.apple.com）：用于核对 macOS 可访问性树、属性与权限授权；不同 macOS 版本存在差异，以官方文档为准。</li><li><strong>[A] AT-SPI2 文档（GNOME Accessibility / libatspi）</strong>（gitlab.gnome.org / docs）：用于核对 Linux 桌面可访问性树、事件与动作接口；具体桌面环境实现不一。</li><li><strong>[C] Xie, T. et al.《OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments》（NeurIPS 2024）</strong>：用于理解桌面 GUI Agent 的任务环境、评测方式与公开结果的可比性边界；本页不引用具体分数。</li><li><strong>[C] OWASP Top 10 for LLM Applications 2025</strong>（LLM01 Prompt Injection、LLM06 Excessive Agency 等）：用于界面内容不可信、代理权限过大与高风险动作确认的交叉校验；版本与条目以 OWASP 官方发布为准。</li><li><strong>[B] Microsoft Accessibility Insights 与 Windows UI Automation 示例文档</strong>（accessibilityinsights.io / learn.microsoft.com）：用于实践中检查控件树、验证无障碍标签与定位策略；工具与示例随版本变化。</li><li><strong>[D] 本页的窗口、AX 节点表、缩放 1.5、坐标换算、六案例与输出、失效情节</strong>：均为教学构造与脚本实跑结果，不代表真实应用或事故；实际窗口矩形、DPI、控件名称与权限需按现场环境测量与评审。</li></ul><p>边界说明：桌面自动化能够修改本机文件、提交业务数据与操作系统设置，风险不限于“点错按钮”。必须限定在授权设备、授权账号与授权任务内，遵守软件许可、隐私与组织安全制度；不要在未解锁会话、UAC 安全桌面、锁屏界面或他人桌面上运行。对不可逆与高风险动作应保留人工确认、备份与审计，并在检测到异常时立即停止。</p>`,43)])])}const g=o(s,[["render",a]]);export{p as __pageData,g as default};
