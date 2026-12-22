# demos/layout —— 版图 / DRC / LVS / PEX 演示

本目录属于 GaugeGas 知识库 `07-toolchain/05-layout-lab.html`，演示版图工程师日常真正会写的东西：
**用 Python 解析 DRC 报告**（本机真跑）和 **用 SKILL / Calibre runset 驱动版图与验证**（本机无工具，只给源码与命令）。

## 文件清单

| 文件 | 用途 | 本机可跑 |
| --- | --- | --- |
| `parse_drc.py` | 解析 Calibre DRC 文本报告：按规则统计、汇总/明细交叉校验、坐标热点、层分布、单元分布，带退出码可直接做 CI 门禁 | ✅ 是（仅标准库） |
| `sample_drc.rpt` | 配对的示例报告：`gauge_top`、96 条违例、10 条规则、带 COORD/BBOX/LAYER 明细 | 输入文件 |
| `guardring.il` | Virtuoso SKILL 脚本：按模块 bbox 生成 P+（VSS）/ N+（VDD）双层 guard ring，打 contact 阵列与 label | ❌ 需 Virtuoso + PDK |
| `calibre_drc.runset` | Calibre nmDRC 的 SVRF runset：输入版图、输出摘要报告、PDK deck include、项目增量检查 | ❌ 需 Calibre + PDK |
| `calibre_lvs.runset` | Calibre nmLVS 的 SVRF runset：版图 vs CDL、电源地声明、比较选项、过滤 seal ring/dummy | ❌ 需 Calibre + PDK |
| `pex_note.md` | PEX（StarRC/Quantus/xRC）输入、命令模板、Spef 四个检查项、后仿注意点 | 文档 |

## 环境

- Python 3.9+（本机实测 Python 3.14.3），只用标准库：`argparse / re / pathlib / collections / math`。
- 不需要 Virtuoso、Calibre、StarRC；后三个文件在本机**没有执行**，页面中也不给出任何"运行结果"。

## 跑 `parse_drc.py`

在仓库根目录执行（脚本会自动输出相对路径，任何机器上结果一致）：

```bash
python demos/layout/parse_drc.py
```

可选参数：

```bash
python demos/layout/parse_drc.py --report demos/layout/sample_drc.rpt --grid 100 --top 5
```

### 真实输出摘要（本机 Python 3.14.3）

```
报告文件 : demos/layout/sample_drc.rpt
设计     : gauge_top   顶层单元: gauge_top
规则集   : S35BCD_DRC_v1.8.rule
明细条数 : 96

[1] 按规则统计（违例数降序）
    1  M1.SPACE.1              34  35.4%  ...
    2  M1.DENSITY.1            12  12.5%
    3  VIA1.ENCLOSURE.1        11  11.5%
    ...
       -- sum --               96 100.0%

[2] 汇总段 vs 明细段交叉校验     10 条规则 + TOTAL 全部 OK
[3] 违例热点（网格 100 um）      最密 bin 26 条（27.1%，gauge_top/afe/adc_core）
[5] 违例最集中的单元             adc_core 26 / metal_strap 18 / mcu_top 16 / pad_ring 15 / bias 11

[EXIT 0] 汇总与明细一致；可将本脚本作为 DRC 回归门禁（--report + 退出码）
```

完整 60 行输出贴在 `07-toolchain/05-layout-lab.html` 的 Demo 1 一节。

### 退出码约定

| 退出码 | 含义 | CI 行为 |
| --- | --- | --- |
| 0 | 解析成功，且「汇总段条数 == 明细段条数」 | 通过 |
| 2 | 汇总与明细不一致（报告被截断 / 被 `DRC MAXIMUM RESULTS` 限流） | 失败，必须重跑全量 |
| 1 | 报告文件不存在，或一条 `RESULT` 明细都解析不到 | 失败，先查路径与报告格式 |

脚本本身不判断「违例数是否为 0」：DRC 的放行标准就是 0 违例，任何非零都该红灯，所以脚本把
「汇总与明细是否一致」「各规则各有多少条」分开输出，由上层 CI 或回归 walker 决定放行策略。

## `sample_drc.rpt` 的字段约定

报告是简化文本 profile，模仿 Calibre `DRC SUMMARY REPORT ... ASCII` 的结构，便于离线演示与回归：

```
 DESIGN        : gauge_top
 RULE DECK     : S35BCD_DRC_v1.8.rule
 ...
 RULECHECK RESULTS
 RULECHECK  M1.SPACE.1            TOTAL Result Count =  34
 ...
 TOTAL RESULT COUNT = 96
 DETAILED RESULTS
 RESULT 001
   RULE  : M1.SPACE.1
   CELL  : gauge_top/afe/adc_core
   COORD : 1280.823 1920.482
   BBOX  : ...
   LAYER : M1
```

解析器把四条正则（`RULECHECK` / `TOTAL RESULT COUNT` / `RESULT nnn` / `KEY : VALUE`）集中在
文件开头，换 Calibre 版本或 foundry 模板时只改正则，不动统计逻辑。

## `guardring.il` 说明

- 入口：`ggGuardRingAll()`（批量，读 `ggBlocks` 列表）或 `ggGuardRingSel()`（对 GUI 选中实例试跑）。
- 参数集中在文件顶部（环宽 1.0 um、P/N 环间距 0.6 um、M1 enclosure 0.1 um 等，**典型值，以 PDK 为准**）。
- 脚本只做"按 bbox 画环 + 打 tie + 加 label"，不识别器件；真实项目里 bbox 由布局工程师给定，
  layer/via 名称必须按 PDK 映射表替换。
- 未执行：本机没有 Virtuoso 与 PDK，页面只做逐行讲解。

## `calibre_*.runset` 说明

- 两份 runset 都是 SVRF 模板，路径按你机器上的 PDK 改 `INCLUDE` 一行即可。
- `calibre_drc.runset` 的输出文件名与 `sample_drc.rpt` 的结构对应，所以解析脚本可以无缝对接真实报告
  （真实报告的字段顺序可能不同，改正则即可）。
- `calibre_lvs.runset` 里显式声明了电源/地网络名与过滤器；LVS 结果库同时是 PEX 的输入，所以
  "LVS 过了"之后不要复用旧结果库。

## 复用建议

1. 把 `parse_drc.py` 挂进 nightly：`python parse_drc.py --report nightly.drc.summary || exit 1`。
2. 每次 PDK 升级后，先用同一份历史报告回归解析器（正则可能随格式变），再跑真版图。
3. 想把「按规则数」变成「按模块责任到人」，改 `[5]` 段的聚合键即可（当前是 `CELL` 层次路径）。
