#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GaugeGas GG-1S mock 电量计（教学 / 回归用）。

模拟一颗单串电量计的最小可观测行为，让 AE 在没有 I2C 适配器和 EVB 的
机器上也能跑通「读寄存器 -> 解码状态位 -> 校准 -> 记录 SOC」整条链路。

访问模型（结构示意，实际以 datasheet / TRM 为准）：

    写 0x00 ManufacturerAccess 选子命令
      -> 回读 0x00 取结果码（0x0000 OK / 0x0001 未知子命令 / 0x0004 sealed 拒绝）
      -> 读 0x44 取 32 字节块载荷
      -> 读 0x3F 取块载荷的 16 位累加和补码（校验）

物理模型：OCV-SOC 查表 + 内阻压降得到端电压；电流按安时积分更新 RM/SOC。
器件出厂时带电流增益 / 失调误差与电压增益误差，需走 0xF081 / 0xF082
校准入口写入系数后才准。

本文件只实现 smbus2.SMBus 的一个子集，接口刻意保持一致：
    write_word_data(addr, reg, value)
    read_word_data(addr, reg)
    read_block_data(addr, reg)        # 返回 [len, b0 .. b31]
    write_block_data(addr, reg, values)
"""
from __future__ import annotations

import struct
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

DEFAULT_ADDR = 0x0B          # 7 bit I2C 地址，示意值

# ---- L1 结果寄存器 ----
REG_MAC = 0x00
REG_BATTERY_MODE = 0x03
REG_VOLTAGE = 0x06
REG_TEMPERATURE = 0x08
REG_CURRENT = 0x0A
REG_SOC = 0x0C
REG_RM = 0x0E
REG_FCC = 0x10
REG_AVG_CURRENT = 0x12
REG_RTE = 0x14
REG_STATUS = 0x16
REG_CYCLE = 0x17
REG_DESIGN_CAP = 0x18
REG_SOH = 0x2C
REG_MAC_DATA = 0x3E
REG_MAC_SUM = 0x3F
REG_MAC_BLOCK = 0x44

# ---- ManufacturerAccess 子命令 ----
MAC_DEVICE_TYPE = 0x0001
MAC_FW_VERSION = 0x0002
MAC_HW_VERSION = 0x0003
MAC_CHEMISTRY = 0x0005
MAC_SEAL = 0x0030
MAC_UNSEAL_KEY1 = 0x0414
MAC_UNSEAL_KEY2 = 0x3672
MAC_RA_TABLE = 0x0037
MAC_CAL_CURRENT = 0xF081
MAC_CAL_VOLTAGE = 0xF082

# ---- MAC 结果码 ----
RESULT_OK = 0x0000
RESULT_UNKNOWN_SUBCMD = 0x0001
RESULT_BAD_KEY = 0x0002
RESULT_SEALED = 0x0004

# OCV-SOC 表（mV，典型值，实际以电芯规格为准）
OCV_TABLE = [
    (100, 4200), (90, 4105), (80, 4008), (70, 3924), (60, 3846),
    (50, 3768), (40, 3692), (30, 3618), (20, 3544), (10, 3428),
    (5, 3320), (0, 3050),
]

# Ra 表：15 个 SOC 点（100% -> 0%）的等效内阻，单位 mΩ（典型值）
RA_TABLE_MOHM = [45, 45, 46, 46, 47, 48, 49, 50, 52, 55, 60, 68, 80, 95, 120]

# 未校准器件的模拟误差（按「真实值 -> 原始码」方向建模）
CUR_GAIN_ERR = 1.02          # +2 %
CUR_OFFSET_ERR_MA = 37.0     # +37 mA
VOT_GAIN_ERR = 1.015         # +1.5 %
VOT_OFFSET_ERR_MV = -25.0    # -25 mV
R_INT_MOHM = 42.0            # 电芯 + 走线等效内阻

STATUS_BITS = [
    (0, "OV"), (1, "UV"), (2, "OC"), (3, "CHG"), (4, "DSG"),
    (5, "OTD"), (6, "UTC"), (7, "INIT"), (8, "BATLOW"), (9, "REST"),
]


def _clamp(v: float, lo: float, hi: float) -> float:
    return lo if v < lo else hi if v > hi else v


def _s16(v: int) -> int:
    return ((v + 0x8000) & 0xFFFF) - 0x8000


class MockGauge:
    """一颗 GaugeGas GG-1S 的行为模型，同时是一个 smbus2 兼容的 bus。"""

    def __init__(self, addr: int = DEFAULT_ADDR) -> None:
        self.addr = addr
        self.fcc_mah = 3000.0
        self.rm_mah = 2295.0            # 76.5 % 出厂电量
        self.design_cap_mah = 3000
        self.cycle_count = 37
        self.soh_pct = 98
        self.load_ma = 0.0              # 正值 = 放电
        self.avg_ma = 0.0
        self.temp_c = 25.0
        self.time_s = 0.0
        self.ticks = 0
        self.rte_min = 0

        self.sealed = True
        self.unseal_stage = 0
        self.last_mac = 0
        self.result = RESULT_OK

        self.cal_current: tuple[int, int] | None = None   # (offset_ma, gain_q12)
        self.cal_voltage: int | None = None               # gain_q12
        self.pin_voltage_mv: float | None = None          # 校准时外部电源钉住电压

        self.mac_block = bytearray(32)                    # 0x44 间接寻址窗口

    # ------------------------------------------------------------------ 物理模型
    @property
    def true_soc(self) -> float:
        return _clamp(self.rm_mah / self.fcc_mah * 100.0, 0.0, 100.0)

    def set_load(self, ma: float) -> None:
        """设置真实负载电流：正值放电，负值充电。"""
        self.load_ma = float(ma)

    def set_temperature(self, celsius: float) -> None:
        self.temp_c = float(celsius)

    def pin_voltage(self, mv: float | None) -> None:
        """电压校准用：用外部电源把端电压钉在已知值。None 表示恢复真实模型。"""
        self.pin_voltage_mv = None if mv is None else float(mv)

    def step(self, dt_s: float = 60.0) -> None:
        """推进 dt_s 秒：安时积分更新 RM，温度按 0.15 °C/min 缓慢上升。"""
        self.rm_mah = _clamp(self.rm_mah - self._measure_current() * dt_s / 3600.0,
                             0.0, self.fcc_mah)
        self.avg_ma += 0.30 * (self.load_ma - self.avg_ma)
        self.temp_c += 0.15 * dt_s / 60.0
        self.time_s += dt_s
        self.ticks += 1

    # ------------------------------------------------------------------ 原始码
    def _raw_current_ma(self) -> int:
        return int(round(self.load_ma * CUR_GAIN_ERR + CUR_OFFSET_ERR_MA))

    def _true_voltage_mv(self) -> float:
        if self.pin_voltage_mv is not None:
            return self.pin_voltage_mv
        return self._ocv(self.true_soc) - self.load_ma * R_INT_MOHM / 1000.0

    def _raw_voltage_mv(self) -> int:
        return int(round(self._true_voltage_mv() * VOT_GAIN_ERR + VOT_OFFSET_ERR_MV))

    def _measure_current(self) -> int:
        raw = self._raw_current_ma()
        if self.cal_current is not None:
            offset, gain = self.cal_current
            raw = int(round((raw - offset) * gain / 4096.0))
        return _s16(raw)

    def _measure_voltage(self) -> int:
        raw = self._raw_voltage_mv()
        if self.cal_voltage is not None:
            raw = int(round(raw * self.cal_voltage / 4096.0))
        return int(_clamp(raw, 0, 0xFFFF))

    @staticmethod
    def _ocv(soc: float) -> float:
        soc = _clamp(soc, 0.0, 100.0)
        for (s_hi, mv_hi), (s_lo, mv_lo) in zip(OCV_TABLE, OCV_TABLE[1:]):
            if soc >= s_lo:
                k = (soc - s_lo) / (s_hi - s_lo)
                return mv_lo + k * (mv_hi - mv_lo)
        return OCV_TABLE[-1][1]

    # ------------------------------------------------------------------ 状态位
    def _status(self) -> int:
        st = 0
        v = self._measure_voltage()
        i = self._measure_current()
        if v >= 4300:
            st |= 1 << 0          # OV
        if self.true_soc <= 3.0:
            st |= 1 << 1          # UV
        if abs(i) >= 6000:
            st |= 1 << 2          # OC
        if i <= -100:
            st |= 1 << 3          # CHG
        if i >= 100:
            st |= 1 << 4          # DSG
        if self.temp_c >= 60.0:
            st |= 1 << 5          # OTD
        if self.temp_c <= 0.0:
            st |= 1 << 6          # UTC
        if self.ticks == 0:
            st |= 1 << 7          # INIT，上电后首个采样窗口有效
        if self.true_soc <= 10.0:
            st |= 1 << 8          # BATLOW
        if self.ticks > 0 and abs(i) < 50:
            st |= 1 << 9          # REST，静置且电流接近 0
        return st

    # ------------------------------------------------------------------ 间接寻址
    def _fill_block(self, payload: bytes) -> None:
        self.mac_block = bytearray(payload[:32].ljust(32, b"\x00"))

    def _mac_write(self, cmd: int) -> None:
        """模拟「写 0x00」：选子命令。"""
        self.last_mac = cmd & 0xFFFF
        self.result = RESULT_OK
        self.mac_block = bytearray(32)

        if cmd == MAC_DEVICE_TYPE:
            self._fill_block(struct.pack("<H", 0x5610))
        elif cmd == MAC_FW_VERSION:
            self._fill_block(struct.pack("<H", 0x0104))
        elif cmd == MAC_HW_VERSION:
            self._fill_block(struct.pack("<H", 0x0021))
        elif cmd == MAC_CHEMISTRY:
            self._fill_block(struct.pack("<H", 0x1202))
        elif cmd == MAC_RA_TABLE:
            words = struct.pack("<H", int(self.fcc_mah))
            for ra in RA_TABLE_MOHM:
                words += struct.pack("<H", int(ra * 10))
            self._fill_block(words)
        elif cmd == MAC_SEAL:
            self.sealed = True
            self.unseal_stage = 0
        elif cmd == MAC_UNSEAL_KEY1:
            self.unseal_stage = 1 if self.sealed else 2
        elif cmd == MAC_UNSEAL_KEY2:
            if self.sealed and self.unseal_stage == 1:
                self.sealed = False
                self.unseal_stage = 2
            elif self.sealed:
                self.result = RESULT_BAD_KEY
                self.unseal_stage = 0
        elif cmd == MAC_CAL_CURRENT:
            if self.sealed:
                self.result = RESULT_SEALED
            else:
                self._fill_block(struct.pack("<h", _s16(self._raw_current_ma())))
        elif cmd == MAC_CAL_VOLTAGE:
            if self.sealed:
                self.result = RESULT_SEALED
            else:
                self._fill_block(struct.pack("<H", self._raw_voltage_mv() & 0xFFFF))
        else:
            self.result = RESULT_UNKNOWN_SUBCMD

    def _word_read(self, reg: int) -> int:
        if reg == REG_MAC:
            return self.result                # 写 0x00 选命令后，回读 0x00 得到结果码
        if reg == REG_BATTERY_MODE:
            return 0x0001                      # 能力位：主模式
        if reg == REG_VOLTAGE:
            return self._measure_voltage()
        if reg == REG_TEMPERATURE:
            return int((self.temp_c + 273.15) * 10.0)
        if reg == REG_CURRENT:
            return self._measure_current() & 0xFFFF
        if reg == REG_AVG_CURRENT:
            return _s16(int(round(self.avg_ma))) & 0xFFFF
        if reg == REG_SOC:
            return int(round(self.true_soc))
        if reg == REG_RM:
            return int(round(self.rm_mah))
        if reg == REG_FCC:
            return int(round(self.fcc_mah))
        if reg == REG_RTE:
            if self.avg_ma > 50:
                self.rte_min = int(self.rm_mah / self.avg_ma * 60.0)
            return self.rte_min
        if reg == REG_STATUS:
            return self._status()
        if reg == REG_CYCLE:
            return self.cycle_count
        if reg == REG_DESIGN_CAP:
            return self.design_cap_mah
        if reg == REG_SOH:
            return self.soh_pct
        if reg == REG_MAC_DATA:
            return int.from_bytes(self.mac_block[0:2], "little")
        if reg == REG_MAC_SUM:
            return (0xFFFF - (sum(self.mac_block) & 0xFFFF)) & 0xFFFF
        raise OSError(f"NACK: register 0x{reg:02X} not readable")

    # ------------------------------------------------------------------ SMBus 子集
    def _check_addr(self, addr: int) -> None:
        if addr != self.addr:
            raise OSError(f"NACK: no device at 0x{addr:02X}")

    def write_word_data(self, addr: int, reg: int, value: int) -> None:
        self._check_addr(addr)
        if reg == REG_MAC:
            self._mac_write(value & 0xFFFF)
            return
        raise OSError(f"NACK: register 0x{reg:02X} is read-only")

    def read_word_data(self, addr: int, reg: int) -> int:
        self._check_addr(addr)
        return self._word_read(reg) & 0xFFFF

    def read_block_data(self, addr: int, reg: int) -> list[int]:
        self._check_addr(addr)
        if reg != REG_MAC_BLOCK:
            raise OSError(f"NACK: register 0x{reg:02X} is not a block register")
        return [32] + list(self.mac_block)

    def write_block_data(self, addr: int, reg: int, values: list[int]) -> None:
        self._check_addr(addr)
        if reg != REG_MAC_BLOCK:
            raise OSError(f"NACK: register 0x{reg:02X} is not a block register")
        if self.sealed:
            raise OSError("NACK: block write rejected while sealed")
        payload = bytes(int(v) & 0xFF for v in values)
        if self.last_mac == MAC_CAL_CURRENT:
            if len(payload) < 4:
                raise OSError("NACK: 电流校准块需要 4 字节（offset + gain）")
            offset = struct.unpack_from("<h", payload, 0)[0]
            gain = struct.unpack_from("<H", payload, 2)[0]
            if gain == 0:
                raise OSError("NACK: gain must be non-zero")
            self.cal_current = (offset, gain)
            self.result = RESULT_OK
        elif self.last_mac == MAC_CAL_VOLTAGE:
            if len(payload) < 2:
                raise OSError("NACK: 电压校准块需要 2 字节（gain）")
            gain = struct.unpack_from("<H", payload, 0)[0]
            if gain == 0:
                raise OSError("NACK: gain must be non-zero")
            self.cal_voltage = gain
            self.result = RESULT_OK
        else:
            raise OSError("NACK: 写 0x44 之前必须先写 0x00 选择子命令")

    def close(self) -> None:      # 与 smbus2.SMBus 接口对齐
        pass


if __name__ == "__main__":
    # 冒烟自检：不依赖硬件，直接看寄存器与 SOC 行为
    dev = MockGauge()
    dev.set_load(1000)
    print(f"addr=0x{dev.addr:02X} soc={dev.true_soc:.1f}% "
          f"v={dev.read_word_data(dev.addr, REG_VOLTAGE)}mV "
          f"i={_s16(dev.read_word_data(dev.addr, REG_CURRENT))}mA")
    dev.write_word_data(dev.addr, REG_MAC, MAC_RA_TABLE)
    print("Ra 表前 6 点（mΩ）:",
          [v / 10 for v in struct.unpack_from("<6H", bytes(dev.read_block_data(dev.addr, REG_MAC_BLOCK)[1:]), 2)])
