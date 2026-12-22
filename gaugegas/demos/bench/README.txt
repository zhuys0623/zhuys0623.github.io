# demos/bench —— 实验室台架自动化（SCPI / PyVISA / 不确定度）

这个目录演示**硅后验证与实验室工程师怎么把台架变成可复现的仪器系统**：用
PyVISA/SCPI 控制电池模拟器、电子负载与 6.5 位 DMM，做电流通道 IV 扫描，
算失调 / 增益 / 线性度，再给测量结果配一份 GUM 不确定度预算。

> 本机没有真实仪器，也没有装 PyVISA。`visa_mock.py` 用 SCPI 接口模拟四类仪器，
> 因此 `bench_sweep.py` 与 `uncertainty.py` **可以离线真实运行**；接真机时把 backend
> 换成 pyvisa 即可，命令串与代码结构不变（见下文模板）。终端里所有输出都是真实运行结果，
> 不是"预计输出"。

## 文件清单

| 文件 | 作用 |
| --- | --- |
| `visa_mock.py` | 离线 SCPI 仪器模拟器：6.5 位 DMM、电池模拟器、电子负载、温箱；接口与 PyVISA 对齐 |
| `bench_sweep.py` | **主 demo**：0~2.5A 扫 17 点，拟合失调/增益/INL、测重复性，判定并写 CSV |
| `uncertainty.py` | **主 demo**：GUM 不确定度预算：A 类重复性 + 8 项 B 类，合成 u_c、ν_eff、U95，并与 guardband 对比 |
| `bench_sweep_results.csv` | `bench_sweep.py` 生成的扫描数据（每次运行覆盖） |
| `pyvisa_template.py` | 接真机的最小 PyVISA 模板（本机无 pyvisa/仪器，未执行） |

## 运行环境

- Python 3.10+（本机 3.14.3）
- `numpy`（bench_sweep 的拟合用；uncertainty 只用标准库）
- 可选：`pyvisa` + `pyvisa-py`（仅接真机时需要，本机未安装）

## 命令与预期输出

仓库根目录执行：

```bash
python demos/bench/bench_sweep.py            # 主 demo：IV 扫描 + 拟合
python demos/bench/bench_sweep.py --trace    # 同时打印 SCPI 交互日志
python demos/bench/uncertainty.py            # 不确定度预算
python demos/bench/uncertainty.py --range 10 --nplc 10
```

`bench_sweep.py` 输出：台架仪器 ID → 17 点扫描表（设定电流 / 参考电流 / DUT 引脚电压 /
DUT 读数 / 误差）→ 拟合结果（offset、gain、INL、重复性）→ PASS/FAIL 判定 → CSV 路径。
示例（真实运行）：

```
  slope      = 1.001465   → 增益误差 +1465 ppm   限值 |gain| <= 2000 ppm   PASS
  intercept  = +0.21 mA      → 电流失调          限值 |offset| <= 5.0 mA   PASS
  INL(max)   = 5.05 mA = 0.202 %FS   限值 <= 0.15 %FS   FAIL
  重复性 1σ  = 0.58 mA（1.0A 处 8 次）  限值 <= 1.5 mA   PASS
```

`uncertainty.py` 输出：10 次重复读数 → 8 项不确定度预算表 → u_c / ν_eff / U95 →
guardband 对比 → 敏感性排序 → 两种量程配置对比。示例（真实运行）：

```
  u_c = 67.25 µV   有效自由度 ν_eff = ∞   k(95%) = 2.00
  扩展不确定度 U95 = 134.5 µV = 0.135 mV（k=2 量级）
    U95 / guardband = 13.5%  → 充足（<33%）
```

## 接真机：PyVISA 模板

```python
import pyvisa
rm = pyvisa.ResourceManager()
dmm = rm.open_resource("USB0::0x2A8D::0x1301::MY53210001::INSTR")   # Keysight 34465A
bsim = rm.open_resource("USB0::0x05E6::0x2281::BATT-0001::INSTR")   # Keithley 2281S
load = rm.open_resource("GPIB0::5::INSTR")                          # N3302A 电子负载
dmm.write("CONF:VOLT:DC"); dmm.write("SENS:VOLT:RANG 10"); dmm.write("SENS:VOLT:NPLC 1")
bsim.write("SOUR:VOLT 3.800"); bsim.write("OUTP ON")
load.write("SOUR:CURR 0.500"); load.write("OUTP ON")
i_ref = float(bsim.query("MEAS:CURR?"))
v_dut = float(dmm.query("MEAS:VOLT:DC?"))
```

要点：

1. **量程与 NPLC 显式设置**，不要依赖仪器上一位用户的设置。
2. DMM 用 `MEAS:VOLT:DC?`（一次触发+读数）而不是 `READ?` 长缓冲，保证与负载设定同步。
3. 真机每点要等建立：`time.sleep(0.3~1.0)`，或在程序里轮询电流稳定判据。
4. DUT 侧读电流要走 SMBus/I²C 适配器（见 `demos/ae/gauge_driver.py` 的思路），
   本 demo 的 DUT 行为模型只在 `--backend mock` 下可用。
5. 关断顺序：先关负载、再关电源输出，避免 DUT 被反向灌电流。

## 注意

- mock 的准确性只够演示流程，不能用于真实校准；真机的系统误差要用标准源/标准表对拍。
- 不要用"读数方差"代替不确定度：A 类只是预算的一项，B 类（准确度、温漂、热电势）往往更大。
- 报告里写「读数 ± U95（k=2）」并注明量程、NPLC、环境温度，否则数据不可复现。
