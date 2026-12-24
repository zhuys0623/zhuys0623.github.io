import{_ as e,o,c as r,a6 as a}from"./chunks/framework.CQJJZeXE.js";const m=JSON.parse('{"title":"CSV/Excel 与数据导出：大文件、编码与事务性","description":"从点“导出”卡 40 秒、Excel 少 3 万行且中文乱码、乘法公式注入的现场切入，讲清 CSV/XLSX 上限、流式写入、UTF-8 BOM、CSV 注入、原子提交与失败清理，并给出 10 万行流式导出与 XLSX 写入的可运行 Demo。","frontmatter":{"title":"CSV/Excel 与数据导出：大文件、编码与事务性","description":"从点“导出”卡 40 秒、Excel 少 3 万行且中文乱码、乘法公式注入的现场切入，讲清 CSV/XLSX 上限、流式写入、UTF-8 BOM、CSV 注入、原子提交与失败清理，并给出 10 万行流式导出与 XLSX 写入的可运行 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/04-data/data-export-import.md","filePath":"host/04-data/data-export-import.md","lastUpdated":1798101588000}'),d={name:"host/04-data/data-export-import.md"};function n(s,t,l,c,i,p){return o(),r("div",null,[...t[0]||(t[0]=[a(`<header class="doc-head"><div class="eyebrow">HOST · 04 · 数据、线程与性能</div><h1>CSV/Excel 与数据导出：大文件、编码与事务性</h1><p class="doc-lead">导出按钮看起来只是“把表格写成文件”，实际上同时撞上三堵墙：内存与界面响应、Excel 的行列上限与编码习惯、以及下游系统对“一个完整文件”的期待。一次把 8 小时四通道数据拼成字符串再写盘，可能卡死 40 秒；一个没有 BOM 的 UTF-8 CSV 在中文 Excel 里就是乱码；写到一半失败留下的半截文件，可能被 MES 当成完整批次入库。本文把导出当成一条有校验、有进度、可回滚的流式事务来讲，并给出可运行 Demo。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-DATA-EXPORT</span><span class="chip">维度：导出 / 编码 / 事务</span><span class="chip tone-brand">基线：Qt 6.8 LTS · CSV / XLSX / Python 3.12</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-24</span></div></header><div class="callout key"><div class="callout-title">导出的四条硬规则</div><ul><li><strong>流式写，不要拼大树：</strong>一行一行写进临时文件，内存与总行数无关；界面只显示进度，不阻塞事件循环。</li><li><strong>编码写死：</strong>给人看的 CSV 用 UTF-8 + BOM（并确认 Excel 版本），给机器读的 CSV 用无 BOM UTF-8；时间用 ISO 8601 UTC，数值用 C 小数点。</li><li><strong>先写临时文件，校验后再原子改名：</strong>失败、取消、崩溃都不应让最终路径出现半截文件；重名旧文件应保持原样或被完整替换。</li><li><strong>别把 Excel 当数据库：</strong>单表上限 1 048 576 行 × 16 384 列；长时高频数据要么拆表/分文件，要么走 CSV/数据库，Excel 只做摘要与抽样。</li></ul></div><h2 id="工程现场-点-导出-卡-40-秒-excel-少-3-万行还乱码" tabindex="-1">工程现场：点“导出”卡 40 秒，Excel 少 3 万行还乱码 <a class="header-anchor" href="#工程现场-点-导出-卡-40-秒-excel-少-3-万行还乱码" aria-label="Permalink to &quot;工程现场：点“导出”卡 40 秒，Excel 少 3 万行还乱码&quot;">​</a></h2><p>某储能测试上位机需要按时间段导出 8 个工位、4 个通道的采样数据。第一版实现很直接：在按钮槽里遍历数据库结果，把每行拼成一个 <code>QStringList</code>，全部放进一个 <code>QList</code>，最后 <code>join</code> 成一个大字符串，一次性写文件。测试数据是 8 小时、1 kHz、4 通道，约 1.15 亿行；点导出后窗口 40 秒无响应，内存从 500 MB 涨到 4 GB 以上，部分机器直接闪退。勉强导出的 CSV 用 Excel 打开，开头中文工位名变成乱码，末尾大约 3 万行“消失”了；再后来安全扫描又报了一条“CSV 公式注入”，因为某个配方名称以 <code>=</code> 开头。</p><p>问题有四层。第一，数据量：1.15 亿行文本，不管怎么拼都不该进内存，更不该在 GUI 线程里拼。第二，Excel 上限：单表只有 1 048 576 行，超出部分打开时会被截断或需要拆表，用户看到“少 3 万行”其实只是把 8 小时数据塞进一个表的必然结果。第三，编码：Qt 5 时代未显式指定编码的 <code>QTextStream</code> 在中文 Windows 上按本地代码页写，升级到 Qt 6 后默认 UTF-8 又不带 BOM；Excel 双击打开无 BOM UTF-8 时，在部分版本/区域设置下仍会按 ANSI 解释。第四，事务性：程序直接写最终路径，用户点取消或磁盘写满时，路径上已经留下了半截 CSV，下游 MES 轮询目录时把它当成完整文件读走。</p><p>这些问题各有标准解法，但顺序很重要：先选对格式与切分策略（别让 Excel 承载它承载不了的数据），再设计流式写入与编码，最后用原子提交与校验保证“下游只看到完整文件”。</p><h2 id="格式选型-csv、xlsx-与它们的硬上限" tabindex="-1">格式选型：CSV、XLSX 与它们的硬上限 <a class="header-anchor" href="#格式选型-csv、xlsx-与它们的硬上限" aria-label="Permalink to &quot;格式选型：CSV、XLSX 与它们的硬上限&quot;">​</a></h2><p>CSV 是纯文本、无格式、按行组织的表格，几乎所有工具都能读，流式写非常自然；它没有标准的“行数上限”，但 Excel 打开 CSV 时仍受自身网格限制：单表最多 1 048 576 行（含表头，即 1 048 575 行数据）、16 384 列，单元格文本上限 32 767 个字符。XLSX 是压缩的 XML 包，支持多工作表、格式、公式、合并单元格与列宽，适合人读；但它同样受每表 1 048 576 行 × 16 384 列限制，而且“内存里建一个完整工作簿”很容易把大表变成 OOM。对于 1.15 亿行的 8 小时原始数据，正确做法不是“导出成一个 Excel”，而是：按工位或按小时拆成多文件/多工作簿；或导出 CSV 给分析/回放程序；Excel 只做抽样、摘要或前 N 行预览。</p><p>选型时可以按“谁读、读多少、要不要格式”三问决定。给 MES、分析脚本、回放器读：CSV（或直接数据库/Parquet 等），无 BOM、UTF-8、表头稳定、字段含义写进数据字典；给工艺工程师看：XLSX，带单位、冻结首行、筛选、列宽与必要的说明页，但数据量受限；给业务系统交换：优先 JSON/接口，CSV 仅作为失败重传的落盘格式。不要用“把 HTML 存成 .xls”这种伪 Excel 方案，它在新版 Excel 里会弹格式警告，且公式与编码行为不可控；也不要在服务端依赖本机安装 Excel 的 COM 自动化，它需要桌面会话、容易卡死，升级 Office 后行为也会变。</p><div class="table-wrap"><table class="data"><caption>表 1 · CSV 与 XLSX 的适用边界（条件：Windows Excel；上限以 Microsoft 官方规格页为准）</caption><thead><tr><th>维度</th><th>CSV</th><th>XLSX</th><th>工程建议</th></tr></thead><tbody><tr><td>单表行数/列数</td><td>文件本身无硬上限；Excel 打开为 1 048 576 行 × 16 384 列</td><td>1 048 576 行 × 16 384 列</td><td>超过约 100 万行必须拆表/拆文件</td></tr><tr><td>单元格内容</td><td>纯文本；逗号、引号、换行需按 RFC 4180 转义</td><td>文本上限 32 767 字符；支持富文本、公式</td><td>长文本与备注不要塞进数据表</td></tr><tr><td>内存模型</td><td>可逐行流式写，内存 O(1)</td><td>普通库全量建模会 O(rows)；有 write_only/constant memory 模式</td><td>大表用流式 API；不要 pandas 整表导出</td></tr><tr><td>格式与多表</td><td>无格式、单表；可用文件名/列前缀模拟</td><td>多工作表、格式、公式、冻结、筛选</td><td>人读报告用 XLSX；机器交换用 CSV</td></tr><tr><td>编码</td><td>由写入方决定；无元数据说明</td><td>内部为 XML + 共享字符串表，UTF-8 语义</td><td>CSV 必须约定 BOM 与编码，不能“看环境”</td></tr><tr><td>生成方式</td><td>Qt <code>QTextStream</code> / 标准库即可</td><td>Qt 无官方 Excel 模块；可用第三方库或 Python 侧车</td><td>把 XLSX 生成放独立 worker/服务，别卡 UI</td></tr></tbody></table></div><h2 id="流式导出-内存账、吞吐与进度" tabindex="-1">流式导出：内存账、吞吐与进度 <a class="header-anchor" href="#流式导出-内存账、吞吐与进度" aria-label="Permalink to &quot;流式导出：内存账、吞吐与进度&quot;">​</a></h2><p>流式导出的核心是：不要构造“所有行”的集合，而是从数据源（数据库游标、环形缓冲、分页查询）一页页取，一页页格式化，写入文件流。CSV 每行几十字节，写 10 万行约 5.9 MB；如果先把它们拼成 <code>QStringList</code>，每行都有一份 <code>QString</code> 对象与堆分配，100 万行就会多出上百 MB，更别说 1 亿行。Qt 里用 <code>QSaveFile</code> 打开临时文件、用 <code>QTextStream</code> 逐行写，每次 <code>operator&lt;&lt;</code> 的格式化成本远小于构造整表；把进度回调放在每 N 行（如 1 000 行）一次，界面按 100 ms 节流刷新，用户能看到“已写 12 300 000 / 115 200 000 行”，也能随时取消。</p><p>时间预算要按数量级算。本文 Python Demo 写 10 万行 6 列 CSV 约 <code>1.02 s</code>，文件 5 905 233 字节（约 59 B/行）。按这个速率，1.15 亿行约需 19 分钟、约 6.8 GB 文本，还不含磁盘与数据库读取的波动；C++ 流式写通常更快，但磁盘顺序写、编码转换与数据库分页仍是瓶颈。因此“导出 8 小时全量”在产品上应明确：要么允许十分钟级后台任务并显示进度，要么改为按小时/工位拆文件、或只导出统计摘要与异常段。不要给用户一个“导出”按钮却没有任何时间与空间预算。</p><p>写入路径要用 <code>QSaveFile</code>（或“同目录临时文件 + <code>rename</code>”）：<code>QSaveFile</code> 会先写临时文件，只有 <code>commit()</code> 成功才移动到最终路径；<code>cancelWriting()</code> 让本次写入作废；写失败（磁盘满、权限）时 <code>commit()</code> 返回 false 并清理临时文件。注意：<code>QSaveFile</code> 的临时文件必须在目标同目录/同卷，才能用原子 rename 替换；跨卷会退化为复制。写入后要检查 <code>QTextStream::status()</code> 与 <code>QSaveFile::error()</code>，不要只看 <code>out.flush()</code> 是否返回；最后校验行数/字节数/摘要，再提交。若目标文件正被 Excel 打开，rename/commit 会失败，此时应提示“文件被占用”、让用户关闭或另存新文件名，而不是悄悄写到一半。</p><pre><code>// 行预算（示意）：8 h × 4 通道 × 1 kHz
samples   = 8 × 3600 × 4 × 1000 = 115 200 000 行
row_bytes ≈ 59 B（6 列，含 ISO 时间戳与 2 位小数；见 Demo 实测）
csv_size  ≈ 115 200 000 × 59 B = 6.80 GB
sheets    = ceil(115 200 000 / 1 048 575) = 110 张表（单表仅 1 048 575 行数据）
write_at_100k_rows_per_second ≈ 1 152 s ≈ 19.2 min（理想下限，不含 DB/磁盘波动）
</code></pre><div class="table-wrap"><table class="data"><caption>表 2 · CSV 中不同数据类型的坑与写法（条件：中文 Windows Excel 与人读场景）</caption><thead><tr><th>数据</th><th>直接写的后果</th><th>建议写法</th><th>说明</th></tr></thead><tbody><tr><td>中文/非 ASCII 文本</td><td>无 BOM UTF-8 在部分 Excel 中乱码</td><td>UTF-8 + BOM（<code>utf-8-sig</code>）；机器读则无 BOM</td><td>读写两端都要声明；不要依赖系统代码页</td></tr><tr><td>时间</td><td>本地格式化、缺时区，跨时区对不上</td><td>ISO 8601 + UTC，如 <code>2026-12-24T15:00:00.000Z</code></td><td>同时给 <code>t_ms</code> 或采样序号便于机器对齐</td></tr><tr><td>浮点数值</td><td>本地小数逗号、科学计数、精度丢失</td><td>C locale 小数点，固定小数位；ID 不用数值格式</td><td>Excel 数值仅约 15 位有效数字；长 ID 存文本</td></tr><tr><td>前导零编号</td><td><code>00123</code> 变成 <code>123</code></td><td>作为文本写入；必要时前置制表符/引号策略</td><td>人读与机读要约定同一规则</td></tr><tr><td>逗号/引号/换行</td><td>列错位、行断裂</td><td>按 RFC 4180：含特殊字符的字段加双引号，内部引号双写</td><td>用成熟 CSV 库，不手拼逗号</td></tr><tr><td>公式开头文本</td><td>被 Excel 当公式执行（CSV 注入）</td><td>对 <code>= + - @</code> 起头的文本前置单引号或空格</td><td>只对文本字段处理，负数数值不要误伤</td></tr><tr><td>超长文本</td><td>Excel 单元格 32 767 字符上限，超出报错/截断</td><td>截断并提示，或放备注文件/单独列</td><td>不要在数据列里塞整段日志</td></tr></tbody></table></div><h2 id="编码、换行与-csv-注入" tabindex="-1">编码、换行与 CSV 注入 <a class="header-anchor" href="#编码、换行与-csv-注入" aria-label="Permalink to &quot;编码、换行与 CSV 注入&quot;">​</a></h2><p>编码要显式确定。Qt 6 的 <code>QTextStream</code> 默认 UTF-8 且不写 BOM；给 Excel 看的 CSV 应设置 <code>setEncoding(QStringConverter::Utf8)</code> 与 <code>setGenerateByteOrderMark(true)</code>，行尾用 <code>\\r\\n</code>（Windows 习惯，RFC 4180 也推荐 CRLF）；写完后用十六进制看前三个字节应为 <code>EF BB BF</code>。给机器学习或 Linux 工具读的 CSV 则通常不要 BOM，并在接口文档里声明“UTF-8 无 BOM、LF、C locale 数值”。同一份数据若要同时给两类下游，最好分别生成，而不是在两端反复争论“为什么多了一个不可见字符”。</p><p>CSV 注入（CSV Injection / Formula Injection）常被当作“只是数据格式问题”，其实它是执行面风险：单元格以 <code>=</code>、<code>+</code>、<code>-</code>、<code>@</code> 开头时，Excel 会把它当公式解析；<code>=cmd|&#39; /C calc&#39;!A0</code> 这类载荷在用户打开文件、启用内容时可能触发外部程序。OWASP 建议在导出前对这类文本做转义（常见做法是前置单引号 <code>&#39;</code> 或空格，或用引号包裹并配合策略）。要点是<strong>只对文本字段做</strong>：数值列里的 <code>-1.25</code> 是合法负数，不能因为以 <code>-</code> 开头就加引号，否则 Excel 会把整列当文本。也可以在界面导出时提供“纯数据模式”与“Excel 安全模式”，并在文件说明中写明转义规则。</p><p>换行与引号交给成熟实现。按 RFC 4180，字段里含逗号、双引号、CR/LF 时整个字段用双引号包住，内部双引号写成两个；字段前后的空格可保留在引号内。不要用“逗号分割 + 简单替换”自己拼 CSV：一旦某列日志里含逗号或换行，列数就乱了，下游按列号读会静默错位。Python 的 <code>csv</code> 模块、Qt 侧自写的 <code>csvQuote</code> 都应遵守同一规则，并用“含逗号、含引号、含换行、空字段、全空格”的边界样本做往返测试。读取端也应按 RFC 4180 的状态机解析，而不是 <code>split(&#39;,&#39;)</code>；同时限制单字段与单行长度，避免恶意或损坏文件耗尽内存。</p><h2 id="事务性-临时文件、原子提交与失败清理" tabindex="-1">事务性：临时文件、原子提交与失败清理 <a class="header-anchor" href="#事务性-临时文件、原子提交与失败清理" aria-label="Permalink to &quot;事务性：临时文件、原子提交与失败清理&quot;">​</a></h2><p>导出是一个写事务：开始前校验参数与可用空间，写入中逐行报告进度并响应取消，结束时验证行数与摘要，最后原子提交。用 <code>QSaveFile</code> 或“同目录 <code>.tmp</code> + <code>os.replace</code>”都能保证最终路径不会出现半截文件；在 Windows 上重命名覆盖已存在文件时，如果目标正被 Excel 打开，会失败，应捕获并清晰提示。失败路径要清理临时文件：<code>QSaveFile</code> 析构或 <code>cancelWriting()</code> 会处理它自己的临时文件；自己实现的 <code>.tmp</code> 要在 <code>finally</code>/析构里删除。应用异常退出留下的临时文件，可在下次启动时按“文件名模式 + 修改时间”清理，但不要误删用户正在导出的文件（用唯一后缀或进程 ID）。</p><p>更完整的提交协议可以加一个“完成标记”：先在临时文件写完并校验，原子改名为最终文件，再写一个同名 <code>.done</code> 或更新清单；下游只处理有完成标记的文件。若没有清单机制，至少保证“最终文件名只在完整写完时出现”。对需要覆盖旧文件的场景，先把旧文件改名归档或保留版本号，再提交新文件；这样回滚只需恢复旧文件。并发导出要单飞：同一目标文件同时被两个任务写会互相覆盖，应在应用层加锁或用唯一文件名；取消后重新导出时，旧临时文件要清理，不能把上次的半截内容续上。</p><div class="table-wrap"><table class="data"><caption>表 3 · 导出失败点与处理（条件：本地磁盘导出，下游按文件轮询）</caption><thead><tr><th>失败点</th><th>如果没有处理</th><th>正确处理</th><th>验证方式</th></tr></thead><tbody><tr><td>磁盘写满</td><td>最终路径留下半截文件</td><td>写临时文件；<code>commit</code> 失败则丢弃并保留旧文件</td><td>构造小容量卷或注入写失败</td></tr><tr><td>用户取消</td><td>半截文件被下游读走</td><td><code>cancelWriting()</code>/删除临时文件；最终文件不出现</td><td>写 50% 后点取消，检查目录</td></tr><tr><td>进程崩溃/断电</td><td>临时文件残留；最终文件可能损坏</td><td>临时文件 + 原子改名；启动清理陈旧 tmp</td><td>导出中强杀进程后重启</td></tr><tr><td>目标被 Excel 占用</td><td>写入失败或只写了一部分</td><td>提交失败提示“被占用”，可另存新名</td><td>用 Excel 打开目标文件再导出</td></tr><tr><td>并发两次导出</td><td>内容交错/覆盖</td><td>单飞锁或唯一文件名；任务队列串行</td><td>快速点两次“导出”</td></tr><tr><td>行数超 Excel 上限</td><td>Excel 只显示前 1 048 575 行数据</td><td>拆表/拆文件或在界面阻止“单表导出”</td><td>1 048 576 行边界用例</td></tr></tbody></table></div><h2 id="excel-模板与写入方式" tabindex="-1">Excel 模板与写入方式 <a class="header-anchor" href="#excel-模板与写入方式" aria-label="Permalink to &quot;Excel 模板与写入方式&quot;">​</a></h2><p>Qt 官方没有 Excel 模块，XLSX 生成通常有四条路：使用第三方 C++ 库（如 QXlsx 之类）、调用 Python/<code>openpyxl</code>/<code>XlsxWriter</code> 作为侧车、在服务端用无头库生成、或在 Windows 桌面用 COM 自动化 Excel（不推荐，依赖本机 Office、需要交互会话、异常时可能留下僵死进程）。如果产品已经用 Python 做测试/报表，侧车生成很自然；如果要求单进程纯 C++ 交付，选一个维护活跃的库并把“写模板—填数据—保存”封装成独立 worker。无论哪条路，都应该：限制最大行数、用流式/只写模式、把生成放在后台线程或子进程、设置超时与取消，并且不要把“生成大 XLSX”放在 GUI 线程。</p><p>模板填充（template-based export）适合固定格式的检测报告：先准备带样式、页眉、合并单元格与公式的 <code>.xlsx</code> 模板，再复制一份、定位数据起始行写入、保留公式与打印区域。用 openpyxl 时，<code>write_only=True</code> 模式不能随机访问单元格，适合从零生成大表；要保留模板样式，则用普通 <code>load_workbook()</code> 打开模板再写入，此时内存随单元格数增长，适合“报告级”数据量而不是百万行。XlsxWriter 的 <code>constant_memory</code> 模式也适合流式写大表；<code>pandas.to_excel</code> 会先把整个 DataFrame 放进内存，百万行时峰值很高，不要把它当流式方案。Excel 的数值精度约 15 位有效数字，超过的长编号会变成科学计数或失真，必须写成文本；日期用 ISO 文本或明确的 Excel 日期，避免 1900 闰年历史问题与本地时区歧义。</p><pre><code>from openpyxl import Workbook, load_workbook

# 大表：write_only 模式逐行写，内存不随行数线性增长
wb = Workbook(write_only=True)
ws = wb.create_sheet(&quot;samples&quot;)
ws.append([&quot;time_utc&quot;, &quot;station&quot;, &quot;recipe&quot;, &quot;voltage_mV&quot;, &quot;current_mA&quot;, &quot;status&quot;])
for r in rows:                      # 生成器/游标，不要一次 list(rows)
    ws.append([r.time, r.station, r.recipe, r.voltage, r.current, r.status])
wb.save(&quot;samples.xlsx&quot;)

# 读回校验：只读模式逐行计数；openpyxl 不计算公式，公式结果需 Excel 计算或另存
wb2 = load_workbook(&quot;samples.xlsx&quot;, read_only=True)
n = sum(1 for _ in wb2[&quot;samples&quot;].iter_rows(values_only=True))
wb2.close()
</code></pre><h2 id="导入-校验、分块与事务" tabindex="-1">导入：校验、分块与事务 <a class="header-anchor" href="#导入-校验、分块与事务" aria-label="Permalink to &quot;导入：校验、分块与事务&quot;">​</a></h2><p>导入是导出的镜像，但风险更高：文件可能来自任意来源、编码未知、列被重排、行数巨大。稳妥流程是：先看文件大小与扩展名，流式读前几 KB 探测编码与表头（显式按 UTF-8 尝试解码，失败则明确提示选择编码，不要静默用 GBK 猜）；校验表头与必需的列；逐行解析、逐字段做类型/范围/枚举校验；错误按行号收集，最多显示前 N 条并给出错误总数；全部通过后再在一个数据库事务里写入，失败整体回滚；若数据量很大，用临时表或分块提交，但要能说明“部分成功后如何恢复”。不要把导入做成“边读边写最终表、错了再删一半”——异常路径会让数据处于半成品状态。</p><p>导入还要防“恶意/损坏 CSV”：超长行、超多列、深层引号、BOM 混入、NUL 字节、重复表头、公式文本。读取器应对单字段长度、单行长度、总行数与错误率设上限；错误率超过阈值（如 5%）就中止，不要继续消耗内存。对导入后的数值做范围与单位检查（例如 mV 绝对值不超过量程、时间戳在合理区间），比 Excel 里肉眼看“有没有怪值”可靠。导入完成后输出一份对账摘要：读入行数、成功行数、跳过/失败行数、首末时间、各列摘要；这份摘要也是与导出来源对账的凭据。</p><h2 id="失效反例-半截文件被-mes-当成完整批次" tabindex="-1">失效反例：半截文件被 MES 当成完整批次 <a class="header-anchor" href="#失效反例-半截文件被-mes-当成完整批次" aria-label="Permalink to &quot;失效反例：半截文件被 MES 当成完整批次&quot;">​</a></h2><div class="callout warn"><div class="callout-title">失效反例：导出到一半断电，MES 入库了 3 万行“完整批次”</div><p><strong>现象：</strong>操作员点击导出，写到一半工控机断电；重启后 MES 已把 <code>batch_20261224.csv</code> 读入并判定“OK”，但文件只有约 3 万行、末尾停在半个字段；再次导出后，同一批次出现两份、计数翻倍。</p><p><strong>根因：</strong>程序直接往最终路径写，没有临时文件与原子改名；下游只按文件名轮询“出现即完整”。同时导出没有行数/摘要校验与幂等批次号，重复导出被当成新批次。</p><p><strong>验证：</strong>在写入 40% 时强杀进程或拔电，检查目标路径是否已有文件；用 <code>head</code>/行数统计确认尾部截断；查看 MES 日志的入库时间早于导出完成时间；重复导出同一批次，确认是否产生重复记录。</p><p><strong>对策：</strong>写同目录临时文件，写完后校验行数、字节数、可选的末行/整体校验和，再原子改名；同时写 <code>.done</code>/清单，或让下游只处理完成标记；批次号幂等，重复导出要覆盖或拒绝；失败清理临时文件；在界面显示“导出完成/失败”，不要把失败静默成成功。</p></div><p>另一个常见反例是“用 Excel 打开 CSV 后直接保存”。这会把原 CSV 改写成带格式的文本，可能改变编码、分隔符与数字格式；更糟的是用户以为“只是看了一眼”，实际覆盖了给机器读的文件。正确做法是：给机器的 CSV 设为只读/放在单独目录，给用户看的 XLSX 另行生成；或者用 Excel 的“打开副本”。如果必须让用户在 Excel 里编辑再导回，导入端要按“可能带 BOM、可能改分隔符、可能改小数格式”的现实做兼容与校验，而不是假设文件仍是程序当初写出的样子。</p><h2 id="可运行-demo-10-万行流式-csv-失败清理-xlsx" tabindex="-1">可运行 Demo：10 万行流式 CSV + 失败清理 + XLSX <a class="header-anchor" href="#可运行-demo-10-万行流式-csv-失败清理-xlsx" aria-label="Permalink to &quot;可运行 Demo：10 万行流式 CSV + 失败清理 + XLSX&quot;">​</a></h2><p><strong>场景：</strong>生成 10 万行 × 6 列的采样数据，包含中文、逗号、引号、换行、前导零与公式注入字符串；先注入一次“磁盘写满”失败，确认最终文件与临时文件都不存在；再正常流式写入 UTF-8 BOM CSV，用 <code>os.replace</code> 原子提交，读回校验行数、BOM、转义与注入防护；最后按 8 小时预算计算 Excel 所需工作表数，并用 openpyxl 的 <code>write_only</code> 写 2 万行 XLSX 读回验证。脚本在本机 Python 3.12 实际运行，依赖标准库与 openpyxl 3.1.5。</p><pre><code>import csv, os, tempfile, time, tracemalloc
from pathlib import Path

ROWS = 100_000
FIELDS = [&quot;time_utc&quot;, &quot;station&quot;, &quot;recipe&quot;, &quot;voltage_mV&quot;, &quot;current_mA&quot;, &quot;status&quot;]
BAD_PREFIXES = (&quot;=&quot;, &quot;+&quot;, &quot;-&quot;, &quot;@&quot;, &quot;\\t&quot;, &quot;\\r&quot;)

def safe_text(value: str) -&gt; str:
    return &quot;&#39;&quot; + value if value.startswith(BAD_PREFIXES) else value

def row(i: int):
    recipe = &quot;=cmd|&#39; /C calc&#39;!A0&quot; if i == 0 else &quot;RCP-100&quot;
    station = &quot;ST-01,东区&quot; if i == 0 else f&quot;ST-{(i % 8) + 1:02d}&quot;
    status = &quot;正常&quot; if i % 97 else &quot;复测\\nOK&quot;
    return [f&quot;2026-12-24T15:{i // 60000 % 60:02d}:{i // 1000 % 60:02d}.{i % 1000:03d}Z&quot;,
            safe_text(station), safe_text(recipe),
            f&quot;{3.200 + (i % 500) / 1000:.3f}&quot;, f&quot;{1.250 + (i % 80) / 1000:.3f}&quot;,
            safe_text(status)]

def write_csv(path: Path, limit: int, fail_at=None):
    tmp = path.with_suffix(path.suffix + &quot;.tmp&quot;)
    with tmp.open(&quot;w&quot;, encoding=&quot;utf-8-sig&quot;, newline=&quot;&quot;) as fp:
        w = csv.writer(fp, lineterminator=&quot;\\r\\n&quot;)
        w.writerow(FIELDS)
        for i in range(limit):
            if fail_at is not None and i == fail_at:
                raise OSError(&quot;simulated disk full&quot;)
            w.writerow(row(i))
        fp.flush(); os.fsync(fp.fileno())
    os.replace(tmp, path)              # 同目录：提交即原子改名
    return tmp

root = Path(tempfile.mkdtemp(prefix=&quot;export_demo_&quot;))
final = root / &quot;samples.csv&quot;; tmp = final.with_suffix(final.suffix + &quot;.tmp&quot;)

try:                                   # 1) 失败路径：不留最终文件，也不留 tmp
    write_csv(final, ROWS, fail_at=500)
except OSError as e:
    if tmp.exists(): tmp.unlink()
    print(f&quot;failure injected: {e}; final exists={final.exists()} tmp exists={tmp.exists()}&quot;)

tracemalloc.start(); t0 = time.perf_counter()   # 2) 成功路径：流式写
write_csv(final, ROWS)
elapsed = time.perf_counter() - t0
current, peak = tracemalloc.get_traced_memory(); tracemalloc.stop()
print(f&quot;csv: rows={ROWS} bytes={final.stat().st_size} elapsed={elapsed:.2f}s peak={peak / 1024:.0f} KiB&quot;)

head = final.read_bytes()[:3]
print(&quot;bom:&quot;, head.hex(&quot; &quot;).upper(), &quot;utf8-sig:&quot;, head == b&quot;\\xef\\xbb\\xbf&quot;)
with final.open(encoding=&quot;utf-8-sig&quot;, newline=&quot;&quot;) as fp:
    rows = list(csv.reader(fp))
print(f&quot;readback: total_rows={len(rows)} data_rows={len(rows) - 1} header_ok={rows[0] == FIELDS}&quot;)
print(&quot;first data row recipe:&quot;, repr(rows[1][2]), &quot;| station:&quot;, repr(rows[1][1]))
print(&quot;injection guarded:&quot;, rows[1][2].startswith(&quot;&#39;=&quot;), &quot;| newline preserved:&quot;, &quot;\\n&quot; in rows[98][5])

samples = 8 * 3600 * 4 * 1000            # 3) Excel 上限预算
max_data_rows = 1_048_576 - 1
sheets = -(-samples // max_data_rows)
print(f&quot;excel budget: samples={samples} data_rows_per_sheet={max_data_rows} sheets={sheets}&quot;)

from openpyxl import Workbook, load_workbook   # 4) XLSX：write_only 流式写
XROWS = 20_000
t0 = time.perf_counter()
wb = Workbook(write_only=True)
ws = wb.create_sheet(&quot;samples&quot;); ws.append(FIELDS)
for i in range(XROWS):
    r = row(i)
    ws.append([r[0], r[1], r[2], float(r[3]), float(r[4]), r[5]])
xlsx = root / &quot;samples.xlsx&quot;; wb.save(xlsx)
print(f&quot;xlsx: rows={XROWS} bytes={xlsx.stat().st_size} elapsed={time.perf_counter() - t0:.2f}s&quot;)
wb2 = load_workbook(xlsx, read_only=True)
n = sum(1 for _ in wb2[&quot;samples&quot;].iter_rows(values_only=True))
print(f&quot;xlsx readback rows={n} (incl. header) first_recipe={wb2[&#39;samples&#39;][&#39;C2&#39;].value!r}&quot;)
wb2.close()
</code></pre><p><strong>运行：</strong><code>python export_demo.py</code>。下面是在本机 Python 3.12 上的实际输出（已执行；耗时随机器与磁盘变化）：</p><pre><code>failure injected: simulated disk full; final exists=False tmp exists=False
csv: rows=100000 bytes=5905233 elapsed=1.02s peak=160 KiB
bom: EF BB BF utf8-sig: True
readback: total_rows=100001 data_rows=100000 header_ok=True
first data row recipe: &quot;&#39;=cmd|&#39; /C calc&#39;!A0&quot; | station: &#39;ST-01,东区&#39;
injection guarded: True | newline preserved: True
excel budget: samples=115200000 data_rows_per_sheet=1048575 sheets=110
xlsx: rows=20000 bytes=581924 elapsed=0.59s
xlsx readback rows=20001 (incl. header) first_recipe=&quot;&#39;=cmd|&#39; /C calc&#39;!A0&quot;
</code></pre><p><strong>怎么读输出：</strong>失败路径没有留下最终文件或临时文件；正常路径 10 万行写出约 5.9 MB，峰值 traced 内存仅 160 KiB，证明是流式而非整表；文件头 <code>EF BB BF</code> 确认 BOM；读回行数 100 001（含表头）；第一行配方被加上单引号，工位里带逗号仍保持一列，第 99 行状态里的换行被正确保留为字段内换行；按 8 小时 × 4 通道 × 1 kHz 计算，单表需 110 张，说明“一个 Excel 导全量”不可行；XLSX 用 <code>write_only</code> 写 2 万行并成功读回。<strong>失败边界：</strong>Demo 的“磁盘写满”是模拟异常，不是真正耗尽磁盘；<code>peak=160 KiB</code> 只统计 Python 分配，不含解释器与 openpyxl；BOM 与 Excel 兼容性依 Excel 版本/区域设置而异，需要目标机实测；CSV 注入前缀单引号在部分工具中会显示为字面字符，是否采用要由下游约定。</p><p><strong>Qt 侧流式导出骨架（节选，未在本机编译）：</strong><code>QSaveFile</code> 保证临时文件与原子提交，<code>QTextStream</code> 显式 UTF-8 + BOM；只对文本字段做公式防护，数值列保持数值。</p><pre><code>static QString csvText(QString s)
{
    if (!s.isEmpty() &amp;&amp; QStringLiteral(&quot;=+-@\\t\\r&quot;).contains(s.at(0)))
        s.prepend(QLatin1Char(&#39;\\&#39;&#39;));             // 只用于文本列
    if (s.contains(&#39;,&#39;) || s.contains(&#39;&quot;&#39;) || s.contains(&#39;\\n&#39;) || s.contains(&#39;\\r&#39;)) {
        s.replace(&#39;&quot;&#39;, QStringLiteral(&quot;\\&quot;\\&quot;&quot;));
        s = QLatin1Char(&#39;&quot;&#39;) + s + QLatin1Char(&#39;&quot;&#39;);
    }
    return s;
}

bool exportCsv(const QString &amp;path, const std::function&lt;bool(int)&gt; &amp;progress)
{
    QSaveFile file(path);                          // 临时文件 + commit 原子改名
    if (!file.open(QIODevice::WriteOnly)) return false;
    QTextStream out(&amp;file);
    out.setEncoding(QStringConverter::Utf8);
    out.setGenerateByteOrderMark(true);
    out &lt;&lt; &quot;time_utc,station,recipe,voltage_mV,current_mA,status\\r\\n&quot;;

    for (int i = 0; i &lt; totalRows; ++i) {
        if (i % 1000 == 0 &amp;&amp; !progress(i)) {       // 每千行回调一次，支持取消
            file.cancelWriting(); return false;
        }
        const Row r = fetchRow(i);                 // 分页/游标，不要一次读全表
        out &lt;&lt; r.isoUtc &lt;&lt; &#39;,&#39; &lt;&lt; csvText(r.station) &lt;&lt; &#39;,&#39;
            &lt;&lt; csvText(r.recipe) &lt;&lt; &#39;,&#39; &lt;&lt; QString::number(r.voltage, &#39;f&#39;, 3)
            &lt;&lt; &#39;,&#39; &lt;&lt; QString::number(r.current, &#39;f&#39;, 3) &lt;&lt; &#39;,&#39;
            &lt;&lt; csvText(r.status) &lt;&lt; &quot;\\r\\n&quot;;
    }
    out.flush();
    if (out.status() != QTextStream::Ok) { file.cancelWriting(); return false; }
    return file.commit();                          // 失败会清理临时文件
}
</code></pre><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>格式与规模：</strong>导出前估算行数、字节数与时间；超过 Excel 单表 1 048 575 行数据时拆表/拆文件，或改为 CSV/数据库；界面明确提示。</li><li><strong>流式：</strong>从游标/分页取数逐行写；不构造整表字符串/DataFrame；内存峰值与总行数无关；写操作在后台线程或子进程。</li><li><strong>编码：</strong>给人看的 CSV 用 UTF-8 + BOM + CRLF；给机器读的用 UTF-8 无 BOM 并写入文档；读入时显式识别 BOM，不静默猜编码。</li><li><strong>CSV 规范：</strong>按 RFC 4180 转义逗号、引号、换行；空字段、前后空格、超长字段有测试；解析端不用简单 split。</li><li><strong>注入防护：</strong>文本字段以 <code>= + - @</code> 等开头时转义；数值列不误处理负数；规则写进导出说明并测试。</li><li><strong>事务：</strong>同目录临时文件 + 原子改名/<code>QSaveFile::commit()</code>；失败/取消/崩溃清理；目标被占用时提示可另存。</li><li><strong>校验：</strong>写后核对行数、字节数、可选摘要；导入侧做表头、类型、范围、错误率与总行数校验；输出对账摘要。</li><li><strong>进度与取消：</strong>每 N 行回调、界面节流刷新；取消立即停止并清理；重复点击有单飞锁或唯一文件名。</li><li><strong>Excel：</strong>Qt 无官方模块时选择维护活跃的库或 Python 侧车；大表用 write_only/constant_memory；长 ID 写文本；公式与计算交给 Excel 或单独校验。</li><li><strong>回放与边界：</strong>导出中强杀进程、磁盘满、Excel 打开目标、并发两次、取消、1 048 576 行边界各跑一次；下游只处理完整文件。</li></ol><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/04-data/file-logging.html">日志、数据文件与回放</a>：轮转、flush/fsync 与写入边界。</li><li><a href="/host/04-data/database.html">数据库与数据持久化</a>：分页取数、事务与批量写入。</li><li><a href="/host/04-data/memory-resource-leaks.html">内存与资源泄漏</a>：长任务的内存与对象生命周期。</li><li><a href="/host/03-communication/serial-debugger-demo.html">Qt 串口调试器 Demo</a>：采样帧到 CSV 的完整链路。</li><li><a href="/host/04-data/">返回数据、线程与性能</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>IETF, <em>RFC 4180: Common Format and MIME Type for Comma-Separated Values (CSV) Files</em>（标准文档，A）：表头、CRLF、引号与字段内换行/逗号的转义规则。<a href="https://www.rfc-editor.org/rfc/rfc4180" target="_blank" rel="noopener">rfc-editor.org</a></li><li>Microsoft, <em>Excel specifications and limits</em>（官方规格，A）：工作表 1 048 576 行 × 16 384 列、单元格文本 32 767 字符、数值 15 位有效数字等上限。<a href="https://support.microsoft.com/en-us/office/excel-specifications-and-limits-1672b34d-7043-467e-8e27-269d656771c3" target="_blank" rel="noopener">support.microsoft.com</a></li><li>OWASP, <em>CSV Injection</em>（安全指南，B）：公式开头字符、前置单引号/空格等缓解方式与局限。<a href="https://owasp.org/www-community/attacks/CSV_Injection" target="_blank" rel="noopener">owasp.org</a></li><li>Qt Group, <em>QSaveFile Class</em>（Qt 6 官方文档，A）：临时文件、<code>commit()</code>、<code>cancelWriting()</code> 与失败清理语义。<a href="https://doc.qt.io/qt-6/qsavefile.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QTextStream Class</em>（Qt 6 官方文档，A）：默认 UTF-8、<code>setEncoding()</code>、<code>setGenerateByteOrderMark()</code> 与 <code>status()</code>。<a href="https://doc.qt.io/qt-6/qtextstream.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Python Software Foundation, <em>csv — CSV File Reading and Writing</em>（官方文档，A）：<code>csv.writer</code> 的 quoting、lineterminator 与方言；以及 <em>codecs</em> 的 <code>utf-8-sig</code> 编码。<a href="https://docs.python.org/3/library/csv.html" target="_blank" rel="noopener">docs.python.org</a></li><li>openpyxl, <em>Optimized Modes</em>（项目文档，B）：<code>write_only</code> 与 <code>read_only</code> 模式；以及 XlsxWriter 的 constant memory 模式说明。<a href="https://openpyxl.readthedocs.io/en/stable/optimized.html" target="_blank" rel="noopener">openpyxl.readthedocs.io</a></li><li>工程经验（D）：1.15 亿行预算、40 秒卡顿、MES 半截文件与 Demo 输出为构造案例/本机实测；Excel 行为随版本与区域设置变化，导出耗时随磁盘与实现变化。截至 2026-12，以 RFC 4180、Microsoft Excel 规格页与 Qt 6.8 官方文档为准。</li></ol>`,47)])])}const h=e(d,[["render",n]]);export{m as __pageData,h as default};
