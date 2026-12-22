#!/usr/bin/env python3
"""离线 SCPI 仪器模拟器：没有真仪器时，让台架脚本照常跑通。

设计目标不是"假装有硬件"，而是让**同一份台架代码**在 mock 与真机上只差一个 backend：
对象接口与 PyVISA 对齐（``ResourceManager().open_resource(...)`` / ``write`` / ``query`` /
``read`` / ``close``），命令串是真实 SCPI（``SOUR:VOLT`` ``MEAS:VOLT:DC?`` ``SENS:VOLT:NPLC``）。

物理模型（简化但自洽）：
  * 电池模拟器给 VBAT 供电，内阻 35mΩ，所以 VBAT 随负载电流下降；
  * 电子负载按设定吸收电流，自身带 200ppm 增益误差与 200µA 失调；
  * 6.5 位 DMM 测 DUT 引脚电压：25ppm 增益误差 + 2µV 失调 + NPLC 相关噪声 + 10µV 量化；
  * 温箱设定温度后有一个稳定偏差与 ±0.05℃ 波动。

所有随机量用固定 seed，同一命令序列输出可复现。

用法：
    from visa_mock import ResourceManager
    rm = ResourceManager(seed=1)
    dmm = rm.open_resource("USB0::0x2A8D::0x1301::MY53210001::INSTR")
    print(dmm.query("*IDN?"))
"""

from __future__ import annotations

import random
import re


class ScpiError(RuntimeError):
    """命令不支持或参数非法时抛出，模仿真仪器返回 -113 一类错误。"""


class MockWorld:
    """台架的共享电学状态：电源设置、负载电流、温度。"""

    def __init__(self, r_internal_ohm: float = 0.035, seed: int = 1):
        self.r_internal = r_internal_ohm
        self.vset = 0.0          # 电池模拟器设定电压
        self.i_load = 0.0        # 电子负载实际吸收电流
        self.vbat = 0.0          # DUT 引脚电压（随负载变化）
        self.out_enabled = False
        self.temp_set = 25.0
        self.temp_actual = 25.0
        self._rng = random.Random(seed)

    def refresh(self) -> None:
        """任何改变源/负载的设置后调用，重算 DUT 引脚电压。"""
        self.vbat = (self.vset - self.i_load * self.r_internal) if self.out_enabled else 0.0


def _fmt(value: float, digits: int = 6) -> str:
    return f"{value:.{digits}E}"


class MockInstrument:
    """一个 SCPI 会话。子类只需实现命令表。"""

    model = "MOCK,UNKNOWN,0,0"

    def __init__(self, resource: str, world: MockWorld, seed: int = 1):
        self.resource = resource
        self.world = world
        self.rng = random.Random(seed)
        self.timeout = 2000
        self.log: list[tuple[str, str]] = []
        self._last_response = ""

    # ---- PyVISA 兼容接口 ----
    def write(self, cmd: str) -> None:
        self.log.append(("W", cmd))
        self._dispatch(cmd)

    def query(self, cmd: str) -> str:
        self.log.append(("Q", cmd))
        self._last_response = self._dispatch(cmd)
        return self._last_response

    def read(self) -> str:
        return self._last_response

    def close(self) -> None:
        self.log.append(("C", "close()"))

    # ---- 命令分派：命令头 + 参数，query 只允许以 ? 结尾 ----
    def _dispatch(self, cmd: str) -> str:
        text = cmd.strip()
        if not text:
            raise ScpiError("空命令")
        head, _, param = text.partition(" ")
        is_query = head.endswith("?")
        key = head.upper().rstrip("?")
        param_u = param.strip().upper()
        if key == "*IDN":
            return self.model
        if key in ("*RST", "*CLS"):
            return ""
        if key == "SYST:ERR":
            return '+0,"No error"'
        handler = self._match(key)
        if handler is None:
            raise ScpiError(f"不支持的 SCPI 命令: {cmd!r}（mock 只实现演示用子集）")
        if is_query and not handler.query:
            raise ScpiError(f"{cmd!r} 不是查询命令")
        return handler(param_u)

    def _match(self, key: str):
        for pattern, handler in self._commands():
            if re.fullmatch(pattern, key):
                return handler
        return None

    def _commands(self):
        raise NotImplementedError


class _Cmd:
    """命令处理器包装，标记是否支持 ? 查询。"""

    def __init__(self, fn, query: bool):
        self.fn = fn
        self.query = query

    def __call__(self, param: str) -> str:
        return self.fn(param)


class MockDMM(MockInstrument):
    """6.5 位数字万用表（模拟 Keysight 34465A 的量级）。"""

    model = "Keysight,34465A,MY53210001,3.0.0-mock"

    def __init__(self, resource, world, seed=1):
        super().__init__(resource, world, seed)
        self.range_v = 10.0
        self.nplc = 1.0
        self.gain_err = 25e-6       # 25ppm
        self.offset_v = 2e-6        # 2µV 内部失调

    def _commands(self):
        return [
            (r":?SENS:VOLT:RANG", _Cmd(self._set_range, False)),
            (r":?SENS:VOLT:NPLC", _Cmd(self._set_nplc, False)),
            (r":?CONF:VOLT:DC", _Cmd(lambda p: "", False)),
            (r"(?:MEAS:)?VOLT:DC", _Cmd(self._measure_volt, True)),
            (r":?READ", _Cmd(self._measure_volt, True)),
        ]

    def _set_range(self, param: str) -> str:
        self.range_v = self._number(param, "SENS:VOLT:RANG")
        return ""

    def _set_nplc(self, param: str) -> str:
        self.nplc = max(0.006, self._number(param, "SENS:VOLT:NPLC"))
        return ""

    def _measure_volt(self, _param: str) -> str:
        # 噪声随 NPLC 下降、随量程上升；量化到 10µV（10V 量程 6.5 位）
        sigma = 5e-6 * (1.0 / self.nplc) ** 0.5 * (self.range_v / 10.0) ** 0.5
        raw = self.world.vbat * (1 + self.gain_err) + self.offset_v + self.rng.gauss(0.0, sigma)
        quant = self.range_v / 2e6
        return _fmt(round(raw / quant) * quant)

    @staticmethod
    def _number(param: str, what: str) -> float:
        m = re.search(r"(-?[\d.]+)\s*$", param)
        if not m:
            raise ScpiError(f"{what} 需要数值参数")
        return float(m.group(1))


class MockBatterySimulator(MockInstrument):
    """电池模拟器：给 DUT 供电，同时作为电流参考（6.5 位，300ppm 量级）。"""

    model = "Keithley,2281S-SIM,BATT-0001,1.0-mock"

    def __init__(self, resource, world, seed=1):
        super().__init__(resource, world, seed)
        self.i_gain_err = 30e-6     # 参考电流 30ppm 增益误差
        self.i_offset_a = 50e-6     # 50µA 失调
        self.i_noise_a = 80e-6      # 80µA 噪声

    def _commands(self):
        return [
            (r":?SOUR:VOLT", _Cmd(self._set_volt, False)),
            (r":?OUTP", _Cmd(self._set_output, False)),
            (r":?MEAS:CURR(?::DC)?", _Cmd(self._measure_curr, True)),
            (r":?MEAS:VOLT(?::DC)?", _Cmd(self._measure_volt, True)),
        ]

    def _set_volt(self, param: str) -> str:
        self.world.vset = MockDMM._number(param, "SOUR:VOLT")
        self.world.refresh()
        return ""

    def _set_output(self, param: str) -> str:
        self.world.out_enabled = param in ("ON", "1")
        self.world.refresh()
        return ""

    def _measure_curr(self, _param: str) -> str:
        value = self.world.i_load * (1 + self.i_gain_err) + self.i_offset_a
        return _fmt(value + self.rng.gauss(0.0, self.i_noise_a))

    def _measure_volt(self, _param: str) -> str:
        return _fmt(self.world.vbat + self.rng.gauss(0.0, 20e-6))


class MockElectronicLoad(MockInstrument):
    """电子负载：（200ppm + 200µA）量级的设定误差。"""

    model = "Keysight,N3302A,LOAD-0001,2.0-mock"

    def __init__(self, resource, world, seed=1):
        super().__init__(resource, world, seed)
        self.i_set = 0.0
        self.enabled = False

    def _commands(self):
        return [
            (r":?SOUR:CURR", _Cmd(self._set_current, False)),
            (r":?OUTP", _Cmd(self._set_output, False)),
            (r":?MEAS:VOLT(?::DC)?", _Cmd(lambda p: _fmt(self.world.vbat + self.rng.gauss(0, 100e-6)), True)),
            (r":?MEAS:CURR(?::DC)?", _Cmd(lambda p: _fmt(self.world.i_load + self.rng.gauss(0, 300e-6)), True)),
        ]

    def _set_current(self, param: str) -> str:
        self.i_set = MockDMM._number(param, "SOUR:CURR")
        self._apply()
        return ""

    def _set_output(self, param: str) -> str:
        self.enabled = param in ("ON", "1")
        self._apply()
        return ""

    def _apply(self) -> None:
        self.world.i_load = self.i_set * (1 + 200e-6) + 200e-6 if self.enabled else 0.0
        self.world.refresh()


class MockTempChamber(MockInstrument):
    """温箱：设定后有一个稳定偏差与 ±0.05℃ 波动。"""

    model = "ESPEC,VT6002,CHAMBER-01,4.1-mock"

    def __init__(self, resource, world, seed=1):
        super().__init__(resource, world, seed)
        self.bias_c = 0.18

    def _commands(self):
        return [
            (r":?SOUR:TEMP", _Cmd(self._set_temp, False)),
            (r":?MEAS:TEMP", _Cmd(lambda p: _fmt(self.world.temp_actual + self.rng.gauss(0.0, 0.05), 5), True)),
        ]

    def _set_temp(self, param: str) -> str:
        self.world.temp_set = MockDMM._number(param, "SOUR:TEMP")
        self.world.temp_actual = self.world.temp_set + self.bias_c
        return ""


class ResourceManager:
    """模仿 pyvisa.ResourceManager 的最小实现：同一 world 下打开四类仪器。"""

    _RESOURCES = {
        "USB0::0x2A8D::0x1301::MY53210001::INSTR": ("dmm", MockDMM),
        "USB0::0x05E6::0x2281::BATT-0001::INSTR": ("bsim", MockBatterySimulator),
        "GPIB0::5::INSTR": ("load", MockElectronicLoad),
        "ASRL/dev/ttyS0::INSTR": ("chamber", MockTempChamber),
    }

    def __init__(self, seed: int = 1):
        self.seed = seed
        self.world = MockWorld(seed=seed)
        self._opened: dict[str, MockInstrument] = {}

    def list_resources(self) -> tuple[str, ...]:
        return tuple(self._RESOURCES)

    def open_resource(self, resource: str, **_kwargs) -> MockInstrument:
        if resource not in self._RESOURCES:
            raise ScpiError(f"找不到资源 {resource!r}，可用: {list(self._RESOURCES)}")
        kind, cls = self._RESOURCES[resource]
        if kind in self._opened:
            return self._opened[kind]
        offset = sum(ord(c) for c in kind) % 97     # 稳定的种子偏移，保证可复现
        inst = cls(resource, self.world, seed=self.seed + offset)
        self._opened[kind] = inst
        return inst

    def close(self) -> None:
        for inst in self._opened.values():
            inst.close()
        self._opened.clear()
