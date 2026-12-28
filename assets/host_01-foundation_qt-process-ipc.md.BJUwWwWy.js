import{_ as o,o as t,c as d,a6 as r}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"QProcess 与本地 IPC：外部工具托管、管道边界与失败传播","description":"从外部打包工具卡死界面、超时后孙进程仍在写文件的现场出发，讲清 QProcess 的启动与查找规则、双通道读取、终止阶梯、退出判定，以及 QLocalSocket、QLockFile 在单实例与本地服务中的边界，给出可实跑的子进程账本 Demo 与托管骨架。","frontmatter":{"title":"QProcess 与本地 IPC：外部工具托管、管道边界与失败传播","description":"从外部打包工具卡死界面、超时后孙进程仍在写文件的现场出发，讲清 QProcess 的启动与查找规则、双通道读取、终止阶梯、退出判定，以及 QLocalSocket、QLockFile 在单实例与本地服务中的边界，给出可实跑的子进程账本 Demo 与托管骨架。","outline":[2,3]},"headers":[],"relativePath":"host/01-foundation/qt-process-ipc.md","filePath":"host/01-foundation/qt-process-ipc.md","lastUpdated":1798321525000}'),c={name:"host/01-foundation/qt-process-ipc.md"};function s(n,e,a,i,l,u){return t(),d("div",null,[...e[0]||(e[0]=[r(`<header class="doc-head"><div class="eyebrow">HOST · 01 · Qt 基础与架构</div><h1>QProcess 与本地 IPC：外部工具托管、管道边界与失败传播</h1><p class="doc-lead">上位机很少只跑自己的代码：固件打包用厂商脚本、报表生成调 Python、旧设备诊断靠一个命令行工具。调一次 <code>QProcess</code> 看起来只要 <code>start()</code> 和 <code>finished</code>，现场却常见三种事故：界面冻结四十秒、超时后子进程还在写文件、退出码为 0 但产物是坏的。原因往往是把“启动了一个进程”当成了“托管了一项工作”。本文把外部工具当成带超时、带管道、带退出语义的远程调用，拆开 QProcess 的生命周期、参数与路径、终止阶梯与退出判定，再落到本地 IPC 的选型与单实例的坑，并给出可实跑的子进程退出账本。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-FND-IPC</span><span class="chip">维度：子进程 / 本地 IPC / 失败传播</span><span class="chip">对象：Qt Widgets / Qt Quick 上位机 · Qt 6.8 LTS · Windows 10/11</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">外部工具托管的三条底线</div><ul><li><strong>QProcess 不是 shell：</strong>它直接创建进程，程序名与参数逐项传入；不要把用户输入拼成命令行字符串，也不要把“退出码 0”当成“业务成功”。</li><li><strong>双通道必须持续读：</strong>stdout 与 stderr 都要有人消费，否则缓冲积压、内存上涨，子进程也可能在写管道时阻塞；GUI 线程不做 <code>waitForFinished()</code>。</li><li><strong>终止要有阶梯与截止时间：</strong>先礼貌 terminate，再 kill；只杀直接子进程，孙进程要靠 Job Object 或工具自身清理；时间到了还没退出就按失败处理，不能无限等。</li></ul></div><h2 id="工程现场-一个-已经完成-的打包任务" tabindex="-1">工程现场：一个“已经完成”的打包任务 <a class="header-anchor" href="#工程现场-一个-已经完成-的打包任务" aria-label="Permalink to &quot;工程现场：一个“已经完成”的打包任务&quot;">​</a></h2><p>某固件发布工具的“生成升级包”按钮在槽里创建 <code>QProcess</code>，执行厂商的 <code>pack.exe</code>，再用 <code>waitForFinished(30000)</code> 等待，返回 0 就把进度条拉到 100%。上线后问题不断：压缩大包时界面冻结，标题栏显示“未响应”；一次超时后操作员看到半成品包被发布服务扫描到；还有一次 <code>pack.exe</code> 自己拉起 <code>7z.exe</code>，主进程退出了，压缩仍在后台继续。根因分别是：在 GUI 线程同步等待、没有临时目录与原子改名、把主进程退出当成整棵进程树结束。</p><p>把外部工具当成“同步函数”是这一切的起点。更合适的模型是：一个有输入输出、有截止时间、有退出状态、可能留下副作用的外部服务，由上层状态机托管。</p><h2 id="启动-程序怎么找-参数怎么传" tabindex="-1">启动：程序怎么找，参数怎么传 <a class="header-anchor" href="#启动-程序怎么找-参数怎么传" aria-label="Permalink to &quot;启动：程序怎么找，参数怎么传&quot;">​</a></h2><p>QProcess 有三类入口：<code>start(program, arguments)</code> 启动并托管；<code>startDetached()</code> 启动后与调用者脱离；<code>execute()</code> 同步等待并返回退出码。托管任务用第一类；只有“打开外部查看器”这类无需结果的场景才考虑 detached；一次性脚本调用才用 execute，且要接受它会阻塞当前线程。</p><p>程序名的解析规则决定安全边界。Qt 文档说明：绝对路径按原样执行；带分隔符的相对路径在 Windows 上相对当前工作目录、在 Unix 上相对 <code>setWorkingDirectory()</code>；只有文件名时，Unix 查 <code>PATH</code>，Windows 按当前目录与 <code>PATH</code> 等顺序查找。结论是：<strong>随产品发布的辅助程序一律用绝对路径</strong>，例如用 <code>applicationDirPath()</code> 拼出 <code>tools/pack.exe</code>；否则用户从快捷方式、服务或资源管理器启动时，找到的可能不是同一个程序，甚至被同名文件劫持。</p><p>QProcess 不会自动经过 shell。Unix 上参数逐项作为 <code>argv</code> 传递，<code>&amp;</code>、<code>|</code>、<code>;</code>、<code>$</code> 没有特殊含义；Windows 上按 <code>CommandLineToArgvW()</code> 的规则加引号与转义，同样不启动 <code>cmd.exe</code>。需要管道、通配符或 <code>dir</code> 这类内置命令时，必须显式启动解释器并承担转义责任；<code>startCommand()</code> 与 <code>splitCommand()</code> 的分词规则不同于 shell，拼错引号就可能被参数注入。文档还提醒：不要把不可信参数交给 <code>.bat</code> 或 <code>.cmd</code>，批处理解释器的重新解析会让转义失效。对随包发布的工具，优先写死允许的开关集合，把路径、编号放进白名单模板。</p><p>环境与工作目录也属于契约。子进程默认继承调用时的环境变量；启动前用 <code>setProcessEnvironment()</code> 明确覆盖 <code>PATH</code>、代理与语言变量；<code>setWorkingDirectory()</code> 设到临时工作目录，避免产物写进通常不可写的安装目录。Windows 上若不想弹黑框，可在 <code>setCreateProcessArgumentsModifier()</code> 里修改 <code>CreateProcessArguments</code> 的标志与 <code>STARTUPINFO</code>，这类代码要按 Qt 版本与平台单独验证。</p><h2 id="生命周期-信号、退出码与双通道" tabindex="-1">生命周期：信号、退出码与双通道 <a class="header-anchor" href="#生命周期-信号、退出码与双通道" aria-label="Permalink to &quot;生命周期：信号、退出码与双通道&quot;">​</a></h2><p>QProcess 状态只有 <code>NotRunning</code>、<code>Starting</code>、<code>Running</code>；<code>start()</code> 返回不代表进程已跑起来，<code>started</code> 也不代表工具完成握手或准备接收输入。可靠做法是把就绪条件写成协议：工具输出一行 <code>READY</code> 后再写数据。错误通过 <code>errorOccurred(ProcessError)</code> 报告：<code>FailedToStart</code> 表示程序没找到、权限不足或资源不足；<code>Crashed</code> 表示启动后异常终止；<code>Timedout</code> 只表示上一次 <code>waitFor...()</code> 超时。<code>errorString()</code> 适合日志，不适合作为分支判据。</p><p>进程结束看 <code>finished(int exitCode, QProcess::ExitStatus exitStatus)</code>：<code>NormalExit</code> 时 <code>exitCode()</code> 有意义，<code>CrashExit</code> 时通常不能用退出码判断原因。两个平台细节会坑人。其一，Windows 上若进程被其他应用用 <code>TerminateProcess()</code> 终止且退出码非负，<code>exitStatus()</code> 仍可能返回 <code>NormalExit</code>，所以不能只凭 <code>CrashExit</code> 判断崩溃，最好同时校验产物与业务退出码。其二，Windows 的 <code>terminate()</code> 向顶层窗口和主线程投递 <code>WM_CLOSE</code>，Unix 才是 <code>SIGTERM</code>；控制台工具可能不响应，最终只能 <code>kill()</code>（Windows 为 <code>TerminateProcess</code>，Unix 为 <code>SIGKILL</code>）。<code>kill()</code> 不做清理，可能留下半截文件与锁；终止前应把工作目录标记为无效，只让成功路径提交。</p><div class="table-wrap"><table class="data"><caption>表 1 · QProcess 关键信号与字段的语义（Qt 6.8；平台差异以所用版本文档为准）</caption><thead><tr><th>信号 / 字段</th><th>含义</th><th>容易误用的地方</th></tr></thead><tbody><tr><td><code>started</code></td><td>进程已创建并进入 Running</td><td>不等于工具已就绪，更不等于已完成</td></tr><tr><td><code>readyReadStandardOutput / Error</code></td><td>对应通道有数据可读</td><td>只读 stdout、不读 stderr 会积压；长时间不读可能让子进程阻塞</td></tr><tr><td><code>errorOccurred(ProcessError)</code></td><td>启动、崩溃、读写、超时等错误</td><td><code>Timedout</code> 只属于 <code>waitFor...()</code>，不是进程自己超时</td></tr><tr><td><code>finished(exitCode, exitStatus)</code></td><td>进程结束，带退出码与退出状态</td><td><code>exitCode</code> 仅在 <code>NormalExit</code> 时有效</td></tr><tr><td><code>exitStatus()</code></td><td>NormalExit / CrashExit</td><td>Windows 被外部 TerminateProcess 且退出码非负时可能是 NormalExit</td></tr><tr><td><code>terminate() / kill()</code></td><td>礼貌终止 / 强制终止</td><td>只作用于直接子进程；Windows 控制台程序常不响应 terminate</td></tr><tr><td><code>startDetached()</code></td><td>脱离调用者独立运行</td><td>拿不到退出码与输出，不适合需要结果的任务</td></tr></tbody></table></div><h2 id="可运行-demo-子进程退出与调用账本" tabindex="-1">可运行 Demo：子进程退出与调用账本 <a class="header-anchor" href="#可运行-demo-子进程退出与调用账本" aria-label="Permalink to &quot;可运行 Demo：子进程退出与调用账本&quot;">​</a></h2><p><strong>场景：</strong>用一个监督器启动四类工作：正常退出、参数错误退出 7、带空格与特殊字符的参数、超时挂起。监督器同时读取 stdout 与 stderr，在 0.4 秒截止时间后调用 <code>kill()</code>，并按“超时、退出码、是否 0”做动作分类。<strong>输入：</strong>参数分别为 <code>ok</code>、<code>badarg</code>、含 <code>C:\\Program Files\\Plant A\\recipe 01.json</code> 与 <code>--tag=a&amp;b</code> 的两项参数、<code>hang</code>；解释器用 bundled Python 3.12（<code>sys.executable</code>）。<strong>说明：</strong>这是 Python 的 <code>subprocess</code> 复核，映射 QProcess 的独立 argv、双通道与 <code>kill()</code> 语义；不是 Qt 运行时实测。</p><pre><code># process-supervisor-demo.py — 子进程退出判定账本（Python 3.12，真实启动子进程）
# 映射 QProcess：独立 argv、双通道、Deadline 后 kill()、按 exit code 分类。
import subprocess, sys

PY = sys.executable
WORKER = (
    &quot;import sys, time\\n&quot;
    &quot;mode = sys.argv[1]\\n&quot;
    &quot;if mode == &#39;ok&#39;:\\n&quot;
    &quot;    print(&#39;pack ok rows=120&#39;); sys.exit(0)\\n&quot;
    &quot;if mode == &#39;badarg&#39;:\\n&quot;
    &quot;    print(&#39;row 37: field missing&#39;, file=sys.stderr); sys.exit(7)\\n&quot;
    &quot;if mode == &#39;quoted&#39;:\\n&quot;
    &quot;    print(&#39;argc=%d a1=[%s] a2=[%s]&#39; % (len(sys.argv) - 2, sys.argv[2], sys.argv[3])); sys.exit(0)\\n&quot;
    &quot;if mode == &#39;hang&#39;:\\n&quot;
    &quot;    time.sleep(20); sys.exit(0)\\n&quot;
)

def run(args, timeout):
    p = subprocess.Popen([PY, &quot;-c&quot;, WORKER, *args], stdout=subprocess.PIPE,
                         stderr=subprocess.PIPE, text=True, encoding=&quot;utf-8&quot;)
    try:
        out, err = p.communicate(timeout=timeout)
        return {&quot;rc&quot;: p.returncode, &quot;timeout&quot;: False, &quot;killed&quot;: False,
                &quot;out&quot;: out.strip(), &quot;err&quot;: err.strip()}
    except subprocess.TimeoutExpired:
        p.kill()                       # QProcess::kill()：Windows 上是 TerminateProcess
        out, err = p.communicate()
        return {&quot;rc&quot;: p.returncode, &quot;timeout&quot;: True, &quot;killed&quot;: True,
                &quot;out&quot;: out.strip(), &quot;err&quot;: err.strip()}

def classify(r):
    if r[&quot;timeout&quot;]:
        return &quot;kill-after-deadline&quot;
    if r[&quot;rc&quot;] == 0:
        return &quot;accept&quot;
    if r[&quot;rc&quot;] == 7:
        return &quot;stop-explain-stderr&quot;
    return &quot;quarantine-unknown-exit&quot;

CASES = [
    (&quot;ok&quot;, [&quot;ok&quot;], 5),
    (&quot;bad-argument&quot;, [&quot;badarg&quot;], 5),
    (&quot;quoted-argv&quot;, [&quot;quoted&quot;, r&quot;C:\\Program Files\\Plant A\\recipe 01.json&quot;, &quot;--tag=a&amp;b&quot;], 5),
    (&quot;hung-tool&quot;, [&quot;hang&quot;], 0.4),
]

print(f&quot;{&#39;case&#39;:14} {&#39;rc&#39;:&gt;3} {&#39;timeout&#39;:7} {&#39;killed&#39;:6} action&quot;)
for name, args, timeout in CASES:
    r = run(args, timeout)
    detail = r[&quot;out&quot;] or r[&quot;err&quot;]
    print(f&quot;{name:14} {str(r[&#39;rc&#39;]):&gt;3} {str(r[&#39;timeout&#39;]):7} {str(r[&#39;killed&#39;]):6} {classify(r)}  {detail}&quot;)
</code></pre><p><strong>运行：</strong>保存为 <code>process-supervisor-demo.py</code>，执行 <code>python process-supervisor-demo.py</code>。<strong>本机实际输出（Windows，bundled Python 3.12）：</strong></p><pre><code>case            rc timeout killed action
ok               0 False   False  accept  pack ok rows=120
bad-argument     7 False   False  stop-explain-stderr  row 37: field missing
quoted-argv      0 False   False  accept  argc=2 a1=[C:\\Program Files\\Plant A\\recipe 01.json] a2=[--tag=a&amp;b]
hung-tool        1 True    True   kill-after-deadline  
</code></pre><p><strong>怎么读：</strong><code>quoted-argv</code> 证明参数列表原样到达了子进程：路径里的空格和 <code>&amp;</code> 没有被解释器或 shell 改写；换成拼接字符串再交给 shell，<code>&amp;</code> 后面的内容就可能变成另一条命令。<code>hung-tool</code> 一行的 <code>rc=1</code> 是 Windows 上 <code>kill()</code> 后观察到的非零值，Unix 上通常是负的信号编号；<strong>不要按固定数字判断被强杀</strong>，应看自己的超时标志与 <code>killed</code> 状态。<code>bad-argument</code> 的退出码 7 与 stderr 说明“进程正常结束但业务失败”，上层应展示 stderr 摘要并拒绝提交产物，而不是只看 <code>rc</code> 是否非零。改动 <code>timeout</code> 为 5 秒，<code>hung-tool</code> 会等 20 秒后以 0 退出，可见“超时策略”必须由监督器掌握，不能交给工具自觉。真实 Qt 场景还要加上 <code>QProcess::errorOccurred</code>、进程树与临时目录原子提交。</p><h2 id="托管骨架-读双通道、截止时间与退出判定" tabindex="-1">托管骨架：读双通道、截止时间与退出判定 <a class="header-anchor" href="#托管骨架-读双通道、截止时间与退出判定" aria-label="Permalink to &quot;托管骨架：读双通道、截止时间与退出判定&quot;">​</a></h2><p>下面把 Demo 的语义映射回 Qt 6：启动前设置独立通道与绝对路径，两个读通道都消费并限长，截止时间到了先 <code>terminate()</code>，宽限后再 <code>kill()</code>，结束信号里交出退出码、是否崩溃与输出摘要。代码为未编译示意，实际项目还要补上权限、Job Object 进程树与临时目录提交。</p><pre><code>// ToolRunner.h — 外部工具托管：双通道读取、截止时间与退出判定（Qt 6 示意，未编译）
class ToolRunner : public QObject {
    Q_OBJECT
public:
    explicit ToolRunner(QObject *parent = nullptr) : QObject(parent) {
        m_proc.setProcessChannelMode(QProcess::SeparateChannels);
        connect(&amp;m_proc, &amp;QProcess::readyReadStandardOutput, this, [this] {
            m_out += m_proc.readAllStandardOutput();
            if (m_out.size() &gt; 8 * 1024 * 1024) m_proc.kill();   // 输出上限
        });
        connect(&amp;m_proc, &amp;QProcess::readyReadStandardError, this, [this] {
            m_err += m_proc.readAllStandardError();
            m_err = m_err.right(4096);                           // 只留尾部用于报错
        });
        connect(&amp;m_proc, &amp;QProcess::finished, this, &amp;ToolRunner::onFinished);
        connect(&amp;m_proc, &amp;QProcess::errorOccurred, this, &amp;ToolRunner::onError);
    }
    void start(const QString &amp;program, const QStringList &amp;args) {
        m_out.clear(); m_err.clear();
        m_proc.start(program, args);                             // 逐项传参，不经过 shell
        m_deadline.setSingleShot(true);
        connect(&amp;m_deadline, &amp;QTimer::timeout, this, [this] {
            m_proc.terminate();                                  // 先礼貌终止
            QTimer::singleShot(3000, &amp;m_proc, [this] {
                if (m_proc.state() != QProcess::NotRunning) m_proc.kill();
            });
        });
        m_deadline.start(60000);
    }
private slots:
    void onFinished(int code, QProcess::ExitStatus status) {
        m_deadline.stop();
        emit finished(code, status == QProcess::CrashExit, m_out, m_err);
    }
    void onError(QProcess::ProcessError e) {
        if (e == QProcess::FailedToStart) emit failed(m_proc.errorString());
    }
signals:
    void finished(int exitCode, bool crashed, const QByteArray &amp;out, const QByteArray &amp;err);
    void failed(const QString &amp;message);
private:
    QProcess m_proc; QTimer m_deadline; QByteArray m_out, m_err;
};
</code></pre><h2 id="本地-ipc-管道、命名管道与选型" tabindex="-1">本地 IPC：管道、命名管道与选型 <a class="header-anchor" href="#本地-ipc-管道、命名管道与选型" aria-label="Permalink to &quot;本地 IPC：管道、命名管道与选型&quot;">​</a></h2><p>除了托管外部进程，上位机还常需“第二个进程跟主进程说话”：托盘唤出主窗口、采集服务推送状态、启动器传文件路径。Qt 用 <code>QLocalSocket</code> 与 <code>QLocalServer</code> 提供本地套接字，Windows 上映射为命名管道；用法近似 TCP：<code>listen()</code>、<code>newConnection</code>、<code>nextPendingConnection()</code>、字节流读写。关键在它<strong>没有消息边界</strong>，一次写入不等于一次读取；协议必须自己定帧，如“一行一个 JSON”或“4 字节长度前缀 + UTF-8 JSON”，并处理半包、粘包、最大帧长与超时。</p><p>单实例最常写错。直觉是“第二个实例 <code>listen()</code> 失败说明已有实例”，但文档写明：Windows 上两个本地服务可同时监听同名管道，新连接交给任意一个，因此不能用监听结果做选举。跨平台做法是先用 <code>QLockFile</code> 取锁，再启动 <code>QLocalServer</code> 负责激活：锁文件默认 30 秒过期，长任务要调大或按文档设 0 并用 <code>getLockInfo()</code> 提示；锁要放本机常规文件系统。Unix 上崩溃可能留下套接字文件导致 <code>AddressInUseError</code>，可先 <code>QLocalServer::removeServer()</code> 清理，但别误删运行实例的套接字；Windows 上它什么也不做。<code>setSocketOptions(QLocalServer::UserAccessOption)</code> 可限制同用户访问，须在 <code>listen()</code> 前设置；默认权限随平台，不要默认“本机就安全”。</p><p>“锁负责互斥、本地套接字负责传话”的组合较稳：首实例取锁并监听；第二实例取锁失败，读锁中 PID 后连接已有套接字，发送 <code>activate</code> 或参数再退出。<code>QLockFile</code> 文档也列出失效边界：机器标识不稳定的虚拟环境、容器 PID 命名空间、网络文件系统、时钟跳变与外部删除，因此它只是工程手段，不是分布式互斥证明。消息加短关联 ID 与超时；用 <code>QSharedMemory</code> 传变长数据要自管生命周期与残留段，崩溃后可能需要手动恢复。</p><div class="table-wrap"><table class="data"><caption>表 2 · 本地 IPC 机制选型（条件：单机、Qt 6.8；不同平台的权限与残留清理不同）</caption><thead><tr><th>机制</th><th>适合</th><th>关键边界</th><th>常见失败</th></tr></thead><tbody><tr><td>QProcess stdin / stdout</td><td>托管外部工具、批量任务、命令行脚本</td><td>双向流要持续读；无消息边界；退出码不等于业务成功</td><td>不读 stderr 阻塞子进程；超时后孙进程残留</td></tr><tr><td>QLocalSocket / QLocalServer</td><td>同机进程间请求与推送、激活已有实例</td><td>字节流需定帧；Windows 可多服务器同名；Unix 有残留套接字</td><td>半包被当成完整 JSON；忘记删残留套接字；未限权</td></tr><tr><td>QLockFile</td><td>单实例互斥、资源占用提示</td><td>默认 30 秒过期；依赖 PID、进程名、机器标识与时钟</td><td>长任务被误判过期；容器/网络盘上失效</td></tr><tr><td>QSharedMemory / 临时文件</td><td>大数据块传递、崩溃后的离线交换</td><td>无内建事务；崩溃残留；权限与生命周期需自管</td><td>残留段导致 attach 失败；读者读到半成品</td></tr><tr><td>localhost TCP</td><td>需要与 Web/其他语言互通、跨会话通信</td><td>要证书或令牌；端口冲突；本机防火墙与其他用户可连</td><td>未鉴权被本机任意进程调用；防火墙变更后不通</td></tr></tbody></table></div><p>Windows 服务与桌面托盘之间的命名管道属于 Session 0 的边界，见<a href="/host/05-engineering/windows-service-tray.html">Windows 后台服务与托盘</a>；本节聚焦同一用户会话内的工具调用与本地服务。跨机器需求应回到 TCP、MQTT 或 OPC UA 的协议边界。</p><h2 id="失败传播-退出码只是第一层" tabindex="-1">失败传播：退出码只是第一层 <a class="header-anchor" href="#失败传播-退出码只是第一层" aria-label="Permalink to &quot;失败传播：退出码只是第一层&quot;">​</a></h2><p>外部工具的失败不等于“退出码非零”。可靠托管至少传播五层：<strong>启动是否成功</strong>（<code>FailedToStart</code>、权限、工作目录）、<strong>是否超时</strong>（监督器自己的截止时间）、<strong>退出是否正常</strong>（退出码与状态）、<strong>输出是否可信</strong>（stderr 摘要、协议中的 <code>OK</code>/<code>ERROR</code> 行）、<strong>产物是否可用</strong>（存在、长度、哈希、解析回读）。五层都过才原子提交。退出码定义成稳定契约（如 0 成功、7 数据错误、10 产物校验失败），未知码进入“隔离并人工处理”；重试只对可重入且幂等的任务开放，并先清理半截目录。</p><p>进程树是另一层。QProcess 的 <code>terminate()</code> 与 <code>kill()</code> 只作用于直接子进程；批处理、包装脚本或构建工具再拉起的孙进程不会自动结束。Windows 上可在创建参数修改器里把子进程加入 Job Object，并设“关闭 Job 即结束整棵树”；Unix 可用进程组与 <code>setsid</code>、<code>kill(-pid)</code>，但 QProcess 不替你做，必须显式设计与验证。</p><div class="callout warn"><div class="callout-title">失效反例：只读 stdout、不读 stderr，工具“卡死”在自己写日志上</div><p><strong>现象：</strong>一个固件校验工具正常只需 3 秒，接入后偶发卡到 30 秒超时；单独在命令行运行却完全正常。日志没有报错，只有监督器最后打印的“等待完成超时”。</p><p><strong>根因：</strong>监督器只连接 <code>readyReadStandardOutput</code> 读 stdout，stderr 从未读取。工具遇到大量警告时往 stderr 写几十 KB，管道缓冲填满后下一次写入阻塞，进程不退出，监督器一直等 <code>finished</code>，看起来就是“工具卡死”。</p><p><strong>验证：</strong>让测试工具故意输出 1 MB 的 stderr 并观察监督器；或改成 <code>MergedChannels</code> 后只读一个通道，确认不再卡住。在调试点检查子进程是否停在写系统调用。不要在 GUI 线程里用 <code>waitForFinished()</code> “等它自己好”。</p><p><strong>对策：</strong>两个通道都绑定读取，stderr 做限长缓冲（只留最近几千字节）；读数放到工作线程或事件驱动；设置输出总量上限（如 8 MB）与超时；超时后走 terminate → 宽限 → kill，并清理临时目录。日志很长时可用 <code>setStandardErrorFile()</code> 重定向到磁盘，但要在结束前关文件并回收空间。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>固定可执行文件：</strong>用 <code>applicationDirPath()</code> 拼绝对路径；校验文件存在与签名/哈希；不依赖 <code>PATH</code> 与当前工作目录。</li><li><strong>参数列表化：</strong>只传 <code>QStringList</code>，不拼命令行；需要 shell 特性时显式启动解释器并单独威胁建模，不对 <code>.bat</code> 传不可信参数。</li><li><strong>工作目录隔离：</strong>每次任务建独立临时目录，产物先写临时路径；全部检查通过后原子改名提交，失败或超时清理整个目录。</li><li><strong>双通道读取：</strong>stdout、stderr 都消费并限长；GUI 线程不 <code>waitForFinished()</code>；工具就绪用显式握手行，不等 <code>started</code>。</li><li><strong>超时阶梯与进程树：</strong>监督器记录截止时间，到期先 <code>terminate()</code>、宽限后 <code>kill()</code>，Windows 控制台工具预期它不响应 terminate；同时验证孙进程已清理，Windows 用 Job Object 或等价机制。</li><li><strong>退出判定：</strong>同时看 <code>exitCode</code>、<code>exitStatus</code>、stderr、协议结果与产物校验；Windows 不单凭 <code>CrashExit</code>；未知退出码进入隔离。</li><li><strong>本地 IPC：</strong>先定帧再传 JSON；限制最大帧长与连接数；设超时与关闭握手；Windows 不靠同名监听做单实例；Unix 清理残留套接字；按最小权限设置 <code>socketOptions</code>。</li><li><strong>故障注入：</strong>覆盖找不到程序、无权限、参数错误、输出风暴、超时挂起、被强杀、孙进程残留、磁盘满与半截产物；记录恢复结果，而不是只看“最终退出码”。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Qt Group, <em>QProcess Class</em>（Qt 6 官方文档，A）：程序查找规则、参数传递与 Windows 引号规则、环境变量、通道模式、同步 API 与 GUI 冻结警告、安全注意事项、进程错误枚举、<code>finished</code> 与退出状态、<code>startDetached</code>、<code>terminate</code>/<code>kill</code>。<a href="https://doc.qt.io/qt-6/qprocess.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QLocalServer Class</em>（Qt 6 官方文档，A）：<code>listen</code> 的平台差异（Windows 同名多服务器、Unix 残留套接字）、<code>removeServer</code> 行为、<code>socketOptions</code> 权限、连接队列默认值。<a href="https://doc.qt.io/qt-6/qlocalserver.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QLockFile Class</em>（Qt 6 官方文档，A）：默认 30 秒过期、<code>setStaleLockTime</code>、PID/进程名/机器标识判定及网络文件系统、容器、时钟等失效边界。<a href="https://doc.qt.io/qt-6/qlockfile.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Microsoft Learn, <em>CreateProcessW</em> 与 <em>CommandLineToArgvW</em>（Windows 官方文档，A）：Windows 命令行参数解析与进程创建语义，用于解释 QProcess 在 Windows 上的引号、查找顺序与 <code>TerminateProcess</code> 行为。<a href="https://learn.microsoft.com/windows/win32/api/processthreadsapi/nf-processthreadsapi-createprocessw" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Qt Group, <em>Inter-Process Communication</em>（Qt 6 文档，B）：Qt 提供的本地 IPC 方式概览；具体 API 以各类文档为准。<a href="https://doc.qt.io/qt-6/ipc.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验（D）：打包工具卡死界面、stderr 塞满管道、孙进程残留、半成品包被发布服务扫描等案例来自产线复盘；超时、参数与退出码是本文构造的算例，Demo 输出为本机 bundled Python 3.12 实际运行。C++ 示意未编译。</li></ol><p><strong>边界与未核实项：</strong>本文以 Qt 6.8 LTS、Windows 10/11、C++17 为常用基线，Unix 差异只作提示；<code>terminate()</code>、<code>CreateProcessArguments</code>、<code>QLocalServer</code> 的权限与同名行为随平台、Qt 版本与系统策略变化，上线前应在目标机验证。<code>startDetached()</code> 与 Windows 控制台子系统的组合、Job Object 与 UAC/会话的交互未在本文展开实测；Demo 是 Python <code>subprocess</code> 的确定性复核，不能替代 Qt 版实测。子进程安全与权限问题应以目标环境的威胁模型为准；若需要跨机器通信、鉴权与断线续传，请看通信章的 TCP/UDP、MQTT 与 WebSocket 专题。</p>`,38)])])}const h=o(c,[["render",s]]);export{m as __pageData,h as default};
