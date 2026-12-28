import{_ as e,o,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"TLS 与 mTLS 设备接入：证书校验、会话恢复与轮换","description":"从证书过期与“先关校验”上线切入，讲清 TLS 1.3 握手、链与主机名校验、mTLS 设备身份、会话恢复与 0-RTT 重放、长连接关闭语义及证书轮换顺序，并给出可实跑的 Python 双向认证与轮换 Demo。","frontmatter":{"title":"TLS 与 mTLS 设备接入：证书校验、会话恢复与轮换","description":"从证书过期与“先关校验”上线切入，讲清 TLS 1.3 握手、链与主机名校验、mTLS 设备身份、会话恢复与 0-RTT 重放、长连接关闭语义及证书轮换顺序，并给出可实跑的 Python 双向认证与轮换 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/03-communication/tls-mtls-devices.md","filePath":"host/03-communication/tls-mtls-devices.md","lastUpdated":1798321525000}'),s={name:"host/03-communication/tls-mtls-devices.md"};function a(c,t,d,i,l,A){return o(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">HOST · 03 · 通信与设备集成</div><h1>TLS 与 mTLS 设备接入：证书校验、会话恢复与轮换</h1><p class="doc-lead">把设备链路“套一层 TLS”容易，真正决定安全与可用性的是证书如何校验、客户端身份如何证明、会话怎样恢复，以及证书到期那天如何不停机换掉。本文按握手、校验、mTLS、会话恢复与轮换拆开，并用一个可运行的 Python Demo 验证主机名拒绝、无客户端证书拒绝、会话恢复与同 CA 叶证书轮换。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-COM-TLS</span><span class="chip">维度：03 · 通信与设备集成</span><span class="chip">对象：设备网关、MQTT/TLS 长连接、远程运维通道</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>TLS 校验的是“对端是谁”，不是“它能做什么”：</strong>证书链、有效期、用途与主机名缺一不可；mTLS 只完成设备身份认证，授权、审计与命令幂等仍要从业务层补。</li><li><strong>关掉校验等于没有 TLS：</strong>为排障临时“信任所有证书”，会同时放过伪造服务端、过期证书与错误主机名；接入私有 CA 应把 CA 加入信任库，而不是关校验。</li><li><strong>会话恢复省的是握手，不是身份判断：</strong>票据由服务端密钥保护，跨实例、换密钥或过期就退回完整握手；0-RTT 早期数据可被重放，不能发开关、写参数等非幂等命令。</li><li><strong>证书到期不等于旧连接立刻断：</strong>有效期在握手时校验，已建立的连接可能继续工作；事故常发生在重启或集中重连时，所以轮换要提前、分批、可回退。</li></ul></div><h2 id="现场-证书过期与-先关校验-的两笔账" tabindex="-1">现场：证书过期与“先关校验”的两笔账 <a class="header-anchor" href="#现场-证书过期与-先关校验-的两笔账" aria-label="Permalink to &quot;现场：证书过期与“先关校验”的两笔账&quot;">​</a></h2><p>某新能源场站的 48 台网关用 MQTT over TLS 接入采集服务，服务端证书跨年到期，续签清单漏掉了这组域名。凌晨设备批量重连时，日志只有“连接被关闭”，采集侧看到 48 台同时离线。值班工程师为尽快恢复，把客户端校验改成“不校验”，链路立刻恢复；三个月后审计发现，这组客户端从未验证服务端身份，任何能劫持域名解析的人都能冒充采集服务。</p><p>另一条产线的设备没有可靠 RTC，冷启动后时钟从 2020 年起步；服务端新证书 2026 年生效，握手报“证书尚未生效”，应用却把它当网络抖动重试二十分钟。事后统计，约三分之一离线来自时钟，三分之一来自中间证书未随叶证书下发。<strong>TLS 失败必须先分类再决定重试或告警；把安全错误当网络错误重试，只会掩盖根因。</strong></p><h2 id="tls-给设备链路什么保证-不给什么" tabindex="-1">TLS 给设备链路什么保证，不给什么 <a class="header-anchor" href="#tls-给设备链路什么保证-不给什么" aria-label="Permalink to &quot;TLS 给设备链路什么保证，不给什么&quot;">​</a></h2><p>TLS 在 TCP 之上提供加密、完整性和对端身份认证（客户端验证服务端；mTLS 时服务端也验证客户端）。它不保证设备是“好设备”、命令只执行一次、数据语义正确或服务可用。mTLS 只说明设备持有某张被信任 CA 签发的客户端证书；能不能写设定值、能写哪些点位，必须由业务授权决定。把 mTLS 当万能认证，等于把“门禁卡”当成“权限清单”。</p><div class="table-wrap"><table class="data"><caption>表 1 · TLS 的能力边界（条件：TLS 1.3、证书由双方约定的 CA 体系签发；不讨论 DTLS 与 QUIC）</caption><thead><tr><th>目标</th><th>TLS 是否保证</th><th>设备接入中的边界</th></tr></thead><tbody><tr><td>链路机密性与完整性</td><td>是</td><td>只保护 TLS 端点之间；若网关终止 TLS，网关到后端是另一段链路，要单独加密</td></tr><tr><td>服务端身份</td><td>是（正确校验时）</td><td>要验证信任链、有效期、主机名（SAN）与用途；关校验、漏主机名都会失效</td></tr><tr><td>客户端身份</td><td>mTLS 时是</td><td>服务端必须强制要求并校验客户端证书；可选认证再回退口令，等于给了降级入口</td></tr><tr><td>消息只处理一次</td><td>否</td><td>连接重试、应用重发都可能重复；需要幂等键、序号或去重窗口</td></tr></tbody></table></div><h2 id="tls-1-3-握手与三项硬校验" tabindex="-1">TLS 1.3 握手与三项硬校验 <a class="header-anchor" href="#tls-1-3-握手与三项硬校验" aria-label="Permalink to &quot;TLS 1.3 握手与三项硬校验&quot;">​</a></h2><p>TLS 1.3 的标准握手是一个往返：客户端发 ClientHello（版本、密钥共享、SNI、ALPN 等），服务端回 ServerHello 与密钥共享，之后的 EncryptedExtensions、Certificate、CertificateVerify、Finished 均在加密通道内发送；客户端验证证书与签名后回 Finished，应用数据即可开始。它默认使用前向保密的密钥交换，但“证书链、有效期、主机名、用途、签名”一项都不能省：缺中间证书就拼不到受信任根，没有私钥对应的公钥就过不了 CertificateVerify。</p><div class="table-wrap"><table class="data"><caption>表 2 · 服务端证书的关键校验项与失败表现（条件：客户端使用系统或私有信任库；错误码因语言与库而异，此处以 OpenSSL/Python ssl 为参照）</caption><thead><tr><th>校验项</th><th>检查内容</th><th>典型失败与处置</th></tr></thead><tbody><tr><td>信任链</td><td>叶证书 → 中间证书 → 受信任根；基本约束与密钥用途合法</td><td>unknown CA / unable to get local issuer：装好 CA、下发完整链，不要关校验</td></tr><tr><td>有效期与时钟</td><td>当前 UTC 时间在 notBefore 与 notAfter 之间</td><td>过期 / 尚未生效：校时、提前续签；无 RTC 先解决时间来源</td></tr><tr><td>主机名</td><td>连接目标的 DNS 名或 IP 与 SAN 匹配；RFC 9525 规定 IP-ID 按八位组精确比较</td><td>verify_code=62、Hostname mismatch：按连接名签发 SAN，不要忽略主机名</td></tr><tr><td>用途</td><td>EKU 含 serverAuth；客户端证书含 clientAuth；CA 证书带 CA 基本约束</td><td>unsupported certificate purpose：用途错误；不要让同一张证书兼任两端</td></tr></tbody></table></div><p>正确姿势是：客户端用 <code>ssl.create_default_context()</code> 或等价安全默认值，<code>load_verify_locations()</code> 加载私有 CA，保留主机名校验，并把 <code>server_hostname</code> 设为连接目标名。用 IP 直连时，SAN 必须包含对应 IP；只签 DNS 名却用 IP 连接，在严格校验下一定失败。使用 <code>_create_unverified_context()</code>、<code>verify_mode = CERT_NONE</code> 或 <code>check_hostname = False</code>，都会把上表整张作废。私有 CA 的自签根不是“不可信”，只是未被系统预置；把它当信任锚管理即可。</p><p>失败要分类处理：主机名不匹配、用途不对、链不完整属于配置或签发错误，重试无意义，应立即告警并保留对端证书摘要；过期或尚未生效先查时钟；网络错误才退避重连。设备无 RTC 时用带时钟网关授时或预置引导信任。</p><h2 id="mtls-把设备身份放进证书" tabindex="-1">mTLS：把设备身份放进证书 <a class="header-anchor" href="#mtls-把设备身份放进证书" aria-label="Permalink to &quot;mTLS：把设备身份放进证书&quot;">​</a></h2><p>mTLS 的握手多了两步：服务端发 CertificateRequest，客户端回 Certificate、CertificateVerify 与 Finished；服务端用设备 CA 验证客户端证书。关键在<strong>服务端必须强制要求</strong>：设置 <code>verify_mode = CERT_REQUIRED</code> 并只信任设备 CA，反向代理或网关侧同样开启“客户端证书必需”。若配成可选认证并在失败后回退到口令或匿名，攻击者不带证书就能降级。TLS 1.3 下无证书的客户端通常在握手后收到 <code>certificate_required</code> 告警，表现为 <code>SSLError</code>；服务端可能记录未知 CA 或证书要求类告警。</p><p>证书到设备身份的映射要稳定且可审计：把证书 SAN 或 CN 设为设备编号，服务端维护“证书指纹/主体 → 设备 ID”白名单并在注册时一次性绑定；不要用可变 IP 或 MAC 做身份。每台设备应有独立密钥对，优先在安全芯片、TPM 或受保护存储中生成并保管私钥，出厂镜像不能带同一份客户端私钥。证书要带 <code>clientAuth</code>、有效期尽量短；吊销可用 CRL/OCSP 或短周期证书加自动续签。泄露时替换要能在小时级完成。</p><p>mTLS 只解决“这是哪台设备”。同一台设备能读遥测，能否写设定值、要不要二次确认，仍由应用层授权；设备证书与操作员证书宜分属不同 CA 或用途。若由 TLS 终止网关，设备身份到网关就结束，后端拿到的是网关身份；要么由网关把已验证的客户端身份经受保护的头或 token 传给后端并禁止绕过网关直连，要么让后端也参与 mTLS，不能默认相信“网关说这是 device-01”。</p><h2 id="会话恢复、0-rtt-与长连接关闭" tabindex="-1">会话恢复、0-RTT 与长连接关闭 <a class="header-anchor" href="#会话恢复、0-rtt-与长连接关闭" aria-label="Permalink to &quot;会话恢复、0-RTT 与长连接关闭&quot;">​</a></h2><p>TLS 1.3 的会话恢复通过 NewSessionTicket 与 PSK 完成：完整握手后服务端发票据，客户端保存；下次携带票据，服务端用票据密钥恢复主密钥，跳过证书链与签名验证，通常一个往返。大量设备同时重连时，恢复能降低握手 CPU 与延迟。代价是：票据由服务端密钥保护，换密钥、换进程或换实例后失效，退回完整握手；票据过期也要重来。Demo 要读到服务端关闭连接、收完 NewSessionTicket 后再取 <code>s.session</code>，下一次才会 <code>reused=True</code>。</p><p>0-RTT 允许客户端在第一个飞行中带早期数据，但 RFC 8446 明确其可被重放。若启用 0-RTT，只用于查询、心跳、幂等状态上报；开关、写参数、固件升级、确认告警必须等 1-RTT 完成。很多库默认不启用 0-RTT，这是稳妥默认。另一个误解是“建立后证书到期不影响”：有效期只在握手时校验，已建立的长连接可以继续用；但服务端重启或客户端重连时，连接会同时因过期证书失败，所以续签和重连演练必须提前做。</p><div class="table-wrap"><table class="data"><caption>表 3 · 长连接结束或异常的几种现象（条件：TCP/TLS 长连接；应用层心跳与重连策略另设）</caption><thead><tr><th>现象</th><th>含义</th><th>应用侧动作</th></tr></thead><tbody><tr><td>收到 close_notify</td><td>对端按 TLS 语义正常关闭写方向</td><td>正常收尾、走计划内重连；不要当网络故障刷告警</td></tr><tr><td>只收到 TCP FIN / RST</td><td>连接被关闭或重置，缺乏 TLS 关闭告警</td><td>区分对端重启、空闲超时与中间设备清理；记录最后收发时间</td></tr><tr><td>重连时握手失败、旧连接仍正常</td><td>续签窗口：旧连接沿用旧证书，新连接校验新证书</td><td>提前做证书监控与重连演练，别等旧连接全断才发现新证书有问题</td></tr></tbody></table></div><h2 id="证书轮换-不中断连接的顺序" tabindex="-1">证书轮换：不中断连接的顺序 <a class="header-anchor" href="#证书轮换-不中断连接的顺序" aria-label="Permalink to &quot;证书轮换：不中断连接的顺序&quot;">​</a></h2><p>轮换分两种。同 CA 下换叶证书：客户端信任库不变，只要 SAN、用途、主机名正确，重连后即用新证书，风险在“新证书未部署好、旧证书已撤”。换 CA：所有客户端信任锚都要更新，必须让信任库同时包含新旧 CA，再切换服务端证书，确认无人只信旧 CA 后才移除旧根。集群下每个实例、每个端点都要检查；负载均衡后只换一台，就会“有时成功、有时失败”。</p><ol class="steps"><li><strong>盘点与监控：</strong>列出叶证书 SAN、到期时间、签发 CA、部署位置与客户端范围；剩余天数进监控，至少提前 30 天告警并演练续签。</li><li><strong>先铺信任、再换叶子：</strong>换 CA 时先更新客户端信任库并确认生效，再部署新证书；只续签则跳过信任库。</li><li><strong>分批切换并验证：</strong>旧连接用旧证书直到自然断开；用新连接验证链、主机名、有效期、mTLS 与业务读写，再扩大比例。</li><li><strong>保留回滚：</strong>旧证书与配置保留到观察窗结束；回滚只切回旧叶子或旧 CA，不要同时换密钥、主机名与负载均衡。</li><li><strong>清理与复盘：</strong>确认旧连接关闭、无人只信旧 CA 后再撤旧根；记录指纹、时间线与失败分类，更新证书清单。</li></ol><p>轮换还要和密钥管理一起看：新证书生成新私钥，不要复用旧密钥；私钥在 HSM/TPM 中生成时，签发流程要适配 CSR 而非导出私钥。服务端重启的票据密钥、OCSP 缓存与 TLS 终止层配置都会影响切换成功率。把“换证书”当成一次发布：有窗口、有检查表、有回滚、有监控。</p><h2 id="可运行-demo-tls-1-3、mtls、会话恢复与轮换" tabindex="-1">可运行 Demo：TLS 1.3、mTLS、会话恢复与轮换 <a class="header-anchor" href="#可运行-demo-tls-1-3、mtls、会话恢复与轮换" aria-label="Permalink to &quot;可运行 Demo：TLS 1.3、mTLS、会话恢复与轮换&quot;">​</a></h2><p><strong>场景：</strong>本地 TLS 服务端与客户端做六项验证：完整握手、会话恢复、主机名不匹配被拒、mTLS 无客户端证书被拒、mTLS 有证书通过、同 CA 下叶证书轮换后仍能验证。脚本内置演示 CA、两张服务端叶证书（SAN 含 <code>device.local</code> 与 <code>127.0.0.1</code>）与一张客户端证书，客户端只信任演示 CA。<strong>运行环境：</strong>本机 Python 3.12（Windows），仅用标准库 <code>ssl</code>、<code>socket</code>、<code>threading</code>、<code>tempfile</code>；证书为演示用 EC P-256 自签体系，<strong>不可用于生产</strong>。</p><pre><code># tls_demo.py — Python 3.12 标准库；证书为一次性测试证书，不可用于生产
import ssl, socket, threading, tempfile, os, time
CA_PEM = &quot;&quot;&quot;-----BEGIN CERTIFICATE-----
MIIBmDCCAT+gAwIBAgIUXe5ZY8Ts8A1ItSClhp6ygk2/kE0wCgYIKoZIzj0EAwIw
GjEYMBYGA1UEAwwPSE9TVDEwMCBEZW1vIENBMB4XDTI2MTIyNjE3Mzg1MloXDTM2
MTIyMzE3Mzg1MlowGjEYMBYGA1UEAwwPSE9TVDEwMCBEZW1vIENBMFkwEwYHKoZI
zj0CAQYIKoZIzj0DAQcDQgAELynvr4tkiRsEBCMikuxHKPdFi/pUEd9j0s2ox31c
/zIsDxbbGTK7M5mLnvC5FmnTzcFQUkoW8v0MkLFiOBoW3qNjMGEwHQYDVR0OBBYE
FEppZJeZ1zcZSeg2VorFPfgd7TSQMB8GA1UdIwQYMBaAFEppZJeZ1zcZSeg2VorF
Pfgd7TSQMA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49
BAMCA0cAMEQCIDEvUvb8SRMFeOd2ejkjwObu68ravlkQ/dmI6iXZ3WytAiAu8jv0
uHjK5a3zLL6XcPplDYP61cFaNF2auATPK6g64g==
-----END CERTIFICATE-----&quot;&quot;&quot;
S1_CERT = &quot;&quot;&quot;-----BEGIN CERTIFICATE-----
MIIBxDCCAWmgAwIBAgIUVv5l1G9xtggr2Gnq3CdOHMBDU5kwCgYIKoZIzj0EAwIw
GjEYMBYGA1UEAwwPSE9TVDEwMCBEZW1vIENBMB4XDTI2MTIyNjE3Mzg1MloXDTI3
MTIyNjE3Mzg1MlowFzEVMBMGA1UEAwwMZGV2aWNlLmxvY2FsMFkwEwYHKoZIzj0C
AQYIKoZIzj0DAQcDQgAEeFjbdUgU7s03PpYbyKa5oDONCqZsJdcze9QBwUdShe/o
IrlERGjmE3bcuUtbarpmyOjB/1QD4kFmbSUwyqz/sKOBjzCBjDAJBgNVHRMEAjAA
MAsGA1UdDwQEAwIHgDATBgNVHSUEDDAKBggrBgEFBQcDATAdBgNVHREEFjAUggxk
ZXZpY2UubG9jYWyHBH8AAAEwHQYDVR0OBBYEFJb4WZs3Rasl9SPdDQ3duHAkM9pL
MB8GA1UdIwQYMBaAFEppZJeZ1zcZSeg2VorFPfgd7TSQMAoGCCqGSM49BAMCA0kA
MEYCIQDOeYO5iSGmFRn6M/YujE6Hvr5woycOfUnyVLN8dP9JpgIhALRqHSDUwot4
Q+5mQxvWnUa9aGDgEVHoQeGMDyFCbZRV
-----END CERTIFICATE-----&quot;&quot;&quot;
S1_KEY = &quot;&quot;&quot;-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgVS95tkkvPhQ2emrs
C05Q+SKswaUMoM3+tzQl5hZDrjGhRANCAAR4WNt1SBTuzTc+lhvIprmgM40Kpmwl
1zN71AHBR1KF7+giuUREaOYTdty5S1tqumbI6MH/VAPiQWZtJTDKrP+w
-----END PRIVATE KEY-----&quot;&quot;&quot;
S2_CERT = &quot;&quot;&quot;-----BEGIN CERTIFICATE-----
MIIBxDCCAWmgAwIBAgIUVv5l1G9xtggr2Gnq3CdOHMBDU5owCgYIKoZIzj0EAwIw
GjEYMBYGA1UEAwwPSE9TVDEwMCBEZW1vIENBMB4XDTI2MTIyNjE3Mzg1MloXDTI3
MTIyNjE3Mzg1MlowFzEVMBMGA1UEAwwMZGV2aWNlLmxvY2FsMFkwEwYHKoZIzj0C
AQYIKoZIzj0DAQcDQgAEQ4pB5LeSlXZBPtpmb1cdsu0o+0DBT/sqdilQppfpH401
tAozD1+b3928rMKAnb4+puCQ+p6PdYnboceLqlNAlKOBjzCBjDAJBgNVHRMEAjAA
MAsGA1UdDwQEAwIHgDATBgNVHSUEDDAKBggrBgEFBQcDATAdBgNVHREEFjAUggxk
ZXZpY2UubG9jYWyHBH8AAAEwHQYDVR0OBBYEFA3v+ipD8X9MoQTXp8fZ6gedaGkh
MB8GA1UdIwQYMBaAFEppZJeZ1zcZSeg2VorFPfgd7TSQMAoGCCqGSM49BAMCA0kA
MEYCIQDc2alfjCeAHasMurqwhEC1GP0n3jK7bsvDUpg2Esa0JAIhAPhwJEuk/5yW
BzNVrDqiR6BLeDt0nWg4+dXraJwSEOa3
-----END CERTIFICATE-----&quot;&quot;&quot;
S2_KEY = &quot;&quot;&quot;-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQgIZ4YzEEw8Muobh3T
7/HSX6/gMQoXu+dohpLLkMwNorGhRANCAARDikHkt5KVdkE+2mZvVx2y7Sj7QMFP
+yp2KVCml+kfjTW0CjMPX5vf3byswoCdvj6m4JD6no91iduhx4uqU0CU
-----END PRIVATE KEY-----&quot;&quot;&quot;
C_CERT = &quot;&quot;&quot;-----BEGIN CERTIFICATE-----
MIIBvDCCAWKgAwIBAgIUVv5l1G9xtggr2Gnq3CdOHMBDU5swCgYIKoZIzj0EAwIw
GjEYMBYGA1UEAwwPSE9TVDEwMCBEZW1vIENBMB4XDTI2MTIyNjE3Mzg1MloXDTI3
MTIyNjE3Mzg1MlowFDESMBAGA1UEAwwJZGV2aWNlLTAxMFkwEwYHKoZIzj0CAQYI
KoZIzj0DAQcDQgAE+CIqXHe8IGIXgxwa+kdXNroUeYlDIZa6duxhfHe6c9/cGpkm
JpqGqmU+rOgs8oaghih6pAi8JWppkfzaWiQOcqOBizCBiDAJBgNVHRMEAjAAMAsG
A1UdDwQEAwIHgDATBgNVHSUEDDAKBggrBgEFBQcDAjAZBgNVHREEEjAQgg5kZXZp
Y2UtMDEuZGVtbzAdBgNVHQ4EFgQUiotlMGgp9LPAUub7m5fMN8fCMZ4wHwYDVR0j
BBgwFoAUSmlkl5nXNxlJ6DZWisU9+B3tNJAwCgYIKoZIzj0EAwIDSAAwRQIgXngI
0tLr6JBRbQbVwD5pdtXHekkI4qMU0/b3rAtvGwYCIQCw7sy7uGq74+E+3KObckP4
3qBXplD2eDgQy4lONZtVbw==
-----END CERTIFICATE-----&quot;&quot;&quot;
C_KEY = &quot;&quot;&quot;-----BEGIN PRIVATE KEY-----
MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQg1KwCUpY5/sbWyT6B
FXjGEdLi0XCf2gxqDgFXsy05QkqhRANCAAT4Iipcd7wgYheDHBr6R1c2uhR5iUMh
lrp27GF8d7pz39wamSYmmoaqZT6s6CzyhqCGKHqkCLwlammR/NpaJA5y
-----END PRIVATE KEY-----&quot;&quot;&quot;
TMP = tempfile.TemporaryDirectory(prefix=&quot;tls-demo-&quot;)
D = TMP.name
def put(name, text):
    p = os.path.join(D, name); open(p, &quot;w&quot;, encoding=&quot;ascii&quot;, newline=&quot;\\n&quot;).write(text); return p
CA = put(&quot;ca.pem&quot;, CA_PEM)
S1 = (put(&quot;s1.pem&quot;, S1_CERT), put(&quot;s1.key&quot;, S1_KEY))
S2 = (put(&quot;s2.pem&quot;, S2_CERT), put(&quot;s2.key&quot;, S2_KEY))
CL = (put(&quot;client.pem&quot;, C_CERT), put(&quot;client.key&quot;, C_KEY))
def make_client(mtls=False):
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    ctx.minimum_version = ssl.TLSVersion.TLSv1_3
    ctx.load_verify_locations(CA)
    ctx.check_hostname = True
    if mtls:
        ctx.load_cert_chain(*CL)
    return ctx
def start_server(cert_key, n, mtls=False):
    sctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    sctx.load_cert_chain(*cert_key)
    if mtls:
        sctx.verify_mode = ssl.CERT_REQUIRED
        sctx.load_verify_locations(CA)
    ls = socket.socket(); ls.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    ls.bind((&quot;127.0.0.1&quot;, 0)); ls.listen(5)
    port = ls.getsockname()[1]
    def loop():
        for _ in range(n):
            conn, _ = ls.accept(); conn.settimeout(5)
            try:
                s = sctx.wrap_socket(conn, server_side=True)
                s.sendall(b&quot;OK device=plc-07&quot;)
                time.sleep(0.2)
                try: s.unwrap()
                except Exception: pass
                s.close()
            except Exception:
                try: conn.close()
                except Exception: pass
        ls.close()
    th = threading.Thread(target=loop); th.start()
    return port, th
def exchange(port, host, ctx, session=None):
    with socket.create_connection((&quot;127.0.0.1&quot;, port), timeout=5) as raw:
        with ctx.wrap_socket(raw, server_hostname=host, session=session) as s:
            data = b&quot;&quot;
            while True:
                chunk = s.recv(4096)
                if not chunk: break
                data += chunk
            return data, s.version(), s.cipher()[0], s.session_reused, s.session
# 1) 基本校验 + 会话恢复（同一服务端上下文连续接受两次）
port, th = start_server(S1, 2)
cctx = make_client()
data, ver, cipher, reused, sess = exchange(port, &quot;device.local&quot;, cctx)
print(f&quot;[1] verify=OK tls={ver} cipher={cipher} data={data.decode()} reused={reused}&quot;)
data, ver, cipher, reused, sess2 = exchange(port, &quot;device.local&quot;, cctx, sess)
print(f&quot;[2] resume=OK reused={reused} tls={ver} ticket={sess is not None}&quot;)
th.join()
# 2) 主机名校验
port, th = start_server(S1, 1)
try:
    exchange(port, &quot;other.local&quot;, make_client())
    print(&quot;[3] hostname mismatch: NOT rejected&quot;)
except ssl.SSLCertVerificationError as e:
    print(f&quot;[3] hostname mismatch: rejected verify_code={e.verify_code} msg={e.verify_message}&quot;)
th.join()
# 3) mTLS：无客户端证书被拒，有客户端证书通过
port, th = start_server(S1, 2, mtls=True)
try:
    exchange(port, &quot;device.local&quot;, make_client(False))
    print(&quot;[4] mtls without cert: NOT rejected&quot;)
except Exception as e:
    print(f&quot;[4] mtls without cert: rejected {type(e).__name__}&quot;)
try:
    data, ver, cipher, reused, _ = exchange(port, &quot;device.local&quot;, make_client(True))
    print(f&quot;[5] mtls with cert: OK tls={ver} data={data.decode()}&quot;)
except Exception as e:
    print(f&quot;[5] mtls with cert: FAIL {type(e).__name__} {e}&quot;)
th.join()
# 4) 证书轮换：同一 CA 签发的新叶证书，客户端无需改信任库
port, th = start_server(S2, 1)
data, ver, cipher, reused, _ = exchange(port, &quot;device.local&quot;, make_client())
print(f&quot;[6] rotated leaf: verify=OK tls={ver} data={data.decode()}&quot;)
th.join()</code></pre><p>运行：保存为 <code>tls_demo.py</code>，执行 <code>python tls_demo.py</code>。本机实际输出如下：</p><pre><code>[1] verify=OK tls=TLSv1.3 cipher=TLS_AES_256_GCM_SHA384 data=OK device=plc-07 reused=False
[2] resume=OK reused=True tls=TLSv1.3 ticket=True
[3] hostname mismatch: rejected verify_code=62 msg=Hostname mismatch, certificate is not valid for &#39;other.local&#39;.
[4] mtls without cert: rejected SSLError
[5] mtls with cert: OK tls=TLSv1.3 data=OK device=plc-07
[6] rotated leaf: verify=OK tls=TLSv1.3 data=OK device=plc-07</code></pre><p><strong>怎么读：</strong>第 1 项是 TLS 1.3 完整握手，协商到 <code>TLS_AES_256_GCM_SHA384</code>，服务端返回 <code>OK device=plc-07</code>，<code>reused=False</code>。第 2 项用第一次连接读到的票据重连，<code>reused=True</code>、<code>ticket=True</code>，会话恢复生效。第 3 项把主机名写成 <code>other.local</code>，客户端以 <code>verify_code=62</code>（主机名不匹配）拒绝，说明 <code>check_hostname=True</code> 与正确的 <code>server_hostname</code> 在起作用。第 4 项服务端开启 <code>CERT_REQUIRED</code>，无客户端证书的 TLS 1.3 连接最终抛 <code>SSLError</code>；第 5 项带客户端证书后握手成功。第 6 项服务端换成同 CA 签发的第二张叶证书，客户端信任库未变，握手仍成功。</p><p><strong>改动与验证：</strong>把第 1 项的 <code>server_hostname</code> 改成 <code>127.0.0.1</code>，因 SAN 含该 IP 也能通过；把 <code>ctx.check_hostname</code> 设为 <code>False</code>，第 3 项会变成“NOT rejected”，这正是事故现场的写法。去掉会话保存与回传，第 2 项变成 <code>reused=False</code>；服务端每次新建上下文、票据密钥变化，同样退回完整握手。第 6 项换用另一 CA 签发的叶证书，客户端会报 unknown CA。<strong>局限：</strong>Demo 不覆盖 TLS 1.2、ALPN、SNI 多站点、0-RTT、CRL/OCSP、票据密钥轮换与中间证书链；<code>[4]</code> 只打印异常类型，具体告警码随协议栈与版本不同。测试私钥在脚本里，仅用于本机演示。</p><h2 id="失效反例与检查清单" tabindex="-1">失效反例与检查清单 <a class="header-anchor" href="#失效反例与检查清单" aria-label="Permalink to &quot;失效反例与检查清单&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：链校验开了，主机名却“顺手”关了</div><p><strong>现象：</strong>客户端加载了 CA、也拒绝未知证书，但为兼容 IP 直连的旧设备，有人把 <code>check_hostname</code> 设为 <code>False</code>，<code>server_hostname</code> 只用于 SNI。攻击者只要拿到该 CA 签发的任意证书，就能在 DNS 被劫持时冒充任意服务端。</p><p><strong>根因：</strong>把“证书由受信任 CA 签发”当成“这张证书就是我要连的那台服务”。身份由 SAN 与连接参考身份共同确定；关闭主机名校验等于把“同 CA 下任意证书”都当合法。</p><p><strong>处置：</strong>按目标连接名签发 SAN；IP 直连补 IP SAN 或改走域名；扫描所有 <code>CERT_NONE</code>、<code>check_hostname=False</code> 与“忽略证书错误”开关，并为错误主机名、未知 CA、过期证书、错误 EKU 做负例回归。</p></div><ol class="steps"><li><strong>信任库与校验：</strong>默认开启链校验与主机名校验；私有 CA 用 <code>load_verify_locations</code> 管理；禁用任何“忽略证书错误”开关。</li><li><strong>证书内容：</strong>叶证书 SAN 覆盖实际连接名/IP，EKU 正确、链完整；服务端与客户端证书用途分离。</li><li><strong>mTLS 强制：</strong>服务端 <code>CERT_REQUIRED</code> 且只信任设备 CA；无证书必须失败；证书到设备 ID 的映射唯一、可审计；授权与证书认证分开。</li><li><strong>时钟与失败分类：</strong>启动先获得可信时间；主机名、用途、链失败立即告警不重试；过期或尚未生效先查时钟；网络错误才退避重连。</li><li><strong>会话恢复与 0-RTT：</strong>恢复失败退回完整握手，容量按完整握手预留；控制命令不走 0-RTT；票据密钥跨实例策略明确。</li><li><strong>轮换演练：</strong>提前 30 天告警；先铺信任再换叶子；换 CA 时双 CA 重叠；确认旧连接关闭再撤旧根；私钥每轮新生成。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/03-communication/tcp-udp.html">TCP/UDP 通信</a>：重连退避、心跳与半开连接，TLS 之下的传输层问题。</li><li><a href="/host/03-communication/mqtt-sparkplug.html">MQTT 与 Sparkplug B</a>：把 TLS 套在 MQTT 会话上时的证书与重连边界。</li><li><a href="/host/07-modern/industrial-modern.html">工业协议与集成架构</a>：OPC UA 的安全通道与证书信任，和通用 TLS 是两套体系。</li><li><a href="/host/05-engineering/qt-installer-update.html">安装、签名与自动更新</a>：代码签名与 TLS 证书的信任链管理可互相参照。</li><li><a href="/host/03-communication/">返回通信与设备集成</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>IETF, <em>RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3</em>（2018，A）：握手、证书验证、会话恢复（PSK/NewSessionTicket）、0-RTT 与其重放限制、告警。<a href="https://datatracker.ietf.org/doc/html/rfc8446" target="_blank" rel="noopener">datatracker.ietf.org/doc/html/rfc8446</a></li><li>IETF, <em>RFC 9525: Service Identity in TLS</em>（2023，A）：服务端身份的参考标识、DNS-ID 与 IP-ID 的 SAN 匹配规则。<a href="https://datatracker.ietf.org/doc/html/rfc9525" target="_blank" rel="noopener">datatracker.ietf.org/doc/html/rfc9525</a></li><li>IETF, <em>RFC 5280: Internet X.509 Public Key Infrastructure Certificate and Certificate Revocation List (CRL) Profile</em>（A）：证书链、有效期、基本约束、密钥用途与吊销。<a href="https://datatracker.ietf.org/doc/html/rfc5280" target="_blank" rel="noopener">datatracker.ietf.org/doc/html/rfc5280</a></li><li>NIST, <em>SP 800-52 Rev. 2: Guidelines for the Selection, Configuration, and Use of Transport Layer Security (TLS) Implementations</em>（2019，A/B）：TLS 服务端/客户端配置、证书与客户端认证、会话恢复建议。<a href="https://csrc.nist.gov/pubs/sp/800/52/r2/final" target="_blank" rel="noopener">csrc.nist.gov</a></li><li>Python Software Foundation, <em>ssl — TLS/SSL wrapper for socket objects</em>（Python 3.12 文档，B）：<code>SSLContext</code>、<code>check_hostname</code>、<code>SSLSocket.session</code> 与 <code>session_reused</code> 的语义；Demo 行为以该实现为准。<a href="https://docs.python.org/3/library/ssl.html" target="_blank" rel="noopener">docs.python.org/3/library/ssl.html</a></li><li>工程实践（D）：证书过期、设备时钟回退与“先关校验恢复业务”来自项目复盘；Demo 的证书、主机名与票据参数为本地构造，不代表任何生产 PKI。</li></ol><p>边界说明：本文覆盖 TLS 1.3 的握手校验、mTLS、会话恢复、长连接关闭与叶证书/CA 轮换，不展开 TLS 1.2 降级、密码套件选型、DTLS、QUIC、吊销（CRL/OCSP）、HSM/TPM 集成与证书签发自动化。私有 CA、证书策略与吊销方式须服从组织 PKI 规范；不同 TLS 栈的默认校验、告警文本和恢复行为不同，上线前要在目标栈做负例与轮换演练。Demo 证书私钥公开，禁止用于生产。</p>`,39)])])}const u=e(s,[["render",a]]);export{p as __pageData,u as default};
