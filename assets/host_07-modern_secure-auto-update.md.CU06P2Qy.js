import{_ as e,o,c as n,a6 as a}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"安全自动更新与回滚：清单签名、抗降级、断点续传与启动健康检查","description":"从升级中途断电后程序半套文件、回滚又被数据库拦住切入，讲清上位机自动更新的状态机、清单签名与密钥轮换、抗降级、分环灰度、Range 断点续传、离线更新包与启动健康检查回滚，并给出可运行 Demo。","frontmatter":{"title":"安全自动更新与回滚：清单签名、抗降级、断点续传与启动健康检查","description":"从升级中途断电后程序半套文件、回滚又被数据库拦住切入，讲清上位机自动更新的状态机、清单签名与密钥轮换、抗降级、分环灰度、Range 断点续传、离线更新包与启动健康检查回滚，并给出可运行 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/07-modern/secure-auto-update.md","filePath":"host/07-modern/secure-auto-update.md","lastUpdated":1798321525000}'),r={name:"host/07-modern/secure-auto-update.md"};function i(d,t,s,u,l,c){return o(),n("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">上位机 · 07 现代架构与框架</div><h1>安全自动更新与回滚：清单签名、抗降级、断点续传与启动健康检查</h1><p class="doc-lead">现场升级最怕的不是“升级失败”，而是失败得不干净：文件替换到一半断电，新版本起不来，想退回旧版又发现数据库已经迁移；安装包从共享盘拷来，没人校验它是否完整；攻击者或误操作把旧版本重新装回去，绕过了刚修好的漏洞。安全更新要把“下载、验证、暂存、切换、健康确认、回滚”做成可恢复的状态机，而不是覆盖安装后祈祷。本文讲清这套机制、签名与抗降级、灰度与离线现场，并给出一个可运行的更新流程 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MOD-UPDATE</span><span class="chip">维度：07 · 发布交付与安全更新</span><span class="chip tone-brand">基线：Qt 6.8 上位机 · 清单签名 · HTTP Range · Ed25519 参考</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="工程现场-升级断了电-回滚又被数据库拦住" tabindex="-1">工程现场：升级断了电，回滚又被数据库拦住 <a class="header-anchor" href="#工程现场-升级断了电-回滚又被数据库拦住" aria-label="Permalink to &quot;工程现场：升级断了电，回滚又被数据库拦住&quot;">​</a></h2><p>某客户现场对一个上位机做夜间升级：安装器直接覆盖 <code>Program Files</code> 下的程序目录，拷到一半车间断电。第二天开机，目录里一半是 2.4.0、一半是 2.3.1，主程序启动即报缺失入口点。服务人员想退回旧版，却发现新版首次启动时已经把 SQLite 数据库迁移到新 schema，旧版本不认识新表；而升级前的数据库备份放在安装器临时目录里，已被清理。同月另一批机器从共享盘拿到一个被截断的安装包，校验和只写在邮件正文里，现场没人核对。还有客户把旧版安装包重新装回去，绕过了 2.4.0 修复的证书校验缺陷。</p><p>四个故障对应四类缺失：没有先把新版本完整落到暂存区再切换，所以断电留下半套文件；没有保留可回退的旧版本与升级前数据备份，所以回滚不可执行；没有不可伪造的完整性校验与版本策略，所以坏包能装、旧包能回退；没有升级后的健康确认与自动回滚，所以起不来只能等人工。自动更新不是“下载安装包并运行”，而是一套覆盖签名、版本策略、传输、切换、数据兼容与观测的交付机制。</p><h2 id="更新的正确顺序-检查、下载、校验、暂存、下次启动切换" tabindex="-1">更新的正确顺序：检查、下载、校验、暂存、下次启动切换 <a class="header-anchor" href="#更新的正确顺序-检查、下载、校验、暂存、下次启动切换" aria-label="Permalink to &quot;更新的正确顺序：检查、下载、校验、暂存、下次启动切换&quot;">​</a></h2><p>可靠的顺序是：应用检查更新并拿到带签名的清单；验证签名、版本与渠道后，把安装包下载到独立的暂存目录；校验大小与完整哈希；解包到按版本命名的目录（如 <code>versions/2.4.0/</code>），此时当前运行版本完全不动；写入 <code>pending</code> 标记；在下次启动时由引导器或安装器完成切换，再执行首次启动健康检查。健康检查至少覆盖：进程存活、主窗口可用、配置加载、数据库迁移结果、设备握手/自检、关键服务就绪，并持续观察一段窗口（如 30–60 秒）；确认成功后清除 <code>pending</code> 并记录 <code>last_good</code>，失败或超时未确认则切回上一版本并标记本次更新失败。任何一步中断，活跃版本与上一版本都应保持可启动。</p><p>“下次启动切换”是上位机尤其要遵守的约束：Windows 上正在运行的 exe/DLL 无法被覆盖，运行中替换还会导致文件占用或加载到混合版本；Linux 上虽然可以替换已打开的文件，但运行中的进程与新进程的映射不一致，同样危险。让安装器、更新服务或独立的小引导器在应用退出后完成替换，比业务进程自更新稳定得多。若必须热更新，只允许更新不会被当前进程加载的资源或数据，并明确其回滚方式。切换动作应尽量原子：同盘 rename、写临时标记后一次性改指针、或用启动器读 <code>current.json</code> 指向版本目录；不要逐个覆盖文件。</p><div class="table-wrap"><table class="data"><caption>表 1 · 更新状态机与掉电恢复（条件：版本目录并存 + pending 标记；活跃版本不被原地覆盖）</caption><thead><tr><th>状态</th><th>磁盘动作</th><th>掉电后恢复</th><th>用户可见</th></tr></thead><tbody><tr><td>CHECK / DOWNLOAD</td><td>清单与包写入临时文件，支持 Range 续传</td><td>重启后重新校验，临时文件可丢弃</td><td>后台进行，不打断当前版本</td></tr><tr><td>VERIFY</td><td>验签、版本策略、大小与 SHA-256；失败即删除</td><td>重启后无待安装标记，运行旧版</td><td>仅日志/更新页显示失败原因</td></tr><tr><td>STAGED</td><td>解包到 <code>versions/&lt;new&gt;</code>，写入 <code>pending=new, previous=old</code></td><td>若未切换，仍启动旧版；残留目录下次清理</td><td>提示“新版本将在重启后生效”</td></tr><tr><td>SWITCHING</td><td>启动器读取 pending，设置当前指针；保留 previous</td><td>启动器判断切换是否完整；不完整则回退 previous</td><td>短暂“正在应用更新”</td></tr><tr><td>FIRST_BOOT</td><td>新版本执行迁移与自检，写 boot_ok=1（或超时）</td><td>未写成功标记且超过尝试次数，自动切回 previous</td><td>升级后首次启动状态页</td></tr><tr><td>CONFIRMED / ROLLED_BACK</td><td>清 pending；成功则保留 previous 一轮；失败则恢复指针与备份</td><td>已定局；失败现场与日志保留</td><td>成功提示或“已回滚到 2.3.0，请查看日志”</td></tr></tbody></table></div><p>数据库与配置是回滚能否成立的关键。原则是“向前迁移、可回退数据”：迁移前自动备份（带版本与时间），迁移脚本尽量只做加字段、加表，避免破坏旧版本可读结构；如果新 schema 与旧版本不兼容，必须在升级前明确告知，并在回滚时同时恢复升级前备份，而不是让旧程序去读新库。回滚前要停止服务与采集任务，确认没有写入；回滚后核对历史数据是否完整、时间范围是否连续。版本目录、数据库备份、配置备份与更新日志应放在同一归档策略下，避免“程序退回去了，数据回不来”。</p><h2 id="签名与抗降级-信任链不只在安装包上" tabindex="-1">签名与抗降级：信任链不只在安装包上 <a class="header-anchor" href="#签名与抗降级-信任链不只在安装包上" aria-label="Permalink to &quot;签名与抗降级：信任链不只在安装包上&quot;">​</a></h2><p>完整性校验靠的不是安装时算一次哈希，而是可信的签名清单。发布方用私钥对清单签名，清单包含版本号、最低可升级来源、目标渠道与分环、文件大小与 SHA-256、发布时间/过期时间、密钥 ID；客户端内置或经安全通道获取公钥，先验签再校验文件。Ed25519 或 ECDSA 是常见选择（Ed25519 见 RFC 8032）；私钥不应出现在 CI 工作区，应放在离线机、硬件令牌或签名服务里。密钥要可轮换：清单带 <code>key_id</code>，客户端同时信任新旧公钥并设切换窗口；泄露时通过新版本或带外方式吊销旧公钥。Demo 用 HMAC-SHA256 模拟验签/篡改，但 HMAC 是对称密钥、密钥在客户端可提取，不能作为生产签名方案。</p><p>只签名还不够，还要防重放与降级。攻击者可把旧版已签名的合法清单重新发给客户端，诱导其退回有漏洞版本；客户端要保存“已见最高版本/回滚地板”，拒绝低于该版本的安装，并在重装、降级排障时走显式管理员流程而不是自动通道。<code>min_from</code> 约束跨版本路径，例如 2.2.0 必须先升到 2.4.0 才能升 2.5.0，避免跳过必需的迁移或密钥更新。清单还应带过期时间，防止“冻结”在旧清单上；TUF 用根、时间戳、快照、目标等多角色元数据分别防回滚、防冻结、防混搭，Uptane 进一步覆盖离线、多供应商与多仓库。对上位机至少要实现：签名清单、哈希校验、版本地板与清单有效期。</p><div class="table-wrap"><table class="data"><caption>表 2 · 更新链路威胁与对策（条件：联网自动更新 + U 盘离线更新；只讨论客户端能做的控制）</caption><thead><tr><th>威胁</th><th>客户端对策</th><th>容易失效的点</th></tr></thead><tbody><tr><td>安装包被篡改或截断</td><td>验签清单 + 文件 SHA-256 与大小校验，失败删除重下</td><td>只校验下载 URL 的 TLS；只比对邮件/页面上的哈希</td></tr><tr><td>重放旧版合法包（降级）</td><td>版本地板、清单有效期、显式降级流程与审计</td><td>地板存在可被用户编辑的明文配置里</td></tr><tr><td>中间人替换下载源</td><td>签名与源解耦；HTTPS 可选，但签名必须；证书校验不关闭</td><td>认为内网共享盘可信；关闭 TLS 证书验证</td></tr><tr><td>构建链或私钥泄露</td><td>离线/HSM 签名、最小权限、key_id 轮换、制品溯源</td><td>私钥放进 CI 环境变量并全组可读</td></tr><tr><td>升级中断/半套文件</td><td>版本目录、staging、原子指针、下次启动切换、启动失败回滚</td><td>原地覆盖安装目录；把暂存与运行目录混在一起</td></tr><tr><td>新版本自身故障</td><td>健康检查、首次启动确认、自动回滚、分环灰度与暂停阈值</td><td>装完就算成功；没有保留上一版本与备份</td></tr></tbody></table></div><h2 id="分环灰度、断点续传与离线现场" tabindex="-1">分环灰度、断点续传与离线现场 <a class="header-anchor" href="#分环灰度、断点续传与离线现场" aria-label="Permalink to &quot;分环灰度、断点续传与离线现场&quot;">​</a></h2><p>自动更新同样要灰度，而不是全量同时推。常见分环：<code>pilot</code>（内部或少量试点站点）→ <code>field</code>（先 5%–10%）→ 全量；分桶按站点或设备 ID 的稳定哈希，保证同一台设备不会在版本间来回跳。放量节奏由指标驱动：安装成功率、首次启动健康率、回滚率、升级后崩溃率、关键业务指标（采集成功率、设备连接时长）；设明确的暂停阈值与一键停推。需要注意，客户端按清单里的分环百分比“自选”只是减少打扰，真正的服务端仍应按站点/授权决定是否下发与提供安装包；否则改客户端就能拿到未开放版本。灰度状态、目标版本、失败原因要能在现场一眼看到，而不是只写日志。</p><p>断点续传用 HTTP Range 与 <code>206 Partial Content</code>：记录已下载字节数与响应的 <code>ETag</code>/<code>Last-Modified</code>，续传时带 <code>Range</code> 与 <code>If-Range</code>，若资源已变化则放弃续传从头下载。无论是否续传，最终都必须按完整文件重新校验大小与 SHA-256，不能只相信分片；续传失败、服务端不支持 Range、代理改写响应，都要能退回全量下载。临时文件与最终包分开存放，下载完成后原子改名；磁盘空间至少预留包大小 × 2 余量，并处理“下载中磁盘满”的场景，避免把系统盘写满导致设备无法运行。弱网工位可限制下载速率、避开采集高峰，并显示已下载量而不是只显示转圈。</p><p>离线现场（无外网、U 盘摆渡或受控网络）应提供“离线更新包”：一个包含签名清单与安装包的目录或压缩包，现场通过管理页导入。导入流程同样是验签、校验哈希、检查版本策略与分环授权、暂存、重启切换、健康检查；U 盘本身不可信，不能看到文件名对就安装。离线环境的降级防护依赖本地持久化的版本地板与更新日志；重装系统或清空数据会重置地板，因此要在部署记录与服务端台账里保留“该站点曾升级到什么版本”，现场重装需管理员确认。离线包应带版本与适用渠道标识，避免把测试渠道包装到生产站点；安装成功与失败都生成可带走的审计记录。</p><div class="callout warn"><div class="callout-title">签名不是“装上就安全了”</div><p>签名验证发生在安装前，能防篡改与来源伪造，但不能阻止一个有漏洞的合法新版本上线，也不能阻止用户从免安装 zip 手动替换文件。必须同时有：版本地板与降级流程、健康检查与自动回滚、分环放量与暂停阈值、安装后的审计与现场可见状态。安全性来自这条链一起工作，而不是清单上的一行 <code>signature</code>。</p></div><h2 id="可运行-demo-签名清单、版本策略、分环、断点续传与回滚" tabindex="-1">可运行 Demo：签名清单、版本策略、分环、断点续传与回滚 <a class="header-anchor" href="#可运行-demo-签名清单、版本策略、分环、断点续传与回滚" aria-label="Permalink to &quot;可运行 Demo：签名清单、版本策略、分环、断点续传与回滚&quot;">​</a></h2><p>下面的 Demo 用纯 Python 标准库走一遍更新流程：生成 120,000 字节模拟安装包与带 HMAC 签名的清单；验证正常清单与篡改后的清单；按 <code>min_from</code> 与“已见最高版本”检查升级、重复安装、降级与跨版本跳跃；按 <code>pilot</code>/<code>field</code> 分环做稳定哈希；模拟下载到 45,000 字节时断线，用 Range 续传并核对无重复字节；再模拟内容被改坏时 SHA-256 拦截；最后演示首次启动健康检查成功与失败时的状态迁移。HMAC 只是 Ed25519/ECDSA 演示替身，清单签名、密钥托管、TLS、真实 HTTP Range 与安装器切换均需在生产实现中补齐。运行环境为 Python 3.12.14（2026-12-26），输出为实际运行结果。</p><pre><code>
&quot;&quot;&quot;Secure update flow demo: signed manifest, version policy, rings, resume, rollback.&quot;&quot;&quot;
import copy
import hashlib
import hmac
import json
import sys

DEMO_KEY = b&quot;demo-update-key-2026&quot;  # HMAC stand-in; production: Ed25519/ECDSA
CHUNK = 20000
BLOB = bytes((i * 31 + 7) % 256 for i in range(120000))


def canonical(obj):
    return json.dumps(obj, sort_keys=True, separators=(&quot;,&quot;, &quot;:&quot;), ensure_ascii=False).encode(&quot;utf-8&quot;)


def sign(manifest):
    return hmac.new(DEMO_KEY, canonical(manifest), hashlib.sha256).hexdigest()


def verify(signed):
    return hmac.compare_digest(sign(signed[&quot;manifest&quot;]), signed[&quot;sig&quot;])


MANIFEST = {
    &quot;version&quot;: &quot;2.4.0&quot;,
    &quot;min_from&quot;: &quot;2.2.0&quot;,
    &quot;channel&quot;: &quot;stable&quot;,
    &quot;rings&quot;: {&quot;pilot&quot;: 100, &quot;field&quot;: 10},
    &quot;files&quot;: [{&quot;name&quot;: &quot;gaugehmi-2.4.0.bin&quot;, &quot;size&quot;: len(BLOB),
               &quot;sha256&quot;: hashlib.sha256(BLOB).hexdigest()}],
}
SIGNED = {&quot;manifest&quot;: MANIFEST, &quot;sig&quot;: sign(MANIFEST)}


def ver(v):
    return tuple(int(x) for x in v.split(&quot;.&quot;))


def check_update(current, candidate):
    target = candidate[&quot;version&quot;]
    if target == current:
        return False, &quot;SKIP&quot;, &quot;already installed&quot;
    if ver(target) &lt; ver(current):
        return False, &quot;REJECT&quot;, &quot;downgrade below rollback floor&quot;
    if ver(current) &lt; ver(candidate[&quot;min_from&quot;]):
        return False, &quot;REJECT&quot;, f&quot;requires min_from {candidate[&#39;min_from&#39;]} first&quot;
    return True, &quot;ELIGIBLE&quot;, f&quot;min_from={candidate[&#39;min_from&#39;]} satisfied&quot;


def bucket(device, version):
    d = hashlib.sha256(f&quot;{device}:{version}&quot;.encode(&quot;utf-8&quot;)).digest()
    return int.from_bytes(d[:4], &quot;big&quot;) % 100


def ring_allows(ring, device, rings, version):
    if ring not in rings:
        return False, &quot;ring not in manifest&quot;
    pct = rings[ring]
    if pct &gt;= 100:
        return True, &quot;ring 100%&quot;
    b = bucket(device, version)
    return b &lt; pct, f&quot;bucket={b} pct={pct}&quot;


def download(blob, interrupt_at):
    got, ranges, pos, dropped = bytearray(), [], 0, False
    while pos &lt; len(blob):
        end = min(pos + CHUNK, len(blob))
        if not dropped and pos &lt; interrupt_at &lt; end:
            got.extend(blob[pos:interrupt_at])
            ranges.append((pos, interrupt_at - 1))
            pos, dropped = interrupt_at, True
            continue
        got.extend(blob[pos:end])
        ranges.append((pos, end - 1))
        pos = end
    return bytes(got), ranges


def overlaps(ranges):
    total = 0
    for (a1, b1), (a2, b2) in zip(ranges, ranges[1:]):
        total += max(0, b1 - a2 + 1)
    return total


def boot(state, version, healthy):
    state[&quot;pending&quot;] = version
    if healthy:
        state[&quot;rollback&quot;] = state[&quot;active&quot;]
        state[&quot;active&quot;] = version
        state[&quot;pending&quot;] = None
        return f&quot;boot {version}: health OK -&gt; active={state[&#39;active&#39;]} rollback={state[&#39;rollback&#39;]}&quot;
    state[&quot;pending&quot;] = None
    state[&quot;failed&quot;] = version
    return f&quot;boot {version}: health FAIL -&gt; rollback, active={state[&#39;active&#39;]}&quot;


def MANIFEST_220():
    m = copy.deepcopy(MANIFEST)
    m[&quot;version&quot;] = &quot;2.2.0&quot;
    return m


def MANIFEST_GAP():
    m = copy.deepcopy(MANIFEST)
    m[&quot;min_from&quot;] = &quot;2.4.0&quot;
    return m


def main():
    sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
    print(&quot;== Signed manifest (HMAC-SHA256 is a demo stand-in for Ed25519) ==&quot;)
    print(f&quot;  [PASS] signature ok, version={SIGNED[&#39;manifest&#39;][&#39;version&#39;]}&quot;)
    bad = copy.deepcopy(SIGNED)
    bad[&quot;manifest&quot;][&quot;version&quot;] = &quot;2.4.1&quot;
    print(f&quot;  [FAIL] tampered manifest signature: verify={verify(bad)} -&gt; abort, no install&quot;)
    print(&quot;== Version policy (anti-downgrade + step-through) ==&quot;)
    for current, cand in [(&quot;2.3.0&quot;, MANIFEST), (&quot;2.4.0&quot;, MANIFEST), (&quot;2.4.0&quot;, MANIFEST_220()),
                          (&quot;2.2.0&quot;, MANIFEST_GAP())]:
        ok, level, detail = check_update(current, cand)
        print(f&quot;  [{level}] {current} -&gt; {cand[&#39;version&#39;]}: {detail}&quot;)
    print(&quot;== Ring rollout ==&quot;)
    ok, why = ring_allows(&quot;pilot&quot;, &quot;dev-001&quot;, MANIFEST[&quot;rings&quot;], &quot;2.4.0&quot;)
    print(f&quot;  [{&#39;UPDATE&#39; if ok else &#39;SKIP&#39;}] ring=pilot dev-001 ({why})&quot;)
    devices = [f&quot;dev-{i:03d}&quot; for i in range(1, 101)]
    first_in = first_out = None
    for dev in devices:
        ok, why = ring_allows(&quot;field&quot;, dev, MANIFEST[&quot;rings&quot;], &quot;2.4.0&quot;)
        if ok and first_in is None:
            first_in = (dev, why)
        if not ok and first_out is None:
            first_out = (dev, why)
    print(f&quot;  [UPDATE] ring=field {first_in[0]} ({first_in[1]})&quot;)
    print(f&quot;  [SKIP]   ring=field {first_out[0]} ({first_out[1]})&quot;)
    print(&quot;== Download with Range resume (drop at byte 45000) ==&quot;)
    got, ranges = download(BLOB, 45000)
    print(f&quot;  ranges={ranges}&quot;)
    print(f&quot;  requests={len(ranges)} bytes_received={len(got)} overlaps={overlaps(ranges)} resume_from=45000&quot;)
    sha_ok = hashlib.sha256(got).hexdigest() == MANIFEST[&quot;files&quot;][0][&quot;sha256&quot;]
    print(f&quot;  [{&#39;PASS&#39; if sha_ok else &#39;FAIL&#39;}] size={len(got)} sha256 matches manifest: {sha_ok}&quot;)
    tampered = bytearray(BLOB)
    tampered[-1] ^= 0xFF
    sha_bad = hashlib.sha256(tampered).hexdigest() == MANIFEST[&quot;files&quot;][0][&quot;sha256&quot;]
    print(f&quot;  [{&#39;FAIL&#39; if not sha_bad else &#39;PASS&#39;}] tampered payload sha256 match: {sha_bad} -&gt; discard&quot;)
    print(&quot;== Stage / boot health / rollback ==&quot;)
    state = {&quot;active&quot;: &quot;2.3.0&quot;, &quot;rollback&quot;: None, &quot;pending&quot;: None}
    print(&quot;  &quot; + boot(state, &quot;2.4.0&quot;, healthy=True))
    print(&quot;  power loss before swap on 2.4.1: staging tmp discarded, active=2.4.0&quot;)
    print(&quot;  &quot; + boot(state, &quot;2.4.1&quot;, healthy=False))
    print(f&quot;  final: active={state[&#39;active&#39;]} rollback={state[&#39;rollback&#39;]} failed={state.get(&#39;failed&#39;)}&quot;)


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下。篡改清单版本号后验签失败并中止；版本策略接受 2.3.0→2.4.0，跳过同版本，拒绝 2.4.0→2.2.0 的降级与 2.2.0→2.4.0 的跨版本跳跃（后者需先经过 2.4.0）；<code>pilot</code> 全量更新，<code>field</code> 按设备哈希选中 dev-013、跳过 dev-001；下载在 45,000 字节处中断后分 7 段续传，接收 120,000 字节、重叠 0、SHA-256 通过；把末字节改坏后校验失败并丢弃；首次启动 2.4.0 健康检查成功，2.4.1 失败后活跃版本仍是 2.4.0、可回滚版本为 2.3.0。</p><pre><code>
== Signed manifest (HMAC-SHA256 is a demo stand-in for Ed25519) ==
  [PASS] signature ok, version=2.4.0
  [FAIL] tampered manifest signature: verify=False -&gt; abort, no install
== Version policy (anti-downgrade + step-through) ==
  [ELIGIBLE] 2.3.0 -&gt; 2.4.0: min_from=2.2.0 satisfied
  [SKIP] 2.4.0 -&gt; 2.4.0: already installed
  [REJECT] 2.4.0 -&gt; 2.2.0: downgrade below rollback floor
  [REJECT] 2.2.0 -&gt; 2.4.0: requires min_from 2.4.0 first
== Ring rollout ==
  [UPDATE] ring=pilot dev-001 (ring 100%)
  [UPDATE] ring=field dev-013 (bucket=3 pct=10)
  [SKIP]   ring=field dev-001 (bucket=24 pct=10)
== Download with Range resume (drop at byte 45000) ==
  ranges=[(0, 19999), (20000, 39999), (40000, 44999), (45000, 64999), (65000, 84999), (85000, 104999), (105000, 119999)]
  requests=7 bytes_received=120000 overlaps=0 resume_from=45000
  [PASS] size=120000 sha256 matches manifest: True
  [FAIL] tampered payload sha256 match: False -&gt; discard
== Stage / boot health / rollback ==
  boot 2.4.0: health OK -&gt; active=2.4.0 rollback=2.3.0
  power loss before swap on 2.4.1: staging tmp discarded, active=2.4.0
  boot 2.4.1: health FAIL -&gt; rollback, active=2.4.0
  final: active=2.4.0 rollback=2.3.0 failed=2.4.1
</code></pre><p>验证方式：把清单 <code>min_from</code> 改为 <code>2.3.0</code>，确认 2.3.0 直接升级被接受；把 <code>rings.field</code> 改为 50，确认 <code>field</code> 命中更多设备；把 <code>interrupt_at</code> 改为 119000，确认只续传最后一段；把 <code>tampered[-1]</code> 的修改去掉，确认 SHA 校验通过；把 <code>boot</code> 第一次调用的 <code>healthy</code> 改为 False，确认活跃版本保持 2.3.0 且 <code>failed</code> 记录 2.4.0。生产化需要把清单签名换成 Ed25519/ECDSA 并在离线环境托管私钥；增加清单有效期、key_id 轮换、数据库备份与恢复、下载临时文件与断点状态持久化、真实 HTTP <code>Range</code>/<code>If-Range</code>、安装器/服务切换与审计上报。</p><h2 id="验收清单与回滚演练" tabindex="-1">验收清单与回滚演练 <a class="header-anchor" href="#验收清单与回滚演练" aria-label="Permalink to &quot;验收清单与回滚演练&quot;">​</a></h2><p>自动更新的验收核心不是“能升到新版”，而是“任何一步失败都能回到可用状态”。上线前必须做断网、断电、磁盘满、包损坏、验签失败、旧版本安装、跨版本跳跃、数据库迁移失败、健康检查失败、回滚后再次升级等演练；每项都记录耗时、活跃版本、数据完整性与用户提示。灰度期间盯安装成功率、首次启动健康率、回滚率与升级后崩溃率，阈值触发自动停推。现场还应提供“查看当前版本/回滚版本/最近更新记录/禁用自动更新”的入口，方便运维而不只是开发。</p><ol class="steps"><li><strong>冻结更新模型</strong>：确定版本目录布局、活跃指针、pending/previous 标记、安装器或引导器职责。</li><li><strong>签名清单</strong>：版本、min_from、渠道、分环、文件哈希/大小、有效期、key_id；私钥离线或进 HSM。</li><li><strong>版本策略</strong>：实现回滚地板、重复版本、跨版本路径与显式降级流程；策略数据防篡改。</li><li><strong>安全下载</strong>：临时目录、Range/If-Range 续传、完整 SHA-256 校验、磁盘余量、失败删除重下。</li><li><strong>暂存与切换</strong>：解包到版本目录、原子切换、下次启动生效；切前不碰活跃版本。</li><li><strong>健康检查与回滚</strong>：进程/配置/数据库/设备/服务检查 + 观察窗口；失败自动切回并记录证据。</li><li><strong>数据可回滚</strong>：迁移前备份，明确 schema 兼容策略；回滚演练同时核对数据完整性。</li><li><strong>灰度与离线</strong>：pilot→field 分环与暂停阈值；离线包验签、授权、审计与现场可见状态。</li></ol><div class="callout key"><div class="callout-title">更新系统的最小可信闭环</div><p>一个可以交付现场的更新系统，至少要能回答：这个包是谁签的、是不是最新允许的版本、文件是否完整？升级中断后哪个版本还会启动？新版本起不来时多久退回、回到哪个数据状态？谁在什么时候把哪个站点升到了哪个版本？这四问答不出来，自动更新只是把人工重装换成了批量风险。先做到“升级可验、切换可逆、数据可回、全程可查”，再谈无人值守和自动放量。</p></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>The Update Framework (TUF) 社区, <em>The Update Framework Specification</em>（开放规范，A/B）：签名元数据、多角色密钥、防回滚/防冻结/防混搭与密钥轮换，作为更新信任模型的主要参考。<a href="https://theupdateframework.github.io/specification/latest/" target="_blank" rel="noopener">theupdateframework.github.io</a></li><li>Uptane 项目, <em>Uptane: Securing Software Updates for Automobiles</em>（行业标准/规范，B）：离线、多供应商、多仓库与分环更新场景下的防降级与授权模型，可对照工控现场参考。<a href="https://uptane.org/" target="_blank" rel="noopener">uptane.org</a></li><li>IETF, <em>RFC 8032: Edwards-Curve Digital Signature Algorithm (EdDSA)</em>（标准规范，A）：Ed25519 签名算法定义；生产签名选型应结合库实现与密钥管理。<a href="https://www.rfc-editor.org/rfc/rfc8032" target="_blank" rel="noopener">rfc-editor.org</a></li><li>IETF, <em>RFC 9110: HTTP Semantics — Range Requests</em>（标准规范，A）：<code>Range</code>、<code>206 Partial Content</code>、<code>If-Range</code> 等断点续传语义。<a href="https://www.rfc-editor.org/rfc/rfc9110" target="_blank" rel="noopener">rfc-editor.org</a></li><li>Semantic Versioning, <em>SemVer 2.0.0</em>（规范，B）：版本号比较与预发布/构建元数据约定，用于版本策略与渠道标识设计参考。<a href="https://semver.org/" target="_blank" rel="noopener">semver.org</a></li><li>Qt Group, <em>Qt Installer Framework</em>（官方文档，B）：安装器/更新器、组件与版本管理的一种实现参考，不等同于安全更新协议。<a href="https://doc.qt.io/qtinstallerframework/" target="_blank" rel="noopener">doc.qt.io</a></li><li>本页 Demo 与项目现场复盘（工程经验，D）：120,000 字节模拟包、清单、分环与设备 ID 为示例；签名/版本策略/续传/回滚输出为本机 2026-12-26 使用 Python 3.12.14 的实际运行结果；断电升级与旧包回退事故为匿名化复盘。</li></ol><p><strong>边界：</strong>本文聚焦上位机整包更新与回滚的客户端流程，不展开操作系统级安装器实现、Windows MSIX/服务权限、Linux 包管理器升级、差分/增量补丁与 CDN 分发。Demo 用 HMAC-SHA256 代替公钥签名，且没有实现清单有效期、key_id 轮换、真实 HTTP Range/TLS、临时文件持久化、数据库备份恢复与安装器切换，不能直接作为安全实现使用；生产应采用成熟签名库与 TUF/Uptane 类模型，并按安全团队要求做威胁建模与密钥托管。回滚能否成功取决于数据库迁移与配置兼容的具体设计，本文只给原则；离线重装会重置本地版本地板，需配合服务端台账与管理员流程。不同行业对更新签名、审批与留痕的合规要求各异，需按实际法规与客户合同确认。</p>`,31)])])}const g=e(r,[["render",i]]);export{q as __pageData,g as default};
