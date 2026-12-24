import{_ as e,o,c as d,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"安装器、签名与自动更新：Windows 交付链路","description":"从安装包、Authenticode 签名与时间戳、发布清单到灰度更新与证书轮换，把 Windows 上位机的交付链做成可验证、可回退、可审计的流程，并给出更新准入判定 Demo 与一次证书轮换事故的复盘。","frontmatter":{"title":"安装器、签名与自动更新：Windows 交付链路","description":"从安装包、Authenticode 签名与时间戳、发布清单到灰度更新与证书轮换，把 Windows 上位机的交付链做成可验证、可回退、可审计的流程，并给出更新准入判定 Demo 与一次证书轮换事故的复盘。","outline":[2,3]},"headers":[],"relativePath":"host/05-engineering/qt-installer-update.md","filePath":"host/05-engineering/qt-installer-update.md","lastUpdated":1798101588000}'),a={name:"host/05-engineering/qt-installer-update.md"};function i(r,t,c,s,l,h){return o(),d("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">上位机 · 05 工程化、测试与交付</div><h1>安装器、签名与自动更新：Windows 交付链路</h1><p class="doc-lead">上位机交付最容易被拆成三个互不相干的动作：安装器能装、签名能过、更新能下。真正的交付链却是一条可验证的委托链：构建产物由谁打包、安装包由谁签名、客户端凭什么相信这份发布清单、失败后怎样退回上一版。本文从一次证书轮换导致 1,200 台客户端全部拒绝更新的现场讲起，按安装身份、代码签名、更新准入、灰度与回滚五段拆开，并给出可运行的更新准入 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-ENG-UPD</span><span class="chip">维度：05 · 交付与发布工程</span><span class="chip tone-brand">基线：Windows 10/11 x64 · Qt 6.5 LTS 上位机</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-一次证书轮换让-1-200-台客户端停在旧版本" tabindex="-1">工程现场：一次证书轮换让 1,200 台客户端停在旧版本 <a class="header-anchor" href="#工程现场-一次证书轮换让-1-200-台客户端停在旧版本" aria-label="Permalink to &quot;工程现场：一次证书轮换让 1,200 台客户端停在旧版本&quot;">​</a></h2><p>2026 年 3 月，一家做在线检测设备的企业给上位机发布 2.4.1。发布经理按流程签名、打安装包、上传更新服务器，持续集成（CI）全绿，签名验证工具也显示 <code>Valid</code>。推送开始后，客服电话在两小时内集中响起：客户端日志里只有一行 <code>signer_not_allowed</code>，更新界面显示“当前已是最新版本”，但版本号明明还是 2.3.8。受影响的是约 1,200 台已经装了 2.3.8 的现场机器，服务器通道、灰度比例、下载哈希都没有问题。</p><p>根因在 2024 年写下的一行“安全加固”：更新器把发布证书的指纹写死在程序里，只要签名证书的 SHA-1 指纹不等于这个常量就拒绝。2026 年证书到期续签，新证书指纹变了，安装包本身签名完全有效，却被老版本更新器全部拒绝。更麻烦的是，要修改这个指纹必须先更新客户端，而客户端更新又要求指纹匹配，形成了一个闭环。最后是 37 个站点逐台人工重装，交付团队花了三周才把现场拉回可控状态。</p><p>这次事故不是“签名没用”，而是交付链缺少一处接口设计：签名验证证明的是“这个包由某张证书对应的私钥签过”，更新器还要回答“我是否允许这张证书签我的更新”“证书轮换时新旧两张证书如何交接”“发布清单由谁签名”。把安装器、证书和更新器各自为政地维护，就会在某个时间点同时失效。本文按发布物从构建到现场的顺序展开，每一段都给出可以落进发布脚本和更新器代码的约束。</p><h2 id="直觉模型-交付链是四次-谁证明什么" tabindex="-1">直觉模型：交付链是四次“谁证明什么” <a class="header-anchor" href="#直觉模型-交付链是四次-谁证明什么" aria-label="Permalink to &quot;直觉模型：交付链是四次“谁证明什么”&quot;">​</a></h2><p>把一次 Windows 自动更新想成一次委托：发布者委托构建系统产出二进制，委托签名者证明来源和完整性，再由客户端在用户机器上决定要不要执行。链条上有五个独立证据：构建记录回答“由哪个提交、哪条流水线产出”；安装包 SHA-256 回答“下载到的字节是否与发布时一致”；Authenticode 签名回答“这个 PE（Portable Executable）或安装包是否由该发布者签发、签名后有没有被改”；时间戳回答“签名发生在证书有效期内，而不是证书过期后补签”；更新清单回答“这台机器现在是否有资格安装这个版本”。</p><p>这五个证据不能互相替代。用文件哈希校验下载完整性，防不了攻击者同时篡改清单和文件；用 Authenticode 证明发布者，防不了把旧版本重放给已经升级的机器；用清单里的 <code>min_host</code> 挡住跨代升级，防不了有人拿一张任意有效证书签一个恶意包。工程上常见的错误是把某一种检查当成万能门禁：只在安装器上签名、只在下载后比 SHA-256、只校验签名是否 <code>Valid</code> 而不看发布者是谁，都会留下可以被绕过的缝。</p><div class="table-wrap"><table class="data"><caption>表 1 · Windows 交付链的五类证据（条件：Windows 10/11 x64，安装包与更新清单均通过 HTTPS 分发，客户端具备本机签名验证能力）</caption><thead><tr><th>证据</th><th>产物或位置</th><th>回答的问题</th><th>验证方式</th><th>它不证明什么</th></tr></thead><tbody><tr><td>构建溯源</td><td>CI 构建记录、提交号、构建号</td><td>这份二进制由哪个源和流水线产出</td><td>构建日志归档、构建号写入版本资源与关于页</td><td>二进制本身是否正确、是否被二次打包</td></tr><tr><td>内容哈希</td><td>发布清单的 <code>sha256</code></td><td>下载的字节是否完整、是否被替换</td><td>下载完成后本地重算并比对</td><td>清单本身是否可信；是否由正确发布者发布</td></tr><tr><td>Authenticode 签名</td><td>exe、DLL、安装包的签名块</td><td>签名之后文件是否被改、由谁签发</td><td><code>signtool verify</code>、<code>Get-AuthenticodeSignature</code></td><td>构建过程是否干净；发布者是否可信；是否是该客户端允许的证书</td></tr><tr><td>时间戳</td><td>签名中的 RFC 3161 时间戳</td><td>签名是否发生在证书有效期内</td><td>验证时间戳令牌与签名证书链</td><td>签名后文件是否再次被替换</td></tr><tr><td>发布清单</td><td>更新服务器下发的 JSON（JavaScript Object Notation）与清单签名</td><td>目标版本、通道、灰度比例、允许的签名者</td><td>用更新公钥验签后按字段判定</td><td>包本身是否安全、程序运行是否正常</td></tr></tbody></table></div><h2 id="安装器-先定义升级身份-再选工具" tabindex="-1">安装器：先定义升级身份，再选工具 <a class="header-anchor" href="#安装器-先定义升级身份-再选工具" aria-label="Permalink to &quot;安装器：先定义升级身份，再选工具&quot;">​</a></h2><p>安装器与自动更新器应该分开看。安装器负责把文件放进目标目录、注册快捷方式与服务、迁移配置、处理正在运行的进程；更新器负责“发现、授权、下载、验证、暂存、触发安装、健康检查与回退”。把灰度决策写进安装器，或者让更新器直接执行一个来路不明的 exe，都会让权限和审计边界变得模糊。安装器只做确定性动作：给定一个已经验证过的包，静默安装、返回可解释的退出码、保留上一版卸载信息。</p><p>工具选型之前先定义升级身份。Windows Installer 用 <code>UpgradeCode</code> 标识产品族、<code>ProductCode</code> 标识一次产品安装、<code>Version</code> 决定升级关系；覆盖安装时必须保证同一产品族身份稳定，重大升级的 <code>ProductCode</code> 按 WiX 的 MajorUpgrade 规则更新。Inno Setup 靠固定的 <code>AppId</code> 让新版本找到旧版本并覆盖同一目录。Qt Installer Framework 用包标识与版本元数据管理安装与维护。无论哪种，客户端都要能从安装结果里读到“当前安装的版本号、安装位置、安装模式（按用户或按机器）”，否则更新器无法判断该覆盖谁。</p><p>静默安装和退出码必须实测，而不是照抄博客。MSI（Windows Installer 包）的静默参数是 <code>/qn</code>，常见成功返回值为 0、3010（成功但需要重启）和 1641（成功并已发起重启）；Inno Setup 与自定义安装器的退出码含义不同，要用自己打包出来的安装器逐项验证。更新器应把“成功”“成功但需重启”“需要用户处理”“失败”映射成四个显式状态，不能把 3010 当成失败，也不能把任何非零都当成“可重试”。同时，安装器应该关闭占用文件的旧进程并保留用户数据；只有被验证过的发布包才能获得这个权限。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常见安装形态与升级身份的对应关系（条件：单机或局域网内的 Windows 桌面上位机，安装目录不在用户可写路径；具体参数以所用安装器版本文档为准）</caption><thead><tr><th>形态</th><th>升级身份与适用条件</th><th>权限与数据位置</th><th>静默与回退要点</th></tr></thead><tbody><tr><td>MSI，按机器</td><td>稳定 <code>UpgradeCode</code>，换版本走 MajorUpgrade；适合有服务、驱动或全机共享配置的产品</td><td>安装需管理员；程序在 <code>Program Files</code>，数据在 <code>ProgramData</code> 或用户目录</td><td>支持事务回滚与卸载；用 <code>/qn</code> 并处理 3010/1641；旧包仍需保留以支持回退</td></tr><tr><td>Inno Setup，按机器</td><td>固定 <code>AppId</code>；适合中小团队、想要可控界面的场景</td><td>安装需管理员；目录与快捷方式由脚本决定</td><td>无 MSI 式事务回滚；关闭运行进程、失败清理与旧版卸载要自己测试</td></tr><tr><td>Inno Setup，按用户</td><td>同一 <code>AppId</code> 覆盖同用户目录；适合无管理员权限的办公环境</td><td>无需管理员；装在 <code>LocalAppData</code></td><td>多用户机器上版本可能不一致；不能安装机器级服务</td></tr><tr><td>MSIX 或商店分发</td><td>由包标识与版本号管理；适合受控的企业分发与沙箱化应用</td><td>安装行为由部署工具控制；文件与注册表虚拟化会改变旧代码假设</td><td>自动更新依赖部署通道；需验证驱动、服务与本地 COM（Component Object Model）组件是否兼容</td></tr></tbody></table></div><p>回退要作为一等能力设计，而不是事故后的手工操作。客户端至少保留上一版安装包、上一版清单和上一个可用配置快照；健康检查失败（例如启动后连续三次核心自检失败、主窗口 30 秒内未就绪、关键设备枚举失败）时，更新器可以用一份显式的“回滚清单”重新安装上一版。回滚清单同样要签名，但它的版本低于当前版本是合法的；因此防降级判定不能简单写成“目标版本必须大于当前版本”，而要区分正常升级与受控回滚，并把回滚原因写入审计日志。</p><h2 id="代码签名-authenticode、时间戳与允许清单" tabindex="-1">代码签名：Authenticode、时间戳与允许清单 <a class="header-anchor" href="#代码签名-authenticode、时间戳与允许清单" aria-label="Permalink to &quot;代码签名：Authenticode、时间戳与允许清单&quot;">​</a></h2><p>Windows 的 Authenticode 给 PE 文件、安装包等二进制附加签名，校验的是“签名覆盖的内容在签名后没有被修改”以及“签名证书链可被验证”。它不校验程序行为，也不判断发布者是否值得信任。签名值由发布者的代码签名证书私钥生成，证书通常由公共 CA 或企业内部 CA 签发；证书过期后，如果没有可信时间戳，签名就会失效。加上 RFC 3161（Internet X.509 PKI Time-Stamp Protocol）时间戳后，验证方可以证明签名发生在证书有效期内，因此在证书到期后仍能验证旧包，前提是时间戳令牌本身可信、证书链可验证。</p><p>正确的顺序是：先签 exe 和所有需要签名的自有 DLL，再构建安装包，最后签安装包。安装包一旦签名，就不能再修改内部文件，否则签名失效。签名参数要显式指定文件摘要算法与时间戳摘要算法，例如 <code>/fd SHA256</code>、<code>/td SHA256</code>，并把时间戳服务地址配置成可审计的参数。证书私钥不能放在构建机的明文变量里；CI 应使用受限的签名步骤或 HSM（Hardware Security Module，硬件安全模块），构建脚本里出现的口令必须来自密钥管理，日志要脱敏。发布前用系统验证策略再检查一次，并把输出归档。</p><pre><code>
# 参数示意；生产应使用 HSM/签名服务或证书存储，不要把口令写进脚本或日志
# 1) 签 exe、自有 DLL 与安装包；每个签名都要带 RFC 3161 时间戳
signtool sign /fd SHA256 /tr &quot;%TSA_URL%&quot; /td SHA256 /f &quot;%PFX_PATH%&quot; /p &quot;%PFX_PASS%&quot; build\\AcmeHost.exe
signtool sign /fd SHA256 /tr &quot;%TSA_URL%&quot; /td SHA256 /f &quot;%PFX_PATH%&quot; /p &quot;%PFX_PASS%&quot; dist\\AcmeHost-2.4.1-x64.exe

# 2) 用默认 Windows 验证策略复核；/v 打印证书链与时间戳
signtool verify /pa /v dist\\AcmeHost-2.4.1-x64.exe

# 3) 发布前在构建机/发布机上复核状态、发布者与时间戳
$sig = Get-AuthenticodeSignature -FilePath dist\\AcmeHost-2.4.1-x64.exe
$sig.Status
$sig.SignerCertificate.Subject
$sig.SignerCertificate.Thumbprint
$sig.TimeStamperCertificate.Subject
</code></pre><p>下面是在本机 Windows 11 x64 上对系统自带 <code>notepad.exe</code> 执行 <code>Get-AuthenticodeSignature</code> 并读取签名字段的真实输出（2026-12-24，节选）。注意截图中“发布者”和“时间戳者”是两项独立证据：前者回答由谁签名，后者回答签名何时发生。我们自己的包在发布前要得到同样的 <code>Status: Valid</code>，并额外核对指纹是否在允许清单中。</p><pre><code>
Status        : Valid
StatusMessage : 签名已通过验证。
Signer        : CN=Microsoft Windows, O=Microsoft Corporation, L=Redmond, S=Washington, C=US
Thumbprint    : 667BBA1E1F478221AA65DE4F75187A751B03A453
NotAfter      : 2027/8/6 1:49:20
TimeStamper   : CN=Microsoft Time-Stamp Service, OU=nShield TSS ESN:8603-05E0-D947, ...
</code></pre><p>“签名有效”只是第一层。更新器如果只判断 <code>Valid</code>，那么任何一张能通过系统信任链的证书签出来的包都会被接受，攻击者用自己购买的代码签名证书签一个同名安装包即可绕过。第二层要判断发布者身份：允许的证书指纹或公钥标识、有效期窗口，以及对应的发布者名称。这里的“允许清单”不应写死在 exe 里，而应放在由更新签名密钥签名的发布策略中；否则就会重演本文开头“改指纹需要先更新客户端”的死循环。</p><div class="table-wrap"><table class="data"><caption>表 3 · 客户端更新准入的校验项与失败处理（条件：USB/离线发布与在线更新共用同一套判定规则；清单与安装包均来自发布系统）</caption><thead><tr><th>校验项</th><th>回答的问题</th><th>典型绕过方式</th><th>失败时的客户端动作</th></tr></thead><tbody><tr><td>下载哈希</td><td>下载到的安装包与清单是否一致</td><td>同时替换清单与安装包（若清单未签名）</td><td>丢弃暂存包，保留旧版，重试一次后告警</td></tr><tr><td>Authenticode 状态</td><td>安装包是否被改过、证书链是否可验证</td><td>用任意有效证书重签恶意包</td><td>拒绝执行，不进入静默安装</td></tr><tr><td>发布者与允许清单</td><td>是否由本产品允许的发布证书签名</td><td>未更新清单导致合法新包被拒，或只校验 <code>Valid</code></td><td>记录 <code>signer_not_allowed</code>，等待运维处理</td></tr><tr><td>时间戳</td><td>签名是否发生在证书有效期内</td><td>证书过期后补签、缺少时间戳</td><td>与发布者确认；不要把无时间戳的新包直接放行</td></tr><tr><td>清单签名与版本规则</td><td>通道、最低宿主版本、灰度与防降级是否被批准</td><td>篡改清单把灰度改成 100%、把 <code>min_host</code> 改成 0</td><td>按当前版本策略判定；拒绝并上报异常清单</td></tr></tbody></table></div><p>证书轮换要提前设计三段式：新旧证书并行期、清单允许清单更新期、旧证书退出期。并行期内用两张证书对同一个安装包做双签，客户端允许清单同时包含两张证书；发布策略由独立的更新私钥签名，允许清单的更新不依赖客户端升级。退出旧证书前，先确保仍在支持窗口内的旧客户端已经接受过包含新证书的策略，并保留纯离线站点的桥接安装包。证书被吊销时，客户端可以在联网条件下检查吊销信息；离线现场则必须通过带外渠道确认，不能假装有一个永远在线、永远正确的吊销服务。</p><h2 id="更新准入-版本、通道、灰度与清单" tabindex="-1">更新准入：版本、通道、灰度与清单 <a class="header-anchor" href="#更新准入-版本、通道、灰度与清单" aria-label="Permalink to &quot;更新准入：版本、通道、灰度与清单&quot;">​</a></h2><p>更新清单要回答四个问题：目标版本是什么、哪些机器可以装、包在哪里以及如何证明它没被替换、失败后回退到哪一版。本文的清单采用 JSON，字段少而明确：<code>version</code> 用语义化版本号；<code>channel</code> 取 <code>stable</code>、<code>beta</code> 或 <code>internal</code>；<code>min_host</code> 表示能直接升级到该版本的最低宿主版本；<code>rollout_percent</code> 控制灰度；<code>sha256</code> 绑定安装包；<code>signer_thumbprint</code> 绑定允许的代码签名证书。清单本身还要由更新密钥签名，客户端先验清单，再验安装包。</p><pre><code>
{
  &quot;schema&quot;: 1,
  &quot;product&quot;: &quot;acme-host&quot;,
  &quot;version&quot;: &quot;2.4.1&quot;,
  &quot;channel&quot;: &quot;stable&quot;,
  &quot;min_host&quot;: &quot;2.3.0&quot;,
  &quot;rollout_percent&quot;: 5,
  &quot;signer_thumbprint&quot;: &quot;9F3C2A7D5E11C0B4A8D6F2E7C3B1A9D4E6F8C0B2&quot;,
  &quot;artifact&quot;: &quot;AcmeHost-2.4.1-x64.exe&quot;,
  &quot;sha256&quot;: &quot;70f6afa2bb97e0add01017014b050b82b2c2965bda52f8fe5ee8c3c143a91feb&quot;,
  &quot;published_at&quot;: &quot;2026-12-18T02:00:00Z&quot;
}
</code></pre><p>灰度桶不要用随机数，否则同一台机器每轮检查都可能换桶：今天被选中、明天又被撤回，现场日志无法解释。确定性做法是把稳定的机器标识与目标版本拼起来做 SHA-256，取前 8 字节转整数再对 100 取模；桶值小于灰度百分比的机器进入候选集。好处是可复现、可解释、可重试；代价是分布只是近似均匀，比例不是精确配额。如果业务要求“恰好前 5% 的机器”，就按机器标识排序后取固定数量，而不是调哈希。</p><p>客户端拿到一份清单后，判定顺序也是有讲究的：先看通道是否匹配，再看是否已经装过目标版本；然后用 <code>min_host</code> 判断是否必须先走中间版本，再验证哈希、签名者、灰度桶。判定结果必须落到可观测字段：<code>eligible</code>、<code>holdout</code>、<code>blocked_min_host</code>、<code>signer_not_allowed</code>、<code>artifact_hash_mismatch</code>、<code>up_to_date</code>、<code>channel_mismatch</code>。只打印“更新失败”会让现场完全无法区分“策略没放行”和“网络坏了”。</p><div class="table-wrap"><table class="data"><caption>表 4 · 更新准入的判定分支与客户端动作（条件：清单与安装包均由同一发布系统生成，机器标识在两次检查之间保持稳定）</caption><thead><tr><th>判定结果</th><th>触发条件</th><th>客户端动作</th><th>审计字段</th></tr></thead><tbody><tr><td><code>up_to_date</code></td><td>目标版本小于等于当前版本</td><td>无操作</td><td>当前版本、清单版本、检查时间</td></tr><tr><td><code>channel_mismatch</code></td><td>机器通道与清单通道不一致</td><td>忽略该清单，继续检查本通道</td><td>机器通道、清单通道</td></tr><tr><td><code>blocked_min_host</code></td><td>当前版本低于 <code>min_host</code></td><td>提示先升级到桥接版本</td><td>当前版本、<code>min_host</code>、建议中间版本</td></tr><tr><td><code>signer_not_allowed</code></td><td>签名证书不在当前发布的允许清单</td><td>不下载或丢弃已下载包，等待运维修正策略</td><td>证书主题、指纹、允许清单版本</td></tr><tr><td><code>artifact_hash_mismatch</code></td><td>安装包内容哈希与清单不一致</td><td>删除暂存包，最多重试一次，随后告警</td><td>期望哈希、实际哈希、下载 URL</td></tr><tr><td><code>holdout</code></td><td>灰度桶值大于等于灰度百分比</td><td>不打扰用户，下个周期再查</td><td>机器标识哈希、桶值、灰度百分比</td></tr><tr><td><code>eligible</code></td><td>以上条件全部通过</td><td>下载、验签、暂存、安装、健康检查</td><td>完整链路 ID、版本、哈希、时间戳</td></tr></tbody></table></div><p>真正执行一次更新时，状态机比“下载并运行”复杂得多：<code>checking → downloading → verifying → staged → applying → health_checking → committed</code>，失败分支包括 <code>holding</code>（暂不更新）、<code>rolling_back</code> 与 <code>failed</code>。每个状态都要写入本地状态文件与日志，进程重启后能从上次状态继续；下载支持断点续传时，恢复前要重新校验完整文件哈希。静默安装期间要给用户可见的提示与退出选项，但不能让用户在一个已经通过验证的包之外自由选择任意 exe。</p><h2 id="可运行-demo-更新准入判定器" tabindex="-1">可运行 Demo：更新准入判定器 <a class="header-anchor" href="#可运行-demo-更新准入判定器" aria-label="Permalink to &quot;可运行 Demo：更新准入判定器&quot;">​</a></h2><p>下面这段 Python 只依赖标准库，模拟 2,000 台设备对 2.4.1 的更新判定。设备分成两群：1,500 台仍在 2.3.8，500 台停留在 2.2.9；清单要求最低宿主版本 2.3.0，灰度 5%，签名者指纹为指纹 A。程序会打印每个判定分支的数量、前三个候选机器的标识、两种情况下的对照结果，以及 10,000 个机器标识的桶分布。把 <code>rollout_percent</code> 改成 100、把 <code>allow_signers</code> 换成旧指纹，都可以直接复算。</p><pre><code>
import collections
import hashlib
from dataclasses import dataclass

ALLOWED_SIGNERS = {&quot;9F3C2A7D5E11C0B4A8D6F2E7C3B1A9D4E6F8C0B2&quot;}
OLD_SIGNERS = {&quot;4A7E1D9C3B5F2A8E6C0D4F1B7A9E2C5D8F0B3A6C&quot;}


def semver(text):
    return tuple(int(part) for part in text.split(&quot;.&quot;))


@dataclass(frozen=True)
class Machine:
    machine_id: str
    version: tuple
    channel: str
    allow_signers: frozenset


def bucket(machine_id, version):
    digest = hashlib.sha256(f&quot;{machine_id}:{version}&quot;.encode()).digest()
    return int.from_bytes(digest[:8], &quot;big&quot;) % 100


def decide(machine, manifest, artifact_sha256):
    target = semver(manifest[&quot;version&quot;])
    if machine.channel != manifest[&quot;channel&quot;]:
        return &quot;channel_mismatch&quot;
    if target &lt;= machine.version:
        return &quot;up_to_date&quot;
    if machine.version &lt; semver(manifest[&quot;min_host&quot;]):
        return &quot;blocked_min_host&quot;
    if manifest[&quot;sha256&quot;] != artifact_sha256:
        return &quot;artifact_hash_mismatch&quot;
    if manifest[&quot;signer_thumbprint&quot;] not in machine.allow_signers:
        return &quot;signer_not_allowed&quot;
    if bucket(machine.machine_id, manifest[&quot;version&quot;]) &gt;= manifest[&quot;rollout_percent&quot;]:
        return &quot;holdout&quot;
    return &quot;eligible&quot;


def run(fleet, manifest, artifact_sha256):
    tally = collections.Counter(decide(m, manifest, artifact_sha256) for m in fleet)
    return tally


def main():
    manifest = {
        &quot;product&quot;: &quot;acme-host&quot;,
        &quot;version&quot;: &quot;2.4.1&quot;,
        &quot;channel&quot;: &quot;stable&quot;,
        &quot;min_host&quot;: &quot;2.3.0&quot;,
        &quot;rollout_percent&quot;: 5,
        &quot;signer_thumbprint&quot;: &quot;9F3C2A7D5E11C0B4A8D6F2E7C3B1A9D4E6F8C0B2&quot;,
        &quot;sha256&quot;: hashlib.sha256(b&quot;acme-host-2.4.1-setup.exe&quot;).hexdigest(),
    }
    artifact_sha256 = hashlib.sha256(b&quot;acme-host-2.4.1-setup.exe&quot;).hexdigest()

    fleet = []
    for i in range(1500):
        fleet.append(Machine(f&quot;ATL-{i:05d}&quot;, (2, 3, 8), &quot;stable&quot;, frozenset(ALLOWED_SIGNERS)))
    for i in range(500):
        fleet.append(Machine(f&quot;ATL-{i:05d}-old&quot;, (2, 2, 9), &quot;stable&quot;, frozenset(ALLOWED_SIGNERS)))

    print(f&quot;release={manifest[&#39;version&#39;]} channel={manifest[&#39;channel&#39;]} rollout={manifest[&#39;rollout_percent&#39;]}%&quot;)
    tally = run(fleet, manifest, artifact_sha256)
    for key in (&quot;eligible&quot;, &quot;holdout&quot;, &quot;blocked_min_host&quot;, &quot;up_to_date&quot;, &quot;signer_not_allowed&quot;, &quot;artifact_hash_mismatch&quot;):
        print(f&quot;{key:24s} {tally.get(key, 0):5d}&quot;)
    eligible = [m.machine_id for m in fleet if decide(m, manifest, artifact_sha256) == &quot;eligible&quot;]
    print(&quot;first eligible:&quot;, eligible[:3])

    stale = [Machine(m.machine_id, m.version, m.channel, frozenset(OLD_SIGNERS)) for m in fleet]
    print(&quot;stale allowlist (old cert only):&quot;, dict(run(stale, manifest, artifact_sha256)))

    tampered = hashlib.sha256(b&quot;acme-host-2.4.1-setup.exe-patched&quot;).hexdigest()
    print(&quot;artifact hash mismatch:&quot;, dict(run(fleet, manifest, tampered)))

    buckets = [bucket(f&quot;ATL-{i:05d}&quot;, &quot;2.4.1&quot;) for i in range(10000)]
    print(f&quot;bucket check n=10000: eligible={sum(b &lt; 5 for b in buckets)} (expected 500)&quot;)


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机真实输出（Python 3.12.14，2026-12-24）如下。注意 <code>eligible</code> 是 103 而不是 1,500 的精确 5%（即 75）：确定性哈希桶的期望是 5%，样本量一小时的波动是正常的；换一组机器标识要重新算。另外两组对照说明策略顺序的影响：把 <code>allow_signers</code> 换成旧指纹后，所有通过 <code>min_host</code> 的 1,500 台都落到 <code>signer_not_allowed</code>，而 500 台旧版本仍先被 <code>blocked_min_host</code> 拦住。</p><pre><code>
release=2.4.1 channel=stable rollout=5%
eligible                   103
holdout                   1397
blocked_min_host           500
up_to_date                   0
signer_not_allowed           0
artifact_hash_mismatch       0
first eligible: [&#39;ATL-00020&#39;, &#39;ATL-00066&#39;, &#39;ATL-00069&#39;]
stale allowlist (old cert only): {&#39;signer_not_allowed&#39;: 1500, &#39;blocked_min_host&#39;: 500}
artifact hash mismatch: {&#39;artifact_hash_mismatch&#39;: 1500, &#39;blocked_min_host&#39;: 500}
bucket check n=10000: eligible=521 (expected 500)
</code></pre><p>验证方式：先原样运行，确认输出与上面一致；再把 <code>rollout_percent</code> 改为 100，确认 <code>eligible</code> 变成 1,500；把清单 <code>sha256</code> 改掉一个字符，确认候选集全部变成 <code>artifact_hash_mismatch</code>；把 <code>min_host</code> 改成 2.2.9 以下，确认 <code>blocked_min_host</code> 清零。Demo 的边界也要说清楚：它验证的是客户端策略判定逻辑，不包含真实的 Authenticode 证书链、时间戳和清单验签；这些在桌面端由 Windows API 与更新器完成，在服务端由发布流水线完成。把 Demo 当成“签名验证已实现”会犯本文开头同样的错。</p><h2 id="失效反例-钉死指纹的-安全加固-把全量更新挡在门外" tabindex="-1">失效反例：钉死指纹的“安全加固”把全量更新挡在门外 <a class="header-anchor" href="#失效反例-钉死指纹的-安全加固-把全量更新挡在门外" aria-label="Permalink to &quot;失效反例：钉死指纹的“安全加固”把全量更新挡在门外&quot;">​</a></h2><p><strong>现象</strong>：2026 年 3 月，2.4.1 发布后 1,200 台 2.3.8 客户端全部拒绝更新，日志只有 <code>signer_not_allowed</code>；人工执行 <code>signtool verify</code> 与 <code>Get-AuthenticodeSignature</code> 都显示新包有效。37 个站点的现场工程师按照“重新安装旧版再升级”的手册操作，反而让部分站点回到更旧版本。</p><p><strong>根因</strong>：更新器把 2024 年证书的 SHA-1 指纹写成唯一允许值，没有允许清单、没有证书有效期窗口、没有双签过渡；允许清单的更新又必须随客户端二进制发布，于是“旧客户端不认新证书，新证书又要靠旧客户端来装”形成闭环。更深一层是把“校验签名有效”与“校验这个签名者是否被当前策略允许”混成了一个判断，并且把策略硬编码在不可独立更新的程序里。</p><p><strong>验证</strong>：第一步在出问题的客户端日志里确认失败点是 <code>signer_not_allowed</code> 而不是哈希或网络；第二步在新包上运行 <code>signtool verify /pa /v</code>，确认证书链、摘要算法、RFC 3161 时间戳都通过；第三步把新证书指纹与客户端安装目录里的策略常量比对，差异一目了然；第四步用本文 Demo 把 <code>allow_signers</code> 换成旧指纹，复现“全部签名者不通过”的判定。三步证据能把“包坏了”和“策略过期”区分开，避免现场反复重装。</p><p><strong>对策</strong>：把允许清单移到由更新密钥签名的策略文件，允许清单条目带 <code>kid</code>、指纹、<code>not_before</code> 与 <code>not_after</code>；轮换期双签，客户端同时接受新旧证书；发布流程增加“旧客户端 + 新包”的兼容门禁；离线站点提供带新策略的桥接安装包。同时保留一条拒绝逻辑的测试用例：任意有效但未在清单中的证书必须被拒绝，否则上面的放松就会变成安全倒退。</p><div class="callout warn"><div class="callout-title">签名有效不等于发布可信</div><p>一个安装包只要由任意受信任 CA 签发的代码签名证书签过，<code>Get-AuthenticodeSignature</code> 就可能返回 <code>Valid</code>。客户端必须再校验“发布者是否在本产品允许清单中”，并且允许清单本身要由独立密钥签名。仅凭 <code>Valid</code> 放行自动更新，等于把更新通道的信任交给所有代码签名证书持有者。</p></div><h2 id="回滚、审计与发布节奏" tabindex="-1">回滚、审计与发布节奏 <a class="header-anchor" href="#回滚、审计与发布节奏" aria-label="Permalink to &quot;回滚、审计与发布节奏&quot;">​</a></h2><p>灰度不是“发出去就不管”。上线后至少要盯三个信号：更新尝试的成功率、更新后 24 小时内启动失败或核心自检失败的比率、关键设备连接失败率。阈值由团队按基线设定，例如更新失败率显著高于历史基线或崩溃率超过上一版的两倍时暂停灰度。暂停动作要能让客户端立刻停止领取新清单（服务端把 <code>rollout_percent</code> 调回 0），同时保留已经下载但未安装的包的校验与清理策略；不能只靠发一条“请大家不要升级”的通知。</p><p>回滚要区分“回退到上一版”和“降级到任意版本”。前者由发布系统签发的回滚清单驱动，带 <code>rollback_of</code> 与原因字段，客户端允许执行并上报；后者仍然禁止。回滚后用户数据与配置的兼容性要提前验证：数据库 schema 升级后旧版本能否打开、配置文件新增字段是否被忽略、设备固件版本是否与旧上位机兼容。如果回滚会破坏数据，就需要在升级前做带版本号的备份，而不是事到临头才发现 schema 不可逆。</p><p>审计记录至少要能回答：哪台机器、在什么时间、从哪个版本、尝试到哪个版本、用了哪份清单、安装包哈希、证书指纹与时间戳、最终结果、失败码。机器标识可以只存加盐哈希，避免把设备序列号直接上传到不受控的日志系统；但同一台机器重复上报的哈希必须稳定，否则灰度与故障率都对不上。日志保留期与脱敏规则要和法务、现场运维一起定，离线机器则要把本地日志与安装包、清单一起归档，排障时先看“装的是不是发布包、策略是不是当前版本、签名者是谁”。</p><p>发布节奏上，建议把“可回退的上一版”作为硬约束：任何时刻，线上至少保留一个已被现场证明稳定的版本及其安装包、清单、签名验证记录；新版本的首次灰度不超过 5%，观察 24 至 72 小时后再扩大。证书轮换、签名密钥轮换、安装器升级这类“改变信任链”的发布，单独排期、双人复核，不与功能发布混在同一批。</p><h2 id="发布前检查清单" tabindex="-1">发布前检查清单 <a class="header-anchor" href="#发布前检查清单" aria-label="Permalink to &quot;发布前检查清单&quot;">​</a></h2><ol class="steps"><li><strong>版本单一来源</strong>：版本号只在构建系统定义一次，写入 exe 资源、安装包属性、更新清单与关于页；发布前核对四处一致。</li><li><strong>签名顺序</strong>：先签 exe 与自有 DLL，再构建安装包，最后签安装包；每个签名都带 RFC 3161 时间戳，并保存 <code>signtool verify /pa</code> 的输出。</li><li><strong>清单独立验签</strong>：更新清单由独立于代码签名的更新密钥签名；允许清单按 <code>kid</code>、指纹与有效期管理，不把指纹写死在客户端二进制里。</li><li><strong>轮换演练</strong>：用“旧客户端 + 新证书签的包”跑一次兼容门禁；轮换期双签，门槛版本前保留带新策略的桥接包。</li><li><strong>安装器实测</strong>：在目标系统版本上验证静默安装、运行中升级、配置迁移、卸载重装与退出码 0/3010/1641；不要把非零一律当失败。</li><li><strong>灰度与回滚</strong>：灰度桶按机器标识确定性计算；服务端有暂停开关；保留上一版安装包、清单与带签名的回滚清单，并验证回滚后数据可读。</li><li><strong>反向用例</strong>：篡改安装包一字节、用未在清单中的有效证书重签、篡改清单灰度字段，三类用例都必须被拒绝；否则门禁无效。</li><li><strong>审计与脱敏</strong>：日志记录版本、哈希、证书指纹、时间戳、判定结果与失败码；机器标识加盐哈希，证书私钥与口令不进构建日志。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/05-engineering/build-deploy.html">构建、打包与安装：运行时闭包与交付验证</a>：安装包闭包、干净虚拟机门禁与升级回滚的事务设计。</li><li><a href="/host/05-engineering/security-update.html">安全、授权与升级</a>：防篡改、防降级、更新器特权边界与凭据保护。</li><li><a href="/host/05-engineering/production-tooling-demo.html">产线刷写与测试工装 Demo</a>：把签名与版本一致性检查放到工位现场的另一端。</li><li><a href="/host/05-engineering/index.html">工程化、测试与交付</a>：本页所在章节的阅读顺序。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>Microsoft Learn, <em>SignTool</em> 与 <em>Authenticode</em> 文档（官方文档，A）：签名参数 <code>/fd</code>、<code>/tr</code>、<code>/td</code>、<code>/pa</code>，以及签名验证与证书链的处理方式。 <a href="https://learn.microsoft.com/windows/win32/seccrypto/signtool" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>IETF, <em>RFC 3161: Internet X.509 Public Key Infrastructure Time-Stamp Protocol (TSP)</em>（标准规范，A）：RFC 3161 时间戳令牌的结构与验证语义。 <a href="https://www.rfc-editor.org/rfc/rfc3161" target="_blank" rel="noopener">rfc-editor.org</a></li><li>Microsoft Learn, <em>Windows Installer</em> 文档（官方文档，A）：<code>UpgradeCode</code>、MajorUpgrade、静默安装退出码与回滚机制。 <a href="https://learn.microsoft.com/windows/win32/msi/" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>WiX Toolset、Inno Setup 与 Qt Installer Framework 官方文档（工程指南，B）：升级身份、静默参数、安装与卸载生命周期的实现约定。 <a href="https://docs.firegiant.com/wix/" target="_blank" rel="noopener">docs.firegiant.com</a> · <a href="https://jrsoftware.org/ishelp/" target="_blank" rel="noopener">jrsoftware.org</a> · <a href="https://doc.qt.io/qtinstallerframework/" target="_blank" rel="noopener">doc.qt.io</a></li><li>The Update Framework, <em>TUF Specification</em>（工程指南，B）：更新元数据签名、角色分离、防重放与密钥轮换的设计参考。 <a href="https://theupdateframework.io/" target="_blank" rel="noopener">theupdateframework.io</a></li><li>Semantic Versioning, <em>SemVer 2.0.0</em>（第三方规范，C）：版本优先级与预发布标识的比较规则。 <a href="https://semver.org/" target="_blank" rel="noopener">semver.org</a></li><li>工程经验与本次可复算 Demo（D）：1,200 台客户端证书轮换事故为匿名化项目复盘；Demo 的 2,000 台设备、5% 灰度、103 个 eligible 与 10,000 个桶中 521 个命中均为本机 2026-12-24 的实际运行结果，只用于说明判定逻辑，不是性能基准。</li></ol><p>截至 2026-12，上述资料以各官方站点当前版本为准；Windows 版本行为、签名工具参数与安装器默认值会随版本变化，上线前请在目标系统与所用工具版本上复测，并以官方文档为准。本文不构成对具体 CA、时间戳服务或安装器商业授权的推荐。</p>`,55)])])}const m=e(a,[["render",i]]);export{p as __pageData,m as default};
