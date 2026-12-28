import{_ as o,o as e,c as n,a6 as i}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"工控机镜像与配置基线：Golden Image、配置漂移与回读校验","description":"从同一条 Golden Image 部署的 37 台工控机半年后漂出 11 种配置切入，讲清镜像、站点、机器身份、运行时四层模型，以及镜像制作、回读校验、漂移分级与整改闭环。","frontmatter":{"title":"工控机镜像与配置基线：Golden Image、配置漂移与回读校验","description":"从同一条 Golden Image 部署的 37 台工控机半年后漂出 11 种配置切入，讲清镜像、站点、机器身份、运行时四层模型，以及镜像制作、回读校验、漂移分级与整改闭环。","outline":[2,3]},"headers":[],"relativePath":"host/05-engineering/golden-image-baseline.md","filePath":"host/05-engineering/golden-image-baseline.md","lastUpdated":1798321525000}'),a={name:"host/05-engineering/golden-image-baseline.md"};function s(r,t,d,u,l,q){return e(),n("div",null,[...t[0]||(t[0]=[i(`<header class="doc-head"><div class="eyebrow">HOST · 05 · 工程化与交付</div><h1>工控机镜像与配置基线：Golden Image、配置漂移与回读校验</h1><p class="doc-lead">同样一条 Golden Image 部署的 37 台工控机，半年后可能漂出 11 种配置：有人加了本地管理员，有人开了 3389，有人把看门狗服务改成手动，还有人把 Defender 排除目录扩大到了整个 D 盘。镜像只管“出厂那一刻”，配置基线才管“运行期的每一天”。本文用四层模型拆开镜像、站点、机器身份与运行时，给出镜像制作与回读校验流程、漂移分级与一个可运行的基线比对器。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-ENG-IMG</span><span class="chip">维度：05 · 工程化与交付</span><span class="chip">适用：工控机镜像制作、现场部署与配置漂移治理</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>镜像与基线分开管理：</strong>Golden Image 是受版本控制的构建产物，负责“装出来一致”；配置基线负责运行期“保持住”，并用回读校验证明。</li><li><strong>把允许的差异写进基线：</strong>站点时区、显示缩放、主机名、工位号本来就会不同；把它们放进显式白名单，而不是让它们淹没真正危险的漂移。</li><li><strong>安全关键项要有一票否决：</strong>本地管理员、防火墙端口、杀软排除目录、关键服务启动类型、OS 构建号，任何一条漂移都不能只发提醒，必须限期整改或重新镜像。</li><li><strong>回读才算数：</strong>“按文档配好了”不等于“机器上是这个值”；基线哈希、差异明细与整改后复读，才是可审计的证据。</li></ul></div><h2 id="工程现场-同一条镜像-半年后-11-种配置" tabindex="-1">工程现场：同一条镜像，半年后 11 种配置 <a class="header-anchor" href="#工程现场-同一条镜像-半年后-11-种配置" aria-label="Permalink to &quot;工程现场：同一条镜像，半年后 11 种配置&quot;">​</a></h2><p>某汽车零部件产线采购了 37 台同型号工控机，出厂时统一刷了 Windows 10 22H2 加采集软件的 Golden Image，验收时任意抽查三台，桌面、服务、策略都一致。半年后一批数据开始对不上：夜班补采偶尔失效，白天有人用远程桌面进工位改参数，部分机器的 Windows 更新策略被改成每周自动重启，安全审计发现 4 台机器多了本地管理员 <code>temp_vendor</code>，防火墙放行了 3389。</p><p>逐台回读后，37 台机器出现了 11 种“事实配置”。诱因都很日常：供应商远程支持临时加管理员；操作员为复制日志把 Defender 排除目录从 <code>D:\\HostApp\\data</code> 扩到 <code>D:\\</code>；为方便打开 3389；手工排障把看门狗服务改成手动后忘了改回；还有的机器把站点缩放和主机名写进了模板。镜像没变，变的是运行期机器；没有回读与变更记录，就分不清合理现场差异与安全风险。</p><p>因此需要两层：第一层是把“装”做成可复现的镜像流水线；第二层是把“保持”做成可验证的配置基线，并允许受控的站点差异与可审计的变更。两者共同回答三个问题：一台机器应该是什么样、现在实际是什么样、差异由谁批准以及何时改回去。</p><h2 id="四层模型-镜像、站点、机器身份与运行时" tabindex="-1">四层模型：镜像、站点、机器身份与运行时 <a class="header-anchor" href="#四层模型-镜像、站点、机器身份与运行时" aria-label="Permalink to &quot;四层模型：镜像、站点、机器身份与运行时&quot;">​</a></h2><p>把所有配置混成一个大 JSON 是漂移治理失败的第一步。建议按变更频率与批准权限分四层：<strong>镜像层</strong>由发布流程控制，半年或按补丁节奏更新；<strong>站点层</strong>由现场负责人批准，例如时区、显示缩放、网络与打印；<strong>机器身份层</strong>允许每台不同，例如主机名、工位号、IP、授权绑定；<strong>运行时层</strong>每次回读都变，例如运行时长、磁盘可用空间、温度与最后启动时间，只做趋势监控，不参与快照比对。基线由前三层中“应当固定”的部分组成，运行时层与机器身份从哈希中排除。</p><div class="table-wrap"><table class="data"><caption>表 1 · 配置四层模型：变更频率、所有权与哈希口径（条件：产线工控机，单站点或多站点共用一条镜像）</caption><thead><tr><th>层</th><th>典型内容</th><th>变化频率</th><th>是否进基线哈希</th><th>批准权</th></tr></thead><tbody><tr><td>镜像层</td><td>OS 构建号、驱动、运行库、应用版本、默认策略、服务与防火墙</td><td>月度/季度</td><td>是（核心）</td><td>发布负责人 + 安全评审</td></tr><tr><td>站点层</td><td>时区、显示缩放、语言、网络与打印机、站点策略</td><td>部署时/变更时</td><td>允许项用基线值归一；其余进哈希</td><td>现场负责人</td></tr><tr><td>机器身份</td><td>主机名、工位号、IP、License 指纹</td><td>部署/换机时</td><td>否；单独建台账</td><td>现场 + 资产系统</td></tr><tr><td>运行时</td><td>运行时长、磁盘空间、温度、最后启动、进程 PID</td><td>秒到分钟</td><td>否；只做指标与告警</td><td>自动采集</td></tr></tbody></table></div><p>白名单要窄且有到期日。站点允许 125% 缩放是合理的，允许任意注册表写入就不是；临时给供应商开管理员可以是一个有到期日的例外，不能变成永久本地管理员。每条例外记录“字段、期望值、原因、批准人、到期日”，到期后回读仍存在即升级为 CRITICAL。这样，现场合理的差异不会被误报淹没，而真正的风险项可以用一票否决规则处理。</p><h2 id="golden-image-流水线-把-装出来-做成可复现" tabindex="-1">Golden Image 流水线：把“装出来”做成可复现 <a class="header-anchor" href="#golden-image-流水线-把-装出来-做成可复现" aria-label="Permalink to &quot;Golden Image 流水线：把“装出来”做成可复现&quot;">​</a></h2><p>Windows 侧的经典流水线是“参考机定制 → Sysprep 通用化 → WinPE 下捕获 → 部署 → specialize 与首次启动脚本 → 回读验收”。参考机可在审核模式安装驱动、运行库、上位机与默认策略；完成后执行 <code>sysprep.exe /generalize /oobe /shutdown</code> 去掉机器特定信息并关机；再用 WinPE 启动维护机，通过 DISM 捕获系统分区为 WIM（或按场景使用 FFU）；部署端用应答文件完成计算机名、区域、站点配置与首次启动脚本。Microsoft 的 Sysprep 文档明确说明：要把镜像用于不同计算机，即使硬件相同，也必须配合 <code>/generalize</code>；捕获前不要重新开机，否则通用化失效，要重走流程。</p><p>镜像必须是“构建产物”而不是“一台被手工改过的样机”。建议每次构建产出：<code>image_id</code>（含版本与日期）、OS 构建号与 UBR、驱动与运行库清单、上位机与固件版本、默认策略导出、镜像文件哈希、已知偏差与验证记录；镜像与基线一起进入制品库，现场只允许按版本号取用。更新节奏上，每月安全补丁可以走“镜像增量补丁 + 季度重制”的策略：逐台打补丁更快，但会积累差异；重制镜像更一致，但需要停线窗口与重新验证。用回读数据衡量“镜像老化”：同一镜像部署超过 N 个月后，漂移率与补丁缺口是否超阈值。典型量级：局域网重装一台约 20–40 分钟，补丁与配置收敛约 5–15 分钟——这些是规划窗口的估算，需按镜像体积、磁盘与网络实测。</p><p>Sysprep 的坑也要写进流程：镜像不能带已加入域的机器状态（除非按域重定向流程处理），通用化后可能需重新注入硬件驱动；反复通用化可能触发次数或激活限制，需按 Windows 版本与授权核实；首次启动脚本必须幂等；不要在已部署的生产机上再通用化。对不能重装的机器，保留“修复安装 + 配置收敛”的退路并记录降级路径。</p><h2 id="回读校验-差异要能分级、能定位、能闭环" tabindex="-1">回读校验：差异要能分级、能定位、能闭环 <a class="header-anchor" href="#回读校验-差异要能分级、能定位、能闭环" aria-label="Permalink to &quot;回读校验：差异要能分级、能定位、能闭环&quot;">​</a></h2><p>基线不落在“配置文档”里，而落在可机器比对的清单里。回读项至少覆盖：OS 构建号与 UBR、本地管理员组、防火墙放行端口、Defender 排除目录、关键服务启动类型、更新延迟与自动重启策略、电源计划、审计策略、计划任务、启动项、默认浏览器/协议关联。采集端将原始值归一为稳定 JSON（排序键、统一类型、数组排序），再对基线值做规范化：站点允许项用基线值覆盖，机器身份与运行时字段剔除，其余字段参与 SHA-256。这样得到“应然指纹”和“实然指纹”；指纹不等时，用字段级 diff 给出具体差异。</p><p>分级按影响而不是按“谁改的”：<strong>CRITICAL</strong> 是安全与可用性一票否决项，如本地管理员新增、防火墙新增远程端口、Defender 排除扩大、关键服务被禁用或改手动、OS 构建号落后超过补丁窗口；<strong>WARN</strong> 是策略与体验类，如更新延迟、电源计划、打印服务；<strong>INFO</strong> 是白名单内的站点差异与机器身份变化。自动判定应输出机器可读的退出码与逐项结果，便于接巡检与工单；自动“修复”要谨慎：把差异悄悄改回去不留痕，等于失去发现问题来源的机会。</p><div class="table-wrap"><table class="data"><caption>表 2 · 配置漂移分级、响应时限与验证方式（条件：每日回读；安全关键项不适用宽限期）</caption><thead><tr><th>级别</th><th>示例</th><th>默认响应</th><th>整改后验证</th></tr></thead><tbody><tr><td>CRITICAL</td><td>新增本地管理员；放行 3389；Defender 排除 D:\\；看门狗服务改 manual</td><td>24 小时内隔离/整改；无法解释则重装</td><td>回读差异清零；关键项逐项核对；留变更单</td></tr><tr><td>WARN</td><td>更新延迟从 30 天改 7 天；电源计划改 balanced；Spooler 启用</td><td>72 小时内确认；列入周报</td><td>复读一致或批准为白名单</td></tr><tr><td>INFO</td><td>显示缩放 100→125；主机名/工位号；时区变化</td><td>仅记录与资产台账核对</td><td>与站点允许表和资产系统一致</td></tr><tr><td>基线过期</td><td>镜像层比当前发布基线落后两个版本</td><td>排入下一个窗口重制或补丁</td><td>回读版本号达到当前基线</td></tr></tbody></table></div><p>回读还应区分“单机漂移”和“基线本身错了”。如果 37 台中有 30 台都出现同一 WARN，可能是镜像或站点模板漏了配置，而不是操作员乱改；此时应先评审并发布新基线，再回读确认，而不是批量覆盖。任何基线变更都要走版本控制：新基线号、变更理由、影响面、评审人、生效时间；站点允许项与临时例外同样有版本和到期日。若没有变更记录，回读器越勤，越可能把正确的运维动作报成事故。</p><h2 id="可运行-demo-规范化、指纹与漂移分级" tabindex="-1">可运行 Demo：规范化、指纹与漂移分级 <a class="header-anchor" href="#可运行-demo-规范化、指纹与漂移分级" aria-label="Permalink to &quot;可运行 Demo：规范化、指纹与漂移分级&quot;">​</a></h2><p>Demo 把一台工控机的基线配置与现场配置放在两个字典里，先按四层模型归一化（站点允许项、机器身份、运行时），再算规范 JSON 的 SHA-256 指纹与字段级 diff，按关键字段分级并输出退出码；最后模拟把 4 个 CRITICAL 与 3 个 WARN 恢复为基线值后的回读比对。代码只依赖标准库，可把字段清单换成从注册表、GPO 导出或采集脚本读取。</p><pre><code>import copy
import hashlib
import json

BASE = {
    &quot;image_id&quot;: &quot;IMG-WIN10-2026.12&quot;, &quot;os_build&quot;: &quot;19045.4529&quot;,
    &quot;language&quot;: &quot;zh-CN&quot;,
    &quot;defender_exclusions&quot;: [&quot;D:\\\\HostApp\\\\data&quot;, &quot;D:\\\\HostApp\\\\logs&quot;],
    &quot;local_admins&quot;: [&quot;Administrator&quot;, &quot;ops&quot;],
    &quot;services&quot;: {&quot;HostAgentSvc&quot;: &quot;auto&quot;, &quot;WinDefend&quot;: &quot;auto&quot;, &quot;Spooler&quot;: &quot;disabled&quot;},
    &quot;firewall_allow&quot;: [502, 8080], &quot;updates_defer_days&quot;: 30,
    &quot;power_plan&quot;: &quot;high-performance&quot;, &quot;dpi_scale&quot;: 100,
    &quot;timezone&quot;: &quot;China Standard Time&quot;, &quot;hostname&quot;: &quot;IMG-TEMPLATE&quot;,
    &quot;station_id&quot;: &quot;TEMPLATE&quot;, &quot;uptime_s&quot;: 0, &quot;free_disk_gb&quot;: 0,
}
SITE_ALLOWED = [&quot;dpi_scale&quot;, &quot;timezone&quot;]
IDENTITY = [&quot;hostname&quot;, &quot;station_id&quot;]
VOLATILE = [&quot;uptime_s&quot;, &quot;free_disk_gb&quot;]

OBSERVED = {
    &quot;image_id&quot;: &quot;IMG-WIN10-2026.12&quot;, &quot;os_build&quot;: &quot;19045.4529&quot;,
    &quot;language&quot;: &quot;zh-CN&quot;,
    &quot;defender_exclusions&quot;: [&quot;D:\\\\HostApp\\\\data&quot;, &quot;D:\\\\HostApp\\\\logs&quot;, &quot;D:\\\\&quot;],
    &quot;local_admins&quot;: [&quot;Administrator&quot;, &quot;ops&quot;, &quot;temp_vendor&quot;],
    &quot;services&quot;: {&quot;HostAgentSvc&quot;: &quot;manual&quot;, &quot;WinDefend&quot;: &quot;auto&quot;, &quot;Spooler&quot;: &quot;auto&quot;},
    &quot;firewall_allow&quot;: [502, 8080, 3389], &quot;updates_defer_days&quot;: 7,
    &quot;power_plan&quot;: &quot;balanced&quot;, &quot;dpi_scale&quot;: 125,
    &quot;timezone&quot;: &quot;China Standard Time&quot;, &quot;hostname&quot;: &quot;LINE-03-PC07&quot;,
    &quot;station_id&quot;: &quot;ST-07&quot;, &quot;uptime_s&quot;: 1843200, &quot;free_disk_gb&quot;: 63,
}

def canonical(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(&quot;,&quot;, &quot;:&quot;))

def fingerprint(obj):
    return hashlib.sha256(canonical(obj).encode(&quot;utf-8&quot;)).hexdigest()

def normalized(observed, baseline):
    obj = copy.deepcopy(observed)
    notes = []
    for k in SITE_ALLOWED:
        if obj.get(k) != baseline.get(k):
            notes.append((&quot;INFO&quot;, k, baseline.get(k), obj.get(k), &quot;站点允许&quot;))
            obj[k] = baseline.get(k)
    for k in IDENTITY:
        if obj.get(k) != baseline.get(k):
            notes.append((&quot;INFO&quot;, k, baseline.get(k), obj.get(k), &quot;机器身份&quot;))
        obj.pop(k, None)
    for k in VOLATILE:
        obj.pop(k, None)
    return obj, notes

def flatten(obj, prefix=&quot;&quot;):
    out = {}
    for k, v in obj.items():
        key = f&quot;{prefix}.{k}&quot; if prefix else k
        if isinstance(v, dict):
            out.update(flatten(v, key))
        else:
            out[key] = v
    return out

def diff(base, obs):
    b, o = flatten(base), flatten(obs)
    return [(k, b.get(k), o.get(k)) for k in sorted(set(b) | set(o))
            if b.get(k) != o.get(k)]

base_norm = {k: v for k, v in copy.deepcopy(BASE).items()
             if k not in IDENTITY + VOLATILE}
obs_norm, info_notes = normalized(OBSERVED, BASE)
base_fp, obs_fp = fingerprint(base_norm), fingerprint(obs_norm)
print(f&quot;image baseline: {BASE[&#39;image_id&#39;]}&quot;)
print(f&quot;image layer sha256[:16] = {base_fp[:16]}&quot;)
print(f&quot;observed normalized sha256[:16] = {obs_fp[:16]}&quot;)
print(f&quot;fingerprint match = {base_fp == obs_fp}&quot;)

rows = diff(base_norm, obs_norm)
CRITICAL_KEYS = {&quot;defender_exclusions&quot;, &quot;local_admins&quot;, &quot;firewall_allow&quot;,
                 &quot;services.HostAgentSvc&quot;, &quot;os_build&quot;, &quot;image_id&quot;}
findings = []
for key, b, o in rows:
    findings.append((&quot;CRITICAL&quot; if key in CRITICAL_KEYS else &quot;WARN&quot;, key, b, o))

print(f&quot;drift findings: {len(rows)}&quot;)
for sev, key, b, o in findings:
    if key in (&quot;local_admins&quot;, &quot;defender_exclusions&quot;, &quot;firewall_allow&quot;):
        detail = f&quot;added {[x for x in o if x not in b]}&quot;
    else:
        detail = f&quot;{b} -&gt; {o}&quot;
    print(f&quot;  [{sev}] {key}: {detail}&quot;)
for sev, key, b, o, note in info_notes:
    print(f&quot;  [{sev}] {key}: {b} -&gt; {o} ({note})&quot;)
ignored = [k for k in VOLATILE if OBSERVED.get(k) != BASE.get(k)]
print(f&quot;  [IGNORED] {&#39;, &#39;.join(ignored)}&quot;)

crit = sum(1 for f in findings if f[0] == &quot;CRITICAL&quot;)
warn = sum(1 for f in findings if f[0] == &quot;WARN&quot;)
exit_code = 2 if crit else (1 if warn else 0)
print(f&quot;verdict: {&#39;DRIFT_CRITICAL&#39; if crit else (&#39;DRIFT_WARN&#39; if warn else &#39;IN_BASELINE&#39;)} &quot;
      f&quot;(critical={crit}, warn={warn}, info={len(info_notes)}), exit={exit_code}&quot;)

fixed = copy.deepcopy(OBSERVED)
for key in [&quot;defender_exclusions&quot;, &quot;local_admins&quot;, &quot;firewall_allow&quot;,
            &quot;updates_defer_days&quot;, &quot;power_plan&quot;]:
    fixed[key] = copy.deepcopy(BASE[key])
fixed[&quot;services&quot;][&quot;HostAgentSvc&quot;] = &quot;auto&quot;
fixed[&quot;services&quot;][&quot;Spooler&quot;] = &quot;disabled&quot;
fixed_norm, _ = normalized(fixed, BASE)
print(f&quot;after remediation: match={fingerprint(fixed_norm) == base_fp}, &quot;
      f&quot;remaining={len(diff(base_norm, fixed_norm))}&quot;)
</code></pre><p><strong>运行：</strong>保存为 <code>image_baseline_demo.py</code>，执行 <code>python image_baseline_demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>image baseline: IMG-WIN10-2026.12
image layer sha256[:16] = 8e10de4ad15327b7
observed normalized sha256[:16] = dc4bee1c0f1d98b4
fingerprint match = False
drift findings: 7
  [CRITICAL] defender_exclusions: added [&#39;D:\\\\&#39;]
  [CRITICAL] firewall_allow: added [3389]
  [CRITICAL] local_admins: added [&#39;temp_vendor&#39;]
  [WARN] power_plan: high-performance -&gt; balanced
  [CRITICAL] services.HostAgentSvc: auto -&gt; manual
  [WARN] services.Spooler: disabled -&gt; auto
  [WARN] updates_defer_days: 30 -&gt; 7
  [INFO] dpi_scale: 100 -&gt; 125 (站点允许)
  [INFO] hostname: IMG-TEMPLATE -&gt; LINE-03-PC07 (机器身份)
  [INFO] station_id: TEMPLATE -&gt; ST-07 (机器身份)
  [IGNORED] uptime_s, free_disk_gb
verdict: DRIFT_CRITICAL (critical=4, warn=3, info=3), exit=2
after remediation: match=True, remaining=0
</code></pre><p><strong>怎么读：</strong>归一化后基线指纹 <code>8e10de4ad15327b7</code> 与现场 <code>dc4bee1c0f1d98b4</code> 不等，差异是 4 个 CRITICAL、3 个 WARN 与 3 个 INFO：Defender 排除扩大、3389 放行、多出本地管理员、看门狗服务改手动，Spooler、更新延迟与电源计划也被改。结论 <code>DRIFT_CRITICAL</code>、退出码 2；恢复 7 项后指纹一致、剩余差异 0。<strong>验证与改动：</strong>把 <code>dpi_scale</code> 移出 <code>SITE_ALLOWED</code> 会变成 WARN；把 <code>hostname</code> 加回哈希则每台指纹都不同——白名单要按“变更所有权”设计。</p><h2 id="整改与闭环-重装、收敛与变更控制" tabindex="-1">整改与闭环：重装、收敛与变更控制 <a class="header-anchor" href="#整改与闭环-重装、收敛与变更控制" aria-label="Permalink to &quot;整改与闭环：重装、收敛与变更控制&quot;">​</a></h2><p>发现漂移后按“能否解释、能否收敛、风险多大”处置。CRITICAL 且无批准的变更，优先隔离并评估影响：24 小时内能收敛的，按基线逐项恢复并回读；无法确认来源的（未知管理员、来源不明的计划任务），直接重新镜像并轮换相关凭据，保留原始日志供审计。WARN 可走变更单：现场确有需要就把新值写进下一版基线或站点白名单，否则 72 小时内恢复。INFO 只做台账同步；若缩放或时区出现台账外变化，仍需确认资产登记是否滞后。</p><p>收敛方式有代价顺序：<strong>重装</strong>最彻底但停线久、要备份并恢复现场标定；<strong>策略推送</strong>（GPO、DSC、配置管理工具）快，但只覆盖已声明项，推错会批量制造漂移；<strong>手工恢复</strong>适合少量机器，必须记变更单。回读清单外的自启动、浏览器扩展、远程工具与驱动版本永远发现不了，建议每季度做一次抽样审计，对照进程、服务、计划任务与已安装软件。</p><div class="callout warn"><div class="callout-title">失效反例：“临时”管理员开了半年</div><p><strong>现象：</strong>供应商排障时给 4 台机器临时加本地管理员，工单写“用完删除”但无人跟踪；半年后审计发现账号仍在，其中一台还设了自动登录。回读只能看到“管理员多了一个”，看不到它为什么存在。</p><p><strong>根因：</strong>例外没有到期日与审批记录，巡检只有抽查、没有周期任务。</p><p><strong>整改：</strong>例外登记字段、批准人与到期日，到期未清自动升级为 CRITICAL 并通知责任人；每日回读，把终端数、CD 与失败率纳入周报；季度抽检未声明的启动项与服务。临时账号用后即删，不能靠记忆。</p></div><ol class="steps"><li><strong>定义四层与所有权：</strong>列出镜像层、站点层、机器身份与运行时字段，逐项写明是否进哈希、谁批准、变更频率。</li><li><strong>制作可复现镜像：</strong>参考机定制、Sysprep 通用化、WinPE 捕获、应答文件与首次启动脚本；为镜像编号并记录版本、哈希、驱动与验证结果。</li><li><strong>冻结配置基线：</strong>从镜像与策略导出生成基线 JSON；站点允许项与机器身份白名单显式列出；临时例外带到期日。</li><li><strong>实现回读：</strong>采集实际值并归一化；按字段级 diff 输出 CRITICAL/WARN/INFO 与退出码；回读动作本身不得修改配置。</li><li><strong>分级响应：</strong>CRITICAL 24 小时内隔离或收敛，无法解释则重装；WARN 72 小时内确认；INFO 与资产台账核对。</li><li><strong>整改并复读：</strong>任何恢复、补丁或基线变更后重新回读；基线变更走版本与审批；不要静默覆盖现场以掩盖原因。</li><li><strong>周期审计与度量：</strong>每日回读、每周趋势、每月抽检未声明项；跟踪漂移率、按期收敛率、重装比例与例外到期率；达到阈值就重制镜像或收紧策略。</li></ol><p>适用边界：本文针对 Windows 工控机的镜像与配置基线，Linux 可迁移分层与回读思想，但工具链不同。文中重装与补丁耗时是规划用的经验量级，不是实测承诺；Sysprep/激活/域加入的限制随 Windows 版本、授权与硬件变化，需按微软文档和实测核实。Demo 用构造字典代表配置，未覆盖真实注册表/GPO/服务的读取与 ACL；正式部署要处理采集权限、敏感字段（密码、密钥）不入基线、断网缓存与回读完整性。配置基线不能替代安全基线加固、漏洞管理与终端检测。</p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/05-engineering/build-deploy.html">构建、打包与安装</a>：运行时闭包、安装形态与干净机器矩阵。</li><li><a href="/host/05-engineering/qt-installer-update.html">安装器、签名与自动更新</a>：镜像与安装包版本如何进入发布通道。</li><li><a href="/host/01-foundation/qt-config-migration.html">配置、默认值与迁移</a>：应用自身的配置分层与迁移。</li><li><a href="/host/05-engineering/">返回工程化与交付</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Microsoft Learn, <em>Sysprep Command-Line Options</em>（官方文档，A）：<code>/generalize</code> 去掉机器特定信息，镜像捕获前与 OOBE 的关系及注意事项。<a href="https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/sysprep-command-line-options?view=windows-11" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>DISM Image Management Command-Line Options</em>（官方文档，A）：<code>/Capture-Image</code>、<code>/Apply-Image</code> 等 WIM/FFU 捕获与应用命令。<a href="https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/dism-image-management-command-line-options-s14?view=windows-11" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>Microsoft Security Compliance Toolkit</em> 与 <em>Windows security baselines</em>（官方工具与基线，A）：下载、比较、测试与编辑 Microsoft 推荐的安全配置基线。<a href="https://learn.microsoft.com/en-us/windows/security/operating-system-security/device-management/windows-security-configuration-framework/security-compliance-toolkit-10" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>NIST, <em>SP 800-53 Rev. 5, CM-2 Baseline Configuration</em>（政府标准，A）：配置基线的建立、评审、更新与变更控制要求；可作为配置管理流程的对照。<a href="https://csrc.nist.gov/pubs/sp/800/53/r5/upd1/final" target="_blank" rel="noopener">csrc.nist.gov</a></li><li>CIS, <em>CIS Benchmarks</em>（行业基准，B）：Windows 终端安全配置的共识基线，适合与 Microsoft 安全基线合并裁剪；版本与适用范围需按项目核实。<a href="https://www.cisecurity.org/cis-benchmarks" target="_blank" rel="noopener">cisecurity.org</a></li><li>工程经验（D）：37 台工控机漂出 11 种配置、临时管理员与排除目录扩大等来自现场治理场景的合成；Demo 配置为构造值，CPython 3.12.14 实际运行，输出与正文一致。未验证真实注册表/GPO 采集、域环境策略优先级与 Windows 版本差异；生产前需按实际镜像与授权复核。</li></ol>`,34)])])}const f=o(a,[["render",s]]);export{c as __pageData,f as default};
