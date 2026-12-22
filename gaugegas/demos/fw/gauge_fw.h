/*
 * gauge_fw.h —— GaugeGas 电量计固件教学 demo 的公共接口
 *
 * 这是一个「PC 上可编译、可单测、与硬件解耦」的固件骨架，三块内容：
 *   1. I2C 非阻塞状态机：一次只推进一步，主循环不会被总线卡死
 *   2. 低功耗状态机：ACTIVE -> IDLE -> SLEEP -> SHIP，活动即唤醒
 *   3. 状态位解码：把 0x16 BatteryStatus 变成可读字符串
 *
 * 不依赖任何 MCU 头文件；真实芯片上把 gg_i2c_bus_t 的两个回调换成
 * HAL 的 I2C 收发函数即可，逻辑层完全不用改。
 *
 * 结构示意，地址与位定义以器件 datasheet / TRM 为准。
 */
#ifndef GAUGE_FW_H
#define GAUGE_FW_H

#include <stddef.h>
#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

/* ------------------------------------------------------------ 统一错误码 */
typedef enum {
    GG_OK = 0,
    GG_ERR_PARAM = -1,   /* 参数非法 */
    GG_ERR_STATE = -2,   /* 当前状态不允许该操作 */
    GG_ERR_NACK = -3,    /* 总线 NACK / 重试用尽 */
    GG_ERR_CRC = -4,     /* 数据校验失败 */
    GG_ERR_NVM = -5,     /* NVM 内容非法（magic / 版本） */
    GG_ERR_TIMEOUT = -6  /* 超时 */
} gg_err_t;

/* ------------------------------------------------------------ I2C 状态机 */
typedef enum {
    GG_I2C_IDLE = 0,
    GG_I2C_START,      /* 准备发起一次「写寄存器地址 + 读数据」 */
    GG_I2C_SEND_REG,   /* 总线操作 1：写寄存器地址 */
    GG_I2C_RESTART,    /* 重复起始条件 */
    GG_I2C_READ_DATA,  /* 总线操作 2：读回数据 */
    GG_I2C_STOP,
    GG_I2C_DONE,
    GG_I2C_ERROR
} gg_i2c_state_t;

/* 总线抽象：真实固件里由 HAL 实现，测试里由假总线实现 */
typedef struct {
    int (*write)(void *ctx, uint8_t addr, const uint8_t *buf, size_t len);
    int (*read)(void *ctx, uint8_t addr, uint8_t *buf, size_t len);
} gg_i2c_bus_t;

typedef struct {
    gg_i2c_state_t state;
    const gg_i2c_bus_t *bus;
    void *bus_ctx;
    uint8_t addr;        /* 7 位从机地址 */
    uint8_t reg;         /* 目标寄存器 */
    uint8_t *rx;         /* 接收缓冲，由调用者提供 */
    size_t rx_len;
    size_t rx_done;
    uint16_t retries;    /* 失败重试次数（不含首次） */
    uint16_t retry_left;
    const char *last_error;
} gg_i2c_sm_t;

void gg_i2c_init(gg_i2c_sm_t *sm, const gg_i2c_bus_t *bus, void *bus_ctx,
                 uint8_t addr);
int gg_i2c_read_reg_start(gg_i2c_sm_t *sm, uint8_t reg, uint8_t *rx,
                          size_t rx_len);
gg_i2c_state_t gg_i2c_step(gg_i2c_sm_t *sm);
int gg_i2c_poll(gg_i2c_sm_t *sm);   /* 1 = 完成，<0 = 错误码，0 不会返回 */
void gg_i2c_reset(gg_i2c_sm_t *sm);
const char *gg_i2c_state_name(gg_i2c_state_t st);

/* ------------------------------------------------------------ 低功耗状态机 */
typedef enum {
    GG_PWR_ACTIVE = 0,
    GG_PWR_IDLE,
    GG_PWR_SLEEP,
    GG_PWR_SHIP
} gg_pwr_state_t;

typedef struct {
    gg_pwr_state_t state;
    uint32_t last_activity_ms;
    uint32_t idle_timeout_ms;    /* ACTIVE -> IDLE 阈值 */
    uint32_t sleep_timeout_ms;   /* IDLE -> SLEEP 阈值 */
    uint32_t transitions;        /* 迁移计数，便于日志与测试 */
} gg_pwr_t;

void gg_pwr_init(gg_pwr_t *pwr);
void gg_pwr_activity(gg_pwr_t *pwr, uint32_t now_ms);
int gg_pwr_tick(gg_pwr_t *pwr, uint32_t now_ms);   /* 返回当前状态 */
int gg_pwr_sleep(gg_pwr_t *pwr);                   /* 主机命令强制睡眠 */
int gg_pwr_wake(gg_pwr_t *pwr, uint32_t now_ms);   /* 1 = 真的被唤醒 */
int gg_pwr_ship(gg_pwr_t *pwr);                    /* 仅允许 SLEEP -> SHIP */
const char *gg_pwr_state_name(gg_pwr_state_t st);

/* ------------------------------------------------------------ 状态位解码 */
#define GG_STAT_OV     (1u << 0)
#define GG_STAT_UV     (1u << 1)
#define GG_STAT_OC     (1u << 2)
#define GG_STAT_CHG    (1u << 3)
#define GG_STAT_DSG    (1u << 4)
#define GG_STAT_OTD    (1u << 5)
#define GG_STAT_UTC    (1u << 6)
#define GG_STAT_INIT   (1u << 7)
#define GG_STAT_BATLOW (1u << 8)
#define GG_STAT_REST   (1u << 9)

#define GG_STAT_FAULT_MASK \
    (GG_STAT_OV | GG_STAT_UV | GG_STAT_OC | GG_STAT_OTD | GG_STAT_UTC)

void gg_status_decode(uint16_t raw, char *out, size_t out_len);
int gg_status_has_fault(uint16_t raw);

#ifdef __cplusplus
}
#endif

#endif /* GAUGE_FW_H */
