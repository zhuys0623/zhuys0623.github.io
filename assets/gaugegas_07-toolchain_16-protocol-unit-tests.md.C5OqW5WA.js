import{_ as e,o as a,c as s,a6 as n}from"./chunks/framework.CQJJZeXE.js";const p=JSON.parse('{"title":"协议栈单元测试与模糊测试：CRC、字节序、PEC 与 FlashStream 边界","description":"电量计主机侧的 bug 多藏在字节序、符号、PEC 与解析边界。本文从 SBS PEC、补码电流和 FlashStream 行语法出发，给出可运行 unittest：CRC-8 标准向量 0xF4、读字 PEC 0xE8、单比特翻转 40/40、6 项测试与 5000 条变异输入模糊测试，并划清“测试通过”与“协议正确”的边界。","frontmatter":{"title":"协议栈单元测试与模糊测试：CRC、字节序、PEC 与 FlashStream 边界","description":"电量计主机侧的 bug 多藏在字节序、符号、PEC 与解析边界。本文从 SBS PEC、补码电流和 FlashStream 行语法出发，给出可运行 unittest：CRC-8 标准向量 0xF4、读字 PEC 0xE8、单比特翻转 40/40、6 项测试与 5000 条变异输入模糊测试，并划清“测试通过”与“协议正确”的边界。","outline":[2,3]},"headers":[],"relativePath":"gaugegas/07-toolchain/16-protocol-unit-tests.md","filePath":"gaugegas/07-toolchain/16-protocol-unit-tests.md","lastUpdated":1798321525000}'),r={name:"gaugegas/07-toolchain/16-protocol-unit-tests.md"};function o(i,t,d,l,u,c){return a(),s("div",null,[...t[0]||(t[0]=[n(`<header class="doc-head"><div class="eyebrow">GaugeGas · 07 工具链 · 协议单元测试与模糊测试</div><h1>协议栈单元测试与模糊测试：CRC、字节序、PEC 与 FlashStream 边界</h1><p class="doc-lead">电量计主机侧最难查的 bug，很少在“读不到寄存器”，而多在“读到了但解释错”：高低字节反了、负电流当成正数、PEC 少算了一个地址字节、FlashStream 的长行或畸形行让状态机崩溃。本页把这些不变量写成可执行的 unittest 与模糊测试，并说明哪些结论能由测试证明、哪些必须回到波形与真机。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> GG-LAB-16</span><span class="chip">维度：工具链与实验室 · 协议单元测试、模糊测试</span><span class="chip">适用：固件 / AE / 测试 / 上位机 / 验证</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><p>协议实现的测试容易变成“拿自己写的编码器生成一帧、再用自己写的解码器读回来，断言相等”。这种测试能证明编码与解码彼此自洽，却不能证明它们符合 SBS 或 SMBus 规范：如果两边的 PEC 算法都少算了读地址，测试照样全绿，真机却回 NACK。要打破循环论证，需要独立的测试向量、对边界的穷举或随机攻击，以及“哪些错误必须被拒绝”的明确契约。</p><p>本页讨论主机侧（MCU、Python 工具或测试机）解析电量计协议时的测试设计：字节序、有符号电流、SMBus PEC、FlashStream 行解析。文中的帧、数值、模糊测试输入与结果均由本页 Python 脚本实际生成并运行；它们是构造示例（D 级），不代表任何具体器件的完整命令集。实际寄存器、地址与 PEC 规则须以对应版本 SBS / SMBus 规范与器件 TRM 为准。</p><div class="callout key"><div class="callout-title">先给结论</div><p>协议测试至少要有四类：<strong>已知向量</strong>（防止自洽的错误实现）、<strong>边界与符号用例</strong>（0、最大值、负电流）、<strong>拒绝用例</strong>（畸形输入只能以约定异常失败）、<strong>模糊测试</strong>（随机或变异输入不崩溃、不挂死）。测试通过只证明这些样本与断言成立；协议一致性与真机时序仍要靠规范对照、抓包与硬件在环验证。</p></div><h2 id="为什么协议代码最怕-只测过一条正常帧" tabindex="-1">为什么协议代码最怕“只测过一条正常帧” <a class="header-anchor" href="#为什么协议代码最怕-只测过一条正常帧" aria-label="Permalink to &quot;为什么协议代码最怕“只测过一条正常帧”&quot;">​</a></h2><p>一条正常帧能覆盖的只是“happy path”。真实总线上的问题来自边界与异常：主机请求 RemainingCapacity 读到 1001 mAh 时高字节是 0x03、低字节是 0xE9，若解析顺序反了会得到 59651；电流 −1234 mA 的补码是 0xFB2E，若忘了做有符号转换会显示成 64302 mA；从机回到 0x03 0xE9 与主机按地址加命令算出的 PEC 不一致时，某版实现直接重试、另一版把数据当有效值——两种行为都可能被测试“放过”。</p><p>还有一类问题只在解析器遇到坏输入时出现：FlashStream 文件尾部截断、十六进制宽度错、数据字节超过上限、延时为负、注释行格式换了。若解析器用“跳过看不懂的行”来容错，坏文件会被静默接受；若它抛出未预期的异常，量产工具可能在烧录中途崩溃。协议代码的健壮性不是“多写几个 try”，而是提前定义清楚：哪些输入合法、哪些必须拒绝、拒绝时保证什么状态。</p><h2 id="被测对象与不变量-pec、字节序、符号与行语法" tabindex="-1">被测对象与不变量：PEC、字节序、符号与行语法 <a class="header-anchor" href="#被测对象与不变量-pec、字节序、符号与行语法" aria-label="Permalink to &quot;被测对象与不变量：PEC、字节序、符号与行语法&quot;">​</a></h2><p><strong>SMBus PEC</strong> 是 CRC-8，多项式 x⁸ + x² + x + 1（0x07），初值 0x00，MSB first，无最终异或；标准校验值：对 ASCII “123456789” 计算结果为 0xF4。SMBus 的 PEC 覆盖一次传输中的所有字节，包括地址（含读写位）、命令与数据，不包含 ACK/NACK、START/STOP。TI bq2084 数据手册的读字示例给出 5 个字节：写地址 0x16、命令 0x0F（RemainingCapacity）、读地址 0x17、数据低字节 0xE9、高字节 0x03（即 1001 mAh）；按此定义算得 PEC 为 0xE8。实际器件是否启用 PEC、命令号与地址要按对应 TRM 核对。</p><p><strong>字节序与符号</strong>：SBS 的 word 为小端，低字节在前；电流等有符号量用二进制补码，0xFB2E 表示 −1234 mA，0x7FFF 为 32767。测试必须覆盖 0x0000、0x7FFF、0x8000、0xFFFF、负电流与零电流，否则“正数都对、负数全错”的实现会溜过。<strong>FlashStream</strong> 的每行是一条命令：W 写、C 读回比较、X 延时（毫秒），每行最多 96 个数据字节；地址与数据为十六进制，注释与空行如何处理以格式说明为准。本页解析器把“语法不合法”定义为抛出 ValueError，合法输入返回结构化字典；这两条契约就是测试的基准。</p><div class="table-wrap"><table class="data"><caption>表 1 · 协议故障模式与对应测试：能由单元测试抓住的，与必须上真机/抓包的（来源等级 B/C/D）</caption><thead><tr><th style="width:20%;">故障模式</th><th style="width:30%;">典型症状</th><th style="width:28%;">测试 / 断言</th><th>本页 Demo</th></tr></thead><tbody><tr><td>Word 字节序反</td><td>1001 mAh 读成 59651；SOC 跳变</td><td>word_le(0xE9, 0x03) 等于 1001</td><td>是</td></tr><tr><td>有符号电流错</td><td>−1234 mA 显示为 64302 mA</td><td>signed16(0xFB2E) 等于 −1234；覆盖边界</td><td>是</td></tr><tr><td>PEC 覆盖错</td><td>主机算 0xE8、器件回另一个值；NACK 或误重试</td><td>对 5 字节帧算得 0xE8；CRC 标准向量 0xF4</td><td>是</td></tr><tr><td>FlashStream 长行</td><td>超过 96 数据字节仍被接受</td><td>97 数据字节输入必须抛 ValueError</td><td>是</td></tr><tr><td>畸形输入</td><td>崩溃、挂死或静默跳过坏行</td><td>5000 条变异输入；只允许 ValueError 或结构化返回</td><td>是</td></tr><tr><td>语义或时序错</td><td>地址/命令对错、NACK 处理、时钟拉伸</td><td>抓包、逻辑分析仪、硬件在环</td><td>否，需外部验证</td></tr></tbody></table></div><h2 id="测试分层-例子、边界、属性与模糊" tabindex="-1">测试分层：例子、边界、属性与模糊 <a class="header-anchor" href="#测试分层-例子、边界、属性与模糊" aria-label="Permalink to &quot;测试分层：例子、边界、属性与模糊&quot;">​</a></h2><p>把测试分层可以避免两种极端：只写几个例子，漏掉边界；或一上来做随机测试，却不知道失败时该看哪条不变量。较实用的顺序是：先用已知向量验证算法本身；再用参数化与边界用例覆盖符号与长度；然后用属性断言检查“翻转一位、PEC 必变”；最后用变异输入与随机输入检查解析器不会出现未约束的失败。每层都留下可重跑的命令与固定种子。</p><div class="table-wrap"><table class="data"><caption>表 2 · 四层测试的职责：抓什么、抓不住什么、本页覆盖（来源等级 C/D）</caption><thead><tr><th style="width:17%;">层</th><th style="width:28%;">做法</th><th style="width:27%;">能抓住</th><th>抓不住</th></tr></thead><tbody><tr><td>已知向量</td><td>CRC “123456789”=0xF4；读字帧 PEC=0xE8；字/补码边界</td><td>自洽但错误的实现、错误初值或字节序</td><td>向量抄错、规范版本差异</td></tr><tr><td>边界与拒绝</td><td>0x0000、0x7FFF、0x8000、0xFFFF；97 数据字节；缺地址</td><td>溢出、截断、只处理正数</td><td>多字节交互、时序问题</td></tr><tr><td>属性 / 翻转</td><td>单比特翻转后 PEC 必须变化；随机帧抽检</td><td>漏检的位错误；系统性盲区</td><td>语义错误（帧合法但命令错）</td></tr><tr><td>模糊测试</td><td>合法行变异、随机字节帧、长度边界</td><td>未捕获异常、无限循环、状态污染</td><td>协议正确性、设备兼容性</td></tr></tbody></table></div><h2 id="可运行-demo-6-项-unittest、单比特翻转与-5000-条变异输入" tabindex="-1">可运行 Demo：6 项 unittest、单比特翻转与 5000 条变异输入 <a class="header-anchor" href="#可运行-demo-6-项-unittest、单比特翻转与-5000-条变异输入" aria-label="Permalink to &quot;可运行 Demo：6 项 unittest、单比特翻转与 5000 条变异输入&quot;">​</a></h2><p>下面的脚本只用 Python 标准库，含 CRC-8/PEC、word 与补码解析、FlashStream 行解析三个被测对象；单元测试用已知向量与边界输入，另有对固定帧 40 个单比特翻转的检查。之后用固定种子 20261226 生成 5000 条基于合法帧的变异输入，以及 2000 个随机帧的单比特翻转。运行命令为 bundled Python 直接执行脚本。</p><pre><code># -*- coding: utf-8 -*-
&quot;&quot;&quot;协议工具函数的单元测试、单比特翻转与确定性模糊测试（构造示例）。&quot;&quot;&quot;
import random, sys, unittest
sys.stdout.reconfigure(encoding=&quot;utf-8&quot;)
def crc8_smbus(data):
    &quot;&quot;&quot;SMBus PEC：CRC-8，多项式 0x07，初值 0x00，MSB first，无最终异或。&quot;&quot;&quot;
    crc = 0
    for b in data:
        crc ^= b
        for _ in range(8):
            crc = ((crc &lt;&lt; 1) ^ 0x07) &amp; 0xFF if crc &amp; 0x80 else (crc &lt;&lt; 1) &amp; 0xFF
    return crc
def word_le(lo, hi):
    return lo | (hi &lt;&lt; 8)
def signed16(v):
    return v - 0x10000 if v &amp; 0x8000 else v
def parse_fs_line(line):
    s = line.strip()
    if not s or s.startswith(&quot;#&quot;):
        return None
    if not s.startswith((&quot;W:&quot;, &quot;C:&quot;, &quot;X:&quot;)):
        raise ValueError(&quot;unsupported opcode&quot;)
    if s.startswith(&quot;X:&quot;):
        ms = int(s[2:].strip())
        if ms &lt; 0:
            raise ValueError(&quot;negative delay&quot;)
        return {&quot;op&quot;: &quot;X&quot;, &quot;addr&quot;: None, &quot;data&quot;: b&quot;&quot;, &quot;delay_ms&quot;: ms}
    op = s[0]
    parts = s[2:].strip().split()
    if len(parts) &lt; 2:
        raise ValueError(&quot;missing address or data&quot;)
    addr = int(parts[0], 16)
    if not 0 &lt;= addr &lt;= 0xFF:
        raise ValueError(&quot;address out of range&quot;)
    data = bytes(int(x, 16) for x in parts[1:])
    if not 1 &lt;= len(data) &lt;= 96:
        raise ValueError(&quot;data length out of range&quot;)
    return {&quot;op&quot;: op, &quot;addr&quot;: addr, &quot;data&quot;: data, &quot;delay_ms&quot;: 0}
FRAME = bytes([0x16, 0x0F, 0x17, 0xE9, 0x03])
class ProtocolTests(unittest.TestCase):
    def test_crc_known_vector(self):
        self.assertEqual(crc8_smbus(b&quot;123456789&quot;), 0xF4)
    def test_pec_read_word(self):
        self.assertEqual(crc8_smbus(FRAME), 0xE8)
    def test_word_order_and_signed_current(self):
        self.assertEqual(word_le(0xE9, 0x03), 1001)
        self.assertEqual(signed16(0xFB2E), -1234)
        self.assertEqual(signed16(0x7FFF), 32767)
    def test_fs_valid_lines(self):
        w = parse_fs_line(&quot;W: AA 00 14 04&quot;)
        self.assertEqual((w[&quot;op&quot;], w[&quot;addr&quot;], w[&quot;data&quot;]), (&quot;W&quot;, 0xAA, b&quot;\\x00\\x14\\x04&quot;))
        x = parse_fs_line(&quot;X: 1000&quot;)
        self.assertEqual(x[&quot;delay_ms&quot;], 1000)
        self.assertIsNone(parse_fs_line(&quot;# comment&quot;))
    def test_fs_rejects_bad_lines(self):
        for bad in [&quot;W: AA&quot;, &quot;W AA 00&quot;, &quot;W: GG 00&quot;, &quot;X: -1&quot;, &quot;W: AA &quot; + &quot; &quot;.join([&quot;00&quot;] * 97)]:
            with self.assertRaises(ValueError):
                parse_fs_line(bad)
    def test_single_bit_flips_detected(self):
        errors = [(i, 1 &lt;&lt; b) for i in range(len(FRAME)) for b in range(8)]
        detected = sum(crc8_smbus(bytes(FRAME[i] ^ mask if j == i else FRAME[j] for j in range(len(FRAME)))) != crc8_smbus(FRAME) for i, mask in errors)
        self.assertEqual((detected, len(errors)), (40, 40))
if __name__ == &quot;__main__&quot;:
    names = unittest.TestLoader().getTestCaseNames(ProtocolTests)
    passed = 0
    print(&quot;== 单元测试 ==&quot;)
    for name in names:
        result = unittest.TestResult()
        ProtocolTests(name).run(result)
        ok = result.wasSuccessful()
        passed += ok
        print(f&quot;{&#39;PASS&#39; if ok else &#39;FAIL&#39;} {name}&quot;)
        for test, tb in result.failures + result.errors:
            print(tb.strip().splitlines()[-1])
    print(f&quot;{passed}/{len(names)} 通过&quot;)
    rng = random.Random(20261226)
    print(&quot;== 确定性模糊测试 ==&quot;)
    accepted = rejected = unexpected = 0
    bases = [&quot;W: AA 00 14 04&quot;, &quot;X: 1000&quot;, &quot;C: 16 66 00&quot;]
    alphabet = &quot;WXC: 0123456789ABCDEF&quot;
    for _ in range(5000):
        chars = list(rng.choice(bases))
        for _ in range(rng.randint(0, 3)):
            chars[rng.randrange(len(chars))] = rng.choice(alphabet)
        try:
            got = parse_fs_line(&quot;&quot;.join(chars))
            if got is None:
                rejected += 1
            else:
                accepted += 1
        except ValueError:
            rejected += 1
        except Exception:
            unexpected += 1
    print(f&quot;变异输入 5000 条：接受 {accepted}，拒绝 {rejected}，未捕获异常 {unexpected}&quot;)
    detected = 0
    for _ in range(2000):
        frame = bytes(rng.randrange(256) for _ in range(rng.randint(2, 16)))
        bit = rng.randrange(len(frame) * 8)
        bad = bytearray(frame)
        bad[bit // 8] ^= 1 &lt;&lt; (bit % 8)
        if crc8_smbus(frame) != crc8_smbus(bytes(bad)):
            detected += 1
    print(f&quot;随机帧 2000 条各翻 1 bit：PEC 改变 {detected}/2000&quot;)
    sys.exit(0 if passed == len(names) and unexpected == 0 and detected == 2000 else 1)</code></pre><p>本机 Python 3.12 的实际输出（保留原样）：</p><pre><code>== 单元测试 ==
PASS test_crc_known_vector
PASS test_fs_rejects_bad_lines
PASS test_fs_valid_lines
PASS test_pec_read_word
PASS test_single_bit_flips_detected
PASS test_word_order_and_signed_current
6/6 通过
== 确定性模糊测试 ==
变异输入 5000 条：接受 2277，拒绝 2723，未捕获异常 0
随机帧 2000 条各翻 1 bit：PEC 改变 2000/2000</code></pre><h2 id="读输出-6-6-与-2000-2000-能证明什么" tabindex="-1">读输出：6/6 与 2000/2000 能证明什么 <a class="header-anchor" href="#读输出-6-6-与-2000-2000-能证明什么" aria-label="Permalink to &quot;读输出：6/6 与 2000/2000 能证明什么&quot;">​</a></h2><p>输出显示 6 项单元测试全部通过：CRC 标准向量 0xF4、5 字节读字帧 PEC 0xE8、word 小端与补码边界、合法/非法 FlashStream 行、固定帧的 40/40 单比特翻转。模糊测试部分：5000 条变异输入中 2277 条仍被接受、2723 条被拒绝、未捕获异常 0；2000 个随机帧翻 1 bit 后 PEC 全部改变。这些数字说明在当前样本与断言范围内，解析器没有崩溃，单比特错误能被 PEC 检出。</p><p>但它们不能证明协议实现已经正确。第一，测试向量只覆盖了少量帧与命令；真实命令空间、保留位与器件差异没有覆盖。第二，“接受 2277 条”不代表这 2277 条语义正确——变异后的十六进制只需仍符合语法就会通过，例如把地址从 0xAA 改成 0xAB 仍是合法行；解析器不检查地址是否属于当前器件。第三，2000 个随机帧不等于对所有帧的证明；单比特检错是 CRC 的属性，但需要与所选多项式、长度和应用约束对照。第四，NACK、超时、时钟拉伸、器件状态机等时序问题，离线测试完全没有覆盖。</p><p>因此，这组测试适合做“提交前门禁”，而不是“协议认证”。比较完整的做法是：在单元测试之后加一层协议表驱动测试（用规范或 TRM 导出的命令表核对每个命令号、长度与单位）；在台架上用逻辑分析仪抓真实读字与 PEC；把这组离线测试固定为回归，确保以后改代码不会破坏已知行为。对于 FlashStream，还要加上“真实导出文件样本”的回归，因为注释、ROM 模式切换等写法只有在真实文件中才会出现。</p><h2 id="三个伪通过-只测自己生成的-pec、只测正电流、只测合法输入" tabindex="-1">三个伪通过：只测自己生成的 PEC、只测正电流、只测合法输入 <a class="header-anchor" href="#三个伪通过-只测自己生成的-pec、只测正电流、只测合法输入" aria-label="Permalink to &quot;三个伪通过：只测自己生成的 PEC、只测正电流、只测合法输入&quot;">​</a></h2><p><strong>伪通过一：把编码器的输出当预期。</strong>测试里写 \`assert parse(encode(frame)).pec == encode(frame).pec\`，如果两边共用同一套错误逻辑，测试永远通过。正确做法是引入独立已知向量：CRC 标准校验值 0xF4、数据手册或参考实现给出的完整读字帧；再与另一份独立实现或真机抓包对照。对 PEC 覆盖范围尤其要明确：有没有把读写地址、命令和每个数据字节都算进去。</p><p><strong>伪通过二：只测正数与常见值。</strong>只测 1001 mAh 与 +500 mA，会漏掉 0x8000 被当成正数、−1 mA 被解释为 65535、边界 0x7FFF 溢出等错误。边界值测试应显式列出并断言：<code>signed16(0x8000) == -32768</code>，同时验证 0x0000、0x7FFF、0xFFFF，以及往返编码后的字节序。实际项目里，−1234 mA 若被读成 64302 mA，电量积分与 SOC 会在放电时朝错误方向走，现场表现为“越用越满”。</p><p><strong>伪通过三：只喂合法输入。</strong>解析器只测 W / C / X 的规范行，测试当然全绿；真正出事的是 97 字节长行、缺地址、空文件、Windows CRLF、末尾无换行、注释中含冒号、文件被截断。本页用拒绝用例与变异输入覆盖其中一部分；建议再补充“边界附近”的长行（95、96、97 个数据字节）与真实导出的完整文件。模糊测试的目标不是证明没有 bug，而是让那些“只有意外输入才出现”的崩溃尽早暴露，并把修复后的输入加入回归样本。</p><div class="callout warn"><div class="callout-title">测试的四个不要</div><ul><li><strong>不要用同一实现既做编码又做判据。</strong>至少有一个来自规范、手册或独立来源的已知向量。</li><li><strong>不要只测正数与典型值。</strong>符号位、零、最大值与边界字节序都要覆盖。</li><li><strong>不要把“没崩溃”当“解析正确”。</strong>模糊测试只验证健壮性，语义错误要靠命令表与抓包。</li><li><strong>不要把离线测试当硬件验证。</strong>NACK、超时、时钟拉伸与器件状态机要在真机或逻辑分析仪上看。</li></ul></div><h2 id="覆盖率与变异测试-6-个测试之后还缺什么" tabindex="-1">覆盖率与变异测试：6 个测试之后还缺什么 <a class="header-anchor" href="#覆盖率与变异测试-6-个测试之后还缺什么" aria-label="Permalink to &quot;覆盖率与变异测试：6 个测试之后还缺什么&quot;">​</a></h2><p>6 项测试通过很容易带来虚假的安全感。下一步应看两类信号：分支或行覆盖率是否覆盖所有异常出口，以及变异测试能否发现“删掉错误检查仍通过”的弱点。对解析器来说，至少要走到这些分支：空行与注释、W / C / X、地址越界、数据长度 0 / 1 / 96 / 97、非法十六进制、负延时、未知操作码、末尾无换行；对 CRC 来说，要覆盖空输入、单字节与长度变化。覆盖率工具回答哪些分支没执行；变异测试回答测试能否杀死人为注入的错误，例如把移位方向写反、删掉 96 字节上限、把 0x8000 的符号判断写反。如果删掉上限检查后测试仍全绿，就说明缺少 97 字节的拒绝用例。</p><p>还可以再做两项低成本检查。其一是往返：把解析出的结构重新序列化成 FlashStream，再解析一次，结构必须相等；往返能暴露空数据、前导零与大小写规范化的问题，但它同样可能被同一份错误逻辑自洽放过，所以要与真实文件样本一起用。其二是对照：把 5 字节读字帧与逻辑分析仪抓到的地址、命令、PEC 逐字节核对，再用另一套独立实现或手算 CRC 表交叉验证 0xE8。这些证据与 6/6 一起，才覆盖“算法、边界、异常出口与真机行为”四件事；只报测试数量，读者仍不知道哪些风险没有测。</p><h2 id="落地检查清单" tabindex="-1">落地检查清单 <a class="header-anchor" href="#落地检查清单" aria-label="Permalink to &quot;落地检查清单&quot;">​</a></h2><ol class="steps"><li><b>先写契约。</b>明确合法输入、返回值结构、非法输入抛什么异常、是否允许跳过注释与空行；契约写进 README。</li><li><b>准备独立已知向量。</b>CRC 标准校验值 0xF4、读字 PEC 0xE8、word/补码边界；来源与规范版本一并记录。</li><li><b>覆盖边界与拒绝用例。</b>0x0000/0x7FFF/0x8000/0xFFFF、负电流、95/96/97 数据字节、缺地址、空文件、CRLF。</li><li><b>加属性与翻转测试。</b>固定帧逐位翻转必须改变 PEC；随机帧抽样；不把随机种子与时区当作变量。</li><li><b>把模糊测试固定为回归。</b>固定种子、记录接受/拒绝计数；任何未捕获异常都算失败；新发现的坏输入归档为用例。</li><li><b>用真实导出文件做样本。</b>至少保留一份来自目标器件与目标版本的真实 .fs / .gg.csv；脱敏后进入回归。</li><li><b>把硬件验证列成另一层。</b>逻辑分析仪抓字、NACK/超时、时钟拉伸、上电与复位状态；不与离线测试混在一个结论里。</li><li><b>接入 CI 但保持快速。</b>离线测试不依赖硬件与网络；失败保留种子、输入与回溯；每次改动输出测试数量。</li></ol><div class="callout tip"><div class="callout-title">给固件与测试工程师的一句话</div><p>好的协议测试不是“确认代码按我写的逻辑运行”，而是“用独立证据迫使代码符合规范，再让坏输入证明它不会失控”。</p></div><p>相关阅读：bqStudio 会话与文件导出见<a href="/gaugegas/07-toolchain/13-bqstudio-runbook.html">bqStudio 实验运行手册</a>；文件解析与差异审计见<a href="/gaugegas/07-toolchain/14-config-file-diff.html">配置与闪存镜像的离线审计</a>；主机驱动与客户复现见<a href="/gaugegas/07-toolchain/09-ae-lab.html">AE Lab</a>；多 Demo 回归框架见<a href="/gaugegas/07-toolchain/12-regression-harness.html">多语言 Demo 回归框架</a>。</p><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><p>本页的帧、CRC/PEC 数值、边界用例、模糊测试输入与统计结果均由本页脚本在 Python 3.12 下实际运行得到，属于构造示例（D 级）；它们不代表任何具体器件的完整命令表、时序或兼容性结论。不同器件是否启用 PEC、PEC 覆盖的字节、地址是 7 位还是 8 位写法、FlashStream 允许的注释与延时语义，都以对应 SBS / SMBus 规范、TI FlashStream 文档与器件 TRM 为准。模糊测试不能证明协议正确，也不能替代硬件在环；实际项目请结合抓包与器件规格复核。截至 2026-12 的公开资料如下。</p><ol><li>Smart Battery System Implementers Forum, <em>Smart Battery System Specifications 1.1</em>（SBS 智能电池数据规范；命令、字长、字节序与充电语义；版本以 SBS 现行规范为准）。（来源等级 A；行业规范）</li><li>System Management Bus (SMBus) Specification（SMBus 3.x；PEC 的 CRC-8 定义、覆盖字节与总线时序；版本以 SMBus 组织现行规范为准）。（来源等级 A；行业规范）</li><li>Texas Instruments, <em>bq2084-V140</em> 数据手册（PEC Calculation 小节：CRC-8 多项式 x⁸+x²+x+1，覆盖地址、命令与数据；含 RemainingCapacity 读字示例）。（来源等级 B；器件文档）</li><li>Texas Instruments, <em>FlashStream File Format</em> 与 SLUA541A <em>Updating the bq275xx Firmware at Production</em>（W / C / X 命令、每行最多 96 个数据字节与 FlashStream 结构）。（来源等级 B；厂商技术文档）</li><li>Python Software Foundation, <em>unittest — Unit testing framework</em>（TestCase、断言、TestResult 与执行器；版本以 Python 官方文档为准）。（来源等级 A；官方文档）</li><li>Hypothesis 文档（基于属性的测试与 shrink；供团队扩展属性测试时参考；版本以项目文档为准）。（来源等级 B；开源项目文档）</li><li>Zeller, A., Gopinath, R., Böhme, M., Fraser, G., Holler, C., <em>The Fuzzing Book</em>（模糊测试、变异与测试预言机的公开教材；具体章节以在线版为准）。（来源等级 C；公开教材）</li><li>本库 <a href="/gaugegas/07-toolchain/13-bqstudio-runbook.html">bqStudio 实验运行手册</a>、<a href="/gaugegas/07-toolchain/14-config-file-diff.html">配置与闪存镜像的离线审计</a>、<a href="/gaugegas/07-toolchain/09-ae-lab.html">AE Lab：I²C 驱动、校准与客户复现</a> 与 <a href="/gaugegas/07-toolchain/12-regression-harness.html">多语言 Demo 回归框架</a>（站内前置与延伸）。（来源等级 D）</li></ol>`,38)])])}const q=e(r,[["render",o]]);export{p as __pageData,q as default};
