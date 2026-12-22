#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""gauge_driver.py —— GaugeGas 电量计驱动封装。

目标：AE 写的脚本在「有硬件」和「没硬件」两种场景下用同一套上层代码。

    backend = mock -> gauge_sim.MockGauge（本机可跑，无硬件）
    backend = i2c  -> smbus2.SMBus（真实 I2C 适配器，需硬件 + smbus2）

驱动层只做四件事：
  1. 设备与寄存器访问的封装（含地址校验、重试、字节序转换）
  2. ManufacturerAccess 间接寻址：写 0x00 -> 回读 0x00 结果码 / 0x44 块 / 0x3F 校验
  3. unseal / seal 与校准流程（0xF081 电流、0xF082 电压）
  4. SOC/Ra 表等结构化数据的解析

地址与命令是结构示意，实际以 datasheet / TRM 为准。
"""
from __future__ import annotations

import struct
import sys
import time

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

REG = {
    "MAC": 0x00,
    "BATTERY_MODE": 0x03,
    "VOLTAGE": 0x06,
    "TEMPERATURE": 0x08,
    "CURRENT": 0x0A,
    "SOC": 0x0C,
    "RM": 0x0E,
    "FCC": 0x10,
    "AVG_CURRENT": 0x12,
    "RTE": 0x14,
    "STATUS": 0x16,
    "CYCLE": 0x17,
    "DESIGN_CAP": 0x18,
    "SOH": 0x2C,
    "MAC_DATA": 0x3E,
    "MAC_SUM": 0x3F,
    "MAC_BLOCK": 0x44,
}

MAC = {
    "DEVICE_TYPE": 0x0001,
    "FW_VERSION": 0x0002,
    "HW_VERSION": 0x0003,
    "CHEMISTRY": 0x0005,
    "SEAL": 0x0030,
    "UNSEAL_KEY1": 0x0414,
    "UNSEAL_KEY2": 0x3672,
    "RA_TABLE": 0x0037,
    "CAL_CURRENT": 0xF081,
    "CAL_VOLTAGE": 0xF082,
}

RESULT_OK = 0x0000
RESULT_UNKNOWN_SUBCMD = 0x0001
RESULT_BAD_KEY = 0x0002
RESULT_SEALED = 0x0004
RESULT_NAMES = {
    0x0000: "OK",
    0x0001: "UNKNOWN_SUBCMD",
    0x0002: "BAD_KEY",
    0x0004: "ACCESS_DENIED(sealed)",
}

STATUS_BITS = [
    (0, "OV", "过压"),
    (1, "UV", "欠压"),
    (2, "OC", "过流"),
    (3, "CHG", "充电中"),
    (4, "DSG", "放电中"),
    (5, "OTD", "过温"),
    (6, "UTC", "低温"),
    (7, "INIT", "上电初始化窗口"),
    (8, "BATLOW", "低电量"),
    (9, "REST", "静置"),
]


class GaugeError(RuntimeError):
    """驱动层统一异常：把 SMBus 的 OSError 包装成可读的错误。"""


def smbus_pec(data: bytes) -> int:
    """SMBus PEC：CRC-8，多项式 0x07，初值 0x00。

    真实总线上的 PEC 覆盖「地址 + 命令 + 数据」全部字节；
    本函数只做计算演示，是否启用取决于器件配置。
    """
    crc = 0x00
    for byte in data:
        crc ^= byte
        for _ in range(8):
            crc = ((crc << 1) ^ 0x07) & 0xFF if crc & 0x80 else (crc << 1) & 0xFF
    return crc


def to_signed16(value: int) -> int:
    """SMBus word 读出的是无符号 16 位；电流/温度等有符号量要手动转换。"""
    return value - 0x10000 if value & 0x8000 else value


def current_gain_q12(gain: float) -> int:
    """把浮点增益换成 Q12 定点（4096 = 1.0），与器件寄存器格式一致。"""
    return max(1, min(0xFFFF, int(round(gain * 4096.0))))


class GaugeDriver:
    """对上层暴露物理量（mV / mA / °C / %），不暴露寄存器细节。"""

    def __init__(self, bus, addr: int = 0x0B, retries: int = 2, verbose: bool = False) -> None:
        self.bus = bus
        self.addr = addr
        self.retries = retries
        self.verbose = verbose
        self.last_error = ""            # 最近一次失败的上下文，便于日志

    # ------------------------------------------------------------ 基础读写
    def _read_word(self, reg: int) -> int:
        for attempt in range(self.retries + 1):
            try:
                return self.bus.read_word_data(self.addr, reg) & 0xFFFF
            except (OSError, IOError) as exc:       # smbus2 抛 OSError
                self.last_error = f"read_word(0x{reg:02X}) 失败: {exc}"
                if attempt == self.retries:
                    raise GaugeError(self.last_error) from exc
                time.sleep(0.002)
        raise GaugeError(self.last_error)             # 理论不可达

    def _write_word(self, reg: int, value: int) -> None:
        for attempt in range(self.retries + 1):
            try:
                self.bus.write_word_data(self.addr, reg, value & 0xFFFF)
                return
            except (OSError, IOError) as exc:
                self.last_error = f"write_word(0x{reg:02X}) 失败: {exc}"
                if attempt == self.retries:
                    raise GaugeError(self.last_error) from exc
                time.sleep(0.002)

    def _read_block(self, reg: int, length: int = 32) -> bytes:
        raw = self.bus.read_block_data(self.addr, reg)
        # smbus2 的 read_block_data 返回 [count, d0, d1, ...]
        count = int(raw[0]) if raw else 0
        if count < length:
            raise GaugeError(f"块读 0x{reg:02X} 长度不足: {count} < {length}")
        return bytes(int(b) & 0xFF for b in raw[1:1 + length])

    def _write_block(self, reg: int, payload: bytes) -> None:
        self.bus.write_block_data(self.addr, reg, list(payload))

    # ------------------------------------------------------------ 间接寻址
    def mac(self, cmd: int) -> int:
        """写 0x00 选子命令，回读 0x00 得到结果码。"""
        self._write_word(REG["MAC"], cmd)
        return self._read_word(REG["MAC"])

    def mac_expect_ok(self, cmd: int, what: str) -> int:
        code = self.mac(cmd)
        if code != RESULT_OK:
            raise GaugeError(f"{what}: MAC 0x{cmd:04X} 返回 0x{code:04X} "
                             f"({RESULT_NAMES.get(code, '未定义')})")
        return code

    def mac_block(self, cmd: int, verify_sum: bool = True) -> bytes:
        """MAC 块读：0x00 选命令 -> 0x44 读 32 字节 -> 0x3F 校验。

        间接寻址最容易翻车的地方是「忘了先写 0x00」：0x44 里还是上一条
        命令的残留数据，看起来像读成功，其实全是旧值。
        """
        code = self.mac(cmd)
        if code != RESULT_OK:
            raise GaugeError(f"MAC 0x{cmd:04X} 返回 0x{code:04X} "
                             f"({RESULT_NAMES.get(code, '未定义')})")
        payload = self._read_block(REG["MAC_BLOCK"], 32)
        if verify_sum:
            checksum = self._read_word(REG["MAC_SUM"])
            if (sum(payload) + checksum) & 0xFFFF != 0xFFFF:
                raise GaugeError(f"MAC 0x{cmd:04X} 块校验失败: "
                                 f"sum=0x{sum(payload) & 0xFFFF:04X} chk=0x{checksum:04X}")
        return payload

    # ------------------------------------------------------------ 安全与校准
    def unseal(self, key1: int = MAC["UNSEAL_KEY1"], key2: int = MAC["UNSEAL_KEY2"]) -> None:
        """两级密钥 unseal：顺序错、重复写都会回到 sealed，需要重新开始。"""
        if self.mac(key1) != RESULT_OK:
            raise GaugeError("unseal 第一步失败")
        code = self.mac(key2)
        if code != RESULT_OK:
            raise GaugeError(f"unseal 第二步失败: 0x{code:04X} "
                             f"({RESULT_NAMES.get(code, '未定义')})，请从头重来")

    def seal(self) -> None:
        self.mac_expect_ok(MAC["SEAL"], "seal")

    def read_cal_sample(self) -> bytes:
        """读当前校准入口的原始采样（0x44 块前 4 字节）。"""
        return self._read_block(REG["MAC_BLOCK"], 32)[:4]

    def write_cal_block(self, payload: bytes) -> None:
        self._write_block(REG["MAC_BLOCK"], payload)

    # ------------------------------------------------------------ 状态位
    def status_raw(self) -> int:
        return self._read_word(REG["STATUS"])

    def status_bits(self) -> list[str]:
        raw = self.status_raw()
        return [f"{name}({cn})" for bit, name, cn in STATUS_BITS if raw & (1 << bit)]

    def status_names(self) -> list[str]:
        """只要短名（DSG/REST/...），适合日志表格。"""
        raw = self.status_raw()
        return [name for bit, name, cn in STATUS_BITS if raw & (1 << bit)]

    # ------------------------------------------------------------ L1 物理量
    def voltage_mv(self) -> int:
        return self._read_word(REG["VOLTAGE"])

    def current_ma(self) -> int:
        return to_signed16(self._read_word(REG["CURRENT"]))

    def average_current_ma(self) -> int:
        return to_signed16(self._read_word(REG["AVG_CURRENT"]))

    def temperature_c(self) -> float:
        # 器件单位 0.1 K；忘记减 273.15 是 AE 现场最常见的读数错误
        return self._read_word(REG["TEMPERATURE"]) / 10.0 - 273.15

    def soc_pct(self) -> int:
        return self._read_word(REG["SOC"])

    def remaining_mah(self) -> int:
        return self._read_word(REG["RM"])

    def full_charge_mah(self) -> int:
        return self._read_word(REG["FCC"])

    def soh_pct(self) -> int:
        return self._read_word(REG["SOH"])

    def cycle_count(self) -> int:
        return self._read_word(REG["CYCLE"])

    def run_time_min(self) -> int:
        return self._read_word(REG["RTE"])

    # ------------------------------------------------------------ 结构化数据
    def device_info(self) -> dict[str, int]:
        info = {}
        for name in ("DEVICE_TYPE", "FW_VERSION", "HW_VERSION", "CHEMISTRY"):
            info[name] = int.from_bytes(self.mac_block(MAC[name], verify_sum=False)[:2], "little")
        return info

    def ra_table(self) -> tuple[int, list[tuple[int, float]]]:
        """解析 Ra 表：Qmax + 15 个 SOC 点的等效内阻（0.1 mΩ/LSB）。

        Ra 表是 IT 类算法预测剩余容量的输入：同一 SOC 点内阻抬升，
        意味着可用容量下降；整表异常抬升要怀疑电芯老化或采样链路。
        """
        payload = self.mac_block(MAC["RA_TABLE"])
        qmax = struct.unpack_from("<H", payload, 0)[0]
        ra = [struct.unpack_from("<H", payload, 2 + 2 * i)[0] / 10.0 for i in range(15)]
        # 15 个 SOC 点，低 SOC 段更密（内阻抬升主要发生在这里）
        soc_points = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 40, 30, 15, 0]
        return qmax, list(zip(soc_points, ra))

    def snapshot(self) -> dict[str, float]:
        return {
            "voltage_mv": self.voltage_mv(),
            "current_ma": self.current_ma(),
            "temperature_c": round(self.temperature_c(), 2),
            "soc_pct": self.soc_pct(),
            "rm_mah": self.remaining_mah(),
            "fcc_mah": self.full_charge_mah(),
            "soh_pct": self.soh_pct(),
            "cycle_count": self.cycle_count(),
            "status": self.status_raw(),
        }


# ---------------------------------------------------------------- 校准流程
def calibrate_current(drv: GaugeDriver, sim=None, known_ma: int = 1000) -> dict:
    """电流两点校准：0 mA 与 known_ma 各采一次，算 offset + Q12 增益。

    sim 参数只用于 mock 后端设置负载；真实硬件时由电子负载/电池模拟器给电流。
    """
    if sim is None:
        raise GaugeError("真实硬件校准需要电子负载，本函数在 demo 中只配合 mock 使用")

    sim.set_load(0.0)
    drv.mac_expect_ok(MAC["CAL_CURRENT"], "进入电流校准")
    raw_0 = struct.unpack_from("<h", drv.read_cal_sample(), 0)[0]

    sim.set_load(float(known_ma))
    drv.mac_expect_ok(MAC["CAL_CURRENT"], "采样已知电流点")
    raw_1 = struct.unpack_from("<h", drv.read_cal_sample(), 0)[0]

    span = raw_1 - raw_0
    if abs(span) < 100:
        raise GaugeError(f"两点电流跨度太小: {span} LSB")
    offset = raw_0
    gain = current_gain_q12(known_ma / span)
    drv.write_cal_block(struct.pack("<hH", offset, gain))

    sim.set_load(700.0)
    after = drv.current_ma()
    return {
        "raw_0": raw_0, "raw_1": raw_1, "offset": offset, "gain_q12": gain,
        "gain": gain / 4096.0, "after_ma": after, "error_ma": after - 700,
    }


def calibrate_voltage(drv: GaugeDriver, sim=None, applied_mv: int = 4200) -> dict:
    """电压单点增益校准：外部电源钉住 applied_mv，读原始码算增益。

    电压通道的失调由出厂 Trim 覆盖，现场只做单点增益校准，这是行业常见做法。
    """
    if sim is None:
        raise GaugeError("真实硬件校准需要可编程电源，本函数在 demo 中只配合 mock 使用")

    sim.pin_voltage(float(applied_mv))
    drv.mac_expect_ok(MAC["CAL_VOLTAGE"], "进入电压校准")
    raw = int.from_bytes(drv.read_cal_sample()[:2], "little")
    if raw == 0:
        raise GaugeError("电压原始码为 0，检查采样链路")
    gain = current_gain_q12(applied_mv / raw)
    drv.write_cal_block(struct.pack("<H", gain))
    after = drv.voltage_mv()
    sim.pin_voltage(None)
    return {"applied_mv": applied_mv, "raw_mv": raw, "gain_q12": gain,
            "gain": gain / 4096.0, "after_mv": after, "error_mv": after - applied_mv}


# ---------------------------------------------------------------- 后端选择
def open_mock(addr: int = 0x0B, seeded_load_ma: float = 0.0):
    """无硬件后端：返回 (driver, sim)。"""
    from gauge_sim import MockGauge
    sim = MockGauge(addr=addr)
    sim.set_load(seeded_load_ma)
    return GaugeDriver(sim, addr=addr), sim


def open_i2c(bus_no: int = 1, addr: int = 0x0B):
    """真实硬件后端：需要 pip install smbus2 与 I2C 适配器。"""
    try:
        from smbus2 import SMBus        # type: ignore
    except ImportError as exc:
        raise GaugeError("未安装 smbus2：pip install smbus2；无硬件时请用 --backend mock") from exc
    return GaugeDriver(SMBus(bus_no), addr=addr)


def scan(bus, lo: int = 0x08, hi: int = 0x77) -> list[int]:
    """I2C 地址扫描：AE 到客户现场的第一条命令，先确认「器件在不在」。

    返回 ACK 的 7 位地址列表。扫描用只读的 word 访问，避免误写。
    """
    found = []
    for addr in range(lo, hi + 1):
        try:
            bus.read_word_data(addr, REG["VOLTAGE"])
            found.append(addr)
        except (OSError, IOError):
            continue
    return found


def main() -> None:
    """单独运行驱动文件时做一次自检（mock 后端）。"""
    drv, sim = open_mock()
    sim.set_load(500.0)
    print(f"device_info = {drv.device_info()}")
    print(f"snapshot    = {drv.snapshot()}")
    print(f"status_bits = {drv.status_bits()}")
    print(f"PEC 示例    = 0x{smbus_pec(bytes([0x0B << 1, REG['VOLTAGE'], 0x00])):02X}")


if __name__ == "__main__":
    main()
