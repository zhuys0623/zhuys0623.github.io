# =============================================================================
# gauge.sdc —— 电量计数字部分的时序约束（SDC 2.1 子集，给 PrimeTime/DC 用）
#
# 约束目标：在标称 16 MHz 主时钟、400 kHz I2C 从机、典型 55 nm/40 nm 工艺下，
# 让“AFE 数据通路 → 寄存器文件 → I2C 输出”这条链在综合后仍然收敛。
# 下面的时钟频率、IO 延迟、负载都是典型值，实际项目以 datasheet、板级实测和
# 工艺 PDK 为准；改工艺/改板必须先复核本文件的 create_clock 与 set_input_delay。
#
# 用法：
#   dc_shell> source synth.tcl          # 综合时读入
#   pt_shell> read_sdc gauge.sdc        # 静态时序分析时读入
# =============================================================================

# -----------------------------------------------------------------------------
# 0. 单位与设计名（SDC 本身不带单位，靠工具 default 设置；这里写明约定）
# -----------------------------------------------------------------------------
# time_unit   : 1 ns
# cap_unit    : 1 pF
# 当前设计名  : gauge_digital_top

set DESIGN_NAME gauge_digital_top

# -----------------------------------------------------------------------------
# 1. 主时钟：系统时钟由内部 RC 振荡器经 PLL 分频得到，标称 16 MHz
#    抖动与偏差按 ±2% 建模；实际以 PHY/时钟树报告为准
# -----------------------------------------------------------------------------
create_clock -name clk_sys -period 62.5 -waveform {0 31.25} [get_ports clk]
set_clock_uncertainty -setup 0.35 [get_clocks clk_sys]
set_clock_uncertainty -hold  0.15 [get_clocks clk_sys]
set_clock_transition 0.20 [get_clocks clk_sys]
set_clock_latency -source 0.5 [get_clocks clk_sys]

# I2C 位时钟由软件写分频寄存器产生，这里只约束“SCL/SDA 的采样沿相对 clk_sys”
# 的建立/保持关系，避免把异步总线当同步时钟做时序分析。
# 400 kHz → 位周期 2500 ns，取 1/4 位周期作为采样窗口余量：典型值。
set I2C_BIT_NS 2500.0

# -----------------------------------------------------------------------------
# 2. 复位：异步低有效，释放沿由 RTL 内的复位同步器同步到 clk_sys；
#    复位管脚本身不参与同步时序分析，但 recovery/removal 由同步器第一级寄存器
#    承担，必须确认它的 D 端接的是常数而不是组合逻辑。
# -----------------------------------------------------------------------------
set_false_path -from [get_ports rst_n]

# -----------------------------------------------------------------------------
# 3. 输入延迟：AFE 采样值由模拟侧在 clk_sys 上升沿后 2 ns 稳定输出
#    （典型值；换 AFE IP 必须重新按 IP 手册改）
# -----------------------------------------------------------------------------
set_input_delay -clock clk_sys -max 2.0 [get_ports meas_*]
set_input_delay -clock clk_sys -min 0.3 [get_ports meas_*]
set_input_delay -clock clk_sys -max 2.0 [get_ports evt_*]
set_input_delay -clock clk_sys -min 0.3 [get_ports evt_*]
set_input_delay -clock clk_sys -max 1.0 [get_ports sleep_state]

# -----------------------------------------------------------------------------
# 4. 输出延迟：ALERT 与命令脉冲送给模拟/电源域，后端预留 3 ns 走线
# -----------------------------------------------------------------------------
set_output_delay -clock clk_sys -max 3.0 [get_ports alert_n]
set_output_delay -clock clk_sys -min 0.5 [get_ports alert_n]
set_output_delay -clock clk_sys -max 3.0 [get_ports {gauge_en trim_offset[*]}]
set_output_delay -clock clk_sys -max 3.0 [get_ports {cmd_*_pulse}]

# -----------------------------------------------------------------------------
# 5. I2C 引脚：真正的“接口”在外面的开漏焊盘（IO cell），这里把它们设成
#    伪路径，只保留“寄存器 → 焊盘”的纯组合路径检查（更严格的做法是做
#    set_max_delay 并按 pad 的输入/输出电容算负载）
# -----------------------------------------------------------------------------
set_false_path -from [get_ports scl_i] -to [all_registers]
set_false_path -from [get_ports sda_i] -to [all_registers]
set_false_path -from [all_registers] -to [get_ports sda_low]

# 若时序预算要求 I2C 在 1 MHz 快速模式下仍能工作，把下面两行取消注释：
# set_max_delay 250 -from [get_ports sda_i] -to [get_registers *u_i2c*]
# set_max_delay 250 -from [get_registers *u_i2c*] -to [get_ports sda_low]

# -----------------------------------------------------------------------------
# 6. 跨时钟域：I2C 逻辑用 clk_sys 同步采样 SCL/SDA，本身不是独立时钟域；
#    但 AFE 低速更新（约 1 kHz）到寄存器文件的更新是“慢到快”的使能同步，
#    这里对使能路径放宽 4 个周期（典型设计值）
# -----------------------------------------------------------------------------
set_multicycle_path -setup 4 -from [get_registers *afe_sync*/q*] -to [get_registers *gauge_regs*]
set_multicycle_path -hold  3 -from [get_registers *afe_sync*/q*] -to [get_registers *gauge_regs*]

# 异步输入（按键/外部中断类）打两拍后使用，工具不必分析其源端
set_false_path -from [get_ports {evt_*}] -to [get_registers *sync_*]

# -----------------------------------------------------------------------------
# 7. 设计规则约束（后端/综合共用）：按工艺库典型值收紧，防止综合出
#    驱动过弱或扇出过大的组合逻辑
# -----------------------------------------------------------------------------
set_max_transition 0.25 [current_design]
set_max_capacitance 0.12 [current_design]
set_max_fanout 24 [current_design]
set_max_area 0

# -----------------------------------------------------------------------------
# 8. 例外：上电复位路径与测试逻辑不进时序（典型做法，产品流片前需与 DFT 确认）
# -----------------------------------------------------------------------------
set_case_analysis 0 [get_ports test_mode]
set_false_path -from [get_ports test_mode]
set_disable_timing [get_cells *u_pad*]

# -----------------------------------------------------------------------------
# 9. 分组：把 I2C 寄存器访问、AFE 数据通路、低功耗控制分开报，便于定位
#    返回的时序报告必须按组检查（报告命令见 synth.tcl）
# -----------------------------------------------------------------------------
group_path -name REG2REG   -from [all_registers] -to [all_registers]
group_path -name IN2REG    -from [all_inputs]    -to [all_registers]
group_path -name REG2OUT   -from [all_registers] -to [all_outputs]
group_path -name IN2OUT    -from [all_inputs]    -to [all_outputs]

# -----------------------------------------------------------------------------
# 10. 约束自检提示（PT 里可直接跑，属于流程习惯而非 SDC 语法）
# -----------------------------------------------------------------------------
# report_checks -path_delay max -group_count 20   ;# 最差 20 条建立路径
# report_checks -path_delay min -group_count 20   ;# 保持检查
# report_clock_timing -type skew                  ;# 时钟树偏差
# check_timing -verbose                           ;# 未约束端点/未驱动端口
# report_constraint -all_violators                ;# 设计规则违例
