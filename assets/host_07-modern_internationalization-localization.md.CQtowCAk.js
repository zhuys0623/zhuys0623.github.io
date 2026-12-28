import{_ as o,o as e,c as n,a6 as u}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"国际化与本地化：Qt tr()、复数、运行时切换与伪本地化验收","description":"从英文截断、俄语单复数错用与切换语言后界面只变一半的现场出发，讲清 Qt 的 tr() 上下文、占位符与 %n 复数、QLocale 格式、运行时切换、RTL 布局和伪本地化验收，并附可运行的词条 QA Demo。","frontmatter":{"title":"国际化与本地化：Qt tr()、复数、运行时切换与伪本地化验收","description":"从英文截断、俄语单复数错用与切换语言后界面只变一半的现场出发，讲清 Qt 的 tr() 上下文、占位符与 %n 复数、QLocale 格式、运行时切换、RTL 布局和伪本地化验收，并附可运行的词条 QA Demo。","outline":[2,3]},"headers":[],"relativePath":"host/07-modern/internationalization-localization.md","filePath":"host/07-modern/internationalization-localization.md","lastUpdated":1798321525000}'),a={name:"host/07-modern/internationalization-localization.md"};function r(d,t,q,l,c,i){return e(),n("div",null,[...t[0]||(t[0]=[u(`<header class="doc-head"><div class="eyebrow">上位机 · 07 现代架构与框架</div><h1>国际化与本地化：Qt tr()、复数、运行时切换与伪本地化验收</h1><p class="doc-lead">把界面文字丢进翻译表，不等于完成国际化。德语按钮会变长四成，俄语的“5 条告警”有独立复数形式，切换语言后已打开的标签页还停留在旧文案，阿语从右向左时图标和布局一起反过来。这些问题靠“翻译完再看”很难兜住。本文从 Qt 的翻译抽取与加载机制讲到运行时切换、QLocale、RTL 与伪本地化检查，并给出一个能自动拦住缺失词条、占位符错配与复数形式不足的可运行 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-MOD-I18N</span><span class="chip">维度：07 · 国际化与本地化</span><span class="chip tone-brand">基线：Qt 6.8 LTS · QTranslator/QLocale · CLDR 复数规则</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><h2 id="工程现场-四个语言包-三类错误一起上线" tabindex="-1">工程现场：四个语言包，三类错误一起上线 <a class="header-anchor" href="#工程现场-四个语言包-三类错误一起上线" aria-label="Permalink to &quot;工程现场：四个语言包，三类错误一起上线&quot;">​</a></h2><p>某出口机型的上位机支持中文、英文、俄文、德文，界面文案交给翻译公司后直接替换词条。首发反馈集中而具体：德语界面的“断开设备”按钮文字被截成“Verbin…”，因为按钮宽度按中文两个字写死；俄文状态栏在剩余 5 条告警时显示“Ожидает 5 оповещение”，语法上应为第三格复数形式；更麻烦的是，用户在设置页把语言从中文切到英文后，菜单变了，已打开的告警表格列头、曲线页图例和错误提示却仍是中文，只有重启程序才全部生效。阿语版本尚未上线，但布局里已埋下硬编码左边距与方向图标。</p><p>四个语言包各自都“翻译完成”，出问题的不是译文，而是软件与翻译之间的接口：原文按空格拼接，译者拿不到完整句子；复数只给一种形式，俄语要三种；按钮与列宽用像素写死，没给膨胀留余量；切换语言只替换菜单，没有刷新已创建的控件、模型缓存与提示。这些问题不能靠最后读一遍翻译表发现，必须在抽取、格式校验、运行时刷新和布局测试四处设卡。</p><h2 id="i18n-与-l10n-的边界-代码里不写句子-资源里不写逻辑" tabindex="-1">i18n 与 l10n 的边界：代码里不写句子，资源里不写逻辑 <a class="header-anchor" href="#i18n-与-l10n-的边界-代码里不写句子-资源里不写逻辑" aria-label="Permalink to &quot;i18n 与 l10n 的边界：代码里不写句子，资源里不写逻辑&quot;">​</a></h2><p>国际化（internationalization，i18n）改的是代码结构：面向用户的文本通过可抽取入口声明，句子保持完整，变量用占位符传入，日期、数字、单位、复数由区域设置决定，而不是拼接或写死格式。本地化（localization，l10n）产出具体语言资源：译文、术语表、复数形式、排版与方向适配。分界线很清楚：若一句译文要改代码才能说对，或语序被英文结构绑死，问题都在 i18n。</p><p>最常见的 i18n 缺陷是把句子拆开拼。<code>tr(&quot;Device &quot;) + name + tr(&quot; offline&quot;)</code> 在英文里成立，在日语里语序可能变成“设备 offline 状态”，在德语里冠词与格位根本拼不出来。正确做法是整句作为词条：<code>tr(&quot;Device %1 is offline&quot;).arg(name)</code>，让译者决定 <code>%1</code> 放在哪里；需要条件分支时也给完整句子，而不是拆成前后缀。枚举在模型中保留、显示时再映射到词条，不要把状态拆成前缀与后缀再拼。</p><div class="table-wrap"><table class="data"><caption>表 1 · 国际化的三层与常见失配（条件：Qt Widgets/QML 桌面应用，目标语言含中文、英文、德文、俄文与阿语）</caption><thead><tr><th>层</th><th>做法</th><th>典型错误</th><th>验收手段</th></tr></thead><tbody><tr><td>源码层</td><td>整句走 <code>tr()</code> 或 <code>qsTr()</code>；变量用 <code>%1</code>、<code>%n</code>；带上下文注释</td><td>字符串拼接、硬编码中文、静态数组未标 <code>QT_TR_NOOP</code>、复数不带计数</td><td>CI 占位符一致性与复数形式数检查；禁用字符串拼接的评审规则</td></tr><tr><td>资源层</td><td><code>.ts</code> 维护译文，<code>lrelease</code> 生成 <code>.qm</code>；术语表、截图上下文、翻译记忆</td><td>译文漏 <code>%1</code>、复数形式不足、与原文相同未译、词条过期未清理</td><td>词条 QA 脚本；翻译交付前回译评审与截图核对</td></tr><tr><td>运行层</td><td><code>QTranslator</code> 安装与回退、<code>QLocale</code> 格式化、布局余量、RTL 镜像、字体回退</td><td>切换只刷菜单、固定宽度截断、图标不镜像、数字未按区域格式显示</td><td>多语言真机走查；伪本地化；125%/200% 缩放；语言热切换测试</td></tr></tbody></table></div><p>还有一个容易忽略的边界：<strong>语言</strong>与<strong>区域格式</strong>不是一回事。用户可能使用英文界面但日期按中国习惯显示，或界面是中文、单位按销售地区显示。界面语言决定加载哪个 <code>.qm</code>，<code>QLocale</code> 决定数字、日期、货币与单位格式；两者都从“应用设置”或系统区域读取，不要用界面语言反推格式。出口设备的界面语言、格式区域、时区应分别记录，现场换地区时不必重装。</p><div class="callout warn"><div class="callout-title">不要把变量塞进词条里再拼回来</div><p>“已连接 3 台设备”不要拆成两段再插入数字：译者看不到上下文，语序无法调整，遇到复数更会露馅。一个完整句子加 <code>%1</code> 或 <code>%n</code>，是翻译可评审的最小单位。</p></div><h2 id="qt-翻译机制-上下文、抽取、加载与复数形式" tabindex="-1">Qt 翻译机制：上下文、抽取、加载与复数形式 <a class="header-anchor" href="#qt-翻译机制-上下文、抽取、加载与复数形式" aria-label="Permalink to &quot;Qt 翻译机制：上下文、抽取、加载与复数形式&quot;">​</a></h2><p>Qt 的翻译以“上下文 + 源文”为键。QObject 派生类里调用 <code>tr(&quot;Connect device&quot;)</code> 时，上下文默认是类名，所以两个类里同名的“Open”可以有不同译文；非 QObject 类可用 <code>Q_DECLARE_TR_FUNCTIONS(MyClass)</code> 获得 <code>tr()</code>，或直接调用 <code>QCoreApplication::translate(&quot;Context&quot;, &quot;source&quot;, &quot;disambiguation&quot;, n)</code>。静态表、枚举映射这类不在调用点上的字符串，用 <code>QT_TR_NOOP(&quot;...&quot;)</code> 或带显式上下文的 <code>QT_TRANSLATE_NOOP(&quot;Context&quot;, &quot;...&quot;)</code> 标记，让 <code>lupdate</code> 能抽取，使用时再交给 <code>translate()</code>。QML 中用 <code>qsTr(&quot;...&quot;)</code>，上下文来自 QML 文件。</p><p>构建流程是 <code>lupdate</code> 抽取源码生成 <code>.ts</code>，译者填写后用 <code>lrelease</code> 编成运行时 <code>.qm</code>。抽取发生在代码稳定之后，因此词条源文一旦上线就尽量不改；必须改时要在 <code>.ts</code> 中保留旧译文或标记 obsolete，避免整句变成“新词条”导致已有翻译全部丢失。可用 <code>lupdate -no-obsolete</code> 清理废弃条目（具体参数以本机 <code>lupdate --help</code> 为准）。翻译包应与程序版本一起编号发布，加载失败时回退源文并记日志。</p><p>复数由 <code>tr(&quot;%n alarm(s) pending&quot;, &quot;&quot;, count)</code> 触发：Qt 按当前语言规则选择第几个复数形式，并把 <code>%n</code> 替换为数字。不同语言的复数形式数由 CLDR 规则决定：中文 1 种，英文与德文 2 种，俄文 3 种，阿语 6 种（具体数字映射以 CLDR 规则为准，Demo 使用简化规则）。<code>.ts</code> 中这类词条标记 <code>numerus=&quot;yes&quot;</code>，每个 <code>numerusform</code> 对应一种形式；形式数量与 Qt 运行时预期不一致，就可能出现某个数量落不到正确译文，或 <code>%n</code> 没被替换。只写一种形式再让英文勉强通用，是所有语言里最常见的复数错误。</p><pre><code>
# 抽取、翻译、编译（命令以项目锁定版本的 lupdate/lrelease 为准）
lupdate src -ts i18n/app_zh_CN.ts i18n/app_de_DE.ts i18n/app_ru_RU.ts
lrelease -removeidentical i18n/*.ts -qm build/i18n/app_zh_CN.qm

# .ts 中一个俄语复数词条
&lt;message numerus=&quot;yes&quot;&gt;
  &lt;source&gt;%n alarm(s) pending&lt;/source&gt;
  &lt;translation&gt;
    &lt;numerusform&gt;Ожидает %n оповещение&lt;/numerusform&gt;
    &lt;numerusform&gt;Ожидают %n оповещения&lt;/numerusform&gt;
    &lt;numerusform&gt;Ожидают %n оповещений&lt;/numerusform&gt;
  &lt;/translation&gt;
&lt;/message&gt;

# 运行时：按界面语言列表加载，找不到就回退英文源文
QTranslator translator;
if (translator.load(QLocale(), &quot;app&quot;, &quot;_&quot;, &quot;i18n&quot;)) {
    QCoreApplication::installTranslator(&amp;translator);
}
QLocale uiLocale;                       // 显式设置格式区域，不随界面语言猜
QLabel *label = new QLabel(uiLocale.toString(1234567.89));  // 1,234,567.89 或 1.234.567,89
</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · 常见文案场景的推荐写法与反例（条件：Qt 6.8，Widgets 与 QML 混用项目）</caption><thead><tr><th>场景</th><th>推荐写法</th><th>反例与后果</th></tr></thead><tbody><tr><td>类内按钮/标签</td><td><code>tr(&quot;Disconnect device&quot;)</code></td><td>直接写中文字符串；无法抽取，切换语言不生效</td></tr><tr><td>非 QObject 或静态表</td><td><code>QCoreApplication::translate(&quot;Ctx&quot;, &quot;…&quot;)</code>；<code>QT_TRANSLATE_NOOP(&quot;Ctx&quot;, &quot;…&quot;)</code></td><td>在静态数组里调用 <code>tr()</code>；上下文错或抽取不到</td></tr><tr><td>带变量整句</td><td><code>tr(&quot;Connected to %1 (%2)&quot;).arg(host, port)</code></td><td>字符串相加；语序与格位无法翻译</td></tr><tr><td>计数与复数</td><td><code>tr(&quot;%n alarm(s) pending&quot;, &quot;&quot;, n)</code></td><td>写死“条/items”；俄语、阿语等形式错误</td></tr><tr><td>日期、数字、单位</td><td><code>QLocale</code> 的 <code>toString</code>；单位与数值分离</td><td>手拼 <code>yyyy-MM-dd</code>；小数点与千分位不符合地区习惯</td></tr><tr><td>QML 文本</td><td><code>qsTr(&quot;Sampling interval&quot;)</code>；需要稳定 ID 时用 <code>qsTrId()</code></td><td>在 JS 中拼接透明字符串；上下文不稳定、无法统一刷新</td></tr></tbody></table></div><h2 id="运行时切换、布局余量与-rtl-难的是已经打开的界面" tabindex="-1">运行时切换、布局余量与 RTL：难的是已经打开的界面 <a class="header-anchor" href="#运行时切换、布局余量与-rtl-难的是已经打开的界面" aria-label="Permalink to &quot;运行时切换、布局余量与 RTL：难的是已经打开的界面&quot;">​</a></h2><p>语言热切换分三步：加载或移除 <code>QTranslator</code>、刷新界面、刷新非界面文案。安装或移除 translator 会触发 <code>LanguageChange</code> 事件，Widgets 侧在 <code>changeEvent()</code> 中调用 <code>retranslateUi()</code> 更新 <code>ui-&gt;setupUi()</code> 生成的文本；自建控件要逐个更新标题、占位符、按钮与提示。QML 侧较新的 Qt 6 提供 <code>QQmlEngine::retranslate()</code>（Qt 6.7 起，按锁定版本核对），旧版本通常要重建页面或显式刷新绑定。真正容易漏的是第三类：模型缓存的译文、启动时生成的错误消息、单例服务中的状态文案、托盘提示、确认框文本。它们不在 <code>retranslateUi()</code> 范围内，却常占界面一半信息量。</p><p>建议是“模型存键，显示时翻译”：告警级别、设备状态在模型里保留枚举或稳定 ID，委托或视图绘制时再查当前译文；已显示的提示消息若需要随语言变化，保存“消息键 + 参数”，而不要保存已经翻译好的整句。日志与审计保留英文或键值，避免同一事件在不同语言下无法检索。热切换不要每次安装新 translator 而不移除旧的，否则文本会被多次替换或出现加载顺序混乱；保留一个应用级 translator 对象最简单可靠。</p><p>布局上要给文本膨胀留余量。中文四字按钮翻成德语常多出 30%–50%，俄语与芬兰语更长；固定 <code>setFixedWidth</code>、固定列宽、单行 <code>QLabel</code> 都会把译文裁掉。做法包括：按钮按最小宽度加布局权重，不按中文长度定死；表格列允许拖动、按内容估算初始宽度并设最小宽度；长文本用省略号加完整工具提示；至少以 125% 与 200% 缩放回归。伪本地化把源文按规则加长并加边界标记（如 <code>⟦…⟧</code>），在翻译交付前就能暴露截断与硬编码宽度：伪本地化下布局坏了，真实译文大概率也会坏。</p><p>从右向左（RTL）语言要求的不只是文字方向。布局管理器会按 <code>Qt::RightToLeft</code> 镜像排列，但硬编码的 <code>setContentsMargins(8, 0, 0, 0)</code>、方向箭头图标、带“左/右”字样的提示、进度条方向、图表坐标轴都要单独检查；图标可准备镜像版或用布局方向自动翻转，数字、IP、型号保持从左向右，混排时注意双向算法隔离。RTL 测试要覆盖主窗口、表格列顺序、展开箭头、滑块、时间轴、消息提示与确认框。字体方面，中文需要回退字体、阿语需要连写与整形；最小镜像缺字体时翻译再全也会显示方块。</p><h2 id="可运行-demo-词条-qa、复数选择与伪本地化" tabindex="-1">可运行 Demo：词条 QA、复数选择与伪本地化 <a class="header-anchor" href="#可运行-demo-词条-qa、复数选择与伪本地化" aria-label="Permalink to &quot;可运行 Demo：词条 QA、复数选择与伪本地化&quot;">​</a></h2><p>下面的 Demo 用六个词条与四个目标语言演示三类自动检查：缺失译文、占位符错配、复数形式数不足，以及“译文与原文相同”和“某复数形式缺 <code>%n</code>”这类告警；随后按简化 CLDR 规则为俄语、阿语选择 <code>n</code> 对应的复数形式，最后计算伪本地化膨胀率并对超出 1.30 的词条报警。它不调用 Qt，而是把 <code>.ts</code> 中可机器检查的约束用 Python 建模；复数规则为简化版，实际产品以 CLDR 与 Qt 规则为准。运行环境为 Python 3.12.14（2026-12-26），输出为实际运行结果。</p><pre><code>
&quot;&quot;&quot;i18n catalog QA: missing strings, placeholders, plural forms, pseudo-loc.&quot;&quot;&quot;
import re
import sys

LANGS = [&quot;zh_CN&quot;, &quot;ru_RU&quot;, &quot;de_DE&quot;, &quot;ar_SA&quot;]
PLURALS = {&quot;zh_CN&quot;: 1, &quot;ru_RU&quot;: 3, &quot;de_DE&quot;: 2, &quot;ar_SA&quot;: 6}
PSEUDO = str.maketrans({&quot;a&quot;: &quot;å&quot;, &quot;e&quot;: &quot;é&quot;, &quot;i&quot;: &quot;î&quot;, &quot;o&quot;: &quot;ö&quot;, &quot;u&quot;: &quot;ü&quot;,
                        &quot;c&quot;: &quot;ç&quot;, &quot;n&quot;: &quot;ñ&quot;, &quot;s&quot;: &quot;š&quot;, &quot;y&quot;: &quot;ý&quot;, &quot;z&quot;: &quot;ž&quot;})
PAD = &quot;····&quot;
BUDGET = 1.30

MESSAGES = [
    {&quot;ctx&quot;: &quot;MainWindow&quot;, &quot;src&quot;: &quot;Connect device&quot;,
     &quot;tr&quot;: {&quot;zh_CN&quot;: &quot;连接设备&quot;, &quot;ru_RU&quot;: &quot;Подключить устройство&quot;,
            &quot;de_DE&quot;: &quot;Gerät verbinden&quot;, &quot;ar_SA&quot;: &quot;توصيل الجهاز&quot;}},
    {&quot;ctx&quot;: &quot;MainWindow&quot;, &quot;src&quot;: &quot;Connected to %1 (%2)&quot;,
     &quot;tr&quot;: {&quot;zh_CN&quot;: &quot;已连接 %1（%2）&quot;, &quot;ru_RU&quot;: &quot;Подключено к %1&quot;,
            &quot;de_DE&quot;: &quot;Verbunden mit %1 (%2)&quot;, &quot;ar_SA&quot;: &quot;متصل بـ %1 (%2)&quot;}},
    {&quot;ctx&quot;: &quot;AlarmView&quot;, &quot;src&quot;: &quot;%n alarm(s) pending&quot;, &quot;plural&quot;: True,
     &quot;tr&quot;: {&quot;zh_CN&quot;: [&quot;%n 条告警待处理&quot;],
            &quot;ru_RU&quot;: [&quot;Ожидает %n оповещение&quot;, &quot;Ожидают %n оповещения&quot;, &quot;Ожидают %n оповещений&quot;],
            &quot;de_DE&quot;: [&quot;%n ausstehende Meldung&quot;, &quot;ausstehende Meldungen&quot;],
            &quot;ar_SA&quot;: [&quot;لا توجد إنذارات معلقة&quot;, &quot;إنذار واحد معلق&quot;, &quot;إنذاران معلقان&quot;,
                      &quot;%n إنذارات معلقة&quot;, &quot;%n إنذارًا معلقًا&quot;, &quot;%n إنذار معلق&quot;]}},
    {&quot;ctx&quot;: &quot;UpdateDialog&quot;, &quot;src&quot;: &quot;Firmware update&quot;,
     &quot;tr&quot;: {&quot;zh_CN&quot;: &quot;固件更新&quot;, &quot;ru_RU&quot;: None,
            &quot;de_DE&quot;: &quot;Firmware-Aktualisierung&quot;, &quot;ar_SA&quot;: &quot;تحديث البرنامج الثابت&quot;}},
    {&quot;ctx&quot;: &quot;TrendView&quot;, &quot;src&quot;: &quot;Sampling interval&quot;,
     &quot;tr&quot;: {&quot;zh_CN&quot;: &quot;采样间隔&quot;, &quot;ru_RU&quot;: &quot;Интервал опроса&quot;,
            &quot;de_DE&quot;: &quot;Abtastintervall&quot;, &quot;ar_SA&quot;: &quot;فاصل أخذ العينات&quot;}},
    {&quot;ctx&quot;: &quot;StatusBar&quot;, &quot;src&quot;: &quot;Last frame&quot;,
     &quot;tr&quot;: {&quot;zh_CN&quot;: &quot;最后一帧&quot;, &quot;ru_RU&quot;: &quot;Последний кадр&quot;,
            &quot;de_DE&quot;: &quot;Last frame&quot;, &quot;ar_SA&quot;: &quot;آخر إطار&quot;}},
]


def placeholders(text):
    return set(re.findall(r&quot;%(\\d+)&quot;, text))


def has_n(text):
    return &quot;%n&quot; in text


def issues_for(msg, lang):
    out = []
    val = msg[&quot;tr&quot;].get(lang)
    if val is None:
        return [(&quot;FAIL&quot;, &quot;missing translation&quot;)]
    forms = val if isinstance(val, list) else [val]
    want = PLURALS[lang] if msg.get(&quot;plural&quot;) else 1
    if len(forms) != want:
        out.append((&quot;FAIL&quot;, f&quot;plural forms {len(forms)} != {want}&quot;))
    for idx, form in enumerate(forms, 1):
        if form == msg[&quot;src&quot;]:
            out.append((&quot;WARN&quot;, f&quot;form {idx} identical to source&quot;))
        if msg.get(&quot;plural&quot;) and not has_n(form):
            out.append((&quot;WARN&quot;, f&quot;form {idx} has no %n (count hidden)&quot;))
        miss = placeholders(msg[&quot;src&quot;]) - placeholders(form)
        extra = placeholders(form) - placeholders(msg[&quot;src&quot;])
        if miss or extra:
            out.append((&quot;FAIL&quot;, f&quot;form {idx} placeholders missing={sorted(miss)} extra={sorted(extra)}&quot;))
    return out


def plural_index(lang, n):
    if lang == &quot;zh_CN&quot;:
        return 0
    if lang == &quot;de_DE&quot;:
        return 0 if n == 1 else 1
    if lang == &quot;ru_RU&quot;:
        if n % 10 == 1 and n % 100 != 11:
            return 0
        if n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14):
            return 1
        return 2
    if lang == &quot;ar_SA&quot;:
        if n == 0:
            return 0
        if n == 1:
            return 1
        if n == 2:
            return 2
        if 3 &lt;= n % 100 &lt;= 10:
            return 3
        if 11 &lt;= n % 100 &lt;= 99:
            return 4
        return 5
    return 1


def pseudo(src):
    return &quot;⟦&quot; + src.translate(PSEUDO) + &quot;⟧&quot; + PAD


def main():
    sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
    print(f&quot;== Catalog QA: {len(MESSAGES)} messages x {len(LANGS)} locales ==&quot;)
    for lang in LANGS:
        fails = warns = 0
        for msg in MESSAGES:
            for level, detail in issues_for(msg, lang):
                if level == &quot;FAIL&quot;:
                    fails += 1
                else:
                    warns += 1
                print(f&quot;  [{level}] {lang}: {msg[&#39;ctx&#39;]} / \\&quot;{msg[&#39;src&#39;][:24]}\\&quot; -&gt; {detail}&quot;)
        if fails == 0 and warns == 0:
            print(f&quot;  [PASS] {lang}: 0 fail, 0 warn&quot;)
        else:
            print(f&quot;  [SUMMARY] {lang}: {fails} fail, {warns} warn&quot;)

    print(&quot;== Plural selection: &#39;%n alarm(s) pending&#39; ==&quot;)
    msg = MESSAGES[2]
    for n in (0, 1, 2, 5, 21):
        ru = msg[&quot;tr&quot;][&quot;ru_RU&quot;][plural_index(&quot;ru_RU&quot;, n)].replace(&quot;%n&quot;, str(n))
        ar = msg[&quot;tr&quot;][&quot;ar_SA&quot;][plural_index(&quot;ar_SA&quot;, n)].replace(&quot;%n&quot;, str(n))
        print(f&quot;  n={n:&lt;2} ru={ru} | ar={ar}&quot;)

    print(f&quot;== Pseudo-localization expansion (budget {BUDGET:.2f}) ==&quot;)
    rows = sorted(((len(pseudo(m[&quot;src&quot;])) / len(m[&quot;src&quot;]), m[&quot;src&quot;]) for m in MESSAGES),
                  reverse=True)
    for ratio, src in rows:
        flag = &quot;OVER&quot; if ratio &gt; BUDGET else &quot;ok&quot;
        print(f&quot;  {ratio:.2f} {flag:4} {src}&quot;)


if __name__ == &quot;__main__&quot;:
    main()
</code></pre><p>本机实际输出如下。俄语有两处 FAIL：<code>Connected to %1 (%2)</code> 的译文缺 <code>%2</code>，以及 <code>Firmware update</code> 没有译文；德语有一处复数形式缺 <code>%n</code>，以及 <code>Last frame</code> 与原文相同、疑似未翻译；阿语形式 0/1/2 缺 <code>%n</code> 被记为 WARN，但在阿语中“没有告警”“一条告警”“两条告警”本来可以不出现数字，这类提示必须由译者判断而不是一律判死。复数选择输出可以看到俄语在 0、1、2、5、21 上分别落入不同形式，阿语也按 0/1/2/3–10/11–99 规则切换；伪本地化下 <code>Last frame</code> 膨胀到 1.60 倍，短标签是最容易截断的地方。</p><pre><code>
== Catalog QA: 6 messages x 4 locales ==
  [PASS] zh_CN: 0 fail, 0 warn
  [FAIL] ru_RU: MainWindow / &quot;Connected to %1 (%2)&quot; -&gt; form 1 placeholders missing=[&#39;2&#39;] extra=[]
  [FAIL] ru_RU: UpdateDialog / &quot;Firmware update&quot; -&gt; missing translation
  [SUMMARY] ru_RU: 2 fail, 0 warn
  [WARN] de_DE: AlarmView / &quot;%n alarm(s) pending&quot; -&gt; form 2 has no %n (count hidden)
  [WARN] de_DE: StatusBar / &quot;Last frame&quot; -&gt; form 1 identical to source
  [SUMMARY] de_DE: 0 fail, 2 warn
  [WARN] ar_SA: AlarmView / &quot;%n alarm(s) pending&quot; -&gt; form 1 has no %n (count hidden)
  [WARN] ar_SA: AlarmView / &quot;%n alarm(s) pending&quot; -&gt; form 2 has no %n (count hidden)
  [WARN] ar_SA: AlarmView / &quot;%n alarm(s) pending&quot; -&gt; form 3 has no %n (count hidden)
  [SUMMARY] ar_SA: 0 fail, 3 warn
== Plural selection: &#39;%n alarm(s) pending&#39; ==
  n=0  ru=Ожидают 0 оповещений | ar=لا توجد إنذارات معلقة
  n=1  ru=Ожидает 1 оповещение | ar=إنذار واحد معلق
  n=2  ru=Ожидают 2 оповещения | ar=إنذاران معلقان
  n=5  ru=Ожидают 5 оповещений | ar=5 إنذارات معلقة
  n=21 ru=Ожидает 21 оповещение | ar=21 إنذارًا معلقًا
== Pseudo-localization expansion (budget 1.30) ==
  1.60 OVER Last frame
  1.43 OVER Connect device
  1.40 OVER Firmware update
  1.35 OVER Sampling interval
  1.32 OVER %n alarm(s) pending
  1.30 ok   Connected to %1 (%2)
</code></pre><p>验证方式：把俄语 <code>Connected to %1 (%2)</code> 的译文补上 <code>%2</code>，确认 FAIL 消失；把阿语与德语的复数形式补上 <code>%n</code>，确认 WARN 消失；把 <code>PLURALS[&quot;ru_RU&quot;]</code> 改为 1，确认出现“形式数不足”的 FAIL；把德语 <code>Last frame</code> 改成 <code>Letztes Bild</code>，确认同原文告警消失。生产环境里，脚本应读取 <code>lrelease</code> 之前的 <code>.ts</code> 或翻译平台导出的表格，并与 <code>lupdate -no-obsolete</code> 后的词条集合比对；Qt 运行时不做占位符检查，缺失参数会原样留下，不能指望它兜底。</p><h2 id="本地化发行流程与验收清单" tabindex="-1">本地化发行流程与验收清单 <a class="header-anchor" href="#本地化发行流程与验收清单" aria-label="Permalink to &quot;本地化发行流程与验收清单&quot;">​</a></h2><p>把翻译当成一次性外包，问题会在每次发版时重演。可执行流程是：代码冻结前完成字符串评审，确认无拼接句与缺失上下文；冻结后运行 <code>lupdate</code> 生成增量 <code>.ts</code>，把新增、变更、废弃词条分开交给译者，附截图与上下文；译者返回后跑词条 QA 与 <code>lrelease</code>；最后在真机上按语言矩阵走查。术语表与翻译记忆随项目版本管理，变更词条时同步更新，否则“告警”与“报警”会在同一界面混用。</p><p>语言包按版本发布并带清单：每个 <code>.qm</code> 记录程序版本、翻译版本、完成度与校验和；运行时只加载匹配的包，缺失或不匹配时回退源文并在“关于”页显示状态。未翻译词条保持源文并写入统计。语言列表排序稳定，切换后记住选择并在下次启动生效；首次启动按系统界面语言探测，探测不到再用默认语言。</p><div class="table-wrap"><table class="data"><caption>表 3 · 目标语言矩阵与验收重点（复数形式数按 CLDR 概览，具体以 CLDR 与 Qt 版本为准）</caption><thead><tr><th>语言/区域</th><th>复数形式</th><th>布局与方向风险</th><th>验收重点</th></tr></thead><tbody><tr><td>中文（zh_CN）</td><td>1</td><td>中文短，按钮按中文定宽后换语言截断</td><td>译文不受硬编码中文宽度限制；源文回退正确</td></tr><tr><td>德文（de_DE）</td><td>2</td><td>复合词长，按钮/列头截断，小数点与千分位相反</td><td>膨胀 30%–50% 布局；数字与日期格式</td></tr><tr><td>俄文（ru_RU）</td><td>3</td><td>长词多，短标签易溢出，复数按 1/2–4/其它 分形</td><td>0、1、2、5、21 等边界计数；复数形式数</td></tr><tr><td>阿语（ar_SA）</td><td>6</td><td>从右向左、图标镜像、混排数字与型号</td><td>RTL 布局与表头顺序；字体连写；0/1/2/3–10/11–99 形式</td></tr></tbody></table></div><ol class="steps"><li><strong>冻结源文</strong>：完成文案评审，整句抽取，补齐上下文与截图；确认无拼接与硬编码中文。</li><li><strong>抽取与增量交付</strong>：运行 <code>lupdate</code>，按新增/变更/废弃清单交付；旧译文尽量复用，废弃词条显式清理。</li><li><strong>自动词条 QA</strong>：检查缺失、占位符、复数形式数、原文相同、伪本地化膨胀；FAIL 阻断，WARN 人工判断。</li><li><strong>编译、回退与归档</strong>：<code>lrelease</code> 无告警；缺 <code>.qm</code>、损坏包、错误语言代码时回退源文；归档语言包版本、完成度与校验和。</li><li><strong>真机走查</strong>：覆盖主流程、错误提示、空状态、对话框、托盘、导出与打印；每种语言至少一次热切换，并检查 125%/200% 缩放、RTL 镜像与图标方向。</li><li><strong>格式与区域</strong>：日期、时间、小数、千分位、单位、时区按 <code>QLocale</code> 设置验证；界面语言与格式区域可独立配置。</li></ol><div class="callout key"><div class="callout-title">可翻译、可刷新、可放下</div><p>国际化是否合格，可用三问判断：每句用户可见文本是否以完整句子进入翻译表？切换语言后，已打开的界面与缓存文案是否都能刷新？译文变长 40%、方向反过来时，布局是否还成立？三问都答“是”，翻译才是工程的一部分；否则只是最后一层贴纸，揭掉就会看到界面被中文宽度与英文语序写死。</p></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol class="sources"><li>Qt Group, <em>Internationalization</em>（官方文档，A）：Qt 国际化总体流程、<code>tr()</code>、复数、<code>QT_TR_NOOP</code>、<code>QLocale</code> 与翻译文件加载。<a href="https://doc.qt.io/qt-6/internationalization.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QTranslator</em> 与 <em>QCoreApplication::installTranslator</em>（官方文档，A）：翻译加载、按区域回退、安装/移除时的 <code>LanguageChange</code> 行为与复数处理。<a href="https://doc.qt.io/qt-6/qtranslator.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QLocale</em>（官方文档，A）：数字、日期、货币与单位的区域格式化，界面语言与格式区域的独立设置。<a href="https://doc.qt.io/qt-6/qlocale.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>Qt Linguist Manual: Translators</em>（官方文档，A）：<code>lupdate</code>/<code>lrelease</code>、<code>.ts</code> 结构与 <code>numerusform</code> 的使用方式。<a href="https://doc.qt.io/qt-6/linguist-translators.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Unicode Consortium, <em>CLDR Plural Rules</em>（标准规范，A）：各语言复数类别与数量映射规则，是 Qt 复数形式数量的依据。<a href="https://cldr.unicode.org/index/cldr-spec/plural-rules" target="_blank" rel="noopener">cldr.unicode.org</a></li><li>Unicode Consortium, <em>UAX #9: Unicode Bidirectional Algorithm</em>（标准规范，A）：RTL 混排与双向文本的处理基础，用于理解型号、IP、数字混排问题。<a href="https://www.unicode.org/reports/tr9/" target="_blank" rel="noopener">unicode.org</a></li><li>IETF, <em>RFC 5646: Tags for Identifying Languages</em>（标准规范，A）：BCP 47 语言标签与 <code>zh-Hans-CN</code> 这类带脚本标签的表示，供语言设置与包命名参考。<a href="https://www.rfc-editor.org/rfc/rfc5646" target="_blank" rel="noopener">rfc-editor.org</a></li><li>本页 Demo 与项目复盘（工程经验，D）：词条数据、简化复数规则与伪本地化膨胀率为脚本构造；输出为本机 2026-12-26 使用 Python 3.12.14 的实际运行结果；现场截断、复数错用与切换后残留为匿名化复盘。</li></ol><p><strong>边界：</strong>本文以 Qt 6.8 LTS 的 Widgets/QML 桌面应用为基线，语言集合仅作验收示例，不代表产品必须支持这些语言。Demo 未调用 Qt、也不解析真实 <code>.ts</code>，复数规则是 CLDR 的简化近似（如阿语 11–99 的细分、俄语 12–14 例外），上线前应以 CLDR 与 Qt 锁定版本的复数表核对；伪本地化按固定追加字符模拟膨胀，真实膨胀随语言与词长变化。RTL 支持范围、字体回退、语言包签名与翻译记忆存储需按项目实际与 Qt 版本文档确认；本文未覆盖输入法、语音播报与本地化法务合规。</p>`,36)])])}const m=o(a,[["render",r]]);export{p as __pageData,m as default};
