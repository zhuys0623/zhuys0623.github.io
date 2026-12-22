# demos/fw —— 固件 Lab 配套 demo（PC 上可编译、可单测）

这是 07-toolchain/10-fw-lab.html 的配套代码：一份**不依赖 MCU 头文件**的固件骨架，
用 `gcc` 在 PC 上就能编译运行，把电量计固件里最容易出错、又最容易脱离硬件验证的四块逻辑
做成单元测试：

1. **CRC-16**：NVM 参数与总线数据的完整性校验
2. **NVM 参数区**：magic + 版本 + CRC + 版本迁移，掉电写坏必须能回退
3. **I²C 非阻塞状态机**：一次 step 最多一次总线操作，NACK 重试不卡死主循环
4. **低功耗状态机**：ACTIVE → IDLE → SLEEP → SHIP，活动唤醒与 ship 准入

## 文件

| 文件 | 作用 |
| --- | --- |
| `gauge_fw.h` | 错误码、I²C 状态机、低功耗状态机、状态位定义与解码接口 |
| `gauge_fw.c` | 状态机与状态位解码实现（纯逻辑，无硬件依赖） |
| `nvm.h` / `nvm.c` | 参数块布局、CRC-16/CCITT-FALSE、编解码、存取与 v1→v2 迁移 |
| `test_fw.c` | 单元测试：9 个用例、87 条断言，自带假 I²C 总线与假 Flash |
| `Makefile` | `make` / `make test` / `make clean` |

## 运行

在仓库根目录执行：

```bash
cd demos/fw
make
./test_fw
```

真实输出（本机 MSYS2 gcc 15.2.0，C99，`-Wall -Wextra -Werror` 零告警）：

```text
cc -std=c99 -Wall -Wextra -Werror -O2 -c test_fw.c -o test_fw.o
cc -std=c99 -Wall -Wextra -Werror -O2 -c gauge_fw.c -o gauge_fw.o
cc -std=c99 -Wall -Wextra -Werror -O2 -c nvm.c -o nvm.o
cc -std=c99 -Wall -Wextra -Werror -O2  -o test_fw test_fw.o gauge_fw.o nvm.o
=========================================================
 GaugeGas firmware unit tests (host build)
 blob=32 bytes, params=12 bytes
=========================================================
[CASE] CRC-16/CCITT-FALSE 已知向量
[CASE] NVM 参数写入 / 读回
[CASE] NVM 掉电写坏：CRC 失败回退默认值
[CASE] NVM 版本迁移：v1 参数升级到 v2
[CASE] NVM 参数范围校验
[CASE] I2C 非阻塞状态机：逐步推进到 DONE
    状态推进 5 步，总线操作 2 次，读出 0x0F7B (3963 mV)
[CASE] I2C NACK：重试用尽后返回错误，不阻塞主循环
[CASE] 低功耗状态迁移：ACTIVE -> IDLE -> SLEEP -> SHIP
[CASE] BatteryStatus 位解码
---------------------------------------------------------
 checks=87 failed=0
 [PASS] all tests passed
```

退出码为 0；任何一条断言失败会打印 `FAIL 文件:行号 表达式` 并返回 1，可直接挂到 CI。

## 参数块布局（32 字节，小端）

| 偏移 | 长度 | 字段 | 说明 |
| --- | --- | --- | --- |
| 0 | 2 | magic = 0x4747 | 先判断「是不是我们的参数区」 |
| 2 | 2 | version | 当前 2，兼容读 1 |
| 4 | 2 | design_mah | 设计容量，100..20000 |
| 6 | 2 | cur_offset_ma | 电流校准失调，int16 |
| 8 | 2 | cur_gain_q12 | 电流增益，Q12 |
| 10 | 2 | volt_gain_q12 | 电压增益，Q12 |
| 12 | 2 | flags | bit0 低温充电禁止、bit1 允许 ship |
| 14 | 16 | reserved | 写 0，为后续字段留位 |
| 30 | 2 | crc16 | 覆盖 0..29 字节 |

不直接 `memcpy` 结构体，而是逐字段按小端拼装：结构体会被编译器插入填充字节，
换编译器或换 ABI 后参数就「读不出来了」，这是固件参数区最常见的隐藏 bug。

## 移植到真实 MCU

逻辑层只依赖三个抽象，移植时替换实现、不改业务代码：

```c
/* 1. I2C：把 HAL 的阻塞收发包成两个回调 */
static int hal_i2c_write(void *ctx, uint8_t addr, const uint8_t *buf, size_t len);
static int hal_i2c_read(void *ctx, uint8_t addr, uint8_t *buf, size_t len);
const gg_i2c_bus_t bus = { hal_i2c_write, hal_i2c_read };

/* 2. 主循环：把状态机放进 1 ms 任务，step 一次只做一次总线操作 */
void app_tick_1ms(void) {
    if (gg_i2c_poll(&g_sm) != 0) { /* 完成或出错，交给上层 */ }
}

/* 3. NVM：把 flash 读/写包成 nvm_ops_t，注意按页对齐与擦除粒度 */
```

低功耗部分对应 MCU 的 `__WFI()`：`gg_pwr_tick()` 决定什么时候可以进 SLEEP，
进 SLEEP 前保存上下文，唤醒源（总线活动、按键、充电插入）恢复后调用 `gg_pwr_activity()`。

## 常见坑

| 现象 | 根因 |
| --- | --- |
| 换编译器后参数读成乱码 | 结构体直存，填充字节/对齐不一致 |
| 掉电后器件「变砖」 | 参数区没有 CRC，读到半写状态仍当有效 |
| 固件升级后参数被清零 | 没有版本字段或迁移函数，新固件拒绝旧 blob |
| 主循环卡死、看门狗复位 | I²C 用阻塞轮询且没有超时/重试上限 |
| 状态机「一步做完」 | step 里做了整个传输，等于同步阻塞 |
| 从 ACTIVE 直接进 SHIP | ship 会切断通信，必须先进入 SLEEP 并确认无活动 |
| `-Werror` 下编译失败 | 未使用参数、`size_t` 与 `int` 比较、隐式截断 |

## 扩展建议

- 给 `gg_i2c_sm_t` 加超时字段：超过 N 个 tick 未完成就主动 abort 并释放总线。
- 给 NVM 加双备份（A/B 区 + 序号），实现「写新不坏旧」。
- 把 87 条断言拆成按模块的测试文件，接入 `make test` 的 CI 任务。
- 用 `gcc -fanalyzer` / `cppcheck` 再跑一遍，静态分析能提前发现越界与空指针。

> 说明：寄存器地址、位定义与参数语义均为教学用结构示意，具体以器件 datasheet / TRM 为准。
