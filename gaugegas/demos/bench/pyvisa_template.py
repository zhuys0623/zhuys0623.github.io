#!/usr/bin/env python3
"""pyvisa_template.py —— 接真机的最小模板（本机未安装 pyvisa，未执行）。

把资源串换成自己台架上的地址即可运行。正式代码应把命令封装进 driver 类，
并把量程 / NPLC / 建立时间放进配置，而不是硬编码在脚本里。
"""
import time

import pyvisa

rm = pyvisa.ResourceManager()
dmm = rm.open_resource("USB0::0x2A8D::0x1301::MY53210001::INSTR")
bsim = rm.open_resource("USB0::0x05E6::0x2281::BATT-0001::INSTR")
load = rm.open_resource("GPIB0::5::INSTR")
dmm.write("CONF:VOLT:DC")
dmm.write("SENS:VOLT:NPLC 1")
bsim.write("SOUR:VOLT 3.800")
bsim.write("OUTP ON")
for i_set in (0.0, 0.5, 1.0, 1.5, 2.0, 2.5):
    load.write(f"SOUR:CURR {i_set:.3f}")
    time.sleep(0.5)                       # 真机必须等建立
    i_ref = float(bsim.query("MEAS:CURR?"))
    v_dut = float(dmm.query("MEAS:VOLT:DC?"))
    print(i_set, i_ref, v_dut)
