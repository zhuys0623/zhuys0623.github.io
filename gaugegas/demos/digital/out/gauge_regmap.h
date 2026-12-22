/* --------------------------------------------------------------------------
 * gauge_regmap.h —— 由 demos/digital/regmap_gen.py 从 regmap.csv 自动生成
 * 请勿手工编辑；改映射表后重新运行：python demos/digital/regmap_gen.py
 * -------------------------------------------------------------------------- */
#ifndef GAUGE_REGMAP_H
#define GAUGE_REGMAP_H

#include <stdint.h>

/* 寄存器地址（8 位 SMBus 命令码） */
#define GAUGE_REG_CONTROL        0x00u  /* 16 位 RW，计量引擎使能 */
#define GAUGE_REG_STATUS         0x02u  /* 16 位 W1C，上电复位标志 */
#define GAUGE_REG_FLAGS          0x04u  /* 16 位 RO，放电中 */
#define GAUGE_REG_VOLTAGE        0x06u  /* 16 位 RO，电芯电压 mV */
#define GAUGE_REG_CURRENT        0x08u  /* 16 位 RO，电流 mA 有符号 */
#define GAUGE_REG_TEMPERATURE    0x0Au  /* 16 位 RO，温度 0.1K */
#define GAUGE_REG_SOC            0x0Cu  /* 16 位 RO，相对 SOC 百分比 */
#define GAUGE_REG_REM_CAP        0x0Eu  /* 16 位 RO，剩余容量 mAh */
#define GAUGE_REG_FULL_CAP       0x10u  /* 16 位 RO，满充容量 mAh */
#define GAUGE_REG_CYCLE_CNT      0x12u  /* 16 位 RO，循环次数 */
#define GAUGE_REG_SOH            0x14u  /* 16 位 RO，健康度百分比 */
#define GAUGE_REG_PROTECT_CFG    0x16u  /* 16 位 RW，过压保护使能 */
#define GAUGE_REG_OV_THRESH      0x18u  /* 16 位 RW，过压门限 mV */
#define GAUGE_REG_UV_THRESH      0x1Au  /* 16 位 RW，欠压门限 mV */
#define GAUGE_REG_OC_THRESH      0x1Cu  /* 16 位 RW，过流门限 mA */
#define GAUGE_REG_ALERT_MASK     0x1Eu  /* 16 位 RW，ALERT 屏蔽位 */
#define GAUGE_REG_ALERT_STATUS   0x20u  /* 16 位 W1C，过压告警 */
#define GAUGE_REG_COMMAND        0x22u  /* 16 位 WO，加封 */
#define GAUGE_REG_DEVICE_TYPE    0x24u  /* 16 位 RO，器件型号 */
#define GAUGE_REG_FW_VERSION     0x26u  /* 16 位 RO，固件版本 */
#define GAUGE_REG_HW_VERSION     0x28u  /* 16 位 RO，硬件版本 */
#define GAUGE_REG_TRIM_OFFSET    0x2Au  /* 8 位 RW，电流失调微调码 */

#define GAUGE_REG_COUNT   22u
#define GAUGE_FIELD_COUNT 44u

/* 访问类型：ro=只读，rw=读写，wo=只写，w1c=写 1 清零 */
typedef enum {
    GAUGE_ACC_RO  = 0,
    GAUGE_ACC_RW  = 1,
    GAUGE_ACC_WO  = 2,
    GAUGE_ACC_W1C = 3
} gauge_acc_t;

/* 字段移位与掩码；写入前先用 & 清位，再 | 入新值 */
#define GAUGE_CONTROL_GAUGE_EN_SHIFT 0u
#define GAUGE_CONTROL_GAUGE_EN_MASK  0x0001u  /* [0:0] 计量引擎使能 */
#define GAUGE_CONTROL_GAUGE_EN_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_CONTROL_GAUGE_EN_MASK) | \
     (((uint16_t)(val) << GAUGE_CONTROL_GAUGE_EN_SHIFT) & GAUGE_CONTROL_GAUGE_EN_MASK)))
#define GAUGE_CONTROL_ADC_START_SHIFT 1u
#define GAUGE_CONTROL_ADC_START_MASK  0x0002u  /* [1:1] ADC 单次启动自清零 */
#define GAUGE_CONTROL_ADC_START_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_CONTROL_ADC_START_MASK) | \
     (((uint16_t)(val) << GAUGE_CONTROL_ADC_START_SHIFT) & GAUGE_CONTROL_ADC_START_MASK)))
#define GAUGE_CONTROL_SLEEP_EN_SHIFT 2u
#define GAUGE_CONTROL_SLEEP_EN_MASK  0x0004u  /* [2:2] 允许进入 SLEEP */
#define GAUGE_CONTROL_SLEEP_EN_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_CONTROL_SLEEP_EN_MASK) | \
     (((uint16_t)(val) << GAUGE_CONTROL_SLEEP_EN_SHIFT) & GAUGE_CONTROL_SLEEP_EN_MASK)))
#define GAUGE_CONTROL_SHIP_EN_SHIFT 3u
#define GAUGE_CONTROL_SHIP_EN_MASK  0x0008u  /* [3:3] 运输模式使能 */
#define GAUGE_CONTROL_SHIP_EN_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_CONTROL_SHIP_EN_MASK) | \
     (((uint16_t)(val) << GAUGE_CONTROL_SHIP_EN_SHIFT) & GAUGE_CONTROL_SHIP_EN_MASK)))
#define GAUGE_CONTROL_ALERT_EN_SHIFT 4u
#define GAUGE_CONTROL_ALERT_EN_MASK  0x0010u  /* [4:4] ALERT 引脚使能 */
#define GAUGE_CONTROL_ALERT_EN_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_CONTROL_ALERT_EN_MASK) | \
     (((uint16_t)(val) << GAUGE_CONTROL_ALERT_EN_SHIFT) & GAUGE_CONTROL_ALERT_EN_MASK)))
#define GAUGE_STATUS_POR_SHIFT 0u
#define GAUGE_STATUS_POR_MASK  0x0001u  /* [0:0] 上电复位标志 */
#define GAUGE_STATUS_POR_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_STATUS_POR_MASK) | \
     (((uint16_t)(val) << GAUGE_STATUS_POR_SHIFT) & GAUGE_STATUS_POR_MASK)))
#define GAUGE_STATUS_OV_SHIFT 1u
#define GAUGE_STATUS_OV_MASK  0x0002u  /* [1:1] 过压事件 */
#define GAUGE_STATUS_OV_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_STATUS_OV_MASK) | \
     (((uint16_t)(val) << GAUGE_STATUS_OV_SHIFT) & GAUGE_STATUS_OV_MASK)))
#define GAUGE_STATUS_UV_SHIFT 2u
#define GAUGE_STATUS_UV_MASK  0x0004u  /* [2:2] 欠压事件 */
#define GAUGE_STATUS_UV_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_STATUS_UV_MASK) | \
     (((uint16_t)(val) << GAUGE_STATUS_UV_SHIFT) & GAUGE_STATUS_UV_MASK)))
#define GAUGE_STATUS_OC_SHIFT 3u
#define GAUGE_STATUS_OC_MASK  0x0008u  /* [3:3] 过流事件 */
#define GAUGE_STATUS_OC_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_STATUS_OC_MASK) | \
     (((uint16_t)(val) << GAUGE_STATUS_OC_SHIFT) & GAUGE_STATUS_OC_MASK)))
#define GAUGE_STATUS_OT_SHIFT 4u
#define GAUGE_STATUS_OT_MASK  0x0010u  /* [4:4] 过温事件 */
#define GAUGE_STATUS_OT_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_STATUS_OT_MASK) | \
     (((uint16_t)(val) << GAUGE_STATUS_OT_SHIFT) & GAUGE_STATUS_OT_MASK)))
#define GAUGE_STATUS_COMM_ERR_SHIFT 5u
#define GAUGE_STATUS_COMM_ERR_MASK  0x0020u  /* [5:5] I2C 通信错误 */
#define GAUGE_STATUS_COMM_ERR_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_STATUS_COMM_ERR_MASK) | \
     (((uint16_t)(val) << GAUGE_STATUS_COMM_ERR_SHIFT) & GAUGE_STATUS_COMM_ERR_MASK)))
#define GAUGE_FLAGS_DSG_SHIFT 0u
#define GAUGE_FLAGS_DSG_MASK  0x0001u  /* [0:0] 放电中 */
#define GAUGE_FLAGS_DSG_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_FLAGS_DSG_MASK) | \
     (((uint16_t)(val) << GAUGE_FLAGS_DSG_SHIFT) & GAUGE_FLAGS_DSG_MASK)))
#define GAUGE_FLAGS_CHG_SHIFT 1u
#define GAUGE_FLAGS_CHG_MASK  0x0002u  /* [1:1] 充电中 */
#define GAUGE_FLAGS_CHG_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_FLAGS_CHG_MASK) | \
     (((uint16_t)(val) << GAUGE_FLAGS_CHG_SHIFT) & GAUGE_FLAGS_CHG_MASK)))
#define GAUGE_FLAGS_FC_SHIFT 2u
#define GAUGE_FLAGS_FC_MASK  0x0004u  /* [2:2] 满充 */
#define GAUGE_FLAGS_FC_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_FLAGS_FC_MASK) | \
     (((uint16_t)(val) << GAUGE_FLAGS_FC_SHIFT) & GAUGE_FLAGS_FC_MASK)))
#define GAUGE_FLAGS_FD_SHIFT 3u
#define GAUGE_FLAGS_FD_MASK  0x0008u  /* [3:3] 放空 */
#define GAUGE_FLAGS_FD_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_FLAGS_FD_MASK) | \
     (((uint16_t)(val) << GAUGE_FLAGS_FD_SHIFT) & GAUGE_FLAGS_FD_MASK)))
#define GAUGE_FLAGS_SLEEP_SHIFT 4u
#define GAUGE_FLAGS_SLEEP_MASK  0x0010u  /* [4:4] 睡眠中 */
#define GAUGE_FLAGS_SLEEP_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_FLAGS_SLEEP_MASK) | \
     (((uint16_t)(val) << GAUGE_FLAGS_SLEEP_SHIFT) & GAUGE_FLAGS_SLEEP_MASK)))
#define GAUGE_VOLTAGE_CELL_MV_SHIFT 0u
#define GAUGE_VOLTAGE_CELL_MV_MASK  0xFFFFu  /* [15:0] 电芯电压 mV */
#define GAUGE_VOLTAGE_CELL_MV_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_VOLTAGE_CELL_MV_MASK) | \
     (((uint16_t)(val) << GAUGE_VOLTAGE_CELL_MV_SHIFT) & GAUGE_VOLTAGE_CELL_MV_MASK)))
#define GAUGE_CURRENT_CURR_MA_SHIFT 0u
#define GAUGE_CURRENT_CURR_MA_MASK  0xFFFFu  /* [15:0] 电流 mA 有符号 */
#define GAUGE_CURRENT_CURR_MA_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_CURRENT_CURR_MA_MASK) | \
     (((uint16_t)(val) << GAUGE_CURRENT_CURR_MA_SHIFT) & GAUGE_CURRENT_CURR_MA_MASK)))
#define GAUGE_TEMPERATURE_TEMP_0K1_SHIFT 0u
#define GAUGE_TEMPERATURE_TEMP_0K1_MASK  0xFFFFu  /* [15:0] 温度 0.1K */
#define GAUGE_TEMPERATURE_TEMP_0K1_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_TEMPERATURE_TEMP_0K1_MASK) | \
     (((uint16_t)(val) << GAUGE_TEMPERATURE_TEMP_0K1_SHIFT) & GAUGE_TEMPERATURE_TEMP_0K1_MASK)))
#define GAUGE_SOC_SOC_PCT_SHIFT 0u
#define GAUGE_SOC_SOC_PCT_MASK  0xFFFFu  /* [15:0] 相对 SOC 百分比 */
#define GAUGE_SOC_SOC_PCT_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_SOC_SOC_PCT_MASK) | \
     (((uint16_t)(val) << GAUGE_SOC_SOC_PCT_SHIFT) & GAUGE_SOC_SOC_PCT_MASK)))
#define GAUGE_REM_CAP_RM_MAH_SHIFT 0u
#define GAUGE_REM_CAP_RM_MAH_MASK  0xFFFFu  /* [15:0] 剩余容量 mAh */
#define GAUGE_REM_CAP_RM_MAH_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_REM_CAP_RM_MAH_MASK) | \
     (((uint16_t)(val) << GAUGE_REM_CAP_RM_MAH_SHIFT) & GAUGE_REM_CAP_RM_MAH_MASK)))
#define GAUGE_FULL_CAP_FCC_MAH_SHIFT 0u
#define GAUGE_FULL_CAP_FCC_MAH_MASK  0xFFFFu  /* [15:0] 满充容量 mAh */
#define GAUGE_FULL_CAP_FCC_MAH_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_FULL_CAP_FCC_MAH_MASK) | \
     (((uint16_t)(val) << GAUGE_FULL_CAP_FCC_MAH_SHIFT) & GAUGE_FULL_CAP_FCC_MAH_MASK)))
#define GAUGE_CYCLE_CNT_CYCLES_SHIFT 0u
#define GAUGE_CYCLE_CNT_CYCLES_MASK  0xFFFFu  /* [15:0] 循环次数 */
#define GAUGE_CYCLE_CNT_CYCLES_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_CYCLE_CNT_CYCLES_MASK) | \
     (((uint16_t)(val) << GAUGE_CYCLE_CNT_CYCLES_SHIFT) & GAUGE_CYCLE_CNT_CYCLES_MASK)))
#define GAUGE_SOH_SOH_PCT_SHIFT 0u
#define GAUGE_SOH_SOH_PCT_MASK  0xFFFFu  /* [15:0] 健康度百分比 */
#define GAUGE_SOH_SOH_PCT_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_SOH_SOH_PCT_MASK) | \
     (((uint16_t)(val) << GAUGE_SOH_SOH_PCT_SHIFT) & GAUGE_SOH_SOH_PCT_MASK)))
#define GAUGE_PROTECT_CFG_OV_EN_SHIFT 0u
#define GAUGE_PROTECT_CFG_OV_EN_MASK  0x0001u  /* [0:0] 过压保护使能 */
#define GAUGE_PROTECT_CFG_OV_EN_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_PROTECT_CFG_OV_EN_MASK) | \
     (((uint16_t)(val) << GAUGE_PROTECT_CFG_OV_EN_SHIFT) & GAUGE_PROTECT_CFG_OV_EN_MASK)))
#define GAUGE_PROTECT_CFG_UV_EN_SHIFT 1u
#define GAUGE_PROTECT_CFG_UV_EN_MASK  0x0002u  /* [1:1] 欠压保护使能 */
#define GAUGE_PROTECT_CFG_UV_EN_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_PROTECT_CFG_UV_EN_MASK) | \
     (((uint16_t)(val) << GAUGE_PROTECT_CFG_UV_EN_SHIFT) & GAUGE_PROTECT_CFG_UV_EN_MASK)))
#define GAUGE_PROTECT_CFG_OC_EN_SHIFT 2u
#define GAUGE_PROTECT_CFG_OC_EN_MASK  0x0004u  /* [2:2] 过流保护使能 */
#define GAUGE_PROTECT_CFG_OC_EN_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_PROTECT_CFG_OC_EN_MASK) | \
     (((uint16_t)(val) << GAUGE_PROTECT_CFG_OC_EN_SHIFT) & GAUGE_PROTECT_CFG_OC_EN_MASK)))
#define GAUGE_PROTECT_CFG_SC_EN_SHIFT 3u
#define GAUGE_PROTECT_CFG_SC_EN_MASK  0x0008u  /* [3:3] 短路保护使能 */
#define GAUGE_PROTECT_CFG_SC_EN_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_PROTECT_CFG_SC_EN_MASK) | \
     (((uint16_t)(val) << GAUGE_PROTECT_CFG_SC_EN_SHIFT) & GAUGE_PROTECT_CFG_SC_EN_MASK)))
#define GAUGE_PROTECT_CFG_OT_EN_SHIFT 4u
#define GAUGE_PROTECT_CFG_OT_EN_MASK  0x0010u  /* [4:4] 过温保护使能 */
#define GAUGE_PROTECT_CFG_OT_EN_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_PROTECT_CFG_OT_EN_MASK) | \
     (((uint16_t)(val) << GAUGE_PROTECT_CFG_OT_EN_SHIFT) & GAUGE_PROTECT_CFG_OT_EN_MASK)))
#define GAUGE_OV_THRESH_OV_MV_SHIFT 0u
#define GAUGE_OV_THRESH_OV_MV_MASK  0xFFFFu  /* [15:0] 过压门限 mV */
#define GAUGE_OV_THRESH_OV_MV_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_OV_THRESH_OV_MV_MASK) | \
     (((uint16_t)(val) << GAUGE_OV_THRESH_OV_MV_SHIFT) & GAUGE_OV_THRESH_OV_MV_MASK)))
#define GAUGE_UV_THRESH_UV_MV_SHIFT 0u
#define GAUGE_UV_THRESH_UV_MV_MASK  0xFFFFu  /* [15:0] 欠压门限 mV */
#define GAUGE_UV_THRESH_UV_MV_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_UV_THRESH_UV_MV_MASK) | \
     (((uint16_t)(val) << GAUGE_UV_THRESH_UV_MV_SHIFT) & GAUGE_UV_THRESH_UV_MV_MASK)))
#define GAUGE_OC_THRESH_OC_MA_SHIFT 0u
#define GAUGE_OC_THRESH_OC_MA_MASK  0xFFFFu  /* [15:0] 过流门限 mA */
#define GAUGE_OC_THRESH_OC_MA_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_OC_THRESH_OC_MA_MASK) | \
     (((uint16_t)(val) << GAUGE_OC_THRESH_OC_MA_SHIFT) & GAUGE_OC_THRESH_OC_MA_MASK)))
#define GAUGE_ALERT_MASK_MASK_SHIFT 0u
#define GAUGE_ALERT_MASK_MASK_MASK  0xFFFFu  /* [15:0] ALERT 屏蔽位 */
#define GAUGE_ALERT_MASK_MASK_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_ALERT_MASK_MASK_MASK) | \
     (((uint16_t)(val) << GAUGE_ALERT_MASK_MASK_SHIFT) & GAUGE_ALERT_MASK_MASK_MASK)))
#define GAUGE_ALERT_STATUS_ALERT_OV_SHIFT 0u
#define GAUGE_ALERT_STATUS_ALERT_OV_MASK  0x0001u  /* [0:0] 过压告警 */
#define GAUGE_ALERT_STATUS_ALERT_OV_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_ALERT_STATUS_ALERT_OV_MASK) | \
     (((uint16_t)(val) << GAUGE_ALERT_STATUS_ALERT_OV_SHIFT) & GAUGE_ALERT_STATUS_ALERT_OV_MASK)))
#define GAUGE_ALERT_STATUS_ALERT_UV_SHIFT 1u
#define GAUGE_ALERT_STATUS_ALERT_UV_MASK  0x0002u  /* [1:1] 欠压告警 */
#define GAUGE_ALERT_STATUS_ALERT_UV_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_ALERT_STATUS_ALERT_UV_MASK) | \
     (((uint16_t)(val) << GAUGE_ALERT_STATUS_ALERT_UV_SHIFT) & GAUGE_ALERT_STATUS_ALERT_UV_MASK)))
#define GAUGE_ALERT_STATUS_ALERT_OC_SHIFT 2u
#define GAUGE_ALERT_STATUS_ALERT_OC_MASK  0x0004u  /* [2:2] 过流告警 */
#define GAUGE_ALERT_STATUS_ALERT_OC_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_ALERT_STATUS_ALERT_OC_MASK) | \
     (((uint16_t)(val) << GAUGE_ALERT_STATUS_ALERT_OC_SHIFT) & GAUGE_ALERT_STATUS_ALERT_OC_MASK)))
#define GAUGE_ALERT_STATUS_ALERT_OT_SHIFT 3u
#define GAUGE_ALERT_STATUS_ALERT_OT_MASK  0x0008u  /* [3:3] 过温告警 */
#define GAUGE_ALERT_STATUS_ALERT_OT_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_ALERT_STATUS_ALERT_OT_MASK) | \
     (((uint16_t)(val) << GAUGE_ALERT_STATUS_ALERT_OT_SHIFT) & GAUGE_ALERT_STATUS_ALERT_OT_MASK)))
#define GAUGE_COMMAND_SEAL_SHIFT 0u
#define GAUGE_COMMAND_SEAL_MASK  0x0001u  /* [0:0] 加封 */
#define GAUGE_COMMAND_SEAL_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_COMMAND_SEAL_MASK) | \
     (((uint16_t)(val) << GAUGE_COMMAND_SEAL_SHIFT) & GAUGE_COMMAND_SEAL_MASK)))
#define GAUGE_COMMAND_RESET_SHIFT 1u
#define GAUGE_COMMAND_RESET_MASK  0x0002u  /* [1:1] 软复位 */
#define GAUGE_COMMAND_RESET_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_COMMAND_RESET_MASK) | \
     (((uint16_t)(val) << GAUGE_COMMAND_RESET_SHIFT) & GAUGE_COMMAND_RESET_MASK)))
#define GAUGE_COMMAND_SHIP_SHIFT 2u
#define GAUGE_COMMAND_SHIP_MASK  0x0004u  /* [2:2] 进入运输模式 */
#define GAUGE_COMMAND_SHIP_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_COMMAND_SHIP_MASK) | \
     (((uint16_t)(val) << GAUGE_COMMAND_SHIP_SHIFT) & GAUGE_COMMAND_SHIP_MASK)))
#define GAUGE_DEVICE_TYPE_DEV_TYPE_SHIFT 0u
#define GAUGE_DEVICE_TYPE_DEV_TYPE_MASK  0xFFFFu  /* [15:0] 器件型号 */
#define GAUGE_DEVICE_TYPE_DEV_TYPE_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_DEVICE_TYPE_DEV_TYPE_MASK) | \
     (((uint16_t)(val) << GAUGE_DEVICE_TYPE_DEV_TYPE_SHIFT) & GAUGE_DEVICE_TYPE_DEV_TYPE_MASK)))
#define GAUGE_FW_VERSION_FW_VER_SHIFT 0u
#define GAUGE_FW_VERSION_FW_VER_MASK  0xFFFFu  /* [15:0] 固件版本 */
#define GAUGE_FW_VERSION_FW_VER_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_FW_VERSION_FW_VER_MASK) | \
     (((uint16_t)(val) << GAUGE_FW_VERSION_FW_VER_SHIFT) & GAUGE_FW_VERSION_FW_VER_MASK)))
#define GAUGE_HW_VERSION_HW_VER_SHIFT 0u
#define GAUGE_HW_VERSION_HW_VER_MASK  0xFFFFu  /* [15:0] 硬件版本 */
#define GAUGE_HW_VERSION_HW_VER_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_HW_VERSION_HW_VER_MASK) | \
     (((uint16_t)(val) << GAUGE_HW_VERSION_HW_VER_SHIFT) & GAUGE_HW_VERSION_HW_VER_MASK)))
#define GAUGE_TRIM_OFFSET_OFFSET_SHIFT 0u
#define GAUGE_TRIM_OFFSET_OFFSET_MASK  0x00FFu  /* [7:0] 电流失调微调码 */
#define GAUGE_TRIM_OFFSET_OFFSET_PREP(cur, val) \
    ((uint16_t)(((uint16_t)(cur) & (uint16_t)~GAUGE_TRIM_OFFSET_OFFSET_MASK) | \
     (((uint16_t)(val) << GAUGE_TRIM_OFFSET_OFFSET_SHIFT) & GAUGE_TRIM_OFFSET_OFFSET_MASK)))

/* 寄存器描述表：日志、自检、上位机枚举用；正式驱动请拷进 .c 文件 */
typedef struct {
    uint8_t  addr;
    uint8_t  width;
    uint8_t  access;
    uint16_t reset;
    const char *name;
} gauge_reg_desc_t;

static const gauge_reg_desc_t gauge_reg_desc[] = {
    {0x00u, 16u, GAUGE_ACC_RW, 0x0000u, "CONTROL"},
    {0x02u, 16u, GAUGE_ACC_W1C, 0x0000u, "STATUS"},
    {0x04u, 16u, GAUGE_ACC_RO, 0x0000u, "FLAGS"},
    {0x06u, 16u, GAUGE_ACC_RO, 0x0BB8u, "VOLTAGE"},
    {0x08u, 16u, GAUGE_ACC_RO, 0x0000u, "CURRENT"},
    {0x0Au, 16u, GAUGE_ACC_RO, 0x0BA5u, "TEMPERATURE"},
    {0x0Cu, 16u, GAUGE_ACC_RO, 0x0064u, "SOC"},
    {0x0Eu, 16u, GAUGE_ACC_RO, 0x0FA0u, "REM_CAP"},
    {0x10u, 16u, GAUGE_ACC_RO, 0x0FA0u, "FULL_CAP"},
    {0x12u, 16u, GAUGE_ACC_RO, 0x0000u, "CYCLE_CNT"},
    {0x14u, 16u, GAUGE_ACC_RO, 0x0064u, "SOH"},
    {0x16u, 16u, GAUGE_ACC_RW, 0x0000u, "PROTECT_CFG"},
    {0x18u, 16u, GAUGE_ACC_RW, 0x1130u, "OV_THRESH"},
    {0x1Au, 16u, GAUGE_ACC_RW, 0x0AF0u, "UV_THRESH"},
    {0x1Cu, 16u, GAUGE_ACC_RW, 0x1388u, "OC_THRESH"},
    {0x1Eu, 16u, GAUGE_ACC_RW, 0xFFFFu, "ALERT_MASK"},
    {0x20u, 16u, GAUGE_ACC_W1C, 0x0000u, "ALERT_STATUS"},
    {0x22u, 16u, GAUGE_ACC_WO, 0x0000u, "COMMAND"},
    {0x24u, 16u, GAUGE_ACC_RO, 0x5610u, "DEVICE_TYPE"},
    {0x26u, 16u, GAUGE_ACC_RO, 0x0102u, "FW_VERSION"},
    {0x28u, 16u, GAUGE_ACC_RO, 0x0003u, "HW_VERSION"},
    {0x2Au,  8u, GAUGE_ACC_RW, 0x80u, "TRIM_OFFSET"},
};

#define GAUGE_REG_DESC_COUNT (sizeof(gauge_reg_desc) / sizeof(gauge_reg_desc[0]))

/* 把 val 写进 cur 的某个字段：返回新的字，供 RMW（读-改-写）流程使用 */
static inline uint16_t gauge_field_insert(uint16_t cur, uint16_t mask,
                                           uint8_t shift, uint16_t val)
{
    return (uint16_t)((cur & (uint16_t)~mask) | ((val << shift) & mask));
}

#endif /* GAUGE_REGMAP_H */
