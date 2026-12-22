# demos/analog —— 模拟设计 Lab 的示例数据与脚本

本目录属于 **07 · 工具·语言·Demo 实验室 / 模拟 Lab**，提供「没有 EDA 也能跑通」的模拟设计数据处理链路，
以及两个交给真实 EDA 使用的脚本模板（SPICE 网表、Verilog-A 模型）。

## 文件清单

| 文件 | 类型 | 本机可运行 | 说明 |
| --- | --- | --- | --- |
| `sample_ac.csv` | 数据 | — | 两级 OTA 的 AC 扫描示例数据（81 频点，1 Hz ~ 100 MHz），由解析传递函数合成，**不是 Spectre 原始输出** |
| `ac_parse.py` | Python | ✅ | 解析 AC CSV，算直流增益、-3dB 带宽、GBW、相位裕度、增益裕度、峰值、滚降，带判据与退出码 |
| `pvt_mc.py` | Python | ✅ | PVT corner × Monte Carlo 的失调/增益分布、良率、Wilson 置信区间、Trim 前后对比 |
| `ota_ac.sp` | HSPICE 网表 | ❌ 需 HSPICE/Spectre | 两级 Miller OTA 的 `.op/.dc/.ac/.noise` 分析模板 |
| `bandgap.va` | Verilog-A | ❌ 需 Spectre/AMS | 带隙基准行为模型：一阶补偿 + 曲率 + Trim + PSRR + 输出噪声 |

## 运行环境

- Python 3.14.3（`python` 在 PATH 中）
- `numpy`、`pandas` 已安装；**不需要 matplotlib**
- 仓库根目录执行（脚本用相对路径找 CSV）
- Windows 控制台默认 GBK，脚本输出含 `µ`、`Ω` 等字符时请先设：
  `set PYTHONIOENCODING=utf-8`（PowerShell：`$env:PYTHONIOENCODING="utf-8"`）

## 运行命令与预期输出

```bash
# Demo 1：AC 扫描解析
python demos/analog/ac_parse.py
# → DC 增益 80.00 dB / -3dB 119.5 Hz / GBW 1.019e6 Hz / PM 64.8° / 峰值 0.00 dB
# → 7 项判据全部 PASS，退出码 0；调 --gain-min 95 可人为制造 FAIL，验证 CI 拦截

# 也可解析任意 EDA 导出的 CSV（表头需含 freq/gain/phase 关键字）
python demos/analog/ac_parse.py --csv demos/analog/sample_ac.csv --all

# Demo 2：PVT + Monte Carlo 良率
python demos/analog/pvt_mc.py
# → 5 个 corner ×400 样本：TT/FF 良率 >99%，SS 最差（增益不足），ALL 96.7%
# → Trim 后 ALL 98.0%，剩余失效全部来自 SS 的增益，说明必须改设计
python demos/analog/pvt_mc.py --n 2000 --seed 11
# → 样本量放大后置信区间变窄；固定 seed 保证回归可复现
```

## 本机跑不了的脚本怎么用

`ota_ac.sp` 与 `bandgap.va` **不是可执行程序**，本机也没有对应的仿真器，因此本目录不提供它们的运行结果。
在装有 EDA 的机器上：

```bash
# HSPICE：跑 OTA 四类分析，结果在 .lis / .ac0 / .no0 中
hspice -i demos/analog/ota_ac.sp -o demos/analog/ota_ac.lis -mt 8

# Spectre：需要先按 Spectre 语法包一层 bandgap_tb.scs（见 bandgap.va 文件头注释）
spectre -format psfascii -raw ./psf_bg demos/analog/bandgap_tb.scs

# Ocean/SKILL 批量跑 corner 后，用 Python 汇总（思路同 ac_parse.py / pvt_mc.py）
```

## 换成真实数据

1. **AC 数据**：在 ADE / WaveView 里把 `vdb(out)` 与 `phase(out)` 导出为 CSV，表头改成
   `freq_hz,gain_db,phase_deg`（或任意含 `freq`/`gain`/`phase` 关键字的列名），再用
   `ac_parse.py --csv <你的文件>` 解析。注意相位是否已经 unwrap、频率是 Hz 还是 MHz。
2. **PVT/MC 数据**：把 `pvt_mc.py` 里的 `CORNERS` 表与三个 σ 常量换成你 PDK 的仿真统计值
   （均值来自 corner 仿真、σ 来自 MC 的 `std`），判据换成数据手册指标。
3. **OTA 网表**：替换 `.lib` 路径、`nch/pch` 模型名、电源与共模条件；真实项目还要补
   `mismatch` 参数与 `dmonte` 统计块。
4. **带隙模型**：`vg0/vbe0/curv/n_area/r2r1` 按实际拓扑回填，用 Spectre DC 温度扫描
   `-40 ~ 125℃` 校准 TC。

## 目录约定

- 脚本只依赖标准库 + numpy/pandas，输出为纯文本表格，方便直接贴进日志或 CI artifact；
- 数值均为教学示例量级，**以最终 datasheet 与工艺 PDK 为准**；
- 新增示例请同步更新本 README 的文件清单表。
