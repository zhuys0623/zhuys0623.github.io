/*
 * nvm.h —— 参数区（NVM / Data Flash）存取与版本迁移
 *
 * 电量计的量产参数（设计容量、校准系数、功能开关）必须断电不丢，
 * 又不能因为掉电写坏而变砖，所以参数区固定做三件事：
 *   1. 固定长度块 + magic，先判断「这是不是我们的参数」
 *   2. CRC-16 校验，判断「内容是不是完整」
 *   3. 版本号 + 迁移函数，判断「老固件写的参数新固件能不能用」
 *
 * 布局（32 字节，小端）：
 *   [0..1]  magic 0x4747 ("GG")   [2..3]  version
 *   [4..5]  design_mah            [6..7]  cur_offset_ma (int16)
 *   [8..9]  cur_gain_q12          [10..11] volt_gain_q12
 *   [12..13] flags                [14..29] 保留（写 0）
 *   [30..31] CRC-16/CCITT-FALSE，覆盖 [0..29]
 */
#ifndef NVM_H
#define NVM_H

#include <stddef.h>
#include <stdint.h>

#include "gauge_fw.h"   /* 复用 gg_err_t 错误码 */

#ifdef __cplusplus
extern "C" {
#endif

#define NVM_MAGIC          0x4747u
#define NVM_VERSION        2u
#define NVM_LEGACY_VERSION 1u
#define NVM_BLOB_SIZE      32u
#define NVM_CRC_SPAN       30u

/* 参数结构：字段与 blob 一一对应，增字段必须升版本并写迁移 */
typedef struct {
    uint16_t version;
    uint16_t design_mah;      /* 设计容量，100..20000 mAh */
    int16_t  cur_offset_ma;   /* 电流校准失调，-2000..2000 */
    uint16_t cur_gain_q12;    /* 电流增益，Q12 */
    uint16_t volt_gain_q12;   /* 电压增益，Q12 */
    uint16_t flags;           /* bit0: 低温充电禁止；bit1: ship 允许 */
} nvm_params_t;

/* 存储抽象：真实固件是 flash 读/写，测试里是内存数组 */
typedef struct {
    int (*read)(void *ctx, uint8_t *buf, size_t len);
    int (*write)(void *ctx, const uint8_t *buf, size_t len);
    void *ctx;
} nvm_ops_t;

void nvm_params_default(nvm_params_t *p);
int nvm_validate(const nvm_params_t *p);

uint16_t nvm_crc16(const uint8_t *data, size_t len);

void nvm_encode(const nvm_params_t *p, uint8_t out[NVM_BLOB_SIZE]);
int nvm_decode(const uint8_t in[NVM_BLOB_SIZE], nvm_params_t *p,
               int *migrated);

int nvm_save(const nvm_ops_t *ops, const nvm_params_t *p);
int nvm_load(const nvm_ops_t *ops, nvm_params_t *p, int *migrated);

#ifdef __cplusplus
}
#endif

#endif /* NVM_H */
