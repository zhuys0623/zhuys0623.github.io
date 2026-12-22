# demos/dft —— 可测性设计（DFT）演示

本目录属于 GaugeGas 知识库 `07-toolchain/06-dft-lab.html`，演示 DFT 工程师真正会写的东西：
**用 Python 分析 ATPG 故障列表算覆盖率**（本机真跑）和 **Tessent / TetraMAX 的扫描插入、ATPG、MBIST 脚本**（本机无 license，只给源码与命令模板）。

## 文件清单

| 文件 | 用途 | 本机可跑 |
| --- | --- | --- |
| `fault_coverage.py` | 读故障列表 CSV，算 stuck-at 覆盖率、未覆盖模块分布、结构性风险、覆盖率-成本曲线 | ✅ 是（仅标准库） |
| `sample_faults.csv` | 1024 条故障的 flat fault list（固定种子 20261102 生成），含 DT/UD/AU/BLOCKED/TIED 五类 | 输入文件 |
| `scan_insert.tcl` | Tessent 风格扫描插入：声明测试信号、扫描配置、`analyze_scan`、`insert_test_logic`、导出 SPF/STIL | ❌ 需 Tessent license |
| `atpg.tcl` | TetraMAX 风格 ATPG：build model、DRC、加故障、`run_atpg`、导出 STIL/故障报告 | ❌ 需 TetraMAX license |
| `mbist.tcl` | Tessent MemoryBIST：指定存储器实例与 March 算法、插控制器、导出网表与 STIL | ❌ 需 MBIST license |

## 环境

- Python 3.9+（本机实测 3.14.3），只用标准库：`argparse / csv / pathlib / collections`。
- 不需要 Tessent、TetraMAX、Modus。

## 跑 `fault_coverage.py`

在仓库根目录执行：

```bash
python demos/dft/fault_coverage.py
python demos/dft/fault_coverage.py --csv demos/dft/sample_faults.csv --target 97 --top 10
```

### 真实输出摘要（本机 Python 3.14.3）

```
总故障数 : 1024
  DT 检出 962（93.95%）  UD 未检出 40  AU 16  BLOCKED 4  TIED 2
有效分母 : 1002  测试覆盖率 96.01% [PASS] 目标 95.00%
原始检出率: 93.95%

[2] SA0 覆盖率 96.06% / SA1 95.96%（两侧对称）
[3] 洼地：otp_ctrl 84.09%（14 条 UD）、pmu_ctrl 88.37%、cc_acc 93.53%、smbus_if 93.64%
[4] 结构性风险：7 个 instance+pin 的 SA0/SA1 均未检出，修完可到 97.41%
[5] 达到 95% 需要 3411 个 pattern；天花板 96.01%（40 条 UD 决定，再加 pattern 也涨不动）

[EXIT 0] 测试覆盖率 96.01% 达到目标 95.00%
```

完整输出贴在 `07-toolchain/06-dft-lab.html` 的 Demo 1 一节。

### 退出码约定

| 退出码 | 含义 | CI 行为 |
| --- | --- | --- |
| 0 | 测试覆盖率 >= `--target` | 通过 |
| 2 | 覆盖率低于目标 | 失败，先修结构性风险再加 pattern |
| 1 | CSV 不存在、缺列、或 class 与 detected 不一致 | 失败，先修数据 |

## `sample_faults.csv` 的列

```
fault_id,net,instance,pin,fault_type,class,detected,detect_pattern,block
```

- `fault_type`：`SA0` / `SA1`。
- `class`：`DT`（检出）/ `UD`（未检出）/ `AU`（ATPG 不可测）/ `BLOCKED`（被阻断）/ `TIED`（固定）。
- `detected`：1/0，与 `class` 冗余，用于交叉校验（脚本发现不一致直接退出 1）。
- `detect_pattern`：首次检出该故障的 pattern 序号（UD 为 0），用于覆盖率-成本曲线。
- `block`：层次模块名，用于按模块聚合。

数据是**确定性生成的示例**（种子 20261102），不是某颗真实芯片的量产数据；意图是让脚本的
每一段输出都能被解释、被核对，而不是"看起来像真数据"。

## 三个 Tcl 的关系

```
RTL ──scan_insert.tcl──> 扫描网表 + .spf/.stil ──atpg.tcl──> ATPG pattern + 故障报告
                                    │
                                    └── 覆盖率不够？回到 scan_insert 调 chain_count / 补 test point
存储器 ──mbist.tcl──> 含 MBIST 控制器的网表 + STIL（与扫描链并行交付 ATE）
```

- 三个脚本里的路径、库名、实例名都是示例，换项目必须改。
- 命令名按 Tessent 2015+ / TetraMAX 2016+ 的写法；不同版本个别命令有差异，跑之前先 `-help` 确认。
- **本机没有 license，三个 Tcl 都没有执行**，页面里不给任何运行结果；只说明"应该看什么报告"。

## 复用建议

1. `fault_coverage.py` 的输入是"工具报告转 CSV"，转换步骤在 `atpg.tcl` 末尾注释里；不同工具导出格式不同，转换脚本自己维护。
2. 覆盖率口径（分母剔除 AU/BLOCKED/TIED）必须与客户/ATE 团队书面确认，不同团队算出来的数字能差 2~3 个点。
3. 把 `--target` 写进 nightly：`python fault_coverage.py --target 95 || exit 1`，覆盖率跌了当天就发现。
