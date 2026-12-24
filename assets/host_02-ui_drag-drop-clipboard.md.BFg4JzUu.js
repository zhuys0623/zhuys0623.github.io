import{_ as t,o,c as d,a6 as c}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"拖拽、剪贴板与文件投放：交互细节和权限边界","description":"从操作员拖入 2 GB 配方包卡死、重复投放与误删源文件的现场出发，拆解 QMimeData、text/uri-list、拖放事件链、Move/Copy 协商、文件校验与原子提交，并给出可运行的投放校验 Demo。","frontmatter":{"title":"拖拽、剪贴板与文件投放：交互细节和权限边界","description":"从操作员拖入 2 GB 配方包卡死、重复投放与误删源文件的现场出发，拆解 QMimeData、text/uri-list、拖放事件链、Move/Copy 协商、文件校验与原子提交，并给出可运行的投放校验 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/02-ui/drag-drop-clipboard.md","filePath":"host/02-ui/drag-drop-clipboard.md","lastUpdated":1798101588000}'),r={name:"host/02-ui/drag-drop-clipboard.md"};function n(i,e,a,s,l,p){return o(),d("div",null,[...e[0]||(e[0]=[c(`<header class="doc-head"><div class="eyebrow">HOST · 02 · 界面、交互与可视化</div><h1>拖拽、剪贴板与文件投放：交互细节和权限边界</h1><p class="doc-lead">拖拽看起来只是“把文件拖进窗口”，实际是一条从操作系统、MIME 数据、事件链到文件系统的事务流水线：源程序给什么、目标程序接受什么、文件能不能读、失败后谁来清理，每一环都有边界。本文从一次拖入 2 GB 配方包卡死、重复投放和误删源文件的现场出发，拆开 QMimeData、拖放事件与动作协商、文件校验与权限问题，以及可以撤销的暂存提交，并给出可运行的文件投放校验 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-UI-DND</span><span class="chip">维度：输入交互 / 文件安全 / 事务</span><span class="chip tone-brand">基线：Qt 6.8 LTS · Windows 10/11</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先把拖放当输入管道</div><ul><li><strong>拖入的文件是不可信输入：</strong>用户意图不等于内容可信。扩展名、内容、路径、权限、大小都要校验，不能因为“是操作员拖进来的”就跳过。</li><li><strong>外部文件只接受 Copy，不接受 Move：</strong>外部程序按接受的动作删除源文件；失败一次就可能丢原始配方。内部拖拽才用自定义 MIME 与 Move。</li><li><strong>先暂存、再校验、最后提交：</strong>拖放事件里只记录请求，拷贝与哈希在后台做，成功后再原子改名并登记作业；失败要能清理与撤销。</li></ul></div><h2 id="工程现场-一次拖入-2-gb-配方包的事故" tabindex="-1">工程现场：一次拖入 2 GB 配方包的事故 <a class="header-anchor" href="#工程现场-一次拖入-2-gb-配方包的事故" aria-label="Permalink to &quot;工程现场：一次拖入 2 GB 配方包的事故&quot;">​</a></h2><p>产线有一台配方管理上位机，操作员习惯把 Explorer 里的配方文件拖到窗口中，一次性导入多个通道。新版本上线后出现了三个症状：拖入共享盘上的 2 GB 压缩包后窗口白屏约 40 秒，Windows 标题栏显示“未响应”；同一批文件被拖两次，列表里出现两份；一名操作员按住 Shift 拖动（Explorer 的移动语义），程序接受后，导入到一半网络断开，源目录里的文件已经被删除，本地只留下半截副本。</p><p>排查下来，三个问题各有根因。第一，<code>dropEvent</code> 里同步读取整个文件并解压，全部发生在 GUI 线程，事件循环停转，窗口自然无响应。第二，去重只按“文件名”做，而且是在导入完成后才检查，两个路径相同、规范化大小写不同的条目各导入一次。第三，<code>dropEvent</code> 直接 <code>acceptProposedAction()</code>，而 Explorer 在按住 Shift 时提出的是 <code>Qt::MoveAction</code>；Qt 源端在 <code>QDrag::exec</code> 返回 Move 后删除源文件，可目标程序这边只是把文件读进内存、还没完成落盘与校验。</p><p>把这三个问题归到一起，会看到拖放并不只是一个 UI 手势，它同时是<strong>跨进程的数据交换协议</strong>和<strong>文件系统写事务</strong>。跨进程的部分由 Qt 的 <code>QMimeData</code>、<code>QDrag</code> 与平台拖放实现完成；事务的部分必须由应用自己承担。下面先看数据如何到达，再看事件如何协商，最后看如何把它安全地落下来。</p><h2 id="数据模型-mime、qmimedata-与-text-uri-list" tabindex="-1">数据模型：MIME、QMimeData 与 text/uri-list <a class="header-anchor" href="#数据模型-mime、qmimedata-与-text-uri-list" aria-label="Permalink to &quot;数据模型：MIME、QMimeData 与 text/uri-list&quot;">​</a></h2><p>拖放和剪贴板在 Qt 里共用同一套数据抽象：<code>QMimeData</code> 是一组“格式名 → 字节串”的容器，<code>formats()</code> 列出它能提供的数据类型，<code>data(format)</code> 取对应字节，<code>hasUrls()</code>、<code>urls()</code>、<code>text()</code>、<code>html()</code> 是常用便捷方法。文件从 Windows Explorer 拖进来时，Qt 平台层会把系统 shell 的 <code>CF_HDROP</code> 文件列表转换成 <code>text/uri-list</code>（RFC 2483）格式，同时通常也提供 <code>text/plain</code>；因此 <code>event-&gt;mimeData()-&gt;hasUrls()</code> 是最稳妥的判断入口，而不是去解析纯文本里的路径。</p><p><code>text/uri-list</code> 的格式是每行一个 URI，以 <code>#</code> 开头的行是注释，空行忽略，行尾通常是 CRLF。URI 里的路径经过百分号编码：空格是 <code>%20</code>，中文会变成 UTF-8 字节的百分号序列；Windows 盘符路径一般形如 <code>file:///C:/data/%E5%B7%A5%E8%89%BA.csv</code>，网络共享则是 <code>file://server/share/name.csv</code>。用 <code>QUrl</code> 解析后，<code>isLocalFile()</code> 能区分本地与远程，<code>toLocalFile()</code> 返回本地路径；但要注意 <code>toLocalFile()</code> 对 UNC 返回的是 <code>//server/share/...</code> 形式，是否允许访问网络路径应由业务策略决定，而不是直接拿去做 I/O。<code>QUrl::fromLocalFile()</code> 则用于反向构造，从本地路径生成可交付的 URI。</p><p>剪贴板同理。<code>QGuiApplication::clipboard()</code> 返回系统剪贴板；<code>mimeData()</code> 拿到当前内容，<code>setMimeData()</code> 写入并接管所有权。拖放事件里的 <code>QMimeData</code> 指针只在事件处理期间有效，<strong>绝不能存起来稍后用</strong>；剪贴板的 <code>QMimeData</code> 指针也只在内容变化前有效，并且可能被其他程序、其他线程改变。需要保留时，把 <code>urls()</code>、<code>text()</code> 或自定义格式的字节拷贝出来，或者用 <code>clone()</code> 浅拷贝一份。剪贴板内容可能来自任意程序，校验应与拖放完全一致；不要把“从剪贴板粘贴”当作内部可信通道。</p><div class="table-wrap"><table class="data"><caption>表 1 · 上位机里常见的拖放/剪贴板数据形态（条件：Qt 6.8，Windows 桌面，跨进程来源）</caption><thead><tr><th>MIME 格式</th><th>典型来源</th><th>读取方式</th><th>边界与风险</th></tr></thead><tbody><tr><td><code>text/uri-list</code></td><td>Explorer 文件、共享盘、桌面快捷方式</td><td><code>mimeData()-&gt;urls()</code> 或 <code>hasUrls()</code></td><td>含百分号编码、UNC、快捷方式；不是每个 URI 都是本地普通文件</td></tr><tr><td><code>text/plain</code></td><td>文本编辑器、浏览器选中文本</td><td><code>mimeData()-&gt;text()</code></td><td>可能被当作路径粘贴，必须校验；大小与字符集不可信</td></tr><tr><td><code>application/x-qabstractitemmodeldatalist</code></td><td>Qt 内部 ItemView 拖拽</td><td>仅在 Qt 控件间有效</td><td>序号、角色映射随 Qt 版本与模型而变；跨进程不保证</td></tr><tr><td>自定义 MIME，如 <code>application/x-lab-job+json</code></td><td>本程序内部拖动或复制</td><td><code>data(format)</code> 后自行解析</td><td>来源程序仍可能伪造；要带版本与尺寸上限，不能直接反序列化任意对象</td></tr><tr><td><code>QClipboard::Clipboard</code> 文本或图片</td><td>任意剪贴板写入者</td><td><code>clipboard()-&gt;mimeData()</code></td><td>随时变化；不要长期持有指针，内容一律按不可信输入校验</td></tr><tr><td><code>QClipboard::Selection</code>（X11）与 FindBuffer</td><td>Linux 选区、macOS 查找栏</td><td>对应 <code>QClipboard::Mode</code></td><td>不跨平台可用；上位机若只支持 Windows 也要判空</td></tr></tbody></table></div><p>还有一个容易踩的边界是“看起来是文件，其实不是”。桌面快捷方式 <code>.lnk</code> 是普通文件，不是符号链接；拖进来时拿到的路径是 <code>.lnk</code> 本身，解析目标需要 COM 的 <code>IShellLink</code>，不应轻易做。OneDrive 等云盘占位文件在本地可能只有元数据，读取时才触发下载，耗时不可预测；网络共享文件同样可能卡在 SMB 重连上。对待这类路径，正确做法是“先复制到本地暂存并报告进度与失败”，而不是在事件回调里同步 <code>readAll()</code>。如果业务要求支持快捷方式，应显式解析并展示真实目标，让用户确认，而不是静默跟随。</p><h2 id="事件链与动作协商-复制、移动还是拒绝" tabindex="-1">事件链与动作协商：复制、移动还是拒绝 <a class="header-anchor" href="#事件链与动作协商-复制、移动还是拒绝" aria-label="Permalink to &quot;事件链与动作协商：复制、移动还是拒绝&quot;">​</a></h2><p>拖放目标要按顺序处理四个事件：<code>dragEnterEvent</code> 判断“我是否接受这类数据”，<code>dragMoveEvent</code> 根据落点更新反馈（如高亮可投放区域），<code>dropEvent</code> 正式接收，<code>dragLeaveEvent</code> 清理高亮状态。控件要先 <code>setAcceptDrops(true)</code>，子控件不接受拖放时事件会向父控件传播；如果子控件接受但没处理，父控件也收不到。判断后必须调用 <code>accept()</code>、<code>acceptProposedAction()</code> 或 <code>ignore()</code>，否则系统不会显示可投放光标，用户会以为程序坏了。</p><p>动作协商是拖放里最容易被忽略的部分。源程序在 <code>QDrag::exec(supportedActions, defaultDropAction)</code> 里声明它支持哪些动作，通常是 <code>CopyAction | MoveAction</code>；拖到目标上方时，Qt 根据修饰键与源端声明计算 <code>proposedAction()</code>，目标程序可以调用 <code>setDropAction()</code> 选择最终动作，再用 <code>accept()</code> 接受。对来自 Explorer 的外部文件，安全策略是<strong>只接受 <code>Qt::CopyAction</code></strong>：在 <code>dragEnterEvent</code> 与 <code>dropEvent</code> 里显式 <code>e-&gt;setDropAction(Qt::CopyAction)</code>，再 <code>e-&gt;accept()</code>。这样即使操作员按住 Shift，目标也不会向源端确认“我已移动”，Explorer 不会删除源文件。若源端只提供 Move（某些自定义程序），目标应拒绝，并给出提示，而不是冒险接受。</p><p>内部拖拽是另一回事：当拖动发生在同一个 <code>QAbstractItemView</code> 或自绘列表内部时，建议使用自定义 MIME，例如 <code>application/x-lab-job+json</code>，并在 <code>dragEnterEvent</code> 里识别它。内部移动若失败，源数据还在内存里，可以回滚；此时接受 <code>MoveAction</code> 是合理的。但要把“内部”判断建立在 MIME 格式与来源控件上，而不是“反正都是本程序”。同一进程里也可能有多个窗口、多个文档，跨文档拖动是否需要移动、是否需要确认，应当写进交互规范。另外，<code>QDrag::exec()</code> 会启动一个嵌套事件循环，拖动期间定时器、重绘与网络回调照常运行；拖动前要保存快照，拖动结束后重新校验对象是否还在，避免“拖到一半数据被后台刷新改了”。</p><pre><code>class DropZone : public QWidget
{
    Q_OBJECT
public:
    explicit DropZone(QWidget *parent = nullptr) : QWidget(parent)
    {
        setAcceptDrops(true);
    }
signals:
    void filesDropped(const QStringList &amp;paths);
protected:
    void dragEnterEvent(QDragEnterEvent *e) override
    {
        if (!e-&gt;mimeData()-&gt;hasUrls()) { e-&gt;ignore(); return; }
        e-&gt;setDropAction(Qt::CopyAction);    // 外部文件：只谈 Copy
        e-&gt;accept();
    }
    void dragMoveEvent(QDragMoveEvent *e) override
    {
        e-&gt;setDropAction(Qt::CopyAction);
        e-&gt;accept();
    }
    void dropEvent(QDropEvent *e) override
    {
        const QList&lt;QUrl&gt; urls = e-&gt;mimeData()-&gt;urls();   // 事件内拷贝出来
        QStringList local;
        for (const QUrl &amp;url : urls) {
            if (url.isLocalFile())
                local &lt;&lt; url.toLocalFile();             // UNC 也会以 // 开头
        }
        e-&gt;setDropAction(Qt::CopyAction);              // 不接受外部 Move
        e-&gt;accept();
        if (!local.isEmpty())
            emit filesDropped(local);                  // 只发信号；I/O 交给 worker
    }
};
</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 外部投放的动作协商与处理策略（条件：源端为 Explorer 或第三方文件管理器）</caption><thead><tr><th>源端提议</th><th>目标默认反应</th><th>源端随后做什么</th><th>建议策略</th></tr></thead><tbody><tr><td>Copy（普通拖动）</td><td><code>acceptProposedAction()</code></td><td>保留源文件</td><td>接受 Copy；后台复制暂存并校验</td></tr><tr><td>Move（Shift 拖动）</td><td>若直接接受，源端删除文件</td><td>删除源文件</td><td>强制 <code>setDropAction(CopyAction)</code>；或拒绝并提示“请复制而不是移动”</td></tr><tr><td>Link（Ctrl+Shift）</td><td>可能被解释为引用</td><td>创建快捷方式</td><td>不接受 Link；只接受 Copy</td></tr><tr><td>纯文本/自定义 MIME</td><td>被误当成路径</td><td>无</td><td>按 MIME 白名单拒绝；不要把文本解析成文件路径去读</td></tr><tr><td>内部 Move（自定义 MIME）</td><td>接受 Move</td><td>源控件在成功后移除项</td><td>仅同文档内允许；失败回滚，不碰外部文件</td></tr><tr><td>无 URL 或空列表</td><td><code>ignore()</code></td><td>无</td><td>忽略；不要弹出“导入成功 0 个”造成误解</td></tr></tbody></table></div><p>剪贴板也有一套“动作语义”，只是更隐晦。复制文件到剪贴板时，通常同时写入 <code>text/uri-list</code> 与平台格式（Windows 上还可能带 <code>FileNameW</code> 等格式），这样既能在本程序内粘贴，也能粘回 Explorer。内部自定义数据应使用自己的 MIME，并写一个紧凑的 JSON（带版本、作业 ID、文件名、大小、摘要），不要依赖文本表示；粘贴时要检查格式、版本与长度上限，再把“引用已有作业”或“复制一份”做成显式命令。对于“剪切（Cut）”，不要靠剪贴板文本判断，而应在应用内维护一个“待移动项”的临时状态；只有粘贴成功并提交后才清理源数据，用户按 Esc 或切走时恢复。</p><h2 id="文件投放的权限与安全边界" tabindex="-1">文件投放的权限与安全边界 <a class="header-anchor" href="#文件投放的权限与安全边界" aria-label="Permalink to &quot;文件投放的权限与安全边界&quot;">​</a></h2><p>拖入路径的第一层校验是“它是不是本地普通文件”。<code>QUrl::isLocalFile()</code> 排除 <code>http:</code>、<code>ftp:</code> 等远程地址；<code>QFileInfo(path).isFile()</code> 排除目录与不存在的路径；<code>isSymLink()</code> 可以拦下符号链接；对 Windows 还要警惕重解析点、目录联接与云盘占位文件。把路径规范化后再比较：<code>QFileInfo::canonicalFilePath()</code> 会解析链接与 <code>..</code>，并统一成绝对路径。去重要用规范路径加大小写不敏感比较（Windows 文件系统通常不区分大小写），而不是原始输入字符串。仅仅把后缀名限制成 <code>.csv</code> 还不够：真正的可执行文件可以改名成 <code>fake.csv</code>；至少读取文件头几十字节，检查是否为文本、是否符合业务文件头；对固件或脚本包还应做签名校验。</p><p>第二层是大小与资源限制。单个文件大小、整批总大小、文件数量都要有上限；上限应可配置并由服务端或策略下发。把文件完整读进 <code>QByteArray</code> 之前先看大小，超过阈值直接拒绝；解压压缩包时限制解压后总大小与文件数量，防止压缩炸弹。网络路径默认拒绝或转入“慢速队列”：不能因为一个 SMB 路径卡住整个界面。对于可执行文件、动态库、<code>.lnk</code>、<code>.url</code>、脚本、以及带宏的办公文档，建议默认拒绝或进入人工审批；绝不在拖放回调里启动 <code>QProcess</code> 执行任何被拖入的文件。</p><p>第三层是权限与提权边界。若主程序以管理员身份运行，而 Explorer 以普通用户运行，Windows 的 UIPI（User Interface Privilege Isolation，用户界面特权隔离）会阻止低完整性进程向高完整性窗口发送拖放消息——这不是 Qt 的 bug，表现为“管理员模式拖不进来”。正确做法是不要为了拖放而提权：把界面保持在普通权限，需要写系统目录或打开独占设备时，通过一个权限最小化的后台服务或代理去做。另一个常见坑是“应用以管理员身份写文件”，拖入的普通文件被复制到高权限目录后继承了不合适的 ACL；暂存目录与最终目录应使用明确的最小权限，并在复制后核对所有者与可读性。</p><p>第四层是读取过程中的竞争条件（TOCTOU）。从校验文件到真正打开读取之间，文件可能被替换、删除或变成链接。稳妥做法是“打开句柄后校验”：先打开，再用文件句柄完成大小、内容头与哈希的读取，尽量在同一句柄上完成，而不是“先 <code>stat</code> 后按路径 <code>open</code>”。注释里要写清：<code>QFileInfo</code> 的检查只用于快速拒绝，最终结论以实际读取为准。复制时还要考虑磁盘空间：先估算总量并检查目标卷剩余空间，至少留出余量；空间不足时在开始前就失败，而不是写到一半才报错。对网络文件，所有操作都应有超时与取消；Qt 的同步 API 没有超时参数，后台线程加取消标志与分块读取更可控。</p><div class="callout tip"><div class="callout-title">投放校验的优先顺序</div><p>先做 O(1) 的便宜检查（URI 类型、后缀白名单、存在性、是否目录、大小上限），把可能阻塞的检查（读取内容头、哈希、解压）移到后台；最后以“真正打开并读到的字节”为准。每一层拒绝都要给用户可理解的错误，而不是统一显示“导入失败”。</p></div><h2 id="原子提交与撤销-拖放不是-立即生效" tabindex="-1">原子提交与撤销：拖放不是“立即生效” <a class="header-anchor" href="#原子提交与撤销-拖放不是-立即生效" aria-label="Permalink to &quot;原子提交与撤销：拖放不是“立即生效”&quot;">​</a></h2><p>拖放最安全的模型是“作业（Job）”：<code>dropEvent</code> 只负责收集路径并创建一个<strong>待处理</strong>作业，界面立刻显示“已接收 N 个文件，正在校验”，随后后台线程完成暂存、校验、哈希与解析，全部成功后再原子提交。用户在进度对话框中取消，或者校验失败，作业可以整体回滚，源文件与已有配置都不受影响。这种模型把“用户手势”和“数据生效”解耦，符合界面响应预算，也让错误处理有明确的位置。</p><p>暂存目录应选在与最终目标同一文件系统卷上，这样最后的 <code>rename</code> 才是原子的；跨卷移动会退化为“复制 + 删除”，既慢又不原子，且系统掉电时状态不确定。文件写完后先 <code>fsync</code>（或 Qt 的 <code>QSaveFile::commit()</code>，它先在临时文件写、再替换目标），再用唯一的作业 ID 在数据库或清单中登记。清单本身也应该原子写：<code>QSaveFile</code> 或“写临时文件后 <code>rename</code>”。全部就绪后，界面才把作业状态从“待处理”改成“已生效”；需要撤销时，删除暂存副本、回滚数据库记录、通知界面刷新即可。外部文件的源路径在整个过程中只读，不删除、不改名。</p><p>如果业务确实需要“把拖入的文件移进资料库”，那也应实现成“复制成功、校验通过、提交后再询问是否删除源文件”，而不是接受 Explorer 的 Move 动作。删除源文件是破坏性操作，最好由用户在明确确认后执行，并保留审计日志。对于“覆盖已有配方”，先把旧版本归档或做数据库版本记录，再替换；文件名相同不等于内容相同，界面应展示大小、修改时间与摘要前缀，让用户确认。对于多个文件的批量导入，要么整批成功、要么整批回滚；如果必须部分成功，也要逐项显示成功与失败原因，并把“哪些已经生效”写进结果清单。</p><h2 id="失效反例-拖拽事件里读文件-界面卡-40-秒" tabindex="-1">失效反例：拖拽事件里读文件，界面卡 40 秒 <a class="header-anchor" href="#失效反例-拖拽事件里读文件-界面卡-40-秒" aria-label="Permalink to &quot;失效反例：拖拽事件里读文件，界面卡 40 秒&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：拖入 2 GB 压缩包，窗口无响应，失败后源文件消失</div><p><strong>现象：</strong>拖入共享盘上的 2 GB 配方包后窗口白屏约 40 秒，任务管理器显示界面线程磁盘读占比很高；按住 Shift 拖动时，导入进行到一半网络断开，源目录里的文件已被 Explorer 删除，本地只剩不完整副本。</p><p><strong>根因：</strong><code>dropEvent</code> 在 GUI 线程同步 <code>readAll()</code> 并解压，事件循环被占满；同时直接 <code>acceptProposedAction()</code>，源端提议 Move 时，Explorer 在 <code>QDrag::exec</code> 返回后删除了源文件，而目标端还没有完成落盘与校验。</p><p><strong>验证：</strong>用 2 GB 本地文件与共享盘文件各测一次，记录 <code>dropEvent</code> 进入与返回时间；用 Process Monitor 观察谁在写、谁在删；打开文件监视，确认源文件在 <code>dropEvent</code> 返回后立即消失。把 <code>e-&gt;dropAction()</code> 打印出来即可看到 Move。</p><p><strong>对策：</strong><code>dropEvent</code> 只做路径收集与 O(1) 检查，然后入队；显式 <code>setDropAction(Qt::CopyAction)</code> 拒绝外部 Move；后台线程分块复制到暂存目录、校验后原子提交；失败时清理暂存并保留源文件；为“移动”场景增加确认与可恢复的归档流程。</p></div><p>另一类隐蔽故障是悬空 MIME 指针。有人在 <code>dropEvent</code> 里把 <code>event-&gt;mimeData()</code> 存进成员变量，等用户点“开始导入”时再取 <code>urls()</code>；事件早已结束，<code>QMimeData</code> 已析构，访问它是未定义行为，可能表现为随机崩溃或读到空列表。正确做法是<strong>在事件处理期间拷贝数据</strong>：<code>urls()</code> 得到 <code>QList&lt;QUrl&gt;</code>，或把自定义数据 <code>QByteArray</code> 复制出来再解析。剪贴板指针同理，<code>QClipboard::mimeData()</code> 只在内容不变期间有效，且可能被其他进程改写；粘贴时先拷贝再校验。</p><p>还有一个“拖到子控件没反应”的交互问题：子控件设置了 <code>setAcceptDrops(true)</code> 却在 <code>dragEnterEvent</code> 里 <code>ignore()</code>，事件不会自动冒泡给父控件；父控件自然收不到 <code>dragMoveEvent</code> 与 <code>dropEvent</code>。如果父控件是投放区、子控件只是标签与表格，常见做法是让子控件一律不启用拖放（或把事件转给父控件），并在父控件上做统一判断；同时给整个可投放区域一个可见高亮，让用户知道哪里能放。不要只在 <code>dropEvent</code> 里判断，因为那时光标已经显示“可投放”了。</p><h2 id="可运行-demo-把拖入文件变成可校验的作业清单" tabindex="-1">可运行 Demo：把拖入文件变成可校验的作业清单 <a class="header-anchor" href="#可运行-demo-把拖入文件变成可校验的作业清单" aria-label="Permalink to &quot;可运行 Demo：把拖入文件变成可校验的作业清单&quot;">​</a></h2><p><strong>场景：</strong>把 <code>text/uri-list</code> 解析成候选文件，按白名单、大小、内容头、目录与重复路径逐层校验，通过的文件流式复制到暂存目录，并输出可审计的接收/拒绝清单。这正是 <code>dropEvent</code> 之后应当发生的事。为便于复现，Demo 用 Python 构造样本文件与等价 URI 列表；C++ 侧通过 <code>QMimeData::urls()</code> 得到同样的 URL 列表，后续校验逻辑一致。</p><p><strong>输入</strong>（<code>uris.txt</code> 形态；由脚本生成）：一条注释、两条有效配方（其中一条中文路径被百分号编码）、一条重复路径、超大文件、伪装成 CSV 的可执行文件、纯文本、目录、不存在的文件、UNC 网络路径。</p><pre><code># generated by Explorer
file:///C:/dnd_demo_.../incoming/line-A.csv
file:///C:/dnd_demo_.../incoming/%E5%B7%A5%E8%89%BA-B.csv
file:///C:/dnd_demo_.../incoming/line-A.csv
file:///C:/dnd_demo_.../incoming/big.csv
file:///C:/dnd_demo_.../incoming/fake.csv
file:///C:/dnd_demo_.../incoming/notes.txt
file:///C:/dnd_demo_.../incoming/folder
file:///C:/dnd_demo_.../incoming/missing.csv
file://fileserver/share/line-C.csv
</code></pre><p><strong>核心脚本</strong>（<code>dnd_stage.py</code>，Python 3.10+，只用标准库；已在本机实际运行）。<code>uri_to_local</code> 用 <code>urlsplit</code> 与 <code>unquote</code> 近似 <code>QUrl::toLocalFile()</code>：识别 <code>file:///C:/</code> 与 UNC <code>file://host/share</code>；校验顺序是先便宜后昂贵，通过后写临时文件再 <code>os.replace</code>。</p><pre><code>from pathlib import Path
from urllib.parse import unquote, urlsplit
import hashlib, os, tempfile

MAX_BYTES, ALLOWED = 64 * 1024, {&quot;.csv&quot;}

def uri_to_local(uri: str) -&gt; Path:
    u = urlsplit(uri)
    if u.scheme != &quot;file&quot;:
        raise ValueError(&quot;not a file: URI&quot;)
    path = unquote(u.path)
    if u.netloc and u.netloc.lower() != &quot;localhost&quot;:
        return Path(f&quot;//{u.netloc}{path}&quot;)       # UNC: //server/share/...
    if len(path) &gt;= 3 and path[0] == &quot;/&quot; and path[2] == &quot;:&quot;:
        path = path[1:]                          # /C:/x -&gt; C:/x
    return Path(path)

def validate(p: Path):
    if str(p).startswith((&quot;\\\\\\\\&quot;, &quot;//&quot;)):
        return &quot;network path (UNC) disabled by policy&quot;
    if not p.exists(): return &quot;missing&quot;
    if p.is_dir():     return &quot;directory, not a regular file&quot;
    if p.is_symlink(): return &quot;symlink rejected&quot;
    if p.suffix.lower() not in ALLOWED:
        return f&quot;extension {p.suffix or &#39;(none)&#39;} not allowed&quot;
    if p.stat().st_size &gt; MAX_BYTES:
        return f&quot;size {p.stat().st_size} &gt; {MAX_BYTES}&quot;
    head = p.read_bytes()[:64]
    if head.startswith(b&quot;MZ&quot;) or b&quot;\\x00&quot; in head:
        return &quot;binary signature (MZ/NUL), not a recipe&quot;
    try:
        text = p.read_text(encoding=&quot;utf-8&quot;)
    except UnicodeDecodeError:
        return &quot;not valid UTF-8&quot;
    if not text.startswith(&quot;# recipe&quot;):
        return &quot;missing &#39;# recipe&#39; header&quot;
    return None                                  # None means accepted

# 主循环：解析 uri-list -&gt; 校验 -&gt; 去重 -&gt; 暂存 -&gt; 原子改名
seen = set()
for uri in parse_uri_list(uri_list_text):
    p = uri_to_local(uri)
    reason = validate(p)
    key = os.path.normcase(os.path.realpath(p))
    if reason is None and key in seen:
        reason = &quot;duplicate of an earlier job&quot;
    if reason:
        rejected.append((p.name or uri, reason)); continue
    seen.add(key)
    data = p.read_bytes()
    tmp = stage / (&quot;.tmp-&quot; + p.name)
    tmp.write_bytes(data)                        # 写临时文件
    os.replace(tmp, stage / p.name)              # 同卷原子改名
    accepted.append((p.name, len(data), hashlib.sha256(data).hexdigest()[:12]))

print(f&quot;parsed {len(parse_uri_list(uri_list_text))} URIs; &quot;
      f&quot;accepted {len(accepted)}, rejected {len(rejected)}&quot;)
for name, reason in rejected:
    print(f&quot;  REJECT {name:28s} {reason}&quot;)
for name, size, digest in accepted:
    print(f&quot;  ACCEPT {name:28s} {size:5d} B sha256={digest}&quot;)
print(&quot;staged:&quot;, sorted(p.name for p in stage.iterdir()))
</code></pre><p>为了让脚本可直接复现，下面补上 URI 列表解析与样本生成；<strong>运行时把这一段放在上面主循环之前</strong>（或一起包进 <code>main()</code>），合起来就是完整脚本。注意样本文件由脚本自行创建，不依赖仓库外的任何路径。</p><pre><code>import tempfile
from pathlib import Path

def parse_uri_list(text):
    return [ln.strip() for ln in text.splitlines()
            if ln.strip() and not ln.strip().startswith(&quot;#&quot;)]

root = Path(tempfile.mkdtemp(prefix=&quot;dnd_demo_&quot;))
src, stage = root / &quot;incoming&quot;, root / &quot;staging&quot;
src.mkdir(); stage.mkdir()
accepted, rejected = [], []
(src / &quot;line-A.csv&quot;).write_text(&quot;# recipe,version=2\\nid,value\\nA1,100\\nA2,200\\n&quot;, encoding=&quot;utf-8&quot;)
(src / &quot;工艺-B.csv&quot;).write_text(&quot;# recipe,version=2\\nid,value\\nB1,300\\n&quot;, encoding=&quot;utf-8&quot;)
(src / &quot;big.csv&quot;).write_text(&quot;# recipe\\n&quot; + &quot;x&quot; * 65537, encoding=&quot;utf-8&quot;)
(src / &quot;fake.csv&quot;).write_bytes(b&quot;MZ\\x90\\x00&quot; + b&quot;not a recipe&quot;)
(src / &quot;notes.txt&quot;).write_text(&quot;# recipe\\n&quot;, encoding=&quot;utf-8&quot;)
(src / &quot;folder&quot;).mkdir()
uri_list_text = &quot;\\n&quot;.join([
    &quot;# generated by Explorer&quot;,
    (src / &quot;line-A.csv&quot;).as_uri(), (src / &quot;工艺-B.csv&quot;).as_uri(),
    (src / &quot;line-A.csv&quot;).as_uri(), (src / &quot;big.csv&quot;).as_uri(),
    (src / &quot;fake.csv&quot;).as_uri(), (src / &quot;notes.txt&quot;).as_uri(),
    (src / &quot;folder&quot;).as_uri(), (src / &quot;missing.csv&quot;).as_uri(),
    &quot;file://fileserver/share/line-C.csv&quot;])
</code></pre><p><strong>运行：</strong><code>python dnd_stage.py</code>（Windows 控制台需 UTF-8 输出，例如 <code>set PYTHONIOENCODING=utf-8</code>）。下面是本机实际输出：</p><pre><code>parsed 9 URIs; accepted 2, rejected 7
  REJECT line-A.csv                   duplicate of an earlier job
  REJECT big.csv                      size 65547 &gt; 65536
  REJECT fake.csv                     binary signature (MZ/NUL), not a recipe
  REJECT notes.txt                    extension .txt not allowed
  REJECT folder                       directory, not a regular file
  REJECT missing.csv                  missing
  REJECT line-C.csv                   network path (UNC) disabled by policy
  ACCEPT line-A.csv                      46 B sha256=4c3bcd2b512b
  ACCEPT 工艺-B.csv                        38 B sha256=eb9858027b83
staged: [&#39;line-A.csv&#39;, &#39;工艺-B.csv&#39;]
</code></pre><p><strong>怎么验证：</strong>把 <code>big.csv</code> 的阈值从 64 KiB 调到 1 MiB，它应被接收且输出大小与摘要；把 <code>fake.csv</code> 的 <code>MZ</code> 头去掉、改成合法配方头，它应被接收；把 UNC 策略改成允许，观察它如何进入“网络路径慢速队列”（本 Demo 直接拒绝，因为无法在离线环境安全访问）；把重复文件换一个大小写不同的绝对路径，确认 <code>normcase(realpath(...))</code> 仍判重。把“暂存写完后 <code>os.replace</code>”改成直接写最终路径，再人为在写入中途抛异常，可复现“半截文件”问题——这就是为什么需要临时文件与原子改名。<strong>失败边界：</strong>Python 的 <code>urlsplit</code> 不等于 <code>QUrl</code>，对非 ASCII 主机名、特殊编码与 <code>file://localhost</code> 的处理略有差别；Demo 未实现 symlink 创建（Windows 需要权限）、ACL 检查、TOCTOU 句柄校验与云端占位文件；生产实现应以 Qt 的 <code>QUrl</code>、真实文件句柄与 <code>QFileInfo</code> 为准，并补充这些检查。</p><p><strong>C++ 侧的剪贴板片段：</strong>把当前作业清单以自定义 MIME 放进剪贴板，供本程序其他窗口粘贴；粘贴前检查格式与长度上限，内容仍按不可信输入校验。本机没有 Qt 工具链，本文 C++ 片段按 Qt 6.8 API 做语法与逻辑推演，未实际编译；Python 投放脚本已实际运行。</p><pre><code>// 复制：新 QMimeData 的所有权交给剪贴板
auto *mime = new QMimeData;
mime-&gt;setData(&quot;application/x-lab-job+json&quot;,
              QJsonDocument(job.toJson()).toJson(QJsonDocument::Compact));
mime-&gt;setText(job.id());                       // 给普通文本目标一个可读标识
QGuiApplication::clipboard()-&gt;setMimeData(mime);

// 粘贴：先拷贝字节，再做版本与大小校验；不要保存 mimeData() 指针
const QMimeData *m = QGuiApplication::clipboard()-&gt;mimeData();
if (m &amp;&amp; m-&gt;hasFormat(&quot;application/x-lab-job+json&quot;)) {
    const QByteArray raw = m-&gt;data(&quot;application/x-lab-job+json&quot;);
    if (raw.size() &lt;= 64 * 1024)
        importJobFromJson(raw);                // 内部再做 schema 校验
}
</code></pre><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>启用与事件：</strong>投放区调用 <code>setAcceptDrops(true)</code>；<code>dragEnterEvent</code> 判断 MIME 并给反馈；<code>dropEvent</code> 里拷贝数据后立刻返回，重活交给后台。</li><li><strong>只收 Copy：</strong>外部文件显式 <code>setDropAction(Qt::CopyAction)</code> 并 <code>accept()</code>；拒绝 Move/Link；内部拖动才用自定义 MIME 与 Move。</li><li><strong>数据拷贝：</strong>不在事件结束后持有 <code>QMimeData</code> 或 <code>QClipboard::mimeData()</code> 指针；路径、URL 与自定义字节都在事件内复制。</li><li><strong>路径校验：</strong><code>isLocalFile</code>、规范路径、大小写不敏感去重、目录/符号链接/快捷方式/UNC 策略、大小与数量上限。</li><li><strong>内容校验：</strong>按内容头判断类型，不信扩展名；需要时做签名校验；解压限制总大小与文件数；错误信息可定位到具体文件。</li><li><strong>权限：</strong>界面进程不提权；暂存与目标目录的最小权限明确；管理员操作通过独立服务；核对 UIPI 对拖放的影响。</li><li><strong>暂存事务：</strong>同卷暂存、临时文件、<code>os.replace</code>/<code>QSaveFile::commit</code> 原子改名；校验通过再提交；失败清理；取消可回滚。</li><li><strong>进度与反馈：</strong>显示当前文件、总进度、可取消；空列表、全部拒绝与部分失败都有明确提示；不要只报“导入完成”。</li><li><strong>剪贴板：</strong>自定义 MIME 带版本与长度；粘贴按不可信输入校验；Cut 用应用内状态并在提交后再清理源。</li><li><strong>可验证：</strong>至少覆盖重复投放、超大文件、伪装扩展名、Shift 拖动、网络中断、取消、写盘失败与重启后清理残留临时文件的测试。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/02-ui/layout-styling.html">布局、QSS 与高 DPI</a>：投放高亮、拖拽光标与视觉反馈。</li><li><a href="/host/04-data/data-export-import.html">CSV/Excel 与数据导出</a>：导入文件的编码、事务性与大文件处理。</li><li><a href="/host/04-data/file-logging.html">日志、数据文件与回放</a>：失败清理与审计记录。</li><li><a href="/host/05-engineering/security-update.html">安全与更新</a>：提权边界、签名校验与发布链路。</li><li><a href="/host/02-ui/">返回界面、交互与可视化</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>IETF, <em>RFC 2483: URI List</em>（标准文档，A）：<code>text/uri-list</code> 的注释、空行、编码与多 URI 规则。<a href="https://www.rfc-editor.org/rfc/rfc2483" target="_blank" rel="noopener">rfc-editor.org</a></li><li>Qt Group, <em>QMimeData Class</em> 与 <em>QUrl Class</em>（Qt 6 官方文档，A）：formats/data/urls/text、<code>toLocalFile()</code>、<code>isLocalFile()</code> 与 <code>fromLocalFile()</code> 的语义。<a href="https://doc.qt.io/qt-6/qmimedata.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QDrag Class</em>、<em>QDropEvent Class</em> 与 <em>QDragEnterEvent Class</em>（Qt 6 官方文档，A）：拖放事件顺序、<code>proposedAction()</code>、<code>setDropAction()</code> 与 <code>accept()</code> 的关系。<a href="https://doc.qt.io/qt-6/qdrag.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QClipboard Class</em>（Qt 6 官方文档，A）：剪贴板模式、所有权转移与 <code>dataChanged</code>/<code>changed</code> 信号；以及 <code>QSaveFile</code> 对原子写入的说明。<a href="https://doc.qt.io/qt-6/qclipboard.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Microsoft Learn, <em>User Interface Privilege Isolation (UIPI)</em>（平台文档，A）：不同完整性级别进程之间的窗口消息与拖放限制，解释“管理员模式拖不进来”。<a href="https://learn.microsoft.com/en-us/windows/win32/desktop-src/Security/user-interface-privilege-isolation" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>OWASP Cheat Sheet Series, <em>File Upload Cheat Sheet</em>（工程指南，B）：扩展名白名单、内容类型校验、大小限制、存储隔离与不信任用户文件名的建议。<a href="https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html" target="_blank" rel="noopener">cheatsheetseries.owasp.org</a></li><li>Qt Group, <em>QFileInfo Class</em> 与 <em>QDir Class</em>（Qt 6 官方文档，A）：<code>canonicalFilePath()</code>、<code>isSymLink()</code>、<code>isFile()</code> 的边界与符号链接处理。<a href="https://doc.qt.io/qt-6/qfileinfo.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验（D）：2 GB 配方包卡死、Shift 移动误删、重复投放与 Demo 中的 64 KiB 阈值均为构造案例或项目复盘，不代表通用阈值。截至 2026-12，平台行为与 API 以 Qt 6.8 LTS、Windows 10/11 官方文档为准；升级 Qt 或更换文件系统时请复核。</li></ol>`,51)])])}const h=t(r,[["render",n]]);export{m as __pageData,h as default};
