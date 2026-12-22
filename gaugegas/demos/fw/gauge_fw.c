/*
 * gauge_fw.c —— I2C 非阻塞状态机、低功耗状态机、状态位解码
 *
 * 「非阻塞」在这里不是口号：每个 gg_i2c_step() 最多做一次总线操作，
 * 主循环把 step 放进轮询里，总线慢或从机 NACK 都不会把整个固件卡住。
 */
#include "gauge_fw.h"

#include <stdio.h>
#include <string.h>

/* ------------------------------------------------------------ I2C 状态机 */
void gg_i2c_init(gg_i2c_sm_t *sm, const gg_i2c_bus_t *bus, void *bus_ctx,
                 uint8_t addr)
{
    if (sm == NULL) {
        return;
    }
    memset(sm, 0, sizeof(*sm));
    sm->state = GG_I2C_IDLE;
    sm->bus = bus;
    sm->bus_ctx = bus_ctx;
    sm->addr = addr;
    sm->retries = 2;          /* 首次失败后再试两次，共三次机会 */
    sm->retry_left = sm->retries;
}

void gg_i2c_reset(gg_i2c_sm_t *sm)
{
    if (sm == NULL) {
        return;
    }
    sm->state = GG_I2C_IDLE;
    sm->rx = NULL;
    sm->rx_len = 0;
    sm->rx_done = 0;
    sm->retry_left = sm->retries;
    sm->last_error = NULL;
}

int gg_i2c_read_reg_start(gg_i2c_sm_t *sm, uint8_t reg, uint8_t *rx,
                          size_t rx_len)
{
    if (sm == NULL || sm->bus == NULL || rx == NULL || rx_len == 0) {
        return GG_ERR_PARAM;
    }
    if (sm->state != GG_I2C_IDLE && sm->state != GG_I2C_DONE &&
        sm->state != GG_I2C_ERROR) {
        return GG_ERR_STATE;   /* 上一次传输还没结束 */
    }
    sm->state = GG_I2C_START;
    sm->reg = reg;
    sm->rx = rx;
    sm->rx_len = rx_len;
    sm->rx_done = 0;
    sm->retry_left = sm->retries;
    sm->last_error = NULL;
    return GG_OK;
}

gg_i2c_state_t gg_i2c_step(gg_i2c_sm_t *sm)
{
    int rc = 0;

    if (sm == NULL) {
        return GG_I2C_ERROR;
    }

    switch (sm->state) {
    case GG_I2C_START:
        sm->state = GG_I2C_SEND_REG;
        break;

    case GG_I2C_SEND_REG: {
        uint8_t reg = sm->reg;
        rc = sm->bus->write(sm->bus_ctx, sm->addr, &reg, 1);
        if (rc != 0) {
            sm->last_error = "register write NACK";
            goto retry;
        }
        sm->state = GG_I2C_RESTART;
        break;
    }

    case GG_I2C_RESTART:
        sm->state = GG_I2C_READ_DATA;
        break;

    case GG_I2C_READ_DATA:
        rc = sm->bus->read(sm->bus_ctx, sm->addr, sm->rx + sm->rx_done,
                           sm->rx_len - sm->rx_done);
        if (rc != 0) {
            sm->last_error = "data read NACK";
            goto retry;
        }
        sm->rx_done = sm->rx_len;
        sm->state = GG_I2C_STOP;
        break;

    case GG_I2C_STOP:
        sm->state = GG_I2C_DONE;
        break;

    case GG_I2C_IDLE:
    case GG_I2C_DONE:
    case GG_I2C_ERROR:
    default:
        break;
    }
    return sm->state;

retry:
    if (sm->retry_left > 0) {
        sm->retry_left--;
        /* 写失败就重写寄存器地址；读失败就只重读数据 */
        sm->state = (sm->rx_done == 0) ? GG_I2C_SEND_REG : GG_I2C_READ_DATA;
    } else {
        sm->state = GG_I2C_ERROR;
    }
    return sm->state;
}

int gg_i2c_poll(gg_i2c_sm_t *sm)
{
    int guard = 0;

    if (sm == NULL) {
        return GG_ERR_PARAM;
    }
    while (sm->state != GG_I2C_DONE && sm->state != GG_I2C_ERROR &&
           guard++ < 16) {
        (void)gg_i2c_step(sm);
    }
    if (sm->state == GG_I2C_DONE) {
        return 1;
    }
    return (sm->last_error != NULL && strstr(sm->last_error, "NACK") != NULL)
               ? GG_ERR_NACK
               : GG_ERR_TIMEOUT;
}

const char *gg_i2c_state_name(gg_i2c_state_t st)
{
    switch (st) {
    case GG_I2C_IDLE:      return "IDLE";
    case GG_I2C_START:     return "START";
    case GG_I2C_SEND_REG:  return "SEND_REG";
    case GG_I2C_RESTART:   return "RESTART";
    case GG_I2C_READ_DATA: return "READ_DATA";
    case GG_I2C_STOP:      return "STOP";
    case GG_I2C_DONE:      return "DONE";
    case GG_I2C_ERROR:     return "ERROR";
    default:               return "UNKNOWN";
    }
}

/* ------------------------------------------------------------ 低功耗 */
#define GG_IDLE_TIMEOUT_MS   100u
#define GG_SLEEP_TIMEOUT_MS  1000u

void gg_pwr_init(gg_pwr_t *pwr)
{
    if (pwr == NULL) {
        return;
    }
    memset(pwr, 0, sizeof(*pwr));
    pwr->state = GG_PWR_ACTIVE;
    pwr->idle_timeout_ms = GG_IDLE_TIMEOUT_MS;
    pwr->sleep_timeout_ms = GG_SLEEP_TIMEOUT_MS;
}

void gg_pwr_activity(gg_pwr_t *pwr, uint32_t now_ms)
{
    if (pwr == NULL) {
        return;
    }
    if (pwr->state != GG_PWR_ACTIVE && pwr->state != GG_PWR_SHIP) {
        pwr->transitions++;
    }
    pwr->last_activity_ms = now_ms;
    if (pwr->state != GG_PWR_SHIP) {
        pwr->state = GG_PWR_ACTIVE;
    }
}

int gg_pwr_tick(gg_pwr_t *pwr, uint32_t now_ms)
{
    uint32_t idle_ms;

    if (pwr == NULL) {
        return GG_PWR_ACTIVE;
    }
    idle_ms = now_ms - pwr->last_activity_ms;
    switch (pwr->state) {
    case GG_PWR_ACTIVE:
        if (idle_ms >= pwr->idle_timeout_ms) {
            pwr->state = GG_PWR_IDLE;
            pwr->transitions++;
        }
        break;
    case GG_PWR_IDLE:
        if (idle_ms >= pwr->sleep_timeout_ms) {
            pwr->state = GG_PWR_SLEEP;
            pwr->transitions++;
        }
        break;
    case GG_PWR_SLEEP:
    case GG_PWR_SHIP:
    default:
        break;   /* 只能由唤醒命令或充电事件离开 */
    }
    return (int)pwr->state;
}

int gg_pwr_sleep(gg_pwr_t *pwr)
{
    if (pwr == NULL) {
        return GG_ERR_PARAM;
    }
    if (pwr->state == GG_PWR_SHIP) {
        return GG_ERR_STATE;
    }
    if (pwr->state != GG_PWR_SLEEP) {
        pwr->state = GG_PWR_SLEEP;
        pwr->transitions++;
    }
    return GG_OK;
}

int gg_pwr_wake(gg_pwr_t *pwr, uint32_t now_ms)
{
    if (pwr == NULL) {
        return GG_ERR_PARAM;
    }
    if (pwr->state == GG_PWR_SHIP) {
        return GG_ERR_STATE;   /* ship 模式要靠插充电器退出 */
    }
    if (pwr->state == GG_PWR_ACTIVE) {
        pwr->last_activity_ms = now_ms;
        return 0;
    }
    pwr->state = GG_PWR_ACTIVE;
    pwr->last_activity_ms = now_ms;
    pwr->transitions++;
    return 1;
}

int gg_pwr_ship(gg_pwr_t *pwr)
{
    if (pwr == NULL) {
        return GG_ERR_PARAM;
    }
    if (pwr->state != GG_PWR_SLEEP) {
        return GG_ERR_STATE;   /* 只有深度睡眠下才允许进入 ship */
    }
    pwr->state = GG_PWR_SHIP;
    pwr->transitions++;
    return GG_OK;
}

const char *gg_pwr_state_name(gg_pwr_state_t st)
{
    switch (st) {
    case GG_PWR_ACTIVE: return "ACTIVE";
    case GG_PWR_IDLE:   return "IDLE";
    case GG_PWR_SLEEP:  return "SLEEP";
    case GG_PWR_SHIP:   return "SHIP";
    default:            return "UNKNOWN";
    }
}

/* ------------------------------------------------------------ 状态位 */
static const struct {
    uint16_t bit;
    const char *name;
} GG_STATUS_NAMES[] = {
    { GG_STAT_OV, "OV" },       { GG_STAT_UV, "UV" },
    { GG_STAT_OC, "OC" },       { GG_STAT_CHG, "CHG" },
    { GG_STAT_DSG, "DSG" },     { GG_STAT_OTD, "OTD" },
    { GG_STAT_UTC, "UTC" },     { GG_STAT_INIT, "INIT" },
    { GG_STAT_BATLOW, "BATLOW" }, { GG_STAT_REST, "REST" },
};

void gg_status_decode(uint16_t raw, char *out, size_t out_len)
{
    size_t i;
    size_t used = 0;

    if (out == NULL || out_len == 0) {
        return;
    }
    out[0] = '\0';
    for (i = 0; i < sizeof(GG_STATUS_NAMES) / sizeof(GG_STATUS_NAMES[0]); i++) {
        if ((raw & GG_STATUS_NAMES[i].bit) == 0) {
            continue;
        }
        if (used != 0) {
            if (used + 1 >= out_len) {
                break;
            }
            out[used++] = '|';
            out[used] = '\0';
        }
        (void)snprintf(out + used, out_len - used, "%s",
                       GG_STATUS_NAMES[i].name);
        used = strlen(out);
    }
    if (used == 0) {
        (void)snprintf(out, out_len, "-");
    }
}

int gg_status_has_fault(uint16_t raw)
{
    return (raw & GG_STAT_FAULT_MASK) != 0;
}
