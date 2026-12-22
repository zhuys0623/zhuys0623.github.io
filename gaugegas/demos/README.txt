# demos —— 岗位 Demo 实验室

本目录是 `07-toolchain/` 各 Lab 页面的配套代码与数据。目标不是「演示代码」，而是让一个 AE 或新入职工程师能在本机跑通一条**可验证的最小闭环**，再由页面里的「从 demo 到量产脚本」一节把它扩展到真实项目。

每个子目录都有 `README.md`，说明该岗位 demo 的目标、输入输出、运行命令与真实输出。本文件只做总索引与环境约定。

---

## 环境（本机实测）

| 项 | 状态 | 说明 |
| --- | --- | --- |
| Python | 3.14.3 | 只用标准库 + numpy / pandas；**不用 matplotlib**（未安装） |
| numpy / pandas | 2.4.1 / 2.3.3 | 数据分析类 demo |
| gcc | 15.2.0（MSYS2 UCRT64） | `demos/fw`、`demos/algo` 的 C demo |
| iverilog / verilator / ngspice | 未安装 | RTL、SPICE、Verilog-A 只给源码与命令模板 |
| VCS / Xcelium / DC / PT / Calibre / Tessent / Virtuoso | 未安装 | 对应脚本为真实工程模板，须在 EDA 环境运行 |
| PyVISA / 真实仪器 / I²C 适配器 | 未安装 | 台架与 AE demo 用 mock backend |
| Chrome headless | 可用 | 站点截图验收 |

> 页面中写「实际输出」的，都是在本机按标注命令跑出的真实 stdout；EDA 工具脚本只声称「命令模板」，不用假输出冒充运行结果。

---

## 目录总览

| 目录 | 对应 Lab 页 | 文件 | 本机可跑的入口 |
| --- | --- | --- | --- |
| `analog/` | [02-analog-lab.html](../07-toolchain/02-analog-lab.html) | `ota_ac.sp`、`sample_ac.csv`、`ac_parse.py`、`pvt_mc.py`、`bandgap.va`、`README.md` | `python demos/analog/ac_parse.py`；`python demos/analog/pvt_mc.py` |
| `digital/` | [03-digital-lab.html](../07-toolchain/03-digital-lab.html) | `gauge_regs.v`、`i2c_slave.v`、`tb_i2c_regfile.sv`、`gauge.sdc`、`synth.tcl`、`regmap.csv`、`regmap_gen.py`、`out/`、`README.md` | `python demos/digital/regmap_gen.py` |
| `dv/` | [04-dv-lab.html](../07-toolchain/04-dv-lab.html) | `tb_top.sv`、`sva_gauge.sv`、`uvm_env.sv`、`testlist.csv`、`regression.py`、`Makefile`、`README.md` | `python demos/dv/regression.py --list`；`python demos/dv/regression.py --rounds 3` |
| `layout/` | [05-layout-lab.html](../07-toolchain/05-layout-lab.html) | `guardring.il`、`calibre_drc.runset`、`calibre_lvs.runset`、`sample_drc.rpt`、`parse_drc.py`、`pex_note.md`、`README.md` | `python demos/layout/parse_drc.py` |
| `dft/` | [06-dft-lab.html](../07-toolchain/06-dft-lab.html) | `scan_insert.tcl`、`atpg.tcl`、`sample_faults.csv`、`fault_coverage.py`、`mbist.tcl`、`README.md` | `python demos/dft/fault_coverage.py` |
| `ate/` | [07-ate-lab.html](../07-toolchain/07-ate-lab.html) | `testplan.json`、`limits.json`、`cp_results.csv`、`gen_cp_data.py`、`analyze_cp.py`、`gg_gf1_cp_skeleton.cpp`、`gg_gf1_cp.flow`、`README.md` | `python demos/ate/gen_cp_data.py`；`python demos/ate/analyze_cp.py` |
| `bench/` | [08-bench-lab.html](../07-toolchain/08-bench-lab.html) | `visa_mock.py`、`bench_sweep.py`、`uncertainty.py`、`pyvisa_template.py`、`README.md` | `python demos/bench/bench_sweep.py`；`python demos/bench/uncertainty.py` |
| `ae/` | [09-ae-lab.html](../07-toolchain/09-ae-lab.html) | `gauge_sim.py`、`gauge_driver.py`、`ae_demo.py`、`soc_log.csv`、`README.md` | `cd demos/ae && python ae_demo.py` |
| `fw/` | [10-fw-lab.html](../07-toolchain/10-fw-lab.html) | `gauge_fw.c/.h`、`nvm.c/.h`、`test_fw.c`、`Makefile`、`README.md` | `cd demos/fw && make && ./test_fw` |
| `algo/` | [11-algo-lab.html](../07-toolchain/11-algo-lab.html) | `it_sim.py`、`fixed_point.c`、`Makefile`、`README.md` | `python demos/algo/it_sim.py --seed 1`；`cd demos/algo && make && ./fixed_point` |

---

## 三条推荐跑法

### 1. 只看「算法怎么算的」

```bash
python demos/algo/it_sim.py --seed 1     # 库仑 + OCV 锚定 + Ra/Qmax 学习：SOC RMSE 2.21% → 0.60%
cd demos/algo && make && ./fixed_point   # Q15 定点 vs float：余数反馈把 30 min 积分误差从 3.2% 压到 0.0004%
```

对应阅读：[Impedance Track](../05-application/02-impedance-track.html)、[SOC 进阶](../05-application/06-advanced-soc.html)、[计量验证](../04-validation/03-gauge-validation.html)。

### 2. 看「测试与量产数据怎么分析」

```bash
python demos/ate/gen_cp_data.py    # 生成 2 wafer / 354 die 的 CP 数据（固定种子）
python demos/ate/analyze_cp.py     # 良率、bin Pareto、Cpk、site 偏移、边缘 die 对比、ASCII wafer map
python demos/layout/parse_drc.py   # 96 条 DRC 违例按规则/热点统计，可当 DRC 回归门禁
```

对应阅读：[CP 晶圆测试](../03-test/02-cp.html)、[良率与数据分析](../03-test/07-yield-data.html)、[版图 Lab](../07-toolchain/05-layout-lab.html)。

### 3. 验证「固件与验证环境怎么把寄存器做对」

```bash
cd demos/fw && make && ./test_fw          # 87 项检查全过：寄存器层 + NVM + 断言
python demos/dv/regression.py --rounds 3  # 18 条用例 / 40 个 coverpoint bin / 3 轮回归门禁
```

对应阅读：[固件与工具](../05-application/09-firmware-tools.html)、[寄存器速查](../06-reference/03-registers.html)、[验证 Lab](../07-toolchain/04-dv-lab.html)。

---

## 约定

- **不伪造输出**：页面里的「实际输出」必须是真跑过的；本目录脚本在干净环境下按各 README 可复现。
- **固定随机种子**：带随机数的 demo 一律固定 seed（`random.Random(...)` / `np.random.default_rng(...)`），保证评审批次可比。
- **数据是合成数据**：`sample_*.csv`、`cp_results.csv`、`soc_log.csv` 等均按物理规律合成，不含客户或产线真实数据。
- **脚本只读**：运行 demo 不写回仓库其他目录；产物写当前目录或系统临时目录。C demo 先 `make` 再运行，产物可随时删除重编。
