# demos/dv —— 验证 Lab：SV / UVM / SVA / 回归

对应知识库页面：[07-toolchain/04-dv-lab.html](../../07-toolchain/04-dv-lab.html)。

本目录演示电量计芯片（对标 bq27Z561 / bq40Z50 级别）**数字验证**的最小闭环：
testplan → testbench → UVM sequence → 功能覆盖率 → 回归门禁。

## 能不能在本机跑

| 能力 | 本机（Windows + MSYS2，Python 3.14.3） | 说明 |
|---|---|---|
| `regression.py` 纯 Python 回归 | 能跑（已实测） | 只用标准库，模拟记分板、功能覆盖率合并与回归门禁 |
| `Makefile` 的 regress / list / clean | 能跑（已实测） | 调的是 `regression.py` |
| `tb_top.sv` / `sva_gauge.sv` / `uvm_env.sv` 编译仿真 | **不能** | 需要 VCS 或 Xcelium + UVM 1.2，本机未安装 |
| `make sim` / `make cov` / `make lint` | **不能** | 命令模板给内网 EDA 机器用；本机执行会报找不到命令，这是预期 |

> 本仓库**没有**任何仿真输出。`tb_top.sv`、`uvm_env.sv`、`sva_gauge.sv` 是在本机写的
> 源码，未编译、未仿真，语法按 SystemVerilog-2012 + UVM 1.2 编写。谁提供仿真日志，
> 谁负责贴数字；不要为了让页面“看起来完整”而编造断言通过率或覆盖率。

## 文件一览

| 文件 | 作用 | 行数 |
|---|---|---|
| `testlist.csv` | testplan 的可执行形式：18 条用例（15 条 v1 + 3 条收口补丁），含优先级、stage、seed、预算、覆盖率目标 | 19 |
| `regression.py` | 读 testlist → 生成回归列表 → 模拟逐轮 pass/fail → 合并功能覆盖率 → 门禁判定；固定种子可复现 | 465 |
| `tb_top.sv` | UVM 顶层 + `gauge_model` 库仑积分/SOC 行为模型 + 接口驱动 + 看门狗 | 271 |
| `sva_gauge.sv` | bind 到 RTL 的断言集（ACK/读数据/脉冲/W1C/ALERT 极性）+ `sva_meas` 计量断言（SOC 单调、回绕重建、增量一致、溢出粘滞） | 301 |
| `uvm_env.sv` | `gauge_if` 接口、sequence_item、driver/monitor/scoreboard/coverage、sequence 与 test | 501 |
| `Makefile` | 回归 / 仿真 / 覆盖率 / lint / clean 入口 | 133 |
| `README.md` | 本文件 | — |

## 本机实测命令与结果

Python 版本：3.14.3（`python --version`）。以下输出为真实运行结果，可直接复现。

### 1）全量回归（默认）

```bash
cd demos/dv
python regression.py
```

结果摘要（`exit=1`）：

- 18 条用例 × 3 轮，单轮 224 s（按 category 的 ms/iteration 折算），总预算内。
- 覆盖率：40 个 bin，第 1 轮 39/40 = 97.5%，第 2 轮补最后 1 个 = 100.0%，第 3 轮新增 0。
- 失败 3 条（分散在不同轮）：`t_random_stress` 记分板 MISMATCH、`t_soc_charge_boundary`
  SOC 回退 1 LSB、`t_i2c_timeout_busy` SMBus 超时后 bus_busy 52 ms 才释放。
- 门禁 `[BLOCK]`：覆盖率已满，但「无未豁免失败」这一项 FAIL。

### 2）只跑 v1 testplan（演示覆盖率平台期）

```bash
python regression.py --stage base
```

结果摘要（`exit=1`）：15 条用例，覆盖率 33/40 = 82.5% → 85.0% 后不再增长；
`cg_irqpol` 50%、`cg_power` 25%、`cg_cross` 50%；6 个「testplan 空洞」全部是
v1 阶段没设计用例的 bin（如 `cg_power.mode_ship`、`cg_cross.soc_low_wake`）。
报告明确提示：**加轮次无效，必须补定向用例**。

### 3）带 waive 的门禁放行（演示 release 签署流程）

```bash
python regression.py \
  --waive t_random_stress:GG-2401 \
  --waive t_soc_charge_boundary:GG-2402 \
  --waive t_i2c_timeout_busy:GG-2403
```

结果摘要（`exit=0`）：覆盖率 100%，5 项门禁全 PASS，另打印
「条件通过：存在 waive，release 前必须关闭并重跑」以及 3 条 waive 记录；
失败明细仍然照实列出，只是不计入门禁。

### 4）其它

```bash
python regression.py --list              # 只打印回归列表（18 行）
python regression.py --rounds 1          # 单轮
python regression.py --seed 20260501     # 固定种子（默认值，输出可复现）
make regress / make regress-base / make regress-waive
```

两次运行的输出逐字节一致（实测 md5 均为 `697e341e92c2b6d89940cf79a8368be5`），
这是回归可复现的最低要求：**同一个种子必须跑出同一份报告**。

## 有 EDA 的机器上怎么接

```bash
export UVM_HOME=/opt/uvm-1.2
make sim SIM=xrun TEST=gauge_smoke_test SEED=20260501
make sim SIM=vcs  TEST=gauge_stress_test
make cov SIM=xrun       # imc 合并 cov_work
make cov SIM=vcs        # urg 合并 simv.vdb
```

编译顺序为 `uvm_env.sv`（接口/类）→ `sva_gauge.sv`（断言 + bind）→ `tb_top.sv`
（顶层 + 模型 + DUT 例化）→ `../digital/gauge_regs.v`。`bind gauge_regs sva_gauge`
不需要改 RTL；如果手上的工具对 bind 目标顺序敏感，把 RTL 文件放到编译列表更靠前即可。

跑通之后再看这些数字：断言总数与失败数、covergroup `cg_bus` 的覆盖率、
每条 sequence 的 transaction 数、仿真墙钟时间。**这些数字只能来自真实仿真**，
本目录不预置任何此类数字。

## 设计要点（为什么这样写）

1. **断言绑在 RTL 内部信号上，不改 RTL。** `sva_gauge` 通过 `bind` 观察
   `r_control`、`r_alert_status`、`r_alert_mask`，设计文件一行没动。
2. **ALERT 极性单独断言。** `alert_n === ~(r_control[4] && |(r_alert_status[3:0] & ~r_alert_mask[3:0]))`
   把「低有效写反」「屏蔽位用或代替与」两类经典 bug 一次覆盖。
3. **库仑回绕用「重建一致性」抓，而不是看波形。** `cc_raw == cc_total[15:0]` 且
   `cc_ext == cc_total[31:16]`，回绕少加一个进位立刻违反。
4. **覆盖率门禁与功能正确性分开。** 覆盖率 100% 但仍有 3 条失败时，门禁必须 BLOCK；
   waive 只能改变「能不能放行」，不能改变「有没有失败」。
5. **时间压缩写进注释。** 模型 16 个时钟一个 tick（代表真实 1 s 计量周期），
   断言只检查相邻 tick 的相对关系，不检查绝对物理时间。

## 已知限制

- 行为模型是**演示级**：库仑积分 LSB = 1 mA·s、SOC 用整数除法、电压是 OCV 多项式，
  不对应任何真实 datasheet 精度；真实芯片请以 datasheet 与 PDK 为准。
- `uvm_env.sv` 的 scoreboard 是影子寄存器模型，覆盖 CONTROL/STATUS/阈值/只读地址，
  但没有建模 I2C 时序细节（SMBus 超时、clock stretching 的精确拍数）。
- `testlist.csv` 的 `iterations`/`timeout_s` 是演示参数，stub 模型不按真实仿真时间执行。
- 本机无 Verdi，波形查看命令（`verdi -ssf tb_top.fsdb`）只在有 EDA 的机器上用。
