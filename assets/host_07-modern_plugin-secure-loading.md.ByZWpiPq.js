import{_ as e,o,c as r,a6 as n}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"插件加载与安全边界：签名、版本与崩溃隔离","description":"在插件接口之外补上信任链：清单签名、文件哈希、ABI 与权限校验、加载前验证与崩溃隔离。用 Ed25519 签名的可运行 Demo 演示八个准入与隔离用例，并说明进程沙箱能做什么、不能做什么。","frontmatter":{"title":"插件加载与安全边界：签名、版本与崩溃隔离","description":"在插件接口之外补上信任链：清单签名、文件哈希、ABI 与权限校验、加载前验证与崩溃隔离。用 Ed25519 签名的可运行 Demo 演示八个准入与隔离用例，并说明进程沙箱能做什么、不能做什么。","outline":[2,3]},"headers":[],"relativePath":"host/07-modern/plugin-secure-loading.md","filePath":"host/07-modern/plugin-secure-loading.md","lastUpdated":1798101588000}'),d={name:"host/07-modern/plugin-secure-loading.md"};function a(i,t,s,u,c,l){return o(),r("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">上位机 · 07 现代架构与框架</div><h1>插件加载与安全边界：签名、版本与崩溃隔离</h1><p class="doc-lead">插件化让现场可以增加协议、报表与算法，不必每次发版；但它同时把“谁可以执行代码”这个问题交给了加载器。插件目录可写、清单只验版本、哈希只覆盖主 DLL（Dynamic-Link Library，动态链接库）、崩溃发生在主进程里，任何一条都足以让一个插件拖垮整个客户现场。本文在插件接口之外补上信任链：清单签名、文件白名单、ABI 与权限准入、加载前验证、进程隔离与熔断，并用一个可运行的八用例 Demo 把门禁跑一遍。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MOD-PLUGIN</span><span class="chip">维度：07 · 插件、安全与隔离</span><span class="chip tone-brand">基线：Qt 6.5 LTS · Windows x64 · Ed25519 清单签名</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><h2 id="工程现场-一个-官方插件-把客户现场变成了入口" tabindex="-1">工程现场：一个“官方插件”，把客户现场变成了入口 <a class="header-anchor" href="#工程现场-一个-官方插件-把客户现场变成了入口" aria-label="Permalink to &quot;工程现场：一个“官方插件”，把客户现场变成了入口&quot;">​</a></h2><p>一台检测设备的上位机支持第三方协议插件：合作伙伴把插件压缩包放进 <code>plugins/</code> 目录，主程序启动时扫描并加载。插件目录在 <code>ProgramData</code> 下，安装包为了“方便现场升级”给它留了写权限，标准用户可写。早期加载器只检查 <code>plugin.json</code> 里的版本号与入口文件名，够用就好。直到一次安全审计：工程师在客户现场把插件包解压覆盖，替换了主程序里的插件文件，主程序照常加载，进程拥有与主程序相同的文件与网络权限。</p><p>更隐蔽的一次发生在上线前测试：安全团队只替换了插件目录里的一个辅助库文件，主插件的哈希与版本完全正确，加载器也没有报错——因为清单里只列了主插件文件，辅助库是按同目录搜索顺序被加载的。两次问题指向同一个事实：<strong>插件化解决的是扩展性，不是可信性</strong>。只要加载器无法回答“这份代码由谁签发、是否被改动、是否兼容、能做什么”，插件就会成为绕过主程序发布流程的侧门。</p><p>本文讨论的是加载链的安全边界，而不是插件接口设计本身；接口、注册与生命周期可先读<a href="/host/07-modern/plugin-architecture.html">插件架构与动态加载</a>。下面按“签名与清单 → ABI 与权限 → 隔离与熔断 → 可运行 Demo → 失效边界”的顺序展开，目标是把“信任”拆成可以逐项验证、可以失败关闭、可以审计的步骤。</p><h2 id="直觉模型-加载前回答四个问题" tabindex="-1">直觉模型：加载前回答四个问题 <a class="header-anchor" href="#直觉模型-加载前回答四个问题" aria-label="Permalink to &quot;直觉模型：加载前回答四个问题&quot;">​</a></h2><p>把插件加载想成机场安检：不是“看起来像乘客就放行”，而是逐项核对身份、行李内容、登机牌与可携带物品。加载器在把控制权交给插件之前，应回答四个问题。谁签的：清单是否由受信任的发布者密钥签发，密钥是否在允许集合内、是否被吊销。内容是否完整：清单列出的每个文件是否存在、哈希是否匹配、是否有未列出的文件夹带。是否兼容：API（Application Programming Interface，应用编程接口）主版本是否与宿主一致、所需宿主版本是否满足、ABI/运行时是否匹配。被允许做什么：插件声明的权限是否在宿主策略允许范围内，运行在什么隔离级别。</p><p>四个问题对应四种失败策略。签名或哈希不对，应当“拒绝加载，连代码都别导入”；ABI 或宿主版本不满足，应当“拒绝并给出可读原因”，而不是碰运气加载；权限越界，应当“拒绝安装或要求用户授权”；运行时崩溃或超时，应当“隔离、禁用、保留现场，宿主继续运行”。最忌讳的是“先加载，出异常再捕获”——恶意插件在导入阶段就可以执行任意代码，捕获异常来不及；进程内崩溃（例如访问违例）也不能被 C++ 异常机制接住。</p><div class="table-wrap"><table class="data"><caption>表 1 · 插件加载的准入问题与验证证据（条件：宿主使用独立的更新/插件签名密钥；插件包由发布系统生成并可离线分发）</caption><thead><tr><th>准入问题</th><th>验证证据</th><th>失败时动作</th><th>它不保证什么</th></tr></thead><tbody><tr><td>谁签的</td><td>清单签名；<code>kid</code> 对应受信任公钥；吊销/宽限期状态</td><td>拒绝加载，记录 <code>unknown_key</code>/<code>bad_signature</code></td><td>发布者不会写出有漏洞或有后门的代码</td></tr><tr><td>内容是否完整</td><td>清单内每个文件的 SHA-256；白名单文件集合；入口路径约束</td><td>拒绝加载，记录 <code>hash_mismatch</code>/<code>unexpected_file</code></td><td>同目录未列出的依赖不会被加载（需额外约束）</td></tr><tr><td>是否兼容</td><td>API 主版本、最低宿主版本、构建/ABI 标识</td><td>拒绝并提示升级宿主或插件</td><td>相同版本号的插件行为一定兼容</td></tr><tr><td>被允许做什么</td><td>权限清单与宿主允许集合；用户授权记录</td><td>拒绝或降权；运行时能力按授权注入</td><td>声明的权限会被真正限制（需要进程/OS 级沙箱）</td></tr><tr><td>运行是否稳定</td><td>独立进程、超时、退出码、重启/熔断记录</td><td>隔离并禁用；宿主继续运行</td><td>插件不会耗尽磁盘、网络或用户数据</td></tr></tbody></table></div><h2 id="签名与清单-先签清单-再让清单约束文件" tabindex="-1">签名与清单：先签清单，再让清单约束文件 <a class="header-anchor" href="#签名与清单-先签清单-再让清单约束文件" aria-label="Permalink to &quot;签名与清单：先签清单，再让清单约束文件&quot;">​</a></h2><p>正确的签名对象不是“每个文件各签一次”，而是“一个清单 + 清单覆盖文件哈希”。清单包含插件 ID、版本、API 主版本、最低宿主版本、入口、权限、<code>kid</code> 与文件哈希表；发布者用私钥对清单的原始字节做签名，签名保存为分离文件 <code>manifest.sig</code>（或嵌入清单的外部信封）。宿主只内置公钥与 <code>kid</code> 映射，不保存私钥；验证时先用公钥验清单签名，再按清单逐文件核对哈希，任何一步失败都停止。这样，文件哈希本身也被签名保护，攻击者无法同时改文件与改哈希。</p><p>签名算法可用 Ed25519（RFC 8032 定义的 Edwards 曲线签名）或 ECDSA（Elliptic Curve Digital Signature Algorithm）等非对称方案；Qt/C++ 可借助系统加密库、OpenSSL 或专门的签名库实现，关键是“宿主只信任公钥”。用 HMAC（Hash-based Message Authentication Code）之类的对称方案做“签名”不适合作为发布者身份证明：验证方必须持有同一个密钥，等于把签发能力分发给了每个客户端；一旦某台机器泄露，全部客户端都可被伪造更新。Demo 使用 Ed25519 与 32 字节测试种子，生产私钥必须放在 HSM（Hardware Security Module，硬件安全模块）或离线签名机中，构建流水线只能请求“签名服务”而不能导出私钥。</p><p>清单的字段要少而强制。入口路径必须是包内相对路径，拒绝绝对路径、<code>..</code>、符号链接与多余层级；文件集合要严格白名单，出现清单未列出的可执行文件/库应拒绝，而不是忽略；哈希覆盖所有会被加载或执行的代码与资源。还应包含构建标识或协议版本，方便定位“同一个版本号不同构建”的问题。清单的序列化方式要固定（字段排序、UTF-8、无多余空白），或者至少“签名字节就是磁盘上的原始字节”，避免重排导致验签失败。</p><pre><code>
{
  &quot;id&quot;: &quot;acme.demo.plugin&quot;,
  &quot;version&quot;: &quot;1.4.0&quot;,
  &quot;api_major&quot;: 2,
  &quot;min_host&quot;: &quot;2.4.0&quot;,
  &quot;entry&quot;: &quot;plugin.py&quot;,
  &quot;permissions&quot;: [&quot;serial:read&quot;],
  &quot;files&quot;: {
    &quot;plugin.py&quot;: &quot;11a823ee1d5bd79f8281bf2501e41e07ecb13fd4c85d01213bb07d449fc00c0b&quot;
  },
  &quot;kid&quot;: &quot;acme-2026&quot;
}
</code></pre><p>上例中 <code>manifest.json</code> 与 <code>manifest.sig</code> 是分离的；<code>manifest.sig</code> 是对 <code>manifest.json</code> 原始字节的 Ed25519 签名。Demo 的 <code>verify_package()</code> 先验证 <code>kid</code> 与签名，再检查入口、API 主版本、最低宿主版本与权限，最后逐文件比对哈希并拒绝多余文件。这个顺序有讲究：<strong>在文件哈希校验之前，先验证清单签名</strong>；否则攻击者可以随意重写哈希表。反过来，签名通过后也不能只信任清单：清单声称的文件可能与磁盘上的不一致，必须实际读取文件重算。</p><div class="table-wrap"><table class="data"><caption>表 2 · 插件清单字段与校验规则（条件：单宿主、版本化插件包；字段名可按项目调整，但校验语义应保留）</caption><thead><tr><th>字段</th><th>示例</th><th>校验规则</th><th>失败码示例</th></tr></thead><tbody><tr><td><code>kid</code></td><td><code>acme-2026</code></td><td>必须存在于宿主信任公钥集；轮换期允许新旧并行</td><td><code>unknown_key</code></td></tr><tr><td>签名 <code>manifest.sig</code></td><td>64 字节 Ed25519</td><td>对清单原始字节验签；签名不覆盖签名自身</td><td><code>bad_signature</code></td></tr><tr><td><code>id</code>/<code>version</code></td><td><code>acme.demo.plugin</code> / <code>1.4.0</code></td><td>与安装记录一致；升级/降级按策略处理</td><td><code>id_mismatch</code>/<code>downgrade_blocked</code></td></tr><tr><td><code>api_major</code></td><td><code>2</code></td><td>必须等于宿主支持的 API 主版本</td><td><code>abi_major</code></td></tr><tr><td><code>min_host</code></td><td><code>2.4.0</code></td><td>宿主版本按语义化版本比较，不低于该值</td><td><code>host_too_old</code></td></tr><tr><td><code>entry</code></td><td><code>plugin.py</code></td><td>包内相对路径，无 <code>..</code>、无绝对路径、在文件表内</td><td><code>bad_entry</code></td></tr><tr><td><code>permissions</code></td><td><code>[&quot;serial:read&quot;]</code></td><td>所有权限都在宿主允许集合内；记录授予与拒绝</td><td><code>permission_not_allowed</code></td></tr><tr><td><code>files</code></td><td>文件名 → SHA-256</td><td>逐文件存在、非符号链接、哈希一致；拒绝未列出文件</td><td><code>hash_mismatch</code>/<code>unexpected_file</code></td></tr></tbody></table></div><h2 id="abi、版本与权限-版本兼容不是比较字符串" tabindex="-1">ABI、版本与权限：版本兼容不是比较字符串 <a class="header-anchor" href="#abi、版本与权限-版本兼容不是比较字符串" aria-label="Permalink to &quot;ABI、版本与权限：版本兼容不是比较字符串&quot;">​</a></h2><p>版本兼容要拆成 API 与 ABI（Application Binary Interface，应用二进制接口）两层。API 是插件看到的主机接口（函数、事件、数据结构语义）；ABI 是二进制层面的调用约定、结构体布局、名称修饰、异常与 RTTI（Run-Time Type Information，运行时类型信息）处理。C++ 插件如果没有稳定的 C ABI，换编译器、换 STL（Standard Template Library，标准模板库）、换 Qt 版本或打开不同的编译选项都可能导致二进制不兼容；Qt 自己的插件机制通过 IID（Interface Identifier）与元数据做发现，但仍要求插件与宿主使用兼容的 Qt 构建。最稳妥的做法是定义窄的 C ABI 或版本化的接口层，让插件只在边界处与宿主交互；对 Qt 插件，则把 Qt 版本、编译器与构建配置纳入准入检查，不能只看一个 <code>api_major</code>。</p><p>Demo 只演示最基础的一条：<code>api_major</code> 必须等于宿主支持的 2，且 <code>min_host</code> 不高于宿主 2.5.0。这条检查要做成“失败关闭”：读不到清单、字段缺失、版本字符串非法，都拒绝加载，不能默认放行。版本号比较要按语义化版本规则（主.次.修订），不要用字符串比较——字符串比较会让 <code>1.10.0</code> 小于 <code>1.9.0</code>，也会把带前缀的版本排错。若需要兼容多个 API 主版本，宿主应同时暴露多套接口并按版本分派，而不是让插件在运行时探测结构体大小。</p><p>权限要区分“声明”和“执行”。Demo 的 <code>permissions</code> 只是准入清单：宿主拒绝未知权限，并把授予的权限作为数据传给插件；这能防止误配，但不能阻止插件直接调用 <code>open()</code> 或 <code>socket()</code> 越权——Python 插件继承了进程的全部权限。生产上若权限边界是硬要求，必须把插件放进受限进程或沙箱：Windows 可用 AppContainer、受限令牌、Job Objects 限制资源，并通过 IPC（Inter-Process Communication，进程间通信）只暴露被授权的服务；Linux 可用容器、seccomp 等。声明式权限用于“告知与准入”，真正的强制在 OS 层；两者都要有，且测试要覆盖越权尝试。</p><div class="table-wrap"><table class="data"><caption>表 3 · 版本/ABI 与权限的常见组合（条件：插件可与主程序同版本发布或独立升级；具体兼容矩阵需按产品维护）</caption><thead><tr><th>情形</th><th>判断</th><th>处理</th><th>说明</th></tr></thead><tbody><tr><td>API 主版本不同</td><td>不兼容</td><td>拒绝加载，提示升级宿主或插件</td><td>次版本可做向后兼容；主版本变更必须显式迁移</td></tr><tr><td>插件 <code>min_host</code> 高于宿主</td><td>宿主太旧</td><td>拒绝加载，提示升级宿主</td><td>不要通过“忽略版本”强行加载</td></tr><tr><td>同 Qt 主版本、不同编译器/ABI</td><td>可能不兼容</td><td>按构建标识拒绝；C++ 插件尤其严格</td><td>Qt 插件还依赖 IID 与 Qt 构建；以官方文档与构建矩阵为准</td></tr><tr><td>权限在允许集合内但属高风险</td><td>需用户授权</td><td>显式确认、最小化授予、记录审计</td><td>例如网络、文件写入、设备控制；默认不授予</td></tr><tr><td>权限不在允许集合</td><td>策略不允许</td><td>拒绝安装或运行；提示管理员</td><td>Demo 的 <code>fs:write</code> 即属此类</td></tr><tr><td>清单缺字段/版本格式非法</td><td>无法判定</td><td>失败关闭，记录原因</td><td>默认拒绝，不猜测意图</td></tr></tbody></table></div><h2 id="崩溃隔离-进程边界、超时与熔断" tabindex="-1">崩溃隔离：进程边界、超时与熔断 <a class="header-anchor" href="#崩溃隔离-进程边界、超时与熔断" aria-label="Permalink to &quot;崩溃隔离：进程边界、超时与熔断&quot;">​</a></h2><p>插件在宿主进程内运行，任何段错误、无限递归、内存耗尽都会拖垮主程序；“捕获异常”只能处理后抛的 C++ 异常，接不住访问违例，也无法安全恢复被破坏的堆。对高可靠上位机，第三方插件应运行在独立进程：插件宿主负责加载与协议转换，主程序只通过稳定的 IPC 调用它，并设置请求超时、资源上限与崩溃计数。进程隔离的代价是 IPC 序列化、状态同步与部署复杂度；收益是“一个插件崩了，主程序还能保存数据、显示告警、继续用其它插件”。</p><p>进程隔离要做成一个受控的监督循环：主程序通过命名管道或本地 socket 发送“调用请求”，插件进程返回“结果/错误”；超时后杀掉进程、记录退出码、把该插件标记为隔离并暂停后续调用；持续失败进入熔断（circuit breaker），显示“插件不可用，已禁用”，而不是无限重启。重启要有退避，避免每崩溃一次就立刻拉起把磁盘和日志打满；重启后要重建会话状态，不能假设上一次调用还在。对会修改设备状态的插件，还要在隔离后确认设备处于安全状态，并决定是否禁止自动重启。</p><p>需要强调：<strong>签名只能证明发布者身份与包完整性，不能证明插件行为安全</strong>。一个合法发布者可能被攻破，插件也可能有漏洞或后门；进程隔离与权限约束是给“可信但可能出错”的代码设边界，而不是替代代码审查与发布治理。Demo 用子进程 + 超时 + 显式协议演示隔离的基本形态，没有启用 AppContainer/Job Object 级别的限制，也没有做内存与文件系统配额；这些属于生产化的下一步，不能从 Demo 的“宿主还活着”推断出“沙箱已经完成”。</p><div class="callout warn"><div class="callout-title">先验证，后执行</div><p>哈希校验、签名验签、路径检查与权限检查必须在导入插件代码之前完成。只要代码先导入，插件在顶层语句里就可以执行任意操作；这时再发现清单不对已经晚了。加载器的流程应当是“只读解析清单 → 验签 → 校验文件 → 复制隔离快照 → 启动进程/导入入口”，每一步失败都应停止。</p></div><h2 id="可运行-demo-八个准入与隔离用例" tabindex="-1">可运行 Demo：八个准入与隔离用例 <a class="header-anchor" href="#可运行-demo-八个准入与隔离用例" aria-label="Permalink to &quot;可运行 Demo：八个准入与隔离用例&quot;">​</a></h2><p>Demo 只依赖 Python 标准库与 <code>cryptography</code>：用 Ed25519 对清单原始字节签名；宿主只持有公钥；<code>verify_package()</code> 按 <code>kid</code>、签名、入口、API 主版本、最低宿主版本、权限、文件白名单的顺序校验；<code>run_plugin()</code> 把已校验文件复制到临时快照目录，用 <code>python -I</code> 子进程加载，配有 1.2 秒超时与退出码检查。八个用例分别验证：正常包、代码被改、清单被改、ABI 主版本不符、申请未授权权限、入口路径穿越、进程崩溃退出、进程挂起超时。测试私钥是从固定种子生成的演示密钥，生产不可这样使用。运行环境为 Python 3.12.14、<code>cryptography</code> 51.0.1，2026-12-24。</p><pre><code>
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass
from pathlib import Path, PurePosixPath

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey

HOST_VERSION = (2, 5, 0)
HOST_API_MAJOR = 2
ALLOWED_PERMISSIONS = {&quot;serial:read&quot;, &quot;telemetry:write&quot;}
KID = &quot;acme-2026&quot;
# Demo-only deterministic key seed. A real publisher key lives in an HSM or offline signer.
PRIVATE = Ed25519PrivateKey.from_private_bytes(bytes(range(32)))
PUBLIC = PRIVATE.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)

GOOD_SRC = (
    &quot;def run(payload):\\n&quot;
    &quot;    if &#39;serial:read&#39; not in payload.get(&#39;granted&#39;, []):\\n&quot;
    &quot;        raise PermissionError(&#39;serial:read not granted&#39;)\\n&quot;
    &quot;    return {&#39;ok&#39;: True, &#39;device&#39;: payload[&#39;device&#39;], &#39;reading&#39;: 12.34}\\n&quot;
)
CRASH_SRC = &quot;import os\\ndef run(payload):\\n    os._exit(3)\\n&quot;
HANG_SRC = &quot;import time\\ndef run(payload):\\n    time.sleep(5)\\n    return {&#39;ok&#39;: True}\\n&quot;

RUNNER = (
    &quot;import importlib.util, json, sys\\n&quot;
    &quot;spec = importlib.util.spec_from_file_location(&#39;plugin&#39;, sys.argv[1])\\n&quot;
    &quot;mod = importlib.util.module_from_spec(spec)\\n&quot;
    &quot;spec.loader.exec_module(mod)\\n&quot;
    &quot;out = mod.run(json.loads(sys.argv[2]))\\n&quot;
    &quot;print(&#39;__PLUGIN_RESULT__&#39; + json.dumps(out))\\n&quot;
)


class VerifyError(Exception):
    def __init__(self, code):
        super().__init__(code)
        self.code = code


@dataclass
class Verified:
    plugin_id: str
    version: str
    entry: str
    permissions: list
    files: dict


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def build_package(root, source, *, entry=&quot;plugin.py&quot;, api_major=2, permissions=(&quot;serial:read&quot;,), tamper_code=False, edit_manifest=False):
    root.mkdir(parents=True, exist_ok=True)
    (root / &quot;plugin.py&quot;).write_text(source, encoding=&quot;utf-8&quot;)
    files = {&quot;plugin.py&quot;: sha256((root / &quot;plugin.py&quot;).read_bytes())}
    if entry != &quot;plugin.py&quot;:
        files[entry] = &quot;0&quot; * 64
    manifest = {
        &quot;id&quot;: &quot;acme.demo.plugin&quot;,
        &quot;version&quot;: &quot;1.4.0&quot;,
        &quot;api_major&quot;: api_major,
        &quot;min_host&quot;: &quot;2.4.0&quot;,
        &quot;entry&quot;: entry,
        &quot;permissions&quot;: list(permissions),
        &quot;files&quot;: files,
        &quot;kid&quot;: KID,
    }
    raw = json.dumps(manifest, sort_keys=True, separators=(&quot;,&quot;, &quot;:&quot;)).encode(&quot;utf-8&quot;)
    (root / &quot;manifest.json&quot;).write_bytes(raw)
    (root / &quot;manifest.sig&quot;).write_bytes(PRIVATE.sign(raw))
    if tamper_code:
        with (root / &quot;plugin.py&quot;).open(&quot;a&quot;, encoding=&quot;utf-8&quot;) as fh:
            fh.write(&quot;\\n# backdoored after signing\\n&quot;)
    if edit_manifest:
        edited = json.loads(raw)
        edited[&quot;version&quot;] = &quot;9.9.9&quot;
        (root / &quot;manifest.json&quot;).write_bytes(json.dumps(edited, sort_keys=True, separators=(&quot;,&quot;, &quot;:&quot;)).encode(&quot;utf-8&quot;))
    return root


def verify_package(pkg, trusted_keys):
    raw_manifest = (pkg / &quot;manifest.json&quot;).read_bytes()
    sig = (pkg / &quot;manifest.sig&quot;).read_bytes()
    manifest = json.loads(raw_manifest)
    kid = manifest.get(&quot;kid&quot;)
    pub = trusted_keys.get(kid)
    if pub is None:
        raise VerifyError(&quot;unknown_key&quot;)
    try:
        pub.verify(sig, raw_manifest)
    except InvalidSignature:
        raise VerifyError(&quot;bad_signature&quot;)
    entry = manifest.get(&quot;entry&quot;, &quot;&quot;)
    pure = PurePosixPath(entry)
    if pure.is_absolute() or &quot;..&quot; in pure.parts or len(pure.parts) != 1 or entry not in manifest.get(&quot;files&quot;, {}):
        raise VerifyError(&quot;bad_entry&quot;)
    if manifest.get(&quot;api_major&quot;) != HOST_API_MAJOR:
        raise VerifyError(&quot;abi_major&quot;)
    if tuple(int(x) for x in manifest.get(&quot;min_host&quot;, &quot;0.0.0&quot;).split(&quot;.&quot;)) &gt; HOST_VERSION:
        raise VerifyError(&quot;host_too_old&quot;)
    if not set(manifest.get(&quot;permissions&quot;, [])) &lt;= ALLOWED_PERMISSIONS:
        raise VerifyError(&quot;permission_not_allowed&quot;)
    allowed_extra = {&quot;manifest.json&quot;, &quot;manifest.sig&quot;}
    present = {p.name for p in pkg.iterdir() if p.is_file()}
    if present != set(manifest[&quot;files&quot;]) | allowed_extra:
        raise VerifyError(&quot;unexpected_file&quot;)
    verified_bytes = {}
    for rel, digest in manifest[&quot;files&quot;].items():
        path = pkg / rel
        if path.is_symlink() or not path.is_file():
            raise VerifyError(&quot;bad_file&quot;)
        data = path.read_bytes()
        if sha256(data) != digest:
            raise VerifyError(&quot;hash_mismatch&quot;)
        verified_bytes[rel] = data
    return Verified(manifest[&quot;id&quot;], manifest[&quot;version&quot;], entry, manifest[&quot;permissions&quot;], verified_bytes)


def run_plugin(pkg, payload, timeout=1.2):
    snap = Path(tempfile.mkdtemp(prefix=&quot;plugin-snap-&quot;))
    try:
        entry = snap / pkg.entry
        entry.write_bytes(pkg.files[pkg.entry])
        env = {k: os.environ[k] for k in (&quot;SYSTEMROOT&quot;, &quot;TEMP&quot;, &quot;TMP&quot;) if k in os.environ}
        env[&quot;PYTHONIOENCODING&quot;] = &quot;utf-8&quot;
        t0 = time.perf_counter()
        try:
            proc = subprocess.run(
                [sys.executable, &quot;-I&quot;, &quot;-c&quot;, RUNNER, str(entry), json.dumps(payload)],
                capture_output=True, text=True, timeout=timeout, env=env, cwd=str(snap),
            )
        except subprocess.TimeoutExpired:
            return {&quot;state&quot;: &quot;QUARANTINED&quot;, &quot;reason&quot;: &quot;timeout&quot;, &quot;ms&quot;: (time.perf_counter() - t0) * 1000}
        ms = (time.perf_counter() - t0) * 1000
        if proc.returncode != 0:
            return {&quot;state&quot;: &quot;QUARANTINED&quot;, &quot;reason&quot;: f&quot;exit={proc.returncode}&quot;, &quot;ms&quot;: ms}
        for line in proc.stdout.splitlines():
            if line.startswith(&quot;__PLUGIN_RESULT__&quot;):
                return {&quot;state&quot;: &quot;LOADED&quot;, &quot;result&quot;: json.loads(line[len(&quot;__PLUGIN_RESULT__&quot;):]), &quot;ms&quot;: ms}
        return {&quot;state&quot;: &quot;QUARANTINED&quot;, &quot;reason&quot;: &quot;bad_protocol&quot;, &quot;ms&quot;: ms}
    finally:
        shutil.rmtree(snap, ignore_errors=True)


def main():
    work = Path(tempfile.mkdtemp(prefix=&quot;hostb-plugins-&quot;))
    try:
        trusted = {KID: Ed25519PublicKey.from_public_bytes(PUBLIC)}
        print(&quot;trusted kid =&quot;, KID, &quot;pub =&quot;, PUBLIC.hex()[:16] + &quot;...&quot;)
        cases = []
        cases.append((&quot;valid package&quot;, build_package(work / &quot;good&quot;, GOOD_SRC)))
        cases.append((&quot;tampered plugin.py&quot;, build_package(work / &quot;tamper&quot;, GOOD_SRC, tamper_code=True)))
        cases.append((&quot;manifest edited&quot;, build_package(work / &quot;edit&quot;, GOOD_SRC, edit_manifest=True)))
        cases.append((&quot;ABI major 3&quot;, build_package(work / &quot;abi&quot;, GOOD_SRC, api_major=3)))
        cases.append((&quot;fs:write requested&quot;, build_package(work / &quot;perm&quot;, GOOD_SRC, permissions=(&quot;serial:read&quot;, &quot;fs:write&quot;))))
        cases.append((&quot;entry ../escape.py&quot;, build_package(work / &quot;path&quot;, GOOD_SRC, entry=&quot;../escape.py&quot;)))
        cases.append((&quot;crash os._exit(3)&quot;, build_package(work / &quot;crash&quot;, CRASH_SRC)))
        cases.append((&quot;hang 5 s&quot;, build_package(work / &quot;hang&quot;, HANG_SRC)))
        tally = {&quot;LOADED&quot;: 0, &quot;REJECTED&quot;: 0, &quot;QUARANTINED&quot;: 0}
        for name, pkg in cases:
            try:
                verified = verify_package(pkg, trusted)
            except VerifyError as exc:
                tally[&quot;REJECTED&quot;] += 1
                print(f&quot;{name:&lt;22s} REJECTED   code={exc.code}  imported=False&quot;)
                continue
            out = run_plugin(verified, {&quot;device&quot;: &quot;DMM-01&quot;, &quot;granted&quot;: verified.permissions})
            tally[out[&quot;state&quot;]] += 1
            if out[&quot;state&quot;] == &quot;LOADED&quot;:
                print(f&quot;{name:&lt;22s} LOADED     result={out[&#39;result&#39;]}  {out[&#39;ms&#39;]:.0f} ms&quot;)
            else:
                print(f&quot;{name:&lt;22s} QUARANTINED reason={out[&#39;reason&#39;]}  host_alive=True  {out[&#39;ms&#39;]:.0f} ms&quot;)
        print(&quot;summary:&quot;, tally, &quot;host_alive=True&quot;)
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下。正常包在约 31 ms 内加载并返回读数；篡改 <code>plugin.py</code> 在导入前被 <code>hash_mismatch</code> 拒绝；改清单版本后验签失败（<code>bad_signature</code>）；API 主版本 3 被 <code>abi_major</code> 拒绝；申请 <code>fs:write</code> 被 <code>permission_not_allowed</code> 拒绝；入口 <code>../escape.py</code> 被 <code>bad_entry</code> 拒绝；崩溃插件以退出码 3 结束，宿主记为 <code>QUARANTINED</code> 并继续运行；挂起插件在约 1.2 秒后被超时终止，宿主同样不受影响。五个被拒绝的用例打印 <code>imported=False</code>，强调“没有导入过任何插件代码”。</p><pre><code>
trusted kid = acme-2026 pub = 03a107bff3ce10be...
valid package          LOADED     result={&#39;ok&#39;: True, &#39;device&#39;: &#39;DMM-01&#39;, &#39;reading&#39;: 12.34}  31 ms
tampered plugin.py     REJECTED   code=hash_mismatch  imported=False
manifest edited        REJECTED   code=bad_signature  imported=False
ABI major 3            REJECTED   code=abi_major  imported=False
fs:write requested     REJECTED   code=permission_not_allowed  imported=False
entry ../escape.py     REJECTED   code=bad_entry  imported=False
crash os._exit(3)      QUARANTINED reason=exit=3  host_alive=True  27 ms
hang 5 s               QUARANTINED reason=timeout  host_alive=True  1210 ms
summary: {&#39;LOADED&#39;: 1, &#39;REJECTED&#39;: 5, &#39;QUARANTINED&#39;: 2} host_alive=True
</code></pre><p>验证方式：把 <code>trusted</code> 里的公钥换掉，确认正常包也报 <code>bad_signature</code>；把 <code>api_major</code> 改成 2、<code>min_host</code> 改成 2.5.0，确认正常加载；把 <code>files</code> 中某项哈希改掉一个字符，确认 <code>hash_mismatch</code>；把 <code>entry</code> 改成绝对路径，确认 <code>bad_entry</code>；在 <code>run_plugin</code> 里把超时改成 0.1 秒，确认正常包也可能超时并进入隔离。注意正常包的耗时（31 ms）与超时用例（约 1.2 s）不是基准，只说明子进程启动与超时控制在工作。</p><p>Demo 的验证顺序有一个细节：验签通过后读取文件、复制到快照、再在子进程里导入快照文件。这避免了“验完又被替换”的一段时间窗（TOCTOU，Time-of-Check to Time-of-Use，检查时与使用时不一致）在 Demo 内被直接利用；生产上仍要把插件包放到只有管理员/安装器可写的目录，并在复制后再次核对哈希或使用只读挂载。Demo 也没有真正限制 Java/AppContainer 级别的系统调用，插件若主动联网仍可联网；它证明的是加载前门禁与进程级崩溃隔离，不是完整沙箱。</p><h2 id="失效反例-只哈希主-dll-同目录的-helper-被替换" tabindex="-1">失效反例：只哈希主 DLL，同目录的 helper 被替换 <a class="header-anchor" href="#失效反例-只哈希主-dll-同目录的-helper-被替换" aria-label="Permalink to &quot;失效反例：只哈希主 DLL，同目录的 helper 被替换&quot;">​</a></h2><p><strong>现象</strong>：安全团队在客户现场只替换了插件目录下的 <code>helper.dll</code>，主插件 <code>plugin.dll</code> 的版本号、清单哈希与签名都正确，宿主启动后加载成功；抓包显示插件在初始化时读取了额外的串口数据并发往外部地址。宿主日志里没有任何拒绝记录，因为加载器只校验了清单列出的 <code>plugin.dll</code>，<code>helper.dll</code> 不在清单里。</p><p><strong>根因</strong>：第一，清单的文件白名单不完整，只列了“入口文件”而没有覆盖所有随包分发的库与资源；第二，加载器没有拒绝“未列出的同目录文件”，也没有检查加载完成后实际映射进进程的模块列表；第三，插件目录对标准用户可写，而 Windows 加载器在搜索依赖时可能把插件目录纳入搜索路径，导致未校验的同名库被加载。签名与哈希本身都“有效”，但它们覆盖的范围没有包含实际被执行的代码。</p><p><strong>验证</strong>：在测试机用 Process Monitor 或类似工具观察插件加载时的 DLL 路径，确认 <code>helper.dll</code> 来自插件目录；把 <code>helper.dll</code> 替换成一个导出同名函数、写日志的测试库，确认宿主行为变化；检查清单的 <code>files</code> 是否包含该库，确认加载器有没有检查未列出文件。再查插件目录 ACL（Access Control List，访问控制列表）与安装器写入权限，验证标准用户是否能改。</p><p><strong>对策</strong>：清单白名单必须覆盖所有随包文件与可执行模块，加载器拒绝清单之外的文件（至少拒绝可执行/库文件，最好全量白名单）；插件安装到仅管理员可写的目录，标准用户只读；加载时使用完整路径或受控搜索目录，Windows 上显式设置 <code>SetDefaultDllDirectories</code>/<code>AddDllDirectory</code> 等安全搜索策略，并避免依赖当前目录与 <code>PATH</code>；加载后核对实际模块路径与签名。发布流程要把“未列文件”与“依赖完整性”纳入测试用例，不能只测主文件被篡改。</p><h2 id="发布、吊销与运维边界" tabindex="-1">发布、吊销与运维边界 <a class="header-anchor" href="#发布、吊销与运维边界" aria-label="Permalink to &quot;发布、吊销与运维边界&quot;">​</a></h2><p>密钥管理是插件信任链的根。发布私钥放在离线签名机或 HSM，签名操作与构建解耦；宿主只带公钥与 <code>kid</code> 映射；轮换期允许新旧公钥并行，但每个 <code>kid</code> 要有生效与退役时间。私钥泄露时，需要能通过应用更新或带外方式移除对应公钥并吊销受影响版本；如果客户端完全离线，吊销只能靠新策略包与现场运维，不能假设“联网校验”总是可用。信任公钥的更新本身也要被签名与审计，否则攻击者只需替换信任根。</p><p>运行时治理同样重要：记录插件的安装、升级、启用、拒绝、隔离与卸载事件；记录每次加载的 <code>kid</code>、清单 ID/版本、哈希与权限授予；对高风险权限做定期复核；出问题时能一键禁用指定插件、回退到上一版、导出诊断包。灰度发布与回滚沿用更新策略：先小范围验证再扩大，保留上一版插件与清单；不要在同一时刻既换信任根又上新插件版本，否则故障归因会非常困难。对第三方插件，还要约定安全响应渠道与漏洞披露流程，并在合同中明确支持窗口与撤销权。</p><h2 id="插件准入评审清单" tabindex="-1">插件准入评审清单 <a class="header-anchor" href="#插件准入评审清单" aria-label="Permalink to &quot;插件准入评审清单&quot;">​</a></h2><ol class="steps"><li><strong>签名对象</strong>：清单的原始字节被 Ed25519/ECDSA 等非对称密钥签名；宿主只存公钥与 <code>kid</code>；签名覆盖文件哈希表。</li><li><strong>文件白名单</strong>：清单覆盖所有随包代码与资源；加载器拒绝未列出文件；入口无路径穿越、无符号链接。</li><li><strong>验证顺序</strong>：先验签再校验文件；在导入任何插件代码前失败；验完复制到受控快照，避免 TOCTOU。</li><li><strong>版本与 ABI</strong>：API 主版本、最低宿主版本、Qt/编译器/构建标识逐项校验；不兼容时失败关闭。</li><li><strong>权限</strong>：声明权限在宿主允许集合内；高风险权限需授权与审计；真正边界由受限进程/系统沙箱强制。</li><li><strong>崩溃隔离</strong>：第三方插件在独立进程运行；超时终止、退出码检查、崩溃回退与熔断；重启有退避。</li><li><strong>防夹带</strong>：同目录同名 DLL 劫持、未列 helper、替换资源文件三类用例都要测；加载后核对实际模块路径。</li><li><strong>密钥与运维</strong>：私钥不落构建机；轮换/吊销有演练；安装/启用/拒绝/隔离有审计；可一键禁用与回退。</li></ol><h2 id="相关页面" tabindex="-1">相关页面 <a class="header-anchor" href="#相关页面" aria-label="Permalink to &quot;相关页面&quot;">​</a></h2><ul class="rel-links"><li><a href="/host/07-modern/plugin-architecture.html">插件架构与动态加载</a>：Qt 插件机制、接口设计、生命周期与版本协商的基础篇。</li><li><a href="/host/05-engineering/security-update.html">安全、授权与升级</a>：更新链、防篡改、防降级与凭据边界。</li><li><a href="/host/05-engineering/qt-installer-update.html">安装器、签名与自动更新</a>：发布侧签名、清单与信任根轮换。</li><li><a href="/host/04-data/threading.html">线程、事件循环与跨线程投递</a>：进程内并发与隔离的边界。</li><li><a href="/host/07-modern/index.html">现代架构与框架</a>：本页所在章节的阅读顺序。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>Qt Group, <em>How to Create Qt Plugins</em> 与 <em>QPluginLoader Class</em>（官方文档，A）：Qt 插件的元数据、IID、加载与版本匹配机制。 <a href="https://doc.qt.io/qt-6/plugins-howto.html" target="_blank" rel="noopener">doc.qt.io</a> · <a href="https://doc.qt.io/qt-6/qpluginloader.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>IETF, <em>RFC 8032: Edwards-Curve Digital Signature Algorithm (EdDSA)</em>（标准规范，A）：Ed25519 的参数、签名与验证规则。 <a href="https://www.rfc-editor.org/rfc/rfc8032" target="_blank" rel="noopener">rfc-editor.org</a></li><li>Microsoft Learn, <em>Dynamic-Link Library Search Order</em> 与 <em>Dynamic-Link Library Security</em>（官方文档，A）：Windows 的 DLL 搜索顺序、安全搜索策略与加载加固建议。 <a href="https://learn.microsoft.com/windows/win32/dlls/dynamic-link-library-search-order" target="_blank" rel="noopener">learn.microsoft.com</a> · <a href="https://learn.microsoft.com/windows/win32/dlls/dynamic-link-library-security" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>Job Objects</em>（官方文档，A）：进程组资源限制、超时与终止机制，可用于插件进程的隔离与配额。 <a href="https://learn.microsoft.com/windows/win32/procthread/job-objects" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>The Update Framework, <em>TUF Specification</em>（工程指南，B）：元数据角色分离、签名、密钥轮换与防重放的设计参考。 <a href="https://theupdateframework.io/" target="_blank" rel="noopener">theupdateframework.io</a></li><li>OpenSSF, <em>SLSA: Supply-chain Levels for Software Artifacts</em>（工程框架，B）：构建来源、完整性证明与供应链安全的分级思路。 <a href="https://slsa.dev/" target="_blank" rel="noopener">slsa.dev</a></li><li>工程经验与本次可复算 Demo（D）：插件目录可写与 helper DLL 被替换为匿名化安全审计场景；Demo 的 8 个用例、<code>LOADED 1 / REJECTED 5 / QUARANTINED 2</code>、31 ms 与 1.2 s 超时等为本机 2026-12-24 的实际运行结果，不是性能基准。</li></ol><p>截至 2026-12，上述 Qt、Microsoft 与加密标准文档以各发布机构当前版本为准；Qt 插件机制、Windows 加载策略与沙箱能力随系统与版本变化，上线前请在目标系统与所用库版本上复测，并以官方文档为准。Demo 使用演示密钥与进程级隔离，未启用 AppContainer/Job Object 等系统沙箱；任何生产环境的权限边界都应以安全评估与测试为准。</p>`,48)])])}const m=e(d,[["render",a]]);export{q as __pageData,m as default};
