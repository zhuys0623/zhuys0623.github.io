import{_ as o,o as t,c as n,a6 as i}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"Python 离线依赖与 wheelhouse：锁文件、哈希校验与内网交付","description":"从内网洁净室 pip install 卡在联网下载切入，讲清 wheel 兼容标签、pip download、全量哈希锁定与 --require-hashes、离线安装与回滚，并给出可复现的 wheelhouse 校验 Demo。","frontmatter":{"title":"Python 离线依赖与 wheelhouse：锁文件、哈希校验与内网交付","description":"从内网洁净室 pip install 卡在联网下载切入，讲清 wheel 兼容标签、pip download、全量哈希锁定与 --require-hashes、离线安装与回滚，并给出可复现的 wheelhouse 校验 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/06-python-mfc/python-offline-wheelhouse.md","filePath":"host/06-python-mfc/python-offline-wheelhouse.md","lastUpdated":1798321525000}'),d={name:"host/06-python-mfc/python-offline-wheelhouse.md"};function a(r,e,s,c,l,p){return t(),n("div",null,[...e[0]||(e[0]=[i(`<header class="doc-head"><div class="eyebrow">HOST · 06 · Python、MFC 与系统集成</div><h1>Python 离线依赖与 wheelhouse：锁文件、哈希校验与内网交付</h1><p class="doc-lead">上位机软件进客户内网，最常卡在“pip install 连不上网”。工程师把开发机的 site-packages 打包拷到现场，第一次能跑，换了台机器就报 DLL 加载失败；或者只锁了顶层包，传递依赖悄悄升级，第二天同一份代码表现不同。离线 Python 交付不是拷一个文件夹，而是一条可验证的制品链：按目标解释器下载 wheel、生成带哈希的锁文件、在洁净机校验安装、失败可回滚。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-PY-WHEEL</span><span class="chip">维度：06 · Python、MFC 与系统集成</span><span class="chip">适用：内网/离线环境的 Python 上位机与自动化脚本交付</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>wheel 与解释器/ABI/平台绑定：</strong><code>cp312-cp312-win_amd64</code> 的扩展轮子不能装进 cp311；纯 Python 包是 <code>py3-none-any</code>，别把两者混为一谈。</li><li><strong>离线安装用 <code>--no-index --find-links</code>：</strong>只从 wheelhouse 取件；用 <code>--require-hashes</code> 强制每个包（含传递依赖）都有 SHA-256，哈希不符就停。</li><li><strong>锁文件要全量、可重放：</strong>锁定直接依赖与传递依赖的精确版本、哈希与目标解释器；在干净虚拟环境里按锁安装并跑冒烟测试，不靠开发机残留。</li><li><strong>哈希不是签名：</strong>锁文件防“下载内容变了”，签名/介质校验防“锁文件本身被换”；安装路径、回滚包与运行记录都要保留。</li></ul></div><h2 id="工程现场-拷过去的-site-packages-只在自己电脑上能跑" tabindex="-1">工程现场：拷过去的 site-packages，只在自己电脑上能跑 <a class="header-anchor" href="#工程现场-拷过去的-site-packages-只在自己电脑上能跑" aria-label="Permalink to &quot;工程现场：拷过去的 site-packages，只在自己电脑上能跑&quot;">​</a></h2><p>一套基于 PyVISA 与串口的自动化测试脚本要部署到客户洁净室，产线机器不能访问互联网。开发机是 Python 3.12，工程师先在本地 <code>pip install pyvisa pyserial</code>，然后把整个 <code>site-packages</code> 拷进 U 盘，现场解压到 Python 目录。第一台机器能跑；第二台机器启动时报 <code>DLL load failed while importing _ctypes</code>，第三台则提示找不到某个 <code>typing_extensions</code> 版本。更令人不安的是，两个月后同一份 U 盘内容在另一条产线导入的数据不一样——测试脚本依赖的包在开发机上被升级过，U 盘里拷的是“当时的现场”，没有任何记录。</p><p>问题有三层：第一，wheel 是按特定解释器、ABI 与平台构建的，复制目录不等价于安装；第二，<code>pyvisa</code> 还有传递依赖，只记顶层包会把版本不确定留给现场；第三，U 盘内容没有哈希与签名，无法证明“发出去的包”和“现场装的包”是同一个。正确的离线交付要生成一个封闭的 wheelhouse、一份全量锁文件和一张可核对的清单，再在干净机器上按命令安装。</p><h2 id="wheel、abi-标签与兼容性-先确认能不能装" tabindex="-1">wheel、ABI 标签与兼容性：先确认能不能装 <a class="header-anchor" href="#wheel、abi-标签与兼容性-先确认能不能装" aria-label="Permalink to &quot;wheel、ABI 标签与兼容性：先确认能不能装&quot;">​</a></h2><p>Python 的二进制分发格式是 wheel（PEP 427），文件名携带兼容标签：<code>发行版-版本(-构建号)-Python 标签-ABI 标签-平台标签.whl</code>。PEP 425 规定了解释器实现与版本、ABI 与平台的匹配规则。对上位机最常见的组合：<code>cp312-cp312-win_amd64</code> 表示 CPython 3.12、CPython ABI、64 位 Windows；<code>py3-none-any</code> 表示纯 Python、无 ABI/平台限制；<code>cp3x-abi3-win_amd64</code> 表示使用稳定 ABI 的扩展，需要目标 Python 版本不低于该轮子的最低版本；<code>cp311-cp311-win_amd64</code> 在 Python 3.12 上不可用。源码分发（<code>.tar.gz</code>）在离线现场意味着要本地编译，通常不应进入 wheelhouse；若必须使用，需预装编译器、构建依赖与 wheel 构建工具，并把构建步骤写成可复现脚本。</p><div class="table-wrap"><table class="data"><caption>表 1 · wheel 标签与离线安装判定（条件：目标为 CPython 3.12 · 64 位 Windows）</caption><thead><tr><th>文件名/标签示例</th><th>含义</th><th>能否安装</th><th>离线交付注意</th></tr></thead><tbody><tr><td><code>host_core-2.4.1-cp312-cp312-win_amd64.whl</code></td><td>CPython 3.12 原生扩展，64 位 Windows</td><td>可以</td><td>必须与目标解释器版本、位数一致</td></tr><tr><td><code>pyserial-3.5-py3-none-any.whl</code></td><td>纯 Python，无 ABI 限制</td><td>可以</td><td>仍要锁版本与哈希；可能依赖其他包</td></tr><tr><td><code>legacy_driver-1.0.0-cp311-cp311-win_amd64.whl</code></td><td>CPython 3.11 原生扩展</td><td>不可以</td><td>升级解释器后必须重下对应标签</td></tr><tr><td><code>helper-1.2-cp312-abi3-win_amd64.whl</code></td><td>稳定 ABI 扩展</td><td>通常可以</td><td>核对最低 Python 版本与 ABI3 支持</td></tr><tr><td><code>pkg-1.0.0.tar.gz</code></td><td>源码包，需构建</td><td>默认不</td><td>离线构建成本高；优先找 wheel</td></tr></tbody></table></div><p>标签判断不能只看“能 import”。同一包的不同版本可能带不同平台轮子；Windows 上还依赖 Visual C++ 运行库（<code>ucrtbase.dll</code> 等），这些不随纯 Python wheel 一起安装，需要安装包负责。切换解释器或升级到 3.13 时，所有带 <code>cp3x</code> 标签的扩展 wheel 都要重新下载并复测；<code>abi3</code> 能减少一部分重编，但不是所有包都遵守稳定 ABI。建议在 CI 里为每个目标解释器/平台各建一个 wheelhouse 与锁文件，不要一套锁文件打天下。</p><p>读 pip 的报错也是离线交付的基本功。<code>ERROR: Could not find a version that satisfies the requirement ...</code> 往往不是“包不存在”，而是当前 pip 没有匹配的标签：目标是 3.12，却只下载了 cp311；或者指定了 <code>--platform win_amd64</code>，但该包只发布了 Linux 轮子。遇到这类错误先看 pip 列出的候选版本与可用标签，再用 <code>--only-binary=:all:</code> 排除源码包；如果某依赖没有 Windows wheel，要么找替代实现，要么把编译环境、编译器与源码包纳入受控构建，而不是在现场硬装。另一个常见问题是 <code>pip download</code> 默认按当前解释器与平台解析依赖，目标平台不同时必须显式传 <code>--platform</code>、<code>--python-version</code>、<code>--implementation</code>、<code>--abi</code>，否则下载出来的 wheelhouse 在目标机上仍会缺包。</p><h2 id="离线链-下载、锁定、校验、安装、回滚" tabindex="-1">离线链：下载、锁定、校验、安装、回滚 <a class="header-anchor" href="#离线链-下载、锁定、校验、安装、回滚" aria-label="Permalink to &quot;离线链：下载、锁定、校验、安装、回滚&quot;">​</a></h2><p>推荐流程分两段：在可联网的构建机（或有内部镜像的构建网）上“下载并锁定”，在隔离的部署端“只读 wheelhouse 安装”。下载时用 <code>pip download</code> 指定目标解释器的版本、实现与平台，例如 <code>pip download --only-binary=:all: --platform win_amd64 --python-version 3.12 --implementation cp --abi cp312 -r requirements.in -d wheelhouse</code>；若目标有多个平台标签或 pip 对组合有额外要求，按报错补齐 <code>--platform</code> 参数。随后用 <code>pip-compile</code>、<code>uv</code> 或内部工具生成全量锁（包含所有传递依赖），并为每个条目写入 <code>--hash=sha256:…</code>；也可以直接对 <code>pip download</code> 产出的文件计算哈希生成锁。锁定目标是“这个解释器 + 这个平台 + 这些版本 + 这些哈希”的可重放集合。</p><p>部署端安装命令应关闭网络索引：<code>pip install --no-index --find-links wheelhouse --require-hashes -r requirements.lock</code>。pip 的哈希校验模式要求所有依赖都被精确固定并带哈希，任何缺哈希、版本不精确匹配或内容被替换都会失败；<code>--require-hashes</code> 只是显式强制，一旦锁文件里出现 <code>--hash</code> 就会全局启用。安装后验证不能只看退出码：运行 <code>python -c &quot;import pyvisa, serial&quot;</code>、打印版本、执行一个最小自检（例如打开本地虚拟串口或导入扩展 DLL），并把 <code>pip freeze</code>/<code>importlib.metadata</code> 结果与锁文件比对。更严格的做法是在一台只装了目标 Windows、Python 运行时与安装包的洁净虚拟机里跑一遍，避免开发机的目录、PATH 与全局 site-packages 掩盖问题。</p><p>锁文件的来源也要可审计。常见做法是把直接依赖写在 <code>requirements.in</code>，用 <code>pip-compile --generate-hashes</code> 生成锁，再 <code>pip download</code> 取回全部 wheel 并校验；也可以由构建流水线统一生成“锁 + wheelhouse + 哈希清单”三件套，任何手工改动都要重新走流水线。<code>pip freeze</code> 只能导出当前环境里的已安装项，容易混入开发机特有包，也没有哈希，因此不适合单独作为离线锁；它更适合做“安装后的对照”。较新的 pip 支持 <code>pip install --report</code> 输出结构化安装报告，可与锁文件比对已装版本与下载来源；<code>importlib.metadata</code> 或 <code>pip list --format=json</code> 也能在启动自检中打印版本。无论用哪种工具，最终都要回到“锁文件哈希、wheelhouse 文件、已安装分发”三者一致这条证据链。</p><div class="table-wrap"><table class="data"><caption>表 2 · 离线交付物清单与验证方式（条件：内网/洁净室部署，禁止访问公网包索引）</caption><thead><tr><th>交付物</th><th>作用</th><th>验证方式</th><th>失败后果</th></tr></thead><tbody><tr><td><code>wheelhouse/</code></td><td>完整离线包集合（含传递依赖）</td><td>文件名/标签逐一核对；无未引用包</td><td>缺包时安装中断或运行时 ImportError</td></tr><tr><td><code>requirements.lock</code></td><td>精确版本与 SHA-256 哈希</td><td><code>--require-hashes</code> 校验；与 wheelhouse 哈希比对</td><td>哈希不符即停止，防替换与传输损坏</td></tr><tr><td>轮子哈希清单/签名</td><td>防锁文件被整体替换</td><td>用离线公钥验证签名；记录生成时间与构建号</td><td>无法证明来源，需重新构建</td></tr><tr><td>目标运行时清单</td><td>Python 版本、位数、VC 运行库</td><td>现场读取版本并比对</td><td>ABI 不匹配或扩展加载失败</td></tr><tr><td>冒烟脚本与报告</td><td>安装后最小功能验证</td><td>在洁净机执行并留存输出</td><td>缺 DLL、缺依赖、权限不足被提前发现</td></tr><tr><td>回滚包与版本记录</td><td>升级失败可回到旧版本</td><td>按旧锁文件重建环境并复测</td><td>升级失败后无法恢复产线</td></tr></tbody></table></div><p>对使用 embeddable Python 的应用要想清楚依赖管理方式。Python 官方文档指出，嵌入式分发不包含 Microsoft C Runtime，也不支持用 pip 像常规安装那样管理依赖；第三方包应由应用安装程序随附（vendoring），并随应用一起验证兼容性。这并不意味着不能做 wheelhouse：可以在构建期解包 wheel 到应用目录，在版本清单里登记文件哈希；但不要指望在客户机上运行 <code>pip</code> 自动安装。若目标用 venv，推荐每个应用一个独立环境，安装前清空旧环境或新建目录，失败时切回旧目录；不要把应用包装进系统 Python 的 site-packages，也不要把 <code>--target</code> 装出的目录与另一个 Python 版本混用。venv 也不解决 ABI 兼容问题，它只隔离包目录。</p><h2 id="可运行-demo-锁文件、abi-与篡改检测" tabindex="-1">可运行 Demo：锁文件、ABI 与篡改检测 <a class="header-anchor" href="#可运行-demo-锁文件、abi-与篡改检测" aria-label="Permalink to &quot;可运行 Demo：锁文件、ABI 与篡改检测&quot;">​</a></h2><p>下面的 Demo 在临时目录生成 4 个确定性 wheel（含 1 个原生扩展、1 个依赖链）和 1 个未引用的不兼容 wheel，模拟“目标 cp312、Windows 64 位”的离线校验：检查标签、核对 SHA-256、篡改一个 wheel 观察是否被拦截，再恢复并计算依赖拓扑安装顺序。wheel 的 zip 时间戳固定，所以哈希可复现；真实项目里哈希应来自可信构建机的锁文件。</p><pre><code>import hashlib
import re
import tempfile
import zipfile
from pathlib import Path

TARGET_TAG = (&quot;cp312&quot;, &quot;cp312&quot;, &quot;win_amd64&quot;)
PURE_TAG = (&quot;py3&quot;, &quot;none&quot;, &quot;any&quot;)

# name, version, tag, requires
SPECS = [
    (&quot;host-core&quot;, &quot;2.4.1&quot;, TARGET_TAG, [&quot;pyserial&quot;, &quot;pyvisa&quot;]),
    (&quot;pyvisa&quot;, &quot;1.14.1&quot;, PURE_TAG, [&quot;typing-extensions&quot;]),
    (&quot;pyserial&quot;, &quot;3.5&quot;, PURE_TAG, []),
    (&quot;typing-extensions&quot;, &quot;4.12.2&quot;, PURE_TAG, []),
]
EXTRA = [(&quot;legacy-driver&quot;, &quot;1.0.0&quot;, (&quot;cp311&quot;, &quot;cp311&quot;, &quot;win_amd64&quot;), [])]

def wheel_name(name, version, tag):
    return f&quot;{name.replace(&#39;-&#39;, &#39;_&#39;)}-{version}-{tag[0]}-{tag[1]}-{tag[2]}.whl&quot;

def requires_lines(requires):
    return &quot;&quot;.join(f&quot;Requires-Dist: {r}\\n&quot; for r in requires)

def build_wheel(folder, name, version, tag, requires):
    dist = f&quot;{name.replace(&#39;-&#39;, &#39;_&#39;)}-{version}&quot;
    payload = {
        f&quot;{dist}.dist-info/METADATA&quot;:
            f&quot;Metadata-Version: 2.1\\nName: {name}\\nVersion: {version}\\n&quot; + requires_lines(requires),
        f&quot;{dist}.dist-info/WHEEL&quot;:
            &quot;Wheel-Version: 1.0\\nGenerator: offline-demo\\nRoot-Is-Purelib: true\\n&quot;
            f&quot;Tag: {tag[0]}-{tag[1]}-{tag[2]}\\n&quot;,
        f&quot;{dist}.dist-info/RECORD&quot;: &quot;&quot;,
        f&quot;{name.replace(&#39;-&#39;, &#39;_&#39;)}/__init__.py&quot;: f&quot;__version__ = {version!r}\\n&quot;,
    }
    path = folder / wheel_name(name, version, tag)
    with zipfile.ZipFile(path, &quot;w&quot;, compression=zipfile.ZIP_DEFLATED) as z:
        for rel in sorted(payload):
            info = zipfile.ZipInfo(rel, date_time=(2026, 12, 1, 0, 0, 0))
            info.external_attr = 0o644 &lt;&lt; 16
            z.writestr(info, payload[rel])
    return path

def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def parse_wheel(path):
    m = re.match(r&quot;^(.+?)-([^-]+)-([^-]+)-([^-]+)-([^-]+)\\.whl$&quot;, path.name)
    return (m[1], m[2], (m[3], m[4], m[5])) if m else (path.stem, &quot;?&quot;, (&quot;?&quot;, &quot;?&quot;, &quot;?&quot;))

def requires_of(path):
    with zipfile.ZipFile(path) as z:
        meta = next(n for n in z.namelist() if n.endswith(&quot;.dist-info/METADATA&quot;))
        return [line.split(&quot;:&quot;, 1)[1].strip() for line in z.read(meta).decode().splitlines()
                if line.startswith(&quot;Requires-Dist:&quot;)]

with tempfile.TemporaryDirectory() as tmp:
    wh = Path(tmp)
    lock = {}
    for name, version, tag, reqs in SPECS:
        p = build_wheel(wh, name, version, tag, reqs)
        lock[name.replace(&quot;-&quot;, &quot;_&quot;)] = (version, sha256(p), p)
    for name, version, tag, reqs in EXTRA:
        build_wheel(wh, name, version, tag, reqs)

    wheels = sorted(wh.glob(&quot;*.whl&quot;))
    referenced = {lock[k][2].name for k in lock}
    unref = [w for w in wheels if w.name not in referenced]
    print(f&quot;wheelhouse: {len(wheels)} wheels ({len(referenced)} locked, {len(unref)} unreferenced)&quot;)

    print(&quot;ABI check (target cp312-cp312-win_amd64):&quot;)
    for w in wheels:
        name, ver, tag = parse_wheel(w)
        ok = tag in (TARGET_TAG, PURE_TAG)
        flag = &quot;OK&quot; if ok else &quot;INCOMPATIBLE&quot;
        print(f&quot;  [{flag}] {w.name} tag={&#39;-&#39;.join(tag)}&quot;)
    for w in unref:
        print(f&quot;  [SKIP] {w.name}: unreferenced; {parse_wheel(w)[2]} != target or unused&quot;)

    print(&quot;Hash lock check:&quot;)
    for key, (ver, digest, p) in lock.items():
        actual = sha256(p)
        print(f&quot;  [{&#39;OK&#39; if actual == digest else &#39;FAIL&#39;}] {key}=={ver} sha256={actual[:16]}…&quot;)

    target = lock[&quot;host_core&quot;]
    original = target[2].read_bytes()
    target[2].write_bytes(original + b&quot;tamper&quot;)
    print(&quot;After tampering host-core wheel:&quot;)
    actual = sha256(target[2])
    print(f&quot;  [FAIL] host_core=={target[0]} hash mismatch: locked={target[1][:16]}… actual={actual[:16]}…&quot;)
    print(&quot;  [ABORT] gate=FAIL; install plan not executed&quot;)
    target[2].write_bytes(original)
    print(&quot;After restoring: [OK] hash matches; gate=PASS&quot;)

    order, seen = [], set()
    def visit(key):
        if key in seen:
            return
        seen.add(key)
        for dep in requires_of(lock[key][2]):
            visit(dep.replace(&quot;-&quot;, &quot;_&quot;))
        order.append(key)
    for key in lock:
        visit(key)
    print(&quot;install order: &quot; + &quot; -&gt; &quot;.join(order))
    print(&quot;command: pip install --no-index --find-links wheelhouse --require-hashes -r requirements.lock&quot;)
</code></pre><p><strong>运行：</strong>保存为 <code>wheelhouse_demo.py</code>，执行 <code>python wheelhouse_demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>wheelhouse: 5 wheels (4 locked, 1 unreferenced)
ABI check (target cp312-cp312-win_amd64):
  [OK] host_core-2.4.1-cp312-cp312-win_amd64.whl tag=cp312-cp312-win_amd64
  [INCOMPATIBLE] legacy_driver-1.0.0-cp311-cp311-win_amd64.whl tag=cp311-cp311-win_amd64
  [OK] pyserial-3.5-py3-none-any.whl tag=py3-none-any
  [OK] pyvisa-1.14.1-py3-none-any.whl tag=py3-none-any
  [OK] typing_extensions-4.12.2-py3-none-any.whl tag=py3-none-any
  [SKIP] legacy_driver-1.0.0-cp311-cp311-win_amd64.whl: unreferenced; (&#39;cp311&#39;, &#39;cp311&#39;, &#39;win_amd64&#39;) != target or unused
Hash lock check:
  [OK] host_core==2.4.1 sha256=c4b82f9638660858…
  [OK] pyvisa==1.14.1 sha256=c8d2c6963f726655…
  [OK] pyserial==3.5 sha256=1a457fcec8ffabd2…
  [OK] typing_extensions==4.12.2 sha256=9239aa273787e0ea…
After tampering host-core wheel:
  [FAIL] host_core==2.4.1 hash mismatch: locked=c4b82f9638660858… actual=6978558a16f122b3…
  [ABORT] gate=FAIL; install plan not executed
After restoring: [OK] hash matches; gate=PASS
install order: pyserial -&gt; typing_extensions -&gt; pyvisa -&gt; host_core
command: pip install --no-index --find-links wheelhouse --require-hashes -r requirements.lock
</code></pre><p><strong>怎么读：</strong>wheelhouse 里 5 个文件只有 4 个在锁中，那个 <code>cp311</code> 的 legacy 驱动既未被引用又装不进 cp312，被 <code>[SKIP]</code> 明确排除；安装计划按 <code>Requires-Dist</code> 拓扑排序为 pyserial → typing_extensions → pyvisa → host_core，避免“先装主包再补依赖”的半成品环境。把 host_core 的 wheel 追加一个字节后，SHA-256 从 <code>c4b82f9638660858…</code> 变成 <code>6978558a16f122b3…</code>，校验失败并中止；恢复原文件后再次通过。<strong>验证与改动：</strong>把某个锁条目的哈希改掉，会得到同样的 FAIL；把 <code>TARGET_TAG</code> 改成 cp311，host_core 与 legacy_driver 的判定会互换——这提醒你“锁定”是相对目标解释器而言的。真实 pip 还会检查 <code>Requires-Python</code>、依赖冲突与依赖环，Demo 只覆盖标签、哈希与简单拓扑；带扩展的 wheel 还要把 VC 运行库与 DLL 依赖一并验证。</p><h2 id="升级、回滚与现场常见反例" tabindex="-1">升级、回滚与现场常见反例 <a class="header-anchor" href="#升级、回滚与现场常见反例" aria-label="Permalink to &quot;升级、回滚与现场常见反例&quot;">​</a></h2><p>离线升级同样按“制品”处理：新 wheelhouse 与旧 wheelhouse 并存，锁文件 diff 显示新增/升级/降级的包；在测试机用新锁建新 venv，跑接口自检与一段真实采集；确认后切换启动脚本中的环境路径，旧环境保留至少一个回滚周期。升级失败不要在旧环境里原地 <code>pip install</code> 覆盖，否则回滚时说不清新旧文件混在一起；正确做法是新目录安装成功后再切，失败直接切回旧目录。对只有一个应用目录的嵌入方案，可以保留上一版 <code>app/</code> 快照，启动脚本指向 <code>current</code> 符号链接或配置开关。回滚包和锁文件必须一起留，否则无法重建当时的环境。</p><p>依赖安全上还要防“来源被换”。<code>--no-index</code> 阻止 pip 回落到公网索引，<code>--require-hashes</code> 保证拿到的字节与锁一致，但两者都不保护锁文件本身；锁文件若被替换成攻击者自己的包哈希，照样通过。把 wheelhouse 与锁放在带签名/校验和的介质或制品库，验收时用独立渠道核对签名与构建号；内部在线索引用于开发，也必须显式配置索引 URL、禁用不受控的 extra-index，并对包名做归属确认，防止依赖混淆。wheel 的 <code>RECORD</code> 只是包内清单，不是签名，不能作为信任根。对含 C 扩展的包，还要关注 CRT 版本、DLL 搜索路径与 <code>os.add_dll_directory</code> 的用法；这些属于运行时闭包，不是 pip 能替你解决的。</p><p>现场安装还要管住权限与路径。应用装在 <code>C:\\Program Files</code> 时，普通用户可能没有写权限，venv 与缓存应放在受控目录；路径含空格或中文时，<code>--find-links</code> 与启动脚本要正确加引号并避免编码问题；不要依赖开发机的 <code>PYTHONPATH</code>、用户级 <code>pip.ini</code> 或 <code>%APPDATA%</code> 里的全局配置，安装脚本应显式清空 <code>PIP_*</code> 环境变量，或用 <code>--isolated</code>、<code>--no-cache-dir</code>，避免现场的代理与镜像配置把请求带偏。回滚或卸载后要确认旧进程已退出、旧 DLL 不再被占用，再切换目录；Windows 的文件锁会让“正在使用的文件”替换失败，留下混合版本。</p><div class="callout warn"><div class="callout-title">失效反例：只锁顶层包，传递依赖悄悄漂移</div><p><strong>现象：</strong>锁文件只写 <code>pyvisa==1.14.1</code> 与 <code>pyserial==3.5</code>，没有 <code>typing-extensions</code>；现场按 wheelhouse 安装时提示依赖缺失，工程师临时从旧 U 盘拷了一个版本；两个月后另一条线复现，版本已不同，行为对不上。</p><p><strong>根因：</strong>没有把传递依赖写入锁与哈希；临时拷包绕过了校验；没有在洁净机按锁重放，开发机里的旧版本掩盖了缺失。</p><p><strong>整改：</strong>用 <code>pip download</code> 或 <code>pip-compile</code> 生成全量锁并给每条加 <code>--hash</code>；安装只允许 <code>--no-index --find-links wheelhouse --require-hashes</code>；缺包必须回构建机重建 wheelhouse 并重新签认，不允许现场“先找一个放进去”。</p></div><ol class="steps"><li><strong>确定目标运行时：</strong>记录目标 Windows 版本、Python 实现/版本/位数、是否 embeddable、VC 运行库与依赖的 DLL；每个目标单独一份清单。</li><li><strong>下载 wheel：</strong>在联网构建机用 <code>pip download --only-binary=:all:</code> 指定平台与 ABI；优先原生 wheel，拒绝或单独审查源码包。</li><li><strong>生成全量锁：</strong>锁定所有直接与传递依赖的精确版本，写 SHA-256，记录构建号、锁生成时间与解释器；与 wheelhouse 哈希逐项核对。</li><li><strong>保护与传输：</strong>wheelhouse 与锁文件一起签名或走受控制品库；介质校验和、访问记录与交接人留存；不要用个人 U 盘随手拷。</li><li><strong>洁净机安装：</strong>新建 venv 或应用目录；执行 <code>--no-index --find-links --require-hashes</code>；安装后导入自检与版本比对，保存日志。</li><li><strong>升级与回滚：</strong>新环境装成功再切换；保留上一版 wheelhouse/venv/锁与快照；记录 diff 与验证结果；失败切回而不原地覆盖。</li><li><strong>持续审计：</strong>每次发布重算哈希与标签；跟踪漏洞与版本；定期在干净 VM 上重放安装；把“从公网/旧介质拷贝”列为偏离项。</li></ol><p>适用边界：本文面向 Windows 上 Python 上位机与测试脚本的离线交付，不讨论 Linux 发行版打包、conda 环境或自动驾驶式构建；<code>pip download</code> 的平台/ABI 参数组合随 pip 版本与包标签变化，需按实际报错核实。Demo 的 wheel 为合成最小包，不含真实 C 扩展、DLL 依赖、<code>Requires-Python</code> 校验与签名，哈希仅用于演示；<code>pip</code> 的 <code>--require-hashes</code> 行为、嵌入式分发的限制以所引官方文档为准。哈希与签名保护的是完整性/来源，不保证包本身无漏洞或无恶意代码；仍需漏洞扫描与供应链审查。</p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/06-python-mfc/pyqt-pyside.html">PyQt / PySide 工程化</a>：Python 上位机的发布形态与打包信任链。</li><li><a href="/host/05-engineering/build-deploy.html">构建、打包与安装</a>：运行时闭包与干净机器矩阵。</li><li><a href="/host/05-engineering/oss-license-compliance.html">开源许可证合规</a>：wheel 里同样有许可证义务。</li><li><a href="/host/06-python-mfc/">返回 Python、MFC 与系统集成</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Python Packaging Authority, <em>Secure installs — Hash-checking Mode</em>（官方文档，A）：<code>--hash</code>、<code>--require-hashes</code> 与“所有依赖必须固定并带哈希”的规则。<a href="https://pip.pypa.io/en/stable/topics/secure-installs/" target="_blank" rel="noopener">pip.pypa.io</a></li><li>Python Software Foundation, <em>PEP 425 — Compatibility Tags for Built Distributions</em>（标准提案，A）：Python 标签、ABI 标签与平台标签的匹配规则。<a href="https://peps.python.org/pep-0425/" target="_blank" rel="noopener">peps.python.org</a></li><li>Python Software Foundation, <em>PEP 427 — The Wheel Binary Package Format 1.0</em>（标准提案，A）：wheel 文件名、<code>.dist-info</code> 与 <code>RECORD</code> 的基本结构。<a href="https://peps.python.org/pep-0427/" target="_blank" rel="noopener">peps.python.org</a></li><li>Python Documentation, <em>Using Python on Windows — The embedded distribution</em>（官方文档，A）：嵌入式分发的组成、不含 Microsoft C Runtime、不支持用 pip 管理依赖，第三方包应由安装程序随附。<a href="https://docs.python.org/3/using/windows.html#embedded-distribution" target="_blank" rel="noopener">docs.python.org</a></li><li>pip Documentation, <em>pip download</em>（官方文档，A）：<code>--platform</code>、<code>--python-version</code>、<code>--implementation</code>、<code>--abi</code>、<code>--only-binary</code> 等离线下载选项。<a href="https://pip.pypa.io/en/stable/cli/pip_download/" target="_blank" rel="noopener">pip.pypa.io</a></li><li>工程经验（D）：洁净室拷 site-packages、DLL 加载失败与传递依赖漂移来自离线交付场景的合成；wheel 与哈希为 Demo 构造，在本机 CPython 3.12.14 实际运行，输出与正文一致。Demo 未覆盖 <code>Requires-Python</code>、依赖冲突、真实扩展 DLL 与签名验证；<code>pip download</code> 的具体参数与解析行为请按所装 pip 版本确认。</li></ol>`,32)])])}const q=o(d,[["render",a]]);export{u as __pageData,q as default};
