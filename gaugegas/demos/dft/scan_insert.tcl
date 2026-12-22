# =============================================================================
# scan_insert.tcl —— Tessent DFT 扫描链插入（scan insertion）模板
# 目标：GaugeGas 数字部分 gauge_digital（MCU + AFE 数字滤波 + 电量累加器 + SMBus）
# 运行环境：Mentor/Siemens Tessent DFT shell（需 license），本机未安装、未执行
# 调用方式（真实服务器）：
#   tessent -shell -f demos/dft/scan_insert.tcl -log scan_insert.log
# 说明：命令参数按 Tessent 2015 之后的 DFT shell 语法书写；不同版本个别命令名有差异，
#       跑之前先 `tessent -help | grep <命令>` 确认，不要直接照抄到别的工具上。
# =============================================================================

# ---- 1. 上下文与设计读入 --------------------------------------------------
set_context dft -scan
set_design_id gauge_gauge_scan1

# RTL + 标准单元库；未加 scan 的是"功能网表"，插入后才变成可测网表
read_verilog {
    rtl/gauge_digital.v
    rtl/mcu_core.v
    rtl/af_ctrl.v
    rtl/cc_acc.v
    rtl/smbus_if.v
    rtl/otp_ctrl.v
    rtl/gpio.v
    rtl/pmu_ctrl.v
}
read_cell_library lib/s35bcd_stdcells.lib
set_current_design gauge_digital

# ---- 2. 声明测试信号：时钟、复位、扫描使能、扫描数据 -----------------------
# 扫描时钟沿用功能时钟 clk（典型 4 MHz 内部时钟，测试时由 ATE 直接给）
set_dft_signal -view existing_dft -type ScanClock  -port clk   -timing {45 55}
set_dft_signal -view existing_dft -type Reset      -port rst_n -active_state 0
# test_se / test_si / test_so 是顶层新增端口，插入时由工具创建
set_dft_signal -view existing_dft -type ScanEnable -port test_se -active_state 1
set_dft_signal -view existing_dft -type ScanDataIn  -port test_si
set_dft_signal -view existing_dft -type ScanDataOut -port test_so

# 时钟门控单元：必须告知工具，否则门控后的寄存器链会被拆断、覆盖率骤降
set_dft_signal -view existing_dft -type ClockGating -port u_pmu/u_clkgate/cg_en

# ---- 3. 扫描配置 -----------------------------------------------------------
# chain_count 的取值要与 ATE 通道数、测试时间成本一起定（8 条是 GaugeGas 的折中）；
# mix_clocks 允许不同时钟域的寄存器混在同一条链里，代价是锁存器（lockup）面积。
set_scan_configuration -chain_count 8 \
                       -clock_mixing mix_clocks \
                       -add_lockup true \
                       -methodology full_scan

# 不想被扫描的模块：模拟宏、OTP 阵列内部（做黑盒，边界寄存器仍然扫描）
set_dft_configuration -exclude_module u_otp/u_wrap/otp_array
set_dft_configuration -exclude_module u_afe_dig/u_sigma/cap_array

# ---- 4. 规则检查（DRC）与插入 ---------------------------------------------
# analyze_scan 会报三类问题：不可控时钟、不可观测输出、组合环，
# 必须在插入前清掉，否则覆盖率会在 80% 左右"卡死"。
analyze_scan
# 插入扫描链 + 测试压缩（compress 会额外生成 decompressor/compactor，面积增加典型 3%~8%）
insert_test_logic -compression
# 把插入结果写成可交付网表与协议文件（STIL 交给 ATE，SPF 交给 ATPG）
write_design -outputs_dir out/gauge_scan -replace
write_test_protocol out/gauge_scan/gauge_scan.spf -replace
write_scan_definition out/gauge_scan/gauge_scan.def -replace

# ---- 5. 插入后自检（不看报告就往下走是最常见的坑）-------------------------
# 期望：8 条链，长度差 <= 1%；每条链上寄存器数之和 == 扫描寄存器总数
report_scan_chains -summary > out/gauge_scan/scan_chains.rpt
report_test_logic -summary > out/gauge_scan/test_logic.rpt
puts "\[SCAN\] 插入结束：请先看 scan_chains.rpt 的 chain length / lockup 数量，再跑 ATPG"
