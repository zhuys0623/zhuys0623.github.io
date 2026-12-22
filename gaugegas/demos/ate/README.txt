# demos/ate —— CP 数据分析与测试计划示例

这个目录演示**测试工程师（TE）在 CP（晶圆测试）之后做什么**：把 ATE 导出的
逐 die 数据变成良率、bin Pareto、Cpk 与 wafer map，并用一张可 diff 的测试计划
把「测什么、什么条件、判据多少、失败落哪个 bin」固定下来。

> 数据说明：`cp_results.csv` 是**合成示例数据**，由 `gen_cp_data.py` 用固定随机种子
> 生成（2 张 wafer / 354 颗 die）。它保留了真实 CP 数据的三个特征：边缘 die 参数变差、
> site 间系统偏差、少量探针接触失败。数字不代表任何真实产品指标。

## 文件清单

| 文件 | 作用 |
| --- | --- |
| `analyze_cp.py` | **主 demo**：读 CSV + 限值，打印良率、bin Pareto、Cpk、site 偏移、中心/边缘对比与 ASCII wafer map |
| `gen_cp_data.py` | 生成合成 CP 数据的脚本（固定 seed，可改 `--seed` / `--wafers`） |
| `cp_results.csv` | 合成 CP 数据：354 行 × 14 列（含 die 坐标、site、bin 与 6 个测量值） |
| `limits.json` | 规格限（spec）、测试限（test）、bin 定义、Cpk 与 yield 门限 |
| `testplan.json` | CP / FT 测试计划：平台、site 数、逐项测试条件、时间预算、成本模型、相关性判据 |
| `gg_gf1_cp_skeleton.cpp` | CP 程序骨架（C++ / SmarTest 风格，不可独立编译，用于讲分层） |
| `gg_gf1_cp.flow` | 流程文本示例：一行一个测试项，可 diff、可评审 |

## 运行环境

- Python 3.14（3.10+ 应均可）
- `pandas`（数据读取与分组；numpy 随 pandas 安装）

```bash
python -c "import pandas, numpy; print(pandas.__version__, numpy.__version__)"
```

## 命令与预期输出

仓库根目录执行：

```bash
python demos/ate/gen_cp_data.py          # 可选：重新生成数据（会覆盖 cp_results.csv）
python demos/ate/analyze_cp.py           # 主 demo
python demos/ate/analyze_cp.py --wafer W25A-02    # 只看一张 wafer
python demos/ate/analyze_cp.py --strict  # yield 低于门限时返回 1，可接 CI
```

预期输出分 7 段：良率总览 → bin Pareto → Cpk → site 偏移 → 中心/边缘 → ASCII wafer map
（每张 wafer 一张）→ 自动判读。示例（真实运行结果）：

```
  良品 317 / 总测 354    CP yield =  89.55%   （门限 88.0%）
  bin  name        count    share  cum fail  说明
    3  GAIN           12    3.39%     54.1%  电流通道增益误差超限
```

wafer map 用 `.` 表示 PASS，数字表示失败 bin（2=失调、3=增益、5=休眠电流、8=接触、
9=扫描链），行是 y、列是 x，能直接看出**边缘 ring** 与**局部缺陷簇**。

## 怎么换成真实数据

1. ATE（V93000 / J750 / STS）跑完 CP 后导出 STDF；用 STDF→CSV 转换脚本
   （或测试机自带的 datalog 导出）得到同名列：`wafer, die_id, x, y, site, bin`，
   再把每个测试项的测量值列改名成 `limits.json` 里 `param` 指定的列名。
2. 用真实产品的 `spec` / `test` 限值替换 `limits.json` 的 `tests`，bin 编号与产线一致。
3. 把 `analyze_cp.py` 的常量改为配置项：`CPK_OK`、`CPK_MARGINAL` 或直接读
   `limits.json` 的 `yield_gate`（已读 yield 门限，Cpk 门限可照同样方式扩展）。
4. 需要多 lot 趋势时，把 `--csv` 指向拼接后的 CSV，并在 `yield_block` 里按
   `lot` 列分组即可（真实数据建议直接换 pandas 的 `pivot_table`）。

## 注意

- 这里的 `bin` 是**硬 bin**（决定出货与报废）；软 bin 只做统计分类，不要混用。
- Cpk 必须用**测试限值**还是**规格限值**取决于问题：判断「客户承诺是否守得住」用 spec，
  判断「这版限值是否会误杀」用 test。脚本默认对 test 限值算，可自行切换。
- 没有真实仪器与 STDF 时不要伪造 ATE 输出；本目录所有终端输出都由 `analyze_cp.py` 真实产生。
