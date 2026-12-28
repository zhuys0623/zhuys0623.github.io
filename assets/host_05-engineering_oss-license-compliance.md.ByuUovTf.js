import{_ as o,o as e,c as n,a6 as i}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"开源许可证合规：第三方组件清单、义务矩阵与发布放行","description":"从发布前审计发现供应商 SDK 夹带 GPL 静态库切入，讲清 permissive、弱著佐权、强著佐权与商业许可的义务差异，给出组件清单、义务矩阵、CI 放行门与可运行的许可证判定 Demo。","frontmatter":{"title":"开源许可证合规：第三方组件清单、义务矩阵与发布放行","description":"从发布前审计发现供应商 SDK 夹带 GPL 静态库切入，讲清 permissive、弱著佐权、强著佐权与商业许可的义务差异，给出组件清单、义务矩阵、CI 放行门与可运行的许可证判定 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/05-engineering/oss-license-compliance.md","filePath":"host/05-engineering/oss-license-compliance.md","lastUpdated":1798321525000}'),d={name:"host/05-engineering/oss-license-compliance.md"};function r(s,t,a,u,l,L){return e(),n("div",null,[...t[0]||(t[0]=[i(`<header class="doc-head"><div class="eyebrow">HOST · 05 · 工程化与交付</div><h1>开源许可证合规：第三方组件清单、义务矩阵与发布放行</h1><p class="doc-lead">上位机交付包里通常躺着几百个第三方组件：Qt、OpenSSL、Python、协议栈、供应商 SDK，还有某个工程师从网上拷进来的小解析库。安全扫描能告诉你“有漏洞”，但许可证问的是另一件事：你有没有权利这样分发，以及分发时必须带上什么。一次发布前审计发现供应商 SDK 静态链接了 GPL 库，足以让整批发货停下来。本文把许可证合规做成可执行的清单、义务矩阵与 CI 放行门。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-ENG-OSS</span><span class="chip">维度：05 · 工程化与交付</span><span class="chip">适用：闭源/混合交付的上位机与设备软件</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>许可证义务由许可证原文决定：</strong>静态/动态链接、是否修改、是否对外分发、是否提供网络服务，都会改变义务；不要用一句“开源都能用”代替逐项判断。</li><li><strong>弱著佐权看“库”，强著佐权看“作品”：</strong>LGPL 允许闭源程序动态链接并履行替换/重链接与源码义务；GPL 静态链接进闭源发行物通常触发整体源码义务。</li><li><strong>清单要来自构建产物：</strong>只扫描源码声明会漏掉安装包里的旧 DLL、供应商二进制与传递依赖；组件名、版本、许可证、链接方式、哈希缺一不可。</li><li><strong>放行要有门与例外台账：</strong>BLOCK 项未清除不签发；REVIEW 项需要法务书面意见与到期日；每次发布重扫，义务与声明随安装包一起交付。</li></ul></div><h2 id="工程现场-发布前一周-供应商-dll-里躺着-gpl" tabindex="-1">工程现场：发布前一周，供应商 DLL 里躺着 GPL <a class="header-anchor" href="#工程现场-发布前一周-供应商-dll-里躺着-gpl" aria-label="Permalink to &quot;工程现场：发布前一周，供应商 DLL 里躺着 GPL&quot;">​</a></h2><p>某上位机 4.2 版发布前一周，按照新流程补做第三方组件审计。研发自认用得“很干净”：Qt 走 LGPL 动态链接，OpenSSL 是 Apache，Python 与 pybind11 都是宽松许可，内部解析库也是自己写的。审计人员扫了安装包所有二进制和许可证文本，在供应商提供的 <code>vendor-sdk.dll</code> 里识别出 GPL-2.0-only 的静态代码段；进一步沟通，供应商承认用了某个 GPL 解析库但“以为编译进去就看不出来”。同时，另一个自研小工具直接静态链接了 LGPL 的 libmodbus 并去掉了动态库，只留了一份 LICENSE 文本。</p><p>这不是“有没有版权声明”的问题，而是分发权利的问题。已经烧录的 300 套安装介质不能带着风险发出去：GPL 静态链接到闭源发行物，通常要求整个组合作品以 GPL 发布并附源码；LGPL 静态链接需要提供可重链接的目标文件与替换机制。两条路都不便宜。最后团队把 GPL 解析库换成 BSD 许可的 ini-parser、让供应商书面确认替换方案，把 libmodbus 改为动态链接并补齐源码与声明；发布推迟了两周。复盘时大家发现，真正的漏洞不是某个人“不懂开源”，而是流程里没有任何节点必须回答“这个二进制是从哪来的、以什么许可证进来的”。</p><h2 id="许可证谱系-宽严之间到底差什么" tabindex="-1">许可证谱系：宽严之间到底差什么 <a class="header-anchor" href="#许可证谱系-宽严之间到底差什么" aria-label="Permalink to &quot;许可证谱系：宽严之间到底差什么&quot;">​</a></h2><p>常见开源许可证大致分四类。<strong>宽松许可</strong>（MIT、BSD-2/3-Clause、Apache-2.0、ISC、PSF-2.0、Zlib）允许闭源与商业分发，主要义务是保留版权与许可文本、在分发物中附声明；Apache-2.0 还要求保留 NOTICE、标注修改，并带专利授权与终止条款（它与 GPLv3 兼容，但与 GPLv2 不兼容）。<strong>弱著佐权</strong>（LGPL-2.1/3.0、MPL-2.0）不要求你的整个程序开源，但对“库本身”有要求：LGPL 让用户能替换/重链接该库，需提供库源码或书面要约、许可文本与声明；MPL 是文件级，要求提供 MPL 覆盖文件（含修改）的源码，可与闭源代码组合分发。<strong>强著佐权</strong>（GPL-2.0/3.0、AGPL-3.0）在对外分发时要求整个衍合作品按同一许可提供源码；AGPL 还覆盖网络交互。<strong>商业/专有许可</strong>与 Source-Available 不是开源，按合同与 EULA 判断；遇到 <code>LicenseRef-*</code> 或未知许可证，默认进入法务评审，而不是放行。</p><div class="table-wrap"><table class="data"><caption>表 1 · 常见许可证的义务矩阵与典型结论（条件：闭源商业发行；最终以许可证原文与法务意见为准）</caption><thead><tr><th>许可证（SPDX 示例）</th><th>闭源分发</th><th>主要义务</th><th>静态链接</th><th>典型放行结论</th></tr></thead><tbody><tr><td>MIT / BSD-3-Clause / ISC</td><td>允许</td><td>保留版权声明与许可文本</td><td>允许</td><td>ALLOW：NOTICE</td></tr><tr><td>Apache-2.0 / PSF-2.0</td><td>允许</td><td>许可文本、NOTICE、修改声明；Apache 含专利条款</td><td>允许</td><td>ALLOW：NOTICE</td></tr><tr><td>LGPL-2.1 / LGPL-3.0</td><td>有限允许</td><td>动态链接、可替换/重链接、库源码或书面要约、声明</td><td>需可重链接目标文件，风险高</td><td>动态：ALLOW_WITH_OBLIGATIONS；静态：REVIEW</td></tr><tr><td>MPL-2.0</td><td>有限允许</td><td>MPL 文件（含修改）源码可得、许可文本、声明</td><td>允许（文件级）</td><td>ALLOW_WITH_OBLIGATIONS</td></tr><tr><td>GPL-2.0 / GPL-3.0</td><td>通常不允许</td><td>整体衍合作品按 GPL 提供源码与许可</td><td>通常不适用于闭源发行</td><td>BLOCK（或改许可/换组件）</td></tr><tr><td>AGPL-3.0</td><td>通常不允许</td><td>同 GPL，另覆盖网络交互提供源码</td><td>通常不适用于闭源发行</td><td>BLOCK（含服务端审查）</td></tr><tr><td>商业 / 专有 / 未知</td><td>按合同</td><td>EULA、再分发授权、赔偿与审计条款</td><td>按合同</td><td>REVIEW：法务与采购确认</td></tr></tbody></table></div><p>还有几个经常被忽略的维度。<strong>是否修改</strong>：修改 LGPL/MPL 库后，修改部分的源码义务会被触发，不能只交原版；<strong>是否分发</strong>：仅在组织内部使用与对外交付安装包不同，但“内部”里给客户远程部署或随设备出厂仍然是对外分发；<strong>“or later”与“only”</strong>：<code>LGPL-2.1-or-later</code> 允许选择更高版本，<code>only</code> 不允许；<strong>例外条款</strong>：<code>WITH Classpath-exception-2.0</code> 之类例外会改变义务，解析时必须保留 <code>WITH</code> 部分；<strong>双许可</strong>：Qt 的 LGPL/GPL/商业三轨、PyQt 的 GPL/商业双轨，选哪一轨决定了义务，且必须留下采购或授权证据。工具输出的许可证标识只是线索，不能替代对许可证原文、版本与适用场景的判断。</p><h2 id="组件清单-从构建产物反推-而不是靠自觉" tabindex="-1">组件清单：从构建产物反推，而不是靠自觉 <a class="header-anchor" href="#组件清单-从构建产物反推-而不是靠自觉" aria-label="Permalink to &quot;组件清单：从构建产物反推，而不是靠自觉&quot;">​</a></h2><p>可靠的清单要能回答“这个二进制里的每一段第三方代码是谁、以什么许可进来的”。输入至少包括：源码依赖清单（锁文件、包管理器清单）、构建产物（DLL、可执行文件、wheel、资源与脚本）、安装包内全部文件、供应商交付物与 EULA、内部自研组件。对于静态链接，需要 map/符号或二进制扫描识别；对于动态库，要记录文件名、版本、哈希与来源；对于 Python，要记录 wheel 版本、平台标签与随包 DLL。最好由 CI 在打安装包后生成 SBOM（如 SPDX 或 CycloneDX 格式），再与钱包/源码锁文件核对；扫描工具（ScanCode、ORT、FOSSLight 等）能识别许可证文本，但“相似度匹配”会有误判，最终结论仍要人审。</p><p>清单里建议至少这些列：组件名、版本、SPDX 标识、许可证文本路径、引入方式（静态/动态/头文件/解释型）、是否修改、是否随包分发、上游地址、SHA-256、批准的例外编号。SPDX 表达式要原样保留：<code>MIT OR GPL-2.0-only</code> 与 <code>MIT AND GPL-2.0-only</code> 含义完全不同；遇到 <code>LicenseRef-*</code> 要登记文本与评审记录。清单不是一次性文档：每次发版重建、与上次对比，新增组件必须触发审查。SPEC 与 CycloneDX 标准能提供字段与关系模型，但工具格式统一不等于合规完成。</p><p>还要提防三种“清单看起来全了”的假象。第一，<strong>声明与实物不符</strong>：源码清单写 MIT，实际拷贝进来的是带自定义限制条款的旧版本，或供应商 DLL 里静态链接了未声明的库；要拿许可证原文与二进制指纹交叉验证。第二，<strong>传递依赖漏记</strong>：Python 包、node_modules 或 Qt 插件各自带依赖，锁文件里没有不等于安装包里没有；应按“安装包内全部文件反查来源”。第三，<strong>许可证版本变化</strong>：上游从 BSD 换成 SSPL、从 Apache 换成 GPL 的情况真实存在，所以每次升级版本都要重跑判定，而不是沿用上一次的结论。对无法追溯来源的文件，先按未知许可处理并进入评审，而不是凭文件名猜测。把“谁引入、谁批准、用了什么许可”写进变更记录，比事后争论“当初是谁拷进来的”更省成本。</p><h2 id="可运行-demo-许可证策略门与发布放行" tabindex="-1">可运行 Demo：许可证策略门与发布放行 <a class="header-anchor" href="#可运行-demo-许可证策略门与发布放行" aria-label="Permalink to &quot;可运行 Demo：许可证策略门与发布放行&quot;">​</a></h2><p>下面的 Demo 对一个闭源 Windows 上位机的 10 个组件执行策略判定：宽松许可放行并记 NOTICE；LGPL 动态链接记 NOTICE、SOURCE_OFFER 与 RELINK；MPL 记源码可得；GPL 静态链接直接 BLOCK；专有 SDK 进 REVIEW。输出包括逐项结论、义务计数与发布门，并模拟把 GPL 组件替换为 BSD 许可的 ini-parser 之后的第二次判定。策略表是示例，企业应按自己的法务口径调整。</p><pre><code>PERMISSIVE = {&quot;MIT&quot;, &quot;BSD-2-Clause&quot;, &quot;BSD-3-Clause&quot;, &quot;Apache-2.0&quot;, &quot;ISC&quot;, &quot;PSF-2.0&quot;, &quot;Zlib&quot;}
LGPL = {&quot;LGPL-2.1-or-later&quot;, &quot;LGPL-3.0-only&quot;}
STRONG = {&quot;GPL-2.0-only&quot;, &quot;GPL-3.0-only&quot;, &quot;AGPL-3.0-only&quot;}

# name, version, license, linkage, modified, usage
COMPONENTS = [
    (&quot;Qt&quot;, &quot;6.8.2&quot;, &quot;LGPL-3.0-only&quot;, &quot;dynamic&quot;, False, &quot;distributed&quot;),
    (&quot;PySide6&quot;, &quot;6.8.2&quot;, &quot;LGPL-3.0-only&quot;, &quot;dynamic&quot;, False, &quot;distributed&quot;),
    (&quot;OpenSSL&quot;, &quot;3.2.1&quot;, &quot;Apache-2.0&quot;, &quot;dynamic&quot;, False, &quot;distributed&quot;),
    (&quot;Python&quot;, &quot;3.12.14&quot;, &quot;PSF-2.0&quot;, &quot;dynamic&quot;, False, &quot;distributed&quot;),
    (&quot;pybind11&quot;, &quot;2.13.6&quot;, &quot;BSD-3-Clause&quot;, &quot;header&quot;, False, &quot;distributed&quot;),
    (&quot;spdlog&quot;, &quot;1.14.1&quot;, &quot;MIT&quot;, &quot;header&quot;, False, &quot;distributed&quot;),
    (&quot;libmodbus&quot;, &quot;3.1.10&quot;, &quot;LGPL-2.1-or-later&quot;, &quot;dynamic&quot;, False, &quot;distributed&quot;),
    (&quot;open62541&quot;, &quot;1.4.0&quot;, &quot;MPL-2.0&quot;, &quot;static&quot;, False, &quot;distributed&quot;),
    (&quot;mcut&quot;, &quot;1.0&quot;, &quot;GPL-2.0-only&quot;, &quot;static&quot;, True, &quot;distributed&quot;),
    (&quot;vendor-sdk&quot;, &quot;2.4&quot;, &quot;LicenseRef-Proprietary&quot;, &quot;dynamic&quot;, False, &quot;distributed&quot;),
]

def classify(c):
    name, ver, lic, link, modified, usage = c
    if lic in PERMISSIVE:
        return &quot;ALLOW&quot;, [&quot;NOTICE&quot;]
    if lic in LGPL:
        if link == &quot;static&quot;:
            return &quot;REVIEW&quot;, [&quot;LGPL static: relinkable object files required&quot;]
        ob = [&quot;NOTICE&quot;, &quot;SOURCE_OFFER&quot;, &quot;RELINK&quot;]
        if modified:
            ob.append(&quot;MODIFIED_SOURCE&quot;)
        return &quot;ALLOW_WITH_OBLIGATIONS&quot;, ob
    if lic == &quot;MPL-2.0&quot;:
        ob = [&quot;NOTICE&quot;, &quot;SOURCE_OFFER&quot;]
        if modified:
            ob.append(&quot;MODIFIED_SOURCE&quot;)
        return &quot;ALLOW_WITH_OBLIGATIONS&quot;, ob
    if lic in STRONG:
        if usage == &quot;internal&quot;:
            return &quot;ALLOW&quot;, [&quot;NOTICE&quot;]
        return &quot;BLOCK&quot;, [&quot;strong copyleft: closed-source distribution&quot;]
    return &quot;REVIEW&quot;, [&quot;proprietary/unknown: EULA or legal review&quot;]

def gate(components):
    rows, notices, offers, relink = [], 0, 0, 0
    for c in components:
        v, ob = classify(c)
        rows.append((c, v, ob))
        if v in (&quot;ALLOW&quot;, &quot;ALLOW_WITH_OBLIGATIONS&quot;):
            notices += 1
        offers += &quot;SOURCE_OFFER&quot; in ob
        relink += &quot;RELINK&quot; in ob
    block = sum(v == &quot;BLOCK&quot; for _, v, _ in rows)
    review = sum(v == &quot;REVIEW&quot; for _, v, _ in rows)
    verdict = &quot;BLOCK&quot; if block else (&quot;REVIEW&quot; if review else &quot;ALLOW&quot;)
    return rows, verdict, block, review, notices, offers, relink

def show(title, comps):
    rows, verdict, block, review, notices, offers, relink = gate(comps)
    print(title)
    print(f&quot;{&#39;COMPONENT&#39;:17}{&#39;LICENSE&#39;:24}{&#39;LINK&#39;:9}{&#39;MOD&#39;:5}VERDICT&quot;)
    for (name, ver, lic, link, modified, _), v, ob in rows:
        label = f&quot;{name} {ver}&quot;
        print(f&quot;{label:17}{lic:24}{link:9}{&#39;yes&#39; if modified else &#39;no&#39;:5}{v} {ob}&quot;)
    print(f&quot;gate={verdict} block={block} review={review} &quot;
          f&quot;NOTICE={notices} SOURCE_OFFER={offers} RELINK={relink}&quot;)

show(&quot;PlantHost 4.2 · 发布审查（替换前）&quot;, COMPONENTS)

fixed = [c for c in COMPONENTS if c[0] != &quot;mcut&quot;]
fixed.append((&quot;ini-parser&quot;, &quot;2.1&quot;, &quot;BSD-3-Clause&quot;, &quot;static&quot;, False, &quot;distributed&quot;))
show(&quot;PlantHost 4.2 · 发布审查（mcut -&gt; ini-parser）&quot;, fixed)
</code></pre><p><strong>运行：</strong>保存为 <code>license_gate_demo.py</code>，执行 <code>python license_gate_demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>PlantHost 4.2 · 发布审查（替换前）
COMPONENT        LICENSE                 LINK     MOD  VERDICT
Qt 6.8.2         LGPL-3.0-only           dynamic  no   ALLOW_WITH_OBLIGATIONS [&#39;NOTICE&#39;, &#39;SOURCE_OFFER&#39;, &#39;RELINK&#39;]
PySide6 6.8.2    LGPL-3.0-only           dynamic  no   ALLOW_WITH_OBLIGATIONS [&#39;NOTICE&#39;, &#39;SOURCE_OFFER&#39;, &#39;RELINK&#39;]
OpenSSL 3.2.1    Apache-2.0              dynamic  no   ALLOW [&#39;NOTICE&#39;]
Python 3.12.14   PSF-2.0                 dynamic  no   ALLOW [&#39;NOTICE&#39;]
pybind11 2.13.6  BSD-3-Clause            header   no   ALLOW [&#39;NOTICE&#39;]
spdlog 1.14.1    MIT                     header   no   ALLOW [&#39;NOTICE&#39;]
libmodbus 3.1.10 LGPL-2.1-or-later       dynamic  no   ALLOW_WITH_OBLIGATIONS [&#39;NOTICE&#39;, &#39;SOURCE_OFFER&#39;, &#39;RELINK&#39;]
open62541 1.4.0  MPL-2.0                 static   no   ALLOW_WITH_OBLIGATIONS [&#39;NOTICE&#39;, &#39;SOURCE_OFFER&#39;]
mcut 1.0         GPL-2.0-only            static   yes  BLOCK [&#39;strong copyleft: closed-source distribution&#39;]
vendor-sdk 2.4   LicenseRef-Proprietary  dynamic  no   REVIEW [&#39;proprietary/unknown: EULA or legal review&#39;]
gate=BLOCK block=1 review=1 NOTICE=8 SOURCE_OFFER=4 RELINK=3
PlantHost 4.2 · 发布审查（mcut -&gt; ini-parser）
COMPONENT        LICENSE                 LINK     MOD  VERDICT
Qt 6.8.2         LGPL-3.0-only           dynamic  no   ALLOW_WITH_OBLIGATIONS [&#39;NOTICE&#39;, &#39;SOURCE_OFFER&#39;, &#39;RELINK&#39;]
PySide6 6.8.2    LGPL-3.0-only           dynamic  no   ALLOW_WITH_OBLIGATIONS [&#39;NOTICE&#39;, &#39;SOURCE_OFFER&#39;, &#39;RELINK&#39;]
OpenSSL 3.2.1    Apache-2.0              dynamic  no   ALLOW [&#39;NOTICE&#39;]
Python 3.12.14   PSF-2.0                 dynamic  no   ALLOW [&#39;NOTICE&#39;]
pybind11 2.13.6  BSD-3-Clause            header   no   ALLOW [&#39;NOTICE&#39;]
spdlog 1.14.1    MIT                     header   no   ALLOW [&#39;NOTICE&#39;]
libmodbus 3.1.10 LGPL-2.1-or-later       dynamic  no   ALLOW_WITH_OBLIGATIONS [&#39;NOTICE&#39;, &#39;SOURCE_OFFER&#39;, &#39;RELINK&#39;]
open62541 1.4.0  MPL-2.0                 static   no   ALLOW_WITH_OBLIGATIONS [&#39;NOTICE&#39;, &#39;SOURCE_OFFER&#39;]
vendor-sdk 2.4   LicenseRef-Proprietary  dynamic  no   REVIEW [&#39;proprietary/unknown: EULA or legal review&#39;]
ini-parser 2.1   BSD-3-Clause            static   no   ALLOW [&#39;NOTICE&#39;]
gate=REVIEW block=0 review=1 NOTICE=9 SOURCE_OFFER=4 RELINK=3
</code></pre><p><strong>怎么读：</strong>替换前有 10 个组件、8 个进 NOTICE、4 个需要源码可得（Qt、PySide6、libmodbus、open62541）、3 个带 RELINK（三个 LGPL 动态库）。<code>mcut 1.0</code> 是 GPL-2.0-only 且静态链接、还修改过，属于闭源发版的 BLOCK；<code>vendor-sdk 2.4</code> 的许可证不在策略表里，进入 REVIEW，必须拿到 EULA 的再分发授权或替换。发布门因此是 <code>BLOCK</code>。换成 BSD 许可的 ini-parser 后 BLOCK 清零，但 vendor-sdk 未解决，门仍是 <code>REVIEW</code>，不能自动放行。<strong>验证与改动：</strong>把 <code>libmodbus</code> 的 <code>linkage</code> 改为 <code>static</code>，会从 ALLOW_WITH_OBLIGATIONS 变 REVIEW；给 <code>open62541</code> 加 <code>modified=True</code> 会新增 MODIFIED_SOURCE；把 <code>mcut</code> 的 <code>usage</code> 改为 <code>internal</code>，策略会放行——但是否真的“仅内部”要由部署方式证明，不能靠填表自证。</p><h2 id="发布放行-把合规义务变成可交付物" tabindex="-1">发布放行：把合规义务变成可交付物 <a class="header-anchor" href="#发布放行-把合规义务变成可交付物" aria-label="Permalink to &quot;发布放行：把合规义务变成可交付物&quot;">​</a></h2><p>许可证合规的产出不只是“通过/不通过”，而是随安装包一起交付的一组东西：第三方声明文件（组件名、版本、版权、许可文本）、NOTICE 汇总、源码可得方式（下载地址或书面要约）、LGPL 库的替换/重链接说明、修改说明、例外与批准记录。对 Qt LGPL 动态链接，通常要在安装目录保留许可证文本、提供可替换的 Qt DLL 与所需源码或要约，且不能禁止用户替换；不同 Qt 版本与授权方式要求不同，须以官方许可页面与法务意见为准。对 MPL 组件，需提供 MPL 文件源码与修改说明；对 Apache 组件，保留 NOTICE 并在修改过的文件里标注。</p><div class="table-wrap"><table class="data"><caption>表 2 · 许可证义务的随包交付物、验收方式与责任角色（条件：对外分发安装包或设备镜像）</caption><thead><tr><th>交付物</th><th>适用许可证</th><th>最低内容</th><th>验收方式</th></tr></thead><tbody><tr><td>第三方声明与许可文本</td><td>ALLOW 的全部组件</td><td>组件名、版本、版权、SPDX、全文许可</td><td>安装包离线可读；逐组件与清单核对</td></tr><tr><td>NOTICE 汇总</td><td>Apache-2.0 及带 NOTICE 的组件</td><td>上游 NOTICE、修改标注</td><td>文件名与内容哈希；发版重扫比对</td></tr><tr><td>源码/书面要约</td><td>LGPL、MPL 等</td><td>获取地址或要约、对应版本源码、期限按原文</td><td>按链接实测可下载；版本与哈希一致</td></tr><tr><td>重链接说明与可替换库</td><td>LGPL（动态链接）</td><td>替换步骤、DLL 位置、目标文件或源码</td><td>干净机按文档替换后仍可启动采集</td></tr><tr><td>修改声明与修改源码</td><td>LGPL、MPL、Apache 等修改过的组件</td><td>修改点、日期、对应源码</td><td>diff 与源码包核对；版本号可追溯</td></tr><tr><td>例外与法务意见</td><td>REVIEW 与临时例外</td><td>编号、范围、批准人、到期日、补偿措施</td><td>发布门校验批准号；到期自动关闭</td></tr></tbody></table></div><p>放行门应接在 CI/发布流水线中：构建后生成或更新 SBOM，与冻结的组件清单比对；BLOCK 直接失败，REVIEW 需绑定已批准的法务评审号，否则失败；生成 NOTICE 清单并校验其覆盖所有 ALLOW 组件；对新增组件、许可证变化、版本升级高亮差异。例外必须有到期日与补偿措施，例如“供应商承诺在下一版替换，期间限制发货区域与对象”，到期自动回到阻断。每年至少做一次全量重扫与抽样人工复核，因为许可证可能随版本变化，供应商二进制也可能悄悄换版本。</p><div class="callout warn"><div class="callout-title">失效反例：动态链接了，就以为 LGPL 只剩一个声明</div><p><strong>现象：</strong>团队把 Qt 与 libmodbus 做成动态链接，安装包里附了一份 LGPL 文本，就认为合规完成。审计发现：安装包没有源码/书面要约入口，Qt 的 DLL 被重命名并移到了子目录，用户无法替换，也没有 Qt 的版权与许可声明页。</p><p><strong>根因：</strong>把义务简化成“保留许可文本”：LGPL 的可替换/重链接条件、源码可得性、声明与修改告知都缺失；同时对静态 LGPL 的另一种合规路径（只在代码库里“记着”）从未评估。</p><p><strong>整改：</strong>生成随包 NOTICE 与许可文本页；在安装目录保持库可替换并按需提供源码/书面要约；加入发布门校验；法务确认后再签署。合规不是研发一个部门的事，采购、法务、供应商管理与发布负责人要共同签字。</p></div><ol class="steps"><li><strong>建清单：</strong>从源码锁文件、安装包、DLL、wheel 与供应商交付物反推组件；记录版本、SPDX、链接方式、是否修改、哈希与来源。</li><li><strong>识别与复核：</strong>扫描许可证文本并人工复核异常项；保留 SPDX 表达式中的 OR/AND/WITH；双许可要记录选用的轨道与授权证据。</li><li><strong>套策略：</strong>按“是否分发、静态/动态、是否修改、是否网络服务”判断；BLOCK 不发布，REVIEW 走法务评审，ALLOW 也要履行声明义务。</li><li><strong>接发布门：</strong>构建后生成/更新 SBOM 并与清单比对；BLOCK 阻断；REVIEW 需批准号；新增组件与许可证变更高亮。</li><li><strong>交付义务：</strong>生成 NOTICE、许可文本、源码/书面要约入口、LGPL 重链接说明与修改声明；确保安装包与官网可查。</li><li><strong>管例外与供应商：</strong>例外有编号、范围、到期日与补偿措施；供应商 EULA 明确再分发、审计与赔偿；二进制变更要重新扫描。</li><li><strong>定期复审：</strong>每次发版重扫、每年全量复核；跟踪组件版本与许可变化；保留评审记录与培训证据。</li></ol><p>适用边界：本文是工程实践与流程建议，不构成法律意见，也不覆盖专利诉讼、商标、出口管制、数据合规等非许可证问题。许可证义务取决于具体版本、许可证原文、链接方式、修改与分发场景；SPDX 标识、工具扫描结果与本文策略表只是起点，最终结论需由法务结合合同确认。Demo 的组件、许可与结论为构造示例，未覆盖双许可、例外条款、贡献者协议与“or later”选择；真实的 SPDX 表达式解析、二进制同源分析（如静态链接识别）与 SBOM 生成需要专业工具。文中演示 CPython 3.12.14 在本机运行，输出与正文一致。</p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/07-modern/modern-toolchain.html">现代 Qt 工具链</a>：可复现构建、依赖锁定与构建血缘中的 SBOM。</li><li><a href="/host/05-engineering/build-deploy.html">构建、打包与安装</a>：运行时闭包与随包交付物。</li><li><a href="/host/06-python-mfc/pyqt-pyside.html">PyQt / PySide 工程化</a>：Qt 与 Python 绑定的许可差异。</li><li><a href="/host/05-engineering/">返回工程化与交付</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>SPDX, <em>SPDX License List</em> 与 <em>SPDX Specification 2.3</em>（开放标准，A）：许可证标识、SPDX 表达式与 SBOM 字段。<a href="https://spdx.org/licenses/" target="_blank" rel="noopener">spdx.org</a> · <a href="https://spdx.github.io/spdx-spec/v2.3/" target="_blank" rel="noopener">spdx.github.io</a></li><li>GNU Project, <em>GNU Licenses / GPL FAQ</em>（官方许可文本与解释，A）：GPLv2/v3、LGPLv2.1/v3 的再分发、链接与源码义务；具体条款以原文为准。<a href="https://www.gnu.org/licenses/gpl-faq.html" target="_blank" rel="noopener">gnu.org</a></li><li>Mozilla, <em>Mozilla Public License Version 2.0</em>（官方许可文本，A）：文件级著佐权、源码可得与声明义务。<a href="https://www.mozilla.org/en-US/MPL/2.0/" target="_blank" rel="noopener">mozilla.org</a></li><li>Apache Software Foundation, <em>Apache License, Version 2.0</em>（官方许可文本，A）：许可文本、NOTICE、修改声明与专利条款。<a href="https://www.apache.org/licenses/LICENSE-2.0" target="_blank" rel="noopener">apache.org</a></li><li>Qt Group, <em>Qt Licensing</em>（厂商官方许可说明，B）：Qt 的开源与商业许可轨道及 LGPLv3 义务概览，具体版本需核对官方页面。<a href="https://www.qt.io/licensing" target="_blank" rel="noopener">qt.io</a></li><li>OpenSSL Project, <em>OpenSSL License</em>（项目官方，A）：OpenSSL 3 的 Apache-2.0 许可与历史版本差异；引用时需按实际链接的版本确认。<a href="https://www.openssl.org/source/license.html" target="_blank" rel="noopener">openssl.org</a></li><li>工程经验（D）：供应商 SDK 夹带 GPL 静态库、LGPL 静态链接与 NOTICE 缺失等情节来自合规审计场景的合成；组件清单、版本与策略结论为演示数据，Python Demo 在本机 CPython 3.12.14 实际运行，输出与正文一致。非法律意见，真实发布前需法务复核许可证原文、链接事实与合同。</li></ol>`,29)])])}const O=o(d,[["render",r]]);export{q as __pageData,O as default};
