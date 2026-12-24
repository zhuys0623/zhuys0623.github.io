import{_ as o,o as e,c as n,a6 as r}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"实战：数据分析 Agent","description":"用一份含重复、缺失、取消与混合格式的订单 CSV，走完数据接入、schema 发现、质量规则、Python 分析、图表、可复现证据与自然语言到 SQL 的安全护栏。","frontmatter":{"title":"实战：数据分析 Agent","description":"用一份含重复、缺失、取消与混合格式的订单 CSV，走完数据接入、schema 发现、质量规则、Python 分析、图表、可复现证据与自然语言到 SQL 的安全护栏。","outline":[2,3]},"headers":[],"relativePath":"agent/07-projects/04-data-analysis-agent.md","filePath":"agent/07-projects/04-data-analysis-agent.md","lastUpdated":1798074850000}'),d={name:"agent/07-projects/04-data-analysis-agent.md"};function a(s,t,u,i,c,q){return e(),n("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">Agent · 07 实战项目：从零搭起来 · 数据分析 Agent</div><h1>实战：数据分析 Agent</h1><p class="doc-lead"> “帮我算一下 Q1 各区域收入，画个图”听起来是 Agent 最容易展示价值的任务，也是最容易悄悄算错的任务：一条重复订单、一个被填成 0 的缺失数量、一次没有等待的查询，都会让报告看起来完整却与事实不符。这个项目用一份 13 行的脏订单数据，搭一条从 CSV 接入、schema 发现、质量规则、Python 计算与图表，到结论引用、复现清单和只读 SQL 护栏的完整链路；读完后你能为数据分析 Agent 定义可验收的交付物、工具边界与安全上限，并用代码而不是模型心算得出可复核的结论。 </p><div class="doc-meta"><span class="chip"><b>文档 ID</b> AGT-PRJ-04</span><span class="chip">维度：07 · 实战项目</span><span class="chip tone-brand">对象：CSV / Excel / SQL · 分析闭环</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-23</span></div></header><div class="callout key"><div class="callout-title">四条硬规则</div><ul><li><strong>口径先于计算</strong>：先说清“收入”是否含税、退款、运费，哪些状态计入，时间范围与币种是什么。本例的指标叫“有效已完成订单收入”，不等同于财务报表里的净收入。</li><li><strong>清洗不是填空</strong>：缺失与零分开；去重、业务排除、隔离各自有规则与计数。每一行原始记录都要有明确去向，并满足“原始行数 = 保留 + 排除 + 隔离”。</li><li><strong>数字由代码算，且三处一致</strong>：指标来自脚本与 SQL 的确定性计算；图表、报告中的每个数字都能回指到 <code>metrics.json</code> 的字段；独立复算或断言必须通过。</li><li><strong>交付可复现</strong>：输入哈希、代码哈希、产物哈希与运行方式一起交付；换一台机器重跑应得到相同指标与问题清单，而不是只有一张截图。</li></ul></div><h2 id="一、交付物是一条证据链-而不是一段分析文字" tabindex="-1">一、交付物是一条证据链，而不是一段分析文字 <a class="header-anchor" href="#一、交付物是一条证据链-而不是一段分析文字" aria-label="Permalink to &quot;一、交付物是一条证据链，而不是一段分析文字&quot;">​</a></h2><p>用户的问题是：“2026 年 Q1 各区域有效已完成订单收入是多少？哪个区域最高？给图，并说明哪些数据被排除了。”一个合格的交付至少包含六类产物：<strong>清洗后的数据与计数</strong>、<strong>指标 JSON</strong>、<strong>数据质量问题清单</strong>、<strong>图表文件</strong>、<strong>带引用的结论</strong>、<strong>复现清单</strong>。只有最后一段文字、没有前五类，就无法验证“3,524.00”从哪来，也无法在数据更新后重跑。</p><p>这个项目把职责拆成四层。模型负责理解问题、选择指标与工具、解释结果、发现异常并决定是否需要追问；确定性工具负责画像、解析、去重、聚合、画图；验证器负责检查计数恒等式、合计、图表输入与报告数字；沙箱负责在不接触网络与宿主敏感路径的前提下执行分析代码。模型不直接“心算”表格，也不被允许在没有证据的情况下补全缺失值。下面的表 1 把这套分工写成交付阶段与验收条件，后文的代码与数字都围绕它组织。</p><div class="table-wrap"><table class="data"><caption>表 1 · 数据分析 Agent 的交付阶段、产物与验收条件</caption><thead><tr><th>阶段</th><th>输入</th><th>产物</th><th>验收条件</th><th>常见失败</th></tr></thead><tbody><tr><td>接入与画像</td><td>CSV、Excel、数据库表、口径说明</td><td>schema 画像：列、类型、空值率、去重计数、范围、样例、候选键、单位</td><td>格式、编码、表头、单位与口径被确认；异常/歧义被列出</td><td>只看前几行；把 ID 当数字；把空值当 0；默认第一个 sheet</td></tr><tr><td>质量与隔离</td><td>原始记录 + 质量规则</td><td>干净记录集、<code>issues.csv</code>、计数对账</td><td>原始行数等于保留、业务排除、隔离之和；每条问题可定位到行</td><td>静默 <code>fillna</code>；错误去重；把取消订单算入；不披露隔离</td></tr><tr><td>计算与图表</td><td>干净记录集 + 指标定义</td><td><code>metrics.json</code>、<code>chart.png</code></td><td>金额用十进制复算；合计等于明细和；图表数据取自同一份 metrics</td><td>浮点误差；图表从另一套未清洗数据生成；坐标轴误导</td></tr><tr><td>结论与引用</td><td>metrics、问题清单、业务问题</td><td>带字段引用的报告</td><td>每个数字能映射到 metrics 字段；限定语与排除项清楚</td><td>把样本外推为总体；把相关性说成因果；隐去隔离率</td></tr><tr><td>复现与交付</td><td>输入、代码、运行参数、环境</td><td><code>manifest.json</code>、复现命令、版本记录</td><td>重跑后指标与问题清单一致；哈希可核对；依赖可安装</td><td>只有截图；代码依赖本机临时文件；“最新数据”无快照</td></tr></tbody></table></div><p>先澄清一个语义陷阱。本例的“有效已完成订单收入”定义为：<strong>对 <code>status</code> 为“已完成”、去重后、关键字段合法且未取消的订单，按 <code>数量 × 单价</code> 汇总得到的金额</strong>；不含税、运费、退款、折扣与跨期调整，也不是会计口径的“净收入”。如果直接用“Q1 收入”这种模糊说法，用户可能以为可以直接与财务账对齐。Agent 应把口径写进报告开头，并在用户要求“净收入”时明确说明本数据源没有足够字段，而不是把标题改大。</p><h2 id="二、接入与-schema-发现-别把第一行当全部真相" tabindex="-1">二、接入与 Schema 发现：别把第一行当全部真相 <a class="header-anchor" href="#二、接入与-schema-发现-别把第一行当全部真相" aria-label="Permalink to &quot;二、接入与 Schema 发现：别把第一行当全部真相&quot;">​</a></h2><p>项目目录保持小而清晰：一个分析脚本负责“读入—清洗—聚合—校验—输出—画图”，一个只读 SQL 护栏演示自然语言查询的边界，输入数据与产物分离。核心指标只依赖 Python 标准库；图表需要 matplotlib。pandas、DuckDB、openpyxl 只是可选的扩展工具：数据量大时用 DuckDB 做只读分析，Excel 接入用 openpyxl，口径层可以用 DataFrame 或 SQL 视图表达，但不改变“规则显式、计算可复算”的原则。</p><pre><code>data-analysis-agent/
├── data/
│   └── orders_raw.csv          # 13 行原始订单，含重复、缺失、取消与格式混杂
├── analysis.py                 # 读取 → 清洗 → 聚合 → 校验 → 写指标/问题/图/清单
├── sql_guard.py                # 只读 SQL 护栏（SQLite authorizer 示意）
├── tests/
│   └── test_analysis.py        # 计数、合计、去重、缺失规则回归
├── evidence/                   # 运行后生成：metrics.json、issues.csv、chart.png、manifest.json
└── requirements.txt
# requirements.txt：metrics 与清洗只依赖标准库；图表需要 matplotlib
matplotlib
# 可选扩展（版本由锁文件固定）：pandas、duckdb、openpyxl</code></pre><p>接入的第一步是<strong>画像</strong>而不是“读成 DataFrame 就开始算”。对 CSV，要确认识别到的分隔符、引号规则、是否有 BOM、编码、表头是否跨行、是否存在完全空行；对每一列，输出观测类型、空值率、去重计数、长度/范围、极值、示例值与疑似语义类型。金额、编号与日期尤其不能交给自动推断：订单号 <code>00123</code> 如果被读成整数会丢前导零；金额用二进制浮点累加可能出现分位误差；<code>2026/01/07</code> 与 <code>2026-01-07</code> 混用会让按月的聚合漏行。<strong>样例只用于展示，不能用于判断类型</strong>：前 100 行全是正常日期，不代表第 101 行不是空值或 <code>N/A</code>。</p><p>Excel 需要额外问四件事：用哪个 sheet、表头在第几行、合并单元格怎么展开、公式单元格是读缓存值还是重算。openpyxl 的 <code>data_only=True</code> 读到的是工作簿保存时缓存的计算结果；如果文件由程序生成而从未在 Excel 中重算，缓存值可能为 <code>None</code>，应明确报“未计算”而不是补 0。隐藏行、隐藏 sheet、批注、定义名称与外部链接都可能影响口径；可把隐藏内容单独列进画像，要求数据提供方确认是否计入。SQL 侧先读元数据与行数，再用 <code>LIMIT</code> 取样；使用只读账号或只读连接，不执行 <code>SELECT *</code> 扫大表，不把数据库里的原始 PII（个人可识别信息）列直接暴露给模型。</p><div class="table-wrap"><table class="data"><caption>表 2 · CSV、Excel 与 SQL 接入的画像重点</caption><thead><tr><th>数据源</th><th>探测要点</th><th>Schema 画像产物</th><th>常见陷阱</th></tr></thead><tbody><tr><td>CSV</td><td>BOM/编码、分隔符、引号与换行、表头、行数、空行；逐列类型与格式分布</td><td>列名、观测类型、空值率、distinct、极值、样例、日期格式集合、金额币种</td><td>把 ID 读成数字；混合日期；千分位/货币符号；<code>NA</code> 与 0 混同；超长字段截断</td></tr><tr><td>Excel</td><td>sheet 与可见性、表头行、合并单元格、隐藏行列、公式缓存、数字格式</td><td>每个 sheet 的字段、单位、空值、公式列与缓存状态、合并区说明</td><td>默认读第一个 sheet；公式缓存为空；合并表头错列；日期序列号；宏与外部链接</td></tr><tr><td>SQL</td><td>表/视图清单、列类型与注释、行数、主键/外键、数据时间范围</td><td>表名、列、类型、可空、主键、行数、样例、租户与敏感列标记</td><td>全表扫描；隐式类型转换；时区；多对多关联放大金额；视图暴露 PII</td></tr><tr><td>跨源关联</td><td>键的格式与唯一性、join 基数、重复键、币种与单位</td><td>映射表、基数（1:1/1:N）、未匹配率、对账差异</td><td>用名称做键；一对多 join 后直接求和导致重复计数；不同源口径不同</td></tr></tbody></table></div><p>画像完成后，让模型参与的是<strong>口径问答</strong>而不是“猜字段”。例如：“<code>unit_price</code> 是含税还是不含税？”“<code>status=已取消</code> 的订单是否应排除？”“缺失数量的行是数据错误还是业务上代表退款？”如果数据字典、指标定义或业务方答复缺失，正确做法是向用户提出一个窄问题，或将假设写入报告并标记为待确认。不要把模型生成的字段映射直接当成事实；映射、单位、状态枚举应固化成版本化的语义定义，由代码执行。</p><h2 id="三、数据质量-规则、隔离与可解释的排除" tabindex="-1">三、数据质量：规则、隔离与可解释的排除 <a class="header-anchor" href="#三、数据质量-规则、隔离与可解释的排除" aria-label="Permalink to &quot;三、数据质量：规则、隔离与可解释的排除&quot;">​</a></h2><p>下面的 13 行 CSV 是本项目的完整测试夹具，覆盖了六类典型问题：重复订单、业务取消、数量缺失、数量为 0、区域缺失与格式混杂。每行都对应一条可解释的规则；我们不会把缺失值“修好”后混入结果，而是<strong>隔离并披露</strong>。清洗顺序也会影响结果：先按订单号去重（保留第一条），再做业务状态排除，再校验数量、维度，最后规范化日期与金额。每一步都记录规则名、动作与原因，写入 <code>issues.csv</code>。</p><pre><code>order_id,order_date,region,product,qty,unit_price,status
O1001,2026-01-05,华东,传感器A,3,120.00,已完成
O1002,2026/01/07,华东,传感器B,2,95.50,已完成
O1003,2026-01-09,华北,传感器A,1,120.00,已完成
O1004,2026-01-12,华北,网关,1,680.00,已取消
O1005,2026-01-15,华东,传感器B,2,95.50,已完成
O1005,2026-01-15,华东,传感器B,2,95.50,已完成
O1006,2026-01-20,华南,网关,2,¥680.00,已完成
O1007,2026-02-02,华南,传感器A,,120.00,已完成
O1008,2026-02-03,华北,传感器B,4,95.50,已完成
O1009,2026-02-05,华南,网关,1,680.00,已完成
O1010,2026-02-06,华东,传感器A,2,120.00,已完成
O1011,2026-03-01,,传感器B,5,95.50,已完成
O1012,2026-03-03,华北,网关,0,680.00,已完成</code></pre><p>清洗后的去向如下：O1004 因“已取消”按业务规则排除；第二条 O1005 因订单号重复被丢弃；O1007 数量为空、O1011 区域为空、O1012 数量为 0，均被隔离，不进入收入；O1002 的日期格式与 O1006 的金额格式被规范化后保留。原始 13 行 = 保留 8 行 + 业务排除 1 行 + 重复 1 行 + 隔离 3 行。被规范化的记录有 2 条；它们仍计入 8 条有效订单。这个“计数恒等式”会在脚本里被断言，任何规则改动导致行数对不上都会立刻失败，而不是等到报告数字被质疑。</p><div class="table-wrap"><table class="data"><caption>表 3 · 本例的质量规则、命中记录与收入口径</caption><thead><tr><th>规则</th><th>命中示例</th><th>动作</th><th>进入收入？</th><th>说明</th></tr></thead><tbody><tr><td>重复订单号</td><td>第二条 O1005</td><td>丢弃重复，保留首条</td><td>否</td><td>生产上应先确认是重复导入还是同一订单多次变更；本例为完全重复行</td></tr><tr><td>业务取消</td><td>O1004</td><td>按业务规则排除</td><td>否</td><td>不是数据错误，但应在报告中披露排除数量与金额影响</td></tr><tr><td>数量缺失</td><td>O1007</td><td>隔离，不填补</td><td>否</td><td>填 0 会把它当“0 元订单”；填均值会虚构金额；应交业务确认</td></tr><tr><td>数量非正</td><td>O1012（数量 0）</td><td>隔离</td><td>否</td><td>0 与缺失不同，但仍不满足“有效订单”的规则；负数可能代表退货，应单独建模</td></tr><tr><td>关键维度缺失</td><td>O1011（区域为空）</td><td>隔离</td><td>否</td><td>用众数补区域会虚构归属，并直接改变区域排名</td></tr><tr><td>格式规范化</td><td>O1002 日期、O1006 单价</td><td>规范化后保留</td><td>是</td><td>只统一表示形式，不改数值；规范化的记录数单独计数</td></tr><tr><td>合法完成单</td><td>O1001、O1002、O1003、O1005、O1006、O1008、O1009、O1010</td><td>进入计算</td><td>是，共 8 行</td><td>符合口径且关键字段完整；金额 = 数量 × 规范后单价</td></tr></tbody></table></div><p>这里有一个值得算一遍的“如果”。若把 O1007 的数量按有效订单均值 2.125 填充（17 件 ÷ 8 单），会凭空增加 <code>2.125 × 120 = 255.00</code> 元，总额变成 3,779.00；若把 O1011 的区域按众数补成华东，会多出 <code>5 × 95.50 = 477.50</code> 元，总额变成 4,001.50；若保留重复 O1005，总额多 191.00；若把取消的 O1004 也计入，则多 680.00。<strong>每一个“看起来合理”的补全，都在改变结论。</strong> 本例的 3 条隔离记录使隔离率达到 3/13 ≈ 23.08%，在真实生产里这通常足以触发人工复核；这里为演示保留后续计算，但报告中必须显著披露，不能当作正常数据直接出结论。</p><h3 id="_3-1-可复算的分析脚本" tabindex="-1">3.1 可复算的分析脚本 <a class="header-anchor" href="#_3-1-可复算的分析脚本" aria-label="Permalink to &quot;3.1 可复算的分析脚本&quot;">​</a></h3><pre><code>&quot;&quot;&quot;Reproducible Q1 revenue analysis for the data-analysis agent example.
Core metrics use the standard library only; chart rendering needs matplotlib.
Usage: python analysis.py data/orders_raw.csv evidence [--no-chart]
&quot;&quot;&quot;
from __future__ import annotations
import argparse
import csv
import hashlib
import json
import re
from collections import defaultdict
from datetime import datetime
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
CENT = Decimal(&quot;0.01&quot;)
def parse_money(raw: str) -&gt; Decimal:
    cleaned = re.sub(r&quot;[¥￥,\\s]&quot;, &quot;&quot;, raw.strip())
    return Decimal(cleaned).quantize(CENT, rounding=ROUND_HALF_UP)
def parse_date(raw: str) -&gt; str:
    for fmt in (&quot;%Y-%m-%d&quot;, &quot;%Y/%m/%d&quot;):
        try:
            return datetime.strptime(raw.strip(), fmt).date().isoformat()
        except ValueError:
            continue
    raise ValueError(f&quot;bad date: {raw!r}&quot;)
def load_and_clean(path: Path):
    &quot;&quot;&quot;Return valid rows, an issue log, and reconciliation counts.&quot;&quot;&quot;
    with path.open(encoding=&quot;utf-8-sig&quot;, newline=&quot;&quot;) as fh:
        raw_rows = list(csv.DictReader(fh))
    issues, clean, seen = [], [], set()
    counts = {&quot;raw_rows&quot;: len(raw_rows), &quot;duplicates&quot;: 0, &quot;canceled&quot;: 0,
              &quot;quarantined&quot;: 0, &quot;normalized&quot;: 0}
    for raw in raw_rows:
        oid = raw[&quot;order_id&quot;].strip()
        if oid in seen:
            counts[&quot;duplicates&quot;] += 1
            issues.append({&quot;order_id&quot;: oid, &quot;rule&quot;: &quot;duplicate_order_id&quot;,
                           &quot;action&quot;: &quot;dropped_duplicate&quot;})
            continue
        seen.add(oid)
        if raw[&quot;status&quot;].strip() == &quot;已取消&quot;:
            counts[&quot;canceled&quot;] += 1
            issues.append({&quot;order_id&quot;: oid, &quot;rule&quot;: &quot;canceled_order&quot;,
                           &quot;action&quot;: &quot;excluded_business&quot;})
            continue
        try:
            qty_text = raw[&quot;qty&quot;].strip()
            if not qty_text:
                raise ValueError(&quot;qty is blank&quot;)
            qty = int(qty_text)
            if qty &lt;= 0:
                raise ValueError(&quot;qty must be positive&quot;)
        except ValueError as exc:
            counts[&quot;quarantined&quot;] += 1
            issues.append({&quot;order_id&quot;: oid, &quot;rule&quot;: &quot;invalid_qty&quot;,
                           &quot;action&quot;: &quot;quarantined&quot;, &quot;detail&quot;: str(exc)})
            continue
        region, product = raw[&quot;region&quot;].strip(), raw[&quot;product&quot;].strip()
        if not region or not product:
            counts[&quot;quarantined&quot;] += 1
            issues.append({&quot;order_id&quot;: oid, &quot;rule&quot;: &quot;missing_dimension&quot;,
                           &quot;action&quot;: &quot;quarantined&quot;,
                           &quot;detail&quot;: &quot;region or product is blank&quot;})
            continue
        try:
            unit_price = parse_money(raw[&quot;unit_price&quot;])
            order_date = parse_date(raw[&quot;order_date&quot;])
        except (ValueError, ArithmeticError) as exc:
            counts[&quot;quarantined&quot;] += 1
            issues.append({&quot;order_id&quot;: oid, &quot;rule&quot;: &quot;unparseable_value&quot;,
                           &quot;action&quot;: &quot;quarantined&quot;, &quot;detail&quot;: str(exc)})
            continue
        if (raw[&quot;order_date&quot;].strip() != order_date
                or raw[&quot;unit_price&quot;].strip() != f&quot;{unit_price:.2f}&quot;):
            counts[&quot;normalized&quot;] += 1
        clean.append({
            &quot;order_id&quot;: oid, &quot;order_date&quot;: order_date, &quot;month&quot;: order_date[:7],
            &quot;region&quot;: region, &quot;product&quot;: product, &quot;qty&quot;: qty,
            &quot;unit_price&quot;: unit_price,
            &quot;line_total&quot;: (unit_price * qty).quantize(CENT, rounding=ROUND_HALF_UP),
        })
    return clean, issues, counts
def money(value: Decimal) -&gt; str:
    return f&quot;{value.quantize(CENT, rounding=ROUND_HALF_UP):,.2f}&quot;
def aggregate(clean):
    total = sum((row[&quot;line_total&quot;] for row in clean), Decimal(&quot;0.00&quot;))
    def group(key):
        sums = defaultdict(lambda: Decimal(&quot;0.00&quot;))
        for row in clean:
            sums[str(row[key])] += row[&quot;line_total&quot;]
        return dict(sorted(sums.items()))
    avg = ((total / len(clean)).quantize(CENT, rounding=ROUND_HALF_UP)
           if clean else Decimal(&quot;0.00&quot;))
    return {&quot;total&quot;: total, &quot;avg&quot;: avg, &quot;by_region&quot;: group(&quot;region&quot;),
            &quot;by_product&quot;: group(&quot;product&quot;), &quot;by_month&quot;: group(&quot;month&quot;)}
def render_chart(by_region: dict[str, str], out_path: Path) -&gt; None:
    import matplotlib
    matplotlib.use(&quot;Agg&quot;)
    import matplotlib.pyplot as plt
    labels = list(by_region)
    values = [float(v.replace(&quot;,&quot;, &quot;&quot;)) for v in by_region.values()]
    fig, ax = plt.subplots(figsize=(6.4, 3.6))
    bars = ax.bar(labels, values, color=&quot;#2563eb&quot;)
    ax.set_title(&quot;Revenue by region (CNY) — valid completed orders&quot;)
    ax.set_ylabel(&quot;CNY&quot;)
    ax.bar_label(bars, fmt=&quot;%.2f&quot;)
    ax.spines[[&quot;top&quot;, &quot;right&quot;]].set_visible(False)
    fig.tight_layout()
    fig.savefig(out_path, dpi=150)
    plt.close(fig)
def main() -&gt; int:
    parser = argparse.ArgumentParser()
    parser.add_argument(&quot;input&quot;, nargs=&quot;?&quot;, default=&quot;data/orders_raw.csv&quot;)
    parser.add_argument(&quot;output&quot;, nargs=&quot;?&quot;, default=&quot;evidence&quot;)
    parser.add_argument(&quot;--no-chart&quot;, action=&quot;store_true&quot;)
    args = parser.parse_args()
    src, out = Path(args.input), Path(args.output)
    out.mkdir(parents=True, exist_ok=True)
    clean, issues, counts = load_and_clean(src)
    agg = aggregate(clean)
    assert len(clean) == (counts[&quot;raw_rows&quot;] - counts[&quot;canceled&quot;]
                          - counts[&quot;duplicates&quot;] - counts[&quot;quarantined&quot;])
    assert agg[&quot;total&quot;] == sum((r[&quot;line_total&quot;] for r in clean), Decimal(&quot;0.00&quot;))
    assert all(r[&quot;qty&quot;] &gt; 0 and r[&quot;region&quot;] and r[&quot;product&quot;] for r in clean)
    metrics = {
        &quot;schema_version&quot;: &quot;1.0&quot;,
        &quot;source&quot;: src.as_posix(),
        &quot;source_sha256&quot;: hashlib.sha256(src.read_bytes()).hexdigest(),
        &quot;counts&quot;: counts,
        &quot;valid_orders&quot;: len(clean),
        &quot;total_revenue&quot;: money(agg[&quot;total&quot;]),
        &quot;avg_order_value&quot;: money(agg[&quot;avg&quot;]),
        &quot;by_region&quot;: {k: money(v) for k, v in agg[&quot;by_region&quot;].items()},
        &quot;by_product&quot;: {k: money(v) for k, v in agg[&quot;by_product&quot;].items()},
        &quot;by_month&quot;: {k: money(v) for k, v in agg[&quot;by_month&quot;].items()},
    }
    (out / &quot;metrics.json&quot;).write_text(
        json.dumps(metrics, ensure_ascii=False, indent=2) + &quot;\\n&quot;, encoding=&quot;utf-8&quot;)
    with (out / &quot;issues.csv&quot;).open(&quot;w&quot;, encoding=&quot;utf-8&quot;, newline=&quot;&quot;) as fh:
        writer = csv.DictWriter(fh, fieldnames=[&quot;order_id&quot;, &quot;rule&quot;, &quot;action&quot;, &quot;detail&quot;])
        writer.writeheader()
        writer.writerows(issues)
    outputs = [&quot;metrics.json&quot;, &quot;issues.csv&quot;]
    if not args.no_chart:
        render_chart(metrics[&quot;by_region&quot;], out / &quot;chart.png&quot;)
        outputs.append(&quot;chart.png&quot;)
    manifest = {name: hashlib.sha256((out / name).read_bytes()).hexdigest()
                for name in outputs}
    manifest[&quot;input_sha256&quot;] = metrics[&quot;source_sha256&quot;]
    manifest[&quot;code_sha256&quot;] = hashlib.sha256(Path(__file__).read_bytes()).hexdigest()
    (out / &quot;manifest.json&quot;).write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + &quot;\\n&quot;, encoding=&quot;utf-8&quot;)
    print(json.dumps(metrics, ensure_ascii=False, indent=2))
    return 0
if __name__ == &quot;__main__&quot;:
    raise SystemExit(main())</code></pre><p>这段脚本的关键不是用了多少库，而是四个约束：金额用 <code>Decimal</code> 并在每行与汇总处明确舍入；日期与金额只在解析成功后进入计算；每一类排除都写入问题清单并计数；在输出前断言“计数恒等式”和“合计等于明细和”。把这份夹具与期望值放进 <code>tests/test_analysis.py</code>，至少断言原始 13 行、有效 8 笔、隔离 3 条、合计 3,524.00，以及重复与规范化计数；任何规则变更都应先跑这组回归。脚本不写时间戳到 <code>metrics.json</code>，保证同一输入、同一代码、同一环境下重跑得到字节一致的指标与问题清单；随机性在本例中不存在，若扩展到抽样或模型生成内容，应把随机种子与模型版本写入 manifest 并单独标记不可确定性产物。</p><pre><code># evidence/metrics.json（由 analysis.py 生成；此处略去 source、哈希与 schema_version 字段）
{
  &quot;counts&quot;: {
    &quot;raw_rows&quot;: 13,
    &quot;duplicates&quot;: 1,
    &quot;canceled&quot;: 1,
    &quot;quarantined&quot;: 3,
    &quot;normalized&quot;: 2
  },
  &quot;valid_orders&quot;: 8,
  &quot;total_revenue&quot;: &quot;3,524.00&quot;,
  &quot;avg_order_value&quot;: &quot;440.50&quot;,
  &quot;by_region&quot;: { &quot;华东&quot;: &quot;982.00&quot;, &quot;华北&quot;: &quot;502.00&quot;, &quot;华南&quot;: &quot;2,040.00&quot; },
  &quot;by_product&quot;: { &quot;传感器A&quot;: &quot;720.00&quot;, &quot;传感器B&quot;: &quot;764.00&quot;, &quot;网关&quot;: &quot;2,040.00&quot; },
  &quot;by_month&quot;: { &quot;2026-01&quot;: &quot;2,222.00&quot;, &quot;2026-02&quot;: &quot;1,302.00&quot; }
}
# evidence/issues.csv
order_id,rule,action,detail
O1004,canceled_order,excluded_business,
O1005,duplicate_order_id,dropped_duplicate,
O1007,invalid_qty,quarantined,qty is blank
O1011,missing_dimension,quarantined,region or product is blank
O1012,invalid_qty,quarantined,qty must be positive</code></pre><p><strong>完整例子的结论可以这样写</strong>（数字都能回指到上面的产物）：“2026 年 Q1，按‘有效已完成订单收入’口径，去重、排除已取消并隔离问题行后，共 8 笔有效订单，收入 <strong>¥3,524.00</strong>，客单价 ¥440.50。区域上，华南 <strong>¥2,040.00</strong> 最高，约占 57.9%；华东 ¥982.00，约占 27.9%；华北 ¥502.00，约占 14.2%。产品上，网关贡献 ¥2,040.00，传感器 B 为 ¥764.00，传感器 A 为 ¥720.00。原始 13 行中有 5 行未进入收入：1 笔业务取消、1 条重复、3 条被隔离（2 条数量无效、1 条区域缺失）；另有 2 处日期与金额格式被规范化。该口径不含税、退款、运费与折扣，不等同于净收入；3 条隔离记录占 23.08%，建议业务方确认后再对外使用。”注意“华南最高”不等于“华南增长最快”：数据只有一个季度，没有时间序列与对照，不应写成趋势或因果。</p><h2 id="四、工具与沙箱-让模型计划-让代码算数" tabindex="-1">四、工具与沙箱：让模型计划，让代码算数 <a class="header-anchor" href="#四、工具与沙箱-让模型计划-让代码算数" aria-label="Permalink to &quot;四、工具与沙箱：让模型计划，让代码算数&quot;">​</a></h2><p>在这个项目里，模型不直接拿到整张表，也不被允许在回答里“凭记忆”算数。它通过一组受限工具工作：先看画像与样例，提出指标口径与计划；需要计算时把代码交给沙箱运行，读回<strong>有界的指标与错误</strong>；需要按维度切分或筛选时用只读 SQL；生成图表由渲染工具从已验证的 metrics 读取数据；最后用校验器核对报告中的每个数字。这个设计同时解决三个问题：上下文不塞满原始数据、计算可复算、敏感数据不直接暴露给模型。</p><div class="table-wrap"><table class="data"><caption>表 4 · 数据分析 Agent 的工具边界（示例）</caption><thead><tr><th>工具</th><th>用途</th><th>输入 → 输出</th><th>权限与限额</th><th>失败时</th></tr></thead><tbody><tr><td><code>profile_dataset</code></td><td>格式探测与 schema 画像</td><td>数据集 ID → 列画像、空值率、样例（≤20 行）</td><td>只读；不返回整表；PII 列打码或仅给统计</td><td>返回编码/格式错误与候选修复，不自动猜测</td></tr><tr><td><code>run_python</code></td><td>清洗、计算、生成图表</td><td>代码 + 输入数据集 → metrics、issues、artifact 列表</td><td>沙箱无网络、只读输入、CPU/内存/时间/输出限额；只允许写 evidence 目录</td><td>区分语法错误、超时、资源上限与业务断言失败；回传有界日志</td></tr><tr><td><code>run_sql</code></td><td>只读即席查询与交叉核对</td><td>数据集 + SQL → 行（有界）</td><td>只读账号/只读连接；表与函数白名单；单语句；行数与时间上限</td><td>拒绝写操作与越权表；超时或超行数时明确报错</td></tr><tr><td><code>render_chart</code></td><td>从 metrics 生成图表</td><td>metrics 路径 + 图表规格 → PNG/SVG</td><td>数据只能来自已校验产物；不解析任意 HTML/脚本；文件名由服务端生成</td><td>缺少标签/单位/样本量时拒绝生成或要求补齐</td></tr><tr><td><code>verify_claims</code></td><td>报告与证据对账</td><td>报告草稿 + metrics/issues → 通过或差异列表</td><td>只读；所有数字必须映射到字段或明确标注为假设</td><td>返回不一致的数字、字段与建议改法；不通过则阻断交付</td></tr></tbody></table></div><p>沙箱不是这个项目的可选项。分析代码由模型生成，可能包含错误循环、全表读入、对宿主路径的访问，或受数据中的恶意内容影响；它必须运行在受限执行环境里，默认无网络、输入只读、输出目录专用、CPU/内存/墙钟/磁盘均有上限，任务结束即销毁。这里的分析代码只读取输入 CSV、写 <code>evidence</code> 下的指标与图，不需要网络，也不需要宿主凭据；如果数据来自数据库，应在沙箱外通过只读查询或受控导出准备只读输入，而不是把数据库口令注入沙箱。执行器与隔离的详细设计见<a href="/agent/04-tools-environment/03-code-sandbox.html">代码执行沙箱：隔离、限额与逃逸</a>。</p><p>对模型友好的返回也应“有界且可恢复”：<code>run_python</code> 不返回几万行 stdout，而是返回状态、耗时、被截断的日志摘要、指标文件路径与关键数字；语法错误返回行号与短错误信息，资源错误返回明确分类（超时/内存/输出超限）。模型据此修改代码或调整方案，而不是把“执行失败”当成结论。断言失败（例如计数恒等式不成立）应阻断后续图表与报告，绝不允许“跳过校验继续出图”。</p><h2 id="五、图表、结论与复现-让每个数字都有出处" tabindex="-1">五、图表、结论与复现：让每个数字都有出处 <a class="header-anchor" href="#五、图表、结论与复现-让每个数字都有出处" aria-label="Permalink to &quot;五、图表、结论与复现：让每个数字都有出处&quot;">​</a></h2><p>图表的首要职责是准确传达一个结论，而不是装饰报告。本例只有三个类别，适合用从零起的柱状图：纵轴为人民币金额、标注每个柱的具体数值、标题写明“有效已完成订单”与时间范围、图中或注释说明样本为 8 笔且不含取消/隔离订单。不要截断纵轴制造“差异巨大”的错觉，不要在三个类别上叠加双轴，也不要用三维或过多颜色。如果区域差异主要由单价高的网关驱动，应在结论里说明“华南较高主要来自 3 台网关贡献 2,040.00 元”，而不是暗示每个区域的需求都更强。图表的数据直接来自 <code>metrics.json</code> 的 <code>by_region</code>，因此与报告同源；图表本身不是证据，它只是指标的一个视图，核对仍回到 JSON 与脚本。</p><p>结论段落建议固定结构：<strong>先给口径与样本量 → 再给核心数字 → 再给分组解释 → 最后给限制与排除项</strong>。本例的“排除项”不是脚注：5 行未进入收入，其中 3 行被隔离，可能影响区域归属与总额，必须让阅读者一眼看到。报告中的每个关键数字都要能对应到 <code>metrics.json</code> 的字段（如 <code>total_revenue</code>、<code>by_region.华南</code>）或 <code>issues.csv</code> 的规则计数；如果模型写了“增长”“领先主要因为”而没有对应证据，校验器应标记为解释性表述，不能当作事实。对外导出 CSV/Excel 时还要防公式注入：对以 <code>=</code>、<code>+</code>、<code>-</code>、<code>@</code> 开头的文本单元格加前缀转义或按纯文本写出，不把不可信字段拼成公式；读入的 Excel 公式只当数据，不执行宏。</p><p><strong>复现清单</strong>是交付的一部分。脚本在运行结束时写入 <code>manifest.json</code>，记录输入 CSV 的 SHA-256、<code>analysis.py</code> 的 SHA-256，以及 <code>metrics.json</code>、<code>issues.csv</code>、<code>chart.png</code> 的哈希；另在报告中标明数据快照日期与代码版本。重跑时用同一份输入与依赖锁文件，比较指标与问题清单是否字节一致；如果图表受字体或 matplotlib 版本影响导致 PNG 哈希变化，应把“指标可复现”与“渲染可复现”分开陈述，或固定容器镜像与字体。下面这些命令覆盖生成、独立断言、重跑比较与清单检查；Windows 上把 <code>/tmp</code> 换成临时目录即可。</p><pre><code># 1) 生成指标、问题清单与图（matplotlib；若只要指标可加 --no-chart）
python analysis.py data/orders_raw.csv evidence
# 2) 独立读取 metrics.json，核对关键数字与计数恒等式
python -c &quot;import json; m=json.load(open(&#39;evidence/metrics.json&#39;, encoding=&#39;utf-8&#39;)); c=m[&#39;counts&#39;]; assert m[&#39;total_revenue&#39;]==&#39;3,524.00&#39; and m[&#39;valid_orders&#39;]==8; assert c[&#39;raw_rows&#39;]==c[&#39;canceled&#39;]+c[&#39;duplicates&#39;]+c[&#39;quarantined&#39;]+m[&#39;valid_orders&#39;]&quot;
# 3) 重跑到另一个目录，比较确定性产物（metrics.json / issues.csv）
python analysis.py data/orders_raw.csv /tmp/evidence-rerun
diff evidence/metrics.json /tmp/evidence-rerun/metrics.json
diff evidence/issues.csv /tmp/evidence-rerun/issues.csv
# 4) 查看输入、代码与产物的 SHA-256 清单
cat evidence/manifest.json</code></pre><p>对于“最新数据”这类说法，要绑定时间与快照：把数据版本（例如导出时间与源系统批次号）写进输入文件名或元数据；报告中的“截至 2026-03-31”不是“截至今天”。如果输入数据每次运行都会变化，至少要把 <code>source_sha256</code> 写进报告与审计，说明结论对应哪个快照；对外发布前由人确认是否要刷新快照并重新计算，而不是让 Agent 自行覆盖历史证据。</p><h2 id="六、自然语言到-sql-把权限放在数据库与执行器里" tabindex="-1">六、自然语言到 SQL：把权限放在数据库与执行器里 <a class="header-anchor" href="#六、自然语言到-sql-把权限放在数据库与执行器里" aria-label="Permalink to &quot;六、自然语言到 SQL：把权限放在数据库与执行器里&quot;">​</a></h2><p>当用户追问“华南 2 月网关卖了几台？”时，Agent 可以把问题转成 SQL 在只读副本上执行。危险在于：模型生成的 SQL 不可信——它可能写出 <code>UPDATE</code>、<code>DROP</code>、<code>PRAGMA</code>、多语句、递归 CTE、全表扫描，或访问含 PII 的表；提示注入也可能让“查询”变成数据外泄。防护不能靠“提示模型只写 SELECT”，而要在数据库账号、连接模式、授权器/解析器与执行器四层同时限制。</p><p>最小基线是：使用仅对干净视图有 <code>SELECT</code> 权限的只读账号；每个租户或用户在 SQL 中强制注入行级过滤（在视图或查询改写层完成，不交给模型拼）；只允许单条语句；限制返回行数、列数、单元长度与执行时间；对表、列与函数做白名单；在 SQLite 可用 <code>set_authorizer</code> 做第二道闸，在 DuckDB 可用只读连接并禁止 <code>INSTALL/LOAD</code> 等扩展，在 PostgreSQL 用只读角色、语句超时与受限视图。下面的示例用 SQLite 的 authorizer 演示“只读连接 + 表/函数白名单”：即使 SQL 是模型生成的，<code>DELETE</code>、读取未授权表、<code>PRAGMA</code> 与递归 CTE 也会被拒绝；退回 Python 时同样要捕获错误并向模型给出可读原因。</p><pre><code>import sqlite3
from pathlib import Path
ALLOWED_TABLES = {&quot;orders_clean&quot;}
ALLOWED_FUNCTIONS = {&quot;count&quot;, &quot;sum&quot;, &quot;avg&quot;, &quot;min&quot;, &quot;max&quot;, &quot;round&quot;, &quot;coalesce&quot;, &quot;lower&quot;, &quot;upper&quot;}
MAX_ROWS = 500
def authorizer(action, arg1, arg2, dbname, source):
    if action == sqlite3.SQLITE_SELECT:
        return sqlite3.SQLITE_OK
    if action == sqlite3.SQLITE_READ:
        return sqlite3.SQLITE_OK if arg1 in ALLOWED_TABLES else sqlite3.SQLITE_DENY
    if action == sqlite3.SQLITE_FUNCTION:
        return sqlite3.SQLITE_OK if (arg2 or &quot;&quot;).lower() in ALLOWED_FUNCTIONS else sqlite3.SQLITE_DENY
    return sqlite3.SQLITE_DENY
def run_sql(db_path: str, sql: str) -&gt; list[dict]:
    uri = Path(db_path).resolve().as_uri() + &quot;?mode=ro&quot;
    con = sqlite3.connect(uri, uri=True, timeout=3)
    con.row_factory = sqlite3.Row
    try:
        con.set_authorizer(authorizer)
        rows = con.execute(sql).fetchmany(MAX_ROWS + 1)
    finally:
        con.close()
    if len(rows) &gt; MAX_ROWS:
        raise ValueError(&quot;result exceeds row cap; add a filter or LIMIT&quot;)
    return [dict(row) for row in rows]</code></pre><p>需要明确这个护栏的边界：它保护的是“通过 <code>run_sql</code> 执行的这条路径”，不能替代数据库自身的权限、备份、审计与网络隔离；SQLite 的 authorizer 行为与具体语句/版本相关，生产应使用成熟数据库的只读角色与受限视图，并对生成的 SQL 做解析级校验（例如只允许单条 <code>SELECT</code>、禁止注释与多语句、只允许白名单表与函数）。也不要让模型把用户问题直接拼进 SQL 字符串：值用参数绑定，标识符用白名单映射，聚合口径尽量走预定义的语义层模板。查询结果返回前做行数与敏感字段检查，审计记录问题、生成/最终 SQL、调用者与返回行数；如果 SQL 失败，返回的是错误类别与可修正信息，而不是数据库的完整堆栈或表结构。</p><div class="table-wrap"><table class="data"><caption>表 5 · 自然语言到 SQL 的主要风险与控制</caption><thead><tr><th>风险</th><th>典型情形</th><th>控制</th><th>验证方式</th></tr></thead><tbody><tr><td>写入或 DDL</td><td>模型生成 <code>UPDATE</code>、<code>DELETE</code>、<code>DROP</code> 或改表结构</td><td>只读账号/只读连接；授权器拒绝非 SELECT；无任何写权限</td><td>用写语句回归测试，必须得到明确的拒绝</td></tr><tr><td>多语句与特殊语句</td><td>分号堆叠多条语句，<code>PRAGMA</code>、<code>ATTACH</code>、扩展加载</td><td>单语句解析；表/函数白名单；禁止注释与多语句；DuckDB 禁止安装/加载扩展</td><td>构造多条语句、PRAGMA、递归 CTE，确认全部被拒绝</td></tr><tr><td>越权读表/列</td><td>读取未授权表、含 PII 或密钥的列</td><td>只暴露脱敏视图；列级授权；授权器校验表名；行级租户过滤在服务端注入</td><td>用未授权表与敏感列查询测试；检查执行计划与输出列</td></tr><tr><td>资源耗尽</td><td>无 <code>LIMIT</code> 的扫描、递归、笛卡尔积</td><td>行数/时间上限；查询超时；禁止递归；对高成本查询预审或限制</td><td>压力与超时测试；记录查询耗时与返回行数</td></tr><tr><td>输出与注入</td><td>结果过大；问题文本拼接进 SQL；标识符来自用户输入</td><td>行/列/单元长度上限；参数绑定；标识符白名单；输出转义；审计问题到 SQL 的映射</td><td>注入字符串、超长结果与敏感字段扫描；回放审计</td></tr></tbody></table></div><h2 id="七、失效反例-一次-自动清洗-如何把收入高估-19" tabindex="-1">七、失效反例：一次“自动清洗”如何把收入高估 19% <a class="header-anchor" href="#七、失效反例-一次-自动清洗-如何把收入高估-19" aria-label="Permalink to &quot;七、失效反例：一次“自动清洗”如何把收入高估 19%&quot;">​</a></h2><p><strong>现象。</strong> 第一版分析脚本为了“减少空值”，做了三步：只保留 <code>status == &quot;已完成&quot;</code> 的行，把数量空值填成 0，把区域空值填成出现最多的“华东”，并且没有按订单号去重。报告给出的结论是：“12 笔有效订单，收入 <strong>¥4,192.50</strong>；华南 ¥2,040.00，占 48.66%；华东 ¥1,650.50，占 39.37%。”数字看起来完整，图表也正常，但正确结果是 8 笔、¥3,524.00，收入被高估了 <strong>¥668.50（约 19.0%）</strong>，华南占比被稀释了约 9.2 个百分点。</p><p><strong>根因。</strong> 三类错误叠加，且都发生在“静默清洗”里：没有去重，保留了第二条 O1005，多计 191.00；把 O1011 的区域按众数补成华东，虚构了 477.50 元收入并把它记到华东；把 O1007 的数量填 0，使它变成“有效但金额为 0”的订单，同时掩盖了数据缺失。O1012 的数量 0 仍被算入订单数，进一步把“有效订单数”推到 12。最终 669 元级别的偏差不是由模型算错造成的，而是清洗规则没有逐项披露、没有对账恒等式，也没有对缺失机制做判断。</p><p><strong>验证。</strong> 把 v1 与正确脚本跑在同一份输入上：v1 的 12 行 = 正确 8 行 + 重复 1 行 + 缺失数量 1 行 + 缺失区域 1 行 + 零数量 1 行；差额 <code>4,192.50 - 3,524.00 = 668.50</code>，正好等于重复 O1005 的 191.00 加虚构区域 O1011 的 477.50。区域合计也能拆开：华东从 982.00 变成 1,650.50（多 191.00 + 477.50），其他区域不变。检查 <code>issues.csv</code> 在 v1 中缺失，counts 恒等式不成立，说明问题不是计算精度，而是数据准备。修复后把计数恒等式与金额拆分断言加入回归：原始 13 行必须等于保留 8、取消 1、重复 1、隔离 3 之和；若存在补值或重复，合计对账应失败。</p><p><strong>对策。</strong> 把“缺失”与“零”分开，禁止默认值补全；把业务排除与数据隔离分开记录；默认按订单号去重并记录被丢弃的键；任何缺失处理都需业务规则或用户确认；用计数恒等式、合计分解与异常率门禁阻断“看起来正常”的结果；报告中固定披露排除项与比率。更进一步，脚本应保留 v1 与 v2 的差异对账，避免“修好了但不知道为什么之前错”。如果业务确实允许用均值填补，应该作为<strong>单独的敏感性分析</strong>呈现（例如“若按均值填补，收入变为 3,779.00”），而不是改写主口径。</p><h2 id="八、检查清单" tabindex="-1">八、检查清单 <a class="header-anchor" href="#八、检查清单" aria-label="Permalink to &quot;八、检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先定义口径</strong>：指标公式、时间范围、币种、税/运费/退款处理、状态枚举与纳入/排除规则写清楚；叫“有效已完成订单收入”就不要说成“净收入”。</li><li><strong>格式先探测</strong>：编码/BOM、分隔符、表头、sheet、合并单元格、公式缓存、日期格式与金额符号；不要把样例当全量类型证据。</li><li><strong>ID 与金额类型正确</strong>：订单号按文本处理；金额用 <code>Decimal</code> 或等价十进制类型；逐行与汇总的舍入规则明确。</li><li><strong>Schema 画像可追溯</strong>：列类型、空值率、distinct、范围、候选键与单位有记录；字段歧义向用户确认，不猜。</li><li><strong>规则先于清洗</strong>：去重、业务排除、隔离与规范化各有规则名、动作、原因与计数；<code>issues.csv</code> 可按行回查。</li><li><strong>不静默补全</strong>：缺失与 0 分开；不用均值/众数直接补关键字段；确定性敏感性分析另行呈现。</li><li><strong>计数恒等式</strong>：原始行数 = 保留 + 业务排除 + 重复 + 隔离；有效行数、订单数与明细合计一致；断言失败阻断交付。</li><li><strong>计算在沙箱</strong>：分析代码在无网络、只读输入、有限 CPU/内存/时间/磁盘的环境中运行；不注入数据库口令与模型密钥。</li><li><strong>图表同源</strong>：图表从已校验 metrics 生成；轴从零起、单位与样本量明确、标注数值；图不是证据，数字必须回指 JSON。</li><li><strong>结论带限定</strong>：给出样本量、排除项与口径；不把单季数据说成趋势，不把区域差异归因为未经证实的因果。</li><li><strong>只读 SQL 四层闸</strong>：只读账号/连接、受限视图与列、表/函数白名单、行数与时间上限；拒绝写语句、多语句、PRAGMA 与递归。</li><li><strong>输出与注入防护</strong>：导出 CSV 防公式注入；标识符白名单与参数绑定；下载/上传与附件按不可信数据处理；PII 最小化与脱敏。</li><li><strong>可复现清单</strong>：记录输入、代码、依赖与环境哈希/版本；同一快照重跑指标与问题清单一致；报告绑定快照日期与版本。</li><li><strong>人工复核门槛</strong>：隔离率、关键字段缺失率或金额影响超过阈值时暂停并确认；对外报告由数据负责人审批，保留回滚与更正记录。</li></ol><h2 id="相关阅读" tabindex="-1">相关阅读 <a class="header-anchor" href="#相关阅读" aria-label="Permalink to &quot;相关阅读&quot;">​</a></h2><ul><li>数据接入的文件解析、合并单元格、公式缓存、OCR 与证据坐标见<a href="/agent/04-tools-environment/05-files-data-documents.html">文件、表格与文档处理工具</a>；分析代码的隔离、资源配额与执行器骨架见<a href="/agent/04-tools-environment/03-code-sandbox.html">代码执行沙箱：隔离、限额与逃逸</a>。</li><li>工具粒度、错误语义与只读/写入分离见<a href="/agent/03-agent-runtime/02-tool-design.html">工具设计：Schema、粒度、错误与幂等</a>；Agent 的循环、终止条件与预算设置见<a href="/agent/03-agent-runtime/01-agent-loop.html">Agent 主循环：感知、决策、行动、反馈</a>。</li><li>把分析结果做成可回归的评测用例，见<a href="/agent/05-evaluation-safety/01-evals.html">Agent 评测：数据集、轨迹与回归门禁</a>；数据中的间接提示注入与越权风险见<a href="/agent/05-evaluation-safety/04-security-prompt-injection.html">Agent 安全：提示注入、权限与数据外泄</a>；要交付为服务时见<a href="/agent/07-projects/05-deploy-container-service.html">实战：把 Agent 容器化并上线</a>。</li></ul><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页按截至 2026-12 的公开资料与工程实践整理。示例的订单数据、区域与产品名称、金额、隔离率、v1 失效数字与工具列表均为演示假设；真实业务必须按自己的数据字典、财务口径与合规要求重定规则。库的 API 与类型推断行为（Python <code>csv</code>、<code>decimal</code>、pandas、DuckDB、openpyxl、matplotlib）随版本变化；代码为可改造示例，运行前请锁定依赖并在测试环境验证。</p><ul><li>（A 级）Python 标准库文档：<code>csv</code>、<code>decimal</code>、<code>datetime</code>、<code>hashlib</code>、<code>sqlite3</code>（含 <code>set_authorizer</code> 与只读 URI）与 <code>argparse</code>（docs.python.org）。用于读取、金额与日期解析、哈希与只读 SQL 护栏；数据库与 authorizer 行为以所用 Python/SQLite 版本为准。</li><li>（A 级）pandas 官方文档：I/O 工具、<code>read_csv</code> 的 dtype/日期解析、缺失值语义与 <code>DataFrame</code> 聚合（pandas.pydata.org）；openpyxl 官方文档：<code>data_only</code>、<code>read_only</code>、合并单元格与公式缓存（openpyxl.readthedocs.io）。用于 Excel/CSV 接入与质量检查；默认行为以所装版本为准。</li><li>（A 级）DuckDB 官方文档：CSV 自动探测、<code>read_csv_auto</code>、只读连接与 SQL 分析（duckdb.org/docs）；SQLite 官方文档：只读 URI、<code>sqlite3_set_authorizer</code> 与查询限制（sqlite.org）。用于只读 SQL 与大文件分析的机制参考；本页 SQL 护栏是示意而非完整安全实现。</li><li>（A 级）matplotlib 官方文档：Agg 后端、柱状图、<code>bar_label</code> 与导出选项（matplotlib.org）。用于图表生成与可复现渲染；字体与版本差异可能影响图像哈希。</li><li>（C 级）OWASP Cheat Sheet Series：CSV Injection、SQL Injection Prevention、Input Validation（cheatsheetseries.owasp.org）；OWASP，Top 10 for LLM Applications 2025（LLM01 Prompt Injection、LLM06 Excessive Agency）。用于导出注入、只读查询、提示注入与过度代理的防御参考。</li><li>（C 级）Spider 2.0: Evaluating Language Models on Real-World Enterprise Text-to-SQL Workflows（Lei 等，2024）；InfiAgent-DABench: Evaluating Agents on Data Analysis Tasks（2024）。用于理解企业级 Text-to-SQL 与数据分析 Agent 的评测维度、真实工作流难点与分数局限；不引用其具体成绩。</li><li>（B 级）Anthropic Engineering，Code execution with MCP: Building more efficient agents（2025-11）；Anthropic，How we contain Claude across products（2026）。用于“代码执行/沙箱 + 最小权限 + 可审计”的工程实践视角；具体数据与产品行为以原文为准。</li><li>（D 级）本例的 13 行数据、8 笔/¥3,524.00/¥440.50、区域与产品拆分、3/13 隔离率、v1 的 ¥4,192.50 与差额拆解、工具表与阈值建议均为演示设计，不是行业基准或财务口径。</li></ul><p><strong>边界声明</strong>：本页的示例不构成会计、税务、投资或合规建议。涉及真实经营数据时，应确认访问授权与个人数据处理规则，优先使用脱敏、聚合或只读副本；分析结论需由业务负责人核对并承担最终判断。只读 SQL 护栏（无论授权器或解析器）只是纵深防御的一层，不能替代数据库权限、审计与最小权限账号；任何针对真实数据源的部署都应经过安全评审与回归测试。</p>`,55)])])}const h=o(d,[["render",a]]);export{p as __pageData,h as default};
