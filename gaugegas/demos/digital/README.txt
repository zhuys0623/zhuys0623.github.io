# demos/digital —— 数字前端最小工程

本目录是 `07-toolchain/03-digital-lab.html` 配套的可运行样例：一张寄存器映射表，
一路生成 Verilog 译码与 C 头文件；再往上补 I²C 从机 RTL、寄存器文件 RTL、自检 testbench、
时序约束与综合脚本，构成「RTL → 约束 → 综合 → 网表」的最小闭环。

目标很具体：**让“改寄存器表”这件事不再靠手抄**。映射表是唯一事实源，
RTL 译码、驱动头文件、文档表格都从它派生；表变了而代码没跟上，CI 直接失败。

## 文件清单

| 文件 | 类型 | 作用 | 本机可跑 |
| --- | --- | --- | --- |
| `regmap.csv` | 映射表 | 22 个寄存器 / 44 个字段：地址、位宽、访问类型、复位值、位域、说明 | — |
| `regmap_gen.py` | Python 生成器 | 校验 `regmap.csv`，生成 `out/gauge_regs_dec.v` 与 `out/gauge_regmap.h` | **是**（Python 3.14.3） |
| `out/gauge_regs_dec.v` | 生成物 | 写译码 + 读回多路的 Verilog 骨架（170 行） | 由生成器产出 |
| `out/gauge_regmap.h` | 生成物 | 驱动用地址、字段掩码、RMW 宏与描述表（310 行） | 由生成器产出 |
| `i2c_slave.v` | RTL | SMBus/I²C 从机（7 位地址 0x0B），字节流 → 16 位字访问 | 需仿真器 |
| `gauge_regs.v` | RTL | 寄存器文件：RW/W1C/WO 语义、保护比较、ALERT、命令脉冲 | 需仿真器 |
| `gauge_digital_top.v` | RTL | 数字顶层：I²C 引脚映射、SDA 三态、协议层与寄存器层例化（综合入口） | 需 DC/仿真器 |
| `tb_i2c_regfile.sv` | Testbench | 位敲 I²C 主机的自检 TB：读、写、连续读、W1C、ALERT，自带参考模型与覆盖组 | 需仿真器 |
| `gauge.sdc` | 约束 | 16 MHz 主时钟、AFE/IO 延迟、I²C 伪路径、多周期与设计规则约束 | 需 DC/PT |
| `synth.tcl` | 脚本 | Design Compiler 综合模板：读 RTL/SDC、compile_ultra、出网表与报告 | 需 DC |

## 运行环境

- 已验证：Python 3.14.3（仅标准库）+ Git Bash，命令在**仓库根目录**执行。
- 未安装：Icarus Verilog、Verilator、VCS、Xcelium、Design Compiler、PrimeTime、SpyGlass。
  因此本目录的 RTL/TB/SDC/Tcl **没有在本机执行**，只做了代码结构与语法评审；
  页面里也明确标注了这一点，不伪造任何仿真或综合输出。

## 命令与真实输出

```bash
# 1) 完整流程：校验映射表 + 生成 RTL 译码与 C 头文件
python demos/digital/regmap_gen.py

# 2) 只校验（CI 门禁用，失败时退出码 2）
python demos/digital/regmap_gen.py --check

# 3) 换一张表 / 换输出目录（参数外置，量产脚本的基本要求）
python demos/digital/regmap_gen.py --csv path/to/regmap.csv --outdir out
```

`python demos/digital/regmap_gen.py` 的实际输出（本机 Python 3.14.3，退出码 0）：

```text
[regmap_gen] 读取 demos/digital/regmap.csv：44 行字段定义，22 个唯一地址
[regmap_gen] 校验通过：位域无重叠、复位值落在字段内、地址按位宽对齐
[regmap_gen] 访问类型（寄存器/字段）：rw=7/15 ro=12/16 wo=1/3 w1c=2/10
[regmap_gen] 位宽分布：8-bit=1 16-bit=21
[regmap_gen] 地址范围：0x00 ~ 0x2A
[regmap_gen] 写出 demos/digital/out/gauge_regs_dec.v（170 行，8.0 KB）
[regmap_gen] 写出 demos/digital/out/gauge_regmap.h（310 行，18.0 KB）
[regmap_gen] 完成：22 个寄存器 / 44 个字段，2 个文件已同步，可直接进入 RTL 与驱动工程
```

`--check` 模式只做校验，输出到「地址范围」为止，最后一行是
`[regmap_gen] --check 模式：只校验，未写文件`。

生成器输出是**幂等**的（不写时间戳），两次运行的文件逐字节相同，可以直接进 git 做 diff 评审。

## 在真实 EDA 环境里的命令模板

本机没装这些工具，下面是工程里实际会用的命令；参数与库路径按项目替换。

```bash
# 以下命令都在 demos/digital 目录下执行（RTL 用本地相对路径）
cd demos/digital
mkdir -p log

# 仿真（VCS）
vcs -full64 -sverilog -timescale=1ns/1ps tb_i2c_regfile.sv i2c_slave.v gauge_regs.v -o simv
./simv | tee log/sim.log

# 仿真（Xcelium）
xrun -64bit -sv tb_i2c_regfile.sv i2c_slave.v gauge_regs.v

# 综合（Design Compiler；脚本默认 RTL_DIR=../digital，即本目录的上一级再进 digital）
dc_shell -64bit -f synth.tcl | tee log/synth.log

# 静态时序分析（PrimeTime）：sta.tcl 属工程模板，本 demo 未附；
# 真实工程里用 PT 读 synth 网表 + gauge.sdc 复算，不能只信综合阶段报的数
pt_shell -f sta.tcl | tee log/sta.log
```

> 注意：`synth.tcl` 的默认 `OUT_DIR` 是 `./out`，会在同一个 `out/` 里再写入
> `gauge_digital_top_syn.v`、`.sdc`、`.sdf`、`.spef` 等综合产物，与生成器的两个文件不重名；
> 若 CI 里同时跑生成器与综合，先跑生成器再跑综合，保证读到的译码骨架是最新的。

## 生成物怎么用

- `out/gauge_regs_dec.v`：给顶层集成用——只读字段由端口驱动，可写字段在模块内实现；
  W1C 的“置位”路径留在手写 RTL（`gauge_regs.v`）里，生成器只生成“写 1 清零”。
- `out/gauge_regmap.h`：给固件/驱动用——地址宏、`*_SHIFT`/`*_MASK`、`*_PREP()` 读改写宏，
  以及寄存器描述表（枚举、日志、上位机自检都用得上）。
- 两个生成物头部都写了「请勿手工编辑」，并且路径与命令写在注释里，方便追责与复现。

## 从 demo 到量产脚本

demo 能跑通只说明结构对；量产要求「换人、换机器、换一天跑，结论一样」。差的是四件事：

1. **目录分层**：`rtl/`、`tb/`、`constraints/`、`scripts/`、`generated/`、`results/`、`reports/` 分开，
   生成物与手写源分开放，`results/` 只增不改，报告永远能从结果重新生成。
2. **参数外置**：库路径、corner、时钟频率、覆盖率阈值全部走环境变量或配置文件
   （`synth.tcl` 里的 `RTL_DIR/OUT_DIR/LIB_DB` 就是最小示范），脚本里不写死绝对路径。
3. **版本记录**：每份报告记录 RTL/脚本的 git commit、工艺库路径与校验和、工具版本、生成器版本；
   生成物入库，CI 校验「重跑后 diff 为空」，手改生成物会立刻被抓出来。
4. **CI 与判据**：`regmap_gen.py --check → lint → 仿真 → 综合 → STA` 串成流水线，非 0 退出即阻断合并；
   WNS/TNS、面积上限、覆盖率下限、waiver 数量集中配置，review 看阈值有没有被偷偷放宽。

## 目录约定

```text
demos/digital/
├── README.md
├── regmap.csv            # 唯一事实源
├── regmap_gen.py         # 生成器（CI 里跑 --check）
├── out/                  # 生成物（入库，评审时看 diff）
│   ├── gauge_regs_dec.v
│   └── gauge_regmap.h
├── i2c_slave.v
├── gauge_regs.v
├── gauge_digital_top.v   # 数字顶层（综合入口）
├── tb_i2c_regfile.sv
├── gauge.sdc
└── synth.tcl
```

量产工程里 `out/` 的生成物同样入库：评审要看「表变了，生成的 RTL diff 是否就是预期的那几行」；
只把生成器放进 CI 而不入库，评审时反而看不到变更影响面。
