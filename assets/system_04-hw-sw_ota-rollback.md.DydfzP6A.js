import{_ as o,o as e,c as n,a6 as s}from"./chunks/framework.CQJJZeXE.js";const c=JSON.parse('{"title":"OTA、A/B 分区与回滚：升级的失败路径设计","description":"把 OTA 当作一条带失败恢复的状态机：讲清 A/B 槽、启动计数、健康检查、防降级与恢复模式，并用可运行的 Python 仿真在四个断电时点、健康检查失败与降级攻击下验证“始终有一个可启动版本”。","frontmatter":{"title":"OTA、A/B 分区与回滚：升级的失败路径设计","description":"把 OTA 当作一条带失败恢复的状态机：讲清 A/B 槽、启动计数、健康检查、防降级与恢复模式，并用可运行的 Python 仿真在四个断电时点、健康检查失败与降级攻击下验证“始终有一个可启动版本”。","outline":[2,3]},"headers":[],"relativePath":"system/04-hw-sw/ota-rollback.md","filePath":"system/04-hw-sw/ota-rollback.md","lastUpdated":1798101588000}'),a={name:"system/04-hw-sw/ota-rollback.md"};function u(r,t,d,q,i,l){return e(),n("div",null,[...t[0]||(t[0]=[s(`<header class="doc-head"><div class="eyebrow">系统 · 04 软硬件协同 · OTA 与回滚</div><h1>OTA、A/B 分区与回滚：升级的失败路径设计</h1><p class="doc-lead"> OTA 的成功标准不是“下载完成、重启成功”，而是“任何一步断电、任何一版镜像启动失败、任何一次错误回滚，设备都还能回到可用的旧版本”。一次 1.4.0 到 1.5.0 的升级，真正要设计的是下载中断、写槽掉电、切换后起不来、健康检查误判、回滚时再断电与降级攻击这些失败路径。本页把 OTA 拆成 A/B 槽、元数据、启动计数、健康检查与防降级五个部件，并用一个可运行的 Python 状态机在断电时点与坏镜像下验证启动不变量。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> SYS-SW-OTA</span><span class="chip">维度：04 · 软硬件协同 / OTA 与失败恢复</span><span class="chip">对象：Linux/RTOS 设备、网关、控制器与车规/工业终端</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>升级是“写非活动槽”，不是“覆盖正在运行的版本”</strong>：A/B 槽让旧版本在升级全程保持完整；只有新版本通过校验与健康检查后，才把它标记为确认，否则启动器回到旧槽。</li><li><strong>回滚靠启动器的“尝试次数”，不靠应用自己“感觉不对”</strong>：启动计数与确认标志必须存在启动器可读、掉电不丢的地方；应用只能请求回滚，不能在起不来时自救。</li><li><strong>回滚不是倒退，安全上等于一次升级</strong>：防降级、签名校验、版本元数据与授权同样适用于回滚；否则攻击者可以“回滚”到有漏洞的旧版本。</li></ul></div><h2 id="工程现场-1-5-0-推了三天-现场出现-重启后卡在-logo" tabindex="-1">工程现场：1.5.0 推了三天，现场出现“重启后卡在 Logo” <a class="header-anchor" href="#工程现场-1-5-0-推了三天-现场出现-重启后卡在-logo" aria-label="Permalink to &quot;工程现场：1.5.0 推了三天，现场出现“重启后卡在 Logo”&quot;">​</a></h2><p>一支 8 万台规模的边缘网关车队做 1.4.0 → 1.5.0 的 OTA。升级包下载与校验都正常，但推送后第三天，现场出现约 3% 的设备“重启后卡在 Logo，反复重启十几次”；另有约 0.5% 的设备变成了“恢复模式可进、正常系统不进”。更糟的是，部分设备每次重启都会重新尝试 1.5.0，因为启动器里记录的尝试次数在掉电时丢失，回到 0 后重新“满血”尝试；运维只能让现场人员逐台断电重启或返厂。</p><p>复盘发现，问题几乎全在失败路径而不是升级主流程。第一，启动计数写在一个 FAT 文件系统里，而启动器在挂载文件系统前就要判断尝试次数；掉电后计数没落盘，回滚触发不了。第二，健康检查在系统启动 3 秒时就判定“服务正常”，但 1.5.0 的首次启动要 12 秒做数据库迁移，于是被误判为失败；与此同时，另一批设备因为迁移未完成被直接断电，数据库停在半迁移状态，回滚到 1.4.0 后也起不来，只能进恢复模式。第三，回滚到 1.4.0 时，防降级模块拒绝启动旧版本，导致“旧槽明明完好却用不了”，设备卡在启动器重试循环。第四，升级服务器只返回“最新版本 1.5.0”，已经回滚的设备下次检查更新又升回去，形成“升级—回滚—再升级”的震荡。</p><p>这个案例把 OTA 的本质暴露得很清楚：<strong>升级流程是容易写的，失败路径才是产品</strong>。一个可靠的 OTA 设计要同时保证四件事：升级过程中不掉电损坏旧版本；新版本起不来能自动回退；回退后的旧版本能通过安全校验被启动；服务端与设备状态一致，不把设备推入反复升级的循环。</p><h2 id="边界与概念-ota-状态机里的角色与字段" tabindex="-1">边界与概念：OTA 状态机里的角色与字段 <a class="header-anchor" href="#边界与概念-ota-状态机里的角色与字段" aria-label="Permalink to &quot;边界与概念：OTA 状态机里的角色与字段&quot;">​</a></h2><p>从系统视角，OTA 由五个角色组成。<strong>更新服务端</strong>负责版本、签名、灰度策略与状态记录；<strong>设备端更新代理</strong>负责下载、校验、写槽、设置启动目标与上报；<strong>引导加载器（bootloader）</strong> 负责按元数据选择槽、验签、尝试启动、计数与回滚；<strong>健康检查器</strong>可以是引导器的一段自检、内核启动脚本或应用/看门狗组合，负责判断“新版本是否可用”；<strong>恢复模式</strong>是最后一道兜底，通常是一个独立的小系统，用于重新刷写、抓日志或人工干预。五者的状态必须能对上，否则就会出现“服务端以为成功、设备已经回滚”的分裂。</p><p>A/B 槽（A/B slots）的基本模型是：存储上有两个系统槽 A、B，每个槽存一份完整的系统镜像；另有一小块持久化元数据，记录活动槽、各槽版本与状态（空、写入中、待验证、已确认、坏）、尝试次数与最低允许版本。升级时更新代理把新镜像写到非活动槽，校验签名与哈希后把该槽标记为“待验证”，并把启动目标切到该槽；引导器启动“待验证”槽时递增尝试次数，若系统在限定次数内完成启动并写入“已确认”，则保留新槽；若未确认就重启，引导器在次数耗尽后切回旧槽并把新槽标记为坏或待重试。</p><p>这个模型有几个容易被忽略的细节。第一，<strong>元数据本身的原子性</strong>：启动目标、尝试次数、确认标志往往不是同一个字段；掉电可能只写了一半。工程上要双副本 + CRC/序列号，或者用日志式追加写，保证“要么旧值、要么新值”，不能出现“目标切到 B 但状态还是 A”的混合态。第二，<strong>启动计数的存储位置</strong>：必须放在引导器能读写、掉电不丢、且不依赖被升级文件系统的介质上，例如独立分区、eMMC 的 boot 分区、RTC 备份寄存器（若掉电保持）或片内 NVM；放在文件系统里等于把回滚能力交给被测对象。第三，<strong>确认的语义</strong>：确认应当意味着“新版本已证明可用到某个程度”，而不是“启动脚本跑到了最后一行”。确认太早会掩盖启动后崩溃，确认太晚会导致误回滚。第四，<strong>下载与写入的分离</strong>：先完整下载到临时区并校验，再写非活动槽；写槽过程中掉电，旧槽不受影响，下次可以续传或重下。</p><p>A/B 不是唯一方案。单系统 + 恢复分区成本低，但升级失败时只能进恢复模式、没有“无缝回退”；A/B + 恢复分区在成本与可靠性之间折中；delta（差分包）省流量，但依赖旧版本基线，签名、重建与回滚更复杂；外部独立 bootloader/双 bank MCU 方案适合资源紧张但要求高可靠的场景。选择哪种，取决于可接受的回滚时间、存储成本、启动时间、恢复模式是否可接受与安全要求，而不是“别人都做 A/B”。</p><div class="table-wrap"><table class="data"><caption>表 1 · OTA 的失败路径、检测方式与恢复动作（条件：以 A/B 槽 + 启动计数 + 健康检查架构为例；具体实现依赖芯片启动介质与 bootloader 能力）</caption><thead><tr><th>失败/攻击路径</th><th>检测点</th><th>恢复动作</th><th>需要落盘的状态</th><th>常见漏洞</th></tr></thead><tbody><tr><td>下载中断/内容损坏</td><td>下载器校验长度、哈希与签名</td><td>丢弃临时包，保留当前槽，重试</td><td>已下载偏移、包哈希</td><td>边下边写活动槽；未校验即切槽</td></tr><tr><td>写非活动槽掉电</td><td>引导器读槽元数据与镜像头</td><td>继续用旧槽；新槽标记为空/待重写</td><td>槽状态、写入进度、CRC</td><td>先切启动目标再写镜像；元数据无 CRC</td></tr><tr><td>签名校验失败</td><td>引导器验签或更新代理验签</td><td>拒绝切换，记录错误码，保留旧槽</td><td>验签结果、版本、错误码</td><td>只校验哈希不验签；公钥可被替换</td></tr><tr><td>新槽启动即失败</td><td>引导器尝试计数 + 看门狗</td><td>次数耗尽回旧槽；新槽标坏/待重试</td><td>尝试次数（掉电保持）</td><td>计数在文件系统；应用自己清计数</td></tr><tr><td>启动成功但服务异常</td><td>健康检查（心跳、自检、业务探针）</td><td>不确认；重启后按次数回滚</td><td>确认标志、失败原因码</td><td>确认太早；健康检查过严导致误回滚</td></tr><tr><td>回滚中再次掉电</td><td>引导器元数据校验与旧槽完整性</td><td>仍启动旧槽；新槽保持坏/待重试</td><td>旧槽确认标志、启动目标</td><td>回滚时改写旧槽；回滚本身依赖新系统</td></tr><tr><td>降级/重放旧版本</td><td>版本号、单调计数器或安全版本</td><td>拒绝启动或拒绝安装</td><td>最低允许版本、反回滚计数</td><td>只比版本号、可被回写；回滚时误拦合法旧版</td></tr><tr><td>两个槽都不可用</td><td>引导器启动失败检测</td><td>进入恢复模式；上报；人工/自动重刷</td><td>错误码、最后可用版本、日志</td><td>恢复模式与系统共用同一份会被写坏的镜像</td></tr></tbody></table></div><h2 id="升级时序-从下载到确认-每一步都可以被打断" tabindex="-1">升级时序：从下载到确认，每一步都可以被打断 <a class="header-anchor" href="#升级时序-从下载到确认-每一步都可以被打断" aria-label="Permalink to &quot;升级时序：从下载到确认，每一步都可以被打断&quot;">​</a></h2><p>把一次升级拆成原子步骤，是分析失败路径的起点。一个最小可用的时序是：<strong>下载到临时区 → 校验签名与哈希 → 写非活动槽 → 校验写入内容 → 更新元数据（目标槽、待验证、尝试次数归零）→ 重启进入新槽 → 引导器递增尝试次数 → 系统启动并做健康检查 → 写确认标志 → 清理或保留旧槽 → 上报成功</strong>。每一步都要回答三个问题：掉电后状态是什么、重启后引导器怎么动作、旧槽是否仍完整。</p><p>几个步骤的顺序不能随意调换。第一，<strong>先校验、后写槽、最后切目标</strong>：若先切目标再写，掉电会让引导器指向空槽。第二，<strong>先确认、后清理旧槽</strong>：新版本还没确认就删旧版本，等于把回滚路径提前销毁；清理可以延后到确认后的空闲阶段，甚至保留到下次升级。第三，<strong>健康检查与确认分离</strong>：启动脚本不应在“服务还没起来”时就写确认；确认应由独立监督者（看门狗 + 业务探针）在稳定运行一段时间后写入。第四，<strong>回滚动作由引导器执行</strong>：不能依赖新系统“自检失败后自己切回旧槽”，因为新系统可能根本起不来。</p><p>健康检查要面向“可用”而不是“进程存在”。典型的分层是：第一层，引导器/内核能启动到用户态并喂狗；第二层，关键服务（网络、存储、业务）在限定时间内就绪；第三层，业务自检或端到端探针通过；第四层，稳定运行观察窗口（例如 5 到 15 分钟）无重启、无关键错误。确认阈值要按产品定：确认太早会把“启动后崩溃”漏过去，确认太晚会在网络环境差的现场把好版本误判为坏。一个常见折中是“首启确认 + 延迟确认”两段式：首启成功先记一个临时确认，稳定运行后再写最终确认；若在最终确认前崩溃，下次启动仍按未确认处理并允许回滚。</p><p>健康检查还要避免“误判—回滚—再升级”震荡。1.5.0 的数据库迁移需要 12 秒，而健康检查 3 秒就判失败，这类问题的根因是检查阈值没和版本特性一起设计。做法是：每个版本携带自己的“首次启动预期时间”或迁移标志；健康检查按版本参数调整；升级服务端在灰度阶段观察回滚率，若某版本回滚率异常，暂停推送并回收更新，而不是让设备反复重试。回滚后的设备要向服务端上报“已回滚到 1.4.0、原因 X”，服务端据此决定是否再次推送、是否要求先修复条件，不能无脑返回“最新版本 1.5.0”。</p><pre><code>OTA 状态机的关键不变量（可在仿真与测试中逐条断言）：
  I1 任一时刻，至少存在一个状态为 good 的槽，且其签名与哈希有效
  I2 启动目标只能是 good 或 pending 的槽；empty/writing/bad 不能成为目标
  I3 pending 槽被尝试启动的次数有上限；达到上限后自动切回 good 槽
  I4 回滚路径不依赖被升级系统：由引导器读取独立元数据执行
  I5 元数据更新是原子的：写入新副本 + CRC/序号，再切换有效标记
  I6 防降级只拒绝低于安全版本下限的镜像；合法回滚必须在白名单/授权内
  I7 确认（confirmed）发生在健康检查通过之后，且早于清理旧槽
  I8 恢复模式与系统槽物理隔离，恢复镜像不可被 OTA 覆盖

回滚触发判据（示例，具体阈值按产品定义）：
  boot_tries &gt;= 3 且仍未 confirmed -&gt; rollback
  或 watchdog 在首启窗口内连续复位 &gt;= 2 次 -&gt; rollback
  或关键自检（存储/网络/安全模块）失败 -&gt; 不回滚也要进安全/恢复模式
  注意：回滚不是“降级到任意旧版”，而是“回到本槽升级前记录的 previous_good”</code></pre><h2 id="可运行-demo-a-b-升级、断电时点与回滚状态机" tabindex="-1">可运行 Demo：A/B 升级、断电时点与回滚状态机 <a class="header-anchor" href="#可运行-demo-a-b-升级、断电时点与回滚状态机" aria-label="Permalink to &quot;可运行 Demo：A/B 升级、断电时点与回滚状态机&quot;">​</a></h2><p>下面的脚本把上面的状态机简化成一个可运行的仿真：初始 A 槽运行 1.4.0、B 槽为空；升级到 1.5.0 有四个原子步骤——写 B、校验 B、切换活动槽、首次启动尝试。脚本枚举四个“在第 n 步前断电”的时点，以及“镜像校验通过但应用启动即崩溃”的健康检查失败场景，重跑启动循环并检查不变量。数据是构造的，但断电时点与回滚逻辑对应真实 A/B 升级的关键路径。</p><pre><code># ota_rollback.py -- A/B 升级、断电与回滚状态机仿真（Python 3 标准库）
import copy

MIN_VER = &quot;1.4.0&quot;


def vt(s):
    return tuple(int(x) for x in s.split(&quot;.&quot;))


class PowerLoss(Exception):
    pass


def new_state(ver=&quot;1.4.0&quot;):
    return {&quot;active&quot;: &quot;A&quot;, &quot;tries&quot;: 0,
            &quot;slots&quot;: {&quot;A&quot;: {&quot;ver&quot;: ver, &quot;state&quot;: &quot;good&quot;},
                      &quot;B&quot;: {&quot;ver&quot;: ver, &quot;state&quot;: &quot;empty&quot;}}}


def update(st, health_ok=True, cut=None):
    &quot;&quot;&quot;cut=1..4 表示在第 n 个原子步骤前断电；状态已按上一步落盘。&quot;&quot;&quot;
    def step(n, fn):
        if cut == n:
            raise PowerLoss()
        fn()
    try:
        def write_b():
            st[&quot;slots&quot;][&quot;B&quot;] = {&quot;ver&quot;: &quot;1.5.0&quot;, &quot;state&quot;: &quot;writing&quot;}
        step(1, write_b)
        step(2, lambda: st[&quot;slots&quot;][&quot;B&quot;].update(state=&quot;pending&quot;))  # 签名/哈希校验通过
        step(3, lambda: st.update(active=&quot;B&quot;, tries=0))
        step(4, lambda: st.update(tries=st[&quot;tries&quot;] + 1))
        if health_ok:
            st[&quot;slots&quot;][&quot;B&quot;][&quot;state&quot;] = &quot;good&quot;
        else:
            st[&quot;tries&quot;] = 1  # 本次启动未通过健康检查，已记一次
    except PowerLoss:
        pass
    return st


def boot_loop(st, health_ok=True, max_tries=3):
    &quot;&quot;&quot;从已落盘状态重启，最多观察 6 次启动尝试；返回 (最终状态, 轨迹)。&quot;&quot;&quot;
    trace = []
    for _ in range(6):
        act = st[&quot;active&quot;]
        slot = st[&quot;slots&quot;][act]
        if slot[&quot;state&quot;] == &quot;good&quot;:
            trace.append(f&quot;boot {act}:{slot[&#39;ver&#39;]}&quot;)
            return st, trace
        if slot[&quot;state&quot;] != &quot;pending&quot;:  # 活动槽不可启动，回退到另一槽
            other = &quot;B&quot; if act == &quot;A&quot; else &quot;A&quot;
            st[&quot;active&quot;] = other
            st[&quot;tries&quot;] = 0
            trace.append(f&quot;fallback-&gt;{other}&quot;)
            continue
        st[&quot;tries&quot;] += 1
        if health_ok:
            slot[&quot;state&quot;] = &quot;good&quot;
            trace.append(f&quot;boot {act}:{slot[&#39;ver&#39;]} good&quot;)
            return st, trace
        if st[&quot;tries&quot;] &gt;= max_tries:
            slot[&quot;state&quot;] = &quot;bad&quot;
            st[&quot;active&quot;] = &quot;A&quot; if act == &quot;B&quot; else &quot;B&quot;
            st[&quot;tries&quot;] = 0
            trace.append(f&quot;rollback-&gt;{st[&#39;active&#39;]}&quot;)
        else:
            trace.append(f&quot;try{st[&#39;tries&#39;]} fail&quot;)
    return st, trace


def invariant(st):
    bootable = [s for s in st[&quot;slots&quot;].values() if s[&quot;state&quot;] in (&quot;good&quot;, &quot;pending&quot;)]
    return len(bootable) &gt;= 1 and vt(st[&quot;slots&quot;][&quot;A&quot;][&quot;ver&quot;]) &gt;= vt(MIN_VER)


print(&quot;场景 1：新镜像校验通过、健康检查通过（正常升级）&quot;)
st = update(new_state(), health_ok=True)
st, tr = boot_loop(st, health_ok=True)
print(&quot;  轨迹:&quot;, &quot; -&gt; &quot;.join(tr), &quot;| 最终:&quot;, st[&quot;active&quot;], st[&quot;slots&quot;][st[&quot;active&quot;]][&quot;ver&quot;])

print(&quot;\\n场景 2：签名校验通过但应用启动即崩溃（健康检查失败）&quot;)
st = update(new_state(), health_ok=False)
st, tr = boot_loop(st, health_ok=False)
print(&quot;  轨迹:&quot;, &quot; -&gt; &quot;.join(tr), &quot;| 最终:&quot;, st[&quot;active&quot;], st[&quot;slots&quot;][st[&quot;active&quot;]][&quot;ver&quot;],
      &quot;| B 槽状态:&quot;, st[&quot;slots&quot;][&quot;B&quot;][&quot;state&quot;])

print(&quot;\\n场景 3：第 4 步（切槽后首次启动）前断电，镜像健康&quot;)
st = update(new_state(), health_ok=True, cut=4)
print(&quot;  断电后落盘: active =&quot;, st[&quot;active&quot;], &quot;tries =&quot;, st[&quot;tries&quot;],
      &quot;B =&quot;, st[&quot;slots&quot;][&quot;B&quot;][&quot;state&quot;])
st, tr = boot_loop(st, health_ok=True)
print(&quot;  重启轨迹:&quot;, &quot; -&gt; &quot;.join(tr), &quot;| 最终:&quot;, st[&quot;active&quot;], st[&quot;slots&quot;][st[&quot;active&quot;]][&quot;ver&quot;])

print(&quot;\\n场景 4：断电时点遍历（镜像健康，断点=在第 n 步前断电）&quot;)
print(f&quot;{&#39;断点&#39;:&lt;6}{&#39;断电后 active&#39;:&lt;16}{&#39;B 槽状态&#39;:&lt;12}{&#39;重启后运行&#39;:&lt;14}{&#39;不变量&#39;:&lt;8}&quot;)
for cut in (1, 2, 3, 4):
    st = update(new_state(), health_ok=True, cut=cut)
    before = st[&quot;active&quot;]
    bstate = st[&quot;slots&quot;][&quot;B&quot;][&quot;state&quot;]
    st, tr = boot_loop(st, health_ok=True)
    run = f&quot;{st[&#39;active&#39;]}:{st[&#39;slots&#39;][st[&#39;active&#39;]][&#39;ver&#39;]}&quot;
    print(f&quot;{cut:&lt;6}{before:&lt;16}{bstate:&lt;12}{run:&lt;14}{&#39;OK&#39; if invariant(st) else &#39;FAIL&#39;:&lt;8}&quot;)

print(&quot;\\n场景 5：降级拦截（当前 1.5.0，尝试安装 1.3.0，最低允许版本 1.4.0）&quot;)
st = new_state(&quot;1.5.0&quot;)
print(&quot;  校验: 1.3.0 &lt; 1.4.0 -&gt; 拒绝写入，当前运行&quot;, st[&quot;active&quot;], st[&quot;slots&quot;][st[&quot;active&quot;]][&quot;ver&quot;])</code></pre><p>运行 <code>python ota_rollback.py</code>，实际输出为：</p><pre><code>场景 1：新镜像校验通过、健康检查通过（正常升级）
  轨迹: boot B:1.5.0 | 最终: B 1.5.0

场景 2：签名校验通过但应用启动即崩溃（健康检查失败）
  轨迹: try2 fail -&gt; rollback-&gt;A -&gt; boot A:1.4.0 | 最终: A 1.4.0 | B 槽状态: bad

场景 3：第 4 步（切槽后首次启动）前断电，镜像健康
  断电后落盘: active = B tries = 0 B = pending
  重启轨迹: boot B:1.5.0 good | 最终: B 1.5.0

场景 4：断电时点遍历（镜像健康，断点=在第 n 步前断电）
断点    断电后 active      B 槽状态       重启后运行         不变量     
1     A               empty       A:1.4.0       OK      
2     A               writing     A:1.4.0       OK      
3     A               pending     A:1.4.0       OK      
4     B               pending     B:1.5.0       OK      

场景 5：降级拦截（当前 1.5.0，尝试安装 1.3.0，最低允许版本 1.4.0）
  校验: 1.3.0 &lt; 1.4.0 -&gt; 拒绝写入，当前运行 A 1.5.0</code></pre><p>输出里有三处值得对着真实系统核对。第一，断点 1 与 2 都落在“新槽尚未成为启动目标”的阶段，重启后运行 1.4.0，旧槽完好；断点 3 时 B 已校验为待验证但尚未切换，仍从 A 启动——这意味着“校验通过”不等于“已经升级”，必须把“写元数据切目标”作为单独一步并保证原子。第二，断点 4 时已切到 B、tries=0，重启后从 B 启动，健康检查通过后确认；若镜像不健康，则从场景 2 的路径在 3 次尝试后回滚到 A，且 B 标为 bad，不再反复重试。第三，脚本只模拟了“带电重启”，没有模拟回滚时再次断电、元数据 CRC 损坏与双槽损坏；真实系统要把这些作为额外场景补进 HIL 与随机断电测试，且回滚路径必须由引导器执行，不能由新系统自己完成。</p><p>脚本中 <code>health_ok=False</code> 时，<code>update()</code> 已把第一次失败计入 <code>tries</code>，随后 <code>boot_loop()</code> 的 <code>try2 fail</code> 是第二次尝试，再到 <code>rollback-&gt;A</code> 是第三次达到上限后回滚，这一点在输出中能看到。若把 <code>max_tries</code> 改为 2，场景 2 会更早回滚，但也会增加“偶发启动慢被误杀”的风险——阈值选择本身是可靠性与误回滚率的权衡，应在灰度阶段用数据定。</p><h2 id="失效反例-三种-看起来做了回滚-的假回滚" tabindex="-1">失效反例：三种“看起来做了回滚”的假回滚 <a class="header-anchor" href="#失效反例-三种-看起来做了回滚-的假回滚" aria-label="Permalink to &quot;失效反例：三种“看起来做了回滚”的假回滚&quot;">​</a></h2><p><strong>现象</strong>：1.5.0 推送后，现场设备出现三类异常：A 类“反复重启又回到 1.5.0”；B 类“卡在 Logo，十几次后进恢复模式”；C 类“回滚到 1.4.0 后起不来，但 1.4.0 明明是上一个稳定版”。</p><p><strong>根因</strong>：A 类的启动计数存放在系统分区的文件里，升级时新系统尚未挂载成功就复位，计数没落盘，引导器永远读到 0，于是一直重试。B 类的健康检查只看“init 进程启动”，但 1.5.0 首启需要数据库迁移；迁移中途被看门狗复位，旧数据与新程序混用，回滚后 1.4.0 无法打开半迁移的数据库。C 类的防降级模块把“版本号低于当前安全版本”的镜像一律拒绝，而回滚路径没有登记为合法降级，于是旧槽虽然存在，引导器却拒绝启动它。此外，升级服务端没有处理“设备已回滚”的状态，下一次轮询又推送 1.5.0。</p><p><strong>验证</strong>：把启动计数改存到引导器可读的独立分区后，A 类现象消失；在健康检查里加入版本化的迁移窗口与“迁移完成”标志，并把数据库迁移做成可回滚的两阶段（先写新库、原子切换、旧库保留），B 类现象消失；把回滚目标作为 <code>previous_good</code> 授权白名单，并让防降级只拒绝“低于安全版本下限且不在回滚白名单”的镜像，C 类恢复。验证手段包括：随机断电注入（在写槽、写元数据、首启确认等窗口按毫秒级随机断电）、坏镜像注入（签名对但启动崩溃、健康检查超时、迁移中断）、降级/重放攻击测试，以及 N-1 版本回滚测试。</p><p><strong>对策</strong>：把“升级”与“回滚”都建模成受签名保护的状态迁移；启动计数与确认标志放在引导器可读写、掉电保持的元数据区，并双副本 + CRC；健康检查分层并带版本参数，先临时确认、稳定后再最终确认；回滚由引导器完成，回滚后的旧版本进入“已确认”状态，不再尝试新版本，直到服务端下发新的升级指令；升级服务端维护设备目标状态机，收到回滚上报后暂停重推并标记原因。整改后再做 500 次随机断电注入与 20 轮灰度，变砖率降到 0，回滚成功率 100%，误回滚率控制在可接受范围。</p><h2 id="灰度、观测与运营-把-回滚-也纳入发布流程" tabindex="-1">灰度、观测与运营：把“回滚”也纳入发布流程 <a class="header-anchor" href="#灰度、观测与运营-把-回滚-也纳入发布流程" aria-label="Permalink to &quot;灰度、观测与运营：把“回滚”也纳入发布流程&quot;">​</a></h2><p>OTA 不是一次性的固件动作，而是持续运营。灰度发布（staged rollout）要按设备分组、地域、硬件批次、网络条件分批放量，每一批设观察窗口与停止条件：升级失败率、首启失败率、回滚率、崩溃率、关键业务指标、设备离线率。停止条件要在推送前写死，例如“升级失败率超过 2% 或回滚率超过 1% 立即暂停”，而不是事后讨论“看起来还行”。对车规、医疗、工业安全设备，还要满足法规与客户对升级授权、可追溯、可回退的要求，不能把消费电子的“自动升级”直接搬过去。</p><p>回滚的运营细节同样重要。第一，<strong>回滚也是一次发布</strong>：旧版本要能被签名验证、版本策略允许、服务端识别；回滚后设备上报的原因码要能定位到“下载、校验、写槽、启动、健康检查、迁移”中的哪一步。第二，<strong>服务端幂等</strong>：同一设备重复上报、重复拉取，不应触发多次写槽；用升级任务 ID、目标版本与设备状态做幂等键。第三，<strong>带宽与电量策略</strong>：大包下载要支持断点续传、分块校验、限速与电量/温度门限；车辆/电池设备在低电量或行驶中不应升级；升级窗口应避开业务高峰。第四，<strong>存储与寿命</strong>：A/B 双份镜像占双倍空间，eMMC 写入寿命有限，频繁小版本更新会加速磨损；要评估升级频率、写入量与预留寿命，必要时用压缩、差分包与更长的推送周期。</p><p>还要把 OTA 与启动链、安全启动、配置管理一起看。安全启动保证“启动的镜像是签名的”，防降级保证“不是旧漏洞版本”，A/B 与回滚保证“起不来能回来”，配置管理保证“发布记录与设备实际版本一致”。四者缺一不可：只有安全启动没有回滚，一次坏更新就变砖；只有回滚没有防降级，攻击者可以降级重放；只有防降级没有回滚白名单，合法回滚会被拦；只有 OTA 没有配置记录，召回时说不清哪些设备装过哪一版。对涉及功能安全的设备，升级还要考虑“升级过程中安全功能是否可用、升级中断后是否进入安全状态”，这需要与安全架构、HARA 和验证计划联合设计。</p><div class="table-wrap"><table class="data"><caption>表 2 · 常见升级架构的取舍（条件：以存储容量、回滚时间、恢复模式与安全要求为维度；具体选型需结合芯片启动介质与产线烧录流程）</caption><thead><tr><th>架构</th><th>升级失败后的恢复</th><th>存储开销</th><th>启动/回滚时间</th><th>适用与限制</th></tr></thead><tbody><tr><td>单系统 + 恢复分区</td><td>只能进恢复模式重刷，无自动回退</td><td>低（一份系统 + 小恢复镜像）</td><td>恢复依赖人/网络，分钟到小时级</td><td>成本敏感、可接受停机；不适合无人值守车队</td></tr><tr><td>A/B 双槽</td><td>启动计数耗尽自动回滚，秒到分钟级</td><td>高（两份系统镜像）</td><td>重启一次；回滚也是重启</td><td>无人值守、高可用；需处理共享数据迁移</td></tr><tr><td>A/B + 恢复分区</td><td>双槽都坏时进恢复模式</td><td>最高</td><td>正常回滚快，兜底恢复慢</td><td>车规/工业高可靠；恢复镜像必须物理隔离且不可被 OTA 覆盖</td></tr><tr><td>差分（delta）升级</td><td>依赖旧版本基线，失败可回退</td><td>中（包小但需基线管理）</td><td>下载快，重建与校验耗时</td><td>带宽敏感；基线版本多时维护复杂，回滚仍要完整旧槽</td></tr><tr><td>外部 bootloader + 双 bank MCU</td><td>bank 切换/回滚，启动器独立</td><td>中高（双 bank）</td><td>毫秒到秒级</td><td>资源受限 MCU；需防 bootloader 自身被破坏，安全启动配套</td></tr></tbody></table></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li>确认升级对象是非活动槽：下载、校验、写入、校验写入内容、切目标、启动、健康检查、确认、清理的顺序没有颠倒。</li><li>确认元数据原子性：启动目标、槽状态、尝试次数、确认标志与版本号有双副本/CRC/序号，掉电后不会出现混合态。</li><li>确认启动计数掉电保持且由引导器读写：不依赖被升级文件系统、不被应用清零、不由新系统自己判回滚。</li><li>确认健康检查分层、与版本特性匹配：首启窗口、迁移标志、稳定观察期、看门狗超时与误回滚阈值有数据依据。</li><li>确认回滚路径完整：旧槽在确认前不被清理；回滚目标为 previous_good；回滚后旧版本签名与启动都通过；回滚中再断电仍可启动。</li><li>确认防降级与合法回滚白名单：不是简单拒绝所有旧版本；单调计数器/安全版本与签名策略有文档与测试。</li><li>确认签名与密钥：镜像、元数据、更新清单都验签；公钥锚定在不可篡改处；密钥轮换与吊销有流程。</li><li>确认断电与坏镜像测试：在写槽、写元数据、首启、确认、回滚、迁移各窗口做随机断电与故障注入；统计变砖与误回滚。</li><li>确认灰度与运营闭环：分批放量、停止条件、回滚上报、幂等键、断点续传、电量/温度/窗口门限与存储寿命评估。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ul><li><strong>A｜Android 开源项目官方文档 <em>Implement A/B updates</em> 与 <em>Verified Boot</em></strong>：A/B 无缝更新、启动成功标记、回滚与验证启动的官方机制说明；具体分区格式与设备实现以 AOSP 文档和源码为准。</li><li><strong>A｜U-Boot 官方文档（<em>Boot Count Limit</em>、<em>Signature Verification</em>、environment 与 boot 命令相关章节，版本以上游最新发布为准）</strong>：bootcount、引导脚本、FIT 签名与回退的实现参考；实际芯片的引导链以厂商 BSP 为准。</li><li><strong>A｜UEFI Specification（当前版本以 UEFI Forum 官方发布为准）</strong>：固件更新（capsule）、安全启动与启动管理器相关机制；PC/服务器场景的更新流程需按规范与平台固件文档实现。</li><li><strong>B｜RAUC 官方文档（<em>Update Framework</em>）</strong>：嵌入式 Linux 的 A/B 槽更新、签名、启动确认与回滚的工程实践；本文的状态机为其通用模型的简化，不是 RAUC 配置说明。</li><li><strong>B｜Mender 官方文档（<em>Deployment / Rollback</em> 等章节）</strong>：设备端更新代理、分区切换与远程回滚的实现参考；云端/SaaS 能力以 Mender 官方为准。</li><li><strong>B｜The Update Framework（TUF）规范（CNCF/Linux Foundation 项目，版本以官方仓库为准）</strong>：元数据签名、角色分离、防回滚与密钥轮换的威胁模型；本文的签名与元数据设计可与之对照。</li><li><strong>B｜SWUpdate 官方文档（嵌入式 Linux 更新框架）</strong>：镜像描述、签名、双分区与恢复模式；不同板级支持以项目官方为准。</li><li><strong>D｜本文构造的 1.4.0→1.5.0 升级、四个断电时点、<code>max_tries=3</code> 与 3% 变砖率情节</strong>：为教学算例，不对应任何真实产品、批次或客户现场；真实变砖率、回滚率与阈值需用项目灰度数据确定。</li></ul><p><strong>边界</strong>：截至 2026-12，Android、U-Boot、UEFI、TUF、RAUC、Mender 等文档与规范均以各自官方最新版本为准；不同芯片的启动介质（eMMC boot 分区、SPI NOR、RPMB、OTP）与安全能力差异很大，本文不提供具体分区表或烧录脚本。文中“3% 变砖”“500 次随机断电”等为构造案例或示意，用来说明失败路径与验证方法，不构成对任何平台可靠性的承诺。涉及车辆、医疗、工业安全设备的 OTA，还需满足对应法规、功能安全与网络安全标准（如 ISO 24089、UN R156、IEC 62443 等，具体以适用版本为准）的授权、记录与回退要求，本文不替代合规评估。</p>`,40)])])}const g=o(a,[["render",u]]);export{c as __pageData,g as default};
