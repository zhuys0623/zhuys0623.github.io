# =============================================================================
# mbist.tcl —— Tessent MemoryBIST（内建自测试）插入模板
# 目标：GaugeGas 片内存储器 —— MCU SRAM、电量累加器 FIFO、OTP 影子寄存器
# 运行环境：Siemens Tessent DFT shell（需 memoryBIST license），本机未安装、未执行
# 调用方式（真实服务器）：
#   tessent -shell -f demos/dft/mbist.tcl -log mbist.log
# 为什么扫描链测不了存储器：SRAM/OTP 是宏，内部单元不在扫描链上，stuck-at 覆盖率
# 会把它算成"不可测"（AU）。存储器的缺陷（单元漏电、耦合、地址译码短路）必须用
# March 算法通过 MBIST 控制器自测，这才是 DFT 里"扫描 + MBIST"两条腿的分工。
# =============================================================================

# ---- 1. 上下文与设计读入 --------------------------------------------------
set_context dft -mbist
read_verilog {
    rtl/gauge_digital.v
    rtl/mcu_core.v
    rtl/cc_acc.v
    rtl/otp_ctrl.v
    rtl/pmu_ctrl.v
}
read_cell_library lib/s35bcd_stdcells.lib
# SRAM 的宏模型（含地址/数据/控制引脚与 timing），MBIST 需要它来生成 March 序列
read_memory_library lib/s35bcd_sram_mbist.lib
set_current_design gauge_digital

# ---- 2. 指定要测的存储器实例 ----------------------------------------------
# instance 路径必须与综合后网表一致；写错路径不会报错，只会"没插进去"，
# 所以插入后一定用 report_mbist_instances 对一遍数量。
add_memory -instance u_mcu/u_ram/mem_0      -algorithm march_c_minus
add_memory -instance u_cc/u_fifo/mem_0      -algorithm march_c_minus
add_memory -instance u_otp/u_shadow/mem_0   -algorithm march_sr
# OTP 是只读阵列，写入由出厂烧录完成，片上只做读校验：用 check 型算法而不是 march
add_memory -instance u_otp/u_array/otp_mem  -algorithm otp_check

# ---- 3. 测试时钟与控制器 ---------------------------------------------------
# MBIST 用一个慢速测试时钟（ATE 上典型 1~4 MHz），与功能时钟分开走，
# 避免量产时"功能时钟能不能跑到测试频率"这种无关问题绑住测试。
set_dft_signal -view existing_dft -type ScanClock -port clk_test -timing {45 55}
set_dft_signal -view existing_dft -type Reset     -port rst_n   -active_state 0
set_dft_signal -view existing_dft -type ScanEnable -port test_se -active_state 1

# 单控制器管 4 块存储：面积省、测试时间长；多控制器可并行测，面积换时间。
# 电量计裸片小、ATE 通道有限，这里选 1 个控制器。
set_mbist_configuration -controller_count 1 -clock_domain shared
set_mbist_configuration -data_background 0 -address_background 1
insert_mbist

# ---- 4. 插入后自检 ---------------------------------------------------------
# 期望：report_mbist_instances 列出的实例数 == add_memory 的条数（4 条）；
# 若少一条，99% 是 instance 路径写错，立刻回网表 grep 确认层次名。
report_mbist_instances > out/gauge_mbist/mbist_instances.rpt
report_mbist_algorithms -summary > out/gauge_mbist/mbist_algorithms.rpt

# ---- 5. 导出交付物 ---------------------------------------------------------
# MBIST 结果需要三样东西配合：插入后网表（含控制器）、仿真用的 testbench、
# 以及给 ATE 的测试流程（先 run_mbist，再进扫描链，复位顺序不能反）。
write_design -outputs_dir out/gauge_mbist -replace
write_test_protocol out/gauge_mbist/gauge_mbist.spf -replace
write_patterns out/gauge_mbist/gauge_mbist.stil -format stil -replace

# 量产测试顺序（写进 ATE 测试流程，不写在这里）：
#   1) 上电复位
#   2) MBIST：跑 march_c_minus / otp_check，读 pass/fail 状态位
#   3) 扫描链：ATPG pattern（stuck-at + transition）
#   4) 模拟通路：ADC/电流采样校准（见 03-test/02-cp.html）
puts "\[MBIST\] 结束：先确认 instances 数量，再跑 MBIST 网表仿真验证 pass/fail 行为"
