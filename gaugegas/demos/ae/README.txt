# demos/ae —— AE 应用 Lab 配套 demo

这是 07-toolchain/09-ae-lab.html 的配套代码，一条「无硬件也能跑通、有硬件可直接换后端」
的最小 AE 链路：**扫描 → 识别 → 读结果寄存器 → 解码状态位 → 解析 Ra 表 → 校准 → 记录 SOC → 复核**。

全部代码只用标准库，Python 3.10 及以上可跑；默认真实 I²C 后端需要 `smbus2` 和适配器，
但本仓库不带硬件，所以默认走 mock 后端。

## 文件

| 文件 | 作用 | 真实 I²C 下是否使用 |
| --- | --- | --- |
| `gauge_sim.py` | GG-1S 电量计行为模型，同时是一个 `smbus2.SMBus` 兼容的假总线 | 否（被真实 `SMBus` 替换） |
| `gauge_driver.py` | 驱动封装：寄存器读写、MAC 间接寻址、unseal/校准、SOC/Ra 解析、两种后端 | 是 |
| `ae_demo.py` | 演示主程序：8 个小节，写 `soc_log.csv`，给出 PASS/FAIL 结论 | 是（`--backend i2c`） |
| `soc_log.csv` | `ae_demo.py` 生成的 24 点 SOC 日志（已随仓库提交一份） | 是 |

三层关系是固定的：**演示脚本只调用驱动，驱动只依赖「总线对象」的四个方法**
（`read_word_data` / `write_word_data` / `read_block_data` / `write_block_data`），
所以 mock 与真实适配器可以互换，演示脚本一行不改。

## 运行

在仓库根目录执行：

```bash
python demos/ae/ae_demo.py
```

真实输出（本机 Python 3.14.3，mock 后端）：

```text
====================================================================
 GaugeGas AE Lab Demo | backend=mock | 无硬件模式
====================================================================

[1] I2C 地址扫描
    0x08  NACK
    0x09  NACK
    0x0A  NACK
    0x0B  ACK
    0x0C  NACK
...
[2] 器件识别与错误路径
    DEVICE_TYPE           0x5610  GG-1S 单串电量计
    FW_VERSION            0x0104  (v1.04)
    HW_VERSION            0x0021
    CHEMISTRY             0x1202  Li-ion NMC
    未知子命令 0x00FF     MAC 结果码 0x0001 UNKNOWN_SUBCMD（预期 0x0001）
...
[6] 校准流程（0xF081 电流 / 0xF082 电压）
    sealed 下进入校准     MAC 结果码 0x0004 ACCESS_DENIED(sealed)
    unseal 两级密钥       0x0414 / 0x3672 -> 0x0000 OK
    电流 0 mA 原始码      37 LSB（未校准时的失调）
    电流 1000 mA 原始码   1057 LSB
    写入电流系数          offset=37 LSB, gain=4016/4096 (0.98047)
    700 mA 点复核         700 mA，误差 +0 mA
    施加电压 / 原始读数   4200 mV / 4238 mV
    写入电压系数          gain=4059/4096 (0.99097)
    复核读数              4200 mV，误差 +0 mV
    re-seal               0x0000 OK（校准后必须封回去）
    re-seal 后写 0x44     被拒绝（预期）

[8] 结论
    [PASS] 地址扫描命中 0x0B
    [PASS] 器件型号 = 0x5610
    [PASS] 校准前存在可观测电流失调
    [PASS] 校准后电流误差 <= 3 mA
    [PASS] 校准后电压误差 <= 2 mV
    [PASS] Ra 表 15 个点解析成功
    [PASS] SOC 日志 24 个采样点
    [PASS] 库仑积分残差 <= 1.5 mAh
    [PASS] SOC 无异常跳变
    [PASS] re-seal 后校准块写被拒绝
    [PASS] 全部检查通过，退出码 0
```

其他命令：

```bash
# 回放已有日志做自洽复核（不访问器件，适合贴进客户问题单）
python demos/ae/ae_demo.py --replay

# 换总线号 / 从机地址（默认 1 / 0x0B）
python demos/ae/ae_demo.py --backend i2c --bus 1 --addr 0x0B

# 驱动单独自检
python demos/ae/gauge_driver.py
python demos/ae/gauge_sim.py
```

`--backend i2c` 需要先 `pip install smbus2`，并把 SDA/SCL、GND、上拉电阻接好。
本机没有适配器时会打印 `未安装 smbus2 / 无应答` 并以退出码 2 结束，这是预期行为。

## mock 模型说明了什么

`gauge_sim.py` 不是随机数发生器，它把 AE 现场最常打交道的几个物理关系显式写了出来：

| 模型 | 参数 | 教学目的 |
| --- | --- | --- |
| OCV-SOC 查表 | 100%→0% 十二点，4200 mV→3050 mV | 端电压 = OCV − I·R，静置与带载读数不同 |
| 等效内阻 | 42 mΩ，低 SOC 段 Ra 表抬升 | 为什么校准要在「稳定电流」下做 |
| 电流未校准误差 | 增益 ×1.02、失调 +37 mA | 空载读到 37 mA 不是坏了，是没校准 |
| 电压未校准误差 | 增益 ×1.015、失调 −25 mV | 单点增益校准即可把 4200 mV 点拉回 |
| 温度寄存器 | 0.1 K，`raw = (℃ + 273.15) × 10` | 忘记减 273.15 会把 25 ℃ 读成 298 ℃ |
| Ra 表 | Qmax + 15 点（0.1 mΩ/LSB） | 内阻分布异常要先怀疑电芯还是采样链路 |
| 0x44 块 | 固定 32 字节 + 0x3F 补码校验 | 间接寻址必须「先写 0x00 再读块」 |

## 寄存器与子命令（结构示意）

| 地址 | 名称 | 读/写 | 含义 |
| --- | --- | --- | --- |
| 0x00 | ManufacturerAccess | 写子命令 / 回读结果码 | 两级间接寻址的入口 |
| 0x06 | Voltage | R | 端电压，mV |
| 0x08 | Temperature | R | 0.1 K |
| 0x0A | Current | R | 有符号 16 位，正=放电，mA |
| 0x0C | StateOfCharge | R | % |
| 0x0E / 0x10 | RemainingCapacity / FullChargeCapacity | R | mAh |
| 0x16 | BatteryStatus | R | 告警与工作模式位 |
| 0x3E / 0x44 / 0x3F | MACData / 块窗口 / 块校验 | R/W | 间接寻址数据通道 |
| 0x2C | StateOfHealth | R | % |

常用子命令：`0x0001` 器件型号、`0x0002` 固件版本、`0x0005` 化学体系、
`0x0030` seal、`0x0414` / `0x3672` 两级 unseal、`0x0037` Ra 表、
`0xF081` 电流校准入口、`0xF082` 电压校准入口。

## 真实硬件校准（手动步骤）

脚本在真实硬件上只做只读巡检，原因是校准需要外部源表，不能靠脚本「猜」电流。
现场按下面顺序做，每一步都用万用表或源表读数做对照：

1. 接好 EVB，确认 `--backend i2c` 能扫到地址，读一次电压与室温对比。
2. 写 `0x0414`、`0x3672` 完成 unseal（顺序错会回到 sealed，必须从头再来）。
3. 电子负载设 0 mA，写 `0xF081`，从 `0x44` 块前 2 字节读原始码，记为 `raw_0`。
4. 电子负载设 1000 mA，再写 `0xF081` 采样，记为 `raw_1`；增益 = 4096 × 1000 / (raw_1 − raw_0)。
5. 把 `offset=raw_0` 与增益按小端写回 `0x44`（顺序：先写 `0x00` 选 `0xF081`，再写块）。
6. 源表钉 4200 mV，写 `0xF082` 采原始码，增益 = 4096 × 4200 / raw；写回 2 字节块。
7. 写 `0x0030` 重新 seal，再试写一次 `0x44` 确认被拒绝。
8. 复测：空载电流应接近 0 mA，4200 mV 点误差在 ±2 mV 内。

## 常见问题

| 现象 | 先查什么 |
| --- | --- |
| 扫描全部 NACK | 供电、GND、SDA/SCL 是否反接、上拉电阻是否装、适配器电压域 |
| 读到 `0xFFFF` | 器件没应答或地址错，别当成有效数据 |
| 读电流恒 0 或恒 37 mA | 没有校准，先走 `0xF081`；确认负载真的在放电 |
| 块读内容一直是旧值 | 忘了先写 `0x00` 选子命令；或 `0x3F` 校验没过 |
| 温度 298 ℃ | 单位是 0.1 K，要减 273.15 |
| unseal 失败 | 两级密钥顺序错、间隔超时、或器件已永久 seal |

## 扩展建议

- 把 `WORKLOAD_MA` 换成客户实测工况（从 `soc_log.csv` 反推电流序列）。
- 在 `gauge_driver.py` 里加 PEC 校验开关，验证总线干扰下的重试策略。
- 用 `--replay` 把客户回传的日志变成可复现的回归用例，再进 CI。

> 说明：以上地址、子命令与物理参数均为教学用结构示意，具体以器件 datasheet / TRM 为准。
