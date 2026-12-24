/*
 * test_fw.c —— PC 上跑固件单元测试（不依赖 MCU / 仿真器）
 *
 *     make && ./test_fw
 *
 * 覆盖四块最容易在客户现场翻车、又最容易在 PC 上验证的逻辑：
 *   CRC-16 向量、NVM 参数读写与版本迁移、
 *   I2C 非阻塞状态机（含 NACK 重试）、低功耗状态迁移。
 */
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#include "gauge_fw.h"
#include "nvm.h"

/* ------------------------------------------------------------ 断言框架 */
static int g_checks;
static int g_fails;

#define CHECK(cond)                                                          \
    do {                                                                     \
        g_checks++;                                                          \
        if (!(cond)) {                                                       \
            g_fails++;                                                       \
            printf("    FAIL  %s:%d  %s\n", __FILE__, __LINE__, #cond);      \
        }                                                                    \
    } while (0)

static void case_begin(const char *name)
{
    printf("[CASE] %s\n", name);
}

/* ------------------------------------------------------------ 假 I2C 总线 */
typedef struct {
    uint8_t regs[256];
    uint8_t last_reg;
    int attempts;
    int writes;
    int reads;
    int fail_write;
    int fail_read;
} fake_bus_t;

static int fake_write(void *ctx, uint8_t addr, const uint8_t *buf, size_t len)
{
    fake_bus_t *fb = (fake_bus_t *)ctx;

    (void)addr;
    fb->attempts++;
    if (fb->fail_write) {
        return -1;
    }
    if (len != 1u) {
        return -2;
    }
    fb->last_reg = buf[0];
    fb->writes++;
    return 0;
}

static int fake_read(void *ctx, uint8_t addr, uint8_t *buf, size_t len)
{
    fake_bus_t *fb = (fake_bus_t *)ctx;
    size_t i;

    (void)addr;
    fb->attempts++;
    if (fb->fail_read) {
        return -1;
    }
    for (i = 0; i < len; i++) {
        buf[i] = fb->regs[(fb->last_reg + i) & 0xFFu];
    }
    fb->reads++;
    return 0;
}

static const gg_i2c_bus_t FAKE_BUS = { fake_write, fake_read };

/* ------------------------------------------------------------ 假 NVM */
typedef struct {
    uint8_t mem[NVM_BLOB_SIZE];
    int reads;
    int writes;
    int fail;
} fake_flash_t;

static void flash_init(fake_flash_t *ff)
{
    memset(ff, 0, sizeof(*ff));
    memset(ff->mem, 0xFF, sizeof(ff->mem));     /* 擦除态全 FF */
}

static int flash_read(void *ctx, uint8_t *buf, size_t len)
{
    fake_flash_t *ff = (fake_flash_t *)ctx;

    if (ff->fail || len > NVM_BLOB_SIZE) {
        return -1;
    }
    memcpy(buf, ff->mem, len);
    ff->reads++;
    return 0;
}

static int flash_write(void *ctx, const uint8_t *buf, size_t len)
{
    fake_flash_t *ff = (fake_flash_t *)ctx;

    if (ff->fail || len > NVM_BLOB_SIZE) {
        return -1;
    }
    memcpy(ff->mem, buf, len);
    ff->writes++;
    return 0;
}

static const nvm_ops_t FAKE_NVM = { flash_read, flash_write, NULL };

/* ------------------------------------------------------------ CRC */
static void test_crc16(void)
{
    static const uint8_t VECTOR[] = "123456789";

    case_begin("CRC-16/CCITT-FALSE 已知向量");
    CHECK(nvm_crc16(VECTOR, 9) == 0x29B1u);      /* 教科书向量 */
    CHECK(nvm_crc16(VECTOR, 0) == 0xFFFFu);      /* 初值 */
    CHECK(nvm_crc16(NULL, 3) == 0xFFFFu);        /* 空指针保护 */
    CHECK(nvm_crc16(VECTOR, 9) == nvm_crc16(VECTOR, 9));
    CHECK(nvm_crc16(VECTOR, 8) != nvm_crc16(VECTOR, 9));
}

/* ------------------------------------------------------------ NVM */
static void test_nvm_roundtrip(void)
{
    fake_flash_t ff;
    nvm_params_t in;
    nvm_params_t out;
    nvm_ops_t ops = FAKE_NVM;
    int migrated = -1;

    case_begin("NVM 参数写入 / 读回");
    flash_init(&ff);
    ops.ctx = &ff;
    nvm_params_default(&in);
    in.design_mah = 3350u;
    in.cur_offset_ma = -12;
    in.cur_gain_q12 = 4016u;
    in.volt_gain_q12 = 4059u;
    in.flags = 0x0002u;

    CHECK(nvm_save(&ops, &in) == GG_OK);
    CHECK(ff.writes == 1);
    CHECK(nvm_load(&ops, &out, &migrated) == GG_OK);
    CHECK(migrated == 0);
    CHECK(out.version == NVM_VERSION);
    CHECK(out.design_mah == 3350u);
    CHECK(out.cur_offset_ma == -12);
    CHECK(out.cur_gain_q12 == 4016u);
    CHECK(out.volt_gain_q12 == 4059u);
    CHECK(out.flags == 0x0002u);
    CHECK(memcmp(ff.mem, "GG", 2) == 0);          /* magic 小端 */
}

static void test_nvm_corrupt(void)
{
    fake_flash_t ff;
    nvm_params_t p;
    nvm_ops_t ops = FAKE_NVM;
    int migrated = 0;

    case_begin("NVM 掉电写坏：CRC 失败回退默认值");
    flash_init(&ff);
    ops.ctx = &ff;
    nvm_params_default(&p);
    p.design_mah = 4200u;
    CHECK(nvm_save(&ops, &p) == GG_OK);

    ff.mem[5] ^= 0x01u;                             /* 模拟一位翻转 */
    memset(&p, 0, sizeof(p));
    CHECK(nvm_load(&ops, &p, &migrated) == GG_ERR_CRC);
    CHECK(p.design_mah == 3000u);                   /* 已回退默认值 */
    CHECK(nvm_decode(ff.mem, &p, NULL) == GG_ERR_CRC);

    ff.mem[0] = 0x00u;                              /* magic 被擦掉 */
    CHECK(nvm_decode(ff.mem, &p, NULL) == GG_ERR_NVM);
}

static void test_nvm_migration(void)
{
    fake_flash_t ff;
    nvm_params_t p;
    nvm_ops_t ops = FAKE_NVM;
    int migrated = 0;
    uint8_t blob[NVM_BLOB_SIZE];
    uint16_t crc;

    case_begin("NVM 版本迁移：v1 参数升级到 v2");
    flash_init(&ff);
    ops.ctx = &ff;
    nvm_params_default(&p);
    p.design_mah = 3000u;
    p.flags = 0x0002u;

    nvm_encode(&p, blob);
    blob[2] = 1u;                                   /* 改成 v1 老参数 */
    blob[3] = 0u;
    blob[12] = 0u;                                  /* v1 没有 flags 字段 */
    blob[13] = 0u;
    crc = nvm_crc16(blob, NVM_CRC_SPAN);
    blob[30] = (uint8_t)(crc & 0xFFu);
    blob[31] = (uint8_t)(crc >> 8);
    memcpy(ff.mem, blob, NVM_BLOB_SIZE);

    CHECK(nvm_load(&ops, &p, &migrated) == GG_OK);
    CHECK(migrated == 1);
    CHECK(p.version == NVM_VERSION);
    CHECK(p.flags == 0u);
    CHECK(p.design_mah == 3000u);

    blob[2] = 9u;                                   /* 未来版本：拒绝 */
    blob[30] = (uint8_t)(nvm_crc16(blob, NVM_CRC_SPAN) & 0xFFu);
    blob[31] = (uint8_t)(nvm_crc16(blob, NVM_CRC_SPAN) >> 8);
    memcpy(ff.mem, blob, NVM_BLOB_SIZE);
    CHECK(nvm_load(&ops, &p, NULL) == GG_ERR_NVM);
}

static void test_nvm_validate(void)
{
    nvm_params_t p;

    case_begin("NVM 参数范围校验");
    nvm_params_default(&p);
    CHECK(nvm_validate(&p) == GG_OK);
    p.design_mah = 50u;
    CHECK(nvm_validate(&p) == GG_ERR_PARAM);
    p.design_mah = 3000u;
    p.cur_offset_ma = 2500;
    CHECK(nvm_validate(&p) == GG_ERR_PARAM);
    p.cur_offset_ma = 0;
    p.cur_gain_q12 = 0u;
    CHECK(nvm_validate(&p) == GG_ERR_PARAM);
    CHECK(nvm_validate(NULL) == GG_ERR_PARAM);
}

/* ------------------------------------------------------------ I2C 状态机 */
static void test_i2c_flow(void)
{
    fake_bus_t fb;
    gg_i2c_sm_t sm;
    uint8_t rx[2] = { 0, 0 };
    int prev_ops;
    int steps = 0;

    case_begin("I2C 非阻塞状态机：逐步推进到 DONE");
    memset(&fb, 0, sizeof(fb));
    fb.regs[0x06] = 0x7Bu;      /* 3963 mV 低字节 */
    fb.regs[0x07] = 0x0Fu;      /* 高字节 */
    gg_i2c_init(&sm, &FAKE_BUS, &fb, 0x0B);

    CHECK(sm.state == GG_I2C_IDLE);
    CHECK(gg_i2c_read_reg_start(&sm, 0x06, rx, 2) == GG_OK);
    CHECK(sm.state == GG_I2C_START);
    CHECK(gg_i2c_read_reg_start(&sm, 0x06, rx, 2) == GG_ERR_STATE);

    /* 每次 step 最多一次总线操作，且不能一步做完 */
    while (sm.state != GG_I2C_DONE && sm.state != GG_I2C_ERROR && steps < 16) {
        prev_ops = fb.attempts;
        (void)gg_i2c_step(&sm);
        steps++;
        CHECK(fb.attempts - prev_ops <= 1);
        if (steps == 1) {
            CHECK(sm.state != GG_I2C_DONE);
        }
    }
    CHECK(sm.state == GG_I2C_DONE);
    CHECK(steps <= 8);                          /* 状态机没有死循环 */
    CHECK(fb.writes == 1);
    CHECK(fb.reads == 1);
    CHECK(rx[0] == 0x7Bu);
    CHECK(rx[1] == 0x0Fu);
    CHECK((uint16_t)(rx[0] | ((uint16_t)rx[1] << 8)) == 3963u);
    printf("    状态推进 %d 步，总线操作 %d 次，读出 0x%04X (%u mV)\n",
           steps, fb.attempts,
           (unsigned)(rx[0] | ((unsigned)rx[1] << 8)),
           (unsigned)(rx[0] | ((unsigned)rx[1] << 8)));
}

static void test_i2c_nack(void)
{
    fake_bus_t fb;
    gg_i2c_sm_t sm;
    uint8_t rx[1] = { 0 };

    case_begin("I2C NACK：重试用尽后返回错误，不阻塞主循环");
    memset(&fb, 0, sizeof(fb));
    fb.fail_write = 1;
    gg_i2c_init(&sm, &FAKE_BUS, &fb, 0x0B);
    CHECK(sm.retries == 2);
    CHECK(gg_i2c_read_reg_start(&sm, 0x06, rx, 1) == GG_OK);
    CHECK(gg_i2c_poll(&sm) == GG_ERR_NACK);
    CHECK(sm.state == GG_I2C_ERROR);
    CHECK(fb.attempts == 3);                    /* 首次 + 2 次重试 */
    CHECK(sm.last_error != NULL);

    fb.fail_write = 0;
    fb.fail_read = 0;
    gg_i2c_reset(&sm);
    CHECK(sm.state == GG_I2C_IDLE);
    CHECK(gg_i2c_read_reg_start(&sm, 0x06, rx, 1) == GG_OK);
    CHECK(gg_i2c_poll(&sm) == 1);
    CHECK(gg_i2c_state_name(sm.state) != NULL);
}

/* ------------------------------------------------------------ 低功耗 */
static void test_low_power(void)
{
    gg_pwr_t pwr;

    case_begin("低功耗状态迁移：ACTIVE -> IDLE -> SLEEP -> SHIP");
    gg_pwr_init(&pwr);
    CHECK(pwr.state == GG_PWR_ACTIVE);
    CHECK(gg_pwr_tick(&pwr, 50) == (int)GG_PWR_ACTIVE);
    CHECK(gg_pwr_tick(&pwr, 99) == (int)GG_PWR_ACTIVE);
    CHECK(gg_pwr_tick(&pwr, 100) == (int)GG_PWR_IDLE);
    CHECK(gg_pwr_tick(&pwr, 500) == (int)GG_PWR_IDLE);
    CHECK(gg_pwr_tick(&pwr, 1000) == (int)GG_PWR_SLEEP);
    CHECK(gg_pwr_ship(&pwr) == GG_OK);
    CHECK(pwr.state == GG_PWR_SHIP);
    CHECK(gg_pwr_wake(&pwr, 2000) == GG_ERR_STATE);      /* ship 需插充电器 */
    CHECK(gg_pwr_ship(&pwr) == GG_ERR_STATE);
    CHECK(gg_pwr_tick(&pwr, 9000) == (int)GG_PWR_SHIP);

    /* 新对象：活动唤醒路径 */
    gg_pwr_init(&pwr);
    CHECK(gg_pwr_tick(&pwr, 100) == (int)GG_PWR_IDLE);
    gg_pwr_activity(&pwr, 150);                          /* 有效活动 */
    CHECK(pwr.state == GG_PWR_ACTIVE);
    CHECK(gg_pwr_wake(&pwr, 160) == 0);                  /* 本来就醒着 */
    CHECK(gg_pwr_ship(&pwr) == GG_ERR_STATE);            /* ACTIVE 不许 ship */
    CHECK(gg_pwr_sleep(&pwr) == GG_OK);
    CHECK(pwr.state == GG_PWR_SLEEP);
    CHECK(gg_pwr_wake(&pwr, 200) == 1);
    CHECK(pwr.transitions >= 4);
    CHECK(strcmp(gg_pwr_state_name((gg_pwr_state_t)pwr.state), "ACTIVE") == 0);
    CHECK(gg_pwr_sleep(NULL) == GG_ERR_PARAM);
}

/* ------------------------------------------------------------ 状态位 */
static void test_status_bits(void)
{
    char text[32];
    uint16_t raw;

    case_begin("BatteryStatus 位解码");
    raw = (uint16_t)(GG_STAT_DSG | GG_STAT_REST);
    gg_status_decode(raw, text, sizeof(text));
    CHECK(strcmp(text, "DSG|REST") == 0);
    CHECK(gg_status_has_fault(raw) == 0);

    raw = (uint16_t)(GG_STAT_DSG | GG_STAT_UV | GG_STAT_BATLOW);
    gg_status_decode(raw, text, sizeof(text));
    CHECK(strcmp(text, "UV|DSG|BATLOW") == 0);
    CHECK(gg_status_has_fault(raw) == 1);

    gg_status_decode(0u, text, sizeof(text));
    CHECK(strcmp(text, "-") == 0);

    gg_status_decode((uint16_t)(GG_STAT_DSG | GG_STAT_REST), text, 5);
    CHECK(strlen(text) <= 4);                   /* 缓冲区小也不越界 */

    raw = 0xFFFFu;
    {
        char big[64];
        gg_status_decode(raw, big, sizeof(big));
        CHECK(strcmp(big, "OV|UV|OC|CHG|DSG|OTD|UTC|INIT|BATLOW|REST") == 0);
    }
}

/* ------------------------------------------------------------ main */
int main(void)
{
    printf("=========================================================\n");
    printf(" GaugeGas firmware unit tests (host build)\n");
    printf(" blob=%u bytes, params=%u bytes\n",
           (unsigned)NVM_BLOB_SIZE, (unsigned)sizeof(nvm_params_t));
    printf("=========================================================\n");

    test_crc16();
    test_nvm_roundtrip();
    test_nvm_corrupt();
    test_nvm_migration();
    test_nvm_validate();
    test_i2c_flow();
    test_i2c_nack();
    test_low_power();
    test_status_bits();

    printf("---------------------------------------------------------\n");
    printf(" checks=%d failed=%d\n", g_checks, g_fails);
    if (g_fails == 0) {
        printf(" [PASS] all tests passed\n");
        return 0;
    }
    printf(" [FAIL] %d check(s) failed\n", g_fails);
    return 1;
}
