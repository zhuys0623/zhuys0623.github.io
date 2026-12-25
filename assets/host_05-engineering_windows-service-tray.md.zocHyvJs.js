import{_ as t,o,c as n,a6 as s}from"./chunks/framework.CQJJZeXE.js";const S=JSON.parse('{"title":"Windows 后台服务与托盘：权限、守护与升级重启 Demo","description":"讲清 Windows 服务与托盘进程的分工、Session 0 隔离、UAC 权限、命名管道与升级重启顺序；附可运行的命名管道单实例/重连 Demo、SCM 服务骨架与失效排查清单。","frontmatter":{"title":"Windows 后台服务与托盘：权限、守护与升级重启 Demo","description":"讲清 Windows 服务与托盘进程的分工、Session 0 隔离、UAC 权限、命名管道与升级重启顺序；附可运行的命名管道单实例/重连 Demo、SCM 服务骨架与失效排查清单。","outline":[2,3]},"headers":[],"relativePath":"host/05-engineering/windows-service-tray.md","filePath":"host/05-engineering/windows-service-tray.md","lastUpdated":1798114082000}'),d={name:"host/05-engineering/windows-service-tray.md"};function c(r,e,a,i,l,g){return o(),n("div",null,[...e[0]||(e[0]=[s(`<header class="doc-head"><div class="eyebrow">HOST · 05 · 工程化与交付</div><h1>Windows 后台服务与托盘：权限、守护与升级重启 Demo</h1><p class="doc-lead">很多上位机的第一版把“后台采集”和“界面”塞进同一个 exe：关掉窗口数据就断，最小化到托盘又会被误以为程序已退出；改成 Windows 服务后，又发现服务里弹不出窗口、托盘连不上、升级时文件占用、重启后双实例。问题不在某一个 API，而在服务、托盘、安装器的职责与权限边界没分清。本文从 Session 0 隔离讲到命名管道、UAC 与升级顺序，并给出一个在本机实际运行的命名管道 Demo 和一份 Win32 SCM 骨架。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-ENG-SVC</span><span class="chip">维度：05 · 工程化与交付</span><span class="chip">对象：Windows 10/11 工控机、长期运行的采集/网关</span><span class="chip tone-brand">基线：Windows 服务控制管理器 · Qt 6.8 · Node.js 24</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>服务不能弹 UI：</strong>自 Windows Vista 起服务运行在 Session 0，与登录用户的桌面隔离；Windows 10 1803 之后“交互式服务检测”也已移除。需要界面的部分必须放在用户会话里的托盘/陪跑进程。</li><li><strong>托盘是“可关的界面”，服务是“不可关的采集”：</strong>两者是两个进程，通过命名管道等本地 IPC 通信；退出托盘不等于停止服务，停止服务必须走服务控制管理器（SCM）或安装器的显式流程。</li><li><strong>启动要快、状态要真：</strong><code>ServiceMain</code> 必须尽快上报 <code>RUNNING</code>，长初始化放后台；否则 SCM 启动超时会报 1053，托盘看到的只是“服务起不来”。</li><li><strong>升级是“停—等—换—起—验”：</strong>先停服务并等到 <code>STOPPED</code>，再替换文件，再启动并做健康检查；托盘保持运行、按退避重连，不参与替换文件。</li></ul></div><h2 id="工程现场-关掉托盘-数据就断了" tabindex="-1">工程现场：关掉托盘，数据就断了 <a class="header-anchor" href="#工程现场-关掉托盘-数据就断了" aria-label="Permalink to &quot;工程现场：关掉托盘，数据就断了&quot;">​</a></h2><p>某老化房上位机最初是一个带界面的 exe：操作员点右上角关闭，窗口消失、进程退出，采集数据随之中断；后来改成“关闭即最小化到托盘”，又遇到操作员注销后被带走的经典问题——进程在用户会话里，注销或切换用户就没了。改装成 Windows 服务后，服务里调用的 <code>QMessageBox</code> 没人能点，启动时卡在“等待用户确认”，SCM 30 秒后判定超时（错误 1053），事件日志里只有“服务没有及时响应启动或控制请求”。</p><p>随后研发给服务加了一个托盘程序：托盘登录后启动，连服务的命名管道；但托盘和安装器都以管理员身份运行时，普通账户登录后托盘连不上管道；升级安装时先删文件再停服务，旧进程占着 exe 与 DLL，替换失败；最后又因为托盘和服务互相拉起，升级后同时出现两个采集实例。复盘下来，每个故障都能在“职责划分—会话隔离—权限—启动/停止顺序”这四步里找到位置。下面按这四步把设计讲清楚。</p><h2 id="session-0-为什么服务里弹不出窗口" tabindex="-1">Session 0：为什么服务里弹不出窗口 <a class="header-anchor" href="#session-0-为什么服务里弹不出窗口" aria-label="Permalink to &quot;Session 0：为什么服务里弹不出窗口&quot;">​</a></h2><p>Windows 的服务由服务控制管理器（SCM，Service Control Manager）启动，运行在 Session 0；用户登录后，桌面、资源管理器与托盘程序运行在各自的交互式会话（Session 1 起）。Session 0 没有可交互的桌面，服务里创建的窗口、<code>MessageBox</code>、<code>QWidget::show()</code> 用户都看不到；服务也不应该去枚举或模拟用户输入。Windows 10 1803 起“交互式服务检测”功能被移除，过去那种“服务弹一个提示让用户点击切到桌面”的后路也不存在了。</p><p>因此正确的架构是<strong>拆成两个进程</strong>：后台服务（Windows Service）负责采集、协议、落盘与对外接口，开机自启、无人登录也能运行；托盘/陪跑程序（Tray Agent）在用户登录后启动，负责状态展示、通知、打开主界面与接收用户操作。两者通过命名管道（<code>\\\\.\\pipe\\&lt;name&gt;</code>）或本地套接字交换少量 JSON 消息。如果确实需要图形主界面，也应由托盘进程按需拉起，屏幕会话中的主界面再通过同一套 IPC 读取服务的数据。</p><p>这个拆分还带来一个好处：服务可以配置为失败自动恢复（SCM 的恢复策略），托盘崩溃只影响界面，不影响采集；用户注销或切换会话时，服务继续运行，新的登录会话重新启动托盘并连上即可。反过来，如果服务把“界面是否打开”当成采集前提，就会在无人值守时停摆——后台服务应默认不需要任何用户会话。</p><div class="table-wrap"><table class="data"><caption>表 1 · 服务、托盘、安装器与 SCM 的职责边界（条件：Windows 10/11；服务默认以 LocalSystem 或专用服务账户运行）</caption><thead><tr><th>组件</th><th>运行身份与会话</th><th>负责</th><th>不该做</th><th>失效后的表现</th></tr></thead><tbody><tr><td>后台服务</td><td>LocalSystem、虚拟账户或专用服务账户；Session 0</td><td>采集、协议、落盘、命名管道服务端、健康状态、自动恢复</td><td>弹窗、依赖用户桌面、等待用户输入、持有界面对象</td><td>采集中断；事件日志有 7000/7009/1053 等记录</td></tr><tr><td>托盘/陪跑进程</td><td>登录用户；交互会话</td><td>托盘图标、通知、状态展示、打开主界面、向服务发命令</td><td>直接读写服务的数据文件；以管理员身份常驻；作为采集唯一入口</td><td>界面看不到状态，但采集仍应继续</td></tr><tr><td>安装器/升级器</td><td>提升权限（UAC）；由用户触发</td><td>安装服务、配恢复策略、停服务、换文件、启动并健康检查、失败回滚</td><td>在服务运行时覆盖 exe/DLL；把托盘当守护进程</td><td>文件占用、半升级、服务起不来</td></tr><tr><td>SCM</td><td>系统；Session 0</td><td>启动/停止/恢复服务，报告状态，执行恢复动作</td><td>替应用判断业务健康</td><td>无恢复动作时服务停了就是停了</td></tr><tr><td>配置与日志</td><td>机器级目录 + 事件日志/文件</td><td>服务配置、运行日志、升级记录</td><td>把配置放用户目录；只写界面日志</td><td>切换用户后配置丢失；无人值守时无日志</td></tr></tbody></table></div><h2 id="服务生命周期-scm-要的是状态-不是-我启动了" tabindex="-1">服务生命周期：SCM 要的是状态，不是“我启动了” <a class="header-anchor" href="#服务生命周期-scm-要的是状态-不是-我启动了" aria-label="Permalink to &quot;服务生命周期：SCM 要的是状态，不是“我启动了”&quot;">​</a></h2><p>一个 Win32 服务进程的入口是 <code>StartServiceCtrlDispatcherW()</code>，它把主线程交给 SCM，并在服务启动时回调 <code>ServiceMain</code>。<code>ServiceMain</code> 里第一件事是 <code>RegisterServiceCtrlHandlerW()</code> 注册控制处理函数，然后通过 <code>SetServiceStatus()</code> 依次上报 <code>START_PENDING</code>、<code>RUNNING</code>；收到 <code>SERVICE_CONTROL_STOP</code> 时上报 <code>STOP_PENDING</code>、通知工作线程停止、等待收尾完成，再上报 <code>STOPPED</code>。如果启动超过 SCM 的等待上限（默认约 30 秒，可用注册表 <code>ServicesPipeTimeout</code> 调整，不建议依赖改注册表），会得到错误 1053 与事件日志 7000/7009。</p><p>所以 <code>ServiceMain</code> 里只做“必须同步完成”的事：注册控制处理、打开日志、读配置、启动工作线程与管道监听，然后立刻上报 <code>RUNNING</code>。连接数据库、等待网络、扫描设备、加载大模型这类可能耗时的工作放到后台线程，并用 <code>SERVICE_START_PENDING</code> 的 <code>WaitHint</code> 定期续报；如果启动失败，上报 <code>STOPPED</code> 并写清楚错误码与事件日志。停止时同理：<code>SERVICE_CONTROL_STOP</code> 只是“请求”，工作线程要在合理时间内退出（例如 10–20 秒预算），超时会被 SCM 或系统终止。</p><p>恢复动作要显式配置。Windows 服务默认并不会“自动重启”（取决于系统与安装方式），应通过安装器调用 <code>ChangeServiceConfig2</code>（<code>SERVICE_CONFIG_FAILURE_ACTIONS</code>）或命令行 <code>sc.exe failure</code> 设置第一次/第二次/后续失败的恢复动作与重置时间；同时把恢复次数、重置时间与告警写进运维文档。注意恢复动作处理的是“服务进程异常退出/启动失败”，不是“业务卡死但进程还在”——后者需要应用层健康检查（如看门狗线程、管道无响应计数），必要时主动退出让 SCM 重启。</p><pre><code>// PlantAgentService.cpp — Win32 SCM 骨架（Qt 6 + Win32，示意，未在本机编译）
SERVICE_STATUS_HANDLE g_handle = nullptr;
SERVICE_STATUS g_status{};
HANDLE g_stopEvent = nullptr;

void report(DWORD state, DWORD exitCode = NO_ERROR, DWORD waitHintMs = 0) {
    g_status.dwServiceType = SERVICE_WIN32_OWN_PROCESS;
    g_status.dwCurrentState = state;
    g_status.dwControlsAccepted = (state == SERVICE_RUNNING) ? (SERVICE_ACCEPT_STOP | SERVICE_ACCEPT_SHUTDOWN) : 0;
    g_status.dwWin32ExitCode = exitCode;
    g_status.dwWaitHint = waitHintMs;
    g_status.dwCheckPoint = (state == SERVICE_START_PENDING || state == SERVICE_STOP_PENDING) ? 1 : 0;
    SetServiceStatus(g_handle, &amp;g_status);
}
void WINAPI ctrlHandler(DWORD ctrl) {
    switch (ctrl) {
    case SERVICE_CONTROL_STOP:
    case SERVICE_CONTROL_SHUTDOWN:
        report(SERVICE_STOP_PENDING, NO_ERROR, 15000);
        SetEvent(g_stopEvent);              // 工作线程看到后保存状态、关管道、退出
        break;
    case SERVICE_CONTROL_INTERROGATE:
        report(g_status.dwCurrentState);
        break;
    default:
        break;
    }
}
void WINAPI serviceMain(DWORD, LPWSTR *) {
    g_handle = RegisterServiceCtrlHandlerW(L&quot;PlantAgent&quot;, ctrlHandler);
    if (!g_handle) return;
    g_stopEvent = CreateEventW(nullptr, TRUE, FALSE, nullptr);
    report(SERVICE_START_PENDING, NO_ERROR, 5000);
    // 只做轻量同步工作：初始化日志、装载配置、启动工作线程与管道监听
    startWorkerAsync(g_stopEvent);          // 网络/设备初始化在后台做，不阻塞这里
    report(SERVICE_RUNNING);
    WaitForSingleObject(g_stopEvent, INFINITE);
    stopWorkerAndJoin();                    // 在预算内收尾
    report(SERVICE_STOPPED);
}
int wmain() {
    SERVICE_TABLE_ENTRYW table[] = {
        { const_cast&lt;LPWSTR&gt;(L&quot;PlantAgent&quot;), serviceMain },
        { nullptr, nullptr }
    };
    if (!StartServiceCtrlDispatcherW(table)) {
        // 记录 GetLastError()；只有以服务方式启动时 SCM 才会调用 serviceMain
        return 1;
    }
    return 0;
}
</code></pre><p>安装与管理常用 <code>sc.exe</code>：<code>sc.exe create PlantAgent binPath= &quot;\\&quot;C:\\Program Files\\Plant\\PlantAgent.exe\\&quot; --service&quot; start= auto obj= &quot;NT SERVICE\\PlantAgent&quot;</code>（注意 <code>binPath=</code> 后必须有空格；路径含空格要用转义引号）；<code>sc.exe query PlantAgent</code> 看状态，<code>sc.exe stop</code>/<code>start</code> 控制，<code>sc.exe failure PlantAgent reset= 86400 actions= restart/5000/restart/10000/none/0</code> 配恢复。服务名与显示名要稳定，升级时不能靠“删了重装”改变服务名；卸载前先停服务并确认 <code>STOPPED</code>，必要时删除残留的服务注册项。安装器自身应记录每一步的结果与日志，不能只弹一个“安装完成”。</p><h2 id="命名管道-托盘与服务之间那根细线" tabindex="-1">命名管道：托盘与服务之间那根细线 <a class="header-anchor" href="#命名管道-托盘与服务之间那根细线" aria-label="Permalink to &quot;命名管道：托盘与服务之间那根细线&quot;">​</a></h2><p>托盘与服务之间不需要网络端口，命名管道就够：服务创建 <code>\\\\.\\pipe\\PlantAgent</code>，托盘用同一名字连接，消息采用“一行一个 JSON”或“长度前缀 + JSON”。Qt 6 里可以用 <code>QLocalServer</code>/<code>QLocalSocket</code> 封装（Windows 上映射到命名管道），也可以用 Win32 的 <code>CreateNamedPipe</code> 自己控制超时与安全描述符。管道的好处是天然按机器隔离、不开 TCP 端口、可用 Windows ACL 限定访问；难点也在 ACL 与身份：服务以 LocalSystem 运行，普通用户默认未必能连接，必须显式授权。</p><p>建议把安全做成三层。第一层是<strong>ACL</strong>：管的访问权限只给需要的用户组（例如 <code>PlantOperators</code>）与服务自身，不给 Everyone；Qt 的 <code>QLocalServer::setSocketOptions()</code> 可按用户/组/其他/世界选择访问范围，但跨平台默认值不同，Windows 上更稳妥的是用 Win32 安全描述符或在安装时用 <code>sc.exe sdset</code> 之外的专门工具配置，并做“普通用户能连、其他域用户不能连”的实测。第二层是<strong>身份与令牌</strong>：服务端在连接建立后校验客户端令牌（可放在仅当前用户可读的受保护文件里，或由服务在登录时生成并通过安全通道下发）；不要只靠“知道管道名”当成认证，管道名是可枚举的。第三层是<strong>命令白名单</strong>：托盘只能发 <code>status</code>、<code>start_scan</code>、<code>stop_scan</code>、<code>reload_config</code> 这类有限命令，服务端用枚举校验，拒绝未知命令与超长载荷，永远不提供“执行任意脚本/任意 SQL”的通道。</p><p>如果服务需要代表调用者做文件操作（例如导出到用户目录），要特别小心：服务运行在 Session 0，不能直接写用户的桌面或文档目录；要么由托盘进程完成导出（它就在用户会话里），要么由服务把文件写到共享的受控目录并返回路径。不要让服务用客户端提供的路径直接写文件——这是典型的路径穿越与越权写入来源。对需要更高权限的动作（安装驱动、改防火墙、停止服务），应让托盘以 <code>runas</code> 拉起一个受限的提升进程，或由安装器执行，而不是把托盘整个以管理员身份常驻。</p><p>UAC 边界也影响托盘：以 <code>asInvoker</code> 清单启动的托盘运行在中等完整性级别，不能直接停止一个由管理员配置的服务（除非服务或 SCM 显式授予权限），也不适合做需要写 <code>Program Files</code> 的操作；而把托盘设为 <code>requireAdministrator</code> 会导致每次登录弹 UAC、并且无法从资源管理器拖放文件（UIPI 限制）。推荐：托盘默认 <code>asInvoker</code> 只做展示与普通命令；需要提升的操作弹出明确的“以管理员身份运行”按钮或调用安装器；服务与安装器各管各的权限。命令执行后托盘的“成功”只表示“服务已接受”，最终状态应以服务回报的状态与健康检查为准。</p><div class="table-wrap"><table class="data"><caption>表 2 · 升级/重启的推荐顺序与判据（条件：安装器已提升权限；托盘保持运行；服务可配置失败恢复）</caption><thead><tr><th>步骤</th><th>执行者</th><th>动作</th><th>完成判据</th><th>失败处理</th></tr></thead><tbody><tr><td>1 进入维护态</td><td>托盘/安装器</td><td>停止接新任务；界面显示“升级中”</td><td>托盘的“正在采集”为假</td><td>提示用户等待或取消</td></tr><tr><td>2 停服务</td><td>安装器（SCM）</td><td><code>ControlService(STOP)</code> / <code>sc stop</code></td><td>状态变为 <code>STOPPED</code>，不是“已发停止”</td><td>超时则查工作线程与 <code>stop</code> 预算，必要时记录并终止</td></tr><tr><td>3 等句柄释放</td><td>安装器</td><td>轮询进程退出；确认 exe/DLL 不再被占用</td><td>进程不存在、文件可重命名</td><td>列出占用进程；不要强行删正在使用的文件</td></tr><tr><td>4 替换文件</td><td>安装器</td><td>备份旧版本，替换 exe/DLL/配置模板</td><td>文件哈希/版本与发布包一致</td><td>从备份回滚并重启旧服务</td></tr><tr><td>5 启动新服务</td><td>安装器（SCM）</td><td>启动服务并等待 <code>RUNNING</code></td><td>状态 <code>RUNNING</code>，无 1053/7000</td><td>读事件日志与启动日志；回滚旧版本</td></tr><tr><td>6 健康检查</td><td>安装器/托盘</td><td>管道 <code>status</code> 应答、版本号、采集是否恢复</td><td>管道返回新版本且数据恢复</td><td>回滚；保留现场日志</td></tr><tr><td>7 托盘重连</td><td>托盘</td><td>退避重连；断开期间显示“服务升级中”</td><td>连上并显示运行态</td><td>继续退避；超过阈值提示人工检查</td></tr></tbody></table></div><h2 id="可运行-demo-命名管道、单实例、鉴权与升级重连" tabindex="-1">可运行 Demo：命名管道、单实例、鉴权与升级重连 <a class="header-anchor" href="#可运行-demo-命名管道、单实例、鉴权与升级重连" aria-label="Permalink to &quot;可运行 Demo：命名管道、单实例、鉴权与升级重连&quot;">​</a></h2><p><strong>场景：</strong>在一个 Windows 进程里模拟“服务端 + 托盘客户端”，验证四件事：正常命令被接受；错误令牌与未知命令被拒绝；同名管道不允许第二个服务实例；升级时旧服务关闭、新服务 450 ms 后就绪，托盘按 100/200/300 ms 退避重连，在第 4 次成功连上并读到 <code>gen=2</code>。<strong>输入：</strong>演示令牌 <code>demo-token-7f3a</code>、命令白名单 <code>status/start_scan/stop_scan/reload_config</code>、管道名带进程号避免与本机其它实例冲突。<strong>运行环境：</strong>本机 Node.js v24.15.0（Windows），只用内置 <code>net</code> 模块；命名管道为真实 Windows 管道，不是模拟。</p><pre><code>// service-tray-demo.js — Windows 命名管道 IPC、单实例与升级重连，Node v24
const net = require(&#39;net&#39;);
const PIPE = \`\\\\\\\\.\\\\pipe\\\\exp2host-svc-demo-\${process.pid}\`;
const TOKEN = &#39;demo-token-7f3a&#39;;                    // 真实系统：每用户随机令牌 + 管道 ACL
const ALLOWED = new Set([&#39;status&#39;, &#39;start_scan&#39;, &#39;stop_scan&#39;, &#39;reload_config&#39;]);
let generation = 0;
const sleep = (ms) =&gt; new Promise(r =&gt; setTimeout(r, ms));

function startServer() {
  return new Promise((resolve, reject) =&gt; {
    const server = net.createServer((sock) =&gt; {
      let buf = &#39;&#39;;
      sock.on(&#39;data&#39;, (d) =&gt; {
        buf += d.toString(&#39;utf8&#39;);
        let i;
        while ((i = buf.indexOf(&#39;\\n&#39;)) &gt;= 0) {
          const line = buf.slice(0, i); buf = buf.slice(i + 1);
          let msg; try { msg = JSON.parse(line); } catch { sock.write(&#39;{&quot;ok&quot;:false,&quot;error&quot;:&quot;bad_json&quot;}\\n&#39;); continue; }
          if (msg.token !== TOKEN) { sock.write(&#39;{&quot;ok&quot;:false,&quot;error&quot;:&quot;unauthorized&quot;}\\n&#39;); continue; }
          if (!ALLOWED.has(msg.cmd)) { sock.write(JSON.stringify({ ok: false, error: &#39;unknown_cmd&#39;, cmd: msg.cmd }) + &#39;\\n&#39;); continue; }
          if (msg.cmd === &#39;status&#39;) sock.write(JSON.stringify({ ok: true, state: &#39;RUNNING&#39;, gen: generation }) + &#39;\\n&#39;);
          else sock.write(JSON.stringify({ ok: true, cmd: msg.cmd, accepted: true }) + &#39;\\n&#39;);
        }
      });
    });
    server.once(&#39;error&#39;, reject);
    server.listen(PIPE, () =&gt; { generation += 1; resolve(server); });
  });
}
function request(cmd, token = TOKEN) {
  return new Promise((resolve, reject) =&gt; {
    const c = net.connect(PIPE);
    let buf = &#39;&#39;;
    c.setTimeout(1000, () =&gt; c.destroy(new Error(&#39;timeout&#39;)));
    c.on(&#39;connect&#39;, () =&gt; c.write(JSON.stringify({ cmd, token }) + &#39;\\n&#39;));
    c.on(&#39;data&#39;, (d) =&gt; { buf += d.toString(&#39;utf8&#39;); if (buf.includes(&#39;\\n&#39;)) { c.end(); resolve(JSON.parse(buf.split(&#39;\\n&#39;)[0])); } });
    c.on(&#39;error&#39;, reject);
  });
}
(async () =&gt; {
  let server = await startServer();
  console.log(&#39;service start: listening on named pipe&#39;);
  console.log(&#39;tray  status   -&gt;&#39;, JSON.stringify(await request(&#39;status&#39;)));
  console.log(&#39;tray  bad token-&gt;&#39;, JSON.stringify(await request(&#39;status&#39;, &#39;wrong-token&#39;)));
  console.log(&#39;tray  bad cmd  -&gt;&#39;, JSON.stringify(await request(&#39;shutdown_now&#39;)));
  try { await startServer(); console.log(&#39;second instance: UNEXPECTEDLY started&#39;); }
  catch (e) { console.log(&#39;second instance: rejected,&#39;, e.code); }

  server.close(); await sleep(50);                 // 模拟升级：旧版本服务先停
  try { await request(&#39;status&#39;); } catch (e) { console.log(&#39;tray  during upgrade -&gt;&#39;, e.code); }
  const restart = sleep(450).then(() =&gt; startServer());  // 450 ms 后新版本服务就绪
  for (let attempt = 1; attempt &lt;= 6; attempt++) {
    try { const r = await request(&#39;status&#39;); console.log(\`tray  reconnect attempt \${attempt} -&gt;\`, JSON.stringify(r)); break; }
    catch (e) { const backoff = 100 * attempt; console.log(\`tray  reconnect attempt \${attempt} failed (\${e.code}), backoff \${backoff} ms\`); await sleep(backoff); }
  }
  server = await restart;
  server.close(); await sleep(50);
  console.log(&#39;service stop: pipe closed&#39;);
})().catch(e =&gt; { console.error(&#39;demo failed:&#39;, e); process.exit(1); });
</code></pre><p><strong>运行：</strong>保存为 <code>service-tray-demo.js</code>，在 Windows 的终端执行 <code>node service-tray-demo.js</code>（管道名带当前 PID，每次运行独立；Linux 上 <code>net</code> 会走 Unix 域套接字，输出路径不同，需改管道前缀）。<strong>预期输出（本机实际运行结果）：</strong></p><pre><code>service start: listening on named pipe
tray  status   -&gt; {&quot;ok&quot;:true,&quot;state&quot;:&quot;RUNNING&quot;,&quot;gen&quot;:1}
tray  bad token-&gt; {&quot;ok&quot;:false,&quot;error&quot;:&quot;unauthorized&quot;}
tray  bad cmd  -&gt; {&quot;ok&quot;:false,&quot;error&quot;:&quot;unknown_cmd&quot;,&quot;cmd&quot;:&quot;shutdown_now&quot;}
second instance: rejected, EADDRINUSE
tray  during upgrade -&gt; ENOENT
tray  reconnect attempt 1 failed (ENOENT), backoff 100 ms
tray  reconnect attempt 2 failed (ENOENT), backoff 200 ms
tray  reconnect attempt 3 failed (ENOENT), backoff 300 ms
tray  reconnect attempt 4 -&gt; {&quot;ok&quot;:true,&quot;state&quot;:&quot;RUNNING&quot;,&quot;gen&quot;:2}
service stop: pipe closed
</code></pre><p><strong>怎么读：</strong>前四行覆盖了鉴权与命令白名单：正确令牌的 <code>status</code> 得到运行态；错误令牌返回 <code>unauthorized</code>；白名单外的 <code>shutdown_now</code> 被拒绝——即便管道名被猜到，没有令牌也做不了事。第五行说明同名管道第二次监听会被系统拒绝（<code>EADDRINUSE</code>），这可以作为“服务单实例”的第一道闸，但不能替代服务名的唯一性。升级段里，服务关闭瞬间客户端得到 <code>ENOENT</code>（管道不存在）；托盘第 1–3 次重连失败并按 100/200/300 ms 退避，新服务就绪后第 4 次拿到 <code>gen=2</code>，说明它连上的是新实例而不是旧缓存。最后服务停止、管道关闭。</p><p><strong>验证与改动：</strong>把 <code>sleep(450)</code> 改成 <code>sleep(2000)</code>，会看到更多次退避（每轮 100·n ms，累计约 1.5 s 后接近），可据此估算托盘可接受的最长升级窗口；把 <code>TOKEN</code> 改成空串或省略 token 字段，应得到 <code>unauthorized</code>，提醒你“缺省即拒绝”；把 <code>ALLOWED</code> 里的 <code>reload_config</code> 去掉，对应命令会被拒绝。注意本 Demo 把“第二个 <code>startServer()</code>”放在升级之前并让它失败，模拟的是两个服务进程抢同一管道；真实环境中第二份服务通常是不同 PID 的独立进程，<code>EADDRINUSE</code> 同样会出现。<strong>局限：</strong>Demo 不调用 SCM、不创建 Windows 服务、不验证 UAC 与服务账户、不设置管道 ACL，也不覆盖异常断电与多连接并发；它验证的是 IPC 协议、单实例与重连逻辑。真正上线前要用本机的服务环境做一次“安装—启动—注销—重新登录—升级—回滚”的完整演练。</p><h2 id="失效反例-服务里等待用户点击-scm-报-1053" tabindex="-1">失效反例：服务里等待用户点击，SCM 报 1053 <a class="header-anchor" href="#失效反例-服务里等待用户点击-scm-报-1053" aria-label="Permalink to &quot;失效反例：服务里等待用户点击，SCM 报 1053&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：服务启动卡 30 秒，事件日志只有 7000/7009</div><p><strong>现象：</strong>安装完成后点“启动服务”，进度条转 30 秒后失败，提示“服务没有及时响应启动或控制请求”（错误 1053）；<code>sc query</code> 显示服务停在 <code>START_PENDING</code> 又回到 <code>STOPPED</code>；事件查看器里有 7000 与 7009。托盘一直显示“正在连接服务”。研发在开发机上直接运行 exe 一切正常，因为那不是以服务方式启动。</p><p><strong>根因：</strong>第一版把设备初始化、等待网络与一次“是否确认使用当前配置”的 <code>MessageBox</code> 放在 <code>ServiceMain</code> 里同步执行；服务运行在 Session 0，消息框无人能点，初始化又超过 SCM 的启动等待上限（默认约 30 秒），于是 SCM 判定启动失败。另有一个次级问题：服务未注册 <code>SERVICE_ACCEPT_STOP</code>，安装器发停止请求后被拒，升级时旧进程仍在运行，文件被占用。</p><p><strong>验证：</strong>在 <code>ServiceMain</code> 入口与 <code>report(SERVICE_RUNNING)</code> 处写文件日志（不要用 UI），量出耗时；用 <code>sc query</code> 观察状态；在服务账户上下文中直接运行 exe 并查看事件日志；检查是否有任何 <code>QMessageBox</code>、<code>QDialog::exec</code>、同步网络调用或长时间 <code>sleep</code> 出现在启动路径。把 UI 调用移除、初始化改异步后再测启动时间应小于 1–2 秒。</p><p><strong>对策：</strong><code>ServiceMain</code> 先上报 <code>START_PENDING</code>（带 <code>WaitHint</code>），启动工作线程后立刻上报 <code>RUNNING</code>；需要用户确认的配置由托盘或安装器在用户会话里完成，服务只读结果；所有状态变化通过事件日志与状态管道暴露；注册 <code>SERVICE_ACCEPT_STOP | SERVICE_ACCEPT_SHUTDOWN</code>；停止时先置停止事件，再等线程收尾，上报 <code>STOPPED</code>；配置 <code>sc failure</code> 恢复策略。验收时把“启动时间、停止时间、1053 次数、文件占用”作为发布检查项。</p></div><p>权限侧还有一个常见失效：服务以 LocalSystem 运行、管道用默认安全设置，安装器或管理员账户能连，普通操作员登录后的托盘却连不上，日志里是 <code>Access is denied</code> 或 <code>ENOENT</code>（对无权访问者，系统可能不暴露管道）。反过来，为了“能连上”把管道设成 Everyone 可读写，又会让任意本地用户都能发 <code>stop_scan</code> 甚至更危险的命令。正确做法是明确“哪些用户组可连接、可发哪些命令”，用 ACL + 令牌 + 命令白名单三层收敛，并分别用管理员、操作员、未授权账户各测一次。另一个容易忽略的是“托盘与服务互相拉起”：服务启动失败时托盘尝试拉起服务，托盘退出时服务又尝试重启托盘，升级窗口里就会形成循环。让 SCM 负责服务生命周期、让登录机制负责托盘启动，两者不互相监视进程是否存在，只通过状态与退避重连协作。</p><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>职责拆分：</strong>服务负责采集与持久化，托盘负责用户会话内的展示与操作；服务不依赖托盘，托盘退出不影响采集；主界面按需从托盘拉起。</li><li><strong>服务清单：</strong>服务名/显示名稳定；启动类型 auto；账户为最小权限服务账户；<code>binPath</code> 含 <code>--service</code> 之类的运行模式参数；同一机器不出现同名/双实例。</li><li><strong>SCM 交互：</strong><code>ServiceMain</code> 快速上报 <code>RUNNING</code>；长初始化异步；注册 STOP/SHUTDOWN；停止在预算内完成；不使用任何 UI 或等待用户输入。</li><li><strong>恢复策略：</strong>安装器设置 <code>sc failure</code> 或 <code>ChangeServiceConfig2</code>；定义重置周期；应用层健康检查能主动退出让 SCM 重启；恢复次数与告警有人关注。</li><li><strong>IPC 安全：</strong>命名管道 ACL 仅授权所需用户组与服务账户；令牌校验；命令白名单与载荷长度上限；拒绝未认证、未知命令与非法参数；记录拒绝日志。</li><li><strong>UAC 与账户：</strong>托盘默认 <code>asInvoker</code>；提升操作单独 <code>runas</code>；服务不写用户桌面；导出等用户态动作由托盘完成；安装器/升级器提升权限。</li><li><strong>单实例：</strong>服务由 SCM 保证唯一，管道 <code>EADDRINUSE</code> 作为兜底；托盘用互斥量或锁文件保证每会话一个；升级期间不重复拉起。</li><li><strong>升级顺序：</strong>进入维护态 → 停服务并等 <code>STOPPED</code> → 确认文件句柄释放 → 备份并替换 → 启动 → 健康检查 → 托盘退避重连；任一步失败可回滚。</li><li><strong>可观测性：</strong>事件日志记录启动/停止/升级/失败原因与错误码；应用日志写机器级目录；托盘状态显示服务版本与连接状态；禁止只在调试输出里打日志。</li><li><strong>整机演练：</strong>在干净 Windows 10/11 上执行安装、重启、注销/切换用户、断网、异常杀进程、升级、回滚、卸载；逐项记录启动时间、恢复行为、遗留进程与文件。</li></ol><p>边界与替代方案：本文面向“必须开机自启、无人登录也要采集”的 Windows 工控机场景。若只是用户登录后使用的桌面工具，不需要服务，用托盘 + 开机启动即可；若有多用户同时使用同一台机器、或要求隔离采集与界面，也可考虑“服务 + 本地 HTTP/WebSocket 接口 + 浏览器界面”的组合，但同样要处理认证、CSRF/CORS 与本地端口暴露，不能因为“只监听 127.0.0.1”就默认安全。MSIX/ClickOnce/安装器对服务的安装与升级支持各有差异，选择前确认是否满足“停服务、换文件、配置恢复策略”的要求；企业环境还应遵循 IT 对服务账户、日志留存与软件分发的策略。</p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/05-engineering/build-deploy.html">构建、打包与部署</a>：安装器、依赖与运行目录的工程约束。</li><li><a href="/host/05-engineering/qt-installer-update.html">Qt 安装器与自动更新</a>：升级包、回滚与版本管理的完整流程。</li><li><a href="/host/05-engineering/crash-diagnostics.html">崩溃诊断</a>：服务与托盘的崩溃转储、日志与恢复。</li><li><a href="/host/03-communication/tcp-udp.html">TCP/UDP 通信</a>：服务对外提供网络接口时的认证与超时设计。</li><li><a href="/host/05-engineering/">返回工程化与交付</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Microsoft Learn, <em>Services</em> 与 <em>Service Control Manager</em>（Windows 官方文档，A）：服务类型、状态转换、<code>SetServiceStatus</code>、控制码与 <code>StartServiceCtrlDispatcher</code> 的调用要求。<a href="https://learn.microsoft.com/windows/win32/services/services" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>Impact of Session 0 Isolation on Services and Drivers in Windows</em>（Windows 官方文档，A）：Session 0 与交互式桌面的隔离、服务不能显示 UI 的架构原因；Windows 10 1803 起交互式服务检测移除亦见发布说明。<a href="https://learn.microsoft.com/windows/win32/services/interactive-services" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>ChangeServiceConfig2 function</em> 与 <em>sc failure</em>（Windows 官方文档，A）：服务失败恢复动作的配置方式与参数含义。<a href="https://learn.microsoft.com/windows/win32/api/winsvc/nf-winsvc-changeserviceconfig2w" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>Named Pipes</em> 与 <em>Named Pipe Security and Access Rights</em>（Windows 官方文档，A）：命名管道的创建、ACL、连接与模拟客户端；本文 IPC 安全边界的依据。<a href="https://learn.microsoft.com/windows/win32/ipc/named-pipes" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>User Account Control</em> 与 <em>Application manifests</em>（Windows 官方文档，A）：<code>asInvoker</code>/<code>requireAdministrator</code>、完整性级别与 UIPI 对拖放和常驻托盘的影响。<a href="https://learn.microsoft.com/windows/win32/secauthz/user-account-control" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Qt Group, <em>QLocalServer Class</em> 与 <em>QLocalSocket Class</em>（Qt 6 官方文档，A）：Windows 命名管道封装、<code>setSocketOptions</code> 访问选项与单实例用法。<a href="https://doc.qt.io/qt-6/qlocalserver.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Node.js Documentation, <em>Net</em>（Node.js 官方文档，B）：Windows 命名管道路径与 <code>listen</code>/<code>connect</code> 行为；Demo 在本机 Windows 与 Node.js v24.15.0 上运行。<a href="https://nodejs.org/api/net.html" target="_blank" rel="noopener">nodejs.org</a></li><li>工程经验（D）：1053 启动超时、管道权限拒绝、升级文件占用与托盘互相拉起来自工控机项目复盘；Node Demo 的命名管道、单实例与重连为本机实际运行，Win32 服务骨架为未编译示意。截至 2026-12，以 Windows 10/11 与 Qt 6.8 官方文档为准。</li></ol>`,38)])])}const u=t(d,[["render",c]]);export{S as __pageData,u as default};
