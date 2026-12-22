/*
 * nvm.c —— 参数区编码 / 解码 / CRC / 版本迁移
 *
 * 所有多字节字段手动按小端拼装，不直接 memcpy 结构体：
 * 编译器可能插填充字节，结构体直存会导致「同一份固件换编译器就读不出参数」。
 */
#include "nvm.h"

#include <string.h>

/* ------------------------------------------------------------ 小端工具 */
static void put_u16(uint8_t *p, uint16_t v)
{
    p[0] = (uint8_t)(v & 0xFFu);
    p[1] = (uint8_t)((v >> 8) & 0xFFu);
}

static uint16_t get_u16(const uint8_t *p)
{
    return (uint16_t)((uint16_t)p[0] | ((uint16_t)p[1] << 8));
}

/* ------------------------------------------------------------ CRC-16 */
uint16_t nvm_crc16(const uint8_t *data, size_t len)
{
    uint16_t crc = 0xFFFFu;   /* CRC-16/CCITT-FALSE：poly 0x1021，无反射 */
    size_t i;
    int bit;

    if (data == NULL) {
        return crc;
    }
    for (i = 0; i < len; i++) {
        crc ^= (uint16_t)((uint16_t)data[i] << 8);
        for (bit = 0; bit < 8; bit++) {
            if ((crc & 0x8000u) != 0u) {
                crc = (uint16_t)((uint16_t)(crc << 1) ^ 0x1021u);
            } else {
                crc = (uint16_t)(crc << 1);
            }
        }
    }
    return crc;
}

/* ------------------------------------------------------------ 默认值与校验 */
void nvm_params_default(nvm_params_t *p)
{
    if (p == NULL) {
        return;
    }
    p->version = NVM_VERSION;
    p->design_mah = 3000u;
    p->cur_offset_ma = 0;
    p->cur_gain_q12 = 4096u;    /* 1.0 倍 */
    p->volt_gain_q12 = 4096u;
    p->flags = 0x0002u;         /* 默认允许 ship */
}

int nvm_validate(const nvm_params_t *p)
{
    if (p == NULL) {
        return GG_ERR_PARAM;
    }
    if (p->design_mah < 100u || p->design_mah > 20000u) {
        return GG_ERR_PARAM;
    }
    if (p->cur_offset_ma < -2000 || p->cur_offset_ma > 2000) {
        return GG_ERR_PARAM;
    }
    if (p->cur_gain_q12 == 0u || p->volt_gain_q12 == 0u) {
        return GG_ERR_PARAM;
    }
    if (p->flags & 0xFFFCu) {
        return GG_ERR_PARAM;    /* 未定义的 flag 位必须为 0 */
    }
    return GG_OK;
}

/* ------------------------------------------------------------ 编解码 */
void nvm_encode(const nvm_params_t *p, uint8_t out[NVM_BLOB_SIZE])
{
    if (out == NULL) {
        return;
    }
    memset(out, 0, NVM_BLOB_SIZE);
    if (p == NULL) {
        return;
    }
    put_u16(out + 0, NVM_MAGIC);
    put_u16(out + 2, (uint16_t)NVM_VERSION);
    put_u16(out + 4, p->design_mah);
    put_u16(out + 6, (uint16_t)p->cur_offset_ma);
    put_u16(out + 8, p->cur_gain_q12);
    put_u16(out + 10, p->volt_gain_q12);
    put_u16(out + 12, p->flags);
    put_u16(out + NVM_CRC_SPAN, nvm_crc16(out, NVM_CRC_SPAN));
}

int nvm_decode(const uint8_t in[NVM_BLOB_SIZE], nvm_params_t *p,
               int *migrated)
{
    uint16_t version;
    uint16_t stored_crc;
    uint16_t calc_crc;

    if (migrated != NULL) {
        *migrated = 0;
    }
    if (in == NULL || p == NULL) {
        return GG_ERR_PARAM;
    }
    if (get_u16(in + 0) != NVM_MAGIC) {
        return GG_ERR_NVM;                    /* 不是参数区，别乱读 */
    }
    stored_crc = get_u16(in + NVM_CRC_SPAN);
    calc_crc = nvm_crc16(in, NVM_CRC_SPAN);
    if (stored_crc != calc_crc) {
        return GG_ERR_CRC;                    /* 掉电写坏 / 位翻转 */
    }
    version = get_u16(in + 2);
    if (version != NVM_LEGACY_VERSION && version != (uint16_t)NVM_VERSION) {
        return GG_ERR_NVM;                    /* 未来版本：拒绝降级使用 */
    }

    p->version = (uint16_t)NVM_VERSION;
    p->design_mah = get_u16(in + 4);
    p->cur_offset_ma = (int16_t)get_u16(in + 6);
    p->cur_gain_q12 = get_u16(in + 8);
    p->volt_gain_q12 = get_u16(in + 10);
    p->flags = (version == NVM_LEGACY_VERSION) ? 0u : get_u16(in + 12);
    if (migrated != NULL && version == NVM_LEGACY_VERSION) {
        *migrated = 1;    /* 老参数可用，但调用者应尽快回写新版本 */
    }
    return nvm_validate(p);
}

/* ------------------------------------------------------------ 存取 */
int nvm_save(const nvm_ops_t *ops, const nvm_params_t *p)
{
    uint8_t blob[NVM_BLOB_SIZE];
    int rc;

    if (ops == NULL || ops->write == NULL) {
        return GG_ERR_PARAM;
    }
    rc = nvm_validate(p);
    if (rc != GG_OK) {
        return rc;
    }
    nvm_encode(p, blob);
    if (ops->write(ops->ctx, blob, sizeof(blob)) != 0) {
        return GG_ERR_NVM;
    }
    return GG_OK;
}

int nvm_load(const nvm_ops_t *ops, nvm_params_t *p, int *migrated)
{
    uint8_t blob[NVM_BLOB_SIZE];
    int rc;

    if (ops == NULL || ops->read == NULL || p == NULL) {
        return GG_ERR_PARAM;
    }
    memset(blob, 0xFF, sizeof(blob));   /* 擦除态：全 FF */
    if (ops->read(ops->ctx, blob, sizeof(blob)) != 0) {
        return GG_ERR_NVM;
    }
    rc = nvm_decode(blob, p, migrated);
    if (rc != GG_OK) {
        nvm_params_default(p);          /* 失败回退默认值，保证能开机 */
    }
    return rc;
}
