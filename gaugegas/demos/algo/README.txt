# demos/algo：算法 Lab 的可运行 demo

配套页面：`../../07-toolchain/11-algo-lab.html`（算法 Lab：SOC 仿真、Ra/Qmax 与定点化）。

这两个 demo 只做一件事：把「电量计算法工程师怎么验证算法」变成两条可复现的命令——
一条在 PC 上用 Python 跑 IT 类 SOC 仿真，一条在 MCU 约束下用 Q15 定点复算 SOC 迭代。

## 文件清单

| 文件 | 用途 |
| --- | --- |
| `it_sim.py` | Demo 1：numpy 电池模型 + 合成电流工况 + 库仑积分 + OCV 锚定 + Ra/Qmax 学习，输出 SOC 误差表与参数收敛数据 |
| `fixed_point.c` | Demo 2：Q15 定点 vs float 的 SOC 迭代 / OCV 反查误差对比，含 16 位溢出陷阱 |
| `Makefile` | Demo 2 的构建脚本（`make && ./fixed_point`） |
| `README.md` | 本文件 |

## 运行环境

- Python 3.14.3 + numpy 2.4.1（不依赖 matplotlib / scipy / pandas）
- gcc 15.2.0（MSYS2），`-std=c11 -O2 -Wall -Wextra`；Windows 下产物为 `fixed_point.exe`
- 两个 demo 都**固定随机种子**，同一台机器上输出可复现

## Demo 1：IT 追踪仿真

在 `demos/algo/` 目录下运行（页面里给的是仓库根目录的相对路径写法，两者等价）：

```sh
python it_sim.py                # 默认 seed=1
python it_sim.py --seed 7       # 换随机种子
python it_sim.py --outdir out   # 额外把逐分钟误差与 Qmax 记录写成 CSV
```

模型与算法要点（和页面正文一一对应）：

- 1S / 3000 mAh 电芯；`dt=1 s`；3 个循环共 12 h；工况为静置 → 1C 放电 → 脉冲 → 0.5C 充电 → 静置。
- 真值侧：合成 OCV-SOC 曲线（两端陡、40~60% 平台约 2 mV/%），Ra 随 SOC/温度变化，叠加电压噪声 1.5 mV、电流 +0.5% 增益 +1.2 mA 失调、充放电 OCV 滞回 ±1 mV。
- 算法侧：参数包故意给错——Qmax 3150 mAh（真值 3000，+5%）、Ra 整表 +10%；OCV 表用 2.5% 网格 + 线性插值。
- 三个估计器同场对比：纯库仑、库仑 + OCV 锚定（静置 ≥240 s 才锚定、平台区按斜率降权）、完整 IT（在锚定基础上学 Qmax 与 Ra）。
- 输出 6 张表：OCV 插值误差、逐小时 SOC 误差、RMSE/最大误差/P95、Qmax 学习记录、Ra 分段学习结果、收敛结论。

预期输出摘要（seed=1，实际数字以你机器上的 stdout 为准）：

- 纯库仑 RMSE 约 2.2% SOC → 库仑+OCV 锚定约 1.2% → 完整 IT 约 0.6%
- Qmax 3150 → 约 3020 mAh（偏差 <1%，第 2 个循环进入 ±1%）
- Ra 平台区平均绝对偏差 10% → 约 2.5%；陡坡区（OCV 斜率 >10 mV/%）的样本被主动拒绝
- 负载压降投影残差 RMS 约 7 mV → 约 4 mV

怎么换成真实数据：

1. 把 `ocv_truth()` 换成实测 OCV-SOC 曲线（或直接改 `ocv_table()` 读取电池厂提供的表）；
2. 把 `ra_truth()` 换成实测 Ra(SOC, T) 矩阵，`T_CENTERS` 与 `ra_pack` 的维度同步改；
3. 把 `CYCLE_PLAN` 换成工况日志（每段「持续秒数 / 电流 / 说明」，正电流为放电）；
4. 把 `QMAX_TRUE`、`QMAX_PACK`、噪声常量改成目标电芯与前端 AFE 的实测值。

## Demo 2：Q15 定点 vs float

```sh
make && ./fixed_point
```

- 同一组电流样本（2.5 A 恒流、±1 mA 抖动、seed=12345，1800 s）分别用 double、float、Q15 截断、Q15 四舍五入、Q15 余数反馈做库仑积分；
- 用同一张 5% 步长的 OCV 表，对比 float 插值与 Q15 定点插值的反查误差；
- 演示两个溢出坑：`int16` 存「百分比 × 328」满电回绕、两个接近满量程的 Q15 相加回绕。

预期输出摘要（gcc 15.2.0）：

- float 与 double 的差异 <0.001% SOC，定点化误差才是主要矛盾；
- Q15 每步截断：30 min 后 SOC 偏高约 3.2%；每步四舍五入：偏低约 2.3%；
- 余数反馈（把整除丢掉的余数留到下一步）误差 <0.01% SOC；
- OCV 反查最大误差约 0.004% SOC（≈1.3 LSB）。

## 注意

- 本目录的 demo 是教学/验证用最小实现，不是量产固件；真实项目的定点化还要评估累加器位宽、温漂、ADC 噪声与 EOL 标定。
- `it_sim.py` 里的数值单位：电流 A、时间 s、容量 mAh，因此 `A·s → mAh` 用 `/3.6`（不是 `/3600`），这是初学最常见的坑。
- 页面中贴出的 stdout 是这两个 demo 在本机真实运行的结果，改动代码后请同步更新页面输出。
