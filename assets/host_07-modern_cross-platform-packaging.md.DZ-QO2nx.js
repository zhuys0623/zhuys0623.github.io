import{_ as o,o as e,c as n,a6 as i}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"跨平台打包与安装：Windows/Linux 依赖闭包、基线校验与干净机验收","description":"从开发机全绿、客户干净机连败三场的发布事故切入，讲 Windows 与 Linux 下 Qt 上位机的依赖闭包、windeployqt、VC++ 运行库与 glibc 基线、安装器与签名选择，并给出可运行的发布预检 Demo 与干净机验收矩阵。","frontmatter":{"title":"跨平台打包与安装：Windows/Linux 依赖闭包、基线校验与干净机验收","description":"从开发机全绿、客户干净机连败三场的发布事故切入，讲 Windows 与 Linux 下 Qt 上位机的依赖闭包、windeployqt、VC++ 运行库与 glibc 基线、安装器与签名选择，并给出可运行的发布预检 Demo 与干净机验收矩阵。","outline":[2,3]},"headers":[],"relativePath":"host/07-modern/cross-platform-packaging.md","filePath":"host/07-modern/cross-platform-packaging.md","lastUpdated":1798321525000}'),l={name:"host/07-modern/cross-platform-packaging.md"};function r(d,t,u,s,a,c){return e(),n("div",null,[...t[0]||(t[0]=[i(`<header class="doc-head"><div class="eyebrow">上位机 · 07 现代架构与框架</div><h1>跨平台打包与安装：Windows/Linux 依赖闭包、基线校验与干净机验收</h1><p class="doc-lead">“我机器上能跑”不是交付标准。上位机换一台干净工控机，可能同时缺 Qt 平台插件、SQLite 驱动、VC++ 运行库，或在老发行版上被 glibc 版本拦住。本文把安装包拆成依赖闭包、系统基线与现场条件三层，讲清 Windows 与 Linux 各自的部署边界、安装器取舍和签名要求，并给出一个能提前复现这些故障的发布预检 Demo；读完后你可以把“装完能跑”从运气变成可核对的验收项。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MOD-PACKAGE</span><span class="chip">维度：07 · 跨平台交付与安装</span><span class="chip tone-brand">基线：Qt 6.8 LTS · Windows 10/11 x64 · Ubuntu 20.04/22.04</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="工程现场-开发机全绿-客户机连败三场" tabindex="-1">工程现场：开发机全绿，客户机连败三场 <a class="header-anchor" href="#工程现场-开发机全绿-客户机连败三场" aria-label="Permalink to &quot;工程现场：开发机全绿，客户机连败三场&quot;">​</a></h2><p>某产线监控上位机在开发机上稳定运行一年，首次交付只把构建目录里的 exe 和“用到的 DLL”压成 zip。干净的 Windows 10 工控机双击报“找不到 Qt6Widgets.dll”；补齐后界面能起，但历史曲线页空白，日志写着 <code>QSQLITE driver not loaded</code>；再补驱动，点击 MQTT 连接又退出，TLS 后端插件缺失。另一条 Ubuntu 22.04 构建在客户 20.04 上报 <code>GLIBC_2.34 not found</code>。三次故障、两天排查，发布前没有一条自动检查。</p><p>三个故障的根因是同一个：把“编译通过”当成“可以交付”，把开发机的偶然完整当成必然完整。Qt 应用运行时依赖的不只是若干 DLL：还有按目录约定查找的平台插件、图片格式插件、数据库驱动与 TLS 后端；Windows 牵涉 VC++ 运行库，Linux 牵涉 glibc 符号版本、xcb/Wayland 插件的系统库与中文字体。缺失往往不表现为“缺文件”，而是空白页、静默崩溃或拒绝启动。</p><p>发布前要回答三个可验证的问题：安装包是否带齐功能清单所需的模块与插件？目标基线是否满足产物要求？现场权限、网络、会话与数据目录是否就绪？下文按依赖模型、双平台交付、预检 Demo、安装语义与验收矩阵展开。</p><h2 id="交付物模型-依赖闭包分三层-不能只扫-exe-同目录" tabindex="-1">交付物模型：依赖闭包分三层，不能只扫 exe 同目录 <a class="header-anchor" href="#交付物模型-依赖闭包分三层-不能只扫-exe-同目录" aria-label="Permalink to &quot;交付物模型：依赖闭包分三层，不能只扫 exe 同目录&quot;">​</a></h2><p>把依赖分三层，排查会快得多。第一层是<strong>随包自带</strong>：Qt 模块、平台与功能插件、应用自己的库、可选 VC++ 运行库，必须由安装包完整提供并逐项核对。第二层是<strong>目标机基线</strong>：操作系统版本、CPU 架构、glibc 或系统 API 版本、桌面会话、显卡驱动与 OpenGL 能力，通过构建基线和安装前置条件约束。第三层是<strong>现场条件</strong>：管理员权限、端口、服务账号、设备驱动、证书与代理、杀毒白名单，需写进部署手册并在验收时确认。</p><p>一个误区是“windeployqt 跑过就万事大吉”。工具只按识别到的模块复制文件，不知道运行期是否还会加载自定义插件、图片格式或 SQLite；默认部署还会带入多余翻译与插件。手工删插件又容易删掉某个页面才用到的驱动。先建立功能到模块/插件的映射，再由脚本检查产物。</p><div class="table-wrap"><table class="data"><caption>表 1 · 依赖闭包的三层与失配表现（条件：Qt 6.8 桌面应用，Windows x64 与 Ubuntu x64；功能清单由产品确认）</caption><thead><tr><th>层</th><th>典型项</th><th>建议验证方式</th><th>缺失时的症状</th></tr></thead><tbody><tr><td>随包自带</td><td>Qt6Core/Gui/Widgets/Network、<code>platforms/qwindows.dll</code>、qsqlite、qjpeg、TLS 插件、应用库、可选 CRT</td><td>发布预检脚本按功能清单核对文件并生成散列清单</td><td>找不到 DLL；驱动未加载；图片/HTTPS 失效；启动即退</td></tr><tr><td>目标机基线</td><td>Windows 10 1809 及以上、Ubuntu 20.04/22.04、glibc 版本、xcb 依赖库、Wayland 会话、显卡 OpenGL 版本</td><td>在最低版本干净虚拟机或容器中安装并跑冒烟；记录构建环境 glibc 符号版本</td><td>缺少入口点；<code>GLIBC_2.34 not found</code>；白屏或平台插件无法加载</td></tr><tr><td>现场条件</td><td>管理员权限、离线证书、代理、端口、服务账号、中文字体、杀软策略、数据目录可写</td><td>部署前检查表加现场安装演练；以非管理员账号真实登录验证</td><td>安装成功但采集失败；配置保存失败；中文变方块</td></tr></tbody></table></div><h2 id="windows-交付-windeployqt-管插件-安装器管位置与权限" tabindex="-1">Windows 交付：windeployqt 管插件，安装器管位置与权限 <a class="header-anchor" href="#windows-交付-windeployqt-管插件-安装器管位置与权限" aria-label="Permalink to &quot;Windows 交付：windeployqt 管插件，安装器管位置与权限&quot;">​</a></h2><p>Windows 上常用 <code>windeployqt</code>：对发布版 exe 运行 <code>windeployqt --release --compiler-runtime gaugehmi.exe</code>，它分析导入的 Qt 模块并复制 DLL、平台插件与运行库。落地要注意：其一，Release 与 Debug 不能混用，调试版 DLL 依赖调试 CRT，客户机不会安装；CI 必须固定配置，并检查不存在 <code>Qt6Cored.dll</code> 之类调试产物。其二，插件目录是约定：<code>plugins/platforms/qwindows.dll</code>、<code>plugins/sqldrivers/qsqlite.dll</code>；自定义目录时必须用 <code>qt.conf</code> 的 <code>[Paths]</code> 段写 <code>Plugins = plugins</code>，否则程序会去 exe 旁边找。其三，运行库两条路：随包携带 <code>vcruntime140.dll</code>、<code>vcruntime140_1.dll</code>、<code>msvcp140.dll</code>，或在安装器中检测并安装 VC++ 2015–2022 x64 可再发行组件；两条都可行，但不能都不做。发布前还要按功能清单裁剪多余翻译与调试符号。</p><p>安装器负责“装到哪里、写什么注册表、怎么升级与卸载”。四种形态见表 2：绿色包适合内测与现场快速回退；Inno Setup 或 NSIS 的 exe 安装器最灵活，能检测并安装运行库，也便于按站点定制；MSI 适合企业 IT 批量分发；MSIX 容器化彻底，但对驱动、串口与任意写入限制更多。工控现场多选 exe 安装器。</p><p>两条现场规则必须写进安装器：安装目录只读、数据写到用户或公共数据目录；程序默认不以管理员运行。应用清单应声明 <code>asInvoker</code>，把提权留给真正安装驱动或服务的步骤，否则每次启动弹 UAC，现场运维会直接禁用。数据按 Windows 约定：用户配置放 <code>%LOCALAPPDATA%</code>，共享配置放 <code>%PROGRAMDATA%</code>，日志放 <code>%LOCALAPPDATA%\\GaugeHMI\\logs</code>；数据库升级前备份旧文件，迁移失败可回退。</p><p>签名是另一道门槛：未签名或刚签名的安装器会触发 Microsoft Defender SmartScreen 的“未知发布者”提示，现场 IT 往往直接拒绝。应用受信任证书对 exe、DLL 与安装器签名并带时间戳；私钥放在受控构建环境或硬件令牌中，CI 只调用签名服务。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常见 Windows 交付形态取舍（条件：单机工控上位机，需访问串口/设备，可能存在离线现场）</caption><thead><tr><th>形态</th><th>适合场景</th><th>升级与权限</th><th>主要代价</th></tr></thead><tbody><tr><td>绿色 zip</td><td>内测、演示、现场快速回退</td><td>手动替换；一般不写系统目录</td><td>不管运行库、无卸载项；易拷错版本</td></tr><tr><td>Inno Setup / NSIS</td><td>标准安装、可选组件、服务/驱动安装</td><td>可做静默升级与卸载；按需提权</td><td>脚本需自维护签名与升级逻辑</td></tr><tr><td>MSI</td><td>企业 IT 批量分发、组策略部署</td><td>标准升级/修复/卸载，日志可查</td><td>定制 UI 与前置检测成本高</td></tr><tr><td>MSIX</td><td>有商店或企业分发渠道的现代桌面应用</td><td>容器化、清理彻底、支持增量更新</td><td>设备/驱动与任意写入受限，老系统支持需核对</td></tr></tbody></table></div><div class="callout warn"><div class="callout-title">不要把数据写进安装目录</div><p>把配置、日志、SQLite 数据库写在 <code>Program Files</code> 下，管理员运行时一切正常，普通账号一启动就报只读错误；卸载时还会连带删掉现场数据。安装目录应视为可整体替换的只读资产，运行期写入走用户数据目录或 <code>%PROGRAMDATA%</code>，卸载默认保留数据并提供显式清理选项。</p></div><h2 id="linux-交付-glibc-是最低基线-插件依赖是第二道坎" tabindex="-1">Linux 交付：glibc 是最低基线，插件依赖是第二道坎 <a class="header-anchor" href="#linux-交付-glibc-是最低基线-插件依赖是第二道坎" aria-label="Permalink to &quot;Linux 交付：glibc 是最低基线，插件依赖是第二道坎&quot;">​</a></h2><p>Linux 桌面端的“一次构建、到处运行”比 Windows 更脆弱。glibc 是向前兼容的：老发行版构建的产物通常能在新发行版运行，反之不行。在 Ubuntu 22.04（glibc 2.35）编译、部署到 20.04（2.31）就会报符号缺失，构建机上的编译器与 Qt 还会引入更新的 GLIBCXX。因此应在<strong>最低支持发行版或等价的旧容器里构建</strong>，CI 至少保留最低与当前两个环境。deb/rpm 应声明依赖交给包管理器校验；要求单文件双击即用时可选 AppImage，但要接受 FUSE 前提、桌面集成与体积成本。</p><p>Qt 6 的 xcb 平台插件还依赖一组 X11 库，例如 <code>libxcb-cursor0</code>、<code>libxkbcommon-x11-0</code>、<code>libxcb-icccm4</code>、<code>libxcb-keysyms1</code>、<code>libxcb-shape0</code>。精简镜像经常缺 <code>libxcb-cursor0</code>，表现为无法加载 Qt platform plugin “xcb”。若目标机用 Wayland 会话，应带入或确认 wayland 平台插件，并允许通过 <code>QT_QPA_PLATFORM=xcb</code> 回退；回退方案要写进手册并实测。中文界面还需要 <code>fontconfig</code> 与中文字体，最小镜像常见“界面能开、中文全方块”。</p><p>三种形态各有边界。<strong>AppImage</strong> 把应用与依赖打成一个可执行文件，适合演示、离线单机或不便走包管理的现场；它不提供系统级沙箱，运行依赖 FUSE（部分新发行版需另装 <code>libfuse2</code>），桌面入口与自动更新要自己处理，体积也更大。<strong>deb/rpm</strong> 走包管理，依赖声明、卸载、签名仓库与批量升级最规范，但要为多个发行版分别构建并维护仓库，且需包管理权限。<strong>tar.gz 目录</strong>加启动脚本最朴素，适合有配置管理系统的定制镜像，系统依赖与桌面集成全靠自己。</p><h2 id="可运行-demo-发布前预检脚本把三类故障挡在上线前" tabindex="-1">可运行 Demo：发布前预检脚本把三类故障挡在上线前 <a class="header-anchor" href="#可运行-demo-发布前预检脚本把三类故障挡在上线前" aria-label="Permalink to &quot;可运行 Demo：发布前预检脚本把三类故障挡在上线前&quot;">​</a></h2><p>下面的 Demo 用纯 Python 标准库构造模拟发布目录：Windows 包首轮故意缺少 SQLite 驱动、JPEG 插件与 app-local CRT，随后补齐；Linux 包写入 glibc 2.34，对比 Ubuntu 20.04（2.31）与 22.04（2.35）；脚本核对 <code>qt.conf</code> 的插件映射，并为通过检查的 Windows 包生成排序后的文件清单哈希。它不解析真实 PE/ELF 导入表，也不验证签名与运行时行为，验证的是“功能清单对应的文件是否在、基线是否满足、清单是否稳定”。运行环境为 Python 3.12.14（2026-12-26）。</p><pre><code>
&quot;&quot;&quot;Release preflight demo: Qt deployment closure, CRT, glibc baseline, manifest.&quot;&quot;&quot;
import hashlib
import json
import shutil
import tempfile
from pathlib import Path

WORK = Path(tempfile.mkdtemp(prefix=&quot;hmi-release-&quot;))

WIN_BASE = [
    &quot;gaugehmi.exe&quot;, &quot;qt.conf&quot;, &quot;Qt6Core.dll&quot;, &quot;Qt6Gui.dll&quot;, &quot;Qt6Widgets.dll&quot;,
    &quot;Qt6Network.dll&quot;, &quot;plugins/platforms/qwindows.dll&quot;,
]
WIN_FIX = [
    &quot;plugins/sqldrivers/qsqlite.dll&quot;, &quot;plugins/imageformats/qjpeg.dll&quot;,
    &quot;plugins/tls/qschannelbackend.dll&quot;, &quot;vcruntime140.dll&quot;, &quot;vcruntime140_1.dll&quot;,
    &quot;msvcp140.dll&quot;,
]
LINUX_BASE = [
    &quot;usr/bin/gaugehmi&quot;, &quot;qt.conf&quot;, &quot;usr/lib/libQt6Core.so.6&quot;,
    &quot;usr/lib/libQt6Gui.so.6&quot;, &quot;usr/lib/libQt6Widgets.so.6&quot;,
    &quot;usr/lib/libQt6Network.so.6&quot;, &quot;plugins/platforms/libqxcb.so&quot;,
    &quot;plugins/sqldrivers/libqsqlite.so&quot;, &quot;plugins/imageformats/libqjpeg.so&quot;,
]
LINUX_SYSTEM = [
    &quot;libxcb-cursor.so.0&quot;, &quot;libxkbcommon-x11.so.0&quot;, &quot;libxcb-icccm.so.4&quot;,
    &quot;libxcb-keysyms.so.1&quot;, &quot;libxcb-shape.so.0&quot;,
]

WIN_REQUIRED = WIN_BASE + [&quot;plugins/sqldrivers/qsqlite.dll&quot;, &quot;plugins/imageformats/qjpeg.dll&quot;]
WIN_CRT = [&quot;vcruntime140.dll&quot;, &quot;vcruntime140_1.dll&quot;, &quot;msvcp140.dll&quot;]


def write_tree(root, files, extra=None):
    shutil.rmtree(root, ignore_errors=True)
    for rel in files:
        p = root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        if rel == &quot;qt.conf&quot;:
            p.write_text(&quot;[Paths]\\nPlugins = plugins\\nTranslations = i18n\\n&quot;, encoding=&quot;utf-8&quot;)
        else:
            p.write_bytes((&quot;stub:&quot; + rel + &quot;\\n&quot;).encode(&quot;utf-8&quot;))
    for rel, content in (extra or {}).items():
        p = root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_bytes(content)


def read_info(root):
    return json.loads((root / &quot;build-info.json&quot;).read_text(encoding=&quot;utf-8&quot;))


def check(root, platform, target):
    rows = []
    present = {p.relative_to(root).as_posix() for p in root.rglob(&quot;*&quot;) if p.is_file()}
    required = WIN_REQUIRED if platform == &quot;win-x64&quot; else [
        f for f in LINUX_BASE if f not in (&quot;qt.conf&quot;,)
    ]
    missing = [f for f in required if f not in present]
    if missing:
        for f in missing:
            rows.append((&quot;FAIL&quot;, f&quot;missing required file: {f}&quot;))
    else:
        rows.append((&quot;PASS&quot;, f&quot;{len(required)} required modules/plugins present&quot;))
    if platform == &quot;win-x64&quot;:
        crt_missing = [f for f in WIN_CRT if f not in present]
        if crt_missing:
            rows.append((&quot;FAIL&quot;, &quot;app-local CRT incomplete: &quot; + &quot;, &quot;.join(crt_missing)
                         + &quot; (or require VC++ 2015-2022 x64 redistributable)&quot;))
        else:
            rows.append((&quot;PASS&quot;, &quot;VC++ runtime carried app-local (no redist prompt)&quot;))
    else:
        info = read_info(root)
        build_glibc, target_glibc = info[&quot;min_glibc&quot;], info[&quot;glibc&quot;][target]
        ok = float(build_glibc) &lt;= float(target_glibc)
        rows.append((&quot;PASS&quot; if ok else &quot;FAIL&quot;,
                     f&quot;glibc: built on {build_glibc}, target {target} has {target_glibc}&quot;))
        if ok:
            rows.append((&quot;PASS&quot;, f&quot;xcb baseline declared: {len(LINUX_SYSTEM)} system libs&quot;))
        else:
            rows.append((&quot;WARN&quot;, &quot;build on oldest supported distro or in a manylinux-style container&quot;))
    if &quot;qt.conf&quot; not in present:
        rows.append((&quot;FAIL&quot;, &quot;qt.conf missing: plugin path undefined&quot;))
    else:
        conf = (root / &quot;qt.conf&quot;).read_text(encoding=&quot;utf-8&quot;)
        ok = &quot;Plugins = plugins&quot; in conf
        rows.append((&quot;PASS&quot; if ok else &quot;FAIL&quot;, &quot;qt.conf maps Plugins = plugins&quot; if ok
                     else &quot;qt.conf does not map Plugins = plugins&quot;))
    return rows


def digest(root):
    h = hashlib.sha256()
    files = sorted(p for p in root.rglob(&quot;*&quot;) if p.is_file())
    total = 0
    for p in files:
        data = p.read_bytes()
        total += len(data)
        h.update(p.relative_to(root).as_posix().encode(&quot;utf-8&quot;))
        h.update(b&quot;\\0&quot;)
        h.update(hashlib.sha256(data).digest())
    return h.hexdigest(), len(files), total


def report(label, root, platform, target):
    print(f&quot;== {label} ==&quot;)
    rows = check(root, platform, target)
    for level, msg in rows:
        print(f&quot;  [{level}] {msg}&quot;)
    blocking = sum(1 for level, _ in rows if level == &quot;FAIL&quot;)
    print(f&quot;  verdict: {&#39;READY&#39; if blocking == 0 else &#39;NOT READY&#39;} ({blocking} blocking)&quot;)
    return blocking


def main():
    info = {&quot;version&quot;: &quot;2.4.0&quot;, &quot;min_glibc&quot;: &quot;2.34&quot;,
            &quot;glibc&quot;: {&quot;ubuntu-20.04&quot;: &quot;2.31&quot;, &quot;ubuntu-22.04&quot;: &quot;2.35&quot;}}
    win_root = WORK / &quot;win-x64&quot;
    write_tree(win_root, WIN_BASE, {&quot;build-info.json&quot;: json.dumps(info).encode()})
    report(&quot;win-x64 / first windeployqt pass&quot;, win_root, &quot;win-x64&quot;, None)
    write_tree(win_root, WIN_BASE + WIN_FIX, {&quot;build-info.json&quot;: json.dumps(info).encode()})
    report(&quot;win-x64 / after plugins + app-local CRT&quot;, win_root, &quot;win-x64&quot;, None)
    d, n, size = digest(win_root)
    print(f&quot;  manifest: files={n} bytes={size} sha256={d[:16]}&quot;)
    linux_root = WORK / &quot;linux-x64&quot;
    write_tree(linux_root, LINUX_BASE, {&quot;build-info.json&quot;: json.dumps(info).encode()})
    report(&quot;linux-x64 / target ubuntu-20.04&quot;, linux_root, &quot;linux-x64&quot;, &quot;ubuntu-20.04&quot;)
    report(&quot;linux-x64 / target ubuntu-22.04&quot;, linux_root, &quot;linux-x64&quot;, &quot;ubuntu-22.04&quot;)
    shutil.rmtree(WORK, ignore_errors=True)


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下。Windows 首轮有 3 个阻断项，补齐后为 0，清单为 14 个文件、450 字节、哈希前缀 <code>59aff6519b20804b</code>；Linux 在 Ubuntu 20.04 上被 glibc 基线拦下，在 22.04 上通过。需留意：脚本只核对“声明的清单”，清单本身必须完整，例如 TLS 后端与 JPEG 插件是否真被使用，应由产品与开发确认。</p><pre><code>
== win-x64 / first windeployqt pass ==
  [FAIL] missing required file: plugins/sqldrivers/qsqlite.dll
  [FAIL] missing required file: plugins/imageformats/qjpeg.dll
  [FAIL] app-local CRT incomplete: vcruntime140.dll, vcruntime140_1.dll, msvcp140.dll (or require VC++ 2015-2022 x64 redistributable)
  [PASS] qt.conf maps Plugins = plugins
  verdict: NOT READY (3 blocking)
== win-x64 / after plugins + app-local CRT ==
  [PASS] 9 required modules/plugins present
  [PASS] VC++ runtime carried app-local (no redist prompt)
  [PASS] qt.conf maps Plugins = plugins
  verdict: READY (0 blocking)
  manifest: files=14 bytes=450 sha256=59aff6519b20804b
== linux-x64 / target ubuntu-20.04 ==
  [PASS] 8 required modules/plugins present
  [FAIL] glibc: built on 2.34, target ubuntu-20.04 has 2.31
  [WARN] build on oldest supported distro or in a manylinux-style container
  [PASS] qt.conf maps Plugins = plugins
  verdict: NOT READY (1 blocking)
== linux-x64 / target ubuntu-22.04 ==
  [PASS] 8 required modules/plugins present
  [PASS] glibc: built on 2.34, target ubuntu-22.04 has 2.35
  [PASS] xcb baseline declared: 5 system libs
  [PASS] qt.conf maps Plugins = plugins
  verdict: READY (0 blocking)
</code></pre><p>验证方式：删掉 <code>qt.conf</code> 确认预检报插件路径未定义；把 <code>min_glibc</code> 改成 <code>2.35</code> 确认 Ubuntu 22.04 也失败；连续运行两次确认清单哈希一致。生产化时可把脚本接到 CI 的“打包后、上传前”阶段：对 <code>windeployqt</code> 产物运行，失败则阻止生成安装包；再对最终安装包解压目录运行一次，防止安装器漏文件。签名验证、真实导入表与安装/卸载测试应在后续阶段用平台工具补齐，不能由该脚本代替。</p><h2 id="安装、升级与卸载-把现场数据与程序资产分开" tabindex="-1">安装、升级与卸载：把现场数据与程序资产分开 <a class="header-anchor" href="#安装、升级与卸载-把现场数据与程序资产分开" aria-label="Permalink to &quot;安装、升级与卸载：把现场数据与程序资产分开&quot;">​</a></h2><p>上位机上线后一定会升级，安装设计要提前考虑“如何不丢数据、如何退得回去”。较稳的做法是带版本目录安装：<code>GaugeHMI\\2.4.0\\</code> 与 <code>GaugeHMI\\2.3.1\\</code> 并存，启动器指向当前版本；升级时先装新版本、保留旧版本与数据库备份，首次以新版本启动时执行迁移，迁移前把数据库复制为带版本与时间的备份。升级失败时启动器可切回上一版本，但数据库已被新版本迁移，需明确兼容策略：要么迁移只在备份副本上进行，要么明确“降级恢复升级前数据”的语义并在界面提示。</p><p>离线现场没有自动更新通道，应提供带校验值的离线升级包，并在手册中给出停机窗口、备份命令与回滚条件。带服务或驱动的安装包，升级时还要处理程序占用：检测进程并提示关闭，或先停服务再替换文件；卸载是否移除服务、驱动与数据目录，要在向导中写清默认行为。无人值守工控机还要验证断电重启后能自启动、配置能恢复、日志目录可写，升级不留下半套文件。</p><p>版本号与兼容性约定也是交付物的一部分。二进制、数据库 schema、配置格式、插件 ABI 版本应各有标识，并出现在安装包与日志中；启动时检查数据库与配置版本，高于当前支持范围就拒绝启动并提示。安装包清单记录构建号、提交哈希、Qt 版本与构建时间，现场报障先核对清单。</p><h2 id="干净机验收矩阵与清单" tabindex="-1">干净机验收矩阵与清单 <a class="header-anchor" href="#干净机验收矩阵与清单" aria-label="Permalink to &quot;干净机验收矩阵与清单&quot;">​</a></h2><p>发布前至少准备四类环境：最低支持的 Windows 干净虚拟机、当前 Windows 版本、最低支持的 Ubuntu 干净桌面、当前 Ubuntu 版本。每类从系统快照起步，不预装 Qt、VC++ 运行库或开发工具；再加两类现场变体：无外网离线环境、非管理员普通账号。工控机常见的 4K 缩放、125% 比例、中文用户名与带空格的安装路径，至少抽一项验证。验收时按功能清单把数据库、图片、HTTPS/TLS、历史查询、升级、卸载、重启自启动逐项走一遍。</p><div class="table-wrap"><table class="data"><caption>表 3 · 最小验收矩阵（条件：每个单元格从干净系统快照开始；记录安装包哈希、安装耗时、失败截图与日志）</caption><thead><tr><th>环境</th><th>关键验证</th><th>通过标准</th></tr></thead><tbody><tr><td>Windows 10/11 干净机（普通账号，4K + 125% 缩放）</td><td>安装、首次启动、SQLite 历史、JPEG 图标、HTTPS、布局、休眠唤醒、卸载</td><td>无缺 DLL/插件提示；数据在用户目录；缩放无裁切；卸载默认保留数据</td></tr><tr><td>Ubuntu 最低支持版本（干净桌面）</td><td>安装/解包、启动、xcb 平台插件、中文显示、字体</td><td>无平台插件或中文字体缺失；系统库已列入前置条件</td></tr><tr><td>Ubuntu 当前版本（Wayland 会话）</td><td>Wayland/xcb 运行、输入法、剪贴板、多显示器</td><td>按说明选择平台或自动回退成功</td></tr><tr><td>离线 + 非管理员现场</td><td>离线安装、运行库处理、配置/日志写入、服务权限</td><td>不依赖外网；普通账号可运行；提权只出现在安装阶段</td></tr></tbody></table></div><ol class="steps"><li><strong>冻结功能清单</strong>：列出随包模块、平台插件、图片格式、数据库驱动与 TLS 后端，标明对应功能。</li><li><strong>在最低支持系统上构建</strong>：Windows 核对工具链与运行库；Linux 在最低发行版或旧容器构建，记录 glibc 基线。</li><li><strong>生成发布目录</strong>：用 <code>windeployqt</code> 或 <code>linuxdeploy</code> 等工具，再按清单裁剪；确认 <code>qt.conf</code> 指向正确插件目录。</li><li><strong>运行预检脚本</strong>：核对文件、CRT、基线、清单哈希；FAIL 阻断打包，WARN 要有人确认。</li><li><strong>签名并生成安装包</strong>：签 exe、DLL 与安装器并带时间戳；记录安装包哈希与构建血缘。</li><li><strong>干净机验收</strong>：按矩阵验证安装、首次启动、核心功能、升级、回滚与卸载，留存日志截图。</li><li><strong>演练离线升级与回滚</strong>：断网、停机、备份、升级、核对数据；再回滚，确认旧版本与数据库可用。</li><li><strong>归档部署手册</strong>：写明系统基线、运行库策略、端口权限、数据目录、卸载行为与联系人，随包交付。</li></ol><div class="callout key"><div class="callout-title">打包之前先问三个问题</div><p>客户机器与我的机器差在哪里？哪些依赖是应用该带的、哪些是系统该有的、哪些是现场该准备的？升级失败时数据与程序怎么退回去？这三个问题答不清，安装器做得再漂亮也只是把不确定性推迟到现场。把依赖清单、基线检查和回滚演练固定进发布流程，才谈得上“装完能跑”。</p></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>Qt Group, <em>Qt for Windows – Deployment</em>（官方文档，A）：<code>windeployqt</code> 的用途、运行库参数、插件部署与调试/发布构建区分。<a href="https://doc.qt.io/qt-6/windows-deployment.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>Qt for Linux/X11 – Requirements</em>（官方文档，A）：xcb 平台插件所需的系统库与构建依赖，包括 <code>libxcb-cursor0</code>、<code>libxkbcommon-x11</code> 等。<a href="https://doc.qt.io/qt-6/linux-requirements.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>qt.conf</em>（官方文档，A）：通过配置文件指定插件、翻译等路径的 <code>[Paths]</code> 语法与查找顺序。<a href="https://doc.qt.io/qt-6/qt-conf.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Microsoft Learn, <em>Latest supported Visual C++ Redistributable downloads</em>（官方文档，A）：VC++ 2015–2022 运行库的版本与可再发行组件说明。<a href="https://learn.microsoft.com/cpp/windows/latest-supported-vc-redist" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>What is MSIX?</em>（官方文档，A）：MSIX 的容器化安装、更新与限制，用于与 exe/MSI 安装器对比。<a href="https://learn.microsoft.com/windows/msix/overview" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>AppImage 项目, <em>AppImage Documentation</em>（项目文档，B）：AppImage 的打包方式、FUSE 运行前提与桌面集成方式。<a href="https://docs.appimage.org/" target="_blank" rel="noopener">docs.appimage.org</a></li><li>Debian 项目, <em>Debian Policy Manual</em>（发行版规范，B）：包依赖、文件系统布局与卸载约定的参考。<a href="https://www.debian.org/doc/debian-policy/" target="_blank" rel="noopener">debian.org</a></li><li>本页 Demo 与项目复盘（工程经验，D）：包结构为脚本生成的模拟目录，预检输出为本机 2026-12-26 使用 Python 3.12.14 的实际运行结果，清单哈希前缀 <code>59aff6519b20804b</code>；Windows/Linux 三连故障为匿名化现场复盘，不代表特定客户环境。</li></ol><p><strong>边界：</strong>本文以 Qt 6.8 LTS 桌面应用、Windows 10/11 x64 与 Ubuntu 20.04/22.04 为讨论范围；Windows 7、国产 Linux 发行版、ARM64 与 Wayland 独占环境需另行核对系统库与 Qt 插件支持。预检脚本是清单与基线模型，不解析真实 PE/ELF 导入表、不验证代码签名、不替代安装器测试；实际基线版本（glibc、MSVC 运行库、xcb 库包名）随发行版与 Qt 小版本变化，应以其官方文档和现场实机为准。代码签名证书类型、SmartScreen 信誉积累与离线升级流程需按企业安全策略另行设计，本文未展开自动更新机制与差分升级。</p>`,38)])])}const b=o(l,[["render",r]]);export{p as __pageData,b as default};
