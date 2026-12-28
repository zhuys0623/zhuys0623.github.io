import{_ as e,o,c as n,a6 as i}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"配置、默认值与迁移：QSettings、JSON 与参数一致性","description":"从现场波特率被旧用户配置覆盖、升级后参数丢失的故障切入，讲清配置分层与锁定、QSettings 的原生注册表与 INI 语义、版本迁移、校验与 QSaveFile 原子写入，并给出可运行的配置解析 Demo 与 C++ 落盘骨架。","frontmatter":{"title":"配置、默认值与迁移：QSettings、JSON 与参数一致性","description":"从现场波特率被旧用户配置覆盖、升级后参数丢失的故障切入，讲清配置分层与锁定、QSettings 的原生注册表与 INI 语义、版本迁移、校验与 QSaveFile 原子写入，并给出可运行的配置解析 Demo 与 C++ 落盘骨架。","outline":[2,3]},"headers":[],"relativePath":"host/01-foundation/qt-config-migration.md","filePath":"host/01-foundation/qt-config-migration.md","lastUpdated":1798321525000}'),r={name:"host/01-foundation/qt-config-migration.md"};function a(s,t,u,d,l,c){return o(),n("div",null,[...t[0]||(t[0]=[i(`<header class="doc-head"><div class="eyebrow">HOST · 01 · Qt 基础与架构</div><h1>配置、默认值与迁移：QSettings、JSON 与参数一致性</h1><p class="doc-lead">上位机里“参数不对”很少是单点故障：现场要求串口固定 115200，操作员机器上却留着三年前保存的 57600；升级后新增字段没有默认值，界面显示空白；两个人同时改配置，后保存的把先保存的覆盖了。配置不是一份随手读写的文件，而是一套有优先级、有版本、有约束、有提交点的状态。本文把配置拆成默认值、站点策略、用户偏好、环境变量与命令行五层，讲清 QSettings 的真实语义、版本迁移与原子写入，并给出可运行的解析账本。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-FND-CONFIG</span><span class="chip">维度：配置 / 迁移 / 原子写</span><span class="chip">对象：Qt Widgets / Qt Quick 上位机 · Qt 6.8 LTS · C++17</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">配置系统的三条底线</div><ul><li><strong>每个值都能回答“从哪来”：</strong>默认、站点、用户、环境变量、命令行五层按固定顺序合并；来源要能打印到日志与诊断页，锁定项不能被下层悄悄盖回去。</li><li><strong>迁移只向前走，写入要原子：</strong>配置带 <code>schemaVersion</code>，逐版本迁移；先校验、再提交；整份文件用 <code>QSaveFile</code> 写临时文件再改名，失败时保留旧配置。</li><li><strong>QSettings 不是万能存储：</strong>它适合小型界面偏好；Windows 注册表有值与长度上限，INI 会丢失类型，NativeFormat 的 32/64 位视图与作用域范围不同，敏感凭据不要明文放进去。</li></ul></div><h2 id="工程现场-升级后-参数自己变回去了" tabindex="-1">工程现场：升级后“参数自己变回去了” <a class="header-anchor" href="#工程现场-升级后-参数自己变回去了" aria-label="Permalink to &quot;工程现场：升级后“参数自己变回去了”&quot;">​</a></h2><p>某电池测试线的上位机支持三档波特率。站点工程师在公司配置里把波特率锁定为 115200，升级到新版本后却发现部分工位又跑回 57600：程序先读用户目录的旧 <code>QSettings</code>，发现里面还存着历史保存的 57600，站点策略只在“没有用户值时”生效。另一批工位升级后串口打不开，因为新版本把字段从 <code>comm.baud</code> 改名为 <code>serial.baud</code>，旧配置里两个键并存，程序读到哪个取决于代码分支。还有一次两人同时改现场参数，后保存的直接覆盖了整份 JSON，先保存的校准值没进备份。</p><p>三个故障指向同一组缺口：没有明确的合并优先级，没有版本迁移，没有把“校验→提交”做成事务。下面先定分层与来源，再看 QSettings 实际能提供什么。</p><h2 id="配置模型-五层、来源与锁" tabindex="-1">配置模型：五层、来源与锁 <a class="header-anchor" href="#配置模型-五层、来源与锁" aria-label="Permalink to &quot;配置模型：五层、来源与锁&quot;">​</a></h2><p>可预测的配置系统用固定优先级合并：<strong>默认值 &lt; 用户偏好 &lt; 站点策略 &lt; 环境变量 &lt; 命令行</strong>。默认值是代码里的常量，不来自任何文件；用户偏好是“这台机器上这个操作员的选择”；站点策略由部署方维护，可锁定某些键；环境变量与命令行是一次启动的临时覆盖，适合排障与自动化。每层都带来源标签，最终解析结果要能输出“值 + 来源”，否则现场只能靠猜。</p><p>“锁定”是站点策略的核心。产品卖到不同客户，有的产线不允许改波特率、有的不允许改采样周期。锁定的键必须拒绝后续层的覆盖并记一条警告，而不是让后写的值赢；被拒绝的值可以有，但不能生效。与环境变量、命令行一样，用户配置也可能来自拷贝的旧机器，因此每一层都要独立校验：类型不对、枚举不认识、数值越界、未知键，都按“拒绝该层该键并记录”的规则处理。只要必填项齐全、无必填项缺失，非致命错误不阻止启动；<code>serial.port</code> 这类必填项为空才进入阻断状态，并在界面明确指向缺失项。</p><div class="table-wrap"><table class="data"><caption>表 1 · 五层配置的职责与失败策略（示例顺序即覆盖优先级，低到高）</caption><thead><tr><th>层</th><th>示例</th><th>维护者</th><th>失败处理</th></tr></thead><tbody><tr><td>默认值</td><td><code>ui.theme=system</code>、超时 5000 ms</td><td>研发，随版本走</td><td>常量被评审；类型与范围写进 schema</td></tr><tr><td>用户偏好</td><td>窗口布局、主题、最近打开的配方</td><td>操作员 / 每台工位</td><td>非法值拒绝并记录，不覆盖更上层；可一键恢复默认</td></tr><tr><td>站点策略</td><td>波特率、采样周期、必填项、锁定键</td><td>现场部署与工艺</td><td>锁定键优先级最高；文件缺失用内置默认并提示</td></tr><tr><td>环境变量</td><td><code>HOST_SERIAL_PORT=COM7</code>、自动化测试</td><td>启动脚本 / 运维</td><td>无效值拒绝并记录；锁定键拒绝覆盖</td></tr><tr><td>命令行</td><td><code>--serial.parity=even</code>、排障专用</td><td>当前启动者</td><td>未知键警告；类型错误拒绝；锁定键拒绝覆盖</td></tr></tbody></table></div><h2 id="qsettings-的真实语义-先知道它把值放哪、怎么读" tabindex="-1">QSettings 的真实语义：先知道它把值放哪、怎么读 <a class="header-anchor" href="#qsettings-的真实语义-先知道它把值放哪、怎么读" aria-label="Permalink to &quot;QSettings 的真实语义：先知道它把值放哪、怎么读&quot;">​</a></h2><p>QSettings 提供平台无关的 API，但“平台无关”不等于“处处一样”。默认的 <code>NativeFormat</code> 在 Windows 上写注册表 <code>HKEY_CURRENT_USER\\Software\\&lt;组织&gt;\\&lt;应用&gt;</code>（系统级在 <code>HKEY_LOCAL_MACHINE</code> 下），在 Unix 上是 INI 风格文件，在 macOS 上是 plist。读取时有最多四个回退位置：当前用户的应用、当前用户的组织、系统范围的应用、系统范围的组织；写入只会写对象的主位置。<code>SystemScope</code> 的对象则只读写系统位置。理解这一点，才能解释“为什么删了用户目录的配置，值还在”——它可能来自组织级或系统级回退。</p><p>格式差异要算进设计。用 <code>IniFormat</code> 时，整数等类型写进去再读出来会变成字符串，需要自己转换；Qt 6 的 INI 值按 UTF-8 读写，键用百分号转义，和 Qt 5 生成的旧文件混跑时要验证兼容性。Windows 注册表不支持任意类型保真，且文档给出硬限制：子键名不超过 255 字符、单个值不超过 16,383 字符、一个键下所有值合计不超过 65,535 字符；大段 JSON 或缓存数据放进注册表并不合适。另需注意，QSettings 读取值时会用 <code>QDataStream</code> 反序列化自定义类型，文档明确按不可信输入对待更安全，不要把来源不明的配置文件直接映射成任意类型。</p><p>并发方面，QSettings 是可重入的，不同线程使用不同对象；跨进程读写 INI 时，Qt 使用建议性文件锁与合并算法，前提是目标为可写目录中的普通文件，否则要用 <code>setAtomicSyncRequired()</code> 权衡。即便有合并，也不要把它当作配置事务：应用层仍需“读最新 → 修改 → 立即 <code>sync()</code> → 检查 <code>status()</code>”，并用独立的业务锁或单写者线程避免“读旧值覆盖新值”。Windows 系统级配置还受 WOW64 视图影响：按文档，32 位程序在 WOW64 下访问系统级位置会落到 <code>WOW6432Node</code> 视图，32 位安装器与 64 位主程序混用时可能各自写到不同位置，必须在目标机验证。</p><div class="table-wrap"><table class="data"><caption>表 2 · QSettings 的 NativeFormat 与 IniFormat 取舍（Qt 6.8；Windows 为常见部署场景）</caption><thead><tr><th>维度</th><th>NativeFormat</th><th>IniFormat</th></tr></thead><tbody><tr><td>Windows 落点</td><td>HKCU / HKLM 注册表；系统级受 WOW64 视图影响</td><td>%APPDATA% 或 %ProgramData% 下的 .ini（按作用域）</td></tr><tr><td>类型保真</td><td>受注册表类型与 QVariant 转换影响</td><td>数字读回为字符串，需显式转换</td></tr><tr><td>回退与覆盖</td><td>用户应用 → 用户组织 → 系统应用 → 系统组织</td><td>同样有回退；写入只写主位置</td></tr><tr><td>容量与可读性</td><td>有长度与值总量上限；不便 diff、备份</td><td>文本可读、易备份与审阅；无注册表上限</td></tr><tr><td>跨进程写入</td><td>由系统与 Qt 处理；仍需应用层防止覆盖</td><td>Qt 用建议性文件锁与合并；要求可写普通文件</td></tr><tr><td>适合</td><td>小型界面偏好、与系统设置一致的体验</td><td>需要便携、可审阅、便于批量部署的工位配置</td></tr></tbody></table></div><h2 id="迁移、校验与原子写-把-版本-写进文件" tabindex="-1">迁移、校验与原子写：把“版本”写进文件 <a class="header-anchor" href="#迁移、校验与原子写-把-版本-写进文件" aria-label="Permalink to &quot;迁移、校验与原子写：把“版本”写进文件&quot;">​</a></h2><p>带结构的数据建议放在 JSON 配置里，与 QSettings 分账：QSettings 管窗口位置、主题、最近文件；JSON 管设备参数、采集配置与配方，文件头带 <code>schemaVersion</code> 与 <code>savedBy</code>。读入后先跑迁移链：从文件版本逐级升到当前版本，每一步只做一件事（改键名、单位换算、补默认、删已废弃键），并在内存中留下迁移日志。文档里未出现的新增键要有默认值；明确废弃的键才删除；未知键记录警告后忽略，不要因为“看起来认识”就猜语义。迁移前先把原文件备份为 <code>xxx.v1.bak</code>，全部成功才写回新版本；任何一步校验失败阻止启动并保留备份。</p><p>写入用 <code>QSaveFile</code>：它把内容写到同目录临时文件，只有调用 <code>commit()</code> 才改名到最终位置；写完发现空间不足，<code>commit()</code> 会丢弃临时文件并返回失败，旧文件保持不变；忘记 <code>commit()</code> 则临时文件在析构时丢弃。这正是“整份配置原子替换”的官方接口。注意 <code>setDirectWriteFallback(true)</code> 会为了只读目录回退到直接覆盖，失去原子性；应用内部配置应保持默认的严格模式。如果确实需要与 QSettings 的 INI 共存，至少保证同一键只有一个写入者，并在保存后 <code>sync()</code> 并检查状态。敏感项（密码、令牌）不要写进 QSettings 或明文 JSON，放系统凭据存储，配置里只保存引用名。</p><p>校验要分层做：解析层（合法 JSON、类型正确）、schema 层（必填、枚举、范围、长度）、业务层（端口存在、波特率与设备匹配、两项约束），以及运行前的设备探测。解析层失败通常是“文件坏了”；schema 与业务层失败要能定位到键；任何一层都不能“用了再说”。命令行与环境变量是临时覆盖，仍要过同一套校验，不能因为“运维手输”就跳过范围检查。</p><h2 id="可运行-demo-五层合并、迁移与锁定账本" tabindex="-1">可运行 Demo：五层合并、迁移与锁定账本 <a class="header-anchor" href="#可运行-demo-五层合并、迁移与锁定账本" aria-label="Permalink to &quot;可运行 Demo：五层合并、迁移与锁定账本&quot;">​</a></h2><p><strong>场景：</strong>一份 v1 用户配置（<code>comm.*</code> 命名、超时以秒计、带旧主题名与 <code>debugDump</code>）经过两级迁移进入 v3，再与默认值、站点策略、环境变量、命令行合并。站点锁定 <code>serial.baud=115200</code>，用户旧值 57600 应被拒；环境变量给非法主题、命令行给非法超时类型、未知键 <code>debug</code>，都应被拒绝或告警；然后把 <code>serial.port</code> 清空跑一次，验证必填阻断。<strong>运行环境：</strong>本机 bundled Python 3.12，纯确定性模型，无第三方依赖；值域与默认值为本文构造算例。</p><pre><code># config-resolution-demo.py — 配置分层、迁移与校验模型（Python 3.12 直接运行）
# 值域/默认值为本文构造算例，接口形状对应 QSettings + JSON + QSaveFile 方案。
SCHEMA = {
    &quot;serial.port&quot;: str, &quot;serial.baud&quot;: int, &quot;serial.parity&quot;: str,
    &quot;serial.dataBits&quot;: int, &quot;serial.stopBits&quot;: int,
    &quot;acquisition.timeoutMs&quot;: int, &quot;acquisition.retryMax&quot;: int,
    &quot;ui.theme&quot;: str, &quot;ui.locale&quot;: str, &quot;ui.showTips&quot;: bool,
}
RULES = {
    &quot;serial.baud&quot;: lambda v: v in {9600, 19200, 38400, 57600, 115200} or &quot;allowed 9600/19200/38400/57600/115200&quot;,
    &quot;serial.parity&quot;: lambda v: v in {&quot;none&quot;, &quot;even&quot;, &quot;odd&quot;} or &quot;allowed none/even/odd&quot;,
    &quot;serial.dataBits&quot;: lambda v: v in {7, 8} or &quot;allowed 7/8&quot;,
    &quot;serial.stopBits&quot;: lambda v: v in {1, 2} or &quot;allowed 1/2&quot;,
    &quot;acquisition.timeoutMs&quot;: lambda v: 100 &lt;= v &lt;= 60000 or &quot;range 100..60000&quot;,
    &quot;acquisition.retryMax&quot;: lambda v: 0 &lt;= v &lt;= 10 or &quot;range 0..10&quot;,
    &quot;ui.theme&quot;: lambda v: v in {&quot;system&quot;, &quot;light&quot;, &quot;dark&quot;} or &quot;allowed system/light/dark&quot;,
    &quot;ui.locale&quot;: lambda v: v in {&quot;zh_CN&quot;, &quot;en_US&quot;} or &quot;allowed zh_CN/en_US&quot;,
    &quot;ui.showTips&quot;: lambda v: True or &quot;&quot;,
    &quot;serial.port&quot;: lambda v: True or &quot;&quot;,
}
DEFAULTS = {
    &quot;serial.port&quot;: &quot;&quot;, &quot;serial.baud&quot;: 115200, &quot;serial.parity&quot;: &quot;none&quot;,
    &quot;serial.dataBits&quot;: 8, &quot;serial.stopBits&quot;: 1,
    &quot;acquisition.timeoutMs&quot;: 5000, &quot;acquisition.retryMax&quot;: 3,
    &quot;ui.theme&quot;: &quot;system&quot;, &quot;ui.locale&quot;: &quot;en_US&quot;, &quot;ui.showTips&quot;: True,
}
SITE = {&quot;serial.baud&quot;: 115200, &quot;acquisition.retryMax&quot;: 2}
LOCKED = {&quot;serial.baud&quot;: 115200}
REQUIRED = [&quot;serial.port&quot;]
USER_V1 = {
    &quot;configVersion&quot;: 1,
    &quot;comm&quot;: {&quot;port&quot;: &quot;COM3&quot;, &quot;baud&quot;: 57600, &quot;timeoutSec&quot;: 2},
    &quot;ui&quot;: {&quot;theme&quot;: &quot;classic&quot;},
    &quot;debugDump&quot;: True,
}
ENV = {&quot;HOST_SERIAL_PORT&quot;: &quot;COM7&quot;, &quot;HOST_UI_THEME&quot;: &quot;neon&quot;}
CLI = [&quot;serial.baud=9600&quot;, &quot;serial.parity=even&quot;, &quot;acquisition.timeoutMs=fast&quot;, &quot;debug=true&quot;]
ENV_MAP = {&quot;HOST_SERIAL_PORT&quot;: &quot;serial.port&quot;, &quot;HOST_UI_THEME&quot;: &quot;ui.theme&quot;}
ENV_KEYS = {&quot;HOST_SERIAL_PORT&quot;, &quot;HOST_UI_THEME&quot;}

def flatten(d, prefix=&quot;&quot;):
    out = {}
    for k, v in d.items():
        key = f&quot;{prefix}.{k}&quot; if prefix else k
        out.update(flatten(v, key) if isinstance(v, dict) else {key: v})
    return out

def migrate_v1_to_v2(flat, log):
    flat = dict(flat)
    flat[&quot;serial.port&quot;] = flat.pop(&quot;comm.port&quot;)
    flat[&quot;serial.baud&quot;] = flat.pop(&quot;comm.baud&quot;)
    flat[&quot;acquisition.timeoutMs&quot;] = flat.pop(&quot;comm.timeoutSec&quot;) * 1000
    for k, v in {&quot;serial.parity&quot;: &quot;none&quot;, &quot;serial.dataBits&quot;: 8, &quot;serial.stopBits&quot;: 1,
                 &quot;acquisition.retryMax&quot;: 3}.items():
        flat.setdefault(k, v)
    flat[&quot;configVersion&quot;] = 2
    log.append(&quot;migrate v1-&gt;v2: comm.* -&gt; serial.*; timeoutSec=2 -&gt; acquisition.timeoutMs=2000; added parity/dataBits/stopBits/retryMax&quot;)
    return flat

def migrate_v2_to_v3(flat, log):
    flat = dict(flat)
    theme = flat.get(&quot;ui.theme&quot;, &quot;system&quot;)
    flat[&quot;ui.theme&quot;] = {&quot;classic&quot;: &quot;light&quot;}.get(theme, theme)
    flat.pop(&quot;debugDump&quot;, None)
    flat[&quot;ui.locale&quot;] = &quot;zh_CN&quot;
    flat[&quot;configVersion&quot;] = 3
    log.append(&quot;migrate v2-&gt;v3: theme classic-&gt;light; dropped debugDump; added ui.locale=zh_CN&quot;)
    return flat

def check(key, value):
    typ = SCHEMA[key]
    if typ is bool:
        if type(value) is not bool:
            return f&quot;expected bool, got {value!r}&quot;
    elif not isinstance(value, typ):
        return f&quot;expected {typ.__name__}, got {value!r}&quot;
    rule = RULES[key](value)
    return &quot;&quot; if rule is True else rule

def parse_cli(raw):
    key, _, text = raw.partition(&quot;=&quot;)
    if key not in SCHEMA:
        return key, None, &quot;unknown key&quot;
    typ = SCHEMA[key]
    try:
        if typ is bool:
            return key, {&quot;true&quot;: True, &quot;false&quot;: False}[text], &quot;&quot;
        if typ is int:
            return key, int(text), &quot;&quot;
        return key, text, &quot;&quot;
    except (ValueError, KeyError):
        return key, text, f&quot;expected {typ.__name__}, got {text!r}&quot;

def resolve(env, cli, verbose=True):
    log, errors, warnings, rejected, ignored = [], [], [], 0, 0
    flat = flatten(USER_V1)
    flat = migrate_v1_to_v2(flat, log)
    flat = migrate_v2_to_v3(flat, log)
    values, source = {}, {}

    def apply(key, value, src, enforce_lock=False):
        nonlocal rejected, ignored
        if enforce_lock and key in LOCKED:
            ignored += 1
            warnings.append(f&quot;ignore  {src} {key}={value!r}: locked at {LOCKED[key]}&quot;)
            return
        msg = check(key, value)
        if msg:
            rejected += 1
            errors.append(f&quot;reject  {src} {key}={value!r} ({msg})&quot;)
            return
        values[key] = value
        source[key] = src

    for k in SCHEMA:
        apply(k, DEFAULTS[k], &quot;default&quot;)
    for k, v in flat.items():
        if k in SCHEMA:
            apply(k, v, &quot;user&quot;)
    for k, v in SITE.items():
        if k in LOCKED and k in values and values[k] != v:
            log.append(f&quot;override {k}: {source[k]} {values[k]} -&gt; site {v} (locked)&quot;)
        apply(k, v, &quot;site&quot;)
    for name, raw in env.items():
        if name in ENV_KEYS:
            apply(ENV_MAP[name], raw, f&quot;env:{name}&quot;, enforce_lock=True)
    for raw in cli:
        key, value, err = parse_cli(raw)
        if err == &quot;unknown key&quot;:
            warnings.append(f&quot;warn    cli {key}: unknown key&quot;)
        elif err:
            rejected += 1
            errors.append(f&quot;reject  cli {key}={value!r} ({err})&quot;)
        else:
            apply(key, value, &quot;cli&quot;, enforce_lock=True)
    missing = [k for k in REQUIRED if not str(values.get(k, &quot;&quot;)).strip()]
    start = &quot;blocked&quot; if missing else &quot;ok&quot;
    if missing:
        warnings.append(f&quot;missing required: {&#39;, &#39;.join(missing)}&quot;)
    if verbose:
        for line in log + warnings + errors:
            print(line)
        print(f&quot;resolved schema=v{flat.get(&#39;configVersion&#39;)}  errors={len(errors)} warnings={len(warnings)} rejected={rejected} ignored={ignored}&quot;)
        for k in SCHEMA:
            print(f&quot;  {k:24} = {str(values.get(k)):8} &lt;- {source.get(k, &#39;unset&#39;)}&quot;)
    print(f&quot;start={start}&quot; + (f&quot; missing={&#39;,&#39;.join(missing)}&quot; if missing else &quot;&quot;) +
          (f&quot; errors={len(errors)} warnings={len(warnings)} rejected={rejected} ignored={ignored}&quot; if verbose else &quot;&quot;))
    return values

print(&quot;== profile: normal ==&quot;)
resolve(ENV, CLI)
print(&quot;== profile: cleared-port ==&quot;)
resolve({}, [&quot;serial.port=&quot;])
</code></pre><p><strong>运行：</strong>保存为 <code>config-resolution-demo.py</code>，执行 <code>python config-resolution-demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>== profile: normal ==
migrate v1-&gt;v2: comm.* -&gt; serial.*; timeoutSec=2 -&gt; acquisition.timeoutMs=2000; added parity/dataBits/stopBits/retryMax
migrate v2-&gt;v3: theme classic-&gt;light; dropped debugDump; added ui.locale=zh_CN
override serial.baud: user 57600 -&gt; site 115200 (locked)
ignore  cli serial.baud=9600: locked at 115200
warn    cli debug: unknown key
reject  env:HOST_UI_THEME ui.theme=&#39;neon&#39; (allowed system/light/dark)
reject  cli acquisition.timeoutMs=&#39;fast&#39; (expected int, got &#39;fast&#39;)
resolved schema=v3  errors=2 warnings=2 rejected=2 ignored=1
  serial.port              = COM7     &lt;- env:HOST_SERIAL_PORT
  serial.baud              = 115200   &lt;- site
  serial.parity            = even     &lt;- cli
  serial.dataBits          = 8        &lt;- user
  serial.stopBits          = 1        &lt;- user
  acquisition.timeoutMs    = 2000     &lt;- user
  acquisition.retryMax     = 2        &lt;- site
  ui.theme                 = light    &lt;- user
  ui.locale                = zh_CN    &lt;- user
  ui.showTips              = True     &lt;- default
start=ok errors=2 warnings=2 rejected=2 ignored=1
== profile: cleared-port ==
migrate v1-&gt;v2: comm.* -&gt; serial.*; timeoutSec=2 -&gt; acquisition.timeoutMs=2000; added parity/dataBits/stopBits/retryMax
migrate v2-&gt;v3: theme classic-&gt;light; dropped debugDump; added ui.locale=zh_CN
override serial.baud: user 57600 -&gt; site 115200 (locked)
missing required: serial.port
resolved schema=v3  errors=0 warnings=1 rejected=0 ignored=0
  serial.port              =          &lt;- cli
  serial.baud              = 115200   &lt;- site
  serial.parity            = none     &lt;- user
  serial.dataBits          = 8        &lt;- user
  serial.stopBits          = 1        &lt;- user
  acquisition.timeoutMs    = 2000     &lt;- user
  acquisition.retryMax     = 2        &lt;- site
  ui.theme                 = light    &lt;- user
  ui.locale                = zh_CN    &lt;- user
  ui.showTips              = True     &lt;- default
start=blocked missing=serial.port errors=0 warnings=1 rejected=0 ignored=0
</code></pre><p><strong>怎么读：</strong>第一段日志先显示迁移链：旧命名改到新命名、秒换算为毫秒、删掉废弃键、补上默认；随后站点覆盖用户值并留下 <code>override</code> 记录，命令行的 9600 因锁定被忽略，非法主题与非法超时被拒绝，但它们不会阻止启动——最终值分别回退到 <code>light</code> 与 2000 ms。解析表最后一列就是“来源”，排错时第一眼应该看它。第二段把 <code>serial.port</code> 清空后得到 <code>start=blocked missing=serial.port</code>，说明“有错误”与“不能启动”是两回事：非法覆盖可降级，必填缺失才阻断。<strong>验证与改动：</strong>把 <code>LOCKED</code> 去掉，<code>serial.baud</code> 会变成 9600 且来源为 cli，这就是“锁定失效”的样子；把迁移里的秒乘 1000 改为不乘，<code>acquisition.timeoutMs</code> 会变成 2，随后范围校验失败。模型没有模拟真实写盘，<code>QSaveFile</code> 的原子性见下一节骨架与来源。</p><h2 id="落盘骨架-迁移链-qsavefile" tabindex="-1">落盘骨架：迁移链 + QSaveFile <a class="header-anchor" href="#落盘骨架-迁移链-qsavefile" aria-label="Permalink to &quot;落盘骨架：迁移链 + QSaveFile&quot;">​</a></h2><pre><code>// SettingsStore.cpp — JSON 配置的迁移与原子写（Qt 6 示意，未编译）
struct SettingsStore {
    static QJsonObject load(const QString &amp;path, QStringList *warnings) {
        QFile f(path);
        QJsonObject obj;
        if (f.open(QIODevice::ReadOnly)) {
            const auto doc = QJsonDocument::fromJson(f.readAll());
            if (doc.isObject()) obj = doc.object();
        }
        int v = obj.value(QStringLiteral(&quot;schemaVersion&quot;)).toInt(1);
        if (v == 1) obj = migrateV1toV2(obj);   // 键名、单位与默认值
        if (v &lt;= 2) obj = migrateV2toV3(obj);   // 废弃键、主题改名
        if (v &gt; 3) warnings-&gt;append(QStringLiteral(&quot;config is newer than app&quot;));
        return obj;                              // 之后统一做 schema 校验与合并
    }
    static bool save(const QString &amp;path, const QJsonObject &amp;obj, QString *err) {
        QSaveFile f(path);                       // 同目录临时文件，commit() 才替换
        if (!f.open(QIODevice::WriteOnly)) { *err = f.errorString(); return false; }
        f.write(QJsonDocument(obj).toJson(QJsonDocument::Indented));
        if (!f.commit()) { *err = f.errorString(); return false; }
        return true;
    }
};
</code></pre><p>这段骨架刻意把“读”和“写”分开：读路径可以产生警告、执行迁移，但不产生副作用；写在调用方完成校验与合并之后才执行。实际工程还要补三点：写前备份旧文件并在成功后清理；多进程同时写 JSON 时用 <code>QLockFile</code> 加短临界区；写失败时保留旧文件并把错误显示给用户，绝不“先删再写”。若题目允许，2026 年的 Qt 6 项目也可以直接使用 <code>QSettings</code> 存界面偏好、JSON 存设备参数——关键是同一个键只有一个权威来源，且界面能看到最终值与来源。</p><h2 id="失效反例-32-位安装器与-64-位主程序-各写各的配置" tabindex="-1">失效反例：32 位安装器与 64 位主程序，各写各的配置 <a class="header-anchor" href="#失效反例-32-位安装器与-64-位主程序-各写各的配置" aria-label="Permalink to &quot;失效反例：32 位安装器与 64 位主程序，各写各的配置&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：系统级配置在 WOW64 的两个视图里“消失”</div><p><strong>现象：</strong>某产线用 32 位安装器写入系统级默认串口配置，64 位主程序启动后读不到；公司总部测试机（只有 64 位安装器）一切正常。现场工程师手动在注册表里能搜到值，程序却显示为空，重启、重装都无效。</p><p><strong>根因：</strong>QSettings 的 <code>NativeFormat</code> 在 Windows 系统级位置使用注册表；按 Qt 文档，32 位程序在 WOW64 下的系统级设置位于 <code>WOW6432Node</code> 视图。32 位安装器写进去的键，64 位主程序按 64 位视图读不到；反过来也一样。若安装器与主程序作用域也不一致（<code>SystemScope</code> 与 <code>UserScope</code>），或者组织名、应用名拼写不同，就会表现为“配置怎么都读不到”。</p><p><strong>验证：</strong>分别在 32 位与 64 位构建中打印 <code>settings.fileName()</code>、<code>settings.scope()</code> 与 <code>settings.status()</code>，对照注册表两个视图；用同一份配置做“安装器写 → 主程序读 → 卸载清理”的往返测试。不要只在开发机的单一位数构建上验证。</p><p><strong>对策：</strong>系统级策略与用户偏好分离；安装器与主程序统一位数与视图，或改用显式的 JSON 策略文件（放在 <code>ProgramData</code> 并由安装器原子写入）；对读不到的情况给出“缺少站点策略，使用内置默认”的可见提示，而不是悄悄回退；在 CI 中加入 32/64 位与全新用户的配置往返用例。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先列键与来源：</strong>每个键写清默认值、所属层、是否可锁定、类型与范围；输出解析结果时附来源标签，日志中不打印敏感值。</li><li><strong>统一 schema 版本：</strong>文件带 <code>schemaVersion</code>；新增键给默认，废弃键按版本删除；迁移逐级、可重放、带日志，迁移前备份。</li><li><strong>每层独立校验：</strong>默认、用户、站点、环境变量、命令行都过同一套类型、枚举、范围与必填校验；非法覆盖拒绝并可见，必填缺失才阻断启动。</li><li><strong>锁定语义明确：</strong>站点锁定键拒绝后续所有覆盖并记录；界面把锁定项显示为只读，而不是允许编辑后再悄悄忽略。</li><li><strong>QSettings 用法克制：</strong>界面偏好为主；明确 <code>NativeFormat</code> 与 <code>IniFormat</code>；<code>sync()</code> 后查 <code>status()</code>；不拿它存大对象与凭据；跨位数构建验证注册表视图。</li><li><strong>原子写入：</strong>用 <code>QSaveFile</code> 写后 <code>commit()</code> 并检查返回值；内部配置不开启 <code>directWriteFallback</code>；多进程写 JSON 加 <code>QLockFile</code>。</li><li><strong>恢复与诊断：</strong>提供“恢复默认”“打开配置目录”“复制诊断信息”；升级前备份、失败回滚；配置错误要能指向键名与来源。</li><li><strong>测试矩阵：</strong>全新机器、旧版本升级、跨版本跳跃、非法值、锁定键覆盖、必填缺失、只读目录、磁盘满、两进程并发保存，各跑一遍并比对最终文件。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Qt Group, <em>QSettings Class</em>（Qt 6 官方文档，A）：NativeFormat 与 IniFormat、Windows 注册表位置与 WOW64 说明、四层回退、容量上限、INI 类型丢失、跨进程锁与合并、<code>sync()</code> 与状态、QDataStream 安全提示。<a href="https://doc.qt.io/qt-6/qsettings.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QSaveFile Class</em>（Qt 6 官方文档，A）：临时文件 + <code>commit()</code> 的原子替换、失败丢弃、<code>directWriteFallback</code> 与原子性的取舍。<a href="https://doc.qt.io/qt-6/qsavefile.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QLockFile Class</em>（Qt 6 官方文档，A）：默认 30 秒过期、PID 与进程名校验、长生命周期锁的设置方式，以及网络文件系统、容器、时钟跳变等失效边界。<a href="https://doc.qt.io/qt-6/qlockfile.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QCommandLineParser Class</em> 与 <em>QStandardPaths Class</em>（Qt 6 官方文档，A）：命令行选项解析、标准配置目录的用途；用于说明环境变量/命令行覆盖与配置落点的边界。<a href="https://doc.qt.io/qt-6/qcommandlineparser.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Microsoft Learn, <em>Registry Virtualization</em>、<em>WOW64 Implementation Details</em>（Windows 官方文档，A）：32 位与 64 位注册表视图、重定向的适用范围；与 Qt 文档的 QSettings 说明互证。<a href="https://learn.microsoft.com/windows/win32/winprog64/wow64-implementation-details" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>工程经验（D）：波特率被旧用户配置覆盖、键改名后新旧并存、两人并发保存丢校准值等案例来自产线复盘；五层顺序、默认值、锁定键与迁移步骤为本文构造算例，Demo 输出为本机 bundled Python 3.12 实际运行。C++ 骨架未编译。</li></ol><p><strong>边界与未核实项：</strong>本文以 Qt 6.8 LTS、C++17、Windows 10/11 为主；<code>QSettings</code> 的注册表视图、Qt 5/Qt 6 的 INI 编码兼容性、<code>QSaveFile</code> 在特定网络盘或只读目录上的表现，需要在目标机与目标 Qt 版本验证。文中锁文件用于配置并发写入只是工程建议，并非 Qt 强制机制；分布式配置中心、配置灰度与远程下发的安全边界不在本文范围。Demo 的校验、迁移与合并是确定性模型，不等于 Qt 实测，<code>QSaveFile</code> 的原子性以官方文档与文件系统为前提。</p>`,34)])])}const m=e(r,[["render",a]]);export{p as __pageData,m as default};
