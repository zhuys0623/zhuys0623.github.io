import{_ as o,o as e,c as d,a6 as r}from"./chunks/framework.CQJJZeXE.js";const q=JSON.parse('{"title":"表单、校验与提交：QValidator、脏状态与错误反馈","description":"从保存后参数丢失、弹窗报错连环、异步查重返回旧结果把合法编号挡住的现场出发，讲清 QValidator 三种状态、编辑器与模型的分层校验、脏状态快照、提交事务与错误焦点，并给出可运行的分层校验 Demo 与提交闸门骨架。","frontmatter":{"title":"表单、校验与提交：QValidator、脏状态与错误反馈","description":"从保存后参数丢失、弹窗报错连环、异步查重返回旧结果把合法编号挡住的现场出发，讲清 QValidator 三种状态、编辑器与模型的分层校验、脏状态快照、提交事务与错误焦点，并给出可运行的分层校验 Demo 与提交闸门骨架。","outline":[2,3]},"headers":[],"relativePath":"host/02-ui/form-validation-ux.md","filePath":"host/02-ui/form-validation-ux.md","lastUpdated":1798321525000}'),n={name:"host/02-ui/form-validation-ux.md"};function a(i,t,c,s,u,l){return e(),d("div",null,[...t[0]||(t[0]=[r(`<header class="doc-head"><div class="eyebrow">HOST · 02 · 界面、交互与可视化</div><h1>表单、校验与提交：QValidator、脏状态与错误反馈</h1><p class="doc-lead">参数页看起来只是几行输入框加一个“保存”，现场却常见四种事故：输错一个数，弹窗说“保存成功”，回到列表却没变化；把合法值改成非法值，按钮仍可点，提交后对话框关闭、输入全部丢失；已经改回原值的表单仍提示“有未保存修改”；输入编号后异步查重，旧请求晚回来，把刚改对的新编号挡在门外。表单问题的根因很少在某个控件，而在“输入、字段、跨字段、业务、提交”几层没有分工。本文把 QValidator 的三种状态、脏状态与提交事务讲清，并给出可运行的校验流水线与 C++ 提交骨架。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-UI-FORM</span><span class="chip">维度：表单 / 校验 / 提交</span><span class="chip">对象：Qt Widgets 上位机 · Qt 6.8 LTS · C++17</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">表单的三条底线</div><ul><li><strong>校验分层，越靠后越权威：</strong><code>QValidator</code> 只负责输入阶段的格式提示；跨字段、业务规则、异步查重与模型层复验各管一段，最终以模型提交结果为准。</li><li><strong>提交是事务，不是关窗口：</strong>先校验全部字段，再让模型确认并落盘；失败要留在原表单、保留输入、定位到第一个错误；只有提交成功才更新“已保存”基线并关闭。</li><li><strong>脏状态看快照，不看是否敲过键盘：</strong>把当前值与上次成功提交的值比较；改回原值就是干净；按钮启用状态、关闭确认与崩溃草稿都围绕同一份快照。</li></ul></div><h2 id="工程现场-点了-保存-参数却没保存" tabindex="-1">工程现场：点了“保存”，参数却没保存 <a class="header-anchor" href="#工程现场-点了-保存-参数却没保存" aria-label="Permalink to &quot;工程现场：点了“保存”，参数却没保存&quot;">​</a></h2><p>某老化柜参数页有七个字段：配方编号、预热温度、保温温度、保温时间、批次数量、操作员，以及跨字段约束“保温温度至少比预热温度高 20 摄氏度”。第一版把 <code>QLineEdit</code> 只挂整数范围校验，点“保存”直接 <code>accept()</code> 关闭对话框，再由列表页写模型。上线后事故不断：保温温度填得比预热还低，界面接受并关闭，模型报“约束不满足”只进日志；网络卡顿时操作员连点两次，产生两条配方；有人改了一个数又改回去，关闭时仍被问“有未保存修改”，久而久之大家学会无脑点“丢弃”，真修改的那次也丢了。</p><p>拆开看是四个层次被压成了一个：输入控件只做了范围提示；跨字段没有校验；模型拒绝后对话框已经关了；脏标记按“发生过编辑”而不是“与已保存值不同”。下面一层层补回去。</p><h2 id="五层校验-什么时候回答什么问题" tabindex="-1">五层校验：什么时候回答什么问题 <a class="header-anchor" href="#五层校验-什么时候回答什么问题" aria-label="Permalink to &quot;五层校验：什么时候回答什么问题&quot;">​</a></h2><p>一个字段从键盘到磁盘至少经过五次检查，目标各不相同。<strong>输入约束层</strong>在按键/粘贴阶段回答“这个字符串像不像合法的中间状态”，用 <code>QValidator</code>、输入掩码或 <code>QSpinBox</code> 范围；它追求即时，可以放过中间态。<strong>字段层</strong>在离开输入框或提交时回答“类型是否正确、是否在范围内”，包括去空白、大小写规范化与单位换算；<strong>跨字段层</strong>回答“几个字段放在一起是否自洽”；<strong>业务层</strong>回答“这台设备、当前权限是否允许”，如编号是否已存在（可能是异步）、批次是否超配额；<strong>模型/持久化层</strong>在提交时再复验并在同一事务中落盘，防止绕过界面或并发覆盖。</p><p>层次越靠后越权威，也越不能省。界面校验是体验，不是安全边界：批量导入、脚本调用、恢复草稿都会绕过输入框；<code>QLineEdit::setText()</code> 也不经过验证器（文档明确说明），程序化填值后同样要跑字段层。字段层错误要能定位到具体键，业务层错误要说明“为什么不行、下一步怎么办”；不要让所有错误都变成一句“保存失败”。</p><div class="table-wrap"><table class="data"><caption>表 1 · 五层校验的触发时机、成本与职责（条件：Qt Widgets 表单；业务规则以具体设备为准）</caption><thead><tr><th>层</th><th>何时运行</th><th>回答什么</th><th>典型实现</th><th>不能替代</th></tr></thead><tbody><tr><td>输入约束</td><td>按键、粘贴、编辑过程中</td><td>字符与中间态是否可能合法</td><td><code>QValidator</code>、<code>QSpinBox</code>、输入掩码</td><td>字段最终值校验</td></tr><tr><td>字段</td><td>失焦、提交前</td><td>类型、范围、格式、规范化</td><td>字段解析器、<code>editingFinished</code>、自定义校验函数</td><td>跨字段与业务规则</td></tr><tr><td>跨字段</td><td>相关字段变化、提交前</td><td>字段组合是否自洽</td><td>表单级校验，绑定到依赖字段</td><td>异步业务检查</td></tr><tr><td>业务 / 异步</td><td>提交前或变更后</td><td>是否存在、是否超配额、是否被锁定</td><td>带 token 的异步查询、服务端复核</td><td>最终落盘时的并发校验</td></tr><tr><td>模型 / 持久化</td><td>提交事务中</td><td>数据是否仍合法、版本是否匹配</td><td>模型层复验 + 事务 + 版本条件</td><td>界面体验（错误展示）</td></tr></tbody></table></div><h2 id="qvalidator-的三种状态与编辑器的契约" tabindex="-1">QValidator 的三种状态与编辑器的契约 <a class="header-anchor" href="#qvalidator-的三种状态与编辑器的契约" aria-label="Permalink to &quot;QValidator 的三种状态与编辑器的契约&quot;">​</a></h2><p><code>QValidator::validate()</code> 只返回三种状态：<code>Invalid</code>（明确非法）、<code>Intermediate</code>（可能是输入中的中间态，例如范围 10–1000 时的空串或 5）、<code>Acceptable</code>（可作为最终值）。Qt 内置 <code>QIntValidator</code>、<code>QDoubleValidator</code> 与 <code>QRegularExpressionValidator</code>；它们都是“提示器”，不是解析器。文档还提供 <code>fixup()</code>：<code>QLineEdit</code> 在用户按回车而内容尚不合法时会调用它，允许把文本修正到一个可接受状态；它也可能修不成功，调用方必须重新校验。校验器带 <code>locale</code>，数值校验会按当前区域规则解释小数点与千位分隔符；界面允许逗号小数点时，进入模型前要按同一 <code>QLocale</code> 解析，不能一边用本地化校验、一边用 <code>toDouble()</code> 的 C 语法解析。</p><p>编辑器的信号语义也常被混淆。<code>editingFinished</code> 在用户按回车或输入框失焦且内容自上次发出后发生变化时触发；<code>returnPressed</code> 只在按回车时触发。因此“失焦即保存”不能只连 <code>returnPressed</code>；反过来，<code>editingFinished</code> 可能在焦点切换、弹窗出现时触发，适合“整理与提示”，不适合直接发起不可撤销的下单。若表单接了模型映射，<code>QDataWidgetMapper</code> 默认 <code>AutoSubmit</code>，每次编辑器提交都会立刻写模型，校验失败与未保存状态很难做统一管理；需要“整页一起校验再提交”时用 <code>ManualSubmit</code>，由表单显式调用 <code>submit()</code>，并在取消时 <code>revert()</code>。选择之前先决定“字段级自动保存”还是“整页事务”，不要两套混用。</p><div class="table-wrap"><table class="data"><caption>表 2 · QValidator 三种状态与编辑器的典型反应（以整数范围 10–1000 的文档示例为参照）</caption><thead><tr><th>状态</th><th>示例（整数 10–1000）</th><th>QLineEdit 行为</th><th>表单层要做什么</th></tr></thead><tbody><tr><td><code>Acceptable</code></td><td><code>42</code>、<code>123</code></td><td>接受为最终值</td><td>进入字段格式化与跨字段校验</td></tr><tr><td><code>Intermediate</code></td><td>空串、<code>5</code></td><td>允许暂时保留，等待继续输入</td><td>提交前必须按字段规则再判，不能当通过</td></tr><tr><td><code>Invalid</code></td><td><code>asdf</code>、<code>10114</code></td><td>按键被拒或标红，改文本可触发 <code>fixup()</code></td><td>提交时给出可读原因，聚焦到字段</td></tr></tbody></table></div><h2 id="脏状态、提交事务与错误反馈" tabindex="-1">脏状态、提交事务与错误反馈 <a class="header-anchor" href="#脏状态、提交事务与错误反馈" aria-label="Permalink to &quot;脏状态、提交事务与错误反馈&quot;">​</a></h2><p>脏状态的定义应是“当前规范化后的值与上次成功提交的快照不同”。不能文本一变就 <code>dirty = true</code>：改回原值、只移动光标、输入法中间态、粘贴后撤销，都不应让表单永久变脏。实现上保存两份：<code>m_values</code> 是当前解析值，<code>m_snapshot</code> 是成功提交后的值；每次变化重新计算 <code>isDirty()</code>，比较基于规范化领域值（去空白、统一大小写、秒/毫秒统一），而不是原始字符串。提交成功后 <code>m_snapshot = m_values</code>；取消时恢复为快照；草稿是另一份带时间戳与来源的存储，避免把自动保存草稿误当正式数据。</p><p>提交按事务顺序走：<strong>防重入</strong>（提交中禁按钮或加忙碌态）→ <strong>重跑全部校验</strong>（字段、跨字段、异步结果是否仍有效）→ <strong>调用模型提交</strong>（再做范围、版本与业务检查，在同一事务或原子替换里落盘）→ <strong>成功才关闭或切回列表</strong>。任何一步失败都留在原表单，保留输入，显示字段级错误并把焦点放到第一个出错字段；错误在屏幕外时滚动到可见并给顶部摘要。不要用“弹 <code>QMessageBox</code> 说失败”代替字段定位——模态框关掉后用户不知道改哪里；也不要在每次键入时弹错误框。保存按钮在干净时禁用能防误触，但禁用要让人看见原因（如“无修改”）；校验错误建议在失焦或提交时提示，输入中只用边框或图标提示，别抢键盘。</p><p>异步校验要带“代次”。例如编号查重：用户每改一次编号，就发起请求并把 <code>token</code> 递增；响应回来时 <code>token</code> 不等于当前值就丢弃，避免旧请求把新编号判成“已存在”。提交时只接受“针对当前值且尚未过期”的结果；结果未回来时按钮显示“校验中”并阻止提交，或由模型层复核。更关键的是：异步查重只是提前告知，<strong>最终唯一性由模型或服务端在提交事务里保证</strong>；两个客户端同时提交同一新编号，只有一个成功。失败后表单不能关，要把“该编号已被占用”显示在对应字段，并保留其他输入。</p><h2 id="可运行-demo-字段、跨字段、异步与提交闸门" tabindex="-1">可运行 Demo：字段、跨字段、异步与提交闸门 <a class="header-anchor" href="#可运行-demo-字段、跨字段、异步与提交闸门" aria-label="Permalink to &quot;可运行 Demo：字段、跨字段、异步与提交闸门&quot;">​</a></h2><p><strong>场景：</strong>配方表单包含编号（<code>XX-0000</code> 格式且需唯一）、预热温度（0–850）、保温温度（0–320 且至少比预热高 20）、保温时间（1–3600 秒）、批次（1–50）、操作员（非空）。第一轮输入 <code>AB-1234</code>（在已存在索引里）、保温 250（低于 260+20）、保温时间 <code>1.5</code>（非整数）、操作员为空，且唯一性检查已返回；第二轮修正后提交。<strong>运行环境：</strong>本机 bundled Python 3.12，纯确定性校验流水线模型；唯一性索引与异步结果为构造算例。</p><pre><code># form-validation-demo.py — 表单校验分层与提交闸门模型（Python 3.12 直接运行）
import re

ORDER = [&quot;recipe_id&quot;, &quot;setpoint&quot;, &quot;soak_temp&quot;, &quot;hold_s&quot;, &quot;batch&quot;, &quot;operator&quot;]
REGISTRY = {&quot;AB-1234&quot;}                      # 模拟“已存在的配方编号”远端索引
INT_RANGE = {&quot;setpoint&quot;: (0, 850), &quot;soak_temp&quot;: (0, 320), &quot;hold_s&quot;: (1, 3600), &quot;batch&quot;: (1, 50)}

def typing_state(field, text):
    &quot;&quot;&quot;输入阶段：只回答 QValidator 的三种状态（本模型简化了前缀规则）。&quot;&quot;&quot;
    if text == &quot;&quot;:
        return &quot;Intermediate&quot;
    if field == &quot;recipe_id&quot;:
        if re.fullmatch(r&quot;[A-Z]{2}-\\d{4}&quot;, text.upper()):
            return &quot;Acceptable&quot;
        return &quot;Intermediate&quot; if re.fullmatch(r&quot;[A-Za-z]{0,2}-?\\d{0,4}&quot;, text) else &quot;Invalid&quot;
    if field == &quot;operator&quot;:
        return &quot;Acceptable&quot;
    if not text.isdigit():
        return &quot;Invalid&quot;
    lo, hi = INT_RANGE[field]
    return &quot;Acceptable&quot; if lo &lt;= int(text) &lt;= hi else &quot;Invalid&quot;

def validate(values):
    errors, parsed = {}, {}
    for f in ORDER:
        raw = values.get(f, &quot;&quot;)
        if f == &quot;recipe_id&quot;:
            text = raw.strip().upper()
            if not text:
                errors[f] = (&quot;field&quot;, &quot;required&quot;)
            elif not re.fullmatch(r&quot;[A-Z]{2}-\\d{4}&quot;, text):
                errors[f] = (&quot;field&quot;, &quot;format must be XX-0000&quot;)
            else:
                parsed[f] = text
        elif f == &quot;operator&quot;:
            if raw.strip():
                parsed[f] = raw.strip()
            else:
                errors[f] = (&quot;field&quot;, &quot;required&quot;)
        else:
            text = raw.strip()
            if not text:
                errors[f] = (&quot;field&quot;, &quot;required&quot;)
            elif not text.isdigit():
                errors[f] = (&quot;field&quot;, &quot;expected integer&quot;)
            else:
                lo, hi = INT_RANGE[f]
                n = int(text)
                if not lo &lt;= n &lt;= hi:
                    errors[f] = (&quot;field&quot;, f&quot;range {lo}..{hi}&quot;)
                else:
                    parsed[f] = n
    if &quot;setpoint&quot; in parsed and &quot;soak_temp&quot; in parsed:
        floor = parsed[&quot;setpoint&quot;] + 20
        if parsed[&quot;soak_temp&quot;] &lt; floor:
            errors[&quot;soak_temp&quot;] = (&quot;cross&quot;, f&quot;must be &gt;= setpoint+20 (&gt;= {floor})&quot;)
    if &quot;recipe_id&quot; in parsed and &quot;account_checked&quot; in values:
        if parsed[&quot;recipe_id&quot;] in REGISTRY:
            errors[&quot;recipe_id&quot;] = (&quot;async&quot;, f&quot;already exists: {parsed[&#39;recipe_id&#39;]}&quot;)
        else:
            values[&quot;account_checked&quot;] = True
    return errors, parsed

def submit(label, values):
    errors, _ = validate(values)
    if errors:
        focus = next(f for f in ORDER if f in errors)
        print(f&quot;attempt={label} blocked errors={len(errors)} persisted=0 dirty=True focus={focus}&quot;)
        for f in ORDER:
            if f in errors:
                layer, msg = errors[f]
                print(f&quot;  [{layer}] {f}: {msg}&quot;)
        return
    REGISTRY.add(values[&quot;recipe_id&quot;].strip().upper())
    print(f&quot;attempt={label} accepted errors=0 persisted=1 dirty=False focus=-&quot;)

print(&quot;== typing trace (setpoint 0..850) ==&quot;)
for text in [&quot;&quot;, &quot;26O&quot;, &quot;260&quot;]:
    print(f&quot;setpoint={text!r:6} -&gt; {typing_state(&#39;setpoint&#39;, text)}&quot;)

print(&quot;== submit round 1 ==&quot;)
submit(&quot;round1&quot;, {&quot;recipe_id&quot;: &quot;AB-1234&quot;, &quot;setpoint&quot;: &quot;260&quot;, &quot;soak_temp&quot;: &quot;250&quot;,
                  &quot;hold_s&quot;: &quot;1.5&quot;, &quot;batch&quot;: &quot;12&quot;, &quot;operator&quot;: &quot;&quot;, &quot;account_checked&quot;: True})

print(&quot;== submit round 2 ==&quot;)
submit(&quot;round2&quot;, {&quot;recipe_id&quot;: &quot;AB-1235&quot;, &quot;setpoint&quot;: &quot;260&quot;, &quot;soak_temp&quot;: &quot;280&quot;,
                  &quot;hold_s&quot;: &quot;600&quot;, &quot;batch&quot;: &quot;12&quot;, &quot;operator&quot;: &quot;张工&quot;, &quot;account_checked&quot;: True})
</code></pre><p><strong>运行：</strong>保存为 <code>form-validation-demo.py</code>，执行 <code>python form-validation-demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>== typing trace (setpoint 0..850) ==
setpoint=&#39;&#39;     -&gt; Intermediate
setpoint=&#39;26O&#39;  -&gt; Invalid
setpoint=&#39;260&#39;  -&gt; Acceptable
== submit round 1 ==
attempt=round1 blocked errors=4 persisted=0 dirty=True focus=recipe_id
  [async] recipe_id: already exists: AB-1234
  [cross] soak_temp: must be &gt;= setpoint+20 (&gt;= 280)
  [field] hold_s: expected integer
  [field] operator: required
== submit round 2 ==
attempt=round2 accepted errors=0 persisted=1 dirty=False focus=-
</code></pre><p><strong>怎么读：</strong>输入阶段只回答三种状态：空值是 <code>Intermediate</code>、<code>26O</code>（字母 O 混入）是 <code>Invalid</code>、<code>260</code> 是 <code>Acceptable</code>；它不判断“保温是否够高”，那是跨字段层的事。第一轮提交被 4 个错误拦住：异步查重（<code>recipe_id</code> 已存在）、跨字段（<code>soak_temp</code> 需 ≥ 280）、字段格式（<code>hold_s</code> 非整数）与必填（<code>operator</code>）；<code>focus=recipe_id</code> 是按字段顺序找到的第一个错误，<code>persisted=0</code> 说明模型一行都没写，<code>dirty=True</code> 说明输入还在。第二轮全部通过后 <code>persisted=1</code>、<code>dirty=False</code>、<code>focus=-</code>。注意这里把“聚焦第一个错误”实现为视觉顺序；真实表单还应在顶部给错误数量摘要，并滚动到对应区域。<strong>验证与改动：</strong>把保温改为 280，跨字段错误消失；把编号改为已存在另一值，异步错误仍在；在第二轮前把 <code>account_checked</code> 去掉，Demo 跳过了异步检查——真实实现中这表示“校验结果尚未回来”，提交闸门应保持关闭，而不是当成通过。</p><h2 id="提交闸门骨架-校验、提交、快照三步走" tabindex="-1">提交闸门骨架：校验、提交、快照三步走 <a class="header-anchor" href="#提交闸门骨架-校验、提交、快照三步走" aria-label="Permalink to &quot;提交闸门骨架：校验、提交、快照三步走&quot;">​</a></h2><pre><code>// ProcessForm.cpp — 校验、脏状态与提交事务（Qt 6 示意，未编译）
class ProcessForm : public QDialog {
    Q_OBJECT
public:
    bool isDirty() const { return m_values != m_snapshot; }  // 与上次成功提交比较
private slots:
    void onFieldChanged() {
        m_values = collect();          // 值域/格式仍在，跨字段与异步另算
        m_saveButton-&gt;setEnabled(isDirty() &amp;&amp; !m_asyncPending);
        clearFieldError(sender());
    }
    void onSubmit() {
        if (m_asyncPending) return;    // 防连点；异步结果带 token 才回填
        Errors errors = validateAll(m_values);   // 格式 + 范围 + 跨字段
        if (!errors.isEmpty()) {
            showInline(errors);
            focusFirst(errors);        // 不关闭对话框，不丢输入
            return;
        }
        if (!m_model-&gt;commit(m_values)) {        // 模型层复验 + 事务落盘
            showInline({ {&quot;recipe_id&quot;, tr(&quot;保存失败，请重试&quot;)} });
            return;
        }
        m_snapshot = m_values;         // 只有提交成功才更新“已保存”基线
        accept();
    }
private:
    QVariantMap m_values, m_snapshot;
    QPushButton *m_saveButton;
    bool m_asyncPending = false;       // 异步唯一性检查进行中
};
</code></pre><p>骨架里最值得抄走的是顺序：<code>onSubmit()</code> 先重跑校验，再调用 <code>m_model-&gt;commit()</code>，成功后更新 <code>m_snapshot</code> 才 <code>accept()</code>。校验失败时既不 <code>accept()</code> 也不清空输入；模型失败时同理，只是把失败信息显示为字段错误或页级错误。实际实现还要补异步代次、提交中状态、模型事务与错误映射。若使用 <code>QDialogButtonBox</code>，把 <code>accepted()</code> 接到统一的提交函数，而不是直接连到 <code>accept()</code>；<code>Esc</code> 与取消按钮走“确认丢弃/保留草稿”的逻辑。长表单可把字段校验函数与错误文本注册成表，提交与失焦复用同一套规则。</p><div class="callout warn"><div class="callout-title">失效反例：先 accept() 再保存，模型一拒就丢输入</div><p><strong>现象：</strong>操作员改完七个参数点“保存”，对话框立刻关闭；半秒后顶部弹“保存失败：版本冲突，请重新编辑”，可输入值已经没了。操作员只能凭记忆重填；更糟的是错误框没有父对象，有时停在屏幕角落挡住报警。</p><p><strong>根因：</strong>按钮槽先 <code>accept()</code> 再异步保存；保存失败时界面已关闭。另一个缺陷是值只存在 <code>QLineEdit</code> 里，没有提交用的值对象，失败后无法恢复；模型报错只有一句文本，没有字段键，无法放回对应输入框。连点两次也来自“先关后保存”。</p><p><strong>验证：</strong>在模型提交里注入版本冲突与唯一键冲突，观察对话框是否保留、字段值是否还在、焦点是否落到出错字段；双击保存，看是否产生两次请求；失败后用 <code>isDirty()</code> 确认仍为 True。</p><p><strong>对策：</strong>把提交放在关闭之前，按“校验 → 模型 commit → 更新快照 → accept()”的顺序；提交期间禁用按钮并显示忙碌状态；失败保留表单与输入，按字段键展示错误并聚焦；模型返回结构化错误（字段、代码、消息），界面只做映射；版本冲突提示“重新载入/另存为新配方”，不静默覆盖。</p></div><h2 id="检查清单" tabindex="-1">检查清单 <a class="header-anchor" href="#检查清单" aria-label="Permalink to &quot;检查清单&quot;">​</a></h2><ol class="steps"><li><strong>先定规则表：</strong>每个字段写清类型、范围、格式、默认、是否必填与错误文案；跨字段规则列出依赖，避免各处重复实现。</li><li><strong>输入只做提示：</strong><code>QValidator</code> 处理笔画中间态；不把 <code>Acceptable</code> 当提交通过；数值按 <code>QLocale</code> 解析；<code>setText()</code>、粘贴、脚本填值后都要复验。</li><li><strong>整页事务：</strong>决定字段级自动保存还是整页提交；若是整页，用 <code>ManualSubmit</code> 或不用映射，提交时统一收集值对象。</li><li><strong>脏状态：</strong>与成功提交的快照比较规范化后的值；改回原值即干净；关闭时先确认；草稿与正式数据分离。</li><li><strong>提交原子性：</strong>防重入、重跑校验、模型复验、事务落盘；全部成功才关闭；失败留在表单并保留输入。</li><li><strong>异步唯一性：</strong>每次请求带代次或版本，过期响应丢弃；提交时只接受当前值的有效结果；唯一性最终由模型/服务端保证。</li><li><strong>错误反馈：</strong>字段级错误就近显示，顶部摘要给数量与跳转；焦点落到第一个错误；不要每个错误弹一次模态框；屏幕阅读器可读到错误。</li><li><strong>测试矩阵：</strong>合法、越界、非整数、跨字段、必填、已存在、异步乱序、双击、模型拒绝、关闭重开、草稿恢复各跑一遍；断言“失败后输入仍在、persisted 为 0”。</li></ol><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Qt Group, <em>QValidator Class</em>（Qt 6 官方文档，A）：<code>Invalid / Intermediate / Acceptable</code> 三态与示例、<code>fixup()</code> 调用时机、<code>locale</code> 与数值解析、与 QLineEdit/QSpinBox/QComboBox 的配合。<a href="https://doc.qt.io/qt-6/qvalidator.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QLineEdit Class</em>（Qt 6 官方文档，A）：<code>editingFinished</code> 与 <code>returnPressed</code> 的触发条件、校验器与输入掩码、<code>setText()</code> 不触发校验的说明（以所用版本文档核对）。<a href="https://doc.qt.io/qt-6/qlineedit.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QDataWidgetMapper Class</em>（Qt 6 官方文档，A）：<code>AutoSubmit</code> 与 <code>ManualSubmit</code> 提交策略、<code>submit()</code>、<code>revert()</code> 与模型映射；用于说明字段级与整页提交的取舍。<a href="https://doc.qt.io/qt-6/qdatawidgetmapper.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>Qt Group, <em>QDialog</em>、<em>QDialogButtonBox</em> 与 <em>QMessageBox</em>（Qt 6 官方文档，A）：<code>accept()/reject()</code>、标准按钮角色、模态对话框与默认按钮；用于说明关闭顺序与错误反馈方式。<a href="https://doc.qt.io/qt-6/qdialogbuttonbox.html" target="_blank" rel="noopener">doc.qt.io</a></li><li>工程经验（D）：先关闭后保存导致输入丢失、连点重复创建、异步查重旧结果挡新值、改回原值仍提示未保存等案例来自产线复盘；字段规则、编号与错误集合为本文构造算例，Demo 输出为本机 bundled Python 3.12 实际运行。C++ 骨架未编译。</li></ol><p><strong>边界与未核实项：</strong>本文以 Qt 6.8 LTS、Qt Widgets、C++17 为基线；<code>QValidator</code> 对输入法组合文本、粘贴与不同平台 IME 的具体交互，以及 <code>QDoubleValidator</code> 的区域小数规则，需在目标机与目标语言环境实测；<code>editingFinished</code> 在焦点切换与窗口关闭时的触发时序以所用版本为准。Demo 是分层校验与提交闸门的确定性模型，未模拟真实异步请求、网络重试与服务端唯一约束；真实唯一性必须在模型或服务端事务里保证。表单无障碍播报与读屏器行为需结合无障碍专题在真实辅助技术下验收；跨字段错误如何归属与展示属于交互设计取舍，应在评审中明确。</p>`,32)])])}const m=o(n,[["render",a]]);export{q as __pageData,m as default};
