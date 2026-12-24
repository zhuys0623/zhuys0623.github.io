import{_ as o,o as e,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"浏览器自动化 Demo：登录、抓取、回填与验证","description":"用 Playwright 风格示例走通供应商对账门户的登录、检索、抓取、表单回填与回执验证，演示查询超时、提交响应丢失后的查证、验证码人工接管，并给出离线可运行 Demo 与真实定位映射。","frontmatter":{"title":"浏览器自动化 Demo：登录、抓取、回填与验证","description":"用 Playwright 风格示例走通供应商对账门户的登录、检索、抓取、表单回填与回执验证，演示查询超时、提交响应丢失后的查证、验证码人工接管，并给出离线可运行 Demo 与真实定位映射。","outline":[2,3]},"headers":[],"relativePath":"agent/04-tools-environment/09-browser-automation-demo.md","filePath":"agent/04-tools-environment/09-browser-automation-demo.md","lastUpdated":1798101588000}'),a={name:"agent/04-tools-environment/09-browser-automation-demo.md"};function s(l,t,u,d,i,c){return e(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">Agent · 04 工具与执行环境 · 浏览器自动化 Demo</div><h1>浏览器自动化 Demo：登录、抓取、回填与验证</h1><p class="doc-lead"> 浏览器自动化最容易给人一种“点到了就算成功”的错觉：按钮点了、toast 弹了、文件下载了。真实对账任务里，点到了却可能还是上一批数据，提交成功了却可能重复入账，登录成功却可能因为验证码停在半路。本页用一个供应商对账门户的完整流程做 Demo：宿主负责登录态，脚本检索批次、抓取 6 行并独立复算合计、回填金额与行数、提交后查回执验证。我们先用离线门户实际跑通正常、查询超时、提交响应丢失与验证码接管三条路径，再给出真实 Playwright 的定位与等待映射。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-TOOL-09</span><span class="chip">维度：04 · 工具与执行环境</span><span class="chip tone-brand">对象：浏览器自动化 / Playwright</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">先记住三件事</div><ul><li><strong>读操作超时可以重试，提交超时不能直接重试</strong>：查询超时最多再查一次；提交响应丢失意味着“服务端可能已成功”，必须先查回执或按幂等键重放，否则会重复回填。</li><li><strong>“完成”要由业务状态与文件内容验证</strong>：行数、批次、金额合计、提交回执与回执查询都要核实；toast、下载事件与“看起来像成功”的页面不是完成证据。</li><li><strong>登录、验证码与条款是人的边界</strong>：宿主用受管登录态或人工完成 MFA/验证码，不把凭据与验证码交给模型；遇到验证码就暂停接管，不绕过、不购买打码。</li></ul></div><h2 id="浏览器-demo-的难点不在-点得到-而在-确认做对了" tabindex="-1">浏览器 Demo 的难点不在“点得到”，而在“确认做对了” <a class="header-anchor" href="#浏览器-demo-的难点不在-点得到-而在-确认做对了" aria-label="Permalink to &quot;浏览器 Demo 的难点不在“点得到”，而在“确认做对了”&quot;">​</a></h2><p>关于 DOM/协议路线与像素路线的选择、页面注入与下载安全，见<a href="/agent/04-tools-environment/04-browser-computer-use.html">浏览器与 Computer Use Agent</a>。本页换一个更具体的问题：如果今天就要把“供应商门户对账”做成可运行脚本，代码长什么样、哪些步骤不能靠模型猜、失败时如何恢复。场景如下：每月初，运营需要登录供应商对账门户，查询批次 <code>B-2026-1201</code>，确认页面有 6 行、合计 <code>¥12,480.50</code>，把实收金额与行数回填到“提交对账”表单，提交后拿到回执号，并在内部台账留下可核对的记录。</p><p>这个任务看起来简单，却包含完整浏览器自动化的全部要素：<strong>登录态</strong>（不能把密码放进模型上下文）、<strong>检索与等待</strong>（查询结果异步加载，旧表可能短暂残留）、<strong>抓取与复算</strong>（行数恰好相同但批次可能不对，金额需要独立求和）、<strong>表单回填</strong>（金额格式、行数、备注）、<strong>提交与幂等</strong>（POST 不是天然幂等，响应丢失怎么办）、<strong>验证与审计</strong>（回执号、提交次数、证据留存）。Demo 的核心不是“会写 Playwright”，而是每做一步都用可复核的信号确认，并为失败留出口。</p><p>与 PDF 或 API 对账不同，浏览器是强状态系统：当前页面、弹窗、登录 Cookie、查询条件、分页与滚动位置都会影响下一步。一个常见的误判是：只要行数等于 6、合计看起来对，就认为数据正确。若页面先渲染了上一批次的数据，而查询请求仍在进行，导出或提交就可能绑定到旧批次。因此第 2 步“等待”与第 4 步“复算”必须绑定具体数据：每一行的 <code>batch</code> 列都必须等于目标批次，合计独立求和，而不是只读取页面上的“合计”标签。拿到回执之后，还要再查询一次提交记录，确认只有一条、金额与行数一致；否则“提交成功”可能只是 toast 或一次重复提交。</p><div class="table-wrap"><table class="data"><caption>表 1 · 对账门户任务的六个阶段、成功信号与典型失败</caption><thead><tr><th>阶段</th><th>动作</th><th>成功信号</th><th>典型失败</th><th>验证方式</th></tr></thead><tbody><tr><td>1 登录</td><td>加载受管会话，或由人完成 SSO/MFA</td><td>出现目标页的批次输入框；URL 为目标站</td><td>跳转登录页、会话过期、验证码</td><td>检查 URL 与关键元素；不把登录页当成功</td></tr><tr><td>2 检索批次</td><td>填批次号并点击查询</td><td>指定查询响应成功，表格绑定到目标批次</td><td>查询超时；旧数据残留；重定向</td><td>等待响应 + 行内容含目标批次；只读可重试</td></tr><tr><td>3 抓取</td><td>读取表格行、批次、发票号与金额</td><td>结构化行数据，无截断、无缺列</td><td>分页漏读；虚拟滚动只渲染部分行；隐藏行</td><td>行数与分页总数对齐；逐行解析</td></tr><tr><td>4 校验</td><td>独立复算合计与行数；核对批次</td><td><code>len=6</code>、每行 batch 一致、合计 <code>12480.50</code></td><td>行数相同但批次错；金额格式不同；含退款负数</td><td>Decimal 复算；与查询/导出接口交叉验证</td></tr><tr><td>5 回填</td><td>填实收金额、行数、备注并提交</td><td>表单校验通过；提交请求返回回执号</td><td>点错字段；金额解析失败；重复提交；响应丢失</td><td>回读表单值；以回执与提交记录为准；幂等键</td></tr><tr><td>6 回执验证</td><td>查询该批次的提交记录</td><td>恰有 1 条提交，金额与行数一致，回执号可查</td><td>重复提交；回执对应上一批次；状态仍在处理中</td><td>按批次查询并核对字段；记录次数与哈希</td></tr></tbody></table></div><h2 id="可运行-demo-离线门户的三条路径" tabindex="-1">可运行 Demo：离线门户的三条路径 <a class="header-anchor" href="#可运行-demo-离线门户的三条路径" aria-label="Permalink to &quot;可运行 Demo：离线门户的三条路径&quot;">​</a></h2><p>真实 Playwright 需要安装浏览器与访问目标站点，本机未安装也不应访问外部门户，因此 Demo 用离线仿真：<code>Portal</code> 模拟服务端（登录、查询、提交、回执查询），<code>Page</code> 提供与 Playwright 类似的定位接口（<code>get_by_label(...).fill(...)</code>、<code>get_by_role(..., name=...).click()</code>）。流程代码只调用这些接口，因此能直接看到“脚本怎么组织、何时等待、何时重试、何时接管”。三条路径分别是：正常完成；查询超时后重试、提交已成功但响应丢失；登录遇到验证码、交人工处理。数据与门户行为均为教学构造。</p><pre><code># d11_browser_flow.py — 离线“Playwright 风格”供应商对账流程；只依赖 Python 标准库
from decimal import Decimal
import time
BATCH = &quot;B-2026-1201&quot;
ROWS = [
    {&quot;batch&quot;: BATCH, &quot;invoice&quot;: &quot;S-1001&quot;, &quot;amount&quot;: &quot;1200.50&quot;},
    {&quot;batch&quot;: BATCH, &quot;invoice&quot;: &quot;S-1002&quot;, &quot;amount&quot;: &quot;2300.00&quot;},
    {&quot;batch&quot;: BATCH, &quot;invoice&quot;: &quot;S-1003&quot;, &quot;amount&quot;: &quot;980.00&quot;},
    {&quot;batch&quot;: BATCH, &quot;invoice&quot;: &quot;S-1004&quot;, &quot;amount&quot;: &quot;4100.00&quot;},
    {&quot;batch&quot;: BATCH, &quot;invoice&quot;: &quot;S-1005&quot;, &quot;amount&quot;: &quot;1500.00&quot;},
    {&quot;batch&quot;: BATCH, &quot;invoice&quot;: &quot;S-1006&quot;, &quot;amount&quot;: &quot;2400.00&quot;},
]
EXPECTED_TOTAL = Decimal(&quot;12480.50&quot;)
class Timeout(Exception):
    pass
class NeedHuman(Exception):
    def __init__(self, reason, context):
        super().__init__(reason)
        self.reason, self.context = reason, context
class Portal:
    def __init__(self, mode=&quot;normal&quot;):
        self.mode = mode
        self.search_attempts = self.submit_attempts = 0
        self.rows, self.submissions = [], []
        self.last_batch = None
    def search(self, batch):
        self.search_attempts += 1
        if self.mode == &quot;flaky&quot; and self.search_attempts == 1:
            raise Timeout(&quot;查询响应超时&quot;)
        self.last_batch = batch
        self.rows = [dict(r) for r in ROWS] if batch == BATCH else []
    def submit(self, fields):
        self.submit_attempts += 1
        payload = {&quot;batch&quot;: fields[&quot;对账批次&quot;], &quot;total&quot;: Decimal(fields[&quot;实收金额&quot;]),
                   &quot;rows&quot;: int(fields[&quot;行数&quot;]), &quot;note&quot;: fields.get(&quot;备注&quot;, &quot;&quot;)}
        ref = f&quot;SUB-{self.submit_attempts:03d}-{len(self.submissions) + 1:03d}&quot;
        self.submissions.append({**payload, &quot;ref&quot;: ref})
        if self.mode == &quot;flaky&quot; and self.submit_attempts == 1:
            raise Timeout(&quot;提交已受理，但响应丢失&quot;)   # 服务端已提交，客户端不确定
        return ref
    def lookup_submission(self, batch):
        return [s for s in self.submissions if s[&quot;batch&quot;] == batch]
class Locator:
    def __init__(self, page, label):
        self.page, self.label = page, label
    def fill(self, value):
        self.page.fields[self.label] = str(value)
class Button:
    def __init__(self, page, name):
        self.page, self.name = page, name
    def click(self):
        return self.page.click(self.name)
class Page:
    def __init__(self, portal):
        self.portal, self.url, self.fields = portal, &quot;&quot;, {}
    def goto(self, url):
        self.url = url
    def get_by_label(self, label):
        return Locator(self, label)
    def get_by_role(self, role, name=None):
        return Button(self, name or role)
    def click(self, name):
        p = self.portal
        if name == &quot;登录&quot;:
            if p.mode == &quot;captcha&quot;:
                raise NeedHuman(&quot;captcha&quot;, {&quot;url&quot;: self.url, &quot;step&quot;: &quot;login&quot;,
                                            &quot;completed&quot;: [], &quot;pending&quot;: [&quot;登录&quot;],
                                            &quot;note&quot;: &quot;请输入验证码完成登录后交还控制权&quot;})
            return &quot;logged_in&quot;
        if name == &quot;查询&quot;:
            p.search(self.fields.get(&quot;对账批次&quot;, &quot;&quot;))
            return &quot;searched&quot;
        if name == &quot;提交对账&quot;:
            return p.submit(self.fields)
        raise KeyError(name)
def sanitized(fields):
    return {k: v for k, v in fields.items() if k != &quot;密码&quot;}
def run_flow(portal, batch):
    page, log = Page(portal), []
    try:
        page.goto(&quot;/login&quot;)
        page.get_by_label(&quot;账号&quot;).fill(&quot;ops@corp.example&quot;)
        page.get_by_label(&quot;密码&quot;).fill(&quot;demo-pass&quot;)
        page.get_by_role(&quot;button&quot;, name=&quot;登录&quot;).click()
    except NeedHuman as e:
        log.append(f&quot;[takeover] reason={e.reason} url={e.context[&#39;url&#39;]} pending={e.context[&#39;pending&#39;]}&quot;)
        return {&quot;result&quot;: &quot;NEEDS_HUMAN&quot;, &quot;log&quot;: log, &quot;context&quot;: e.context, &quot;fields&quot;: sanitized(page.fields)}
    page.get_by_label(&quot;对账批次&quot;).fill(batch)
    for attempt in (1, 2):
        try:
            page.get_by_role(&quot;button&quot;, name=&quot;查询&quot;).click()
            break
        except Timeout:
            log.append(f&quot;[retry] 查询超时，等待后重试：attempt {attempt}&quot;)
            time.sleep(0.02)
    rows = list(portal.rows)
    total = sum(Decimal(r[&quot;amount&quot;]) for r in rows)
    if len(rows) != 6 or any(r[&quot;batch&quot;] != batch for r in rows) or total != EXPECTED_TOTAL:
        log.append(f&quot;[verify] 行数/批次/合计不符：rows={len(rows)} total={total}&quot;)
        return {&quot;result&quot;: &quot;FAILED_VERIFY&quot;, &quot;log&quot;: log}
    page.get_by_label(&quot;实收金额&quot;).fill(str(total))
    page.get_by_label(&quot;行数&quot;).fill(str(len(rows)))
    page.get_by_label(&quot;备注&quot;).fill(&quot;自动对账提交&quot;)
    ref = None
    try:
        ref = page.get_by_role(&quot;button&quot;, name=&quot;提交对账&quot;).click()
        log.append(&quot;[submit] 提交成功&quot;)
    except Timeout:
        log.append(&quot;[query-after-timeout] 提交响应超时，先查回执，不直接重试&quot;)
        found = portal.lookup_submission(batch)
        if not found:
            return {&quot;result&quot;: &quot;NEEDS_HUMAN&quot;, &quot;log&quot;: log}
        ref = found[0][&quot;ref&quot;]
        log.append(f&quot;[receipt] 已存在 {ref}，不重复提交&quot;)
    found = portal.lookup_submission(batch)
    ok = len(found) == 1 and found[0][&quot;total&quot;] == total and found[0][&quot;rows&quot;] == len(rows)
    log.append(f&quot;[verify] submissions={len(found)} total={found[0][&#39;total&#39;]} rows={found[0][&#39;rows&#39;]}&quot;)
    return {&quot;result&quot;: &quot;DONE&quot; if ok else &quot;FAILED_VERIFY&quot;, &quot;log&quot;: log,
            &quot;rows&quot;: len(rows), &quot;total&quot;: str(total), &quot;ref&quot;: ref}
for mode, title in [(&quot;normal&quot;, &quot;场景 1：正常路径&quot;), (&quot;flaky&quot;, &quot;场景 2：查询超时 + 提交后响应丢失&quot;), (&quot;captcha&quot;, &quot;场景 3：登录遇到验证码，人工接管&quot;)]:
    p = Portal(mode)
    r = run_flow(p, BATCH)
    print(f&quot;\\n=== {title} ===&quot;)
    print(f&quot;result={r[&#39;result&#39;]} rows={r.get(&#39;rows&#39;, &#39;-&#39;)} total={r.get(&#39;total&#39;, &#39;-&#39;)} ref={r.get(&#39;ref&#39;, &#39;-&#39;)} &quot;
          f&quot;search_attempts={p.search_attempts} submit_attempts={p.submit_attempts} submissions={len(p.submissions)}&quot;)
    for line in r[&quot;log&quot;]:
        print(&quot;  &quot; + line)
    if r[&quot;result&quot;] == &quot;NEEDS_HUMAN&quot;:
        print(&quot;  takeover_context=&quot;, r[&quot;context&quot;])
        print(&quot;  fields_sanitized=&quot;, r[&quot;fields&quot;])</code></pre><p>在 Python 3.12 下运行 <code>python d11_browser_flow.py</code>，实际输出如下：</p><pre><code>=== 场景 1：正常路径 ===
result=DONE rows=6 total=12480.50 ref=SUB-001-001 search_attempts=1 submit_attempts=1 submissions=1
  [submit] 提交成功
  [verify] submissions=1 total=12480.50 rows=6
=== 场景 2：查询超时 + 提交后响应丢失 ===
result=DONE rows=6 total=12480.50 ref=SUB-001-001 search_attempts=2 submit_attempts=1 submissions=1
  [retry] 查询超时，等待后重试：attempt 1
  [query-after-timeout] 提交响应超时，先查回执，不直接重试
  [receipt] 已存在 SUB-001-001，不重复提交
  [verify] submissions=1 total=12480.50 rows=6
=== 场景 3：登录遇到验证码，人工接管 ===
result=NEEDS_HUMAN rows=- total=- ref=- search_attempts=0 submit_attempts=0 submissions=0
  [takeover] reason=captcha url=/login pending=[&#39;登录&#39;]
  takeover_context= {&#39;url&#39;: &#39;/login&#39;, &#39;step&#39;: &#39;login&#39;, &#39;completed&#39;: [], &#39;pending&#39;: [&#39;登录&#39;], &#39;note&#39;: &#39;请输入验证码完成登录后交还控制权&#39;}
  fields_sanitized= {&#39;账号&#39;: &#39;ops@corp.example&#39;}</code></pre><p>三组输出对应三个设计点。<strong>场景 1</strong>：只有 <code>submissions=1</code>、回执号可查、金额与行数一致，才返回 <code>DONE</code>；抓取后先独立复算合计，再回填，避免把页面“合计”标签当作真相。<strong>场景 2</strong>：查询超时后重试一次（<code>search_attempts=2</code>）；提交第一次已在服务端成功但响应丢失，流程没有直接重试，而是按批次查回执，发现 <code>SUB-001-001</code> 已存在；最终 <code>submit_attempts=1</code>、<code>submissions=1</code>，没有重复提交。<strong>场景 3</strong>：登录遇到验证码时立即 <code>NEEDS_HUMAN</code>，没有发起查询或提交；交出的上下文只含脱敏字段（账号，不含密码）、当前 URL、已完成与待办，供人工接管。如果把密码字段也打印出来，或者 Agent 自己去识别验证码，安全边界就被破坏了。</p><p>这个离线 Demo 没有真实浏览器、网络与页面渲染，也没有覆盖弹窗、iframe、下载、分页与旧数据残留；它验证的是流程逻辑与失败语义。真实实现中，每一步都要换成 Playwright 的定位、等待与断言，并用实际响应和回执验证，下面给出映射。</p><h2 id="把离线脚本换成真实-playwright-定位、等待与断言映射" tabindex="-1">把离线脚本换成真实 Playwright：定位、等待与断言映射 <a class="header-anchor" href="#把离线脚本换成真实-playwright-定位、等待与断言映射" aria-label="Permalink to &quot;把离线脚本换成真实 Playwright：定位、等待与断言映射&quot;">​</a></h2><p>在真实环境，登录不应由脚本填密码完成：宿主先通过 SSO/MFA 或受管浏览器会话取得 <code>storage state</code>（加密保存、按用户与租户隔离、短期有效），脚本在已授权的上下文里启动。下面的代码是 Playwright Python 同步 API 的示意（本机未执行，需安装 Playwright 与 Chromium，并把 <code>BASE_URL</code> 指向你的测试门户）；它展示查询重试、断言、响应等待与回执核验的写法。注意要按实际页面调整 label、角色与 <code>data-testid</code>，不要把演示选择器当成通用约定。</p><pre><code># real_playwright_demo.py — 真实 Playwright 写法示意（未在本机执行）
from decimal import Decimal
from playwright.sync_api import sync_playwright, expect, TimeoutError as PlaywrightTimeoutError
BATCH = &quot;B-2026-1201&quot;
def reconcile(playwright, storage_state_path, base_url):
    browser = playwright.chromium.launch(headless=True)
    context = browser.new_context(storage_state=storage_state_path, accept_downloads=True)
    page = context.new_page()
    page.goto(f&quot;{base_url}/recon&quot;)
    page.get_by_label(&quot;对账批次&quot;).fill(BATCH)
    for attempt in (1, 2):                       # 只读查询：可重试
        try:
            page.get_by_role(&quot;button&quot;, name=&quot;查询&quot;).click()
            expect(page.get_by_test_id(&quot;recon-row&quot;)).to_have_count(6, timeout=8_000)
            break
        except PlaywrightTimeoutError:
            if attempt == 2:
                raise
    expect(page.get_by_test_id(&quot;recon-total&quot;)).to_contain_text(&quot;12,480.50&quot;)
    rows = page.get_by_test_id(&quot;recon-row&quot;).all()
    amounts = [Decimal(r.get_attribute(&quot;data-amount&quot;)) for r in rows]
    assert len(amounts) == 6 and sum(amounts) == Decimal(&quot;12480.50&quot;)
    assert all(r.get_attribute(&quot;data-batch&quot;) == BATCH for r in rows)
    page.get_by_label(&quot;实收金额&quot;).fill(&quot;12480.50&quot;)
    page.get_by_label(&quot;行数&quot;).fill(&quot;6&quot;)
    page.get_by_label(&quot;备注&quot;).fill(&quot;自动对账提交&quot;)
    with page.expect_response(lambda r: &quot;/api/recon/submit&quot; in r.url and r.request.method == &quot;POST&quot;) as info:
        page.get_by_role(&quot;button&quot;, name=&quot;提交对账&quot;).click()   # 提交超时不要在此处盲目重试
    ref = info.value.json()[&quot;ref&quot;]
    page.reload()                                # 回执查询：以服务端记录为准，而非 toast
    expect(page.get_by_test_id(&quot;recon-receipt&quot;)).to_contain_text(ref)
    return {&quot;ref&quot;: ref, &quot;rows&quot;: len(rows), &quot;total&quot;: &quot;12480.50&quot;, &quot;context&quot;: context}</code></pre><p>真实 Playwright 有几件事是离线 Demo 没有的。第一，<strong>自动等待</strong>：<code>click</code> 会等待元素可见、稳定、可接收事件且未被禁用；但这只保证动作能发生，不保证业务数据已更新。查询后仍需等待具体响应、行数或目标文本，不能 <code>click</code> 完立刻读表。第二，<strong>断言可重试</strong>：<code>expect(locator).to_have_count(6)</code> 会轮询直到超时，比 <code>time.sleep</code> 稳定；超时信息里应带上当前 URL、关键文本与截图。第三，<strong>下载要用 <code>expect_download</code> 捕获</strong>并校验文件内容；<code>accept_downloads=True</code> 只是允许下载，不保证拿到的是本批次文件。第四，<strong>弹窗与对话框</strong>要提前注册 <code>page.on(&quot;dialog&quot;)</code>，否则 <code>confirm</code> 会阻塞。第五，<strong>多标签/弹窗</strong>要用 <code>expect_popup</code> 绑定，避免操作发往旧页面。第六，<strong>会话</strong>用 <code>storage_state</code> 管理，检测登录跳转或 401 后停止并请求重新授权；不要把 Cookie、密码或验证码写进日志、截图与模型上下文。</p><div class="table-wrap"><table class="data"><caption>表 2 · 离线流程与真实 Playwright 的对应关系、验证信号</caption><thead><tr><th>离线接口 / 动作</th><th>Playwright 对应</th><th>应验证的信号</th><th>注意</th></tr></thead><tbody><tr><td><code>goto(&quot;/login&quot;)</code></td><td><code>page.goto(url)</code> + <code>storage_state</code></td><td>目标 URL、关键元素出现；非登录页</td><td>登录由宿主/人工完成；检测会话过期</td></tr><tr><td><code>get_by_label(&quot;对账批次&quot;).fill()</code></td><td><code>page.get_by_label(...).fill()</code></td><td>输入值回读；字段未禁用</td><td>优先 label/role/testid，避免深 CSS/XPath</td></tr><tr><td><code>get_by_role(&quot;button&quot;, name=&quot;查询&quot;).click()</code></td><td><code>click()</code> + <code>expect_response</code></td><td>查询响应成功、URL 参数与批次一致</td><td>只读可重试；旧表残留时等待新数据</td></tr><tr><td><code>Portal.rows()</code></td><td><code>locator.all()</code> / <code>extract_rows</code></td><td>每行批次、金额；行数与合计</td><td>分页/虚拟滚动；隐藏行；解析失败要报错</td></tr><tr><td><code>page.get_by_label(&quot;实收金额&quot;).fill()</code></td><td><code>fill()</code> + 回读</td><td>金额格式与 Decimal 复算一致</td><td>千分位、负号、币种；避免浮点误差</td></tr><tr><td><code>提交对账</code> + <code>lookup_submission</code></td><td><code>expect_response</code> + 回执查询/刷新</td><td>服务端恰有 1 条提交、回执号一致</td><td>提交超时先查证；幂等键；禁止双击</td></tr><tr><td><code>NeedHuman(&quot;captcha&quot;)</code></td><td>人工接管 / 停止并保留截图</td><td>接管上下文、操作人、交还后状态复核</td><td>不绕过、不打码；不记录验证码</td></tr></tbody></table></div><h2 id="超时、重试与幂等-提交超时后先查证" tabindex="-1">超时、重试与幂等：提交超时后先查证 <a class="header-anchor" href="#超时、重试与幂等-提交超时后先查证" aria-label="Permalink to &quot;超时、重试与幂等：提交超时后先查证&quot;">​</a></h2><p>浏览器自动化里的超时至少有三种：<strong>等待元素/动作超时</strong>（页面没加载完、按钮不可点）、<strong>请求响应超时</strong>（点击后等待接口超时）、<strong>业务处理超时</strong>（提交被受理但后台仍在处理）。三者的恢复动作不同。元素等待超时可能是慢加载、选择器错了、被弹窗遮挡、会话过期；重试前应先诊断当前 URL 与关键元素，而不是无限重试。只读查询的响应超时可以有限重试（通常 1–2 次，带退避），因为查询没有副作用。提交类请求则要区分：如果请求根本没发出，可以重试；如果已发出但响应丢失，必须假定它可能已成功，先查回执、按幂等键重放或查提交记录，不能直接再点一次。</p><p>写入的幂等保障要由后端支持。越是“点一下就提交”的页面，越需要设计防重：前端按钮提交后禁用、隐藏重复点击路径；请求带幂等键（由任务与业务键生成，不由时间戳随机生成）；服务端按幂等键去重并返回原回执；提交后在页面或接口可查询到记录；最终以“该批次恰有一条提交”验收。若后端没有幂等键与查询接口，最稳妥的策略是：超时后不自动重试，保存当前状态并转人工核对；随后由人在门户中确认是否已提交。不要通过“再点一次试试”来解决响应丢失。表 3 汇总了常见故障的处置。</p><div class="table-wrap"><table class="data"><caption>表 3 · 浏览器流程的常见故障、检测方式与处置（提交类动作不得盲目重试）</caption><thead><tr><th>故障</th><th>检测信号</th><th>处置</th><th>禁止</th></tr></thead><tbody><tr><td>查询超时 / 结果未就绪</td><td>等待响应或行数超时；表格仍是旧批次</td><td>退避后重试查询 1 次；仍失败则停止并报告</td><td>读到旧表就提交；无限重试</td></tr><tr><td>会话过期 / 跳登录页</td><td>URL 变为登录页；401；关键元素消失</td><td>暂停并请求重新授权；如可刷新会话则受控刷新一次</td><td>反复提交凭据；把登录页当业务页</td></tr><tr><td>验证码 / MFA</td><td>出现验证码或一次性口令输入</td><td>立即暂停，生成接管包交人工</td><td>识别验证码、打码、绕过验证</td></tr><tr><td>提交后响应丢失</td><td><code>expect_response</code> 超时但按钮已触发</td><td>按批次查回执 / 提交记录；幂等重放；无回执则人工</td><td>直接再次点击提交</td></tr><tr><td>重复提交 / 双击</td><td>提交记录多于 1 条；toast 多次</td><td>标记失败并人工对账；核对哪条有效；修正幂等与按钮状态</td><td>以最后一次成功为准、忽略重复</td></tr><tr><td>下载到旧文件</td><td>文件批次号/行数/合计与目标不符；同名覆盖</td><td>按批次参数重新导出；校验文件内容；独立复算</td><td>只验证下载事件或文件名</td></tr><tr><td>定位失效 / 页面改版</td><td>元素等待超时；选择器命中多个或零个；页面结构变化</td><td>停止并保存截图/trace；人工接管或更新选择器；回归测试</td><td>用脆弱 XPath 硬等；把异常吞成成功</td></tr><tr><td>确认框 / 新窗口</td><td>dialog 阻塞；popup 未绑定；操作发往旧页</td><td>提前注册 dialog 处理；用 <code>expect_popup</code> 绑定新页</td><td>未处理弹窗时盲点；跨窗口复用 locator</td></tr></tbody></table></div><p>重试还要有预算与观测。建议在每个任务记录：查询尝试次数、提交尝试次数、每次等待耗时、失败码、是否人工接管、回执号与最终提交条数；设置最大尝试次数与总时长；失败时保存 trace/截图（脱敏后）与当前 URL，便于复现。重试之间要有退避与抖动，避免在对方站点限流或故障时雪上加霜。若页面有“提交中”的状态，应等待其结束或超时再查证，而不是同时开多个标签页重复提交。</p><h2 id="登录态、验证码与人工接管" tabindex="-1">登录态、验证码与人工接管 <a class="header-anchor" href="#登录态、验证码与人工接管" aria-label="Permalink to &quot;登录态、验证码与人工接管&quot;">​</a></h2><p>登录不是模型的职责。合理分工是：宿主完成 SSO/MFA，或由人工在可信浏览器中登录；脚本只接收“已登录 / 需要登录”的状态与可用操作。登录态用 <code>storage_state</code> 或受管会话保存，按用户/租户隔离、加密存储、设置有效期；不写入日志、不进入模型上下文、不在不同用户间复用同一 profile。任务结束后清理临时浏览器上下文；共享的下载目录、缓存与 Cookie 可能把一个用户的数据带给另一个用户。检测会话过期（URL 跳到登录页、接口 401、关键元素消失）后应停止并请求重新授权，不要反复提交旧凭据。</p><p>验证码、MFA（多因素认证）与条款确认是红线：不绕过、不破解、不购买打码服务，也不通过伪装指纹、代理或自动化框架逃避检测。遇到验证码或人机验证，立即暂停并交给有权限的人在当前会话中完成；Agent 不读取短信验证码、不把验证码图片发给外部服务。人工接管应尽量是“同一会话的受控暂停”：保留当前 URL、已填字段（脱敏）、已完成动作、待办与禁止动作，由人完成验证后交还；交还时重新观察页面状态，确认登录成功、数据未变，再从检查点继续。接管期间脚本不再发起其他动作；接管人与时间进入审计。关于确认 UI 与升级路径的通用设计，见<a href="/agent/01-foundations/06-human-in-the-loop.html">人工在环：确认、接管与升级</a>；页面注入与下载安全见<a href="/agent/04-tools-environment/04-browser-computer-use.html">浏览器与 Computer Use Agent</a>。</p><p>还要遵守站点授权与条款：只操作组织被授权的账号与门户，遵守 robots 与合同约定，不抓取未授权数据、不绕过访问控制；涉及个人信息与财务数据时，截图、trace 与日志要脱敏或按保留期清理。Demo 中的“供应商门户”是虚构的内部系统；真实接入前应与业务、法务和安全确认允许的自动化范围与数据使用方式。</p><h2 id="失效反例-提交超时后重试-导致重复回填" tabindex="-1">失效反例：提交超时后重试，导致重复回填 <a class="header-anchor" href="#失效反例-提交超时后重试-导致重复回填" aria-label="Permalink to &quot;失效反例：提交超时后重试，导致重复回填&quot;">​</a></h2><p><strong>现象。</strong> 一个对账脚本在查询到 6 行、合计 12,480.50 后填写表单并点击“提交对账”。接口在服务端已写入提交记录后响应超时，脚本把超时当普通失败，立即再点一次；第二次请求正常返回，得到回执号 <code>SUB-002</code>。脚本随后校验“最新一次提交成功”，报告任务完成。实际上该批次在门户有两条提交记录，财务按两条记录重复确认了实收，月末对账出现 24,961.00 的差异。回执查询只显示了最新一条，复核人员没注意到重复。</p><p><strong>根因。</strong> 第一，<strong>读超时与写超时被同样处理</strong>：查询可以重试，提交已经可能成功；第二，<strong>没有幂等键</strong>，两次点击被服务端当成两笔独立提交；第三，<strong>没有查回执/提交记录</strong>，只以“最后一次响应成功”为完成；第四，<strong>没有最终对账</strong>：验收只看一条回执，没检查“该批次恰有一条提交”；第五，<strong>按钮在提交中未禁用</strong>，可通过 UI 双击或重试造成重复；第六，审计没有记录提交尝试次数与结果。代码与测试中缺少“提交成功但响应丢失”的故障注入。</p><p><strong>验证。</strong> 回放 trace：按批次查询提交记录，确认两条提交、金额与行数相同，时间差不到一秒；第一次请求的服务端日志显示已受理；复现方法是在测试环境注入“写入成功后丢弃响应”。修复后：提交请求带幂等键 <code>recon-B-2026-1201</code>，服务端对同键返回同一回执；客户端在超时后先按批次查询提交记录，发现记录已存在则不再提交；并检查 <code>submissions == 1</code>。再次注入响应丢失，最终只有一条提交，且回执号一致。再测一次“请求未到达”的场景，幂等重放产生一条提交，也通过。</p><p><strong>对策。</strong> 第一，区分读重试与写查证：查询最多重试 1–2 次；提交超时先查回执或提交记录，不直接再点。第二，提交带业务无关的幂等键（由批次号与提交类型生成、持久化），服务端去重并返回原回执；按钮在提交期间禁用，防双击。第三，验收以“该批次恰有一条提交、金额与行数一致、回执可查”为准，而不是 toast 或最新响应。第四，保存每次提交尝试与回执；出现多条时立即告警并人工对账，不能“以最新为准”。第五，为门户设计“按批次查提交记录”的接口；若没有，超时后转人工，不在 UI 上盲重试。第六，回归集加入查询超时、提交成功后断响应、重复点击、旧表残留与验证码接管等场景，断言提交条数与最终状态。</p><div class="callout warn"><div class="callout-title">提交超时不是“没成功”，而是“结果未知”</div><p>“失败”可以重试，“未知”必须先查证。写操作响应丢失时，服务端可能已经提交；再点一次可能产生第二笔。查回执、幂等重放或人工核对，三选一，不要用“再试一次”赌运气。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>登录是否由宿主或人工完成？</strong>使用受管会话/storage state，按用户隔离、加密、短期有效；不把密码、Cookie 或验证码放进模型上下文与日志。</li><li><strong>定位是否语义化且可维护？</strong>优先 role、label、testid；行内操作先定位行；避免深 CSS/XPath/序号；页面改版时可快速失败并保存证据。</li><li><strong>是否等待具体业务信号？</strong>等待指定响应、目标行数、批次与合计文本；不使用固定 sleep；不把 toast/加载动画当完成。</li><li><strong>是否独立复算抓取数据？</strong>行数、每行批次、金额合计用 Decimal 复算；分页/虚拟滚动是否漏读；与接口/导出文件交叉验证。</li><li><strong>表单回填是否回读验证？</strong>金额格式、行数、备注；输入值与提交载荷一致；禁用提交按钮防双击；不在提交中重复点击。</li><li><strong>读超时与写超时是否区分？</strong>只读查询可有限重试；提交超时先查回执/提交记录/幂等重放；无回执则转人工。</li><li><strong>是否有幂等键与最终对账？</strong>提交带业务幂等键；服务端去重；验收为“该批次恰有一条提交、回执可查、金额与行数一致”。</li><li><strong>验证码、MFA 与条款如何处理？</strong>遇到即暂停接管，不绕过、不打码；接管上下文脱敏；交还后重新观察页面并复核状态。</li><li><strong>下载、弹窗与新窗口是否受控？</strong>下载用 expect_download 并校验内容；dialog 提前处理；popup 绑定新页；下载目录隔离、防同名覆盖。</li><li><strong>是否有故障注入与可观测性？</strong>覆盖查询超时、旧表、提交响应丢失、重复点击、会话过期、验证码与改版；记录尝试次数、回执、接管与截图/trace（脱敏）。</li></ol><p>若需要先理解浏览器自动化的两条技术路线与页面注入风险，见<a href="/agent/04-tools-environment/04-browser-computer-use.html">浏览器与 Computer Use Agent</a>；需要把门户操作封装成模型可调用的工具并做权限控制，见<a href="/agent/04-tools-environment/02-build-mcp-server.html">从零开发一个 MCP Server</a>与<a href="/agent/04-tools-environment/08-mcp-security.html">MCP 安全与权限</a>；处理下载文件与表格校验的通用方法见<a href="/agent/04-tools-environment/05-files-data-documents.html">文件、表格与文档处理工具</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页整理截至 2026-12 的公开资料与工程实践。门户、批次号、6 行数据、金额、回执号、故障模式与输出均为教学构造与离线脚本实跑结果，不代表任何真实供应商门户或真实对账数据；真实站点的 DOM、登录流程、验证码与接口行为差异很大，应以实际页面与官方文档为准。本页不讨论验证码破解、反检测规避或未授权访问。</p><ul><li><strong>[A] Playwright 官方文档：Locators、Auto-waiting、Assertions、Expect response、Downloads、Dialogs、Storage state、Trace viewer</strong>（playwright.dev/docs）：用于核对语义定位、自动等待、可重试断言、响应等待、下载与调试方法；具体 API 与行为以所装版本为准。</li><li><strong>[A] Chrome DevTools Protocol 文档</strong>（chromedevtools.github.io/devtools-protocol）：用于理解协议驱动的页面观察、网络与输入机制；Playwright 并非只依赖 CDP，实际以官方实现说明为准。</li><li><strong>[A] RFC 9110《HTTP Semantics》</strong>（IETF）：用于核对幂等方法的语义与“POST 默认不幂等”的协议背景；业务幂等仍需应用层幂等键与去重实现。</li><li><strong>[A] RFC 9309《Robots Exclusion Protocol》</strong>（IETF）：用于理解站点自动化抓取的 robots 约定；robots 不是授权，实际访问仍须获得业务与站点许可并遵守条款。</li><li><strong>[B] Playwright 官方文档：Best Practices 与 Authentication / Storage state</strong>（playwright.dev/docs）：用于测试隔离、认证状态复用与调试实践；属官方指南，不构成本页流程的通用保证。</li><li><strong>[C] WebArena: A Realistic Web Environment for Building Autonomous Agents（Zhou 等，ICLR 2024）</strong>；<strong>WebVoyager: Building an End-to-End Web Agent with Large Multimodal Models（He 等，2024）</strong>：用于网页 Agent 的任务环境、成功判定与评测限制的背景；本文不引用其具体分数。</li><li><strong>[C] OWASP Top 10 for LLM Applications 2025</strong>（LLM01 Prompt Injection、LLM06 Excessive Agency 等）：用于页面内容不可信、代理权限过大与高风险动作确认的交叉校验；版本与条目以 OWASP 官方发布为准。</li><li><strong>[D] 本页的离线 Portal、6 行数据与 12480.50 合计、三条运行路径、真实 Playwright 代码骨架与失效情节</strong>：均为教学构造与脚本实跑结果；真实环境需按门户、账号权限、数据分级与合规要求重新实现与评审。</li></ul><p>边界说明：浏览器自动化必须限定在被授权的账号、站点与业务范围内，不得绕过验证码、访问控制、服务条款与组织审批；页面内容与下载文件均不可信，可能包含针对 Agent 的注入。涉及付款、提交、删除、对外发送与个人数据处理的步骤，应保留人工确认、幂等与回滚/对账路径，并按适用法律与组织制度保存审计证据。</p>`,41)])])}const g=o(a,[["render",s]]);export{p as __pageData,g as default};
